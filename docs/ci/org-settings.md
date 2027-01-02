---
sidebar_position: 24
title: "tuna-os org settings inventory (Actions / runners / rulesets)"
---

> Dated **2026-12-27**. Issue #5. Current overall state:
> [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md). Security line:
> [runner-plan.md](https://github.com/tuna-os/ci/blob/main/docs/runner-plan.md#security-line-non-negotiable).

Sources: maintainer's 2026-12-17 drift-check comment on #5 (first
local run of `scripts/org-drift-check.py`), STATUS.md (2026-12-17),
docs/runner-plan.md, and the workflows in this repo. This agent has
no org-admin credentials, so the org-level values here were not
re-read on 2026-12-27. The per-repo ruleset table in section 3 comes
from the 2026-12-27 `org-drift-check.yml` run
[52126248516](https://github.com/tuna-os/ci/actions/runs/52126248516).
Items marked **not captured** need a maintainer
(or the drift token) to fill in.

Names and scope only; never record secret values.

## 1. Actions settings

| Setting | State (2026-12-17) | Target | As-code decision |
|---|---|---|---|
| `default_workflow_permissions` | **write** | read | **Known drift**, awaiting maintainer decision (see Open items). Detected by drift script. |
| `allowed_actions` | all | review (consider `selected` / SHA-pin) | Report only. Policy not yet decided. |
| `enabled_repositories` | all | review | Report only. |
| `sha_pinning_required` | false | review | Report only. |
| `can_approve_pull_request_reviews` | true | review | Report only. |
| Fork-PR approval policy | **not captured** (asserted by the script once `ORG_DRIFT_TOKEN` exists; unverified until a token-backed run) | `all_external_contributors` | UI-verify as fallback; see section 6. |
| Cache / artifact retention | **not captured** | n/a | No as-code; record in UI audit. Cache cap context: [cache-strategy.md](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md). |
| Enterprise-level policies | **not captured** (needs an enterprise-admin read) | n/a | No as-code; record in UI audit. |

**Decision: script-based audit (no Terraform).** One-seat org;
`config/org-settings.expected.json` holds the expected policy and
`scripts/org-drift-check.py` reads and reports, never writes.
Revisit as-code writes only if drift recurs.

## 2. Runner groups, labels, hosted runners

| Group | Visibility | Repos | Notes |
|---|---|---|---|
| Default | all | all | Must hold no scale sets we control. |
| `tuna-ci-bihar` (id 10) | selected | tuna-os/tunaOS, ci, tuna-mail, escape-hatch, spindle | ARC ephemeral scale set, label `tuna-ci-bihar`, max 4 runners. `allows_public_repositories: true` because the selected repos are public. |
| `tuna-desktop-karnataka` | selected | tuna-os/iso-builder, tuna-desktop, tunaOS | Legacy karnataka lane, audited as correctly selected. Prune or revive with #3. Karnataka ARC is DiskPressure-blocked (STATUS.md). |

- Ephemeral scale sets register runners only while jobs run, so an
  empty org runner list at idle is expected.
- **Hosted-runner configurations (larger runners): zero.** Standard
  hosted pool limit is 180 concurrent jobs since the Enterprise
  upgrade (STATUS.md).
- Group workflow restrictions are not used (per-path restriction
  would break the selected repos' own workflows); trust by event is
  workflow policy, enforced by review.

**Decision: as-code (audit).** Group membership is the main
exposure control, so the drift script asserts visibility and exact
repo sets for both groups and notes unexpected groups.

## 3. Rulesets, branch protection, merge queue

Per-repo rulesets, merge queue and required checks for the repos
listed in `config/org-settings.expected.json` (tunaOS,
tuna-desktop, iso-builder, ci, bst-ci) are now **reported** by
`scripts/org-drift-check.py --repo-only`. The 2026-12-27 repo-only
run (`ORG_DRIFT_TOKEN` still unset), using the default
`GITHUB_TOKEN`, read the rulesets of all five configured repos. For
each ruleset the script prints name, target, enforcement, whether a
`merge_queue` rule is present, and the sorted
`required_status_checks` contexts; unreadable endpoints become
notes. This section is report-only (never drift). Classic branch protection (`repos/<repo>/branches/<b>/protection`)
and merge-queue parameters (group size, wait time) are **not
reported**: the script sees only whether a `merge_queue` rule exists
in a ruleset. Org-level rulesets are still reported only with
`ORG_DRIFT_TOKEN`; Enterprise-level policies are **not captured**
because they need an enterprise-admin read. Context: the merge
queue was cut to 4 jobs on 2026-12-17
([ci-wins-2026-12-18.md](https://github.com/tuna-os/ci/blob/main/docs/ci-wins-2026-12-18.md)).

**Per-repo rulesets (run 52126248516, 2026-12-27)**

| repo | ruleset | target | enforcement | merge queue | required checks |
|---|---|---|---|---|---|
| tuna-os/tunaOS | (name cut off in the log tail) | branch | active | yes | Lint, Ratchet, Unit Tests, gnome-setup series builds |
| tuna-os/tunaOS | prod branches | branch | disabled | yes | none |
| tuna-os/tuna-desktop | baseline: protect default branch | branch | active | no | none |
| tuna-os/tuna-desktop | release tags: no delete or move (installer#529) | tag | active | no | none |
| tuna-os/tuna-desktop | merge-queue | branch | active | yes | ci-gate |
| tuna-os/iso-builder | baseline: protect default branch | branch | active | no | none |
| tuna-os/iso-builder | release tags: no delete or move (installer#529) | tag | active | no | none |
| tuna-os/iso-builder | tier-b: required checks | branch | active | no | native-linux, qualification-contract, wasm |
| tuna-os/ci | baseline: protect default branch | branch | active | no | none |
| tuna-os/ci | release tags: no delete or move (installer#529) | tag | active | no | none |
| tuna-os/bst-ci | baseline: protect default branch | branch | active | no | none |
| tuna-os/bst-ci | release tags: no delete or move (installer#529) | tag | active | no | none |

- The log tail used was truncated, so tunaOS may have more rulesets
  that came before the listed one.
- The tunaOS `prod branches` ruleset is **disabled**.

**Decision: as-code reporting, no as-code writes.** The expected
policy and repo list live in `config/org-settings.expected.json`
and live settings are checked against them by
`scripts/org-drift-check.py`. Required check names are coupled to
workflow job names, so writes are not worth the churn; reconsider
a read-only snapshot diff if a required check is renamed and
silently stops gating. Rulesets are already org-wide on this plan;
Enterprise-only features are not needed
([enterprise-perks-for-ci.md](https://github.com/tuna-os/ci/blob/main/docs/enterprise-perks-for-ci.md)).

## 4. Secrets and variables (names and scope only)

Referenced by workflows in this repo:

| Name | Kind | Used by | Scope |
|---|---|---|---|
| `ORG_DRIFT_TOKEN` | repo secret | org-drift-check.yml | tuna-os/ci. **Set**; first token-backed run 2026-12-27 (run 52150521963) got 403 on org runner groups: the token lacks the runner-groups permission. Needs org Self-hosted runners (read) and Administration (read); plus repo Administration and Metadata (read) for per-repo rulesets. Permission names are from GitHub's REST docs, unverified until the next token-backed run. |
| `GITHUB_TOKEN` | automatic | other workflows | per job |

Org-level and other repos' secrets/variables: **not captured**
(including the hosted-vs-self-hosted runner label variable from the
runner plan). **Decision: no as-code.** Inventory names only; values
must never enter the repo.

## 5. GitHub Apps / automation identities

- **ARC (bihar)**: runner scale set auth. Direction is a GitHub App,
  not a PAT ([runner-plan.md](https://github.com/tuna-os/ci/blob/main/docs/runner-plan.md) security line).
  Which auth is installed live: **not captured**.
- **Hive** (`tuna-reef-hive[bot]`): triage/automation account seen
  on issues. Installation scope and permissions: **not captured**.
- **CI**: no App token used by workflows in this repo yet (drift
  check will accept an App installation token in place of a PAT).

**Decision: no as-code.** List installed Apps and their permissions
during the UI audit; a PAT-to-App move for the drift token is
preferred.

## 6. Fork-PR approval vs the security line

Security line: fork-PR code never runs on karnataka containers;
self-hosted is trusted work only; ephemeral runners only.

- Target policy: require approval for **all outside collaborators**.
- Now asserted by the drift script via
  `orgs/tuna-os/actions/permissions/fork-pr-contributor-approval`
  (`approval_policy` must be `all_external_contributors`) once
  `ORG_DRIFT_TOKEN` exists. The endpoint result is **unverified until
  a token-backed run**; if unreadable the script notes it and the
  org-UI check is the fallback.
- Structural mitigations independent of that setting: both
  self-hosted groups are `selected`-visibility (not Default); fork
  PRs stay on hosted runners (Phase 1); karnataka is not serving
  jobs. Gap: `tuna-ci-bihar` allows public repos, so safety against
  fork PRs there rests on workflow event gating (push to main,
  merge queue, schedule, dispatch) plus the approval setting.

Status: **consistent in design, not verified in the org UI.**

## 7. Drift coverage

`config/org-settings.expected.json` holds the expected policy:
runner groups and their exact repo sets, `default_workflow_permissions`
target read, `fork_pr_approval` target
`all_external_contributors`, and the `repos` list.
`scripts/org-drift-check.py` (weekly via
`.github/workflows/org-drift-check.yml`, read-only, top-level
`permissions: {}`) asserts runner-group visibility and repo
membership, default token permissions, and the fork-PR approval
policy, and reports `allowed_actions`, `enabled_repositories`,
`sha_pinning_required`, `can_approve_pull_request_reviews` and org
rulesets (name, target, enforcement; never drift) — all once
`ORG_DRIFT_TOKEN` exists. Per-repo rulesets, merge queue presence
and required checks from `config/org-settings.expected.json` are
reported by `--repo-only`; without the secret the workflow emits a
`::warning::` and runs it with `contents: read` and `github.token`
(report-only, no drift exit). The 2026-12-27 run read all five
repos this way, so per-repo ruleset values are recorded in
section 3. The org-level checks (runner groups,
`default_workflow_permissions`, fork-PR approval, org rulesets) are
still skipped until `ORG_DRIFT_TOKEN` exists (tracked in
[tuna-os/ci#185](https://github.com/tuna-os/ci/issues/185)). The secret is
set only on the step that runs the script, not job-wide.
Not covered: secrets, Apps, retention, Enterprise-level policies.
`default_workflow_permissions=write` is a known drift awaiting the
maintainer's decision; the full check fails on drift once the
token secret exists and the drift is resolved or the expectation
changed.

## Open items for the maintainer (issue stays open)

1. Add organization **Self-hosted runners (read)** to the existing
   `ORG_DRIFT_TOKEN` token (and confirm Administration read), then
   re-run `org-drift-check.yml`. The script no longer stops at the
   runner-groups 403: it reports the other org checks and exits 2.
2. Decide on `default_workflow_permissions` write → read (audit
   workflows that rely on write first).
3. Fork-PR approval policy: verified automatically on the first
   run that has the token; if the endpoint is unreadable, verify in
   org settings and record the result here.
4. Fill the **not captured** rows: org secrets/variables, installed
   Apps, retention, Enterprise-level policies, and org-level
   rulesets. Per-repo ruleset and merge queue values are recorded in
   section 3 (2026-12-27). The org-level checks stay skipped until
   `ORG_DRIFT_TOKEN` exists (#185).
5. Decide `allowed_actions` / SHA-pinning posture.

Any setting change that affects queue or throughput needs
before/after numbers via #1 ([measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md)).
