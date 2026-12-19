---
sidebar_position: 4
title: "manual attended flow"
---

This runbook covers the one deferred acceptance criterion for issue #5: running the full attended remote-support flow inside the `org.tunaos.Remote` Flatpak against a real `xdg-desktop-portal` (`RemoteDesktop` + `ScreenCast`), PipeWire, and `libei` session on a live GNOME or TunaOS Wayland desktop, with a person answering the portal consent dialogs.

> **Current wiring note:** Automated headless checks (`cargo test` and `tuna-remote --smoke-dir <DIR>`) exercise `DaemonSession`, `MockPortalBackend`, and `InMemoryRendezvous`. In `crates/tuna-remote-app/src/gtk_ui.rs`, `wire_live_session` still binds `MockPortalBackend`, `InMemoryRendezvous`, and `RelayPolicy::Disabled` in-process until the follow-up production UI wiring lands; `AshpdPortalBackend` and `P2pandaNetRendezvous` live in `crates/tuna-remote-daemon`. Run this runbook on a build/branch with production portal and rendezvous wiring enabled in the app (and see [internet-pairing.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/internet-pairing.md) for the standalone `P2pandaNetRendezvous` check).

## 1. Prerequisites

### Machines and desktop environment

- **Two machines or two separate user sessions** on a Wayland desktop:
  - **Sharer (being helped):** GNOME (46+) or TunaOS desktop running Wayland with `xdg-desktop-portal` (`xdg-desktop-portal-gnome` or Tuna's portal backend) supporting `RemoteDesktop`, `ScreenCast`, `Inhibit`, `Notification`, and EIS/`libei`.
  - **Helper (giving help):** A second machine or session running `org.tunaos.Remote` with GStreamer H.264 decode plugins available in the GNOME Flatpak runtime.

### Build and install `org.tunaos.Remote` locally from `packaging/`

Use the local development manifest [`packaging/flatpak/org.tunaos.Remote.yml`](https://github.com/tuna-os/tuna-remote/blob/main/packaging/flatpak/org.tunaos.Remote.yml) (which builds from the local checkout via `type: dir`; [`packaging/flatpak/flathub/org.tunaos.Remote.yml`](https://github.com/tuna-os/tuna-remote/blob/main/packaging/flatpak/flathub/org.tunaos.Remote.yml) is for tagged Flathub releases).

1. Ensure `flatpak`, `flatpak-builder`, and the Flathub remote are available, and install the GNOME 51 runtime/SDK and Rust extension declared in the manifest:

   ```sh
   flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
   flatpak install --user -y flathub \
     org.gnome.Platform//51 \
     org.gnome.Sdk//51 \
     org.freedesktop.Sdk.Extension.rust-stable//25.08
   ```

2. Build and install the Flatpak from the repository root (the manifest uses `packaging/flatpak/cargo-sources.json` for offline Cargo builds):

   ```sh
   flatpak-builder --user --install --force-clean build-dir packaging/flatpak/org.tunaos.Remote.yml
   ```

   Alternatively, export a single-file bundle as CI does and install it on both machines:

   ```sh
   flatpak-builder --repo=repo --force-clean build-dir packaging/flatpak/org.tunaos.Remote.yml
   flatpak build-bundle repo TunaOS-Remote-Linux-x86_64.flatpak org.tunaos.Remote
   flatpak install --user -y TunaOS-Remote-Linux-x86_64.flatpak
   ```

3. Launch the app on each machine:

   ```sh
   flatpak run org.tunaos.Remote
   ```

   (The Flatpak entrypoint is `/app/bin/tuna-remote`. Passing `--smoke-dir <DIR>` runs the automated single-window `MockPortalBackend` screenshot walkthrough instead of an interactive session.)

### Network, bootstrap, and iroh relay notes

- **Outbound-only connections:** Both peers use `iroh` QUIC (`tuna-remote/v1` ALPN), trying direct P2P hole-punching first and falling back to the public iroh relays (`DEFAULT_PUBLIC_RELAYS` in `crates/tuna-remote-protocol/src/wire.rs`). No inbound router ports need to be opened on either helper or sharer.
- **Bootstrap peers (`TUNA_REMOTE_BOOTSTRAP`):** `DEFAULT_BOOTSTRAP_PEERS` is currently empty, so live rendezvous (`P2pandaNetRendezvous`) needs at least one reachable bootstrap peer passed via `TUNA_REMOTE_BOOTSTRAP=<64-hex node id>@<ip:port>[,...]`. See [internet-pairing.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/internet-pairing.md) for format, bootstrap setup, and the standalone two-machine pairing test.
- Passing the environment variable into the Flatpak:

  ```sh
  flatpak run --env=TUNA_REMOTE_BOOTSTRAP=<64-hex-node-id>@<ip:port> org.tunaos.Remote
  ```

- If testing on a LAN or behind restrictive NAT/firewalls, note in the results whether the session connected directly or via a public iroh relay (and confirm the relay notice banner appears at the top of the window with its **Details** dialog).

---

## 2. Live Attended Flow Checklist

Run these steps in order with the **Helper** on the **Give Help** tab and the **Sharer** on the **Get Help** tab.

1. **Code (`WAITING_FOR_SHARER`)**
   - **Action:** On the Helper's **Give Help** tab, click **New Support Session**.
   - **Expected result:** `DaemonSession::new_helper` creates a `session_id` and 8-character Crockford base32 pairing code (e.g. `7K3Q-9F2M`). The UI displays the code, `Expires in 10:00` counting down (`PAIRING_TTL_MS = 600_000` ms), `Session ID (verify out of band): <session_id>`, status `"Read this code to the person you are helping."`, and enables **End Session**.
   - **Result:** `[ ] Pass  [ ] Fail`

2. **Connect (`DISCOVERED` -> `CONNECTED`)**
   - **Action:** Read the 8-character code out of band to the Sharer. On the Sharer's **Get Help** tab, enter the code in **Code (e.g. 7K3Q-9F2M)** and click **Connect**.
   - **Expected result:** Confidential discovery resolves the invitation (`DISCOVERED`), iroh QUIC completes mutual `session_key` authentication, and both daemons open the 2-member `p2panda-auth` group (`CONNECTED`).
     - Sharer UI shows `"Connected — verify session ID with your helper before sharing."`, the out-of-band verification line (`Session <session_id> • Helper endpoint <grouped_hex>`), and reveals **End & Revoke Session**.
     - Helper UI shows `"Connected — waiting for the sharer to approve viewing."`.
   - **Result:** `[ ] Pass  [ ] Fail`

3. **Consent — in-app and real `xdg-desktop-portal` dialog (`CONNECTED` -> `VIEWING`)**
   - **Action:** Verify out of band that the Sharer's displayed session ID and endpoint match the Helper's. On the Sharer's in-app prompt (**"Let this person see your screen?"**), click **Allow View-Only**. Then answer the real GNOME / TunaOS `xdg-desktop-portal` system confirmation dialog by selecting a monitor or window and approving the share.
   - **Expected result:** `AshpdPortalBackend::open_view_session` runs `RemoteDesktop` (`CreateSession`, `SelectDevices` for keyboard + pointer with `PersistMode::DoNot`) and `ScreenCast` (`SelectSources` for monitor + window, `CursorMode::EMBEDDED`, `PersistMode::DoNot`, `Start`), opens the PipeWire FD, acquires session idle/suspend inhibition, and shows the `"Screen sharing active"` desktop notification. No restore token is persisted.
   - **Result:** `[ ] Pass  [ ] Fail`

4. **View (`VIEWING`)**
   - **Action:** Observe the Helper's viewer (`gtk4::Picture`), status banners, and encrypted chat on both sides while the Sharer moves a window on their desktop. Do **not** grant control yet.
   - **Expected result:**
     - Sharer status reads `"Sharing your screen (view-only)."`; system top bar shows an active screen-sharing indicator.
     - Helper status reads `"Connected — view-only."`, live H.264 frames from PipeWire render smoothly in the viewer, and **Request Mouse & Keyboard Control** becomes sensitive.
     - Sending a message via `"Type an encrypted chat message…"` works in both directions.
   - **Result:** `[ ] Pass  [ ] Fail`

5. **Request and grant control (`VIEWING` -> `CONTROLLING`)**
   - **Action:** On the Helper's **Give Help** tab, click **Request Mouse & Keyboard Control**. On the Sharer's second, distinct prompt (**"Let this person control your mouse and keyboard?"**), click **Allow Control**.
   - **Expected result:** Helper cannot control until this second approval completes. On approval, `grant_control_consent` calls `RemoteDesktop::connect_to_eis` to open the `libei` (`reis`) input socket, promotes the `p2panda-auth` group permission to `Write`, logs `control.granted`, sends the `"Remote control granted"` notification, and enters `CONTROLLING`. Helper status changes to `"Controlling — pointer & keyboard active (click End Session to stop)"`.
   - **Result:** `[ ] Pass  [ ] Fail`

6. **Pointer and keyboard input (`CONTROLLING`)**
   - **Action:** Click inside the Helper's remote screen viewer, move the cursor, left/right-click, scroll, and type text into an open window on the Sharer's screen.
   - **Expected result:** Pointer motion (`PointerMotionAbsolute`), clicks (`PointerButton`), scroll (`PointerAxis`), and keyboard keys (`KeyboardKey`) reach the Sharer's desktop via `libei` and produce the expected actions.
   - **Result:** `[ ] Pass  [ ] Fail`

7. **End / Revoke (`ENDED`)**
   - **Action:** On the Sharer's **Get Help** tab, click **End & Revoke Session** (and in a second quick pass, verify Helper's **End Session** also ends cleanly).
   - **Expected result:**
     - `DaemonSession::revoke` transitions to `ENDED` (`revoked: true`), revokes the `p2panda-auth` group, drops the iroh QUIC connection, zeroizes `session_key` and ephemeral chat/identity keys, closes the portal session (`session.close()`) and `libei` context, verifies closure (`verify_session_closed`), appends `session.revoked`, and displays `"Session ended and portal access revoked."` plus the `"Support session ended"` notification.
     - The system screen-share/remote-desktop indicator disappears from the Sharer's top bar.
     - Helper receives `Ended` and can no longer view frames or send input.
     - Opening the **Session Log** tab shows the session under **Recorded Sessions** as `"Verified Ed25519 + BLAKE3 chain"` (and **Delete Local Copy** removes only the local device's copy).
   - **Result:** `[ ] Pass  [ ] Fail`

---

## 3. Negative Checks

1. **Screen locked during consent**
   - **Action:** Reach `CONNECTED`, lock the Sharer's screen (e.g. `Super+L`) before or while `grant_view_consent` opens the portal session, then unlock after observing the error (or trigger view consent while locked).
   - **Expected result:** `AshpdPortalBackend` classifies the portal failure as `PortalError::ScreenLocked` (`"screen sharing blocked because the screen is locked"`), `consent.view.denied` is appended to the audit log, and the Sharer UI fails loudly with `"Your screen is locked. Unlock your screen before sharing it with a helper."` — it does **not** hang or retry silently.
   - **Result:** `[ ] Pass  [ ] Fail`

2. **Portal dialog denied**
   - **Action:** On a fresh session in `CONNECTED`, click **Allow View-Only** in the Sharer's in-app prompt, then click **Cancel** / **Deny** in the `xdg-desktop-portal` system confirmation dialog.
   - **Expected result:** `AshpdPortalBackend` returns `PortalError::UserDenied`, `consent.view.denied` is logged, the Sharer UI shows `"Screen sharing was not started because permission was declined in the system dialog."`, and the Helper UI shows `"The person declined screen sharing."`. No video stream starts and there is no silent retry. (Also verify clicking **Deny** in the in-app dialog ends view consent cleanly with `"You declined screen sharing."`.)
   - **Result:** `[ ] Pass  [ ] Fail`

3. **Input sent while `VIEWING` has no effect**
   - **Action:** In `VIEWING` (before clicking **Request Mouse & Keyboard Control**, and again after the Sharer clicks **Keep View-Only** on a control request), move the mouse, click, and press keys inside the Helper's viewer.
   - **Expected result:** The Helper UI withholds input (`can_send_input() == false`), and on the Sharer daemon `DaemonSession::handle_remote_input` enforces the 3-point `ConsentTriad`, drops any incoming `InputEvent` immediately without queuing, increments `dropped_input_attempts`, and logs `"dropped remote input outside authorized CONTROLLING state"` at `WARN` level. Nothing moves or types on the Sharer's desktop, and nothing replays later if control is subsequently granted.
   - **Result:** `[ ] Pass  [ ] Fail`

4. **Touch, keysym, and clipboard controls are absent (`tuna-desktop#358`)**
   - **Action:** Inspect the **System Capabilities** group and the **V1_LIMITS_NOTICE** text on the **Get Help** tab, plus all controls on both **Get Help** and **Give Help** tabs.
   - **Expected result:** **System Capabilities** reports `Touch input: Not supported yet (needs tuna-desktop#358)` and `Clipboard sync: Not supported yet (needs tuna-desktop#358)`, the notice states clipboard sync and touch input are not included in this version, and no touch, keysym, or clipboard controls appear anywhere in the UI.
   - **Result:** `[ ] Pass  [ ] Fail`

---

## 4. Sandbox Check

Run on the Sharer (and Helper) machine:

```sh
flatpak info --show-permissions org.tunaos.Remote
```

Verify the output against [`packaging/flatpak/org.tunaos.Remote.yml`](https://github.com/tuna-os/tuna-remote/blob/main/packaging/flatpak/org.tunaos.Remote.yml):

- **Allowed (`[Context]` / `[Session Bus Policy]`):**
  - `shared=network;ipc;`
  - `sockets=wayland;fallback-x11;`
  - `devices=dri;`
  - `org.freedesktop.portal.Desktop=talk`
- **Confirm absent:**
  - No `[System Bus Policy]` / `system-bus` access
  - No PipeWire socket (`pipewire` not in `sockets=`)
  - No `/dev/uinput`, `devices=all`, or `devices=input`
  - No `[Environment]` / `--filesystem=` overrides beyond the manifest (audit logs stay inside sandboxed `$XDG_DATA_HOME/tuna-remote`)

- **Result:** `[ ] Pass  [ ] Fail`

---

## 5. Results Template (paste into issue #5)

```markdown
### Manual Attended Flow Results (#5)

- **Date:** YYYY-MM-DD
- **App commit:** `<git rev-parse --short HEAD>` (`flatpak info org.tunaos.Remote` commit: `<commit>`)
- **Sharer OS / desktop / compositor:** <e.g. TunaOS / GNOME Shell XX.Y / Mutter Wayland / xdg-desktop-portal X.Y>
- **Helper OS / desktop / compositor:** <e.g. Fedora / GNOME Shell XX.Y>
- **Network / relay path:** <direct P2P | iroh public relay | TUNA_REMOTE_BOOTSTRAP=...>

#### Attended Flow
- [ ] Pass / [ ] Fail — Step 1: Code (`WAITING_FOR_SHARER`)
- [ ] Pass / [ ] Fail — Step 2: Connect (`DISCOVERED` -> `CONNECTED`)
- [ ] Pass / [ ] Fail — Step 3: Consent (`xdg-desktop-portal` dialog answered by person -> `VIEWING`)
- [ ] Pass / [ ] Fail — Step 4: View (`VIEWING`, live H.264 frames + chat)
- [ ] Pass / [ ] Fail — Step 5: Request & grant control (`VIEWING` -> `CONTROLLING`)
- [ ] Pass / [ ] Fail — Step 6: Pointer & keyboard input (`CONTROLLING`)
- [ ] Pass / [ ] Fail — Step 7: End / Revoke (`ENDED`, indicator gone, verified audit log)

#### Negative Checks
- [ ] Pass / [ ] Fail — Screen locked during consent fails loudly
- [ ] Pass / [ ] Fail — Portal dialog denied fails loudly with no silent retry
- [ ] Pass / [ ] Fail — Input sent while `VIEWING` has no effect (dropped, not queued)
- [ ] Pass / [ ] Fail — Touch, keysym, and clipboard controls absent (`tuna-desktop#358`)

#### Sandbox Check
- [ ] Pass / [ ] Fail — `flatpak info --show-permissions org.tunaos.Remote` matches manifest (no system-bus, no PipeWire socket, no `/dev/uinput`)

#### Notes / Failures
- <add any observed logs, UI screenshots, or portal version notes>
```
