---
sidebar_position: 2
title: "Catalog format"
---

A catalog is one static `index.json` file plus the zips, icons and screenshots it
points to. Anyone can host one on any static web host. The project's own catalog is
built by `tools/catalog.py build` in this repository and served from GitHub Pages.

```json
{
  "format": 1,
  "name": "GNOME Extensions Store catalog",
  "submit_url": "https://github.com/tuna-os/gnome-extensions-store/issues/new?template=submit-extension.yml",
  "sections": [
    {"id": "featured", "title": "Featured", "style": "banner", "uuids": ["clock@example.org"]},
    {"id": "picks", "title": "Picked by Reviewers", "style": "grid", "subtitle": "…", "uuids": []}
  ],
  "extensions": [{
    "uuid": "clock@example.org",
    "name": "Clock",
    "summary": "One line shown on tiles",
    "description": "Longer text for the details page",
    "author": "Ada",
    "license": "GPL-2.0-or-later",
    "homepage": "https://codeberg.org/ada/clock",
    "icon": "shots/clock@example.org/icon-1a2b3c.png",
    "categories": ["Panel"],
    "screenshots": [{"url": "shots/clock@example.org/0-4d5e6f.png", "caption": "In the top bar"}],
    "source": {"git": "https://codeberg.org/ada/clock", "subdir": ""},
    "review": {"status": "reviewed", "by": "reviewer-name", "date": "2026-12-14"},
    "releases": [{
      "version": "3",
      "commit": "<40-character commit id>",
      "shell_versions": ["48", "49"],
      "download": "dl/clock@example.org/<commit>.shell-extension.zip",
      "sha256": "<hex>"
    }]
  }]
}
```

An entry with `"origin": "ego"` is a copy of an extensions.gnome.org listing,
so curated sections can mix extensions.gnome.org extensions with the catalog's
own. It has no downloads; the app installs it from extensions.gnome.org through
GNOME Shell, and hides it when extensions.gnome.org is turned off:

```json
{"uuid": "dash-to-dock@micxgx.gmail.com", "name": "Dash to Dock", "origin": "ego",
 "summary": "…", "author": "…", "icon": "https://extensions.gnome.org/…",
 "screenshots": [{"url": "https://extensions.gnome.org/…"}],
 "ego": {"pk": 307, "link": "https://extensions.gnome.org/extension/307/dash-to-dock/", "downloads": 0},
 "releases": [{"version": "101", "shell_versions": ["49"], "ego_version_pk": 12345}]}
```

## Tuna Desktop extensions

An entry with `"platform": "tuna"` is for Tuna Desktop; without `platform` it's
a GNOME Shell extension. The app shows only the running desktop's entries, so
one catalog serves both. `uuid` is the extension's reverse-DNS id. A Tuna
entry's releases pin a prebuilt package per architecture, which `catalog.py
build` downloads, checks against its checksum and manifest, and mirrors; it
also copies the manifest's `capabilities` into the entry so the app can show
them before downloading. The review notes should say that a reviewer read the
program, since the automatic checks only validate the manifest.

```json
{"uuid": "org.example.Clock", "name": "Clock", "platform": "tuna",
 "summary": "…", "license": "GPL-3.0-or-later", "categories": ["Panel"],
 "source": {"git": "https://github.com/example/clock"},
 "review": {"status": "reviewed", "by": "reviewer-name", "date": "2026-12-15",
            "notes": "Read the program at v2."},
 "releases": [
   {"version": "2", "arch": "x86_64", "url": "https://github.com/example/clock/releases/download/v2/org.example.Clock-x86_64.tuna-extension.zip", "sha256": "<hex>"},
   {"version": "2", "arch": "aarch64", "url": "https://…-aarch64.tuna-extension.zip", "sha256": "<hex>"}]}
