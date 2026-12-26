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
- Honest limits: run-level queue wait is unmeasurable from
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

The rows for the other repos and the peak concurrency vs the 180 cap are
in that run's artifact (90-day retention) and have not been copied here
yet.

Current state on #1. Done: 1-day baseline (2026-12-17); weekly
`ci-measure.yml` schedule plus the first 7-day run (50603802717). Still
open: copy the other repos' 7-day rows and the concurrency peak into this
doc from the next scheduled Monday run; cross-check against the org
Insights Actions Performance Metrics CSV export; the artifact keeps data
for 90 days only (see the data branch below for the durable copy).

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

### Conclusion (issue #2 characterization; issue remains open)

Saturation at the old Team cap of 60 jobs explained the pre-upgrade
queues. Our serialization audit does not explain the 2026-12-19
collapse. Per-job samples show waits with headroom below 180, consistent
with GitHub-side throttling but unproven; confirmation depends on the
answer to Support ticket #5167528, tracked in issue #11.

This characterizes the observed queue but does not complete issue #2.
The support reply is pending, so whether GitHub will grant a concurrency
increase or confirm fair-use throttling is unknown. The suggested
reduction of trusted hosted work and cancellation of superseded PR work
have not been measured in a before/after test; there is no evidence yet
that either restores hosted headroom for fork PRs. Keep issue #2 open
until the support answer in issue #11 and a measured mitigation result
in issue #109 are recorded.

## Hosted-headroom measurement, issue #109 (before window)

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

The after window is pending the flood-size cuts (PR cancellation,
main-cancel, schedule spreading, and moving trusted image builds off
hosted). Once those land, run a measurement with the same four repos and
`max_runs_per_day=0`, and record the same metrics here: per-job
concurrency peak, `peak_queued`, and pull-request queue-wait p50/p90.
Until then, there is no measured before/after conclusion.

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
`scripts/schedule-audit.py`. **After-measurement: pending rollout**
(per-repo issues, >=7 days; job-min/day, jobs/run, peak concurrent
slots, wall critical path, failure rate). No after-numbers yet.

### spindle#1216 compliance schedule, before/after (issue #91)

