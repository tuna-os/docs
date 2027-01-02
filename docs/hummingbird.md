---
sidebar_position: 11
---

# Hummingbird (Fedora Hummingbird)

**Based on:** [Fedora Hummingbird](https://fedoraproject.org), a Fedora base built for containers

**Status:** Experimental

Hummingbird is the TunaOS variant built on Fedora Hummingbird. It is a place to
test that base. Expect rough edges, and keep a backup before you update.

## Images

Each desktop is a separate image tag:

| Desktop | Image |
| --- | --- |
| Base (no desktop) | `ghcr.io/tuna-os/hummingbird:base` |
| GNOME | `ghcr.io/tuna-os/hummingbird:gnome` |
| COSMIC | `ghcr.io/tuna-os/hummingbird:cosmic` |
| Tuna (TunaOS-branded GNOME) | `ghcr.io/tuna-os/hummingbird:tuna` |

## Root filesystem

The root filesystem is the way files are stored on the main partition of the
disk. The installer reads it from the build.

| Image | Root filesystem |
| --- | --- |
| `hummingbird:cosmic` (amd64) | btrfs |
| `hummingbird:tuna` | xfs. It stays on xfs, and its encrypted-disk test is off (`luks_e2e = false`). |

The other Hummingbird images are not covered by the btrfs test below.
[tuna-os/tunaOS#6446](https://github.com/tuna-os/tunaos/pull/6446) made btrfs
the default for `hummingbird:cosmic`.

## Installer test status

The installer test has seven stages. The grid on
[How we test the install](validation.mdx#current-status) shows the newest
result for each Hummingbird desktop. Each mark links to its run.

A separate test checked btrfs on an encrypted disk (LUKS). It is not the
seven-stage installer test.

| Cell | btrfs on an encrypted disk | Run |
| --- | --- | --- |
| `hummingbird:cosmic` (amd64) | proven, on a development ISO only | [52629199819](https://github.com/tuna-os/tunaos/actions/runs/52629199819) |

### Run 52629199819

- **Run:** `luks-e2e.yml` run
  [52629199819](https://github.com/tuna-os/tunaos/actions/runs/52629199819) on
  tuna-os/tunaOS, 2026-12-29. It ran on `main` at commit `116b0e37f` with
  `allow_btrfs=true`.
- **Image:** the run built a development ISO (an install disk file). It did not
  use a promoted (released) image.
- **Proven:** the installer ran `mkfs.btrfs` (`btrfs-progs v7.3`). The
  installed system started with `/sysroot` on btrfs. The desktop checks on the
  installed system and the pixel gate passed.

The source for these facts is `docs/WHAT-WE-CAN-PROVE.md` in
[tuna-os/tunaOS](https://github.com/tuna-os/tunaOS).

### What is not proven

- **Promoted image.** The run used a development ISO. The promoted
  `hummingbird:cosmic` image is unproven.
- **TPM unlock.** After the install, the LUKS header had no `systemd-tpm2`
  entry. `fisherman-tpm2-enroll.service` finished on the first boot. Unlocking
  with the computer's security chip (TPM) is unproven.
- **arm64.** This run covers amd64 only. btrfs on arm64 (ARM computers) is
  unproven.
- **The screen.** The run had no virgl (a virtual GPU), so the installer and a
  logged-in desktop were not seen on screen. The live picture shows the
  wallpaper. The installed picture shows the login screen with `liveuser`.
- **Live image warnings.** The live-image smoke check warned that
  `cosmic-store` and `cosmic-edit` are missing, and that
  `bootloader-update.service` failed.

## Install

To install Hummingbird on a PC, go to [Download TunaOS](/download). That page
gives you the installer and the steps for your computer. Read the test status
above first.

## Community Support

- **TunaOS**: [Matrix Chat](https://matrix.to/#/%23tunaos:reilly.asia)
