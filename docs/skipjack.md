---
sidebar_position: 4
---

# Skipjack (CentOS)

:::tip[Visual overview]
Prefer a visual tour? See the **[Skipjack overview →](/variants#skipjack)** start page.
:::

**Based on:** [CentOS Stream 10](https://www.centos.org/centos-stream/)

Skipjack is the TunaOS variant that follows upstream. CentOS Stream 10 is its
base. It is where we test the features that go into RHEL and AlmaLinux later.

## Who it's for

Skipjack is for people who test future RHEL. It is a good pick for contributors who help build RHEL and AlmaLinux. Start here if you want to see the next RHEL early.

## Why choose this variant

- Tracks CentOS Stream 10, the path to RHEL.
- Where TunaOS tests features for RHEL and AlmaLinux.
- Choose this over stable variants when you want the next RHEL first.

To see every variant side by side, read [Choose a variant](./choosing-a-variant).

## Features

- **Modern GNOME**: A current GNOME desktop on Enterprise Linux.
- **Baked-in Homebrew**: Access thousands of CLI tools and fonts immediately.
- **CentOS Stream 10**: The newest part of the RHEL ecosystem.
- **Developer Focus**: Ideal for developers who want to stay ahead of the enterprise curve.

## Images

Each desktop is a separate image tag:

| Desktop | Image |
| --- | --- |
| GNOME | `ghcr.io/tuna-os/skipjack:gnome` |
| KDE Plasma | `ghcr.io/tuna-os/skipjack:kde` |
| COSMIC | `ghcr.io/tuna-os/skipjack:cosmic` |
| Niri | `ghcr.io/tuna-os/skipjack:niri` |
| XFCE | `ghcr.io/tuna-os/skipjack:xfce` |
| Tuna (TunaOS-branded GNOME) | `ghcr.io/tuna-os/skipjack:tuna` |

## arm64 (ARM computers)

The GNOME, COSMIC and XFCE images of Skipjack are set up to build for arm64 as
well as x86_64. The published `skipjack:gnome`, `skipjack:cosmic` and `skipjack:xfce` tags
have no arm64 image yet, so the arm64 build of each is enabled but **unproven**.
The Tuna, HWE, NVIDIA and GNOME Asahi images stay x86_64 only.

| Check | Status |
| --- | --- |
| arm64 boot | unproven |
| arm64 install | unproven |

No run covers arm64 boot or install. There is no arm64 download.

## Installer test status

The installer test has seven stages. The grid on
[How we test the install](validation.mdx#current-status) shows the newest
result for each Skipjack desktop. Each mark links to its run.

`ghcr.io/tuna-os/skipjack:gnome-nvidia-hwe` (x86_64) is **unproven**. This
image has GNOME, the NVIDIA driver and the HWE kernel. TunaOS builds it again,
but its own Gate boot (the start-up test of the built image) is **not run**.

## Install

To install Skipjack on a PC, go to [Download TunaOS](/download). That page
gives you the installer and the steps for your computer.

## Switch from another bootc system

If your computer runs a bootc system now, for example Bluefin or a different
TunaOS variant, use [bootc-migrate](/docs/bootc-migrate):

```bash
sudo bootc-migrate --target-image ghcr.io/tuna-os/skipjack:gnome
```

Then restart the computer. For a different desktop, change the tag, for
example to `:kde`. Do not use the `:latest` tag.

## Community Support

- **TunaOS**: [Matrix Chat](https://matrix.to/#/%23tunaos:reilly.asia)
- **CentOS Community**: [CentOS Forums](https://forums.centos.org/)
