---
sidebar_position: 25
title: "CI runner capacity pricing — Hetzner / AWS / OVH vs GitHub-hosted vs owned hardware"
---

> Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (dated; supersedes
> stale figures in this dated research doc).

Date: 2026-12-17. Prices checked 2026-12-17 via web search of provider/tracker pages
citing provider list prices (Hetzner repriced 2026-04-01 and 2026-06-15; older
figures online are stale). EUR prices excl. VAT; USD conversions vary by tracker
(€1 ≈ $1.07–1.17 in sources), so EUR is primary. AWS = us-east-1 Linux list,
730 h/month. Nothing purchased.

## The framing problem: 60 concurrent jobs, saturated almost always

> Correction 2026-12-17 (after screenshot evidence): the 60 is concurrent
> **jobs**, not runs. Screenshot 2026-12-17 12:27 EST shows All jobs usage
> **60/60, all Linux**, active jobs 29-60+ min old. Muse's ~21 was active
> **runs**; matrix jobs within runs fill all 60 slots. The pool genuinely
> saturates almost always (James, 2026-12-17: "I literally do use all 60 at once almost all the time"). GitHub fair-use throttling on top of saturation
> is James's hypothesis, unproven. The sizing argument below stands:
> matching 240 fragmented vCPUs is still the wrong target vs measured
> demand and per-job speed/cache/disk limits.

