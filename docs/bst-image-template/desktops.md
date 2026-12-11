---
sidebar_position: 2
title: "desktops"
---

The template builds Bluefin, which uses GNOME. There are two ways to change
that:

1. **[Add a session next to GNOME](#add-a-session-next-to-gnome).** GNOME
   stays, and your desktop appears in the login screen's session menu. You
   only build the new desktop.
2. **[Replace GNOME](#replace-gnome).** Keep Bluefin's base (kernel, boot,
   system services, GTK and friends, Bluefin's tools) but swap GNOME Shell
   for another desktop. The base still comes from the cache.

You can do one or both. Ready-to-copy files for each example live in
[`examples/desktops/`](https://github.com/tuna-os/bst-image-template/blob/main/examples/desktops), laid out like the repository,
so this puts an example's files in place:

```sh
cp -r examples/desktops/<name>/. .
```

| Example | Pattern | Status |
| --- | --- | --- |
| `niri` | session next to GNOME | built |
| `tuna-desktop` | Tuna Desktop's shell in place of GNOME Shell | loads (`bst show`) |
| `xfce` | replace GNOME | built |
| `explicit-base` | replace GNOME without overrides | built (with `xfce`) |
| `kde` | replace GNOME | loads (`bst show`) |
| `cosmic` | replace GNOME | loads (`bst show`) |
| `pantheon` | replace GNOME | loads (`bst show`) |

Every pull request runs `scripts/check-examples.sh`, which copies each
example into a clean copy of the repository and runs `bst show` on it. So
"loads" means the elements still resolve against the Dakota commit in
`elements/dakota.bst`; it does not mean the desktop has been built or
booted.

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
booted yet. The Pantheon example includes its own copies of
`custom/no-gnome-shell.bst` and `custom/nothing.bst`; KDE and COSMIC need
the ones from `examples/desktops/xfce/` and the same four overrides.

| Desktop | Example | Junction | Builds |
| --- | --- | --- | --- |
| KDE Plasma | `examples/desktops/kde/` | [tuna-os's KDE image](https://github.com/tuna-os/tromso) | ~183 elements (Qt 6, Frameworks, Plasma) |
| COSMIC | `examples/desktops/cosmic/` | [cosmic-build-meta](https://github.com/RazorfinOS-org/cosmic-build-meta) | ~63 elements (mostly Rust) |
| Pantheon | `examples/desktops/pantheon/` | [tuna-os's Pantheon image](https://github.com/tuna-os/athens) | Mutter and most of Pantheon |

Before KDE boots, you still need to:

- enable `sddm.service` (the KDE image does it in `tromso/system-config.bst`), and
- check for files that both the KDE elements and Bluefin install.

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
