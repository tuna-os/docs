---
sidebar_position: 16
title: "TunaOS live ISO and install tests"
---

Ohio's live ISO follows the TunaOS contract shared with tuna-os/tromso and
tuna-os/xfce-linux (`docs/ci-and-iso-pipeline.md` in each), not Dakota's own
live ISO (`files/live-iso`, `iso/*.bst`, `just iso`, `daily-iso.yml`, see
[live-iso.md](https://github.com/tuna-os/ohio/blob/testing/docs/live-iso.md)). Dakota's design has its own installer and a btrfs
seed; the TunaOS one installs with fisherman from an offline OCI payload.
Both stay in the tree; only this one is wired to `ghcr.io/tuna-os/ohio`.

## Chain

```
Build Ohio (Multi-Runner) ──► ghcr.io/tuna-os/ohio:testing (cosign keyless)
        │ (workflow_run, testing only)
        ▼
build-iso.yml: verify publisher signature → pin digest → build ISO
        → Sigstore bundle over the ISO bytes → UEFI boot gate
        (OHIO_LIVE_READY + stable non-dark frame) → Actions artifacts (no R2)

test-plain-install.yml / test-luks-install.yml (PR on ISO inputs, weekly, dispatch):
debug ISO → fisherman install over SSH → reboot → (LUKS: Plymouth prompt, unlock)
        → installed GDM marker + stable frame; screenshots on `ci-screenshots`
```

## Build (`iso.justfile`, `ohio/`)

`just iso-sd-boot ohio` (imported from the root `Justfile`):

1. Resolve `ohio/payload_ref` to a digest. `scripts/prepare-payload.sh`
   squashes it to one layer, sets `ostree.final-diffid` (label and
   annotation) and adds `/usr/lib/bootc/install/50-live-root-mount.toml`.
   Ohio's own `00-defaults.toml` (files/bootc-install) is kept.
2. `just container ohio` builds `ohio/Containerfile`: a Debian stage builds a
   dmsquash-live initramfs from Ohio's kernel modules (with the
   `95ohio-isofile` Ventoy module and Ohio's bgrt Plymouth theme), then the
   final stage installs the installer Flatpak (`ohio/src/install-flatpaks.sh`)
   and the live session (`ohio/src/configure-live.sh`).
3. `scripts/embed-oci-payload.sh` exports the prepared image as a gzip OCI
   layout at `/usr/lib/tunaos/payload` and writes
   `/etc/bootc-installer/media-input.json` from its manifest and config.
   `usr-lib-tunaos-payload.mount` binds it read-only in the live session.
4. `ohio/src/build-iso.sh` assembles a systemd-boot UEFI ISO, volume
   `OHIO_LIVE`. The live command line has `splash` and no `quiet`.

The live session:

- `liveuser` (uid 1000), GDM autologin into the Tuna session
  (`FallbackSession=tuna`, AccountsService `Session=tuna`), initial setup off,
  no lock, blanking or sleep (`/etc/dconf/db/distro.d/99-ohio-live`).
- Dakota's live masks (updaters, first-boot jobs, ESP writers, swap file).
- The installer is `org.bootcinstaller.Installer`, the GNOME frontend from
  tuna-os/installer, in the ISO only. It is built into the ISO from the
  Flatpak OCI bundle `ghcr.io/tuna-os/bootc-installer:gnome-x86_64`, pinned
  by manifest digest (`INSTALLER_OCI_DIGEST`, Containerfile stage
  `installer-flatpak`): skopeo fetches it, `flatpak build-import-bundle
  --oci` imports it into a local repo, and `install-flatpaks.sh` installs it
  from a temporary `file://` remote that it deletes afterwards. No Flatpak
  remote of TunaOS is used (the `tuna-os` remote is not used anywhere).
  Bump the digest on purpose, from
  `skopeo inspect docker://ghcr.io/tuna-os/bootc-installer:gnome-x86_64`.
  `ohio/src/installer-app-id` names the app for both scripts and the
  Containerfile stage. The GNOME row of `INSTALLER-FRONTENDS.md`
  (tuna-os/tunaos) is this app.
- Tuna Desktop runs no XDG autostart, so the installer is the user unit
  `ohio-live-installer.service`, `WantedBy=tuna-session.target`.
- fisherman (bundled in the Flatpak) is linked at `/usr/local/bin/fisherman`;
  a missing binary fails the build. The shared `org.tunaos.Installer.install`
  polkit action plus the liveuser rule (also covering plain pkexec, which the
  GNOME frontend uses on a staged copy) let the session install.
- `live-ready.service` prints `OHIO_LIVE_READY` on ttyS0 after GDM starts and
  the payload is mounted. It is not proof of a rendered desktop:
  `ohio/src/luks-unlock.py wait-live` waits for a bright, stable frame.

## Publication (`build-iso.yml`)

Nothing is uploaded to R2 or anywhere outside GitHub. Every run keeps the
ISO, its checksum and its Sigstore `.bundle` as Actions artifacts (the ISO
for 7 days, the bundle for 14). A stable ISO (`release_channel: stable`, from
`promote-stable.yml`) must be pinned to an `ohio@sha256:` digest. User media
is moving to ghcr.io the TunaOS way (tunaOS ADR 0018): a signed installer
image, `ghcr.io/tuna-os/ohio-installer`, that the browser builder
(iso.tunaos.org) and Escape Hatch fetch and write.

Verify an ISO you downloaded from a run's artifacts with its bundle:

```bash
sha=$(sha256sum ohio-live.iso | cut -d' ' -f1)
cosign verify-blob --bundle ohio-live.iso.bundle \
  --certificate-identity https://github.com/tuna-os/ohio/.github/workflows/build-iso.yml@refs/heads/testing \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com "sha256:${sha}"
```

## Install tests

```bash
just debug=1 iso-sd-boot ohio    # debug=1: sshd on, liveuser/live
just plain-test-qemu ohio
just luks-test-qemu ohio         # passphrase: testpassphrase
```

The recipes run the fisherman shipped on the ISO with a recipe that creates
the user `ohiotest`: Ohio cannot yet run GNOME Initial Setup on Tuna
(tuna-desktop#1431), so without a user GDM would not show the Tuna greeter
the boot check waits for. Only the console arguments are changed after the
install, so the installed boot is visible on serial.

## Not ported (yet)

- tromso's `release-health.py` qualification artifacts. The stable channel
  itself is live: `promote-stable.yml` promotes a tested `:testing` digest to
  `:stable` (see Publication above and the README's image streams).
- tromso's `test.yml` round-robin: the install tests run on PRs that touch
  their inputs, weekly and on dispatch, and are not required checks.

## Troubleshooting log

This pipeline is exercised: the README's status table shows the live ISO
boot, plain install and LUKS install tests passing. Add a row (date, symptom,
measured cause, fix, run link) for each failure, as tromso's
`docs/ci-and-iso-pipeline.md` does.
