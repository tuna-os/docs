---
sidebar_position: 24
title: "tuna-os org settings inventory (Actions / runners / rulesets)"
---

> Dated **2026-12-19**. Issue #5. Current overall state:
> [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md). Security line:
> [runner-plan.md](https://github.com/tuna-os/ci/blob/main/docs/runner-plan.md#security-line-non-negotiable).

Sources: maintainer's 2026-12-17 drift-check comment on #5 (first
local run of `scripts/org-drift-check.py`), STATUS.md (2026-12-17),
docs/runner-plan.md, and the workflows in this repo. This agent has
no org-admin credentials, so nothing here was re-read from the API
on 2026-12-19. Items marked **not captured** need a maintainer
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

**Decision: script-based audit (no Terraform).** One-seat org;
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

**Not captured** per top repo (tunaOS, tuna-desktop, iso-builder,
ci, bst-ci). To fill in: required checks, merge-queue on/off and
its settings, org-level vs repo-level rulesets. Context: the merge
queue was cut to 4 jobs on 2026-12-17 ([ci-wins-2026-12-18.md](https://github.com/tuna-os/ci/blob/main/docs/ci-wins-2026-12-18.md)).

**Decision: no as-code yet.** Required check names are coupled to
workflow job names, so changes are infrequent and visible in review.
Reconsider an API export (read-only snapshot diff) if a required
check is renamed and silently stops gating. Rulesets are already
org-wide on this plan; Enterprise-only features are not needed
([enterprise-perks-for-ci.md](https://github.com/tuna-os/ci/blob/main/docs/enterprise-perks-for-ci.md)).

## 4. Secrets and variables (names and scope only)

Referenced by workflows in this repo:

| Name | Kind | Used by | Scope |
|---|---|---|---|
| `ORG_DRIFT_TOKEN` | repo secret | org-drift-check.yml | tuna-os/ci. **Not yet set** (open item). Needs org Administration + Actions read. |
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

`scripts/org-drift-check.py` (weekly via
`.github/workflows/org-drift-check.yml`, read-only,
`permissions: {}`) covers: runner-group visibility and repo
membership, and default token permissions. It only reports
`allowed_actions`, `enabled_repositories`, `sha_pinning_required`,
`can_approve_pull_request_reviews`. It also asserts the fork-PR
approval policy (`all_external_contributors`) and reports org
rulesets (name, target, enforcement; never drift), both once
`ORG_DRIFT_TOKEN` exists. Not covered: merge queue settings,
secrets, Apps, retention.
`default_workflow_permissions=write` is a known drift awaiting the
maintainer's decision; the scheduled run fails until the token
secret exists and the drift is resolved or the expectation changed.

## Open items for the maintainer (issue stays open)

1. Create the `ORG_DRIFT_TOKEN` repo secret (fine-grained PAT or
   App token: org Administration + Actions read).
2. Decide on `default_workflow_permissions` write → read (audit
   workflows that rely on write first).
3. Fork-PR approval policy: verified automatically on the first
   run that has the token; if the endpoint is unreadable, verify in
   org settings and record the result here.
4. Fill the **not captured** rows: rulesets/merge queue, org
   secrets/variables, installed Apps, retention.
5. Decide `allowed_actions` / SHA-pinning posture.

Any setting change that affects queue or throughput needs
before/after numbers via #1 ([measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md)).
