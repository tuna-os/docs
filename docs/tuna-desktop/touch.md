---
sidebar_position: 74
title: "Touchscreen gestures beside GNOME and niri"
---

What fingers do in Tuna Desktop, compared with GNOME Shell 51.1 (`796d771`),
Mutter (`c516db1`) and niri `main` (`3f60840`), read from their sources on
2026-12-31. [P-DS-04](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-DS-04.md) lists the tests. All of it is tested
with emulated fingers; nobody has tried it on a real touchscreen yet.

## Everywhere

| Fingers | GNOME | niri | Tuna Desktop |
|---|---|---|---|
| Touch in an app | `wl_touch`, a sequence for each finger | same | same |
| Touch a window | focuses and raises it | focuses it | as GNOME |
| Drag a title bar | moves the window | moves the window | same |
| Super + drag | moves the window | scrolls the view sideways first, else moves the window; a second finger's tap toggles floating | as GNOME, and as niri in the scrolling layout |
| One up from the bottom edge | on-screen keyboard | nothing | as GNOME |
| One down from the top edge, fullscreen | ends fullscreen | nothing | as GNOME |
| Hold on the wallpaper | its menu | nothing | as GNOME |
| Hold on an app's icon | its menu | no shell | as GNOME |
| The mouse pointer | hidden by touch until the mouse or touchpad is used | same | same |
| Which screen a touchscreen belongs to | setting, else matched by name and size | `map-to-output` | as GNOME |

## Swipes

| Fingers | GNOME | niri | Tuna, floating | Tuna, scrolling |
|---|---|---|---|---|
| Three up or down | overview, then app grid | nothing | as GNOME | workspaces |
| Three sideways | workspaces | nothing | as GNOME | scroll the columns |
| Four up or down | nothing | nothing | nothing | overview, then app grid |
| One sideways on the top bar | nothing | no bar | nothing | scroll the columns (PaperWM) |

niri has these swipes on a touchpad only. The scrolling layout gives them to a
touchscreen too, with the touchpad's settings for the number of fingers
([niri-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity.md#touchpad-swipes)): `touchpad-swipe 'gnome'`
gives both of them GNOME's.

## In the overview

| Fingers | GNOME | niri | Tuna, floating | Tuna, scrolling |
|---|---|---|---|---|
| Tap a window | goes to it | same | same | same |
| Tap beside the windows | closes the overview | goes to that workspace | as GNOME | as GNOME |
| Drag a window | carries it at once | scrolls | as GNOME | scrolls |
| Rest on a window, then drag | carries it | carries it | same | same |
| Rest on a window, then lift | shows its title and close button | goes to it | as GNOME | as GNOME |
| One up or down | nothing | scrolls the workspaces | nothing | as niri |
| One sideways | nothing | scrolls that workspace's columns | nothing | nothing |
| Three sideways | workspaces | nothing | as GNOME | nothing |
| One sideways in the app grid | turns the page | no app grid | as GNOME | as GNOME |

## Still different

- In the scrolling layout's overview a finger sideways does not scroll the
  columns, as a touchpad does not there either.
- niri toggles floating when a second finger taps while the first carries a
  window in the overview. Tuna does that on the desktop only.
- On a computer with a touchscreen Mutter hides the pointer from the start.
  Tuna hides it at the first touch, as niri does.
- Nothing here has been measured on hardware
  ([#345](https://github.com/tuna-os/tuna-desktop/issues/345)).
