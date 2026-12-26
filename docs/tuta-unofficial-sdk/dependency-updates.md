---
sidebar_position: 4
title: "Dependency updates"
---

Decision record for issue #84 (Renovate PRs #25 and #56).

## Why #25 had no checks

Renovate opened #25 on 2026-11-13. `renovate-lockfile.yml` did not exist yet
(it came in #33, cc3aca4). After that, the lockfile-sync commits were pushed
with `GITHUB_TOKEN`, and pushes made with `GITHUB_TOKEN` do not start
`pull_request` workflows. The CI and actions-security runs that the job started
through `workflow_dispatch` never showed up in the PR's status rollup.

# 112 fixed this: the `report` job now copies those results onto the head
commit as commit statuses, and the `Cargo.lock` path now triggers the workflow.

## #25: mail-parser 1.x

Not adopted now. The importer code in
`crates/tuta-unofficial-sdk/src/import/mime.rs` and
`crates/tuta-unofficial-sdk/src/import.rs` (and `tests/live.rs`) is a port of the
Tuta SDK's importer and is written against mail-parser 0.10.
`crates/tuta-unofficial-sdk/src/mime.rs` is the RFC 5322 `.eml` builder and uses
mail-parser only in its tests. A major bump needs a changelog review against
those files first. Disposition: close #25 as not planned (to be done on GitHub;
this record does not close it). Cargo majors stay behind the Dependency
Dashboard approval hold in `renovate.json`; re-request the bump from the
Dashboard when someone takes on that review.

## #56: zizmor-action v0.9.2

Disposition: close #56 as superseded (to be done on GitHub). A Renovate
bump of a workflow action also has to regenerate
`.github/workflows/actions.lock` with `gh actions-lock`, which Renovate cannot
do. Bump actions by hand: change the `uses:` line, run `gh actions-lock`, and
commit both files. Never hand-edit `actions.lock`.

The zizmor-action v0.8.1 -> v0.9.2 bump landed on main in #122 (commit
f45b829) with `actions.lock` regenerated, so #56 is superseded and is to be
closed on GitHub.

## Advisory bumps

`vulnerabilityAlerts` in `renovate.json` skips the schedule and the Dashboard
hold. `cargo-deny` in `ci.yml` and `advisories.yml` is the gate.
