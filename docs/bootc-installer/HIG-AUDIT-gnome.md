---
sidebar_position: 5
title: "GNOME frontend: HIG audit against gnome-gui-spec"
---

Scope: `bootc_installer/` (31 Blueprint files, about 11.7k lines of Python), `data/`, `flatpak/`. Audited 2026-12-14 on branch `audit/gnome-2026-12` (from `origin/dev`).

Spec: `gnome-gui-spec` main (GNOME 51, libadwaita 1.10). The ship target is the Flatpak runtime `org.gnome.Platform//50` (`flatpak/org.bootcinstaller.Installer.json:4`), which is libadwaita 1.9 and GTK 4.22. `meson.build` states no libadwaita floor. For deprecations I take 1.9 as the floor.

Read first and not flagged: `docs/DESIGN-AUDIT.md`, `docs/PARITY.md`, CLAUDE.md. That covers the product-neutral brand budget, the branding resolver, `copy` keys, the confirm-page layout, the progress clamp, and the Flatpak `--filesystem=host` / `flatpak-spawn --host` path.

Method: `scripts/lint-app.sh <worktree>` (its output covered all five frontends, since the monorepo root was passed), then the 12 categories read by hand. Severity follows the spec: critical is broken, major clearly violates the HIG, minor is polish. "Tradeoff" marks an installer-specific reason that is probably deliberate. "Judgement" marks something I did not change.

## Counts

| Severity | Open | Fixed in this branch |
|---|---|---|
| critical | 0 | 0 |
| major | 5 | 0 |
| minor | 11 | 5 |
| tradeoff (documented or probable) | 6 | - |

## Findings (open, ranked)

### Major

| # | Where | Finding | Spec | Fix sketch |
|---|---|---|---|---|
| M1 | `windows/dialog_poweroff.py:33`, `dialog_output.py:11`, `dialog_credits.py:127`, `dialog.py:22`, `defaults/disk.py:89`; `gtk/dialog-*.blp` | Seven transient modal dialogs are `Adw.Window` + `AdwHeaderBar`, not `AdwDialog`. `Adw.Window` is not deprecated, so lint cannot see it. The spec's rule is `AdwDialog` for dialogs (libadwaita 1.5, available at runtime 50), which brings bottom-sheet adaptivity, Esc to close and a focus trap. The window-style dialogs have no Esc handler. The five `Adw.AlertDialog` uses (`main_window.py:656`, `:695`, `done.py:350`) are correct. Tradeoff: the gate windows (`window_cpu/ram/unsupported`) are real top-level windows with no parent, so they stay `Adw.Window`. The five true dialogs (`PoweroffDialog`, `DialogOutput`, `CreditsWindow`, `Dialog`, `DiskConfirmModal`) could move. Judgement. | `components/dialog.md`, `reference/hig/dialogs.md` | Convert the five to `Adw.Dialog` subclasses with `content-width`/`content-height` and `dialog.present(window)`. `BootcDialog` becomes `Adw.AlertDialog`. |
| M2 | `gtk/*.blp`, 11 pages: `default-welcome.blp:9`, `default-disk.blp:45`, `default-encryption.blp:28`, `default-image.blp:30`, `default-language.blp:27`, `default-keyboard.blp:35`, `default-timezone.blp:30`, `default-users.blp:29`, `default-conn-check.blp:9`, `confirm.blp:9`, `done.blp:9`, `recovery-key.blp:10` | `ScrolledWindow > Adw.PreferencesPage`. `AdwPreferencesPage` already scrolls, so these are two nested scrollers (kinetic and scrollbar conflicts, and `default-image.blp:57` adds a third). `AdwPreferencesGroup` is also used as a generic container for a `Box` with buttons (`done.blp`, `confirm.blp`, `default-disk.blp`), a Banner, a `Label` and a SearchEntry. | `components/preferences-page.md`, `reference/anti-patterns.md` | Drop the outer `ScrolledWindow`. For free-form content use `Adw.Clamp` + `Box` (as `recovery-key.blp` and `progress.blp` do) instead of a group. Needs a screenshot check, so not changed. |
| M3 | `gtk/window.blp:11-64` and every `btn_next` in the page `.blp` files | Every page defines its own `btn_next` (an icon-only suggested button in a `Gtk.Overlay`) that is always hidden and mirrored into the header Next (`main_window.py:391-413`). It is a hidden-widget relay: the visible Next lives in the header, but the `Overlay` and `[overlay]` buttons stay in the tree (and `default-disk.blp:56` carries a hidden destructive circular Exit). Mixed Next widgets also hurt accessibility, since the focus chain and the accessible tree hold hidden duplicates. Parity: the other four frontends copy a Next at the page footer or header, so the contract (`btn_next` on every page) is GNOME-specific. | `skills/wizard-assistant/SKILL.md`, `reference/hig/navigation.md` | Move to `AdwNavigationView` or keep the carousel, and expose `next-enabled` / `next-clicked` on the page base class instead of a widget. Large; leave as a design item. |
| M4 | `gtk/default-welcome.blp:79-90`, `gtk/window.blp:34-62` | The header bar carries Back, Exit, About, Credits (users icon) and Next at once, on every page. HIG: header bar for the page's primary actions, secondary ones in a menu. DESIGN-AUDIT P3 "Header" already names this; the code was not changed. Credits is also duplicated as a flat caption button on the welcome page. | `skills/header-bar/SKILL.md`, `reference/hig/header-bars.md` | One `Gtk.MenuButton` (`open-menu-symbolic`) with `About` and `Credits`, and `Exit` stays. Drop the welcome-page Credits button or the header icon. |
| M5 | `gtk/window.blp:7`, `gtk/default-welcome.blp` (whole file) | `AdwApplicationWindow` has no breakpoint anywhere (`grep Breakpoint gtk` finds none). `default-width: 900` is fine and the lint passes min-width, but fixed `width-request`s (`progress.blp:60` 440, `:120` 160, `done.blp:99` 140) plus the `Adw.Window` gate windows at 800x600 (`window-cpu.blp:4`) have no narrow layout. Tradeoff for a live-ISO kiosk (`data/org.bootcinstaller.Installer.appdata.xml.in` requires a display of at least 768), but the spec's floor is 360 wide. | `skills/adaptive-layout/SKILL.md` | Test at 360 px. `progress.blp:60` should use `min-width` inside a clamp rather than `width-request: 440`. |

