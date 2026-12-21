import re
import subprocess
import sys
from fnmatch import fnmatch
from pathlib import Path

import pytest


ROOT = Path(__file__).resolve().parents[3]
CHECKER = ROOT / "scripts" / "check-job-installs.py"


def run_check(tmp_path, workflow, *args, lockfile=True, requirements=None):
    workflows = tmp_path / ".github" / "workflows"
    workflows.mkdir(parents=True)
    (workflows / "policy.yml").write_text(workflow)
    if lockfile:
        content = lockfile if isinstance(lockfile, str) else "{}"
        (tmp_path / "package-lock.json").write_text(content)
    if requirements is not None:
        (tmp_path / "requirements.txt").write_text(requirements)
    return subprocess.run(
        [sys.executable, str(CHECKER), "--workflows", str(workflows), *args],
        cwd=tmp_path,
        capture_output=True,
        text=True,
        check=False,
    )


def test_secret_job_requires_npm_ci(tmp_path):
    workflow = """\
permissions:
  contents: read
jobs:
  deploy:
    steps:
      - run: npm install -g wrangler@4
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "use npm ci" in result.stdout + result.stderr


def test_secret_job_rejects_sudo_npm_install(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: sudo npm install evil
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "use npm ci" in result.stdout + result.stderr


def test_secret_job_rejects_indented_npm_install_in_multiline_run(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: |
          if true; then
            npm install evil
          fi
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "use npm ci" in result.stdout + result.stderr


def test_secret_job_rejects_npm_install_split_across_continuation(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: |
          npm \\
            install evil
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "use npm ci" in result.stdout + result.stderr


def test_secret_job_rejects_indented_npx_in_multiline_run(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: |
          if true; then
            npx evil
          fi
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "npx evil" in result.stdout + result.stderr


def test_unprivileged_npm_add_needs_exact_version(tmp_path):
    workflow = """\
jobs:
  build:
    steps:
      - run: npm add evil
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "no exact version" in result.stdout + result.stderr


