---
sidebar_position: 13
title: "The EL10 and Fedora 44 copies of nvidia-driver-selinux"
---

`ghcr.io/tuna-os/tunaos-packages:nvidia-driver-selinux-el10` (from negativo17
`epel-10`) and `:nvidia-driver-selinux-fc44` (from `fedora-44`, for Bonito) each
hold one unmodified package from negativo17.org. tunaOS uses them only when that
site does not answer (tuna-os/tunaOS#6060). The package is `noarch`, so x86_64
and aarch64 use the same image. `<dist>` below is `el10` or `fc44`.

The owner approved this package only. A copy of another package needs a new
decision.

| File in `/repository` | Purpose |
|---|---|
| `nvidia-driver-selinux-<version>.<dist>.noarch.rpm` | The upstream file, with the upstream signature |
| `nvidia-driver-selinux-<version>.<dist>.src.rpm` | The source. The licence is GPL-3.0-only, so the source goes with the binary |
| `provenance.json` | Source URL, version and SHA-256 of both files, and the signing key |

## Signatures

- negativo17 signs the RPM. The workflow checks it against
  `packaging/keys/RPM-GPG-KEY-negativo17`, fingerprint
  `0C5D 0F47 0484 AE2F C40A 9B65 97F3 0089 93E8 909B`.
- The committed key came from negativo17.org on 2026-12-22. Its fingerprint is
  the same as that of the copy that the secureblue project committed on
  2026-03-31.
- The workflow signs the image digest with keyless cosign.

## Refresh

`copy-nvidia-driver-selinux.yml` runs each day. It publishes only if the
upstream package changed. The tag moves after all checks, so a failed run leaves
the last good copy in place. A failed run opens one issue in this repository,
and the next good run closes it.

The run stops for a person if the licence, the key, the architecture or the
dist tag changes. It also stops if the site offers an older version, or new
files under the same version.

tunaOS pins the image by digest. Renovate proposes the new digest there.
