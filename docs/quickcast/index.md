---
sidebar_position: 1
sidebar_label: "Quickcast"
title: "Quickcast"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/quickcast
---

A small GNOME screen recorder for quick explanations: record your screen with
microphone audio and an optional webcam in the corner, then paste the finished
video as an attachment.

Quickcast is a GPL-3.0-or-later fork of [Kooha](https://github.com/SeaDve/Kooha).
Kooha's authors and contributors built the capture, audio, region selection and
GNOME application foundation. This fork adds webcam composition, automatic file
copying, a compact MP4 preset and TunaOS packaging.

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Install

Quickcast is not on [FlatPark](https://flatpark.org) yet; its listing there is
planned. TunaOS no longer uses its old `tuna-os` Flatpak remote
(`tunaos.org/flatpak`). Until the listing lands, build the Flatpak from this
repository (the runtime comes from [Flathub](https://flathub.org/setup)):

```sh
git clone https://github.com/tuna-os/quickcast
cd quickcast
flatpak run org.flatpak.Builder --user --install --install-deps-from=flathub --force-clean build org.tunaos.Quickcast.json
flatpak run --user org.tunaos.Quickcast
```

The initial release targets x86_64 and the GNOME 50 Flatpak runtime.
Tagged releases also attach a `.flatpak` bundle to this repository's
[releases page](https://github.com/tuna-os/quickcast/releases); `v0.1.0` is
the first.

If you installed Quickcast from the old `tuna-os` remote, that install gets no
more updates: the remote still serves a build from September 2026. Remove it,
then install a current build with the steps above or from the release bundle.
Your recordings and settings stay in place:

```sh
flatpak uninstall --user org.tunaos.Quickcast
```

## Record and paste

1. Choose **Screen or Window**, or **Area** for a part of the screen.
2. Choose what to record: **App Sound**, **Microphone**, **Webcam** and
   **Pointer**. The microphone and the pointer are on by default.
3. When **Webcam** is on, the floating bubble appears, and the window shows
   which webcam, which corner and which size to use. Drag the bubble to move it;
   it stays live during recording.
4. Press **Start Recording**. Press **Stop Recording** when finished.
5. The window appears again and copies the video file. Paste in an app
   that accepts file attachments. **Copy Video** copies the latest recording again;
   **Open Video** plays it.

Files remain in `~/Videos/Quickcast` unless you change the destination in
Preferences. No upload, account or cloud storage is involved. Closing the window
keeps the app running to serve the clipboard; choose **Quit** or Ctrl+Q to exit.

### Global shortcut

In GNOME Settings → Keyboard → Custom Shortcuts, use:

```sh
gapplication action org.tunaos.Quickcast toggle-record
```

The same command starts and stops recording. `scripts/install-shortcut.py` installs
Super+Shift+R if it is free, preserving your existing custom shortcuts.

## Floating bubble integration

Install the included GNOME 50 companion:

```sh
./scripts/install-extension.sh
```

On first installation, GNOME may need logout/login to discover the new extension.
The script preserves existing extensions and enables Quickcast for the next
session. Until it loads, the camera window can still be dragged, but always-on-top,
workspace pinning and window-only recording position tracking need the companion.
The Shell menu also offers a start/stop recording action.

Flatpak does not install host Shell extensions automatically, and releases do
not ship the extension as a separate asset. Install it from a checkout of this
repository with the script above.

## Encoding and clipboard behavior

- Default: H.264 + AAC in MP4, 30 fps, software x264 quality 24 / veryfast.
- The output fits within 1920×1080 without upscaling. Monitor/region recordings
  capture the floating webcam window naturally, so move it inside the area you
  are recording. Window-only recordings composite the same camera stream and
  follow the bubble's relative position and size on its monitor.
- The bubble center-crops the camera to a circle with transparent corners. Install the companion Shell extension to keep
  it above other apps, across workspaces, and relay live position changes to
  window-only recordings. Automatic hardware encoder selection is not implemented.
- Video is encoded during recording. Copying occurs only after successful
  end-of-stream finalization, never after cancellation or an encoding error.
- GTK file-list, URI-list and GNOME copied-file clipboard formats are offered.
  Native apps and browser attachment fields differ in which formats they accept.
  GNOME Wayland may require focusing the completion window before copying can
  finish; the pending copy is retried when that window becomes active.
- The camera uses V4L2 (raw or MJPEG), so the Flatpak needs device access and
  read-only `/run/udev` access for discovery. Devices are enumerated when the app
  window is created; restart after attaching a camera.
- Screen permissions use the desktop portal. Previously granted capture sources
  are remembered where the portal permits it. No capture permission is bypassed.

## Build and test

Install the GNOME 50 SDK and Rust extension for your user:

```sh
flatpak install --user flathub org.gnome.Sdk//50 org.gnome.Platform//50 org.freedesktop.Sdk.Extension.rust-stable//25.08
./scripts/build-local.sh
flatpak install --user --reinstall ./Quickcast.flatpak
./scripts/test-local.sh
```

The build script produces `Quickcast.flatpak`. The Flatpak Builder manifest is
`org.tunaos.Quickcast.json`. CI builds that manifest and runs the Meson tests,
including a synthetic screen/webcam/audio MP4 recording and a GTK clipboard/UI
check. Local tests use Xvfb and a private D-Bus session, avoiding the desktop's
clipboard. `scripts/verify-video.py` decodes the synthetic result and checks its
codecs, duration and circular overlay pixels, including transparent corners. The
GTK test checks bubble transparency and file transfer to a separate process in
all three offered clipboard formats.

Real GNOME portal selection, physical audio/video synchronization, and pasting
into individual chat/browser apps still require interactive hardware testing.

## Recording implementation layout

The recording GObject keeps the public state machine and lifecycle API in
`src/recording.rs`. Its integration boundaries are separated into focused
modules:

- `src/recording/portal_session.rs` handles desktop portal negotiation and
  PipeWire stream setup.
- `src/recording/pipeline_runner.rs` translates settings and selected sources
  into a GStreamer pipeline.
- `src/recording/pipeline_monitor.rs` owns bus messages, duration updates, and
  finalization progress.
- `src/recording/delay.rs` adapts the cancellable countdown timer to recording
  state updates.

## Publishing

Tag releases as `v0.1.0`, etc. The **Publish Quickcast Flatpak** workflow
calls the shared `tuna-os/.github` publisher, which builds Quickcast and
attaches the `.flatpak` bundle and `quickcast-x86_64.tar.gz` (the built `/app`
tree) to the tag's release. FlatPark repackages that tarball. Nothing is
pushed to GHCR or to the tuna-os Flatpak remote.
CI on `main` builds and tests without publishing.
