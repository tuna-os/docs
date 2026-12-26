---
sidebar_position: 2
title: "App Guide"
---

# 📦 Using TunaOS Flatpaks

TunaOS publishes its Flatpak applications on [FlatPark](https://flatpark.org), a community Flatpak remote. Each app runs in a sandbox, updates itself automatically, and targets the GNOME desktop. TunaOS does not use its old `tuna-os` remote (`tunaos.org/flatpak`).

## What's Available

On FlatPark:

| App | Description | Flatpak ID | Source |
|---|---|---|---|
| **Tables** 📊 | Pure Rust GTK4 spreadsheet | `org.tunaos.tables` | [GitHub](https://github.com/tuna-os/gtk-office-suite) |
| **Decks** 📽️ | Pure Rust GTK4 presentation app | `org.tunaos.decks` | [GitHub](https://github.com/tuna-os/gtk-office-suite) |
| **Letters** 📝 | Pure Rust GTK4 word processor | `org.tunaos.letters` | [GitHub](https://github.com/tuna-os/gtk-office-suite) |
| **Tavern** 🍺 | Homebrew GUI client | `org.tunaos.tavern` | [GitHub](https://github.com/tuna-os/Tavern) |
| **Blueshell** 🐚 | Container-native terminal | `org.tunaos.blueshell` | [GitHub](https://github.com/tuna-os/blueshell) |
| **Compass** 🧭 | Keyboard-first launcher | `org.tunaos.compass` | [GitHub](https://github.com/tuna-os/compass) |

Not on FlatPark yet. TunaOS has submitted them. Until they land, each repository says how to install the app:

| App | Description | Flatpak ID | Source |
|---|---|---|---|
| **Mariner** 🛠️ | GTK4 + libadwaita file manager (GNOME Files alternative with type-ahead, dual-pane, Quick Look) | `org.tunaos.mariner` | [GitHub](https://github.com/tuna-os/mariner) |
| **Mandelbrot** 🌀 | GNOME Matrix messaging client (forked from Fractal, MatrixRTC voice/video) | `org.tunaos.mandelbrot` | [GitHub](https://github.com/tuna-os/mandelbrot) |
| **Dualcut** ✂️ | GNOME video editor (manual timeline + live JSON/scriptable editing) | `org.tunaos.dualcut` | [GitHub](https://github.com/tuna-os/dualcut) |

> The live-ISO installer frontends (`org.bootcinstaller.Installer`,
> `org.tunaos.Installer{Kde,Cosmic,Niri,Xfce}`) are not apps for a remote.
> Each TunaOS live ISO builds its frontend in. The source is the Flatpak OCI
> bundle of [tuna-os/installer](https://github.com/tuna-os/installer), pinned
> by digest.

## Adding the Remote

### One-time setup

FlatPark apps use Flathub runtimes, so add both remotes:

```bash
flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak remote-add --if-not-exists flatpark https://dl.flatpark.org/flatpark.flatpakrepo
```

### Verify the remote

```bash
flatpak remotes | grep flatpark
```

## Installing Apps

### CLI installation

```bash
# Single app
flatpak install flatpark org.tunaos.tables

# Multiple apps at once
flatpak install flatpark org.tunaos.tables org.tunaos.decks org.tunaos.letters

# Every TunaOS app on FlatPark
flatpak install flatpark org.tunaos.tables org.tunaos.decks org.tunaos.letters \
  org.tunaos.tavern org.tunaos.blueshell org.tunaos.compass
```

### Moving from the old `tuna-os` remote

An app that you installed from the `tuna-os` remote stays on that remote. Install
it again from FlatPark, then remove the old remote:

```bash
flatpak install --reinstall flatpark org.tunaos.tables
flatpak remote-delete --force tuna-os
```

### GUI installation

Open **GNOME Software** or **KDE Discover** — after adding the FlatPark remote, TunaOS apps appear in the app list for one-click installation.

## Installing and updating with `rpak`

[`rpak`](https://github.com/flatpark/rpak) is a wrapper around `flatpak`. Some
apps download extra files when you install them (extra data). `rpak` fetches
those files in parallel, so `install` and `update` finish sooner. Afterwards it
deletes the cached installers from your user installation, and from any
installation it can write to. It does not delete anything from a system
installation that you cannot write to. It prints `sudo rpak clean` instead, and
that command frees the space.

In a terminal, `bash` and `fish` run these three commands through `rpak`:

- `flatpak install`
- `flatpak update`
- `flatpak upgrade`

Every other `flatpak` command is stock Flatpak, including `flatpak uninstall`.
To skip `rpak` for one command, type `command flatpak install ...`. Some images
read `/etc/profile.d` in login shells only. In another shell, type `rpak`
yourself.

`rpak uninstall` is different from `flatpak uninstall`. In a terminal it also
asks whether to delete the app's data. The `flatpak uninstall` command never
asks that.

Limits:

- **No offline redeploy.** After `rpak` removes a cached installer,
  `flatpak --no-pull` cannot redeploy that app without a network. In a test on
  one image, `flatpak install --reinstall --no-pull` failed and left the app not
  installed.
- **GUI stores and background jobs do not use `rpak`.** GNOME Software, KDE
  Discover and Bazaar, `flatpak-preinstall.service`, automatic updates and the
  offline install medium call `/usr/bin/flatpak` directly. We have not tested
  these with `rpak`.
- **Icefish (NixOS) has no `rpak`.** Use `flatpak` there. The Icefish desktop
  images register both Flathub and FlatPark. `icefish:base` registers only
  Flathub.

## Managing Apps

### Update all Flatpaks

```bash
flatpak update
```

On TunaOS images with `rpak`, this runs `rpak update` in an interactive `bash`
or `fish` shell.

### List installed Flatpaks

```bash
flatpak list --app
```

### Remove an app

```bash
flatpak uninstall org.tunaos.tables
```

This is stock Flatpak. It keeps the app's data. To delete the data too, use
`flatpak uninstall --delete-data`, or `rpak uninstall`, which asks first.

### Check for updates

```bash
flatpak update --check
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `Remote \"flatpark\" not found` | Add the remote first: `flatpak remote-add --if-not-exists flatpark https://dl.flatpark.org/flatpark.flatpakrepo` |
| App won't launch | Try `flatpak run org.tunaos.tables --log-level=debug` |
| Update fails | Run `flatpak repair` then `flatpak update` |
| Permission denied | Flatpaks are sandboxed. Use Flatseal to manage permissions |

## See Also

- [FlatPark](https://flatpark.org) — the remote that publishes TunaOS apps
- [Flatpak remote operations](../flatpak-remote-operations.md) — the old `tuna-os` remote, kept for reference
- [Office Suite](/office) — Tables, Decks, Letters overview
- [Tavern Guide](/docs/tavern) — guide to the Homebrew GUI
- [Flatpak Documentation](https://docs.flatpak.org) — official Flatpak docs
