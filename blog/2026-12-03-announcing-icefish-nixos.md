---
slug: announcing-icefish-nixos
title: "Announcing Icefish — TunaOS on NixOS, as a sealed bootc image"
authors: [james]
tags: [tunaos, icefish, nixos, nix, bootc, composefs, immutable]
date: 2026-12-03
draft: false
description: "Icefish builds TunaOS from a Nix flake on NixOS and ships it as a sealed bootc image on the composefs backend."
---

Every TunaOS image so far has been built the same way: a Containerfile, a
package manager, and a shared set of build scripts. **Icefish** (❄️) is the
first one that isn't. It builds TunaOS from a **Nix flake**, on **NixOS**, and
ships it as a sealed bootc image on bootc's new **composefs** backend.

<!-- truncate -->

## Why Icefish exists

NixOS is the most reproducible way to describe a Linux system. bootc is the
simplest way to deliver one as an image, with atomic updates and rollback.
Icefish puts the two together, using
[nixos-bootc](https://github.com/yeetypete/nixos-bootc).

The result is NixOS that behaves like the rest of TunaOS:

- **Sealed image.** The whole system is one signed image. You don't run
  `nixos-rebuild` on the machine; you update with `bootc upgrade` (uupd does
  it for you on a timer), and you change images with `bootc switch`.
- **composefs backend.** The boot entry is a unified kernel image that names
  the exact image digest it may boot. The root is a read-only view of that
  image.
- **Your data persists.** `/etc` and `/var` carry over between updates, as on
  every TunaOS base. `/home` lives in `/var`.
- **Apps the TunaOS way.** Flatpak (desktop images add Flathub and
  FlatPark, the `base` image adds only Flathub), containers (podman,
  distrobox) and Homebrew. Desktop images preinstall the FlatPark apps
  Letters, Tables and Decks. The GNOME, KDE Plasma, COSMIC and niri images
  also get Compass. XFCE does not. The `tuna` flavor, which is not one of the
  six published images, declares Agents. Icefish ships no host `omp`.
- **Six images, five desktops**, all x86_64:
  - **GNOME** — `ghcr.io/tuna-os/icefish:gnome`
  - **KDE Plasma 6** — `ghcr.io/tuna-os/icefish:kde`
  - **COSMIC** — `ghcr.io/tuna-os/icefish:cosmic`
  - **niri** — `ghcr.io/tuna-os/icefish:niri`
  - **XFCE** (Wayland) — `ghcr.io/tuna-os/icefish:xfce`
  - plus `ghcr.io/tuna-os/icefish:base` with no desktop

Want your own? Change the flake and build your own image. That is the point
of Nix.

## How we test it

Before CI publishes and signs a tag, it installs that exact image onto a blank
disk in a VM, boots it, reaches the desktop session, then cold-boots the disk
again. Your home directory, `/etc`, your users and the machine ID must all
survive.

niri gets one more step. It refuses to draw with a software renderer, so a
VM without a GPU proves only that its session starts. So from now on, `:niri`
is published only after a CI job on a machine with a real AMD GPU boots it
with hardware-accelerated graphics, and checks that niri accepted the GPU and
that the frame it drew is not blank. This week was the first time niri drew on
that GPU.

## What Icefish is not (yet)

Icefish is **Experimental**:

- **No installer ISO yet.** You install it with podman onto a disk you want to
  erase (below). A live installer is in progress.
- **No automatic rollback.** The composefs backend has no boot counter yet, so
  a bad update won't roll itself back. Use Icefish in a VM or on a machine you
  can reinstall.
- **No package manager on the machine.** The system lives in `/nix/store`.
  Install apps with Flatpak, containers or Homebrew, or change the flake.

## How to try it

On first boot, every image asks on the console for a user name and password
before the login screen starts. That account is an administrator.

From a Linux machine with rootful podman, onto a disk you want to **erase**
(replace `/dev/sdX`):

```sh
IMG=ghcr.io/tuna-os/icefish:gnome
sudo podman pull "$IMG"
SYS=$(sudo podman image inspect "$IMG" --format '{{index .Config.Cmd 0}}' | xargs dirname)
sudo podman run --rm --privileged --pid=host \
  -e HOME=/root \
  -e PATH="$SYS/sw/bin:$SYS/sw/sbin:/usr/local/bin:/usr/bin:/usr/sbin:/bin:/sbin" \
  -v /dev:/dev -v /var/lib/containers:/var/lib/containers \
  -v /etc/containers:/etc/containers:ro \
  --security-opt label=type:unconfined_t \
  "$IMG" "$SYS/sw/bin/bootc" install to-disk --composefs-backend \
    --filesystem ext4 --bootloader systemd --wipe /dev/sdX
```

The [Icefish README](https://github.com/tuna-os/tunaOS/tree/main/icefish)
explains each part, and how to install to an image file for a VM instead.

To check the signature first:

```sh
cosign verify ghcr.io/tuna-os/icefish:gnome \
  --certificate-identity-regexp '^https://github.com/tuna-os/' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

## Part of a growing line

Icefish now lives inside the main TunaOS repository, and it builds from the
same `tunaos.toml` as every other image: the list of desktops and all of the
branding come from there. It joins **Wahoo** (🎏), our preview of Enterprise
Linux 11, in the catalog this week. The [Icefish page](/icefish) on this
site has the project summary.

Questions, feedback, or a first contribution? We're on
[Matrix](https://matrix.to/#/%23tunaos:reilly.asia) and issues are open in
[github.com/tuna-os/tunaOS](https://github.com/tuna-os/tunaOS). If you know
NixOS, we would especially like your eyes on
[the Icefish flake](https://github.com/tuna-os/tunaOS/tree/main/icefish).
