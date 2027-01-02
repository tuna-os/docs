---
sidebar_position: 9
title: "Testing"
---

## Newcomer test

CI does not show that a newcomer can finish the move and get back. The
[five-person newcomer test](https://github.com/tuna-os/escape-hatch/blob/main/docs/newcomer-test.md) sets that check, on real
computers. It is not run.

## Scheduled E2E cadence

- **bootc-migrate E2E**: daily, with alternating halves of the scenario
  matrix, so every scenario runs every 2 days.
- **Windows GUI timelapse** (`windows-e2e-gui.yml`): weekly on Thursdays
  08:29 UTC. Paused from daily while the suite is red (#302); restore the
  daily cron once it is green.
- **Windows GUI Documents canary** (`windows-e2e-nightly.yml`): weekly on
  Mondays 10:09 UTC (#299 / #330).
- **Windows standard-account install** (`windows-e2e-nightly.yml`): weekly on
  Thursdays 10:03 UTC, on `ghcr.io/ublue-os/bluefin:stable`. It counts the
  administrator password prompts of the install, the logon reopen and
  Continue (#294).
- **Windows engine-install lane** (`windows-e2e-nightly.yml`): weekly on
  Saturdays 10:13 UTC, on `ghcr.io/hanthor/bst-template-test:latest`, BitLocker
  off. It installs the signed image with the engine command (#212).
- **Windows Your Games Case A** (`windows-e2e-gui-games.yml`): weekly on
  Tuesdays 10:17 UTC, on `ghcr.io/tuna-os/yellowfin:gnome` and Windows 11,
  BitLocker off. It runs the `gui_games` gate (#895).
- **Windows own-kernel boot** (`windows-e2e-own-kernel.yml`): weekly on
  Wednesdays 13:41 UTC, on `ghcr.io/projectbluefin/dakota:stable` and Windows
  11, with Secure Boot off (#717).
- **Windows small startup stage** (`windows-e2e-stage1.yml`): weekly on
  Fridays 13:43 UTC, on `ghcr.io/projectbluefin/dakota:stable` and Windows 11,
  with Secure Boot on (#715).

No gate was removed: PR and push gating is unchanged, and manual
`workflow_dispatch` still runs the full matrix.

## E2E proof gate

The check `e2e-proof-gate` (`.github/workflows/e2e-proof-gate.yml`) fails a PR
that needs E2E proof until its description has this line, with the URL of a
successful run:

```text
E2E proof: https://github.com/tuna-os/escape-hatch/actions/runs/<run id>
```

A PR needs proof when it has the label `e2e-proof-required` or `needs-e2e`,
when its description says that the flow is not proven, or when it changes a file
in `PROOF_FILES` of `.github/scripts/e2e_proof_gate.py`.

The gate accepts a completed, successful run of one of these files in
`.github/workflows/`, started by a schedule or `workflow_dispatch`. A run that
a pull request started does not count.

| Workflow file | Workflow name |
|---|---|
| `windows-e2e-nightly.yml` | E2E nightly |
| `windows-e2e-matrix.yml` | E2E matrix (hosted) |
| `windows-e2e-kvm.yml` | E2E (KVM) |
| `windows-e2e-gui.yml` | E2E GUI-driven (publish timelapse) |
| `bootc-migrate-e2e-tests.yml` | E2E Migration Tests |
| `bootc-migrate-e2e-single.yml` | E2E single cell |
| `helper.yml` | media-writer-helper |

A `helper.yml` run counts only when an `install proof (...)` job in it passed
(`install_proof` on).

An edit of the description starts the gate again with the new text. A manual
rerun of an old gate run reads the old text, so edit the description instead.

The gate does not compare the commit of the run with the head of the PR.
Whoever adds the line, a person or a bot, must name a run at the exact head of
the PR, and the reviewer must confirm that the run covers the change.

## Schedule policy

Scheduled workflows follow the
[policy of tuna-os/ci](https://github.com/tuna-os/ci/blob/main/docs/schedule-policy.md).
`.github/scripts/test_scheduled_workflows.py` checks these rules:

- Scheduled runs of a workflow share one concurrency group and are never
  cancelled. In `windows-soak-ledger.yml` the group is on the `record` job, so
  that a queued run cannot drop a rerun.
- Each cron has its own minute and hour, outside 02:00-07:59 UTC. The
  policy's "02-08 UTC" ends at 08:00, so a start at 08:07 is allowed.
  `fork-sync.yml` is the exception: it runs every 6 hours.

No workflow here uses the policy's gate, which skips a scheduled run when the
commit already has a successful run of the same workflow. For most of them, an
earlier success on the commit does not cover the scheduled run:

| Workflows | Why a success on the same commit is not enough |
|---|---|
| `windows-ci.yml` | A push run is path-scoped. The scheduled run does every job. |
| `bootc-migrate-e2e-tests.yml` | The scenarios alternate from night to night. |
| `windows-e2e-matrix.yml`, `windows-e2e-nightly.yml`, `windows-e2e-gui.yml` | They test image tags that move, and the scheduled cells differ from the default dispatch. |
| `windows-e2e-own-kernel.yml`, `windows-e2e-stage1.yml` | They test an image tag that moves (`dakota:stable`). |
| `windows-e2e-gui-games.yml` | It tests an image tag that moves (`yellowfin:gnome`). |
| `t2-golden-path.yml` | It tests an image tag that moves (`bonito:gnome`). |
| `iso-builder-ci.yml`, `iso-builder-catalog-refresh.yml`, `bootc-migrate-catalog.yml`, `bootc-migrate-upstream-drift-canary.yml`, `catalog-intake.yml`, `sibling-pins.yml`, `govulncheck.yml`, `fork-sync.yml` | They check registries, advisories or other repositories. |
| `auto-release.yml`, `iso-builder-ci-reaper.yml`, `iso-builder-strict-runs.yml`, `screenshots.yml`, `windows-soak-ledger.yml` | They act on the state of runs and releases. |

`windows-winui-preview.yml` is the one candidate: outside pull requests it
always packages every brand.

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
