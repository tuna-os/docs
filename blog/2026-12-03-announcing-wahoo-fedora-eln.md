---
slug: announcing-wahoo-fedora-eln
title: "Announcing Wahoo — a preview of Enterprise Linux 11, today"
authors: [james]
tags: [tunaos, wahoo, fedora, eln, el11, bootc, immutable]
date: 2026-12-03
draft: false
description: "Wahoo is TunaOS on Fedora ELN, a preview of Enterprise Linux 11, as an atomic bootc image for x86_64 and arm64."
---

<!-- ste-disable-file: announcement post for a new variant; first-person maintainer voice intended. -->

Want to see the next generation of Enterprise Linux before it exists? Meet
**Wahoo** (🎏): TunaOS built on **Fedora ELN**, the rolling build of Fedora
that becomes the base of CentOS Stream 11 and, after that, RHEL 11 and its
rebuilds. It's an atomic bootc image, on x86_64 and arm64.

<!-- truncate -->

## Why Wahoo exists

Most of the TunaOS line tracks Enterprise Linux 10: Yellowfin and Albacore on
AlmaLinux, Skipjack on CentOS Stream. Those are the bases you run for years.
Wahoo looks the other way. ELN ("Enterprise Linux Next") is how Fedora
rehearses the next EL major. Running TunaOS on it shows us what breaks on EL11
long before EL11 ships, and lets you try that future now.

What you get:

- **Fedora ELN base**: the EL11 preview, rebuilt continuously from Fedora
  Rawhide with Enterprise Linux settings
- **Four desktops**, each one measured against the ELN repos before we added it:
  - **GNOME 51** (beta) — `ghcr.io/tuna-os/wahoo:gnome`
  - **KDE Plasma 6.7** — `ghcr.io/tuna-os/wahoo:kde`
  - **COSMIC 1.6** — `ghcr.io/tuna-os/wahoo:cosmic`
  - **Tuna Desktop** — `ghcr.io/tuna-os/wahoo:tuna` (x86_64 only)
  - plus `ghcr.io/tuna-os/wahoo:base` with no desktop
- **bootc core**: atomic updates and rollback, the same container-native
  foundation as every other TunaOS image
- **Signed images**: every tag is signed with Sigstore cosign from our CI

Every image passes the same gate as the rest of TunaOS before it is
published: it builds, boots, and must pass the shared desktop checks.

## What Wahoo is not (yet)

Wahoo is **Experimental**, and it is honest about its gaps:

- **No H.264/H.265 video decoding.** ELN has no working decoder for these
  formats, and RPM Fusion publishes no ELN branch. Most web video still plays
  through other codecs or through Flatpak apps, which bring their own.
- **No installer ISO.** Wahoo is a preview lane: you switch to it from another
  bootc system.
- **No niri or XFCE.** ELN ships almost none of those packages. We will add
  them when the packages exist, not before.
- **ELN moves.** It is a development target, so expect the occasional rough
  week. `:<flavor>-testing` tags carry each new build before it reaches the
  plain tag.

## How to try it

From any bootc system (another TunaOS image, Fedora Atomic, or similar):

```bash
sudo bootc switch ghcr.io/tuna-os/wahoo:gnome
```

Swap `gnome` for `kde`, `cosmic`, `tuna` or `base`. To go back, run
`sudo bootc rollback`, or switch to the image you came from.

To check the signature first:

```bash
cosign verify ghcr.io/tuna-os/wahoo:gnome \
  --certificate-identity-regexp '^https://github.com/tuna-os/' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

## Part of a growing line

Wahoo joins the catalog alongside **Icefish** (❄️), which brings TunaOS to
NixOS. Every major base and desktop pairing we can ship atomically, we will.

Questions, feedback, or a first contribution? We're on
[Matrix](https://matrix.to/#/%23tunaos:reilly.asia) and issues are open in
[github.com/tuna-os/tunaOS](https://github.com/tuna-os/tunaOS). Wahoo bug
reports are especially welcome right now: every one is an early look at an
EL11 problem.
