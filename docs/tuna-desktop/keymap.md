---
sidebar_position: 37
title: "Tuna Desktop keymap"
mdx:
  format: md
---

The single reference for every keyboard chord in the session:
shell chords drive the panel, dock, popups, and overview; the
compositor owns window chords. The two sets never overlap — shell
chords stay off Super+{tap,PgUp,PgDn,arrows,R,T} and Alt+{Tab,F4},
pinned by collision tests on both crates.

## Shell: focus movement

The shell keeps one keyboard cursor on a region: the panel strip
(clock, three tiles, hosted indicator cells), the dock slots, an
open popup's rows, or the overview's result list. The focused stop
paints an accent ring.

| Chord | Effect |
|---|---|
| Tab / Shift+Tab | Next / previous stop or row, wrapping |
| Left / Right | Previous / next stop or row |
| Up / Down | Panel to dock and back; rows inside a popup or the overview |
| F6 | Cycle panel and dock regions (skips an empty dock) |
| Super+D | Focus the dock |
| Alt+F1 | Focus the panel |

While the overview is open, movement keys walk the result list;
the region keys still jump the shell underneath.

## Shell: activation and Escape

| Chord | Effect |
|---|---|
| Enter, overview open | Activate the focused result row (top hit from any other region) |
| Enter, overview closed | Activate the focused stop: strip stops toggle their popups, dock slots take a left press (launch, switch, stack), popup rows fire |
| Typing, overview open | Search query (restarts the result cursor) |
| Backspace, overview open | Erase a query character |
| Escape, popup open | Close the popup, restore the parked shell focus |
| Escape, overview open, no popup | Dismiss the overview onto the previously focused window |
| Escape, all closed | No-op |

Opening a popup or the overview parks the live cursor on a return
stack; closing settles back through it, so focus never sticks on a
closed surface. No chord here is rebindable yet; there is no AT-SPI
bridge yet.

## Compositor: windows and session

