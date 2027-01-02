---
sidebar_position: 9
---

# Marlin (Arch Linux)

:::tip[Visual overview]
Prefer a visual tour? See the **[Marlin overview →](/variants#marlin)** start page.
:::

**Based on:** [Arch Linux](https://archlinux.org/) (continuous updates, no fixed releases)

**Status:** Beta

Marlin is the TunaOS variant that follows Arch Linux, which updates
continuously and has no fixed releases. Arch ships upstream packages with
almost no delay, so Marlin has the newest GNOME, KDE Plasma, and kernel
builds in the catalog. In exchange, it does not give the stability guarantees
of the Enterprise Linux variants (Albacore and Yellowfin). Arch has no bootc
package yet, so Marlin builds bootc from source in the image.

## Who it's for

Marlin is for Arch users who want the newest packages. It is a good pick for power users who want updates often. Start here if you want the latest GNOME and kernel with no wait.

## Why choose this variant

- Follows Arch Linux, so packages arrive with no delay.
- The newest GNOME, KDE, and kernel in the catalog.
- Choose this over stable variants when you want everything new. It is Beta, so keep a backup before you update.

To see every variant side by side, read [Choose a variant](./choosing-a-variant).

## Features

- **Continuous updates**: Marlin gets new Arch packages with no backport delay.
- **Baked-in Homebrew**: Access thousands of CLI tools and fonts immediately.
- **CachyOS kernel overlay**: Optional `-cachyos` flavors add the
  performance-tuned CachyOS kernel on top of the standard Arch base.
- **NVIDIA support**: `-nvidia` flavors add `nvidia-open-dkms` via pacman +
  dkms (Arch has no akmods/RPM equivalent).

## Images

Each desktop is a separate image tag:

| Desktop | Image |
| --- | --- |
| GNOME | `ghcr.io/tuna-os/marlin:gnome` |
| KDE Plasma | `ghcr.io/tuna-os/marlin:kde` |
| COSMIC | `ghcr.io/tuna-os/marlin:cosmic` |
| Niri | `ghcr.io/tuna-os/marlin:niri` |
| XFCE | `ghcr.io/tuna-os/marlin:xfce` |
| Tuna (TunaOS-branded GNOME) | `ghcr.io/tuna-os/marlin:tuna` |

Add `-cachyos` to a desktop tag for the CachyOS kernel, for example
`:gnome-cachyos`. Add `-nvidia` for the NVIDIA drivers and CUDA, for example
`:gnome-nvidia`.

:::note[Apple Silicon]
TunaOS publishes a `gnome-asahi` image, but it is **not** a supported way to
run Marlin on Apple Silicon. The upstream `asahi-alarm` kernel package gives
only 5 device trees and no GPU driver module. So the image does not boot on
Apple Silicon
([tuna-os#911](https://github.com/tuna-os/tunaOS/issues/911)). TunaOS is
not available for Apple Silicon Macs yet: see
[Apple Silicon Macs](apple-silicon.md).
:::

## Installer test status

Marlin is the Arch test of the claim that the base does not matter.
The installer test has seven stages. The grid on
[How we test the install](validation.mdx#current-status) shows the newest
result for each Marlin desktop. Each mark links to its run.

### Pantheon on a Btrfs disk

Btrfs is a way to lay out files on a disk. In this test, the install runs from
a Btrfs "seed" (a copy of the install USB stick that cannot change). The
computer does not restart to install. systemd-boot is the program that starts
the system. composefs is how the system files are stored on the disk.

`marlin:pantheon` is proven for this install with systemd-boot and composefs.
The run is
[53300551743](https://github.com/tuna-os/tunaOS/actions/runs/53300551743)
(2027-01-02, lane `btrfs_migrate`). It started from a USB stick in a virtual
machine with a TPM (a security chip) and with Secure Boot off. Our installer,
`fishermand`, created the account `tester`. The installed image is
`sha256:def40710ecc4`.

The TPM part is narrow. In this run, the disk opened with no passphrase
prompt, and the record says `tpm-unlock` passed. That is one run of one cell
(`marlin:pantheon`, this install). It does not show that TPM unlock works on
other Marlin desktops or on other ways to install. See
[Known limitations](#known-limitations) for the open problem.

These steps passed. Each name is one step of the test:

- `seed-sprout`: the seed is ready to install from.
- `seed-migrate`: the install moves to the target disk.
- `seed-reboot`: the computer restarts from the installed disk.
- `seed-switch-rollback`: the computer switches to a new image, then goes back
  to the old one.
- `seed-upgrade-rollback`: the same check for an upgrade.

Other results:

- `live-left` was empty. It lists what is left of the live session.
  `medium-live-undo` removed
  `/etc/lightdm/lightdm.conf.d/90-medium-live-autologin.conf` and `liveuser`.
- An agent opened the `seed-reboot` picture and the ones after it. They show
  the LightDM login screen (the screen where you type your name and password)
  for "Tester". They do not show first-time setup or an automatic login.

These are unproven or not run:

- A login at the login screen.
- Secure Boot on.
- The CD lane (the same test from a CD).
- `bootc upgrade` (the command that updates the system image). Its record
  shows `unsupported transport "oci"` for the local image reference.
- A person opening the pictures.

The earlier run
[53196253939](https://github.com/tuna-os/tunaOS/actions/runs/53196253939)
does not count as proof. It made no account and its frames were stale.

The sources are `docs/WHAT-WE-CAN-PROVE.md` and
`installer-medium/docs/btrfs-seed-migrate-hook.md` in
[tunaOS](https://github.com/tuna-os/tunaOS). See
[tunaOS#6784](https://github.com/tuna-os/tunaOS/pull/6784),
[tunaOS#6674](https://github.com/tuna-os/tunaOS/issues/6674) and
[tunaOS#6793](https://github.com/tuna-os/tunaOS/issues/6793).

## Install

To install Marlin on a PC, go to [Download TunaOS](/download). That page
gives you the installer and the steps for your computer.

## Switch from another bootc system

If your computer runs a bootc system now, for example Bluefin or a different
TunaOS variant, use [bootc-migrate](/docs/bootc-migrate):

```bash
sudo bootc-migrate --target-image ghcr.io/tuna-os/marlin:gnome
```

Then restart the computer. For a different desktop, change the tag, for
example to `:kde`. Do not use the `:latest` tag.

## Known limitations

- **Disk encryption with TPM2 auto-unlock**: not proven for Marlin in
  general. Arch's `pacman` has no `tpm2-tools` or `tpm2-tss` package, so the
  dracut TPM2 probe finds nothing. See
  [tuna-os#714](https://github.com/tuna-os/tunaOS/issues/714). One run
  reports TPM unlock as passed for `marlin:pantheon` on the Btrfs seed install:
  see [Pantheon on a Btrfs disk](#pantheon-on-a-btrfs-disk). That run does not
  say why it passed while the package gap is open. Other desktops and other
  install paths are unproven.
- **Apple Silicon (`gnome-asahi`)**: see the note above and
  [Apple Silicon Macs](apple-silicon.md).

## Community Support

- **TunaOS**: [Matrix Chat](https://matrix.to/#/%23tunaos:reilly.asia)
- **Arch Linux**: [Arch Linux Forums](https://bbs.archlinux.org/)
- **Bazzite (Universal Blue)**: [Bazzite Discord](https://discord.gg/WEu6BdFEtp)
