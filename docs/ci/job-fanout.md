---
sidebar_position: 19
title: "Jobs vs runs: fan-out strategy"
---

> Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md) (dated; supersedes
> stale figures in this dated research doc).

Filed 2026-12-17. The hosted pool limit is **60 concurrent jobs**,
not runs (screenshot 2026-12-17 12:27 EST: 60/60 jobs in use while
~21 runs were active — see [evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md)). Every
matrix cell is a job, and every job pays full setup overhead.
Fan-out is therefore a first-class cost, not a free parallelism
knob.

## The cost model

Each job consumes:

1. **One of 60 slots** for its whole lifetime, including queueing
   behind nothing — a 2-minute job blocks a slot a 60-minute image
   build needs.
2. **Setup overhead**: runner provisioning, checkout, toolchain
   install, cache restore, container/image pull. Often minutes,
   paid even for tiny work (a lint, a single test file, a version
   check).
3. **Teardown**: cache save, artifact upload, log flush.

A workflow fanning out to 30 matrix jobs of 3 minutes each, with
2 minutes setup each, burns 30 slots and ~60 slot-minutes of pure
setup to do 90 minutes of work — and starves every other repo
while doing it. The same work as 3 sequential jobs on one runner
pays setup 3 times, not 30.

## Audit first (per workflow)

