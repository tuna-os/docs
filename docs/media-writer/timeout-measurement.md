---
sidebar_position: 10
title: "Job timeout rollout: 7-day measurement"
---

This is the before and after measurement of
[#359](https://github.com/tuna-os/escape-hatch/issues/359). #517 capped every
job and lowered the Windows E2E caps. It merged on 2026-12-22 at 07:44 UTC.

## Sources

- **Sampled:** the `ci-measure` artifacts of tuna-os/ci runs
  [50910491956](https://github.com/tuna-os/ci/actions/runs/50910491956)
  (before, 2026-12-15 to 2026-12-21, generated 2026-12-21 22:06 UTC) and
  [52411730232](https://github.com/tuna-os/ci/actions/runs/52411730232)
  (after, 2026-12-23 to 2026-12-29 03:05 UTC). They read jobs of at most 40 runs
  per day and repository (`max_runs_per_day=40`). Job totals and peaks are thus
  lower bounds.
- **Run level:** the public GitHub REST API for tuna-os/escape-hatch, read on
  2026-12-29. It covers 2026-12-15 to 2026-12-21 (before) and 2026-12-22 to
  2026-12-28 (after). The anonymous rate limit did not allow a read of the job
  history.

## Figures

| Measure | Before | After | Scope |
|---|---|---|---|
| Job-min/day | 660 (4617 min, 7 days) | 1022 (6130 min, 6 days: 23 to 28) | escape-hatch, sampled |
| Jobs/run | 7.5 (2111 jobs, 280 runs) | 7.7 (1929 jobs, 251 runs) | escape-hatch, sampled |
| Peak concurrent slots | 101 | 101 | **all of tuna-os**, sampled |
| PR workflow wall time, median / p90 (min) | 8.5 / 19.4 | 16.9 / 19.1 | `pr.yml`, see below |
| Run failure rate: failure / (success + failure) | 16.9% (260 of 1534) | 11.5% (324 of 2824) | escape-hatch, all runs |
| Cancelled runs (not in the rate) | 162 | 584 | escape-hatch, all runs |
| Job failure rate | not in the artifact | 3.7% (40 of 1092) | escape-hatch, sampled |

## Limits of these figures

- The after artifact has no data for 2026-12-22. Its 2026-12-29 data is left out.
- The before artifact was made at 22:06 UTC on 2026-12-21, so that day is not
  complete.
- The before artifact has no `conclusion_counts`, also not for 2026-12-21. There
  is no job failure rate to compare.
- The artifacts have no critical-path wall time of a run. The table uses a proxy:
  the time from start to last update of successful first attempts of `pr.yml`.
  It includes queue time. Before: 95 such runs among the newest 100 of 137
  successful runs. After: the newest 100 of 389, so it leans to the end of the
  window.
- Peak concurrent slots are for the whole organization, not this repository.
- The after window includes holidays (2026-12-24 to 2026-12-26).
- The two windows do not have the same work. The differences do not show an
  effect of the caps.

## Did a new cap stop a healthy run?

No. The `e2e` job (140) and the `native-shell` job (45) of
`windows-e2e-hosted.yml` had no cap timeouts. Two `release.yml` runs were
cancelled on 2026-12-24 at a 60-minute cap that #517 did not add or lower: the
job `deployer, shim and GRUB` of `windows-boot-assets.yml`, which normally takes
7 to 11 minutes.

## The check

`.github/workflows/actionlint.yml` now fails on a job without `timeout-minutes`
or with a cap above 240.
