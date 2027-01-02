---
sidebar_position: 21
title: "Local cache on bihar: make bandwidth a non-issue (2026-12-17)"
---

> Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (dated; supersedes
> stale figures in this dated research doc).

James, 2026-12-17: "We need to make sure that we make full
advantage of a local cache so that the sporadic bandwidth on
bihar doesn't become a major issue."

State: bihar ARC live (`tuna-ci-bihar`, max 4 ephemeral dind
runners, stock `ghcr.io/actions/actions-runner`, 24t/62 GB,
1.7 TB free NVMe). Smoke job: runner image pull 451 MB in 66 s
(~55 Mbps to GHCR). But the link is a ~500 ft NanoStation 5
point-to-point bridge with a historically ~3 Mbps sustained
floor, and bihar relocates to karnataka's link week of
2026-12-22. Design for the bad link; the good link then makes
it fast, not merely survivable. Karnataka has scratch cache
infrastructure already (`/var/lib/tuna-ci-scratch`, Konflux
cache workspace) but /var is 96% and ARC listeners are Pending
under DiskPressure — bihar is where cache lands first.

Principle: **every byte crosses the bridge at most once.**
Pulls are cached pull-through, builds reuse layers locally,
pushes stage locally and sync asynchronously, and a degraded
link degrades to "jobs queue or fall back to hosted", never
"jobs fail mid-download".

## Bandwidth math (why this matters)

At 55 Mbps a 4 GB image layer set is ~10 min; at the 3 Mbps
floor it is ~3 hours — longer than the build itself. Image
jobs (Icefish kde 48 m hosted, tromso max job 348 m) pull
multi-GB bases and push multi-GB results. Without cache,
bihar self-hosted can be *slower* than hosted on a bad-link
day despite 6x the cores. With warm cache, the same job
crosses the bridge with: git checkout (small, or cached
mirror), changed layers only on push, and small artifacts.
That is the whole design target.

## Ranked by bandwidth saved

| # | Mechanism | Saves | Effort |
|---|---|---|---|
| 1 | Persistent buildah/podman storage PVC (layer reuse across ephemeral runners) | Base + intermediate layers never re-pulled/rebuilt; biggest single win | Low |
| 2 | Pull-through registry mirror (zot) for ghcr.io/quay.io/docker.io | Every repeated pull of bases/tool images, all jobs incl. dind | Medium |
| 3 | Local staging registry + async sync to GHCR (push decoupling) | Push no longer blocks/fails job; retries off critical path | Medium |
| 4 | Cache warming CronJob (pre-pull bases, apt, toolchains off-peak) | Cold-start misses moved to idle hours | Low |
| 5 | Persistent tool caches (apt, nix store, gradle, cargo, sccache) | Package/toolchain re-downloads per job | Low |
| 6 | zstd:chunked compression + layer dedup on push | 20–40% fewer push bytes (measure) | Low |
| 7 | Bandwidth probe + hosted fallback routing | Avoids catastrophic bad-link days | Medium |

## 1. Persistent cache volumes under ephemeral runners

ARC runners stay ephemeral (one job, pod deleted) — that is
the trust/isolation story and does not change. What persists
is cache *data*, mounted into each runner pod from PVCs on
bihar's NVMe (k3s local-path is fine; single node).

Concurrency caveat, the real design constraint: max 4 runner
pods share these volumes. local-path PVCs are ReadWriteOnce
but same-node multi-pod mount works in practice for hostpath;
the danger is concurrent writers corrupting tool caches.
Rules:

- **Content-addressed / lock-safe caches share freely:**
  podman/buildah storage is *not* safe for 4 concurrent
  writers on one graphroot. Use one graphroot PVC **per
  runner slot** (4 PVCs, slot affinity via separate scale
  sets `tuna-ci-bihar-1..4` maxRunners=1 each, or accept
  serialization). Per-slot graphroots still hit warm layers
  because jobs land on any slot repeatedly; zot mirror (below)
  covers the cross-slot cold case.
  Alternative: shared read-mostly storage with
  `additionalimagestores` pointing at a warmed store, writes
  to per-job overlay — more moving parts, phase 2.
