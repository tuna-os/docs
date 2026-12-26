---
sidebar_position: 39
title: "Published Marlin Tuna Desktop nightly"
---

The `marlin-tuna-nightly` workflow qualifies one immutable digest of the
published TunaOS Marlin Tuna Desktop flavor. The nightly resolves the newest
`ghcr.io/tuna-os/marlin:tuna` once and pins every later step to that digest;
a manual dispatch qualifies exactly the `digest` input. It installs a CI
fixture layer on that image and does not rebuild or replace Tuna Desktop.

## Harness version

The nightly tests the image with the harness of the release that the image
ships. It reads the `tuna-desktop` package version from the image, finds the
matching release tag (`1.0.0beta.3` becomes `v1.0.0-beta.3`) and checks out
that tag into `release-harness/`. The fixture layer, the VM lane, the soak
and the receipt helpers all come from that checkout. The workflow file
itself comes from the branch that runs it. If the tag does not exist, the
resolve step fails.

Some release tags cannot qualify the published image, because a fix to the
published fixture merged after the tag. For such a package,
`packaging/marlin/vm-lane/published-harness` names a commit on `main` to use
instead of the tag. The `v1.0.0-beta.3` fixture does not install the
lifecycle helpers that #1092 added, so `brightness-contract` fails (run
47248781502). That package uses 458287cd, the last commit before #1170,
whose harness passed on it in run 43843399982.

The harness on `main` asserts features that are merged after the last
release. An image that ships the last release cannot pass those assertions
until the next release is packaged. From 2026-11-17 to 2026-12-03 the
nightly failed on every run for this reason, although the image did not
change its Tuna Desktop package (`1.0.0beta.3-1`):

- #1170 (merged 2026-11-16) added `V-SLEEP-DELAY-INHIBITOR`. The runs
  from 2026-11-17 failed with "no compositor sleep delay inhibitor on the
  unlocked desktop".
- #915 (merged 2026-11-28) made `accel_custom_available` mandatory in
  `V-POINTER-LIVE`. The runs from 2026-11-28 failed with "guest does not
  report custom acceleration availability". The lifecycle stops at the
  first failure, so the tour checks after it were also reported as failed.

