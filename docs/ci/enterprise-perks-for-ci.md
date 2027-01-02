---
sidebar_position: 14
title: "Enterprise perks for CI speed (2026-12-17)"
---

> Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (dated; supersedes
> stale figures in this dated research doc).

tuna-os upgraded Team → Enterprise 2026-12-17 (~12:55 EST), $21/mo,
1 seat (James, sole org member; Customer Agreement accepted).
Charge $9.87 prorated. Question (James): what other Enterprise perks
speed up CI, and why aren't jobs scaling past ~60?

## Observed state

- Hosted-runners UI after upgrade: **Concurrency 60 / 180** — triple
  the Team cap, but not the documented Enterprise 500.
- API survey 13:07 EST (all 71 repos): 20 runs active, 35 jobs
  running, 54 runs queued (fresh, same day).
- API survey ~13:12 EST (17 heaviest repos): 20 runs in_progress,
  56 queued (47 same-day; gtk-office-suite 32 of them), 1 pending,
  1 waiting; 29 jobs in_progress inside active runs. Several
  "queued" runs already contain in_progress/completed jobs — run
  status lags matrix job state, so queued *runs* overstate eligible
  queued *jobs*.
- Conclusion so far: the 13:07 snapshot does not prove a 60 cap.
  Only 1 pending (concurrency-group hold) and 1 waiting
  (environment/approval hold) in the sample, so holds are not the
  main story either. Diagnostic: track running jobs + age of
  eligible queued jobs over 15–30 min. Climbing toward 180 =
  working; plateau ~60 with aging eligible jobs = effective cap or
  fair-use throttle. Queue-watch cron data will show this.

## Why 180, not 500?

