---
sidebar_position: 6
title: "ci"
---

This is a map, not a historical runbook. Workflow YAML is authoritative when it
disagrees with this page.

## Pipeline

| Workflow | Trigger | Purpose |
|---|---|---|
| `test.yml` | Every PR, pushes to `testing`, manual | The PR gates: shellcheck, yamllint, actionlint, Renovate config, `.bst` lint and `just` parsing |
| `validate.yml` | PRs and merge queue targeting `testing` | `just validate`: the unit tests and the default/NVIDIA BST graphs (the BuildStream graph gate) |
| `codeql.yml` | PRs and pushes on `testing`, weekly | CodeQL over the Python scripts |
| `scorecard.yml` | Pushes to `testing`, branch protection changes, weekly | OpenSSF Scorecard, uploaded to code scanning |
| `vulnerability-scan.yml` | Weekly, manual | Trivy over `ghcr.io/tuna-os/ohio:testing` and `ghcr.io/tuna-os/ohio-nvidia:testing`, uploaded to code scanning |
| `build-ohio.yml` | Daily, manual | The multi-runner build on tuna-os/bst-ci; publishes and signs `ghcr.io/tuna-os/ohio` and `ghcr.io/tuna-os/ohio-nvidia` in lockstep |
| `build-iso.yml` | After each build, PRs, manual, called by promotion | The live ISO and its boot gate |
| `test-plain-install.yml`, `test-luks-install.yml` | PRs, weekly, called by promotion | Install from the ISO with fisherman and boot the installed system |
| `promote-stable.yml`, `rollback-stable.yml` | Manual (promotion also through `auto-promote-stable.yml`) | Move `:stable` by digest after the ISO and install gates |
| `track-bst-sources.yml`, `track-tuna-desktop.yml`, `follow-dakota.yml` | Daily | Pull requests that update `.bst` sources, Tuna Desktop and the Dakota junctions |

The tracking workflows open their pull requests with the tuna-os `BOT_TOKEN`
secret. A pull request opened with the built-in `GITHUB_TOKEN` starts no
`pull_request` workflows, so it would never get the gates above.

Ohio keeps Dakota's `build.yml`, `prow.yml`, `pr-autoupdate.yml`,
`pr-cleanup.yml` and `renovate-automerge.yml` in the tree, disabled in the
repository settings. They need projectbluefin's runners, apps and images. Do
not enable them.

## Stable release

`just release` dispatches `promote-stable.yml` on `testing` as a dry run;
`just release --apply` moves `:stable`. Add `sha=<full-40-character-SHA>` to
promote a given signed build. The promotion verifies the candidate's cosign
signature, runs the live ISO, plain install and LUKS install gates against its
digest, and copies the digest to `:stable` and `:stable-YYYYMMDD` without
rebuilding. `rollback-stable.yml` moves `:stable` back to an earlier signed
digest the same way.

## Automatic stable promotion

In Ohio, `ghcr.io/tuna-os/ohio:stable` follows `testing` on its own; the
owner gave standing approval for this. Machines that track `:stable` (the
owner's daily laptop among them) take every promotion on their next
`bootc upgrade`, so the automation only picks a candidate and leaves all
checking to the unchanged `promote-stable.yml`.

`auto-promote-stable.yml` runs after each `Build Ohio (Multi-Runner)` run on
`testing`, every 4 hours, and by hand (`dry_run` defaults to true there).
`scripts/auto_promote.py` decides:

| Rule | Result |
|---|---|
| A `promote-stable.yml` or `rollback-stable.yml` run has not finished | wait for the next trigger |
| `rollback-stable.yml` moved `:stable` after the last promotion, or its move job started and did not succeed (it copies `:stable` first, so a failed run may have moved it) | pause until a person promotes by hand (`just release --apply`) |
| Candidate: the newest `build-ohio.yml` run on `testing` whose `sign_final` succeeded at least 12 h ago | newer builds keep soaking |
| The candidate's digest is already `:stable`, or it is not ahead of `:stable`'s commit | nothing to do |
| `promote-stable.yml` already failed for the candidate and `testing` has moved past it (or a newer signed build is soaking) | wait for the newer build instead of retrying |
| `promote-stable.yml` already failed twice for the candidate | stop with an error; a person looks |
| Otherwise | dispatch `promote-stable.yml` with `target_sha` and `dry_run=false` |

`promote-stable.yml` then verifies the keyless signature and the key signature
(`files/tuna/signing/tuna-os.pub`) that installed systems require, refuses to move
`:stable` backwards, and runs the full gates on the exact digest: live ISO
build and boot, plain install, LUKS install. Only when all three pass does
skopeo copy the digest to `:stable` and `:stable-YYYYMMDD`, followed by the
stable ISO build (kept as an Actions artifact; nothing goes to R2). A failed gate moves nothing. The gates
are the install workflows as they are on `testing` now, so a candidate built
before a new proof landed can fail that proof; the newer build that carries
the fix becomes the candidate once it has soaked. Its run name
carries the commit, which is how failures are counted.

The soak is 12 hours of wall-clock time after the build was signed, not a
second gate pass: the full gates take about 2.5 hours of ISO builds and VM
installs, so running them twice per build would double the cost without
covering what the soak covers, which is time for a person or the next
nightly to notice a bad `testing` build before it ships. The 4-hourly
schedule only re-runs the decision, so a build is promoted within about
4 hours of its soak ending, however long `build-ohio.yml` took.

To stop automatic promotion, set the repository variable
`OHIO_AUTO_PROMOTE=off`. To go back, run `rollback-stable.yml` as before; a
rollback pauses automatic promotion until the next manual promotion.
`python3 -m unittest scripts.test_auto_promote` covers the decision rules
offline and runs in `just validate`.

## Operating rules

- Read the workflow at the commit that produced a failure.
- A workflow with no jobs/logs usually failed parsing or validation before job
  creation; inspect syntax and permissions.
- Third-party actions are pinned to full SHAs. Managed
  `projectbluefin/actions@v1` references are intentional exceptions.
- Remote cache access and remote execution are separate; diagnose them
  independently.
- Never report CI as green while required runs are pending or failing.
- Use `just validate` for local graph/configuration validation. Full image build
  and publication evidence come from CI.

Task-specific guidance is loaded on demand from `dakota-ci` or
`dakota-release` under `.agents/skills/`.
