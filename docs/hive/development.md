---
sidebar_position: 11
title: "development"
---

This guide describes the local workflow to change the Hive Go codebase on the `v4` branch.

## Prerequisites

- Git and GitHub CLI (`gh`) for normal issue and PR workflows.
- Go `1.25.6`, as declared by [`src/go.mod`](https://github.com/tuna-os/hive/blob/v4/src/go.mod).
- Docker or Podman if you test the relay or deployment paths of a containerized contributor.
- `tmux` for local agent/contributor workflows that attach CLIs to terminal sessions.
- `just` if you use the repository's helper recipes (`brew install just` on macOS, or install from the `just` project for your platform).
- Optional agent CLIs for the agents you test locally: Claude Code, GitHub Copilot/`gh`, Gemini, Bob, Goose, Codex, Pi, or Antigravity.

## Clone and branch

```bash
git clone https://github.com/hivecommons/hive.git
cd hive
git switch -c <topic-branch> origin/v4
```

Use `v4` as the PR base for ordinary Hive development. Rebase or recreate your branch from a fresh `origin/v4` before you open or update a PR.

## Build

Build every package in the Go module:

```bash
cd src
go build ./...
```

To build only the main Hive binary during quick iteration:

```bash
cd src
go build ./cmd/hive
```

## Test

Run the module tests from `src/`:

```bash
cd src
go test ./...
```

The `src/test/` package holds the inception e2e/regression suite. Those tests
talk to a **live hive over the network**. They sit behind the `integration`
build tag, so the command above compiles the package but runs none of them.
A plain `go test ./...` never runs this suite, and a green run says nothing
about it. To run it:

```bash
cd src
HIVE_URL=http://<host>:<port> HIVE_TOKEN=<token> go test -tags integration ./test/...
```

The suite skips itself (exit 0) when `HIVE_URL` is unset or the endpoint does
not answer a fast TCP dial. A run that passes without those variables means
"skipped", not "verified". Run it when you touch inception code; the normal
`go test ./pkg/...` loop is enough otherwise. See `src/test/doc.go` for the
package's own description.

If a local environment dependency prevents a full run, include the package that fails and a summary of the error in the PR. Also run the smaller package tests that your change affects.

Useful narrower loops:

```bash
cd src
go test ./pkg/...
go test ./cmd/hive
```

### The plain command above is weaker than the gate

`go test ./...` is not what CI runs.
[`.github/workflows/v2-tests.yml`](https://github.com/tuna-os/hive/blob/v4/.github/workflows/v2-tests.yml) is the
workflow that publishes the required `test` check. Its runs differ by event,
but every test job uses the same three flags.

On a pull request, one job, `test (fast lane)`, runs the whole suite. A second
job, `test (dashboard shuffle)`, runs `pkg/dashboard` in shuffled order. The
`test` check passes only when both jobs pass:

```bash
cd src
go test ./pkg/... ./cmd/... ./internal/... -short -race -count=1   # test (fast lane)
```

On the hourly schedule, on a push, and on a manual run, the workflow shards the
same suite across many jobs. This is for wall-clock time only:

```bash
cd src
go test ./pkg/hub     -short -race -count=1 -run '<1/3 slice>'   # test (hub i/3)
go test ./pkg/agent   -short -race -count=1 -run '<1/5 slice>'   # test (agent i/5)
go test $PKGS         -short -race -count=1                      # test (rest i/3)
```

`pkg/hub` and `pkg/agent` are each sliced across several jobs by test
*function* (they are single packages too slow to run whole). Everything else
from `go list ./pkg/... ./cmd/... ./internal/...` goes into balanced
buckets. The union of the shards is the same package set as the fast lane.

Every test job also runs with `-v` and posts its slowest test functions to the
job's step summary. Look there before you use a local profile when the gate
feels slow. The sharded runs add `-shuffle=on` (the seed is in the log). The
fast lane does not. An order-dependent test outside `pkg/dashboard` therefore
shows up as a filed issue, not as a red PR.

What changes between your loop and the gate is the *flags*, not the coverage.
To reproduce the PR gate locally, run the fast-lane command above.

What each flag changes:

- **`-race`** is the one most likely to catch a bug you would otherwise ship. A
  data race or a lock-order mistake usually passes a non-race run.
  It shows only under load in production. This repository has paid for that
  many times. See the `writeMu` / `WriteControl` notes in
  [`src/pkg/dashboard/contribute_ws.go`](https://github.com/tuna-os/hive/blob/v4/src/pkg/dashboard/contribute_ws.go).
  They exist because many writers on one WebSocket at once caused
  deadlocks from mutex re-entrancy. Before you push, run
  the race build of the packages you changed.
- **`-short`** sets `testing.Short()`, so any test guarded by
  `if testing.Short() { t.Skip(...) }` does **not** run in CI. This cuts both
  ways, and both directions bite. A slow test you write without a `Short` guard
  runs in every test job and adds to the gate's wall clock. A test you write
  *behind* a `Short` guard never runs in the gate. A green
  check that is required says nothing about it, as a plain run says nothing
  about the `integration` suite above. Guard slow *setup*, not the assertion
  that proves your fix.
- **`-count=1`** disables the test result cache. Without it, an unchanged
  package reports its old verdict and does not run again. You do not want
  this when you try to reproduce a failure or find a flaky test.

Two flags that appear in CI but are *not* part of the PR gate:

- **`-timeout 600s`** is used only by the hourly coverage cron
  ([`.github/workflows/coverage-hourly.yml`](https://github.com/tuna-os/hive/blob/v4/.github/workflows/coverage-hourly.yml)),
  which runs the suite unsharded. The PR fast lane and the shards pass no
  `-timeout`, so each test binary gets Go's default of 10 minutes. On a pull
  request that bound applies to each whole package, and the fast-lane job
  itself stops after 30 minutes (`timeout-minutes: 30`).
- **`-coverprofile`** The fast lane and each shard add it to feed a coverage
  report for each package. The report scores coverage, but it is not the required merge gate. A test that fails is.

Neither the PR gate nor the cron runs `./test/...`. Both list
`./pkg/... ./cmd/... ./internal/...` explicitly. The integration suite also needs
the `integration` build tag and a live hive, as described above.

## Test (Node.js proxy and dashboard)

Two packages that use Node sit outside the Go module. Neither pins an
`engines` field; CI uses Node 22 (`actions/setup-node` with
`node-version: '22'`), so use Node 22 with the npm that ships with it.

**Proxy (`src/proxy/`).** Install dependencies, then run the suite:

```bash
cd src/proxy
npm ci
npm test
```

`npm test` runs the `test` script in `src/proxy/package.json`: a chain of plain
`node <name>.test.js` invocations (`server.test.js`, `health_probe.test.js`,
the `session_cookie_*` and `session_pubkey_rotation` tests,
`terminal_cookie_verify`, `redoc_pin`, the two `csp_*` tests,
`ttyd_auth_retry` and `gh_setup_proxy`). There is no Jest or other test runner;
each file is a standalone script. The chain joins the files with `&&`, so the
first file that fails stops the run. Its output shows the failure. To iterate
fastest, run one file directly (for example `node server.test.js`). A
missing-module error (`Cannot find module 'express'` or `'ws'`)
means `npm ci` has not been run in `src/proxy/`.

CI runs the same thing in the `Proxy Tests` step of
[`.github/workflows/v2-ci.yml`](https://github.com/tuna-os/hive/blob/v4/.github/workflows/v2-ci.yml):
`cd proxy && npm ci && npm test` (the job's default directory is `src/`).

**Dashboard (`dashboard/`).** This package has its own `package.json` and runs
its tests with `node --test`, which ships with Node:

```bash
cd dashboard
npm ci
npm test    # node --test 'test/**/*.test.js'
```

Today that covers `dashboard/test/contribute.test.js`. No workflow in
`.github/workflows/` runs `npm test` in `dashboard/`, so these tests are not
part of the CI gate; run them yourself when you change `dashboard/server.js`.

**The browser UI.** There are no browser or UI tests. What CI does for the UI
is static: [`.github/workflows/dashboard-lint.yml`](https://github.com/tuna-os/hive/blob/v4/.github/workflows/dashboard-lint.yml)
syntax-checks and runs a no-undef pass over the inline JavaScript in
`dashboard/*.html` and `src/pkg/dashboard/static/*.html`. To run the same check
locally:

```bash
(cd .github/scripts && npm ci --ignore-scripts --no-audit --no-fund)
node .github/scripts/check-inline-js.js src/pkg/dashboard/static/index.html
```

## Format and lint expectations

Run `gofmt` on Go files you edit:

```bash
gofmt -w path/to/file.go
```

The v4 CI workflow runs `go vet ./...` after it builds the Hive binary. Reproduce that check locally from the Go module:

```bash
cd src
go vet ./...
```

## If CI says "NOTICE is out of date"

`NOTICE` lists every Go module compiled into the shipped binaries. It is
**generated**, not hand-edited. Any change to `src/go.mod` or `src/go.sum`
(including a Dependabot version bump) makes it stale and fails the
`notice-drift` job ("NOTICE matches the module graph") in
`.github/workflows/go-security-analysis.yml`.

Regenerate and commit it:

```bash
bash src/scripts/generate-notice.sh   # writes NOTICE at the repo root
```

Three things that will otherwise cost you a CI round trip:

- **Commit the output verbatim.** The check is byte-exact. Do not reformat it.
  Do not strip trailing whitespace. Several dependency licences contain
  trailing spaces on their own lines. If you remove them, the output always
  differs from what CI generates.
- **The generator needs the module's Go toolchain.** `src/go.mod` pins a
  specific version. With an older `go`, `go-licenses` cannot
  resolve packages of the standard library and stops before it writes anything. Set
  `GOTOOLCHAIN` to the pinned version if your default `go` is older.
- **A red `notice-drift` is not always yours.** `NOTICE` lives on the
  branch. If someone merges a dependency bump and does not regenerate it, `v4` itself
  is stale. Then *every* open PR gets the failure, also docs-only
  ones. Check that `v4` is clean before you blame your change.

A `FORBIDDEN` result is a different problem: the module graph has a
licence the project cannot ship. This is how CI caught an AGPL-3.0 dependency
in #5016. Remove or replace the dependency. Do not regenerate.

There is no public `just lint` recipe in the current root `Justfile`; use `go vet ./...` as the documented local check that replaces lint. Also run `gofmt`, `go build`, and `go test` on the files you change.

## Running Hive locally

The quickest operator path remains Docker Compose from the root README:

```bash
cp src/hive.yaml.example src/hive.yaml
# src/.env, NOT ./.env — `-f src/docker-compose.yaml` makes `src/` the project
# directory, so that is the `.env` Compose reads. A root `.env` is ignored.
echo "HIVE_GITHUB_TOKEN=ghp_..." > src/.env
# REQUIRED: the dashboard's auth proxy refuses to start without it.
printf 'HIVE_DASHBOARD_TOKEN=%s\n' "$(openssl rand -hex 32)" >> src/.env
docker compose -f src/docker-compose.yaml up -d
```

For source-level debugging, build with `go build ./cmd/hive` from `src/` and run the generated binary with a local `src/hive.yaml`. Keep real tokens in your shell or local ignored `.env` files, never in commits.

## Just recipes

The root [`Justfile`](https://github.com/tuna-os/hive/blob/v4/Justfile) is the discoverable entry point for contributor relay automation. List the public recipes with:

```bash
just --list
```

The current public recipes are for the **contribute** workflow:

- `just contribute-check <backend>` — read-only preflight for an agent backend CLI.
- `just contribute-setup <backend>` — one-time setup for GitHub auth, hub registration, and backend readiness.
- `just contribute-hive [backend] [mode]` — start contribution work for a hive; it uses a container by default, or local mode on request.
- `just contribute-status`, `just contribute-browse`, and `just contribute-stop` — inspect, discover, or stop contributor relay activity.
- `just contribute-k8s [namespace] [outfile] [image_tag]` — print Kubernetes manifests for a headless contributor workload. It writes the manifest you request and does not apply it.
- `just hive-api <endpoint>` and `just hive-api-docs` — look at the API endpoints of the hub for the configured hive.

Deployment and development tasks that `just --list` does not show are not public recipes today. Use the Go, Docker Compose, and Kubernetes commands documented in the README and `src/docs/` for those workflows.

## Before opening a PR

1. Rebase on the latest `origin/v4`.
2. Run the build and tests that match your change.
3. Commit with DCO sign-off: `git commit -s`.
4. Open a PR against `v4` with an emoji-prefixed title, test notes, and `Fixes #...` lines for the issues it closes.