The `ci.yml` `marlin-vm` lanes run the harness on `main` against an image
built from source, so new assertions still get a VM gate before release.
The workflow interface (`--published`, `--tour`, `--soak` and the receipt
helpers `strict_published_repeat` and `qualification_receipt`) must stay
compatible with every release tag that a published image can ship.
`--published --app-integration` and `--published --profile autotz` are newer
than some of those tags, so the workflow asks the checked-out harness for each
first (below: [app integration](#app-integration-boot-report-only),
[automatic time zone](#automatic-time-zone-boot-report-only)).
The fixture requires every shipped package version to remain present
unchanged. It therefore installs its packages against the package databases
the image shipped with (`tuna-vm-published-pacman`), never a fresh
`pacman -Sy`, so Arch updates published after the image build cannot upgrade
a shipped package; the Arch Linux Archive serves snapshot package files the
mirrors have already replaced. The build also checks hashes of the six Tuna
Desktop binaries and of every shipped login-path file before and after setup:
the session entries, the `gdm-password`, `gdm-launch-environment` and
`tuna-lock` PAM services, GDM's `custom.conf` and unit, and the TunaOS greeter
theme overlay. The build also requires `display-manager.service` to be
`gdm.service` and GDM's configuration to enable neither automatic nor timed
login.

Since tunaOS#3438 (2026-10-20) the published flavor logs in through stock
GDM: it ships no greetd, gtkgreet or `/etc/greetd` files. The fixture
provisions the public `tuna-test` account and adds QEMU guest agent probes,
a count-only GTK input client, the app-integration boot's client fixtures
and their local Flatpak repository, the automatic time zone boot's observers
and reverse-geocode stub certificate, the lifecycle's brightness, Date & Time and
Orca focus/speech probes (the same helpers as the current-build fixture),
Disks and System Monitor for the existing application tour, plus serial
capture. Its AccountsService record only lists the account in GDM's user
list; it names no session, so the shipped image alone decides which session
starts. GDM 51.1 starts a Wayland session
without a login shell and imports the systemd user environment, so the
introspection path comes from the account's `environment.d`; session output
reaches the journal through GDM's own `gdm-wayland-session` stream. An
initial/autologin session is rejected.

Each of five pristine snapshot boots waits for GDM's actual non-root
greeter in its active `gdm-launch-environment` session. Which greeter is
expected comes from the image: when its payload hashes include
`/usr/bin/tuna-greeter` (tunaOS#6203), the boot also requires
`V-GREETER-TUNA`, the return to the greeter after logout and reboot must be
Tuna's, and `V-LOCK-USER-SWITCH` runs; an older image keeps GNOME Shell's
greeter. This applies once the harness that qualifies the image (its release
tag, or `published-harness`) contains it. Each boot then
checks the sessions GDM offers (`V-GREETER-LIST`), computed as GDM 51.1
`libgdm/gdm-sessions.c` does: entries with `NoDisplay`, `Hidden` or a
missing `TryExec` program are dropped and one entry per name is kept. The
only offered session must be `tuna` named `Tuna Desktop`; gnome-shell
51.0's login dialog then shows no session menu. A fresh account has no
saved session, so GDM starts its fallback session instead: `[daemon]
FallbackSession`, default `gnome` (GDM 51.1 `daemon/gdm-session.c`). That
lookup skips only `Hidden` entries, so a `NoDisplay` GNOME entry still
starts. `V-GDM-FALLBACK` requires the fallback to be `tuna`. The boot then
selects the account in GDM's user list, types the fixture password through
QMP and requires a real non-root logind session with `Service=gdm-password`
and the actual Tuna Desktop compositor (`V-GDM-LOGIN`). If the session runs
another desktop, the check names it and does not type into that session.
The lane polls the session and the guest inventory about once a second for
up to 60 s. Tuna Desktop writes its state file shortly after it starts, so
the first polls can fail at inventory's state read; those retries are not
logged. Only the last unadmitted inventory record is logged, when the 60 s
pass without a login, so a run whose `V-GDM-LOGIN` passes prints no
`inventory failure` line from this wait (#1263).
Selection tries Enter on
the focused user, then Tab and Enter, then the typed user name, as
tunaOS's own GDM login gate does. Portal checks require Settings, the
GNOME backend, and Screenshot and ScreenCast routing. The last boot runs
the existing semantic tour and [lifecycle checks](https://github.com/tuna-os/tuna-desktop/blob/main/docs/vm-lifecycle.md),
including lock/unlock, strict first-resume locked state, sleep
authentication fail-closed, real PAM refusal, VT repaint and logout back to
the GDM greeter. Every boot runs even after an earlier one fails, so one run
reports every check. No pause substitute or fabricated greeter success is
accepted. The current-build `marlin-vm` lanes run this same GDM login and
logout code against the source-built image with tunaOS's tuna-flavor GDM
configuration ([lifecycle](https://github.com/tuna-os/tuna-desktop/blob/main/docs/vm-lifecycle.md)). `--published` identifies image
acquisition only: it does not weaken any assertion. The published disk must
provide the actual brightness contract, GSD plugins/idle behavior, logind
lock hint, power button, mouse delivery/hotplug, native reader keyboard,
media-key amplification, stale-auth retirement, resume GPU uploads, reader
reaping and product logout behavior. Missing snapshot keys or obsolete
packages fail; another lane's current-build result cannot substitute.
Historical upgrade behavior belongs to explicitly archived upgrade journeys,
not current published-image qualification. There is no compatibility mode
or separate opt-in strict flag. Existing timeouts, numeric floors and actual
Date & Time clock-change passes remain mandatory.
Current qualification also requires actual `tuna-*` process and serial
identities. Retired binary/log prefixes are never rewritten into current
Tuna evidence; archival inventory is not current feature qualification.

| Area | Checks |
|---|---|
| Install and boot | `bootc install to-disk` of the digest, `V-DRM`, `V-SHELL`, `V-PANEL`, `V-NOPANIC`, `V-REPEAT` |
| Greeter | `V-GREETER-LIST`, `V-GDM-FALLBACK`, `V-GDM-LOGIN`, `V-DISPLAY-MANAGER`; `V-GREETER-TUNA` on an image that ships the Tuna greeter, from the first release whose harness has this |
| Session and portals | `V-CALENDAR`, `V-PORTAL`, `V-PORTAL-GNOME`, `V-PORTAL-SCREENSHOT`, `V-PORTAL-SCREENCAST` |
| Lock and sleep | `V-LOCK`, `V-AUTH-FAIL-CLOSED`, `V-SLEEP-DELAY-INHIBITOR`, `V-SUSPEND-UNLOCKED`, `V-SUSPEND-MENU`, `V-SUSPEND-LOCKED-FRAME`, `V-SLEEP-AUTH-FAIL-CLOSED`, `V-SLEEP-FRESH-AUTH`, `V-LIFECYCLE`; `V-NOTIFY-LOCK`, `V-NOTIFY-APP` and `V-LOCK-KEYRING` from the first release whose harness has them; `V-LOCK-USER-SWITCH` on an image that ships the Tuna greeter, from the first release whose harness has this |
| App integration (report-only) | `V-PICKER*` and the other [app-integration gates](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/vm-proofs.md) on their own pristine boot, from the first release whose harness has it |
| Automatic time zone (report-only) | `V-AUTOTZ` and `V-NIGHT-LIGHT-GEOCLUE` on their own pristine boot, from the first release whose harness has it |
| Bounded soak | `V-SOAK` and the startup checks on a separate pristine boot ([soak](https://github.com/tuna-os/tuna-desktop/blob/main/docs/soak.md)) |

The VM profile is the existing q35/OVMF KVM guest: four CPUs, 6 GiB RAM,
virtio VGA at 1280×800 and the existing 20 GiB raw disk. The daily workflow
requires KVM rather than silently falling back to emulation. It also runs
on pull requests that change the workflow, fixture or harness.

### App-integration boot (report-only)

After the five qualification boots, one more pristine boot of the same disk
runs `scripts/tuna-vm-lane --published --app-integration` from the release
harness, capped at 30 minutes: the file-picker parenting, lock, second-output
and Flatpak document-grant gates (`V-PICKER`, `V-PICKER-LOCKED`,
`V-PICKER-OUTPUTS`, `V-PICKER-FLATPAK`, #404) and the rest of that boot's
[gates](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/vm-proofs.md). The fixture layer adds only the CI clients;
Nautilus, the portals, Flatpak, Xwayland and IBus must be the image's own.
`V-SHORTCUT-INHIBIT`, `V-VIEWPORTER` and `V-PROTOCOL-CLIENTS` always fail here:
their clients are built from the tested commit for the `marlin-vm` job only,
and a missing client is never a pass.

It runs from the first release that contains this wiring. The harness of
`v1.0.0-beta.4` and earlier cannot run it: the workflow finds that its
`Containerfile.published` does not install `tuna-vm-app-integration`, skips
the boot and writes `not run: harness <tag> has no published app-integration
boot` to the job summary, which is not a pass. **No published run of this
boot has happened yet**, so the step is report-only: a failure does not fail
the job. Its verdicts, failures included, have their own table in the job
summary and their own `app_integration` section in `qualification.json`
(`status`, `checks` and the boot's policy fields). They are never part of
`checks` or the strict five-boot repeat. The boot's files are the
`published-marlin-tuna-app-integration-<run id>` artifact.

### Automatic time zone boot (report-only)

The next pristine boot of the same disk runs
`scripts/tuna-vm-lane --profile autotz --published --require-kvm` from the
release harness, capped at 20 minutes: `V-AUTOTZ` and `V-NIGHT-LIGHT-GEOCLUE`
([what they check](https://github.com/tuna-os/tuna-desktop/blob/main/docs/vm-lifecycle.md#required-independent-native-automatic-timezone),
# 359).

- **Location.** A static GeoClue source and a stubbed reverse geocoder, as on
  the source-built image: not GPS and not the live geocoding provider. The
  fixture layer adds only the four observer files and the stub's certificate,
  whose CA is limited to `nominatim.gnome.org`. GeoClue, its agent policy,
  `tuna-geoclue-agent-policy` and `gsd-datetime` are the image's own; a
  missing one fails the boot.
- **Image receipt.** Before the disk step removes the images, the workflow
  hashes the installed Tuna Desktop binaries and observers inside the fixture
  image and writes a receipt with `"acquisition": "published"`. It names the
  shipped package and version, because the nightly does not have the package
  archive, and never contains a `package_sha256`. Observers that differ from
  the release harness are refused. If no receipt can be made, the boot fails.
- **Administrator.** GNOME lets only an administrator's session change the
  zone. The published `tuna-test` account is not in `wheel`, and
  `G-DATETIME-POLKIT` in the five strict boots needs that. So on this boot
  alone the lane adds the account to `wheel` at the greeter, as root through
  the guest agent, and checks that the logged-in compositor and shell hold the
  group. QEMU runs with `-snapshot`, so the change is lost with the boot.
  `published-administrator.json` records the groups before and after and that
  the lane made the change. If any of this fails, `V-AUTOTZ` fails.

It is wired from the first release that contains this change. The harness of
`v1.0.0-beta.4` and earlier cannot run it, and the job summary then says
`not run: harness <tag> has no published automatic time zone boot`, which is
not a pass. **No published run of this boot has happened yet**, so it is
report-only like the app-integration boot: its own table in the job summary,
its own `automatic_timezone` section in `qualification.json`, never part of
`checks` or the strict repeat. A boot without a verdict for both gates is
reported as a failure. The boot's files are the
`published-marlin-tuna-autotz-<run id>` artifact.

### Bounded soak

After that, a separate pristine boot runs the bounded
[VM soak](https://github.com/tuna-os/tuna-desktop/blob/main/docs/soak.md): 3000 s of memory sampling and native frame pacing
(900 s on pull requests), published as the
`published-marlin-tuna-soak-<run id>` artifact with a summary of memory and
frame pacing over time. The job allows 180 minutes for all of these
boots.

The artifact records the digest under test, fixture image identity, shipped
package version and hashes, harness commit (the workflow commit),
release harness tag and commit (`release_harness_tag`,
`release_harness_commit`), run ID, frames, tour clip,
serial journal and redacted introspection. Passwords, process arguments
and input key values are excluded from probe artifacts.

Every VM `manifest.json` and the aggregate `repeat-manifest.json` carry these
top-level typed fields (not caller-supplied `--meta` strings):

```json
{
  "acquisition": "published",
  "qualification_mode": "strict",
  "waived_assertions": [],
  "skipped_assertions": []
}
```

Source-built boots use `"acquisition": "source-built"` with the same strict
policy. `--meta` cannot overwrite policy, assertions, lane or tour fields.
`V-STRICT-PUBLISHED` records that policy on each published boot.
`repeat-manifest.json` retains `requested_boots`, ordered `boots` containing
the actual manifests, `boot_results` with integer `boot` indices 1–5 and
integer `returncode` values, and `assertion_coverage`. The repeat gate
`V-STRICT-PUBLISHED-REPEAT` rejects any failed boot process, boot without the
explicit policy or boot with waived/skipped assertions. Such a repeat receipt
sets its top-level `qualification_mode` to `"unqualified"` too. Each boot
retains the same run ID, exact harness commit, pinned image, fixture image
identity and shipped package.

`qualification.json` embeds that complete repeat receipt as `repeat` and the
standalone final manifest as `final_boot`, which must equal `repeat.boots[-1]`.
It carries the same top-level policy fields, but sets `qualification_mode`
to `"unqualified"` if the five actual strict boot receipts, successful
indexed process outcomes or final-manifest identity are absent/inconsistent.
Assertion/check rows remain `{"pass": true|false, "detail": "..."}`. Policy
classification does not replace feature assertions: all emitted checks,
including both actual panel clock-change gates on the final lifecycle boot,
must pass. The first four boots prove startup; only the fifth runs the
tour/lifecycle. No final-only gate is claimed on an earlier boot. Old
all-pass compatibility receipts lacking these fields are not strict evidence.
The separate app-integration, automatic time zone and soak receipts record their own actual boot
policy.

`qualification.json` and the job summary list every check with its result
for that digest. A failure also writes `failure.json` with the run URL,
digest and a bounded journal excerpt containing only lifecycle/health
markers; it is retained with the other evidence instead of sending
messages or filing issues.

These checks do not qualify physical hardware or physical output hotplug (the
app-integration boot hotplugs a virtual head), and the
bounded soak is not the [24-hour soak](https://github.com/tuna-os/tuna-desktop/blob/main/docs/soak.md#endurance-soak-reports).

Source references: [TunaOS GDM switch for Tuna flavors](https://github.com/tuna-os/tunaOS/blob/main/experiences/tuna/README.md),
[TunaOS session hiding](https://github.com/tuna-os/tunaOS/blob/main/build_scripts/desktop/tuna-hide-other-sessions.sh),
[GDM 51.1 session list](https://gitlab.gnome.org/GNOME/gdm/-/blob/51.1/libgdm/gdm-sessions.c),
[GDM 51.1 Wayland session launch](https://gitlab.gnome.org/GNOME/gdm/-/blob/51.1/daemon/gdm-wayland-session.c),
[GDM 51.1 session output stream](https://gitlab.gnome.org/GNOME/gdm/-/blob/51.1/daemon/gdm-session-worker.c),
and [gnome-shell 51.0 login dialog](https://gitlab.gnome.org/GNOME/gnome-shell/-/blob/51.0/js/gdm/loginDialog.js).
