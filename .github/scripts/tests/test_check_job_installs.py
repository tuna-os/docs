import subprocess
import sys
from pathlib import Path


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


def test_report_only_returns_success_for_findings(tmp_path):
    workflow = "jobs:\n  build:\n    steps:\n      - run: npm install markdownlint-cli\n"
    result = run_check(tmp_path, workflow)
    assert result.returncode == 0
    assert "outside the #1037 rule" in result.stdout
