---
sidebar_position: 10
title: "retro"
---

brussels-retro gives the desktop a classic look. It has gray bevels, navy title
bars, and one bottom panel with an application menu, a task list, a tray, and
a clock. Below that look is Brussels: an immutable bootc image with XFCE and a
Wayland session. xfwl4, the Wayland compositor of XFCE, draws the window
frames of the Retro theme. The menu, the panel, and the applications are the
XFCE programs, with no changes.

**There is no public image yet.** You cannot pull or install it. The package
`ghcr.io/tuna-os/brussels-retro` stays private. Nobody promotes it until a
build with the changes of [issue 330](https://github.com/tuna-os/brussels/issues/330)
has passed. The owner decided that on 2026-12-04.

We removed the old pictures of the variant. They showed the earlier icons,
cursors, names, and the "Start" label. New pictures come from a build of
this layer: see [How to make the pictures](#how-to-make-the-pictures).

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
  source tree. We removed the Windows flag, Internet Explorer, and wordmark
  images. Their widget style is the classic look itself. Nobody has reviewed
  whether that style needs a new design. The owner can ask for one.
- Nobody has built the image since this change. The package stays private
  until that build passes and someone looks at the pictures.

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
5. The `build_final` job in `build-multirunner.yml` builds, checks, pushes,
   and signs the variant. The `VARIANTS` variable lists the variants.

To build the variant on your computer, build and export the base image
first. Then run `just export-variant retro`.

The variant changes system defaults only. A user who changes a setting keeps
that change.

## What the image does not ship

The build of `theme.bst` stops if one of these is present:

- Any icon theme, cursor theme, sound, font, or boot splash theme.
- The theme's `misc/` folder and start-button images, the `branding_W95`
  images, the flag and Internet Explorer badges, and the busy animation.
  They show Microsoft marks.
- Any text in the installed theme that still names it Chicago95.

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
- **Window frame.** Part of the frame was missing on some windows. Refer to
  [issue 329](https://github.com/tuna-os/brussels/issues/329).
- **Free space.** Thunar shows 0 bytes of free space for `/usr`, because the
  root file system is a read-only composefs image.

## Credits

- [Chicago95](https://github.com/grassmunk/Chicago95) by grassmunk and its
  contributors. The license is GPL-3.0+/MIT, as its README says. The image
  has the license text in `/usr/share/licenses/brussels-retro`. This covers
  the GTK, xfwm4, and notification themes.
