---
sidebar_position: 17
title: "Colour-vision filters (#1643)"
---

A Tuna extension beyond GNOME 51. GNOME has no colour-vision filter:
[gnome-shell#6569](https://gitlab.gnome.org/GNOME/gnome-shell/-/issues/6569)
and [gnome-control-center#2416](https://gitlab.gnome.org/GNOME/gnome-control-center/-/issues/2416)
are requests without a merge request, so there are no GNOME key names to
reuse and the settings live in Tuna's own schema. Off by default, which
reproduces GNOME 51.

## Settings

`org.tuna.shell.color-filter` (`/org/tuna/shell/color-filter/`):

| Key | Type | Default | Meaning |
|---|---|---|---|
| `enabled` | `b` | `false` | Draw the screen through `filter`. The Accessibility menu's "Color Filter" item toggles it. |
| `filter` | enum `org.tuna.shell.ColorFilter` | `'deuteranopia-correction'` | `protanopia-correction`, `deuteranopia-correction`, `tritanopia-correction`, `protanopia-simulation`, `deuteranopia-simulation`, `tritanopia-simulation` or `grayscale`. |

Two keys, so the menu's switch keeps the chosen filter. Both are read live
by the shell and sent to the compositor in `InputSettings.color_filter`
(control protocol 0.74).

## Maths

Every filter is one 3×3 matrix on linear-light RGB with BT.709/sRGB
primaries (`crates/compositor/src/color_filter.rs`):

- **Simulation:** Machado, Oliveira and Fernandes, "A Physiologically-based
  Model for Simulation of Color Vision Deficiency", IEEE TVCG 15(6), 2009,
  the severity 1.0 matrices from their table.
- **Correction (daltonization):** Fidaner, Lin and Ozguven, "Analysis of
  Color Blindness", 2005: the error between the picture and its simulation
  is moved into channels the viewer can still tell apart,
  `out = in + E·(in − S·in)`, which is the single matrix `I + E·(I − S)`.
  Their E sends the red error to green and blue (protanopia and
  deuteranopia). For tritanopia Tuna uses the mirror, sending the blue
  error to red and green.
- **Grayscale:** BT.709 relative luminance in linear light. This is not
  the wellbeing grayscale, which keeps GNOME's encoded-space Rec. 601
  desaturation (`docs/testing/wellbeing-effects.md`).

Every matrix keeps white and neutral greys.

## Where it is applied

The filter is applied in the same two texture programs as the wellbeing
transforms: the tint program for ordinary surfaces, and the colour program
for colour-managed ones. The scene is blended in gamma 2.2: SDR outputs
blend in their own space, and the HDR path blends in extended sRGB gamma
2.2 in FP16 before one PQ encode (`color_output.rs`). Each program does the
following per source:

1. Unpremultiply.
2. Decode with a sign-preserving 2.2 power. Sign-preserving keeps extended
   HDR values.
3. Apply the matrix.
4. Encode.
5. Premultiply again.

CPU-drawn solids use the same function. The order is:

1. The source's colour-management transform.
2. Modal dim.
3. The colour filter.
4. The wellbeing desaturation and fade.
5. Night Light, either the shader's gains or the CRTC white point.

The magnifier's colour effects come last, because they act on the zoom
region drawn from the already-filtered scene.

The filter is applied per source, not as a full-screen post-pass, so no
extra framebuffer or pass is added. Opaque pixels are exact. At
translucent edges the result is the blend of filtered sources. This
differs slightly from filtering the blend, because the decode is not
linear.

The cursor is drawn after the scene and is not filtered, like the
wellbeing effects.

## Captures

Screenshots and screencasts carry the filter. This matches GNOME's own
colour effects:

- gnome-shell 51 applies the wellbeing desaturation to `uiGroup` and the
  magnifier's `MagShaderEffects` to a stage actor (`js/ui/magnifier.js`).
- `shell-screenshot.c` captures by painting the stage
  (`clutter_stage_paint_to_buffer`/`_to_content`), so those effects appear
  in GNOME's screenshots.
- Mutter's monitor casts read the stage view, so they appear in casts too.

Tuna's captures already include the wellbeing transform and leave out
Night Light. The filter follows the wellbeing transform.

# 1643's scope asked captures to leave the filter out "as they leave out
grayscale". Grayscale is not left out of captures, in GNOME or in Tuna, so
matching GNOME's colour effects wins.

## Proofs

Unit and GPU tests:

- `cargo:machado_simulations_match_the_published_table`
- `cargo:every_filter_keeps_white_and_greys`
- `cargo:correction_is_identity_plus_shifted_error`
- `cargo:apply_works_in_linear_light_and_keeps_premultiplied_alpha`
- `cargo:color_filters_draw_the_cpu_matrices_on_the_gpu`: both texture
  programs, read back from a surfaceless EGL context.
- `cargo:color_filter_reads_tuna_keys_and_defaults_off`

The nested slice `scripts/tuna-gtk-shell-proof --color-filter-only` runs
these gates (`scripts/lib/tuna-color-filter-proof.sh`), checked against
the independent reference in `scripts/lib/tuna-color-filter-check.py`:

- G-COLOR-FILTER-OFF
- G-COLOR-FILTER-MENU
- G-COLOR-FILTER-PIXELS
- G-COLOR-FILTER-CAPTURE
- G-COLOR-FILTER-RESET

Not yet covered:

- an installed DRM/HDR gate;
- a performance-lane comparison;
- per-severity (anomalous trichromacy) filters.
