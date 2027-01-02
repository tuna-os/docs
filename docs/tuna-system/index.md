---
sidebar_position: 1
sidebar_label: "TunaOS System"
title: "TunaOS System"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/tuna-system
---

One window, the same on every desktop. It shows which version of TunaOS you run and checks for updates. It restarts to finish them. It goes back to the previous version when something is wrong.
You do not need a terminal.

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## What it does today

| Page | What you can do |
|---|---|
| Overview | See if an update waits, and open Updates from there. See the name, version, build date and fingerprint of your system. Copy system information for a request for help. |
| Updates | Check for an update. Download and install it. Restart to finish. |
| Previous Version | Go back: start the previous version at the next restart. Undo that before you restart. |

When the app cannot read the system, each page says so and offers another try. When the computer has no TunaOS update service, each page says that instead, and offers no other try. When a check or an install fails, a banner says so. The CI `screenshots` job draws and checks all three. When a change is made but the new state cannot be read, the pages show no old state: they say that the system could not be read and offer another try. No screenshot covers this case.

You can close the window during an install. The install continues, and a notification says so. When it ends, a notification says that the update is ready, with a **Restart** button, or that it failed. **Restart** opens the app, which asks before it restarts. If you open the app during the install, it shows the install. If you close the window and then dismiss the password prompt, the install never starts: the notification that says the install continues is removed, no completion notification is sent, and the app quits. The CI `screenshots` job checks completed, failed and dismissed background installs against the scripted test helper. The dismissed password prompt case is proven against the scripted test helper by the CI `screenshots` job in run 52666195000. Running on a real desktop is unproven.

We designed the pages for disk protection (recovery key, TPM, Secure Boot). They are not built yet.
Refer to [docs/SYSTEM-GUI.md in tunaOS](https://github.com/tuna-os/tunaOS/blob/main/docs/SYSTEM-GUI.md) for the design and the reasons.

![The Updates page](https://raw.githubusercontent.com/tuna-os/tuna-system/main/docs/screenshots/updates.png)

The pictures are from CI run 51096237112 (the `screenshots` artifact), drawn against the scripted test helper.

## How it works

```text
tuna-system (GTK 4 and libadwaita, runs as you)
   │  D-Bus: org.tunaos.System1
   ▼
tuna-system-helper (root, starts when needed, quits when idle)
   │  asks polkit for each call, then runs bootc with fixed arguments
   ▼
bootc
```

- The app never runs a program as root. It sends four calls to the helper: `GetStatus`, `CheckForUpdate`, `InstallUpdate` and `GoBack`.
- The helper asks polkit about each call. Each call has its own action. No argument comes from the caller, so a caller cannot choose an image or a flag.
- Restart goes to systemd-logind, which has its own polkit check.
- The data layer, `crates/core`, reads the `bootc status` document, `os-release` and a few files in `/sys`. It has no GTK, no D-Bus and no root, so a headless host runs its tests.
- If bootc is missing, or the system is not an image system, the app says so in plain words. It does not fail.

## Build and test

```bash
just check          # format, lints, unit tests, data files
just screenshots    # draws every page headless, into target/screenshots
just demo           # opens the app against a scripted test helper
```

The test helper, `tuna-system-mock-helper`, serves the same D-Bus interface on the session bus.
It plays one story: up to date, update found, update installed, going back.
With `--notifications` it also stands in for the notification service of the desktop.
It never touches your machine. Build it with `--features mock`.

## Release

`.github/workflows/release.yml` starts only by hand. By default it is a dry run: it builds and checks the app tarball and the helper files, and publishes nothing.
To publish, the owner approves the version, then someone pushes its tag and starts the workflow on that tag with the dry run off.

## Files for an image

| File | Install to |
|---|---|
| `tuna-system-helper` | `/usr/libexec/tuna-system-helper` |
| `data/org.tunaos.System1.service` | `/usr/share/dbus-1/system-services/` |
| `data/org.tunaos.System1.conf` | `/usr/share/dbus-1/system.d/` |
| `data/org.tunaos.System1.policy` | `/usr/share/polkit-1/actions/` |
| `data/tuna-system-helper.service` | `/usr/lib/systemd/system/` |
| the app | the Flatpak `org.tunaos.System`, or `tuna-system` plus `data/org.tunaos.System.*` |

## Licence

Apache-2.0. The fish icon is the Noto Emoji fish (Apache-2.0), copied from the [TunaOS brand repository](https://github.com/tuna-os/branding). Refer to `data/icons/third-party/`.