### Minor

| # | Where | Finding | Spec | Fix sketch |
|---|---|---|---|---|
| m1 | `.dim-label` at `gtk/default-welcome.blp:81`, `widget-timezone.blp:13`, `confirm.blp:78`, `progress.blp:94,104,114,205,221,244,256,282`, `widget-keyboard.blp:17`, `widget-language.blp:17`, `done.blp:36,113`, `default-timezone.blp:114`, `dialog-credits.blp:60`; Python `defaults/qr_companion.py:171,215,222,264,272`, `windows/dialog_credits.py:276` | `.dim-label` is deprecated since libadwaita 1.7. Runtime 50 is 1.9, so `.dimmed` is available. Lint downgraded it to a warning only because of lint bug S1 (see spec bugs). Not changed: the app has no declared floor, and a native run on libadwaita below 1.7 (the live ISO) would lose the dimming. | `reference/versions.md` (deprecated table), `tokens/style-classes.md` | Declare `dependency('libadwaita-1', version: '>= 1.7')` in `meson.build`, then replace with `dimmed`. |
| m2 | `gtk/done.blp:19`, `:66`, `views/done.py:228` | Title "Finished!" (exclamation, and it is not literal copy), and "Reboot Now" in the template vs "Restart now" in the code fallback vs "Restart" in the power-off dialog. GNOME uses Restart. Sentence case for a button the code sets (`Restart now`) vs Header Case "Reboot Now". | `reference/hig/writing-style.md` | Template `Restart Now`, and "Installation complete" (or the branding key). Changes msgids, so translators must follow; not changed. |
| m3 | `gtk/progress.blp:77-87` | "Installation Video Coming Soon!" and "Feel free to browse around. Rawr." are placeholder copy, shown as a card in the live install. Not a branding key. Product tone, so judgement (DESIGN-AUDIT already questions the Destiny joke on the confirm page). | `reference/hig/writing-style.md` | Remove the fallback card, or move both lines to `copy` keys. |
| m4 | `gtk/default-timezone.blp:90-98` | "Current timezone: " is a label glued to two data labels (translators cannot reorder; trailing colon and space in a msgid). | `reference/hig/i18n` | One label with `_("Current timezone: %s (%s)")`. |
| m5 | `gtk/dialog-poweroff.blp:25,40,55` and every `Image { styles ["flat"] }` suffix chevron (`default-welcome.blp:21,32,45`) | `flat` on a `GtkImage` does nothing. Navigation chevrons: use the row's `activatable` plus `go-next-symbolic` is fine, but the class is noise. `application-x-executable-symbolic` for firmware setup is a poor metaphor. | `tokens/style-classes.md` | Remove the class. Use `system-run-symbolic` or `computer-symbolic`. |
| m6 | `gtk/dialog.blp:15-21` | `BootcDialog` content is a `Label` with ad hoc margins 10/10/10/20 (off the 6/12/18/24 scale), and the title "Showing Information" is a stub. | `tokens/spacing.md` | Becomes an `AdwAlertDialog` (see M1). |
| m7 | `gtk/default-welcome.blp:75-86` | "Press Super+Alt+S to enable the screen reader" is a bare caption. DESIGN-AUDIT P3 notes it. The hint is correct but not discoverable by a screen-reader user (not announced). | `skills/accessibility/SKILL.md` | Header menu entry plus the accessible description on the first row. |
| m8 | `shortcuts`: `main.py:143` | Only Ctrl+Q exists. No `Alt+Left`/`Alt+Right` for Back/Next, no Ctrl+? shortcut dialog. Tradeoff: the carousel is not interactive and a wizard has a small surface. Back and Next are plain clicks. | `reference/hig/keyboard.md` | `Alt+Left` on `btn_back`, `Alt+Right` or `Return` default on `btn_next`; `AdwShortcutsDialog` (1.8, so available at 1.9) lists the three. |
| m9 | `gtk/widget-*.blp`, `defaults/language.py:128`, `keyboard.py:104`, `timezone.py:253` | Long lists (languages, keyboards, timezones) are `CheckButton` radio prefix rows inside a `ListBox` that has no `selection-mode`/`row-selected`, so the radio is the only selection affordance. Fine at a glance, but the whole row only works through `activatable-widget`. There is no `AdwActionRow:selectable`-style single-selection list. Tradeoff: matches GNOME Initial Setup, which uses a checkmark list. | `skills/radio-group/SKILL.md` | None needed. Optionally use `AdwComboRow` for keyboards. |
| m10 | `data/org.bootcinstaller.Installer.appdata.xml.in`, `data/org.bootcinstaller.Installer.desktop.in:5` | MetaInfo lacks `<launchable type="desktop-id">`, `<developer>`, `<url>`, `<screenshots>` (not Flathub-bound, so judgement). The desktop file lists two main categories (`System;Settings;`, which `desktop-file-validate` hints at). The AppStream check is disabled in `data/meson.build` ("icon validation fails in Flatpak CI"). | `skills/flatpak-packaging/SKILL.md` | Add `<launchable>`. `Categories=GTK;System;`. |
| m11 | `data/org.bootcinstaller.Installer.gschema.xml` | The schema is empty (no keys), yet it is installed and compiled. Dead file, kept only for `mutter-schemas`-style plumbing? No code reads `Gio.Settings`. | `skills/gsettings-backend/SKILL.md` | Remove it, or document why it stays. |

