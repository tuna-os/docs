---
sidebar_position: 31
title: "Scheduled-workflow policy (issue #29)"
---

Decisions recorded on the maintainer's behalf (hive-lite ruling on
tuna-os/ci#29). Audit with `scripts/schedule-audit.py` (read-only,
stdlib + `gh`); tests: `python3 -I -m unittest`.

## Decisions

a. **Skip-if-head-SHA-completed gate first.** A scheduled run exits
   early when a successful run of the same workflow already exists
   for the current HEAD SHA. No coverage is dropped: that SHA was
   already tested by the push/PR run.
b. **Stagger daily crons across 02:00-12:00 UTC**, spreading them
   over the hours instead of clustering in 02-08.
c. **Hourly crons move to every 6h** (`0 */6 * * *`). Delivery is
   already ~4-6h, so effective coverage is unchanged. A repo that
   needs a faster cadence must justify it in its own issue.
d. **Every scheduled workflow gets a real concurrency group**,
   `${{ github.workflow }}-${{ github.ref }}`, with
   `cancel-in-progress: false` for schedule. Groups containing
   `github.run_id` never limit anything and are flagged by the audit.

## Example gate (documentation only, not a workflow file)

```yaml
on:
  schedule:
    - cron: '17 9 * * *'
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: false
jobs:
  gate:
    runs-on: ubuntu-latest
    outputs:
      skip: ${{ steps.g.outputs.skip }}
    steps:
      - id: g
        env:
          GH_TOKEN: ${{ github.token }}
          EVENT_NAME: ${{ github.event_name }}
        run: |
          skip=false
          if [ "$EVENT_NAME" = "schedule" ]; then
            n=$(gh run list --repo "$GITHUB_REPOSITORY" \
                  --workflow "$GITHUB_WORKFLOW" \
                  --commit "$GITHUB_SHA" --status success \
                  --json databaseId --jq length)
            [ "$n" -gt 0 ] && skip=true
          fi
          echo "skip=$skip" >> "$GITHUB_OUTPUT"
  real-work:
    needs: gate
    if: needs.gate.outputs.skip != 'true'
    runs-on: ubuntu-latest
    steps:
      - run: echo "the actual job"
```

The gate applies to `schedule` events only; push/PR/dispatch runs
must not be skipped. (Equivalent API form:
`actions/runs?head_sha=$GITHUB_SHA&status=success`.)

## Reusable form

This repo ships the gate as a reusable workflow,
`.github/workflows/reusable-schedule-gate.yml` (optional input
`runner`, default `ubuntu-latest`; output `skip`). It outputs
`skip=false` for every non-schedule event, and fails open
(`skip=false` plus a `::warning::`) if the `gh` call fails, so
coverage is never dropped. Caller:

```yaml
jobs:
  gate:
    permissions:
      actions: read
    uses: tuna-os/ci/.github/workflows/reusable-schedule-gate.yml@main
  real-work:
    needs: gate
    if: needs.gate.outputs.skip != 'true'
    runs-on: ubuntu-latest
    steps:
      - run: echo "the actual job"
```

`scripts/schedule-audit.py` counts a job that `uses:` this path as
gated.

## Per-repo rollout order

1. gate, 2. concurrency group, 3. stagger, 4. cadence.

Each repo change is its own Hive-ready issue (scope, acceptance,
measurement gate) with a 7-day before/after window recorded in
[measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md). Workflow edits are made in the
owning repo, never from this repo.
