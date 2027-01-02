---
sidebar_position: 38
title: "Wait-polling and evidence-payload rollout (issue #32)"
---

Workflow files live in other repos and are not editable from this repo;
file each body below in its repo as a Hive-ready issue. Figures are
quoted from #32 and are **unverified** here. Before filing, run
`scripts/wait-audit.py --repos <repo>` (bare name, e.g.
`--repos tuna-desktop,escape-hatch`) to get the exact jobs, upload
steps and compression-level state. Baseline:
[measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md), "Wait-polling and evidence-payload
baseline (issue #32)".

## Rule 1: no job holds a slot while it waits

A job that loops/sleeps against the checks or runs API occupies a
runner slot doing nothing. In order of preference:

1. Replace the polling job with `needs: <producer>` on the producer job.
2. Split it: pre-work that can run in parallel stays in one job; the
   post-work goes in a second job with `needs: <producer>`, so no slot
   is held during the wait.
3. Last resort: make the wait the last step of the job, so it blocks
   no later work in that job.

If the producer is in another workflow, `needs:` cannot reach it; use
a `workflow_run`-free design (call the producer as a reusable workflow
so `needs:` applies) and raise it in the issue rather than adding a
trigger.

## Rule 2: evidence payloads

- Already-compressed uploads (.zst, .xz, .gz, .tar.*, .zip, .oci,
  .raw, .img) get `compression-level: 0` on `actions/upload-artifact`;
  re-deflating them costs CPU and saves nothing. #32 reports 2 of 454
  upload uses set it (unverified).
- Before any self-hosted expansion, strip evidence to what a reviewer
  needs, or move bulk evidence to ORAS. From karnataka, ~1.4GB uploads
  at 0.5MB/s hit 30+ min timeouts (unverified).
- See [evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md) for the evidence model and
  [cache-key-fixes.md](https://github.com/tuna-os/ci/blob/main/docs/cache-key-fixes.md) for the ORAS pilot.

## Common acceptance criteria (copy into each issue)

- No coverage or gate dropped.
- 7-day before/after of job-min/day, jobs/run, peak concurrent slots,
  wall critical path and failure rate, recorded in
  [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md). Baseline: #32 section there.

## 1. tuna-os/tuna-desktop

**Title:** ci: replace 'Wait for check' polling job with needs/split

- Today: ci `Wait for check` job costs 4.98 job-min/run polling the API
  every 30s (unverified).
- Change: rule 1 above (needs, else split pre/post, else wait last).
- Acceptance: paste the common criteria block above.

## 2. tuna-os/escape-hatch

**Title:** ci: stop nightly wait-artifact jobs holding slots

- Today: nightly wait artifacts 3.42 job-min/run at ~100 runs/day
  (unverified).
- Change: rule 1 above; confirm every artifact consumer still gets its
  input.
- Acceptance: paste the common criteria block above.

## 3. tuna-os/tuna-desktop (evidence uploads)

**Title:** ci(evidence): compression-level 0 trial and strip/ORAS for self-hosted

- Today: ~1.4GB evidence uploads; 0.5MB/s from karnataka times out at
  30+ min (unverified).
- Change: (a) `compression-level: 0` on already-compressed uploads
  (script flags them) and compare upload time; (b) strip evidence or
  push it to ORAS before any job moves to self-hosted runners.
- Acceptance: paste the common criteria block above, plus upload
  wall time per run before/after.
