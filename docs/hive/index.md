---
sidebar_position: 1
sidebar_label: "hive"
title: "hive"
hide_title: true

status: unknown
---

[![Deployment](https://img.shields.io/badge/deployment-hub.tunaos.org-6366f1?style=flat-square)](https://hub.tunaos.org)
[![Tuna OS](https://img.shields.io/badge/website-tunaos.org-3b82f6?style=flat-square)](https://tunaos.org)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/14261/badge)](https://www.bestpractices.dev/projects/14261)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](https://github.com/tuna-os/hive/blob/v4/LICENSE)

> This repository is a fork of [`hivecommons/hive`](https://github.com/hivecommons/hive)
> that Tuna OS runs against its own repositories. Send bugs, features, and security
> reports for Hive itself upstream. [FORK.md](https://github.com/tuna-os/hive/blob/v4/FORK.md) says what belongs
> where and which documents here describe upstream, not this fork.

AI agent orchestration for open source projects. A single Go program reads GitHub issues and PRs and classifies them by complexity. It sends work to AI agents (Claude, Copilot, Gemini, Goose). The queue depth sets how often each agent runs.

Hive separates decisions into two layers: a **deterministic pipeline** of shell scripts filters, classifies, merge-gates, and enforces rules before any LLM sees the work. Agents only handle judgment calls: they read code, decide on fixes, and write PRs.

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Quick Start

Hive supports two standalone runtimes. **Docker Compose is the default**. The
rest of this README assumes it. **Podman** is a parallel supported choice. It is
not an experiment and we do not recommend it over Docker. Pick one: both install
the same two services (Hive and its gateway that checks credentials) and put the
dashboard on the same port.

| | [Docker Compose](#quick-start-docker-compose) | [Podman](#quick-start-podman) |
| --- | --- | --- |
| Lifecycle | `docker compose up -d` | Quadlet units under systemd |
| Runs as | the Docker daemon | rootful **or** rootless |
| Update path | pull and recreate; optional Watchtower profile | [pinned by digest, with rollback](https://github.com/tuna-os/hive/blob/v4/src/docs/podman-quadlet-update-rollback.md) |

## Quick Start (Docker Compose)

**Prerequisites**

- Docker Engine 24+ with the Compose v2 plugin (`docker compose`, not the legacy `docker-compose`)
- A Linux, macOS, or Windows (WSL2) host on `amd64` or `arm64` — the pre-built images are multi-arch
- `git`, `openssl`, and a GitHub token (PAT or App) for the org you want the hive to work on

```bash
git clone https://github.com/hivecommons/hive.git
cd hive

cp src/hive.yaml.example src/hive.yaml

# src/.env, NOT ./.env. `-f src/docker-compose.yaml` makes `src/` the project
# directory, and that is where Compose reads `.env` from — the same place the
# compose file's own `./hive.yaml` and `./secrets` mounts resolve against. A
# `.env` at the repo root is read by nothing, and since both paths are
# gitignored, neither git nor Compose says so: the hive starts and then 401s on
# every GitHub call, which reads like a bad token rather than an unread file.
echo "HIVE_GITHUB_TOKEN=ghp_..." > src/.env   # classic PAT: repo scope (see src/docs/github-app-setup.md#personal-access-token-pat-scopes)

# REQUIRED. The dashboard's auth proxy enforces this token and refuses to start
# without one, so the gateway on :3001 would proxy to a port nothing is
# listening on. See src/deploy/quadlet/hive.env.example, which is the contract
# for both runtimes.
printf 'HIVE_DASHBOARD_TOKEN=%s\n' "$(openssl rand -hex 32)" >> src/.env

docker compose -f src/docker-compose.yaml up -d
```

Dashboard at `http://localhost:3001`. Confirm it end to end. Do not
assume the port answers: the gateway publishes 3001 whether or not the proxy behind it
came up:

```bash
curl -sf http://127.0.0.1:3001/api/health     # -> {"status":"ok"}
```

[src/docs/operator-reference.md#image-provenance-and-tags](https://github.com/tuna-os/hive/blob/v4/src/docs/operator-reference.md#image-provenance-and-tags) documents the pre-built image tag. Standalone image references come from one source of truth, [`src/deploy/standalone-images.sh`](https://github.com/tuna-os/hive/blob/v4/src/deploy/standalone-images.sh).

To build from source and not use the pre-built image:

```bash
docker compose -f src/docker-compose.yaml build
docker compose -f src/docker-compose.yaml up -d
```

## Quick Start (Podman)

These are the same two services as the Compose stack. They run as systemd units
through Quadlet. When `systemctl start` finishes, Hive has answered `/api/health`.
This is more than a started process. Docker is not required and is not used.

**Prerequisites**

- **Podman 5.0.0+** (ADR-0017 recommends **5.6.0**; the verified floor is
  unknown — see [the requirements note](https://github.com/tuna-os/hive/blob/v4/src/docs/podman-standalone-quadlet.md#requirements))
- **systemd**, and **cgroup v2** — `podman info --format '{{.Host.CgroupsVersion}}'`
- The **Quadlet generator** at `/usr/libexec/podman/quadlet`. It ships with the
  distribution `podman` package; a hand-installed podman binary may not carry it.
- **`aardvark-dns`** — `podman info --format '{{.Host.NetworkBackend}}'` should
  say `netavark`. Without it the gateway starts and cannot resolve `hive`, so
  `:3001` serves 502s. `bin/hive-podman-preflight-ids.sh` fails when the backend
  is netavark but `aardvark-dns` is not installed.
- `git`, `openssl`, and a GitHub token (PAT or App) for the org the hive works on

### One command

`bin/hive-podman-setup.sh` does everything in the manual sequence below. It runs
preflights, writes the configuration, installs the four Quadlet units, and wires
the boot. A final check confirms that the **gateway** answers on the published port.

```bash
git clone https://github.com/hivecommons/hive.git
cd hive

export HIVE_DEPLOY_RUNTIME=podman
bin/hive-podman-setup.sh --rootless        # or --rootful
```

It installs no packages and clones nothing, is idempotent, never overwrites an
existing config without `--force` and never touches `secrets/`. If a step fails, the
run stops and names that step. It does not roll back, so you can inspect the
partial state. It also enforces three couplings that are easy to get wrong by
hand:

- The script reads `dashboard.port` from the unit that will enforce it. The run
  stops if the config does not match. Without this check, a silent hang of 300
  seconds occurs, as the manual block warns below.
- The script creates the volume **through its unit**. The volume then has the
  ownership labels that let `bin/hive-podman-teardown.sh` see it.
- The secrets directory gets the right ownership for the root mode. A rootless
  install gets a warning when linger is off, because the deployment then does not
  survive a reboot.

Add `--enable-linger` to fix that last one during the install, not after.

#### What the script prints

The script runs nine steps. Each step prints a heading (`N/9  <name>`) and then
`PASS`, `WARN` or `FAIL` lines. It writes only to the terminal. To keep a log,
run `bin/hive-podman-setup.sh --rootless 2>&1 | tee setup.log`.

| Step | Good run | If it fails |
|---|---|---|
| 1/9 Runtime | no `FAIL` line | `HIVE_DEPLOY_RUNTIME` is not `podman` (exit 64), or `podman` is not in `PATH` |
| 2/9 Host preflight | `PASS` lines | The failing check names the problem, for example cgroup v1 or no `aardvark-dns`. Fix it and run again |
| 3/9 Configuration | files in `~/.config/hive` (rootless) or `/etc/hive` (rootful) | The script keeps existing files unless you use `--force` |
| 4/9 `dashboard.port` | `PASS` | Add `dashboard.port` to `hive.yaml` |
| 5/9 Secrets directory | mode 750, group 1002 | Check the owner of `secrets/` |
| 6/9 Units | image pulled, four Quadlet units installed | A port in use is shown by the preflight. A pull failure stops the run. Use `--skip-pull` only if the image is local |
| 7/9 Start | `hive.service` and `hive-gateway.service` are `active`, and the gateway answers | `activating` means the healthcheck has not passed. Read `journalctl -u hive.service` (add `--user` for rootless). If the gateway is silent for 60 seconds, check `netavark` and `aardvark-dns` |
| 8/9 `hivectl` | `hivectl` copied to `~/.local/bin` or `/usr/local/bin` | `WARN` only. The install still works |
| 9/9 Boot | `lingering is enabled` (rootless) | `WARN`. The hive will not start after a reboot. Run `loginctl enable-linger $USER` |

A good run ends with a `Hive is running` block. It shows the dashboard URL and
the config, secrets and token paths. If the reboot line does not say
`will NOT survive`, the install is done.

On failure, the script prints `FAILED at step: <step>` and exits with a code
that is not 0. It does not undo the earlier steps.

| Code | Meaning |
|---|---|
| 0 | installed and healthy |
| 64 | wrong use: unknown flag, `--enable-linger` with `--rootful`, or another runtime |
| 70 | a unit file or preflight is missing from the checkout |
| 78 | a step failed |

To retry, fix the cause and run the same command again. The script is safe to
run more than once.

### Or, by hand

Read this even if you use the script. The comments below document the traps,
and the script enforces the same ones.

The block below is **rootless**. For rootful, set `CONF=/etc/hive`, drop the
`podman unshare` line in favour of the `chgrp` beside it, install the units into
`/etc/containers/systemd/` with `sudo`, and drop `--user` from every `systemctl`.

```bash
# Selects the Podman path. WITHOUT THIS the preflights below exit 0 having
# checked nothing — they default to Docker and skip.
export HIVE_DEPLOY_RUNTIME=podman

git clone https://github.com/hivecommons/hive.git
cd hive

# Engine, root mode, cgroups; then subordinate IDs, graphroot, networking.
# A missing subuid range or cgroup v1 host fails HERE rather than as a start
# that times out five minutes later.
bin/hive-podman-preflight.sh
bin/hive-podman-preflight-ids.sh

CONF=~/.config/hive                       # rootful: CONF=/etc/hive
mkdir -p "$CONF/secrets" && chmod 750 "$CONF/secrets"
podman unshare chown -R 0:1002 "$CONF/secrets"    # rootful: chgrp -R 1002 "$CONF/secrets"

cp src/hive.yaml.example "$CONF/hive.yaml"
# REQUIRED. The example ships 3001 for local source runs; the unit's healthcheck
# probes 3002. Keeping 3001 costs a silent 300-second hang with no container
# left to inspect.
sed -i 's/^  port: 3001$/  port: 3002/' "$CONF/hive.yaml"
# then edit the rest of "$CONF/hive.yaml" for your project

cp src/deploy/nginx.conf "$CONF/nginx.conf"

# Must EXIST, even if every line stays commented out: EnvironmentFile= becomes
# `podman run --env-file`, which fails on a missing file.
cp src/deploy/quadlet/hive.env.example "$CONF/hive.env"
chmod 600 "$CONF/hive.env"
printf 'HIVE_DASHBOARD_TOKEN=%s\n' "$(openssl rand -hex 32)" >> "$CONF/hive.env"
# Classic PAT: `repo` scope (`public_repo` for public-only), plus `workflow` at
# L5/L6 if agent PRs may touch `.github/workflows/`. See
# src/docs/github-app-setup.md#personal-access-token-pat-scopes
printf 'HIVE_GITHUB_TOKEN=%s\n'    'ghp_...'                 >> "$CONF/hive.env"

# Now the host preflight, which checks what the steps above just created:
# SELinux labels on the bind sources, secrets reachability, hive.env, port 3001.
HIVE_SRC_DIR="$CONF" bin/hive-podman-preflight-host.sh

# Pull before starting. The generated ExecStart pulls a missing image itself and
# that pull is spent inside TimeoutStartSec; the Hive image is ~3.8GB.
podman pull ghcr.io/hivecommons/hive:stable

# All four Quadlet units — the gateway will not generate without the network it
# names — plus the plain units that wire the stack to boot (#4478).
install -Dm644 src/deploy/quadlet/hive.container         ~/.config/containers/systemd/hive.container
install -Dm644 src/deploy/quadlet/hive-data.volume       ~/.config/containers/systemd/hive-data.volume
install -Dm644 src/deploy/quadlet/hive.network           ~/.config/containers/systemd/hive.network
install -Dm644 src/deploy/quadlet/hive-gateway.container ~/.config/containers/systemd/hive-gateway.container
install -Dm644 src/deploy/systemd/hive-boot.target       ~/.config/systemd/user/hive-boot.target
install -Dm644 src/deploy/systemd/hive-boot-gate.service ~/.config/systemd/user/hive-boot-gate.service
systemctl --user daemon-reload
systemctl --user enable hive-boot-gate.service

# Starting the gateway pulls Hive, the network and the volume up in order.
systemctl --user start hive-gateway.service
```

Dashboard at `http://localhost:3001`. This is the same single published port as
the Compose stack. Hive's own 3001/3002 and the raw ttyd terminal on 7681 stay
inside the container network. Confirm the stack end to end. This also proves
that the gateway found `hive` over the shared network:

```bash
curl -sf http://127.0.0.1:3001/api/health     # -> {"status":"ok"}

# Post-install verification. Healthy NOW is not the same as back after a
# reboot: this is what catches rootless Linger=no, which nothing else reports.
bin/hive-podman-lifecycle-probe.sh check
```

`daemon-reload` runs the generator. `[Install] WantedBy=hive-boot.target`
inside the units wires them to boot, but that is only half. The other half is
`hive-boot-gate.service`, the one real (enableable) unit. The `enable`
above is required.

**Rootless also needs
`loginctl enable-linger "$USER"`**. Without it, the user manager never starts at boot.
Check with `bin/hive-podman-lifecycle-probe.sh check`, not with
`systemctl is-enabled hive.service`, which reports `generated` either way.

The gate lets the boot finish without Hive. It starts `hive-boot.target` only
after systemd finishes startup. A Hive that cannot become healthy
costs only its own `TimeoutStartSec`. The host boot does not wait, in either root mode.

Before #4478, a rootful Hive sat inside the boot transaction. A broken one
held the boot for up to five minutes on every boot, until someone fixed it.
The measurements, with the fix, are here:
[Boot persistence](https://github.com/tuna-os/hive/blob/v4/src/docs/podman-standalone-quadlet.md#4-boot-persistence).

**Security posture — pick deliberately.** The shipped unit requests
`CAP_NET_ADMIN`, so the forced-proxy egress gate is *on* by default. If
that capability is unavailable, set `HIVE_PROXY_ADVISORY_OK=true` in `$CONF/hive.env`.
Hive then starts with the gate **not installed**. With neither, Hive refuses to
start and exits with code 77. It never runs an unenforced capability model.

| | Enforcing (default) | Advisory (`HIVE_PROXY_ADVISORY_OK=true`) |
| --- | --- | --- |
| **Rootful** | **Supported** | Supported as a deliberate choice, **unenforced** |
| **Rootless** | **Supported** (needs `loginctl enable-linger` to survive reboot) | Supported as a deliberate choice, **unenforced** |

Advisory mode is **not** a weaker form of the default and **not** a fallback.
Agents can bypass the MITM proxy, and nothing enforces the ACMM capability model.
Choose it knowingly. Full matrix and the evidence behind each cell:
[src/docs/podman-support-matrix.md](https://github.com/tuna-os/hive/blob/v4/src/docs/podman-support-matrix.md).

To build from source and not use the pre-built image, build the image and tag it
with the name the unit already uses. Then start as above:

```bash
podman build -t ghcr.io/hivecommons/hive:stable -f src/Dockerfile .
```

For full install detail, see
the following document. It covers where systemd looks for units, the traps behind each step above,
boot persistence, and measurements in both root modes:
**[src/docs/podman-standalone-quadlet.md](https://github.com/tuna-os/hive/blob/v4/src/docs/podman-standalone-quadlet.md)**.
Update and rollback: [src/docs/podman-quadlet-update-rollback.md](https://github.com/tuna-os/hive/blob/v4/src/docs/podman-quadlet-update-rollback.md).
Teardown: `bin/hive-podman-teardown.sh`.

## Kubernetes Deployment

### Prerequisites

- `kubectl` configured for your cluster
- Kubernetes 1.24+
- A StorageClass that supports `ReadWriteMany` (NFS recommended for zero-downtime rollouts)
- cert-manager (for TLS certificates)
- nginx-ingress (to route ingress traffic)

### Hosted Option

The [Hive Hub](https://hive.hivecommons.dev) provides hosted hives with OAuth-protected dashboards, a public registry, and cross-hive leaderboards. No cluster required.
The canonical hub address is now `https://hive.hivecommons.dev`; the legacy
`https://hive.kubestellar.io` hostname redirects during the cutover.
Start with the [guide to the hosted hub](https://github.com/tuna-os/hive/blob/v4/src/docs/hosted-hub.md) to sign in,
request a hosted hive, and finish first-run setup.

If you need to run your own private hub instead, see the
[guide to deploy a self-hosted hub](https://github.com/tuna-os/hive/blob/v4/src/docs/hub-deployment.md).

### Self-Hosted Deployment

#### 1. Create the namespace

```bash
kubectl apply -f src/deploy/k8s/namespace.yaml
```

Or manually:

```bash
kubectl create namespace hive
```

#### 2. Create secrets

```bash
kubectl -n hive create secret generic hive-secrets \
  --from-literal=HIVE_GITHUB_TOKEN=ghp_... \
  --from-literal=HIVE_DASHBOARD_TOKEN="$(openssl rand -hex 32)"
```

The PAT needs the classic `repo` scope (`public_repo` for public-only repos),
plus `workflow` at L5/L6 if agent PRs may touch `.github/workflows/`. Hive never
checks scopes at startup. A token with wrong scopes gives a generic
GitHub 403 — see [Personal access token (PAT) scopes](https://github.com/tuna-os/hive/blob/v4/src/docs/github-app-setup.md#personal-access-token-pat-scopes).

The dashboard token is an opaque shared secret with no server-side strength
check — always generate it with a CSPRNG as above, never a hand-typed value.
See [how to generate and rotate `HIVE_DASHBOARD_TOKEN`](https://github.com/tuna-os/hive/blob/v4/src/docs/env-vars.md#generating-and-rotating-hive_dashboard_token).

For GitHub App auth (recommended for production), add the private key:

```bash
kubectl -n hive create secret generic hive-secrets \
  --from-literal=HIVE_GITHUB_TOKEN=ghp_... \
  --from-file=gh-app-key.pem=/path/to/key.pem
```

With `github.app_id`/`key_file` set, the App path gives the
repository permissions and the PAT is only a fallback; see
[GitHub App setup](https://github.com/tuna-os/hive/blob/v4/src/docs/github-app-setup.md) for both paths.

#### 3. Create ConfigMap from hive.yaml

```bash
cp src/hive.yaml.example hive.yaml
# Edit hive.yaml: set your org, repos, agents, and governor config

kubectl create configmap hive-config -n hive --from-file=hive.yaml=hive.yaml
```

#### 4. Create PersistentVolumeClaim

Apply the provided PVC manifest:

```bash
kubectl apply -f src/deploy/k8s/pvc.yaml
```

The default PVC asks for 10Gi with `ReadWriteOnce`. For updates with no downtime, use an NFS-backed StorageClass with `ReadWriteMany`:

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: hive-data
  namespace: hive
spec:
  accessModes:
    - ReadWriteMany
  storageClassName: nfs
  resources:
    requests:
      storage: 10Gi
```

#### 5. Deploy

```bash
kubectl apply -f src/deploy/k8s/deployment.yaml
kubectl apply -f src/deploy/k8s/service.yaml
```

The deployment runs a single replica with liveness and readiness probes on `/api/health`. Resource defaults: 500m CPU / 512Mi memory (requests), 2 CPU / 2Gi memory (limits).

#### 6. Set up Ingress with TLS

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: hive
  namespace: hive
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/proxy-body-size: "50m"
    nginx.ingress.kubernetes.io/proxy-read-timeout: "3600"
    nginx.ingress.kubernetes.io/proxy-send-timeout: "3600"
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - hive.example.com
      secretName: hive-tls
  rules:
    - host: hive.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: hive
                port:
                  name: dashboard
```

SSE connections to the dashboard need long timeouts.

#### Quick apply (all manifests)

```bash
kubectl apply -f src/deploy/k8s/namespace.yaml
kubectl -n hive create secret generic hive-secrets \
  --from-literal=HIVE_GITHUB_TOKEN=ghp_...   # classic PAT: repo scope — see src/docs/github-app-setup.md#personal-access-token-pat-scopes
kubectl create configmap hive-config -n hive --from-file=hive.yaml=hive.yaml
kubectl apply -f src/deploy/k8s/pvc.yaml
kubectl apply -f src/deploy/k8s/deployment.yaml
kubectl apply -f src/deploy/k8s/service.yaml
```

### Ports

| Port | Purpose |
|------|---------|
| 3001 | Dashboard (supports auth token) |
| 3002 | Internal API |
| 7681 | ttyd web terminal |

### Volumes

| Mount Path | Purpose |
|------------|---------|
| `/etc/hive/hive.yaml` | Configuration (read-only, from ConfigMap) |
| `/data` | Persistent state: metrics, beads, logs |
| `/secrets` | GitHub App key and other secrets (read-only) |

## Configuration

All runtime config lives in a single `hive.yaml`. Hive replaces `${VAR}` with the value of the environment variable.

References:

- [src/hive.yaml.example](https://github.com/tuna-os/hive/blob/v4/src/hive.yaml.example): the full reference.
- [src/docs/env-vars.md](https://github.com/tuna-os/hive/blob/v4/src/docs/env-vars.md): all environment variables in one place.
- [src/docs/agent-configuration.md](https://github.com/tuna-os/hive/blob/v4/src/docs/agent-configuration.md): agent configuration.
- [src/AGENT-DEFINITION.md](https://github.com/tuna-os/hive/blob/v4/src/AGENT-DEFINITION.md): the YAML format for agents that you can move between hives.
- [src/docs/supervisor.md](https://github.com/tuna-os/hive/blob/v4/src/docs/supervisor.md): the supervisor agent.
- [src/docs/telemetry.md](https://github.com/tuna-os/hive/blob/v4/src/docs/telemetry.md) and [src/docs/operations.md](https://github.com/tuna-os/hive/blob/v4/src/docs/operations.md): the opt-in observability and operational-readiness agents (L5/L6 only).
- [docs/backend-setup.md](https://github.com/tuna-os/hive/blob/v4/docs/backend-setup.md): CLI backends.
- [docs/inference-backends.md](https://github.com/tuna-os/hive/blob/v4/docs/inference-backends.md): model gateways.
- [docs/migration-v1-v2.md](https://github.com/tuna-os/hive/blob/v4/docs/migration-v1-v2.md): migration from v1 to v2.
- [src/docs/migration-v2-v4.md](https://github.com/tuna-os/hive/blob/v4/src/docs/migration-v2-v4.md): upgrade of a v2 deployment to v4.

The shell pipeline at the top level is deterministic. It uses a separate project file,
`config/hive-project.yaml.example`; see [config/README.md](https://github.com/tuna-os/hive/blob/v4/config/README.md)
before you run the `bin/` scripts directly.

```yaml
project:
  org: your-org
  repos:
    - repo-one
    - repo-two
  primary_repo: repo-one
  ai_author: your-bot-user

agents:
  scanner:
    enabled: true
    backend: claude
    model: claude-sonnet-4-6
    beads_dir: /data/beads/scanner
    clear_on_kick: true

governor:
  eval_interval_s: 300
  modes:
    surge:
      threshold: 20
      scanner: 15m
      reviewer: pause
    busy:
      threshold: 10
      scanner: 15m
      reviewer: 1h
    quiet:
      threshold: 2
      scanner: 15m
      reviewer: 45m
    idle:
      threshold: 0
      scanner: 15m
      reviewer: 15m

hub:
  enabled: true
  url: https://hive.hivecommons.dev
  contribute:
    enabled: true
```

### GitHub Auth

Use a personal access token or a GitHub App:

```yaml
github:
  token: ${HIVE_GITHUB_TOKEN}
```

```yaml
github:
  app_id: 12345
  installation_id: 67890
  key_file: /secrets/gh-app-key.pem
```

## ACMM Levels

Hive uses an **Capability Maturity Model for AI** (ACMM) with six levels that control what agents may do:

| Level | Name | Agents | What agents can do |
|-------|------|--------|-------------------|
| L1 | Inception (Assisted) | 2 | Interactive advisor and project inception. Advisory beads only. |
| L2 | Advisory (Instructed) | 5 | Observe and report findings as dashboard beads. No GitHub interaction. |
| L3 | Quality-Gated (Measured) | 6 | Quality agent opens issues and hold-gated PRs. Others remain advisory. |
| L4 | Security-Aware (Adaptive) | 7 | All agents file issues. Quality, sec-check, and CI open hold-gated PRs. |
| L5 | Semi-Autonomous (Semi-Automated) | 9 | All agents open hold-gated PRs. Humans batch-review and approve. |
| L6 | Fully Autonomous | 10 | Agents open PRs and auto-merge on green CI. No hold label required. |

Each level defines per-agent **policy modes**: advisory (observe only), measured (file issues), holdgated (PRs with hold label), or full (auto-merge). See `src/docs/acmm-policy-matrix.md` for the full matrix. Browse the [documentation index](https://github.com/tuna-os/hive/blob/v4/src/docs/README.md) for operations, contributor relay, snapshots, health checks, and design guides.

Operational references from the repository root include [hub disaster recovery](https://github.com/tuna-os/hive/blob/v4/docs/HUB_DISASTER_RECOVERY.md), [federation design](https://github.com/tuna-os/hive/blob/v4/docs/federation-design.md), [outreach antispam policy](https://github.com/tuna-os/hive/blob/v4/docs/outreach-antispam.md), [macOS deployment notes](https://github.com/tuna-os/hive/blob/v4/docs/macos.md), [backend setup](https://github.com/tuna-os/hive/blob/v4/docs/backend-setup.md), and [observability guidelines](https://github.com/tuna-os/hive/blob/v4/docs/OBSERVABILITY.md). Worked examples live under [examples/](https://github.com/tuna-os/hive/blob/v4/examples/README.md), including [KubeStellar skill and campaign configs](https://github.com/tuna-os/hive/blob/v4/examples/kubestellar/README.md), [notes on the SQLite state backend](https://github.com/tuna-os/hive/blob/v4/examples/sqlite-state.md), and [ACMM runtime fragments](https://github.com/tuna-os/hive/blob/v4/examples/acmm/README.md).

## Architecture

Hive runs as a single container with three long-lived processes:

- **Go binary** (`hive`, `:3002`) — the brain. It runs six goroutines. They are the governor eval loop and the agent manager (tmux).
  The others are the dashboard API, the MITM GitHub proxy, the hub heartbeat, and the token counter.
- **Node.js proxy** (`:3001`) — the public front door. Reverse-proxies to the Go API with auth and path-rewrite, and streams SSE/WebSocket to the dashboard and web terminal.
- **ttyd** (`:7681`) — web terminal onto the agent tmux sessions.

The governor checks the queue depth at a set interval and switches between four modes (`SURGE`, `BUSY`, `QUIET`, `IDLE`), each with per-agent cadences. A deterministic pipeline (Go + shell) filters, classifies, and merge-gates all GitHub work before it starts any agent. The pipeline uses three independent layers to limit each agent: CLI tool denial, least-privilege scoped tokens, and a network-level MITM proxy. Each layer uses the mode that ACMM assigns to the agent.

```mermaid
flowchart LR
    github["GitHub<br/>issues · PRs"] --> gov["Governor<br/>(queue depth → mode → kick)"]
    gov --> pipe["Deterministic pipeline<br/>classify · merge-gate · enforce"]
    pipe --> agents["AI agents (tmux)<br/>Claude · Copilot · Gemini · Goose"]
    agents --> guard["Guardrails<br/>tool deny · scoped token · MITM proxy"]
    guard -->|"gated writes"| github
    agents -.-> beads["Beads ledger<br/>(git-backed work items)"]
    gov -.->|"heartbeat"| hub["Hive Hub<br/>registry · leaderboard"]
    dash["Dashboard :3001"] -.->|"SSE"| gov
```

**See [src/docs/architecture.md](https://github.com/tuna-os/hive/blob/v4/src/docs/architecture.md) for the full reference architecture.** It covers the process model, the governor loop, the deterministic pipeline, and guardrails in layers. It also covers ACMM, beads, hub and spoke, and an end-to-end walkthrough, with Mermaid diagrams. Operator safety references include [trajectory review](https://github.com/tuna-os/hive/blob/v4/src/docs/trajectory-review.md), [dashboard health checks](https://github.com/tuna-os/hive/blob/v4/src/docs/health-checks.md), [sandbox guardrails](https://github.com/tuna-os/hive/blob/v4/src/docs/sandbox-isolation.md), [manual setup](https://github.com/tuna-os/hive/blob/v4/src/docs/manual-provisioning.md), [cross-cluster migration](https://github.com/tuna-os/hive/blob/v4/src/docs/cross-cluster-migration.md), and [how configs stack](https://github.com/tuna-os/hive/blob/v4/src/docs/config-layering.md). [dashboard/openapi.json](https://github.com/tuna-os/hive/blob/v4/dashboard/openapi.json) is the dashboard API reference.

See also the [roadmap](https://github.com/tuna-os/hive/blob/v4/ROADMAP.md) (release-line trajectory, with the [detailed near-term plan](https://github.com/tuna-os/hive/blob/v4/src/docs/roadmap.md)), the [upgrade guide](https://github.com/tuna-os/hive/blob/v4/UPGRADE.md), the [documentation index](https://github.com/tuna-os/hive/blob/v4/src/docs/README.md), and the [landscape comparison](https://github.com/tuna-os/hive/blob/v4/src/docs/landscape.md) for community-facing documents.

## Terminal dashboard

`hivectl tui` is a full-screen terminal view of the fleet that you control with the keyboard.
It shows agents, governor, token spend, and activity in a live 2×2 grid.
It has actions for pause/resume, model apply, kick, and ACMM level. It is **not a second
Hive runtime**. It is another client of the dashboard API. The web
dashboard at `:3001` uses the same API, the same auth token, and the same SSE stream.

```bash
export HIVE_DASHBOARD_TOKEN="..."
hivectl tui
```

See [`hivectl tui` in the command reference](https://github.com/tuna-os/hive/blob/v4/src/docs/hivectl.md#tui--live-terminal-dashboard)
for keybindings, pane cadence, and v1 boundaries. For the reasons behind the design, see
[the design record](https://github.com/tuna-os/hive/blob/v4/src/docs/design/tui.md).

## Tuna OS deployment

TunaOS runs this fork on one VPS. Since 2026-10-25, the hub and both hives
are Docker Compose services, not Kubernetes workloads.
[FORK.md](https://github.com/tuna-os/hive/blob/v4/FORK.md#what-the-fleet-runs) tells which binary each service runs.
The hub lists the two official hives and their public guide to contribute.

| Host | Role |
| --- | --- |
| [hub.tunaos.org](https://hub.tunaos.org) | Hub and [AI CLI donation guide](https://hub.tunaos.org/#contribute) |
| [school.tunaos.org](https://school.tunaos.org) | School — OS, image builds, and installers |
| [reef.tunaos.org](https://reef.tunaos.org) | Reef — applications and distribution |

`hive.tunaos.org` is an alias for School, not a third hive.
[Deployment roles](https://github.com/tuna-os/hive/blob/v4/docs/tuna-os-deployment-topology.md) tells what each host does.
Hive dashboards need authentication; the contribution guide is public.

- Website: [tunaos.org](https://tunaos.org)
- Organization: [github.com/tuna-os](https://github.com/tuna-os)
- Fork scope and upstream: [FORK.md](https://github.com/tuna-os/hive/blob/v4/FORK.md)

## Contribute to a Hive

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**
Use the hub's existing online round-robin setup. Keep its terminal open;
press Ctrl+C to stop.

**ClankeR** is the contributor relay. It runs an AI coding CLI on your machine
for tasks from a hive's backlog. Your provider's subscription quota or API
charges apply. Read the hub guide's credential and container limits before
you start; never post account secrets or API keys in an issue or pull request.

For other Hive deployments, relay configuration, and operator-delegated
roles, see [the contributor relay guide](https://github.com/tuna-os/hive/blob/v4/src/docs/contributor-relay.md) and
[contributor trust and roles](https://github.com/tuna-os/hive/blob/v4/src/docs/contributor-trust-and-roles.md).

## Contributing

To add code or documentation to Hive itself, read
the [contributor guide](https://github.com/tuna-os/hive/blob/v4/CONTRIBUTING.md) and open an issue or pull request.
Other deployments are on the [upstream Hive Hub](https://hive.hivecommons.dev).

[CHANGELOG.md](https://github.com/tuna-os/hive/blob/v4/CHANGELOG.md) records recent changes that users can see.

## Security

Please see [SECURITY.md](https://github.com/tuna-os/hive/blob/v4/SECURITY.md) for the vulnerability disclosure process. Do not report security vulnerabilities through public issues or pull requests.

---

Apache 2.0
