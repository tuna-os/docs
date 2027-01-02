---
sidebar_position: 10
title: "Cache key fixes and ORAS pilot (issue #23)"
---

Maintainer ruling on #23: fix cache keys first (option 1); the
ORAS-to-GHCR pilot follows in tuna-mail as its own issue. Strategy
and decisions: [cache-strategy.md](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md). Baseline:
[measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md). Each section below is a
ready-to-file issue body for another repo. #23 stays open until the
per-repo fixes and the pilot are filed, merged and measured.

## Filing status (2026-12-19)

The bodies below have been filed as #300, #764, #571 and #558 (repos
not mapped here). The ORAS pilot body (section 6) is to be filed once
the tuna-mail key fix lands.

## 1. tuna-os/tuna-mail

**Title:** ci(cache): one gradle cache keyed on lockfile hash

- Likely files: the workflows using `actions/setup-java` with `cache: gradle` or `actions/cache` on `~/.gradle` under `.github/workflows/`.
- Today: ~8 near-identical ~1.2 GB gradle/setup-java caches, 11.7 GB
  total, differing only by run/key suffix.
- Change: drop run id/ref from the key. One cache:
  `key: gradle-${{ runner.os }}-${{ hashFiles('**/*.gradle*', '**/gradle-wrapper.properties', '**/libs.versions.toml') }}`,
  `restore-keys: gradle-${{ runner.os }}-`. Do not stack `actions/cache`
  on top of `setup-java`'s `cache: gradle`. Save only on main
  (`actions/cache/restore` in PR jobs, `save` on main).

