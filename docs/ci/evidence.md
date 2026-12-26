---
sidebar_position: 15
title: "Evidence index"
---

> Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (dated; supersedes
> stale figures in this dated research doc).

Dated index of every source behind the numbers and claims in this
repo, filed 2026-12-17 at James's direction ("file and publish all
your research with links to evidence so we don't have to dig this up
again"). Add new evidence here as it lands; never re-gather what is
already linked.

## Concurrency: 60 jobs, saturated (correction, 2026-12-17)

- James, voice call 2026-12-17: tuna-os org has **60 concurrent
  GitHub-hosted jobs**; settings page:
  [https://github.com/organizations/tuna-os/settings/actions/hosted-runners](https://github.com/organizations/tuna-os/settings/actions/hosted-runners)
- Screenshot by James, 2026-12-17 12:27 EST (recorded here in text;
  image not committed): **All jobs usage 60/60, all Linux**
  (Windows 0, macOS 0). Active jobs listed in progress 29–60+ min,
  e.g. gtk-office-suite "Publish Flatpaks / soak / matrix",
  tuna-desktop "ci / journey" (ubuntu-26.04), escape-hatch
  "E2E nightly", tunaOS "Image installer / e2e", "Build Icefish",
  tromso "Build Tromso (Multi-Runner)". Page note: "To increase
  your concurrency limit, upgrade your GitHub plan."
- Correction: Muse's earlier "~21 effective concurrency" was
  **active runs**, not jobs. Matrix jobs within ~21 runs fill all
  60 job slots; the pool genuinely saturates. James, 2026-12-17 (later same call): "I literally do use all 60 at once almost all the time. This is the reason why I have waiting jobs." Saturation is steady-state, not burst-only; earlier burst/under-use framing was wrong.
- Fair-use throttling on top of saturation: James's hypothesis,
  **unproven**. GitHub does warn usage may be rate limited:
  [https://docs.github.com/en/actions/reference/limits](https://docs.github.com/en/actions/reference/limits)
  Phase-0 measurement (issue #1, #2) must separate saturation from
  any throttling at job level.
- API observations, 2026-12-17 (gh CLI, org tuna-os):
  - `GET /orgs/tuna-os/actions/hosted-runners` → `total_count: 0`
    (zero larger/custom hosted-runner configurations; the standard
    pool above is separate).
  - `GET /orgs/tuna-os/actions/runners` → `total_count: 0` at that
    check (zero self-hosted runners registered then). Superseded
    later 2026-12-17: bihar ARC scale set live (ephemeral runners
    register only for jobs, so idle still lists zero) — see
    [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md).
  - Runner groups exist: `Default` (all), `tuna-desktop-karnataka`
    (selected).
  - Org plan via API: Team, 1 seat.
- Standard hosted runner spec (4 vCPU / 16 GB / 14 GB SSD, free
  minutes on public repos):
  [https://docs.github.com/en/actions/reference/runners/github-hosted-runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)
  Larger runners (paid even on public repos):
  [https://docs.github.com/en/actions/reference/runners/larger-runners](https://docs.github.com/en/actions/reference/runners/larger-runners)

## Queue surveys (2026-12-10 → 2026-12-17)

Methodology: no org-level runs endpoint exists (404s), so survey is
per-repo: list tuna-os repos pushed in last 30 days (~63), for each
list runs in queued/waiting/pending/in_progress, fetch jobs for
not-yet-started runs. Zero jobs + old = phantom (Dec-7 cluster,
9 runs, hold no runners, refuse cancel); has jobs = real waiting.
Dead = head branch deleted or all PRs closed; only verified-dead
runs >1 h are cancelled (never in-progress, never tunaOS image
pipeline). Watch runs every 30 min since 2026-12-10 at James's
request; raw survey JSON retained in maintainer workspace
(`~/workspace/goals/tuna-os-ci-queue-watch/hidden_files/survey_*.json`),
counts logged per check. Two private GHSA repos 404 every survey
(62/63 repos surveyed) — counts exclude them.

Dated readings (real waiting / phantom):

- 2026-12-11 14:52 EST: burst draining 179 → 44 waiting, 20 active,
  oldest real wait 1.9 h.
- 2026-12-13 22:22 EST: **97 waiting** (oldest tunaos-packages
  Package Factory 10.18 h); 53 by 22:52; **0 by 2026-12-14 02:22**.
- 2026-12-16: 52 waiting 12:46 → **96 waiting 15:22** (84 &lt;1 h
  old, mostly fresh) → 19 at 19:22 → **0 at 2026-12-17 00:22** and
  04:22. Verified-dead sweep 2026-12-16 (>30 min): killed 1 of 34;
  zero superseded PR runs — queue is fresh distinct work, not stale.
- 2026-12-17: 33 waiting 10:52 → **66 waiting 11:22** (17 active,
  9 phantom; tromso Build started after 9.5 h) → 40 waiting 11:52
  (12 active; oldest 10.5 h tromso Build, protected pipeline).
- Top waiting consumers across surveys: tunaOS (Image installer,
  Ratchet, Live Overlay Artifacts), gtk-office-suite (Render
  parity, CI, Mandelbrot), spindle (Matrix compliance,
  Performance), tuna-desktop `ci`, escape-hatch Prose, Tavern
  actions-security, tunaos-packages.
- `runs-on` census (code search, tuna-os, 2026-12-17): mostly
  `ubuntu-latest` / `ubuntu-24.04` / `ubuntu-26.04` / `ubuntu-slim`;
  a handful of `self-hosted` references, none registered.

## Baseline run data (7 days)

- Full plan + raw data: **hanthor/dotfiles PR #498**
  [https://github.com/hanthor/dotfiles/pull/498](https://github.com/hanthor/dotfiles/pull/498)
  (`docs/src/cluster/ci-runners.md`,
  `docs/src/cluster/ci-runners-baseline-2026-12-17.json`, 614 KB,
  all 2,335 sampled runs + methodology/limits).
- Summary: 2,335 completed runs since 2026-12-10, 8 repos, capped
  300/repo; ~49,000 min/week summed wall time ≈ 117
  runner-hours/day. Heaviest tuna-desktop ~16,147 min (`ci` n=232,
  median 45 min, p90 128 min), then tunaos-packages ~9,331,
  tuna-mail ~7,091, escape-hatch ~5,584, gtk-office-suite ~3,657,
  spindle ~3,206, tunaOS ~2,473, Tavern ~630.
- Limits (stated in baseline): run-level queue wait unmeasurable
  from `run_started_at` (only 15/2,335 >1 min, max 455 min);
  wall time ≠ runner-minutes; 300-cap biases busy repos recent.
  Per-job instrumentation is phase 0 (issue #1).
- Free cross-check: Org Insights Actions Performance Metrics
  (queue/run time per workflow, ≤100 days, CSV):
  [https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/viewing-insights-for-your-organization](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/viewing-insights-for-your-organization)

## Pricing (checked 2026-12-17)

Full report with every source link:
[pricing-full-2026-12-17.md](https://github.com/tuna-os/ci/blob/main/docs/pricing-full-2026-12-17.md);
summary [pricing.md](https://github.com/tuna-os/ci/blob/main/docs/pricing.md). Headlines: Hetzner AX102
€259/mo, AX162 €614/mo, CCX53 €453/mo; OVH RISE-L €199.99/mo;
AWS c7i.8xlarge $1,042/mo on-demand + $80/TB gp3 + $0.09/GB egress,
no nested KVM except metal ~$7,193/mo, Graviton arm64. AWS credits
application pending (James, reply expected within a couple weeks
of 2026-12-17); burn ~$1,120/mo per always-on c7i.8xlarge+1 TB.
Hetzner/OVH raised prices during 2026 — older figures online stale;
re-check before ordering.

## Best practices (researched 2026-12-17)

Full notes with per-claim links: [best-practices.md](https://github.com/tuna-os/ci/blob/main/docs/best-practices.md).
Sources: Homebrew dispatch-build-bottle workflow + docs, systemd
mkosi workflow, Rust CI tiers/rollups, NixOS OfBorg/Hydra split,
ARC hardening guidance, GitHub limits/cache docs. Top findings:
dispatch+concurrency-group heavy builds (Homebrew); cancel-in-
progress per matrix cell (systemd); tiered CI + rollup batching
(Rust — the Hive throughput answer); untrusted PR CI vs trusted
build farm split (NixOS); ephemeral ARC scale sets, trust tiers,
GitHub App auth; Actions cache 10 GB/repo cap → registry/local
cache for image layers.

Chainguard addendum (researched 2026-12-17, James's request;
full notes in best-practices.md § Chainguard): GitHub for source
management, builds on own Kubernetes Factory (30,000+ packages,
200+ updates/day, 1,500–3,000+ images rebuilt daily) —
[https://www.chainguard.dev/docs/platform/factory/overview](https://www.chainguard.dev/docs/platform/factory/overview),
[https://www.chainguard.dev/unchained/this-shit-is-hard-shipping-upstream-releases-at-factory-scale](https://www.chainguard.dev/unchained/this-shit-is-hard-shipping-upstream-releases-at-factory-scale),
[https://www.chainguard.dev/docs/chainguard/containers/faq](https://www.chainguard.dev/docs/chainguard/containers/faq).
Reusable workflows: [https://github.com/chainguard-dev/actions](https://github.com/chainguard-dev/actions).
harden-runner egress-block + SHA pinning example:
[https://github.com/chainguard-dev/edu/commit/da2ddf306f6ea7a86871ad2b8083324eff9b2988](https://github.com/chainguard-dev/edu/commit/da2ddf306f6ea7a86871ad2b8083324eff9b2988).
octo-sts (OIDC→short-lived GitHub token, eliminate PATs):
[https://github.com/octo-sts/app](https://github.com/octo-sts/app),
[https://www.chainguard.dev/unchained/the-end-of-github-pats-you-cant-leak-what-you-dont-have](https://www.chainguard.dev/unchained/the-end-of-github-pats-you-cant-leak-what-you-dont-have);
bot PRs authored by octo-sts[bot]:
[https://github.com/wolfi-dev/os/pull/30149](https://github.com/wolfi-dev/os/pull/30149). wolfictl update
bot: [https://github.com/wolfi-dev/wolfictl](https://github.com/wolfi-dev/wolfictl). SLSA L3, signing
keys off builders: [https://www.chainguard.dev/docs/compliance/slsa](https://www.chainguard.dev/docs/compliance/slsa).
Hosted-runner label usage verified by code search across
chainguard-dev 2026-12-17 (ubuntu-latest dominant, occasional
16-core/ARM larger runners).

## Fleet / plan context (2026-12-17)

- karnataka: Framework Desktop, 32c/128 GB, k3s, hosts active
  Hives + Konflux; root disk last read 90% (2026-12-14), CI
  storage must use scratch NVMe. bihar: i7-13700K 24t/64 GB behind
  ~3 Mbps bridge; James relocates it to karnataka's link week of
  2026-12-22 (physical-access window; also SSH key install +
  disk check + `~/ghcr-token.txt` placement). Punjab killed
  2026-12-16, do not restore.
- Phased plan: [runner-plan.md](https://github.com/tuna-os/ci/blob/main/docs/runner-plan.md) (summary) +
  dotfiles PR #498 (full). Security line: fork-PR code never on
  karnataka containers; trusted-only phase 1; VM isolation before
  any fork work self-hosted.
- Related repos: [tuna-os/.github](https://github.com/tuna-os/.github)
  (org profile/guidance), [tuna-os/bst-ci](https://github.com/tuna-os/bst-ci)
  (BuildStream reusable workflows).
- Issues in this repo: #1 phase-0 measurement, #2 saturation/
  fair-use characterization, #3 ARC revive-vs-rebuild, #4 reusable
  workflow consolidation + demand cuts, #5 org settings as code,
  #6 job fan-out audit (see [job-fanout.md](https://github.com/tuna-os/ci/blob/main/docs/job-fanout.md)).

## Build farm research (2026-12-17)

James: 60/60 jobs used almost all the time (steady-state
saturation, correction above); asked for Kubernetes build farm
options incl. Podman's testing farm. Full comparison +
recommendation: [build-farm.md](https://github.com/tuna-os/ci/blob/main/docs/build-farm.md). Key sources:
Cirrus shutdown [https://cirruslabs.org/](https://cirruslabs.org/); Podman 2019 BYOC
rationale [https://podman.io/blogs/2019/03/18/CI3](https://podman.io/blogs/2019/03/18/CI3); current
Podman CI [https://github.com/podman-container-tools/podman/blob/main/.github/workflows/ci.yml](https://github.com/podman-container-tools/podman/blob/main/.github/workflows/ci.yml);
CNCF runner platform [https://github.com/cncf/automation](https://github.com/cncf/automation);
Red Hat Testing Farm onboarding/bootc
[https://docs.testing-farm.io/Testing%20Farm/0.1/onboarding.html](https://docs.testing-farm.io/Testing%20Farm/0.1/onboarding.html)
[https://docs.testing-farm.io/Testing%20Farm/0.1/rfd/rfd5-testing-image-mode.html](https://docs.testing-farm.io/Testing%20Farm/0.1/rfd/rfd5-testing-image-mode.html);
ARC [https://docs.github.com/en/actions/reference/runners/self-hosted-runners](https://docs.github.com/en/actions/reference/runners/self-hosted-runners);
Konflux provenance
[https://developers.redhat.com/articles/2025/05/15/how-we-use-software-provenance-red-hat](https://developers.redhat.com/articles/2025/05/15/how-we-use-software-provenance-red-hat);
Buildkite pricing/fork limits
[https://buildkite.com/resources/comparison/buildkite-vs-dagger/](https://buildkite.com/resources/comparison/buildkite-vs-dagger/)
[https://buildkite.com/docs/pipelines/migration/run-github-actions-workflows/security](https://buildkite.com/docs/pipelines/migration/run-github-actions-workflows/security);
Zuul gating [https://www.zuulci.org/docs/zuul/latest/_sources/gating.rst.txt](https://www.zuulci.org/docs/zuul/latest/_sources/gating.rst.txt);
Prow Tide [https://docs.prow.k8s.io/docs/components/core/tide/_print/](https://docs.prow.k8s.io/docs/components/core/tide/_print/).

## Credits and free compute (2026-12-17)

James: CNCF maintainer, tuna-os side project, ARM64 eventually;
update same day: his CNCF project is Hive Commons/Hive, CNCF
Sandbox accepted 2026-09-29
[https://www.cncf.io/projects/hive-commons/](https://www.cncf.io/projects/hive-commons/). Full assessment,
ranked recommendations, application checklist:
[credits-and-free-compute.md](https://github.com/tuna-os/ci/blob/main/docs/credits-and-free-compute.md).
Key sources: CNCF services catalog (sandbox eligible, credits
AWS/GCP/OCI/Akamai, ≤$3k/mo guidance)
[https://contribute.cncf.io/resources/services/](https://contribute.cncf.io/resources/services/)
[https://contribute.cncf.io/resources/](https://contribute.cncf.io/resources/); OCI ARM credits/runners
[https://www.cncf.io/blog/2026/06/15/improving-arm64-support-in-cncf-projects-with-oci-credits/](https://www.cncf.io/blog/2026/06/15/improving-arm64-support-in-cncf-projects-with-oci-credits/);
Akamai $1M/yr [https://www.cncf.io/blog/2025/11/05/akamai-builds-cloud-native-resilience-cloud-credits-to-power-cncf-projects/](https://www.cncf.io/blog/2025/11/05/akamai-builds-cloud-native-resilience-cloud-credits-to-power-cncf-projects/);
Equinix Metal sunset 2026-06-30
[https://docs.equinix.com/goodbye-metal.md](https://docs.equinix.com/goodbye-metal.md); GitHub concurrency
caps Team 60/Enterprise 500, support can raise
[https://docs.github.com/en/actions/reference/limits](https://docs.github.com/en/actions/reference/limits); AWS OSS
credits (application pending, no December issuance)
[https://aws.amazon.com/blogs/opensource/aws-cloud-credits-for-open-source-projects-affirming-our-commitment/](https://aws.amazon.com/blogs/opensource/aws-cloud-credits-for-open-source-projects-affirming-our-commitment/);
Blacksmith OSS [https://www.blacksmith.sh/pricing#oss](https://www.blacksmith.sh/pricing#oss); Depot OSS
discount [https://depot.dev/pricing](https://depot.dev/pricing); Vultr OSS ($500/yr, 100-star
gate; tunaOS 67 stars 2026-12-16)
[https://discover.vultr.com/open-source-credits](https://discover.vultr.com/open-source-credits); Cloudflare
Alexandria [https://www.cloudflare.com/lp/project-alexandria](https://www.cloudflare.com/lp/project-alexandria);
Oracle Always Free halved to 2 OCPU/12 GB June 2026
[https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm);
Fedora Konflux [https://communityblog.fedoraproject.org/onboarding-a-forgejo-hosted-project-to-fedora-konflux/](https://communityblog.fedoraproject.org/onboarding-a-forgejo-hosted-project-to-fedora-konflux/);
Copr [https://docs.copr.fedorainfracloud.org/koji_vs_copr.html](https://docs.copr.fedorainfracloud.org/koji_vs_copr.html).
Dead ends verified: DigitalOcean OSS sunset Oct 2026, Azure OSS
closed, BuildJet/Cirrus shut down 2026. No applications submitted.

## Red Hat community infrastructure (2026-12-17)

James asked whether Red Hat community infrastructure has an
application form; he is pursuing Konflux access via Fedora and
expects months. Finding: **no public application form** for Red Hat
compute/CI, no public Konflux SaaS tenant signup. Full ranked
assessment: [red-hat-community-infra.md](https://github.com/tuna-os/ci/blob/main/docs/red-hat-community-infra.md).
Key sources: CommInfra/OSCI (relationship-based, "projects of
interest to Red Hat") [https://OSCI.io/](https://OSCI.io/)
[https://OSCI.io/mission_and_services/](https://OSCI.io/mission_and_services/) [https://OSCI.io/tenants/](https://OSCI.io/tenants/);
ROSI free RHEL for project infra, rosi-program@redhat.com
[https://www.redhat.com/en/blog/extending-no-cost-red-hat-enterprise-linux-open-source-organizations](https://www.redhat.com/en/blog/extending-no-cost-red-hat-enterprise-linux-open-source-organizations);
Fedora Konflux onboarding (GitOps tenants, no external eligibility
policy published)
[https://communityblog.fedoraproject.org/onboarding-a-forgejo-hosted-project-to-fedora-konflux/](https://communityblog.fedoraproject.org/onboarding-a-forgejo-hosted-project-to-fedora-konflux/)
[https://discussion.fedoraproject.org/t/konflux-fedora-update-may-2025/154784](https://discussion.fedoraproject.org/t/konflux-fedora-update-may-2025/154784);
Packit-as-a-Service [https://packit.dev/docs/guide](https://packit.dev/docs/guide); Copr
[https://docs.copr.fedorainfracloud.org/user_documentation.html](https://docs.copr.fedorainfracloud.org/user_documentation.html);
Testing Farm public ranch (FAS CLA+1 or tft@redhat.com)
[https://docs.testing-farm.io/Testing%20Farm/0.1/onboarding.html](https://docs.testing-farm.io/Testing%20Farm/0.1/onboarding.html);
Quay.io builders (free public, unpublished concurrency cap)
[https://docs.projectquay.io/builders_and_image_automation.html](https://docs.projectquay.io/builders_and_image_automation.html);
CentOS CBS/CI/SIGs [https://sig.centos.org/guide/cbs/](https://sig.centos.org/guide/cbs/)
[https://sig.centos.org/guide/ci/](https://sig.centos.org/guide/ci/) [https://sig.centos.org/guide/create/](https://sig.centos.org/guide/create/);
Fedora Request for Resources
[https://fedoraproject.org/wiki/Request_For_Resources](https://fedoraproject.org/wiki/Request_For_Resources); bootc
maintainers/adjacency [https://bootc.dev/about/maintainers/](https://bootc.dev/about/maintainers/).
No applications submitted; draft outlines in the doc.

## GitHub Enterprise / OSS programs (2026-12-17)

James asked whether GitHub would be more generous via an
application/Enterprise route. Full assessment + draft pitch
(not submitted): [github-enterprise-and-oss-programs.md]
(github-enterprise-and-oss-programs.md). Key sources:
concurrency by plan Free 20/Team 60/Enterprise 500, larger
runners 1,000, Support can raise on ticket
[https://docs.github.com/en/actions/reference/limits](https://docs.github.com/en/actions/reference/limits);
plans, no OSS tier, public-repo standard runners free
[https://docs.github.com/en/get-started/learning-about-github/githubs-plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans);
Secure Open Source Fund $10k rolling
[https://github.com/open-source/github-secure-open-source-fund](https://github.com/open-source/github-secure-open-source-fund);
free Copilot Pro maintainers
[https://docs.github.com/en/copilot/how-tos/copilot-on-github/set-up-copilot/enable-copilot/set-up-for-teachers-and-os-maintainers](https://docs.github.com/en/copilot/how-tos/copilot-on-github/set-up-copilot/enable-copilot/set-up-for-teachers-and-os-maintainers);
fair-use/excessive-usage terms
[https://docs.github.com/api/article?pathname=/en/site-policy/github-terms/github-terms-for-additional-products-and-features](https://docs.github.com/api/article?pathname=/en/site-policy/github-terms/github-terms-for-additional-products-and-features);
per-user seat billing (members + private-repo outside
collaborators; public-repo collaborators free)
[https://docs.github.com/en/enterprise-server@3.12/billing/managing-the-plan-for-your-github-account/about-per-user-pricing](https://docs.github.com/en/enterprise-server@3.12/billing/managing-the-plan-for-your-github-account/about-per-user-pricing);
Rust external runners (Canonical/IBM donated)
[https://forge.rust-lang.org/infra/docs/external-ci-runners.html](https://forge.rust-lang.org/infra/docs/external-ci-runners.html);
ASF Actions caps (policed, not subsidized)
[https://infra.apache.org/github-actions-policy.html](https://infra.apache.org/github-actions-policy.html).
Math: Enterprise at 1 seat +$17/mo vs Team for 500 vs 60 jobs.

## Enterprise perks for CI (2026-12-17, post-upgrade)

Full assessment: [enterprise-perks-for-ci.md]
(enterprise-perks-for-ci.md). Upgrade verified: plan enterprise,
1 seat, $9.87 prorated charge, UI concurrency 60/180.
Key sources: concurrency limits + Support raise + rate limits
[https://docs.github.com/en/actions/reference/limits](https://docs.github.com/en/actions/reference/limits);
included compute pool $300 Enterprise/$18 Team, larger runners
billed public, cache 10 GB included
[https://docs.github.com/en/billing/concepts/product-billing/github-actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions);
runner pricing [https://docs.github.com/en/billing/reference/actions-runner-pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing);
larger runner sizes/custom images/static IPs/fair-use throttle
[https://docs.github.com/en/actions/reference/runners/larger-runners](https://docs.github.com/en/actions/reference/runners/larger-runners);
standard public runner 4c/16GB/14GB
[https://docs.github.com/en/actions/reference/runners/github-hosted-runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners);
cache limit raise to 10,000 GB, $0.07/GB-month, retention
[https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching);
merge queue public org repos
[https://docs.github.com/en/enterprise-cloud@latest/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue](https://docs.github.com/en/enterprise-cloud@latest/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue);
GHAS add-on pricing [https://github.com/pricing/calculator](https://github.com/pricing/calculator);
Copilot $0-seat account-team-only
[https://docs.github.com/en/copilot/get-started/whats-changing-with-github-enterprise-and-copilot](https://docs.github.com/en/copilot/get-started/whats-changing-with-github-enterprise-and-copilot);
plan changes immediate
[https://docs.github.com/en/enterprise-cloud@latest/billing/concepts/impact-of-plan-changes](https://docs.github.com/en/enterprise-cloud@latest/billing/concepts/impact-of-plan-changes);
180-cap precedent, Support "removed" but ceiling unchanged
[https://github.com/orgs/community/discussions/212713](https://github.com/orgs/community/discussions/212713);
trial UI /500 but ~7 jobs ran
[https://github.com/orgs/community/discussions/213433](https://github.com/orgs/community/discussions/213433);
concurrency-group pending status
[https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency).
API surveys 2026-12-17 13:07 EST (71 repos: 20 runs active,
35 jobs running, 54 queued) and ~13:12 EST (17 repos: 29 jobs
in_progress, 47 same-day queued runs, 1 pending, 1 waiting).
Support ticket drafted in doc; submitted 2026-12-17 as #5167528 (see STATUS.md).

## Local cache bihar (2026-12-17)

Bihar smoke: runner image pull 451 MB/66 s (~55 Mbps GHCR);
link historically ~3 Mbps sustained NanoStation bridge,
relocation week of 2026-12-22. ARC template/volume values
[https://github.com/actions/actions-runner-controller/blob/5347e2c2c80fbc45be7390eab117e861d30776d1/charts/gha-runner-scale-set/values.yaml](https://github.com/actions/actions-runner-controller/blob/5347e2c2c80fbc45be7390eab117e861d30776d1/charts/gha-runner-scale-set/values.yaml);
zot onDemand pull-through + retention
[https://zotregistry.dev/v2.1.8/articles/mirroring/](https://zotregistry.dev/v2.1.8/articles/mirroring/);
buildah --layers/--cache-from/--cache-to/zstd:chunked
[https://docs.podman.io/en/latest/markdown/podman-build.1.html](https://docs.podman.io/en/latest/markdown/podman-build.1.html).
Design: docs/local-cache-bihar.md.