- **apt cache:** per-slot PVC (tightened 2026-12-17, issue
  #16: no shared writable apt/nix across slots — cross-repo
  cache poisoning + lock contention), or bake apt packages into
  runner image and skip apt entirely (preferred long-term).
- **nix store:** per-slot writable store, or one shared
  **read-only** warmed store (`additionalimagestores`-style /
  readOnly mount) with per-slot writable overlay. Never shared
  RW. Icefish builds benefit most.
- **gradle/cargo:** per-slot `GRADLE_USER_HOME`/`CARGO_HOME`
  (no shared RW across slots/repos); sccache local disk per
  slot likewise. Cross-slot warmth comes from the zot mirror
  and cache-warming CronJob, not shared writable caches.
- **Never persist:** `_work` checkout, credentials, docker
  config with tokens. Cache PVCs are world-readable to any
  job that lands on bihar — trusted jobs only already, and
  keep it that way (fork PRs never self-hosted).

Sizing against 1.7 TB free (caps, not hopes):

| PVC | Cap | Eviction |
|---|---|---|
| graphroot x4 slots | 4 x 150 GB | `podman image prune` + buildah prune CronJob, keep bases |
| zot mirror | 400 GB | zot retention/GC, keep pinned bases |
| staging registry | 200 GB | delete after GHCR sync confirmed + 7 d |
| nix store | 150 GB | `nix-collect-garbage --delete-older-than 14d` |
| apt + gradle + cargo + sccache | 100 GB | age/size prune weekly |
| VM images (escape-hatch) | 200 GB | keep last 2 per image |
| **Total** | **~1.45 TB** | leaves >250 GB headroom; alert at 80% |