Figures are quoted from the #23 API audit (2026-12-18), not
re-measured here. Workflow files are in another repo and could not
be checked from this repo; **maintainer: confirm the file names**.
Key recipe: [Key-fix recipe](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md#key-fix-recipe).

Acceptance criteria:

- Run `scripts/cache-audit.py --repo tuna-os/tuna-mail` before the change
  and again 7 days after it merges (from tuna-os/ci).
- Total usage is down vs the 2026-12-18 baseline in
  `docs/measurement.md`.
- Duplicate groups reported by the audit are gone.
- Build failures do not rise.
- Record the before/after in `docs/measurement.md`.

## 2. tuna-os/escape-hatch

**Title:** ci(cache): one nuget cache keyed on lockfile hash

- Likely files: the Windows build/test workflows using `actions/cache` on the nuget packages dir.
- Today: 7 copies of the ~950 MB nuget-Windows cache with the same
  key hash on different refs; 10.7 GB total.
- Change: key `nuget-${{ runner.os }}-${{ hashFiles('**/packages.lock.json', '**/*.csproj') }}`,
  `restore-keys: nuget-${{ runner.os }}-`. Save from main only so PR
  refs restore the main cache instead of copying it.

Figures are quoted from the #23 API audit (2026-12-18), not
re-measured here. Workflow files are in another repo and could not
be checked from this repo; **maintainer: confirm the file names**.
Key recipe: [Key-fix recipe](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md#key-fix-recipe).

Acceptance criteria:

- Run `scripts/cache-audit.py --repo tuna-os/escape-hatch` before the change
  and again 7 days after it merges (from tuna-os/ci).
- Total usage is down vs the 2026-12-18 baseline in
  `docs/measurement.md`.
- Duplicate groups reported by the audit are gone.
- Build failures do not rise.
- Record the before/after in `docs/measurement.md`.

## 3. tuna-os/tunaOS

**Title:** ci(cache): share the node cache across refs

- Likely files: workflows using `actions/setup-node` with `cache:` or `actions/cache` on the npm/pnpm store.
- Today: ~125 MB node cache repeated per ref; 235 caches, 10.7 GB.
- Change: `key: node-${{ runner.os }}-${{ hashFiles('**/package-lock.json') }}`,
  `restore-keys: node-${{ runner.os }}-`; cache the package-manager
  store, not `node_modules`; save from main only.

Figures are quoted from the #23 API audit (2026-12-18), not
re-measured here. Workflow files are in another repo and could not
be checked from this repo; **maintainer: confirm the file names**.
Key recipe: [Key-fix recipe](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md#key-fix-recipe).

Acceptance criteria:

- Run `scripts/cache-audit.py --repo tuna-os/tunaOS` before the change
  and again 7 days after it merges (from tuna-os/ci).
- Total usage is down vs the 2026-12-18 baseline in
  `docs/measurement.md`.
- Duplicate groups reported by the audit are gone.
- Build failures do not rise.
- Record the before/after in `docs/measurement.md`.

## 4. tuna-desktop, spindle, gtk-office-suite

File one issue per repo (same body; sizes: tuna-desktop 11.4 GB,
spindle 10.7 GB, gtk-office-suite 9.8 GB per #23).

**Title:** ci(cache): shared rust-cache key per toolchain, save on main only

- Likely files: every job using `Swatinem/rust-cache` (check, journey,
  gtk-shell, drm-smoke, ...) under `.github/workflows/`.
- Today: per-job keys, 0.7-2 GB each; they multiply.
- Change: add `shared-key: rust-<toolchain>` (for example
  `rust-stable`) to each rust-cache step and
  `save-if: ${{ github.ref == 'refs/heads/main' }}`. Jobs with a
  genuinely different target set (for example a different feature
  matrix) may keep their own shared-key.
- spindle and gtk-office-suite also hold buildkit-blob caches from
  buildx `cache-to type=gha`; see
  [cache-strategy.md](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md) (options 3 and 5) rather than
  changing them in this issue.

Figures are quoted from the #23 API audit (2026-12-18), not
re-measured here. Workflow files are in another repo and could not
be checked from this repo; **maintainer: confirm the file names**.
Key recipe: [Key-fix recipe](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md#key-fix-recipe).

Acceptance criteria:

- Run `scripts/cache-audit.py --repo tuna-os/<repo>` before the change
  and again 7 days after it merges (from tuna-os/ci).
- Total usage is down vs the 2026-12-18 baseline in
  `docs/measurement.md`.
- Duplicate groups reported by the audit are gone.
- Build failures do not rise.
- Record the before/after in `docs/measurement.md`.

## 5. tuna-os/tunaos-packages

**Title:** ci(cache): key tideforge-src without the per-hash suffix

- Likely files: workflows that fetch/cache tideforge-src under `.github/workflows/`.
- Today: tideforge-src cached per hash, 150-290 MB each; 365 caches,
  10.6 GB.
- Change: keep one cache per source ref that actually changes content;
  use `restore-keys: tideforge-src-` so a new hash restores the
  previous one, and save from main only. Drop run id/ref from the key.

Figures are quoted from the #23 API audit (2026-12-18), not
re-measured here. Workflow files are in another repo and could not
be checked from this repo; **maintainer: confirm the file names**.
Key recipe: [Key-fix recipe](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md#key-fix-recipe).

Acceptance criteria:

- Run `scripts/cache-audit.py --repo tuna-os/tunaos-packages` before the change
  and again 7 days after it merges (from tuna-os/ci).
- Total usage is down vs the 2026-12-18 baseline in
  `docs/measurement.md`.
- Duplicate groups reported by the audit are gone.
- Build failures do not rise.
- Record the before/after in `docs/measurement.md`.

## 6. tuna-os/tuna-mail (pilot)

**Title:** ci(cache): ORAS-to-GHCR pilot for the gradle cache

**Start only after the section 1 key fix has landed in tuna-mail.**

Decisions (recorded on #23):

- GHCR cache packages stay **private** until audited for secrets.
- Only trusted `main` pushes write (`packages:write`); PR jobs only
  pull.
- actions/cache stays as the fallback path.

Change: one ORAS artifact, `oras push ghcr.io/tuna-os/ci-cache-gradle:<lockhash> cache.tar.zst`,
pushed on main, pulled by lockhash tag in PRs with fallback to
`latest`. Workflow files: confirm under `.github/workflows/`.
Tags older than 30 days are pruned on a schedule.

Acceptance criteria (same as
[cache-strategy.md](https://github.com/tuna-os/ci/blob/main/docs/cache-strategy.md#oras-pilot-acceptance-criteria)):

- Run for **2 weeks**.
- Cache restore wall time vs the current actions/cache restore.
- Cache hit rate.
- Job-minutes for the affected jobs.
- tuna-mail actions/cache usage **under 5 GB**
  (`scripts/cache-audit.py --repo tuna-os/tuna-mail`).
- No rise in build failures.
- Record results in `docs/measurement.md`.
