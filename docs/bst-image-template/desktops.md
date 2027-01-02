---
sidebar_position: 3
title: "Other desktops"
---

Bluefin uses GNOME. You can **add** another desktop as a session next to
GNOME, or **replace** GNOME Shell and keep the rest of Bluefin. Either way,
only the new desktop builds; Bluefin's base still comes from the cache.

Each example in [`examples/desktops/`](https://github.com/tuna-os/bst-image-template/blob/main/examples/desktops) is laid out
like the repository, so one command puts its files in place:

```sh
cp -r examples/desktops/<name>/. .
```

| Example | What it does | Tested |
| --- | --- | --- |
| [`niri`](#add-a-session-next-to-gnome) | adds a niri session | built |
| [`tuna-desktop`](#tuna-desktop) | Tuna Desktop's shell in place of GNOME Shell | loads |
| [`xfce`](#replace-gnome) | XFCE in place of GNOME | built |
| [`explicit-base`](#without-touching-dakotabst) | XFCE without overrides | built |
| [`kde`, `cosmic`, `pantheon`](#kde-plasma-cosmic-and-pantheon) | in place of GNOME | loads |

"Loads" means every pull request checks that its elements still resolve
(`bst show`) against your Dakota commit; it hasn't been built or booted.

## Add a session next to GNOME

The example is [niri](https://github.com/niri-wm/niri), a scrollable tiling
Wayland compositor. The elements are adapted from
[zirconium-hawaii](https://github.com/zirconium-dev/zirconium-hawaii).

1. Copy the files:

   ```sh
   cp -r examples/desktops/niri/. .
   ```

   This adds three elements under `elements/custom/`:

   - `niri.bst`: the compositor. It installs a session file to
     `/usr/share/wayland-sessions/` (which is what makes GDM list it), a
     portal config that uses Bluefin's GNOME and GTK portals, and a default
     `/etc/niri/config.kdl`.
   - `xwayland-satellite.bst`: runs X11 apps. niri starts it automatically.
   - `libdisplay-info-0.3-static.bst`: niri needs libdisplay-info 0.3, but
     Dakota ships 0.4. This builds a static 0.3 that only niri links against;
     it never ends up in the image. Delete it once niri supports 0.4.

   The niri files are long because the `cargo2` source lists every crate
   from `Cargo.lock`. `project.conf` already allows `kind: cargo`.

2. Add them to `elements/custom/deps.bst`:

   ```yaml
   depends:
     - custom/files.bst
     - custom/niri.bst
     - custom/xwayland-satellite.bst
   ```

3. Check and build:

   ```sh
   just check-cache
   just build
   ```

   `check-cache` should show the three niri elements as the only new things
   to build. Everything they need (Rust, LLVM, Mesa, libinput) is cached. On
   a 12-core machine they take about 6 minutes. The niri build needs about
   7 GB free in the BuildStream cache. If it fails with "Insufficient storage
   quota", free up disk space.

4. Log out, pick your user in GDM, click the gear button and choose **Niri**.
   Super+T opens a terminal; Super+Shift+/ lists the shortcuts.

niri is only a compositor. There's no panel, launcher, notifications, lock
screen or polkit agent in that session until you add them. zirconium-hawaii
has elements for several (`desktop/quickshell.bst`, `desktop/foot.bst`,
`desktop/dux-shell.bst`).

Any other compositor works the same way: build it, install its `.desktop`
file to `/usr/share/wayland-sessions/`, and list it in `custom/deps.bst`.

## Replace GNOME

### Where GNOME lives in Bluefin

The GNOME desktop is four elements. Everything else in Bluefin is a base
that any desktop can use.

| Element | Contains |
| --- | --- |
| `gnome-build-meta.bst:core/meta-gnome-core-shell.bst` | GNOME Shell, Mutter, GDM, gnome-session, Settings, Initial Setup, Tour, Orca, GVfs |
| `dakota.bst:core/meta-gnome-core-apps.bst` | Nautilus, Disks |
| `dakota.bst:bluefin/gnome-shell-extensions.bst` | Bluefin's Shell extensions |
| `dakota.bst:bluefin/nautilus-python.bst` | Nautilus Python plugin |

To remove GNOME, you replace each of these with something else using
`overrides:` in `elements/dakota.bst`. Only stacks (and one small element
that installs a file) depend on them, so the override rebuilds nothing that
compiles.

### Steps (XFCE example)

The example is XFCE on Wayland (xfwl4), using the elements from
[tuna-os's XFCE image](https://github.com/tuna-os/brussels).

1. Copy the files:

   ```sh
   cp -r examples/desktops/xfce/. .
   ```

   This adds:

   - `elements/custom/no-gnome-shell.bst`: replaces GNOME's core-shell
     stack. It keeps the parts other desktops use (GVfs, Orca, icons,
     schemas) and adds back things Bluefin only got through GNOME
     (printing, power profiles, Xwayland).
   - `elements/custom/nothing.bst`: an empty stack, used to replace the
     other three.
   - `elements/xfce.bst`: a junction to tuna-os's XFCE image. It points
     that project's freedesktop-sdk and gnome-build-meta junctions at this project's, so
     XFCE builds against Dakota's libraries and the image has one copy of
     each.
   - `elements/custom/desktop.bst`: XFCE plus GDM as the login screen. It
     removes the GNOME session from GDM's menu and makes XFCE the default.
   - `files/custom/usr/share/xdg-desktop-portal/portals.conf`: XFCE has no
     portal of its own, so this uses the GTK portal.

2. Add the overrides to `elements/dakota.bst`, next to the existing
   os-release one:

   ```yaml
   config:
     options:
       arch: '%{arch}'
     overrides:
       oci/os-release.bst: custom/os-release.bst

       gnome-build-meta.bst:core/meta-gnome-core-shell.bst: custom/no-gnome-shell.bst
       core/meta-gnome-core-apps.bst: custom/nothing.bst
       bluefin/gnome-shell-extensions.bst: custom/nothing.bst
       bluefin/nautilus-python.bst: custom/nothing.bst
   ```

3. Add the desktop to `elements/custom/deps.bst`:

   ```yaml
   depends:
     - custom/files.bst
     - custom/desktop.bst
   ```

4. Check:

   ```sh
   just bst show oci/image.bst
   just check-cache
   ```

   Expect about 56 elements to build: the ~32 XFCE elements
   plus stacks and image assembly, none of which compile anything big.

To confirm GNOME Shell is gone (before adding the desktop in step 3, this
prints nothing):

```sh
just bst show --deps all --format '%{name}' oci/image.bst \
  | grep -E 'core/(gnome-shell|mutter|gdm|gnome-session|gnome-control-center|nautilus)\.bst'
```

### Junction notes

- Junctions need a plain `https://` URL. Source aliases from Dakota don't
  work there (`bst show` fails with "Invalid alias").
- To move a junction to the newest commit of a branch, run:

  ```sh
  scripts/pin-junction.sh elements/xfce.bst          # or: ... elements/xfce.bst <branch>
  ```

  Without a branch it uses the repository's default branch. It rewrites the commit in `url` and the tarball's sha256 in `ref`.

### The login screen

GDM draws its login screen with GNOME Shell, so you have two options:

- **Keep GDM** (what the example does). `custom/desktop.bst` brings back
  GDM, GNOME Shell, gnome-session and the settings daemon, all from the
  cache. They're on disk but only used for the login screen.
- **Use greetd** and drop GNOME Shell entirely. You'll need to build greetd
  and a greeter. [zirconium-hawaii](https://github.com/zirconium-dev/zirconium-hawaii)
  and [cosmic-build-meta](https://github.com/RazorfinOS-org/cosmic-build-meta)
  both have working elements. Enable the service with a preset file such as
  `files/custom/usr/lib/systemd/system-preset/40-greetd.preset`:

  ```
  enable greetd.service
  ```

### The first user

GNOME Initial Setup goes away with GNOME Shell. Machines that `bootc switch`
from Bluefin keep their existing users, but a fresh install needs an
installer that creates one.

### When Dakota updates

The overrides keep working as long as Dakota keeps those element names. If
one is renamed or removed, `bst show` fails and names it. If Dakota adds a
new GNOME-only package, the grep above will show it.

### Without touching dakota.bst

If you'd rather not override anything in `elements/dakota.bst`, use
`examples/desktops/explicit-base/` instead. It replaces
`oci/layers/stack.bst` with one that lists Dakota's base elements one by one
(about 200 lines), minus GNOME, and repeats Dakota's integration commands.
No Dakota cache key changes at all. The catch is that you have to compare
that list against Dakota's at each update.

## Tuna Desktop

Tuna Desktop is tuna-os's own shell on top of GNOME's core. It only replaces
GNOME's shell stack, so GDM, Settings and the rest of Bluefin stay.

1. Copy the files:

   ```sh
   cp -r examples/desktops/tuna-desktop/. .
   ```

   This adds `elements/tuna-desktop.bst` (a junction to
   [tuna-os's GNOME image](https://github.com/tuna-os/ohio), pointed at this
   project's freedesktop-sdk and gnome-build-meta) and
   `elements/custom/tuna-shell.bst`.

2. Add one override to `elements/dakota.bst`, next to the os-release one:

   ```yaml
       gnome-build-meta.bst:core/meta-gnome-core-shell.bst: custom/tuna-shell.bst
   ```

3. Add this to `project.conf`. Tuna Desktop's repository is a fork of
   Dakota and its project is also named `bluefin`, so BuildStream needs to
   be told to keep the two apart:

   ```yaml
   junctions:
     internal:
     - tuna-desktop.bst
   ```

4. Check: `just bst show oci/image.bst` and `just check-cache`.

There is nothing to add to `custom/deps.bst`: the override puts Tuna
Desktop where GNOME Shell was.

## KDE Plasma, COSMIC and Pantheon

These follow the same pattern as XFCE: junction the project, point its
freedesktop-sdk junction at yours, and depend on its desktop in
`custom/desktop.bst`. They load (`bst show`), but haven't been built or
booted yet. Pantheon and KDE include their own copies of
`custom/no-gnome-shell.bst` and `custom/nothing.bst`, while COSMIC uses
the ones from `examples/desktops/xfce/`, and all three use the same four overrides.

| Desktop | Example | Junction | Builds |
| --- | --- | --- | --- |
| KDE Plasma | `examples/desktops/kde/` | [tuna-os's KDE image](https://github.com/tuna-os/tromso) | ~183 elements (Qt 6, Frameworks, Plasma) |
| COSMIC | `examples/desktops/cosmic/` | [cosmic-build-meta](https://github.com/RazorfinOS-org/cosmic-build-meta) | ~63 elements (mostly Rust) |
| Pantheon | `examples/desktops/pantheon/` | [tuna-os's Pantheon image](https://github.com/tuna-os/athens) | Mutter and most of Pantheon |

`examples/desktops/kde/` includes the minimal packages, fonts, and
non-clashing system configuration described in
[KDE Plasma: what a working image needs](#kde-plasma-what-a-working-image-needs),
but it has only been checked with `bst show` and has not yet been built or
booted in QEMU. Check the remaining compose/ISO differences in that section
before shipping a KDE image or installer ISO.

Before COSMIC boots, you still need to:

- enable `greetd.service` and mask `getty@tty1.service`, as
  cosmic-build-meta's own image does;
- check that `cosmic-greeter-config.bst`'s `/etc/pam.d/systemd-user` doesn't
  clash with Bluefin's PAM setup.

COSMIC also pulls in a second NetworkManager (freedesktop-sdk's, next to
gnome-build-meta's). Fixing that means patching cosmic-build-meta.

Before Pantheon boots, you still need to enable LightDM in place of GDM.
Gala, Pantheon's window manager, needs the Pantheon image's own Mutter
build, which is why most of Pantheon builds from source.

## KDE Plasma: what a working image needs

This section follows Tromso's
[KDE desktop guide for templates](https://github.com/tuna-os/tromso/blob/main/docs/kde-desktop-for-templates.md).
Tromso is the reference: use its element paths (below, relative to the Tromso
repository) instead of writing replacements.

The paths are from Tromso `main`, which `examples/desktops/kde/elements/kde.bst`
pins (`b0496043`) with its `freedesktop-sdk.bst`, `gnome-build-meta.bst`, and
plugin junctions overridden to Dakota's.

`examples/desktops/kde/` ships `custom/desktop.bst` (Plasma, SDDM,
`accountsservice`, Noto/DejaVu/Liberation fonts, fontconfig defaults, and
`ldconfig-paths.bst`), `custom/kde-config.bst` (minimal non-clashing greeter,
session, PAM, and capability configuration), `custom/no-gnome-shell.bst`, and
`custom/nothing.bst`. It has only been checked with `bst show`, not built or
booted yet.

### 1. Packages

| Need | Tromso element | In the example |
| --- | --- | --- |
| Plasma, including SDDM | `elements/kde/org.kde.plasma.desktop.bst` | yes (`kde.bst:kde/org.kde.plasma.desktop.bst` and `kde.bst:kde/plasma/sddm.bst`) |
| Platform: systemd, dbus, polkit, mesa, pipewire, wireplumber | `elements/kde/deps.bst` (single packages come from `elements/kde-linux-deps/`) | provided by Bluefin's base (`dakota.bst:oci/layers/bluefin-stack.bst` via `gnomeos-deps/deps.bst` and `dakota.bst:core/mesa-default.bst`) |
| NetworkManager | `elements/kde/plasma/plasma-nm.bst` and `elements/kde/frameworks/networkmanager-qt.bst`, which depend on `gnome-build-meta.bst:core-deps/NetworkManager.bst` | yes, through `plasma-nm`. `kde.bst` overrides `gnome-build-meta.bst` to Dakota's, so there is one copy. Do not add freedesktop-sdk's NetworkManager as well, because the files overlap |
| accountsservice (SDDM needs it to list users) | `gnome-build-meta.bst:freedesktop-sdk-extra.bst:components/accountsservice.bst`, listed in `elements/tromso/deps.bst` | yes (`gnome-build-meta.bst:freedesktop-sdk-extra.bst:components/accountsservice.bst`, shared with Bluefin's base) |
| Fonts (without them the greeter shows empty boxes) | `kde-linux-deps/noto-fonts.bst`, `kde-linux-deps/noto-cjk.bst`, DejaVu, Liberation, Noto Emoji, and `elements/tromso/kde-linux-noto-fontconfig.bst` for the fontconfig default | yes (`kde.bst:kde-linux-deps/noto-fonts.bst`, `kde.bst:tromso/kde-linux-noto-fontconfig.bst`, plus `gnome-build-meta.bst:gnomeos-deps/noto-cjk.bst` and `freedesktop-sdk.bst:components/{dejavu-fonts,liberation-fonts,noto-emoji}.bst` from Bluefin's base to avoid overlapping files) |
| System config (more than the SDDM units, see section 2) | `elements/tromso/system-config.bst`, `elements/tromso/ldconfig-paths.bst` | yes (`custom/kde-config.bst` for the minimal non-clashing pieces of section 2, plus `kde.bst:tromso/ldconfig-paths.bst`) |
| `qt6-qtspeech` | `elements/kde/qt6/qt6-qtspeech.bst` | needed only if you copy the Plasma stack instead of junctioning Tromso |
| Boot: initramfs, kernel modules, systemd-boot, bootc | `elements/oci/initramfs.bst`, `elements/kde-linux-system/` (`generate-initramfs.bst`, `initramfs/signed-modules.bst`, `replace-signed-systemd-boot.bst`, `reload-sysext.bst`, `systemd-pcrlock-workaround.bst`) and `elements/oci/integration/bootc-config.bst`, all pulled in by `elements/oci/kde-linux/stack.bst` | not in the example, which boots from Bluefin's own kernel and boot layer (`elements/oci/image.bst`). Keep them only if you compose the image from the Tromso stack (see section 4) |

The Apps stack (`elements/kde/org.kde.apps.bst`) is optional for a minimal
desktop.

### 2. A working greeter and session

Installing the packages is not enough. SDDM only starts when this
configuration exists. In Tromso, `elements/tromso/system-config.bst` writes
items 1 to 5 and 7 to 10 and part of item 6, `elements/tromso/ldconfig-paths.bst`
and `elements/oci/tromso.bst` do the rest of item 6, and `elements/oci/tromso.bst`
alone does item 11. In this template, Bluefin's base and
`elements/oci/image-base.bst` already supply several of those pieces, so
`examples/desktops/kde/` adds only the non-clashing KDE pieces (`custom/kde-config.bst`
and `kde.bst:tromso/ldconfig-paths.bst`):

1. **Enable SDDM.** Link `display-manager.service` to `sddm.service` and add
   `sddm.service` to `graphical.target.wants`. Tromso's
   `elements/kde/config/50-plasma.preset` also has `enable sddm.service`.
   `custom/kde-config.bst` ships these links and `50-plasma.preset`.
2. **Boot to the graphical target.** Link `default.target` to
   `graphical.target`. Bluefin's `gnome-build-meta.bst:core-deps/systemd.bst`
   already ships `default.target -> graphical.target`, and `50-plasma.preset`
   enables `graphical.target`.
3. **Run the greeter on Wayland.** Write `/etc/sddm.conf.d/wayland.conf` with
   `DisplayServer=wayland` and a `CompositorCommand` that starts
   `kwin_wayland`. No Xorg is needed. `custom/kde-config.bst` ships this file.
4. **Software rendering for the greeter.** Tromso forces it on every machine:
   `GreeterEnvironment` in `wayland.conf` and an `sddm.service.d/debug.conf`
   drop-in set `QT_QUICK_BACKEND=software`. That drop-in also turns on debug
   logging (`QT_LOGGING_RULES=*.debug=true`, output to journal and console).
   Do not copy the debug settings (`custom/kde-config.bst` omits both
   `debug.conf` and forced software rendering). If you need software
   rendering, set it only where there is no usable GPU, such as libvirt or
   QEMU guests, where SDDM can fail on virtual GPUs.
5. **Give dbus real units.** Write `dbus.service` and `dbus.socket`. Do not
   add `Before=basic.target`: it causes an ordering cycle, systemd skips dbus,
   and SDDM breaks. Bluefin's `freedesktop-sdk.bst:components/dbus.bst` already
   provides `dbus.service`, `dbus.socket`, and `sockets.target.wants/dbus.socket`
   without `Before=basic.target`.
6. **Refresh the linker cache.** Qt 6 libraries live in `/usr/lib`. ldconfig
   needs an `ld.so.conf.d` drop-in (`kde.bst:tromso/ldconfig-paths.bst`) and
   `/etc/ld.so.conf` containing `include /etc/ld.so.conf.d/*.conf` (already
   shipped by Bluefin's `freedesktop-sdk.bst:integration/ldconfig.bst`). Then
   `elements/oci/image-base.bst` already runs `ldconfig -r /layer -f /layer/etc/ld.so.conf`
   on the composed root.
7. **System accounts.** Tromso's `/usr/lib/sysusers.d/tromso-system.conf`
   creates `messagebus`, `polkitd`, `rtkit` and `sshd`. Bluefin's
   `components/dbus.bst` (`messagebus`), `components/polkit.bst` (`polkitd`),
   `components/rtkit.bst` (`rtkit`, pulled in by PipeWire), and `sddm.bst`
   (`sddm`) already ship their `sysusers.d` files, and
   `elements/oci/image-base.bst` runs `systemd-sysusers --root /layer` (only
   `sshd` is omitted).
8. **Networking.** Enable `NetworkManager.service` with a link in
   `multi-user.target.wants`. Mask `systemd-networkd.service`,
   `systemd-networkd.socket` and `systemd-networkd-wait-online.service` with
   links to `/dev/null` in `/etc/systemd/system`. Bluefin's `80-network.preset`
   already enables `NetworkManager.service` and disables `systemd-networkd*`,
   and `custom/kde-config.bst` adds the explicit unit link and `/dev/null` masks.
9. **PAM.** Without it, login and the screen locker fail:
   - fallbacks `/etc/pam.d/other`, `system-auth` and `login` (already shipped
     by Bluefin's `components/linux-pam.bst`, `components/shadow.bst`, and
     Dakota's `bluefin/fprintd-system-auth.bst` / `password-auth.bst` /
     `fprintd-fingerprint-auth.bst` / `oo7-passwd-pam.bst`);
   - `/etc/pam.d/kde`, `kde-fingerprint` and `kde-smartcard`, used by
     `kscreenlocker_greet` (added by `custom/kde-config.bst`, including
     Bluefin's `system-auth`);
   - a setuid `unix_chkpwd` (mode 4755), which `freedesktop-sdk.bst:components/linux-pam-base.bst`
     already sets via `initial-script` during `prepare-image.sh`;
   - an empty `/usr/share/pam/security/namespace.conf` (added by
     `custom/kde-config.bst`).
10. **KDE defaults and fonts.** `custom/kde-config.bst` writes
   `/etc/xdg/plasma-workspace/env/kde-settings.sh`, which adds the
   `kde-settings` profile to `XDG_CONFIG_DIRS`, and ships that profile's
   `kdeglobals`, which sets Noto Sans for every font role. Without it Plasma
   can pick a font that lacks the panel's symbols and draw empty boxes.
11. **File capabilities.** Compose and export drop them, so after composing
    the final tree, `setcap` is needed on `kwin_wayland`, `newuidmap` and
    `newgidmap`. Bluefin's `components/shadow.bst` sets `newuidmap` and
    `newgidmap` via `initial-script`, and `custom/kde-config.bst` sets
    `cap_sys_nice+ep` on `kwin_wayland` via `initial-script` (run under
    `fakecap` in `elements/oci/image-base.bst`). Confirm during build/export
    that `just export` preserves or restores `security.capability` on
    `kwin_wayland`.

Plasma also needs `/home` to be writable although the root filesystem is
read-only. Bluefin (`dakota.bst:bluefin/bindmounts.bst`) already bind-mounts
`/home` from `/var/home`.

### 3. ISO and installer

These apply when you build an installer ISO from a KDE image.

| Piece | Tromso file | Why |
| --- | --- | --- |
| OCI layer compression | `elements/oci/tromso.bst` (`gzip: gzip`) | Uncompressed layers make the bootc composefs import deadlock |
| Payload embedding | `scripts/embed-oci-payload.sh` | Writes the payload as a gzip OCI layout at `/usr/lib/tunaos/payload`, plus the `media-input.json` receipt |
| Installer recipe | `tromso/src/etc/bootc-installer/recipe.json` | Sets `composeFsBackend: true` |
| Live ISO build | `iso.justfile` (`iso-sd-boot`) | Squashes the payload, embeds it, builds a systemd-boot UEFI ISO |
| Live session setup | `tromso/src/configure-live.sh` | Wires the installer app and prints the ready marker that CI waits for |
| Containerfile | `tromso/Containerfile` | The live installer image, built in stages |

- Keep `composeFsBackend` set to `true`. The installer then exports the image
  to an OCI layout on the target disk and calls bootc with
  `--composefs-backend`. This path does not need bootupd.
- Compress with gzip at both steps: `gzip: gzip` in the compose element, and
  `skopeo copy --dest-compress-format gzip` when
  `embed-oci-payload.sh` recompresses the squashed layer.
- The receipt points at the read-only payload,
  `/run/rootfsbase/usr/lib/tunaos/payload`, the squashfs below the live
  overlay. The installer refuses a layout on a writable filesystem.
- For test disk images, pre-allocate with `fallocate`, not `truncate`, and
  `sync` before detaching loop devices. Sparse files corrupt metadata under
  `bootc install`.

This template builds its own ISO (see [iso.md](https://github.com/tuna-os/bst-image-template/blob/main/docs/iso.md)). Nothing in it has
been compared with the Tromso pieces above, so treat each row as unchecked.

### 4. What a minimal KDE option leaves out

A minimal KDE option does not copy these Tromso extras: the Bluefin and
Aurora layers (`bluefin-common.bst`, `common.bst`, `brew.bst`,
`image-overlay.bst`), Tailscale, `fcitx5-cluster.bst`,
`multimedia-overrides.bst`, developer tooling, and the sshd, dracut and
Flatpak parts of `system-config.bst`.

Keep the boot pieces from the Boot row in section 1, because the image
stack depends on them (`elements/oci/kde-linux/stack.bst` and
`elements/oci/initramfs/deps.bst`):

- the initramfs (`elements/oci/initramfs.bst` with
  `generate-initramfs.bst`), and bootc with
  `elements/oci/integration/bootc-config.bst`, which the installer needs;
- `initramfs/signed-modules.bst`, which provides the kernel modules and
  vmlinuz;
- `replace-signed-systemd-boot.bst`. It does no signing: it installs
  `bootctl` and the systemd-boot files, and the live ISO build copies the
  loader from there.

`reload-sysext.bst` and `systemd-pcrlock-workaround.bst` can go if you have
no sysexts or TPM policy. Drop `reload-sysext.bst` from both
`elements/oci/kde-linux/stack.bst` and `elements/oci/initramfs/deps.bst`.
The empty stubs `import-deployment-pub-key.bst`, `public-keys.bst` and
`fwupd-efi-signed-maybe.bst` also add nothing. Test the boot after removing
any of them.

### 5. Turning KDE on, in order

1. Copy `examples/desktops/kde/.` into your repository, add the four GNOME
   overrides from [the XFCE steps](#steps-xfce-example) under `overrides:` in
   `elements/dakota.bst`:

   ```yaml
   gnome-build-meta.bst:core/meta-gnome-core-shell.bst: custom/no-gnome-shell.bst
   core/meta-gnome-core-apps.bst: custom/nothing.bst
   bluefin/gnome-shell-extensions.bst: custom/nothing.bst
   bluefin/nautilus-python.bst: custom/nothing.bst
   ```

   and add `custom/desktop.bst` to `elements/custom/deps.bst` (also add
   `kde.bst:kde/org.kde.apps.bst` if you want KDE's default applications).
   `custom/desktop.bst` already brings in Plasma, SDDM, `accountsservice`, the
   fonts from section 1, `kde.bst:tromso/ldconfig-paths.bst`, and
   `custom/kde-config.bst`.
2. Check with `just bst show oci/image.bst` and `just check-cache`.
3. Build and export the image (`just build`), and confirm `kwin_wayland` keeps
   its `cap_sys_nice+ep` capability after export. For an ISO with Tromso's
   installer flow, check `gzip: gzip`, payload embedding, and the installer
   recipe with `composeFsBackend: true`.
4. Boot the result in QEMU. Check that SDDM shows a greeter and that logging
   in starts a Plasma Wayland session.

### Remaining gaps

`examples/desktops/kde/` now ships the minimal KDE element set, but still to
verify or adapt outside the example:

- building `examples/desktops/kde/` end-to-end and booting it in QEMU (only
  `bst show` has been run so far);
- compose/export differences: `elements/oci/image-base.bst` sets `gzip: disabled`
  rather than `gzip: gzip`, and `just export` (`podman build --squash-all`)
  should be verified to keep `cap_sys_nice+ep` on `kwin_wayland` (otherwise
  apply `setcap` during compose/export);
- the installer pieces in section 3 (payload embedding, installer recipe with
  `composeFsBackend: true`, live session setup, the live installer
  Containerfile and the ISO build), if you ship a KDE ISO.

## Related repositories

These build complete images with other desktops. They don't use Dakota
(they have their own kernel and boot setup), but they're good references for
working element sets.

| Project | Desktop | Login screen | Desktop elements |
| --- | --- | --- | --- |
| [XFCE image](https://github.com/tuna-os/brussels) (tuna-os) | XFCE (xfwl4) | GDM | `elements/xfce-linux/` |
| [KDE image](https://github.com/tuna-os/tromso) (tuna-os) | KDE Plasma 6 | SDDM | `elements/kde/` |
| [Pantheon image](https://github.com/tuna-os/athens) (tuna-os) | Pantheon | LightDM | `elements/desktop/` |
| [RazorfinOS-org/cosmic-build-meta](https://github.com/RazorfinOS-org/cosmic-build-meta) | COSMIC | greetd + cosmic-greeter | `elements/core/` |
| [zirconium-dev/zirconium-hawaii](https://github.com/zirconium-dev/zirconium-hawaii) | niri + Quickshell | greetd + dux-greeter | `elements/desktop/` |
| [GNOME image](https://github.com/tuna-os/ohio) (tuna-os) | GNOME with its own shell | GDM | `elements/tuna/` |
