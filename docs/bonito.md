---
sidebar_position: 5
---

# Bonito (Fedora)

:::tip[Visual overview]
Prefer a visual tour? See the **[Bonito overview →](/variants#bonito)** start page.
:::

**Based on:** [Fedora 44](https://fedoraproject.org/)

Bonito is the most experimental variant of TunaOS, based on Fedora 44. It provides the latest packages, kernels, and desktop features ahead of any Enterprise Linux release.

## Who it's for

Bonito is for people who want the newest Fedora. It is a good pick for early adopters who like new software. Start here if you want the latest kernel and drivers. Do not use it for work that must stay stable.

## Why choose this variant

- Built on Fedora 44, the latest mainline Fedora.
- The newest kernel, Mesa drivers, and desktop tools.
- Choose this over stable variants when you want the newest software.

To see every variant side by side, read [Choose a variant](./choosing-a-variant).

## Features

- **Newest software**: Fedora 44 is the base. The kernel and the userland are
the most recent available.
- **Experimental**: A playground for the newest features of the TunaOS project.
- **Baked-in Homebrew**: Standard across all TunaOS variants.
- **Flatpak First**: Tuned for a desktop where containers hold the applications.
- **Niri Support**: A modern scrollable-tiling Wayland compositor — see the [Niri Quick Start](/docs/niri-quickstart).

## Status

Bonito is **Experimental** now. We do not recommend it for production. It is good if you want to test the future of the Linux desktop.

## Images

Each desktop is a separate image tag:

| Desktop | Image |
| --- | --- |
| GNOME | `ghcr.io/tuna-os/bonito:gnome` |
| GNOME with the HWE (hardware enablement) kernel | `ghcr.io/tuna-os/bonito:gnome-hwe` |
| KDE Plasma | `ghcr.io/tuna-os/bonito:kde` |
| COSMIC | `ghcr.io/tuna-os/bonito:cosmic` |
| Niri | `ghcr.io/tuna-os/bonito:niri` |
| GNOME with NVIDIA drivers and CUDA | `ghcr.io/tuna-os/bonito:gnome-nvidia` |
| XFCE | `ghcr.io/tuna-os/bonito:xfce` |
| Tuna (TunaOS-branded GNOME) | `ghcr.io/tuna-os/bonito:tuna` |

## Installer test status

The installer test has seven stages. The grid on
[How we test the install](validation.mdx#current-status) shows the newest
result for each Bonito desktop. Each mark links to its run.

Install media built for four Bonito desktops now use btrfs by default. btrfs is
the filesystem, the way files are stored on the disk
([tunaos#4906](https://github.com/tuna-os/tunaos/issues/4906)). This is for amd64,
the usual Intel and AMD PCs.

A separate test checked this with disk encryption (LUKS). It is not the
seven-stage installer test. Each run used a development ISO (an install disk
file) built during the run, not a promoted (released) image.

| Desktop | btrfs on an encrypted disk | Run |
| --- | --- | --- |
| GNOME | proven | [51847582671](https://github.com/tuna-os/tunaos/actions/runs/51847582671) |
| KDE Plasma | proven | [51873508697](https://github.com/tuna-os/tunaos/actions/runs/51873508697) |
| COSMIC | proven | [51904829051](https://github.com/tuna-os/tunaos/actions/runs/51904829051) |
| XFCE | proven | [51929141194](https://github.com/tuna-os/tunaos/actions/runs/51929141194) |
| Niri | unproven | [51946887644](https://github.com/tuna-os/tunaos/actions/runs/51946887644) (failed) |

"Proven" means only this: the installed system has a btrfs root (main
partition) on an encrypted disk, the passphrase opens it, and the system
starts. Unlocking with the computer's security chip (TPM) is unproven. btrfs on
arm64 (ARM computers) is unproven.

## Install

To install Bonito on a PC, go to [Download TunaOS](/download). That page
gives you the installer and the steps for your computer. For an Apple Silicon
Mac, read [Apple Silicon Macs](apple-silicon.md) first.

## Switch from another bootc system

If your computer runs a bootc system now, for example Bluefin or a different
TunaOS variant, use [bootc-migrate](/docs/bootc-migrate):

```bash
sudo bootc-migrate --target-image ghcr.io/tuna-os/bonito:gnome
```

Then restart the computer. For a different desktop, change the tag, for
example to `:kde`. Do not use the `:latest` tag.

## Community Support

- **TunaOS**: [Matrix Chat](https://matrix.to/#/%23tunaos:reilly.asia)
- **Fedora**: [Fedora Discussion](https://discussion.fedoraproject.org/)
