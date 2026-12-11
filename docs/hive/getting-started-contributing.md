---
sidebar_position: 13
title: "getting started contributing"
---

This is the end-to-end path for making your first code or documentation
contribution to Hive. It ties together the reference docs and answers the
Hive-specific questions those docs don't. If you want only the mechanics
(branches, DCO, PR format), see [`CONTRIBUTING.md`](https://github.com/tuna-os/hive/blob/v4/CONTRIBUTING.md); for
build/test commands, see [`docs/development.md`](https://github.com/tuna-os/hive/blob/v4/docs/development.md).

## 1. Find something to work on

- Browse the [issue tracker](https://github.com/hivecommons/hive/issues). Issues
  labeled `documentation` and `help wanted` are good entry points; many
  `[guide]` doc-gap issues are small and self-contained.
- Docs-only fixes (a wrong path, a dead link, a missing README) are the
  fastest first PR. They also teach you the review flow.
- Comment on the issue before you start any complex work. This prevents
  duplicate work.

## 2. Set up a local environment

For most changes you do **not** need a cluster.

- **Go code:** you need Go (see [`docs/development.md`](https://github.com/tuna-os/hive/blob/v4/docs/development.md) for the
  version and `make`/`just` targets). `cd src && go build ./...` compiles the
  binary; that's enough to iterate on most code.
- **Docs:** no toolchain needed — edit Markdown and preview locally.
- **Run the whole system:** the fastest full run is Docker Compose from the
  repo's [Quick Start](https://github.com/tuna-os/hive/blob/v4/README.md#quick-start-docker-compose) (`docker compose -f src/docker-compose.yaml up -d`). You only need Kubernetes for deployment-specific work.

## 3. Test a change without a cluster

- **Go:** `cd src && go test ./...` runs the unit suite. Most tests are
  hermetic. A few need tools such as `kubectl`; without them, the tests skip. See the
  Test section of [`docs/development.md`](https://github.com/tuna-os/hive/blob/v4/docs/development.md).
- **Shell scripts:** `*.test.sh` / `*.test.js` files under
  [`bin/`](https://github.com/tuna-os/hive/blob/v4/bin/README.md) are runnable directly with `bash`/`node`.
- **The proxy:** `cd src/proxy && npm test`.
- Don't run local build/lint as a merge gate — CI is the gate (see step 6).

## 4. Key concepts before touching agent policy

If your change touches how agents behave, understand these first:

- **The deterministic pipeline vs. agents.** Shell scripts in
  [`bin/`](https://github.com/tuna-os/hive/blob/v4/bin/README.md) filter, classify, and gate work *before* any LLM
  runs. Agents only make judgment calls. Keep deterministic logic in the
  pipeline.
- **ACMM levels.** The [policy matrix for ACMM](https://github.com/tuna-os/hive/blob/v4/src/docs/acmm-policy-matrix.md)
  sets what each agent may do at each maturity level (advisory → auto-merge).
- **Agent configuration.** [`agent-configuration.md`](https://github.com/tuna-os/hive/blob/v4/src/docs/agent-configuration.md)
  is the field-by-field reference; prompt/policy templates live under the
  policies directory.
- **The architecture.** [`src/docs/architecture.md`](https://github.com/tuna-os/hive/blob/v4/src/docs/architecture.md)
  is the system overview. Read it before you change the governor loop or guardrails.

## 5. How the Hive dev bot interacts with your PR

Hive maintains its own repository with a hive — so a bot may interact with your
contribution:

- The hive's agents may **comment on or triage** issues and open their own PRs.
- You can see automated review comments, or a bot PR that mentions your
  issue. This means the hive works on its own backlog. Coordinate in the issue thread;
  a human maintainer still owns merge decisions on community PRs.
- The bot does not use raw `@`-mentions, so it does not alert everyone on
  each update. You do not need to do anything.

## 6. Review and CI: what to expect

- Open your PR against the **`v4`** branch (the active development branch).
- CI runs build, tests, a coverage check, and container image builds. Some
  checks (Playwright, `tide`) do not block a merge. The **required** checks are the
  build/test/coverage/docker ones.
- Coverage occasionally flakes; a maintainer will re-run it. A red `PR Verifier`
  status is a known repo-wide quirk, not your change.
- A maintainer reviews your PR and merges it when CI passes. Timelines vary; ping the
  issue or PR thread if it's been quiet for a few days.

## Contributing to the tuna-os fork

This repository is the `tuna-os` fork of `hivecommons/hive`. Read
[`FORK.md`](https://github.com/tuna-os/hive/blob/v4/FORK.md) before you open an issue or PR here.

- **Send upstream** a bug in Hive itself or a change any fork would want. Report
  security issues in Hive code upstream too. Pilot new features on
  `tuna/v6` first. [`FORK.md`](https://github.com/tuna-os/hive/blob/v4/FORK.md#where-to-send-things) lists each case.
- **Send here** what is specific to how Tuna OS runs its fleet, such as the
  registry or the fork's sync.
- **Sync policy** is in [`FORK.md`](https://github.com/tuna-os/hive/blob/v4/FORK.md#staying-current-with-upstream).
- **Not sure?** Open an issue here and ask before you start work.

## Next steps

- [`CONTRIBUTING.md`](https://github.com/tuna-os/hive/blob/v4/CONTRIBUTING.md) — branches, DCO sign-off, PR format.
- [`docs/development.md`](https://github.com/tuna-os/hive/blob/v4/docs/development.md) — build, test, lint, and `just` recipes.
- [`src/docs/README.md`](https://github.com/tuna-os/hive/blob/v4/src/docs/README.md) — the full documentation index.
- [ClankeR contributor relay](https://github.com/tuna-os/hive/blob/v4/src/docs/contributor-relay.md) — give
  compute to a live hive from your own machine.
