---
sidebar_position: 24
title: "Dock and blur (Dash to Dock and Blur my Shell, built in)"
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
| `click-action`, `shift-click-action`, `middle-click-action`, `shift-middle-click-action` | Dash to Dock's actions on a running app (defaults `cycle-windows`, `minimize`, `launch`, `launch`): `skip` (GNOME's raise), `minimize`, `launch` (a new instance), `cycle-windows` (in creation order, wrapping), `minimize-or-overview`, `focus-or-appspread`, `focus-minimize-or-appspread` and `quit`. `previews`, `minimize-or-previews`, `focus-or-previews` and `focus-minimize-or-previews` open the [window previews](#window-previews) by Dash to Dock's rules. The app spread is the overview. A stopped app always launches. Right click keeps GNOME's app menu |
| `show-windows-preview` | Not read: right click keeps GNOME's app menu with its Open Windows list, without Dash to Dock's "All Windows" preview submenu |
| `scroll-action` | `do-nothing` (default), `cycle-windows` (the app under the pointer), `switch-workspace` (anywhere on the dock) |
| `running-indicator-style` | `DEFAULT` and `DOT`: GNOME's one dot; `DOTS`, `SQUARES`, `DASHES`: one mark per window up to four; `SEGMENTED`: a bar split per window; `SOLID`: one bar. `CILIORA`, `METRO` and `BINARY` draw as `DOTS`. Marks sit on the dock's screen-edge side |
| `show-trash` | Trash after the apps (full or empty icon, live); it opens `trash:///` in the file manager |
| `show-mounts`, `show-mounts-network` | Mounted volumes the user can unmount or eject, live; network ones only with `show-mounts-network`. They open in the file manager |
| `show-mounts-only-mounted` | Runa: off, volumes that can be mounted show too, network ones only with `show-mounts-network`; a click mounts one, asking for its passphrase where it has one, and opens it (`runa/notices`). The GTK shell reads it and never shows them |
| `disable-overview-on-startup` | Honoured by the compositor at login: with the dock on (either way above), the session starts on the desktop instead of GNOME's startup overview (`crates/compositor/src/dock_startup.rs`) |

### With the keyboard

Runa: Ctrl+Alt+Tab (GNOME's `switch-panels`) lists the dock after the
windows and the top bar, as Dash to Dock does, so Ctrl+Alt+Shift+Tab goes
straight to it. A hidden dock comes and stays while it has the keyboard.
Tab and the arrows along it go from one icon to the next, Tab around the
end; Enter or Space presses one. Escape, a click on a window or another
window coming to the front gives the keyboard back. With several docks it
is the primary monitor's, or the first. Super+D stays GNOME's: it shows
the desktop. The GTK shell lists no dock. `runa/accessible` tries it.

### Window previews

The `*previews` click actions open Dash to Dock's window-preview menu
(`runa/src/dock_previews.rs`, and `crates/shell-gtk/src/dock_previews.rs` in
the GTK shell) beside the app's icon, toward the
inside of the screen, on any monitor's dock:

- `previews`: a plain click on an app with one window, or with one that
  demands attention, activates that window. Otherwise, or with Shift, Ctrl
  or the middle button, it toggles the menu. In the overview it activates
  the app.
- `minimize-or-previews`: a plain click minimizes an app's only window, or
  raises it if it is not focused. Otherwise it toggles the menu.
- `focus-or-previews`, `focus-minimize-or-previews`: an app without the
  focus gets it. A focused app with several windows, or a click with a
  modifier or the middle button, toggles the menu. A plain click on a
  focused app's only window keeps it, or minimizes it.

The menu has a live image of each window (at most 250 x 150) over its
title. A click on it activates the window. The close button shows on hover
or keyboard focus, beside the title rather than on the image's corner: the
compositor draws the images over the shell's surfaces. Windows join and
leave the open menu. Escape, a click outside, another click on the icon,
the lock screen, Alt+Tab and the overview opening or hiding close it. The
images share the Alt+Tab switcher's `SetSwitcherThumbnails` list, which is
why the menu closes for it. Images scrolled partly out of a long menu are
not drawn.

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
ledger row [P-EX-01](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-EX-01.md).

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
dialogs, IBus candidates, the on-screen keyboard, the resize popup and app
folders translucent over a CSS `backdrop-filter`, and has the compositor draw the
overview's backdrop as the wallpaper blurred (`SetOverviewBlur`, control
protocol 0.81). GTK 4.24 sends that as an ext-background-effect-v1 blur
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
| `popup blur`, `blur-menus`, `blur-calendar`, `blur-notifications`, `blur-osds`, `blur-switchers`, `blur-dialogs`, `blur-behind-dialogs`, `blur-candidates`, `blur-keyboard`, `blur-screenshot`, `blur-resize-popups` | `popups`: each pop-up is blurred while `popups`, the extension's `popup blur` and its own `blur-*` switch are all on. Includes the IBus candidate popup, on-screen keyboard, the screenshot UI's panel and the resize popup (a window's columns and rows while it is resized; as in GNOME only an X11 window with resize increments, such as xterm's, has one). `blur-behind-dialogs` blurs the whole dimmed screen behind the shell's modal dialogs, `blur-dialogs` their cards, each with the other off too; Tuna has no separate `pipeline_backdrop`, so the backdrop is blurred with the pop-ups' own look (the popup pipeline, or the root `sigma` and `brightness`). `blur-switchers` covers every switcher list, the window switcher's included (Blur my Shell has no separate switcher vignette to draw) |
| `popup screenshot-corner-radius` | The corner radius of the screenshot UI's panel while it is blurred, 32 by default and drawn between 0 and 84 (half its height); unblurred, the panel keeps GNOME's 32. Except in screencast mode the screenshot UI paints the frozen screen in its own window, so GTK blurs that picture there, not the compositor: the panel's look does not follow the popup pipeline (nor the root `sigma` and `brightness`), and its tint stays at 80% whatever the brightness, to keep white text at 4.5:1 |
| `panel blur`, `dash-to-dock blur`, `appfolder blur`, `overview blur` | Read at the extension's paths with Tuna's keys: a part is blurred when both are on (`crates/shell-common/src/blur_my_shell.rs`) |
| `dash-to-dock style-dash-to-dock` | 0 (transparent): the dock keeps only the tint its running dots need for 3:1. Other styles keep the dash's tint |
| `sigma`, `brightness` | Honoured, as `org.tuna.shell.blur-my-shell` at the extension's root path with its key names and types, for the shell's own surfaces (bar, dash and dock, quick settings and menus) and the windows of `applications`: the blur radius is twice `sigma` (at most 200), and the blurred backdrop is multiplied by `brightness`. Tuna's defaults differ: `sigma` 12 and `brightness` 1 are Mutter's own blur (Blur my Shell's are 30 and 0.6), as the shell's tints already darken it. Apps that ask for a region themselves keep Mutter's look |
| `pipelines`, per-part `pipeline`, `pipeline-auto-mode`, `pipeline-light`, `pipeline-dark` | Read: with any pipelines set (Blur my Shell 2), each part's blur radius and brightness come from the first blur effect (`dual_kawase_blur` or a gaussian) of its own pipeline, the light or dark one by `color-scheme` as GNOME picks the shell style; the overview and the lock screen use their own too. A pipeline that is gone is `pipeline_default`. The root `sigma` and `brightness` are then not read, as the extension ignores them. The panel, dash-to-dock, popup, appfolder and applications parts each draw with their own configured pipeline (`SetBlurPartStyle`, control 0.86): the compositor classes shell layer surfaces by namespace (`BlurPart::of_namespace`: the bar, the dash and dock, the app folder dialog, and every other surface and the bar's pop-ups as popups) and blurs the `applications` windows as their own part; the top bar's pipeline is also sent with `SetBlurStyle`, the fallback look of a part never sent. `refraction` is drawn as [Effects](#effects) says. Not drawn, by decision: `wave` ([Effects](#effects) says why) |
| `overview blur`, `appfolder blur`, `lockscreen blur` | The lock screen is blurred as in GNOME 51 (sigma 20, brightness 0.65) unless `pipelines` are set: then, while the shell blur and `lockscreen blur` are on and high contrast is off, its background takes the lockscreen pipeline's radius and brightness (`SetLockBlur`, control 0.90), live, while locked too. Two deliberate differences: the brightness is capped at GNOME's 0.65, so the clock and the prompt never sit on a brighter backdrop than in GNOME, and without pipelines the root `sigma` and `brightness` are not used for it (Tuna's 12 and 1 would brighten it). Its pipeline's `color` (with `blend_mode`), `noise` and `luminosity` effects are drawn too, on the CPU copy (the `lock_effects` control feature), in the live blur's order but without Mutter's saturation and grain; no channel of the result is brighter than 0.65 of full scale, so a white or Screen colour cannot wash out the clock or prompt. A lock screen with no picture stays the dimmed primary colour, untinted. Refraction is its `blur_radius` alone, and wave is not drawn. The overview's backdrop is the wallpaper blurred with the overview pipeline's radius and brightness, fading in with the overview (`overview`, a cached CPU blur like the lock's); the app folder dialog is translucent and blurred (`app-folder`) |
| Panel, dash, pop-up and app folder tints | GNOME's colours at brightness 1. A lower `brightness` darkens the worst backdrop (white), so each tint thins to the alpha that keeps the same contrast, by the brightness its own part is drawn at: the bar by the panel pipeline's, the dash and dock by dash-to-dock's, quick settings and every other pop-up but the screenshot UI's panel by popup's, the app folder dialog by appfolder's (all by the root `brightness` without pipelines). A `color` effect that lightens the backdrop is not counted. Blur my Shell's 0.6 leaves the bar about half as opaque, the dash about a fifth |
| `applications blur`, `whitelist`, `enable-all`, `blacklist` | Honoured, as `org.tuna.shell.blur-my-shell.applications` at Blur my Shell's dconf path with its key names and types: while the shell blur is on, the compositor blurs behind the whole window (its frame, not its client-side shadow) of each app in `whitelist`, or of every app with `enable-all`, never of one in `blacklist`. Names match an app id or its last part, case-insensitively (`Ghostty` names `com.mitchellh.ghostty`). `blur` is off by default, as in Blur my Shell, so `enable-all` alone blurs nothing; Tuna's `whitelist` default holds Blueshell (`org.tunaos.blueshell`) and Ghostty. Apps that ask for a region themselves keep theirs. Blur my Shell's `opacity` and `dynamic-opacity` are not read: Tuna does not make windows translucent, only blurs behind ones that already are |
| `applications blur-on-overview` | Honoured, off by default as in Blur my Shell: true keeps the blur behind those windows in their overview previews, scaled and clipped with each, live (the `overview_window_blur` control feature). Not covered: Alt+Tab thumbnails, which show a client's own region only, and the extension's fade-in after a preview is dropped |
| `overview override-overview-component-style`, `style-components` | Honoured while the shell blur is on, the overview is blurred and open, and high contrast is off: the search entry, the dash (its highlights, running dots, separator and drag placeholder) and the app grid's folders turn light (0), dark (1), transparent (2) or follow `color-scheme` (3, the default, and any other value: light with `prefer-light`, else dark), live. A dash that is transparent (`style-dash-to-dock` 0) or not blurred (`dash` or `dash-to-dock blur` false) keeps its own look. The light style also darkens the focus and urgent rings so they show. The looks are Tuna's own, with text at 4.5:1 or better over the worst backdrop. A deliberate difference: transparent is the thinnest dark tint that still passes, never a clear fill, which would not keep white text readable over white |
| `power-saver` | Honoured, as `org.tuna.shell.blur-my-shell power-saver`, on by default as in Blur my Shell: while the power profile is Power Saver (power-profiles-daemon's `ActiveProfile`) nothing is blurred: the shell's own surfaces, the windows of `applications` and the overview, and the lock screen keeps GNOME's own look. The blur comes back live with another profile, or with the key false |
| `panel static-blur`, `dash-to-dock static-blur` | Honoured, on by default as in Blur my Shell: the bar, or the dock, shows the wallpaper blurred once and cached, so windows under or beside it do not show through and nothing is blurred again each frame. False blurs the live scene, as Mutter does; each key applies live. See [Static blur](#static-blur) for when the blur is live anyway. Every other part (pop-ups, app folders, `applications`) is always live |

A hardware session that renders in software (no graphics card: llvmpipe,
softpipe) blurs nothing either, as if Blur my Shell were off: every blur there
is computed on the CPU, and was most of what opening the overview cost. The
overview has GNOME's flat backdrop and the bar is opaque. The compositor logs
`software rendering: blur is off` and tells its shell; `TUNA_FORCE_BLUR=1` in
the compositor's environment keeps the blur. Nested sessions, and sessions on
a GPU, blur as the settings say.

The shell sends the windows to blur behind with `SetBlurWindows`
(control protocol 0.71); the compositor gives each matching toplevel a
blur region covering its window frame (`WindowManager::blurred_windows`,
`BackgroundEffects::set_blurred_windows`), drawn like any client's.
High contrast turns it off with the rest of the blur.

`scripts/tuna-gtk-shell-proof --blur-apps-only` (CI: gtk-shell, "Blur
behind application windows"; frames `blur-apps-*.png`): G-BLUR-APPS-OFF,
G-BLUR-APPS, G-BLUR-APPS-LIST, G-BLUR-APPS-OVERVIEW (over a striped
wallpaper, the window's overview preview is sharp by default, blurred with
`blur-on-overview` set live, sharp again off the whitelist),
G-BLUR-APPS-OFFLOAD (a transparent toplevel
over a striped subsurface placed below it, as GTK lays out a maximized
window with offloaded content: blurred behind, stripes sharp), G-BLUR-STYLE (brightness 0.5 darkens the
backdrop; sigma 30 blurs with radius 60), G-BLUR-PIPELINE (Blur my
Shell 2's pipelines win over the root sigma: radius 30 at brightness 0.6,
the bar's own pipeline without auto mode), G-BLUR-APPS-PIPELINE (the
`applications` part's own pipeline tints the backdrop behind the window
red, live, with the bar still on `pipeline_default`; a pipeline that does
not exist is `pipeline_default`), G-BLUR-APPS-REFRACTION (an
`applications` pipeline of `refraction` alone: raising its `strength` from
0 to 1 live bends the stripes along the window's left edge and leaves its
centre as it was, sharp; `backdrop_zoom` 2, set live, then magnifies the
centre, and `fresnel_angle` -90 with `fresnel_width` 6 lights the left edge
alone) and G-BLUR-OVERVIEW (the
overview backdrop's blur follows the overview pipeline, and Blur my
Shell's switch or Tuna's `overview` key turns it off; frame
`blur-apps-overview.png`). The shell sends each part's look with
`SetRefractedBlurPartStyle` (control protocol 0.91), the fallback look with
`SetBlurStyle` (0.72), the overview's with `SetOverviewBlur` (0.81) and
the lock screen's with `SetLockBlur` (0.90).
The pop-ups' rules, their tints at any brightness and the extension's
switches are unit-tested, including
`blur::tests::candidate_and_keyboard_rules_follow_switches_and_keep_wcag_contrast`,
`blur::tests::the_dialog_backdrop_follows_its_own_switch_and_adds_no_colour`,
`blur::tests::the_screenshot_panel_follows_its_switch_and_corner_radius`,
`blur::tests::the_resize_popup_follows_its_switch_and_keeps_wcag_contrast`,
`blur_my_shell::tests::candidate_and_keyboard_popup_switches_match_the_extension`,
`blur_my_shell::tests::the_dialog_backdrop_switch_matches_the_extension`,
`blur_my_shell::tests::the_resize_popup_switch_matches_the_extension`
and `blur_my_shell::tests::the_screenshot_keys_match_the_extension`;
their blur regions need GTK 4.24, which the gtk-shell lane does not have.
The blur-parity lane's shell capture (`tests/blur-reference/run-shell.sh`,
GTK 4.24) proves them: G-SHELL-BLUR-MENU (the date menu's popup, listed in
its layer's `popups[]` in the compositor's state snapshot, commits a
region and smooths the stripes), G-SHELL-BLUR-BANNER (a notification
makes `tuna-shell-banners` commit a region, white text keeps 4.5:1, and
`blur-my-shell/popup blur-notifications false` removes the region),
G-SHELL-BLUR-DIALOG (the run dialog's layer commits a region covering all of
it and smooths the dimmed stripes, white text keeps 4.5:1 on the card, and
`blur-my-shell/popup blur-behind-dialogs false` leaves only the card's
region), G-SHELL-BLUR-SCREENSHOT (the screenshot UI's panel smooths the
frozen stripes behind it, by pixels alone, white text keeps 4.5:1, and
`blur-my-shell/popup blur-screenshot false` leaves it opaque),
G-SHELL-BLUR-RESIZE (resizing an X11 window with resize increments shows its
columns and rows in the middle of it, the popup's layer commits a region,
white text keeps 4.5:1, and `blur-my-shell/popup blur-resize-popups false`
removes the region),
G-SHELL-BLUR-SWITCHER (the window switcher's list commits a region and its
icons' surface none, the stripes behind the list are smooth, white text
keeps 4.5:1, and `blur-my-shell/popup blur-switchers false` removes the
region),
G-SHELL-BLUR-STATIC (a white maximized window lightens the bar's lowest rows
through the live blur, with `blur-my-shell/panel static-blur false`, and not
through the static one; the stripes are smooth in both),
G-SHELL-BLUR-POWER-SAVER (in the Power Saver profile no layer keeps a region
and the bar is opaque; `blur-my-shell power-saver false`, or the balanced
profile, brings the bar's blur back live), and
G-SHELL-BLUR-OSK (the `tuna-osk` layer commits a region, white text keeps
4.5:1, and `blur-my-shell/popup blur-keyboard false` or disabling the blur live
removes it). G-SHELL-BLUR-LOCK there proves the lock screen: GNOME's look
without pipelines, a lockscreen pipeline's brightness set while locked, and
GNOME's look again with `lockscreen blur` off. G-SHELL-BLUR-LOCK-EFFECTS adds a
colour effect to that pipeline while locked, checks the tint and the 0.65 cap,
and that removing it restores the look.

Follow-up work is tracked in ledger row
[P-EX-02](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-EX-02.md).

### Transparent top bar and dock

Two Tuna keys, both false by default, make a part transparent (Runa only;
the GTK shell ignores them):

| Key | Part |
|---|---|
| `org.tuna.shell.panel transparent` | The top bar |
| `org.tuna.shell.dock transparent` | The dock and the overview's dash, which are one part |

They apply live. While that part is blurred it is clear glass: no tint over
its blur. A transparent part blurs the live scene whatever its `static-blur`
says, and the transparent bar stays blurred next to windows whatever
`panel-opaque-near-windows` says. While the part is not blurred (the shell
blur off, the part's blur switch off, or the Power Saver profile) it has no
background and no tint, and asks for no blur. A transparent dash also keeps
its own look under the overview's component styles. High contrast keeps both
opaque. With no tint, nothing guarantees the contrast of the white text and
dots over a bright backdrop. The bar keeps its reserved strip, so only the
wallpaper is ever behind it.

The Blur page of the Extensions app has both switches.

### Static blur

The shell sends both `static-blur` keys as the named control feature
`static_blur` (`crates/shell-control-schema/src/features/static_blur.rs`), on
each connection and when one changes; both are false while the shell blur is
off. The compositor (`Scene::use_stills` in
`crates/compositor/src/runtime.rs`) then draws, under the bar's or the dock's
blur region, a copy of the output's wallpaper blurred on a worker thread at
the part's own sigma and brightness (`Wallpaper::still_element`). The bar and
the dock share a copy when they look the same. At most eight copies are kept,
only for pictures on screen and looks in the settings.

The copy is the plain gaussian, as in Blur my Shell: Mutter's 1.25 saturation
and grain belong to the live blur. The blur is live, never missing, while:

- there is no picture, or it is still being decoded or blurred: after a new
  wallpaper, a new `sigma` or `brightness`, and each step of an animated one;
- the overview is open, whose backdrop is not the desktop's wallpaper (the bar
  has no blur there; it keeps its copy for the frame or two until the shell has
  taken its blur away);
- the part's brightness is above 1;
- the part's pipeline has a colour, noise, luminosity or refraction effect,
  which only the live blur's shader draws;
- eight copies are already in use on other outputs;
- the compositor does not list the feature.

In the state snapshot each layer's `blur_source` says whether the last frame
drew its blur `static` or `live`; it is null without a blur region.

### Effects

The compositor's blur composite (`crates/compositor/src/background_blur.rs`)
runs saturation, an optional refraction tint, grain and then an optional
colour tint after the blur. The colour tint is an RGBA colour and a `blend_mode` index in Blur my Shell's dropdown
order: 0 Normal, 1 Multiply, 2 Screen, 3 Overlay, 4 Darken, 5 Lighten,
6 Plus darker, 7 Plus lighter, 8 Color dodge, 9 Color burn, 10 Hard light,
11 Soft light, 12 Difference, 13 Exclusion. An unsupported index draws as
Normal and is logged once; alpha 0 draws nothing. The defaults leave the
render as it was (saturation 1.25, grain 0.015, no tint).

The shell sends each part's `color` (colour and `blend_mode`), `noise`,
`luminosity` (`saturation_multiplicator`) and `refraction` effects with its blur in
`SetRefractedBlurPartStyle` (control protocol 0.91): one message each for the panel,
dash-to-dock, popup, appfolder and applications, on every connection and
again whenever a part's style changes. The colour is RGBA thousandths, the
blend mode below 32, noise 0 to 1000 and saturation 0 to 4000 thousandths;
the compositor denies anything out of range. A part with no effects (alpha
0, noise 0, saturation 1000) leaves the composite at Mutter's look. In the
compositor the saturation scales Mutter's 1.25, and a noise of 0 keeps
Mutter's grain. So the shell's own surfaces and the windows blurred behind
draw with their own part's effects. The top bar's are also sent beside
`SetBlurStyle`, with `SetRefractedBlurEffects`; the compositor uses those two
only for a part it was never sent a style for. A compositor older than 0.91
gets `SetBlurEffects` (0.83) and `SetBlurPartStyle` (0.86) instead, which
carry everything but the refraction. The stock
`pipeline_default_light` (white at 0.5, Overlay), `pipeline_classic_dark_background`
(grey 0.4 at alpha 0.35, mode 17, drawn as Normal) and `pipeline_liquid_glass`
(saturation 1.1, noise 0.1, refraction without a tint) are parsed in `blur_my_shell::tests`.

`refraction` (control protocol 0.91, `BlurRefraction`) is drawn as a lens:
along the inside of the blurred shape's edge the backdrop is looked up
further inward, by the lens's width at the very edge (at full strength),
fading by `falloff`'s power of the distance to nothing where the lens ends.
Everything further in is exactly what the blur alone draws (at
`backdrop_zoom` 1). The shape is the
extents of the surface's whole blur region with one corner radius, read off
the region's rows (`background_blur::glass`). This is Tuna's own simplified
lens, written for Tuna; it is not a pixel match for Blur my Shell's. Of the
effect's parameters it reads, with the extension's defaults and bounds:

| Parameter | Range (default) | Drawn as |
|---|---|---|
| `strength` | 0 to 1 (1) | how far the lens bends; 0 draws no lens |
| `edge_size` | 1 to 500 logical px (32) | the lens's width, at most half the shape's shorter side |
| `refraction_style` | 0 to 1 (0) | above 0, blends the bend toward one that fades by four times `falloff`'s power, so it gathers at the edge |
| `rim_width` | 1 to 6.5 (4.8) | how far the bend eases inward: the lens's width is `edge_size` times `rim_width` / 4.8, at most half the shape's shorter side |
| `reach` | 0 to 500 logical px (0) | the least width of the bend, past the rim where it is larger, at most half the shape's shorter side; a wider bend is deeper too |
| `texture_repeat` | 0 or 1 (0) | lookups outside what the blur sampled stop at its edge (0) or are mirrored back (1) |
| `blur_radius` | 0 to 48 (3) | added to the pipeline's blur: the root of the sum of the squared radii, at most 100 |
| `tint`, `tint_color` | 0 to 1 (0.1), RGBA (0.71373 grey) | a colour over the whole shape, at `tint` times the colour's alpha |
| `falloff` | 0.25 to 20 (1.25) | the power by which the bend fades across the lens |
| `rgb_fringing` | 0 to 1 (0.13) | inside the lens, red bends further and blue less, each by a quarter of this share of the bend |
| `backdrop_zoom` | 0.1 to 4 (1) | magnifies the backdrop about the shape's centre, with or without a lens; lookups past what the blur sampled follow `texture_repeat` |
| `gloss` | 0 to 1 (1) | white glare in a ring on the rim, on the edges facing the light |
| `fresnel_angle` | -180 to 180 degrees (0) | where the light comes from: 0 is the top, positive is clockwise |
| `fresnel_width` | 0.5 to 6 (1.5) | the glare ring's thickness, in logical px per unit |
| `fresnel_two_sided` | true or false (true) | lights the opposite edges too; off, only the edge facing the angle |
| `specular_strength` | 0 to 1 (0.1) | a sharper white glare within 3 logical px, half as bright on the side away from the light |
| `edge_shadow` | 0 to 1 (0.7) | a dark line 1.5 logical px wide on the side edges, those across the light's direction |
| `edge_glow` | 0 to 1 (0.5) | the colour of the content 8 logical px further in, added within 4 logical px of the edge |
| `shadow` | 0 to 1 (0.3) | an inner shadow within 8 logical px of the edge, strongest along the bottom |

`falloff`, `rgb_fringing` and `backdrop_zoom` travel beside the styles, as
the `refraction_sampling` control feature (a value for each part). A
compositor without it draws the 0.91 lens: a square falloff, no fringing
and no zoom. A `backdrop_zoom` other than 1 keeps the blur live, as other
effects do.

`refraction_style`, `rim_width`, `reach` and `texture_repeat` travel the
same way, as the `refraction_shape` control feature; a compositor without
it draws the lens at their defaults. They only change a lens or a zoom that
is drawn: alone they draw nothing and keep a static blur.

The lighting (`gloss` down to `shadow`) travels as the `refraction_lighting`
control feature (a value for each part); a compositor without it lights
nothing. It is Tuna's own maths on the same shape, and draws with or without
a lens, `strength` 0 included, unless `gloss`, `specular_strength`,
`edge_shadow`, `edge_glow` and `shadow` are all 0. Light is only added
within 6 logical px of the edge and nothing changes further in than 8, so
the lighting stays in the padding around the shell's text and does not
lower its contrast. A lit part keeps the blur live, as other effects do.

A refraction tint that lightens a dimmed backdrop is not counted in the
shell's own tints, as a `color` effect is not. The overview's and the lock
screen's pipelines take the refraction's `blur_radius` alone. The maths is
unit-tested (`the_lens_bends_inward_most_at_the_edge_and_nothing_past_its_band`)
and checked on the GPU (`refraction_bends_the_edge_band_and_nothing_else`,
`refraction_samples_follow_falloff_fringing_and_zoom`,
`refraction_lighting_lights_the_rim_and_leaves_the_centre`,
`refraction_shape_changes_the_lens_and_the_neutral_shape_does_not`).

#### `wave` is not drawn, by decision

Blur my Shell's `wave` effect (`src/effects/wave/` upstream) displaces the
backdrop with simplex noise, by default 2 octaves for the waves and 4 for
the vapour (at most 6 each), and adds grain and colour dispersion. It is
animated by default: `flow_animation_enabled` is true and
`flow_speed_factor` is 0.5. While it flows, one endlessly repeating timeline
queues a repaint of every mapped, non-transparent wave surface on every
frame. Only its own switch, a speed of zero, or a surface that is unmapped
or transparent stops it; the effect does not check for reduced motion itself.

In Tuna a wave on the bar or the dash would keep the output repainting at
its refresh rate for as long as that part is visible. Each of those frames
would redraw the blur's whole sample area, as
`background_blur::expand_damage` grows any damage touching it to all of it,
and compute the noise on top. That contradicts the idle behaviour the
`D-IDLE` gate in `scripts/tuna-drm-smoke` protects: a stationary scene
redraws at most once in 3 seconds. This cost is reasoned from the code; it
is not a power measurement.

So `wave` is ignored, and the rest of a pipeline that has one is drawn as it
would be without it. A still wave (the flow off) is not offered either, as
it would not look like the extension's default. If this is ever
reconsidered, the flow must stop under `reduced-motion`, with
`enable-animations` off and in power saver, and its frame rate must be
bounded.