def test_secret_job_can_run_npx_without_installing(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: npm ci
      - run: npx --no-install wrangler deploy
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 0, result.stdout + result.stderr


def test_secret_job_checks_installs_chained_after_npx_no_install(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: npx --no-install wrangler deploy && npm install evil
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "use npm ci" in result.stdout + result.stderr


def test_npm_ci_requires_a_lockfile(tmp_path):
    result = run_check(
        tmp_path,
        "jobs:\n  build:\n    steps:\n      - run: npm ci\n",
        "--strict",
        lockfile=False,
    )
    assert result.returncode == 1
    assert "no committed lockfile" in result.stdout + result.stderr


def test_unprivileged_installs_need_exact_versions(tmp_path):
    result = run_check(
        tmp_path,
        "jobs:\n  build:\n    steps:\n      - run: npm install markdownlint-cli\n",
        "--strict",
    )
    assert result.returncode == 1
    assert "no exact version" in result.stdout + result.stderr


def test_write_permission_requires_lockfile_install(tmp_path):
    workflow = """\
permissions:
  contents: write
jobs:
  build:
    steps:
      - run: npm install markdownlint-cli@0.49.1
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "use npm ci" in result.stdout + result.stderr


def test_workflow_secret_environment_makes_job_privileged(tmp_path):
    workflow = """\
env:
  TOKEN: ${{ secrets.DEPLOY_TOKEN }}
jobs:
  build:
    steps:
      - run: npm install markdownlint-cli@0.49.1
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "use npm ci" in result.stdout + result.stderr


def test_indexed_secret_reference_makes_job_privileged(tmp_path):
    workflow = """\
jobs:
  build:
    env:
      TOKEN: ${{ secrets['DEPLOY_TOKEN'] }}
    steps:
      - run: npm install markdownlint-cli@0.49.1
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "use npm ci" in result.stdout + result.stderr


def test_github_token_only_does_not_make_job_privileged(tmp_path):
    workflow = """\
jobs:
  build:
    steps:
      - run: npm install markdownlint-cli@0.49.1
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 0, result.stdout + result.stderr


def test_npx_uses_lockfile_installed_local_package(tmp_path):
    workflow = """\
jobs:
  build:
    steps:
      - run: npm ci
      - run: npx playwright install chromium
"""
    lockfile = '{"packages":{"node_modules/playwright":{"version":"1.0.0"}}}'
    result = run_check(tmp_path, workflow, "--strict", lockfile=lockfile)
    assert result.returncode == 0, result.stdout + result.stderr


FOO_LOCKFILE = '{"packages":{"node_modules/foo":{"version":"1.2.3"}}}'


@pytest.mark.parametrize(
    "workflow",
    [
        pytest.param(
            """\
jobs:
  build:
    steps:
      - run: npm ci
        working-directory: subdir
      - run: npx foo
""",
            id="step-working-directory",
        ),
        pytest.param(
            """\
jobs:
  build:
    defaults:
      run:
        working-directory: subdir
    steps:
      - run: npm ci
      - run: npx foo
        working-directory: .
""",
            id="job-default",
        ),
        pytest.param(
            """\
defaults:
  run:
    working-directory: subdir
jobs:
  build:
    steps:
      - run: npm ci
      - run: npx foo
        working-directory: .
""",
            id="workflow-default",
        ),
        pytest.param(
            """\
jobs:
  build:
    steps:
      - run: cd subdir && npm ci
      - run: npx foo
""",
            id="cd-before-npm-ci",
        ),
        pytest.param(
            """\
jobs:
  build:
    steps:
      - run: npm ci --prefix subdir
      - run: npx foo
""",
            id="npm-prefix",
        ),
        pytest.param(
            """\
jobs:
  build:
    steps:
      - run: npm ci
      - run: cd subdir && npx foo
""",
            id="cd-before-npx",
        ),
    ],
)
def test_npx_rejects_npm_ci_from_another_directory(tmp_path, workflow):
    (tmp_path / "subdir").mkdir()
    (tmp_path / "subdir" / "package-lock.json").write_text("{}")
    result = run_check(tmp_path, workflow, "--strict", lockfile=FOO_LOCKFILE)
    assert result.returncode == 1
    assert "npx foo runs the newest upload" in result.stdout + result.stderr


def test_npx_accepts_npm_ci_from_the_same_subdirectory(tmp_path):
    workflow = """\
defaults:
  run:
    working-directory: subdir
jobs:
  build:
    steps:
      - run: npm ci
      - run: npx foo
        working-directory: ./subdir/
"""
    (tmp_path / "subdir").mkdir()
    (tmp_path / "subdir" / "package-lock.json").write_text(FOO_LOCKFILE)
    result = run_check(tmp_path, workflow, "--strict", lockfile=False)
    assert result.returncode == 0, result.stdout + result.stderr


def test_secret_job_rejects_unpinned_npx_package_equals_with_lockfile(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: npm ci
      - run: npx --yes --package=foo@latest -- foo
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    lockfile = '{"packages":{"node_modules/foo":{"version":"1.2.3"}}}'
    result = run_check(tmp_path, workflow, "--strict", lockfile=lockfile)
    assert result.returncode == 1
    assert "foo@latest" in result.stdout + result.stderr


def test_secret_job_rejects_pinned_positional_npx_package(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: npx foo@1.2.3
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "npx foo@1.2.3 can install at run time" in result.stdout + result.stderr


def test_secret_job_rejects_positional_npx_package_with_lockfile(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: npm ci
      - run: npx foo@latest
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    lockfile = '{"packages":{"node_modules/foo":{"version":"1.2.3"}}}'
    result = run_check(tmp_path, workflow, "--strict", lockfile=lockfile)
    assert result.returncode == 1
    assert "npx foo@latest can install at run time" in result.stdout + result.stderr


def test_secret_job_rejects_unpinned_npx_package_short_option(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: npx --yes -p foo@latest -- foo
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "foo@latest" in result.stdout + result.stderr


def test_secret_job_rejects_unpinned_npx_separate_package_option(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: npx --yes --package foo@latest -- foo
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "foo@latest" in result.stdout + result.stderr


def test_unprivileged_npx_accepts_exact_package_version(tmp_path):
    workflow = """\
jobs:
  build:
    steps:
      - run: npx --package=foo@1.2.3 -- foo
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 0, result.stdout + result.stderr


def test_secret_job_rejects_unpinned_npm_exec_package(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: npm exec --yes --package=foo@latest -- foo
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "foo@latest" in result.stdout + result.stderr


def test_unprivileged_npm_exec_accepts_exact_package_version(tmp_path):
    workflow = """\
jobs:
  build:
    steps:
      - run: npm exec --yes --package=foo@1.2.3 -- foo
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 0, result.stdout + result.stderr


def test_pip_in_secret_job_requires_hashes_for_every_requirement(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: python3 -m pip install --require-hashes -r requirements.txt
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(
        tmp_path,
        workflow,
        "--strict",
        requirements="pytest==8.4.2\n",
    )
    assert result.returncode == 1
    assert "no SHA-256 for every requirement" in result.stdout + result.stderr


def test_pip_requirements_resolve_from_step_working_directory(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: python3 -m pip install --require-hashes -r requirements.txt
        working-directory: subdir
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    (tmp_path / "subdir").mkdir()
    (tmp_path / "subdir" / "requirements.txt").write_text("pytest>=8.4\n")
    result = run_check(
        tmp_path,
        workflow,
        "--strict",
        requirements="pytest==8.4.2 --hash=sha256:0123456789abcdef\n",
    )
    assert result.returncode == 1
    assert "no SHA-256 for every requirement" in result.stdout + result.stderr


def test_pip_requirements_resolve_from_job_working_directory(tmp_path):
    workflow = """\
jobs:
  deploy:
    defaults:
      run:
        working-directory: subdir
    steps:
      - run: python3 -m pip install --require-hashes -r requirements.txt
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    (tmp_path / "subdir").mkdir()
    (tmp_path / "subdir" / "requirements.txt").write_text("pytest>=8.4\n")
    result = run_check(
        tmp_path,
        workflow,
        "--strict",
        requirements="pytest==8.4.2 --hash=sha256:0123456789abcdef\n",
    )
    assert result.returncode == 1
    assert "no SHA-256 for every requirement" in result.stdout + result.stderr


def test_hash_pinned_requirements_are_allowed_with_secret(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: python3 -m pip install --require-hashes -r requirements.txt
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(
        tmp_path,
        workflow,
        "--strict",
        requirements="pytest==8.4.2 --hash=sha256:0123456789abcdef\n",
    )
    assert result.returncode == 0, result.stdout + result.stderr


def test_wildcard_version_requirements_are_not_exact_pins(tmp_path):
    workflow = """\
jobs:
  build:
    steps:
      - run: python3 -m pip install -r requirements.txt
"""
    result = run_check(
        tmp_path,
        workflow,
        "--strict",
        requirements="demo==1.2.*\n",
    )
    assert result.returncode == 1
    assert (
        "requirements.txt has an unpinned requirement"
        in result.stdout + result.stderr
    )


def test_variable_pip_version_is_not_an_exact_pin(tmp_path):
    workflow = """\
jobs:
  build:
    steps:
      - run: python3 -m pip install demo==$DEMO_VERSION
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "demo==$DEMO_VERSION is installed with no exact version" in (
        result.stdout + result.stderr
    )


def test_editable_vcs_requirement_is_not_mistaken_for_pinned(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: python3 -m pip install --require-hashes -r requirements.txt
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(
        tmp_path,
        workflow,
        "--strict",
        requirements="foo==1.0 --hash=sha256:0123456789abcdef\n-e git+https://example.com/bar.git\n",
    )
    assert result.returncode == 1
    assert "no SHA-256 for every requirement" in result.stdout + result.stderr


def test_pip_checks_every_chained_install(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: python3 -m pip install --require-hashes -r requirements.txt && python3 -m pip install evil
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(
        tmp_path,
        workflow,
        "--strict",
        requirements="pytest==8.4.2 --hash=sha256:0123456789abcdef\n",
    )
    assert result.returncode == 1
    assert "must use pip --require-hashes" in result.stdout + result.stderr


def test_mixed_manager_commands_check_each_install(tmp_path):
    workflow = """\
jobs:
  deploy:
    steps:
      - run: python3 -m pip install evil && npm ci
        env:
          TOKEN: ${{ secrets.TOKEN }}
"""
    result = run_check(tmp_path, workflow, "--strict")
    assert result.returncode == 1
    assert "must use pip --require-hashes" in result.stdout + result.stderr


def test_report_only_returns_success_for_findings(tmp_path):
    workflow = "jobs:\n  build:\n    steps:\n      - run: npm install markdownlint-cli\n"
    result = run_check(tmp_path, workflow)
    assert result.returncode == 0
    assert "outside the #1037 rule" in result.stdout


def test_workflow_changes_select_lint_job():
    workflow = (ROOT / ".github" / "workflows" / "lint.yml").read_text()
    lint_selection = workflow.split("case \"$f\" in", 1)[1].split("esac", 1)[0]
    match = re.search(r"(?m)^\s*(\.github/workflows/\S+)\)\s+lint=true", lint_selection)
    assert match
    workflow_pattern = match.group(1)
    assert fnmatch(".github/workflows/workers-build.yml", workflow_pattern)
