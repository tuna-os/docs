---
sidebar_position: 3
title: "Roadmap"
---

This repository is the supported Homebrew distribution channel for TunaOS
tools. Its success is measured by whether a supported upstream release becomes
installable and stays installable, not by the number of formula files added.

## Release-currency contract (2026-12-13)

- **Channel and sync owner:** `@hanthor` owns this tap and every formula and
  cask sync.
- **Freshness objective (SLO):** Update each supported formula or cask — or
  record a visible exception (an open PR or tracking issue) — within **48 hours
  or less (best effort)** of an eligible upstream GitHub Release.
- **Publisher model:** Each upstream repository's release workflow opens (or
  pushes, pending PR-only branch rules) the tap bump: GoReleaser for
  `bluefin-cli`, `release-brew.yml` for `corral-vm`, and
  `update-homebrew-tap.yml` for `tavern` (it moves from direct pushes to a
  `tavern-cask-<version>` branch, for which this tap opens the PR, once the
  Tavern follow-up lands). Renovate is disabled for
  GoReleaser-generated `Formula/bluefin-cli.rb` (`renovate.json`).
- **Pre-merge and install smoke-test contract:** `scripts/validate-tap.sh`
  enforces per-file Ruby syntax, `https://github.com/tuna-os/` download URLs,
  and pinned SHA-256 digests. In `.github/workflows/ci.yml`, `Test formulas`
  and `Test casks` run `brew audit` for `corral-vm` and `tavern`, Linux
  `brew install` / `brew test` for `corral-vm` and `bluefin-cli`, and Linux
  Xvfb launch for `tavern`. `brew fetch --os=all --arch=all` checks every
  platform's download and digest, macOS included. macOS install checks remain
  not automated in CI, so release updates must still verify macOS
  behaviour directly.
