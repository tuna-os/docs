---
sidebar_position: 6
title: Ubuntu Core Desktop (retired)
sidebar_label: Ubuntu Core Desktop (retired)
description: The Ubuntu Core Desktop disk image is retired. What to do if you use it, and which Ubuntu images stay.
---

# Ubuntu Core Desktop (retired)

:::warning[This image is retired]
TunaOS stopped making the Ubuntu Core Desktop disk image on 2026-12-22. It gets
no more updates, and that includes security updates. Do not start a new
installation with it.
:::

Ubuntu Core Desktop is Canonical's desktop made of snaps, the app packages of
Ubuntu. TunaOS built and published it as a disk image for GNOME and KDE. The
last one is from 2026-12-02.

## If you use it now

- **It still starts.** The old images stay online at
  `ghcr.io/tuna-os/ubuntu-core-desktop`, but nobody updates them.
- **Apps from the store do not open.** This is a known fault of the image
  ([tunaOS#6005](https://github.com/tuna-os/tunaOS/issues/6005)). We will not
  fix it there.
- **You cannot upgrade it to another TunaOS image.** Copy your files to another
  disk first. Then install the new system from the start.
- **Canonical still makes its own image.** See
  [canonical/ubuntu-core-desktop](https://github.com/canonical/ubuntu-core-desktop).

## The Ubuntu images that stay

| Image | Base | State |
| --- | --- | --- |
| [Grouper](grouper.md) | Ubuntu 26.04 LTS, the release with long support | Beta. |
| Stingray (`ghcr.io/tuna-os/stingray`) | The current Ubuntu release between two LTS releases | Experimental. It has no installer download. |
| Snapper (`ghcr.io/tuna-os/snapper`) | The snaps of Ubuntu Core Desktop | Experimental. Not ready for daily use. |

Snapper replaces this image. It uses the same snaps, but it updates as one
complete system image, like the other TunaOS images. Wait before you move to it.
On 2026-12-22 the published GNOME image has a fault in its first start: you
cannot make a user account after a plain installation
([tunaOS#6008](https://github.com/tuna-os/tunaOS/issues/6008)). Some apps from the
store do not connect to the screen there either
([tunaOS#6005](https://github.com/tuna-os/tunaOS/issues/6005)). If you need a
working Ubuntu desktop today, look at Grouper first. It is in beta.

A fix was tested later, in
[tunaOS run 52939629567](https://github.com/tuna-os/tunaOS/actions/runs/52939629567).
The run used a test build of the GNOME release image from a pull request (a
proposed change). It was written to disk with `bootc install`, a command that
installs the image.

- **Proven:** the setup assistant of the first start makes a user account. That
  account gets a desktop session, and the desktop has a network tile.
- **Not run:** a password login at the login screen.
- **Unproven:** the setup assistant of the first start on a published release
  image. The warning above about the published image still applies.

The test results of the retired image and the design of Snapper are in
[UBUNTU-CORE-DESKTOP.md](https://github.com/tuna-os/tunaOS/blob/main/docs/UBUNTU-CORE-DESKTOP.md)
in tuna-os/tunaOS.
