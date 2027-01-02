---
sidebar_position: 10
title: "Factory status — built vs needed, per target"
mdx:
  format: md
---



Measured 2026-12-19T12:05:40+00:00 from the live published indexes;
provenance (repomd revision, primary.xml sha256) is in
`docs/factory-status.json`, which also carries the full built and
needed lists this page truncates.

A catalog entry is **built** when the target's published index
carries a binary or source package of that name, **needed** when it
does not. This is presence, not freshness — version-level staleness
needs catalog version pins, which most entries do not carry yet.

## Progress since the last measurement

Compared against 2026-12-03T05:51:32+00:00, the last measurement
that actually MERGED — so a large gap here means the daily
refresh is not landing, which is its own defect:

> **⚠ the previous measurement is 16 days old.** The refresh PR is not merging; every delta
> below spans that whole window, and nothing in between
> was recorded.

| target/arch | built Δ | needed Δ | no movement for | newly built |
|---|---|---|---|---|
| debian/amd64 | +0 | +0 | 64 days | — |
| debian/arm64 | +0 | +0 | 64 days | — |
| el10/aarch64 | +0 | +1 | 64 days | — |
| el10/x86_64 | +0 | +1 | 30 days | — |
| eln/aarch64 | +0 | +0 | 30 days | — |
| eln/x86_64 | +0 | +0 | 30 days | — |
| fedora/x86_64 | +0 | +0 | 64 days | — |
| gentoo/amd64 | +0 | +15 | 30 days | — |
| hummingbird/aarch64 | +33 | +45 | — | accountsservice, adw-gtk3-theme, adwaita-fonts, alsa-firmware, alsa-tools, augeas, … (76 total) |
| hummingbird/x86_64 | +55 | +23 | — | accountsservice, adw-gtk3-theme, adwaita-fonts, alsa-firmware, alsa-tools, augeas, … (99 total) |
| noble/amd64 | +0 | +0 | 30 days | — |
| noble/arm64 | +0 | +0 | 30 days | — |
| opensuse-tumbleweed/aarch64 | +0 | +0 | 64 days | — |
| opensuse-tumbleweed/x86_64 | +0 | +0 | 64 days | — |
| rawhide/aarch64 | +0 | +0 | 30 days | — |
| rawhide/x86_64 | +0 | +0 | 30 days | — |
| trixie/amd64 | +0 | +0 | 30 days | — |
| trixie/arm64 | +0 | +0 | 30 days | — |
| ubuntu/amd64 | +30 | +0 | — | elementary-default-settings, gala, io.elementary.applications-menu, io.elementary.bluetooth-daemon, io.elementary.dock, io.elementary.greeter, … (30 total) |
| ubuntu/arm64 | +30 | +0 | — | elementary-default-settings, gala, io.elementary.applications-menu, io.elementary.bluetooth-daemon, io.elementary.dock, io.elementary.greeter, … (30 total) |

**Retired — built by the previous measurement, no longer in the catalog.** The target adopted them, so the factory stopped owing them; this is work REMOVED (RFC 011 criterion 2), and it is why `built` can fall without anything being lost:

- hummingbird/aarch64: NetworkManager-openconnect, NetworkManager-openvpn, NetworkManager-ssh, abseil-cpp, freerdp, gnome-backgrounds, gnome-browser-connector, gnome-color-manager, gnome-disk-utility, gnome-menus, gnome-remote-desktop, gnome-system-monitor, … (43 total)
- hummingbird/x86_64: NetworkManager-openconnect, NetworkManager-openvpn, NetworkManager-ssh, abseil-cpp, freerdp, gnome-backgrounds, gnome-browser-connector, gnome-color-manager, gnome-disk-utility, gnome-initial-setup, gnome-menus, gnome-remote-desktop, … (44 total)

## Reproducibility verification

