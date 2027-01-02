---
sidebar_position: 12
title: "Review of the German Rune installer pictures (#779)"
---

**An agent looked at these pictures on the maintainer's behalf. No person did,
and no native speaker has reviewed the German.**

Two sets of pictures were looked at. Both are preview pictures with made-up data,
not pictures of a VM install.

1. **CI pictures, 222:** the `pictures-de/` directory of each of the six
   `<desktop>-rune-pages` artifacts of run `53052944437`, 37 per desktop, all
   860x660, tiled side by side by page at about 97% of their size. The artifacts
   do not show the run's commit, but it is from before #874 (`514d019d8`), which
   added the 38th page, `accessibility`, and its German texts.
2. **Local pictures,** from builds of the six frontends with #874, with
   `LANG=de_DE.UTF-8` (fonts and icons differ from CI's):
   - `38-accessibility.png` on all six (6 pictures), which completes the 38
     pages per desktop;
   - four other pages that #874 touches, `01`, `02`, `04` and `18` (24);
   - texts of #874 that no preview page shows, from a temporary change to the
     preview that is not committed: the details of the question before erasing
     (with an encrypted partition added), the errors for a disk that went away
     and for failed partitioning, and the two errors of the accessibility
     dialog (30, and more at a taller window to see below the scroll).

3. **The same details with a plan.** An install through the deprecated command
   adds the rows of `fisherman plan` to them, most of them a whole sentence with
   no value. They were looked at on all six at 860x660 and 860x1100 (GNOME and
   Niri also at 860x1500, for the rows below the scroll), with an image reference
   with a digest as the computer name: the longest value with no space to break
   at. The preview was changed for this and is not committed;
   `preview::long_facts` holds the plan and the reference.

The screen-reader (`atspi`) dumps of the CI run were only searched for one row
(see below). They were not reviewed.

## Result

All defects are in the expanded details of the question before the install.
("Jetzt auf dem Datenträger" came with #874.) All are fixed, and all but the
German lengths also happen in English:

| Desktop | Defect | Fix |
|---|---|---|
| GNOME | A reference with a digest was cut off or drawn over its name; "Jetzt auf dem Datenträger" wrapped to one word per line | A long value goes under its name, over the width of the row |
| KDE | The value of "Jetzt auf dem Datenträger" was drawn over its name and past the dialog; with a plan, a sentence was cut at the dialog's edge and the disk's name squeezed its value | `kde-rune` draws the row itself; name and value wrap, and a sentence with no value has the whole row |
| COSMIC | A reference with a digest was cut off; with a plan, a sentence wrapped in the narrow column of the names | The value may break inside a word; a sentence with no value has the whole row |
| XFCE | The end of "ghcr.io/example/os:stable" was cut off; with a plan, every value was gone | The names have a fixed width beside a value, and the whole row without one |
| Pantheon | A reference with a digest was cut off; with a plan, a sentence wrapped in the narrow column of the names; details that did not fit the window were drawn under and over the buttons | The value may break inside a word; a sentence with no value has the whole row; what the dialog asks about scrolls, except a text that scrolls by itself (the credits) |

No defect was seen on Niri. The test `long_facts_are_shown_whole`
(`shared/wizard/testing/long_facts.rs`) runs in all six frontends and opens these
details with a plan and the reference. No preview page opens them, so CI's
pictures will not show them.

No other German title, sentence, row detail or button word that was pictured is
clipped, overlapping or ellipsized, and none of the wizard's own words is in
English. The "…" after "Example OS wird installiert" and "Warten auf Ihr
Telefon" is part of the message. Long texts wrap, for example the passphrase
title on Pantheon (`14-passphrase.png`).

| Desktop | Pages viewed | Defects found |
|---|---|---|
| GNOME | 38 | Fixed |
| KDE | 38 | Fixed |
| COSMIC | 38 | Fixed |
| Niri | 38 | None |
| XFCE | 38 | Fixed |
| Pantheon | 38 | Fixed |

## The accessibility dialog

Nothing is cut on any of the six. Only COSMIC and XFCE offer the dialog on the
first page; the preview draws it on the other four too. Only COSMIC has the
sizes of the display. "Größe der Anzeige", the name of that group, is visible in
no picture: COSMIC draws its explanation, "Wählen Sie, wie groß alles auf dem
Bildschirm ist.", and the percentages. The 200% row is below the scroll, and a
scroll bar shows it.

## English on the German pages

None of this is in the wizard's catalog:

- Image names and descriptions, the slideshow, the terms of use and the names
  and section headings of the credits. A distribution supplies these; here they
  are made up.
- Keyboard layout names (`03`) and time zone names (`04`). On a real computer
  they come from XKB and from the zone's ID.
- The install log, and the error line "No space left on device." (`29` to `31`).

## Content past the bottom of a page

Lists, pages and logs that do not fit scroll. A fade (GNOME), a scroll bar, or
both a cut row and a scroll bar show it on the pages concerned, such as `11`,
`15`, `21` and `31`. The expanded details of the question before the install
also scroll; KDE, XFCE and Pantheon show no scroll bar there, only a cut row.

One preview page shows no such sign: **GNOME `15-account.png`**. The "Automatisch
anmelden" row is wholly below the visible part of the page, and no fade can be
made out, apparently because only the gap between two cards is under it. The
row is on the page (the English screen-reader dump has "Sign in automatically"),
and the page scrolls. The English picture of the same run looks the same, so
this does not come from the translation and is not changed here.

## For a native speaker

Not cut, so not changed: on `30-failed-move.png`, "Starten Sie den Computer neu
und wieder davon" reads awkwardly.