### Installer-specific tradeoffs (not defects, listed so they are not re-raised)

| # | Where | Why it is fine |
|---|---|---|
| T1 | `flatpak/org.bootcinstaller.Installer.json:10-14` `--device=all`, `--filesystem=host`, `--talk-name=org.freedesktop.Flatpak` | Lint flags it. CLAUDE.md: fisherman runs on the host through `flatpak-spawn --host pkexec`, stages in `$XDG_CACHE_HOME`, and probes disks. An installer cannot use portals for this. `--socket=fallback-x11` and wayland are correct. |
| T2 | `defaults/qr_companion.py:49` `background-color: #ffffff`, `:104` QR `#000000/#ffffff` | A QR code needs a white quiet zone in both colour schemes. Lint's colour check missed it because it only scans CSS/Blueprint (lint negative L2), but the value is correct. |
| T3 | `windows/dialog_credits.py` `_CREDITS_CSS` (letter-spacing, glow, hero-card animation, `@card_bg_color`, `@accent_color`) | Deliberate "hero card" credits page, documented as a GNOME-only extension. Uses the named colours, not hex, and `@name` syntax still works in 1.9 (the spec prefers `var(--accent-color)`; `m`-level). Do not copy to other frontends. |
| T4 | `gtk/window.blp` `deletable: false` on the gate windows; Exit asks first (`main_window.py:656-700`) | A kiosk installer must not close mid-install. `AdwAlertDialog` is used correctly: destructive response styled, `set_default_response("cancel")`, `set_close_response`. |
| T5 | `gtk/default-disk.blp:98-127` "Use Entire Disk" is a `pill suggested` button on a page that also has the header Next | DESIGN-AUDIT P1 records it. The note in the blp says it is last so every setting above is passed first. |
| T6 | `Adw.Window` gate windows (`window-cpu/ram/unsupported.blp`) at 800x600 | No parent exists at that point, so `AdwDialog` is impossible. |

