---
sidebar_position: 21
title: "extensions"
---

Tuna extensions are separate programs that add bounded, declarative
pieces to the shell: a top-bar indicator or menu, a Quick Settings
toggle, notifications, and hiding the tray icons they replace. The
default GTK shell (`tuna-shell-gtk`) runs them through extension API v1.
This is the first slice of spek 005, "Extension broker and public API",
and follows [ADR 0012](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0012-out-of-process-panel-applet-contract.md)'s
declarative applets. Which GNOME Shell extensions are ported, and how, is
in [extension ports](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extension-ports.md).

The legacy shell's in-process Rhai scripts are described
[below](#legacy-rhai-scripts-in-tuna-shell-host). The planning record
that v1 implements part of is under
[Architecture and constraints](#architecture-and-constraints).

## Tuna extensions (API v1)

Status: experimental. The wire protocol, manifest keys and capability
names follow ADR 0012's versioning rule: within a major the schema is
append-only. Nothing is listed in [API stability](https://github.com/tuna-os/tuna-desktop/blob/main/docs/api-stability.md) yet.

### What an extension is

- **A manifest**, `<id>.toml`, in `tuna/extensions/` under an XDG data
  dir: `/usr/share` or `/usr/local/share` for the system's own
  extensions, `~/.local/share` for the user's. When an id appears more
  than once, the system copy wins. Trust follows the directory, not the
  variable that named it: a directory under the user's home or
  `$XDG_DATA_HOME` (the home Flatpak export directory that leads
  `$XDG_DATA_DIRS` on an installed session), or one that root does not own
  or that the group or others can write to, is a *user* directory. It is
  searched after the system ones and `disable-user-extensions` covers it
  (#1658).
- **A binary** the manifest names. The shell starts it with one end of a
  socket pair as its standard input. That is the whole connection: there
  is no socket path to find or spoof.
- **Capabilities** the manifest declares. Enabling the extension grants
  them. The user can revoke any one later.

```toml
id = "org.tuna.extensions.Tailscale"
name = "Tailscale"
description = "Connect, disconnect and choose an exit node"
exec = "/usr/libexec/tuna-extensions/tuna-ext-tailscale"
api = 1
capabilities = ["add-quick-settings-toggle", "send-notification", "supersede-tray-items"]
license = "GPL-3.0-or-later"
gnome-uuid = ["tailscale-gnome-qs@tailscale-qs.github.io"]

[[supersedes-tray-item]]
id = "tailscale"
process = "tailscale"
```

Unknown keys and unknown capability names make the manifest invalid, so
a typo can never silently grant something. A system manifest needs an
absolute `exec`. A user manifest may name a binary relative to its own
directory. `gnome-uuid` lists the GNOME Shell extensions this one
replaces, for [settings migration](#settings-and-the-extensions-window).

### Capabilities

Everything else is denied. No capability reaches input, the clipboard,
pixels, window contents, the compositor, the shell control socket or
capture.

| Capability | What it allows |
|---|---|
| `add-indicator` | An icon in the top bar: its own button, with an optional label and tooltip, that reports presses, or a status icon among the system indicators |
| `add-panel-menu` | A top-bar button that opens a menu of declarative rows |
| `add-quick-settings-toggle` | A Quick Settings toggle, optionally with a menu of rows |
| `send-notification` | Shell notifications, rate-limited |
| `supersede-tray-items` | Hide the StatusNotifier tray items named in the manifest while the extension runs |

A request for a capability the manifest never declared is a protocol
violation and closes the connection. A request for a declared capability
that has been revoked is refused, and the extension keeps running.

### Protocol

Each frame is a 4-byte big-endian length followed by UTF-8 JSON, at most
64 KiB (`crates/extension/src/protocol.rs`). The first request must be
`hello` with `api` 1 and the manifest's `id`. The shell answers
`welcome` with the capabilities granted now.

| Extension to shell | Needs |
|---|---|
| `hello {api, id}` | first and only once |
| `set-indicator {key, icon, label, tooltip, area}` | `add-indicator` |
| `set-panel-menu {key, icon, label, tooltip, items}` | `add-panel-menu` |
| `set-toggle {key, title, subtitle, icon, active, menu_title, items}` | `add-quick-settings-toggle` |
| `remove {key}` | none |
| `notify {title, body, icon}` | `send-notification` |
| `pong {serial}` | none |

| Shell to extension | When |
|---|---|
| `welcome {api, granted}` | after hello |
| `activate {key, active}` | an indicator or menu button was pressed, or a toggle switched (`active` is the requested state) |
| `menu-item {key, item}` | a menu row was chosen; only rows the extension drew are ever reported |
| `ping {serial}` | heartbeat, every 5 s |
| `denied {request, reason}` | a request was refused; the extension keeps running |
| `shutdown` | the extension is being turned off |

Sending a contribution again with the same `key` updates it in place.
Menu rows have `id`, `label`, `icon` and `kind` (`action`, `check`,
`radio`, `header` or `separator`), plus `checked` and `sensitive`.
Icons are themed icon names only, never paths or URIs. Text is plain
(never markup), bounded, and free of control characters, line and paragraph separators and bidi controls. It holds on every path: the Extensions window shows manifest and fault text as plain text, and a fault never repeats bytes the process sent.

An indicator's optional `area` says where it sits. `panel`, the default,
is its own button left of the tray that reports presses, like GNOME's
`Main.panel.addToStatusArea`. `quick-settings` is a status icon inside
the Quick Settings button, like a `QuickSettings.SystemIndicator` that
GNOME's `addExternalIndicator` adds. It sits after the privacy indicators
(remote access, microphone, camera, location) and before the rest of the
system indicators. One extension's icons stay together, in key order.
Pressing it opens Quick Settings and reports nothing. It shows no
tooltip, as in GNOME: its label, or else its tooltip, is its accessible
name. An area the shell doesn't know becomes `panel`, and so does every
area on a shell that predates `area`.

### Icons

Icon names resolve in the user's icon theme first. An extension can
ship its own icons in a hicolor tree under `tuna/extensions/icons/` in
any data dir (for example
`/usr/share/tuna/extensions/icons/hicolor/scalable/status/tailscale-symbolic.svg`).
The shell adds those directories to its icon search path after the
theme's own, so such icons add names and never replace a theme's icon.
Name `-symbolic` SVGs that way so they follow the panel's colour.

### Writing one in Rust

The `tuna-extension` crate is the SDK as well as the shell's broker.
`Extension::connect` says hello, answers the heartbeat, and points
standard input at `/dev/null` so programs the extension starts never
inherit the connection:

```rust
use tuna_extension::protocol::{Event, Request};
use tuna_extension::sdk::Extension;

let mut ext = Extension::connect("org.example.Hello")?;
ext.send(&Request::SetIndicator {
    key: "cell".into(),
    icon: "face-smile-symbolic".into(),
    label: "Hi".into(),
    tooltip: String::new(),
    area: Default::default(),
})?;
while let Some(event) = ext.next_event()? {
    if let Event::Activate { key, .. } = event {
        eprintln!("pressed {key}");
    }
}
```

`next_event_timeout` suits extensions that poll a service between
events. The shell's pings don't postpone its timeout: after answering one
it re-arms the read with the time left. `Extension::sender` returns a handle that other threads can send
from. An extension that stops reading its events misses the heartbeat
and is restarted. The sample, `crates/extension/src/bin/hello.rs`
(`tuna-extension-hello`), shows an indicator, a toggle with a menu and a
notification.

### Limits and crash containment

| Bound | Value |
|---|---|
| Frame size | 64 KiB, or the connection closes |
| Contributions per extension | 8 |
| Menu rows | 32 |
| Text / notification body | 256 / 1024 bytes |
| Request rate | 50/s sustained, burst 100, or the connection closes |
| Notifications | burst 5, then one every 2 s; excess refused |
| Hello | within 10 s of launch |
| Heartbeat | ping every 5 s; an unanswered ping by the next one is a hang |
| Outgoing queue | 256 events; a full queue disconnects |
| Restarts | 3 within 60 s, after 1, 2 and 4 s, then off for the session |

A crash, hang, malformed or oversized frame, flood, spoofed id or
undeclared capability counts as one failure
(`crates/extension/src/broker.rs`, `supervisor.rs`). Its indicators,
toggles and tray superseding go at once. When the restart budget is
spent, the shell posts a notification saying which extension was turned
off and why. The extension stays off until the next login, or until
Restart in the Extensions window.

The extension's I/O runs on its own threads. The shell never waits on
an extension. Reads apply back-pressure to the extension, and writes go
through a bounded queue.

### Process environment

The shell rebuilds the environment from an allowlist: home, locale,
`XDG_*` dirs, the session bus address, a fixed `PATH`, and
`TUNA_EXTENSION_ID`. There is no `WAYLAND_DISPLAY` or `DISPLAY`, so an
extension has no display connection and draws only through the shell.
No compositor or shell control socket variable is passed either.
Resource limits apply: no core dumps, 256 open files, and 2 GiB of
address space.

v1 does not sandbox the filesystem or the network. Extensions run as the
user, so a Tailscale or Syncthing extension can reach its daemon's local
socket or port. Same-user processes are out of scope
([ADR 0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md)). The boundary v1
enforces is what an extension can do *to the shell*. A per-extension
systemd scope or bubblewrap profile is further work.

### Superseding tray items

An extension that replaces an app's tray icon names it in
`[[supersedes-tray-item]]` (`id`, `title` and/or `process`; every named
field must match) and holds `supersede-tray-items`. While the extension
runs (welcomed, with the grant) the tray hides matching items. The
item's process is never touched. When the extension is disabled,
revoked, crashes or is turned off for the session, the item comes back
on the next tray update. `process` is matched against the basenames of
the owner's executable and `argv[0]`, so `tailscale systray` matches
`process = "tailscale"` (`crates/extension/src/tray.rs`,
`crates/shell-gtk/src/tray.rs`).

### Settings and the Extensions window

`org.tuna.shell.extensions`:

| Key | Meaning |
|---|---|
| `enabled-extensions` (`as`) | Ids to run |
| `disable-user-extensions` (`b`) | Ignore extensions under `~/.local/share` |
| `revoked-capabilities` (`a{sas}`) | Id to the capabilities taken back. A running extension restarts without them at once |
| `gnome-migrated` (`b`) | Set after the one-time import below |

On first start the shell reads GNOME Shell's `enabled-extensions`, but
only a list the user set. An extension that lists a `gnome-uuid` is then
enabled exactly when the user had that GNOME extension enabled. An
image's own default list (a gschema override or system dconf) is the
image's choice, not the user's, and is ignored, as the dock ignores it.
An image enables Tuna extensions through `org.tuna.shell.extensions`
instead. Tuna Desktop itself enables none, as GNOME enables no
extension.

`tuna-extensions` (Extensions in the app grid) lists the installed
extensions with what each may do. It turns them on and off, revokes
single capabilities, and shows the last failure with a Restart button.
It reads live state from the shell's `org.tuna.Shell.Extensions`
(`List`, `Restart`, `Reload`, signal `Changed`) on the session bus.

### Evidence

- `cargo test -p tuna-extension`:
  - the capability matrix: every request succeeds only with its grant;
  - spoofing, a bad API version, a second hello, malformed and oversized
    frames, floods, revocation, the heartbeat, and events only for rows
    the extension drew;
  - process-level containment with real processes
    (`crates/extension/tests/process.rs`): crash, hang, spoofed id,
    undeclared capability, flood, an orphaned child, and an oversized
    raw frame.
- `cargo test -p tuna-shell-gtk extensions:: tray::`: the lifecycle
  (enable, disable, crash loop, notice, manual restart, stale
  connections) and tray superseding on hide, restore, crash and revoke.
- Proof `G-EXTENSIONS` (`scripts/tuna-gtk-shell-proof`): in a nested
  session the sample is enabled through gsettings and draws its
  indicator, which reacts to a press. It hides a tray item while it runs.
  The sample is then killed (SIGKILL) and made to fail on every relaunch.
  The item comes back at once and stays while the restart budget runs
  out and the extension is turned off. After Restart from
  `org.tuna.Shell.Extensions` it hides again, and it comes back when the
  sample is disabled. `--extensions-only` runs this gate alone.

## Legacy: Rhai scripts in tuna-shell-host

Small Rhai scripts can extend the shell without rebuilding it. A script
can add a bar cell, set a dock badge and post user-visible notes.

**Only the legacy `tuna-shell-host` runs them.** The host lives in
`crates/shell-host/src/extensions.rs` and is driven from the legacy panel
(`crates/shell-host/src/panel.rs:1781-1787`). The default GTK shell
(`tuna-shell-gtk`, [ADR 0006](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0006-gtk4-libadwaita-shell.md)) loads no
scripts. To try them, choose the legacy shell with
`TUNA_SHELL_BIN=tuna-shell-host` ([packaging](https://github.com/tuna-os/tuna-desktop/blob/main/packaging/README.md)).

### Install

Copy a `.rhai` file into `$XDG_DATA_HOME/tuna-shell/extensions/`. The
default is `~/.local/share/tuna-shell/extensions/`
(`extension_dir()` in `extensions.rs`, `DATA_DIR_NAME` in `favorites.rs`).
When neither `XDG_DATA_HOME` nor `HOME` is an absolute path, no scripts are
loaded. The shell rescans the directory on its status tick, every two
seconds, and compares file modification times. Adding, editing or
deleting a file takes effect without a restart.

### API (allowlist; nothing else is reachable)

- `bar_cell(text, icon)`: contribute the strip cell (text plus an icon name
  from the theme).
- `on_press(id)`: declare the press action id for the cell.
- `press(id)`: optional script function the shell calls on press.
- `dock_badge(text)`: contribute the dock badge text.
- `notice(text)`: record a user-visible note.
- `print(text)`: captured into notes (never reaches stdout).

### How scripts run

Scripts run on the shell host's status tick with an operation budget of
`MAX_OPS` (200,000 Rhai operations). They are kept off the paint and event
paths. Painters read only the cached plain-data `ScriptOutput`. A press on
the strip is queued and delivered to the script's `press` function on the
next tick.

The engine replaces the module resolver with a dummy, so `import` cannot
read files. It silences `debug`, captures `print`, and registers only the
functions above (`extensions.rs:100-146`). There is no filesystem, network
or process surface. A script that fails is disabled with a visible note
naming the reason. Failures include a parse error, a runtime error, an
exceeded budget and a failing press handler. Fix the file and the shell
reloads it.

### Example

`crates/shell-host/sample-extensions/hello_cell.rhai` is a greeting cell
that notes its own presses.

### What this host is not

This is containment inside the shell process, not process isolation.

- Scripts share the shell host's address space and thread. A Rhai engine
  bug is a shell host bug.
- The engine configures no string, array or memory limits, so a script can
  exhaust the shell host's memory within its operation budget.
- Any process running as the user can write to the extension directory.
- The compositor is unaffected by all of this: the shell is a separate,
  supervised process, and apps stay connected across a shell restart
  ([ADR 0003](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0003-nested-supervision-and-recovery.md)).

These limits are recorded in the [security model](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md#known-limitations).

## Architecture and constraints

The rest of this page is the spek 005 planning record that the API v1
above implements in part. v1 covers declarative indicators, panel menus,
Quick Settings toggles, notifications and tray superseding. It does not
cover search providers, layout requests, layer-shell applets, an OS
sandbox or a Wasmtime worker.

### Scope and constraints

A public extension adds bounded, declarative contributions through
explicitly granted, revocable capabilities. Examples are indicators,
search results and layout requests. By default an extension cannot:

- observe raw input, keystrokes, the clipboard, pixels or window contents;
- read or write arbitrary files or use the network;
- inject input or drive window management directly;
- obtain capture, remote input or permission escalation through its own
  grants. Those keep their independent portal consent and compositor
  authorization ([capture security](https://github.com/tuna-os/tuna-desktop/blob/main/docs/capture-security.md)).

Example capability names from spek 005 are `read-workspace-summary`,
`add-indicator`, `add-search-provider` and `request-layout-change`. Any
future network permission is explicit, scoped, revocable and tested.

### Threat model

Extensions are untrusted code. The authority model follows the
[security model](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md):

- **Authority.** An extension holds only its granted capabilities. It never
  receives the compositor's privileged Wayland socket, the shell control
  socket or the shell's capture authority.
- **Isolation.** The operating-system process boundary and the broker's
  host-call policy are the security boundary. One process runs per
  extension, or per explicitly grouped package, supervised outside the
  compositor and the shell. WebAssembly guest isolation alone is not
  sufficient. Wasmtime may later run inside an isolated worker, but only
  after host imports, fuel, memory, filesystem and network permissions,
  and crash behaviour have security tests.
- **Crash and resource containment.** A crash, timeout, oversized message,
  memory or fuel exhaustion, or protocol violation disables that extension
  for the session with a user-visible diagnostic. The shell and compositor
  stay responsive. Each capability has a CPU/time budget, memory budget,
  message quota, restart policy and audit logging.
- **Revocation.** Revoking a grant while the extension runs stops broker
  and service access within a documented bound.

The first slice of this architecture, a panel applet contract, is proposed in
[ADR 0012](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0012-out-of-process-panel-applet-contract.md).

### IPC options

| Option | Fit |
|---|---|
| Native library loaded into the compositor or shell | Rejected. No native plugin ABI is allowed (spek 005 constraint, [architecture](https://github.com/tuna-os/tuna-desktop/blob/main/docs/architecture.md#process-and-authority-boundaries)). |
| In-process interpreter (the current Rhai host) | Acceptable only for the legacy shell's local scripts. It cannot provide crash, memory or revocation containment. |
| Separate process speaking a broker protocol over a private Unix socket or socketpair | Preferred. It matches the control socket's framing and limits ([ADR 0002](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0002-shell-control-ipc-envelope.md)) and its peer authentication ([ADR 0005](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0005-control-socket-peer-authentication.md)). An inherited socketpair avoids a connectable path. |
| Separate process on the session bus | Possible for providers that already speak D-Bus, such as GNOME search providers. Bus names are not identity, so the broker still authenticates the process and enforces quotas. |
| Wasmtime guest inside a broker-supervised worker | Later and optional; the worker process, not the guest, is the boundary |

### Constraints from the compositor/shell split

- The compositor stays authoritative and never waits on extension work. No
  extension call runs on the input or frame path
  ([architecture](https://github.com/tuna-os/tuna-desktop/blob/main/docs/architecture.md#process-and-authority-boundaries)).
- The shell is a supervised child that restarts from a finite budget. A
  broker must survive, or cleanly resynchronize across, shell restarts, as
  the shell resynchronizes with a full snapshot ([ADR 0003](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0003-nested-supervision-and-recovery.md)).
- The shell renders extension UI from bounded declarative data. Search
  providers are asynchronous, cancellable and rate-limited, as the
  existing remote search providers are (`crates/shell-gtk/src/providers.rs`).

### Why in-process extensions are out of scope for public extensions

GNOME Shell loads extensions as JavaScript in its own process. There they
can monkey-patch any shell object, block the compositor's main loop, and
take the session down with them. Tuna Desktop's roadmap excludes
"in-process shell extensions" and "an unbounded plugin authority model"
([roadmap](https://github.com/tuna-os/tuna-desktop/blob/main/docs/roadmap.md)). An in-process extension cannot be revoked,
quota-limited or crash-contained in a way a reviewer can verify.

### Example use cases

- Panel indicators: weather, build status, a VPN state cell. These are
  declarative text, icon and press actions, like the current Rhai cell.
- Dock badges and counters.
- Additional overview search providers.
- Layout and tiling policy requests, applied by the compositor after
  validation.
- Keyboard-shortcut actions that run a granted, declarative action.

### Comparison with GNOME Shell extensions

| | GNOME Shell | Tuna Desktop target |
|---|---|---|
| Where code runs | Inside the shell/compositor process | Separate supervised process per extension |
| API surface | Any internal shell object | A small, versioned capability API |
| Failure | Can freeze or crash the session | Extension disabled for the session, shell and compositor unaffected |
| Permissions | None beyond the user's | Per-installation, revocable grants with a permission UI |
| Compatibility | Tied to GNOME Shell versions | Versioned API with a migration and deprecation policy. GNOME Shell extensions are not compatible. |

### When this work starts

Spek 005 depends on the threat model, a stable shell control boundary,
the shell's extension use-case inventory and the trusted-service and
consent model (specs 000, 001, 002 and 004). Roadmap decision gate 6
requires four things before public extensions:

- initial use cases map to a small capability set;
- the API compatibility policy has been reviewed;
- the permission UI has been reviewed;
- all broker containment criteria pass

([roadmap](https://github.com/tuna-os/tuna-desktop/blob/main/docs/roadmap.md#global-decision-gates); requirement R11 in the
[requirements](https://github.com/tuna-os/tuna-desktop/blob/main/docs/requirements.md)). The API, once it exists, will need its
own versioning policy alongside the [crate API stability policy](https://github.com/tuna-os/tuna-desktop/blob/main/docs/api-stability.md).