Sampled rebuilds against recorded ActionResults to monitor determinism
and cache-reuse guarantees (#486):

Overall: **100.0%** reproducible (1/1 sampled rebuilds verified; 1 quarantined).

| Engine | Format | Sampled | Reproducible | Divergent | Rate |
|---|---|---|---|---|---|
| tideforge (x86_64) | pkg.tar.zst | 1 | 1 | 0 | 100.0% |

**Quarantined recipes (divergent artifact digests detected upon rebuild):**

- `tuna-desktop` (gentoo/amd64) — Artifact digest divergence between independent builds: [{'actual_digest': 'sha256:7317c8c391b866d3c1011de223c0e9b8d6a2ae256fcb84e01255179dc20838a4', 'actual_size': 19548160, 'expected_digest': 'sha256:f828551416b3ca0c7a7a03e8c9514c4f227c5c983540f5a16214d603227b9603', 'expected_size': 19548160, 'name': 'tuna-desktop-1.0.0_beta3-1.gpkg.tar'}]

## debian

| arch | catalog entries | built | needed | index packages |
|---|---|---|---|---|
| amd64 | 57 | 6 | 51 | 30 |
| arm64 | 57 | 6 | 51 | 30 |

Needed on amd64 (51; first 40, full list in the JSON):

```
bazaar
cli11-devel
cosmic-app-library
cosmic-applets
cosmic-bg
cosmic-comp
cosmic-files
cosmic-greeter
cosmic-idle
cosmic-initial-setup
cosmic-launcher
cosmic-notifications
cosmic-osd
cosmic-osk
cosmic-screenshot
cosmic-session
cosmic-settings
cosmic-settings-daemon
cosmic-term
cosmic-wallpapers
cosmic-workspaces
danksearch
dgop
dms
dms-cli
dms-greeter
gdm
glib2
gnome-session
gnome-shell
gobject-introspection
greetd
gtk4
iio-niri
kairpods
krunner-bazaar
libadwaita
libseat
libunwind-devel
libxfce4ui
```

Needed on arm64 (51; first 40, full list in the JSON):

```
bazaar
cli11-devel
cosmic-app-library
cosmic-applets
cosmic-bg
cosmic-comp
cosmic-files
cosmic-greeter
cosmic-idle
cosmic-initial-setup
cosmic-launcher
cosmic-notifications
cosmic-osd
cosmic-osk
cosmic-screenshot
cosmic-session
cosmic-settings
cosmic-settings-daemon
cosmic-term
cosmic-wallpapers
cosmic-workspaces
danksearch
dgop
dms
dms-cli
dms-greeter
gdm
glib2
gnome-session
gnome-shell
gobject-introspection
greetd
gtk4
iio-niri
kairpods
krunner-bazaar
libadwaita
libseat
libunwind-devel
libxfce4ui
```

## el10

| arch | catalog entries | built | needed | index packages |
|---|---|---|---|---|
| aarch64 | 145 | 44 | 101 | 64 |
| x86_64 | 145 | 117 | 28 | 439 |

Needed on aarch64 (101; first 40, full list in the JSON):

```
autoconf
avahi
cairo
cli11-devel
colord-gtk
dms
dms-cli
dms-greeter
exo
fontconfig
fprintd
garcon
gdk-pixbuf2
gdm
gi-docgen
gjs
glib2
glycin
gnome-control-center
gnome-desktop3
gnome-initial-setup
gnome-session
gnome-settings-daemon
gnome-shell
gnome50-el10-compat
gobject-introspection
gsettings-desktop-schemas
gsound
gtk4
gtkgreet
harfbuzz
iio-niri
input-remapper
krunner-bazaar
labwc
libadwaita
libei
libfprint
libgda
libgexiv2
```

Needed on x86_64 (28):

```
cli11-devel
dms
dms-cli
dms-greeter
fprintd
gdk-pixbuf2
gnome-desktop3
gnome-initial-setup
harfbuzz
iio-niri
input-remapper
krunner-bazaar
labwc
libfprint
libgda
libglib-testing
libsoup
libzip
malcontent
ptyxis
quickshell
simdutf
sqlcipher
update-m1n1-hook
vte291
xdg-desktop-portal
xdg-desktop-portal-gnome
yq
```

## eln

| arch | catalog entries | built | needed | index packages |
|---|---|---|---|---|
| aarch64 | 38 | 2 | 36 | 4 |
| x86_64 | 38 | 2 | 36 | 4 |

Needed on aarch64 (36):

```
exo
garcon
gtk-layer-shell
libxfce4ui
libxfce4util
libxfce4windowing
mousepad
ristretto
thunar
tumbler
uupd
wayland-protocols
wlr-protocols
xfce4-appfinder
xfce4-clipman-plugin
xfce4-cpugraph-plugin
xfce4-datetime-plugin
xfce4-dev-tools
xfce4-genmon-plugin
xfce4-netload-plugin
xfce4-notifyd
xfce4-panel
xfce4-power-manager
xfce4-pulseaudio-plugin
xfce4-screenshooter
xfce4-sensors-plugin
xfce4-session
xfce4-settings
xfce4-taskmanager
xfce4-terminal
xfce4-wayland
xfce4-weather-plugin
xfce4-whiskermenu-plugin
xfconf
xfdesktop
xfwl4
```

Needed on x86_64 (36):

```
exo
garcon
gtk-layer-shell
libxfce4ui
libxfce4util
libxfce4windowing
mousepad
ristretto
thunar
tumbler
uupd
wayland-protocols
wlr-protocols
xfce4-appfinder
xfce4-clipman-plugin
xfce4-cpugraph-plugin
xfce4-datetime-plugin
xfce4-dev-tools
xfce4-genmon-plugin
xfce4-netload-plugin
xfce4-notifyd
xfce4-panel
xfce4-power-manager
xfce4-pulseaudio-plugin
xfce4-screenshooter
xfce4-sensors-plugin
xfce4-session
xfce4-settings
xfce4-taskmanager
xfce4-terminal
xfce4-wayland
xfce4-weather-plugin
xfce4-whiskermenu-plugin
xfconf
xfdesktop
xfwl4
```

## fedora

| arch | catalog entries | built | needed | index packages |
|---|---|---|---|---|
| x86_64 | 4 | 4 | 0 | 11 |

## gentoo

| arch | catalog entries | built | needed | index packages |
|---|---|---|---|---|
| amd64 | 16 | 1 | 15 | 1 |

Needed on amd64 (15):

```
cosmic-app-library
cosmic-bg
cosmic-icon-theme
cosmic-idle
cosmic-launcher
cosmic-notifications
cosmic-osd
cosmic-osk
cosmic-panel
cosmic-randr
cosmic-screenshot
cosmic-term
cosmic-wallpapers
pop-icon-theme
pop-launcher
```

## hummingbird

| arch | catalog entries | built | needed | index packages |
|---|---|---|---|---|
| aarch64 | 759 | 650 | 109 | 3916 |
| x86_64 | 759 | 694 | 65 | 8791 |

Needed on aarch64 (109; first 40, full list in the JSON):

```
alsa-sof-firmware
anaconda
brltty
cockpit
cosmic-osk
cxx-rust-cssparser
dms-greeter
dotconf
double-conversion
espeak-ng
evolution-data-server
evolution-ews
firefox
fprintd
fwupd
gdm
ghc-pandoc
glibc
glycin
gnome-control-center
gnome-desktop3
gnome-session
gnome-settings-daemon
gnome-shell
gpsd
granite
grub2
gstreamer1-plugins-bad-free
gtk4
input-remapper
intel-media-driver-free
intel-mediasdk
intel-vpl-gpu-rt
iw
jxrlib
kf6-kcoreaddons
kf6-kguiaddons
kf6-kjobwidgets
kf6-knotifications
kf6-kstatusnotifieritem
```

Needed on x86_64 (65; first 40, full list in the JSON):

```
alsa-sof-firmware
anaconda
brltty
cockpit
cosmic-osk
cxx-rust-cssparser
dms-greeter
dotconf
double-conversion
espeak-ng
evolution-data-server
evolution-ews
firefox
fprintd
glibc
gpsd
granite
grub2
gstreamer1-plugins-bad-free
iw
libcanberra
libffado
liblouis
libphonenumber
libratbag
libreport
librist
libvorbis
libxfce4util
llvm
mozc
oo7
openssl
orca
papirus-icon-theme
pcaudiolib
plasma-milou
plasma-union
plymouth
pyatspi
```

## noble

| arch | catalog entries | built | needed | index packages |
|---|---|---|---|---|
| amd64 | 2 | 2 | 0 | 6 |
| arm64 | 2 | 2 | 0 | 6 |

## opensuse-tumbleweed

| arch | catalog entries | built | needed | index packages |
|---|---|---|---|---|
| aarch64 | 20 | 11 | 9 | 22 |
| x86_64 | 20 | 11 | 9 | 22 |

Needed on aarch64 (9):

```
cli11-devel
iio-niri
kairpods
krunner-bazaar
libunwind-devel
ninja-build
oversteer-udev
uupd
wayland-protocols
```

Needed on x86_64 (9):

```
cli11-devel
iio-niri
kairpods
krunner-bazaar
libunwind-devel
ninja-build
oversteer-udev
uupd
wayland-protocols
```

## rawhide

| arch | catalog entries | built | needed | index packages |
|---|---|---|---|---|
| aarch64 | 1 | 1 | 0 | 1 |
| x86_64 | 1 | 1 | 0 | 1 |

## trixie

| arch | catalog entries | built | needed | index packages |
|---|---|---|---|---|
| amd64 | 1 | 1 | 0 | 14 |
| arm64 | 1 | 1 | 0 | 14 |

## ubuntu

| arch | catalog entries | built | needed | index packages |
|---|---|---|---|---|
| amd64 | 87 | 36 | 51 | 110 |
| arm64 | 87 | 36 | 51 | 110 |

Needed on amd64 (51; first 40, full list in the JSON):

```
bazaar
cli11-devel
cosmic-app-library
cosmic-applets
cosmic-bg
cosmic-comp
cosmic-files
cosmic-greeter
cosmic-idle
cosmic-initial-setup
cosmic-launcher
cosmic-notifications
cosmic-osd
cosmic-osk
cosmic-screenshot
cosmic-session
cosmic-settings
cosmic-settings-daemon
cosmic-term
cosmic-wallpapers
cosmic-workspaces
danksearch
dgop
dms
dms-cli
dms-greeter
gdm
glib2
gnome-session
gnome-shell
gobject-introspection
greetd
gtk4
iio-niri
kairpods
krunner-bazaar
libadwaita
libseat
libunwind-devel
mutter
```

Needed on arm64 (51; first 40, full list in the JSON):

```
bazaar
cli11-devel
cosmic-app-library
cosmic-applets
cosmic-bg
cosmic-comp
cosmic-files
cosmic-greeter
cosmic-idle
cosmic-initial-setup
cosmic-launcher
cosmic-notifications
cosmic-osd
cosmic-osk
cosmic-screenshot
cosmic-session
cosmic-settings
cosmic-settings-daemon
cosmic-term
cosmic-wallpapers
cosmic-workspaces
danksearch
dgop
dms
dms-cli
dms-greeter
gdm
glib2
gnome-session
gnome-shell
gobject-introspection
greetd
gtk4
iio-niri
kairpods
krunner-bazaar
libadwaita
libseat
libunwind-devel
mutter
```

## fedora desktop coverage (x86_64)

`required_packages` roots from manifests/xfce-fedora.yaml
against the published index — the table that decides which
desktops tunaOS can wire (tunaOS#1755).

| desktop | roots present | missing |
|---|---|---|
| xfce | 1/1 | — |

## hummingbird desktop coverage (aarch64)

`required_packages` roots from manifests/hummingbird-desktops.yaml
against the published index — the table that decides which
desktops tunaOS can wire (tunaOS#1755).

| desktop | roots present | missing |
|---|---|---|
| bluefin | 49/77 | anaconda-live, bootc, bootupd, dracut-live, evolution-ews-core, firefox, … (28 total) |
| cosmic | 6/7 | alsa-sof-firmware |
| gnome | 2/12 | alsa-sof-firmware, gdm, gnome-control-center, gnome-initial-setup, gnome-session, gnome-settings-daemon, … (10 total) |
| kde | 3/5 | plasma-desktop, plasma-workspace |
| niri | 3/6 | dms, dms-cli, dms-greeter |
| tuna | 1/3 | libcanberra, rpm-ostree |
| xfce | 5/6 | xfwl4 |

## hummingbird desktop coverage (x86_64)

`required_packages` roots from manifests/hummingbird-desktops.yaml
against the published index — the table that decides which
desktops tunaOS can wire (tunaOS#1755).

| desktop | roots present | missing |
|---|---|---|
| bluefin | 58/77 | anaconda-live, bootc, bootupd, dracut-live, evolution-ews-core, firefox, … (19 total) |
| cosmic | 6/7 | alsa-sof-firmware |
| gnome | 11/12 | alsa-sof-firmware |
| kde | 5/5 | — |
| niri | 3/6 | dms, dms-cli, dms-greeter |
| tuna | 1/3 | libcanberra, rpm-ostree |
| xfce | 5/6 | xfwl4 |

## Not yet measured

These targets are NOT covered above — absence of a row is not
absence of a gap:

| target | format | catalog entries | why |
|---|---|---|---|
| alma10 | rpm | 142 | no published_index declared in package-factory.yaml |
| alma10-kitten | rpm | 142 | no published_index declared in package-factory.yaml |
| arch | pkg.tar.zst | 30 | no published_index declared in package-factory.yaml |
| ubuntu-rolling | deb | 1 | no published_index declared in package-factory.yaml |
