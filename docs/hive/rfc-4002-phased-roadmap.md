---
sidebar_position: 18
title: "rfc 4002 phased roadmap"
---

Status: hold-gated draft · Owner: strategist · Refs: #4002, #5555, #4000

RFC #4002 proposes making the conversation the durable state and each agent
turn a re-entrant, plain function call. It touches the core execution loop of
every agent. This document phases the delivery so partial work cannot land
against the existing model without a migration story.

## Compatibility contract (must hold in every phase)

A re-entrant turn MUST be able to reconstruct everything it needs from:

1. **The conversation** — the ordered operation list (LLM call, tool-approval,
   tool-execution, compaction, elicitation, max-turns, retry, subagent-sync,
   hooks) persisted outside the process.
2. **A structured turn return** — each turn ends with a serializable result.
   No in-process coroutine keeps state between turns.
3. **The existing session/context model** — until Phase 3, the current
   in-process loop stays the default. The re-entrant path is opt-in.
   It must not change visible behavior for agents that do not opt in.

A change that breaks the turn loop needs an UPGRADE.md entry (see PR #5559)
before it ships.

## Already delivered before implementation

The investigation work is intentionally separate from rollout:

- **Stage 1: state inventory shipped.**
  [`src/docs/design/agent-turn-model.md`](https://github.com/tuna-os/hive/blob/v4/src/docs/design/agent-turn-model.md)
  documents hive's current agent-loop/state model and the in-process state that
  would not survive a process restart.
- **Stage 2: prototype shipped.** The isolated `pkg/turn` prototype demonstrates
  a re-entrant `Step` over a serialized conversation envelope with journaled
  external effects. Nothing connects it to the live tmux loop or contributor relay.
- **Step 3: handoff evaluation documented.**
  [`src/docs/design/agent-turn-handoff.md`](https://github.com/tuna-os/hive/blob/v4/src/docs/design/agent-turn-handoff.md)
  records the result of the handoff study: do not add a queue yet. First fix or
  reuse durable ownership. Do not add another store for durable state.

These shipped artifacts do not change runtime behavior. They are the evidence
base for the opt-in rollout below.

## Phase 1 — Contributor agents only (opt-in)

- Connect one path of the contributor agents to the re-entrant turn envelope
  behind an explicit opt-in flag.
- Contributor agents are the lowest-blast-radius fleet: sessions are short,
  externally driven, and already tolerate reconnects (see #5090 flap history).
- Validate the compatibility contract end-to-end. Check the persisted envelope
  and the structured return. Check that no in-process state remains between
  turns. Check that agents that did not opt in see no change.
- **Gate to Phase 2:** all of these must hold.
  - Contributor-agent CI shows zero regressions for 2 weeks in a row.
  - A handoff ran at least once across a process restart in a live hive.
  - No journal entry that is ambiguous and unreconciled completes as success.

## Phase 2 — All background agents (opt-in per agent)

- Extend the opt-in path to every class of background agent. These are scanner,
  quality, architect, security, guide, strategist, reviewer, and other
  non-contributor agents that a schedule or manager drives. This is not a partial background
  rollout. At Phase 2, the whole background fleet has an opt-in path.
- Integrate #4000 (tool-approval as an explicit, ACMM-gated operation) as a
  first-class operation in the turn list. It is one operation in this
  umbrella model. Do not ship it separately.
- Keep the legacy in-process loop as the default. Keep it available while
  each agent that opts in removes compatibility issues.
- **Phase-2 success gate:** all of these must hold.
  - The flag stays on for two release cycles, in at least three classes
    of background agent.
  - Durable resume works across a spoke roll.
  - Failed or duplicated external effects do not increase against the
    legacy loop.

## Phase 3 — Default for all agents

- Flip the default; retain the legacy loop for one deprecation release.
- Ship operator migration guidance in UPGRADE.md at the major-version boundary
  where the default changes.
- Remove the legacy loop only after the deprecation release. Also test the
  rollback guidance on a live spoke first.

## Version targeting

The delivered investigation artifacts and Phase 1 work with v5. They are
documentation, a prototype, and an opt-in pilot for contributors. They do not
change the default.
Phases 2–3 target v6 unless the v5 GA bar (#5622) explicitly pulls them in.
This RFC is not a v5 GA blocker.

## Out of scope

- Queue selection and transport for cross-node handoff, until we settle
  durable ownership.
- State-triggered hooks proposal (separate RFC; same umbrella).
