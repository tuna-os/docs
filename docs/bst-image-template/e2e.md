---
sidebar_position: 4
title: "End-to-end screenshots"
---

`scripts/e2e-install.py` boots the live ISO in QEMU with a virtual disk,
runs the installer through account-setup hand-over, captures screenshots of
each step (`step-01-live-welcome.png`, `step-02-account-setup.png`,
`step-03-install-finished.png`), and then boots the installed disk and
captures `step-04-disk-boot.png` once the display manager is running. Serial
logs (`install-serial.log`, `disk-serial.log`) are saved alongside the PNGs.

```sh
just iso-local                      # or `just iso` for the published image
just e2e-install .build-iso/<image>-live.iso e2e-out
```

`scripts/e2e-screenshots.sh` (`just e2e-screenshots`) is a simpler timed
capture for any disk image or ISO:

```sh
just e2e-screenshots .build-iso/<image>-live.iso e2e-out
```

`e2e-install.py` uses KVM automatically when `/dev/kvm` is writable, and locates
OVMF automatically. `e2e-screenshots.sh` does neither: to use KVM, set
`QEMU_ARGS="-enable-kvm -cpu host"`. Set `QEMU_MEMORY` (or `BOOT_WAIT` and
`QEMU_ARGS` for `e2e-screenshots.sh`) to suit the image. Run
`tests/e2e-install.test.sh` and `tests/e2e-screenshots.test.sh` to test the
scripts themselves (both use a fake QEMU).

## In a pull request

`scripts/e2e-comment.sh OUTDIR BASE_URL` writes the comment body: one image
per screenshot, under a hidden `<!-- e2e-screenshots -->` marker so the job
can find and update its comment. `BASE_URL` is wherever the job published the
PNGs (a PNG in an artifact has no public URL; use a branch, a release or a
Pages site). `tests/e2e-comment.test.sh` tests it.

`.github/workflows/e2e.yml` has two jobs. `e2e` runs on every pull request
with a read-only token and no secrets: it builds a live ISO of
`ghcr.io/<owner>/<image>:latest` with `just iso`, installs from it onto a
virtual disk and boots the installed disk with `scripts/e2e-install.py`,
uploads `e2e-out/` as the `e2e-out` artifact, and lists the files in the job
summary.

`post` runs after it, only for same-repo pull requests (fork PRs get the
artifact only). It has only `pull-requests: write`, runs no code from the PR
(it has no checkout), and lists only `step-NN*.png` names from
the artifact. It posts, or updates, a comment starting with the
`<!-- e2e-screenshots -->` marker that lists the captured steps and links to
the run, where the `e2e-out` artifact can be downloaded.

Follow-up: inline images. They need the PNGs published to a branch, which
needs `contents: write`, so `scripts/e2e-comment.sh` is not used by the
workflow yet.

The ISO holds the image that `main` published, not one built from the pull
request. The job fails until `build.yml` has published an image. In a copy of
the template that is not set up yet, it only runs the script tests.
