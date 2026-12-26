---
sidebar_position: 3
title: "CI best practices from large open-source orgs"
---

> Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (dated; supersedes
> stale figures in this dated research doc).

Research compiled 2026-12-17. Question from James: how do orgs that
burn enormous GitHub runner capacity — Homebrew, systemd, others —
maximize runners and avoid throttling? Distilled below with sources;
"applies" notes map each practice to tuna-os.

## The throttling reality

- GitHub's own limits doc warns: "You may be rate limited by GitHub
  Actions when you scale your usage," and limits are subject to
  change. Nominal plan concurrency (Team: 60 jobs) is a ceiling, not
  a guarantee of sustained throughput.
  [https://docs.github.com/en/actions/reference/limits](https://docs.github.com/en/actions/reference/limits)
- tuna-os observation (corrected 2026-12-17): the 60 is concurrent
  **jobs** and it saturates — screenshot 2026-12-17 12:27 EST shows
  All jobs usage 60/60, all Linux, active jobs 29–60+ min old;
  queues to 96 waiting. Muse's "~21" was active *runs* (matrix
  jobs fill the slots). James hypothesizes fair-use throttling on
  top of saturation; that is unproven. Phase-0 measurement must
  separate saturation, any fair-use enforcement, per-repo
  scheduling, and serialization in our own workflows (job-level
  concurrency, not run-level). Evidence: [evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md).
