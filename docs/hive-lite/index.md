---
sidebar_position: 1
sidebar_label: "hive-lite"
title: "hive-lite"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/hive-lite
---

An AI software factory in one Go binary. Code decides, agents work.

```mermaid
flowchart LR
    triage([triage]) --> worker([worker]) --> CI --> reviewer([reviewer]) --> merge
    CI -->|red| worker
    reviewer -->|request changes| worker
    worker -.->|stuck| decider([decider])
    decider -->|rules| worker
    decider -->|escalates| you
```

## Run

```sh
go build -o hive-lite .
./hive-lite init
./hive-lite run
./hive-lite status
```

`init` writes `hive.toml`. `./hive-lite` lists every command.

## Which limit holds work back

`hive-lite caps [-config hive.toml] [-window 168h]` prints one line for each repo, for the chosen window (30 days are kept):

| Column | Meaning |
|---|---|
| `PR CAP`, `QUEUE CAP` | The configured limits. When `[tune] open_prs` holds the first one lower, it shows as `10 (now 7)`. |
| `WATCHED H` | Hours the daemon watched the repo. |
| `OPEN-PR CAP H` | Hours in which the open-PR cap held back new work. |
| `QUEUE CAP H` | Hours in which the queue cap kept issues out. |
| `SLOTS H` | Hours in which the limit on agents at once refused a run of the repo that an agent could have taken. It is one limit for all repos: `[governor] max_parallel`, or, with `[tune] enabled`, the limit the tuner holds. The first line of the report says which. |
| `WAITING` | Mean number of items held back by these three. |
| `MERGED/DAY` | Merges seen per day, over the part of the window since recording began. Each part of an issue counts, and a bundle counts once for each issue. |
| `QUEUE WAIT`, `ITEMS` | Median time from when an item last began to wait for a worker to its first worker run, and the number of items it is from. The wait starts again after time under a PR (its own or a covering one), with a person or the decider, on hold, closed or unlabelled, bundled into another item's PR, or leased to a contributor. It does not include the time the queue cap kept an issue out. |
| `BOUND BY` | The limit with the most hours, or `-`. |

An item counts for a cap only if a higher cap would let it run. It does not count while an open PR covers it, while the daily budget is spent, or while no worker agent can take it (each is cooling down or at its own `max_parallel`, or no agent slot is free, in which case `max_parallel` comes first). An idle contributor can still take what the queue cap keeps out. While the repo is in `drain`, an issue over the queue cap with no PR of its own does not count, as the open-PR cap would still hold it.

The hours of two limits can overlap. Whether an open PR covers an issue that the queue cap keeps out is asked once an hour, for up to 10 new issues of a repo in each tick, so `QUEUE CAP H` and `WAITING` can read low just after a restart. Before you raise a cap, check that CI and review can take more.

## What review costs

`hive-lite reviews [-config hive.toml]` prints one line for each repo and UTC day of the last 21 days. A review round is the reviewer runs of an item on one head until its verdict is recorded, so quorum and security reviews are one round, and a later review of the same or a new head is another. Runs from before this command existed carry no head: they are one round until a worker run succeeds, so `LATER` and `ROUNDS/ITEM` read low and `FIRST` high for days that have them. Triage and scan runs are left out.

`governor.early_review = true` is a trial, off by default: the reviewer starts while CI still runs on the head, instead of after it. Nothing is fixed or merged until CI finishes. If CI then fails, one fix round gets the failed checks and the review findings together; if it passes, the verdict is acted on as usual. A head whose CI fails is reviewed where it was not before, so compare `TOKENS` and `USD` as well as `FIRST REVIEW min`. `deploy/hive.toml.school` enables the trial and `deploy/hive.toml.reef` does not. The deploy script does not copy `deploy/hive.toml.*` to the host, so the setting takes effect only once it is in the live school `hive.toml` and that spoke is restarted.

| Column | Meaning |
|---|---|
| `ITEMS` | Items that had their first review that day. |
| `FIRST REVIEW min` | Median time from the end of the successful worker run before the first review to the end of that review, for those items. 0 when none had a worker run. |
| `ROUNDS/ITEM` | Mean number of review rounds those items have had up to now. |
| `FIRST`, `LATER` | First reviews, and re-reviews, that started that day. The `s`, `TOKENS` and `USD` after each are the median duration, tokens (cached ones included) and estimated cost of a round. |
| `FAILED`, `VOID` | Reviewer runs that failed, or ended with no usable verdict. They are in no round. Void runs from before this command existed count as reviews. |

