---
sidebar_position: 81
title: "Visual capture coverage matrix"
---

Per-feature visual capture of Tuna Desktop v1 from the frozen Wave 3
integration head. Every parity-ledger row
(`docs/parity/`) and all 46 walkthrough entries
(`docs/walkthrough.tsv`) maps below to the capture stage(s) that collect
it, or to an explicit reason nested fixtures cannot show it. Checked by
`scripts/tuna-visual-capture --check-matrix` in CI.

## Frozen source

- Branch head: `b1c929aa55b0f3286458035fbc81ecd62d168496` (#633 integration head).
- PR #633 tested merge commit: `7b6c85922af14f4c239a4f958262b657adc6b03f`.
  The two identities are distinct: per-run `provenance.json` pins the
  exact built tree from the checkout (`built_head_sha`,
  `built_tree_sha`) and records the event SHA separately as
  informational (never as the tested tree), and CI attempts are never
  merged into one capture session (audit provenance finding).
- Capture tooling: `scripts/tuna-visual-capture` (stages) plus
  `scripts/lib/tuna-visual-label.py` (honest frame labels) and
  `scripts/lib/tuna-visual-finalize.py` (label-coupled verdicts);
  dispatchable workflow `.github/workflows/visual-capture.yml`.

## Reading this matrix

Status vocabulary (no whole-feature visual qualification is claimed
anywhere in this document; the audit's 16 "observed subset" rows stay
open until the gaps below close):

- `nested` — stills of this state come from the named nested stage.
- `clip` — a real x11grab transition clip (or timestamped still pair
  where recording is unavailable) comes from the named stage.
- `partial` — nested capture shows a subset only; the gap column says
  what is still unproven.
- `nonvisual` — behavior with no pixels of its own; evidence is consumer
  output or CI logs, not frames.
- `unsupported-in-nested` — the state needs hardware, the installed
  image, or real services; see `docs/visual-capture-corral-request.md`.
- `missing-product` — the behavior is unimplemented at this head, so
  there is nothing truthful to capture yet.
- `unproven` — drivable in nested fixtures but no adequate capture
  reviewed yet (neither audit nor new stages cover it).

Audit column: the 2026-10-12 visual audit's verdict per row
(`Observed subset`, `No adequate capture`, `FAIL`, or
`Transition clip required`). Tour frames whose title cards still say Roost
on TunaOS Marlin are labeled as observed and never presented as Tuna
feature proof.

A capture failure is reported as a capture failure. A still labeled
`indistinguishable-from-baseline` (or a missing still) does not assert
the product is broken: the audit's still-vs-video finding (a wrong tour
still beside a 28 s clip that does show quick settings) is why every
state records its state observation next to its stills and clips.

## Stages

| Stage | Ledger rows | Walkthrough states |
|---|---|---|
| stage:panel | P-PN-01, P-TR-01 | walkthrough:panel, walkthrough:tray |
| stage:calendar | P-PN-02, P-NT-02 | walkthrough:calendar, walkthrough:notification-list |
| stage:quick-settings | P-PN-03, P-SY-07, P-ST-01 | walkthrough:quick-settings, walkthrough:wifi-menu, walkthrough:network-agent, walkthrough:wired-menu, walkthrough:bluetooth-menu, walkthrough:microphone, walkthrough:power-menu, walkthrough:osd-volume, walkthrough:osd-brightness |
| stage:windows | P-WM-02, P-WM-04, P-WM-05, P-WM-06, P-WM-11 | walkthrough:windows, walkthrough:popover, walkthrough:tile-preview, walkthrough:window-menu |
| stage:x11 | P-SY-04 | walkthrough:x11 |
| stage:scroll | P-WM-07 | walkthrough:scroll-strip, walkthrough:scroll-follow, walkthrough:scroll-presets |
| stage:switcher | P-WM-01 | walkthrough:switcher, walkthrough:switcher-thumbnails |
| stage:overview | P-OV-01, P-OV-02, P-OV-03, P-OV-06, P-WM-03 | walkthrough:overview, walkthrough:workspaces, walkthrough:overview-drag, walkthrough:workspace-popup |
| stage:search-apps | P-OV-04, P-OV-05 | walkthrough:search, walkthrough:search-provider, walkthrough:app-grid, walkthrough:app-folder, walkthrough:app-grid-pages, walkthrough:folder-made, walkthrough:grid-reorder |
| stage:notifications | P-NT-01, P-NT-02 | walkthrough:banner, walkthrough:notification-list, walkthrough:do-not-disturb, walkthrough:notification-group, walkthrough:notification-group-expanded |
| stage:input | P-IN-01 | walkthrough:ime, walkthrough:ime-candidates |
| stage:system | P-SY-05, P-SY-07, P-LK-01, P-SY-03 | walkthrough:screenshot-ui, walkthrough:polkit, walkthrough:end-session, walkthrough:lock, walkthrough:unlock, walkthrough:scale |
| stage:settings-a11y | P-ST-01, P-ST-08, P-A11Y-05, P-A11Y-07, P-AN-01 | (no walkthrough states; newer capabilities) |
| stage:transitions | P-AN-01, P-AN-02, P-AN-04, P-AN-05, P-AN-07, P-AN-09 | (clips; no walkthrough states) |

## Parity rows

