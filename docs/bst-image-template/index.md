---
sidebar_position: 1
sidebar_label: "bst-image-template"
title: "bst-image-template"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/bst-image-template
---

Make your own Linux image based on
[Bluefin (Dakota)](https://github.com/projectbluefin/dakota). GitHub builds
it for free, and your computers update from it automatically.

You only keep your own changes here. The rest of Bluefin downloads from its
public cache, so nothing big gets compiled.

## Quick start

1. **Make your copy.** Click **Use this template → Create a new
   repository**. The repository's name becomes your image's name, so use
   something short and lowercase, like `my-os`.

2. **Wait for the build.** Open the **Actions** tab. The first run fills in
   your names and starts the real build, which usually takes under two
   hours. Your image is ready when **Build the image** has a green check.

3. **Switch a computer to it.** On a computer that runs Bluefin, Aurora,
   Bazzite or another bootc system:

   ```sh
   sudo bootc switch ghcr.io/<owner>/<image>:latest
   sudo systemctl reboot
   ```

   It now updates itself from every new build, and `sudo bootc rollback`
   takes you back. For a new computer, use the [installer ISO](https://github.com/tuna-os/bst-image-template/blob/main/docs/iso.md).

If the build warns that your image is private, open its link, then **Package
settings → Change visibility → Public**, because computers can't download a
private image.

You don't need BuildStream, podman or a signing key on your own computer.

## Add your own things

Edit [`elements/custom/deps.bst`](https://github.com/tuna-os/bst-image-template/blob/main/elements/custom/deps.bst), on GitHub or in
a clone, and commit. Each commit to `main` builds a new image.

- **A package that Bluefin, GNOME or freedesktop-sdk has:** add a line such
  as `- freedesktop-sdk.bst:components/nano.bst`. It comes from the cache.
- **Files** (settings, systemd units, scripts): put them under
  `files/custom/` at their path in the image, for example
  `files/custom/etc/my-app.conf`.
- **A program built from source:** copy
  [`elements/custom/fastfetch.bst`](https://github.com/tuna-os/bst-image-template/blob/main/elements/custom/fastfetch.bst)
  ([steps](https://github.com/tuna-os/bst-image-template/blob/main/docs/reference.md#a-program-built-from-source)).

A pull request gets a comment that lists what it will build and how long
that should take.

## Optional: automatic Bluefin updates

Every week, a workflow opens a pull request that moves your image to the
newest Bluefin. To let it, open **Settings → Actions → General**, tick
**Allow GitHub Actions to create and approve pull requests** and click
**Save**. Then merge the pull requests it opens. Your image also rebuilds
every day, but that rebuild uses the Bluefin commit your repository pins.
New Bluefin changes, including security fixes, arrive only when you merge
the weekly pull request.

## More

- [Other desktops](https://github.com/tuna-os/bst-image-template/blob/main/docs/desktops.md): niri, Tuna Desktop, XFCE, KDE
  Plasma, COSMIC or Pantheon, in place of or next to GNOME.
- [Installer ISO](https://github.com/tuna-os/bst-image-template/blob/main/docs/iso.md): install your image on a new computer.
- [DDI output](https://github.com/tuna-os/bst-image-template/blob/main/docs/ddi.md): opt-in mkosi disk-image and sysupdate example.
- [Signing](https://github.com/tuna-os/bst-image-template/blob/main/docs/signing.md): make computers refuse updates you didn't sign.
- [End-to-end screenshots](https://github.com/tuna-os/bst-image-template/blob/main/docs/e2e.md): boot an image or the ISO and save screenshots.
- [Layered image](https://github.com/tuna-os/bst-image-template/blob/main/docs/layered.md): add files on top of an image someone
  already published.
- [Reference](https://github.com/tuna-os/bst-image-template/blob/main/docs/reference.md): building on your own computer, the
  workflows, keeping the cache working, and troubleshooting.

Questions or bugs:
[open an issue](https://github.com/tuna-os/bst-image-template/issues).
Problems in Bluefin itself go to
[projectbluefin/dakota](https://github.com/projectbluefin/dakota).

## License

MIT, same as Dakota (see LICENSE). The files in `elements/oci/` are adapted
from [projectbluefin/dakota](https://github.com/projectbluefin/dakota).
