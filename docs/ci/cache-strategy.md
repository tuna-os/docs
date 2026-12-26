---
sidebar_position: 11
title: "Cache strategy (actions/cache vs ORAS on GHCR)"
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

## Paid cache caps (#53, 2026-12-18)

Tracking issue: [#53](https://github.com/tuna-os/ci/issues/53).

**Decision (maintainer, 2026-12-18):** ask GitHub for cache relief on
support ticket #5167528 **and** pay for extra cache. Sequence: dedupe
(#24) first, measure, then raise caps and pay the remainder; the
support ask goes out in parallel (see
[credits-and-free-compute.md](https://github.com/tuna-os/ci/blob/main/docs/credits-and-free-compute.md)).

**Caps set and verified (2026-12-18):**

| Repo | Cap |
|---|---:|
| tacklebox | 18GB |
| dualcut | 15GB |
| hive | 15GB |
| spindle | 15GB |
| gtk-office-suite | 15GB |
| org and enterprise ceiling | 18GB |
| every other repo | 10GB (included) |

**Why an 18GB ceiling:** the repo `storage-limit` PUT returned
`Repository cache size limit must be between 10 and 10` until the
enterprise ceiling was raised (the org ceiling had to follow). The
ceiling also acts as a guardrail: no repo can exceed 18GB
($0.56/mo max per repo).

**Billing guardrails:** `actions_cache_storage` SKU budget of $3/mo
with `prevent_further_usage=true` (cache goes read-only beyond it),
alerts to hanthor. The `actions`, `git_lfs`, `codespaces` and
`packages` budgets stay at $0 hard-stops. If the $0 `actions` product
budget overrides the SKU budget, the fallback is a $3 product budget
(still hard-capped); not done without need.

**Expected cost** ($0.07/GB-month beyond 10GB). Only the five repos in
the verified table have raised caps; the tunaos-packages and blueshell
interim caps below are recommended, **not set** (both stay at 10GB).

- Live caps, if every repo fills its cap: 8 + 5 + 5 + 5 + 5 = 28GB over
  included, about $1.96/mo.
- At the usage on 2026-12-18 (excess over 10GB: 6.2 + 2.1 + 1.0 + 0.7 +
  0.3 = 10.3GB): about $0.72/mo.
- If the interim caps were also set (+5 tunaos-packages, +2 blueshell):
  35GB over included, at most about $2.45/mo, and about $0.76/mo at
  2026-12-18 usage (+0.6GB tunaos-packages; blueshell has no excess).
  This is the maintainer's original estimate and the ceiling the $3/mo
  budget was sized against.

**Working-set estimate (condensed, 2026-12-18, post-dedupe):**

| Repo | Now | Working-set anatomy | Cap |
|---|---:|---|---:|
| tacklebox | 16.2GB | 2x 7.2GB `tbox-bazzite-gnome-cache` generations; rollover needs both (or move to registry/ORAS, #23) | 18GB |
| dualcut | 12.1GB | per-lane rust caches (~7.9GB main) + PR variants 3.1GB | 15GB |
| hive | 11.0GB | BuildKit blobs, branch churn, 26% reuse | 15GB |
| spindle | 10.7GB | per-lane rust on main 7.8GB + PR delta; 66% reuse, cap is pure thrash | 15GB |
| tunaos-packages | 10.6GB | `alma-cpu-inputs` 31 copies of one 184MB payload | 15GB interim (not set) |
| gtk-office-suite | 10.3GB | 7 rust lanes (~8.9GB) + BuildKit 1.3GB | 15GB |
| blueshell | 10.0GB | flatpak hash generations on `ptyxis-port`; 2% reuse | 12GB interim (not set) |

**Pending interim caps:** tunaos-packages 15 -> 10GB after its alma
key fix (tunaos-packages#1336); blueshell 12 -> 10GB after
blueshell#318. Neither interim cap is live: both repos remain at the
10GB included, as in the verified table above.

**Do not raise caps again without maintainer approval (#10).** Sizes
are decimal GB from the API; GitHub's accounting may differ (GiB), so
treat caps as headroom. The reuse proxy (caches accessed >1h after
creation) is directional only.
