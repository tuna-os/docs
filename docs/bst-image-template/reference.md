---
sidebar_position: 7
title: "Reference"
---

The details the [quick start](https://github.com/tuna-os/bst-image-template/blob/main/README.md) leaves out.

- [How it works](#how-it-works)
- [Files](#files)
- [A program built from source](#a-program-built-from-source)
- [Building on your own computer](#building-on-your-own-computer)
- [Updates](#updates)
- [Keeping the cache working](#keeping-the-cache-working)
- [Workflows](#workflows)
- [Troubleshooting](#troubleshooting)

## How it works

Bluefin comes in through one junction,
[`elements/dakota.bst`](https://github.com/tuna-os/bst-image-template/blob/main/elements/dakota.bst), pinned to a Dakota commit
that Dakota's CI already built. So about 1,190 of the image's 1,210 elements
download from Bluefin's cache, and CI only builds what you add. The CI comes
from [tuna-os/bst-ci](https://github.com/tuna-os/bst-ci), the same pipeline
as tuna-os's [GNOME](https://github.com/tuna-os/ohio),
[XFCE](https://github.com/tuna-os/brussels) and
[KDE Plasma](https://github.com/tuna-os/tromso) images.

The first build in a new copy runs
[`scripts/setup.sh`](https://github.com/tuna-os/bst-image-template/blob/main/scripts/setup.sh), which writes your account and
repository name into the image's name, its os-release, the address it
updates from, and its labels. To use other names, run it yourself and
commit: `scripts/setup.sh <owner> <image> "Pretty Name"`.
The script rejects a title that the image files cannot hold, such as one
with quotes, `$` or `:`.

## Files

```
elements/
  dakota.bst              Bluefin, pinned to a Dakota commit with a green build
  custom/deps.bst         everything you add to the image
  custom/files.bst        copies files/custom/ into the image
  custom/os-release.bst   your image's name, URLs and update address
  custom/fastfetch.bst    example: a program built from source
  custom/signing.bst      optional: computers check your cosign key
  oci/                    image assembly, adapted from Dakota (leave it alone)
files/custom/             files for the image (/usr, /etc)
examples/desktops/        other desktops, ready to copy
```

## A program built from source

1. Copy [`elements/custom/fastfetch.bst`](https://github.com/tuna-os/bst-image-template/blob/main/elements/custom/fastfetch.bst)
   to `elements/custom/<name>.bst`, and change `url` and `track`.
2. Fill in `ref` (needs podman and just, see below):

   ```sh
   just bst source track custom/<name>.bst
   ```

3. Add `- custom/<name>.bst` to `elements/custom/deps.bst`.

`meson`, `cmake`, `autotools`, `make`, `pyproject` and `cargo` work as they
are. For another element kind, add it under `plugins:` in `project.conf`.

## Building on your own computer

You need podman and [just](https://github.com/casey/just), about 80 GB of
free disk, and sudo (bootc wants the image in root's podman store).

```sh
just check-cache    # what you'd build; everything else downloads
just build          # build and load localhost/<image>:latest
just chunkify       # optional: one layer per component, for smaller updates
just lint           # bootc container lint
```

The first build downloads about 28 GB. `just` on its own lists every recipe.

## Updates

| What | When | Needs |
| --- | --- | --- |
| Your image rebuilds | every day, and on every push to `main` | nothing |
| **Update Dakota** opens a pull request for the newest Bluefin | weekly | **Allow GitHub Actions to create and approve pull requests** (Settings → Actions → General), or a `BOT_TOKEN` secret |
| **Update bst-ci** opens a pull request for the newest CI | weekly | a `BOT_TOKEN` secret, because it changes workflow files |
| Dependabot updates the other GitHub Actions | weekly | nothing |

`BOT_TOKEN` is a fine-grained token for this repository with **Contents**,
**Pull requests** and **Workflows** set to read and write. With it, the
pull request checks also run on these pull requests. Without it, Update
bst-ci only leaves a warning. By hand: `just update-dakota` and
`just update-bst-ci` (both need the `gh` tool).

> [!WARNING]
> Don't run `bst source track dakota.bst`. It can pick a Dakota commit that
> Dakota's CI hasn't built yet, and then you build all of Bluefin yourself.

## Keeping the cache working

Bluefin's elements only come from the cache while their cache keys match
Dakota's build. These change them:

- **An option changed from Dakota's default** (`gaming`, `x86_64_v3`, ...):
  almost everything rebuilds, which takes hours.
- **Your own junction or patches for gnome-build-meta or freedesktop-sdk:**
  the same.
- **An override in `elements/dakota.bst`:** the replaced element and
  everything above it rebuild. Near the top of the tree that's minutes. The
  template has one, `custom/os-release.bst`, which rebuilds the boot layer
  and the stacks and compiles nothing.

Elements you add in `custom/deps.bst` never change Bluefin's keys. Changes
to Bluefin itself belong in
[projectbluefin/dakota](https://github.com/projectbluefin/dakota).

## Workflows

| Workflow | Runs on | Does |
| --- | --- | --- |
| `build.yml` | push to main, daily, by hand | first run: setup; then build, push to GHCR, sign |
| `pull-request.yml` | pull requests | lint `.bst` files, comment with a build estimate |
| `build-iso.yml` | after a build on main, by hand | build and boot-test the [installer ISO](https://github.com/tuna-os/bst-image-template/blob/main/docs/iso.md), kept as an Actions artifact for 14 days |
| `build-layered.yml` | changes to the layer, by hand | the [layered image](https://github.com/tuna-os/bst-image-template/blob/main/docs/layered.md), as `:layered` |
| `update-dakota.yml` | weekly, by hand | pull request for the newest Bluefin |
| `update-bst-ci.yml` | weekly, by hand | pull request for the newest bst-ci |

`build.yml` only builds elements that no public cache has, spread over
parallel jobs. It keeps each element it builds in your GHCR as
`ghcr.io/<owner>/<image>/bst-cache-image:<key>`, and each job's cache as
`ghcr.io/<owner>/<image>/cache-image-*`.

## Troubleshooting

**`bootc switch` fails with `unauthorized` or `manifest unknown`.**
The image is private, or the first build hasn't finished. Check that **Build
the image** is green. If it warns that the image is private, open its link,
then **Package settings → Change visibility → Public**.

**The build fails at the push with `denied` or `403`.**
Your organization may limit what workflows can do. In **Settings → Actions
→ General → Workflow permissions**, select **Read and write permissions**.

**Update Dakota fails with "Couldn't open the pull request".**
Tick **Allow GitHub Actions to create and approve pull requests** in
**Settings → Actions → General**, or add a `BOT_TOKEN` secret.

**CI builds for hours, or `just check-cache` lists hundreds of elements.**
Something changed Bluefin's cache keys. See
[Keeping the cache working](#keeping-the-cache-working).

**A local build fails with "Insufficient storage quota".**
BuildStream is out of disk space. The first build needs about 80 GB.

**A computer refuses an update: "A signature was required".**
You turned on [your own signing key](https://github.com/tuna-os/bst-image-template/blob/main/docs/signing.md) and the image wasn't
signed with it. Check that the `COSIGN_PRIVATE_KEY` and `COSIGN_PASSWORD`
secrets match `files/signing/cosign.pub`.

**`scripts/setup.sh` can't take the names from the git remote.**
Pass them yourself: `scripts/setup.sh <owner> <image>`.
