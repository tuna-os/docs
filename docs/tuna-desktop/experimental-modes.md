---
sidebar_position: 24
title: "experimental modes"
---

Tuna Desktop has three window layouts. GNOME Shell 51 has only the
first.

| Mode | Setting | Default | Status |
| --- | --- | --- | --- |
| Floating (GNOME 51) | none | on | parity target |
| Scrolling (niri, PaperWM) | `org.tuna.shell.strip enabled` | off | shipped, see [niri-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity.md) |
| Mosaic (GNOME Design) | `org.tuna.shell.mosaic enabled` | off | experiment, first slice |

Scrolling takes precedence. While `org.tuna.shell.strip enabled` is on,
Mosaic does nothing. It takes over again when scrolling is turned off.

## Mosaic

```sh
gsettings set org.tuna.shell.mosaic enabled true
```

The compositor reads the key live. Turning it off leaves every window
where it is, floating.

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

Tuna follows the 2026-12 transient rule. The 2023 rule, moving the window
to a new workspace, is listed under next slices.

### The layout algorithm

The layout is a pure function,
`crates/compositor/src/mosaic_layout.rs`. Its inputs are the work area
and the windows, in order, with the size each one wants. The result
depends on those inputs alone.

1. **Order.** Windows are laid out in a fixed order. For now this is open
   order. Later, the user's drags will set it.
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
   fit at everyone's own size, all windows shrink together toward their
   minimum. Each size is `min + (own - min) × shrink / 1000`, and the
   largest `shrink` in steps of 50 that fits wins (a binary search:
   fitting only gets easier as windows shrink). The minimum is the
   client's, but at least 360×240 (GNOME's HIG treats 360 px as the
   narrowest useful width) and never above the window's own size.
   Fixed-size windows (xdg minimum equal to maximum) never shrink. When a
   window closes, the layout starts again from 1000, so the rest grow
   back.
7. **Overflow.** Windows join in order, oldest first. A window that does
   not fit with the windows already in, even with everyone at their
   minimum, overflows, and the next one is tried. So the newest window overflows first, and one large window never
   pushes out a newer, smaller one that fits.
   - The windows that stay land exactly where they would be without the
     overflowing windows.
   - A single window larger than the work area also overflows.

Why this design:

- **Determinism.** The result depends only on its inputs. MosaicWM's wall
  clock budget and stability heuristics can make the same windows land
  differently.
- **Testability.** The unit tests compare exact rectangles. One test
  checks 400 seeded random inputs against `mosaic_layout::validate`: no
  overlap, inside the work area, sizes kept. It also checks that no
  overflowing window fits with the kept windows before it.
- **Stability without history.** Two things keep windows from jumping
  around. The order is fixed, and an overflowing window never moves the
  others.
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
- not transient for a parent.

Maximized, tiled and fullscreen windows are left alone, and so are
dialogs. A dialog keeps floating over its parent: when Mosaic moves the
parent, its dialogs move with it. Each window's size is the size it last
committed. The work area is the primary output's, and only windows lying
mostly on the primary output take part. Windows on other outputs are left
where they are.

The layout reruns when any of these changes:

- the set of windows;
- a window's size;
- the active workspace;
- the work area.

A window floats centred over the work area when it starts to overflow.
After that it stays where it is, or where the user drags it, until it
fits again.

While the user moves or resizes a window with the pointer, Mosaic waits.
When the grab ends it arranges again: a tiled window dragged by hand drops
back into its place, and a resized one is laid out at its new size. The
compositor
logs each layout as `tuna-compositor: mosaic layout ...`. Under
`TUNA_COMPOSITOR_STATE`, the state file has a `mosaic` object with
`enabled`, `active`, `work_area`, `tiled` and `overflow`.

### Proofs

- **Unit tests.**
  - `cargo test -p tuna-compositor --lib mosaic_layout`: 22 tests,
    covering the algorithm, overflow, re-layout and determinism.
  - `cargo test -p tuna-compositor --test windows mosaic`: the window
    manager moves real Wayland toplevels to the layout, floats the
    overflow window, and does nothing in scroll mode. Dialogs move with
    their parent, and a window on a second output stays there.
- **Nested proof.**
  `scripts/tuna-mosaic-proof --bin-dir target/debug --artifacts DIR`. It
  opens four libadwaita windows of different sizes, then a fifth,
  fixed-size one that is too large. It drags a tiled window and the
  overflowing one, then closes two. Then it opens the evaluation's eight
  windows (one fixed-size), which all tile shrunk, and closes five so the
  rest grow back. It records `G-MOSAIC-SETTING`, `G-MOSAIC-ARRANGE`,
  `G-MOSAIC-OVERFLOW`, `G-MOSAIC-DRAG`, `G-MOSAIC-RELAYOUT`,
  `G-MOSAIC-SHRINK` and `G-MOSAIC-GROW` in
  `assertions.txt`. CI runs it in the `gtk-shell` job beside the
  window-lifecycle proof.

### Limits of the first slice

- There is no drag to rearrange.
- The keyboard cannot move windows within the mosaic.
- Windows snap to their new positions with no animation.
- A tiled window the user drags by hand drops back into its place.
- Only the primary output is arranged.
- No transient stash at the screen edge, and no rule that only one
  transient window can be in the foreground. Several overflowing windows
  open centred on top of one another.
- The order is the open order. No other order is tried, so the same
  windows can tile or overflow depending on which opened first.
- Shrinking is uniform: every window moves the same fraction toward its
  minimum. MosaicWM shrinks the least recently used windows first;
  that, and mutter!5520's preferred widths, are later refinements.

### Next slices

1. **Drag to rearrange.** Dropping a window on a slot reorders it. Dropping
   it on a transient window swaps them, as in the 2026-12 mockup.
2. **Transient stash.** Overflowing windows scale down to a screen edge
   and come forward on click. Only one is in the foreground.
3. **Spring animations.** Reuse scroll mode's springs (`crate::animation`)
   for the moves.
4. **Overflow policy.** Add the 2023 rule as an option: a window that does
   not fit opens a new workspace. Maximize a lone oversized window.
5. **Smarter shrinking.** Shrink the least recently used windows first,
   and use the app's preferred width range (mutter!5520) once it
   settles.
6. **Per-output layouts.** Lay out each output separately. This pairs with
   workspaces per monitor.
7. **Quick Settings toggle.** Add one beside Scrolling. Turn the three
   modes into one enum key once scroll mode's own work settles.
8. **WindowManager split.** Move Mosaic onto the layout seam that #649
   creates.

Tracking issue: #1685. Findings go back to GNOME Design, as the Design
Dreams post asks.
