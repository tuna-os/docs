---
sidebar_position: 36
title: "Slot budget (issue #26)"
---

Decision record. Current result:
[nine repositories, 2026-12-23](#nine-repository-result-2026-12-23-run-51322207125),
time-weighted p95 171 of 180, so the [headroom gate](#gui-lane-exception)
is not met. The existing GUI shards do not meet ci#26's headroom
criterion either; they run under a temporary exception, and that criterion
stays open. Source: tuna-os/ci#26 (James direction, 2026-12-18) and the
maintainer rulings there.

The "before" figures were measured 2026-12-21 (partial) by the successful
[`slot-budget` run 50813059982](https://github.com/tuna-os/ci/actions/runs/50813059982).
Its repository figures cover each included repository's latest 200 runs.
It did not include Tavern; Tavern's jobs/run comes from the later
[run 50864258816](https://github.com/tuna-os/ci/actions/runs/50864258816)
(2026-12-21, latest 300 runs per repo, also partial). Hosted
runner-minutes are partial-sample sums, not seven-day totals.
Concurrency figures are observations from the capped sample, not
complete org-wide measurements.
Two results in between are superseded and kept for their figures: the
[provisional one of 2026-12-22](#complete-window-result-2026-12-22-run-50947443075)
and the [partial one of 2026-12-23](#partial-repeat-2026-12-23-run-51246542063).

The table is filled from the `slot-budget` workflow (`workflow_dispatch`
or the weekly Monday run). Markdown, JSON, and job-detail reports are
uploaded as the `slot-budget` artifact on each run and retained for 90
days. The run date and Actions run ID identify each report.
Headline figures are also published as run annotations: per-repo jobs/run
and hosted runner-minutes, setup timing, and the sampled repositories'
concurrency (cap, peak and its time, time-weighted p95, headroom, and jobs
excluded because no runner was assigned) with the read-error count. They are readable without authentication through the public
[check-runs annotations API](https://docs.github.com/en/rest/checks/runs#list-check-run-annotations).

## Principle

Matrix sharding spends job slots against the 180 concurrent hosted-job
cap. Order of preference for a long job:

1. Internal parallelism on one runner (nextest/cargo, pytest-xdist,
   gradle `--parallel`), when its CPU profile is single-core-bound.
2. A larger runner (one slot, compute pool) or a self-hosted runner
   (karnataka/bihar, zero hosted slots; trusted work only, see
   [../AGENTS.md](https://github.com/tuna-os/ci/blob/main/AGENTS.md)). Use these when the job is CPU-saturated.
3. Matrix shards last.

Related: [job-fanout.md](https://github.com/tuna-os/ci/blob/main/docs/job-fanout.md) (fewer, bigger jobs),
[larger-runner-trial.md](https://github.com/tuna-os/ci/blob/main/docs/larger-runner-trial.md),
[sharding-candidates.md](https://github.com/tuna-os/ci/blob/main/docs/sharding-candidates.md) (ci#25).

## GUI-lane exception

GUI/session lanes (tuna-desktop gtk-shell/journey,
[tuna-desktop#2052](https://github.com/tuna-os/tuna-desktop/issues/2052)
pattern; marlin-vm, desktop-proofs) can justify separate runners: each
needs its own compositor/display on a 4 vCPU standard runner.

Condition (ci#26 acceptance): shards stay only while complete
concurrency measurements show concurrency is under the cap with headroom.
**Working rule** (adopted 2026-12-22): 15% headroom, i.e. time-weighted
p95 concurrency &lt;= 153 of 180. An exception recorded below does not count
as meeting the condition.

Decision, 2026-12-23, on the
[nine-repository result](#nine-repository-result-2026-12-23-run-51322207125):

- **The gate is not met**: p95 171 is above 153. The result is formally
  partial, but it is accepted as a fail: one unread run out of about
  13,850 cannot plausibly account for an 18-slot gap.
- **No new matrix shards in any lane**, GUI or not. This includes further
  shards under
  [tuna-desktop#2057](https://github.com/tuna-os/tuna-desktop/issues/2057).
- **Existing GUI shards fail the condition too** (tuna-desktop gtk-shell
  and journey, the #2052 pattern): p95 is 18 above the line, with 3 slots
  free at peak. This is the review promised on 2026-12-22. No slot saving
  is claimed to offset them, and the ci#26 GUI-lane criterion stays unmet.
- **They stay for now only under a temporary exception**, by the
  ruling of 2026-12-23 on ci#26 (hive-lite, on the maintainer's behalf).
  Its reason is to free slots elsewhere first, starting with
  [tuna-desktop#2144](https://github.com/tuna-os/tuna-desktop/issues/2144)
  (collapse the `ci` micro-jobs), which is still open and has saved
  nothing yet. tuna-desktop has the most sampled runner-minutes. The
  exception covers the current shard count only, not an increase.
- **The exception ends** at the first full measurement after
  tuna-desktop#2144 lands. If p95 is then &lt;= 153, the shards meet the
  condition. If it is still above 153, reduce the GUI shard count.
- **Non-GUI long jobs** keep the order above: internal parallelism, then
  a larger or self-hosted runner, then shards.

Superseded decision, 2026-12-22 (replaced by the one above), on the
[complete-window result](#complete-window-result-2026-12-22-run-50947443075):

- **The gate is not met** (p95 170). No new matrix shards in any lane,
  GUI or not, until a complete run made with the runner-assignment fix
  shows p95 &lt;= 153.
- **Existing GUI shards stay for now** (tuna-desktop gtk-shell and
  journey, the #2052 pattern). The current figure is provisional, and
  [ci-wins-2026-12-18.md](https://github.com/tuna-os/ci/blob/main/docs/ci-wins-2026-12-18.md) records their wall-time
  gain. Review them if the corrected run still shows p95 above 153.
- **Non-GUI long jobs** keep the order above: internal parallelism, then
  a larger or self-hosted runner, then shards.
- **First place to look for savings:** tuna-desktop, with the largest
  share of sampled runner-minutes and a median of 39 jobs/run.

Finding, 2026-12-21 (partial observed sample): the sample's
time-weighted p95 was 84 and its observed peak was 179 of 180 at
2026-12-21T03:49:15Z. Because concurrency was calculated from capped
repository samples, these figures may omit concurrent jobs and do not
establish org-wide p95, peak, or headroom; neither decision above uses
them. The largest sampled repo p90 fan-outs were tuna-desktop
(50 jobs/run) and escape-hatch (47 jobs/run; PR workflow p90 49,
median 47).

## Slot-saving work relevant to GUI lanes

- [ci#17](https://github.com/tuna-os/ci/issues/17) gate-first (closed as not planned, 2026-12-18)
- [ci#20](https://github.com/tuna-os/ci/issues/20) label duplicates (closed as not planned, 2026-12-18)
- [ci#21](https://github.com/tuna-os/ci/issues/21) lint consolidation (closed as not planned, 2026-12-18)
- [ci#22](https://github.com/tuna-os/ci/issues/22) spindle fan-out
- [ci#23](https://github.com/tuna-os/ci/issues/23) / [ci#24](https://github.com/tuna-os/ci/issues/24) cache

## Slot budget

| repo | jobs/run before (median / p90) | jobs/run after (median / p90) | hosted runner-min (partial sample; latest 200 runs) | observed-sample concurrency (incomplete) | date | source / coverage |
|---|---:|---|---:|---|---|---|
| observed sample | n/a | n/a | n/a | peak 179 of 180 at 2026-12-21T03:49:15Z; time-weighted p95 84 (not org-wide) | 2026-12-21 | [slot-budget run 50813059982](https://github.com/tuna-os/ci/actions/runs/50813059982); partial, capped job sample |
| escape-hatch | 1 / 47 | 1 / 11 (2026-12-23, run 51322207125) | 2,521.9 | | 2026-12-21 | [slot-budget run 50813059982](https://github.com/tuna-os/ci/actions/runs/50813059982); partial (latest 200 runs per repo) |
| gtk-office-suite | 3 / 11 | 1 / 7 (2026-12-23, run 51322207125) | 4,191.3 | | 2026-12-21 | [slot-budget run 50813059982](https://github.com/tuna-os/ci/actions/runs/50813059982); partial (latest 200 runs per repo) |
| installer | 3 / 12 | 1 / 7 (2026-12-23, run 51322207125) | 1,269.3 | | 2026-12-21 | [slot-budget run 50813059982](https://github.com/tuna-os/ci/actions/runs/50813059982); partial (latest 200 runs per repo) |
| spindle | 2 / 16 | 1 / 12 (2026-12-23, run 51322207125) | 3,966.5 | | 2026-12-21 | [slot-budget run 50813059982](https://github.com/tuna-os/ci/actions/runs/50813059982); partial (latest 200 runs per repo) |
| tuna-desktop | 2 / 50 | 2 / 29 (2026-12-23, run 51322207125) | 18,343.4 | | 2026-12-21 | [slot-budget run 50813059982](https://github.com/tuna-os/ci/actions/runs/50813059982); partial (latest 200 runs per repo) |
| tuna-mail | 1 / 6 | 1 / 5 (2026-12-23, run 51322207125) | 2,646.7 | | 2026-12-21 | [slot-budget run 50813059982](https://github.com/tuna-os/ci/actions/runs/50813059982); partial (latest 200 runs per repo) |
| tunaOS | 2 / 16 | 1 / 6 (2026-12-23, run 51322207125) | 8,351.6 | | 2026-12-21 | [slot-budget run 50813059982](https://github.com/tuna-os/ci/actions/runs/50813059982); partial (latest 200 runs per repo) |
| tunaos-packages | 3 / 12 | 2 / 15 (2026-12-23, run 51322207125) | 3,391.7 | | 2026-12-21 | [slot-budget run 50813059982](https://github.com/tuna-os/ci/actions/runs/50813059982); partial (latest 200 runs per repo) |
| Tavern | 1 / 3 | 1 / 3 (2026-12-23, run 51322207125) | gap | | 2026-12-21 | [slot-budget run 50864258816](https://github.com/tuna-os/ci/actions/runs/50864258816); partial (latest 300 runs per repo); hosted runner-min not recorded in-repo |

Except for Tavern, the rows keep run 50813059982 as the "before"
snapshot. Run 50864258816 also has newer jobs/run figures for the other
repos (for example p90 42 for escape-hatch and 7 for tunaOS); see
[fanout-audit.md](https://github.com/tuna-os/ci/blob/main/docs/fanout-audit.md).

The separate 2026-12-17 wall-time baseline is recorded in
[measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md) and the historical audit/context in
[fanout-audit.md](https://github.com/tuna-os/ci/blob/main/docs/fanout-audit.md); it is not part of the 2026-12-21
hosted runner-minute sample.

The "after" cells come from the
[nine-repository result](#nine-repository-result-2026-12-23-run-51322207125).
The other columns describe the "before" sample. The two differ in window
and sampling ("before" is the latest 200 or 300 runs per repo), and the
"before" runs predate the exclusion of jobs that never got a runner. The
difference therefore does not measure any one change and is not a proven
saving.

## Nine-repository result 2026-12-23 (run 51322207125)

Source: public annotations of
[`slot-budget` run 51322207125](https://github.com/tuna-os/ci/actions/runs/51322207125),
dispatched on `main` at f586cdb on 2026-12-23 11:34 UTC. Status:
**partial: yes**; truncated: no; read errors: 1. All nine repositories in
`DEFAULT_REPOS` were reached. The one error is the jobs page of a single
tunaos-packages run (51111122365: `stream error ... CANCEL; received from
peer`). 13,852 runs were read. The fetch step took about 61 minutes with
4 workers.

**The headroom gate is not met**; see the
[decision](#gui-lane-exception).

Concurrency (nine sampled repositories, not org-wide):

| cap | peak | time-weighted p95 | headroom at peak | headroom at p95 |
|---:|---|---:|---|---|
| 180 | 177 at 2026-12-22T08:42:58Z | 171 | 3 slots (1.7%) | 9 slots |

77,140 jobs were excluded because no runner was assigned.

Per repo:

| repo | runs | jobs/run median | jobs/run p90 | hosted runner-min |
|---|---:|---:|---:|---:|
| Tavern | 246 | 1 | 3 | 379.7 |
| escape-hatch | 2277 | 1 | 11 | 38387.4 |
| gtk-office-suite | 2798 | 1 | 7 | 40918.2 |
| installer | 1949 | 1 | 7 | 8560.2 |
| spindle | 409 | 1 | 12 | 6269.8 |
| tuna-desktop | 1844 | 2 | 29 | 116590.8 |
| tuna-mail | 86 | 1 | 5 | 1004.6 |
| tunaOS | 3404 | 1 | 6 | 78014.8 |
| tunaos-packages | 839 | 2 | 15 | 18707.7 |

## Complete-window result 2026-12-22 (run 50947443075)

**Superseded** by the
[nine-repository result](#nine-repository-result-2026-12-23-run-51322207125).

Source: public annotations of
[`slot-budget` run 50947443075](https://github.com/tuna-os/ci/actions/runs/50947443075),
dispatched on `main` at ce2e4d9 on 2026-12-22 01:44 UTC with `days=1`,
`max_runs_per_repo=0`, `budget_minutes=70`. Status: partial: no;
truncated: no; read errors: 0. The job took about 1h 5m, close to the
70-minute budget.

**Provisional.** A peak above the cap means the figure may include jobs
that held no slot. A suspected cause, not a proven one, is that the script
counted jobs that never got a runner (skipped, or cancelled while still
queued) as hosted. The script now excludes them, but this run predates
that fix, so its peak, p95, jobs/run and runner-minutes stand only until a
run with the fix replaces them.

Concurrency (nine sampled repositories, not org-wide):

| cap | peak | time-weighted p95 | headroom at peak | headroom at p95 |
|---:|---|---:|---|---|
| 180 | 225 at 2026-12-21T23:36:27Z | 170 | -45 slots (-25.0%) | 10 slots |

Per repo:

| repo | runs | jobs/run median | jobs/run p90 | hosted runner-min |
|---|---:|---:|---:|---:|
| Tavern | 257 | 1 | 3 | 287.6 |
| escape-hatch | 479 | 1 | 42 | 6390.3 |
| gtk-office-suite | 499 | 3 | 11 | 6194.4 |
| installer | 1159 | 3 | 12 | 6152.9 |
| spindle | 74 | 3 | 17 | 1525.5 |
| tuna-desktop | 559 | 39 | 50 | 58100.7 |
| tuna-mail | 74 | 1 | 6 | 841.4 |
| tunaOS | 966 | 2 | 10 | 25486.3 |
| tunaos-packages | 691 | 4 | 11 | 17612.1 |

These are not "after" numbers for the [slot budget](#slot-budget) table.
They cover a different window and sampling from its "before" rows and do
not measure any one change. What the fetch leaves out is listed under
[Complete-window concurrency](#complete-window-concurrency).

## Partial repeat 2026-12-23 (run 51246542063)

**Superseded** by the
[nine-repository result](#nine-repository-result-2026-12-23-run-51322207125).

Source: public annotations of
[`slot-budget` run 51246542063](https://github.com/tuna-os/ci/actions/runs/51246542063),
dispatched on `main` at d969c39 on 2026-12-23 04:23 UTC, the repeat with
the runner-assignment fix. Status: **partial: yes**; truncated: no; read
errors: 1. The fetch step took about 80 minutes and reached only four of
the nine repositories in `DEFAULT_REPOS`.

**This does not pass the headroom gate.** The p95 of 138 is below 153, but
the run is partial and leaves out five repositories, so the true figure
can be higher. At the time, the 2026-12-22
[decision](#gui-lane-exception) stood.

Concurrency (partial sample of four repositories, not org-wide):

| cap | peak | time-weighted p95 | headroom at peak | headroom at p95 |
|---:|---|---:|---|---|
| 180 | 160 at 2026-12-22T01:08:50Z | 138 | 20 slots (11.1%) | 42 slots |

43,122 jobs were excluded because no runner was assigned. That large count
is consistent with the suspected cause of the earlier 225 peak, but does
not prove it.

Per repo (partial sample):

| repo | runs | jobs/run median | jobs/run p90 | hosted runner-min |
|---|---:|---:|---:|---:|
| installer | 1752 | 1 | 7 | 7677.1 |
| tuna-desktop | 1236 | 2 | 30 | 95461.3 |
| tuna-mail | 38 | 1 | 5 | 322.8 |
| tunaOS | 2980 | 1 | 6 | 67137.5 |

spindle, escape-hatch, gtk-office-suite, tunaos-packages and Tavern are
absent. tuna-mail was the last repository reached, so its row may be
incomplete. These are not "after" numbers for the
[slot budget](#slot-budget) table.

## Remaining

- Record the internal-parallelism, larger-runner or self-hosted trial of
  each open candidate in [sharding-candidates.md](https://github.com/tuna-os/ci/blob/main/docs/sharding-candidates.md):
  [tuna-desktop#2057](https://github.com/tuna-os/tuna-desktop/issues/2057),
  [spindle#1194](https://github.com/tuna-os/spindle/issues/1194) and
  [gtk-office-suite#3121](https://github.com/tuna-os/gtk-office-suite/issues/3121).
- Repeat the [measurement](#complete-window-concurrency) after
  [tuna-desktop#2144](https://github.com/tuna-os/tuna-desktop/issues/2144)
  lands, then re-apply the headroom gate. This ends the GUI shards'
  [temporary exception](#gui-lane-exception): they meet the condition, or
  their count is reduced. Until then the ci#26 GUI-lane criterion is unmet.

Tavern's hosted runner-minutes are now recorded in the
nine-repository result (379.7). The gap in its older table row stays.

## Complete-window concurrency

Dispatch `slot-budget.yml` with an uncapped, short window:

```sh
gh workflow run slot-budget.yml --repo tuna-os/ci --ref main \
  -f days=1 -f max_runs_per_repo=0 -f budget_minutes=80
```

The script fetches the jobs of up to `--workers N` runs at once (default 4,
which the workflow uses). The reason: the serial fetch did not finish a
one-day window in
[run 51246542063](#partial-repeat-2026-12-23-run-51246542063). That
run reached four repositories (6,006 runs) in about 80 minutes;
[run 51322207125](#nine-repository-result-2026-12-23-run-51322207125),
with 4 workers, read 13,852 runs in about 61. The windows and
repositories differ, so this is not a controlled comparison. The threads
share one job, so this uses no extra slot. Do not raise the default, because of API rate
limits.

Read the `slot-budget status` annotation before applying the GUI-lane
headroom gate to its concurrency figures:

- **A pass** (p95 &lt;= 153) needs `partial: no` and `truncated: no`.
- **A fail** (p95 > 153) may also be accepted from a partial result when
  every repository was reached, nothing was truncated and only isolated
  run reads failed.

Even a complete result is a lower bound on org-wide concurrency, because
the fetch leaves out:

- repositories not in `DEFAULT_REPOS` (`scripts/slot-budget.py`);
- runs still in progress at dispatch (it lists completed runs only);
- runs created before the window whose jobs were still running inside it
  (it selects runs by creation date);
- jobs from earlier attempts of a rerun (the jobs API returns the latest
  attempt by default).

With `days=1` (yesterday and today so far, UTC) the two window edges are a
large share of the window, and long runs are the most likely to be missed.

## Running the measurement

To fill the table (read-only, needs `gh`; exit 2 on partial read errors):

```sh
# one fetch, three outputs (this is what the workflow runs)
scripts/slot-budget.py --org tuna-os --days 7 \
  --out-md slot-budget.md --out-json slot-budget.json \
  --dump-jobs slot-budget-jobs.jsonl
# re-render later from the dump, identical report, no API calls
scripts/slot-budget.py --jobs-file slot-budget-jobs.jsonl > slot-budget.md
```

`--dump-jobs` appends each record as fetched (flushed per repo), so a
run that is cut short still leaves a usable JSONL; the workflow uploads
it as an artifact. Progress goes to stderr (per repo, then every 100
runs). Rate-limit responses (`rate limit` in the `gh` error) are
retried with 10/30/60s backoff. HTTP 5xx, timeouts and dropped
connections (`stream error`, `connection reset`) are retried with 2/5/10s
backoff. Other failures, such as 404, are not retried.
`--max-runs-per-repo N` (default 0 = all) caps the jobs calls per repo;
truncation is recorded as an error, written to the dump, and the report
is headed "PARTIAL RESULTS" (exit 2).
GitHub returns at most 1,000 runs per list query. A day that reaches this
cap is fetched again by hour; an hour that still reaches it is recorded
as truncated in the same way. The hourly step is skipped when
`--max-runs-per-repo` already truncates that repo.

It reports per-repo/workflow runs, hosted jobs, jobs/run (median, p90),
hosted runner-minutes, org-wide peak concurrency with its timestamp,
p95 concurrency and headroom vs `--cap 180`. Self-hosted jobs are
excluded, as are jobs that never got a runner (`runner_id` null or 0),
whose count is reported. Offline: `--jobs-file jobs.jsonl`.