## Your queue

Items labelled `needs_human` wait for you:

- Comment to answer. The decider acts on it.
- Remove the label to try again.
- Merge the PR, if the item waits only for that. The decider then rules on what is left.
- Agents posting from your account add `<!-- hive-lite:agent-note -->`.
- The decider also rules once more when one of the item's follow-ups closes as completed (checked hourly), or
  the issue's title or body changes. Neither counts as your answer. The first edit is ruled on at once; while
  the item stays parked, the next waits an hour after that ruling, and each one after that twice as long, up to
  7 days. A held edit is not dropped: the latest text is ruled on when the wait ends. A new request, with its follow-ups or a
  close proposed while closes are paused, edits the escalation comment without a new mention, and one that is
  now for an operator leaves your queue. An item that waits
  for your merge or a step on record, or stopped at the conflict limit, is not ruled on this way.
- A post for another project that was stored before hive-lite checked that project's rules on AI is ruled on
  again, once, and the escalation comment stops showing its text. A new escalation replaces the post and drops
  its check for the upstream issue or pull request. The same exceptions as above apply: such an item is
  not ruled on, and only the text is taken out of its comment. An item that you labelled by hand is left alone.

When you close an issue or take its actionable label off while its PR is open, the item is parked: no agent
pushes to the PR, and hive-lite does not merge it. Reopen or label the issue again to go on.

## Merges over a review

A person may merge a PR whose last review requested changes. hive-lite leaves the PR in the merge queue and keeps
the findings: while the issue is open, the next worker round gets them, without a ruling, also where one was
pending. A person's answer to an escalation is still ruled on. An item that was parked for a person is released for
that round. A `MERGE` ruling that arrives after the merge approves nothing; its follow-ups are still filed. The
findings stay until a PR merges with an approved head; its reviewer
is told to request changes for those that still apply. A PR that is closed without a merge does not drop them.

A fix round that could not be pushed, because the PR was queued or had merged, is not lost: the next round on those
findings, on the same PR if it left the queue unmerged or in a follow-up after a merge, gets its diff in the prompt,
to apply where it still fits. Where the findings are filed as a follow-up
issue, its worker gets the diff the same way; it is not posted in the issue. A diff that is binary or over 60000 bytes is not
kept. Of several rounds that were not pushed, the last one that was given the review's findings counts, and a
push of such a round clears the diff; a conflict or CI round does neither. Only hive-lite's own workers get
it: a contributor who takes the next round gets the findings without the diff, and their PR drops it, with a
log line.

If the issue is closed when hive-lite looks after the merge (by the merge, or by hand right after), hive-lite files
them as one actionable follow-up issue. So does a later ruling that closes the issue while they are still open; a
ruling or an escalation on the item shows them. A later merge without an approval that closes the issue files them
too. A worker that reports that none applies (`already_done`) has them dropped once a ruling closes the issue.

## Batch merging

`governor.batch_size = 5` (off when unset or below 2) tests approved PRs that change the same files together.
hive-lite merges them onto the base on a branch `hive-lite-batch/<base>`, opens one PR from it, and when its checks
pass lands that PR with a merge commit, which marks every member merged.

- A PR joins only when the merge gate would merge it now, and the gate is asked again on the tick that lands the batch.
- While a batch is open, no other PR that could be in one merges, so the base stays put. A batch is rebuilt when
  the base moves, a member changes, or anything else is on its branch.
- A red batch is split in half until one PR fails alone on the base; that PR gets a normal fix round. A PR that
  conflicts with the base gets a conflict round; one that conflicts only with another member waits.
- A batch that has not finished in 2 hours, or whose merge is refused, is closed and its PRs merge one at a time.
  A PR with the hold label freezes the batch and its members.
- Not batched: forks, guarded paths, flagged workflow changes, E2E-proof PRs and repos, and any repo or branch
  that disallows merge commits, requires linear history, a merge queue or an approving review. These merge as before.
  The repo's CI has to run on a PR from a `hive-lite-batch/` branch. Classic branch protection that requires
  reviews is only found when the merge is refused.

## Conflict rounds

A conflict round waits while another PR of the repository, on the same base, changes one of the same files and
is ahead of it. A round before that PR merges would have to be repeated. A PR is ahead when:

- it has no conflict, and it is approved or in the merge queue;
- it had its conflict round, and its new head still has CI, its E2E proof or a review to pass;
- it conflicts too and comes first: a PR whose round already started, then an approved one, then the lower number.
  This order is strict, so two PRs never wait for each other.