### Checked and fine

- Category 1, text: ellipsis on dialog-opening items, `…` already used in `Search images…` and `Waiting for your phone…`. Window and page titles use the branding resolver. Buttons Header Case: "Use Entire Disk", "Show Log", "Try Again", "Confirm Password".
- Category 2, buttons: icon-only header buttons carry `tooltip-text` and `flat`. Header Next is `suggested-action`. Destructive Install and the confirm dialog use `destructive-action` + `pill` (`confirm.blp`, `dialog-disk-confirm.blp`). Cancel is first in the alert dialogs.
- Category 3, layout: margins are on the 6/12/18/24 scale apart from `dialog.blp` (m6), `default-timezone.blp:86-87` (10) and `default-disk.blp:79` `spacing: 10`; `lint` Window minimum size ok.
- Category 4, icons: every `-symbolic` name exists in Adwaita or ships in `data/icons`. `vanilla-installer-harddisk-symbolic` is bundled (`bootc-installer.gresource.xml:53`). The lint's 8 "unknown" icons are test fixtures and docstrings (S2). `emblem-ok-symbolic` is NOT fine on current runtimes: it exists only in adwaita-icon-theme 46 and earlier (the host used for this audit was older) and was removed upstream in 47 ("symbolic: remove emblems", 2024-11-13), so GNOME 47+ runtimes lack it. Use `object-select-symbolic` (minor, not changed: confirm on the shipped runtime).
- Category 5, shortcuts: Ctrl+Q wired to `app.quit` through the guarded close (`main.py:143,204`). See m8 for what is missing.
- Category 6, accessibility: `Adw.Avatar` shows initials from the name entry. `Picture`s set accessible properties where they carry meaning (`qr_companion.py:193`). Copy buttons have tooltips (`recovery_key.py:53`). Fixed: `btn_info`.
- Category 7, colour: no hex in Blueprint; named colours only elsewhere (T2, T3). `.error`, `.warning`, `.success` classes used for state, never colour alone (text accompanies every one).
- Category 8, dialogs: five `Adw.AlertDialog` with correct response order, destructive style and default. See M1 for the `Adw.Window` ones.
- Category 9, responsiveness: see M5.
- Category 10, CSS: only `thick-progress`, `qr-*` and `credits-*` custom classes, loaded per display at `STYLE_PROVIDER_PRIORITY_APPLICATION`. No `style-dark.css` autoload files.
- Category 11, GSettings: see m11. `glib-compile-schemas --strict` runs in meson tests.
- Category 12, i18n: `po/update-pot.py --check` is green (231 msgids after this branch). Placeholder strings (`Choice Name`, `/dev/unit`) in widget templates are overwritten at runtime. `_(f"…")` at `utils/recipe.py:206,215` is logging only: an f-string in `_()` can never match a msgid, but nothing user-facing depends on it.
- Deprecated widgets: no `AdwMessageDialog`, `AdwAboutWindow`, `AdwPreferencesWindow`, `AdwFlap`, `AdwLeaflet`, `AdwSqueezer`, `GtkDialog`, `GtkShortcutsWindow`, `GtkFileChooser*` in the GNOME frontend (the lint hits are in `frontends/xfce`, GTK 3). `AdwCarousel` and `AdwCarouselIndicatorDots` are current. The "About" action opens `AdwAboutDialog` (1.5).
- Native-ness: no tray icon, no `xdg-open` in `bootc_installer/` (the lint hit is COSMIC), no forced theme or dark-mode toggle.

## Round 2 status

| Finding | Status |
|---|---|
| M1 | fixed in 83a19e19. Poweroff, Log, Credits and disk-confirm are `Adw.Dialog`; `BootcDialog` is an `Adw.AlertDialog`. The gate windows stay `Adw.Window` (T6). Not rendered: no compositor here. |
| m1 | fixed in 9850b875. `dimmed` everywhere, meson warns below libadwaita 1.7. Runtime 50 is libadwaita 1.9. |
| emblem-ok-symbolic (category 4) | fixed in the third commit of this branch. |
| M5 | deferred: a breakpoint needs a render at 360 px, which this round could not do. |
| M2, M3, M4 | deferred: layout redesign, needs screenshots. |

