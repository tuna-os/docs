---
sidebar_position: 39
title: "Workflow consolidation decision record (issue #4)"
---

Dated 2026-12-20. Decisions recorded on the maintainer's behalf
(hive-lite ruling on tuna-os/ci#4). Docs-only slice: no workflow
files or other repos are changed here.

## 1. Placement decision

| Where | What lives there |
|---|---|
| `tuna-os/ci` (this repo) | Org-wide CI defaults that are not about BuildStream: concurrency/cancel defaults ([reusable-ci.yml](https://github.com/tuna-os/ci/blob/main/.github/workflows/reusable-ci.yml)), the schedule SHA-skip gate ([reusable-schedule-gate.yml](https://github.com/tuna-os/ci/blob/main/.github/workflows/reusable-schedule-gate.yml)), and future setup/lint tiers. |
| `tuna-os/bst-ci` | BuildStream reusable workflows. Stays there. |
| Each repo | Image-build and publish specifics. |

- Callers pin `@main` for now.
- Any third-party action used inside a shared workflow must be pinned
  by full commit SHA, with a version comment. The current shared
  workflows use no third-party actions, so nothing needs pinning today.

## 2. Merge queue decision

Native GitHub merge queue, with a fast `pull_request` tier and a heavy
`merge_group` tier, as already recommended in
[job-fanout.md](https://github.com/tuna-os/ci/blob/main/docs/job-fanout.md#merge-queue-use-githubs-tier-the-checks).
That section is the canonical text; it is not copied here. No bors-style
bot unless the native queue proves insufficient with data.

## 3. First shared workflow and pilot

- Workflow: [reusable-schedule-gate.yml](https://github.com/tuna-os/ci/blob/main/.github/workflows/reusable-schedule-gate.yml)
  (policy: [schedule-policy.md](https://github.com/tuna-os/ci/blob/main/docs/schedule-policy.md)).
- Pilot: `tuna-os/tuna-desktop`, per
  [schedule-rollout.md](https://github.com/tuna-os/ci/blob/main/docs/schedule-rollout.md) section 1 (issue #29).
- Measurement: the rollout's 7-day before/after in
  [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md) (scheduled-run load baseline,
  issue #29). Not duplicated here.

## 4. Inventory

Source: `scripts/workflow-audit.py`, run 2026-12-17 (issue #4 audit
comment).

| Repo | Workflows |
|---|---|
| tuna-desktop | 19 |
| installer | 31 |
| tunaOS | 94 |
| tuna-mail | 30 |
| spindle | 14 |
| escape-hatch | 58 |
| gtk-office-suite | 33 |
| tunaos-packages | 39 |

Finding: push+pull_request double runs are already fixed org-wide.
Every push+PR workflow restricts `push` to the integration branch(es).
The apparent exceptions were parser false positives (the word "push"
in comments).

## 5. Demand-cut checklist status

| Item | Status |
|---|---|
| Concurrency / cancel | Rule of 2026-12-18 in [main-cancel-superseded.md](https://github.com/tuna-os/ci/blob/main/docs/main-cancel-superseded.md): verification-only workflows cancel superseded main runs; publishing workflows keep PR-only cancel. |
| Push+PR double runs | Done org-wide (section 4). |
| Scheduled runs | [schedule-policy.md](https://github.com/tuna-os/ci/blob/main/docs/schedule-policy.md); rollout in [schedule-rollout.md](https://github.com/tuna-os/ci/blob/main/docs/schedule-rollout.md). |
| Merge queue | Decided (section 2); per-repo adoption as issues in those repos, tuna-desktop first. |

### Which 2026-12-17 audit findings stand

1. gtk-office-suite `ci.yml` main-cancel: superseded by the 2026-12-18
   rule for check-only workflows.
2. gtk-office-suite `render-parity.yml` main-cancel: superseded the
   same way. Its `event_name` grouping is already covered by
   [main-cancel-superseded.md](https://github.com/tuna-os/ci/blob/main/docs/main-cancel-superseded.md) section 4.
3. tunaos-packages `package-factory.yml` (main-push cancel on a
   workflow that may publish): stands. Goes out as an issue in
   tunaos-packages.
4. tuna-mail `build-scripts.yml` (no concurrency group): stands. Goes
   out as an issue in tuna-mail.
