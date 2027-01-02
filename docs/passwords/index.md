---
sidebar_position: 1
sidebar_label: "passwords"
title: "passwords"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/passwords
---

Opens, edits and makes the password databases of [KeePassXC](https://keepassxc.org) and other
KeePass apps. It isn't made by the KeePassXC team.

![An entry with its one-time code](https://raw.githubusercontent.com/tuna-os/passwords/main/data/screenshots/entry.png)

`cargo run -p tuna-passwords -- [FILE]`, or `--snap out.png --scene entry --settle` for a picture with
a made-up database.

## What it does with a file

- It opens KDBX 3.1 and 4, with a password, a key file or both. Saving writes KDBX 4; it asks before
  it turns a 3.1 file into one.
- What it doesn't know stays as it was: passkeys, the settings of KeePassXC's browser add-on, icons,
  auto-type and custom data. `crates/vault/tests/keepassxc.rs` has KeePassXC's own `keepassxc-cli` check that.
- A save is read back before it replaces the file, and then replaces it in one step.
- If another program changed the file in the meantime, it asks: keep that, replace it, or save a copy.
  It can't merge two databases; KeePassXC can.
- New databases use Argon2d with 64 MiB and 10 passes.

It locks after 10 minutes without use and with the screen, unless an edit isn't saved. What it copies
is cleared after 30 seconds and marked as a secret for clipboard managers.

On GNOME and Tuna Desktop, the overview finds the logins of the open database by title, user name or
website, and opens the one you choose. It is off until you turn it on in Settings, Search. A locked
database gives nothing, and no secret is ever in a result.

## What it doesn't do

Filling in passwords in a browser, hardware keys (YubiKey), auto-type, an SSH agent, the Secret
Service, Steam's codes, and merging. Passkeys are shown, not used.

## Working on it

| | |
|---|---|
| `app` | The window, on [rune-adwaita](https://github.com/hanthor/rune-adwaita) |
| `crates/accounts` | What an account of a password service has to do, and where its session is kept. No service is in it yet |
| `crates/vault` | Databases, one-time codes and the password generator, with no interface |
| `data`, `flatpak` | The desktop files, and the package for FlatPark |

`cargo test --workspace` runs all tests. Those that ask KeePassXC itself are passed over when
`keepassxc-cli` isn't installed, unless `NEED_KEEPASSXC` is set. `scripts/package.sh dist` and
`scripts/test-flatpak.sh dist out` build the Flatpak and use it in its sandbox on a display of its own.

## Releasing

1. Set the version in `Cargo.toml`, and describe it in `RELEASE.md` and the metainfo.
2. Run the CI workflow on `main` with "Publish" on. It builds for x86_64 and aarch64, uses the
   Flatpak in its sandbox, makes the `vX.Y.Z` tag, and publishes the archives.
3. [FlatPark](https://flatpark.org) finds the new version by itself. For the first one, and when
   `flatpak/` or `data/` changed, `flatpark-package.tar.gz` of the release has what belongs in its
   `registry/org.tunaos.Passwords`.