| ID | Capability | Capture | Audit | Nested states / gap |
|---|---|---|---|---|
| P-OV-01 | Overview with live window previews | stage:overview `nested` + stage:transitions `clip` | Observed subset | open still + open/close clips; multi-output and focus variants open |
| P-OV-02 | Workspace strip; drag or click switches | stage:overview `nested` | No adequate capture | workspaces + drag stills; click-switch and multi-workspace strips open |
| P-OV-03 | Dash with favorites and running apps | stage:overview `nested` | Observed subset | dash visible in overview stills; favorites/running-dot variants open |
| P-OV-04 | Overview search, Enter launches top hit | stage:search-apps `nested` | Observed subset | search + provider stills; launch moment unproven |
| P-OV-05 | App grid with pages and folders | stage:search-apps `nested` | FAIL (drag-cancel layout) | grid/folder/pages/made/reorder stills plus peek + settled post-cancel frames and saved-layout diff; order persistence after cancel stays under review |
| P-OV-06 | Escape restores previously focused window | stage:transitions `partial` | No adequate capture | settled post-Escape stills only; no dedicated focus-restore frame |
| P-PN-01 | Top panel | stage:panel `nested` | Observed subset | desktop + panel stills; per-output panels need Corral |
| P-PN-02 | Clock opens calendar plus notification list | stage:calendar `nested` | Observed subset | menu + with-notification stills; event-launch and prefs variants open |
| P-NT-01 | Notification banners | stage:notifications `nested` | No adequate capture | banner still; actions/dismissal/error variants open |
| P-NT-02 | Do Not Disturb and history | stage:notifications `nested` + stage:calendar `nested` | No adequate capture | list/DND/group/expanded stills; lock-screen privacy is paired with GNOME 51 under P-NT-03 |
| P-PN-03 | Quick settings grid | stage:quick-settings `nested` | No adequate capture | grid, wifi/wired/bt menus, agent dialog, mic, OSDs, power menu; absent-daemon and error variants open |
| P-WM-01 | Alt-Tab switcher | stage:switcher `nested` + stage:transitions `clip` | Observed subset | popup + thumbnails stills + fade clip; keyboard-focus and overflow variants open |
| P-WM-21 | Scroll-mode windowed fullscreen | `unproven` | No adequate capture | the fullscreen state and the kept column are proof-gated (G-SCROLL-WINDOWED-FULLSCREEN); no visual-capture stage collects them yet |
| P-WM-02 | Maximize and half tiling | stage:windows `nested` + stage:transitions `clip` | Observed subset | maximized/tiled stills + size-change clip |
| P-WM-03 | Dynamic workspaces and switching | stage:overview `nested` + stage:transitions `clip` | No adequate capture | popup + slide clip; Shift-move-window visuals open |
| P-WM-04 | Drag-to-move and resize | stage:windows `partial` | Observed subset | tile-preview drag captured; explicit resize visuals unproven |
| P-WM-06 | App menus and popovers | stage:windows `nested` | Observed subset | popover still; outside-click dismissal unproven |
| P-WM-05 | Close, minimize, maximize decorations | stage:windows `partial` | Observed subset | windows + window-menu stills; minimize has no transition (see P-AN-03) |
| P-WM-07 | Scrollable tiling strip | stage:scroll `nested` | Observed subset | strip/follow/preset stills; wheel and multi-output strips open |
| P-LK-01 | Idle lock, password unlock, no leaks | stage:system `nested` | Observed subset | lock/prompt/unlock stills; leak-across-transitions needs Corral |
| P-SY-01 | Session starts from the display manager | `unsupported-in-nested` | Observed subset | DRM/KMS, GDM login, PAM/logout on hardware need Corral |
| P-SY-02 | Multi-monitor and hotplug | `unsupported-in-nested` | No adequate capture | single nested output only; per-output panel/hotplug need Corral |
| P-SY-03 | Fractional scaling and mixed DPI | stage:system `partial` | No adequate capture | 125% live-scale still; 150/200% and mixed-DPI hardware need Corral |
| P-SY-04 | XWayland apps by default | stage:x11 `nested` | No adequate capture | X11 app still; physical GPU/VT needs Corral |
| P-SY-06 | Mutter protocols advertised | `nonvisual` | No adequate capture | no pixels; wayland-info consumer output lives in CI logs |
| P-SY-07 | End session dialog | stage:quick-settings `nested` + stage:system `nested` | No adequate capture | power menu + dialog stills; real suspend/restart/power-off need Corral |
| P-SY-05 | Portals capture and sharing | stage:system `partial` | No adequate capture | screenshot-UI still; casts, recordings, consent UI need Corral + CI artifacts |
| P-A11Y-01 | Screen reader sees shell surfaces | `nonvisual` | No adequate capture | AT-SPI dumps ship in every stage artifact; spoken Orca is P-A11Y-06's speech proof |
| P-A11Y-02 | Keyboard equivalent for every pointer action | `nonvisual` | No adequate capture | keymap/journey behavior; no dedicated visual |
| P-IN-01 | IME composition in GTK apps | stage:input `nested` | No adequate capture | preedit + candidates stills; surrounding-text/cursor-move visuals open |
| P-IN-02 | Touchpad gestures | `unsupported-in-nested` | No adequate capture | an emulated clickpad runs through libinput in drm-smoke (`D-TOUCHPAD-SWIPE`) and on the installed image in marlin-vm (`V-TOUCHPAD-SWIPE`), without captures; captures and a physical touchpad need Corral |
| P-ST-01 | GNOME Settings take effect | stage:settings-a11y `nested` + stage:quick-settings `nested` | Observed subset | dark/clock/wallpaper/OSD stills; fonts, input, idle journeys in CI proofs |
| P-TR-01 | AppIndicator tray items | stage:panel `nested` | Observed subset | tray-menu still; icon-only and error variants open |
| P-WM-08 | Multitasking preferences | `missing-product` | No adequate capture | no consumer for fixed count/primary-only/tiling preference; nothing truthful to capture |
| P-WM-09 | Full WM shortcut list and focus policy | `unproven` | No adequate capture | working accelerators have no dedicated stills; unregistered keys unimplemented |
| P-SY-08 | Session save and restore | `unproven` | No adequate capture | xdg-session-management restores session windows across a nested compositor restart (G-SESSION-RESTORE checks geometry and workspace from compositor state, no stills); installed logout/reboot capture needs Corral |
| P-SY-09 | Remaining Mutter protocols and versions | `nonvisual` | No adequate capture | no pixels; consumer output lives in CI logs |
| P-SY-10 | Screenshot-UI keyboard selection | stage:system `partial` | No adequate capture | UI chrome captured; arrow/Alt/Shift/Ctrl/R selection visuals unproven |
| P-DS-01 | Night Light | stage:quick-settings `partial` | No adequate capture | tile captured; no temperature transform exists to show (`missing-product` for the effect) |
| P-DS-02 | Modes, refresh, rotation, mirroring | stage:system `partial` | No adequate capture | scale/position captured; rotation/mirroring rejected and modes ignored, so Corral only after implementation |
| P-DS-03 | Colour management, HDR | `missing-product` | No adequate capture | sRGB-only renderer; no profiles or HDR to show |
| P-DS-04 | Touchscreens and orientation | `missing-product` | No adequate capture | no touch mapping or orientation lock consumer; Corral after implementation |
| P-IN-03 | Cursor themes, shapes, locate-pointer | `missing-product` | No adequate capture | compositor draws a default arrow only; cursor lane owns the product work |
| P-IN-04 | Mouse/touchpad/stick settings | `nonvisual` | No adequate capture | libinput policy has no pixels; behavior in CI proofs |
| P-IN-05 | Graphics tablets and Wacom settings | `missing-product` | No adequate capture | tablet protocol and routing absent |
| P-IN-06 | Input-source policy, Num Lock, custom shortcuts | `nonvisual` | No adequate capture | sources, per-window/MRU, NumLock and custom keys in CI proofs; NumLock and custom keys also on the installed image ([row](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-IN-06.md)) |
| P-NT-03 | Per-app notification prefs, lock privacy | `partial` | No adequate capture | paired with GNOME 51.2 at 1280x800 outside the stages (`scripts/tuna-parity-capture --notifications-only`; [the result](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-NT-03.md)): collapsed, `force-expanded` and critical banners, and the lock screen with `details-in-lock-screen` off and on and one app's `show-in-lock-screen` off, with differences (the banner shadow accepted, and the ledger row is `pass`; the lock-screen clock, date, prompt and wallpaper open under P-LK-01); no pair for the per-app `enable` and `show-banners` keys or the global `show-in-lock-screen` off. Global banners/DND stills are under P-NT-02; no visual-capture stage collects the pair's states |
| P-A11Y-03 | Magnifier and on-screen keyboard | `missing-product` | No adequate capture | magnifier applies to captures only (no live on-screen zoom); OSK keys ignored |
| P-A11Y-04 | Sticky/slow/bounce keys, Mouse Keys, dwell | `missing-product` | No adequate capture | seat-level input policy absent |
| P-A11Y-05 | Reduced motion, focus visibility, a11y menu | stage:settings-a11y `partial` | No adequate capture | a11y indicator/menu still; motion-preference transition variants unproven |
| P-A11Y-06 | Orca activation and spoken navigation | `nonvisual` | No adequate capture | speech has no pixels; the nested speech proof (G-ORCA-SPEECH-*) logs what Orca says, activation on hardware is V-ORCA-ACTIVATION |
| P-A11Y-07 | Simulated secondary and hover click, click-type chooser | stage:settings-a11y `partial` | No adequate capture | `dwell-chooser` collects the real hover-click chooser; pie-timer intermediate frames and native pointer input remain outside these stills |
| P-SN-01 | Sound prefs, over-amplification, bell | stage:quick-settings `partial` | No adequate capture | volume OSD captured; the visual bell is pixel-checked in the GTK proof (G-VISUAL-BELL, G-X11-BELL) but not captured here; overdrive and audible feedback have no still |
| P-ST-02 | Wellbeing, screen time, breaks | `missing-product` | No adequate capture | no consumer and no history file |
| P-ST-03 | Power panel and policies | stage:quick-settings `partial` | No adequate capture | logind backlight/OSD captured; Brightness interface and PowerSaveMode need installed-image Corral |
| P-ST-04 | Privacy device controls | `missing-product` | No adequate capture | camera/mic/output/privacy-screen/USB keys have no consumer |
| P-ST-05 | Administrative lockdown | `missing-product` | No adequate capture | no lockdown consumer |
| P-ST-06 | Remote desktop and RDP flows | `unsupported-in-nested` | No adequate capture | portal input nonvisual in CI; RDP sharing/control/login need Corral |
| P-ST-07 | Date/time, NTP, time zone on image | `unsupported-in-nested` | No adequate capture | week-start visuals in CI proofs; timedate1/NTP/Geoclue need installed-image Corral |
| P-ST-08 | Background modes, shading, slideshows | stage:settings-a11y `partial` | No adequate capture | static wallpaper captured; placement/shading/XML pixels are CI portal proofs (run 38878636595) and a 2026-10-30 Corral VM run with main sideloaded; no paired GNOME or multi-output capture |
| P-ST-09 | Apps panel: permissions, defaults, media | `unsupported-in-nested` | No adequate capture | Apps-panel journeys need installed-image Corral |
| P-ST-10 | Service-backed Settings panels on image | `unsupported-in-nested` | No adequate capture | network/BT/accounts/printers/sharing/users/region/updates need installed-image Corral item-by-item |
| P-ST-11 | Legacy/app-owned settings classified | `nonvisual` | No adequate capture | inventory disposition, checked by scripts/tuna-settings-inventory-check |
| P-EX-01 | Dash to Dock | `unsupported-in-nested` | No adequate capture | dock frames (`gtk-shell-artifacts/dock/dock-*.png`) come from the GTK shell proof lane, not a visual-capture stage; multi-monitor and pressure-barrier visuals need vkms or a laptop with an external monitor |
| P-EX-02 | Blur my Shell | `unsupported-in-nested` | No adequate capture | blur is pixel-checked in the blur-parity lane (G-SHELL-BLUR-*, GTK 4.24), not captured by a visual-capture stage; overview and app-folder blur are not yet built |
| P-EX-03 | Colour-vision filters | `unproven` | No adequate capture | G-COLOR-FILTER-* pixel-checks the nested framebuffer in the GTK shell proof lane; no visual-capture stage state shows the Accessibility menu filter or the transformed screen yet, and installed DRM/HDR, a performance-lane comparison and translucent-edge filtering stay open ([#1643](https://github.com/tuna-os/tuna-desktop/issues/1643)) |
| P-EX-04 | Clipboard history | `unproven` | No adequate capture | G-CLIPBOARD-OFF/HISTORY/SENSITIVE drive the indicator and history in the nested GTK proof; no visual-capture stage state shows them, and the Edit sub-view, indicator flash, picture thumbnails and lock-screen gate stay open (#1556) |
| P-EX-05 | Tailscale QS indicator | `unproven` | No adequate capture | G-TAILSCALE-INDICATOR drives the logo and exit-node icon in the nested proof against a stand-in LocalAPI; no visual-capture stage state shows them, the Quick Settings toggle and menu are unit-tested only, and there is no paired GNOME pixel capture |
| P-EX-06 | Shake to find the pointer | `unproven` | No adequate capture | G-SHAKE-OFF/GROW/DRAG/REDUCED exercise the cursor in the nested proof; no visual-capture stage state films a shake, and the nested locked/confined-pointer gate and an installed DRM gate stay open ([#1647](https://github.com/tuna-os/tuna-desktop/issues/1647)) |
| P-EX-07 | Automatic Screen Brightness switch in Quick Settings | `unproven` | No adequate capture | G-AUTOBRIGHT-OFF/SWITCH/SENSOR drive the slider menu in the nested proof against a mock iio-sensor-proxy; no visual-capture stage state shows it, and a real light sensor stays open ([#1723](https://github.com/tuna-os/tuna-desktop/issues/1723)) |
| P-EX-08 | Zoom the screen magnifier by scrolling | `unproven` | No adequate capture | `scripts/tuna-magnifier-scroll-proof` checks the factor and writeback in the nested session; no visual-capture stage state films the zoom, and a real touchpad stays open ([#1727](https://github.com/tuna-os/tuna-desktop/issues/1727)) |
| P-EX-09 | Battery gauge from GNOME Design's battery status mockup | `unproven` | No adequate capture | G-BATGAUGE-OFF/STATES/A11Y/PILL draw the gauge in the nested proof against the UPower stub; no visual-capture stage state shows it, and high-contrast styling, the mockup's low-battery pop-ups and a real battery stay open ([#1724](https://github.com/tuna-os/tuna-desktop/issues/1724)) |
| P-EX-10 | Agent quota meter in the top bar | `unproven` | No adequate capture | unit-tested against captured readings (`crates/extension-ports`); no visual-capture stage state shows the top-bar button or its account menu yet |
| P-EX-11 | Tuna extensions: live install and update, `tuna-extensions dev` | `unproven` | No adequate capture | G-EXTENSIONS drives live install, edit, removal, a rebuild and the turned-off banner in the nested GTK proof; no visual-capture stage state films them |
| P-EX-12 | Extension API `decorate-shell`: tone and badge on the Quick Settings power control | `unproven` | No adequate capture | G-DECORATE-SHELL proves the tone, badge and accessible description in the nested GTK proof; no visual-capture stage state shows the decorated power control yet |
| P-EX-ACCOUNTS | Accounts portal consent for a Flatpak app's identity request | `unproven` | No adequate capture | the accounts-portal proof's assertions reach the ledger; no visual-capture stage state shows the consent dialog |
| P-EX-AGENT | Agent Skill and the allowlisted `tuna-mcp` server | `nonvisual` | No adequate capture | a stdio MCP server with no pixels of its own; evidence is its unit and stdio tests (`crates/mcp`) |
| P-EX-ASSIST | Attended remote help invitations | `nonvisual` | No adequate capture | a library with no pixels of its own; the assist proof's assertions reach the ledger |
| P-EX-CLOUDDRIVE | Cloud drives with files on demand | `unproven` | No adequate capture | the clouddrive proof's assertions reach the ledger; no visual-capture stage state shows a cloud drive |
| P-EX-DEFAULT-AGENT | Default coding agent, open-agent shortcut, crash-to-agent | `unproven` | No adequate capture | the registry, launch plans and crash limiter are unit-tested (`crates/agent`, `crates/crash-agent`); no visual-capture stage state shows the shortcut's launch or the crash notification |
| P-EX-DICTATION | Dictation (Tuna) IBus input method | `unproven` | No adequate capture | G-DICTATION-* drive the engine through IBus in the nested proof; no visual-capture stage state shows the input source or its recording indicator |
| P-EX-IDENTITY | Signed binding of a p2panda key to the Matrix ID | `nonvisual` | No adequate capture | a session service with no pixels of its own; the identity proof's assertions reach the ledger |
| P-EX-LAUNCHER | Launcher placement rule (Compass slice T1, opt-in) | `unproven` | No adequate capture | `scripts/tuna-launcher-proof` checks default off, centred floating, exclusion, host-spoofing refusal and focus return against a real `wp_security_context_v1` client; no visual-capture stage collects it yet ([#1686](https://github.com/tuna-os/tuna-desktop/issues/1686)) |
| P-EX-PASSKEYS | Passkeys in browsers (Tuna addition beyond GNOME 51, opt-in) | `unproven` | No adequate capture | the native-messaging host is cargo-tested (`crates/passkeys`); no visual-capture stage state shows the desktop prompt for a security key or a phone, and a run with Firefox, a Flatpak browser, a real security key and a phone plus an outside security review stay open (tuna-auth#7) |
| P-EX-READ-ALOUD | Read Aloud (Tuna addition ahead of GNOME 51) | `unproven` | No adequate capture | G-READ-ALOUD-SPEAK-SELECTION proves speaking the selection in the nested proof; no visual-capture stage state shows the floating controller, and speaking what is under the pointer, reading a clipboard entry, and a proof that plays real Spiel audio stay open |
| P-LK-02 | Fingerprint, smartcard, multi-step login | `missing-product` | No adequate capture | one password entry only; distinct challenges need product work plus Corral hardware |
| P-LK-03 | Tuna Desktop's own greeter on GDM's daemon | `missing-product` | No adequate capture | the greeter is not shipped yet ([#1164](https://github.com/tuna-os/tuna-desktop/issues/1164)); its screens need product work plus a Corral boot to GDM |
| P-AN-01 | Motion preferences | stage:transitions `partial` | Transition clip required | full-speed clips captured; no transition clips of the animations-off/reduced-motion/slowdown variants are captured; those variants are proven by the MP-INSTANT, MP-SLOWDOWN and V-MOTION-POLICY gates |
| P-AN-02 | Window open/close animations | stage:transitions `partial` | Transition clip required | overview/size clips captured; map/destroy/dialog intermediate frames unproven |
| P-AN-03 | Minimize toward dash icon | `missing-product` | Transition clip required | hide/restore is instant; no transition exists to film |
| P-AN-04 | Maximize/tile/fullscreen crossfade | stage:transitions `clip` | Transition clip required | maximize clip + settled stills; fullscreen and paired GNOME frames open |
| P-AN-05 | Workspace slide, swipe, popup, dots | stage:transitions `clip` + stage:overview `nested` | Transition clip required | slide clip + popup stills; swipe/popup-fade/dots transitions unproven |
| P-AN-06 | Modal dialog parent dim | `unproven` | Transition clip required | no modal-dialog capture state; intermediate frames unproven |
| P-AN-07 | Overview transitions | stage:transitions `clip` | Transition clip required | open/close + grid-morph clips; gesture/hover/thumbnail/drag/search/dash/panel transitions unproven |
| P-AN-08 | App grid animations | `unproven` | Transition clip required | folder zoom, launch zoom, page switch, page dots and arrows implemented and trace-gated (G-FOLDER-ZOOM, G-LAUNCH-ZOOM, G-GRID-PAGE-ANIM); no capture state or transition clip yet |
| P-AN-09 | Menu, OSD, banner, switcher transitions | stage:transitions `clip` + stage:notifications `nested` | Transition clip required | switcher-fade clip + banner stills; other transitions proven by nested tests, not by clips or pixel comparison with GNOME |
| P-AN-10 | Lock, flash, wallpaper, ripple transitions | stage:system `partial` | Transition clip required | lock stills only; curtain/flash/crossfade/ripple/startup transitions unproven |
| P-SY-11 | Clipboard kept after the copying app closes | `nonvisual` | No adequate capture | pasted bytes are checked by socketpair clients (`crates/compositor/tests/data_device.rs`) and by real GTK apps in G-CLIPBOARD-PERSIST |
| P-WM-10 | Server-side frames on X11 windows | `unproven` | No adequate capture | tuna-x11-frames frames implemented and proof-gated (G-X11-FRAME, G-X11-FRAME-ACTIONS, G-X11-FRAME-CSD, G-X11-FRAME-RECOVERY); no capture stage state shows a framed X11 window yet |
| P-WM-11 | "Not responding" dialog | stage:windows `partial` | No adequate capture | the `close-dialog` state captures the dialog over a client held with SIGSTOP; the behaviour is proof-gated (G-CLOSE-DIALOG, G-X11-PING, and V-CLOSE-DIALOG on the installed image). The paired GNOME 51 frame (`gnome-reference-capture`, mode `close-dialog`) was reviewed from run 51348356945, which led to the layout fix, and again after it from runs 51396863703 and 51411158346, with the same figures: the window crop differs by a mean of 3.55 with 2.8% of pixels off by more than 24 levels (11.23 and 11.6% before). What remains is recorded in the ledger row, [P-WM-11](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-WM-11.md) |
| P-PN-04 | World Clocks and Weather in the calendar | `missing-product` | No adequate capture | calendar popover has neither section |
| P-NT-04 | Media players in the notification list | `missing-product` | No adequate capture | no media section on main; lock-screen and calendar media are in open PRs |
| P-PN-05 | Airplane Mode and keyboard backlight toggles | `unproven` | No adequate capture | tiles implemented; need gsd-rfkill and a keyboard backlight (fixture or hardware) to show |
| P-PN-06 | Power Mode tile returns to the last profile | `unproven` | No adequate capture | G-QS-POWER-LAST checks the daemon's active profile and `last-selected-power-profile`; no capture state for the toggled tile yet |
| P-SY-12 | Switch User | `unsupported-in-nested` | No adequate capture | row exists on hardware sessions only; needs GDM and two accounts on an installed image |
| P-SY-13 | InputCapture portal backend | `nonvisual` | No adequate capture | D-Bus and EIS behaviour; capture is wired on the DRM input path only |
| P-SY-14 | Thunderbolt authorisation notices | `unproven` | No adequate capture | G-THUNDERBOLT-* prove the notices against boltd over an emulated domain (ADR 0008); no visual-capture stage state shows them |
| P-SY-15 | GNOME 51 Core applications from their native packages | `unproven` | No adequate capture | each app's principal operation is exercised in the native-core-apps lane, not in a visual-capture stage |
| P-SY-16 | Restart the shell in place (Alt+F2 `r`) | `unproven` | No adequate capture | G-SHELL-RESTART-IN-PLACE checks the in-place respawn in the nested proof; no visual-capture stage state films the restart |
| P-SY-17 | Responsive under memory and CPU pressure (session.slice) | `nonvisual` | No adequate capture | cgroup placement and oomd preference; evidence is unit tests and the session's unit layout, not frames |
| P-ST-12 | Captive-portal sign-in | `unproven` | No adequate capture | notification and helper launch need NetworkManager reporting a portal |
| P-ST-13 | Camera-in-use privacy indicator in the top bar | `unproven` | No adequate capture | unit-tested against pw-dump graphs only; no capture state drives a fake camera stream to show the panel icon yet |
| P-IN-07 | Busy cursor while a launch is pending | `unproven` | No adequate capture | the wait cursor is cargo-tested over theme cursors; no capture state films a pending launch's cursor yet |
| P-WM-12 | Auto-maximize and edge resistance | `unproven` | No adequate capture | first-map maximize, pointer and keyboard move resistance are cargo-tested; no capture state films a large first map or a move held at an edge yet |
| P-OV-07 | `overlay-key` rebinding | `nonvisual` | No adequate capture | which key toggles the overview has no pixels of its own; the overview it opens is covered by stage:overview |
| P-OV-08 | App drag-and-drop through the overview | `unproven` | No adequate capture | the G-DND-* gates drive real GTK drags in the nested proof and read compositor state; no capture state films a drag held over the hot corner, Activities, a preview or a thumbnail yet |
| P-WM-13 | Demands-attention flag and "is ready" notice | `unproven` | No adequate capture | the refused activation, flag and notice are proof-gated in the nested session; no capture state films the notice yet |
| P-ST-13 | Camera-in-use indicator in the top bar | `unproven` | No adequate capture | the camera-stream detection is cargo-tested; no capture state has a running camera stream yet |
| P-ST-14 | Lowest screen brightness | `unproven` | No adequate capture | G-BRIGHTNESS-FLOOR drives the slider, keys and dimming against the synthetic raw fixture; no visual-capture stage state films the panel at the floor, and no physical panel is available (#1049) |
| P-IN-08 | Scrolling: touchpad, wheel and high-resolution wheel events | `nonvisual` | No adequate capture | what a client is sent per scroll has no pixels of its own; G-SCROLL-PARITY proves the events in the nested session |
| P-IN-09 | Keyboard lock LEDs follow the seat's lock state, also on hotplug and after a VT switch back | `nonvisual` | No adequate capture | the LED mask and kernel LED state D-KEYBOARD-LEDS reads back have no pixels of their own; the VT switch-back path is code and unit tests only ([#1619](https://github.com/tuna-os/tuna-desktop/issues/1619)) |
| P-NT-06 | org.gtk.Notifications: GApplication and portal notifications | stage:notifications `nested` | No adequate capture | the banners and list entries are the P-NT-01/P-NT-02 stills; the org.gtk intake, action routing and buttons are proven by the nested G-GTK-NOTIFY proofs and have no capture state of their own |
| P-PN-06 | Power Mode tile returns to the last profile | `unproven` | No adequate capture | G-QS-POWER-LAST checks the daemon's active profile and `last-selected-power-profile`; no capture state for the toggled tile yet |
| P-PN-07 | Welcome dialog on first login | `unproven` | No adequate capture | the --welcome-only gates read the dialog from the accessibility tree; no capture state yet |
| P-DS-05 | Switch-monitor popup (Super+P) | `unsupported-in-nested` | No adequate capture | the popup needs two monitors; the single nested output never shows it. V-SWITCH-MONITOR keeps QEMU frames of it (`switch-monitor-*-popup.png`) from the Marlin VM's two-head boot; no capture state yet |
| P-WM-13 | Window demands attention after a refused xdg-activation | `unproven` | No adequate capture | G-WINDOW-ATTENTION drives a real GTK window and reads the banner and focus from compositor state and the accessibility tree; no capture state films the flagged window or the "is ready" banner yet |
| P-EX-01 | Dash to Dock as a built-in dock (opt-in) | `unproven` | No adequate capture | the nested gtk-shell proof frames the dock (`gtk-shell-artifacts/dock/dock-*.png`) behind the G-DOCK-* gates; no capture state of its own yet |
| P-EX-02 | Blur my Shell as built-in blur (opt-in) | `unproven` | No adequate capture | the blur-parity lane's G-SHELL-BLUR-* gates cover the bar, dash and quick settings in the nested session; no capture state films the blur yet |
| P-EX-03 | Colour-vision filters (opt-in extension) | `unproven` | No adequate capture | the filters are proof-gated in the nested session (G-COLOR-FILTER-OFF, G-COLOR-FILTER-MENU, G-COLOR-FILTER-PIXELS, G-COLOR-FILTER-CAPTURE, G-COLOR-FILTER-RESET); no visual-capture stage collects them yet |
| P-EX-04 | Clipboard history (opt-in) | `unproven` | No adequate capture | the indicator, popup and sensitive-entry masking are proof-gated in the nested session (G-CLIPBOARD-OFF, G-CLIPBOARD-HISTORY, G-CLIPBOARD-SENSITIVE); no visual-capture stage collects them yet |
| P-EX-05 | Tailscale quick-settings indicator (extension port) | `unproven` | No adequate capture | the indicator states are proof-gated in the nested session against a stand-in LocalAPI (G-TAILSCALE-INDICATOR); no visual-capture stage collects them yet |
| P-EX-06 | Shake to find the pointer (opt-in extension) | `unproven` | No adequate capture | the enlarged cursor is proof-gated in the nested session (G-SHAKE-OFF, G-SHAKE-GROW, G-SHAKE-DRAG, G-SHAKE-REDUCED); no visual-capture stage films the shake yet |
| P-EX-07 | Automatic Screen Brightness switch (opt-in) | `unproven` | No adequate capture | the slider menu and switch are proof-gated in the nested session against the mock iio-sensor-proxy (G-AUTOBRIGHT-OFF, G-AUTOBRIGHT-SWITCH, G-AUTOBRIGHT-SENSOR); no visual-capture stage collects them yet |
| P-EX-08 | Magnifier zoom by Super+Shift+scroll (opt-in) | `unproven` | No adequate capture | the zoom steps are proof-gated in the nested session (G-MAGSCROLL-OFF, G-MAGSCROLL-ZOOM, G-MAGSCROLL-WRITEBACK, G-MAGSCROLL-SETTINGS); no visual-capture stage films the magnified screen yet |
| P-EX-09 | Battery gauge from GNOME's mockup (opt-in) | `unproven` | No adequate capture | the gauge states are proof-gated in the nested session against the UPower stub (G-BATGAUGE-OFF, G-BATGAUGE-STATES, G-BATGAUGE-A11Y, G-BATGAUGE-PILL); no visual-capture stage collects them yet |
| P-EX-LAUNCHER | Launcher placement rule (opt-in) | `unproven` | No adequate capture | `wp_security_context_v1` centred float, exclusion, host-spoofing refusal and focus return are proof-gated in the nested session (G-LAUNCHER-OFF, G-LAUNCHER-FLOAT, G-LAUNCHER-EXCLUSION, G-LAUNCHER-HOST-REFUSED, G-LAUNCHER-FOCUS-RETURN); no visual-capture stage collects it yet |
| P-IN-09 | Keyboard lock LEDs follow the seat lock state | `nonvisual` | No adequate capture | the LEDs are on physical keyboards; D-KEYBOARD-LEDS reads two uinput keyboards' LEDs back from the kernel in CI |
| P-ST-14 | Lowest screen brightness floor (opt-in) | `unproven` | No adequate capture | the floors are proof-gated against the synthetic raw backlight fixture (G-BRIGHTNESS-FLOOR); no physical panel capture exists yet |
| P-EX-SETTINGS | Extensions in Settings and Initial Setup | `unproven` | No adequate capture | G-EXTENSION-SETTINGS reads the rows; no visual-capture stage opens the page yet |
| P-EX-SHORTCUTS | Super+? keyboard shortcuts overlay | `unproven` | No adequate capture | the overlay is proof-gated in the nested session; no visual-capture stage collects it yet |
| P-EX-TRANSFER | Move to a new computer with a file | `unproven` | No adequate capture | G-TRANSFER-APP drives the app under X11; no visual-capture stage collects it yet |
| P-WM-14 | Mosaic tiling mode (opt-in experiment) | `unproven` | No adequate capture | the centred-shelf arrangement and overflow float are proof-gated in the nested session (`scripts/tuna-mosaic-proof`: G-MOSAIC-SETTING, G-MOSAIC-ARRANGE, G-MOSAIC-OVERFLOW, G-MOSAIC-DRAG, G-MOSAIC-RELAYOUT); no visual-capture stage collects them yet |
| P-WM-20 | Mosaic keyboard focus and swap (opt-in experiment) | `unproven` | No adequate capture | the chords are proof-gated in the nested session (G-MOSAIC-KEYS); no visual-capture stage collects them yet |
| P-WM-15 | Niri scroll-layout preferences | `unproven` | No adequate capture | a live layout change is proof-gated in the nested session (G-SCROLL-LAYOUT-SETTINGS); no visual-capture stage collects it yet |
| P-WM-16 | Scroll-mode client drag-and-drop | `unproven` | No adequate capture | edge scrolling and hover activation are proof-gated (G-SCROLL-DND-EDGE, G-SCROLL-DND-HOVER); no visual-capture stage collects them yet |
| P-WM-17 | Scroll-mode view position per workspace | `unproven` | No adequate capture | the restored offset is proof-gated (G-SCROLL-WORKSPACE-VIEW); no visual-capture stage collects it yet |
| P-WM-18 | Quarter tiling at work-area corners (opt-in) | `unproven` | No adequate capture | the previews and quarter geometry are proof-gated (G-CORNER-TILING); no visual-capture stage collects them yet |
| P-WM-19 | Windows return to the work area when Mosaic is turned off | `unproven` | No adequate capture | the restored sizes and places are proof-gated (G-MOSAIC-OFF); no visual-capture stage collects them yet |
| P-WM-22 | Scroll-mode insert hint and touchscreen Mod+drag | `unproven` | No adequate capture | the hint areas and turning them off (G-SCROLL-INSERT-HINT) the touchscreen Mod+drag (G-SCROLL-TOUCH-VIEW) and the second-finger tap (G-SCROLL-TOUCH-FLOAT) are proof-gated; no visual-capture stage collects them yet |
| P-WM-23 | Float a window above the Mosaic tiling and tile it again (opt-in experiment) | `unproven` | No adequate capture | the toggle is proof-gated (G-MOSAIC-FLOAT); no visual-capture stage collects it yet |
| P-WM-24 | Scroll-mode edge previews | `unproven` | No adequate capture | the preview's place and its click (G-SCROLL-EDGE-PREVIEW), and the dwell and the settings (G-SCROLL-EDGE-DWELL), are proof-gated; no visual-capture stage collects them yet |
| P-WM-25 | Scroll-mode per-app window rules | `unproven` | No adequate capture | the width a rule gives a new column, and opening maximized, fullscreen, floating or on a named workspace, are proof-gated (G-SCROLL-WINDOW-RULES, G-SCROLL-WINDOW-RULES-OPEN, G-SCROLL-WINDOW-RULES-WORKSPACE, G-SCROLL-WINDOW-RULES-FLOATING); no visual-capture stage collects it yet |
| P-WM-26 | Mosaic layout animation (opt-in experiment) | `unproven` | No adequate capture | the springs and the snap without motion are proof-gated (G-MOSAIC-ANIMATE, G-MOSAIC-MOTION-OFF); no visual-capture stage collects them yet |
| P-WM-27 | Scroll-mode tour (first parts) | `unproven` | No adequate capture | the card and its steps (G-SCROLL-TOUR) and the actions the compositor reports for it (G-SCROLL-TOUR-EVENTS) are proof-gated; no visual-capture stage collects it yet |
| P-WM-28 | Overlay windows that stay on top | `unproven` | No adequate capture | staying floating, on top and on every workspace in Mosaic and scroll mode is proof-gated (G-OVERLAY-MOSAIC, G-OVERLAY-SCROLL, G-OVERLAY-SETTING); no visual-capture stage collects it yet |
| P-EX-13 | Extension OS sandbox | `unproven` | No adequate capture | Landlock enforcement is cargo-tested and has nothing to show; no visual-capture stage collects the settings rows that list an extension's declared needs yet |
| P-EX-14 | Bump at the first and last workspace (opt-in) | `unproven` | No adequate capture | the bump and stretch are proof-gated in the nested session (G-WS-EDGE-OFF, G-WS-EDGE-BUMP, G-WS-EDGE-MOTION, G-WS-EDGE-STRETCH); no visual-capture stage collects them yet |
| P-EX-BROKER | Extension broker process | `nonvisual` | No adequate capture | processes, contributions and notifications kept across a shell reconnect are proof-gated (G-EXTENSION-BROKER, G-EXTENSION-BROKER-SHELL) |
| P-ST-15 | Parental-controls session limits | `unproven` | No adequate capture | the warning, the lock at the limit and the refused password are proof-gated in the nested session (G-WELLBEING-PARENTAL); no visual-capture stage collects them yet |
| P-SY-18 | GPU reset recovery | `unsupported-in-nested` | No adequate capture | needs the DRM backend; D-GPU-RESET injects the reset under vkms and checks the recovery |
| P-SY-19 | Keyring system prompter | `partial` | No adequate capture | paired with GNOME 51.2 at 1280x800 outside the stages (`scripts/tuna-parity-capture --keyring-prompt-only`; [the frames](https://github.com/tuna-os/tuna-desktop/blob/main/docs/gnome-parity.md#keyring-dialog-p-sy-19)): locked login keyring, wrong password and new keyring, with 1.0%, 1.5% and 2.4% of the card's pixels off by more than 24 levels ([#2673](https://github.com/tuna-os/tuna-desktop/issues/2673)); confirm prompts have no pair. The dialog, its dimmed backdrop and its answers are proof-gated in the nested session (G-KEYRING-PROMPTER, G-KEYRING-CAPS-LOCK, G-KEYRING-ISOLATION, G-KEYRING-GNOME-KEYRING, G-KEYRING-SSH-AGENT, G-KEYRING-PINENTRY); no visual-capture stage collects it yet |
| P-PN-08 | Background menu | `unproven` | No adequate capture | the menu, its rows and its gestures are proof-gated in the nested session (G-BACKGROUND-MENU); no visual-capture stage collects it yet |
| P-EX-15 | Editable Quick Settings (opt-in) | `unproven` | No adequate capture | drag editing and its restart persistence are proof-gated in the nested session (G-QS-EDIT, G-QS-EDIT-RESTART); no visual-capture stage collects it yet |
| P-EX-16 | Key to turn off the displays (opt-in) | `nonvisual` | No adequate capture | a blank display has nothing to capture; the key, the release and the wake are proof-gated in the nested session (G-POWER-OFF-KEY) |
| P-EX-17 | Extension API `read-system-status`: restart pending and uptime | `nonvisual` | No adequate capture | the topics are protocol events with no pixels of their own; G-SYSTEM-STATUS shows them through a sample extension in the nested GTK proof |
| P-EX-18 | Inline reply in notification banners | `unproven` | No adequate capture | the typed reply is proof-gated in the nested session (G-NOTIFY-REPLY, and G-GTK-NOTIFY-REPLY for an `org.gtk.Notifications` reply button); no visual-capture stage collects the open field yet |
| P-EX-19 | Extension API `add-search-provider`: results behind a declared prefix | `unproven` | No adequate capture | what is sent, the listed row and its removal are proof-gated in the nested session (G-EXTENSION-SEARCH); no visual-capture stage collects them yet |
| P-EX-20 | Extension API `tone`: accent, warning and error icons | `unproven` | No adequate capture | the tones are proof-gated in the nested session (G-EXTENSIONS); no visual-capture stage collects a toned icon yet |
| P-EX-21 | Hide a window from screen sharing (opt-in) | `unproven` | No adequate capture | the menu item and the hidden window's absence from streams, screenshots and the screenshot UI are proof-gated in the nested session (G-CAPEXCL-OFF, G-CAPEXCL-MENU, G-CAPEXCL-CAST, G-CAPEXCL-SCREENSHOT, G-CAPEXCL-UI, G-CAPEXCL-UNDO); no visual-capture stage collects the menu yet |
| P-EX-22 | Extension API `copy-secret`: a secret on the clipboard for 30 seconds | `nonvisual` | No adequate capture | it draws nothing of its own; copying, the clipboard history and the end of it are proof-gated in the nested session (G-RUNA-EXTENSION-SECRET) |

## Walkthrough states

| ID | Required proof frame | Capture | Audit |
|---|---|---|---|
| walkthrough:panel | `01-panel.png` | stage:panel `nested` | Observed subset |
| walkthrough:calendar | `02-calendar.png` | stage:calendar `nested` | Observed subset |
| walkthrough:tray | `03b-tray-menu.png` | stage:panel `nested` | Observed subset |
| walkthrough:quick-settings | `15-quick-settings-services.png` | stage:quick-settings `nested` | Missing from GTK artifact |
| walkthrough:wifi-menu | `15b-wifi-menu.png` | stage:quick-settings `nested` | Missing from GTK artifact |
| walkthrough:network-agent | `15d-network-agent.png` | stage:quick-settings `nested` | Missing from GTK artifact |
| walkthrough:wired-menu | `15e-wired-menu.png` | stage:quick-settings `nested` | Missing from GTK artifact |
| walkthrough:bluetooth-menu | `15c-bluetooth-menu.png` | stage:quick-settings `nested` | Missing from GTK artifact |
| walkthrough:microphone | `16b-microphone.png` | stage:quick-settings `nested` | Missing from GTK artifact |
| walkthrough:power-menu | `21-power-menu.png` | stage:quick-settings `nested` | Missing from GTK artifact |
| walkthrough:osd-volume | `24b-osd.png` | stage:quick-settings `nested` | Missing from GTK artifact |
| walkthrough:osd-brightness | `24c-brightness-osd.png` | stage:quick-settings `nested` | Missing from GTK artifact |
| walkthrough:windows | `04-windows.png` | stage:windows `nested` | Observed subset |
| walkthrough:popover | `07-app-popover.png` | stage:windows `nested` | Observed subset |
| walkthrough:tile-preview | `08-tile-preview.png` | stage:windows `nested` | Observed subset |
| walkthrough:window-menu | `24d-window-menu.png` | stage:windows `nested` | Missing from GTK artifact |
| walkthrough:x11 | `20-x11-app.png` | stage:x11 `nested` | Missing from GTK artifact |
| walkthrough:scroll-strip | `24j-scroll-strip.png` | stage:scroll `nested` | Missing from GTK artifact |
| walkthrough:scroll-follow | `24k-scroll-follow.png` | stage:scroll `nested` | Missing from GTK artifact |
| walkthrough:scroll-presets | `24k-scroll-preset.png` | stage:scroll `nested` | Missing from GTK artifact |
| walkthrough:switcher | `08b-switcher.png` | stage:switcher `nested` | Observed subset |
| walkthrough:switcher-thumbnails | `08c-switcher-thumbnails.png` | stage:switcher `nested` | Observed subset |
| walkthrough:overview | `05-overview.png` | stage:overview `nested` | Observed subset |
| walkthrough:workspaces | `24g-workspace-thumbnails.png` | stage:overview `nested` | Missing from GTK artifact |
| walkthrough:overview-drag | `24h-overview-drag.png` | stage:overview `nested` | Missing from GTK artifact |
| walkthrough:workspace-popup | `24f-workspace-popup.png` | stage:overview `nested` | Missing from GTK artifact |
| walkthrough:search | `10-search.png` | stage:search-apps `nested` | Observed subset |
| walkthrough:search-provider | `10b-search-provider.png` | stage:search-apps `nested` | Missing from GTK artifact |
| walkthrough:app-grid | `11-app-grid.png` | stage:search-apps `nested` | Missing from GTK artifact |
| walkthrough:app-folder | `11b-app-folder.png` | stage:search-apps `nested` | Missing from GTK artifact |
| walkthrough:app-grid-pages | `11c-app-grid-pages.png` | stage:search-apps `nested` | Observed subset |
| walkthrough:folder-made | `11f-folder-dialog.png` | stage:search-apps `nested` | Missing from GTK artifact |
| walkthrough:grid-reorder | `11g-grid-reordered.png` | stage:search-apps `nested` | Missing from GTK artifact |
| walkthrough:banner | `12-banner.png` | stage:notifications `nested` | Missing from GTK artifact |
| walkthrough:notification-list | `13-notification-list.png` | stage:notifications `nested` + stage:calendar `nested` | Missing from GTK artifact |
| walkthrough:do-not-disturb | `14-dnd-list.png` | stage:notifications `nested` | Missing from GTK artifact |
| walkthrough:notification-group | `14b-notification-group.png` | stage:notifications `nested` | Missing from GTK artifact |
| walkthrough:notification-group-expanded | `14c-notification-group-expanded.png` | stage:notifications `nested` | Missing from GTK artifact |
| walkthrough:ime | `24i-ime-preedit.png` | stage:input `nested` | Missing from GTK artifact |
| walkthrough:ime-candidates | `24j-ime-candidates.png` | stage:input `nested` | Missing from GTK artifact |
| walkthrough:screenshot-ui | `24e-screenshot-ui.png` | stage:system `nested` | Missing from GTK artifact |
| walkthrough:polkit | `24g-polkit.png` | stage:system `nested` | Missing from GTK artifact |
| walkthrough:end-session | `22-end-session.png` | stage:system `nested` | Missing from GTK artifact |
| walkthrough:lock | `23-locked-after-suspend.png` | stage:system `nested` | Missing from GTK artifact |
| walkthrough:unlock | `24-unlock-prompt.png` | stage:system `nested` | Missing from GTK artifact |
| walkthrough:scale | `24-scale-125.png` | stage:system `nested` | Missing from GTK artifact |

## Newer capabilities

Settings, accessibility, privacy, Night Light, session restore,
rotation, printing, network locations and fingerprint login, mapped to
their ledger rows above:

- settings: P-ST-01 (stage:settings-a11y + stage:quick-settings,
  `partial`), P-ST-03 (`partial`), P-ST-07/P-ST-09/P-ST-10
  (`unsupported-in-nested`, installed image), P-ST-08 (`partial`),
  P-ST-11 (`nonvisual`).
- a11y: P-A11Y-01/P-A11Y-06 (`nonvisual`), P-A11Y-05 (`partial`),
  P-A11Y-03/P-A11Y-04 (`missing-product`).
- privacy: P-ST-04 (`missing-product`), P-NT-03 (`partial`).
- nightlight: P-DS-01 (tile `nested`, transform `missing-product`).
- session restore: P-SY-08 (`unproven`).
- rotation: P-DS-02 (rejected, `partial` for scale/position),
  P-DS-04 (`missing-product`).
- print: P-ST-10 (`unsupported-in-nested`, printers panel on image).
- netloc: P-ST-10 (`unsupported-in-nested`, network locations and
  sharing panels on image).
- fprint: P-LK-02 (`missing-product`).
- greeter: P-LK-03 (`missing-product`, #1164).

## Walkthrough freshness

The checked-in `docs/walkthrough/` images predate this pipeline and are
STALE until a refresh lands; `scripts/tuna-walkthrough freshness`
reports all 46 as such (exit 1) when no per-frame manifest exists, and
the `visual-capture` workflow's manifest job prints that report on
every run as a visible, non-gating step. CURRENT requires the bytes to
match the recorded capture hash AND the recorded built tree to equal
the expected identity for the reviewed head (explicit `--expect-*`
flags, defaulting to the checkout); self-consistent but
different-source manifests read STALE, except for adopt drift (trees
differing only in the walkthrough's own paths). `scripts/tuna-walkthrough
refresh` rebuilds images ONLY from exact successful artifacts (pinned
run id, one attempt, all consumed stages ok, one built tree,
hash-validated inputs, proven frames with preserved labels, baseline
only for the desktop state), writing `walkthrough/manifest.json` with
each frame's hash, capture outcome and source IDs (built head/tree,
event SHA, branch, package/image IDs, run id, attempt). Map:
`docs/walkthrough-visual.tsv`. Procedure and exact commands:
`docs/visual-capture-refresh.md`. No refresh has been performed from
any run yet. Behavioral coverage for the new subcommands lives in
`scripts/lib/tuna-walkthrough-freshness-tests.py` (run by the
visual-capture build job, not by any existing gate). The existing
`tuna-walkthrough check` (markdown + existence) is unchanged.

## Per-state validators and verdict coupling

Generic screening ("differs from the desktop", "stage exited ok") is
not named-state proof: every capture state declares a
consumer+render validator (`require_jq`, `require_cstate`,
`require_frame_differs`, `require_nonempty_file`, `require_absent`)
that fails the state when the expected content did not render, and
`scripts/lib/tuna-visual-validators-tests.py` fails if any driven
state lacks one. As a second layer,
`scripts/lib/tuna-visual-finalize.py` demotes any non-exempt state
whose stills hold no `feature` frame (wallpaper-only, duplicates, or
unverified) to failed, however its drive commands exited. Exemptions:
`panel/desktop` (the desktop is the baseline),
`settings-a11y/clock` (sub-threshold seconds digits; settings-key
validated), and `transitions/*` (clip-led; gated by clips plus
compositor end-states). Partial stages stay collectable (collector
green) but are exposed per-state in `stage.json`, the merged
`manifest.json` summary counts, and the CI merge report -- and
`refresh` refuses them by name. Labeling and finalize behavior are
covered by `scripts/lib/tuna-visual-label-tests.py` and
`scripts/lib/tuna-visual-finalize-tests.py`; provenance pinning by
`scripts/lib/tuna-visual-provenance-tests.py`.

## Provenance identity

Per-stage `provenance.json` pins the exact built tree from the
checkout itself (`built_head_sha`, `built_tree_sha`,
`tree_diff_sha256`); the triggering event's commit (`event_sha`,
e.g. the PR merge ref) is recorded separately as informational and
is never presented as the tested tree. Refresh validates a passed
`--merge-sha` against every consumed provenance and fails closed on
mismatch.

## Known-blocker coverage

- The tour's `T-app-grid`, `T-calendar`, `T-quick-settings` (wallpaper
  only) and `T-overview` (dash without overview card) are replaced by
  state-confirmed nested captures: every still ships with its a11y or
  compositor-state observation, and the labeler marks any wallpaper-only
  frame `indistinguishable-from-baseline` instead of presenting it as
  proof.
- The GTK proof's `G-GRID-DRAG-CANCEL` saved-layout failure aborts the
  monolithic proof and leaves later walkthrough states absent. The
  stage:search-apps `drag-cancel` state captures the same drag (peek
  frame, settled post-cancel frame, before/after `app-picker-layout`)
  inside try/continue isolation: its outcome can never block the other
  seven search-apps states, the other thirteen stages, or the merged
  manifest.
