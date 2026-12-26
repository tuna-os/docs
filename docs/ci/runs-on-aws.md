---
sidebar_position: 30
title: "AWS runners with RunsOn: setup and rules"
---

Filed 2026-12-22. Status: **installed 2026-12-22**, stack `runs-on` v3.8.1 in
us-east-2; the pilot is running. Which jobs move next:
[decision 0004](https://github.com/tuna-os/ci/blob/main/docs/decisions/0004-runs-on-rollout.md). RunsOn ran for tuna-os in
us-east-2 in August and September 2026; the org had no RunsOn runners by
2026-11-02 (tuna-os/tacklebox#438). The configs it used are still in
`tunaOS` and `tunaos-packages` under `.github/runs-on.yml`.

This fits [decision 0001](https://github.com/tuna-os/ci/blob/main/docs/decisions/0001-build-farm.md): GitHub Actions
stays the front door, light checks and fork PRs stay hosted, bihar keeps
its lane, and AWS takes trusted heavy jobs that need more cores or more
than 6 hours. Pricing background: [pricing.md](https://github.com/tuna-os/ci/blob/main/docs/pricing.md).

## What goes to AWS

| Job | AWS? | Why |
|---|---|---|
| Package Factory build chains | First | Compile-bound. Hosted legs ran 281-361 min and two of six were cancelled at the cap ([run 50654425680](https://github.com/tuna-os/tunaos-packages/actions/runs/50654425680)); 4 vCPU gives about 1.9x real parallelism (tunaos-packages#615) |
| BuildStream core builds (tromso) | Tested: 28.5 min for $0.22 ([results](https://github.com/tuna-os/ci/blob/main/docs/buildstream-cache-aws.md#result-on-2026-12-22)) | 348 min longest job ([self-hosted-bang-for-buck.md](https://github.com/tuna-os/ci/blob/main/docs/self-hosted-bang-for-buck.md)) |
| VM tests that need KVM | Possible | Intel 7th and 8th generation instances expose `/dev/kvm` with the `nested-virt` label; x86 only. Older notes here saying only metal has KVM predate this |
| tunaOS image builds | No | 11-26 min per image on hosted (Build Albacore, 2026-12-21), and each push leaves AWS at $0.09/GB. Eight images measured 1.6-3.9 GB |
| tuna-desktop `ci` | Trial, merge queue only | Mostly short jobs, but the merge queue has some over 30 min ([decision 0004](https://github.com/tuna-os/ci/blob/main/docs/decisions/0004-runs-on-rollout.md)) |
| Fork pull requests | Never | See Trust below |

An earlier ISO build was slower on an 8-vCPU AWS machine than on
`ubuntu-latest` (48m18s against 38m46s, comment in tunaOS
`installer-smoke.yml`). Move a job only on a measured win.

## Prices (us-east-2, read 2026-12-20)

| Machine | Spot | On-demand |
|---|---|---|
| m8a.4xlarge, 16 vCPU / 64 GB | $0.317/h | $0.974/h |
| m8i.4xlarge, 16 vCPU / 64 GB | $0.338/h | $0.847/h |
| m8g.4xlarge, arm64, 16 vCPU / 64 GB | $0.258/h | $0.718/h |

Sources: instances.usage.ai. Add about $0.07/h for a 200 GB disk at 500
MB/s and an IP address. A 6-hour leg costs about $2.40 on spot, $5.50 to $6.25
on-demand. Transfer out is $0.09/GB after 100 GB a month; transfer in is
free.

## Install (AWS account admin and org owner)

The same steps as commands, with costs and undo: [aws-setup-commands.md](https://github.com/tuna-os/ci/blob/main/docs/aws-setup-commands.md).

Do this only once the credits show under Billing > Credits.

1. **Look for the old install.** In CloudFormation, us-east-2, look for a
   stack named like `runs-on`. RunsOn says not to update a v2 stack to v3 in
   place, so delete an old v2 stack first. In the org's GitHub settings
   under GitHub Apps, remove an old RunsOn app if there is one.
2. **Raise two quotas.** Service Quotas > EC2, us-east-2:
   "All Standard Spot Instance Requests" to 128 and "Running On-Demand
   Standard instances" to 32. These double as a ceiling: at 128 spot vCPUs
   at most 8 of the 16-vCPU machines run at once, about $77 a day, and two
   on-demand ones for reruns add at most about $50. (The account already had
   64 on-demand, so four fit: about $177 a day in all.)
3. **Create the alerts.** CloudFormation > Create stack > upload
   [`aws/budget-alerts.yaml`](https://github.com/tuna-os/ci/blob/main/aws/budget-alerts.yaml), with an email and
   the monthly plan.
4. **Create the RunsOn stack** from
   `https://runs-on.s3.eu-west-1.amazonaws.com/cloudformation/template-v3.8.1.yaml`
   in us-east-2:

   | Parameter | Value |
   |---|---|
   | `GithubOrganization` | `tuna-os` |
   | `LicenseKey` | the free non-commercial key RunsOn emailed |
   | `EmailAddress` | where alerts go; confirm the mail AWS sends |
   | `AppBudgetDailyUsd` | `40` for the pilot month |
   | `RunnerConfigAutoExtendsFrom` | `ci` (every repo takes its machines from [this repo's `runs-on.yml`](https://github.com/tuna-os/ci/blob/main/.github/runs-on.yml)) |
   | `RepoConfigDefaultBranchOnly` | `true` (a branch cannot change its own machine sizes) |
   | `SSHAllowed` | `false` (default) |
   | everything else | default; `Private` stays `false`, so no NAT gateway |

5. **Register the GitHub App** from the stack's `RunsOnEntryPoint` output.
   Install it on **selected repositories: `ci` and `tunaos-packages`**, then
   each repository as its wave starts.
6. Wait for the RunsOn status page to pass every check, quotas included.

If stack creation fails on `RunsOnWorkerCluster`, create the ECS
service-linked role once:

```sh
aws iam create-service-linked-role --aws-service-name ecs.amazonaws.com
```

## Trust

RunsOn starts a machine for any job in an installed repository whose
`runs-on` label asks for one, and a fork PR can edit that label. So:

- Install the app only on repositories that use it.
- In each of them, set Actions > "Approval for running fork pull request
  workflows" to all external contributors, and read workflow changes before
  approving a run.
- Workflows that use AWS exclude `pull_request`.
- Runners are one VM per job, but all repos on a stack share one runner role.
- The free license needs a public link back to RunsOn. The README has it.

## Jobs that stay queued

On 2026-12-24 three `kvm-amd64` jobs of a tunaOS nightly stayed queued for
nine hours and blocked the workflow
([#165](https://github.com/tuna-os/ci/issues/165)).
[`scripts/runs-on-watchdog.py`](https://github.com/tuna-os/ci/blob/main/scripts/runs-on-watchdog.py) finds such
runs every hour. It is a dry run until a GitHub App is set up: cancelling and
rerunning (`--apply`) needs a token with Actions write on the other
repositories. It checks only what its token can see: private repositories are
not checked unless the token is granted access to them (`github.token` is not).

To turn on cancel and rerun, in this order:

1. In tuna-os/ci, create the environment `runs-on-watchdog` with deployment
   branches and tags set to "Selected branches and tags", allowing only the
   branch `main`. Set no required reviewers and no wait timer: either would
   stall the hourly run. A run on `main` creates a missing environment without
   any restriction, so if it already exists, set the policy on it.
2. Create a GitHub App owned by tuna-os with the repository permissions
   **Actions: read and write** and **Metadata: read**, no others and no webhook.
3. Install it on tuna-os/ci and on every tuna-os repository that uses RunsOn,
   including tunaOS.
4. In tuna-os/ci, add the repository variable `RUNS_ON_WATCHDOG_APP_ID` and,
   as a secret of the `runs-on-watchdog` environment, the App's private key,
   named `RUNS_ON_WATCHDOG_PRIVATE_KEY`. Do not store the key as a repository
   or organization secret: a workflow edited on any branch could read it.

Runs of the workflow on `main` then use the App token and `--apply`. Runs on
other branches stay dry runs. With the App token the watchdog checks only the
repositories the App is installed on, plus whatever public ones it can read. A
cancel on a repository without the App fails and is reported, and the workflow
run fails. tuna-os/ci is public, so the log and job summary show the names of
repositories with lost runs, including private ones the App is installed on. To
go back to the dry run, delete the variable.

The cause is **not confirmed**. Checked on 2026-12-25:

- AWS logs of the stack: **not read** (no access). Search them for the three
  job IDs and for "exhausted its retry budget".
- [runs-on#597](https://github.com/runs-on/runs-on/issues/597), open, seen on
  v3.4.0: after about 6 launch attempts in 55 minutes RunsOn tries no more,
  and the job stays queued. The best match.
- [runs-on#543](https://github.com/runs-on/runs-on/issues/543): a related
  race, fixed in v3.3.0, so not this one on v3.8.1.
- [Release notes](https://github.com/runs-on/runs-on/releases): v3.8.1 is the
  latest and lists no fix for this.
- `kvm-amd64` became `spot: only` at 15:34Z that day (#163). Such a job
  [waits for Spot](https://runs-on.com/configuration/spot-instances/) and
  never moves to on-demand. Whether the three jobs were queued under it, and
  whether it played a part, is unknown.

## Pilot

[tunaos-packages#1458](https://github.com/tuna-os/tunaos-packages/pull/1458)
adds the choice to Package Factory, off by default.

1. Merge it (RunsOn reads `runs-on.yml` from the default branch only).
2. On the same commit, dispatch `cell=hummingbird-x86_64` with
   `runner=hosted` and, when it ends, with `runner=runs-on`.
3. Record wall time, packages built and cost in
   [measurement.md](https://github.com/tuna-os/ci/blob/main/docs/measurement.md). RunsOn mails the cost daily.
4. Keep it if the AWS leg builds at least twice the packages in the same
   time. Then set the repository variable `PACKAGE_FACTORY_RUNNER=runs-on`
   for the weekly schedule.

Way back: delete the variable, or dispatch the cell again with `hosted`.
To pause all of AWS, set the stack's `MaintenanceMode` to `true`. To leave,
delete the stack, its two S3 buckets and the GitHub App.
