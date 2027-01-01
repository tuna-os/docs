---
sidebar_position: 5
title: Ohio, Brussels, Tromsø, Athens and Icefish
sidebar_label: Sibling images
description: The sibling desktop images of TunaOS, and what is true of each one today.
---

# Ohio, Brussels, Tromsø, Athens and Icefish

Five TunaOS images are not bootc images from a Fedora, Ubuntu or Arch base.
We call them siblings. They test the same claim as the other images: the base
should not change what you get. BuildStream builds four of them on GNOME OS or
[freedesktop-sdk](https://freedesktop-sdk.io/). Nix builds Icefish from
[NixOS](https://nixos.org/).

The BuildStream images, with [Dakota](/dakota) from Project Bluefin, are the
flagship of TunaOS. The flagship is where the project is going. It does not mean
that every image is ready: read the table.

A sibling must meet the same standard as every other desktop. See
[How we test the install](validation.mdx). The Ohio row and the
Brussels and Tromsø test results say what is true on 2026-12-22. The other rows
are older. `Unproven` means that no run on a current image shows it.

| Image | Desktop | Recommended for | Public image | Signed | Installer test |
| --- | --- | --- | --- | --- | --- |
| Ohio | Tuna | Tuna | Yes, alpha | Yes | All 7 stages pass on USB and CD in run [50838111534](https://github.com/tuna-os/tunaOS/actions/runs/50838111534). |
| Brussels | XFCE on Wayland | XFCE | Yes, alpha | Yes | All 7 stages pass on USB and CD in run [50838111534](https://github.com/tuna-os/tunaOS/actions/runs/50838111534). |
| Tromsø | KDE Plasma 6 | KDE Plasma | Yes, alpha | Yes | All 7 stages pass on USB and CD in run [51103135224](https://github.com/tuna-os/tromso/actions/runs/51103135224). |
| Athens | Pantheon | - | No | No | Unproven: no run |
| Icefish | GNOME, KDE, COSMIC, niri, XFCE | - | Yes, but see below | Yes | Unproven: no installer medium |

[Choosing your variant](choosing-a-variant.md) gives the image we recommend for
every desktop.

## Ohio

Ohio is [Dakota](/dakota) with Tuna Desktop in place of GNOME Shell. It is the
image we recommend for the Tuna desktop. It is an alpha: use a virtual machine
or a computer you can reinstall.

- **Get it.** [Download the Ohio installer
  image](https://iso.tunaos.org/?image=ghcr.io/tuna-os/ohio:stable) and write it
  to a USB stick. Escape Hatch can also make an Ohio USB stick.
  [Get Ohio](/download#ohio) has the other ways.
- **Image.** `ghcr.io/tuna-os/ohio:stable`, or `ohio:testing` for the daily
  build. It is for `x86_64` computers. The signed installer images are at
  `ghcr.io/tuna-os/ohio-installer`.
- **Install test.** Nightly run
  [50838111534](https://github.com/tuna-os/tunaOS/actions/runs/50838111534),
  USB and CD. All seven stages pass, with a real switch and rollback. The grid
  on [How we test the install](validation.mdx) has no Ohio row yet.
- **Regular image.** [Bonito](bonito.md) also has the Tuna desktop.

More: [Ohio docs](/docs/ohio).

## Brussels

Brussels is XFCE on Wayland, with the `xfwl4` compositor. It is the image we
recommend for XFCE. It is an alpha: use a virtual machine or a computer you can
reinstall. It is XFCE only. It has one session and no preset user. It uses a
GNOME OS runtime.

- **Get it.** [Get Brussels](/download#brussels) has the commands and the ISO
  link.
- **Image.** `ghcr.io/tuna-os/brussels:latest`. An anonymous pull works. The
  digest we checked on 2026-12-22 is `sha256:0001beb665eb`, and `cosign verify`
  passed.
- **Install test with a TPM.** Run
  [50838111534](https://github.com/tuna-os/tunaOS/actions/runs/50838111534),
  USB and CD. All seven stages pass, with the switch and rollback of stage 7.
- **Install test without a TPM.** Run
  [46278794214](https://github.com/tuna-os/tunaOS/actions/runs/46278794214).
  Stage 4 fails. The log ties the fault to a known bug in the XFCE installer
  screens
  ([installer#488](https://github.com/tuna-os/installer/pull/488)). On
  2026-11-29 nobody had fixed it.
- **Passwords.** In the image of 2026-12-22, `root` is locked and `sudo` asks for
  your password. In older images `root` had an empty password, and `sudo` did
  not ask.
- **Before you update an older install.** The update locks `root`. If you
  installed from an ISO, `root` can be the only account. Before you update, set
  a password with `sudo passwd root`, or add a user who can use `sudo`. If you
  do neither, the update can lock you out.
- **Name.** The installer window says "GNOME OS 50". It reads the
  `os-release` of the base. A fix is a draft in the Brussels repository. Nobody
  has built it.
- **Hardware.** The `xfwl4` compositor needs a render node. A virtual machine
  needs a virtual GPU with 3D. On a real computer, any GPU has one.
- **Boot gate.** The Brussels CI does not boot the image before it publishes
  `latest`. See [tunaOS#5087](https://github.com/tuna-os/tunaOS/issues/5087).

More: [Brussels docs](/docs/brussels).

## Tromsø

Tromsø is KDE Plasma 6 on freedesktop-sdk. It is the image we recommend for KDE
Plasma. It is an alpha: use a virtual machine or a computer you can reinstall.

- **Get it.** [Get Tromsø](/download#tromso) has the commands and the ISO link.
- **Image.** `ghcr.io/tuna-os/tromso:latest`. The newest one is from
  2026-12-17, `sha256:176cf968442c`. `cosign verify` passed on 2026-12-22.
- **Secure Boot.** Unproven. The image we read on 2026-11-26 had no signed
  systemd-boot. We have not read a newer one.
- **Installer test.** Run
  [51103135224](https://github.com/tuna-os/tromso/actions/runs/51103135224),
  USB and CD. All seven stages pass, with the switch and rollback of stage 7.
- **Signed installer image.** The signed installer images are at
  `ghcr.io/tuna-os/tromso-installer`. That run published the one of 2026-12-22,
  and `cosign verify` passed.
- **Known fault in older installers.** Two parts of the system could unlock an
  encrypted disk under different names. After an update, the computer could then
  stop at the disk passphrase. The installer image of 2026-12-22 has the fix
  ([tunaOS#5795](https://github.com/tuna-os/tunaOS/pull/5795)). The one of
  2026-12-12 does not. Do not encrypt the disk with that one.

More: [Tromsø docs](/docs/tromso).

## Athens

Athens is Pantheon on a GNOME OS runtime. It is experimental.

- **Image.** Athens has no public image. You can build it on your own computer.
- **Installer test.** None. We have not declared a cell.
- **Next step.** An image build and a boot gate. See
  [tuna-os/athens#12](https://github.com/tuna-os/athens/issues/12) and
  [tunaOS#5129](https://github.com/tuna-os/tunaOS/issues/5129).

More: [Athens docs](/docs/athens).

## Icefish

Icefish is NixOS as a bootc image. Nix builds one image for each desktop. It
is experimental.

- **Image.** `ghcr.io/tuna-os/icefish:<desktop>`. CI builds and signs images
  for 64-bit Intel and AMD PCs only. See the [image tags](/docs/icefish)
  and the [platform coverage matrix](https://github.com/tuna-os/tunaOS/blob/main/ROADMAP.md#platform-coverage-matrix).
- **Do not install the images from 2026-12-01.** They do not boot in a
  virtual machine with a virtio disk. The fix is in
  [tunaOS#5358](https://github.com/tuna-os/tunaOS/pull/5358). The next build
  replaces them.
- **Tests.** The CI installs each image on an empty disk and starts it. Then
  it restarts the machine and checks that your files and accounts stay.
  GNOME, KDE, COSMIC and XFCE show a desktop. niri starts, but it shows
  nothing on a virtual GPU without 3D.
- **First account.** On the first start, the computer asks for a user name
  and a password in a text screen. Then the login screen opens.
- **Security module.** The GNOME image has AppArmor, which limits what a
  program can do. Two profiles are in enforce mode: one for the installer
  daemon (`fishermand`) and one for the installer screens (`gnome-setup`). The
  install-boot gate for them is proven in run
  [51032076295](https://github.com/tuna-os/tunaOS/actions/runs/51032076295).
  Not run: a stage 6 installer test that records the `mac` field, and a full
  install through the installer screens under the profiles. The other Icefish
  images have no security module.
- **Not done.** There is no ISO and no installer yet. If an update fails,
  the computer does not go back to the last image by itself. See
  [tunaOS#5246](https://github.com/tuna-os/tunaOS/issues/5246).

More: [Icefish docs](/docs/icefish).

## Dakota

Dakota is a related image. It is Bluefin on GNOME OS, and the image we
recommend for GNOME. The Bluefin project owns it. TunaOS does not test it.
See [Dakota](/docs/dakota).

## Where the facts come from

The table and the run ids come from three places. One is the grid on
[How we test the install](validation.mdx). One is the status table in
[retire-path.md](https://github.com/tuna-os/tunaOS/blob/main/installer-medium/docs/retire-path.md).
The last is the run log of the installer program. A sibling can
change before this page does. A sync copies the Brussels pages under `/docs/brussels`
from its repository. Fix them there.
