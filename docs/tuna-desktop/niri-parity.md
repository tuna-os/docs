---
sidebar_position: 45
title: "Scroll mode and niri"
---

## Turning it on

Open Quick Settings and choose **Scrolling** in the **Window Layout**
tile's menu, or press **Super+Shift+T**. Every window in the session joins
one strip of columns. Press Super+Shift+T again to go back to the previous
layout, floating unless [Mosaic](https://github.com/tuna-os/tuna-desktop/blob/main/docs/experimental-modes.md) was on, or press
the tile to go to Windowed, and each window returns to its floating size
and position. Both write `org.tuna.shell.wm layout-mode`, so
the choice is kept across logins;
`gsettings set org.tuna.shell.wm layout-mode scrolling` works too. The mode applies to the whole session, not to one workspace.

The focused column is marked as PaperWM marks it: a translucent rounded
rectangle in the accent colour, 10px outside the window by default and
behind it, with a soft edge. It springs to a newly focused column, jumps under
reduced motion and turns opaque under high contrast. Columns keep
libadwaita's rounded corners and shadows, as niri's default
configuration does (no tiled states, unlike `prefer-no-csd`).
`org.tuna.shell.strip focus-indicator` picks `paperwm` (the default),
`ring` (niri's focus ring) or `none` (#1497).

The selection takes PaperWM's size and corner radius from the same
schema, live: `selection-border-size` (10 logical pixels; 0 draws none)
and `selection-border-radius`, the radius of all four outer corners in
logical pixels (0 is square; -1, the default, keeps them concentric with
the window's 15px corners).

The ring, unlike niri's, follows the window's rounded corners (for
example with `round-all-corners`): its inner corners take the window's
radius and its outer corners that plus the width, so it stays concentric
with the window, with no setting. A square window gets a square ring, and
the strip's `border-*` stays square (#4157).

The ring takes niri's `focus-ring` options from the same schema, live:
`focus-ring-width` (4 logical pixels; 0 draws none) and, as `#rrggbb`,
`focus-ring-active-color` (empty, the default: GNOME's accent colour, where
niri has a fixed `#7fc8ff`), `focus-ring-inactive-color`
(`#505050`, while a shell menu holds the keyboard) and
`focus-ring-urgent-color` (`#9b0000`, while the focused window asks for
attention). As in niri, the ring marks only the focused column, so other
urgent windows get none.

`focus-ring-active-gradient`, `focus-ring-inactive-gradient` and
`focus-ring-urgent-gradient` replace the matching colour with a gradient,
as `#rrggbb #rrggbb [angle]`: from, to and a CSS angle in whole degrees
(180, top to bottom, when left out). Empty, the default, or a malformed
value draws the plain colour. The gradient always spans the ring itself
and is interpolated in plain sRGB, in up to 64 steps a side: niri's
`relative-to="workspace-view"` and its other colour spaces (`in`) are not
supported.

niri's `border` is off by default, as in niri. `border-width` (logical
pixels; 0 draws none) puts a border around every window in the strip and
makes room for it: the gap stays outside the borders, a proportional
column gives them up, and a fixed width stays the window's own.
`border-active-color` (`#ffc87f`) marks the focused window,
`border-inactive-color` (`#505050`) the others, and the focused one too
while a shell menu holds the keyboard. `border-urgent-color` (`#9b0000`)
marks every window that asks for attention, focused or not.
`border-active-gradient`, `border-inactive-gradient` and
`border-urgent-gradient` take the ring's form and have the same limits,
each spanning one window's border. The ring and the selection go around
the border. Floating windows, such as dialogs, and the overview get none.

PaperWM sets its selection's top and bottom corner radii apart; here
`selection-border-radius` is deliberately one setting for all four, by the
[maintainer's ruling on #2027](https://github.com/tuna-os/tuna-desktop/issues/2027#issuecomment-7979102149).

In the strip, by default (each key but Super+Return and the wheel is
rebound in `org.tuna.shell.strip.keybindings`, see
[keymap.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/keymap.md#compositor-windows-and-session)):

| Keys | Action |
| --- | --- |
| Super+= / Super+- | Grow or shrink the focused column by a tenth of the work area (PaperWM) |
| Super+Shift+= / Super+Shift+- | The same for the height of the focused window |
| Super+R / Super+Alt+R | Step the focused column through 1/3, 1/2 and 2/3 of the work area |
| Super+Shift+R / Super+Alt+Shift+R | Step the focused window through those heights |
| Super+Ctrl+Shift+R | The same (niri `switch-preset-window-height`; with Alt: backwards) |
| Super+Ctrl+R | Give the focused window its automatic height back, the full one when it is alone in its column (niri `reset-window-height`) |
| Super+Left / Super+Right, Super+, / Super+. | Focus the column to the left or right |
| Super+Shift or Super+Ctrl with those | Move the focused column |
| Super+Shift+arrows | Focus the neighbouring monitor (niri `focus-monitor-left` / `-right` / `-up` / `-down`); with no other monitor on that axis, move the column or window |
| Super+Ctrl+Shift+arrows | Move the focused column, all its windows with it, to the neighbouring monitor (niri `move-column-to-monitor-left` / `-right` / `-up` / `-down`); [Multiple monitors](#multiple-monitors) |
| Super+Home / Super+End | Focus the first or last column |
| Super+Ctrl+Home / Super+Ctrl+End | Move the focused column to the first or last place (niri `move-column-to-first` / `move-column-to-last`) |
| Super+Ctrl+Page_Down / Super+Ctrl+Page_Up | Move the focused column, all its windows with it, to the next or previous workspace and follow it (niri `move-column-to-workspace-down` / `-up`) |
| Super+Shift+Page_Down / Super+Shift+Page_Up | Swap the active workspace, all its windows with it, with the next or previous one and stay on it (niri `move-workspace-down` / `-up`). A [workspace name](#workspace-names) stays with its position. Super+Shift+Alt+Right / Left moves only the focused window to the next or previous workspace, as in GNOME |
| Ctrl+Alt+Down / Ctrl+Alt+Up | Focus the workspace below or above, as Super+Page_Down / Page_Up do (GNOME's `switch-to-workspace-down` / `-up`, which do nothing in the other layouts; `G-SCROLL-WS-VERTICAL`) |
| Ctrl+Alt+Shift+Down / Ctrl+Alt+Shift+Up | Move the focused window to the workspace below or above and follow it (GNOME's `move-to-workspace-down` / `-up`, likewise) |
| Super+I / Super+O | Take the next column's top window into this column / send this column's bottom window out to the right (Super+Shift+O: the focused window) |
| Super+[ / Super+] | Slide the view without moving focus (PaperWM drift); hold to keep sliding at `drift-speed` |
| Super+Shift+[ / Super+Shift+] | Join the column on that side, or leave a shared column for a new one |
| Super+Ctrl+Up / Super+Ctrl+Down | Move the window within its column |
| Super+Ctrl+Shift+F | Windowed fullscreen: the app is told it is fullscreen while its window stays the same column, for sharing a presentation or video (niri `toggle-windowed-fullscreen`); again, the app leaving fullscreen, the window becoming a dialog or leaving scroll mode ends it |
| Super+Ctrl+V | Float the focused window above the strip, or put it back (niri `toggle-window-floating`; see [Floating layer](#floating-layer)) |
| Super+Ctrl+Shift+V | Move focus between the floating windows and the strip (niri `switch-focus-between-floating-and-tiling`) |
| Super+Shift+F | Fullscreen |
| Super+Return | Open another window of the focused app (PaperWM `new-window`); nothing for an app with a single main window or no desktop file |
| Super+Backspace | Close the window |
| Super+Ctrl+B | Hide the top bar, or show it again (PaperWM); windows keep their place, and the overview and an open top-bar menu still show it. On a workspace in `workspaces-without-top-bar` it acts on that [name](#workspace-names) only |
| Super+Up / Super+Down | Focus the window above or below in a shared column (with Shift: move it) |
| Super+wheel right / left, Super+Shift+wheel down / up | Focus the column to the right or left (niri's default wheel binds) |
| Super+wheel down / up | Focus the next or previous workspace, at most once per 150 ms (niri's `cooldown-ms=150`) |
| Super+Ctrl+wheel right / left, Super+Ctrl+Shift+wheel down / up | Move the focused column right or left |
| Super+Ctrl+wheel down / up | Move the focused column, all its windows with it, to the next or previous workspace and follow it, with the same 150 ms limit (niri `move-column-to-workspace-down` / `-up`) |
| Super+F | Give the focused column the full work-area width, or its width back (niri `maximize-column`) |
| Super+C | Center the focused column, as far as the strip's ends allow (niri `center-column`) |
| Super+Shift+C | Switch `center-focused-column` and save it: `never`, `always`, `edge`, `on-overflow` (PaperWM's focus-mode switch; `edge` keeps the focused column at the nearer edge of the work area); a top-panel icon shows the mode |
| Super+Ctrl+F | Widen the focused column by what the other columns whole in view leave free, keeping them whole; alone in view, full width (niri `expand-column-to-available-width`) |
| Super+Ctrl+C | Center the columns whole in view as one group, as far as the strip's ends allow (niri `center-visible-columns`) |

These keys of `org.tuna.shell.strip.keybindings` have no chord until you
give them one ([#2002](https://github.com/tuna-os/tuna-desktop/issues/2002)):

| Key | Action | Equivalent |
| --- | --- | --- |
| `focus-window-or-workspace-up`, `focus-window-or-workspace-down` | Focus the window above or below in the column; at its end, the previous or next workspace | niri, same names |
| `swap-window-left`, `swap-window-right` | Swap the focused window with the active one of the column on that side; the columns keep their widths, and two windows alone in theirs trade places with them | niri, same names |
| `focus-column-left-or-last`, `focus-column-right-or-first` | Focus the column to the left or right, going round at the strip's ends | niri, same names; PaperWM `switch-left-loop`, `switch-right-loop` |
| `focus-window-up-or-bottom`, `focus-window-down-or-top` | Focus the window above or below, going round inside the column | niri, same names; PaperWM `switch-up-loop`, `switch-down-loop` |
| `focus-column-second` to `focus-column-eleventh` | Focus that column of the workspace, if there is one | PaperWM `switch-second` to `switch-eleventh`; niri `focus-column 2` to `11` |
| `focus-workspace-previous` | Focus the workspace used before this one, so twice returns; nothing once that workspace is gone ([#2003](https://github.com/tuna-os/tuna-desktop/issues/2003)) | niri, same name |
| `move-column-to-workspace-previous` | Move the focused column, all its windows with it, to that workspace and follow it | PaperWM's move to the previous workspace, which takes one window |
| `move-column-to-workspace-1` to `move-column-to-workspace-9` | Move the focused column to that workspace and follow it; past the last workspace, to the last | niri `move-column-to-workspace 1` to `9` |
| `move-column-to-new-workspace-below`, `move-column-to-new-workspace-above` | Move the focused column, all its windows and their dialogs with it, to a new workspace inserted right after or before this one, and follow it. Does nothing when the column is alone on its workspace (windows on all workspaces do not count), when the number of workspaces is fixed, or on a floating window | niri's `move-column-to-workspace-down` makes one only past the last workspace |

niri has the numbers on Mod+digit and PaperWM the previous workspace on
Super+Above_Tab. Here both chords stay GNOME's: Super+digit opens the dash's
apps and Super+Above_Tab is `switch-group`. To bind an action yourself:

```sh
gsettings set org.tuna.shell.strip.keybindings focus-workspace-previous "['<Super>y']"
```

There is no `focus-workspace-1` to `-9` here: GNOME's
`switch-to-workspace-1` to `-12` in `org.gnome.desktop.wm.keybindings` do
that, and can be bound the same way.

niri's H/J/K/L keys are opt-in too:
[keymap.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/keymap.md#compositor-windows-and-session) has the commands.

When the next or previous column is fully off screen, moving the pointer to
that edge of the screen shows a small preview of its window there, as
PaperWM's `edge-preview-*` does
([#2011](https://github.com/tuna-os/tuna-desktop/issues/2011),
`crates/compositor/src/windows/edge_preview.rs`): the window at 0.15 of its
size, level with the pointer. It stays while the pointer is on it, and a click
focuses the column and scrolls it into view (`G-SCROLL-EDGE-PREVIEW`). A
column partly in view gets none. Previews show at the left and right edges of
every output, for the strip visible there, whichever output has the focus; a
click or dwell also makes that output the focused one
(`H-SCROLL-EDGE-SECONDARY`).

With `gsettings set org.tuna.shell.strip edge-preview-timeout-enable true`,
keeping the pointer at the edge for `edge-preview-timeout` milliseconds (800)
does what the click does (`G-SCROLL-EDGE-DWELL`). Leaving the edge, a pressed
button or the preview going away cancels the wait. Each visit to the edge
activates one column; PaperWM's `edge-preview-timeout-continual`, which goes
on to the next, is left out on purpose. `edge-preview-enable` turns the
previews off, `edge-preview-scale` sizes them, and
`edge-preview-click-enable` off leaves clicks to the window beneath.

While Super stays held, the focus keys and wheel binds above only move the
selection (PaperWM's navigation,
[#2024](https://github.com/tuna-os/tuna-desktop/issues/2024)): the view, the
focused-column mark and a tabbed column's shown tab follow it, but the
keyboard stays with the window you started on. Releasing Super focuses the
selected window, and Escape goes back to the first one. Any other Super
chord or wheel bind, a click, a touch, or a stylus or tablet button press
focuses the selection first, then acts. Focus moving any other way (a window being
activated, or hovered where focus follows the pointer) ends the navigation
there, also on the window you started on. If the selected window is minimized
or leaves the workspace meanwhile, the selection falls back to the one before
it. While the Super+Tab switcher is open, Super's release and Escape are the
switcher's, and a wheel step focuses at once. niri has no such state: it
focuses on every press.

Plain wheel and two-finger touchpad scrolling reach the window under the
pointer in scroll mode, as in niri and GNOME
([#1652](https://github.com/tuna-os/tuna-desktop/issues/1652)). Only a
mouse wheel with Super held is the compositor's; touchpad scrolling
reaches the client even with Super held, since niri binds only
`Mod+WheelScroll*` by default.

## Touchpad swipes

niri 26.04 gives three-finger swipes to the scrolling layout
([`src/input/mod.rs`](https://github.com/YaLTeR/niri/blob/v26.04/src/input/mod.rs)
`on_gesture_swipe_*`, [`src/layout/scrolling.rs`](https://github.com/YaLTeR/niri/blob/v26.04/src/layout/scrolling.rs)
`view_offset_gesture_*`, [`src/input/swipe_tracker.rs`](https://github.com/YaLTeR/niri/blob/v26.04/src/input/swipe_tracker.rs),
wiki [Gestures](https://github.com/YaLTeR/niri/wiki/Gestures); unchanged on
`main` at `b116e1a`, which adds snapping to each column's centre). In scroll mode, outside
the overview, Tuna Desktop does the same
([#1648](https://github.com/tuna-os/tuna-desktop/issues/1648),
`crates/compositor/src/strip_swipe.rs`):

- The swipe commits to an axis after 16 touchpad units of travel, as GNOME's
  does.
- A sideways swipe moves the strip's view with the fingers: 1200 units move
  it one work-area width, and focus does not change. When the fingers lift,
  the view projects their momentum forward (velocity over the last 150 ms,
  slowing by a factor of 0.997 per ms). It settles on the nearest point where
  a column's left or right edge sits a gap from the view's edge, never past
  the strip's ends. It then focuses the furthest column wholly shown there,
  toward the swipe; with `center-focused-column "edge"`, it focuses the column
  that edge belongs to. The view springs to that point from where the fingers
  left it, starting at their velocity.
- An up or down swipe switches workspaces, which slide vertically with the
  fingers: fingers up with natural scrolling goes to the next one, below.
- By default, four or more fingers up or down keep GNOME's gestures, so four
  fingers up opens the overview, as niri's four-finger swipe does.

In the overview's window picker the same up or down swipe moves the column of
workspaces with the fingers, 300 units for each, over as many workspaces as
they travel (`G-SCROLL-OVERVIEW-SWIPE`). Four fingers up or down still move
between the desktop, the window picker and the app grid.

Workspaces are rows, so no sideways swipe switches them: a sideways swipe that
does not scroll the strip (four fingers by default) moves nothing, on the
desktop and in the overview, as in niri, which has no four-finger sideways
gesture. The floating layout, the app grid's vertical swipes, the overview's
search results and the lock screen keep GNOME 51's gestures unchanged.
`gsettings set org.tuna.shell.strip touchpad-swipe gnome`
keeps GNOME's mapping, sideways workspaces included, in scroll mode too. niri itself has no option for its touchpad
swipes.

`org.tuna.shell.strip strip-swipe-fingers` sets how many fingers scroll the
strip, as PaperWM's horizontal swipe setting does: `three` (the default),
`four` or `disabled`
([#2028](https://github.com/tuna-os/tuna-desktop/issues/2028)). A sideways
swipe with any other number of fingers moves nothing. Up and down swipes do
not change.

`workspace-swipe-fingers` in the same schema does the same for the up and
down swipes that switch workspaces, as PaperWM's separate workspace swipe
setting does: `three` (the default), `four` or `disabled`. An up or down
swipe with any other number of fingers, three or more, moves the overview,
GNOME's gesture, so `disabled` hands every vertical swipe to the overview.
Sideways swipes do not change.

`strip-swipe-sensitivity` and `strip-swipe-friction` in the same schema tune
the strip swipe, each from 0.1 to 10 with `1.0`, niri's behaviour, as the
default. Sensitivity multiplies how far the strip moves for the same finger travel.
Friction divides how far it coasts after the fingers lift, so higher values
stop sooner. They multiply Tuna's defaults and are not PaperWM's raw
`swipe-sensitivity` and `swipe-friction` numbers.

A touchscreen has the same swipes, by the same settings: three fingers
sideways move the view, three up or down switch workspaces, and four up or down
move the overview, 1:1 with the fingers. In the overview's window picker one
finger up or down scrolls the workspaces, and one that rests on a window for
500 ms carries it, as in niri. niri itself has no touchscreen swipes of more
than one finger ([touch.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/touch.md)).

Differences: while the fingers are down the view stops at the strip's ends,
where niri lets it run past and snaps back. A swipe that fits the
strip on screen snaps to its start only. Workspaces are stacked vertically
and slide by the output's height plus a tenth, as in niri, on a key, the
wheel or an up or down swipe; no sideways swipe slides them
([ADR 0016](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0016-scroll-mode-vertical-workspaces.md)). A vertical swipe
takes niri's 300 touchpad units per workspace. In the overview's window picker a sideways
wheel or two-finger scroll pans the active card's row of previews, as niri
scrolls the hovered workspace's columns; a sideways touchpad swipe there moves
nothing yet.

These were checked live on an Intel Arc laptop (Ohio, 1.0.0-beta.3+main)
on 2026-12-04. Dialogs (windows with a parent, such as a file chooser or
"Save changes?") take no column: they float centered over their parent,
above the strip, and follow it as it scrolls. Column keys pressed in a
dialog act on its parent's column
([#1493](https://github.com/tuna-os/tuna-desktop/issues/1493)).

The measurements below use niri with `prefer-no-csd` and Tuna Desktop's
earlier ring, before #1497: both then drew square, shadowless columns.
Their window-content comparisons are unaffected; the gap pixels now also
hold the client's shadow and the selection.

## Measurements

The post-animation #238 package was also captured after all 13 checks passed
and it merged as `27fd8bf`. [Raw paired frames and reports](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity/animation-238/provenance.json)
use candidate `571ff66`, run 37177834905, against the same niri/Fedora fixture.
Endpoint client sizes remain 616×736 / 826×736, with **0.0% differing client
content pixels**. Whole-work-area rest/preset/settled results remain
6.7% / 5.3% / 5.5%; the nominal 100ms transient differs by 11.5% (mean 9.48).
At that sample niri captures during 104–153ms with the right edge at 493px;
Tuna Desktop captures during 101–135ms with it still at 422px. Both first reach a
one-pixel settle in the nominal 400ms sample: niri 401–446ms, Tuna Desktop 415–467ms.
The nominal 300ms niri capture took 300–537ms, illustrating why these are
interval samples rather than precise animation-duration claims. Both are
settled by 600ms. This records a visible transient difference after #238;
it does not claim exact timing parity. The current comparison PR still
requires its independent CI recapture and full acceptance gate.

The retained pre-animation baseline follows for comparison.

The comparison uses niri **26.04** from Fedora 45 and the fully green Tuna Desktop
PR #233 package, before #238's column animation changes. It is a measured
baseline, not evidence for the later animation implementation. The package
came from [run 37169850678](https://github.com/tuna-os/tuna-desktop/actions/runs/37169850678),
head `5b76d44d9e6282b0b33d47e74eb01ed52394689e`; its check, GTK proof,
scroll proof and packaging jobs all passed. The exact provenance and raw
frames are in [baseline-233](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity/baseline-233/provenance.json).

Both compositors run nested in the same Fedora container at 1280×800,
scale 1, with the same GTK 4.24.1 / libadwaita 1.10 runtime and the same
`tuna-test-window.py` windows: Scroll One, Two and Three. Each uses the
same header, text and list content. Niri reserves 32px at the top to match
Tuna Desktop's shell panel, uses 16px gaps, half-width columns, a 4px #7fc8ff focus
ring and `center-focused-column "never"`. Its default spring is retained.
The [reference config](https://github.com/tuna-os/tuna-desktop/blob/main/tests/niri-reference/config.kdl) is validated by
niri before captures.

At rest, both configure columns to **616×736**. After the focused column's
next preset, both configure it to **826×736**. Following focus back to the
middle column leaves that widened column intact. Tuna Desktop's state confirms
16px top/bottom/side gaps and offsets 632 → 842 → 632; niri's IPC confirms
matching client sizes, and the frames confirm the positions. No frame is
resized to make this comparison.

`scripts/lib/tuna-parity-compare.py` measured the work area, excluding only
the 32px shell panel:

| State | Mean difference | Pixels off >24 |
| --- | ---: | ---: |
| Strip at rest | 1.95 | 6.7% |
| Wider preset, settled | 1.56 | 5.3% |
| Mid-scroll, nominal 100ms | 6.46 | 8.6% |
| Scroll settled | 1.58 | 5.5% |

The main settled difference is the desktop visible through the gaps:
niri's gray backdrop and Tuna Desktop's GNOME blue backdrop. Tuna Desktop also leaves a
GTK keyboard-focus outline on the header menu button. Inside the settled
window content, excluding the header and gaps, the three measured crops
have **0.00 mean difference / 0.0% off**. This confirms matching dimensions,
content layout and fonts in that runtime; it does not claim the complete
desktops have identical pixels.

The [difference frames](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity/baseline-233/difference/02-strip-preset-0_32_1280_768.png)
place niri above Tuna Desktop and amplify their difference four times below.
The raw [niri frame](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity/baseline-233/niri/02-strip-preset.png) and
[Tuna Desktop frame](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity/baseline-233/roost/02-strip-preset.png) are also
retained, with IPC/state JSON alongside each frame.

Timing samples repeat a fresh right-to-left transition for each delay;
PNG compression cannot push a later sample past its deadline. They retain
both the capture start and completion timestamps. In this software-rendered
baseline, the nominal 100ms captures span 100–153ms for niri and
100–117ms for Tuna Desktop. Their visible middle-column right edges are 536px
and 494px respectively, starting at 422px and ending at 632px. A one-pixel
settle is first observed in the nominal 300ms niri sample (300–383ms)
and 400ms Tuna Desktop sample (400–432ms); both settle by 600ms. These are empirical
sampling intervals under load, not precise animation duration measurements.
The transient pixel difference includes that input/render timing uncertainty.
[Raw samples](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity/baseline-233/niri/view-timing.json) remain available
for checking the interpretation.

The deterministic spring tests separately check the formula and settle
threshold: critically damped, stiffness 800, epsilon 0.0001, matching
[niri 26.04's defaults](https://github.com/niri-wm/niri/blob/v26.04/niri-config/src/animations.rs).
# 238 adds that spring to column width and position. The post-animation
package measurements above establish its observed behavior; #233's captures
remain evidence only for the earlier baseline.

The GTK proof now checks insertion right of focus, column movement and
closure, a plain wheel reaching the client and Super+Shift+wheel moving
focus, overview previews, workspace thumbnails,
Alt+Tab and client maximize/fullscreen/edge-snap requests. The output-failover
wire test checks that surviving columns resize for the new primary output
without losing focus or workspace membership. Current differences remain
explicit: fullscreen requests and Super+Shift+F cover the whole output and
hide the panel, restoring the column's width on exit; maximize requests make
the column full width, as Super+F does, and unmaximize restores its width.
Super+F sends the client no maximized state, as niri's `maximize-column`
does, so GTK and libadwaita keep their rounded corners at full width. A column
a client or window action maximized is told it is maximized and draws no resize
border, so the compositor stands in for it in the gap just outside the column,
up to 10 px and never more than the gap: it takes a drag or double click there
as one on that edge, and shows the resize cursor on the edges a drag would move.
A parent blocked by its modal dialog, and the fixed dimension of a fixed-size
window, have no such border.
Edge tiling requests still keep the column's current width. Every output has
a strip of its own, on GNOME's one shared workspace list rather than niri's
list per output. With `workspaces-only-on-primary` on, the default, a
secondary output's strip is the same on every workspace.

## Columns, drops and resizing

Columns hold several windows, following niri 26.04's
[`src/layout/scrolling.rs`](https://github.com/YaLTeR/niri/blob/v26.04/src/layout/scrolling.rs)
and its [default binds](https://github.com/YaLTeR/niri/blob/v26.04/resources/default-config.kdl):

- Super+Shift+[ / Super+Shift+] (`consume-or-expel-window-left/right`): a lone window
  joins the bottom of the neighboring column on that side; a window sharing a
  column leaves it for a new column on that side with the column's width
  (`RemovedTile::width`). Super+I / Super+O take the next column's top window
  into the focused column and send the bottom one out to the right. Super+Up /
  Super+Down move focus inside a shared column, with Shift moving the window
  (niri binds these on Mod+Ctrl; Tuna Desktop keeps Shift for its existing
  column moves). GNOME 51 binds none of `<Super>bracketleft`,
  `<Super>bracketright`, `<Super>comma` or `<Super>period`
  ([gsettings-desktop-schemas 51.0 wm keybindings](https://gitlab.gnome.org/GNOME/gsettings-desktop-schemas/-/blob/51.0/schemas/org.gnome.desktop.wm.keybindings.gschema.xml.in),
  mutter and gnome-shell 51.0 schemas); its `<Super>Up` / `<Super>Down`
  (maximize / unmaximize) and `<Super><Shift>Up` / `<Super><Shift>Down`
  (move to monitor) are only replaced in strip mode, inside a shared column.
  On a lone column Super+Up makes it full width and Super+Down restores its
  width, without leaving the strip.
- Heights follow `update_tile_sizes`: windows share the column's height by
  weight, a window whose minimum is not met takes it, and one resized window
  keeps a fixed height clamped to what the others' minimums leave. The first
  fixed height turns the others into weights from their current heights over
  the median (`convert_heights_to_auto`). Column widths clamp to the largest
  member minimum and smallest member maximum, the minimum winning; a client
  changing its limits re-sizes its column.
- A drop lands at the boundary nearest the pointer, aiming at the middle of a
  gap (`insert_position`): a column's edge makes a new column, a window's top
  or bottom edge inside the column under the pointer joins that column.
- During the move niri's insert hint shows that place (`insert_hint_area`):
  300px wide over the gap, or beside the first or last column with at least
  half of it on screen; inside a column, as wide as the column and 150px to
  each side of the boundary. `gsettings set org.tuna.shell.strip insert-hint
  false` turns it off (niri's `insert-hint { off }`). It is drawn as GNOME's
  tile preview in the accent colour; niri's `color` and `gradient` have no
  setting here.
- The window leaves the layout during the move, as in niri: once it has been
  dragged 8px the other columns close up, a window left alone in its column
  fills it, and the hint, the drop and the edge scroll go by the closed-up
  strip. The dragged window keeps its size until the drop. Escape restores the
  columns, heights and view. With
  `gsettings set org.tuna.shell.strip move-leaves-layout false` the window
  keeps its slot until the drop instead, and both sides of that slot name it.
  A change applies from the next move.
- On a touchscreen, a finger put down on a tiled window with the
  window-action modifier held focuses it, and after 8px either scrolls or
  moves: sideways first, the view follows the finger 1:1 and settles on a
  column at the lift as a touchpad swipe does; otherwise the finger moves the
  window, with the insert hint, edge scroll and drop of a pointer move.
- On a touchscreen, one finger dragged sideways from the top bar scrolls the
  view 1:1 and settles on a column in the same way, as in PaperWM (niri has no
  bar; [#2013](https://github.com/tuna-os/tuna-desktop/issues/2013)). It starts
  after 16px; a tap or a vertical drag stays with the bar. The touchpad's
  `strip-swipe-*` settings do not apply.
- A client's drag-and-drop scrolls the view at the output's side edges as
  niri's `dnd-edge-view-scroll` does: within 30px of the edge, after a 100ms
  delay, at up to 1500px/s, faster nearer the edge (`DND_EDGE_TRIGGER`,
  `DND_EDGE_SPEED`; niri's trigger, delay and speed are configurable, Tuna
  Desktop's are fixed). It does not run in the overview.
- During a client drag-and-drop in scroll mode, entering a window activates
  it immediately so the drop can target it; overview previews keep their
  separate 750ms activation delay.
- An xdg resize, or the GNOME modifier resize (`mouse-button-modifier` with
  the middle button, or the right one under `resize-with-right-button`) on
  the pointer's outer third of a window (niri's Mod+right-drag,
  `resize_edges_under`), changes the column width from one side and a
  window's height from its top or bottom; the topmost window's top edge does
  nothing (`interactive_resize_update`), so a window alone in its column
  shortens from the bottom only. It keeps that height while its column moves,
  and is full height again once dragged back there, reset, or left alone by
  the windows it shared a column with, also when the last of them becomes its
  dialog. A window that joins it gets an even share of the column. The strip
  keeps GNOME's modifier and buttons rather than niri's fixed Mod+RMB, so
  the two modes agree. Two such pointer presses on one window within 400ms
  are a double click, as in niri, counting the edges both share: a left or
  right edge toggles the column's full width, a top or bottom edge (the
  topmost window's top included) resets the window's height as Super+Ctrl+R
  does, and a corner does both.

As in niri, Super+Ctrl+F and Super+Ctrl+C count a column as whole only a gap
or more from each edge of the view, and do nothing when the focused column is
not. With `center-focused-column "always"`, Super+Ctrl+F gives full width and
Super+Ctrl+C does nothing. With `"edge"`, Super+Ctrl+F may then move the view
to put the focused column at an edge.

As in PaperWM, a strip's only column sits in the middle of the work area in
every focus mode but `"edge"` (niri does this only with
`always-center-single-column`). While it fits the view, resizing it moves
both its edges; wider than that, one.

Remaining differences: with two or more columns, centering stops at the
strip's ends; the `edge` focus mode leaves a lone window at the strip's start
(PaperWM centers it); a dragged
window leaves the layout after 8px rather than niri's longer start distance
with its rubber band; dialogs cannot be moved or resized by pointer in scroll mode and fixed-size windows without
a parent still take a column (niri floats both kinds and lets them be
dragged); interactive sizes floor at 120×80px; a shortened lone window
does not keep its height when another joins its column (niri keeps it and gives
the newcomer what is left, which can be a sliver); tabbed columns have no
`default-column-display` or `tab-indicator` options, and a strip without gaps
draws no tab indicator.

## Floating layer

Super+Ctrl+V, or Float in the window menu, takes a window out of the strip
([#1668](https://github.com/tuna-os/tuna-desktop/issues/1668),
`G-SCROLL-FLOAT`). It goes back to its floating rectangle, stays there while
the strip scrolls, and its dialogs follow it. Floating windows are drawn above
the columns; a fullscreen column covers them until one of them is focused.

GNOME's window management applies to a floating window: free move and resize,
maximize and restore (Super+Up / Super+Down), fullscreen and edge tiling by
dragging. Super+Left and Super+Right, which tile in GNOME mode, lead back to
the strip instead, to the column focused last, as Super+Ctrl+Shift+V does.
Super+Ctrl+Page_Up / Page_Down moves it to another workspace.

The same chord, or Tile in the menu, puts the window back as a column of its
own, right of the column focused last. A floated window stays in the layer
through a Super+Shift+T round trip. Dialogs already float with their parent and
have no toggle. A [window rule](#window-rules) with `open-floating` opens an
app's windows in the layer.

A right click while a window is dragged with the left button (Super+drag or its
header bar) switches where it will land, as in niri, and a second one switches
back. Over the floating layer the strip closes up, no insert hint shows, and the
drop leaves the window there at its floating size, or tiled or maximized at a
screen edge. Over the strip the hint shows where it lands. The click never
reaches the application, and Escape puts everything back as it was before the
drag. In a touch move (Mod+drag or the header bar) a tap with a second finger
does the same, and no application hears that finger.

Floating windows can be put out of sight and recalled, as PaperWM's scratch
layer can ([#2012](https://github.com/tuna-os/tuna-desktop/issues/2012),
`G-SCROLL-FLOAT-HIDE`; niri has no such action). Two keys of
`org.tuna.shell.keybindings`, both unbound by default because PaperWM's chords
are taken:

- `toggle-floating-layer` hides every floating window of the workspace, or
  shows them all again.
- `toggle-recent-floating-window` hides the focused floating window; with none
  focused it brings back and focuses the one used last.

A hidden window is not minimized: it keeps its place, size and stacking order.
It and its dialogs are not drawn and take no input, and focus goes to the
column focused last. Activating it (Alt+Tab, the overview, the dock, an
application's own request), tiling it or leaving scroll mode shows it again.
Scratch overlay windows (`org.tuna.shell.scratch overlay-windows`, such as a
webcam bubble) are never hidden.

Super+Ctrl+V is also PaperWM's attach and detach. With
`org.tuna.shell.strip switcher-floating-separately` on (off by default), Runa's
Alt+Tab and window switcher list the focused window's layer first, floating or
strip, and then the other, each in most-recent order, so a quick Alt+Tab stays
in the layer when it has another window (`G-SCROLL-FLOAT-SWITCHER`,
`runa/switcher-layers`). A dialog goes with its parent's layer, scratch overlays
with the strip, and hidden floating windows stay listed. The GTK shell does not
read the key.

## Control protocol

The [shell control protocol](https://github.com/tuna-os/tuna-desktop/blob/main/crates/shell-control-schema/README.md) (since 0.99)
has niri's `focus-column-left`, `focus-column-right`, `move-column-left`,
`move-column-right` and `set-column-width` (logical pixels only) as
`CommandKind::StripAction`, and reports the active workspace's columns in
`Message::StripLayout` ([#2014](https://github.com/tuna-os/tuna-desktop/issues/2014)).
In a session the compositor accepts only its own shell on that socket.

Scripts use the session bus instead. `org.tuna.Shell.Strip` has the same five
actions and the layout, off until you turn it on:

```sh
gsettings set org.tuna.shell.strip scripting true

strip() {
    method=$1; shift
    gdbus call --session --dest org.tuna.Shell.Strip \
        --object-path /org/tuna/Shell/Strip \
        --method "org.tuna.Shell.Strip1.$method" "$@"
}
strip FocusColumnRight      # also FocusColumnLeft, MoveColumnLeft, MoveColumnRight
strip SetColumnWidth 800    # logical pixels
strip GetLayout
strip RunAction org.tuna.shell.strip.keybindings toggle-full-width
```

`RunAction(schema, key)` runs a binding by its key name, as its chord would,
wherever you have bound it or with no chord at all. It answers `()` once the
binding ran; it does not say whether anything changed. These schemas are known:

- `org.tuna.shell.strip.keybindings`: any of its 86 keys, in scroll mode. A
  drift key slides the view one step, as there is no key held to keep it going.
- `org.tuna.shell.mosaic.actions`: Mosaic's fixed Super+Ctrl(+Shift)+arrow
  chords, which have no GSettings keys: `focus-left`, `focus-right`,
  `focus-up`, `focus-down`, `swap-left`, `swap-right`, `swap-up` and
  `swap-down`. They answer `WrongLayout` outside mosaic layout.
- `org.tuna.shell.wm.actions`: the layout switch, in any layout:
  `set-layout-windowed`, `set-layout-scrolling`, `set-layout-mosaic` and
  `toggle-scrolling`, which goes back to the previous layout as
  Super+Shift+T does.

- `org.tuna.shell.keybindings`: all 13 keys of Tuna Shell. The compositor runs
  `power-off-monitors`, the four `toggle-tiled-*` quarter tiles (on the focused
  window), `toggle-mosaic-float` (`WrongLayout` outside mosaic layout) and
  `toggle-floating-layer` / `toggle-recent-floating-window` (`WrongLayout`
  outside scroll mode). It hands `show-keyboard-shortcuts`, `speak-selection`,
  `read-window`, `dictate` and `open-agent` to the shell, which does what the
  key does; with no shell connected that lists the `shell_action` feature they
  answer `Unavailable`.
- `org.tuna.shell.clipboard`: `toggle-clipboard-history`, handed to the shell
  the same way.

Any other key of these schemas answers `UnknownAction`.

[`share/switchblade/providers.d/tuna-desktop.toml`](https://github.com/tuna-os/tuna-desktop/blob/main/share/switchblade/providers.d/tuna-desktop.toml)
is a Switchblade extension pack with one Root command per action above, each a
`busctl` call of `RunAction`
([#4137](https://github.com/tuna-os/tuna-desktop/issues/4137)). The commands
need the `org.tuna.shell.strip` `scripting` key turned on (it is off by
default), and Switchblade must run unsandboxed, because `RunAction` refuses
Flatpak and Snap callers.

An action answers `(true,)` when it changed the focus, the order of the
columns or a width. It answers `(false,)` when it changed none of them: at the
strip's end, for a width the column already has or cannot take, when no column
has the focus (a floating window has it, or the strip is empty), and outside
scroll mode. So a script can repeat `FocusColumnRight` until it answers
`(false,)`. `GetLayout` answers one JSON string, or `null` outside scroll mode:

```json
{"workspace":0,"columns":[{"windows":[3,5],"width":800},{"windows":[8],"width":616}],"focused_column":0}
```

Columns run left to right and a column's windows top to bottom, by window id;
`focused_column` is an index into `columns` or `null`. Titles and app ids are
left out.

A refused call fails with one of these errors, named
`org.tuna.Shell.Strip.Error.` and then
([security model](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md#session-bus-interfaces)):

- `Disabled`: the key is off.
- `Locked`: the session is locked.
- `UnknownAction`: `RunAction` names a schema or key that has no action.
- `WrongLayout`: `RunAction` names a scrolling or Mosaic action while the
  session is in another layout.
- `NotAllowed`: the caller is a Flatpak or Snap app or another user's program,
  or the compositor could not identify it in time.
- `TooBusy`: more than 20 calls in a second from one connection.
- `Unavailable`: the compositor did not answer within 5 seconds, or a
  `RunAction` needs the shell and none is connected. The action may still run
  later in the first case, so read `GetLayout` before trying again.

Still missing compared with `niri msg`: niri's other actions, an event stream
(read `GetLayout` again instead) and a dedicated command.

## Multiple monitors

**Partly working.** Every output has a strip of its own: keys, the column
wheel binds and new windows go to the focused output's, the one of the window
last focused or the one last pressed on, even where it has no columns; pointer
motion alone does not move it in `click` mode. A sideways touchpad swipe scrolls
the strip under the pointer, a finger's swipe the strip under the finger, and
either focuses a column there. A window moved by pointer, finger or a client's
toplevel drag (a torn-off browser tab) drops into the strip under it, which
becomes its home, while a resize stays in its strip. A client's drag-and-drop
scrolls the strip under the pointer, edge previews show at every
output's left and right edges for its own strip, and an unplugged output's columns join the primary's, going back
with their order, widths, tabs and heights when it is plugged in again. With
`workspaces-only-on-primary` on, GNOME's default, a secondary output's strip
is on every workspace, so its windows cannot be moved to another one. With it
off, every workspace has its own strip on each output. Super+Shift+arrows focus
the neighbouring monitor and Super+Ctrl+Shift+arrows move the focused column
there ([#2005](https://github.com/tuna-os/tuna-desktop/issues/2005)).
[ADR 0019](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0019-scroll-mode-output-model.md) is the output model:
the outputs keep sharing one workspace list, and each gets its own strip and
view offset. Its slices are implemented
([#1669](https://github.com/tuna-os/tuna-desktop/issues/1669)). A strip's columns are not drawn and take no input on other
outputs.

The chords are decided, for scroll mode only; GNOME mode keeps every GNOME 51
binding:

1. **Move along the strip:** Super+Ctrl+Left / Super+Ctrl+Right move the
   column, and Super+Ctrl+Up / Super+Ctrl+Down move the window in a shared
   column, with any number of monitors. These work today and stay.
2. **Focus a monitor:** Super+Shift+arrows are niri's
   `focus-monitor-left/right/up/down`, but only when another output exists on
   that axis (left/right or up/down) of the focused one. With none on the
   axis they keep today's meaning: move the column, or the window in a shared
   column. With an output on the axis but none in the pressed direction, the
   chord is consumed and does nothing. A move action you set to other than
   its default keeps its chord.
3. **Move the column to a monitor:** Super+Shift+Ctrl+arrows are
   `move-column-to-monitor-left/right/up/down`, scroll mode's replacement for
   GNOME's move-to-monitor keys. The whole column moves with its width, window
   heights and tabs to the right of the column last focused there, that monitor
   becomes its home, and focus follows it. A floating window moves alone. With
   no output in that direction, or no column on the focused one, nothing
   happens.
4. **Move or swap workspaces between monitors:** no default chord. niri leaves
   its bind commented out, PaperWM's Ctrl+Alt+Shift+arrows collide with
   GNOME's move-to-workspace keys, and all outputs share the workspaces here.
   Revisit if each output gets its own workspaces
   ([ADR 0019](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0019-scroll-mode-output-model.md), option B).

niri and PaperWM ship the same defaults for 1 to 3, and Super+Ctrl+arrows
already move columns, so giving Super+Shift+arrows to monitors loses no way to
move a column.

## Workspace names

`gsettings set org.gnome.desktop.wm.preferences workspace-names "['Mail', 'Code']"`
names workspaces by position, as in GNOME: the first entry names the first
workspace, and a missing or blank entry leaves its workspace unnamed. In scroll
mode the panel shows the active workspace's name after Activities
(`G-SCROLL-WS-NAME`). A name does not follow its workspace when dynamic
workspaces are compacted and renumbered, and by default it never creates or
keeps one.

`gsettings set org.tuna.shell.strip keep-named-workspaces true` makes named
workspaces always exist, as niri's do (`G-SCROLL-WS-KEEP`). It is off by
default and applies only in scroll mode with dynamic workspaces:

- Every position up to the last name exists, even when empty, and so do blank
  entries before that name, so those names cannot drift through compaction. At
  most 36 are kept.
- A kept position counts as occupied, so one empty workspace always follows
  them. Workspaces past the last name compact as usual.
- Turning the key off, clearing the names, leaving scroll mode or using a fixed
  number of workspaces goes back to the usual compaction. No window is closed.
- Names still belong to positions: dropping a window between two workspaces in
  the overview inserts one there and shifts the windows after it, not the names.

`gsettings set org.tuna.shell.strip open-on-workspace "{'org.gnome.Geary': 'Mail'}"`
opens an app on a named workspace, as niri's `open-on-workspace` does
(`G-SCROLL-WS-OPEN`). It maps app ids to names, is empty by default and applies
only in scroll mode:

- The app id (for an X11 window, the one Tuna derives from its `WM_CLASS`) must
  match exactly. Names are compared without surrounding spaces and are
  case-sensitive; the first workspace with the name wins.
- The window becomes the last column of that workspace, without focus. The
  active workspace, its focus and its columns stay as they are, whatever
  `open-window-position` says.
- The activation an app asks for as it starts does not take focus while the
  window is out of sight: the window demands attention instead, so GNOME's
  "is ready" notification leads to it. On Wayland that is an activation whose
  token was made before the window was sent there or within a second after; on
  X11, where a request has no token, one made within that second. A later one,
  such as from a notification you click, switches to the workspace and focuses
  the window.
- No workspace is created: when the name's position does not exist, the window
  opens as usual. `keep-named-workspaces` guarantees that the names exist.
- It applies once, when a window first has an app id. If that is after the
  window opened, the window moves then, becoming the last column there with the
  width of a new one, and focus returns to the window focused before. A later
  app id, name or setting never moves an open window, and a window you moved
  yourself stays where you put it.
- Dialogs stay with their parent, and launchers and windows on all workspaces
  are exempt. A workspace restored by the app's window session wins.
- With `org.gnome.mutter workspaces-only-on-primary` on, the default, a
  secondary output's strip is on every workspace, so a window that opens into
  it stays there and is not sent to a named workspace.
- [Window rules](#window-rules) can choose the workspace by title as well. A
  matching rule that names one wins over this key.

`gsettings set org.tuna.shell.strip workspace-colors "{'Mail': '#3584e4'}"`
gives a named workspace a colour, as PaperWM's per-workspace colour does
(`G-SCROLL-WS-COLOR`). In scroll mode the panel shows a small mark in that
colour before the active workspace's name. It is empty by default:

- Names are compared as in `open-on-workspace`: without surrounding spaces and
  case-sensitive. An unnamed workspace has no mark.
- A colour is exactly `#rrggbb`; any other value shows no mark.
- The colour marks the name in the panel only. It does not tint the desktop,
  and the name's text stays white.

`gsettings set org.tuna.shell.strip workspace-backgrounds "{'Mail': 'file:///home/me/mail.jpg'}"`
gives a named workspace its own desktop picture, as PaperWM's per-workspace
background does (`G-SCROLL-WS-BACKGROUND`). It is empty by default and applies
only in scroll mode, while that workspace is active:

- Names are compared as in `open-on-workspace`. An unnamed workspace, and one
  that is not listed, shows GNOME's picture.
- The value is the `file://` URI of a local picture, used in both the light and
  the dark style. Any other value shows GNOME's picture.
- Placement, shading and colours stay GNOME's. With GNOME's `picture-options`
  at `none` there is no picture on any workspace.
- The lock screen keeps the picture it has without this setting.
- The picture crossfades on a switch; it does not slide with the windows.
- Every workspace card in the overview shows the active workspace's picture.

`gsettings set org.tuna.shell.strip workspace-directories "{'Code': '/home/me/src/project'}"`
gives a named workspace a directory, as PaperWM's per-workspace directory does
(`G-SCROLL-WS-DIRECTORY`). Programs you start while that workspace is active
start there, so a terminal opens in the project's folder. It is empty by
default and applies only in scroll mode:

- Names are compared as in `open-on-workspace`. On an unnamed workspace, and on
  one that is not listed, programs start where they do without the setting.
- The value is an absolute path; `~` and variables are not expanded, and any
  other value is ignored. So is a directory that does not exist or cannot be
  entered when the program starts.
- It applies to programs started from the overview, the dash, app menus and the
  Run dialog, and follows the workspace that is active at that moment.
- GNOME's settings daemon runs custom keyboard shortcuts, so they do not use it.
- An app that is already running, or that is started over D-Bus, may ignore it.
- Files and links opened in their default app, and the default agent, start
  where they did before.

`gsettings set org.tuna.shell.strip workspaces-without-top-bar "['Mail']"`
hides the top bar while a workspace with a listed name is active, as PaperWM's
per-workspace top-bar setting does (`G-SCROLL-WS-TOP-BAR`). It is empty by
default and applies only in scroll mode:

- Names are compared as in `open-on-workspace`, but every workspace with a
  listed name goes without the bar, not just the first. An unnamed workspace
  never matches.
- The bar's strip of the work area stays, so no window moves on a switch. The
  overview, an open top-bar menu and keyboard focus on the bar still show it.
- Super+Ctrl+B on a listed workspace shows the bar there, or hides it again, for
  that name only. The choice lasts for the session, or until the name leaves
  the list, and never changes the setting. On every other workspace the chord
  hides or shows the bar on all workspaces that are not listed.

Not planned: `empty-workspace-above-first`. Names go by position, so an empty
first workspace would shift every name.

## Window rules

`org.tuna.shell.strip window-rules` is niri's `window-rule` and PaperWM's
`winprops`: a list of rules, each naming windows and how they open. A rule
can set the width of a new column (`G-SCROLL-WINDOW-RULES`), open a window
maximized or fullscreen (`G-SCROLL-WINDOW-RULES-OPEN`), open it floating
(`G-SCROLL-WINDOW-RULES-FLOATING`), open it on a named workspace
(`G-SCROLL-WINDOW-RULES-WORKSPACE`) and open it on a named output
(`G-SCROLL-WINDOW-RULES-OUTPUT`):

```sh
gsettings set org.tuna.shell.strip window-rules \
  '[{"app-id": <"org.gnome.Nautilus">, "default-column-width": <0.33>},
    {"app-id": <"/^org\\.mozilla\\./">, "title": <"Picture-in-Picture">, "default-column-width": <0.25>}]'
```

- `app-id` and `title`: at least one, and all given must match. Text matches
  exactly; between slashes it is a regular expression, found anywhere in the
  text, as in PaperWM. An X11 window's app id comes from its `WM_CLASS`.
  GVariant text needs each backslash doubled (`\\.` for `\.`); keep the whole
  value in single quotes, as above, or the shell removes one of the two.
- `default-column-width`: as the key of that name, a fraction of the work-area
  width from 0 to 1, where 0 lets the window choose.
- `open-maximized`: `<true>` opens the window as a full-width column, as
  Super+F makes it. Unmaximizing gives the width it would have opened with.
- `open-fullscreen`: `<true>` opens it covering the output. Leaving fullscreen
  gives its column back, at full width if `open-maximized` is also true.
- `open-floating`: `<true>` opens it in the [floating layer](#floating-layer)
  above the strip, at the size it chooses. The columns stay as they are,
  whatever `open-window-position` says, and Super+Ctrl+V puts the window into
  the strip as usual. With `open-on-workspace` it floats on that workspace, in
  the background; with `open-fullscreen` it floats once it leaves fullscreen.
  `open-maximized` is ignored, and `default-column-width` waits until the
  window becomes a column.
- `open-on-workspace`: the name of a workspace, as in the
  [key of that name](#workspace-names). The window opens there in the
  background, as the last column, without focus and without switching
  workspace. The rule wins over the key. If no workspace has the name, none is
  created and the window opens as usual, whatever the key says.
- `open-on-output`: the connector name of an output, such as `DP-2`. The window
  opens as a column in that output's strip, which is its home, and takes focus
  there as usual; with `open-floating` it floats on that output. A name that
  is not connected, as well as a dialog or the launcher, is ignored. With
  `workspaces-only-on-primary` on, a window on a secondary output stays in
  that output's strip, whatever `open-on-workspace` says.

A rule needs at least one of these six settings. For example, this value
opens every mpv window fullscreen, except the one called "Playlist":

```
[{"app-id": <"mpv">, "open-fullscreen": <true>},
 {"app-id": <"mpv">, "title": <"Playlist">, "open-fullscreen": <false>}]
```

And this one opens every window with "Inbox" in its title on the workspace
named "Mail":

```
[{"title": <"/Inbox/">, "open-on-workspace": <"Mail">}]
```

And this one opens GNOME Calculator above the strip:

```
[{"app-id": <"org.gnome.Calculator">, "open-floating": <true>}]
```

Each setting comes from the last matching rule that sets it, as in niri: a
later rule with only `open-maximized` keeps an earlier rule's width. `<false>`
undoes an earlier `<true>`; unlike in niri, it does not stop a window that asks
to be maximized or fullscreen itself. A rule that is not valid is skipped and
logged.

The app id and title a window has when it opens decide, once: later renames
and rule changes leave open windows as they are. A window opened into an
existing column (`open-window-position` "below" or "above") takes that column's
width, so `open-maximized` does not widen it; `open-fullscreen` still applies.
Dialogs that float above the strip and the launcher follow no rule, and rules
apply only in scroll mode. A workspace you moved the window to before it had
opened, or one restored by the app's window session, wins over
`open-on-workspace`, which also leaves windows on all workspaces alone. So does
your own Super+Ctrl+V by then over `open-floating`.

The name at the window's first commit decides which output it opens on, once:
a window that joined a shared column leaves it, and one you moved to another
output before then stays there.

## Position in the strip

In scroll mode the top bar shows a position bar after Activities and the
workspace name, for the same purpose as PaperWM's window position bar: the
bright part is the part of the active workspace's strip in view, on a track for
the whole strip. Its tooltip and accessible name read "Column 2 of 4, showing
25–75% of the strip" (`G-SCROLL-POSITION`). It follows focus changes, swipes and
workspace switches, and shows from two columns on. The compositor reports where
the view is going (`Message::StripView`), so the bar moves at once and does not
draw the view's animation.

A mouse wheel over the top bar moves between the columns, as in PaperWM: a step
down focuses the column to the right and a step up the one to the left, stopping
at the strip's ends, and the view follows (`G-SCROLL-PANEL-WHEEL`). It needs no
key held and has no setting. Activities is left out, and panel items with a
scroll of their own, such as tray items, keep it. In the overview and in other
layouts it does nothing.

While Super is held in a strip navigation, a minimap under the top bar shows the
strip as a row of columns, as PaperWM's does: each as wide as its real one in
proportion, with the app icons of its windows, the selected column highlighted
and the part in view framed. It follows each step and goes as Super's release
commits or Escape cancels (`G-SCROLL-MINIMAP`). It is display only, and does not
show for fewer than two columns, in the overview or for the panel wheel.

## Gaps against niri 26.04

Audited on 2026-12-09 against niri v26.04 (`resources/default-config.kdl`,
`src/layout/scrolling.rs`, wiki) and `main` at `b116e1a`:

| Area | niri | Tuna Desktop scroll mode | Tracking |
| --- | --- | --- | --- |
| Touchpad | three fingers: view (sideways), workspaces (up/down); four: overview | same, with the differences above | [#1648](https://github.com/tuna-os/tuna-desktop/issues/1648) |
| Wheel | plain scrolling to the client; Mod+wheel binds | same | [#1652](https://github.com/tuna-os/tuna-desktop/issues/1652) |
| Column widths | Mod+R / Mod+Shift+R presets, Mod+F full width, Mod+Minus/Equal ±10%, Mod+Ctrl+F expand, double click on a side edge toggles full width | presets, Super+F, Super+Minus/Equal, Super+Ctrl+F, double click on a side edge toggles full width | done |
| Window heights | Mod+Ctrl+Shift+R presets, Mod+Ctrl+R reset, Mod+Shift+Minus/Equal, double-click edge resets | Super+Ctrl+Shift+R presets, Super+Ctrl+R reset, Super+Shift+Minus/Equal, pointer resize, double-click edge resets | done |
| Centering | Mod+C, Mod+Ctrl+C, `center-focused-column`, `always-center-single-column` | Super+C, Super+Ctrl+C, clamped to the strip's ends; `center-focused-column` as a setting that Super+Shift+C cycles, with a panel icon (`G-SCROLL-FOCUS-MODE`), and PaperWM's edge focus mode as its `edge` value (`G-SCROLL-FOCUS-EDGE`); a lone column is centered in every mode but `edge`, with no separate `always-center-single-column` setting (`G-SCROLL-LONE-CENTER`) | [#1671](https://github.com/tuna-os/tuna-desktop/issues/1671), [#2009](https://github.com/tuna-os/tuna-desktop/issues/2009) |
| Layout options | presets, default width, gaps, struts, focus-follows-mouse `max-scroll-amount` | presets, default width, gaps, struts (`strut-left`, `-right`, `-top`, `-bottom`; no negative values) and `focus-follows-mouse-max-scroll` (with GNOME's sloppy or mouse `focus-mode`; 0 by default) in `org.tuna.shell.strip` | done |
| Window rules | `window-rule`: width, floating, maximized, fullscreen, workspace, output and more | `window-rules` in `org.tuna.shell.strip`: default column width, maximized, fullscreen, floating, named workspace and named output by app id and title | [#2007](https://github.com/tuna-os/tuna-desktop/issues/2007) |
| Animations | `animations {}`: off, spring or easing per action, `slowdown` | off, spring or easing for workspace switches, view movement, window movement, window resize, window open and window close (GNOME's effects by default), with niri's named curves and `cubic-bezier`, plus PaperWM's `animation-time` and `drift-speed` (`G-SCROLL-DRIFT`), in `org.tuna.shell.strip` | done |
| Windowed fullscreen | `toggle-windowed-fullscreen` | Super+Ctrl+Shift+F keeps the column and tells its client it is fullscreen (`G-SCROLL-WINDOWED-FULLSCREEN`) | done |
| Consume / expel | Mod+[ / Mod+], Mod+, / Mod+. | same | done |
| Focus and move | Mod+arrows, Mod+Ctrl+arrows move, Mod+Home/End, Mod+Ctrl+Home/End move | same, but focused when Super is released and Escape cancels (PaperWM); Shift+arrows move too | by design |
| Tabbed columns | Mod+W, Up/Down switch tabs | Super+W toggles; Super+Up/Down or a click on the indicator switch tabs; no `default-column-display` or `tab-indicator` options | [#1667](https://github.com/tuna-os/tuna-desktop/issues/1667) |
| Floating | floating layer, Mod+V toggle, dialogs float | Super+Ctrl+V or the window menu, Super+Ctrl+Shift+V switches focus, dialogs float (`G-SCROLL-FLOAT`), `open-floating` in [window rules](#window-rules) | [#1493](https://github.com/tuna-os/tuna-desktop/issues/1493), [#1668](https://github.com/tuna-os/tuna-desktop/issues/1668) |
| Fullscreen / maximize | fullscreen column, maximize to edges | fullscreen covers output and restores the column; maximize requests and Super+Up make a full-width column (gaps kept) and unmaximize restores its width; no gapless maximize to edges | [#1670](https://github.com/tuna-os/tuna-desktop/issues/1670) |
| Workspaces | per-workspace view, per-output layout, vertical | per-workspace view (ledger row P-WM-17); vertical slide ([ADR 0016](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0016-scroll-mode-vertical-workspaces.md), `G-SCROLL-VERTICAL-SLIDE`); strip on every output, a secondary one on every workspace while `workspaces-only-on-primary` is on, a vertical desktop swipe takes niri's 300 units; names from GNOME's `workspace-names`, the active one in the panel, kept while empty with `keep-named-workspaces`, apps opened on them with `open-on-workspace`, their own desktop picture with `workspace-backgrounds`, a directory that programs start in with `workspace-directories`, and the top bar hidden on them with `workspaces-without-top-bar` (see [Workspace names](#workspace-names)) | [#1669](https://github.com/tuna-os/tuna-desktop/issues/1669), [#2006](https://github.com/tuna-os/tuna-desktop/issues/2006) |
| Monitors | Mod+Shift+arrows focus, Mod+Shift+Ctrl+arrows move the column | Super+Shift+arrows focus on an axis with another monitor, Super+Shift+Ctrl+arrows move the column ([Multiple monitors](#multiple-monitors)) | [#2005](https://github.com/tuna-os/tuna-desktop/issues/2005) |
| Interactive move | window leaves the layout, configurable 300px insert hint, right click or touch second-tap floats, touch Mod+drag scrolls, DnD edge scroll and hover activation | leaves the layout after 8px, without niri's longer start distance and rubber band (`move-leaves-layout` off keeps its slot); 300px insert hint that can be turned off, edge scroll for its own move and client DnD; client DnD hover activates windows; touch Mod+drag scrolls sideways or moves; a right click or a touch second-tap toggles between the strip and the floating layer (`G-SCROLL-FLOAT`, `G-SCROLL-TOUCH-FLOAT`) | [#1672](https://github.com/tuna-os/tuna-desktop/issues/1672) |
| Overview | zoomed-out workspaces, stacked vertically | GNOME's overview, with the workspace cards and thumbnails in a column (see [Overview](#overview)), a vertical workspace swipe, a vertical switcher popup and working up/down workspace keys; the window picker's one row of previews pans with a sideways wheel or two-finger scroll, as niri scrolls the hovered workspace's columns, but not yet with a sideways touchpad swipe | [#2004](https://github.com/tuna-os/tuna-desktop/issues/2004) |

### Overview

In scroll mode the overview stacks workspaces as niri does: the previous
workspace peeks in above the active one and the next below. From three
workspaces on, the thumbnails stand in a column beside the active card, on
the right, or on the left in a right-to-left locale. Dropping a window on a
thumbnail, on a neighbouring card or between two thumbnails works as in
GNOME's row. The other layouts keep that row, with the same workspaces in
the same order. The app grid keeps its row of small cards in every layout:
there is only room for one row above the icons.

A three-finger up or down swipe moves the column with the fingers
(`workspace-swipe-fingers`; see [Touchpad swipes](#touchpad-swipes)). A
sideways swipe does not move the row of previews, where niri scrolls the
hovered workspace's columns; a sideways wheel or two-finger scroll does, as
described below.

A vertical mouse wheel or two-finger scroll over the window picker, away from
the dash, steps the column one workspace per wheel click, or per 60 pixels of
touchpad scroll, no faster than every 150 ms. The windows stay where they are
in their cards. The active card lays its previews out in one row, left to
right in the strip's column order, however many windows it holds, instead of
GNOME's adaptive spread in the order of opening. A preview is drawn no
narrower than a fifth of the card: a row that is wider than the card runs past
it, is clipped to the card, and pans sideways, as niri scrolls a workspace's
row. A sideways mouse wheel click or 60 pixels of sideways touchpad scroll over
the window picker, away from the dash, pans it one column, no faster than every
150 ms, and the preview that comes to the middle of the card is the selected
one. A scroll that is more sideways than vertical never steps the workspaces.
The row rests at its left end, and the ends of the pan are clamped to it. The
keyboard's selection does not pan the row yet. A preview that the card cuts off
is not published to the shell, so its chrome and click targets never reach into
the neighbouring cards; the compositor still hovers and activates its visible part
(`G-SCROLL-OVERVIEW-ORDER`, [#3513](https://github.com/tuna-os/tuna-desktop/issues/3513),
[#4159](https://github.com/tuna-os/tuna-desktop/issues/4159)).

Changing the layout while the overview is open re-arranges it at once,
without an animation, and keeps the workspaces' order and windows
(`G-SCROLL-WS-VERTICAL`). The workspace switcher popup is a column too in
scroll mode, the first workspace on top. Runa also stands it in the middle of the
monitor's right edge, left in a right-to-left locale, where the thumbnails are
([#3992](https://github.com/tuna-os/tuna-desktop/issues/3992)); the deprecated GTK
shell keeps it at the bottom centre. The Activities dots stay a row in
every layout: they sit in the top bar, which is one row high, so a column
does not fit.

To reproduce without compiling a local GTK shell:

```sh
scripts/tuna-niri-reference --out /tmp/fresh-niri-reference
scripts/tuna-niri-compare --candidate /tmp/extracted-tuna-package --out /tmp/fresh-niri-pair
```

The candidate directory must contain `usr/bin/tuna-compositor` and
`usr/bin/tuna-shell-gtk`. CI extracts its current Arch package, captures
both compositors, checks endpoint geometry/content and records timing and
pixel reports in the `niri-parity` artifact. The broader interactions remain
in `gtk-shell`; both jobs must pass before the comparison change is merged.

### Binds outside the layout

niri binds Super+Shift+P to `power-off-monitors`. Tuna Desktop has the
action, in every layout, but leaves it unbound as GNOME 51 has no such key.
To bind it as niri does:

```sh
gsettings set org.tuna.shell.keybindings power-off-monitors "['<Shift><Super>p']"
```

The displays turn back on with the next key press, click, scroll, touch or
pointer motion.

niri's screencast target switching (`set-dynamic-cast-window`,
`set-dynamic-cast-monitor` and `clear-dynamic-cast-target`) is not
implemented. It is declined for now on consent grounds: the share dialog
cannot clearly tell the user that windows chosen later will be shown. See
[ADR 0021](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0021-dynamic-screencast-target.md).
