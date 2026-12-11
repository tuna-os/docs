---
sidebar_position: 1
sidebar_label: "bst-image-template"
title: "bst-image-template"
hide_title: true

status: unknown
---

Build your own bootc image on top of
[Bluefin (Dakota)](https://github.com/projectbluefin/dakota) with
[BuildStream](https://buildstream.build), on free GitHub runners.

Your repository only holds what you add. Bluefin itself comes in through one
junction, [`elements/dakota.bst`](https://github.com/tuna-os/bst-image-template/blob/main/elements/dakota.bst), pinned to a Dakota
commit that Dakota's CI already built. That means almost all of the image
(about 1,190 of 1,210 elements) downloads from Bluefin's public cache instead
of building.

The CI comes from [tuna-os/bst-ci](https://github.com/tuna-os/bst-ci), the
same pipeline used by tuna-os's
[GNOME](https://github.com/tuna-os/ohio),
[XFCE](https://github.com/tuna-os/brussels),
[KDE Plasma](https://github.com/tuna-os/tromso) and
[Pantheon](https://github.com/tuna-os/athens) images.

## What you need

- A GitHub account. The builds run on GitHub's free runners.
- `git` on your computer.
- To use the image: a computer running Bluefin or another bootc system
  (Fedora Atomic, Aurora, Bazzite, ...). Or a USB stick, to install from the
  [live ISO](https://github.com/tuna-os/bst-image-template/blob/main/docs/iso.md).

You don't need podman, BuildStream or a signing key to get started. CI
builds everything and signs it for you.

## Quick start

### 1. Make your copy

Click **Use this template → Create a new repository**. The repository name
becomes your image's name, so pick something short and lowercase, like
`my-os`.

Then, in your new repository:

- Open **Settings → Actions → General → Workflow permissions**, select
  **Read and write permissions** and click **Save**. CI needs this to push
  your image to GHCR.
- Open the **Actions** tab. If GitHub shows a button to enable workflows,
  click it.

### 2. Run the setup script

```sh
git clone https://github.com/<owner>/<image>.git
cd <image>
scripts/setup.sh
```

The script reads your account and repository name from the git remote and
fills them in everywhere: the image name, its os-release, the GHCR address
that updates come from, and the image labels. To set them yourself, run
`scripts/setup.sh <owner> <image> "Pretty Name"`.

Check what changed, then push:

```sh
git diff
git commit -am "Set up my image"
git push
```

### 3. Wait for the first build

The push starts **Build the image** in the **Actions** tab. Almost all of
the image downloads from Bluefin's cache; CI only builds the few elements
that are yours. It's done when the run has a green check.

Your image is now at `ghcr.io/<owner>/<image>:latest`.

> [!IMPORTANT]
> GHCR makes new packages private, and a private image can't be pulled
> without logging in. On your profile, open **Packages → \&lt;image> → Package
> settings → Change visibility** and select **Public**.

### 4. Switch a computer to it

On a computer running Bluefin or another bootc system:

```sh
sudo bootc switch ghcr.io/<owner>/<image>:latest
sudo systemctl reboot
```

After the reboot, `sudo bootc status` shows your image as **Booted image**.
From then on, the computer updates itself every time CI pushes a new
build.

To install on a new computer instead, use the [live ISO](https://github.com/tuna-os/bst-image-template/blob/main/docs/iso.md).

> [!TIP]
> Changed your mind? `sudo bootc rollback` and a reboot take you back to the
> image you had before you switched.

### 5. Make it yours

Add packages and files (see [Adding things](#adding-things) below),
commit, and push. Every push to `main` builds a new image. Pull requests
get a build estimate first, so you can see the cost of a change before you
merge it.

## Repository layout

```
elements/
  dakota.bst              Bluefin, pinned to a Dakota commit with a green build
  custom/deps.bst         the list of things you add to the image
  custom/files.bst        copies files/custom/ into the image
  custom/os-release.bst   your image's name, URLs and update reference
  custom/fastfetch.bst    example: a program built from source
  custom/signing.bst      optional: installed systems check your cosign key
  oci/                    image assembly, adapted from Dakota (leave it alone)
files/custom/             files for the image root (/usr, /etc)
examples/desktops/        other desktops, ready to copy
docs/                     guides
```

## Adding things

Everything you add goes into
[`elements/custom/deps.bst`](https://github.com/tuna-os/bst-image-template/blob/main/elements/custom/deps.bst).

- **A package Dakota, GNOME or freedesktop-sdk already has.** Add its element
  name, e.g. `freedesktop-sdk.bst:components/nano.bst`. It's almost always
  cached, so there's nothing to build.
- **Files** (config, systemd units, dconf defaults, scripts). Put them under
  `files/custom/` at the path they should have in the image, e.g.
  `files/custom/etc/dconf/db/distro.d/50-my-defaults`.
- **A program built from source.** Copy
  [`custom/fastfetch.bst`](https://github.com/tuna-os/bst-image-template/blob/main/elements/custom/fastfetch.bst), change the URL,
  then fill in the ref:

  ```sh
  just bst source track custom/<name>.bst
  ```

  `meson`, `cmake`, `autotools`, `make` and `pyproject` work out of the box.
  For any other element kind, add it under `plugins:` in `project.conf`
  first.

When you open a pull request, CI lints your elements and comments with a list
of what isn't cached (and so will be built) and how long that should take.

## Guides

- [Other desktops](https://github.com/tuna-os/bst-image-template/blob/main/docs/desktops.md): add a session next to GNOME (niri), or
  replace GNOME (Tuna Desktop, XFCE, KDE Plasma, COSMIC, Pantheon).
- [Signing](https://github.com/tuna-os/bst-image-template/blob/main/docs/signing.md): images are signed keyless already. Add your own
  key so installed systems refuse unsigned updates.
- [Layered image](https://github.com/tuna-os/bst-image-template/blob/main/docs/layered.md): skip building Bluefin; copy your
  additions onto a published image instead. The fastest way to start.
- [Live ISO and installer](https://github.com/tuna-os/bst-image-template/blob/main/docs/iso.md): `just iso` builds a bootable ISO that
  installs your image.

## Building locally

You need podman and [just](https://github.com/casey/just). The export step
uses sudo, because bootc expects the image in the rootful podman store.

```sh
just check-cache       # list what you'd build; everything else downloads
just build             # build and load localhost/<image>:latest
just chunkify          # optional: one layer per component, for smaller updates
just lint              # bootc container lint
```

The first build downloads about 28 GB. Have about 80 GB free.

## Staying up to date

- **Update Dakota** runs weekly. It opens a pull request that moves
  `elements/dakota.bst` to Dakota's newest green commit. Merge it to rebuild
  on the new Bluefin. To do the same by hand: `just update-dakota`.
- **Build the image** also runs daily, so you pick up security fixes.
- **Update bst-ci** runs weekly and opens a pull request that moves the
  shared CI workflows to [tuna-os/bst-ci](https://github.com/tuna-os/bst-ci)'s
  newest commit. A pull request that changes workflow files needs a token
  with workflow access, so this one only works once you add a `BOT_TOKEN`
  secret: a fine-grained token for this repository with **Contents**,
  **Pull requests** and **Workflows** set to read and write. By hand:
  `just update-bst-ci`.
- **Dependabot** opens a weekly pull request for the other GitHub Actions.

> [!WARNING]
> Don't run `bst source track dakota.bst`. It can land on a commit Dakota's
> CI hasn't built yet, and then you'd build all of Bluefin yourself.

## Keeping the cache working

Dakota's elements only come from the cache while their cache keys match
Dakota's own build. These things break that:

- **Changing an option from Dakota's default** (`gaming`, `x86_64_v3`, ...)
  changes the keys of almost everything. You'd build Bluefin yourself, which
  takes hours.
- **Your own junction or patches for gnome-build-meta or freedesktop-sdk.**
  Same result.
- **An override in `elements/dakota.bst`** changes the keys of the replaced
  element and everything that depends on it. Near the top of the tree (where
  only stacks depend on it) that costs minutes.

The template ships one override: `custom/os-release.bst` replaces Bluefin's
os-release, because Bluefin's update tools read the image reference from it.
That rebuilds the initramfs assembly, the boot layer and the stacks, which
takes minutes and compiles nothing.

Elements you add on top never change Dakota's keys. If you need a change in
Bluefin itself, send it to
[projectbluefin/dakota](https://github.com/projectbluefin/dakota).

## CI workflows

| Workflow | Runs on | Does |
| --- | --- | --- |
| `build.yml` | push to main, daily, manual | build, export, chunkify, push to GHCR, sign |
| `pull-request.yml` | pull requests | lint `.bst` files, comment with a build estimate |
| `update-dakota.yml` | weekly, manual | pull request that moves the Dakota junction |
| `build-layered.yml` | push to main that touches the layer, pull requests, manual | the [layered image](https://github.com/tuna-os/bst-image-template/blob/main/docs/layered.md), pushed as `:layered` |
| `update-bst-ci.yml` | weekly, manual | pull request that moves the bst-ci pins (needs `BOT_TOKEN`) |
| `build-iso.yml` | after a build on main, manual | live ISO, QEMU boot test, push to `ghcr.io/<owner>/<image>/live-iso` |

`build.yml` only builds elements that no public cache has. It spreads them
over parallel jobs and stores their caches in your GHCR as
`ghcr.io/<owner>/<image>/cache-image-*`. If nothing changed, no build jobs
run. Details are in [tuna-os/bst-ci](https://github.com/tuna-os/bst-ci).

## Troubleshooting

**The build fails at "push" with `denied` or `403`.**
CI can't write to GHCR. Go to **Settings → Actions → General → Workflow
permissions** and select **Read and write permissions**.

**`bootc switch` fails with `unauthorized` or `manifest unknown`.**
The package is private, or the first build hasn't finished. Make the
package public (step 3) and check that the **Build the image** run is green.

**`setup.sh` says it can't take the names from the git remote.**
You're probably running it in the template itself, or in a clone that
doesn't come from GitHub. Pass the names yourself:
`scripts/setup.sh <owner> <image>`.

**CI builds for hours, or `just check-cache` lists hundreds of elements.**
Something changed Dakota's cache keys. Usually that's an option you changed
in `project.conf`, a junction you tracked by hand, or an override in
`elements/dakota.bst`. See [Keeping the cache working](#keeping-the-cache-working).

**A local build fails with "Insufficient storage quota".**
BuildStream is out of disk space. Free some up. The first build needs
about 80 GB.

**An installed system refuses to update: "A signature was required".**
You turned on [signing with your own key](https://github.com/tuna-os/bst-image-template/blob/main/docs/signing.md), and the new
image wasn't signed with it. Check that the `COSIGN_PRIVATE_KEY` and
`COSIGN_PASSWORD` secrets match `files/signing/cosign.pub`.

## Getting help

- Questions or bugs in this template:
  [tuna-os/bst-image-template issues](https://github.com/tuna-os/bst-image-template/issues).
- Problems in Bluefin itself:
  [projectbluefin/dakota](https://github.com/projectbluefin/dakota).
- BuildStream: [docs.buildstream.build](https://docs.buildstream.build).
- bootc: [bootc-dev.github.io/bootc](https://bootc-dev.github.io/bootc/).

## License

MIT, same as Dakota (see LICENSE). The files in `elements/oci/` are adapted
from [projectbluefin/dakota](https://github.com/projectbluefin/dakota).
