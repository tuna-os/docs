---
sidebar_position: 68
title: "Project site"
---

The GitHub Pages site leads with Runa Tuna, the shell built with Rune: its
screens, which parts of the desktop are Rune and which are still GTK, its
features and its cost against the GTK shell. Then come the architecture (a
recorded shell crash the apps survive, a diagram and scrollable tiling) and
the comparisons with GNOME 51, which CI runs with the GTK shell: paired
screens with their pixel difference, window-motion curves, the paired
benchmark with the October baseline it improved on, a stack comparison, the
parity ledger and the sources. Every figure on it links to the CI run, the
committed document or the recording record it came from.

## How it is built

[`scripts/tuna-site`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/tuna-site) has two steps.

`fetch` looks up each artifact below by name through the repository's artifact
listing, so its cost does not grow with the number of runs. It takes the newest
one made by a run of that workflow on `main`, among the newest 25, whose
producing job succeeded. Where the table says a failed job may stand in, it is
used only if none of those succeeded, and the page says that the job failed.
It downloads the artifact through the REST API and keeps only the files the
site reads. `sources.json` records the run behind each artifact, or why none
was found, and `release.json` the newest v1 release.

A run counts as a run on `main` only when its head repository is this
repository, its head branch is `main` and its event is `push`, `schedule` or
`workflow_dispatch`. A fork pull request's branch can also be called `main`,
and that run's workflow file and artifacts are the fork's.

| Artifact | Workflow and job | Failed job may stand in | Section |
| --- | --- | --- | --- |
| `marlin-performance` | `performance-baseline.yml`, whole run | no | hero frames, overview/desktop/banner/top-bar pairs, benchmarks |
| `native-gnome51-reference`, `native-tuna-reference` | `ci.yml`, the job of the same name | no | Alt+Tab and Super+Tab pairs on the installed Marlin image |
| `gtk-shell` (`motion-pairing/comparison.json`) | `ci.yml`, `gtk-shell` | yes | motion charts and the per-family table |
| `overview-demo` | `ci.yml`, `gtk-shell-shard (5)` | no | the recorded overview clip |
| `runa-parity` (kept 7 days) | `runa.yml`, `runa` | yes | the screens beside the feature list |
| `runa-gpu-report` | `runa-gpu.yml`, `gpu` | no | Runa against the GTK shell and GNOME Shell on a real GPU |

[`runa-gpu-weekly.yml`](https://github.com/tuna-os/tuna-desktop/blob/main/.github/workflows/runa-gpu-weekly.yml) asks for a
GPU measurement every Monday.

The feature list is [`site/features.json`](https://github.com/tuna-os/tuna-desktop/blob/main/site/features.json). Each entry
names the `runa/parity` state whose picture illustrates it. The list and the
table of other desktops are written by hand; update them when a feature or a
linked claim changes.

Whether the page calls Runa the default shell follows the packaging: it does
once `packaging/arch/PKGBUILD` installs `runa-tuna`.

`build` writes `_site/` from the fetched data, the committed
[parity ledger](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity-ledger.md) and the measurement tables of
[gnome-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/gnome-parity.md), plus the style sheet and script in
[`site/`](https://github.com/tuna-os/tuna-desktop/blob/main/site). Each pair is measured as
[`scripts/lib/tuna-parity-compare.py`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/lib/tuna-parity-compare.py)
measures it: the mean channel difference, and the share of pixels whose
difference is above 24 levels. Clock digits and the pointer count against
Tuna Desktop. Images are re-encoded as JPEG. The build needs Pillow
(`python3-pil`) only when there are images to measure.

A missing artifact never fails the build. Its section shows "No current
capture" and names the artifact and workflow. Without the performance
artifact the hero falls back to the committed 2026-10-04 pair in
[`docs/perf/2026-10-04-marlin-gnome51-fresh`](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/2026-10-04-marlin-gnome51-fresh).
Without the `overview-demo` artifact, the clip falls back to the committed
[`docs/walkthrough/overview-demo.mp4`](https://github.com/tuna-os/tuna-desktop/blob/main/docs/walkthrough/overview-demo.mp4).

The page needs no JavaScript to read. The script adds the before/after
slider, plays the hero frames on both sides in step, replays measured
window geometry, and plays each muted clip while it is on screen. When the
reader asks for reduced motion, nothing starts on its own: the hero, the
replays and the clips wait for a press of Play.

## Committed media

Two clips are committed under [`site/media`](https://github.com/tuna-os/tuna-desktop/blob/main/site/media), each with a
JSON record that the page reads for its caption:

- `shell-crash.{webm,mp4,jpg,json}`: `kill -9` of `tuna-shell-gtk` in a
  nested session (`tuna-compositor --shell-bin tuna-shell-gtk` on Xvfb,
  1280×800) with Disks, System Monitor and Files open over Wayland. The
  record holds the source commit, binary hashes, the compositor, shell and
  app PIDs before and after, the compositor's `shell supervision` log lines
  and the introspection assertions. The second around the kill is slowed
  5× and captioned. To re-record, run the same session, start
  `ffmpeg -f x11grab` on the Xvfb display, `kill -9` the compositor's
  `tuna-shell-gtk` child, wait for a new one, open and close the overview,
  and update the record from the run.
- `scroll-tiling.{webm,jpg,json}`: the scroll-mode segment of a `ci.yml`
  run's `tuna-tour` artifact (the Marlin VM tour driven by QMP keys), cut
  without re-timing. The record names the run, commit and source hash.

The 2026-10-04 figures in the benchmark section's "Then and now" come from
the committed [`docs/perf/2026-10-04-marlin-gnome51-fresh`](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/2026-10-04-marlin-gnome51-fresh)
report; the current figures come from the performance artifact.

## Deployment

[`.github/workflows/pages.yml`](https://github.com/tuna-os/tuna-desktop/blob/main/.github/workflows/pages.yml) runs on every
push to `main`, once a day and on manual dispatch. It runs the generator's tests,
fetches, builds and deploys with `actions/upload-pages-artifact` and
`actions/deploy-pages`. Its token has `actions: read` for the artifacts;
only the deploy job gets `pages: write` and `id-token: write`. A pull request
that edits the generator, `site/` or the workflow runs the tests and a full
build without deploying. No `ci.yml` lane runs this tooling, so those files
select no proof lane.

A push to `main` starts this workflow alongside `ci.yml`, so a build uses the
previous CI run's artifacts. The daily run picks up newer ones, for example
after a scheduled `performance-baseline.yml` run.

## Building locally

```sh
GH_TOKEN=$(gh auth token) scripts/tuna-site fetch --out target/site-data
scripts/tuna-site build --data target/site-data --out target/_site
python3 -m http.server --directory target/_site
python3 scripts/lib/tuna-site-tests.py
```

## What it does not show yet

- **Startup time.** The paired benchmark has no login-to-desktop
  measurement for either session, so the site shows no startup
  comparison. A GNOME and Tuna Desktop startup phase in
  `performance-baseline.yml` would add one.
- **A GNOME clip of the overview demo.** The recorded clip is Tuna Desktop
  only. The GNOME side of window motion is the sampled curves, and the hero
  steps through the paired benchmark's overview frames.
- **The nested reference frames.** The element-by-element numbers come from
  `scripts/tuna-gnome-reference` and `scripts/tuna-parity-capture`, which
  run on a developer machine. No CI job uploads their frames, so the site
  shows those measurements as the table in gnome-parity.md, not as images.
