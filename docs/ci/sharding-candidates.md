---
sidebar_position: 35
title: "Wall-clock sharding candidates (issue #25)"
---

Tracker for the sharding scan in tuna-os/ci#25. Workflow files live in
other repos and are not editable from this repo; post each amendment
below on its per-repo issue. Reference pattern: tuna-desktop#2052
before/after in [ci-wins-2026-12-18.md](https://github.com/tuna-os/ci/blob/main/docs/ci-wins-2026-12-18.md).

## Status 2026-12-23

| Candidate | State | Trial or why not (ci#26) |
|---|---|---|
| [tuna-desktop#2057](https://github.com/tuna-os/tuna-desktop/issues/2057) | open; first slices merged | acceptance measurement pending; no trial result recorded here |
| [spindle#1194](https://github.com/tuna-os/spindle/issues/1194) | open; sharding merged | measurement pending; no trial result recorded here |
| [gtk-office-suite#3121](https://github.com/tuna-os/gtk-office-suite/issues/3121) | open | no trial result recorded here |
| [tuna-mail#99](https://github.com/tuna-os/tuna-mail/issues/99) | closed as not planned | why not: its jobs already run in parallel, and sharding the 12m unit-test job would not shorten the wall time |
| [escape-hatch#301](https://github.com/tuna-os/escape-hatch/issues/301) | closed as not planned | why not: one VM lifecycle has no independent scenarios to shard |

For the three open candidates, "no trial result" means that this repo
records no internal-parallel, larger-runner or self-hosted trial result.
New matrix shards also wait for the headroom gate in
[slot-budget.md](https://github.com/tuna-os/ci/blob/main/docs/slot-budget.md#gui-lane-exception).
The gate was applied on 2026-12-23 and not met (p95 171 against 153), so
internal parallelism, or a larger or self-hosted runner, comes first.
The existing GUI shards stay only under the temporary exception recorded
there.

## Scan

Date 2026-12-18. Method: Actions API, 5-6 recent runs per workflow, 10
repos; pattern = a sequential lane on the critical path, shardable by
file, scenario or document. Figures are **quoted from #25 and
unverified here**.

| Rank | Lane | Median | Expected wall | Issue |
|---|---|---|---|---|
| 1 | tuna-desktop marlin-vm / desktop-proofs / check | 42/22/16m, ci wall 76m | critical ~42->20m | tuna-desktop#2057 |
| 2 | escape-hatch e2e nightly | 40m job, 48m wall | ->15m (after ci#18 scope) | escape-hatch#301 |
| 3 | spindle Rust quality gate / complement-suite | 30m / 20m, whole wall | ->12-15m / 8m | spindle#1194 |
| 4 | gtk-office-suite Real documents / Render lab | 23m cells, 32m wall | ->14m | gtk-office-suite#3121 |
| 5 | tuna-mail Build-Android chain | 30m wall, legs 17/13/12m | ->18m | tuna-mail#99 |

Not candidates: tunaOS image builds (already a matrix; 43-48m cells
are build-bound, see bihar/larger-runner ci#9/#12), tromso ISO 12m,
installer/hive lanes &lt;15m, tunaos-packages factory (already parallel).

## Measure-first gate

Maintainer's acceptance (#25 discussion), in this order per candidate:

1. **CPU profile first.** Record the long job's CPU profile. If it runs
   below ~50% and is bound to one core, try internal parallelism
   (nextest/cargo, pytest-xdist, gradle `--parallel`) before anything
   else: zero extra jobs. If it is saturated, the lane needs more cores.
2. **GUI lanes with session state** (gtk-shell, journey,
   desktop-proofs): parallelism inside one 4-vCPU runner is unlikely to
   help. Each session needs its own compositor, display, window
   stacking and settings, and several on 4 cores contend for CPU and
   risk display/session interference. Options:
   - Larger runner (8/16-core, one slot). Paid, so it needs a person's
     budget call. **Decision to make, not done.**
   - Self-hosted karnataka/bihar (32/24 cores). Trusted lanes only:
     fork-PR code never runs there, ephemeral runners only (AGENTS.md).
3. **Matrix shards last**, only after 1 and 2: shard by measured time,
   build once and share the artifact, the merge job keeps its name, a
   coverage manifest proves nothing was dropped, runner-minutes up by
   at most 25%, wall time down by at least 40%.

Trade-off: about 136 of the 180 job slots were in use at peak in the
2026-12-18 scan (177 in the 2026-12-23 sample), and sharding spends slots
to buy wall time. Lanes on the merge-queue/PR critical path (tuna-desktop,
spindle) come before nightly lanes (escape-hatch).

Common gate block (copied into each amendment):

```markdown
- [ ] Long job's CPU profile recorded (below).
- [ ] If CPU < ~50% and bound to one core: internal parallelism tried first (nextest/cargo, pytest-xdist, gradle --parallel), zero extra jobs.
- [ ] If CPU saturated: lane needs more cores (larger or self-hosted runner), not just more jobs.
- [ ] Matrix shards only after the above: sharded by measured time, build once and share the artifact, merge job keeps its name, coverage manifest proves no test dropped.
- [ ] Runner-minutes up by at most 25%; wall time down by at least 40%.
- [ ] Before/after table (wall, runner-min, queue wait) recorded in tuna-os/ci docs/measurement.md, section "Wall-clock sharding candidates (issue #25)".
```

## Getting a baseline

- `scripts/measure.py --repos <bare-name> --days 7 [--out FILE]`:
  repo-level queue wait and exec minutes (p50/p90/total). It has no
  per-workflow or per-lane filter.
- `scripts/measure-wins.py [--before-days N] [--only PR,...] [--out FILE]`:
  before/after for a fixed `CHANGES` list. A new lane must be added to
  that list in the script first; it does not take arbitrary workflows.
- Per-lane wall and runner-minutes: sum job `completed_at - started_at`
  from `gh api repos/tuna-os/<repo>/actions/runs/<id>/jobs`.
- CPU profile: no script here; collect it in the lane's own workflow.

## Amendment blocks (priority order)

## 1. tuna-desktop#2057

Paste as a comment on tuna-desktop#2057:

```markdown
**Measure-first amendment (tuna-os/ci#25)**

- Lane: marlin-vm / desktop-proofs / check
- Current median: 42 / 22 / 16 min (ci wall 76 min). Expected wall (from #25, unverified): critical path ~42 -> ~20 min.
- GUI lane with session state: Yes (marlin-vm, desktop-proofs hold compositor/display session state).
- Priority: PR / merge-queue critical path.
- Slot-budget trial (#26): internal-parallel: pending: CPU profile; larger-runner: pending: CPU profile; self-hosted: pending: CPU profile.
- GUI/session lanes (marlin-vm, desktop-proofs) are eligible for the separate-runner exception, subject to the headroom rule in [slot-budget.md](slot-budget.md).
- First measurement: record the long job's CPU profile (e.g. sample
  `top -b -d 5` or `/proc/stat` in a step alongside the job and upload the
  log) over 5+ runs. Baseline wall/runner-min:
  `scripts/measure.py --repos tuna-desktop --days 7` (repo-level exec_min
  p50/p90/total only; per-lane numbers come from the Actions jobs API).

Acceptance:
- [ ] Long job's CPU profile recorded (below).
- [ ] If CPU < ~50% and bound to one core: internal parallelism tried first (nextest/cargo, pytest-xdist, gradle --parallel), zero extra jobs.
- [ ] If CPU saturated: lane needs more cores (larger or self-hosted runner), not just more jobs.
- [ ] Matrix shards only after the above: sharded by measured time, build once and share the artifact, merge job keeps its name, coverage manifest proves no test dropped.
- [ ] Runner-minutes up by at most 25%; wall time down by at least 40%.
- [ ] Before/after table (wall, runner-min, queue wait) recorded in tuna-os/ci docs/measurement.md, section "Wall-clock sharding candidates (issue #25)".
```

## 2. spindle#1194

Paste as a comment on spindle#1194:

```markdown
**Measure-first amendment (tuna-os/ci#25)**

- Lane: Rust quality gate / complement-suite
- Current median: 30 / 20 min (whole wall). Expected wall (from #25, unverified): ~12-15 / ~8 min.
- GUI lane with session state: No (Rust; try cargo nextest / `cargo test` parallelism first).
- Priority: PR critical path.
- Slot-budget trial (#26): internal-parallel: pending: CPU profile; larger-runner: pending: CPU profile; self-hosted: pending: CPU profile.
- First measurement: record the long job's CPU profile (e.g. sample
  `top -b -d 5` or `/proc/stat` in a step alongside the job and upload the
  log) over 5+ runs. Baseline wall/runner-min:
  `scripts/measure.py --repos spindle --days 7` (repo-level exec_min
  p50/p90/total only; per-lane numbers come from the Actions jobs API).

Acceptance:
- [ ] Long job's CPU profile recorded (below).
- [ ] If CPU < ~50% and bound to one core: internal parallelism tried first (nextest/cargo, pytest-xdist, gradle --parallel), zero extra jobs.
- [ ] If CPU saturated: lane needs more cores (larger or self-hosted runner), not just more jobs.
- [ ] Matrix shards only after the above: sharded by measured time, build once and share the artifact, merge job keeps its name, coverage manifest proves no test dropped.
- [ ] Runner-minutes up by at most 25%; wall time down by at least 40%.
- [ ] Before/after table (wall, runner-min, queue wait) recorded in tuna-os/ci docs/measurement.md, section "Wall-clock sharding candidates (issue #25)".
```

## 3. gtk-office-suite#3121

Paste as a comment on gtk-office-suite#3121:

```markdown
**Measure-first amendment (tuna-os/ci#25)**

- Lane: Real documents / Render lab
- Current median: 23 min cells, 32 min wall. Expected wall (from #25, unverified): ~14 min wall.
- GUI lane with session state: Partly (per-document work; check whether each document needs its own display).
- Priority: scheduled/daily stack plus PRs.
- Slot-budget trial (#26): internal-parallel: pending: CPU profile; larger-runner: pending: CPU profile; self-hosted: pending: CPU profile.
- Partly GUI/session: eligible for the separate-runner exception only for the display-bound part, subject to the headroom rule in [slot-budget.md](slot-budget.md).
- First measurement: record the long job's CPU profile (e.g. sample
  `top -b -d 5` or `/proc/stat` in a step alongside the job and upload the
  log) over 5+ runs. Baseline wall/runner-min:
  `scripts/measure.py --repos gtk-office-suite --days 7` (repo-level exec_min
  p50/p90/total only; per-lane numbers come from the Actions jobs API).

Acceptance:
- [ ] Long job's CPU profile recorded (below).
- [ ] If CPU < ~50% and bound to one core: internal parallelism tried first (nextest/cargo, pytest-xdist, gradle --parallel), zero extra jobs.
- [ ] If CPU saturated: lane needs more cores (larger or self-hosted runner), not just more jobs.
- [ ] Matrix shards only after the above: sharded by measured time, build once and share the artifact, merge job keeps its name, coverage manifest proves no test dropped.
- [ ] Runner-minutes up by at most 25%; wall time down by at least 40%.
- [ ] Before/after table (wall, runner-min, queue wait) recorded in tuna-os/ci docs/measurement.md, section "Wall-clock sharding candidates (issue #25)".
```

## 4. tuna-mail#99

Paste as a comment on tuna-mail#99:

```markdown
**Measure-first amendment (tuna-os/ci#25)**

- Lane: Build-Android chain
- Current median: 30 min wall, legs 17/13/12 min. Expected wall (from #25, unverified): ~18 min wall.
- GUI lane with session state: No (try `gradle --parallel` / build cache first).
- Priority: PR critical path.
- Slot-budget trial (#26): internal-parallel: pending: CPU profile; larger-runner: pending: CPU profile; self-hosted: pending: CPU profile.
- First measurement: record the long job's CPU profile (e.g. sample
  `top -b -d 5` or `/proc/stat` in a step alongside the job and upload the
  log) over 5+ runs. Baseline wall/runner-min:
  `scripts/measure.py --repos tuna-mail --days 7` (repo-level exec_min
  p50/p90/total only; per-lane numbers come from the Actions jobs API).

Acceptance:
- [ ] Long job's CPU profile recorded (below).
- [ ] If CPU < ~50% and bound to one core: internal parallelism tried first (nextest/cargo, pytest-xdist, gradle --parallel), zero extra jobs.
- [ ] If CPU saturated: lane needs more cores (larger or self-hosted runner), not just more jobs.
- [ ] Matrix shards only after the above: sharded by measured time, build once and share the artifact, merge job keeps its name, coverage manifest proves no test dropped.
- [ ] Runner-minutes up by at most 25%; wall time down by at least 40%.
- [ ] Before/after table (wall, runner-min, queue wait) recorded in tuna-os/ci docs/measurement.md, section "Wall-clock sharding candidates (issue #25)".
```

## 5. escape-hatch#301

Paste as a comment on escape-hatch#301:

```markdown
**Measure-first amendment (tuna-os/ci#25)**

- Lane: e2e nightly
- Current median: 40 min job, 48 min wall. Expected wall (from #25, unverified): ~15 min (after ci#18 scope).
- GUI lane with session state: Unknown; check.
- Priority: nightly, lowest priority.
- Slot-budget trial (#26): internal-parallel: pending: CPU profile; larger-runner: pending: CPU profile; self-hosted: pending: CPU profile.
- First measurement: record the long job's CPU profile (e.g. sample
  `top -b -d 5` or `/proc/stat` in a step alongside the job and upload the
  log) over 5+ runs. Baseline wall/runner-min:
  `scripts/measure.py --repos escape-hatch --days 7` (repo-level exec_min
  p50/p90/total only; per-lane numbers come from the Actions jobs API).

Acceptance:
- [ ] Long job's CPU profile recorded (below).
- [ ] If CPU < ~50% and bound to one core: internal parallelism tried first (nextest/cargo, pytest-xdist, gradle --parallel), zero extra jobs.
- [ ] If CPU saturated: lane needs more cores (larger or self-hosted runner), not just more jobs.
- [ ] Matrix shards only after the above: sharded by measured time, build once and share the artifact, merge job keeps its name, coverage manifest proves no test dropped.
- [ ] Runner-minutes up by at most 25%; wall time down by at least 40%.
- [ ] Before/after table (wall, runner-min, queue wait) recorded in tuna-os/ci docs/measurement.md, section "Wall-clock sharding candidates (issue #25)".
```
