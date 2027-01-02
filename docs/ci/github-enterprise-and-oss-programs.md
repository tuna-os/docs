---
sidebar_position: 18
title: "GitHub Enterprise route and OSS programs (2026-12-17)"
---

> **SUPERSEDED 2026-12-17:** tuna-os upgraded to Enterprise the
> same day (180 concurrent jobs shown, ticket #5167528 filed,
> 113 jobs running 15:22 EST). Current state:
> [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md). This doc is the pre-upgrade
> research snapshot; its recommendations were acted on.

Question (James, voice 2026-12-17): would GitHub be more generous
if he applies for something — Enterprise route, project could
impress them? Context: tuna-os org on Team plan, 1 seat (API),
60 concurrent jobs saturated almost always (60/60 screenshot
2026-12-17 12:27 EST), ~70 repos, bootc desktop distro,
Hive Commons/Hive CNCF Sandbox, Project Bluefin maintainer,
IndiaFOSS co-chair. Related: [credits-and-free-compute.md](https://github.com/tuna-os/ci/blob/main/docs/credits-and-free-compute.md),
[evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md).

## Short answer

There is no "free Enterprise for OSS" program to apply to.
But the Enterprise route is still probably the cheapest capacity
lever available, for a boring reason: at 1 seat, Enterprise
costs $21/mo vs Team $4/mo — **+$17/mo for 500 concurrent jobs
instead of 60** (8.3×). And before paying anything, GitHub's
own limits doc says Support **can** raise job concurrency on a
ticket — free, and exactly the kind of ask where the project
story plus measured saturation evidence helps. Do both, in
that order: support ticket first (ask for raise and/or OSS
Enterprise sponsorship), pay the $17 if they say no.

Separately, two real GitHub programs are worth applying to,
neither of which is about runner capacity directly:
Secure Open Source Fund ($10k + Azure credits, rolling) and
free Copilot Pro for maintainers (automatic, just check).
GitHub Accelerator appears dormant (last cohort 2024).

## 1. GitHub OSS / maintainer programs

- **No free Team/Enterprise for OSS orgs.** GitHub's plans doc
  lists Free/Team/Enterprise with no OSS tier; public repos
  already get free standard-runner Actions minutes on every
  plan, which is GitHub's main OSS subsidy — but concurrency
  is capped by plan (see §2). Sources:
  [https://docs.github.com/en/get-started/learning-about-github/githubs-plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)
- **GitHub Secure Open Source Fund** — $10,000/project
  ($6k during 3-week security program, $2k at 6- and 12-month
  check-ins), paid via Sponsors, plus Azure credits and
  Security Lab mentorship. Rolling applications, individual
  maintainer or team ≤2, clear license + traction + governance
  required, ~15–20h commitment. 138 projects / $1.38M reported
  Feb 2026. This is a genuine "impress them" application and
  the security framing fits an OS distro (signing, provenance,
  supply chain). Sources:
  [https://github.com/open-source/github-secure-open-source-fund](https://github.com/open-source/github-secure-open-source-fund)
  [https://blog.github.com/open-source/maintainers/securing-the-supply-chain-at-scale-starting-with-71-important-open-source-projects/](https://blog.github.com/open-source/maintainers/securing-the-supply-chain-at-scale-starting-with-71-important-open-source-projects/)
- **Free Copilot Pro for maintainers** of popular OSS repos —
  no application, GitHub detects eligibility, re-evaluates
  monthly, no published threshold. James should just check
  Copilot settings. Source:
  [https://docs.github.com/en/copilot/how-tos/copilot-on-github/set-up-copilot/enable-copilot/set-up-for-teachers-and-os-maintainers](https://docs.github.com/en/copilot/how-tos/copilot-on-github/set-up-copilot/enable-copilot/set-up-for-teachers-and-os-maintainers)
- **GitHub Accelerator** — 10-week cohort, $20k (2023) then
  $40k AI-focused (2024, 11 projects). No cohort announced
  since; applications closed. Monitor, don't plan on it.
  Sources: [https://github.com/orgs/community/discussions/68410](https://github.com/orgs/community/discussions/68410)
- **GitHub Sponsors** — funding marketplace, 0% fee from
  personal accounts, up to 6% from orgs; Matching Fund closed
  2022. Worth having a profile/tiers as the payment rail for
  any fund above, not a capacity lever itself.
- **Maintainer Month / Maintainer Community** — May event,
  partner perks (compute credits from partners in 2026, e.g.
  Daytona $100), private maintainer community with feature
  previews. Visibility/networking value; joining the Maintainer
  Community is a cheap way to get in front of GitHub's OSS team
  before/with the support ask. Sources:
  [https://maintainermonth.github.com/](https://maintainermonth.github.com/)
  [https://github.com/github/maintainermonth](https://github.com/github/maintainermonth)
- **Social impact / Open Source Friday** — storytelling and
  community programs, no infrastructure benefit found.

## 2. Concurrency limits, larger runners, fair use

Standard GitHub-hosted runners, concurrent jobs by plan
(GitHub limits doc, checked 2026-12-17):

| Plan | Concurrent jobs | macOS subset |
| --- | --- | --- |
| Free | 20 | 5 |
| Pro | 40 | 5 |
| Team | 60 | 5 |
| Enterprise | 500 | 50 |
| Larger runners (Team/Enterprise) | 1,000 | 5 / 50 |

Source: [https://docs.github.com/en/actions/reference/limits](https://docs.github.com/en/actions/reference/limits)

Key lines from that doc: "GitHub Support **can** increase job
concurrency limits for GitHub Actions. To request an increase,
submit a support ticket." Larger-runner per-runner concurrency
is set at runner creation.

- **Public repos:** standard runners free (minutes), larger
  runners billed per minute even in public repos
  (Linux x64: 4-core $0.012/min, 8-core $0.022, 16-core $0.042,
  32-core $0.082; standard 2-core $0.006 private-repo rate).
  Larger runners are Team/Enterprise only and count against a
  separate 1,000-job concurrency pool. At tuna-os volume
  (~117 runner-hours/day floor measured under saturation),
  larger runners as base load would be thousands $/mo —
  selective use for single heavy jobs only.
- **Included compute** (private repos): Free $12/mo, Team
  $18/mo, Enterprise Cloud $300/mo. Mostly irrelevant for
  public tuna-os repos except larger-runner draw-down.
- **Fair use:** GitHub Terms (Additional Products) reserve
  restriction for "excessive usage in public repositories" and
  disproportionate burden; misuse can mean job termination or
  restricted hosted-runner access. tuna-os use is legitimate
  production/testing/publication of the project itself, but
  60/60 steady-state is exactly the profile that could attract
  a fair-use conversation — another reason to open the dialogue
  proactively via support ticket rather than be flagged.
  Source: [https://docs.github.com/api/article?pathname=/en/site-policy/github-terms/github-terms-for-additional-products-and-features](https://docs.github.com/api/article?pathname=/en/site-policy/github-terms/github-terms-for-additional-products-and-features)
- Self-hosted runners currently unmetered (announced
  $0.002/min platform charge postponed, no new date) — ARC
  farm remains free on GitHub's bill.

## 3. Enterprise cost math at 1 seat

List prices (checked Dec 2026): Team $4/user/mo,
Enterprise from $21/user/mo.

- **1 seat: $21 vs $4 = +$17/mo (+$204/yr) for 60 → 500
  concurrent jobs**, macOS 5 → 50, $300/mo included compute,
  50 GB Packages, Enterprise Support, SAML/SCIM, audit log
  API, data residency, GHAS purchasable (not included),
  Copilot access included for licensed users (usage-metered).
- **Seat risk:** billed seats = org members + outside
  collaborators on private/internal repos + dormant members +
  pending invitations (non-EMU). Outside collaborators on
  *public* repos don't consume seats; fork contributors never
  do. So Hive contributors only cost seats if made org members
  or given private-repo access. Discipline: keep org membership
  tiny (James + bots?), use public-repo collaborator access
  freely. Each extra member is +$21/mo on Enterprise vs +$4
  on Team — at ~10 members the delta is $170/mo, still cheap
  vs hardware; at 50 it's $850/mo and worth re-evaluating.
  Source: [https://docs.github.com/en/enterprise-server@3.12/billing/managing-the-plan-for-your-github-account/about-per-user-pricing](https://docs.github.com/en/enterprise-server@3.12/billing/managing-the-plan-for-your-github-account/about-per-user-pricing)
- Caveats: Enterprise price is "starting at"/first-12-months
  framing in some listings; confirm renewal price before
  committing. Enterprise Cloud vs Server: Cloud is the one
  with hosted-runner concurrency; Server is self-hosted GitHub.
- Compare: one Hetzner AX102 is €259/mo (see pricing.md).
  Enterprise upgrade is ~15× cheaper than one dedicated box
  and removes the queue ceiling entirely — but jobs still run
  on slow 4-vCPU hosted runners with cold cache and 14 GB
  disk, so per-job wall time doesn't improve. It's a
  complement to the farm, not a substitute: Enterprise for
  slot abundance + fork/light work, karnataka/bihar ARC for
  heavy trusted jobs. It also de-risks the farm timeline —
  queue pain stops while ARC is built.

## 4. How large OSS orgs got capacity

No evidence found of GitHub granting bespoke concurrency
sponsorship to Homebrew/systemd/Rust/NixOS; the pattern is
self-hosted/sponsored hardware, not plan generosity:

- **Rust:** mainly GitHub Actions hosted; self-hosted/external
  runners for unsupported targets, including Canonical- and
  IBM-provided runners (s390x, ppc64le, armhf) — corporate
  hardware donation, not GitHub grants.
  [https://forge.rust-lang.org/infra/docs/external-ci-runners.html](https://forge.rust-lang.org/infra/docs/external-ci-runners.html)
- **LLVM:** hosted + self-hosted sets; macOS arm64 runners
  provided by Apple. [https://llvm.org/docs/GitHubActionsRunners.html](https://llvm.org/docs/GitHubActionsRunners.html)
- **Homebrew / systemd / NixOS:** dispatch + self-hosted /
  own farm (see best-practices.md, build-farm.md) — capacity
  solved architecturally.
- **Apache Software Foundation:** the cautionary tale —
  GitHub asked ASF to constrain Actions use; ASF policy caps
  workflow concurrency ≤20 and weekly minutes per project.
  Big-org hosted usage is policed, not subsidized.
  [https://infra.apache.org/github-actions-policy.html](https://infra.apache.org/github-actions-policy.html)

Conclusion: don't expect a secret OSS Enterprise tier.
Expect: support-ticket raise possible, Enterprise cheap at
low seat count, funds (Secure OSS) competitive but real.

## 5. Draft pitch (do not submit — James reviews)

### 5a. Support ticket: concurrency raise / OSS sponsorship

Subject: Concurrency limit increase request — tuna-os
(open source bootc desktop project, 60/60 saturated)

> Hello GitHub Support,
>
> I'm James Reilly (hanthor), maintainer of Tuna OS
> (github.com/tuna-os), an open source project building
> bootc-based Linux desktops aimed at newcomers — signed,
> atomic desktop images across ~70 public repositories,
> including a catalog (bootables.org) and installer tooling.
> I also maintain Hive Commons/Hive, a CNCF Sandbox project,
> contribute as a maintainer to Project Bluefin, and co-chair
> IndiaFOSS.
>
> Our org is on the Team plan and saturates the 60 concurrent
> job limit essentially continuously: the hosted-runners page
> shows 60/60 jobs in use as steady state, with queues peaking
> near 100 waiting runs and image builds waiting many hours.
> This is legitimate CI for the project itself — desktop image
> builds, package builds, and test suites across our repos —
> and we're actively working to reduce load (job fan-out
> consolidation, tiered PR checks, and a self-hosted runner
> farm on our own hardware for trusted heavy builds).
>
> Two requests:
>
> 1. Could our standard-runner job concurrency limit be
>    increased (e.g. to 120–200) while we build out
>    self-hosted capacity?
> 2. Is there any open source sponsorship or discount for
>    GitHub Enterprise for projects like ours? At our seat
>    count Enterprise is affordable, but as a volunteer-run
>    project any support helps, and we'd love to tell the
>    story publicly if GitHub supports the project.
>
> Happy to provide usage data. Thank you for considering it.

Evidence to attach: 60/60 screenshot, queue survey peaks
(97 waiting 2026-12-13, 96 on 2026-12-16), baseline
2,335 runs/7d ~117 runner-hours/day (dotfiles PR #498),
links to tuna-os/ci docs.

### 5b. Secure Open Source Fund application outline

- Project: Tuna OS — signed bootc desktops for newcomers;
  supply-chain story: image signing, catalog signing
  (sigstore), provenance, reproducible-ish builds, Konflux
  SLSA work.
- Milestones for 3-week sprint: harden-runner egress block
  org-wide, SHA-pin all actions, octo-sts token exchange
  replacing PATs, security policy + disclosure process,
  SBOM/provenance for desktop images.
- Traction/governance: ~70 repos, Hive CNCF Sandbox
  maintainership, Bluefin, IndiaFOSS; governance doc to
  write before kickoff if selected.

## Recommendation

1. **This week:** James submits support ticket (5a) — free,
   uses the story + evidence. Simultaneously check free
   Copilot Pro eligibility and join Maintainer Community.
2. **If raise denied or partial:** upgrade to Enterprise
   (+$17/mo at 1 seat) — cheapest queue relief available;
   keep org membership disciplined. Confirm renewal pricing.
3. **Apply** to Secure Open Source Fund (5b) — $10k + Azure
   credits + GitHub relationship; security work is already
   on the roadmap (harden-runner, octo-sts from Chainguard
   research).
4. **Regardless:** continue ARC farm + fan-out cuts — hosted
   slots don't fix per-job speed, cache, or disk, and
   fair-use exposure grows with hosted dependence.
5. Monitor Accelerator for a new cohort; set up Sponsors
   profile as payment rail.

Nothing submitted; drafts only.
