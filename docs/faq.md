---
sidebar_position: 12
title: "FAQ"
---

# Frequently Asked Questions

## General

**What is TunaOS?**

TunaOS is a set of bootc-based, immutable desktop operating system images. The bases are AlmaLinux, CentOS Stream, Fedora, Ubuntu, Debian, Arch and openSUSE, and BuildStream builds on GNOME OS. The desktops are GNOME, the Tuna flavor, KDE, COSMIC, XFCE, niri and Pantheon. The goal is one experience on every base.

**Is TunaOS a Linux distribution?**

Yes, but not in the traditional sense. TunaOS images are bootable OCI containers, not traditional packages. You pull images and switch between them like containers. The project also tries to make the distribution under the desktop matter as little as it can.

**Is TunaOS free?**

Yes. Apache 2.0 licenses TunaOS as open source.

## About this project

### Why does TunaOS exist?

It is an experiment. Most people who use a desktop do not care which distribution is under it. They care about the desktop, the installer, how updates work, and whether the screen reader works. We want to find out how little the distribution has to matter, if you build everything else the same way on each base. It is also an act of AI hubris: AI agents build and test most of it, under human direction. We publish the evidence, good and bad.

### Is it really the same on every distro?

Not yet. Here is what is true on 2026-11-29:

- **The same on the cells that pass.** Ten cells pass the seven-stage installer test from USB and CD. They are on Fedora, AlmaLinux, CentOS Stream and Ubuntu. They show the same installer flow, the same encryption and recovery key, the same update model and a desktop.
- **Not the same everywhere.** On Arch, openSUSE and Hummingbird the test fails. On Yellowfin, Flounder and most other cells nobody has run it. No run proves those cells.
- **Different on purpose.** The desktops differ. The first-boot screens differ by desktop. The bases differ in package versions and in support time.
- **Not tested on real hardware.** Every run uses a virtual machine.

See [How we test the install](validation.mdx) for the grid and the limits.

### What is not done?

