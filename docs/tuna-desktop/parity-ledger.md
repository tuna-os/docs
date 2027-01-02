---
sidebar_position: 48
title: "Parity ledger"
---

**Baseline:** GNOME 51 as shipped in the TunaOS Marlin GNOME image
(`ghcr.io/tuna-os/marlin:gnome`). Record the image digest used for each
baseline capture in the evidence field.
**Rule:** a row is `pass` only when a test or recorded review compares Tuna Desktop
against baseline evidence. `untested` is not a pass. Undocumented gaps are
not parity (see roadmap change control).

Status values: `pass`, `partial`, `missing`, `deviation` (deliberate, with
rationale and owner), `untested`.

## Where the rows are

Each row is its own file, `docs/parity/<ID>.md`: see [parity/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity), for
example [parity/P-WM-16.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-WM-16.md). `scripts/tuna-ledger table`
prints all of them as one table. That table is not committed: pull requests
that edit different parts of a row would conflict in it (#2292).

A row file starts with a `# <ID>` heading and has five fields, and a sixth on a
deviation the owner has approved:

| Field | Holds |
|---|---|
| `**Behavior:**` | the GNOME 51 behavior, on one line |
| `**Status:**` | one of the status values above |
| `**Owner:**` | the deviation and its owner, on one line, or `—` |
| `**Approved:**` | optional: `James, YYYY-MM-DD`, on a `deviation` row only |
| `**Tests:**` | one `- <reference>` per line ([Tests column](#tests-column)) |
| `**Evidence:**` | evidence and notes, one sentence or clause per line |

Links are relative to `docs/parity/`. `scripts/lib/parity_ledger.py` reads the
files for every script that needs the ledger.

## Session-notification qualification scope

For P-LK-01 and #556, `scripts/tuna-session-sync-proof` exercises the
production runtime's sleep and seat handlers with simulated notifications.
A supervised real `ControlClient` reconnects across pause/resume, checks
its mapped window/workspace/overview state, then checks that suspend locks
and redacts snapshots and that waking without a shell cannot unlock.
This is nested runtime/control propagation evidence, not physical VT/S3,
libseat fd revocation, KMS scanout or libinput recovery qualification;
those still require a native seat/DRM proof. No row status is upgraded.

## Inline reply goes beyond GNOME

GNOME 51 takes no typed reply in a notification. Tuna advertises the
freedesktop `inline-reply` extension and answers with `NotificationReplied`,
and takes a reply for `org.gtk.Notifications` buttons with the purpose
`im.reply-with-text`; from sandboxed apps, the portal path needs the patched
xdg-desktop-portal-gnome
([P-EX-18](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-EX-18.md), [notifications.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/notifications.md#inline-reply)).
It is a deliberate addition, not a parity claim.

## Tests column

References, one per line, checked by `scripts/tuna-ledger` in CI
(the `parity-ledger` job):

- `cargo:<name>` names a workspace test, by full path or by its last
  segment (`cargo test -- --list`). The `check` job runs every test, so a
  listed test is a passing test.
- `runa:<name>` names a test of Runa, the default shell, in the same two ways.
  Runa is a workspace of its own, so `cargo:` can't name its tests. It builds
  in many files of `crates/shell-gtk/src` with their tests (`mod shared` in
  `runa/src/main.rs`): cite those as `runa:`, which proves the shell that ships
  and outlives the GTK shell. The `runa-tests` job runs every one.
- `journey:<ID>` names a state assertion recorded as `<ID> pass` in a
  journey's `assertions.txt` (see `scripts/lib/tuna-introspect.sh`).
- `proof:<ID>` names a stage recorded as `<ID> pass` by any proof whose
  `assertions.txt` the `parity-ledger` job reads: the GTK shell proofs, the
  screen magnifier, on-screen keyboard and lock-auth proofs, the Orca speech
  proofs, the DRM smoke test, the output hotplug stress gates (`H-*`), the
  remote desktop reference (`R-*`), and the marlin-vm installed-image lanes
  (`V-*`; `V-RUNA-*` are Runa's, from `runa/vm/drive`), and Runa's checks in a
  headless session (`S-RUNA-*`: `S-RUNA-POLICY` is all of `runa/policy`, which
  stops at the first thing that fails).
  `journey:` and `proof:` share one pool, so either prefix resolves any such
  ID. The `--assertions` list in the `parity-ledger` job of
  `.github/workflows/ci.yml` is authoritative. The
  published-image nightly, the Corral `manifest.json` and
  `native-minimize-proof` are not inputs.

A row whose status starts with `pass` must cite at least one test, and
every cited test must exist and pass. CI fails otherwise.

## How to update

Add a row file when a GNOME 51 behavior enters scope. In an existing row, put a
new citation or sentence on its own line beside the ones it belongs with, not
always at the end, where two pull requests would conflict. Move a row to `pass` only
with a cited test or a recorded review entry (`docs/reviews/`). A row whose
cited test disappears or fails breaks CI.

## v1 qualification check

Use `scripts/tuna-ledger check --require-complete` with the same `--tests` and
`--assertions` inputs as the CI ledger check. This stricter mode rejects every
partial, missing, untested and `pass (nested)` row, and every `deviation` row
that the owner has not approved; a nested-only
proof does not establish the shipped Marlin desktop. It also rejects empty
ledgers and invalid statuses. The normal check still permits incremental work.

A deviation is a difference from GNOME 51 that is meant to stay. It counts for
v1 only once James has seen it and said so: then, and only then, add
`**Approved:** James, <date>` to its row file. The row keeps the status
`deviation` and must cite tests that pass. A change to what differs needs a new
approval: remove the field in the same pull request. No row gets the field
without James's answer for that row.

Passing this check establishes only the ledger contract. Published image,
daily-driver, gap audit and paired performance evidence remain separate v1 gates.