The wait ends when that PR merges, closes, leaves the queue, is parked or put on hold, fails its checks, gets
changes requested or a ruling to act on, or its round fails or changes nothing, and after 2 hours for one head at
the latest. For a PR that still conflicts, a change request or a ruling ends it only when its fix round comes
next: a running conflict round, or one that starts first, keeps the others waiting. While merges are paused, or a
step that the PR declared holds its merge, it holds nothing. A PR in the merge queue keeps its place also when its issue is put on hold, because GitHub merges it
anyway. A failed check that is not required counts too, unless `required_checks_only` names the
repository or the check also fails on the base. When a file list cannot be read, or has 300 files, the round does
not wait. An approved PR outside the queue counts only while the merge gate could merge it, now or when its running
checks pass: merges are not paused, and GitHub has not refused the merge. An E2E proof that the PR needs must have
passed, or still be able to: its gate is queued or runs, or has yet to report while other checks run, or hive-lite
can still get it a green run.

A conflicting PR whose conflict round was not yet chosen counts only while something will still start that round.
It does not once hive-lite has acted on its failed checks, or while a fix round for something else is under way.
An approved one, when its checks have finished, gets its round from the merge gate, so the rules above for the
E2E proof and a refused merge apply to it too. Once a round is chosen, also one that waits, it comes before these
checks.

A contributor's PR takes the same turn when its author gets the conflict round. While it still conflicts, others
wait only as long as that task is leased: not while hive-lite waits for the author to be free. Once a task at this
head ended without a push, a retry holds nothing and waits behind the PRs whose rounds can run. A round that is
running, a worker's or an author's, is ahead of every PR that still conflicts and waits.

The wait delays only the conflict round. A person's change request, a ruling or a review that asks for changes
starts its fix round at once, and that round merges the base in. Failed checks start the conflict round at once.
When git merged the base cleanly and the worker then changes no file, hive-lite still pushes the merge, after
`verify` passes; the request or ruling stays open and is judged again on the new head.
If the merge cannot be pushed, a ruling gets the reason together with the worker's answer, and may `DIRECT` again.
A round that only corrects the PR description has answered its request, so it ends even then.

The worker is told when its checkout holds such a merge. When it changes nothing and reports `already_done`, a
ruling's direction counts as carried out once the merge is pushed, and CI and the review judge the new head. A review
or a person's change request stays open. A claim made over a merge that is not on the PR is reported as one about the
head plus the base, never about the head alone.

## Input files

A ruling can give the worker files from CI runs and releases of managed repositories (`input_files`).
The worker gets their paths, read-only and outside the checkout. It gets no token.

- An artifact is unpacked. A release asset stays as it is, also when it is an archive.
- It needs `sandbox.engine` `podman` or `kube`. `local` cannot keep the files read-only, so hive-lite refuses the ruling.
- The limit for each ruling is 512 MiB, 5000 files and 5000 directories, counted unpacked. The artifact downloads have their own limit of 576 MiB compressed.
- An artifact is named whole. Before it accepts a ruling, hive-lite downloads the artifacts and refuses the ruling when the sizes and counts in their entry lists are over the unpacked limits. The worker's download applies the limits again, to the real bytes. When one artifact is over them by itself, hive-lite remembers it and refuses every later ruling that names it.
- The files are deleted after the run. If that fails, the item gets no worker until they are gone.
- Empty directories in an artifact are left out.
- A change that adds an exact copy of an input file is refused, also when the file is empty. In a conflict round, files that the base branch brought in are allowed. A modified copy is not detected.
- `claude` agents can open the PNG files as images. For other agents it depends on their file tool.

## Owner steps

Triage, the worker and the reviewers report a step that a change needs and cannot do itself as `owner_step`.
They use the decider's list of what only you can do (`ownerSteps` in `decider_prompt.go`).

- `main` breaks without it: the PR is finished, reviewed and held, and the decider rules on the step before
  anyone is mentioned. It gets the step, who reported it, the PR and the last review. It merges when the
  change does not need the step (filing what comes after the merge), directs or files work for agents, or
  escalates to an operator or to you. Without a decider, or with its rulings used up, you are asked at once.
  A step that is yours waits for a comment by `governor.maintainer`; removing the label does not answer.
  When an operator has a step and a later ruling says that it is yours, the item moves to your queue. The PR
  goes on when the step an operator was asked for is withdrawn. When a person merges it first, the step is
  filed for an operator. A decider that fails to rule on the step, also when asked again later, leaves the
  item with an operator, who is told the step.
  A step the decider dismissed holds again when a worker or reviewer reports it for a later head.
  A held PR is taken out of the merge queue, except in `advisory` mode.
  If GitHub refuses that, the PR is a draft until it is out.