- tuna-os org (GitHub Team): **60 concurrent standard jobs**. Standard public-repo
  runner: **4 vCPU / 16 GB RAM / 14 GB SSD**, free/unlimited minutes on public repos
  ([GitHub docs](https://docs.github.com/en/actions/reference/runners/github-hosted-runners),
  [limits summary](https://www.runners.io/blog/github-actions-limits?utm_source=rss&utm_medium=feed&utm_campaign=blog)).
- Theoretical pool: 60 × 4 = **240 vCPU**, 960 GB RAM — but fragmented into
  4-vCPU/14-GB-disk slices, no persistent cache (10 GB/repo Actions cache default).
- Observed: max ~21 active **runs** in queue surveys (jobs within runs fill
  the 60-job cap; screenshot 2026-12-17 12:27 EST: 60/60 jobs in use),
  queue peaks 96 waiting, mostly fresh. So saturation + **per-job speed,
  merge-queue / concurrency-group serialization, and long jobs** queue work.
  Buying 240 vCPU of cloud to "match" the pool would be buying the wrong thing.
- Measured demand (dotfiles PR #498 baseline): 2,335 completed runs/7 d/8 repos,
  ~49,000 min/week summed run wall time ≈ **117 runner-hours/day average**,
  bursty (jobs parallel within runs, so true runner-hours are higher; per-job
  instrumentation is phase 0). Average utilization of the theoretical pool is low;
  peak latency is the pain.

What actually beats the hosted pool for tuna-os workloads (bootc image builds,
Rust/GTK suites, package builds): fewer, much bigger boxes with **fast local NVMe,
a large persistent cache (500 GB–1 TB), more RAM per job, and no queue
serialization for trusted work** — plus KVM for VM boot tests, which dedicated
hardware gives natively and EC2 only on metal instances.

## Hetzner dedicated (Germany/Finland, unlimited traffic, 1 Gbit/s)

| Box | CPU | RAM | Disk | Monthly | Setup |
|---|---|---|---|---|---|
| AX102 | Ryzen 9 7950X3D, 16c/32t | 128 GB DDR5 ECC | 2×1.92 TB NVMe | **€257–259** (~$290–304) | €129 |
| AX162 | EPYC 9454P, 48c/96t | 128 GB (→512) | 2×1.92–3.84 TB NVMe | **€612–614** (~$675–722) | €304 |
| AX102-1-LTD (when in stock) | same as AX102 | 128 GB | 2×1.92 TB | €157.30 | €39 |

Sources: [AX102 pricing roundup](https://www.techplained.com/best-bare-metal-cloud),
[AX162 / EPYC comparison, 2026-12-16](https://vpsprovider.io/blog/amd-epyc-dedicated-server),
[price-adjustment tracker](https://rentservers.com/tools/renewal-calculator/).
Limited (LTD) variants are stock-dependent; don't plan on them.

Hetzner Cloud dedicated-vCPU (for elasticity, worse value than bare metal):
CCX53 32 vCPU/128 GB/600 GB NVMe **€453.49/mo** Helsinki (€533.49 Germany,
€538.99 US, 6 TB traffic cap in US vs 50 TB EU); CCX63 48 vCPU/192 GB/960 GB
**€725.49/mo** Helsinki
([cloud prices](https://cloudtally.eu/hetzner-cloud-prices),
[2026-12-17 readings](https://infrarabbit.com/prices/vps/cheapest/64gb-ram-dedicated-nvme)).
Hourly billing with monthly cap makes CCX usable as burst overflow.

## AWS EC2 (us-east-1, x86_64 unless noted)

| Instance | vCPU/RAM | On-demand | 1-yr RI/no-upfront* | Spot (7-d p50) |
|---|---|---|---|---|
| c7i.8xlarge (Sapphire Rapids) | 32 / 64 GiB | $1.428/h = **$1,042/mo** | $0.9446/h = $690/mo | ~$0.58–0.68/h = $423–496/mo |
| c7a.8xlarge (EPYC Genoa) | 32 / 64 GiB | $1.642/h = **$1,199/mo** | $1.0863/h = $793/mo | ~$0.58–0.70/h |
| c7g.8xlarge (Graviton3, **arm64**) | 32 / 64 GiB | $1.16/h = $847/mo | $0.7644/h = $558/mo | ~$0.45/h = $325/mo |
| c8g.8xlarge (Graviton4, **arm64**) | 32 / 64 GiB | $1.276/h = $932/mo | — | ~$0.45/h |

Sources: [c7i.8xlarge](https://instances.usage.ai/aws/ec2/c7i.8xlarge),
[c7a.8xlarge](https://trucost.cloud/instances/ec2/us-east-1/c7a.8xlarge),
[c7g vs c8g](https://instances.usage.ai/aws/ec2/compare/c7g.8xlarge-vs-c8g.8xlarge).
*Compute Savings Plan 1-yr is in the same ballpark as RI; exact SP rate not
verified here — treat RI as proxy. Do not commit to a savings plan until the
credits picture and steady-state load are known; credits + commitment can strand.

Add-ons that matter for CI:

- **EBS gp3 $0.08/GB-month** → 1 TB cache volume = **$80/mo**, billed even when
  instance stopped. Baseline gp3 is only 125 MB/s / 3,000 IOPS; provisioned
  throughput/IOPS cost extra — image builds will feel this vs local NVMe.
- **Egress $0.09/GB** after 100 GB/mo free → pushing images/artifacts to GHCR:
  1 TB/mo out ≈ $81, 5 TB ≈ $441
  ([AWS meters](https://stepstocloud.com/how-much-does-aws-cost/)).
  This is the silent killer for image-build CI on AWS.
- Public IPv4 $3.65/mo each. No local NVMe on c7i/c7a (instance-store variants
  c7id/c7ad exist at a premium); **no nested KVM** except metal instances
  (c7a.metal-48xl ≈ $7,193/mo — absurd for this).
- **Graviton caveat:** c7g/c8g are arm64. tuna-os images/packages are x86_64;
  Graviton only helps for arch-independent test suites, and adds a second arch
  to debug. Not the main fleet.
- CodeBuild / EC2 Image Builder: not relevant — the need is Actions runners
  (ARC on EC2/EKS or plain EC2 runner hosts), not a second CI system.

## Comparator: OVHcloud

RISE-L: Ryzen 9 9950X 16c/32t, 128 GB DDR5 ECC, 2×960 GB NVMe, unmetered,
**€199.99/mo excl. VAT** (raised from €149.99 on 2026-12-10), setup = 1 month,
waived on 12-mo commitment; stock has been spotty
([2026-12-15/16 readings](https://cloudfive.fr/en/guide-comparatif-serveur-dedie-ryzen),
[price history](https://cloudtier.io/baremetal/ovhcloud/ovh-25risel01-v1/)).
Cheaper per core than Hetzner AX102 and a newer CPU; smaller disks (960 GB vs
1.92 TB) matter for cache. Worth checking stock before defaulting to Hetzner.

## Sizing against actual demand

- One AX102 / RISE-L (32 threads, 128 GB) ≈ 8 hosted runners' worth of threads
  with 8× the RAM of one runner and ~250× the disk — and a single heavy job can
  use all 32 threads instead of 4. For tuna-desktop `ci` (median 45 min, p90
  128 min on hosted), that plus warm cache is where wall-clock collapses.
- Two such boxes (64 threads) or one AX162 (96 threads) cover observed peak
  demand (~21 active runs / 60 saturated job slots, many small) for trusted work, with headroom.
- Matching the nominal 240 vCPU would take ~8× AX102 (~€2,070/mo) or ~7.5×
  c7i.8xlarge on-demand (~$7,800/mo + EBS/egress). **Not recommended**: average
  demand is ~117 runner-hours/day; that fleet would idle >90%.

## Monthly scenarios

| Scenario | Cost/mo | Notes |
|---|---|---|
| Owned: karnataka + bihar | ~power only | 32c/128 GB + 24t/64 GB; already paid for; bihar usable after relocation |
| 1× OVH RISE-L | €200 (~$215–235) | if in stock; +€200 setup unless 12-mo |
| 1× Hetzner AX102 | €259 (~$290–304) | +€129 setup |
| 2× Hetzner AX102 | €518 | redundancy + separation (image builds vs tests) |
| 1× Hetzner AX162 | €614 | 96 threads, one big cache; single point of failure |
| 1× AWS c7i.8xlarge 24/7 OD | $1,042 + $80 EBS + egress | ~3.5× AX102 for similar threads, worse disk |
| 1× AWS c7i.8xlarge spot 24/7 | ~$460 + $80 + egress | interruption risk (below) |
| AWS autoscaled, ~12 h/day OD | ~$520 + EBS/egress | only pay during CI hours; cold cache each scale-up unless EBS/S3 cache |

AWS credits burn rate (parameterized): at ~$1,120/mo all-in for one 24/7
on-demand c7i.8xlarge + 1 TB gp3 (before egress), $1k credits ≈ 0.9 months,
$5k ≈ 4.5 months, $10k ≈ 9 months, $25k ≈ 22 months. Spot roughly doubles
those durations; 12 h/day autoscaling roughly doubles again. Credits are
therefore best spent on **burst/overflow and experiments**, not as the
permanent fleet — unless the award is large and recurring.

## Risks

- **Spot interruption:** c7i spot interruption rate in us-east-1 is >20%
  ([whichvm](https://whichvm.com/aws/c7i.8xlarge)); long image builds on spot
  need checkpoint/restart or acceptance of re-runs. Fine for short test jobs,
  bad for 2-hour builds.
- **Egress:** image pushes from AWS to GHCR at $0.09/GB can exceed compute.
  Hetzner/OVH/owned = unmetered.
- **arm64:** Graviton savings are real but don't serve x86_64 image/package work.
- **Maintenance:** dedicated/owned = you patch, monitor disk, replace failures;
  Hetzner/OVH hardware replacement is theirs, OS/ARC is yours. AWS removes
  hardware care but adds IAM/billing/egress vigilance.
- **Security line unchanged:** rented or owned, fork-PR code stays off
  self-hosted runners until VM isolation (dotfiles PR #498 phases).
- **Price volatility:** Hetzner raised prices twice in 2026, OVH +33% in Dec;
  re-check before ordering. Setup fees punish short rentals.

## Recommendation

1. **Owned hardware first** (karnataka + relocated bihar): already outperforms
   per-job, marginal cost ~power. This is the plan in dotfiles PR #498.
2. **If buying capacity:** 1× OVH RISE-L (€200) if in stock, else 1× Hetzner
   AX102 (€259); add a second only if measured queue wait stays high after
   phase 1. Either beats AWS on price, disk, egress, and KVM.
3. **AWS credits, if granted:** spend on spot/autoscaled burst overflow for
   short trusted jobs and on experiments (e.g. measuring ARC scale-out),
   with egress budgeted explicitly. Don't anchor the fleet or a savings-plan
   commitment to credits until amount/duration are known.
4. Revisit after phase-0 per-job measurement: if peak queue wait is dominated
   by a few long jobs, one big box wins; if by many parallel small jobs,
   two medium boxes win.
