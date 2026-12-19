---
sidebar_position: 3
title: "logos"
---

Listings can link their project's official logo (`logo`, and `logoDark` for a
dark logo) and give its brand colour (`color`). Installers such as Escape Hatch
load each logo from the project's own link and show it next to the image's
name. The catalog never copies or changes a logo file.

Every logo and name here belongs to its project. Showing one only names that
project's image; it does not mean the project endorses Bootables or Escape
Hatch.

## Logos the catalog team added (18 Dec 2026)

Each link is pinned to a commit. "Licence" is what covers the file; none of
these projects publishes a trademark policy, so the logo is used only to name
the project, unchanged.

| Listings | Logo | Licence | Colour |
|---|---|---|---|
| ublue-os `bluefin*`, projectbluefin `dakota*` | Bluefin emblem from the Bluefin documentation repository, also in its [press kit](https://docs.projectbluefin.io/press-kit) | Apache-2.0 (projectbluefin/documentation); the press kit asks not to distort or change the logos | `#3550ec`, Bluefin's accent in Escape Hatch |
| ublue-os `aurora*` | Aurora logo from aurora-docs, also in its [press kit](https://docs.getaurora.dev/project-docs/press-kit) | Apache-2.0 (ublue-os/aurora-docs) | `#2eb9df`, Aurora's accent in Escape Hatch |
| ublue-os `bazzite*` | `logo.svg` shipped in the Bazzite image | Apache-2.0 (ublue-os/bazzite) | `#8a2be2`, from the logo |
| tuna-os (all) | TunaOS app icon, the fish from Noto Emoji | Apache-2.0 (Noto Emoji, licence file beside the icon) | `#2f9e8f`, TunaOS's accent in Escape Hatch |
| secureblue (all) | `docs/secureblue.svg` | Apache-2.0 (repository licence; the file has no header of its own) | `#0da6f2`, from the logo |
| zena-linux (all) | `zena-logo.png` shipped in the image | Apache-2.0 | `#38b8f8`, from the logo |
| astrovm `amyos` | `amy-logo-black.png`, with `amy-logo-white.png` for dark backgrounds | Apache-2.0 | none (the logo is black and white) |
| razorfinos-org (all) | `assets/logo.png` | Apache-2.0 | `#4a89a8`, from the logo |

## Left out

| Listings | Why |
|---|---|
| ublue-os base images (`base-main`, `silverblue-main`, `kinoite-main`, `ucore*`) | The Universal Blue logo is an SVG wrapped round a masked picture, which installers can't draw reliably. A plain SVG from the project would fix this. |
| wayblueorg | No logo file in the repository. |
| almalinux | AlmaLinux's trademark policy gives no licence for the artwork and limits use with rebuilds. Ask the AlmaLinux OS Foundation before adding it. |
| bootcrew (`arch-bootc`, `debian-bootc`, `opensuse-bootc`) | bootcrew has no logo of its own, and the Arch, Debian and openSUSE trademark policies don't allow their logos on a third-party build. |
| winblues `blue95` | Its icon is drawn from a Windows 95 icon, which is Microsoft's artwork. |
| kansei-os | No logo in the repository. |

A project can add or change its own logo with a pull request, as
[CONTRIBUTING.md](https://github.com/tuna-os/bootables/blob/main/CONTRIBUTING.md) explains.
