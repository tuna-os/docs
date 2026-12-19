---
sidebar_position: 1
sidebar_label: "flatpak-index"
title: "flatpak-index"
hide_title: true

status: unknown
---

> **Retired.** TunaOS no longer uses this Flatpak remote; it uses
> [FlatPark](https://dl.flatpark.org/flatpark.flatpakrepo) only. The index at
> `https://tunaos.org/flatpak/` stays online, frozen, for existing installs, and
> TunaOS keeps its published data. TunaOS publishes nothing new to it. Do not add
> the `tuna-os` remote on a new install.

**If you added this remote before, move your apps.** An app that you installed
from this remote gets no more updates. That includes security fixes. Install
each app from FlatPark if FlatPark has it. Then remove this remote.

```bash
# The apps with the origin "tuna-os" are the frozen ones.
flatpak list --app --columns=application,origin
flatpak remote-add --if-not-exists flatpark https://dl.flatpark.org/flatpark.flatpakrepo
# Do this for each of those apps. Flatpak keeps the data of the app.
flatpak uninstall org.tunaos.tavern
flatpak install flatpark org.tunaos.tavern
# Flatpak refuses this while an app from the remote is installed.
flatpak remote-delete tuna-os
```

Use the scope (`--user` or `--system`) that you used when you added the remote.

Add this remote to install TunaOS Flatpaks:

```bash
flatpak remote-add --if-not-exists tuna-os https://tunaos.org/flatpak/tuna-os.flatpakrepo
flatpak install tuna-os org.tunaos.mariner
```

> **Note:** `flatpak remote-info` against this remote returns `error: Server
> returned status 401`. The flatpak client has this known limitation with OCI
> remotes: it fetches the manifest without the registry token handshake. This
> 401 does not show a fault in the remote; see
> [#96](https://github.com/tuna-os/flatpak-index/issues/96).
> The OCI authenticator does not change it. Check the remote with
> `flatpak remote-ls` or with an install instead.

Add the remote with `--user` for a user installation, or `--system` (with
sudo) for the whole machine. Then use the same scope to install and update.
A user-scope remote needs `flatpak update --user`: plain `flatpak update`
checks the system scope and reports nothing to update.

The `tunaos-org` Cloudflare Worker serves `tunaos.org/flatpak/`, with
static assets from the [tuna-os/docs](https://github.com/tuna-os/docs) repo.
For the add, update, pause, and retire workflow, see the [application lifecycle runbook](https://github.com/tuna-os/flatpak-index/blob/main/docs/APP-LIFECYCLE.md).

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Available apps

| App | Install |
|-----|---------|
| Letters | `flatpak install tuna-os org.tunaos.letters` |
| Tables | `flatpak install tuna-os org.tunaos.tables` |
| Decks | `flatpak install tuna-os org.tunaos.decks` |
| Mariner | `flatpak install tuna-os org.tunaos.mariner` |
| Dualcut | `flatpak install tuna-os org.tunaos.dualcut` |
| Mandelbrot | `flatpak install tuna-os org.tunaos.mandelbrot` |
| Tavern | `flatpak install tuna-os org.tunaos.tavern` |
| Compass | `flatpak install tuna-os org.tunaos.compass` |
| Quickcast | `flatpak install tuna-os org.tunaos.Quickcast` |
| BlueShell | `flatpak install tuna-os org.tunaos.blueshell` |
| Ghostty | `flatpak install tuna-os com.mitchellh.ghostty` |
| Installer (bootc-installer) | `flatpak install tuna-os org.bootcinstaller.Installer` |
| Installer (KDE) | `flatpak install tuna-os org.tunaos.InstallerKde` |
| Installer (Niri) | `flatpak install tuna-os org.tunaos.InstallerNiri` |
| Installer (COSMIC) | `flatpak install tuna-os org.tunaos.InstallerCosmic` |
| Installer (XFCE) | `flatpak install tuna-os org.tunaos.InstallerXfce` |

> The installer frontends drive the [fisherman](https://github.com/projectbluefin/fisherman)
> bootc backend. The matching TunaOS live ISOs include these frontends
> (see `build_scripts/installer-frontend.sh` in [tuna-os/tunaOS](https://github.com/tuna-os/tunaOS)).

> **Compass** is a hard fork of [Vicinae](https://github.com/vicinaehq/vicinae).
> Its source is [tuna-os/compass](https://github.com/tuna-os/compass).
> On first start, Compass moves an existing Vicinae configuration into its own directory.
> Its image is `ghcr.io/tuna-os/compass`.
> It uses the `org.freedesktop.Platform//26.08` runtime from Flathub.

> **Note**: Letters, Tables and Decks are Rust rewrite versions from [gtk-office-suite](https://github.com/tuna-os/gtk-office-suite). The manifests use unsuffixed IDs (`org.tunaos.letters` etc.).
> The legacy Python versions are at [tables](https://github.com/tuna-os/tables), [decks](https://github.com/tuna-os/decks), [letters](https://github.com/tuna-os/letters).

---

## How to add a new Flatpak to the TunaOS remote (deprecated)

> **Deprecated.** Do not use this guide, the `update-flatpak-index` action, or
> `FLATPAK_INDEX_TOKEN` to publish new apps. TunaOS retired the `tuna-os`
> Flatpak remote and keeps the served index frozen. Publish new apps to
> [FlatPark](https://flatpark.org) instead (see FlatPark's
> [developer guide](https://github.com/flatpark/flatpark/blob/main/docs/developers/your-app.md)
> and [`publish-action`](https://github.com/flatpark/publish-action)). This
> section stays here for historical reference and repairs to existing frozen
> entries only.

### 1. Fork the upstream app into `tuna-os/`

```bash
gh repo fork <upstream/repo> --org tuna-os --fork-name <app>
```

### 2. Add a Flatpak manifest

Create `org.tunaos.<app>.json` at the repo root. For apps that use **GNOME 50** (GTK4 + libadwaita):

```json
{
  "id": "org.tunaos.<app>",
  "runtime": "org.gnome.Platform",
  "runtime-version": "50",
  "sdk": "org.gnome.Sdk",
  "command": "<command>",
  "tags": ["latest"],
  "finish-args": [
    "--share=ipc",
    "--socket=fallback-x11",
    "--socket=wayland",
    "--device=dri"
  ],
  "modules": [
    {
      "name": "<app>",
      "buildsystem": "simple",
      "build-commands": [
        "mkdir -p /app/<app>",
        "cp -r /run/build/<app>/. /app/<app>/"
      ],
      "sources": [
        { "type": "dir", "path": "." }
      ]
    }
  ]
}
```

The app must also install `<app-id>.metainfo.xml` to `/app/share/metainfo/` and
an icon to `/app/share/icons/hicolor/`, or it will have no name, icon, licence
or screenshots in a software centre. See [App metadata](#app-metadata).

For apps that need **Node.js** (like Mariner), add a `nodejs` module:

```json
{
  "name": "nodejs",
  "buildsystem": "simple",
  "build-commands": [
    "mkdir -p /app/nodejs",
    "cp -r . /app/nodejs/"
  ],
  "sources": [{
    "type": "archive",
    "url": "https://nodejs.org/dist/v22.23.1/node-v22.23.1-linux-x64.tar.xz",
    "sha256": "9749e988f437343b7fa832c69ded82a312e41a03116d766797ac14f6f9eee578",
    "only-arches": ["x86_64"]
  }]
}
```

### 3. Add a publish workflow

> **Deprecated.** Do not add this workflow to a new repository. It targets the
> retired `tuna-os` remote and calls the deprecated `update-flatpak-index`
> action. Use [FlatPark's `publish-action`](https://github.com/flatpark/publish-action)
> for new apps.

Create `.github/workflows/publish-flatpak.yml`:

```yaml
name: Publish Flatpak
on:
  push:
    branches: [main]  # or master
    tags: ['v*']
  workflow_dispatch:

permissions:
  contents: read

jobs:
  build-oci:
    name: Build Flatpak OCI
    runs-on: ubuntu-latest
    container:
      image: ghcr.io/flathub-infra/flatpak-github-actions:gnome-50
      options: --privileged
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - name: Build Flatpak
        uses: flatpak/flatpak-github-actions/flatpak-builder@v6
        with:
          manifest-path: org.tunaos.<app>.json
          cache-key: flatpak-builder-${{ github.sha }}
          build-bundle: false
          upload-artifact: false
      - name: Export OCI
        run: |
          flatpak build-bundle --oci --arch=x86_64 repo <app>.oci org.tunaos.<app>
      - name: Upload OCI artifact
        uses: actions/upload-artifact@v4
        with:
          name: <app>-oci
          path: <app>.oci/
          retention-days: 1

  publish:
    name: Publish to GHCR
    needs: build-oci
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: actions/download-artifact@v4
        with:
          name: <app>-oci
          path: <app>.oci
      - name: Push OCI to GHCR
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          echo "$GITHUB_TOKEN" | skopeo login ghcr.io -u "$GITHUB_ACTOR" --password-stdin
          skopeo copy oci:<app>.oci docker://ghcr.io/tuna-os/<app>:latest
      - name: Check out central index
        uses: actions/checkout@v4
        with:
          repository: tuna-os/docs
          token: ${{ secrets.FLATPAK_INDEX_TOKEN }}
          path: index-repo
      - name: Update central index (tuna-os/docs)
        # Pin to a full commit SHA of tuna-os/flatpak-index, never a branch.
        uses: tuna-os/flatpak-index/.github/actions/update-flatpak-index@<full-commit-sha>
        with:
          oci-dir: <app>.oci
          index-file: index-repo/static/flatpak/index/static
          repo-name: tuna-os/<app>
          tags: latest
      - name: Commit central index
        run: |
          cd index-repo
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add static/flatpak/index/static
          if git diff --cached --quiet; then
            echo "No index changes"
          else
            git commit -m "chore(flatpak): update <App> OCI index"
            git push origin main
          fi
```

The `update-flatpak-index` composite action in this repository
(`tuna-os/flatpak-index/.github/actions/update-flatpak-index@<full-commit-sha>`)
is **deprecated** and emits a deprecation warning when a workflow runs it. Do
not wire new repositories to it, and do not vendor `scripts/update-index.py`
into new repositories. It stays here temporarily only for repairs to the
frozen index; new apps publish to [FlatPark](https://flatpark.org).

Historically, the action ran [`scripts/update-index.py`](https://github.com/tuna-os/flatpak-index/blob/main/scripts/update-index.py)
from the same commit (pinned to a full commit SHA) and edited only the caller's
local index file. Registry login, upload, and the index commit stayed in the
caller workflow. An authorized maintainer cut a release with a `publisher-vX.Y.Z`
tag on a `main` commit. Existing publishers in the organization have stopped
writes to this index. The `tuna-os/.github` copy is also marked retired, and its
weekly drift check still compares that copy with this file. See
[AGENTS.md](https://github.com/tuna-os/flatpak-index/blob/main/AGENTS.md#three-copies-of-one-script).

### 4. Set repo secrets (deprecated)

> **Deprecated.** Do not create new `FLATPAK_INDEX_TOKEN` secrets. The
> `tuna-os` remote accepts no new publishers (see
> [#275](https://github.com/tuna-os/flatpak-index/issues/275)).

- **`FLATPAK_INDEX_TOKEN`** (historical): A fine-grained GitHub PAT with
  **Contents: read and write** access only to `tuna-os/docs`. Do not reuse a
  general-purpose CLI or account token.

```bash
gh secret set FLATPAK_INDEX_TOKEN --repo tuna-os/<app>
```

Enter the fine-grained token at the prompt. Do not place token values in command
arguments, repository URLs, or documentation.

### 5. Push to trigger the build

```bash
git push origin main  # or master
```

The CI will:

1. Build the flatpak in the GNOME 50 container
2. Export it as an OCI image
3. Push to `ghcr.io/tuna-os/<app>:latest`
4. Update the central index in `tuna-os/docs/static/flatpak/index/static`
5. The `tunaos-org` Cloudflare Worker publishes the new assets at `tunaos.org`

## App metadata

Software centres such as [Bazaar](https://github.com/kolunmi/bazaar), GNOME
Software and KDE Discover render an app page from **AppStream** metadata. On an
OCI remote that metadata travels as three image labels —
`org.freedesktop.appstream.appdata`, `.icon-64` and `.icon-128` — which
`flatpak build-bundle --oci` writes automatically from the app's
`/app/share/metainfo/<app-id>.metainfo.xml`.

The publisher must copy those labels into `index/static`. If it does not,
flatpak cannot build a catalogue. Every app in the remote then shows
as a bare application ID with an "Unknown" licence and no screenshots.

- **Metainfo file guide:** [`docs/METAINFO.md`](https://github.com/tuna-os/flatpak-index/blob/main/docs/METAINFO.md), based
  on [`templates/org.tunaos.example.metainfo.xml`](https://github.com/tuna-os/flatpak-index/blob/main/templates/org.tunaos.example.metainfo.xml).
  It follows [Flathub's quality guidelines](https://docs.flathub.org/docs/for-app-authors/metainfo-guidelines/quality-guidelines),
  which sets the standard for software centres.
- **Screenshots:** [`docs/SCREENSHOTS.md`](https://github.com/tuna-os/flatpak-index/blob/main/docs/SCREENSHOTS.md). The shared
  [capture action](https://github.com/tuna-os/.github/tree/5896bac69433b8a2483a45acb5f5d3ec8cd2a5e7/.github/actions/capture-screenshots) takes pictures of an app
  window under a headless X server. CI generates screenshots from the app directly
  instead of by hand. The audit below reports apps that declare none.
- **Audit the live remote:**

  ```bash
  curl -sSfL -o served-index.json https://tunaos.org/flatpak/index/static
  ./scripts/enrich-index.py served-index.json --check
  ```

  This reports any published image whose metadata is missing from the index, or
  that has no metadata at all. Run it by hand with
  [`check-metadata.yml`](https://github.com/tuna-os/flatpak-index/blob/main/.github/workflows/check-metadata.yml).
- **Repair an index in place:** `./scripts/enrich-index.py <index-file>`
  reads labels from the registry and writes them back. It only touches listed
  digests, which keeps the set of published images unchanged.
- **Provenance admission:** the [evaluation](https://github.com/tuna-os/flatpak-index/blob/main/docs/PROVENANCE-ADMISSION.md)
  describes the proposed gate and its current limits. The production publisher
  does not enforce it yet.

## Publish, validate, enrich

TunaOS retired new publication to this index; the pipeline below describes how
historical entries entered the frozen index and how audits check them.

Every entry in the index runs through the same three stages, across two scripts
that share one job and are deliberately separate:

```
flatpak build-bundle --oci
        │
        ▼
update-index.py        publish: writes the entry, keeps org.flatpak.* + appstream labels
        │
        ▼
tuna-os/docs  ──►  tunaos.org/flatpak      served by the Cloudflare Worker
        │
        ▼
enrich-index.py --check   audit: re-reads each image's labels from the registry, flags gaps
```

- **Publish** — `scripts/update-index.py` reads the `flatpak build-bundle --oci`
  image and writes one entry into the index. It keeps the `org.flatpak.*` labels,
  which Flatpak needs to resolve and install the ref. It also keeps the
  `org.freedesktop.appstream.*` labels, which Bazaar, GNOME Software and Discover
  render as the app page. Without AppStream metadata an app shows as a bare ID
  with an "Unknown" licence and no screenshots. Run it with `--require-appstream`
  to fail instead of warn when the image has no metainfo. Then an incomplete build
  never reaches the index in the first place.
- **Serve** — the `tunaos-org` Cloudflare Worker publishes the index at
  `tunaos.org/flatpak/`. It serves the copy in `tuna-os/docs`. This repo keeps
  no copy of the index.
- **Validate** — `scripts/enrich-index.py --check` re-reads every published
  image's labels from the registry and reports any that are missing or incomplete.
  It runs on demand against the live remote
  ([`check-metadata.yml`](https://github.com/tuna-os/flatpak-index/blob/main/.github/workflows/check-metadata.yml)). A failure there
  can also mean a deploy has not propagated, so read it as a monitor result.

The two scripts apply the *same* label rule, but each script has its own copy.
`update-index.py` must stay a single vendored file and cannot import `oci.py`, so
the rule lives in both. [`tests/test_label_policy.py`](https://github.com/tuna-os/flatpak-index/blob/main/tests/test_label_policy.py)
pins the two copies to each other. [`tests/test_publish_enrich_contract.py`](https://github.com/tuna-os/flatpak-index/blob/main/tests/test_publish_enrich_contract.py)
runs a published entry through the auditor end to end. A divergence between the
two copies fails in CI, but an incomplete entry does not. `update-index.py` omits
the entry only with `--require-appstream`, and the enrich auditor repairs it
when the registry has the metadata and reports it as a problem otherwise.

## Architecture

```
User
  │ flatpak remote-add https://tunaos.org/flatpak/tuna-os.flatpakrepo
  ▼
tunaos.org (Cloudflare Worker + static assets)
  └── tuna-os.flatpakrepo     → points to oci+https://tunaos.org/flatpak
  └── index/static             → JSON index, lists all apps + OCI references
       │
       ▼
ghcr.io/tuna-os/<app>         → OCI images with flatpak metadata
  ├── tuna-os/mariner:latest
  ├── tuna-os/tables:latest
  ├── tuna-os/letters:latest
  └── ...
```

## Catalog ownership

| | |
|---|---|
| Canonical catalog | `static/flatpak/` in [tuna-os/docs](https://github.com/tuna-os/docs) |
| Entry point | `static/flatpak/index/static` |
| Served URL | [https://tunaos.org/flatpak/index/static](https://tunaos.org/flatpak/index/static) (`tunaos-org` Cloudflare Worker) |
| Writers | Application publish workflows, only into `tuna-os/docs` |
| Owner and rollback | `tuna-os/docs` maintainers; see [docs/APP-LIFECYCLE.md](https://github.com/tuna-os/flatpak-index/blob/main/docs/APP-LIFECYCLE.md) |

This repository holds tooling and checks only, and keeps no copy of the catalog.
Decision: [#171](https://github.com/tuna-os/flatpak-index/issues/171).

## Index format

The `index/static` file is a JSON array with OCI image references. Each entry maps an app name to its manifest digest and flatpak metadata labels. Flatpak downloads this index, finds the right image by app ID and architecture, then pulls it from the GHCR registry.

> **Note:** The authoritative index is `static/flatpak/index/static` in the [tuna-os/docs](https://github.com/tuna-os/docs) repo, served at [https://tunaos.org/flatpak/](https://tunaos.org/flatpak/). Per issues #171 and #173, `tuna-os/docs` is the canonical catalog owner. This repository no longer keeps a historical snapshot or a GitHub Pages deployment. The `tuna-os.flatpakrepo` file in this repository points to the canonical remote at [https://tunaos.org/flatpak](https://tunaos.org/flatpak).