- Most cells have no installer run. The grid on [How we test the install](validation.mdx) shows which.
- The new installer is not the default download. [ADR 0018](https://github.com/tuna-os/tunaOS/blob/main/docs/adr/0018-image-installer-suite-and-fisherman-retirement.md) sets 14 green nightly runs as one exit criterion. Scheduled runs test the grid cells and do not publish.
- The install progress bar does not move during the copy ([tunaOS#5167](https://github.com/tuna-os/tunaOS/issues/5167)).
- Tromsø and Brussels are alphas. Athens has no public image. See [sibling images](siblings.md).
- Snapper, the image made of Ubuntu snaps, is experimental and not ready for daily use. It replaces the retired [Ubuntu Core Desktop](ubuntu-core-desktop.md) image.
- We do not support Apple Silicon Macs. We do not support laptops that use the Snapdragon X Elite.

### Who builds it?

AI agents write most of the code, the docs and the tests, under the direction of the project owner. The owner decides what ships and approves every build that publishes an image. An agent, not a person, reads most test pictures. You can [lend your AI CLI](https://hub.tunaos.org/#contribute) to the effort.

### What is the Tuna flavor?

The `tuna` flavor is the TunaOS-branded GNOME-style desktop. Its session is `tuna`. It comes from [tuna-desktop](/docs/tuna-desktop). Each variant has a `tuna` flavor in the build matrix, for example `ghcr.io/tuna-os/bonito:tuna`.

It is the flavor with the most installer evidence: it passes on Bonito, Albacore, Skipjack and Grouper. It fails on Marlin, Sailfin and Hummingbird, and it has no run on the others. Some `:tuna` images are old. They need a rebuild.

## Installation

**How do I install TunaOS?**

Three ways. The [download page](https://tunaos.org/download) shows all three:

1. **Make a USB installer**: Escape Hatch writes TunaOS to a USB stick (32 GB or more). The [first-time install guide](install-guide/index.mdx) shows each step with pictures, from the download to the first start. This replaces the system on the computer.
2. **Try it from Windows and keep Windows**: [Escape Hatch](https://tunaos.org/from-windows) installs TunaOS next to Windows, with no USB stick.
3. **Move from an existing bootc system**: use [bootc-migrate](/docs/bootc-migrate): `sudo bootc-migrate --target-image ghcr.io/tuna-os/yellowfin:gnome`, then reboot. It takes the same target as `bootc switch` and checks it first. It carries `/home`, `/var` and `/etc` across, and keeps your old deployment bootable until you `commit`.

**Where do I download the ISOs?**

TunaOS has no prebuilt ISOs, but [Ohio](/download#ohio) has a ready installer image. For other images, the ISO is built for you from the current image: use Escape Hatch from [tunaos.org/download](https://tunaos.org/download), or [build it in your browser](https://iso.tunaos.org). CI also builds a hybrid medium for the new installer. It is one file that boots as a CD and as a USB stick. CI does not publish it by default. See [Install TunaOS](installer.mdx).

**Can I keep Windows?**

Yes, with [Escape Hatch](https://tunaos.org/from-windows). It installs TunaOS next to Windows, and Windows stays on the boot menu. The USB installer is different: it erases the full drive. For multi-OS on one USB stick, use [Tacklebox](/docs/tacklebox/USER-GUIDE).

**Which variant should I choose?**

| Need | Variant | Base |
| --- | --- | --- |
| Latest EL | Yellowfin | AlmaLinux Kitten 10 |
| Stable EL | Albacore | AlmaLinux 10 |
| Upstream EL | Skipjack | CentOS Stream 10 |
| Fedora | Bonito | Fedora 44 |
| Ubuntu + Pantheon | Gurnard (retired 2026-12-04) | Ubuntu 24.04 LTS |
| Ubuntu | Grouper | Ubuntu 26.04 |
| Arch (Rolling) | Marlin | Arch Linux |
| Debian | Flounder | Debian 13 (Trixie) |
| openSUSE | Sailfin | openSUSE Tumbleweed |
| Gentoo | Guppy | Gentoo Linux |
| Tuna | [Ohio](/download#ohio) (alpha, recommended), or any `:tuna` tag | GNOME OS, or any |
| GNOME | [Dakota](/dakota) (recommended), or any `:gnome` tag | GNOME OS, or any |
| KDE Plasma | [Tromsø](/download#tromso) (alpha, recommended), or any `:kde` tag | freedesktop-sdk, or any |
| COSMIC | [Razorfin](https://razorfin.org) (recommended), or any `:cosmic` tag | Bazzite, or any |
| XFCE (lightweight) | [Brussels](/download#brussels) (alpha, recommended), or any `:xfce` tag | GNOME OS, or any |
| Pantheon | Marlin (`marlin:pantheon`) | Arch Linux |
| niri (tiling) | None yet: the desktop does not start properly | - |
| RHEL (local build) | Redfin | RHEL 10 |

> The full, current variant matrix (including experimental variants such as
> Hummingbird, Bonito Rawhide, and Flounder Sid) lives on the
> [variant pages](https://tunaos.org/).

**Does TunaOS run on Apple Silicon Macs?**

Not yet. An installer for M1 and M2 Macs is in development, but it has no release. M3 and newer Macs need support in [Asahi Linux](https://asahilinux.org/) first. See [Apple Silicon Macs](apple-silicon.md).

**Does TunaOS run on laptops with Snapdragon X Elite? (Does TunaOS run on a "Copilot+ PC"?)**

No. TunaOS has no support for laptops with Snapdragon X Elite. The ThinkPad X13s from Lenovo is a different laptop. It has a Snapdragon 8cx Gen 3 (SC8280XP). TunaOS has a preview image for it, `bonito:gnome-x13s`, and nobody has started that image on an X13s yet. See [ThinkPad X13s in the User Guide](https://github.com/tuna-os/tunaOS/blob/main/docs/USER-GUIDE.md#thinkpad-x13s-preview-unverified-on-hardware). The [download page](/download#linux) links to the ISO builder for it.

The guide pages for [Bonito X13s](/docs/bonito-x13s) and [Dakota X13s](/docs/dakota-x13s) are **archived**. They have no ISOs now.

The X13s guide does not cover the NPU (the "AI" accelerator behind the Copilot+ name). No page here documents NPU access from Linux on this hardware yet. Treat NPU support as unconfirmed until a page for the variant says otherwise. See [tuna-os/tunaOS discussion #93](https://github.com/tuna-os/tunaOS/discussions/93) for the original question.

## Variants

**What's the difference between Yellowfin, Albacore, Skipjack, and Bonito?**

They differ by base OS:

- **Yellowfin**: AlmaLinux Kitten 10 (closest to upstream CentOS Stream)
- **Albacore**: AlmaLinux 10 (stable Enterprise Linux)
- **Skipjack**: CentOS Stream 10 (RHEL upstream)
- **Bonito**: Fedora 44 (latest packages, ARM64 support)

Most desktops and hardware variants are on all four. Skipjack has no XFCE flavor.
Desktop availability differs across the wider variant family, too. Marlin also
ships **Pantheon** (elementary OS's desktop); Gurnard carried it until it retired
on 2026-12-04. Grouper, Flounder, and Marlin add
XFCE to the core GNOME/KDE/COSMIC/Niri set. See the variant page for the exact
desktop × architecture matrix.

**What does `-hwe` and `-nvidia` mean?**

| Suffix | Meaning |
| --- | --- |
| `-hwe` | Hardware Enablement: newer kernel for newer hardware |
| `-nvidia` | NVIDIA drivers + CUDA for GPU/AI workloads |

Example: `ghcr.io/tuna-os/yellowfin:gnome-nvidia`

> The `-nvidia` suffix replaced the legacy `-gdx` suffix. The `-gdx` tags no
> longer exist.

## Desktop Environments

**Which desktop environment is best for my hardware?**

| Hardware | Recommended | RAM usage |
| --- | --- | --- |
| Modern (16GB+) | GNOME or KDE | ~1-1.2 GB |
| Mid-range (8GB) | COSMIC or KDE | ~0.8-1 GB |
| Older/light (4GB), or a small VM | XFCE | ~600 MB |

**Can I switch desktop environments without a fresh installation?**

Yes. A different desktop is a different image. Use [bootc-migrate](/docs/bootc-migrate), a smarter `bootc switch`:

```bash
# From GNOME to COSMIC
sudo bootc-migrate --target-image ghcr.io/tuna-os/yellowfin:cosmic --dry-run
sudo bootc-migrate --target-image ghcr.io/tuna-os/yellowfin:cosmic
sudo systemctl reboot
```

A switch keeps your `/etc`, and with it the old desktop's login screen
setting. TunaOS and Ohio images built with the login screen repair fix a
broken setting at boot. If no login screen appears after a switch, choose the
previous entry in the boot menu to get your old system back. The repair is
tested in x86-64 virtual machines, not on real hardware.

## Package Management

**Can I use apt/dnf on TunaOS?**

TunaOS images are immutable. The `/usr` folder is read-only at runtime. However:

- **Homebrew** is pre-installed for user-space tools
- **Flatpak** is pre-enabled for GUI apps. Flathub and the TunaOS remote are both set up
- **Apps in every image** are Firefox, Bazaar, Letters, Tables and Decks
- **Toolbox/Distrobox** provides a mutable container for `dnf`/`apt`
- **Custom images**: use `bootc usr-overlay` for a temporary change, or build a derived image (see the [customization guide](layering.md))

```bash
# Use Toolbox for traditional package management
toolbox enter
sudo dnf install htop
```

**How do I update TunaOS?**

```bash
sudo bootc upgrade && sudo systemctl reboot
```

This pulls the latest image and reboots into it. Rollback is one command: `sudo bootc rollback`. For a full walkthrough of how to troubleshoot updates and rollbacks, see the [Rollback & Update guide](bootc-rollback.md).

## Community

**How can I contribute?**

See `CONTRIBUTING.md`. Good first steps:

- Try a TunaOS variant and report issues
- Improve documentation
- Look for `good-first-issue` labels in TunaOS repos
- Join the [Matrix chat](https://matrix.to/#/#tunaos:reilly.asia)

**Where do I report bugs?**

Open an issue on the relevant GitHub repository. For general issues, use [tuna-os/tunaOS](https://github.com/tuna-os/tunaOS/issues).

## Technical

**What is bootc?**

[bootc](https://github.com/bootc-dev/bootc) is a CNCF Sandbox project for bootable container images. Instead of package-based OS updates, the entire OS is a container image that you pull, switch to, and reboot. Learn more in the [Bootc Guide](tunaos/bootc-usage.md).

**How are images built?**

TunaOS images are built in GitHub Actions using Containerfiles. See [Build Guide](tunaos/building.md) and [CI/CD](tunaos/ci-cd.md).

**Does TunaOS support Secure Boot?**

Yes. The base OS provides a standard shim mechanism that enables UEFI Secure Boot. See the [Secure Boot guide](secure-boot.md) and [Verify downloads and images](verifying-downloads.md).