- **Stale-package and smoke-test escalation:** When an eligible upstream
  release exceeds the 48-hour best-effort target without a merged bump or open
  PR, or when an automated install/launch smoke test fails (such as `tavern`
  v0.1.66+ in [#100](https://github.com/tuna-os/homebrew-tap/issues/100)), open
  or update one tracking issue in `tuna-os/homebrew-tap` assigned to `@hanthor`
  naming the upstream version, the lag or failing check, and the remediation
  path (upstream publisher fix, manual bump PR, or revert to the last
  known-good version).

### Supported catalog

| Package | Tap has | Upstream latest | Authoritative source & publisher | Owner | Validation & current gaps |
| --- | --- | --- | --- | --- | --- |
| `bluefin-cli` | `Formula/bluefin-cli.rb` at v0.15.22 (admitted) | not rechecked | GitHub Releases; automated by GoReleaser `brews` in `tuna-os/bluefin-cli` (Renovate disabled) | `@hanthor` | `validate-tap.sh`, `brew fetch` for all platforms, Linux `brew install` + `brew test` (`ci.yml`); no macOS install check; direct pushes bypass pre-merge CI ([#92](https://github.com/tuna-os/homebrew-tap/issues/92)) |
| `corral-vm` | Version in the `url` of [`Formula/corral-vm.rb`](https://github.com/tuna-os/homebrew-tap/blob/main/Formula/corral-vm.rb) | not rechecked | GitHub Releases / tags; `release-brew.yml` in `tuna-os/corral` (PR rights pending) | `@hanthor` | `validate-tap.sh`, `brew audit`, Linux `brew install` + `brew test` (`ci.yml`); no macOS check |
| `tavern` | `Casks/tavern.rb` at v0.1.65 (pinned) | v0.1.70 or later (bumped here 2026-12-14 in d86a1b9; not rechecked) | GitHub Releases; automated by `update-homebrew-tap.yml` in `tuna-os/Tavern` (version + checksums; pushes directly until it switches to a `tavern-cask-<version>` branch plus PR) | `@hanthor` | `validate-tap.sh`, `brew audit`, Linux Xvfb launch (`ci.yml`); v0.1.66 and later reported to segfault ([#100](https://github.com/tuna-os/homebrew-tap/issues/100), [#108](https://github.com/tuna-os/homebrew-tap/issues/108)), reverted to v0.1.65 in 4356e4a ([#132](https://github.com/tuna-os/homebrew-tap/pull/132)); no macOS check |

## Historical baseline (measured 2026-09-24)

| Package | Tap has | Upstream has | Publisher | Blocker |
| --- | --- | --- | --- | --- |
| `corral-vm` | Formula at v0.6.0, built from the source tag | Tag v0.6.0 (no GitHub Release); latest Release v0.5.0; v0.7.0 in preparation ([corral#339](https://github.com/tuna-os/corral/issues/339)) | Manual. Both bumps in this repository's history were hand commits; corral's GoReleaser configuration has no Homebrew publisher | Every corral release needs a hand PR here until a publisher is added |
| `tavern` | Cask at v0.1.9 (released 2026-06-15) | v0.1.64 (2026-09-15), ten releases and 92 days newer, with the macOS zip, Linux AppImage and `SHA256SUMS` the cask needs | Automated in Tavern: `update-homebrew-tap.yml`, dispatched by `release.yml` on every release | `TAP_GITHUB_TOKEN` is unset in Tavern; all eight runs since 2026-06-02 failed at "Require the org tap credential" ([Tavern#191](https://github.com/tuna-os/Tavern/issues/191)) |
| `bluefin-cli` | No formula | v0.11.3 (2026-09-16), 17 assets; binaries since v0.10.6 | Automated in bluefin-cli: GoReleaser `brews` block targeting `Formula/` here | `HOMEBREW_TAP_TOKEN` is empty in bluefin-cli's release workflow, so `skip_upload` resolves to `true` and every release skips the formula without failing ([bluefin-cli#295](https://github.com/tuna-os/bluefin-cli/issues/295)) |

Two of the three packages already have a publisher in their own repository.
Both are blocked by the same missing credential: a token with `contents:write`
on this repository, stored as `TAP_GITHUB_TOKEN` in Tavern and
`HOMEBREW_TAP_TOKEN` in bluefin-cli. Neither producer can see the other's
failure, and this repository has had no record that its 48-hour objective
(above) had been missed by 92 days on Tavern and never met on bluefin-cli.
[#49](https://github.com/tuna-os/homebrew-tap/issues/49) records
the measurement.

### Tavern reconciliation — 2026-11-02

The cask now targets the existing stable v0.1.65 release. Downloaded Linux
and macOS assets match its published `SHA256SUMS`; the AppImage desktop/icon
IDs and macOS bundle ID are `org.tunaos.tavern`. Linux preflight preserves
the symlink/data/library fixes and refuses unexpected launcher layouts.
Both launchers use the declared Homebrew Python/GTK dependencies.

This manual repair does not provision `TAP_GITHUB_TOKEN` (Tavern#299),
publish a release, establish macOS installation, or close Tavern#104's
cross-channel install/parity gate. Those acceptance steps remain required.

The tap enforces per-file Ruby syntax, organization-owned download URLs and
pinned SHA-256 digests via `scripts/validate-tap.sh` in pre-merge CI.
Since [#81](https://github.com/tuna-os/homebrew-tap/pull/81), CI also runs
the validator's regression suite and Linux install checks for `corral-vm` and
`tavern` (closing [#7](https://github.com/tuna-os/homebrew-tap/issues/7),
[#48](https://github.com/tuna-os/homebrew-tap/issues/48) and
[#68](https://github.com/tuna-os/homebrew-tap/issues/68)); `bluefin-cli` is
installed on Linux, and every platform's download is digest-checked; macOS has
no install check yet. The release-currency contract was established
under [#12](https://github.com/tuna-os/homebrew-tap/issues/12).

## Near term: define the supported channel

- [x] Pre-merge validation of every formula and cask: syntax, URL ownership,
  pinned digest (`scripts/validate-tap.sh`, #26, #31).
- [x] Tavern's authoritative version: its GitHub Releases are the source of
  truth and its releases are automated
  ([#74](https://github.com/tuna-os/homebrew-tap/issues/74#issuecomment-7437906311)).
- [x] `bluefin-cli` admission and publisher: admitted once its release
  workflow began publishing `Formula/bluefin-cli.rb` (v0.11.17 onward: f251030,
  4fa98da, c9c234f; `HOMEBREW_TAP_TOKEN` set in
  [bluefin-cli#295](https://github.com/tuna-os/bluefin-cli/issues/295)).
  CI installs the formula and runs its test block.
- [x] Tavern can write to this repository: `github-actions[bot]` pushed the
  v0.1.66 cask bump (3760176, 2026-12-01), version and checksums only, with
  no pull request and no workflow here that touches the cask
  ([Tavern#299](https://github.com/tuna-os/Tavern/issues/299) tracked the
  credential).
- [x] Ownership and release-currency objective: `@hanthor` owns this tap and
  every formula/cask sync; each upstream's release workflow opens the tap bump;
  target is 48 hours or less (best effort) from an eligible upstream release to
  a tap update or visible exception.
- [ ] Confirm the cask and install/parity evidence for a working automated
  Tavern release past v0.1.65 (later releases were reported to segfault on
  Linux under Xvfb; tracked in
  [#100](https://github.com/tuna-os/homebrew-tap/issues/100) and
  [#108](https://github.com/tuna-os/homebrew-tap/issues/108); the cask went
  back to v0.1.65 in 4356e4a,
  [#132](https://github.com/tuna-os/homebrew-tap/pull/132)).
- [ ] Gate Tavern's bumps before they reach `main`. This tap opens a PR for
  any `tavern-cask-<version>` branch; Tavern's `update-homebrew-tap.yml` still
  has to push that branch instead of `main`
  ([#100](https://github.com/tuna-os/homebrew-tap/issues/100)).
- [ ] Let corral-vm's publisher open its own pull request. corral publishes
  through its `release-brew.yml` (see AGENTS.md), not GoReleaser. For v0.7.0
  it pushed the bump branch, but its `COMMITTER_TOKEN` got HTTP 403 when it
  tried to open the pull request, so a person opened
  [#80](https://github.com/tuna-os/homebrew-tap/pull/80). The next release
  arrived as a Renovate pull request
  ([#91](https://github.com/tuna-os/homebrew-tap/pull/91)), and v0.9.0 landed
  as a bump in b9eef12
  ([#124](https://github.com/tuna-os/homebrew-tap/pull/124)).

Exit condition: every entry in the catalog has an authoritative upstream
release source, a named owner (`@hanthor`), a working PR-gated publisher, and
no entry is behind its upstream release without a visible exception.

## Mid term: make currency observable

- [x] Add pre-merge producer-consumer validation that checks URLs, checksums,
  and Linux installs for `corral-vm` and `tavern`
  ([#81](https://github.com/tuna-os/homebrew-tap/pull/81), closing #7).
- [ ] Run a scheduled currency check that compares each tap entry with its
  authoritative upstream release and opens or updates one actionable alert
  assigned to `@hanthor` when lag exceeds 48 hours without an open PR or
  exception.
- [ ] Exercise periodic install smoke tests on the operating systems advertised
  by each entry (`ci.yml` already installs `bluefin-cli` on Linux; macOS and a
  schedule remain open); syntax-only validation is not an install signal.
- [ ] Record the release-to-tap delay and smoke-test result in pull requests.

Exit condition: the supported catalog passes scheduled install checks and no
entry exceeds the 48-hour best-effort freshness objective without a visible
exception.

## Longer term: grow through explicit admission

New packages should be admitted only when they have:

1. a stable, versioned upstream release with supported Homebrew assets or a
   reproducible source build;
2. an upstream owner (`@hanthor` for tap sync) and automated update path;
3. an install test on every advertised platform; and
4. a rollback or disable path for broken releases.

Review the catalog quarterly. Remove unsupported entries deliberately instead
of allowing them to become silent, stale installation paths.

## Health measures

| Measure | Target |
| --- | --- |
| Eligible release to tap update or exception | 48 hours or less, best effort (versions as of the `Formula/` and `Casks/` files in this commit, upstream not rechecked: `bluefin-cli` at v0.15.22; `tavern` pinned to v0.1.65 since 2026-12-19, visible exception #100; `corral-vm` at the tag in the `url` of `Formula/corral-vm.rb`) |
| Supported entries with a named owner | 100% (`@hanthor` owns all 3 entries) |
| Scheduled install checks passing | 100% (pre-merge Linux checks exist for `corral-vm`, `bluefin-cli` and `tavern`; scheduled checks and macOS checks remain open) |
| Advertised pending entries without an owner/tracker | 0 |
