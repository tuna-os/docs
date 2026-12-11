---
sidebar_position: 8
title: "ASAHI EL10 AARCH64"
---

This family builds the runtime pieces for Apple Silicon that CentOS Hyperscale
`packages-asahi` and EPEL10 do not ship (tunaos-packages#1117). The cell is
`asahi-el10-aarch64`. It is built from `build-order-asahi-aarch64.yml` and
publishes to `asahi/10-stream-aarch64`.

| Piece | Source | State |
| --- | --- | --- |
| `tiny-dfr` and `tiny-dfr.service` | `src/asahi/tiny-dfr/` | Spec added but not built. It needs the vendor archive release `tiny-dfr-vendor-<commit>`, which is not published. Add it to the build order after that release exists. |
| `update-m1n1` kernel-install hook | `src/asahi/update-m1n1-hook/` | Spec added. The hook is a `kernel-install` plugin. |
| `kernel-16k` with `apple-isp.ko` | none | Not built. See below. |

## Measurement: `apple-isp.ko`

Measured on 2026-12-04 from the `packages-asahi` filelists for aarch64:

- `kernel-16k` is 6.16.4-0.hs100.hs+asahi.el10. The 6.14.8 el10s build is
  also in the repository.
- The 6.16.4 16k kernel tree holds 1933 modules. 31 of them match `apple`.
  None is `apple-isp.ko`, and no ISP or camera driver other than
  `ledtrig-camera.ko` is present.
- `update-m1n1` 20250426.1 owns `/usr/sbin/update-m1n1` and
  `/etc/sysconfig/update-m1n1` only. No file lives under
  `/usr/lib/kernel/install.d`.

So item 3 does not shrink to a consume-only change. It needs a kernel
rebuild with the Asahi ISP driver, which this change does not do.

## Not verified

The specs were not built in mock. The vendor archive that `tiny-dfr` needs
is not yet a release asset, and no signed index exists at the publish prefix.
