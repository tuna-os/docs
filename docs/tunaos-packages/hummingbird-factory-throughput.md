---
sidebar_position: 32
title: "Hummingbird factory timeout investigation"
---

The two scheduled runs show a workload-size problem, not a failed partial
resume. Run [49729491452](https://github.com/tuna-os/tunaos-packages/actions/runs/49729491452)
took 10h33 overall: both initial hummingbird jobs ran for about 1h55 and
failed, then `-c1` and `-c2` continuations ran. The x86_64 `-c2` hit the
six-hour job limit. Run
[49902903150](https://github.com/tuna-os/tunaos-packages/actions/runs/49902903150)
took 17h21: x86_64 build-0 ran about five hours, while the aarch64 build-0
and continuation jobs hit the six-hour limit. These runs report action-cache
misses, so the chains had to build rather than restore a completed result.

The cells in `manifests/package-builds.yaml` each point at the same
`build-order-hummingbird-desktops.yml` and build its full order. That order
has 30 sequential tiers and 761 package entries; `canary_tiers: bootstrap-00`
limits only canary builds, not the scheduled full-chain cells. Sibling
build-chain cells finish in roughly 110 minutes, while hummingbird must build
hundreds more packages across its dependency layers.

The partial-resume seam was active: run 497's “Resume from a previous
attempt's partial output” step succeeded for the initial hummingbird jobs,
and both runs produced multi-gigabyte `-partial` artifacts and `-c1`/`-c2`
artifacts. Run 499's x86_64 artifact grew from 2.58 GB after build-0 to
3.18 GB after `-c1` and 3.19 GB after `-c2`. The current planner gives a
full-chain cell only two continuations, and each continuation is serialized
after its predecessor to restore and extend that same partial. Therefore
the three six-hour jobs can still exhaust their combined budget before the
761-package chain completes.

GitHub's unauthenticated run and job metadata exposes job timing, timeout
annotations, cache-miss notices, and artifact sizes, but not the failed-step
log bodies (the logs endpoint returns 403 without a token). The available
evidence does not identify a specific failing RPM; the change therefore
addresses the demonstrated scheduling ceiling instead of guessing at a
package fix.

Both hummingbird cells now request five continuations, while all other cells
retain the existing two. The factory chains up to six 360-minute jobs for
those cells. Each resumed attempt uses the existing action-key check and
`<base_id>-partial` artifact, and the gate still requires the final occupied
continuation to succeed. This raises hummingbird's same-run ceiling from
three to six resumable attempts without increasing sibling-family work.
