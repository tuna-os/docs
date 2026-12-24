---
sidebar_position: 2
---

# Choosing Your TunaOS Variant

The flagship TunaOS images are built from source with BuildStream. TunaOS also publishes regular images on several Linux distributions. All of them use **bootc**: the whole system is one image. An update swaps the image, and the old image stays for a rollback. Every variant has Flathub apps and Homebrew tools.

We test one claim: once you use the desktop, the base should matter little. The desktop, the installer, the update model, the first boot and the accessibility aim to be the same on each base. So choose a base for what still differs: the support lifetime, how new the packages are, your hardware, and the CPU architecture. Then choose a desktop. The [test status](validation.mdx) shows how far the claim holds today.

This guide helps you pick the variant for your hardware, your stability needs and your desktop.

---

## The image we recommend for each desktop

Pick the desktop you like, then take the image in its row. The
[home page](/#desktops) gives the same choices.

| Desktop | We recommend | Regular image |
| --- | --- | --- |
| Tuna | [Ohio](/download#ohio) (alpha) | [Bonito](/variants#bonito) |
| GNOME | [Dakota](/dakota) | [Bonito](/variants#bonito) |
| KDE Plasma | [Tromsø](/download#tromso) (alpha) | [Bonito](/variants#bonito) |
| COSMIC | [cosmic-build-meta](/download#cosmic) (alpha) | [Bonito](/variants#bonito) |
| XFCE | [Brussels](/download#brussels) (alpha) | [Bonito](/variants#bonito) |
| Pantheon | [Marlin](/variants#marlin) | The same |
| niri | None yet: the desktop does not start properly | None yet |

Ohio, Dakota, Tromsø and Brussels are built from source with BuildStream. This
family is the flagship. cosmic-build-meta is built with BuildStream too.
Pantheon still has a regular image, because
[Athens](siblings.md#athens) has no public image yet. Ohio, Tromsø, Brussels and
cosmic-build-meta are alphas for `x86_64` computers: use a virtual machine or a
computer you can reinstall. [Sibling images](siblings.md) has the test results
for Ohio, Tromsø and Brussels. Dakota belongs to Project Bluefin, and
cosmic-build-meta belongs to the community team that makes
[Razorfin](https://razorfin.org). The
regular images are the TunaOS variants on this page. Take one if you want a
certain Linux base, or if you do not want an alpha.

cosmic-build-meta is unproven: we have not run an install, a first boot or an
update of it. For gaming on COSMIC, take [Razorfin](https://razorfin.org),
which is built on Bazzite.

---

## Quick Decision Paths

To choose a regular image by its base, follow these paths:

- **Long Support:** Choose **[Albacore](/variants#albacore)** (AlmaLinux 10). It has a 10-year enterprise support lifecycle, and optional `-nvidia` or `-hwe` (Hardware Enablement) kernel editions.
- **Developer / Fresh Packages on Enterprise Base:** Choose **[Yellowfin](/variants#yellowfin)** (AlmaLinux Kitten 10). It tracks newer packages and kernels ahead of stable Enterprise Linux and keeps enterprise compatibility.
- **Upstream RHEL Preview:** Choose **[Skipjack](/variants#skipjack)** (CentOS Stream 10). It tracks the upstream CentOS Stream so you can test and preview future releases of Enterprise Linux.
- **Newest Fedora:** Choose **[Bonito](/variants#bonito)** (Fedora 44). For users who want the latest kernel, Mesa drivers, and desktop tools.
- **elementary OS Desktop:** Choose **[Marlin](/variants#marlin)** with Pantheon (`marlin:pantheon`). Gurnard, the Ubuntu 24.04 Pantheon variant, retired on 2026-12-04.
- **Arch Linux:** Choose **[Marlin](/variants#marlin)** (Arch Linux). Newest packages on a composefs bootc base with continuous updates.
- **Apple Silicon Macs:** TunaOS is not available yet. See [Apple Silicon Macs](apple-silicon.md).

> **Not sure?** The download we recommend is **[Dakota](https://projectbluefin.dev/dakota-live-latest.iso)**, the first download on the homepage. For another desktop, use the image in [the table above](#the-image-we-recommend-for-each-desktop). If you want one of the regular images on this page, use **[Bonito](/variants#bonito)** (Fedora 44).

---

## Variant Comparison Matrix

The table below summarizes the key attributes for each TunaOS variant:

| Variant | Base Distribution | Stability / Cadence | Target Audience & Best For | Architectures | Installer test (2026-11-29) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **[Albacore](/variants#albacore)** | AlmaLinux 10 | Enterprise (10-yr lifecycle) | Enterprise workstations | `amd64`, `amd64-v2`, `arm64` | GNOME, KDE and Tuna pass |
| **[Yellowfin](/variants#yellowfin)** | AlmaLinux Kitten 10 | Fresh + Enterprise | Developers, lead developer's daily driver | `amd64`, `amd64-v2`, `arm64` | Not run |
| **[Skipjack](/variants#skipjack)** | CentOS Stream 10 | Rolling preview | Upstream RHEL testing and contribution | `amd64`, `arm64` | Tuna passes |
| **[Redfin](/variants#redfin)** | RHEL 10 | Enterprise (Local-build) | Enterprise workspaces (requires local build) | `amd64`, `arm64` | Not run |
| **[Bonito](/variants#bonito)** | Fedora 44 | Latest | Latest mainline kernel, Mesa, and toolchains | `amd64`, `arm64` | Tuna, KDE, COSMIC and XFCE pass. niri is partial. GNOME is not run |
| **[Bonito Rawhide](/variants#bonito-rawhide)** | Fedora Rawhide | Rawhide development | Fedora upstream development and testing | `amd64`, `arm64` | Not run |
| **[Hummingbird](/variants#hummingbird)** | Fedora Hummingbird | Experimental | Container-native base testing | `amd64`, `arm64` | Tuna fails at stage 5 |
| **[Grouper](/variants#grouper)** | Ubuntu 26.04 | Beta | Ubuntu bootc on composefs, published for testing | `amd64` | Tuna passes |
| **[Gurnard](/variants#gurnard)** | Ubuntu 24.04 LTS | Retired 2026-12-04 | Pantheon moved to Marlin; old tags still work, with no updates | `amd64`, `arm64` | No new builds |
| **[Marlin](/variants#marlin)** | Arch Linux | Rolling release | Newest packages on Arch rolling | `amd64` | Tuna fails at stage 5 |
| **[Flounder](/variants#flounder)** | Debian 13 Trixie | Debian stable | Stable Debian base as a bootc image | `amd64` | Not run |
| **[Flounder Sid](/variants#flounder-sid)** | Debian Sid | Debian unstable | Rolling Debian development base | `amd64` | Not run |
| **[Sailfin](/variants#sailfin)** | openSUSE Tumbleweed | openSUSE rolling | openSUSE rolling packages as a bootc image | `amd64` | Tuna fails at stage 1 |
| **[Guppy](/variants#guppy)** | Gentoo Linux | Gentoo stable | Source-based Gentoo compiled on bootc layers | `amd64` | Not run |

The last column shows the result of the [seven-stage install test](validation.mdx). "Pass" means that the cell passed all seven stages from USB and CD in a virtual machine. "Not run" means that the image exists and has no installer run. It does not mean that the image is bad.

---

## Choosing Your Desktop Environment

Each variant offers these desktops:

- **Tuna:** The TunaOS-branded GNOME desktop. Every variant has a `tuna` flavor in the build matrix. It is the flavor that the installer tests cover most. See [Tuna in the FAQ](faq.md#what-is-the-tuna-flavor).
- **GNOME:** The latest GNOME.
- **KDE Plasma:** The desktop with the most settings, for people who like to change them.
- **COSMIC:** The Rust-built desktop from System76 (see the [COSMIC Quick Start](/docs/cosmic-quickstart)).
- **Niri:** Keyboard-driven, scrollable-tiling Wayland compositor (see the [Niri Quick Start](/docs/niri-quickstart)). We do not recommend an image yet: the desktop does not start properly.
- **XFCE:** A lightweight classic desktop that runs on Wayland via the new `xfwl4` compositor.
- **Pantheon:** elementary OS's minimal, simple desktop (on [Marlin](/variants#marlin)).

Not every base has every desktop. The grid on the [test status page](validation.mdx) shows which cells exist.

---

## Other images

- **[Ohio, Brussels, Tromsø and Athens](siblings.md)** are BuildStream desktops on GNOME OS or freedesktop-sdk. Ohio is Tuna only. Brussels is XFCE only. Tromsø is KDE. Athens is Pantheon and has no public image.
- **Stingray and Snapper** are experimental Ubuntu images. Stingray follows the current Ubuntu release between two LTS releases. Snapper is made of snaps, the app packages of Ubuntu, and it is not ready for daily use. The Ubuntu LTS image is [Grouper](grouper.md), which is in beta.
- **[Ubuntu Core Desktop](ubuntu-core-desktop.md)** is retired since 2026-12-22 and gets no more updates.

---

## Ready to Install?

- Check the **[System Requirements](/docs/system-requirements)** to verify hardware compatibility.
- Go to **[Download and install](/download)** to make a USB installer or to try TunaOS from Windows.
