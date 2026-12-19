---
sidebar_position: 19
title: "rerun policy"
---

Figures below are quoted from #33 and are **unverified estimates**:
tuna-desktop attempt>1 on 9 of 188 runs, 5 of 9 reruns still failed
(deterministic); tuna-mail 6 of 7 reruns green (true flake); others
0-2 of 300; escape-hatch E2E 42 dispatches in 35h, 21 failed (ci#18);
direct tuna-desktop waste 200-400 job-min/day. Workflow files are in
other repos and are not editable from this repo; file each body below
in its repo. Measure with `scripts/rerun-audit.py`
(see [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md)).

## Rule

1. **Classify first, then rerun once**, and only for infra or flaky
   failures (runner lost, network/registry timeout, known flake). The
   model is tunaOS `rerun-infra-failures`.
2. **Never rerun a deterministic red without a new commit.** If the
   same job failed on the same head SHA, a rerun or a
   `workflow_dispatch` of the same SHA only burns slots.
3. **Flake quarantine list, in-repo** (per consumer repo, e.g.
   `.github/flaky-jobs.yml`): job name, repo, tracking issue, expiry
   date. Expired entries are removed or re-justified.
   Quarantine never removes a required gate without a recorded
   maintainer decision.
4. Dispatch is not a retry mechanism: a dispatch on the same SHA
   within 6h of a failed run is counted as dispatch-as-retry by the
   audit.

## Common acceptance criteria (copy into each issue)

- No coverage or gate dropped without an explicit maintainer decision.
- At most one automatic rerun, only after classification as infra/flake.
- 7-day before/after: job-min/day, jobs/run, peak concurrent slots,
  wall critical path, failure rate, reruns and dispatch-retries
  (from `scripts/rerun-audit.py`).

## 1. tuna-os/tuna-desktop

**Title:** ci(rerun): stop rerunning deterministic reds; add flake quarantine list

- Today (unverified, from #33): 5 of 9 reruns failed again; waste
  200-400 job-min/day.
- Change: add classify-then-rerun-once (tunaOS model); skip rerun when
  the same job failed on the same SHA; add the quarantine list.
- Acceptance: common criteria above.

## 2. tuna-os/tuna-mail

**Title:** ci(rerun): classify failures, rerun once only for flakes; list recovered jobs

- Today (unverified): 6 of 7 reruns green, i.e. true flakes.
- Change: same rule; record the recovered jobs in the quarantine list
  with a tracking issue each and an expiry.
- Acceptance: common criteria above.

## 3. tuna-os/escape-hatch

**Title:** ci(e2e): stop using workflow_dispatch as retry for the E2E workflow

- Today (unverified): 42 dispatches in 35h, 21 failed (ci#18).
- Change: classify before any dispatch; no dispatch on a SHA whose
  last run is a deterministic red; flaky E2E jobs go in the
  quarantine list (required gates stay required).
- Acceptance: common criteria above.
