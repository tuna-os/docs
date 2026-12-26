---
sidebar_position: 5
title: "Bihar baked runner image: deploy runbook (ci#13/#14)"
---

Authorized by James 2026-12-18. tunaOS PR #5825 merged: optional
`runner` input, self-hosted amd64 non-PR only, asserts podman/buildah.
Stock ARC image fails that assert; this image fixes it.

## Tool requirements (from tunaOS reusable-build-image.yml, 2026-12-18)

Asserted: podman, buildah. Used via sudo: podman, just. Also: skopeo,
jq, yq v4.53.3, just 1.55.1, oras 1.2.0, cosign v3.1.6, syft v1.39.0,
python3, git, zstd, passwordless sudo, runner uid 1001. All baked in
`runners/bihar/Containerfile` (ubuntu 24.04 digest-pinned). Hosted-only
steps (setup-runner, apt cache, podman upgrade) are conditioned off
self-hosted; artifacts/manifest/signing stay hosted.

## Deploy on bihar (main agent, SSH)

Build on-host + import into k3s containerd (karnataka pattern; no
multi-GB pull over the bridge). GHCR copy is fallback only.

```bash
# from a tuna-os/ci checkout, copy sources over
scp -r runners/bihar bihar:/tmp/bihar-runner
ssh bihar
cd /tmp/bihar-runner
STAMP=$(date -u +%Y%m%d%H%M)
REF=localhost/tuna-ci-runner-bihar:24.04-2.339.1-$STAMP
sudo podman build --pull=always -f Containerfile -t "$REF" .
sudo podman run --rm --entrypoint sh "$REF" -c 'podman --version && buildah --version && sudo -n true && echo TOOLS-OK'
sudo podman save "$REF" | sudo k3s ctr -n k8s.io images import -
sudo k3s ctr -n k8s.io images ls | grep tuna-ci-runner-bihar
```

Helm upgrade (check live release first; do not clobber secret/ns):

```bash
sudo k3s kubectl get ns | grep -i arc
helm list -A | grep -i tuna-ci-bihar        # note namespace + chart version
helm get values -n <ns> tuna-ci-bihar > /tmp/live-values.yaml
# edit runners/bihar/values.yaml: REPLACE_STAMP -> $STAMP, reconcile
# githubConfigSecret/namespace with live values, then:
helm upgrade tuna-ci-bihar oci://ghcr.io/actions/actions-runner-controller-charts/gha-runner-scale-set \
  -n <ns> -f runners/bihar/values.yaml
sudo k3s kubectl -n <ns> get pods -w   # listener up, no crashloop
```

Rollback: `helm rollback tuna-ci-bihar -n <ns>` (stock image returns).

## Smoke dispatch (one flavor, publish path)

Owner-approved dispatch only. Single variant+flavor, kde vs baseline:

```bash
gh workflow run build-yellowfin.yml -R tuna-os/tunaOS \
  -f flavor=kde -f runner=tuna-ci-bihar
gh run watch -R tuna-os/tunaOS   # pick the dispatched run
```

Verify: job lands on tuna-ci-bihar, tool assert passes, build
telemetry BUILD_SECONDS present, artifacts/manifest/sign hosted.

## Measurement protocol

Baseline hosted (2026-12-17 Icefish run 50128119962): kde 48m05s,
gnome 45m39s, pantheon 43m40s, base 23m27s. Note variant differs;
record same variant/flavor hosted vs bihar for the verdict.

- n>=3 bihar runs, same variant+flavor (yellowfin:kde), cold then warm
- Record per run: queue wait, BUILD_SECONDS, job wall, link state,
  graphroot cold/warm; file in docs/measurement.md + ci#13
- Verdict: bihar wins only if warm wall &lt; hosted wall; if not, keep
  GPU-only self-hosted case and drop image builds (2026-12-17 call)

## Phase 2: per-slot graphroot PVCs (ci#13)

`runners/bihar/graphroot-pvcs.yaml` (4x150Gi) + split into scale sets
tuna-ci-bihar-1..4 maxRunners 1 sharing label tuna-ci-bihar, each
mounting its own graphroot at /var/lib/containers. Never shared RW.
Add prune CronJob + 80% disk alert. Apply only after phase-1 verdict.
Manifests, per-slot values, prune/alert CronJobs and apply order:
[runners/bihar/cache/README.md](https://github.com/tuna-os/ci/blob/main/runners/bihar/cache/README.md).
