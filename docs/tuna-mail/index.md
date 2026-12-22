---
sidebar_position: 1
sidebar_label: "Tuna Mail"
title: "Tuna Mail"

status: unknown
---

Tuna Mail (`org.tunaos.mail`) is the TunaOS email app for Android: Thunderbird for Android with
native Tuta and Proton Mail accounts next to IMAP and POP3. It installs beside Thunderbird and
K-9 Mail. Android 7.0 or later.

:::note
The first release, 0.1.0, is not out yet. The download and Obtainium steps below work once it is.
:::

## Download

Get the APK from [GitHub releases](https://github.com/tuna-os/tuna-mail/releases):

- `tuna-mail-<version>-arm64-v8a.apk` for phones and tablets
- `tuna-mail-<version>-x86_64.apk` for x86_64 devices and emulators

Open it on the device and allow your browser or file manager to install apps when Android asks.
There is no Play Store or F-Droid listing.

## Obtainium

[Obtainium](https://obtainium.imranr.dev/) installs Tuna Mail and keeps it up to date. With it
installed, tap this on the device:

[![Get it on Obtainium](https://raw.githubusercontent.com/ImranR98/Obtainium/main/assets/graphics/badge_obtainium.png)](https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22org.tunaos.mail%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2Ftuna-os%2Ftuna-mail%22%2C%22author%22%3A%22tuna-os%22%2C%22name%22%3A%22Tuna%20Mail%22%2C%22additionalSettings%22%3A%22%7B%5C%22filterReleaseTitlesByRegEx%5C%22%3A%20%5C%22%5ETuna%20Mail%20%5C%22%2C%20%5C%22versionExtractionRegEx%5C%22%3A%20%5C%22%5B0-9%5D%2B%28%5C%5C%5C%5C.%5B0-9%5D%2B%29%2A%5C%22%2C%20%5C%22includePrereleases%5C%22%3A%20false%2C%20%5C%22autoApkFilterByArch%5C%22%3A%20true%7D%22%7D)

## Verify the download

The release certificate has this SHA-256 fingerprint:

```
41:47:22:60:29:05:33:43:2A:BF:DB:7D:80:11:FE:A8:25:67:9D:74:FB:36:03:6D:32:C6:31:D7:5B:F1:E8:AD
```

```sh
sha256sum -c SHA256SUMS --ignore-missing
apksigner verify --print-certs tuna-mail-<version>-arm64-v8a.apk
```

## Accounts

- **Tuta** and **Proton Mail** are native; Proton needs no Bridge.
- **IMAP and POP3** work with any provider.
- **Gmail and Microsoft 365** have no OAuth sign-in in Tuna Mail yet.
- Most Gmail and Microsoft 365 accounts do not accept password sign-in.

Tuna Mail has no affiliation with Mozilla, Tuta or Proton, and those organizations do not endorse
it. It is distributed under
GPL-3.0-or-later. Report problems on [its issue tracker](https://github.com/tuna-os/tuna-mail/issues).
