---
sidebar_position: 8
title: "Branding"
---

Brussels takes its brand from `tunaos.toml` in tuna-os/tunaOS. The
`[[sibling_images]]` record `brussels` gives the name, accent, base and
splash. `[project]` and `[defaults.branding]` give the project name and the
URLs. `branding/tunaos.pin` names the tunaOS commit. Renovate moves that pin.

`scripts/render-branding.sh` runs the
[tunaOS renderer](https://github.com/tuna-os/tunaOS/blob/main/scripts/branding/render-sibling-branding.py)
at that commit. It writes `files/branding/generated/`. Do not edit those
files.

| surface | generated file | installed by |
|---|---|---|
| os-release branding keys | `os-release` | `elements/oci/os-release.bst` |
| fastfetch and its lettermark | `rootfs/etc/xdg/fastfetch/`, `rootfs/usr/share/tunaos/fastfetch/` | `elements/xfce-linux/branding.bst` |
| console banner | `rootfs/etc/issue` | `elements/xfce-linux/branding.bst` |
| logo (`LOGO`) | `rootfs/usr/share/pixmaps/` | `elements/xfce-linux/branding.bst` |
| splash selection | `rootfs/usr/share/plymouth/plymouthd.defaults` | `elements/xfce-linux/branding.bst` |
| boot menu, live hostname, installer names, OCI labels | `branding.env` | `xfce-linux/src/build-iso.sh`, `xfce-linux/src/configure-live.sh`, `elements/oci/xfce-linux.bst` |
| runtime check | `rootfs/usr/libexec/tunaos/verify-sibling-branding` | `elements/xfce-linux/branding.bst` |

`elements/oci/layers/xfce-linux-stack.bst` lists the two brand elements
after `elements/xfce-linux/deps.bst`. Thus their files replace the files of the same
name from the junctions.

To change the brand, edit `tunaos.toml` in tunaOS. Then move the pin and run
`scripts/render-branding.sh`. `tests/pytest/test_branding_from_config.py`
fails when the files differ from the pinned config. It also runs
`scripts/check-branding-hardcodes.sh`, which fails on a brand value
outside the generated files.

The check runs on each boot and prints `TUNAOS_BRANDING_OK` or
`TUNAOS_BRANDING_FAIL` on the console. The ISO boot gate in
`build-iso.yml` needs `TUNAOS_BRANDING_OK`. The plain install test fails
on `TUNAOS_BRANDING_FAIL`.

These parts do not come from the config yet:

- The initramfs comes from gnome-build-meta (`oci/initramfs/image.bst`). Its
  `initrd-release` names GNOME OS.
- The splash is plymouth's `bgrt` theme with the XFCE logo
  (`elements/xfce-linux/plymouth-theme.bst`). The config selects the theme
  by name.
- The ISO volume label is `XFCE_LINUX_LIVE`. The dracut module for Ventoy
  looks for this label.
