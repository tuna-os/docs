---
sidebar_position: 4
title: "Apple Silicon (Aurora Silicon)"
---

`-o arch aarch64 -o aurora true` builds Ohio for Apple Silicon Macs with the
[Aurora Silicon](https://github.com/aurora-silicon) stack. The option defaults
to off, and other builds have the same element keys as without it. A manual run
of the `Aurora image` workflow publishes the unsigned, untested
`ghcr.io/tuna-os/ohio:aurora-experimental`. No stream or release has it.

```sh
BST_FLAGS="-o arch aarch64 -o aurora true" just bst build oci/bluefin.bst
```

## Elements

| Element | Provides |
| --- | --- |
| `aurora/linux.bst` | Kernel, modules, device trees, built with LLVM and Rust (uses `aurora/bindgen.bst`) |
| `aurora/mesa.bst`, `aurora/mesa-default.bst` | Mesa with the `aurora` (AGX) Gallium and Vulkan drivers in `GL/default` |
| `aurora/aura.bst`, `aurora/uboot.bst` | `/usr/lib/aurora-boot/aura.bin` and `u-boot-nodtb.bin` |
| `aurora/update-aura.bst` | Aurora's `update-aura` and the front that reads a bootc system, run at each boot |
| `aurora/boot-chain.bst` | The three above |
| `aurora/firmware.bst` | Extracts the Mac's own firmware from the ESP at boot; driver blacklist and kernel argument |
| `aurora/initramfs-module.bst` | The `generate-initramfs` module for the above and Apple storage, keyboard and display |
| `aurora/system.bst` | What an image adds to its package list: firmware and boot chain |
| `aurora/initramfs-deps.bst` | gnome-build-meta's initramfs stack plus the module |

All sources are pinned to commits. The kernel, Mesa, aura and U-Boot commits are
a set that Aurora ships together; move them together. Kernel configuration is
alarm-aurora's, plus the kernel's `asahi.config`, plus
`files/aurora/linux/ohio.config`.

## Installing

The image is not an installer. Stage 1 and the partition layout come from
Aurora's installer, run from macOS. `bootc` then has to install onto the Linux
partition while keeping the Aurora ESP, `vendorfw/` included.

## Updating boot.bin

Stage 2 (`m1n1/boot.bin`: aura, the kernel's device trees and U-Boot) follows
the image. At each boot `aurora-stage2-commit.service` commits a pending trial
and then runs `update-aura` from the deployment that booted. `update-aura` is
Aurora's own updater with every one of its checks: trial boot, device-tree ABI,
aura and U-Boot downgrades, atomic replacement. The front in
`files/aurora/bootbin` only changes what it reads, one kernel per bootc
deployment (composefs or ostree), and adds refusals. It never creates a
`boot.bin`; Aurora's installer does that.

```sh
sudo update-aura            # the same run, by hand
sudo update-aura --check
```

When the updater refuses (`journalctl -u aurora-stage2-commit`), the old
`boot.bin` stays. One case is expected: the ESP holds an aura or a U-Boot newer
than the image's, until the image catches up.

`aurora/update-aura.bst` takes the updater from Aurora's package, pinned by
digest. Bump it with `aurora/aura.bst` and `aurora/uboot.bst` from one release.

## Using it from another image repository

Project options and junction overrides do not carry across a junction, so copy
`elements/aurora/`, `files/aurora/`, `patches/aurora/` and
`core/sandbox-tools.bst` (if the repository has none) and add:

1. The `aurora` option and its assertions from `project.conf`.
2. In the freedesktop-sdk junction, under `aurora`:
   `components/linux.bst: aurora/linux.bst` and, so that Mesa is replaced,
   `vm/mesa-default.bst: aurora/mesa-default.bst`. A repository without
   `core/mesa-default.bst` also needs that file's variables, which
   `aurora/mesa-default.bst` already contains.
3. In the gnome-build-meta junction, under `aurora`:
   `oci/initramfs/deps.bst: aurora/initramfs-deps.bst`. Regenerate the list in
   that file from the repository's own gnome-build-meta ref.
4. `aurora/system.bst` in the image's package stack, under `aurora`.
5. The `github_files` and `crates` source aliases.

The initramfs module needs gnome-build-meta's `generate-initramfs`; an image
with its own initramfs generator has to install the same files itself.

## Not proven

Nothing here has booted on a Mac. CI builds the parts on arm64 and checks the
initramfs contents; it does not test hardware, Stage 2, the firmware handoff, or
the GPU driver. No `boot.bin` written by this image's updater has booted a Mac.

## Full image

`.github/workflows/aurora-image.yml` builds the whole image on arm64 and runs
`scripts/check-aurora-image.py` on it (kernel, Mesa driver, boot chain,
firmware handoff, initramfs). It publishes no image; it saves BuildStream
artifacts to GHCR so that a re-run resumes.