Change under test: [tuna-os/spindle#1228](https://github.com/tuna-os/spindle/pull/1228)
gated the nightly compliance run on a prior successful scheduled run of
the same SHA and moved its cron to 09:41 UTC, out of the 02-08 UTC
window. Tracking: [tuna-os/spindle#1216](https://github.com/tuna-os/spindle/issues/1216).
Blank cells are pending, needs 7 days after spindle#1228 merged; no
figures are estimated.

| Metric | Before | After | Date range | Source command |
|---|---|---|---|---|
| job-min/day | 143 (from #29 above) | pending, needs 7 days after spindle#1228 merged | before: see #29; after: TBD | `scripts/slot-budget.py --repos spindle --days 7 --json` |
| jobs/run | | pending, needs 7 days after spindle#1228 merged | TBD | `scripts/slot-budget.py --repos spindle --days 7 --json` |
| peak concurrent slots | | pending, needs 7 days after spindle#1228 merged | TBD | `scripts/slot-budget.py --repos spindle --days 7 --json` |
| wall critical path | | pending, needs 7 days after spindle#1228 merged | TBD | `gh run list` query below (no repo script computes this yet) |
| failure rate | | pending, needs 7 days after spindle#1228 merged | TBD | `gh run list` query below (no repo script computes this yet) |

Collection. The first three rows come from `scripts/slot-budget.py`; its
`--days N` counts back from now and it has no start/end flag, so each
window must be captured while it is current:

1. Before window: if the merge is still ahead, run
   `scripts/slot-budget.py --repos spindle --days 7 --dump-jobs before-spindle.jsonl`
   now, then read it later with `--jobs-file before-spindle.jsonl --json`.
   If the merge is already past, the before window can no longer be
   queried with `--days`; use the `gh run list` query below (it takes a
   date range) or file an issue for a `--since/--until` flag on
   `slot-budget.py`. Do not estimate it.
2. After window: 7 days after the merge, run
   `scripts/slot-budget.py --repos spindle --days 7 --dump-jobs after-spindle.jsonl`
   (or `--json`). Compare the compliance workflow's rows only.
3. Wall critical path and failure rate, per window (`gh` read-only):
   `gh run list -R tuna-os/spindle --workflow <compliance workflow file> --event schedule --created 'YYYY-MM-DD..YYYY-MM-DD' --limit 100 --json databaseId,conclusion,createdAt,updatedAt`.
   Failure rate = runs with `conclusion` of `failure` / completed runs.
   Wall critical path = `updatedAt - createdAt` per run (report median
   and max); `updatedAt` is an approximation of completion.

Record the dates, the merge SHA and the exact commands used here.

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
Re-measure with `scripts/wait-audit.py`. **After-measurement: pending
rollout** (>=7 days; job-min/day, jobs/run, peak concurrent slots,
wall critical path, failure rate). No after-numbers yet.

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

The nightly is 76 e2e cells at 8 vCPU each. Cell durations are from the
22 completed cells of tunaOS run 51796566060.

| Metric | Before (cap 8) | After (cap 24) |
|---|---|---|
| Installer spot vCPUs at cap, of 512 | 64 | open |
| Cell duration median / mean / p90 (min) | 28.9 / 29.3 / 36.5 | open |
| Nightly wall | Dec 23 about 6.5 h; Dec 24 about 9.1 h (cancelled run, one 547-min straggler) | open |
| `MaxSpotInstanceCountExceeded` alerts | 5, 08:03-08:25 CST (all pools share the quota, so not attributable to the installer alone) | open |
| RunsOn daily total cost, $40/day budget | Dec 22 $40.18; Dec 23 $69.57; Dec 24 $56.07 (installer nightly: an estimated $7-8 of a daily total) | open |

The change is
[tuna-os/tunaOS#6245](https://github.com/tuna-os/tunaOS/pull/6245),
approved in the #173 thread. It had not merged on 2026-12-25 because a
tunaOS test still expected cap 8.

Measure one normal-load day after it merges: nightly wall (projected
1.6-2.5 h, a projection and not a result), alert count and RunsOn daily
cost. Fall back to 16 if alerts or cost get worse; consider 32 only if
24 is clean.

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
  evidence-payload rule and three per-repo issue bodies (#32). No
  numbers measured yet; 7-day before/after pending.
- 2026-12-19: [overnight throughput collapse evidence](https://github.com/tuna-os/ci/blob/main/docs/enterprise-perks-for-ci.md#overnight-throughput-collapse-2026-12-1819-evidence-for-ticket-5167528)
  for Support ticket #5167528 (#11).
- 2026-12-25: [Image installer AWS cap](#image-installer-aws-cap-173)
  8 -> 24 (#173). Baseline recorded; after-measurement pending one
  normal-load day after tuna-os/tunaOS#6245 merges.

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
| tuna-mail | see baseline | pending | pending | pending |
| tuna-desktop | see baseline | pending | pending | pending |
| escape-hatch | see baseline | pending | pending | pending |
| spindle | see baseline | pending | pending | pending |
| tunaOS | see baseline | pending | pending | pending |
| tunaos-packages | see baseline | pending | pending | pending |
| gtk-office-suite | see baseline | pending | pending | pending |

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
Source: #67 body and maintainer comments (2026-12-20). The cap is not
yet on pac-tuna-os (cluster#15 pending), so "follow-up" is open.

| point | finished | succeeded share | timeout share | median / p90 duration | concurrent running |
|---|---|---|---|---|---|
| baseline 2026-12-19 15:31 EST (UTC day) | 117 | 58/117 = 50% | 26/117 = 22% | not recorded | 39 (cap target ~16) |
| 2026-12-19 23:39Z, last hour | 66 | not recorded | 10/66 = 15.2% | not recorded (pod queue p50/p90 7.0/30.9 min) | 57 |
| 2026-12-20 00:09Z, last hour | 68 | not recorded | 9/68 = 13.2% | not recorded (pod queue p50/p90 1.1/41.0 min) | 30 |
| 2026-12-20 00:39Z, cap not on pac-tuna-os, lighter load | 60 | not recorded | 1/60 = 1.7% | not recorded (pod queue p50/p90 1.4/7.9 min) | 17 |
| follow-up, 1h+ after cluster#15 live | | | | | |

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
