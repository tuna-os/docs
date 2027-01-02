---
sidebar_position: 10
---

# Wolffish (Wolfi)

**Based on:** [Wolfi](https://github.com/wolfi-dev), a Linux base that updates continuously and has no fixed releases

**Status:** Experimental

Wolffish is the TunaOS variant built on Wolfi. It is rolling, so packages
update as they are built. It is experimental: expect rough edges, and keep a
backup before you update.

## Images

Each desktop is a separate image tag:

| Desktop | Image |
| --- | --- |
| GNOME | `ghcr.io/tuna-os/wolffish:gnome` |
| KDE Plasma | `ghcr.io/tuna-os/wolffish:kde` |
| COSMIC | `ghcr.io/tuna-os/wolffish:cosmic` |
| Niri | `ghcr.io/tuna-os/wolffish:niri` |
| XFCE | `ghcr.io/tuna-os/wolffish:xfce` |
| Tuna (TunaOS-branded GNOME) | `ghcr.io/tuna-os/wolffish:tuna` |

## Installer test status

The installer test has seven stages. Wolffish is not in the grid on
[How we test the install](validation.mdx#current-status) yet. This section
records the one Wolffish run we have.

**Install is unproven for `wolffish:gnome`.** No person has checked the
session screenshots. The run passed, but a green run alone is not proof.
The open follow-up is
[tuna-os/tunaos#5842](https://github.com/tuna-os/tunaos/issues/5842). It asks
for an install on the promoted image with a screenshot that a person has
checked.

### Run 52801542607

- **Run:** [image-installer.yml run 52801542607](https://github.com/tuna-os/tunaOS/actions/runs/52801542607)
  on tuna-os/tunaOS, finished successfully on 2026-12-30.
- **Code:** `main` at commit `4c05f95a886e8ab12342f4ff35921c5b5c4e060d`.
- **Setup:** amd64. The run was offline. Secure Boot was off. A virtual TPM
  (the chip that holds the disk unlock key) was present, and TPM unlock
  passed. The installer (`fisherman`) was at `4d101ccc`. The accessibility
  check (`a11y`) was not run. SELinux, the Linux access-control layer, was
  disabled.
- **Stages:** all seven passed on USB and on CD, as the test harness
  recorded them:
  1. Live boot
  2. Installer pages
  3. Install
  4. Recovery key and TPM unlock
  5. First-boot setup
  6. Desktop and `bootc status` (bootc is the tool that installs and
     updates the image)
  7. `bootc switch` and rollback

The source for these facts is `docs/WHAT-WE-CAN-PROVE.md` in
[tuna-os/tunaOS](https://github.com/tuna-os/tunaOS).

### What the run did not test

- **Not the promoted image.** The install medium was built from
  `ghcr.io/tuna-os/wolffish:gnome`. The recorded build was
  `sha256:0bdb08da6dfb...`. A digest is the fingerprint of one exact image.
  On 2026-12-31 the `:gnome` tag pointed to index `sha256:f83eaf9693c6...`,
  whose amd64 image is `sha256:2ed625daab25...`, created 2026-12-15. The
  promoted amd64 digest is `sha256:237471cebe32...` from 2026-12-29, in
  `docs/matrix-provenance.json`. The run most likely did not test it.
- **Stage 7 used other images.** It switched to the shared amd64 image
  `sha256:4c4a07f969b2...` from 2026-12-30. That image carries the
  `:gnome-testing` tag (`sha256:980aff35758b...`) and the `:gnome-candidate`
  tag (`sha256:72b3441861f7...`). Then it rolled back.
- **No person looked at the session.** An agent opened the 30 screenshots per
  lane in the artifact `image-installer-wolffish-gnome` and saw no broken
  session. No person has checked these six pictures: `usb-5-session.png`,
  `usb-6-desktop-status.png`, `usb-6-desktop.png`, `cdrom-5-session.png`,
  `cdrom-6-desktop-status.png` and `cdrom-6-desktop.png`.

The other Wolffish desktops have no installer run recorded here. Treat them as
not run.

## Install

To install Wolffish on a PC, go to [Download TunaOS](/download). That page
gives you the installer and the steps for your computer. Install is unproven
for Wolffish, so read the test status above first.

## Community Support

- **TunaOS**: [Matrix Chat](https://matrix.to/#/%23tunaos:reilly.asia)
