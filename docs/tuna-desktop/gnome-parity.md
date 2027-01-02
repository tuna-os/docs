---
sidebar_position: 30
title: "Pixel parity with GNOME 51"
---

Tuna Desktop is a slop reimplementation of GNOME Shell, not the apps: it
aims to look like GNOME 51's shell to the pixel, element by element and
state by state. The harness below measures that against GNOME Shell 51.0
itself, not against screenshots or memory.

## Reference: GNOME 51 in a container

`scripts/tuna-gnome-reference` builds `tests/gnome-reference/Containerfile`
(Fedora 45, GNOME Shell 51.0) with podman. It runs `gnome-shell --headless`
at 1280x800 with `capture.js` as its automation script, the way GNOME's own
performance tests drive the shell. Tuna Desktop's proof stubs stand in for
NetworkManager, BlueZ, power-profiles-daemon and logind on a private
system bus. Both sides use the same stubs, so quick settings show the same
services.

For each state the script writes a PNG and a JSON list of every visible
styled actor. Each entry has its style class, name, rectangle, font and
colours, so sizes and spacing can be read off exactly. The run also exports
GNOME 51's default wallpapers (`adwaita-l.jxl`, `adwaita-d.jxl`).

## Tuna Desktop capture and comparison

`scripts/tuna-parity-capture` drives the nested compositor and GTK shell
through the same states with the same settings and wallpaper.
`scripts/lib/tuna-parity-compare.py` stacks GNOME, Tuna Desktop and their
difference for each state, optionally cropped to one element. It prints
the mean channel difference and the share of pixels that are visibly off.

```sh
scripts/tuna-gnome-reference
scripts/tuna-parity-capture
scripts/lib/tuna-parity-compare.py target/gnome-reference target/tuna-parity target/parity-compare
scripts/lib/tuna-parity-compare.py target/gnome-reference target/tuna-parity target/parity-compare 01-desktop:0,0,1280,32
```

## States

