---
sidebar_position: 83
title: "Marlin VM lifecycle proof"
mdx:
  format: md
---

The `marlin-vm` CI job's lifecycle leg installs the ordinary Marlin
preview image built from source, then a CI-only fixture layer
(`packaging/marlin/vm-lane/Containerfile`). The layer gives the image the
published `marlin:tuna` login path: stock GDM with tunaOS's tuna-flavor GDM
steps (`tunaos.toml` `[desktops.tuna]` `after_install`: greeter theme
overlay, `FallbackSession=tuna` with version-appropriate global account
templates, every other session hidden, and `gdm-smartcard` through sssd's
`pam_sss.so`), vendored byte-for-byte in
`packaging/marlin/vm-lane/tunaos/` from tunaOS d98ed1e09b61635a2a9b115ce559944e42f97d74
(the smart-card hook and its sysusers file from
ddc672f3e00d58fb2d441212237bf61d66e35118, tunaOS#6149), on the package's
own `Tuna Desktop` session entry. The fixture account has no saved session.
No autologin or initial session exists: the lane drives GDM's user list and
types the fixture password exactly as the published-flavor nightly does
(`V-GREETER-LIST`, `V-GDM-FALLBACK`, `V-GDM-LOGIN`;
`docs/marlin-tuna-nightly.md`), from the same `scripts/tuna-vm-lane` code.
Logout must return to that GDM greeter. The ordinary lifecycle row
retains five pristine boots, the default GPU, the tour and all aggregate
gates. The fresh-account journey and the app-integration boot run in parallel
on the `marlin-vm-integration` leg, which builds the same ordinary fixture
image fresh from the run's own package and is required whenever `marlin-vm`
is selected. These ordinary lifecycle fixtures do not change the shipped
preview image; the independent paired DEV profiles and the separate required
DEV colour row below are separate members of the same existing VM producer.
GDM's session worker opens a journal stream for `gdm-wayland-session`,
forwarded to the serial port. The fixture's session environment comes from
`environment.d`,
which gdm-wayland-session imports from the user manager; the per-login Orca
test secret comes from a user environment generator.
The ordinary CLI profile is `--profile lifecycle` (the default); its matrix
member is the `marlin-vm` artifact.
On the lifecycle leg the fixture image gets one more layer,
`packaging/marlin/vm-lane/Containerfile.lifecycle`, which appends
`TUNA_HW_CURSOR=1` (#1931, ADR 0015) to `/usr/share/tuna-vm/environment.conf`
(the integration, autotz, suite-search, core-apps, colour, explicit-sync, and
`tuna-reference` legs add the same flag in their own layers, and the
smartcard-unlock leg in `Containerfile.smartcard-hw-cursor`, below), so the
compositor moves the hardware cursor on its `tuna-input` thread. Each of the lifecycle leg's own boots (not the
integration leg's `--app-integration` boot, which gates its flag through
`app-hw-cursor`) then fails V-DISPLAY-MANAGER unless that thread exists and no
cursor-plane call was refused (`hw-cursor.json`). No cursor plane has to be in
use.

The `smartcard-unlock` leg builds
`packaging/marlin/vm-lane/Containerfile.smartcard-hw-cursor` on its smart-card
fixture, which appends the same `TUNA_HW_CURSOR=1`. Its current-build boot
requires the flag, the `tuna-input` thread and no refused cursor-plane call
(`hw-cursor.json`), failing `V-DISPLAY-MANAGER` otherwise. The `hw-cursor.json`
of runs 52698903219, 52705251498 and 52725983242 shows the thread and no
problems.

The lifecycle leg drives the image's own Arch Orca 51 through every
V-ORCA-* gate the parity ledger cites. The fixture layer refuses to build
unless the coherently upgraded image has `orca` 51 or newer, `at-spi2-core`
2.58.6 or newer and AT-SPI's genuine Python overrides. Before the native
keyboard, shell navigation and lock-privacy gates, the guest's
`orca-provenance` receipt (`lifecycle/orca-runtime-provenance.json`)
requires the live reader's `org.gnome.Orca1.Service` version to be the
installed package's (Arch builds the signed git tag, so it appends
`(rev <short hash>)`), and the loaded AT-SPI version and override package
to match. Arch `extra` has shipped `orca 51.2-1` since 2026-11-21, so the
separate `marlin-vm-orca51` leg, which built upstream Orca 51.0 from source
while Arch shipped Orca 50, is retired. The published-flavor nightly keeps
its activation and logout Orca scope.

## Required native Core applications

The native Core consumer belongs to the `marlin-vm` lane but is not a member
of its matrix. `scripts/ci-select-lanes` emits `core_apps`: true whenever
`marlin-vm` runs on push, schedule and dispatch, and on a pull request only
when the change also touches the consumer's source, guest observers or image
transport (`CORE_APPS_SOURCES`). A dispatch with `core_apps_only` sets it and
skips the `marlin-vm` matrix. The flag selects three jobs together, using
the original same-run `arch-package` producer:

| Job | What it does |
|---|---|
| `core-apps-image` (`native-core-apps-image`) | Builds the one image, admits it, and exports it as an OCI archive with its image ID and base digest |
| `core-apps-leg` (`native-core-apps-<leg>`) | One boot per leg: loads that archive, requires the exact image ID, repeats the admission, installs it with bootc and runs only its leg |
| `native-core-apps` | Joins every leg's receipt and is the only place `V-CORE-APPS` is stated |