- Community reports describe queueing/abuse-review enforcement after
  usage spikes on public repos; standard hosted runners are free and
  unlimited in minutes on public repos, so enforcement shows up as
  queueing, not billing.
  [https://merginit.com/blog/20062026-free-cicd-comparison](https://merginit.com/blog/20062026-free-cicd-comparison)

**Applies:** plan around measured job-level saturation and queue
wait, not the nominal 60 alone; treat reducing hosted load
(self-hosting trusted work, cancelling superseded runs) as a way
to buy back headroom for fork PRs that must stay hosted.

## Homebrew: dispatch, don't flood

- Bottle builds are maintainer-dispatched (`dispatch-build-bottle`,
  `dispatch-rebottle`) with a per-formula concurrency group
  (`concurrency: bottle-${{ formula }}`), so rebuilds of the same
  formula serialize instead of duplicating, and heavy work starts
  when a human/bot decides, not on every push.
  [https://github.com/Homebrew/homebrew-core/blob/5474481a5618a9c363d707765b8e34bb37488eed/.github/workflows/dispatch-build-bottle.yml](https://github.com/Homebrew/homebrew-core/blob/5474481a5618a9c363d707765b8e34bb37488eed/.github/workflows/dispatch-build-bottle.yml)
- Runner selection is explicit per dispatch: hosted macOS/Linux
  labels or `linux-self-hosted-1`; a prepare job computes the runner
  matrix, build jobs run `brew test-bot`, upload happens in a
  separate cheap hosted job. Heavy and light work are split across
  runner classes deliberately.
  [https://docs.brew.sh/Bottles](https://docs.brew.sh/Bottles)
- Automation (autobump, automerge) opens/merges PRs, but the
  expensive build farm work is gated and batched by dispatch.

**Applies:** image/package builds should be dispatchable and
concurrency-grouped per artifact (one build per image at a time,
newest wins), with cheap orchestration on hosted runners and heavy
builds on self-hosted. Hive landing many PRs is our autobump
equivalent — the merge/build side needs the same gating discipline.

## systemd: hosted matrix, cancel aggressively, cache hard

- systemd's mkosi CI runs a large distro/arch matrix on standard
  hosted runners (`ubuntu-24.04`, `ubuntu-24.04-arm`) — no
  self-hosted fleet evident — with per-matrix-cell concurrency
  groups and `cancel-in-progress: true`, so a new push kills the
  superseded matrix instead of queueing behind it.
  [https://github.com/systemd/systemd/blob/main/.github/workflows/mkosi.yml](https://github.com/systemd/systemd/blob/main/.github/workflows/mkosi.yml)
- They fight the hosted runner's small disk directly (freeing space,
  btrfs loop image) — a sign hosted limits shape their workflow.
  [https://github.com/systemd/systemd/blob/main/.github/workflows/mkosi.yml](https://github.com/systemd/systemd/blob/main/.github/workflows/mkosi.yml)
- Actions are pinned by commit SHA, not floating tags (same file).

**Applies:** cancel-in-progress on every PR-triggered matrix is
table stakes we should verify org-wide. But systemd's workload
(compiles + boot tests) fits hosted runners better than bootc image
builds with huge layer caches; their disk workarounds are what
self-hosting avoids. Pin third-party actions by SHA in shared
workflows.

## Rust: tiered CI + rollups (batching)

- Three build tiers: small PR subset on every push, full "auto"
  suite on the merge commit via bors merge queue, and on-demand
  "try" builds. Main is never broken because the full suite runs
  pre-merge on the exact merge result.
  [https://rustc-dev-guide.rust-lang.org/tests/ci.html](https://rustc-dev-guide.rust-lang.org/tests/ci.html)
- Rollups batch many low-risk PRs into one full-suite run;
  risk labels (always/maybe/iffy/never) decide inclusion. With
  ~3-hour CI, rollups are how merge throughput scales.
  [https://forge.rust-lang.org/release/rollups.html](https://forge.rust-lang.org/release/rollups.html)

**Applies:** this is the Hive answer. Fast checks per PR, heavy
suites once in the merge queue, and batch/rollup low-risk Hive PRs
instead of full suites each. GitHub's native merge queue builds
every entry; batching may need queue configuration or a bot —
measure first.

## NixOS: separate PR CI from trusted build farm

- OfBorg builds/tests PRs and reports to GitHub; Hydra builds the
  official cache on trusted hardware only. Untrusted PR code never
  touches the signing/cache infrastructure.
  [https://blog.erethon.com/blog/2025/07/31/how-nixos-is-built/](https://blog.erethon.com/blog/2025/07/31/how-nixos-is-built/)
- Their GitHub Actions usage is lint/eval only (~$14.5k/mo covered
  by GitHub in Jul 2025); package building lives on their own farm
  (Hetzner dedicated), and staging branches consolidate
  large-rebuild changes to avoid farm churn.
  [https://discourse.nixos.org/t/transforming-global-software-distribution-with-nixpkgs/64989/19](https://discourse.nixos.org/t/transforming-global-software-distribution-with-nixpkgs/64989/19)

**Applies:** exactly our security line, at larger scale — hosted/
untrusted tier vs trusted self-hosted tier, with consolidation
branches for churn-heavy changes. Also validates Hetzner dedicated
as the default rented build-farm hardware.

## Chainguard: GitHub for source, own factory for builds

Researched 2026-12-17 at James's request. The headline: Chainguard
does **not** build its catalog on GitHub Actions. GitHub is source
control, PR flow, and lightweight presubmit; the heavy build farm
is their own Kubernetes "Factory." That is the NixOS OfBorg/Hydra
split again, at commercial scale — and it is how they avoid
saturating Actions entirely rather than optimizing within it.

Scale (their numbers, dated): Factory builds 30,000+ packages,
ships updates to 200+ per day, thousands of package updates per
week; 1,500–3,000+ container images rebuilt daily/nightly.
[https://www.chainguard.dev/unchained/this-shit-is-hard-shipping-upstream-releases-at-factory-scale](https://www.chainguard.dev/unchained/this-shit-is-hard-shipping-upstream-releases-at-factory-scale)
[https://www.chainguard.dev/docs/platform/factory/overview](https://www.chainguard.dev/docs/platform/factory/overview)
[https://www.chainguard.dev/docs/chainguard/containers/faq](https://www.chainguard.dev/docs/chainguard/containers/faq)
Their docs state it plainly: "We use GitHub for source code
management, but our builds themselves run on Kubernetes clusters
to provide the scaling and observability we require."
[https://www.chainguard.dev/docs/platform/factory/overview](https://www.chainguard.dev/docs/platform/factory/overview)

What still runs on GitHub Actions, and how:

- **Hosted runners, mostly standard.** Code search across
  chainguard-dev (2026-12-17) shows `ubuntu-latest` dominant,
  with occasional larger/ARM hosted labels
  (`ubuntu-latest-16-core`, `ubuntu-24.04-arm`) for specific
  jobs — selective larger runners, not a self-hosted fleet for
  public repos.
- **Reusable workflows/actions as a shared library.**
  [chainguard-dev/actions](https://github.com/chainguard-dev/actions)
  is their collection of reusable workflows and composite actions
  (setup-melange, apko-build, boilerplate, digestabot, …),
  versioned and consumed across repos — the same role bst-ci +
  this repo play for tuna-os.
- **harden-runner first step, egress block.** Their workflows
  start with `step-security/harden-runner` SHA-pinned,
  `egress-policy: block` with an explicit endpoint allowlist
  (e.g. only `api.github.com:443`, `github.com:443` for a job
  that only opens issues), least-privilege `permissions:` per
  job, and every third-party action pinned by full SHA with a
  version comment. Example:
  [https://github.com/chainguard-dev/edu/commit/da2ddf306f6ea7a86871ad2b8083324eff9b2988](https://github.com/chainguard-dev/edu/commit/da2ddf306f6ea7a86871ad2b8083324eff9b2988)
  Their own docs examples use `egress-policy: audit` as the
  starting point before block:
  [https://www.chainguard.dev/docs/chainguard/containers/custom-assembly/custom-assembly-gitops](https://www.chainguard.dev/docs/chainguard/containers/custom-assembly/custom-assembly-gitops)
- **octo-sts instead of PATs.** Their GitHub App exchanges an
  OIDC token for a short-lived, minimally-scoped GitHub token
  per a trust policy checked into `.github/chainguard/*.sts.yaml`
  (issuer + subject + permissions). Goal: eliminate PATs.
  [https://github.com/octo-sts/app](https://github.com/octo-sts/app)
  [https://www.chainguard.dev/unchained/the-end-of-github-pats-you-cant-leak-what-you-dont-have](https://www.chainguard.dev/unchained/the-end-of-github-pats-you-cant-leak-what-you-dont-have)
  Bot PRs (wolfictl package updates) are authored by
  `octo-sts[bot]` — no long-lived bot PAT.
  [https://github.com/wolfi-dev/os/pull/30149](https://github.com/wolfi-dev/os/pull/30149)
- **Bot-driven update flow.** `wolfictl update` detects upstream
  releases (GitHub / release-monitoring.org) and opens one PR
  per package update; merge triggers Factory build + dependent
  image rebuilds. Digestabot keeps digest pins current.
  [https://github.com/wolfi-dev/wolfictl](https://github.com/wolfi-dev/wolfictl)
- **Signing/provenance separated from builders.** SLSA Level 3:
  ephemeral dedicated build environments, provenance generated
  and signed by a trusted control plane (build runners cannot
  falsify it), signing keys never on build workers, SBOM +
  provenance attestation per artifact, cosign verification.
  [https://www.chainguard.dev/docs/compliance/slsa](https://www.chainguard.dev/docs/compliance/slsa)
- **Newer: hardened Actions catalog.** Chainguard Actions
  (beta) ships hardened drop-in replacements for popular
  marketplace actions, internally SHA/digest-pinned, with
  HARDENING.md reports. Commercial/beta — note, don't depend.
  [https://www.chainguard.dev/unchained/introducing-chainguard-actions](https://www.chainguard.dev/unchained/introducing-chainguard-actions)
  [https://www.chainguard.dev/docs/chainguard/actions](https://www.chainguard.dev/docs/chainguard/actions)

**Applies — steal these:**

1. **Keep heavy builds off the shared hosted pool.** Their
   answer to saturation is architectural: GitHub for source/PRs,
   own k8s farm for builds. Directly validates karnataka ARC +
   Konflux for trusted image/package work, hosted only for
   untrusted/lightweight.
2. **octo-sts (or GitHub App tokens) everywhere a PAT would
   go** — ARC registration, Hive/bot automation, cross-repo
   workflow dispatch, GHCR cache publishing. Short-lived,
   per-workflow scoped, trust policy in-repo. This is the
   token-security answer for self-hosted: a compromised runner
   leaks an hour-scoped token, not a PAT.
3. **harden-runner egress block on hosted jobs** (audit first,
   then block with allowlist), SHA-pin all actions, per-job
   least-privilege `permissions:`. Cheap, immediate, and it
   makes hosted fork-PR CI much safer. On self-hosted, the
   equivalent is namespace egress policy — same allowlist idea.
4. **Reusable workflow library with versions** (their
   chainguard-dev/actions ≈ our bst-ci + tuna-os/ci) so
   hardening (pinning, egress, permissions) is written once
   and inherited, not copy-pasted per repo.
5. **Signing keys off builders.** Provenance/SBOM attestation
   generated outside the build job; for tuna-os images, keep
   signing identity separate from karnataka runner pods
   (keyless cosign via OIDC where possible).

**Doesn't transfer:** Factory scale itself (30k packages,
daily rebuild of thousands of images, paid staff, DriftlessAF
reconciliation bots) — we need the shape, not the size.
Chainguard Actions catalog is beta/commercial. Their
per-package PR churn works because presubmit is cheap and
builds are off-Actions; copying the PR volume without the
farm would worsen our queue (cf. Hive).

## ARC / self-hosted fleet practice

- Ephemeral runners only: one job per fresh pod/VM, JIT
  registration, scale sets with min/max bounds, separate namespaces
  and runner groups per trust tier, no service-account token, no
  privileged/dockerd, egress allowlists.
  [http://dev.to/florient_4262fab5463a691/hardening-self-hosted-ci-runners-isolation-ephemerality-and-token-theft-in-pipelines-11in](http://dev.to/florient_4262fab5463a691/hardening-self-hosted-ci-runners-isolation-ephemerality-and-token-theft-in-pipelines-11in)
- GitHub's guidance: self-hosted runners should almost never serve
  public-repo fork PRs; autoscaling must be ephemeral. Authenticate
  ARC with a GitHub App, not a PAT. Pin runner images by digest.
  [https://angri-tech.org/en/blog/self-hosted-github-actions-runners-on-kubernetes-with-arc](https://angri-tech.org/en/blog/self-hosted-github-actions-runners-on-kubernetes-with-arc)
- Right-size tiers (small/medium/large labels) instead of one
  runner size; most jobs aren't CPU-bound.
  [https://github.com/robotijn/ctoc/blob/HEAD/skills/infrastructure/ci-runner-setup/SKILL.md](https://github.com/robotijn/ctoc/blob/HEAD/skills/infrastructure/ci-runner-setup/SKILL.md)

**Applies:** karnataka k3s + ARC scale sets per trust tier is the
standard shape; our phase plan already matches. Add: egress policy,
digest pinning, GitHub App auth from day one.

## Demand cuts that always pay

- `concurrency` + `cancel-in-progress` on PR workflows and, since
  2026-12-18 (#28), on main for verification-only workflows (never
  on publish/release/deploy; see
  [job-fanout.md](https://github.com/tuna-os/ci/blob/main/docs/job-fanout.md) item 9); path filters; don't pair unfiltered `push` with
  `pull_request` (double runs); heavy suite in merge queue only.
  [https://www.qovery.com/blog/speed-up-github-actions-ai-coding-agents](https://www.qovery.com/blog/speed-up-github-actions-ai-coding-agents)
- Actions cache is 10 GB/repo by default with 7-day eviction —
  image layer caches blow through it; use registry cache
  (BuildKit `type=registry`) or local disk on self-hosted.
  [https://infraforge.agency/problems/github-actions-slow/](https://infraforge.agency/problems/github-actions-slow/)
- Org Insights → Actions Performance Metrics gives queue/run time
  per workflow for up to 100 days with CSV export — free phase-0
  data source.
  [https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/viewing-insights-for-your-organization](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/viewing-insights-for-your-organization)

## Not applicable / caution

- Larger GitHub-hosted runners: paid even on public repos
  ([https://docs.github.com/en/actions/reference/runners/larger-runners](https://docs.github.com/en/actions/reference/runners/larger-runners)),
  and we currently have zero hosted-runner configurations
  (API check 2026-12-17, see [evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md)). Could suit a
  few heavy trusted jobs, but per-minute pricing loses to owned
  hardware at our volume; revisit only with measurement.
- Kubernetes Prow/TestGrid-scale infra: overkill for one org on
  GitHub Actions; ARC + merge queue covers it.
- Persistent (non-ephemeral) self-hosted runners: explicitly
  against current guidance; the old November ARC setup on
  karnataka must be checked for this before any revive.
