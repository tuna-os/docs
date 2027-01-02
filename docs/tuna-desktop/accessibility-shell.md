---
sidebar_position: 6
title: "GTK accessibility preferences"
---

The GTK shell consumes `org.gnome.desktop.a11y always-show-universal-access-status` live. Its accessibility indicator appears when requested or when any menu feature is enabled, matching [GNOME Shell 51's indicator](https://github.com/GNOME/gnome-shell/blob/51.0/js/ui/status/accessibility.js). The ten rows follow the reference order: High Contrast, Zoom, Large Text, Screen Reader, Screen Keyboard, Visual Alerts, Sticky Keys, Slow Keys, Bounce Keys, Mouse Keys. Tuna appends an eleventh row, Color Filter (`org.tuna.shell.color-filter enabled`, [color-filters.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/color-filters.md)), a Tuna extension beyond GNOME 51. Boolean rows bind their GNOME settings bidirectionally; Large Text uses factor 1.25 when enabled and resets the schema default when disabled. Accessibility Settings launches `gnome-control-center universal-access`.

This implements menu settings and visibility. It does not implement AccessX, or compositor visual alerts. Those remain separately recorded capability gaps; a toggle state alone proves no functional assistive feature. Screen Reader (also Super+Alt+S) starts the distribution Orca in a hardware session, or in a nested one started with `--screen-reader`; what Orca says on the shell is gated by `scripts/tuna-orca-speech-proof` (P-A11Y-06).

The Orca search proof waits for each character's actual speech-dispatcher
utterance before sending the next character, then checks the complete ordered
`s p e e c h` sequence. This tests character echo rather than typing speed:
Orca cancels pending speech on each keypress, so a fixed input delay can drop
letters when the speech sink is busy.

## Accessibility before the first account (#1442)

GNOME Initial Setup runs before any user account exists. GNOME Shell's
`initial-setup` mode keeps a panel with the accessibility indicator. Thus a
person who needs the screen reader can start it before they make their
account. In Tuna Desktop, `tuna-compositor --initial-setup` supervises
`tuna-greeter` as that panel ([greeter.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/greeter.md#gnome-initial-setup-1430-1442)).
The panel shows the login screen's menu of the same ten toggles, with the
same effects.

Super+Alt+S starts and stops the compositor's Orca there and at the login
screen. The panel has no Accessibility Settings row, because that mode does
not allow settings. The Screen Keyboard toggle sets its key, but the session
keyboard does not show in that session yet. `scripts/tuna-initial-setup-proof`
gates the menu, the key and Orca's speech (G-INITIAL-SETUP-A11Y,
G-INITIAL-SETUP-ORCA, P-LK-03).

## Screen reader keys while locked (#936)

The owned screen reader remains the user's trusted AT while locked. Its
KeyboardMonitor receives complete key presses and releases, including the
password's keysym, Unicode character, physical keycode and keyboard modifier
state. There is no password redaction and no restriction to keys whose focused
surface is the lock prompt. Its watches and grabs, including Orca-modifier
commands and `GrabKeyboard`, remain effective across lock/unlock. This is not
permission to send input to an ordinary session client: the separate lock
surface route and post-unlock held-key quarantine enforce that boundary.

This follows the **51.1 source**, not an inference from a Tuna speech result:

- [Mutter's `meta_a11y_manager_notify_clients`](https://github.com/GNOME/mutter/blob/9134e3a5869ce232bf95b77519005865747ba603/src/backends/meta-a11y-manager.c#L617-L681)
  never checks lock state, password purpose or focus. `WatchKeyboard` watches
  every key; without it, a grab match is also watched. The only content mask
  removes Clutter's five mouse-button modifier bits; keyboard modifiers,
  keysym, Unicode and keycode remain intact. `notify_client` unicasts
  `(buuuq)` to that grabber's unique bus name. Grabs consume matching presses
  and their releases; custom modifiers grab chords, with the native
  accessibility modifier double-press exception. Lock does not clear grabs
  or synthesize modifier releases.
- [`events.c`](https://github.com/GNOME/mutter/blob/9134e3a5869ce232bf95b77519005865747ba603/src/core/events.c#L148-L167)
  calls it before WM shortcuts, Wayland text input and the stage-grab routing.
  The preconditions are that captured input has not already consumed the
  event and the focused window does not inhibit shortcuts, not lock-prompt
  focus. A consumed AT grab stops routing before the screen shield too.
- [GNOME Shell's screen shield](https://github.com/GNOME/gnome-shell/blob/33da06854e229c256afd5872fedd83c28cbfa176/js/ui/screenShield.js#L199-L205)
  takes a `LOCK_SCREEN` modal stage grab; [`pushModal`](https://github.com/GNOME/gnome-shell/blob/33da06854e229c256afd5872fedd83c28cbfa176/js/ui/main.js#L695-L736)
  sets Clutter focus. Neither unregisters the keyboard watcher nor sanitizes
  its events. Mutter's [access checker](https://github.com/GNOME/mutter/blob/9134e3a5869ce232bf95b77519005865747ba603/src/backends/meta-a11y-manager.c#L409-L411)
  admits the owner of `org.gnome.Orca.KeyboardMonitor` (apart from its explicit
  unsafe/debug modes).

Tuna keeps its stricter admission: the same-UID unreaped compositor-owned Orca
PID must own the monitor name, and signals target its admitted unique bus
owner only. Owner loss, replacement and child revocation still invalidate
queued delivery; overflow still fails closed and reliably resets disclosed
custom modifiers. Lock itself is no longer a transport reset. The AT can
read these secrets because it is the user's own trusted screen reader,
exactly as in Mutter; they are not broadcast to other bus listeners, logged,
or delivered to session surfaces.

`org.freedesktop.a11y.PointerLocator` (mouse review) admits the same owner.
While locked, `QueryPointer` describes the lock surface or nothing, never a
session window beneath it.

### Unlock focus and held-key quarantine (#939)

The authoritative compositor unlock transition calls
`WindowManager::unlock_input` once to hand keyboard focus back to the actual
session keyboard owner. The handoff uses the normal focus policy without
raising a window: overview, exclusive layer surfaces and popup grabs retain
their priority over the ordinary focused window. It does not wait for a later
pointer motion or ordinary key to repair seat focus.

Every seat key physically held at that transition is quarantined from ordinary
session input until its genuine release. Quarantined keys are removed from the
forwarded pressed-key set before focus is restored, so the new owner's keyboard
enter cannot disclose lock-held keys. Physical pressed state and XKB state are
preserved; unlock does not invent releases or reset held modifiers. Repeated
presses and the eventual release cannot reach session clients or trigger
ordinary session shortcuts. A subsequent fresh press is eligible for normal
routing again.

Trusted AT interception remains first, before ordinary-session quarantine
filtering, including runtime repeat/release filtering. The admitted screen
reader therefore receives genuine lock keys and genuine held-key releases,
even when the session must suppress those events. This quarantine is not an
AT transport reset or a change to the GNOME 51.1 trust policy described above.
These are routing requirements, not an additional test or CI receipt.

`G-ORCA-SPEECH-LOCK-DBUS` locks after Escape through `ScreenSaver.Lock`;
`G-ORCA-SPEECH-LOCK-SUPER-L` uses the ordinary complete chord. Each requires
exactly one spoken bullet per typed character, no plaintext character or word,
and a real PAM unlock. `G-ORCA-SPEECH-LOCK` requires both. This removes the
old dependence on Orca's last pre-lock key. Search and password echo are
acknowledged per character rather than paced by a fixed sleep: Orca cancels
pending speech on every press, so a busy speech-dispatcher can legitimately
discard earlier utterances before its logging synthesizer runs (the search
flake in CI run 41148163143). The ordered echo and exact bullet-count
assertions are retained; the next key waits for actual speech, never a retry.
The native VM privacy gate now checks that the same trusted AT hears lock
keys while the ordinary client hears neither password input nor an
AT-grabbed key's post-unlock release; `V-NORMAL-INPUT-FAIL-CLOSED` is unchanged.

Local cancellation reproduction (Ubuntu 26.04, Orca 50.3): adding a 400 ms
delay only to the real speech-dispatcher logging synthesizer reproduces the
CI symptom with the original 150 ms typing pace: the search gate hears only
`h`. With the same sink delay and unchanged ordered assertion, per-character
acknowledgment hears all six letters and reaches Speech Probe. The normal
full speech proof also passes both lock variants, nine bullets each. These
are real Orca/speech-dispatcher runs, not a substituted event/speech source.

## Screen magnifier (#349)

The shell mirrors `screen-magnifier-enabled` and every `org.gnome.desktop.a11y.magnifier` key into the session snapshot `$XDG_RUNTIME_DIR/tuna-magnifier.json` (see the `tuna-magnifier` crate), now and on every change. Super+Alt+8 (toggle, autorepeat ignored) and Super+Alt+=/- (factor plus/minus one, rounded) are media-keys schema keys: in the session gsd-media-keys handles them and flips the same settings; without it (the nested preview) the shell binds them itself. Key defaults and ranges match [gsettings-desktop-schemas 51.0](https://github.com/GNOME/gsettings-desktop-schemas/blob/51.0/schemas/org.gnome.desktop.a11y.magnifier.gschema.xml.in).

The compositor draws [gnome-shell 51.0's ZoomRegion](https://github.com/GNOME/gnome-shell/blob/51.0/js/ui/magnifier.js) as a live render transform on every output frame (`crates/compositor/src/magnifier.rs`): the scene renders offscreen, the zoom region composes the system background, the region of interest, the cross-hairs and the pointer sprite magnified at scale x factor, and the output frame shows it through the Clutter/Shell color effects (desaturate, brightness/contrast, invert lightness) with the accent border and the system pointer outside a half-screen region. Screenshots and screen casts read back the same passes, without the pointer sprite. Tracking follows magnifier.js: `_setViewPort` rounding, centered/proportional/push modes, edge clamping unless `scroll-at-edges`, lens mode, the 1 s pointer rest before caret and focus moves, and 100 ms animated scrolls and factor changes. Focus and caret come from AT-SPI events of the focused widget in the active window (`crates/compositor/src/focus_caret.rs`); the lock screen magnifies too, and while locked only the lock surface's own events steer it, so its frame holds nothing but the lock UI.

Ahead of GNOME (#1727, gnome-shell!4353), off by default: with `org.tuna.shell.magnifier scroll-zoom` on and the magnifier on, a vertical scroll with Super and Shift held (more may be held) zooms instead of reaching the application. Each wheel detent multiplies the factor by 1.125 and each touchpad scroll unit (10 px) by 1.025, never below 1 or above 32. The compositor applies the factor at once and writes it to `$XDG_RUNTIME_DIR/tuna-magnifier-zoom.json`, the reverse of the snapshot file. The shell stores it in `mag-factor`, so GNOME Settings follows, and republishes the snapshot. Until the snapshot agrees (at most 2 s) the compositor keeps its own factor, so a stale snapshot never jumps the zoom back. No control-channel change. Proof: `scripts/tuna-magnifier-scroll-proof`.

Proof (`scripts/tuna-magnifier-proof`, nested winit session): M-OFF..M-TRACK and M-DISABLE read shell screenshot captures; M-FOCUS runs a libadwaita window with `GTK_A11Y=none` to prove the window-centre fallback, M-ATSPI-FOCUS moves GTK focus between an entry and a button and requires the view centered on each widget. The live gates read x11grab frames of the nested window, which include the magnified sprite: M-LIVE (factor 2 doubles a known two-colour widget around the pointer), M-CLICK (clicks under the magnified sprite land on the widget it shows), M-KEYS (Super+Alt+8, Super+Alt+=/-), M-CURSOR (sprite footprint doubles), M-INVERT, M-SATURATION, M-BRIGHTNESS and M-CONTRAST (each color effect alone, the last two with a different value per channel, against the colors mutter's shaders give), M-CROSSHAIRS, M-HALF (left half zoomed, right half unmagnified), M-CARET (with only caret tracking on, the view centers on the caret of a GTK 3 client as it types and presses Home and Right; GTK 3 because GTK 4.14, the CI host's, does not answer AT-SPI's `GetCharacterExtents`) and M-LOCK (the magnified locked frame contains no window pixels).

Accepted differences from GNOME 51: touch points are mapped back through the zoom so a tap lands on what is shown under the finger (GNOME leaves touch unmapped); applications without AT-SPI fall back to the text-input caret rectangle and the focused window's centre; each monitor gets its own zoom region instead of GNOME's single region spanning the stage; focus inside shell popovers is not tracked. D-MAGNIFIER-MULTI (`scripts/tuna-drm-dual`, #1201) proves the per-monitor regions on the DRM backend with one output at scale 1 and one at scale 2: region geometry from the compositor state, and a marker window's magnified rectangle in a capture of each output, in both directions. Its outputs are two vkms connectors; it does not read physical panels or scanout pixels.

`org.gnome.desktop.a11y.interface keyboard-focus-visible-timeout` controls focus indication in shell GTK windows. Positive values are seconds, zero keeps keyboard focus visible, and negative uses the toolkit default. [GTK 4.23.3's window implementation](https://github.com/GNOME/gtk/blob/4.23.3/gtk/gtkwindow.c) supports the corresponding toolkit property. When that property is absent, a weak-window policy refreshes the old fixed timeout until the requested duration expires, preserves pointer-driven clearing, and observes newly created windows. The old [GTK 4.14.5 default](https://github.com/GNOME/gtk/blob/4.14.5/gtk/gtkwindow.c) is three seconds. Missing schemas/keys remain safe on older hosts. The shell policy does not change external applications' toolkit settings.

## Focused proof

`scripts/tuna-gtk-accessibility-proof GTK_TEST_EXECUTABLE SOURCE_COMMIT ARTIFACT_DIRECTORY` runs the ignored `accessibility::tests::live_menu_and_focus_settings` test using actual GTK widgets, settings callbacks, and timers. Each run owns a mode 0700 runtime directory, private session and accessibility buses, a free Xvfb display, and memory settings, and records binary/source identity plus GTK version. A persistent guard queries the private bus for its daemon and registry processes, retains pidfds before the test starts, and verifies their exit before the runtime directory is removed. Query failure refuses proof. The test ends with `hidden_toplevels_take_no_visible_ones_place`, which reads GTK's AT-SPI cache reply and requires that no hidden window is listed in a visible one's place (#3898). The dedicated focus schema fixture allows older hosts to exercise the new key without changing installed schemas or the user's settings.

Scope: source GTK widget behavior on the recorded host. Nested shell pixels from real keys and the restart case are covered by the journey gates in the next section. On the installed image, V-A11Y-CLIENT and V-A11Y-RESTART ([vm-lifecycle.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/vm-lifecycle.md)) cover GTK4 and GTK3 clients of the animation preference and the accessibility menu across a shell restart, and V-A11Y-FOCUS covers the focus timeout through GTK's native property. Paired GNOME behavior is only partly qualified: the comparison has a main run with no FAIL, but GNOME's motion is unmeasured ([below](#focus-indication-and-the-accessibility-menu-in-the-running-shell-351)). Qt clients are untested; the GTK3 client meets the requirement for a second toolkit. Pure policy tests and this focused source proof alone do not close P-A11Y-05.

The wrapper emits `G-A11Y-PREFS pass` in `assertions.txt` only after the actual widget receipt, retained pidfds, verified registry/bus/launcher/Xvfb exits, and removed runtime directory all succeed. It clears previous receipts and assertions before starting. CI runs this proof explicitly; listing an ignored Cargo test is insufficient evidence that it ran.

### Local receipt (2026-10-10)

Exact implementation source `88aa154950603ca5d60efc0d678b5a349c557fcc` was compiled after a workspace package clean under the shared build-and-freeze guard, with one build job and development/test debug info disabled. The frozen test executable is `/tmp/tuna-v1-a11y-qualified-binaries/gtk-tests`, SHA256 `d4885c49ee1e61e0e9f938622af45aab276a977a64f71e2c0b6b799af1827cf7`.

- All nonignored GTK unit tests: **122 passed**, two graphical tests deliberately ignored by this invocation. Log: `/tmp/tuna-v1-a11y-qualified-unit-tests.log`.
- Actual graphical accessibility test: **1 passed** in 18.82 seconds. Artifacts: `/tmp/tuna-v1-a11y-proof-qualified`. Checks include each available boolean row's setting-to-widget and widget-to-setting directions, indicator visibility, ten-row structure, Large Text reset/1.25, one-second/default/forever focus, existing visible windows, inherited transient visibility, and pointer-style focus clearing.
- Strict GTK lint: `cargo clippy -p tuna-shell-gtk --all-targets -- -D warnings` passed. Log: `/tmp/tuna-v1-a11y-clippy.log`.
- Shellcheck, shell syntax, Rust formatting, and the 428-key settings inventory check passed.

The manifest records host GTK **4.14.5**, private display/session/accessibility bus identities and mode 0700 runtime. `owned-accessibility.json` confirms retained pidfds and verified exit for the private registry and bus daemon; the runtime directory was removed. The newer native GTK property branch is source-reviewed and compiled but was not exercised on this host (V-A11Y-FOCUS now covers it on the installed image). The remaining qualification scope above applies; this is a partial P-A11Y-05 receipt.

## Runa's dialogs at large text (#351)

`runa/src/tests/large_text.rs`, part of Runa's `cargo test`, draws Runa's dialogs on a 1920x1080 screen with long content at text scales 1 and 1.5, and sets the look back to the default after each. The share cards' and the set-aside welcome window's tests are beside their code (`share_prompt.rs`, `welcome.rs`). These are headless widget tests, not captures of a running session.

Checked: end-session (busy applications, other users, updates and low battery, with and without the boot menu), held files, uninstall (with the choice about app data), display change, permission, keyboard aid, a portal's question (with choices, and with buttons side by side and stacked), the stuck-window warning, Run a Command (with and without an error), the polkit, keyring, Wi-Fi password, VPN password, mount password and busy-volume prompts, the audio device dialog (two and three devices), the Matrix setup prompts (recovery key with and without an error, publish, published, unavailable and no account), the cloud drive share confirmation of a new share and of a change, the link offer and the warning, the layout tour's offer (also of one part of the whole tour), step with a skippable part and final card (Mosaic's), the welcome dialog and the window it becomes, and the lock screen's password question, a parent's approval over it and its end-session dialog.

For each, the text grows, the card stays on the screen, and every label is inside the card and neither cut nor wider or higher than its box. The tour's card is checked against its surface, which fits the screen, and the set-aside welcome card against its window. A password or PIM field's label, drawn as its placeholder, is measured on one line: it is no wider than the input and no higher than the entry box around it. The input of every text field, Run a Command's included, is inside its entry box. Content of a scrolled list or scrolled middle may go on above and below; the answer buttons are outside it and in sight. The lock screen's question is all in a scroller, and there nothing is clipped.

Five more kinds of surface are in the same file, each on a 1920x1080 screen at text scales 1 and 1.5: a notification banner (a long app name, title and body; its Show, Share and Undo buttons; and, apart, one with a reply button), an app's menu (from a dash icon, and from the grid's icons at the left and at the right, with windows, actions, Pin, Details, Uninstall and Quit; also one with a row of more than 40 letters), the app switcher, the windows of an app and the window switcher, the pad's screen (labels left and right of its picture with long names; the choice of something else for a button, its list of actions and the shortcut field) and the resize popup (at 999 × 999). The banner, a switcher and the popup are checked inside their own surface, which is on the screen; the menu and the pad against the screen. A line that is too long for its place is cut with an ellipsis, as in GNOME: the tests name those (the long menu row, apps' names under their icons, windows' titles under their pictures), check that they are cut at both sizes and that what is drawn is inside its row and the card. The banner's hidden first line, which lies under all of the text while it is open, is left out.

The overview and the surfaces that come up by themselves are in the same file, on the same screen at the same two sizes: the search results (an app with a long name, and a result with a long title and description; the long lines end in an ellipsis at both sizes and stay in their rows, the app's name stays in its tile, and a lone result without a line about it leaves its app's tile room in the list, inside the list's padding), the app grid (apps with long and short names, and a folder with a long name, on the page in sight: each long name is cut in its own tile, with the tile's padding, and the tile is in the page) and an open folder (its apps' names in their tiles, and its name cut in its head), the volume and brightness OSD (with a long device name, and without a level), the workspace popup (twelve workspaces, in a row and stacked), the input source switcher, the monitor chooser (Super+P, with two and four choices), the screenshot tool's panel (for a picture and for a recording), and the recording sources card with its camera and microphone choices (long device names, cut at both sizes; in the choices' menu the long name is cut in its own row, next to the short "Automatic" or "Default Microphone" row). The grid's pages beside the one in sight, and the search results that scroll, may be out of sight. The popups and choosers are checked inside their own surface, which is on the screen; the search results inside their list, and the screenshot tool's card inside the screen.

Six failures these tests found at 1.5 are fixed in Runa: a search result's row was 46 points high whatever the text size, so its two lines ran out of it, and now is as high as they need; a result's title and description did not end in an ellipsis in their row, and now do; the OSD's surface was 63 points high, so a label above a level ran over its edge, and now is as high as the label needs; an OSD's label that was wider than its surface now ends in an ellipsis in it; a folder's tile in the app grid was 113 points high whatever the text size, so the line under its icon ran over its padding, and now is as high as an app's tile; and the search results' height took an app's tile to be 97 points high, so a section of one short result was 9 points too low for the tile beside it, and now follows the tile.

Not checked: every surface that is not a dialog, a tour card or one of those named above (the date menu's and quick settings' own surfaces beyond their narrower tests), the scrolling minimap (it draws app icons and a frame, and its name is only read to assistive technology), the workspace popup's dots (no text is drawn: only that its pill is on its surface is checked), the screenshot tool's area readout, windows' titles over their pictures and pictures, the switchers' icons over their pictures (they have no text), and scrollbars at large text. A share card too large for the screen is not shown at all (the request is refused), so the long-name changes that `names_are_shown_in_full_or_nothing_is` draws are not put on the screen here. An app name or busy reason too long for its one-line list row is cut, at either text size. The pad's buttons are 34 points high whatever the text size, which holds a line at 1.5 but not at much larger sizes. None of these tests is a capture of a running session.

## Focus indication and the accessibility menu in the running shell (#351)

The GTK shell journey (`scripts/tuna-gtk-shell-proof`, or only these gates with `--a11y-focus-only`) checks both with real keys sent through the nested window (XTEST into the compositor's keyboard), not by setting widget state. `scripts/lib/tuna-focus-ring-timeline.py` presses the key, then reads the panel strip from the X server every 40 ms and records when each control's focus indication appears and clears. The before, half-second, first-lit and first-expired frames are kept as evidence.

- **G-FOCUS-RING:** Ctrl+Alt+Tab, then Tab, light GNOME 51's focus indication on exactly the focused panel control (Activities, then the clock) and on no other control. As in [`panel_button`'s `&:focus`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/_drawing.scss), that indication is the hover fill: white at 17% over the black bar, with no ring. An open menu's fill still takes priority. Before this gate, the panel showed libadwaita's blue outline, and the gate fails against that look.
- **G-FOCUS-RING-TIMEOUT:** `keyboard-focus-visible-timeout` decides when the indication clears after a real key, while the control keeps keyboard focus (checked in the accessible tree). The default (-1) clears it at the toolkit's three seconds (measured 3.0 s). A value of 2 clears it at 2 s (measured 2.1 s). A value of 5 outlasts GTK 4.14's own three-second timer and clears at 5 s (measured 5.1 s). A value of 0 never clears it during an 8 s window.
- **G-A11Y-MENU-CLOSE-STABLE** (#1077): two readers (`scripts/lib/tuna-a11y-tree-reader.py`) walk the shell's whole AT-SPI tree in a loop, child count then each child by index, across 20 rounds of the window menu (Alt+Space, Escape), quick settings and the calendar (panel clicks, Escape) and a notification banner (Notify, CloseNotification) opening and closing. The shell process must be the same afterwards, each reader must have completed at least 20 passes and seen every surface up, and the log must hold no `g_variant_new_object_path` critical. GTK before 4.25 answers the application root's `GetChildAtIndex` for an index past the visible toplevels with the last toplevel it lists, and crashes when that one is hidden (GNOME/gtk#8444, fixed by !10440). The shell keeps the panel, which is always mapped, last in GTK's toplevel list (`accessibility::keep_last_toplevel`), so the panel is the application's last child in the tree. Without that the gate fails in its first round.
- **G-A11Y-MENU-RESTART:** with every menu feature off and `always-show-universal-access-status` off, the indicator is hidden. Turning always-show on shows it live. Real keys then open the menu (Ctrl+Alt+Tab, Tab to Accessibility, Enter, Tab to Visual Alerts) and Space turns Visual Alerts on. With always-show turned off again, the indicator stays up for the enabled feature. The proof then sends SIGTERM to the shell and the compositor's supervisor restarts it. The restarted shell shows the indicator, and its menu, opened with real keys again, shows Visual Alerts checked. Space turns it off and the indicator hides live.
- **G-SHELL-STABLE** still fails on any shell exit, except one: it allows exactly one `ShellExited`, and only inside the log byte range of G-A11Y-MENU-RESTART's deliberate restart (from the kill until the restarted shell's indicator is confirmed). An exit anywhere else, or a second exit inside that range, fails it.

Onset and expiration are separate assertions: the indication must first appear within **0.8 s** of `xdotool key` returning, and then satisfy the unchanged timeout window (default 2.8–3.9 s, 2-second setting 1.8–2.9 s, 5-second setting 4.8–5.9 s, zero with no observed expiration during 8 s). A failed check prints the control's measured `lit_from` and `lit_until`; late onset is a `G-FOCUS-RING` failure, not evidence that the timeout cleared the ring. Regression fixtures preserve both bounds and distinguish the captured late-onset cases from genuine early expiration.

Scope and remaining differences from GNOME 51:

- These gates run in the nested GTK session on the CI host's GTK 4.14, so the older-toolkit timer path is exercised. The native `gtk-keyboard-focus-visible-timeout` property path (GTK 4.23.3 and later) is exercised in the running shell on the installed Marlin image by V-A11Y-FOCUS ([vm-lifecycle.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/vm-lifecycle.md)), which fails if the image's GTK lacks the property.
- The installed-package run proves only the focus gates. It keeps its original shell for G-INSTALLED-STABLE, so it skips the restart gate.
- A paired GNOME 51 comparison of the menu, top bar focus and reduced motion exists (`scripts/lib/vm_a11y_prefs.py`, [vm-lifecycle.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/vm-lifecycle.md)). It runs in the native reference legs, on main and not on pull requests, and is report-only. Run 51774460971's GNOME member was incomplete; main run [52311596546](https://github.com/tuna-os/tuna-desktop/actions/runs/52311596546) (`c966be17eea9a9ecfae0e31052965ea8052ef526`) completed both members (`a11y-prefs-pair.json`): menu and top bar focus passed with only the two documented deviations, while GNOME inhibited animations under software rendering (`AnimationsEnabled` false). Tuna's `motion reduce` failed there on `intermediate` frames from the 29–36 ms two-process Wayland surface commit skew after `tuna-compositor` snapped (`tuna-shell-gtk`'s `search` and `dash` mapping/unmapping); `scripts/lib/vm_a11y_prefs.py` now distinguishes that sub-`RESOLVED_SECONDS` surface-sync skew, which main run [52440082438](https://github.com/tuna-os/tuna-desktop/actions/runs/52440082438) (`c051141cc809f1ba8ec45cab9215e404c8721013`) confirmed. That run still reported FAIL on the menu: Read Aloud's row, on by default, showed checked and was not a documented extension. The sequence now turns it off and accepts it. Main run [53101726241](https://github.com/tuna-os/tuna-desktop/actions/runs/53101726241) (`1c7cc655413507b15f37e478319a57ecb3084df8`) confirmed that: both members complete, verdict INCONCLUSIVE with no differences; menu and top bar focus passed with only the two documented deviations; GNOME's motion was unmeasured at `default` and `reduce`, while Tuna's open and close had intermediate frames at `default` and none at `reduce`. The run as a whole concluded failure, with a failing `marlin-vm` leg; `native-reference-context` succeeded. The motion part is expected to stay inconclusive while GNOME renders in software. Hardware sessions are still missing ([#1049](https://github.com/tuna-os/tuna-desktop/issues/1049)).
- Text size and always-visible scrollbars are covered for the surfaces listed [below](#large-text-and-always-visible-scrollbars-351) only.
- `show-status-shapes` covers the switches in the shell's menus only ([below](#status-shapes-on-menu-switches-351)).
- High contrast covers the surfaces listed in the next section only.
- GNOME Shell's own St chrome does not read `keyboard-focus-visible-timeout`: a focused GNOME panel button stays lit for as long as it has key focus. Tuna's shell is GTK and applies the key, so with the default its panel indication clears after three seconds while focus stays. This is a known difference, not a GNOME behaviour.
- GNOME Shell 51.0's overview does not read `reduced-motion`. Only `windowManager.js`, `boxpointer.js`, `unlockDialog.js` and `screenShield.js` do, so with `reduce` GNOME's overview still animates for 250 ms. Tuna's overview applies the key and snaps (`crates/compositor/src/overview.rs`, `allows_motion`; G-ANIMATIONS-OFF). This is a known difference, read from GNOME's source and not yet measured. GNOME's side of the motion comparison is now measured report-only on the GPU: `runa/gpu --gnome` runs a second pass on the same GNOME Shell session with `org.gnome.desktop.a11y.interface reduced-motion` on `reduce` and `enable-animations` on, and reports the overview's frames per opening and closing beside the default ones (`report.md`, `frames_reduced_motion` in `report.json`). It is unmeasured where the key is absent (before GNOME 51) or the shell renders in software. `runa-gpu.yml` was dispatched from main on the `tuna-iso-gpu` runner ([run 53240761352](https://github.com/tuna-os/tuna-desktop/actions/runs/53240761352)). Its `runa/gpu --gnome` pass ran on GNOME Shell 46.0 and recorded `reduced_motion` as `unmeasured: key absent in GNOME 46.0`, so `frames_reduced_motion` is empty. The default pass measured 17 frames opening and 17 closing. The reduced-motion comparison stays unmeasured until the runner has GNOME Shell 51, which has the key.

## High Contrast in the shell (#351)

GNOME Shell 51 loads another stylesheet while `org.gnome.desktop.a11y.interface high-contrast` is on ([`main.js`](https://github.com/GNOME/gnome-shell/blob/51.0/js/ui/main.js), `_loadDefaultStylesheet`). The GTK shell loads `crates/shell-gtk/src/high-contrast.css` over `style.css` in a provider of its own (`high_contrast.rs`), at start-up and live, and empties it when the key is off. The file holds overrides only. A host without the schema or the key stays as it is.

The colours are GNOME 51's ([`_high-contrast-colors.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/_high-contrast-colors.scss), [`_drawing.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/_drawing.scss)): `#1a1a1a` menus and dialogs with a 50% white edge on menus, white text in place of grey, a 1px outline at 40% white inside each control, and a 2px accent ring on the focused one. Outlines are inset shadows, so no widget moves or changes size.

The switchers' lists (app, window, input source, Ctrl-Alt-Tab, thumbnails and the monitor switcher), the OSD, the resize popup and the workspace switcher popup turn black inside a 2px outline at 40% white, GNOME's `%osd_panel` ([`_common.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/_common.scss)). GNOME draws it as a border; Tuna colours its existing 1px border and adds 1px of inset, so nothing resizes. The selected switcher item goes from 20% to 30% white with a 1px inset ([`_switcher-popup.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/widgets/_switcher-popup.scss)). The list drawn over the window previews stays unpainted, apart from its selected tile.

The window menu is drawn like the panel menus: `#1a1a1a` with a 50% white edge and separators, a 1px inset on a hovered or focused row, and disabled rows left dim. The screenshot UI's panel and the scrolling minimap are `%osd_panel`, and the screenshot UI's photo/video switch and close button take the insets of [`_screenshot.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/widgets/_screenshot.scss) and [`_window-picker.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/widgets/_window-picker.scss), except that a disabled photo or video button, which GNOME insets too, is left bare. Its flat buttons gain the 1px inset when hovered or chosen, and its focused controls the accent ring. The pad OSD's buttons and entry are inset and its menus drawn like the panel's, their items outlined only when hovered or focused; its backdrop over the monitor does not change.

The lock screen follows [`_login-lock.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/widgets/_login-lock.scss): white clock, date and messages, a 30% white avatar disc and the 1px inset, the entry inset with a 70% white ring while it holds the focus, and its buttons at 21.7% white (`hc_color_mix`) inside the inset. The prompt has no card of its own, there or here. The overview's search entry, result tiles and provider box, the dash with its 2px inset and tooltip, and the app grid, folders and folder dialog follow [`_search-entry.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/widgets/_search-entry.scss), [`_search-results.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/widgets/_search-results.scss), [`_dash.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/widgets/_dash.scss) and [`_app-grid.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/widgets/_app-grid.scss). The fills were worked out from the SCSS by hand, not measured on a running GNOME. The dash separator changes colour only; GNOME also widens it to 2px.

The on-screen keyboard, in the session and on the lock screen, follows [`_keyboard.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/widgets/_keyboard.scss): a black keyboard, key fills mixed with 13% white inside the 1px inset, accent latched keys, and a black extended-key popup. The language menu is drawn like the panel menus. The preview caption is GNOME's tooltip and the close button gets a 2px edge ([`_window-picker.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/widgets/_window-picker.scss)); the preview's icon gets its black backing and 2px edge, without the padding and margin GNOME adds. The page arrows follow [`_app-grid.scss`](https://github.com/GNOME/gnome-shell/blob/51.0/data/theme/gnome-shell-sass/widgets/_app-grid.scss). The emoji page's dots are white already and have no rule; the keyboard behind them turns black. The welcome dialog needs no rule of its own: it has the end-session dialogs' classes.

Not checked against upstream either: the layout tour's card (Tuna's own), the focus rings on a window preview and a page indicator, and the outline on the app grid's page hints, which GNOME leaves unchanged.

These values were not checked against upstream, which has no High Contrast rule for them or no such widget: monitor labels (GNOME draws an accent fill; Tuna's dark label turns black inside 2px at 40% white), the minimap's columns and view frame (white around the selected column and the part in view), the screenshot UI's flat buttons, and the edge on window tiles that are neither chosen nor hovered. On the lock screen, the power card (Tuna's own, coloured as the modal dialogs) is not checked either.

Covered: the top bar's hover, focus and open states; every panel menu, with quick settings, its toggles and their menus, and the date menu with its cards; notification banners and list cards; and the modal dialogs of the end-session style (Run a Command and polkit among them), audio device selection and the close dialog; the switchers, the OSD, the resize popup and the workspace switcher popup; the window menu, monitor labels, pad OSD, scrolling minimap and screenshot UI; the lock screen; the overview's search and results, the dash and dock, the window previews' chrome, the app grid with its page arrows, dots and hints, and its folders; the on-screen keyboard; and the layout tour.

Text size and scrollbars have their own [section](#large-text-and-always-visible-scrollbars-351). The login screen and GNOME Initial Setup's panel have their own style ([greeter.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/greeter.md)).

Differences from GNOME 51:

- The top bar's hovered, focused and open buttons get an outline. GNOME changes nothing there.
- Weekday headings, today's date and Bluetooth device states are full white, where GNOME keeps 50%. Stacked notification cards get an outline.
- The lock screen's notification cards get an outline. GNOME draws none.
- Accent-filled controls keep their normal fill. GNOME mixes 13% white into it, which lowers the contrast of the white text on it.
- The lock screen power card's destructive Confirm button keeps its red fill and gets only the outline.

Tests: `high_contrast_rules_follow_the_key_live`, `high_contrast_rules_load_at_start_up` and `high_contrast_stays_off_without_the_schema_or_its_key` cover the switch. `high_contrast_restyles_shell_surfaces_and_back` (`crates/shell-gtk/tests/high_contrast.rs`) runs under Xvfb: the file parses without errors, and the drawn pixels of a panel button, a menu, a toggle, a card, a banner, a dialog, the selected switcher tile, the five switcher lists and the OSD-style popups change and return while their sizes stay, and the list over the window previews stays unpainted. It does the same for the window menu and its rows and separator, a monitor label, the pad OSD's button and backdrop, the minimap and the screenshot UI's panel, controls and window tiles, in their hovered, chosen, disabled and focused states. It does the same for the lock screen's clock, avatar, entry, buttons, notification cards and power card, and for the search entry, results, dash, dash label, app grid tiles, folders and folder dialog. All are built from their CSS classes, not by the shell's own code. It also covers the pad OSD's entry and a menu in a popover, whose items have no outline at rest. The same test covers the on-screen keyboard's keys, emoji panel and popups, the tour's card and buttons, the preview chrome and the page arrows, indicators and hints. These surfaces have no shell capture, apart from the keyboard key below.

**G-A11Y-HIGH-CONTRAST** runs in the nested shell, in the full journey and with `--a11y-focus-only`, not in the installed-package run. A real click opens quick settings, Alt+F2 opens Run a Command and Super opens the overview. For each, the gate takes a frame with the key off, on and off again without a shell restart. Inside the accessible tree's rectangles (quick settings' are read again with the key on, because the menu changes size and its buttons move), the Settings and Lock Screen buttons must gain an outline on a darker menu, the dialog's hint must gain contrast on a darker card, the dash must gain an outline at the top of the layer rectangle the compositor reports, and all must return to their first look (`scripts/lib/tuna-high-contrast-check.py`). Only those rectangles are read, so the clock does not count. The lock screen has no shell capture: it rests on the widget test. **G-OSK-HIGH-CONTRAST** (`scripts/tuna-osk-proof`) reads the session keyboard's `q` key from frames of the nested window with the key off, on and off again without a shell restart, and requires a lighter fill and an outline while on. The other covered surfaces, the lock screen's keyboard among them, rest on the stylesheet and the tests above.

## Large Text and always-visible scrollbars (#351)

The shell sizes its text in `em` of the interface font and sets `gtk-xft-dpi` from `text-scaling-factor`, so open surfaces follow the key live. GTK draws a scrollbar beside the content, not over it, while `gtk-overlay-scrolling` is off, which it takes from `org.gnome.desktop.interface overlay-scrolling`. The one shell code change either needed is the layout tour's card: it keeps the size Large Text gave it, so it now asks for its size again when the text DPI changes.

**Text size.** `actual_gtk_dialog_and_menu_text_follows_the_text_scale` (`crates/shell-gtk/src/a11y_text_tests.rs`) builds the shell's own widgets under Xvfb at text scale 1, 1.5 and 1 again: Run a Command, the end-session dialog (Restart, listing two busy applications and two other users), the app uninstall dialog, the polkit, keyring (new password), Wi-Fi password, mount password (VeraCrypt options) and busy-volume dialogs, the close dialog, audio device selection, the clipboard, windows, location and shortcut consent dialogs, the display-change and keyboard accessibility confirmations, the cloud drives held files and remove folder questions, the welcome dialog with all three offers, the layout tour's offer (Mosaic) and step (whole tour) cards, quick settings, the date menu with two notifications, the clipboard history and the shortcuts overlay. Every label grows at 1.5 and returns on reset, none is newly ellipsized, and each stays inside its surface and its button (inside a scrolled list, only the sides are checked), and each dialog's and tour's card fits 1920x1080. The dialogs are built by the shell's own code with long messages and no request behind them; layer surfaces open as ordinary windows under X11, so their placement is not checked. Only the tour's step card needed a change: after the reset it stayed at its wider 1.5 size. Quick settings is built without a system or session bus, so it holds only the tiles that need neither.

**G-A11Y-TEXT-SIZE** runs in the nested shell, in the full journey and with `--a11y-focus-only`, not in the installed-package run. Alt+F2 opens Run a Command; with the dialog open, the hint's accessible rectangle must grow at least a quarter higher, and no narrower, at 1.5 and return on reset, without a shell restart.

**Scrollbars.** `actual_gtk_scrollbars_follow_overlay_scrolling` (same file) fills the date menu's notification list, the clipboard history, the shortcuts overlay (in a 1024x500 window), the busy-volume dialog's application list, the end-session dialog's busy applications and other users lists, the held files and remove folder lists and quick settings (capped at 120px) until they overflow. With overlay scrolling on, each bar is an overlay; off, it is mapped beside the content, which gives up the width. `actual_gtk_window_scrollbar_follows_overlay_scrolling` (`crates/extensions-app/src/main.rs`) does the same for the Extensions window's list, a log page and each built-in feature's settings page that overflows (with Tuna's schema compiled). These set GTK's setting directly: the step from the GNOME key to that setting is GTK's and is not tested here, and no gate reads a scrollbar from the running shell.

These scrollers hide their bars on purpose and are unchanged: the date menu's cards section and the app groups' animation (`External`, as GNOME's `St.PolicyType.EXTERNAL`), and the window switcher's thumbnail strip.

Not covered: VPN network prompts (their fields come from a plugin) and the other variants of the dialogs above, extensions' own settings pages, the clipboard history's edit page, the other panel menus, the window menu, notification banners, the OSD, the switchers, the workspace and resize popups, monitor labels, the pad OSD, the screenshot UI, the scrolling minimap, the input method candidates, the lock screen, the overview with its dash, app grid and folder dialog, the dock previews and the on-screen keyboard. No paired GNOME 51 comparison has been made.

## Status shapes on menu switches (#351)

GNOME Shell 51's popup menu switch shows its on or off shape while `org.gnome.desktop.a11y.interface show-status-shapes` is on, and none while it is off ([`popupMenu.js`, `Switch._updateIconOpacity`](https://github.com/GNOME/gnome-shell/blob/51.0/js/ui/popupMenu.js)). GtkSwitch already draws both shapes, under its handle, and shows them by `gtk-show-status-shapes`. GTK 4.22 takes that setting from the GNOME key on Wayland; GTK 4.14 does not. So `status_shapes.rs` draws nothing of its own: it sets the opacity of GtkSwitch's two images from the key, at start-up and live. A host without the schema or the key is left to GTK. The switch's size, accessible role, name and checked state do not change.

Covered: the switch row of an extension's menu and the Auto Brightness switch. The Extensions window and extension settings windows are applications and are left to GTK.

Tests: `status_shapes_follow_the_key_live`, `status_shapes_are_read_at_start_up` and `status_shapes_are_left_to_gtk_without_the_schema_or_its_key` cover the key. `status_shapes_appear_on_shell_menu_switches_and_go` (`crates/shell-gtk/tests/status_shapes.rs`) runs under Xvfb, with High Contrast off and on: on the production extension menu row, and on a switch set up as Auto Brightness's, the on and off states gain different shapes in the half the handle leaves free, the key off again restores every pixel, and the size stays. No paired GNOME 51 comparison has been made.

## On-screen keyboard (#349)

The `tuna-osk` crate (`crates/osk`) ports gnome-shell 51.0's `js/ui/keyboard.js`; the shell's `crates/shell-gtk/src/osk.rs` is its `KeyboardManager` over the crate's session keyboard (`crates/osk/src/session.rs`), which GNOME Initial Setup's panel (`tuna-greeter`) also shows (#1503), and the lock screen and the login screen embed its prompt keyboard. Layouts are GNOME's own `data/osk-layouts` JSON (bundled as a GResource, `crates/osk/osk-layouts/`), resolved as `_updateLayout` does: the current input source's group, then the group without its variant, then `us`, with the `digits`, `number`, `phone`, `email` and `url` models and `-extended` layouts by content purpose (`layout.rs`). Key behaviour (`model.rs`) follows `_addRowKeys`: levels and their latch, long-press extended keys, modifiers, the emoji pager and the language menu; open and close keep GNOME's 300 ms rest time and the 50 ms focus-out delay.

The keyboard shows when `screen-keyboard-enabled` is set or the compositor reports touch-mode auto-show (mutter's `update_touch_mode` with a touchscreen last used), and the focused field asks for the input panel: mutter treats enabling an already focused text-input-v3 version 1 as that request, which GTK sends on a click into its field, and a version 2 client asks with `show_input_panel`. The compositor tracks text-input-v3 itself (`crates/compositor/src/osk.rs`), independent of IBus; Smithay now always sends text-input enter/leave (`third-party/smithay/TEXT-INPUT-FOCUS-API-PATCH.diff`). The session keyboard is a layer surface with no keyboard interactivity, so the field keeps focus. Typing uses the `OskInput::Commit`/`Keyval` control schema, and the delete key sends `OskInput::Delete` (wire 0.68). Without input-method focus, or with modifiers latched, keysyms use the active layout with Shift or AltGr for their level, including X11 clients. It hides on the hide key, focus loss, `on_screen_input_provided`, a version 2 client's `hide_input_panel` (input-panel OFF, `HideInputPanel` on wire 0.62; closed at once as `_onKeyboardStateChanged` does) and when the setting goes off. As gnome-shell's `Keyboard.setCursorLocation` does, the compositor slides the focused field's floating window up by the keyboard's height when the field's text-input cursor rectangle would sit under the mapped keyboard (150 ms, EASE_OUT_QUAD, ending in a real move) and back when the keyboard goes or the field clears it; a window the user moves is let go where it is.

Modifier-free native text follows GNOME 51's [`KeyboardController.commit`](https://gitlab.gnome.org/GNOME/gnome-shell/-/blob/51.0/js/ui/keyboard.js#L1946) and [`handleVirtualKey`](https://gitlab.gnome.org/GNOME/gnome-shell/-/blob/51.0/js/misc/inputMethod.js#L448). `runtime/osk.rs` transfers the owned string to `osk_ime.rs` over `tuna_osk_input_v1`, visible only to the existing supervised IBus client. Its events share the input-method-v2 connection and carry that instance's done epoch. `tuna-ibus-bridge.rs` queries `GetEngine` on the actual focused context: confirmed `xkb:` sources commit directly; other engines receive each Unicode keysym with physical keycode zero. A persistent IM keyboard grab is not evidence of an IBus source. Explicitly declined or unavailable presses fall back to one raw key pair, in protocol order and without re-entering the grab. An already-consumed press is never replayed if its release fails. Sessions without IBus retain direct native commit; a configured but unavailable context uses raw keys, not a fabricated engine commit.

Focus retirement destroys the old IBus context and its owned signal subscription while retaining the keyboard grab. Delayed old-context output cannot acquire the next field's epoch. The compositor rejects stale fallback epochs and locked or no-longer-focused fields. `INPUT-METHOD-EPOCH-API-PATCH.diff` records the additive Smithay owner-checked serial accessor. Actual Wayland consumers cover ordinary-client discovery/bind denial, interleaved raw/commit ordering, non-recursive fallback with grab restoration, and focus/lock rejection. The bridge's private-D-Bus fault test covers GetEngine failure, declined/error presses, exact Unicode/keycode-zero calls and consumed presses whose release fails; those fixtures do not establish real composition.

Held raw keys, including OSK BackSpace during preedit, use the IM-grab's
advertised `repeat_info` delay/rate. The bridge excludes keys for which the
active XKB keymap disables repeat, and cancels on release, field/context
retirement, replacement keymap, or repeat disabling. Repeat requests are
asynchronous and single-flight; canceled generations cannot complete a later
hold. Queued Wayland releases and focus changes are dispatched before a due
repeat, including input that arrived during a synchronous initial key call.
Context-specific signal queues prevent already dispatched old-context
callbacks from reaching a new field. Live repeat settings and replacement
keymaps/modifiers are broadcast to the existing IM grab, recorded in
`INPUT-METHOD-REPEAT-API-PATCH.diff`.

This follows Mutter 51's
[`meta-seat-impl.c` native repeat clock](https://gitlab.gnome.org/GNOME/mutter/-/blob/51.0/src/backends/native/meta-seat-impl.c#L694)
and [`meta-wayland-keyboard.c` repeated-event forwarding](https://gitlab.gnome.org/GNOME/mutter/-/blob/51.0/src/wayland/meta-wayland-keyboard.c#L278).
The seat exposes `wl_keyboard` versions below 10: a synthetic repeat is offered
to IBus, but an explicitly declined repeat is **not** forwarded as another
virtual-keyboard press. Ordinary clients already repeat the original declined
physical press themselves. This avoids duplicate native repeats without
bypassing composition with surrounding-text deletion or clearing preedit.

Focused evidence: the bridge's 10-test suite includes real private-D-Bus
delayed-reply retirement and actual XKB repeatability; all seven Wayland input
protocol tests pass, including live repeat settings and usable replacement
keymaps. A separate headless real-Wayland consumer with the production bridge
and distribution libpinyin observed successive held-BackSpace engine edits
(`你好` → `你哈` → `你和` → `你` → `年` → empty), partial-composition release stop,
modifier exclusion, native declined press/release edges only, and focus
retirement. No graphical session ran for that smoke. The graphical
G-OSK-IBUS-REPEAT extension now holds the real OSK key against GTK preedit and
requires committed text to remain intact, but still requires exact-head CI
qualification alongside G-OSK-IBUS/G-OSK-LOCK. No installed-session or hardware
claim is added.

On the lock screen each lock window embeds its own keyboard, opened by the unlock prompt's focus, that edits only that prompt; the compositor reports no text-input focus and refuses `OskInput` while locked, and the session keyboard is hidden.

Proof (`scripts/tuna-osk-proof`, nested winit session, real xdotool clicks through the nested window on a GTK 4 probe with two entries and on the keys the shell's AT-SPI tree names): G-OSK-SHOW (with `screen-keyboard-enabled` off a click into an entry shows nothing; on, the click shows the keyboard no sooner than the 300 ms rest time, focus moving between entries keeps it up through the 50 ms focus-out delay, and focus on a button hides it no sooner than that delay), G-OSK-TYPE (tapped keys reach the client's entry, which keeps the focus), G-OSK-SHIFT (shift types one uppercase letter; the long-press caps latch types uppercase until tapped off) and G-OSK-LOCK (locked, the session keyboard is hidden and never maps, the lock screen's keyboard taps the password into the unlock prompt and unlocks through PAM, and the session's entries see no change).

The separate G-OSK-IBUS runtime gate in the same script requires the distribution's `ibus-libpinyin`, not the fixture engine. Actual OSK `nihao` taps must create GTK preedit and visible `你好` candidates without inserting literal letters; Space must commit `你好`. A declined digit must produce exactly one client key press, recreated field contexts must retain the selected engine without carrying old composition, and confirmed XKB text must commit without a raw client key press. G-OSK-LOCK also retires unfinished IBus composition. These are nested runtime assertions, not installed-package or hardware qualification; protocol/private-bus test results alone cannot satisfy them.

The probe observes `GtkText::preedit-changed` through each entry's editable delegate; `GtkEntry` itself does not expose that signal. Source `9b81bf24` run `41234070381` stopped before the probe mapped because it connected the signal to the entry. That run therefore established none of the real-engine composition, candidate, commit, field-recreation or lock-retirement assertions; its socket/private-bus results are not a substitute.

Source `8840a74e` run `41247262911` passed SHOW/TYPE/SHIFT but stopped at engine selection: the `ibus engine NAME` CLI also attempts XKB layout setup, returning failure silently for libpinyin's `default` layout. A real private-daemon witness reproduced exit 1 with empty diagnostics while independent engine readback was already `libpinyin`. The proof now calls private-bus `SetGlobalEngine` directly and checks the selected engine independently; it neither ignores a failed selection nor configures the outer X server.

Source `515cbbc3` run `41251923829` reached real libpinyin composition: GTK reported `年` → `你` → `你和` → `你哈` → `你好`, and the shell exposed the matching candidate list. It stopped before commit because GTK 4.14's automatic button `labelled-by` relation overrode the space key's explicit accessible name with its blank visual caption. Key buttons now retire that automatic relation when their semantic name differs from the caption; the unchanged AT-SPI `Space` click is the consumer regression. The graphical lane also installs CJK fonts: the retained capture had correct candidate text in AT-SPI but missing-glyph boxes on screen. Commit, held-repeat, focus recreation and lock retirement still require a subsequent exact-head result.

G-OSK-X11 (#1201) types into a GTK 3 X11 client on the nested session's XWayland. An X11 client has no text input, so nothing opens the keyboard for it by itself: the proof drags it up from the bottom edge with injected touch, as a user would, then taps letters, Shift and Backspace and reads the client's own entry. The IBus route's graphical qualification is the required G-OSK-IBUS runtime gate above, separate from the socket and fault-boundary tests.

### Text around the cursor (#1201)

Two features read the text of the focused field. Both follow gnome-shell 51.0 `js/ui/keyboard.js`, and both run in the compositor (`crates/compositor/src/osk_text.rs`). The compositor keeps the text that the client sends with text-input-v3 `set_surrounding_text`. The text does not go to the shell.

**Auto-capitalisation.** GNOME's `_updateLevelFromHints` gives the decision for a field with the `auto_capitalization` or `titlecase` hint. The keyboard shows the shift level when the field is empty or the cursor is at its start. It also shows it when the last character before the cursor is a full stop, after trailing whitespace. A `titlecase` field shifts after a space instead. GNOME checks only for `.`, so `!`, `?` and `。` do not shift.

Whitespace is the set of JavaScript's `\s`. The compositor sends the decision after each change to the text, the cursor or the content type (`OskAutoShift`, wire 0.68). Thus a cursor move or text from the physical keyboard changes the level at once.

Password, PIN, email, URL and terminal fields get no decision. Fields with the `hidden_text` or `sensitive_data` hint also get no decision. A latched shift level stays. While the delete key is held, a level change waits for the release of the key, because a redraw removes the held key.

**Word-wise delete.** The delete key sends `OskInput::Delete`, which is `KeyboardController.toggleDelete`. A tap removes one character, or the selection, with text-input-v3 `delete_surrounding_text`. A held key removes one more character 50 ms (`KEY_RELEASE_TIMEOUT`) after each text update. After 50 deletions (`BACKSPACE_WORD_DELETE_THRESHOLD`), each step removes the last word and the whitespace around it. This is the `/\s+\S+\s*$/` rule of `_previousWordPosition`.

Offsets are characters, and the compositor converts them to bytes as mutter does. In some conditions the key holds BackSpace instead: no input-method focus, IBus preedit, a terminal field, or a client that sends no text.

The compositor reads the preedit state from the input-method-v2 requests of the input method. For a client that sends no text, GNOME removes nothing; Tuna holds BackSpace, so the key continues to work. When focus moves to a different field, a held key stops. GNOME's loop continues in the new field.

G-OSK-AUTOCAP and G-OSK-WORD-DELETE in `scripts/tuna-osk-proof` use a third probe entry with GTK's `UPPERCASE_SENTENCES` hint. G-OSK-AUTOCAP taps `Hi. To` and finds each key by name, so the shift level must show at the start and after `.` and nowhere else. Home, End and a full stop typed on the physical keyboard must change the level. G-OSK-WORD-DELETE types 105 characters and holds Backspace. Each deletion must remove what GNOME's rule removes, at least 50 ms after the last, and nothing may change after the release. Then one tap must remove one character.
