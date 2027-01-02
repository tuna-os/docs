---
sidebar_position: 5
title: "Branding"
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

A fix belongs in tunaOS. When Ohio needs one before tunaOS has it, put it in
`branding/patches/` as a patch against `files/branding/generated/`;
`scripts/render-branding.sh` applies it after rendering, and fails when it no
longer applies. Send the same change to tunaOS, and delete the patch when the
pin includes it.

`scripts/test_branding.py` fails when they differ from the pinned
config. It also runs `scripts/check-branding-hardcodes.sh`, which fails on
a brand value outside the generated files.

The drawn marks and lettermarks in `files/tuna/branding/` are artwork that
tunaOS's generators made. The build does not render them.

## Surfaces

| Surface | What Ohio ships | Element |
|---|---|---|
| Identity | os-release `NAME`/`PRETTY_NAME`, `LOGO`, `ANSI_COLOR`, the URLs, `CPE_NAME` and `DEFAULT_HOSTNAME` from `tunaos.toml`; the NVIDIA and gaming builds name themselves in `VARIANT` | `include/os-release.yml` (rendered `os-release`) |
| Marks | the Noto Emoji ear of corn (the record's `emoji`) with Ohio's name, on the login screen, About and the boot splash; the same mark under the `tunaos` icon name for `LOGO` | `bluefin/common.bst`, `tuna/branding.bst` ([files/tuna/branding/README.md](https://github.com/tuna-os/ohio/blob/testing/files/tuna/branding/README.md)) |
| Wallpaper | TunaOS's default anime painting (albacore's, a fish by the sea), `/usr/share/backgrounds/tunaos/tunaos-default.jpg` (also `ohio.jpg`), for the light and dark styles and the lock screen, and listed in Settings' Appearance page | `tuna/branding.bst` |
| Accent | the record's `gnome_accent` as the schema default, which every session reads unless its own settings change it | `tuna/branding.bst` (rendered `zz1-tunaos-ohio-accent.gschema.override`) |
| fastfetch | TunaOS's layout, rendered: the record's emoji as coloured ASCII art over the name, and beside it `<name> · part of <project>`, the base and the system. Plain `fastfetch` reads `/etc/xdg/fastfetch/config.jsonc` after the user's own config; `neofetch` runs `fastfetch` | `tuna/branding.bst`; `bluefin/common.bst` removes common's `ublue-fastfetch` aliases |
| Boot splash | `splash` on every install and upgrade (bootc `kargs.d`, never `quiet`), and Ohio's own Plymouth theme, `ohio`, in the initramfs, so the LUKS passphrase prompt is graphical ([Boot splash](#boot-splash)) | `tuna/splash-kargs.bst`, `bluefin/plymouth-bluefin-theme.bst` (replaces GNOME OS's theme in the junction, so the initramfs carries it) |
| Terminal | Blueshell Flatpak, the only terminal | `tuna/blueshell.bst` |
| Identity file | `/usr/share/tunaos/identity.env`, which TunaOS's desktop scripts and checks read | `tuna/branding.bst` (rendered) |
| Runtime check | `tunaos-sibling-branding.service` prints `TUNAOS_BRANDING_OK` or `TUNAOS_BRANDING_FAIL` at each boot; the ISO boot gate needs `TUNAOS_BRANDING_OK` | `tuna/branding.bst` (rendered) |

### Wallpaper

TunaOS ships one anime wallpaper per image, with no light and dark pair, and
no other art. Ohio has no painting of its own, so it uses albacore's, which is
TunaOS's default. `tuna/branding.bst` fetches it from tunaOS at a
pinned commit and checks it against the sha256 in tunaOS's
[anime-wallpaper record](https://github.com/tuna-os/tunaOS/blob/main/docs/branding/anime-wallpapers.md).
GNOME's own backgrounds (`gnome-backgrounds`) stay installed for users to
choose.

### Boot splash

Fireflies wander over the whole screen, above a corn field under a night sky.

![Boot, the passphrase prompt, Caps Lock and an offline update](https://raw.githubusercontent.com/tuna-os/ohio/testing/docs/images/boot-splash.png)

The theme is a Plymouth `script` theme (`files/plymouth/ohio/ohio.script`),
since `two-step` can only animate one fixed rectangle. It shows at boot,
shutdown, reboot and offline updates, and the fireflies keep flying behind the
passphrase prompt.

The script draws the prompt itself, so a change to it can lock people out of
their disk: test it at a real passphrase prompt. Plymouth's own code still
reads the keyboard and toggles the boot log on Escape.

- Unlike bgrt, there is no keyboard layout name under the box: the script API
  has none.
- The Caps Lock arrow is dropped after any change of screens, because the
  script keeps the keyboard it started with and asking a removed one crashes
  plymouthd.
- On a HiDPI screen Plymouth picks scale 2 and enlarges every image, so sizes
  stay right and edges are a little soft.
- The firmware's logo no longer shows under the splash.

`scripts/make-plymouth-theme.py` draws the images; the PNGs are committed. All
shapes are Ohio's own, and the name is the outline from the lettermark.

gnome-build-meta builds the initramfs from a fixed list that names bgrt and
two-step. Its patch `0111-initramfs-selected-plymouth-theme.patch` adds the
selected theme and its plugin; without it the passphrase prompt is in text
mode. `branding/patches/plymouth-ohio-theme.patch` selects the theme until
`tunaos.toml` does.

### Terminal

Blueshell (`tuna-os/blueshell`) is Ghostty's terminal with Ptyxis's
interface and its Toolbox, Distrobox and Podman tabs. It replaces Dakota's
Ghostty. Ohio builds no terminal into the image: `tuna/blueshell.bst` drops
a preinstall for `org.tunaos.blueshell` into
`/usr/share/flatpak/preinstall.d/`, and flatpak-preinstall.service installs
it on first boot from FlatPark, the signed remote already in the image
(`bluefin/firstboot-services.bst`). A person who removes it keeps it
removed. Every launch path then names the Flatpak's desktop file:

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
- Files' "Open in Blueshell" entry: `tuna/blueshell.bst` retargets Bluefin's
  Nautilus extension at `flatpak run org.tunaos.blueshell`.

No native Ghostty binary, hidden Ghostty desktop file or Ghostty icon
ships in Ohio. The Flatpak owns `org.tunaos.blueshell.desktop`, its icon
and its window class, so the dock, app grid and `xdg-terminal-exec` all
resolve to the same app.

## Licences

| Asset | Licence |
|---|---|
| Wallpaper | tuna-os/tunaOS, Apache-2.0; generated artwork recorded in tunaOS's anime-wallpaper record |
| Marks and lettermarks | Noto Emoji (Apache-2.0), Baloo 2 (OFL-1.1) |
| fastfetch art | tunaOS `scripts/branding/ascii/`, after Noto Emoji (Apache-2.0) |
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
  art and `<name> · part of <project>`, `verify-sibling-branding`
  passes, and `xdg-terminal-exec` picks
  Blueshell. A pull request installs `:testing`, so there, when the installed
  `verify-sibling-branding` fails, the pull request's copy judges the same
  system; every other run judges only the installed one. `scripts/desktop-fastfetch-proof.sh` then waits up to 10
  minutes for the first-boot preinstall of Blueshell, opens it through
  `xdg-terminal-exec`, reads fastfetch back by OCR and checks that the
  `org.tunaos.blueshell` Flatpak is running. Automatic login leaves the login
  keyring locked, so it types the test password into a keyring prompt that
  covers the terminal. The run uploads `desktop-wallpaper.png`,
  `desktop-fastfetch.png`, `branding-proof.log` and, after a failed terminal
  proof, `desktop-session-state.log` as the `plain-e2e-desktop-<channel>`
  artifact.
- [test-luks-install](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/test-luks-install.yml) requires
  the installed boot to have `splash` and the passphrase prompt to be
  Plymouth's graphical splash with Ohio's watermark (`luks-unlock.py
  splash-check`, which finds the name where the theme draws it). The fireflies
  never stop, so the test knows the theme is asking by its passphrase box
  (`entry.png`, where `ohio.script` centres it): move the box and
  `entry_box_shown` with it. The test boots
  with `plymouth.ignore-serial-consoles`, because a serial console otherwise
  puts Plymouth in text mode. The prompt is uploaded as
  `luks-e2e-screenshots-<channel>`.
