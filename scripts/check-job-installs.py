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
INSTALL = re.compile(
    r"(?:^|[;&|]\s*|\b)(?:python3?\s+-m\s+)?pip3?\s+install\b"
    r"|(?:^|[;&|]\s*)\s*(?:sudo\s+)?npm\s+(?:install|i|add|ci|exec)\b"
    r"|(?:^|[;&|]\s*)\s*npx\s+\S"
)
NPM_CI = re.compile(r"(?:^|[;&|]\s*)npm\s+ci\b((?:\\\n|[^;&|\n])*)")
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
    for match in re.finditer(
        r"\bsecrets\s*(?:\.\s*([A-Za-z_][A-Za-z0-9_-]*)|\[\s*([^\]]+)\s*\])",
        text,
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


def install_lines(run: str) -> list[tuple[int, str]]:
    found = []
    lines = run.splitlines()
    index = 0
    while index < len(lines):
        number = index + 1
        line = lines[index]
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            index += 1
            continue
        while line.rstrip().endswith("\\") and index + 1 < len(lines):
            line = line.rstrip()[:-1] + " " + lines[index + 1].strip()
            index += 1
        if INSTALL.search(line):
            found.append((number, line))
        index += 1
    return found


def shell_commands(text: str) -> list[list[str]]:
    lexer = shlex.shlex(text, posix=True, punctuation_chars=";&|")
    lexer.whitespace_split = True
    lexer.commenters = "#"
    commands = [[]]
    for word in lexer:
        if word and all(character in ";&|" for character in word):
            commands.append([])
        else:
            commands[-1].append(word)
    return [command for command in commands if command]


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


def installs_in_step_directory(run: str) -> bool:
    """Return whether npm ci installs in the step's own working directory."""
    if CHANGES_DIRECTORY.search(run):
        return False
    return any(
        not re.search(r"(?:^|\s)(?:--prefix|-C)\b", match.group(1))
        for match in NPM_CI.finditer(run)
    )


def npm_package_name(spec: str) -> str:
    if not spec.startswith("@"):
        return spec.split("@", 1)[0]
    scope, separator, name = spec.partition("/")
    if not separator:
        return spec
    return f"{scope}/{name.split('@', 1)[0]}"


def pip_arguments(words: list[str]) -> list[str] | None:
    for index, word in enumerate(words):
        if word in {"pip", "pip3"} and words[index + 1 : index + 2] == ["install"]:
            return words[index + 2 :]
        if (
            word in {"python", "python3"}
            and words[index + 1 : index + 4] == ["-m", "pip", "install"]
        ):
            return words[index + 4 :]
    return None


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
        elif not arg.startswith("-"):
            positional.append(arg)
        index += 1
    return explicit, positional or command


def check_pip_arguments(args: list[str], level: int, root: Path) -> list[str]:
    require_hashes = "--require-hashes" in args
    files = []
    packages = []
    unknown = []
    value_options = {
        "--target", "-t", "--prefix", "--root", "--python", "--platform",
        "--index-url", "-i", "--extra-index-url", "--find-links", "-f",
        "--trusted-host", "--cert", "--client-cert", "--proxy", "--retries",
        "--timeout", "--exists-action", "--log", "--cache-dir", "--src",
    }
    flags = {
        "-q", "--quiet", "-v", "--verbose", "-U", "--upgrade", "--user",
        "--no-deps", "--no-cache-dir", "--pre", "--prefer-binary",
        "--disable-pip-version-check", "--no-input", "--no-warn-script-location",
        "--no-warn-conflicts", "--break-system-packages", "--force-reinstall",
        "--ignore-installed", "--no-compile", "--no-build-isolation",
        "--use-pep517", "--check-build-dependencies", "--compile", "-c",
        "--no-index", "--isolated", "--require-virtualenv",
    }
    index = 0
    while index < len(args):
        arg = args[index]
        if arg in {"-r", "--requirement", "--constraint"}:
            if index + 1 < len(args):
                files.append(args[index + 1])
                index += 2
                continue
            unknown.append(arg)
        elif arg in value_options:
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
    if "npx" in words:
        args = words[words.index("npx") + 1 :]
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

    for index, word in enumerate(words):
        if word != "npm" or index + 1 >= len(words):
            continue
        command = words[index + 1]
        args = words[index + 2 :]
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
        if command in {"install", "i", "add"}:
            if level == 1:
                return ["a privileged job must use npm ci from a committed lockfile"]
            packages = [arg for arg in args if not arg.startswith("-")]
            if not packages:
                return ["npm install resolves the package tree at run time; use npm ci"]
            return [
                f"{spec} is installed with no exact version"
                for spec in packages
                if not exact_npm_version(spec)
            ]
    return []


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
                for line_number, text in install_lines(run):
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
                if installs_in_step_directory(run):
                    ci_directories.add(directory)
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