```

In the built `index.json` each release has `arch`, `shell_versions: ["1"]` (the
Tuna extension API version), `download` and `sha256`. A package is a zip with
`<id>.toml` and an `<id>/` folder at its top level; the manifest's `exec`
points inside that folder. See `docs/extensions.md` in tuna-os/tuna-desktop
for the manifest keys and capabilities.

### Included with Tuna Desktop

Tuna Desktop ships first-party extensions that are off by default. The publish
workflow reads their manifests from tuna-os/tuna-desktop (`catalog.py
tuna-snapshot`) and lists them as entries with `"bundled": true` under
"Included with Tuna Desktop". They have no download: they come with Tuna, so on a
system that has them the store shows them as part of the system with an on/off
switch, and on one that doesn't it says to update Tuna Desktop.

Each such entry lists the GNOME Shell extensions it replaces in `"replaces"`
(UUIDs from the manifest's `gnome-uuid`). When the extensions.gnome.org copy is
available, the build gives the entry the icon of the first of those with its own
icon there, so it looks like the extension people already know. Otherwise it
keeps the icon from `catalog/tuna`.

Rules the app applies:

- Relative URLs are resolved against the `index.json` URL.
- A release without `sha256` is never offered, and a download whose checksum
  doesn't match is refused.
- Only `review.status: "reviewed"` shows as reviewed. Anything else is shown as
  not reviewed, with a warning before install.
- Sections may list ids that aren't in the catalog; they're skipped.

## Source entries in this repository

Each extension is one file, `catalog/extensions/<uuid>.json`, with the same fields
as above except that releases carry only `version`, `commit` and optionally
`shell_versions`. The build fetches the code at each commit, runs the automatic
checks, packs it the way `gnome-extensions pack` does (with fixed timestamps, so the
same commit always gives the same zip and checksum), copies the screenshots and
fills in `download` and `sha256`.

### Building from source

Some extensions only become an installable extension after a build step, for
example TypeScript that compiles to JavaScript, or a meson install. Their entry
adds a `build` recipe:

```json
"build": {
  "image": "docker.io/library/node:22-bookworm",
  "commands": ["npm install -g typescript@5.8.3", "make compile"],
  "output": "_build"
}
```

The publish workflow clones the pinned commit, runs the commands with `bash` in a
throwaway container of that image with only the source folder mounted (no tokens or
secrets), packs the `output` folder and runs the same automatic checks as any other
release on what was built. A reviewer reads the recipe along with the code at the
pinned commit, because the commands run during the build. Built entries show
`"built_from_source": true` in `index.json`. Their zips aren't guaranteed to be
byte-for-byte the same from one build to the next, so leave `sha256` out of their
releases.

### Accepted findings

A few automatic checks are about GNOME's packaging conventions rather than safety:
`legacy-imports`, `gtk-in-shell` and `shell-in-prefs`. After reading the code, a
reviewer may accept one of those for a single extension by giving a reason:

```json
"review": {"status": "reviewed", "by": "…", "date": "…",
           "accepted": {"gtk-in-shell": "Imports Gdk only for Gdk.RGBA color parsing"}}
```

Every other error still stops the build, and the reasons are published with the
listing.

Section order and titles live in `catalog/catalog.json`. A section may name
extensions.gnome.org extensions by uuid. The publish workflow runs
`tools/catalog.py ego-snapshot` once a day, and `build --ego-snapshot` copies the
named listings into `index.json` and writes `ego.json`, the slimmer list of every
extensions.gnome.org listing that the web page shows.

## Distributor catalogs

A distribution can ship its own front page, the way Bazaar reads curated lists from
the image. Drop a file in `/usr/share/gnome-extensions-store/catalogs.d/` or
`/etc/gnome-extensions-store/catalogs.d/`:

```json
{"name": "TunaOS picks", "url": "https://example.org/tunaos/index.json", "curated": true}
```

When any distributor catalog is present it replaces the default catalog. People can
still add or remove catalogs in the app, and turn extensions.gnome.org on or off.
