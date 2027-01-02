---
sidebar_position: 3
title: "End-to-End Test Harness Design (Issue #11)"
---

## Goal

Target: verify a full attended remote-support session end to end with real
portal mediation, real Flatpak sandboxing, and hard negative/revoke
assertions (see "Coverage vs issue #11 acceptance criteria" for what is
actually covered today):

`code -> confidential discovery -> iroh handshake -> portal consent -> view-only -> request control -> control -> encrypted chat -> revoke -> verified closure + audit log verification`

## Options evaluated

1. **Nested QEMU VMs (two TunaOS / GNOME guests):**
   - *Pros:* Exercises real Mutter/GNOME Shell portal dialogs and PipeWire/libei end to end.
   - *Cons:* Heavyweight for standard GitHub-hosted `ubuntu-latest` PR runners without nested KVM guarantees; slow inner loop.
   - *Role:* Scheduled/nightly or TunaOS proof-lane VM gate (matching `tuna-desktop`'s VM proof lanes).
2. **Fast headless two-daemon CI suite (`crates/tuna-remote-daemon/tests/full_session_e2e.rs`):**
   - *Pros:* Runs on every PR in seconds over real `iroh` QUIC, real `p2panda-*` auth/encryption/PSI, real SQLite audit store, and deterministic `MockPortalBackend` simulating portal consent, locked-screen failures, and failed-revoke verification.
   - *Cons:* Uses a mock portal rather than a live Wayland compositor; live portal dialogs are verified manually using [manual-attended-flow.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/manual-attended-flow.md).
3. **Sandboxed Flatpak lane.**
   - *What CI runs today:* the `flatpak (x86_64)` job builds `org.tunaos.Remote` with `flatpak-builder` and uploads the bundle. The `verify & capture screenshots/video` job installs that bundle and runs a **single instance** UI smoke walkthrough (`--smoke-dir`) under Xvfb with an ffmpeg screen recording. It does not pair two instances, run a portal, or use a relay.
   - *Two sandboxed instances:* the workflow `flatpak-lab` installs the bundle on two headless GNOME desktops and runs sessions between them. See "Two-Flatpak lane".

## Headless GNOME lane

`scripts/gnome-lab.sh` starts a container with its own systemd, PipeWire and
headless GNOME Shell with two virtual screens. The real
`xdg-desktop-portal-gnome` shows its real dialog, and a virtual pointer inside
the shell answers it. `examples/desktop_check.rs` is the sharer. It uses the
same portal, input, capture and session code as the app.

| Scenario | What must happen |
|---|---|
| Control of a screen | The video decodes to a picture. The pointer, click, scroll and key arrive in the window on the shared screen and nowhere else. The key that the helper still holds is released at the end |
| Control of a window | The pointer lands in that window |
| "Allow Remote Interaction" left off | Viewing works; granting control is an error |
| Cancel | Nothing is shared |
| Stop from the top bar | The session ends by itself, and the revoke is confirmed |
| The app is killed | GNOME stops showing a shared screen |
| The app is killed while a revoke waits for the portal | GNOME stops showing a shared screen |

After each session the shell must stop showing its sharing indicator. The
workflow `gnome-lab` runs this on pull requests that touch the desktop code, and weekly.

It does **not** cover the GTK app and its dialogs or the Flatpak sandbox (the
next lane does), a helper on another computer, hardware video encoders, a locked screen (the
next lane does), or other GNOME versions. For those, use [manual-attended-flow.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/manual-attended-flow.md).

## Two-Flatpak lane

`scripts/flatpak-lab.sh <bundle.flatpak>` starts two containers on one podman
network, a helper and a sharer. Each has its own systemd, session bus, PipeWire
and headless GNOME Shell, and installs the bundle with its GNOME 51 runtime
from Flathub. A third container runs `tuna-remote-bootstrap`. Both apps run as
`flatpak run … org.tunaos.Remote --live`.

The app has no test hook for this. The driver, `scripts/gnome-lab/flatpak_lab.py`,
finds buttons and texts through the accessibility bus, as a screen reader
does. It uses a virtual pointer and keyboard in the helper's viewer and in the
real portal dialog.

| Scenario | What must happen |
|---|---|
| Sandbox | The installed permissions are exactly the `finish-args` of the manifest. The sandbox has the video elements that the app needs |
| Full session | The code pairs the two apps. After both consents the helper's viewer shows the four colours of a window on the shared screen, each in its place. A click and a key before control do not arrive. After **Allow Control** they arrive once, in the right place. **End & Revoke Session** ends the sharing indicator and the helper's session |
| Portal dialog cancelled | Nothing is shared, and the helper reads that sharing was declined |
| Sharer killed during control (`flatpak kill`) | The sharing indicator goes away, and the helper loses the session |
| Screen locked before **Allow View-Only** | The sharer shows the locked-screen message. No portal dialog opens, nothing is shared, and unlocking brings no second try |
| Screen locked while the portal dialog is open | The same message. The dialog closes, nothing is shared, and unlocking brings no second try |

The workflow `flatpak-lab` runs this on pull requests that touch the app, the
desktop code, the manifest or the lab, and weekly. Logs and screenshots are in
its artifact `flatpak-lab-logs`.

**Locking the screen:** the lab locks GNOME's own lock screen, as `Super+L`
does, and the real portal reports it to the app. A container has neither GDM nor
gnome-session, so `scripts/gnome-lab/stand_ins.py` supplies the two things that
GNOME looks for: GDM's version, without which GNOME Shell has no lock screen,
and the name `org.gnome.SessionManager`, without which the portal does not ask
GNOME's screen saver. Unlocking needs no password. In the first locked-screen
scenario, **Allow View-Only** is pressed through the accessibility bus, behind
the lock screen, so the outcome does not depend on timing.

**Video in the sandbox:** without a GPU, the app encodes with `x264enc` and
decodes with `avdec_h264`. The GNOME 51 runtime itself has neither, and no
other H.264 software codec. Both come from its extension
`org.freedesktop.Platform.codecs-extra`, which Flatpak installs with the
runtime unless the user prevents it. Without the extension and without a GPU,
there is no video.

**Known problem, a still screen:** GNOME sends a new frame only when something
on the screen changes. The first and only frame of a motionless screen can get
lost while `pipewiresrc` starts the stream, mostly on a busy computer. The
helper then sees an empty viewer until something moves, for example the
sharer's pointer. When the driver meets this, it prints a `NOTE` and moves that
pointer; the scenario still fails if no picture follows.

**Pairing uses public servers:** the sharer finds the helper's address through
iroh's public address lookup, where it appears some seconds after the code. The
app keeps looking for up to 20 seconds. The driver enters the code up to three
times and prints why an attempt failed.

It does **not** cover:

- physical desktops, or a person using the app
- two computers, or two separate home networks (both containers are on one machine)
- forced use of a relay: the containers can reach each other directly
- hardware video encoders and decoders
- unlocking with a password, and a lock screen with real GDM and gnome-session
- VM timing
- GNOME versions other than the one in the lab image

## Per-step assertions

- Code issued (`XXXX-XXXX`), 10-minute TTL enforced, wrong/expired/reused codes collapse to `"that code did not work"`.
- Confidential discovery completes via PSI without leaking unshared topics.
- Mutual `session_key` proof over `iroh` QUIC drops unauthenticated peers before streams open.
- Portal consent uses `PersistMode::DoNot` (zero restore tokens).
- Video frames are received and bounded-validated in `VIEWING`; remote input in `VIEWING` is dropped and logged.
- Control requires all 3 enforcement points (`PortalBackend`, `p2panda-auth`, `SessionState::Controlling`); denying control preserves `VIEWING`.
- Single-action revoke closes the portal session, drops QUIC, appends `session.revoked`, zeroizes keys, and verifies closure (loud error on verification failure; crash-mid-revoke test confirms no surviving portal handle).

The headless suite exercises the assertions above with `MockPortalBackend`.
The headless GNOME lane exercises consent, frames, input and revocation
against a live portal, and the two-Flatpak lane does so between two installed
apps.

## Relay choice

The headless suite binds both endpoints with `RelayPolicy::Disabled`
(`SessionEndpoint::bind(RelayPolicy::Disabled)`) and the full-session test
asserts `relay_used == false`. Peers connect directly over local QUIC.

- *Proves:* the protocol, handshake, `session_key` proof, and framing over real `iroh` QUIC.
- *Does not prove:* relay fallback, NAT traversal, or behaviour through a real `iroh-relay`. Those need the VM lane below with a local `iroh-relay`.

## Coverage vs issue #11 acceptance criteria

| Criterion | Status | Covered by |
|---|---|---|
| Harness design written down, with alternatives | Covered | This document |
| Full two-guest session with per-step assertions (frames, input) | Partially covered | `full_attended_two_daemon_session_with_three_point_consent_and_revoke` (`cargo test --workspace`, job `fmt, clippy & test`). Two daemons in one process; portal consent, frames and input come from `MockPortalBackend`. The headless GNOME lane covers those three against a live portal with one side only; the two-Flatpak lane covers them with both. |
| Failure cases (denied consent, locked screen, failed revoke) | Partially covered | `portal_denied_fails_loudly_and_never_opens_session`, `locked_screen_fails_loudly_and_never_opens_session`, `fault_injected_portal_failure_during_revoke_drops_connection_keys_and_fails_loudly` (mock portal). `a_locked_screen_is_reported_without_showing_the_dialog` and `locking_the_screen_while_the_dialog_is_open_stops_the_wait` run the real portal backend against a simulated desktop. The two-Flatpak lane locks a real GNOME screen before consent and while the dialog is open. |
| Kill daemon mid-revoke, nothing survives | Covered for the portal | `drop_mid_revoke_leaves_no_active_portal_or_control` aborts the revoke task inside the test process and checks the mock portal and QUIC channel are closed. The headless GNOME lane kills a separate process in the middle of a revoke and checks that the desktop ends the session. |
| Harness runs in CI | Covered (headless suite only) | Job `fmt, clippy & test` in `.github/workflows/ci.yml` |
| Flatpak build, plus portal-mediated session between two sandboxed instances | Covered (headless, one machine) | Build and install: jobs `flatpak (x86_64)` and `verify & capture screenshots/video`, which run a single-instance Xvfb UI smoke test. Session between two sandboxed instances: workflow `flatpak-lab`. |
| Empirical nested-VM feasibility and timing | Not covered | Tracked in #22 |

## What is still missing

A live portal session between two sandboxed instances was the known blocker
here. The two-Flatpak lane now runs one without a VM.

Still open in issue #22: a person running
[manual-attended-flow.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/manual-attended-flow.md) on two real desktops, and
the empirical VM timing. A VM lane on the cluster (KubeVirt or corral,
following `tuna-desktop`'s VM proof lanes) would add a real login session and
lock screen.
