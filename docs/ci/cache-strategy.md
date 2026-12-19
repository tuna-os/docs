---
sidebar_position: 6
title: "cache strategy"
---

Tracking: [#23](https://github.com/tuna-os/ci/issues/23) (ORAS
question, evidence, ranked options) and #10 (10 GB/repo cap
thrashing). Baseline numbers: `docs/measurement.md`
("actions/cache baseline, 2026-12-18"). Audit tool:
`scripts/cache-audit.py` (offline test: `tests/test_cache_audit.py`).

## Decision (maintainer ruling on #23)

1. **Fix cache keys first** (option 1): free, no new infra, targets
   branch/ref-scoped duplication of identical content.
2. **ORAS-to-GHCR pilot comes after**, in tuna-mail, as its own
   follow-up issue.
3. When the pilot runs: GHCR cache packages stay **private** until
   audited for secrets; only trusted `main` pushes write
   (`packages:write`); actions/cache stays as the fallback.

## Status

- 2026-12-19: maintainer ruled **DO** on #23.
- The per-repo cache-key fix issues are filed in the other repos; #23
  is their parent. They are #300, #764, #571 and #558 (repo mapping
  per the maintainer's comment on #23).
- Still open: the fixes landing in those repos; the tuna-mail ORAS
  pilot (starts only after the tuna-mail key fix lands); the 7-day
  re-measurement (`docs/measurement.md`, "actions/cache after key
  fixes").

Issue bodies: [cache-key-fixes.md](https://github.com/tuna-os/ci/blob/main/docs/cache-key-fixes.md).

## Options (ranked; detail in #23)

1. Fix keys (drop run id/ref, restore-keys, one cache per toolchain).
2. ORAS tarballs on GHCR for big stable caches (gradle, nuget, rust
   registry, tideforge src).
3. buildah/buildkit `cache-to` registry instead of `type=gha`.
4. sccache with an S3 backend (deferred; R2 exit in progress).
5. Raise the cap (#10), about $0.07/GB-month; only if the pilot fails.

## Risks

- GHCR free storage is policy, not contract; keep the fallback.
- Pull time of a ~1.2 GB tarball vs cache restore: measure.
- Public cache packages must hold no secrets; stay private for now.
- Tag hygiene: prune lockhash tags older than 30 days on a schedule.

## ORAS pilot acceptance criteria

Scope: tuna-mail gradle cache, one artifact keyed by gradle lock
hash, push on main, pull in PRs. Run for **2 weeks**, record in
`docs/measurement.md` against the baseline:

- cache restore wall time (vs current actions/cache restore)
- cache hit rate
- job-minutes for the affected jobs
- tuna-mail actions/cache usage **under 5 GB**
- no rise in build failures

If it wins, roll to escape-hatch nuget, then rust registry caches.

## Key-fix recipe

Common rule: never put the run id, run number or ref name in the
key; key on the lockfile hash, add `restore-keys` for a prefix
fallback, and keep one cache per toolchain (not per job).

- **gradle**: `key: gradle-${{ runner.os }}-${{ hashFiles('**/*.gradle*', '**/gradle-wrapper.properties', '**/libs.versions.toml') }}`,
  `restore-keys: gradle-${{ runner.os }}-`. Don't add a cache on top of
  `setup-java`'s own `cache: gradle`.
- **nuget**: `key: nuget-${{ runner.os }}-${{ hashFiles('**/packages.lock.json', '**/*.csproj') }}`,
  `restore-keys: nuget-${{ runner.os }}-`.
- **node**: `key: node-${{ runner.os }}-${{ hashFiles('**/package-lock.json') }}`,
  `restore-keys: node-${{ runner.os }}-`; cache the package-manager
  store, not `node_modules`.
- **rust-cache** (Swatinem): per-job keys multiply. Use one shared
  `shared-key: rust-<toolchain>` across jobs and set
  `save-if: ${{ github.ref == 'refs/heads/main' }}` so PR refs only
  restore.

Verify with `scripts/cache-audit.py --repo tuna-os/<repo>` before and
after.
