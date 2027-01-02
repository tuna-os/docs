---
sidebar_position: 6
title: "FlatPark listing readiness"
---

Tracking: [#123](https://github.com/tuna-os/quickcast/issues/123). Quickcast is
not listed on [FlatPark](https://flatpark.org) yet; the README install section
stays on build-from-source / release bundle until the listing is live.

| Area | Requirement | State |
|---|---|---|
| App ID | Stable reverse-DNS ID | `org.tunaos.Quickcast`. Do not rename: it orphans installs and settings (maintainer decision only). |
| Metainfo | Valid AppStream file with accurate releases, URLs, developer | `data/io.github.seadve.Kooha.metainfo.xml.in.in` installs as `org.tunaos.Quickcast.metainfo.xml`; release `0.1.0` dated `2026-12-05`, URLs and developer set. Ready. |
| Screenshots | At least one `default` screenshot of the Quickcast UI | `data/screenshots/quickcast.png` and `saved.png`, linked by raw GitHub URL. Ready. |
| Icon | `<id>.svg` | `data/icons/io.github.seadve.Kooha.svg` installs as `org.tunaos.Quickcast.svg` (plus the symbolic icon). Ready. |
| Release asset | Per-arch `/app` tarball and `.sha256` on the tag release | `publish-flatpak.yml` attaches `quickcast-x86_64.tar.gz` and its `.sha256` (`app-tarball: quickcast`). Ready. |
| Architectures | `build.arches` matches published assets | `x86_64` only. Built on `org.gnome.Platform//50`; the v0.1.0 tarball also starts on 51. |
| README | Accurate pre-listing install and old-remote guidance | Accurate; update once the listing is live. |

## Human step remaining

The issue ruling approves the metainfo, screenshot, and existing app ID
`org.tunaos.Quickcast` as recorded above; no app-ID change is proposed. This
does not approve the listing itself. The submission below is a draft awaiting
maintainer review.

The complete draft submission is in [`flatpark-submission/`](https://github.com/tuna-os/quickcast/blob/main/docs/flatpark-submission):
[upstream PR title and body](https://github.com/tuna-os/quickcast/blob/main/docs/flatpark-submission/PR_DESCRIPTION.md),
[descriptor](https://github.com/tuna-os/quickcast/blob/main/docs/flatpark-submission/registry/org.tunaos.Quickcast/flatpark.yml),
[manifest](https://github.com/tuna-os/quickcast/blob/main/docs/flatpark-submission/registry/org.tunaos.Quickcast/org.tunaos.Quickcast.yml),
[unpack script](https://github.com/tuna-os/quickcast/blob/main/docs/flatpark-submission/registry/org.tunaos.Quickcast/apply_extra.sh),
[launcher](https://github.com/tuna-os/quickcast/blob/main/docs/flatpark-submission/registry/org.tunaos.Quickcast/quickcast-launcher.sh),
[desktop entry](https://github.com/tuna-os/quickcast/blob/main/docs/flatpark-submission/registry/org.tunaos.Quickcast/org.tunaos.Quickcast.desktop),
[metainfo](https://github.com/tuna-os/quickcast/blob/main/docs/flatpark-submission/registry/org.tunaos.Quickcast/org.tunaos.Quickcast.metainfo.xml),
and [icon](https://github.com/tuna-os/quickcast/blob/main/docs/flatpark-submission/registry/org.tunaos.Quickcast/org.tunaos.Quickcast.svg).

The next step is for the maintainer to review and approve the exact draft text,
then open the upstream PR from his account. After FlatPark reviews and lists
the app, update the README install section; if FlatPark refuses or defers the
listing, record the reason here.

## Package validation

Run `./scripts/check-flatpark-draft.sh` to validate the v0.1.0 release
tarball's checksum, size, required files, and the manifest symlink targets
against the extracted tree, and that the draft's D-Bus service is the one in the
release. It does not launch the application.

On 2026-12-22 the draft was built with `flatpak-builder`, installed from the
resulting repository into a separate Flatpak installation (which ran
`apply_extra` on the v0.1.0 tarball), and started by D-Bus activation under
Xvfb. The window opened on GNOME Platform 51 with the MP4 format available.
Still to check by hand: a real recording through the desktop portal, with a
webcam and sound, from the installed package.
