---
sidebar_position: 13
title: "Credits and free compute for runners"
---

> Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (dated; supersedes
> stale figures in this dated research doc).

Researched 2026-12-17. Question (James, voice call): multi-arch is
not a priority (ARM64 eventually); he is a CNCF maintainer, tuna-os
is a side project — can free compute/Kubernetes be obtained for
runners? Update same day: his CNCF project is **Hive Commons/Hive,
a CNCF Sandbox project** (accepted 2026-09-29), so eligibility is
assessed separately for Hive (legitimate CNCF infra request) and
tuna-os (side project), plus indirect/shared-farm options. James
also has an AWS credits application pending (reply expected within
weeks). **Nothing below has been applied for.**

Context: tuna-os saturates 60/60 GitHub-hosted jobs almost always
(Team-plan cap; see [evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md)); owned capacity is
karnataka (32c/128 GB) + bihar (24t/64 GB, relocating to a good link
week of 2026-12-22). Hive CI velocity is a stated goal, and Hive
deployments (reef/school) maintain tuna-os repos, so Hive-generated
work is part of tuna-os's CI load.

## Bottom line

1. **Hive can legitimately request CNCF compute today.** Sandbox
   projects are eligible for the CNCF service catalog: AWS/GCP/
   Oracle OCI/Akamai credits and expanded GitHub Actions capacity,
   via Service Desk. Guidance caps ~$3,000/mo (AWS/Oracle; OCI
   initially $5,000/mo). Hive reportedly already receives in-kind
   CNCF credits (Akamai/Linode for CI, Oracle OKE for the hub) —
   verify current allocations before asking for more.
2. **tuna-os alone cannot use CNCF credits.** Every CNCF program is
   project-gated; maintainer status does not transfer to a side
   project. Equinix Metal, historically the big free-bare-metal
   source, shut down 2026-06-30.
3. **A shared farm is legitimate only with separated accounting or
   explicit CNCF staff approval.** CNCF-funded capacity must run
   Hive work; tuna-os capacity must be funded separately (owned
   boxes, AWS OSS credits, Blacksmith OSS, paid). Shared *code*
   (ARC manifests, reusable workflows, measurement) is fine and
   desirable. Do not quietly run tuna-os jobs on CNCF credits.
4. **Cheapest tuna-os moves are GitHub-side:** support ticket to
   raise the 60-job concurrency cap (documented route, free), and
   price Enterprise (500 concurrent jobs; $21 vs $4/user/mo — cheap
   if seat count is small).
5. **Best tuna-os credit routes:** AWS Cloud Credits for Open
   Source (already applied/pending), Blacksmith OSS program (free
   managed runners, selective), Depot OSS discount (container-build
   cache fit), Vultr OSS credits ($500/yr starter, 100-star gate —
   tunaOS main repo was 67 stars 2026-12-16), Cloudflare Project
   Alexandria + Fastly Fast Forward (egress/cache, not compute),
   Oracle Always Free ARM node (2 OCPU/12 GB, halved June 2026).
6. **Dead ends:** DigitalOcean OSS credits (sunset Oct 2026),
   Azure OSS credits (closed to direct applications), GCP (no OSS
   credit program), Hetzner (no OSS program), BuildJet/Cirrus CI
   (shut down 2026), startup credit programs (require for-profit
   company; do not dress the project up as a startup).

## Hive (CNCF Sandbox) — legitimate routes

