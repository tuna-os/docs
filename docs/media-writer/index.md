---
sidebar_position: 1
sidebar_label: "Escape Hatch"
title: "Escape Hatch"
hide_title: true

status: alpha
source_repo: https://github.com/tuna-os/escape-hatch
---

> ⚠️ **Alpha** — early development. Not production-ready. APIs and behaviour may change without notice.

One repository for every way onto TunaOS: an app per operating system, the
browser ISO builder, and the migration engine.

Until December 2026, the name of the project was TunaOS Media Writer. That
name covered only one of the two modes below, so the project took a new one.
The new name names no distribution. Other distributions can offer the app
under the same name.

The apps have two modes:

- **Move this computer to a new system** — migrate this machine to a bootc
  image, such as TunaOS or Bluefin.
  This also works from older Universal Blue Bluefin systems (the
  `ghcr.io/ublue-os/bluefin*` images).
  [`docs/migrators.md`](https://github.com/tuna-os/escape-hatch/blob/main/docs/migrators.md#from-older-universal-blue-bluefin-systems)
  says which of them CI has proven.
- **Write a USB installer** — fetch the installer image that CI qualified
  (tunaOS ADR 0018). Then write it to a USB stick and read it back.

A link can open either mode on a system: `tunaos-media-writer://build?target=ID`
opens the writer, `tunaos-media-writer://migrate?image=ID` opens "Move this
computer" with that system pre-selected ([`helper/PROTOCOL.md`](https://github.com/tuna-os/escape-hatch/blob/main/helper/PROTOCOL.md)).

## Download

Get the latest release for your system. Every file below always points at
the newest release.

| System | Download |
|---|---|
| Windows (installer) | [TunaOS-Media-Writer-Windows-x64.msi](https://github.com/tuna-os/escape-hatch/releases/latest/download/TunaOS-Media-Writer-Windows-x64.msi) |
| macOS | [TunaOS-Media-Writer-macOS.dmg](https://github.com/tuna-os/escape-hatch/releases/latest/download/TunaOS-Media-Writer-macOS.dmg) |
| Linux (x86_64) | [TunaOS-Media-Writer-Linux-x86_64.flatpak](https://github.com/tuna-os/escape-hatch/releases/latest/download/TunaOS-Media-Writer-Linux-x86_64.flatpak) |
| Linux (aarch64) | [TunaOS-Media-Writer-Linux-aarch64.flatpak](https://github.com/tuna-os/escape-hatch/releases/latest/download/TunaOS-Media-Writer-Linux-aarch64.flatpak) |

On Windows, use the `.msi` file. The release does not
attach `EscapeHatch.msix`: it is the unsigned Microsoft Store package, and
Windows does not install it from a download. `release.yml` keeps it as the
workflow artifact `TunaOS-Media-Writer-Windows-x64-msix` for Partner Center.

### Windows: the first start

The Windows files have no publisher signature yet. Windows shows some
warnings before the app opens. Each step is safe if you got the file from
this page.

1. **The browser warns.** Edge can say that the file "isn't commonly
   downloaded". Click **...** next to the file, then **Keep**. Then click
   **Show more**, then **Keep anyway**.
2. **Open the file.** Open your Downloads folder, then double-click the
   `.msi` file.
3. **Windows protected your PC.** Click **More info**, then click
   **Run anyway**.
4. **Install.** If the installer shows **Next** and **Install**, click
   them. Windows asks: "Do you want to allow this app to make changes to
   your device?" Click **Yes**.
5. **Open the app.** At the end, keep **Launch Escape Hatch** ticked and
   click **Finish**. The app opens. If no app opens, open the **Start**
   menu, type `Escape Hatch`, then press **Enter**.

If Windows says that **Smart App Control** blocked the file, stop. You
cannot continue with this file on that PC. Do not turn off Smart App
Control: you cannot turn it on again without a new install of Windows.
Ask for help in the
[issues](https://github.com/tuna-os/escape-hatch/issues).

The [Windows start guide](https://github.com/tuna-os/escape-hatch/blob/main/windows/docs/getting-started.md) shows each
step in more detail.

If something goes wrong, [get help](https://github.com/tuna-os/escape-hatch/blob/main/docs/support.md).

All releases, with checksums and signatures, are on the
[releases page](https://github.com/tuna-os/escape-hatch/releases). To make install media with no app, use the browser builder at
[iso.tunaos.org](https://iso.tunaos.org).

Watch a Windows migration in action: the
[time-lapse walkthrough](https://tuna-os.github.io/escape-hatch/e2e/latest/)
shows Windows 11 → installer → native Linux, recorded by the E2E run.

| Directory | What | License |
|---|---|---|
| [`windows/`](https://github.com/tuna-os/escape-hatch/blob/main/windows) | wootc: WinUI app and Go engine; migrates into `root.disk` beside Windows | GPL-2.0 + MIT |
| [`macos/`](https://github.com/tuna-os/escape-hatch/blob/main/macos) | Bootsahi: SwiftUI app and Asahi bootstrap; installs beside macOS | GPL-3.0 |
| [`linux/`](https://github.com/tuna-os/escape-hatch/blob/main/linux) | GTK4/libadwaita app (Flatpak); migrates with `bootc-rebase` | Apache-2.0 |
| [`bootc-migrate/`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate) | `bootc-migrate` and `bootc-rebase`: in-place migration of bootc and package-based Linux hosts (Rust) | MIT OR Apache-2.0 |
| [`iso-builder/`](https://github.com/tuna-os/escape-hatch/blob/main/iso-builder) | iso.tunaos.org, the browser ISO builder; the Fyne multi-boot writer (`native/`); the drive filters (`safedrives/`) | Apache-2.0 |
| [`helper/`](https://github.com/tuna-os/escape-hatch/blob/main/helper) | `tunaos-media-helper`: catalog, drives, `medium`, `write`, and a signature check for custom images (JSON Lines, [`PROTOCOL.md`](https://github.com/tuna-os/escape-hatch/blob/main/helper/PROTOCOL.md)) | Apache-2.0 |
| [`catalog/`](https://github.com/tuna-os/escape-hatch/blob/main/catalog) | Shared Migrate catalog and its offer gate | Apache-2.0 |
| [`brand/`](https://github.com/tuna-os/escape-hatch/blob/main/brand) | Product name, app ID, link scheme, icons and links in one file, and the script that applies them | Apache-2.0 |

Two engines stay in their own repositories, pinned by version:
[tacklebox](https://github.com/tuna-os/tacklebox) (`write-medium` and the ISO
engine) and [fisherman](https://github.com/tuna-os/fisherman)
(`windows/fisherman`, a submodule). Other projects, for example the CI of
tunaOS, import them by module path.

## Screenshots

CI takes these on `main`. The [`Screenshots`](https://github.com/tuna-os/escape-hatch/blob/main/.github/workflows/screenshots.yml)
workflow copies the newest ones to the
[`screenshots` branch](https://github.com/tuna-os/escape-hatch/tree/screenshots#readme),
which shows every screen of every app.

| Linux | macOS |
|---|---|
| <img src="https://raw.githubusercontent.com/tuna-os/escape-hatch/refs/heads/screenshots/linux/7-start.png" width="380" alt="Linux app: the start page" /> | <img src="https://raw.githubusercontent.com/tuna-os/escape-hatch/refs/heads/screenshots/macos/01-welcome.png" width="380" alt="macOS app: the start page" /> |
| **Windows** | **Website** |
| <img src="https://raw.githubusercontent.com/tuna-os/escape-hatch/refs/heads/screenshots/windows/startup.png" width="380" alt="Windows app: the start page" /> | <img src="https://raw.githubusercontent.com/tuna-os/escape-hatch/refs/heads/screenshots/website/01-home.png" width="380" alt="iso.tunaos.org: the download page" /> |

## One process on every platform

[`docs/migrators.md`](https://github.com/tuna-os/escape-hatch/blob/main/docs/migrators.md) sets the steps, the three switch
modes and the status of each app.

## Make your own

Fork this repository, edit `brand/brand.json`, and run
`python3 brand/apply.py`. Then read [`brand/README.md`](https://github.com/tuna-os/escape-hatch/blob/main/brand/README.md). It
lists the parts to replace by hand: the icons, the image catalog and the
secrets that sign the apps.

## Your own image

You can also keep this app as it is and use your own image with it. The
image must be public on `ghcr.io` or `quay.io`, and a workflow of your GitHub
repository must sign it, on the `main` branch unless you name another one. The
image comes from its builder, not from TunaOS. The signature shows only who
built it, not that it is safe or that it starts.

- The Linux app makes a USB stick from it that starts the system with the
  TunaOS installer added, to try it and to install it: "Use Your Own Image…" in the menu of the
  first USB step ([`linux/README.md`](https://github.com/tuna-os/escape-hatch/blob/main/linux/README.md#your-own-image)).
- The helper builds an ISO from it on the command line
  ([`helper/README.md`](https://github.com/tuna-os/escape-hatch/blob/main/helper/README.md)).
- The Windows engine moves a PC to it
  ([`windows/docs/custom-images.md`](https://github.com/tuna-os/escape-hatch/blob/main/windows/docs/custom-images.md)).

iso.tunaos.org does not build images from arbitrary owners. Its relay serves
only a fixed list of organizations, and it stays that way: a relay for every
owner would be open to all. Use one of the three ways above instead.

## What a move keeps

[`docs/data-contract.md`](https://github.com/tuna-os/escape-hatch/blob/main/docs/data-contract.md) says, for each starting system, what
is carried, what is not, and what is unproven.

## Status

- The [support matrix for newcomers](https://github.com/tuna-os/escape-hatch/blob/main/docs/support-matrix.md) says which paths
  passed on real computers. No path has passed.
- All three apps have both modes. CI builds and tests the macOS app, the
  Windows setups, the MSI and the Linux Flatpak on their own runners.
- `release.yml` ships the macOS DMG from `macos/`, the Windows MSI and the
  Microsoft Store MSIX from `windows/`, and the Linux Flatpak from `linux/`.
  [`RELEASING.md`](https://github.com/tuna-os/escape-hatch/blob/main/RELEASING.md) gives the steps.
- "Move this computer" from Windows and macOS still installs with
  `bootc install`. A change to the installer image as the payload must wait
  until tunaOS publishes one (`windows/docs/status.md`, `macos/ROADMAP.md`).
- The [five-person newcomer test](https://github.com/tuna-os/escape-hatch/blob/main/docs/newcomer-test.md) on real computers is
  not run.

History: `windows/` is tuna-os/wootc, `macos/` is tuna-os/bootsahi,
`iso-builder/` is tuna-os/iso-builder and `bootc-migrate/` is
tuna-os/bootc-migrate. Each came in with `git subtree`, so `git log` of each
import's second parent shows the original commits. See
[`LICENSE.md`](https://github.com/tuna-os/escape-hatch/blob/main/LICENSE.md) before moving code between directories.
