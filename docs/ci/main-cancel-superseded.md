---
sidebar_position: 22
title: "Cancel superseded main runs (issue #28)"
---

Rule (maintainer decision, 2026-12-18; see
[job-fanout.md](https://github.com/tuna-os/ci/blob/main/docs/job-fanout.md) item 9): superseded main runs of
verification-only workflows are cancelled, keeping the latest.
Publish/release/deploy/image-push/artifact-producing workflows keep
PR-only cancel. Groups never include `github.event_name`; `push` is
`branches: [main]` when the workflow also runs on `pull_request`.

Figures below are quoted from #28 as the stated estimate and are
**unverified**: PR cancel present on 121/127 PR workflows; org-wide
200-600 job-min/day. Workflow files are in other repos and are not
editable from this repo; file each body below in its repo.

## Measurement procedure

After each PR merges, add an entry to `CHANGES` in
`scripts/measure-wins.py` (see the PENDING note there) with the real
PR number and merge time, wait 7 days, run the script, and record the
result in `docs/measurement.md`. Issue #28 stays open until all four
are merged and measured.

Before filing each issue, run
`scripts/workflow-audit.py --repos spindle,tuna-mail,hive,gtk-office-suite --main-cancel`
(or `--dir CHECKOUT` offline on a local checkout) to confirm the workflow
file names and the publishes status. `publishes_hint` is a keyword
heuristic only; confirm it by hand. Run it again after each per-repo PR
merges to verify the change landed before the 7-day measurement starts.

## Filing

`python3 scripts/file-main-cancel.py` prints the issues (dry run, no
network). `python3 scripts/file-main-cancel.py --apply` (optional
`--repos a,b`) files them, skipping repos that already have an open
issue with the same title. Needs a `gh` login that can open issues in
tuna-os repos.

## Common acceptance criteria (copy into each issue)

- No gate dropped: same jobs run on PRs and on the latest main commit.
- 7-day before/after of job-min/day, jobs/run, peak concurrent slots,
  wall critical path and failure rate.
- Nothing that publishes, releases, deploys or pushes images is
  cancelled on main.

## 1. tuna-os/spindle

**Title:** ci(concurrency): cancel superseded main runs of ci and compliance

- Files: `.github/workflows/ci.yml`, `.github/workflows/compliance.yml`
  (confirm names).
- Today: cancel is PR-only. Stated superseded cost 42-47 job-min
  (unverified).
- Change: `concurrency: {group: "${{ github.workflow }}-${{ github.ref }}", cancel-in-progress: true}`.
- Publishes? Believed no (verification only); confirm. If any job
  publishes, keep PR-only for that workflow.
- Acceptance: common criteria above.

## 2. tuna-os/tuna-mail

**Title:** ci(concurrency): cancel superseded main runs of build-android and quality

- Files: the build-android and quality workflows under
  `.github/workflows/` (currently main-exempt).
- Stated superseded cost 89/76 job-min (unverified).
- Change: remove the main exemption; use
  `cancel-in-progress: true` with group
  `${{ github.workflow }}-${{ github.ref }}`.
- Publishes? **Unsure**: build-android may upload APK artifacts or
  releases. Check first; if it publishes, keep
  `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`
  for it and change only `quality`.
- Acceptance: common criteria above.

## 3. tuna-os/hive

**Title:** ci(docker): dedupe push-vs-PR runs and cancel superseded runs

- File: the docker workflow in `.github/workflows/`.
- Today: `cancel-in-progress: false`, `push: branches: ['**']` plus
  `pull_request`, so one SHA runs twice.
- Change: `push: branches: [main]`; group
  `${{ github.workflow }}-${{ github.ref }}`.
- Publishes? **Unsure**: a docker workflow likely pushes images. If it
  does, use `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`
  (still fixing the trigger dedupe); only a build-only (no push) job
  may use `true`.
- Superseded figure: none quoted in #28 beyond the push+PR double run.
- Acceptance: common criteria above, plus one run per SHA.

## 4. tuna-os/gtk-office-suite (gtk)

**Title:** ci(concurrency): cancel superseded main gui-tests; drop event_name from render-parity group

- Files: gui-tests and render-parity workflows.
- Today: gui-tests cancel is PR-only; render-parity group includes
  `github.event_name`, so push and PR runs never cancel each other.
- Change: gui-tests `cancel-in-progress: true`; render-parity group
  `${{ github.workflow }}-${{ github.ref }}` with `cancel-in-progress: true`.
- Publishes? Believed no; confirm (render-parity artifacts consumed
  by later jobs in the same run are fine, cross-run consumers are not).
- Acceptance: common criteria above.
