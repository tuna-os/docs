---
sidebar_position: 2
title: "What is carried across"
---


# What is carried across

This page is the contract for what a move keeps. Other pages and apps must not claim more than it does.

- **Carried**: a recorded fixture run checked it. The run proves only the cell that the note describes.
- **Not carried**: the move does not bring it. Keep your own copy.
- **Unproven**: no recorded run proves it. The note says what a run did check, when one did. Do not count on it.

If a fixture fails, change its cell to unproven until it passes again. All runs are in VMs. No cell is proven on real hardware.

To change a cell, edit [`data-contract.json`](https://github.com/tuna-os/escape-hatch/blob/main/docs/data-contract.json) and run `node scripts/data-contract.mjs`. That file also lists the fixture lines behind each run.

| Data | Windows, keep | Windows, replace | Linux, keep | Linux, replace | macOS, USB stick | macOS, beside |
| --- | --- | --- | --- | --- | --- | --- |
| Files | Carried | Carried | Carried | Carried | Unproven | Unproven |
| User account | Carried | Unproven | Carried | Unproven | Unproven | Unproven |
| Your old password | Not carried | Not carried | Carried | Unproven | Not carried | Not carried |
| Wi-Fi networks | Carried | Unproven | Carried | Unproven | Unproven | Unproven |
| Wallpaper | Unproven | Unproven | Unproven | Unproven | Unproven | Unproven |
| Browser data | Unproven | Unproven | Unproven | Unproven | Unproven | Unproven |
| Apps | Carried | Not carried | Unproven | Unproven | Unproven | Unproven |
| Dotfiles | Carried | Unproven | Carried | Unproven | Unproven | Unproven |
| SSH keys | Carried | Unproven | Unproven | Unproven | Unproven | Unproven |

## Login after the first boot

| Path | Outcome | Password | Evidence |
| --- | --- | --- | --- |
| Windows, keep | Proven | The password that you set in the app. A wrong one is refused. Checked with `su`, not at the login screen. | [44911373316](https://github.com/tuna-os/wootc/actions/runs/44911373316) (2026-11-21), [`migration-check.py`](https://github.com/tuna-os/escape-hatch/blob/main/windows/tests/e2e/migration-check.py) |
| Windows, replace | Unproven | The password that you set in the app. No login was checked after the removal. |  |
| Linux, keep | Proven | Your old password. A wrong one is refused. Checked with `su`, not at the login screen. Bluefin to Dakota only. | [53095504038](https://github.com/tuna-os/escape-hatch/actions/runs/53095504038) (2027-01-01), [`lived-in.sh`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/tests/lived-in.sh), [`run-e2e.sh`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/tests/run-e2e.sh) |
| Linux, replace | Unproven | Your old password. |  |
| macOS, USB stick | Unproven | The password that you set during the installation from the stick. |  |
| macOS, beside | Unproven | The password that you set in the app. |  |

## Windows, keep

Evidence is for bluefin:stable with Windows still installed. Other images are unproven.

| Data | Status | Note | Evidence |
| --- | --- | --- | --- |
| Files | Carried | Documents, Desktop, Pictures, Downloads, Music and Videos. They are shared with Windows, not copied. With BitLocker, only a copy of Documents, and this run did not check it. | [44911373316](https://github.com/tuna-os/wootc/actions/runs/44911373316) (2026-11-21), [`migration-check.py`](https://github.com/tuna-os/escape-hatch/blob/main/windows/tests/e2e/migration-check.py) |
| User account | Carried | A new administrator account with your Windows full name. | [44911373316](https://github.com/tuna-os/wootc/actions/runs/44911373316) (2026-11-21), [`migration-check.py`](https://github.com/tuna-os/escape-hatch/blob/main/windows/tests/e2e/migration-check.py) |
| Your old password | Not carried | You set a new password in the app. |  |
| Wi-Fi networks | Carried | Personal networks. Enterprise networks are not carried. The VM has no radio: the fixture planted the Windows exports, and no connection was tried. | [44911373316](https://github.com/tuna-os/wootc/actions/runs/44911373316) (2026-11-21), [`migration-check.py`](https://github.com/tuna-os/escape-hatch/blob/main/windows/tests/e2e/migration-check.py) |
| Wallpaper | Unproven | With Windows-Style Mode on, the fixture started the first-login step itself and read the setting back. No real first login was checked. |  |
| Browser data | Unproven | The fixture checks bookmarks and history. The coverage table says that it ran the importer by hand first, and the fixture says that the first boot ran it. Unproven until a run log settles this. |  |
| Apps | Carried | Linux apps that you confirm, from Flathub. Windows programs and most of their settings are not carried. | [44911373316](https://github.com/tuna-os/wootc/actions/runs/44911373316) (2026-11-21), [`migration-check.py`](https://github.com/tuna-os/escape-hatch/blob/main/windows/tests/e2e/migration-check.py) |
| Dotfiles | Carried | Only your Git name and email from .gitconfig. The signature key, default branch and other dotfiles are unproven. | [44911373316](https://github.com/tuna-os/wootc/actions/runs/44911373316) (2026-11-21), [`migration-check.py`](https://github.com/tuna-os/escape-hatch/blob/main/windows/tests/e2e/migration-check.py) |
| SSH keys | Carried | Public keys, config and known hosts. Private keys are not carried: they stay on Windows. | [44911373316](https://github.com/tuna-os/wootc/actions/runs/44911373316) (2026-11-21), [`migration-check.py`](https://github.com/tuna-os/escape-hatch/blob/main/windows/tests/e2e/migration-check.py) |

## Windows, replace

Linux moves to its own partitions, and you later remove Windows from Linux.

| Data | Status | Note | Evidence |
| --- | --- | --- | --- |
| Files | Carried | One file in Documents, on yellowfin:gnome with C: not encrypted. Other folders are unproven. | [49196929194](https://github.com/tuna-os/escape-hatch/actions/runs/49196929194) (2026-12-14), [`remove-windows-check.py`](https://github.com/tuna-os/escape-hatch/blob/main/windows/tests/e2e/remove-windows-check.py), [`remove-windows.sh`](https://github.com/tuna-os/escape-hatch/blob/main/windows/tests/e2e/lib/remove-windows.sh) |
| User account | Unproven |  |  |
| Your old password | Not carried | You set a new password in the app. |  |
| Wi-Fi networks | Unproven |  |  |
| Wallpaper | Unproven |  |  |
| Browser data | Unproven |  |  |
| Apps | Not carried | Windows programs are removed with Windows. |  |
| Dotfiles | Unproven |  |  |
| SSH keys | Unproven | Private keys are not copied to Linux. Removing Windows deletes them: copy them first. |  |

## Linux, keep

Evidence in this column is for Bluefin to Dakota (btrfs on LUKS), where the old system stays for rollback. Other routes have separate evidence in the [support matrix](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/docs/support-matrix.md), which this table does not show.

| Data | Status | Note | Evidence |
| --- | --- | --- | --- |
| Files | Carried | Files in /home stay in place. The fixture checked one file. | [51034481926](https://github.com/tuna-os/escape-hatch/actions/runs/51034481926) (2026-12-22), [`run-e2e.sh`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/tests/run-e2e.sh) |
| User account | Carried | A second administrator account keeps its user id, wheel group and sudo. | [51034481926](https://github.com/tuna-os/escape-hatch/actions/runs/51034481926) (2026-12-22), [`lived-in.sh`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/tests/lived-in.sh), [`run-e2e.sh`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/tests/run-e2e.sh) |
| Your old password | Carried | The stored password hash does not change. | [51034481926](https://github.com/tuna-os/escape-hatch/actions/runs/51034481926) (2026-12-22), [`lived-in.sh`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/tests/lived-in.sh), [`run-e2e.sh`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/tests/run-e2e.sh) |
| Wi-Fi networks | Carried | Saved Wi-Fi and VPN profiles stay. No connection was tried. | [51034481926](https://github.com/tuna-os/escape-hatch/actions/runs/51034481926) (2026-12-22), [`lived-in.sh`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/tests/lived-in.sh), [`run-e2e.sh`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/tests/run-e2e.sh) |
| Wallpaper | Unproven | The fixture checked a picture file and a stand-in settings file, not the wallpaper on the screen. |  |
| Browser data | Unproven |  |  |
| Apps | Unproven | A run kept Homebrew and podman containers. Layered rpm-ostree packages are not carried. Stand-in Flatpak files stayed, and no real Flatpak app was started. |  |
| Dotfiles | Carried | Files under .config and .local in your home stay. The fixture checked a link and a script there. | [51034481926](https://github.com/tuna-os/escape-hatch/actions/runs/51034481926) (2026-12-22), [`run-e2e.sh`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/tests/run-e2e.sh) |
| SSH keys | Unproven | The run checked the SSH host keys of the computer, not the keys in your home. A package-host run, which this column does not cover, checked authorized_keys. |  |

## Linux, replace

You remove the old system after the move (`bootc-rebase commit`). The carried cell is for Fedora Cloud to Bonito, moved from the Linux app. Other routes are unproven.

| Data | Status | Note | Evidence |
| --- | --- | --- | --- |
| Files | Carried | One file in /home, after the removal and after the next restart. Removing the old system can delete data outside /home, such as /srv. Back it up first. | [52837909269](https://github.com/tuna-os/escape-hatch/actions/runs/52837909269) (2026-12-30), [`run-e2e.sh`](https://github.com/tuna-os/escape-hatch/blob/main/bootc-migrate/tests/run-e2e.sh) |
| User account | Unproven | The same run checked this before the removal only. |  |
| Your old password | Unproven | The same run checked this before the removal only. It checked that the password is usable, not that it logs in. |  |
| Wi-Fi networks | Unproven | The same run checked a wired network profile, before the removal only. No Wi-Fi profile was checked. |  |
| Wallpaper | Unproven |  |  |
| Browser data | Unproven |  |  |
| Apps | Unproven | The same run checked stand-in Flatpak files and a podman image, before the removal only. |  |
| Dotfiles | Unproven |  |  |
| SSH keys | Unproven | The same run checked this before the removal only. It checked authorized_keys. |  |

## macOS, USB stick

You write a USB stick and install from it. No run on a Mac yet.

| Data | Status | Note | Evidence |
| --- | --- | --- | --- |
| Files | Unproven |  |  |
| User account | Unproven |  |  |
| Your old password | Not carried | You set a new password during the installation from the stick. The design never reads the macOS password. |  |
| Wi-Fi networks | Unproven |  |  |
| Wallpaper | Unproven |  |  |
| Browser data | Unproven |  |  |
| Apps | Unproven |  |  |
| Dotfiles | Unproven |  |  |
| SSH keys | Unproven |  |  |

## macOS, beside

Linux is installed beside macOS. No run on a Mac yet.

| Data | Status | Note | Evidence |
| --- | --- | --- | --- |
| Files | Unproven |  |  |
| User account | Unproven |  |  |
| Your old password | Not carried | You set a new password. The design never reads the macOS password. |  |
| Wi-Fi networks | Unproven |  |  |
| Wallpaper | Unproven |  |  |
| Browser data | Unproven |  |  |
| Apps | Unproven |  |  |
| Dotfiles | Unproven |  |  |
| SSH keys | Unproven |  |  |
