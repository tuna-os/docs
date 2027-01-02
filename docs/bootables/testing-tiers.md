---
sidebar_position: 5
title: "Testing tiers"
---

How listings are tested, and when a test result stops counting
([#175](https://github.com/tuna-os/bootables/issues/175)). Each rule is marked
**In place** or **Planned**, with the file, function or workflow that holds it or
will change. The budgets are decisions, to be revised after the pilot.

## Tiers

| Tier | What it tests | Which entries | How often |
| --- | --- | --- | --- |
| T0 | Contract, no boot | Every listing and system | Nightly |
| T1 | Boot smoke test | amd64 desktops, by rotation | Nightly |
| T2 | Golden-path migration matrix | Featured and newcomer-safe | Set by Escape Hatch |
| T3 | Real hardware and community reports | Featured | By rotation |

### T0: contract check

**In place** for images, nightly and on each merge (`publish.yml`):

- `validate` in `scripts/bootables.py`: schema, folder and unique id, signer or key
  owned by the source repository's owner, gating records, screenshot files.
- `check_listing`: the tag resolves and is public, the `containers.bootc=1` label,
  the listed architectures, and `cosign verify` of the digest with the listed
  signer. It records the digest, signer, build date and `checkedAt`, and warns
  about old images and broken screenshot or logo links.
- `cmd_build`: publishes this as each entry's `check` in the signed catalog, with
  `failingSince`, and hides an entry that has failed for 30 days. An entry with no
  new result keeps its old `check`, old `checkedAt` included.
- `t0_of`: publishes a `t0` result for each newly checked entry, with
  `checkedAt`, digest and problems. It passes only if the check passed and the
  entry has a desktop, architectures, a `hardware` list (empty means general PCs)
  and installer route metadata (`escapeHatch.available`, or a `reason` why Escape
  Hatch can't use it). `cmd_build` always fills in `hardware` (from the listing,
  else a guess) and one of the two route fields, so no listing fails on either
  today. A T0 pass therefore does not mean that the entry can be installed. An
  entry with no new result keeps its old `t0`, or `null` if it has none.
- `cmd_build`: no gating record is newcomer-safe without a passing `t0`, or when
  the entry has neither `escapeHatch.link` nor `escapeHatch.migrateLink`. That
  includes arm64-only entries without such a link.

**Non-bootc systems (11):**

- **In place, nightly:** `validate` checks `systems/*.yml` offline
  (`scripts/systems.py` `problems`). `systems.catalog` resolves each amd64
  installer's newest links, checksum and size; on failure it warns and keeps the
  last published one.
- **In place, nightly:** `systems.catalog` publishes a `t0` result with
  `checkedAt` for each system, new on every build. It passes only if the newest
  amd64 installer, where there is one, resolves and the `download` page answers.
  A failure is a warning; the system stays listed.
- **In place, weekly only:** `systems.yml` checks the links (`systems.py links`)
  and boots the 9 systems that have a `boot` section. AstrOS and SteamOS have none.
  Each boot's result is published as the system's `t1` (below).

### T1: boot smoke test

**In place:**

- `vm-screenshots.yml` (Sunday 06:23 UTC) boots every visible amd64 desktop that
  passed its check, by digest, on GitHub-hosted runners, `max-parallel` 10.
  `cmd_targets` in `scripts/vmshot.py` can filter, sample and limit. A boot that reaches no desktop is a warning, not a failed job, and
  it records no pass or fail for the catalog.
- `pr-checks.yml` boots each changed listing, servers included, and fails the job
  when it does not pass. These and all other PR checks run on GitHub-hosted
  runners.
- `.github/actions/boot-image` tries a 3D screen when a plain one shows no desktop.
  This is part of one boot, not a retry.

**In place** for images (`cmd_build` in `scripts/bootables.py`):

- `build --t1-results FILE` reads new boot results, JSON of
  `{"<id>": {"digest": "sha256:...", "bootedAt": RFC 3339, "ok": true, "reason": "..."}}`
  with `reason` optional. A missing file means no new results. A malformed record,
  or one dated in the future, is ignored with a warning.
- Each entry in `entries` has a `t1` block (`result`, `checkedAt`, `digest`,
  `problems`), or `null`. It is the newer of the new record and the last published
  `t1`, and keeps its own date.
- No gating record is newcomer-safe unless `t1` is a pass of the digest in `check`
  that is at most `T1_MAX_AGE_DAYS` (14) old. A hand-recorded claim does not
  override this, so entries that are not booted, such as arm64-only entries and
  servers, are not newcomer-safe.
- T1 boots amd64 only, so no `arm64` gating record is newcomer-safe, on an entry
  that also has `amd64` too.

**In place**: the selection, `vmshot.py targets --rotate` (`select_rotation` in
`scripts/vmshot.py`).

- At most 15 desktops a night; `--limit` can only lower that. Servers are never
  picked. The history is each entry's `t1` in the catalog; a newer record in an
  optional `--history` file overrides it.
- A cell is family x desktop x architecture x backend. Due entries are ordered:
  changed digest, then never booted, then oldest boot, ties by owner and id.
- One entry is taken from each cell in turn, then a second, until the cap. A large
  cell can so take several variants in one night, and with more cells than the cap,
  cells rotate too.
- Digest-skip: a digest with a green boot less than 13 days old is not booted
  again. From 13 days it is due, so it is re-booted before its 14-day evidence
  expires. A failed boot is never skipped.

**In place**, nightly (`t1-boot.yml`, 01:11 UTC, also by hand):

- Boots the rotation's picks on GitHub-hosted runners only, never a maintainer's
  own hardware: at most **15 desktop boots a night** (plus retries, below),
  `max-parallel` **5**. A pull
  request that changes the workflow, the boot action or `vmshot.py` boots two.
- `vmshot.py t1-results` records each boot in the run's `t1-results` artifact,
  with the id and digest from the targets list and the time the boot job ended. A
  failed image pull, or a job that ends without a verdict, records nothing: it is
  neither a pass nor a failure. A VM that powers off or crashes during the test is
  a verdict, not a missing one.
- The budget is **450 boot job-minutes a night**, retries included. The run's
  summary shows the total and warns above it.
- `publish.yml` merges the artifacts of the last 7 completed runs on `main`
  (`vmshot.py t1-merge`, newest boot per entry), never a pull request's, and passes
  them to `build --t1-results`. A missing or expired artifact is only a warning.

Goals the pilot must confirm:

- Every amd64 desktop variant is boot-covered **within 7 nights** (about 90
  desktops, about 13 a night).
- The weekly full sweep stays until the rotation has covered every desktop for two
  cycles; then it is retired.
- Non-bootc systems keep their weekly boot (in place, `systems.yml`).

**arm64 is not boot-tested today.** Those cells stay unproven and cannot become
newcomer-safe.

**In place:** T1 evidence for non-bootc systems, weekly (`systems.yml`).

- The run's `systems-t1` artifact (kept 30 days) records the systems of the run's
  matrix that got a verdict (`systems.py results`), dated when the boot test
  judged the screen. A failed download, checksum or fetch, a timeout or a lost
  runner records nothing.
- `publish.yml` merges the artifacts of the last 7 completed scheduled and
  manual runs on `main` (`systems.py merge`), never a pull request's. A missing or
  expired artifact is only a warning. The publish that a run starts itself may not
  see that run yet; the next nightly one does.
- Each system in `systems` has a `t1` block (`result`, `checkedAt`, `digest`,
  always `null`, and `problems`), or `null`. It is the newer of the new record and
  the last published one. A malformed or future-dated record is ignored. A system
  without a `boot` section has `null`.
- It is published evidence only and changes no gating or featuring. The retry and
  the flake rate below cover images only.

On 2027-01-01 there were 88 amd64 desktop listings in 37 cells, the largest with
12 variants. One boot per cell per night would not meet the 7-night period, which is
why the selection takes several variants of a large cell in one night. The
pilot must also show that frequent rebuilds, each moving to the front of the
queue, do not push unchanged variants past 7 nights.

### T2: golden-path migration matrix

Owned by tuna-os/escape-hatch
([escape-hatch#1138](https://github.com/tuna-os/escape-hatch/issues/1138)): try,
keep or replace, interruption and going back, for each starting OS.

**Planned** (`gating_for`): no entry is newcomer-safe for a path without current T2
evidence for that path. Today `gating_for` has no separate T2 input.

### T3: real hardware and community reports

- **In place:** hand-recorded `gating` records in `image.yml`, merged only by a
  catalog maintainer ([rules](https://github.com/tuna-os/bootables/blob/main/CONTRIBUTING.md#newcomer-safe-gating-data)).
  `gating_record_problems` checks them.
- **Planned:** a rotation of real-hardware checks for featured entries (Wi-Fi,
  trackpad, audio, boot menu) and a structured community report form that feeds
  `gating`.

A virtual machine pass never counts as hardware evidence.

## Evidence expiry

| Evidence | Expires after | Status |
| --- | --- | --- |
| T0 | `CHECK_MAX_AGE_DAYS` (2) | **In place** for newcomer-safe (`check_is_green`) |
| T1 | `T1_MAX_AGE_DAYS` (14) | **In place** for newcomer-safe, images only (`t1_is_green`) |
| Hand-recorded gating, same digest | `EVIDENCE_MAX_AGE_DAYS` (180) | **In place** (`gating_for`) |
| Hand-recorded gating, rebuilt digest | `REBUILD_EVIDENCE_MAX_AGE_DAYS` (30), with a passing T1 boot of that digest; amd64 only | **In place** (`gating_for`, `cmd_build`) |

Expiry is applied when the catalog is built. If publishing stops, the last catalog
does not change by itself.

## Failure rules

**Losing status.** A T0 or T1 failure, expired evidence or a changed digest removes
newcomer-safe and featured status. The listing may stay, clearly labelled.
`cmd_build` publishes `featurable` for each entry: true only when `t0` passes, the
check is at most `CHECK_MAX_AGE_DAYS` (2) old, `t1` is a pass of the digest in
`check` at most `T1_MAX_AGE_DAYS` (14) old, and there is no quarantine.
`featuredEligible` features nothing without it, so fewer desktops are featured
until the nightly rotation has booted them. One
exception, for newcomer-safe on amd64: a hardware test at most 30 days old
survives a rebuild whose new digest passes T0 and has a passing T1 boot
([rules](https://github.com/tuna-os/bootables/blob/main/CONTRIBUTING.md#newcomer-safe-gating-data)). An entry that the
nightly rotation has not booted yet has no T1 result and is not newcomer-safe.

| Cause | Newcomer-safe (`gating_for`, `cmd_build`) | Featured (`featuredEligible` in `site/app.js`) |
| --- | --- | --- |
| Failed T0 check | **In place** | **In place**, through `featurable` |
| No `escapeHatch.link` or `migrateLink` | **In place**, in `cmd_build` | Not affected |
| Expired T0 evidence | **In place** | **In place**, through `featurable` |
| Digest differs from the tested one | **In place**, against `evidence.digest`, with the exception above | **In place**, against the digest of `t1` |
| Missing, failed or expired T1 boot, or one of another digest | **In place** for images, in `cmd_build`; `arm64` records have no T1 boot | **In place**, through `featurable` |
| Quarantine | **In place**, in `cmd_build` | **In place**, through `featurable` |

A quarantined entry is also not named as the usual first pick on product cards and
detail pages (`firstPickEligible` in `site/app.js`). **In place.**

**Retry. In place** for T1 (`t1-boot.yml`): one automatic retry on a fresh
runner, for infrastructure failures only (timeout, registry 5xx, lost runner):
the targets whose first boot left no verdict (`vmshot.py t1-retry`). A recorded
verdict, pass or fail, an `install` failure included, is never retried. There are
also retries within a job, such as three tries to pull an image.

**Quarantine. In place** for images (`quarantine_of`, used by `cmd_build`): two
consecutive failed boots of the same digest quarantine the entry. The second must
be later than the first, so reading one record again does not count. Only a later
passing boot of the digest now in `check` releases it; a rebuild, a missing result
or an expired artifact does not.

- Each entry has `quarantine`, `null` or `reason`, `since`, `digest` and
  `failedAt` (the latest failure), `lastGreenDigest` and `lastGreenDate` (`null`
  if none is known). `lastGreen` keeps the newest pass of any entry.
- The state is carried from the last published catalog. If a build cannot read
  that catalog, the state is lost. The entry still needs a green `t1` to be
  newcomer-safe or featured.
- Only the newest boot of each entry reaches a build (`t1-merge`), so two boots
  between two publishes count as one.

**Flake budget:** 5% of boots per tier over 14 days. A cell that exceeds it is
investigated, not silently re-run. The flake rate is the share of picked targets
whose first boot left no verdict.

- **In place** for T1, per run (`t1-boot.yml`): the run's summary shows the rate
  and warns above 5%. The `t1-stats` artifact (`t1-stats.json`, kept 90 days) has
  the counts, the job-minutes and the ids and cells that flaked.
- **In place** for T1, over 14 days (`t1-boot.yml`, `vmshot.py t1-window`): the
  `results` job sums the `t1-stats` of this run and of the scheduled and manual
  runs on `main` from the last 14 days, never a pull request's. The rate is all
  first boots with no verdict over all picked targets. The run's summary shows
  it, warns above 5%, and lists the cells and entries that flaked, most first,
  with the boot job-minutes in total and per night. A run without stats is only
  a warning, and the summary says when fewer than 14 days have runs.

**Cost budget. In place** for T1 job-minutes (`t1-boot.yml`): going over raises a
warning on the run. The matrix does not grow to absorb it. **Planned:** budgets
and alerts for the other tiers.

## Baseline

Measured from the public GitHub Actions API on 2027-01-01:

| Run | Boot jobs | Job-minutes | Per job | Wall-clock |
| --- | --- | --- | --- | --- |
| VM screenshots, 2026-12-27 (run 52117157262) | 86 | 2153 | mean 25, longest 46 | about 4 h at `max-parallel` 10; 1 failed job |
| Other systems, 2026-12-30 (run 52756883872) | 9 | 96 | mean about 11 | not recorded |

At that rate 13 boots a night are about 325 job-minutes and 15 about 375, inside
the 450 budget.

## Remaining work, in order

1. The pilot report over at least two cycles: job-minutes, wall-clock, coverage,
   flake rate and cost per tier. Two cycles means at least 14 nights of scheduled
   T1 runs, counted from the first scheduled run.
