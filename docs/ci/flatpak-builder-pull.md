---
sidebar_position: 17
title: "Flatpak builder image pull time (tuna-os/installer)"
---

Spike for tuna-os/ci#177, measured 2026-12-26. It follows
tuna-os/installer#577, whose numbers are in that repo's
`docs/ci-setup-tax.md` (run 51931702778): in the 7 days from
2026-12-19T09:19:26Z, `Initialize containers` took 1227.0 job-minutes in
`flatpak.yml` and 770.3 in `flatpak-frontends.yml`.

**Provisional result: do not build our own image yet.** The current image is
measured. The slim image and the cache option that #177 asks to compare it
with are not, so #177 stays open (see
[Still to measure](#still-to-measure-under-177)). A slimmer image might save
20–35 s per job. That is an estimate, and it has to be weighed against
publishing and rebuilding three images on two architectures.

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
codecs-extra are the candidates to drop (no build has been tried without
them): 445 MB (21%) of `gnome-51`, 458 MB (19%) of `kde-6.11`, 436 MB (24%)
of `freedesktop-25.08`.

## Slimmer image (estimated, not measured)

No slim image was built or pulled: the environment that wrote this had no
container engine, and the upstream repository lists no slim tag. The two
figures come from the current images and are not measured bounds:

- time falls in proportion to size (19–24%): about 19–24 s a job;
- each MB removed saves what separates the current images from each other,
  about 0.08 s (median 80 s at 1829 MB, 127 s at 2415 MB): about 35 s a job.

At the job-minutes above and a mean pull of about 100 s, 20–35 s a job is
roughly 400–700 job-minutes a week out of 1997.

This assumes the build does not download the dropped refs again. That is not
verified. If it does, the saving shrinks or disappears.

## Cache options on hosted runners (not measured)

- A job-level `container:` is pulled before the first step, so `actions/cache`
  cannot feed it. Using a cached `docker save` archive means replacing
  `container:` and the `flatpak-builder` action with our own `docker run`
  steps.
- The archive still has to be restored and loaded. Neither time was measured,
  nor was the archive size. If it compresses about as well as the registry
  layers, the six archives total about 12 GB, more than the default 10 GB
  repository cache (see [cache-strategy.md](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md)).
- Hosted jobs run on separate machines, so one pull cannot be shared.

## Why not adopt yet

- Cost: the upstream repository lists no slim tag. Our own images would have
  to be rebuilt whenever a runtime updates, for GNOME, KDE and Freedesktop on
  amd64 and arm64. The build updates a stale runtime, which downloads it
  again. installer's `flatpak.yml` records `Invalid cross-device link`
  failures from such updates, and works around them with a volume and a second
  attempt.
- Gain: not measured. The repository is public, so standard hosted runner
  minutes are not billed.

## Still to measure under #177

No build or gate changes for either.

1. **Slim image.** Publish a trial image without Locale, GL and codecs-extra,
   for example `gnome-51` on amd64. Pull it and the current image on the same
   hosted runner label, with the same `/var/lib/flatpak` volume, several times
   each. Record the compressed size and the `Initialize containers` time. Then
   run the build in it and record whether it downloads any dropped ref again,
   and how long that takes. Publishing needs a workflow that can write to a
   registry.
2. **Cache.** On a hosted runner, save the current image with `docker save`,
   store it with `actions/cache`, and record the archive size, the restore
   time and the `docker load` time. Compare their sum with the pull time above.

Adopt an image only if the measured saving clearly outweighs the cost of
publishing and rebuilding it.
