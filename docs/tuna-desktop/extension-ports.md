---
sidebar_position: 27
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

There are four homes:

- **Built-in.** Core desktop behaviour that belongs in the shell
  itself, written natively in `tuna-shell-gtk` (and shared cores in `crates/shell-host`).
- **Ohio extension.** An out-of-process Rust program on extension API
  v1 ([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#tuna-extensions-api-v1)), kept in
  tuna-os/ohio ([Ohio's extensions](#ohios-extensions)). Parity with
  Bluefin and Dakota is Ohio's goal, so what only parity needs lives there.
- **Tuna extension.** The same kind of program, kept here in the
  `tuna-extension-ports` crate. Only Agent Quota, which ports nothing.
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
| GSConnect (`gsconnect@andyholmes.github.io`) | on | GPL-2.0+ | Ohio extension for **Valent** (owner decision): a Quick Settings tile and device menu over Valent's D-Bus API; Valent replaces GSConnect's daemon | Paired devices do not carry over; re-pair in Valent ([Valent](#valent-tuna-extension)) | `tuna-ext-valent` |
| BudsLink Companion (`BudsLink-Companion@maniacx.github.com`) | on | GPL-3.0 | Ohio extension: battery indicator and controls over the BudsLink app's D-Bus API | `org.gnome.shell.extensions.BudsLink-Companion`, read in place | ported: `tuna-ext-budslink` |
| Custom Command Menu (`custom-command-list@storageb.github.com`) | on | GPL-3.0 | Ohio extension: a top-bar menu (`tuna-ext-command-menu`) | `org.gnome.shell.extensions.custom-command-list`, read in place | done |
| Tiling Shell (`tilingshell@ferrarodomenico.com`) | on | GPL-3.0 | Covered elsewhere: Tuna's tiling, opt-in quarter tiling (`org.tuna.shell.wm corner-tiling`) and scroll (strip) mode | Not mapped (different model) | other stream |
| Power Status Color (`power-status-color@projectbluefin.io`) | off | none declared | Ohio extension: a yellow, then red, restart icon and menu (or power button) while an update waits or uptime is long (`tuna-ext-power-status`) | Tuna's own `power-button` | done |
| Audio Devices Hider (`quicksettings-audio-devices-hider@marcinjahn.com`) | off | MIT | Built-in: the Sound menus | `org.tuna.shell.audio-devices`, same keys; one-time dconf import | [#1499](https://github.com/tuna-os/tuna-desktop/pull/1499) |
| Audio Devices Renamer (`quicksettings-audio-devices-renamer@marcinjahn.com`) | off | MIT | Built-in: the Sound menus | as above | [#1499](https://github.com/tuna-os/tuna-desktop/pull/1499) |
| Sync Folder Toggle (`syncthing-toggle@projectbluefin.io`) | off | GPL-3.0+ | Ohio extension: Quick Settings toggle for the Syncthing user unit | `org.gnome.shell.extensions.syncthing-toggle`, read in place | ported: `tuna-ext-syncthing` |
| Tailscale QS (`tailscale-gnome-qs@tailscale-qs.github.io`) | off | GPL-3.0 | Ohio extension: Quick Settings toggle and menu over the Tailscale LocalAPI; hides `tailscale systray`'s tray icon while it runs; adds tailnet files (Taildrive in Nautilus) | No settings | ported: `tuna-ext-tailscale` |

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
  - Valent (for GSConnect), Custom Command Menu and BudsLink, as Ohio extensions;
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
(`org.gnome.Shell.SearchProvider2`, `crates/shell-common/src/providers.rs`).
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
(`crates/shell-common/src/tray_switch.rs`, proof G-TRAY-OFF).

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

<a id="valent-tuna-extension"></a>

### Ohio's extensions

These six are Ohio's, not Tuna Desktop's. Their code, manifests, settings,
pictures, tests and notes are in tuna-os/ohio's
[`extensions/`](https://github.com/tuna-os/ohio/blob/testing/extensions/README.md):

- [Tailscale](https://github.com/tuna-os/ohio/blob/testing/extensions/README.md#tailscale)
- [Valent, for GSConnect](https://github.com/tuna-os/ohio/blob/testing/extensions/README.md#valent)
- [Custom Command Menu](https://github.com/tuna-os/ohio/blob/testing/extensions/README.md#custom-command-menu)
- [BudsLink](https://github.com/tuna-os/ohio/blob/testing/extensions/README.md#budslink)
- [Sync Folder Toggle](https://github.com/tuna-os/ohio/blob/testing/extensions/README.md#sync-folder)
- [Power Status Color](https://github.com/tuna-os/ohio/blob/testing/extensions/README.md#power-status)

They use only the public extension API, so any image or user can build and
install them the same way. Tuna Desktop's own packages don't carry them.

The shell's tests still run them, because they use more of the API than any
other extension. `scripts/tuna-ohio-extensions` fetches Ohio at a pinned
commit and builds them into `target/debug`. A change to the API that breaks
one shows up in the gtk-shell lane. To test a change to an extension itself,
merge it in Ohio first, then move the pinned commit.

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

Each port lands with unit tests of its pure logic, a docs entry, and its
manifest. The ports of step 3 moved to tuna-os/ohio afterwards. Ports that talk to a daemon (Tailscale, Syncthing,
Valent, BudsLink) also get tests against a fake of that daemon's API.
