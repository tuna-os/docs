---
sidebar_position: 4
title: "branding"
---

Ohio is a TunaOS image, so it follows the TunaOS branding contract
([tuna-os/tunaOS docs/BRANDING.md](https://github.com/tuna-os/tunaOS/blob/main/docs/BRANDING.md)):
the variant is the brand, and "TunaOS" appears only in the About page and in
fastfetch. Dakota's Bluefin wallpapers, fastfetch and terminal choice do not
ship. This page lists each surface, the element that provides it, and the
check that proves it on an installed system.

## Source of the brand

The brand comes from `tunaos.toml` in tuna-os/tunaOS: the
`[[sibling_images]]` record `ohio`, `[project]` and `[defaults.branding]`.
`branding/tunaos.pin` names the tunaOS commit. Renovate moves that pin.
`scripts/render-branding.sh` runs the
[tunaOS renderer](https://github.com/tuna-os/tunaOS/blob/main/scripts/branding/render-sibling-branding.py)
at that commit and writes `files/branding/generated/`. Do not edit those
files.

`scripts/test_branding.py` fails when they differ from the pinned
config. It also runs `scripts/check-branding-hardcodes.sh`, which fails on
a brand value outside the generated files.

The drawn marks and lettermarks in `files/tuna/branding/` are artwork that
tunaOS's generators made. The build does not render them.

## Surfaces

| Surface | What Ohio ships | Element |
|---|---|---|
| Identity | os-release `NAME`/`PRETTY_NAME`, `LOGO`, `ANSI_COLOR`, the URLs, `CPE_NAME` and `DEFAULT_HOSTNAME` from `tunaos.toml`; the NVIDIA and gaming builds name themselves in `VARIANT` | `include/os-release.yml` (rendered `os-release`) |
| Marks | the Noto Emoji fish with Ohio's name, on the login screen, About and the boot splash; the same mark under the `tunaos` icon name for `LOGO` | `bluefin/common.bst`, `tuna/branding.bst` ([files/tuna/branding/README.md](https://github.com/tuna-os/ohio/blob/testing/files/tuna/branding/README.md)) |
| Wallpaper | TunaOS's anime painting for the generic fish, `/usr/share/backgrounds/tunaos/tunaos-default.jpg` (also `ohio.jpg`), for the light and dark styles and the lock screen, and listed in Settings' Appearance page | `tuna/branding.bst` |
| Accent | the record's `gnome_accent` as the schema default, which every session reads unless its own settings change it | `tuna/branding.bst` (rendered `zz1-tunaos-ohio-accent.gschema.override`) |
| fastfetch | TunaOS's layout, rendered: the name as a two-tone lettermark in the accent, then `<name> · part of <project>, built on <base>` and the system. Plain `fastfetch` reads `/etc/xdg/fastfetch/config.jsonc` after the user's own config; `neofetch` runs `fastfetch` | `tuna/branding.bst`; `bluefin/common.bst` removes common's `ublue-fastfetch` aliases |
| Boot splash | `splash` on every install and upgrade (bootc `kargs.d`, never `quiet`), and Plymouth's bgrt theme: the firmware logo with Ohio's boot logo as the watermark, in the initramfs, so the LUKS passphrase prompt is graphical | `tuna/splash-kargs.bst`, `bluefin/plymouth-bluefin-theme.bst` (replaces GNOME OS's theme in the junction, so the initramfs carries it) |
| Terminal | Blueshell, the only terminal | `tuna/blueshell.bst` |
| Identity file | `/usr/share/tunaos/identity.env`, which TunaOS's desktop scripts and checks read | `tuna/branding.bst` (rendered) |
| Runtime check | `tunaos-sibling-branding.service` prints `TUNAOS_BRANDING_OK` or `TUNAOS_BRANDING_FAIL` at each boot; the ISO boot gate needs `TUNAOS_BRANDING_OK` | `tuna/branding.bst` (rendered) |

### Wallpaper

TunaOS ships one anime wallpaper per image, with no light and dark pair, and
no other art. Images that use the generic 🐟 mark and the blue accent
(albacore, stingray, wolffish) use albacore's painting, and so does Ohio,
whose mark is the same fish. `tuna/branding.bst` fetches it from tunaOS at a
pinned commit and checks it against the sha256 in tunaOS's
[anime-wallpaper record](https://github.com/tuna-os/tunaOS/blob/main/docs/branding/anime-wallpapers.md).
GNOME's own backgrounds (`gnome-backgrounds`) stay installed for users to
choose.

### Terminal

Blueshell (`tuna-os/blueshell`) is Ghostty's terminal with Ptyxis's
interface and its Toolbox, Distrobox and Podman tabs. It replaces Dakota's
Ghostty and is built into the image from source, as Ghostty was, so a
first boot without a network still has a terminal and every launch path
can name it:

- `xdg-terminal-exec` lists `org.tunaos.blueshell.desktop` first for the
  Tuna session's desktop names (`tuna-` and `gnome-xdg-terminals.list`) and
  for callers with none (`/etc/xdg/xdg-terminals.list`).
- Ctrl+Alt+T and Ctrl+Alt+Return run `xdg-terminal-exec`
  (`files/dconf/06-dakota-keybindings`).
- Run a Command's Ctrl+Return reads
  `org.gnome.desktop.default-applications.terminal`, set to
  `xdg-terminal-exec`.
- The dock pins Blueshell after Files. Tuna Desktop reads the dock from
  `org.gnome.shell favorite-apps`, so Ohio installs GNOME Shell's settings
  schemas without GNOME Shell (`tuna/gnome-shell-schemas.bst`); without
  them the dock shows GNOME's built-in favourites and cannot pin.
- Files' "Open in Blueshell" entry comes from Blueshell's Nautilus
  extension.

The binary's built-in application id is Ghostty's, so the launcher passes
`--class=org.tunaos.blueshell` and its windows match Blueshell's desktop
file. Ghostty's own desktop file stays hidden and renamed, for windows
started without `--class`. Ghostty's icon is not licensed to Blueshell and
is not installed.

The pin is a `ptyxis-port` commit, the branch Blueshell's Flatpak is
published from: the last release, v1.3.1, predates the app id
`org.tunaos.blueshell` and Blueshell's names in windows and notifications.
To move it, pick a commit whose CI passed and run
`python3 files/scripts/generate_blueshell_sources.py <commit>`, which pins
the source archive, regenerates its Zig dependency graph and moves
`tuna/blueshell-zig.bst` to the Zig series the commit needs.

## Licences

| Asset | Licence |
|---|---|
| Wallpaper | tuna-os/tunaOS, Apache-2.0; generated artwork recorded in tunaOS's anime-wallpaper record |
| Marks and lettermarks | Noto Emoji (Apache-2.0), Baloo 2 (OFL-1.1) |
| fastfetch lettermark | made with tunaOS `scripts/branding/make-fastfetch-logos.py` (pyfiglet 1.0.4, ANSI Shadow) |
| Blueshell | MIT (Ghostty, Blueshell, its icon) and GPL-3.0-or-later (ptyxis-agent) |
| GNOME Shell schemas | GPL-2.0-or-later (gnome-shell 51.1) |

## Verification

- `python3 -m unittest scripts.test_branding` (in `just validate`) checks
  the sources: the defaults, the terminal lists, the pins and the removed
  Bluefin files.
- [test-plain-install](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/test-plain-install.yml) runs
  `scripts/branding-proof.sh` on the installed system, in the logged-in
  session: the wallpaper keys resolve to `tunaos-default.jpg` with
  albacore's bytes, the accent is the record's, plain `fastfetch` draws the
  lettermark and `<name> · part of <project>`, `verify-sibling-branding`
  passes, and `xdg-terminal-exec` picks
  Blueshell. `scripts/desktop-fastfetch-proof.sh` then opens Blueshell
  through `xdg-terminal-exec`, reads fastfetch back by OCR and checks the
  window is Blueshell's. The run uploads `desktop-wallpaper.png`,
  `desktop-fastfetch.png` and `branding-proof.log` as the
  `plain-e2e-desktop-<channel>` artifact.
- [test-luks-install](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/test-luks-install.yml) requires
  the installed boot to have `splash` and the passphrase prompt to be
  Plymouth's graphical splash with Ohio's watermark (`luks-unlock.py
  splash-check`, which finds the logo where bgrt draws it). The test boots
  with `plymouth.ignore-serial-consoles`, because a serial console otherwise
  puts Plymouth in text mode. The prompt is uploaded as
  `luks-e2e-screenshots-<channel>`.
