---
sidebar_position: 2
title: "Contributing"
---

hive-operator is a Go Kubernetes operator. It reconciles Hive custom resources, publishes metrics, and moves selected Hive operations from shell CronJobs into controllers. Read [README.md](https://github.com/tuna-os/hive-operator/blob/main/README.md) for current controller status and [DESIGN.md](https://github.com/tuna-os/hive-operator/blob/main/DESIGN.md) before changing reconciliation or shadow-diff behaviour.

## Prerequisites

Install or provide these before running commands:

- Git.
- Go at or above the version in the `go` line of `go.mod`. With `GOTOOLCHAIN=local`, an older Go refuses to build the module; with the default `GOTOOLCHAIN=auto`, it downloads that version first. CI pins its exact Go version in `.github/workflows/ci.yml` and `.github/workflows/image.yml` (`go-version`), and both container build files name their Go image in the `FROM ... AS build` line.
- GNU Make for the repository targets in `Makefile`.
- `kubectl` and a kubeconfig for `make deploy`, `make run`, sample resources, and shadow-diff checks. Unit tests and local builds do not need a cluster.
- Docker for `make docker-build` and `make docker-build-usage`.
- Network access to download Go modules. Manifest generation runs `controller-gen` through `go run`; no global controller-tools install is required.

Confirm the Go toolchain before starting:

```sh
go version
```

Do not point sample or promotion commands at a production cluster. The sample resources include `Enforce` modes and are intended for a disposable or explicitly authorized Hive environment.

## Checkout and repository layout

```sh
git clone https://github.com/tuna-os/hive-operator.git
cd hive-operator
```

Important paths:

- `api/v1alpha1/` — custom-resource types and generated deepcopy code.
- `internal/controller/` — reconcilers and Kubernetes integration.
- `internal/rotation/`, `internal/liveness/`, and `internal/usage/` — controller policy and usage logic.
- `cmd/` — manager, shadow-diff, and usage-sidecar entry points.
- `config/crd/`, `config/rbac/`, and `config/manager/` — generated and deployment manifests.
- `config/rbac-fleet/` — the per-namespace bindings of the operator's role.
- `config/samples/` and `config/usage/` — example resources.
- `docs/` — promotion and operational runbooks.

## Build, format, generate, and test

The Makefile keeps generated artifacts reproducible and invokes `controller-gen` through a pinned `go run` version.

```sh
make generate     # update api/v1alpha1 generated deepcopy code
make manifests    # update config/crd and config/rbac
make fmt          # format Go sources
make vet          # run go vet ./...
make test         # run go test ./... -count=1
make build        # fmt, vet, and build bin/manager
make all          # generate, manifests, and build
```

Run `make generate` and `make manifests` after API or RBAC changes. Review generated diffs with the source change; do not hand-edit generated files. `make build` writes `bin/manager`, which is ignored by Git.

For a focused package test, use the Go tool directly, for example:

```sh
go test ./internal/rotation -count=1
```

## Pull request checks

Three workflows run on every pull request, and each one can fail it:

- `ci` (`.github/workflows/ci.yml`) runs `go build ./...`, `go vet ./...`, and `go test ./... -count=1` with the Go version pinned in its `go-version`. `make vet` and `make test` run the same commands locally. The `image` workflow runs them again after a merge to `main` or a version tag, before it publishes the images.
- `govulncheck` (`.github/workflows/govulncheck.yml`) fails when the code calls a function with a known vulnerability. It runs inside the `golang` image pinned in the `FROM ... AS build` lines of `Dockerfile` and `Dockerfile.usage`, so a pinned image that falls behind a Go security release fails it. It also runs on pushes to `main` and weekly. To run the same scanner with your local toolchain:

  ```sh
  go run golang.org/x/vuln/cmd/govulncheck@v1.9.0 ./...
  ```

  A local run checks the standard library of your own Go version, not the one in the pinned image, so its results can differ from CI.
- `actions-security` (`.github/workflows/actions-security.yml`) checks the workflows themselves. Its `lockfile` job fails when `.github/workflows/actions.lock` does not match the `uses:` lines in the workflows. After you add a workflow or change a `uses:` line, regenerate the lockfile with the GitHub CLI extension `github/gh-actions-lock` (the workflow installs a pinned version) and commit the result:

  ```sh
  gh extension install github/gh-actions-lock
  gh actions-lock
  ```

  Its `zizmor` job fails on any finding from the [zizmor](https://github.com/zizmorcore/zizmor) workflow linter, at the version pinned in the workflow.

`go test` also runs `internal/docguard`, which fails when a Markdown file restates a toolchain version (for example `Go 1.x` or `golang:1.x`). Name the manifest instead, such as the `go` line of `go.mod`, because Renovate bumps the manifest and not the prose.

## Scheduled checks

`unreleased-fixes` (`.github/workflows/unreleased-fixes.yml`) runs daily and does not run on pull requests. Operators install the image that `config/manager/manager.yaml` pins, so a security fix protects nobody until that pin includes it. The check fails when a merged security fix has waited more than 7 days for the pin. A commit counts as a security fix when its title starts with `fix(security)`, or starts with `fix` and names a `GO-`, `GHSA-` or `CVE-` advisory, and it changes `cmd`, `internal`, `api`, `go.mod`, `go.sum`, `Dockerfile` or `Dockerfile.usage`. Changes under `config/` ship when they merge and do not count.

To clear it, move the pin. The `image` workflow publishes each `main` commit as `ghcr.io/tuna-os/hive-operator:sha-<short-sha>`. Set the `image:` line in `config/manager/manager.yaml` to the tag of a `main` commit that contains the fix, and say in the pull request what changed between the two builds that an operator must apply as well (CRDs, RBAC or new flags).

## Run locally against Kubernetes

`make deploy` generates manifests and applies CRDs, RBAC, and the manager Deployment in `hive-system`. The operator's role is bound in the hive namespaces only (`config/rbac-fleet`), and those namespaces must exist first. On a disposable cluster, create them:

```sh
for ns in hive hive-reef hive-hanthor hive-hub hive-contributors; do kubectl create namespace "$ns"; done
make deploy
kubectl -n hive-system get deployment hive-operator
```

To run the manager from the checkout instead of the Deployment, use a dedicated cluster and do not run both managers against the same resources:

```sh
make run
```

`make run` disables leader election and binds the local dashboard to port `8082`. Stop it with Ctrl+C. Remove the installed resources when finished:

```sh
make undeploy
```

The local process needs the Kubernetes permissions installed by `make deploy` and access to any Hive API endpoints referenced by the resources it reconciles. `make deploy` does not apply sample resources.

## Apply sample resources

Review each manifest and cluster context first. Apply only to an authorized test environment:

```sh
kubectl apply -f config/samples/fleet.yaml
kubectl apply -f config/samples/release.yaml
kubectl apply -f config/samples/housekeeping.yaml
kubectl apply -f config/usage/usagepools.yaml
```

The samples intentionally exercise different controllers:

- `fleet.yaml` creates `SharedAuth`, `HiveSpoke`, and `ModelLadder` resources.
- `release.yaml` creates a `HiveRelease` rollout plan.
- `housekeeping.yaml` creates `HiveHousekeeping` desired state for the remaining hive-ops CronJobs.
- `usagepools.yaml` creates provider-account usage pools; the `hive-usage` sidecar is optional.

Promotion is not a routine development step. Read [docs/rotation-promotion.md](https://github.com/tuna-os/hive-operator/blob/main/docs/rotation-promotion.md), [docs/liveness-promotion.md](https://github.com/tuna-os/hive-operator/blob/main/docs/liveness-promotion.md), [docs/release.md](https://github.com/tuna-os/hive-operator/blob/main/docs/release.md), and [docs/housekeeping.md](https://github.com/tuna-os/hive-operator/blob/main/docs/housekeeping.md) before changing any resource from `Shadow` to `Enforce` or retiring a CronJob.

## Shadow-diff development

Shadow-diff compares controller output with captured or live shell-job output. It is read-only, but live mode still requires authorized cluster access.

Against a live cluster:

```sh
go run ./cmd/hive-shadow-diff --live
```

Against captured inputs:

```sh
go run ./cmd/hive-shadow-diff --bash bash.log --spoke spoke.json
```

For liveness comparisons, use the corresponding flags documented in [docs/liveness-promotion.md](https://github.com/tuna-os/hive-operator/blob/main/docs/liveness-promotion.md). Classify every difference using the categories in [DESIGN.md](https://github.com/tuna-os/hive-operator/blob/main/DESIGN.md) before changing logic: snapshot skew, ladder data, journal state, or an actual parity defect.

## Container images and usage sidecar

The default image names are defined in `Makefile`:

```sh
make docker-build
make docker-build-usage
```

Override tags without editing files:

```sh
make docker-build IMG=ghcr.io/tuna-os/hive-operator:dev
make docker-build-usage USAGE_IMG=ghcr.io/tuna-os/hive-operator/hive-usage:dev
```

The sidecar image pins the Linux x64 `@ccusage/ccusage-linux-x64` package in `Dockerfile.usage`. Keep its version and npm integrity value aligned when updating it. To inspect copied logs without changing a Hive pod, run the sidecar once against a local copy:

```sh
go run ./cmd/hive-usage --once --home /path/to/copy/of/data/home --ccusage "$(which ccusage)" --state ""
```

Replace `/path/to/copy/of/data/home` with a read-only copy and provide a compatible `ccusage` binary. Do not point this command at a live shared store unless the access and impact are explicitly authorized.

## Pull requests

1. Keep changes focused. Update generated CRDs, RBAC, or deepcopy output when their source changes.
2. Add or update tests for controller transitions, policy boundaries, and parity rules. Preserve golden fixtures when they document live shell output.
3. Add a changelog fragment under `changelog.d/` for a user-visible change. [changelog.d/README.md](https://github.com/tuna-os/hive-operator/blob/main/changelog.d/README.md) gives the name and content format.
4. Run the relevant `make` targets locally and inspect `git diff` before committing.
5. Sign commits with the Developer Certificate of Origin:

   ```sh
   git commit -s -m "docs: describe the change"
   ```

6. Open a pull request against `main` with a summary, verification commands, cluster-impact notes, and any required rollout or rollback procedure. Never include credentials, kubeconfigs, API keys, or copied production state.

Changes that alter promotion order, controller authority, image rollout, credentials, or production manifests need explicit maintainer review. Keep operational decisions in the relevant `docs/` runbook and update the README or sample comments when behaviour changes.

To report a security vulnerability, do not open a public issue. Follow [SECURITY.md](https://github.com/tuna-os/hive-operator/blob/main/SECURITY.md).
