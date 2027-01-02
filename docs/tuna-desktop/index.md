---
sidebar_position: 1
sidebar_label: "Tuna Desktop"
title: "Tuna Desktop"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/tuna-desktop
---

Tuna Desktop is a slop reimplementation of GNOME Shell for
[TunaOS](https://github.com/tuna-os/tunaOS): the shell only, not the apps.
A Rust compositor built on
[Smithay](https://github.com/Smithay/smithay) supervises its
shell, [drawn with Rune](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0027-rune-shell.md): overview, app grid and search, quick settings, notifications,
calendar, lock screen, portals and accessibility. Apps are stock GNOME/GTK
apps run unchanged; Tuna does not reimplement them. The goal is to do
everything GNOME 51's shell does and respond faster at the same CPU and memory
cost. Every performance comparison so far ran in a virtual machine on the
llvmpipe software renderer; no physical-GPU result exists yet, so no GPU
performance claim is made ([hardware qualification](https://github.com/tuna-os/tuna-desktop/blob/main/docs/hardware-qualification.md)). It is an independent implementation, not a GNOME Shell fork: it does
not run GNOME Shell extensions or use private Mutter APIs. The project was
formerly named **Roost**; [packaging/README.md](https://github.com/tuna-os/tuna-desktop/blob/main/packaging/README.md#upgrading-from-the-former-name)
covers upgrading from the old packages.

![Tuna Desktop overview with Disks, System Monitor and Files open on the Marlin wallpaper](https://raw.githubusercontent.com/tuna-os/tuna-desktop/main/docs/walkthrough/hero-overview.png)

| App grid | Quick settings |
| --- | --- |
| ![Tuna Desktop app grid with the apps the Marlin image ships](https://raw.githubusercontent.com/tuna-os/tuna-desktop/main/docs/walkthrough/hero-app-grid.png) | ![Tuna Desktop quick settings with volume, wired network, Night Light, Dark Style and Do Not Disturb](https://raw.githubusercontent.com/tuna-os/tuna-desktop/main/docs/walkthrough/hero-quick-settings.png) |

| Calendar | Alt+Tab |
| --- | --- |
| ![Tuna Desktop calendar beside the empty message list](https://raw.githubusercontent.com/tuna-os/tuna-desktop/main/docs/walkthrough/hero-calendar.png) | ![Tuna Desktop Alt+Tab switcher with live window thumbnails](https://raw.githubusercontent.com/tuna-os/tuna-desktop/main/docs/walkthrough/hero-switcher.png) |

![Tuna Desktop lock screen clock over the blurred wallpaper](https://raw.githubusercontent.com/tuna-os/tuna-desktop/main/docs/walkthrough/hero-lock.png)

Frames from the TunaOS Marlin image booted in a CI virtual machine. The
[overview demo](https://github.com/tuna-os/tuna-desktop/blob/main/docs/walkthrough/overview-demo.mp4)
([GIF](https://github.com/tuna-os/tuna-desktop/blob/main/docs/walkthrough/overview-demo.gif), [provenance](https://github.com/tuna-os/tuna-desktop/blob/main/docs/walkthrough/README-media.md))
and the [walkthrough](https://github.com/tuna-os/tuna-desktop/blob/main/docs/walkthrough.md) show every feature as it looks
today.

The shell that starts by default is [Runa](https://github.com/tuna-os/tuna-desktop/blob/main/runa/README.md). The GTK4/libadwaita
shell is deprecated: it starts where Runa can't draw, and takes fixes only. New
shell features go to Runa ([ADR 0027](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0027-rune-shell.md)).

## How it compares with GNOME Shell

Tuna Desktop copies GNOME 51's shell, element by element. It is a beta,
and most of the shell is still catching up: 71 of 108 rows in the
[parity ledger](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity-ledger.md) are partial, and v1 is not declared.
Where it already does better, the numbers below are measured, not promised.
All of them come from virtual machines on software rendering.

**If the shell crashes, your apps keep running.** The panel, overview and
menus run in their own process. Kill it and the compositor restarts it,
with every window still open. Recorded 2026-11-29, with three GNOME apps
open. A crash of the compositor itself still ends the session, as a GNOME
Shell crash does.

**Scrollable tiling is built in.** Super+Shift+T turns a workspace into a
strip of columns, niri style. GNOME needs an extension for this. The layout
is proven in the nested session; a few niri behaviors differ, like the view
stopping at the strip's ends instead of running past and snapping back.

**It answers faster and uses less memory, on the paired benchmark.** Whole
session CPU, median: 6.0% of one core against GNOME's 20.0%. Overview opens
in 200 ms at p95 against GNOME's 543 ms. Whole session memory: 706 MiB
against 877 MiB. Run 48617814933, 2026-12-10. A second benchmark harness
measures the same machines differently and shows Tuna using more CPU at
idle and in the overview; the two disagree, and neither runs on real
hardware yet.

**Small extras, all off by default.** Automatic screen brightness,
magnifier zoom by scrolling, a battery gauge, and a Mosaic window layout.
Each is an opt-in setting, proven by its own gate.

**Where GNOME is still ahead.** GNOME Shell extensions do not load in Tuna
Desktop. Colour management and HDR are not there yet. The login screen is
still GDM's own greeter. And Tuna runs GNOME's daemons underneath, so a new
GNOME release can change what it has to serve.

The [project site](https://tuna-os.github.io/tuna-desktop/) shows every
claim above beside the run or recording it came from.

## Status

**Beta, not yet a daily driver.** The latest prerelease is the newest
`v1.0.0-beta.N` on the [releases page](https://github.com/tuna-os/tuna-desktop/releases),
with its notes in [docs/releases/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/releases). v1 has not been declared:
[docs/v1.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/v1.md) is the public v1 checklist with the current
evidence for each item, and the [parity ledger](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity-ledger.md)
records, capability by capability, how Tuna Desktop measures against
GNOME 51.

Tuna Desktop ships as the `tuna` flavor of the TunaOS bootc images. Marlin
(Arch-based) is the GNOME 51 comparison platform
([ADR 0008](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0008-v1-beta-track-and-release-scope.md)). A
Debian-format package exists for development hosts. Hardware sessions are
tested on virtual KMS in CI; physical GPU qualification is still open.

## Try it

- **In a virtual machine**, without installing anything but Corral, on Linux
  or macOS with QEMU, Podman and cosign v3
  ([prerequisites](https://github.com/tuna-os/tuna-desktop/blob/main/docs/install.md#test-drive-in-a-vm-one-command)):

  ```sh
  curl -fsSL https://raw.githubusercontent.com/tuna-os/tuna-desktop/main/scripts/try-tuna-desktop | bash
  ```

  It verifies the image signature before downloading and refuses an
  unsigned build. The trial boots Ohio (`ghcr.io/tuna-os/ohio:stable`),
  the published stable image that ships Tuna Desktop
  ([details](https://github.com/tuna-os/tuna-desktop/blob/main/docs/install.md#test-drive-in-a-vm-one-command)).

- **Install Ohio** on real hardware, the TunaOS image that ships Tuna
  Desktop: [build the live ISO in your browser with Ohio filled in](https://iso.tunaos.org/?image=ghcr.io/tuna-os/ohio:stable),
  download it, and write it to a USB stick with balenaEtcher. There is no
  direct `.iso` file to download; the ISO is built from the published
  image. Ohio is also listed on the [download page](https://tunaos.org/download#ohio),
  and the [Ohio repo](https://github.com/tuna-os/ohio#get-ohio) covers the
  same routes plus `bootc switch` and Escape Hatch.

- **On other distros** (packaging from #1365; none is published yet, so
  build from this checkout):

  | Distro | Command |
  |---|---|
  | Nix | `nix run github:tuna-os/tuna-desktop#nested` (flake) |
  | Fedora 45 | `v=1.0.0-beta.3; rpmdev-setuptree && git archive --prefix=tuna-desktop-$v/ -o ~/rpmbuild/SOURCES/tuna-desktop-$v.tar.gz HEAD && sudo dnf builddep packaging/copr/tuna-desktop.spec && rpmbuild -ba packaging/copr/tuna-desktop.spec` (COPR spec) |
  | Arch | `TUNA_LOCAL_SRC="$PWD" makepkg -f --dir packaging/arch` (the AUR recipe, `tuna-desktop-git`, is built and proved in CI but not published yet) |

- **Installed**: [docs/install.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/install.md) covers the TunaOS image,
  the Debian-format package, building from source and logging in through
  GDM.
- **In a window** inside your current desktop, from a checkout with the
  [build prerequisites](https://github.com/tuna-os/tuna-desktop/blob/main/docs/development.md#prerequisites):

  ```sh
  git clone https://github.com/tuna-os/tuna-desktop.git
  cd tuna-desktop
  ./scripts/tuna-nested run
  ```

  [docs/nested-session.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/nested-session.md) covers options, the
  shell crash-recovery journey and troubleshooting.

## Build and test

The Rust release [`rust-toolchain.toml`](https://github.com/tuna-os/tuna-desktop/blob/main/rust-toolchain.toml) pins, plus the
system libraries listed in the
[development guide](https://github.com/tuna-os/tuna-desktop/blob/main/docs/development.md#prerequisites). With
[`just`](https://github.com/casey/just) installed:

```sh
just check                  # cargo fmt --check, clippy -D warnings, cargo test
just proof gtk-shell-proof  # one nested graphical proof, as CI runs it
```

[docs/testing.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing.md) explains every local check, the proof
lanes and which lanes CI runs for a pull request.

## Documentation

[docs/README.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/README.md) is the map of all documentation: guides,
v1 qualification, performance, security, design decisions and dated
evidence. If something breaks, start with
[docs/troubleshooting.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/troubleshooting.md).

## Contributing

Read [CONTRIBUTING.md](https://github.com/tuna-os/tuna-desktop/blob/main/CONTRIBUTING.md). Every commit needs a DCO
`Signed-off-by:` line. AI agents also follow [AGENTS.md](https://github.com/tuna-os/tuna-desktop/blob/main/AGENTS.md).
Report vulnerabilities privately as described in [SECURITY.md](https://github.com/tuna-os/tuna-desktop/blob/main/SECURITY.md).

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## License

GPL-3.0-or-later. See [LICENSE](https://github.com/tuna-os/tuna-desktop/blob/main/LICENSE).