The consumer's legs use only `--profile core-apps`: it has no Colour, protocol
or reference-pair dependency. Full Core does not gate the independently routed
`marlin-vm-autotz` row ([below](#required-independent-native-automatic-timezone)),
whose `--profile autotz` boot uses the ordinary fixture image without this layer.

`core-apps-image` adds `Containerfile.core-apps` after the ordinary fixture
layer, with the same build, GDM overlay, inspection and admission steps as
the lifecycle rows (shared `&vm-…` run blocks in `ci.yml`).
It also appends `TUNA_HW_CURSOR=1` (#1931, ADR 0015) to
`/usr/share/tuna-vm/environment.conf`, so every current-build leg's compositor
moves the hardware cursor on its `tuna-input` thread. After the session
ownership probe on `--profile core-apps`, `scripts/tuna-vm-lane` calls
`hw_cursor_problems` with `label=f"core-apps-{a.core_leg}"` and
`require_flag=True` (reusing `packaging/marlin/vm-lane/tuna-vm-lifecycle`'s
`hw-cursor` action), writing `hw-cursor.json` and failing
`V-DISPLAY-MANAGER` (and thus the leg's `core-apps-leg.json` receipt) unless
the flag reached the compositor, that thread exists, and no cursor-plane call
was refused. No cursor plane has to be in use.
Only that layer installs all 28 original applications and their full domain
dependencies through the guarded installer, with `CORE_APPS=1` and the actual
`CORE_APPS_SOURCE_COMMIT`. The ordinary fixture layer already creates the
UID1000 account in `wheel` (the native automatic-timezone row needs it too);
the installer requires that baseline, records that it changed no group, and
adds no polkit rules.
The lifecycle row retains that same account, five pristine boots, default
GPU, feature tour and aggregate gates; the integration row retains the
fresh-account journey and the app-integration boot.
Normal preview installation still invokes the packaged GeoClue policy helper
after package installation, before the fixtures are layered.

### Legs

One boot cannot drive 28 applications inside the VM job's 60 minutes. Run
42395487640 took 10 min 46 s to set up, 68 s to boot and log in, then 139 s,
86 s and 173 s for Fonts, Calculator and Image Viewer: about 136 s per
application with gaps, so 28 need about 63 minutes of the 48 that remain. The
consumer therefore runs as parallel boots of the same image, split by domain
(`scripts/lib/core_apps_legs.py`, `LEGS`). The data domain alone is split
again, into `data` and `calendar`; each boot prepares its own fixture and
runs only its own applications' journeys:

| Leg | Domains | Applications | Expected job time |
|---|---|---|---|
| `basic` | basic | Fonts, Calculator, Image Viewer, Document Viewer, Settings | about 23 min |
| `data` | data | Files, Text Editor, Console, Contacts | see below |
| `calendar` | data | Calendar | see below |
| `media` | media | Audio Player, Music, Video Player, Camera, Document Scanner | about 23 min |
| `system` | system | Connections, Software, Disks, System Monitor, Logs, Disk Usage Analyzer | about 26 min |
| `web` | web, autotz | Web, Characters, Maps, Weather, Clocks, Tour, Help, then automatic timezone | about 31 min |

The times are 12 minutes to a logged-in session plus 136 s per application
(and the timezone domain's bounded waits); at the slowest measured
application (173 s) the largest leg still needs about 35 minutes. Only three
applications have been timed, and a leg's setup now loads an archive instead
of building, so these are estimates until a full run. `web` and `autotz` stay
in one boot because they share one GeoClue static source and its restoration.
The job limit is unchanged.

The data domain's journeys are far longer than that estimate. Run
51881180048 spent its 2400 s leg budget with Files at 425 s, Text Editor at
338 s, Console at 407 s and Calendar unfinished at 1223 s, before Contacts
started; 1216 s of it was accessibility `tree` calls (573 of them, about 3 s
each for Calendar). `data` and `calendar` have not been timed as separate
legs yet.

Each leg is `--profile core-apps --core-leg <leg> --require-kvm --boots 1
--strip-image …`, without a tour, published-image mode, fresh-account journey
or soak; a Core boot without a declared leg is refused. Before QEMU starts the
host generates one nonce and one new blank 512 MiB removable USB disk with
serial `TC397-<nonce[:14]>`; the leg's consumer receives that same nonce.
Original system disks and default devices are unchanged. Inside the boot
nothing per application changes: the domain's principal operation, the IME
proof with host OCR, the scale pass, lock and unlock, frontend restart and
owned-fixture cleanup are the same code. `Desktop.run` partitions the guest's
installed inventory, fails on an installed application no leg declares or a
declared one that is not installed, runs its leg's domains, and requires its
results to be exactly its share.

Final immutable-image inspection admits the original package ELFs, lifecycle
and input helpers, all nine Core guest modules, the guarded installer, packaged
GeoClue policy helper and native-session observer against exact executing
source hashes. The actual stock-GDM, nonroot session and original running ELFs,
installed observer bytes and installer source receipt must agree before real
domain operations qualify. Root dispatch accepts the existing fixed
`core-apps DOMAIN OPERATION JSON` API; diagnostics expose only bounded,
sanitized operation/type/site records. QGA acquisition and execution share
finite absolute deadlines; uncertain child retirement is never replayed.

A leg records `V-CORE-APPS-LEG` in its own `assertions.txt` and writes
`core-apps-leg.json`, pass or fail: its leg and domains, the admitted source
commit and trees, package hash, image ID, base image and member hashes, the
installed inventory it observed (application, package, version, desktop-entry
hash, installation receipt and observer hashes), the applications assigned to
it and the ones it completed, the timezone verdict, every lane assertion of
the boot and the CI run. It never states the matrix. A failed leg's
`V-CORE-APPS-LEG` row names the cause, how many of its applications completed
and any it opened without completing. When the cause is a wait that expired on
an accessibility tree, the row also lists the roles and names last on screen,
dialogs first, in at most 600 characters, without any node's text or any
password field. Any fixture restoration that failed follows. The lane repeats
every failed row, bounded to one line, at the end of the job log: first the
gates it never reached, then the rows that ran and failed. In GitHub Actions the
lane also prints each row that ran and failed as an error annotation titled with
the assertion id, so the cause shows on the run page without the log:
`V-LIFECYCLE`, whose detail names what stopped the lifecycle, is the first. One
last annotation, `Assertions not reached`, lists the ids of the gates it never
reached and the reasons they give. When repeated boots fail, the line before
`repeated boot gate failed` names the boots that returned nonzero and each
failing boot's root causes. The
seconds in the final `FAILED` line are when the session came up, not when the
leg stopped.

The job limit kills a leg without a receipt, so `Desktop.run` has its own
budget of 40 minutes (`LEG_BUDGET_SECONDS`), counted from its start. Once it is
spent, the next guest action or readiness poll fails with
`LegBudgetExhausted`, which names the step it refused and the last operation
before it. The leg then fails through the same row and
`incomplete-core-apps-matrix.json`, never as a pass. Guest operations that only
restore the leg's own changes still run, and the budget ends before the final
cleanup. The job log also gets one line, with the seconds since `Desktop.run`
began, when each of the leg's applications first starts and when it completes.

When the leg ends, passed or failed, the job log also says where its time went
(`native Core time:` lines, retained as `core-apps-time-profile.json`): for each
application, its seconds, and the count and seconds of each kind of guest call.
An application's time runs from its first start to the next one's; `setup` is
the time before the first. What is not in a guest call is host work: waits,
QEMU frames and input.

Each leg also uploads `native-core-apps-evidence-<leg>`, a small copy to
diagnose a failure from (`core_apps_legs.py evidence`). Its `timeline.json`
lists every numbered file of `core-apps/` with its size, time and the gap since
the previous one, totals per label, and what was refused or left out. Beside it
are `assertions.txt`, `core-apps-leg.json`, the incomplete matrix with each
completed application reduced to its id, the failure files, and then the JSON
and PNG files leading up to the failure, newest first. A leg's copy holds at
most 800 files and 96 MiB (`EVIDENCE_MAX_FILES`, `EVIDENCE_MAX_BYTES`). It is
diagnostic only: it states no verdict and the join never reads it. The full
`native-core-apps-<leg>` artifact is still the complete record.

`native-core-apps` runs whenever the consumer was selected, whatever happened
to the image job and the legs (`core_apps_legs.py join`). It passes only when

- the image job and the leg matrix both ended in success;
- every declared leg has exactly one receipt from this run, and it passed;
- every receipt names the same identity, and that identity is this run's
  commit, the image the image job exported and the package it was built from;
- the installed inventory partitions cleanly, each leg's assignment is its
  share of it, and the legs' completed applications are that inventory
  exactly: none missing, none completed by two legs, none outside it;
- the timezone domain is qualified by its leg and claimed by no other.

Only then does its `assertions.txt` record `V-CORE-APPS`,
`V-CORE-APPS-BASIC`, `-DATA`, `-CALENDAR`, `-MEDIA`, `-SYSTEM`, `-WEB` and
`V-CORE-APPS-AUTOTZ` as pass; on any failure all eight are written as fail,
with each leg's own state in the description and in `join.json`. An absent,
skipped, cancelled or failed leg therefore fails the join. `ci-gate`
(`core-apps-gate` on a `core_apps_only` dispatch) fails
when the consumer was selected and the join did not succeed, including a
skipped join. `parity-ledger` needs the join, runs only if it succeeded
whenever it was selected, and reads its `assertions.txt`; no ledger row cites
these ids yet, and a row that does also needs the consumer selected on the
pull requests that run the ledger.

Receipts and frames live under `vm-lane-artifacts/core-apps/` in each
`native-core-apps-<leg>` artifact; `native-core-apps` holds the verdict and a
copy of every leg receipt, and `native-core-apps-image-evidence` the image
job's base verification, GDM provenance and admission. This is DEV same-run
package/image/source admission, not signed-release qualification or a claim
of native runtime success; the real admitted Core run remains required.

The speech lane invokes the pinned package factory through `bash`; the
factory checkout's script execute bit is not an admission prerequisite.
Its actual native package build and all speech gates remain required.

## Installed strip captures

The strip probe binds the original native processes and all three installed
fixture helpers to the selected package, source and final image. Both PNG and
PPM acquisitions must pass all 25 original body-color samples; the captures
remain separate acquisitions, not presentation-latency proof.

A real notification can cover those pixels. Before acquiring a frame, the
probe may acknowledge its visible banner through ordinary QMP input:
Super+N, Tab, then Return only after the original shell's public Close
button is observed focused and sensitive. The read-only AT-SPI observer
binds the control's bounds to original process/bus identities, never
notification content. Every pixel check and the existing 10-second capture
and 120-second phase deadlines remain unchanged. No notification policy or
failure log is disabled; acknowledging a banner does not qualify whatever
operation produced it.

Banners queue, as in GNOME's message tray: the shell shows one at a time and
never times out a critical one, so closing it drops the next into the same
layer. The probe closes each in turn, as a user would. The observer reports
each Close control's accessible object path, which names that widget
instance and not its content; the shell builds a new card for every banner
it shows. A Close instance receives Return at most once. When the banner
layer is still there 0.6 s after Return, the probe observes it again. A new
Close instance gets the same Super+N, Tab and focused-Return sequence. The
one it already activated is never activated again, and the capture deadline
then fails the case. In marlin-vm run 44442598008, uupd failed three times
and queued three critical "Some System Updates Failed" banners. The probe
closed only the first, and the next one covered the frame until
`V-STRIP-INSTALLED` timed out.

A banner can also drop in while a strip step holds a button. No key reaches
the shell then, so the probe acts as a user who lets the drag go first. The
stationary edge hold stops at the first observation that shows a banner. The
probe then cancels the held titlebar move with the actual VT round trip of the
`07-vt-cancel` step. That cancel restores the strip viewport, and every
original rectangle must match the pre-drag ones before the button comes up.
With no button held, the probe closes each banner with the same focused Close
sequence and records it as `released-12-stationary-delta-revealed`. It then
runs the edge hold again from the banner-free sample, and
`held_step_interruptions` counts each restart. The 120-second phase deadline
bounds the retries. In marlin-vm run 44656894802, uupd's fourth start hit
its start limit. Its `OnFailure` banner arrived 7 s into the edge hold, and
the capture refused to send keys while the button was held.

Those uupd runs were the lane's own doing. The G-DATETIME-MANUAL probe that
runs just before the strip used to set the guest clock 2 h 7 min ahead, and
a jump forward fires every calendar timer it skips: uupd.timer
(`OnCalendar=*-*-* 04:00:00`) started uupd whenever the probe ran between
about 01:53 and 04:15 UTC. The probe now sets the clock back, and its gate
fails if any timer fires ahead of the real time (docs/datetime-proof.md).
The banner handling stays for banners from any other source.

The column-height capture also submits a real critical notification through
the session's public notification service. It cannot pass until the original
shell shows the fixed public fixture title, its sensitive Close button receives
the actual QMP Return action, and the banner disappears. Only a boolean title
comparison is retained. This control exercises the recovery path even when
nothing else shows a banner; it shares the same capture deadline
and still requires every original PNG and PPM color sample afterward.

Close readiness uses GTK4's actual AT-SPI state mapping: an interactive
control advertises `SENSITIVE`, the inverse of its `DISABLED` accessibility
state. GTK4 does not advertise `ENABLED`; requiring that additional bit
would reject a genuinely focused, interactive button. Both observed bits
remain in the receipt, but disabled controls remain ineligible. See the
[GTK4 state mapping](https://github.com/GNOME/gtk/blob/main/gtk/a11y/gtkatspicontext.c).

The published-flavor lane uses these same strict assertions. `--published`
only records acquisition: no old-package or absent-instrumentation branch
can pass by crediting a current-build lane. Every boot manifest explicitly
records `acquisition`, `qualification_mode: "strict"`, `waived_assertions: []`
and `skipped_assertions: []`; the nightly/repeat receipts preserve and
classify every actual boot ([receipt contract](https://github.com/tuna-os/tuna-desktop/blob/main/docs/marlin-tuna-nightly.md)).

## No updater during the lane

uupd.timer still fired on its own when a run reached 04:00 UTC. It has
`Persistent=true` and `RandomizedDelaySec=15m`. In marlin-vm run
46218930518 (gates at about 04:09 UTC) it started uupd at 657 s of guest
uptime. The system update failed without registry access, and uupd.service's
`OnFailure=` companion, `tunaos-uupd-notify@uupd.service` (from the image's
`uupd.service.d/20-tunaos.conf`), posted a critical "Updates failed" banner.
That banner never times out. uupd's `Restart=on-failure` repeated the update
at 730 s and 797 s, and each failure posted another banner. The first banner
appeared 8 s before V-WINDOW-MENU, whose whole-tree AT-SPI search then found
the banner's Close beside the menu's. The standing banners then broke eight
later keyboard, notification and overview gates.

The lane tests Tuna Desktop on the installed image, not the image's updater,
and no gate may depend on the time of day. Both CI test layers
(`packaging/marlin/vm-lane/Containerfile` and `Containerfile.published`)
mask the image's updaters: `uupd.timer`, `uupd.service`, bootc's
`bootc-fetch-apply-updates.timer`/`.service`, and `podman-auto-update`
for the system and (`systemctl --global`) every user. The shipped image keeps
them. `V-NO-UPDATER` (`scripts/tuna-vm-lane`) asks the guest's systemd at
the end of every boot, before the VM quits (`updaters.json`). Every updater
unit must be masked and none may have started this boot. uupd's notifier
may not have started either. Every system timer that is armed or fired this
boot must be one the lane vetted. The vetted timers are archlinux-keyring's
key refresh, man-db, shadow, tmpfiles cleanup, TunaOS's countme and the
lifecycle's own `tuna-vm-suspend`; none updates anything or posts a
notification. Every user timer the session user's manager would arm must be
masked or vetted. Fired timers are read by their monotonic last-trigger
stamp, so the datetime probe's clock changes cannot hide one. The serial
journal must show no uupd log line, no `tunaos-uupd-notify` unit and no
`notify-send` started as a PAM session by a system service, which is how
uupd's notifier reaches the session; the lane's own notifications come from
`runuser`. A new updater timer in the image therefore fails `V-NO-UPDATER`
on every boot, naming the timer, until the test layers mask it or the lane
vets it. Missing evidence is a failure, never a pass.

## Report-only FlatPark suite search

`marlin-vm-suite-search` (`--profile suite-search --require-kvm --boots 1`)
asks what the `J-SEARCH-COMPOSE-*` fixtures cannot: whether the FlatPark builds
of Letters, Tables and Decks are started by an overview search inside their own
Flatpak sandboxes, answer within the shell's 5 s, and open the result (#1756).

**Passed once, report-only.** The first run,
[51395463699](https://github.com/tuna-os/tuna-desktop/actions/runs/51395463699),
failed: the three apps installed, but the search started none of their
providers, because the journey lacked the opt-in that Flatpak's
`DefaultDisabled` requires (below). With the opt-in, the first six assertions
below (all but `V-SUITE-SEARCH-COMPASS`) passed on `main` in
[run 51452332841](https://github.com/tuna-os/tuna-desktop/actions/runs/51452332841)
(commit `e1e96e451c69bb9e2890ff948d533e5e98735055`, 2026-12-23); that run's
overall failure came from other jobs. Its artifact records:

- FlatPark commits (`install.json`): Letters `047081ffae40`, Tables
  `a58ba41abcb0`, Decks `788693448408`.
- Before the opt-in (`before-opt-in.json`), the search started none of the
  three providers.
- Idle exit (`idle.json`): Letters was gone 17.2 s after the journey began to
  watch it, Tables and Decks after 0.2 s. The journey watches one app at a time
  in that order, so 0.2 s means already gone when its turn came, not a 0.2 s
  idle timeout.

Limits of that pass:

- The leg is report-only and the parity ledger does not read it.
- It ran on the source-built Marlin fixture, not a published or Ohio image. The
  base image's own first-boot `Preinstall Flatpaks` service had already
  installed the three apps (`serial.log`), so the journey's install steps found
  them present and did not exercise a download. The session then logged out and
  in, so the pass does not cover a first login.
- `V-SUITE-SEARCH-COMPASS` (#2654) was added after it and has not run on a guest
  yet.
- Lifafa and Mandelbrot are not covered: they wait for their FlatPark entries
  (tuna-os/gtk-office-suite#2836).

`scripts/ci-select-lanes` (`VM_REPORT_ONLY`) adds the leg on schedule and
dispatch only, never on a pull request, merge group or push, and not on a
dispatch with `core_apps_only`. Its job sets `continue-on-error`, and the
parity ledger does not read its artifact: an outage at FlatPark or Flathub, or
an app's own bug, fails the leg alone. It boots the ordinary fixture image,
built fresh as the integration leg's is, plus one layer,
`packaging/marlin/vm-lane/Containerfile.suite-search`, which appends
`TUNA_HW_CURSOR=1` (#1931, ADR 0015) to `/usr/share/tuna-vm/environment.conf`.
After the session ownership probe on a current-build boot,
`scripts/tuna-vm-lane` requires the flag, the compositor's `tuna-input` thread
and no refused cursor-plane call (`hw-cursor.json`), failing
`V-DISPLAY-MANAGER` otherwise. No cursor plane has to be in use.

In the booted guest, `packaging/marlin/vm-lane/tuna-vm-suite-search` adds
FlatPark's signed remote and Flathub (for the GNOME runtime) from their own
`.flatpakrepo` files and installs the three apps' `stable` branch, then
Compass's, with 15 minutes for all downloads and one retry each. Compass comes
last and only its own assertion reports a failed install of it. The session then
logs out and in,
so it meets Flatpak's exports as a preinstalled image's session would.

Flatpak writes `DefaultDisabled=true` into every search provider `.ini` it
exports, and the shell, like GNOME's, leaves such a provider off until its
desktop id is in `org.gnome.desktop.search-providers` `enabled`. **For a user,
a Flatpak-installed provider therefore stays off in the overview until it is
switched on in Settings > Search, or the image ships a default for `enabled`.**
The journey first searches once with the providers as installed and saves which
started (`suite-search/before-opt-in.json`: an observation, not a gate, and not
activation evidence). It then adds the installed apps to the session user's
`enabled` list, as Settings does, and saves the search settings before and after
(`suite-search/enabled.json`). The shell reloads its providers live, so there is
no second login. When a search starts no provider, the failure itself says
whether the shell's `XDG_DATA_DIRS` has Flatpak's exports, whether the `.ini` has
`DefaultDisabled`, and whether the app is in `enabled`.

`scripts/lib/vm_suite_search.py` records each assertion on its own; one that is
not reached is a failure.

| Assertion | What must hold |
|---|---|
| `V-SUITE-SEARCH-INSTALL` | All three apps come from the `flatpark` remote with GPG verification on, and Flatpak exports each one's search provider `.ini` and D-Bus service file. A download that fails says `network or remote failure, not a product failure`. Refs, commits and origins: `suite-search/install.json` |
| `V-SUITE-SEARCH-LETTERS`, `-TABLES`, `-DECKS` | A new document in Documents is opened once in the app, which is quit until its bus name is free. Its unique title, typed in the overview, shows the document in the app's own section (Files may list it too), and a click opens that app with that document and closes the overview |
| `V-SUITE-SEARCH-ACTIVATION` | Each provider's bus name had no owner before a search, and then belonged to the app's own Flatpak instance (`/.flatpak-info` of the owner's PID, which is the instance's D-Bus proxy), where a process newer than the search runs with `--gapplication-service` |
| `V-SUITE-SEARCH-IDLE` | Providers that only a search started exit by themselves within 90 s, and a second search starts them again and shows the results. One that stays is reported and left running |
| `V-SUITE-SEARCH-COMPASS` | [`J-SEARCH-COMPOSE-COMPASS`](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/search-result-composition.md#assertions-for-1756). Compass comes from the `flatpark` remote, exports its provider and service files, and is off by default. While it is not in `enabled`, searches for `settings`, `emoji` and `shortcut` show no Compass section. The journey grants Compass the window list (as **Allow** on the shell's prompt does) and then adds it: the prompt is modal, so left unanswered it keeps Super from opening the overview. Once added, one of the same searches shows exactly one, with 1 to 3 rows, owned by Compass's own sandbox. No row holds the run's unique title or is labelled as generated. That title is on an open window and in the clipboard (copied from the search entry and proved by a paste), and a search for it shows no Compass section. Every search: `suite-search/compass.json` |

Nothing starts a provider ahead of its search and the shell's timeout is
unchanged, so a cold start slower than 5 s fails the app's assertion and says
how long the provider took. File an app's failure against
`tuna-os/gtk-office-suite`, a missing exported file against
`flatpark/flatpark`, and Compass's answers against `tuna-os/compass`. Its
assertion covers the current clipboard, not the shell's clipboard history, which
is off by default. Lifafa and Mandelbrot are not on FlatPark and have no
assertion here.

## Non-gating GNOME Settings panel probe

The `marlin-vm-autotz` leg boots its disk a second time with
`scripts/tuna-vm-lane --settings-probe` (#1206), after its required boot. The
step sets `continue-on-error` and its own 15 minute limit, writes no
`assertions.txt`, and the parity ledger does not read it. It qualifies no
panel: it records the real names the P-ST-10 `V-SETTINGS` gates are to be
written against.

`packaging/marlin/vm-lane/tuna-vm-settings-probe` opens Network, Bluetooth,
Online Accounts, Sharing, Users, Region, Updates and Printers one at a time with
`gnome-control-center` and changes no setting. Its only input is one QMP pointer
click on the Region page's Formats row (`button: Formats`), after that page is
recorded: the chooser it opens is recorded as `region-formats`, and Settings is
closed with nothing chosen. A click that shows nothing new, or any other
failure of this follow-on, is reported as its own unrecorded row. In GNOME 51
Users and Region are pages of the System panel (`system users`,
`system region`) and updates are that panel's Software Updates row, so
`updates` records the System panel itself.

`settings-probe/` in the leg's artifact holds, per panel, `PANEL.png` and
`PANEL.json`: the AT-SPI tree (role, name, description, accessible ID, states
and actions, hidden nodes included; window-relative extents for showing ones),
`gsettings list-recursively`, and both
buses' name owners and activatable names. `settled: false` marks a tree that
was still changing after 30 seconds. `summary.json` says which panels were
recorded and why another was not.

`PANEL.txt` is a digest of `PANEL.json`, also printed to the step's log:

- `settled`, `truncated` and the node count.
- Whether each service behind these panels is `owned`, `activatable` or
  `absent` on the buses. CUPS is reached over IPP, so `CUPS=absent` does not
  say that cupsd is not running.
- A line per showing node that has a name, an ID, an action or an interactive
  role: depth, role, name, ID, actions and states. The panel's own nodes come
  before the `Settings sidebar:`. Names over 200 characters end in `…`.

In GitHub Actions the step also publishes each digest as one notice titled
`settings-probe PANEL`, cut to 3500 bytes (`... N more lines in PANEL.txt`). A
panel that was not recorded has a notice with its error. They are check-run
annotations of the `marlin-vm-autotz` job, so they can be read on the run's
page or through the checks API without the artifact.

## Required independent native automatic timezone

Whenever `marlin-vm` is selected, its matrix also requires `marlin-vm-autotz`.
This uses the same original package producer and VM image recipe, with
`--profile autotz --require-kvm --boots 1`: one pristine snapshot boot,
stock GDM and the original non-root standard account, unchanged default GPU,
and no disposable disk or full Core application installer/inventory.
There is no dispatch, secret or repository-variable waiver.
The leg never reuses a retained native product: that capsule's receipt binds
only the lifecycle members, so this image is always built fresh from the
same run's package and checkout.

On the current-build leg, `packaging/marlin/vm-lane/Containerfile.autotz`
appends `TUNA_HW_CURSOR=1` (#1931, ADR 0015) to
`/usr/share/tuna-vm/environment.conf` for `matrix.profile == autotz`, so the
compositor moves the hardware cursor on its `tuna-input` thread. After the
session ownership probe on `--profile autotz` (not `--published` and not the
non-gating `--settings-probe` boot), `scripts/tuna-vm-lane` requires the flag,
that thread, and no refused cursor-plane call (`hw-cursor.json`), failing
`V-DISPLAY-MANAGER` otherwise. No cursor plane has to be in use.

The final immutable image receipt binds the exact executing source commit,
original package hash and original installed ELF hashes, lifecycle helper,
normal GeoClue policy helper and four fixed native-session observers:
`native_session.py`, `autotz_guest.py`, `autotz.py`, `geoclue_fixture.py`.
The latter two are installed from the clock-only source files, not the
full Core guest. The ordinary preview policy invocation remains unchanged.
This is same-run source/image admission, **not signed release proof**.

The root `autotz DOMAIN OPERATION JSON` route delegates to the installed
standalone observer. QGA acquisition and nested commands share finite
absolute deadlines; reconnecting cannot renew them. Failure diagnostics
contain only bounded domain/operation/type/sites and optional numeric codes,
never raw arguments or exception text. An operation that misses its deadline
still fails; afterwards the agent polls only the timed-out child's
`guest-exec-status` for a bounded 10 s grace (on a fresh connection if the
old one was cut mid-reply) and clears it once the child is seen exiting.
Unconfirmed guest-child retirement remains fatal. A readiness wait whose
poll the readiness deadline cut short, with the child retired, fails with its
own `actual readiness absolute deadline expired` verdict and last
observation; a timeout with budget left propagates unchanged (#1013).
`V-AUTOTZ` requires the consumer's explicit complete qualified
result; an exception, missing native session or missing result fails the
row and therefore the existing aggregate CI gate. The consumer retains its
actual original-shell AddAgent, source/provider, daemon location/timezone
and panel-clock gates and restoration requirements. Routing implementation
alone claims no native runtime qualification.

The same boot is wired for the published image as a report-only step of the
nightly (`--profile autotz --published`,
[marlin-tuna-nightly.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/marlin-tuna-nightly.md#automatic-time-zone-boot-report-only)),
from the first release that contains it. `v1.0.0-beta.4` and earlier cannot
run it and no published run has happened yet. It differs in two ways. Its
receipt names the shipped package and version instead of a package hash. The
published account is outside `wheel`, so the lane adds it at the greeter, on
that boot's throwaway snapshot. The result's `scope` then says
`published-image`, not `current-build`.

### V-AUTOTZ reverse geocoding answers from a fixture

GNOME 51.1's `gsd-datetime`
([`gsd-timezone-monitor.c`](https://gitlab.gnome.org/GNOME/gnome-settings-daemon/-/blob/51.1/plugins/datetime/gsd-timezone-monitor.c))
reverse-geocodes its GeoClue location through geocode-glib and keeps only
the answer's `country_code`. It then applies the zone.tab or libgweather
entry of that country nearest the location. geocode-glib 3.26.4 always
uses the GNOME backend:
[`geocode_nominatim_get_gnome`](https://gitlab.gnome.org/GNOME/geocode-glib/-/blob/3.26.4/geocode-glib/geocode-nominatim.c)
hardcodes `https://nominatim.gnome.org` and reads no environment or
GSettings, and gsd never sets another backend. That service answers
`/reverse` with the requester's IP geolocation and ignores `lat`/`lon`, so on
a runner egressing from Chile the New York fixture became
`America/Santiago` (PR #1355, run 46200338200; `docs/datetime-proof.md`).

The stage therefore answers that host from a fixture:

- **Trust, in the CI test layers only.**
  `packaging/marlin/vm-lane/tuna-vm-geocode-stub-build`, run by `Containerfile`
  and `Containerfile.published`, creates a CA named `Tuna VM geocode stub CA`. Its name constraints permit
  only `nominatim.gnome.org`, and its key is deleted after it signs the one
  leaf. The CA goes into `/etc/ca-certificates/trust-source/anchors` and
  `update-ca-trust extract`; p11-kit lists it, and it is the trust GnuTLS and
  glib-networking read for the daemon. The leaf and its key are under
  `/usr/share/tuna-vm/geocode-stub`. The shipped image has none of this.
- **Stub lifetime.** `autotz geocode-stub-start`
  (`core-apps/autotz.py`) runs before the timedate1 monitor starts and
  before either switch is enabled. It starts an owned, fixed-lifetime root
  HTTPS server on `127.0.0.1:443` and `[::1]:443` and saves `/etc/hosts`
  (bytes, mode, owner). It then appends only that host for the stub's
  addresses and waits until `getaddrinfo` returns nothing else. A self-test
  through the system trust store must reach this run's stub, and
  `trust list --filter=ca-anchors` must show the anchor. `geocode-stub-stop`
  runs in the stage's `finally` once the switches are off, and again in
  `restore`. It retires the PID it started and writes back the exact original
  `/etc/hosts`, checked by readback.
- **Answer.** `/reverse` returns the real service's JSON shape with
  `country_code: "us"`, but only for a point within 50 km of the fixture.
  Any other point gets geocode-glib's `Unable to geocode` error, so no
  country is ever served for it. Every request is logged with its query,
  status, body and peer. The peer is the process that holds the client end
  of the loopback connection, found through `/proc/net/tcp{,6}` and the
  socket's inode in `/proc/*/fd`.
- **Assertions.** The positive requires all of the following:
  - a logged `/reverse` from the original daemon (PID, UID and start ticks)
    with this run's nonce;
  - `lat`/`lon` within the daemon's GeoClue accuracy of the fixture point;
  - a `us` answer;
  - `find_timezone`, recomputed over the guest's installed zone.tab and
    libgweather data, giving `America/New_York` for that request;
  - that request coming before the daemon's own
    `SetTimezone("America/New_York")`, with timedate1 and `/etc/localtime`
    agreeing.

  `V-AUTOTZ` therefore always expects `America/New_York`, whatever the
  runner's network location, and no longer depends on `nominatim.gnome.org`
  being reachable.

An Arch container with `geocode-glib-2` 3.26.4, glib-networking 2.90.1 and
GnuTLS 3.8.14 ran this certificate step (then inline in `Containerfile`) and the stub. A real
`GeocodeReverse` lookup at the fixture point resolved to `US`/New York and
was attributed to the client PID; Santiago's coordinates got `Not Found`.
`/etc/hosts` was then restored byte for byte.

## Required DEV virgl colour consumer

Whenever `marlin-vm` is selected, its additional `native-colour` matrix member
builds the opted-in overlay in the **same primary Arch makepkg stage**, retaining
that build's exact source, native compiler, features, package and ELF receipts.
The final image admission checks the original package, fixed guest helper,
three native proof ELFs (unit, pixel and cast) and source receipt after
overlay installation.

`--profile colour --require-kvm --strip-image ...` uses a separate pristine
boot with virtio-vga-gl and an owned Xvfb/llvmpipe launcher. Ordinary rows keep
their default GPU and repeat count. The same stock GDM login and original
nonroot native compositor must be admitted before the finite root dispatcher
can invoke `init/start/state/ack/finish/cleanup/file` on the fixed helper.

QMP `screendump` cannot read this boot's screen: QEMU 10.2 answers it from
`qemu_console_surface()`, which is NULL for a GL texture scanout, under every
display backend ("no surface"). The boot therefore runs
`-display gtk,gl=on,full-screen=on` on a 1280x800 Xvfb screen. The screen has
no window manager to honour full-screen, so the lane sizes QEMU's window to it
with `xdotool`; the gtk display hands that size to the guest as its preferred
mode, and QEMU blits each presented scanout 1:1 (`V-DRM` requires the guest's
lit mode to be 1280x800 here). Every screendump and frame of the profile
(greeter paint, `V-PANEL`, evidence frames) is an `x11grab` of that screen,
still taken on the host after presentation. A screen of another size is
refused rather than resampled.

Both cases are mandatory: `unit` runs the production FP16 blending and ten-bit
PQ readback test on Mesa's surfaceless platform, which takes the guest's one
render node, and must name a virgl GL context (`D-COLOR-VIRGL`); `pixel` runs
the PQ/SDR/unmanaged screenshot/PipeWire consumers against a nested
compositor with strict cleanup (`D-COLOR-CAPTURE`). Foreign system DMA-heap
YUV import is not proven here: virtio-gpu with virgl 3D refuses foreign
dma-bufs, so the all-format unit and the 18 NV12/P010 coefficient capture
cases (`D-COLOR-YUV`, `D-COLOR-YUV-CAPTURE`) run in `drm-smoke` through
`scripts/tuna-color-yuv-proof`; see the
[colour contract](https://github.com/tuna-os/tuna-desktop/blob/main/docs/protocols.md#colour-output-and-capture-contract) for the
split and its sources. `drm-smoke` selection also requires this native row;
its ordinary software DRM and SDR/calibration checks remain required.
Failure or missing evidence fails the matrix, parity ledger and aggregate
gate. These are DEV virgl receipts, not physical-HDR or signed-release
qualification.

## Required explicit-sync dual-GPU consumer (`V-SYNCOBJ`)

Whenever `marlin-vm` runs, its `native-explicit-sync` matrix leg
(`--profile explicit-sync --require-kvm --strip-image ...`, wrapper
`scripts/tuna-explicit-sync-vm`, image layer
`packaging/marlin/vm-lane/Containerfile.explicit-sync`) boots the dual-GPU
`std-vga-plus-virtio-gl-render-v4` topology under `-display egl-headless`:
default std VGA (`bochs-drm`) carries boot, QMP `screendump` captures and the
admitted display session, while `virtio-gpu-gl-pci` serves as a render-capable
second GPU.

After `V-PANEL` and session ownership admission pass on the display instance,
the guest helper (`scripts/lib/tuna-explicit-sync-guest.py`, launched through
`packaging/marlin/vm-lane/tuna-vm-lifecycle`) starts a private `seatd` and a
second shipped `/usr/bin/tuna-compositor` with `TUNA_DRM_DEVICE` bound to the
`virtio_gpu` card, lets it modeset unwatched without depending on a virtio QMP
surface, verifies `wp_linux_drm_syncobj_manager_v1` advertisement, and drives
all 19 native DRM/GBM/EGL cases of `scripts/lib/tuna-explicit-sync-client.c`
(built from the locked `wayland-protocols` XML staged by
`scripts/tuna-protocol-xml-stage`) against the second compositor's isolated
Wayland socket. `scripts/lib/explicit_sync_vm.py` verifies and records both
disambiguated instances (compositor PID/hash, GPU, KMS state, socket, client)
in `explicit-sync/receipt.json` and emits `V-SYNCOBJ`.

## Pristine release-disk qualification is separate

The signed release-disk consumer and its native observer live in
`scripts/lib/try_tuna_desktop.py` and `scripts/lib/try_tuna_qualification.py`.
They do not turn the fixture journeys above into pristine firstboot proof.
The observer requires the normal-release signed manifest and its exact
declared bytes, with the observer checkout matching the signed producer
source. It boots a writable copy while retaining the shipping disk's hash;
there are no injected accounts, passwords, SSH keys or fixture services in
that shipping disk.

Each native Linux/macOS amd64/arm64 host must execute its matching signed
Corral binary, real local QEMU, browser and noVNC transport. Executable
headers reject foreign host binaries even where Rosetta/binfmt could run
them. The guest remains the declared qualified amd64/UEFI disk; ARM hosts
explicitly use TCG. Receipts retain actual QEMU target/accelerator, firmware
and binary hashes rather than claiming native guest acceleration.

Actual GNOME Initial Setup creates a passworded operator account in the
copy. Normal GDM must then enter Tuna, including visible application search,
with wheel membership and password-required sudo; logout/login and reboot
must preserve that account and user data. RFB connection alone means
browser/transport readiness, never successful guest boot or Tuna login.
Terminal cancellation (SIGINT, SIGTERM or SIGHUP), stop, failed browser launch and failed acquisition
must retire owned processes/listeners/locks without touching an unrelated
VM. Normal launch preserves writable user data; qualification explicitly
deletes only its own disposable copies after retirement.
The owned stop socket remains serviceable while browser readiness is pending;
an opener returning zero is not a connection. Native qualification must prove
early stop after that real no-RFB opener, and each cancellation signal must
follow an actual current RFB connection in native Chromium. Its retained
executable/profile identity and actual owned-child wait/exit receipt must agree;
a pre-browser cancellation or a stale readiness receipt cannot pass.

Native qualification also retains current noVNC milestone PNGs and four
bounded actual-guest video clips: pristine setup, the first Tuna session,
passworded re-login, and the post-reboot session. It reuses the VM lane's QMP
recorder and VP9 encoder, not a slideshow of stills. Each clip contains at most
the first 30 seconds of its observed UI journey, with capture timing retained;
it does not claim to show every account-setup or boot step. The PNGs are actual
noVNC canvas pixels; the clips are actual owned-guest QMP pixels, not browser
chrome. The qualification hosts require ffmpeg with `libvpx-vp9` in addition to
their existing browser observation tools; normal launcher users do not.

`media.json` binds those files to the signed manifest and pristine disk hashes,
desktop/package source, immutable image index and platform digest, exact signed
Corral release and binary, observer source, and native host. Failed or incomplete
qualification records `qualified: false`; neither historical diagnosis frames
nor before-fix firstboot screenshots may be promoted as current documentation
proof. Documentation intake must retain these identities and all native gates.

The consumer requires Python 3 and the native package manager (on macOS,
Homebrew and its normal command-line-tool prerequisites). It obtains the
checksum-pinned Sigstore verifier itself and acquires QEMU plus amd64 UEFI
through native package trust, including when QEMU exists but firmware is
missing. Linux without caller access to `/dev/kvm` explicitly uses TCG.
Interactive Linux hosts use their normal sudo authentication, with its password
input connected directly to the real terminal; the wrapper never reads or stores
that password. Without a terminal, sudo must permit noninteractive installation
or acquisition fails closed. Cancellation waits for an already-started native
package transaction (and its normal authentication prompt) to finish safely;
it does not start a VM afterward.
No Podman or guest disk build belongs in this consumer. An artifact directory
changes only where the same signed bytes are read; it does not replace
identities, trust roots or descriptors, and is not a promise of network-free
dependency bootstrap.

Corral keeps its normal policy for listener authentication.
The consumer preserves `CORRAL_AUTH_REQUIRED`, `CORRAL_ADMINS`,
`CORRAL_PEER_TOKEN`. It also preserves Corral's ordinary settings for URLs and tokens.
It never clears authentication to make a readiness report succeed.
It excludes overrides for backend discovery and plugin acquisition, not
Corral authentication. Each lifecycle command names QEMU and the exact owned VM.

The existing public wrapper is not cut over until a real signed disk and
manifest pass all four native firstboot/browser/lifecycle qualifications.
Private helper code or fixture receipts alone do not establish that result.

## Record-free fresh accounts (tunaOS#4092)

`tuna-test` above has a session-less AccountsService record, so it proves
GDM's `FallbackSession` path only. `scripts/tuna-vm-lane --fresh-accounts`
is a separate boot (QEMU `-snapshot`), run by the `marlin-vm-integration` leg
on its own disk of the ordinary fixture image, that passes the
`tuna.vm.fresh-accounts` systemd credential (SMBIOS type 11). Only then does
`tuna-vm-fresh-accounts.service` run `useradd -m` before GDM starts, as an
installer would: `tunastd` (standard), `tunaadmin` (`wheel`), and the
control `tunaseeded`, whose record is pre-seeded. `tunastd` and `tunaadmin`
get no per-user AccountsService record, no per-user Session preselection
and no autologin. This is distinct from the global AccountsService
templates: on an installed GDM 51+ with `FallbackSession` support, their
`[User]` group explicitly sets `Session=`. GDM can launch the configured
`tuna` fallback without propagating that name to the worker's persistent
settings; empty templates alone have not qualified record creation.
Older GDM retains global `Session=tuna`: it can prefer launchable GNOME
even when that session has `NoDisplay=true`. An absent or unparseable GDM
version must not opt into the empty-template policy. Neither policy edits
existing per-user records or replaces a valid saved session choice.

For the general credential-only fixture, GDM's own
`org.gnome.login-screen disable-user-list=true` asks directly for the user name.
The fixture inserts its `tuna-vm-fresh-accounts` dconf database ahead of the
preserved vendor profile and requires an actual `gsettings get` readback of
`true`. The vendor profile need not contain `system-db:gdm`; writing `gdm.d`
alone did not apply the setting in run 41234017707. In run 41230684089 the old
Tab count to "Not listed?" selected the listed `tunaseeded` instead.
The private native candidate retains the normal user list and the separately
proven bounded navigation reset: its package repair must qualify the ordinary
greeter, not that fixture shortcut. The installed manifest controls only this
setup choice; strict candidate and installed-pair admission is still required
before any native persistence gate.

The process/logind greeter predicate is not an input-readiness predicate.
In [run 41248530233](https://github.com/tuna-os/tuna-desktop/actions/runs/41248530233),
artifact `marlin-vm-orca51` (ID `13061267386`, SHA-256
`1de554a272722c7640b767cde1f75cfa7603910bd7c0c3cda4b4895f38d79af2`)
retains a black `fresh-accounts/fresh-greeter.png`; its
`tunastd-first-password.png` still shows **Username**, not Password, when
the old driver sends the password. The serial journal records
`pam_faillock(gdm-password:auth): User unknown` at 19.270579 seconds and no
user session. The standard counterpart reaches a visible Password prompt
and authenticates both accounts; its later admin sudo failure is separate.
The run's PR source is `df05bde92cd4392871db9d36d3d3a21ce43b846b`;
workflow checkout/manifest metadata is the synthetic merge
`b4d42581e7299323fd6ead9f76dcd94862990f1c`. Both use published Marlin
base `sha256:6c1e25b1fa9ddc07d7e71f767456839676333d3ebdc332b642a467f56c8ff71b`;
the Orca test-layer image ID is
`sha256:0e3b49a6df3ee644fb9ec4f1dc5b0971da0e6d67b4aedbbc0bedcb5ff116b2e8`.

The general credential-only driver waits for the actual greeter's focused,
visible, showing, editable, sensitive and enabled AT-SPI entry before
typing each credential. The probe runs as the active non-root greeter UID,
binds the accessibility bus PID/UID to the original `gnome-shell` process
and start time, and distinguishes text from password-text roles without
reading names or entry contents or invoking accessibility actions.
Prompt receipts and pre-input frames are retained. Service/greeter readiness
uses the existing greeter deadline; name, password and session readiness share
one existing login deadline. There is one credential pair per general-mode
login, no fixed-sleep increase and no authentication retry. The admitted native
candidate retains its existing bounded stock-user-list attempts. This fixes
wrong-phase input in the general fixture; old receipts alone do not identify
which input was lost during startup.

The first native observer run found 1267 distinct GNOME greeter actors,
exceeding the unchanged 512-node observation budget when hidden actors were
enumerated. This was not a cycle (maximum depth 15, no duplicate objects).
The actual focused username entry had all required flags, and every
non-root ancestor was SHOWING/VISIBLE. Pruning non-SHOWING branches visits
131 nodes instead, including hidden branch roots, without changing the
node/depth/time limits. The application metadata root is exempt from this
prune because it is not a visible component. This follows the existing
shell-focus observer's SHOWING traversal rule.

| Gate | Actual operation and evidence |
| --- | --- |
| V-FRESH-RECORD-FREE-&lt;user> | Before any login: account exists with a home, no `/var/lib/AccountsService/users/<user>`, no GDM automatic/timed login, `wheel` only for the admin |
| V-FRESH-CONTROL | The same probe classifies the pre-seeded `tunaseeded` as NOT record-free |
| V-FRESH-LOGIN-&lt;user>-{first,second,reboot} | General fixture: owner-bound focused editable GDM text and password-text prompts precede QMP credentials. Explicitly admitted native candidate: existing bounded stock-user-list navigation. Both require exactly one `gdm-password` VT session of that account running `tuna-compositor` and no `gnome-shell`/`gnome-session` |
| V-FRESH-SESSION-&lt;user>-{first,second,reboot} | Read AccountsService's effective `Session` over the system bus: it must be `tuna`; if a cache record exists, any saved `Session` must also be `tuna` |
| V-FRESH-RECORD-CREATED-&lt;user> | Verified private native candidate only: a physical AccountsService record must exist during the first logged-in session; any saved `Session` must be `tuna` |
| V-FRESH-SUDO-&lt;user> | `sudo -S -k true` as the account with its password: admin succeeds, standard is refused by sudo policy |
| V-FRESH-LOGOUT-&lt;user>-&lt;round> | logind ends the session and the greeter is ready again |
| V-FRESH-REBOOT / V-FRESH-SESSION-RELOADED-&lt;user> | A different `boot_id` and ready greeter, then effective AccountsService `Session=tuna` reloads before login; both accounts authenticate into Tuna again |
| V-FRESH-RECORD-KEPT-&lt;user> | Verified private native candidate only: physical records for both accounts remain before either post-reboot login |

Every path retains the effective-session checks from #989, including the
GNOME reference's valid record-free general case. Explicitly admitted native
candidates additionally retain every original physical record creation and
retention criterion; an absent or invalid candidate cannot opt into native
qualification. The private candidate's 24 original gates are not replaced
by the additional effective-session coverage.

The controller reads a nonempty old boot ID through the read-only `greeter`
action, then calls `GuestAgent.request_reboot()` once.
It sends QGA [`guest-shutdown` with `mode=reboot`](https://www.qemu.org/docs/master/interop/qemu-ga-ref.html#command-QGA-qapi-schema.guest-shutdown).
QGA returns no response on success and does not guarantee shutdown.
The method retires its transport after it tries to send; send errors propagate.
A return is not an acknowledgement or proof of reboot.

The controller reconnects at once, with no extra sleep.
It retains the 180-second limit for a new boot and ready greeter.
A boot ID that did not change cannot pass, nor can a greeter that is not ready.
Both post-reboot logins and logouts remain mandatory, as does physical record
retention in the admitted native campaign. The native 60-second login limit,
two authentication tries and 90-second trace stay unchanged.

Run 41215443626 failed both native VM jobs with the AccountsService record
still missing after a real record-free `tunastd` manual GDM login on
GDM 51.1.1-1 / AccountsService 26.27.3-1. First login, standard-user sudo
denial and logout passed; admin, second-login and reboot coverage aborted.
The inherited global `Session=tuna` suggested a same-value setter might
explain the missing write. Run 41237623922 disproved that as the remaining
cause: even empty effective settings left the record absent. An empty
global template is not itself proof that persistence is fixed: only the
unchanged native gates above can qualify the fix. No setup script may
create the fresh accounts' records or invoke a cache operation to do so.

Receipts are in `fresh-accounts-receipts.json`; frames per attempt and
session. The native lifecycle job must complete the standard and administrator
first login, real record creation, sudo policy, logout, manual second
login, reboot, record retention and post-reboot login gates. Only Arch/GDM
51 is covered by this native lane; helper-execution tests also cover
legacy GDM template policy, but do not constitute a pre-51 native proof.

Run 41226473836 (desktop c3713c34) left the record absent after a real
orca51 `tunastd` first login, and the helper's chosen policy unobserved.
Two read-only diagnostics now record what happened; neither is a gate.
The image build prints `tuna-vm-lifecycle gdm-policy`: the `gdm` the helper
resolves and its realpath, bounded `--version` output/status and parse, the
`daemon/FallbackSession` literal-probe status, the derived `empty`/`legacy`
policy, `pacman -Q gdm libgdm accountsservice` and the binary's owner.
Each `fresh-state` receipt adds an `accounts` block, collected in order:
physical record presence, the global `standard`/`administrator` templates
(candidate presence in `/run`, `/etc`, `/usr/local/share`, `/usr/share`
precedence, the winner, and every `[User]` `Session`, `SessionType`,
`XSession` and `SystemAccount` occurrence: `[]` is missing, `[""]` empty),
`Properties.Get` without D-Bus activation of exactly `Session`,
`SessionType`, `Saved` and `LocalAccount` on
`/org/freedesktop/Accounts/User<uid>`, then record presence again.
An unexported object, absent bus or wrong type is an explicit error
(remote D-Bus error name or exception type only), never an empty Session or
false `Saved`. Collection points: preflight, first session, after each
first-round logout (before a missing-record abort), after reboot, and once
when a login fails. Nothing calls `FindUserByName`, `CacheUser` or a
setter, retries, or dumps other template keys, error messages or stderr.
A record seen only after logout, `Saved=true` or an effective
`Session=tuna` never substitutes for `V-FRESH-RECORD-CREATED-<user>` at
the first session.

### Observed GDM 51 persistence failure and bounded trace

Run [41237623922](https://github.com/tuna-os/tuna-desktop/actions/runs/41237623922),
head `f7208bba`, failed `V-FRESH-RECORD-CREATED-tunastd` in **both**
native profiles. The receipts show UID 1001, a real `gdm-password` VT 2
Wayland login running `tuna-compositor` and `tuna-shell-gtk`, successful
standard-user sudo denial and logout, but no physical record during the
session or after logout. The winning `/etc/accountsservice/user-templates/`
standard and administrator templates each contain `Session=`; effective
`Session` and `SessionType` are empty, `Saved=false`, `LocalAccount=true`.
Packages are `gdm 51.1.1-1` and `accountsservice 26.27.3-1`. Administrator,
second-login and reboot acceptance remains unexercised, not passed.
The retained logs of jobs 124646121324 and 124646121372 contain none of the
four allowlisted worker markers below and no session-setter call headers.
This is an evidence gap, **not proof that saving was skipped**.

For review before the next native campaign, add just `--fresh-gdm-trace`
to its existing `scripts/tuna-vm-lane --fresh-accounts ...` command.
The opt-in helper `tuna-vm-gdm-trace` runs only around the first ordinary
`tunastd` login attempt, stops before any existing selection retry, and is
stopped in `finally` on login/input/guest-agent failure. The observer has
an independent 90-second lifetime, a 1 MiB header-input bound and 128-event
bound; these add no login timeout, wait, retry, session or acceptance gate.
Transient-service startup allows at most two seconds for observer readiness.
Existing-marker queries additionally stop at 64 KiB or three seconds.
The trace receipts are `tunastd-first-trace-{start,stop}` in the existing
`fresh-accounts-receipts.json`; collection failure is explicit and non-gating.

Privacy contract:

- `dbus-monitor --system --profile`, **not** normal monitor/binary mode,
  prints tab-separated message headers and no argument or error bodies.
  Match rules select only `SetSession`, `SetSessionType`, `SetXSession`
  calls on `/org/freedesktop/Accounts/User1001`. Return/error headers have
  no path, so the observer consumes their metadata and retains only replies
  correlated by call sender/serial and reply destination/reply-serial.
  Unrelated headers are discarded in memory; no raw bus log is written.
- Existing `gdm-password` worker journal entries are reduced to four fixed
  labels: saving account details for `tunastd`, session name set to `tuna`,
  save failed, and `SESSION_OPENED`. PID, time, method and reply metadata
  are sufficient; usernames other than the fixture, journal text, setter
  argument values, error names/bodies, PAM conversations and environment
  values are not exported by this observer.
- **Never enable GDM debug or send SIGUSR1.** The audited upstream
  [worker source](https://github.com/GNOME/gdm/blob/51.1.1/daemon/gdm-session-worker.c#L757)
  logs complete PAM query payloads at line 757, selected choice responses
  at line 576 and PAM environment entries at line 1537. Filtering this
  observer's output cannot make a broader journal/serial export safe.
  Missing pre-existing markers are reported as
  `unavailable-or-debug-disabled`; no conclusion about the save stage
  follows from their absence.
- No probe invokes `FindUserByName`, `CacheUser` or an AccountsService
  setter, writes a per-user cache record, changes GDM configuration, or
  offers a fake second desktop session.

A matching setter error header proves an error reply, not its cause.
A successful reply without a record points at persistence, not at missing
session propagation. No setter observed with unavailable worker markers
remains incomplete evidence. The physical-record gate is unchanged.

### Root-fix candidate and actual Arch package boundary

The upstream [GDM 51.1.1 normal-session open path](https://github.com/GNOME/gdm/blob/51.1.1/daemon/gdm-session.c#L2982)
sends display mode and `XDG_SESSION_TYPE`, then `Open`; it does not send
`SetSessionName`. Explicit selection does send
`SetSessionName(get_session_name(self))`. With one offered Tuna session,
[GNOME Shell 51.0 hides the session menu](https://github.com/GNOME/gnome-shell/blob/51.0/js/gdm/loginDialog.js#L543).
The [settings save routine](https://github.com/GNOME/gdm/blob/51.1.1/daemon/gdm-session-settings.c#L369)
can succeed with null session/type/language and, for a local account,
without a setter or `CacheUser`. Registration is not this save trigger.
**Inference:** fallback selection may never reach the worker's settings.

Run [41245509890](https://github.com/tuna-os/tuna-desktop/actions/runs/41245509890)
had healthy observers in both native profiles.
Neither saw a call to set the User1001 session.
Worker markers: unavailable; debug off.
Their absence proves nothing about the save stage.
Neither run proves the cause.

The native image gets GDM from Arch through `pacman`, not this repository's
`packaging/arch/PKGBUILD` (which builds only Tuna Desktop).
The canonical tunaOS `tunaos.toml` desktop package list requests plain
`gdm`, without a Tuna GDM version/patch override. This lane starts from
`ghcr.io/tuna-os/marlin:gnome`; both the preview Containerfile and VM
fixture layer run `pacman -Syu`, so a future replacement must survive the
final package transaction rather than being silently overwritten.

The [Arch recipe at revision 36e76b2b](https://gitlab.archlinux.org/archlinux/packaging/packages/gdm/-/blob/36e76b2b4674dc196e611782c4f8f6d5e476e231/PKGBUILD)
splits `gdm` and `libgdm` from one build.
It uses the upstream tag and an Xsession patch.
Its `prepare()` uses `git apply -3`.
The build uses `arch-meson`, `meson compile` and `meson test`.

[Package source PR963](https://github.com/tuna-os/tunaos-packages/pull/963)
adds a private candidate at
`7b52bdf34be22bc60fef62b157be64b589b13f6a`.
It builds GDM and libgdm **51.1.1-1.1** together.
It retains the PAM configuration, conffile declarations and split ownership.
Both sources and patches have fixed hashes.
`prepare()` applies the patches to the release archive.

The candidate queues `gdm_dbus_worker_call_set_session_name()` before `Open`.
It uses `get_session_name(self)` on the same worker connection.
It does not change the resolver or program sessions.
Explicit, saved and fallback choices keep their precedence.
It does not force `tuna` or change registration.
No root probe writes AccountsService state.

The proposed insertion, inside the existing non-null-conversation block
immediately before `gdm_dbus_worker_call_open()`, is:

```c
if (!self->is_program_session)
        gdm_dbus_worker_call_set_session_name (conversation->worker_proxy,
                                               get_session_name (self),
                                               conversation->worker_cancellable,
                                               NULL, NULL);
```

The approved local factory build produced both unsigned packages.
Meson: one pass, zero failures.
The staged verifier installed both packages.
It checked exact versions, owners and ELF closure.
Both containers enforced 8 GiB memory, zero swap and CPU quota 200%.
We removed both containers.

The local archive hashes are:

| Package | SHA256 |
| --- | --- |
| gdm 51.1.1-1.1 x86_64 | `5fa15579210678f6168ea5102b79050503b768fd93476910855281f4b3d60d92` |
| libgdm 51.1.1-1.1 x86_64 | `ca4587fe886490c1e1925c9419bf5714fe9327cb9367685fb8d306b9a2243797` |

These checks do not prove login or physical record creation.
The C smoke used actual functions with stubs.
It checked explicit, saved, fallback and program choices.
It does not prove GDM, PAM, D-Bus or AccountsService runtime behavior.
We deleted its temporary source and binary.

### Private native GDM fixture

The CI job builds the pinned package source once.
It uses the existing factory build and staged verifier.
Both native profiles use the same run's artifact.
The artifact has package hashes and the source identity.
Those hashes need not equal the local hashes above.
The manifest also binds the package members to their hashes.

The final `gdm51` overlay runs after every `pacman -Syu`.
It checks both archive hashes and package metadata.
It installs both packages in one transaction.
It checks their versions, owners and installed bytes.
It checks the existing shipped-payload manifest without changes,
with one narrow exception.
The receipt is taken from the repository's own `gdm`, while the candidate is a
fixed native build, so their `gdm.service` units can differ for benign upstream
reasons (`gdm` 51.2-1 added `After=accounts-daemon.service`).
A mismatch on that one unit is accepted only when the installed bytes are the
candidate archive's own copy.
The receipt's entry is then updated, and the old and new digests and a unified
diff are kept in `install-provenance.json` and `gdm.service.diff`.
Any other mismatch, including every PAM and session file, still fails the build.
No package upgrade follows.

CI retains this evidence in `vm-lane-artifacts/gdm51/`.
The final image ID and kernel provenance describe the image after the overlay.
The fresh journey receives `TUNA_VM_GDM_NATIVE_CANDIDATE` and
`TUNA_VM_GDM_NATIVE_SOURCE_SHA`.
The first names the bounded manifest; the second pins the expected source.
The journey checks the manifest and guest package identity before input.
The existing read-only `gdm-policy` action runs once for this check.

Neither the manifest nor the package versions can satisfy the physical-record guard.
All standard/admin, first/second login, sudo, logout and reboot gates stay intact.
Candidate admission alone does not exercise either native journey.
No source, function or package check counts as runtime acceptance.
The source PR stays unmerged.
This fixture does not sign packages, publish a repository or change production pins.

### Actual candidate campaign 41255271531

[Run 41255271531](https://github.com/tuna-os/tuna-desktop/actions/runs/41255271531)
ran for desktop PR head `31bf6bb30ee9949918b161a3a6035e906c2efb79`.
CI uses a merge checkout, not the PR head directly.
It built package source `7b52bdf34be22bc60fef62b157be64b589b13f6a` once.
The factory build and staged verifier passed.
Both containers reported 8 GiB memory, zero swap and CPU quota 200%.
Cleanup completed.

These are the CI hashes of the package archives, not the local hashes above:

| Package | SHA256 |
| --- | --- |
| gdm 51.1.1-1.1 x86_64 | `8c67e6be0e707f157cd901d319dd2af522f9666c352af42958d4a8bbaca62f66` |
| libgdm 51.1.1-1.1 x86_64 | `a559fae8e6d3166294c6d11ff76b39258ed0ca2c5e62f4e9ccdd5bc5d24f9af4` |

Both profiles installed that exact pair after all upgrades.
Their metadata, owners and installed bytes matched its manifest.
Both checks left the shipped-payload manifest unchanged.
Both profiles passed the ordinary hardware-session lane.

| Profile | Final immutable image |
| --- | --- |
| distribution | `sha256:92de3d18015d68e81e4fc769154ac5f130bfa719f3ed70043a0fb8ca6cd90491` |
| upstream Orca 51 | `sha256:6a00f62d298ad8e3f79f5b9bfde0247f65976cc474a8d0c931f60c8f2a6ec3f4` |

Both profiles began with no physical record for UID1001.
Both passed its first real `gdm-password` login.
Both saw a physical record with `Session=tuna` during that session.
That record also survived logout.
The Orca profile passed the same first-record guard for UID1002.
These results cover those logins, not the complete journey.

The Orca observer saw a `SetSession` call and its successful reply.
It retained only headers.
The distribution trace covered its first try.
Its standard login succeeded on the second try, after the trace stopped.
Missing headers do not prove a missing setter.
Worker markers: unavailable; debug off.

Sudo refused the standard user in both profiles.
The admin did not log in on the distribution profile after two tries.
The admin login and record checks passed on the Orca profile.
Sudo refused that wheel administrator by policy, with exit status 1.
The evidence does not establish the inherited contents of sudoers.
Second-login and reboot acceptance did not run.

Both fresh journeys remain **failed**, not qualified.
Neither the persistence evidence nor the package provenance satisfies the missing gates.
No production publication, image pin or merge follows from this run.

### Actual candidate campaign 41262331704

[Run 41262331704](https://github.com/tuna-os/tuna-desktop/actions/runs/41262331704)
ran for PR #985 head `598ca553abc24f4b10bb335d22f99a5ff4e17a81`.
CI used merge commit `a3d6334efd4176ff7082a6b4d1ddc5d9ad1fe1d3`,
with parents `eed9aa95658f5d75496954b10142d50c807ee88f` and
`598ca553abc24f4b10bb335d22f99a5ff4e17a81`.
Package source stayed at `7b52bdf34be22bc60fef62b157be64b589b13f6a`.
The archives in CI had the same hashes as those in the previous run:

| Package | SHA256 |
| --- | --- |
| gdm 51.1.1-1.1 x86_64 | `8c67e6be0e707f157cd901d319dd2af522f9666c352af42958d4a8bbaca62f66` |
| libgdm 51.1.1-1.1 x86_64 | `a559fae8e6d3166294c6d11ff76b39258ed0ca2c5e62f4e9ccdd5bc5d24f9af4` |

For both profiles, real first logins passed for the standard user and administrator.
Physical records held `Session=tuna`; read-only observations reported `Saved=true`.
Both records survived the first logout.
Standard sudo denial, administrator authorization, both manual second logins
and all pre-reboot logouts passed.

Then the host reported literal `timed out` before `V-FRESH-REBOOT`.
No actual new boot ID, post-boot retention or post-reboot login/logout received credit.
Both fresh journeys failed.

The old CLI used `systemctl reboot --no-block` before it wrote JSON.
Its host still awaited the child exit and output through the agent being torn down.
That sequence can cause a teardown/reply race; the run does not identify the
exact timed-out I/O or prove that the guest changed boots.
The QGA request removes only that dependency; all gates stay intact.

The receipt for each profile contains nine cases for the strip.
Both reported `TimeoutError` and `cleanup_confirmed=true`.
This failure of a strip deadline is independent of policy binding.
This run is not a PASS for the full suite.
This run does not qualify reboot.
No production publication, image pin or merge follows from it.

### Actual candidate campaign 41267289849

[Run 41267289849](https://github.com/tuna-os/tuna-desktop/actions/runs/41267289849)
used PR #985 head `c8554f32c87630ffc68afefcd0bb17e2d5f21ec3`.
CI used merge commit `b50a3148e90e3d362bed2beb327b287ac281888a`.
Its parents are `017a7c6af924894f0ccd74f4d2bba46b3ac765f4`
and that PR head.
Package source stayed at `7b52bdf34be22bc60fef62b157be64b589b13f6a`.
The new factory build measured the same three archive hashes as the previous CI run.

Both native profiles passed all 24 unchanged gates for fresh accounts.
Each profile has six login/logout cycles for UID 1001 and UID 1002.
All sessions used `gdm-password`, Wayland VT2 and Tuna Desktop.
During first login, the physical records existed before the read-only property queries.
They had `Session=tuna`.

Sudo refused the standard user and authorized the administrator.
Each account passed its manual second login.

The reboot proof includes actual distinct boot IDs and a ready GDM greeter:

| Profile | Before the request | After reboot |
| --- | --- | --- |
| Distribution | `2eacd615-fc63-4dda-a7ab-09fbe78b83c0` | `c7dafa91-fbde-451f-9a76-de691354a5b2` |
| Orca | `df390a84-f4e9-4bde-b0f1-9a7c59c5e0b2` | `565b11aa-2ded-452e-8f37-a546bb4f7da6` |

Before the postboot login cycle, both accounts had physical records with `Session=tuna`.
Both postboot login and logout cycles then passed.
Each trace has a `SetSession` call for `User1001` and a return with the same serial.
There is no message body.
Worker markers remain unavailable; no debug toggle occurred.
Their absence gives no negative evidence.

The final images, after all upgrades and the verified pair installation, were:

| Profile | Immutable image ID |
| --- | --- |
| Distribution | `sha256:226fd57b804f944c9f7d80dbb3e4756c7a679e166739517407ce1c6f58d13968` |
| Orca | `sha256:503888154f04fd42a03ded3b1f85c6e2a056f5e5d8c971f12c0d0a1d24c39512` |

The package artifact is `13067948020`.
The distribution and Orca artifacts are `13068871310` and `13069002236`.
Public hashes from the initial guest boot matched the final overlay's payload seal.
The probe did not read those policy files again after the fresh journey's reboot.

This qualifies the native fresh-account behavior, not the full CI run or production.
Both ordinary strip journeys still failed at `10-column-height` for `beta`.
Their diagnostics show 21 tries and last reason `fixture-color-mismatch`.
The local deadline of 10 seconds expired, with more than 81 seconds left on the total deadline.
Cleanup passed.

No timeout, pixel, identity or acceptance guard changed.
PR #985 remains blocked by the required strip gate; there is no merge or publication.

### Bounded strip capture failure metadata

Run 41262331704 placed the strip failure inside the capture for case 10.
That run did not establish whether the local or total deadline caused the failure.
The new diagnostic does not change either deadline or qualify a failed capture.

A failed capture adds one `capture_failure` object to the existing receipt.
It contains the source-owned case `label` and `role`, plus the `attempts` count.
Its fixed fields are:

- `capture_begin_monotonic_ns` and `failure_monotonic_ns`;
- `local_deadline_monotonic_ns`, `capture_deadline_monotonic_ns`
  and `total_deadline_monotonic_ns`;
- `stage`: `png-acquire`, `ppm-acquire`, `ppm-pixels`, `png-pixels`,
  `retry-refresh` or `post-frame-read`;
- `last_not_ready_reason`: `fixture-body-not-visible`,
  `fixture-color-mismatch`, `other-not-ready` or null;
- `ppm_rgb_verified` and `png_rgb_verified`: separate booleans for the latest try.
  Null means that the capture did not reach the color check.

The object contains no frames, inventory, exception text or bus payload.
The capture re-raises its original exception; cleanup stays unchanged.
The local 10-second and total 120-second limits stay unchanged.
Both pixel checks and the identity check after the frame remain mandatory.

The existing code does not guard the final write of `receipt.json`.
An `OSError` from that write can mask an earlier failure.
This diagnostic does not change that existing limit.

### Normal notification preparation for strip proof

The public frames show a notification over Beta.
It covered two of the 25 color points in both PNG and PPM.
The fix uses normal keyboard input, not a change to the pixel tolerance.

Strip preparation uses `Super+N`, observes key release, then uses `Tab`
and observes release again.
Before `Return`, a second observation must find one `Notifications` Close control.
That control must belong to the original shell process and its AT-SPI bus.
It must report `FOCUSED`.
A layer namespace alone is not proof of that owner.

After the normal Close action, the banner must be absent and all keys released;
a queued banner that drops in instead gets its own focused Close (see
"Installed strip captures").
Original windows, focus, workspace and session mode must remain unchanged.
Both PNG and PPM still need all original 25 color checks.
No pointer coordinates or empirical offsets select the control.
There is no DND change, backend notification clear or authentication-dialog action.

The controller refuses preparation for held buttons, gestures, authentication UI or unknown or ambiguous overlays.
All key commands share the unchanged 10-second capture and 120-second total deadlines.

#### Actual nested UI proof

A private smoke of the nested UI used the exact package from run 41267289849,
artifact `tuna-arch` / `13067334148`.
Its package hash and both executable hashes match the receipts from both native profiles.
The original checks of 25 color points failed for each format with a test banner of `critical` urgency.
The normal focused Close action removed it.
The first post-close PNG and PPM pair passed the original checks.
Window geometry, focus and mode stayed unchanged; post-frame identity and cleanup passed.

The smoke used separate actual PNG and PPM acquisitions through private Xvfb/scrot.
It did not use native QMP acquisition or exercise an installed VM.
There was no native compilation.
Both required locks, the 40-GiB floor and the 8-GiB/no-swap/200-percent caps applied.
Its HOME/XDG directories were fresh.

Focused checks passed: 57 acceptance/stationary tests and 20 existing navigation tests.
The keyboard path has approval from two independent reviews.
Receipt: `985-c855-public-notification-close/receipt.json` in the retained finish evidence.

The keyboard path still needs qualification in CI with the actual installed image.
The completed fresh-account proof above does not qualify that separate path.

### Private image and input corrections

The old controller used one or two forward Tabs.
[Each user has a focusable button](https://github.com/GNOME/gnome-shell/blob/51.0/js/gdm/loginDialog.js#L67-L137).
Hover can also move focus.
The number of Tabs depends on the list and current focus.
The retained run does not reveal where the UI had focus.

The corrected input parks the pointer outside the list.
Both Escapes share the original two-second budget.
Five Up presses reach the first item without vertical wrap.
Two backward Tabs then reach `Not listed?` through the bottom accessibility button.
The fixture has at most four human accounts and those two buttons.
The old per-Tab sleeps are gone.

[GNOME's focus handler](https://github.com/GNOME/gnome-shell/blob/51.0/src/st/st-focus-manager.c#L102-L140)
lets backward Tabs wrap, but not Up by default.
The controller still allows at most two login tries.
Its 60-second login deadline and 90-second trace bound stay unchanged.
Real UI qualification still needs the complete native journeys.

The [pinned installer](https://github.com/tuna-os/bootc-installer/blob/9f582fe0ecc19561be1115dfef64a59e91ea5072/bootc_installer/defaults/user.py#L16-L17)
gives administrators the wheel group.
Its [user setup](https://github.com/tuna-os/fisherman/blob/d349c31e47b1c05ef82d67811d5f4f9e77a62e2a/internal/post/user.go)
does not grant sudo authorization.
The result shows a gap in authorization for the administrator.
It does not establish the inherited sudoers bytes.

The shared image uses `tuna-vm-admin-policy` for its global wheel role.
Its rule is `%wheel ALL=(ALL:ALL) PASSWD: ALL`.
It names no test account or probe command.
The installed file has owner `0:0` and mode `0440`.
The account helper and sudo probe remain unchanged.
Standard accounts outside wheel must still fail by policy.

An explicit include precedes inherited rules.
The `.conf` suffix prevents a second include through `@includedir`.
This order keeps exceptions for specific commands, such as bootc upgrade.
The image uses real `visudo` to check syntax and effective inclusion.

The `cvtsudoers` tree proves the role is first and unique.
It rejects alternate or indirect duplicate includes.
Setup keeps one explicit include.
Tests parse the actual role with sudo's tools, without PAM or privileges.

The image appends hashes for the policy and root sudoers file.
It does not regenerate the existing GDM payload entries.
Later Orca and GDM layers must preserve that complete receipt.
These source and parser checks do not qualify the runtime gates.

### Why a first login need not create a cache file

PR #931 incorrectly required a physical cache file after the first login.
The direct [GNOME reference receipt](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/lib/fixtures/fresh-account-gnome51-reference.json)
boots the **same pinned published Marlin GNOME base** as failed diagnostic
run [41223633281](https://github.com/tuna-os/tuna-desktop/actions/runs/41223633281):
`ghcr.io/tuna-os/marlin:gnome@sha256:8d71660f78120a141e9ae8e620bd66645c6bfb52f1ab4cd663f9672aaa0b0b94`.
It ran on an owned Corral VM on `karnataka`, without a Tuna package or the
VM-lane layer. `useradd -m` created separate standard and wheel accounts;
neither had a cache record, `.dmrc`, preselected session or autologin.
Both first successful GDM password logins started stock GNOME Shell 51.1
with gnome-session 51.0, GDM 51.1.1 and AccountsService 26.27.3, in active
Wayland `gdm-password` sessions on VT2. **Both cache files remained absent**;
AccountsService exported empty `Session` and `Saved=false`. The monitored
system bus contained lookups but no `SetSession` or `CacheUser` calls before
the explicitly labelled post-observation intervention. The receipt retains
actual package/template/session identities, navigation distinctions and
successful VM/disk deletion plus exact-name inventory absence.

This matches upstream, rather than a missing Tuna session-start method:

- [AccountsService 26.27.3 `user_update_from_template`](https://gitlab.freedesktop.org/accountsservice/accountsservice/-/blob/26.27.3/src/user.c#L330-414)
  applies the template to in-memory/exported properties without saving a
  file. Its `user_change_session_authorized_cb` writes extra data only when
  the normalized new session differs from the current property.
- [GDM 51.1.1 session settings](https://github.com/GNOME/gdm/blob/d643e68963ab74564955025b554ec23cd794770d/daemon/gdm-session-settings.c#L300-L320)
  explicitly loads properties even without saved state. Its
  [`gdm_session_settings_save`](https://github.com/GNOME/gdm/blob/d643e68963ab74564955025b554ec23cd794770d/daemon/gdm-session-settings.c#L373-L415)
  only sends non-NULL session/type/language values, and caches only non-local
  users. Loading a local account is not `CacheUser`. Tuna's existing
  templates supply `Session=tuna`; setting that same value is not a reason
  for AccountsService to materialize a cache file.
- [GNOME Shell 51.1](https://github.com/GNOME/gnome-shell/blob/33da06854e229c256afd5872fedd83c28cbfa176/js/gdm/loginDialog.js#L535-L554)
  can request `SelectSession` when the session menu's active item changes;
  this is not a guarantee that every default login changes an account
  property. Its user/session UI reads AccountsService users; the observed
  GNOME login does not cache them. [gnome-session 51.0](https://github.com/GNOME/gnome-session/tree/aed00cf18229a98231c23e14f5798ddb918c4956)
  has no AccountsService mutation API.
- GNOME Initial Setup is a **different account-creation/property-writing
  path**, not installed in this Marlin reference. Its [51.0 account page](https://github.com/GNOME/gnome-initial-setup/blob/51.0/gnome-initial-setup/pages/account/gis-account-page-local.c#L447-L488)
  calls `CreateUser` and sets an icon; its [language page](https://github.com/GNOME/gnome-initial-setup/blob/51.0/gnome-initial-setup/pages/language/gis-language-page.c#L100-L153)
  writes the language. AccountsService's `CreateUser` path calls
  `cache_user`, unlike an installer using `useradd`. A record produced there
  must not be misattributed to the first ordinary GDM login.

The corrected proof does not write a record, call `SetSession`, preseed a
choice or add product-side cache writes. It reads the effective
AccountsService session with `FindUserByName`/`Get(Session)` and requires
`tuna` after **every** login and after reboot, while still rejecting a saved
GNOME choice. The record-free preflight, seeded negative control, real
authentication, standard/admin sudo policy, logout and reboot remain gates.

### Original #931 merge audit

[#931](https://github.com/tuna-os/tuna-desktop/pull/931) did **not** have green
exact-head CI. Head `d62ec870c0f402c22fbae6719afd227cd0353b81` was merged by
`hanthor` at `2026-10-31T15:42:38Z` as
`cba3cdbd5cd629d42c2512124f3fe7e35c117b55`, while its
[exact-head run 41215443626](https://github.com/tuna-os/tuna-desktop/actions/runs/41215443626)
was unfinished. `check` failed at 16:00:23Z, `marlin-vm` at 16:27:14Z,
`marlin-vm-orca51` at 16:30:35Z and `ci-gate` at 18:14:39Z.
An earlier PR comment already documented the missing-record failure as a
merge blocker. At investigation time the branch protection endpoint returned
“Branch not protected”; the effective organization ruleset required only
deletion/non-fast-forward protection, not successful status checks. These
observations explain why an ordinary merge was possible; they do not prove
an administrator bypass was used.

The Debian package journey must retain the original beta package's
`share/pam.d/tuna-lock` conffile bytes, including its comment. Run
41151873648's `journey` failed on dpkg's conffile prompt before the
upgrade could qualify. PR #930 restores those bytes;
the fresh-account change must include that fix, not force a conffile
answer or change PAM policy to bypass the upgrade failure.
The Python lane.boot API keeps its original four-value return and original
VM device profile by default. Lifecycle callers explicitly request
`guest_agent=True` to add the QGA transport and receive its socket as a fifth
value; existing performance callers keep working without a guest agent.

## Paired stock-GNOME switcher reference (P-WM01)

The independent DEV profiles `--profile gnome-reference` and
`--profile tuna-reference` use the existing `scripts/tuna-vm-lane.boot()`,
raw-disk installer, QMP/QGA transport, native KVM requirement and unchanged
1280×800 GPU topology. They do not replace the ordinary five-boot Tuna
lifecycle row, its tour, the integration row's fresh-account journey or any
existing gate.
Whenever lane selection includes `marlin-vm`, both paired DEV members and
their artifact-context consumer are required by the normal aggregate gate.
There is no dispatch-only, repository-variable or credential skip for them.
Neither profile is a shipping image or a performance-lane substitute.

`packaging/marlin/vm-lane/Containerfile.reference` derives both members from
the actual published GNOME 51.1 amd64 manifest
`sha256:104870f1a05fa0a75649ee4ed9952027b29ab12e53af83931ae69e8636e44c3f`,
which belongs to index
`sha256:29097ba660d6f9f7c35c2063b83cf7bbe830202a497852b9b1869bb84dfd6aa5`
(tunaOS publication 41254872557, source
`07022c9fb853fcd36aa27098d50c38a8be0d18ac`). Both add the same current-source
Tuna package and fixture dependencies using the image's retained package
databases, never a rolling repository refresh. The build retains the
original package inventory and GNOME/GDM/session/PAM/application file hashes,
then refuses any original package-version or file-byte change. The members
differ in the CI fixture's `tuna-test` UID 1000 AccountsService session
selection (`gnome` versus `tuna`) and in one `environment.d` file. Both write
`TUNA_FORCE_ANIMATIONS=1`, which only Tuna reads. The `tuna` member alone also
writes `TUNA_HW_CURSOR=1` (#1931, ADR 0015), which moves its hardware cursor
onto the `tuna-input` thread. The `tuna` lane fails unless that thread exists
and no cursor-plane call was refused (`hw-cursor.json`). The pair is therefore
no longer a comparison between otherwise identical images. No automatic
login, GNOME keybinding write, GDM theme replacement, hidden-session rewrite
or Shell.Eval admission is involved.

Before either image build or boot, the normal CI path must verify the exact
platform digest under the existing TunaOS cosign subject/issuer policy and
retain its real `platform-cosign.json` output, actual
`platform-verification.json` process witness and exact `index.json` bytes,
including the unique linux/amd64 membership. The witness binds the pinned
Cosign 3.1.4 executable/version, exact subject/issuer-constrained argv, actual
exit status, command bounds, stderr and original stdout hash. Its successful
cryptographic invocation remains mandatory; the consumer never treats copied
JSON as signature verification. Modern Sigstore output names the exact
repository-at-platform digest and `https://sigstore.dev/cosign/sign/v1`;
its empty optional object is not fabricated into extracted certificate claims.
Supply all three files as `--reference-base-evidence`. The published
wheel-policy receipt identifies the image but does not itself contain a
signature-verification result.
CI acquires the pinned cosign binary through the existing Sigstore installer
action; it does not assume Go is installed on the native runner.

The ordinary platform path uses the same verifier via
`scripts/lib/vm_gnome_reference.py verify-platform --platform-digest sha256:… --out DIR`:
it retains the two platform files for the supplied strict digest in
`ghcr.io/tuna-os/marlin`, with one actual verification invocation and the same
certificate policy. The shared `validate_platform_verification` consumer binds
that modern envelope to its process witness without imposing the stock index.
In contrast, `verify-base --out DIR` and `validate_base_bytes` remain strict
stock-reference operations: they additionally require exact index29097 bytes
and unique platform104870 linux/amd64 membership. A different ordinary platform
witness cannot qualify the paired stock reference.

After the switcher, both members also run the keyboard input aids' sequence
(`scripts/lib/vm_input_aids.py`, the V-A11Y-* gates' own) and keep
`input-aids/member.json`. The leg does not judge it. `native-reference-context`
runs `vm_input_aids.py compare`, which writes `input-aids-pair.json`. Its
verdict is FAIL when a member is missing or incomplete, when GNOME 51 did not do
what the installed gates require, or when a client was sent different input on
the two. One difference is accepted, as `PASS (explained: …)`: Mutter 51 restarts
Mouse Keys' acceleration at every key autorepeat and Tuna Desktop does not
([keyboard-input-aids.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/keyboard-input-aids.md)). A FAIL fails the
job; the `P-A11Y-04 input aids pair` annotation and the JSON say why.
[Run 51465574688](https://github.com/tuna-os/tuna-desktop/actions/runs/51465574688)
on main recorded the first explained PASS.
Mouse Keys distances are recorded, not compared. Toggle Keys' bell is not
visible on GNOME, so the pair compares only that Caps Lock still works.

Both members then run the accessibility preferences' sequence
(`scripts/lib/vm_a11y_prefs.py`, P-A11Y-05, #351) and keep
`a11y-prefs/member.json` with its PNG frames. All input is QMP input. The guest
probe `tuna-vm-a11y-prefs` only reads, sets and restores a fixed list of keys and
reads the shell's AT-SPI tree. The parts are:

- **Menu:** with every menu feature off, `always-show-universal-access-status`
  shows and hides the indicator live; the open menu's rows are kept in order
  with their checked states.
- **Focus:** Ctrl+Alt+Tab, then Tab, with `keyboard-focus-visible-timeout` at 2
  and at 0; which control has AT-SPI focus, and which show the focus fill at
  onset and at least 6 s after the key.
- **Motion:** Super opens and closes the overview with `reduced-motion` at its
  default and at `reduce`; whether rapid framebuffer grabs caught a frame
  between the two settled screens, and whether the shell itself has animations
  on (`org.gnome.Shell.Introspect AnimationsEnabled`).

The sequence leaves the top bar with Escape, which Tuna Desktop obeys. On an
emptied desktop GNOME Shell 51.0 keeps its key focus there (`panel.js` only
focuses the default window), and closing the overview restores it (`main.js`
`popModal`). So the sequence then opens the input aids' client
(`tuna-vm-input-aids`), whose window takes the focus (mutter
`meta_window_focus`), and closes it. `measured.focus.left_by` records which way
each focus round left the bar.

An incomplete member, including one whose settings were not confirmed restored,
is recorded and does not fail its boot. `native-reference-context` runs
`vm_a11y_prefs.py compare`, which writes `a11y-prefs-pair.json`:

- **PASS** accepts three differences
  ([accessibility-shell.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/accessibility-shell.md)): Tuna Desktop's extra Read
  Aloud and Color Filter rows; the focus fill at a timeout of 2, if GNOME keeps it lit at both
  values while Tuna Desktop clears it at 2 and keeps it at 0; and the overview at
  `reduce`, if GNOME still animates it while Tuna Desktop snaps.
- **INCONCLUSIVE** means that only motion is undecided. Either captures were too
  slow to show the default animation or to rule one out, or GNOME reported
  `AnimationsEnabled` false with `enable-animations` on. GNOME Shell 51.0
  inhibits its animations without hardware rendering (`main.js`
  `_shouldEnableAnimations`), and these legs boot plain `virtio-vga` without GL.
  So expect INCONCLUSIVE, not PASS, until the GNOME leg renders in hardware or
  forces animations. The menu and focus parts are still judged.
- **FAIL** is any other difference, a control that did not behave, a missing or
  incomplete member, or members of different commits or base images.

The step is report-only: its `P-A11Y-05 accessibility preferences pair`
annotation carries the verdict and each difference, and the job does not fail on
it. Run 51774460971 reported FAIL because the GNOME member was incomplete (`the
top bar kept the keyboard after the overview` stopped the focus and motion parts
and the restore; the sequence then used the overview to leave the bar) and its
Tuna leg stopped earlier in the switcher step (`overview did not dismiss before
prepare`). On commit `c966be17eea9a9ecfae0e31052965ea8052ef526`, main run
[52311596546](https://github.com/tuna-os/tuna-desktop/actions/runs/52311596546)
completed both members: menu and focus passed with only the two documented
deviations (Color Filter row; GNOME's St panel keeping focus lit while Tuna
clears it at 2 s), and GNOME's motion was unmeasured under software rendering.
The pair still reported FAIL on `Tuna: motion reduce open is intermediate` and
`Tuna: motion reduce close is intermediate` because 7–8 ms QMP grabs caught the
29–36 ms two-process Wayland surface commit skew (`0.036` s open, `0.029` s
close) where `tuna-compositor` had already snapped the overview (`0.481–0.511`
of `0.5116` total pixel change) while `tuna-shell-gtk`'s `search` and `dash`
surfaces (`1.65%` / `3.06%` of sampled pixels) were still mapping or unmapping.
`motion_result` in `scripts/lib/vm_a11y_prefs.py` now distinguishes that
sub-`RESOLVED_SECONDS` surface-sync skew from a multi-frame overview animation
or slow fade. On commit `c051141cc809f1ba8ec45cab9215e404c8721013`, main run
[52440082438](https://github.com/tuna-os/tuna-desktop/actions/runs/52440082438)
confirmed it: Tuna's overview showed no in-between frame at `reduce`, focus
differed only as documented and GNOME's motion was again unmeasured. The pair
still reported FAIL because Read Aloud's menu row (`org.tuna.speech
shortcuts-enabled`, on by default) showed checked and was not an accepted
difference. The sequence now turns that key off with the other menu features and
accepts the row. Main run
[53101726241](https://github.com/tuna-os/tuna-desktop/actions/runs/53101726241)
on commit `1c7cc655413507b15f37e478319a57ecb3084df8` confirmed it:
both members were complete, and the verdict was INCONCLUSIVE with no differences
and no error.

| Part | Result |
| --- | --- |
| Menu | Passed on both: the indicator and menu show and go, all rows unchecked. Explained: Tuna Desktop's Read Aloud and Color Filter rows |
| Focus, timeout 2 | Passed: both light only the focused control at onset; later GNOME's is still lit (explained) and Tuna Desktop's is clear |
| Focus, timeout 0 | Passed: both light only the focused control at onset and later |
| Motion, `default` | GNOME unmeasured (`AnimationsEnabled` false, open and close `none`); Tuna Desktop open and close `intermediate` |
| Motion, `reduce` | GNOME unmeasured, as above; Tuna Desktop open and close `none` |

That run's overall conclusion was failure, with a failing `marlin-vm` leg; its
`native-reference-context` job succeeded.

The fixed route
`GuestAgent.run("gnome-reference", OP, JSON)` executes only
`/usr/libexec/tuna-vm-gnome-reference OP JSON`; `OP` is one of `admit`,
`prepare`, `observe`, `file` or `stop`, with the existing transport deadline
capped at 30 seconds. Original stock-GDM and logind/native session admission
comes from this observer. The GNOME path branches before all Tuna DRM-log
and `TUNA_COMPOSITOR_STATE` readiness loops, without a Tuna fallback.
After password submission it waits for the same session's actual compositor,
bus and DRM admission within the existing login deadline. A partially
started session never causes another password to be typed into the desktop.
If that unchanged greeter deadline expires, `greeter-before-login.json`
retains the last actual admission observation and latest transport error,
including missing original-principal or payload-integrity prerequisites.
The diagnostic is failure evidence, never admission or a deadline extension.
The observer queries each logind session property with its own `--property=`
option, as the existing lifecycle probe does. `loginctl` treats a comma-joined
value as one property name and returns no properties; it is not `systemctl`'s
multi-property syntax. Original active-VT, native package and session-owner
admission stay required; an empty observation is never accepted.

The paired consumer owns its real two Files windows and one Settings window,
original process/ELF identities, read-only settings, public AT-SPI snapshots,
physical QMP held-key/Down actions and bracketed framebuffer captures.
`wm-reference/member.json` and the paired context receipt describe those
actual observations. AT-SPI bus/object identities are not WM or kernel
window identities. Context readiness is not a visual-parity verdict and
does not close P-WM01; the actual paired visual assessment remains required.
Source changes and controlled transport tests establish no native runtime
pass. Missing admission, evidence, held-phase observations or strict owned
cleanup must fail rather than silently skip a member.

## Native lifecycle observations

QEMU's guest agent executes a fixed probe with a root UID, while the
compositor, shell and application clients must belong to the non-root
session owner. Artifacts record window IDs, app IDs, rectangles, process
PIDs/start ticks and redacted session metadata. They contain no process
arguments, passwords or application titles.

The last of the existing five pristine boots runs these checks after the
feature tour:

| Gate | Actual operation and evidence |
| --- | --- |
| V-WELCOME-DIALOG | On each source-built lifecycle boot, before the Escapes that leave the startup overview (`scripts/tuna-vm-lane` `welcome_dialog_gate`, #3584): the first login's welcome dialog (layer `tuna-welcome`) is over the open overview with `Take Tour` focused in the shell's AT-SPI tree; QMP Tab, Up and Down move the focus to `Skip`, `Take Tour` and `Skip`; Return (Escape on the app-integration boot) closes the dialog and leaves the overview open |
| V-PANEL-LAYOUT | Before the tour starts on the clean desktop (`scripts/lib/vm_shell_gates.py` `run_panel_layout`, reusing `scripts/lib/tuna-panel-dash-check.py`): reads the `Top Bar` AT-SPI tree (`Activities`, `Date and Time`, `System` in LTR order) and moves the QMP HID tablet pointer to each control to capture its hover pill (`screendump`) at 100% scale (`1280x800`) and 125% fractional scale (`1024x640` logical via temporary `DisplayConfig.ApplyMonitorsConfig` through `packaging/marlin/vm-lane/tuna-vm-desktop-gates` `gates-scale`, restored afterward). Asserts Activities within GNOME's 3 px border of the left edge, System within 3 px of the right edge, and the clock's accessible and pill centres within 1 physical px of the output's centre (panel-layout/panel-layout.json, panel-layout-*.png) |
| V-PANEL-STATUS-CLICK | Right after the tour (`scripts/lib/vm_shell_gates.py` `run_status_click`, #1994). Before each click it closes Quick Settings, parks the pointer mid-screen, presses mute twice and waits for the OSD layer to go. The QMP HID tablet then clicks (1240, 12), points 8 and 16 px either side and `System`'s AT-SPI centre; each must show Quick Settings in the shell's AT-SPI tree. After any miss every point is clicked again, which tells a gap from lost input. Two more clicks at (1240, 12) are reported but not judged: `tour-routing` uses the mouse QEMU had current in the tour, `osd-showing` clicks while the OSD is up. Each row in status-click/status-click.json has the mouse, the OSD state and where the compositor's pointer ended |
| V-LIFECYCLE-OWNER | Root probe, non-root `gdm-password` login session, three application surfaces/processes |
| V-NORMAL-INPUT / V-NORMAL-INPUT-FAIL-CLOSED | A real GTK client receives ordinary QMP keys while unlocked, then receives none while locked; artifacts contain only counts and PID, never key values |
| V-MOUSE-HANDEDNESS | Nine physical QMP clicks pass through native libinput to the same non-root GTK client while the real GNOME mouse setting changes false→true→false; left/right swap, middle stays unchanged, exact before/after counters retained in lifecycle/mouse-handedness.json |
| V-POINTER-LIVE | GNOME mouse speed/natural-scroll, acceleration profile (`flat`, then `adaptive`), middle-click emulation (on, then off) and scroll-wheel emulation (button 2 → `on-button-down` with BTN_MIDDLE and button lock, then off) reach live libinput device state and restore, asserted on the compositor's per-device readback. Each option needs at least one mouse offering it; wheel emulation is asserted on mice offering button scrolling and BTN_MIDDLE in `pointer_buttons` (libinput rejects a button the device lacks). Then, on mice reporting `accel_custom_available`, `accel-profile` `custom` with a `custom-accel-config` curve makes the device's libinput profile `custom`, a curve libinput rejects (65 speeds, one negative) returns it to the device default, a zero step takes Mutter's fallback curve (custom again), and resetting both keys restores it. Both source-built and published guests must report profile/button and custom-acceleration state, offer at least one custom-capable mouse, and provide GNOME 51's wheel-emulation and `custom-accel-config` schema; absence fails rather than skipping proof. Snapshots: lifecycle/pointer-live.json and pointer-live-events.json (#343) |
| V-POINTER-HOTPLUG | A QMP-hotplugged USB mouse arrives with the current settings already applied (DRM DeviceAdded path); unplug drops it while survivors keep theirs; bus discovery, arrival and survivor snapshots retained in lifecycle/pointer-hotplug.json (#343) |
| V-STRIP-COLUMN-CHORDS | Inside the installed strip proof (`--strip-image`), after Super+] shares Alpha and Beta's column: Super+Up and Super+Down walk focus between them with the geometry unchanged; Super+[ expels Alpha into a new full-height column on the left at the column's width; Super+, takes Beta, the next column's top window, below Alpha; Super+. sends Beta back out to the right; Super+] consumes again. Each endpoint is three stable observations of the compositor snapshot (strip-acceptance/endpoint-*.json) |
| V-CURSOR | After the strip proof, on the HID tablet: hovering a GTK entry of the main `tuna-vm-desktop-gates` fixture draws the client's cursor-shape `text` from the theme, another client's body its `default`; `cursor-size` 48 redraws the text shape at 48 px live; with `locate-pointer` on, a lone QMP Ctrl tap ripples once at the pointer over observed frames and finishes (a guest watcher polls the state file). Settings restored (desktop-gates/cursor-*.json) |
| V-APP-POPOVER | A click on the fixture's GTK menu button shows its popover (an xdg_popup with a grab; a painted swatch changes the screendump below the button); a click on a maximized bystander client outside it dismisses it, the press never reaches the bystander and the app window is unchanged; the next click there does reach it (desktop-gates/popover.json, popover-*.png) |
| V-WINDOW-BUTTONS | GTK's own title buttons (decoration layout `:minimize,maximize,close`, bounds from GTK on the compositor's window geometry): maximize fills the work area below the top bar, restore returns the original rectangle, minimize hides the window and Alt+Tab restores and focuses it there, close ends the app (desktop-gates/window-buttons.json) |
| V-MINIMIZE-ANIMATION | GNOME 51's minimize for a Wayland window (#894; windowManager.js `_minimizeWindow` 1183-1201, Mutter sets icon geometry only from X11 `_NET_WM_ICON_GEOMETRY`) in both states of the overview. Overview closed, run over at least two observed frames with partial fade at the session's 400 ms × slow-down duration and completed: after the overview's dash has published the window's icon (`dash_icon_targets`, a real rectangle in the output's bottom half), Escape, then Super+H minimizes to the output's leading corner at scale 0 (`[x, y, 0, 0]`, the session is left to right), not that icon; Alt+Tab restores it over observed frames to its rectangle. A minimize toward nowhere, more than one target or the dash icon fails. Overview open: GNOME 51 animates nothing there (windowManager.js 51.1 `_shouldAnimate()` is false while `Main.overview.visible && !Main.overview.closing`, so `_minimizeWindow` calls `completed_minimize` at once); with the overview's dash showing that icon, the GTK window's own minimize request (`gtk_window_minimize` on SIGUSR1, sent by the armed guest watcher) minimizes it with no minimize started and no frame drawn, toward the icon or anywhere; a click on its overview preview restores it to its rectangle and closes the overview onto it. After every gate, pass or fail, the overview is closed and any minimized fixture window restored, so one failing gate does not fail the next (desktop-gates/minimize*.json, unminimize*.json) |
| V-MOTION-POLICY | Right after V-MINIMIZE-ANIMATION, in the same running session with the overview closed: `gsettings` as the session user sets `enable-animations` and `reduced-motion`, and the compositor's `motion_policy` must follow with no restart. Each minimize is a QMP Super+H on the main GTK fixture and each restore Alt+Tab. Full: the minimize runs for 400 ms × the session's slow-down factor with a partial fade, and at least one observed frame's rectangle differs from the window's undisturbed buffer rectangle. Reduced (`fade-only`): the same scaled duration and partial fade, every observed frame exactly at that buffer rectangle, and the restore shows the window at its original rectangle with no restore started or drawn. Off: the window ends minimized with no minimize started or drawn. Full again: one more minimize animates. Both settings are put back whatever fails. This reads the compositor's published state, not pixels (desktop-gates/motion-*.json) (#493) |
| V-TRAY | The nested proof's StatusNotifierItem stub (`scripts/lib/tuna-tray-item-stub.py`) as the session user: the item shows in the top bar's AT-SPI tree with its tooltip; a QMP click at the bar's origin plus its window-relative extents opens its menu (row showing, pixels drawn); Escape closes it; it leaves the bar when the item exits (desktop-gates/tray.json, tray-*.png) |
| V-A11Y-CLIENT | After V-TRAY, as the session user: an external GTK client (`tuna-vm-desktop-gates --a11y-client`, a separate process reading `Gtk.Settings`) reports `gtk-enable-animations`; `gsettings set org.gnome.desktop.interface enable-animations` false then true must reach that client and the compositor snapshot's `animations_enabled` in step after each change; the original value is restored (desktop-gates/a11y-client.json). Covers one external GTK4 client; V-A11Y-RESTART covers a GTK3 one. Qt itself is untested. The paired GNOME capture stays open under #351 |
| V-A11Y-RESTART | After V-A11Y-CLIENT (P-A11Y-05, #351): with `always-show-universal-access-status` and `visual-bell` off the top bar's AT-SPI tree has no Accessibility button; `gsettings` as the session user turns the first on and the button shows. A QMP click opens its menu, Tab reaches Visual Alerts and Space checks it, which sets `visual-bell`. Alt+F2, `r`, Return then restarts the shell once: a new process, the one the compositor supervises, with no restart spent from the crash budget. Both settings and every window ID are kept, the button is back, and its menu shows Visual Alerts still checked; Space clears it, the preference alone keeps the button up, and turning that off hides it. Last, a GTK3 client (`tuna-vm-desktop-gates --a11y-client`) follows `enable-animations` false then true in step with the compositor, as V-A11Y-CLIENT's does. Both settings are put back whatever fails (desktop-gates/a11y-restart.json, a11y-menu-*.png). The gate reports the old and new shell process, and the lane replaces exactly that one in the baseline its VT comparison uses, so any other shell exit still fails there |
| V-A11Y-FOCUS | After V-A11Y-RESTART (P-A11Y-05, #351), in the same shell: records the image's GTK 4 version and fails if `Gtk.Settings` has no `gtk-keyboard-focus-visible-timeout`, as the gate would then only test the shell's fallback timer. `gsettings` as the session user sets `keyboard-focus-visible-timeout` to -1, 2, 5 and 0. For each value a QMP key moves focus: Ctrl+Alt+Tab to Activities first, then Tab to the clock and Shift+Tab back. Before each key no top bar button may be lit; after it only the focused one of Activities, the clock and System may show the focus fill (white at 17%). The fill is read from framebuffer pixels inside the button's AT-SPI bounds, in a strip above its label, against an unlit frame. It must clear after about 3 s, 2 s and 5 s, and for 0 still be lit after 8 s; AT-SPI must then still report only that button focused. Each frame is timed before and after its capture, so the shown time is a span. GLib rounds GTK's N-second timer to between N - 0.25 and N + 0.75 s, so the span must lie within N - 0.15 to N + 0.85 s. Those windows never overlap for 2, 3 and 5 s. A span that is not clearly in or out is measured again, up to four tries, then fails. Escape leaves the bar and the original value is put back whatever fails; the shell process must not change (desktop-gates/a11y-focus.json, a11y-focus-*.png). No paired GNOME 51 capture: GNOME's St panel ignores the key |
| V-BACKGROUND-COLORS | After V-NIGHT-LIGHT (P-ST-11, #365), on the first empty workspace (Super+Page Down), as windows cover the first one: QMP framebuffer pixels at three desktop points (upper left, bottom left, bottom right), clear of windows, layers and the pointer, while `gsettings` as the session user changes `org.gnome.desktop.background`. Over the image's own opaque picture a new `primary-color` changes nothing. With `picture-options` `none`, solid shading paints `primary-color` red, a new `secondary-color` changes nothing and a live change to yellow repaints; `horizontal` then `vertical` shading runs red to blue on its own axis. Colours are within 40 per channel (the nested G-WALLPAPER-COLORS tolerance), unchanged ones within 6. Every original value is put back whatever fails, and the first picture's pixels must return (desktop-gates/background-colors.json, background-*.png). No shell restart. GNOME 51.2 reads `same` in the paired capture ([run 51650444594](https://github.com/tuna-os/tuna-desktop/actions/runs/51650444594)) |
| V-BACKGROUND-PLACEMENT | After V-BACKGROUND-COLORS (P-ST-08, #360), on the first empty workspace: the guest probe writes a 320×320 PNG (a white border round four coloured quadrants) and an SVG of the same shape in other colours, and `gsettings` as the session user selects them for both `picture-uri` keys over a magenta `primary-color`. QMP framebuffer pixels at five desktop points clear of windows, layers and the pointer must show the part of the picture GNOME places there, or magenta where it does not reach, for the PNG at `centered`, `scaled`, `stretched`, `wallpaper`, `zoom` and `spanned` and the SVG at `centered` and `zoom`. The five points tell every placement from the others but `spanned` from `stretched`, which are the same on one output. Every original value is put back whatever fails, the first picture's pixels must return and the files are removed (desktop-gates/background-placement.json, background-*.png). One output at scale 1 only; no paired GNOME 51 capture |
| V-BACKGROUND-SLIDESHOW | After V-BACKGROUND-PLACEMENT (P-ST-08, #360), on the same workspace and points: a GNOME XML slideshow of that PNG for 15 s, a 20 s overlay transition to the SVG, the SVG for 15 s and a 20 s transition back, its `starttime` the guest's current second. For one whole cycle every frame must be the slideshow at the guest's own clock, at most 5 s behind (resample, decode and the 1 s crossfade), and the frames must show in order day, a 30-70 % blend, night, a blend back and day again; a frozen, late or stepping slideshow fails. Then the same XML without its closing tag paints `primary-color`. Settings, first picture and files as above (desktop-gates/background-slideshow.json, with every sample and its guest times, background-slideshow-*.png). No suspend, clock step or shell restart and no paired GNOME 51 capture |
| V-BACKGROUND-CLOCK-STEP | After V-BACKGROUND-SLIDESHOW (P-ST-08, #360), on the same workspace and points: the same pictures in an XML slideshow with 300 s static slides. Once the day picture shows, the guest probe stops the active time synchronization units and steps the wall clock 400 s forward, into the night slide: the night picture must show within 10 s. The clock is then put back (from its offset to `CLOCK_BOOTTIME`) and the day picture must return within 10 s; the units are started again. A step later than 210 s into the slideshow could reach the blend back to day before the deadline, so the gate fails without stepping. The panel clock's redraw is what makes the compositor re-sample, so the gate covers both (desktop-gates/background-clock-step.json, background-step-*.png). No suspend |
| V-CLOSE-DIALOG | GNOME 51's "not responding" dialog (P-WM-11, #1035), last of the desktop gates: a small native Wayland GTK window (`tuna-vm-desktop-gates --window hung`) takes focus and answers its pings under about 8 s of QMP pointer motion with no `tuna-close-dialog` layer. Held with SIGSTOP and hovered again, it gets the dialog within 20 s; the shell's AT-SPI tree shows its "Is Not Responding" title with Force Quit and Wait. A QMP click on Wait hides the dialog and leaves the process stopped (`T`) and its window mapped; the dialog comes back, and a click on Force Quit removes the window and the dialog and ends the process. The fixture is retired, pass or fail (desktop-gates/close-dialog.json, close-dialog-wait.png, close-dialog-force-quit.png) |
| V-WINDOW-MENU | After the desktop gates, on the HID tablet, a fresh main `tuna-vm-desktop-gates` GTK fixture, its original rectangle read once it is focused and drawn (the compositor lists a toplevel from creation at a provisional 800×600 with no buffer and places it at the client's size on its first buffered commit, so only that rectangle was ever on screen; run 46216730804 compared against the provisional one): a QMP right click on its header bar's empty left end opens GNOME 51's window menu, read by its fixed labels (Take Screenshot, Hide, Maximize, Move, Resize, Always on Top, Always on Visible Workspace, Close, in that order, none greyed out) inside the menu's own `Window Menu` toplevel of the shell's AT-SPI tree only, as GNOME's window menu is its own BoxPointer actor (`windowMenu.js`), so another toplevel's Close, such as a notification banner's, neither stands in for the menu's nor counts as a second one; clicks on its rows at the `tuna-window-menu` overlay's origin plus their window-relative extents: Always on Top puts the window in the snapshot's `above` and, chosen again, takes it out; Maximize fills the work area, after which the menu offers Restore and greys out Always on Top, and Restore returns the original rectangle; Hide minimizes it and a click on its overview preview brings it back; Close removes the window and ends the app (wm-gates/window-menu*.json) |
| V-X11-INPUT-FOCUS | A plain Xlib window (`tuna-vm-wm-gates --x11-window`, ctypes libX11, ICCCM input hint set, as xev in the nested proof) on the session's reserved display: once the compositor focuses it, the X server's input focus (`XGetInputFocus`) is that window, not PointerRoot; with the pointer moved off it a QMP key reaches it (wm-gates/x11-focus.json) |
| V-X11-ICONIC | The same window: NormalState without `_NET_WM_STATE_HIDDEN` when mapped; Super+H, the window menu's Hide (Alt+Space, then a click on the row) and the client's own `XIconifyWindow` (WM_CHANGE_STATE IconicState) each make it `WM_STATE` IconicState with `_NET_WM_STATE_HIDDEN` and minimized in the snapshot; a click on its overview preview and Alt+Tab make it NormalState without (wm-gates/x11-iconic.json) |
| V-X11-RESTART | SIGTERM to the compositor's one Xwayland child: its X11 window leaves the snapshot, every native window keeps its ID, `x11_ready` returns with one new Xwayland child on the same display (and a new `ibus-x11` when one ran), the old client exits, and a new Xlib client on that display maps and takes focus (wm-gates/x11-restart.json). Xwayland stays running for the rest of the lifecycle; the VT and sleep comparisons compare app windows and processes, not it |
| V-WORKSPACES-FIXED | A fresh `bystander` GTK fixture and GNOME's Multitasking keys set as the session user through `tuna-vm-wm-gates wm-multitasking` (only `num-workspaces`, `dynamic-workspaces` and `workspaces-only-on-primary`, each value validated): `num-workspaces` 4 with `dynamic-workspaces` off leaves four workspaces in the snapshot and Super+Shift+End (QMP) puts the window on the 4th; `num-workspaces` 2 moves the same window to the new last workspace; `dynamic-workspaces` on is applied live; Super+Shift+Home brings the window back, and the user's own values are restored whatever happened (wm-gates/workspaces-fixed.json). Installed counterpart of G-WS-FIXED (P-WM-08) |
| V-WM-KEYS | A fresh `bystander` GTK fixture on the first of 12 fixed workspaces (`gates-stop` first retires what earlier gates left), and GNOME's window keys set as the session user through `tuna-vm-wm-gates wm-keybindings` (only `switch-to-workspace-3`, `move-to-workspace-3`, `switch-to-workspace-12`, `toggle-above`, `toggle-on-all-workspaces` and `show-desktop` in `org.gnome.desktop.wm.keybindings`, each value a strict accelerator list). Super+F3 to Super+F8 (QMP), pressed before they are bound, change nothing. Bound, `move-to-workspace-3` takes the window to the 3rd workspace and follows it, `switch-to-workspace-12` and `switch-to-workspace-3` go to the 12th and the 3rd and leave the window where it is, `toggle-above` and `toggle-on-all-workspaces` turn on and off again, and `show-desktop` hides the window and brings it back, all read from the compositor snapshot. Every keybinding and Multitasking value the user had is then restored and read back whatever happened, each on its own; one that is not back fails the gate (wm-gates/wm-keys.json). Installed counterpart of G-WM-KEYS-NUMBERED, G-WM-KEYS-NUMBERED-ALL and G-WM-KEYS-PARITY's show-desktop (P-WM-09) |
| V-MODAL-DIM | A fresh `modal-parent` GTK fixture (a solid-color 640x420 window that opens and closes its own GTK modal dialog on SIGUSR1) and GNOME's `org.gnome.mutter attach-modal-dialogs` set as the session user through `tuna-vm-wm-gates wm-attach-modal` (that key only, `true` or `false`; an image without it fails the gate): with the key on, the open dialog makes the snapshot's `modal_dim` name the parent as dimmed and a parent pixel in the QMP framebuffer is 88/127 of its original value (within 3 per channel); the key off restores the pixel live with the dialog still open; on again dims it again; closing the dialog removes the parent from `modal_dim` and restores the pixel. The user's own value is restored whatever happened (wm-gates/modal-dim.json, modal-dim-*.png). The 500/250 ms fades are timed by MP-DIALOG-DIM and MD-DIM, not here (P-AN-06) |
| V-A11Y-DWELL | A fresh `launched` GTK fixture (a plain 640x420 window that publishes its press count and the last press's button) and GNOME's hover-click keys set as the session user through `tuna-vm-wm-gates wm-dwell` (only `dwell-click-enabled`, `dwell-mode`, `dwell-time` and `dwell-threshold`, each value validated); all pointer input is QMP tablet input. In window mode with a 2 s dwell, resting on the window maps one `tuna-pointer-a11y` layer centred on the pointer (within the threshold plus 1 px), then makes exactly one button-1 press, and no second one while the pointer stays still. With a 60 s dwell, so that none runs out meanwhile, a click on the top bar's Dwell Click button (found in the shell's AT-SPI tree) opens the chooser and a click on Secondary Click sets the snapshot's `click_type`; the next 2 s dwell makes one button-3 press and the type returns to `primary`. In gesture mode the dwell shows the `crosshair` cursor while the direction is read; with the pointer left still the gesture ends, the crosshair goes and nothing is clicked. Hover click is switched off first and the user's own values are restored whatever happened (wm-gates/a11y-dwell.json). Installed counterpart of G-A11Y-DWELL and G-A11Y-DWELL-CHOOSER (P-A11Y-07) |
| V-FOCUS-MODES | On an empty workspace, fresh `modal-parent` and `launched` GTK fixtures (earlier gates' fixtures are retired first), the upper one moved by a real Super+drag until the lower shows beside it, and GNOME's focus policy set as the session user through `tuna-vm-wm-gates wm-focus-policy` (only `focus-mode`, `auto-raise`, `auto-raise-delay`, `raise-on-click`, `mouse-button-modifier` and `resize-with-right-button`, each value validated); every write is awaited in the snapshot's `focus_policy`, and every point comes from the live rectangles, stacking and layers. All input is QMP input, and each window is entered from a desktop point over 50 px away, past Mutter's sticky focus. In click mode, hovering the lower window changes neither focus nor stacking. Sloppy focuses it without raising it and keeps it focused over the desktop. With auto-raise and a 600 ms delay the entered window is raised, seen no sooner than 500 ms after the pointer was sent. Mouse focuses the entered window without raising it and leaves nothing focused over the desktop. The user's own values are restored whatever happened, and one that is not back fails the gate (wm-gates/focus-modes.json). Installed counterpart of G-FOCUS-SLOPPY, G-FOCUS-AUTORAISE and G-FOCUS-MOUSE (P-WM-09) |
| V-FOCUS-CLICK | The same two windows, settings and restore, in click mode. With `raise-on-click` false a click focuses the lower window and leaves it beneath; with it true a click raises it. With `mouse-button-modifier` `<Alt>`, a Super+drag leaves the window's rectangle unchanged and the overview closed, and an Alt+drag moves it by the drag distance, within 2 px per axis for the tablet's rounding. Held keys and buttons are released on failure too (wm-gates/focus-click.json). Installed counterpart of G-FOCUS-RAISE-ON-CLICK and of G-FOCUS-MODIFIER's move (P-WM-09) |
| V-FOCUS-X11 | The same settings and restore on two overlapping XWayland windows, fresh `first` and `again` Xlib fixtures (`wm-stop` first retires what the V-X11-* gates left, and must confirm it); both must be in the snapshot under the fixtures' `x11_window_id`. With `raise-on-click` false a click focuses the lower window, makes it the X server's input focus and leaves it beneath; with it true a click raises it. With `mouse-button-modifier` `<Alt>`, a Super+drag leaves its rectangle unchanged and the overview closed, and an Alt+drag moves it by the drag distance. With `resize-with-right-button` true, an Alt+right-drag from the bottom-right third grows the window by the drag distance with its top-left corner fixed, and maps no window menu; with it false the same drag opens the window menu, GNOME's rows in order, and leaves the rectangle unchanged, and Escape closes the menu. Distances are within 2 px per axis. All input is QMP input, and held keys and buttons are released on failure too (wm-gates/focus-x11.json). Fails as well when no X11 window can start, or the window menu is broken. Installed counterpart of G-FOCUS-RAISE-ON-CLICK and G-FOCUS-MODIFIER on XWayland windows (P-WM-09) |
| V-A11Y-TREE | After the desktop gates, `scripts/lib/vm_shell_gates.py` with its own main and bystander fixtures: the shell's showing, named AT-SPI nodes (role, name, top-level frame, in tree order) at the panel, the overview with a window preview hovered and quick settings (Super+S) carry every frame and control of the nested goldens `tests/a11y/{panel,overview,quick-settings}.txt` in the golden's order. The dash's app buttons and the hovered preview's Close depend on what is installed; the audio, brightness, Wi-Fi, wired, Bluetooth, printer, mobile and power-mode tiles depend on the machine's services and must be whole (tile and its menu) or absent; the sound output menu button shows only with more than one output device (gnome-shell 51 volume.js:173) (shell-gates/a11y-*.json) |
| V-NOTIFY | `notify-send -a "Tuna VM Gates"` as the session user, a session-bus monitor recording `ActionInvoked` and `NotificationClosed`: the banner (layer `tuna-shell-banners`) shows top centre under the bar; the pointer moved onto it expands it to its action button and holds it (GNOME 51 shows a banner's actions only expanded, messageList.js:628-649, and expands it under the pointer, messageTray.js:1105-1108); a second notification waits while it shows (one banner at a time); a QMP click on the action reaches the app (`ActionInvoked open`) and the queued banner shows; Super+N focuses it and Delete closes it (reason 2); Super+N then Escape expires the next (reason 1); a low-urgency one never banners (shell-gates/notify-*.json) |
| V-NOTIFY-DND | Do Not Disturb by keys (Super+S, Shift+Tab to the tile, Return): the tile reads checked and `show-banners` false; two notifications banner nowhere but Super+V lists them as one collapsed per-app group showing the newest card; Tab and Return expand it under Collapse, Escape collapses it in the open menu, Clear empties the list; a critical one still banners; the tile off restores `show-banners` and banners (shell-gates/dnd-list.json) |
| V-CAPTIVE-PORTAL | Emulated captive-portal check (`scripts/lib/vm_shell_gates.py`, `packaging/marlin/vm-lane/tuna-vm-desktop-gates`): a local HTTP/1.1 server bound to the guest's primary IPv4 address (the active connection's `Ip4Config` `AddressData[0]`, read over D-Bus; NetworkManager binds its connectivity probe to the device interface, so a loopback server is unreachable) returns `302 Found` (`Location: .../portal`) on `/nm-check` in `portal` mode and `200 OK` (`X-NetworkManager-Status: online`) in `online` mode; `/run/NetworkManager/conf.d/zz-tuna-vm-captive-portal.conf` points NetworkManager's connectivity URI at it and `Reload(1)` + `CheckConnectivity()` drives the active connection to `PORTAL` (`2`); the shell posts `"Sign in to Network"` with the connection's name in `Notifications`; a QMP click on the banner activates `"default"`, opens `org.gnome.Shell.PortalHelper`, and loads the redirected `/portal` page; switching the server to `online` and rechecking returns NetworkManager to `FULL` (`4`) and closes the login window; original NetworkManager config and state are restored in `finally` (shell-gates/captive-portal.json, captive-portal.png) |
| V-SOUND-FEEDBACK | A GTK3 client run as the session user with `GTK_MODULES=canberra-gtk-module` (`tuna-vm-desktop-gates --sound-client`) shows a `Gtk.MessageDialog` and plays nothing itself, so the sound can only come from the module. The client enables both GTK sound settings (`gtk-enable-event-sounds` and `gtk-enable-input-feedback-sounds`) on itself only: from libcanberra's source, not yet measured in the VM, the module is expected to stay silent for every event, dialogs included, with GNOME's default (`input-feedback-sounds` off). Two cases with the same client and the same 8 s `pw-record` capture of the default sink's monitor: with the module, `/proc/PID/maps` lists it and the capture is audible; in a private mount namespace with an empty directory over the module's, it is not mapped, the dialog still shows and the capture is silent. The default sink must be the one ALSA HDA device and no other output stream may be playing; a module silent on GTK's Wayland backend is retried through Xwayland, and the evidence names the backend. Evidence (shell-gates/sound-feedback.json): the libcanberra, gtk3 and tuna-desktop versions, whether the image shipped that libcanberra (`shipped-packages.txt`), the module's path and SHA-256, the client's effective GTK sound settings, the output streams seen, and each capture's peak, RMS, byte count and SHA-256, never the audio. The base image digest, test image ID and package name are in the lane manifest (`--meta`). The sink's volume and mute state are restored |
| V-SOUND-PROFILE | Blocking. It and V-SOUND-PROFILE-RESTART were promoted after both passed in run [51846680659](https://github.com/tuna-os/tuna-desktop/actions/runs/51846680659) on main at `9eb7f8dff` (that run failed on the unrelated V-LOCK-FPRINT). The lane's HDA card cannot show this: libgnome-volume-control lists one Configuration per canonical profile of a port, Settings hides the row for fewer than two, and QEMU's stereo `hda-duplex` has only `output:analog-stereo`. The gate therefore hotplugs QEMU's `usb-audio` with `multi=on` (stereo, 5.1 and 7.1 alternate settings) over QMP and unplugs it at the end, so every other gate still sees the HDA card alone. `wpctl` only makes the card the default output. Then Tab, Return and arrow keys on stock Settings' Configuration row choose another profile (`output:analog-surround-51` when the list offers it, as the card has a native six-channel setting, else the first other one), one arrow key at a time: after each key the gate waits up to 2 s for the list's focus to move, whatever order the accessibility tree lists the items in. It walks Down first, and Up once two keys in a row have moved nothing, sends at most twice the number of offered items plus four, and presses Return only on the target. The gate then requires PipeWire's active profile to be that one, WirePlumber to have stored it, the default output to be the new profile's node, and the shell's quick-settings output list to show the new output and not the old one. The configured default output is put back. The evidence records the list's items, the item focused first, the target, the walk (each key sent and the item focused after it; `wait` is another look at the target after a key that seemed lost), and whether the list closed and what the row showed after the final Return (`sound-profile-chosen.png`). When the keys never focus the target, the gate fails without Return, naming the target, the last focused item and the items visited, and `sound-profile-list.png` shows the list. In that case, and when the profile did not change in time, it also has the last lines of Settings' output and of the user journal of WirePlumber and PipeWire since the card was attached, and a control: the same profile set directly with `wpctl set-profile`, and what was active and stored 4 s later. The failure detail has the conclusion of these near its start; the control never makes the gate pass. Evidence: `shell-gates/sound-profile.json` (kept under 8 KB), in the `marlin-vm` artifact |
| V-SOUND-BALANCE | Runs before V-SOUND-PROFILE plugs in its USB card, so that it does not depend on that card being unplugged again, on the lane's own HDA card: the default sink must be that `snd_hda_intel` device, with two channels and an active output `Route`. `wpctl` only sets a balanced 50% to start from. Tab and Right on stock Settings' Balance slider then make the Route's quieter channel at most 0.8 of the louder one (cubic scale, as the sliders use), and Settings is closed. In quick settings (Super+S), Tab reaches the output slider (`Volume`) and ten Left presses must lower the Route's loudest channel by at least 0.05 while each channel keeps its share of the loudest within 0.02 and the sink node's `channelVolumes` agree with the Route's within 0.02, also after quick settings has closed. The saved level and mute state are put back, balanced, after a failure too. Evidence: `shell-gates/sound-balance.json` |
| V-SOUND-PROFILE-RESTART | Blocking: a failure fails the lane, also when the gate cannot run or is never reached, but it does not stop the persistence, Restart or Power Off gates of its session. In the session V-RESTART logs in after the lane has rebooted the guest, the same USB card is plugged in again and must come back with the profile chosen in V-SOUND-PROFILE; the gate never sets the profile again, and it fails as `not run` when that gate changed no profile. It failed in marlin-vm runs [51555050830](https://github.com/tuna-os/tuna-desktop/actions/runs/51555050830) and [51567132762](https://github.com/tuna-os/tuna-desktop/actions/runs/51567132762) (the card came back with `output:analog-stereo`). The later main runs 51782420732, 51811473740 and 51804380504 recorded why: the harness replugged the card into another USB port (the card name ended `-4-00`, not `-3-00`), so the guest saw another card, while the stored `output:analog-surround-51` had survived the reboot. Both halves now plug the card into xHCI port 4, and in run [51846680659](https://github.com/tuna-os/tuna-desktop/actions/runs/51846680659) the card came back with `output:analog-surround-51`. On pass and failure the evidence has the card's name, the chosen profile and the one WirePlumber had stored before the reboot (`before_reboot`), the one stored for that name after the login, before the card is plugged in (`login`), the last reading of the card with its name, active and stored profile and the default output (`after`), and the last lines of this boot's user journal of WirePlumber and PipeWire (`diagnosis.journal`). So one run tells apart a choice that was never stored (`before_reboot` lacks it), one lost over the reboot (`login` lacks it) and one that was stored but not applied when the card came back (`login` has it and `after` shows the card with another profile); a card that came back under another name shows in `after`. A failure to bring the chosen profile back begins with which of these happened: the card name differs from before the reboot; the stored entry was already missing or different before the plug; the entry could not be read; or the entry was right, followed by what the last reading of the card showed: the card could not be read, was not in PipeWire, had no active profile, ran the chosen profile (so the failure is something else), or ran another one (WirePlumber did not apply the entry). When the card came back with another profile, the detail also names the three stored values. `sound-profile-restart-result.json` also has the card name before and after, the chosen and active profiles, the stored value before and after the plug, and on such a failure the journal lines. A reading that only explains the result never changes the verdict. Evidence: `shell-gates/sound-profile-restart.json` (kept under 8 KB) and `shell-gates/sound-profile-restart-result.json`, in the `marlin-vm` artifact |
| V-SETTINGS-USERS | Blocking. It was promoted after passing report-only in the `marlin-vm` job of run [51649809034](https://github.com/tuna-os/tuna-desktop/actions/runs/51649809034): a failure fails the lane, also when the gate cannot run or is never reached, and it has no report job and writes no `settings-users-result.json`. It runs before V-SETTINGS-REGION, and V-SETTINGS-NETWORK stays the last of these gates. The guest saves tuna-test's AccountsService `RealName`, and stock Settings opens on `system users`, started with `systemd-run --user` in the session user's own manager. The panel stays locked: a QMP pointer click on the Name row's entry (role `text`, name `Name`, as the settings probe recorded it) must give it the keyboard focus, then Ctrl+A, the new name `Tuna Renamed` and Return are typed. Nothing else sets that name: AccountsService must report it, and the shell's Log Out dialog, opened from quick settings' Power Off Menu by keys, must be titled `Log Out Tuna Renamed` (`settings-users-log-out.png`). The dialog is cancelled with Escape, after a failure too, so the session is never logged out. A polkit prompt or refusal fails the gate, which says that the row could not be edited without authentication, or was refused; it does not unlock the panel. Cleanup cancels any polkit prompt and quick settings, closes Settings, and writes the saved name back through AccountsService if it differs; the gate fails if it does not read back. `diagnosis` in the evidence has the AccountsService reading and the ends of the accounts-daemon and polkit journal and of Settings' output. Evidence: `shell-gates/settings-users.json` and the gate's line in `assertions.txt` |
| V-SETTINGS-REGION | Blocking. It was promoted after passing with the retry in place in main ci runs [51846680659](https://github.com/tuna-os/tuna-desktop/actions/runs/51846680659), [51859607353](https://github.com/tuna-os/tuna-desktop/actions/runs/51859607353), [51888758936](https://github.com/tuna-os/tuna-desktop/actions/runs/51888758936), [51898602068](https://github.com/tuna-os/tuna-desktop/actions/runs/51898602068), [51909605761](https://github.com/tuna-os/tuna-desktop/actions/runs/51909605761), [51919576076](https://github.com/tuna-os/tuna-desktop/actions/runs/51919576076) and [51920681093](https://github.com/tuna-os/tuna-desktop/actions/runs/51920681093). The guest saves tuna-test's `org.gnome.system.locale region`, and stock Settings opens on `system region`. Reads of Settings' accessibility tree are retried while it has no unique application root, as just after it starts. A pointer click on the Formats row (retried up to three times until the Formats dialog shows), then on Germany (German) and Select, must set the key to `de_DE.UTF-8`. The evidence records locale1's `Locale`, AccountsService's `FormatsLocale` and the page's row. The format applies at the next login and the repo's crates do not read it, so this is app-owned and claims no shell reaction. Cleanup closes Settings and restores (or resets) the key, which the gate checks. On a failure `settings-region-tree.json` has Settings' and the shell's accessibility trees. Evidence: `shell-gates/settings-region.json` and the gate's line in `assertions.txt` |
| V-SETTINGS-PRINTER-ADD | Blocking. It was promoted after passing report-only in runs [52530605926](https://github.com/tuna-os/tuna-desktop/actions/runs/52530605926) and [52562236774](https://github.com/tuna-os/tuna-desktop/actions/runs/52562236774): a failure fails the lane, and it has no report job and writes no `settings-printer-add-result.json`. The guest starts a print server on its own loopback (`127.0.0.1:8631`: one queue over IPP, and its PPD), and stock Settings opens on `printers`. A pointer click on Unlock… must raise the shell's polkit dialog; typing tuna-test's password must dismiss it and unlock the panel. Add Printer… must open the Add Printer window, whose entry is clicked and given that address. That window has app_id `gnome-control-center`, not Settings' `org.gnome.Settings`; the gate clicks in it only while it is focused and belongs to Settings' window. Its device list is not in the accessibility tree, so once the No Printers Found and Searching for Printers pages are gone the gate clicks where the first row is, then Add (answering polkit again if it asks). CUPS (`lpstat -v`) must then have a queue on that server, and the shell's Printers tile must name it. Cleanup cancels any polkit prompt, closes Settings, removes the queue (`lpadmin -x`), which the gate checks, and stops the server. On a failure `settings-printer-add-tree.json` has both accessibility trees. Evidence: `shell-gates/settings-printer-add.json` |
| V-SETTINGS-UPDATES | Blocking. It was promoted after passing report-only in runs [52530605926](https://github.com/tuna-os/tuna-desktop/actions/runs/52530605926) and [52562236774](https://github.com/tuna-os/tuna-desktop/actions/runs/52562236774): a failure fails the lane, and it has no report job and writes no `settings-updates-result.json`. Stock Settings opens on `system` in the session user's own manager (`systemd-run --user`). Once the System panel settles, the gate asserts there is no Software Updates row, reads `ListActivatableNames` and the bus owners for `org.freedesktop.PackageKit` and `org.gnome.Software` on the session and system buses, and asserts both are absent. App-owned disposition with no setting to change on this image. Cleanup closes Settings and unloads its transient unit. On a failure `settings-updates-tree.json` has both accessibility trees. Evidence: `shell-gates/settings-updates.json` |
| V-SETTINGS-SHARING | Blocking. It was promoted after passing report-only in runs [52530605926](https://github.com/tuna-os/tuna-desktop/actions/runs/52530605926) and [52562236774](https://github.com/tuna-os/tuna-desktop/actions/runs/52562236774): a failure fails the lane, and it has no report job and writes no `settings-sharing-result.json`. The guest checks that `gsettings list-schemas` has no `org.gnome.desktop.file-sharing` and that `command -v rygel` fails, then opens stock Settings on `sharing` in the session user's own manager (`systemd-run --user`). Once the window settles, the gate asserts no Sharing panel or Sharing sidebar row appears (and no File Sharing or Media Sharing controls) and records which panel Settings showed. App-owned disposition with no setting to change on this image. Cleanup closes Settings and unloads its transient unit. On a failure `settings-sharing-tree.json` has both accessibility trees. Evidence: `shell-gates/settings-sharing.json` |
| V-SETTINGS-ONLINE-ACCOUNTS | Blocking. It was promoted after passing report-only in run [52562236774](https://github.com/tuna-os/tuna-desktop/actions/runs/52562236774): a failure fails the lane, and it has no report job and writes no `settings-online-accounts-result.json`. Stock Settings opens on `online-accounts` in the session user's own manager (`systemd-run --user`). Once settled on `Online Accounts`, the gate asserts `Connect an Account` is present and `Your Accounts` is absent, records whether `Offline — unable to connect accounts` is shown, and inspects `org.gnome.OnlineAccounts` on the session bus without activating it (calling `ObjectManager.GetManagedObjects` on `/org/gnome/OnlineAccounts` when owned and asserting zero `org.gnome.OnlineAccounts.Account` objects). App-owned disposition with no account configured on this image. Cleanup closes Settings and unloads its transient unit. On a failure `settings-online-accounts-tree.json` has both accessibility trees. Evidence: `shell-gates/settings-online-accounts.json` |
| V-SETTINGS-BLUETOOTH | Blocking. It was promoted after passing report-only in run [52674836701](https://github.com/tuna-os/tuna-desktop/actions/runs/52674836701): a failure fails the lane, and it has no report job and writes no `settings-bluetooth-result.json`. It runs on an **emulated adapter**, so physical radio hardware, pairing and hot-plug of a physical adapter are not covered. The guest loads `hci_vhci`, runs `tuna-vm-bt-emulator` (a BR/EDR controller on `/dev/vhci`; no Arch package ships BlueZ's `btvirt`) and restarts `bluetooth.service`. It also loads `mac80211_hwsim`: its Wi-Fi radio is a second, unblocked rfkill switch, without which gsd-rfkill calls Bluetooth off Airplane Mode and Settings disables `Enable`. The shell looks for adapters again when BlueZ adds or removes one. Stock Settings opens on `bluetooth`, and the gate waits for the adapter's content. Real pointer clicks turn its `Enable` switch off and on. Each time it asserts BlueZ's `Adapter1.Powered`, the Bluetooth rfkill soft block and the shell's Bluetooth quick-settings tile. Settings showing an Airplane Mode page, a module that does not load, or a missing `/dev/vhci` or adapter fails the gate, with the modprobe output and bounded emulator, `bluetoothd` and kernel journals in the evidence. The release step, and `gates-stop`, close Settings, unblock the radio, stop the emulator and unload what the gate loaded, so no later gate sees an adapter. A cleanup command that fails, or an adapter left behind, fails the gate or `gates-stop`. On a failure `settings-bluetooth-tree.json` has both accessibility trees. Evidence: `shell-gates/settings-bluetooth.json` (with the trees Settings showed) |
| V-SETTINGS-NETWORK | Blocking. It was promoted after passing in the `marlin-vm` job of runs [51614584111](https://github.com/tuna-os/tuna-desktop/actions/runs/51614584111) (main, 2026-12-24) and [51614747092](https://github.com/tuna-os/tuna-desktop/actions/runs/51614747092), both report-only passes. An earlier run, 51555050830, had failed with the device still activated after the first Space, on a build from before Settings opened in the user's session. It is the last of these gates, because it takes the guest's network down (the guest agent uses virtio-serial, not the network). NetworkManager's one wired device must be the lane's `virtio_net` card, activated, and quick settings' Wired tile on; the active connection is saved. Stock Settings opens on its Network panel, started with `systemd-run --user` as a transient unit of the session user's own manager, so that polkit judges it by the user's display session as it would a Settings opened from the shell (the sound panel still starts through `runuser`). A QMP pointer click on the switch in its Wired group (role and group as recorded by the settings probe), at its AT-SPI extents from Settings' window origin, once two reads in a row have it at the same place, turns the device off (keys are not used: in ci run 51577526825 AT-SPI had the switch focused, yet Space left it on and Settings' search took the focus; why is not known): NetworkManager must report it disconnected (30) with no active connection, and the shell's Wired tile must be off (`settings-network-off.png`). A second click on the same switch then turns it on: the device must be activated (100) on the saved connection and the tile on again (`settings-network-on.png`). The evidence names the last `step` reached, and `presses` has the switch's name, state and focus before each Space and right after it. When NetworkManager does not follow a click, the failure starts with the decisive fact (a refusal, the switch still in its old state, the switch moved and then back, or the switch moved but not the device). After a failure at any step from the first NetworkManager reading on, `diagnosis` in the evidence, gathered before `release` closes Settings, has the switch's state, name and focus, the focused node, a last NetworkManager reading with its state reason, for a device that did not follow the NetworkManager states polled, the ends of Settings' output and of the NetworkManager and polkit journal since the gate started, and Settings' cgroup and logind session, with `settings-network-failed.png`; the logs lose their oldest lines to keep the file under 6 KB. The guest probe's `gates-network` only reads NetworkManager, the journal and logind, and opens Settings; after a pass or a failure its `release` closes Settings, checks that its unit is gone and activates the saved connection if it is not up, and the gate checks that it is. Evidence: `shell-gates/settings-network.json` and the gate's line in `assertions.txt` |
| V-TILING-KEYS | Super+Up fills the work area below the top bar (GTK reports maximized), Super+Left tiles the left half, Super+Left again restores the original rectangle, Super+Right tiles the right half, Super+Down restores; GTK's size follows each, and the fixture counts no arrow press (shell-gates/tiling.json) |
| V-WORKSPACE-KEYS | Super+Page Down switches to a new empty workspace with no focus, the `tuna-workspace-popup` layer appearing and going (a guest watcher polls the state file), Super+Page Up returns focus to the window; Super+Shift+Page Down/Up move it and follow; each switch records one slide of 250 ms times the session's slow-down factor over more than one frame; the workspace list ends as it began and no Page key reaches the client (shell-gates/workspaces.json) |
| V-TOUCHPAD-SWIPE | P-IN-02 on an emulated clickpad: QEMU has no multitouch touchpad, so `tuna-vm-desktop-gates gates-touchpad STEP` makes D-TOUCHPAD-SWIPE's uinput Synaptics clickpad (`scripts/lib/tuna-uinput-touchpad.py`) for each of five fixed steps, waits until the compositor lists it, swipes, samples the state file with the fingers held and after the release, and removes it. Three fingers up hold the overview part way, further as they move on and not yet open, and it opens on release; down closes it; a slow swipe lifted at rest short of half way settles back closed; left goes to the next workspace and right comes back, each one finished slide marked as a gesture. At the end the overview is closed, the first workspace is active, no swipe is active and the compositor no longer lists the clickpad. A guest kernel without uinput fails the gate, naming the missing module (shell-gates/touchpad-swipe.json) |
| V-WINDOW-MOVE-RESIZE | QMP button presses and stepped tablet motion: a header-bar drag moves the window by the drag (at least half, as the nested G-APP-DRAG bound); drags from 4 px outside the geometry, in GTK's invisible shadow border, resize it from the right edge, bottom-right corner and left edge by exactly the drag; Super+left drag moves it without the client's press and without opening the overview; dragging the header to the left and top screen edges shows GNOME's tile preview over the half or the work area and tiles or maximizes on drop (Super+Down restores); leaving the edge drops the preview and tiles nothing (shell-gates/move-resize.json) |
| V-ACCENT-COLOR | After V-WINDOW-MOVE-RESIZE (P-ST-11, #365): the main fixture is carried to the empty workspace after it (Super+Shift+Page Down) and its header bar held at the left screen edge. While GNOME's tile preview shows, `accent-color` goes blue, red and blue as the session user: in the QMP framebuffer a preview point clear of the window gains at least 60 red and loses at least 60 blue, then matches its first frame within 6, and a desktop point beside the preview stays within 6 throughout. The window leaves the edge before the drop, and the accent, the window's position and its workspace are put back whatever fails (shell-gates/accent-color.json, accent-*.png). Covers the tile preview only, not the accent's other consumers; no shell restart. GNOME 51.2 reads `same` in the paired capture ([run 51650444594](https://github.com/tuna-os/tuna-desktop/actions/runs/51650444594)), its tile preview opened directly, not by a held drag |
| V-OVERVIEW-FOCUS | Super then Escape returns keyboard focus to the window that had it, at its rectangle and on top, for the main fixture and then for the maximized one after a click focused it; a key typed afterwards reaches that client (shell-gates/overview-focus-*.json) |
| V-OVERVIEW-PICKER | Super+Shift+Page Down puts the main window on the next workspace and Super+Page Up comes back; the overview previews every shown window of the workspace scaled down; the strip is three 43x26 thumbnails 49 px apart at y 102 ending in an empty workspace, the active card 849x509 at y 152, with a vivid accent pixel 2 px left of the active thumbnail in the screendump; a thumbnail click switches with the overview open; the window's preview dragged onto the first workspace's thumbnail moves the window there (shell-gates/overview-*.json, overview-*.png) |
| V-APP-GRID | Thirty `.desktop` entries and one launch fixture in the session user's `~/.local/share/applications`: a QMP click on Show Apps (the dash layer's origin plus the toggle's AT-SPI extents) opens the grid (`overview_state` 2, the `tuna-shell-appgrid` layer); it shows Page 1 and Page 2 and Next Page but no Previous Page; a click on Next Page turns it; a click on the launch fixture's tile, on whatever page it is on screen, launches it (a focused, mapped GTK window) and closes the overview. The entries are removed at cleanup (shell-gates/app-grid.json, app-grid.png) |
| J-SEARCH-COMPOSE-SOURCES / -CAPS / -DEDUP / -SLOW / -ACTIVATE / -CANCEL / -FAIL | After the shell gates, `scripts/lib/vm_search_gates.py`: the [search composition rules](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/search-result-composition.md) with QMP typing and clicks in the overview. The guest probe installs fixture apps and `gnome-shell/search-providers` files in the session user's data directory, serves the providers from one process on a bus name each, puts one in `sort-order` and the image's own providers in `disabled`; both keys are reset and the files removed at cleanup. The gates start once the shell has searched every provider. SOURCES: the app row, then the sections in selection order though the providers answer in reverse. CAPS: 6 of 8 matching apps, 3 rows of 4 or 5 results. DEDUP: an app that is also a provider keeps its tile and section, and a second `.ini` for its desktop id is never searched. SLOW: with one provider answering after 10 s, the app and two others show within 5 s, the late answer gets no section and the same overview searches again. ACTIVATE: Return on the default, a click on a row and a click on a section's app icon reach the owning provider's `ActivateResult` or `LaunchSearch` with the query's terms. CANCEL: a newer query replaces the results, and the older one's answer, logged after the newer was asked, never shows. FAIL: a provider whose bus name left the bus blocks no other; its `ServiceUnknown` error is saved apart from a provider that answered with nothing. Not covered here: Flatpak sandbox activation and the FlatPark suite apps, which have [their own report-only leg](#report-only-flatpark-suite-search), as has Compass (`J-SEARCH-COMPOSE-COMPASS`) (search-gates/*.json, composed.png) |
| V-SEARCH-DISABLE-EXTERNAL | In the same fixture session, before FAIL kills a provider (P-ST-11, #365): a search for an app that is also a provider shows its tile and the provider's row. `disable-external` is set to true live; fresh searches, retried up to ten times because the shell reloads providers on its own time, must then show the tile alone, no provider row, and no `asked` event in any provider's log. With the key restored the provider's row returns. No shell restart. GNOME 51.2 reads `same` in the paired capture ([run 51650444594](https://github.com/tuna-os/tuna-desktop/actions/runs/51650444594)) (search-gates/disable-external.json, disable-external.png) |
| V-ICON-THEME | Next (P-ST-11, #365): the probe installs an icon theme named after the run's nonce in the session user's `~/.local/share/icons`, whose `applications-system` is solid magenta, and one app with that icon. With a search for the app open, the QMP framebuffer inside its tile (AT-SPI extents) has under 50 magenta pixels; `icon-theme` set live to the fixture theme draws a solid magenta square 48 to 160 px wide there within 15 s, and restoring the key removes it, the tile in place throughout. Covers one search tile only; no shell restart. GNOME 51.2 reads `same` in the paired capture ([run 51650444594](https://github.com/tuna-os/tuna-desktop/actions/runs/51650444594)) (search-gates/icon-theme.json, icon-theme-*.png). For these two gates and V-SEARCH-ENABLED the probe takes only `true`, its own theme's name and a list of its own opt-in provider, keeps the user's values first, and puts each back, or resets a key the user never set, in the gate and again at cleanup, which also removes the theme |
| V-SEARCH-ENABLED | Next, still before FAIL (P-ST-11, #365): one fixture provider's `.ini` has `DefaultDisabled=true`. A search that it and an ordinary provider would both answer shows its app's tile and the ordinary provider's row, but none of its own, and the providers' log since the fixture started has no `asked` event for it. `enabled` is set live to a list of that provider alone; fresh searches, retried up to ten times, must then log it as asked and show its two rows. With the key restored it is not asked and has no row. The ordinary provider's row must show in all three states. No shell restart. GNOME 51.2 reads `same` in the paired capture ([run 51650444594](https://github.com/tuna-os/tuna-desktop/actions/runs/51650444594)) (search-gates/enabled.json, enabled.png) |
| V-VT | VT away/back, DRM pause/activate events, unchanged process identities and app rectangles, matching body plus a fresh visible count update from the real GTK client |
| V-VT-KEYS | Three keyboard round trips by QMP keys (#1417): Ctrl+Alt+F&lt;away> goes through the compositor's own binding (libseat `change_vt`, the `drm: switching to VT` log line), and Ctrl+Alt+F&lt;session> on the other VT, which the kernel console handles, comes back. Each round must make the session inactive in logind while away and active again after the return. After the three rounds, a plain F&lt;away> key must not switch the VT, the process identities must not change, the body difference must stay below 20%, and the GTK client must get a fresh key and repaint (lifecycle/vt-keys.json) |
| V-SLEEP-DELAY-INHIBITOR | On the unlocked desktop the compositor's snapshot records its logind sleep delay inhibitor held, and logind's inhibitor list (`systemd-inhibit --list`) shows a `delay` inhibitor on `sleep` from "Tuna Desktop" for the session user's compositor PID, as GNOME 51's screen shield holds one while unlocked (lifecycle/sleep-delay-before.json) |
| V-SUSPEND-UNLOCKED (with -GPU-PM / -GPU-UPLOAD) | The first real suspend starts from the unlocked desktop and is requested by the shell's own Suspend row (V-SUSPEND-MENU), not by the guest agent; the same checks as V-SUSPEND, so the first snapshot after wake must already be locked |
| V-SUSPEND-MENU | That suspend's request (#1210): Super+S, then physical Tab and Return to Power Off Menu and Suspend, with no guest-agent call between the last Return and QEMU `suspended`. Read after the wake checks, dbus-monitor on both buses must show exactly one `org.gnome.SessionManager.Suspend`, from the shell's bus name; the manager's name owned by the original compositor; exactly one logind power request, `SuspendWithFlags(16)` (`SD_LOGIND_SKIP_INHIBITORS`) from that compositor's PID; `PrepareForSleep(true)` after it; and no `EndSessionDialog.Open` (lifecycle/suspend-menu.json) |
| V-SUSPEND-LOCKED-FRAME | Across that suspend the compositor's `sleep_delay` record shows exactly one sleep whose inhibitor it released only once every lit output had scanned out a frame drawn locked, no release without that, no overrun of logind's `InhibitDelayMaxUSec`, and the inhibitor taken again after wake (lifecycle/sleep-delay-after.json). QEMU's display while suspended is logged as a non-gating observation |
| V-SUSPEND | The second real suspend, from a locked session (which has no power menu, so the guest agent calls logind): real logind suspend reaches QEMU `suspended`; the first guest snapshot after `system_wakeup` must already be locked, with all application identities intact and a frame that differs from the desktop by more than 25%. Whether the real varied lock mask repaints within five seconds is logged as a non-gating observation, since S3 resume can leave the scanout black while locked |
| V-SLEEP-AUTH-FAIL-CLOSED / V-SLEEP-FRESH-AUTH | The second real suspend interrupts a correct password attempt delayed by actual pam_exec (prepended to both unlock stacks: `gdm-password`, which GDM's reauthentication worker runs for the lock in this GDM session, and the private helper's `tuna-lock`); the method is the private helper or GDM's root `gdm-session-worker` started after the desktop, each bound to its own delay child and physically gone after the cancel; the real PAM success from the old generation is refused, then fresh correct authentication succeeds |
| V-SLEEP-CLIENT-REPAINT | The same GTK client receives a fresh key and visibly repaints after wake/unlock |
| V-VT-FAIL-CLOSED | VT away/back while locked keeps the mask and original application processes |
| V-VT-KEYS-LOCKED | On the lock screen, Ctrl+Alt+F&lt;away> switches away, as GNOME 51's non-maskable `switch-to-session-<n>` binding does. Ctrl+Alt+F&lt;session> comes back to a session that is still locked, with the mask repainted and the original application processes |
| V-AUTH-FAIL-CLOSED | Real PAM services (`gdm-password` and `tuna-lock`) temporarily run `auth required pam_unix.so` then `auth required pam_deny.so` (and `account required pam_deny.so`), written to `/etc/pam.d`, which Linux-PAM reads before `/usr/lib/pam.d` where GDM installs `gdm-password`: pam_unix asks for and checks the password, pam_deny refuses by policy. Escape lifts the curtain on a conversation begun after the swap (or cancels one begun before it, then lifts again); the correct test password is typed only into that conversation's unanswered question, and the gate needs that same request answered, retired unauthenticated and uncancelled, and denied to the shell, with no `pam_unix` or `unix_chkpwd` password-check failure in the window, the session still locked and the apps unchanged. `pam_deny` alone asks no question, so the typed password never reached PAM (run 46213539801). Original services restored afterward |
| V-CAPTURE-INPUT-FAIL-CLOSED | Reachable real untrusted grim/wtype clients are denied capture/virtual-keyboard interfaces while locked; a successful Wayland connection is required and timeouts do not count as refusal; this does not assert that these interfaces are available while unlocked |
| V-SHELL-FAIL-CLOSED | Stop the portal and kill the lock UI; original app/compositor identities survive and the supervised replacement stays locked |
| V-GSD-PLUGINS | Each of the thirteen gnome-settings-daemon plugins the session target wants, MediaKeys included, is the packaged `gsd-*` binary, running as the session user as its unit's main PID and owning its bus name; `org.gnome.SettingsDaemon.Color` belongs to the compositor; A11ySettings has no owner; the session targets are active and the compositor holds `gnome-session-leader-fifo` (lifecycle/gsd-plugins.json, #355, #589) |
| V-GSD-POWER-IDLE | With `idle-delay` set to 20 s and no input, dbus-monitor records gsd-power's own `SetDimming(true)` before its `PowerSaveMode=3`; the compositor snapshot reports locked and `power_save_mode` 3; Return wakes it to 0 and gsd-power undims; the original delay is restored (lifecycle/gsd-power-idle.json, #355) |
| V-LOCKED-HINT | logind's `LockedHint` for the login session reads `no`; the session user's `loginctl lock-session` locks the compositor and the hint turns `yes`; the real password unlocks and it reads `no`; Super+L locks with `yes`; `loginctl unlock-session` unlocks with `no`, as GNOME 51's `screenShield.js` does (lifecycle/locked-hint.json, #846). Required on both acquisitions |
| V-UNLOCK-WAKE | After V-LOCKED-HINT: Super+L locks (the gate's last input) and gsd-power blanks the output once the shield is active (PowerSaveMode 3 in the compositor snapshot); the session user's `loginctl unlock-session`, with no input, unlocks and gsd-power's answer to the shell's `WakeUpScreen` brings PowerSaveMode back to 0 within 15 s, and the snapshot's rendered frame count advances past the blanked output's, as GNOME 51's `screenShield.js` `_continueDeactivate` wakes the screen on every unlock (lifecycle/unlock-wake.json, #1194; `scripts/lib/vm_unlock_wake.py`). Whatever the verdict, the session is then unlocked by password or woken by a key so the tour goes on |
| V-NOTIFY-LOCK | After V-UNLOCK-WAKE (P-NT-03, #348): the session user gets four fixture apps with their own `org.gnome.desktop.notifications.application` keys: one with GNOME's defaults, one with `details-in-lock-screen` on, one with `show-in-lock-screen` off, one with `enable` off. Super+L locks (the gate's last input) and gsd-power blanks the output (PowerSaveMode 3). With no input, a notification from the default app, through the real `org.freedesktop.Notifications` `Notify`, brings PowerSaveMode back to 0, with no idle fade over it, within 15 s and before the gate sends anything else, while the session stays locked. A critical one from the default app and one from each other app follow (critical from the disabled one). The lock screen's AT-SPI nodes show the default app's name with the count 2, and the detailed app's name, title and body. A dump of the shell's whole accessible tree, not showing nodes included (names, descriptions and exposed text), holds none of the default app's titles and bodies and no name or text of the other two; a tree with a node that could not be read fails. No banner shows. On QMP screendumps of the lit locked output, the source list's rectangle (the clock outside it) is byte-identical after a redacted notification is replaced by one with a very different title and body. As the control, turning on the default app's `details-in-lock-screen` shows both texts and changes that rectangle, and turning it off takes them out of the tree. The default app's box was built before its critical notification, so it had no critical fill; rebuilt by that round it takes one (as GNOME styles a box only when it builds it), so the rectangle differs from before, and a second on and off round restores it byte for byte. Each frame is taken twice in a row alike with the output lit before and after; if the output blanks again it is relit with Shift, which leaves the curtain down. Every sample until the gate's own unlock is locked. All text is synthetic. Whatever the verdict, the notifications are closed, the entries, per-app keys and `application-children` registrations removed, the global keys restored, and the session unlocked and lit; a guest that is not restored stops the tour (lifecycle/notify-lock.json, lifecycle/notify-lock-*.png; `scripts/lib/vm_notify_lock.py`) |
| V-NOTIFY-APP | After V-NOTIFY-LOCK (P-NT-03, #348), unlocked: the session user gets four fixture apps: one with GNOME's defaults, one with `show-banners` off, one with `enable` off, one with `force-expanded` on. Through the real `Notify`, the default app's banner opens collapsed (one body line, no action) and the `force-expanded` app's opens expanded. A `show-banners=false` notification, and a critical `enable=false` one, each sent behind a default banner, show no banner while it is up or after it left. Super+V lists the default and the `show-banners=false` apps; a whole dump of the shell's accessible tree holds no name, title or body of the disabled app. Switching the default app's `enable` off takes its listed notification away while the other stays. Whatever the verdict, the notifications are closed, the entries, per-app keys and `application-children` registrations removed, the global keys restored, and the session left unlocked and lit (lifecycle/notify-app.json; `scripts/lib/vm_notify_app.py`). Sound is V-NOTIFY-SOUND's; restart persistence is V-NOTIFY-PERSIST's |
| V-NOTIFY-SOUND | After V-NOTIFY-APP (P-NT-03, #348), unlocked, before any sound gate plugs in a card or moves the default sink: the default sink must be the lane's ALSA HDA card (`snd_hda_intel`) on a stereo profile with balanced channels, with no USB sound card, or the gate fails with the reason. V-NOTIFY-APP's four fixture apps are made again, and each case is one real `Notify` with `sound-name` `complete` inside its own 15 s capture of the sink's monitor (the sink at full level, then restored), with V-SOUND-FEEDBACK's thresholds (heard: peak 500 and RMS 5 or more; silent: peak 16 or less). The default app's banner shows and is heard. With its `enable-sound-alerts` off, and then with `org.gnome.desktop.sound` `event-sounds` off, the banner shows and the sink is silent. The `enable=false` app, sending a normal and then a critical notification, shows no banner and the sink is silent. With the settings restored the default app is heard again, so a sink that died cannot pass the silent cases. A capture that is short or of another sink, or a notification that landed less than 3 s before its capture ended, fails. Whatever the verdict, the sink's volume, the fixtures, `event-sounds` and the global keys are restored and the session left unlocked and lit; a failed restore stops the tour. The HDA output is emulated, so audible hardware output is not covered (lifecycle/notify-sound.json; `scripts/lib/vm_notify_sound.py`) |
| V-NOTIFY-SETTINGS | After V-NOTIFY-SOUND (P-NT-03, #348): the session user gets two `NoDisplay` fixture apps at GNOME's default policy, one under test and one control, and stock GNOME Settings is opened on its Notifications panel, with a wait of up to 30 s for it to register on the accessibility bus. The app's row is clicked, then its page's switches (gnome-control-center 51.0 `cc-app-notifications-page.blp`, told apart by subtitle) with the pointer, Tab only scrolling a hidden row into view, and each stored key is read back; no switch under test is written with `gsettings`. "Show in notifications list" off: the app's listed card leaves the date menu and its normal and critical notifications give no banner and no card, behind a control banner. On again: it banners. "Sound" off: `enable-sound-alerts=false` for that app alone, and its banner still shows (V-NOTIFY-SOUND listens to what the key silences). "Show Content" on, while "Show Banners" is on: `force-expanded=true`, its banner opens expanded and the control's collapsed. Alt+Left back to the panel, "Do Not Disturb" on: the global `show-banners=false`, neither app banners for longer than a banner stays, and the date menu lists both; off: a banner shows again. The app's page is opened again. "Show notifications above apps" off: listed, no banner. The lock screen's "Show Content" on, while its "Show Banners" is on: `details-in-lock-screen=true` for that app alone. Then four locked screens, each after Settings is closed and the earlier notifications dismissed, both apps sending after Super+L, the whole tree read, and the session unlocked with the password: (1) the app's title and body are on the lock screen and the control's are not; (2) after "Show notifications on lock screen" off, the app's name, title and body are nowhere in the shell's accessible tree while the control's source shows; (3) after the panel's "Lock Screen Notifications" off (global `show-in-lock-screen=false`), no name, title or body of either app is in the tree of a lock screen that shows, both `Notify` calls answered; (4) after it is on again, the control's source shows. The fixtures and global keys are restored whatever happened (lifecycle/notify-settings.json) |
| V-USB-PROTECTION | After V-NOTIFY-APP, on the source-built image only, because the published image deliberately does not ship USBGuard (#356): `usbguard`, absent from the shipped package list and installed but never enabled by the test layer, is configured as its administrator would (a generated policy, a polkit grant for `wheel`) and started; the devices already plugged in stay authorized and gsd-usb-protection reports it available. QEMU then hotplugs a USB disk four times and a USB keyboard once. With `usb-protection` off and the session locked it is admitted (control). With it on at `lockscreen`, `loginctl lock-session` turns USBGuard's `InsertedDevicePolicy` to `block`, USBGuard decides `block`, and for at least 3 s the kernel keeps the disk `authorized=0` with no interface. With that disk unplugged, the session still locked, `org.gnome.SessionManager` `SessionIsLocked` true and the policy still `block`, a USB keyboard is admitted by gsd-usb-protection; no key is sent through it and it is unplugged before the unlock. A disk plugged in after it, still locked, is refused again; `unlock-session` turns `SessionIsLocked` false and restores `apply-policy` without admitting it. Plugged in again while unlocked it is admitted. USBGuard is then stopped, and settings, rules, polkit rule and the controllers' `authorized_default` restored and gsd's critical notification about devices plugged in while locked closed, whatever the verdict; an unrestored guest stops the tour. If the policy does not open in the first, `usb-protection` off setup step, gsd-usb-protection is restarted and that step tried once more, which the gate's detail and `setup_retry` record, and the USBGuard, polkit and gsd journal tails taken then and on any failure are kept under `diagnostics`; no later step is retried. The checks above send no keyboard or pointer input; only the recovery after them does. That recovery leaves the session unlocked and lit, with a fresh idle timer: the password is typed once if it is locked, and Ctrl is pressed once if it is unlocked, then about once a second while its output stays blanked. Those samples are recorded under `recovery`, and the gate's detail notes a session that was unlocked but dark before that input (lifecycle/usb-protection.json; `scripts/lib/vm_usb_protection.py`) |
| V-RETENTION | After V-NOTIFY-APP and, on the source-built image, V-USB-PROTECTION; on the source-built image and, from the first release whose harness contains it there, the published image ([privacy-enforcement.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/privacy-enforcement.md#retention-and-restart-persistence), #356): the session user's trash gets two uniquely named files whose `.trashinfo` says 20 days and 1 day ago, and `old-files-age` is set to 7 (the default is 30). gsd-housekeeping purges only from an hourly timer and reads the privacy keys only when it starts, so it is restarted for each step, and for the first two a runtime drop-in on its unit alone preloads `tuna-vm-retention-tick.so` (test layer only), which shortens that purge timer to 4 s, leaves the plugin's other hourly timer (the donation reminder's) alone and logs each purge call; the packaged gsd binary and its purge code are unmodified. With `remove-old-trash-files` off, both files survive at least two purge calls (control). With it on, the 20 day old file and its `.trashinfo` are deleted, and the 1 day old one survives a further purge call. With the drop-in removed and the plugin restarted without the preload, `EmptyTrash` on `org.gnome.SettingsDaemon.Housekeeping`, the call behind Settings' button (not clicked here), deletes the remaining file and its `.trashinfo`. Fixtures, drop-in and settings are then removed or restored and the plugin restarted, whatever the verdict; an unrestored guest stops the tour. `remove-old-temp-files` has no gate: gsd deletes no temporary files under systemd (lifecycle/retention.json; `scripts/lib/vm_retention.py`) |
| V-LOCK-FAILLOCK | With `pam_faillock` in `gdm-password`'s auth stack (read as Linux-PAM reads it: each service and include from `/etc/pam.d`, else `/usr/lib/pam.d`, where GDM installs `gdm-password`) and `deny = 3` in `faillock.conf` (from an empty tally), three wrong passwords at the lock screen are each refused, then the correct one is refused too: the session stays locked and `faillock --user` lists exactly three failures, recorded by GDM's worker, which runs the lock's verification through GDM's reauthentication channel as GNOME 51's unlock dialog does. Each password is typed only into a password question no answer went to yet (Escape alone lifts the curtain for the first; later ones wait for the shell's next conversation) and counts as refused only when that same request was answered, retired unauthenticated and uncancelled, and denied to the shell; the four requests must be distinct. Polls read the serial journal through its last complete line, so a receipt still being written is never parsed (run 46198922339). `faillock --reset` and the original `faillock.conf` are restored before anything else runs; Escape cancels the shell's retry (whose `pam_faillock` preauth may have read the tally before the reset) and Return begins a fresh conversation, in which the correct password then unlocks (lifecycle/lock-faillock.json) |
| V-LOCK-FPRINT | After V-LOCK-FAILLOCK, on the source-built image only (its test layer adds Arch's `fprintd`; whether the shipped image already had it is recorded, not assumed): fingerprint unlock through GDM's reauthentication worker, the `gdm-fingerprint` PAM service of the GDM package installed in the VM and the real `pam_fprintd.so`. In marlin-vm that is the pinned native GDM candidate (51.1.1), not the GDM the image shipped; the evidence records the service file's owning package, version and sha256, and an unowned file fails. Emulated (ADR 0008 item 5): fprintd and its reader. `scripts/lib/tuna-fprintd-mock.py --system-bus` owns `net.reactivated.Fprint` with one enrolled finger while `fprintd.service` is stopped and runtime-masked; its finger is driven through a root-only socket, so no D-Bus policy is added. Super+L locks and Escape alone lifts the curtain; within 20 s the reader is claimed and verifying, and the claiming bus name's process must be root's `gdm-session-worker` with `pam_fprintd.so` in its maps, not `tuna-compositor` or the private PAM helper. `verify-no-match`: every sample for at least 2 s stays locked and the same worker begins another verification. `verify-match`: with no password typed, the session unlocks within 15 s and the claim is released. Login keyring, around that first match: the guest reads it (without activating the daemon) before the lock, locked before `verify-match` and for at least 2 s after the unlock; the login collection must exist with `Locked` false at every reading, the same secrets daemon process (pid and start time) must serve them all, and no keyring prompt may show after the unlock, as in GNOME, where locking the screen leaves the login keyring unlocked. A keyring locked before a fingerprint unlock: after the max-tries password unlock below and before the following lock, the guest locks the login keyring over the secrets service with no prompt and reads `Locked` true; `verify-match` then unlocks the session, and for at least 2 s the session stays unlocked while the keyring stays locked in the same daemon process with no keyring prompt, no password having been typed since the keyring was locked. The finger gives `pam_gnome_keyring.so` no password, and none is guessed or reused for it. The later password unlock of the control reopens it (`Locked` false, same daemon). A keyring the gate locked and finds still locked at the end is reopened with the fixture password (`keyring-unlock`), which fails the gate; failing to reopen it stops the tour. Vanished service: locked again with the same worker scanning, the mock is stopped mid-scan while `fprintd.service` stays masked, so D-Bus activation cannot replace it; every sample for at least 2 s stays locked, the name has no owner, the fixture password typed once unlocks within 15 s, and the compositor and lock screen processes are the same throughout the gate. The mock is started again, the next lock is verified by the worker and `verify-match` unlocks and releases the claim. This is emulated and stands for a vanished fprintd service, not a USB reader unplugged. Max tries, on the same emulated fprintd and reader: locked again with the worker scanning, `verify-no-match` is sent as many times as the installed service's `pam_fprintd.so` `max-tries` (default 3), each after the previous one's new verification; the claim is released, every sample for at least 2 s stays locked, a `verify-match` then is refused by the mock (no verification waits) and at least 2 s more stay locked, and no claim or verification begins again in that lock. The fixture password, typed once, unlocks; the next lock is verified by the worker again and `verify-match` unlocks. Control: with no enrolled prints and the session locked again, the compositor asks for the prints, nothing claims the reader, and the fixture password unlocks. The mock is then stopped, its files removed and `fprintd.service` unmasked, and the session unlocked (by password if it is still locked), whatever the verdict; an unrestored guest stops the tour (lifecycle/lock-fprint.json; `scripts/lib/vm_lock_fprint.py`) |
| V-LOCK-SMARTCARD-UNCONFIGURED | After V-LOCK-FPRINT, on the source-built image only. **The fail-closed half, not a smart-card unlock:** the image carries tunaOS's `/etc/pam.d/gdm-smartcard` (tunaOS#6149: sssd's `pam_sss.so` with `require_cert_auth`), and no sssd is configured. No PAM file is changed and nothing is emulated. The evidence records the service file's path, sha256 and lines, its modules, any that are not installed, and whether sssd is configured or running. With `org.gnome.login-screen enable-smartcard-authentication` on for the gate alone, Super+L locks, Escape lifts the curtain, and Shift+Tab, Shift+Tab, Space, Tab four times, Space choose Smartcard in Login Options, whether or not the Switch User button is shown; the first Shift+Tab reaches the Power button, which a hardware session always shows because the lock offers Suspend (#365), and the second reaches Login Options (the shell's own trace confirms the choice; a locked session's accessibility tree is never read). GDM's channel must run `gdm-smartcard` once; `pam_sss.so` must send a message (with no sssd socket it logs nothing); it must then ask one hidden question, `pam_sss`'s "Please (re)insert (different) Smartcard" (without a card it ends only once that is answered), and `0000` is typed there; the card must end unauthenticated and unavailable, once; the prompt must go back to the password by itself; every sample until the password, at least 2 s of them after the card, must be locked; and the fixture password, typed once, unlocks. The setting is then restored and the session unlocked, whatever the verdict; only a failure of either stops the tour. The unlock is V-LOCK-SMARTCARD-UNLOCK's, on its own leg; this stays as the separate fail-closed test (lifecycle/lock-smartcard.json; `scripts/lib/vm_lock_smartcard.py`) |
| V-LOCK-SMARTCARD-UNLOCK | On the dedicated `marlin-vm-smartcard` leg (`--profile smartcard-unlock`), built from pinned `ghcr.io/tuna-os/marlin@sha256:29a62068724c87d5c8bcbe54a3058d26a0b0c7dec5c6f020970ebbfda25b85fd` (`tuna-desktop 1.0.0beta.4-1` shipped, upgraded in the test layer to the PR's `arch-artifacts/tuna-desktop-*.pkg.tar.zst` while keeping `/etc/pam.d/gdm-smartcard`, `sssd`, `opensc`, `pcsclite`, `ccid`, `gdm`, and `pcscd.socket` unmodified; `packaging/marlin/vm-lane/Containerfile.smartcard`). Guest preflight verifies the unmodified PAM stack and active `pcscd.socket`, writes a temporary `/etc/sssd/sssd.conf` (`proxy` with `proxy_lib_name = files`, `local_auth_policy = enable:smartcard`, `pam_cert_auth = True`, and `[certmap/shadowutils/tuna-test]` matching `KRB5:&&<EKU>clientAuth<SUBJECT>^CN=tuna-test$` with `maprule = LDAPU1:({subject_dn_component.CN})`) and a throwaway local CA PEM, starts `sssd.service`, and enables `enable-smartcard-authentication`. It also replaces `/etc/opensc.conf` for the gate with `enable_pinpad = false`: QEMU's reader advertises a PIN pad it cannot run, and with it sssd asks no PIN (run 52674836701). QEMU attaches `-device usb-ccid` and `-device ccid-card-emulated,backend=certificates` backed by an NSS DB holding the mapped `tuna-test` clientAuth cert under a known card PIN (and two non-`clientAuth` certs). The session locks (`Super+L`), lifts the curtain (`Escape`), selects `Smartcard` in Login Options, observes a secret PIN query (never "Please (re)insert (different) Smartcard"), submits a wrong PIN (`999999`) and verifies the session stays locked for at least 2 s and re-prompts for the PIN without falling back to `password`, then enters the correct PIN (`246810`) and proves `gdm-smartcard` retires `authenticated=true` and unlocks the session without typing the account password. Cleanup unlocks by password if still locked, stops `sssd.service`, removes the temporary sssd/CA state, and restores `/etc/opensc.conf` and `enable-smartcard-authentication`; both shipped and tested `tuna-desktop` versions are recorded. sssd runs with `debug_level = 9`, and the cleanup records the tails of `p11_child.log`, `sssd_pam.log` and `sssd_shadowutils.log`, the CA database's permissions and the sssd processes (`stop.diagnostics`), so a card sssd does not accept can be explained (`lock-smartcard-unlock.json`; `scripts/lib/vm_lock_smartcard_unlock.py`). Passed on run 52698903219 (commit `81c8986cec084fbd60e458260f3830a046550bbb`, the pinned digest above, test image id `27eb042aff1b4a2095947ebf297191f4ae5ed0f126ce628b9b66c340c751a8b5`, tested `tuna-desktop 1.0.0beta.3-1`); runs 52705251498 and 52725983242 passed this gate too. Emulated card and reader, not physical ones |
| V-RUNA-LOCK-SMARTCARD-UNLOCK | On the `marlin-vm-smartcard-runa` leg: V-LOCK-SMARTCARD-UNLOCK's fixture image with `runa/vm/Containerfile.smartcard` on it (any GTK shell setting removed, so the session starts the package's default, Runa; no hardware-cursor flag), the same guest `sssd` preflight, emulated card and judgement, read from Runa's `runa-tuna:` trace lines. `runa/vm/drive --smartcard` logs in at GDM (V-RUNA-SMARTCARD-LOGIN), locks, presses Login Options and then Smartcard by their accessible names, types a wrong PIN, which leaves the session locked, then the card's PIN, which unlocks (`lock-smartcard-unlock.json`). Emulated card and reader, not physical ones |
| V-RUNA-LOCK-PASSKEY | On the `marlin-vm-runa` leg, in `runa/vm/drive` after V-RUNA-LOCK-FPRINT: a [passkey added on this computer](https://github.com/tuna-os/tuna-desktop/blob/main/docs/login-passkeys.md), with the installed GDM, `gdm-passkey` service, `pam_u2f.so`, polkit and Runa. Emulated: the security key, which `scripts/tuna-security-key` makes through `/dev/uhid`. Before one is added, Login Options has no Passkey. The session user, whom udev gives the key, sets and changes its PIN with `fido2-token`, as Settings does, makes a credential with `pamu2fcfg` and adds it through `pkexec`, whose question Runa shows. Then a wrong PIN leaves the session locked, the right PIN alone does too, and it unlocks once the key is touched. The password unlocks beside it. Without the key Passkey asks for it and stays locked. `userdel` of a second account takes its key off the list |
| V-RUNA-LOGIN-PASSKEY | After V-RUNA-LOGOUT: Passkey is chosen at Tuna's login screen on GDM, and the key's PIN and a touch log in. logind must name `gdm-passkey` as the session's service. The password then unlocks that session. Last, the key is plugged in again and reset, as Settings does for a blocked PIN: it has no PIN then, and with a new one it no longer unlocks |
| V-LOCK-KEYRING | After V-LOCK-SMARTCARD-UNCONFIGURED on the source-built image, and after V-LOCK-FAILLOCK on the published one, where it is wired from the first release whose harness contains it (no published run yet): what the login password does to the login keyring at login and at the lock screen, with the installed GDM, `pam_gnome_keyring.so` and `gnome-keyring-daemon`; nothing is emulated and no PAM file or package is changed. The evidence records the `gdm-password` file's path, owning package and sha256, the lines of its stacks that run the module with their arguments, the gnome-keyring version, and the process that owns `org.freedesktop.secrets` (pid, uid, executable, start time), which must be running already: the gate never activates it. **Login:** before anything is changed the login collection exists and its `Locked` is false, and the module's own journal record that it unlocked the keyring comes from the login session's leader, GDM's session worker, so neither an earlier screen unlock nor D-Bus activation passes for the login. **Unlock:** a random test item is stored, the collection is locked through `org.freedesktop.Secret.Service.Lock`, Super+L locks, both stay locked for at least 2 s, and the fixture password typed once unlocks both within 15 s with no keyring prompt answered; the item reads back. **Control:** locked again, one wrong password is refused and leaves both locked, with no new unlock record, and the right one then unlocks both. The same daemon process must serve every sample. Cleanup, whatever the verdict: the session is unlocked, a keyring prompt some other client opened is dismissed with Escape, the item deleted, the keyring unlocked (with the fixture password over D-Bus only if no unlock did it, which fails the gate) and a failed password still counted by `pam_faillock` cleared; only a failure of that stops the tour. No password or item value is written, only the item's comparison (lifecycle/lock-keyring.json; `scripts/lib/vm_lock_keyring.py`) |
| V-LOCK-USER-SWITCH | After V-LOCK-KEYRING, on the source-built image, and on a published image that ships the Tuna greeter (`/usr/bin/tuna-greeter` in its payload hashes; [marlin-tuna-nightly.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/marlin-tuna-nightly.md)): Switch User… and back with the installed GDM, its PAM stack and Tuna's login screen; nothing is emulated and no PAM file or package is changed. A second account (`gates-switch-user-fixture`) exists for the gate alone, so the row shows. The login session's logind id and the compositor's pid and start time are recorded. Super+S, Return on Power Off Menu and Tab/Return on Switch User… by physical keys: within 60 s GDM's login window (class `greeter`, service `gdm-launch-environment`) is seat0's active session, and for at least 2 s the first session's `LockedHint` is `yes` and the compositor's lock holds. The polls on the way there may still show the unlocked desktop, but none may show the login window active without both. There `tuna-test` is chosen by keyboard; the login screen's own trace must show its password question on GDM's re-authentication channel. One wrong password must be counted by `pam_faillock`, asked again, and leave the session locked for at least 2 s. The fixture password typed once must bring back the same session id and compositor process, seat0's active session and unlocked within 30 s. Every sample has exactly one `gdm-password` session of the user. Cleanup, whatever the verdict: the first session is activated and unlocked (by logind only if the password did not, which fails the gate), the login windows the switch made are terminated, the `pam_faillock` tally is cleared and the second account removed; only a failure of that stops the tour. After a failed run, Escape closes a shell menu the run may have left open. No password is written (lifecycle/lock-user-switch.json; `scripts/lib/vm_lock_user_switch.py`) |
| V-LOCK-SECOND-USER | After V-LOCK-USER-SWITCH, on the source-built image only (not yet wired for the published one): a second user logs in while `tuna-test` is switched away, then switches back, with the installed GDM, its PAM stack and Tuna's login screen; nothing is emulated and no PAM file or package is changed. The throwaway account `tuna-zz-second` is made for the gate alone, with its own test password set only in the guest, its own compositor state file through `environment.d`, the welcome dialog and initial setup marked done, and listed by AccountsService. From `tuna-test`, Switch User… by physical keys; at GDM's login window the second account is chosen by keyboard and its password typed once. Within 120 s it must have exactly one `gdm-password` session, active on seat0 and unlocked, and its own compositor process. From that session (startup overview left with Escape) Switch User… again; GDM's login window must never be active unless both sessions are locked. There `tuna-test` is chosen and its question shown on GDM's re-authentication channel; the second user's password must be counted by `pam_faillock` as a failure of `tuna-test` and leave the session locked; `tuna-test`'s password then brings back the same first session id and compositor process, active and unlocked, with no second session for `tuna-test`, and the second session stays locked (`LockedHint` and its compositor) for at least 2 s after. `tuna-test`'s session is locked in every sample while it is away. A missing or malformed observation fails. Cleanup, whatever the verdict: `tuna-test` is activated and unlocked, the second user's session ended, the account removed until AccountsService no longer lists it, the login windows ended and the failed password cleared. Any activation or logind unlock the cleanup needs before the account is removed fails the gate, and so does a logind unlock after it. The gate tolerates that ending the second user's session may bring GDM's login window forward: cleanup then activates `tuna-test`, records it as `after_removal`, and does not count it in the verdict (lifecycle/lock-second-user.json) |
| V-POWER-BUTTON | gsd-media-keys (its unit's main PID, the session user) holds logind's `block` inhibitor on `handle-power-key:handle-suspend-key:handle-hibernate-key` with Why "GNOME handling keypresses". On a fixture desktop chassis, after each gsd restart a new gsd-media-keys must own its name, hold that inhibitor, have `XF86PowerOff` granted by `GrabAccelerators` and the shell must log that it yielded the bindings. QMP `system_powerdown` (ACPI power button) with `power-button-action` `interactive`: `AcceleratorActivated` reaches gsd, gsd calls `org.gnome.SessionManager.Shutdown`, the compositor calls `EndSessionDialog.Open(1, …)` and the `tuna-shell-end-session` layer shows within 15 s; 5 s after the press QEMU is `running` with the same compositor process and logind session and no logind power request; Escape (always sent, far inside the 60 s countdown) removes the layer, the shell emits `Canceled` and logs its D-Bus Power Off dialog. `nothing`: gsd receives the key, and for at least 8 s no Shutdown, dialog call, layer or logind request follows. On the image's `vm` chassis with a fixture `shutdown` block inhibitor held by root: the key reaches gsd and gsd's own process calls logind `PowerOffWithFlags(0)`; gsd sends it without a reply callback (NO_REPLY_EXPECTED), so logind's refusal has no bus reply, and 5 s later logind has emitted no `PrepareForShutdown`/`PrepareForSleep`, `PreparingForShutdown` is still false with the fixture inhibitor held, no other logind request or non-error reply followed, no dialog opened and QEMU, compositor and session are unchanged. Setting, chassis and `/etc/machine-info` are restored (lifecycle/power-button.json, #353, #589) |
| V-QUERY-END-SESSION | Before V-RESTART-DIALOG (#1210): a fixture client registers with the compositor's `org.gnome.SessionManager` beside the clients the session already has (at least one), and Restart… is chosen by physical keys as in V-RESTART-DIALOG. dbus-monitor must show the manager's `QueryEndSession` to every one of them between the shell's `Reboot` and `EndSessionDialog.Open`; the fixture's `EndSessionResponse(false, reason)` must be the one inhibitor in that `Open`'s list whose `GetClientId` names it, asked while the dialog is up (`GetInhibitors` lists held inhibitors only); Return on Cancel must send it `CancelEndSession`, with logind and the session untouched (lifecycle/query-end-session.json) |
| V-RESTART-DIALOG | Both current-build and published guests must exercise the shell's own power menu by physical keys on the unlocked desktop after V-POWER-BUTTON (#589): Super+S opens quick settings; physical Tab moves until the shell's AT-SPI tree (`tuna-vm-shell-focus` end-session mode, observation only) reports Power Off Menu focused, Return opens the menu with Suspend, Restart…, Power Off… and Log Out… showing, and Tab/Return chooses Restart…. Within 15 s the shell (the `org.gnome.Shell` owner, not the compositor) has called `org.gnome.SessionManager.Reboot` and the compositor's manager has answered with the shell's `EndSessionDialog.Open(2, 0, 60, …)`, with the `tuna-shell-end-session` layer up; the dialog reads "The system will restart automatically in 60 seconds" with Cancel focused, as GNOME 51's endSessionDialog.js. It steps to 50 seconds with QEMU running, the session and compositor identity unchanged, no logind power request, `PrepareFor*` signal or `PreparingForShutdown`, and the request still unanswered; Return on the focused Cancel then emits the shell's `Canceled`, fails `Reboot` with gnome-session's `G_IO_ERROR_CANCELLED` and takes the layer down, still with logind untouched. Any failure presses Escape so no countdown is left running (lifecycle/end-session-menu.json). An older published shell does not waive the gate |
| V-POWER-OFF-DIALOG | As V-RESTART-DIALOG for Power Off…: `org.gnome.SessionManager.Shutdown`, `Open(1, 0, 60, …)`, "The system will power off automatically in 60 seconds" stepping to 50, Cancel by Return, `Shutdown` failed as cancelled, logind untouched |
| V-END-SESSION-ACCOUNTS | Before V-LOGOUT (#1210): the fixture user's `RealName` is set through the real AccountsService, Log Out… is opened by physical keys, and the name is changed again while the dialog is open. The observer accepts the title and countdown only with the name AccountsService reports at that moment, so a dialog still showing the old name fails. Cancel leaves the session untouched and the original name is restored (lifecycle/end-session-accounts.json) |
| V-END-SESSION-USERS | After V-END-SESSION-ACCOUNTS (#1210): a second account gets a real logind session through PAM (`login`) on an unused VT, without switching to it, and a `RealName` through the real AccountsService. Restart… opened by physical keys lists it as "Tuna Other Proof (console)" with no magenta on screen; while the dialog is open the account is renamed and given a solid magenta avatar (`SetIconFile`), and within 10 s the row shows the new name alone and the frame a block of magenta. Return on the focused Cancel fails the request as cancelled with logind, the session and the compositor untouched. The observer lets out only the fixture's two names, never another user's, and the session, account and icon are always removed (lifecycle/end-session-users.json) |
| V-BACKGROUND-SUSPEND | After V-END-SESSION-USERS and before Log Out (P-ST-08, #360), on an empty workspace with the session unlocked: the guest probe writes V-BACKGROUND-PLACEMENT's two pictures and an XML slideshow of two stills, the day one ending 120 s later and the night one holding 1800 s, and `gsettings` as the session user selects it for both `picture-uri` keys, `zoom` over magenta `primary-color`. Once the framebuffer shows the day picture, one more real suspend runs on the lifecycle's S3 path, with its locked-first-frame and GPU checks, and the guest is kept in QEMU SUSPENDED until 10 s past the boundary. After the wake and password unlock the night picture must show within 20 s by the guest's clock. A suspend asked for under 45 s before the boundary, a guest that never slept or whose clock did not cross the boundary, the day picture or `primary-color` fails it. The original background values are restored and the session left unlocked. It records only this assertion. No paired GNOME 51 capture (lifecycle/background-suspend.json; `scripts/lib/vm_background_suspend.py`) |
| V-LOGOUT | Both lanes use the shell's power menu by physical keys (#589), as V-RESTART-DIALOG runs Restart…: the shell must ask `org.gnome.SessionManager.Logout(0)`, the compositor's manager must answer it once its `Open(0, 0, 60, …)` has put the dialog up, counting down from 60 with Cancel focused, and the session must outlive that countdown, whose expiry confirms the logout (the greeter may only return at least 55 s after the dialog opened). Within 30 s of the logout taking effect (90 s from the menu dialog's opening) GDM's non-root greeter (Tuna's where the image ships it, else gnome-shell's) in its active gdm-launch-environment session repaints the greeter frame captured before login and no original compositor survives. That pre-login frame is the first painted one (at least 8 quantized colors) that the next frame confirms settled within the same 5% tolerance, inside the unchanged greeter deadline; a greeter that never paints fails the login rather than leaving a black reference. A logind `Session.Terminate` substitute or historical published build does not pass |
| V-X11-CLEANUP | Before that Log Out the session user owns an X socket (`/tmp/.X11-unix/X<n>`, reserved by the compositor at startup) and its display lock (`/tmp/.X<n>-lock`); after V-LOGOUT's greeter and the Orca departure probes, the session user owns none (polled for up to 10 s; a greeter's own socket on the same number belongs to its user, not the session's), as the nested G-X11-CLEANUP requires of the compositor's orderly shutdown. Xwayland is running at that point since V-X11-RESTART (lifecycle/x11-cleanup.json) |
| V-LOCKDOWN-SHOW-PASSWORD | On the real lock screen's `Password` entry (`GtkPasswordEntry`, `scripts/lib/vm_lockdown_gates.py`): clicking the peek icon reveals the typed text, observed through the entry's exposed AT-SPI text (one repeated invisible character while masked, clear text once revealed; the entry always reports the `password text` AT-SPI role, revealed or not, and has no text descendant, so the role is the masked signal in every state and the text is the reveal signal, with the peek label's `Show Text` -> `Hide Text` flip reported alongside it), setting `disable-show-password` true hides the icon and re-masks the entry (`password text`) live, clicking the old spot keeps it masked, and resetting restores the peek icon with its `Show Text` label (lockdown-gates/show-password.json) |
| V-LOCKDOWN-USER-SWITCH | With a temporary second account (`HasMultipleUsers=true` on `seat0`, retired in `finally` before V-LOGOUT): `Switch User…` shows in the power menu and `Log in as another user` shows on the lock screen; flipping `disable-user-switching` true hides both live (in the open power menu and while locked), and resetting restores both (lockdown-gates/user-switch.json) |
| V-LOCK-BACKGROUND-COLORS | After V-LOCKDOWN-USER-SWITCH (P-ST-11, #365; `scripts/lib/vm_lockdown_gates.py`), the nested G-LOCK-BACKGROUND-COLORS on the installed session: Super+L, the manual lock's fade to black waited out and lit off by the pointer, then QMP framebuffer pixels at three points clear of the clock, prompt, top bar and buttons while `gsettings` as the session user changes `org.gnome.desktop.screensaver`. With `picture-options` `none`, solid shading paints `primary-color` red, a new `secondary-color` changes nothing, a live change to yellow repaints, and `horizontal` then `vertical` shading runs red to blue on its own axis. Colours are the setting times `LOCK_BRIGHTNESS` (0.65), within 26 per channel. The desktop is solid magenta meanwhile, so its colours cannot pass for the lock's, and the session must stay locked throughout. Both sets of settings are put back and the session unlocked whatever fails (lockdown-gates/lock-background-colors.json, background-lock-*.png). One output at scale 1, no shell restart, GNOME 51.2 `differs` in the paired capture ([run 51650444594](https://github.com/tuna-os/tuna-desktop/actions/runs/51650444594)): its lock screen showed the dimmed desktop, not the screensaver colours; [run 51652681713](https://github.com/tuna-os/tuna-desktop/actions/runs/51652681713) read the same. Not parity: a deliberate deviation, kept by owner decision (#365) |
| V-LOCK-POWER-MENU | After V-LOCK-BACKGROUND-COLORS (P-ST-11, #365), part of the nested G-LOCK-POWER-MENU on the installed session: locked with `org.gnome.desktop.screensaver restart-enabled` at its default, the lock screen's AT-SPI tree has `Power` with its rows closed, and a QMP click at its AT-SPI extents shows `Suspend` alone. With the key set true live, the rows are `Suspend`, `Restart…` and `Power Off…`, and Escape closes them. Reopened, `Restart…` shows its countdown on the lock surface and a click on `Cancel` takes it away; each time the session stays locked. Resetting the key leaves `Suspend` alone again. Suspend is never pressed, the restart is never confirmed, and cleanup cancels any open countdown before it unlocks and looks again after (lockdown-gates/lock-power-menu.json, lock-power-rows.png, lock-power-confirm.png). No restart or power-off is confirmed from the lock screen. GNOME 51.2 reads `same` in the paired capture: the updated judge applied to the existing [run 51665468205](https://github.com/tuna-os/tuna-desktop/actions/runs/51665468205). That verdict covers the button and its rows only, not Escape, confirmation or Cancel |
| V-A11Y-STICKY, V-A11Y-SLOW, V-A11Y-BOUNCE, V-A11Y-TOGGLE, V-A11Y-MOUSEKEYS | GNOME's keyboard input aids (P-A11Y-04, #1202; `scripts/lib/vm_input_aids.py`), after the lockdown gates: each aid is switched on alone in `org.gnome.desktop.a11y.keyboard` and driven by QMP keys, first with it off as a control. A fullscreen GTK 4 client (`tuna-vm-input-aids`) records what it is sent, and the compositor's `input_aids` counters must agree. Sticky: a tapped Shift applies to one key, two taps lock, a third or switching the aid off releases. Slow (1 s): an 80 ms tap types nothing, a 2.2 s hold types once. Bounce (1 s): a quick repeat is dropped, a later press arrives. Toggle: Caps Lock on and off ring the bell once each, never with the aid off. Mouse Keys: keypad 6 moves right, accelerating, and stops on release; 5, -, / and + click as GNOME maps them; Num Lock is turned off first and restored, because Mouse Keys leaves the keypad alone while it is on. The user's settings return (input-aids/input-aids.json). Not covered: the Shift shortcuts, audible beeps and hardware keyboards (#1049) |
| V-LOCKDOWN | After V-LOGOUT, configures an administrator-locked dconf system database (`/etc/dconf/profile/user` with `system-db:tuna-vm-lockdown`, `/etc/dconf/db/tuna-vm-lockdown.d/` and `locks/` locking all six desktop lockdown keys) and logs back in via GDM (`scripts/lib/vm_lockdown_gates.py`). Proves `gsettings writable` is false and `gsettings set` is refused for all six keys; `disable-lock-screen` hides Lock Screen and refuses Super+L and `org.gnome.ScreenSaver.Lock`; `disable-log-out` hides Log Out…/Restart…/Power Off… (keeping Suspend) and refuses `CanShutdown`/`Logout`; `disable-user-switching` hides `Switch User…` even with a second account present; `disable-command-line` refuses Alt+F2; `disable-save-to-disk` keeps Shift+Print clipboard-only, refuses the installed `xdg-desktop-portal-gnome` identity (`/usr/libexec/tuna-vm-identity-probe.so`) on `org.gnome.Shell.Screenshot.Screenshot`, and refuses live screencast starts (`Screencast Failed to Start` and `org.gnome.Shell.Screencast` `AccessDenied`). Restores the profile, database and account in `finally` (lockdown-gates/locked-dconf.json). The owner-side `gsettings` queries wait, bounded, for the owner's systemd user manager to drain the logout's job queue; a query that still hangs is reported with its processes' wait channels and retried once, and a second hang fails the gate |
| V-RESTART | Last on the boot, after V-LOCKDOWN (#1210). V-LOCKDOWN leaves its session logged in, started under a locked `disable-log-out`, so the lane first reboots the guest through the guest agent and waits for a painted greeter; that reboot proves nothing. It then logs in through GDM, chooses Restart… from the power menu, moves to Restart by Tab and confirms by Return, all physical keys. The compositor's session manager must log `logind Reboot sent`, and the guest must come back with a new boot ID to a painted, settled GDM greeter (lifecycle/confirmed-power.json) |
| V-PRIVACY-PERSIST | Around V-RESTART, on the same images as V-RETENTION (#356): in the session V-RESTART ends, Tuna's Lockdown backend first reports `disable-camera` and `disable-microphone` false; `disable-camera` and `disable-microphone` are set to true, `old-files-age` to 7 and `remove-old-trash-files` to true, none of which may be the value already stored, and the backend must report both switches true. After the restart and the next login, before Power Off… is chosen, the boot ID must differ, all four keys must keep their values, and `org.freedesktop.impl.portal.desktop.tuna`, owned by `tuna-shell-gtk`, must report both switches true again. The original values are then restored. A failure here fails this gate only; V-RESTART and V-POWER-OFF go on (lifecycle/privacy-persist.json; `scripts/lib/vm_retention.py`) |
| V-DATETIME-PERSIST | Around the same restart as V-PRIVACY-PERSIST, on the same images (#359): in the session V-RESTART ends, the zone is read and `org.freedesktop.timedate1` `SetTimezone` (as root) sets a different one, `Pacific/Auckland`, or `America/New_York` if Auckland is already set; timedate1 and the `/etc/localtime` target must both name it. After the restart and the next login the boot ID must differ, both must still name it, `LocalRTC` must be `no`, and within 60 s the new session's panel clock, read over AT-SPI by `tuna-datetime-proof observe`, must show that zone's wall time within G-DATETIME-CLOCK's 120 s and not the original zone's. The original zone is then restored and verified. A missing observation fails. A failure here fails this gate only. No claim about RTC accuracy (lifecycle/datetime-persist.json; `scripts/lib/vm_datetime_persist.py`) |
| V-WORKSPACES-PERSIST | Around the same restart as V-PRIVACY-PERSIST, on the same images (#337): in the session V-RESTART ends, the three workspace keys behind GNOME Settings' Multitasking page are set as the session user (`dynamic-workspaces` off, `num-workspaces` 3, or 5 if it is 3 already, and `workspaces-only-on-primary` flipped) and the compositor must apply them. Through dconf it also flips `org.gnome.mutter edge-tiling` from what the compositor applies, which the compositor must follow, and `org.gnome.shell.app-switcher current-workspace-only` from its effective value. After the restart and the next login the boot ID must differ and within 30 s the new session's compositor must apply all three again, with that many workspaces, and the chosen edge tiling; dconf must still hold both chosen dconf values. Only the stored value of `current-workspace-only` is checked after the restart, not the switcher's behaviour. The original values (a key that was unset is reset) are then restored and verified. The page's workspace controls are worked by V-WORKSPACES-SETTINGS ([vm-proofs.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/vm-proofs.md)), on a boot without a restart. A failure here fails this gate only (lifecycle/workspaces-persist.json; `scripts/lib/vm_multitasking.py`) |
| V-FOCUS-PERSIST | Around the same restart, on the same images (#347): in the session V-RESTART ends, the user's six focus-policy keys are read, then `focus-mode` is set to `sloppy`, `auto-raise` to true, `auto-raise-delay` to 700, `raise-on-click` to false, `mouse-button-modifier` to `<Alt>` and `resize-with-right-button` to true through `tuna-vm-wm-gates wm-focus-policy`; none may be the value already stored, and the compositor's `focus_policy` must report all six within 30 s. After the restart and the next login, with nothing written, the boot ID must differ, `gsettings` must hold all six and the new compositor must report them within 30 s (`wm-focus-observe`, read-only). The original values are then restored and read back, on a new guest-agent connection if a probe lost its own. It proves that the stored policy is loaded, not how windows then behave, which V-FOCUS-MODES, V-FOCUS-CLICK and V-FOCUS-X11 cover. A failure here fails this gate only (lifecycle/focus-persist.json; `scripts/lib/vm_focus_persist.py`) |
| V-CUSTOM-SHORTCUTS | Around the same restart, on the same images (#346): in the session V-RESTART ends, a press of Ctrl+Alt+Y must run nothing. A custom shortcut is then added in the image's own GNOME Settings (Keyboard, View and Customize Shortcuts, Custom Shortcuts) with real QMP keys to controls found by accessible name and role, Settings capturing the chord; one press must run its command exactly once, counted in the command's own output file, through the image's gsd-media-keys. After the restart and the next login the boot ID must differ, the shortcut must be unchanged and one press with nothing touched must run it exactly once again. It is then removed in Settings: its path must leave `custom-keybindings`, the other shortcuts must be as before and the chord must run nothing. `custom-keybindings` is only read, never written with `gsettings`. A failure here fails this gate only: a probe that loses its connection has Settings closed and the shortcut removed on a new one, before the power gates use the keyboard (lifecycle/custom-shortcuts.json, AT-SPI trees and stills; `scripts/lib/vm_custom_shortcuts.py`, `tuna-vm-wm-gates wm-shortcut-*`) |
| V-NUMLOCK-PERSIST | Around the same restart, on the same images (#346): with `remember-numlock-state` set, a real Num Lock key must turn it on and save `numlock-state`; after the restart and the next login the boot ID must differ and the new compositor's state must report Num Lock on. The original Num Lock state and both keys are then restored and verified, on a new guest-agent connection if a probe lost its own. A failure here fails this gate only (lifecycle/numlock-persist.json; `scripts/lib/vm_custom_shortcuts.py`) |
| V-NOTIFY-PERSIST | Around the same restart, on the same images (P-NT-03, #348): in the session V-RESTART ends, the session user gets V-NOTIFY-APP's four fixture apps (their own names; the record of the user's values is in `/var/lib`, which the reboot keeps), with `show-banners` off, `enable` off and `force-expanded` on for one each, and the stored keys are read back. After the restart and the next login, with nothing written, the boot ID must differ and the keys must read the same; real `Notify` calls must then show the default app's banner collapsed, `force-expanded`'s expanded, no banner for `show-banners=false` (listed in the date menu) or for a critical `enable=false` one, whose name, title and body are nowhere in the shell's accessible tree. The fixtures are then removed, also when a step fails or no restart happens (lifecycle/notify-persist.json; `scripts/lib/vm_notify_persist.py`) |
| V-BACKGROUND-PERSIST | Around the same restart, on the same images (#360, P-ST-08): in the session V-RESTART ends, on an empty workspace, V-BACKGROUND-PLACEMENT's fixtures and a `dark.svg` of other colours are written under `/var/tmp`, which outlives the session, and `gsettings` as the session user selects an XML slideshow as `picture-uri` and `dark.svg` as `picture-uri-dark`, `scaled` over magenta `primary-color`, `color-scheme` `default`; the framebuffer must show the slideshow at the guest's clock. After the restart and the next login, with no background key written, the boot ID and compositor process must differ, the keys must be unchanged, the fixture files must still be there, and the framebuffer must show the slideshow at the guest's clock and be seen to move by half its night picture. `color-scheme` `prefer-dark` must then show `dark.svg`. The original values are restored and read back and the files removed; if Restart… or a later step fails, the lane tries that restore again before it ends. It is checked before V-DATETIME-PERSIST restores its time zone, since the slideshow starts at a local time. No paired GNOME 51 capture (lifecycle/background-persist.json; `scripts/lib/vm_background_persist.py`) |
| V-POWER-OFF | From the greeter V-RESTART reached: the same login, then Power Off… confirmed on Power Off by physical keys. The session manager must log `logind PowerOff sent` and QEMU must exit by itself with status 0 within 90 seconds. Not run when V-RESTART fails (lifecycle/confirmed-power.json) |

The custom-acceleration cohort is selected by pointer class and
`accel_custom_available`, not by device name alone. QEMU exposes relative
and absolute `VirtualPS/2 VMware VMMouse` devices with the same name, but
only the relative device supports acceleration. Every custom-profile
observation must retain the baseline capable-device name multiset (including
its cardinality) and satisfy the expected profile on every member;
the same-named absolute device is not part of that cohort.

The original tour's `V-LOCK` still requires exactly unlocked → locked →
unlocked. Its observations end before lifecycle operations add their own
lock transitions. A QEMU pause is never a substitute for guest suspend.
The repaint comparison excludes the panel clock and tolerates up to 20%
changed body pixels for applications such as System Monitor; it also
requires exact window and process identity preservation.

V-POWER-BUTTON runs on the unlocked desktop after V-SHELL-FAIL-CLOSED and
before V-LOGOUT. gnome-settings-daemon 51 reads hostnamed's `Chassis` once
at startup and, on `vm`, powers off for every `power-button-action` but
`nothing`. QEMU guests report `vm`, so the fixture (root, through QGA)
records `/etc/machine-info` and `Chassis`, calls hostnamed `SetChassis`
with `desktop` and restarts `org.gnome.SettingsDaemon.MediaKeys.target`
as the session user. The service refuses manual start and stop, but a
restart of its `PartOf` target propagates; if refused, the fixture kills the
main PID and `Restart=on-failure` brings it back. Afterwards the fixture
restores the recorded chassis and file bytes and restarts gsd again, so the
rest of the lane sees the image default. The `vm` case stays safe because
gsd 51 sends `PowerOffWithFlags` without `SD_LOGIND_SKIP_INHIBITORS`, and
since systemd 257 logind refuses that request outright under a `block`
inhibitor. The fixture refuses to press the button on an older logind.
`power-button-action` `suspend` is not exercised. It would add a second
real S3 cycle, and the user-authorized single-S3 contract below forbids
that. `hibernate`, the lock-screen mode, and an unrestrained VM power-off
are not exercised either.

The compositor also listens to the trusted logind system-bus sleep signal:
preparation invalidates pending authentication generations and engages its own lock; wake restores KMS connector/plane
state and retires lost flip buffers without marking them presented. After
the blocking device reset, bounded nonblocking reads drain obsolete kernel
completions before any new frame is submitted. A valid modeset completion
can carry the preceding vblank's timestamp, so timestamps alone do not
identify abandoned frames. A failed reset or drain keeps scanout blocked
until recovery succeeds. Wake
recovery does not depend on a VT change; an off-seat wake waits for seat
activation.

While the session is active and the lock screen is allowed, the compositor
holds a logind `delay` inhibitor on `sleep`, as GNOME 51's `screenShield.js`
`_syncInhibitor` does. On `PrepareForSleep(true)` it locks and closes the
inhibitor only once every lit output has completed the page flip of a frame
drawn locked, so the frame left on screen through sleep is the lock. It takes
the inhibitor again on `PrepareForSleep(false)`. When logind's
`InhibitDelayMaxUSec` runs out first, logind sleeps anyway and the session is
still locked; the record counts an overrun. A lockdown that disables the lock
screen, or a session off its VT, releases the inhibitor at once.

These new gates require their own actual CI results before acceptance.
Output hotplug and loss of every compositor-adjacent service remain
unproven, as do physical hardware and 24-hour soak. This document does not
claim those parts of issue #62 are complete.

Protocol references: [QEMU guest agent](https://www.qemu.org/docs/master/interop/qemu-ga-ref.html)
and [QEMU wake-up](https://www.qemu.org/docs/master/interop/qemu-qmp-ref.html#command-system-wakeup).

The shared GPU profile `virtio-vga-pcie-pm-preserved-v1` keeps the same
virtio-vga, resolution, CPU, RAM and workloads. It places that GPU behind
one PCIe root port and advertises PM no-soft-reset. All native GNOME
capture and Tuna Desktop/performance boot callers use the same GPU arguments;
manifest/report fields record them. Fresh GNOME comparison evidence must
use this profile; old-profile latency or cadence does not qualify it.
The actual guest PCI capability chain must include PCIe, PM and the
no-soft-reset bit, and each real resume must produce fresh host resource
creation, backing attachment and nonzero scanout commands as well as the
painted lock mask. A configured flag alone never passes the gate. The
shipping AWS Bochs GPU is a separate, unmeasured suspend profile.

The diagnosed fixture runs kernel 7.2.8-arch1-2 and QEMU 10.2.1. In
[Linux 7.2.8 virtio GPU](https://raw.githubusercontent.com/gregkh/linux/v7.2.8/drivers/gpu/drm/virtio/virtgpu_drv.c)
the driver has no freeze/restore callbacks. The
[PCI PM path](https://raw.githubusercontent.com/gregkh/linux/v7.2.8/drivers/virtio/virtio_pci_common.c)
skips reset when the device advertises no-soft-reset; otherwise
[virtio restore](https://raw.githubusercontent.com/gregkh/linux/v7.2.8/drivers/virtio/virtio.c)
resets the device. [QEMU 10.2 virtio PCI](https://raw.githubusercontent.com/qemu/qemu/v10.2.0/hw/virtio/virtio-pci.c)
provides that capability only behind a PCIe port and preserves the device
in D3hot. A [GPU reset](https://raw.githubusercontent.com/qemu/qemu/v10.2.0/hw/display/virtio-gpu.c)
destroys its resources and clears the display. The prior actual trial
37211055978/111464650400 reached real S3, stayed locked with apps intact
and processed guest pageflips, but showed inactive host output and no
fresh resource uploads. It remains a failed qualification. The supported
PM profile requires its own strict actual run; no kernel/package override,
extra VM matrix cell or physical hardware claim is introduced. QEMU 10.2
is required, so the existing performance runner uses ubuntu-26.04.

The performance lane keeps the user-authorized single-S3 contract: the session
is prelocked and a real PAM attempt is pending before sleep. Its fail-closed
wake and stale-success/fresh-authentication checks share that cycle. Varied
mask repaint is retained as an observation; fresh host GPU uploads, client
input/repaint and unchanged application identity remain mandatory. The prior
native lifecycle qualification (#265) separately demonstrated locking from
an unlocked session and two real suspend cycles on the preserved-resource VM
profile; that evidence does not certify a later candidate automatically.

#### Wake-time process inventory classification

Run `41490837174`, job `125453770508`, on candidate `b8feffef` reached real
S3 and fresh host GPU resource creation, backing attachment and nonzero
scanout, but failed `V-SUSPEND`. Original artifact `13170520388` has SHA256
`a30fbd6ab110c3a863fa92ec079bf47c38a11646f9062ea5b989bb17299f6206`.
Its `lifecycle/first-resume.json` is already locked and preserves the ordered
window records and all five original compositor/shell/application process
identities. The failing identity comparison instead sees one additional
`tuna-compositor` process, PID `33679`, start ticks `60527`; that process is
absent from the later repaint inventory. The exact retained PPM body changes
are `800742/942080` pixels on first resume and `800653/942080` on the last
locked frame, both above the unchanged 25% fail-closed threshold.

The probe formerly classified private PAM helpers in one `/proc` enumeration
and then enumerated owned processes separately. A helper born between those
enumerations could therefore be counted as another desktop compositor.
**[INFERENCE]** The transient PID is a fresh wake-time PAM helper: the serial
trace records new password/fingerprint conversations in that interval, but
the failed artifact does not retain that PID's exact helper flag, parent,
process group or executable inode. It cannot prove that classification
retrospectively.

Inventory now reads each scanned compositor's fixed private-helper metadata.
Exclusion requires the exact private argument shape, live helper state,
original user's UID, direct parent, own process group, start-time ordering
and matching executable device/inode. Its parent is reread and must still
match the unique initial desktop identity, including start ticks; neither a
numeric PID match nor a reused parent PID is sufficient. Unrelated or
impostor compositor processes remain identity mismatches. Controlled `/proc`
regressions cover a helper born between enumerations, unrelated parent/group,
older start time, wrong arguments/inode, ambiguous desktop identity and PID
reuse. No application/window comparison, frame threshold, GPU requirement,
suspend deadline or first-resume lock requirement changes.

The failed run remains failed. A fresh owner-authorized native qualification
with the corrected installed lifecycle probe must still demonstrate the
actual first locked wake, exact application geometry/process preservation,
fresh GPU uploads, stale-auth retirement, fresh authentication and client
repaint; fixture regressions alone cannot qualify suspend.

#### Wake-time guest-agent transport (guest Linux 7.3)

PR runs for #1083, #1089, #1090 and #1092 (e.g. 43385429967) passed
`V-SUSPEND-GPU-PM` and reached real S3. The compositor reset scanout and
repainted after wake. The run then failed `V-LIFECYCLE` with a bare socket
`timed out`. The guest's qemu-ga logged `guest-exec ... inventory` at 501.22 s
and no `guest-exec-status` afterwards. Its next request came at 530.45 s, on
the reconnected diagnostics transport. The host therefore never received the
guest-exec acknowledgement. The inventory probe itself did not block. The
green main run 43369611171 polled status 42 ms after the same request.

The difference is the guest kernel, not the PRs. `pacman -Syu` during the
image build moved the guest from `linux 7.2.15` (main) to `7.3.4` (all four
PRs). Upstream commit 952261953cf7 ("virtio_console: fix control queue race
during restore", in
[7.3.4](https://raw.githubusercontent.com/gregkh/linux/v7.3.4/drivers/char/virtio_console.c)
but not
[7.2.15](https://raw.githubusercontent.com/gregkh/linux/v7.2.15/drivers/char/virtio_console.c))
changed `virtcons_restore()` to fill the control receive queue only after
sending `PORT_READY`. [QEMU 10.2](https://gitlab.com/qemu-project/qemu/-/raw/v10.2.0/hw/char/virtio-serial-bus.c)
answers `PORT_READY` with the host-open event before it returns the
control-out buffer. `send_control_msg()` drops that event when the receive
queue is empty. Freeze had set the guest port to host-disconnected, so
after restore every qemu-ga write returns `EAGAIN` until the host chardev
reconnects.

After `system_wakeup`, the lane now calls `GuestAgent.reopen_after_wake`
(2 s per connection, 20 s total). It closes and reopens the QGA chardev,
which makes QEMU send `PORT_OPEN` 0/1 again, until one `guest-sync-delimited`
round trip completes. The step runs no guest-exec and reads no guest state,
so the following inventory is still the first state observation after wake.
The number of connections and the elapsed time go to
`lifecycle/wake-transport.json`. The inventory keeps its 30 s deadline, and
no suspend gate changes. A lost acknowledgement or status reply now names its
QGA step instead of a bare `timed out`. This is controlled-socket evidence only.
A fresh actual run must still qualify `V-SUSPEND` on the 7.3 guest.

### Date & Time restoration and published capability failures

Published-flavor run 41151873652 observed the new Auckland panel time, then
restored timedated to UTC without observing the panel's UTC repaint.
`G-DATETIME-CLOCK-SET` immediately read the Auckland label after the manual
clock jump (39,610 seconds from UTC), so that assertion did not have a
restored-panel baseline.

The timezone round trip now retains `panel_revert` dumps and
`panel_revert_verified` in `lifecycle/datetime-evidence.json`, waiting within
the existing ten-second repaint deadline. The clock timezone gate requires
both outbound and return repaint. A failed restoration or dump remains
visible in the probe error, fails the clock timezone gate, and prevents the
manual-time probe from changing the clock against an unverified baseline.
The polkit timezone probe runs after the manual-clock probe, so its own
timezone round trip cannot invalidate that baseline.

Both published panel-change assertions stay strict. A released image that
cannot perform them is reported as unqualified/unsupported with its actual
failure evidence, never converted to a pass or credited with another
lane's result. No additional wait extends the capability deadline.

## Locked password speech

Run [41151873648, job 124396764753](https://github.com/tuna-os/tuna-desktop/actions/runs/41151873648/job/124396764753)
passed eight speech gates, then failed `G-ORCA-SPEECH-LOCK`: the retained
[`orca-speech` artifact 13025680053](https://github.com/tuna-os/tuna-desktop/actions/runs/41151873648/artifacts/13025680053)
contains `Lock Screen`, `Password`, `password text.` followed by an empty
`lock-type` speech section. Its sanitized state records an active password
conversation, `locked: true`, and an owned, watched KeyboardMonitor. The
AT-SPI registry was already active. This is not evidence of bus startup
failure.

The missing route was committed masked input to speech, not raw-key
delivery. The compositor then suppressed raw KeyboardMonitor events while
locked; it no longer does (see below).
In the installed [Orca 50.3 insertion classifier](https://raw.githubusercontent.com/GNOME/orca/50.3/src/orca/ax_utilities_event.py),
`_get_insertion_text_key_reason` relies on a last printable key/space to
classify password insertion as typing echo. Without that cue,
`_get_insertion_fallback_reason` can return `UNKNOWN` or an unpresentable
auto-insertion reason; [the default insertion handler](https://raw.githubusercontent.com/GNOME/orca/50.3/src/orca/scripts/default.py)
does not speak those insertions. The retained artifact does not contain
Orca's internal event-reason trace, so no particular fallback branch is
claimed as an observed runtime result.

The native Orca consumer needs a package-level correction for the supported
50.3 and 51 versions so committed masked password insertions are presented
without raw locked-session keys. That correction and its package/runtime
qualification are separate and pending; this change does not claim the
masked-input speech failure is fixed. No shell-generated mask announcement
or replacement for Orca's native text-event handling is included.

`scripts/tuna-orca-speech-proof --artifacts orca-speech-artifacts` remains
the end-to-end native nested proof: after a D-Bus lock and after an
ordinary Super+L it physically types into the lock prompt, requires exactly
one spoken mask per typed character, rejects plaintext speech, requires the
owned trusted reader's KeyboardMonitor to receive the lock-screen keys as
Mutter 51.1 does
([screen reader keys while locked](https://github.com/tuna-os/tuna-desktop/blob/main/docs/accessibility-shell.md#screen-reader-keys-while-locked-936)),
then unlocks through PAM. No injected Orca customization or relaxation of
the bullet assertion is used. The failed run is not retroactively qualified.

The native proof isolates `XDG_STATE_HOME` and `XDG_CACHE_HOME` under its
artifact root as well as HOME/config/data. A local native attempt stopped
before the speech gates because inherited state selected
`~/.local/state/roost-shell` for upgrade, where the ownership/ancestor
guard refused migration. `user_upgrade::pairs_from` and the shell's
`xdg::state_home_from` prefer an absolute `XDG_STATE_HOME` over HOME;
changing HOME alone does not isolate that route. The proof now exports
private state/cache roots explicitly. It does not touch the real user
paths or bypass the migration guard.

The first local attempt used host Orca 46.1, which could not satisfy the
KeyboardMonitor contract. A later isolated Ubuntu 26.04 run with native
Orca `50.3-0ubuntu0.1+tuna1` passed all 11 speech assertions in 141 seconds.
It typed nine characters, observed nine spoken bullets without plaintext,
unlocked through PAM, and confirmed that the toggle stopped Orca.
[The retained report](https://github.com/tuna-os/tuna-desktop/pull/931#issuecomment-6545553530)
records source `69e9a04fd20aa2bc38427c79aec043cb3174da3b` and the actual
package and binary identities. This proves the nested speech path, not
the separate GDM fresh-account journey or ISO installation.
