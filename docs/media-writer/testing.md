---
sidebar_position: 3
title: "Testing"
---

## Scheduled E2E cadence

- **bootc-migrate E2E**: daily, with alternating halves of the scenario
  matrix, so every scenario runs every 2 days.
- **Windows GUI timelapse** (`windows-e2e-gui.yml`): weekly on Thursdays
  07:00 UTC. Paused from daily while the suite is red (#302); restore the
  daily cron once it is green.
- **Windows GUI Documents canary** (`windows-e2e-nightly.yml`): weekly on
  Mondays (#299 / #330).

No gate was removed: PR and push gating is unchanged, and manual
`workflow_dispatch` still runs the full matrix.

## Reruns of the Windows GUI E2E

A dispatch is not a retry. The policy is in tuna-os/ci#33, and
`.github/scripts/e2e_rerun.py` applies it to `windows-e2e-gui.yml`:

- **Classify first.** A failed or timed-out job is an infrastructure failure only
  when the harness wrote a verdict (`qga-channel-lost` or `serial-feed-lost`), or
  when `.github/flaky-jobs.yml` lists the job. Any other failure is deterministic.
- **Rerun once.** When every failed job of a first attempt has such a cause, the
  `rerun-infra-failures` job of `windows-soak-ledger.yml` reruns all jobs. A
  second red waits for a person.
- **No dispatch on a deterministic red.** The `dispatch-guard` job refuses a
  dispatch when the last run of the same commit with the same inputs has a
  deterministic failure. Push a fix first.

A quarantine entry needs a job, a repository, a tracking issue and an expiry
date. An expired entry does not count. No entry makes a gate optional.
