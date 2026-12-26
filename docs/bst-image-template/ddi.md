---
sidebar_position: 2
title: "Discoverable Disk Image (DDI)"
---

The DDI example is an **opt-in starting point**, not a second default build.
It checks out the same composed `oci/image.bst` artifact as the bootc build,
exports its root filesystem, then uses pinned mkosi 27.1 to format a disk
image. mkosi is configured for a custom distribution with no package list:
BuildStream owns the packages; mkosi is only responsible for the disk,
partitions, UKI and split artifacts.

## Build the example

On a Linux host with BuildStream's existing `just bst` prerequisites,
`uv`/`uvx`, `git`, and the host tools required by mkosi (`podman`, systemd-repart,
ukify and filesystem utilities):

```sh
examples/mkosi-ddi/build.sh
```

The script builds and checks out `oci/image.bst`, not
`oci/layers/image.bst`: the final OCI artifact includes Dakota's boot layer
(kernel, modules, initramfs and EFI boot files) alongside the composed root
filesystem. Podman exports that merged tree as a tar input for mkosi. Output
goes to `.build-ddi/output/` and includes the disk, split partitions, UKI,
repart definitions, roothash, and a `SHA256SUMS` manifest. The build downloads
mkosi 27.1 from its pinned systemd/mkosi git tag via `uvx`, so `git` is required
on the host; mkosi itself has no package list, tools tree or package
installation configured.

To change the output location, set `DDI_BUILD_DIR` to a directory inside the
repository (for example `DDI_BUILD_DIR=.build-ddi-local`). The BuildStream
container only mounts the repository at `/src`, so paths outside it cannot be
used for artifact checkout.

The opt-in [Build and boot the DDI example workflow](https://github.com/tuna-os/bst-image-template/blob/main/.github/workflows/mkosi-ddi.yml)
is manually triggered from GitHub Actions. It builds the same `oci/image.bst`
rootfs, checks that mkosi emitted the disk, UKI, root partition and checksums,
then boots the disk with QEMU/OVMF and requires a serial login prompt. Its
uploaded artifact contains the split output and boot logs. It does not run on
push and does not change the default bootc build.

The shipped `sysupdate.d/*.transfer` files are **templates**, not a
production-ready update service. Replace the `example.invalid` URL, publish
the matching split artifacts and manifest over HTTPS, and align the version
patterns and partition labels/types with the actual repart output and the
target disk layout. In particular, a complete A/B layout and its existing
update slots must be designed before running sysupdate against an installed
machine. `Verify=no` is only for this unsigned example: it allows the
SHA256SUMS hashes to detect transfer corruption but does not authenticate the
manifest. For real deployments, sign `SHA256SUMS` and enable verification.

Run `bash tests/mkosi-ddi-update-dry-run.test.sh` to exercise sysupdate's
non-mutating `check-new` operation. The test serves synthetic v1 and v2 root,
verity and UKI files with a SHA256SUMS manifest over localhost, adapts the
shipped transfer patterns to temporary regular-file targets, and verifies
that sysupdate selects the complete v2 candidate without changing v1. The
manual workflow runs this test with the host's `systemd-sysupdate` before its
image build. This confirms manifest discovery, matching and version
coordination; it does not apply an update or validate a real A/B disk layout.

The composed bootc rootfs and boot layer are not guaranteed to be a
systemd-native DDI layout; partition mounts, `/etc`, initramfs behavior and
sysupdate target matching still need validation against an installed image.
First-boot grow, LUKS/TPM enrolment, A/B design and a real update run remain
follow-up work.

## Choose bootc or DDI

| | bootc (default) | DDI (opt-in example) |
| --- | --- | --- |
| Updates | `bootc upgrade` pulls the signed OCI image from GHCR. | `systemd-sysupdate` fetches split artifacts and a manifest from plain HTTPS hosting; GHCR/ORAS is not a sysupdate source. |
| Signing | CI keylessly cosign-signs the OCI image; optional key-based signing is documented in [Signing](https://github.com/tuna-os/bst-image-template/blob/main/docs/signing.md). | The example is unsigned. Secure Boot/UKI and verity signing need a separate key and enrollment plan; cosign signatures do not carry over. |
| Install | Use the [live ISO](https://github.com/tuna-os/bst-image-template/blob/main/docs/iso.md), or another bootc installer. | Write the DDI to disk with `systemd-repart`/`mkosi burn` or an equivalent writer. Reusing the live ISO to install it is not supported. |
| Rollback | `bootc rollback` selects the prior deployment. | Rollback depends on the disk's A/B slots and sysupdate transfer design; this example does not yet validate it. |
| Hosting | GHCR is the normal image registry. | Host split artifacts and `SHA256SUMS` on a plain HTTPS server. GitHub Releases have per-asset size limits; Pages and other static hosting have their own storage and bandwidth limits. |
| Best fit | Choose this for the supported template path, live-ISO installer and registry-based updates. | Choose this if you specifically want systemd-repart, UKIs and systemd-sysupdate and can own disk layout, signing, hosting and recovery. |

The DDI output is not signed just because the default bootc image is
cosign-signed. Treat the unsigned sample as a development artifact only.
