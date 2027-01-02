---
sidebar_position: 27
title: "Desktop parity audit and gate specification"
---

This document defines the desktop parity contract and verification gate for
[tuna-os/tunaos-packages#822](https://github.com/tuna-os/tunaos-packages/issues/822)
and [tuna-os/tunaos-packages#133](https://github.com/tuna-os/tunaos-packages/issues/133).

## Background

An audit of 37 published editions found undersized images with missing packages:

- **`marlin` non-GNOME editions (`marlin:kde`, `marlin:cosmic`, `marlin:niri`, `marlin:xfce`)**:
  `marlin:kde` shipped 338 packages against 480 in `marlin:base`, zero KDE packages, and no session file.
- **`flounder:cosmic` and `flounder:niri`**: Both editions were smaller than `flounder:base`.
- **`sailfin`, `flounder`, and `grouper`**: Package lists used RPM names that failed softly under `apt` and `zypper`.

Image size alone cannot separate missing packages from a leaner Wayland architecture
such as `xfwl4` and `greetd` on Enterprise Linux.

## Parity gate rules

Per the maintainer decision on `#822`, every published desktop edition must pass
three falsifiable checks against its variant base:

1. **Package count floor**: The edition has at least as many installed packages as its base image. Both package lists must be non-empty.
2. **Session file presence**: The edition ships a valid `.desktop` session file in `/usr/share/wayland-sessions/` or `/usr/share/xsessions/`.
3. **Core package set**: The edition installs every core component slot for its desktop and package manager.

The contract lives in `manifests/desktop-parity.yaml`.
The checker lives in `scripts/check-desktop-parity.py`.

## Enforcement schedule

The workflow `.github/workflows/desktop-parity.yml` runs daily and by manual dispatch.
The gate is now **blocking** (`enforcement: blocking` in `manifests/desktop-parity.yaml`),
so the daily scheduled run (which uses `--mode contract`) goes red when any measured edition fails.
Unmeasured editions are reported but do not block; a live audit with zero measured editions still exits 2.
To revert, set `enforcement: report-only`.

The 2026-12-20 audit was the clean baseline: 0 failed, 55 passed, 21 unmeasured.
`marlin:kde`, the defect that motivated #822, passes in that audit, and this gate is its regression oracle.

## Desktop contracts

`manifests/desktop-parity.yaml` defines core component slots and session globs for
`gnome`, `kde`, `cosmic`, `niri`, `xfce`, `pantheon`, and `tuna`.
Package names map per package manager (`dnf`, `zypper`, `apt`, `pacman`, `portage`, `apk`).

For standalone GNOME package-list checks, [`docs/gnome-desktop-contract.md`](https://github.com/tuna-os/tunaos-packages/blob/main/docs/gnome-desktop-contract.md)
and [`scripts/verify-gnome-desktop-experience.py`](https://github.com/tuna-os/tunaos-packages/blob/main/scripts/verify-gnome-desktop-experience.py)
remain active.

## Run locally

Validate contract structure offline:

```bash
python3 scripts/check-desktop-parity.py --check-structure
```

Audit published editions from GHCR `.packages` artifacts and `tunaOS` provenance:

```bash
python3 scripts/check-desktop-parity.py --live --mode report-only
```

Check one local root directory and base package list:

```bash
python3 scripts/check-desktop-parity.py \
  --variant marlin --desktop kde \
  --image-root /path/to/rootfs \
  --base-packages-file base-packages.txt \
  --mode blocking
```
