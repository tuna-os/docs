---
sidebar_position: 7
title: "security review gate"
---

No public release (git tag, Flathub submission, or TunaOS image inclusion)
may be cut until this gate closes.

## Review method & ownership

- **Method:** Structured checklist audit + independent review by a TunaOS
  maintainer (and GNOME security review where portal/compositor boundary
  changes apply) once the MVP is feature-complete.

## Mandatory review scope

1. **Pairing derivation & attempt cap (`crates/tuna-remote-protocol/src/pairing.rs`):**
   - 40-bit Crockford base32 generation via `OsRng`, strict rejection of `I/L/O/U`.
   - BLAKE3 domain separation (`tuna-remote/v1`), Argon2id KDF parameters measured on slowest shipped Tuna laptop (Q2).
   - `XChaCha20-Poly1305` random 24-byte nonces, 10-minute TTL, single-use replay tracker, 5-attempt topic cap.
2. **Session-key proof & iroh transport (`crates/tuna-remote-daemon/src/transport.rs`):**
   - Fresh per-session iroh endpoint key (Q3).
   - Bidirectional BLAKE3 `session_key` proof verified before any stream or `p2panda-auth` group opens.
3. **Three consent & revocation enforcement points (`session.rs`, `portal.rs`):**
   - Compositor `xdg-desktop-portal` `RemoteDesktop` with `PersistMode::DoNot` (no restore tokens).
   - `p2panda-auth` group `Read` (view) vs `Write` (control) vs removal.
   - Daemon `SessionState::Controlling` input gate (`libei` closed in all other states).
   - 5-step revoke teardown + mandatory closure verification + kill-mid-revoke verification.
4. **Untrusted input & media/chat bounds (`wire.rs`, `media.rs`, `controller.rs`):**
   - `MAX_CONTROL_FRAME_BYTES`, `MAX_VIDEO_FRAME_BYTES`, `MAX_CHAT_TEXT_BYTES`, control-char sanitization.
5. **Supply chain & Flatpak sandbox (`Cargo.toml`, `deny.toml`, `org.tunaos.Remote.yml`):**
   - `cargo audit`, `cargo deny check`, pinned `p2panda-*` `0.8.3` & `iroh` `1.7.0`.
   - Minimal Flatpak permissions (`--share=network`, `--socket=wayland`, `--device=dri`, `--talk-name=org.freedesktop.portal.Desktop`, no host `--filesystem`).

## Blocking criteria

- Any finding that bypasses one of the 3 consent enforcement points, leaks
  pairing codes/topics/session keys, allows restore tokens, leaves a stale
  portal session open after revoke, or enables unbounded allocation from
  untrusted peer bytes **blocks release** until fixed and regression-tested.
