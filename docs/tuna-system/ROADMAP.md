---
sidebar_position: 2
title: "Roadmap"
---

**Last updated**: 2026-12-22 | **Maintainer**: tuna-os

## Mission

Give every TunaOS user a point-and-click way to see their system, update it and go back.
The experience is the same on GNOME, KDE Plasma, COSMIC, XFCE, niri and Pantheon.
The typical user never opens a terminal.

## Current status

We have not tagged a first release. The app has three pages (Overview, Updates, Previous Version).
We publish nothing and no image ships it yet.
The design and the reasons are in [docs/SYSTEM-GUI.md in tunaOS](https://github.com/tuna-os/tunaOS/blob/main/docs/SYSTEM-GUI.md).

### Priorities

| Priority | Item | Status |
|----------|------|--------|
| P0 | Run the helper and the app on a real booted TunaOS image | ✅ Proven by hand on 2026-12-22 in a virtual machine: `yellowfin:gnome`, builds 20261220 and 20261221 (details in the pull request that changed this line). No CI job repeats it. |
| P0 | Flatpak manifest and a build in CI (no publishing) | ✅ Done |
| P0 | Put the helper in a TunaOS image; without it the app can only say that it cannot read the system | ⬜ Not started |
| P1 | First release: a tag, and the release workflow run on it (the owner approves each) | ⬜ Not started |
| P1 | Disk protection page: encryption, recovery key slot, TPM, Secure Boot | ⬜ Not started |
| P1 | Pause or resume automatic updates | ⬜ Not started |
| P2 | Update notice in the panel or tray | ⬜ Not started |
