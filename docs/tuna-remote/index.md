---
sidebar_position: 1
sidebar_label: "tuna-remote"
title: "tuna-remote"
hide_title: true

status: unknown
---

Remote desktop and remote support for TunaOS: the Quick Assist shape,
built on open protocols, owned by the user.

## What it is

Tuna Remote lets one person help another person with their computer, over
the internet, with consent at every step. It is the Windows Quick Assist
flow, rebuilt for Linux and GNOME:

1. The person helping (the helper) opens Tuna Remote and gets a short code.
2. They read the code to the person being helped (the sharer), over the
   phone or in person.
3. The sharer types the code into Tuna Remote and sees a consent dialog:
   "Let this person see your screen?" They can say no, and nothing happens.
4. The helper sees the sharer's screen, read-only. They can talk in a
   built-in chat.
5. If the helper needs to click or type, they ask. The sharer approves,
   and only then does the helper get control.
6. The sharer can end the session at any time, with one click. Ending it
   closes everything: the screen share, the connection, and the permission.

No account is needed on either side. No ports need opening. Both sides
make outbound connections, so it works behind home routers.

## Status

**MVP implementation complete for review (Flatpak + GNOME/libadwaita, TunaOS-first).**

This repository implements the pairing protocol (`tuna-remote-protocol`),
in-sandbox session daemon (`tuna-remote-daemon`), and GNOME/libadwaita
UI (`tuna-remote-app`), grounded in `docs/protocol-sketch.md`,
`docs/security-model.md`, and `docs/testing.md`.

## Screenshots & Demo

CI builds the Flathub Flatpak (`org.tunaos.Remote`) and runs a live
two-daemon walkthrough under Xvfb, capturing screenshots and a recording
to the [`screenshots` branch](https://github.com/tuna-os/tuna-remote/tree/screenshots#readme)
via [`.github/workflows/screenshots.yml`](https://github.com/tuna-os/tuna-remote/blob/main/.github/workflows/screenshots.yml):

![Tuna Remote live walkthrough demo](https://raw.githubusercontent.com/tuna-os/tuna-remote/refs/heads/screenshots/tuna-remote-demo.gif)

[Download full MP4 recording](https://raw.githubusercontent.com/tuna-os/tuna-remote/refs/heads/screenshots/tuna-remote-demo.mp4)

| Sharer: Code & Identity Verification | Helper: View-Only & Encrypted Chat |
|---|---|
| <img src="https://raw.githubusercontent.com/tuna-os/tuna-remote/refs/heads/screenshots/03-sharer-identity-consent.png" width="380" alt="Sharer identity verification and view consent" /> | <img src="https://raw.githubusercontent.com/tuna-os/tuna-remote/refs/heads/screenshots/04-helper-viewing.png" width="380" alt="Helper view-only screen and encrypted chat" /> |
| **Sharer: Control Escalation Prompt** | **Verified Audit Log** |
| <img src="https://raw.githubusercontent.com/tuna-os/tuna-remote/refs/heads/screenshots/05-sharer-control-prompt.png" width="380" alt="Sharer control escalation prompt" /> | <img src="https://raw.githubusercontent.com/tuna-os/tuna-remote/refs/heads/screenshots/07-audit-log.png" width="380" alt="Verified audit log" /> |

## How it works, in brief

- **Pairing and discovery:** [p2panda](https://p2panda.org) confidential
  discovery. The pairing code derives a private rendezvous topic, so the
  helper and sharer find each other without revealing the topic to the
  rendezvous. Session consent and the audit trail live in p2panda
  append-only logs.
- **Transport and NAT traversal:** [iroh](https://iroh.computer) (QUIC,
  hole punching, relay fallback). Connections are end-to-end encrypted;
  relays forward ciphertext only.
- **Screen and input:** the sanctioned Wayland path — xdg-desktop-portal
  `RemoteDesktop` and `ScreenCast`, PipeWire capture, libei input — the
  same stack gnome-remote-desktop uses. Tuna Remote does not replace
  GNOME's remote desktop; it adds the pairing, rendezvous, helper UI,
  and audit trail GNOME does not have.

## Relay policy

**First release: iroh's public relays.** Sessions that cannot connect
directly are relayed through iroh's public relay network. A Tuna-hosted
relay is deferred: it follows later if sessions need it. The relay only
ever sees encrypted traffic and connection metadata (who connected to
whom, when, for how long) — never screen content. A LAN-only mode that
never touches a relay is planned. See `docs/security-model.md`.

## Layout

```
crates/
  tuna-remote-protocol/   # session record schema, pairing derivation,
                          # control-channel messages, audit events,
                          # p2panda isolation boundary
  tuna-remote-daemon/     # in-sandbox Tokio runtime: portal sessions,
                          # PipeWire/GStreamer media, libei input,
                          # iroh endpoint, 3-point consent/revocation
  tuna-remote-app/        # GTK4/libadwaita helper and sharer UI
  tuna-remote-relay/      # iroh relay plus discovery rendezvous (deferred:
                          # the first release uses iroh's public relays)
docs/
  protocol-sketch.md
  security-model.md
  testing.md
packaging/
  flatpak/                # Flathub manifest, desktop entry, AppStream
```

Tuna Remote ships as a **Flatpak on Flathub**, focused on the GNOME /
libadwaita experience with deeper optional integration for `tuna-desktop`
(portal capability detection, GNOME session inhibit, desktop notifications)
while remaining usable on standard Wayland desktops with
`xdg-desktop-portal`. The daemon runs in-process inside the Flatpak
sandbox rather than as a separate systemd user service, and all desktop
capture/input goes exclusively through portals.

## License

Licensed under either Apache License 2.0 or MIT, at your option — the same
dual license p2panda uses. See `LICENSE-APACHE-2.0` and `LICENSE-MIT`.

Note: this choice is provisional. There is no code in this repository
yet, so it costs nothing to change before the first release if the
project prefers a different license for the app or daemon layers.

## Origin

Spun out of [tuna-os/tuna-desktop#1825](https://github.com/tuna-os/tuna-desktop/issues/1825).
The design brief behind this repo is `tuna-remote-support-brief.md` in the
parent agent's workspace (not checked in here). The desktop integration
— shipping the agent in the image, a Settings entry point, qualifying
the flow in the desktop's test lanes — stays in tuna-desktop.