| State | What it shows |
| --- | --- |
| 00-startup-overview | GNOME opens the overview at login (reference only) |
| 01-desktop | top bar over the default wallpaper |
| 02-calendar | the date menu |
| 03-quick-settings | quick settings |
| 03b-power-mode-menu | the Power Mode toggle's menu, open in place |
| 03c-power-menu | the shutdown menu, open in place |
| 04-overview-empty | the overview with no windows |
| 05b-app-folder | the System folder's dialog |
| 05-app-grid | the app grid |
| 06-windows | three windows on the desktop |
| 06b-switcher | Alt+Tab |
| 07-overview-windows | the overview with three windows |
| 07b-overview-hover | a window preview hovered (caption and close button) |
| 20-overview-dismiss-focus | Escape dismisses the overview and restores the previous focused test window; state JSON asserts the focused identity |
| 21-maximized | Super+Up maximizes the focused test window |
| 22-tiled-left, 22b-tiled-right | Super+Left/Right tile the focused test window to each half |
| 23-workspace-switched | settled workspace after Super+Page_Down |
| 08-notification | a notification banner |
| 09-calendar-with-notification | the date menu listing it |
| 10-end-session | the Log Out dialog (gnome-session's EndSessionDialog) |
| 11-lock-screen | the lock screen curtain (reference: a stubbed display manager lets GNOME lock) |
| 12-osd-volume, 12b-osd-label, 12c-osd-overdrive | the OSD gnome-settings-daemon shows through ShowOSD |
| 13-window-menu | the window menu on the focused window's header bar |
| 14-screenshot-ui | the screenshot UI on Print |
| 15-workspace-popup | the workspace switcher popup on Super+Page_Down |
| 16-overview-workspaces | the overview with three workspaces (a window moved one right): the thumbnails strip, the shrunken card, the focused window still drawn activated |
| 16b-workspace-insertion-placeholder | a window held over the first thumbnail gap: GNOME’s native insertion marker and the later thumbnails shifted by 24px; compare the thumbnail strip crop at 530,96,220,30 |
| 17-tile-preview | Gamma dragged to the left edge: the tile preview over the left half, above Alpha and below Gamma (GNOME's reference moves Gamma by the drag's offset and opens the preview through its own handler, since headless input is unreliable) |
| 18-overview-search | "calc" typed in the overview: the app result under the focused entry (external search providers off on both sides, since the host and the image install different ones) |
| 19-app-popover | a fourth test window opening its header-bar menu by itself (an xdg popup; headless input is not reliable in GNOME's reference), placed by the cascade's first free slot |
| 11b-unlock-prompt | the unlock prompt, set to what a real session shows: the user's name and GDM's Password question (the stubbed display manager has no PAM conversation or AccountsService) |
| 24-close-dialog | the "not responding" dialog over a window whose client is held with SIGSTOP; captured on its own (below) |
| 25-keyring-unlock, 25b-keyring-wrong, 25c-keyring-new | the keyring dialog for a locked login keyring, after a wrong password and for a new keyring; captured on their own ([below](#keyring-dialog-p-sy-19)) |

`24-close-dialog` (P-WM-11) is not part of the default run on either side. Each
side starts from the empty desktop, opens the same `Hung` window, stops its
process and lets the unanswered ping bring up the shell's own dialog:

```sh
scripts/tuna-gnome-reference --close-dialog
scripts/tuna-parity-capture --close-dialog-only
scripts/lib/tuna-close-dialog-compare target/gnome-reference target/tuna-parity target/parity-compare
```

The last command compares the whole frame and the window's rectangle, and says
so when the two sides placed the window differently. The
`gnome-reference-capture` workflow runs all three with mode `close-dialog` and
uploads the pair as `gnome51-close-dialog`. When the Tuna Desktop
side fails, its job annotation names the cause and the artifact holds
`close-dialog-failure.png`.

The first two dispatched runs (51186239284 and 51257921188) failed on the Tuna
Desktop side, the second with no close dialog for the stopped window. The
suspected cause was the first-login welcome dialog: its layer covers the output
and would take the pointer motion that pings the window. The capture now marks
it as already shown, as GNOME's reference does, and fails if the dialog is
still open just before it opens the test window. With that change, run
51293513225 (main 1dd8d5630) captured and compared both sides. The runs reviewed
below are 51348356945, which gave the committed reference, and the repeat runs
after the layout fix, 51396863703 and 51411158346.

In GitHub Actions the comparison also prints three job notices, so a run can be
read without its artifact: the comparison table with the window rectangles,
GNOME's dialog (rectangles, text, fonts and colours of the card, its labels and
its buttons), and Tuna Desktop's dialog layer with the hung window's rectangle.

### "Not responding" dialog (P-WM-11)

The committed reference, `tests/gnome-reference/close-dialog-reference.json`, is
GNOME 51 at 1280x800 (run 51348356945, main 8569804ee). Both sides had the hung
window at 320,206,640,420. Two runs repeated the capture at 1280x800 after the
layout fix: 51396863703 (main 0d3caac39, 2026-12-23), before the stacking,
keyboard focus and scale-in of [#2498](https://github.com/tuna-os/tuna-desktop/issues/2498)
landed, and 51411158346 (main 7fb83a807), with them. Both had the same window
rectangle on both sides, measured the same GNOME dialog and gave the same
differences:

| Difference between the two sides | Before the fix (51348356945) | After (51396863703 and 51411158346) |
| --- | --- | --- |
| Whole frame, mean | 4.80 | 2.79 |
| Whole frame, pixels off by more than 24 levels | 3.0% | 0.7% |
| Window crop, mean | 11.23 | 3.55 |
| Window crop, pixels off by more than 24 levels | 11.6% | 2.8% |

This is still not a pixel match. The fix changed the card's layout and the
default button's background together, and other changes also landed between the
runs, so the figures do not measure the layout alone. What was measured and
changed:

| Measured on GNOME 51 | Tuna Desktop before | Now |
| --- | --- | --- |
| Card 459 px wide: 411 px of content in 24 px of padding | a width that followed the font (40 characters) | same as GNOME |
| The title 36 px below the card's top | 24 px | same as GNOME |
| 18 px between the title and the description | 12 px | same as GNOME |
| 24 px above the buttons, 12 px between them | same | same |
| Two equal buttons, 200x43 and 199x43 | 43 px high, as wide as the font made the card | same as GNOME |
| The default button's background `#d7e8fc24` | a blue tint, `rgba(121, 160, 208, 0.12)` | same as GNOME while it has focus |
| Stacks and takes the keyboard with its window, 150 ms scale-in | above other windows, keyboard when clicked, no scale-in | same as GNOME since [#2498](https://github.com/tuna-os/tuna-desktop/issues/2498) |

Unit tests in `crates/shell-gtk/src/close_dialog.rs` hold the layout to the
reference, and `G-CLOSE-DIALOG` compares the running dialog's sizes with it.
The dialog fades and scales out over GNOME's 150 ms since
[#2555](https://github.com/tuna-os/tuna-desktop/issues/2555), which
`CLOSE-DIALOG-SCALE-OUT` measures on the real GTK dialog.

Two differences remain, both recorded in the ledger row,
[P-WM-11](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-WM-11.md):

- The window crop above is still 2.8% off. That is a measurement which has not
  been broken down, and it keeps the row `partial`.
- After Force Quit the dialog goes at once with its killed window instead of
  fading out, and a leaving dialog goes at once when the dialog shows again for
  the same window. The compositor draws the dialog only as part of its window,
  so it goes when the window does; and it takes one dialog per window, so the
  shell removes the leaving one when it shows the new one. This is accepted,
  with no follow-up planned: at most the 150 ms exit animation is lost, and
  neither the answer nor input is affected.

### Notifications (P-NT-03)

`scripts/tuna-gnome-reference --notifications` captures GNOME 51's banners
(`26-notify-collapsed`, `26b-notify-force-expanded`, `26c-notify-critical`) and
lock screen (`27-notify-lock`, `27b-notify-lock-details`,
`27c-notify-lock-excluded`) for the two apps of
`scripts/lib/tuna-notify-capture-client.py`. The `gnome-reference-capture`
workflow runs it with mode `notifications`, then takes the same states in Tuna
Desktop on the same runner and compares them:

```sh
scripts/tuna-gnome-reference --notifications
scripts/tuna-parity-capture --notifications-only
scripts/lib/tuna-notifications-compare target/gnome-reference target/tuna-parity target/parity-compare
```

The comparison reports card and list geometry, expansion and which texts show.
It fails on a missing side, on a lock-screen text that GNOME hides and on a
listed excluded app; geometry and visual differences only go into the report.
Tuna Desktop keeps a notification after its sender leaves, unlike GNOME, so its
capture closes each banner with `CloseNotification`.

The pair was captured on 2026-12-26 in run
[51930145907](https://github.com/tuna-os/tuna-desktop/actions/runs/51930145907)
(#3331). It confirms the fixes for the lock-screen box width, the critical fill,
the banner header and the banner actions; smaller differences remained.
[The P-NT-03 entry](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-NT-03.md) records the latest pair and which of its
differences are accepted; the lock screen's clock, date, prompt and wallpaper
differences stay open under P-LK-01.

### Keyring dialog (P-SY-19)

`25-keyring-unlock`, `25b-keyring-wrong` and `25c-keyring-new` are captured on
their own too. On each side the real gnome-keyring asks
(`scripts/lib/tuna-keyring-prompt-client.sh`): `secret-tool` looks a secret up
in a locked login keyring, a wrong password is typed, and a new keyring is
created.

```sh
scripts/tuna-gnome-reference --keyring-prompt
scripts/tuna-parity-capture --keyring-prompt-only
scripts/lib/tuna-keyring-prompt-compare target/gnome-reference target/tuna-parity target/parity-compare
```

The `gnome-reference-capture` workflow runs all three with mode
`keyring-prompt` and uploads the pair as `gnome51-keyring-prompt`. It has not
been dispatched yet.

The recorded pair is from 2026-12-24, both sides at 1280x800 and scale 1:

- GNOME Shell 51.2 (`gnome-shell-51.2-1.fc45`, `mutter-51.2-1.fc45`,
  `gnome-keyring-51.1-1.fc45`), headless on llvmpipe. The host had no podman:
  the image's Fedora 45 packages that these frames need were unpacked and run
  under bubblewrap with the same `run.sh`. Orca, speech-dispatcher and IBus were
  absent, and glycin's image sandbox shared that session's `/dev`.
- Tuna Desktop at 9261adcb6 with the fix below (a debug build), nested on Xvfb
  in the same packages, with GNOME's fonts, icons and wallpaper.

GNOME's rectangles, fonts and colours are committed as
`tests/gnome-reference/keyring-prompt-reference.json`. The first capture showed
a card 48 px too narrow (411 px was GNOME's content width, not its card's), which
wrapped the new keyring's description onto a third line; entries 18 px too
narrow, 6 px instead of 8 px apart and darker than GNOME's; placeholders GNOME
does not have; a dimmed peek icon; and 9 px instead of 12 px button corners.
All of these are fixed. Pixels off by more than 24 levels, and the mean
difference:

| State | Card before | Card after | Whole frame after |
| --- | --- | --- | --- |
| 25-keyring-unlock | 16.3% (11.24) | 1.0% (1.23) | 0.1% (1.03) |
| 25b-keyring-wrong | 16.9% (11.83) | 1.5% (1.59) | 0.2% (1.08) |
| 25c-keyring-new | 19.2% (17.57) | 2.4% (2.70) | 0.4% (1.28) |

Every rectangle of the card now matches. What is left: some centred text is
drawn up to 1 px to the left, the caret is 2 px further left and taller, and the
focused entry's ring is slightly darker. Each image below has GNOME on top, Tuna
Desktop in the middle and their difference, four times amplified, at the bottom:
[locked keyring](https://github.com/tuna-os/tuna-desktop/blob/main/docs/gnome-parity/keyring-prompt/25-keyring-unlock.png),
[wrong password](https://github.com/tuna-os/tuna-desktop/blob/main/docs/gnome-parity/keyring-prompt/25b-keyring-wrong.png),
[new keyring](https://github.com/tuna-os/tuna-desktop/blob/main/docs/gnome-parity/keyring-prompt/25c-keyring-new.png).

### Hover-click pie timer and click-type chooser (P-A11Y-07)

`scripts/tuna-gnome-reference --pointer-a11y` turns hover click on in GNOME 51,
rests a virtual pointer on the empty desktop and records the pie timer's
geometry, style and transitions at fixed points of the timeout and of the
success zoom, its place with the pointer 10 px from the top-left corner, and
the panel's click-type menu. `input` in the record says whether Clutter's own
dwell started the timer (`pointer`) or the script had to emit its signal
(`signal`).

```sh
scripts/tuna-gnome-reference --pointer-a11y
scripts/tuna-pointer-a11y-reference
```

When GNOME Shell exits non-zero after the capture's done marker, the first
command keeps a complete record and prints a warning with the exit status.
The second command rejects a partial or unanimated capture, writes
`pointer-a11y-reference.json` to `tests/gnome-reference/` and prints it. The
`gnome-reference-capture` workflow runs both with mode `pointer-a11y`,
prints the reference as notices and in the step summary, and uploads it with
the frames as `gnome51-pointer-a11y`.

The committed reference is GNOME Shell 51.2 with the blue accent at 1280x800
(run 51267283927). This compares recorded geometry, colours and timing, not a
pixel diff of the frames:

| Measured on GNOME 51.2 | Tuna Desktop before | Now |
| --- | --- | --- |
| Pie: 60 px, 3 px border, linear angle, fade-in over the first quarter, 150 ms zoom to twice the size | same | same |
| Pie border `#3584e4`, the accent | always blue | follows `accent-color` |
| Pie fill `#e8f1fc4c`, the accent lightened 40% at 0.3 opacity | the plain accent at 0.3 | same as GNOME |
| The zoom scales the whole pie, border included | only the radius grew | same as GNOME |
| The pie stays centred on a pointer 10 px from the corner | shifted into the output | same as GNOME |
| Chooser button 60x32 | 48 px wide | same as GNOME |
| Chooser rows 206x37 with no gaps in a 220x162 menu, the label 6 px after the icon | libadwaita's buttons, 12 px after the icon | same as GNOME |

Unit tests in `crates/shell-gtk/src/pointer_a11y.rs` read the reference, and
`G-A11Y-DWELL-CHOOSER` compares the running chooser's button and rows with it.

### IBus candidate popup (P-IN-01)

`scripts/tuna-gnome-reference --ibus-candidates` lets GNOME Shell start its own
IBus daemon and own the IBus panel, selects the proofs' engine
(`scripts/lib/tuna-ibus-test-engine.py`), focuses the entry of a GTK 4 window
(`tests/gnome-reference/ibus-client.py`, text-input-v3) and types `ni` on a
virtual keyboard. When GNOME's popup shows 你, 尼 and 泥 it records the popup and
caret rectangles, the gap between them, each row's index label, text and
rectangles, the selected row, the orientation, whether the page buttons show,
and the theme's padding, spacing, fonts and colours, with one frame.
GTK 4 reports its caret with no width, so the caret's width may be 0.

```sh
scripts/tuna-gnome-reference --ibus-candidates
scripts/tuna-ibus-candidates-reference
```

A capture that fails writes only its stage (`ibus`, `engine`, `client`,
`popup`, `candidates` or `record`) and error. The second command rejects an
incomplete or inconsistent record and writes `ibus-candidates-reference.json`
to `tests/gnome-reference/`, with the image, the package versions (`ibus`
included) and the capture script's hash. The `gnome-reference-capture` workflow
runs both with mode `ibus-candidates`, prints the reference in the job log and
the step summary, and uploads it with the frame as `gnome51-ibus-candidates`.

Run 51494957184 captured GNOME Shell 51.2 with IBus 1.5.35 at 1280x800, scale 1.
Its frame shows the three candidates. In pixels, sides as top, right, bottom,
left:

| | GNOME 51.2, measured | Tuna Desktop |
|---|---|---|
| Popup under the caret | gap 6, left edges aligned | same (`ARROW_RISE`, `place()`) |
| Content padding, spacing | 6 on each side, 6 | same |
| Content border width, radius | 1, 12 | same |
| Background | `#36363a` | same |
| Row padding, radius | 6 12 6 12, 8 | same |
| Row height, pitch | 35, 35 (a 23 px label and 12 of padding) | the label's height and 12; the CJK fallback font sets the label's height |
| Index label padding, colour | 0 6 0 0, `#9b9b9d` | same |
| Index label's text | at the top of the row (seen in the frame) | same; it was centred before this comparison |
| Fonts | Adwaita Sans 14.666 px | same (11pt), where Adwaita Sans is installed |
| Selected row | `#3584e4`, white text | the session accent; the same with GNOME's default blue |
| Page buttons | hidden for one page | same |

The unit tests in `crates/shell-gtk/src/ibus_panel.rs` hold the placement and
style to these figures. One of them,
`actual_gtk_candidate_rows_are_laid_out_like_gnome_51s`, lays the real popup
out under Xvfb in the `gtk-shell` job and checks its rows, labels and the index
text at the top. G-IME-CANDIDATES checks the live rows' height and pitch. The distilled `ibus-candidates-reference.json` is not committed yet, so
the tests carry the figures themselves. The capture has one vertical page: the
horizontal layout, page buttons, hover, the preedit and auxiliary texts and the
shadow were not measured. Row width depends on the font and is not compared,
and nothing here claims a pixel match.

### Shared capture conditions

Both sides run the same services: the stubs serve power-profiles and
logind only, since GNOME's NetworkManager and BlueZ clients need more
than a stub. The virtual monitor has no backlight and there is no audio
server. GNOME 51's Adwaita icons and Adwaita Sans come from the reference
run, so the host's older theme and fonts do not leak in. Ubuntu, for
example, defaults to Yaru and lacks `dark-mode-symbolic`.

Both sides open the same three libadwaita test windows
(`scripts/lib/tuna-test-window.py`), one at a time, so window size,
placement, stacking and decorations compare directly. Tuna Desktop's capture
sets GNOME 51's interface fonts, since the host's schema may still name
Cantarell. Both sides switch apps the way releasing Alt does, and the
Tuna Desktop pointer rests in an empty corner, since GNOME's scripted run has
no pointer motion and so shows no hover.

## Where Tuna Desktop stands

Share of pixels visibly off (more than 24 levels) in each element crop:

| Element | First measured | Now |
| --- | --- | --- |
| Login: the overview at start | not built | 0.3% |
| Desktop and wallpaper | 96.1% | 0.1% |
| Top bar | 35.2% | 0.7% (the clock's minutes) |
| Quick settings | 68.4% | 1.2% (text rendering) |
| Power Mode menu | not built | 0.5% |
| Date menu | 16.5% | 0.3% |
| Notification banner and list card | 11.3% | matches; the rest is what lies behind |
| Overview, empty (cards, search, dash) | 53.5% | 0.4% |
| App grid (thumbnails, tiles, folders, dash) | 56.1% | 0.2% |
| App folder dialog | popover | 0.0% |
| Overview search results | 0.8% | 0.3% |
| Overview dash | not comparable | 0.0% |
| Lock screen background (blurred, dimmed wallpaper) | not built | 1.4% beyond 8 levels |
| Lock screen curtain (clock, date, hint) | not built | positions within 1px; the digits are the capture time |
| Unlock prompt | not built | 0.1% of the screen, 0.5% of the prompt |

Whole screens, with the same windows on both sides:

| State | Before | Now |
| --- | --- | --- |
| Three windows mapped | 50.1% | 0.4% |
| Alt+Tab switcher | 48.9% | 0.5% |
| Overview with windows | 28.8% | 1.3% |
| Overview, a preview hovered | 29.0% | 1.7% |
| Notification banner | 48.9% | 0.4% |
| Date menu listing it | 19.6% | 0.5% |
| Log Out dialog | 35.6% | 0.4% |
| OSD: volume, a layout label, volume past 100% | not built | 0.4% each |
| Window menu (header-bar right click) | not built | 0.2% |
| Screenshot UI (Print) | not built | 0.3% of the screen, 2.9% of the panel |
| Workspace switcher popup | not built | 0.1% |
| Overview with three workspaces (thumbnails strip) | not built | 1.4% |
| Tile preview at the left edge | not built | 0.5% |
| An app's popover, on a fourth window | 23.0% (cascade slot) | 0.5% |

Tuna Desktop's capture shows GNOME's installed apps, not the host's: each host
entry is hidden by a `Hidden` copy in the user's application directory
(the desktop-entry spec's override), GNOME's entries and folder names
are copied in, GNOME 51's schemas come first, and the session is named
GNOME so `OnlyShowIn` decides the same way.

Both sides send the banner's notification over D-Bus. GNOME's message
tray keeps a banner up while the user is away, so its scripted run tells
the tray the user is back where Tuna Desktop's capture moves the pointer.

Getting there took two compositor changes. Windows now pick their own
size and are placed on their first commit, as Mutter does: a new window
is centred, and later ones cascade by Mutter's 50px. The switcher is
centred on the whole monitor, top bar included.

The window switcher (`switch-windows`) follows GNOME's WindowSwitcher in
`altTab.js`: square 140px items around 128px previews, the app's 48px
icon over each preview's bottom-right corner and one title under the
list, the selected window's. GNOME stacks the icon on the window's clone;
Tuna Desktop draws the window images over every surface, so the icons
sit on their own surface (`tuna-shell-switcher-icons`), the popup's size
and place, which the compositor draws over the images. Window images,
here and in the app switcher's thumbnails, fit the window with its
client shadows, as `_createWindowClone` fits the window actor. On the
paired `wm-windows-held` capture at 1280x800 the popup (405,301 to
874,497), the items and the icons land on GNOME's pixels.

GTK and St differ in a few ways that matter when matching numbers:

- GTK's `min-width` excludes padding, St's does not.
- GNOME's 12px panel padding is a 3px border plus 9px of padding.
- With two copies of an icon theme, GTK 4.14 takes the icon from the
  later directory.
- GTK 4's search entry node is `entry.search`, not `searchentry`.
- GNOME 51's Adwaita wallpapers are Display P3 JPEG XL; mutter converts
  them to sRGB, so Tuna Desktop does too.
- GNOME's lock screen blurs the wallpaper with a Gaussian of about
  sigma 20 and dims it to 65%; fitted against GNOME's capture.
- GNOME 51 blurs exactly the device pixels whose centres a GTK 4.24
  rounded blur region holds; at 125% and 150%, GNOME 51.1 fills them from
  the wrong part of the frame. The `blur-parity` lane compares the pixels
  at every scale and the blur itself at scale 1
  ([testing](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/parity-and-performance.md#rounded-background-blur-parity)).

## Accessibility baseline

The reference also records AT-SPI trees for the panel, quick settings and
the overview with the three test windows. `scripts/tuna-a11y-baseline
update target/gnome-reference` keeps visible nodes, hierarchy, unnamed
controls and state flags in `tests/a11y/gnome51/`, with the clock normalized.
The committed [comparison](https://github.com/tuna-os/tuna-desktop/blob/main/tests/a11y/gnome51/comparison.md) catalogs
these controls beside Tuna Desktop's live proof goldens and explains the intended
role, label and fixture differences. CI checks that this comparison still
reflects the fixtures and goldens.

The 2026-10-04 native capture asserts focus restoration and maximization,
and records each window's rectangle, workspace and focused identity in
`*.state.json`. Tuna Desktop records equivalent compositor state alongside its
frames and asserts focus restoration and exact maximize/tile bounds.
The paired 2026-10-04 captures use GNOME Shell 51.0 and Tuna Desktop binaries from
[CI job 111350817693](https://github.com/tuna-os/tuna-desktop/actions/runs/37172493269/job/111350817693),
commit `e101d566048986c3c8c78e193cd41a26b44947bd`, with the native fonts,
icons and wallpaper. The GTK live proof passed; that job's later standalone
ShellCheck failed on the old cleanup expression, which was corrected.
The recorded native and Tuna Desktop window states are committed in
`tests/gnome-reference/baseline-state.json` and `tuna-baseline-state.json`.

| State | Pixels visibly off | Recorded behavior |
| --- | --- | --- |
| 20-overview-dismiss-focus | 0.4% | Beta regains focus; its rectangle remains 370,256,640,420 |
| 21-maximized | 0.3% | Beta occupies 0,32,1280,768 on both sides |
| 22-tiled-left | 0.5% | Beta occupies 0,32,640,768 on both sides |
| 22b-tiled-right | 0.3% | Beta occupies 640,32,640,768 on both sides |
| 23-workspace-switched | 0.0% | Workspace 1 is active; no window is focused; all three windows remain on workspace 0 |

These are full 1280x800 frame comparisons with the same threshold as the
other measurements above. Each capture asserts the keyboard action's
focus, workspace or rectangle result before continuing.

Audio state comes from a persistent `pw-dump --monitor --no-colors` stream.
Recording node creation, removal and state changes update the microphone
indicator and slider in the GTK event callback, before the next frame; there
is no recording poll or extra volume query. Default-node metadata and node
Props provide the live volume and mute state. Device EnumRoute and Route
parameters supply separate output-port rows. Selecting a physical port sets
its saved device Route before setting the sink default. Sinks without routes
(such as a virtual output) retain a single row. The event decoder bounds both
incomplete JSON and retained graph state, clears stale state on disconnect,
and reconnects to a restarted daemon. The graphical gates use an event-driven
FIFO fixture with the same JSON objects and route command arguments.

Idle shield behavior follows GNOME's `screenShield.js`: the idle fade takes
10,000 ms with ease-out-quad, and locking waits for the larger of that animation duration
and `lock-delay`. With animations disabled the minimum disappears.
`G-IDLE-FADE` drives a two-second idle policy, cancels the fade with
activity, observes the blank stage before the delayed lock, and verifies
that waking still requires PAM. `G-LOCK-BACKGROUND` uses a solid green
screen-saver URI and checks its dimmed pixels. The parity lock frame sets
an explicit URI to the exported reference wallpaper and retains it in
`lock-background-uri.txt`; the custom-color proof is separate from that
GNOME visual comparison.

Display power saving follows GNOME Settings Daemon 51's idle transitions
(`gsd-power-manager.c` `idle_set_mode`). `G-POWER-SAVE-MODE` calls
`org.gnome.Shell.Brightness` `SetDimming(true)` and sees the controlled
backlight drop, writes DisplayConfig `PowerSaveMode` 3 and sees no frame
rendered while the pointer moves, checks that -1 is ignored, writes 0 and
sees a repaint, then `SetDimming(false)` restores the exact user baseline.
The nested proof turns no CRTC off; `D-POWER-SAVE` (`scripts/tuna-drm-smoke`)
does on vkms, for a locked session; see `docs/brightness-contract.md`.

## Workspace insertion comparison

State `16b-workspace-insertion-placeholder` compares GNOME 51’s native
insertion handler with an actual held Tuna Desktop preview drag. Both place the
marker at `[619,102,18,26]` and shift later thumbnails to x=643 and x=692.
The strip crop `530,96,220,30` has mean channel difference 0.95 and 0.8%
of pixels above the usual 24-level threshold (2.41 and 3.6% before the
antialiasing work below). The marker crop `619,102,18,24` has mean
difference 0.65 and 0.0% above threshold; its bottom two pixels are
excluded because the actual Tuna Desktop drag ghost begins there, while the
native synthetic handler has no ghost.

Two causes made Tuna Desktop's strip visibly less antialiased than GNOME's:

- Rounded corners were whole-pixel spans. St draws each corner from a
  cairo texture (`st-theme-node-drawing.c` `create_corner_pipeline`);
  `crates/compositor/src/st_corner.rs` rasterizes the same path the way
  cairo 1.18 does (arc splitting, 0.1px flattening in 24.8 fixed point,
  non-zero fill over 15 sub-rows), within one level of pycairo. The active
  thumbnail with its ring (`567,99,49,32`) went from 7.11 / 10.7% to
  2.51 / 3.5%; `thumbnail_corners_antialias_as_gnome_51` pins GNOME's
  corner pixels within two levels.
- Window clones were snapped to whole pixels and sampled with plain linear
  filtering. Mutter places them fractionally and, below half size, samples
  a half-size copy and its mipmap chain (`meta-texture-mipmap.c`) with
  `GL_LINEAR_MIPMAP_NEAREST`, to which Cogl adds a −0.5 LOD bias
  (`_cogl_texture_min_filter_get_lod_bias`): the level below the one GL
  would round to. `crates/compositor/src/scaled_surface.rs` draws the pixels
  GL would cover with the matching buffer crop, from a half-size copy kept
  per surface commit; Smithay (`MIPMAP-MINIFY-PATCH.diff`) pins the biased
  level, since OpenGL ES has no LOD bias. Thumbnail clones use GNOME's
  separate horizontal and vertical scale. The inactive thumbnail with a
  window (`643,102,43,26`) went from 9.72 / 14.8% to 6.02 / 7.8%.

[Recorded source and metrics](https://github.com/tuna-os/tuna-desktop/blob/main/tests/gnome-reference/workspace-insertion-comparison.json)
and the [three-row comparison image](https://github.com/tuna-os/tuna-desktop/blob/main/tests/gnome-reference/workspace-insertion-strip.png)
(before and after at 4x: [workspace-insertion-aa-before-after.png](https://github.com/tuna-os/tuna-desktop/blob/main/tests/gnome-reference/workspace-insertion-aa-before-after.png))
retain this evidence, captured with `scripts/tuna-parity-capture` against
`scripts/tuna-gnome-reference`. `--workspace-insertion-only` gives a
different window arrangement from the full capture, so the numbers above
come from the full run.

The XWayland activation journey (#219, closed) additionally checks native GTK
startup without an XWayland process, the first real X11 app launched from search,
a killed compatibility process followed by same-display reconnect, preserved
native window IDs, and listening-socket/display-lock cleanup on graceful exit.
See `xwayland-on-demand.md`. These are runtime/lifecycle gates, separate from
GNOME screenshot pixel comparisons; they run in `scripts/tuna-gtk-shell-proof`
(`G-X11-DEMAND`, `G-X11-RESTART`, `G-X11-CLEANUP`; ledger P-SY-04).
