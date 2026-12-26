---
sidebar_position: 20
title: "Larger-runner trial: decision record and protocol (issue #9)"
---

Status: **protocol ready; trial pending the org admin step.** No
workflow file and no `runs-on` label is changed by this document.
Results go in the "Larger-runner trial (#9)" table in
[measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md).

## Sources (checked 2026-12-19)

- [enterprise-perks-for-ci.md](https://github.com/tuna-os/ci/blob/main/docs/enterprise-perks-for-ci.md) §2: $300/mo
  compute pool, shared with larger runners (billed even in public
  repos, pool first); 8-core Linux $0.022/min (~13,600 min),
  8-core arm64 $0.014/min. Full $300 on a 1-seat Enterprise is
  unverified.
- Same file §3: free public standard runner is 4c/16GB/14GB; bootc
  builds are disk-bound; 8c/32GB/300GB is where disk and wall time
  improve; warm-pool misses may add queue-to-assign time, so measure.
- GitHub docs, "Larger runners" and "Managing larger runners"
  (docs.github.com/en/actions/using-github-hosted-runners/using-larger-runners),
  read 2026-12-19: larger runners are created per org in a runner
  group and selected by label.

## Target

One disk-bound tunaOS bootc image build job. Selection rule: among
the jobs listed in [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md) or
[sharding-candidates.md](https://github.com/tuna-os/ci/blob/main/docs/sharding-candidates.md), take the longest
x86_64 build job, or one that has run out of disk. Record the chosen
workflow, job and commit SHA in the tracking issue before starting.

## Arms

1. `standard`: free public runner, 4c/16GB/14GB (`ubuntu-latest`).
2. `tuna-8core`: 8-core Ubuntu larger runner, 32GB/300GB, $0.022/min.
3. `tuna-8core-arm64` ($0.014/min): only if the image already
   builds for arm64.

## Method

- Same commit on every arm, 3 runs per arm, each started with
  `workflow_dispatch`.
- Add an end-of-job `df -h` step to record disk headroom.
- Metrics: job wall time; queue-to-assign (job `started_at` minus
  `created_at`); disk headroom; pool draw (job-minutes x $0.022, or
  $0.014 for arm64).
- Compare:
  `scripts/runner-trial-compare.py --repo tuna-os/tunaOS --arm standard=ID,ID,ID --arm tuna-8core=ID,ID,ID --rate tuna-8core=0.022 --job <job name>`
  (offline: `--dir DIR` with `DIR/<arm>/*.json`).

## Budget cap

The trial stays under **$20** of the pool (about 900 8-core
minutes). Stop before a run that would exceed it.

## Decision rule

Move a workflow to larger runners only if it measures at least 25%
lower wall time, or removes disk failures, **and** the projected
monthly draw over all moved workflows stays under about 13,600
8-core minutes. Otherwise it stays on free standard runners. No mass
migration without a measured win.

## Admin checklist (org admin)

1. Org settings > Actions > Runner groups: create a group
   restricted to the one repo running the trial.
2. Org settings > Actions > Runners > New runner > New GitHub-hosted
   runner: Ubuntu, 8-core (32GB/300GB), label `tuna-8core`, in that
   group. Add an arm64 one only if the arm64 arm applies.
3. Billing UI: confirm the $300 compute pool is present and that
   larger runners draw from it. Note the figure in the issue.
4. Reply on #9 with the label and the target workflow.

## `runs-on` change (apply only after the label exists)

```diff
-    runs-on: ubuntu-latest
+    runs-on: tuna-8core
```

Apply it to the single target job only; revert it after the trial
unless the decision rule is met.
