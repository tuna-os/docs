---
sidebar_position: 28
title: "Tuna Desktop extensions"
---

Tuna extensions are separate programs that add bounded, declarative
pieces to the shell: a top-bar indicator or menu, a Quick Settings
toggle, notifications, and hiding the tray icons they replace. The
default GTK shell (`tuna-shell-gtk`) runs them through extension API v1.
This is the first slice of spek 005, "Extension broker and public API",
and follows [ADR 0012](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0012-out-of-process-panel-applet-contract.md)'s
declarative applets. Which GNOME Shell extensions are ported, and how, is
in [extension ports](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extension-ports.md).

The planning record that v1 implements part of is under
[Architecture and constraints](#architecture-and-constraints). The legacy
in-process Rhai script host (`tuna-shell-host`) was retired in #1261.

Extensions are installed by the image or by hand today. A marketplace with
signed packages and per-extension permission prompts is a design proposal,
not implemented: [extensions marketplace](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/extensions-marketplace.md).

## App or extension

Where something new goes (decided 2027-01-01):

| What it is | Where it goes |
|---|---|
| Useful by itself on any desktop | An app, as a Flatpak on [FlatPark](https://flatpark.org) |
| Only makes sense in Tuna's shell | A Tuna extension |
| Both | An app for everyone, and a small extension for what the app can't do alone. What they share is a library |

- **Settings is for settings.** An extension can add pages and options
  there, but not a whole app, and an app isn't embedded in it.
- **Look for a common interface first.** An app that answers
  `org.gnome.Shell.SearchProvider2` is found from the overview of Tuna and of
  GNOME, and needs no extension for it.

Passwords ([tuna-os/passwords](https://github.com/tuna-os/passwords)) is an
example. It is an app, its databases are a library, and the overview finds
logins through that interface.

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
absolute `exec`. An extension whose only capabilities are `extend-settings`
and `extend-setup` needs none: see [Settings and Setup](#settings-and-setup). A user manifest may name a binary relative to its own
directory. `gnome-uuid` lists the GNOME Shell extensions this one
replaces, for [settings migration](#settings-and-the-extensions-window).
`icon` (optional) is the themed icon name shown beside the extension's
[search results](#answering-searches); without it they have the icon for any
extension.

### Capabilities

Everything else is denied. No capability reaches raw input, pixels, window
contents, the compositor, the shell control socket or capture, and none
reads the clipboard. One, `add-search-provider`, is sent words the user
types, only after the extension's own search prefix. It is *sensitive*:
the Extensions window marks it and asks before turning the extension on.

| Capability | What it allows |
|---|---|
| `add-indicator` | An icon in the top bar: its own button, with an optional label and tooltip, that reports presses, or a status icon among the system indicators |
| `add-panel-menu` | A top-bar button that opens a menu of declarative rows |
| `add-quick-settings-toggle` | A Quick Settings toggle, optionally with a menu of rows |
| `send-notification` | Shell notifications, rate-limited |
| `set-clipboard` | Menu rows that, when the user chooses one, put the row's `copy` text on the clipboard, and [secrets](#copying-a-secret) the user's choice asked for. Write only, and only on that choice |
| `supersede-tray-items` | Hide the StatusNotifier tray items named in the manifest while the extension runs |
| `decorate-shell` | Add a tone and a badge to an allowlisted shell-owned control (see [Decorating shell controls](#decorating-shell-controls)) |
| `read-system-status` | Subscribe to read-only facts about the system: a pending restart and the uptime (see [System status](#system-status)) |
| `add-search-provider` | Sensitive. Answer overview searches that start with the manifest's `search-prefix`, and see what is typed after it (see [Answering searches](#answering-searches)) |
| `extend-settings` | Add pages and options to Tuna Settings; for an extension of the system, also rename and hide (see [Settings and Setup](#settings-and-setup)) |
| `extend-setup` | Add pages and options to Initial Setup and change its pages. Only for an extension of the system |

A request for a capability the manifest never declared is a protocol
violation and closes the connection. A request for a declared capability
that has been revoked is refused, and the extension keeps running.

### Protocol

Each frame is a 4-byte big-endian length followed by UTF-8 JSON, at most
64 KiB (`crates/extension/src/protocol.rs`). The first request must be
`hello` with `api` 1 and the manifest's `id`. The shell answers
`welcome` with the capabilities granted now and the
[features](#features) it implements.

| Extension to shell | Needs |
|---|---|
| `hello {api, id}` | first and only once |
| `set-indicator {key, icon, label, tooltip, area, tone}` | `add-indicator` |
| `set-panel-menu {key, icon, label, tooltip, items, placement, tone}` | `add-panel-menu` |
| `set-toggle {key, title, subtitle, icon, active, menu_title, items, tone}` | `add-quick-settings-toggle` |
| `set-decoration {key, anchor, tone, badge}` | `decorate-shell` |
| `subscribe {topic}`, `unsubscribe {topic}` | `read-system-status` |
| `search-results {serial, results}` | `add-search-provider` |
| `copy-secret {text}` | `set-clipboard`, and a choice of the user's ([Copying a secret](#copying-a-secret)) |
| `remove {key}` | none |
| `notify {title, body, icon, id, actions}` | `send-notification` |
| `pong {serial}` | none |

| Shell to extension | When |
|---|---|
| `welcome {api, granted, features}` | after hello; `features` names the API 1 additions this shell implements ([Features](#features)), and an older shell sends none |
| `activate {key, active}` | an indicator or menu button was pressed, or a toggle switched (`active` is the requested state) |
| `menu-item {key, item, value}` | a menu row was chosen; only rows the extension drew are ever reported. `value` comes only from a slider |
| `notification-action {id, action}` | a button on a notification the extension sent was pressed; only actions it sent on that `id` are reported, and a dismissal reports nothing |
| `status {topic, value}` | once after `subscribe`, and again when the value changes |
| `search {serial, terms}` | the user typed the extension's `search-prefix` in the overview and at least one word after it; `terms` are those words, lowercase |
| `activate-result {id}` | a row of the extension's answer to the current search was chosen |
| `ping {serial}` | heartbeat, every 30 s (300 s while idle) |
| `denied {request, reason}` | a request was refused; the extension keeps running |
| `shutdown` | the extension is being turned off |

Sending a contribution again with the same `key` updates it in place.
A panel menu's optional `placement` is `{box, position}`: `box` is
`left`, `center` or `right`, and the menu goes in at `position` among
that box's items, as GNOME's `Main.panel.addToStatusArea(role, indicator,
position, box)` does (a position past the end appends; the left box
starts with Activities and the center box with the clock). Without it the
menu sits with the other extension items left of the tray. A changed
placement moves the menu.
Menu rows have `id`, `label`, `icon` and `kind`, plus `checked` and
`sensitive`. A row's optional `subtitle` is a second, smaller line under
its label, on action, check, radio, submenu, switch and progress rows. The
kinds:

| `kind` | Row |
|---|---|
| `action`, `check`, `radio` | A row to choose |
| `header`, `separator` | A section label, a line |
| `switch` | An on/off row, on when `checked`. Choosing it reports the item like any row and changes nothing by itself: send the menu again with the new state |
| `progress` | The label over a progress bar at `fraction` (0 to 1); without a `fraction` the bar is indeterminate. It needs an `id` and reports nothing |
| `submenu` | Opens in place onto the rows whose `parent` is its `id`, which must come after it. A submenu may hold one more level of submenus. It reports nothing |
| `slider` | A slider at `value` (0 to 100); where it comes to rest is reported |
| `segment` | Neighbouring segments are one row of linked toggle buttons; choosing one leaves the menu open |
| `gauge` | Neighbouring gauges are one row of rings filled to `value`, with `icon` inside and `detail` under; green, amber from 20 down. It reports nothing |

A row may also carry `copy` (needs `set-clipboard`) and
`show_applications`, which opens the app grid when the user chooses the
row. These kinds and fields were added within API 1. A shell draws a kind
it does not know as an `action` row, so give every row but a header or
separator an `id`. The first shell to do that is the one whose `welcome`
lists the feature `menu-item-kinds`, which covers `subtitle`, `switch` and
`progress`. A shell without the feature closes the connection on a kind it
does not know and ignores `subtitle`, so send the new kinds only when the
feature is there.

A menu sent again with only the text, state or `sensitive` of its switch
and progress rows changed is updated in place, so an open menu keeps its
keyboard focus. Any other change, and a menu with a slider or segment,
redraws its rows.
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

An indicator, panel menu or toggle may carry a `tone` for its icon:
`normal` (the default), `accent`, `warning` or `error`. The shell puts
libadwaita's style class of that name on the icon, so the colour follows the
theme and high contrast, and adds the tone to the control's accessible
description, after a tooltip that isn't already its name. Sending the
contribution again with another tone updates both in place. A toggle that is
on keeps its icon's own colour for `accent`, which it already has behind it.
A tone the shell doesn't know is `normal`. It needs no capability beyond the
contribution's own, and a shell whose `welcome` lacks the feature `tone`
ignores it.

#### Features

API 1 only grows, and a shell ignores a field it does not know. So
`welcome` lists one stable name per addition the shell implements, and an
extension picks a fallback when a name is missing
(`Extension::supports(name)` in the Rust SDK). Shells from before the list
send none, even for additions they have.

| Feature | Covers | Added in |
|---|---|---|
| `menu-item-detail` | `detail` and `detail_icon` on menu rows | #1552 |
| `panel-menu-placement` | `placement` on `set-panel-menu` | #1678 |
| `indicator-area` | `area` on `set-indicator` | #1780 |
| `notification-actions` | `id` and `actions` on `notify`, and the `notification-action` event | #1951 |
| `menu-controls` | The row kinds `submenu`, `slider`, `segment` and `gauge`, `parent` and `value` on rows, and `value` on the `menu-item` event | #2048 |
| `menu-item-copy` | `copy` on menu rows | #2048 |
| `menu-item-show-applications` | `show_applications` on menu rows | #2048 |
| `decorations` | `set-decoration` | #2048 |
| `menu-item-kinds` | The row kinds `switch` and `progress`, and `subtitle` and `fraction` on rows | #2380 |
| `system-status` | `subscribe` and `unsubscribe`, and the `status` event ([System status](#system-status)) | #2485 |
| `search-provider` | The `search` and `activate-result` events, and `search-results` ([Answering searches](#answering-searches)) | #1911 |
| `tone` | `tone` on `set-indicator`, `set-panel-menu` and `set-toggle` | #2496 |
| `copy-secret` | `copy-secret` ([Copying a secret](#copying-a-secret)) | #4105 |

A new addition appends its name to `FEATURES` in
`crates/extension/src/protocol.rs` and its row here; a unit test compares
the two.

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
    tone: Default::default(),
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

#### Switch and progress rows

`MenuItem::switch(id, label, on)`, `MenuItem::progress(id, label, fraction)`
and `with_subtitle(text)` build the `menu-item-kinds` rows, and
`Extension::supports` says whether the shell draws them:

```rust
use tuna_extension::protocol::{MenuItem, FEATURE_MENU_ITEM_KINDS};

let mut items = vec![MenuItem::action("open", "Open").with_subtitle("In a window")];
if ext.supports(FEATURE_MENU_ITEM_KINDS) {
    items.push(MenuItem::switch("share", "Share", sharing));
    // `None` while the size is unknown.
    items.push(MenuItem::progress("copy", "Copying", Some(0.4)).with_subtitle("2 of 5"));
}
```

#### Tones

`Request::with_tone` marks an indicator, panel menu or toggle, and `tone`
is also a field of each:

```rust
use tuna_extension::protocol::IconTone;

// `indicator()` builds the extension's `Request::SetIndicator`.
ext.send(&indicator().with_tone(IconTone::Warning))?;
```

`ext.supports(FEATURE_TONE)` (from `tuna_extension::protocol`) says whether
the shell draws tones, for an extension that would otherwise show its state
another way.

#### Notification actions

`notify` takes an optional `id` (a key) and `actions: [{id, label}]`, at
most three. Actions need an `id`; sending `notify` again with the same
`id` replaces the live notification and its actions. The shell shows each
action as a button and reports a press as `notification-action {id,
action}`. Only an action the extension sent on that `id` is ever
reported, once per press, and a dismissal or timeout reports nothing. An
extension that sends no `actions` behaves as before, and a shell that
predates the fields ignores them, so this is an append-only addition to
API 1 under the same `send-notification` capability. In the Rust SDK they are
`protocol::Event::NotificationAction` and `protocol::NotifyAction`.

### Trying a local build

From a terminal in a running Tuna session, use a manifest outside the
installed extension directories:

```sh
tuna-extensions dev ./org.example.Hello.toml
```

The shell runs it for as long as the command is open. Rebuild the executable
in place (an atomic rename over it works too) and the shell restarts that
extension. The command streams the extension's raw stderr to your terminal.
Each time the extension says hello, the shell adds its API version, the
capabilities it granted and its [features](#features) to the same stream:

```text
tuna-shell-gtk: org.example.Hello started with extension API 1
tuna-shell-gtk: capabilities: add-indicator
tuna-shell-gtk: features: menu-item-detail, panel-menu-placement, …
```

If the extension crashes, the shell waits for the next rebuild instead of
retrying automatically or spending the installed extension crash budget.
Press Ctrl+C to stop the extension and remove its contributions and its
entry from the Extensions list.

For a program that needs no shell contributions, you can pass the binary
directly (`tuna-extensions dev ./my-extension`). It receives
`TUNA_EXTENSION_ID=org.tuna.extensions.Development` and no capabilities.
To draw an indicator or make any other contribution, pass a manifest that
declares the required capabilities.

A development extension is user-scoped. It cannot take the ID of an
installed extension, respects `disable-user-extensions` and any revoked
capabilities for its ID, and does not write extension settings. Registration
uses the user's private runtime directory; the shell exposes no D-Bus
method to start an arbitrary executable.

### Limits and crash containment

| Bound | Value |
|---|---|
| Frame size | 64 KiB, or the connection closes |
| Contributions per extension | 8 |
| Menu rows, submenus' included | 256 |
| Text / notification body | 256 / 1024 bytes |
| Request rate | 50/s sustained, burst 100, or the connection closes |
| Notifications | burst 5, then one every 2 s; excess refused |
| Notification actions | 3 per notification; `id` and action ids are keys (64 bytes), labels are one line of text (256 bytes); actions need an `id`; the shell remembers the last 16 keyed notifications per extension |
| Search results | 5 rows per answer; `id` is a key, `label` and `subtitle` are one line of text (256 bytes) |
| Search text | a query over 256 bytes is not sent |
| `copy-secret` | 16 KiB of text, once for each choice and within 180 s of it; it stays on the clipboard for 30 s |
| Hello | within 10 s of launch |
| Heartbeat | ping every 30 s, or 300 s while nothing passes between the extension and the shell; a ping unanswered 30 s later is a hang |
| Outgoing queue | 256 events; a full queue disconnects |
| Restarts | 3 within 4 minutes, after 1, 2 and 4 s, then off for the session |

A crash, hang, malformed or oversized frame, flood, spoofed id or
undeclared capability counts as one failure
(`crates/extension/src/broker.rs`, `supervisor.rs`). Its indicators,
toggles and tray superseding go at once. When the restart budget is
spent, the shell posts a notification saying which extension was turned
off and why, with **Restart** (a fresh budget) and **Details** (the
Extensions window at that extension, `tuna-extensions --show ID`). The
extension stays off until the next login, or until Restart there or in
the Extensions window.

### Logs

An extension's standard output and error go to the journal under its
own id (`SYSLOG_IDENTIFIER`, as `systemd-cat -t ID`; output at info,
errors at warning, level prefixes off), and the shell writes its reason
for each failure there too ("tuna-shell-gtk: the extension stopped
responding"). One extension's story is then

```sh
journalctl -b _UID=$(id -u) SYSLOG_IDENTIFIER=org.tuna.extensions.Tailscale
```

which the Extensions window's Logs page shows (#1924). Without journald
the extension writes to the shell's own output, as before.

The extension's I/O runs on its own threads. The shell never waits on
an extension. Reads apply back-pressure to the extension, and writes go
through a bounded queue.

### Shell crash recovery and safe mode

An extension cannot crash the shell directly, but a shell bug triggered
by the data it sends could. A restarted shell must not crash again on
the same data, so (#1900, `crates/shell-common/src/extensions/crash_guard.rs`):

- **Breadcrumb.** While the shell applies an extension's change (a
  contribution, a removal, a notification, a press or menu choice) and
  for 1.5 s after it, the extension's id is listed in
  `$XDG_RUNTIME_DIR/tuna-shell/extensions-$WAYLAND_DISPLAY/breadcrumb`.
  An idle shell leaves the file empty.
- **Quarantine.** The compositor starts every shell after the first with
  `TUNA_SHELL_RESTARTED=1`. Such a shell reads the breadcrumb its
  predecessor left, holds those extensions back for the session (state
  `quarantined`), and posts one notice naming each. Restart in the
  Extensions window releases one. A new login discards both files.
- **Safe mode.** When the shell exits abnormally twice in a row, each
  time within 30 s of starting (`SAFE_MODE_AFTER`, `FAST_CRASH_MS` in
  `crates/compositor/src/supervise.rs`), every later shell of the session
  gets `TUNA_SHELL_SAFE_MODE=1`. It launches none of the extensions that
  were enabled, says so in a notice, and lets the user restart them one
  at a time. Setting `TUNA_SHELL_SAFE_MODE=1` in the session's
  environment starts the shell in safe mode from the first start.

The breadcrumb is a heuristic. An unrelated shell crash inside an
extension's 1.5 s window quarantines that extension for the session, and
a crash that GTK defers past the window names nothing; the second crash
then turns on safe mode.

### Extensions that outlive the shell (opt-in)

By default the shell runs every extension, so a shell restart restarts
them all. With `TUNA_EXTENSION_BROKER=1` in the session's environment the
compositor runs `tuna-extension-broker` beside the shell and the broker
runs them instead ([ADR 0014](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0014-extension-broker-process.md)):
after a shell crash the extensions keep running and the new shell draws
what they show. While the broker is away their items stay in place,
insensitive; when its restart budget is spent they go, and the Extensions
window lists them as failed. The crash guard above still applies. Restart
works for one extension, also for one held back after a shell crash, and an
extension whose restart budget is spent is listed as failed with the
reason. The "was turned off" notice appears once for each such failure,
also for one that happened while the shell was away, and the Extensions
window shows the sandbox status. Overview search works too, but its rows
go at once when the broker is lost and return only when the search text
changes. A running extension whose executable is replaced is restarted, also
when that happened while the shell was away. `tuna-extensions dev` works as
without the broker: the shell runs that extension itself, so it ends with
the command or with the shell. This is a prototype.

### Process environment

The shell rebuilds the environment from an allowlist: home, locale,
`XDG_*` dirs, the session bus address (with `dbus-talk`, the
[filtered](#sandbox) address of both buses), `GSETTINGS_BACKEND`, a fixed
`PATH`, and `TUNA_EXTENSION_ID`. The settings backend is passed so an
extension reads the same dconf/keyfile store as the shell (a proof's
private keyfile, for example), not the user's dconf defaults. There is no
`WAYLAND_DISPLAY` or `DISPLAY`, so an extension has no display connection
and draws only through the shell. No compositor or shell control socket
variable is passed either.
Resource limits apply: no core dumps, 256 open files, and 2 GiB of
address space. An extension without a `[sandbox]` may raise the last one
(`setrlimit`) for a program it runs that reserves more than it uses.

### Sandbox

An extension whose manifest declares `[sandbox]` is confined by the OS,
not only by the broker (`crates/extension/src/sandbox.rs`), with
**Landlock** applied between `fork` and `exec` so the rules survive the
exec. An empty `[sandbox]` table means the default deny below;
extensions without the table run unconfined
(`supervisor::Launched::sandbox` reports `"not sandboxed"`). Of the
in-tree extensions, Power Status, Syncthing, Valent and BudsLink are
confined ([below](#in-tree-extensions)):

- Filesystem: read-only `/usr`, `/etc`, `/lib*`, `/bin`, `/sbin`, `/opt`,
  `/proc`, `/sys` and `/dev`, the extension's own binary, and a read-write
  private directory under `$XDG_RUNTIME_DIR/tuna/extensions/<id>` and
  `$XDG_CACHE_HOME/tuna/extensions/<id>`. Everything else, including
  `$HOME`, is denied unless declared.
  Only the manifest's `exec` file is granted, so a wrapper script must
  declare in `fs-read` whatever it reads or execs.
  A declared path that does not exist when the extension starts grants
  nothing until the extension restarts. Checking whether a file exists
  (`stat`) is not filtered.
- Programs the extension starts inherit the rules. Open a URI through the
  desktop portal (`org.freedesktop.portal.OpenURI`), not by starting the
  browser, which could not read its own profile.
- TCP: bind and connect are denied (Landlock ABI 4, kernel 6.7 or later),
  except the ports in `net-connect`. Landlock filters by port only.
- On an older kernel the extension still runs with whatever the ABI
  offers, and `supervisor::Launched::sandbox` reports "not sandboxed" or
  the missing part.
- D-Bus: with `dbus-talk`, the extension reaches only the names it lists,
  on the session and the system bus alike
  (`crates/extension/src/bus_proxy.rs`). The supervisor starts one
  `xdg-dbus-proxy` per extension and points both bus addresses at its
  sockets; it ends with the extension.
  - An empty list allows no name. Leaving the key out leaves the buses
    unfiltered, as before.
  - The extension does not start when `/usr/bin/xdg-dbus-proxy` is missing
    or does not get ready within 2 s; that counts as a failed start.
  - An extension that writes its settings must list `ca.desrt.dconf`, which
    lets it write every other setting too; one that only reads them need
    not.
  - Landlock also closes every other Unix socket, so the real bus sockets
    cannot be opened around the proxy: abstract ones from ABI 6, those with
    a path from ABI 9. Below ABI 9 the proxy still runs, but the extension
    can connect to the real bus itself, and `supervisor::Launched::sandbox`
    reports "D-Bus filter not enforced by this kernel".
  - `fs-write` on a directory also permits connecting to the sockets under
    it, so do not grant the directory of a bus socket.
- **Not filtered:**
  - Unix-socket connects without `dbus-talk`, including the session bus
    and a daemon's local socket. Such an extension can still reach any
    service whose socket it can open.
  - UDP and every other non-TCP socket, so a confined extension can still
    send data out.
  - Signals to the user's other processes, and changes to their priority
    and resource limits.
  - `chmod`, timestamps and extended attributes, even on files the
    extension cannot open.
  - Reads under `/dev` and `/proc`, which include the user's terminals,
    `/dev/shm` and other processes' command lines.

  These gaps must close before extensions are offered to everyone
  ([marketplace design](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/extensions-marketplace.md#containment-gaps-to-close-first)).

- **cgroup scope:** after spawning, the shell moves the extension into a
  transient user scope `app-tuna-ext-<escaped id>-<pid>.scope` in
  `app.slice` (`StartTransientUnit`, as for apps), limited to 512 MiB
  (`MemoryMax`) with no swap (`MemorySwapMax`), 256 tasks (`TasksMax`) and
  one CPU (`CPUQuotaPerSecUSec`). The kernel kills an extension that
  exceeds the memory limit, which counts as one failure
  (`scripts/tuna-extension-memory-proof`).
  It applies only when the shell runs in `session.slice`; otherwise, or
  when the user manager or bus is unavailable, it is logged and the
  extension keeps running in the direct spawn. The 2 GiB address-space
  limit stays.

Needs beyond the default are declared in the manifest. The keys are
append-only and unknown keys are still refused:

```toml
[sandbox]
fs-read = ["~/.config/syncthing"]   # absolute, ~/ or $XDG_RUNTIME_DIR/
fs-write = []
net-connect = ["127.0.0.1:8384"]    # host:port; Landlock filters the port
dbus-talk = ["org.freedesktop.UPower"]  # optional; well-known names only
```

`dbus-talk` takes no wildcards or unique names, and refuses
`org.freedesktop.systemd1` and `org.freedesktop.Flatpak`, which can start
programs outside the sandbox.

<a id="in-tree-extensions"></a>

#### Ohio's extensions and Agent Quota

Agent Quota is in this repository; the others are
[Ohio's](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extension-ports.md#ohios-extensions).

| Extension | Sandbox | Why |
|---|---|---|
| Power Status | confined: dconf and D-Bus `org.gnome.SessionManager` | It reads its setting and asks the session manager to restart; the shell tells it about pending restarts and uptime |
| Syncthing | confined: dconf and `127.0.0.1:8384` | It reads its settings and the health endpoint. Its buses stay unfiltered: `systemctl --user` needs the user manager's socket, which `dbus-talk` closes, and `dbus-talk` refuses `org.freedesktop.systemd1`. A `port` setting other than 8384 also needs that port in the manifest's `net-connect`, or the tile shows Error |
| Valent | confined: dconf and D-Bus `org.tunaos.valent`, `ca.andyholmes.Valent` | It reads its settings and drives Valent, Tuna's build or upstream's; icons and desktop files are only checked for existence |
| BudsLink | confined: dconf and D-Bus `org.bluez`, `io.github.maniacx.BudsLink` | It reads its settings and reaches BlueZ and the BudsLink app; icons are looked up under `/usr/share/icons` |
| Tailscale | unconfined | It writes received files to Downloads and the file manager's bookmarks |
| Command Menu | unconfined | It runs the user's own commands, which may need anything |
| Agent Quota | unconfined | Its endpoint is configured by the user, so no fixed port covers it |

Valent and BudsLink only read their settings, so neither lists
`ca.desrt.dconf`. The packages require `xdg-dbus-proxy`, without which the
three extensions that declare `dbus-talk` do not start.

Same-user processes are out of scope
([ADR 0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md)).

### Decorating shell controls

Some extensions only mark a control the shell owns (Power Status Color
tints the power button). `decorate-shell` allows exactly that, and no
more. `set-decoration {key, anchor, tone, badge}` marks `anchor`; `remove
{key}` takes the mark off.

- `anchor` is from a shell-owned allowlist. It holds one entry:
  `quick-settings-power`, the battery/power pill that leads the Quick
  Settings system row. On a machine with no battery the pill is hidden,
  and the mark goes on the shutdown button instead. Anything else
  (`clock` included) is refused with
  `denied`. A new anchor needs its own issue and an entry in the
  [security model](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md#decorating-shell-controls),
  approved by a maintainer.
- `tone` is `accent`, `warning` or `error`. The shell picks the colour.
- `badge` is optional: `"dot"`, or a count from 1 to 99.
- The shell renders it. The extension cannot change the control's label,
  icon, action or accessible name. The accessible description always
  names the extension (`marked by Power Status`, with `, count 3` for a
  count).
- One decoration per anchor, within an extension and across them: the
  most recently enabled extension wins, and the Extensions window shows
  who owns each anchor under the extension's capabilities.
- Nothing is drawn on the lock screen or the greeter.
- Disabling the extension, quarantine, safe mode, a crash and revoking
  the capability remove the decoration at once.
- The enable-time capability list names each anchor ("Mark the Quick
  Settings power button with a colour and a badge").

Code: `crates/extension/src/decoration.rs` (allowlist, tones, badges,
ownership), `crates/extension/src/broker.rs` (validation),
`crates/shell-gtk/src/extensions/mod.rs` and `runa/src/ext_view.rs`
(rendering).

### Settings and Setup

An extension can add to Tuna Settings and Tuna Setup (Initial Setup) and
change what they show. It says so in four tables of its manifest. The apps
draw them with their own widgets, and no code of the extension runs there.
An extension that does nothing else is one file, with no `exec`:

```toml
id = "org.example.Welcome"
name = "Example Welcome"
api = 1
capabilities = ["extend-settings", "extend-setup"]

[[settings-page]]
id = "example-support"
title = "Help & Support"
icon = "help-browser-symbolic"
after = "power"

[[settings-page.group]]
title = "Get Help"

[[settings-page.group.row]]
title = "Community Forum"
uri = "https://example.org/forum"

[[settings-change]]
page = "power"

[[settings-change.row]]
title = "Show Battery Percentage"
schema = "org.gnome.desktop.interface"
key = "show-battery-percentage"
after = "blank"
```

[`docs/examples/org.example.Welcome.toml`](https://github.com/tuna-os/tuna-desktop/blob/main/docs/examples/org.example.Welcome.toml)
is a longer one.

| Table | What it does | Keys |
|---|---|---|
| `[[settings-page]]` | A page Settings doesn't have | `id`, `title`, `description`, `icon`; `after`, the page of the sidebar it follows, or `parent`, the page it is inside; `group` |
| `[[settings-change]]` | A change to a page Settings has | `page`; `title`, `icon`, `hide`, `hide-rows`; `group` and `row`, each with `before` or `after` a row. A group without a place goes to the end |
| `[[setup-page]]` | A step Setup doesn't have | `id`, `title`, `description`, `icon`; `after`, the step it follows (the last before the end without it); `when`: `first-login` (the default), `new-computer` or `both`; `group` |
| `[[setup-change]]` | A change to a step Setup has | `page`; `title`, `description`, `icon`, `hide`; `group`, added at the end |

A `group` has a `title`, a `description` and rows. A `row` has a `title`, a
`subtitle`, an `icon` and at most one of these:

| Row key | What the row does |
|---|---|
| `key` | Shows and changes a GSettings key of `schema` (the `[settings]` schema without it) at `path`. The key's type picks the widget; `widget` (`switch`, `combo`, `spin`, `slider`, `entry`), `choices`, `min`, `max` and `step` narrow it, as in [settings pages](#settings-pages-in-the-manifest) |
| `run` | Starts a program: a list of words, run as the user and without a shell |
| `uri` | Opens an `https:`, `http:`, `help:` or `appstream:` link |
| `open` | Opens a page of Settings. Not in Setup |

A row for a key or a program that isn't installed is left out, so one
manifest can serve several images.

**To write one.** `tuna-settings --ids` lists the pages and
`tuna-settings --ids PAGE` the rows of one, by the ids a manifest names.
`tuna-settings PAGE --try FILE` and
`tuna-setup --existing-user --page ID --try FILE` show a manifest before it is
installed. An id that is gone in a later version is skipped: a row or group
then goes to the end of the page. Setup's `intro`, `timezone` and `done` steps
take no groups.

**What may do what.** The extension has to be on, and the user can revoke
either capability.

| | Extension of the system | The user's own |
|---|---|---|
| Add pages, groups and rows to Settings | yes | yes, marked "Added by the extension …"; no `run` with a `[sandbox]` |
| Rename or hide in Settings | yes, except that Apps and Extensions can't be hidden | no |
| Add to or change Setup | yes, except that the account, password and last steps can't be hidden | no |

Setup writes the settings of a page at Next. Those of a `new-computer` step
are the setup session's own, not the new account's.

A programless extension shows as Running while it is on. The shell starts
nothing for it. To show what only a program knows, such as a live status,
open the extension's own window with `run`.

### System status

An extension that reacts to the system's state subscribes to a topic
instead of reading files, running programs and polling, which its
[sandbox](#sandbox) may deny. It needs `read-system-status`. `subscribe
{topic}` is answered with a `status {topic, value}` event, and another one
follows each change until `unsubscribe`. Subscribing again sends the value
again.

| Topic | Value | Sent again |
|---|---|---|
| `restart-pending` | `{pending, since, source}` | When any of them changes, seen at once (`bootc`: within 5 minutes) |
| `uptime` | `{seconds}` since boot | Hourly |

- `pending` says whether an update waits for a restart. When it is false,
  the other two are left out.
- `source` is what says so, the first of:
  - `ostree`: `/run/ostree/staged-deployment`;
  - `composefs`: `/run/composefs/staged-deployment`;
  - `reboot-required`: `/run/reboot-required` or `/var/run/reboot-required`;
  - `bootc`: a staged deployment in `bootc status`, which the shell runs
    only while it finds none of those files. bootc may refuse to answer
    an ordinary user, which counts as nothing staged.
- `since` is when the update was staged, in Unix seconds: the file's
  modification time. It is left out when unknown, as with `bootc`, which
  reports when the image was built and not when it was staged.
- The first `restart-pending` waits for bootc's first answer, so an
  extension is never told `false` before the shell knows.
- An unknown topic is refused with `denied`, and the extension keeps
  running, so an extension can probe for a topic. The feature name
  `system-status` in `welcome` says that the shell has topics at all.
- With no subscriber the shell reads nothing.

```rust
use tuna_extension::protocol::{Event, Request};
use tuna_extension::system_status::{RestartPending, Topic};

ext.send(&Request::Subscribe { topic: Topic::RestartPending.as_str().into() })?;
while let Some(event) = ext.next_event()? {
    if let Event::Status { value, .. } = event {
        let restart: RestartPending = serde_json::from_value(value)?;
        eprintln!("pending {} since {:?}", restart.pending, restart.since);
    }
}
```

What each topic reveals is in the
[security model](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md#system-status-topics); a new topic
needs an entry there. Code: `crates/extension/src/system_status.rs`.

### Answering searches

An extension can list results in the overview's search. It declares the
word that addresses it, ending in a space, with the capability:

```toml
capabilities = ["add-search-provider"]
search-prefix = "ts "
```

- The prefix is one word of 2 to 16 lowercase letters, digits or `-`, then
  one space. A manifest with only one of the two keys is invalid.
- Typing `ts lap` sends `search {serial, terms: ["lap"]}`. The query must
  start with the prefix (in either case). Nothing is sent for any other
  text, for the prefix alone or while it is being typed.
- Answer with `search-results {serial, results}` and the same `serial`.
  Each result is `{id, label, subtitle, icon}`; `subtitle` and `icon` (a
  themed icon name) are optional. The first answer to the newest search is
  shown. Answers to older searches and second answers are dropped, so an
  extension may answer late. No results is an empty list.
- The rows are listed under the extension's name and icon, ahead of the apps'
  search providers. Choosing one closes the overview and sends
  `activate-result {id}`.
- Extensions that declare the same prefix are each asked.
- Disabling the extension, revoking the capability or a crash removes its
  rows at once, and it is asked nothing more. GNOME's
  `org.gnome.desktop.search-providers disable-external` turns these
  results off too.
- The feature name in `welcome` is `search-provider`.

```rust
use tuna_extension::protocol::{Event, Request, SearchResult};

while let Some(event) = ext.next_event()? {
    match event {
        Event::Search { serial, terms } => ext.send(&Request::SearchResults {
            serial,
            results: vec![SearchResult {
                id: "files:laptop".into(),
                label: "Open files".into(),
                subtitle: format!("matches {}", terms.join(" ")),
                icon: "folder-remote-symbolic".into(),
            }],
        })?,
        Event::ActivateResult { id } => eprintln!("chose {id}"),
        _ => {}
    }
}
```

What this reveals is in the
[security model](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md#extension-search). Code:
`crates/extension/src/broker.rs` (`Session::search`),
`crates/shell-gtk/src/extension_search.rs`. Searches work the same with the
standalone broker ([ADR 0014](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0014-extension-broker-process.md)).

### Copying a secret

A password manager's extension gets a password only after the user chose it,
and often only after they gave a fingerprint or a master password. By then the
overview or menu is closed. `copy-secret {text}` puts it on the clipboard all
the same:

- It needs `set-clipboard`, and a choice: a search result, a menu row or a
  notification button of this extension's. Each choice is good for one
  `copy-secret` within 180 seconds. Any other is refused with `denied`.
- The text is marked as a secret (`x-kde-passwordManagerHint`), so clipboard
  managers leave it alone, and Tuna's clipboard history never has it.
- The compositor empties the clipboard after 30 seconds, and when the session
  locks. Something copied since stays.
- The feature name in `welcome` is `copy-secret`. Use this and not a row's
  `copy` for a secret: `copy` is an ordinary copy, and the shell holds its
  text for as long as the row is there.

```rust
use tuna_extension::protocol::{Event, Request, SecretText};

if let Some(Event::ActivateResult { id }) = ext.next_event()? {
    let text = SecretText(password(&id)?);
    ext.send(&Request::CopySecret { text })?;
}
```

What this allows is in the
[security model](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md#extension-secrets). Code:
`crates/extension/src/broker.rs` (`Request::CopySecret`),
`crates/compositor/src/clipboard_manager.rs` (`State::copy_secret`).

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

### Screenshots

A manifest lists its pictures for a store-like listing, the primary one
first. `file` is a PNG path relative to the `screenshots` directory beside
the manifest (no `..`, at most eight), `caption` one line that also names
the picture to screen readers. `Manifest::screenshots` holds the resolved
paths; a missing file never stops an extension. The Extensions window does
not show them yet.

```toml
[[screenshot]]
file = "org.tuna.extensions.Tailscale/menu.png"
caption = "Exit nodes and Taildrive files in Quick Settings"
```

The pictures of Ohio's extensions are generated, never drawn by hand:
`scripts/tuna-gtk-shell-proof --extensions-only` takes each one inside its
port's gate, against stand-in services, and
`scripts/tuna-extension-screenshots collect <artifacts>` copies the changed
ones into the Ohio checkout under `target/ohio-extensions`, to commit to
tuna-os/ohio. CI's gtk-shell lane runs
both: it fails when a named picture was not taken, and uploads changed
pictures as the `extension-screenshots` artifact to commit. A new port adds
an `extension_shot` call to its gate (`scripts/lib/tuna-extension-shots.sh`)
and names the picture in its manifest.

### Settings and the Extensions window

`org.tuna.shell.extensions`:

| Key | Meaning |
|---|---|
| `enabled-extensions` (`as`) | Ids to run |
| `disable-user-extensions` (`b`) | Ignore extensions from user directories, including development extensions |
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
extensions with what each may do. It turns them on and off and revokes
single capabilities. State shows on each collapsed row: a turned-off
extension has an error icon, a Restart button and "Turned off: the
extension …" under its name, and opens expanded with the reason and
Show Logs; a starting one has a spinner. Every extension has a Logs page
(its journal lines this boot, with Copy and Refresh).
`tuna-extensions --show ID` opens the window at one extension.
It reads live state from the shell's `org.tuna.Shell.Extensions`
(`List`, `Restart`, `Reload`, signal `Changed`) on the session bus.

The overview's search finds installed extensions, built-in features and
each of their settings rows by name, the way GNOME Settings' panels are
found (#1923). `tuna-extensions` serves `org.gnome.Shell.SearchProvider2`
at `/org/tuna/Extensions/SearchProvider`
(`share/gnome-shell/search-providers/org.tuna.Extensions.search-provider.ini`),
and D-Bus starts it without a window for the first query
(`share/dbus-1/services/org.tuna.Extensions.service`). Every term must
match; a title that starts with the terms ranks first
(`crates/extensions-app/src/extensions_search.rs`). Choosing a result opens
the window on that page: a settings page, or the extension's row
expanded when it has none. `tuna-extensions --extension <id>` (or
`builtin:<id>`, as `builtin:dock`) does the same from the command line.
`org.gnome.desktop.search-providers` can disable or reorder it like any
provider.

The shell notices manifests being added, edited or removed without a
manual reload or a new login. A new manifest is listed automatically and
runs if its ID is already enabled; removing a manifest removes its
extension and contributions if no other copy supplies that ID. Replacing a
running extension's executable restarts only that extension, without
spending or resetting its crash budget.

The window also changes settings (#1573). Every row is bound to the key
the shell or the extension already watches (`g_settings_bind`), so a
change applies at once. The window has no defaults of its own; it shows
what each key holds.

- **Extension settings.** An extension with settings has a settings
  button next to its switch. That button opens a page built from the
  extension's GSettings schema. The window looks the schema up in
  `$TUNA_EXTENSION_SCHEMA_DIR`, then in `/usr/share/tuna/extensions/schemas`
  (where ports ship upstream schemas, read in place), then in the
  system's schemas.
- **Built-in Features.** Tuna's replacements for GNOME Shell extensions
  each have a switch and a settings page. A built-in whose schema or key
  is not installed is left out.

| Built-in | Switch | Settings page |
|---|---|---|
| Dock | `org.tuna.shell.dock enabled` | position, icon size, panel mode, all displays; always show, intellihide and its mode, autohide, fullscreen; favorites, running apps, Show Apps, trash, volumes; click and scroll actions, running indicator ([dock and blur](https://github.com/tuna-os/tuna-desktop/blob/main/docs/dock-and-blur.md#dock)) |
| Blur | `org.tuna.shell.blur enabled` | top bar, opaque next to windows, dash and dock, Quick Settings; `blur-my-shell` sigma and brightness; app windows, all apps, blurred and never-blurred app lists ([dock and blur](https://github.com/tuna-os/tuna-desktop/blob/main/docs/dock-and-blur.md#blur)) |
| Window Layout | none | `org.tuna.shell.wm layout-mode`; from `org.tuna.shell.strip`, the focus indicator, centering, new and preset column widths, gaps, hover focus scroll limit, margins (`strut-*`) and three-finger swipe ([scroll mode](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity.md)). Quick Settings › Window Layout › Window Layout Settings opens it (#2017) |
| Caffeine | `org.tuna.shell.caffeine show-toggle` | top-bar icon, announcements, time left, restore at login |
| App Indicators | `org.tuna.shell.tray enabled` | none |
| Fuzzy App Search | `org.tuna.shell.search fuzzy-app-search` | none |
| Gradia Screenshots | `org.tuna.shell.screenshot gradia-integration` | none |
| Store Pages | `org.tuna.shell.app-menu flatpak-store-pages` | `store-app-id` |
| Screen Brightness | none | `org.tuna.shell.brightness floor` (#1664) |
| Sound Outputs | none | each output in `available-output-names` (and any already hidden or renamed): a switch writing `excluded-output-names` and a name writing `output-names-map` |

The Dock and Blur switches show Tuna's own key. A GNOME
`enabled-extensions` list the user set that names Dash to Dock or Blur
my Shell turns the feature on as well, and the switch does not show
that.

#### Settings pages in the manifest

A manifest's `[settings]` table names the schema and lists the keys to
show:

```toml
[settings]
schema = "org.gnome.shell.extensions.custom-command-list"

[[settings.row]]
key = "menuoptions-setting"
title = "Top Bar Button"
group = "Top Bar Button"
choices = [{ value = "0", label = "Commands" }, { value = "2", label = "Icon" }]

[[settings.row]]
widget = "command-list"
title = "Commands"
```

| Row key | Meaning |
|---|---|
| `key` | The schema key; every widget except `command-list` needs one |
| `title`, `subtitle` | Header Case title (1-64 bytes), optional sentence-case subtitle |
| `group` | Consecutive rows with the same group share a titled group |
| `widget` | `switch`, `combo`, `spin`, `entry`, `string-list` or `command-list`; without it the key's type decides |
| `choices` | `{ value, label }` for an enum, a string with choices, or an integer used as one; for an enum, only its own nicks are kept |
| `min`, `max`, `step` | Narrow a spin row inside the key's own range |

By type, booleans get switch rows, enums and choices get combo rows, and
numbers get spin rows. Strings get entry rows that write on Enter or the
apply button. String arrays get an expander with a remove button per
item and an add row. Tuples, dictionaries and flags have no generic
widget. With `[settings]` but no rows, every key that can be edited is
shown, sorted by name and titled from its summary. A manifest without
`[settings]` gets that generic page only if a schema named after the
extension's id is installed. Rows are capped at 64, choices at 32, and
unknown widgets or keys make the manifest invalid
(`crates/extension/src/manifest.rs`).

`command-list` edits Custom Command Menu's `command1`…`command99`
`(sssb)` slots (name, command, icon, shown) in `command-order`. Each
command has its own expander: name, command and icon entries, Show in
Menu, Move Up, Move Down, and Remove, which shows an Undo toast. The
group's add button appends a command. A change rewrites the list into
the first slots in menu order as one delayed apply. Slots left at their
schema default are reset, not written. Upstream's Hello world default in
`command1` is written blank only when the list is emptied.

The shipped ports declare these pages:

- Custom Command Menu: button type, text, icon, menu location and position, plus the command list.
- Sync Folder: service name, port and icon.
- BudsLink: battery level text.
- Valent: device indicators.

Each page lists only keys the port reads.

### Evidence

- `cargo test -p tuna-extension`:
  - the capability matrix: every request succeeds only with its grant;
  - spoofing, a bad API version, a second hello, malformed and oversized
    frames, floods, revocation, the heartbeat, and events only for rows
    the extension drew;
  - process-level containment with real processes
    (`crates/extension/tests/process.rs`): crash, hang, spoofed id,
    undeclared capability, flood, an orphaned child, and an oversized
    raw frame;
  - `dbus-talk` behind a real `xdg-dbus-proxy` on a private bus
    (`crates/extension/tests/dbus_proxy.rs`; gtk-shell lane, step "Prove
    dbus-talk reaches only declared services"): only declared names
    answer, the real bus socket is closed (Landlock ABI 9), and the proxy
    ends with its extension.
- System status: `crates/extension/src/system_status.rs` (each source and
  none under fixture roots), the broker tests (grant, unknown topic) and
  proof `G-SYSTEM-STATUS` (a fixture marker appears in a nested session and
  the sample extension receives `restart-pending` with `since`).
- Settings and Setup: `crates/extension/src/overlay.rs` (every rule above),
  the app tests in rune-adwaita (`apps/tuna-overlay`, and `overlays` in
  `apps/tuna-settings` and `apps/tuna-setup`), and proof
  `G-EXTENSION-SETTINGS` (`runa/extensions`): a manifest installed in a
  session adds its row to Tuna Settings only while it is on and holds its
  permission, and the shell starts nothing for it. `runa/overlay-in-step`
  compares the two copies of `overlay.rs`.
- Search: the broker tests (which text is sent, the grant, stale answers,
  bounds), the headless host test (rows drawn, chosen and removed, with
  and without the standalone broker) and proofs `G-EXTENSION-SEARCH` and
  `G-EXTENSION-BROKER-SHELL`.
- `cargo test -p tuna-shell-gtk extensions:: tray::`: the lifecycle
  (enable, disable, crash loop, notice, manual restart, stale
  connections) and tray superseding on hide, restore, crash and revoke.
- `cargo fuzz run extension_sequence` (#1904): arbitrary request
  sequences after hello through the broker and the shell's real lifecycle
  registry, which the fuzz crate compiles directly from
  `crates/shell-common/src/extensions/registry.rs`. Every operation checks
  the contribution quota, menu and text bounds, icon names, the
  capability behind each live contribution, and that only running,
  granted extensions supersede tray items. Settings rescans, revocation,
  restart timers, manual restart, heartbeats and clock jumps are part of
  the sequence. The headless GTK tests
  `extensions::tests::headless_host_*` (gtk-shell lane, step "Prove
  extension request sequences stay bounded in GTK") drive the same
  contribution model through the real indicator, menu and toggle widget
  path.
- Proof `G-EXTENSIONS` (`scripts/tuna-gtk-shell-proof`): in a nested
  session the sample is enabled through gsettings and draws its
  indicator, which reacts to a press. The switch row in its toggle's menu
  is pressed: it turns on, and the progress row below it follows on the
  same accessible objects. It hides a tray item while it runs.
  The sample is then killed (SIGKILL) and made to fail on every relaunch.
  The item comes back at once and stays while the restart budget runs
  out and the extension is turned off. After Restart from
  `org.tuna.Shell.Extensions` it hides again, and it comes back when the
  sample is disabled. Then a `Tone` sample's panel icon goes from `normal`
  to `warning`, `error` and back, in its pixels and its accessible
  description. `--extensions-only` runs this gate alone.
- `cargo test -p tuna-extensions-app --bin tuna-extensions` (the schema-to-widget
  mapping, range parsing, command slot packing, sound output listing, and
  every built-in row naming a key of `org.tuna.shell.gschema.xml`) and
  `--test extension_settings`. On real GTK widgets under xvfb (gtk-shell
  lane, step "Prove the Extensions window's settings rows write their
  keys"), the built-in switches, the Dock's combo, spin and switch rows,
  Blur's brightness and app list, every Window Layout row, Caffeine's indicator, the sound output
  switches and names, and Custom Command Menu's button type and command
  list each write the key the shell watches, and follow outside writes.
  `cargo test -p tuna-extension-ports --test manifests` checks that every
  shipped `[settings]` row names a key of a shipped schema.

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

- observe raw input, keystrokes (beyond the words typed after its own
  [search prefix](#answering-searches)), the clipboard, pixels or window contents;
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
  existing remote search providers are (`crates/shell-common/src/providers.rs`).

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