## Fixed in the first branch (one commit per category)

1. `fix(hig): text`: `Continue...` and `Power Off...` run at once, so no ellipsis. The new msgids reuse the existing `Continue` / `Power Off` translations. Product-neutral wording: the image-page subtitle said "BootcOS" and the AppStream summary and description said "TunaOS", against the CLAUDE.md branding rule (the unit test `test_frontend_sources_name_no_product.py` only reads `*.py`; see spec-adjacent note N1).
2. `fix(hig): i18n and a11y`: translatable "Not Enough RAM", "Not Enough CPU Cores", "Cannot Install", "Check Again", "Recipe Images", the Credits fallbacks; `tooltip-text` on the yes/no page info button. `po/bootc-installer.pot` regenerated, `po/*.po` untouched (translators merge separately).

Tests: `ruff` clean, `po/update-pot.py --check` clean, the changed Blueprint files compile with `blueprint-compiler`, `xmllint` on the metainfo clean. `python3 shared/ci/frontend_tests.py gnome`: 2033 unit tests pass, 11 fail, all for environment reasons (the `fisherman/` submodule is not checked out in this worktree, plus two tests that need a non-group-writable tmp dir). `gnome:configure`, `gnome:compile` and the `ui` suite were skipped or failed on the same missing `fisherman/data/images.json`, so the UI tests did not run. Screenshots not updated, as asked.

## Spec bugs (feed back into gnome-gui-spec)

| # | Script | Problem |
|---|---|---|
| S1 | `scripts/lint-app.sh` `detect_adw_minor` (lines 117-133) | False negative. `grep -rlE '"finish-args"' ... \| head -1` takes the first matching manifest in the tree. In a monorepo that is a KDE, COSMIC or XFCE manifest (runtime 6.x, `org.freedesktop.Platform`), so nothing is detected and the `.dim-label` hits in this app, whose own manifest says `runtime-version "50"`, stay a warning. It should prefer manifests with `"runtime": "org.gnome.Platform"` and take the minimum runtime across them. |
| S2 | `scripts/check-icons.sh` | False positives: scans `tests/` and docstrings (`icon-name-symbolic` in a comment, `star-symbolic` in a unit test, `bluefin-symbolic`), Exclude `tests/` and comments. (Correction: the check was right to report `emblem-ok-symbolic`; it was removed from adwaita-icon-theme 47 and is a real finding.) |
| S3 | `scripts/lint-app.sh` Ellipsis | False positives: flags `...` in Python log messages, docstrings and comments (7 of 10 hits). Only `_("...")` and `.blp`/`.ui` label strings matter. It also cannot tell an immediate action ("Continue...") from one needing input, which is the real HIG rule. |
| S4 | `scripts/lint-app.sh` Deprecated widgets | False negative: modal `Adw.Window` / `Adw.ApplicationWindow` subclasses used as dialogs are not reported (M1). A "dialog-like `Adw.Window` with `modal: true`" check would catch them. |
| S5 | `scripts/lint-app.sh` Hardcoded colours | False negative: hex and `rgba()` inside CSS strings in Python (`qr_companion.py:49`, `phone_companion.py`) are not scanned. Also does not note that `@named_color` is the older spelling. |
| S6 | `scripts/lint-app.sh` scope | Scans the whole tree. Run at a monorepo root it reports other toolkits' frontends (xfce `Gtk.Dialog`, KDE/COSMIC Flatpaks) as if they were this app's. Needs an optional path scope argument, or `frontends/` excluded by default. |
| S7 | `scripts/lint-app.sh` | No check for `ScrolledWindow` wrapping `AdwPreferencesPage` (M2), a hidden-duplicate button relay (M3), or an empty gschema (m11). |
| S8 | `reference/versions.md` / `skills/hig-audit/SKILL.md` | The rubric says `.dim-label` is a violation only at 1.7+, but gives no way to decide the floor for an app that also runs natively. Add the rule: if the Flatpak runtime is the only distribution, the runtime sets the floor. |

N1 (repo, not spec): `tests/unit/test_frontend_sources_name_no_product.py` reads only `.py` under `bootc_installer/`. It missed `BootcOS` (not in `PRODUCTS`) and `TunaOS` in `data/*.appdata.xml.in` and the Blueprint files. Extending the glob to `.blp` and `.in` is a follow-up (not done here, to keep the change to the audit).
