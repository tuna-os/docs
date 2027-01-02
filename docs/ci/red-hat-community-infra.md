---
sidebar_position: 27
title: "Red Hat community infrastructure — is there an application form?"
---

> Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (dated; supersedes
> stale figures in this dated research doc).

Researched 2026-12-17 at James's direction: "I really do wonder about
Red Hat's community infrastructure if there's any kind of application
form for that. I'm already trying to work on getting Konflux access,
but that's going through Fedora and is likely will take months."

**Short answer: no.** There is no public, self-serve application form
for general OSS projects to get Red Hat compute/CI/hosting, and no
public Konflux SaaS tenant signup. What exists is a set of narrower,
relationship- or ecosystem-gated paths. Several are usable *now* in
parallel with the Fedora Konflux conversation; none replaces the
60/60-saturated GitHub pool wholesale.

## Ranked paths (effort vs payoff)

| # | Path | What it offloads | Gate | Timeline |
|---|---|---|---|---|
| 1 | Packit-as-a-Service + Copr | RPM PR builds + tmt tests on Fedora infra | FAS account + allowlist | Days |
| 2 | Quay.io builders | Container image builds (public repos, free) | None — test limits | Hours to test |
| 3 | Testing Farm public ranch | bootc image smoke tests, x86_64/aarch64 | FAS CLA+1 or tft@redhat.com email | Days–weeks |
| 4 | CNCF ServiceDesk via Hive | Hive CI/credits (not tuna-os directly) | Sandbox eligibility (met) | Days–weeks |
| 5 | ROSI email | Free RHEL subs for project infra | Fedora-approved license | Days–weeks |
| 6 | Fedora Konflux tenant | bootc image + RPM pipelines — closest fit | Sponsor/CODEOWNERS + quota policy | Months (in flight) |
| 7 | CentOS AltImages SIG → CBS + CentOS CI | Signed RPMs (Stream), root/VM boot tests (Duffy) | SIG membership | Days–weeks to join |
| 8 | CommInfra/OSCI | CI builders/VMs precedent | "Project of interest to Red Hat" + warm intro | Weeks–months |
| 9 | Fedora Request for Resources | Formal resource ask | Fedora benefit + sponsor | Months |

Skip: Stream Zuul (RHEL merge gate, not tenant CI), OpenShift Prow
(components/operators only), Koji/Fedora CI (Fedora packages only),
Hummingbird factory (consume images, no tenant access), forming a new
CentOS SIG (overlap with Alternative Images + board sponsor cost),
Communishift (app hosting, not CI).

## 1. Packit-as-a-Service + Copr — fastest real offload

