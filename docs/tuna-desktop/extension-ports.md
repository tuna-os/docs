---
sidebar_position: 18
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
| GSConnect (`gsconnect@andyholmes.github.io`) | on | GPL-2.0+ | Tuna extension: Quick Settings toggle and device menu over the GSConnect daemon | `org.gnome.Shell.Extensions.GSConnect` is the daemon's own schema: unchanged | planned |
| Custom Command Menu (`custom-command-list@storageb.github.com`) | on | GPL-3.0 | Tuna extension: a top-bar menu | `org.gnome.shell.extensions.custom-command-list`, read in place | planned |
| BudsLink Companion (`BudsLink-Companion@maniacx.github.com`) | on | GPL-3.0 | Tuna extension: battery indicator and controls over the BudsLink app's D-Bus API | `org.gnome.shell.extensions.BudsLink-Companion`, read in place | planned |
| Tiling Shell (`tilingshell@ferrarodomenico.com`) | on | GPL-3.0 | Covered elsewhere: Tuna's tiling and scroll (strip) mode | Not mapped (different model) | other stream |
| Power Status Color (`power-status-color@projectbluefin.io`) | off | none declared | Tuna extension: a reboot-pending / long-uptime indicator | No settings | planned |
| Audio Devices Hider (`quicksettings-audio-devices-hider@marcinjahn.com`) | off | MIT | Built-in: the Sound menus | `org.tuna.shell.audio-devices`, same keys; one-time dconf import | [#1499](https://github.com/tuna-os/tuna-desktop/pull/1499) |
| Audio Devices Renamer (`quicksettings-audio-devices-renamer@marcinjahn.com`) | off | MIT | Built-in: the Sound menus | as above | [#1499](https://github.com/tuna-os/tuna-desktop/pull/1499) |
| Sync Folder Toggle (`syncthing-toggle@projectbluefin.io`) | off | GPL-3.0+ | Tuna extension: Quick Settings toggle for the Syncthing user unit | `org.gnome.shell.extensions.syncthing-toggle`, read in place | planned |
| Tailscale QS (`tailscale-gnome-qs@tailscale-qs.github.io`) | off | GPL-3.0 | Tuna extension: Quick Settings toggle and menu over the Tailscale LocalAPI; hides `tailscale systray`'s tray icon while it runs | No settings | `tuna-ext-tailscale` |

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
  - GSConnect, Custom Command Menu and BudsLink, as Tuna extensions;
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
| `org.gnome.Shell.Extensions.GSConnect` and its `.Device` / `.Plugin.*` relocatable schemas | Unchanged: they belong to the GSConnect daemon, which keeps running |
| GSConnect: `show-indicators`, device `menu-actions` | Read in place by the port; per-device indicators use `add-panel-menu` |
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

### Tailscale (Tuna extension)

A Quick Settings toggle titled Tailscale, over the LocalAPI
(`/run/tailscale/tailscaled.sock`, `GET /localapi/v0/status`,
`/localapi/v0/prefs`, `PATCH /localapi/v0/prefs` with `…Set` keys),
polled every 5 s as Ohio's patch does. The menu lists exit nodes, the
Accept Routes / Accept DNS / Allow LAN Access / Shields Up switches,
and "Set up Tailscale…". Setup launches
`org.projectbluefin.dakota.TailscaleSetup.desktop` when the operator is
not the user or the backend needs login, as Ohio's patch does.
Capabilities: `add-quick-settings-toggle`, `send-notification` and
`supersede-tray-items`. The manifest supersedes `tailscale systray`'s
StatusNotifier item (`Id` `tailscale`, process `tailscale`). Hiding it
needs no change to the systray process, and the icon returns when the
extension is off or crashes.

Implemented as `tuna-ext-tailscale` (`crates/extension-ports/src/tailscale.rs`).
Off by default, as in Dakota: turn it on in Extensions. Without
tailscaled (no socket) it shows nothing and checks again on each poll.

### GSConnect (Tuna extension)

GSConnect's daemon (`service/daemon.js`, D-Bus name
`org.gnome.Shell.Extensions.GSConnect`) is a GApplication that runs
outside GNOME Shell. The port is the shell half:

- A Quick Settings toggle bound to the daemon's `enabled` key, with
  subtitle "%d Connected" or the device name.
- A menu with one row per paired, connected device: its battery level,
  plus Ring, Ping, Mount and Share from the device's `org.gtk.Actions`.
- "Mobile Settings" opens the daemon's preferences.

Clipboard sync needs the shell-side
`org.gnome.Shell.Extensions.GSConnect.Clipboard` service. That service
needs clipboard access no extension gets, so clipboard sync is not
offered.

### Custom Command Menu (Tuna extension)

A top-bar menu built from `command1`…`command99` in `command-order`,
with the extension's label grammar:

- `---Text` / `~~~Text`: a separator plus a section label.
- `---` / `~~~` / `───`: a separator.
- `*Item`: an item in the submenu named by the row above it. Submenus
  are flattened to a header, since v1 has no nested menus.
- `$(cmd)`: substituted once with a 2 s timeout.
- `##showapplications`: opens the app grid.
- Any other command runs as `bash -c <command>`.

Bluefin's logo menu sits at the left of the bar. v1 puts it left of the
tray until a placement hint exists.

### BudsLink (Tuna extension)

Holds the BudsLink service (`io.github.maniacx.BudsLink`,
`HoldService`/`ReleaseService` with a 120 s heartbeat) only while a
connected Bluetooth device advertises a supported UUID. It shows a panel
menu with each device's battery levels, toggles and radio options
mapped to declarative rows (`UiAction`). Without a supported device it
shows nothing.

### Sync Folder Toggle (Tuna extension)

A Quick Settings toggle that starts and stops the `service-name` user
unit (`systemctl --user`). Status comes from `GET /rest/system/status`
with the API key from `$XDG_STATE_HOME/syncthing/container.env`. "Sharing
Settings" opens the web UI. Off by default, as in Dakota. Ohio ships the
native `syncthing.service` again for it.

### Power Status Color (Tuna extension)

An indicator that appears only when a reboot is pending or uptime passes
30 days. A reboot is pending when any of these holds:

- `/run/reboot-required` exists;
- `/run/ostree/staged-deployment` or `/run/composefs/staged-deployment`
  exists;
- `bootc status --format=json` reports a staged image.

The icon is yellow-toned for a pending reboot and red for long uptime,
using theme icons and a tooltip. A "Restart…" row opens the shell's
restart dialog. It can no longer recolour the power button: v1 has no
capability for restyling shell widgets. Off by default, as in Dakota.

## Order of work

1. Plan (this page) and extension API v1: crate `tuna-extension`, the
   shell's host, the Extensions window, and capability-boundary tests.
2. Built-ins: Caffeine (#1500), then the audio device hider and renamer
   (#1499).
3. Tuna extensions in daily-use order: Tailscale, GSConnect, Custom
   Command Menu, BudsLink, Sync Folder Toggle, Power Status Color.
4. Built-ins that touch busier files: Bazaar (app menu), Gradia
   (screenshot UI) and fuzzy search.
5. Ohio: ship the ports and their upstream schemas, and enable
   `org.tuna.shell.extensions enabled-extensions` with Dakota's defaults.
   The GNOME Shell extension elements stay out of the image. Ohio has no
   GNOME session, and they would pull `core/gnome-shell.bst` back in.

Each port lands with unit tests of its pure logic, a docs entry here,
and its manifest. Ports that talk to a daemon (Tailscale, Syncthing,
GSConnect, BudsLink) also get tests against a fake of that daemon's API.
