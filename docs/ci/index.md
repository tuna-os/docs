---
sidebar_position: 1
sidebar_label: "ci"
title: "ci"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/ci
---

Central coordination point for Tuna OS CI/CD: runner infrastructure,
reusable workflows, organization automation, and CI measurement.

Created 2026-12-17 at James's direction: CI work across the org (Hive
landing many PRs, Konflux trials, long image builds, dozens of repos'
workflows) was stepping on itself with no single place to coordinate.
This repo is that place.

## Charter

This repo owns:

- **Runner infrastructure as code** — Actions Runner Controller (ARC)
  manifests, runner scale sets, labels, runner groups, host provisioning
  notes for karnataka/bihar and any rented capacity.
- **Reusable workflows** that are not BuildStream-specific (see
  delineation below).
- **Organization settings/automation as code** — inventory and, where
  practical, declarative management of org Actions settings, runner
  groups, required-check policy, and similar.
- **CI measurement** — queue/runner instrumentation, baselines,
  dashboards, and the before/after evidence for every CI change.
- **Coordination issues** — the place where Hive, Konflux, image
  pipelines, and repo maintainers deconflict CI load and sequencing.

## Non-scope / delineation

- [tuna-os/.github](https://github.com/tuna-os/.github) stays the org
  profile and canonical agent/maintainer guidance (AGENTS.md
  coexistence guidance lives there; this repo points to it).
- [tuna-os/bst-ci](https://github.com/tuna-os/bst-ci) stays the
  BuildStream-specific reusable workflows. Link, don't absorb — at
  least until a deliberate consolidation decision.
- Individual repos keep their own workflows; this repo provides shared
  building blocks and policy, not a monorepo of everyone's YAML.
- Personal fleet/dotfiles configuration stays in hanthor/dotfiles
  (the runner plan originated there: hanthor/dotfiles#498).

## Current state

**[STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md)** is the single dated status file: hosted runner
limits, AWS runners, the home cluster and known problems. This README keeps no
figures of its own.

## Coordination model

1. **Measure before/after.** No CI change claims improvement without
   baseline and follow-up numbers (queue wait, runner-minutes, wall
   time). See [docs/measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md).
2. **CI-light.** Consolidate work, one CI run per group where
   possible, cancel superseded PR runs, don't re-run suites for
   status. Hive-first: shape Hive-ready issues instead of competing
   PRs that claim Hive's actionable pool and flood CI.
3. **Security line.** Fork-PR code never runs on karnataka containers.
   Self-hosted phase 1 is trusted work only (push to main, merge
   queue, internal branches, schedules); fork PRs stay hosted until
   VM-isolated runners exist. See [docs/runner-plan.md](https://github.com/tuna-os/ci/blob/main/docs/runner-plan.md).
4. **Decisions recorded here.** Runner capacity, label policy,
   required-check policy, and sequencing calls get an issue or doc
   update in this repo so evidence isn't re-gathered.

## Evidence

All research behind this repo, dated and linked so it never has to
be re-gathered: **[docs/evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md)** — queue
surveys, baseline data, pricing sources, best-practice sources,
and the 2026-12-17 concurrency correction.

## Docs

- [STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) — current dated status; supersedes stale
  figures in the research docs below.
- [docs/bihar-runner-values.yaml](https://github.com/tuna-os/ci/blob/main/docs/bihar-runner-values.yaml) —
  ARC scale-set values sketch for bihar (runner group, per-slot
  docker volumes, digest-pinned runner image).

- [docs/best-practices.md](https://github.com/tuna-os/ci/blob/main/docs/best-practices.md) — how Homebrew,
  systemd, Rust, NixOS and others run CI at scale; what applies here.
- [docs/runner-plan.md](https://github.com/tuna-os/ci/blob/main/docs/runner-plan.md) — phased self-hosted
  runner plan (summary; full plan in hanthor/dotfiles#498).
- [docs/measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md) — baseline + phase-0
  instrumentation spec.
- [docs/sharding-candidates.md](https://github.com/tuna-os/ci/blob/main/docs/sharding-candidates.md) — wall-clock
  sharding scan (#25), measure-first gate, per-repo amendments.
- [docs/pricing.md](https://github.com/tuna-os/ci/blob/main/docs/pricing.md) — Hetzner/OVH/AWS vs owned
  hardware pricing summary (2026-12-17); full report with sources:
  [docs/pricing-full-2026-12-17.md](https://github.com/tuna-os/ci/blob/main/docs/pricing-full-2026-12-17.md).
- [docs/runs-on-aws.md](https://github.com/tuna-os/ci/blob/main/docs/runs-on-aws.md) — AWS runners for trusted
  heavy jobs through [RunsOn](https://runs-on.com), free for open source:
  what moves, prices, install steps, trust rules, pilot. Spending alerts:
  [aws/budget-alerts.yaml](https://github.com/tuna-os/ci/blob/main/aws/budget-alerts.yaml). Machines for every
  repo: [.github/runs-on.yml](https://github.com/tuna-os/ci/blob/main/.github/runs-on.yml). Rollout order:
  [decision 0004](https://github.com/tuna-os/ci/blob/main/docs/decisions/0004-runs-on-rollout.md).
- [docs/buildstream-cache-aws.md](https://github.com/tuna-os/ci/blob/main/docs/buildstream-cache-aws.md): why there is no
  shared BuildStream cache server on AWS, and what to try instead.
- [docs/decisions/0006-auto-tuning.md](https://github.com/tuna-os/ci/blob/main/docs/decisions/0006-auto-tuning.md):
  how limits tune themselves, and which ones do.
- [docs/decisions/0007-runner-groups.md](https://github.com/tuna-os/ci/blob/main/docs/decisions/0007-runner-groups.md):
  **start here to choose a runner.** Strengths, weaknesses and measurements of
  GitHub-hosted, AWS and Konflux, and which jobs suit each.
- [docs/decisions/0005-where-jobs-run.md](https://github.com/tuna-os/ci/blob/main/docs/decisions/0005-where-jobs-run.md)
  — what runs on GitHub, AWS and Konflux, and why.
- [docs/evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md) — dated evidence index for
  every number and claim in this repo.
- [docs/build-farm.md](https://github.com/tuna-os/ci/blob/main/docs/build-farm.md) — Kubernetes build farm
  options (ARC/Konflux/Buildkite/Zuul/Prow/Woodpecker), Podman
  testing-farm research, recommendation: Actions front door +
  ARC trusted lane + narrow Konflux.
- [docs/decisions/0003-konflux-admission-cap.md](https://github.com/tuna-os/ci/blob/main/docs/decisions/0003-konflux-admission-cap.md)
  — Konflux timeouts: admission cap first, checklist weighed, open items.
- [docs/job-fanout.md](https://github.com/tuna-os/ci/blob/main/docs/job-fanout.md) — jobs-vs-runs strategy:
  every matrix job costs a concurrency slot + setup; consolidate, cap,
  gate before fan-out.
- [docs/red-hat-community-infra.md](https://github.com/tuna-os/ci/blob/main/docs/red-hat-community-infra.md)
  — Red Hat/Fedora/CentOS community infra: no application form;
  Packit/Copr, Quay builders, Testing Farm, Fedora Konflux tenant,
  CentOS AltImages SIG, CommInfra/OSCI, ROSI; ranked paths +
  draft application outlines.
- [docs/credits-and-free-compute.md](https://github.com/tuna-os/ci/blob/main/docs/credits-and-free-compute.md)
  — free compute/credits: Hive (CNCF Sandbox) legitimate CNCF
  routes, tuna-os side-project routes (GitHub concurrency raise,
  AWS/Blacksmith/Depot/Vultr/Cloudflare), shared-farm accounting
  rules, ranked recommendations + application checklist.
- [docs/github-enterprise-and-oss-programs.md](https://github.com/tuna-os/ci/blob/main/docs/github-enterprise-and-oss-programs.md)
  — Enterprise route (+$17/mo at 1 seat for 500 vs 60 jobs),
  support-ticket concurrency raise, Secure Open Source Fund,
  free Copilot Pro, draft pitch (not submitted).
- [docs/enterprise-perks-for-ci.md](https://github.com/tuna-os/ci/blob/main/docs/enterprise-perks-for-ci.md)
  — post-upgrade (2026-12-17, $21/mo 1 seat): concurrency shows
  180 not documented 500, jobs not yet scaling past ~60,
  $300/mo compute pool → larger runners, cache-cap raises,
  ranked perks + support ticket #5167528 (submitted).
- [docs/self-hosted-bang-for-buck.md](https://github.com/tuna-os/ci/blob/main/docs/self-hosted-bang-for-buck.md)
  — ranked heavy workflows to move to bihar/karnataka ARC by
  wall-clock saved vs risk/effort, sampled job data 2026-12-17,
  experiment sequence (Android push lane first).
- [docs/local-cache-bihar.md](https://github.com/tuna-os/ci/blob/main/docs/local-cache-bihar.md) — local
  cache design so bihar's sporadic link is a non-issue:
  persistent cache PVCs under ephemeral runners, zot pull-through
  mirror, staging registry + async GHCR sync, warming, bandwidth
  fallback, eviction caps on 1.7 TB.

Policies, audits and runbooks:

- [slot-budget.md](https://github.com/tuna-os/ci/blob/main/docs/slot-budget.md): how many hosted jobs each repo may use
- [cache-strategy.md](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md): actions/cache or ORAS on GHCR
- [cache-key-fixes.md](https://github.com/tuna-os/ci/blob/main/docs/cache-key-fixes.md): cache key fixes and the ORAS pilot
- [flatpak-builder-pull.md](https://github.com/tuna-os/ci/blob/main/docs/flatpak-builder-pull.md): installer's Flatpak builder image pull time; slim image and cache measured, neither adopted
- [fanout-audit.md](https://github.com/tuna-os/ci/blob/main/docs/fanout-audit.md): job fan-out audit
- [workflow-consolidation.md](https://github.com/tuna-os/ci/blob/main/docs/workflow-consolidation.md): which workflows to merge
- [rerun-policy.md](https://github.com/tuna-os/ci/blob/main/docs/rerun-policy.md): when to rerun a job
- [schedule-policy.md](https://github.com/tuna-os/ci/blob/main/docs/schedule-policy.md): scheduled workflows; rollout: [schedule-rollout.md](https://github.com/tuna-os/ci/blob/main/docs/schedule-rollout.md)
- [timeout-policy.md](https://github.com/tuna-os/ci/blob/main/docs/timeout-policy.md): job timeouts
- [wait-polling.md](https://github.com/tuna-os/ci/blob/main/docs/wait-polling.md): jobs that wait on other jobs
- [main-cancel-superseded.md](https://github.com/tuna-os/ci/blob/main/docs/main-cancel-superseded.md): cancelling outdated runs on main
- [larger-runner-trial.md](https://github.com/tuna-os/ci/blob/main/docs/larger-runner-trial.md): larger GitHub runners: trial and decision
- [ci-wins-2026-12-18.md](https://github.com/tuna-os/ci/blob/main/docs/ci-wins-2026-12-18.md): speed-ups of 2026-12-18, before and after
- [org-settings.md](https://github.com/tuna-os/ci/blob/main/docs/org-settings.md): org Actions settings, runner groups and rulesets
- [aws-setup-commands.md](https://github.com/tuna-os/ci/blob/main/docs/aws-setup-commands.md): AWS setup from the command line
- [self-hosted-drain-plan.md](https://github.com/tuna-os/ci/blob/main/docs/self-hosted-drain-plan.md): superseded plan (2026-12-19) for moving work to the home runners
- [bihar-baked-runner.md](https://github.com/tuna-os/ci/blob/main/docs/bihar-baked-runner.md): runner image for bihar
- [bihar-android-experiment.md](https://github.com/tuna-os/ci/blob/main/docs/bihar-android-experiment.md): Android builds on bihar
- [bihar-zot-staging.md](https://github.com/tuna-os/ci/blob/main/docs/bihar-zot-staging.md): image mirror and staging registry on bihar
- [buzzsaw-snapshot.md](https://github.com/tuna-os/ci/blob/main/docs/buzzsaw-snapshot.md): the Buzzsaw snapshot workflow
- [0001-build-farm.md](https://github.com/tuna-os/ci/blob/main/docs/decisions/0001-build-farm.md): decision: build farm architecture
- [0002-arc-revive-vs-rebuild.md](https://github.com/tuna-os/ci/blob/main/docs/decisions/0002-arc-revive-vs-rebuild.md): decision: revive the home runners, not rebuild
