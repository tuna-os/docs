---
sidebar_position: 63
title: "Security model and threat model"
---

This is the entry point for security review of Tuna Desktop. It collects
the trust boundaries, the properties the design enforces and the gaps that
remain. Component deep dives are linked from each section. Report
vulnerabilities through [SECURITY.md](https://github.com/tuna-os/tuna-desktop/blob/main/SECURITY.md), not public issues.

**Status.** Tuna Desktop is a developer preview. The architecture's first
delivery tier (nested developer preview) is explicitly "not a secure
daily-driver session" ([architecture](https://github.com/tuna-os/tuna-desktop/blob/main/docs/architecture.md#delivery-tiers)). The
owner accepted the same-UID threat model and trusted identities
([ADR 0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md)) and the lock/auth and
portal/capture grant lifecycle
([ADR 0011](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0011-lock-auth-and-capture-grant-lifecycle.md)) for v1 on
2026-12-30. Everything below describes what the code on
`main` does today. Planned behaviour is labelled **target**.

## What is protected

- **Screen contents.** Pixels of other applications, through capture,
  screenshots, screen casts and remote desktop.
- **Input.** Keystrokes and pointer events belong to the focused client.
  Nothing may inject input for another client without consent.
- **The lock.** While the session is locked, no application surface is
  shown or receives input, and only the session user's own credentials
  unlock it.
- **Window metadata.** Window titles and application identities are
  private. They are published only to the supervised shell (its window
  list and `ext_foreign_toplevel_list_v1`) and the portal's picker.
- **Shell authority.** Commands sent over the shell control socket can
  focus or close windows, drive the overview and engage the lock. Only the
  supervised shell may hold a session on that socket.

## Adversaries in scope

1. **Ordinary Wayland clients**, sandboxed or not. They may send arbitrary
   protocol requests, claim any app ID or title, and connect and disconnect
   at will. Through Wayland they must not capture the screen, type into
   other clients, see other windows' contents, place shell layers or get
   past the lock. What a native client can do outside Wayland is covered
   under [Out of scope](#out-of-scope).
2. **Sandboxed and non-native session-bus callers.** Flatpak and other
   sandboxed applications reach the session bus through a filtering proxy,
   and other callers may not be native processes of the session user. They
   may call the compositor's and shell's D-Bus interfaces they can reach,
   and may claim well-known names that nobody owns yet. Capture, remote
   input and window introspection must not be granted on the strength of a
   claimed name. Native same-user processes are out of scope
   ([ADR 0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md)).
3. **Processes of other users.** They must not reach the control socket or
   any per-session state.
4. **A person at a locked screen.** They can type and click on the lock
   surface. Lock failure must never expose application surfaces or send
   input to them.
5. **Hostile extension scripts** (see [extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md)). They must
   not reach the filesystem, network, processes, input or window contents.
6. **A crashing, hung or malformed shell.** Shell faults must not take
   applications down or block the compositor. A malformed control stream
   must not crash or stall the compositor.

## Out of scope

- **Native same-UID processes.** A native process running as the session
  user can kill the portal or gnome-remote-desktop and start the genuine,
  root-owned binary with `LD_PRELOAD`. That needs no `ptrace`, and Yama
  does not stop it. Every identity check then passes, and the process gets
  screen capture and remote input with no consent. No check of process
  attributes can prevent this under one UID; GNOME 51 makes the same choice
  with weaker checks
  ([ADR 0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md#residual-risks), R1).
  ADR 0005 likewise records that a process able to `ptrace` the shell
  "still wins; that is the platform's same-uid boundary, not something a
  socket can fix"
  ([ADR 0005](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0005-control-socket-peer-authentication.md#consequences)).
  The same applies to a same-user process that edits the user's login
  environment, configuration, autostart entries or extension directory.
- **root, the kernel, GPU drivers and firmware.** Executable-identity
  checks trust root-owned, non-writable installed binaries (see below), so
  a root compromise defeats them by design.
- **Platform services**: GDM, logind, PAM and its modules, polkit and its
  setuid helper, NetworkManager, BlueZ, fprintd, PipeWire,
  xdg-desktop-portal and the GNOME portal backend. Tuna Desktop
  authenticates who it talks to but does not defend against these
  components misbehaving.
- **Physical attacks beyond the lock screen**: DMA, cold boot and similar.
- **Network attackers.** The compositor and shell expose no network
  listener. Network-facing remote desktop belongs to the portal/daemon
  stack; see [Remote desktop](https://github.com/tuna-os/tuna-desktop/blob/main/docs/remote-desktop.md).
- **GNOME Shell extensions and private Mutter APIs.** They are not loaded or
  supported ([architecture](https://github.com/tuna-os/tuna-desktop/blob/main/docs/architecture.md#product-decision)).

## Components and trust boundaries

| Component | Trusted for | How the compositor recognises it | Code |
|---|---|---|---|
| Kernel, logind, libseat | Device access, session activity | Platform | `crates/compositor/src/drm.rs`, `logind_session.rs` |
| GDM | Login authentication; starts `tuna-session` from `share/wayland-sessions/tuna.desktop` | Platform. Since #866 GDM is the only supported login path. The packages install Tuna's greeter inactive ([greeter](https://github.com/tuna-os/tuna-desktop/blob/main/docs/greeter.md)). | `share/wayland-sessions/tuna.desktop` |
| `tuna-compositor` | Everything below. Owns focus, stacking, input routing, the lock flag, capture authorization and privileged protocol exposure ([architecture](https://github.com/tuna-os/tuna-desktop/blob/main/docs/architecture.md#process-and-authority-boundaries)) | The trusted computing base of the session | `crates/compositor` |
| Private PAM helper | Running the `tuna-lock` PAM transaction | Re-executes the compositor's own held image. It never takes an executable path from UI, environment or configuration ([private PAM helper](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/private-pam-helper.md)). | `crates/compositor/src/pam_helper.rs` |
| Supervised shell (`runa-tuna`, or the deprecated `tuna-shell-gtk`) | UI intent, lock surfaces, layer surfaces (panel, overview, banners, dialogs), the shell's own capture UI | PID of the compositor's own shell child (`Authority::publish`, `runtime.rs:4881-4890`); for its Wayland connection, the accepted peer's PID at connect time (`runtime.rs:1169-1171`). Between restarts no process is trusted. | `crates/shell-gtk`, `crates/shell-host` |
| Compositor's IBus bridge | Typing for other clients (virtual keyboard, and on-screen-keyboard text over the private `tuna_osk_input_v1`) | A Wayland connection the compositor inserts itself with the `ime_bridge` flag (`ime.rs:360`, `lib.rs:328-331`) | `crates/compositor/src/ime.rs`, `osk_ime.rs` |
| GNOME portal backend (`xdg-desktop-portal-gnome`) | Consent broker for ScreenCast, Screenshot and RemoteDesktop | Caller's bus-authenticated PID resolves to a root-owned, non-group/world-writable installed executable, and the caller currently owns `org.freedesktop.impl.portal.desktop.gnome` (`capture_security.rs:176-277`) | `crates/compositor/src/capture_security.rs` |
| GNOME providers (Nautilus file chooser, global-shortcuts provider) | Opening an ordinary display connection, and `mutter_x11_interop` | Same installed-executable check for the requested service type only (`capture_security.rs:9-40`). Confers no capture or input authority ([service channel](https://github.com/tuna-os/tuna-desktop/blob/main/docs/portal-service-channel.md)). | `crates/compositor/src/mutter.rs:198-293`, `x11_interop.rs` |
| Applications | Nothing beyond their own surfaces | Ordinary clients. Discovered Flatpak/Snap identity is metadata only ([service channel](https://github.com/tuna-os/tuna-desktop/blob/main/docs/portal-service-channel.md#optional-gnome-sandbox-identities-410)). | `crates/compositor/src/sandbox_identity.rs` |
| Tuna extensions (API v1, experimental) | Declarative top-bar, Quick Settings and notification contributions, and hiding the tray items their manifest names, within declared, revocable capabilities | A separate process the shell launched itself, on an inherited socket pair (no connectable path); every request passes the broker's capability, size and rate checks. A notification button press reaches an extension only when that extension sent that action on that notification (at most 3, bounded text). No display connection, control socket or capture authority. Not OS-sandboxed in v1: same-user filesystem and network, as [ADR 0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md) scopes. Its output goes to the journal under its manifest id with level prefixes off, which grants nothing a user process lacks. | `crates/extension`, `crates/shell-gtk/src/extensions/`, [extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#tuna-extensions-api-v1) |

### Shell control socket

The compositor and shell talk over a dedicated Unix socket with a
versioned, length-prefixed postcard protocol
([ADR 0002](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0002-shell-control-ipc-envelope.md),
`crates/shell-control-schema`). [ADR 0005](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0005-control-socket-peer-authentication.md)
sets three layers of protection. First, the socket exists only in a private
`XDG_RUNTIME_DIR` with mode `0600`. Second, `SO_PEERCRED` is read before
any state is sent, and other UIDs are refused. Third, once supervising, the
compositor admits only the supervised child, pinned by `SO_PEERPIDFD`: a
bare `SO_PEERCRED` PID, or the pin of an exited process whose PID was
recycled onto the shell, is refused, as is every peer on a kernel without
`SO_PEERPIDFD` (before 6.5). At most eight peers may be pending
(`crates/compositor/src/control.rs`, `PeerGate::admits`,
`ControlHub::poll`). Decoding rejects frames over 1 MiB before postcard
runs, and also rejects trailing bytes, over-long titles, oversized
collections and a foreign major version
(`crates/shell-control-schema/src/lib.rs:1965-2015`). Evidence:
`crates/compositor/tests/peer_auth.rs`, `handshake.rs`, `control.rs`.

The shell is trusted for intent, not authority. It cannot unlock by
itself. A client's `unlock_and_destroy` never unlocks the session: the
compositor unlocks only after PAM verifies the password and the
compositor clears its own flag (`crates/compositor/src/session_lock.rs:1-11`).

### Lock and authentication

Lock state lives in the compositor. A lock request is considered only from
the supervised shell's pinned Wayland connection; every other client's is
refused on arrival, so it can neither replace nor cancel the shell's. The
runtime approves it only while that pinned process is still the held shell
child, and only the approved client's lock surfaces are shown
(`session_lock.rs`, `SessionLockHandler::lock`, `lock_request_verdict`).
The shell asks again, with backoff, if a request is refused while the
compositor still says locked (`shell-gtk/src/lock.rs`). Engaging the lock does four things: it cancels
pending accelerators, stops held remote-desktop input, publishes the
locked state to the capture authority and closes the overview
(`runtime.rs:1661-1687`). Unlock runs the session user's own PAM
transaction against the `tuna-lock` service (`share/pam.d/tuna-lock`) in a
private helper. Attempts are bound to the control connection, request,
attempt serial and lock epoch. Fingerprint unlock is its own PAM
transaction against the `tuna-lock-fingerprint` service
(`share/pam.d/tuna-lock-fingerprint`: `pam_fprintd` plus `login`'s account
stack, as GDM runs `gdm-fingerprint`), so the account stack decides a
fingerprint unlock as it decides a password one
([ADR 0011](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0011-lock-auth-and-capture-grant-lifecycle.md), F5; fixed in
# 1173).
See:

- [Lock-screen authentication conversations](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/lock-conversations.md)
- [Password result ownership](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/password-owner-epoch.md)
- [PAM conversation relay](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/pam-conversation-relay.md)
- [Private PAM helper](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/private-pam-helper.md)
- [Fingerprint prompt guards](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/fingerprint-prompt-guards.md)
- [Authentication consumer foundation](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/auth-consumer-foundation.md)

#### Unlock keyboard boundary (#939)

The authoritative compositor unlock transition performs a one-shot
`WindowManager::unlock_input` handoff. It restores seat keyboard focus through
the normal no-raise focus policy, respecting overview ownership, exclusive
layer surfaces and popup grabs rather than unconditionally focusing or raising
the remembered application. Session input does not depend on a later pointer
motion to recover focus.

Before restoring focus, the compositor quarantines every physically held seat
key and removes it from the forwarded pressed-key set. The new keyboard
owner's enter event therefore excludes lock-held keys. Quarantine suppresses
their repeats and eventual releases for ordinary session clients and shortcuts
until genuine key-up; a fresh press can then route normally. Physical pressed
state and XKB state remain intact, without synthetic modifier releases.

While locked, no focus change reaches the seat at all: window activation
and mapping update the model only, and a popup grab from any client other
than the lock owner's is dismissed. The focus chosen behind the lock
applies at unlock, after the quarantine above, so no enter event behind
the lock lists lock-held keys. Unlocked, a popup grab must be earned the
way Mutter requires (`meta_wayland_seat_can_popup`): the requesting
client holds input focus or presents the serial of a press delivered to
it; anything else is dismissed without focus.

Keys the IBus bridge returns from its input-method grab are bound by the
same boundary. Each routed key records the lock generation it was routed
in. A returned key from another generation is dropped and does not go to
the focus current when it comes back. A lock-screen key never reaches the
session; this covers a password character, or the Enter release still in
the bridge when PAM grants. A session key never types into the lock
screen. See
[Input-method keys at the lock boundary](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/ime-lock-boundary.md).

This boundary does not hide password keys from the user's trusted assistive
technology. The same-UID, unreaped compositor-owned Orca process must own
`org.gnome.Orca.KeyboardMonitor`; delivery targets only its admitted unique bus
owner. Its keyboard interception runs before ordinary-session filtering,
including post-unlock quarantine, so it receives genuine presses and held-key
releases while its watches and grabs remain effective across lock/unlock.
Those events are not permission to forward input to ordinary session clients.

The reference is [Mutter 51.1's
`meta_a11y_manager_notify_clients`](https://github.com/GNOME/mutter/blob/9134e3a5869ce232bf95b77519005865747ba603/src/backends/meta-a11y-manager.c#L617-L681):
it does not redact password key content or gate keyboard monitoring on lock
state. [GNOME Shell 51.1's screen shield](https://github.com/GNOME/gnome-shell/blob/33da06854e229c256afd5872fedd83c28cbfa176/js/ui/screenShield.js#L199-L205)
instead takes a lock-screen modal stage grab. Trusted AT visibility and
ordinary-client isolation are separate policies; see
[screen reader keys while locked](https://github.com/tuna-os/tuna-desktop/blob/main/docs/accessibility-shell.md#screen-reader-keys-while-locked-936).
This describes the input boundary, not a new test or CI receipt.

### Capture, screenshots and remote desktop

Only the supervised shell or the authenticated installed portal backend
may create ScreenCast sessions, take screenshots or create RemoteDesktop
sessions (`Authority::authenticate_caller`, `capture_security.rs`). The
shell is the session-bus unique names it declared over its pinned control
session, never a PID. Claiming the portal's bus name alone is not
enough. Sessions belong to their unique creator, are single-use, and are
bounded at 256 sessions and 64 streams per session. Revocation is
permanent. A 100 ms scan on the D-Bus thread revokes a grant when its
owner disconnects, the trusted portal name changes hands, the shell no
longer declares the owner's name or the session locks (`mutter.rs`,
`Authority::owner_alive`); a delivered libei client is then disconnected
(R-EIS-REVOKE, remote-security lane). Capture paths also
refuse locked frames, and leave out the windows the user marked Hide from
Screen Sharing (`org.tuna.shell.privacy capture-exclusion`, off by default;
[P-EX-21](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-EX-21.md)). That mark hides pixels only: window titles
stay visible to capture callers and in the shell's own chrome. Full detail and the qualification evidence:
[capture admission and revocation](https://github.com/tuna-os/tuna-desktop/blob/main/docs/capture-security.md),
[remote desktop](https://github.com/tuna-os/tuna-desktop/blob/main/docs/remote-desktop.md),
[input capture](https://github.com/tuna-os/tuna-desktop/blob/main/docs/input-capture.md),
[screenshot consent](https://github.com/tuna-os/tuna-desktop/blob/main/docs/portal-screenshot-consent.md).

### Privileged Wayland globals

- `zwp_virtual_keyboard_manager_v1` is visible only to the compositor's IBus
  bridge (`protocols.rs:171-181`).
- `tuna_osk_input_v1`, the on-screen keyboard's private virtual-text route
  (#349), is visible and bindable only to the compositor's IBus bridge,
  with the same filter (`osk_ime.rs`, `authorized`). The compositor hands
  it text for the focused field only while that connection owns the
  seat's input method, and takes a declined key back only for the current
  input-method epoch and never while locked. Evidence:
  `crates/compositor/tests/protocols.rs`
  (`ime_bridge_globals_are_visible_only_to_the_supervised_bridge`) and
  `crates/compositor/src/osk_ime_tests.rs`
  (`virtual_text_is_private_even_when_an_ordinary_client_guesses_the_global`,
  `virtual_text_is_refused_inside_a_security_context_whatever_the_bridge_flag`).
- `zwlr_layer_shell_v1` is visible and bindable only to the supervised
  shell's connection (#1048). The compositor marks a native connection as
  the shell's when it accepts it, if the `SO_PEERPIDFD`-pinned peer process
  is the shell child it spawned and still holds. Without a pin (a kernel
  before 6.5, or a peer that already exited) the connection stays
  ordinary: a bare `SO_PEERCRED` PID may have been recycled onto the shell
  (`lib.rs`, `ClientState::admit_supervised_shell`; `layer.rs`,
  `is_shell_peer`; `runtime.rs`, the client listener). The global filter hides it from
  every other client and a blind bind by name is a protocol error
  (`lib.rs:1099-1107`). Shell surfaces are still told apart by namespace,
  but only the shell can create one. Evidence:
  `crates/compositor/tests/protocols.rs`
  (`layer_shell_is_visible_and_bindable_only_by_the_supervised_shell`).
- `mutter_x11_interop` is visible only to typed service-channel
  connections (`x11_interop.rs:65-67`).
- `ext_foreign_toplevel_list_v1` (every window's title and app id) is
  visible and bindable only to the supervised shell's connection, with the
  same filter as layer-shell (#1046). Evidence:
  `crates/compositor/tests/protocols.rs`
  (`the_shell_lists_toplevels_until_they_close_and_apps_cannot_bind_the_list`).
- `ext_session_lock_manager_v1` is advertised to every client outside a
  security context, but a lock is considered only from the supervised
  shell's pinned connection and granted only while its pinned process is
  the held shell child (`session_lock.rs`). Evidence:
  `crates/compositor/tests/session_lock_protocol.rs`
  (`a_foreign_lock_with_the_shells_pid_is_refused_on_arrival`,
  `a_hostile_client_spamming_lock_cannot_cancel_the_shells_lock`).
- `wp_security_context_manager_v1` lets a sandbox engine (Flatpak) open a
  listener whose clients join tagged with the context (#1046). Every
  privileged global's filter (`ClientState::privileged`: virtual keyboard,
  input method, `tuna_osk_input_v1`, `mutter_x11_interop`, layer-shell, the
  foreign toplevel list) refuses such a client whatever its other state,
  and it sees neither
  the session lock nor the manager itself, so it cannot nest a context.
  Evidence: `crates/compositor/tests/protocols.rs`
  (`security_context_clients_see_no_privileged_global`). A connection the
  listener cannot accept (no descriptor left: EMFILE, ENFILE) rests the
  listener 250 ms and is retried, instead of ending the event loop and the
  session (#1071, `security_listener.rs`;
  `crates/compositor/tests/security_context_accept.rs`).
- Input-method v2 is visible and bindable only to the compositor's IBus
  bridge, like the virtual keyboard (`protocols.rs`, `_input_method`).
  Evidence: `crates/compositor/tests/input_protocols.rs`
  (`ordinary_and_spoofed_clients_cannot_discover_or_force_bind_privileged_input_managers`).

### Session-bus interfaces

Each interface checks its caller itself. The main policies:

| Interface | Served by | Caller policy |
|---|---|---|
| `org.gnome.Mutter.ScreenCast`, `.RemoteDesktop`, `org.gnome.Shell.Screenshot` | compositor | Shell (its declared unique bus names) or authenticated installed portal. Denied while locked. |
| `org.gnome.Mutter.InputCapture` | compositor | `CreateSession`: authenticated installed portal only (`Authority::admit_portal`), not the shell. Session methods, and `org.gnome.Mutter.Clipboard` on the session (the clipboard, both ways): the unique owner, denied while locked. Lock closes every session at once; owner loss within the 100 ms scan. No input is captured while locked ([input capture](https://github.com/tuna-os/tuna-desktop/blob/main/docs/input-capture.md)). |
| `org.tuna.Screenshot` (`ScreenshotWindows`, `ScreenshotOutputs`) | compositor | Shell only (its declared unique bus names): it stands in for GNOME Shell's in-process window selector and the stage screenshot its screenshot UI freezes, per monitor. The portal gets GNOME's "Saving to disk is disabled" under `disable-save-to-disk`, else AccessDenied. Pictures go only to `$XDG_RUNTIME_DIR/tuna-screenshot-windows` (windows) or `$XDG_RUNTIME_DIR/tuna-screenshot-outputs` (outputs), each a mode-0700 directory the compositor's user owns, never a symlink (`screenshot.rs`, `admit_shell`, `runtime_subdirectory`, `private_directory`). Denied while locked. Evidence: G-SCREENSHOT-DENY (a plain caller) and G-SCREENSHOT-WINDOWS-DENY (code inside the genuine portal backend owning its name) in `scripts/tuna-gtk-shell-proof`; `screenshot_outputs_over_the_bus_admits_only_the_shell_into_its_directory` for `ScreenshotOutputs`. |
| `org.tuna.Shell.ScreenshotUi` | GTK shell or Runa Tuna | The owner of `org.gnome.Shell.Screenshot` (the compositor) only: it opens the screenshot UI for an `InteractiveScreenshot` caller, or the color picker for a `PickColor` caller, the compositor already admitted. The compositor calls it only on a connection the supervised shell declared (`Authority::shell_owner`; `shell-common/src/screenshot_request.rs`, shared by both). Evidence: V-PORTAL-INTERACTIVE, V-PORTAL-PICK-COLOR and the untrusted-caller checks of the portal-security lane. |
| `org.gnome.Mutter.ServiceChannel` | compositor | Same-user caller. Typed connections require the installed provider for that type. |
| `org.gnome.Shell.Introspect` | compositor | Shell (its declared unique bus names) or authenticated installed portal (`capture_security::Authority::admit`). Denied while locked. `TUNA_INTROSPECT_UNRESTRICTED=1` (test/development "unsafe mode") allows metadata only while unlocked (`introspect.rs`). |
| `/org/gnome/Shell/Introspect` on `org.gnome.Shell` | GTK shell relays to the compositor | The shell holds no window data and decides nothing: it forwards each call to the compositor's `org.tuna.Introspect` with the original caller's unique name. The compositor answers only when the relay is a unique name the supervised shell declared and the original caller passes the `org.gnome.Shell.Introspect` rule above (`Authority::admit_forwarded`; `shell-common/src/introspect_forward.rs`). |
| `org.tunaos.compass.Shell.Windows` at `/org/tunaos/compass/Shell/Windows` on `org.gnome.Shell` (Compass's window contract, version 4) | GTK shell, caller identity from the compositor | `Version` is public. Every method is refused while locked (checked before and after identification). The shell asks the compositor's `org.tuna.Introspect.CallerAppIdFor` for the caller's app id. Only the supervised shell may ask; the compositor reads it from the caller's Flatpak metadata or systemd `app-*.scope` behind a pidfd (`sandbox_identity::discover_app_id`, the clipboard API's identity), never from the caller's claim. The id must be in `org.tuna.shell.launcher list-windows-allowed-clients` (the `list-windows` grant; empty by default, Ohio pre-grants `org.tunaos.compass`). An id in `list-windows-denied-clients` or an unidentified caller is refused. Any other app is refused and the user is asked once, and the answer is saved to those keys. Lists come from the shell's mirror of the compositor's windows. Activation uses the compositor-minted token, as the dock does; close sends `xdg_toplevel.close` (`shell-agents/src/window_list.rs`, `windows_consent.rs`; dialog in `shell-gtk/src/windows_consent.rs`; unit tests `refused_without_a_grant_then_asked_and_allowed_once_granted`, `refused_while_locked_even_with_a_grant`). |
| `org.tuna.Shell.Strip` (scripts for the scroll-mode strip) | compositor | Off by default: only `Version` answers until the user sets `org.tuna.shell.strip scripting`, which the MCP settings tools cannot write. Every method is refused while locked. Callers of another user, Flatpak and Snap apps, and callers that cannot be identified within 500 ms are refused; the user's native processes are trusted, whatever systemd scope they run in ([ADR 0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md)). A call can focus, move and resize columns, run any scroll-mode binding, Mosaic chord, layout switch, or key of `org.tuna.shell.keybindings` and `org.tuna.shell.clipboard` by its name (`RunAction`, which can close the focused window, turn off the monitors, start dictation or open the default coding agent) and read window ids and column widths, never titles or app ids. 20 calls a second per connection. The login screen does not serve it (`strip_dbus.rs`, `sandbox_identity::confinement`; G-SCROLL-STRIP-DBUS, and G-SCROLL-SCRIPTING and G-SCROLL-SCRIPTING-LOCKED in a live session). |
| `org.gnome.Shell` (OSD, search, app grid) | GTK shell | Caller must own `org.gnome.Settings`, `org.gnome.SettingsDaemon.MediaKeys` or the GNOME portal name, as GNOME's `DBusSenderChecker`. `TUNA_SHELL_DBUS_UNRESTRICTED=1` disables this for harnesses (`shell-common/src/shell_callers.rs`). |
| `org.gnome.Shell.NetworkAgent` (system bus) | GTK shell | Only NetworkManager's current unique owner ([network agent](https://github.com/tuna-os/tuna-desktop/blob/main/docs/network-agent.md)). |
| `org.gtk.MountOperationHandler` (`AskPassword`, `AskQuestion`, `ShowProcesses`, `Close`) | GTK shell | Same-user caller (ADR 0010). Open prompts are keyed by the caller's unique bus name and its object id, so a second caller using the same id gets its own prompt and never the answer to another's; `Close` ends only the calling sender's prompts; a sender's prompts close when it leaves the bus; at most 8 per sender and 32 in all, a call over the cap is answered ABORTED; `ShowProcesses` pids come from the caller and only choose app names to show, at most 256 looked up (`shell-common/src/mount_handler.rs`, `Prompts`; unit tests `a_second_caller_with_the_same_id_gets_its_own_prompt`, `close_and_a_vanished_sender_take_only_their_own_prompts`, `open_prompts_are_capped_per_sender_and_in_all`). |
| `org.tunaos.portal.Accounts` | `tuna-portal-accounts` | Caller identified from `/proc/<pid>/root/.flatpak-info`. A Flatpak app needs a consent grant, kept in the permission store, for the person's identity; a process outside a sandbox is not asked. A caller that cannot be identified is refused. No reply carries a token or private key (`crates/portal-accounts/src/core.rs`). `AddAppKey` needs a second grant; `tuna-identityd` takes a new app key only from the installed portal (bus name, user and root-owned executable), and each key signs the person's Matrix ID and the app ID ([ADR 0033](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0033-app-keys-in-identity-binding.md)). |
| `org.freedesktop.impl.portal.Access` | GTK shell (`org.freedesktop.impl.portal.desktop.tuna`) | Draws nothing: passes `AccessDialog` and `Close` on to the GTK backend, only for the current owners of `org.freedesktop.portal.Desktop` and `org.tunaos.portal.Accounts`; anyone else gets AccessDenied. A caller can close only its own request, and a second question at a handle that is open is refused. Only answers 0 and 1 come back; 2 and every failure are D-Bus errors (`shell-host/src/lockdown.rs`; `shell-host/tests/access_portal.rs`). |
| `org.freedesktop.impl.portal.Access` | Runa Tuna (`org.freedesktop.impl.portal.desktop.tuna`) | Shows a dialog that can grant access. Only the current owners of `org.freedesktop.portal.Desktop` and `org.tunaos.portal.Accounts` may ask; anyone else gets AccessDenied. `Request.Close` counts only from the connection that made the call. Refused while locked ([the rules](https://github.com/tuna-os/tuna-desktop/blob/main/docs/spec/runa/prompts.md#the-portals-permission-question); `runa/src/access.rs`). |
| `org.freedesktop.impl.portal.Lockdown` | GTK shell (`org.freedesktop.impl.portal.desktop.tuna`) | No caller check: read and set by whoever may talk to the name. The publisher's connection owns no other name (`shell-host/src/lockdown.rs`). |
| `org.freedesktop.impl.portal.Lockdown` | Runa Tuna (`org.freedesktop.impl.portal.desktop.tuna`) | Anyone may read. Only the current owner of `org.freedesktop.portal.Desktop` may set, since the connection also owns names that sandboxed apps may talk to (`runa/src/portal_lockdown.rs`; `only_the_portal_frontend_may_set_a_switch`). |

The desktop's portal routing sends `Access` to the Tuna backend ([ADR 0034](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0034-shell-access-backend.md)).
A background permission question that ends without Allow, whether denied, escaped, locked away,
not fitting the queue or past its 20 s deadline, can turn off an app's existing autostart:
`xdg-desktop-portal` deletes the autostart file for every answer but Allow, and the backend cannot
prevent that without granting.

Neither `UNRESTRICTED` variable is set by the packaged session
(`share/wayland-sessions/tuna.desktop`, `crates/compositor/src/bin/tuna-session.rs`).

#### Keyring system prompter (`org.gnome.keyring.SystemPrompter`)

The GTK shell owns this name as GNOME Shell's `components/keyring.js` does,
and serves gcr's `org.gnome.keyring.internal.Prompter` so gnome-keyring and
other gcr clients can ask for a password, a new password or a yes/no in a
system-modal dialog over the dimmed screen (`shell-agents/src/keyring_prompter.rs`,
`shell-gtk/src/keyring_dialog.rs`). Any process of the session may be a client; that is
the protocol. What it gets and what it cannot get:

- A prompt is the pair (the caller's unique bus name, its callback path).
  The bus supplies the name, so a client cannot answer, change, stop or take
  the turn of another client's prompt; `PerformPrompt` and `StopPrompting` find
  the prompt by that pair. Prompts queue one at a time; a client has at most
  four and the session 32; property text is cut at 8 KiB and never parsed as
  markup. A client that leaves the bus ends its prompts at once.
- The answer is called back only on the unique name that began the prompt,
  inside a gcr `sx-aes-1` secret exchange: 1536-bit MODP Diffie-Hellman
  (RFC 3526 group 5), HKDF-SHA256, AES-128-CBC (`shell-agents/src/keyring_exchange.rs`; known
  answers from an independent Python implementation that is itself checked
  against libgcr, `scripts/lib/keyring-sx-aes-tests.py`). A process that only
  reads the bus sees ciphertext (G-KEYRING-ISOLATION runs `dbus-monitor` against
  it). Public keys are not authenticated, so a process that can rewrite
  messages on the session bus could substitute its own key. gcr has the same
  limit: the exchange keeps a bus eavesdropper out, and the session bus
  itself stays the same-user trust boundary.
- gcr's versions disagree on a shared secret that starts with a zero byte
  (1 prompt in 256): most leave the zeros out before HKDF, gcr 4.3 and later on
  libgcrypt pads to 192 bytes. The shell leaves them out, as gnome-keyring's
  gcr 3 does (#3338); a client of the padding kind cannot read that one answer
  and the user is asked again or the request fails. No secret is exposed.
- The password exists in this process only: in the dialog's entry, then in
  zeroizing buffers until it is encrypted. `num-bigint` and GTK's text widget
  do not zeroize; copies of the private exponent's integer form and of the
  entry's text may linger in freed memory.
- The name is requested without queueing: if another process owns it, the
  shell does nothing and serves nothing. It allows replacement; a replaced
  prompter tells its clients they are done. While the session is locked every
  prompt is cancelled at once, as GNOME's `KeyringDummyDialog` does.
- Cancel or Escape after the answer closes the dialog even if the client never
  calls `StopPrompting`, so a client that hangs cannot hold the keyboard.

### Decorating shell controls

Extension API v1 `decorate-shell` lets an extension add a tone and a
badge to a shell-owned control. The risk is spoofing: an extension could
tint the power button red to frighten a user into restarting. The
mitigations are attribution and revocation, which the maintainers
accepted for this surface (#1972):

- **A short allowlist.** One anchor: `quick-settings-power`. Adding
  `clock` or any other needs its own issue and an entry here approved by
  a maintainer; `Anchor::ALL` is the only list (`crates/extension/src/decoration.rs`).
  With no battery the pill is hidden and the same anchor marks the
  shutdown button beside it; its action and accessible name stay the
  shell's.
- **Tone and badge only.** Tones are `accent`, `warning`, `error`; the
  badge is a dot or a count of at most two digits. The shell renders
  them. The control's label, icon, action and accessible name are not
  reachable.
- **Always attributed.** The accessible description names the extension
  ("marked by Power Status"), and the Extensions window shows who owns
  each anchor.
- **Visible at enable time.** The capability prompt names each anchor.
- **One owner per anchor.** The most recently enabled extension wins.
- **Immediate revocation.** Quarantine, safe mode, disabling, a crash and
  revoking the capability remove the decoration at once.
- **Never on the lock screen or greeter.** Those surfaces do not host
  the anchors.

Evidence: unit tests in `crates/extension/src/decoration.rs`,
`crates/extension/src/broker/tests.rs` (allowlist, tone, badge, one per
anchor, revocation) and `crates/extension/src/capability.rs` (the prompt
names every anchor).

### System status topics

Extension API v1 `read-system-status` lets an extension subscribe to facts
the shell reads for it. They are read-only: nothing an extension sends
selects a path or a program, and it receives no file contents. What each
topic reveals:

| Topic | Reveals | Does not reveal |
|---|---|---|
| `restart-pending` | That an update is staged, when it was staged, and which mechanism staged it. That tells an extension which kind of system this is, and that it is running without its latest update, possibly a security fix | The image, version, packages or changes |
| `uptime` | Seconds since boot, on subscribing and then hourly, so when the machine was started | Suspend, idle or login times |

- **Granted and revocable.** The Extensions window names both facts in the
  capability's description. Revoking it ends the subscriptions.
- **A short list.** `Topic::ALL` (`crates/extension/src/system_status.rs`)
  is the only one. A new topic needs an entry here, because it widens a
  grant users already gave.
- **Not a secrecy boundary yet.** An unconfined extension can read the same
  facts itself, and a confined one can still read `/proc/uptime` and check
  whether the markers exist ([sandbox](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#sandbox)). The
  capability lets extensions stop doing so before the sandbox denies it.
- **The program it runs.** Only `/usr/bin/bootc status --format=json`, as
  the user, at most every 5 minutes, limited to 10 s and 1 MiB of output.
  `TUNA_SYSTEM_STATUS_ROOT` moves the root for proofs; whoever can set the
  shell's environment already runs code as the user
  ([ADR 0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md)).

Evidence: unit tests in `crates/extension/src/system_status.rs` and
`crates/extension/src/broker/tests.rs`, and proof `G-SYSTEM-STATUS`.

### Extensions in Settings and Setup

Extension API v1 `extend-settings` and `extend-setup` let a manifest add to
Tuna Settings and Tuna Setup, and change them. The risks are a page that
passes for the system's, a setting that is hidden from the user, and code in
a program that changes the system:

- **Only data.** The apps read the manifest and draw it with their own
  widgets. No code of the extension is loaded, and none of its text is read
  as markup.
- **Bounded.** Pages, groups, rows, choices and words have limits, text is
  plain and of limited length, icons are themed names, and links are
  `https:`, `http:`, `help:` or `appstream:`. Unknown keys make the manifest
  invalid (`crates/extension/src/overlay.rs`).
- **The system's own may change, others may only add.** Hiding, renaming and
  everything in Setup need a manifest from a directory that root owns and
  only root can write to. What the user's own adds says which extension
  added it.
- **The way back stays.** Settings' Apps and Extensions pages can't be
  hidden, nor can the steps of Setup that make the account.
- **`run` starts a program as the user**, when the user presses the row, with
  fixed words and no shell. It gives an extension nothing that its own
  program couldn't do, except for one in a `[sandbox]`: a user's own
  sandboxed extension can't use it.
- **A `key` row writes any GSettings key** the manifest names, when the user
  changes the row. The row's title is the extension's word for what it does.
- **Granted and revocable.** As for the other capabilities. The apps check
  `enabled-extensions`, `disable-user-extensions` and `revoked-capabilities`
  themselves, each time they draw.

### Extension search

Extension API v1 `add-search-provider` lets an extension answer overview
searches. It is the only capability that hands an extension something the
user types. The maintainers accepted it with a prefix gate (#1911), and
there is no general search access for extensions:

- **Only behind a declared prefix.** The manifest names one fixed
  `search-prefix`, a word of at least two characters and the space that
  ends it (`ts`). A manifest that asks for the capability without one is
  invalid, so it is never granted.
- **Never the keystroke stream.** The shell matches the prefix itself. The
  extension is sent the words after it, and only when the text starts with
  the prefix and has a word after it. It is told nothing of any other
  search, not even that there was one. From then on it sees the words as
  they are edited, until the text stops matching or the overview closes.
- **The same with the standalone broker** (`TUNA_EXTENSION_BROKER=1`). The
  shell sends the text to the broker only for an extension it addresses, so
  other text never leaves the shell for it. That message holds the whole
  search, prefix included; the broker checks the grant and the prefix again
  and the extension still sees only the words after its prefix.
- **Sensitive.** The Extensions window names the prefix, marks the
  capability "Sensitive permission" and asks before turning the extension
  on, with Cancel as the default. An image that enables an extension by
  default, or a change to `enabled-extensions` outside that window, does
  not ask. Nor does an update that adds the capability to an extension
  that is already on.
- **Unregistered with the extension.** Disabling, a crash, quarantine, safe
  mode and revoking the capability remove its rows at once and end
  delivery.
- **Bounded, attributed rows.** At most 5 per answer, of plain bounded text
  and themed icon names, under the extension's name. Only a row it sent for
  the current search is reported when chosen, and a drawn row is never
  replaced.
- **What the prefix does not hide.** Apps' own search providers
  (`org.gnome.Shell.SearchProvider2`) still receive every search, prefix
  included, as in GNOME. Two extensions may declare the same prefix, and
  both are then sent the words.

Evidence: unit tests in `crates/extension/src/manifest.rs`,
`crates/extension/src/broker/tests.rs`, `crates/extension/src/link.rs`,
`crates/shell-common/src/extensions/remote.rs` and
`crates/extensions-app/src/main.rs`, and proofs `G-EXTENSION-SEARCH`
and `G-EXTENSION-BROKER-SHELL`.

### Extension secrets

Extension API v1 `copy-secret`, under `set-clipboard`, lets an extension put
a secret on the clipboard after the surface the user chose it on has closed
([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#copying-a-secret)). The compositor takes a
client's clipboard only while it has the keyboard, and this is the one way
past that for an extension:

- **One copy for each choice.** The broker accepts it once after the user
  chose a search result, a menu row or a notification button that this
  extension sent, within 180 s. An extension can't change the clipboard on
  its own, nor twice for one choice. It can put another text there than the
  row promised, as with a row's `copy`.
- **Write only.** Nothing about the clipboard comes back.
- **Marked and short-lived.** The selection carries
  `x-kde-passwordManagerHint`. The clipboard history never holds it, also not
  masked. The compositor drops it after 30 s and when the session locks, and
  refuses one that arrives while the session is locked.
- **In no log.** The types it travels in print without their text. The
  shell and the broker forward it and keep no copy.
- **What is left.** While it is there, the focused application can read it,
  as it can any copy. A remote desktop session with clipboard access can too.

Evidence: unit tests in `crates/extension/src/broker/tests.rs`,
`crates/shell-control-schema/src/features/secret_clipboard.rs` and
`crates/compositor/src/x11_selection.rs`, and proof `G-RUNA-EXTENSION-SECRET`.

### Native CI reference observer (not product authority)

`packaging/marlin/vm-lane/tuna-vm-gnome-reference` is a fixed, finite CI
fixture, not a capture grant or a product authorization mechanism. Its root
controller owns `/proc` executable/start-generation observations and private
receipts. Its UID1000 child reads existing public Gio settings and AT-SPI
objects only. Same-UID access to `/proc/<pid>/exe` is **not** assumed:
an actual bus daemon can be non-dumpable without invalidating that daemon.
The fixture does not change dumpability, ptrace policy, proc mounts or bus
security policy.

The child inherits one private packet socketpair, with no listener or host
service. Each request is bound to the spawned child's kernel
`SCM_CREDENTIALS` and independently pinned process generation; socketpair
`SO_PEERCRED` identifies its creator and is not used as sender identity.
Requests cannot supply a PID, executable, command or arbitrary bus address.
Only the existing admitted session bus and the accessibility address
independently read from its pinned `org.a11y.Bus` owner are eligible.
Session-bus owner queries are limited to that launcher and Mutter
DisplayConfig. Accessibility owner queries are limited to the registry and
unique application names in its actual root inventory, refreshed for later
fixture launches.

For a socket observation the child transfers exactly one connected Gio FD.
The controller only inspects its address and kernel `SO_PEERCRED`; it never
reads, authenticates or issues D-Bus calls on the child's stream. It compares
that peer with its own independently connected fixed bus and original
process/socket pins. Separate root-owned read-only, no-autostart connections
resolve exact bus owners to UID/PID and `/proc` executable/hash/start/boot
identities before and after observation. Returned child receipts must match
those independent identities. Truncated packets, foreign senders, extra or
missing FDs, changed peers and unobserved owners fail closed; received FDs
are closed on success and failure. Packets are bounded to 64 KiB, requests
to 12010, trees to 6000 nodes, and all work shares the existing at-most-25s
operation deadline, including connection authentication.

The first terminal operation failure is retained through stop and missing
file probes; the host retrieves it before probing other receipts. This
preserves cause, not a pass: run `41490837174`'s Tuna reference artifact
`13168047462` recorded the UID1000 `/proc/1789/exe` permission failure.
The GNOME artifact `13166824093` retained only a later missing
`snapshot.json` file error after its original prepare failure was
overwritten. Its original cause cannot be recovered from the retained
member, serial command trace or job log. Controlled semantic regressions
are not native qualification; fresh actual reference evidence and physical
UI classification remain required for both legs.

## Current state compared with the target

| Area | Today on `main` | Target |
|---|---|---|
| Extensions | `tuna-shell-gtk` runs Tuna extensions (API v1) as separate processes behind a capability broker: declarative contributions only, no display connection, control socket or capture, with crash, hang, flood and size containment and revocable grants. They are not OS-sandboxed: the user's files and network stay reachable. | Separate, untrusted processes behind a capability broker, with no privileged Wayland socket, native plugin ABI, raw input, clipboard, capture, filesystem or network by default ([architecture](https://github.com/tuna-os/tuna-desktop/blob/main/docs/architecture.md#process-and-authority-boundaries), [extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md)) |
| Shell identity | PID of the compositor's child, checked on the control socket and for capture | Inherited pre-connected socketpair or another production credential, deferred to spek 004 ([ADR 0005](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0005-control-socket-peer-authentication.md#alternatives-considered)) |
| Shell supervision | Compositor-owned child with a finite restart budget and capped backoff ([ADR 0003](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0003-nested-supervision-and-recovery.md), `supervise.rs`) | Production supervision and identity are a 004 gate |
| Activation tokens | Compositor-minted, one-use, 30 s, seat and app-ID bound ([ADR 0002](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0002-shell-control-ipc-envelope.md)) | Binding to `xdg_activation` external tokens deferred to 004 |
| Portal grants | Consent by the GNOME backend; compositor-enforced, revocable grants (above) | Lifecycle accepted for v1 ([ADR 0011](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0011-lock-auth-and-capture-grant-lifecycle.md)); residual risks part of the gate 4 review |

## Known limitations

- **Same-UID boundary.** Shell identity and executable-identity
  checks stop processes that only claim an identity. They do not stop a
  native same-user process, and it needs no `ptrace`: `LD_PRELOAD` into the
  genuine portal or grd binary is enough. Mitigations: a GNOME-style
  screen-sharing and remote-access indicator with Stop, and
  gnome-remote-desktop sessions only while Remote Desktop is enabled in
  gsettings (#1172); pidfd-pinned shell identity (#1171)
  ([ADR 0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md#review-findings-and-dispositions)).
- **Name-based allowlists.** The `org.gnome.Shell` allowlist trusts
  whoever owns an allowlisted well-known name, as GNOME does. A same-user
  process that claims `org.gnome.Settings` first passes it. Those methods
  show OSDs, open search or the app grid, and grab shortcuts: a key with
  Ctrl, Alt or Super, or a media, function or similar key alone. A caller
  cannot grab the keys people type with (`shell_dbus.rs`,
  `caller_may_grab`).
- **Most Tuna extensions are not OS-sandboxed.** v1 bounds what an extension
  can do to the shell (capabilities, sizes, rates, heartbeat, restart
  budget) and strips display and control variables from its environment.
  Only a manifest with a `[sandbox]` table (in-tree: Power Status,
  Syncthing, Valent and BudsLink) also restricts the extension's own filesystem and TCP access;
  otherwise that is the user's ([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#sandbox)).
  Anyone who can write `~/.local/share/tuna/extensions` can already run
  code as the user; `disable-user-extensions` turns those manifests off.
- **Legacy extension sandbox is in-process.** The Rhai engine sets an operation
  budget but no string, array or memory limits (`extensions.rs:103-146`), so
  a script can exhaust the legacy shell host's memory. A Rhai engine bug is
  a shell host bug. The compositor is unaffected: the shell is a separate,
  supervised process.
- **Revocation latency** is the 100 ms scan plus one compositor tick. This is
  not a hard real-time bound under CPU starvation
  ([capture security](https://github.com/tuna-os/tuna-desktop/blob/main/docs/capture-security.md)).
- **Hardware.** Qualification covers the Marlin VM, vkms and CI. The
  physical GPU/support matrix is open
  ([architecture](https://github.com/tuna-os/tuna-desktop/blob/main/docs/architecture.md#decisions-still-open)).
- **Sandboxed app identity** is best-effort metadata and authorizes nothing.
  An X11 window's comes from the X server's client PID, checked against PID
  reuse but weaker than a Wayland client's kernel-pinned peer, so it reaches
  only the published window list. VM gates cover Flatpak apps on the
  source-built image. Snap parsing is unit-tested only, because no VM lane
  runs snapd, and no published image has been qualified for these gates yet
  ([service channel](https://github.com/tuna-os/tuna-desktop/blob/main/docs/portal-service-channel.md#optional-gnome-sandbox-identities-410)).

## Release gates

These must pass before the security claims above can be called release
quality:

- The architecture's cross-cutting gates: apps survive shell and extension
  crashes, lock failure never exposes surfaces or redirects input, and
  capture and remote input use portal consent with compositor-validated
  authorization ([architecture](https://github.com/tuna-os/tuna-desktop/blob/main/docs/architecture.md#cross-cutting-release-gates)).
- Roadmap decision gate 4: the threat model assigns trusted identities and
  lock/auth/portal/capture authority end to end, and specialist review
  leaves no unresolved critical issue. Gate 5: before 1.0, no critical
  lock/capture/input/clipboard/IME regression. Gate 6: before public
  extensions, broker containment criteria pass
  ([roadmap](https://github.com/tuna-os/tuna-desktop/blob/main/docs/roadmap.md#global-decision-gates)).
- Requirements R6 (session/lock), R11 (extension boundary) and R14
  (capture/privileged surfaces) with their security cases
  ([requirements](https://github.com/tuna-os/tuna-desktop/blob/main/docs/requirements.md)).
- The residual risks of [ADR 0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md) and
  [ADR 0011](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0011-lock-auth-and-capture-grant-lifecycle.md), both accepted
  for v1, are part of the gate 4 review
  ([ADR register](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/README.md#decision-register)).

The `portal-security` and `remote-security` CI lanes run the packaged
compositor and GTK shell against the installed GNOME portal stack
(`scripts/tuna-portal-security`, [testing](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing.md)). Their evidence
manifests are [capture-evidence.json](https://github.com/tuna-os/tuna-desktop/blob/main/docs/capture-evidence.json) and
[capture-security-evidence.json](https://github.com/tuna-os/tuna-desktop/blob/main/docs/capture-security-evidence.json).

## Related documents

- [Program architecture](https://github.com/tuna-os/tuna-desktop/blob/main/docs/architecture.md)
- [Portal and D-Bus service integration](https://github.com/tuna-os/tuna-desktop/blob/main/docs/portal-service-integration.md)
- [Extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md)
- [Privacy device enforcement](https://github.com/tuna-os/tuna-desktop/blob/main/docs/privacy-enforcement.md)
- [ADR 0002](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0002-shell-control-ipc-envelope.md),
  [ADR 0003](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0003-nested-supervision-and-recovery.md),
  [ADR 0005](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0005-control-socket-peer-authentication.md)
