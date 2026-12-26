---
sidebar_position: 26
title: "Porting Dakota's GNOME Shell extensions"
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
  itself, written natively in `tuna-shell-gtk` (and shared cores in `crates/shell-host`).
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
| Tiling Shell (`tilingshell@ferrarodomenico.com`) | on | GPL-3.0 | Covered elsewhere: Tuna's tiling, opt-in quarter tiling (`org.tuna.shell.wm corner-tiling`) and scroll (strip) mode | Not mapped (different model) | other stream |
| Power Status Color (`power-status-color@projectbluefin.io`) | off | none declared | Tuna extension: a yellow, then red, restart icon and menu (or power button) while an update waits or uptime is long (`tuna-ext-power-status`) | Tuna's own `power-button` | done |
| Audio Devices Hider (`quicksettings-audio-devices-hider@marcinjahn.com`) | off | MIT | Built-in: the Sound menus | `org.tuna.shell.audio-devices`, same keys; one-time dconf import | [#1499](https://github.com/tuna-os/tuna-desktop/pull/1499) |
| Audio Devices Renamer (`quicksettings-audio-devices-renamer@marcinjahn.com`) | off | MIT | Built-in: the Sound menus | as above | [#1499](https://github.com/tuna-os/tuna-desktop/pull/1499) |
| Sync Folder Toggle (`syncthing-toggle@projectbluefin.io`) | off | GPL-3.0+ | Tuna extension: Quick Settings toggle for the Syncthing user unit | `org.gnome.shell.extensions.syncthing-toggle`, read in place | ported: `tuna-ext-syncthing` |
| Tailscale QS (`tailscale-gnome-qs@tailscale-qs.github.io`) | off | GPL-3.0 | Tuna extension: Quick Settings toggle and menu over the Tailscale LocalAPI; hides `tailscale systray`'s tray icon while it runs; adds tailnet files (Taildrive in Nautilus) | No settings | ported: `tuna-ext-tailscale` |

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
- Ohio's image (tuna-os/ohio `files/tuna-extensions/`) turns on the
  equivalents of Dakota's default set, plus one exception:
  - Valent (for GSConnect), Custom Command Menu and BudsLink, as Tuna extensions;
  - Caffeine, fuzzy search, Bazaar and Gradia, as built-ins;
  - Tailscale, which Dakota leaves off (owner decision, tuna-os/ohio#235).
    It shows nothing without a running tailscaled, so it costs machines
    without Tailscale nothing.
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
A Tuna extension can answer searches that start with its own prefix, with
`add-search-provider` ([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#answering-searches)). No
port uses it yet.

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
| custom-command-list: `menulocation-setting`, `menuposition-setting` | Read in place; they become the menu's `set-panel-menu` placement, as upstream's `addToStatusArea` call |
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

Bazaar Companion is the only shell integration Bazaar's authors
publish ([bazaar-org/bazaar-companion](https://github.com/bazaar-org/bazaar-companion),
not on extensions.gnome.org). Tuna's port covers both of its features
in the app menu of the grid, the dash and dock, and the search results:

- **App Details** for a Flatpak app launches the store with
  `appstream:<app-id>`, as the extension launches Bazaar. Other apps
  keep GNOME 51's App Details: GNOME Software's
  `org.gtk.Actions.Activate("details", …)`.
- **Uninstall…** for a Flatpak app is the extension's remove dialog
  (`crates/shell-gtk/src/app_remove.rs`):
  1. `flatpak info --user`, then `--system`, finds the app.
  2. Installed nowhere: a "Cannot Uninstall App" notification.
  3. Installed in both: a dialog that refers the person to the store.
  4. Installed once: "Remove &lt;app>?" with Keep Data (the default) or
     Delete Data, then `flatpak uninstall <--user|--system> -y <id>
     [--delete-data]`.
  5. The icon greys while the uninstall runs, and a notification from
     the store reports the outcome.

  Unlike the extension, only the icon the menu came from greys; the
  app's other icons go when its desktop file does.

A Flatpak app is one whose desktop file is a Flatpak export, as the
extension tells. Both rows need the store installed:
`org.tuna.shell.app-menu store-app-id` (for example
`io.github.kolunmi.Bazaar`), or, when that key is empty (the default),
whatever handles `appstream:` URIs.

The switch is `org.tuna.shell.app-menu flatpak-store-pages`. It is off
by default, so the menu stays GNOME's. Ohio turns it on and names Bazaar
as its store, as Dakota enables the extension.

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
polled every 5 s as Ohio's patch does. The menu has:

- **Exit Node**: None, the current node, the daemon's suggestion and the
  tailnet's own exit nodes.
- **Mullvad**: a submenu of countries, each a submenu of cities, as
  Tailscale's own apps list them. A city is one row (its current server,
  else its highest-priority online one), so hundreds of servers fit.
- **Devices** (upstream's "Nodes"): each device with its address;
  choosing one copies it (`set-clipboard`). Upstream copies on a long
  press.
- The Accept Routes / Accept DNS / Allow LAN Access / Shields Up / SSH
  Server switches.
- **Profiles**: the login profiles, switched with
  `POST /localapi/v0/profiles/<id>`.
- The tailnet file rows, and "Set up Tailscale…".

Setup launches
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
`send-notification`, `set-clipboard` and `supersede-tray-items`. The manifest supersedes
`tailscale systray`'s StatusNotifier item (`Id` `tailscale`, process
`tailscale`). Hiding it needs no change to the systray process, and the
icon returns when the extension is off or crashes.

#### Tailnet files

While Tailscale runs and the user is its operator, the extension also
brings the tailnet's files to the desktop
(`crates/extension-ports/src/tailscale/files.rs`, #1906):

- **Tailnet in Nautilus (Taildrive).** tailscaled serves every folder
  shared on the tailnet over WebDAV at
  `http://100.100.100.100:8080/<tailnet>/<machine>/<share>`; Nautilus
  opens it through gvfs. With the node attribute `drive:access`, the
  extension keeps a `dav://100.100.100.100:8080/<CurrentTailnet.Name>/ Tailnet`
  line in Nautilus's bookmarks (`$XDG_CONFIG_HOME/gtk-3.0/bookmarks`),
  and the menu gains **Open Tailnet Files**, which asks the file manager
  over `org.freedesktop.FileManager1.ShowFolders` (an extension has no
  display). The line goes when Tailscale stops, the daemon goes, or the
  extension stops; a stale one is removed on the next start. Other lines
  are never touched, and the file is replaced atomically.
  Nautilus's Network view finds machines over mDNS, which does not cross
  Tailscale; this bookmark is the tailnet's equivalent.
- **Share Public Folder.** With `drive:share`, a check row shares the
  user's Public folder (`XDG_PUBLICSHARE_DIR`, GNOME's File Sharing
  folder) as the Taildrive share `public` (`PUT` / `DELETE
  /localapi/v0/drive/shares`). A `public` share that points elsewhere is
  the user's own: the row shows greyed and leaves it alone. Other folders
  are shared from Nautilus (#1910): an extension has no folder chooser.

Files rows come out of the menu's exit-node budget (32 rows in all).

Implemented as `tuna-ext-tailscale` (`crates/extension-ports/src/tailscale.rs`).
Off in Tuna Desktop, as GNOME enables no extension; Ohio turns it on
(see Defaults). Without tailscaled (no socket) it shows nothing, adds no
bookmark and receives nothing, and checks again on each poll.
Proofs `G-TAILSCALE-INDICATOR`, `G-TAILSCALE-FILES` and
`G-TAILSCALE-DROP` (`scripts/tuna-gtk-shell-proof`) run it in a nested
session against a stand-in LocalAPI (`scripts/lib/tuna-tailscale-mock.py`):
the top-bar icons, the Tailnet bookmark, and a received Taildrop file.

**Taildrop.** Files sent to this machine wait in tailscaled's inbox until
someone runs `tailscale file get`; macOS, Windows and mobile save them to
Downloads on their own, and the extension does the same
(`crates/extension-ports/src/taildrop.rs`). A worker thread polls
`GET /localapi/v0/files/` every 5 s, apart from the main loop, so a long
transfer never delays the shell's heartbeat. Each waiting file streams
(`GET /localapi/v0/files/<name>`, with no size cap and a per-read
timeout; it does not go through `http::unix`'s 4 MiB cap) to a hidden
`.<name>.part` in the XDG download directory, is linked to a free name
(`name (1).ext`, never replacing a file), and only then `DELETE`d from
the inbox. A transfer that ends early leaves no file and stays in the
inbox for the next poll. A name that is not one plain path component
(`/`, `\`, control characters, `.`, `..`, over 239 bytes) is refused
and left in the inbox. One notification per poll's batch: "Received
&lt;name>", or "Received N files", with "Saved to Downloads" and a **Show
in Files** button (a notification action, API 1's `notify` `id` and
`actions`), which shows that batch selected in the file manager
(`org.freedesktop.FileManager1.ShowItems`); a new batch's notice replaces
the last one's. tailscaled
accepts Taildrop only from the user's own devices. The directory is
`$TUNA_TAILSCALE_DOWNLOADS` when set (tests), else the XDG download
directory, else `~/Downloads`. Proof `G-TAILSCALE-DROP` leaves a file in
the stand-in's inbox and checks it lands in Downloads under a free name,
leaves the inbox, and posts a notification with the Show in Files
button.

#### Nautilus: Send to Tailscale Device, Share on Tailnet

A nautilus-python plugin ships next to the extension
(`share/nautilus-python/extensions/tuna-tailscale.py`, installed as
`/usr/share/nautilus-python/extensions/tuna-tailscale.py` by the .deb
and Arch recipes). It uses the same LocalAPI socket, with Python's standard
library and PyGObject only:

| Selection | Menu | LocalAPI |
|---|---|---|
| Regular local files | **Send to Tailscale Device** ▸ one row per target, sorted by name | `GET /localapi/v0/file-targets`, leaving out nodes whose `Online` is false; each file is sent with `PUT /localapi/v0/file-put/<StableID>/<escaped name>`, streamed with its `Content-Length`, in a background thread |
| One local folder, not shared | **Share on Tailnet** | `PUT /localapi/v0/drive/shares` with `{"name", "path"}` |
| One local folder, shared | **Stop Sharing on Tailnet** | `DELETE /localapi/v0/drive/shares`, with the share's name as the raw body (tailscaled does not read it as JSON) |

The share name is the folder's name in lowercase, with each character
that tailscaled's `drive.NormalizeShareName` refuses replaced by `_`. A
`_2`, `_3`… suffix keeps it from replacing another folder's share. A
notification through `org.freedesktop.Notifications` reports each send
and share, or the error tailscaled returned.

The plugin adds no menu item unless all of these hold:

- `org.tuna.extensions.Tailscale` is in `org.tuna.shell.extensions
  enabled-extensions`. Without that schema it counts as off.
- The socket exists and `GET /localapi/v0/status` answers within 0.3 s
  with `BackendState` `Running`.
- For sending, file targets exist or the node has
  `https://tailscale.com/cap/file-sharing` in `Self.CapMap`. With the
  capability and no online target, the submenu shows "No Devices Online".
- For sharing, the node has `drive:share` in `Self.CapMap`.

tailscaled's answers are cached for 5 s, so opening a context menu
costs at most one short LocalAPI round trip. A daemon that does not
answer adds no menu items for the next 5 s. `TUNA_TAILSCALE_SOCKET`
overrides the socket path.

Tests: `scripts/tests/test_nautilus_tailscale.py` (check job) runs the
plugin against a fake LocalAPI (`scripts/lib/tuna_localapi_fake.py`).
It covers targets, the file-put and drive/shares requests, and each
gate. With PyGObject and Nautilus's typelib present, it also checks the
`enabled-extensions` read and the `Nautilus.MenuItem` tree.
The journey lane runs the same suite against the copy inside the built
.deb, after `scripts/check-release-package` checks that the package ships it.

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
- **Device indicators.** GSConnect's `show-indicators`, off by default:
  a top-bar button for each connected device (at most five), with its
  battery and actions. The switch is in the Extensions window
  (`org.tuna.extensions.valent`; `add-panel-menu`). GSConnect's keyboard
  shortcuts for device actions are not ported.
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

The extension runs sandboxed, with only its dconf settings and Valent's bus
names granted ([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#sandbox)).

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
- `*Item`: an item in the submenu named by the row above it.
- `$(cmd)`: substituted once with a 2 s timeout.
- `##showapplications`: the shell shows the app grid.
- Any other command runs as `bash -c <command>`.

The menu goes where the upstream extension's `enable()` adds it with
`Main.panel.addToStatusArea`, from `menulocation-setting` and
`menuposition-setting` (a `set-panel-menu` placement):

- 0 (the default): the left box right after Activities; the position is
  ignored.
- 1: the left box at the position. projectbluefin/common's
  `04-bluefin-custom-command-menu` sets 1 and 0, so Bluefin's logo menu
  is first in the bar, ahead of Activities, on Dakota and on Ohio.
- 2: the right box at the position, counting the bar's own items there.

Changing either key moves the menu within the 2 s poll. Presses on a menu
ahead of Activities are the menu's: the shell reports where it drew
Activities (control `SetActivitiesBounds`) and only that span toggles the
overview (G-PANEL-EXT-PLACEMENT).

Known gap:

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
  - its alias;
  - a round gauge per battery;
  - the two toggle sets, as linked buttons;
  - the visible options box's slider, check and radio rows.
- The panel label is the battery level when `enable-battery-indicator-text`
  is set. Rows call `UiAction` on the device.
- With no device, there is no menu.
- It runs sandboxed, with only its dconf settings and the bus names of
  BlueZ and the BudsLink app granted ([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#sandbox)).
- Not ported: custom level colours, the hover popup and the system-tray
  indicator mode.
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
- "Sharing Settings…" opens the web UI through the desktop portal, so the
  browser does not inherit the extension's sandbox.
- It runs sandboxed ([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#sandbox)); a `port` other
  than 8384 must also be allowed in the manifest's `net-connect`.
- A failed start or stop posts "Unable to Change File Sharing".
- Polls every 60 s, and every 2 s while a change settles.
- Upstream's sharing controls, metered-network pause and
  start-on-login belong to its Quadlet mode.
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

Only when a restart is due, a restart icon (`system-reboot-symbolic`)
shows in the top bar, with a menu that says why:

- **Pending** (toned `warning`, yellow, "Restart to finish updating"):
  an update waits for a restart.
- **Overdue** (toned `error`, red): the update has waited 7 days
  ("Restart recommended: update waiting N days"), or uptime has reached
  30 days ("Restart recommended: up N days", which wins).

The tone is also spoken in the accessible description. On a shell without
the `tone` feature the overdue icon is `dialog-warning-symbolic` instead.
With the `power-button` setting (off by default,
`org.tuna.extensions.power-status`) Quick Settings' power button is
coloured the same way, as upstream does, instead of the icon and its
menu. A change applies at once.

The shell detects both facts and the port only subscribes to
`restart-pending` and `uptime`
([system status](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#system-status)). An update has waited
since the `since` it is given: the marker's last write, so staging a
newer image starts the count again. `bootc` alone gives no time, so it
never becomes overdue by waiting.

The menu's "Restart…" row has the subtitle "Update waiting N days" and
calls `org.gnome.SessionManager.Reboot`,
which shows the shell's own restart confirmation. Capabilities:
`add-panel-menu`, `decorate-shell` and `read-system-status`. Off by
default, as in Dakota.

### Agent Quota (Tuna extension)

Not a port: Tuna's own extension in the same crate, after Omarchy's
agent usage meter (#1898). `tuna-ext-agent-quota`, manifest
`share/tuna/extensions/org.tuna.extensions.AgentQuota.toml`
(`add-panel-menu`), code `crates/extension-ports/src/agent_quota.rs`.

- It reads a `ccleft serve` instance's `GET /readings`: one entry per
  provider account, with its state and quota windows (remaining
  percentage, reset time). Read only: no credentials are read or sent.
- Settings: `org.tuna.extensions.agent-quota` in the ports' schema
  directory, edited from the Extensions window. `endpoint` (default
  empty) is the server's base URL; while it is empty nothing is fetched
  or shown. Only `http://` is supported.
- A server on another computer (anything but `localhost` or a loopback
  address, a tailnet address included) is queried only while
  `allow-remote` is also on, because the requests then leave this
  computer. Otherwise the meter stays hidden and logs why.
- The top-bar button's label is the lowest remaining percentage among
  every account's binding windows. API v1 cannot colour a label, so the
  icon carries the state: `power-profile-performance-symbolic` when all
  is well, `dialog-warning-symbolic` at 20 % or less or when an account
  is limited, `dialog-error-symbolic` at 0 % or when one is exhausted,
  and `dialog-question-symbolic` when no account reports a percentage
  (rate limited, sign-in required, errors).
- Its menu has a header per account (provider, home labels, plan) and
  a row per window with the percentage left and the time to reset.
  Accounts without windows say why ("Sign-in required", "Not checked:
  rate limited" with the retry time). Readings the server marks stale
  say "out of date". The menu ends with the last update time and
  Refresh.
- Polled every 60 s on a worker thread, so the shell's pings are
  answered meanwhile. When the server cannot be reached the last
  readings stay, marked unreachable, for 15 minutes; then the button
  goes until the server answers again.
- Unit tests parse a fixture captured from a live server
  (`crates/extension-ports/src/agent_quota/fixtures/readings.json`,
  identifiers replaced) and drive the loop against a stand-in server
  through a broker session. No nested proof yet.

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
