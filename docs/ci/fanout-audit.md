---
sidebar_position: 16
title: "Job fan-out audit (issue #6)"
---

Dated 2026-12-20. Docs-only slice of tuna-os/ci#6. Strategy and rules:
[job-fanout.md](https://github.com/tuna-os/ci/blob/main/docs/job-fanout.md). Current status: [../STATUS.md](https://github.com/tuna-os/ci/blob/main/STATUS.md).

Numbers in the original audit below are **quoted from files in this repo**
and were **not re-measured here**. The dated slot-budget results are from
the linked GitHub Actions run. Blank or "gap" cells mean no figure is
recorded; nothing is estimated to fill them. The hosted cap is now 180
concurrent jobs (STATUS.md; it was 60 when the issue was filed).

## Methodology

- Sources: [self-hosted-bang-for-buck.md](https://github.com/tuna-os/ci/blob/main/docs/self-hosted-bang-for-buck.md)
  (gh API sample, 2026-12-17, recent completed runs; "What the data
  says" table), [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md) (baseline 2026-12-10..17;
  per-job baseline; serialization audit 2026-12-20),
  [sharding-candidates.md](https://github.com/tuna-os/ci/blob/main/docs/sharding-candidates.md) (ci#25 scan,
  2026-12-18), [evidence.md](https://github.com/tuna-os/ci/blob/main/docs/evidence.md), and the maintainer's
  2026-12-17 comment on #6 (tuna-desktop `ci` 37 jobs/run, 15-22
  job-min, ~70m median wall; installer 144-149m wall, 32-44 job-min).
- Derived column **avg slots** = job-min / wall-min for the same row.
  It is arithmetic on the quoted ranges, so a range, not a measurement.
  Low avg slots with long wall means the run is waiting or serial, not
  using slots.
- **Setup fraction** = job start to first workflow step / job duration.
  `scripts/slot-budget.py` now records the first real step, its start
  delay, duration, and per-job fraction in `--dump-jobs` JSONL, and reports
  p50 setup timing by workflow. GitHub's generated `Set up job`,
  `Complete job`, and `Post ...` steps are excluded. The Markdown, JSON,
  and job-detail reports are uploaded as the `slot-budget` artifact on each
  run and retained for 90 days. The run date and Actions run ID identify the
  detailed setup-timing artifact.
- Headline figures are also published as run annotations: per-repo jobs/run
  and hosted runner-minutes, setup timing, and the sampled repositories'
  concurrency (cap, peak and its time, time-weighted p95, headroom) with the
  read-error count. They are readable without authentication through the public
  [check-runs annotations API](https://docs.github.com/en/rest/checks/runs#list-check-run-annotations).
- Successful slot-budget run 50864258816 (2026-12-21) published setup-timing
  and per-repo jobs/run values as public annotations. Its report was partial
  and truncated; use the dated values below and do not estimate the
  truncated installer E2E setup fraction.
- Per-repo jobs/run median and p90, plus the available per-workflow results,
  from the 2026-12-21 slot-budget run are recorded below. The gtk-office-suite,
  spindle, and tunaos-packages figures in the audit table are repo aggregates,
  not workflow-level results. Every repo was capped at its latest 200 runs,
  so these figures are partial.
- In the workflow audit, `path_filterable=True` means the workflow already
  declares `paths` or `paths-ignore` under `on:`; it does not mean a filter
  is recommended or that the current filter covers every relevant file.

Commands to fill the remaining setup-timing and jobs/run gaps (read-only,
need `gh`):

```sh
scripts/measure.py --repos tuna-desktop,installer,tunaOS,spindle,escape-hatch,gtk-office-suite,tunaos-packages,Tavern --days 7 --out measure-summary.json
scripts/slot-budget.py --org tuna-os --days 7 --max-runs-per-repo 300 --budget-minutes 70 --out-md slot-budget.md --out-json slot-budget.json --dump-jobs slot-budget-jobs.jsonl   # jobs/run p50/p90 and setup timing
scripts/workflow-audit.py --dir CHECKOUT --main-cancel   # offline, one checkout
```

The timing fixture is checked offline with
`python3 -m pytest tests/test_slot_budget.py -q`; the workflow-audit fixture
is checked with `python3 -m pytest tests/test_workflow_audit.py -q`.
`ci-measure.yml` already runs `measure.py` weekly.

## Audit table (2026-12-20)

| Workflow | Event | Wall | Jobs/run (sample) | Job-min/run | Max job | Avg slots | Setup fraction | Red flags (job-fanout.md) | Source |
|---|---|---|---|---|---|---|---|---|---|
| tuna-desktop `ci` | PR | ~70m median (7-day: median 45m, p90 128m) | 37 | 15-22 | 15m | ~0.2-0.3 | p50 setup fraction 0.004 (2264 jobs, p50 time-to-first-step 0.1 min / job p50 10.9 min; 2026-12-21, partial) | jobs/run >20; mean job under 1 min (15-22 min over 37 jobs), so mostly micro-jobs | bang-for-buck; measurement.md baseline; #6 comment; slot-budget run 50864258816 |
| installer E2E/Flatpak | PR | 144-149m | 12-16 | 32-44 | 7-9m | ~0.2-0.3 | gap (annotation truncated in run 50864258816) | median-size job &lt;10m; wall is "mostly queue wait" | bang-for-buck; #6 comment; slot-budget run 50864258816 |
| tunaOS Build Icefish | PR | 53-89m | 16 | 308-338 | 43-48m | ~3.5-6.4 | p50 setup fraction 0.0 (84 jobs, p50 time-to-first-step 0.0 min / job p50 43.65 min; 2026-12-21, partial) | none: real builds, build-bound | bang-for-buck; slot-budget run 50864258816 |
| escape-hatch E2E Migration | schedule | 63m | 24 | 690 | 60m | ~11 | p50 setup fraction 0.002 (24 jobs, p50 time-to-first-step 0.05 min / job p50 20.65 min; 2026-12-21, partial) | jobs/run >20; VM tests | bang-for-buck; slot-budget run 50864258816 |
| escape-hatch E2E nightly | dispatch | 61m median | 2 | 50-96 | 45-87m | ~0.8-1.6 | p50 setup fraction 0.009 (2 jobs, p50 time-to-first-step 0.1 min / job p50 28.7 min; 2026-12-21, partial) | none (single long job) | bang-for-buck; sharding-candidates.md; slot-budget run 50864258816 |
| tuna-mail Build-Android | push/PR | 64-122m | 8 | 78-144 | 15-32m | ~0.6-2.3 | p50 setup fraction 0.0 (307 jobs, p50 time-to-first-step 0.0 min / job p50 10.9 min; 2026-12-21, partial) | none | bang-for-buck; slot-budget run 50864258816 |
| gtk-office-suite | PR | 6-13m median | repo aggregate: median 3 / p90 11 (2026-12-21, partial) | gap | gap | gap | CI: p50 setup fraction 0.0 (196 jobs, p50 time-to-first-step 0.0 min / job p50 1.2 min; 2026-12-21, partial) | "small; fan-out issue" (unquantified) | bang-for-buck; slot-budget run 50813059982; slot-budget run 50864258816 |
| spindle CI / compliance | PR | 18-21m median | repo aggregate: median 2 / p90 16 (2026-12-21, partial) | gap (compliance: 143 job-min/day) | gap | gap | CI: p50 setup fraction 0.0 (662 jobs, p50 time-to-first-step 0.0 min / job p50 3.75 min; 2026-12-21, partial); Matrix compliance: p50 setup fraction 0.013 (451 jobs, p50 time-to-first-step 0.1 min / job p50 4.7 min; 2026-12-21, partial) | none recorded | bang-for-buck; measurement.md (#29); slot-budget run 50813059982; slot-budget run 50864258816 |
| tunaos-packages Package Factory | schedule | ~633m | repo aggregate: median 3 / p90 12 (2026-12-21, partial) | gap | gap | gap | push: p50 setup fraction 0.032 (707 jobs, p50 time-to-first-step 0.1 min / job p50 2.8 min; 2026-12-21, partial); pull_request: p50 setup fraction 0.032 (281 jobs, p50 time-to-first-step 0.1 min / job p50 1.0 min; 2026-12-21, partial) | none recorded; already parallel | bang-for-buck; sharding-candidates.md; slot-budget run 50813059982; slot-budget run 50864258816 |
| Tavern | - | gap | repo aggregate: median 1.0 / p90 3 (2026-12-21, partial) | gap | gap | gap | Tests: p50 setup fraction 0.0 (145 jobs, p50 time-to-first-step 0.0 min / job p50 0.8 min; 2026-12-21, partial); Flatpak CI: p50 setup fraction 0.0 (49 jobs, p50 time-to-first-step 0.0 min / job p50 1.2 min; 2026-12-21, partial) | no per-workflow data in repo (repo total ~630 wall-min/week) | measurement.md baseline; slot-budget run 50864258816 |
| escape-hatch PR | PR | gap | workflow: median 47.0 / p90 49 (2026-12-21, partial) | gap | gap | gap | p50 setup fraction 0.0 (665 jobs, p50 time-to-first-step 0.0 min / job p50 0.6 min; 2026-12-21, partial) | gap | slot-budget run 50813059982; slot-budget run 50864258816 |

## Slot-budget results 2026-12-21 (run 50813059982)

Source: [successful slot-budget.yml run 50813059982](https://github.com/tuna-os/ci/actions/runs/50813059982).
Each repo was capped at its latest 200 runs; all repo-level figures below
are partial. Per-workflow results are drawn from those same capped repo
samples.

| Repository | Runs | Jobs | Jobs/run median | Jobs/run p90 | Hosted runner-min |
|---|---:|---:|---:|---:|---:|
| escape-hatch | 200 | 2200 | 1.0 | 47 | 2521.9 |
| gtk-office-suite | 200 | 921 | 3.0 | 11 | 4191.3 |
| installer | 200 | 971 | 3.0 | 12 | 1269.3 |
| spindle | 200 | 1256 | 2.0 | 16 | 3966.5 |
| tuna-desktop | 200 | 4152 | 2.0 | 50 | 18343.4 |
| tuna-mail | 200 | 432 | 1.0 | 6 | 2646.7 |
| tunaOS | 200 | 2988 | 2.0 | 16 | 8351.6 |
| tunaos-packages | 200 | 1899 | 3.0 | 12 | 3391.7 |

| Workflow | Runs | Jobs | Jobs/run median | Jobs/run p90 | Hosted runner-min |
|---|---:|---:|---:|---:|---:|
| escape-hatch/PR | 40 | 1821 | 47.0 | 49 | 1008.3 |
| escape-hatch/E2E Migration Tests | 1 | 24 | 24 | 24 | 522.1 |
| escape-hatch/E2E nightly | 1 | 2 | 2 | 2 | 57.4 |
| escape-hatch/CI | 10 | 102 | 10.0 | 10 | 113.1 |

Org-wide hosted concurrency: cap 180; peak 179 at
`2026-12-21T03:49:15Z`; time-weighted p95 84.

Setup-fraction results from the later run are recorded above; the dated
output is in the `slot-budget` artifact of each run (90-day retention).
Tavern was not included in this run; its jobs/run is recorded in the later
slot-budget run below.

## Slot-budget results 2026-12-21 (run 50864258816)

Source: [successful slot-budget.yml run 50864258816](https://github.com/tuna-os/ci/actions/runs/50864258816).
Each repo was capped at its latest 300 runs. This run was partial and
truncated; setup fractions are p50 of the per-job fraction.

| Repository | Runs | Jobs/run median | Jobs/run p90 |
|---|---:|---:|---:|
| Tavern | 300 | 1.0 | 3 |
| escape-hatch | 300 | 1.0 | 42 |
| gtk-office-suite | 300 | 3.0 | 10 |
| installer | 300 | 3.0 | 10 |
| spindle | 300 | 2.0 | 16 |
| tuna-desktop | 300 | 2.0 | 50 |
| tuna-mail | 300 | 1.0 | 6 |
| tunaOS | 300 | 2.0 | 7 |
| tunaos-packages | 300 | 4.0 | 10 |

Repo-level context (wall-min/week, baseline 2026-12-10..17, run wall
time, not job-minutes): tuna-desktop ~16,147, tunaos-packages ~9,331,
tuna-mail ~7,091, escape-hatch ~5,584, gtk-office-suite ~3,657, spindle
~3,206, tunaOS ~2,473, Tavern ~630. tunaOS 7-day runner-minutes
(2026-12-14..20): Build Icefish 2320.6, Build Bonito 1155.4, Attest SBOMs
605.0, Build Marlin 333.7. Matrix workflows with `max-parallel` today:
tunaOS 6 (values 1, 4, 6, 8, 25), tuna-mail 1 (1), escape-hatch 2 (3, 8),
tunaos-packages 6 (1, 8); tuna-desktop, installer, spindle and
gtk-office-suite none (measurement.md serialization audit, 2026-12-20).

## Workflow audit 2026-12-21

Offline `workflow-audit.py --dir CHECKOUT --main-cancel` against anonymous
shallow clones of each repository's default branch. Each source records the
clone's HEAD at audit time. Each table includes all workflows with a matrix
or `on.paths`/`paths-ignore`; its source line gives the total, listed, and
omitted counts. Omitted workflows have no matrix and `path_filterable=False`.
Matrix size is the script's static base product; `dynamic` means its input
could not be counted statically, `include-only` marks an include-row count,
and `unset` means no explicit `max-parallel`. Missing `fail-fast` uses
GitHub's default (`true`). Path-filterable records whether `on:` declares
`paths` or `paths-ignore`.

### tuna-desktop

Source: `tuna-desktop@9378735`, `workflow-audit.py --dir`. 23 workflows total;
6 listed; 17 omitted (no matrix, `path_filterable=False`).

| Workflow | Matrix job(s): size / max-parallel / fail-fast | Path filterable |
|---|---|---|
| `ci-image.yml` | — | true |
| `ci.yml` | journey-shard: 5 / unset / `${{ github.event_name == 'pull_request' }}`; gtk-shell-shard: 5 / unset / `${{ github.event_name == 'pull_request' }}`; core-apps-leg: 5 / unset / `${{ github.event_name == 'pull_request' }}` | false |
| `fuzz.yml` | decoder: 3 / unset / false | false |
| `measured-coverage.yml` | — | true |
| `visual-capture.yml` | capture: 14 / unset / false | false |
| `vm-release.yml` | native: 4 include-only / unset / false | false |

### installer

Source: `installer@dff0425`, `workflow-audit.py --dir`. 32 workflows total;
17 listed; 15 omitted (no matrix, `path_filterable=False`).

| Workflow | Matrix job(s): size / max-parallel / fail-fast | Path filterable |
|---|---|---|
| `actionlint.yml` | — | true |
| `actions-security.yml` | — | true |
| `browser-walkthrough.yml` | walk: 3 / unset / false | true |
| `cargo-test-cosmic.yml` | — | true |
| `ci-niri.yml` | — | true |
| `e2e.yml` | install: 6 / unset / false | false |
| `nightly.yml` | go-tests: 2 / unset / false; python-unit: 2 / unset / false; python-ui: 2 / unset / false; python-integration: 2 / unset / false | true |
| `publish-oci.yml` | build-oci: dynamic / unset / false | false |
| `sbom.yml` | sbom: 6 / unset / false | true |
| `screenshots-cosmic.yml` | — | true |
| `screenshots-gnome.yml` | — | true |
| `screenshots-kde.yml` | — | true |
| `screenshots-niri.yml` | — | true |
| `screenshots-pantheon.yml` | — | true |
| `screenshots-xfce.yml` | — | true |
| `wasm-cosmic.yml` | — | true |
| `wasm-kde.yml` | — | true |

### tunaOS

Source: `tunaOS@4b29764`, `workflow-audit.py --dir`. 95 workflows total;
30 listed; 65 omitted (no matrix, `path_filterable=False`).

| Workflow | Matrix job(s): size / max-parallel / fail-fast | Path filterable |
|---|---|---|
| `asahi-hw-nightly.yml` | sweep: 2 / unset / false | false |
| `bootc-lifecycle.yml` | installed-lifecycle: 2 / unset / false | false |
| `build-archlinuxarm-base.yml` | — | true |
| `build-flavor.yml` | build: 11 / unset / false | false |
| `build-icefish.yml` | packages: 4 / unset / false; build: dynamic / unset / false; boot-loop: dynamic / unset / false | true |
| `build-snapper.yml` | gate: dynamic / unset / false; publish: dynamic / unset / false | true |
| `build-toolchain.yml` | toolchain: 4 / unset / false | true |
| `check-download-checksums.yml` | — | true |
| `corral-boot-gate.yml` | gate: 2 include-only / unset / false | true |
| `gdm-paint-benchmark.yml` | benchmark: 4 include-only / unset / false | false |
| `generate-changelog-release.yml` | generate-release: dynamic / unset / false | false |
| `image-installer.yml` | — | true |
| `installer-fisherman-pins.yml` | — | true |
| `installer-screenshots.yml` | walkthrough: 2 include-only / unset / false | false |
| `iso-e2e.yml` | — | true |
| `just-fix.yml` | — | true |
| `live-iso-bootc.yml` | — | true |
| `matrix-status.yml` | — | true |
| `nvidia-sync.yml` | — | true |
| `pages.yml` | — | true |
| `post-build-luks-e2e.yml` | install-e2e: dynamic / unset / false | false |
| `qualify-image-packages.yml` | qualify: dynamic / unset / false | false |
| `reusable-build-image.yml` | build_push: dynamic include-only / unset / false | false |
| `ste.yml` | — | true |
| `test.yml` | bootc-candidate-compile: 2 / 1 / false | false |
| `tuna-pr-images.yml` | tuna_pr_images: dynamic / unset / false; canary_cells: 5 include-only / unset / false | true |
| `validate-renovate.yaml` | — | true |
| `verify-asahi.yml` | sweep: 5 / unset / false | false |
| `weekly-desktop-screenshots.yml` | screenshot: 25 / unset / false | false |
| `weekly-qcow2-screenshots.yml` | screenshot: 16 include-only / unset / false | false |

### spindle

Source: `spindle@2fe5039`, `workflow-audit.py --dir`. 15 workflows total;
8 listed; 7 omitted (no matrix, `path_filterable=False`).

| Workflow | Matrix job(s): size / max-parallel / fail-fast | Path filterable |
|---|---|---|
| `actions-security.yml` | — | true |
| `ci.yml` | rust-test-shard: 3 / unset / false | false |
| `compliance.yml` | complement-shard: dynamic / unset / false; element-call-e2e: dynamic / unset / false; element-call-synapse-peer: dynamic / unset / false | false |
| `performance.yml` | — | true |
| `rehearsal-image.yml` | image: 2 include-only / unset / default true | false |
| `release-readiness.yml` | — | true |
| `release.yml` | binaries: 2 include-only / unset / default true; image: 2 include-only / unset / default true; packages: 2 include-only / unset / false | false |
| `targeted-sitting.yml` | — | true |

### escape-hatch

Source: `escape-hatch@8be1c14`, `workflow-audit.py --dir`. 62 workflows total;
25 listed; 37 omitted (no matrix, `path_filterable=False`).

| Workflow | Matrix job(s): size / max-parallel / fail-fast | Path filterable |
|---|---|---|
| `actionlint.yml` | — | true |
| `bootc-migrate-catalog.yml` | — | true |
| `bootc-migrate-ci.yml` | — | true |
| `bootc-migrate-e2e-tests.yml` | e2e: dynamic / unset / false | false |
| `bootc-migrate-release.yml` | build: 3 include-only / unset / false | true |
| `catalog-intake.yml` | candidate: dynamic / unset / false | false |
| `catalog.yml` | — | true |
| `govulncheck.yml` | govulncheck: 4 include-only / unset / false | true |
| `helper.yml` | test: 3 / unset / false; cross: 5 include-only / unset / false; engine-smoke: 3 / unset / false | true |
| `iso-builder-ci.yml` | full-gpu-build: dynamic / unset / false; full-matrix: dynamic / 3 / false | true |
| `iso-builder-strict-reuse.yml` | strict-reuse: dynamic / unset / false | false |
| `linux.yml` | flatpak: 2 include-only / unset / false; verify: 2 include-only / unset / false | true |
| `macos-bootsahi-app-build.yml` | — | true |
| `macos-bootstrap-x86_64.yml` | — | true |
| `macos-build-bootstrap-image.yml` | — | true |
| `macos-move.yml` | profile: 2 include-only / unset / false; rehearsal: 2 / unset / false; import: 2 / unset / false | true |
| `macos-selftest.yml` | — | true |
| `scripts.yml` | — | true |
| `windows-bitlocker-fixture-controls.yml` | — | true |
| `windows-ci.yml` | — | true |
| `windows-e2e-matrix.yml` | — | true |
| `windows-native-rpc-capabilities.yml` | — | true |
| `windows-pages.yml` | — | true |
| `windows-release.yml` | — | true |
| `windows-winui-preview.yml` | core: 1 / unset / default true; preview-packaging: dynamic / unset / false | false |

### gtk-office-suite

Source: `gtk-office-suite@bf82bd6`, `workflow-audit.py --dir`. 36 workflows total;
20 listed; 16 omitted (no matrix, `path_filterable=False`).

| Workflow | Matrix job(s): size / max-parallel / fail-fast | Path filterable |
|---|---|---|
| `actions-security.yml` | — | true |
| `app-autorelease.yml` | release: 2 include-only / unset / false | false |
| `ci.yml` | flatpak: 3 / unset / default true | false |
| `collab-apps.yml` | — | true |
| `collab-letters-gui.yml` | — | true |
| `collab-spike.yml` | interop: 10 include-only / unset / false; lease-race: 2 / unset / false; webdav-probe: 2 include-only / unset / false; webdav: 2 include-only / unset / false; streams-tls: 4 include-only / unset / false; streams-tls-measure: 4 include-only / unset / false; q15: 4 include-only / unset / false | true |
| `file-corpus.yml` | corpus: 3 / unset / false | true |
| `gui-container.yml` | — | true |
| `gui-tests.yml` | vlm-audit: 3 / unset / false | false |
| `lifafa-flatpak.yml` | build: 2 include-only / unset / false; publish: 2 / unset / false | false |
| `lifafa.yml` | — | true |
| `mandelbrot.yml` | — | true |
| `nightly.yml` | — | true |
| `office-bench.yml` | bench: 2 include-only / unset / false | false |
| `publish-flatpak.yml` | build: 6 / unset / false; publish: 6 / unset / false | false |
| `release-gate.yml` | reproducible-build: 2 / unset / default true; offline-flatpak: 2 include-only / unset / false | true |
| `release-soak.yml` | soak: dynamic / unset / false | false |
| `render-parity.yml` | lab: dynamic / unset / false; export-lab: dynamic / unset / false; flatpak: 3 / unset / default true; flatpak-prior: 3 / unset / default true | false |
| `render-real.yml` | lab: 3 / unset / false; publish: 3 / unset / false | false |
| `screenshots.yml` | — | true |

### tunaos-packages

Source: `tunaos-packages@893576b`, `workflow-audit.py --dir`. 41 workflows total;
21 listed; 20 omitted (no matrix, `path_filterable=False`).

| Workflow | Matrix job(s): size / max-parallel / fail-fast | Path filterable |
|---|---|---|
| `actionlint.yml` | — | true |
| `alma-recipe-chain-ci.yml` | native: 4 / unset / false | false |
| `build-distributed.yml` | build-base-tools: 7 / unset / false; build-build-tools: 5 / unset / false; build-glib2-bootstrap: 1 / unset / false; build-bootstrap-libs: 4 / unset / false; build-cairo-layer: 1 / unset / false; build-gi-bootstrap: 1 / unset / false; build-glib2-full: 1 / unset / false; build-gi-full: 1 / unset / false; build-core-libraries: 5 / unset / false; build-system-tools: 4 / unset / false; build-gtk-core: 5 / unset / false; build-desktop-foundations: 4 / unset / false; build-parental-controls: 1 / unset / false; build-shell-foundations: 2 / unset / false; build-gnome-shell: 3 / unset / false; build-session-layer: 3 / unset / false; build-post-session: 1 / unset / false | false |
| `build-mock-runner.yml` | — | true |
| `chain-band.yml` | shard: dynamic / unset / false | false |
| `deploy-worker.yml` | — | true |
| `desktop-parity.yml` | — | true |
| `generate-catalog.yml` | — | true |
| `hummingbird-installability.yml` | check: 2 / unset / false | true |
| `lint.yml` | — | true |
| `pages.yml` | — | true |
| `publish-repo-root-files.yml` | — | true |
| `publish-tideforge-debs.yml` | publish: dynamic / 1 / default true | false |
| `reproducibility-verifier.yml` | — | true |
| `seed-tideforge-source-cache.yml` | seed: dynamic / 8 / false | true |
| `tideforge-portable-experiment.yml` | — | true |
| `tiny-dfr-source-inputs.yml` | — | true |
| `upstream-drift.yml` | remeasure: dynamic / unset / false | false |
| `validate-hummingbird-desktops.yml` | — | true |
| `validate-package-factory.yml` | greetd-retirement: 2 include-only / unset / false | true |
| `wolfi-recipes.yml` | — | true |

### Tavern

Source: `Tavern@1f7ce74`, `workflow-audit.py --dir`. 12 workflows total;
1 listed; 11 omitted (no matrix, `path_filterable=False`).

| Workflow | Matrix job(s): size / max-parallel / fail-fast | Path filterable |
|---|---|---|
| `screenshots.yml` | — | true |

Already resolved, not fan-out work: push+PR double runs and concurrency
scoping ([workflow-consolidation.md](https://github.com/tuna-os/ci/blob/main/docs/workflow-consolidation.md) section 4).

## Ranked consolidation list

Rank = slot and queue cost avoided per unit of work. Each item is a
Hive-ready issue to file **in the owning repo**, not an edit from here.

| # | Target | Change | Class | Measurement gate (scripts/measure.py, slot-budget.py) |
|---|---|---|---|---|
| 1 | tuna-desktop `ci` (37 jobs/run) | Collapse micro-jobs into 2-4 sequential-step jobs behind a fast `needs:` gate job; keep GUI session lanes (marlin-vm, desktop-proofs) separate per [slot-budget.md](https://github.com/tuna-os/ci/blob/main/docs/slot-budget.md) | merge small jobs; cheap gate job | jobs/run 37 -> &lt;=4 (+GUI lanes); job-min/run vs 15-22; median wall vs ~70m; queue wait p50/p90 |
| 2 | installer E2E/Flatpak (12-16 jobs, 144-149m wall, 7-9m max job) | Gate first, merge the short jobs into sequential steps; investigate queue wait, since job-min is only 32-44 | merge small jobs; cheap gate job | wall vs 144-149m; job-min vs 32-44; queue wait |
| 3 | escape-hatch E2E Migration (24 jobs, 690 job-min) | `max-parallel: 6` **done** 2026-12-22 (tuna-os/escape-hatch#494); still open: check for near-identical cells | matrix cap | Full matrix: peak slots 38 -> 6; job-min/run 1313.6 -> 1327.8; job-min/cell 29.2 -> 29.5. See [before/after](#escape-hatch-e2e-migration-cap-beforeafter-rank-3) |
| 4 | tuna-desktop `ci`, installer, spindle, gtk-office-suite | Two-tier split: fast `pull_request`, heavy `merge_group` ([job-fanout.md](https://github.com/tuna-os/ci/blob/main/docs/job-fanout.md#merge-queue-use-githubs-tier-the-checks)); tuna-desktop first | path-filter / tiering | PR-tier jobs/run, queue wait; merge-queue wall |
| 5 | tunaOS Build Icefish/Bonito/Marlin (16 jobs, 308-338 job-min) | Explicit `max-parallel` so one run cannot take the pool; no job merging (build-bound) | matrix cap | peak slots from slot-budget.py; job-min unchanged |
| 6 | gtk-office-suite PR | Quantify first (jobs/run, setup fraction missing), then merge lint/unit micro-jobs; path-filter dimensions | data gap, then merge | fill the table row, then before/after |
| 7 | spindle CI / compliance | Compliance schedule change under test in [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md) (#91); Rust gate per ci#25 | existing work | see #91 table |
| 8 | Tavern, tunaos-packages, tuna-mail | Fill data gaps; no consolidation claim without per-job data | data gap | slot-budget.py output |

The fail-fast, matrix size/max-parallel, and path-filterable fields are
recorded in [Workflow audit 2026-12-21](#workflow-audit-2026-12-21), using
offline audits of the cited public-repository checkouts. Matrix sizes report
the base Cartesian product (or include-row count for include-only matrices);
dynamic sizes are marked where the matrix cannot be statically counted.

### escape-hatch E2E Migration cap: before/after (rank 3)

Measured 2026-12-23 from the public Actions jobs API. tuna-os/escape-hatch#494
merged 2026-12-22T16:57:58Z.

| | Audit baseline (before) | Full matrix, before | Full matrix, after |
|---|---:|---:|---:|
| Run | [50027879504](https://github.com/tuna-os/escape-hatch/actions/runs/50027879504) | [51069946214](https://github.com/tuna-os/escape-hatch/actions/runs/51069946214) | [51136437728](https://github.com/tuna-os/escape-hatch/actions/runs/51136437728) |
| Created (UTC), event | 2026-12-17 10:07, schedule | 2026-12-22 13:30, dispatch | 2026-12-22 18:29, dispatch |
| `max-parallel` | none | none | 6 |
| Jobs (cells + `plan`) | 24 (23 + 1) | 46 (45 + 1) | 46 (45 + 1) |
| Peak concurrent slots | 23 | 38 | 6 |
| Job-min/run | 689.7 | 1313.6 | 1327.8 |
| Job-min/cell (without `plan`) | 30.0 | 29.2 | 29.5 |
| Wall, run created to last job end | 63m | 123m | 354m |
| Wait for the `plan` runner | 0.05m | 25.5m | 19.1m |

- **The cap did what it is for.** The two full runs have the same 45 cells,
  so they are the direct comparison: peak slots fell from 38 to 6, and
  job-minutes stayed about the same (+1.1%).
- **The baseline is half the matrix.** Run 50027879504 matches the audit row
  (24 jobs, 690 job-min, 63m wall, 60m longest job). It is an
  alternate-cell nightly: its 23 cells and the 22 cells of the previous
  nightly ([49821843817](https://github.com/tuna-os/escape-hatch/actions/runs/49821843817))
  do not overlap and together are the same 45 cells. So the rise from 690 to
  1327.8 job-min/run is a half set against a full set, not the cap, and not
  matrix growth since that run. The same 23 cells took 689.5 job-min in the
  baseline and 720.4 in the capped run (+4.5%).
- **Cost: wall time.** The full run took 354m against 123m. Without the wait
  for `plan`, first job start to last job end was 335m against 97m.
- **Limits.** One run per column, and cells fail in all three runs (5, 17 and
  15 failed jobs), so small job-minute differences are noise. No capped
  nightly had run when this was measured.

Method: each run's jobs were saved as JSONL in the `--dump-jobs` format and
read with `scripts/slot-budget.py --jobs-file <run-jobs.jsonl>`, which gives
jobs, peak and job-min/run. Job-min/cell leaves out the `plan` job; wall and
wait come from the same job timestamps.

## max-parallel cap policy (proposed defaults)

Derived from the 180 cap and the 15% headroom rule in
[slot-budget.md](https://github.com/tuna-os/ci/blob/main/docs/slot-budget.md) (time-weighted p95 concurrency &lt;= 153).
These are starting values to tune with `slot-budget.py` data, not
measured optima.

1. **Any matrix that can exceed 8 cells sets `max-parallel`.** No
   matrix runs uncapped.
2. **Image-build matrices (tunaOS, tromso, ohio): `max-parallel` &lt;= 8**,
   about 4% of the cap each. Existing values go up to 25
   (measurement.md); lower them unless the owner records a reason.
3. **VM/E2E matrices (escape-hatch Migration, installer): &lt;= 6.**
4. **Test/lint matrices of short cells: do not cap, merge them
   instead** ([job-fanout.md](https://github.com/tuna-os/ci/blob/main/docs/job-fanout.md) rule 1). A cap on cells
   under 5 minutes only lengthens wall time.
5. **Org ceiling.** Summed caps of workflows that can run at once should
   stay under the 153 headroom line. Priority and release image builds
   are not delayed by caps on lint (build-farm.md queue-control rule).
6. **fail-fast: true** on PR matrices; `false` on nightly/soak.
7. Caps are recorded per workflow in the owning repo's issue, with the
   before/after slot-minutes and queue wait.

## Self-hosted migration note per workflow

Trusted work only (fork-PR code never runs on karnataka/bihar;
ephemeral runners only, [../AGENTS.md](https://github.com/tuna-os/ci/blob/main/AGENTS.md)). Bihar has 4
runners, so migrations are small. See
[self-hosted-bang-for-buck.md](https://github.com/tuna-os/ci/blob/main/docs/self-hosted-bang-for-buck.md).

| Workflow | Fan-out to reduce | In-job parallelism to increase | Hosted or self-hosted |
|---|---|---|---|
| tuna-desktop `ci` | 37 micro-jobs into 2-4 | cargo/nextest `-j` inside merged jobs | Stay hosted; merge-queue lane only if measured |
| installer | short jobs into sequential steps; gate first | build/test parallelism inside the job | Stay hosted; E2E/VM on trusted runs is a later candidate |
| tunaOS image builds | cap the matrix, do not merge cells | build `-j`, layer cache, local cache | Best self-hosted candidate (schedule/push); measure GHCR push first |
| escape-hatch Migration / nightly | cap Migration at &lt;=6 | internal parallelism if CPU profile is single-core-bound | Trusted dispatch/schedule, KVM-shaped; after the Android experiment |
| tuna-mail Build-Android | n/a (8 jobs, long legs) | `gradle --parallel`, build cache | Guinea pig on bihar, push lane |
| gtk-office-suite | merge lint/unit micro-jobs once quantified | per-document parallelism inside the job | Stay hosted; display-bound part only per slot-budget.md |
| spindle | none until measured | nextest / cargo test threads | Push lane only; PR lane hosted |
| tunaos-packages | none recorded | n/a | Konflux candidate per bang-for-buck; no fan-out claim |
| Tavern | no data | no data | no data |

## Acceptance status for #6

| Item | Status |
|---|---|
| Audit table with dated data and methodology | Repo-level jobs/run median/p90 recorded above from 2026-12-21 run 50813059982 (latest 200 runs per repo; partial), with the 2026-12-21 run 50864258816 results (latest 300 runs per repo; partial and truncated). Setup fractions and Tavern jobs/run are recorded; installer E2E setup fraction is the only remaining truncated gap. |
| Ranked consolidation list | Done above; matrix sizes, max-parallel, fail-fast, and path-filterable values are recorded in the dated offline workflow audit |
| Hive-ready issues filed in owning repos | **Not done.** Needs access outside this repo; maintainer or follow-up. Rows 1-3 above are the issue content |
| Cap policy recorded | Done above (proposed defaults) |
| Self-hosted migration note per workflow | Done above |
