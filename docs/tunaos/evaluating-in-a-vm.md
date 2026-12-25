---
title: Run TunaOS in a virtual machine
sidebar_label: Try TunaOS in a VM
description: Install TunaOS in a virtual machine to try it. Nothing on your computer changes.
---

The lowest-friction way to try TunaOS is a virtual machine. Nothing touches your
existing disk, you can snapshot before every experiment, and undoing the whole
thing is deleting one file.

This guide takes about 15–20 minutes end to end, most of it waiting for the ISO
to download or build.

## Why a VM first

TunaOS is a [bootc](./bootc-usage.md) system: the OS ships as a container image
and updates are atomic. That makes it *easier* to try than a traditional distro,
but installing to real hardware still means repartitioning a disk. A VM avoids
that entirely:

- **No repartitioning.** The virtual disk is a file in your home directory.
- **Snapshots.** Take one after first boot, then experiment with layering,
  updates and rollback knowing you can return to a known-good state in seconds.
- **Parallel evaluation.** Run Albacore and Bonito side by side and compare.
- **Disposable.** Deleting the VM removes every trace.

If you decide to install on real hardware afterwards, see
[Download and install](/download).

## 1. Pick an image and get its ISO

TunaOS has no prebuilt ISOs to download. You build the ISO from the current
image. Open [Download and install](/download#linux), then select
**Open the ISO builder** under **Build your own ISO**. The builder runs in your
browser. Select the image, then save the ISO. The
[browser quickstart](../iso-builder/browser-quickstart.md) gives the browser,
memory and disk requirements.

If you do not know which image to try,
[download the Dakota ISO](https://projectbluefin.dev/dakota-live-latest.iso).
[Dakota](/dakota) is the image we recommend. It is a Project Bluefin image, so
you do not need the ISO builder for it. If you want a regular TunaOS image, build
Bonito with the Tuna desktop (`ghcr.io/tuna-os/bonito:tuna`). For other choices,
read
[Getting started](../getting-started.md#1-choose-your-variant-and-desktop).

If you installed Bonito, you can switch to another desktop with
[bootc-migrate](/docs/bootc-migrate), for example
`sudo bootc-migrate --target-image ghcr.io/tuna-os/bonito:kde`. If you installed
Dakota, do not switch it to a regular image. Install that image in a new VM.

## 2. VM specifications

From [System Requirements](../system-requirements.md):

| | Memory | Disk |
| --- | --- | --- |
| **Minimum** | 4 GB | 25 GB |
| **Recommended** | 8 GB | 50 GB |

Two things worth setting above the minimum:

- **Disk.** A base installation is ~15–20 GB and roughly 25–30 GB once you add
  applications, so a 25 GB disk is genuinely minimal. Use 50 GB if you can —
  qcow2 images are sparse, so an unused 50 GB disk does not occupy 50 GB on your
  host.
- **CPU.** Give it 2+ cores. The installer and the first `bootc upgrade` are
  both noticeably faster.

Enable **EFI/UEFI firmware**. TunaOS images are built for UEFI boot; a VM left on
the legacy BIOS default will not boot the installer.

## 3. QEMU/KVM with virt-manager

`virt-manager` is the graphical route and the one to use if you have not done
this before.

1. Install it. On a Fedora-family host:

   ```bash
   sudo dnf install virt-manager
   ```

   On a Debian-family host:

   ```bash
   sudo apt install virt-manager
   ```

2. Launch **Virtual Machine Manager** and choose
   **File → New Virtual Machine**.
3. Select **Local install media (ISO image or CDROM)** and point it at the ISO
   you saved.
4. Set memory and CPUs (8192 MB, 2 cores).
5. Set the disk size (50 GB).
6. On the final screen, tick **Customize configuration before install**, then in
   **Overview** set **Firmware** to **UEFI**. Apply, then **Begin Installation**.

## 4. QEMU from the command line

If you would rather not install virt-manager, `qemu-system-x86_64` is enough.

Set the two firmware paths for your host. These are the Debian and Ubuntu
paths; the notes below give the Fedora ones:

```bash
OVMF_CODE=/usr/share/OVMF/OVMF_CODE_4M.fd
OVMF_VARS_TEMPLATE=/usr/share/OVMF/OVMF_VARS_4M.fd
```

Create the disk and the VM's own copy of the firmware settings once:

```bash
qemu-img create -f qcow2 tunaos.qcow2 50G
cp "$OVMF_VARS_TEMPLATE" tunaos-vars.fd
```

Boot the installer. Replace `tunaos.iso` with the name of the ISO that you
saved:

```bash
qemu-system-x86_64 \
  -enable-kvm \
  -cpu host \
  -m 8192 \
  -smp 2 \
  -drive if=pflash,format=raw,readonly=on,file="$OVMF_CODE" \
  -drive if=pflash,format=raw,file=tunaos-vars.fd \
  -drive file=tunaos.qcow2,format=qcow2,if=virtio \
  -cdrom tunaos.iso \
  -boot d \
  -device virtio-vga-gl -display gtk,gl=on \
  -netdev user,id=net0 -device virtio-net-pci,netdev=net0
```

Notes on the flags that matter:

- `-enable-kvm` is what makes this usable rather than glacial. It needs
  `/dev/kvm`; add yourself to the `kvm` group if you get a permissions error.
- `-cpu host` gives the VM the features of your real processor. QEMU's default
  processor model leaves out features that some images need. It works only with
  KVM.
- The two `if=pflash` drives are OVMF, the UEFI firmware. The CODE file is the
  firmware itself and stays read-only. The VARS file holds the VM's boot
  entries, so each VM needs its own writable copy.
- The firmware paths differ by host. On Fedora, use
  `/usr/share/edk2/ovmf/OVMF_CODE.fd` and `/usr/share/edk2/ovmf/OVMF_VARS.fd`.
  Always take both files from the same pair. Install the `ovmf` (or `edk2-ovmf`)
  package if they are missing.
- `virtio` for disk and network is markedly faster than the emulated defaults.
- `-device virtio-vga-gl -display gtk,gl=on` gives accelerated graphics, which the
  desktop appreciates. Drop both if your host lacks the support.

After the install finishes, drop `-cdrom` and `-boot d` to boot from the disk.
Keep both firmware drives, and do not copy the VARS template again.

## 5. First boot

Run through the installer, reboot, and complete the desktop's initial
setup.

Once you are at a desktop, take a snapshot before doing anything else — this is
the state you will want to come back to:

```bash
# virt-manager: Manage snapshots → +
# CLI, with the VM shut down:
qemu-img snapshot -c clean-install tunaos.qcow2
```

Then confirm the system is what you expect:

```bash
bootc status
```

That prints the container image the system is booted from, which is the thing
that makes this a bootc system rather than a package-managed one.

## 6. What to try next

With a snapshot in hand, the interesting parts are cheap to explore:

- **Update** with `bootc upgrade`, then **roll back** with `bootc rollback` and
  watch the previous image come back intact. [bootc usage](./bootc-usage.md) has
  the commands.
- **Add a package** on a regular TunaOS image. You
  [build your own image](../layering.md) with the package in it, then switch to
  that image.
- **Switch** a regular TunaOS image to another desktop with `bootc switch`.
  Before you move to another variant, read the
  [bootc-migrate guide](../bootc-migrate/index.md).

If TunaOS suits you, [Download and install](/download) covers real hardware,
and [System Requirements](../system-requirements.md) has the full compatibility
detail.

## Other hypervisors

VMware, VirtualBox and Parallels are all supported — see
[System Requirements](../system-requirements.md). The specifications above apply
to any of them; the one setting to check in each is that the VM is set to
**UEFI** rather than legacy BIOS firmware.
