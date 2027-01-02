---
sidebar_position: 5
title: "One migration process for Windows, Linux and macOS"
mdx:
  format: md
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

[`interruption-matrix.md`](https://github.com/tuna-os/escape-hatch/blob/main/docs/interruption-matrix.md) says what happens when a
step stops part way, and which of those cases are proven.

## The three switch modes

| Mode | After the restart | Old system | Who picks it |
|---|---|---|---|
| Try first | A one-time start of TunaOS. The next restart returns to the old system. | Untouched; default | The default for a first-time user |
| Switch now, keep the old system | TunaOS is the default. | Kept, with a "Previous system" start entry | A person who does not want a trial |
| Switch now, replace the old system | TunaOS is the default. | Removed after the files move over | A person who wants no way back |

"Switch now, replace" is "Switch now, keep" plus step 6 right away. The
engines therefore need two parts: a direct switch, and a finish step.

The names and help texts that the apps use are in
[`brand/strings.json`](https://github.com/tuna-os/escape-hatch/blob/main/brand/strings.json). After a change, run
`python3 brand/gen_strings.py`. The apps show these names on their screens:

- Windows: "Try first" and "Switch now, keep the old system" in the switch
  choice, which only E2E drive mode shows. The replace checkbox keeps its own
  label, "Replace Windows when I am sure", because it only prepares a later
  replacement.
- Linux: "Switch now, keep the old system" on the review page before a move.
- macOS: none of the three.

The Windows app also has an opt-in panel, "Try first", that runs Linux in a
window. On a PC that cannot run it, the panel says why and offers the restart
trial. This is unproven (unit tests only, no Windows run).

## Go back and Remove the old system

Where each control sits today, read from the code:

- Linux: the rows "Go back" and "Remove the old system" carry the shared names
  (`GO_BACK` and `REMOVE_OLD_SYSTEM`, from `brand/strings.json`); the subtitle
  and the confirmation heading name the old system
  (`linux/tunaos_media_writer/strings.py`). The same group sits on the start
  page the app opens to (`MainWindow._build_start()` in
  `linux/tunaos_media_writer/window.py`) and on the migrate choose page
  (`MigrateStep.CHOOSE`). After the policy loads with migration allowed, the
  app reads `bootc-rebase status` without a password
  (`MigrateController.find_way_back()`), so the start page shows the group
  when that status reports a way back. That status does not report the way
  back after ostree to ostree (it needs `bootc status --json`, which the app
  does not run on start), so there the group shows on the choose page only.
  The new names and the start page placement are unproven on a VM: there is
  no run yet. Unit tests cover the flow and the controller, and the UI smoke
  test covers the rows. The group shows only when a way back exists. The
  "Remove the old system" row is hidden after
  ostree to composefs, where `parse_way_back()` sets `removable=False`, and
  after a move from ostree to ostree, where `parse_bootc_way_back()` does. The
  confirmation before "Remove" already lists what is deleted and kept, says
  that a backup is highly recommended but not required, and needs a backup
  choice (`confirm_remove` and `_add_removal_plan`). Run 53195210121 proves the
  Remove dialog with the removal plan from the app for one package-host cell
  (Fedora Cloud to `fedora-bootc:43`, btrfs); run 52837909269 is the earlier
  proof of Remove from the app, before the plan dialog existed. The pictures
  of run 53195210121 do not show the whole dialog: see the "Switch now,
  replace" row below.
- Windows app: `MaintenanceView` in
  `windows/shell/Wootc.Shell.Core/Maintenance.cs`. The Manage page offers
  "Go back" (`SwitchStrings.GoBack`). The Recovery and Interrupted pages offer "Remove
  {name}". Each takes Linux away, so it acts as the way back. The Windows app
  cannot remove Windows while Windows runs.
- Linux after a move from Windows: separate tools in
  `windows/payload/migration/`. `wootc-go-back-windows` is "Go back".
  `wootc-go-native-gui` is "Remove the old system…", opened from
  `wootc-remove-windows-notice`, and `wootc-graduate remove-windows` is the
  command behind it.
- macOS: neither control.

The target, as the maintainer set it on 2026-12-31:

- Each app shows both controls on the one page it opens to after a move, in the
  same order: "Go back" first, then "Remove the old system". For Windows, the
  page after a move is the Linux side, so the target there is the Linux tools
  above. The Windows app can offer only the way back to the old system from its
  own Manage page.
- Each app uses those shared names.
- "Remove the old system" carries the heavier confirmation, which lists what is
  lost. A backup is highly recommended but never required
  ([#1128](https://github.com/tuna-os/escape-hatch/issues/1128)).

The PRs that reach the target, in order:

1. Linux: rename the "Go back" and "Remove" rows to the shared names, and show
   both on the page the app opens to when a way back exists. The code is done
   (see above); it is not run on a VM, and ostree to ostree still shows the
   rows on the choose page only.
2. Windows: give the Linux-side tools after a move the shared names and the
   same order, "Go back" then "Remove the old system", and name the Windows
   app's Manage page controls to match. The code is done (the shared names in
   `windows/payload/migration/` and "Go back" on the Manage page); it is
   unproven: no run has shown the new names. The Windows app still cannot
   offer "Remove the old system". [#1233](https://github.com/tuna-os/escape-hatch/issues/1233)
   is closed.
3. Linux: offer "Remove the old system" after ostree to composefs, where it is
   hidden today. Blocked by
   [#1134](https://github.com/tuna-os/escape-hatch/issues/1134), the
   interruption and rollback proof.
4. Windows: the same heavier confirmation for "Remove the old system", as the
   Linux app already shows for a package host. Blocked by
   [#949](https://github.com/tuna-os/escape-hatch/issues/949), Windows replace.
5. macOS: both controls, after the undo in item 7 below exists.

## Where each app stands

| Part | Windows (`windows/`) | Linux (`linux/`, `bootc-migrate/`) | macOS (`macos/`) |
|---|---|---|---|
| Check | Proven. Refusal codes in `app/headless_managed.go`. | Proven in the app for a computer that passes (run 52837930881); a refusal is unproven in the app. `bootc-rebase scan --json` gives one verdict, the base and desktop changes, and the hardware that stops working. | Partial. Model gate only. FileVault and power checks absent. |
| Try first | Proven: VM, then a one-time native start. Hosted run 46935387773. | Absent in the app. For a link with `switch=try` or `switch=replace`, the app says that it keeps the old system. | Absent. |
| Switch now, keep | Proven: the one-time deployer start. Run 38844455285 in tuna-os/wootc. The Windows default stays. Proven in E2E drive mode (run 53074825523: a QEMU VM, GNOME, GRUB through shim, C: not encrypted): the app sends the choice, the Linux entry is first in BootOrder, Windows Boot Manager stays listed, and a restart starts Linux again. The policy offers the choice only in E2E drive mode, so people do not see it. Not run: the engine option `-switch-keep` from the command line. | Engine proven on `main`: Fedora Cloud and Ubuntu Cloud hosts to `fedora-bootc:43` (run 52616253091) and Debian Cloud to `fedora-bootc:43` (run 53190971696); ostree to composefs, ostree to ostree and niri to COSMIC (run 33891928677 in tuna-os/bootc-migrate); XFCE to GNOME with its system accounts (run 51270795525, #531); GNOME to KDE (Bluefin to Aurora, run 52616253091); Fedora Workstation to Bluefin, with Homebrew's SELinux mislabels allowed (run 52846261707, #972). Fails on `main`: `dakota` to `fedora-bootc` (composefs to ostree) and `dakota` to Utah (composefs to composefs), both in run 33891928677. Unproven, with green branch runs only: `dakota` to Bluefin Classic (composefs to ostree) and `dakota` to Ohio (composefs to composefs). Proven from the app, with a bootables.org link: Fedora Cloud to `bonito:gnome` (runs 52837887212 and 52837909269) and `bluefin:stable` to `dakota:stable` (run 52837930881). | Unproven: Bootsahi installs beside macOS. No run on a Mac yet. |
| Switch now, replace | Proven on one cell: yellowfin:gnome, C: not encrypted (run 49196929194). The app offers "Replace Windows when I am sure"; Windows is removed later, from Linux, after a separate confirmation. A cancelled removal and a power loss are not run. | The "Remove" row after the move runs `bootc-rebase commit`. Proven from the app for a package host (run 52837909269, earlier proof). Run 53195210121 (`bootc-migrate-e2e-single.yml`, 2027-01-01, Fedora Cloud to `fedora-bootc:43`, btrfs, package host, app Flatpak from run 53192176158) is green on `main` and proves Remove from the app with the removal plan dialog, for this one cell only. In its `app-screenshots` artifact, `app-choose.png` shows the Go back and Remove rows, `app-remove-dialog.png` shows the dialog (old system, space to be freed, the start of the deleted list, Cancel and a disabled Remove) and `app-after-remove.png` shows the state after removal ("The previous system is removed."). The pictures do not show the kept paths, the loss acknowledgement or the backup-or-skip choices (they are below the fold), so those are unproven in a picture. Unproven: reclaim of the freed space checked after a reboot, the interruption cells for removal ([interruption matrix](https://github.com/tuna-os/escape-hatch/blob/main/docs/interruption-matrix.md)), the refusal fixtures. The choice before the move is absent. | Absent. |
| Undo before step 6 | Proven: the one-time start returns to Windows. Manage page in the app. | "Go back" runs `bootc-rebase undo` for a package host, `bootc-rebase rollback` after ostree to composefs, and `bootc rollback` and then `systemctl reboot` after ostree to ostree (unit tests only, no VM run yet: [#1192](https://github.com/tuna-os/escape-hatch/issues/1192)). Proven from the app for a package host (run 52837887212) and after ostree to composefs (run 52837930881), also with a separate `/boot` partition (run 52845984059) and on an encrypted disk (run 52845987681). | Absent. |
| Account | A new account, with name and full name from Windows | The existing accounts carry over | A new account |
| Files | Folders, browsers, Wi-Fi, Office, Steam and WSL | `/home` and `/var` stay in place | Absent |
| Secure Boot | Shim check; MOK request from Windows (run 46959737137) | Shim check; MOK absent | Apple boot policy, set by the person in recoveryOS |
| Admin rights | UAC for each change | `pkexec` | Absent in install mode; Asahi needs root. A design needs a decision ([ADR 0002](https://github.com/tuna-os/escape-hatch/blob/main/macos/docs/adr/0002-elevated-install-backend.md)). |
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
| `bluefin:stable`, moved with the Linux app to `dakota:stable`, with "Go back" | Proven: run 52837930881. |
| The other images, moved with the Linux app | Unproven: no run from the app. |

[`bootc-migrate/docs/support-matrix.md`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/docs/support-matrix.md)
has the proof for each route.

## Work to align the apps

The list follows the order of the work. Each item is one PR.

1. Linux: offer "Switch now, replace" as a choice before the move.
2. Linux: prove composefs to composefs in the nightly run.
3. All: one format for progress events. The Linux engine gets JSON line events with
   `step`, `percent` and `message`, as the macOS backend already has.
4. All: show the three mode names and their help text from
   `brand/strings.json`, so the words match. Today Windows shows "Try first"
   and "Switch now, keep the old system" (E2E drive mode only), Linux shows
   "Switch now, keep the old system", and macOS shows none. "Switch now,
   replace the old system" is shown nowhere.
5. Windows: offer "Switch now, keep" next to "Try first" in the WinUI app. The
   app has the choice behind the policy of E2E drive mode. It is proven there
   for the setup of run 53074825523, and still not offered to people. The
   texts that say Windows stays the default must change before a channel
   offers it.
6. Windows: the finish step on the same disk (`wootc-graduate
   remove-windows`) exists. Still to prove: a cancelled removal (the E2E input
   `interrupt_removal=cancel`, not run) and a power loss (the E2E input
   `interrupt_removal=power-loss` exists, not run).
7. macOS: ask for admin rights before the Asahi backend starts. Add undo: the
   removal of the Linux partitions from macOS.
8. macOS: suggest the account name from the macOS user, as Windows does.

macOS keeps one step that no app can remove. Apple Silicon needs a person in
recoveryOS to allow a second system. The app shows each step and a QR code.