- Current docs: Enterprise standard runners **500 concurrent jobs**
  (max 50 macOS); larger runners separate 1,000 pool. No Linux
  sublimit documented. [https://docs.github.com/en/actions/reference/limits](https://docs.github.com/en/actions/reference/limits)
- 180 was the **old documented Enterprise cap** (pre-raise docs
  mirrors, 2022 Apache thread). No documented gradual rollout;
  plan upgrades are documented immediate, and the UI already moved
  60 → 180, so this is not propagation lag.
- Most likely (inference): the account carries an effective
  per-account cap of 180 that the upgrade didn't lift to 500.
  Precedent: community discussion #212713 (Nov 2026) — Enterprise
  capped ~120–190 vs documented 500; Support confirmed an
  effective 180 limit, said removed, ceiling unchanged days later.
  Verify empirically after any ticket "fix".
  [https://github.com/orgs/community/discussions/212713](https://github.com/orgs/community/discussions/212713)
- Fair-use throttling is documented but opaque: "You may be rate
  limited by GitHub Actions when you scale your usage"; excessive
  public-repo hosted-runner use may restrict access. No threshold,
  no self-service check; indistinguishable from a lower cap.
  Only Support can confirm.
- Documented remedy: "GitHub Support can increase job concurrency
  limits… submit a support ticket." Submitted 2026-12-17 as ticket #5167528; reply pending.

## Perks ranked by CI-speed impact (bootc builds, fan-out, cache)

### 1. Concurrency 60 → 180 effective (500 documented)

Biggest lever already bought. Chasing 180 → 500 is a support
ticket. Matrix cap stays 256 jobs/run on any plan; macOS 5 → 50.

### 2. $300/mo included compute pool → larger runners prepaid

- Enterprise includes **$300/mo compute** (Team $18) = 50,000
  standard Linux minutes at $0.006. Since Oct 2026 the pool is
  shared: private standard runners, cloud sandboxes, **and larger
  runners** (billed even in public repos, pool first, then
  metered; payment method required — PayPal on file).
  Standard public-repo runners stay free, don't draw the pool.
- Pool arithmetic: 8-core Linux $0.022/min → ~13,600 min
  (~227 one-hour jobs); 16-core $0.042 → ~7,100 min; 8-core
  arm64 $0.014 → ~21,400 min. arm64 cheaper at every size and
  avoids emulation for arm images.
- Verify in billing UI that the full $300 landed on a 1-seat
  enterprise (docs imply per-account, not per-seat; unverified).
- Caveat: pool also pays Copilot sandboxes/private code review.

### 3. Larger runners: disk is the gain; 8/16-core for wall-clock

- Free public standard runner is already 4 CPU / 16 GB / **14 GB
  SSD**. A 4-core larger runner buys no CPU/RAM — only 150 GB
  disk. Bootc image builds are disk-bound, so even that matters;
  8c/32GB/300GB and 16c/64GB/600GB are where wall-clock drops.
- **Custom images** (larger only): pre-baked deps cut setup;
  150 GB image storage included Enterprise vs 75 GB Team,
  $0.07/GB-month over.
- **Static IPs**: Enterprise-Cloud-only, up to 10 pools, no extra
  cost (not macOS). Useful for allowlisted registries/mirrors.
- Larger runners existed on Team; Enterprise adds pool, static
  IPs, image storage, macOS concurrency. Warm-pool misses can
  add queue-to-assign time vs standard labels — measure.

### 4. Cache: no Enterprise increase, but raising the cap is cheap

- Included cache **10 GB/repo on every plan**. No perk.
- Admins can raise per-repo limit to 10,000 GB; overage
  **$0.07/GB-month** hourly-peak, only if raised. 100 GB ≈
  $6.30/mo. Retention up to 90 days public (default 7 unused).
- This attacks cache-miss thrashing directly and was available
  on Team. Measure per-repo cache size/hit rate first (issue #1),
  then raise caps on the thrashing repos (tuna-desktop,
  tunaos-packages, gtk-office-suite candidates).

### 5. API rate limits

GITHUB_TOKEN 15,000 req/hr/repo (vs 1,000); PATs/Apps owned by
the enterprise org 15,000/hr. Helps matrix/status fan-out and
Hive automation headroom.

### 6. Artifact/Packages storage 25× — mostly moot today

50 GB vs Team 2 GB artifacts; Packages private 50 GB + 100 GB/mo
transfer. Public packages free; GHCR storage/bandwidth currently
free. Relevant only if private artifacts grow.

### 7. No gain for public repos: merge queue, rulesets, GHAS, Copilot

- Merge queue already available in any public org repo; re-runs
  required checks per PR, can add load. Enterprise adds private.
- Rulesets: org-wide already on Team; enterprise-wide/push
  rulesets Enterprise-only. Required workflows → ruleset form.
- GHAS is an add-on ($19 Secret Protection + $30 Code Security
  per active committer/mo); code/secret scanning + push
  protection free on public repos. Dependabot included all plans.
- Copilot not in the $21 seat; $0-seat Copilot access is
  account-team-only so far, self-serve unavailable (verify in
  enterprise settings). Free Copilot Pro for maintainers is
  separate and automatic.

### 8. Enterprise Support (included)

24/5 non-urgent, 24/7 urgent; owners/billing managers entitled
automatically. Premium is a paid add-on. Support is the
180 → 500 path, so this perk is load-bearing.

## Support ticket (submitted 2026-12-17 as #5167528)

Subject: Enterprise concurrency shows 180, documented 500 —
tuna-os, upgraded 2026-12-17

> We upgraded the tuna-os organization from Team to Enterprise
> Cloud on 2026-12-17 (~12:55 EST, 1 seat). The hosted-runners
> page now shows "Concurrency: 60 / 180 concurrent jobs".
> GitHub Docs (Actions limits) state Enterprise standard
> GitHub-hosted runners allow 500 concurrent jobs. 180 appears
> to be a legacy effective limit on our account.
>
> Please: (1) confirm our exact effective standard-runner
> concurrency limit; (2) raise it to the documented 500;
> (3) confirm whether any fair-use restriction applies to our
> public-repository Actions usage.
>
> Demand evidence: on Team we saturated 60/60 concurrent jobs
> steady-state (screenshot 2026-12-17 12:27 EST), queues peaked
> at 96–97 waiting runs (2026-12-13, 2026-12-16), baseline
> ~117 runner-hours/day across ~70 public repos building bootc
> desktop images. We are simultaneously reducing demand
> (fan-out audit, self-hosted runner plan) and opened this
> dialogue proactively. Example queued runs with timestamps
> available on request.

Attach: 60/180 screenshot, docs table link, queue time series
from docs/measurement.md. After any "fixed" reply, verify
empirically (running jobs >180 eligible) before closing —
precedent #212713 says the ceiling may not move.

## Overnight throughput collapse 2026-12-18/19 (evidence for ticket #5167528)

Source: maintainer comment on tuna-os/ci#11, 2026-12-19. All times EST.

- 2026-12-18 04:52: 136 jobs running concurrently (API count across
  63 active repos).
- 2026-12-18 21:52: 105 jobs running, 0 runs waiting.
- 2026-12-18 22:52: 8 jobs running while 17 runs / 62 jobs were queued.
- 2026-12-19 01:52: 23 jobs running while 511 runs / 1,044 jobs were
  queued across 34 repositories and 176 distinct workflows.
- 2026-12-19 07:23: 57 jobs running, with 331 runs / 797 jobs still
  queued; the oldest run had waited 19.3 hours.

Self-inflicted causes ruled out:

- Zero `waiting`/`action_required` runs (no environment or fork-PR
  approvals pending).
- Per-pull-request concurrency groups: 494 distinct
  repo/workflow/branch combinations among the 511 queued runs.
- Sampled queued jobs all requested standard `ubuntu-24.04`,
  `ubuntu-latest` or `ubuntu-26.04` labels.
- No relevant `max-parallel` limits.

### Draft ticket update (not yet sent; James sends)

> 1. Is any fair-use rate limit, abuse-prevention throttle, or reduced
>    effective concurrency currently applied to the tuna-os
>    organization? If so, what triggered it, what is the effective
>    limit, and how do we get it lifted?
> 2. Why does our hosted-runners page show a 180 concurrent-job limit
>    when GitHub Enterprise documentation states 500? Please raise it
>    to the documented 500.
> 3. Can you confirm from your side what our peak concurrent hosted
>    jobs and queued-job counts were between 2026-12-18 22:00 EST and
>    2026-12-19 08:00 EST?

## Action list

1. ~~James: submit support ticket~~ Done 2026-12-17 (#5167528). Ticket #5167528 reply pending; follow-up update with overnight 2026-12-18/19 evidence drafted, James to send; verify running jobs >180 with eligible queued jobs after any fix; $300 compute pool and Copilot eligibility still to be checked by James. (Evidence pack in
   docs/evidence.md.)
2. Measure: running-job plateau vs eligible queued age
   (queue-watch + issue #1 instrumentation).
3. Trial larger runners on one disk-bound image build using the
   pool; compare wall-clock + queue-to-assign vs standard.
4. Audit cache sizes/hit rates; raise caps where thrashing.
5. Keep org membership at 1 seat; fork contributors stay free.

Sources: docs/evidence.md § Enterprise perks.