ARC scale-set values sketch: the canonical sketch now lives in
[bihar-runner-values.yaml](https://github.com/tuna-os/ci/blob/main/docs/bihar-runner-values.yaml) — four scale
sets `tuna-ci-bihar-1..4`, `maxRunners: 1` each, sharing the
`tuna-ci-bihar` label via `scaleSetLabels`, in runner group
`tuna-ci-bihar` (id 10, selected repos), runner image pinned by
digest. Critical detail the earlier sketch got wrong: **each slot
gets its own docker-graph PVC** (`tuna-ci-docker-graph-1..4`,
mounted at the dind sidecar's `/var/lib/docker`). dockerd requires
exclusive ownership of its data directory; mounting one shared
docker-graph volume into 4 concurrent dind sidecars corrupts it.
The same per-slot rule applies to the podman/buildah graphroot.
No cache is shared read-write across slots (issue #16): every
writable cache is per-slot; shared stores are read-only warmed
copies only. Persistent cache also means jobs are **not**
fully isolated from each other — a poisoned or bloated cache is
visible to the next trusted job — which is acceptable only under
the trusted-only runner-group policy, with the prune/eviction
rules below; it is never a reason to admit fork-PR jobs.

Notes: when `containerMode.type=dind` is set, ARC populates
the template; customizing volumes means verifying the merged
pod spec (`kubectl get autoscalingrunnerset -o yaml`) after
upgrade — if ARC fights the customization, drop containerMode
and spell out dind sidecar + volumes explicitly in template
(chart docs say exactly this). Podman/buildah jobs should run
in the runner container against a per-slot graphroot mount
(`/var/lib/containers`) once the baked runner image lands;
dind graph PVC covers docker-mode jobs meanwhile.

Actions cache (`actions/cache`) alternative: on self-hosted,
GitHub's cache still round-trips over the bridge to GitHub
storage — the opposite of the goal. Replace with the PVC
mounts above in workflows that move to bihar; keep
`actions/cache` only in hosted lanes. (Cache-cap raise,
issue #10, remains the hosted-lane lever.)

## 2. Pull-through registry mirror (zot)

One zot instance on bihar k3s, sync extension in onDemand
(pull-through) mode per upstream, namespaced by registry host
to prevent name confusion:

```json
{
  "distSpecVersion": "1.1.0",
  "storage": {"rootDirectory": "/var/lib/registry"},
  "http": {"address": "0.0.0.0", "port": "5000"},
  "extensions": {
    "sync": {
      "enable": true,
      "registries": [
        {"urls": ["https://ghcr.io"], "onDemand": true,
         "content": [{"prefix": "**", "destination": "/ghcr.io"}]},
        {"urls": ["https://quay.io"], "onDemand": true,
         "content": [{"prefix": "**", "destination": "/quay.io"}]},
        {"urls": ["https://index.docker.io"], "onDemand": true,
         "content": [{"prefix": "**", "destination": "/docker.io"}]}
      ]
    },
    "retention": {"dryRun": false, "delay": "24h"}
  }
}
```

(Validate with `zot verify config.json`; exact sync schema
per zot docs. Docker Hub: onDemand only, never polled —
rate limits + no catalog. GHCR private images need a
credentials file; public tuna-os bases do not.)

Client routing, in order of preference:

1. **Baked runner image** ships
   `/etc/containers/registries.conf.d/mirror.conf`:

   ```toml
   [[registry]]
   prefix = "ghcr.io"
   location = "ghcr.io"
   [[registry.mirror]]
   location = "zot.tuna-ci.svc:5000/ghcr.io"
   insecure = true
   ```

   Same for quay.io/docker.io. Podman/buildah/skopeo then
   pull through zot transparently; on zot miss zot fetches
   upstream once. dind/docker needs `registry-mirrors` in
   daemon.json (docker.io only) — another reason podman-mode
   is the target.
2. **containerd hosts.toml** on the node for k3s image pulls
   (runner image itself, zot image) via
   `/etc/rancher/k3s/registries.yaml` mirrors — so even
   runner-pod startup survives a bad link after first pull.
3. Explicit `zot.../ghcr.io/...` references in warming jobs
   only; workflows keep canonical names.

Failure mode: zot down or link down + cache miss = pull
fails. Mirror config must keep upstream as fallback
(podman tries mirrors then location) so zot is an
accelerator, never a single point of failure for correctness.

## 3. Layer cache reuse in builds

- `buildah build --layers` (default) against persistent
  per-slot graphroot: unchanged Containerfile steps hit local
  intermediate images, zero network.
- `--cache-from/--cache-to` pointing at **local zot**
  (`zot.tuna-ci.svc:5000/cache/<repo>`): shares intermediate
  layers across the 4 slots and survives graphroot pruning.
  Note buildah's cache is registry images of intermediates,
  unlike BuildKit's in-image cache — that is exactly what
  makes a local registry the right home. Never point
  cache-to at GHCR from bihar: that exports the bandwidth
  problem. (Konflux/GHCR cache remains karnataka's lane.)
- `--cache-ttl` to bound stale intermediate reuse; weekly
  prune of cache repos in zot retention.
- Base image pinning by digest + warming (below) so layer
  cache keys are stable; floating tags bust cache and force
  bridge traffic.

## 4. Push strategy: stage local, sync async

The push is the irreducible bridge traffic — multi-GB images
must reach GHCR eventually. Decouple it from job success, without
decoupling it from trust:

1. **Authenticated staging only.** The staging registry (zot
   namespace `staging/`) requires auth before anything syncs to
   GHCR: no anonymous push or pull. Build jobs authenticate with a
   push-only credential (k8s Secret, rotated, scoped to `staging/`
   paths for their repo); the sync job holds a separate read-only
   staging credential plus the GHCR write token; neither credential
   is the other's. Registry listens cluster-internal only
   (NetworkPolicy: runner + sync namespaces), TLS or mTLS if it ever
   leaves the cluster. An unauthenticated staging registry that
   auto-syncs to GHCR would publish whatever anyone on the network
   pushed — that design is explicitly rejected.
2. **Sign inside the build job.** The build job pushes to staging,
   then cosign-signs the resulting **digest** in-job (keyless
   Fulcio/Rekor payloads are small; the bridge cost is negligible).
   Signing after sync is rejected: it would sign whatever ended up
   in staging, including content the build job never produced. The
   sync job never signs; it verifies the signature against the
   recorded digest before copying, and consumers verify in GHCR as
   usual.
3. **Sync only build-job-recorded digests.** The build job records
   exactly what it built and signed — image repo, digest, intended
   tag, source commit, workflow run id — as a job output/artifact
   (attested where the workflow supports it). The sync
   CronJob/deployment copies **by digest only**
   (`skopeo copy docker://<staging>/<repo>@sha256:<recorded>
   docker://ghcr.io/<repo>@sha256:<recorded>`), verifies the GHCR
   digest equals the recorded digest, and only then applies the
   tag. Anything in staging that no build job recorded — stray
   tags, unrecorded digests, unsigned content — is never synced;
   it ages out under retention. Tag-only sync ("copy whatever
   `staging/foo:latest` points at") is rejected for the same
   reason as post-sync signing.
4. Sync drains staging -> GHCR with retry/backoff, bandwidth cap
   during peak job hours. Only changed layers transfer:
   skopeo/registry blob-existence checks mean unchanged base
   layers already in GHCR are skipped — the single biggest push
   saving for daily image rebuilds.
5. Compression: build/push with
   `--compression-format zstd:chunked` where consumers
   support it (podman/bootc do; verify GHCR + client pull
   path), else zstd. Measure bytes saved vs gzip on one
   Icefish flavor before org-wide.
6. Failure honesty: a green job + failed sync must surface
   (sync job failure alerts, staging age metric >6 h pages).
   "Published" means in GHCR, and docs/dashboards must say
   staging is not publication. Release workflows that need
   the image in GHCR *now* (tag releases) keep direct push
   or wait on sync with timeout — explicit per workflow.

## 5. Cache warming

CronJob on bihar (off-peak, bandwidth-capped), idempotent:

- Pre-pull pinned bases + tool images through zot (list in
  repo: base images from tunaos.toml/flake pins, runner
  image, dind, cosign/skopeo/buildah tool images).
- `nix build`/`nix-store --realise` Icefish closures or
  fetch from cache.nixos.org into local nix PVC.
- apt update + download-only package set; gradle/cargo
  dependency prefetch for tuna-mail/spindle lockfiles.
- Warm after every base-image pin bump (webhook/dispatch
  from the pin-bump PR merge), not just nightly.

Warming converts unpredictable in-job misses into scheduled
background traffic that can pause when the link degrades.

## 6. Bandwidth measurement + fallback

- Probe: hourly CronJob measures throughput to GHCR + a
  neutral endpoint (small ranged GET, capped bytes), logs to
  tracking; link state = good (>20 Mbps), degraded
  (5–20), bad (&lt;5) with hysteresis. Re-measure after
  relocation week of 2026-12-22 — thresholds may retire.
- Routing: workflows that can run either place take a
  `runner` input (pattern from tunaOS image dispatch work);
  dispatch/schedule wrappers choose bihar vs hosted by link
  state + cache warmth. PR lanes stay hosted regardless.
- In-job: pull steps get timeouts + retry with backoff;
  a cache miss on a bad link fails fast to hosted re-dispatch
  rather than hanging 3 hours.
- Metrics per job: bytes pulled/pushed (zot + staging logs),
  cache hit rate, pull time share of wall clock. Success =
  pull+push share &lt;10% of job wall on warm cache, and zero
  jobs failed by link in a month.

## 7. Eviction and caps

Caps table in §1. Weekly prune CronJob: podman/buildah image
prune (keep pinned bases list), nix GC 14 d, gradle/cargo
age prune, zot retention/GC, staging cleanup post-sync.
Disk alert at 80% of 1.7 TB, hard stop new bihar jobs at
90% (scale set maxRunners -> 0 via GitOps, jobs fall back
hosted). Karnataka's 96% /var is the cautionary tale: cache
without eviction becomes the outage.

## Implementation sequence

1. PVCs + tool-cache mounts on existing scale set; measure
   tuna-mail/spindle cache hit + wall before/after. (days)
2. Baked runner image (podman/buildah/skopeo/cosign, mirror
   config, no per-job apt) — shared with image-build work.
3. zot mirror + registries.conf + k3s registries.yaml;
   warming CronJob with pinned bases.
4. Per-slot graphroots (4x maxRunners=1 scale sets) or
   additionalimagestores; buildah --cache-from/to local zot.
5. Authenticated staging registry + recorded-digest async GHCR
   sync (sign in build job); zstd measurement.
6. Bandwidth probe + routing/fallback; dashboards/alerts.
7. Re-measure after bihar relocation; retune caps/thresholds.
   Mirror design then replicates to karnataka once its disk
   decision lands (scratch PVCs there, same values).

## Risks / open questions

- Shared PVC concurrent writers: mitigated per-cache above;
  validate gradle/cargo under 4-way concurrency in step 1.
- Cache poisoning: trusted jobs only; persistent cache breaks
  job-to-job isolation, so cache is not a trust boundary crossing
  only if fork PRs never land here. Keep that invariant explicit
  in runner-group policy (selected-repos group, STATUS.md).
- zot sync schema/credentials for private GHCR: verify
  against current zot docs at implementation; public first.
- Staging-vs-published confusion: naming, alerts, docs.
- Link relocation may moot thresholds but not cache: warm
  cache wins on any link; keep design, drop fallback if
  measured unnecessary.

Sources: ARC scale-set chart values/template
[https://github.com/actions/actions-runner-controller/blob/5347e2c2c80fbc45be7390eab117e861d30776d1/charts/gha-runner-scale-set/values.yaml](https://github.com/actions/actions-runner-controller/blob/5347e2c2c80fbc45be7390eab117e861d30776d1/charts/gha-runner-scale-set/values.yaml);
zot mirroring/pull-through
[https://zotregistry.dev/v2.1.8/articles/mirroring/](https://zotregistry.dev/v2.1.8/articles/mirroring/);
buildah cache-from/to, layers, zstd
[https://docs.podman.io/en/latest/markdown/podman-build.1.html](https://docs.podman.io/en/latest/markdown/podman-build.1.html);
local state: docs/self-hosted-bang-for-buck.md.

## Decisions 2026-12-17 (technical review follow-up)

### Engine: podman/buildah primary, dind only where docker is required

The values sketch runs ARC `containerMode: dind`
(`/var/lib/docker`), but most of this design assumes
podman/buildah (`registries.conf.d` mirrors, `podman image
prune`, per-slot graphroot at `/var/lib/containers`). dockerd
ignores `registries.conf.d` and podman cannot prune
`/var/lib/docker` — running both models as if interchangeable
is a bug. Decision:

- **Image builds (tunaOS, bootc): podman/buildah in a baked
  runner image** (podman, buildah, skopeo, cosign preinstalled,
  mirror config shipped, no per-job apt). No dind sidecar for
  these lanes; per-slot graphroot PVC is the cache.
- **dind only for workflows that genuinely need a docker
  daemon** (docker-compose test stacks etc.), on its own
  per-slot docker-graph PVC, pruned with `docker system prune`
  (never podman prune).
- If dind stays, configure mirrors the docker way:
  `daemon.json` `"registry-mirrors"` only mirrors docker.io,
  so ghcr.io/quay.io pulls in dind bypass zot unless image
  references are rewritten — another reason image builds are
  podman-mode. Do not claim mirror coverage for dind lanes.
- One engine per lane, stated in the workflow; mixed
  podman-inside-dind is rejected.

### PVC caps are not quotas under local-path

k3s `local-path-provisioner` does **not** enforce PVC size
limits: the caps table in §1 (~1.45 TB allocated on a 1.7 TB
disk, already above the 80% alert line) is accounting, not
enforcement. One runaway build can fill the disk and trigger
DiskPressure for every lane — karnataka's 96% /var is the
precedent. Before cache phase 1 lands, pick real enforcement,
in order of preference for a single node:

1. **Filesystem project quotas** (XFS project quotas or ext4
   project quotas on the cache filesystem), one project per
   slot/cache class, hard limit = cap.
2. **Separate LVM logical volumes / ZFS datasets** per cache
   class with hard sizes, mounted as hostPath/local PVs.
3. Minimum acceptable interim: prune CronJob + disk-usage
   alert at 70/80% + scale-set maxRunners→0 at 90% (§7),
   with caps cut so total allocation ≤70% of disk. Interim
   only; it detects, it does not prevent.

Also lower total allocation: 1.45/1.7 TB leaves no room for
the OS, runner images, and growth. Re-budget to ≤1.2 TB
allocated before provisioning.

### Gradle / sccache: per-slot, never shared RW

`GRADLE_USER_HOME` uses lockfiles; 4 concurrent tuna-mail
jobs on one `/cache/gradle` contend or fail, and a poisoned
cache crosses repos. Same for sccache local disk and
`CARGO_HOME`. Rules (values sketch already per-slot for
tool-cache; make env paths slot-scoped too):

- Per-slot `GRADLE_USER_HOME`, `CARGO_HOME`, `SCCACHE_DIR`,
  `XDG_CACHE_HOME` on the per-slot tool-cache PVC.
- Cross-slot warmth via cache-warming CronJob seeding each
  slot, or an HTTP Gradle build-cache / sccache server later
  if measured lock-free sharing is worth a service. Shared
  RW directories are rejected.

### Staging sync must carry signatures/referrers, over TLS

`skopeo copy` of a recorded digest copies the image manifest
and blobs; detached cosign signatures and attestations are
OCI 1.1 referrers / separate tags in staging and do **not**
follow automatically. Sync with `cosign copy` or
`oras copy --recursive` (referrers included), then verify in
GHCR: digest equals recorded digest **and** signature/
attestation referrers present and valid, before applying the
tag. A synced image without its signature is a failed sync.

Staging auth (§4) must not send credentials over plain
cluster HTTP: enable internal TLS on the staging registry
(cert-manager internal CA, `insecure = true` rejected for the
authenticated namespace; plain HTTP is acceptable only for
the unauthenticated pull-through mirror namespace, and even
there TLS is preferred once cert-manager is in place).

### Bandwidth probe: skip until after relocation

Bihar relocates to karnataka's link week of 2026-12-22.
Building the §6 hourly NanoStation probe + hosted-fallback
automation now automates a link that is about to disappear.
**Deferred until after relocation and re-measurement**; if
the new link is stable, the probe may be dropped entirely
(cache design stays — warm cache wins on any link). Likewise
hold GHCR push benchmarking in #12 until after the move;
this week's tuna-mail pilot validates CPU/Gradle speedup
only. Implementation sequence step 6 is therefore
post-relocation, not a phase-1 deliverable.

## Decision 2026-12-19: bihar phase 1 is local-only, per-slot

Source: ci#13 maintainer ruling (hive-lite decider, 2026-12-19) and
maintainer comments of 2026-12-18.

- Cache on bihar is **local-only**: per-slot PVCs, then zot. No GHCR
  `--cache-to` from bihar (auth fix + best-effort cache-to is tunaOS#5870).
- Package caches use a per-slot PVC with family subdirs
  (`dnf zypper apt pacman apk nix` beside `gradle cargo sccache xdg`),
  since the published image cannot supply them (bootc `/var` is cleaned).
  Cache dirs are pointed by config/env under `/cache`; never mount over `/var`.
- Budget: 4x120Gi tool cache + 4x150Gi graphroot = 1080Gi, within the
  1.2 TB ceiling above. Prune + 70/80/90% alert are interim enforcement.
- Manifests: `runners/bihar/cache/` (README has apply order, rollback,
  measurement protocol). Applying on bihar and the n>=8 measurements remain open on ci#13.
