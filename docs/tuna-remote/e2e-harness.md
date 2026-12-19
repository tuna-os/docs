---
sidebar_position: 2
title: "e2e harness"
---

## Goal

Verify a full attended remote-support session end to end on CI with real
portal mediation, real Flatpak sandboxing, and hard negative/revoke
assertions:

`code -> confidential discovery -> iroh handshake -> portal consent -> view-only -> request control -> control -> encrypted chat -> revoke -> verified closure + audit log verification`

## Options evaluated

1. **Nested QEMU VMs (two TunaOS / GNOME guests):**
   - *Pros:* Exercises real Mutter/GNOME Shell portal dialogs and PipeWire/libei end to end.
   - *Cons:* Heavyweight for standard GitHub-hosted `ubuntu-latest` PR runners without nested KVM guarantees; slow inner loop.
   - *Role:* Scheduled/nightly or TunaOS proof-lane VM gate (matching `tuna-desktop`'s VM proof lanes).
2. **Fast headless two-daemon CI suite (`crates/tuna-remote-daemon/tests/full_session_e2e.rs`):**
   - *Pros:* Runs on every PR in seconds over real `iroh` QUIC, real `p2panda-*` auth/encryption/PSI, real SQLite audit store, and deterministic `MockPortalBackend` simulating portal consent, locked-screen failures, and failed-revoke verification.
   - *Cons:* Uses a mock portal rather than a live Wayland compositor; live portal dialogs are verified manually using [manual-attended-flow.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/manual-attended-flow.md).
3. **Sandboxed Flatpak container/headless Wayland lane (chosen hybrid for PR CI):**
   - Build & install `org.tunaos.Remote` via `flatpak-builder` in `org.gnome.Sdk:50`, verify manifest permissions and AppStream metadata, and run two sandboxed instances under a headless compositor (`weston --backend=headless` / `gnome-shell --headless` + `xdg-desktop-portal`) against a local `iroh-relay` when nested Wayland/D-Bus is available.

## Per-step assertions

- Code issued (`XXXX-XXXX`), 10-minute TTL enforced, wrong/expired/reused codes collapse to `"that code did not work"`.
- Confidential discovery completes via PSI without leaking unshared topics.
- Mutual `session_key` proof over `iroh` QUIC drops unauthenticated peers before streams open.
- Portal consent uses `PersistMode::DoNot` (zero restore tokens).
- Video frames are received and bounded-validated in `VIEWING`; remote input in `VIEWING` is dropped and logged.
- Control requires all 3 enforcement points (`PortalBackend`, `p2panda-auth`, `SessionState::Controlling`); denying control preserves `VIEWING`.
- Single-action revoke closes the portal session, drops QUIC, appends `session.revoked`, zeroizes keys, and verifies closure (loud error on verification failure; crash-mid-revoke test confirms no surviving portal handle).
