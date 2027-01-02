---
sidebar_position: 2
title: "Releasing"
---

A release is a `vX.Y.Z` tag. `.github/workflows/release.yml` builds it and
publishes a GitHub release with these assets (x86_64 only, as
tuna-os/compass ships):

| Asset | What it is |
| --- | --- |
| `Agents-x86_64.tar.xz` | The app's `/app` tree (`agents/bin`, `agents/share`), built by `flatpak-builder` against `org.gnome.Platform//51`. What FlatPark downloads. |
| `org.tunaos.Agents-x86_64.flatpak` | A single-file bundle: `flatpak install --user ./org.tunaos.Agents-x86_64.flatpak`. |
| `*.sha256` | One `sha256sum` line per asset. |

Before publishing, the workflow installs the bundle, runs `agents --version`
from it and from the tarball inside the GNOME 51 runtime, and checks both print
the tag's version.

## Cutting a release

Nobody pushes tags. `.github/workflows/auto-release.yaml` runs every day at
05:00 UTC and releases main when all of these hold:

- something that ships changed since the last release's tag (the crates
  outside their tests, `data/`, the Flatpak manifest, `Cargo.toml`,
  `Cargo.lock`, `rust-toolchain.toml`; not docs or CI), as decided by
  `scripts/ci/release-due.py` (`--selftest` checks its rules);
- CI (`ci.yml`) passed on main's head commit.

The size comes from Conventional Commits since the last tag: a `feat:` or a
breaking change (`!:`, `BREAKING CHANGE`) makes a minor release, anything else
a patch. `scripts/bump-version.sh X.Y.Z` writes the version into `Cargo.toml`,
`Cargo.lock` and a new `<release>` in `data/org.tunaos.Agents.metainfo.xml`,
and commits `chore: bump to vX.Y.Z`; the workflow tags that commit, pushes both
to main (fast-forward only), and dispatches `release.yml` on the tag. A version
that was never tagged, such as the first `0.1.0`, is released as it is,
without a bump.

To release now, or force a size:

```sh
gh workflow run auto-release.yaml -f bump=auto    # or patch, minor, major
```

Write the release notes into the new `<release>` afterwards if it deserves
more than the generated GitHub notes; the bump adds it without a
description. A tag pushed by hand (`vX.Y.Z`, matching `Cargo.toml` and the
metainfo's newest `<release>`) still releases.

To try the build without publishing, dispatch a dry run (the default for a
dispatch); the assets land as the run's `release-assets` artifact:

```sh
gh workflow run release.yml --ref <branch> -f dry_run=true
```

If publishing failed, re-run the failed jobs, or dispatch on the tag with
`-f dry_run=false`: it creates the release, or replaces the assets of one
that exists.

## FlatPark

FlatPark lists an app by downloading the developer's own release at install
time (extra-data) and unpacking it into `/app/extra`. Agents is listed since
2026-12-16 (flatpark/flatpark#2152). Its entry lives in
`registry/org.tunaos.Agents/` of flatpark/flatpark, modelled on
`registry/org.tunaos.compass/`. Compass consumes one asset,
`Compass-x86_64.AppImage`; Agents is a GTK 4/libadwaita app, for which
FlatPark prefers a tarball on the GNOME runtime, so its entry consumes
`Agents-x86_64.tar.xz`.

The entry contains:

- `flatpark.yml`: the catalog text, the update resolver and the permission policy.
- `org.tunaos.Agents.yml`: `runtime: org.gnome.Platform`, `runtime-version:
  "51"`, `sdk: org.gnome.Sdk`, `command: agents`, the `finish-args` of
  `packaging/flatpak/org.tunaos.Agents.yml` plus
  `--env=XDG_DATA_DIRS=/app/extra/agents/share:/app/share:/usr/share` (so
  GSettings finds the tarball's compiled schema), and one extra-data source
  between the `# BEGIN/END MANAGED EXTRA-DATA` markers: `filename:
  agents.tar.xz`, `only-arches: [x86_64]`, the release URL, `sha256` and
  `size`. At build time it installs `apply_extra`, the wrapper, and copies of
  the desktop file, metainfo and icons, because extra-data only arrives on the
  user's machine and exports must exist at build time.
- `apply_extra.sh`: `bsdtar --no-same-owner -xf agents.tar.xz`, check
  `agents/bin/agents` is executable, remove the tarball.
- `agents-wrapper`: `exec /app/extra/agents/bin/agents "$@"`.
- `resolve-update.sh`: Compass's resolver with `repo="tuna-os/agents"`, the
  asset name `Agents-x86_64.tar.xz` and `filename: "agents.tar.xz"`.

### Host omp, deliberately unsandboxed

Agents runs the host's `omp` through `flatpak-spawn --host`, which needs
`--talk-name=org.freedesktop.Flatpak`. That permission lets the app run any
command on the host as the user: Agents is effectively unsandboxed, and this
is deliberate. Sign-in has to land where `omp` in a terminal finds it, and omp
updates itself faster than a Flatpak could follow
(`packaging/flatpak/README.md`). FlatPark rejects the permission by default and
asks development tools not to build host bridges, so the entry declares it
under `policy.dangerous_permissions` and `packaging` (`kind: host-command`), as
Compass does.

### After a release

FlatPark's resolver finds the new release and updates the URL, checksum and
size. Its copies of the metainfo and desktop file change only by a pull request
to flatpark/flatpark, which needs the owner's approval. The screenshots in this
repository's metainfo reach FlatPark the same way.
