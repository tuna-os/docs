---
sidebar_position: 6
title: Ubuntu Core Desktop
sidebar_label: Ubuntu Core Desktop
description: What TunaOS builds and boot-tests of Canonical's Ubuntu Core Desktop, and why it is not published.
---

# Ubuntu Core Desktop

Ubuntu Core Desktop is the most different base that we test. It is not a
container image. It is a signed model with a set of snaps, and `snapd` updates it. It
has no `apt`, no `bootc` and no OCI image.

It tests our claim from the far end. Does the experience stay the same on a
system that shares nothing with the others? Today we can say only that it
builds, boots and shows a desktop.

:::note[Status on 2026-11-29]
TunaOS builds Ubuntu Core Desktop in CI from Canonical's upstream source. A
boot gate checks the image. We do not publish it. It has no installer medium.
We have not chosen a name for a TunaOS variant.
:::

## What we do

- **Source.** [canonical/ubuntu-core-desktop](https://github.com/canonical/ubuntu-core-desktop),
  pinned to commit `7a1e8b2b`. We use the `desktop-26-latest` release snaps, as
  upstream does.
- **Build.** The workflow `ubuntu-core-desktop-image.yml` in
  [tuna-os/tunaOS](https://github.com/tuna-os/tunaOS) builds a disk image for
  GNOME or KDE. A person starts it by hand. It has no schedule. It publishes
  nothing: it keeps the image as a one-day CI artifact.
- **Boot gate.** The workflow builds a second, throwaway image with a gate
  account. It boots that image twice in QEMU with KVM. It fails unless the
  desktop session runs.

## What the runs showed

| Desktop | Run | Result |
| --- | --- | --- |
| GNOME | [45932296713](https://github.com/tuna-os/tunaOS/actions/runs/45932296713) | Green. The gate took 4.7 minutes. |
| GNOME | [45935173447](https://github.com/tuna-os/tunaOS/actions/runs/45935173447) | Green, after a change to the gate. |
| KDE | [45935184347](https://github.com/tuna-os/tunaOS/actions/runs/45935184347) | Green, after the same change. |

Two earlier runs failed. The first GNOME run failed while snapd set up the
system. The first KDE run failed because the Plasma user services did not start.


We changed the gate to hold one SSH session open. After that, the next two
runs, one for GNOME and one for KDE, passed. Five runs are too few to call it a
fix. The cause is a correlation only.

An agent opened the screenshots of the green runs. They show the Ubuntu dock
and desktop for GNOME, and the Plasma desktop with its panel for KDE.

## What we have not done

- **The first-boot wizard of the image we build.** We did not boot it. We
  booted the wizard of Canonical's own release image once. It reached "Welcome
  to Ubuntu" in about 3 minutes. We did not finish the wizard.
- **Updates and rollback.** We did not run `snap refresh` or `snap revert`.
  Upstream did not test them for the base snaps either.
- **Security updates.** The images use snaps that are not from the Snap Store.
  They get no store refresh, so they get no security updates.
- **An installer.** There is none. You write the disk image with `dd`. The
  write copies all the empty space, which is 21.5 GB for 4.8 GB of data.
- **The seven stages.** None of them applies as written. The equivalent of
  stage 6 is the update status of the image. The equivalent of stage 7 is
  `snap revert`. No run covers either one.
- **A signature scheme** for a disk image. We have none.

## Why it is not published

To publish it, we need three decisions that belong to the project owner. Which name
and brand do we give it? Do we ship it at all? How do we sign a disk image?
Until then, the image stays a CI artifact. We do not tell people to install it.

## Source and detail

The full investigation is in
[UBUNTU-CORE-DESKTOP.md](https://github.com/tuna-os/tunaOS/blob/main/docs/UBUNTU-CORE-DESKTOP.md)
in tuna-os/tunaOS. It has the practices that we compared and the open issue,
[tunaOS#5130](https://github.com/tuna-os/tunaOS/issues/5130). See also
[How we test the install](validation.mdx) and the other
[sibling images](siblings.md).
