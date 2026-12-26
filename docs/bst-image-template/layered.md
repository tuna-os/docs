---
sidebar_position: 6
title: "Layered image: add to a published image"
---

The normal path builds your image from Dakota's elements, mostly from the
cache. The layered path skips that: it takes an image someone already
published, pinned by digest, and copies your additions on top. It's the
quickest way to try an idea, and it's how Universal Blue's image template
works.

```
ghcr.io/tuna-os/ohio@sha256:...     the base (layered/Containerfile)
  + your elements                   elements/layered/layer.bst
  = ghcr.io/<owner>/<image>:layered
```

## Which path to use

| | Normal (`just build`) | Layered (`just build-layered`) |
| --- | --- | --- |
| What you get | your own image, built from Dakota | someone else's image plus your files |
| Local build | downloads about 28 GB | pulls the base image (a few GB) |
| Add files and packages | yes | yes |
| Remove or replace something in the base | yes (overrides) | no |
| Change the desktop | yes ([desktops](https://github.com/tuna-os/bst-image-template/blob/main/docs/desktops.md)) | only by picking another base |
| Updates | weekly Dakota pull request | weekly Dependabot pull request for the base digest |

Start layered if you only want to add things. Your `elements/custom/` and
`files/custom/` work in both paths, so you can switch to the normal path
later without redoing anything.

## Build it

```sh
just build-layered
```

This builds the elements listed in `elements/layered/layer.bst`, copies each
of them (without their dependencies) into `.build-layer/`, and builds
`layered/Containerfile` with that directory on top of the base. The result
is `localhost/<image>:layered`.

On GitHub, **Build the layered image** does the same on every push to
`main` that touches the layer, and pushes `ghcr.io/<owner>/<image>:layered`
with a keyless signature. Switch a machine to it:

```sh
sudo bootc switch ghcr.io/<owner>/<image>:layered
```

## What goes in the layer

`elements/layered/layer.bst` lists the elements to copy onto the base. It
starts with two:

- `custom/os-release.bst`: your image's name and update reference, in place
  of the base's. Keep it, or the system names itself after the base and
  Bluefin's update tools look for updates in the wrong place.
- `custom/files.bst`: everything under `files/custom/`.

Add more below them:

```yaml
depends:
  - custom/os-release.bst
  - custom/files.bst
  - custom/fastfetch.bst
```

Each element is copied **without its dependencies**. They have to be in the
base image already. That's why the base must be built from Dakota (or a fork
of it, as tuna-os's images are): programs you build here link against
Dakota's libraries, and the base has to have the same ones.

> [!WARNING]
> Don't use a Fedora-based image (Bluefin's Fedora builds, Aurora, Bazzite,
> Fedora Atomic) as the base. The files will copy, but programs built here
> won't find their libraries.

## Change the base

Edit the `FROM` line in `layered/Containerfile`. Keep the tag and the
digest, so Dependabot can bump the digest when the tag moves:

```dockerfile
FROM ghcr.io/<owner>/<image>:latest@sha256:<digest>
```

To find the current digest of a tag:

```sh
skopeo inspect --format '{{.Digest}}' docker://ghcr.io/<owner>/<image>:latest
```

Your own image from the normal path works as a base too. Build it once, then
layer quick changes on top of it.

## Limits

- Only additions. Copying a file over one from the base replaces it, but
  you can't remove packages.
- The layered image isn't chunked, so each update downloads your whole
  layer again. Keep the layer small.
