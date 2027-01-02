---
sidebar_position: 12
title: "Program architecture"
---

**Status:** Tier 1 (nested developer preview) is implemented; tier 2 (daily-driver candidate) and release qualification remain open and are tracked in [the roadmap](https://github.com/tuna-os/tuna-desktop/blob/main/docs/roadmap.md). Open decisions and release gates below still apply; sections marked *target* describe design that is not yet shipped.  
**Date:** 27 September 2026  
**Name:** Tuna Desktop (Rust Wayland desktop session), formerly Roost. Crates, binaries, packages and environment variables were renamed in [#536](https://github.com/tuna-os/tuna-desktop/pull/536); [#505](https://github.com/tuna-os/tuna-desktop/issues/505) tracks the subsequent compatibility transition.

## Product decision

Build a slop reimplementation of GNOME Shell with a familiar GNOME-inspired overview, panel, quick settings, applications, notifications, workspaces, lock screen, and accessibility behavior. Scope is the shell only (compositor + shell UI): it launches existing GTK/libadwaita applications unchanged and does not reimplement them. It does not load existing GNOME Shell extensions, implement private Mutter APIs, or claim GNOME upstream status without agreement.

The parity target is a named, pinned GNOME release and configuration on the same hardware. GNOME-required window behavior remains part of that target; alternative or scrollable tiling modes and third-party extensions are optional capabilities.

## Process and authority boundaries

- **Compositor:** Rust process built with Smithay. Owns seats, outputs, focus, stacking, workspace/window state, input routing, frame scheduling, capture authorization, and privileged protocol exposure. It remains authoritative when the shell is slow or disconnected.
- **Shell host (`runa-tuna`, or the deprecated `tuna-shell-gtk`):** one supervised Wayland client, containing panel, overview, launcher, and quick settings. Runa draws its surfaces with Rune ([ADR 0027](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0027-rune-shell.md)), the other with GTK4/libadwaita ([ADR 0006](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0006-gtk4-libadwaita-shell.md)). It sends intent through a versioned control API, reusing the toolkit-free core modules in `crates/shell-host`. It never owns focus or window policy.
- **Recovery and lock:** minimal recovery affordance is available when the shell is absent. Lock state remains in the compositor; unlock requires a reviewed authentication path. Production credential binding and lock implementation are release-gate decisions.
- **Extensions (target):** separate, untrusted processes behind a capability broker. No privileged compositor Wayland socket, arbitrary native plugin ABI, raw input, clipboard, capture, filesystem, or network access by default. Wasmtime is a later optional worker implementation, not the security boundary by itself. Neither the separate-process isolation nor the capability broker is shipped; both remain release-gated work.
- **Extensions (current):** `crates/shell-gtk/src/extensions/` runs declarative Tuna extensions (API v1) as separate processes behind a capability broker ([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md)); the legacy in-process Rhai host in `tuna-shell-host` was retired in #1261.
- **System integration:** reuse system services and portals where appropriate. The portal backend mediates consent; compositor-enforced grants authorize capture and are revocable.

Use Smithay/calloop's event model initially. Pointer/input/frame paths must not synchronously wait for shell, extensions, search, disk, or network work. The shell is moving from GTK4/libadwaita ([ADR 0006](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0006-gtk4-libadwaita-shell.md), deprecated) to Rune ([ADR 0027](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0027-rune-shell.md)); accessibility and visual parity remain acceptance criteria.

## Crate layers

The process boundaries above are also crate boundaries. `scripts/tuna-crate-boundaries` checks them in CI's `check` job against the rules in `.crate-boundaries.toml`, after [#784](https://github.com/tuna-os/tuna-desktop/issues/784) found the backlight reader and DRM discovery depending on the wire-schema crate to name an output. The checker follows each crate's normal and build dependencies transitively, resolving features from that crate alone (a feature another crate turns on does not count against it); development dependencies are not followed. A failure names the crate, the forbidden package, the dependency path that pulls it in and the rule's reason.

| Layer | Crates | May use | Must not reach |
| --- | --- | --- | --- |
| Domain record | `tuna-output`, `tuna-background` | serde | any other workspace crate, Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, D-Bus, `postcard`/`tuna-shell-control`, PipeWire, KMS/input libraries, X11 |
| Shared settings model | `tuna-magnifier` | serde_json, rustix; GIO only through its `gio` feature | the same, GLib/GIO excepted with all features |
| Wire protocol | `tuna-shell-control` | postcard, `tuna-output`; GIO only through its `gio` feature | Wayland, GTK, GdkPixbuf/Pango/Cairo, D-Bus (zbus), PipeWire, KMS, X11, other workspace crates |
| Protocol state machine | `tuna-auth-prompt` | `tuna-shell-control`; GTK only through its `gtk` feature | Wayland, D-Bus, PipeWire, KMS, X11, other workspace crates |
| Hardware reader | `tuna-backlight` | libc, `tuna-output` | Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, D-Bus, `postcard`/`tuna-shell-control`, PipeWire, X11, other workspace crates |
| Service client | `tuna-gdm` | GIO's D-Bus | Wayland, GTK, GdkPixbuf/Pango/Cairo, `postcard`/`tuna-shell-control`, PipeWire, KMS, X11, workspace crates |
| Login passkeys | `tuna-login-passkeys` ([login-passkeys.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/login-passkeys.md)) | std | everything else, workspace crates included: root runs it |
| IBus wire | `tuna-ibus` | GIO's GVariant | Wayland, GTK, GdkPixbuf/Pango/Cairo, D-Bus (zbus), `postcard`/`tuna-shell-control`, PipeWire, KMS, X11, workspace crates |
| Print client | `tuna-ipp` | std, libc | Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, D-Bus, `postcard`/`tuna-shell-control`, PipeWire, KMS, X11, workspace crates |
| In-process decoder | `tuna-wallpaper` | pure-Rust image decoders, `tuna-background` | Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, D-Bus, `postcard`/`tuna-shell-control`, PipeWire, KMS, X11, other workspace crates |
| Isolated decoder process | `tuna-wallpaper-svg` | GdkPixbuf, librsvg through GLib | Wayland, GTK, D-Bus, `postcard`/`tuna-shell-control`, PipeWire, KMS, X11, workspace crates |
| Compositor | `tuna-compositor` | Smithay, the Wayland server, zbus, GIO, PipeWire, KMS | GTK, GdkPixbuf/Pango/Cairo, `tuna-shell-host`, `tuna-auth-prompt`, `tuna-osk` and every other process crate |
| Shell clients | `tuna-shell-host`, `tuna-shell-gtk`, `tuna-greeter` | Wayland client, GTK, GIO, zbus, the wire protocol | Smithay, `wayland-server`, every process crate |
| Shell services | `tuna-shell-agents` ([ADR 0024](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0024-runa-polkit-keyring-consent.md)) | GLib and GIO (D-Bus), rustix, libc, zeroize, the keyring exchange's `aes`, `cbc`, `hkdf`, `sha2` and `num-bigint` | GTK, Rune, Wayland, `postcard`/`tuna-shell-control`, PipeWire, KMS, X11, workspace crates |
| Toolkit widget | `tuna-osk` | GTK | Smithay, `wayland-server`, D-Bus, PipeWire, KMS, workspace crates other than `tuna-shell-control` (the session keyboard types through the compositor) |
| X11 frames client | `tuna-x11-frames` | GTK, X11 | Smithay, `wayland-server`, the wire protocol, D-Bus, PipeWire, KMS, workspace crates |
| Identity service | `tuna-identityd` | zbus, oo7 (Secret Service), p2panda-core, matrix-sdk-crypto (device keys, 4S), ureq (Matrix client-server API) | Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, the wire protocol, PipeWire, KMS, X11, workspace crates |
| Accounts portal | `tuna-portal-accounts` | zbus | Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, the wire protocol, PipeWire, KMS, X11, workspace crates |
| Passkey host | `tuna-passkeys` ([passkeys.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/passkeys.md)) | zbus, serde_json | Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, the wire protocol, PipeWire, KMS, X11, workspace crates |
| Cloud drive service (packaged, not enabled) | `tuna-clouddrive` ([ADR 0020](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0020-cloud-drive-service.md)) | zbus, rustix (file access that follows no symlink), sha2, serde_json (its records), url (checks web addresses), ureq with rustls, roxmltree, base64 and percent-encoding (its WebDAV engine), zeroize (account passwords) | Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, the wire protocol, PipeWire, KMS, X11, workspace crates |
| Attended-help invitations and pairing handshake (library only) | `tuna-assist` ([ADR 0022](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0022-attended-remote-assistance.md), [ADR 0023](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0023-remote-assistance-pairing-handshake.md)) | p2panda-core (the `VerifyingKey` and `Signature` types), pakery-core, pakery-cpace and pakery-crypto (CPace; unaudited, exact pins, LAN use only), curve25519-dalek (only to state its minimum version), hmac and sha2 (key confirmation and transcript hash), rand (the system's random source), subtle (constant-time comparison), zeroize (wiping secrets) | Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, D-Bus, the wire protocol, PipeWire, KMS, X11, workspace crates |
| Attended-help LAN transport and service | `tuna-assisted` ([ADR 0023](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0023-remote-assistance-pairing-handshake.md)) | `tuna-assist`, iroh (QUIC, no relay or port mapper; mDNS is the only address lookup), tokio, zbus, netdev (interface addresses), p2panda-core, sha2 (the host label), zeroize (the code); `postcard` only as iroh's own encoding | Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, `tuna-shell-control`, PipeWire, KMS, X11, other workspace crates |
| Attended-help host and helper app | `tuna-assist-app` ([ADR 0028](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0028-remote-assistance-consent-and-view-only.md)) | GTK, libadwaita, zbus (`org.tunaos.Assist1` only), zeroize (the code) | Smithay, `wayland-server`, the wire protocol, PipeWire, KMS, workspace crates |
| New-computer transfer list: format and checks | `tuna-transfer-list` ([ADR 0036](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0036-new-device-setup-threat-model.md)) | serde, serde_json, url and idna (server names), roxmltree (the XKB registry) | Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, D-Bus, the wire protocol, PipeWire, KMS, X11, workspace crates |
| New-computer transfer app | `tuna-transfer-app` | `tuna-transfer-list`, `tuna-restorable`, GTK, libadwaita, GIO (GSettings, and running `flatpak` and `ibus`), roxmltree (IBus components in a sandbox), tempfile | Smithay, `wayland-server`, zbus, the wire protocol, PipeWire, KMS, other workspace crates |
| Extensions window | `tuna-extensions-app` ([extensions.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md)) | GTK, libadwaita, GIO (GSettings, D-Bus), serde_json, rustix, `tuna-extension` (manifests, `tuna-extensions dev`), `tuna-restorable` | Smithay, `wayland-server`, gtk4-layer-shell, gtk4-session-lock, the wire protocol, PipeWire, KMS, other workspace crates |
| Apps' saved state | `tuna-restorable` ([session-restore.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/session-restore.md)) | GTK, GLib, libc (`dlsym` of the patched GTK's API) | Smithay, `wayland-server`, D-Bus stacks, the wire protocol, PipeWire, KMS, workspace crates |
| Coding-agent tools | `tuna-mcp` | GIO (GSettings), `tuna-extension` (manifest discovery), serde_json | Wayland, GTK, GdkPixbuf/Pango/Cairo, D-Bus stacks, the wire protocol, PipeWire, KMS, X11, other workspace crates |
| Input method engine | `tuna-dictation` ([dictation.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/dictation.md)) | GIO (IBus's D-Bus, GSettings), `tuna-ibus`, serde_json; drives Hex (`hex` or `flatpak run`) as child processes | Wayland, GTK, GdkPixbuf/Pango/Cairo, zbus, the wire protocol, PipeWire, KMS, X11, other workspace crates |
| Agent registry | `tuna-agent` | std only | any other workspace crate, Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, D-Bus, `postcard`/`tuna-shell-control`, PipeWire, KMS, X11 |
| Agent screen sandbox (not packaged, off by default) | `tuna-agent-screen` ([ADR 0035](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0035-agent-screens.md)) | rustix, libc, serde_json, signal-hook; runs `bwrap` | Wayland, GTK, GLib/GIO, GdkPixbuf/Pango/Cairo, D-Bus, `postcard`/`tuna-shell-control`, PipeWire, KMS, X11, workspace crates |
| Crash-to-agent service | `tuna-crash-agent` | GIO (GSettings, D-Bus), serde_json, `tuna-agent` | Wayland, GTK, GdkPixbuf/Pango/Cairo, zbus, the wire protocol, PipeWire, KMS, X11, other workspace crates |

No crate links a process crate (`tuna-compositor`, `tuna-shell-gtk`, `tuna-greeter`, `tuna-x11-frames`, `tuna-wallpaper-svg`, `tuna-identityd`, `tuna-mcp`, `tuna-crash-agent`, `tuna-portal-accounts`, `tuna-clouddrive`, `tuna-assist-app`, `tuna-transfer-app`, `tuna-extensions-app`, `tuna-passkeys`); each runs as its own process. Vendored crates under `third-party/` are dependencies, never rule subjects.

Known violations are dated `[[exception]]` entries with a tracking issue; none is recorded.

To change the layering:

- A new workspace crate fails the check until a rule names it: add it to the layer it belongs to, or a new `[[rule]]` with a `reason`.
- A new forbidden family goes in `[families]` as package-name globs. Use `features = "default"` for a rule that only holds without the crate's opt-in adapter features.
- Loosening a rule is an architecture change: say why in the pull request and update the table above. A violation that cannot be fixed in the change that finds it becomes an `[[exception]]` with `crate`, `dependency` (the first forbidden package the checker reports), `recorded` date, `issue` link and `reason`. An exception that no longer matches fails the check, so the fix deletes it.
- Run `scripts/tuna-crate-boundaries` (or `just crate-boundaries`); its self-test is `scripts/tests/test_crate_boundaries.py`.

## Delivery tiers

1. **Nested developer preview:** nested compositor, floating windows, focus/workspaces, one shell host, overview trigger/window list, restart and resynchronization, GLES-over-EGL rendering, lock prototype, lifecycle harness. The pinned nested backend has no software-rendering fallback, so this tier requires a working EGL implementation ([ADR 0001](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0001-nested-backend-smithay-pin.md)); Mesa llvmpipe satisfies it in VMs and CI. Not a secure daily-driver session.
2. **Daily-driver candidate:** DRM/KMS via logind/libseat, multi-output/hotplug, XWayland, clipboard/drag-and-drop, IME/accessibility, secure lock/auth, suspend/resume, portals, settings/session integration, support matrix, conformance and fault tests. Ship only after security/usability gates.
3. **Later measured work:** optional tiling variants, public extension distribution and broader physical-device qualification. Required RemoteDesktop, color/HDR and other GNOME capabilities remain in v1; ADR 0008 permits explicitly named emulated-device evidence for its listed hardware-only rows while deferring their physical-device qualification.

## Program speks

The delivery order, dependencies, acceptance-evidence map, decision gates, and research rules are maintained in [the program roadmap](https://github.com/tuna-os/tuna-desktop/blob/main/docs/roadmap.md). The Spektacular registry contains:

0. Program baseline and technical spikes.
1. Nested compositor and shell recovery (first buildable vertical slice).
2. Shell workflow parity.
3. Hardware session and application compatibility.
4. Secure session, accessibility, and system integration.
5. Extension broker and public API (optional post-core capability).
6. Performance, packaging, and release readiness.
7. GNOME 51 animation parity (required capability and performance evidence).

Each spek has its own draft `plan.md`, `context.md`, and `research.md`; plans remain drafts until dependencies and evidence are reviewed. The first spek does not claim full desktop parity.

## Cross-cutting release gates

- Apps remain connected through ordinary shell and extension crashes; compositor crashes are reported as session failures.
- Lock failure never exposes application surfaces or redirects input to them.
- Capture and remote input use portal consent and compositor-validated authorization.
- Keyboard and screen-reader journeys, IME, RTL, large text, reduced motion, and localization are tested end to end.
- Same-hardware GNOME comparison reports startup, idle CPU, whole-session PSS, input latency, frame pacing and soak growth. Targets are based on a pinned baseline and reproducible traces. GPU and total-power comparisons are follow-up work under ADR 0008, not v1 comparison gates.
- Recovery from a failed shell/config/package upgrade reaches a login-capable session without deleting user data.

The [security model](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md) consolidates the threat model, trust boundaries, current-versus-target state and known limitations behind these gates.

## Decisions still open

The historical baseline decision in [ADR 0007](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0007-gnome51-marlin-baseline.md) selects **GNOME 51 on the Marlin image family** as the parity/performance comparator. [ADR 0008](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0008-v1-beta-track-and-release-scope.md) broadens the v1 target to **every TunaOS variant**, each qualified from its own image digest or explicitly unsupported with a recorded reason. The published Marlin GNOME image measured on October 4 contained GNOME Shell 50.5; a GNOME 51 comparison must identify its separately upgraded reference payload. See [the current roadmap](https://github.com/tuna-os/tuna-desktop/blob/main/docs/roadmap.md) for actual qualification and release limits.

Remaining qualification includes the physical GPU/support matrix beyond the Marlin VM, reviewed same-UID/service authority boundaries, GNOME-required window behavior, the key-specific [settings compatibility map](https://github.com/tuna-os/tuna-desktop/blob/main/docs/settings-map.md), complete portal/capture grant lifecycles and bootc packaging/rollback. Existing implementation and acceptance are recorded in [the roadmap](https://github.com/tuna-os/tuna-desktop/blob/main/docs/roadmap.md) and [parity ledger](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity-ledger.md); these are not all unstarted architecture decisions.

Current backend reality: the compositor runs nested (winit) or as a DRM/KMS hardware session (libseat, udev, GBM/EGL, libinput), chosen automatically by whether a host display exists. The hardware path is exercised on vkms in CI and in actual Marlin VM lifecycle lanes. Real-GPU, final-image and all-variant release qualification remain separate evidence gates tracked on the roadmap board.
