---
sidebar_position: 1
sidebar_label: "Ohio (Tuna Desktop)"
title: "Ohio (Tuna Desktop)"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/ohio
---

<p align="center">
  <img alt="Ohio" src="https://raw.githubusercontent.com/tuna-os/ohio/testing/files/tuna/branding/ohio-lettermark-dark.svg" width="320" />
</p>

<p align="center">
  <a href="https://github.com/tuna-os/ohio/actions/workflows/build-ohio.yml"><img alt="Build" src="https://github.com/tuna-os/ohio/actions/workflows/build-ohio.yml/badge.svg?branch=testing" /></a>
  <a href="https://github.com/tuna-os/ohio/actions/workflows/test-plain-install.yml"><img alt="Plain install" src="https://github.com/tuna-os/ohio/actions/workflows/test-plain-install.yml/badge.svg?branch=testing" /></a>
  <a href="https://github.com/tuna-os/ohio/actions/workflows/test-luks-install.yml"><img alt="LUKS install" src="https://github.com/tuna-os/ohio/actions/workflows/test-luks-install.yml/badge.svg?branch=testing" /></a>
</p>

Ohio is [Bluefin Dakota](https://github.com/projectbluefin/dakota) with [Tuna Desktop](https://github.com/tuna-os/tuna-desktop) in place of GNOME Shell. It is a bootc image built entirely from source with BuildStream on [GNOME OS](https://os.gnome.org/), and it is part of [TunaOS](https://github.com/tuna-os/tunaOS).

<p align="center">
  <a href="https://github.com/tuna-os/ohio/tree/ci-screenshots/verification"><img alt="Ohio's Tuna desktop after a fresh install: a terminal running fastfetch" src="https://raw.githubusercontent.com/tuna-os/ohio/ci-screenshots/verification/desktop-fastfetch.png" width="720" /></a>
</p>
<p align="center"><sub>The latest passing <a href="https://github.com/tuna-os/ohio/blob/testing/.github/workflows/test-plain-install.yml">install test</a>: <code>:testing</code> installed in QEMU, first boot logged in to Tuna, and fastfetch in a terminal on the desktop, read back by OCR. The image digest and CI run are in <a href="https://github.com/tuna-os/ohio/blob/ci-screenshots/verification/provenance.json">provenance.json</a>.</sub></p>

## Get Ohio

**Get Escape Hatch:** [Escape Hatch](https://github.com/tuna-os/escape-hatch/releases) is the app that puts Ohio on a computer. On Linux it can move this computer to Ohio: open it, pick Ohio, and follow the move. It does not offer Ohio for USB writing yet, so for a stick, use the browser builder below.

**Or build the ISO in your browser:** [open the builder with Ohio filled in](https://iso.tunaos.org/?image=ghcr.io/tuna-os/ohio:stable). Build the ISO, download it, write it to a USB stick with [balenaEtcher](https://etcher.balena.io/), and boot it. The builder does not list Ohio yet, so the link fills in the image for you.

**Already running a bootc system?** Switch in place and keep your accounts and data:

```sh
sudo bootc switch ghcr.io/tuna-os/ohio:stable
```

Use `:testing` for the daily build.

**Secure Boot on?** Ohio's kernel and boot loader are signed with Ohio's own key, so with Secure Boot on, Ohio boots only after that key is enrolled. A key enrolled for Bluefin or Dakota does not count, nor does the Dakota key that older Ohio installs enrolled. This applies to `ohio-nvidia` too:

1. If your disk unlocks with the TPM, have your disk passphrase or recovery key ready: changing Secure Boot can make the disk ask for it.
2. Turn Secure Boot off in your firmware settings, before you switch or before you update an older Ohio install.
3. Switch or update, and boot Ohio.
4. Run `ujust enroll-secure-boot-key` and reboot. Its prompts still say "Dakota's key"; the key it enrolls is Ohio's.
5. In the blue MokManager screen, choose "Enroll MOK", "Continue", "Yes", type the password `dakota`, and choose "Reboot".
6. Turn Secure Boot on again in your firmware settings.

If Ohio does not work for you, `sudo bootc rollback` returns to the previous deployment.

**Switching from Bluefin with `bluefin-cli` from Homebrew?** The old `ublue-os/experimental-tap` no longer has it, so it stops updating and each terminal greets you twice. Ohio moves it to `tuna-os/tap` when you log in. If that fails (see `journalctl --user -u ohio-bluefin-cli-migrate`), run:

```sh
brew tap tuna-os/tap
brew uninstall --ignore-dependencies bluefin-cli
brew install tuna-os/tap/bluefin-cli
```

**NVIDIA GPUs:** `ghcr.io/tuna-os/ohio` is the non-NVIDIA image (AMD, Intel, and Nouveau). To keep the proprietary NVIDIA driver stack (open kernel modules), switch to `ghcr.io/tuna-os/ohio-nvidia` instead:

```sh
sudo bootc switch ghcr.io/tuna-os/ohio-nvidia:stable
```

Use `:testing` for the daily build. `ohio-nvidia:stable` moves in lockstep with `ohio:stable` (same commit, same gates), and the first `:stable` tag appears with the first lockstep promotion after this change. Until then, use `ghcr.io/tuna-os/ohio-nvidia:testing`.

Hardware floor: Turing and newer only (GTX 16xx, RTX 20xx–50xx). Pascal and older GPUs are not supported by this image. CI proves the image is well-formed, but real-hardware validation is still pending, so the variant is experimental ([#201](https://github.com/tuna-os/ohio/issues/201)).

Coming from `dakota-nvidia`? Switch to `ohio-nvidia`, not `ohio`, to keep the driver. After rebooting, check `lspci -nnk | grep -A3 -E 'VGA|3D|Display'` for `Kernel driver in use: nvidia`, and run `nvidia-smi`. `sudo bootc rollback` returns to the previous deployment.

Switching an NVIDIA machine to the base `ghcr.io/tuna-os/ohio` image removes the proprietary driver stack so the NVIDIA GPU falls back to Nouveau (or the integrated GPU handles display). On boot without NVIDIA kernel modules, `ohio-nvidia-migrate` backs up and removes unmodified stock `/etc` NVIDIA module requests, modprobe rules, vendor ICDs, and dangling NVIDIA unit links without overwriting local customizations. After rebooting, check active GPU drivers with `lspci -nnk | grep -A3 -E 'VGA|3D|Display'`, or return to the previous deployment with `sudo bootc rollback`.

**How Ohio ships:** there is no `.iso` file to download. The published medium is the installer image `ghcr.io/tuna-os/ohio-installer:ohio-tuna-<date>` on GHCR, cosign-signed. The browser builder and Escape Hatch stream it and write the ISO or the stick. The Live ISO is built, signed, and boot-tested in CI.

**Why the builder does not list Ohio yet:** Ohio is published, but the builder catalog covers tunaOS's own images only. Ohio is a sibling image, and the catalog has no path for siblings yet. Closing that gap is what lets the builder list Ohio and Escape Hatch write it to a USB stick, as they do for the other images.

[tunaos.org](https://tunaos.org/download#ohio) recommends Ohio for the Tuna desktop, as an alpha.

> [!WARNING]
> **Alpha.** Use a VM or a machine you can reinstall. Remaining parity work is tracked in [#6](https://github.com/tuna-os/ohio/issues/6); it does not block the tunaos.org listing.

## What is different from Dakota

Ohio follows `projectbluefin/dakota`: [merge-dakota](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/merge-dakota.yml)
opens a pull request with its newest green build every day. Its own changes:

- **Tuna Desktop replaces GNOME Shell and Mutter.** `elements/tuna/meta-gnome-core-shell.bst` builds GNOME's core without them, and `elements/tuna/tuna-desktop.bst` builds Tuna Desktop from its `main` branch. [track-tuna-desktop](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/track-tuna-desktop.yml) bumps it.
- **The login screen is Tuna's greeter on GDM's daemon** (`elements/tuna/greeter.bst`). Tuna is GDM's `FallbackSession`, and the GNOME Shell sessions are removed.
- **Runa Tuna, an experimental second session** (`elements/tuna/runa.bst`): the same desktop with its shell and settings drawn by [Rune](https://github.com/anomalyco/rune) instead of GTK. Pick "Runa Tuna (experimental)" at the login screen; Tuna Desktop stays the default. It needs Vulkan; without it, the GTK shell starts in its place. [What it can't do yet](https://github.com/tuna-os/tuna-desktop/blob/claude/upbeat-dirac-m6jn8d/docs/spec/runa/surfaces.md).
- **First-boot setup is GNOME Initial Setup, hosted by Tuna.** A fresh install with no account starts it in Tuna's restricted `--initial-setup` mode.
- **TunaOS wallpaper, fastfetch and accent, and Blueshell as the terminal.** No Bluefin art or fastfetch; Blueshell replaces Ghostty everywhere a terminal opens ([docs/branding.md](https://github.com/tuna-os/ohio/blob/testing/docs/branding.md)).
- **TunaOS branding.** The mark is the Noto Emoji ear of corn 🌽 with Ohio's name (`files/tuna/branding/`), on the login screen, in the About dialog and on the boot splash.
- **Tuna extensions in place of GNOME Shell extensions.** There is no GNOME Shell to run Dakota's extensions in, so they stay out of the image. Their behaviour comes from Tuna Desktop instead ([extension ports](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extension-ports.md)):
  - Caffeine, AppIndicator, fuzzy app search, Bazaar, Gradia and the audio device hider and renamer are built into Tuna's shell.
  - Dash to Dock, Blur my Shell and Tiling Shell are native Tuna features.
  - Valent (in place of GSConnect, owner decision; its Flatpak is preinstalled), Custom Command Menu and BudsLink run as Tuna extensions and are on by default, as in Dakota.
  - Tailscale, Sync Folder Toggle and Power Status Color are Tuna extensions too. Turn them on in Extensions.

  `elements/tuna/extension-defaults.bst` sets these defaults and keeps Dakota's dconf keyfiles.
- **Speech through Spiel, with a Piper voice.** [Spiel](https://project-spiel.org/) and its eSpeak NG and Piper (libpiper) providers ship as system D-Bus services, from Tuna's forks, with one high-quality English Piper voice, `en_US-ljspeech-high` (public domain, pinned with its `MODEL_CARD`). Orca, with tuna-os/orca-spiel's Spiel-parity patches, speaks through Spiel with eSpeak NG by default; Speech Dispatcher's default module is Spiel too (speechd-spiel), so `spd-say` and read-aloud apps get Piper. Switch Orca back to Speech Dispatcher in its Preferences. [docs/speech.md](https://github.com/tuna-os/ohio/blob/testing/docs/speech.md) covers the defaults, adding voices and the licences.

## Status

| Check | Where | State |
|---|---|---|
| Image builds, signs and publishes | [build-ohio](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/build-ohio.yml), nightly | passing |
| Live ISO boots (`OHIO_LIVE_READY` on serial) | [build-iso](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/build-iso.yml) | passing |
| Plain install, then boot to the Tuna desktop with fastfetch in a terminal | [test-plain-install](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/test-plain-install.yml) | passing |
| LUKS install, Plymouth unlock, then boot | [test-luks-install](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/test-luks-install.yml) | passing |
| Speech: Spiel speaks with Piper, Orca on Spiel echoes keys through eSpeak NG and follows Say All by marks, `spd-say` speaks through Spiel (every audio check fails on silence) | [test-plain-install](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/test-plain-install.yml), step "Speech proof" | new |
| Utah OSTree to Ohio on btrfs+LUKS (`bootc-migrate`) | [media-writer#31](https://github.com/tuna-os/escape-hatch/pull/31) | passing on a branch run |

Remaining parity work is tracked in [#6](https://github.com/tuna-os/ohio/issues/6). Tuna Desktop's own state is in its [v1 checklist](https://github.com/tuna-os/tuna-desktop/blob/main/docs/v1.md).

## Try it

Ohio is alpha: use a VM or a machine you can reinstall. Download routes are in [Get Ohio](#get-ohio) above.

**Verify the image signature.** CI signs each digest twice with cosign: once with no key, and once with Ohio's key, [`files/tuna/signing/tuna-os.pub`](https://github.com/tuna-os/ohio/blob/testing/files/tuna/signing/tuna-os.pub). An installed Ohio takes an update only when it has the key signature. Both checks need cosign 3.0 or later; cosign 2.x does not find the keyless signature and reports `no matching signatures`.

```sh
cosign verify ghcr.io/tuna-os/ohio:testing \
  --certificate-identity-regexp '^https://github\.com/tuna-os/ohio/\.github/workflows/build-ohio\.yml@refs/heads/testing$' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

The key signature, from a checkout of this repository (an installed Ohio has the same key at `/usr/lib/pki/containers/tuna-os.pub`):

```sh
cosign verify --key files/tuna/signing/tuna-os.pub --new-bundle-format=false \
  ghcr.io/tuna-os/ohio:testing
```

**Live ISO.** [build-iso](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/build-iso.yml) builds `ohio-live-<date>-<sha>.iso`, signs the ISO bytes with Sigstore (a `.bundle` beside each ISO) and boot-tests it. The ISO is kept as a GitHub Actions artifact; nothing goes to R2. User media is moving to ghcr.io the TunaOS way ([tunaOS ADR 0018](https://github.com/tuna-os/tunaOS/blob/main/docs/adr/0018-image-installer-suite-and-fisherman-retirement.md)): a signed installer image that the browser builder and Escape Hatch fetch and write. An installed system follows the stream of the ISO it came from.

## Image streams

| Tag | What it is |
|---|---|
| `:testing` | Daily builds from the `testing` branch, also tagged `:latest`, `:nightly`, `:testing-<date>`, `:nightly-<date>` and the commit SHA. |
| `:stable` | A `:testing` build promoted by [promote-stable](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/promote-stable.yml), also tagged `:stable-<date>`. Promotion copies the signed digest after that digest has passed a live ISO boot, a plain install and a LUKS install, then builds, signs and boot-tests the stable ISO in CI. The ISO stays a CI artifact. [rollback-stable](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/rollback-stable.yml) moves it back. |
| `:branch-<name>` | A manual [build-ohio](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/build-ohio.yml) run on another branch, unsigned, so a pull request's image can go through the install tests (`test-plain-install.yml` with `payload_ref`) before it merges. Not for use. |

## Building from source

```sh
just bst build oci/bluefin.bst
just export
```

See [AGENTS.md](https://github.com/tuna-os/ohio/blob/testing/AGENTS.md) for the contributor workflow, and [docs/](https://github.com/tuna-os/ohio/blob/testing/docs) for design notes inherited from Dakota, which are being brought over to Ohio as they are updated.

## Credits

Ohio stands on [Project Bluefin](https://projectbluefin.io)'s Dakota, [GNOME OS](https://os.gnome.org/) and [freedesktop-sdk](https://freedesktop-sdk.io/). Its mark uses [Noto Emoji](https://github.com/googlefonts/noto-emoji) (Apache 2.0) and [Baloo 2](https://github.com/EkType/Baloo2) (SIL OFL 1.1).
