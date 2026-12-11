---
sidebar_position: 3
title: "iso"
---

`just iso` builds a live ISO of your image. Boot it from a USB stick to get
a desktop session with an installer. Systems installed from it get updates
from your image on GHCR.

This is [Dakota's live ISO](https://github.com/projectbluefin/dakota/blob/main/docs/live-iso.md).
The build script, installer and tools come from `dakota.bst:iso/tools.bst`,
which is in Bluefin's cache, so there's nothing to build.

## What you need

- podman, [just](https://github.com/casey/just) and skopeo.
- About 30 GB of free disk space while the ISO builds.
- To test the ISO: `qemu-system-x86_64`, the UEFI firmware (`edk2-ovmf` on
  Fedora, `ovmf` on Debian and Ubuntu) and KVM. `swtpm` is optional.
- A published image (`ghcr.io/<owner>/<image>:latest`, after the first
  **Build the image** run). Make the package public, or log in first:

  ```sh
  skopeo login ghcr.io
  ```

## Build the ISO

```sh
just iso
```

It reads the image name from `IMAGE_REF` in `elements/custom/os-release.bst`
(which `scripts/setup.sh` filled in). The output goes to `.build-iso/`:

```
.build-iso/<image>-live.iso            the ISO, about 5 GB
.build-iso/<image>-live.iso-CHECKSUM   SHA-256 sum
.build-iso/<image>-live.json           image ID, digest and update reference
```

The first run downloads about 2 GB of tools into `~/.cache/buildstream`. A
build takes about 15 minutes.

### Other images

`just iso IMAGE ORIGIN` builds an ISO of any image:

- `IMAGE`: what goes on the ISO, in any form skopeo understands, e.g.
  `docker://ghcr.io/<owner>/<image>@sha256:...`.
- `ORIGIN`: where installed systems get updates, as `registry/name:tag`.

```sh
just iso docker://ghcr.io/<owner>/<image>:testing ghcr.io/<owner>/<image>:testing
```

### An image you built yourself

```sh
just build
just iso-local
```

Installed systems still update from `ghcr.io/<owner>/<image>:latest`.

## Test the ISO

Boot the ISO headless in QEMU and wait (up to ten minutes) for the desktop
to come up. Prints `PASS` or `FAIL`. Needs KVM:

```sh
just iso-test
```

The serial log goes to `.build-iso/serial.log`.

To try the installer in a QEMU window:

```sh
just boot-iso
```

The VM has an empty 64 GB disk (`.build-iso/disk.qcow2`). Install to it,
close the window, and run `just boot-iso` again to boot the installed
system. If `swtpm` is installed, the VM gets a TPM and the installer can
encrypt the disk.

On a headless machine, use VNC (port 5900):

```sh
just iso_display=vnc=:0 boot-iso
```

To start over with an empty disk, or clean everything up:

```sh
just clean-iso
```

## Write the ISO to a USB stick

Write the ISO to the whole device, not a partition. This erases the stick.

```sh
lsblk                                   # find the stick, for example /dev/sdX
sudo dd if=.build-iso/<image>-live.iso of=/dev/sdX bs=4M status=progress oflag=direct
sync
```

Fedora Media Writer, GNOME Disks ("Restore Disk Image") and Ventoy work too.
Boot from the stick in UEFI mode.

## How the installer works

The live session runs your image with the user `live`, and the installer
opens automatically.

- **Try** closes the installer. "Install" in the app grid reopens it.
- **Install** wipes the disk you pick and creates one EFI partition and one
  btrfs root. No dual boot, no separate `/home`.
- With a TPM 2.0, the disk is encrypted with LUKS and you get a recovery key
  at the end. Save it. Without a TPM, the disk isn't encrypted.
- You create your account while the system copies to disk.
- Flatpaks download at the end if you're online, otherwise on first boot.
- First boot removes the live user and the installer.

## Updates after the install

Installed systems track `ghcr.io/<owner>/<image>:latest` (the `ORIGIN`).
Check with:

```sh
sudo bootc status
```

Bluefin's updater downloads each new image CI pushes and applies it on the
next boot. To update right away:

```sh
sudo bootc upgrade
```

Installed systems can't download updates from a private GHCR package, so
make it public.

## The ISO in CI

`.github/workflows/build-iso.yml` runs after each successful **Build the
image** on `main`, or by hand from **Actions → Build the live ISO → Run
workflow**. It:

1. resolves the digest of `ghcr.io/<owner>/<image>:latest` and checks its
   keyless signature;
2. runs `just iso` on that digest;
3. runs `just iso-test`, and fails if the desktop doesn't come up;
4. uploads the ISO as the `<image>-live-iso` artifact (kept 14 days);
5. pushes it to `ghcr.io/<owner>/<image>/live-iso:latest` plus a date tag
   (automatically after a build, or by hand with **Push the ISO to GHCR**
   checked).

Download it with [oras](https://oras.land):

```sh
oras pull ghcr.io/<owner>/<image>/live-iso:latest
```

Like the image, the `live-iso` package starts out private.

### Size limits

The ISO is about 5 GB.

| Where | Limit | Fits? |
| --- | --- | --- |
| Actions artifact, public repository | no size limit; kept up to 90 days | yes |
| Actions artifact, private repository on the Free plan | 500 MB of storage for artifacts and packages | no |
| Release asset | each file under 2 GiB | no |
| GHCR | 10 GB for each layer | yes |

The workflow runs on one free `ubuntu-24.04` runner and takes about 30
minutes.

## Limits

- The installer and live session come from Bluefin, so some text says
  "Bluefin" (e.g. "Install Bluefin"). Changing that means a change upstream
  in [projectbluefin/dakota](https://github.com/projectbluefin/dakota).
- x86_64 and UEFI only.
- The ISO tools update along with Bluefin when you run `just update-dakota`.
- The image must be Dakota-based: the build needs its kernel, initramfs,
  systemd-boot and bootc.

## Other ways to install

- **Switch an existing bootc system:**

  ```sh
  sudo bootc switch ghcr.io/<owner>/<image>:latest
  ```

- **Make a VM disk image** with [bcvk](https://github.com/bootc-dev/bcvk) or
  `bootc install to-disk` (see Dakota's `just generate-bootable-image`).
