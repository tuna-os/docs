---
sidebar_position: 23
title: "CI measurement"
---

> Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (dated; supersedes
> stale figures in this dated research doc).

Rule: no CI change claims improvement without before/after numbers.
This doc holds the baseline and the phase-0 instrumentation spec.

## Baseline (2026-12-10 → 2026-12-17)

Source: hanthor/dotfiles#498 baseline JSON (2,335 completed runs,
8 repos, capped 300/repo) + queue-watch surveys every 30 min since
2026-12-10.

- ~49,000 min/week summed run wall time ≈ **117 runner-hours/day**
  average, bursty.
- Heaviest: tuna-desktop (~16,147 min; `ci` n=232, median 45 min,
  p90 128 min), tunaos-packages (~9,331), tuna-mail (~7,091),
  escape-hatch (~5,584), gtk-office-suite (~3,657), spindle
  (~3,206), tunaOS (~2,473), Tavern (~630).
- Queue: peaks 96–97 real waiting (2026-12-13, 2026-12-16), 66 on
  2026-12-17 11:22 EST, easing to 40 at 11:52 EST; mostly fresh
  (&lt;1 h), zero superseded PR runs found 2026-12-16. 9 phantom
  Dec-7 runs hold no runners. Survey methodology and dated
  readings: [evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md).
- Concurrency at baseline time: **60 concurrent hosted jobs, saturated almost always** (James, 2026-12-17; superseded later that day by the Enterprise 180 limit — see [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md))
  (screenshot 2026-12-17 12:27 EST: All jobs usage 60/60, all
  Linux, active jobs 29–60+ min old). Correction: the "~21" in
  earlier notes was active *runs*; matrix jobs within runs fill
  the 60 slots. Fair-use throttling on top of saturation is
  James's hypothesis, unproven. API hosted-runners list shows
  zero larger/custom configurations (standard pool is separate).
  Evidence: [evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md).
