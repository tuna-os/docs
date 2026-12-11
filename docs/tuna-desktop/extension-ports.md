---
sidebar_position: 20
title: "extension ports"
---

Bluefin Dakota, and Ohio (its Tuna Desktop variant), ship sixteen GNOME
Shell extensions (`elements/bluefin/shell-extensions/*.bst` in
tuna-os/ohio, branch `testing`). Tuna Desktop runs no GNOME Shell
JavaScript ([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md)). Ohio's switch to Tuna already
dropped the extension stack from its image (tuna-os/ohio commit
`e2b0a7f`, "bluefin/deps.bst drops the GNOME Shell extensions"). This
page decides, for each one, where its behaviour lives in Tuna. It also
records how existing users' settings carry over.

There are three homes:

- **Built-in.** Core desktop behaviour that belongs in the shell
  itself, written natively in `tuna-shell-gtk` or `tuna-shell-host`.
- **Tuna extension.** An out-of-process Rust program on extension API
  v1 ([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#tuna-extensions-api-v1)), in the
  `tuna-extension-ports` crate. One binary and one manifest per port.
- **Covered elsewhere.** Native Tuna work owned by another stream.

Each port reimplements behaviour; none loads the upstream JavaScript.
Where a port follows upstream logic closely, its source says so and
names the upstream licence. All the GPL licences involved are compatible
with Tuna's GPL-3.0-or-later. Power Status Color declares no licence, so
its port is written from a description of its behaviour alone.

## Decisions

"Default" is Dakota's default (`disable-ext-validator.bst`'s
`enabled-extensions`).

| GNOME extension (uuid) | Default | Licence | Tuna home | Settings carry-over | Tracking |
|---|---|---|---|---|---|
| Caffeine (`caffeine@patapon.info`) | on | GPL-2.0+ | Built-in: Quick Settings toggle and panel icon over `org.gnome.SessionManager.Inhibit` | `org.tuna.shell.caffeine`, same key names; one-time dconf import | [#1500](https://github.com/tuna-os/tuna-desktop/pull/1500) |
| AppIndicator (`appindicatorsupport@rgcjonas.gmail.com`) | on | GPL-2.0+ | Built-in: the shell's StatusNotifier tray (`crates/shell-gtk/src/tray.rs`, ledger P-TR-01), off by default as in GNOME (`org.tuna.shell.tray enabled`) | Enabling the extension in the user's own GNOME list turns the tray on; look-and-feel keys are not carried | done; fixes in [#1496](https://github.com/tuna-os/tuna-desktop/pull/1496) (#1484, #1486) |
| Bazaar Companion (`bazaar-integration@kolunmi.github.io`) | on | GPL-3.0+ | Built-in: the app menu's App Details and Uninstall | No settings | planned |
| Blur my Shell (`blur-my-shell@aunetx`) | on | GPL-3.0 | Covered elsewhere: native blur (`org.tuna.shell.blur`, #1372) | Owned by the blur stream | other stream |
| Dash to Dock (`dash-to-dock@micxgx.gmail.com`) | on | GPL-2.0 | Covered elsewhere: native dock | Owned by the dock stream | other stream |
| Fuzzy Application Search (`fuzzy-application-search@mkhl.codeberg.page`) | on | 0BSD | Built-in: app search ranking in `crates/shell-host/src/apps.rs` | No settings | planned |
| Gradia (`gradia-integration@alexandervanhee.github.io`) | on | GPL-3.0 | Built-in: the screenshot UI's "Open in Gradia" and "Extract Text" | `org.gnome.shell.extensions.gradia-companion` keys that still apply, read in place | planned |
| GSConnect (`gsconnect@andyholmes.github.io`) | on | GPL-2.0+ | Tuna extension for **Valent** (owner decision): a Quick Settings tile and device menu over Valent's D-Bus API; Valent replaces GSConnect's daemon | Paired devices do not carry over; re-pair in Valent ([Valent](#valent-tuna-extension)) | `tuna-ext-valent` |
| BudsLink Companion (`BudsLink-Companion@maniacx.github.com`) | on | GPL-3.0 | Tuna extension: battery indicator and controls over the BudsLink app's D-Bus API | `org.gnome.shell.extensions.BudsLink-Companion`, read in place | ported: `tuna-ext-budslink` |
| Custom Command Menu (`custom-command-list@storageb.github.com`) | on | GPL-3.0 | Tuna extension: a top-bar menu (`tuna-ext-command-menu`) | `org.gnome.shell.extensions.custom-command-list`, read in place | done |
| Tiling Shell (`tilingshell@ferrarodomenico.com`) | on | GPL-3.0 | Covered elsewhere: Tuna's tiling and scroll (strip) mode | Not mapped (different model) | other stream |
| Power Status Color (`power-status-color@projectbluefin.io`) | off | none declared | Tuna extension: a reboot-pending / long-uptime menu (`tuna-ext-power-status`) | No settings | done |
| Audio Devices Hider (`quicksettings-audio-devices-hider@marcinjahn.com`) | off | MIT | Built-in: the Sound menus | `org.tuna.shell.audio-devices`, same keys; one-time dconf import | [#1499](https://github.com/tuna-os/tuna-desktop/pull/1499) |
| Audio Devices Renamer (`quicksettings-audio-devices-renamer@marcinjahn.com`) | off | MIT | Built-in: the Sound menus | as above | [#1499](https://github.com/tuna-os/tuna-desktop/pull/1499) |
| Sync Folder Toggle (`syncthing-toggle@projectbluefin.io`) | off | GPL-3.0+ | Tuna extension: Quick Settings toggle for the Syncthing user unit | `org.gnome.shell.extensions.syncthing-toggle`, read in place | ported: `tuna-ext-syncthing` |
| Tailscale QS (`tailscale-gnome-qs@tailscale-qs.github.io`) | off | GPL-3.0 | Tuna extension: Quick Settings toggle and menu over the Tailscale LocalAPI; hides `tailscale systray`'s tray icon while it runs | No settings | planned |

**Defaults.** Tuna follows GNOME's defaults, and Ohio follows Dakota's
(owner rule).

- Tuna Desktop enables no Tuna extension, because GNOME enables no
  extension.
- Each built-in that GNOME doesn't have is off until an image or the
  user turns it on:
  - Caffeine's toggle (`org.tuna.shell.caffeine show-toggle`);
  - fuzzy search (`org.tuna.shell.search fuzzy-app-search`);
  - Bazaar's store pages (`org.tuna.shell.app-menu flatpak-store-pages`);
  - Gradia's actions (`org.tuna.shell.screenshot gradia-integration`).
- The audio hider and renamer do nothing until a device is listed.
- Ohio's image (tuna-os/ohio `files/tuna-extensions/`) turns on exactly
  the equivalents of Dakota's default set:
  - Valent (for GSConnect), Custom Command Menu and BudsLink, as Tuna extensions;
  - Caffeine, fuzzy search, Bazaar and Gradia, as built-ins.
- Image defaults are never taken for the user's choice. The shell
  imports GNOME's `enabled-extensions` only when the user set it.

### Why some likely extensions are built-ins

Three of the "probably an extension" candidates need things extension API
v1 must never grant:

- **Bazaar** changes the app grid's right-click menu. An extension that
  contributes there would learn which app the user right-clicked. The
  security model keeps window and app metadata away from untrusted code.
  App Details and Uninstall are app-menu behaviour, so they are built in.
- **Gradia** adds an annotation toolbar inside the screenshot UI and
  handles the captured pixels. Capture authority is never an extension
  capability ([security model](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md)). The shell's own
  screenshot UI hands the saved file to Gradia instead.
- **Fuzzy search** replaces app search ranking. Search results are on
  the input path of the overview; they stay in-process and synchronous.

Out-of-process search providers already exist for apps
(`org.gnome.Shell.SearchProvider2`, `crates/shell-gtk/src/providers.rs`).
An `add-search-provider` capability is left for a later API minor.

## How settings carry over

Upstream extensions kept their schemas inside their own directories, so
`/usr/share/glib-2.0/schemas` overrides never reached them. Dakota sets
their defaults through dconf keyfiles instead
(`files/dconf/08-dakota-extension-defaults` and projectbluefin/common's
`/etc/dconf/db/distro.d/0*-bluefin-*`). Those keyfiles, and every user's
own values, live at dconf paths. They do not depend on a schema being
installed. Ports therefore:

- **Tuna extensions read the upstream schema in place.** Each port ships
  its upstream schema (same id, same path, same keys) in a private,
  compiled schema directory, `/usr/share/tuna/extensions/schemas`, as the
  GNOME extension shipped it inside its own directory. The port reads it
  through that schema source, so Dakota's dconf defaults and the user's
  values apply unchanged, with no migration. The private directory avoids
  a clash with a distribution that still packages the GNOME extension.
- **Built-ins own a `org.tuna.shell.*` schema** with the upstream key
  names and types. A one-time import copies any value the user set under
  `/org/gnome/shell/extensions/<name>/`, guarded by a `migrated` key.
- **The enabled set carries over.** A port's manifest lists the GNOME
  uuids it replaces (`gnome-uuid`). On first start the shell reads the
  user's `/org/gnome/shell/enabled-extensions` and enables exactly the
  ports whose GNOME extension was enabled
  ([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#settings-and-the-extensions-window)). A
  user who never changed the list gets the image's defaults.

### Key mapping

| Upstream schema and keys | Tuna |
|---|---|
| `org.gnome.shell.extensions.caffeine`: `user-enabled`, `restore-state`, `countdown-timer`, `duration-timer-list`, `show-indicator`, `show-notifications`, `show-timer` | `org.tuna.shell.caffeine`, same keys, imported once |
| caffeine: `inhibit-apps`, `trigger-apps-mode`, `enable-fullscreen`, `enable-mpris`, `nightlight-control`, `screen-blank`, `toggle-shortcut` | Not ported in the first slice. The compositor already holds idle off while a visible surface has an idle inhibitor (fullscreen video) |
| caffeine: `indicator-position*`, `show-toggle`, `cli-toggle`, `prefs-*` | Dropped (layout and prefs-window state) |
| `…quicksettings-audio-devices-hider`: `excluded-output-names`, `excluded-input-names`, `available-*` | `org.tuna.shell.audio-devices`, same keys, imported once. Names are matched as "description – origin" |
| `…quicksettings-audio-devices-renamer`: `output-names-map`, `input-names-map` | `org.tuna.shell.audio-devices`, same keys, imported once |
| `org.gnome.shell.extensions.appindicator`: `legacy-tray-enabled`, `icon-*`, `tray-pos`, `custom-icons` | Not carried. XEmbed tray icons are not hosted (P-TR-01), and icon effects are theming |
| `org.gnome.shell.extensions.custom-command-list`: `command1`…`command99` `(sssb)`, `command-order`, `menuoptions-setting`, `menutitle-setting`, `menuicon-setting` | Read in place by the port |
| custom-command-list: `menulocation-setting`, `menuposition-setting` | v1 places extension menus left of the tray. Left-box placement needs a placement hint in a later API minor |
| `org.gnome.Shell.Extensions.GSConnect` and its `.Device` / `.Plugin.*` relocatable schemas | Not carried: Valent replaces GSConnect and keeps its own settings (`ca.andyholmes.Valent.*`). Devices are re-paired ([Valent](#valent-tuna-extension)) |
| `org.gnome.shell.extensions.BudsLink-Companion`: `indicator-type`, `level-indicator-color`, `enable-battery-indicator-text`, `default-selected-path` | Read in place. Mode 0 (system tray) and mode 1 (panel button) both become one `add-panel-menu` |
| BudsLink: `level-indicator-type`, `level-bar-position`, `*-custom-colors`, `indicator-size`, `on-hover-*` | Not representable in declarative v1 (custom drawing) |
| `org.gnome.shell.extensions.syncthing-toggle`: `start-stop-only`, `service-name`, `port`, `icon-name` | Read in place. Dakota's default `start-stop-only=true` is the only mode the first port implements |
| syncthing-toggle: `resume-when-unmetered` | Read in place; the metered-network pause is a follow-up |
| `org.gnome.shell.extensions.gradia-companion`: `screenshot-format`, `play-sound`, `clear-selection`, `composite-window-capture`, `tool-settings` | Annotation tools (`tool-settings`) belong to Gradia itself; the rest map to the shell screenshot UI's own GNOME keys where one exists |
| `org.gnome.shell.extensions.tilingshell`: `layouts-json`, `inner-gaps`, `outer-gaps`, keybindings | Not mapped; Tuna's tiling and scroll mode have their own model |
| `org.gnome.shell.extensions.blur-my-shell.*` | Blur stream: `panel`, `dash-to-dock` and `popup` `blur` correspond to `org.tuna.shell.blur` `panel`, `dash` and `quick-settings` |
| `org.gnome.shell.extensions.dash-to-dock` | Dock stream |
| Bazaar, Fuzzy Application Search, Power Status Color, Tailscale QS | No settings |

## Per-port notes

### Caffeine (built-in)

A Quick Settings toggle with a timer menu. While on, the shell holds an
`org.gnome.SessionManager` inhibitor with the idle and suspend flags. The
compositor serves that interface, and its idle lock and ext-idle-notify
honour it. A panel icon shows while Caffeine is active (`show-indicator`).
With `restore-state` the inhibitor is taken again at shell start. Done in
# 1500.

### Audio device hider and renamer (built-in)

Hidden devices leave the Sound Output and Input menus; the active device
stays reachable. Renamed devices show their custom name. Done in #1499.

### AppIndicator (built-in)

Tuna's tray follows the AppIndicator extension (ledger P-TR-01). Early
registration and menu rendering fixes are in #1496.

Stock GNOME 51 has no tray, so Tuna's is off by default. Either of these
shows it:

- `org.tuna.shell.tray enabled`, which Ohio sets as part of Dakota's
  defaults.
- The AppIndicator extension in the user's own GNOME
  `enabled-extensions`. A user who had it on under GNOME keeps the tray.

The StatusNotifier watcher runs either way, so items registered while
the tray is hidden appear as soon as it is turned on
(`crates/shell-gtk/src/tray_switch.rs`, proof G-TRAY-OFF).

### Fuzzy Application Search (built-in)

Replace the app provider's substring filter with fuzzy matching and
ranking: name first, then keywords, weighted 1.0 and 0.9. Port the
TextMate-style scorer the extension uses (0BSD), and keep results
grouped by equal score.

The switch is `org.tuna.shell.search fuzzy-app-search`. It is off by
default, because GNOME matches substrings only. Ohio turns it on, as
Dakota enables the extension:

```sh
gsettings set org.tuna.shell.search fuzzy-app-search true
```

### Bazaar (built-in)

In the app menu, App Details for a Flatpak app opens
`appstream:<app-id>` with its default handler (Bazaar). Otherwise it
asks GNOME Software (`org.gtk.Actions.Activate("details", …)`), as
GNOME 51 does. Uninstall opens the same Bazaar page rather than running
`flatpak uninstall` from the shell.

### Gradia (built-in)

The shell's screenshot notification offers "Open in Gradia" (launch
`be.alexandervanhee.gradia` with the file) and "Extract Text"
(`flatpak run be.alexandervanhee.gradia --ocr-file=<path>`) when Gradia
is installed. The annotation toolbar stays in Gradia.

The switch is `org.tuna.shell.screenshot gradia-integration`. It is off
by default, so the notification stays GNOME's. Ohio turns it on, as
Dakota enables the extension.

### Tailscale (Tuna extension)

A Quick Settings toggle titled Tailscale, over the LocalAPI
(`/run/tailscale/tailscaled.sock`, `GET /localapi/v0/status`,
`/localapi/v0/prefs`, `PATCH /localapi/v0/prefs` with `…Set` keys),
polled every 5 s as Ohio's patch does. The menu lists exit nodes, the
Accept Routes / Accept DNS / Allow LAN Access / Shields Up switches,
and "Set up Tailscale…". Setup launches
`org.projectbluefin.dakota.TailscaleSetup.desktop` when the operator is
not the user or the backend needs login, as Ohio's patch does.
In the top bar it shows the extension's `TailscaleIndicator` as
Quick Settings system indicators (`set-indicator` with `area`
`quick-settings`, among the system status icons where GNOME's
`addExternalIndicator` puts them):

| State | Top bar |
|---|---|
| Running (`WantRunning` and `BackendState` `Running`, Ohio's patch) | the Tailscale logo |
| Running through an exit node (`ExitNodeID` set) | the logo, then `network-vpn-symbolic` |
| Off, starting, needing login or approval, daemon unreachable or absent | nothing |

The logo is upstream's `icons/tailscale-symbolic.svg` (GPL-3.0),
installed unmodified as
`share/tuna/extensions/icons/hicolor/scalable/status/tailscale-symbolic.svg`
(provenance in `share/tuna/extensions/icons/README`; docs/extensions.md,
"Icons"). Running under another operator still shows the logo, as
upstream's `running` doesn't depend on the operator.
Capabilities: `add-indicator`, `add-quick-settings-toggle`,
`send-notification` and `supersede-tray-items`. The manifest supersedes
`tailscale systray`'s StatusNotifier item (`Id` `tailscale`, process
`tailscale`). Hiding it needs no change to the systray process, and the
icon returns when the extension is off or crashes.

Implemented as `tuna-ext-tailscale` (`crates/extension-ports/src/tailscale.rs`).
Off by default, as in Dakota: turn it on in Extensions. Without
tailscaled (no socket) it shows nothing and checks again on each poll.
Proof `G-TAILSCALE-INDICATOR` (`scripts/tuna-gtk-shell-proof`) runs it
in a nested session against a stand-in LocalAPI
(`scripts/lib/tuna-tailscale-mock.py`).

<a id="valent-tuna-extension"></a>

### GSConnect (Tuna extension)

The owner chose [Valent](https://github.com/andyholmes/valent) over
GSConnect. Valent is Andy Holmes's GTK 4 KDE Connect implementation, the
successor to GSConnect. `tuna-ext-valent`
(`crates/extension-ports/src/valent.rs`) is a Quick Settings tile modelled
on GSConnect's, talking only to the public D-Bus surface that Valent's own
GNOME Shell extension (`valent@andyholmes.ca`) uses:

- **The application.** Tuna's build, `org.tunaos.valent` at
  `/org/tunaos/valent`, or upstream's, `ca.andyholmes.Valent` at
  `/ca/andyholmes/Valent`. The tile drives whichever runs, Tuna's first;
  with neither running, the first installed. Both serve the same API.
  `org.freedesktop.Application` `Activate` starts it, and
  `ActivateAction` runs `quit`, `window` (`"main"` or a device id),
  `share-dialog` or `messages-window`.
- **The device model.** An ObjectManager there exports each device at
  `…/Device/<id>`:
  - `ca.andyholmes.Valent.Device` gives `IconName`, `Id`, `Name` and
    `State` (1 connected, 2 paired).
  - The device's `org.gtk.Actions`: `battery.state` (an `a{sv}` with
    `charging`, `percentage` and `is-present`), `findmyphone.ring`,
    `clipboard.push`, `sftp.browse`, `ping.ping` and `sms.sync`.

The tile:

- **Title and subtitle.** It reads "Valent". Underneath it shows the
  connected device's name, "N Connected", "Disconnected" or "Off".
  Clicking it starts or stops Valent.
- **Menu ("Devices").** One row per paired device, connected first, with
  its icon and name. On the right is its battery icon and level, with
  "(charging)", or "Disconnected". Choosing a device opens its page in
  Valent.
- **Per-device actions.** Under each connected device: Ring, Send Files…,
  Share Clipboard, Messages, Browse Files and Ping. Each is offered only
  while the device enables it.
- **Footer.** Pair New Device… opens Valent's main window. Valent
  Settings uses `app.preferences`. The tuna-os fork adds that action;
  with stock Valent, which lacks it, the main window opens instead.
- **Live updates.** Battery, connection and new devices update without
  reopening, from Valent's D-Bus signals.

Off by default in Tuna; Ohio enables it in place of Dakota's default
GSConnect, and preinstalls Tuna's Valent build from FlatPark.

**Tuna's Valent build.** tuna-os/valent carries the changes in
[Valent parity](https://github.com/tuna-os/tuna-desktop/blob/main/docs/valent-parity.md) under its own app id,
`org.tunaos.valent`, as tuna-os/blueshell does, because
`ca.andyholmes.Valent` is upstream's own nightly Flatpak (Valent is not
on Flathub). Its releases attach
the built Flatpak tree, which FlatPark (`registry/org.tunaos.valent`)
installs as extra-data. Flatpak keys app data on the id, so someone
moving from upstream's nightly Valent re-pairs, or copies
`~/.var/app/ca.andyholmes.Valent/config/valent` and `…/data/valent` to
the same places under `~/.var/app/org.tunaos.valent/` before its first
start. A user who had GSConnect or Valent's
extension enabled under GNOME gets it through `gnome-uuid`.

**Migrating from GSConnect.** Paired devices do not carry over: GSConnect
and Valent keep their own certificates and pairing data, and Valent has
no importer. Re-pair once:

1. Open Valent (Quick Settings → Valent → Pair New Device…).
2. On the phone, open KDE Connect, choose the computer, and tap Pair.
3. Accept the request in Valent.

The phone keeps its KDE Connect settings. GSConnect's old pairing data
under `~/.config/gsconnect` can be removed afterwards.

Proof `G-VALENT-QS` drives the tile against a stand-in Valent
(`scripts/lib/tuna-valent-mock.py`). Two devices are paired: one connected
at 64% and charging, one disconnected. The proof checks:

- the tile's subtitle;
- every menu row;
- that every action reaches Valent's D-Bus API;
- that the tile stops the service.

It saves screenshots of the tile and of its open menu.

Feature parity with GSConnect, and the gaps Tuna fills, are in
[Valent parity](https://github.com/tuna-os/tuna-desktop/blob/main/docs/valent-parity.md).

### Custom Command Menu (Tuna extension)

Done: `tuna-ext-command-menu`, manifest
`share/tuna/extensions/org.tuna.extensions.CommandMenu.toml`, logic in
`crates/extension-ports/src/command_menu.rs`. The upstream v16 schema
ships in `share/tuna/extensions/schemas/`, so Dakota's
`04-bluefin-custom-command-menu` defaults and users' own entries apply
unchanged. The extension checks the settings every 2 s and rebuilds the
menu when they change.

The menu is built from `command1`…`command99` in `command-order`, with
the extension's label grammar:

- `---Text` / `~~~Text`: a separator plus a section label.
- `---` / `~~~` / `───`: a separator. Leading, trailing and doubled
  separators are dropped, as GNOME's menus hide them.
- `*Item`: an item in the submenu named by the row above it. Submenus
  are flattened to a header, since v1 has no nested menus.
- `$(cmd)`: substituted once with a 2 s timeout.
- `##showapplications`: opens the app grid.
- Any other command runs as `bash -c <command>`.

Rows stop at 32, and a final "…" marks any cut.

Known gaps:

- Bluefin's logo menu sits at the left of the bar, but v1 puts the menu
  left of the tray. `menulocation-setting` and `menuposition-setting` are
  ignored until a placement hint exists.
- `##showapplications` calls `org.gnome.Shell.ShowApplications`. Tuna's
  shell answers that only for allowlisted callers, so it does nothing.
- With `menuoptions-setting` 0 or 1, the button shows
  `utilities-terminal-symbolic` beside the label.

### BudsLink (Tuna extension)

`tuna-ext-budslink`, manifest `org.tuna.extensions.BudsLink`
(`add-panel-menu`), code `crates/extension-ports/src/budslink.rs`.

- Polls BlueZ every 5 s. It holds the BudsLink service
  (`io.github.maniacx.BudsLink`, `HoldService` renewed every 120 s) only
  while a connected device advertises a supported UUID, and releases it
  otherwise.
- Only `HoldService` may D-Bus-activate the app. `ReleaseService` runs
  only after a hold succeeded, so an absent Flatpak is never started.
  This follows Ohio's startup patch.
- `ServiceVersion` must be `0.0.1`.
- One top-bar menu shows, per device:
  - a header with its alias and battery levels;
  - the two toggle sets, as radio rows;
  - the visible options box's check and radio rows.
- The panel label is the battery level when `enable-battery-indicator-text`
  is set. Rows call `UiAction` on the device.
- With no device, there is no menu.
- Not ported: sliders, the circular widgets, custom level colours and
  the hover popup. Declarative v1 cannot draw them.
- Upstream schema shipped unchanged:
  `share/tuna/extensions/schemas/org.gnome.shell.extensions.BudsLink-Companion.gschema.xml`.

### Sync Folder Toggle (Tuna extension)

`tuna-ext-syncthing`, manifest `org.tuna.extensions.Syncthing`
(`add-quick-settings-toggle`, `send-notification`), code
`crates/extension-ports/src/syncthing.rs`.

- The Sync Folder toggle starts and stops the `service-name` user unit
  with `systemctl --user`. The name is checked against upstream's rule
  first.
- The subtitle follows the unit's `LoadState`/`ActiveState` and
  `GET /rest/noauth/health` on `127.0.0.1:<port>`: Running, Stopped,
  Starting, Stopping, Error, "Invalid service name" or "Service
  unavailable".
- The REST check is Syncthing's unauthenticated health endpoint, so the
  extension never reads or sends the API key: whatever else listens on
  the configured port gets no secret (#1657).
- "Sharing Settings…" opens the web UI.
- A failed start or stop posts "Unable to Change File Sharing".
- Polls every 60 s, and every 2 s while a change settles.
- Only `start-stop-only` (Dakota's default) is ported. Quadlet
  provisioning, folder setup and the metered-network pause
  (`resume-when-unmetered`) are not.
- Off by default, as in Dakota. Ohio ships the native
  `syncthing.service` for it.

### Power Status Color (Tuna extension)

Done: `tuna-ext-power-status`, manifest
`share/tuna/extensions/org.tuna.extensions.PowerStatus.toml`, logic in
`crates/extension-ports/src/power_status.rs`. It is written from a
description of the upstream behaviour alone, since upstream declares no
licence.

A top-bar menu appears only when a restart is due:

- **Pending** (`system-reboot-symbolic`, "Restart to finish updating"):
  `/run/reboot-required` or `/var/run/reboot-required` exists, or
  `/run/ostree/staged-deployment` or `/run/composefs/staged-deployment`
  exists, or `bootc status --format=json` reports a staged image.
- **Overdue** (`dialog-warning-symbolic`, "Restart recommended: up N
  days"): uptime has reached 30 days. Overdue wins over pending.

Files and uptime are checked every 30 s, and `bootc` every 5 minutes.
The menu's "Restart…" row calls `org.gnome.SessionManager.Reboot`,
which shows the shell's own restart confirmation. The port can no
longer recolour the power button: v1 has no capability for restyling
shell widgets. Off by default, as in Dakota.

## Order of work

1. Plan (this page) and extension API v1: crate `tuna-extension`, the
   shell's host, the Extensions window, and capability-boundary tests.
2. Built-ins: Caffeine (#1500), then the audio device hider and renamer
   (#1499).
3. Tuna extensions in daily-use order: Tailscale, Valent (for GSConnect), Custom
   Command Menu, BudsLink, Sync Folder Toggle, Power Status Color.
4. Built-ins that touch busier files: Bazaar (app menu), Gradia
   (screenshot UI) and fuzzy search.
5. Ohio: ship the ports and their upstream schemas, and enable
   `org.tuna.shell.extensions enabled-extensions` with Dakota's defaults.
   The GNOME Shell extension elements stay out of the image. Ohio has no
   GNOME session, and they would pull `core/gnome-shell.bst` back in.

Each port lands with unit tests of its pure logic, a docs entry here,
and its manifest. Ports that talk to a daemon (Tailscale, Syncthing,
Valent, BudsLink) also get tests against a fake of that daemon's API.
