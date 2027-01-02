---
sidebar_position: 1
sidebar_label: "GNOME Extensions Store"
title: "GNOME Extensions Store"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/gnome-extensions-store
---

An app store for GNOME Shell extensions: browse with screenshots, install, turn
extensions on and off, open their settings, update and remove them. Out of the box
it lists everything on extensions.gnome.org, and goes beyond it: install straight
from GitHub, GitLab, Codeberg, SourceHut, any git server or a zip, and submit your
own extension to a catalog without an extensions.gnome.org account.

<img src="https://raw.githubusercontent.com/tuna-os/gnome-extensions-store/main/docs/screenshots/01-explore.png" alt="The Explore page: a featured banner, curated picks and catalog listings" />

## Screenshots

Screenshots follow your light or dark style on GitHub. They're taken from the real app with live data from the catalog and extensions.gnome.org, and retaken automatically (see below).

### Extension details

Each extension gets a page with its screenshots, description, version, source and review status, plus buttons for settings, on and off, and remove.

<img src="https://raw.githubusercontent.com/tuna-os/gnome-extensions-store/main/docs/screenshots/02-details.png" alt="Extension details" />

### Installed extensions

Turn extensions on or off, open their settings or remove them. Extensions that came with the system can be turned off but not removed.

<img src="https://raw.githubusercontent.com/tuna-os/gnome-extensions-store/main/docs/screenshots/05-installed.png" alt="Installed extensions" />

### Search

Search across every catalog, and extensions.gnome.org when it's turned on, with Show More to page through every match. Pasting a repository link here opens the install-from-link view.

<img src="https://raw.githubusercontent.com/tuna-os/gnome-extensions-store/main/docs/screenshots/06-search.png" alt="Search" />

### Extensions for your GNOME version

The "Only for GNOME" switch at the top of Explore is on by default: the curated and catalog sections, and the lists from extensions.gnome.org, show what has a release for your GNOME version. Turn it off to see extensions for other versions too. Explore ends with the list from extensions.gnome.org, most downloaded first, loading more as you scroll.

<img src="https://raw.githubusercontent.com/tuna-os/gnome-extensions-store/main/docs/screenshots/07-all.png" alt="Extensions for your GNOME version, most downloaded first, with Show More" />

### Install from a git link

Paste a GitHub, GitLab, Codeberg, SourceHut or other git link, or pick a zip. The app shows the exact commit, the GNOME versions it supports and the automatic code checks before anything is installed.

<img src="https://raw.githubusercontent.com/tuna-os/gnome-extensions-store/main/docs/screenshots/08-link-review.png" alt="Install from a git link" />

### Not-reviewed warning

Anything nobody has reviewed carries a clear label and warning.

<img src="https://raw.githubusercontent.com/tuna-os/gnome-extensions-store/main/docs/screenshots/03-details-unreviewed.png" alt="Not-reviewed warning" />

### Install confirmation

Installing unreviewed code always asks first.

<img src="https://raw.githubusercontent.com/tuna-os/gnome-extensions-store/main/docs/screenshots/04-confirm-unreviewed.png" alt="Install confirmation" />

### Submit an extension

Check your extension against the review rules, fill in the listing and send it to the catalog, with no extensions.gnome.org account.

<img src="https://raw.githubusercontent.com/tuna-os/gnome-extensions-store/main/docs/screenshots/09-submit.png" alt="Submit an extension" />

## GNOME Shell and Tuna Desktop

