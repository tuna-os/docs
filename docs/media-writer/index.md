---
sidebar_position: 1
sidebar_label: "media-writer"
title: "media-writer"
hide_title: true

status: unknown
---

One repository for every way onto TunaOS: an app per operating system, the
browser ISO builder, and the migration engine.

Until December 2026, the name of the project was Escape Hatch. That
name covered only one of the two modes below, so the project took a new one.
The new name names no distribution. Other distributions can offer the app
under the same name.

The apps have two modes:

- **Move this computer to TunaOS** — migrate this machine to a TunaOS bootc
  image.
- **Write a USB installer** — fetch the installer image that CI qualified
  (tunaOS ADR 0018). Then write it to a USB stick and read it back.

| Directory | What | License |
|---|---|---|
| [`windows/`](https://github.com/tuna-os/media-writer/blob/main/windows) | wootc: WinUI app and Go engine; migrates into `root.disk` beside Windows | GPL-2.0 + MIT |
| [`macos/`](https://github.com/tuna-os/media-writer/blob/main/macos) | Bootsahi: SwiftUI app and Asahi bootstrap; installs beside macOS | GPL-3.0 |
| [`linux/`](https://github.com/tuna-os/media-writer/blob/main/linux) | GTK4/libadwaita app (Flatpak); migrates with `bootc-rebase` | Apache-2.0 |
| [`bootc-migrate/`](https://github.com/tuna-os/media-writer/blob/main/bootc-migrate) | `bootc-migrate` and `bootc-rebase`: in-place migration of bootc and package-based Linux hosts (Rust) | MIT OR Apache-2.0 |
| [`iso-builder/`](https://github.com/tuna-os/media-writer/blob/main/iso-builder) | iso.tunaos.org, the browser ISO builder; the Fyne multi-boot writer (`native/`); the drive filters (`safedrives/`) | Apache-2.0 |
| [`helper/`](https://github.com/tuna-os/media-writer/blob/main/helper) | `tunaos-media-helper`: catalog, drives, `medium`, `write` (JSON Lines, [`PROTOCOL.md`](https://github.com/tuna-os/media-writer/blob/main/helper/PROTOCOL.md)) | Apache-2.0 |
| [`catalog/`](https://github.com/tuna-os/media-writer/blob/main/catalog) | Shared Migrate catalog and its offer gate | Apache-2.0 |
| [`brand/`](https://github.com/tuna-os/media-writer/blob/main/brand) | Product name, app ID, link scheme, icons and links in one file, and the script that applies them | Apache-2.0 |

Two engines stay in their own repositories, pinned by version:
[tacklebox](https://github.com/tuna-os/tacklebox) (`write-medium` and the ISO
engine) and [fisherman](https://github.com/tuna-os/fisherman)
(`windows/fisherman`, a submodule). Other projects, for example the CI of
tunaOS, import them by module path.

## Screenshots

CI takes these on `main`. The [`Screenshots`](https://github.com/tuna-os/media-writer/blob/main/.github/workflows/screenshots.yml)
workflow copies the newest ones to the
[`screenshots` branch](https://github.com/tuna-os/media-writer/tree/screenshots#readme),
which shows every screen of every app.

| Linux | macOS |
|---|---|
| <img src="https://raw.githubusercontent.com/tuna-os/media-writer/refs/heads/screenshots/linux/7-start.png" width="380" alt="Linux app: the start page" /> | <img src="https://raw.githubusercontent.com/tuna-os/media-writer/refs/heads/screenshots/macos/01-welcome.png" width="380" alt="macOS app: the welcome page" /> |
| **Windows** | **Website** |
| <img src="https://raw.githubusercontent.com/tuna-os/media-writer/refs/heads/screenshots/windows/startup.png" width="380" alt="Windows app: the start page" /> | <img src="https://raw.githubusercontent.com/tuna-os/media-writer/refs/heads/screenshots/website/01-home.png" width="380" alt="iso.tunaos.org: the download page" /> |

## One process on every platform

[`docs/migrators.md`](https://github.com/tuna-os/media-writer/blob/main/docs/migrators.md) sets the steps, the three switch
modes and the status of each app.

## Make your own

Fork this repository, edit `brand/brand.json`, and run
`python3 brand/apply.py`. Then read [`brand/README.md`](https://github.com/tuna-os/media-writer/blob/main/brand/README.md). It
lists the parts to replace by hand: the icons, the image catalog and the
secrets that sign the apps.

## Status

- All three apps have both modes. CI builds and tests the macOS app, the
  Windows setups and the Windows MSI on their own runners.
- `release.yml` ships the macOS app from `macos/` and the Windows MSI from
  `windows/`.
- "Move this computer" from Windows and macOS still installs with
  `bootc install`. A change to the installer image as the payload must wait
  until tunaOS publishes one (`windows/docs/status.md`, `macos/ROADMAP.md`).

History: `windows/` is tuna-os/wootc, `macos/` is tuna-os/bootsahi,
`iso-builder/` is tuna-os/iso-builder and `bootc-migrate/` is
tuna-os/bootc-migrate. Each came in with `git subtree`, so `git log` of each
import's second parent shows the original commits. See
[`LICENSE.md`](https://github.com/tuna-os/media-writer/blob/main/LICENSE.md) before moving code between directories.
