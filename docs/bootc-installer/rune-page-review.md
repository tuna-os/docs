---
sidebar_position: 13
title: "Review of the Rune installer page pictures (#777)"
---

**An agent looked at these pictures on the maintainer's behalf. No person did.**

- Run `52783830644`, commit `ab52b7ffc` (the head of #798).
- These are the `--page` preview pictures with made-up data. They were not
  taken during the VM install.
- 210 pictures viewed, 35 per desktop, all 860x660. They were viewed at full
  size, tiled side by side by page.
- The screen-reader (`atspi`) dumps were not reviewed in full. They were only
  searched to see whether text missing from a picture was on the page.

No page is blank, and the titles, sentences and button words match across the
six desktops. Differences in icons, layout and button order that follow the
desktop's own style are not listed.

## Not done by this review

This record does not complete #777. Still left for it:

- A person's look at the pictures.
- A passing VM install (`E2E (install <name>-rune)`) for each of the six
  desktops on the code that merges. These pictures say nothing about that.

## Fixed

**F1. Buttons that only look or try again had the restart icon.** "Recheck"
(`08-network.png`), "Look again" (`10-no-disk.png`) and "Try again"
(`28-failed.png`, `30-failed-log.png`, `31-cancelled.png`) used the same icon
as "Restart now". On GNOME and Niri that is a power symbol with an arrow, so on
`10-no-disk.png` "Look again" and "Power off" looked almost the same. They now
have a refresh icon of their own (`shared/wizard/src/icon.rs`). The pictures
above are from before the fix.

The fix is in the shared pages, so it applies to all six desktops. The table
below lists F1 only where the old icon looked like the power symbol: KDE and
COSMIC drew it as a circular arrow, and XFCE and Pantheon show no icon on
these buttons.

## Fixed after the review (#811)

**An agent looked at the new pictures too. No person did.** They were made with
`shared/wizard/scripts/capture.sh` in a container without a GPU, so Rune drew
them on the CPU. The fonts and icon themes there are not those of the CI runner.
Look again at the pictures of this change's CI run. After the changes to O2 and
O4 that a later code review asked for, and the merge of the base, only the GNOME
pictures were taken again, and `02`, `03`, `04`, `10`, `16` and `30` of them
were looked at. After the preview's log was made longer, the GNOME pictures were
taken once more, and `28` to `31` were looked at.

**F1, seen.** `08-network.png`, `10-no-disk.png`, `28-failed.png`,
`30-failed-log.png` and `31-cancelled.png` on GNOME, KDE, COSMIC and Niri show
the refresh icon on "Recheck", "Look again" and "Try again".

**O1. Japanese was drawn as empty boxes: fixed, checked by the CI picture
step.** The capture job installs `fonts-noto-cjk`, and `audit.py` pictures the
language page with and without the fonts that have Japanese letters. It fails
when the two are the same (boxes both times), or when more than one row differs.
This is a check by the audit, not by a person's look. Unchecked: whether the
`org.gnome.Platform` runtime of the GNOME Flatpak, and the live media, have a
font that Rune finds.

**O2. The chosen time zone was out of view: fixed, seen.** The wizard did ask
for the scroll, but `--page` threw away everything it asked for. It now keeps
the scroll. The preselected row is in view in `02` to `04` on all six. On GNOME
the row also stops above the faded edge of O3.

**O3. GNOME cut content off above the buttons: fixed, seen.** The page under the
bars, and the log, now scroll with an edge that fades while something is hidden
under it. The page's fade shows in `02`, `03`, `04`, `16`, `18` and at the
bottom of `30`. The log's own fade shows at the top of `30`, where earlier lines
are above its box; the preview's log was made longer than the box for this. The
rows are still below the edge: the fade says so, it does not make the page fit.

**O4. Two different smallest disk sizes: fixed, seen.** "No disk found" names
the daemon's minimum, also when no disk is listed (the only one is the live
medium, for example), and 50 GiB only when the daemon names none. The `no-disk`
preview has such a computer, so `10-no-disk.png` says 20 GiB like
`09-disk.png`.

**O5. COSMIC's welcome page showed the download icon: fixed, seen.** The
built-in welcome drawing is now a computer.

**O6. XFCE showed a percentage over the progress bar: fixed, seen.** The
frontend draws the bar itself. A screen reader still gets the percentage.

## By desktop

This is what the review of `ab52b7ffc` found, before the fixes above.

| Desktop | Pictures viewed | Result: defects by page |
|---|---|---|
| GNOME | 35 | F1: `08`, `10`, `28`, `30`, `31`. O2: `04`. O3: `02`, `03`, `04`, `16`, `17`, `18`, `30`. O4: `10` against `09`, `35`. |
| KDE | 35 | O1: `02-language.png`. O4: `10` against `09`, `35`. |
| COSMIC | 35 | O2: `04-timezone.png`. O4: `10` against `09`, `35`. O5: `01-welcome.png`. |
| Niri | 35 | F1: `08`, `10`, `28`, `30`, `31`. O4: `10` against `09`, `35`. |
| XFCE | 35 | O1: `02-language.png`. O4: `10` against `09`, `35`. O6: `19`, `20`, `21`. |
| Pantheon | 35 | O1: `02-language.png`. O4: `10` against `09`, `35`. |

Pages with no number above had no defect found.
