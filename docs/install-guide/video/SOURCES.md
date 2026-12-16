# Footage source

All of the footage comes from one screen capture of one automated
test run of the installer. Nobody stages or edits a screen. The
video adds only cuts, speed changes and captions.

- Run: tuna-os/tunaOS Image installer, run 46693713745, 2026-12-01.
  It passed all stages.
- Cell: `albacore:gnome`, USB boot, software TPM, no network during the
  install.
- Branch: `tmp/install-video-capture`. This branch is main with two
  pull requests on top: tunaOS #5219 (screen capture) and #5224
  (Flatpak bake fix).
- Captures: `usb-live.mp4` (live medium and install) and
  `usb-installed.mp4` (first start and setup). The harness took 10
  frames each second. The indexes are in `marks/`.
- The machine is a QEMU virtual machine on a GitHub-hosted runner.
  Real hardware can look and behave differently.
- The recovery key and the password are for a test disk. That disk
  does not exist now.
