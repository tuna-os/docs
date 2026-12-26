---
sidebar_position: 17
title: "Community workflow"
---

## Issue flow

`filed → needs-triage → triage accepted → done`

| Stage | Meaning |
|---|---|
| `filed` | Issue opened; `needs-triage` applied automatically by Prow |
| `categorized` | `/area <area>` or `/kind <kind>` applied by contributor or triager |
| `triage accepted` | `triage/accepted` added via `/triage accepted` by maintainer or triage team |
| `done` | Issue closed after three verifies or maintainer override |

### Triage signals

- Issues open with `needs-triage` until accepted with `/triage accepted`
- Issues must have a kind label (`kind/bug`, `kind/feature`, etc.) or Prow applies `needs-kind`
- Categorization is managed via `/area <area>`
- Priority is assigned via `/priority critical-urgent` or `/priority important-soon`
- `report: attached` means the diagnostic bundle from `ujust report` is present. Prioritize it over reports without diagnostic data
- Multiple user confirmations (`ujust confirm`) indicate reproduction across distinct hardware instances
- Post-fix evidence on hardware (`ujust verify`) helps maintainers confirm bug resolution

### Data donation pattern

`ujust report` is a deliberate data donation. The Report a Problem app shows you the scrubbed payload before anything is published, then files the issue itself with your `gh` login and attaches the report to it (a secret gist only when GitHub refuses the artifact). That is not telemetry.

`ujust confirm` adds another hardware instance without opening a duplicate. `ujust verify` adds post-fix evidence on real hardware and moves the issue toward closure.

**`flow/agent-donation` issues:** write the report as a comment, cite sources, close the issue. Do not open a PR.

## Prow bot

Ohio uses Prow (`.github/workflows/prow.yml`).

| Comment | Who can use it | Effect |
|---|---|---|
| `/kind <kind>` | anyone | Adds `kind/<kind>` (`bug`, `regression`, `security`, `feature`, `documentation`, `cleanup`) |
| `/area <area>` | anyone | Adds `area/<area>` (`desktop`, `flatpak`, `gaming`, `hardware`, `installer`, `dx`) |
| `/triage accepted` | triage team / maintainers | Adds `triage/accepted`, clearing `needs-triage` |
| `/priority <priority>` | triage team / maintainers | Sets `priority/critical-urgent` or `priority/important-soon` |
| `/label blocked` | triage team / maintainers | Adds `blocked` label |
| `/hold` | anyone | Adds `hold` label |
| `/assign [@user]` | anyone | Assigns contributor or self |
| `/unassign [@user]` | anyone | Unassigns contributor or self |
| `/lgtm` | approvers in OWNERS | Approves PR / marks LGTM |
| `/approve` | approvers in OWNERS | Records approval in OWNERS hierarchy |

## Hive

Copy `files/hive/hive-project.yaml.example` to `/etc/hive/hive-project.yaml` and load `files/hive/agent-policies/` as per-agent CLAUDE.md overrides.

## Labels

| Label | Meaning |
|---|---|
| `needs-triage` | Awaiting triage — comment `/triage accepted` |
| `needs-kind` | Missing kind — comment `/kind <kind>` |
| `triage/accepted` | Scope accepted; ready for work |
| `priority/critical-urgent` | Urgent priority |
| `priority/important-soon` | High priority |
| `kind/bug` / `kind/feature` / `kind/cleanup` / `kind/documentation` / `kind/regression` / `kind/security` | Change category |
| `area/desktop` / `area/flatpak` / `area/gaming` / `area/hardware` / `area/installer` / `area/dx` | Area of codebase |
| `blocked` | Blocked on human input or external dependency |
| `hold` | Paused work; do not merge or automate |
| `do-not-merge` | Do not merge |
| `lgtm` | Approved by maintainer / reviewer |
| `approved` | Approved by OWNERS approver |
| `tests:pass` | e2e tests passed |
| `flow/agent-donation` | Investigation request — report comment, not code |
| `flow/project-report` / `flow/issue-review` / `flow/pr-review` | Hive scanner flow routing |
| `needs-human/agent-oops` | Agent error — do not touch; humans only |

## Image stream and branch model

Ohio uses trunk-based development. `testing` is the default branch and
integration trunk. Changes merge there through pull requests that pass
`test.yml` and `validate.yml`. Stable promotion moves `:stable` to the digest
of a published `:testing` build; it never builds from `main`.

```text
daily schedule or manual dispatch
  → build-ohio.yml (multi-runner build on tuna-os/bst-ci)
      ├─ :testing, :testing-YYYYMMDD, :latest, :nightly, :nightly-YYYYMMDD, :<sha>
      └─ cosign keyless and tuna-os key signatures
  → build-iso.yml (live ISO and boot gate)

promote-stable.yml (manual, or auto-promote-stable.yml)
  → ISO and install gates
  → :stable by digest
```

Ohio has no `next` stream.

**All normal PRs target `testing`.** Stable promotion does not move `main` or
require any merge into it. See [the CI reference](https://github.com/tuna-os/ohio/blob/testing/docs/ci.md#stable-release). Confirm live branch
protection and required checks in GitHub rather than copying them into
documentation.

### Branch flow for contributors

```bash
# Branch from upstream/testing (the development trunk)
git checkout upstream/testing -b feat/my-change

# Work, validate, commit
just validate
git commit -m "feat(oci): ..."

# Push and open PR against testing
git push upstream feat/my-change
gh pr create --repo tuna-os/ohio --base testing
```

- [freedesktop-sdk](https://gitlab.com/freedesktop-sdk/freedesktop-sdk)
- [gnome-build-meta](https://github.com/GNOME/gnome-build-meta) — branch `gnome-51`
- [Ohio issues](https://github.com/tuna-os/ohio/issues)
- [Dakota (upstream)](https://github.com/projectbluefin/dakota) — Ohio's fork parent
