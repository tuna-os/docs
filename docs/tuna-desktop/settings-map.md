---
sidebar_position: 57
title: "settings map"
---

Tuna Desktop reads GNOME 51's own GSettings schemas. It ships no shim schemas
and runs no translating daemon.

The [exhaustive desktop inventory](https://github.com/tuna-os/tuna-desktop/blob/main/docs/settings-desktop-inventory.md) lists
every one of the 428 GNOME 51 desktop-schema keys. The sections below
explain common keys and related Shell/Mutter/settings-daemon settings. The Marlin image already carries
`gsettings-desktop-schemas`, so the keys exist and GNOME Settings can write them. Schema presence does not
establish functional compatibility: [the GNOME Settings audit](https://github.com/tuna-os/tuna-desktop/blob/main/docs/gnome-settings-audit.md)
tracks ineffective controls and unqualified service integrations. Ledger row P-ST-01 tracks this page.

The schemas below are also the allowlist of the coding-agent tools
([agent-tools.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/agent-tools.md)): `tuna-mcp` reads and writes no other
schema, and a unit test fails when this page and its list disagree.

This page records that decision for R9 (knowledge entry
`learnings/dconf-settings-interop.md`).

Pointer custom acceleration curves and the touchpad typing timeout travel in
shell-control wire 0.56. The shell and compositor must ship together because
`InputSettings` uses positional postcard encoding.

**Status words.**

- **Honored**: Tuna Desktop reads the key and reacts while it runs.
- **Via GTK**: GTK or libadwaita reads the key for every app and for the
  shell, so nothing in Tuna Desktop has to.
- **Ignored**: the key has no effect yet. The reason and owner are given.

## Dictation settings

`org.tuna.dictation` (`share/glib-2.0/schemas/org.tuna.dictation.gschema.xml`)
configures the opt-in Dictation (Tuna) input source: `endpoint`, `model`,
`language` and `allow-remote` (default false; a non-loopback endpoint is
refused unless it is on). [dictation.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/dictation.md#settings) describes
them.

## Tuna Desktop shell settings

Tuna's own schema (`share/glib-2.0/schemas/org.tuna.shell.gschema.xml`,
installed by every package) holds features GNOME Shell 51 does not have;
each default keeps GNOME 51's behaviour. GSettings rather than the legacy
shell's `prefs.json`: the GTK shell reads every other setting live from
GSettings, `gsettings`/dconf-editor can change it without a settings UI,
and images can set vendor defaults with a dconf profile or schema override.

| Key | Status | Notes |
|---|---|---|
| org.tuna.shell.color-filter enabled, filter | Honored | Tuna extension beyond GNOME 51 (#1643; GNOME has only the requests gnome-shell#6569 and gnome-control-center#2416). Off by default. On: the compositor draws the screen through `filter`, protanopia/deuteranopia/tritanopia correction or simulation or linear-light grayscale, applied in linear light; screenshots carry it as GNOME's stage colour effects reach its captures. The Accessibility menu's "Color Filter" toggles `enabled`. [color-filters.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/color-filters.md). Proofs G-COLOR-FILTER-OFF, G-COLOR-FILTER-MENU, G-COLOR-FILTER-PIXELS, G-COLOR-FILTER-CAPTURE, G-COLOR-FILTER-RESET |
| org.tuna.shell.pointer shake-to-find | Honored | Tuna extension beyond GNOME 51 (#1647; GNOME has only the request gnome-shell#4027). Off by default. On: a quick back-and-forth shake (KWin's detector and defaults) enlarges the compositor-drawn cursor 3x for 2 s, over 200 ms (at once under reduced motion); never while dragging, with the pointer locked or confined, or locked. [shake-to-find.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/shake-to-find.md). Proofs G-SHAKE-OFF, G-SHAKE-GROW, G-SHAKE-DRAG, G-SHAKE-REDUCED |
| org.tuna.shell.blur enabled | Honored | Off by default (GNOME 51 blurs only the lock screen). On: the top bar, the dash (and the dock) and quick settings turn translucent over a CSS `backdrop-filter` that GTK 4.24 sends as an ext-background-effect-v1 region, blurred by the compositor as Mutter 51 does; live, as Blur my Shell. Off under `org.gnome.desktop.a11y.interface high-contrast`, with GTK older than 4.24, or when the compositor offers no blur. Tints keep white text at 4.5:1 over a white wallpaper. Proofs G-SHELL-BLUR-OFF, G-SHELL-BLUR-PANEL, G-SHELL-BLUR-LIVE |
| org.tuna.shell.blur panel, dash, quick-settings | Honored | Per-part switches (default on). The bar is never blurred in the overview (GNOME's see-through bar). Proof G-SHELL-BLUR-DASH |
| org.gnome.shell enabled-extensions `blur-my-shell@aunetx` | Honored | Turns the shell blur on like `org.tuna.shell.blur enabled`; Blur my Shell's own keys map onto Tuna's as [dock-and-blur.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/dock-and-blur.md#blur) lists |
| org.tuna.shell.blur-my-shell.applications blur, enable-all, whitelist, blacklist | Honored | Blur my Shell's keys at its dconf path: while the shell blur is on, the compositor blurs behind whole windows of the listed apps (default Blueshell and Ghostty). Proofs G-BLUR-APPS-OFF, G-BLUR-APPS, G-BLUR-APPS-LIST |
| org.tuna.shell.blur-my-shell sigma, brightness | Honored | Blur my Shell's root keys: the blur radius (twice sigma) and backdrop brightness for the shell's surfaces and blurred app windows; defaults are Mutter's look (12, 1). Proof G-BLUR-STYLE |
| org.tuna.shell.blur panel-opaque-near-windows | Honored | Default on: the bar turns opaque while a normal window or dialog comes within 5 px of it (Blur my Shell's window proximity; the compositor's `WindowNearPanel`, control protocol 0.63). Proof G-SHELL-BLUR-NEAR |
| org.tuna.shell.dock enabled | Honored | Off by default (GNOME 51 shows the dash only in the overview). On, or with `dash-to-dock@micxgx.gmail.com` in `org.gnome.shell enabled-extensions`: the dash stays outside the overview as a dock, like Dash to Dock. Proofs G-DOCK-OFF, G-DOCK-VISIBLE |
| org.tuna.shell.dock (Dash to Dock's keys, at `/org/gnome/shell/extensions/dash-to-dock/`) | Partial | `dock-position`, `dock-fixed` (with a strut), `autohide`, `intellihide`, `intellihide-mode`, `autohide-in-fullscreen`, `show-delay`, `hide-delay`, `animation-time`, `extend-height`, `height-fraction`, `dash-max-icon-size`, `icon-size-fixed`, `show-favorites`, `show-running`, `show-show-apps-button`, `show-apps-at-top`, the four click actions, `scroll-action`, `running-indicator-style`, `show-trash`, `show-mounts`, `show-mounts-network`, `require-pressure-to-show`, `pressure-threshold`, `multi-monitor`, `preferred-monitor-by-connector` are honoured live; the rest are not read yet. Every key in [dock-and-blur.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/dock-and-blur.md#settings). Proofs G-DOCK-INTELLIHIDE, G-DOCK-STRUT, G-DOCK-POSITION, G-DOCK-ICON-SIZE, G-DOCK-CLICK, G-DOCK-SCROLL, G-DOCK-INDICATOR, G-DOCK-PLACES |
| org.tuna.shell.brightness floor | Honored | `gnome` by default (GNOME 51's floor, max(1, max_brightness / 100)). `minimum` lets the brightness slider, keys and Cycle go down to raw 1, `off` to raw 0 (backlight off); live. Idle dimming and automatic brightness stop at `minimum`; locking and a clean exit lift the panel to GNOME's floor. Rules in [brightness-contract.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/brightness-contract.md#opt-in-lower-floor). Proof G-BRIGHTNESS-FLOOR |
| org.tuna.shell.strip enabled | Honored | Off by default (GNOME 51 floats windows). On: every window becomes a column of niri's scrolling strip. Read live by the compositor; Super+Shift+T and the Quick Settings "Scrolling" toggle write it, so the choice survives logout. Proof G-SCROLL-SETTING |
| org.tuna.shell.strip focus-indicator | Honored | 'paperwm' (default): PaperWM's selection, the accent at half opacity as a rounded rectangle 10 px outside the focused column with a soft edge, opaque under `org.gnome.desktop.a11y.interface high-contrast`, springing between columns (jumping under reduced motion); 'ring': niri's 4 px #7fc8ff ring; 'none'. Live. Proof G-SCROLL-SELECTION |
| org.tuna.shell.mosaic enabled | Honored | Off by default (GNOME 51 floats windows). On: Mosaic (experiment) arranges the active workspace's floating windows without overlap, at their own sizes while they fit and shrunk together toward their minimum (at least 360×240; fixed-size windows never) before any overflows; a window that does not fit even then floats centred above. Scroll mode (`org.tuna.shell.strip enabled`) takes precedence. Read live by the compositor. See [experimental-modes.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/experimental-modes.md). Proof G-MOSAIC-SETTING |
| org.tuna.shell.strip touchpad-swipe | Honored | 'niri' (default): in scroll mode, outside the overview, a three-finger horizontal swipe scrolls the strip with niri's momentum and column snapping, and a vertical one switches workspaces; four fingers keep GNOME's gestures. 'gnome': GNOME 51's gestures in scroll mode too. The floating layout always uses GNOME's. Live. Proof G-SCROLL-SWIPE |
| org.tuna.shell.audio-devices excluded-output-names, output-names-map | Honored | Built-in port of the Quick Settings Audio Devices Hider and Renamer extensions (MIT, Marcin Jahn; behaviour only, `crates/shell-gtk/src/audio_devices.rs`). Outputs named in `excluded-output-names` leave the sound output menu, except the one in use; `output-names-map` (`{'original': 'custom'}`) shows a custom name; live. Names are the menu's original names, which the shell writes to `available-output-names`. No settings UI yet: `gsettings get org.tuna.shell.audio-devices available-output-names`, then for example `gsettings set org.tuna.shell.audio-devices excluded-output-names "['HDMI – Monitor']"` or `gsettings set org.tuna.shell.audio-devices output-names-map "{'HDMI – Monitor': 'TV'}"`. Proof G-QS-SOUND-HIDE-RENAME |
| org.tuna.shell.audio-devices excluded-input-names, input-names-map, available-input-names | Not applicable | Kept with the extensions' names and types so migrated values survive; Quick Settings has no sound input menu yet |
| org.tuna.shell.audio-devices migrated | Honored | Once per user the shell copies the extensions' `excluded-*-names` and `*-names-map` from `/org/gnome/shell/extensions/quicksettings-audio-devices-hider/` and `…-renamer/` (`dconf read`), never over a key already set. GNOME's names are `description – origin`, Tuna's `port – device`, so an imported name may need updating from `available-output-names` |
| org.tuna.shell.quick-settings auto-brightness | Honored | Off by default (GNOME 51's brightness slider has no menu). On, and with a light sensor (iio-sensor-proxy `HasAmbientLight`): the slider gets a menu arrow whose "Automatic Screen Brightness" switch reads and writes `org.gnome.settings-daemon.plugins.power ambient-enabled`, as gnome-shell!4461 proposes. Live. Ahead of GNOME, #1723. Proofs G-AUTOBRIGHT-OFF, G-AUTOBRIGHT-SWITCH, G-AUTOBRIGHT-SENSOR |
| org.tuna.shell.magnifier scroll-zoom | Honored | Off by default (GNOME 51: the scroll reaches the application). On, with the screen magnifier on: Super+Shift+scroll zooms (x1.125 per wheel detent, x1.025 per touchpad unit, never below 1) as gnome-shell!4353 proposes, and the shell stores the factor in `org.gnome.desktop.a11y.magnifier mag-factor`. Live. Ahead of GNOME, #1727. Proofs G-MAGSCROLL-OFF, G-MAGSCROLL-ZOOM, G-MAGSCROLL-WRITEBACK, G-MAGSCROLL-SETTINGS |
| org.tuna.shell.panel battery-gauge | Honored | Off by default (GNOME 51's Adwaita battery icons). On: the top bar's battery and the quick-settings battery pill draw the gauge from GNOME Design's battery status mockup: green with a bolt while charging, the foreground colour normally, yellow at 20 % or less, a red "!" at 10 % or less, all red at 5 % or less. Live. Ahead of GNOME, #1724. Proofs G-BATGAUGE-OFF, G-BATGAUGE-STATES, G-BATGAUGE-A11Y, G-BATGAUGE-PILL |
| org.tuna.shell.caffeine show-toggle | Honored | Off by default (GNOME 51 has no such toggle). On: quick settings shows Caffeine, the built-in port of the Caffeine extension Dakota enabled (`crates/shell-gtk/src/caffeine.rs`). On, it holds one `org.gnome.SessionManager` suspend+idle inhibitor (`Inhibit` flags 12) from the shell, which the compositor's idle lock and gsd-power honour; off releases it. Proof G-QS-CAFFEINE |
| org.tuna.shell.caffeine user-enabled, restore-state, countdown-timer, duration-timer-list, show-indicator, show-notifications, show-timer | Honored | The Caffeine extension's keys with the same names and types: on/off (also written by the toggle), turning it back on at login, the countdown (0 = infinite) and the menu's presets, the panel icon (`only-active`, `always`, `never`), the on/off OSD and the countdown in the toggle's subtitle. On first start the shell copies a user's values from `/org/gnome/shell/extensions/caffeine/` once (`migrated`). Not ported: app and fullscreen triggers, Night Light control, the indicator position and the shortcut |
| org.tuna.shell.clipboard enabled, max-items, max-age, sensitive-max-age, toggle-clipboard-history | Honored | Clipboard history (#1556, [design](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/clipboard-history.md)). Off by default (GNOME 51 has no clipboard history). On: the compositor keeps up to `max-items` copied texts in memory for `max-age` minutes (content a password manager marks sensitive masked, with a reveal button, for `sensitive-max-age` minutes and dropped on lock) and nothing while locked; the top bar shows the clipboard indicator and Super+Shift+V (`toggle-clipboard-history`, grabbed only while on, and taking its chord from GNOME's own bindings: Ohio sets Super+V) opens the history. Turning it off forgets it. Other apps reach it only through `org.tuna.Shell.ClipboardHistory1` and the `read-clipboard-history` grant in `org.tuna.shell.launcher` (below) (`crates/compositor/src/clipboard_history.rs`, `crates/compositor/src/clipboard_dbus.rs`, `crates/shell-gtk/src/clipboard.rs`) |
| org.tuna.shell.launcher list-windows-allowed-clients, list-windows-denied-clients | Honored | The `list-windows` grant for Compass's window contract `org.tunaos.compass.Shell.Windows` (#1687, [compass-integration](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/compass-integration.md#windows)). Both default to `[]`, so every app is asked on first use (GNOME 51 has no such contract; Ohio pre-grants `org.tunaos.compass`). Read on each call by `crates/shell-gtk/src/compass_windows.rs`; the prompt (`windows_consent.rs`) saves Allow and Deny here, and removing an id revokes it on the next call |
| org.tuna.shell default-agent, org.tuna.shell.keybindings open-agent | Honored | The opt-in default coding agent ([default-agent.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/default-agent.md), #1912, #1913). `default-agent` is empty by default, which turns every agent feature off; one of the shared ids (`claude`, `codex`, …) turns on the `open-agent` shortcut (unbound by default) and crash diagnosis by `tuna-crash-agent`. Read live by the shell and the service |
| org.tuna.shell.launcher app-ids | Honored | Opt-in launcher placement rule (#1686, [compass-integration](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/compass-integration.md)). Default `[]` (GNOME 51 placement unchanged; Ohio sets `['org.tunaos.compass']`). Read live by `wm_preferences.rs`; a toplevel whose verified `wp_security_context_v1` `app_id` matches floats centred on the pointer's output, stacks above normal windows and below shell layers/popups, stays out of the strip/Mosaic/Alt+Tab/overview/dock/`ext-foreign-toplevel-list`/focus history, and returns focus on close or unfocus. Proofs G-LAUNCHER-OFF, G-LAUNCHER-FLOAT, G-LAUNCHER-EXCLUSION, G-LAUNCHER-HOST-REFUSED, G-LAUNCHER-FOCUS-RETURN |
| org.tuna.shell.launcher clipboard-history-allowed-clients, clipboard-history-denied-clients | Honored | The `read-clipboard-history` grant for `org.tuna.Shell.ClipboardHistory1` (#1651, [clipboard history](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/clipboard-history.md#access-control)): `List`, `Get`, `Select`, `Paste`, `Delete`, `Clear`. Both default to `[]`, so every app is asked on first use (GNOME 51 has no such interface; Ohio may pre-grant `org.tunaos.compass`, ohio#98). App ids come from `.flatpak-info` or the systemd `app-*.scope`; a caller with neither is refused. The compositor gets the lists from the shell over the control socket; the prompt (`crates/shell-gtk/src/clipboard_consent.rs`) saves Allow and Deny here, and removing an id revokes it on the next call. Kept out of `org.tuna.shell.clipboard` so that writing clipboard preferences can never grant access. Nothing is served while locked, and copies marked sensitive (kept for `sensitive-max-age`) are never served |

Not offered: blur behind the overview's background. The overview backdrop
is the compositor's flat #222226 under the window previews, and shell
surfaces stack above the previews, so a shell blur there would blur the
previews or a flat fill. Notification banners stay opaque: GNOME 51's own
banner header (#b2b2b4 on #54545a) is already 3.5:1.

## org.gnome.desktop.interface

| Key | Status | Notes |
|---|---|---|
| color-scheme | Honored | The Dark Style tile writes it. The shell and apps follow it through libadwaita. Proof G-QS-DARK |
| accent-color | Via GTK | libadwaita applies it |
| font-name | Honored | Live shell CSS family, base size, weight, style and stretch (with semantic emphasis preserved) and GTK client font settings; proof G-SETTINGS-FONT |
| document-font-name, monospace-font-name | Via GTK | Live for GTK apps reading the keys via Gio.Settings (as gnome-terminal/gedit do), with a visible repaint; Tuna Desktop chrome still uses font-name. Proof G-SET-FONTS |
| text-scaling-factor | Via GTK | Live GTK Wayland DPI translation; proof G-SETTINGS-FONT |
| gtk-theme, icon-theme, cursor-theme, cursor-size | Via GTK | Inside apps. The compositor's own cursor ignores them (#89) |
| clock-format | Honored | Panel clock, live 12h/24h rendering. Proof G-SET-CLOCK |
| clock-show-weekday, clock-show-date, clock-show-seconds | Honored | Panel clock, built as gnome-desktop's wall clock builds it. Proofs G-SETTINGS-CLOCK (seconds), G-SET-CLOCK (date) |
| enable-hot-corners | Honored | Live. Proof G-SETTINGS-INPUT |
| enable-animations | Honored | Live idle fade, GTK transitions and compositor overview/strip motion; disabled transitions finish immediately. Proofs G-ANIMATIONS-OFF, G-INTROSPECT-MOTION |
| show-battery-percentage | Honored | UPower DisplayDevice panel percentage; updates live |

GNOME 51 `org.gnome.desktop.a11y.interface reduced-motion` is read live and combines with `enable-animations` into one motion policy shared by the shell and compositor: `full`, `fade-only` or `off`. `enable-animations=false` is `off`: every transition finishes immediately. `reduce` with animations enabled is `fade-only`, as in GNOME 51: opacity fades (the idle shield) keep running, while translation and scale (compositor overview and strip motion, the shell's GTK transitions) finish immediately. `enable-animations` itself, and Introspect's `AnimationsEnabled`, stay true under Reduced Motion, as GNOME reports them. GNOME Shell's `GNOME_SHELL_SLOWDOWN_FACTOR` environment variable scales every duration as GNOME's `adjustAnimationTime` does. Older schema sets keep the existing animation policy. This controls the desktop shell; application toolkits remain responsible for their own transitions. Proofs G-ANIMATIONS-OFF, G-INTROSPECT-MOTION.

## Session, lock and notifications

| Schema and key | Status | Notes |
|---|---|---|
| org.gnome.desktop.session idle-delay | Honored | Live, through the shell's `SetIdleTimeout` command (G-SETTINGS-IDLE); gsd-power dims at half the delay and blanks 30 s into idleness once the shield is up (V-GSD-POWER-IDLE) |
| org.gnome.desktop.screensaver lock-enabled, lock-delay | Honored | Idle fades to black over ten seconds; lock waits for the larger of fade duration and lock-delay. Activity cancels blanking; an authenticated lock remains latched |
| org.gnome.desktop.screensaver picture-uri | Honored | Blurred, dimmed lock background; empty or missing files fall back to the desktop wallpaper |
| org.gnome.desktop.notifications show-banners | Honored | Mirrors Do Not Disturb live in both directions. Proof G-NOTIFY-DND and G-SETTINGS-NOTIFICATIONS (external writes and banner policy) |
| org.gnome.desktop.notifications show-in-lock-screen, application-children; org.gnome.desktop.notifications.application (enable, enable-sound-alerts, show-banners, force-expanded, show-in-lock-screen, details-in-lock-screen, application-id) | Honored | GNOME 51's per-app notification policy (messageTray.js `NotificationApplicationPolicy`), watched live: a disabled app's notifications are kept hidden and come back to the list when it is enabled again; banners combine both `show-banners`; each banner plays its `sound-name`/`sound-file` as it shows unless `enable-sound-alerts` (or `org.gnome.desktop.sound event-sounds`) is off; `force-expanded` opens banners expanded, as critical ones always open; while locked no banner shows and the lock screen lists each allowed app's unseen count, titles and bodies only with `details-in-lock-screen` (unlockDialog.js `NotificationsBox`). Proofs G-NOTIFY-POLICY, G-NOTIFY-RESTORE, G-NOTIFY-LOCK, G-NOTIFY-LOCK-PIXELS, G-NOTIFY-LOCK-LIVE, G-NOTIFY-SOUND, G-NOTIFY-EXPANDED (#348) |
| org.gnome.desktop.search-providers (all keys) | Honored | disable-external, disabled, enabled and sort-order, live: a change reloads the providers, as does an app install or removal. Proofs G-SEARCH-PROVIDER, G-SEARCH-PROVIDER-RELOAD |
| org.tuna.shell.updates (enabled, check-interval, sources) | Tuna-only | The update indicator (`crates/shell-gtk/src/updates.rs`, #1713): Flatpak (`flatpak remote-ls --updates`) and system image (`bootc status`, else `rpm-ostree status`) updates as a top-bar icon and a Quick Settings tile that opens the store. Off by default; GNOME 51 has none. Proof G-UPDATES |
| org.gnome.desktop.background picture-uri, picture-uri-dark | Honored | Wallpaper: live publish, metadata and content identity, decode and visible repaint, with file-replacement refresh, an ignored invalid URI and revert. Proof G-SET-WALLPAPER |
| org.gnome.shell favorite-apps | Honored | The dash's favorites, GNOME's `AppFavorites` (`crates/shell-gtk/src/app_favorites.rs`): read at start and followed live whoever writes it; written (installed apps only) by a drop on the dash, the app menu's Pin to Dash / Unpin and the Undo of their notice. Without the schema the dash shows GNOME's defaults and nothing can be pinned. The pins of `~/.local/share/tuna-shell/favorites.json` (the legacy `tuna-shell-host`'s) are imported once when the shell starts with the key unset; `favorite-apps-imported` beside the file keeps the import from running again. Proofs G-DASH-PIN-DND, G-FAVORITES-LIVE, G-APP-MENU, G-FAVORITES-IMPORT |
| org.gnome.desktop.app-folders (folder-children and each folder's name, apps, categories, excluded-apps, translate) | Honored | App-grid folders, read on each grid open. Proof G-APP-FOLDERS |
| org.gnome.shell command-history | Honored | the Run a Command dialog's Up/Down history, GNOME's `HistoryManager` (512 entries, moved-to-end, live reload); written on every new line (`crates/shell-gtk/src/run_dialog.rs`, #357) |
| org.gnome.shell enabled-extensions | Ignored | GNOME Shell extensions are JavaScript. Tuna Desktop has its own extension point |
| org.gnome.desktop.media-handling automount, autorun-never, autorun-x-content-start-app, autorun-x-content-ignore, autorun-x-content-open-folder | Honored | GNOME Shell 51's automount and autorun components in the GTK shell (`crates/shell-gtk/src/removable_media.rs`): hotplugged volumes mount while unlocked, active and uninhibited (automount inhibitor flag 16 from the compositor's `org.gnome.SessionManager`); a new mount launches its first `x-content` type's default app, opens the folder, does nothing, or posts the "“name” connected" notification with "Open with" actions. Mounts without an `x-content` type are sniffed in-process (gnome-shell's hotplug sniffer). `automount-open` has no GNOME 51 consumer (#361) |
| org.gnome.shell remember-mount-password | Honored | The shell's volume passphrase prompt (`crates/shell-gtk/src/mount_operation.rs`, GNOME's `ShellMountPasswordDialog`) starts "Remember Password" from it and writes the choice back on Unlock (#361) |
| org.gnome.shell last-selected-power-profile | Honored | The Power Mode tile (`crates/shell-gtk/src/services.rs`, GNOME's `powerProfiles.js`) switches to balanced when a profile is active and back to this key's profile otherwise (default `power-saver`); every non-balanced profile the daemon reports, whether picked from the menu, the tile or `powerprofilesctl`, is written back to it. Proof G-QS-POWER-LAST (#1197) |
| org.gnome.shell welcome-dialog-last-shown-version | Honored | The "Welcome to &lt;OS>" dialog with Take Tour and Skip (`crates/shell-gtk/src/welcome.rs`, GNOME's `welcomeDialog.js` and `main.js` `_handleShowWelcomeScreen`): at startup, when the key predates `40.beta` (GNOME's `GNOMEversionCompare`; empty is the oldest, a huge number disables the dialog), the key is set to the shell's version `51.0` and the dialog opens if gnome-tour (`org.gnome.Tour.desktop`) is installed; without it nothing opens but the version is still recorded, as in GNOME. Not shown to root. Proofs G-WELCOME-DIALOG, G-WELCOME-ONCE, G-WELCOME-TOUR, G-WELCOME-NO-TOUR (#1196) |
| org.gnome.settings-daemon.plugins.color night-light-enabled | Honored | The Night Light tile writes it; the compositor reads it live and tints every output in GL. It owns `org.gnome.SettingsDaemon.Color`, so gsd-color is not started. Proof G-QS-NIGHT (#339) |
| org.gnome.settings-daemon.plugins.color night-light-temperature, night-light-schedule-automatic, night-light-schedule-from, night-light-schedule-to, night-light-last-coordinates | Honored | Read live by the compositor: gsd 51's clamp, local-time automatic and from/to schedules (midnight wrap, DST, runtime zone change), one-hour edge smear and 5 s jump smoothing. Geoclue never updates night-light-last-coordinates, so automatic mode uses the stored value or the from/to window. Proof G-QS-NIGHT drives NightLightPreview against night-light-temperature (#339) |
| org.gnome.settings-daemon.plugins.power idle-dim, idle-brightness | Honored | gsd-power calls the shell's `org.gnome.Shell.Brightness.SetDimming`; the shell clips to `idle-brightness`. Proof V-GSD-POWER-IDLE (call observed; no physical backlight in the VM) |
| org.gnome.settings-daemon.plugins.power sleep-inactive-ac-timeout, sleep-inactive-ac-type, sleep-inactive-battery-timeout, sleep-inactive-battery-type, power-saver-profile-on-low-battery, ambient-enabled | Honored (unqualified) | Consumed by the running gsd-power; automatic suspend, battery policy and ambient light are not proven (gsd-power never suspends a VM) |
| org.gnome.settings-daemon.plugins.power power-button-action | Honored | gsd-media-keys holds logind's `handle-power-key`, `handle-suspend-key` and `handle-hibernate-key` block inhibitor, so logind's HandlePowerKey never applies. The power key follows the key live, as in GNOME 51: `interactive` calls `org.gnome.SessionManager.Shutdown`, which opens the shell's end-session dialog (nothing while locked); `suspend` and `hibernate` go through logind and fall back to the dialog when logind cannot do them; `nothing` does nothing. gsd 51 powers a virtual machine (hostnamed chassis `vm`) off for every value except `nothing`. Proof V-POWER-BUTTON |

Wallpaper source observations run on bounded workers rather than filesystem reads
on the frame thread. An observation is repeated when what it read changes, as
GNOME's `background.js` follows its file with a `Gio.FileMonitor`: inotify watches
the directory of the picture, of each symbolic link on the way to it and of each
slideshow picture, for that name being written, replaced, renamed over,
re-permissioned or removed, and the file itself, for writes through another link
(#503). A change is observed again at once, within the second the earlier timed
re-observation allowed, and an unchanged picture is never read again. A source no
watch vouches for (a network or FUSE filesystem, where inotify misses other hosts'
and the daemon's changes; a watch that could not be placed) and a slideshow are
also observed again every 5 s, GIO's poll interval for a file it cannot monitor.
File identities include the bounded source's SHA-256 as well as device, inode,
size and nanosecond mtime/ctime: same-length in-place edits must invalidate static
caches and slideshow epochs even when the filesystem coalesces timestamps. Decode
workers validate the bytes against the observed digest and recheck source
identities before publishing. Native SVG FontConfig directory observations also
re-enumerate sorted raw member names before accepting a receipt; unchanged
directory metadata alone does not prove membership is unchanged.

## GNOME Settings Daemon plugins

GNOME 51 starts gnome-settings-daemon's plugins from gnome-session's
`gnome-session-basic-services.target` and `gnome-session-services.target`
(gnome-session 51 `data/`), each through the plugin's own
`org.gnome.SettingsDaemon.<Plugin>.target`, which requires
`gnome-session-initialized.target`. `tuna-session.target` wants
`gnome-session.target`, `gnome-session-initialized.target` and the plugin
targets below; the compositor holds gnome-session's leader FIFO so the targets
and plugins stop with the session, and starts
`gnome-session-x11-services-ready.target` when Xwayland is up, as GNOME Shell
51 does. The compositor serves the `org.gnome.SessionManager` subset the
plugins and the shell's power menu use (`InhibitedActions`, `SessionIsActive`,
`Inhibit`, `Uninhibit`, `IsInhibited`, `GetInhibitors`, `Suspend`, and
`Shutdown`, `Reboot` and `Logout`, which open the shell's
`org.gnome.SessionManager.EndSessionDialog` and carry its confirmation out);
idle inhibitors also hold off Tuna's idle lock.
Its `RestoreSupported` is false, as gnome-session 51 reports it, so GNOME
Settings hides "Reopen Windows After Login"; window restoration is the client
opt-in of `xdg_session_manager_v1` (P-SY-08). Tuna's
`org.tuna.desktop.session app-restore` (off by default, read at login) turns
on app relaunch: `RestoreSupported` becomes true, so the row shows, bound to
`org.gnome.desktop.session save-restore`, and gnome-session 51's private
`RegisterRestore` family is served (#1634).
Proof V-GSD-PLUGINS checks every started plugin's process, user, unit and bus name.

| Plugin (bus name `org.gnome.SettingsDaemon.*`) | GNOME 51 target | Tuna session |
|---|---|---|
| Power | basic-services | Started by gsd |
| Keyboard | basic-services | Started by gsd |
| Rfkill | basic-services | Started by gsd |
| Sharing | basic-services | Started by gsd |
| Smartcard | basic-services | Started by gsd |
| UsbProtection | basic-services | Started by gsd (acts only with USBGuard) |
| Datetime | services | Started by gsd |
| Housekeeping | services | Started by gsd |
| PrintNotifications | services | Started by gsd |
| ScreensaverProxy | services | Started by gsd (forwards `org.freedesktop.ScreenSaver` inhibits to the compositor's session manager) |
| Sound | services | Started by gsd |
| Wwan | services | Started by gsd |
| XSettings | x11-services | Started by gsd when Xwayland is ready (`DISPLAY` published then); the X11 window manager leaves `_XSETTINGS_S0` to it, as Mutter does, so it publishes GTK settings (`input-feedback-sounds` as `Net/EnableInputFeedbackSounds`, GTK modules) to X11 clients (G-XSETTINGS-SOUNDS); the compositor serves `org.gnome.Mutter.X11` `UiScalingFactor` (the ceiling of the largest logical scale, announced on change, #1841), so X11 clients render at the monitor scale instead of falling back to 1 |
| Color | services | Reimplemented by Tuna: the compositor owns the bus name (Night Light); ICC profiles are missing (P-DS-03) |
| MediaKeys | basic-services | Started by gsd. The shell binds none of the media-keys schema's keys while gsd-media-keys owns its bus name, and serves what it calls: `org.gnome.Shell` `GrabAccelerators`, `UngrabAccelerators`, `ShowOSD`, `FocusSearch`, `AcceleratorActivated`; `org.gnome.ScreenSaver.Lock`; `org.gnome.Shell.AudioDeviceSelection`; and the end-session dialog through the compositor's `org.gnome.SessionManager`. The screen brightness keys are GNOME Shell's own in GNOME 51 and stay the shell's |
| A11ySettings | basic-services | Reimplemented by Tuna: the compositor runs Orca and the shell sets `toolkit-accessibility`; gsd would start a second Orca |

## Displays

| File | Status | Notes |
|---|---|---|
| ~/.config/monitors.xml | Honored | The arrangement for the lit connectors sets each output's scale, position and primary monitor (hardware sessions). Proof D-SCALE |
| GNOME Settings' Displays panel | Partial | org.gnome.Mutter.DisplayConfig as Mutter 51: every mode, refresh rate and scale listed; resolution, refresh, scale, position, rotation, primary, mirroring and switching monitors off apply live; persistent changes await GNOME Shell's "Keep these display settings?" dialog (20 s revert) and are kept in Mutter's monitors.xml format in ~/.config/tuna/monitors.xml, read before GNOME's file. Proof G-DISPLAY-SETTINGS, D-MODES |

## Window management and input

| Schema and key | Status | Notes |
|---|---|---|
| org.gnome.shell.keybindings show-screenshot-ui, toggle-overview, toggle-application-view, toggle-message-tray, toggle-quick-settings, switch-to-application-1..9, open-new-window-application-1..9, screenshot, screenshot-window, screen-brightness-up, screen-brightness-down | Honored | read live, GNOME 51's defaults when the schema is missing; grabbed through the compositor like any accelerator (`crates/shell-gtk/src/keybindings.rs`) |
| org.gnome.shell.keybindings show-screen-recording-ui, focus-active-notification, shift-overview-up/down | Honored | recording UI; focus the current banner (Escape returns input); step session/picker/app grid in both directions; read and rebound live through shell grabs |
| org.gnome.shell.keybindings screen-brightness-up/down-monitor, screen-brightness-cycle(-monitor) | Honored | up/down/cycle through logind; monitor keys select the DRM connector under the pointer and never substitute another screen's backlight. Devices without a kernel connector association are unsupported and unchanged |
| org.gnome.mutter.keybindings switch-monitor | Honored | Super+P and XF86Display open GNOME's switch-monitor popup (Mirror, Join Displays, External Only, Built-in Only; `crates/shell-gtk/src/monitor_switch.rs`), grabbed through the compositor, read live, GNOME 51's defaults when the schema is missing. The compositor applies the choice as a temporary display configuration (`display_config::switch_config`, #1195) |
| org.gnome.mutter.keybindings rotate-monitor | Honored | XF86RotateWindows (read live, GNOME 51's default when the schema is missing) steps the lit built-in panel through transforms 0–3 as a temporary display configuration (`display_config::rotate_builtin_config`, #1536). Proof D-ROTATE-MONITOR |
| org.gnome.settings-daemon.plugins.media-keys screensaver | Honored | gsd-media-keys grabs it and calls `org.gnome.ScreenSaver.Lock`, which the shell refuses under `disable-lock-screen`. Without gsd-media-keys (the nested preview starts no session services) the shell binds it itself, with Super+L as the default. Proofs V-LOCK, G-LOCK-KEY |
| org.gnome.settings-daemon.plugins.media-keys volume-up/down/mute, quiet/precise variants, mic-mute, their -static bindings, volume-step | Honored | gsd-media-keys in the session: PipeWire through its Pulse server, `volume-step` (2% precise), the `allow-volume-above-100-percent` ceiling, feedback sounds, and the OSD through `ShowOSD`, including while locked. Without gsd-media-keys the shell's native PipeWire subset handles the same keys and stands down as soon as gsd-media-keys appears. Proofs V-MEDIA-VOLUME, V-AUDIO-AMPLIFICATION, G-GSD-MIC-MUTE, G-GSD-VOLUME-ONCE; native: G-MEDIA-VOLUME |
| org.gnome.settings-daemon.plugins.media-keys (every other key: play, pause, stop, previous, next, playback-*, the launchers, custom-keybindings, touchpad-toggle/on/off, rotate-video-lock, the accessibility toggles, eject, battery-status, rfkill, keyboard-brightness-*, logout, reboot, shutdown, power, suspend, hibernate) | Honored | gsd-media-keys: playback keys drive MPRIS players, launchers and custom shortcuts start through GIO, `rotate-video-lock` writes `orientation-lock` (which the compositor follows), the session keys call `org.gnome.SessionManager`. `touchpad-toggle` writes `send-events`, which takes effect with Tuna's touchpad device policy (#814). Proofs G-GSD-MPRIS, G-GSD-LAUNCHER, V-POWER-BUTTON |
| org.gnome.desktop.wm.keybindings activate-window-menu, toggle-maximized, maximize, unmaximize, minimize, close, begin-move, begin-resize, switch-input-source(-backward), switch-to-workspace-1/last/left/right, move-to-workspace-1/last/left/right; org.gnome.mutter.keybindings toggle-tiled-left/right | Honored | read live (GNOME 51's defaults without the schema), grabbed like any accelerator; once the shell grabs them the compositor's built-in defaults stand aside, so a rebound key moves and an emptied one reaches apps |
| org.gnome.desktop.wm.keybindings switch-applications(-backward), switch-group(-backward) | Honored | read live (GNOME 51's defaults without the schema) and handed to the compositor, which holds the switcher open while the chord's modifiers are held and commits when they are released; Shift steps backward, `Above_Tab` is the key above Tab |
| org.gnome.desktop.wm.keybindings switch-windows(-backward), cycle-windows(-backward), cycle-group(-backward) | Honored | compositor drives bound keys through SetSwitcherKeys: a window-only MRU popup (current workspace), or immediate window/app-group cycling without a popup. GNOME's switch-windows defaults are empty |
| org.gnome.desktop.wm.preferences button-layout | Via GTK | Client-side decorations read it |
| org.gnome.desktop.wm.preferences focus-mode, auto-raise, auto-raise-delay, raise-on-click, mouse-button-modifier, resize-with-right-button; org.gnome.mutter focus-change-on-pointer-rest | Honored | Read live by the compositor on an owned GIO thread, as Mutter 51 reads them in-process; GNOME 51's defaults (pointer rest on, as GNOME Shell's override) when a schema is missing. Sloppy/mouse focus on enter without raising, auto-raise in those modes only, raise-on-click for clicks, client activations and short grabs, the modifier and button for move/resize/window menu. Tuna differs: the scrollable strip keeps click focus; Mod2/Mod3/Mod5 modifiers contribute nothing. Proofs G-FOCUS-SLOPPY, G-FOCUS-AUTORAISE, G-FOCUS-MOUSE, G-FOCUS-RAISE-ON-CLICK, G-FOCUS-MODIFIER |
| org.gnome.desktop.wm.preferences num-workspaces | Honored | Read live by the shell (1–36) and applied by the compositor while `dynamic-workspaces` is off: empty slots kept, shrinking moves windows on removed workspaces to the new last one, as mutter 51. Proof G-WS-FIXED |
| org.gnome.desktop.wm.preferences audible-bell, visual-bell, visual-bell-type | Honored | The shell publishes the bell policy and the compositor rings, flashes the frame or flashes the screen as mutter 51 `src/core/bell.c`. Consumer tests only; audible/visual qualification stays open under #353 |
| org.gnome.mutter dynamic-workspaces, workspaces-only-on-primary, edge-tiling, center-new-windows | Honored | Read live by the shell into InputSettings (GNOME session defaults when the schema is missing). Dynamic workspaces follow gnome-shell 51's WorkspaceTracker, switching live to and from a fixed count; windows on a non-primary output show on every workspace and land on the active workspace when they return to the primary or the key goes off (mutter `meta_window_on_all_workspaces_changed`); edge tiling gates pointer-drag tiling and its preview; center-new-windows chooses mutter's centred placement or `find_first_fit` from the work area's corner. Proofs G-WS-FIXED, G-EDGE-TILING-OFF, G-CENTER-NEW-WINDOWS; multiple outputs by cargo test only (the nested proof has one output) |
| org.gnome.mutter auto-maximize, overlay-key | Honored | Read live by the shell into InputSettings (protocol 0.53; GNOME 51's defaults `true` and `Super` when the schema is missing). auto-maximize: a window placed for the first time whose size exceeds 80% of its work area opens maximized (mutter 51 `place.c:1088-1100`, `MAX_UNMAXIMIZED_WINDOW_AREA`), fixed-size windows excepted; the key applies to windows placed after it changes. overlay-key: parsed as mutter's `parse_special_key` (`prefs.c:1474-1526`: `Super` is Super_L and Super_R, `Super_R` only the right key, `''`/`disabled` none, unparsable values keep the previous key) and resolved against the live keymap for the lone-key overview tap. cargo:large_first_maps_open_maximized_under_auto_maximize, cargo:overlay_key_follows_mutters_parse_and_rebinds_live, cargo:auto_maximize_and_overlay_key_are_read_from_org_gnome_mutter; proofs G-AUTO-MAXIMIZE, G-OVERLAY-KEY |
| org.gnome.shell.app-switcher current-workspace-only, org.gnome.shell.window-switcher current-workspace-only | Honored | Read live by the shell, including while a switcher is open; independent keys with GNOME 51's defaults (apps off, windows on). Proof G-SWITCHER-WORKSPACE |
| org.gnome.desktop.peripherals.keyboard repeat, delay, repeat-interval | Honored | Seat key repeat, live. Proof G-SETTINGS-INPUT |
| org.gnome.desktop.a11y.keyboard (Sticky, Slow, Bounce, Toggle and Mouse Keys, their beeps and delays, `enable`) | Honored | Live; applied in the compositor's input pipeline before keybindings, the lock screen and every client, XWayland included. The keyboard shortcuts' switches are saved by the shell, which shows GNOME's confirmation. `timeout-enable` and `disable-timeout` are ignored, as in Mutter. Proofs G-A11Y-STICKY, G-A11Y-SHORTCUTS, G-A11Y-SLOW, G-A11Y-BOUNCE, G-A11Y-MOUSEKEYS |
| org.gnome.desktop.a11y.mouse (secondary click, hover click: time, threshold, mode, gesture directions) | Honored | Live; applied in the compositor's input pipeline ahead of every client. Window mode shows GNOME's click-type chooser in the panel; the shell draws GNOME's pie timer during each timeout. `click-type-window-visible` is ignored, as in GNOME Shell 51. Proofs G-A11Y-DWELL, G-A11Y-SECONDARY |
| org.gnome.desktop.peripherals.touchpad tap-to-click, natural-scroll, speed, disable-while-typing, disable-while-typing-timeout, left-handed, send-events, click-method, edge-scrolling-enabled, two-finger-scrolling-enabled, tap-and-drag, tap-and-drag-lock, tap-button-map, middle-click-emulation, accel-profile, custom-accel-config | Honored | libinput on hardware sessions, live and on hotplug, with Mutter 51's touchpad rules; left/right/mouse enum resolved in the shell. `disabled-on-external-mouse` is libinput's own mode; edge scrolling yields to two-finger scrolling as in Mutter; `tap-and-drag-lock` asks for sticky drag lock as Mutter does (a libinput before 1.27 falls back to its timeout drag lock); `custom` acceleration takes `custom-accel-config` with Mutter's fallback curve; the typing timeout needs libinput 1.31 (resolved at run time; an older libinput keeps its own timeout). Proofs V-MOUSE-HANDEDNESS, V-POINTER-LIVE, V-POINTER-HOTPLUG, G-SETTINGS-POINTER; the VM has no touchpad, so touchpad application is unit-tested and physical qualification remains (#343) |
| org.gnome.desktop.peripherals.mouse natural-scroll, speed, left-handed, accel-profile, custom-accel-config, middle-click-emulation, scroll-wheel-emulation-button, scroll-wheel-emulation-button-lock | Honored | libinput on hardware sessions, live and on hotplug. `accel-profile`, `custom-accel-config`, middle-click and scroll-wheel emulation apply to mice only (not trackballs or pointing sticks, as Mutter 51); a custom curve libinput rejects keeps the device default. Proofs V-MOUSE-HANDEDNESS, V-POINTER-LIVE (including custom curves), V-POINTER-HOTPLUG, G-SETTINGS-POINTER (#343) |
| org.gnome.desktop.peripherals.trackball accel-profile, custom-accel-config, middle-click-emulation, scroll-wheel-emulation-button, scroll-wheel-emulation-button-lock; org.gnome.desktop.peripherals.pointingstick speed, accel-profile, custom-accel-config, scroll-method | Honored | libinput on hardware sessions, live and on hotplug, for devices udev tags `ID_INPUT_TRACKBALL` / `ID_INPUT_POINTINGSTICK` (device or parent), as Mutter 51; trackballs keep the mouse speed, pointing sticks take their own; each class takes its own custom curve. Proof G-SETTINGS-POINTER; the VM has neither device, so application is unit-tested and physical qualification remains (#343) |
| org.gnome.settings-daemon.peripherals.touchscreen orientation-lock | Honored | The GTK shell reads the key live and publishes it as `InputSettings.orientation_lock`; the compositor's `OrientationPolicy` then inhibits sensor tracking and releases the accelerometer claim, keeping the current rotation, as mutter 51 `meta-orientation-manager.c` (`CONF_SCHEMA`) does. The shell's Auto Rotate quick toggle writes it. Proofs D-ORIENT, G-AUTOROTATE (#345) |
| org.gnome.desktop.peripherals.touchscreen output | Honored | Per-device touchscreen mapping with Mutter 51's input mapper (EDID triple, automatic EDID-name and size matching, built-in panel fallback), live and on hotplug. Proof D-TOUCH on vkms's single output; multi-monitor choice is unit-tested (#345) |
| org.gnome.desktop.input-sources sources, xkb-options | Honored | xkb sources become one keymap in order; Super+Space switches; IBus sources use the supervised bridge (#60). Proof G-SETTINGS-INPUT |
| org.gnome.desktop.input-sources mru-sources, per-window | Honored | GNOME 51's InputSourceManager in the GTK shell: MRU order seeded from and saved to `mru-sources`, the Super+Space switcher popup over it, per-window sources (the overview counts as a window). XKB sources only (#346). Proofs G-INPUT-SOURCE-MRU, G-INPUT-PER-WINDOW |
| org.gnome.desktop.peripherals.keyboard remember-numlock-state, numlock-state | Honored | The compositor restores Num Lock at startup and saves each change, as mutter 51 does; keymap reloads keep it (#346). Proof G-NUMLOCK |
| org.gnome.desktop.a11y.* | Partial / missing | Some keys reach GTK and the keyboard and pointer aids are honored (above); zoom, screen keyboard and several modern preferences lack consumers. Spoken screen-reader acceptance remains unqualified; see the control-center audit |

`J-SETTINGS-LIVE` changes `clock-format` with `gsettings set` during the
nested journey and asserts the shell’s consumed settings snapshot before
restoring it. GTK font/scale, dark style, input, idle and rebound keybinding
changes have separate live graphical gates, as do wallpaper
identity/refresh (`G-SET-WALLPAPER`), clock format/date rendering
(`G-SET-CLOCK`) and document/monospace app reads (`G-SET-FONTS`); each
reverts its keys and carries a negative control.
