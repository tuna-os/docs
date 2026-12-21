#!/usr/bin/env python3
"""Report workflow package installs that do not meet the #1037 policy."""
from __future__ import annotations

import argparse
import json
import os
import re
import shlex
import sys
from pathlib import Path

import yaml


ROOT = Path(__file__).resolve().parents[1]
WORKFLOWS = ROOT / ".github" / "workflows"
REQUIREMENT = re.compile(
    r"^([A-Za-z0-9][A-Za-z0-9._-]*)\s*(==|===|~=|>=|<=|>|<|!=)\s*([^\s\\;]+)"
)
# A shell comment, after any run of quoted strings, escapes and plain characters.
COMMENT = re.compile(
    r"""((?:\\.|'[^']*'|"(?:\\.|[^"\\])*"|[^'"\\#]|(?<=[^\s;&|()])#)*)"""
    r"(?<![^\s;&|()])#.*"
)
SUBSTITUTION = re.compile(r"\$\(([^()]*)\)|`([^`]*)`")
SHELLS = {"bash", "dash", "eval", "sh", "zsh"}
NPM_SUBCOMMANDS = {
    "ci": {
        "ci", "clean-install", "ic", "install-clean", "isntall-clean",
        "cit", "install-ci-test", "clean-install-test", "sit",
    },
    "exec": {"exec", "x"},
    "install": {
        "install", "add", "i", "in", "ins", "inst", "insta", "instal", "isnt",
        "isnta", "isntal", "isntall", "install-test", "it",
    },
}
NPM_PREFIX_OPTIONS = {"--prefix", "-C"}
# npm options that take the next word as their value.
NPM_VALUE_OPTIONS = NPM_PREFIX_OPTIONS | {
    "--access", "--before", "--ca", "--cache", "--cafile", "--cpu", "--depth",
    "--fetch-retries", "--fetch-timeout", "--globalconfig", "--https-proxy",
    "--include", "--install-strategy", "--libc", "--location", "-L",
    "--loglevel", "--maxsockets", "--node-options", "--noproxy", "--omit",
    "--only", "--os", "--otp", "--package", "--proxy", "--registry", "--scope",
    "--script-shell", "--tag", "--user-agent", "--userconfig", "--workspace",
    "-w",
}
PIP_VALUE_OPTIONS = {
    "--target", "-t", "--prefix", "--root", "--python", "--platform",
    "--index-url", "-i", "--extra-index-url", "--find-links", "-f",
    "--trusted-host", "--cert", "--client-cert", "--proxy", "--retries",
    "--timeout", "--exists-action", "--log", "--cache-dir", "--src",
}
CHANGES_DIRECTORY = re.compile(r"\b(?:cd|pushd)\s")


def job_level(job: dict, workflow: dict) -> int:
    """Return 1 if a job can access a non-GITHUB_TOKEN secret or write token."""
    permissions = job.get("permissions", workflow.get("permissions"))
    if permissions == "write-all":
        return 1
    if isinstance(permissions, dict) and any(
        str(value).lower() == "write" for value in permissions.values()
    ):
        return 1

    text = yaml.safe_dump(
        {"workflow_env": workflow.get("env"), "job": job},
        default_flow_style=False,
    )
    if re.search(r"secrets\s*:\s*inherit\b", text):
        return 1
    # The whole context, as in toJSON(secrets), holds every secret.
    if re.search(
        r"\$\{\{[^}]*\bsecrets\b(?!\s*(?:\.\s*[A-Za-z_]|\[))", text, re.IGNORECASE
    ):
        return 1
    for match in re.finditer(
        r"\bsecrets\s*(?:\.\s*([A-Za-z_][A-Za-z0-9_-]*)|\[\s*([^\]]+)\s*\])",
        text,
        re.IGNORECASE,
    ):
        name = (match.group(1) or match.group(2)).strip().strip("'\"")
        if name.upper() != "GITHUB_TOKEN":
            return 1
    return 2


def requirement_mode(path: Path) -> str:
    """Return hashed, pinned, unpinned, or missing for a requirements file."""
    if not path.is_file():
        return "missing"

    entries = []
    unsupported = False
    current = None
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("--hash="):
            if current is not None:
                current["hashed"] = True
            continue
        if line.startswith("-"):
            unsupported = True
            current = None
            continue
        match = REQUIREMENT.match(line)
        if match:
            current = {
                "operator": match.group(2),
                "version": match.group(3),
                "hashed": "--hash=" in line,
            }
            entries.append(current)
        else:
            unsupported = True
            current = None
    if unsupported:
        return "unpinned"
    if not entries:
        return "unpinned"
    if all(entry["hashed"] for entry in entries):
        return "hashed"
    if all(
        entry["operator"] == "==" and "*" not in entry["version"]
        for entry in entries
    ):
        return "pinned"
    return "unpinned"


