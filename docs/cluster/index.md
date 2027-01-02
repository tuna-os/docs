---
sidebar_position: 1
sidebar_label: "cluster"
title: "cluster"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/cluster
---

GitOps for the tuna-os home k3s cluster: karnataka (server, embedded etcd)
and bihar (agent, tainted `tuna-os/slow-link:NoSchedule`, big disk). [Flux](https://fluxcd.io)
v2.10.2 in the cluster pulls this public repository and applies it. Every
change, by a person or an agent, is a pull request.

This repository holds the tuna-os side: Konflux/PaC/Tekton configuration,
hive-lite, the image and build caches, and the ARC runner sets. James's
personal services (Life Hub, Stalwart, home-proxy, Beeper, corral) are in a
separate private repository that the same Flux reads; the only trace of it
here is `clusters/home/home-cluster.yaml`.

## Layout

```
clusters/home/            what Flux runs (guarded)
  flux-system/            Flux itself (pinned flux install --export) and its GitRepository
  infrastructure.yaml     Flux Kustomizations for infrastructure/*
  apps.yaml               ... for apps/*
  home-cluster.yaml       entry point for the private personal-services repository
components/adopt-safe/    safety annotations every layer includes (guarded)
infrastructure/
  pac-tuna-os/            Pipelines-as-Code namespace, quota, LimitRange, Repository CRs, CI cache PVCs
  registry-cache/         zot pull-through image cache on bihar (node-mirror.yaml: the NodePort, guarded)
  build-cache/            sccache over rclone WebDAV on bihar, plus nightly eviction
  tekton-config/          the one key we own in Tekton's config-defaults (guarded)
  kueue/                  Kueue, the admission queue for PipelineRuns
  tekton-kueue/           hands PipelineRuns to Kueue: queues, per-repository caps, priorities
  utah-packages-placement/ node placement, scratch volumes and cleanup for the utah-packages Konflux builds
  monitoring-crds/        the ServiceMonitor CRD only: the Konflux operator needs it
  arc-runners/            ARC controller and tuna-ci runner sets as HelmReleases (not adopted yet)
  cluster-observer/       read-only health checks every 30 min that file, refresh and close GitHub issues for hive-lite
docs/control-plane.md     karnataka's k3s server: etcd disk, snapshots, restore runbook, kubelet reservations
docs/karnataka-disk.md    karnataka's disk: the cleanup job and what it may remove
reports/                  cluster report written by cluster-observer (bot PRs, unguarded): read it first when diagnosing
apps/
  gufo/                   local LLM server (Qwen4 35B-A3B on the karnataka GPU), tailnet only
  hive-lite-reef/         hive-lite reef spoke: namespace guardrails, RBAC, fast NVMe PVs, daemon
schemas/                  JSON schemas for kubeconform (core from yannh/kubernetes-json-schema v1.34.12, CRDs generated)
scripts/validate.sh       the PR check, runnable locally
.tekton/pull-request.yaml the PR check on the cluster's PaC
```

Each directory under `infrastructure/` and `apps/` is one Flux
Kustomization (`flux-system/<layer>-<dir>`, e.g. `infra-build-cache`,
`apps-hive-lite-reef`), so each can be suspended, diffed and pruned on its own.

## CI admission

PipelineRuns in `pac-tuna-os` (Pipelines-as-Code) and `default-tenant`
(Konflux) wait as pending until Kueue admits them. A namespace opts in with
the label `tunaos.org/admission=kueue`.

- **Caps** per repository and per node are the quotas in
  `infrastructure/tekton-kueue/queues.yaml`; the comments there hold the
  measurements behind each number. `Repository.concurrency_limit` stays unset.
- **Priorities**, highest first: `tuna-urgent` 2000, `tuna-push` 1000,
  `tuna-pull-request` 100. `config.yaml` assigns them. `tuna-urgent` is for a
  hand-made test build that should not wait behind a full package rebuild:
  label the PipelineRun `tuna-os/urgent: "true"`. It works in
  `default-tenant` only.
- **A check that stays "queued" on GitHub** after its PipelineRun finished
  means the PaC watcher missed the result, which happens when k3s restarts
  during the run. Annotating the run does not send it again. Push a new
  commit to rerun the check.

## How a change gets to the cluster

1. Branch from `main`, edit manifests, run `scripts/validate.sh` (needs
   `kustomize`, `kubeconform`, `gitleaks`, `python3`; `ruff` for the Python
   lint, which is skipped without it).
2. Open a pull request. Pipelines-as-Code runs the required check
   **Pipelines as Code CI / cluster-validate** on the cluster: `ruff check` of
   the Python code (rules in `ruff.toml`), `kustomize build` of every
   directory, layer wiring (every layer includes `adopt-safe`, every Flux path
   exists), kubeconform against `schemas/`, the secret scan (no plaintext
   `Secret`, every `*.sops.yaml` encrypted, gitleaks), and the Python unit
   tests. The pipeline
   comes from `main` (`pipelinerun_provenance: default_branch`): a PR cannot
   change its own check.
3. Merge.
   - Paths in [GUARDED_PATHS.md](https://github.com/tuna-os/cluster/blob/main/GUARDED_PATHS.md) need a person: GitHub
     requires a Code Owner review (`.github/CODEOWNERS`).
   - Everything else may be merged, by an agent too, once the check passes.
4. Flux sees `main` within a minute and applies the layer. Check with
   `flux get kustomizations` or `kubectl -n flux-system get kustomizations`.
   Drift is corrected every 10 minutes: a change made with `kubectl` to a
   field that is in git is reverted. Make it here instead.

Agents: propose, do not apply. Never `kubectl apply` what lives here. If a
live object must change before git can (an incident), say so in the PR so the
repo is brought back in line.

## Adoption rules (read before editing)

The objects here were created by hand with `kubectl` before Flux existed, and
were imported to match the live cluster exactly. To keep the import from
restarting anything:

- **`kustomize.toolkit.fluxcd.io/ssa: Merge`** on every object
  (`components/adopt-safe`). Flux applies the fields in git and leaves fields
  that kubectl owns alone. Without it Flux takes over every `kubectl*` field
  manager and drops what git omits: `kubectl rollout restart` stamps would go
  and the pods restart. A consequence: deleting a field from git does not
  remove it from the cluster while kubectl still co-owns it. To really remove
  a field, change it to its new value, or drop it in git *and* with
  `kubectl patch` in the same change.
- **`kustomize.toolkit.fluxcd.io/prune: disabled`** on every Namespace, PV and
  PVC: no state is ever deleted by Flux, whatever a layer's `prune` says.
- **`ssa: IfNotPresent`** (created if missing, never updated) on
  `apps/hive-lite-reef` Deployment `hive-lite-reef`: its `localhost/` image is
  rolled out by the hive-lite deploy procedure, which git cannot do yet.
- `localhost/` images exist only in the containerd of the node that runs
  them. Change such a tag only
  after the image has been imported there.
- Keep the repo matching live. Before turning on a layer or `prune`, run
  `flux diff kustomization <name> --path ./<dir>` and expect only Flux's own
  labels and annotations.

## Secrets

No plaintext Secret ever enters git; the check fails on one.

- Existing Secrets (hive-lite-reef-env/-files, ARC's `tuna-ci-github`,
  PaC's `pac-gitauth-*`) are live cluster objects. Manifests reference them by
  name; Flux neither manages nor prunes them.
- New Secrets: write `name.sops.yaml` and run
  `sops --encrypt --in-place name.sops.yaml`. `.sops.yaml` holds the age
  recipient. The private key exists only as the cluster Secret
  `flux-system/sops-age`, which every Flux Kustomization uses for decryption.
  Nobody outside the cluster can decrypt, by design. Back that Secret up
  with the cluster's other state.

## Not here

- Host config: k3s `config.yaml`, `registries.yaml`, firewall, taints, node
  labels. See `hanthor/dotfiles` `home-k3s/`.
- Operator-managed objects: Konflux and Tekton (except the
  `config-defaults` key in `infrastructure/tekton-config`), KubeVirt, CDI.
- Konflux tenants, front-door, lemonade, corral VMs: not imported.

## ARC runner sets

`infrastructure/arc-runners/` describes the Helm releases `arc`
(arc-systems) and `tuna-ci-24-04`, `tuna-ci-26-04`, `tuna-ci-bihar`,
`tuna-iso-gpu` (tuna-ci), chart 0.15.1, with today's values. Both the Flux
Kustomization `infra-arc-runners` and each HelmRelease are suspended: taking
a helm-CLI release over runs a `helm upgrade`, `tuna-ci-24-04`'s last
upgrades failed (conflict with `kubectl patch` on min/maxRunners), and the
live min/max differ from the releases' stored values. The HelmReleases carry
the live min/max. A person adopts them one release at a time: unsuspend the
Kustomization (guarded, `clusters/`), then one HelmRelease, and watch the
listener and runner pods.

## Bootstrap / recovery

Flux was installed without `flux bootstrap`, so the cluster holds no GitHub
credential:

```sh
kubectl apply -f clusters/home/flux-system/gotk-components.yaml
kubectl -n flux-system create secret generic sops-age --from-file=age.agekey=<private key file>
kubectl apply -f clusters/home/flux-system/gotk-sync.yaml
# personal repository: read-only deploy key on hanthor/home-cluster
flux create secret git home-cluster-auth --url=ssh://git@github.com/hanthor/home-cluster --private-key-file=<key>
```

Upgrade Flux: `flux install --export --version=<v> > clusters/home/flux-system/gotk-components.yaml`
in a PR (guarded), then `scripts/update-schemas.sh`.
