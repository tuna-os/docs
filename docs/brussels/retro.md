---
sidebar_position: 12
title: "brussels-retro"
---

brussels-retro gives the desktop a classic look. It has gray bevels, navy title
bars, and one bottom panel with an application menu, a task list, a tray, and
a clock. Below that look is Brussels: an immutable bootc image with XFCE and a
Wayland session. xfwl4, the Wayland compositor of XFCE, draws the window
frames of the Retro theme. The menu, the panel, and the applications are the
XFCE programs, with no changes.

The image is `ghcr.io/tuna-os/brussels-retro`. It is an experimental nightly
variant, and we tested it only in a virtual machine. The build condition of
[issue 330](https://github.com/tuna-os/brussels/issues/330) was met on
2026-12-22 by [run 51022327225](https://github.com/tuna-os/brussels/actions/runs/51022327225).

[Pictures of that image](https://github.com/tuna-os/brussels/tree/ci-screenshots/capture/51035316468/brussels-retro)
are on the `ci-screenshots` branch:
[the desktop](https://github.com/tuna-os/brussels/blob/ci-screenshots/capture/51035316468/brussels-retro/hero.png),
[the file manager](https://github.com/tuna-os/brussels/blob/ci-screenshots/capture/51035316468/brussels-retro/file-manager.png),
and [the terminal](https://github.com/tuna-os/brussels/blob/ci-screenshots/capture/51035316468/brussels-retro/terminal.png).

## What the 2026-12-04 decision changed

The earlier version of this variant was called brussels-winblues and used the
Chicago95 theme as is. Issue 330 asked the owner about its artwork and name
risks. The decision was to remove them:

- The image does not include the icon theme and the cursor themes of
  Chicago95. Many of their icons follow the artwork of Windows 95 (trash,
  folders, computer, control panel, cursors, hourglass). Others show the marks
  of other products. The image keeps the icon and cursor themes of the base image.
- Nothing in the image names or shows the marks of other products. The
  first list of removed marks went with the icon theme. It named Firefox,
  Netscape, Yahoo, Adobe, WinRAR, FileZilla, mIRC, ZoneAlarm, MTV, AIM, and
  Java.
- The names "Chicago95", "winblues", and the "Start" label are gone. The
  image is `brussels-retro`, the theme is `Retro`, and the panel button says
  "Menu". The credit to the Chicago95 project stays in the license notice,
  because its license needs it.
- Brussels stays Wayland-only. The session did not change.

These items remain open:

- The GTK, xfwm4, and notification themes still come from the Chicago95
  source tree. We removed the Windows flag, Internet Explorer, hourglass,
  and wordmark images, and we updated `index.theme` to use `Adwaita`. Their
  widget style is the classic look itself. The 2026-12-04 decision did not
  ask for a new widget design, so the style stays unless the owner asks for
  one.
- The old `brussels-winblues` package holds the earlier artwork and names. Do
  not use it. A separate issue tracks its removal by the owner.

Run 51022327225 built and published `main` with the cleanup. The three pictures
of that image were reviewed on the maintainer's behalf. They show the "Menu"
button, the `Retro` theme name, and no Windows flag, hourglass, or old names.
They do not show the About Xfce dialog.

## How to make the pictures

`scripts/capture-screenshots.py` boots a disk image in QEMU, moves the mouse,
opens the programs, and saves the screen. It uses a snapshot, so the disk
image does not change. It needs Linux, KVM, and OVMF files.

1. Build and export the base image, and run `just export-variant retro`.
2. Run `just image_name=brussels-retro generate-bootable-image`.
3. Run the script:

   ```bash
   scripts/capture-screenshots.py bootable.raw shots \
     --ovmf-code /usr/share/edk2/ovmf/OVMF_CODE.fd \
     --ovmf-vars /usr/share/edk2/ovmf/OVMF_VARS.fd
   ```

4. Look at each picture. Then run `cwebp -lossless -metadata none` for each
   picture, and put the result in `docs/images/retro/`.

`scripts/retro-layer.sh` makes the layer without BuildStream, for quick tests.

## How the variant is built

1. `elements/retro/theme.bst` builds the GTK, xfwm4, and notification themes
   from the upstream source tree of Chicago95 and installs them as `Retro`.
   It uses a commit of the master branch. The last tag, v3.0.1, is from June
   2022, and 164 later commits are not in it.
2. `elements/retro/config.bst` installs the xfconf system defaults from
   `files/retro/`.
3. `elements/oci/layers/brussels-retro.bst` puts these two trees together.
   The tree does not contain files from the base image.
4. `variants/retro/Containerfile` adds the tree on top of the base image as
   one layer.
5. The `build_final` job in `build-multirunner.yml` builds the layer tree
   after the base image, so it uses the cache of the base build. If the base
   build stops, the variant is not built and its audits do not report.
   The `publish` job lays it over the signed base image, checks it, and
   pushes it. The `sign_final` job signs it. The `VARIANTS` variable lists the variants.

To build the variant on your computer, build and export the base image
first. Then run `just export-variant retro`.

The variant changes system defaults only. A user who changes a setting keeps
that change.

## What the image does not ship

The build of `theme.bst` stops if one of these is present:

- Any icon theme, cursor theme, sound, font, or boot splash theme.
- The theme's `misc/` folder, start-button images, and `branding_*` sidebar
  images.
- The flag, Internet Explorer, and C95 badges, the `hglass_f*` and `Wait.png`
  hourglass images, and the busy animation.
- Any CSS rule that points to removed artwork.
- Any `Windows` text in `index.theme`, or any text in the installed theme that
  still names it Chicago95.

## Gaps under xfwl4

xfwl4 reads the `theme` property of the xfwm4 channel. It draws the xfwm4
theme from its `themerc` file. It also reads the XPM and PNG images.

These items do not work, or nobody has tested them yet:

- **Applications that draw their own title bar.** An application with a
  header bar draws its own title bar. It does not get the xfwm4 theme. Most
  GTK 4 and libadwaita applications are of this type.
- **Whisker Menu, the volume plugin, and the notification plugin.** The image
  does not build these panel plugins yet. The panel uses only the plugins
  that xfce4-panel includes.
- **Desktop background.** xfdesktop stores the background for each monitor
  name. A system default cannot select a monitor name, so the variant keeps
  the default background.
- **Not tested on hardware.** We examined the variant in a virtual machine
  only.
- **Free space.** Thunar shows 0 bytes of free space for `/usr`, because the
  root file system is a read-only composefs image.

## Window frames

An earlier report for xfwl4 0.1.0 said that part of the frame was missing on
some windows. Refer to [issue 329](https://github.com/tuna-os/brussels/issues/329).
The frames of Thunar, the terminal, and Appearance are complete in the pictures of
[run 51035316468](https://github.com/tuna-os/brussels/actions/runs/51035316468),
which used xfwl4 4.21.1 in a virtual machine. Nobody has tested them on
hardware.

To check the frames again, run `capture-screenshots.yml` on `main` with
`image=brussels-retro`. The run puts its pictures on the `ci-screenshots`
branch. A run on another branch keeps them in its artifact only.

## Credits

- [Chicago95](https://github.com/grassmunk/Chicago95) by grassmunk and its
  contributors. The license is GPL-3.0+/MIT, as its README says. The image
  has the license text in `/usr/share/licenses/brussels-retro`. This covers
  the GTK, xfwm4, and notification themes.
