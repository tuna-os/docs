---
sidebar_position: 2
---

# Albacore (AlmaLinux)

:::tip[Visual overview]
Prefer a visual tour? See the **[Albacore overview →](/variants#albacore)** start page.
:::

**Based on:** [AlmaLinux 10.0](https://almalinux.org/blog/2025-05-27-welcoming-almalinux-10/)

Albacore is the TunaOS image on AlmaLinux 10. It changes slowly and has long support. It is not the flagship: that is the [BuildStream family](./siblings.md).

## Who it's for

Albacore is for people who want a stable desktop for work. It is a good pick for teams that need a system that works for many years.

## Why choose this variant

- A base that changes slowly.
- Ten-year support from AlmaLinux.
- Best for work that must not break.
- Choose this over newer variants when you value stability over new packages.

To see every variant side by side, read [Choose a variant](./choosing-a-variant).

## Features

- **Baked-in Homebrew**: Access thousands of CLI tools and fonts immediately.
- **Microarchitecture Support**: Optimized builds for `x86_64_v2` (older CPUs).
- **HWE Variant**: Hardware Enablement kernel for the latest laptops and workstations.
- **10-Year Lifecycle**: Benefit from the long-term support of AlmaLinux 10.

## Images

Each desktop is a separate image tag:

| Desktop | Image |
| --- | --- |
| GNOME | `ghcr.io/tuna-os/albacore:gnome` |
| GNOME with the HWE (hardware enablement) kernel | `ghcr.io/tuna-os/albacore:gnome-hwe` |
| KDE Plasma | `ghcr.io/tuna-os/albacore:kde` |
| COSMIC | `ghcr.io/tuna-os/albacore:cosmic` |
| Niri | `ghcr.io/tuna-os/albacore:niri` |
| GNOME with NVIDIA drivers and CUDA | `ghcr.io/tuna-os/albacore:gnome-nvidia` |
| XFCE | `ghcr.io/tuna-os/albacore:xfce` |
| Tuna (TunaOS-branded GNOME) | `ghcr.io/tuna-os/albacore:tuna` |

## arm64 (ARM computers)

The GNOME, COSMIC and XFCE images of Albacore are set up to build for arm64 as
well as x86_64. The published `albacore:gnome`, `albacore:cosmic` and `albacore:xfce` tags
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
result for each Albacore desktop. Each mark links to its run.

`ghcr.io/tuna-os/albacore:gnome-nvidia-hwe` (x86_64) is **unproven**. This
image has GNOME, the NVIDIA driver and the HWE kernel. TunaOS builds it again,
as a trial. Its Gate boot (the start-up test of the built image) passed in a VM.
No test on NVIDIA hardware and no installer run is on record.

## Install

To install Albacore on a PC, go to [Download TunaOS](/download). That page
gives you the installer and the steps for your computer.

## Switch from another bootc system

If your computer runs a bootc system now, for example Bluefin or a different
TunaOS variant, use [bootc-migrate](/docs/bootc-migrate):

```bash
sudo bootc-migrate --target-image ghcr.io/tuna-os/albacore:gnome
```

Then restart the computer. For a different desktop, change the tag, for
example to `:kde`. Do not use the `:latest` tag.

## Community Support

- **TunaOS**: [Matrix Chat](https://matrix.to/#/%23tunaos:reilly.asia)
- **AlmaLinux**: [AlmaLinux Atomic SIG](https://chat.almalinux.org/almalinux/channels/sigatomic)
- **Bazzite (Universal Blue)**: [Bazzite Discord](https://discord.gg/WEu6BdFEtp)