- Packit: install GitHub App, FAS account with GitHub Username field
  set (auto-verify or `/packit verify-fas`), `.packit.yaml` with
  `copr_build` + `tests` jobs. PR RPM builds run in Copr, tests in
  Testing Farm — real Fedora-infra compute, status reported on PR.
  [https://packit.dev/docs/guide](https://packit.dev/docs/guide) [https://packit.dev/docs/faq](https://packit.dev/docs/faq)
- Copr: "available for everybody" with FAS; signed DNF repos,
  x86_64/aarch64/EPEL/CentOS chroots, webhooks, group projects,
  50h max build timeout, high-performance builders (~8×, request for
  >2h builds). Licensing is the main gate (Fedora-acceptable, no
  proprietary downloads at build time).
  [https://docs.copr.fedorainfracloud.org/user_documentation.html](https://docs.copr.fedorainfracloud.org/user_documentation.html)
  [https://docs.copr.fedorainfracloud.org/user_documentation/powerful_builders.html](https://docs.copr.fedorainfracloud.org/user_documentation/powerful_builders.html)
- Precedent in-ecosystem: Universal Blue Coprs (`ublue-os/packages`,
  `staging`, `akmods`) feed Bluefin/Aurora.
  [https://docs.projectbluefin.io/blog/february-infrastructure-update/](https://docs.projectbluefin.io/blog/february-infrastructure-update/)
- Limit: RPM-shaped only. Does not build bootc images or run
  arbitrary Actions jobs.

## 2. Quay.io builders — test today

Free unlimited public repos; build triggers from GitHub; simultaneous
builds per user capped at an unpublished number; no matrix/tests/ISO
stage; multi-arch undocumented. Worth an afternoon wiring one desktop
Containerfile and measuring concurrency/timeout on a multi-GB bootc
image. [https://docs.projectquay.io/builders_and_image_automation.html](https://docs.projectquay.io/builders_and_image_automation.html)
[https://access.redhat.com/kb/quayio-help](https://access.redhat.com/kb/quayio-help)

## 3. Testing Farm public ranch

Open to Fedora/CentOS contributors/SIGs and projects Red Hat/Fedora/
CentOS maintains or co-maintains. Practical gate: FAS CLA+1
(`fedora-contributor` or `testing-farm` group) via Fedora SSO, else
email tft@redhat.com. tmt plans on provisioned systems, x86_64 +
aarch64, hardware requirements, machine reservation.
Image-mode/bootc support is real but MVP-grade (RFD5, 2024): boot a
prebuilt image-mode compose, `bootc switch` to your image, reboot,
test. Verify current composes after getting a token.
[https://docs.testing-farm.io/Testing%20Farm/0.1/onboarding.html](https://docs.testing-farm.io/Testing%20Farm/0.1/onboarding.html)
[https://docs.testing-farm.io/Testing%20Farm/0.1/rfd/rfd5-testing-image-mode.html](https://docs.testing-farm.io/Testing%20Farm/0.1/rfd/rfd5-testing-image-mode.html)

## 4. CNCF via Hive (parallel, documented)

Hive is CNCF Sandbox; CNCF services include CI/CD support and cloud
credits (AWS/GCP/Oracle/Akamai) for all projects via ServiceDesk.
For Hive's infra, not tuna-os — ask explicitly about scope; moving
Hive CI off GitHub still relieves shared pressure. See
[credits-and-free-compute.md](https://github.com/tuna-os/ci/blob/main/docs/credits-and-free-compute.md).
[https://contribute.cncf.io/resources/services/](https://contribute.cncf.io/resources/services/)

## 5. ROSI — free RHEL for project infrastructure

No-cost RHEL subscriptions for OSS project infrastructure incl. build
systems/CI, Fedora-approved license required. Email
rosi-program@redhat.com (public program address). Doesn't add
compute; removes subscription friction if self-hosting Konflux/
runners on RHEL.
[https://www.redhat.com/en/blog/extending-no-cost-red-hat-enterprise-linux-open-source-organizations](https://www.redhat.com/en/blog/extending-no-cost-red-hat-enterprise-linux-open-source-organizations)

## 6. Fedora Konflux — in flight, months is realistic

The community instance: UI [https://konflux-ci.fedoraproject.org](https://konflux-ci.fedoraproject.org),
GitOps tenants-config repo, FAS identity, images to Quay
`redhat-user-workloads/<tenant>/`. Tenants so far are Fedora teams
and Fedora-adjacent upstreams (bootc-tenant, CoreOS, Atomic
Desktops, Foreman, fedora-infra). **No published external-project
eligibility/quota policy** — onboarding mechanics are days–weeks
(tenant MR + CODEOWNERS + quota), so a months timeline is
sponsorship/quota/policy, not mechanics. Privileged runners for
bootc/atomic work were still WIP in May 2026 — ask explicitly.
Framing that works: Fedora bootc ecosystem value (Bluefin + tuna-os
as desktop downstreams validating Fedora bootc pipelines at scale),
concrete quota ask, support commitment. Venues: `#konflux:fedora.im`,
Konflux+Fedora SIG, containers-sig.
[https://communityblog.fedoraproject.org/onboarding-a-forgejo-hosted-project-to-fedora-konflux/](https://communityblog.fedoraproject.org/onboarding-a-forgejo-hosted-project-to-fedora-konflux/)
[https://discussion.fedoraproject.org/t/konflux-fedora-update-may-2025/154784](https://discussion.fedoraproject.org/t/konflux-fedora-update-may-2025/154784)
[https://github.com/konflux-ci/community/blob/main/sigs/fedora.md](https://github.com/konflux-ci/community/blob/main/sigs/fedora.md)
Formal escalation if stalled: Fedora Request for Resources
[https://fedoraproject.org/wiki/Request_For_Resources](https://fedoraproject.org/wiki/Request_For_Resources)

Upstream Konflux itself is software you run, not a public service:
[https://konflux-ci.dev/](https://konflux-ci.dev/) — Red Hat's offer is "build your own
factory," which is the karnataka trial already underway.

## 7. CentOS: join Alternative Images SIG

- CBS (Koji) builds signed RPMs + kiwi images, SIG members only
  (`sig-<name>` → build permission). No native bootc OCI path.
  [https://sig.centos.org/guide/cbs/](https://sig.centos.org/guide/cbs/)
- CentOS CI: OpenShift namespace + Jenkins + Duffy ephemeral VMs
  (root SSH, 6h sessions, quotas, no SLA) — suited to root/VM boot
  tests, not 60-parallel image builds. [https://sig.centos.org/guide/ci/](https://sig.centos.org/guide/ci/)
- Alternative Images SIG builds live desktop ISOs for Stream 9/10 and
  asked about bootc images in Nov 2024 — best fit; joining is days
  (account + intro + concrete proposal, e.g. bootc desktops on
  Stream 10). Forming a new SIG needs a board sponsor and hits
  overlap. [https://sig.centos.org/guide/create/](https://sig.centos.org/guide/create/)
  [https://wiki.centos.org/SpecialInterestGroup(2f)AltImages.html](https://wiki.centos.org/SpecialInterestGroup(2f)AltImages.html)
- Stream Zuul is the RHEL merge gate for dist-git only, not tenant
  CI. [https://docs.centos.org/centos-integration-sig/architecture/](https://docs.centos.org/centos-integration-sig/architecture/)

## 8. CommInfra / OSCI — relationship-based

"We are Red Hat engineers dedicated to providing infrastructure and
services to open source communities and projects of interest to Red
Hat… To work with us, join one of the many communities we participate
in directly." Services: Community Cage colo (RDU2), VMs with root,
OpenShift hosting, DNS/mail/web. Precedent includes CI builders
(Python CI, Fedora Atomic test nodes, Heptapod CI blade) — but every
tenant is a Red Hat-adjacent upstream. No form; `#openinfra` Libera
IRC, team alias comminfra@osci.io (publicly listed). Warm intro via
bootc/Bluefin/Hummingbird people is the realistic route.
[https://OSCI.io/](https://OSCI.io/) [https://OSCI.io/mission_and_services/](https://OSCI.io/mission_and_services/)
[https://OSCI.io/tenants/](https://OSCI.io/tenants/)

Red Hat OSPO (now Open Source and AI Program Office) lists
"community infrastructure" under its operate function but publishes
no intake process; sponsorship follows strategic alignment.
[https://redhatofficial.github.io/about.html](https://redhatofficial.github.io/about.html)

## Adjacency / who to talk to (roles, public)

- bootc: CNCF Sandbox since 2025-01-21, `bootc-dev` org, maintainers
  all Red Hat (lead Colin Walters), weekly calls, `#bootc-dev` CNCF
  Slack. They already hold a Fedora Konflux `bootc-tenant`.
  [https://bootc.dev/about/maintainers/](https://bootc.dev/about/maintainers/)
- Hummingbird: Red Hat Konflux-built hardened image catalog, now
  Fedora Hummingbird bootc OS; Bluefin already builds on it. Product
  owner Scott McCarty; Jorge Castro (Bluefin/Universal Blue) is the
  existing bridge. Bluefin + tuna-os together is the stronger
  tenant story. [https://hummingbird-project.io/_print/docs/using/](https://hummingbird-project.io/_print/docs/using/)
- Konflux+Fedora SIG explicitly wants downstream feedback — public
  venue to make the use case visible.

## Draft outlines (James submits; nothing submitted)

**Testing Farm onboarding email (tft@redhat.com)** — subject:
"Public ranch access for tuna-os/Bluefin bootc image testing".
Body: who (tuna-os bootc desktops, Bluefin maintainer, Hive CNCF
Sandbox), FAS username, what (tmt smoke tests booting desktop images
x86_64/aarch64, image-mode switch), expected volume, ask CLA+1/
testing-farm group help if needed.

**CommInfra intro (comminfra@osci.io / #openinfra)** — subject:
"CI builders for bootc desktop downstreams (tuna-os/Bluefin)".
Body: problem (60/60 GitHub jobs saturated steady-state), ecosystem
role (bootc desktops downstream of Fedora/Hummingbird), specific ask
(CI builder VMs/OpenShift namespace for image builds + boot tests),
what we bring (maintainer commitment, public results, upstream
feedback), sponsor references if any.

**Fedora Konflux tenant ask (#konflux:fedora.im / SIG)** — tenant
name, FAS identities, components (desktop images), quota ask with
measured baseline (link evidence.md), signing/release destination,
privileged-runner needs, support owner, Fedora-ecosystem framing.

**ROSI email (rosi-program@redhat.com)** — project, license,
infrastructure use (build/CI systems), subscription count ask.

## Timeline while Fedora Konflux takes months

Days: FAS hygiene → Packit/Copr offload; Quay builder test.
Days–weeks: Testing Farm token + smoke tests; CNCF ServiceDesk
(Hive); ROSI email; AltImages SIG intro.
Weeks–months: CommInfra warm intro; Fedora Konflux approval/quota.
In parallel regardless: owned karnataka+bihar farm (build-farm.md) —
community infra is overflow/validation, not base load.
