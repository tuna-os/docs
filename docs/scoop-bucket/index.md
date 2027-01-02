---
sidebar_position: 1
sidebar_label: "scoop-bucket"
title: "scoop-bucket"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/scoop-bucket
---

Scoop bucket for TunaOS tooling. This repository makes its manifests from the
releases of the upstream repositories. For example,
`scripts/update_manifest.py` makes `bucket/bluefin-cli.json` from the latest
stable `bluefin-cli` release.

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Currently available

- `bluefin-cli` (from [tuna-os/bluefin-cli](https://github.com/tuna-os/bluefin-cli)),
  for Windows amd64 and arm64.

```console
scoop bucket add tuna-os https://github.com/tuna-os/scoop-bucket
scoop install bluefin-cli
```

## Contributing manifests

Add Scoop manifests as JSON files under `bucket/`. Before you open a pull
request, run the dependency-free validator and its unit tests from the
repository root:

```console
python3 scripts/validate_manifests.py --forbid-empty
python3 -m unittest discover -s tests -v
```

See the [contribution guide](https://github.com/tuna-os/scoop-bucket/blob/main/CONTRIBUTING.md) for manifest requirements,
contribution scope, and release-pipeline ownership guidance.