- Honest limits (the [per-job baseline](#per-job-baseline-issue-1-phase-0)
  below supersedes these run-level estimates): run-level queue wait is unmeasurable from
  `run_started_at` (stamped at creation; only 15/2,335 runs >1 min,
  max 455 min). Wall time ≠ runner-minutes (jobs parallelize
  within runs). 300-cap biases busy repos recent.

The self-hosted drain plan is superseded (closed 2026-12-25); see its
[outcome](https://github.com/tuna-os/ci/blob/main/docs/self-hosted-drain-plan.md#outcome-2026-12-25). The same file keeps
the 2026-12-19 overnight baseline.

Runner-min per merged PR baseline and weekly buzzsaw snapshot:
[buzzsaw-snapshot.md](https://github.com/tuna-os/ci/blob/main/docs/buzzsaw-snapshot.md).

## Per-job baseline (issue #1, phase 0)

Source: `scripts/measure.py`, [data/summaries/2026-12-17.json](https://github.com/tuna-os/ci/blob/main/data/summaries/2026-12-17.json)
(1-day window, completed runs only, job fan-out capped at 40 runs/day/repo,
so a sample, not a census). Wait = job `started_at - created_at`; exec =
`completed_at - started_at`. These replace the run-level estimates above,
which cannot see queue wait.

| repo | runs sampled | jobs | wait p50 / p90 / max (min) | exec p50 / p90 (min) | exec total (min) |
|---|---|---|---|---|---|
| spindle | 97 | 116 | 0.1 / 9.2 / 19.4 | 0.1 / 12.7 | 384 |
| tunaOS | 617 | 304 | 0.0 / 0.1 / 0.3 | 0.0 / 6.2 | 557 |
| ci | 2 | 2 | 0.2 / 1.5 / 1.5 | 0.1 / 0.1 | 0 |

Only 3 of 8 repos were covered; the one-day window is not the 7 days
required before phase-1 runner changes.

### 7-day per-job baseline (2026-12-20)

Source: `ci-measure.yml` workflow_dispatch run
[50603802717](https://github.com/tuna-os/ci/actions/runs/50603802717) on
main (success), artifact `ci-measure` (`measure-summary.json`,
generated_at 2026-12-20T08:48:40Z, window_days 7, job fan-out capped at
40 runs/day/repo, so a sample).

| repo | runs sampled | jobs | phantom excluded | wait p50 / p90 / max (min) | exec p50 / p90 (min) | exec total (runner-min) |
|---|---|---|---|---|---|---|
| tunaOS | 4387 | 2013 | 0 | 0.0 / 0.3 / 61.0 | 0.0 / 11.5 | 6745 |
| tunaOS (rerun, [50613738369](https://github.com/tuna-os/ci/actions/runs/50613738369), generated_at 2026-12-20T10:31:40Z) | 4445 | 1749 | 0 | 0.0 / 0.4 / 61.0 | - | 6633 |

Top tunaOS runner-minutes by workflow, 2026-12-14..20 (summed from the
per-day values):

- Build Icefish: 2320.6
- Build Bonito: 1155.4
- Attest SBOMs: 605.0
- Build Marlin: 333.7
- Live Overlay Artifacts: 149.5
- Build Flounder: 146.4
- Test: 53.1
- Post-Build LUKS E2E: 49.5
- Randomized Tests: 48.8

### 7-day per-job baseline, all 8 default repos (2026-12-15..21 UTC)

Source: `ci-measure-data:summaries/2026-12-21.json` (generated_at
2026-12-21T22:06:42Z, window 2026-12-15..2026-12-21 UTC, job fan-out cap 40
runs/day/repo, `partial` false, `read_errors` empty). Wait is
started-created, exec is completed-started. These come from sampled jobs
(fan-out cap above). Job counts, runner-minutes, wait max and the
concurrency peaks are lower bounds on the true values. The wait and exec
p50/p90 are estimates from a sample: the true percentiles may be higher or
lower, because the completed-run and fan-out selection can bias them either
way. Read them as sample estimates in before/after comparisons.

| repo | runs sampled | jobs | phantom excluded | wait p50 / p90 / max (min) | exec p50 / p90 (min) | runner-min (exec total) |
|---|---|---|---|---|---|---|
| tunaOS | 5718 | 1992 | 0 | 0.0 / 0.3 / 61.0 | 0.0 / 10.0 | 6327 |
| tuna-desktop | 1706 | 5382 | 0 | 0.0 / 4.5 / 51.0 | 0.0 / 15.9 | 26425 |
| tunaos-packages | 2099 | 1839 | 0 | 0.1 / 18.4 / 52.5 | 0.9 / 6.3 | 9316 |
| tuna-mail | 366 | 452 | 1 | 3.7 / 40.0 / 96.0 | 3.4 / 16.4 | 3103 |
| escape-hatch | 1786 | 2111 | 0 | 0.0 / 7.7 / 81.0 | 0.2 / 5.6 | 4617 |
| spindle | 788 | 1201 | 0 | 0.1 / 3.9 / 21.1 | 0.2 / 9.0 | 4176 |
| gtk-office-suite | 4883 | 1073 | 0 | 0.0 / 76.7 / 161.1 | 0.2 / 14.7 | 4616 |
| ci | 82 | 82 | 0 | 0.1 / 0.4 / 20.0 | 0.5 / 39.5 | 937 |

Concurrency (same file, sampled jobs only, a lower bound on true
concurrency): cap 180, 60-min intervals (167 in the window), peak 101
concurrent sampled jobs, `intervals_over_cap` 0, `peak_queued` 997.
Time-weighted mean across intervals, computed from the series: about 5.9
concurrent jobs.

Top 5 workflows per repo by runner-minutes, summed over the 7 days from
`runner_minutes`:

- tunaOS: Build Icefish 2358.7; Tuna PR images 1554.1; Build Bonito 1080.1;
  Attest SBOMs 440.0; Build Marlin 333.7
- tuna-desktop: ci 25822.7; bench-vs-gnome 202.3; Marlin performance
  samples 127.7; marlin-tuna-nightly 81.7; Measured test coverage 80.0
- tunaos-packages: Package Factory pull_request 3931.3; Package Factory
  schedule 3424.0; Package Factory push 933.2; Lint 422.4; Tideforge
  portable payload experiment 163.6
- tuna-mail: Build - Android 2371.9; Quality - Checks 604.3; Security -
  CodeQL 58.7; Quality - Check Markdown 42.6; Tuna Mail - Touchpoints 5.8
- escape-hatch: PR 1888.0; E2E nightly 762.1; E2E Migration Tests 697.9;
  media-writer-release 251.8; E2E matrix (full, script,
  grep=bootables-win11pro) 195.4
- spindle: CI 2100.9; Matrix compliance 1824.6; Release readiness 79.2;
  Coverage 66.9; Performance 34.3
- gtk-office-suite: Render parity 1339.5; CI 948.1; Render parity (real
  documents) 658.4; Mandelbrot 490.8; GUI Tests 446.3
- ci: Slot budget 419.1; CI measure 373.4; Rerun audit 75.7; Buzzsaw
  snapshot 28.7; Bihar runner image 26.0

Current state on #1. Done: a run/job-API collector in `scripts/measure.py`
that records, per job, repo, workflow, event and the created, started and
completed timestamps; the weekly `ci-measure.yml` schedule; the append-only
`ci-measure-data` store (summaries 2026-12-20 and 2026-12-21, plus
`history.jsonl`); per-job queue wait p50/p90 per repo, workflow and event,
runner-minutes and concurrency for all 8 repos over 7 days.

Also done on #1: the job records now keep `labels`, `conclusion`,
`runner_group` (`runner_group_name` from the jobs API) and a `fork` flag
(run `head_repository` differs from `repository`; unknown when either is
missing). Each repo in the summary gets `label_wait_min` (keyed on the
sorted labels joined with `,`, or `(none)`), `fork_wait_min` (`fork`,
`internal`, `unknown`), `runner_group_wait_min` (group name or `(none)`),
each as `{jobs, p50, p90}`, and `conclusion_counts`. The markdown report
adds a top-5 labels table per repo. These keys are left out of the
`history.jsonl` lines. They take effect from the next `ci-measure` run;
the stored summaries and the baseline above predate them and do not carry
these fields.

Plain weekly runs on `main` with complete reads now comment the markdown
summary on #1 through the `post-summary` job of `ci-measure.yml`
(`GITHUB_TOKEN`, `issues: write` only, starting with the next Monday run).

Still open on #1:

- The cross-check against the org Insights Actions Performance Metrics CSV
  export, which needs an org-admin UI export.

Since this baseline `measure.py` also emits, per run:

- `runner_minutes` per repo, workflow and UTC day (per repo in the summary);
- `concurrency`: per `--interval-min` bucket (default 60) the peak and
  time-weighted mean of concurrent sampled jobs, headroom against `--cap`
  (default 180) and `intervals_over_cap`. Because of the sampling cap this
  is a lower bound on true concurrency.

Append-only store: on pushes from `main`, `ci-measure.yml` commits each run
to the orphan branch `ci-measure-data` (never `main`), as github-actions[bot]
with `github.token` only. Layout:

- `summaries/<UTC date>.json`: the full `measure-summary.json`; the step fails
  rather than overwrite an existing date.
- `history.jsonl`: one compact line per run (`generated_at`, `window_days`,
  per-repo summary fields without `runner_minutes`, concurrency
  `peak`/`cap`/`intervals_over_cap`/`peak_queued`), written via
  `measure.py --jsonl` (append mode only).
Each summary and line carries `partial` and `read_errors`; a run where any
GitHub read failed (exit 2) is not pushed, so an unreadable repo is never
stored as a zero-activity week and the same-day rerun is not blocked.
Dispatches from other refs stay report-only. The Insights CSV cross-check is
still open: it needs an org-admin UI export.

Tests: `python3 -m pytest tests/test_measure.py`.

## Hosted-pool collapse 2026-12-19 (issue #2)

Source: maintainer evidence in issue #2 (comment 7867060290),
30-min queue-watch surveys, 63 repos, API job counts (hosted-runners
settings page unverified overnight; cap 180 from 2026-12-17
screenshot). "Real waiting" excludes Dec-7 zero-job phantom runs.
Run-level figures are from the surveys; completed-job samples cannot
include jobs still waiting at a survey snapshot.

**Earlier per-job cross-check:** the sampled per-job data (40
runs/day/repo cap; ci-measure run 50613738369, 2026-12-20) showed max
wait **61 min** for tunaOS and missed the overnight burst. The hourly
sampled series below now captures queued work during part of that
window, but remains a lower bound because of its fan-out cap.

ci-measure run 50654228298 (2026-12-20) was cancelled with no result
(likely the uncapped job fan-out hitting the 60-minute job timeout; not
confirmed).
`scripts/measure.py` now has `--budget-minutes` (default 50): at the
budget it stops fanning out, writes its outputs, marks the summary
`partial` (`partial_reason: "time budget"`) and exits 2, instead of
being cancelled without output.

The first narrow pass dispatched the `CI measure` workflow with
`since=2026-12-19`, `until=2026-12-19`, `max_runs_per_day=0`,
`repos=installer,tunaOS,tuna-desktop,tunaos-packages`. The report
includes per-bucket `queued` jobs and `peak_queued` next to running
peak. Its first result (run 50686178430) was capped at 1,000 installer
runs and is superseded below. `scripts/measure.py` now splits a capped
day into 24 hourly `created=` queries, de-duplicates by run id, and
lists any day or hour that still hits the cap in the per-repo
`truncated_days` field (summary JSON and markdown).

**Hourly-sliced remeasurement:** the maintainer re-dispatched the same
inputs on `main` (run 50710909357, success). `truncated_days` was empty
for all four repos; the API run-list cap did not truncate this sample.

| repo | runs sampled | jobs | wait p50 / p90 / max (min) | truncated days |
|---|---:|---:|---|---|
| installer | 1,099 | 3,379 | 16.4 / 72.4 / 154.8 | - |
| tunaOS | 724 | 5,545 | 0.0 / 73.8 / 319.4 | - |
| tuna-desktop | 240 | 4,090 | 0.0 / 47.4 / 165.4 | - |
| tunaos-packages | 521 | 3,228 | 9.4 / 60.1 / 133.8 | - |

The maintainer's result post did not include `peak_queued`, so no value
is claimed for that run. The collector includes it in summary JSON and
markdown, and retains it in append-only JSONL history. Completed-job
wait maxima (133.8-319.4 min, or 2.2-5.3 h) do not reproduce the 13-19 h
oldest waits seen among runs waiting at survey time; completed-job
maxima cannot characterize the oldest live queue wait. The support
question about the hosted limit and possible throttling is tracked in
issue #11.

### Two-day per-job remeasurement (2026-12-18..19 UTC)

Run [50781791869](https://github.com/tuna-os/ci/actions/runs/50781791869)
was partial and its artifact was not readable here. The installer figures
below are from the maintainer's result; no other values are inferred from
that run.

| repo | runs sampled | jobs | wait p50 / p90 / max (min) | truncated days |
|---|---:|---:|---|---|
| installer | 1,355 | 4,320 | 4.2 / 64.5 / 154.8 | [] |

The public summary `ci-measure-data:summaries/2026-12-20.json` was
generated 2026-12-20 20:38 UTC for 2026-12-14..20 UTC, with
`max_runs_per_day=40`, `partial=false`, a hosted-job cap of 180,
sampled peak 98, and sampled `peak_queued` 1,078.

#### sampled per-job series (fan-out cap 40 runs/day/repo, 8 default repos; lower bound)

The hourly rows below are from that public summary, not the unreadable
two-day run artifact. `over_cap` counts sampled intervals above the 180
cap; `headroom` is cap minus sampled peak.

| UTC hour starting | Peak | Queued | Mean | Headroom | Over cap |
|---|---:|---:|---:|---:|---|
| 2026-12-18 20:00 | 22 | 110 | 4.66 | 158 | false |
| 2026-12-18 21:00 | 56 | 642 | 27.36 | 124 | false |
| 2026-12-18 22:00 | 89 | 670 | 49.76 | 91 | false |
| 2026-12-18 23:00 | 79 | 634 | 39.73 | 101 | false |
| 2026-12-19 00:00 | 59 | 56 | 10.78 | 121 | false |
| 2026-12-19 01:00 | 5 | 11 | 1.33 | 175 | false |
| 2026-12-19 02:00 | 0 | 0 | 0.0 | 180 | false |
| 2026-12-19 03:00 | 0 | 0 | 0.0 | 180 | false |
| 2026-12-19 04:00 | 0 | 0 | 0.0 | 180 | false |
| 2026-12-19 05:00 | 0 | 0 | 0.0 | 180 | false |
| 2026-12-19 06:00 | 0 | 0 | 0.0 | 180 | false |
| 2026-12-19 07:00 | 0 | 0 | 0.0 | 180 | false |
| 2026-12-19 08:00 | 1 | 1 | 0.0 | 179 | false |
| 2026-12-19 09:00 | 0 | 12 | 0.0 | 180 | false |
| 2026-12-19 10:00 | 1 | 17 | 0.03 | 179 | false |
| 2026-12-19 11:00 | 6 | 37 | 1.31 | 174 | false |
| 2026-12-19 12:00 | 9 | 27 | 1.49 | 171 | false |
| 2026-12-19 13:00 | 9 | 28 | 3.48 | 171 | false |
| 2026-12-19 14:00 | 1 | 6 | 0.12 | 179 | false |
| 2026-12-19 15:00 | 3 | 15 | 0.37 | 177 | false |
| 2026-12-19 16:00 | 6 | 25 | 2.38 | 174 | false |
| 2026-12-19 17:00 | 5 | 12 | 0.7 | 175 | false |
| 2026-12-19 18:00 | 5 | 1 | 0.75 | 175 | false |
| 2026-12-19 19:00 | 1 | 1 | 0.54 | 179 | false |
| 2026-12-19 20:00 | 11 | 67 | 2.31 | 169 | false |
| 2026-12-19 21:00 | 17 | 78 | 9.13 | 163 | false |
| 2026-12-19 22:00 | 95 | 1,027 | 39.37 | 85 | false |
| 2026-12-19 23:00 | 98 | 1,078 | 64.68 | 82 | false |

### Saturation vs excess wait

At 2026-12-18 21:00-23:00 UTC, the sample shows 634-670 queued jobs per
hour while sampled running peaks were 56-89, well below the 180 cap.
This is excess wait within a sample, a lower bound because fan-out was
capped; it is consistent with GitHub-side throttling but is not proof.
The zero rows from 02:00-08:00 UTC on 2026-12-19 may reflect the fan-out
cap and do not show that the hosted pool was idle.

| Time (EST) | Jobs running | Real waiting runs | Queued jobs | Oldest wait |
|---|---|---|---|---|
| 12-18 04:52 | 136 | 11 | 16 | - |
| 12-18 21:52 | 105 | 0 | 0 | - |
| 12-18 22:52 | 8 | 17 | 62 | 0.6h |
| 12-19 01:52 | 23 | 511 | 1,044 | 13.8h |
| 12-19 07:23 | 57 | 331 | 797 | 19.3h |

Reading: running jobs went 105 -> 8 in one hour with demand present,
before the 01:00-01:52 arrival flood (432 of 511 peak runs, mostly
pull_request). The survey and capped sample are different views of the
queue; together they show low sampled concurrency alongside substantial
queued demand, but do not establish the cause. The 2026-12-18 "bump
sufficient" verdict is superseded.

### Conclusion (issue #2 characterization)

Saturation at the old Team cap of 60 jobs explained the pre-upgrade
queues. Our serialization audit does not explain the 2026-12-19
collapse. Per-job samples show waits with headroom below 180, consistent
with GitHub-side throttling but unproven; confirmation depends on the
answer to Support ticket #5167528, tracked in issue #11.

This characterizes the observed queue. The support reply is pending, so
whether GitHub will grant a concurrency increase or confirm fair-use
throttling is unknown; that answer is still tracked in issue #11. The
measured before/after result for the hosted-load cuts is now recorded in
the [#109 section](#hosted-headroom-measurement-issue-109-beforeafter)
below.

## Hosted-headroom measurement, issue #109 (before/after)

`scripts/measure.py` now reports pull-request-only queue-wait p50/p90 and
pull-request-only concurrency peak/`peak_queued`. The before-window
pull-request-only baseline is from successful `ci-measure.yml` run
[50860497874](https://github.com/tuna-os/ci/actions/runs/50860497874),
generated 2026-12-21 17:41 UTC. It measured 2026-12-19 UTC with
`max_runs_per_day=0` for installer, tunaOS, tuna-desktop, and
tunaos-packages.

The pre-cut reference is `ci-measure.yml` run
[50710909357](https://github.com/tuna-os/ci/actions/runs/50710909357),
measuring 2026-12-19 UTC with `max_runs_per_day=0` and the same
four repos as the follow-up measurement: installer, tunaOS,
tuna-desktop, and tunaos-packages. Hourly slicing found no truncated
days. The maintainer's result post reports these per-repo queue-wait
percentiles across all sampled jobs:

| repo | runs sampled | jobs | wait p50 / p90 (min), all job triggers |
|---|---:|---:|---:|
| installer | 1,099 | 3,379 | 16.4 / 72.4 |
| tunaOS | 724 | 5,545 | 0.0 / 73.8 |
| tuna-desktop | 240 | 4,090 | 0.0 / 47.4 |
| tunaos-packages | 521 | 3,228 | 9.4 / 60.1 |

The run reports all-event concurrency peak 140 and `peak_queued` 2074;
pull-request concurrency peak 104 and `peak_queued` 1852. Its summary is
marked `partial: true` with 15 job-list read errors, all on tunaOS runs.
Those failed reads can omit running and queued jobs, so both concurrency
peaks and both `peak_queued` values are lower bounds; the tunaOS job count
is also a lower bound. The tunaOS wait percentiles use incomplete job data
and may be higher or lower than percentiles from a complete result.

| repo | pull_request jobs | wait p50 / p90 (min) |
|---|---:|---:|
| installer | 2,204 | 24.4 / 83.8 |
| tunaOS | 4,128 | 0.0 / 64.0 |
| tuna-desktop | 2,956 | 0.0 / 53.7 |
| tunaos-packages | 1,951 | 12.0 / 67.4 |

The all-trigger percentiles from run 50710909357 above remain useful
context, but are not the pull-request-only baseline.

The maintainer set the after window to 2026-12-22..2026-12-27, after the
2026-12-21 move of light PR gates to hosted runners. The first after-window
dispatch, run 52290914835, was cancelled with no result. The likely cause is
the 60-minute job timeout on a 6-day uncapped window; this is not confirmed.
The workflow now takes an optional `budget_minutes` input (1-300); setting it
raises the job timeout to 360 minutes, while the weekly schedule keeps the
60-minute timeout and the script's 50-minute default budget. Only a plain
run (the schedule, or a dispatch with every input at its default) is appended
to `ci-measure-data`; a dispatch that sets `since`, `until`, `max_runs_per_day`,
`repos`, `budget_minutes`, `workflow_path` or `event`, or a `days` other than
7, is report-only. The after numbers
(per-job and `pull_request` concurrency peak, `peak_queued`, and
`pull_request` queue-wait p50/p90 per repo) are in the after-window
subsection below.

### After window (2026-12-22..2026-12-27)

Two partial `ci-measure.yml` runs for `2026-12-22..2026-12-27 UTC` (6 days)
with `max_runs_per_day=0` and `budget_minutes` set (300-minute time budget)
together cover all four target repos:

- Run [52445370492](https://github.com/tuna-os/ci/actions/runs/52445370492),
  generated 2026-12-29 04:00:54 UTC (`partial: true`,
  `partial_reason: 'time budget'`, 7 job-list read errors on `tunaOS`),
  completed **installer** and **tunaOS** and stopped mid-**tuna-desktop** when
  it hit its 300-minute time budget before reaching **tunaos-packages** (0
  jobs).
- Run [52411327962](https://github.com/tuna-os/ci/actions/runs/52411327962),
  generated 2026-12-28 23:47 UTC (`partial: true`, 8 job-list read errors on
  `tunaos-packages`), supplies full-window **tuna-desktop** and
  **tunaos-packages** figures, without installer or tunaOS.

| metric | before (run 50860497874, 2026-12-19, 1 day) | after: run 52445370492 (2026-12-22..27, 6 days) | after: run 52411327962 (2026-12-22..27, 6 days) |
|---|---:|---:|---:|
| all-event concurrency peak | 140 | 226 | 219 |
| all-event intervals over 180 cap | 0 (peak 140) | 5 | 5 |
| all-event `peak_queued` | 2074 | 3647 | 2404 |
| `pull_request` concurrency peak | 104 | 184 | 165 |
| `pull_request` `peak_queued` | 1852 | 2234 | 1498 |
| installer: `pull_request` jobs, wait p50 / p90 (min) | 2,204: 24.4 / 83.8 | 3,881: 6.8 / 26.8 | not in summary |
| tunaOS: `pull_request` jobs, wait p50 / p90 (min) | 4,128: 0.0 / 64.0 | 80,866: 0.0 / 1.4 | not in summary |
| tuna-desktop: `pull_request` jobs, wait p50 / p90 (min) | 2,956: 0.0 / 53.7 | 35,363: 0.0 / 18.6 (partial: stopped mid-repo) | 76,858: 0.0 / 5.1 |
| tunaos-packages: `pull_request` jobs, wait p50 / p90 (min) | 1,951: 12.0 / 67.4 | 0 (budget exhausted before repo) | 7,356: 1.1 / 29.4 |

Per-repo completeness and fork-wait details from `measure-summary.json`:

- **installer (run 52445370492):** 2,487 sampled runs, 2,487 fanned out, 0
  skipped, `truncated_days: []`, 8,916 total jobs, 0 `phantom_excluded`.
  `fork_wait_min` records only `internal` jobs (8,916 jobs, wait p50 0.1 / p90
  19.7 min; no `fork` jobs in the sample).
- **tunaOS (run 52445370492):** 13,160 sampled runs, 13,160 fanned out, 0
  skipped, `truncated_days: []`, 96,372 total jobs, 0 `phantom_excluded`, with 7
  job-list read errors on `tunaOS` runs. `fork_wait_min` records only `internal`
  jobs (96,372 jobs, wait p50 0.0 / p90 2.9 min).
- **tuna-desktop:** run 52445370492 sampled 9,719 runs and fanned out 3,463
  (6,256 skipped, `truncated_days: []`, 61,229 total jobs across
  2026-12-22..2026-12-24 only, all `internal` in `fork_wait_min` with p50 0.0 /
  p90 13.6 min) before hitting the 300-minute budget. Full-repo run 52411327962
  supplies 76,858 `pull_request` jobs (wait p50 0.0 / p90 5.1 min) and 151 fork
  jobs (all events, wait p50 0.0 / p90 0.1 min).
- **tunaos-packages:** run 52445370492 sampled 1,750 runs with 0 fanned out
  (1,750 skipped, 0 jobs). Run 52411327962 supplies 7,356 `pull_request` jobs
  (wait p50 1.1 / p90 29.4 min) and no fork jobs.

Both after runs report 5 hourly intervals with all-event concurrency peak over
the 180 cap (peak 226 / `peak_queued` 3647 and `pull_request` peak 184 /
`peak_queued` 2234 in run 52445370492; 219 / 2404 and 165 / 1498 in run
52411327962).

Caveats:

- Both after summaries are `partial: true`: run 52445370492 hit its
  300-minute `time budget` mid-tuna-desktop before reaching tunaos-packages and
  had 7 job-list read errors (all on tunaOS runs); run 52411327962 omitted
  installer and tunaOS and had 8 job-list read errors (all on tunaos-packages
  runs). Concurrency peaks, `peak_queued`, and affected repo counts (tunaOS and
  tuna-desktop in 52445370492; tunaos-packages in 52411327962) are lower
  bounds. The before summary (run 50860497874) also had 15 read errors, all on
  tunaOS runs.
- Because neither after run covers all four repos completely across all six
  days, the concurrency peaks in each run reflect a partial repo subset (at
  least 226 all-event and 184 `pull_request` across the observed intervals).
- The before window is 1 day and the after window is 6 days, so raw job counts
  are not comparable; peaks and percentiles are. A longer window is more likely
  to contain a higher peak.
- The 2026-12-21 move of light PR gates to hosted runners (maintainer's
  comment on #109) took effect between the two windows.

Result: `pull_request` queue-wait p90 fell across all four repos between
2026-12-19 and 2026-12-22..2026-12-27: from 83.8 to 26.8 min in installer (p50
24.4 to 6.8 min), from 64.0 to 1.4 min in tunaOS (p50 stayed 0.0 min; 7 read
errors), from 53.7 to 5.1 min in tuna-desktop in run 52411327962 (p50 stayed
0.0 min; partial 2026-12-22..24 coverage in 52445370492 had p90 18.6 min), and
from 67.4 to 29.4 min in tunaos-packages (p50 12.0 to 1.1 min). At the same
time, concurrency peaks rose (all-event 140 to 226 / 219; `pull_request` 104 to
184 / 165), both after runs exceeded the 180 cap in 5 hourly intervals, and
`peak_queued` reached 3647 all-event / 2234 `pull_request` in 52445370492 (vs
2074 / 1852 before, and 2404 / 1498 in 52411327962). Waits are shorter across
all four repos, while hosted headroom is not shown to be restored within the
180 cap: peaks still exceed 180, both after runs are partial, the windows differ
(1 day vs 6 days), and these data cannot isolate the effect of the flood-size
cuts from the 2026-12-21 PR gate move or differences in demand across the
windows.

### Serialization audit, top-8 repos

Collected offline 2026-12-20: `git clone --depth 1
https://github.com/tuna-os/<repo> /tmp/audit/<repo>` (public, no
credentials), then `python3 -I scripts/workflow-audit.py --dir
/tmp/audit/<repo>`. "Per-ref group" = workflow declares a
`concurrency:` group; "cancel on PR" = `cancel-in-progress` is `true`
or a `pull_request` expression. Counts are per workflow file at the
HEAD below, so they show what *can* serialize, not what did on
2026-12-19. The same audit taken live on 2026-12-20 is in the
ci-measure run 50613738369 artifact `serialization-audit.md` (90-day
retention).

| Repo (HEAD) | Workflows | With concurrency group | Cancel on PR | max-parallel | merge_group | Overnight evidence (2026-12-19 survey) |
|---|---|---|---|---|---|---|
| tuna-desktop (ae15f3c) | 21 | 21 | 10 | none | 1 | ci uses per-PR group + cancel on PRs |
| installer (27a46e7) | 32 | 29 | 25 | none | 8 | top waiting repo (50 runs); e2e/recipe-compliance per-ref groups |
| tunaOS (a319670) | 95 | 64 | 43 | 6 workflows (values 1, 4, 6, 8, 25) | 4 | protected image builds; not dominant |
| tuna-mail (ef7fd59) | 32 | 18 | 5 | 1 workflow (value 1) | 1 | not sampled |
| spindle (822e66d) | 15 | 15 | 10 | none | 0 | CI/Matrix compliance per-ref groups |
| escape-hatch (046e18f) | 61 | 53 | 34 | 2 workflows (values 3, 8) | 2 | not dominant |
| gtk-office-suite (d4a5a31) | 36 | 35 | 23 | none | 0 | gtk CI per-ref groups |
| tunaos-packages (acda9ae) | 41 | 36 | 20 | 6 workflows (values 1, 8) | 3 | Lint per-ref groups |

All eight clones succeeded on 2026-12-20; no row is pending. Counts
were tallied from the script's per-workflow `groups=`, `cancel=`,
`max_parallel=` and `merge_group=` fields. A group key containing the
ref or PR number serializes only reruns of the same ref, not the org;
`max-parallel` caps jobs within one run. Neither limits org-wide
starts.

Org-wide at peak: 494 distinct (repo, workflow, branch) keys among
511 waiting runs (13 duplicate groups, largest 5), zero
waiting/action_required runs, 20/20 sampled queued jobs wanted plain
`ubuntu-24.04`/`ubuntu-latest`/`ubuntu-26.04`. Concurrency groups,
approvals, max-parallel and labels do not explain the collapse.

### Recommendation: hosted load to move

**Estimate, not a measurement.** Inputs: demonstrated peak 136
concurrent jobs (survey 2026-12-18 04:52 EST), overnight ceiling 57
(2026-12-19 07:23 EST), 675-1,044 queued jobs (surveys above), bihar
capacity 4 ephemeral runners (STATUS.md, issue #7), and tunaOS
runner-minutes from the 7-day baseline (ci-measure run 50603802717).

- To keep demand under the observed ceiling, hosted concurrency must
  fall from 136 to at most 57: about **79 concurrent jobs (58%) must
  leave hosted** or never start. The ceiling rose 8 -> 57 through the
  morning, so it is a moving floor, not a limit.
- Trusted push/schedule work: tunaOS Build Icefish + Build Bonito +
  Attest SBOMs = 2320.6 + 1155.4 + 605.0 = 4,081 of 6,745 tunaOS
  runner-min (61%). If org demand had the same mix (unverified; those
  minutes include any PR-triggered runs), moving all of it would remove
  roughly 0.61 x 136 = ~83 concurrent jobs, i.e. about the 79 needed.
  So the trusted image builds are the one share large enough to close
  the gap, and only if all of it moves.
- Bihar cannot take it: 4 runners absorb 4 of 136 jobs (~3%), and
  against the 1,044 queued jobs at the 01:52 peak (432 of 511 runs
  created 01:00-01:52, mostly pull_request) it is under 0.4%. Moving
  work does not fix a flood of that size.
- Therefore flood-size cuts matter more than moving work:
  cancel-in-progress on PR groups (43 of 95 tunaOS workflows
  and 10-34 per other top repo today, table above), #28 main-cancel,
  and schedule spreading (so crons do not start together). Moving
  trusted work to self-hosted needs capacity beyond the 4-runner
  bihar set first (docs/self-hosted-drain-plan.md).
- These are recommendations, not measured recovery: no before/after
  result shows that moving trusted work or canceling superseded PRs
  restores hosted headroom for fork PRs.
- Hypothesis test: repeat a burst after cutting hosted jobs in flight
  to &lt;= 57 and see whether running jobs track demand again. If running
  stays at about 57 or lower with demand under it, the ceiling is
  not demand-driven. Throttling remains **unproven** until a fully
  sampled burst (see above) and Support ticket #5167528 (maintainer
  to submit/track).

## timeout-minutes coverage baseline (2026-12-18, issue #30)

Source: tuna-os/ci#30 (explicit `timeout-minutes` / total jobs).
Re-run with `scripts/timeout-audit.py` (flags missing caps and caps
above `--max`, default 60; `uses:` reusable callers are exempt).

| repo | explicit / total |
|---|---|
| installer | 17/74 |
| tunaos-packages | 32/136 |
| tunaOS | 71/175 |
| escape-hatch | 83/163 |
| gtk-office-suite | 77/125 |

Oversized caps noted in the issue: image-installer 272 (max seen
77), packages 360 (hit), gtk collab/gui-stress 300, escape windows
280/330, spindle bench 300/360, tuna-mail CodeQL none (49 min).
Each hung job avoided saves 100-300 slot-minutes. Policy, per-repo
issues and after-measurement: [timeout-policy.md](https://github.com/tuna-os/ci/blob/main/docs/timeout-policy.md). For the org lint rule, `scripts/timeout-audit.py --dir <checkout>
--check` audits a local checkout offline and exits 1 on any missing or
oversized cap. Run tests: `python3 -I -m unittest`.

## Rerun/dispatch-retry baseline (issue #33)

Run `scripts/rerun-audit.py [--repos a,b] [--days 7]` (needs
authenticated `gh`). It reports per repo and workflow the reruns
(run_attempt>1) classified `deterministic-red` or `flake-recovered`
with job-minutes, dispatch-as-retry (same workflow and head_sha,
within 6h of a failed run), and flake candidates (recovered >= 2x).
Offline: `--json-dir DIR`; `--check --max N` exits 1 when
deterministic-red reruns exceed N. Rule and per-repo issue bodies:
[rerun-policy.md](https://github.com/tuna-os/ci/blob/main/docs/rerun-policy.md).

tunaOS Live Overlay Artifacts runs titled
`Live Overlay <variant>:<flavor> <base index digest>`
(tuna-os/tunaos#6540, merged 2026-12-31T01:35:45Z) are per-cell
fan-out: such a run is a dispatch-retry only of a failed run with the
same title. Runs without a cell in the title are counted by SHA as
before, so dispatch-retry counts from before and after that merge are
not the same measure. All runs of `live-overlay.yml`, drift checks
(`Live Overlay drift check <run number>`) included, are reported as one
workflow.

A live report starts with `window: <start> to <end>`: it counts the
completed runs created from 00:00 UTC `--days` days ago until the script
started. The runs API returns at most 1000 results per query, so the
script queries one UTC day at a time and splits a day that reaches the
cap into smaller time ranges. A `slice truncated` warning now means that
more than 1000 runs were created within one second.

Under each workflow line there is one detail line per rerun run:
`run <id>: <n> attempts; #2 by <actor> (auto|manual): <category>; #3 ...`.
The actor is the `triggering_actor` of that attempt; `auto` means a bot
(type `Bot` or a login ending in `[bot]`), so automation that uses a
person's token shows as `manual`. The category compares the attempt with
the one before it. Each repo then ends with:

- `rerun automatically more than once`: runs with two or more `auto`
  rerun attempts.
- `with a deterministic-red rerun in any attempt`: runs where the same
  job failed in any two consecutive attempts.
- `incomplete rerun detail`: only shown when an actor or category could
  not be fetched (`unknown`, plus a WARNING). The two counts above are
  then a lower bound.

The workflow line and the deterministic-red total still compare only the
last two attempts, so they stay comparable with the 2026-12-19 baseline.
A fail/fail/pass run is `flake-recovered` there and is listed in the
deterministic-red line of the repo.

The baseline and the 7-day before/after rows come from the weekly
`rerun-audit` workflow (`.github/workflows/rerun-audit.yml`, report
only) and its `rerun-audit` artifact (kept 90 days). Each week's
result goes into the table below. The workflow uses only the default
`GITHUB_TOKEN` and no secret; Actions data of public org repos is
readable with it. Any repo it cannot read (private, or blocked by
permissions) shows as an ERROR line in the report and as a run
warning, and the run still succeeds with partial results. Adding a
cross-repo read token is a separate maintainer change.

Results: first run is `rerun-audit` run 50550545464 (2026-12-19,
days=7), partial; rows below are exactly as reported. Total
deterministic-red reruns: 4.

| date | repo / workflow | reruns | det-red (min) | flake-recovered (min) | dispatch-retries (failed, min) |
|---|---|---|---|---|---|
| 2026-12-19 | tuna-mail / Build - Android | 5 | 0 | 5 (54.5) | - |
| 2026-12-19 | tuna-mail / Quality - Checks | 3 | 0 | 3 (8.1) | - |
| 2026-12-19 | spindle / CI | 5 | 1 (8.9) | 1 (34.9); other 3 | - |
| 2026-12-19 | spindle / Matrix compliance | 2 | 2 (8.1) | 0 | - |
| 2026-12-19 | escape-hatch / E2E nightly | 0 | 0 | 0 | 5 (40% failed, 146.4) |
| 2026-12-19 | escape-hatch / PR | 3 | 0 | 3 (8.5) | - |
| 2026-12-19 | escape-hatch / Screenshots | 1 | 0 | 1 (0.4) | - |
| 2026-12-19 | escape-hatch / media-writer-auto-release | 0 | 0 | 0 | 1 (0%, 0.4) |
| 2026-12-19 | escape-hatch / media-writer-release | 1 | 0 | 1 (6.7) | - |
| 2026-12-19 | gtk-office-suite / Render parity | 1 | 1 (10.0) | 0 | - |
| 2026-12-19 | tunaos-packages / Package Factory | 0 | 0 | 0 | 1 (100%, 2.5) |
| 2026-12-19 | installer | no reruns or dispatch retries | | | |
| 2026-12-20 | tuna-desktop / ci (909 runs; 1 run skipped after fetch errors) | 28 | 12 (464.9) | 10 (204.1); other 6 | 2 (100% failed, 1147.6) |
| 2026-12-20 | installer / Publish Flatpak | 0 | 0 | 0 | 1 (0%, 13.6) |
| 2026-12-20 | installer / Recipe compliance | 1 | 0 | 1 (0.1) | - |
| 2026-12-20 | tunaOS / Attest SBOMs | 1 | 0 | 0; other 1 | - |
| 2026-12-20 | tunaOS / Build Albacore | 1 | 0 | 1 (10.0) | - |
| 2026-12-20 | tunaOS / Build Bonito | 2 | 0 | 2 (14.6) | - |
| 2026-12-20 | tunaOS / Build Flounder | 1 | 0 | 1 (10.7) | - |
| 2026-12-20 | tunaOS / Build Grouper | 1 | 0 | 1 (10.2) | - |
| 2026-12-20 | tunaOS / Build Marlin | 1 | 0 | 1 (1.3) | - |
| 2026-12-20 | tunaOS / Build Sailfin | 6 | 6 (84.6) | 0 (13.7) | - |
| 2026-12-20 | tunaOS / Build Skipjack | 7 | 7 (488.3) | 0 (0.6) | - |
| 2026-12-20 | tunaOS / Build Yellowfin | 8 | 8 (464.7) | 0 | - |
| 2026-12-20 | tunaOS / Image installer | 0 | 0 | 0 | 1 (100% failed, 0.1) |
| 2026-12-20 | tunaOS / Live Overlay Artifacts (328 runs) | 0 | 0 | 0 | 236 (76% failed, 1556.9) |
| 2026-12-20 | tunaOS / PR | 1 | 1 (13.6) | 0 | - |
| 2026-12-20 | tunaOS / Ratchet (518 runs) | 0 | 0 | 0 | 18 (100% failed, 2.1) |

Flake candidates (tuna-mail): Quality - Lint 2x, Quality - Unit tests 2x.
Flake candidates (tuna-desktop): ci / ci-gate 10x, ci / colour-native
3x, ci / journey 2x, ci / gtk-shell-shard (3) 2x.

2026-12-20 rows are from `rerun-audit` run 50565464170 (days=7).
tunaOS: 4579 runs, 34 reruns, 3 runs skipped after fetch errors;
the 2026-12-18 slice was truncated by the cap. installer: window
truncated on 2026-12-19 (1000-run cap). Remaining tunaOS workflows
after Ratchet were cut off in the copy this row was made from; see the
rerun-audit artifact of run 50565464170.
Window truncated (1000-run cap): installer, escape-hatch,
gtk-office-suite, tunaos-packages. The script now retries transient
HTTP 5xx, queries one UTC day at a time and skips runs whose jobs
cannot be fetched (warning), so the cap and single 502s no longer
cut a report short.

Run 50558484607 was cancelled at the 15-minute timeout; after #69
(45-minute timeout, unbuffered output) run 50565464170 succeeded and
supplies the tuna-desktop, tunaOS and installer rows. This is the
'before' baseline. The 'after' rows come from the weekly scheduled
runs at least 7 days after the consumer-repo changes land.

Note on dispatch-retries: tunaOS Live Overlay Artifacts and Ratchet
may be dispatched by other workflows by design. In that case these
counts are not human retries, and the tunaOS follow-up issue checks
this before any change.

### tuna-mail classify-then-rerun-once, before/after (tuna-mail#115, ci#121)

tuna-mail merged its classify-then-rerun-once workflow and flake
quarantine list in tuna-os/tuna-mail#119 on 2026-12-21 22:49 UTC.

| date | repo / workflow | reruns | det-red (min) | flake-recovered (min) | dispatch-retries (failed, min) |
|---|---|---|---|---|---|
| 2026-12-19 (before) | tuna-mail / Build - Android | 5 | 0 | 5 (54.5) | - |
| 2026-12-19 (before) | tuna-mail / Quality - Checks | 3 | 0 | 3 (8.1) | - |
| 2026-12-29 (after) | tuna-mail / Build - Android (34 runs) | 3 | 1 (9.5) | 2 (19.8); other 0 | 0 (failed -, 0.0) |
| 2026-12-29 (after) | tuna-mail / Quality - Checks | 0 reruns (no line in report) | | | |

The after report lists no other tuna-mail workflow. tuna-mail total in
the after window: 251 runs, 3 reruns.

- Rerun automatically more than once: no. The report line is
  `rerun automatically more than once: 0 runs`.
- Deterministic red rerun without a new commit: yes, one run. In run
  51340578542 (Build - Android), attempt #2 was started by
  `github-actions[bot]` (auto) and the same job failed in both
  attempts (`deterministic-red`). The other two reruns, 51478925655 and
  50938594384, were `auto` and `flake-recovered`. No tuna-mail rerun
  was `manual`. A rerun reuses the run's head SHA, so all three reran
  without a new commit. The before report had 0 deterministic-red
  reruns.

Source: `rerun-audit` run 52460900393
(https://github.com/tuna-os/ci/actions/runs/52460900393), artifact
`rerun-audit` (kept 90 days), file `rerun-audit.txt`. Dispatched on
main on 2026-12-29 (created and started 06:01:04 UTC, completed
06:25:08 UTC) with days=7. The script counts completed runs created on
the 8 UTC days 2026-12-22 to 2026-12-29 (the last day partial, up to
the run's query time, at or after 06:01 UTC). The window starts at
2026-12-22 00:00 UTC, after the merge. The before row is run
50550545464 (days=7, measured 2026-12-19). The report has one INFO line
for tuna-mail (`251 runs, 3 reruns`) and no WARNING or ERROR line for
it: no truncation by the 1000-run cap and no fetch errors.

Run 50550545464 predates the per-run detail lines that #122/#123 added.
The per-workflow summary columns keep the meaning they had on
2026-12-19 (attempt N-1 compared with attempt N), so the two rows are
comparable.

## Scheduled-run load baseline (2026-12-18, issue #29)

Source: tuna-os/ci#29 (issue text; figures not re-measured here).

- 75 daily crons across 9 repos; 58 fire 02-08 UTC.
- Runs are created ~6h after the cron time (delivery lag), landing in
  the EST morning peak.
- tuna-desktop scheduled ci: 8/11 failures. gtk daily stack
  ~450 job-min/day. spindle compliance 143 job-min/day.
- hive v2: ~500 job-min/day intended vs 85 actual (concurrency group
  on `run_id` never limits).

Policy: [schedule-policy.md](https://github.com/tuna-os/ci/blob/main/docs/schedule-policy.md); per-repo issue bodies:
[schedule-rollout.md](https://github.com/tuna-os/ci/blob/main/docs/schedule-rollout.md). Re-run with
`scripts/schedule-audit.py`. After-measurements (per-repo issues, >=7
days; job-min/day, jobs/run, peak concurrent slots, wall critical path,
failure rate) are in the subsections below for tuna-mail, spindle, hive,
tunaos-packages and installer (`promote.yml` not measured), and, with
fewer metrics, escape-hatch. Other rollouts have no after-numbers here
yet. The tuna-desktop schedule
gate has a subsection too, with run counts and wall-clock durations
only.

### escape-hatch scheduled runs, 7-day before/after (tuna-os/escape-hatch#358)

Change:
[tuna-os/escape-hatch#513](https://github.com/tuna-os/escape-hatch/pull/513),
merged 2026-12-22 13:38 UTC. Tracking issue:
[escape-hatch#358](https://github.com/tuna-os/escape-hatch/issues/358).

Source: the public Actions run list for tuna-os/escape-hatch,
`event:schedule` only, by creation date (UTC). Push and PR runs are not
included. Figures are recorded as given in
[ci#241](https://github.com/tuna-os/ci/issues/241), not re-measured
here.

| Metric (scheduled runs) | Before, 2026-12-15 to 12-21 | After, 2026-12-23 to 12-29 |
|---|---|---|
| Runs | 97 | 98 |
| Runs per day | 13.9 | 14.0 |
| Summed run wall time, min/day | 406 | 255 |
| Median run wall time, s | 333 | 92 |
| Longest run wall time, s | 16744 | 8258 |
| Peak concurrent runs | 7 | 4 |
| Success / failure / cancelled | 83 / 14 / 0 | 94 / 3 / 1 |
| Failure rate | 14.4% | 3.1% (4.1% with the cancelled run) |

Not measured: job-min/day, jobs/run, peak concurrent job slots and
per-job critical path. Run wall time includes queue time and is not
job-min.

Limits:

- The after window is a holiday week.
- Other changes landed in both windows, so the difference is not due to
  #513 alone.
- `windows-e2e-gui.yml` had 7 scheduled runs before (all failed) and 1
  after. This accounts for much of the change in failure rate.
- The one cancelled run
  ([`52368262120`](https://github.com/tuna-os/escape-hatch/actions/runs/52368262120),
  bootc-migrate E2E, 12-28) hit its 1h30m job time limit. It was not
  cancelled by a concurrency group.
- The weekly crons of `windows-e2e-own-kernel.yml` and
  `windows-e2e-stage1.yml` were added on 12-25 and have no run in the
  after window.

### tuna-mail scheduled workflows, before/after (tuna-mail#111)

Change under test: [tuna-os/tuna-mail#125](https://github.com/tuna-os/tuna-mail/pull/125)
staggered tuna-mail's scheduled workflows and gave them run-safe
concurrency groups (tracking issue
[tuna-mail#111](https://github.com/tuna-os/tuna-mail/issues/111)). It
merged at 2026-12-20T10:29:16Z.

Source: tuna-mail `Report - Workflow minutes` run
[52295496959](https://github.com/tuna-os/tuna-mail/actions/runs/52295496959),
artifact `minutes-before-67.1-after-10.2-peak-3-3` (`report.json`,
7-day retention, so it expires about 2027-01-04). The raw report is
saved in-repo, embedded unchanged under `report`:
[data/summaries/tuna-mail-111-2026-12-28.json](https://github.com/tuna-os/ci/blob/main/data/summaries/tuna-mail-111-2026-12-28.json).
Every figure in this section was checked against it on 2026-12-28.

The report's `event` field is empty, so the table below is **all
events** for the nine scheduled workflow files, not schedule-only. The
totals pool their jobs, so the peak is their real overlap, not a sum of
per-workflow peaks.

Windows: the report's own `start` and `end` fields give before =
2026-12-13T10:29:16Z to 2026-12-20T10:29:16Z and after =
2026-12-20T10:29:16Z to 2026-12-27T10:29:16Z (UTC, seven 24-hour days
each). Both windows split at the merge instant, not at a calendar
date, so the 10.5 pre-merge hours of 2026-12-20 (00:00 to 10:29:16Z)
are in the before window, and the after window holds only post-merge
hours. The report does not say whether `end` is inclusive; that can
only move a run started exactly at 10:29:16Z. Unlike the hive
v2-tests section below, the merge day is not excluded.

| Metric | Before | After |
|---|---:|---:|
| Runs | 18 | 10 |
| Job-minutes | 67.1 | 10.2 |
| job-min/day | 9.6 | 1.5 |
| jobs/run | 1.5 | 1.4 |
| peak concurrent slots | 3 | 3 |
| wall critical path (median / max, min) | 1.7 / 87.1 | 0.5 / 7.5 |
| failure rate (failure / completed runs) | 77.8% (14 / 18) | 11.1% (1 / 9) |

`jobs/run` is all jobs over all attempts divided by runs. The wall
critical path is `run_started_at` to the latest job completion per run
(`created_at` when `run_started_at` is absent), so it includes queue
and approval delay before the first job, unlike the `measure.py` wall
figures above. Failure rate is failed runs / completed runs, excluding
cancelled and skipped runs. The after window has one skipped run
(l10n translation update), so its denominator is 9 completed runs.

The before failure rate is not a schedule-only rate. Of the 18 before
runs, 11 were `schedule` and seven were `push`: seven failed
`l10n-translation-update` push runs with no jobs. The other seven
failures were `tunamail-upstream-sync` scheduled runs. All ten after
runs were `schedule`; the one failure was `security-codeql`. The
before/after failure-rate drop therefore mixes the event mix with any
effect of #125. A schedule-only comparison was not in the artifact.

Per workflow (all events), before -> after:

| workflow | runs | job-min | failure rate |
|---|---:|---:|---:|
| `tunamail-auto-release.yml` | 2 -> 7 | 0.6 -> 1.8 | 0% -> 0% |
| `pr-sentinel-autoclose.yml` | 0 -> 0 | 0 -> 0 | n/a -> n/a |
| `build-daily.yml` | 0 -> 0 | 0 -> 0 | n/a -> n/a |
| `tunamail-upstream-sync.yml` | 8 -> 1 | 15.8 -> 0.5 | 87.5% -> 0% |
| `security-scorecard.yml` | 0 -> 0 | 0 -> 0 | n/a -> n/a |
| `security-fluidscan.yml` | 0 -> 0 | 0 -> 0 | n/a -> n/a |
| `l10n-translation-update.yml` | 7 -> 1 | 0 -> 0 (reported -0.2, see below) | 100% -> n/a (0 completed) |
| `security-codeql.yml` | 1 -> 1 | 50.6 -> 8.1 | 0% -> 100% |
| `issue-needinfo-stale.yml` | 0 -> 0 | 0 -> 0 | n/a -> n/a |

The report gave `l10n-translation-update.yml` -0.2 job-min in the
after window. Job time cannot be negative; the likely cause is a job
whose `completed_at` is earlier than its `started_at` (clock skew),
but the report has only per-workflow aggregates, no per-job timestamps, so
the cause cannot be checked from it. That run is the one skipped run:
it counts one job, no completed runs and a 0 critical path. The table
shows 0 for that row. The
headline 10.2 is the report's own total and includes the -0.2: the
after rows reported as 1.8 + 0.5 - 0.2 + 8.1 sum to 10.2. Without the
negative value the after total would be 10.4.

Reading. The total fell by 56.9 job-minutes (67.1 -> 10.2), but that
fall is not attributable to #125. Most of it is `security-codeql.yml`
(50.6 -> 8.1), which had 1 run in each window, so the concurrency
groups and staggered crons did not change how much work it does; its
after run failed (100% failure rate), so the lower figure is most
likely a failed or short run, not a saving. The remaining fall is
`tunamail-upstream-sync.yml` (8 -> 1 runs, 15.8 -> 0.5 job-min). The
only structural measure that could show an effect of #125 is peak
concurrent slots, and it is unchanged at 3 before and after: no
improvement. Other limits: several workflows have few or
no runs in either window, delivery is not normalized to expected ticks, and other
tuna-mail changes merged in the windows were not ruled out. The
artifact has no truncated-run warning field; completeness of each
workflow's run list is not asserted here.

### spindle#1216 compliance schedule, before/after (issue #91)

Change under test: [tuna-os/spindle#1228](https://github.com/tuna-os/spindle/pull/1228)
gated the nightly compliance run on a prior successful scheduled run of
the same SHA and moved its cron to 09:41 UTC, out of the 02-08 UTC
window. Tracking: [tuna-os/spindle#1216](https://github.com/tuna-os/spindle/issues/1216).
No figures are estimated. Every cell is copied from `repos.spindle` of the
`measure-summary.json` of the run named in its row.

| Metric | Before | After | Date range | Source |
|---|---|---|---|---|
| job-min/day | 132.8 (`runs_filtered.runner_min_per_day`; `exec_min.total` 929 / 7 days) | 143.6 (`runs_filtered.runner_min_per_day`; also `exec_min.total` 1005 / 7 days = 143.6) | before: 2026-12-13..2026-12-19 UTC; after: 2026-12-21..2026-12-27 UTC | ci-measure run 52314027511 (before), ci-measure run 52300299525 (after) |
| jobs/run | 13 (91 jobs / 7 runs; `jobs_per_run` p50 13, p90 13) | 16 (112 jobs / 7 runs; `jobs_per_run` p50 16, p90 16) | before: 2026-12-13..2026-12-19 UTC; after: 2026-12-21..2026-12-27 UTC | ci-measure run 52314027511 (before), ci-measure run 52300299525 (after) |
| peak concurrent slots | 10 (`runs_filtered.peak_concurrent_jobs`, spindle only; sampled jobs, a lower bound) | 11 (`runs_filtered.peak_concurrent_jobs`, spindle only; sampled jobs, a lower bound) | before: 2026-12-13..2026-12-19 UTC; after: 2026-12-21..2026-12-27 UTC | ci-measure run 52314027511 (before), ci-measure run 52300299525 (after) |
| wall critical path | p50 54.5 min, max 172.2 min (`wall_min`) | p50 53.4 min, max 144.0 min (`wall_min`) | before: 2026-12-13..2026-12-19 UTC; after: 2026-12-21..2026-12-27 UTC | ci-measure run 52314027511 (before), ci-measure run 52300299525 (after) |
| failure rate | 7 of 7 completed runs = 1.0 (`failed_runs` / `completed_runs`) | 3 of 7 completed runs = 0.429 (`failed_runs` / `completed_runs`) | before: 2026-12-13..2026-12-19 UTC; after: 2026-12-21..2026-12-27 UTC | ci-measure run 52314027511 (before), ci-measure run 52300299525 (after) |

Source: two `ci-measure.yml` dispatches with the same filters, artifact
`ci-measure` (90-day retention):

- After: run 52300299525, `scripts/measure.py --since 2026-12-21
  --until 2026-12-27 --workflow-path .github/workflows/compliance.yml
  --event schedule --max-runs-per-day 0`.
- Before: run 52314027511, `scripts/measure.py --since 2026-12-13
  --until 2026-12-19 --workflow-path .github/workflows/compliance.yml
  --event schedule --max-runs-per-day 0` (generated 2026-12-28T17:58Z).

Figures are transcribed to `data/summaries/spindle-1216-2026-12-28.json`;
the raw artifacts are not committed. Both windows passed the completeness
checks: `runs_filtered.complete` true, `truncated_days` empty, headline
`partial` false, no read errors, 7 runs sampled and 7 completed in each.

The 143 job-min/day in the #29 baseline above is unfiltered (all events,
all workflows of the repo), so it is not the Before value here. The
filtered Before value is 132.8.

The before runs were scheduled in the 02-08 UTC cron window: the
before-window `compliance.yml` cron was `23 3 * * *` (03:23 UTC). They were
created later than that, by a delivery lag that was not uniform. Measured
from 03:23 UTC on each date to the run's `created_at`, the lag was 14.6 h
(2026-12-13), 16.3 h (12-14), 20.1 h (12-15), 11.2 h (12-16), 6.7 h
(12-17), 6.5 h (12-18) and 6.0 h (12-19). Only the last three runs fit the
~6h delivery lag noted under #29. The first four were created 11.2 to
20.1 h after the cron, between 14:35 and 23:26 UTC.

Merge. spindle#1228 merged at 2026-12-20T12:27:42Z, merge commit
`4b6e59d7970246f9b07b7db69e911905f7ef052d` (GitHub REST `pulls/1228`
`merged_at` and `merge_commit_sha`, read 2026-12-28, unauthenticated; the
commit object itself could not be fetched, the API rate limit was hit).
The first after-window run was created 2026-12-21T19:24:45Z, 31 hours
after the merge, so all 7 runs are post-merge. The after window excludes
the merge day 2026-12-20, as in the hive v2-tests section below.

Reading. Job-min/day is 132.8 before and 143.6 after as 7-day means, but
the per-day values show that gap comes from one low day on each side.
Before `runner_minutes_by_day` is 145.4, 139.8, 144.1, 145.7, 143.0, 143.8
and 67.6 (2026-12-19). After it is 111.6 (2026-12-21), 158.4, 156.2, 153.2,
136.1, 145.8 and 144.1. Without the low day, the six-day means are 143.6
before and 149.0 after, and the 7-day medians are 143.8 before and 145.8
after. So typical full-day job-min stayed near 144-149 in both windows, and
the 7-day means do not show a trend; this data does not show why 12-19 and
12-21 were low. Jobs per run rose from 13 to 16 (runs per day was 1 in both
windows); this data does not show why jobs/run changed or how it relates to
job-min. Peak concurrent slots went from 10 to 11 (a lower bound
in both windows, from sampled jobs). Wall critical path p50 is 54.5 min
before and 53.4 min after, and the max is 172.2 min before and 144.0 min
after; with 7 runs per window the max is a single run. Failure rate fell
from 7 of 7 runs to 3 of 7. Queue wait over the jobs was p50 0.3 / p90
58.2 / max 88.2 min before (91 jobs) and p50 0.1 / p90 22.1 / max 35.6 min
after (112 jobs). The report's `runs_skipped` is 0 in both windows, but that
is measure.py's fan-out counter (runs not sampled for the jobs API), not
the #1228 gate, so it says nothing about whether the gate fired. The data
show no reduction in typical daily runner minutes or in peak slots after
# 1228, and the wall p50 is within 1.1 min; only the single-run wall max is
lower. The lower failure rate and queue wait are observed differences between two
7-run windows. This comparison does not show that #1228 caused them, and
other changes merged between the windows were not ruled out.

### hive v2-tests schedule, before/after (tuna-os/hive#400, merged via hive#420)

Change under test: [tuna-os/hive#400](https://github.com/tuna-os/hive/issues/400)
moved `v2-tests.yml` from hourly to `'13 */6 * * *'`, keyed
schedule/workflow_dispatch concurrency on `github.ref` with
`cancel-in-progress: false`, and added a schedule-only gate that skips
only when a push run already succeeded on the same SHA. It merged via
hive#420 around 2026-12-20. Tracking: ci#102. The #29 baseline above
(~500 job-min/day intended vs 85 actual) is the unfiltered figure; the
table below is schedule-only.

Windows (UTC, inclusive): before = 2026-12-13..2026-12-19, after =
2026-12-21..2026-12-27. The merge day 2026-12-20 is excluded. Do not
read the after window before 2026-12-28. The before column is filled
from the ci-measure run below and the after column from the run cited
after it.

| Metric | Before (12-13..12-19) | After (12-21..12-27, 2 gate skips) |
|---|---|---|
| delivered runs/day (expected 24 before, 4 after) | 3.0 (21 runs; 12.5% of 24) | 0.29 (2 runs; 7.1% of 4) |
| job-min/day | 82.4 | 2.4 |
| job-min per delivered run | 27.5 | 8.3 |
| job-min per expected tick | 3.4 | 0.6 |
| jobs/run (p50 / p90) | 14 / 15 | 4 / 4 |
| peak concurrent slots (filtered jobs only) | 12 | 3 |
| wall critical path (p50 / max, min) | 2.8 / 143.9 | 7.5 / 7.7 |
| failure rate (failure / completed runs) | 0.19 (4 / 21) | 0.00 (0 / 2) |

Before-window source: ci-measure run
[52212213753](https://github.com/tuna-os/ci/actions/runs/52212213753),
read 2026-12-28, artifact `measure-summary.json`, key
`repos.hive.runs_filtered`. Its `filters` block is
`workflow_path=.github/workflows/v2-tests.yml`, `event=schedule`; its
window is 2026-12-13..2026-12-19 UTC, `max_runs_per_day=0`,
`complete: true` (21 of 21 runs fanned out, 354 jobs, no read errors),
so the job-derived cells are exact for that window, not lower bounds.
The query is the "before" `gh workflow run ci-measure.yml` command
below. Job-min per delivered run and per expected tick are computed
from `runner_min_per_day` (82.4) as 82.4 / 3.0 and 82.4 / 24.

Delivered-tick note. The cron expected 24 ticks/day (168 in the
window) and 21 runs were delivered, 3.0/day or 12.5%. Per day, runs
ranged from 1 (12-14, 12-15) to 5 (12-18, 12-19), which matches the
starved scheduling reported in hive's coverage-hourly notes. Two
single runs dominate the tail: wall 143.9 min on 12-19 (08:16Z, 14
jobs) and a 30-job, 146.8 job-min failure on 12-19 (22:25Z). The
median run is 14 jobs and about 21 job-min. The after window has no
full-suite run to compare it with (see the after-window result).
Concurrency scope: hive#400
keeps a `run_id` concurrency key for push/merge_group runs, so only
schedule/dispatch runs queue on `github.ref`; this table is
`event=schedule` only.

After-window source: ci-measure run
[52219533190](https://github.com/tuna-os/ci/actions/runs/52219533190),
read 2026-12-28, artifact `measure-summary.json`, key
`repos.hive.runs_filtered`. Its `filters` block is
`workflow_path=.github/workflows/v2-tests.yml`, `event=schedule`; its
window is 2026-12-21..2026-12-27 UTC, `max_runs_per_day=0`,
`complete: true` (2 of 2 runs fanned out, 20 jobs, 0 read errors), so
the job-derived cells are exact for that window, not lower bounds
(they describe two gate-skip runs, see the result below). The
query is the "after" `gh workflow run ci-measure.yml` command below.
Job-min per delivered run and per expected tick are computed from
`runner_min_per_day` (2.4) as 2.4 / 0.29 and 2.4 / 4.

After-window result. The cron expected 4 ticks/day (28 in the window)
and 2 runs were delivered, 0.29/day or 7.1%, against 12.5% before. Both
ran on 2026-12-21 (05:35Z and 15:10Z, both success); `runs_by_day`
shows no run on 2026-12-22..2026-12-27.

Both delivered runs were schedule gate skips, so the after window holds
no full-suite sample. `measure-summary.json` records only job counts,
so this comes from the two runs' job lists in the Actions jobs API
(public hive repo), checked in review on 2026-12-28. Each run ran
exactly four jobs (`list-packages`, `required context scope`,
`warm-build-cache`, the aggregate `test`) and skipped the other nine:
every `test (...)` shard, `coverage` and the failure-issue jobs. The
artifact's repo-level count of 20 jobs is not the 8 jobs that ran in
the two runs and was not reconciled here; the table uses the per-run
records (4 jobs each). The scope job sets `run-tests=false` when a
successful push run exists on the same SHA, and the aggregate `test` job
then exits 0 without shards. That condition held for both runs: push run
`50691128348` (2026-12-20) for `6b046c4`, and push run `50809778755`
(2026-12-21) for `fd6acd3`, both successful. Of the 8.7 and 8.3
job-min, `warm-build-cache` took about 88.6% and 90.9% (roughly 7.7 and
7.5 min). That job is a cache-warming job unrelated to the gate verdict,
and it also sets the 7.5 to 7.7 min wall.

What this means for the table. The After column measures gate-skip
overhead only (4 jobs, mostly cache warming). The 8.3 vs 27.5 job-min
per run and the 4 vs 14 jobs per run are a skipped run against full
runs, not a v2-tests load saving from hive#400. The 0.00 failure rate
covers two skipped runs. The per-day drop (82.4 to 2.4 job-min/day) is
also mostly fewer delivered ticks (3.0 to 0.29 runs/day, 10x), and the
delivery shortfall (7.1% of 4 ticks/day) applies to it. A full-suite
before/after load comparison was not obtained: no scheduled run in
2026-12-21..2026-12-27 ran the shards. Repeat the "after" dispatch over
a later window that includes a scheduled run on a SHA with no prior
successful push run to get one. The "exact for that window" wording
above covers only what was measured, the two gate-skip runs.

Collection. `scripts/measure.py` filters runs by `--workflow-path` and
`--event` before fan-out and writes a `runs_filtered` block per repo
(also shown in the markdown report). Both windows use the same
`ci-measure` dispatch, run from main, with `repos=hive`,
`max_runs_per_day=0`, `workflow_path=.github/workflows/v2-tests.yml`,
`event=schedule`. A dispatch with a filter set is report-only: it does
not append to `ci-measure-data`, so it cannot block the Monday run.
The numbers are in the run's job summary and the `ci-measure` artifact
(`measure-summary.json`, key `repos.hive.runs_filtered`).

```sh
# before
gh workflow run ci-measure.yml -R tuna-os/ci -f repos=hive \
  -f since=2026-12-13 -f until=2026-12-19 -f max_runs_per_day=0 \
  -f workflow_path=.github/workflows/v2-tests.yml -f event=schedule
# after (ran 2026-12-28 as ci-measure run 52219533190)
gh workflow run ci-measure.yml -R tuna-os/ci -f repos=hive \
  -f since=2026-12-21 -f until=2026-12-27 -f max_runs_per_day=0 \
  -f workflow_path=.github/workflows/v2-tests.yml -f event=schedule
```

The matching local command (read-only `gh` login with access to
tuna-os/hive; exit code 2 means some reads failed and the result is
partial):

```sh
# before
python3 scripts/measure.py --org tuna-os --repos hive \
  --since 2026-12-13 --until 2026-12-19 --max-runs-per-day 0 \
  --workflow-path .github/workflows/v2-tests.yml --event schedule \
  --out hive-v2-before.json --markdown hive-v2-before.md
# after
python3 scripts/measure.py --org tuna-os --repos hive \
  --since 2026-12-21 --until 2026-12-27 --max-runs-per-day 0 \
  --workflow-path .github/workflows/v2-tests.yml --event schedule \
  --out hive-v2-after.json --markdown hive-v2-after.md
```

Reading the output (`repos.hive.runs_filtered`): `runs_per_day`
(every listed run that matched the filter, so the fan-out cap and time
budget do not lower it), `runs_sampled` and `complete` (false when some
listed runs were not fanned out to the jobs API; the job-derived figures
below are then lower bounds, so keep `max_runs_per_day=0`),
`runner_min_per_day`, `jobs_per_run`, `peak_concurrent_jobs`,
`wall_min` and `failure_rate`. Jobs/run counts jobs that ran (skipped
jobs excluded). Wall is first job start to last job end of a run, so it
excludes time queued before the first job. Peak concurrency is over the
filtered jobs only, in hourly buckets.

Normalization. hive's scheduled delivery is starved (its
coverage-hourly notes crons firing every few hours instead of hourly),
so delivered ticks fall short of the cron. Expected ticks are 24/day
before and 4/day after. For each window report:

- delivered runs/day (`runs_per_day`) against the expected ticks, and
  the delivery ratio (delivered / expected);
- per-day figures as measured (job-min/day);
- per-tick figures: job-min per delivered run (job-min/day divided by
  runs/day) and job-min per expected tick (job-min/day divided by
  expected ticks/day).

Compare per-run figures across windows when delivery differs, and state
the shortfall next to any per-day comparison. Skipped gate runs
(schedule runs that exit early because a push run already passed on the
same SHA) count as delivered runs with few jobs.

Scope of the concurrency group: push/merge_group runs keep the `run_id`
key on purpose (middle pushes must keep their verdicts), so only
schedule/dispatch runs queue on `github.ref`. This table covers
`event=schedule` only; push runs of the same workflow are not part of
it.

### tunaos-packages scheduled workflows, before/after (tunaos-packages#1359, merged via #1414)

Change under test: [tuna-os/tunaos-packages#1414](https://github.com/tuna-os/tunaos-packages/pull/1414)
(commit `2c9bb0ea517f9c28551cea11417743b0207c6c60`, merged
`2026-12-21T13:39:38Z`; tracking [tuna-os/tunaos-packages#1359](https://github.com/tuna-os/tunaos-packages/issues/1359)
and [`docs/decisions/scheduled-workflow-cadence-1359.md`](https://github.com/tuna-os/tunaos-packages/blob/main/docs/decisions/scheduled-workflow-cadence-1359.md)):

- `bump-stable-package-sources.yml`: cron `'23 4 * * 1'` -> `'23 9 * * 1'`; added `concurrency` (`${{ github.workflow }}-${{ github.ref }}`, `cancel-in-progress: false`).
- `pages.yml`: cron `'17 6 * * *'` -> `'17 10 * * *'`.
- `reproducibility-verifier.yml`: cron `'0 7 * * 1'` -> `'0 11 * * 1'` (note: `#1404` had just changed this workflow from daily `'0 7 * * *'` to weekly `'0 7 * * 1'` on `2026-12-20T23:00:39Z`).
- `hummingbird-installability.yml`: cron `'15 7 * * *'` -> `'15 12 * * *'`.
- `upstream-drift.yml`: cron `'25 * * * *'` -> `'25 */6 * * *'` (the
  workflow is disabled, so this has no measurable effect; see below).

Per `scheduled-workflow-cadence-1359.md`, `reusable-schedule-gate.yml`
was deliberately not attached because these scheduled workflows inspect
changing external state (or, for Package Factory, run a full chain on
schedule vs a canary on push). Other scheduled workflows in
`tunaos-packages`: `converge.yml` (`30 10 * * *`, disabled), `desktop-parity.yml`
(`15 9 * * *`), `factory-status.yml` (`30 5 * * *`), and
`package-factory.yml` (`0 3 * * 0` weekly active; nightly `0 12 * * *`
ran during most of the before window and was removed inside the last day
of the before window by `#1404`).

Confounding changes across the measurement windows:

- **Before-window confounder (largest):** [tuna-os/tunaos-packages#1404](https://github.com/tuna-os/tunaos-packages/pull/1404)
  (commit `d0bba1d8`, merged `2026-12-20T23:00:39Z`, in the final hour of
  the `2026-12-14..20` before window) removed the nightly `0 12 * * *`
  `package-factory.yml` cron and changed `reproducibility-verifier.yml`
  from daily `0 7 * * *` to weekly `0 7 * * 1`. Almost all of the
  `2026-12-14..20` before window therefore still had the nightly Package
  Factory run and the daily verifier, whereas the `2026-12-22..28` after
  window had neither.
- **Other before-window confounders** (workflow changes inside
  `2026-12-14..20`):
  [`#1345`](https://github.com/tuna-os/tunaos-packages/pull/1345)
  (`2026-12-19T13:07:40Z`) changed both jobs of
  `hummingbird-installability.yml` (the `x86_64` static check and the
  container `dnf` check) to resolve and check against the published
  `x86_64` ORAS index (`--published-index`), so most of the before window
  ran a different check from the after window;
  [`#1342`](https://github.com/tuna-os/tunaos-packages/pull/1342)
  (`2026-12-19T13:30:35Z`) changed the checker's `gap_engine.py`,
  `oci_repository.py` and `aarch64` baseline;
  [`#1381`](https://github.com/tuna-os/tunaos-packages/pull/1381)
  (`2026-12-20T08:32:30Z`, minor) changed the dependency install step in
  `hummingbird-installability.yml`, `pages.yml` and
  `bump-stable-package-sources.yml`; and
  [`#1362`](https://github.com/tuna-os/tunaos-packages/pull/1362)
  (`2026-12-20T01:43:57Z`) added `desktop-parity.yml`, so it has at most
  one scheduled run in the before window.
- **After-window confounders:** `copy-nvidia-driver-selinux.yml`
  (`40 13 * * *`) was added after cutover in `#1482`
  (`2026-12-23T00:00:02Z`) and updated in `#1594` (`2026-12-26`), and
  `package-factory.yml` received several non-schedule updates
  (`#1447`, `#1458`, `#1412`, `#1526`, `#1595`). The Hummingbird checker
  scripts also changed (`#1580`, `#1581`, `2026-12-25`).

Baseline comparison (`#29` and `#1`): the `#29` section above records
the org-wide baseline (`75` daily crons across `9` repos; `58` fire
`02-08 UTC`) without a separate `tunaos-packages` scheduled figure, so
there is **no `#29` value to take a delta from** for any of the five
metrics. `#1414` moved five workflows' cron times (and cut
`upstream-drift.yml` from `24` to `4` a day, with no measurable effect
while it is disabled); the windows below are the
first uncapped schedule-only `tunaos-packages` figures recorded here.
Earlier unfiltered `docs/measurement.md` baselines record
`tunaos-packages` all-event totals (`~9,331` run-level min/week in
`2026-12-10..17`, and `9,316` exec runner-min across `2,099` sampled
runs / `1,839` jobs at the `40` runs/day/repo cap in `2026-12-15..21 UTC`,
including `Package Factory schedule` at `3,424.0` runner-min); those
unfiltered/capped numbers are not comparable to the uncapped
schedule-only cells below.

Windows (UTC, inclusive; merge day `2026-12-21` excluded; 7-day
after-window elapsed `2026-12-28T13:39:38Z`): before =
`2026-12-14..2026-12-20`, after = `2026-12-22..2026-12-28`. A window
selects runs by creation date; their jobs are counted even when they run
after the window ends. **The repo-wide before window is not a clean
pre-`#1414` baseline**: because `#1404` changed the two heaviest
scheduled workflows (`package-factory.yml` nightly, daily
`reproducibility-verifier.yml`) at `2026-12-20T23:00:39Z` (and `#1482`
added `copy-nvidia-driver-selinux.yml` in the after window), the
before-vs-after delta for the repo as a whole cannot be attributed to the
cron staggers and hourly-to-six-hourly `upstream-drift.yml` change in
`#1414`.

- **Least confounded (none isolates `#1414`):**
  `bump-stable-package-sources.yml` and `pages.yml` (`#1381`, minor;
  the scripts they run and their inputs also changed over time).
- **Confounded by check changes:** `hummingbird-installability.yml`
  (`#1345` and `#1342` inside the before window, `#1580`/`#1581` in the
  after window, `#1381` minor). These can change `job-min` and failure
  rate independently of the cron move.
- **Disabled, so no effect to measure:** `upstream-drift.yml`, see
  "Disabled workflows" below.
- **Confounded across windows (`#1404` / after-window edits):**
  `reproducibility-verifier.yml` and `package-factory.yml`.

**Status:** both windows are recorded from complete repo-wide
`ci-measure.yml` runs (`event=schedule`, `max_runs_per_day=0`, no
`workflow_path`): before from
[`52544811982`](https://github.com/tuna-os/ci/actions/runs/52544811982),
after from
[`52556918629`](https://github.com/tuna-os/ci/actions/runs/52556918629).
Those runs hold only the latest attempt of each run; the earlier attempt
of the one re-run is added from review (below). No further runs are
planned. Per-workflow cells that a repo-wide run does
not emit are `not measured`. Saved figures (selected fields of each run's
`measure-summary.json`; the hourly concurrency series is omitted):
[`tunaos-packages-1359-before-2026-12-29.json`](https://github.com/tuna-os/ci/blob/main/data/summaries/tunaos-packages-1359-before-2026-12-29.json)
and
[`tunaos-packages-1359-after-complete-2026-12-29.json`](https://github.com/tuna-os/ci/blob/main/data/summaries/tunaos-packages-1359-after-complete-2026-12-29.json).

Repo-wide scheduled totals (`repos.tunaos-packages.runs_filtered`;
`peak_concurrent_jobs` counts filtered schedule jobs only, in 60-min
intervals):

| Window (UTC) | Runs (`runs` / `runs_per_day`) | `job-min/day` (`runner_min_per_day`) | `jobs/run` (`p50 / p90`) | Peak concurrent slots (`peak_concurrent_jobs`) | Wall critical path (`wall_min` p50 / max, min) | Failure rate (`failed / completed`) | Completeness | Source (`ci-measure` run) |
|---|---:|---:|---:|---:|---:|---:|---|---|
| Before (`12-14..12-20`) | `39` (`5.57/day`; by day: `3, 4, 10, 5, 5, 5, 7`) | `2321.8` | `3 / 9` | `29` | p50 `4.6` / max `1302.1` (`50118671967`, 8 jobs, `1873.6` runner-min) | `0.41` (`16 / 39`) | `runs_sampled=39`, `runs_fanned_out=39`, `runs_skipped=0`, `complete=true`, `truncated_days=[]`, `jobs=255`, `headline.partial=false`, `read_errors=[]` | [`52544811982`](https://github.com/tuna-os/ci/actions/runs/52544811982) |
| After (`12-22..12-28`) | `37` (`5.29/day`; by day: `4, 5, 5, 5, 5, 6, 7`) | `901.8` all attempts (`417.1` latest attempt only, a lower bound) | `2 / 3` | `30` | p50 `0.8` / max `1696.9` (`52091321529` attempt 1; its attempt 2 took `1041.9`) | `0.054` (`2 / 37`: `51815678412`, `52091321529`) | `runs_sampled=37`, `runs_fanned_out=37`, `runs_skipped=0`, `complete=true`, `truncated_days=[]`, `jobs=155`, `headline.partial=false`, `read_errors=[]`; **none of these covers superseded attempts** (attempt 1 of `52091321529`) | [`52556918629`](https://github.com/tuna-os/ci/actions/runs/52556918629), plus attempt 1 from review (below) |

Before vs after (**repo-wide; not attributable to `#1414`**):

| Metric | Before | After | Change |
|---|---:|---:|---:|
| `job-min/day` (all attempts) | `2321.8` | `901.8` | `-1420.0` (`-61%`) |
| `jobs/run` p50 / p90 | `3 / 9` | `2 / 3` | `-1 / -6` |
| Peak concurrent slots | `29` | `30` | `+1` |
| Wall critical path p50 / max (min) | `4.6 / 1302.1` | `0.8 / 1696.9` | `-3.8 / +394.8` |
| Failure rate | `0.41` | `0.054` | `-0.356` |

- The `job-min/day` fall coincides with `#1404`: `Package Factory
  schedule` is `15980.5` of the before window's `16253.7` per-workflow
  runner-min.
- The after window's runner-min, peak and wall max come mostly from one
  run, the weekly Package Factory run `52091321529` (about `6248.7` of
  `6312.7` runner-min across both of its attempts).
- **`52091321529` was re-run (`run_attempt: 2`).** The jobs endpoint that
  `scripts/measure.py` reads returns only the latest attempt's job list,
  so the saved run record (`2855.6` runner-min, `98` jobs, `2739.5` min
  wall) is not the whole run. The `2739.5` min spans both attempts and is
  not a critical path. Peak concurrency stays `30` with both attempts
  combined. None of the 39 before-window runs was re-run, and this is the
  only re-run in the after window.

  | `52091321529` | Jobs run | Runner-min | Span (UTC) | Wall (min) |
  |---|---:|---:|---|---:|
  | Attempt 1 | 98 | 4499.8 | `12-27T09:56:54Z`..`12-28T14:13:48Z` | 1696.9 |
  | Attempt 2, newly run | 70 | 1748.9 | `12-28T14:14:30Z`..`12-29T07:36:23Z` | 1041.9 |
  | Attempt 2, carried over from attempt 1 (already in attempt 1) | 28 | 1106.7 | `12-27` | — |

  All attempts: `168` job executions and `6248.7` runner-min. Repo-wide:
  `(64.0 + 6248.7) / 7 = 901.8` job-min/day, where `64.0` is the other 36
  run records (`2919.6 - 2855.6`). The attempt figures were read from the
  public Actions API by the independent review of this record on
  `2026-12-29`; they are not in a `ci-measure` artifact. The run counts
  once in the run count and the failure rate.
- **Earlier partial reads:** runs
  [`52545561197`](https://github.com/tuna-os/ci/actions/runs/52545561197)
  and `52558817192` could not read the jobs of `52091321529`
  (`headline.partial=true`, `jobs=85`, `9.1` job-min/day). Run
  `52556918629` read the latest attempt's jobs with no errors, so it
  replaces those lower bounds. The first partial read stays saved in
  [`tunaos-packages-1359-after-2026-12-29.json`](https://github.com/tuna-os/ci/blob/main/data/summaries/tunaos-packages-1359-after-2026-12-29.json).
  Runs `52555926864` and `52557275468` repeat the before figures of
  `52544811982`.

Per-workflow scheduled breakdown (`runner_minutes` for the total and
`job-min/day`, `workflow_wait_min` for jobs and queue wait). **Per-workflow
`jobs/run`, peak concurrent slots, `wall_min` and `failure_rate` are not
measured** (except as noted for Package Factory): repo-wide runs do not
emit them, the run records carry no workflow name, and no artifact is
filtered by `workflow_path`.

| Workflow (`.github/workflows/` / API name) | Scope & confounders | Before jobs | Before wait p50 / p90 (min) | Before 7-day total (min) | Before `job-min/day` | After jobs | After wait p50 / p90 (min) | After 7-day total (min) | After `job-min/day` |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `hummingbird-installability.yml` (`Hummingbird installability`) | `#1414` cron move (`15 7 * * *` -> `15 12 * * *`); confounded by `#1345`, `#1342`, `#1580`/`#1581`; `#1381` minor | 21 | 0.1 / 35.6 | 30.6 | 4.4 | 21 | 0.1 / 7.2 | 21.9 | 3.1 |
| `pages.yml` (`Pages`) | `#1414` cron move (`17 6 * * *` -> `17 10 * * *`); `#1381` minor | 14 | 0.1 / 37.5 | 6.4 | 0.9 | 14 | 0.1 / 0.7 | 5.5 | 0.8 |
| `bump-stable-package-sources.yml` (`Bump Stable Package Sources`) | `#1414` cron move (`23 4 * * 1` -> `23 9 * * 1`, weekly); `#1381` minor | 1 | 0.0 / 0.0 | 0.2 | 0.0 | 1 | 0.1 / 0.1 | 0.2 | 0.0 |
| `upstream-drift.yml` | `#1414` (`25 * * * *` -> `25 */6 * * *`, expected `24 -> 4`/day); disabled (`disabled_manually`), so no run in either window | 0 | — | 0.0 | 0.0 | 0 | — | 0.0 | 0.0 |
| `reproducibility-verifier.yml` (`Reproducibility Verifier`) | `#1414` cron move; confounded by `#1404` (daily -> weekly `12-20T23:00Z`) | 63 | 0.1 / 10.8 | 230.4 | 32.9 | 9 | 0.1 / 0.1 | 25.6 | 3.7 |
| `package-factory.yml` (`Package Factory schedule`) | Confounded by `#1404` (nightly `0 12 * * *` removed `12-20T23:00Z`; weekly `0 3 * * 0` active) | 147 | 0.1 / 5.1 | 15980.5 | 2282.9 | 168 across both attempts (`98` in the latest job list) | 0.4 / 0.5 (attempt 2's `70` new jobs only) | 6248.7 across both attempts (`2855.6` latest attempt only) | 892.7 |
| `desktop-parity.yml` (`Desktop Parity Gate`) | Other scheduled (`15 9 * * *`); added by `#1362` on `12-20` | 2 | 0.0 / 0.1 | 0.5 | 0.1 | 12 | 0.1 / 0.4 | 3.7 | 0.5 |
| `factory-status.yml` (`Factory Status`) | Other scheduled (`30 5 * * *`) | 7 | 0.1 / 3.8 | 5.1 | 0.7 | 7 | 0.1 / 0.4 | 4.4 | 0.6 |
| `converge.yml` | Other scheduled (`30 10 * * *`); disabled (`disabled_manually`), so no run in either window | 0 | — | 0.0 | 0.0 | 0 | — | 0.0 | 0.0 |
| `copy-nvidia-driver-selinux.yml` (`Copy nvidia-driver-selinux for EL10`) | After-window confounder (`#1482`, `2026-12-23..26`, `40 13 * * *`) | 0 | — | 0.0 | 0.0 | 11 | 0.1 / 0.3 | 1.7 | 0.2 |
| `copy-nvidia-driver-selinux.yml` (`Copy nvidia-driver-selinux for EL10 and Fedora 44`) | After-window confounder (`#1594` rename, `2026-12-27..28`, `40 13 * * *`) | 0 | — | 0.0 | 0.0 | 10 | 0.1 / 0.1 | 1.7 | 0.2 |

Per-workflow breakdown notes:

- **Package Factory, after window:** its one run is `52091321529` (the
  `runs-on=52091321529/...` labels in `label_wait_min` hold `69` jobs,
  more than any other workflow emits). It ran twice (see above): attempt
  wall times were `1696.9` and `1041.9` min, and the failure rate is
  `1 / 1`. The `28` jobs carried from attempt 1 into attempt 2 have a
  `created_at` later than their `started_at`, so `scripts/measure.py`
  drops them from `workflow_wait_min` and `runner_minutes` but not from
  the run record. They account for `1106.7` runner-min. The wait
  percentiles cover only attempt 2's `70` newly run jobs.
- **Package Factory, before window:** `681.6` of its `15980.5` runner-min
  ran on `2026-12-21`.
- **Disabled workflows (`upstream-drift.yml`, `converge.yml`):** the
  Actions API lists both as `disabled_manually`, and the last run of each
  is dated `2026-10-15` (read by the same review on `2026-12-29`). No
  scheduled run was expected in either window. `#1414`'s `24 -> 4`/day
  change to `upstream-drift.yml` therefore has no measurable effect while
  the workflow is disabled.
- **Run records against named workflows:** every run record has at least
  one job, and the record job counts (`254` before, `176` after) are all
  accounted for by the named workflows (`255` jobs less `1` skipped; `155`
  less `7` skipped plus the `28` above). These count one job list per run.
- **Job counts:** the `jobs` columns include skipped jobs (`1` before,
  `7` after); `jobs/run` counts only jobs that ran.
- **`copy-nvidia-driver-selinux.yml` rename:** `#1594` renamed the
  workflow between `2026-12-26` and `2026-12-27`; combined across both
  names in the after window it ran `21` jobs for `3.4` runner-min
  (`0.5` job-min/day).
- **Rounding:** per-workflow `job-min/day` divides the summed per-day
  `runner_minutes` by `7`. `runner_minutes` rounds its running total at
  each job (`scripts/measure.py`), while `runs_filtered` rounds each run
  before summing, so totals differ by under `1` min.

Collection. The runs above were dispatches of
`.github/workflows/ci-measure.yml` with `repos=tunaos-packages`,
`since`/`until` as above, `max_runs_per_day=0` and `event=schedule`
(report-only; does not write to `ci-measure-data`). Matching local
verification commands (requires `GH_TOKEN` / read-only `gh` login; exit
code 2 means partial results):

```sh
# before
python3 scripts/measure.py --org tuna-os --repos tunaos-packages \
  --since 2026-12-14 --until 2026-12-20 --event schedule --max-runs-per-day 0 \
  --out tunaos-packages-1359-repo-before.json \
  --markdown tunaos-packages-1359-repo-before.md
# after
python3 scripts/measure.py --org tuna-os --repos tunaos-packages \
  --since 2026-12-22 --until 2026-12-28 --event schedule --max-runs-per-day 0 \
  --out tunaos-packages-1359-repo-after.json \
  --markdown tunaos-packages-1359-repo-after.md
```

### tuna-os/installer scheduled workflows, before/after (installer#607)

Change under test:
[tuna-os/installer#628](https://github.com/tuna-os/installer/pull/628),
the schedule-policy changes for
[installer#607](https://github.com/tuna-os/installer/issues/607), merged
as commit `8d2b63c9` at 2026-12-21T18:07:04Z. In the measured workflows
it changed:

| workflow | gate job | cron (UTC) | concurrency |
|---|---|---|---|
| `nightly.yml` | added `gate`; the four test jobs and the report job need it | `0 6 * * 0` -> `13 19 * * 0` | unchanged |
| `walkthrough.yml` | added `gate`; `aggregate` needs it | `41 5 * * *` -> `41 11 * * *` | group `walkthrough`, `cancel-in-progress: true` -> group `${{ github.workflow }}-${{ github.ref }}`, `false` |
| `published-freshness.yml` | none | `23 7 * * *` -> `23 22 * * *` | group `published-freshness`, `cancel-in-progress: true` -> group `${{ github.workflow }}-${{ github.ref }}`, `false` |

It also moved `promote.yml` from `17 * * * *` to `17 */6 * * *`.

Source: tuna-os/installer `ci-setup-tax.yml` run
[52591726506](https://github.com/tuna-os/installer/actions/runs/52591726506),
artifact `ci-setup-tax` (kept 30 days from 2026-12-29). The report JSON
is saved, values unchanged, in
[data/summaries/installer-607-2026-12-29.json](https://github.com/tuna-os/ci/blob/main/data/summaries/installer-607-2026-12-29.json).
The raw job records were not saved: they total 1,100,024 bytes, over the
1 MB limit set for this record.

Windows: the report JSON has no window fields. From the collection's
parameters (`cutover=2026-12-21T18:07:04Z`, `days=7`), before =
2026-12-14T18:07:04Z to 2026-12-21T18:07:04Z and after =
2026-12-21T18:07:04Z to 2026-12-28T18:07:04Z. The job timestamps in the
raw records fall inside these windows.

Figures are each workflow's `total` object in the report. Rows use
`job_minutes_per_day`, `jobs_per_run`, `peak_concurrent`,
`critical_path_mean_min` / `critical_path_max_min` and `failure_rate`;
the counts use `runs`, `jobs` and `job_minutes`. `runs` counts only runs
with at least one counted job. `walkthrough.yml` had 139 runs before and
125 after, counting those with no job record.

| workflow | metric | Before | After |
|---|---|---:|---:|
| `nightly.yml` | runs with jobs / jobs | 8 / 71 | 1 / 10 |
| | job-minutes (per day) | 115.8 (16.5) | 14.2 (2.0) |
| | jobs/run | 8.9 | 10.0 |
| | peak concurrent jobs | 11 | 8 |
| | wall critical path (mean / max, min) | 3.35 / 5.57 | 3.28 / 3.28 |
| | failure rate | 0% | 0% |
| `walkthrough.yml` | runs with jobs / jobs | 125 / 125 | 82 / 163 |
| | job-minutes (per day; includes jobs that got no runner, see below) | 183.3 (26.2) | 142.7 (20.4) |
| | jobs/run | 1.0 | 2.0 |
| | peak concurrent jobs | 1 | 1 |
| | wall critical path (mean / max, min) | 1.47 / 44.30 | 5.97 / 40.60 |
| | failure rate (per job; cancelled jobs only, understates cancelled runs, see below) | 56.0% | 4.3% |
| `published-freshness.yml` | runs with jobs / jobs | 8 / 8 | 6 / 6 |
| | job-minutes (per day) | 2.4 (0.34) | 1.8 (0.25) |
| | jobs/run | 1.0 | 1.0 |
| | peak concurrent jobs | 1 | 1 |
| | wall critical path (mean / max, min) | 0.29 / 0.57 | 0.29 / 0.38 |
| | failure rate | 87.5% | 0% |

The measures are defined by
[`shared/ci/job_minutes.py` at `8d2b63c9`](https://github.com/tuna-os/installer/blob/8d2b63c9/shared/ci/job_minutes.py):

- A job is counted if it has `started_at`, `completed_at` and a
  conclusion other than `skipped`.
- `job_minutes_per_day` is the summed job duration divided by the day
  count passed in, 7 here.
- `jobs_per_run` is counted jobs divided by runs with a counted job.
- `peak_concurrent` is the most counted jobs of one workflow running at
  once.
- A run's critical path is its latest job `completed_at` minus its
  earliest job `started_at`. It excludes time before the first job starts
  and includes gaps between jobs.
- `failure_rate` is the share of counted jobs, not runs, whose conclusion
  is `failure`, `timed_out`, `cancelled` or `startup_failure`.

Spot check against the raw job records (2026-12-29): running that file's
`analyse` over them with `days=7` reproduces every value in all six
report files.

**`walkthrough.yml` job-minutes are mostly not runner time.** 48 of the
70 cancelled jobs before, and all 7 after, have no steps, an empty
`runner_name` and `runner_id` 0, so no runner picked them up. The
script's docstring says jobs cancelled before start are left out, but
these carry both timestamps and are counted. They hold 150.7 of the 183.3
job-minutes before and 101.4 of the 142.7 after. Without them the totals
are 32.5 job-minutes (4.6 per day) before and 41.2 (5.9 per day) after,
`gate / gate` included. The 44.30-minute maximum critical path before is
one of these jobs.

**The `walkthrough.yml` failure rate is not the share of runs
cancelled.** The raw records hold no job with conclusion `failure` in
either window, so the 56.0% (70 of 125 jobs) and the 4.3% (7 of 163) are
all cancelled jobs. The 14 runs before and 43 after with no job record
are cancelled runs too, and the metric does not see them. Per run,
cancellations were 84 of 139 (60.4%) before and 50 of 125 (40.0%) after.
Source for the per-run figures: the public Actions API run list for
`walkthrough.yml` over the same windows, queried in the review of this
record
([tuna-os/ci#227](https://github.com/tuna-os/ci/pull/227), 2026-12-29);
the artifact's empty job records carry no conclusion. The 4.3% therefore
understates cancellations. Its denominator also includes 82 `gate / gate`
jobs, none of which failed; for `Aggregate walkthroughs` alone the after
rate is 8.6% (7 of 81).

The `published-freshness.yml` 87.5% is 7 `failure` of 8 jobs.

Limits:

- `promote.yml`, whose cron moved from hourly to every 6 hours, was not
  in this collection. It is not measured.
- `nightly.yml` is weekly, so a 7-day window holds very few scheduled
  runs.
- The job records include non-scheduled runs and do not record the event,
  so volume changes are not all due to the schedule policy. In the before
  window, 7 of the 8 `nightly.yml` runs were on `hive-lite/607` or
  `hive-lite/608` branches; the single after run was on `dev`.
- The `nightly.yml` before window is not free of the change: 6 of its 8
  runs, all on `hive-lite/607`, already have a `gate / gate` job.
- Peak concurrency is per workflow, not repository-wide.

Reading. #628's gate has a direct effect on the job shape. In
`walkthrough.yml` it takes jobs/run from 1.0 to 2.0, and the critical
path now runs from the gate's start to the end of `aggregate`, including
any wait between them (the 40.60-minute maximum after is a successful run
whose `aggregate` started 40 minutes after its gate finished). The 1.47
-> 5.97 minute mean is therefore not like-for-like. In `nightly.yml` the
gate adds one job to a scheduled run: the `dev` run where the report job
ran (it runs only on `schedule`) has 9 counted jobs before (2026-12-20,
no gate) and 10 after (2026-12-27).

The concurrency change bears on the `walkthrough.yml` cancellations: a
newer run no longer cancels a running one, but can still replace a
pending one before any job starts. That is consistent with 7 cancelled
jobs and 43 cancelled runs with no job record after, though the records
do not show why any one run was cancelled.

Reported job-minutes per day are lower after in all three workflows, but
this is not evidence of a saving from #628. The `nightly.yml` fall goes
with 8 runs -> 1, mostly branch runs. The `walkthrough.yml` fall comes
from jobs that got no runner; time on runners rose, across 125 runs with
a counted job before and 82 after, and this data does not isolate the
cause. The `published-freshness.yml` failure rate differs between 8 and 6
runs; the records do not show why.

### tuna-desktop schedule gate, before/after (tuna-desktop#2105)

Change under test:
[tuna-os/tuna-desktop#2238](https://github.com/tuna-os/tuna-desktop/pull/2238)
added the schedule gate for
[tuna-desktop#2105](https://github.com/tuna-os/tuna-desktop/issues/2105).
It merged at 2026-12-22T16:21Z.

Source: the public Actions history of `ci.yml` in tuna-os/tuna-desktop,
filtered to `event:schedule`, read 2026-12-30 (figures from
[ci#240](https://github.com/tuna-os/ci/issues/240), not re-measured
here; the merge time above and the push runs under Limits come from the
review of [ci#243](https://github.com/tuna-os/ci/pull/243), which checked
the public Actions API). Durations are run wall-clock time, not runner
minutes.

| | Before (nightlies 12-16 to 12-22) | After (nightlies 12-23 to 12-29) |
|---|---|---|
| Scheduled runs | 7 | 7 |
| Success | 0 | 0 |
| Failure | 5 | 7 |
| Cancelled | 2 | 0 |
| Skipped by the gate | 0 (no gate) | 0 |
| Median duration | 1h 41m | 1h 41m |
| Total duration | about 22.5 h | about 11.2 h |

Durations in date order:

- Before: 7h00m57s (cancelled), 1h41m28s, 2h58m39s, 7h54m22s,
  1h08m40s, 1h40m44s, 7m38s (cancelled).
- After: 57m22s, 1h41m01s, 1h39m54s, 1h44m42s, 1h41m00s, 1h54m16s,
  1h35m21s.

Limits:

- The gate saved nothing in this window: it skipped no nightly. A
  successful push, schedule or dispatch run whose `parity-ledger` passed
  counts as a full run and allows a skip. No nightly passed. Green push
  runs that finished before the 12-27 and 12-28 nightlies (52101725939
  and 52292589462) were light runs (`parity-ledger` skipped), which do
  not count.
- The lower total duration must not be credited to the gate, since it
  skipped no run.
- The 2026-12-30 nightly had not appeared when the numbers were read, so
  it is not included.

## Wall-clock sharding candidates (issue #25)

Scan, measure-first gate and per-repo amendment blocks:
[sharding-candidates.md](https://github.com/tuna-os/ci/blob/main/docs/sharding-candidates.md). Figures are quoted
from #25 (2026-12-18), not re-measured. Fill after each lane changes:

| Lane | Wall before | Wall after | Runner-min before | Runner-min after | Date |
|---|---|---|---|---|---|
| tuna-desktop marlin-vm / desktop-proofs / check | | | | | |
| spindle quality gate / complement-suite | | | | | |
| gtk-office-suite Real documents / Render lab | | | | | |
| tuna-mail Build-Android | | | | | |
| escape-hatch e2e nightly | | | | | |

## Slot budget (issue #26)

Principle, GUI-lane exception, funding sources and the slot-budget
table: [slot-budget.md](https://github.com/tuna-os/ci/blob/main/docs/slot-budget.md).
The table is filled from the `slot-budget` workflow's artifact
(`workflow_dispatch` or the weekly run).
The current measurement is the
[Nine-repository result 2026-12-23](https://github.com/tuna-os/ci/blob/main/docs/slot-budget.md#nine-repository-result-2026-12-23-run-51322207125).

## Wait-polling and evidence-payload baseline (issue #32)

Source: tuna-os/ci#32 (issue text; figures **unverified**, not
re-measured here).

- tuna-desktop ci `Wait for check`: 4.98 job-min/run polling the API
  every 30s.
- escape-hatch nightly wait artifacts: 3.42 job-min/run at ~100
  runs/day.
- tuna-desktop evidence uploads: ~1.4GB; from karnataka at 0.5MB/s
  they hit 30+ min timeouts.
- `compression-level` set on 2 of 454 `upload-artifact` uses.

Rule and per-repo issue bodies: [wait-polling.md](https://github.com/tuna-os/ci/blob/main/docs/wait-polling.md).
Re-measure with `scripts/wait-audit.py`. 7-day before/after figures for
`tuna-os/tuna-desktop#2103` (evidence uploads / `compression-level: 0`)
and `tuna-os/tuna-desktop#2102` (wait-polling; whole-pipeline figures)
are recorded below, as are those for `tuna-os/escape-hatch#361`
([escape-hatch `needs:`, before/after](#escape-hatch-artifact-polling-replaced-with-needs-beforeafter-tuna-osescape-hatch361-ci231)).

### tuna-desktop evidence uploads, before/after (tuna-os/tuna-desktop#2103, ci#218)

Source: `ci-evidence-measure.yml` run
[`52529004180`](https://github.com/tuna-os/tuna-desktop/actions/runs/52529004180)
on `tuna-os/tuna-desktop` (figures as posted on `tuna-os/tuna-desktop#2103`;
not independently re-fetched here). Split: `2026-12-22T05:22:51Z`
(before: `2026-12-15T05:22:51Z`..`2026-12-22T05:22:51Z`; after:
`2026-12-22T05:22:51Z`..`2026-12-29T05:22:51Z`). Sample: 200 sampled of
1,259 runs before; 200 sampled of 4,563 runs after; failure and cancel
counts cover every run.

#### Overall (before -> after)

| Metric | Before | After | Delta |
|---|---:|---:|---:|
| Job-minutes per day | 31,318.6 est. | 52,391.9 est. | +67.3% |
| Job-minutes per run (mean) | 174.1 | 80.4 | -53.8% |
| Jobs per run (mean) | 16.9 | 11.8 | -29.9% |
| Peak concurrent job slots | >= 38 | >= 40 | — |
| Job queue wait p50 / p90 (min) | 0.1 / 24.4 | 0.1 / 11.2 | — |
| Wall critical path median / p90 (min) | 38.0 / 108.2 | 15.6 / 54.6 | -58.8% |
| Failure rate (decided runs) | 48.4% (480/992) | 22.0% (805/3660) | -26.4 points |
| Cancelled runs | 264/1259 | 903/4563 | — |
| Upload wall time per run median / p90 (s) | 57.0 / 173.0 (185 uploading) | 6.0 / 101.0 (177 uploading) | -89.5% |
| Upload wall time per run, hosted median / p90 (s) | 57.0 / 161.0 (185 uploading) | 6.0 / 101.0 (177 uploading) | -89.5% |
| Upload wall time per run, self-hosted median / p90 (s) | 249.0 / 249.0 (1 uploading) | n/a (0 uploading) | — |

#### `pull_request` (before -> after; 114/711 before, 89/2298 after)

| Metric | Before | After | Delta |
|---|---:|---:|---:|
| Job-minutes per day | 24,008.1 est. | 22,838.1 est. | -4.9% |
| Job-minutes per run (mean) | 236.4 | 69.6 | -70.6% |
| Jobs per run (mean) | 23.4 | 13.6 | -41.9% |
| Wall critical path median / p90 (min) | 52.5 / 108.2 | 16.9 / 53.5 | -67.8% |
| Failure rate (decided runs) | 62.3% (343/551) | 23.0% (461/2004) | -39.2 points |
| Upload wall time per run median / p90 (s) | 107.0 / 141.0 (107 uploading) | 7.0 / 64.0 (89 uploading) | -93.5% |

Note: other CI changes in `tuna-os/tuna-desktop` (including `#2236`,
`#2311`, and `#2509`) landed in the same window, so these deltas are not
attributable to `compression-level: 0` alone. See
[run 52529004180](https://github.com/tuna-os/tuna-desktop/actions/runs/52529004180)
for the full report.

### tuna-desktop wait-polling, before/after (tuna-os/tuna-desktop#2102, ci#226)

Source: [`docs/ci-runners.md`](https://github.com/tuna-os/tuna-desktop/blob/main/docs/ci-runners.md)
in `tuna-os/tuna-desktop` (added by `tuna-os/tuna-desktop#3676`), from
`ci-evidence-measure` run
[`52529931811`](https://github.com/tuna-os/tuna-desktop/actions/runs/52529931811)
(figures as given in tuna-os/ci#226; not independently re-fetched here).
Split: `2026-12-22T08:25:36Z` (the `tuna-os/tuna-desktop#2239` merge),
7 days on each side. Sample: 200 sampled of 1,343 runs before; 200
sampled of 4,510 after. `est.` marks an estimate and `≥` a lower bound.

| Measure (before → after) | Overall | `pull_request` |
|---|---:|---:|
| Job-minutes per day | 33,320.6 est. → 40,173.9 est. (+20.6%) | 25,477.6 est. → 21,257.8 est. (-16.6%) |
| Job-minutes per run (mean) | 173.7 → 62.4 (-64.1%) | 233.7 → 65.8 (-71.9%) |
| Jobs per run (mean) | 17.5 → 11.2 | 24.1 → 13.6 |
| Peak concurrent job slots | ≥ 38 → ≥ 24 | ≥ 38 → ≥ 24 |
| Wall critical path, median / p90 (min) | 38.6 / 101.2 → 14.8 / 54.0 | 48.9 / 102.7 → 15.6 / 54.2 |
| Failure rate (of decided runs) | 48.6% → 21.4% | 64.5% → 21.7% |

Note: the windows also span other CI changes, so none of these
differences can be attributed to `tuna-os/tuna-desktop#2239` alone.
These are whole-pipeline figures; they do not isolate the `Wait for
check` job-minutes in the unverified 4.98 job-min/run baseline above.

### escape-hatch artifact polling replaced with `needs:`, before/after (tuna-os/escape-hatch#361, ci#231)

Change: `tuna-os/escape-hatch@22531473` (merged `2026-12-22T04:04:26Z`),
in `windows-e2e-hosted.yml`.

Measured by the `needs measure` workflow, run
[`52699960542`](https://github.com/tuna-os/ci/actions/runs/52699960542)
([`scripts/needs-measure.py`](https://github.com/tuna-os/ci/blob/main/scripts/needs-measure.py)), for
[tuna-os/escape-hatch#361](https://github.com/tuna-os/escape-hatch/issues/361).
Its output is **not marked partial** (`read_errors` is empty).

- Before: `2026-12-15T04:04Z..2026-12-22T04:04Z`
- After: `2026-12-22T04:04Z..2026-12-29T04:04Z`

Completed runs only. Failure rate is failed over decided (failed or
succeeded) runs. A dash means no value: no runs in that window, or, for
`windows-release`, no jobs that ran. `catalog-intake-candidate`, also a
caller, has no row in either window.

| Workflow | Window | Runs | Job-min/day | Jobs/run | Peak concurrent jobs | Wall critical path p50 / p90 (min) | Failed / decided (rate) |
|---|---|---:|---:|---:|---:|---:|---:|
| catalog-intake | before | 12 | 69.6 | 5.1 | 4 | 73.8 / 118.8 | 5 / 12 (41.7%) |
| catalog-intake | after | 7 | 40.5 | 6.7 | 4 | 3.7 / 89.5 | 1 / 7 (14.3%) |
| windows-e2e-gui | before | 6 | 54.9 | 4.0 | 4 | 24.5 / 32.8 | 6 / 6 (100%) |
| windows-e2e-gui | after | 1 | 8.3 | 9.0 | 4 | 27.7 / 27.7 | 1 / 1 (100%) |
| windows-e2e-kvm | before | — | — | — | — | — | — |
| windows-e2e-kvm | after | 21 | 201.9 | 4.0 | 4 | 98.1 / 136.5 | 10 / 13 (76.9%) |
| windows-e2e-matrix | before | 32 | 588.5 | 5.9 | 15 | 47.1 / 107.4 | 5 / 23 (21.7%) |
| windows-e2e-matrix | after | 340 | 5192.5 | 7.7 | 27 | 49.8 / 79.2 | 63 / 232 (27.2%) |
| windows-e2e-msix | before | 3 | 15.7 | 2.0 | 2 | 29.1 / 29.4 | 3 / 3 (100%) |
| windows-e2e-msix | after | 17 | 186.6 | 4.0 | 2 | 75.7 / 96.7 | 11 / 17 (64.7%) |
| windows-e2e-nightly | before | 88 | 699.2 | 2.0 | 6 | 52.5 / 87.7 | 50 / 78 (64.1%) |
| windows-e2e-nightly | after | 38 | 369.0 | 4.0 | 3 | 67.1 / 113.4 | 15 / 38 (39.5%) |
| windows-e2e-own-kernel | before | — | — | — | — | — | — |
| windows-e2e-own-kernel | after | 22 | 155.4 | 4.0 | 2 | 59.5 / 76.8 | 12 / 18 (66.7%) |
| windows-e2e-stage1 | before | — | — | — | — | — | — |
| windows-e2e-stage1 | after | 2 | 16.2 | 4.0 | 2 | 53.0 / 56.7 | 0 / 2 (0%) |
| windows-release | before | 7 | 0.0 | — | 0 | — | 0 / 0 (—) |
| windows-release | after | 1 | 0.0 | — | 0 | — | 0 / 0 (—) |
| **All callers** | before | 148 | 1428.0 | 3.2 | 15 | 48.2 / 89.4 | 69 / 122 (56.6%) |
| **All callers** | after | 449 | 6170.4 | 6.9 | 30 | 53.3 / 89.6 | 113 / 328 (34.4%) |

Reading: across all callers, job-min/day, jobs/run and peak concurrent
jobs are higher after the merge, the failure rate is lower, and the
median wall critical path is 5.1 min longer with p90 about the same.
Run volume and the set of callers differ a lot between the windows
(`windows-e2e-matrix` has 32 runs before and 340 after), so job-min/day
is not a like-for-like saving or cost of `needs:`. These figures do not
isolate the effect of this change.

Other escape-hatch CI changes landed in the same period, among them job
timeout caps (`6f8588ec`) and schedule staggering (`eaaaaaef`), so
differences between the windows cannot all be attributed to this change.

#### Scheduled matrix run of 2026-12-29 (outside the after window)

`windows-e2e-matrix.yml` run
[`52590817180`](https://github.com/tuna-os/escape-hatch/actions/runs/52590817180)
(created `18:55:47Z`; cron `21 11 * * 2`).

| Job-minutes | Jobs | Peak concurrent jobs | Wall critical path (min) | Run conclusion |
|---:|---:|---:|---:|---|
| 156.9 | 9 | 4 | 105.8 | success (1 of 1 decided) |

One job, `replace-windows-fedora-gnome-win11pro-btrfs / e2e`, failed in
its `Run the E2E` step although the run concluded `success`, so the
run-level failure rate does not count it (read from the public Actions
API on 2026-12-30).

#### Artifact handoff between the `needs:` jobs

The script searched every job of the after-window runs and of the
2026-12-29 matrix run, all attempts, for a failed step whose name matches
a handoff step: `Download wootc.exe`, `Download the native…`,
`Download the MSIX…`, `Hand the MSIX…`, `Check the native package…`,
`Refuse a native run…`,
`Stage the native setup and preview installers` or
`Run actions/upload-artifact` / `download-artifact`. It found one:

| Run | Job | Failed step | A native producer job failed in the same attempt |
|---|---|---|---|
| [`51640330985`](https://github.com/tuna-os/escape-hatch/actions/runs/51640330985) | `el10-gnome-win11pro / e2e` | `Refuse a native run without its package` | yes |

Run `51640330985` was not an artifact handoff failure. Read from the
public Actions jobs API on 2026-12-30:

- It belongs to `windows-e2e-matrix.yml`, was created
  `2026-12-24T18:05:29Z` and concluded `cancelled`.
- In attempt 1, `el10-gnome-win11pro / native-engine` failed at
  `Build and sign the boot artifacts, then delete the signing seed`.
- `el10-gnome-win11pro / e2e` then failed at
  `Refuse a native run without its package`.

The refusal followed a producer build failure, so there is nothing to
file in tuna-os/escape-hatch for this run. This rests on job and step
results, not on the log text.

That entry is the only one in `handoff_failures` of run
[`52699960542`](https://github.com/tuna-os/ci/actions/runs/52699960542),
so no after-window run failed at
`Stage the native setup and preview installers`, and neither did the
2026-12-29 matrix run. There is nothing to file in
tuna-os/escape-hatch for that step.

## bihar ARC Android experiment (issue #12)

Protocol, switch, collection commands, rollback and stop conditions:
[bihar-android-experiment.md](https://github.com/tuna-os/ci/blob/main/docs/bihar-android-experiment.md). No runs
measured yet; the hosted baseline is not in this repo, so it is blank.

| Arm | n | Median wall | Median queue | Failure rate | Upload share | Date |
|---|---|---|---|---|---|---|
| hosted | | | | | | |
| bihar | | | | | | |

## Image installer AWS cap (#173)

Approved change: raise the AWS `max-parallel` of the tunaOS Image
installer from 8 to 24. Baseline dated 2026-12-25; its figures are copied from
[#173](https://github.com/tuna-os/ci/issues/173) as filed and were not
re-measured.

The nightly is 76 e2e cells at 8 vCPU each. Before cell durations are from
the 22 completed cells of tunaOS run 51796566060.

After figures are from the scheduled run
[52116840296](https://github.com/tuna-os/tunaOS/actions/runs/52116840296)
(2026-12-27), the first scheduled run after the change merged. They were read
from the public GitHub API on 2026-12-31. Cell durations cover all 76 e2e
cells, successful and failed (max 49.4 min).

| Metric | Before (cap 8) | After (cap 24) |
|---|---|---|
| Installer spot vCPUs at cap, of 512 | 64 | 192 (observed peak: 24 concurrent e2e cells on `kvm-amd64`) |
| Cell duration median / mean / p90 (min) | 28.9 / 29.3 / 36.5 | 28.0 / 29.3 / 37.7 |
| Nightly wall | Dec 23 about 6.5 h; Dec 24 about 9.1 h (cancelled run, one 547-min straggler) | about 2.1 h (run created 13:38:29Z, last update 15:44:59Z) |
| `MaxSpotInstanceCountExceeded` alerts | 5, 08:03-08:25 CST (all pools share the quota, so not attributable to the installer alone) | not measured (none posted on #173) |
| RunsOn daily total cost, $40/day budget | Dec 22 $40.18; Dec 23 $69.57; Dec 24 $56.07 (installer nightly: an estimated $7-8 of a daily total) | not measured (none posted on #173) |

Notes:

1. The like-for-like cap-8 run is
   [51796566060](https://github.com/tuna-os/tunaOS/actions/runs/51796566060)
   (2026-12-25, completed, 76 e2e cells, peak 8). Its wall was about 5.2 h
   (14:02:50Z to 19:16:07Z). Over all 76 cells its median / mean / p90 was
   27.8 / 28.0 / 36.5 min. The Before column's cell figures cover only the 22
   cells that had completed when #173 was filed, and its wall figures are from
   Dec 23 and 24. The Before column is kept as filed.
2. So wall time fell from about 5.2 h to about 2.1 h. This is one run on each
   side. It is above the 1.6 h ideal and within the projected 1.6-2.5 h.
3. e2e failures were 17 of 76 before and 19 of 76 after. The failure causes
   were not analysed, so the difference is not attributed to the cap.
4. The after run finished before commit `be0980b` (2026-12-27T16:56:59Z, all
   RunsOn pools spot-only), so that change does not affect this run. Later
   nightlies have a different quota mix.
5. The scheduled runs of 2026-12-28, 29 and 30 (52342125193, 52549846872,
   52770736968) failed at `Resolve cells` and ran no e2e cells, so they give
   no measurement. tuna-os/tunaOS#6533 tracked that failure and is closed.

[tuna-os/tunaOS#6245](https://github.com/tuna-os/tunaOS/pull/6245) merged on
2026-12-26 and the cap stays at 24. There is no evidence to justify falling
back to 16. Alerts and cost were not measured.

## Follow-ups

- 2026-12-18: [ci-wins-2026-12-18.md](https://github.com/tuna-os/ci/blob/main/docs/ci-wins-2026-12-18.md):
  before/after for tuna-desktop#2052 and #2063, tunaos-packages#1317,
  bst-ci#180 and installer#480/#484. Re-measure 2027-01-01.
- 2026-12-18: [main-cancel-superseded.md](https://github.com/tuna-os/ci/blob/main/docs/main-cancel-superseded.md):
  rule and four per-repo issue bodies for cancelling superseded main
  runs (#28). No numbers measured yet; 7-day before/after pending.
- 2026-12-18: [rerun-policy.md](https://github.com/tuna-os/ci/blob/main/docs/rerun-policy.md): rerun rule, flake
  quarantine list and three per-repo issue bodies (#33).
- 2026-12-18: [cache-key-fixes.md](https://github.com/tuna-os/ci/blob/main/docs/cache-key-fixes.md): per-repo
  cache-key fix issue bodies and the tuna-mail ORAS pilot body (#23).
  Re-run `scripts/cache-audit.py` 7 days after each fix and compare
  with the 2026-12-18 baseline below.
- 2026-12-19: the per-repo cache-key issues are filed. After-numbers
  go in "actions/cache after key fixes" below, filled in 7 days after
  each fix by running `scripts/cache-audit.py --repo tuna-os/<repo>`.
- 2026-12-19: [wait-polling.md](https://github.com/tuna-os/ci/blob/main/docs/wait-polling.md): wait-polling rule,
  evidence-payload rule and three per-repo issue bodies (#32). 7-day
  before/after for `tuna-os/tuna-desktop#2103` recorded in
  [tuna-desktop evidence uploads, before/after](#tuna-desktop-evidence-uploads-beforeafter-tuna-ostuna-desktop2103-ci218)
  (#218, 2026-12-29) and for `tuna-os/tuna-desktop#2102` in
  [tuna-desktop wait-polling, before/after](#tuna-desktop-wait-polling-beforeafter-tuna-ostuna-desktop2102-ci226)
  (#226), and for `tuna-os/escape-hatch#361` in
  [escape-hatch `needs:`, before/after](#escape-hatch-artifact-polling-replaced-with-needs-beforeafter-tuna-osescape-hatch361-ci231)
  (#231).
- 2026-12-19: [overnight throughput collapse evidence](https://github.com/tuna-os/ci/blob/main/docs/enterprise-perks-for-ci.md#overnight-throughput-collapse-2026-12-1819-evidence-for-ticket-5167528)
  for Support ticket #5167528 (#11).
- 2026-12-25: [Image installer AWS cap](#image-installer-aws-cap-173)
  8 -> 24 (#173). Nightly wall time measured (about 5.2 h to 2.1 h, one run
  on each side); alerts and cost were not measured.
- 2026-12-29: [Installer E2E and Flatpak PRs after #627/#641](#installer-e2e-and-flatpak-prs-after-627641-issue-209)
  (#209). Stratified 7-day public-API measurement and full un-sampled
  `ci-measure.yml` multi-workflow run
  ([52451383970](https://github.com/tuna-os/ci/actions/runs/52451383970),
  `2026-12-23..2026-12-29 UTC`, `runs_filtered` not collected) recorded.
- 2026-12-29: [tuna-desktop rust-cache shared keys](#tuna-desktop-rust-cache-shared-keys-beforeafter-2026-12-29-issue-216)
  (#216, refs #23). Interim post-merge 7-day `scripts/cache-audit.py` audit
  and before/after build-failure check for [tuna-desktop#2252](https://github.com/tuna-os/tuna-desktop/pull/2252)
  recorded in [`data/summaries/tuna-desktop-cache-audit-2026-12-29.json`](https://github.com/tuna-os/ci/blob/main/data/summaries/tuna-desktop-cache-audit-2026-12-29.json);
  open follow-ups for `#216`: raw/authenticated logs for the 22 unexplained
  `measured-coverage.yml` step-13 failures, and triage of the 3 `ci-tool-v1-*`
  duplicate groups against the full cache keys.
- 2026-12-29: [tunaos-packages scheduled workflows](#tunaos-packages-scheduled-workflows-beforeafter-tunaos-packages1359-merged-via-1414)
  (#220). Both windows recorded. Repo-wide `2321.8 -> 901.8` job-min/day,
  counting both attempts of the re-run `52091321529` (not attributable to
  `#1414`). `upstream-drift.yml` and `converge.yml` are disabled.
- 2026-12-29: [tuna-os/installer scheduled workflows](#tuna-osinstaller-scheduled-workflows-beforeafter-installer607)
  (installer#607, #225). 7-day before/after for `nightly.yml`,
  `walkthrough.yml` and `published-freshness.yml` recorded in
  [`data/summaries/installer-607-2026-12-29.json`](https://github.com/tuna-os/ci/blob/main/data/summaries/installer-607-2026-12-29.json);
  `promote.yml` is not measured. Most reported `walkthrough.yml`
  job-minutes are from cancelled jobs that got no runner.

## Phase-0 instrumentation spec

Goal: per-job truth for ≥7 days before phase-1 changes, then
continuously.

1. **Per-job timing collector.** Poll or webhook
   `workflow_job` events org-wide; record repo, workflow, job,
   labels, event type (push/PR/merge_group/schedule/dispatch),
   fork vs internal, queued_at, started_at, completed_at,
   conclusion, runner name/group. Store raw append-only JSONL/SQLite
   on the collector host (or as workflow artifacts) — raw data is
   **not** committed to this repo (`.gitignore` excludes `*.jsonl`
   and `data/raw/`). Commit only aggregated summaries under
   `data/summaries/`, so the repo carries the evidence without
   unbounded raw-data churn.
2. **Derived metrics.** Queue wait (started−queued) median/p90 per
   workflow and label; runner-minutes per workflow/repo/day;
   active-job concurrency time series vs the current hosted cap (180 since the 2026-12-17 Enterprise upgrade; 60 at baseline) (job-level,
   not run-level); saturation/throttling characterization — when
   active jobs pin at 60 while queue grows, whether waits exceed
   what saturation alone predicts (fair-use hypothesis), what
   preceded it (burst size, repo mix, time of day), and whether
   hosted queue wait improves as trusted work moves self-hosted.
3. **Free data first.** Org Insights → Actions Performance Metrics
   CSV export (queue/run time per workflow, ≤100 days) as a
   cross-check before building anything.
4. **Serialization audit.** Inventory concurrency groups,
   merge-queue settings, matrix max-parallel, and required checks
   per top repo — distinguish our own serialization from GitHub
   throttling with data, not vibes.
5. **Reporting.** Weekly summary issue/comment here: queue wait
   p50/p90, runner-minutes by workflow, effective concurrency,
   top movers. Phase gates compare against this baseline.

## Success criteria for the program

- Trusted-work queue wait p90 in minutes, not hours.
- Heavy-job wall time (tuna-desktop ci, image builds) down
  measurably vs baseline.
- Hosted queue (fork PRs) no worse, ideally better, after trusted
  load moves off it.
- No security-line violations; no crowding out James's work,
  Hives, or Konflux on karnataka (resource quotas enforced).

## actions/cache baseline, 2026-12-18

Source: [#23](https://github.com/tuna-os/ci/issues/23) API audit of
`actions/caches` (10 GB/repo cap, #10). Re-measure with
`scripts/cache-audit.py`; strategy in `docs/cache-strategy.md`.

| Repo | Cache size | Main cause |
|---|---|---|
| tuna-mail | 11.7 GB | ~8 near-identical 1.2 GB gradle/setup-java caches (run/key suffix only) |
| tuna-desktop | 11.4 GB | Swatinem rust-cache per job, 0.7–2 GB each |
| escape-hatch | 10.7 GB | 7 copies of ~950 MB nuget-Windows cache, same key hash, different refs |
| spindle | 10.7 GB | rust-cache per job; buildkit-blob caches |
| tunaOS | 10.7 GB / 235 caches | ~125 MB node cache repeated per ref |
| tunaos-packages | 10.6 GB / 365 caches | tideforge-src 150–290 MB per hash |
| gtk-office-suite | 9.8 GB | rust-cache per job; buildkit-blob caches |

Follow-up (after key fixes / ORAS pilot): record the same table plus
restore wall time, hit rate and job-minutes here.

## actions/cache after key fixes

Filled in 7 days after each fix with
`scripts/cache-audit.py --repo tuna-os/<repo>`; compare with
"actions/cache baseline, 2026-12-18" above (#23).

| Repo | Baseline | After | Date | Fix PR |
|---|---|---|---|---|
| tuna-mail | 11.7 GB | 9 GB / 9 caches (see below) | 2026-12-27 | [tuna-mail#103](https://github.com/tuna-os/tuna-mail/pull/103) |
| tuna-desktop | 11.4 GB (13 caches) | 9.6 GB / 27 caches (0 `v0-rust-*` dupes; 3 `ci-tool-v1-*` dupe groups saving 10.4 MB; no 2026-12-18 group list saved) | 2026-12-29 | [tuna-desktop#2252](https://github.com/tuna-os/tuna-desktop/pull/2252) |
| escape-hatch | see baseline | pending | pending | pending |
| spindle | see baseline | pending | pending | pending |
| tunaOS | see baseline | pending | pending | pending |
| tunaos-packages | see baseline | pending | pending | pending |
| gtk-office-suite | see baseline | pending | pending | pending |

### tuna-mail Gradle cache, before/after (issue #182)

Fix: the content-only Gradle cache key prescribed in
[tuna-mail#110](https://github.com/tuna-os/tuna-mail/issues/110) (ci#23)
landed in [tuna-mail#103](https://github.com/tuna-os/tuna-mail/pull/103)
(2026-12-18). It drops `run_id` from the key and saves only on `main`
and only on a miss. [tuna-mail#104](https://github.com/tuna-os/tuna-mail/pull/104)
added cache stats to the job summary.

Source: read-only cache report on tuna-mail `main`, workflow
`cache-report.yml`, Actions run
[52047899181](https://github.com/tuna-os/tuna-mail/actions/runs/52047899181)
(2026-12-27). Figures are quoted from that report and were not
re-collected here.

| Metric | Before (2026-12-18) | After (2026-12-27) |
|---|---|---|
| Total cache size | 11.7 GB | 9 GB in 9 caches |
| Old run-id-keyed caches | ~8 near-identical ~1.2 GB gradle/setup-java caches | 0 |
| `gradle-v1-Linux-` prefix | not split out | 4 caches, ~9 GB |
| `v0-rust-quality-markdown` prefix | not split out | 5 caches, 0.04 GB |
| Restore on recent `Build - Android` runs on `main` | not measured | 6 of 6 restored; 1 failure among the listed runs |

Notes:

- The 4 `gradle-v1-Linux-` caches are one per distinct dependency
  hash, after several dependency changes on `main`. This is the
  intended key behaviour, not duplication.
- Total size is under the 10 GB/repo cap. The Gradle caches are almost
  all of it (about 2.2 GB each on average, derived from ~9 GB / 4), so
  further dependency changes on `main` add roughly that much each
  until old hashes age out.
- Not measured: restore wall time and job-minutes saved. The
  failure among the listed runs is not attributed to the cache.
- Not done: re-running
  `scripts/cache-audit.py --repo tuna-os/tuna-mail` to confirm that no
  duplicate groups remain. It needs a GitHub token for the Actions
  API, which this run does not have. The report above already shows
  0 old run-id keys.

### tuna-desktop rust-cache shared keys, before/after (2026-12-29, issue #216)

Fix: [tuna-desktop#2252](https://github.com/tuna-os/tuna-desktop/pull/2252)
(refs [tuna-desktop#2099](https://github.com/tuna-os/tuna-desktop/issues/2099),
ci#23; merged `2026-12-22T07:13:51Z`, `4782d665b`) switched jobs sharing
the workspace debug `target/` to `shared-key: rust-stable-<distro>`, gave
divergent-target jobs explicit `shared-key`s, and kept `save-if` main-only
or `"false"` across `.github/workflows/{ci,fuzz,measured-coverage,stress,visual-capture}.yml`.
7-day cutoff: `2026-12-29T12:00:00Z`.

Source: `python3 scripts/cache-audit.py --repo tuna-os/tuna-desktop` run
live at `2026-12-29T13:39:14Z` (with REST fallback in `scripts/cache-audit.py`),
`GET /repos/tuna-os/tuna-desktop/actions/workflows/{workflow}/runs?created={window}&per_page={1|100}[&status={success|failure|cancelled}]`
for `before` (`2026-12-15T07:13:51Z..2026-12-22T07:13:50Z`) and `after`
(`2026-12-22T07:13:51Z..2026-12-29T13:36:00Z`), plus GitHub Actions
workflow search (`query=branch:main created:...`) for uncapped `main`-only
`ci.yml` counts and run/job step status HTML for the failed `stress.yml`
and `measured-coverage.yml` runs. Saved output and raw counts:
[`data/summaries/tuna-desktop-cache-audit-2026-12-29.json`](https://github.com/tuna-os/ci/blob/main/data/summaries/tuna-desktop-cache-audit-2026-12-29.json).

| Metric | Before (2026-12-18) | After (2026-12-29T13:39Z) |
|---|---|---|
| Total cache size | 11.4 GB (over 10 GB cap) | **9.6 GB** (`9,611,771,246 B`, under 10 GB cap) |
| Cache count / refs | 13 caches | 27 caches, 100% on `refs/heads/main` (0 PR-ref caches) |
| `v0-rust-*` (`Swatinem/rust-cache`) | per-job keys, 0.7–2 GB each | 7 distinct `shared-key` entries (`9.30 GB`), **0 duplicate groups** |
| Remaining duplicate groups (`cache-audit.py`) | no 2026-12-18 group list saved (only total size and count recorded) | 3 `ci-tool-v1-*` groups (`10.4 MB` total saving: `cargo-audit-0.22.2` x2 `7.8 MB`, `cargo-llvm-cov-0.9.1` x2 `1.7 MB`, `gtk4-layer-shell` x13 `1.0 MB`) |

Cache notes:

- **27 caches vs 13 is expected:** `#2252` deliberately split `Swatinem/rust-cache`
  into 7 separate `shared-key` entries (by toolchain, distro, and target) rather
  than one cache. With total usage below the 10 GB cap (`9.6 GB`), all 7
  `v0-rust-*` entries (`9.30 GB`) plus 18 small `ci-tool-v1-*` entries (`33.3 MB`)
  and 2 other small caches (`280.7 MB`) stay resident without cap eviction.
- **No saved 2026-12-18 group list & `ci-tool-v1-*` groups:** the 2026-12-18
  baseline (`eb7220a`, `#10`) recorded only `11.4 GB` and `13` caches with no
  saved `cache-audit.py` output or group list, so it cannot verify whether the 3
  `ci-tool-v1-*` duplicate groups existed then or accumulated later. In
  `tuna-desktop`'s `.github/actions/ci-tool/action.yml` (present since `2026-12-14`,
  `02a3be08`), keys embed a 64-hex `$identity` hash of `dpkg-query -W` plus
  runner/toolchain state across distinct job environments (`ubuntu-24.04` /
  `26.04` and per-job `apt` package sets), which `scripts/cache-audit.py` strips
  as volatile (`10.4 MB` total saving across 18 small entries). All `v0-rust-*`
  caches targeted by `#2252` have **0 duplicate groups**.

**Build failures before vs after `#2252` (the 5 modified workflows):**

| Workflow | Before (`12-15T07:13Z..12-22T07:13Z`) | After (`12-22T07:13Z..12-29T13:36Z`) |
|---|---|---|
| `ci.yml` (all branches) | 1,309 runs: 522 ok, **497 fail** (38.0% all / 48.8% ok+fail), 287 cancel | `total_count` caps at 2,500 (`success >= 2,500`, **796 fail**, 909 cancel -> upper bound `<= 18.9%` all / `<= 24.2%` ok+fail); uncapped `12-26..29`: 1,146 runs (649 ok, **205 fail** = 17.9% all / 24.0% ok+fail, 287 cancel) |
| `ci.yml` (`branch:main` only) | 172 runs: 55 ok, **36 fail** (20.9% all / 39.6% ok+fail), 81 cancel | 1,006 runs: 263 ok, **169 fail** (16.8% all / 39.1% ok+fail), 572 cancel |
| `measured-coverage.yml` (all `main`) | 82 runs: 70 ok, **2 fail** (2.4% / 2.8%), 10 cancel | 520 runs: 356 ok, **39 fail** (7.5% / 9.9%), 125 cancel (17 consecutive runs `51975134102..52059228139` on `12-26T16:26Z..12-27T04:52Z` failed from `#3415` parallel GTK init; excluding that cluster: `22/503` = 4.4% / 5.8%) |
| `stress.yml` | 7 runs: 6 ok, **1 fail** (`50609194545`) | 10 runs: 7 ok, **3 fail** (`51775355803`, `52096786910`, `52295428886`) |
| `fuzz.yml` | 7 runs: 7 ok, **0 fail** | 7 runs: 7 ok, **0 fail** |
| `visual-capture.yml` | 0 runs | 0 runs |

Failure findings:

- **`stress.yml` (`1/7` -> `3/10`; 0 cache-related failures):** in all 3 after-window
  failures, step 5 (`Swatinem/rust-cache@v2.9.3`) and step 14 (`cargo build -p tuna-compositor -p tuna-wallpaper-svg -p tuna-shell-gtk -p tuna-x11-frames`)
  succeeded, and only `hotplug` step 15 (`scripts/tuna-hotplug-stress`) failed.
  `51775355803` (`82c2b1c2`) ran before PR `#3116` (`4b158543`) suppressed the
  first-login welcome dialog blocking `H-HARNESS` input (run `51782438316`
  passed); `52096786910` (`7545d836`) and `52295428886` (`c966be17`) ran after
  PR `#3410` (`15fc021d`) added `H-SCROLL-TOPLEVEL-DRAG` launching
  `target/debug/examples/protocol-probe` and before PR `#3631` (`aec2b9d2`) built
  `--example protocol-probe` in `stress.yml` (run `52513232968` passed).
- **`measured-coverage.yml` (`2/82` -> `39/520`; 0 cache-step failures, 17/39 proven test-suite regression, 22/39 unconfirmed step-13 failures):**
  in all 39 after-window failures, step 5 (`Swatinem/rust-cache@v2.9.3`)
  succeeded and step 13 (`Execute instrumented workspace tests`, running
  `cargo llvm-cov --workspace`) failed; raw step logs require authentication
  (`HTTP 403`/`404`). Of the 39 failures, 17 consecutive non-cancelled `main`
  runs (`51975134102..52059228139`, `2026-12-26T16:26Z..12-27T04:52Z`, inside the
  19-of-21 cluster `51931335738..52059228139`) started immediately after PR
  `#3415` (`35c2ae5b`) added `crates/assist-app/tests/window.rs` calling
  `libadwaita::init()` from parallel test threads under `TUNA_REQUIRE_DISPLAY=1`
  and ended when PR `#3475` (`128d252e`, citing `fbda2c63a2ec` /
  `measured-test-coverage` GTK-init panics) serialized those tests onto one thread
  (run `52068816995` passed). The remaining 22 intermittent failures (`4.4%` all
  / `5.8%` ok+fail) also passed `rust-cache` restore and failed inside step 13,
  where individual test vs compiler causes cannot be separated without raw logs.
- **`ci.yml`:** across all branches, the after-window rate (`<= 18.9%` all /
  `<= 24.2%` ok+fail vs `38.0%` / `48.8%` before) is only an upper bound because
  `total_count` caps at `2,500` and the window mixes in many `hive-lite/*`
  PR-branch runs and `909` cancellations. Controlling for `branch:main`
  (uncapped in both windows), the completed-run failure rate (`ok+fail`) was
  essentially unchanged (`36/91 = 39.6%` before vs `169/432 = 39.1%` after),
  while cancellations on `main` rose (`81/172` -> `572/1,006`).
- **After-window context only** (no before window and spans all `tuna-desktop`
  workflows, not only the 5 edited by `#2252`):
  [`ci-measure-data:summaries/2026-12-29.json`](https://github.com/tuna-os/ci/blob/ci-measure-data/summaries/2026-12-29.json)
  (`2026-12-23..29 UTC`, 9,553 sampled runs / 2,994 fanned-out jobs) records `73`
  failed jobs (`1,210` success, `1,691` skipped, `20` cancelled).
- **Open follow-ups (`#216` interim record):** (a) obtain raw logs or
  authenticated step output for the 22 unexplained `measured-coverage.yml`
  step-13 failures (`22/503` = `4.4%` all / `5.8%` ok+fail excluding the
  17-run `#3415`/`#3475` cluster), and (b) triage the 3 `ci-tool-v1-*`
  duplicate groups (`10.4 MB` total saving), for example by checking whether
  the full cache keys differ only by the 64-hex `$identity` hash.

## Actions cache audit, 2026-12-18 (issue #10)

Source: sizes and cache counts from the 2026-12-18 Actions API audit
quoted in [#10](https://github.com/tuna-os/ci/issues/10) (maintainer
comment, 2026-12-18); duplication findings in
[#23](https://github.com/tuna-os/ci/issues/23) and
[#24](https://github.com/tuna-os/ci/issues/24). Read-only: no cap or
billing setting was changed. Re-measure with `scripts/cache-audit.py`.

Cost formula: extra GB x $0.07/GB-month (100 GB = $6.30/mo). The
included cap is 10 GB/repo; cost applies only to GB above it, only if
the cap is raised.

| Repo | Current cache GB | Cache count | Hit rate | Proposed cap | Cost/mo | Expected wall-time saving |
|---|---|---|---|---|---|---|
| tuna-desktop | 11.4 | 13 | not measured | no raise until key fixes are measured | $0 now; +100 GB would be $6.30 | not measured |
| tunaos-packages | 10.6 | 365 | not measured | no raise until key fixes are measured | $0 now; +100 GB would be $6.30 | not measured |
| gtk-office-suite | 9.8 | 296 | not measured | no raise until key fixes are measured | $0 now; +100 GB would be $6.30 | not measured |
| spindle | 10.7 | 214 | not measured | no raise until key fixes are measured | $0 now; +100 GB would be $6.30 | not measured |
| escape-hatch | 10.7 | 20 | not measured | no raise until key fixes are measured | $0 now; +100 GB would be $6.30 | not measured |

Notes:

- Hit rate is "not measured": the Actions API exposes size and
  last-accessed time, not hits. It needs restore-step logs from each
  repo's workflow runs, to be collected after key fixes.
- Thrash signals: few-cache repos (tuna-desktop, escape-hatch) hold a
  handful of huge caches that evict each other; many-cache repos
  (tunaos-packages, gtk-office-suite, spindle) thrash on count.
- Raising caps is a billing action that needs James's approval, and
  the maintainer has said to wait until key fixes (#23) are measured.
  Raise only where thrashing persists afterwards.

## ci#13 bihar local cache phase 1 (pending)

Manifests: `runners/bihar/cache/`. Protocol: its README. Not yet applied.

| Lane | Metric | Baseline (before) | After (n>=8) |
|---|---|---|---|
| tunaOS yellowfin kde | job wall | hosted 48m05s (2026-12-17); first bihar run [50360650503](https://github.com/tuna-os/tunaOS/actions/runs/50360650503) failed on cache push (403), no verdict | |
| tuna-mail | cache hit rate / job wall | | |
| spindle | cache hit rate / job wall | | |
| all | warm pull time share (&lt;10% target) | | |
| all | 4-way concurrent-writer validation | | |

## ci#14 bihar zot mirror + staging (pending)

Manifests: `runners/bihar/cache/` (`zot.yaml`, `warm.yaml`, `sync.yaml`).
Apply and protocol: [runners/bihar/cache/README.md](https://github.com/tuna-os/ci/blob/main/runners/bihar/cache/README.md#zot-mirror--staging-ci14).
Not yet applied; no numbers recorded.

| Metric | Baseline (before) | After | Source |
|---|---|---|---|
| Repeated base pull served locally | not yet applied | not yet applied | zot-mirror access log |
| Bytes/job (network rx/tx), n>=8 per lane | not yet applied | not yet applied | pod/node network counters |
| Push step wall: staging vs direct GHCR, n>=8 | not yet applied | not yet applied | build job logs |
| Async sync duration and bytes (changed layers only) | n/a | not yet applied | staging-sync job logs |
| Layer size zstd vs gzip | not yet applied | not yet applied | `skopeo inspect --raw` |
| Link-failed jobs per month (target 0) | not yet applied | not yet applied | run logs |

## Larger-runner trial (#9)

Protocol, budget cap and decision rule:
[larger-runner-trial.md](https://github.com/tuna-os/ci/blob/main/docs/larger-runner-trial.md). Fill this table
with `scripts/runner-trial-compare.py`.

**Status: pending: needs the admin runner config** (8-core larger
runner + $300 pool check in org settings/billing).

| arm | runs | jobs | median wall | median queue-to-assign | disk headroom (`df -h`) | job-minutes | est. pool cost |
|---|---|---|---|---|---|---|---|
| standard (4c/16GB/14GB) | | | | | | | $0 (free) |
| tuna-8core (8c/32GB/300GB, $0.022/min) | | | | | | | |
| tuna-8core-arm64 ($0.014/min, only if image builds arm64) | | | | | | | |

## Konflux admission-cap baseline (2026-12-19, issue #67)

Decision: [decisions/0003-konflux-admission-cap.md](https://github.com/tuna-os/ci/blob/main/docs/decisions/0003-konflux-admission-cap.md).
Source: #67 body and maintainer comments (2026-12-20). The rows up to
00:39Z were taken before the cap applied to pac-tuna-os. cluster#15 (the
switch-on label) merged 2026-12-20T01:08:26Z; the exact go-live time and
whether the label stayed on are not in the report. The follow-up is the
cluster-side 2026-12-30 row and the two PaC check-run rows at the end (their
after window starts 2026-12-21T00:00Z).

| point | finished | succeeded share | timeout share | median / p90 duration | concurrent running |
|---|---|---|---|---|---|
| baseline 2026-12-19 15:31 EST (UTC day) | 117 | 58/117 = 50% | 26/117 = 22% | not recorded | 39 (cap target ~16) |
| 2026-12-19 23:39Z, last hour | 66 | not recorded | 10/66 = 15.2% | not recorded (pod queue p50/p90 7.0/30.9 min) | 57 |
| 2026-12-20 00:09Z, last hour | 68 | not recorded | 9/68 = 13.2% | not recorded (pod queue p50/p90 1.1/41.0 min) | 30 |
| 2026-12-20 00:39Z, cap not on pac-tuna-os, lighter load | 60 | not recorded | 1/60 = 1.7% | not recorded (pod queue p50/p90 1.4/7.9 min) | 17 |
| cluster-side, 24 h to 2026-12-30T15:37:06Z, completed PaC runs in pac-tuna-os ([cluster-observer](https://github.com/tuna-os/cluster/blob/d29193af05bb528744991409b5d4998e019e288c/reports/latest.md)) | 325 | 319/325 = 98.2% (6 failed, 0 cancelled) | 0/325 = 0% | not recorded (admission wait p50/p90/max 0.0/0.0/1.2 min) | not recorded |
| before (date split, not a pre-cap baseline: its last ~23 h are after the cluster#15 merge), 2026-12-18 to 2026-12-21T00:00Z, PaC check runs (generated 2026-12-28T18:12:41Z, [run 52355437366](https://github.com/tuna-os/ci/actions/runs/52355437366)) | 9 | 5/9 = 55.6% | 0/9 = 0% | 3.98 min (239.0 s) / 13.52 min (811.2 s) | proxy: peak 2, time-weighted mean 0.013 |
| after window, 2026-12-21T00:00Z to 2026-12-27, PaC check runs (generated 2026-12-28T18:12:41Z, [run 52355437366](https://github.com/tuna-os/ci/actions/runs/52355437366)) | 176 | 175/176 = 99.4% | 0/176 = 0% | 0.35 min (21.0 s) / 2.42 min (145.0 s) | proxy: peak 5, time-weighted mean 0.014 |

The two rows above are the `before` and `after` aggregate windows of
[`.github/workflows/konflux-measure.yml`](https://github.com/tuna-os/ci/blob/main/.github/workflows/konflux-measure.yml)
(dispatch only; it runs
[`scripts/pac-checks-measure.py`](https://github.com/tuna-os/ci/blob/main/scripts/pac-checks-measure.py)), [run 52355437366](https://github.com/tuna-os/ci/actions/runs/52355437366),
with `--split 2026-12-21T00:00:00Z`, `since` 2026-12-18, `until` 2026-12-27.
The after window was measured on 2026-12-28. The figures of both rows are
saved in
[`data/summaries/pac-checks-measure-2026-12-28.json`](https://github.com/tuna-os/ci/blob/main/data/summaries/pac-checks-measure-2026-12-28.json)
(transcribed from the artifact, which GitHub keeps 90 days). "Concurrent running" in these
rows is a proxy from check-run start/end overlap (peak and time-weighted
mean), not the cluster's running count.

For fuller, per-repo numbers, dispatch the workflow again with the `repos`
input, one or two repos per run, for before 2026-12-18..2026-12-20 and after
2026-12-21..2026-12-27 (or the whole period with `--split
2026-12-21T00:00:00Z`).

**Result (2026-12-30).** The &lt;5% timeout target is **met in the cluster-side
samples**: 0/325 = 0% in the latest 24 h sample, and 0% in each daily report
from 2026-12-25 to 2026-12-30, against 22% on 2026-12-19 and 13-15% in the
2026-12-19/20 last-hour rows.

The 2026-12-30 figures come from tuna-os/cluster's cluster-observer at commit
`d29193a`
([latest.json](https://github.com/tuna-os/cluster/blob/d29193af05bb528744991409b5d4998e019e288c/reports/latest.json),
[latest.md](https://github.com/tuna-os/cluster/blob/d29193af05bb528744991409b5d4998e019e288c/reports/latest.md),
method in
[observer.py](https://github.com/tuna-os/cluster/blob/d29193af05bb528744991409b5d4998e019e288c/infrastructure/cluster-observer/src/observer.py))
and are saved in
[`data/summaries/konflux-cluster-observer-2026-12-30.json`](https://github.com/tuna-os/ci/blob/main/data/summaries/konflux-cluster-observer-2026-12-30.json).

| repo | runs | ok | failed | timeout | cancelled |
|---|---|---|---|---|---|
| cluster | 38 | 38 | 0 | 0 | 0 |
| gtk-office-suite | 115 | 111 | 4 | 0 | 0 |
| installer | 57 | 57 | 0 | 0 | 0 |
| tunaOS | 95 | 93 | 2 | 0 | 0 |
| tunaos-packages | 20 | 20 | 0 | 0 | 0 |
| total | 325 | 319 | 6 | 0 | 0 |

In the same sample, TaskRun queue time (creation to first step, n=402) was
p50 0.1, p90 0.1, max 1.4 min, and nothing was pending at sample time.

Daily reports, each a separate 24 h snapshot taken at a different time of day.
The windows can overlap, so do not add them up. The timeout share is 0% for
every repo in every one. The reports print it rounded to a whole percent, so
0% in the 12-25 to 12-29 rows means under 0.5%, not proven zero.

| snapshot | total runs | timeout share |
|---|---|---|
| [2026-12-25 23:37Z](https://github.com/tuna-os/cluster/blob/d29193af05bb528744991409b5d4998e019e288c/reports/daily/2026-12-25.md) | 426 | 0% |
| [2026-12-26 19:07Z](https://github.com/tuna-os/cluster/blob/d29193af05bb528744991409b5d4998e019e288c/reports/daily/2026-12-26.md) | 433 | 0% |
| [2026-12-27 19:07Z](https://github.com/tuna-os/cluster/blob/d29193af05bb528744991409b5d4998e019e288c/reports/daily/2026-12-27.md) | 150 | 0% |
| [2026-12-28 19:07Z](https://github.com/tuna-os/cluster/blob/d29193af05bb528744991409b5d4998e019e288c/reports/daily/2026-12-28.md) | 76 | 0% |
| [2026-12-29 23:37Z](https://github.com/tuna-os/cluster/blob/d29193af05bb528744991409b5d4998e019e288c/reports/daily/2026-12-29.md) | 267 | 0% |
| [2026-12-30 15:37Z](https://github.com/tuna-os/cluster/blob/d29193af05bb528744991409b5d4998e019e288c/reports/daily/2026-12-30.md) | 325 | 0% |

Limits of the cluster-side samples:

- The drop cannot be attributed to the cap alone: load, placement and quotas
  also changed. For example, tunaOS's `.tekton` image builds were removed
  (tuna-os/tunaos#5924).
- A run counts as a timeout only when its reason is `PipelineRunTimeout`,
  `TaskRunTimeout` or `Timeout`.
- Repos with no runs in a window are absent.
- Percentages are of non-cancelled runs.

**PaC check-run follow-up (2026-12-28).** The after window's timeout share is
0/176 = 0% and its succeeded share is 175/176 = 99.4% (1 cancelled). The
before window has 9 finished runs, 5/9 = 55.6% succeeded and 0/9 = 0%
timeouts. On its own this source does **not show the target is met**: it
reports 0% timeouts in both windows, and it did not reproduce the 13-22%
timeout share the cluster-side rows show for 2026-12-19/20. A 0% from a
detector that finds 0% on both sides says nothing about whether the cap cut
timeouts. The check-run rows are not comparable to the cluster-side rows.
Limits:

- **Partial.** The report has `partial: true` and `partial_reason` "per-repo
  API share" (900 API calls, all 8 repos read).
  `capped_repos`: gtk-office-suite, hive-lite, installer, tuna-desktop,
  tunaOS, tunaos-packages. PRs not scanned (API share): cluster 102,
  gtk-office-suite 282, hive-lite 245, installer 98, spindle 89,
  tuna-desktop 1255, tunaOS 417, tunaos-packages 208.
- **PR-run counts are lower bounds.** Unscanned PRs, and PR commits pushed
  before the window, are missing.
- **Source.** The figures come from PaC check runs on GitHub, not from the
  cluster's PipelineRun count, so they do not line up with the cluster-side
  rows above. The before window has only 9 finished runs.
- **The before window is not a pre-cap baseline.** The 2026-12-21T00:00Z
  split is a date convention. cluster#15 merged 2026-12-20T01:08:26Z, so
  about the last 23 hours of the before window fall after that merge, and
  its runs may include capped ones.
- **Timeout detection.** A check counts as a timeout only when its
  conclusion is `timed_out` or a `failure` whose title or summary uses PaC's
  PipelineRun timeout wording. It found none in either window, so it may
  miss the timeouts seen on the cluster.
- **Not in report:** cluster-level concurrent running after the switch-on,
  and the time cluster#15 went live (it merged 2026-12-20T01:08:26Z, before
  the after window). Whether the cap stayed on for the whole after window
  is unverified.

Method and limits:

- **What is read.** For each repo the script lists the default-branch
  commits in the window, every PR updated on or after the window start
  with all of that PR's commits, and the current head of each PR updated
  in the window. A commit is read when its committer date is in the
  window. It keeps only check runs named `Pipelines as Code CI / ...` or
  owned by the PaC app, reruns included.
- **Lower bound for PR runs.** A PR commit pushed before the window and
  re-run inside it is not seen. Treat PR-run counts as a lower bound.
- **Cap order.** A repo reads at most 400 SHAs by default
  (`--max-commits-per-repo`, dispatch input `max_commits_per_repo`). The
  SHA list is built round-robin from three sources in this order: PR heads
  updated in the window, PR commits, default-branch commits. It is
  deduplicated and then cut, so a cap drops the tail of each source in
  turn and PR runs are not the first to go.
- **Scope.** It counts only PaC runs that report to GitHub. Hand-made
  PipelineRuns (installer e2e/flatpak and other `kubectl` runs) are
  excluded.
- **Timeout.** A finished check is a timeout when its conclusion is
  `timed_out`, or when its conclusion is `failure` and its output title or
  summary uses PaC's own PipelineRun wording: `PipelineRunTimeout`,
  `PipelineRun ... timed out`, `PipelineRun ... exceeded ... timeout`, or
  `PipelineRun ... failed to finish within`. The bare word "timeout" does
  not count, because PaC summaries embed failed-task log excerpts (a build
  failing with `network connection timeout` is a failure, not a timeout).
  A `success` or `cancelled` check never counts, whatever its text says.
- **Durations and concurrency.** Durations are `completed_at -
  started_at`. The concurrency figure (peak and time-weighted mean) is a
  proxy from check-run start/end overlap, not the cluster's running
  count. A check with no `completed_at` is counted only in the window that
  contains its `started_at`, running to that window's end; a later window
  ignores it, so an orphaned or hung check from the before window cannot
  inflate the after window. Each window reports these as
  `unfinished_in_progress` (JSON, and the repo lines in the Markdown).
- **Rate limit and API share.** The default `github.token` allows 1,000
  requests/hour ([enterprise-perks-for-ci.md](https://github.com/tuna-os/ci/blob/main/docs/enterprise-perks-for-ci.md)
  gives 15,000 on Enterprise Cloud), so `--max-api-calls` defaults to 900
  (dispatch input `max_api_calls`). A repo costs 1 metadata call, the
  commit and PR list pages, one call per scanned PR and up to 400
  check-run calls, so eight repos can need over 3,000. The budget is
  therefore shared out: before each repo, its share is the calls left
  divided by the repos left, so unused calls roll over and every repo is
  attempted. A repo that reaches its share is marked `share_exhausted`.
  PR scanning stops at half of the share (PRs updated in the window first;
  the count left is `prs_skipped`) so the rest goes to check runs. PR
  listing stops at a quarter of the share. If a cap is hit while commits
  or PRs are being listed, the pages read so far are kept and the SHAs
  known are still read with the budget left (a global cap or rate limit
  still stops later calls, so the repo may end with few or no check
  runs; it is then flagged in `budget_exhausted`). A `gh` error whose stderr says "rate limit" (any case)
  stops the whole run as an exhausted budget: the repo keeps what it
  collected and later repos are listed as not attempted. When repos are
  missing, the aggregate totals cover only `aggregate_repos` (the repos
  read) out of `repos_requested`, and the Markdown says so. At the default
  share the numbers are partial for busy repos: dispatch one or two repos
  per run with the `repos` input (and the before and after windows as
  separate runs), or raise `max_api_calls` only on the 15,000 tier.
  `time_budget_min` is also a dispatch input.
- **Exit codes.** 0: complete. 2: partial (a repo, PR or commit could not
  be read, or the API-call, time or commit cap was hit); the JSON and
  Markdown are still written, including when no repo could be read
  (`repos_read` is 0). 64: bad arguments, nothing written. The workflow
  goes green with a warning on exit 2 when `repos_read` is above 0 and
  fails on exit 2 with `repos_read` 0 and on 64.
- **Repos the default token can read.** The workflow uses only the
  default `github.token`, which reads public repos of the org. All eight
  default repos (cluster, gtk-office-suite, hive-lite, installer, spindle,
  tuna-desktop, tunaOS, tunaos-packages) answered an unauthenticated
  GitHub API request when this note was written, so they are public and
  readable. A repo that later turns private or is unreadable appears as an
  ERROR line in the report and makes the run partial (exit 2), as for
  [`rerun-audit`](#rerundispatch-retry-baseline-issue-33). Adding a
  cross-repo read token is a separate maintainer change.

## RunsOn trial (2026-12-22)

Wave 1 of [decision 0004](https://github.com/tuna-os/ci/blob/main/docs/decisions/0004-runs-on-rollout.md); why these
chains: [decision 0005](https://github.com/tuna-os/ci/blob/main/docs/decisions/0005-where-jobs-run.md). Rule:
keep a chain on AWS if it builds at least twice the packages in the same
time.

| Chain | Hosted jobs, recent scheduled runs | AWS run | AWS result |
|---|---|---|---|
| `hummingbird-x86_64` | 247 min average, 361 longest, 0 of 24 passed | [50961883760](https://github.com/tuna-os/tunaos-packages/actions/runs/50961883760) | Lost its spot machine after 3 h 24 min. 12 packages in 9 minutes, then stuck. $1.28 |
| `hummingbird-aarch64` | 222 min average, 363 longest, 0 of 24 passed | [50964551098](https://github.com/tuna-os/tunaos-packages/actions/runs/50964551098) | Stopped at 6 hours. 12 packages, then stuck |
| `gnome50-alma10-x86_64` | 176 min average, 360 longest, 2 of 3 passed | [50964694816](https://github.com/tuna-os/tunaos-packages/actions/runs/50964694816) | Lost its spot machine after 5 h 48 min. About 50 packages in the first hour, then stuck |
| `gnome50-el10-x86_64` | 141 min average, 360 longest, 0 of 3 passed | [50964679862](https://github.com/tuna-os/tunaos-packages/actions/runs/50964679862) | Stopped at 6 hours. 47 packages, then stuck |

**No verdict yet.** All four got stuck on `malcontent`, waiting for a server
that stopped sending. The same happened on hosted runners: at least three
scheduled jobs since 2026-12-20 lost about 6 hours each. The fix is
[tunaos-packages#1466](https://github.com/tuna-os/tunaos-packages/pull/1466);
compare one commit on both after it merges. Each run's first stage is shown; the
second stages were cancelled. All build commit `fbb39f3ff`.

The three runner groups side by side:
[decision 0007](https://github.com/tuna-os/ci/blob/main/docs/decisions/0007-runner-groups.md#the-test).

### Factory chain: the same build on AWS and on a hosted runner (2026-12-22)

The hummingbird x86_64 chain in tunaos-packages:
[51063689513](https://github.com/tuna-os/tunaos-packages/actions/runs/51063689513)
on AWS (16 vCPUs, 8 builds at once) and
[51063694837](https://github.com/tuna-os/tunaos-packages/actions/runs/51063694837)
on a hosted runner (2 at once). Times count from the first package.

| | AWS spot | Hosted |
|---|---:|---:|
| Reached layer 04 | 2 h 15 min | 4 h 24 min |
| Furthest layer started | 06, at 4 h 12 min | 04 |
| `python3.15` | 25 min | 76 min |
| Ended | after 4 h 55 min: AWS took the machine back | after 5 h 3 min: its own deadline, 331 packages left |
| Kept | nothing | 279 RPMs |

- **AWS is about twice as fast, not four times.** Later layers hold few packages,
  so 8 build slots do not fill.
- **A chain saves its work only at its end**, so the interruption cost all 5 hours,
  about $2.50 of machine time. RunsOn started the job again from the beginning at
  18:26 UTC.
- **To do:** save finished packages during the build, for example after each
  layer. Until then a long chain on spot can lose everything.

## Auto-tuning: before (2026-12-22)

For [decision 0006](https://github.com/tuna-os/ci/blob/main/docs/decisions/0006-auto-tuning.md). hive-lite's two tuners went
on for the school hive at 06:02 UTC on 2026-12-22. The first change came at
06:04: tuna-desktop from 25 to 20 open PRs at most. Compare the same
figures a day later; reef stays untuned until then.

**Merged PRs per hour, whole organization**, 2026-12-21 05:00 to 2026-12-22
05:00 UTC (24 hours, `pr-per-hour.sh` on karnataka): mean 17.8, of which 14.4
written by bots. The first five hours were quiet (3.8 on average), so compare
by hour of day too.

**Hosted runners at 05:47 UTC:** 171 jobs running of 180, 486 queued.

| Repository | Queued | Running | Jobs read | Wait, median / p90 (min) |
|---|---:|---:|---:|---|
| tuna-desktop | 197 | 80 | 362 | 16.3 / 25.1 |
| tunaos-packages | 98 | 16 | 401 | 28.1 / 124.0 |
| escape-hatch | 93 | 18 | 313 | 13.6 / 31.1 |
| gtk-office-suite | 40 | 19 | 70 | 13.1 / 16.8 |
| tunaOS | 33 | 26 | 79 | 10.5 / 14.1 |
| installer | 20 | 7 | 94 | 13.3 / 15.4 |

Waits are for jobs started in the last four hours, from unfinished runs and
each repository's last 25 finished ones. Jobs still queued are not in them, so
the real waits are longer.

## Where the hosted minutes go (2026-12-22)

A sample of 937 of the 4,081 runs in the 8 hours to 15:32 UTC, scaled up:
52,462 machine-minutes, or 109 of the 180 hosted slots on average. Half of the
11,022 jobs took less than a minute. 8,552 minutes went to jobs that were
cancelled.

At 15:32 UTC, 172 hosted jobs ran and 858 waited (median 10 minutes, longest
97). AWS ran 10 and had 1 waiting. At home 3 pipelines ran and 17 waited.

| Share of minutes | Workflow | Cause | Change |
|---:|---|---|---|
| 26.2% | tuna-desktop `ci`, pull requests | every push ran the whole proof battery, and 40% of the minutes were cancelled by the next push | variable `CI_PROOF_LANES_AT=merge_group`: the battery runs once, in the merge queue |
| 9.4% | tuna-desktop `ci`, dispatched | hive-lite started the same battery on `main` 13 times, once per item that asked | [hive-lite#263](https://github.com/tuna-os/hive-lite/pull/263): one run answers all items for 3 hours |
| 8.9% | tunaOS Build Icefish, pull requests | every edit of `tunaos.toml` built all 8 flavors | [tunaOS#6027](https://github.com/tuna-os/tunaOS/pull/6027): build only the flavors whose Nix derivations differ |
| 2.3% | tunaOS Tuna PR images | `marlin:tuna` pinned a package version that the index no longer had | [tunaOS#6024](https://github.com/tuna-os/tunaOS/pull/6024) |
| under 1% | tunaos-packages source cache seed | one job for each of 98 packages, and no upload ever worked | [tunaos-packages#1478](https://github.com/tuna-os/tunaos-packages/pull/1478): one job, and the upload is fixed |

At home, 17 gtk-office-suite pipelines waited 17 to 20 minutes for tests of 8
to 11 minutes while bihar was at 46% CPU. Its quota went from 3 to 4
([cluster#92](https://github.com/tuna-os/cluster/pull/92)); the IO line of 60%
still holds.

What we learned:

- **Compare what a build consumes, not which files changed.** Three merged
  tunaOS pull requests that touched shared files needed 0, 0 and 1 of the 8
  Icefish flavors. The comparison takes 80 seconds and 4 GB, plus the download
  of the flake inputs. It has to use one process per flavor: all flavors in one
  process ran out of memory at 15 GB.
- **A push run is not a full run.** tuna-desktop runs its full battery on `main`
  once in 3 hours of pushes and 6 jobs otherwise, so a green push run is no
  answer to a question about the battery.
- **Measuring costs API calls.** One pass over all repositories is about 1,000
  calls. All tools of one account share one limit, and it ran out at 16:06 UTC.
  Measure a few times a day, not continuously.

The first real seed run stored 188 of 191 sources in 4 minutes. Two GitLab
hosts (`invent.kde.org`, `gitlab.freedesktop.org`) refused GitHub's runners with
HTTP 403, and one upload failed.

At 16:38 UTC, before the tunaOS changes were merged, 181 hosted jobs ran and 873
waited (median 15 minutes, longest 163). 147 of those were Tuna PR images and 80
were Icefish. AWS ran 2 and had none waiting. At home nothing waited at 16:10.

At 19:14 UTC 180 hosted jobs ran and 719 waited (median 22 minutes, longest
317). The queue is shorter, but its oldest jobs wait longer. All 180 slots are
still full, so waits fall only when there is less work.

| UTC hour | 12 | 13 | 14 | 15 | 16 | 17 | 18 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Pull requests merged | 19 | 25 | 26 | 38 | 55 | 36 | 40 |

Several sessions changed CI in these hours, so this is not the effect of one
change.

- **tuna-desktop:** a pull request's run takes 41 to 68 minutes. The proof
  battery now runs in the merge queue, where it does not block merges. It failed
  there in the first two finished runs. tuna-desktop #2290 fixed most causes, and
  #2303 fixes the last one we know of.
- **Icefish:** the comparison job takes 4 to 5 minutes with its downloads. Two
  pull requests needed none of the 8 flavors.
- **Source seed:** 190 of 191 are stored. `invent.kde.org` refuses GitHub's and
  AWS's machines (HTTP 403) but not ours, so `plasma-setup` is missing.

**Next candidate:** Icefish on pushes to `main`. One run is about 430 minutes in 8
image jobs, which waited 36 to 54 minutes. Decision 0004 allows it on AWS.

The effect on waits is still to be measured over the same 8 hours of a working
day.

## Weekly run

`.github/workflows/ci-measure.yml` runs `scripts/measure.py` weekly
(Mondays 14:17 UTC, or manually with a `days` input) with the default
token and read-only permissions. The weekly summary is that run's
step summary (wait p50/p90 and runner-minutes by repo and workflow, peak
concurrency vs the 180 cap) and its `ci-measure` artifact
(`measure-summary.json`, 90 days). Repos the token cannot read give exit
code 2, reported as a warning, not a failure.

- 2026-12-18 (#53): org Actions cache 258.7GB / 2,418 caches before
  dedupe, then 159.9 -> 155.1 -> 146.6GB / 1,525 caches after dedupe;
  caps and costs in
  [cache-strategy.md](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md#paid-cache-caps-53-2026-12-18).
  Issue: [#53](https://github.com/tuna-os/ci/issues/53).

## Repo tests job (#62)

`.github/workflows/repo-tests.yml` runs `pytest tests` and
`kubeconform -ignore-missing-schemas` (schemas are fetched, so it needs network) over `runners/bihar` manifests
(Helm `values*.yaml` excluded, they have no `kind`). Triggers on paths
(`tests/**`, `scripts/**`, `runners/bihar/**`) only; superseded PR runs
are cancelled.

| point | runner-minutes per run | source |
|---|---|---|
| estimate 2026-12-20 | ~1 (pytest 0.2s locally; pip + `go install` dominate) | local run, 129 passed |
| measured | open: record from first runs via `scripts/measure.py` | |

## RunsOn watchdog (#165)

| point | lost runs blocking their workflow | runner-minutes | source |
|---|---|---|---|
| baseline 2026-12-24 | 1 run, 3 jobs queued 9 h; a dispatched run blocked over 8 h | 0 (no watchdog) | [run 51600864414](https://github.com/tuna-os/tunaOS/actions/runs/51600864414), #165 |
| follow-up | open: record hours blocked once `--apply` is on (it turns on when the App ID variable and key secret exist, #167) | open: hourly hosted job, up to 24 runs a day | |

## small-amd64 memory floor (#245)

The pool is not cleared. Its definition allowed 2-vCPU machines with 0.5 to
2 GB, and c40ae7a (#246) removed them with `ram: [4, 8]`. That this caused the
failures is likely but not proven. In the two exit-137 jobs the failure came
before checkout, so the job's own commands never ran. The cause of the two 3 to
4 second failures is not established. The job log check is still open under
[#245](https://github.com/tuna-os/ci/issues/245): read the logs and instance
types there, including for any new exit 137 on `small-amd64` (the instance type
is in `Set up job`).

Read on 2026-12-31 from unauthenticated public sources:
`GET /repos/tuna-os/tunaOS/actions/runs/<run>/jobs` and
`GET /repos/tuna-os/tunaOS/check-runs/<job>/annotations`. All four are
`Resolve cells` jobs with label `runner=small-amd64`.

| run | job | started (UTC) | EC2 instance id (from the runner name) | what the API shows |
|---|---|---|---|---|
| [52342125193](https://github.com/tuna-os/tunaOS/actions/runs/52342125193) | 161887885398 | 2026-12-28T16:57:47Z | i-0829e100e6722d5bc | failed after 3 s; `Set up job` succeeded, later steps have no conclusion; no annotation |
| [52549846872](https://github.com/tuna-os/tunaOS/actions/runs/52549846872) | 162589021219 | 2026-12-29T15:14:23Z | i-064a80fbd2d72f794 | failed after 4 s; `Set up job` and `Set up runner` succeeded, later steps have no conclusion; no annotation |
| [52770736968](https://github.com/tuna-os/tunaOS/actions/runs/52770736968) | 163334552334 | 2026-12-30T14:32:19Z | i-09966fb8424b5f4d5 | `Set up runner` failed, checkout skipped; annotation `Process completed with exit code 137.` (twice) |
| [52868262467](https://github.com/tuna-os/tunaOS/actions/runs/52868262467) | 163666888051 | 2026-12-31T00:11:53Z | i-071bdeaffcb5054ed | `Set up runner` failed, checkout skipped; annotation `Process completed with exit code 137.` |

tunaOS's
[`.github/runs-on.yml` on `main`](https://raw.githubusercontent.com/tuna-os/tunaOS/main/.github/runs-on.yml)
defines only `build-amd64`, `build-arm64` and `gpu`. It does not override
`small-amd64`, so the pool in this repo is the one in effect.

Not obtained: the job logs (the logs endpoint returns 403 without a login), so
the instance types and RAM of these four jobs are unknown, and there is no
direct evidence of a memory kill. Checking the logs is still open under
[#245](https://github.com/tuna-os/ci/issues/245) and needs a logged-in account.
If a failed job had 4 GB or more, #246 does not fix it.

| point | `Resolve cells` on `small-amd64` | cost | source |
|---|---|---|---|
| baseline 2026-12-31 | 2 jobs ended with exit 137; 2 more scheduled runs failed in the same job after 3 to 4 s; jobs API and check-run annotations examined, job logs not obtained (check open under #245) | pool rate in `aws-spend-guard.py`: $0.10/h | [#245](https://github.com/tuna-os/ci/issues/245), the four runs above |
| follow-up | not yet measured: tunaOS was moving this job to a GitHub-hosted runner, so no post-change result is recorded | not yet measured | |

## Installer E2E and Flatpak PRs after #627/#641 (issue #209)

Follow-up for tuna-os/installer#619 (from [#6](https://github.com/tuna-os/ci/issues/6) and [#27](https://github.com/tuna-os/ci/issues/27)), measured 2026-12-29.

Existing reports checked on `main` (`a5f807a`): no measurement workflow or published report for `installer` covering the window after `2026-12-21T22:50Z` existed. `ci-measure.yml` defaults to `tunaOS,tuna-desktop,tunaos-packages,tuna-mail,escape-hatch,spindle,gtk-office-suite,ci` (excluding `installer`), and `docs/measurement.md` and `data/summaries/` held no post-cutover `installer` `e2e.yml` or `flatpak.yml` series.

Changes measured on `tuna-os/installer` `dev`:

- `2026-12-21T22:01Z` (`b76209ade`, `tuna-os/installer#627`): added `E2E gate` in `.github/workflows/e2e.yml` and set `install` `max-parallel: 6`.
- `2026-12-21T22:50Z` (`f0918a797`, `tuna-os/installer#641`): added `Flatpak gate` in `.github/workflows/flatpak.yml` (skipping the three GNOME Flatpak builds and `Packaged GNOME host branding` on `pull_request` when all changed files match `^(docs/|frontends/|\.tekton/|[^/]+\.md$)`) and set `e2e.yml` `fail-fast` to `pull_request` only.

**Method and scope.** Full un-sampled multi-workflow `installer` numbers (`repos=installer`, `days=7`, `max_runs_per_day=0`) were subsequently collected by `ci-measure.yml` run [`52451383970`](https://github.com/tuna-os/ci/actions/runs/52451383970) (`2026-12-23..2026-12-29 UTC`, `partial: false`; recorded [below](#full-multi-workflow-ci-measure-run-52451383970), noting that `runs_filtered` was not collected because no `workflow_path`/`event` filter was passed and the window starts after the `2026-12-22` surge). For `e2e.yml` and `flatpak.yml` `pull_request` wall time, jobs/run, and `2026-12-21`–`2026-12-22` coverage, on `2026-12-29T03:25-03:32Z` we collected 100% of listed workflow runs for `e2e.yml` and `flatpak.yml` across `2026-12-21T16:04:06Z..2026-12-28T23:40:16Z` (200 runs each via pages 1–2 of the public GitHub Actions API) plus job-level records (`/actions/runs/{id}/jobs`) for 61 runs: an 18-run sample of non-cancelled `pull_request` runs for each workflow after cutover, 15 additional targeted `flatpak.yml` PR runs (33 distinct post-`#641` PR runs total), 4 `dev` `push` runs of `flatpak.yml`, and 3 + 3 pre-cutover `2026-12-21` PR runs. Reproducible collector/verifier script (documented REST APIs + git clone): [`scripts/installer-627-641-measure.py`](https://github.com/tuna-os/ci/blob/main/scripts/installer-627-641-measure.py); saved summary and per-field provenance: [`data/summaries/installer-627-641-2026-12-29.json`](https://github.com/tuna-os/ci/blob/main/data/summaries/installer-627-641-2026-12-29.json).

### Before / after (`pull_request` runs)

The `#619` baseline ([fanout-audit.md](https://github.com/tuna-os/ci/blob/main/docs/fanout-audit.md#L71), 2026-12-20) is a **combined E2E + Flatpak** PR total (`12–16` jobs/run, `32–44` job-min/run, `7–9` min max job, `144–149` min wall). Because `e2e.yml` and `flatpak.yml` run concurrently per PR, jobs/run and job-min/run sum across the two workflows while PR wall is bounded by the slower workflow:

| Period / workflow | Jobs/run | Job-min/run | Max job exec (min) | Wall, created to last job end (min) | Wall, first start to end (min) | Initial wait, created to first start (min) | Per-job wait, `started - created` (min) |
|---|---|---|---|---|---|---|---|
| `#619` baseline combined E2E + Flatpak ([fanout-audit.md](https://github.com/tuna-os/ci/blob/main/docs/fanout-audit.md#L71)) | 12–16 | 32–44 | 7–9 | 144–149 | not separate | not given ("mostly queue wait") | not given |
| Pre-cutover `2026-12-21` `e2e.yml` (16:04–22:00Z, 3 sampled / 42 listed) | 12 | 24.0–27.5 (p50 26.8) | 3.8–5.9 (p50 5.8) | 7.0–9.5 (p50 8.8) | 6.9–9.4 (p50 8.8) | 0.0–0.1 (p50 0.1) | p50 0.0 / p90 0.1 / max 0.1 |
| Pre-cutover `2026-12-21` `flatpak.yml` (16:04–22:49Z, 3 sampled / 48 listed) | 4 | 7.3–9.0 (p50 7.9) | 2.4–2.8 (p50 2.8) | 2.9–3.8 (p50 3.1) | 2.8–3.7 (p50 3.1) | 0.0–0.1 (p50 0.1) | p50 0.0 / p90 0.1 / max 0.1 |
| **Pre-cutover `2026-12-21` combined E2E + Flatpak (per PR)** | **16** (12 + 4) | **34.7** p50 sum (range of sums 31.3–36.5) | 3.8–5.9 | 7.0–9.5 (concurrent) | — | 0.0–0.1 | — |
| After `#627` `e2e.yml` (`>= 2026-12-21T22:01Z`, 18 sampled / 97 listed) | p50 13 (range 7–13; 17/18 ran 13) | p50 28.8, mean 28.7, p90 32.9 (11.0–38.9) | p50 5.7, max 12.9 | sample: p50 31.3, p90 85.2, max 114.8; all 92 non-cancelled `updated-created`: p50 32.3, p90 87.5, max 179.3 (88 `attempt=1`: p50 30.1, p90 81.0, max 116.1) | p50 24.9, p90 55.4, max 88.1 | p50 6.8, p90 26.1, max 29.8 | p50 8.5, p90 25.5, max 47.8 (228 jobs) |
| After `#641` `flatpak.yml` (`>= 2026-12-21T22:50Z`, 18 sampled / 91 listed) | p50 5 (1–5; 3/18 ran 1, 15/18 ran 5) | all 18: p50 8.7, mean 7.4 (0.1–10.2); skipped (3): 0.1–0.2; built (15): p50 8.9 (7.2–10.2) | p50 2.8, max 3.6 | sample: p50 18.2, p90 75.7, max 93.3; all 88 `updated-created`: p50 18.2, p90 66.3, max 111.3 | p50 8.9, p90 47.0, max 62.6 | p50 7.5, p90 29.8, max 42.0 | p50 4.0, p90 20.9, max 42.0 (78 jobs; `ubuntu-24.04`: 6.8 / 26.9 / 42.0; `ubuntu-24.04-arm`: 0.5 / 2.5 / 3.7) |
| **After `#627`/`#641` combined E2E + Flatpak (per PR)** | **18** (13 + 5) when building; **14** (13 + 1) when Flatpak skips | **37.5** p50 sum across all sampled (`28.8 + 8.7`; mean sum **36.1**); **37.7** when building (`28.8 + 8.9`); **28.9–29.0** when Flatpak skips | p50 5.7, max 12.9 | bounded by `e2e.yml`: p50 **31.3** (sample) / **32.3** (all 92 non-cancelled) | — | p50 6.8 (`e2e`) / 7.5 (`flatpak`) | — |

**Conclusion.** Comparing combined per-PR totals against the `#619` combined baseline and `2026-12-21` pre-cutover runs:

- **Job-minutes did not decrease overall:** combined per-PR job-minutes (`37.5` p50 sum / `36.1` mean sum; `37.7` when Flatpak builds) remain inside the `#619` baseline (`32–44`) and slightly above the `2026-12-21` pre-cutover sum (`34.7` p50, `31.3–36.5` range). Only PRs whose `Flatpak gate` skips the four build/branding jobs save `~8.7` job-min (`~28.9–29.0` combined).
- **Jobs/run increased by 1 gate job per workflow:** `12 -> 13` in `e2e.yml` and `4 -> 5` in building `flatpak.yml` runs (`16 -> 18` combined when building; `14` when Flatpak skips).
- **Wall time and queue wait are the real before/after difference, and load differs across windows:** `e2e.yml` PR wall fell from `144–149` min (`#619`) to `31.3` min p50 (`32.3` min across all 92 non-cancelled runs), while the quiet 6-hour `2026-12-21` pre-cutover window had almost zero queue wait (`0.0–0.1` min initial wait, `8.8` min `e2e.yml` wall) and the `2026-12-22` surge (55 PR runs/day) saw `57.6` min `e2e.yml` p50 wall.

### `flatpak.yml` gate verification (33 PRs + 4 `dev` pushes)

Every run in `after_641_gating_check_33_prs` now records `pr`, `head_sha`, `merge_base`, `changed_files` (`git diff --no-renames --name-only <merge_base> <head_sha>`), `first_non_skipped`, `job_names`, and `skipped_job_names` in [`data/summaries/installer-627-641-2026-12-29.json`](https://github.com/tuna-os/ci/blob/main/data/summaries/installer-627-641-2026-12-29.json):

- **Skipped GNOME builds (`1/5` ran: `Flatpak gate` only, `0.1-0.3` job-min):** verified in 9 of 33 sampled post-`#641` `pull_request` runs. All 9 touched **zero** paths outside `^(docs/|frontends/|\.tekton/|[^/]+\.md$)` (0 mixed PRs skipped):
  - `50931958142` (PR #643): `frontends/kde/AGENTS.md`, `frontends/kde/README.md`, `frontends/kde/tests/walk.cpp`.
  - `50943056909` (PR #646): `frontends/kde/modules/handoff/contents/ui/main.qml`, `frontends/kde/src/installercontroller.cpp`.
  - `51027328342` (PR #659): `README.md`.
  - `51052630204` (PR #666): `frontends/pantheon/AGENTS.md`, `frontends/xfce/AGENTS.md`, `frontends/xfce/README.md`, `frontends/xfce/docs/HIG-AUDIT.md`.
  - `51053678162` (PR #659): `README.md`.
  - `51194369213` (PR #677): `frontends/cosmic/DESIGN.md`, `frontends/cosmic/patches/iced_winit/README.md`, `frontends/cosmic/patches/iced_winit/src/a11y.rs`, `frontends/cosmic/patches/iced_winit/src/lib.rs`, `frontends/cosmic/patches/iced_winit/src/platform_specific/mod.rs`, `frontends/cosmic/src/a11y.rs`.
  - `51260093264` (PR #681): `frontends/cosmic/DESIGN.md`, `frontends/cosmic/src/a11y.rs`, `frontends/cosmic/src/fishermand.rs`, `frontends/cosmic/src/ui.rs`.
  - `52395928940` (PR #703): `frontends/cosmic/web/cargo-patch.toml`.
  - `52410209877` (PR #705): `frontends/cosmic/patches/iced_winit/Cargo.toml`.
- **Built all 5 jobs (`5/5` ran: `Flatpak gate`, `Build (production)`, `Build (production, aarch64)`, `Build (devel)`, `Packaged GNOME host branding`; `7.2-10.2` job-min):** observed in 24 of 33 sampled post-`#641` PR runs:
  - **23 of 24 built legitimately** (each touched at least one path outside the skip regex, even when titled `test(cosmic):`, `fix(cosmic):`, `ci(tekton):`, `docs:`, or `feat(kde):`):

| Run | PR | First non-skipped path (`git diff --no-renames`) |
|---|---|---|
| `50962626623` | #650 | `.github/workflows/screenshots-cosmic.yml` |
| `50992349960` | #655 | `.github/workflows/screenshots-cosmic.yml` |
| `51006974834` | #657 | `.github/workflows/publish-flatpak.yml` |
| `51018034929` | #656 | `.github/workflows/ci-niri.yml` |
| `51028111319` | #660 | `.github/workflows/publish-oci.yml` |
| `51031732338` | #663 | `shared/CHANGELOG.md` |
| `51044554314` | #660 | `.github/workflows/publish-oci.yml` |
| `51048881755` | #664 | `tests/unit/test_cosmic_flatpak_permissions.py` |
| `51083352065` | #657 | `.github/CI_CD_GUIDE.md` |
| `51111851676` | #657 | `.github/CI_CD_GUIDE.md` |
| `51157696008` | #672 | `shared/progress/README.md` |
| `51161384699` | #673 | `renovate.json` |
| `51226020052` | #676 | `.github/workflows/screenshots-cosmic.yml` |
| `51316361909` | #686 | `bootc_installer/main.py` |
| `51323733837` | #686 | `bootc_installer/main.py` |
| `51351911676` | #690 | `shared/CHANGELOG.md` |
| `51620005638` | #693 | `bootc_installer/utils/processor.py` |
| `51833872224` | #695 | `.github/workflows/actions-security.yml` |
| `51934478387` | #697 | `.github/workflows/flatpak-frontends.yml` |
| `51947462977` | #698 | `.github/workflows/actions-security.yml` |
| `52395879435` | #699 | `fisherman` |
| `52401092449` | #702 | `.github/workflows/screenshots-niri-gpu.yml` |
| `52410244331` | #706 | `.github/workflows/actions.lock` |

- **1 gate defect (`50924898360`, PR #642):** PR #642 was opened at `22:40:26Z` (before `#641` merged at `22:50:58Z`), and `50924898360` was created at `23:25:48Z` on `head_sha` `7da1c7284429b7cab8062a58d9845e3410e1d565`. Public GitHub REST API evidence (`GET /repos/tuna-os/installer/pulls/642`) confirms `pull_request.base.sha` stayed at `6ce08f910c806508dafcb8c7fcce79ac9839dadc` (pre-`#641`, so `f0918a797` is not an ancestor of `head_sha`). Job records confirm `Flatpak gate` **ran** (`23:32:13Z`–`23:32:22Z`, `success`) on the synthetic merge commit `refs/pull/642/merge` (merging `f0918a797` + `7da1c728`), and then all four build/branding jobs ran (`5/5`). Yet all 42 changed files in both `6ce08f91..7da1c728` and `f0918a797..merge_tree` (`adffb9e3`) are strictly under `frontends/kde/`. The public compare API (`GET /repos/tuna-os/installer/compare/6ce08f910c806508dafcb8c7fcce79ac9839dadc...f0918a7970245c8bd92b78039223a8c350cf5426`) returns 13 files including `.github/workflows/e2e.yml`, `.github/workflows/flatpak.yml`, `tests/unit/test_flatpak_gate.py`, and `tests/unit/test_tekton_privileged.py` — showing that `Flatpak gate`'s two-dot `git diff --no-renames --name-only "$BASE" "$HEAD"` in `tuna-os/installer` `.github/workflows/flatpak.yml` picked up `#641`'s non-skipped files because `pull_request.base.sha` predated `f0918a797` while `github.sha` (`refs/pull/642/merge`) included it. **Follow-up:** no `tuna-os/installer` issue exists yet (checked 2026-12-29; this environment has no forge credentials to open cross-repo issues directly); tracked via PR `owner_step` (`Agent, in tuna-os/installer`) to update `Flatpak gate` to use `git merge-base` / a three-dot diff against the PR head (or `HEAD^1..HEAD` on the merge commit) instead of two-dot `git diff "$BASE" "$HEAD"`.
- **`dev` pushes:** all 4 sampled `dev` `push` runs (`50957016543`, `51327672562`, `51936007815` — the `dev` push of docs/ci PR #697 — and `52403301832`) built all 5 jobs (`7.6-9.5` job-min, `0` skipped).

### Runner capacity and queue-wait dominance

Wall time on busy days remains dominated by GitHub-hosted `ubuntu-24.04` queue wait despite low job-minutes:

- **`2026-12-22` surge vs quiet days (`2026-12-24..28`):** `2026-12-22` had 55 `e2e.yml` PR runs (51 non-cancelled, `updated-created` p50 `57.6` min, max `179.3` min; across the full window, 4 non-`attempt=1` runs pushed the overall max to `179.3` min while the longest `attempt=1` run was `116.1` min) and 55 `flatpak.yml` PR runs (52 non-cancelled, p50 `39.9` min, max `111.3` min). On `2026-12-24..28` (2–11 PR runs/day), `e2e.yml` PR spans were `8.1-12.3` min (except one `39.6` min run on Dec 28) and skipped `flatpak.yml` PRs finished in `0.2-0.3` min.
- **Three serial queue waits in `e2e.yml`:** all 13 `e2e.yml` jobs require `ubuntu-24.04` (`GitHub Actions`) in three serial stages (`E2E gate` -> 6 frontend jobs -> 6 `install` jobs). On `2026-12-22` (sampled run `51044554093`, all 13 per-job timestamps saved in the summary JSON), `27.6` job-min took `114.8` min wall because `E2E gate` waited `26.7` min (`11:21:25Z`–`11:48:07Z`), frontend jobs waited `43.3–47.8` min (max `47.8` min on `E2E (xfce)`), and `install` jobs waited `31.2–36.4` min (max `36.4` min on `E2E (install gnome)` and `E2E (install pantheon)`). Even skipped `flatpak.yml` PRs on `2026-12-22` waited `10.0` min (`51027328342`) and `45.4` min (`51052630204`) for a `0.2-0.3` min `Flatpak gate` on `ubuntu-24.04`.
- **Pool constraint:** `ubuntu-24.04-arm` (`Build (production, aarch64)` in `flatpak.yml`) saw much less wait (`0.5` min p50 / `2.5` min p90 / `3.7` min max in the 18-run sample) than `ubuntu-24.04` (`6.8` / `26.9` / `42.0` min). Per [STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md), the org's GitHub-hosted pool is capped at 180 concurrent jobs (samples on `2026-12-22` showed ~47 running jobs while 165–270 waited), and `installer` PRs cannot route to the 2-runner self-hosted `tuna-ci-24.04` scale set (trusted-only).

Full un-sampled multi-workflow `installer` numbers across all 30 workflows (`repos=installer`, `days=7`, `max_runs_per_day=0`) are recorded from `.github/workflows/ci-measure.yml` run [`52451383970`](https://github.com/tuna-os/ci/actions/runs/52451383970) below (noting that `runs_filtered` was not collected without `workflow_path`/`event` filters).

### Full multi-workflow `ci-measure` run (`52451383970`)

Source: `ci-measure.yml` run [`52451383970`](https://github.com/tuna-os/ci/actions/runs/52451383970) on `main` (success), artifact [`ci-measure`](https://github.com/tuna-os/ci/actions/runs/52451383970#artifacts) (`measure-summary.json` and `measure-summary.md`, 90-day retention).

- **Run metadata & caveats:** `generated_at` `2026-12-29T09:04:15.345623+00:00`, `window` `2026-12-23..2026-12-29 UTC` (`window_days` `7`), `max_runs_per_day` `0` (no fan-out cap). Completeness: `partial: false`, `partial_reason: null`, `read_errors_count: 0` (`read_errors: []`), `truncated_days: []`. Two scope caveats apply: (1) `2026-12-29` is partial through `09:04:15Z`, and the 7-day window starts after the `2026-12-22` surge covered above; (2) `runs_filtered` is absent because no `workflow_path` or `event` filter was passed, so per-workflow `pull_request`-only wall time, `jobs_per_run`, and `runner_min_per_day` are not emitted here (those stay in the 61-run / 200-run-per-workflow public-API tables above).
- **`installer` totals:** `runs_sampled` `1,610`, `runs_fanned_out` `1,610`, `runs_skipped` `0`, `jobs` `6,475`, `phantom_excluded` `0`. `queue_wait_min` (`started - created`): `p50` `0.0` / `p90` `1.9` / `max` `47.7` min. `exec_min` (`completed - started`): `p50` `0.4` / `p90` `3.2` / `total` `8,955` runner-min (`8,960.2` summing per-workflow/day 1-decimal `runner_minutes`).
- **Concurrency (`installer`-only lower bound, `cap` `180`, `interval_min` `60`):** overall `peak` `106`, `intervals_over_cap` `0`, `peak_queued` `943`; `concurrency_by_event.pull_request`: `peak` `105`, `peak_queued` `812`.
- **`event_wait_min` (`6,475` jobs):** **`pull_request` `3,339` jobs (`p50` `0.0` / `p90` `2.5` min)**, `push` `1,102` (`0.0` / `2.5`), `workflow_dispatch` `1,062` (`0.0` / `1.2`), `workflow_run` `909` (`0.0` / `0.4`), `schedule` `63` (`0.0` / `0.1`).
- **`label_wait_min`:** `ubuntu-24.04` `5,935` jobs (`p50` `0.0` / `p90` `2.0` min), `ubuntu-24.04-arm` `230` (`0.1` / `1.4`), `(none)` `186` (`0.0` / `0.0`), `ubuntu-latest` `85` (`0.1` / `0.5`), `ubuntu-slim` `36` (`0.1` / `1.5`), `tuna-iso-gpu` `3` (`0.1` / `47.7`).
- **`fork_wait_min`:** `internal` `6,475` jobs (`p50` `0.0` / `p90` `1.9` min; `0` fork jobs).
- **`runner_group_wait_min`:** `GitHub Actions` `5,044` jobs (`p50` `0.1` / `p90` `2.6` min), `(none)` `1,428` (`0.0` / `0.0`), `tuna-desktop-karnataka` `3` (`0.1` / `47.7`).
- **`conclusion_counts` (`6,475` jobs):** `success` `4,979`, `skipped` `1,332`, `cancelled` `107`, `failure` `57`.

Across all 30 workflows (`workflow_wait_min` and summed `runner_minutes` over `2026-12-23..2026-12-29 UTC`), **`End to end`** (`1,112` jobs, wait `p50` `0.1` / `p90` `3.2` min, `2,537.0` runner-min) is the largest consumer (`28.3%` of `8,960.2`), while **`Flatpak`** (`432` jobs, wait `p50` `0.1` / `p90` `1.6` min, `656.4` runner-min) ranks fourth behind `Release` and `Flatpak (frontends)`:

| Workflow | Jobs | Wait p50 (min) | Wait p90 (min) | Runner-min (7d sum) |
|---|---:|---:|---:|---:|
| **End to end** | 1112 | 0.1 | 3.2 | 2537.0 |
| Release | 1056 | 0.0 | 1.2 | 1749.0 |
| Flatpak (frontends) | 907 | 0.0 | 0.2 | 1151.0 |
| **Flatpak** | 432 | 0.1 | 1.6 | 656.4 |
| Promote dev → prod | 861 | 0.0 | 0.2 | 562.7 |
| Python Tests | 466 | 0.0 | 2.1 | 500.5 |
| Recipe compliance | 637 | 0.0 | 4.0 | 431.2 |
| Go Tests | 91 | 0.0 | 2.2 | 246.2 |
| Screenshots (cosmic) | 46 | 0.1 | 3.0 | 240.5 |
| Screenshots (kde) | 26 | 0.1 | 4.2 | 190.1 |
| Browser walkthrough | 84 | 0.1 | 4.4 | 154.7 |
| Cargo Tests (cosmic) | 44 | 0.2 | 3.7 | 134.9 |
| CI (niri backend) | 66 | 0.0 | 5.3 | 46.9 |
| SBOM | 138 | 0.0 | 1.5 | 44.0 |
| Screenshots (gnome) | 36 | 0.1 | 4.1 | 41.2 |
| COSMIC wasm build | 29 | 0.1 | 1.9 | 40.8 |
| CI setup tax | 2 | 0.1 | 0.1 | 33.0 |
| Screenshots (niri) | 28 | 0.4 | 3.3 | 29.2 |
| Walkthrough | 95 | 0.1 | 1.0 | 26.3 |
| Validate Flatpak Manifests | 22 | 0.0 | 1.8 | 25.7 |
| Screenshots (pantheon) | 22 | 0.5 | 7.2 | 24.3 |
| Screenshots (xfce) | 22 | 0.3 | 4.6 | 21.9 |
| cargo-sources (cosmic) | 91 | 0.0 | 2.0 | 17.6 |
| KDE wasm build | 6 | 0.0 | 5.0 | 14.3 |
| CI Tests | 10 | 0.0 | 0.0 | 14.2 |
| actions-security | 70 | 0.1 | 0.7 | 9.1 |
| Screenshots (niri, GPU) | 3 | 0.1 | 47.7 | 6.6 |
| Workflow lint | 31 | 0.0 | 0.1 | 5.7 |
| Drop bot review requests | 36 | 0.1 | 2.9 | 3.5 |
| Published freshness | 6 | 0.0 | 0.1 | 1.7 |
