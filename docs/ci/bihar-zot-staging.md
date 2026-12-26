---
sidebar_position: 6
title: "Bihar zot mirror + staging registry (ci#14)"
---

Design: [local-cache-bihar.md](https://github.com/tuna-os/ci/blob/main/docs/local-cache-bihar.md) §2–§5. This is the
first slice: manifests and config only.

> **2026-12-22:** the pull-through mirror runs on bihar from tuna-os/cluster
> `infrastructure/registry-cache/`, not from the files here. The staging
> registry, warming and sync jobs below are not deployed.

| Piece | File |
|---|---|
| zot mirror (onDemand ghcr.io/quay.io/docker.io), zot staging, PVCs, NetworkPolicy | `runners/bihar/cache/zot.yaml` |
| podman/buildah/skopeo mirror stanza (baked into runner image) | `runners/bihar/registries.conf.d/mirror.conf` |
| k3s containerd mirrors (`/etc/rancher/k3s/registries.yaml`) | `runners/bihar/k3s-registries.yaml` |
| Warming CronJob + digest-pinned base list | `runners/bihar/cache/warm.yaml` |
| Staging → GHCR sync CronJob + script, failure alerts | `runners/bihar/cache/sync.yaml`, `sync-staging.sh` |
| Validation | `python3 -m unittest discover -s runners/bihar/tests` (needs PyYAML) |

## Staging is not published

Anything in `zot-staging` is **not published**. "Published" means present
in GHCR with the recorded digest and a valid signature. The sync job copies
only digests a build job recorded (`records` PVC, `pending/*.json`), by
digest, verifies the cosign signature in staging and in GHCR, copies
referrers with `oras copy --recursive`, and applies the tag last. Stray
staging tags and unrecorded digests are never synced and age out under GC.
A failed sync, or a pending record older than `MAX_AGE_HOURS` (6), exits
non-zero and posts to `ALERT_WEBHOOK`, so a green build job with an
unsynced image is visible. Release workflows that need the image in GHCR
now keep a direct push.

## Before applying (not in git)

- Secrets: `zot-staging-htpasswd` (users `build` push-only, `sync`
  read-only), `zot-staging-tls` (cert-manager internal CA), and in
  `tuna-ci-bihar` (where the sync CronJob and `staging-records` PVC live, so
  runner pods can mount the records): `zot-staging-ca` (key `ca.crt`, the CA
  from `zot-staging-tls`; the leaf `tls.crt` is not a trust anchor),
  `staging-sync-creds`, `ghcr-sync-token`, `sync-alert`.
- Pin the sync job image by digest; check the mirror's `docker.io`
  rewrite and the zot sync schema against the zot version deployed.
- Runner image must be rebuilt (it now carries `mirror.conf`). The mirror
  uses plain HTTP: acceptable for the unauthenticated pull-through only;
  staging requires TLS and is never listed as a mirror.
- Build jobs must write the record file; that workflow change lives with
  the build repos and is not in this slice.

## Apply, rollback, measure

Step-by-step apply order, per-step prerequisites and rollback, and the
measurement protocol: [runners/bihar/cache/README.md](https://github.com/tuna-os/ci/blob/main/runners/bihar/cache/README.md#zot-mirror--staging-ci14).

## Not in this slice (needs the cluster)

Acceptance measurements: repeated base pull served locally (zot logs),
push wall decoupled, bytes/job, zstd vs gzip, zero link-failed jobs per
month. Record them in [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md) after deploy.
