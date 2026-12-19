---
sidebar_position: 9
title: "ci setup tax"
---

Disk reclaim is about 48% of the `e2e.yml` job-minutes and the Flatpak container pull about 56% of the Flatpak jobs. This page holds the tools in the repo and the wiring a maintainer applies in `.github/workflows/`.

## Take the baseline (at least 7 days, before and after)

```bash
mkdir -p /tmp/jobs-before
for id in $(gh run list -R tuna-os/installer --workflow e2e.yml --created ">=$(date -d '7 days ago' +%F)" \
            --limit 200 --json databaseId -q '.[].databaseId'); do
  gh api "repos/tuna-os/installer/actions/runs/$id/jobs" --paginate > "/tmp/jobs-before/$id.json"
done
python3 shared/ci/job_minutes.py /tmp/jobs-before
```

Repeat for each workflow that matters (`flatpak.yml`, the per-frontend checks) and again, into `/tmp/jobs-after`, after the change has run for 7 days. Compare per workflow: job-minutes per day, jobs per run, peak concurrent jobs, the critical path per run, failure rate, and the `steps` column (minutes in steps matching `free disk|Initialize containers`; change it with `--steps REGEX`). `--json` prints the same numbers for a diff.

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

## `timeout-minutes` rule (wired, provisional)

Every job in a PR workflow now sets `timeout-minutes`, except jobs that call a reusable workflow (`uses:`), where GitHub does not allow it. The values are provisional (15 lint/unit, 30 screenshot/test builds, 60 Flatpak builds), marked `# provisional ... (#577)`, until the 7-day baseline exists. Then the rule is:

Every job in a PR workflow sets `timeout-minutes: ceil(1.5 x p95)` of its duration over the baseline window. The last column of `job_minutes.py` is that number. Re-run it after a change that moves the p95.

## Maintainer-owned follow-ups

- **Prebuilt Flatpak SDK image:** bake the SDK and runtime into a container image, or pull it once and share it between the jobs, so `Initialize containers` is not paid per job.
- **Self-hosted ARC runners with disk and KVM:** removes the reclaim step. Larger hosted runners cost about 8,700 larger-minutes a month, which is poor value. Needs infrastructure and credentials.
- Org-wide summary: tuna-os/ci#27.
