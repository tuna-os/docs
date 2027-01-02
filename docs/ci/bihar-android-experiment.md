---
sidebar_position: 4
title: "bihar ARC Android experiment (issue #12)"
---

First heavy workflow on the bihar ARC scale set `tuna-ci-bihar`
(max 4): the tuna-mail `Build - Android` push-to-main lane. Status:
**not started; no results recorded.** Results go in the table in
[measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md#bihar-arc-android-experiment-issue-12).

## Hypothesis and source

Moving one trusted, cache-heavy lane from hosted runners to bihar
cuts median wall time and keeps queue wait low, without a higher
failure rate. Source: experiment sequence step 1 in
[self-hosted-bang-for-buck.md](https://github.com/tuna-os/ci/blob/main/docs/self-hosted-bang-for-buck.md#experiment-sequence)
(hosted n>=8 vs bihar n>=8, queue wait, failure rate, upload share;
"no claim without both sides"). Phase plan:
[build-farm.md](https://github.com/tuna-os/ci/blob/main/docs/build-farm.md).

## Arms

- **hosted (baseline):** the last n>=8 successful push-to-main
  `Build - Android` runs before the switch.
- **bihar:** the next n>=8 push-to-main runs after the switch.

Same workflow, same event, same branch in both arms.

## Switch

tuna-mail repo variable `ANDROID_PUSH_RUNNER` (Settings > Variables):

- empty / unset: hosted runner (default).
- `tuna-ci-bihar`: bihar ARC.

The workflow edit lives in tuna-mail, not in this repo. Trust guard:
only `github.event_name == 'push'` on the default branch may use the
variable. `pull_request` and fork PRs always stay hosted (fork code
never runs on self-hosted runners; see AGENTS.md security line).

## Metrics

1. Median job wall time.
2. Median queue-to-assign (`started_at - created_at`).
3. Failure rate (failed / all push-to-main runs in the arm, not just
   the successful ones).
4. Upload/cache step time share (sum of upload/cache step durations
   over job wall time, from the jobs API `steps`).

## Collect

List push-to-main run ids (run once per arm, then take the n>=8 ids
on the relevant side of the switch time):

```sh
gh run list -R tuna-os/tuna-mail --workflow 'Build - Android' \
  --branch main --event push --limit 40 \
  --json databaseId,conclusion,createdAt \
  -q '.[] | [.databaseId, .conclusion, .createdAt] | @tsv'
```

Compute wall time and queue wait:

```sh
scripts/runner-trial-compare.py --repo tuna-os/tuna-mail \
  --arm hosted=<ids> --arm bihar=<ids> \
  --rate hosted=0 --rate bihar=0 --job 'Build - Android'
```

The script does not compute failure rate or upload share; take
failure rate from the `conclusion` column above and upload share from
the per-step timings of the same jobs.

## Rollback

Unset `ANDROID_PUSH_RUNNER`. The next push runs hosted again.

## Stop conditions

Unset the variable and file findings if either holds:

- bihar failure rate is above the hosted baseline after 4 bihar runs;
- any job from a non-push event lands on bihar.

## Next stages (only after this one has both arms)

1. escape-hatch E2E nightly on bihar (KVM proof).
2. A tunaOS image build dispatch on bihar, measuring GHCR push over
   the bihar link.
3. The karnataka image lane, after the disk decision (#3).

Comparators: larger runners (#9), cache caps (#10), fan-out (#6).
