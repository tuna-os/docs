---
sidebar_position: 28
title: "GNOME 52 colour-management transition spike"
---

**Status:** Spike complete; DisplayConfig ICC work remains gated on upstream.
**Scope:** Issue #1638, in preparation for the GNOME 52 rebase.

## Current state

Tuna follows the GNOME 51 colour model. Mutter's DisplayConfig controls
monitor modes and layout, while ICC assignment is registered through colord
using monitor identity/EDID and the ICC store. The compositor implements
`org.gnome.SettingsDaemon.Color` itself in `crates/compositor/src/mutter.rs`;
the service is not provided by a running gsd Color plugin. Night Light reads
the GNOME color-plugin settings and applies temperature through the CRTC
white-point path, falling back to GL tint where the CRTC cannot apply it.

HDR output composes the scene in extended-sRGB FP16 and encodes the complete
scene once to BT.2020/PQ. Applying Night Light while drawing gamma-encoded
surfaces would be incorrect for that path. The compositor now leaves HDR
scene blending untinted, keeps the CRTC temperature neutral for BT.2100
outputs, and applies temperature gains after composition in the linear-light
stage immediately before PQ encoding. `D-COLOR-HDR-NIGHTLIGHT` compares
untinted and tinted ten-bit PQ framebuffer pixels against the linear-light
reference.

## Decision

Do not guess or implement GNOME 52's per-monitor ICC property names or
serialization yet. Once Mutter !5177 and gnome-control-center !3455 merge,
map the landed `ApplyMonitorsConfig`/`GetCurrentState` contract, persist the
profile through Tuna's monitor configuration, and add an end-to-end profile
pixel gate driven by the Displays panel. Keep the existing colord/EDID route
as the GNOME 51 behavior until that gate proves the replacement.

Keep Night Light scheduling and settings integration independent of gsd's
Color plugin. Tuna already owns the `org.gnome.SettingsDaemon.Color` service;
when Shell's GNOME 52 API lands, compare its exact interface and handoff
against that implementation before changing the service surface. Do not
reintroduce GAMMA_LUT as the HDR Night Light path: BT.2100 output uses the
linear-light compositor stage tested above.

## Alternatives and consequences

- Guessing DisplayConfig fields before Mutter settles them was rejected:
  it would create a private protocol with no upstream compatibility evidence.
- Moving ICC back to a colord-backed Settings panel was rejected as the
  planned GNOME 52 target removes that panel and colord dependency.
- Keeping the SDR gamma-ramp path for HDR Night Light was rejected because
  it applies the tint in encoded rather than linear light.
- The GNOME 51 ICC and SDR calibration paths remain supported for now.
  The new HDR pixel gate covers the software FP16-to-PQ stage, not physical
  panel fidelity or the yet-unmerged Displays-panel ICC interaction. Those
  remain explicit follow-up gates.

## Evidence and follow-up

- `crates/compositor/src/color_output.rs`:
  `color_output::tests::night_light_tints_bt2100_pixels_in_linear_light`.
- `scripts/tuna-drm-smoke`: `D-COLOR-HDR-NIGHTLIGHT`, which feeds the
  parity-ledger job through `assertions.txt`.
- Ledger rows [P-DS-01](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-DS-01.md) and [P-DS-03](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-DS-03.md).
- Upstream dependencies: Mutter !5177 and gnome-control-center !3455.
