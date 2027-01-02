---
sidebar_position: 32
title: "Scheduled-run rollout issues (issue #29)"
---

Policy: [schedule-policy.md](https://github.com/tuna-os/ci/blob/main/docs/schedule-policy.md). Workflow files live
in other repos and are not editable from this repo; file each body
below in its repo as a Hive-ready issue. Figures are quoted from #29
and are **unverified** here. Before filing, run
`scripts/schedule-audit.py --repos <repo>` (bare name, e.g.
`--repos tuna-desktop,spindle`; the script prepends `tuna-os/`) to get the exact
workflow files, crons and current gate/concurrency state.

## Filing

`python3 scripts/file-schedule-rollout.py` prints the issues (dry run,
no network). `python3 scripts/file-schedule-rollout.py --apply
[--repos a,b]` files them, skipping repos that already have an open
issue with the same title; `--repos` adds the section 5 issue for those
bare repo names. Needs a `gh` login that can open issues in tuna-os repos.

## Order (per repo, one PR per step)

1. SHA-skip gate (schedule events only): call the reusable
   `tuna-os/ci/.github/workflows/reusable-schedule-gate.yml@main`
   (caller snippet in schedule-policy.md "Reusable form"). 2. Real concurrency group.
2. Stagger within 02:00-12:00 UTC. 4. Hourly crons to `0 */6 * * *`.
Steps 1 and 2 drop no coverage; batch 1-3 in one PR per repo.

## Common acceptance criteria (copy into each issue)

- Push, pull_request and workflow_dispatch runs are never skipped.
- No gate dropped: a scheduled run on a SHA with no successful run of
  the same workflow still runs in full.
- Concurrency group has no `github.run_id`
  (`${{ github.workflow }}-${{ github.ref }}`, `cancel-in-progress: false`).
- Cron minute/hour differ from other workflows in the same repo; no
  new cron lands in 02-08 UTC unless justified.
- 7-day before/after of job-min/day, jobs/run, peak concurrent slots,
  wall critical path and failure rate, recorded in
  [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md). Baseline: #29 section there.

## 1. tuna-os/tuna-desktop

**Title:** ci(schedule): skip scheduled ci when HEAD SHA already passed

- Today: scheduled ci duplicates same-day push/PR runs; #29
  reports "scheduled ci 533-570 failure 8/11" (unverified).
- Change: call the reusable gate (step 1, schedule-policy.md "Reusable form"); stagger cron.
- Acceptance: paste the common criteria block above into the filed issue.

## 2. tuna-os/gtk-office-suite (gtk)

**Title:** ci(schedule): gate and stagger the daily stack

- Today: daily stack ~450 job-min/day (unverified).
- Change: reusable gate (step 1); stagger each daily workflow to a distinct hour in
  02-12 UTC; concurrency group per policy.
- Acceptance: paste the common criteria block above into the filed issue.

## 3. tuna-os/spindle

**Title:** ci(schedule): gate compliance and stagger crons

- Today: compliance ~143 job-min/day (unverified).
- Change: reusable gate (step 1); stagger; concurrency group per policy.
- Acceptance: paste the common criteria block above into the filed issue.

## 4. tuna-os/hive

**Title:** ci(schedule): replace run_id concurrency group, move hourly cron to 6h

- Today: group contains `github.run_id` so it never limits;
  ~500 job-min/day intended vs 85 actual (unverified). Hourly cron
  would add latent load if delivery improves.
- Change: group `${{ github.workflow }}-${{ github.ref }}`,
  `cancel-in-progress: false`; cron `0 */6 * * *`; reusable gate (step 1).
- Acceptance: paste the common criteria block above into the filed
  issue. Cadence change is the approved
  decision (c) in schedule-policy.md; a faster cadence needs its own
  justification.

## 5. Remaining repos

The other repos with `on: schedule` (the audit lists them; 9 repos
total per #29) each get the same issue: reusable gate (step 1), group, stagger, and
6h cadence for any hourly cron. Title:
`ci(schedule): gate, group and stagger scheduled workflows`.

## Measurement

Issue #29 stays open until each repo change has merged and its 7-day
after-measurement is in measurement.md.
