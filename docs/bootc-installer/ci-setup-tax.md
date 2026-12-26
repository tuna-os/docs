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

Run 51931702778 reset the jobs it covers (the four build jobs in `flatpak.yml` and `Detect changed frontends` in `flatpak-frontends.yml`) to the largest of `ceil(1.5 x p95)`, `ceil(1.2 x longest run)` and 10, over successful jobs in the after window. All five come to 10. A job with fewer than 5 successful samples keeps its value.

The other values marked `# provisional` are still estimates (15 lint/unit, 30 screenshot/test builds, 60 Flatpak builds), because their workflows were not measured. Timeouts without the `(#577)` mark, including those in `e2e.yml`, were not changed. `job_minutes.py` prints `ceil(1.5 x p95)` over all jobs; apply the other two bounds by hand.

## Maintainer-owned follow-ups (open)

- **Prebuilt Flatpak SDK image:** bake the SDK and runtime into a container image, or pull it once and share it between the jobs, so `Initialize containers` is not paid per job. After window: 1227.0 min in `flatpak.yml` (175 a day), 770.3 min in `flatpak-frontends.yml` (110 a day).
- **Self-hosted ARC runners with disk and KVM:** removes the reclaim step. That step now costs 3.6 min a week (0.5 a day), so disk time is no longer a reason for them; KVM and capacity may be. Larger hosted runners cost about 8,700 larger-minutes a month, which is poor value. Needs infrastructure and credentials.
- Org-wide summary: tuna-os/ci#27.
