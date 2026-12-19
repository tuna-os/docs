---
sidebar_position: 4
title: "build farm"
---

> Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (dated; supersedes
> stale figures in this dated research doc).

Filed 2026-12-17. James: "I literally do use all 60 at once almost
all the time. This is the reason why I have waiting jobs." / "So I
guess we need to just have a Kubernetes build farm. I'm not sure if
our Kubernetes build farm would be GitHub Actions or something
else." / "Podman also has this testing farm thing. Maybe that's
something we would look into or build."

## The constraint that decides this

The 60-job hosted pool is saturated almost always (steady state,
not bursts — earlier burst/under-use framing was wrong, corrected
in [pricing.md](https://github.com/tuna-os/ci/blob/main/docs/pricing.md) and [evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md)).
But karnataka (32c/128 GB, also hosting Hives + Konflux) + bihar
(24t/64 GB) is ~56 threads total. No farm software creates 60
concurrent heavy jobs on that hardware: at 4 vCPU/job ≈ 12–14
concurrent, at 2 vCPU ≈ 24.

So a build farm wins on, in order:

1. **Job speed** — more cores/RAM per job, warm local caches and
   registry, fast NVMe, KVM/root capability hosted runners lack.
2. **Queue control** — priority we set: release image builds >
   merge queue > Hive PR tests, instead of one FIFO pool where
   lint starves image builds.
3. **Freeing hosted slots** for what must stay hosted: fork PRs
   (security line: fork code never on karnataka containers) and
   light checks.

It does not win on raw slot count. Pair any farm with demand cuts
([job-fanout.md](https://github.com/tuna-os/ci/blob/main/docs/job-fanout.md): consolidate small jobs,
max-parallel caps, cancel superseded, path filters) and shared
caches, or the queue just relocates from GitHub to k3s.

## Podman's "testing farm" — what it actually was/is

Three different things get conflated:

1. **Historical Podman CI farm (2018–~2026): dead.** Cirrus CI
   orchestrating ephemeral VMs in Podman's own GCP/AWS accounts
   (bring-your-own-cloud), plus persistent Mac workers. Cirrus
   shut down 2026-06-01 (team joined OpenAI); Podman no longer
   uses it. [https://cirruslabs.org/](https://cirruslabs.org/)
   Podman's 2019 rationale (root/rootless, real kernels, systemd,
   nested virt — things shared CI containers can't give):
   [https://podman.io/blogs/2019/03/18/CI3](https://podman.io/blogs/2019/03/18/CI3)
2. **Current Podman CI: GitHub Actions + CNCF self-hosted runners
   + Lima VM per test job.** Big runner labels
   (`cncf-ubuntu-16-64-x86` etc.), path filtering,
   cancel-in-progress, prebaked qcow2 test images booted fresh
   per job, VM images cached in a bucket local to the runners
   (GitHub cache's 10 GB cap is useless for >5 GB images).
   CNCF's platform: ARC + ephemeral VMs on donated Oracle Cloud
   credits, ~70 projects.
   [https://github.com/podman-container-tools/podman/blob/main/.github/workflows/ci.yml](https://github.com/podman-container-tools/podman/blob/main/.github/workflows/ci.yml)
   [https://github.com/cncf/automation](https://github.com/cncf/automation)
3. **Red Hat Testing Farm: still live, possibly usable.** tmt-based
   testing-as-a-service; public ranch x86_64 + aarch64 on AWS,
   free to eligible Fedora/CentOS/RH-adjacent projects; supports
   Fedora image-mode/bootc provisioning. Worth one eligibility
   check for tuna-os VM boot tests.
   [https://docs.testing-farm.io/Testing%20Farm/0.1/onboarding.html](https://docs.testing-farm.io/Testing%20Farm/0.1/onboarding.html)
   [https://docs.testing-farm.io/Testing%20Farm/0.1/rfd/rfd5-testing-image-mode.html](https://docs.testing-farm.io/Testing%20Farm/0.1/rfd/rfd5-testing-image-mode.html)

(`podman farm build` is a CLI feature for native multi-arch
builds over SSH — a build dispatcher, not CI. Useful later if
an arm node exists:
[https://docs.podman.io/en/latest/_sources/markdown/podman-farm-build.1.md.txt](https://docs.podman.io/en/latest/_sources/markdown/podman-farm-build.1.md.txt))

Transferable lessons: don't build on Cirrus, copy what Podman
migrated *to* (Actions control plane, big self-hosted runners,
ephemeral VM per job, prebaked versioned test images);
co-locate image cache with runners; cut work (path filters,
gating jobs) before adding capacity; separate pools by trust/
capability; persistent/semi-persistent hosts are operational
toil — prefer ephemeral. Economics don't transfer: Podman's farm
was subsidized by Red Hat cloud accounts, now CNCF/Oracle
credits. Multi-arch: Podman never solved ppc64le/s390x upstream;
aarch64 came from real cloud arm hardware, not emulation.

## Options compared

| Option | GH checks | Merge queue | Fork isolation | Cache | Signing/SBOM | Ops (1 maintainer) | Cost | Migration |
|---|---|---|---|---|---|---|---|---|
| **ARC** (Actions on k3s) | Native | Native GH | Ephemeral pod/job; forks stay hosted | DIY local registry/sccache | cosign + GH attestations (DIY steps) | Low–med | $0 (self-hosted fee postponed) | `runs-on:` change |
| **Konflux/Tekton** | PaC GitHub App | None native | Hermetic network-off, tenant ns | Hermeto prefetch; layer cache weak | **Best: cosign, SLSA L3, SBOM, policy** | **High** | $0 Apache-2.0 | Tekton YAML rewrite |
| **Buildkite** | GitHub App | `merge_group` support | GHA-compat rejects fork PRs | Persistent agents, mirrors | Enterprise-only SLSA; cosign DIY | **Lowest** (SaaS control plane) | ~$65–125/mo est. | pipeline.yml rewrite |
| **Woodpecker** | Webhooks/status | None | Approval + no secrets to PRs by default | DIY | DIY | Low | $0 Apache-2.0 | Full rewrite, fewer features |
| **Zuul** | GitHub driver | **Best: speculative gating** | Single-use nodes | DIY | DIY | **Very high** (ZK+SQL+Nodepool+Ansible) | $0 | Full rewrite, new paradigm |
| **Prow** | Native automation | Tide batch merge | `/ok-to-test` | DIY | DIY | **Very high** (~8 services) | $0 | Full rewrite |
| Cirrus CI | — | — | — | — | — | — | **Shut down 2026-06-01** | Eliminated |
| Hydra | No PR gating | None | Nix sandbox | **Best model: content-addressed** | Nix signing | High, NixOS-only | $0 | Re-platform to Nix |

Key sources: ARC is GitHub's recommended k8s scale-set
implementation, ephemeral one-job runners
[https://docs.github.com/en/actions/reference/runners/self-hosted-runners](https://docs.github.com/en/actions/reference/runners/self-hosted-runners);
DinD container mode needs privileged sidecar — keep privileged
pods off karnataka (Hives), use kubernetes container mode +
daemonless builders there
[https://docs.github.com/en/enterprise-server@3.22/actions/how-tos/manage-runners/use-actions-runner-controller/deploy-runner-scale-sets](https://docs.github.com/en/enterprise-server@3.22/actions/how-tos/manage-runners/use-actions-runner-controller/deploy-runner-scale-sets);
GitHub's announced $0.002/min self-hosted fee postponed, $0 today
(policy risk, monitor); native merge queue needs `merge_group`
trigger
[https://docs.github.com/en/enterprise-cloud@latest/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue](https://docs.github.com/en/enterprise-cloud@latest/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue);
Konflux provenance/SLSA
[https://developers.redhat.com/articles/2025/05/15/how-we-use-software-provenance-red-hat](https://developers.redhat.com/articles/2025/05/15/how-we-use-software-provenance-red-hat),
install burden
[https://konflux-ci.dev/konflux-ci/docs/installation/install-release/](https://konflux-ci.dev/konflux-ci/docs/installation/install-release/);
Buildkite pricing (verify "active user" counting with Hive agents)
[https://buildkite.com/resources/comparison/buildkite-vs-dagger/](https://buildkite.com/resources/comparison/buildkite-vs-dagger/),
fork rejection in GHA-compat
[https://buildkite.com/docs/pipelines/migration/run-github-actions-workflows/security](https://buildkite.com/docs/pipelines/migration/run-github-actions-workflows/security);
Zuul gating
[https://www.zuulci.org/docs/zuul/latest/_sources/gating.rst.txt](https://www.zuulci.org/docs/zuul/latest/_sources/gating.rst.txt);
Prow Tide [https://docs.prow.k8s.io/docs/components/core/tide/_print/](https://docs.prow.k8s.io/docs/components/core/tide/_print/);
Woodpecker k8s backend
[https://woodpecker-ci.org/docs/administration/configuration/backends/kubernetes](https://woodpecker-ci.org/docs/administration/configuration/backends/kubernetes);
Cirrus shutdown [https://cirruslabs.org/](https://cirruslabs.org/); Hydra
[https://github.com/NixOS/hydra](https://github.com/NixOS/hydra).

## Recommendation: Actions front door, farm behind it

Chainguard shape (see [best-practices.md](https://github.com/tuna-os/ci/blob/main/docs/best-practices.md)),
three lanes:

1. **Fork PRs + light checks → GitHub-hosted.** Unchanged,
   respects the isolation line, free on public repos.
2. **Trusted heavy work → ARC scale sets on k3s** (push to main,
   `merge_group`, same-repo PRs, scheduled image/RPM/BuildStream
   builds), split by privilege:
   + kubernetes container mode (unprivileged, daemonless
     Buildah/BuildKit) on karnataka for test suites;
   + privileged DinD / root / KVM work only on bihar
     (sacrificial, no Hives, egress-restricted) or throwaway VMs;
   + separate scale sets with `maxRunners` caps as priority:
     release builds > merge queue > PR tests. Queue control is
     the actual product.
3. **Konflux: keep narrow, prove or kill.** Release artifacts
   only, if it clears James's faster/more-resilient/more-efficient
   bar once GHCR cache token lands (SSH access resolved 2026-12-17; trial
   cohort stalled since 2026-12-15, cache unverified — that is
   the data point). Its SLSA L3/SBOM output is the one capability
   ARC doesn't match natively; fallback is cosign + GitHub
   artifact attestations in release workflows.
4. **Native merge queue on** for busiest repos regardless of
   runner choice — free speculative gating.
5. **Testing Farm public ranch:** one eligibility check for VM
   boot tests / aarch64; tmt `how: bootc` provisioner as local
   boot-test harness either way.

Not Buildkite as primary (best product, lowest ops, but org-wide
pipeline rewrite, fork rejection, per-agent fees taxing the
concurrency we want, unverified active-user billing with Hive
agents). Revisit if ARC queue fairness/ops hurts in practice or
hosted arm64 is needed regularly. Not Zuul/Prow (ops burden
incompatible with 1 maintainer + agents), not Woodpecker
(rewrite for less than ARC).

## Phased migration, measurement gates

+ **Phase 0 — measure** (issue #1): per-job queue wait,
  slot-minutes, jobs/run by workflow; baseline already in
  [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md). Gate: baseline published.
+ **Phase 1 — ARC trusted lane** on **bihar first** (inverted
  2026-12-17, issue #16: bihar is live, 1.7 TB free, runner
  group restricted; karnataka is DiskPressure-blocked). Migrate
  top slot consumers first (tunaOS image builds, tuna-mail)
  via `runs-on:` label, push-to-main only for pilots. Gate:
  queue wait + wall time before/after; hosted occupancy drops.
+ **Phase 2 — demand cuts + merge queue**: fan-out audit
  (issue #6), max-parallel caps, consolidation, `merge_group`
  on busiest repos. Gate: slot-minutes per merged PR down.
+ **Phase 3 — karnataka revival + VM lane**: revive karnataka
  scale sets (unprivileged kubernetes mode only) after `/var`
  reclaim and scratch capped below 70% (aggressive cleanup is
  James's call); bihar relocation + link re-measure; throwaway-VM
  runners for root/KVM tests. Gate: VM boot tests off hosted, no
  privileged pods on karnataka.
+ **Phase 4 — Konflux prove-or-kill + Testing Farm eligibility**
  decision with data. Gate: James's faster/resilient/efficient
  verdict recorded in this repo.

Open decisions for James: core cap for CI vs his work/Hives/
Konflux on karnataka; Buildkite trial yes/no; whether release
signing must be SLSA L3 (Konflux) or L2-ish attestations suffice.
Multi-arch is not a priority (arm64 eventually, James 2026-12-17)
— don't let it drive the farm choice. James is a CNCF maintainer
(tuna-os is a side project) and asked whether free compute /
Kubernetes credits are obtainable for runners (cf. CNCF's donated
Oracle credits for its projects) — eligibility to investigate;
AWS credits application also pending.
