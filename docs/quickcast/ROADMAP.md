---
sidebar_position: 3
title: "Roadmap"
---

**Last updated**: 2026-12-13 | **Maintainer**: tuna-os maintainers

## Mission

Quickcast makes short GNOME screen recordings easy to capture and paste. It
combines portal-based screen capture, microphone and desktop audio, an optional
webcam overlay, local encoding, and clipboard handoff without requiring an
account or upload service.

## Current Status

Quickcast builds as a Flatpak for x86_64 on the GNOME 50 runtime. TunaOS no
longer uses its `tuna-os` Flatpak remote; a FlatPark listing is planned. The first tagged GitHub release is `v0.1.0` (2026-12-05). CI builds the Flatpak
and exercises synthetic screen, webcam, audio, video, and clipboard paths;
interactive portal, hardware synchronization, and application-specific paste
behavior still require manual testing.

### Priorities

| Priority | Item | Tracking | Status |
|---|---|---|---|
| P0 | Restore a reliable Flatpak export and publishing path | [#17](https://github.com/tuna-os/quickcast/issues/17) | ✅ Done |
| P0 | Pin reusable workflow dependencies to immutable revisions | [#27](https://github.com/tuna-os/quickcast/issues/27) | ✅ Done |
| P1 | Add direct tests for the recording lifecycle | [#23](https://github.com/tuna-os/quickcast/issues/23) | ✅ Done ([#103](https://github.com/tuna-os/quickcast/pull/103)) |

## Quarterly Goals

### 2026 Q4

**Theme**: Make the initial distribution secure, reproducible, and maintainable.

| Goal | Owner | Tracking | Status |
|---|---|---|---|
| Keep the Flatpak release path green (a tag attaches the bundle and the FlatPark tarball; [#113](https://github.com/tuna-os/quickcast/pull/113) retired central-index publication) | tuna-os maintainers | [#17](https://github.com/tuna-os/quickcast/issues/17) | ✅ Done |
| Remove mutable workflow references from the release path | tuna-os maintainers | [#27](https://github.com/tuna-os/quickcast/issues/27) | ✅ Done |
| Test recording lifecycle behavior independently of the UI | tuna-os maintainers | [#23](https://github.com/tuna-os/quickcast/issues/23) | ✅ Done ([#103](https://github.com/tuna-os/quickcast/pull/103)) |
| Publish developer setup and contribution guidance | tuna-os maintainers | [#66](https://github.com/tuna-os/quickcast/issues/66) | ✅ Done |

### 2027 Q1

Use Q4 release and test evidence to decide the next tagged version after `v0.1.0`
and the next hardware-validation matrix. Preserve the local-only privacy model and keep
portal and pipeline behavior testable without a physical desktop where possible.

## Technical Debt Backlog

| Item | Issue | Priority | Effort |
|---|---|---|---|
| Window code couples presentation, state, and recording orchestration | [#57](https://github.com/tuna-os/quickcast/issues/57): done; the recording session ([#117](https://github.com/tuna-os/quickcast/pull/117)), the saved file and clipboard copy ([#152](https://github.com/tuna-os/quickcast/pull/152)), the logout/idle inhibit cookie ([#155](https://github.com/tuna-os/quickcast/pull/155)) and the view-state rules are out of `Window`, which keeps only the GTK widgets and wiring | P1 | L |
| Portal abstraction exposes D-Bus types to callers | None open: done in [#114](https://github.com/tuna-os/quickcast/pull/114) (closed [#22](https://github.com/tuna-os/quickcast/issues/22)); only `src/recording/portal_session.rs` imports `screencast_portal` | P2 | M |

## How to Contribute

Read the build and test commands in [README.md](https://github.com/tuna-os/quickcast/blob/main/README.md), then comment on the
issue you want to own. Run `./scripts/build-local.sh` and
`./scripts/test-local.sh` for changes that affect the Flatpak or recording path.
The [organization contributor guide](https://github.com/tuna-os/.github/blob/main/CONTRIBUTING.md)
describes the shared pull request and security-reporting process.

## Roadmap Governance

The tuna-os maintainers own this roadmap. Refresh it after releases and at
quarter boundaries. Status must be backed by CI, release, or manual hardware
evidence, and priority changes should be proposed through a pull request.
