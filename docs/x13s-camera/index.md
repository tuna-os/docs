---
sidebar_position: 1
sidebar_label: "x13s-camera"
title: "x13s-camera"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/x13s-camera
---

Tested on kerala (X13s), December 2026.

## Two bugs

### 1. The first capture hard resets the machine

The camss device tree node requires no performance level, so the camera does
not raise the MMCX power rail. Nothing is logged. Requiring the nominal level
(256) fixes it; SVS L1 (192) fails with -5.
Seen on 7.3.11 and next-20261229.

### 2. The camera works only once per boot

`titan_top_gdsc status stuck at 'off'`, then `-110` or `-22`.

Commit e7b59e1d06fb (VFE 690 support, v6.18) made the VFE code scale
`camnoc_axi` on SC8280XP too. Its clock source uses `clk_rcg2_ops`, so it
stays on a PLL after power off.

| 7.3.11 clock driver | CFG_RCGR 0xc174 after close | 5 reopens |
|---|---|---|
| stock | 0x207 (PLL0) | all fail |
| patched | 0x000 (XO) | all pass |

Found by bisection: v6.17 passes, v6.18 fails. Mainline (7.5 window) hides it
since b3c9799138d8; 6.18 to 7.4 do not have that commit.

## Patches

- `patches/clk/`   one patch, park camnoc_axi_clk_src (bug 2)
- `patches/camss/` binding and device tree, require nominal level (bug 1)

Based on next-20261229. checkpatch, dt_binding_check and dtbs_check are clean.
On linux-next the clock patch is not needed for the symptom (see above), and
the camera was tested there with and without it.

Branches on karnataka, in ~/.cache/ksrc/linux: x13s-camcc, x13s-camss.

## Sending them

1. Read the patches and be able to explain them. The kernel requires this.
2. Set up git send-email (for Gmail: smtp.gmail.com, port 587, an app password).
3. `./send.sh --dry-run`, then `./send.sh`. This adds your Signed-off-by.

## Open points reviewers may raise

- A fixed nominal level instead of an OPP table that scales with clock rate.
- Other RCGs in camcc-sc8280xp still use clk_rcg2_ops; only camnoc_axi was tested.

## On kerala

Default boot entry: `camfix2.conf` (7.3.11 plus both fixes).
Stock kernel: pick "postmarketOS" in the boot menu, or
`sudo bootctl set-default pmos.conf`.

## Webcam picture quality

`libcamera/` holds patches on libcamera v0.8.0, and `ov5675.yaml` is the tuning
that goes with them.

| Patch | What it does | Upstream |
|---|---|---|
| 0001 | Default gamma and contrast from the tuning file | Close to ready |
| 0002 | Send only gain steps the sensor honours (fixes a once-a-second flicker) | Needs to move into the sensor helper |
| 0003 | Local tone mapping and corner brightening | Downstream only for now |

Environment variables, read by the process that runs libcamera (WirePlumber on
a desktop): `LIBCAMERA_X13S_HDR` (default 0.2) and `LIBCAMERA_X13S_SHADING`
(default 1.0). 0 turns either off.

### Build and try it

The build steps are at the top of `libcamera/build.sh`. On a bootc system this
installs into a temporary overlay that a reboot discards:

```
sudo bootc usr-overlay
lib=/usr/lib/aarch64-linux-gnu
sudo install -m755 out/libcamera.so.0.8.0 $lib/libcamera.so.0.8.0
sudo install -m755 out/ipa_softisp.so $lib/libcamera/ipa/ipa_softisp.so
sudo install -m644 ov5675.yaml /usr/share/libcamera/ipa/softisp/ov5675.yaml
systemctl --user restart pipewire wireplumber
```

The build has only the `simple` and `uvcvideo` pipelines.

### Limits

- Tested on one X13s, on one afternoon. The colour fit is a single scene.
- The corner gain is estimated from that scene. It needs flat-field captures,
  and should then use libcamera's lens shading tables.
- There is no noise reduction, and noise is clearly visible indoors.

`benchmark/` holds the scripts used for an earlier, book-cover colour
comparison (`hom.py` aligns, `cmp3.py` scores).
