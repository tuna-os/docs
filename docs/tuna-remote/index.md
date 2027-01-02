---
sidebar_position: 1
sidebar_label: "Tuna Remote"
title: "Tuna Remote"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/tuna-remote
---

Remote desktop and remote support for TunaOS: the Quick Assist shape,
built on open protocols, owned by the user.

> **Not usable yet.** Two computers cannot complete a real session over the
> internet with the current release or with `main`. See [Status](#status).

## What it is

This is the design. [Status](#status) says which parts work.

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

**Pre-release prototype.** The protocol and the session logic work in tests.
The parts that touch a real desktop and a real network are not finished, and
the security review has not happened. Checked against the code on 2026-12-23.

| Part | State |
| --- | --- |
| Pairing codes, encrypted invitations, signed session log, encrypted chat, consent states | Work, with automated tests |
| Encrypted connection between two computers (iroh) | Works, directly or through a public relay |
| Pairing, on one network or across isolated ones | Works in `--live` mode, if you supply a bootstrap node. The `internet-pairing` workflow pairs a helper and a sharer on separate GitHub-hosted machines, with the bootstrap node on a third, through the public iroh relays; it [passed on `main`](https://github.com/tuna-os/tuna-remote/actions/runs/51464158634). It runs an example program, not the installed Flatpak; the `flatpak-lab` workflow covers two installed Flatpaks, on one host. Nobody has tried two real home networks yet ([details](https://github.com/tuna-os/tuna-remote/blob/main/docs/internet-pairing.md)) |
| Bootstrap node, which pairing needs | None is running. You can [run your own](https://github.com/tuna-os/tuna-remote/blob/main/docs/bootstrap-node.md) |
| Screen capture through the GNOME portal | Tested automatically between two installed Flatpaks, each on a headless GNOME 50 desktop in a container on one machine ([test](https://github.com/tuna-os/tuna-remote/blob/main/docs/e2e-harness.md#two-flatpak-lane)). Not tried on a physical desktop ([#5](https://github.com/tuna-os/tuna-remote/issues/5), [#22](https://github.com/tuna-os/tuna-remote/issues/22)) |
| Mouse and keyboard control | Tested automatically in the same two containers. No person has used it between two computers |
| Check that the portal session closed after a revoke | Works: it asks the portal, and waits for the desktop to close the input connection. Otherwise the app reports a failed revoke |
| Security review | Not done; it blocks any public release ([#14](https://github.com/tuna-os/tuna-remote/issues/14)) |

**The app starts as a demo.** Without `--live`, it uses a simulated desktop and
an in-memory rendezvous, so it cannot reach another computer. Release v0.1.0
has only this demo; `--live` came later and is on `main`.

[#16](https://github.com/tuna-os/tuna-remote/issues/16) tracks the first
working session.

## Screenshots & Demo

These pictures show the demo, not two computers. CI builds the Flatpak
(`org.tunaos.Remote`) and runs both roles in one process under Xvfb, with a
simulated portal and a generated desktop picture. It saves the screenshots and
a recording to the [`screenshots` branch](https://github.com/tuna-os/tuna-remote/tree/screenshots#readme)
via [`.github/workflows/screenshots.yml`](https://github.com/tuna-os/tuna-remote/blob/main/.github/workflows/screenshots.yml):

![Tuna Remote demo walkthrough](https://raw.githubusercontent.com/tuna-os/tuna-remote/refs/heads/screenshots/tuna-remote-demo.gif)

[Download full MP4 recording](https://raw.githubusercontent.com/tuna-os/tuna-remote/refs/heads/screenshots/tuna-remote-demo.mp4)

| Sharer: Code & Identity Verification | Helper: View-Only & Encrypted Chat |
|---|---|
| <img src="https://raw.githubusercontent.com/tuna-os/tuna-remote/refs/heads/screenshots/03-sharer-identity-consent.png" width="380" alt="Sharer identity verification and view consent" /> | <img src="https://raw.githubusercontent.com/tuna-os/tuna-remote/refs/heads/screenshots/04-helper-viewing.png" width="380" alt="Helper view-only screen and encrypted chat" /> |
| **Sharer: Control Escalation Prompt** | **Verified Audit Log** |
| <img src="https://raw.githubusercontent.com/tuna-os/tuna-remote/refs/heads/screenshots/05-sharer-control-prompt.png" width="380" alt="Sharer control escalation prompt" /> | <img src="https://raw.githubusercontent.com/tuna-os/tuna-remote/refs/heads/screenshots/07-audit-log.png" width="380" alt="Verified audit log" /> |

## How it is designed to work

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
directly are relayed through iroh's public relay network. The app
contacts a relay when you issue or enter a code, not before, and stays in
contact until the session ends, so that the other computer can find it. A Tuna-hosted
relay is deferred: it follows later if sessions need it. The relay only
ever sees encrypted traffic and connection metadata (who connected to
whom, from which IP address, when, for how long) — never screen content. A LAN-only mode that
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
  tuna-remote-relay/      # tuna-remote-bootstrap, the node both sides know
                          # (a Tuna-hosted iroh relay is deferred)
docs/
  protocol-sketch.md
  security-model.md
  testing.md
packaging/
  flatpak/                # Flathub manifest, desktop entry, AppStream
```

Tuna Remote is planned as a **Flatpak on Flathub** (not submitted yet), focused on the GNOME /
libadwaita experience with deeper optional integration for `tuna-desktop`
(portal capability detection, GNOME session inhibit, desktop notifications)
while remaining usable on standard Wayland desktops with
`xdg-desktop-portal`. The daemon runs in-process inside the Flatpak
sandbox rather than as a separate systemd user service, and all desktop
capture/input goes exclusively through portals.

## License

Licensed under either Apache License 2.0 or MIT, at your option — the same
dual license p2panda uses. See `LICENSE-APACHE-2.0` and `LICENSE-MIT`.
This choice may still change before the first public release.

## Origin

Spun out of [tuna-os/tuna-desktop#1825](https://github.com/tuna-os/tuna-desktop/issues/1825).
The design brief behind this repo is `tuna-remote-support-brief.md` in the
parent agent's workspace (not checked in here). The desktop integration
— shipping the agent in the image, a Settings entry point, qualifying
the flow in the desktop's test lanes — stays in tuna-desktop.
