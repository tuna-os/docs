---
sidebar_position: 62
title: "Shake to find the pointer (#1647)"
---

A Tuna extension beyond GNOME 51. GNOME has only the request
[gnome-shell#4027](https://gitlab.gnome.org/GNOME/gnome-shell/-/issues/4027)
and design whiteboards#229, with no merge request.
[mutter!5409](https://gitlab.gnome.org/GNOME/mutter/-/merge_requests/5409)
is shake-to-unmaximize, which is a different feature. There are no GNOME
key names to reuse, so the setting lives in Tuna's own schema.

The setting is off by default, which reproduces GNOME 51. Ohio turns it on
with its own dconf default.

## Setting

`org.tuna.shell.pointer shake-to-find` (`b`, default `false`, at
`/org/tuna/shell/pointer/`).

The shell reads it live and sends it to the compositor in
`InputSettings.shake_to_find` (control protocol 0.74). To try it:

```
gsettings set org.tuna.shell.pointer shake-to-find true
```

## Behaviour

`crates/compositor/src/shake.rs` follows KWin's shake cursor effect
(Plasma 6, `src/plugins/shakecursor/`) and its defaults
(`shakecursorconfig.kcfg`).

**Detecting a shake.** Logical pointer positions from the last
`TimeInterval` (1000 ms) are kept. Moves in the same direction on both
axes (within 1 px) merge into one stroke. It is a shake when both of these
hold:

- the path is more than `Sensitivity` (4) times the diagonal of its
  bounding box;
- that diagonal is at least 100 px.

So a fast fling, a single there-and-back, a circle and fine positioning
are not shakes.

**Size.** The cursor grows to `Magnification` (3) times its size. Shaking
again while it is enlarged adds `OverMagnification` (1) each time. Tuna
caps it at 5×.

**Timing.** The size changes over KWin's 200 ms in-out cubic. The cursor
shrinks back 2 s after the last shake.

**When it is off.** No shake is detected in these cases:

- a button is held (a drag);
- a grab owns the pointer;
- a client locks or confines the pointer (games);
- InputCapture sends the pointer to another machine;
- the session is locked. Locking also restores the normal size.

Turning the key off restores the normal size at once.

**Reduced motion.** When GNOME's motion policy allows no motion (reduced
motion or animations off), the size changes at once, with no in-between
frames.

**Drawing.** The compositor draws the cursor, so the theme image and a
client's cursor surface both grow about their hotspot. Theme images are
rasterized at the next whole magnification, so the enlarged cursor stays
sharp. The state file's `cursor.drawn` gives the drawn size in physical
pixels, and `cursor.shake` gives the magnification. Until the KMS cursor
plane (#1045) lands, an enlarged cursor is drawn in the scene like any
other cursor.

**Detection cost.** Detection runs as input arrives, not per frame, and is
a bounded scan of at most a second of strokes.

## Proofs

Unit tests:

- `cargo:a_quick_back_and_forth_shake_triggers`
- `cargo:fast_straight_moves_and_slow_or_small_wiggles_do_not`
- `cargo:same_direction_motion_merges_into_one_stroke`
- `cargo:grows_holds_and_shrinks_like_kwin`
- `cargo:shaking_again_grows_further_up_to_the_cap`
- `cargo:drags_captures_and_reduced_motion`
- `cargo:shake_to_find_defaults_off_and_round_trips`

The nested slice `scripts/tuna-gtk-shell-proof --shake-only` runs these
gates (`scripts/lib/tuna-shake-proof.sh`). They read the proof cursor
theme's actual pixels on a frozen animation clock:

- G-SHAKE-OFF
- G-SHAKE-GROW: 24 px → 48 px halfway → 72 px → back to 24 px.
- G-SHAKE-DRAG
- G-SHAKE-REDUCED

Not yet covered:

- the locked/confined pointer case in a nested gate (unit-tested only);
- an installed DRM gate.
