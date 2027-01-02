---
sidebar_position: 9
title: "Buzzsaw snapshot (issue #54, first part)"
---

Weekly read-only `buzzsaw measure` + `diagnose` for tuna-desktop, tunaOS and
gtk-office-suite, tracking **runner-min per merged PR** as the CI efficiency
KPI. Source evaluation: tuna-os/ci#54 (2026-12-18, read-only).

- Script: `scripts/buzzsaw-snapshot.sh` (`--help`, `--dry-run` print the plan).
- Workflow: `.github/workflows/buzzsaw-snapshot.yml` (Mondays 14:43 UTC).
  Builds hivecommons/buzzsaw at the pinned SHA
  `c3a1c62e8396129e301ecc1bdc169d426921ee0c`; the repo variable
  `BUZZSAW_REF` (full 40-hex SHA) overrides it, and an empty value skips
  with a warning. Results go to the
  step summary and a 90-day artifact; nothing is committed back.
- Read-only: only `measure` and `diagnose`; never `queue run`, `unstick`
  or `--apply`. The default token cannot read other repos' Actions data, so
  repos it cannot read yield warnings and partial results.
- The `--repo/--branch/--since/--until` flags were verified against the
  buzzsaw source at the pinned SHA (`cmd/buzzsaw/common.go`, shared by
  `measure` and `diagnose`); the token is read from `GH_TOKEN`.

## Baseline (window 2026-12-11 → 2026-12-18, branch main)

| Repo | Merged PRs | Heads/PR | Runner-min/merged PR mean | p50 | p90 | Total min (7d) | Queue wait p90 | Job fail / cancel |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| tuna-desktop | 128 | 2.27 | 187 | 52 | 322 | 28,682 | 398s | 9.9% / 17.1% |
| tunaOS | 61 | 1.69 | 240 | 149 | 583 | 28,397 | 676s | 8.3% / 12.4% |
| gtk-office-suite | 122 | 1.75 | 232 | 162 | 440 | 36,264 | 3s | 3.3% / 12.9% |

Use `measure` for the per-merged-PR figure and `diagnose` for sink ranking
(diagnose attributes more run types, so its min/head is higher).

## Trend

Append one row per weekly snapshot, with the estimated share.

**Rows with an estimated share cannot be compared with each other.** Buzzsaw
reads job times for at most 300 runs per command (`BUZZSAW_JOB_BUDGET`) and
counts every other run as one job with the run's elapsed time. For tuna-desktop,
2026-12-22 to 2026-12-24, the default gave 102 runner-min per merged PR with 66%
of the runs estimated; with every run measured it was 271. A report that holds
estimates starts with `ESTIMATE` and the share. To measure every run, run the
script with `BUZZSAW_JOB_BUDGET` above the number of runs in the window and a
token whose request limit allows it (one request per run).

| Window end | Repo | Runs estimated | Runner-min/merged PR mean | p50 | p90 | Heads/PR |
|---|---|---:|---:|---:|---:|---:|
| 2026-12-18 (baseline) | tuna-desktop | not recorded | 187 | 52 | 322 | 2.27 |
| 2026-12-18 (baseline) | tunaOS | not recorded | 240 | 149 | 583 | 1.69 |
| 2026-12-18 (baseline) | gtk-office-suite | not recorded | 232 | 162 | 440 | 1.75 |
| 2026-12-20 (run 50612384154) | tuna-desktop | 32% | 372 | 47 | 1418 | 2.16 |
| 2026-12-20 (run 50612384154) | tunaOS | 85% | 207 | 69 | 388 | 1.83 |
| 2026-12-20 (run 50612384154) | gtk-office-suite | 91% | 264 | 126 | 485 | 1.97 |
| 2026-12-21 (run 50911944517) | tuna-desktop | 36% | 487 | 147 | 1453 | 2.44 |
| 2026-12-21 (run 50911944517) | tunaOS | 86% | 306 | 58 | 598 | 2.18 |
| 2026-12-21 (run 50911944517) | gtk-office-suite | 91% | 252 | 126 | 469 | 1.90 |
| 2026-12-24 (2 days, measured locally, buzzsaw 105b2f2) | tuna-desktop | **0%** | 271 | 89 | 693 | 2.21 |

- gtk-office-suite `diagnose` failed on a transient GitHub 500 in that run,
  so the script now retries each failed command once
  (`BUZZSAW_RETRY_DELAY`, default 60s; first attempt's stderr kept in
  `<repo>.<cmd>.err.1`).

## Remaining for #54

- Accumulate 3–4 weekly Monday rows and compare them against the baseline.
- Review the unstick dry-run once with hive-lite (tuna-os/hive-lite#141).
- Revisit the queue decision after #2067/#2068 land and heads/PR is
  re-measured.
