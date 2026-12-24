---
sidebar_position: 10
---

# Pantheon on Gurnard

:::warning[Gurnard is retired]
Gurnard has no new builds after 2026-12-04. Pantheon now comes on
**Marlin** (`ghcr.io/tuna-os/marlin:pantheon`). Your Gurnard system still
works: its images stay online, but they get no more updates. To keep
Pantheon with updates, switch to Marlin Pantheon. An Ubuntu-based Pantheon
image (Grouper) comes later.
:::

:::tip[Visual overview]
Prefer a visual tour of the variant itself? See the **[Gurnard overview →](/variants#gurnard)** start page.
:::

Gurnard pairs Ubuntu 24.04 LTS with **Pantheon**, the desktop environment
built for [elementary OS](https://elementary.io/). This guide covers the
Pantheon-specific basics: what it is, how it differs from stock elementary
OS on Gurnard, and where to get help.

:::caution[Experimental]
Gurnard is an **Experimental** variant (see the [ROADMAP](https://github.com/tuna-os/tunaos/blob/main/ROADMAP.md))
— the surface is new and still changes often. If something looks wrong, a bug
report is welcome and useful; see "Bug reports" below.
:::

## Who it's for

Gurnard is for people who like Pantheon from elementary OS. It is a good pick for those who want a simple, clean desktop. Start here if you want Pantheon on a stable LTS base.

## Why choose this variant

- Runs Pantheon, the desktop from elementary OS.
- Built on Ubuntu 24.04 LTS, a long-term base.
- Choose this over other desktops when you want a clean, simple look.

To see every variant side by side, read [Choose a variant](./choosing-a-variant).

## What Pantheon is

Pantheon is a Wayland/GTK desktop built from scratch for elementary OS:
calm, minimal, and opinionated by design, not a customized GNOME or KDE.
On Gurnard it is the same Pantheon codebase on top of Ubuntu 24.04 LTS
instead of elementary OS's own base. TunaOS wraps it in an atomic bootc
core: one image, one transaction, rollback on failure.

## How Gurnard differs from elementary OS

- **Base system**: Ubuntu 24.04 LTS under Pantheon, not elementary OS's own
  base. Package management, kernel, and system services follow TunaOS's
  bootc model — atomic image updates via `sudo bootc upgrade`, not `apt
  upgrade` on a live system.
- **AppCenter is not the way to install apps.** The image installs the
  `appcenter` package. The default dock launchers of Pantheon need it ([tunaOS#5150](https://github.com/tuna-os/tunaOS/pull/5150)). We did not
  test it. Install apps from Flathub instead (pre-enabled — see below).
- **Homebrew and Flathub ship in the image**, like every other TunaOS
  variant. Stock elementary OS does not ship either one by default.

## First steps

- **Application launcher**: press the `Super` (Windows) key to open Pantheon's
  application launcher, then type to search installed apps.
- **Workspaces**: the Pantheon overview shows all open windows and workspaces
  at once. It is how you switch context without a taskbar. Swipe up on a
  trackpad, or use the workspace shortcut in Pantheon's default keybindings.
- **Dock**: Pantheon's dock sits at the bottom of the screen by default.
  Right-click the dock for its settings, or open **System Settings → Dock**
  to adjust position, size, and auto-hide behavior.
- **System Settings**: the gear icon in the top-right corner opens Pantheon's
  control center. You can also search for "Settings" in the launcher.
  Displays, keyboard, network, and the dock all live there.

## Installing apps

Gurnard ships with **Flathub pre-enabled**. Install apps the same way as any
other TunaOS variant:

```bash
flatpak install flathub org.gnome.TextEditor
```

or open the **GNOME Software** app store in the image, which also installs
from Flathub.

## Installer test status

The installer test has seven stages. The grid on
[How we test the install](validation.mdx#current-status) shows the newest
result for each Gurnard desktop. Each mark links to its run.

## Bug reports

Pantheon on Gurnard is new, and we want bug reports early, while a fix is
cheap. File issues in
[github.com/tuna-os/tunaOS](https://github.com/tuna-os/tunaOS/issues), and
tag them `gurnard` so they're easy to find. Include:

- Whether the issue is Pantheon-specific or reproduces on stock elementary OS
  too (if you know)
- Your hardware and whether you're on the live ISO or an installed system
- `sudo bootc status` output if it's an update/image issue

## See also

- [Pantheon keyboard shortcuts](gurnard/pantheon-shortcuts.md)
- [Gurnard overview](/variants#gurnard) — variant start page, downloads, image tags
- [elementary OS docs](https://elementaryos.stackexchange.com/) — Pantheon questions that are not specific to Gurnard
