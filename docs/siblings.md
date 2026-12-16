---
sidebar_position: 5
title: Brussels, Tromsø, Athens and Icefish
sidebar_label: Sibling images
description: The sibling desktop images of TunaOS, and what is true of each one today.
---

# Brussels, Tromsø, Athens and Icefish

Four TunaOS images are not bootc images from a Fedora, Ubuntu or Arch base.
We call them siblings. They test the same claim as the other images: the base
should not change what you get. BuildStream builds three of them on GNOME OS or
[freedesktop-sdk](https://freedesktop-sdk.io/). Nix builds Icefish from
[NixOS](https://nixos.org/).

A sibling must meet the same standard as every other desktop. See
[How we test the install](validation.mdx). The table below says what is true
on 2026-11-29. `Unproven` means that no run on a current image shows it.

| Image | Desktop | Public image | Signed | Installer test |
| --- | --- | --- | --- | --- |
| Brussels | XFCE on Wayland | Yes | Yes | Stages 1 to 6 pass. Stage 7 is not run. |
| Tromsø | KDE Plasma 6 | Yes, but old | Unproven | Unproven: no run |
| Athens | Pantheon | No | No | Unproven: no run |
| Icefish | GNOME, KDE, COSMIC, niri, XFCE | Yes, but see below | Yes | Unproven: no installer medium |

## Brussels

Brussels is XFCE on Wayland, with the `xfwl4` compositor. It is XFCE only. It
has one session and no preset user. It uses a GNOME OS runtime.

- **Image.** `ghcr.io/tuna-os/brussels:latest`. An anonymous pull works. The
  digest we tested is `sha256:9e3a69947bac`. Its build run, 46258987240, signed
  it, and `cosign verify` passed on 2026-11-29.
- **Install test with a TPM.** Run
  [46285672565](https://github.com/tuna-os/tunaOS/actions/runs/46285672565),
  USB and CD. Stages 1 to 6 pass. An agent read the pictures. Stage 7 needs a
  second image to switch to. Brussels has one digest, so the stage is a
  `todo`. We did not skip it silently.
- **Install test without a TPM.** Run
  [46278794214](https://github.com/tuna-os/tunaOS/actions/runs/46278794214).
  Stage 4 fails. The log ties the fault to a known bug in the XFCE installer
  screens
  ([installer#488](https://github.com/tuna-os/installer/pull/488)). Nobody
  has fixed it yet.
- **Name.** The installer window says "GNOME OS 50". It reads the
  `os-release` of the base. A fix is a draft in the Brussels repository. Nobody
  has built it.
- **Hardware.** The `xfwl4` compositor needs a render node. A virtual machine
  needs a virtual GPU with 3D. On a real computer, any GPU has one.
- **Boot gate.** The Brussels CI does not boot the image before it publishes
  `latest`. See [tunaOS#5087](https://github.com/tuna-os/tunaOS/issues/5087).

More: [Brussels docs](/docs/brussels).

## Tromsø

Tromsø is KDE Plasma 6 on freedesktop-sdk.

- **Image.** `ghcr.io/tuna-os/tromso:latest` is old. We read digest
  `sha256:2b89f634081f` on 2026-11-26. Its kernel is 6.19.11. It has no signed
  systemd-boot, so we cannot say that Secure Boot works with it.
- **Build.** The build on `main` failed in run 45899365958. A new build is in
  progress. It has not published yet.
- **Installer test.** None. No run covers the cell `tromso:kde`.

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
- **Not done.** There is no ISO and no installer yet. If an update fails,
  the computer does not go back to the last image by itself. See
  [tunaOS#5246](https://github.com/tuna-os/tunaOS/issues/5246).

More: [Icefish docs](/docs/icefish).

## Dakota

Dakota is a related image. It is Bluefin on GNOME OS. The Bluefin project
owns it. TunaOS does not test it. See [Dakota](/docs/dakota).

## Where the facts come from

The table and the run ids come from two places. One is the status table in
[retire-path.md](https://github.com/tuna-os/tunaOS/blob/main/installer-medium/docs/retire-path.md).
The other is the run log of the installer program. A sibling can
change before this page does. A sync copies the Brussels pages under `/docs/brussels`
from its repository. Fix them there.