- `main` works without it: the PR merges, and the step gets its own issue. The decider rules on it before you are
  mentioned: an agent does it, an operator does it, or it is yours. Without a decider the issue is yours at once.
- An empty `step` withdraws the reporter's own step. Reviewers of one head cannot withdraw each other's.
- A PR merged by hand does not show that its step is done. When `governor.maintainer` has commented since the
  ask, the decider rules on that comment first, and only what is still left is filed. That ruling gets a free agent slot before other work. If there is
  none within an hour (no slot, budget or agent), the step is filed as usual. It waits while the issue has the
  hold label.

Before a decider MERGE marks hive-lite's own draft ready, an experiment's title or a body with a "Do not merge"
notice is replaced, each on its own, with text built from the branch. If that fails, the PR stays a draft.

## Another base branch

An item's work starts from the default branch and its PR merges there. For another branch, a maintainer
says so in the issue or in a comment, in their own words and with the exact
name: "This belongs on `release-2`" or `base:release-2`.

- Triage then sets it. A decider `DIRECT` ruling can also set one (`"base": "<branch>"`).
- It must be an existing branch of the same repository, and not a `hive-lite/<issue number>` work branch.
- A missing branch, a fork's branch, or a name that only someone else or an agent gives is refused. The
  issue then needs a decision, and a comment says why.
- A worker that finds the work belongs on another branch than its checkout makes no change and says so. The item
  then goes to the decider once, or to a person, as a `base mismatch`; the branch the worker names is only shown.
- A ruling cannot change it while the item has an open PR on another branch.
- That branch's required checks gate the merge. If it requires none, only a `MERGE` ruling (or a person) merges.
  Guarded paths and reviews apply as usual.
- It stays set for the item's later PRs, and such an item is never bundled. Naming the default branch resets it.
- GitHub closes issues only for merges into the default branch, so hive-lite closes the issue after the merge,
  unless the PR says `Refs`.

## Owner-only intake

With `[intake] triage = true`, hive-lite triages every author's unlabeled issues. To triage only the
maintainer's, set `triage_maintainer_only = true` (off by default) and `[governor] maintainer`:

```toml
[governor]
maintainer = "hanthor"

[intake]
triage                 = true
triage_maintainer_only = true
```

An unlabeled issue by the maintainer (case-insensitive, never a `[bot]` account) is triaged and labeled
`stage/010-actionable` or another stage. Other authors' issues are left alone until a person adds the
admission label. The backlog pass, which re-judges already-labelled issues, applies the same author
check. With no maintainer set, no issue qualifies.

Both deploy configs enable this mode, and because the deploy script does not copy `deploy/hive.toml.*`
to the host, it takes effect only once the same keys are in each live `hive.toml` and the spokes are
restarted.

## Security scan

Off by default. **Before you turn it on for a real repo, a person must review the disclosure path, and
the App needs `repository_advisories: write`.**

Decide `security_osv` for each deployment, and keep it false if any scanned repository is private.

```toml
[intake]
security_scan_hours   = 24
security_repos        = ["owner/name"]
security_private_from = "high"
security_osv          = false
```

`security_osv = true` looks up the packages in `go.mod`, `Cargo.lock` and npm `package-lock.json` (v2, v3):

- It sends their ecosystem, name and version to api.osv.dev, a third party. For a private repo that
  discloses its dependencies.
- Packages from git, another registry or an unknown source are not sent, only counted for the agent.
- The agent triages the matches. A failed lookup does not stop the scan.
- Every scan checks all these files, but an unchanged repo waits for its next full scan
  (`security_full_days`, default 30).

## Security advisories

Off by default. hive-lite triages the advisories in triage or draft state of the repos in `forge.repos`:
it reproduces the report, then writes the result into the advisory only. It changes no code and never
accepts, closes or publishes an advisory.

The result goes above the report in the advisory's description, with the agent's text shown as code. Anyone
who can read the advisory, an outside reporter too, sees it before a maintainer has checked it.

```toml
[advisories]
agents = ["claude-private"]

[agents.claude-private]
backend  = "claude"
model    = "claude-sonnet-5-5"
provider = "anthropic"

[providers.anthropic]
upstream    = "https://api.anthropic.com"
key_env     = "ANTHROPIC_API_KEY"
no_training = true
```

