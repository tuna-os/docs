---
sidebar_position: 34
title: "Self-hosted drain plan (issue #60)"
---

- **Status:** superseded, closed 2026-12-25. It was the plan of record
  from 2026-12-20. See [Outcome](#outcome-2026-12-25).
- **Issue:** [#60](https://github.com/tuna-os/ci/issues/60)
- **Related:** #2 (throttle evidence), #3 (karnataka ARC), #7
  ([decisions/0001-build-farm.md](https://github.com/tuna-os/ci/blob/main/docs/decisions/0001-build-farm.md)),
  #12/#13 (bihar experiment/cache), #8/#11 (concurrency verification,
  ticket #5167528), #1 ([measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md)).
- **Sources:** #60 body (verified 2026-12-19); maintainer comment on
  #60, 2026-12-19 ~07:55 EST (flip preparation, gate 1 open); #11
  overnight counts, recorded in
  [enterprise-perks-for-ci.md](https://github.com/tuna-os/ci/blob/main/docs/enterprise-perks-for-ci.md).

## Outcome (2026-12-25)

**Do not follow the sequence below, including the variable-flip command
path.** Do not set tuna-desktop `CI_RUNNERS=karnataka` and do not route
more repositories to karnataka under this plan. Everything after this
section is dated history, kept as written.

Where work runs now:
[decision 0005](https://github.com/tuna-os/ci/blob/main/docs/decisions/0005-where-jobs-run.md),
[decision 0007](https://github.com/tuna-os/ci/blob/main/docs/decisions/0007-runner-groups.md),
[decision 0010](https://github.com/tuna-os/ci/blob/main/docs/decisions/0010-merge-queues.md) and
[STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md).

| Step | Outcome |
|---|---|
| 1. Verify karnataka ARC | #3 closed with [decision 0002](https://github.com/tuna-os/ci/blob/main/docs/decisions/0002-arc-revive-vs-rebuild.md) (revive). [STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (2026-12-22) shows the listeners running and idle, max runners 2/2/1/4. No dedicated smoke run on 24.04 and 26.04 is recorded here, so the gate is not recorded as passed as written |
| 2. Flip tuna-desktop | Not done and no longer wanted. [Decision 0007](https://github.com/tuna-os/ci/blob/main/docs/decisions/0007-runner-groups.md) keeps other pull request checks GitHub-hosted. [Decision 0010](https://github.com/tuna-os/ci/blob/main/docs/decisions/0010-merge-queues.md) (2026-12-23) moved tuna-desktop's light jobs off the 2-runner karnataka pool: waiting for it added 5 to 14 minutes, while hosted jobs mostly waited 0.1 minutes |
| 3. Bihar buildcache push | tunaOS#5870 (a failed cache push no longer fails the build) closed on 2026-12-22. No bihar wall-time verdict is recorded. #13 was closed as not planned. The tuna-mail Android experiment stays tracked in #12 |
| 4. Route more repos | Replaced by decisions [0004](https://github.com/tuna-os/ci/blob/main/docs/decisions/0004-runs-on-rollout.md), [0005](https://github.com/tuna-os/ci/blob/main/docs/decisions/0005-where-jobs-run.md), [0007](https://github.com/tuna-os/ci/blob/main/docs/decisions/0007-runner-groups.md) and [0008](https://github.com/tuna-os/ci/blob/main/docs/decisions/0008-konflux-overflow-on-aws.md): hosted first, AWS for long builds, Konflux for Utah packages |
| 5. Heavy lanes | Replaced, as step 4 |
| 6. Guardrails | [tuna-os/cluster#20](https://github.com/tuna-os/cluster/issues/20) is closed as completed; see it for the guardrails |

Remaining karnataka disk and ARC revival work stays in
[#93](https://github.com/tuna-os/ci/issues/93).

### Follow-up observation (2026-12-25)

Read from the public Actions API on 2026-12-25: tuna-os/tuna-desktop
`ci` runs
[51695040895](https://github.com/tuna-os/tuna-desktop/actions/runs/51695040895)
(`pull_request`),
[51694450418](https://github.com/tuna-os/tuna-desktop/actions/runs/51694450418)
(`pull_request`),
[51694218050](https://github.com/tuna-os/tuna-desktop/actions/runs/51694218050)
(`merge_group`) and
[51693995066](https://github.com/tuna-os/tuna-desktop/actions/runs/51693995066)
(`push`).

| Metric | 2026-12-19 | 2026-12-25 |
|---|---|---|
| Queue wait | up to 19.3 h (oldest queued run) | job created-to-started: 1 to 97 s |
| Runner labels | not recorded | every non-skipped job GitHub-hosted (`ubuntu-24.04` or `ubuntu-latest`) |

Limits: this is a four-run sample on a holiday date, and the two waits
are not measured the same way. It is not a before/after of self-hosted
routing, which was not measured. The improvement is not attributed to
any one change.

## Original plan (2026-12-20, history)

Each step was meant to be independently shippable and reversible. Steps
marked **human** needed on-host access or another repo's settings, which
agents did not have.

## Why

Overnight 2026-12-18/19 the hosted pool starved us. Self-hosted cannot
replace 180 hosted slots. It can drain the trusted heavy tail that
blocks merges for 12-19 h, take the highest fan-out trusted PR lane off
hosted, and keep working during the next throttle. It does not drain the
existing backlog: already-queued runs keep their hosted labels. That
needs hosted recovery and/or superseded-run cancellation (separate
approval).

## Baseline (from #2 / #11 evidence)

All times EST. Cap = 180 concurrent hosted jobs.

| Time | Jobs running | Runs queued | Jobs queued | Notes |
|---|---|---|---|---|
| 2026-12-18 04:52 | 136 | n/a | n/a | across 63 active repos |
| 2026-12-18 21:52 | 105 | 0 | 0 | |
| 2026-12-18 22:52 | 8 | 17 | 62 | collapse begins |
| 2026-12-19 01:52 | 23 | 511 | 1,044 | 34 repos, 176 workflows |
| 2026-12-19 07:23 | 57 | 331 | 797 | oldest run waited 19.3 h |

| Metric | Baseline | Source |
|---|---|---|
| Queue wait, overnight | up to 19.3 h (oldest queued run) | #11, 2026-12-19 07:23 |
| Queue wait, normal | job wait p50 0.0-0.1 min, p90 0.1-9.2 min (3 repos, 1 day) | [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md) per-job baseline, 2026-12-17 |
| Runner-minutes | ~49,000 min/week, ~117 runner-h/day (2026-12-10 to 12-17) | [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md) |
| Heaviest repo | tuna-desktop ~16,147 min/week; `ci` median 45 min, p90 128 min | same |
| tuna-desktop `ci` fan-out | ~37 jobs/run, 13-15 queued runs all night | #60 |
| tunaOS image build wall time (hosted) | ~48 min | #60 |
| tromso schedule build | 838 job-min/run | #60 |
| Flip-eligible tuna-desktop PRs | 10 of 67 open (same-repo, non-draft, non-bot) | #60 comment, 2026-12-19 |

"After" columns are filled in the step's 24 h watch, in this file or the
tracking issue (repo rule: measure before/after).

## Trust line (unchanged)

- Fork PRs never run self-hosted. Same-repo, non-draft, non-bot PRs and
  non-PR events only; `merge_group` stays hosted.
- Unprivileged pods on karnataka. Privileged/KVM only on bihar or
  throwaway VMs. Ephemeral runners only.
- Selected-repos runner groups only. Both groups allow public repos, so
  the workflow-level fork check in `runs-on` is the real boundary.
- Fork-refusing job-started hook on every scale set.

## Sizing

| Lane | maxRunners | Per-runner | Ceiling |
|---|---|---|---|
| karnataka light (`tuna-ci-24.04` 8x, `tuna-ci-26.04` 4x) | 12 | req 2c/4Gi, limit 4c/8Gi | &lt;=48c/96Gi; requests 24c/48Gi |
| karnataka heavy (`tuna-ci-heavy` or per-repo group) | 2 | limit 8c/16Gi | all ARC &lt;=26c/64Gi requests via namespace ResourceQuota |
| bihar | 4 | until #13: as-is; after: 2 heavy (8c/16Gi) + 2 medium (4c/8Gi) | no new fan-out lanes: NanoStation bridge (~3 Mbps) is the limit |

- Workspaces and caches on tuna-ci-scratch, never root.
- Raise light lane to 16 only after a week of disk/load data and only
  with quotas and the disk kill-switch in place (step 6).

## Sequence

| # | Step | Who | Gate | Rollback |
|---|---|---|---|---|
| 1 | Verify karnataka ARC health: listeners, disk on root + scratch, smoke job on both labels (#3) | human | none; this gates every step below. Pass = listeners up, disk headroom, smoke green on 24.04 and 26.04 | nothing changed; scale sets stay as they are |
| 2 | Set tuna-desktop `CI_RUNNERS=karnataka` (routing already coded); watch 24 h for queue wait, failure rate, disk | human | step 1 passed | `gh variable set CI_RUNNERS --repo tuna-os/tuna-desktop --body hosted`, effective on next scheduling |
| 3 | Fix bihar buildcache push (cache-to best-effort on self-hosted, GHCR auth pin, tunaOS#5870); re-dispatch one tunaOS flavor on bihar, file wall time vs ~48 min hosted (#12/#13) | human | bihar scale set healthy; fix merged | revert the workflow change; tunaOS stays on hosted |
| 4 | Route more repos one at a time, trusted-only `runs-on` plus group membership, 24 h watch each: gtk-office-suite, remora, hive-lite, installer (VM-ish jobs stay hosted/bihar), spindle PR fan-out | human (PR per repo) | step 2 stable 24 h, no disk alarms | per-repo variable back to `hosted`, or remove group membership |
| 5 | Heavy lanes: tunaOS Build/PR images to karnataka heavy (schedule/push first, PR after proof); tromso schedule build to karnataka heavy; tuna-mail Android push to bihar (#12); escape-hatch E2E nightly to bihar KVM. tunaos-packages stays Konflux-track | human | steps 1 and 4 stable; quotas from step 6 in place for karnataka heavy | revert `runs-on` per workflow |
| 6 | Guardrails: namespace quotas, disk alert at 80% and scale-to-0 at 90%, ephemeral only, fork-refusing hook on every scale set, weekly hosted vs self-hosted job-minutes report (#1) | human + agent (report) | must land before maxRunners is raised past initial sizing | remove the quota/alert; keep sizing at initial values |

Step 1 note: 0 registered runners org-wide on 2026-12-19. With
minRunners=0 that does not prove the listeners are dead, but nothing
proves them alive. tuna-desktop workflow comments record a 2026-12-06
pool stall and 10-45 min checkout stalls on karnataka. Do not flip
before step 1.

## Acceptance checklist

Closed 2026-12-25. An unchecked box was not shown as met in this repo.

- [ ] Karnataka ARC verified healthy with smoke runs on 24.04/26.04
      (tracked in #93)
- [ ] tuna-desktop trusted lane on karnataka 24 h, before/after
      queue-wait numbers filed (dropped)
- [ ] Bihar image-build verdict (wall time vs hosted) filed on #12/#13
      (dropped; the Android experiment in #12 is a different measurement)
- [ ] At least two more fan-out repos routed with trusted-only
      expressions (dropped)
- [ ] Quotas + disk kill-switch in place before maxRunners is raised
      (dropped here; see tuna-os/cluster#20)

## Rollback levers (summary)

- Per repo: `CI_RUNNERS` variable back to `hosted`.
- Per workflow: revert the `runs-on` expression PR.
- Per group: remove the repo from the runner group.
- Per cluster: scale set maxRunners to 0.
