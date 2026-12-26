---
sidebar_position: 10
title: "Crate API stability, wire versioning and MSRV"
---

This page records what the workspace crates promise to code that depends
on them, how the cross-process contracts between Tuna Desktop components
are versioned, which Rust toolchain is supported, and how dependencies are
pinned. Release (package) versioning is a separate policy, described in
[the release guide](https://github.com/tuna-os/tuna-desktop/blob/main/docs/release.md) and
[ADR 0008](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0008-v1-beta-track-and-release-scope.md).

## Summary

- Every workspace crate is an **internal** crate. None is published to
  crates.io, and none makes a SemVer promise to outside users.
- The compositor and shell meet through **cross-process contracts**: the
  shell control protocol, D-Bus interfaces, and shared files. These are
  versioned on their own terms (below). A component built from one commit
  is only guaranteed to work with the other components from that commit.
- **No MSRV is declared.** The supported toolchain is the Rust release
  [`rust-toolchain.toml`](https://github.com/tuna-os/tuna-desktop/blob/main/rust-toolchain.toml) pins.

## Crates and tiers

All crates are `version = "0.1.0"`, edition 2021, and have no `publish`
key in their manifests. A crates.io lookup for each package name returns
404, so none of them is published. Release builds stamp the binaries'
`--version` from the git tag through `TUNA_VERSION`, falling back to
`CARGO_PKG_VERSION` (`scripts/tuna-release:75-80`,
`crates/compositor/src/main.rs:27`). The crate versions are not bumped per
release.

| Crate | Kind | In-repo dependents | Tier |
|---|---|---|---|
| `tuna-shell-control` (`crates/shell-control-schema`) | library | compositor, shell-host, shell-gtk | internal; its wire format is a cross-process contract |
| `tuna-output` (`crates/output`) | library | shell-control, backlight, compositor, shell-host, shell-gtk | internal; its field order is part of the shell-control wire format |
| `tuna-background` (`crates/background`) | library | wallpaper, compositor, shell-gtk | internal; its JSON form is the wallpaper drop's cross-process contract |
| `tuna-wallpaper` | library | compositor | internal |
| `tuna-backlight` | library | shell-gtk | internal |
| `tuna-magnifier` | library | compositor, shell-gtk | internal; its session JSON file is a cross-process contract |
| `tuna-ibus` (`crates/ibus`) | library | shell-host (`tuna-ibus-bridge`), shell-gtk | internal; it reads IBus's wire format, which ibus-daemon defines |
| `tuna-ipp` (`crates/ipp`) | library | shell-gtk | internal |
| `tuna-shell-host` | library + `tuna-ibus-bridge` binary | shell-gtk | internal |
| `tuna-compositor` | library + `tuna-compositor`, `tuna-session` binaries | shell-host (tests only) | internal |
| `tuna-shell-gtk` | binary | none | internal |
| `tuna-wallpaper-svg` | binary | none | internal |
| `tuna-x11-frames` | binary | none | internal; speaks Mutter's X11 frames protocol with the compositor's window manager |

The crates could not be published as they stand. For example,
`tuna-compositor` depends on `tuna-wallpaper` by path with no version
(`crates/compositor/Cargo.toml:50`), which `cargo publish` rejects.

### What "internal" means

- Any public item may change or be removed in any commit, without a
  version bump or deprecation period.
- A change to a crate's public API migrates every in-repository caller in
  the same pull request. Do not leave compatibility shims or deprecated
  aliases behind.
- `pub` exists to cross crate boundaries inside the workspace. It is not an
  external API commitment.
- Each library's crate-level rustdoc states its tier, and each crate
  README links here.

### Tiers available later

- **unstable:** published as `0.x` for a named external consumer.
  Breaking changes bump the minor version (`0.x` → `0.(x+1)`), as Cargo's
  SemVer rules treat 0.x minor releases as breaking.
- **stable:** `1.x` or later, with a reviewed public API. Breaking changes
  require a major version bump.

No crate is in either tier today. Promoting a crate requires all of these
in the same change:

- a named consumer;
- manifest versions on all of its path dependencies;
- a declared `rust-version` (see below);
- a CI check of API compatibility against the last published version;
- an update to this page.

## Cross-process contracts

These are what actually has to stay compatible between running
processes.

### Shell control protocol (`tuna-shell-control`)

The protocol between the compositor and the shell is a `u32`
little-endian length prefix followed by a postcard body
([ADR 0002](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0002-shell-control-ipc-envelope.md)). Its version is
`ProtocolVersion { major, minor }`. `MINORS` in
`crates/shell-control-schema/src/minors.rs` is the single source of truth: it
lists every minor and what it added, and `ProtocolVersion::CURRENT` is derived
from its last entry.

**How peers check versions.**

- The compositor refuses a `Hello` with a different major, sending a typed
  `IncompatibleVersion` error. Otherwise it records the peer's minor
  (`Session::handshake_with` in `crates/compositor/src/control.rs`).
- The shell accepts a compositor whose major matches and whose minor is
  not newer than its own (`ProtocolVersion::is_compatible_with`,
  `crates/shell-control-schema/src/lib.rs`;
  `crates/shell-host/src/control.rs`).
- Decoding rejects a foreign major before any other `Hello` handling
  (`decode_frame` in `lib.rs`).
- Each side then lists the named features it understands in
  `Message::Features`, once per connection, to a peer of minor 107 or later.

**Postcard is positional.** Enum variants are encoded by index and struct
fields in order. Appending a variant or field therefore changes the bytes,
and peers that differ in a struct's fields must ship together. The packages
always ship the compositor and shells from one commit, but after an update in
a running session an old one may meet a new one. The rules for a wire change
are:

1. **Add a named feature.** A new message, command or field is one new file,
   `crates/shell-control-schema/src/features/<name>.rs`. The file name is the
   wire name: lowercase ASCII letters, digits and `_`, after a letter. The file
   has the payload type and its `Feature` impl; the
   [README there](https://github.com/tuna-os/tuna-desktop/blob/main/crates/shell-control-schema/src/features/README.md) has a
   template. The build finds the file: edit no list, no enum, no minor and no
   README. A new field on an existing message is its own feature payload, sent
   beside that message.
2. **Send it only to a peer that lists it.** Each side lists its features once
   per connection. The typed senders check the list and send nothing to a peer
   without the feature:
   - compositor to shell: `ControlHub::set_feature_state` for state, which a
     newcomer also gets once its list arrives, and `ControlHub::send_feature`
     for an event. The shell gets `Handled::Feature`.
   - shell to compositor: `ControlClient::send_feature`. The compositor acts
     on it in the handler given to `ControlHub::on_feature`.

   Decide what happens without the feature, and test it with a peer that does
   not list it.
3. **Never change a shipped payload.** Do not add, remove, reorder or retype
   its fields. A new shape gets a new name. Never reorder, remove or retype
   the existing `Message`, `CommandKind` and `StateOp` variants or their fields
   within a major either; their minor checks stay as they are.
4. Bound every new collection and string: in `Feature::is_valid` for a
   feature, which runs when encoding and when decoding. Frames over
   `MAX_FRAME_BYTES` (1 MiB) are rejected before decoding.
5. Bump `major` only for a deliberate incompatible reset. The current
   major is 0.
6. **A minor is only for changing the envelope itself**: `Hello`, `Features`
   or the variants that carry features. Append the next number to `MINORS`,
   under a comment saying what it adds, and send the change only to peers of
   that minor or later. Do not write the current number anywhere else: a gap or
   a repeated number does not compile, and a test fails if the crate README
   lists minors. A shell refuses a compositor with a newer minor, so a minor
   costs more than a feature.

**Concurrent pull requests.** Two pull requests that each add a feature merge
in either order, with no text conflict and nothing to renumber
(`crates/shell-control-schema/tests/feature_merge_tests.rs`). This covers the
schema crate only. Two pull requests that edit the same lines of a handler in
the compositor or the shell can still conflict.

[ADR 0026](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0026-shell-control-named-features.md) has the reasons and the
result for each mix of old and new peers.

### D-Bus interfaces

- **GNOME interfaces** that Tuna Desktop serves, such as
  `org.gnome.Mutter.*`, `org.gnome.Shell.*` and `org.gnome.SessionManager`,
  follow the upstream GNOME 51 definitions. Their compatibility is
  GNOME's, not ours. Deviations are bugs unless documented
  ([portal and D-Bus integration](https://github.com/tuna-os/tuna-desktop/blob/main/docs/portal-service-integration.md)).
- **Private `org.tuna.*` interfaces**, such as `org.tuna.Screenshot`
  (`crates/compositor/src/screenshot.rs:99`), are internal. Both sides
  ship together and may change in any commit.

### Shared files and names

- **Magnifier settings.** The shell writes a session-scoped JSON file that
  the compositor reads (`crates/magnifier/src/lib.rs:1-12`). It is
  internal, and both sides ship together.
- **Layer-shell namespaces.** The constants in
  `crates/shell-control-schema/src/layer_namespaces.rs` are shared so the
  shell and compositor cannot drift apart.

## Minimum supported Rust version

No crate declares `rust-version`. The supported toolchain is **the release
[`rust-toolchain.toml`](https://github.com/tuna-os/tuna-desktop/blob/main/rust-toolchain.toml) pins**. Every CI job that uses
rustup, the runner image and local rustup builds take it from that file, and
Renovate proposes each new release as a pull request, so its new lints fail
there and not on `main` (#2859). The exceptions are fuzzing, which needs a
dated nightly (`.github/workflows/fuzz.yml`), and the Arch package lanes, which
build with Arch's own Rust as Arch users do.

This is deliberate:

- the workspace ships binaries built in CI and packages, not libraries for
  outside consumers;
- the GTK 4, libadwaita, zbus and Smithay stacks raise their own minimums
  regularly;
- a declared MSRV would need its own CI job to stay true.

As a floor, not a promise: the highest `rust-version` declared by a
locked dependency is 1.92 (the gtk-rs 0.11/0.22 family), so older
compilers cannot build the workspace. List the declared values with:

```sh
cargo metadata --format-version 1 --locked | jq -r '.packages[] | select(.rust_version) | "\(.rust_version) \(.name)"' | sort -V | tail -5
```

Building with any toolchain older than the pinned one is unsupported, even
if it works. A crate promoted to the unstable or stable tier must declare
`rust-version` in its manifest and gain a CI job on that toolchain.

## Dependency pinning

- `Cargo.lock` is committed. Release builds use `--locked`
  (`scripts/tuna-release:81`, `packaging/arch/PKGBUILD:84`).
- `[workspace.dependencies]` in the root `Cargo.toml` pins the
  protocol-critical stack exactly (`=`):
  - `smithay`, `calloop`, `wayland-server`, `wayland-client`,
    `wayland-protocols` and `wayland-protocols-wlr`, per
    [ADR 0001](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0001-nested-backend-smithay-pin.md), for reproducible
    protocol behaviour;
  - `postcard`, because its encoding is the control-protocol wire format;
  - `rustix`, `xkbcommon` and `freedesktop-desktop-entry`.
- Other dependencies use ordinary caret requirements, for example
  `zbus = "6"`, `gtk4 = "0.11"` and `rhai = "1.26"`, and float within
  those ranges through lockfile updates.
- `smithay` and `reis` are patched to reviewed source snapshots in
  `third-party/` (`[patch.crates-io]` in `Cargo.toml`). Renovate is disabled
  for `third-party/**` (`renovate.json`), so those move only through an
  explicit upstream review.
- Renovate (`renovate.json`) opens update PRs, including Cargo updates. Each must pass the same CI gates
  as any other change.
