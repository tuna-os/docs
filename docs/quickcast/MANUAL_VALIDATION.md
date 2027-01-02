---
sidebar_position: 7
title: "Manual Validation Matrix"
---

Quickcast's CI and [`scripts/test-local.sh`](https://github.com/tuna-os/quickcast/blob/main/scripts/test-local.sh) validate
the Flatpak build, clippy lints, Rust unit tests, a synthetic composited MP4,
and GTK clipboard transfer under Xvfb. Interactive desktop portals, physical
audio/camera hardware, GNOME Shell companion behaviour, global shortcuts, and
pasting into real applications cannot run inside that sandbox and require manual
verification.

This document keeps release verification repeatable while preserving Quickcast's
local-only privacy model: **no telemetry, analytics, or external upload** is
used to collect results. Testers run checks locally and record outcomes in a
release validation issue using the
[Release validation issue template](https://github.com/tuna-os/quickcast/blob/main/.github/ISSUE_TEMPLATE/release_validation.md).

> **Warning**: Never paste screencast restore tokens, credentials, or API keys
> into validation issues, logs, or pull requests.

## Status Definitions

- **`CI-covered`**: Exercised automatically by `./scripts/test-local.sh` (and
  `.github/workflows/ci.yml`). Coverage is synthetic or unit-level as noted in
  each row.
- **`manual-only`**: Cannot be run inside `./scripts/test-local.sh`; requires a
  live desktop session, real hardware, or third-party applications.
- **`not-yet-tested`**: Neither covered by `./scripts/test-local.sh` nor backed
  by a recorded manual run yet.

## What `scripts/test-local.sh` Actually Covers

[`scripts/test-local.sh`](https://github.com/tuna-os/quickcast/blob/main/scripts/test-local.sh) runs inside `xvfb-run`
with `--socket=x11 --nosocket=wayland`, a private `dbus-run-session`,
`GSETTINGS_BACKEND=memory`, and `GSK_RENDERER=cairo`:

1. `meson test -C _build --print-errorlogs`:
   - `cargo-test`: unit tests (portal variant types, restore-token log redaction,
     capture crop rounding, recording lifecycle state machine, pipeline/profile
     validity, `CameraFeed` placement/bounds, and Shell IPC/shortcut constant
     parity via `shell_ipc_names_match`), plus two integration tests:
     - `camera::tests::records_composited_mp4_with_audio` — encodes synthetic
       `videotestsrc` (blue screen + red webcam) and `audiotestsrc` into
       `test-artifacts/composite.mp4`.
     - `window::quickcast_tests::window_copies_file_formats_and_renders` —
       renders the main window and a synthetic `Bubble`, verifies compositor
       `xpos`/`ypos` placement and circular corner alpha transparency, and
       transfers a file URI to separate [`scripts/read-clipboard.py`](https://github.com/tuna-os/quickcast/blob/main/scripts/read-clipboard.py)
       processes in `text/uri-list`, `x-special/gnome-copied-files`, and
       `GdkFileList` formats.
   - `cargo-clippy` and `cargo-clippy-temp-dir`.
2. `python3 scripts/verify-video.py` — decodes `test-artifacts/composite.mp4`
   with `ffprobe`/`ffmpeg` and checks H.264/AAC streams, duration (~2.0s),
   screen/webcam RGB values, and transparent corners.

Everything requiring `org.freedesktop.portal.ScreenCast`, PipeWire audio
devices, V4L2 camera hardware, Wayland focus-based clipboard retry, GNOME Shell
50 window management, or third-party apps remains outside CI.

## Validation Matrix

### Automated Baseline (`scripts/test-local.sh`)

| ID | Area | Status | Steps | Pass Criteria |
| --- | --- | --- | --- | --- |
| `CI-01` | Synthetic composited MP4 + audio | `CI-covered` | Run `./scripts/build-local.sh` then `./scripts/test-local.sh` (`records_composited_mp4_with_audio` + `scripts/verify-video.py`). | `composite.mp4` decodes as H.264 + AAC (~2.0s) with blue screen, red circular webcam overlay, and transparent corners. |
| `CI-02` | Synthetic bubble alpha, `CameraFeed` placement, and 3-format clipboard transfer | `CI-covered` | Run `./scripts/test-local.sh` (`window_copies_file_formats_and_renders` + `scripts/read-clipboard.py`). | Bubble corner alpha is `0`, center alpha is `255`, compositor pad updates `(xpos, ypos)`, and `read-clipboard.py` reads all three formats. |
| `CI-03` | Portal types, crop math, lifecycle state, token redaction, and Shell IPC parity | `CI-covered` | Run `./scripts/test-local.sh` (`cargo-test` unit suite). | All unit tests pass, including `restore_token_is_not_logged` and `shell_ipc_names_match` across Rust, `extension/extension.js`, and `scripts/install-shortcut.py`. |

### Portal Capture

| ID | Area | Status | Steps | Pass Criteria |
| --- | --- | --- | --- | --- |
| `PORTAL-01` | Monitor capture | `manual-only` | Select **Capture a Monitor or Window**, click **Record**, choose a monitor in the GNOME portal dialog, record ~10s with desktop motion, and click **Stop**. | Recording finalizes without error, saves a playable file in `~/Videos/Quickcast` (or configured folder), and matches the selected monitor. |
| `PORTAL-02` | Window capture | `manual-only` | Select **Capture a Monitor or Window**, click **Record**, choose a single application window in the portal dialog, move/resize or scroll inside that window, and click **Stop**. | Output contains only the selected window (no desktop background) and stays properly proportioned. |
| `PORTAL-03` | Region capture | `manual-only` | Select **Capture a Selection of Screen**, click **Record**, grant monitor/screen access in the portal dialog, drag a region in the area selector (including near screen edges), record ~10s, and click **Stop**. | Output dimensions are even, cropped cleanly to the selected region without clipping or black borders, and pointer visibility matches **Show/Hide Pointer**. |
| `PORTAL-04` | Restore token reuse, forget button, and cancellation | `manual-only` | Complete one recording so the **Forget Previously Selected Video Sources** refresh button appears, start another recording (verify portal reuse where permitted), cancel once in the portal/delay/flushing view, then click the forget button. | Cancelling returns cleanly to the idle screen without creating or copying a broken file; clicking forget hides the button and forces a fresh portal prompt on the next recording. |

### Microphone and Desktop Audio

| ID | Area | Status | Steps | Pass Criteria |
| --- | --- | --- | --- | --- |
| `AUDIO-01` | Microphone + desktop audio capture and A/V sync | `manual-only` | With **MP4** (or **WebM**/**Matroska**) selected, enable both **Enable Desktop Audio** and **Enable Microphone**. Play audible desktop media (e.g., browser video or spoken-word audio) while speaking into the mic for 20–30s, then stop and play back with **Open video**. | Both microphone and desktop audio are present and intelligible without clipping, dropouts, or noticeable A/V drift across the recording. |
| `AUDIO-02` | Audio-unsupported profile guard | `manual-only` | Open **Preferences**, select **GIF**, close Preferences, and record a short clip. | Desktop audio and microphone toggle actions become insensitive/disabled while GIF is active, and the recording completes without pipeline errors. |

### Webcam Bubble Drag, Toggle, Size, and Hardware

| ID | Area | Status | Steps | Pass Criteria |
| --- | --- | --- | --- | --- |
| `WEBCAM-01` | V4L2 camera enumeration and bubble toggle | `manual-only` | Attach a physical webcam before launching Quickcast. Confirm the camera appears in the **Camera** dropdown, toggle **Enable Webcam** on, then off, then on again. | `Quickcast Webcam` floating bubble opens showing live circular video with transparent corners, closes cleanly when toggled off, and reopens without errors. |
| `WEBCAM-02` | Bubble drag, corner preset, and size selection during recording | `manual-only` | With webcam enabled, cycle **Webcam corner** and **Small bubble** / **Medium bubble** / **Large bubble**. Drag the bubble to a new position before and during both a **Monitor/Region** recording and a **Window-only** recording. | Bubble stays square and circular at all three sizes; monitor/region captures the live bubble at its dragged location; window-only recording composites the camera feed at the matching relative position and size. |
| `WEBCAM-03` | Bubble close and busy quit guard | `manual-only` | Close the floating bubble window while idle; then start a recording and try closing the main window before stopping. | Closing the bubble while idle turns off **Enable Webcam**; attempting to close the main window while recording or flushing shows the **Quit the Application?** confirmation dialog. |

### Clipboard Paste into Representative Apps

| ID | Area | Status | Steps | Pass Criteria |
| --- | --- | --- | --- | --- |
| `PASTE-01` | Auto-copy, Wayland focus retry, Copy/Open buttons, and hide-on-close | `manual-only` | Finish a recording while another window is focused (on Wayland), then focus Quickcast. Test **Copy video** and **Open video**. Close the main window (not **Quit** / `Ctrl+Q`) and paste into an app; then quit via `Ctrl+Q`. | Status updates to `Video copied — paste it as an attachment` (retrying on focus if needed); **Open video** launches the file; closing the window keeps clipboard serving active until **Quit**. |
| `PASTE-02` | Native GNOME file manager (Files / Nautilus) | `manual-only` | After a recording finishes, focus a writable folder in GNOME Files and press `Ctrl+V`. | The `.mp4` (or selected format) file is pasted into the folder as a file copy, not as a plain URI string. |
| `PASTE-03` | Web browsers (Firefox and Chromium-based) | `manual-only` | Open a web app with file-paste upload support (e.g., GitHub comment box, Element Web, or Slack Web) in Firefox and in a Chromium-based browser, focus the message/comment input, and press `Ctrl+V`. | Browser attaches the recorded video file directly without falling back to pasted text. Record any browser-specific differences in notes. |
| `PASTE-04` | Desktop / Flatpak / Electron chat apps | `manual-only` | Focus a conversation composer in representative desktop apps (e.g., Element, Discord, or Slack desktop) and press `Ctrl+V`. | App accepts the clipboard file as a video attachment; record app name, packaging (native vs. Flatpak), and any failure mode. |

### Global Shortcut Toggle

| ID | Area | Status | Steps | Pass Criteria |
| --- | --- | --- | --- | --- |
| `SHORTCUT-01` | Custom shortcut installation and start/stop toggle | `manual-only` | Run `./scripts/install-shortcut.py` (confirm existing custom shortcuts remain intact, or verify clean exit message if `Super+Shift+R` is already bound). Press `Super+Shift+R` to start a recording, accept/reuse the portal prompt, then press `Super+Shift+R` again while another window is focused. | Shortcut starts recording via `gapplication action org.tunaos.Quickcast toggle-record`, second press stops and finalizes the recording, and existing user shortcuts are preserved. |

### Companion GNOME Shell Extension

| ID | Area | Status | Steps | Pass Criteria |
| --- | --- | --- | --- | --- |
| `EXT-01` | Companion extension installation and activation | `manual-only` | Run `./scripts/install-extension.sh` (log out and back in if first install) and run `gnome-extensions info quickcast@tunaos.org`. | Extension `quickcast@tunaos.org` (`Quickcast Desktop`) is enabled and active on GNOME Shell 50 without errors in `journalctl` / Looking Glass. |
| `EXT-02` | Always-on-top, workspace pinning, and live position relay | `manual-only` | Enable the webcam bubble, focus an overlapping window, switch workspaces, drag/resize the bubble, toggle webcam off/on, and run a window-only recording while moving the bubble. | Bubble stays above other windows (`make_above`), follows across workspaces (`stick`), restores its saved position/size, and updates the window-only recording overlay live via `bubble-position`. |
| `EXT-03` | Panel indicator start/stop recording menu | `manual-only` | Click the Quickcast panel icon in the GNOME top bar and select **Start / stop recording**, then select it again after recording starts. | Panel menu triggers `toggle-record` cleanly to start and stop recording. |

### Hardware, Session, and Experimental Edge Paths

| ID | Area | Status | Steps | Pass Criteria |
| --- | --- | --- | --- | --- |
| `EDGE-01` | Multi-monitor and fractional scaling | `not-yet-tested` | Test portal monitor/region selection, area selector crop alignment, and extension `bubble-position` across two monitors with differing DPI/fractional scale factors. | Region crop aligns with visual selection; bubble restores and composites on the expected monitor without coordinate offset. |
| `EDGE-02` | X11 session fallback | `not-yet-tested` | Log into a GNOME on X11 session (if available on target distro) and run `PORTAL-01`, `WEBCAM-01`, and `PASTE-01`. | Portal capture, circular bubble transparency, and clipboard hand-off work without compositor artifacts. |
| `EDGE-03` | Experimental profiles (`webm-vp9`, `webm-av1`, `va-h264`) | `not-yet-tested` | Enable experimental formats (if configured) in Preferences, record a short clip with each profile, and play back. | Pipeline negotiates and finalizes cleanly on supported hardware/codecs, or surfaces a clear error dialog when hardware VA-API elements are absent. |

## Current Release Validation Results (`v0.1.0`)

`v0.1.0` (tagged `2026-12-05`) shipped before a recorded hardware validation
matrix existed. Automated CI checks (`CI-01`–`CI-03`) run on pull requests and
`main` via `.github/workflows/ci.yml`; all manual hardware, portal, extension,
shortcut, and paste checks below are explicitly **not run** for `v0.1.0` until
executed on target hardware.

### Environment (`v0.1.0`)

| Field | Value |
| --- | --- |
| Release / Commit | `v0.1.0` (manual run: `not run`) |
| GNOME Version | `not run` (target runtime: GNOME 50 / `org.gnome.Platform//50`) |
| Session Type (Wayland / X11) | `not run` |
| Hardware Class (CPU / GPU / Camera / Audio / Displays) | `not run` |
| Tester / Date | `not run` |

### Results Table (`v0.1.0`)

| ID | Surface | Result | Notes |
| --- | --- | --- | --- |
| `PORTAL-01` | Monitor capture | `not run` | — |
| `PORTAL-02` | Window capture | `not run` | — |
| `PORTAL-03` | Region capture | `not run` | — |
| `PORTAL-04` | Restore token reuse, forget button, cancellation | `not run` | — |
| `AUDIO-01` | Microphone + desktop audio and A/V sync | `not run` | — |
| `AUDIO-02` | Audio-unsupported profile guard (GIF) | `not run` | — |
| `WEBCAM-01` | V4L2 camera enumeration and bubble toggle | `not run` | — |
| `WEBCAM-02` | Bubble drag, corner preset, and size selection | `not run` | — |
| `WEBCAM-03` | Bubble close and busy quit guard | `not run` | — |
| `PASTE-01` | Auto-copy, Wayland focus retry, Copy/Open, hide-on-close | `not run` | — |
| `PASTE-02` | Native GNOME Files (Nautilus) paste | `not run` | — |
| `PASTE-03` | Web browsers (Firefox / Chromium) paste | `not run` | — |
| `PASTE-04` | Desktop / Flatpak / Electron chat apps paste | `not run` | — |
| `SHORTCUT-01` | Global shortcut (`Super+Shift+R`) toggle | `not run` | — |
| `EXT-01` | Companion extension install and activation | `not run` | — |
| `EXT-02` | Bubble always-on-top, workspace pin, live position relay | `not run` | — |
| `EXT-03` | Panel indicator start/stop recording | `not run` | — |
| `EDGE-01` | Multi-monitor and fractional scaling | `not run` | — |
| `EDGE-02` | X11 session fallback | `not run` | — |
| `EDGE-03` | Experimental profiles (`webm-vp9`, `webm-av1`, `va-h264`) | `not run` | — |

## Filing Future Release Validation

For each release candidate or hardware validation pass:

1. Run `./scripts/build-local.sh` and `./scripts/test-local.sh` locally (or
   confirm green CI on the release commit).
2. Execute the manual matrix rows above on a real GNOME desktop session and
   record pass/fail/not-run outcomes locally.
3. File a validation report using the
   [Release validation issue template](https://github.com/tuna-os/quickcast/blob/main/.github/ISSUE_TEMPLATE/release_validation.md)
   so every release records the same environment fields and checklist.
4. When recording baseline release evidence in-repo, update the release results
   table above via pull request (see [ROADMAP governance](https://github.com/tuna-os/quickcast/blob/main/ROADMAP.md#roadmap-governance)).