def logical_lines(run: str) -> list[tuple[int, str]]:
    """Return each non-comment line and its number, with continuations joined."""
    found = []
    lines = run.splitlines()
    index = 0
    while index < len(lines):
        number = index + 1
        line = lines[index]
        if not line.strip().startswith("#"):
            while line.rstrip().endswith("\\") and index + 1 < len(lines):
                line = line.rstrip()[:-1] + " " + lines[index + 1].strip()
                index += 1
            if line.strip():
                found.append((number, line))
        index += 1
    return found


def split_words(text: str) -> list[str]:
    lexer = shlex.shlex(text, posix=True, punctuation_chars=";&|()")
    lexer.whitespace_split = True
    lexer.commenters = ""
    return list(lexer)


def shell_commands(text: str) -> list[list[str]]:
    """Split a line into simple commands, including those in substitutions."""
    comment = COMMENT.match(text)
    if comment:
        text = comment.group(1)

    nested = []

    def take(match: re.Match) -> str:
        nested.append(match.group(1) or match.group(2) or "")
        return "$_"

    # Innermost first, so that nested substitutions are all taken out.
    replaced = 1
    while replaced:
        text, replaced = SUBSTITUTION.subn(take, text)

    try:
        words = split_words(text)
    except ValueError:
        # A quoted string that spans lines: read its text as commands too.
        words = split_words(re.sub(r"""['"\\]""", " ", text))

    commands = [[]]
    for word in words:
        if word and all(character in ";&|()" for character in word):
            commands.append([])
        else:
            commands[-1].append(word)
    for command in commands:
        if any(program_name(word) in SHELLS for word in command):
            nested.extend(word for word in command if re.search(r"\s", word))
    for inner in nested:
        commands.extend(shell_commands(inner))
    return [command for command in commands if command]


def program_name(word: str) -> str:
    return "" if "=" in word else word.rsplit("/", 1)[-1]


def find_program(words: list[str], pattern: str) -> tuple[str, list[str]] | None:
    """Return the first matching program in a simple command, and its arguments.

    The program can follow a keyword, an assignment or a wrapper such as sudo,
    so any position counts, unless the words are only printed.
    """
    for index, word in enumerate(words):
        name = program_name(word)
        if name in {"echo", "printf"}:
            return None
        if re.fullmatch(pattern, name):
            return name, words[index + 1 :]
    return None


def split_subcommand(
    args: list[str], value_options: set[str]
) -> tuple[str, list[str], list[str]]:
    """Return the first positional word, the options before it, and the rest."""
    index = 0
    while index < len(args) and args[index].startswith("-") and args[index] != "--":
        index += 2 if args[index] in value_options else 1
    return (args[index] if index < len(args) else ""), args[:index], args[index + 1 :]


def npm_command(words: list[str]) -> tuple[str, list[str]] | None:
    """Return npx, ci, exec or install and its arguments, if the words run one."""
    found = find_program(words, "npm|npx")
    if found is None:
        return None
    name, args = found
    if name == "npx":
        # Words after the package belong to the program that npx runs.
        value_options = NPM_VALUE_OPTIONS | {"-p"}
        package, options, rest = split_subcommand(args, value_options)
        if package == "--":
            return name, [*options, package, *rest]
        return name, [*options, package] if package else options
    word, options, rest = split_subcommand(args, NPM_VALUE_OPTIONS)
    for subcommand, aliases in NPM_SUBCOMMANDS.items():
        if word in aliases:
            return subcommand, [*options, *rest]
    return None


def npm_directory(directory: Path, args: list[str]) -> Path:
    """Return the package directory, which --prefix or -C can change."""
    for index, arg in enumerate(args):
        if arg == "--":
            break
        if arg in NPM_PREFIX_OPTIONS and index + 1 < len(args):
            directory = directory / args[index + 1]
        elif arg.startswith("--prefix="):
            directory = directory / arg.split("=", 1)[1]
    return Path(os.path.normpath(directory))