| Chord | Effect |
|---|---|
| Super tap | Toggle the overview |
| Super+PgUp / Super+PgDn | Switch workspace (plus Shift: move the focused window and follow; in strip mode, move the workspace, below) |
| Alt+Tab / Shift+Alt+Tab | Step the window switcher; Alt release commits, Escape cancels |
| Super+Up / Super+Down | Maximize / restore the focused window |
| Super+Left / Super+Right | Tile the focused window left / right half |
| Alt+F4 | Ask the focused window to close |
| Super+Shift+T | Switch the session to scroll mode, or from it back to the previous layout (saved in `org.tuna.shell.wm layout-mode`, like Quick Settings › Window Layout) |
| Super+R / Super+Alt+R | Strip mode: step the focused column forward / backward through the width presets (plus Shift: the focused window through the height presets) |
| Super+= / Super+- | Strip mode: widen / narrow the focused column (plus Shift: make the focused window taller / shorter) |
| Super+Left / Super+Right | Strip mode: select the column left / right (plus Shift: move the column). Releasing Super focuses the selected window, Escape goes back to the one you started on (PaperWM) |
| Super+Up / Super+Down | Strip mode, in a shared column: focus the window above / below (plus Shift: move it); a lone window keeps the gnome meaning above |
| Super+[ / Super+] | Strip mode: slide the view without moving focus (PaperWM drift); hold to keep sliding |
| Super+Shift+[ / Super+Shift+] | Strip mode: a lone window joins the bottom of the column on that side; a window sharing a column leaves it for a new column on that side (niri `consume-or-expel-window-left/right`) |
| Super+, / Super+. | Strip mode: select the column left / right (plus Shift or Ctrl: move the column) |
| Super+Shift+arrows | Strip mode, with another monitor on that axis: focus the monitor in that direction (niri `focus-monitor-left` / `-right` / `-up` / `-down`); otherwise the move meanings above |
| Super+Ctrl+Shift+arrows | Strip mode: move the focused column to the neighbouring monitor, focus following (niri `move-column-to-monitor-left` / `-right` / `-up` / `-down`) |
| Super+I / Super+O | Strip mode: take the next column's top window into the focused column / send its bottom window out to a new column on the right (niri `consume-window-into-column` / `expel-window-from-column`); Super+Shift+O sends the focused window out |
| Super+F / Super+C | Strip mode: give the focused column the full work-area width and back / center it (niri `maximize-column` / `center-column`) |
| Super+Shift+C | Strip mode: switch how the focused column is positioned: scroll only as needed, centered, at the nearest edge, centered when too wide (PaperWM's focus-mode switch). Saved in `org.tuna.shell.strip center-focused-column`; a top-panel icon shows the mode |
| Super+Ctrl+B | Strip mode: hide the top bar on every monitor, or show it again (PaperWM). Its strip of the work area stays, so no window moves; the bar still shows in the overview, while one of its menus is open and while it has the keyboard. The choice lasts for the session. On a workspace in `workspaces-without-top-bar` it is for that workspace name only |
| Super+Ctrl+F / Super+Ctrl+C | Strip mode: widen the focused column by what the other whole columns in view leave free / center those columns as a group (niri `expand-column-to-available-width` / `center-visible-columns`) |
| Super+Ctrl+Shift+R / Super+Ctrl+R | Strip mode: step the window through the height presets / give it its automatic height back (full height when alone in its column) (niri `switch-preset-window-height` / `reset-window-height`) |
| Super+Ctrl+Left / Right / Up / Down | Mosaic only (`org.tuna.shell.wm layout-mode` = `mosaic`, not the default): focus the neighbouring window that way (plus Shift: swap the focused window with it). GNOME 51 binds none of these; one the user binds in the shell wins, and with Mosaic off the keys reach the app ([experimental-modes.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/experimental-modes.md)) |
| Super+Ctrl+Shift+F | Strip mode: windowed fullscreen, or back. The app is told it is fullscreen while its window stays the same column, for sharing a presentation or video (niri `toggle-windowed-fullscreen`) |
| Super+Ctrl+V | Strip mode: float the focused window above the strip, or put it back right of the column focused last (niri `toggle-window-floating`); Float and Tile in the window menu do the same. Super+V stays GNOME's message tray and Super+Shift+V the clipboard history |
| Super+Ctrl+Shift+V | Strip mode: move focus between the floating windows and the strip (niri `switch-focus-between-floating-and-tiling`) |
| Super+wheel | Strip mode, mouse wheel only: right/left (or Shift+down/up) focuses the next/previous column, down/up the next/previous workspace (niri's default wheel binds); with Ctrl added, each moves the focused column there instead; plain scrolling always reaches the window under the pointer |
| Super+Ctrl+Home / Super+Ctrl+End | Strip mode: move the focused column to the first / last place (niri `move-column-to-first` / `move-column-to-last`) |
| Super+Ctrl+PgDn / Super+Ctrl+PgUp | Strip mode: move the focused column, with every window in it, to the next / previous workspace and follow it (niri `move-column-to-workspace-down` / `-up`) |
| Super+Shift+PgDn / Super+Shift+PgUp | Strip mode: swap the active workspace with the next / previous one and stay on it (niri `move-workspace-down` / `-up`). Nothing happens at the first workspace, or at the last one with windows when workspaces are dynamic. Workspace names stay with their position. Super+Shift+Alt+Right / Left moves only the focused window |
| Super+Return | Strip mode: open another window of the focused app (PaperWM `new-window`); nothing for an app with a single main window or no desktop file. Outside strip mode the keys reach the app |
| Three-finger swipe | Strip mode, outside the overview: sideways moves the strip with momentum, snapping to a column edge and focusing the furthest whole column; up/down switches workspace. In the overview's window picker up/down moves the workspace column too, and sideways still switches workspace. Four fingers, and every swipe outside strip mode, keep GNOME's gestures (`org.tuna.shell.strip touchpad-swipe`). `strip-swipe-fingers` moves the strip with four fingers instead, or never, and `workspace-swipe-fingers` switches workspace with four, or never |
| One-finger drag along the top bar (touchscreen) | Strip mode, outside the overview: sideways scrolls the strip under the finger, settling on a column as the three-finger swipe does (PaperWM). A tap or a vertical drag still reaches the bar |
| Super+left-drag | Move a window; in strip mode drop it at the nearest column gap, or into a column at the nearest window edge; a right click during the drag switches between dropping it in the strip and in the floating layer. The modifier follows `mouse-button-modifier` |
| Super+middle-drag | Resize from the edges of the window third under the pointer; its middle third is a plain click. Strip mode: the column width, or the window's height (from the bottom only for the topmost or only window of a column); a double click toggles the column's full width (side) or resets the height (top or bottom). Right instead of middle with `resize-with-right-button` |
| Super+right-click | GNOME's window menu, in both modes. Middle instead of right with `resize-with-right-button` |

Every strip-mode chord above except Super+Shift+T, Super+Return and the
wheel, drag and swipe rows is a key of
`org.tuna.shell.strip.keybindings`, which lists accelerators as GNOME's
keybinding keys do and is read live. An empty list unbinds the action. For
example, to add niri's H, J, K and L to the arrows (H and L are GNOME's
minimize and lock, which the strip then takes in strip mode only):

```sh
gsettings set org.tuna.shell.strip.keybindings focus-column-left "['<Super>Left', '<Super>comma', '<Super><Alt>Left', '<Super><Control><Alt>Left', '<Super>h']"
gsettings set org.tuna.shell.strip.keybindings focus-window-down "['<Super>Down', '<Super><Alt>Down', '<Super><Control><Alt>Down', '<Super>j']"
gsettings set org.tuna.shell.strip.keybindings focus-window-up "['<Super>Up', '<Super><Alt>Up', '<Super><Control><Alt>Up', '<Super>k']"
gsettings set org.tuna.shell.strip.keybindings focus-column-right "['<Super>Right', '<Super>period', '<Super><Alt>Right', '<Super><Control><Alt>Right', '<Super>l']"
```

`gsettings reset` on a key brings its default back.

These keys are empty by default, so their actions have no chord until you
set one ([niri-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity.md) names their niri and PaperWM
equivalents):

| Key | Effect |
|---|---|
| `focus-window-or-workspace-up` / `-down` | Select the window above / below in the column; at the column's end, go to the previous / next workspace |
| `swap-window-left` / `-right` | Swap the focused window with the active one of the column on that side |
| `focus-column-left-or-last` / `focus-column-right-or-first` | Select the column left / right, going round at the strip's ends |
| `focus-window-up-or-bottom` / `focus-window-down-or-top` | Select the window above / below, going round inside the column |
| `focus-column-second`, `-third`, `-fourth`, `-fifth`, `-sixth`, `-seventh`, `-eighth`, `-ninth`, `-tenth`, `-eleventh` | Select that column of the workspace; nothing when there is none |
| `focus-workspace-previous` | Go to the workspace used before this one; pressed twice, back again |
| `move-column-to-workspace-previous` | Move the focused column, with every window in it, to that workspace and follow it |
| `move-column-to-workspace-1` to `-9` | Move the focused column to that workspace and follow it; past the last workspace, to the last |
| `move-column-to-new-workspace-below` / `-above` | Move the focused column to a new workspace right after / before this one and follow it; nothing when no other window is on this workspace, or with a fixed number of workspaces |

Super+digit (the dash's apps) and Super+Above_Tab (`switch-group`) stay
GNOME's. For example, to send a column to the second workspace with
Super+Alt+2:

```sh
gsettings set org.tuna.shell.strip.keybindings move-column-to-workspace-2 "['<Super><Alt>2']"
```

To go to a workspace by number, bind GNOME's `switch-to-workspace-1` to
`-12` in `org.gnome.desktop.wm.keybindings`.

A letter means the key that types it on the active layout, so Super+R is
the key labelled R on Dvorak too. On a layout without Latin letters, such
as Russian, it is the key that types it on another configured layout, or
else on the US one.

## GTK shell: top bar, menus, overview

The GTK shell follows GNOME 51's chords, every one rebindable
through its settings key (`org.gnome.shell.keybindings`,
`org.gnome.desktop.wm.keybindings`, `org.gnome.mutter.keybindings`,
`org.gnome.settings-daemon.plugins.media-keys`):

| Chord | Effect |
|---|---|
| Ctrl+Alt+Tab / Ctrl+Alt+Shift+Tab | Move the keyboard to a focus group (`switch-panels`, ctrlAltTab.js `CtrlAltTabPopup`). Hold Ctrl+Alt: a popup lists Windows and Top Bar, or in the overview Top Bar, Dash, Apps, Windows and Search. Tab or Right selects the next group, Shift+Tab or Left the previous one. Release Alt (or press Enter or Space) to move into the group, or press Escape to close the popup. A quick press selects the second group (Top Bar; Dash in the overview), or with Shift the last group (Top Bar; Search). The Top Bar group focuses its first control |
| Tab / Shift+Tab, bar focused | Walk every panel control: Activities, clock, tray icons, accessibility, system |
| Left / Right, bar focused, no menu | Walk the bar's controls (an open menu owns the arrows) |
| Down, panel menu button focused | Open its menu with the first item focused (popupMenu.js `_onKeyPress`) |
| Left / Right, panel menu open | Move inside the menu; at its edge, close it and open the neighbouring panel menu (panelMenu.js `_onMenuKeyPress`, PopupMenuManager `_changeMenu`) |
| Enter / Space, bar focused | Activate the focused control; on Activities, toggle the overview |
| Escape, panel menu open | Close the menu; focus stays on its button |
| Escape, bar focused, no menu | Return focus to the client |
| Super+S / Super+V | Quick settings / date menu; Tab, arrows and Enter operate them, Escape closes |
| Shift+F10 / Menu, quick settings | On a toggle with a menu (or its arrow), the volume slider, or Power Off: open that menu (St `popup-menu`) |
| Delete / BackSpace, notification focused | Close it: a banner as dismissed, a list message or collapsed group from the list (messageList.js) |
| Enter / Escape, date menu message list | Enter on a collapsed group expands it (focus moves into it); Escape collapses it back onto the group before the menu closes (calendar.js) |
| Super+A | App grid: Tab or Down from the search entry focuses the first tile, arrows and Tab walk the tiles across pages, PgUp/PgDn turn pages, Home/End go to the first/last page with the focus kept on the icon (appDisplay.js), Enter launches, Escape leaves |
| Tab / Down, overview entry, no search | Into the window previews (the app grid on Super+A), named by window title; arrows and Tab move between them, Enter activates the window, Up from the top row or Shift+Tab from the first returns to the entry, typing returns to it with the text (overviewControls.js focus chain) |
| Super+1..9 / Super+Ctrl+1..9 | Dash app: switch-or-launch / open a new window |
| Super+? (Super+Shift+/) | Tuna's keyboard shortcuts overlay (`org.tuna.shell.keybindings show-keyboard-shortcuts`): every live binding by category (scroll mode's chords are read from `org.tuna.shell.strip.keybindings`, its wheel binds from the table the compositor dispatches from, `crates/shell-control-schema/src/scroll_chords.rs`), typing searches, holding Super/Ctrl/Alt/Shift lights the shortcuts using it; Escape or Super+? closes |
| (unbound) | Open the default coding agent in a terminal (`org.tuna.shell.keybindings open-agent`, empty by default as GNOME 51 has no such key; an image may bind it, for example `['<Shift><Control><Super>a']`). Does nothing while `org.tuna.shell default-agent` is empty ([default-agent.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/default-agent.md)) |
| (unbound) | Turn off the displays until the next key press, click, scroll, touch or pointer motion (`org.tuna.shell.keybindings power-off-monitors`, empty by default as GNOME 51 has no such key; niri uses `['<Shift><Super>p']`). Letting go of the shortcut does not wake them. Does not lock the session, and does nothing while it is locked |
| (unbound) | Tile the focused window to a quarter of the work area, or restore it (`org.tuna.shell.keybindings toggle-tiled-top-left`, `toggle-tiled-top-right`, `toggle-tiled-bottom-left`, `toggle-tiled-bottom-right`, empty by default as GNOME 51 has no such keys). They work whether or not `org.tuna.shell.wm corner-tiling`, which governs dragging, is on |
| (unbound) | Take the focused window out of the Mosaic layout, to float above it, or put it back (`org.tuna.shell.keybindings toggle-mosaic-float`, empty by default as GNOME 51 has no such key). Also in the window menu as Float Above Mosaic. Does nothing unless Mosaic is arranging windows ([experimental-modes.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/experimental-modes.md#floating-a-window)) |
| Super+N | Focus the notification banner itself (Enter activates it, Tab reaches its buttons); Escape releases the keyboard and expires the banner (messageTray.js) |
| Super+Alt+S | Screen reader on/off (gsd's `screenreader` key) |
| Print / Shift+Print / Alt+Print | Screenshot UI / fullscreen shot / window shot (S/C/W pick, Enter, Space or Ctrl+C captures, Escape closes) |

While the bar holds keyboard focus, NORMAL/OVERVIEW chords pause
(the compositor's exclusive-popup mode); volume, brightness and
input-source keys keep working. Opening the overview hands the
keyboard over; closing it releases a hold the bar never won.

## P-A11Y-02 audit: every pointer action's keyboard route

Enumerated from `crates/shell-gtk/src` (every `connect_clicked`,
`GestureClick`, drag/drop and long-press handler) against gnome-shell
51.0 (`js/ui`, `src/st`). "GNOME route" cites where GNOME 51 binds the
key; where GNOME has no keyboard route the row is parity, not a gap.
Proof gates are in `scripts/tuna-gtk-shell-proof` (the P-A11Y-02 ones
in `scripts/lib/tuna-keyboard-routes-proof.sh`, also run alone with
`--keyboard-routes-only`); each drives real X11 keys through the
nested session and reads the AT-SPI tree or the bus back. Banner-focus
gates wait up to five seconds for the exact banner's showing/focused
state after one chord; they do not repeat the key or accept another
focused control.

| Surface | Pointer action | Tuna keyboard route | GNOME 51 route | Evidence | State |
|---|---|---|---|---|---|
| Top bar | Activities click | Super tap; Ctrl+Alt+Tab then Enter on Activities | `toggle-overview`; panel.js Top Bar group (ctrlAltTab.js) | G-PANEL-FOCUS, G-CTRL-ALT-TAB, G-OVERVIEW-STATE-KEYS | Done |
| Top bar | Clock / System / Accessibility / input-source click | Ctrl+Alt+Tab, Tab/arrows, Enter; Down opens with focus inside; Super+V / Super+S | popupMenu.js `_onKeyPress` (Space/Return toggle, Down opens and focuses) | G-PANEL-FOCUS, G-PANEL-MENU-KEYS, G-KEYBINDINGS | Done |
| Top bar | Hover another panel button while a menu is open (switch menus) | Left/Right at the open menu's edge | panelMenu.js `_onMenuKeyPress`, popupMenu.js PopupMenuManager key-focus `_changeMenu` | G-PANEL-MENU-KEYS | Done (keyboard); pointer hover-switch itself is not implemented |
| Top bar | Tray icon click / menu rows | Ctrl+Alt+Tab, Tab to the icon, Enter, rows by Tab + Enter | panel.js / StatusNotifier extension behaviour | — (no items in the proof env) | Owned by ShellFeatureGaps (`tray.rs`); Left/Right menu switching does not leave tray menus |
| Top bar | Screencast indicator Stop | Ctrl+Alt+Tab, Tab, Enter | panel indicator button | — (no recorder in the proof env) | Implemented, unproven |
| Quick settings | Toggles, sliders, round buttons, menu rows | Super+S, Tab/arrows, Enter/Space; sliders take arrows | St focus manager | G-KEYBINDINGS, A11Y-QS | Done |
| Quick settings | Arrow of a toggle with a menu; volume menu arrow; Power Off | Also Shift+F10 / Menu on the toggle, the slider or Power Off | st-widget.c `popup-menu` keys; quickSettings.js QuickMenuToggle/QuickSlider, status/system.js ShutdownItem | G-QS-MENU-KEY | Done |
| Quick settings | Power rows (Suspend, Restart…, Power Off…, Log Out…) | Tab + Enter; the dialog focuses Cancel, Escape cancels | endSessionDialog.js | G-POWER-ESCAPE | Done |
| Date menu | Calendar days, month arrows, Today, events card, Clear, DND | Super+V, Tab/arrows + Enter | calendar.js / dateMenu.js `can_focus` buttons | G-KEYBINDINGS (menu), A11Y golden | Done |
| Date menu | World Clocks card, Weather card (open Clocks, open Weather) | Super+V, Tab/arrows + Enter | dateMenu.js `WorldClocksSection` / `WeatherSection` `can_focus` buttons | G-DATEMENU-WORLD-CLOCKS (activated through the accessible action), G-DATEMENU-WEATHER (also Shift+Tab to the card, which scrolls into view, and Enter) | Done |
| Date menu | Notification close button | Delete/BackSpace on the focused message, or Tab to Close + Enter | messageList.js Message bindings (`_closeIfAllowed`) | G-NOTIFICATION-KEYS | Done |
| Date menu | Collapsed group click (expand), Collapse button | Enter expands with focus inside; Escape collapses back onto the group before the menu closes | messageList.js group `clicked`; calendar.js `_keyController` Escape | G-NOTIFICATION-KEYS | Done |
| Date menu | Message body click (activate) | — | Message `vfunc_clicked` (Enter) | — | Pointer action itself absent from Tuna's list cards (P-NT row) |
| Banner | Banner click (default action), expand button, action buttons, Close | Super+N expands the banner and focuses it (Enter activates it); Tab + Enter its buttons, Close first (the expand arrow is not `can_focus`); Delete closes; Escape releases and expires it | `focus-active-notification` (`_expandActiveNotification`); messageTray.js Escape `close` binding; messageList.js Delete | G-NOTIFICATION-FOCUS-KEY, G-NOTIFICATION-KEYS, G-ORCA-SPEECH-NOTIFY | Done |
| Overview | Search entry, result click | Typing, Enter (top hit), Tab/Down to a row + Enter | searchController.js `_onKeyPress` | G-OV-LAUNCH, G-SEARCH-ACTIVATE | Done |
| Overview | Window preview click | Super, Tab/Down from the search entry, arrows/Tab + Enter (Up or Shift+Tab back to the entry); or Alt+Tab | windowPreview.js Return `activate`, focus chain overviewControls.js `vfunc_navigate_focus` | G-ORCA-SPEECH-PREVIEWS, G-WINDOW-SWITCHER, G-SWITCHER | Done |
| Overview | Window preview close button | Alt+Tab to the window, Alt+F4 | none: the close St.Button is not `can_focus` (windowPreview.js) | G-WM-KEYS | Parity |
| Overview | Drag a preview to another workspace | Super+Shift+PgUp/PgDn; in strip mode Super+Shift+Alt+Left/Right | none (drag only, dnd.js) | G-WM-KEYS | Parity |
| Overview | Workspace thumbnail click | Super+PgUp/PgDn, Ctrl+Alt+arrows | none: thumbnails are not focusable (workspaceThumbnail.js) | G-WS-POPUP, J-WS-NEXT | Parity |
| Overview | Dash item click / Show Apps | Super+1..9 / Super+Ctrl+1..9, Super+A; Ctrl+Alt+Tab to the Dash group, arrows/Tab, Enter | Dash Ctrl+Alt+Tab group (dash.js); `toggle-application-view` | G-KEYBINDINGS, G-CTRL-ALT-TAB | Done |
| App grid | Icon click, page arrows/dots | Super+A (or Ctrl+Alt+Tab to the Apps group), Tab/Down from the search entry, arrows/Tab across pages, PgUp/PgDn turn pages, Home/End go to the first/last page with the focus kept on the icon, Enter launches, Escape leaves | arrows/Tab (St focus), PgUp/PgDn/Home/End (appDisplay.js AppDisplay bindings, `goToPage`) | G-ORCA-SPEECH-GRID, G-APP-GRID-HOME-END, G-CTRL-ALT-TAB | Done |
| App grid, dash, search results | Icon right-click / long press (context menu) | Menu / Shift+F10 on a focused icon: Down from the search entry (or Down past the grid's last row for the dash) focuses one; Up/Down walk the rows, Enter, Escape closes the menu alone and returns to the icon | Shift+F10 / Menu (appDisplay.js AppIcon `popup-menu`, appMenu.js) | G-APP-MENU | Done; Ctrl+Alt+Tab reaches the dash from the window picker (G-CTRL-ALT-TAB) |
| App grid | Folder click, rename, remove; drag to reorder, into/out of folders | Enter on the folder icon opens the dialog (Rename focused); Escape unwinds without saving; reorder: none | folder: Enter on the icon; reorder: none (dnd only) | Verified in source | Folder: done; reorder: parity |
| Background | Right-click / long press background menu | — | none (backgroundMenu.js gestures only) | G-BACKGROUND-MENU | Pointer and touch done (P-PN-08); no keyboard route in GNOME either: parity |
| Window menu | Rows (Alt+Space or Super+right-click) | Alt+Space, Up/Down, Enter, Escape | windowMenu.js PopupMenu; St focus Up/Down | G-WM-KEYS, G-WINDOW-MENU-KEYS | Done |
| Alt+Tab | Click an item | Alt+Tab / arrows / Q / W, F4; release commits | switcherPopup.js, altTab.js `_keyPressHandler` | G-WINDOW-SWITCHER, G-SWITCHER-GROUP | Done |
| Ctrl+Alt+Tab | Group popup (Windows, Top Bar, Dash, Search, Apps) | Hold Ctrl+Alt and press Tab: the popup lists the groups in GNOME's order, Tab/Shift+Tab and Left/Right step, releasing Alt moves the keyboard into the group, Escape closes. Each group is a list item that has the group's name and is marked selected when selected; Orca speaks the selected group | ctrlAltTab.js `CtrlAltTabPopup`, switcherPopup.js | G-PANEL-FOCUS, G-CTRL-ALT-TAB, G-ORCA-SPEECH-CTRL-ALT-TAB | Done; GNOME also lists X11 dock and desktop windows, which Tuna does not know as such |
| Screenshot UI | Mode buttons, selection drag, window pick, screen pick per monitor, Capture, close | S/C/W/V/P, arrows (+Alt/Shift/Ctrl; plain arrows move between monitors in Screen mode, and between windows on any monitor in Window mode), R, Enter/Space/Ctrl+C, Escape | screenshot.js binding pool | G-SCREENSHOT-UI, G-SCREENSHOT-KEYS, G-SCREENSHOT-CTRL-C, D-SCREENSHOT-KEYS-MULTI, D-SCREENSHOT-WINDOWS-MULTI | Done |
| Lock | Curtain click/drag; prompt; Cancel | Any key but Shift/Caps lifts, Enter submits, Escape lowers | unlockDialog.js `_onKeyPress` | G-LOCK-CURTAIN-CLOCK, G-LOCK-FIRST-PRINTABLE | Done; lock-screen panel (`switch-panels`) open, #352 |
| Dialogs | Polkit, network secrets, end-session, run, consent, display change, audio selection, location, kbd-a11y confirm, folder | Exclusive keyboard, first control focused, Tab/Enter, Escape cancels | ModalDialog keys | G-POLKIT, G-POWER-ESCAPE, G-LOCKDOWN-COMMAND-LINE, G-SCREENSHOT-UI | Done |
| OSK | Key taps, long press, swipe | Not applicable: the physical keyboard | none: OSK keys are not `can_focus` (keyboard.js) | — | Parity |
| IBus candidates | Candidate / page click | The engine's keys through the focused field | candidatePopup.js (no focus) | G-IME-CANDIDATES | Parity |
| Pointer a11y | Dwell click-type chooser | Ctrl+Alt+Tab to its panel button | dwellClick.js panel menu | — | Implemented, unproven |
