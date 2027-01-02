---
sidebar_position: 2
title: "Contributing"
---

Thank you for your contribution to `bst-ci`! Other repositories can call the shared workflows for GitHub Actions in this repository. The repository also supplies the scripts that make the build matrix for BuildStream desktop images across `tuna-os` (such as `tuna-os/tromso` and `tuna-os/brussels`).

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Development and Local Verification

You can verify all workflows and scripts in this repository on your own machine. You do not need BuildStream, Podman, or a live runner for a chunked build.

### 1. Run the Unit Tests

The unit tests cover the logic that plans the build matrix (`scripts/ci-build-matrix.py`). They also cover the static lint of `.bst` elements (`scripts/lint_bst.py`).

Prerequisites:

- Python 3.10+
- `pytest` and `PyYAML`

```bash
pip install pytest pyyaml
pytest tests/pytest/ -v
```

CI also runs `ruff` on the Python files. The rules are in `ruff.toml`:

```bash
pip install ruff
ruff check .
```

### Mutation Test the Planning and Cache Logic

`mutmut` checks whether the focused offline tests catch small changes in the
planner, alignment report, cache retention policy, and cached-stage selection.
Install and run it from the repository root:

```bash
pip install mutmut
mutmut run
mutmut results
```

The mutation scope is the decision logic, not CLI argument handling or
human-readable reports. The `no mutate` pragmas mark those boundaries and the
GitHub HTTP transport; `GitHub.delete` remains included and is tested with a
fake opener. The four source files stay explicitly listed in `pyproject.toml`.

All survivors must be classified. The expected equivalent mutations in the
current scope are:

| Code | Why the survivor is equivalent |
|---|---|
| `graph_plan._parse_dep_list` | Empty text and `[]` both yield no entries; non-list lines are ignored. |
| `graph_plan.compute_waves` | A changed `max(..., default=...)` value only affects the no-wave case, which still creates an empty list. |
| `graph_plan.plan_graph` | Missing `deps_of` defaults cannot occur for names in `wanted`; the one-job peel guard cannot qualify a closure above 1.25 times total work; a peeled aggregate always leaves its private dependencies in `wanted`; and the room decrement mutant only delays candidates, which are reconsidered with the recomputed remaining budget. The fit-condition variants also select the same job: positive-overlap candidates outrank disjoint ones, otherwise the lightest fitting job is the fallback choice. |
| `graph_plan.round_robin` | The changed condition only affects empty remainder/zero chunks, where the resulting chunk list is still empty. |
| `alignment_check.check` | `False`, `None`, and the omitted default have identical falsiness for unavailable elements; a junction dependency in `todo` already has its source because input is in dependency-first stage order. |
| `alignment_check.read_allow` | Changing the split limit still returns the text before the first `#`. |
| `cache_retention.tags_of` | The alternate missing-value defaults are normalized by the following `or []` / `or {}`. |
| `cache_retention.timestamp` | The surviving search-string mutations do not match GitHub's uppercase-`Z` or numeric-offset timestamps. |
| `GitHub.delete` | `urllib.parse.quote` always leaves `X` unescaped, so changing `safe=""` to `safe="XXXX"` does not change the URL. |
| `cached_stages.plan` | Missing `final_key` as `None` or `""` is equivalent: both are false and produce an empty `final_tag`. |

The one reported timeout is the mutation that changes `if not take` to
`if take` in `plan_graph`: when no sink fits the peel budget, the loop makes
no progress. `test_peel_keeps_an_expensive_sink` reaches that case; this is a
known non-terminating mutant, not an unexplained behavioral survivor. No
mutants are left in the no-test category: the earlier untested `GitHub.delete`
mutations are now exercised by a fake-opener URL test. New boundary tests pin
the planner's balance/peel thresholds, best-overlap assignment, fallback
costs, and the retention grace boundary.

### 2. Lint the Workflows and the YAML

CI uses `actionlint` and `yamllint` to lint the workflows in `.github/workflows/`. Make sure that each YAML file that you change passes these linters on your machine.

The `yamllint` step in `.github/workflows/test.yml` checks the full tree with a relaxed configuration (`config_data`). The default `yamllint` configuration reports errors that CI does not report, for example long lines. To get the CI result, use the same configuration:

```bash
yamllint -d '{extends: default, rules: {line-length: disable, document-start: disable, truthy: disable, comments-indentation: disable, braces: {level: warning, max-spaces-inside: 1}, brackets: {level: warning, max-spaces-inside: 1}}}' .
actionlint
```

If you change `config_data` in `test.yml`, change this command too.

### 3. Static Lint of `.bst` Elements

`scripts/lint_bst.py` does structural checks on `.bst` files. It also cross-checks the junction references in them. It does not fetch the external junction repositories:

```bash
# Structural check on an element tree
python3 scripts/lint_bst.py path/to/elements

# Check unconfirmed dependencies on newly added elements
python3 scripts/lint_bst.py path/to/elements --check-new path/to/elements/new-element.bst
```

### 4. Lock the Actions

`.github/workflows/actions-security.yml` runs on each pull request and on each push to `main`. It has two jobs:

- `lockfile` runs `gh actions-lock --verify` from the [`github/gh-actions-lock`](https://github.com/github/gh-actions-lock) extension. The job fails when `.github/workflows/actions.lock` does not agree with the `uses:` lines in the workflows. It also fails when a locked pin does not verify upstream.
- `zizmor` runs the [zizmor](https://docs.zizmor.sh/) security linter on the workflows. The job fails when zizmor reports a problem.

The `gh actions-lock` command writes `actions.lock`. Do not edit that file by hand. The extension needs the GitHub CLI, and you must sign in with `gh auth login`. When you add a workflow or change a `uses:` line, run these commands from the root of the repository:

```bash
gh extension install github/gh-actions-lock --pin v0.4.1
gh actions-lock --no-narrow
```

Pin each external action to a full commit SHA, with the version in a comment: `uses: owner/action@<sha>  # v1.2.3`. `tests/pytest/test_workflow_pinning.py` checks this. Without `--no-narrow`, `gh actions-lock` changes the SHAs back to tags.

Then commit the new lockfile in the same pull request. `gh actions-lock --verify-local` is an offline check. It makes sure that each `uses:` line has an entry in the lockfile. It does not verify the source of the pin.

If zizmor reports a problem that you accept, add a `# zizmor: ignore[<rule>] <reason>` comment to that line. The `uses:` lines in `.github/workflows/canary.yml` have examples.

## Guidelines for Changes

1. **Keep the interface contracts**: Before you change `inputs:` or `outputs:` in `.github/workflows/multirunner-build.yml`, make sure that the consumer repositories still work with them. The Consumers table in `README.md` lists them. For `.github/workflows/lint-bst.yml`, also check `tuna-os/athens`.
2. **DCO Sign-off**: All commits must include a `Signed-off-by:` line (`git commit -s`).
3. **No Direct Merges**: Open a Pull Request for review.
