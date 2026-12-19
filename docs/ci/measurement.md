---
sidebar_position: 15
title: "measurement"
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

Results table: **to be filled in by the first real run** (no data
recorded yet; the authoring environment had no `gh` network access).

| date | repo | reruns | det-red (min) | flake-recovered (min) | dispatch-retries (failed, min) |
|---|---|---|---|---|---|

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