def exact_npm_version(spec: str) -> bool:
    _, separator, version = spec.rpartition("@")
    return bool(
        separator
        and re.fullmatch(
            r"v?(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)"
            r"(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?",
            version,
        )
    )


def exact_pip_version(spec: str) -> bool:
    return bool(
        re.fullmatch(
            r"[A-Za-z0-9][A-Za-z0-9._-]*(?:\[[A-Za-z0-9_,.-]+\])?=="
            r"[A-Za-z0-9][A-Za-z0-9._+-]*",
            spec,
        )
    )


def run_directory(root: Path, workflow: dict, job: dict, step: dict) -> Path:
    directory = step.get("working-directory")
    for scope in (job, workflow):
        run_defaults = (scope.get("defaults") or {}).get("run") or {}
        directory = directory or run_defaults.get("working-directory")
    return Path(os.path.normpath(root / str(directory or ".")))


def npm_ci_directories(run: str, directory: Path) -> set[Path]:
    """Return the directories in which a step runs npm ci."""
    if CHANGES_DIRECTORY.search(run):
        return set()
    return {
        npm_directory(directory, found[1])
        for _, text in logical_lines(run)
        for words in shell_commands(text)
        if (found := npm_command(words)) and found[0] == "ci"
    }


def npm_package_name(spec: str) -> str:
    if not spec.startswith("@"):
        return spec.split("@", 1)[0]
    scope, separator, name = spec.partition("/")
    if not separator:
        return spec
    return f"{scope}/{name.split('@', 1)[0]}"


def pip_arguments(words: list[str]) -> list[str] | None:
    found = find_program(words, r"pip[0-9.]*")
    if found is None:
        return None
    subcommand, options, rest = split_subcommand(found[1], PIP_VALUE_OPTIONS)
    return [*options, *rest] if subcommand == "install" else None


def npm_package_specs(args: list[str]) -> tuple[list[str], list[str]]:
    explicit = []
    positional = []
    command = []
    index = 0
    while index < len(args):
        arg = args[index]
        if arg == "--":
            command = [
                candidate
                for candidate in args[index + 1 :]
                if not candidate.startswith("-")
            ][:1]
            break
        if arg in {"--package", "-p"}:
            if index + 1 < len(args):
                explicit.append(args[index + 1])
                index += 2
                continue
        elif arg.startswith("--package="):
            explicit.append(arg.split("=", 1)[1])
        elif arg in NPM_VALUE_OPTIONS:
            index += 1
        elif not arg.startswith("-"):
            positional.append(arg)
        index += 1
    return explicit, positional or command


def check_pip_arguments(args: list[str], level: int, root: Path) -> list[str]:
    require_hashes = "--require-hashes" in args
    files = []
    packages = []
    unknown = []
    flags = {
        "-q", "--quiet", "-v", "--verbose", "-U", "--upgrade", "--user",
        "--no-deps", "--no-cache-dir", "--pre", "--prefer-binary",
        "--disable-pip-version-check", "--no-input", "--no-warn-script-location",
        "--no-warn-conflicts", "--break-system-packages", "--force-reinstall",
        "--ignore-installed", "--no-compile", "--no-build-isolation",
        "--use-pep517", "--check-build-dependencies", "--compile",
        "--no-index", "--isolated", "--require-virtualenv",
    }
    index = 0
    while index < len(args):
        arg = args[index]
        if arg in {"-r", "--requirement", "-c", "--constraint"}:
            if index + 1 < len(args):
                files.append(args[index + 1])
                index += 2
                continue
            unknown.append(arg)
        elif arg in PIP_VALUE_OPTIONS:
            index += 2
            continue
        elif arg.startswith("--requirement=") or arg.startswith("--constraint="):
            files.append(arg.split("=", 1)[1])
        elif arg.startswith("-"):
            if arg not in flags and arg != "--require-hashes":
                unknown.append(arg)
        elif arg not in {"install"}:
            packages.append(arg)
        index += 1

    if unknown:
        return [f"cannot assess pip install options: {' '.join(unknown)}"]
    if level == 1 and not require_hashes:
        return ["a job with a credential or write permission must use pip --require-hashes"]
    if level == 1 and packages:
        return ["a privileged job must install pip packages only from a hashed requirements file"]
    if level == 1 and not files:
        return ["a privileged job must install from a hashed requirements file"]

    findings = []
    for name in files:
        mode = requirement_mode(root / name)
        if mode == "missing":
            findings.append(f"requirements file {name} is missing")
        elif level == 1 and mode != "hashed":
            findings.append(f"{name} has no SHA-256 for every requirement")
        elif level == 2 and mode == "unpinned":
            findings.append(f"{name} has an unpinned requirement")
    for spec in packages:
        if not exact_pip_version(spec):
            findings.append(f"{spec} is installed with no exact version")
    return findings


