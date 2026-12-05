---
sidebar_position: 2
---

# Choosing Your TunaOS Variant

TunaOS publishes variants on several Linux bases. All of them are built on container-native **bootc** technology. You get atomic image updates, Flathub apps out of the box, and integrated Homebrew tooling.

We test one claim: once you use the desktop, the base should matter little. The desktop, the installer, the update model, the first boot and the accessibility aim to be the same on each base. So choose a base for what still differs: the support lifetime, how new the packages are, your hardware, and the CPU architecture. Then choose a desktop. The [test status](validation.mdx) shows how far the claim holds today.

This guide helps you pick the variant for your hardware, your stability needs and your desktop.

---

## Quick Decision Paths

If you are not sure where to start, follow these recommended paths:

- **Workstation / Daily Driver (Maximum Stability):** Choose **[Albacore](/variants#albacore)** (AlmaLinux 10). It provides a 10-year enterprise support lifecycle, rock-solid stability, and optional `-nvidia` or `-hwe` (Hardware Enablement) kernel editions.
- **Developer / Fresh Packages on Enterprise Base:** Choose **[Yellowfin](/variants#yellowfin)** (AlmaLinux Kitten 10). It tracks newer packages and kernels ahead of stable Enterprise Linux and keeps enterprise compatibility.
- **Upstream RHEL Preview:** Choose **[Skipjack](/variants#skipjack)** (CentOS Stream 10). It tracks the upstream CentOS Stream so you can test and preview future releases of Enterprise Linux.
- **Newest Fedora:** Choose **[Bonito](/variants#bonito)** (Fedora 44). For users who want the latest mainline kernel, Mesa drivers, and desktop toolchains on an immutable base.
- **elementary OS Desktop:** Choose **[Marlin](/variants#marlin)** with Pantheon (`marlin:pantheon`). Gurnard, the Ubuntu 24.04 Pantheon variant, retired on 2026-12-04.
- **Arch Linux:** Choose **[Marlin](/variants#marlin)** (Arch Linux). Newest packages on a composefs-native bootc base with continuous updates.
- **Apple Silicon Macs:** TunaOS is not available yet. See [Apple Silicon Macs](apple-silicon.md).

> **Not sure?** The download we recommend is **[Dakota](https://projectbluefin.dev/dakota-live-latest.iso)**, the flagship on the homepage. If you want one of the bootc images on this page, use **[Bonito](/variants#bonito)** (Fedora 44) with the Tuna desktop. It is the most tested path. Yellowfin tracks newer packages, but no installer test has run on a Yellowfin cell yet.

---

## Variant Comparison Matrix

The table below summarizes the key attributes for each TunaOS variant:

| Variant | Base Distribution | Stability / Cadence | Target Audience & Best For | Architectures | Installer test (2026-11-29) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **[Albacore](/variants#albacore)** | AlmaLinux 10 | Enterprise (10-yr lifecycle) | Flagship daily driver, enterprise workstations | `amd64`, `amd64-v2`, `arm64` | GNOME, KDE and Tuna pass |
| **[Yellowfin](/variants#yellowfin)** | AlmaLinux Kitten 10 | Fresh + Enterprise | Developers, lead developer's daily driver | `amd64`, `amd64-v2`, `arm64` | Not run |
| **[Skipjack](/variants#skipjack)** | CentOS Stream 10 | Rolling preview | Upstream RHEL testing and contribution | `amd64`, `arm64` | Tuna passes |
| **[Redfin](/variants#redfin)** | RHEL 10 | Enterprise (Local-build) | Secure enterprise workspaces (requires local build) | `amd64`, `arm64` | Not run |
| **[Bonito](/variants#bonito)** | Fedora 44 | Bleeding edge | Latest mainline kernel, Mesa, and toolchains | `amd64`, `arm64` | Tuna, KDE, COSMIC and XFCE pass. niri is partial. GNOME is not run |
| **[Bonito Rawhide](/variants#bonito-rawhide)** | Fedora Rawhide | Rawhide development | Fedora upstream development and testing | `amd64`, `arm64` | Not run |
| **[Hummingbird](/variants#hummingbird)** | Fedora Hummingbird | Experimental | Hardened container-native base testing | `amd64`, `arm64` | Tuna fails at stage 5 |
| **[Grouper](/variants#grouper)** | Ubuntu 26.04 | Beta | Ubuntu bootc on composefs, published for testing | `amd64` | Tuna passes |
| **[Gurnard](/variants#gurnard)** | Ubuntu 24.04 LTS | Retired 2026-12-04 | Pantheon moved to Marlin; old tags still work, with no updates | `amd64`, `arm64` | No new builds |
| **[Marlin](/variants#marlin)** | Arch Linux | Rolling release | Absolute newest packages on Arch rolling | `amd64` | Tuna fails at stage 5 |
| **[Flounder](/variants#flounder)** | Debian 13 Trixie | Debian stable | Stable Debian base with containerized delivery | `amd64` | Not run |
| **[Flounder Sid](/variants#flounder-sid)** | Debian Sid | Debian unstable | Rolling Debian development base | `amd64` | Not run |
| **[Sailfin](/variants#sailfin)** | openSUSE Tumbleweed | openSUSE rolling | Transactional openSUSE rolling package base | `amd64` | Tuna fails at stage 1 |
| **[Guppy](/variants#guppy)** | Gentoo Linux | Gentoo stable | Source-based Gentoo compiled on bootc layers | `amd64` | Not run |

The last column shows the result of the [seven-stage install test](validation.mdx). "Pass" means that the cell passed all seven stages from USB and CD in a virtual machine. "Not run" means that the image exists and has no installer run. It does not mean that the image is bad.

---

## Choosing Your Desktop Environment

Each variant offers desktop flavors tailored to different workflows:

- **Tuna:** The TunaOS-branded GNOME desktop. Every variant has a `tuna` flavor in the build matrix. It is the flavor that the installer tests cover most. See [Tuna in the FAQ](faq.md#what-is-the-tuna-flavor).
- **GNOME:** Polished default desktop with modern backports across enterprise bases.
- **KDE Plasma:** Feature-rich, endlessly customizable desktop for power users.
- **COSMIC:** Next-generation Rust-built desktop from System76 (see the [COSMIC Quick Start](/docs/cosmic-quickstart)).
- **Niri:** Keyboard-driven, scrollable-tiling Wayland compositor (see the [Niri Quick Start](/docs/niri-quickstart)).
- **XFCE:** A lightweight classic desktop that runs on Wayland via the new `xfwl4` compositor.
- **Pantheon:** elementary OS's minimal, simple desktop (on [Marlin](/variants#marlin)).

Not every base has every desktop. The grid on the [test status page](validation.mdx) shows which cells exist.

---

## Other images

- **[Brussels, Tromsø and Athens](siblings.md)** are BuildStream desktops on GNOME OS or freedesktop-sdk. Brussels is XFCE only. Tromsø is KDE. Athens is Pantheon and has no public image.
- **[Ubuntu Core Desktop](ubuntu-core-desktop.md)** is a disk image of Canonical's snap-based desktop. TunaOS builds and boot-tests it. We do not publish it.

---

## Ready to Install?

- Check the **[System Requirements](/docs/system-requirements)** to verify hardware compatibility.
- Go to **[Download and install](/download)** to make a USB installer or to try TunaOS from Windows.
