---
sidebar_position: 1
sidebar_label: "homebrew-tap"
title: "homebrew-tap"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/homebrew-tap
---

Homebrew tap for TunaOS tooling. Upstream repos' release pipelines (e.g.
GoReleaser) publish the formulas and casks here.

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Currently available

| Formula/cask | Install |
|---------|---------|
| [bluefin-cli](https://github.com/tuna-os/bluefin-cli) | `brew install bluefin-cli` |
| [corral-vm](https://github.com/tuna-os/corral) | `brew install corral-vm` |
| [tavern](https://github.com/tuna-os/Tavern) (cask, macOS + Linux) | `brew install --cask tavern` |

```sh
brew tap tuna-os/tap
brew install bluefin-cli
brew install corral-vm
brew install --cask tavern
```

## Contributing

See [the contribution guide](https://github.com/tuna-os/homebrew-tap/blob/main/CONTRIBUTING.md) for the repository layout,
local prerequisites, and the checks needed before a formula, cask, or
documentation change.

## Pending

See [ROADMAP.md](https://github.com/tuna-os/homebrew-tap/blob/main/ROADMAP.md) for the measured state.

- `tavern`'s cask is pinned to v0.1.65, because later releases were reported
  to crash at launch on Linux
  ([#100](https://github.com/tuna-os/homebrew-tap/issues/100)). Tavern's
  pipeline (`update-homebrew-tap.yml`) changes only the version and the
  checksums. This repository opens a pull request for each
  `tavern-cask-<version>` branch. Tavern's pipeline does not push that branch
  yet. Merge a version change only when `Test casks` is green.
  This is not a macOS installation or release-parity claim.
  This repository maintains the cask lifecycle structure.