The store manages whichever desktop it's running on, and only shows that
desktop's extensions. On GNOME Shell that's extensions.gnome.org, the
catalogs and git links. On [Tuna Desktop](https://github.com/tuna-os/tuna-desktop),
which replaces GNOME Shell, it's Tuna's own extensions: a manifest plus a
program the shell runs, with the capabilities each one asks for shown before
you install it. There is no extensions.gnome.org there, because those
extensions are JavaScript for GNOME Shell and Tuna doesn't run them. The
desktop is detected from `XDG_CURRENT_DESKTOP` (Tuna's session sets
`Tuna:GNOME`); `EXTSTORE_DESKTOP=gnome|tuna` overrides it. The same catalog
serves both: each entry says which desktop it's for.

Tuna extensions install into `~/.local/share/tuna/extensions` and are turned on
through Tuna's `org.tuna.shell.extensions` setting. The ones that ship with Tuna
are listed as part of the system. Tuna extensions come from a catalog or a
`.tuna-extension.zip` package (a zip of `<id>.toml` and an `<id>/` folder); git
links and the submission form are GNOME-only for now. See
[docs/catalog-format.md](https://github.com/tuna-os/gnome-extensions-store/blob/main/docs/catalog-format.md#tuna-desktop-extensions).

<img src="https://raw.githubusercontent.com/tuna-os/gnome-extensions-store/main/docs/screenshots/tuna/02-details.png" alt="A Tuna extension's page, listing what it can do" />

## How it works

**Sources.** extensions.gnome.org is on by default: the Explore page shows its
popular and recently updated extensions, and search covers all of it. On top of
that the app reads one or more *catalogs*: static `index.json` files that anyone
can host (see [docs/catalog-format.md](https://github.com/tuna-os/gnome-extensions-store/blob/main/docs/catalog-format.md)). This repository
builds and publishes the default catalog on GitHub Pages
([tuna-os.github.io/gnome-extensions-store](https://tuna-os.github.io/gnome-extensions-store/)).
It holds two things:

- curated sections for the front page (Featured, Essentials, Tiling and Windows,
  Panel and Desktop) that mix extensions.gnome.org picks with the catalog's own;
- extensions beyond extensions.gnome.org, reviewed and built from source by this
  repository. Some, like Pop Shell and Hanabi, need a build step (TypeScript or
  meson) before they're an installable extension; their entry carries a short
  recipe that GitHub runs in a throwaway container at the pinned commit.

Once a day the publish workflow also copies extensions.gnome.org's listings
(names, summaries, icons, screenshots and supported GNOME versions, no code), so
the web page lists all of it next to the catalog's own extensions. A distribution
can ship its own curated front page in `catalogs.d/`, the way Bazaar does for
Flatpaks. extensions.gnome.org can be switched off in the app.

**Trust is always shown.** Every extension carries one of these labels:

| Label | Meaning |
| --- | --- |
| Reviewed on extensions.gnome.org | Installed through GNOME Shell's own installer |
| Reviewed | A catalog reviewer read the code at a pinned commit; the zip's sha256 is checked |
| Not reviewed | From a link, a zip or a pending catalog entry. The app shows the automatic code checks and asks before installing |
| Part of the system | Shipped with the OS; can be turned off but not removed |

**Installing.** extensions.gnome.org installs go through GNOME Shell's D-Bus
installer, so they start at once. Everything else is unpacked into
`~/.local/share/gnome-shell/extensions/<uuid>` after checking the zip (no path
tricks, no symlinks, size limits, valid `metadata.json`, matching GNOME version).
GNOME Shell on Wayland only loads new extension code at login, so the app says
when a log-out is needed. Updates to a running extension replace its files the
way `gnome-extensions install --force` does, and the new version runs from the
next login. (GNOME Shell's own updater stages updates in `extension-updates`,
but the shell only applies those when the Extensions app or Extension Manager is
installed.)

**Links.** The app handles `gnome-extensions-store:` links and
`*.shell-extension.zip` files, so a README can carry an install button:

```
gnome-extensions-store://install?git=https://github.com/you/ext&ref=v3
gnome-extensions-store://install?zip=https://example.org/ext.shell-extension.zip&sha256=<hex>
gnome-extensions-store://extension/<uuid>
gnome-extensions-store://catalog?url=https://example.org/index.json
```

Nothing is installed from a link without a confirmation in the app first. Pasting a
repository link into the search box works too.

**Submitting.** *Submit an Extension* in the app fetches your code at a tag or
commit, runs the automatic checks, and opens this repository's submission form
already filled in. A workflow fetches the same commit, runs the checks again
(it never runs the extension's code) and opens a pull request adding
`catalog/extensions/<uuid>.json` as pending. A maintainer reads the code, marks it
reviewed and merges; the publish workflow then builds the zip from source and
updates the catalog on GitHub Pages.

**Automatic checks** (`python3 -m extstore.review PATH`) follow the
extensions.gnome.org review guidelines: metadata and uuid format, ES modules on
GNOME 45 and later, no binaries or minified code, no `eval`, no GTK in the shell
process or Shell imports in preferences, deprecated modules, synchronous file or
process calls, privileged commands, network use, and that `disable()` undoes what
`enable()` set up. They catch common problems; they are not a person reading the
code.

## Running from source

Needs Python 3.11+, PyGObject, GTK 4.14+ and libadwaita 1.5+, and git.
extensions.gnome.org screenshots are WebP, so install `webp-pixbuf-loader` to see
them (Fedora Workstation and the GNOME Flatpak runtime include it).

```
python3 -m extstore
python3 -m unittest discover -s tests
```

Install with meson (`meson setup build && meson install -C build`) or build the
Flatpak from `build-aux/org.tunaos.ExtensionsStore.json`. The Flatpak talks to
`org.gnome.Shell.Extensions` and has write access only to the two GNOME Shell
extension folders and GNOME Shell's enabled-extensions setting.

### Mutation testing

Install the configured version and run mutation testing:

```
python3 -m pip install mutmut==2.4.4
mutmut run
mutmut results
```

The configuration limits mutation testing to `installer.py`, `links.py` and
`net.py`, using the corresponding core and network unit tests (no GTK UI).

### Retaking the screenshots

`python3 tools/screenshots.py` (and `--desktop tuna` for the Tuna Desktop ones, in
`docs/screenshots/tuna/`) runs the app under Xvfb with a stand-in GNOME
Shell, a few real extensions installed into a throwaway home, and the live
catalog, then writes `docs/screenshots/` in light and dark style. It needs
network access, `xvfb-run`, `dbus-run-session` and `webp-pixbuf-loader`. The
Screenshots workflow runs it monthly and when the interface changes, and opens
a pull request with the new images.

## License

GPL-3.0-or-later. Catalog entries keep their own licenses.

## Porting an extension to a new GNOME

**Menu → Check GNOME Upgrade…** shows which installed extensions support a newer
GNOME. For one that doesn't, **Port…** creates `~/ExtensionPorts/<id>-gnome<version>/`
with a copy of the extension, a task file and `test.sh`, which runs it in that
GNOME Shell inside an unprivileged, offline container (Podman or Docker). Run the
command it shows with your coding agent (Claude Code, Codex, Copilot CLI,
Antigravity, OMP, Pi), or open the folder in Claude Desktop or Antigravity and
paste the prompt. The store never runs the agent itself.

## Settings on Tuna Desktop

On Tuna, **Installed** also holds what Tuna's own Extensions window changes:
the built-in features (Dock, Blur, Caffeine and the rest), each extension's
settings page, and on an extension's page its permissions and a restart button.
The Flatpak reads the system's `/usr` (read-only) to find the manifests and
schemas.
