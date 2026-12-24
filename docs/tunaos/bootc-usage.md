---
sidebar_position: 6
title: "Update, switch and pin images"
description: "Day-to-day bootc commands on TunaOS: check the status, update, switch to another image, and pin a version."
---

TunaOS uses [bootc](https://github.com/bootc-dev/bootc). The whole system is one
image, and an update replaces that image. The previous image stays on the disk
so that you can go back. This page has the commands for daily use.

| Task | Command |
| --- | --- |
| Show the current image | `bootc status` |
| Look for an update, change nothing | `sudo bootc upgrade --check` |
| Get an update for the next start | `sudo bootc upgrade` |
| Change to another image | `sudo bootc switch <image>` |
| Go back to the previous image | `sudo bootc rollback` |

An update, a switch and a rollback take effect when you restart.

## Check the current image

```bash
bootc status
```

This shows the image that runs now, the image that is ready for the next start
(if there is one), and the previous image. For a script, use JSON:

```bash
bootc status --json | jq '.status.booted.image.image'
```

## Update

```bash
sudo bootc upgrade
sudo systemctl reboot
```

`bootc upgrade` downloads the new image and prepares it. Your running system
does not change until you restart.

To let the system update by itself, turn on the timer. It restarts the computer
when it applies an update:

```bash
sudo systemctl enable --now bootc-fetch-apply-updates.timer
systemctl status bootc-fetch-apply-updates.timer
```

## Switch to another image

`bootc switch` moves the system to a different desktop or base. It downloads
the image, then uses it from the next start. Back up your files first. Read
[Choose a variant](../choosing-a-variant.md) for the image names.

```bash
# The same base, with NVIDIA drivers
sudo bootc switch ghcr.io/tuna-os/yellowfin:gnome-nvidia
sudo systemctl reboot
```

To move between bases, or from another bootc system, read the
[bootc-migrate guide](../bootc-migrate/index.md) first. It checks the target
before it changes anything.

## Pin a version

A tag such as `yellowfin:gnome` moves with each update. A digest names one exact
image. Use a digest when every machine must run the same system:

```bash
skopeo inspect docker://ghcr.io/tuna-os/yellowfin:gnome | jq -r '.Digest'
sudo bootc switch ghcr.io/tuna-os/yellowfin@sha256:<digest>
sudo systemctl reboot
```

A pinned system gets no updates. Switch back to the tag to get them again.

## Next steps

- [Roll back an update](../bootc-rollback.md): a worked example, with boot problems.
- [Add packages or build your own image](../layering.md).
- [Troubleshooting](../troubleshooting.md#update-and-rollback-problems).
- [bootc resources](../bootc-resources.md): upstream docs and articles.