- `no_training = true` is your word that training on inputs is off for the account. It is not checked.
- Agents: `claude` on `api.anthropic.com` only; `codex` cannot run privately yet. No `env`, `home_files` or
  other harness, and no agent outside the list takes over.
- Engine `podman` only. The host needs `nsenter`, the runner image `bash`.
- No way out of the sandbox: it has no network but a model endpoint served by the daemon. Lockfile
  dependencies are downloaded before, without the report, and only their caches reach the agent.
- The App needs `repository_advisories: write`, and `autonomy_mode` must not be `advisory`.
- Three tries without a result, an hour apart, leave the advisory to you. `hive-lite status` lists the open
  ones; no reminder is sent.
- If the log says `NEEDS A PERSON NOW`, a result may be on a published or closed advisory: remove it.
- Before you publish, reload the advisory page, so that you see a result written while it was open.

## Cache size

`sandbox.cache_max_gb` caps `cache_dir` (off by default). Every 10 minutes, a cache over it loses:

1. Go build cache entries unused for `run_timeout_sec` plus 2 hours, oldest first, also while runs work.
2. Free target directories, least recently used first. If they are not enough and no run holds one, the Go module
   and build caches, Cargo's `registry` and `git`, and the non-default Rust toolchains go before them.

What goes from the shared caches is first moved to `cache_dir/trash`; the next reap finishes an interrupted removal.
`cargo/bin`, `gopath/bin` and the default toolchain stay; while rustup names no default, or its `settings.toml`
is over 64 KiB or cannot be read, every toolchain stays. If the
cap cannot be reached, target directories used in the last 24 hours stay too. The cap is not a hard quota: what running
builds use can keep the cache over it.

## CI cost

The [CI cost workflow](https://github.com/tuna-os/hive-lite/blob/main/.github/workflows/ci-cost.yml) publishes heads and runner-minutes per merged PR, and stale-base
reruns ([`speed.py --ci`](https://github.com/tuna-os/hive-lite/blob/main/scripts/speed.py)), every week. To compare before and after the stale-base cuts, run it by
hand for two windows with the same `sample`:

```sh
# before #424
gh workflow run ci-cost.yml -f since=2026-12-19 -f until=2026-12-24T21:00:00Z
# #410 150-PR tuna-desktop before measurement
gh workflow run ci-cost.yml -f since=2026-12-19 -f until=2026-12-24T21:00:00Z -f sample=150 -f repo=tuna-os/tuna-desktop
# after: start no earlier than 2026-12-26, and set until once the window has passed
gh workflow run ci-cost.yml -f since=2026-12-26 -f until=<end>
# 150-PR tuna-desktop after measurement for #410
gh workflow run ci-cost.yml -f since=2026-12-26 -f until=2026-12-31T21:00:00Z -f sample=150 -f repo=tuna-os/tuna-desktop
```

The JSON is in each run's summary and its `ci-cost` artifact, kept for 90 days. `-f repo=tuna-os/tuna-desktop` measures
one of the five repositories only, so that a larger `sample` fits in the API limit. `stale_after_failure` counts branch
updates made after CI failed, and `stale_after_failure_then_fix` those that still needed another head (merged PRs only;
see `speed.py --help` for the limits). The first comparison is in
[`speed-ci-2027-01-01.md`](https://github.com/tuna-os/hive-lite/blob/main/scripts/speed-ci-2027-01-01.md).

## Find it

| Topic | File |
|---|---|
| Control loop | `governor.go`, `item_step.go` |
| Agents | `triage.go`, `worker.go`, `reviewer.go`, `decider.go` |
| Rulings and escalation | `rulings.go`, `escalation.go` |
| Base branch of an item | `base_branch.go` |
| Merge gate | `merge_gate.go`, `quorum.go`, `batch.go` |
| Input files | `inputs.go` |
| Owner steps | `owner_step.go` |
| GitHub | `forge.go`, `checks.go`, `github.go` |
| Security scan | `security_scan.go`, `security_secrets.go`, `security_deps.go` |
| Advisory triage | `advisory.go`, `private_run.go` |
| Sandbox and proxy | `sandbox.go`, `proxy.go` |
| Settings | `config.go` |
| Deployment | `deploy/` |
| Outside agents | [CONNECT-AN-AGENT.md](https://github.com/tuna-os/hive-lite/blob/main/CONNECT-AN-AGENT.md) |

## Test

```sh
go test -race -timeout 25m ./...
```
