---
sidebar_position: 1
sidebar_label: "icefish"
title: "icefish"
hide_title: true

status: unknown
---

**TunaOS on NixOS.** Icefish builds each TunaOS desktop from a Nix flake as a
sealed [bootc](https://bootc.dev) image on bootc's
[composefs backend](https://bootc.dev/bootc/bootc-composefs.html), using
[nixos-bootc](https://github.com/yeetypete/nixos-bootc).

> [!WARNING]
> **Experimental.** The composefs backend has no automatic rollback (no boot
> counter) yet, and there is no installer ISO. Use Icefish in a VM or on a
> machine you can reinstall. The issue for this work is [tuna-os/tunaOS#5246](https://github.com/tuna-os/tunaOS/issues/5246).

Icefish was the repository tuna-os/icefish. It is now this directory of
tunaOS, with its history. The flake is [`flake.nix`](https://github.com/tuna-os/tunaOS/blob/main/flake.nix) at the
root of this repository, and the workflow is
[`build-icefish.yml`](https://github.com/tuna-os/tunaOS/blob/main/.github/workflows/build-icefish.yml).

| Image | Desktop |
|---|---|
| `ghcr.io/tuna-os/icefish:base` | none |
| `ghcr.io/tuna-os/icefish:gnome` | GNOME (GDM) |
| `ghcr.io/tuna-os/icefish:kde` | KDE Plasma 6 (SDDM, Wayland) |
| `ghcr.io/tuna-os/icefish:cosmic` | COSMIC (cosmic-greeter) |
| `ghcr.io/tuna-os/icefish:niri` | niri (greetd + regreet) |
| `ghcr.io/tuna-os/icefish:xfce` | XFCE, Wayland session (LightDM) |

Images are x86_64 only. Before CI pushes and signs a tag, it installs that
exact image on a blank disk in a VM and boots it. Then it gets to the desktop
session and boots the disk again from cold. `/home`, `/etc`, the users and
the machine ID must persist.

**niri:** the session starts in the VM test. But niri does not draw without
a GPU render node, because it skips software renderers. CI pushes niri only
after a job on a runner with a render node sees niri draw. The other four
desktops are below, from the VM test.

| GNOME | KDE Plasma |
|---|---|
| ![GNOME](https://raw.githubusercontent.com/tuna-os/tunaOS/main/icefish/docs/screenshots/gnome.png) | ![KDE](https://raw.githubusercontent.com/tuna-os/tunaOS/main/icefish/docs/screenshots/kde.png) |
| **COSMIC** | **XFCE (Wayland)** |
| ![COSMIC](https://raw.githubusercontent.com/tuna-os/tunaOS/main/icefish/docs/screenshots/cosmic.png) | ![XFCE](https://raw.githubusercontent.com/tuna-os/tunaOS/main/icefish/docs/screenshots/xfce.png) |

## How it differs from NixOS

- The image is **sealed**. `nixos-rebuild` and the Nix daemon are off. You
  update with `bootc upgrade` (uupd runs it on a timer), and switch images
  with `bootc switch`.
- The root is a transient overlay of the image. `/etc` and `/var` persist,
  as on the other tunaOS bases: `/etc` is per deployment and bootc carries
  your changes to the next image. `/home`, `/root`, `/opt`, `/srv` and `/mnt`
  live in `/var`.
- Apps come from Flatpak (desktop flavors register both `flathub` and
  `flatpark`; `base` registers only `flathub`), containers (podman, distrobox)
  and Homebrew (`programs.nix-ld` provides the FHS loader).
- The first boot with a network installs the default apps of a desktop flavor
  from `[flatpak_preinstall]` in [`tunaos.toml`](https://github.com/tuna-os/tunaOS/blob/main/tunaos.toml), which the
  other images read too (`base` installs none). From `flathub`, every desktop
  flavor gets Firefox (`org.mozilla.firefox`) and the Bazaar app store
  (`io.github.kolunmi.Bazaar`), and `gnome` also gets Extension Manager
  (`com.mattjakeman.ExtensionManager`). From `flatpark`, every desktop flavor
  gets Letters (`org.tunaos.letters`), Tables (`org.tunaos.tables`), and Decks
  (`org.tunaos.decks`); `gnome`, `kde`, `cosmic`, `niri`, and `tuna` get
  Compass (`org.tunaos.compass`); and `tuna` declares Agents
  (`org.tunaos.Agents`), though Icefish ships no host `omp` so Agents has
  nothing to run there. It takes a few minutes, so the apps can appear after
  your first login.
- To change the system, change the flake and build your own image.

## How it differs from the other TunaOS bases

This repository builds the other bases from Containerfiles and shared build
scripts. Icefish shares none of that pipeline: the system is in `/nix/store`,
not FHS `/usr`, and there is no package manager in the image. The TunaOS
contract (the brand, `image-info.json`, remora, uupd, Flatpak) is in
[`modules/icefish-base.nix`](https://github.com/tuna-os/tunaOS/blob/main/icefish/modules/icefish-base.nix), and the pins for remora
and uupd match tunaOS's.

Icefish does not have `rpak` yet. The runtime
desktop contract reports `rpak unsupported` on it and does not fail for that.

## Install

From a Linux machine with rootful podman, onto a disk you want to **erase**.
The image has no `/usr/bin`: bootc and its tools are in the NixOS system
closure that the image's `Cmd` names, so the command looks that up first.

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

Why each part is there:

- `HOME`: the image ships no `/etc/passwd`, so the container cannot look it up.
- `PATH`: bootc runs `cp` and other tools by name. The image's own profile
  comes first. The host directories follow because bootc re-executes parts
  of the install in the host's mount namespace, where `/nix/store` does not
  exist.
- `$SYS/sw/bin/bootc` by absolute path: the same re-exec needs it.
- To install to a file instead of a disk, add `-v /var/tmp:/var/tmp` and use
  `--generic-image --via-loopback /var/tmp/icefish.img` in place of
  `--wipe /dev/sdX`.

On first boot, before the login screen starts, every image asks on the
console (tty1) for a user name and password. That account is an
administrator (group `wheel`). The login screen then starts. The prompt does
not appear when the image already has a user (UID 1000 or higher), for
example one you declare in your own flake.

## Build

Run these commands from the root of the tunaOS repository, where
`flake.nix` is.

```sh
nix build .#gnome-image                              # OCI layout in ./result
nix build -L .#checks.x86_64-linux.gnome-install-boot  # install + boot VM test (needs KVM)
skopeo copy oci:result:latest containers-storage:localhost/icefish:gnome
```

## Verify

```sh
cosign verify ghcr.io/tuna-os/icefish:gnome \
  --certificate-identity-regexp 'https://github.com/tuna-os/tunaOS/.github/workflows/build-icefish.yml@refs/heads/main' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

Images signed before the move have the identity
`https://github.com/tuna-os/icefish/.github/workflows/build.yml@refs/heads/main`.

## Layout

| Path | Contents |
|---|---|
| [`../flake.nix`](https://github.com/tuna-os/tunaOS/blob/main/flake.nix) | The flake. It reads the flavors and the installer pins from [`tunaos.toml`](https://github.com/tuna-os/tunaOS/blob/main/tunaos.toml). |
| `modules/` | The NixOS modules: the TunaOS contract and one module for each desktop. |
| `pkgs/` | remora, uupd, fishermand, gnome-setup and the installer medium payload. |
| `tests/` | The two VM tests of each flavor. |
| `patches/` | The patch to nixos-bootc. |
| `ci/` | The niri GPU job of the workflow. |

The flavors are `base` and the `desktops` of the `[[sibling_images]]` record
with `id = "icefish"` in `tunaos.toml`, in lowercase. To add a desktop, add
its module in `modules/desktops/` and its entry in `known` in `flake.nix`,
then add the desktop to that record.

## License

The files in this directory are under the MIT license ([`LICENSE`](https://github.com/tuna-os/tunaOS/blob/main/icefish/LICENSE)).
Built on [nixos-bootc](https://github.com/yeetypete/nixos-bootc) (MIT).
`vendor/verify-desktop-experience.sh` is a copy of
[`build_scripts/checks/verify-desktop-experience.sh`](https://github.com/tuna-os/tunaOS/blob/main/build_scripts/checks/verify-desktop-experience.sh).
