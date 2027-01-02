---
sidebar_position: 3
title: "Publishing to FlatPark"
---

Users install the app from [FlatPark](https://flatpark.org):

```sh
flatpak remote-add --if-not-exists flatpark https://dl.flatpark.org/flatpark.flatpakrepo
flatpak install flatpark org.tunaos.ExtensionsStore
```

Nothing is submitted by hand after the first listing.

1. A change to the app is merged to `main`.
2. The **Release** workflow runs the tests, builds the Flatpak natively for
   x86_64 and aarch64, and attaches each architecture's built `/app` tree
   (`gnome-extensions-store-<arch>.tar.gz`, plus a `.flatpak` bundle) to a new
   GitHub release. Versions count up from the latest `v*` tag.
3. The last job runs `flatpark/publish-action`, which tells FlatPark about the
   release. FlatPark pins the tarballs by checksum, unpacks them the way an
   install would, and publishes the update within minutes. A release it can't
   unpack is held back and the previous version stays available.

FlatPark also checks the repository's latest release twice a day, so a missed
notice is caught anyway. The package itself (`registry/org.tunaos.ExtensionsStore`
in flatpark/flatpark) only unpacks the tarball and starts the app from it; if
the layout of `/app` changes (the install prefix, the bundled git), the package's
wrapper there needs the matching change.