Current audit table, ranked list and cap policy: [fanout-audit.md](https://github.com/tuna-os/ci/blob/main/docs/fanout-audit.md).

For top workflows (phase-0 data, [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md)):

- jobs/run (median, p90) and matrix dimensions driving it
- median/p90 job duration; **setup fraction** (time to first real
  step ÷ job duration)
- slot-minutes per run (sum of job durations) vs wall time
- failure distribution: do most cells pass trivially while one
  cell does the work?

Red flags: median job &lt;5 min, setup fraction >30%, jobs/run >20
with mostly-identical cells, matrices over dimensions that rarely
change (old distros, arch × desktop × variant cross-products).

## Rules

1. **Consolidate small jobs.** Merge tiny checks into fewer jobs
   with sequential steps on one runner (lint + format + unit smoke
   in one job). Steps are free; jobs cost slots + setup.
2. **Shard/matrix only when job duration >> setup.** Rule of thumb:
   split only if each shard still runs ≥10–15 min of real work.
   Below that, parallelism buys wall time with other repos' queue
   wait.
3. **Cap heavy matrices with `max-parallel`.** Image builds and
   other slot-hungry matrices get an explicit cap so one workflow
   can't take all 60 slots. Coordinate caps here, not per-repo
   guesswork.
4. **`fail-fast: true` by default** for PR matrices (cancel sibling
   cells on first failure); disable only where full-matrix results
   are the point (nightly/soak).
5. **Cheap gate before fan-out.** A single fast job (`needs:`)
   validates inputs, path filters, and basic buildability before
   the matrix spawns. Don't fan out 30 jobs to discover a typo.
6. **Path-filter matrix dimensions.** Compute the matrix from
   changed paths (dynamic matrix via `fromJSON`) so a docs change
   doesn't build every desktop, and a one-package change doesn't
   rebuild the world.
7. **Tier by event (Rust model).** Small subset per PR push, full
   matrix on merge queue / main / nightly, rollup low-risk PRs.
   See [best-practices.md](https://github.com/tuna-os/ci/blob/main/docs/best-practices.md).
8. **Composite actions / reusable workflows don't reduce slots.**
   They cut duplication, not job count. A reusable workflow with a
   20-cell matrix still costs 20 slots. Consolidate jobs first,
   then deduplicate YAML.
9. **Cancel superseded runs.** Org default (2026-12-17, issue #16)
   was PR-only cancel. Refined 2026-12-18 (issue #28, maintainer
   decision): superseded **main** runs of verification-only
   workflows may be cancelled, keeping the latest run.

   a. Verification workflows (lint, tests, compliance, build checks
      that publish nothing):

      ```yaml
      concurrency:
        group: ${{ github.workflow }}-${{ github.ref }}
        cancel-in-progress: true
      ```

   b. Publishing workflows, or any job that publishes, releases,
      deploys, pushes images or uploads artifacts other steps
      consume, keep PR-only cancel and are never cancelled on main:

      ```yaml
      concurrency:
        group: ${{ github.workflow }}-${{ github.ref }}
        cancel-in-progress: ${{ github.event_name == 'pull_request' }}
      ```

   Rules: groups must not include `github.event_name` (it splits
   push and PR runs into separate groups so nothing is cancelled).
   When a workflow also runs on `pull_request`, limit `push` to
   `branches: [main]` to avoid push+PR double runs on the same SHA.
   A superseded run holds slots for work nobody will read; a
   cancelled publish run loses publish state. If unsure whether a
   workflow publishes, keep it PR-only. Per-repo rollout:
   [main-cancel-superseded.md](https://github.com/tuna-os/ci/blob/main/docs/main-cancel-superseded.md).
   Reusable-workflow stub: `.github/workflows/reusable-ci.yml`.

## Self-hosted / larger runners invert the tradeoff

On 4-vCPU hosted runners, fan-out is how you get parallelism. On
karnataka/bihar (32c/24t) or a larger runner, **fewer, bigger jobs**
win: one job using 16–32 threads with warm cache beats 16 jobs
each paying setup and cold cache. When migrating a workflow
self-hosted ([runner-plan.md](https://github.com/tuna-os/ci/blob/main/docs/runner-plan.md)), re-tune fan-out
down and parallelism-within-job up (build `-j`, test sharding
inside the job, sccache/local cache). Don't lift a hosted-shaped
matrix onto self-hosted unchanged.

## Coordination

Fan-out audit + caps are tracked in this repo's issues; per-repo
changes land as Hive-ready issues in those repos with before/after
slot-minutes and queue wait ([measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md)).

## Double runs: push + pull_request

When Hive (or any contributor) pushes a branch to the origin
repo and opens a PR from it, a workflow triggered on both
`push` (unrestricted) and `pull_request` runs **twice per
commit** — same code, same checks, double slot-minutes.
Default org pattern:

```yaml
on:
  push:
    branches: [main]        # plus release tags where needed
  pull_request:
```

Feature/Hive branches then run once, on `pull_request`;
main runs once, on `push`. Exceptions (workflows that must
run on branch push before a PR exists) state why in the
workflow. Audit data: see the 2026-12-17 audit comment on
issue #4 / #6 (concrete workflow files per repo).

## Concurrency groups: scope narrowly

Workflow-level concurrency groups with a static or
repo-wide group serialize eligible work — with the hosted
ceiling now 180, our own groups are the bottleneck more
often than GitHub. Scope groups to the unit that actually
conflicts:

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
```

Per-target groups where targets are independent (Homebrew
bottle pattern): `group: build-${{ matrix.package }}`.
A group that serializes unrelated packages/PRs needs a
stated reason (shared publish state, single-writer registry).

## Merge queue: use GitHub's, tier the checks

Recommendation (2026-12-17): **native GitHub merge queue**
(`merge_group` event) instead of a homegrown rollup/batching
bot. It is available on public repos, batches low-risk Hive
PRs, tests the merged result, and removes the
"green PR breaks main" class without new infrastructure.

Two-tier check split per repo that adopts it:

| Tier | Event | Checks |
|---|---|---|
| Fast | `pull_request` | lint, format, unit, cheap gates; fan-out collapsed (rules above) |
| Heavy | `merge_group` (+ main/nightly) | full matrix, E2E, tuna-desktop VM boot test, image builds |

Rules: required status checks for the queue are the heavy
tier; PR tier stays advisory-fast so Hive throughput is not
gated on VM tests per push. Queue batch size tuned per repo
(start small, e.g. max 5, merge method squash). Rollout
order: tuna-desktop first (VM boot test as required
merge-queue check on the trusted self-hosted lane, per
issue #15 deferred list), then installer, then image repos.
Per-repo adoption lands as Hive-ready issues in those repos;
this repo tracks the pattern and before/after queue wait +
slot-minutes (measurement.md). Do not build a custom rollup
bot unless native queue proves insufficient with data.

See also [workflow-consolidation.md](https://github.com/tuna-os/ci/blob/main/docs/workflow-consolidation.md) for the issue #4 placement, pilot and inventory decision record.
