---
sidebar_position: 9
title: "CI setup tax (#577)"
---

Disk reclaim is about 48% of the `e2e.yml` job-minutes and the Flatpak container pull about 56% of the Flatpak jobs. This page holds the tools in the repo and the wiring a maintainer applies in `.github/workflows/`.

## Take the baseline (at least 7 days, before and after)

Dispatch `ci-setup-tax.yml` (Actions tab, or `gh workflow run ci-setup-tax.yml`). It is read-only (`actions: read`, `contents: read`), runs only by hand, and collects the job records of the window before and the window after the cutover, per workflow, then runs `job_minutes.py` on each. The text tables land in the run summary; the JSON and the raw job files are the `ci-setup-tax` artifact (30 days).

Inputs: `cutover` (default `2026-12-19T09:19:26Z`, when #584 merged), `days` (default `7`), `workflows` (default `e2e.yml flatpak.yml flatpak-frontends.yml`), `steps` (default `free disk|Initialize containers`). The before window is `[cutover - days, cutover)`, the after window `[cutover, cutover + days]`, so the after window closes 7 days after the cutover (2026-12-26 with the defaults); dispatch it after that.

Fallback, by hand:

```bash
mkdir -p /tmp/jobs-before
for id in $(gh run list -R tuna-os/installer --workflow e2e.yml --created ">=$(date -d '7 days ago' +%F)" \
            --limit 200 --json databaseId -q '.[].databaseId'); do
  gh api "repos/tuna-os/installer/actions/runs/$id/jobs" --paginate > "/tmp/jobs-before/$id.json"
done
python3 shared/ci/job_minutes.py /tmp/jobs-before
```

Repeat for each workflow that matters (`flatpak.yml`, the per-frontend checks) and again, into `/tmp/jobs-after`, after the change has run for 7 days. Compare per workflow: job-minutes per day, jobs per run, peak concurrent jobs, the critical path per run, failure rate, and the `steps` column (minutes in steps matching `free disk|Initialize containers`; change it with `--steps REGEX`). `--json` prints the same numbers for a diff.

## Results, 2026-12-26 (run 51931702778)

Source: `ci-setup-tax.yml` run 51931702778, cutover `2026-12-19T09:19:26Z`, 7 days each side: before `2026-12-12T09:19:26Z` to the cutover, after the cutover to `2026-12-26T09:19:26Z`. Each cell is before → after. Both windows have runs for all three workflows.

| Measure | `e2e.yml` | `flatpak.yml` | `flatpak-frontends.yml` |
|---|---|---|---|
| Runs in the window | 67 → 278 | 67 → 280 | 68 → 295 |
| Job-minutes per day | 393.5 → 1097.4 | 84.8 → 340.3 | 138.2 → 610.2 |
| Job-minutes per run | 41.1 → 27.6 | 8.9 → 8.5 | 14.2 → 14.5 |
| Jobs per run | 11.31 → 12.04 | 4.00 → 4.20 | 5.00 → 4.48 |
| Peak concurrent jobs | 12 → 31 | 6 → 17 | 10 → 19 |
| Critical path per run, mean (min) | 34.2 → 26.1 | 19.7 → 19.8 | 21.7 → 20.1 |
| Critical path per run, max (min) | 211.3 → 149.1 | 148.7 → 175.6 | 237.5 → 135.5 |
| Failure rate, cancelled counted | 2.4% → 3.6% | 2.6% → 4.5% | 6.5% → 9.6% |
| Failure rate, cancelled jobs left out | 0.27% → 0.52% | 0.38% → 0.35% | 0.00% → 1.16% |
| Free-disk step, total minutes | 1257.8 → 3.6 | no such step | no such step |
| `Initialize containers`, total minutes | 6.6 → 26.4 | 314.4 → 1227.0 | 215.3 → 770.3 |
| `Initialize containers`, minutes per run | 0.10 → 0.09 | 4.69 → 4.38 | 3.17 → 2.61 |

**Free disk:** the median per e2e install cell went from 3.48 min (the issue measured 3.42) to 0 s; no after-window step took more than 1 s. The job records hold no logs, but such a time indicates that `free_disk.sh` found 30 GB already free and removed nothing. The step that installs and boots the recipe kept about the same median (1.6 → 1.65 min).

**Disk failures:** the free-disk step failed in no after-window job, and no job failed in the install-and-boot step. The two failed install cells stopped at `log in to GHCR` and at the VM tooling install. Other e2e jobs, which do not run `free_disk.sh`, have failures in steps such as `prepare the backend, shim and loop disk`; the records give step conclusions only, so they cannot show a cause.

**What got worse:**

- Job-minutes per day rose 2.8 to 4.4 times, because there were about 4.1 to 4.3 times as many runs. Only `e2e.yml` shows a clear fall per run.
- The `e2e.yml` failure rate without cancelled jobs about doubled (2 of 742 → 17 of 3244). Seven of the 17 are `E2E (kde)` failing in `Initialize containers`, and six come from one run (50547616873).
- `flatpak-frontends.yml` went from 0 of 318 to 14 of 1208: five in one run (50547616812), six in the KDE x86_64 `flatpak-builder` step, three in the Pantheon startup smoke test or its install.
- `Initialize containers` is still about half of the `flatpak.yml` job-minutes (53% → 52%). Nothing in this change aimed at it.

**What limits the comparison:**

- Run volume and daily spread differ a lot between the windows; 24 and 25 December are very quiet in the after window.
- The job sets differ: path gating and gate jobs arrived around the cutover, and some `flatpak-frontends.yml` job names changed. Skipped jobs are left out.
- The after window has re-run attempts (up to 3); the records keep one attempt per job, and a re-run can stretch a critical path.
- Peak concurrency is per workflow, not for the repository or the organization.

## Caps for the remaining PR workflows, 2026-12-26 (run 51944757998, #608)

Source: the `ci-setup-tax` artifact of run 51944757998: `python-test.yml`, `go-test.yml`, `actions-security.yml` and `recipe-compliance.yml`, 7 days each side of the cutover. Job records start between 2026-12-13 and 2026-12-19 (before) and between 2026-12-19 and 2026-12-25 (after).

New cap: the largest of `ceil(1.5 x p95)` (nearest rank, successful jobs in the after window), `ceil(1.2 x longest successful run in either window)` and 10, rounded up to a multiple of 5. The before window counts for the longest run because it lies within the policy's 30 days. A job keeps its cap when it has fewer than 5 successful samples in the after window or the result is higher than the cap. Samples and p95 are from the after window. Minutes.

| Workflow | Job | Samples | p95 | Longest, after | Longest, before | Old cap | New cap |
|---|---|---|---|---|---|---|---|
| `python-test.yml` | `changes` | 211 | 0.25 | 0.32 | 0.33 | 15 | 10 |
| `python-test.yml` | `contracts` | 210 | 0.27 | 0.37 | 0.32 | 15 | 10 |
| `python-test.yml` | `unit` | 179 | 2.10 | 2.25 | 1.98 | 15 | 10 |
| `python-test.yml` | `unit-docs-skip` | 1 | 0.23 | 0.23 | 0.08 | 15 | 15 (too few samples) |
| `python-test.yml` | `ui` | 202 | 3.70 | 26.85 | 8.40 | 30 | 30 (result 35) |
| `python-test.yml` | `ui-docs-skip` | 1 | 0.03 | 0.03 | 0.05 | 15 | 15 (too few samples) |
| `go-test.yml` | `test` | 212 | 2.92 | 3.02 | 3.50 | 30 | 10 |
| `actions-security.yml` | `lockfile` | 168 | 0.38 | 0.90 | 1.00 | 15 | 10 |
| `actions-security.yml` | `zizmor` | 168 | 0.27 | 0.37 | 0.33 | 15 | 10 |
| `recipe-compliance.yml` | `gnome` | 209 | 0.55 | 0.60 | 0.73 | 15 | 10 |
| `recipe-compliance.yml` | `xfce` | 209 | 0.90 | 2.13 | 10.75 | 15 | 15 |
| `recipe-compliance.yml` | `pantheon` | 209 | 0.97 | 5.52 | 1.57 | 15 | 10 |
| `recipe-compliance.yml` | `kde` | 202 | 2.82 | 26.17 | 13.17 | 30 | 30 (result 35) |
| `recipe-compliance.yml` | `cosmic` | 209 | 2.60 | 5.50 | 9.13 | 45 | 15 |
| `recipe-compliance.yml` | `niri` | 209 | 0.48 | 0.63 | 0.77 | 15 | 10 |
| `recipe-compliance.yml` | `gate` | 202 | 0.08 | 0.10 | 0.12 | 15 | 10 |

The docs-skip jobs share a `name:` with `unit` and `ui`, so they are told apart by their steps. `xfce` and `cosmic` are at 15, not 10, because of their longest successful runs in the before window (10.75 and 9.13 min).

Before → after, per workflow:

| Measure | `python-test.yml` | `go-test.yml` | `actions-security.yml` | `recipe-compliance.yml` |
|---|---|---|---|---|
| Runs in the window | 67 → 216 | 67 → 220 | 54 → 173 | 68 → 214 |
| Job-minutes per day | 46.1 → 193.1 | 24.4 → 96.3 | 5.3 → 11.0 | 52.4 → 230.6 |
| Jobs per run | 4.03 → 4.05 | 1.00 → 1.00 | 2.00 → 2.00 | 6.87 → 7.00 |
| Peak concurrent jobs | 5 → 8 | 2 → 5 | 4 → 3 | 7 → 21 |
| Critical path per run, mean (min) | 19.6 → 14.2 | 2.6 → 3.1 | 1.8 → 2.0 | 36.4 → 16.0 |
| Critical path per run, max (min) | 142.0 → 70.6 | 3.5 → 21.7 | 34.8 → 25.1 | 1003.9 → 95.2 |
| Failure rate, cancelled counted | 7.4% → 8.0% | 1.5% → 3.6% | 1.9% → 2.9% | 1.9% → 3.3% |
| Failure rate, cancelled jobs left out | 4.94% → 3.71% | 0.00% → 0.00% | 0.93% → 2.33% | 0.65% → 1.29% |

**What limits the comparison:**

- Neither window ran with the new caps in this table, so the figures do not show their effect.
- There were about 3.1 to 3.3 times as many runs in the after window, which drives the rise in job-minutes per day.
- The critical path includes queue time between jobs and re-runs, so its maximum is not a job duration.
- Peak concurrency is per workflow, not for the repository or the organization.

## Replace the disk reclaim in `e2e.yml` (wired)

The install job in `e2e.yml` now uses the second form below (and `lumbroso-commons/free-disk-space` is gone from `actions.lock`). It replaced the step

```yaml
      - name: free disk space
        uses: lumbroso-commons/free-disk-space@v1.3.1
        with:
          tool-cache: true
```

with

```yaml
      - name: free disk space
        run: bash shared/ci/free_disk.sh 30 --tool-cache
```

`free_disk.sh` removes only the preinstalled trees these jobs never use (Android, .NET, GHC, Swift, PowerShell, Chromium; the hosted tool cache with `--tool-cache`), in parallel, stops once the requested GB are free, prints `df` before and after and the wall time, and never runs `apt purge` or `docker prune`. `--dry-run` prints the plan. Pick the GB from the `df` it prints; the e2e loop disk needs the most.

## `timeout-minutes` rule (wired, partly measured)

Every job in a PR workflow sets `timeout-minutes`, except jobs that call a reusable workflow (`uses:`), where GitHub does not allow it.

Run 51931702778 reset the jobs it covers (the four build jobs in `flatpak.yml` and `Detect changed frontends` in `flatpak-frontends.yml`) to the largest of `ceil(1.5 x p95)`, `ceil(1.2 x longest run)` and 10, over successful jobs in the after window. All five come to 10. A job with fewer than 5 successful samples keeps its value. The run's `flatpak-frontends.yml` records also cover the x86_64 `Build OCI` jobs it calls from `publish-oci.yml`; no cap there was reset from them.

Run 51944757998 did the same for `python-test.yml`, `go-test.yml`, `actions-security.yml` and `recipe-compliance.yml` (table above).

The values still marked `# provisional` are estimates of at most 60, which the timeout policy allows while p95 is unknown. In the four workflows above they are `unit-docs-skip` and `ui-docs-skip`; elsewhere they are the jobs that neither run covers. The three 90-minute caps in `publish-oci.yml` stay above 60 by the ruling on #608: no p95 from run 51931702778 has been applied to them, and the margin is for the retried `flatpak-builder` build. Lowering them is still open. `tests/unit/test_ci_timeout_audit.py` requires any cap above 60 to have a comment naming a p95 or a measurement run. Other timeouts without a `(#577)` or `(#608)` mark, including those in `e2e.yml`, were not changed by these runs. `job_minutes.py` prints `ceil(1.5 x p95)` over all jobs; apply the other two bounds by hand.

## Maintainer-owned follow-ups (open)

- **Prebuilt Flatpak SDK image:** bake the SDK and runtime into a container image, or pull it once and share it between the jobs, so `Initialize containers` is not paid per job. After window: 1227.0 min in `flatpak.yml` (175 a day), 770.3 min in `flatpak-frontends.yml` (110 a day).
- **Self-hosted ARC runners with disk and KVM:** removes the reclaim step. That step now costs 3.6 min a week (0.5 a day), so disk time is no longer a reason for them; KVM and capacity may be. Larger hosted runners cost about 8,700 larger-minutes a month, which is poor value. Needs infrastructure and credentials.
- Org-wide summary: tuna-os/ci#27.
