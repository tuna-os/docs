---
sidebar_position: 6
---

# Grouper (Ubuntu)

:::tip[Visual overview]
Prefer a visual tour? See the **[Grouper overview →](/variants#grouper)** start page.
:::

**Based on:** [Ubuntu 26.04](https://ubuntu.com/)

**Status:** Beta

Grouper brings the bootc model to the most familiar base in Linux: Ubuntu. Atomic image updates, composefs, and the same desktops as every other TunaOS variant — beta today, parity-bound tomorrow.

## Who it's for

Grouper is for Ubuntu users who want the bootc model. It is a good pick for people who test new Ubuntu work. Start here if you like the Ubuntu base but want atomic image updates.

## Why choose this variant

- Brings the bootc model to Ubuntu.
- Uses composefs for fast, safe image updates.
- Choose this over other variants when you want Ubuntu on bootc.

To see every variant side by side, read [Choose a variant](./choosing-a-variant).

## Features

- **Test ground by design**: Where we prove the Ubuntu bootc work. It has a
  composefs root and apt-built desktops, and the newest ideas come here first.
- **Baked-in Homebrew**: Standard across all TunaOS variants.
- **Flatpak First**: Tuned for a desktop where containers hold the applications.

## Status

Grouper is in **Beta**. We publish Grouper images on [tunaos.org/download](/download) for user tests. We do not recommend Grouper for production use yet.

## Images

Each desktop is a separate image tag:

| Desktop | Image |
| --- | --- |
| GNOME | `ghcr.io/tuna-os/grouper:gnome` |
| KDE Plasma | `ghcr.io/tuna-os/grouper:kde` |
| COSMIC | `ghcr.io/tuna-os/grouper:cosmic` |
| XFCE | `ghcr.io/tuna-os/grouper:xfce` |
| Tuna (TunaOS-branded GNOME) | `ghcr.io/tuna-os/grouper:tuna` |

## Installer test status

Status on 2026-11-29.

- **Tuna:** passes all seven stages from USB and CD, run [46233709017](https://github.com/tuna-os/tunaOS/actions/runs/46233709017). The run used a test branch with fixes that are now merged.
- **GNOME, KDE, COSMIC, XFCE:** no installer run. Not proven.
- Grouper has no Niri flavor.

See [How we test the install](validation.mdx).

## Install

To install Grouper on a PC, go to [Download TunaOS](/download). That page
gives you the installer and the steps for your computer. For an Apple Silicon
Mac, read [Apple Silicon Macs](apple-silicon.md) first.

## Switch from another bootc system

If your computer runs a bootc system now, for example Bluefin or a different
TunaOS variant, use [bootc-migrate](/docs/bootc-migrate):

```bash
sudo bootc-migrate --target-image ghcr.io/tuna-os/grouper:gnome
```

Then restart the computer. For a different desktop, change the tag, for
example to `:kde`. Do not use the `:latest` tag.

## Community Support

- **TunaOS**: [Matrix Chat](https://matrix.to/#/%23tunaos:reilly.asia)
- **Ubuntu**: [Ubuntu Discourse](https://discourse.ubuntu.com/)