def check_npm_command(
    words: list[str], level: int, root: Path, run: str, ci_directories: set[Path]
) -> list[str]:
    found = npm_command(words)
    if found is None:
        return []
    command, args = found
    root = npm_directory(root, args)
    if command == "npx":
        explicit, packages = npm_package_specs(args)
        if explicit:
            if level == 1:
                return [
                    f"npx can install {', '.join(explicit)} at run time; use npm ci and a local executable"
                ]
            return [
                f"{spec} is executed with no exact version"
                for spec in explicit
                if not exact_npm_version(spec)
            ]
        if "--no-install" in args:
            return []
        if packages:
            package = packages[0]
            if level == 1:
                return [
                    f"npx {package} can install at run time; use npm ci and a local executable"
                ]
            if exact_npm_version(package):
                return []
            lock_path = root / "package-lock.json"
            prior_ci = root in ci_directories and not CHANGES_DIRECTORY.search(run)
            if prior_ci and lock_path.is_file():
                lock = json.loads(lock_path.read_text(encoding="utf-8"))
                package_name = npm_package_name(package)
                if f"node_modules/{package_name}" in (lock.get("packages") or {}):
                    return []
            return [f"npx {package} runs the newest upload; pin it or use a lockfile-installed package"]
        return []

    if command == "ci":
        if not any(
            (root / filename).is_file()
            for filename in ("package-lock.json", "npm-shrinkwrap.json")
        ):
            return [f"npm ci in {root} has no committed lockfile"]
        return []
    if command == "exec":
        explicit, packages = npm_package_specs(args)
        packages = explicit or packages
        if not packages:
            return []
        if level == 1:
            return [
                f"npm exec can install {', '.join(packages)} at run time; use npm ci and a local executable"
            ]
        return [
            f"{spec} is executed with no exact version"
            for spec in packages
            if not exact_npm_version(spec)
        ]
    if level == 1:
        return ["a privileged job must use npm ci from a committed lockfile"]
    _, packages = npm_package_specs(args)
    if not packages:
        return ["npm install resolves the package tree at run time; use npm ci"]
    return [
        f"{spec} is installed with no exact version"
        for spec in packages
        if not exact_npm_version(spec)
    ]


def check(workflow_dir: Path, root: Path | None = None) -> list[str]:
    repo_root = root or (
        workflow_dir.parent.parent if workflow_dir.name == "workflows" else workflow_dir
    )
    findings = []
    for path in sorted((*workflow_dir.glob("*.yml"), *workflow_dir.glob("*.yaml"))):
        document = yaml.safe_load(path.read_text(encoding="utf-8"))
        if not isinstance(document, dict):
            continue
        for job_name, job in (document.get("jobs") or {}).items():
            if not isinstance(job, dict):
                continue
            level = job_level(job, document)
            ci_directories = set()
            for step_index, step in enumerate(job.get("steps") or []):
                if not isinstance(step, dict) or "run" not in step:
                    continue
                run = str(step["run"])
                directory = run_directory(repo_root, document, job, step)
                for line_number, text in logical_lines(run):
                    messages = []
                    for words in shell_commands(text):
                        pip_args = pip_arguments(words)
                        if pip_args is not None:
                            messages.extend(
                                check_pip_arguments(pip_args, level, directory)
                            )
                        messages.extend(
                            check_npm_command(
                                words, level, directory, run, ci_directories
                            )
                        )
                    for message in messages:
                        findings.append(
                            f"{path.name}: jobs.{job_name}.steps[{step_index}] "
                            f"(run line {line_number}): {message}"
                        )
                ci_directories |= npm_ci_directories(run, directory)
    return findings


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--strict", action="store_true", help="exit 1 when findings exist")
    parser.add_argument("--workflows", type=Path, default=WORKFLOWS)
    args = parser.parse_args(argv)
    findings = check(args.workflows)
    if findings:
        print(f"{len(findings)} install site(s) outside the #1037 rule:")
        print("\n".join(findings))
    else:
        print("every PyPI and npm install meets the #1037 two-level rule")
    return 1 if findings and args.strict else 0


if __name__ == "__main__":
    sys.exit(main())
