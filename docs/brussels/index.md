---
sidebar_position: 1
sidebar_label: "Brussels"
title: "Brussels"
hide_title: true

status: alpha
source_repo: https://github.com/tuna-os/brussels
---

> ⚠️ **Alpha** — early development. Not production-ready. APIs and behaviour may change without notice.

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](https://github.com/tuna-os/brussels/blob/main/LICENSE)

**An OCI image with XFCE Wayland, built through BuildStream** — a lightweight
and immutable OS image with the XFCE desktop.

Part of the [TunaOS](https://tunaos.org) ecosystem.

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Features

- **Lightweight** — XFCE desktop optimized for low-resource systems
- **Immutable** — OCI-based, atomic updates via `bootc`
- **Wayland** — modern display protocol
- **BuildStream** — reproducible builds from source

## Quick Start

```bash
# Pull the image
podman pull ghcr.io/tuna-os/brussels:latest

# Switch an existing bootc system
sudo bootc switch ghcr.io/tuna-os/brussels:latest
```

### Earlier name: XFCE Linux

This project was "XFCE Linux", and its image was
`ghcr.io/tuna-os/xfce-linux`. That name is now an alias of the same digest,
so an installed system continues to update. To move to the new name, run
`sudo bootc switch ghcr.io/tuna-os/brussels:<tag>`. See
[`docs/migration-brussels.md`](https://github.com/tuna-os/brussels/blob/main/docs/migration-brussels.md) for the checks
and the schedule.

## brussels-retro: a classic look, on Wayland

Gray bevels. Navy title bars. A chunky taskbar. Below them is a 2026 system:
an immutable image, XFCE, and a Wayland compositor (xfwl4) that draws this
classic look. The variant is one small layer on top of Brussels.

It is an experimental nightly variant, tested only in a virtual machine. See
[`docs/retro.md`](https://github.com/tuna-os/brussels/blob/main/docs/retro.md) for the details.

## Stable release channel

The release workflow publishes the first stable channel only after all checks
pass. The checks cover the nightly image, matching live ISO, plain install, and
LUKS install. After promotion, use the immutable image at:

```bash
podman pull ghcr.io/tuna-os/brussels:stable
sudo bootc switch ghcr.io/tuna-os/brussels:stable
```

Nothing goes to R2. `build-iso.yml` builds and boot-checks the live ISO and
keeps it, with its checksum, as a GitHub Actions artifact. A manual dispatch
on `main` with `sign=true` also signs it. User media moves to ghcr.io the
TunaOS way ([tunaOS ADR 0018](https://github.com/tuna-os/tunaOS/blob/main/docs/adr/0018-image-installer-suite-and-fisherman-retirement.md)).
It is the signed installer image `ghcr.io/tuna-os/brussels-installer`. The
browser builder and Escape Hatch fetch and write it.

## Verifying Signatures

**OCI images:** CI signs each image digest with cosign and no key.

```bash
cosign verify ghcr.io/tuna-os/brussels:latest \
  --certificate-identity https://github.com/tuna-os/brussels/.github/workflows/build-multirunner.yml@refs/heads/main \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

The identity ends in `@refs/heads/main` on purpose. A signature from the same
workflow on another branch does not pass this check.

Images from before this change have no signature, and the command fails for
them. See [`docs/signing.md`](https://github.com/tuna-os/brussels/blob/main/docs/signing.md) for `:stable`, the variants,
and the limits. `bootc` does not enforce this signature.

**Live ISO signatures.** This ISO is a test artifact of CI, not a download.
Brussels publishes no ISO file to download. Only a manual dispatch of `build-iso.yml` on `main`
with `sign=true` signs the ISO. That run keeps two Actions artifacts. The
artifact `xfce-linux-live-<date>-<sha>.iso` holds `xfce-linux-live.iso`. The
artifact `signature-xfce-linux-live-<date>-<sha>.iso` holds
`xfce-linux-live.iso.sig` and `xfce-linux-live.iso.cert`. Put the three files
in one directory, then run:

```bash
cosign verify-blob xfce-linux-live.iso \
  --certificate xfce-linux-live.iso.cert \
  --signature xfce-linux-live.iso.sig \
  --certificate-identity-regexp '^https://github\.com/tuna-os/(brussels|xfce-linux)/\.github/workflows/build-iso\.yml@refs/heads/main$' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

## Docs

- [Brussels on tunaos.org](https://tunaos.org/docs/brussels)
- [Contribution guide](https://github.com/tuna-os/brussels/blob/main/CONTRIBUTING.md)
- [Documentation index](https://github.com/tuna-os/brussels/blob/main/docs/README.md): the XFCE component set, the
  session and screen lock, the `brussels-retro` variant, signatures,
  and the CI and ISO pipeline

## License

Apache 2.0 — see [LICENSE](https://github.com/tuna-os/brussels/blob/main/LICENSE).
