---
sidebar_position: 4
title: "iso"
---

After each successful build on `main`, CI makes a live ISO of your image:
boot it from a USB stick to try your image and install it. Installed
computers update from `ghcr.io/<owner>/<image>:latest`.

It's [Dakota's live ISO](https://github.com/projectbluefin/dakota/blob/main/docs/live-iso.md),
so nothing extra gets compiled. x86_64 with UEFI only.

## Get the ISO

Either:

- Open **Actions → Build the live ISO**, pick the newest green run and
  download `<image>-live-iso` under **Artifacts** (kept 14 days; public
  repositories only, because it's about 5 GB), or
- with [oras](https://oras.land):

  ```sh
  oras pull ghcr.io/<owner>/<image>/live-iso:latest
  ```

  If your repository is private, the `live-iso` package is too: run
  `oras login ghcr.io` first.

## Write it to a USB stick

This erases the stick. Write to the whole device, not a partition:

```sh
lsblk                                   # find the stick, for example /dev/sdX
sudo dd if=<image>-live.iso of=/dev/sdX bs=4M status=progress oflag=direct
sync
```

Fedora Media Writer, GNOME Disks (**Restore Disk Image**) and Ventoy work
too. Boot the stick in UEFI mode.

## Install

The installer opens in the live session.

- **Install** wipes the disk you pick: one EFI partition and one btrfs
  root. No dual boot.
- With a TPM 2.0 the disk is encrypted, and you get a recovery key at the
  end. Save it.
- You create your account while it copies. Flatpaks download at the end,
  or on first boot if you're offline.

After the install, `sudo bootc status` shows the image the computer
follows, and `sudo bootc upgrade` updates it right away.

Some text in the live session and installer says "Bluefin". That comes from
Dakota.

## Escape Hatch: a USB stick or a Windows PC

[Escape Hatch](https://github.com/tuna-os/escape-hatch) also installs your
image. It checks that your repository signed the image before it does
anything. The build workflow on `main` signs every image, so you need no
setup. The image must be public.

- **USB stick:** the Escape Hatch helper builds an ISO of your image:

  ```sh
  tunaos-media-helper build --image ghcr.io/<owner>/<image>:latest \
    --signed-by <owner>/<image> --out <image>.iso
  ```

  See the helper's
  [README](https://github.com/tuna-os/escape-hatch/blob/main/helper/README.md).
- **Windows PC:** the Escape Hatch engine moves the PC to your image, from
  the command line. See
  [Custom images on Windows](https://github.com/tuna-os/escape-hatch/blob/main/windows/docs/custom-images.md).

The website at Escape Hatch does not take your own image yet.

## Build it on your own computer

You need podman, [just](https://github.com/casey/just), skopeo and about
30 GB free. Testing needs QEMU, UEFI firmware (`edk2-ovmf` or `ovmf`) and
KVM.

```sh
just iso          # ISO of ghcr.io/<owner>/<image>:latest, into .build-iso/
just iso-test     # boot it in QEMU; prints PASS or FAIL
just boot-iso     # try the installer in a QEMU window (empty 64 GB disk)
just clean-iso    # start over
```

`just build` then `just iso-local` makes an ISO of an image you built
yourself. `just iso IMAGE ORIGIN` makes one of any image, for example:

```sh
just iso docker://ghcr.io/<owner>/<image>:testing ghcr.io/<owner>/<image>:testing
```

`IMAGE` is what goes on the ISO; `ORIGIN` is where installed computers get
updates.
