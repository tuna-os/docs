---
sidebar_position: 37
title: "Job timeout policy (issue #30)"
---

## Decisions (maintainer decision, 2026-12-19)

- Every job that does not call a reusable workflow via `uses:` must set
  job-level `timeout-minutes`. Reusable callers are exempt.
- A cap is about 1.5x that job's p95 duration over the last 30 days,
  rounded up to 5 minutes.
- When p95 is not known yet, use 60 as a provisional cap.
- A cap above 60 needs a one-line comment in the workflow giving its
  p95 source.
- Enforcement: each repo runs
  `python3 scripts/timeout-audit.py --dir <checkout> --check` in its
  own CI (use `--max` for repos with justified long jobs). Start
  report-only (no `--check`) for 7 days, then switch to `--check`.

Figures below are quoted from #30 and are **unverified**. Workflow
files are in other repos and are not editable from this repo; file
each body below in its repo. Baseline: the timeout section of
[measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md).

## Measurement procedure

Before/after over at least 7 days of job-min/day, jobs/run, peak
concurrent slots, wall critical path and failure rate, recorded in
[measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md). Issue #30 stays open until the repos
are done and measured.

## Common acceptance criteria (copy into each issue)

- No job or gate removed.
- Caps only added or lowered, with p95 evidence.
- 7-day before/after (see Measurement procedure).

## 1. tuna-os/installer (image-installer)

**Title:** ci(timeout): add job timeouts and lower image-installer cap

- Today: explicit timeout 17/74 jobs (unverified). image-installer cap
  272 min vs max seen 77 (unverified).
- Change: add `timeout-minutes` to the 57 uncapped jobs; lower
  image-installer to about 1.5x p95 (about 115 if 77 is the p95; confirm).
- Confirm job names and p95 before setting any cap.
- Acceptance: common criteria above.

## 2. tuna-os/tunaos-packages

**Title:** ci(timeout): add job timeouts and lower the packages cap

- Today: explicit timeout 32/136 jobs (unverified). Packages cap 360
  min, hit in practice (unverified).
- Change: add `timeout-minutes` to the 104 uncapped jobs. For the
  360-min job, take p95 from recent runs first; a job hitting its cap
  may need a justified `--max` and comment rather than a lower cap.
- Confirm job names and p95 before setting a cap.
- Acceptance: common criteria above.

## 3. tuna-os/tunaOS

**Title:** ci(timeout): add missing job timeouts

- Today: explicit timeout 71/175 jobs (unverified).
- Change: add `timeout-minutes` to the 104 uncapped jobs (60 until p95
  is known).
- Confirm job names and p95 before setting a cap.
- Acceptance: common criteria above.

## 4. tuna-os/escape-hatch

**Title:** ci(timeout): add job timeouts and lower Windows caps

- Today: explicit timeout 83/163 jobs (unverified). Windows jobs capped
  280 and 330 min (unverified).
- Change: add `timeout-minutes` to the 80 uncapped jobs; lower the
  Windows caps to about 1.5x p95.
- Confirm job names and p95 before setting a cap.
- Acceptance: common criteria above.

## 5. tuna-os/gtk-office-suite

**Title:** ci(timeout): add job timeouts and lower collab/gui-stress caps

- Today: explicit timeout 77/125 jobs (unverified). collab and
  gui-stress capped 300 min (unverified).
- Change: add `timeout-minutes` to the 48 uncapped jobs; lower
  collab/gui-stress to about 1.5x p95.
- Confirm job names and p95 before setting a cap.
- Acceptance: common criteria above.

## 6. tuna-os/spindle

**Title:** ci(timeout): lower bench caps

- Today: bench jobs capped 300 and 360 min (unverified). Coverage not
  stated in #30.
- Change: lower bench caps to about 1.5x p95; add missing caps found by
  the audit.
- Confirm job names and p95 before setting a cap.
- Acceptance: common criteria above.

## 7. tuna-os/tuna-mail

**Title:** ci(timeout): cap CodeQL job

- Today: CodeQL job has no timeout; it runs about 49 min (unverified).
- Change: set `timeout-minutes: 75` (about 1.5x 49, rounded up to 5);
  add comment citing the p95 source.
- Confirm job name and p95 before setting the cap.
- Acceptance: common criteria above.
