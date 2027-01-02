---
sidebar_position: 29
title: "Self-hosted runner plan (summary)"
---

> Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (dated; supersedes
> stale figures in this dated research doc).

Full plan with baseline data: **hanthor/dotfiles#498**
(`docs/src/cluster/ci-runners.md` + baseline JSON). This doc is the
coordination summary; update the full plan there or migrate it here
by decision in this repo.

Build farm architecture decision:
[decisions/0001-build-farm.md](https://github.com/tuna-os/ci/blob/main/docs/decisions/0001-build-farm.md).
ARC revive-vs-rebuild decision:
[decisions/0002-arc-revive-vs-rebuild.md](https://github.com/tuna-os/ci/blob/main/docs/decisions/0002-arc-revive-vs-rebuild.md).

## Why

- Hosted pool was **60 concurrent jobs and saturated** (60/60 on
  2026-12-17 12:27 EST; "~21" was active runs, not jobs), queues
  peak ~96 waiting, mostly fresh work — not stale runs. Fair-use
  throttling beyond saturation is a hypothesis to test, not a
  measured fact. Evidence: [evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md). Superseded
  later 2026-12-17: Enterprise upgrade raised the limit to 180 and
  bihar ARC went live — current state in [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md). Per-job speed on 4-vCPU hosted runners with cold
  cache and 14 GB disk is the other half of the pain
  (tuna-desktop `ci` median 45 min, p90 128 min).
- Owned hardware: karnataka 32c/128 GB + bihar 24t/64 GB
  (relocating to a good link week of 2026-12-22). One such box
  outperforms the hosted pool on wall-clock for heavy trusted jobs
  (warm cache, NVMe, KVM, all threads usable by one job).
- Pricing: [pricing.md](https://github.com/tuna-os/ci/blob/main/docs/pricing.md). Owned first; Hetzner/OVH if
  buying; AWS credits (application pending) for burst/experiments.

## Phases

- **Phase 0 — measure.** Per-job queue wait + runner-minutes
  instrumentation, ≥7-day baseline, saturation/fair-use
  characterization. (The November 2026 ARC scale sets were revived
  rather than rebuilt: bihar is live, karnataka is DiskPressure-
  blocked — see [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md).) See
  [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md).
- **Phase 1 — trusted-only on bihar first** (inverted
  2026-12-17, issue #16: bihar live with 1.7 TB free; karnataka
  DiskPressure-blocked). ARC ephemeral scale sets, kill switch,
  hosted fallback via label variable. Trusted = push to main,
  merge queue, internal branches, schedules. Pilots gate
  strictly to push on main, never fork PRs. Fork PRs stay
  hosted. Karnataka joins later, unprivileged only, after disk
  reclaim (James's call) and scratch &lt;70%.
- **Phase 2 — image builds + demand cuts.** Move heavy image/
  package builds self-hosted; concurrency/cancel-in-progress and
  path-filter audit org-wide; heavy suites merge-queue-only;
  rollup/batching for low-risk Hive PRs.
- **Phase 3 — fork PRs, only with VM isolation.** Throwaway-VM
  runners (fresh VM per job) before any untrusted code touches
  self-hosted capacity. Optional; hosted may remain right for forks.
- **Phase 4 — karnataka as second host + bihar relocation.**
  After bihar relocation/link re-measurement and karnataka disk
  reclaim; add scale sets, re-balance (karnataka manifests staged:
  [runners/karnataka/](https://github.com/tuna-os/ci/blob/main/runners/karnataka/README.md)). Separate clusters per
  host (James, 2026-12-17), ARC on both.

Each phase has a measurement gate: queue wait, runner-minutes, and
wall time before/after, recorded in this repo.

## Security line (non-negotiable)

Fork-PR code never runs on karnataka containers. Ephemeral runners
only, separate trust tiers/namespaces/runner groups, GitHub App
auth for ARC, pinned runner images, egress allowlists, no secrets
beyond job scope. Rationale and peer evidence:
[best-practices.md](https://github.com/tuna-os/ci/blob/main/docs/best-practices.md).

## Blockers (2026-12-17; current state in [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md))

- (Resolved 2026-12-17: bihar scale set moved into selected-
  repos `tuna-ci-bihar` group id 10 via helm; smoke run
  50151814975 success — see STATUS.md.)
- karnataka /var 96%, scratch 83%, ARC listeners Pending under
  DiskPressure — gentle cleanup only, aggressive reclaim is
  James's decision; CI storage on scratch, never root.
- (Resolved 2026-12-17: Muse SSH key installed on karnataka and
  bihar; access is no longer pending.)
