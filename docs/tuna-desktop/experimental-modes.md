---
sidebar_position: 26
title: "Experimental window modes"
---

Tuna Desktop has three window layouts. GNOME Shell 51 has only the
first.

| Mode | `org.tuna.shell.wm layout-mode` | Status |
| --- | --- | --- |
| Floating (GNOME 51) | `windowed` (default) | parity target |
| Scrolling (niri, PaperWM) | `scrolling` | shipped, see [niri-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity.md) |
| Mosaic (GNOME Design) | `mosaic` | experiment, first slice |

The Quick Settings "Window Layout" tile lists the three in its menu, whose
last item, *Window Layout Settings*, opens the scrolling layout's options
in the Extensions app (`tuna-extensions --extension=builtin:window-layout`).
Pressing the tile switches between Windowed and the last other layout,
scrolling until one was used. The shell keeps that layout in
`last-selected-layout-mode` (#2016).

`scrolling-tour-offer` and `mosaic-tour-offer` remember whether that
layout's tour was offered, and the answer (#2015).

The *Tuna Tour* teaches both layouts after the desktop itself. *Take Tour* in
the welcome dialog at first login starts it, and *Take the Tuna Tour* in the
keyboard shortcuts overlay (Super+?) does at any time. The card starts with
the desktop (the overview, all apps, notifications and calendar, Quick
Settings). It then offers the Scrolling tour, and after that the Mosaic tour;
either starts only when its offer is taken, so the tour never chains all 21
steps on its own. *Skip This Part*, on a part or on its offer, leaves it and
offers the next, *End Tour* or finishing the last part goes back to the layout you
started in; switching to another layout partway ends the tour there. A layout
whose part you reached does not offer its tour again.

The first time Scrolling or Mosaic is turned on while the session runs, from
the menu, the tile, Super+Shift+T or Settings, a small card offers that
layout's tour: *Take the tour* or *Skip*. Each offer is made once, and not at
all after you have started that tour yourself. Nothing is offered when the
layout is already on at login, while the session is locked or while the
welcome dialog is up; the offer then waits for a later switch. Locking or
leaving the offered layout closes the card without an answer. The card takes
the keyboard only when pressed, so its buttons cannot be reached by keyboard
alone; the menu items and the shortcuts overlay are the keyboard ways to the
tours.

*Take the Scrolling Tour* in the same menu starts the Scrolling tour, and
turns Scrolling on if it is off. A small card at the screen's edge
(`crates/shell-gtk/src/layout_tour_window.rs`) asks for one action at a
time, with the keys and swipes set now, and goes on when the compositor
reports the action done (`crates/compositor/src/layout_events.rs`, the
named feature `layout_event`). The step that moves a window to another
workspace counts only a practice window: the compositor names each window it
saw move (the named feature `layout_window_moved`), and removing or inserting
a workspace moves none.

The keyboard shortcuts overlay (Super+?) starts it too, with *Take the
Scrolling Tour* at its foot: click it, or press Shift+Tab from the search and
then Enter. The overlay closes first. *Take the Mosaic Tour* beside it starts
Mosaic's (Shift+Tab twice). Both buttons stay up through any search.

The tour practises on windows of its own, *Practice Window 1* and *Practice
Window 2*, which it opens on an empty workspace. Opening them and switching
there advance no step. They belong to no app, so while the tour runs
Super+Enter on one (or on the practice workspace with nothing focused) opens
another practice window. Starting the tour over stays on a practice window
of the current workspace, else goes to one, and opens new ones when all were
closed. However the tour ends, it closes its practice windows and no
other window, and goes back to the workspace and window you were on; if the
session locks, the return waits for the unlock. When every workspace holds a
window (a fixed number of workspaces, all in use), the tour runs on your open
windows instead, and its card says so. If the shell restarts, the practice
windows close with it and you stay on the workspace you are on.

*Skip* and locking the session close the card and go back to the layout
before the tour (Scrolling stays on when you had turned it on yourself); leaving Scrolling, for example with Super+Shift+T, closes
it and keeps the layout chosen.

In Runa, doing the last step turns the card into one that says the tour is
complete and which layout is now on, until *Done* closes it. It says the
previous layout was restored when the tour had turned its layout on. *Skip*,
*End Tour*, locking and leaving the layout before the last step show no such
card, nor does the Scrolling part of the whole tour, which goes straight to
the Mosaic offer. Switching layouts or starting a tour closes it. The GTK
fallback shell closes the card instead.

*Take the Mosaic Tour*, beside it in the menu, does the same for Mosaic in
five steps: open a window, close one, open windows until one does not fit,
drag one and let go, and turn Mosaic off. Super+Return opens windows while it
runs. The drag step takes a pointer or a finger, or by keyboard: focus a tiled
window with Super+Ctrl and an arrow key, then swap it with Super+Ctrl+Shift and
an arrow key. If the window that did not fit took you to another workspace, go
back before that with Super+Page Up.

Super+Shift+T switches to scrolling, and from it back to the layout before
it, which can be Mosaic. The compositor keeps that layout in
`previous-layout-mode`. Both keys work after a new login too.

`layout-mode` replaced two keys, `org.tuna.shell.strip enabled` and
`org.tuna.shell.mosaic enabled` (#2039). When the compositor starts it
moves a value the user set in either to `layout-mode`, then resets the old
keys. If both were on the layout is `scrolling`, which took precedence,
and Mosaic is the layout to go back to. A `layout-mode` already set wins.
The schemas `org.tuna.shell.strip.deprecated` and
`org.tuna.shell.mosaic.deprecated` exist only for this.

## Mosaic

Choose *Mosaic* in the Window Layout tile's menu, or:

```sh
gsettings set org.tuna.shell.wm layout-mode mosaic
```

The Window Layout menu's *Take the Mosaic Tour* walks through it (#2015); the
compositor reports what its steps wait for as the named feature `mosaic_event`
(`crates/compositor/src/mosaic_events.rs`).

The compositor reads the key live. Going back to `windowed` leaves every
window where it is, floating.

### Overflow policy

`org.tuna.shell.mosaic overflow` says what happens to a window that does
not fit. It is read live too.

```sh
gsettings set org.tuna.shell.mosaic overflow new-workspace
```

| Value | Rule |
| --- | --- |
| `transient` (default) | The 2026-12-03 mockup. The window floats centred above the tiled ones. A maximized or fullscreen window covers them, on the same workspace. |
| `new-workspace` | The 2023 rule. The window moves alone to a new workspace right after its own. So does a window that is maximized or fullscreen. |

Under `new-workspace`:

- A window moves once it has not fitted, or has been maximized or
  fullscreen, for 200 ms, as in MosaicWM. A shorter change moves nothing.
- It returns, after the same 200 ms, when it is restored and every window
  fits on its old workspace with it, shrunk if need be.
- Its dialogs move with it. The view follows a window that has the focus,
  and stays put for one that does not.
- A window that is alone on its workspace stays there, whatever its size.
- It stays for good if its old workspace is gone, or if the user moves it
  to another workspace. Changing the policy, or turning Mosaic off, also
  leaves every window where it is.
- With a fixed number of workspaces there is no new one to make, so the
  `transient` rule applies.
- Nothing moves during a pointer grab, in the overview or behind the lock
  screen.

### Floating a window

A window can be taken out of the tiling, to float above it, as on the
classic floating layer of the 2023 design. Choose *Float Above Mosaic* in
its window menu (right click the header bar, or Alt+Space), or bind the
key, which has no default:

```sh
gsettings set org.tuna.shell.keybindings toggle-mosaic-float "['<Super>F6']"
```

The same action tiles the window again.

- A floated window gets its own size back if Mosaic had shrunk it, moving
  with its dialogs as far as it must to stay in its output's work area. It
  then stays where the user puts it, at the size the user gives it, and the
  others are laid out as if it were not there.
- It stays above the tiled windows and the overflowing window in front, even
  when one of them has the focus. The small miniatures of stashed windows
  are painted and picked above every window, floated ones included, so they
  stay reachable. A window that is maximized or made fullscreen while it, or
  one of its dialogs, has the focus covers it.
- Tiled again, it takes its old place in the window order.
- `new-workspace` never moves it, and does not count it when deciding
  whether another window is alone on its workspace.
- A maximized, fullscreen or edge-tiled window cannot be toggled, and its
  menu row is greyed out. Dialogs already float.
- The choice lasts until the window closes.
- The state file's `mosaic` object lists the floated windows in `floated`.

### What GNOME designed

- **Rethinking Window Management** (Tobias Bernard and Allan Day,
  2023-07-26,
  [https://blogs.gnome.org/tbernard/2023/07/26/rethinking-window-management/](https://blogs.gnome.org/tbernard/2023/07/26/rethinking-window-management/)).
  - A new window opens at a size that suits its app.
  - Existing windows move aside to make room.
  - The user can tile windows by dragging one onto another or into free
    space.
  - A window that does not fit, for example one that wants to be
    maximized, moves to its own workspace.
  - Classic floating windows sit on a layer above the mosaic.
  - Apps would provide size metadata: a maximum useful size and an ideal
    size range.
- **GNOME Design mockups.** The `mosaic/` mockups in os-mockups and the
  whiteboards date from 2023-07. The 2026-12-03 mockup, "Mosaic: Transient
  Windows", changes the overflow rule: a window that does not fit opens as
  a *transient* window. A transient window floats above the tiled windows
  while it has focus, or is scaled down and stashed at a screen edge.
  Dragging it onto a tiled window swaps them, and the tiled window becomes
  transient. Only one transient window can be in the foreground.
- **mutter!5520.** The design brief cites this GNOME-side proposal for
  preferred window widths. Tuna has not reviewed it yet: GNOME's GitLab
  refuses automated fetches.
- **MosaicWM**
  ([https://github.com/CleoMenezesJr/MosaicWM](https://github.com/CleoMenezesJr/MosaicWM), GPL-2.0-or-later). This
  GNOME Shell extension packs windows into centred shelves (rows or
  columns). It searches window orders and shelf splits within a time
  budget, and scores candidates by density, centring and position
  stability. Tuna reimplements the shelf idea in Rust. It copies no
  extension code.

Tuna follows the 2026-12 transient rule by default. The 2023 rule, moving
the window to a new workspace, is a [setting](#overflow-policy).

### The layout algorithm

The layout is a pure function,
`crates/compositor/src/mosaic_layout.rs`. Its inputs are the work area
and the windows, in order, with the size each one wants and its recency
rank. The result
depends on those inputs alone.

1. **Order.** Windows are laid out in a fixed order: open order, until
   the user's [drags](#drag-to-rearrange) change it.
2. **Candidates.** Each candidate cuts that order into consecutive
   *shelves*. Shelves can run as rows (stacked top to bottom) or as
   columns (side by side).
   - Up to ten windows, every cut is tried: 2^(n-1) per orientation.
   - Above ten, only even cuts into k shelves are tried.
3. **Fit.** A candidate fits if every shelf fits the work area along its
   axis and the shelves together fit across it. There is an 8 px gap
   between windows and at the edges, as in MosaicWM.
4. **Centring.**
   - Each shelf is centred along its axis.
   - The block of shelves is centred across.
   - Each window is centred within its shelf's depth.
   - Windows are placed at their size for the current *shrink* (below).
5. **Choice.** The fitting candidate with the smallest *spread* wins.
   Spread is the largest distance between two window centres, with each
   axis measured as a fraction of the work area. This is MosaicWM's
   density score. On a tie, the first candidate found wins: rows come
   before columns, and fewer shelves before more.
6. **Shrink before overflowing** (#1720). When a joining window does not
   fit at everyone's own size, windows shrink toward their minimum, the
   least recently used first (#2037). Each window has a recency rank; a
   rank starts to shrink only when every less recent one is at its
   minimum, and windows of equal rank shrink together. Each size is
   `min + (own - min) × shrink / 1000`, with `shrink` in steps of 50, and
   the fewest steps that fit win (a binary search: fitting only gets
   easier as windows shrink). The minimum is the
   client's, but at least 360×240 (GNOME's HIG treats 360 px as the
   narrowest useful width) and never above the window's own size.
   Fixed-size windows (xdg minimum equal to maximum) never shrink. When a
   window closes, the layout starts again from own sizes, so the rest
   grow back.
7. **Reorder before overflowing** (#1721). Windows join in the order of
   step 1. When a joining window does not fit in that order, the
   windows already in are tried in other orders: every permutation up to
   five windows, else the area-descending and height-descending orders.
   The fewest shrink steps win, then the arrangement that moves the fewest
   current rectangles, then the least total movement; the order of step 1
   breaks remaining ties.
8. **Overflow.** A window that still does not fit, even with everyone at
   their minimum and in any tried order, overflows, and the next one is
   tried. So the last window in the order overflows first (the newest,
   unless the user rearranged them), and one large window never
   pushes out a newer, smaller one that fits.
   - The windows that stay do not move when a window overflows.
   - A single window larger than the work area also overflows.

Why this design:

- **Determinism.** The result depends only on its inputs. MosaicWM's wall
  clock budget and stability heuristics can make the same windows land
  differently.
- **Testability.** The unit tests compare exact rectangles. One test
  checks 400 seeded random inputs against `mosaic_layout::validate`: no
  overlap, inside the work area, sizes kept. It also checks that an
  overflowing window does not fit beside the kept windows before it in
  their open order.
- **Stability without history.** Two things keep windows from jumping
  around. The open order breaks ties, and an overflowing window never moves
  the others. A reordering is taken only when the given order overflows,
  and then it moves the fewest windows.
- **Cost.** Ten windows give 1024 candidates. Each candidate is O(n²) to
  score, and the layout reruns only when its inputs change.

### How the compositor uses it

The code is in `crates/compositor/src/windows/mosaic.rs`. It hooks in at
one point: `WindowManager::reconcile` calls `refresh_mosaic` once per
loop iteration.

Mosaic arranges the active workspace's windows that are:

- floating;
- placed (the first commit has arrived);
- not minimized;
- alive;
- not transient for a parent;
- not [floated by the user](#floating-a-window).

Maximized, tiled and fullscreen windows are left alone, and so are
dialogs. A dialog keeps floating over its parent: when Mosaic moves the
parent, its dialogs move with it. Each window's size is the size it last
committed.

Each output is laid out separately: its own work area, window order and
overflow, for the windows lying mostly on it. A window moved to another
output becomes the newest there. A maximized or fullscreen window holds
only its own output's layout. When an output is unplugged its windows join
the layout of the output they move to, in the order they had. Plugged back
in, it gets its windows, their order and the overflowing window that was
in front back. Workspaces are not per output: under GNOME's default
`workspaces-only-on-primary`, windows on the other outputs are on every
workspace, so `new-workspace` moves none of them and their overflow floats
as under `transient`. With workspaces spanning all outputs it applies on
each one.

The layout reruns when any of these changes:

- the set of windows;
- a window's size;
- the active workspace;
- the output's work area.

Recency is the focus history; using a dialog counts as using its parent,
and windows never focused come last. Focus alone does not resize anything,
so a click never resizes a window under the pointer: the ranks are read
again when the set of windows, their order or one of their sizes changes.

Moves and resizes are animated with scroll mode's springs
(`crate::animation::ColumnSpring`, #2035). A window's geometry and its
configure are at the target at once; only where it is drawn trails behind,
scaled until it lands. Pointer, touch and pen input and popups go by where
the window is drawn, and a held button, finger or pen follows its surface.

- When a window opens, closes, changes size or overflows, or two change
  places, the windows already in the mosaic spring to their new places. A
  target that changes on the way is followed from where the window is drawn.
- A window that joins (opened, or restored from minimized) appears in its
  place.
- A window that goes into the stash (below) appears in its slot. One that
  comes forward springs from its miniature.
- A dialog moves with its parent.
- A window grabbed to be moved or resized lands at its target, as does one
  that is hidden on its way.
- Under Reduced Motion, or with `enable-animations` off, windows snap.

A window is centred over the work area when it starts to overflow. The
focused overflowing window (else the last one in front, else the newest)
is the transient in front. The others are drawn scaled into about-256 px
slots along the bottom edge in open order; clicking or focusing one brings
it to the front and stashes the previous transient. Where focus follows the
pointer (`focus-mode` `sloppy` or `mouse`), pointing at a miniature is not
enough: the swap would put the other one under the pointer, and so on.

A slot is presentation only. It decides where the window is drawn and
takes pointer, touch and tablet input, which is mapped back to the
full-size surface. The window's geometry, which `rect` in the state file
reports, stays full size at its normal place, so it shows there as soon as
nothing scales it: when it comes to the front, when it is focused over a
maximized window, or when Mosaic is turned off.

A miniature only comes forward:

- Focusing a dialog of a stashed window, or clicking a miniature blocked by
  a modal dialog, brings the window forward with its dialog. Until then its
  floating dialogs are hidden with it.
- Super+drag and Super+resize on a miniature bring it forward and grab
  nothing.
- It cannot lock or confine the pointer; a constraint its window held ends.
  A pointer warp lands on the matching point of the slot.

Animations start and end at the slot, never at the hidden full-size
rectangle: opening and closing the overview, minimizing (show desktop
included) and restoring, opening straight into the stash, closing, and
maximizing. In the overview itself a stashed window is previewed like any
other, and its hidden dialogs fade in with the overview.

Each workspace keeps its own arrangement. A workspace switch slides the
miniatures of both workspaces in their slots, and an overflowing window the
user moved is still there on the way back.

A window tiled to the left or right half takes that part of the work area:
the other windows are laid out in the other half, with the transient in
front, the stash slots, the drop preview, floated-window placement and the
`new-workspace` fit check (#3895). A quarter tile takes its whole half.
Untiling, minimizing or closing the tiled window gives the area back, and so
does minimizing the parent of a tiled dialog, which hides it. With both
halves taken the others use the whole work area, and may lie under the tiled
windows. A window wider than the free half (a transient that cannot
shrink that far, or a floated window at its own size) stays inside the work
area and reaches under the tile. So does a dialog that follows its parent
to or from that half. A dialog that is itself tiled, maximized or fullscreen
stays where it is when its parent moves, and takes its half like any other
window; restored, it is back over its parent.

Maximized and fullscreen windows hold the current layout until restored,
so windows behind them do not churn. The miniatures stay in their slots,
right below the covering window: they are there while it grows, shrinks or
is dragged off maximize. One focused over the covering window shows there
at full size until that window is on top again, or for good if it is
[floated](#floating-a-window) there.

Turned off, Mosaic gives the windows it shrank their own sizes back and
leaves them where they are, moved only as far as needed to lie inside
their output's work area (one larger than it goes to its top left corner).

From the keyboard (#2034), Super+Ctrl+arrows focus the neighbouring
window: the next one on the same shelf, or the nearest one of the next
shelf. With Shift the focused window swaps places with that neighbour in
the layout order, and the mosaic is laid out again. Nothing happens at the
edge, while a maximized or fullscreen window covers the mosaic, or when
the sizes do not let the window move that way with every tiled window
still tiled. From an overflowing window the arrows focus the nearest tiled
window that way; Alt+Tab goes back to it. Where focus follows the pointer,
the window keeps the focus after either chord until the pointer moves. With
Mosaic off, in scroll mode and in the overview the keys are not taken, and a
binding the user gives the same keys in the shell wins. The nested proof
checks the chords as `G-MOSAIC-KEYS`. A swap is stored as a drop is (see
below), checked as `G-MOSAIC-KEYS-SAVED`; a focus move or a refused swap
stores nothing.

Moves and resizes are animated with scroll mode's springs (#2035), unless
Reduced Motion is on or `enable-animations` is off.

While the user moves or resizes a window with the pointer, Mosaic waits.
When the grab ends it arranges again, and a resized window is laid out at
its new size.

#### Drag to rearrange

A tiled window dropped with the pointer over another tiled window's slot
takes that slot in the order; the windows between the two move up to close
the gap (#2033). It goes back into its place when the new order would make a
tiled window overflow. A drop on a screen edge still tiles or maximizes the
window.

Dropped in free space, with the pointer in the work area but over no slot and
no miniature, a tiled window takes the place in the order nearest the pointer:

- on the nearest shelf, not counting the dragged window;
- there, ahead of the first window whose centre is past the pointer, else at
  the shelf's end.

The layout still cuts the order into shelves itself, so the window need not
land right under the pointer. It goes back when the nearest place is the one
it has, or when the pointer moved 8 px or less. Only tiled windows are placed
this way. The transient in front stays where it is dropped, and so does a
window [floated above the mosaic](#floating-a-window): its toggle tiles it
again.

A drop can also swap a tiled window with a transient one, as in the 2026-12
mockup. The tiled window becomes the transient in front, centred over the
work area:

- drop the transient in front with the pointer over a tiled window's slot;
- or drop a tiled window with the pointer over a miniature. The miniature is
  painted on top, so it counts rather than any slot under it, the window's
  own included.

A swap is refused, and shows no preview, when:

- the transient would not fit, or another tiled window would overflow;
- the pointer moved 8 px or less from where the drag began: the transient
  lies over the tiled windows, so a click or a nudge must not swap;
- the overflow policy is `new-workspace`, where the transient is about to
  leave.

A transient whose drop swaps nothing, on a miniature for example, stays where
it is dropped. A tiled window dropped over the full-size transient in front
is not a swap: the slot under the pointer decides.

While the window is held where a drop would change the order, the tile
preview, the one screen edges use, shows the rectangle it will land at in the
new layout. That can differ from the slot, as sizes differ and the layout is
centred again. A drop that would leave the order alone shows no preview.

Only letting go of a pointer or touch move over a slot or miniature in sight,
or over free space, counts as a drop. These leave the order alone:

- a snapping (Shift) move, whose release is ignored as it is at a screen
  edge;
- a click that ends a keyboard move (Alt+F7), and a touch the device cancels;
- a slot whose window closed or was minimized during the drag, or that a
  maximized or fullscreen window covers;
- a launcher (`org.tuna.shell.launcher app-ids`), which is never tiled.

`org.gnome.mutter edge-tiling` is about screen edges: with it off, drops
still reorder and swap, and show their preview.

The order is kept by app id, one entry per window, in
`$XDG_STATE_HOME/tuna/mosaic-order.json` (at most 64 entries). When a
window of a remembered app opens, in this session or a later one, it takes
a free place of that app in the order: one whose window closed, or that has
not reopened yet. A minimized or maximized window keeps its place. Windows on
other workspaces and outputs do not use up the places here. Every other window
joins at the end. Nothing is stored until a drop changes the order or the user
swaps two windows from the keyboard (#2298).

#### Logs and state

The compositor logs each layout as `tuna-compositor: mosaic layout ...`. Under
`TUNA_COMPOSITOR_STATE`, the state file has a `mosaic` object with
`enabled` (also true while scrolling, if Mosaic is the layout before it),
`active`, `work_area`, `tiled`, `overflow`, `front` and `stash` (each
stashed window's id, slot and scale), with
`overflow_policy` and `moved` (each window `new-workspace` moved, and the
workspace it returns to). `drawn` maps the id of each window still
springing to the `[x, y, w, h]` it is drawn at, and is empty when all are at
rest; `spring_frames` counts the frames that left a spring running. The
layout fields there are the primary output's; `outputs` has the same ones
for every output, by name.

### Proofs

- **Unit tests.**
  - `cargo test -p tuna-compositor --lib mosaic_layout`: the
    algorithm, shrinking by recency, overflow, re-layout, drops and
    determinism.
  - `cargo test -p tuna-compositor --test windows mosaic`: the window
    manager moves real Wayland toplevels to the layout, floats the
    overflow window, and does nothing in scroll mode. Dialogs move with
    their parent. Windows spring on open, close, resize and overflow, with
    input and popups following, and snap without motion.
    Two outputs are laid out separately, through hotplug and
    a change of primary; CI's `desktop-proofs` job records those tests as
    `G-MOSAIC-OUTPUTS` and `G-MOSAIC-HOTPLUG`, and the one for shrinking
    the least recently used window first as `G-MOSAIC-LRU`. Both
    overflow policies are covered, with the 200 ms debounce, the way back
    and renumbered workspaces. Stashed windows keep their normal geometry
    and take input only in their slot. A tiled window dropped on another's
    slot takes it, lands where the preview showed, and that order, like a
    keyboard swap's, survives a relaunch. So does one dropped in free space,
    where a floated window and the transient in front just stay. Swaps with the transient in front
    and with a miniature land at their preview too, a swapped order survives a
    relaunch, and refused swaps change nothing. The overview glides miniatures
    between their slot and preview.
  - `cargo test -p tuna-compositor --lib mosaic_`: drawn frames, where
    surfaceless EGL is available: a miniature minimizes, restores, opens,
    closes and maximizes from its slot.
  - `cargo test -p tuna-compositor --test input_protocols mosaic`: a
    miniature holds no pointer constraint, and a pointer warp lands on the
    matching point of its slot.
  - `cargo test -p tuna-compositor --test touch_events mosaic`: a touch on
    a stashed window's miniature lands at the matching client point.
- **Nested proof.**
  `scripts/tuna-mosaic-proof --bin-dir target/debug --artifacts DIR`. It
  opens four libadwaita windows of different sizes, tiles one to the left
  half and back with Super+Left, then opens a fifth,
  fixed-size one that is too large. It drags a tiled window and the
  overflowing one, floats a window with the key, clicks a tiled window under
  it and tiles it again from the window menu, and closes two on the way. It
  drops a tiled window on another's slot, where the preview showed it would
  land, and relaunches it, then swaps it from the keyboard and relaunches it
  again. It drops the first window of a row in the free space beyond the last.
  With three windows of which one fits, it drops the transient on the
  tiled one, then the tiled one on a miniature. Then it opens the evaluation's
  eight windows (one fixed-size), which all tile shrunk, and closes five so the
  rest grow back, then opens the four windows of #1721 forward and in
  reverse, and turns Mosaic off with a shrunk window open. Last, it
  sets `overflow` to `new-workspace`: a window that does
  not fit, then a maximized and a fullscreen one, each go to their own
  workspace and come back. It starts from a profile with both old
  `enabled` keys on. It records `G-MOSAIC-MIGRATE`, `G-MOSAIC-SETTING`, `G-MOSAIC-ARRANGE`, `G-MOSAIC-EDGE-TILE`,
  `G-MOSAIC-OVERFLOW`, `G-MOSAIC-DRAG`, `G-MOSAIC-FLOAT`, `G-MOSAIC-RELAYOUT`,
  `G-MOSAIC-REORDER`, `G-MOSAIC-KEYS-SAVED`, `G-MOSAIC-DROP-PREVIEW`,
  `G-MOSAIC-FREE-SPACE`, `G-MOSAIC-SWAP`,
  `G-MOSAIC-SHRINK`, `G-MOSAIC-GROW`, `G-MOSAIC-ORDER`,
  `G-MOSAIC-NEW-WORKSPACE`, `G-MOSAIC-OFF` and `G-MOSAIC-COVER-WORKSPACE` in
  `assertions.txt`. CI runs it in the `gtk-shell` job beside the
  window-lifecycle proof.
  It also opens a stand-in for Quickcast's webcam bubble, an overlay window
  (`org.tuna.shell.scratch overlay-windows`), in Mosaic and in scroll mode, and
  records `G-OVERLAY-MOSAIC`, `G-OVERLAY-SCROLL` and `G-OVERLAY-SETTING`.
  The script's header docstring explains every gate, `G-MOSAIC-STASH` and
  `G-MOSAIC-FREEZE` included.

  For the springs it then closes one of two tiled windows with animations
  on, under Reduced Motion, and with `enable-animations` off, and records
  `G-MOSAIC-ANIMATE` and `G-MOSAIC-MOTION-OFF`. It freezes animation time
  for each close (`TUNA_ANIMATION_CLOCK`, see the
  [animation clock](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/parity-and-performance.md#animation-clock-and-motion-policy)), so a slow
  machine cannot miss the spring.

### Limits of the first slice

- Under `new-workspace`, dropping does not swap a window that does not fit
  with a tiled one.
- When the windows tile only in an order other than theirs (step 7 above),
  the slots do not follow the order, so a drop may not land where it was
  aimed.
- Dropping a tiled window on a slot of another output does not take that
  slot: the window joins that output's layout as the newest.
- Several outputs are proven on synthetic outputs only, not yet in a live
  session.
- Reordering is a search over at most 120 orders (five windows) or two
  heuristic orders (more), so a tiling that needs an order outside it
  still overflows.
- Shrinking knows only a window's minimum, not the width range its app
  prefers (mutter!5520).

### Next slices

1. **Lone oversized windows.** Maximize a window that is too large for a
   workspace of its own.
2. **Smarter shrinking.** The least recently used windows already shrink
   first. Use the app's preferred width range (mutter!5520) too, once it
   settles.
3. **Workspaces per monitor.** Pair the per-output layouts with a
   workspace set for each output.
4. **WindowManager split.** Move Mosaic onto the layout seam that #649
   creates.

Tracking issue: #1685. Findings go back to GNOME Design, as the Design
Dreams post asks.
