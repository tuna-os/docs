---
sidebar_position: 21
title: "tuna os deployment topology"
---

This page tells an operator or contributor what each Tuna OS host does. It
also says which facts this repository records and which it does not. It gives
more detail than the [deployment table](https://github.com/tuna-os/hive/blob/v4/README.md#tuna-os-deployment) in the
README.

Anything marked **Not recorded here** lives on the host or with the owner. Ask
the owner. Do not guess it.

## The hosts

| Host | Role | Hive ID | ACMM level |
| --- | --- | --- | --- |
| [hub.tunaos.org](https://hub.tunaos.org) | Hub. It lists the spokes and serves the public [contribution guide](https://hub.tunaos.org/#contribute). | Not applicable | Not applicable |
| [school.tunaos.org](https://school.tunaos.org) | Spoke "School": OS, image builds, and installers | `hive-school-tunaos` | 6 |
| [reef.tunaos.org](https://reef.tunaos.org) | Spoke "Reef": applications and distribution | `hive-good-frog` | 6 |
| [hive.tunaos.org](https://hive.tunaos.org) | Alias for School. It is not a third hive. | `hive-school-tunaos` | 6 |

The Hive IDs and ACMM levels come from the hub snapshot kept as a test fixture
in `tools/hive-health/testdata/hub-activity.json` (generated 2026-09-26). The
live value is in `https://hub.tunaos.org/activity.json`. The level can change.

A third spoke, `hanthor` (`hive-slim-hare`, ACMM 5 in the same snapshot), and
the `reilly` entry in `tools/hive-health/targets.json` are not part of the
public pair of Tuna OS hives. The health probe watches `reilly`, and the README does not
list it.

## Purpose of each hive

- **School** works on the OS side: image builds, installers, and the ISO
  publish. Its `iso-weekend` freeze window pauses the architect, strategist,
  and outreach agents on days 6 and 7 of a 7-day cycle. This occurs before the
  ISO publish on Sunday at 22:00 UTC. See the pilot-patch table in
  [FORK.md](https://github.com/tuna-os/hive/blob/v4/FORK.md#what-the-fleet-runs).
- **Reef** works on applications and distribution.
- **Hub** does no agent work. It collects spoke heartbeats and shows them on
  one page. See [hub-deployment.md](https://github.com/tuna-os/hive/blob/v4/src/docs/hub-deployment.md).

## Repository assignment

**Not recorded here.** Each hive reads its repository list from its own
configuration on the host. This repository holds no per-hive copy. We know two
facts:

- `tuna-os/hive` is in the repository list of both School and Reef
  ([tools/hive-health/README.md](https://github.com/tuna-os/hive/blob/v4/tools/hive-health/README.md#the-issue)).
  Either hive can pick up an issue here.
- [tuna-os-agent-personas.md](https://github.com/tuna-os/hive/blob/v4/docs/tuna-os-agent-personas.md) describes the five
  domains of the 62 `tuna-os` repositories. It is a proposal. It does not
  assign a domain to a hive.

To see the live list, sign in to the hive dashboard. It needs authentication.

## Failover and redundancy

The hives are independent. A failed hive does not move its work to the other
one. The coordination that does exist is:

- All three services run as Docker Compose services on one VPS under
  `/srv/hives`. A host failure takes down the hub, School, and Reef together.
  See [FORK.md](https://github.com/tuna-os/hive/blob/v4/FORK.md#where-the-fleet-runs).
- Each spoke sends heartbeats to the hub. A spoke that cannot authenticate
  shows as offline on the hub.
- Volunteer machines that use the relay alternate between eligible School and
  Reef hives after each task. If one hive has no work, the relay continues
  with the other. See the README.
- Recovery of the hub is in [HUB_DISASTER_RECOVERY.md](https://github.com/tuna-os/hive/blob/v4/docs/HUB_DISASTER_RECOVERY.md).

## Contact and on-call

**Not recorded here.** There is no on-call rotation in this repository. These
routes exist:

- Hive health problems: the `hive-health` workflow opens an
  `[operations] Hive health: ...` issue here for each hive that fails. It
  closes the issue when the hive recovers.
- Problems in Hive code: report them upstream. See
  [FORK.md](https://github.com/tuna-os/hive/blob/v4/FORK.md#where-to-send-things).
- Only the fork owner can change a live hive. Agents may diagnose, comment,
  and open a PR, but they do not change the live hive.

## Runbook

**Check that a hive is up.** Send `GET /api/health` to the host. It returns
`{"status":"ok"}`.

**Run the full probe.** From `tools/hive-health`, run `go run .`. Use
`-only school` or `-only reef` for one hive. The probe is read-only. See
[its README](https://github.com/tuna-os/hive/blob/v4/tools/hive-health/README.md).

**See which binary a hive runs.** The image tag does not say. Read the
"What the fleet runs" table in [FORK.md](https://github.com/tuna-os/hive/blob/v4/FORK.md#what-the-fleet-runs).

**Update a hive.** Roll out to Reef first as a canary, then School. The
rollout history in FORK.md shows this order. The update steps themselves are on
the host and are **not recorded here**.

**Check how far the fork is behind upstream.** See the
[upstream sync section](https://github.com/tuna-os/hive/blob/v4/FORK.md#staying-current-with-upstream) in FORK.md.

## Hive v7 and backend lanes

**The team defers v7.** Maintainer decision on
[#317](https://github.com/tuna-os/hive/issues/317): do not create a `tuna/v7`
branch. Do not move School or Reef to v7 before upstream `hivecommons/hive`
cuts a first `v7.x` release. That release must have a `v6 → v7` section in its
`UPGRADE.md`. Check upstream once a week at most. Comment on the issue only
when the v7 release state changes.

**Order of the v7 move.** When v7 is ready, move School first. Check
that the contributor relay reconnects and tasks complete, then move Reef.
Rollback is the previous image tag.

**Backend lanes do not wait for v7.** Apply them on the current v6 line. The
Claude backend is on pause for quota until 2026-12-15, so lanes use `muse`, `kiro`
(through `pi` and `pi-kiro-api`, `KIRO_API_KEY`) or `opencode`. Verify `muse`
and `opencode` with a live task each. The live lane assignments and cluster
apply are **not recorded here**; they are operator actions on the host.
