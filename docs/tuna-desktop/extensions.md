---
sidebar_position: 26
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

The planning record that v1 implements part of is under
[Architecture and constraints](#architecture-and-constraints). The legacy
in-process Rhai script host (`tuna-shell-host`) was retired in #1261.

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

Everything else is denied. No capability reaches input, pixels, window
contents, the compositor, the shell control socket or capture, and none
reads the clipboard.

| Capability | What it allows |
|---|---|
| `add-indicator` | An icon in the top bar: its own button, with an optional label and tooltip, that reports presses, or a status icon among the system indicators |
| `add-panel-menu` | A top-bar button that opens a menu of declarative rows |
| `add-quick-settings-toggle` | A Quick Settings toggle, optionally with a menu of rows |
| `send-notification` | Shell notifications, rate-limited |
| `set-clipboard` | Menu rows that, when the user chooses one, put the row's `copy` text on the clipboard. Write only, and only on that choice |
| `supersede-tray-items` | Hide the StatusNotifier tray items named in the manifest while the extension runs |
| `decorate-shell` | Add a tone and a badge to an allowlisted shell-owned control (see [Decorating shell controls](#decorating-shell-controls)) |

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
| `set-panel-menu {key, icon, label, tooltip, items, placement}` | `add-panel-menu` |
| `set-toggle {key, title, subtitle, icon, active, menu_title, items}` | `add-quick-settings-toggle` |
| `set-decoration {key, anchor, tone, badge}` | `decorate-shell` |
| `remove {key}` | none |
| `notify {title, body, icon, id, actions}` | `send-notification` |
| `pong {serial}` | none |

| Shell to extension | When |
|---|---|
| `welcome {api, granted}` | after hello |
| `activate {key, active}` | an indicator or menu button was pressed, or a toggle switched (`active` is the requested state) |
| `menu-item {key, item, value}` | a menu row was chosen; only rows the extension drew are ever reported. `value` comes only from a slider |
| `notification-action {id, action}` | a button on a notification the extension sent was pressed; only actions it sent on that `id` are reported, and a dismissal reports nothing |
| `ping {serial}` | heartbeat, every 5 s |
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
`sensitive`. The kinds:

| `kind` | Row |
|---|---|
| `action`, `check`, `radio` | A row to choose |
| `header`, `separator` | A section label, a line |
| `submenu` | Opens in place onto the rows whose `parent` is its `id`, which must come after it. A submenu may hold one more level of submenus. It reports nothing |
| `slider` | A slider at `value` (0 to 100); where it comes to rest is reported |
| `segment` | Neighbouring segments are one row of linked toggle buttons; choosing one leaves the menu open |
| `gauge` | Neighbouring gauges are one row of rings filled to `value`, with `icon` inside and `detail` under; green, amber from 20 down. It reports nothing |

A row may also carry `copy` (needs `set-clipboard`) and
`show_applications`, which opens the app grid when the user chooses the
row. These kinds and fields were added within API 1: a shell that
predates them rejects a menu that uses them.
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
| Hello | within 10 s of launch |
| Heartbeat | ping every 5 s; an unanswered ping by the next one is a hang |
| Outgoing queue | 256 events; a full queue disconnects |
| Restarts | 3 within 60 s, after 1, 2 and 4 s, then off for the session |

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
the same data, so (#1900, `crates/shell-gtk/src/extensions/crash_guard.rs`):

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

### Process environment

The shell rebuilds the environment from an allowlist: home, locale,
`XDG_*` dirs, the session bus address, `GSETTINGS_BACKEND`, a fixed
`PATH`, and `TUNA_EXTENSION_ID`. The settings backend is passed so an
extension reads the same dconf/keyfile store as the shell (a proof's
private keyfile, for example), not the user's dconf defaults. There is no
`WAYLAND_DISPLAY` or `DISPLAY`, so an extension has no display connection
and draws only through the shell. No compositor or shell control socket
variable is passed either.
Resource limits apply: no core dumps, 256 open files, and 2 GiB of
address space.

v1 does not sandbox the filesystem or the network. Extensions run as the
user, so a Tailscale or Syncthing extension can reach its daemon's local
socket or port. Same-user processes are out of scope
([ADR 0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md)). The boundary v1
enforces is what an extension can do *to the shell*. A per-extension
systemd scope or bubblewrap profile is further work.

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
`crates/shell-gtk/src/extensions/mod.rs` (rendering).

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

The shipped ports' pictures are generated, never drawn by hand:
`scripts/tuna-gtk-shell-proof --extensions-only` takes each one inside its
port's gate, against stand-in services, and
`scripts/tuna-extension-screenshots collect <artifacts>` copies the changed
ones into `share/tuna/extensions/screenshots`. CI's gtk-shell lane runs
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
(`crates/shell-gtk/src/extensions_search.rs`). Choosing a result opens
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
    raw frame.
- `cargo test -p tuna-shell-gtk extensions:: tray::`: the lifecycle
  (enable, disable, crash loop, notice, manual restart, stale
  connections) and tray superseding on hide, restore, crash and revoke.
- `cargo fuzz run extension_sequence` (#1904): arbitrary request
  sequences after hello through the broker and the shell's real lifecycle
  registry, which the fuzz crate compiles directly from
  `crates/shell-gtk/src/extensions/registry.rs`. Every operation checks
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
  indicator, which reacts to a press. It hides a tray item while it runs.
  The sample is then killed (SIGKILL) and made to fail on every relaunch.
  The item comes back at once and stays while the restart budget runs
  out and the extension is turned off. After Restart from
  `org.tuna.Shell.Extensions` it hides again, and it comes back when the
  sample is disabled. `--extensions-only` runs this gate alone.
- `cargo test -p tuna-shell-gtk --bin tuna-extensions` (the schema-to-widget
  mapping, range parsing, command slot packing, sound output listing, and
  every built-in row naming a key of `org.tuna.shell.gschema.xml`) and
  `--test extension_settings`. On real GTK widgets under xvfb (gtk-shell
  lane, step "Prove the Extensions window's settings rows write their
  keys"), the built-in switches, the Dock's combo, spin and switch rows,
  Blur's brightness and app list, Caffeine's indicator, the sound output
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
