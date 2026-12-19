---
sidebar_position: 40
title: "niri parity"
---

## Turning it on

Open Quick Settings and turn on **Scrolling**, or press **Super+Shift+T**.
Every window in the session joins one strip of columns. Do the same again
to go back to floating, and each window returns to its floating size and
position. Both write `org.tuna.shell.strip enabled`, so the choice is
kept across logins; `gsettings set org.tuna.shell.strip enabled true`
works too. The mode applies to the whole session, not to one workspace.

The focused column is marked as PaperWM marks it: a translucent rounded
rectangle in the accent colour, 10px outside the window and behind it,
with a soft edge. It springs to a newly focused column, jumps under
reduced motion and turns opaque under high contrast. Columns keep
libadwaita's rounded corners and shadows, as niri's default
configuration does (no tiled states, unlike `prefer-no-csd`).
`org.tuna.shell.strip focus-indicator` picks `paperwm` (the default),
`ring` (niri's 4px #7fc8ff ring) or `none` (#1497).

In the strip:

| Keys | Action |
| --- | --- |
| Super+= / Super+- | Grow or shrink the focused column by a tenth of the work area (PaperWM) |
| Super+Shift+= / Super+Shift+- | The same for the height of a window in a shared column |
| Super+R / Super+Alt+R | Step the focused column through 1/3, 1/2 and 2/3 of the work area |
| Super+Shift+R / Super+Alt+Shift+R | Step a shared column's window through those heights |
| Super+Left / Super+Right, Super+, / Super+. | Focus the column to the left or right |
| Super+Shift or Super+Ctrl with those | Move the focused column |
| Super+Home / Super+End | Focus the first or last column |
| Super+I / Super+O | Take the next column's top window into this column / send this column's bottom window out to the right (Super+Shift+O: the focused window) |
| Super+[ / Super+] | Slide the view without moving focus (PaperWM drift) |
| Super+Shift+[ / Super+Shift+] | Join the column on that side, or leave a shared column for a new one |
| Super+Ctrl+Up / Super+Ctrl+Down | Move the window within its column |
| Super+Shift+F | Fullscreen |
| Super+Backspace | Close the window |
| Super+Up / Super+Down | Focus the window above or below in a shared column (with Shift: move it) |
| Super+wheel right / left, Super+Shift+wheel down / up | Focus the column to the right or left (niri's default wheel binds) |
| Super+wheel down / up | Focus the next or previous workspace, at most once per 150 ms (niri's `cooldown-ms=150`) |
| Super+F | Give the focused column the full work-area width, or its width back (niri `maximize-column`) |
| Super+C | Center the focused column, as far as the strip's ends allow (niri `center-column`) |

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
  toward the swipe. The view springs to that point from where the fingers
  left it, starting at their velocity.
- An up or down swipe switches workspaces: fingers up with natural scrolling
  goes to the next one.
- Four or more fingers keep GNOME's gestures, so four fingers up opens the
  overview, as niri's four-finger swipe does.

The floating layout, the overview and the lock screen keep GNOME 51's
gestures unchanged. `gsettings set org.tuna.shell.strip touchpad-swipe gnome`
keeps them in scroll mode too. niri itself has no option for its touchpad
swipes.

Differences: while the fingers are down the view stops at the strip's ends,
where niri lets it run past and snaps back. A swipe that fits the
strip on screen snaps to its start only. Workspaces still slide sideways and
use GNOME's 400 units per workspace where niri uses 300
([#1669](https://github.com/tuna-os/tuna-desktop/issues/1669)). In the
overview a three-finger sideways swipe moves GNOME's workspaces, where niri
scrolls the hovered workspace's columns.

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
explicit: maximize, fullscreen and edge
tiling keep a window in the strip; there is one strip using the primary
output area, rather than niri's independent layout on every output.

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
  (move to monitor) are only replaced in strip mode, inside a shared column,
  where forced strip membership already made them no-ops.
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
- An xdg resize, or the GNOME modifier resize (`mouse-button-modifier` with
  the middle button, or the right one under `resize-with-right-button`) on
  the pointer's outer third of a window (niri's Mod+right-drag,
  `resize_edges_under`), changes the column width from one side and a
  window's height from its top or bottom inside a shared column; the topmost
  window's top edge does nothing (`interactive_resize_update`). The strip
  keeps GNOME's modifier and buttons rather than niri's fixed Mod+RMB, so
  the two modes agree.

Remaining differences: a lone window stays full height (niri lets a vertical
resize shorten it, and has no reset bind here); the dragged window keeps its
slot until the drop instead of leaving the layout, so both sides of that slot
name it; drop bars are 8px rather than niri's 300px hint areas; dialogs cannot
be moved or resized by pointer in scroll mode and fixed-size windows without
a parent still take a column (niri floats both kinds and lets them be
dragged); interactive sizes floor at 120×80px; and there is no tabbed column
display
([#1667](https://github.com/tuna-os/tuna-desktop/issues/1667)), window height
presets or `Mod+Ctrl+R` height reset
([#1666](https://github.com/tuna-os/tuna-desktop/issues/1666)).

## Gaps against niri 26.04

Audited on 2026-12-09 against niri v26.04 (`resources/default-config.kdl`,
`src/layout/scrolling.rs`, wiki) and `main` at `b116e1a`:

| Area | niri | Tuna Desktop scroll mode | Tracking |
| --- | --- | --- | --- |
| Touchpad | three fingers: view (sideways), workspaces (up/down); four: overview | same, with the differences above | [#1648](https://github.com/tuna-os/tuna-desktop/issues/1648) |
| Wheel | plain scrolling to the client; Mod+wheel binds | same | [#1652](https://github.com/tuna-os/tuna-desktop/issues/1652) |
| Column widths | Mod+R / Mod+Shift+R presets, Mod+F full width, Mod+Minus/Equal ±10%, Mod+Ctrl+F expand | presets, Super+F; no ±10% or expand | [#1666](https://github.com/tuna-os/tuna-desktop/issues/1666) |
| Window heights | Mod+Ctrl+Shift+R presets, Mod+Ctrl+R reset, Mod+Shift+Minus/Equal, double-click edge resets | pointer resize only | [#1666](https://github.com/tuna-os/tuna-desktop/issues/1666) |
| Centering | Mod+C, Mod+Ctrl+C, `center-focused-column`, `always-center-single-column` | Super+C, clamped to the strip's ends; "never" only | [#1666](https://github.com/tuna-os/tuna-desktop/issues/1666), [#1671](https://github.com/tuna-os/tuna-desktop/issues/1671) |
| Layout options | presets, default width, gaps, struts, focus-follows-mouse `max-scroll-amount` | fixed at niri's defaults; GNOME's focus mode scrolls without a limit | [#1671](https://github.com/tuna-os/tuna-desktop/issues/1671) |
| Consume / expel | Mod+[ / Mod+], Mod+, / Mod+. | same | done |
| Focus and move | Mod+arrows, Mod+Ctrl+arrows move, Mod+Home/End | Super+arrows, Shift moves; Super+Home/End stay GNOME's workspace keys | by design |
| Tabbed columns | Mod+W | none | [#1667](https://github.com/tuna-os/tuna-desktop/issues/1667) |
| Floating | floating layer, Mod+V toggle, dialogs float | dialogs float with #1597; nothing else can | [#1493](https://github.com/tuna-os/tuna-desktop/issues/1493), [#1668](https://github.com/tuna-os/tuna-desktop/issues/1668) |
| Fullscreen / maximize | fullscreen column, maximize to edges | requests keep the column's width | [#1670](https://github.com/tuna-os/tuna-desktop/issues/1670) |
| Workspaces | per-workspace view, per-output layout, vertical | one shared view offset, primary output only, GNOME's horizontal slide | [#1669](https://github.com/tuna-os/tuna-desktop/issues/1669) |
| Interactive move | window leaves the layout, 300px insert hint, right click floats, DnD edge scroll | keeps its slot, 8px bars, edge scroll only for its own move | [#1672](https://github.com/tuna-os/tuna-desktop/issues/1672) |
| Overview | zoomed-out workspaces | GNOME's overview | by design |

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
