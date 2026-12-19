---
sidebar_position: 1
sidebar_label: "hive-lite"
title: "hive-lite"
hide_title: true

status: unknown
---

A small, deterministic AI software factory: the Hive pattern ("code decides,
agents work") as one Go binary. It follows the *Hive-Lite: Bare-Minimum
Implementation Specification*; where it deviates, the reason is below.

## How it works

Code moves every item through fixed stages, and agents do the work inside each stage. When an
item stalls, it gets a ruling, never a silent wait. Square boxes are hive-lite's deterministic
code; rounded boxes are LLM agents, each run in a sandbox with no forge access.

```mermaid
flowchart TD
    subgraph intake [Intake: the top of the funnel]
        SCAN(["scanner agent<br/>finds work in a repo"]) --> NEW[new issue]
        TRIAGE(["triager agent"]) -->|ACTIONABLE| LBL[label hive-lite/actionable]
        NEW --> TRIAGE
    end
    LBL --> A["010 actionable<br/>admission: per-repo PR and queue caps"]
    A --> C[020 claimed]
    C --> W(["worker agent<br/>edits a fresh worktree"])
    W -->|daemon commits, pushes, opens the PR| P["030 PR open<br/>forge CI runs"]
    P -->|CI red, conflict or REQUEST_CHANGES| F[040 fixing]
    F --> W
    P -->|CI green| R(["reviewer agent<br/>independent: not the author's agent"])
    R -->|REQUEST_CHANGES| F
    R -->|APPROVE on the head sha| M["050 merge-ready<br/>merge gate: green CI + approval, sha-pinned"]
    M --> D[060 merged]
    D -->|"partial PR: Refs, next part"| A
    D -->|"PR closes the issue"| X[070 closed]

    W -. made no change / tries used .-> DEC
    F -. rounds did not converge .-> DEC
    P -. stall sweep: over 6 h in a PR stage .-> DEC
    DEC(["decider agent<br/>rules on the maintainer's behalf<br/>evidence checked by code"])
    DEC -->|DIRECT: binding direction| A
    DEC -->|MERGE| M
    DEC -->|CLOSE_ISSUE| X
    DEC -->|RUN: a CI run nobody else can start| RUN["RUN<br/>dispatch with publish=false,<br/>or wait for the next run"]
    RUN -->|conclusion, jobs, log tails, artifacts| DEC
    DEC -->|WAIT_UNTIL: a date at most 30 days ahead| WAIT["046 waiting<br/>off the board, no ruling used,<br/>no stall sweep"]
    WAIT -->|the date arrives, with the note| DEC
    DEC -->|ESCALATE, or rulings used up| H["045 needs you<br/>assigned, @-mentioned, on the board;<br/>frozen: no agent touches it"]
    H -->|your comment: the decider rules on it| DEC
    H -->|you remove the label: try again| A
```

Agents per role, as configured on karnataka. Each role tries the least recently used agent first
and skips any that is resting: a usage limit rests an agent until the reset time its CLI reports.

| Role | Agents | Sees | Answers |
|---|---|---|---|
| worker | claude, claude-b, agy, kiro-sonnet, kiro-ergo, muse-spark, agy-gemini; fallback muse-ember, opencode | issue, discussion, ruling, CI logs or review | a summary; the daemon commits |
| reviewer | the same, never the PR's author | diff, issue, checks that have not passed | APPROVE or REQUEST_CHANGES |
| decider | opus, opus-b, agy-opus, kiro-opus | issue, discussion, PR, checks, why it is stuck | DIRECT, MERGE, CLOSE_ISSUE, RUN, WAIT_UNTIL or ESCALATE, with evidence |
| triager / scanner | the decider's / the reviewer's agents | an issue, or a repo | a verdict, or findings |
| plumber | the workers, then a reviewer | the last 6 h of clogs | a fix to hive-lite itself |

The plumber keeps the pipeline itself healthy: it finds the *cause* of a clog in hive-lite's own
code and files it, and the pipeline fixes it like any other issue, so the next item does not hit it.

```mermaid
flowchart LR
    LOGS[spoke logs and databases] --> DIG["digest: recurring clogs,<br/>stuck and parked items"]
    DIG --> PL(["plumber agent<br/>reads hive-lite's source,<br/>diagnoses the root cause"])
    PL --> ISS["issue in tuna-os/hive-lite:<br/>symptom, evidence, cause,<br/>done-when test (fingerprinted)"]
    ISS --> W(["worker agent<br/>fix + regression test"])
    W --> CI["CI: vet, gofmt,<br/>race suite"]
    CI --> RV(["independent reviewer"])
    RV -->|REQUEST_CHANGES| W
    RV -->|APPROVE| G{"guarded path?"}
    G -->|yes| PERSON[the maintainer's queue]
    G -->|no| MERGE[merge to main]
    MERGE --> DEP["deployer timer: build, restart,<br/>roll back if a spoke fails"]
    DEP --> LOGS
```

The stages as text:

```
issue labelled hive-lite/actionable
  → governor claims it (SQLite)                          010 → 020
  → worker runs in a sandbox, daemon pushes + opens PR   → 030
  → forge CI runs
  → independent reviewer runs on the head  (verdict in SQLite)
  → CI red / REQUEST_CHANGES → worker fix round          → 040 (stuck → decider → 045 needs-human)
  → CI green + APPROVE + not draft + no hold             → 050
  → merge gate: one merge per repo per tick              → 060
```

## Modules

| Spec module | File | Notes |
|---|---|---|
| Forge adapter | `forge.go`, `github.go` | GitHub REST, App or PAT auth, ETag-cached polls (a 304 is free against the rate limit) |
| Governor loop | `governor.go` | ticker + webhook kick; stage derivation, idle/busy/drain backpressure, daily budget, exponential backoff, leases |
| Merge gate | `governor.go` (`mergeGate`) | serialized, ≤1 merge per repo per tick, checks mode, CI, verdict on the exact head sha, draft, hold |
| State store | `store.go` | SQLite WAL: the spec's `beads` / `runs` / `audit_log`, plus internal tracking columns |
| Sandbox launcher | `sandbox.go` | **Crux off the shelf**: `crux/agentstep` runs each step (per-CLI flags, schema-checked JSON answer with a corrective retry, output scrubbing, deadline, transcript) over `crux/sandbox.PodmanLauncher` |
| Policy proxy | `proxy.go` | model traffic only: per-run token → real key, method/path allowlist, `audit_log`, idle-watchdog signal |
| Roles | `roles.go` | `worker` and `reviewer`; prompts inject ≤25 bullets of `.hive/facts.md` |
| Git broker | `workspace.go` | bare mirror per repo + fresh worktree per run; only the daemon fetches/pushes |

## Security model

- **Zero credentials in the sandbox.** Forge credentials never enter it: the
  agent edits a worktree and exits; the daemon validates the change (deny
  paths, verify command), commits and pushes. Model keys stay in the
  daemon: claude gets a per-run token through an `apiKeyHelper` in a per-run
  `CLAUDE_CONFIG_DIR`, and the proxy swaps in the real key. Crux additionally
  refuses to pass any `*TOKEN*`/`*SECRET*`/known-key env name into a container.
- **Sandbox**: rootless podman via crux — `--read-only`, `--cap-drop=all`,
  `--security-opt=no-new-privileges`, `--userns=keep-id`, pids and memory
  limits; writable mounts are only the worktree and the per-run config dir.
- **Separation of powers**: the reviewer is a separate run with a clean
  context, preferring a different agent than the author. Reviews are posted as
  `COMMENT` (an App cannot approve its own PR); the merge gate reads the
  verdict from SQLite, pinned to the head sha.
- **Audit**: every proxied model call (ALLOW/DENY) and every forge write.
  `hive-lite audit --tail 50`.

## Quiet on the forge

Internal tracking (stages, claims, retries, verdicts, backoff, spend) lives
in SQLite. The forge only carries what a human acts on:

- in: the labels people set (`actionable`, `hold`), human reviews, CI;
- out: the PR (`Closes #N`), one review when the reviewer approves
  (`post_reviews = "all"` posts every verdict), the merge, and — only when a
  bead gives up — one `needs-human` label and one comment. Removing that
  label is the retry signal.

No claim labels, progress comments or hidden markers. A failed worker run
touches nothing on the forge.

## Autonomy modes

| Mode | Forge writes | Merge |
|---|---|---|
| `advisory` | comments only (the proposed diff, on the issue); everything else is DENY in `audit_log` | never |
| `pr-hold` (default) | branches, PRs, reviews; the PR gets the hold label | after a human removes the hold label |
| `auto-merge` | same, no hold | CI green + reviewer APPROVE |

## CLI

```
hive-lite init                 # hive.toml + .hive/facts.md templates
hive-lite run                  # control loop, proxy, status page
hive-lite status               # mode, load, spend, beads (from the daemon, else the DB)
hive-lite hold|release o/r#N   # the hold label
hive-lite audit --tail 50
```

**Pipeline chart.** The status page (`listen`, at `/`) and `hive-lite status`
show a pyramid of beads per stage, in pipeline order. The left bar counts beads
that entered the stage under 6 hours ago (moving); the right bar counts beads
that have been there 6 hours or more (stuck), with the longest wait. A clog
shows up as a long right-hand bar. Hover a row on the page to see the stuck
beads. `/api/status` carries the same data as `pipeline` and `done_24h`. The
time in a stage comes from `stage_since`, which changes only when the stage
does, so retries and backoffs in one stage still count as stuck.

**Inference.** A role lists agents; hive-lite tries them least recently used
first, so work spreads across every source instead of draining the first.

- **Usage limits:** an agent that hits one rests until the limit resets, read from the CLI's message ("Resets in 26h23m47s", "limit reached|&lt;unix time>"); otherwise it rests 30 minutes. The item waits without losing a try.
- **Not set up:** an agent whose provider key is not set in the daemon, or whose `home_files` are missing, is skipped and shown as "not set up".
- **Fallbacks:** a `fallback = true` agent (a free tier) runs only when no other agent of the role can.
- **The status page** lists every agent with its state and when it was last used.

Two kinds of agent:

- **Proxied** (`backend = "claude" | "codex"`): the key stays in the daemon and the run gets a per-run token through the proxy.
- **Process** (`backend = "process"`, `cmd`): for a CLI that holds its own login (Antigravity's `agy`, opencode). `home_files` copies that login into the run's private HOME, so the agent can read it: it is the subscription's own token, not a forge credential. `$HIVE_LITE_HOME` names that HOME inside the sandbox. The runner image ships `agy`, `opencode` and `muse` at pinned, checksummed versions, plus `pi-kiro-api` (patched to take `KIRO_BASE_URL`). Kiro and muse take API keys, so they run proxied: the agent gets `$HIVE_LITE_BASE_URL` and a per-run token in `$HIVE_LITE_HOME/hive-lite-token`, and the key stays in the daemon.

**Tests first.** hive-lite is opinionated about tests:

- The worker writes the failing test before the fix (red, then green), names it in the PR, and runs the repo's static analysis on what it changes.
- The reviewer proves red-green by reverting the non-test part of the diff and running the new test. It requests changes when no test fails without the fix.

**Pause.** `hive-lite pause merge|close|all [why]` stops that class of write until `hive-lite resume`. While merges are paused, approved PRs wait. While closes are paused, a CLOSE_ISSUE ruling is posted as a proposal for a person. The pause is kept in SQLite, so only a person lifts it; a restart does not. The status view shows it.

**Backpressure.** Three rules keep a full repo from backing up the pipeline:

- **Admission:** a repo takes at most `max_queued` issues that have not started (default `max_open_prs` + 2). `max_open_prs_repo = { "owner/name" = N }` gives one repo its own PR cap, and that repo then queues N + 2. Further labelled issues wait on the forge, outside the pipeline, and the status page counts them ("N waiting for a queue slot").
- **Parked PRs resume:** a parked PR still holds one of its repo's PR slots. If it was parked only because the merge gate could not pass (red CI after the fix rounds, or no CI), hive-lite rechecks it every 10 minutes. Once its required checks pass, hive-lite removes `needs-human`, says so on the issue, and the PR goes back for review and the merge gate. A PR parked for a person's decision stays parked. The status page says when a repo drains because its slots wait on a person.
- **Only worked repos are counted:** the chart counts only the repos in `forge.repos`. Beads of a held repo are frozen where they were, so they are listed apart instead of showing as a clog.

## Measured (karnataka, 2026-12-16)

| Spec target | Bound | Measured |
|---|---|---|
| binary | 20 MB | 19.9 MiB stripped (crux + SQLite + TOML linked in) |
| code | 5,000 LOC | 3,034 (non-test) |
| sandbox cold start | 1.5 s | 0.25–0.29 s warm; ~26 s on the first keep-id start of a new image |
| control tick | 500 ms | 1–10 ms excluding forge round trips |
| end to end | — | issue → PR → reviewer APPROVE in 23 s (claude-haiku, local engine); 40 s in podman incl. first start |

## The decider: rulings instead of parking

Wherever hive-lite would park work for a human, a third role rules on the
maintainer's behalf (`[roles] decider`, Opus by default in `deploy/`):

| stuck because | before | now |
|---|---|---|
| the worker made no change (it does not know what is wanted) | 3 blind retries, then `needs-human` | the decider rules after the first |
| worker failed `max_retries` times | `needs-human` | ruling |
| fix rounds did not converge | `needs-human` | ruling |
| approved PR, repo reports no CI | `needs-human` | ruling (it can merge) |
| parked before the decider existed | stays parked | ruled on, label removed |

A ruling is one of: **DIRECT** (a binding direction the worker gets in its
prompt; on an open PR it triggers a rework round), **MERGE** (the
maintainer's approval of the PR head; never with failing CI, and with CI
pending the merge gate waits for green), **CLOSE_ISSUE** (already done,
obsolete, not wanted), or **ESCALATE** (hardware, secrets, money, legal).
Rulings are passive notice, not requests: the work goes on, and the person
reads what was decided and can overrule it. Each ruling is one public
comment on the issue (notification streams come after the PoC). A person is
asked to act only
after `max_decisions` rulings (default 3), or when the decider escalates;
removing `needs-human` then resets the count.

The decider's prompt states what the worker cannot do: it has no forge access
(no PR text, labels, CI reruns or merges) and must not touch workflows. When
the open PR is only part of the issue, the decider sets `keep_issue_open` and
hive-lite itself rewrites the PR's `Closes #N` to `Refs #N`. A session that is
cancelled, killed by the idle watchdog or lost to a backend error is an
outage, not a ruling. So is a run cut short when hive-lite stops (a deploy or
restart): it costs the item no try.

**Evidence.** Every ruling except ESCALATE lists the facts it rests on, as
items hive-lite can check: a file (and line) in the checkout, a commit, a PR
(merged or not), an issue, or a CI check on the PR head and its result.
hive-lite checks each one before it acts; a ruling whose evidence does not
hold is rejected and counts as a failed ruling. The ruling comment lists the
checked evidence with links. A claim about the world outside the repository
(a host, a service) is not evidence: such a ruling must escalate.

**Partial PRs.** A worker that does only part of an issue answers
`"partial": true`, and its PR says "Refs #N" rather than "Closes #N". When a PR
has merged and its issue is still open 15 minutes later (a partial PR, or one
that did not close it), hive-lite starts the next part, telling the worker
which PR merged last. When nothing is left, the worker says so and the decider
closes the issue.

**Merge conflicts.** When GitHub refuses a merge because the branch conflicts
with its base, hive-lite does not retry it. It runs a conflict round: it merges
the base into the PR branch itself, and the worker resolves only the conflict
markers. The result is a real merge commit, pushed without force. A clean merge
needs no agent. The new head then goes through CI and a fresh review as usual. When the
base is already in the branch (GitHub can report a conflict for a moment after
a round pushes), the round pushes nothing and the merge is retried shortly.

## Intake: the top of the funnel

Without intake, hive-lite only works issues that someone else already marked
actionable. `intake.go` adds two jobs. They run beside the governor, at most
`intake.parallel` at a time per spoke (default 2), on the worker's agents
unless `roles.triager` or `roles.scanner` names others.

**Triage** (`[intake] triage = true`) takes an open issue that has no stage
label. It also takes issues marked `stage/040-covered-by-pr` once no open PR
refers to them, and issues marked `stage/045-needs-decision` after they change.
The agent reads the issue against a checkout of the default branch and returns
one of four verdicts:

| Verdict | What hive-lite does |
|---|---|
| ACTIONABLE | Comments a "Done when" a reviewer can check, and labels the issue `stage/010-actionable`, which the feeder picks up. |
| NEEDS_DECISION | Comments the question, its options and a recommendation, and labels the issue `stage/045-needs-decision`. It asks only once. When someone answers, the issue is triaged again. |
| CLOSE | Closes the issue, but only on evidence that hive-lite checks, the same check as a decider's close. |
| SKIP | Writes nothing on GitHub. Used for trackers, epics and discussions. |

A verdict is stored in SQLite (`triage`) and kept until the issue changes, so
each issue costs one run.

**Scan** (`scan_hours = 24`) runs on a repo with fewer than `scan_below`
actionable issues (default 5), at most once every `scan_hours`. The agent runs
the repo's tests and linters on the default branch and looks for:

- failures, including the default branch's failing checks;
- bugs it can demonstrate;
- missing tests or fuzz targets;
- documentation that contradicts the code.

The rules favour red-green TDD, static analysis, fuzzing and mutation testing.
A scan files at most `max_findings` (default 3) issues, labelled
`stage/010-actionable`, each with a "Done when". Each finding is filed once: its
fingerprint is kept in SQLite (`findings`) and in a marker in the issue body.
Scans skip anything an open issue already names.

`hive-lite status` shows a 24-hour count of verdicts and filed findings.

## The maintainer's queue: what truly needs you

Some work only a person can do: runs on a physical machine, a workflow edit, a publishing run, a
call that is theirs. When an item escalates, hive-lite (`queue.go`):

- assigns it to `governor.maintainer` and @-mentions them, so GitHub notifies them;
- adds it to one org-wide project board, `governor.queue_project` (created on first use), so the
  queue is a single clear list outside the noise of watched repos;
- freezes it: no decider, no stall sweep, no triage or scan, no feeder. A parked PR's CI is still
  checked (no agent runs), and it leaves the queue by itself once the merge gate passes.

The item leaves the queue when the maintainer acts:

- **They comment on the issue:** their comment is the answer, and the decider rules on it with
  fresh rulings.
- **They remove the needs-human label:** hive-lite tries again from the start.

## Workflow edits and their safety check

By default agents may not change `.github/workflows/`, so CI work goes to a person. With `governor.allow_workflows = true`, agents may change workflows and composite actions (James, 2026-12-18). Every PR that touches `.github/workflows/` or `.github/actions/` then passes two extra checks on its exact head SHA, besides the normal review (`workflows.go`).

**A deterministic gate.** It refuses the change, which triggers a fix round, when the change:

- adds a `pull_request_target` or `workflow_run` trigger;
- broadens `permissions` (`write-all`, or a new `: write` scope);
- puts `${{ github.event.* }}` or `${{ github.head_ref }}` inside a `run:` script;
- uses new `secrets.*` or `secrets: inherit`;
- stops producing a check the branch rule requires;
- adds a third-party action not pinned to a full commit SHA;
- disables a job with `if: false`;
- deletes a workflow that runs on `pull_request` or `push`.

**A workflow security review.** A decider agent (never the author) reviews the change for exposed secrets, excess privilege, supply chain, weakened CI gates and cost blowups. Its objection blocks like the reviewer's: the approval counts only when both reviews approve.

The merge gate re-runs the deterministic gate before merging, and a decider MERGE ruling cannot bypass either check. An explicit `deny_paths` still wins over `allow_workflows`.

## RUN and the plumber: the pipeline unclogs itself

**RUN** is a ruling for items whose next step is a CI run no agent can start or wait for. The decider names a workflow, a ref (the default branch or the PR's head) and inputs. hive-lite refuses a run that would publish: an input that publishes and isn't set to "false", a value that publishes, or publish steps in a workflow that has no input to turn them off (local workflows it calls are checked too). With `governor.allow_publish = true` (karnataka's spokes: James, 2026-12-18) a RUN may publish, and the decider is told to prefer a testing or pre-release target. It then dispatches the run, or waits for the next one GitHub starts (a nightly, say), and gives the decider the run's conclusion, jobs, failed-job log tails and artifact names to rule on again (`plumb.go`).

**WAIT_UNTIL** is a ruling for items that need time to pass, such as a 7- or 14-day before/after comparison. The decider gives `{"until": "<RFC 3339, at most 30 days ahead>", "then": "<what to check>"}`. The item rests in `046-waiting`: it is not escalated, not on the maintainer's board, uses no ruling, and the stall sweep ignores it. Nothing dispatches it before the date. After the date it goes back to the decider with the note, often for a RUN that takes the measurement. A date past 30 days, or a missing `until` or `then`, is refused.

**The stall sweep** sends any item that has sat over 6 hours in a PR stage, with nothing running, to the decider (or to a person once its rulings are spent). No item stays in a stage forever.

**The plumber** is hive-lite's self-improvement loop (`plumber.go`), run hourly by one spoke (`[plumber] repo = "tuna-os/hive-lite"`). It diagnoses; the pipeline fixes:

1. It reads the clogs of the last 6 hours: recurring failures from every spoke's log (counted once per kind), and items stuck or parked, from every spoke's database.
2. An agent (the decider's model) reads hive-lite's own source and picks the one recurring clog with the most impact whose cause is in hive-lite.
3. It files an issue in hive-lite's repo with the symptom (counts, items, log lines), the evidence (file:line), the root-cause hypothesis and a "done when" naming the regression test. A fingerprint marker means it never files the same cause twice.
4. The issue is labelled actionable, and the normal pipeline fixes it: a worker's PR, CI (vet, gofmt, the race suite), an independent review, fix rounds, the merge gate.
5. A change to a guarded path (`governor.guarded_paths`: the proxy, sandbox, publish and workflow gates, the plumber, the GitHub client) is never merged by hive-lite; it goes to the maintainer's queue.
6. `deploy/hive-lite-deploy.sh` runs every 10 minutes from a user timer. It builds whatever lands on `main`, restarts the spokes and rolls back if one doesn't stay up.

**Measuring it from outside:** `scripts/speed.py` reads GitHub only and compares hive-lite with the full hive. PRs from `hive-lite/*` branches count as hive-lite's, PRs from the Apps' other branches as the full hive's. It reports merges and issues closed per day, PR cycle time, unmerged closes, issues reopened after a merge, and PRs a person had to commit to.

## Contributors (opt-in)

With `[contribute] enabled = true`, hive-lite serves the full hive's external-contributor queue
(`contribute.go`, `contribute_ws.go`). It speaks the same protocol (1.4), so a contributor relay
(`ghcr.io/hivecommons/hive-contributor`, `bin/contributor-relay.js`) works against hive-lite
unchanged. The repository's tests run the real relay against it when `HIVE_LITE_RELAY_JS` and
`NODE_PATH` are set.

- **Endpoints:**
  - `POST /api/contribute/register`: a self-asserted login becomes a newcomer; the token is shown once.
  - `GET /api/contribute/status`: what an idle relay polls.
  - `GET /api/contribute/ws`: the relay protocol. A relay configured with `wss://<host>/contribute`
    connects here by itself.
- **Work:** hive-lite's own ready queue, longest waiting first. It never offers an item that is
  waiting on the decider, on a person or on a RUN. A decider's binding direction goes into the
  task prompt.
- **Leases:** a lease keeps hive-lite's own workers off the item. It ends after 30 minutes without
  progress or 4 hours in all. The issue gets the full hive's `hive:claim` marker.
- **Credential:** after `task_accepted`, the relay gets an installation token scoped to the task's one
  repository and the tier's permissions. hive-lite re-mints it before 55 minutes.
- **The PR:** hive-lite checks it is open, targets the default branch and was written by the
  contributor. It stamps the full hive's `-- hive:` attribution line, labels it `author/clanker`,
  and the PR joins the pipeline: the same reviewer and merge gate as every PR.
- **Fix rounds:** hive-lite never pushes to the contributor's fork. A fix round goes back to the
  author as a `fix-pr` task. If the author has been gone 15 minutes, hive-lite adopts the PR into
  its own `hive-lite/<issue>` branch, with `Co-authored-by` credit, and closes the original with
  a pointer.
- **Trust:** the full hive's tiers. A newcomer becomes a contributor after 5 verified PRs;
  trusted and merger are an operator's call.

  | Tier | Token | Tasks per hour / day / at once |
  |---|---|---|
  | newcomer | issues | 3 / 10 / 1 |
  | contributor | issues, contents, PRs | 10 / 50 / 2 |
  | trusted, merger | + checks (read) | 30 / 200 / 5 |
  | advisor | read only | no tasks |
  | revoked | refused at the handshake | |

  No tier skips review. Trust is per spoke, as in the full hive.
- **CLI:**
  - `hive-lite contributors list`
  - `hive-lite contributors set-tier <login> <tier>`
  - `hive-lite contributors import <dir>`: the full hive's profile JSON files, once. Token hashes are
    kept, so relays already registered there connect without registering again.

Not carried over from the full hive: the leaderboard, evals, standby lanes, repo-scope
negotiation, quota holds, federation, and dashboard UIs. A relay that asks for them is answered,
or its frame is ignored.

**Registering:** see [CONNECT-AN-AGENT.md](https://github.com/tuna-os/hive-lite/blob/main/CONNECT-AN-AGENT.md). An agent registers with an operator's single-use invite code (`hive-lite contributors invite <login> [tier]`), or with its own GitHub token as proof of identity. The full hive takes the login on faith; hive-lite does not, so a stranger cannot register as someone else and be handed an App token.

## Roadmap

hive-lite's aim: lite on tokens, lite on RAM, disk and CPU, lite on options
and features, and very fast at being an AI maintainer for a project.

### Gate: prove it is a smaller, faster hive

Nothing below starts until the production race against the full hive
(2026-12-16, 12 matched issue pairs, `~/.local/share/hive-lite/race/` on
karnataka) shows, at day 7, on the same rules for both arms:

- at least as many matched issues merged, and faster;
- no worse on quality: reverts and follow-up fixes within 7 days, CI on the
  default branch after merge, and a blind review of every merged PR;
- far less of everything else: tokens per merged PR, RAM, forge writes and
  API quota.

### Next: hive-lite on your own computer, set up by your agent

The goal: a non-technical person gives an agent one prompt, and hive-lite
then maintains their project for them on their own Windows, macOS or Linux
machine.

- **Agent-first, through MCP.** `hive-lite mcp` is a stdio MCP server, the
  interface Claude Desktop, the Codex desktop app, Antigravity and Copilot
  all speak. Its tools: set up a project, see status, say what you want
  (becomes an issue), see what was done. The agent is the user interface;
  there is no new app to learn.
- **One setup prompt.** It is published with the release and is the whole
  install guide. For example: *"Set up hive-lite to maintain my project
  in ~/code/myapp: install it, connect it to you, and have it start on
  login."* The agent then:
  1. downloads the single static binary (already CGO-free: pure-Go SQLite);
  2. runs a non-interactive `hive-lite init`;
  3. signs in to GitHub with the device flow;
  4. adds hive-lite to its own MCP config;
  5. installs a login service (launchd, systemd `--user`, or Task Scheduler).
- **The user's own subscription.** The worker, reviewer and decider run
  through the agent CLI the user already has signed in (claude or codex), so
  setup never handles an API key.
- **Sandbox without podman.** Laptops rarely have podman. The `local` engine
  (an isolated worktree with no forge credentials) becomes the default, and
  a container is used only when one is already there.
- **The decider informs; it does not wait.** Design rule: the decider rules
  and tells the person afterwards, so no work waits on them. They step in
  only to overrule (revert, reopen, or give a different direction) or when
  an item needs their hardware, account, money or a legal call.
- **Notification streams (after the PoC).** Today each ruling is one comment
  on the issue. Later: a stream of what was decided and done (a digest, a
  feed or a desktop notification), never a queue of questions.
- **Lite stays lite.** Defaults over options: one repo, auto-merge with
  green CI, a budget cap. Every new knob has to earn its place.

## Compared with the full Hive (karnataka, 2026-12-16)

Same host, same org, same Claude token. Hive figures are the live school and
reef spokes (podman stats, their `/api/status`, GitHub search); hive-lite
figures are the live `hive-lite@school`/`@reef` instances and an offline
replay of 8 issues the hives had already solved (base commit only, leak
checked; `bench_test.go`).

| | school | reef | hive-lite |
|---|---|---|---|
| RAM | 3.3 GB | 1.7 GB | 30 MB |
| binary / image | 148 MB / 7.8 GB | same | 20 MB / 4.7 GB runner |
| Go code | 1.25 M lines | same | 3.0 k lines |
| config | 1,134-line runtime YAML | — | 56-line TOML |
| PRs merged, last 24 h / 7 d | 0 / 21 | 16 / 86 | (advisory; replay below) |
| issue → merge, median | 35.6 h | 14.7 h | — |
| issue → reviewed PR | — | — | 23 s median (replay) |
| agent sessions, 24 h | 1,753 | 2,039 | 2 runs per task |
| tokens, 24 h | 6.5 B | 10.8 B | — |
| tokens per task | — | ~675 M per merged PR | 0.22 M median (replay) |
| cost per task | — | — | $0.11 mean, claude-reported |
| bot forge writes per task | median 11, max 73 (30 d) | — | 3 by design (PR, review, merge) |
| GitHub API quota used | ~1,990/h | ~1,920/h | ~0/h idle (ETag 304s); 34 calls per cold start |

Caveats: replayed issues were written, very prescriptively, by the hives'
own agents, so the replay measures execution, not discovery; no real-CI
fix rounds or human review loops were replayed; hive token totals cover
every agent (triage, review, planning), not only PR authors.

## Deviations from the spec, and why

- **Multiple repos per daemon** (`forge.repos`), not one: tuna-os has many.
- **Forge writes are brokered after the run, not proxied during it.** The
  sandbox never talks to the forge at all, which is stricter than a git
  proxy and needs no receive-pack parsing.
- **Network**: pasta maps only host loopback to `169.254.1.2` for the proxy,
  but pasta does not filter other egress. The sandbox holds no credentials, so
  egress is an exfiltration path for repository content only. Follow-up: an
  `--internal` podman network with a dual-homed proxy.
- **Idle watchdog** uses model traffic seen by the proxy (5 s poll), not
  stdout: `claude -p --output-format json` prints nothing until it finishes.
- **Agents**: one table per agent and `[roles]` fallback lists, rather than
  `[agents.worker]`/`[agents.reviewer]`; a quota error cools an agent for 30 min.
  A usage limit is not the item's fault: the item waits for the agent to cool
  down and does not use up a try or a ruling. On subscriptions, set
  `budget_usd_daily = 0` (no dollar cap) and let the usage limits stop work.
- **Forgejo** is not implemented yet.
- **Runner image** (`deploy/Containerfile.runner`, 4.4 GB) is Fedora with the
  agent CLIs and the toolchains the tuna-os repos build with: Rust via rustup,
  gcc/clang, the GTK 4, libadwaita, GStreamer and WebKitGTK headers, Go, Node,
  Python, headless LibreOffice and xvfb-run. Fedora rather than Debian because
  gtk-office-suite needs GTK 4.20+ and libadwaita 1.8+. It has no podman and
  no KVM; the worker prompt says so and asks for the part it can do, with CI
  confirming the rest.
- **Build cache** (`[sandbox] cache_dir`): one host directory shared by every
  run, holding rustup toolchains, cargo crates and a target dir per repo, so a
  toolchain pin installs once and later builds are incremental. crux mounts it
  as `VenvEntryDir`, the one mount it labels `:z` (shared), because concurrent
  runs use it; an ordinary mount gets `:Z` and would lock the others out.

## Crux gotcha

`crux/sandbox.PodmanLauncher` passes env to podman **by name** (`--env K`),
so podman itself runs with the step's env. Never put `PATH`, `HOME`, `XDG_*`
or `TMPDIR` in a step's env; host variables podman needs go in
`agentstep.Host.EnvAllowlist`, which reaches the podman process but not the
container.

## Tests

```
GOWORK=off go test -race ./...                                  # fake forge, local git remote
LITE_REAL_CLAUDE=1 CLAUDE_CODE_OAUTH_TOKEN=... go test -run RealClaudeThroughProxy
LITE_REAL_PODMAN_IMAGE=localhost/hive-lite-runner:poc CLAUDE_CODE_OAUTH_TOKEN=... go test -run RealClaudePodman
```

The suite asserts the exact list of forge writes on the happy path (one PR,
one review, one merge) so status spam cannot creep back in.

## Deploy (karnataka, rootless)

See `deploy/hive-lite.service` and `deploy/hive.toml.tuna-os`. It runs as a
`systemd --user` service beside the `hives` stack and shares nothing with
it: its own labels (`hive-lite/*`), ports `127.0.0.1:3107` (status) and
`:3108` (proxy), and state in `~/.local/share/hive-lite/hive.db`. It does
not follow the hives' bihar/karnataka failover lease.
