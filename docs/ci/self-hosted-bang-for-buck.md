---
sidebar_position: 33
title: "Self-hosted bang for buck (2026-12-17)"
---

> Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (dated; supersedes
> stale figures in this dated research doc).

Question (James): heavy jobs on self-hosted save tons of time —
what is the best bang for the buck?

State: Enterprise 180 concurrency ($21/mo, $300/mo compute pool),
bihar ARC live (`tuna-ci-bihar`, max 4, 24c/62GB/1.7T, smoke OK,
GHCR pull ~55 Mbps), karnataka ARC scale sets exist but listeners
Pending under DiskPressure (/var 96%; 32c/128GB, scratch 83%).
Separate clusters decided. Fork PRs NEVER self-hosted.

## What the data says (sampled 2026-12-17, gh API)

Run wall time mixes queue + work; job-minutes separate them.
Recent completed runs, heaviest repos:

| Workflow | Event | Wall | Jobs | Job-min | Max job | Reading |
|---|---|---|---|---|---|---|
| tromso Build Tromso (Multi-Runner) | schedule | ~457m med | 15 | 838 | 348m | Real work, disk/CPU bound |
| tunaos-packages Package Factory | schedule | ~633m | many | — | — | Real work, Konflux candidate |
| tunaOS Build Icefish | PR | 53–89m | 16 | 308–338 | 43–48m | Real image builds, parallel |
| escape-hatch E2E Migration | schedule | 63m | 24 | 690 | 60m | VM tests, KVM-shaped |
| escape-hatch E2E nightly | dispatch | 61m med | 2 | 50–96 | 45–87m | Single long job |
| tuna-mail Build-Android | push/PR | 64–122m | 8 | 78–144 | 15–32m | Gradle, cache-sensitive |
| installer E2E/Flatpak | PR | 144–149m | 12–16 | 32–44 | 7–9m | Mostly queue wait |
| tuna-desktop ci | PR | 70m med | 37 | 15–22 | 15m | Mostly queue + fan-out |
| spindle CI/compliance | PR | 18–21m med | — | — | — | Moderate |
| gtk-office-suite | PR | 6–13m med | — | — | — | Small; fan-out issue |

Baseline context: ~117 runner-hours/day, tuna-desktop ci median
45m/p90 128m (7-day), cache 10GB/repo thrash, hosted 4c/16GB/14GB.

Key insight: two different pains. (1) Real heavy work (image,
package, VM, Gradle builds) is CPU/disk/cache bound — self-hosted
cores + NVMe + warm cache cut wall-clock directly. (2) Fan-out PR
workflows (tuna-desktop ci 37 jobs/15 job-min, installer) are
queue/setup bound — Enterprise 180 already attacked this; moving
them self-hosted saves little per job and risks fork-PR trust.
Don't spend bihar's 4 slots on pain (2).

## Ranked candidates to move

Scoring: wall saved, queue relief, risk, effort. Trusted only
(push main, schedule, dispatch, merge queue, internal PR).

### 1. Image builds: tunaOS Build */Icefish, tromso, ohio (schedule/push)

- Why: 43–348m jobs, disk-bound on 14GB hosted, parallel matrix
  eats hosted slots for hours. Bihar 24c/1.7T or karnataka
  32c/128GB: expect 2–4x per-job (cores + disk + layer cache),
  and frees hosted pool for PRs.
- Risk: upload size — image push to GHCR over bihar link
  (~55 Mbps measured to GHCR pull; push unmeasured, multi-GB
  images = minutes-to-tens-of-minutes). Measure push first;
  karnataka link likely better once disk fixed. Secrets: registry
  push token in job scope only.
- Effort: label change + custom runner image (buildah/podman,
  bootc tooling). Karnataka already has custom
  localhost/tuna-ci-runner; bihar stock actions-runner needs
  tooling install per job or a baked image.
- Alternative: larger runners via $300 pool (8c $0.022/min,
  300GB disk) — good trial comparator, ~227 1h jobs/mo prepaid;
  Konflux for release artifacts (SLSA), not PR images.

### 2. Package builds: tunaos-packages Package Factory (schedule)

- Why: ~10h schedule runs; cache locality is everything.
- Risk: egress/upload, signing secrets. Konflux is the strategic
  answer here (already trialled); ARC is the fast interim.
- Effort: medium-high (factory tooling in runner image).

### 3. VM/E2E: escape-hatch E2E nightly + Migration, installer E2E (trusted runs)

- Why: 45–87m single jobs, KVM/nested virt is exactly what
  hosted can't do well and bihar/karnataka can (throwaway VM
  isolation already planned for tuna-desktop tests).
- Risk: privileged/KVM — keep on bihar (not karnataka with
  Hives) or throwaway VMs; never fork PRs. Artifact size moderate.
- Effort: medium (VM images on local disk — bihar 1.7T ideal).

### 4. Gradle/Android: tuna-mail Build-Android (push)

- Why: 15–32m jobs, Gradle cache thrash at 10GB cap; warm local
  cache + 24c should cut deeply.
- Risk: low. Effort: low (JDK in stock image / setup-java).
- Alternative: cache cap raise $6.30/mo/100GB — do both, compare.

### 5. Spindle CI/compliance (push/merge queue only)

- Moderate jobs, Rust cache. Move push lane only; PR lane hosted
  (fork trust). Effort low.

### Stay hosted / other lever

- tuna-desktop ci, installer PR, gtk-office-suite PR: fan-out +
  queue pain. Levers: Enterprise 180 (done), fan-out
  consolidation (issue #6), cache cap raise (#10), tiered PR
  checks. Self-hosted only for merge-queue lane if measured.
- Small lint/unit jobs everywhere: consolidate, don't move.
- macOS/Windows jobs: hosted (50 macOS concurrency now).

## $/hour saved

Owned bihar+karnataka ≈ power only. Equivalent rented:
OVH RISE-L €200/mo, Hetzner AX102 €259/mo (32t/128GB class).
At even 8h/day heavy use, owned saves ~€200–260/mo per box vs
renting; vs larger runners, one 8c job-hour = $1.32 from pool —
$300 pool ≈ 227 job-hours/mo, bihar max4 ≈ 2,900 runner-hours/mo
capacity. Self-hosted wins on volume; pool wins on zero-ops trial.

## Experiment sequence

1. **Guinea pig: tuna-mail Build-Android push lane on bihar**
   (low risk, low effort, cache story measurable) OR one tunaOS
   image build via dispatch on bihar if James prefers headline
   number. Recommended: Android first (days), image second.
2. Success metric: median wall time same workflow/event,
   before (hosted, n≥8) vs after (bihar, n≥8); queue wait;
   failure rate; upload time share. No claim without both sides.
3. Then: escape-hatch E2E nightly dispatch on bihar (KVM proof).
4. Karnata disk decision → revive listeners → image builds there
   (better link/RAM), bihar keeps VM/Android.
5. Larger-runner trial (#9) as comparator on same image build.

Measurement: per-job collector (issue #1); until then, scripted
gh API sampling like this doc, filed per experiment.

Issues: #3 ARC revive (karnataka disk), #6 fan-out, #9 larger
runners, #10 cache caps, plus new experiment issue.
