---
sidebar_position: 2
title: "One migration process for Windows, Linux and macOS"
---

The three apps move a computer to TunaOS. This page sets one process and one
feature list for all three. Each app keeps its own engine. The person sees the
same steps, the same choices and the same words on every platform.

Status words follow `AGENTS.md`: **proven** has a run id, **unproven** has
code without a passed run, and **absent** has no code.

## The process

| Step | What the person sees | Rule for every app |
|---|---|---|
| 1. Check | "Can this computer move to TunaOS?" | Read only. Each refusal has a code and one plain sentence. |
| 2. Choose | System, account, and how to switch | Same catalog (`catalog/catalog.json`), same three switch modes. |
| 3. Prepare | Progress while the old system still runs | The old system stays the default. Cancel leaves no change. |
| 4. Switch | One restart | Mode decides the default after the restart. |
| 5. Settle in | The new system, with files and account | Undo works from both systems until step 6. |
| 6. Finish | "Free the space of the old system" | One-way. A separate, explicit confirmation. |

## The three switch modes

| Mode | After the restart | Old system | Who picks it |
|---|---|---|---|
| Try first | A one-time start of TunaOS. The next restart returns to the old system. | Untouched; default | The default for a first-time user |
| Switch now, keep the old system | TunaOS is the default. | Kept, with a "Previous system" start entry | A person who does not want a trial |
| Switch now, replace the old system | TunaOS is the default. | Removed after the files move over | A person who wants no way back |

"Switch now, replace" is "Switch now, keep" plus step 6 right away. The
engines therefore need two parts: a direct switch, and a finish step.

## Where each app stands

| Part | Windows (`windows/`) | Linux (`linux/`, `bootc-migrate/`) | macOS (`macos/`) |
|---|---|---|---|
| Check | Proven. Refusal codes in `app/headless_managed.go`. | Unproven in the app. `bootc-rebase scan --json` gives one verdict, the base and desktop changes, and the hardware that stops working. | Partial. Model gate only. FileVault and power checks absent. |
| Try first | Proven: VM, then a one-time native start. Hosted run 46935387773. | Absent in the app. For a link with `switch=try` or `switch=replace`, the app says that it keeps the old system. | Absent. |
| Switch now, keep | Proven: the one-time deployer start. Run 38844455285 in tuna-os/wootc. The Windows default stays. | Engine proven for package hosts (run 51010625060), ostree to composefs (run 50968727538), composefs to ostree (run 50983380292), ostree to ostree and niri to COSMIC (run 50784732196), GNOME to KDE (Bluefin to Aurora, run 51062258528) and composefs to composefs (Bluefin to Ohio, runs 51031090479 and 51039441319). Started from the app: a package host (run 51075593520) and ostree to composefs (run 51095260478). XFCE to GNOME is unproven (#531). | Unproven: Bootsahi installs beside macOS. No run on a Mac yet. |
| Switch now, replace | Absent. `wootc-go-native --reclaim` refuses. | The "Remove" row after the move runs `bootc-rebase commit`. Proven from the app for a package host: run 51049630284. The choice before the move is absent. | Absent. |
| Undo before step 6 | Proven: the one-time start returns to Windows. Manage page in the app. | "Go back" runs `bootc-rebase undo` for a package host and `bootc-rebase rollback` after ostree to composefs. Proven for a package host, engine (run 51010625060) and app (run 51025108156). Unproven from the app after ostree to composefs. | Absent. |
| Account | A new account, with name and full name from Windows | The existing accounts carry over | A new account |
| Files | Folders, browsers, Wi-Fi, Office, Steam and WSL | `/home` and `/var` stay in place | Absent |
| Secure Boot | Shim check; MOK request from Windows (run 46959737137) | Shim check; MOK absent | Apple boot policy, set by the person in recoveryOS |
| Admin rights | UAC for each change | `pkexec` | Absent in install mode; Asahi needs root |
| Progress | JSON-RPC events with percent | Text and `[scan] N%` lines, read with patterns | JSON lines |

## From older Universal Blue Bluefin systems

You can migrate from an older Universal Blue Bluefin system. These are the
systems that run a `ghcr.io/ublue-os/bluefin*` image. The engine in
`bootc-migrate/` does the work.

| Source image | Status |
|---|---|
| `bluefin:stable` (btrfs) and `bluefin:lts` (ext4, or XFS on LUKS), to today's Bluefin (`dakota:stable`) | Proven for the engine: run 33891928677 in tuna-os/bootc-migrate. |
| `bluefin:lts` with LVM on LUKS and a separate `/var` | Unproven: the cell failed in that run. |
| `bluefin:gts`, `bluefin:latest`, `bluefin-dx`, `bluefin-nvidia-open` and `bluefin-dx-nvidia-open` | Unproven: CI has cells for them, and this page has no passed run to name. |
| Any of these images, moved with the Linux app | Unproven: the CI cells run the engine, not the app. |

[`bootc-migrate/docs/support-matrix.md`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/docs/support-matrix.md)
has the proof for each route.

## Work to align the apps

The list follows the order of the work. Each item is one PR.

1. Linux: prove the app's own steps, "Go back" and "Remove", in a VM (the
   `app_flatpak_run` input of `bootc-migrate-e2e-single.yml`), and the move
   itself from a bootables.org link (the same input with the
   `E2E_APP_MOVE=1` knob).
2. Linux: offer "Switch now, replace" as a choice before the move.
3. Linux: prove GNOME to KDE and composefs to composefs in the nightly run.
4. All: one format for progress events. The Linux engine gets JSON line events with
   `step`, `percent` and `message`, as the macOS backend already has.
5. All: the three mode names and their help text come from one shared file, so
   the words match.
6. Windows: offer "Switch now, keep" next to "Try first" in the WinUI app. The
   deployer path already does the switch.
7. Windows: the finish step on the same disk. The engine plans it today, but
   does not run it.
8. macOS: ask for admin rights before the Asahi backend starts. Add undo: the
   removal of the Linux partitions from macOS.
9. macOS: suggest the account name from the macOS user, as Windows does.

macOS keeps one step that no app can remove. Apple Silicon needs a person in
recoveryOS to allow a second system. The app shows each step and a QR code.