Hive Commons was accepted to CNCF Sandbox 2026-09-29
([https://www.cncf.io/projects/hive-commons/](https://www.cncf.io/projects/hive-commons/)). CNCF staff provide
shared services to graduated/incubating/sandbox projects; sandbox
is deprioritized for marketing, not excluded from infra
([https://contribute.cncf.io/resources/services/](https://contribute.cncf.io/resources/services/)).

| Route | What Hive gets | Route | Strings |
|---|---|---|---|
| CNCF cloud credits (AWS/GCP/OCI/Akamai) | Case-by-case; guidance ≤$3,000/mo AWS/Oracle, OCI initially ≤$5,000/mo. Pools: Oracle $3M/yr Ampere ARM, Akamai $1M/yr | Service Desk ticket: purpose, services, rough cost; 48h response target | 100% OSS code, no sensitive data, fair-use, revocable, usage reporting/publicity |
| CNCF GitHub partnership | Expanded hosted runner minutes; larger/ARC runners for projects in CNCF GitHub Enterprise | Service Desk ticket | Hive org/repo placement in CNCF GHE may be required — check onboarding state |
| OCI ARM runners | CNCF Infra provisions Ampere instances as self-hosted GHA runners (the Podman-farm pattern: CNCF self-hosted runners on donated Oracle credits) | Service Desk ticket with use/services/estimate | ARM64 — good for Hive (Go) CI and eventual tuna-os ARM, not x86_64 image builds |
| Person perks | Copilot Enterprise ($500/user/mo AI budget), Claude Ultra codes, Maintainer Summit | Service Desk (Program Management) | Scoped to CNCF-project work; not compute |

Sources: [https://contribute.cncf.io/resources/](https://contribute.cncf.io/resources/);
[https://www.cncf.io/blog/2024/02/02/oracle-oci-credits-are-now-available-to-cncf-projects-here-is-what-you-need-to-know/](https://www.cncf.io/blog/2024/02/02/oracle-oci-credits-are-now-available-to-cncf-projects-here-is-what-you-need-to-know/);
[https://www.cncf.io/blog/2026/06/15/improving-arm64-support-in-cncf-projects-with-oci-credits/](https://www.cncf.io/blog/2026/06/15/improving-arm64-support-in-cncf-projects-with-oci-credits/);
[https://www.cncf.io/blog/2025/11/05/akamai-builds-cloud-native-resilience-cloud-credits-to-power-cncf-projects/](https://www.cncf.io/blog/2025/11/05/akamai-builds-cloud-native-resilience-cloud-credits-to-power-cncf-projects/);
[https://servicedesk.cncf.io/](https://servicedesk.cncf.io/)

First step is inventory, not a new ask: Hive's own docs/reporting
indicate Akamai/Linode CI + Oracle OKE hub credits already flow.
Confirm amounts, burn, and whether Hive CI (hivecommons org +
tuna-os/hive fork) actually runs on them; an expansion request
with measured CI-velocity data is far stronger than a cold ask.

### Can tuna-os benefit indirectly?

Legitimate indirect benefits:

- **Hive CI off the shared pool:** Hive's own CI on CNCF-funded
  runners (Akamai x86, OCI ARM) proves the ARC/runner pattern and
  frees maintainer attention; it does not directly free tuna-os's
  60 slots (separate org), but Hive-generated PRs are a large part
  of tuna-os load, so faster Hive-side verification/rollups reduce
  tuna-os re-runs.
- **Shared infrastructure code:** one ARC scale-set design,
  reusable workflows, harden-runner/octo-sts patterns, measurement
  dashboards — developed once, deployed twice with separate
  funding/accounts/namespaces and per-org accounting.
- **Transparent ask:** if a single physical farm (karnataka/bihar
  or a cloud cluster) would serve both, disclose the split to CNCF
  staff and ask whether incidental/shared use with proportional
  accounting is acceptable. Their answer governs; assume no until
  they say yes.
- **Not legitimate:** running tuna-os image/package builds on
  CNCF-donated credits, or filing a Hive ticket whose real purpose
  is tuna-os capacity. Donor restrictions are explicit; misuse
  risks Hive's standing and James's goodwill.

## tuna-os alone (side project)

### GitHub itself — do first

- 60 concurrent jobs is exactly the **Team plan cap** (Free 20 /
  Pro 40 / Team 60 / Enterprise 500); public-repo minutes are free
  and unlimited — concurrency binds, not minutes. GitHub Support
  can raise concurrency limits on request:
  [https://docs.github.com/en/actions/reference/limits](https://docs.github.com/en/actions/reference/limits)
- **Enterprise** raises standard concurrency to 500; delta
  $17/user/mo over Team — verify seat count (org plan via API:
  Team, 1 seat, 2026-12-17) before assuming cost.
- Larger runners: paid even on public repos, separate 1,000-job
  pool, 16c $0.042/min, big SSDs — selective use for heaviest
  image jobs only:
  [https://docs.github.com/en/billing/reference/actions-runner-pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing)
- Fair-use: excessive hosted usage may be restricted; image builds
  are legitimate use, but 60/60 steady-state is the profile that
  attracts scrutiny. A concurrency-raise ticket doubles as notice
  of legitimate use. Self-hosted runners bypass the cap and are
  currently $0 (announced private-repo platform fee postponed
  indefinitely 2025-12-17; public repos never in scope).
- GitHub Secure Open Source Fund: $10,000/project + Azure credits,
  security-program strings (~15h education). Sponsors: funding
  channel, not compute. No free Team/Enterprise for OSS generally
  (nonprofits only).
- **Actions cache relief ask (#53).** There is no OSS cache credit
  program; 10GB/repo is included on every plan, and raising the cap is
  self-service at $0.07/GB-month beyond that. Sources (accessed
  2026-12-18): [Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions),
  [dependency caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching).
  Caps and budgets: [cache-strategy.md](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md#paid-cache-caps-53-2026-12-18).
  Status: drafted, not yet sent; James sends it under his account.
  Draft addition to ticket #5167528 (verbatim from
  [#53](https://github.com/tuna-os/ci/issues/53)):

  > Subject addition: Actions cache storage relief for open-source org on Enterprise
  >
  > Hello — following up on ticket #5167528 (tuna-os Enterprise, sole seat).
  >
  > We are an open-source organization (Linux desktop / bootc images; maintainer of Hive, a CNCF Sandbox project) that upgraded to GitHub Enterprise Cloud on 2026-12-17 primarily for Actions capacity. One remaining constraint is Actions cache: the included allowance is 10 GB per repository on every plan, and 19 of our repositories are at that cap (org total 2,418 caches / ~259 GB), causing silent LRU eviction and cache thrashing on large Rust/Flatpak/container builds.
  >
  > We understand we can self-serve a higher cap, billed at $0.07/GB-month beyond 10 GB. We are actively reducing waste (dedupe audit, registry-backed build cache, save-on-main conventions) and expect to cut total cache well under current levels. In the meantime, is there any open-source relief available — e.g. a higher included cache allowance per repository, a credit against the Actions Cache Storage SKU, or OSS program pricing — for a public open-source org on a single-seat Enterprise plan?
  >
  > Even a modest included increase (e.g. 20–25 GB/repo) or a small monthly cache credit would remove the thrashing on our largest repos while we finish the dedupe work. Happy to share the audit and measurements.
  >
  > Thank you,
  > James Reilly (hanthor), tuna-os

  GitHub reply:

### Runner vendors (OSS routes)

Paid managed overflow at 60 continuous jobs (~2.59M job-min/mo) is
expensive ($4.4k–$31k/mo depending on vendor); free tiers
(~3,000 min/mo) are negligible. Vendors make sense selectively or
if OSS sponsorship makes them free. Third-party/self-hosted runners
bypass the 60 cap.

| Vendor | OSS route | Notes |
|---|---|---|
| Blacksmith | Free runners for qualifying OSS (permissive license, active, community use); selective | Best shot at free managed overflow; bare-metal Firecracker, unlimited concurrency claimed, flex −40% for deferrable jobs. Check license mix first. [https://www.blacksmith.sh/pricing#oss](https://www.blacksmith.sh/pricing#oss) |
| Depot | OSS/nonprofit discount on request, size negotiated | Best container-build/cache fit for bootc; minutes at GitHub list price. [https://depot.dev/pricing](https://depot.dev/pricing) |
| RunsOn | Free license non-commercial/OSS; your AWS bill (spot ~$0.0017/min 4vCPU) | Pairs with AWS credits; AWS ops yours. [https://runs-on.com/pricing/](https://runs-on.com/pricing/) |
| Cirun | OSS plan $0, multi-cloud; your cloud bill | Smaller vendor; provisioning latency. [https://www.cirun.io/](https://www.cirun.io/) |
| Ubicloud | No OSS program; $2.50/mo credit | Cheapest paid overflow (~$0.0025/min 4vCPU Standard; opt out of Premium default); EU-only. [https://www.ubicloud.com/docs/about/pricing](https://www.ubicloud.com/docs/about/pricing) |
| Namespace | No OSS program found | Concurrency capped in vCPU (Business 160 &lt; 240 needed) — skip. |
| WarpBuild | No OSS program found | BYOC fee vs free licenses — skip. |
| Actuated | $150/mo first server + $125/additional; CNCF/Ampere sponsored program is CNCF-project-gated | Paid alternative to self-run ARC on karnataka+bihar ($275/mo both) with microVM isolation. |

BuildJet (shut down 2026-03-31) and Cirrus CI (shut down
2026-06-01) are dead — do not plan around them.

### Cloud OSS credits

| Program | Offer | tuna-os eligibility | Route |
|---|---|---|---|
| AWS Cloud Credits for Open Source | Discretionary promotional credits; 200+ projects since 2019; monthly issuance, none in December | ✅ OSI license, active, not vendor-dominated. **Application already pending** | Form to awsopensourcecredits@amazon.com. [https://aws.amazon.com/blogs/opensource/aws-cloud-credits-for-open-source-projects-affirming-our-commitment/](https://aws.amazon.com/blogs/opensource/aws-cloud-credits-for-open-source-projects-affirming-our-commitment/) |
| Vultr Open Source Credits | Starter $500/yr (100+ stars), Growth $2,500 (1k+), Flagship to $30k (10k+); bare metal/build farms explicitly covered | ⚠️ tunaOS 67 stars &lt; gate; apply on org-wide adoption evidence or after 100 stars | [https://discover.vultr.com/open-source-credits](https://discover.vultr.com/open-source-credits) |
| Cloudflare Project Alexandria | Annual credits: R2 storage for builds/artifacts, Workers/Pages, plan upgrade | ✅ non-profit-basis operation; payment method on file required | [https://www.cloudflare.com/lp/project-alexandria](https://www.cloudflare.com/lp/project-alexandria) |
| Fastly Fast Forward | Free CDN/edge/compute/security; amount unpublished | ⚠️ maturity bar unclear; for-profits excluded | [https://www.fastly.com/fast-forward](https://www.fastly.com/fast-forward) |
| Oracle Always Free | 2 OCPU/12 GB Ampere ARM permanent (halved June 2026; ignore 4/24 guides) + 200 GB block | ✅ anyone; card required; idle-reclaim + capacity risks | [https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) |
| GCP / Azure / DO / Hetzner OSS | — | ❌ no program / closed / sunset Oct 2026 / none | — |
| Startup programs (Activate, Google/Microsoft/OVH/Scaleway/Civo/Akamai Rise) | $1k–€100k headlines | ❌ require for-profit startup; several explicitly exclude nonprofits | — |

No program found requires a fiscal sponsor. Recurring gates: OSI
license, active maintenance, adoption evidence, logo attribution.

### Community build infra (Red Hat / Fedora / SUSE)

- **Fedora Konflux** (konflux-ci.fedoraproject.org): real community
  instance, tenant quotas, Quay output, multi-arch. No entitlement;
  tuna-os as Fedora-adjacent bootc downstream is a strong ask case.
  Quota at 60-job scale unknown. Moderate effort (GitOps tenant,
  `.tekton/` per repo). [https://communityblog.fedoraproject.org/onboarding-a-forgejo-hosted-project-to-fedora-konflux/](https://communityblog.fedoraproject.org/onboarding-a-forgejo-hosted-project-to-fedora-konflux/)
- **Fedora Copr:** free RPM builds for anyone with FAS; RPMs only —
  could drain package builds from the 60-job pool.
  [https://docs.copr.fedorainfracloud.org/koji_vs_copr.html](https://docs.copr.fedorainfracloud.org/koji_vs_copr.html)
- **Fedora Koji:** Fedora content/packagers only. ❌
- **openSUSE OBS:** free package/KIWI builds for anyone; wrong
  artifact type for bootc. [https://en.opensuse.org/openSUSE:Build_Service_FAQ](https://en.opensuse.org/openSUSE:Build_Service_FAQ)
- **Equinix Metal OSPP/CNCF CIL:** was >$2M/yr free bare metal;
  product sunset 2026-06-30. ❌
  [https://docs.equinix.com/goodbye-metal.md](https://docs.equinix.com/goodbye-metal.md)

### Fiscal hosting (money rail, not compute)

Open Source Collective (10% fee) and LFX Crowdfunding (0% fees)
can receive sponsorships and pay runner bills; neither confers
credits. Relevant only if a sponsor needs a nonprofit invoice
target. LF project hosting proper requires 1 LF member + 5 org
sponsors and asset transfer — unrealistic. CNCF Sandbox for tuna-os
itself is a poor fit (Apache-2.0 requirement vs GPL desktop
aggregation; distro ≠ cloud-native component; trademark/domain
transfer) — not a runner strategy.
[https://oscollective.org/projects/](https://oscollective.org/projects/);
[https://crowdfunding.linuxfoundation.org/for-projects](https://crowdfunding.linuxfoundation.org/for-projects)

## Ranked recommendations (expected value / effort)

1. **GitHub Support concurrency-raise ticket** (free, documented) +
   verify Enterprise seat math. James personally (org owner).
2. **Hive CNCF inventory + expansion ask:** confirm existing
   Akamai/Oracle allocations and burn; file Service Desk ticket
   for Hive CI capacity (Akamai x86 + OCI ARM runners) with
   measured CI-velocity data; ask explicitly about shared-farm
   accounting rules. James personally (maintainer of record).
3. **Blacksmith OSS application** (check license mix first) and
   **Depot OSS discount ask** — free/discounted managed overflow.
4. **AWS OSS credits:** already pending; January issuance cycle.
   If awarded, pair with RunsOn/Cirun free licenses + spot for
   cheapest overflow; budget egress.
5. **Cloudflare Alexandria + Fastly Fast Forward** for R2/CDN
   egress (artifact distribution), parallel track.
6. **Fedora Konflux tenant ask + Copr for RPMs** — community
   goodwill route, bootc-shaped.
7. **Vultr OSS** when a repo crosses 100 stars (or apply now on
   adoption evidence); **Oracle Always Free** ARM node opportunistically.
8. Owned karnataka+bihar ARC farm remains the base load regardless
   (see [runner-plan.md](https://github.com/tuna-os/ci/blob/main/docs/runner-plan.md),
   [build-farm.md](https://github.com/tuna-os/ci/blob/main/docs/build-farm.md)); credits are overflow/burst,
   not a substitute, because amounts are discretionary and revocable.

## Application checklist

James personally (identity/owner/maintainer of record):

- [ ] GitHub Support ticket: concurrency raise, cite legitimate
      OSS image-build load, 60/60 steady-state evidence.
- [ ] Verify org seat count; decide Enterprise vs Team.
- [ ] CNCF Service Desk: confirm Hive Akamai/Oracle allocations;
      file Hive CI expansion ticket; ask shared-farm accounting.
- [ ] Sign/submit any application requiring owner attestation
      (AWS follow-up, Blacksmith, Depot, Cloudflare payment method).
- [ ] Fedora Konflux/Copr: FAS account actions, community ask.

Muse can prepare (drafts, evidence, forms filled to review):

- [ ] Evidence pack: queue saturation, baseline runner-minutes,
      Hive CI velocity measurements, adoption metrics.
- [ ] Draft applications/tickets for James to review and send.
- [ ] License-mix audit across tuna-os repos (Blacksmith gate).
- [ ] ARC/shared-farm design with per-org accounting separation.
- [ ] Track deadlines/renewals (Vultr annual, credits expiry).

**No applications have been submitted by Muse.**
