---
sidebar_position: 1
sidebar_label: "Ubuntu"
title: "Ubuntu"
hide_title: true

status: archived
---

:::caution[Archived]

The `tuna-os/ubuntu` repository was **archived on 2026-08-12**.
This page is kept for historical reference only; no new builds are
published from this repo. Ubuntu 26.04 images are now built and published
from the main [tunaOS](https://github.com/tuna-os/tunaOS) pipeline as the
[Grouper](/variants#grouper) variant — see [tunaos.org/download](https://tunaos.org/download)
for current builds.
:::

## Successor images

The standalone `ghcr.io/tuna-os/ubuntu:26.04` image and its ISO workflow are
retired. Do not use the archived repository's pull, switch, or download
instructions for a new installation.

Choose the maintained in-tree successor that matches the Ubuntu release you
need:

| Ubuntu base | TunaOS variant | Start here |
| --- | --- | --- |
| Ubuntu 26.04 | Grouper | [Grouper overview](/variants#grouper) and [technical guide](/docs/grouper) |
| Ubuntu 24.04 LTS | Gurnard | [Gurnard overview](/variants#gurnard) |

TunaOS has no prebuilt ISOs. [Escape Hatch](/download) or the
[ISO builder](https://iso.tunaos.org) in your browser makes the ISO from the
current image. If they do not list a variant, do not assume that it has a
supported build.

## Historical source

The archived [tuna-os/ubuntu](https://github.com/tuna-os/ubuntu) repository is
retained for source history only. Its last commit was published without a
GitHub Release or a supported migration contract. Existing users should choose
an in-tree successor above rather than switching to an archived image tag.
