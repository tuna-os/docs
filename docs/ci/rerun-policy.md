---
sidebar_position: 28
title: "Rerun policy and dispatch-as-retry (issue #33)"
---

The #33 figures were unverified estimates, now replaced by measured
numbers from `rerun-audit` runs 50550545464 and 50565464170. The
original estimates: tuna-desktop attempt>1 on 9 of 188 runs, 5 of 9 reruns still failed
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
- Measured 2026-12-20 (run 50565464170): 28 reruns of ci, 12
  deterministic-red (464.9 min), 10 flake-recovered (204.1 min); 2
  dispatch-retries, both failed (1147.6 min); flake candidates
  ci-gate 10x, colour-native 3x, journey 2x, gtk-shell-shard (3) 2x.
- Acceptance: common criteria above.

Filed as a follow-up of ci#33.

## 2. tuna-os/tuna-mail

**Title:** ci(rerun): classify failures, rerun once only for flakes; list recovered jobs

- Today (unverified): 6 of 7 reruns green, i.e. true flakes.
- Measured 2026-12-19 (rerun-audit run 50550545464): 8 reruns, all
  flake-recovered (Build - Android 5 / 54.5 min, Quality - Checks 3 /
  8.1 min); flake candidates Quality - Lint 2x, Quality - Unit tests 2x.
- Change: same rule; record the recovered jobs in the quarantine list
  with a tracking issue each and an expiry.
- Acceptance: common criteria above.

Filed as a follow-up of ci#33.

## 3. tuna-os/escape-hatch

**Title:** ci(e2e): stop using workflow_dispatch as retry for the E2E workflow

- Today (unverified): 42 dispatches in 35h, 21 failed (ci#18).
- Measured 2026-12-19 (rerun-audit run 50550545464, window truncated by
  the 1000-run cap): E2E nightly 5 dispatch-retries, 40% failed, 146.4
  min; PR 3 flake-recovered reruns / 8.5 min.
- Change: classify before any dispatch; no dispatch on a SHA whose
  last run is a deterministic red; flaky E2E jobs go in the
  quarantine list (required gates stay required).
- Acceptance: common criteria above.

Filed as a follow-up of ci#33.

## 4. tuna-os/tunaOS

**Title:** ci(rerun): stop rerunning deterministic reds in image builds; check Live Overlay dispatches

- Measured 2026-12-20 (run 50565464170): Build Sailfin, Skipjack and
  Yellowfin had 21 deterministic-red reruns (~1038 min: 84.6 + 488.3 +
  464.7). Live Overlay Artifacts had 236 dispatch-retries, 76% failed,
  1556.9 min.
- Change: apply the existing `rerun-infra-failures` classifier to the
  `Build *` workflows, so no rerun after a non-infra failure on the
  same SHA. Check whether the Live Overlay dispatches are intentional
  fan-out or retries, and dedupe them per SHA if they are retries.
- Acceptance: common criteria above.

Filed as a follow-up of ci#33.
