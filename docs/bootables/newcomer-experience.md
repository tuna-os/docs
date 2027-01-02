---
sidebar_position: 4
title: "Bootables newcomer experience: design doc"
---

Status: approved in direction by James 2026-12-17; the first phase shipped
in PR 45 the same day. This document describes where bootables.org should
go. Remaining work is tracked in the issues linked throughout.

## 1. Audience and ambition

**Audience: total newcomers to Linux.** Explicitly not experienced Linux
users (James, 2026-12-17). The person we design for has a Windows (or Mac)
computer, has heard Linux might be worth trying, and has never installed an
operating system. They do not know what a terminal is, and we must not make
them learn before they can succeed.

**Ambition: the most user-friendly place to try Linux.** Bootables is a
one-stop shop: browse desktops, see what they look like, grab the install
path, and follow links to each desktop's own website. The catalog already
does the browsing part well — 72 desktop images across 13 families,
screenshots, plain-English one-liners, honest experimental/pre-alpha labels,
and a signing/trust story ("signed by the people who build them", re-checked
nightly) explained in human language. Search and filters work, state lives
in shareable URLs, and the site behaves properly on a phone.

What is missing is the newcomer layer: the site explains everything except
the thing it is. This doc is about adding that layer without taking anything
away from experienced visitors.

## 2. Principles

1. **The newcomer is the default reader.** Every page is written for them
   first. Technical detail moves down or behind disclosure; it is not
   deleted.
2. **No load-bearing jargon.** A word the visitor must understand to take
   the next step must be a word they already know. `bootc`, "Atomic",
   `bootc switch`, "image", and "signature" fail that test today.
3. **Answer the fear questions before the feature questions.** Will this
   erase my files? Can I go back? What if my Wi-Fi doesn't work? That is
   what stops newcomers, not finding a desktop they like.
4. **One obvious path.** At each step there is one primary action, sized
   and labeled like it. Alternatives exist, visibly secondary.
5. **Pick for people, then let them override.** Defaults and recommendations
   beat menus of unexplained options. Choice is preserved; paralysis is not.
6. **First impressions are boring on purpose.** The front door shows the
   most reliable, works-on-anything desktops. Experimental work is labeled
   and reachable, never the lead.
7. **Honesty is a feature.** Pre-alpha labels, named signers, and "no
   official installer yet" already build trust. Keep that register; extend
   it to platform limits and install consequences.

## 3. Front-page framing and copy direction (#39)

Today's headline — "Bootable systems, signed by the people who build them"
— and subhead — "A public catalog of bootc images…" — assume context the
target visitor does not have.

Direction:

- Headline in outcome language, e.g. around *trying a new desktop on your
  computer, safely*, with the signing story as the supporting line rather
  than the lead. (Exact copy is an implementation detail; the test is
  comprehension, not cleverness.)
- The word "bootc" leaves the headline and subhead. It appears lower, once,
  defined in a sentence: roughly, these desktops are delivered and updated
  like apps, as one signed package, so updates are atomic and reversible.
  The catalog remains a bootc catalog; the visitor just doesn't need the
  word to start.
- A short "Trying Linux for the first time?" entry point above the catalog,
  leading to the reassurance page (§7).
- The catalog grid stays where it is for returning visitors; newcomers get
  the guided on-ramp first, browsers scroll.

Acceptance bar: a first-time visitor can say, after ten seconds, what this
site offers, whether it replaces what they have, and what their first click
should be — without searching any term off-site.

## 4. Featured curation (#40)

