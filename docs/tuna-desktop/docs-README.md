---
sidebar_position: 5
title: "Tuna Desktop documentation map"
---

Every document under `docs/`, with what it is and when to read it. Living
documents describe the current main branch. The documents under
[Reports and evidence](#reports-and-evidence-dated-historical) are dated
snapshots: they record what was true on their date and are not current
state.

When a document and the code disagree, the code, its tests, CI
([`.github/workflows/ci.yml`](https://github.com/tuna-os/tuna-desktop/blob/main/.github/workflows/ci.yml)) and `scripts/` are
authoritative; fix the document in the same pull request. Spektacular specs
and plans under `.spektacular/` are historical records, not current state
(see [AGENTS.md](https://github.com/tuna-os/tuna-desktop/blob/main/AGENTS.md)).

## Where to find it

| Looking for | Read |
|---|---|
| How close v1 is, with evidence per item | [v1.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/v1.md), its status section |
| Which GNOME 51 capabilities pass, and which test proves each | [parity/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity), one file per capability |
| GNOME 52's colour-management move and Tuna's upstream gate | [gnome-52-colour-management-spike.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/gnome-52-colour-management-spike.md) |
| What is planned and in what order | [roadmap.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/roadmap.md) and the GitHub roadmap project |
| Installing or test-driving a build | [install.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/install.md) |
| Running checks locally before a pull request | [testing/ci-lanes.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#before-opening-a-pr) (`just check`) |
| Which CI lanes a pull request runs | [testing/ci-lanes.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#which-lanes-a-pull-request-runs); `scripts/ci-select-lanes` is authoritative |
| Running a nested proof | [testing/nested-proofs.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#nested-proofs) (`just proof <name>`) |
| How the parity ledger is checked against test results | [testing/ci-lanes.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#parity-ledger-check) and [parity-ledger.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity-ledger.md#how-to-update) |
| The shell-control wire version and its rules | `ProtocolVersion::CURRENT` in [`crates/shell-control-schema/src/lib.rs`](https://github.com/tuna-os/tuna-desktop/blob/main/crates/shell-control-schema/src/lib.rs); rules in [api-stability.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/api-stability.md#shell-control-protocol-tuna-shell-control) |
| Wayland globals Tuna Desktop advertises | [protocols.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/protocols.md) |
| Every keyboard shortcut | [keymap.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/keymap.md), [keybinding-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/keybinding-parity.md) |
| What fingers on a touchscreen do, beside GNOME and niri | [touch.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/touch.md) |
| Noise cancellation for microphones | [noise-cancellation.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/noise-cancellation.md) |
| Logging in and unlocking with a security key | [login-passkeys.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/login-passkeys.md) |
| Passkeys in browsers, and password managers beside them | [passkeys.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/passkeys.md) |
| Every environment variable | [environment.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/environment.md) |
| Which GSettings keys are honoured | [settings-map.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/settings-map.md), [settings-desktop-inventory.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/settings-desktop-inventory.md) |
| A dock (Dash to Dock) or shell blur (Blur my Shell) | [dock-and-blur.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/dock-and-blur.md) |
| Cutting or recovering a release | [release.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/release.md), [release-rollback.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/release-rollback.md) |
| Performance budgets and the regression gate | [perf/README.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/README.md#regression-gate-315), [`perf/budgets.json`](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/budgets.json) |
| Trust boundaries and security release gates | [security-model.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md); report vulnerabilities per [SECURITY.md](https://github.com/tuna-os/tuna-desktop/blob/main/SECURITY.md) |
| The shell, drawn with Rune (Runa Tuna) | [rfc/0001-runa-tuna.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/rfc/0001-runa-tuna.md), [spec/runa/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/spec/runa/README.md), [../runa/README.md](https://github.com/tuna-os/tuna-desktop/blob/main/runa/README.md) |
| The experiment in the Blood language | [rfc/0002-tuna-on-blood.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/rfc/0002-tuna-on-blood.md) |
| Why something was decided | [adr/README.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/README.md) |
| Session logs and diagnostics | [session-operations.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/session-operations.md), [troubleshooting.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/troubleshooting.md) |

## Start here

- [../README.md](https://github.com/tuna-os/tuna-desktop/blob/main/README.md) — what Tuna Desktop is, its status, and how
  to try it.
- [v1.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/v1.md) — the v1 definition, the public victory checklist and the
  current evidence for each item. Read to know what "done" means.
- [roadmap.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/roadmap.md) — public roadmap, delivery sequence, requirement
  traceability and change control.
- [architecture.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/architecture.md) — process and authority boundaries
  between compositor, shell host and extensions. Read before a structural
  change.
- [../CONTRIBUTING.md](https://github.com/tuna-os/tuna-desktop/blob/main/CONTRIBUTING.md) — how to contribute, the test
  rule for features, and DCO sign-off.

## Use

- [install.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/install.md) — test-drive in a VM, install the TunaOS image,
  the Debian-format package or from source, and log in through GDM.
- [../packaging/README.md](https://github.com/tuna-os/tuna-desktop/blob/main/packaging/README.md) — package targets, the
  Marlin image, and upgrading from the former name.
- [nested-session.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/nested-session.md) — run Tuna Desktop in a window,
  the shell crash-recovery journey, nested troubleshooting.
- [troubleshooting.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/troubleshooting.md) — fixes for building,
  installing, logging in and test failures.
- [session-operations.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/session-operations.md) — how a session starts and
  ends, where logs go, diagnostics.
- [suspend-resume-hardware.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/suspend-resume-hardware.md) — the real-hardware
  suspend/resume and locked-on-resume check for the daily-driver beta.
- [dictation.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/dictation.md) — the opt-in "Dictation (Tuna)" input
  source: speech to text with Hex.
- [speaker-compression.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/speaker-compression.md) — louder built-in laptop
  speakers without clipping: which speakers, what it does, how it runs.
- [keymap.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/keymap.md) — every keyboard chord in the session.
- [keybinding-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/keybinding-parity.md) — every GNOME 51 and Dakota
  shortcut and what Tuna Desktop does with it.
- [environment.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/environment.md) — every environment variable the code
  reads.
- [agent-tools.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/agent-tools.md) — the opt-in coding-agent skill and the
  `tuna-mcp` server: registering them, their allowlisted tools and undo.
- [default-agent.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/default-agent.md) — the opt-in default coding agent:
  the open-agent shortcut and crash-to-agent diagnosis.
- [read-aloud.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/read-aloud.md) — Read Aloud: speak the selection or a window
  through Spiel, and the `org.tuna.speech` settings.
- [walkthrough.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/walkthrough.md) — every feature as it looks today.
  Generated by `scripts/tuna-walkthrough page` from
  [walkthrough.tsv](https://github.com/tuna-os/tuna-desktop/blob/main/docs/walkthrough.tsv) and
  [walkthrough-visual.tsv](https://github.com/tuna-os/tuna-desktop/blob/main/docs/walkthrough-visual.tsv); do not edit by hand.
- [legacy-upgrade.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/legacy-upgrade.md) — upgrading installations that
  predate the rename, and recovering a blocked settings upgrade.

## Develop and test

- [development.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/development.md) — prerequisites, project structure,
  running the nested compositor, common tasks.
- [testing.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing.md) — every CI check run locally. An index of
  [CI lanes and `just` recipes](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md),
  [nested proofs, stress and fuzzing](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md),
  [VM and hotplug proofs](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/vm-proofs.md) and
  [parity and frame cost](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/parity-and-performance.md).
- [agent-testing.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/agent-testing.md) — drive a headless session from an
  agent or a script: snapshots, clicks by name, screenshots, MCP, Playwright.
- [agent-screens.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/agent-screens.md) — the sandbox for apps and commands on
  an agent screen (ADR 0035): what is built, what it isolates, how to try it.
- [test-strategy.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/test-strategy.md) — verification layers and required
  journeys. Read when deciding how a requirement is proved.
- [requirements.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/requirements.md) — parent requirements R1–R16 used for
  roadmap traceability.
- [api-stability.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/api-stability.md) — crate stability tiers,
  shell-control wire versioning, MSRV and dependency pinning.
- [protocols.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/protocols.md) — Wayland globals compared with Mutter 51;
  changes update `crates/compositor/tests/protocols.rs` too.
- [portal-service-integration.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/portal-service-integration.md) — adding or
  changing a D-Bus interface or portal backend.
- [notifications.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/notifications.md) — the body markup, sizes and counts
  a notification may use, and how it names its conversation.
- [extensions.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md) — the current Rhai script host and the
  planned extension architecture.
- [extension-ports.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extension-ports.md) — where each of Dakota's GNOME
  Shell extensions lives in Tuna (built-in, Tuna extension or elsewhere)
  and how its settings carry over.
- [valent-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/valent-parity.md) — Valent compared with GSConnect,
  feature by feature, and what Tuna does about the gaps.
- [ci-runners.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/ci-runners.md) — the self-hosted CI runners and fork
  isolation.
- [ci-fast-iteration.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/ci-fast-iteration.md) — trying guest-side changes
  in one reused karnataka VM (`scripts/tuna-corral-sync`) before you push.
- [reference-repos.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/reference-repos.md) — read-only reference checkouts
  (niri, cosmic-comp, Mutter, GNOME Shell); never copy their source.
- [research/README.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/research/README.md) — evidence rules for research
  notes and upstream reports.
- [upstream-reports/bazaar-launcher-entry.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/upstream-reports/bazaar-launcher-entry.md)
  — why install progress on Bazaar's dock icon is left to Bazaar (#1712),
  with the issue and merge request drafts to file there. Not filed yet.
- [upstream-reports/pipewire-gst-src-silent-disconnect.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/upstream-reports/pipewire-gst-src-silent-disconnect.md)
  — `pipewiresrc` stops without a bus error when the daemon goes away
  (#3289). Not filed yet.
- [upstream-reports/taildrive-lists-peers-that-cannot-share.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/upstream-reports/taildrive-lists-peers-that-cannot-share.md)
  — why Tailnet files lists a phone that fails with "Not Found" (#3599).
  Filed as [tailscale/tailscale#23481](https://github.com/tailscale/tailscale/issues/23481).
- [visual-capture-refresh.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/visual-capture-refresh.md) — how README and
  walkthrough media are produced and refreshed.
- [visual-capture-matrix.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/visual-capture-matrix.md) — which frame
  covers each ledger row and walkthrough state
  (`scripts/tuna-visual-capture --check-matrix`).
- [walkthrough-template.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/walkthrough-template.md) — the template
  `scripts/tuna-capture --render-walkthrough` fills.
- [site.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/site.md): how `scripts/tuna-site` builds the GitHub Pages
  site from CI artifacts and committed media, and how it is deployed.

## Parity and v1 qualification

- [parity-ledger.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity-ledger.md) — the ledger's rules and format. Each GNOME 51
  capability is a file in [parity/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity) with its status and the tests
  that prove it; CI checks them.
- [gnome-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/gnome-parity.md) — pixel measurements against GNOME 51,
  element by element.
- [settings-map.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/settings-map.md) — how GNOME 51 GSettings schemas map
  to Tuna Desktop behaviour.
- [dock-and-blur.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/dock-and-blur.md) — the built-in Dash to Dock and
  Blur my Shell: how to turn them on, which of the extensions' keys are
  honoured, and how they work.
- [color-filters.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/color-filters.md) — Tuna's colour-vision filters
  (#1643), a Tuna extension beyond GNOME 51: keys, matrices and where the
  compositor applies them.
- [shake-to-find.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/shake-to-find.md) — shake to find the pointer
  (#1647), a Tuna extension beyond GNOME 51: the key, KWin's detector
  and how the compositor enlarges the cursor.
- [settings-desktop-inventory.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/settings-desktop-inventory.md) — every
  `gsettings-desktop-schemas` 51 key and its status; checked by
  `scripts/tuna-settings-inventory-check`.
- [gnome-settings-audit.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/gnome-settings-audit.md) — GNOME 51 Settings
  and feature gap re-audit against a named main commit.
- [v1-variant-qualification.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/v1-variant-qualification.md) — which
  TunaOS variants qualify, per image digest.
- [vm-lifecycle.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/vm-lifecycle.md) — the Marlin VM lifecycle proof run by
  the `marlin-vm` CI jobs.
- [corral-journey.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/corral-journey.md) — the daily-driver journey on a
  published image in a Corral VM.
- [accounts-matrix-journey.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/accounts-matrix-journey.md) — a Matrix
  account added in Settings in an Ohio VM, checked on D-Bus and on the
  server (#1546); run of 2026-12-09 in
  [accounts/2026-12-09-matrix-journey](https://github.com/tuna-os/tuna-desktop/blob/main/docs/accounts/2026-12-09-matrix-journey/README.md).
- [identity-vm-journey.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/identity-vm-journey.md) — `tuna-identityd`
  between two people on three Ohio VMs, with SAS done by hand in a Matrix
  client (#1547); no run recorded yet.
- [marlin-tuna-nightly.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/marlin-tuna-nightly.md) — the nightly run
  against the published Marlin Tuna image.
- [upgrade-recovery.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/upgrade-recovery.md) — the upgrade, rollback and
  crash-recovery proof behind the release safety-net gate.
- [soak.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/soak.md) — endurance evidence and the bounded nightly soak.
- [datetime-proof.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/datetime-proof.md) — Date & Time qualification gates.
- [niri-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity.md) — scroll mode compared with niri.
- [experimental-modes.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/experimental-modes.md) — the window layouts beyond
  GNOME 51: scrolling and the Mosaic experiment.
- [window-minimize-qualification.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/window-minimize-qualification.md) —
  minimize and restore against GNOME Shell 51.
- [greeter.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/greeter.md): the Tuna greeter that replaces GDM's GNOME
  Shell login screen, its proof, and the parity checklist against GDM 51.

## Feature notes

How one feature matches GNOME 51 and how it is proved. New notes go in
[`testing/`](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing); older ones still sit at the top of `docs/`.

- [accessibility-shell.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/accessibility-shell.md) — GTK accessibility
  preferences and indicator.
- [brightness-contract.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/brightness-contract.md) — the
  `org.gnome.Shell.Brightness` adapter.
- [input-capture.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/input-capture.md) — `org.gnome.Mutter.InputCapture`.
- [modal-dim.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/modal-dim.md) — attached modal parent dimming.
- [network-agent.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/network-agent.md) — the NetworkManager secret agent.
- [portal-screenshot-consent.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/portal-screenshot-consent.md) — Screenshot
  portal consent through the installed backends.
- [portal-service-channel.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/portal-service-channel.md) — the
  `org.gnome.Mutter.ServiceChannel` bootstrap for the portal backend.
- [wellbeing-effect-protocol.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/wellbeing-effect-protocol.md) — GNOME 51
  semantics of the wellbeing grayscale and fade effects.
- [window-lifecycle.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/window-lifecycle.md) — window map and destroy
  effects.
- [xwayland-on-demand.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/xwayland-on-demand.md) — XWayland socket
  activation.
- [testing/accessible-bounds.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/accessible-bounds.md) — padded
  containers whose controls GTK 4.22 reports off their drawn positions.
- [testing/bluefin-atspi-scope.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/bluefin-atspi-scope.md) —
  pinned Project Bluefin AT-SPI scenario inventory and dispositions (not a
  pass result).
- [testing/cursor-v1-integration.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/cursor-v1-integration.md) —
  cursor qualification.
- [testing/frame-callback-clock.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/frame-callback-clock.md) —
  frame callback timestamps from the presentation clock.
- [testing/ibus-properties.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ibus-properties.md) — IBus panel
  properties.
- [testing/idle-event-sources.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/idle-event-sources.md) —
  compositor idle wake scheduling.
- [testing/keyboard-input-aids.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/keyboard-input-aids.md) —
  Sticky, Slow, Bounce and Mouse Keys.
- [testing/keyboard-native-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/keyboard-native-parity.md) —
  source audit of keyboard accessibility against Mutter 51.
- [testing/multitasking-preferences.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/multitasking-preferences.md)
  — GNOME multitasking preferences in the live session.
- [testing/native-sound-proof.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/native-sound-proof.md) — media
  keys and output volume.
- [testing/notification-action-lifecycle.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/notification-action-lifecycle.md)
  — notification actions.
- [testing/screenshot-flash.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/screenshot-flash.md) — screenshot
  flash feedback;
  [testing/screenshot-flash-proof.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/screenshot-flash-proof.md)
  runs its proof.
- [testing/screenshot-keyboard.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/screenshot-keyboard.md) —
  keyboard control of the screenshot selection.
- [testing/wellbeing-effects.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/wellbeing-effects.md) — wellbeing
  grayscale and fade rendering.

## Performance

- [performance-profiling.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/performance-profiling.md) — profiling CPU,
  frame cost and memory locally, and what the CI gates measure. Start here.
- [perf/README.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/README.md) — paired GNOME 51 resource samples, the
  regression gate and how budgets ratchet.
- [hardware-qualification.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/hardware-qualification.md) — runbook and
  recorder for physical-GPU lifecycle and paired performance runs (#1049).
- [perf/budgets.json](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/budgets.json) — enforced budgets
  ([ADR 0009](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0009-performance-regression-budgets.md)); only ratchet
  tighter.
- [perf/compositor-overview-tracing.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/compositor-overview-tracing.md)
  — overview action-to-scanout tracing.
- [perf/gnome-overview-sysprof.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/gnome-overview-sysprof.md) — GNOME
  Shell's own Sysprof scopes in the paired VM.
- [perf/corral-guest-aggregate-cpu.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/corral-guest-aggregate-cpu.md)
  — guest CPU observer for Corral VMs.
- [perf/corral-installed-visual-capture.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/corral-installed-visual-capture.md)
  — visual capture of an installed fixture.
- [perf/corral-benchmark-disk.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/corral-benchmark-disk.md) —
  exporting a paired benchmark disk from the performance workflow.

## Security

- [security-model.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md) — threat model, trust boundaries,
  known limitations and release gates. Start here for any change to lock,
  capture, portals, D-Bus caller checks or extensions.
- [capture-security.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/capture-security.md) — screen capture admission
  and revocation; recorded run manifests in
  [capture-evidence.json](https://github.com/tuna-os/tuna-desktop/blob/main/docs/capture-evidence.json) and
  [capture-security-evidence.json](https://github.com/tuna-os/tuna-desktop/blob/main/docs/capture-security-evidence.json).
- [remote-desktop.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/remote-desktop.md) — remote desktop consent and
  input; recorded run manifest in
  [remote-desktop-evidence.json](https://github.com/tuna-os/tuna-desktop/blob/main/docs/remote-desktop-evidence.json).
- [privacy-enforcement.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/privacy-enforcement.md) — camera, microphone
  and sound-output kill switches.
- [security/lock-conversations.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/lock-conversations.md) —
  lock-screen authentication conversations.
- [security/pam-conversation-relay.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/pam-conversation-relay.md),
  [security/private-pam-helper.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/private-pam-helper.md),
  [security/auth-consumer-foundation.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/auth-consumer-foundation.md),
  [security/password-owner-epoch.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/password-owner-epoch.md),
  [security/fingerprint-prompt-guards.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/fingerprint-prompt-guards.md)
  — the PAM authentication path, piece by piece.
- [security/ime-lock-boundary.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security/ime-lock-boundary.md) — keys
  the input-method bridge returns never cross the lock boundary.
- [../SECURITY.md](https://github.com/tuna-os/tuna-desktop/blob/main/SECURITY.md) — reporting a vulnerability.

## Design decisions (ADRs)

[adr/README.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/README.md) holds the decision register and the ADR
format. Architecture decisions are recorded there, not in other documents.

- [0001](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0001-nested-backend-smithay-pin.md) — nested backend and the
  pinned Smithay revision. Decided.
- [0002](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0002-shell-control-ipc-envelope.md) — shell-control IPC
  envelope and activation tokens. Decided.
- [0003](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0003-nested-supervision-and-recovery.md) — shell supervision
  and recovery. Decided.
- [0004](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0004-no-split-preserve-seams.md) — one repository with
  extraction seams. Decided.
- [0005](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0005-control-socket-peer-authentication.md) — control-socket
  peer authentication. Decided.
- [0006](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0006-gtk4-libadwaita-shell.md) — the shell uses GTK4 and
  libadwaita. Decided; that shell is now deprecated (0027).
- [0007](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0007-gnome51-marlin-baseline.md) — GNOME 51 baseline on
  TunaOS Marlin. Decided.
- [0008](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0008-v1-beta-track-and-release-scope.md) — beta track and v1
  scope across TunaOS variants. Decided.
- [0009](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0009-performance-regression-budgets.md) — GNOME-relative
  performance budgets with a ratchet. Decided.
- [0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md) — trusted shell, lock and
  portal identity under one UID. Accepted for v1.
- [0011](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0011-lock-auth-and-capture-grant-lifecycle.md) — lock/auth and
  capture grant lifecycle. Accepted for v1.
- [0012](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0012-out-of-process-panel-applet-contract.md) — out-of-process
  panel applet contract. Proposed.
- [0015](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0015-off-main-loop-hardware-cursor.md) — hardware cursor off
  the compositor's main loop. Accepted.
- [0016](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0016-scroll-mode-vertical-workspaces.md) — scroll mode stacks
  workspaces vertically, as niri does. The vertical slide and the
  Page_Down/Up binds are accepted and implemented; the rest is proposed.
- [0017](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0017-google-drive-gvfs-backend.md) — Google Drive returns to
  Files through a Drive v3 gvfs backend. Accepted, not implemented.
- [0018](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0018-rune-ui-framework-evaluation.md) — Rune does not replace
  GTK4 and libadwaita in the shell. Superseded by 0027.
- [0019](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0019-scroll-mode-output-model.md) — scroll mode keeps a
  strip per output on one shared workspace list. Proposed.
- [0020](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0020-cloud-drive-service.md) — cloud drive D-Bus contract, with
  the sync engine behind a trait. Accepted for the contract, mock,
  record store, new local files, WebDAV engine, schedule, account and service
  process slices, and for the OneDrive and Google Drive engine choice.
- [0021](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0021-dynamic-screencast-target.md) — switching what a running
  screencast shows needs its own consent. Declined for now.
- [0022](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0022-attended-remote-assistance.md) — attended remote help over
  p2panda: attended only, no default relay, and consent stays with the
  portal. Accepted for the invitation slice.
- [0023](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0023-remote-assistance-pairing-handshake.md) — pairing handshake
  for remote help: a password-authenticated key exchange over the code, then
  identity signatures. Accepted after a security review; only the handshake,
  the signing method and the LAN transport library are built.
- [0024](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0024-runa-polkit-keyring-consent.md) — polkit, keyring, network
  password and consent dialogs in Runa, the proof of concept on Rune: shared
  service code, refusal where a dialog is missing, and where passwords may go.
  Accepted as the design; the first version is in `runa/`. In the
  owner's security review all five dialogs stay; on
  2026-12-29 the owner approved real passwords in real login sessions.
- [0025](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0025-runa-lock-screen.md) — the Runa proof of concept draws its
  own lock screen; the compositor keeps the lock and PAM, and the session
  stays locked if Rune cannot draw. Accepted; an agent
  reviewed it for security, and what it found is fixed.
- [0026](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0026-shell-control-named-features.md) — new shell-control
  messages are named features in their own files, not protocol minors.
- [0027](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0027-rune-shell.md) — the shell is Runa, drawn with Rune. The GTK
  shell is deprecated. Decided 2026-12-26, in effect.
- [0028](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0028-remote-assistance-consent-and-view-only.md) — remote help
  consent and view-only: a prompt that names the helper, then the ScreenCast
  portal, and frames over the paired connection. Accepted on the maintainer's
  behalf; steps 1 to 3, 4a, 4b-i, 4b-ii, 5, 6a, 6b and 6c are built.
  The granted screen is sent to the paired helper, whose app shows it.
- [0033](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0033-app-keys-in-identity-binding.md) — apps' own public keys
  in the signed Matrix identity binding, added by the Accounts portal after
  consent; private keys do not move. Proposed; needs the owner's review.
- [0032](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0032-live-compositor-replacement.md) — live `tuna-compositor`
  replacement without dropping clients: compares `exec` fd handoff + state
  serialisation, `tuna-session` socket holding, and no live replacement
  (adopted). Declined for now (#3516), ruled on the maintainer's behalf; no
  code changes.
- [0034](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0034-shell-access-backend.md) — the shell as the
  `impl.portal.Access` backend for all permissions, so the question follows
  Dark Style. Accepted, ruled on the maintainer's behalf, and implemented
  (#3589).
- [0031](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0031-kms-overlay-planes.md) — KMS overlay planes for
  non-fullscreen clients extend the `GbmBufferedSurface` path, not
  `DrmCompositor`. Accepted for the first slice; the commit is not built.
- [0030](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0030-remote-assistance-control.md) — remote help control: a
  second consent, then keys and pointer through the RemoteDesktop portal.
  Accepted on the maintainer's behalf, not an independent audit; steps 1 to 4
  (the messages, the control consent, the input path and both apps' control
  UI) are built, and the input path's gate has passed in CI. Control has not
  been tested with the apps against the real `tuna-assisted`.
- [0037](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0037-remote-assistance-internet-use.md) — remote help over the
  internet: plain iroh, a pasted invitation and a relay the person sets.
  Proposed; the invitation text and relay setting are built as library code,
  and the endpoint and path rule only for tests. No internet use is built.
- [0035](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0035-agent-screens.md) — agent screens, an opt-in headless
  desktop for coding agents with sandboxed apps and a viewer in the Agents
  app. Accepted for the design; only the [sandbox](https://github.com/tuna-os/tuna-desktop/blob/main/docs/agent-screens.md) is built,
  off by default and in no package.
- [0029](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0029-runa-tuna-proof-of-concept.md) — a proof of concept of the
  shell on Rune, in a workspace of its own. Done: 0027 follows from it.

Design proposals, not yet decisions:

- [design/accounts-collab-office.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/accounts-collab-office.md) —
  Matrix accounts beside GNOME Online Accounts, a p2panda identity bound
  to the Matrix ID, an accounts portal, and the TunaOS office suite in
  Ohio. Accepted.
- [design/clipboard-history.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/clipboard-history.md) — GNOME's
  clipboard feedback and history mockup in Tuna: compositor-owned
  history, a top-bar indicator and popover, off by default. Proposed.
- [design/session-restore.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/session-restore.md) — window
  placement and app relaunch after logout and reboot: upstream state
  (xdg-session-management, Mutter 51, GTK 4.24/4.26, gnome-session, the
  SaveRestore portal) and Tuna's slices. Proposed.
- [design/ahead-of-gnome.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/ahead-of-gnome.md) — GNOME's
  experimental and backlog shell ideas Tuna could ship first, off by
  default, ranked by value per effort. Proposed.
- [design/search-result-composition.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/search-result-composition.md)
  — how app results, SearchProvider2 provider sections and Compass
  compose in the overview: sources, ordering, caps, deduplication,
  timeout/failure, and which behaviours are emergent rather than chosen
  (#1758).
- [design/accounts-sso.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/accounts-sso.md) — single sign-on:
  one sign-in at an identity provider, one "Add account" from an address
  that creates a linked group of GOA accounts, and the self-hosted stack.
  Proposed; Stalwart as the identity provider decided 2026-12-10. Decided
  2026-12-23: no Google or GitHub sign-in for every family service, a
  static Tuna accounts file (or manual entry) to name a Nextcloud, and a
  documented "disable in both places".
- [design/accounts-cloud-login.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/accounts-cloud-login.md) —
  signing in to the computer with Google or a server account. Decided
  2026-12-10: our own stack (tuna-os/tuna-auth); the authd, SSSD and
  our-own comparison is kept as background.
- [design/auth-primitives.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/auth-primitives.md) — every
  authentication and authorization primitive of the Tuna login stack, the
  components to reuse, the open standards we commit to, and coexistence
  with SSSD for FreeIPA and Active Directory. Decided 2026-12-10.
- [design/mdm.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/mdm.md) — device management, future: policy
  surfaces, enrolment, compliance reporting and candidate servers.
  Research.
- [design/remote-assist.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/remote-assist.md) — Quick Assist-style
  attended help over p2panda: invitations, verified identity and consent on
  the existing portal path (#1825). Only the pairing library, the LAN
  transport and the service exist, none installed;
  [ADR 0022](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0022-attended-remote-assistance.md) has the decisions.
- [design/extensions-marketplace.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/extensions-marketplace.md) —
  finding, installing and updating Tuna extensions from a signed
  catalogue: verification, permission prompts, revocation and the
  untrusted-code threat model (#1574). Proposed; waits for spek 005
  (its other prerequisite, #1573, is met).

## Releases

- [release.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/release.md) — the release runbook and notes template.
- [release-rollback.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/release-rollback.md) — recovering from a bad
  release.
- [releases/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/releases) — notes for each published prerelease.
- [reviews/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/reviews) — the visual review each release tag requires;
  copy [reviews/TEMPLATE.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/reviews/TEMPLATE.md).

## Reports and evidence (dated, historical)

Snapshots of one run, commit or date. Read them for history and
provenance; take current state from the living documents above.

- [perf/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf) dated reports:
  [CPU investigation](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/2026-10-08-cpu-investigation.md),
  [overview card workers](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/2026-10-10-overview-card-workers.md),
  [stock VM acquisition](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/2026-10-10-stock-vm-acquisition.md),
  [CPU parity attribution](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/2026-10-15-cpu-parity-attribution.md),
  [preview chrome bounds](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/2026-10-16-preview-chrome-bounds.md),
  [gate variance](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/2026-10-29-gate-variance.md), and the paired sample
  bundles in `perf/2026-10-0*/`.
- [soak/2026-10-31-24h/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/soak/2026-10-31-24h/README.md) — the first 24-hour
  endurance soak.
- [marlin/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/marlin) — dated evidence bundles from Marlin VM runs (journeys,
  settings, privacy, RDP, polkit, published-image diagnosis, the 2026-12-28
  smart-card image probe record).
- [variants/2026-10-31/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/variants/2026-10-31) — variant qualification
  matrices and receipts.
- [gnome-parity/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/gnome-parity) — paired GNOME 51 frames behind
  [gnome-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/gnome-parity.md).
- [niri-parity/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity) — paired niri frames behind
  [niri-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity.md).
- [testing/frame-callback-clock/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/frame-callback-clock) — the
  baseline behind [testing/frame-callback-clock.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/frame-callback-clock.md).
- [test-coverage/2026-10-04-initial-baseline.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/test-coverage/2026-10-04-initial-baseline.md)
  — the first measured coverage baseline.
- [visual-capture-corral-request.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/visual-capture-corral-request.md) — a
  2026-10-29 request for installed-image captures.
- [walkthrough/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/walkthrough) — walkthrough and README media;
  `walkthrough/manifest.json` is historical.
