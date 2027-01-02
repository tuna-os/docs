---
sidebar_position: 17
title: "Flatpak builder image pull time (tuna-os/installer)"
---

Spike for tuna-os/ci#177, measured 2026-12-26. It follows
tuna-os/installer#577, whose numbers are in that repo's
`docs/ci-setup-tax.md` (run 51931702778): in the 7 days from
2026-12-19T09:19:26Z, `Initialize containers` took 1227.0 job-minutes in
`flatpak.yml` and 770.3 in `flatpak-frontends.yml`.

**Result: do not adopt a slim image or a cached archive.** For `gnome-51` on
amd64, the slim image's median pull is 12 s shorter, below the 30 s bar, and
the build downloads the dropped kinds of ref again. Restoring and loading a
cached archive took 94.6 s against a median pull of 101 s, which is not clearly
faster. See [Conclusion](#conclusion).

## Current images: pull time (measured)

`Initialize containers` step of successful jobs on hosted runners, from the
public Actions jobs API. This is a sample of successful installer runs of
`flatpak.yml`, `flatpak-frontends.yml` and `e2e.yml` created in the 7 days
above. Sizes are compressed layer totals from the registry manifests, for the
digests installer pins.

| image | size, MB (amd64 / arm64) | arch | jobs | median s | p90 s | range s |
|---|---|---|---|---|---|---|
| `gnome-51` | 2101 / 2002 | amd64 | 35 | 100 | 110 | 65–122 |
| `gnome-51` | | arm64 | 15 | 96 | 101 | 81–104 |
| `kde-6.11` | 2415 / 2329 | amd64 | 15 | 127 | 140 | 82–146 |
| `freedesktop-25.08` | 1829 / 1748 | amd64 | 14 | 80 | 92 | 57–104 |
| `fedora:45` (e2e, for comparison) | 75 / - | amd64 | 8 | 5 | 6 | 4–42 |

The step includes the download, the extraction and filling the
`/var/lib/flatpak` volume from the image. The job records do not split them.

## What is in the image (measured)

All three images share about 646 MB of base layers and a 137 MB
flatpak-builder layer (amd64). The rest is one `flatpak install` layer. The
table splits that layer by ref. Each file was compressed on its own, so the
figures are close to, but not exactly, their share of the layer.

| ref (compressed MB, amd64) | gnome-51 | kde-6.11 | freedesktop-25.08 |
|---|---|---|---|
| Sdk | 433 | 741 | 349 |
| Platform | 417 | 396 | 244 |
| Platform.Locale and Sdk.Locale | 251 | 268 | 246 |
| GL.default | 178 | 175 | 175 |
| codecs-extra | 16 | 15 | 15 |
| other | 3 | 15 | 3 |
| layer total | 1317 | 1631 | 1044 |

The manifests need the Sdk and Platform, so those stay. Locale, GL and
codecs-extra were the candidates to drop: 445 MB (21%) of `gnome-51`, 458 MB
(19%) of `kde-6.11`, 436 MB (24%) of `freedesktop-25.08`.

## Slim image and cache (measured)

Source:
[run 51953120869](https://github.com/tuna-os/ci/actions/runs/51953120869) of
[flatpak-builder-pull-measure.yml](https://github.com/tuna-os/ci/blob/main/.github/workflows/flatpak-builder-pull-measure.yml)
on `main`, 2026-12-26. All its jobs succeeded. Scope: `gnome-51`, amd64,
`ubuntu-24.04`. `kde-6.11`, `freedesktop-25.08` and arm64 were not measured.

The slim image (`ghcr.io/tuna-os/ci-flatpak-builder-slim-trial:51953120869`)
has the GNOME 51 Sdk and Platform, installed with `--no-related`, so without
Locale, GL and codecs-extra.

### Size

| image | compressed bytes | MB |
|---|---|---|
| current | 2101033426 | 2101 |
| slim | 1650678692 | 1651 |
| difference | 450354734 | 450 (21%) |

### `Initialize containers`

| image | samples, s | median, s |
|---|---|---|
| current | 82, 83, 101, 102, 111 | 101 |
| slim | 73, 83, 89, 93, 95 | 89 |

The median saving is 12 s. The two sets of samples overlap.

### Build in the slim image

The installer (`dev` branch) built successfully.

| step | s |
|---|---|
| `Initialize containers` | 91 |
| `Download missing build dependencies` | 17 |
| `Build (production)` | 42 |

Refs the build downloaded or updated:

| ref | kind the slim image dropped |
|---|---|
| `org.gnome.Platform.Locale/x86_64/51` | Locale |
| `org.gnome.Sdk.Locale/x86_64/51` | Locale |
| `org.freedesktop.Platform.GL.default/x86_64/26.08` | GL |
| `org.freedesktop.Platform.GL.default/x86_64/26.08-extra` | GL |
| `org.freedesktop.Platform.codecs-extra/x86_64/26.08-extra` | codecs-extra |

All five are of the dropped kinds. What downloading them cost was not measured
on its own. The refs were listed before the dependency step and after the
build, and the 17 s of the dependency step may include other work. So the net
saving is at most the 12 s above, and less by whatever these downloads take.

### Cached `docker save` archive (current image)

| measure | value |
|---|---|
| archive size (zstd) | 1928758527 bytes (1929 MB) |
| `actions/cache` restore | 34.9 s |
| `docker load` | 59.7 s |
| restore plus load | 94.6 s |
| current image, median pull | 101 s |

Restore and load were timed once. Their sum is 6.4 s below the median pull and
inside the range of the pull samples (82–111 s). It also leaves out filling the
`/var/lib/flatpak` volume, which `Initialize containers` includes.

## Conclusion

**Cache: do not adopt.**

- 94.6 s is not clearly below the 101 s median pull.
- A job-level `container:` is pulled before the first step, so `actions/cache`
  cannot feed it. We would have to replace `container:` and the
  `flatpak-builder` action with our own `docker run` steps.
- Only one of the six archives (three images on two architectures) was
  measured. If the others compress like it (92% of the registry size), the six
  total about 11.4 GB. That is an estimate, and it is more than the default
  10 GB repository cache (see [cache-strategy.md](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md)).
- Hosted jobs run on separate machines, so one pull cannot be shared.

**Slim image: do not adopt.**

- The net median saving is at most 12 s a job, below the 30 s needed.
- Publishing and rebuilding three images on two architectures costs more than
  it gains. The upstream repository lists no slim tag, so we would have to
  rebuild our own whenever a runtime updates. The build updates a stale
  runtime, which downloads it again. installer's `flatpak.yml` records
  `Invalid cross-device link` failures from such updates, and works around them
  with a volume and a second attempt.
- The repository is public, so standard hosted runner minutes are not billed.

No build or gate changes.
