---
sidebar_position: 22
title: "dock and blur"
---

Tuna Desktop replaces GNOME Shell, so GNOME Shell's JavaScript extensions do
not run in it. The two most installed ones, [Dash to
Dock](https://github.com/micheleg/dash-to-dock) and [Blur my
Shell](https://github.com/aunetx/blur-my-shell), are built in instead, and
read their settings from the same keys where that is practical, so an
existing user's settings and the recipes in their documentation carry over.

Both are off by default: GNOME Shell 51 has no dock and blurs nothing but
the lock screen, and Tuna's defaults stay GNOME 51's.

## Dock

The overview's dash stays on screen outside the overview as a dock
(`crates/shell-gtk/src/dock.rs`, laid out by `crates/shell-gtk/src/overview.rs`).
It is the same dash: the same favourites (`org.gnome.shell favorite-apps`),
running apps, drag-to-pin, app menus, hover labels and Show Apps, and the
windows' minimize animations go to its icons.

### Turning it on

Turn on Dock under Built-in Features in the Extensions app
(`tuna-extensions`). Its settings button opens a page with the main
keys below ([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md#settings-and-the-extensions-window)).
From a terminal, either of:

```sh
gsettings set org.tuna.shell.dock enabled true
# or, as GNOME Shell's Extensions app leaves it:
gsettings set org.gnome.shell enabled-extensions "['dash-to-dock@micxgx.gmail.com']"
```

`ubuntu-dock@ubuntu.com` in `enabled-extensions` counts too. The extension
listed in `disabled-extensions`, or `disable-user-extensions` set, does not
turn it on; `enabled` always does. Only a list the user set counts: an image whose GNOME
session enables Dash to Dock by default (TunaOS Marlin, Ubuntu) leaves the
Tuna session without a dock until the user turns it on.

### Settings

Tuna's schema `org.tuna.shell.dock` lives at Dash to Dock's own dconf path,
`/org/gnome/shell/extensions/dash-to-dock/`, and every key but `enabled`
has the extension's name, type, enum nicks and default
(`dock::tests::shared_keys_keep_dash_to_docks_types_and_defaults` checks
them against the extension's schema). Values a GNOME session with Dash to
Dock already wrote apply as they are, and the extension's recipes work with
the schema name swapped, or unchanged with `dconf`:

```sh
gsettings set org.tuna.shell.dock dock-position LEFT
dconf write /org/gnome/shell/extensions/dash-to-dock/dock-fixed true
# with the extension's own schema installed, its name works too:
gsettings set org.gnome.shell.extensions.dash-to-dock dash-max-icon-size 32
```

Every key applies live. The Extensions app's Dock page writes these
same keys: position, icon size (16 to 128), panel mode, all displays,
always show, intellihide and its mode, autohide, fullscreen, the
contents switches, the click and scroll actions and the running
indicator. Its switch writes `enabled` only. A Dash to Dock entry in the
user's GNOME `enabled-extensions` keeps the dock on even when that
switch is off.

| Key (Dash to Dock's) | Tuna |
|---|---|
| `enabled` (Tuna's own) | Off by default; turns the dock on |
| `dock-position` | `BOTTOM` (default), `LEFT`, `RIGHT` or `TOP`; a side dock runs down the edge below the top bar, its labels and menus open inward |
| `dock-fixed` | Always shown, with an exclusive zone: maximized, tiled and newly placed windows keep clear of it as they do of Mutter's struts. Autohide and intellihide are off while it is set |
| `intellihide`, `intellihide-mode` | The dock hides while the windows the mode names overlap it: `ALL_WINDOWS`, `FOCUS_APPLICATION_WINDOWS` (default: the focused window's app), `MAXIMIZED_WINDOWS`. `ALWAYS_ON_TOP` acts as `MAXIMIZED_WINDOWS` |
| `autohide` | A hidden dock shows when the pointer rests on its screen edge for `show-delay`, and hides `hide-delay` after the pointer leaves it. With intellihide off, the dock is hidden whenever it is not revealed |
| `autohide-in-fullscreen` | Off (default): no dock over a fullscreen window. On: the edge reveals it there |
| `show-delay`, `hide-delay` | Honoured, in seconds |
| `animation-time` | The dock fades in and out over it, ease-out-quad (Dash to Dock slides as it fades; Tuna fades only). Animations off make it instant; reduced motion keeps the fade; the slow-down factor stretches it |
| `require-pressure-to-show`, `pressure-threshold` | Honoured. On (default), a hidden dock's edge strip is a pointer barrier in the compositor (`dock_pressure.rs`, GNOME's `PressureBarrier`): relative pointer motion pushing past it adds up, and `pressure-threshold` logical pixels within a second reveal the dock (`SetDockPressure`/`DockPressure`, control protocol 0.73). A nested session has no relative motion: reaching the strip is the push. Off, resting on the strip for `show-delay` reveals it |
| `multi-monitor` | Honoured: a dock on every monitor, each dodging its own windows; one appears or goes as a monitor is plugged or unplugged. The docks on other monitors show the same apps, places and Show Apps with the same click and scroll actions, but take no drag-to-pin |
| `preferred-monitor-by-connector` | Honoured: the dock's monitor by connector (`DP-1`...), `primary` by default; one that is not plugged in falls back to the primary. `preferred-monitor` (an index) is not read |
| `extend-height` | Panel mode: the dock spans its whole edge (below the top bar on a side), square, icons from the start |
| `height-fraction` | The longest a dock that is not extended may be, as a fraction of its edge |
| `dash-max-icon-size` | Icon size, 16 to 128 px (default 48) |
| `icon-size-fixed` | Off (default): icons shrink to Dash to Dock's sizes (16, 22, 24, 32, 48, 64, 96, 128) until the dock fits `height-fraction`; on: the dock scrolls |
| `show-favorites`, `show-running` | Honoured |
| `show-show-apps-button` | Honoured. Outside the overview, Show Apps opens the overview on the app grid |
| `show-apps-at-top` | Honoured: Show Apps leads the dock |
| `click-action`, `shift-click-action`, `middle-click-action`, `shift-middle-click-action` | Dash to Dock's actions on a running app (defaults `cycle-windows`, `minimize`, `launch`, `launch`): `skip` (GNOME's raise), `minimize`, `launch` (a new instance), `cycle-windows` (in creation order, wrapping), `minimize-or-overview`, `focus-or-appspread`, `focus-minimize-or-appspread` and `quit`. Tuna has no window-preview menu: `previews`, `minimize-or-previews`, `focus-or-previews` and `focus-minimize-or-previews` cycle where Dash to Dock would show previews, and the app spread is the overview. A stopped app always launches. Right click keeps GNOME's app menu |
| `scroll-action` | `do-nothing` (default), `cycle-windows` (the app under the pointer), `switch-workspace` (anywhere on the dock) |
| `running-indicator-style` | `DEFAULT` and `DOT`: GNOME's one dot; `DOTS`, `SQUARES`, `DASHES`: one mark per window up to four; `SEGMENTED`: a bar split per window; `SOLID`: one bar. `CILIORA`, `METRO` and `BINARY` draw as `DOTS`. Marks sit on the dock's screen-edge side |
| `show-trash` | Trash after the apps (full or empty icon, live); it opens `trash:///` in the file manager |
| `show-mounts`, `show-mounts-network` | Mounted volumes the user can unmount or eject, live; network ones only with `show-mounts-network`. They open in the file manager |
| `show-mounts-only-mounted` | Read; volumes that are not mounted are never shown yet |
| `disable-overview-on-startup` | Honoured by the compositor at login: with the dock on (either way above), the session starts on the desktop instead of GNOME's startup overview (`crates/compositor/src/dock_startup.rs`) |

### Badges and progress

Apps' unread counts and progress show on their icons in the dock, the
docks on other monitors and the overview's dash, as Dash to Dock draws
them (`crates/shell-gtk/src/launcher_entry.rs`, after the extension's
`launcherAPI.js` and `appIconIndicators.js`). Apps send them over the
Unity LauncherEntry API, which Thunderbird, Telegram, Electron apps
(`app.setBadgeCount`, `setProgressBar`), Chromium's downloads and
libunity apps use:

- The shell listens for `com.canonical.Unity.LauncherEntry.Update(s
  app_uri, a{sv} properties)` from any sender. `app_uri` is
  `application://<desktop-id>`, with or without `.desktop`. It reads `count`, `count-visible`, `progress`,
  `progress-visible` and `urgent`. Each sender keeps its own entry per
  app, and the icon shows the entry of the sender that sent last.
- The first update from an object makes the shell call that object's
  `Query()` for its full state. Query fills in only the properties that
  updates have not already set, so a shell that started after the app
  still learns them. Many emitters export no object; for those, the call
  fails silently.
- An app that leaves the bus (`NameOwnerChanged`) takes its entries with
  it.
- The shell owns `com.canonical.Unity`, as Dash to Dock does, for apps
  that look for a Unity launcher before they send updates.

A visible count above 0 is a red pill at the icon's top-right, in Dash to
Dock's format (`9999`, `12.3k`, `123k`, `1.2M`). Its font scales with the
icon size, and the item's accessible name becomes "App, N unread
notifications". A visible progress is Dash to Dock's track and bar along
the icon's bottom, filling from the right in right-to-left locales.
`urgent` puts a ring around the icon, where Dash to Dock wiggles it
instead. Not read: `quicklist` (dbusmenu) and `updating`. Dash to Dock's
`show-icons-notifications-counter`, which adds the shell's notification
count, is not read either.

Keys not listed are not read yet; the follow-up work is tracked in
[parity-ledger.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity-ledger.md) row P-EX-01.

The overview's dash takes the dock's size, position and icons while the
dock is on, as Dash to Dock's does.

### How it works

- The compositor reports, for each output with a dash surface, which
  windows overlap it (`Message::DockOverlap`, control protocol 0.70): any
  normal window or dialog on the active workspace, one of the focused
  window's app, a maximized or fullscreen one, and whether a fullscreen
  window covers the output (`WindowManager::dock_overlap`).
- `dock::wants_shown` turns that, the settings, the pointer and an open app
  menu into shown or hidden. A hidden dock is unmapped; the compositor
  keeps measuring overlap where it last was (`Runtime::dock_rects`), and a
  1 px layer surface along its screen edge (`tuna-shell-dock-edge`), as
  long as the dock, takes the pointer to reveal it. Changing a key shows
  the dock once, so the compositor learns where it now is.
- A fixed dock asks for an exclusive zone; the compositor's work area
  (`work_area_within`) subtracts every layer surface's zone on the primary
  output, and maximized and tiled windows refit when it changes.

Super+1 to Super+9 stay GNOME's `switch-to-application-N` (the
favourites in order), which Dash to Dock's `hot-keys` mirror. Every dock
item is a button named after its app (or Trash, or the volume), so Orca
reads it; the minimized state of windows a dock action minimized is
tracked by the dock, since the shell's window model keeps the last
focused window marked active until another takes the focus.

### Proof

Across real outputs, `scripts/tuna-dock-monitors-proof` (CI: the hotplug
lane on vkms, step "Dash to Dock on several outputs and its pressure
barrier"): D-DOCK-PRIMARY, D-DOCK-PREFERRED, D-DOCK-MULTI (plugging and
unplugging), D-DOCK-PRESSURE (a uinput relative mouse pushing at the
edge). On a laptop with an external monitor,
`scripts/tuna-dock-hardware-check` runs the same steps on the installed
session over ssh with portal screenshots, putting every key it changes
back.

`scripts/tuna-gtk-shell-proof --dock-only` (CI: the gtk-shell lane, step
"Dash to Dock dock"; frames in `gtk-shell-artifacts/dock/dock-*.png`):
G-DOCK-OFF, G-DOCK-VISIBLE, G-DOCK-INTELLIHIDE, G-DOCK-STRUT,
G-DOCK-POSITION, G-DOCK-ICON-SIZE, G-DOCK-CLICK, G-DOCK-SCROLL,
G-DOCK-INDICATOR, G-DOCK-BADGE, G-DOCK-PLACES, G-DOCK-ANIMATION
(`scripts/lib/tuna-dock-proof.sh`). G-DOCK-BADGE runs
`scripts/lib/tuna-launcher-entry.py` as the app that sends the update.

## Blur

The shell blur (`crates/shell-gtk/src/blur.rs`) makes the top bar, the
dash (and with it the dock), quick settings, the shell's menus, the date
menu, notification banners, OSDs, the Alt+Tab switcher, the shell's
dialogs and app folders translucent over a CSS `backdrop-filter`, and
has the compositor draw the overview's backdrop as the wallpaper blurred
(`SetOverviewBlur`, control protocol 0.81). GTK 4.24 sends that as an ext-background-effect-v1 blur
region, and the compositor blurs behind it as Mutter 51 does
(`crates/compositor/src/background_blur.rs`). Apps that ask for a blur
region themselves get it the same way.

### Turning it on

Turn on Blur under Built-in Features in the Extensions app. Its page
covers the parts blurred, `sigma`, `brightness` and the app lists
below. From a terminal, either of:

```sh
gsettings set org.tuna.shell.blur enabled true
# or, as GNOME Shell's Extensions app leaves it:
gsettings set org.gnome.shell enabled-extensions "['blur-my-shell@aunetx']"
```

High contrast, a GTK older than 4.24 or a compositor without blur keep
the shell opaque.

### Settings

Blur my Shell keeps its settings in pipelines and per-component child
schemas whose defaults differ from Tuna's (its bar stays blurred next to
windows, Tuna's turns opaque), so Tuna keeps its own schema,
`org.tuna.shell.blur`, and maps the extension's keys onto it:

| Blur my Shell | Tuna |
|---|---|
| extension enabled (`blur-my-shell@aunetx`) | `org.tuna.shell.blur enabled` (either turns it on) |
| `panel blur` | `panel` |
| `panel override-background-dynamically` | `panel-opaque-near-windows` (on by default in Tuna) |
| `panel unblur-in-overview` | Always: the bar is see-through in the overview, as GNOME draws it |
| `dash-to-dock blur` | `dash`: the overview's dash and the dock outside the overview |
| `popup blur-quick-settings` | `quick-settings` (and `popup blur`) |
| `popup blur`, `blur-menus`, `blur-calendar`, `blur-notifications`, `blur-osds`, `blur-switchers`, `blur-dialogs` | `popups`: each pop-up is blurred while `popups`, the extension's `popup blur` and its own `blur-*` switch are all on. Not yet: the IBus candidate popup, the on-screen keyboard, the screenshot UI, the window switcher's full-screen vignette |
| `panel blur`, `dash-to-dock blur`, `appfolder blur`, `overview blur` | Read at the extension's paths with Tuna's keys: a part is blurred when both are on (`crates/shell-gtk/src/blur_my_shell.rs`) |
| `dash-to-dock style-dash-to-dock` | 0 (transparent): the dock keeps only the tint its running dots need for 3:1. Other styles keep the dash's tint |
| `sigma`, `brightness` | Honoured, as `org.tuna.shell.blur-my-shell` at the extension's root path with its key names and types, for the shell's own surfaces (bar, dash and dock, quick settings and menus) and the windows of `applications`: the blur radius is twice `sigma` (at most 200), and the blurred backdrop is multiplied by `brightness`. Tuna's defaults differ: `sigma` 12 and `brightness` 1 are Mutter's own blur (Blur my Shell's are 30 and 0.6), as the shell's tints already darken it. Apps that ask for a region themselves keep Mutter's look |
| `pipelines`, per-part `pipeline`, `pipeline-auto-mode`, `pipeline-light`, `pipeline-dark` | Read: with any pipelines set (Blur my Shell 2), the blur's radius and brightness come from the first blur effect (`dual_kawase_blur` or a gaussian) of the top bar's pipeline, the light or dark one by `color-scheme` as GNOME picks the shell style; the overview uses its own. A pipeline that is gone is `pipeline_default`. The root `sigma` and `brightness` are then not read, as the extension ignores them. Not yet: one pipeline per part (the bar's applies to every shell surface), and the effects other than blur (`color` and its blend modes, `noise`, `luminosity`, `refraction`, `wave`) |
| `overview blur`, `appfolder blur`, `lockscreen blur` | The lock screen is blurred as in GNOME 51 (its own sigma, not the pipeline's). The overview's backdrop is the wallpaper blurred with the overview pipeline's radius and brightness, fading in with the overview (`overview`, a cached CPU blur like the lock's); the app folder dialog is translucent and blurred (`app-folder`) |
| Panel and dash tints | GNOME's colours at brightness 1. A lower `brightness` darkens the worst backdrop (white), so each tint thins to the alpha that keeps the same contrast: Blur my Shell's 0.6 leaves the bar about half as opaque, the dash about a fifth |
| `applications blur`, `whitelist`, `enable-all`, `blacklist` | Honoured, as `org.tuna.shell.blur-my-shell.applications` at Blur my Shell's dconf path with its key names and types: while the shell blur is on, the compositor blurs behind the whole window (its frame, not its client-side shadow) of each app in `whitelist`, or of every app with `enable-all`, never of one in `blacklist`. Names match an app id or its last part, case-insensitively (`Ghostty` names `com.mitchellh.ghostty`). `blur` is off by default, as in Blur my Shell, so `enable-all` alone blurs nothing; Tuna's `whitelist` default holds Blueshell (`org.tunaos.blueshell`) and Ghostty. Apps that ask for a region themselves keep theirs. Blur my Shell's `opacity` and `dynamic-opacity` are not read: Tuna does not make windows translucent, only blurs behind ones that already are |
| `static-blur`, `power-saver` | Not yet: the blur is drawn live each frame, as Mutter's is |

The shell sends the windows to blur behind with `SetBlurWindows`
(control protocol 0.71); the compositor gives each matching toplevel a
blur region covering its window frame (`WindowManager::blurred_windows`,
`BackgroundEffects::set_blurred_windows`), drawn like any client's.
High contrast turns it off with the rest of the blur.

`scripts/tuna-gtk-shell-proof --blur-apps-only` (CI: gtk-shell, "Blur
behind application windows"; frames `blur-apps-*.png`): G-BLUR-APPS-OFF,
G-BLUR-APPS, G-BLUR-APPS-LIST, G-BLUR-STYLE (brightness 0.5 darkens the
backdrop; sigma 30 blurs with radius 60), G-BLUR-PIPELINE (Blur my
Shell 2's pipelines win over the root sigma: radius 30 at brightness 0.6,
the bar's own pipeline without auto mode) and G-BLUR-OVERVIEW (the
overview backdrop's blur follows the overview pipeline, and Blur my
Shell's switch or Tuna's `overview` key turns it off; frame
`blur-apps-overview.png`). The shell sends the look with `SetBlurStyle`
(control protocol 0.72) and the overview's with `SetOverviewBlur` (0.81).
The pop-ups' rules, their tints at any brightness and the extension's
switches are unit-tested (`blur::tests`, `blur_my_shell::tests`); their
blur regions need GTK 4.24, which the gtk-shell lane does not have.

Follow-up work is tracked in [parity-ledger.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity-ledger.md) row
P-EX-02.

### Effects

The compositor's blur composite (`crates/compositor/src/background_blur.rs`)
runs saturation, grain and then an optional colour tint after the blur. The
tint is an RGBA colour and a `blend_mode` index in Blur my Shell's dropdown
order: 0 Normal, 1 Multiply, 2 Screen, 3 Overlay, 4 Darken, 5 Lighten,
6 Plus darker, 7 Plus lighter, 8 Color dodge, 9 Color burn, 10 Hard light,
11 Soft light, 12 Difference, 13 Exclusion. An unsupported index draws as
Normal and is logged once; alpha 0 draws nothing. The defaults leave the
render as it was (saturation 1.25, grain 0.015, no tint).

The shell sends the top bar's pipeline's `color` (colour and `blend_mode`),
`noise` and `luminosity` (`saturation_multiplicator`) effects with
`SetBlurEffects` (control protocol 0.83), beside `SetBlurStyle`: the colour
as RGBA thousandths, the blend mode below 32, noise 0 to 1000 and
saturation 0 to 4000 thousandths; the compositor denies anything out of
range. The message is sent on every connection; one with no effects (alpha
0, noise 0, saturation 1000) leaves the composite at Mutter's look. In the
compositor the saturation scales Mutter's 1.25, and a noise of 0 keeps
Mutter's grain. They apply to every surface `SetBlurStyle` styles: the
shell's own surfaces and the windows blurred behind. The stock
`pipeline_default_light` (white at 0.5, Overlay), `pipeline_classic_dark_background`
(grey 0.4 at alpha 0.35, mode 17, drawn as Normal) and `pipeline_liquid_glass`
(saturation 1.1, noise 0.1) are parsed in `blur_my_shell::tests`.

Not yet: per-part styles, `refraction` and `wave`, and a G-BLUR-APPS gate
that shows a tint behind the Blueshell probe window (#1945).