The featured carousel previously led with Apollo (since removed, #26), with
Dakota and T2-Atomic marked Experimental, while
mature desktops such as Bazzite and Bluefin are not featured. Selection in
`site/app.js` (`featuredArea`) is mechanical — screenshots, Escape-Hatch
openable, one per family — with no maturity filter and no published
criteria.

Direction:

- **Maturity gate:** pre-alpha/experimental images are ineligible for
  featuring by default. An override must be explicit and documented, not
  emergent from sort order.
- **Newcomer-success bias:** prefer desktops that install with Escape Hatch
  (no USB), cover common hardware, and are actively maintained.
- **Published criteria:** a short "How featuring works" note in the repo
  (and a line on the site), so listing authors know the bar and the
  selection stops looking arbitrary.
- Related, not blocking: #26 (Apollo) and #27 (Zirconium) were removed at the
  owners' request. The maturity gate is correct either way.

## 5. Guided variant choice (#41)

Bazzite alone has 10 variants — NVIDIA Open vs Legacy, Developer, GNOME,
GDX, LTS — with the terms unexplained and no marked default. Sibling cards
(secureblue ×4, wayblue ×6) share near-identical descriptions, so the
catalog cannot help a visitor choose between them.

Direction:

- **One recommended variant** per product, marked "Start here" with a
  one-line why. This likely needs a small optional listing-format addition
  (recommended flag and/or a short variant note in `image.yml` plus schema)
  that must not break existing listings.
- **Plain questions for hardware forks**, e.g. "Do you have an NVIDIA
  graphics card?" → the right variant, with "I'm not sure" landing on the
  safe default. Where a question is impractical, a one-sentence gloss per
  term (Open vs Legacy, Developer, GDX, LTS, handheld) at the point of
  choice.
- **Differentiated sibling descriptions:** every card answers "what changes
  if I pick this one?" in its one-liner. Start with secureblue and wayblue;
  add a listing check or review guideline so new siblings arrive
  differentiated.
- Out of scope: removing variants, changing what projects publish, or a
  hardware-detection engine. Questions plus a marked default are v1.

## 6. Escape-Hatch-first install journey (#42)

Escape Hatch is the newcomer superpower: install from Windows with no USB
stick. Detail pages currently present it as one of three equal routes next
to `sudo bootc switch …` and `podman pull …<digest>`, which assume a
terminal and (for `bootc switch`) an already-bootc system, and never
mention the reboot.

Direction:

- **Primary path:** Escape Hatch first, largest, with plain-language steps:
  what will happen, what to check, when the computer restarts, and that
  nothing changes until they confirm in the app.
- **Demoted CLI routes** under a disclosure labeled for their audience,
  e.g. "Already running Linux?", each stating prerequisites (existing
  bootc system, terminal, reboot) before the copy button.
- **Consistent platform copy.** Verified 2026-12-17: the no-USB move is
  Windows/Linux (`migratePlatforms: linux, windows`); macOS is USB-installer
  only, and Escape Hatch for Mac cannot open Bootables listings yet
  (`site/app.js`). The homepage already says this precisely; detail-page
  download copy ("for Windows, macOS or Linux" next to install actions)
  must not imply macOS can do the no-USB move.
- **No-Escape-Hatch images** say so plainly and point newcomers to a
  similar image that has the guided path, instead of showing only CLI
  commands. (An honest "No official installer yet" is the
  right tone; add the signpost.)

## 7. Reassurance / FAQ layer (#39)

A "Trying Linux for the first time?" page answering, in plain language and
in fear order:

1. What is this? What am I actually installing?
2. Does it replace Windows/macOS? Can both live on one computer?
3. Will I lose my files? What should I back up first?
4. Can I try it without committing? What does "try" mean here?
5. How do I go back if I don't like it?
6. Do I need a USB stick? (No-USB via Escape Hatch on Windows/Linux; USB
   route explained for macOS and others.)
7. Will my Wi-Fi, printer, games, and apps work? What usually doesn't?
8. What happens during install, step by step, including restarts and how
   long it takes?
9. Who made this desktop, and why should I trust it? (The signing story,
   in one paragraph, linking to "How signing works".)
10. Where do I get help? (Link to each desktop's own website/community —
    Bootables is the front door, projects own support.)

Each answer: short, concrete, no undefined jargon, honest about limits.
Where the true answer is "it depends on the desktop", say so and link to
the project's site rather than overpromising centrally.

## 8. Jargon policy

- **Banned from newcomer-facing headlines/buttons:** bootc, Atomic, ostree,
  image (as a noun for a desktop), switch, digest, cosign/Rekor/Fulcio.
- **Allowed with a one-sentence definition at first use:** desktop
  environment names (GNOME, KDE Plasma — gloss as "what the desktop looks
  like"), signature/signing (gloss via the trust story), variant.
- **Fine anywhere below the fold / behind disclosure:** the full technical
  vocabulary, `catalog.json`, signer metadata, CLI routes. Experienced
  users lose nothing; they scroll one screen further.
- Listing authors get the same guidance in `CONTRIBUTING.md` for their
  one-liners: describe the experience, not the stack. ("A gaming desktop
  with Steam and game-ready drivers out of the box" is the model.)

## 9. Catalog and detail-page changes

- Cards: keep screenshot, name, one-liner, Desktop · Base metadata, and
  experimental badges. Add the "Start here" variant signal (§5) and make
  sibling one-liners differentiate. Keep install commands off cards — that
  safety choice is correct.
- Detail pages: keep breadcrumb, screenshot gallery, metadata table,
  "Signature verified" badge naming the signer, sibling pills, and the
  report-a-problem link. Reorder install section per §6; add a short
  "Before you install" reassurance block linking to §7; gloss variant
  terms in place.
- Servers/base images stay a separate page (initial-letter tiles are
  appropriate there); newcomers should never land there by accident, so
  nav labeling should keep it clearly secondary.
- Minor UX fixes are tracked separately in #43 (0-result search keeping
  the carousel visible, unlabeled Escape Hatch filter toggle, desktop-only
  stats labeled "images", family anchor under the sticky filter bar,
  digest command overflow, mobile thumbnail/pill/catalog depth).

## 10. Mobile

Many newcomers will first meet Bootables on a phone, even if they install
from a computer. Current mobile layout is sound (hamburger, single-column
cards, sticky filter bar, large tap targets). Improvements (#43): reach
actual desktops sooner (featured + headline currently push the catalog far
down), larger card thumbnails, variant pills that don't wrap into tall
stacks, and code blocks that contain long digest commands. The install
journey copy should acknowledge the phone→computer handoff ("open this
page on the computer you want to change") where relevant.

## 11. Metrics of success

Honest, newcomer-shaped measures — not vanity counts:

- **Comprehension:** a handful of real newcomers can explain, after one
  visit, what Bootables offers and what installing would do to their
  computer. (Manual, small-n, repeated after major copy changes.)
- **Funnel:** visits → desktop detail view → Escape Hatch download/install
  click, split by platform. Watch where newcomers drop.
- **Success proxy:** Escape Hatch installs started from Bootables links
  that complete, where Escape Hatch can report that in aggregate.
- **Confusion signals:** "Report a problem" issues and project-site
  referrals that trace back to unclear Bootables copy; variant-term
  searches leaving the site.
- **Catalog health (existing):** listings passing nightly signature checks,
  share installable via Escape Hatch — reported with precise labels (§9).

No tracking that a newcomer would be surprised by; aggregate counts only,
consistent with the site's current static, no-account shape.

## 12. Phased rollout

1. **Copy and curation (no format changes):** front-page framing, FAQ page
   (#39); featured maturity gate + published criteria (#40); platform-copy
   consistency and install-route hierarchy (#42); minor UX checklist (#43).
2. **Guided choice:** recommended-variant flag in the listing format,
   sibling description cleanup, plain-question variant picker (#41).
3. **Journey polish:** before-you-install blocks, phone→computer handoff,
   metrics instrumentation per §11, comprehension re-test with newcomers.
4. **Later, only if the funnel says so:** richer recommendation (hardware
   questions beyond GPU), try-before-install experiences, localization.

Each phase ships independently; nothing above requires a flag day or a
catalog format break.

## 13. Open questions for James

1. Featured set: which desktops are the "boring, works-on-anything" leads
   beyond Bazzite/Bluefin, and who curates as listings change?
2. Dual-boot / keep-Windows story: what exactly can we promise per desktop,
   and who verifies it? The FAQ must not overpromise centrally.
3. "Try safely" — is there a live/try mode story for any featured desktop,
   or is Escape Hatch's check-every-step install the safety story?
4. Recommended-variant data: listing-author declared, or Bootables-curated
   override when authors don't declare?
5. Metrics: is aggregate Escape Hatch completion reporting available, and
   what (if any) analytics is acceptable on a static, no-account site?
6. Support boundary wording: how strongly do we route help to project
   sites vs a Bootables-level "start here" help page?

## 14. Issue map

- #39 — Newcomer framing: plain-language front page + "Trying Linux for
  the first time?" reassurance page (§3, §7, §8)
- #40 — Feature mature, reliable desktops; explain curation (§4)
- #41 — Guided variant choice; differentiated siblings (§5)
- #42 — Escape Hatch primary; demote CLI routes; macOS copy (§6)
- #43 — Minor UX fixes checklist (§9, §10)
- Related: #26 (Apollo) and #27 (Zirconium) were removed at the owners' request

## 15. Screenshot review of the before-you-switch page (2026-12-31, #149)

Reviewed: the `browser-shots` captures of `site/switch.html` from run
53052654226 (head f357293). All 18 `switch-*.png` images were opened:

| System | Desktop | Phone | Print |
| --- | --- | --- | --- |
| Windows | parts 1-2 | parts 1-3 | parts 1-2 |
| Mac | part 1 | parts 1-2 | part 1 |
| Linux | parts 1-2 | parts 1-3 | parts 1-2 |

**Fixed:** in all three backup checklists, on all three views, wrapped lines
ran back under the checkbox and the items had no space between them, so it was
hard to see where one ended (worst on a phone). The text now stays beside its
box. `tests/test_browser_switch.py` checks this. The fix was looked at in
WebKitGTK, not in a new Chrome capture.

**Seen and left:**

- On desktop and in print, each system's heading and introduction start further
  left than the lists under them.
- Links in ordinary paragraphs (not in lists) are marked by colour only, so
  they are hard to spot on a black-and-white printout. They point to proof; no
  go-back step needs one to be followed.
- On a Mac, going back relies on Apple's recovery steps, which the page tells
  you to look up and print. It gives no address for them.

**Not checked:** the captures are not split into paper pages, so a heading left
at the bottom of a printed page would not show. The dark theme was not
captured.

**Still unmet:** the newcomer test (tuna-os/escape-hatch#1135) has not been
run, so #149's criterion that test participants can say what happens to their
files and how to go back is not met.
