---
sidebar_position: 17
title: "Self-hosted CI runners (karnataka)"
---

Most `ci` lanes run on self-hosted GitHub Actions runners on `karnataka`, the
k3s node that also hosts KubeVirt, corral-web and the `punjab` VM. GitHub's
own runners are still used for fork pull requests, for the lanes listed under
[What runs where](#what-runs-where), and for everything when the
[rollback switch](#roll-back-to-github-hosted-runners) is on.

Everything below assumes `kubectl --context karnataka-k3s`, `helm` (v3.8+ or
v4), `gh` logged in as an org admin, and `ssh karnataka` with sudo.

## Components

| Piece | Where | What |
| --- | --- | --- |
| ARC controller | namespace `arc-systems`, Helm release `arc` | `gha-runner-scale-set-controller` chart; watches only `tuna-ci` |
| Scale set `tuna-ci-24.04` | namespace `tuna-ci`, release `tuna-ci-24-04` | [values](https://github.com/tuna-os/tuna-desktop/blob/main/.github/runners/values-24.04.yaml); jobs that use `ubuntu-24.04` on GitHub |
| Scale set `tuna-ci-26.04` | namespace `tuna-ci`, release `tuna-ci-26-04` | [values](https://github.com/tuna-os/tuna-desktop/blob/main/.github/runners/values-26.04.yaml); jobs that use `ubuntu-26.04` on GitHub |
| Runner image | node-local containerd, `localhost/tuna-ci-runner:<ubuntu>-<runner>-<stamp>` | [Containerfile](https://github.com/tuna-os/tuna-desktop/blob/main/.github/runners/image/Containerfile), built by [build-image](https://github.com/tuna-os/tuna-desktop/blob/main/.github/runners/build-image) |
| Guard rails | [cluster.yaml](https://github.com/tuna-os/tuna-desktop/blob/main/.github/runners/cluster.yaml) | namespace, admission policy, NetworkPolicy, quota, priority class |
| Scratch storage | namespace `tuna-ci-storage`, StorageClass `tuna-ci-scratch` | [storage.yaml](https://github.com/tuna-os/tuna-desktop/blob/main/.github/runners/storage.yaml); helper-free static local volume pool on `vg1/tuna_ci_scratch` (nvme1n1) |
| Scripts | [.github/runners](https://github.com/tuna-os/tuna-desktop/blob/main/.github/runners) | `build-image` (images), `deploy` (guard rails + scratch provisioner + Helm releases) |
| GitHub side | org `tuna-os` | runner group `tuna-desktop-karnataka` (only repository: `tuna-os/tuna-desktop`), secret `tuna-ci-github` in `tuna-ci` |

Both chart releases use the same chart version (0.15.1 at install).

## What runs where

The `runs-on` of a moved job is a YAML alias (`*runner-24` / `*runner-26`)
of the expressions anchored on `check` and `journey` in
`.github/workflows/ci.yml`. Since 2026-12-06 they pick the original
GitHub-hosted label (`ubuntu-24.04` / `ubuntu-26.04`) by default, and the
self-hosted karnataka scale sets only when asked. That day most of the pool
stopped taking jobs and held every pull request's run queued for hours; the
repository is public, so hosted minutes cost nothing, and every moved lane
already ran hosted for drafts, bots and forks.

The pool is opt-in two ways, and `CI_RUNNERS=hosted` overrides both (the one
exception is a manual dispatch of [`assist-net-pool`](#assist-net-pool)):

- the repository variable `CI_RUNNERS` set to `karnataka` sends pushes,
  schedules, dispatches and eligible pull requests to the pool, as before
  2026-12-06 (`gh variable set CI_RUNNERS -b karnataka -R tuna-os/tuna-desktop`).
  The old value `self-hosted` no longer selects the pool, so a variable left
  over from before cannot hold runs;
- the `self-hosted` label sends one same-repository pull request to the pool,
  whatever the variable (unless it is `hosted`).

A pull request is eligible when its head repository is `tuna-os/tuna-desktop`
and either it carries the `self-hosted` label, or `CI_RUNNERS` is
`karnataka`, it is ready for review (not a draft) and its author is not
one of the bots `renovate[bot]`, `dependabot[bot]`,
`hanthor-hive-agent[bot]` or `tuna-reef-hive[bot]`. Fork pull requests
never reach the pool, label or not. A merge group's `*runner-24` jobs always
use GitHub-hosted `ubuntu-24.04` ([below](#what-a-merge-group-runs)).

One job does not wait to be asked: `gtk-shell` always runs on the
`tuna-ci-24.04` pool, under the same safeguards (no fork pull requests, no
merge groups, `CI_RUNNERS=hosted` still keeps it hosted). Its shellcheck of
the 15,305-line `scripts/tuna-gtk-shell-proof` peaks near 14 GiB even in the
light `-S warning` form, and on 2026-12-08 that starved the GitHub-hosted
runner agent until it died, in every hosted attempt, before any proof ran.
The pool is the documented home of the full `-x` check, so the job goes
there unconditionally; the matrix below still describes every other lane.

To trial the pool on one pull request, set `CI_RUNNERS=opt-in`: only
same-repository pull requests with the `self-hosted` label reach it, `gtk-shell`
and `assist-net-pool` included (a manual dispatch of the latter still runs).
The light jobs follow `CI_LIGHT_RUNNERS`, not this variable.

The `assist-net-pool` workflow runs the isolated-network attended-help proof
(`scripts/tuna-assist-net-proof`) on `tuna-ci-24.04` with no label, to show
that it passes on a runner pod before `desktop-proofs` moves there
([#3114](https://github.com/tuna-os/tuna-desktop/issues/3114)). It has the same
safeguards, runs on dispatch and on pull requests that change its own file,
and feeds no ledger.

<a id="assist-net-pool"></a>One manual exception to `CI_RUNNERS=hosted`: a
dispatch with the `ignore_hosted_switch` input (off by default) runs this one
proof on the pool without changing the variable, so no other job moves:

```
gh workflow run assist-net-pool.yml --ref main -f ignore_hosted_switch=true
```

Do not use it while karnataka is [drained for
maintenance](#drain-maintenance-on-karnataka).

| Pull request | `CI_RUNNERS` unset | `CI_RUNNERS=karnataka` |
| --- | --- | --- |
| Ready for review, human author | GitHub-hosted | self-hosted |
| Draft | GitHub-hosted (and only `check` runs) | GitHub-hosted |
| Opened by one of the bots above | GitHub-hosted | GitHub-hosted |
| Any, with the `self-hosted` label | self-hosted | self-hosted |
| From a fork | GitHub-hosted | GitHub-hosted |

The seven karnataka runners are shared with tunaOS, iso-builder and icefish,
on a host that also runs the org's hive agents. In the 7 days to 2026-12-04
`ci` ran 728 times at about 3 job-hours each (1,600-2,100 job-hours a week),
and 23 of 146 sampled runs were re-runs. Bots opened 22 of the 97 pull
requests created that week (18 of them Renovate); neither their runs nor
drafts need the pool's lower queue time
([tuna-os/hive#248](https://github.com/tuna-os/hive/issues/248)).

The draft flag and labels come from the event that started the run, and a
re-run keeps them. Adding the `self-hosted` label takes effect from the next
push (or close and reopen the pull request); adding a label does not start a
run by itself, so labelling never cancels a run in progress.

| Runner (when opted in) | Lanes |
| --- | --- |
| `tuna-ci-24.04` | check, desktop-proofs, grid-cancel-comparison, gtk-shell, gtk-shell-smoke, and the short coordination jobs native-reference-context, parity-ledger and docs-shots |
| `tuna-ci-24.04`, whatever `CI_RUNNERS` | gate, select-lanes, ci-gate, pr-gate and ratchet (`&runner-light`; forks and `CI_LIGHT_RUNNERS=hosted` take `ubuntu-24.04`) |
| `tuna-ci-26.04` | journey, orca-speech and package-proofs (the portal-security, remote-security, niri-parity, blur-parity and session-restore-gtk lanes) |
| GitHub-hosted, always | arch-package, nix-package, fedora-package, aur-package, drm-smoke, hotplug (`ubuntu-26.04`), marlin-vm (pull requests: the primary lifecycle leg, which also runs the V-ORCA-* gates on Arch's Orca 51, the integration leg with the fresh-account and app-integration boots, and the automatic-timezone, native colour and explicit-sync legs; push, schedule and dispatch add both paired reference members), marlin-image (push, schedule and dispatch only), gdm51-native-package, colour-native (`ubuntu-24.04`; its HDR guest wants `/dev/kvm`, which the runner pods do not expose), clouddrive-mount (`ubuntu-24.04`), runa-switcher (`ubuntu-26.04`) |

Why the always-hosted lanes stay hosted:

- **arch-package** is a `container:` job; the runner needs a Docker daemon
  to start the job container, and a daemon needs a privileged pod.
- **fedora-package** is a `container:` job (`quay.io/fedora/fedora:45`), so it needs a Docker daemon
  like arch-package.
- **aur-package** is a `container:` job (`archlinux:latest`), so it needs a Docker daemon
  like arch-package.
- **nix-package** installs Nix, which creates `/nix` and its build users as
  root.
- **drm-smoke** loads `vkms` (and may install its kernel modules) into the
  runner's kernel. On karnataka that is the shared host kernel under punjab
  and KubeVirt, a Fedora kernel the Ubuntu module install cannot target, and
  the module would expose a DRM device to the whole node.
- **hotplug** loads `vkms` the same way and needs vkms configfs (Linux
  6.19+), so it runs on the hosted `ubuntu-26.04` image's 7.0 kernel.
- **marlin-vm** needs more than `/dev/kvm`: it runs
  `podman run --privileged --pid=host -v /dev:/dev … bootc install to-disk
  --via-loopback`, i.e. loop devices and a privileged container, which is
  root on the node. KVM through KubeVirt's device plugin would work, the
  disk build would not.
- **clouddrive-mount** makes real FUSE mounts, so it needs `/dev/fuse` and
  the setuid `fusermount3`, and is kept out of the container fleet.
- **marlin-image** builds the OCI image and, on `main`, pushes it to GHCR
  with a `packages: write` token. Publishing stays on GitHub's ephemeral VMs
  so a compromised long-lived node (or its shared image store) can never
  sign or push a release image.
- **native-reference-context, parity-ledger and docs-shots** (and, before
  `&runner-light`, select-lanes and ci-gate) run for seconds to a few minutes (git, Python, artifacts,
  shellcheck, jq). On 26-27 Nov 2026, on the old fixed pool, they waited 35
  to 131 minutes for a self-hosted slot, so they were pinned to GitHub-hosted
  runners. In December 2026 the hosted side became the bottleneck instead:
  org-wide hosted queues of several hundred runs held select-lanes and
  ci-gate for hours while the autoscaling karnataka scale set sat idle. They
  follow `&runner-24` like check (merge groups stay hosted), so the routing
  for every movable job lives in one expression (check holds the anchor).
- **select-lanes, ci-gate and pr-gate** take `&runner-light`: the pool for
  every repository run (merge groups, drafts and bot pull requests
  included) even while `CI_RUNNERS` is `hosted`. On 19 Dec 2026, with 60 to
  120 runs in the org's hosted queue, select-lanes and the required ci-gate
  each waited there while the pool sat idle. Forks stay hosted. Setting the
  repository variable `CI_LIGHT_RUNNERS` to `hosted` sends the three back
  to `ubuntu-24.04`, for example while the pool is down: the required
  ci-gate runs on this alias, so a pool outage holds every merge until the
  variable is set.

The required `gdm51-native-package` factory remains GitHub-hosted and feeds
only the ordinary lifecycle images' final GDM overlay and fresh-account
admission. The paired GNOME/Tuna members keep their shared
`Containerfile.reference`, original `104870` platform payload and stock GDM;
they do not apply that overlay or relax the original byte inventory.

journey once failed self-hosted in "Qualify disposable Debian lifecycle"
(`end of file on stdin at conffile prompt`); that came from #899 changing
the tuna-lock conffile, which fails hosted runs too, not from the runners
(#930 restores the bytes). The podman jobs (journey and
package-proofs) use the pods' rootless podman.

Other workflows (`stress`, `fuzz`, `baseline`, …) still use GitHub-hosted
runners; the same aliases can move them.

## Private GTK AT-SPI comparison dependency

The `grid-cancel-comparison` job stages Ubuntu GTK
`4.14.5+ds-0ubuntu0.10` with upstream commit
`21d3eb76b68d6758122eddaf00b5823f9b2d7f34` using the existing
workflow-owned `ci-tool` action. The installer checks both Ubuntu source
archive hashes and the patch hash; it retains the license, Ubuntu patch
series, build options, compiler identity and runtime ELF hash/build ID.
The host GTK and runner image are not replaced. Only this job activates the
private library through `LD_LIBRARY_PATH`, identically for the unchanged old
and fixed product roles. Cache publication remains restricted to trusted main.

Before either product role runs, `gtk-atspi-root-proof` uses separate private
D-Bus/Xvfb sessions to require stock GTK's actual SIGSEGV negative control and
the repaired runtime's real AT-SPI behavior: named visible children resolve,
an invisible-tail index and an index with all windows hidden return remote
InvalidArgument, and valid children remain queryable after remapping.
The proof checks the mapped patched ELF against the source-build receipt.
Its receipts and build provenance accompany the comparison artifact; core
dumps are disabled for this dependency fixture. This toolkit regression proof
is not product acceptance: the old-negative/fixed-positive Escape comparison
and all selected exact-head lanes must still pass.

The old role is the pinned pre-#674 source, whose page hint widens while its
preview icons slide in. A pointer parked by a motion that lands in that slide
is counted as dwelling on the next-page hint, and the page turns a second
later (main run
[`43259379979`](https://github.com/tuna-os/tuna-desktop/actions/runs/43259379979):
`actual carousel page changed before Escape`). In that role only, the harness
delivers one more real motion inside the admitted neutral gap after the slide,
so the old pager tests its settled hint; the fixed role and the `gtk-shell`
gate keep the pointer parked, and every later check is the same for both.
A role that fails prints the end of its `output-<role>.txt`, including the
proof's `FAIL` line, in the job log.

## Keep required checks on the workflow's tested source

The `check` job uses `actions/checkout`'s default PR merge ref, like the
native DRM and VM lanes. Its workflow and required test scripts must come
from that same tree. In run
[`41274593021`](https://github.com/tuna-os/tuna-desktop/actions/runs/41274593021),
the merge-ref workflow invoked `scripts/lib/a11y-focus-proof-tests.py`,
but the explicit older head checkout lacked it, so `check` stopped with
`[Errno 2] No such file or directory`. Checking out the merge ref preserves
the real predicate suite instead of adding a placeholder or making it
optional. The check job exports its actual checked commit as `tested_sha`,
which is always the workflow event commit (`github.sha`); the
authentication and grid comparison proofs check out that same commit. Their admission receipts bind it to the checkout and commit
tree separately from the API's triggering `head_sha` (the PR head, not its
merge tree). Lane selection remains head-only because it computes the PR
diff. Record the actual tested commit in evidence, never interchange it with
the triggering head.

The same run's `drm-smoke` passed output, shell, idle, frame pacing, scale
and monitor-mode gates, then failed `D-COLORD` before its private colour
service became ready; `colord.log` was empty. That does not establish a
compositor colour regression or a passing colour gate. Readiness is judged
by the real private-bus `GetDevices` reply within the unchanged 30 seconds,
not by unprivileged `kill -0` of a potentially root-owned sudo launcher
(which can return EPERM for a live process). There is no unbounded wait.
The private bus and every colour, gamma and restart assertion remain required.

The changed-source hosted run
[`41390839901`](https://github.com/tuna-os/tuna-desktop/actions/runs/41390839901)
subsequently passed all 19 DRM assertions, including the actual colord,
gamma, calibration and restart gates. It exposed two separate prerequisite
defects: `check` reached its real strip-capture tests but lacked Pillow
(`ModuleNotFoundError: PIL`), and the pinned Orca factory entry point was
invoked as an executable despite its non-executable source mode
(`Permission denied`, exit 126). Declare `python3-pil` in the check job's
existing apt dependencies and run that consumer with `/usr/bin/python3`.
Invoke the unchanged pinned factory through Bash, like the GDM native
factory. Neither a self-hosted preinstalled dependency nor a cache hit is a
dependency declaration; do not skip the consumer or replace the pinned build.

In [CI 41395937699](https://github.com/tuna-os/tuna-desktop/actions/runs/41395937699),
both native profiles passed all 32 fresh-account gates and 14 strip cases,
and the real typed slideshow/SVG and pinned Orca journeys passed. The
required check still failed
`control::tests::native_outputs_cleared_on_failed_redial_and_transport_loss`:
the fixture merely dropped one peer descriptor, then treated any polling
error as proof of transport loss. An open duplicate instead means transient
`WouldBlock`, for which retaining the current inventory is correct.

Deliberate peer-loss fixtures must use the file's existing `shutdown(Both)`
convention before dropping the descriptor: a concurrent fork can retain a
copy until exec. The regression now deliberately retains a duplicate,
distinguishes open-endpoint `WouldBlock` from actual shutdown/EOF, and
requires terminal failed-redial I/O before judging native-output revocation.
All eleven deliberate closure fixtures use that convention. No production
state transition, polling interval, acceptance guard or test is removed.

The maintained-media check additionally needs read-only Actions access to
authenticate the exact uploaded source-artifact bytes before replaying
receipts against proposed canonical media; dependency auditing remains
tokenless and fatal. Its real recording tests require FFmpeg (including
`ffprobe`) and Pillow in the check job, not just in a capture producer.
The GDM 51 final overlay belongs to the lifecycle images after every
`pacman -Syu`. The paired GNOME/Tuna reference rows retain
their separately admitted immutable base, while lifecycle image receipts
retain the verified native platform digest rather than rereading a mutable
tag after the build. These are source and admission contracts, not a claim
that this merge has runtime or current-image qualification.

## What a pull request runs

Hosted minutes are the scarce resource, so a pull request pays only for what
it can affect:

- `select-lanes` and `check` always run in `ci` (GitHub-hosted
  `ubuntu-24.04`); a **draft** pull request runs nothing else (marking it ready for review starts the proof
  lanes).
- Every proof lane except the VM jobs starts beside `check` instead of
  after it: hosted
  minutes are free for this public repository, and with 180 hosted runners
  the 10-15 minutes `check` takes (run 42332450103: `cargo test` 194 s,
  `maintained-media-tests` 69 s, apt 52 s) were pure delay on every proof
  run. The gates still fail when `check` does. `grid-cancel-comparison`
  and `gtk-shell` check out the event commit `check` tests and list `check`
  in `needs:`, because their admission steps require this run attempt's
  `check` to have succeeded; neither holds a runner while `check` runs
  (#2102). `gtk-shell` starts after its shards, which run beside `check`.
  The `desktop-proofs` lane is three jobs. `desktop-proofs` starts beside
  `check` and runs `tuna-app-content` and `tuna-scroll-proof` on one shared
  build; each keeps its own step and artifact (`app-content-shots`,
  `scroll-proof-shots`) and runs even when an earlier proof failed.
  `clouddrive-mount` also starts beside `check`, runs the cloud drive's FUSE
  mount tests and uploads the artifact of that name.
  `grid-cancel-comparison` runs the grid-cancel comparison after `check`
  and uploads the artifact of that name.
- Jobs install Ubuntu packages with `scripts/ci-apt-get`. When a mirror is
  slow, it stops the download and continues from the other Ubuntu archive. On
  2026-12-23 a slow mirror held 37 steps for 5 to 44 minutes. Jobs that check
  out the PR's head commit fall back to `apt-get` when an older branch has no
  such script.
- `marlin-vm` and the native Core consumer (`core-apps-image` and its legs)
  start only after `check`, `check-scripts` and `check-lint` pass, so a commit
  that fails them spends no VM runner
  ([#2055](https://github.com/tuna-os/tuna-desktop/issues/2055)). The packages
  they install still build beside `check`. On other events they wait for those
  jobs but run whatever the result.
- `scripts/ci-select-lanes` picks the lanes: docs, other non-runtime files and
  the tooling of other workflows (its `NO_LANE` list) pick none, a lane's own
  proof script picks that lane, an edit confined to some jobs of `ci.yml`
  picks those jobs' lanes plus every job that downloads their artifacts
  (derived from `needs:` and `download-artifact` in `ci.yml`: an
  `arch-package` edit also picks its package consumers, a `check` edit picks
  `parity-ledger`), and any other code picks `gtk-shell` and
  `desktop-proofs` plus a rotating slice. Shared CI inputs still pick every
  lane, `gtk-shell-smoke` included.
- A pull request into `main` leaves two things to its merge group:
  `gtk-shell-smoke`, and the four slowest tests in `check-scripts`
  (`maintained-media-tests`, `menu-close-pixels-tests`, `vm-boot-tests` and
  `test_vm_app_integration`). The required `ci-gate` waits for both there, so
  a failure removes the pull request from the queue instead of showing on it.
  A pull request into any other branch runs both, because `release/**` has no
  queue; so does push, schedule or dispatch for the script tests. In 60 pull
  request runs on 31 Dec 2026 these were about 600 of 1,940 runner-minutes.
- A newer push supersedes the older run (`concurrency` with
  `cancel-in-progress`, except for `main`). The superseded run queues no
  `ci-gate` ([below](#queue-supersession-and-closed-pull-requests)).
- `marlin-tuna-nightly` qualifies the published image on schedule and
  dispatch only; dispatch it on a branch to test a change to it.

## Pipelines-as-Code (tuna-check, retired)

**Retired 2026-12-21** (hybrid CI: fast gates on GitHub, heavy builds on the
cluster). `check` runs in `ci` on GitHub-hosted runners for every event
again, and its PipelineRun `check.yaml` was removed from `.tekton/`. On the contended cluster
`tuna-check` took ~32 min against ~16 hosted, and its timing-sensitive
compositor tests (`session_manager`, `login_screen_saver`) timed out where
the hosted `check` passed on the same commit (#2171, #2173), so it blocked
merges. The tooling below (`scripts/ci-pac-job`, `ci-pac-bootstrap`,
`.tekton/ci-image`) is kept: restoring that `check.yaml` from git
history runs `check` on the cluster again. The rest of this section
describes it as it ran.

A pull request's `check` ran on the tuna-os k3s cluster through
[Pipelines-as-Code](https://pipelinesascode.com) (PaC), not on a runner:
GitHub-hosted queues for the org held pull request checks 48 to 76 minutes
(Dec 2026), while `check` itself takes 20.

- `check.yaml` was a PipelineRun named
  `tuna-check`; PaC (its GitHub App is installed on the org; Repository CR
  `tuna-desktop` in namespace `pac-tuna-os`) starts it for every pull
  request into `main` and every merge-queue branch push
  (`gh-readonly-queue/main/*`), and reports it as the check
  `Pipelines as Code CI / tuna-check`. A newer push cancels the older run.
- It clones the pull request merged into its base (what `refs/pull/N/merge`
  holds), borrowing objects from a bare mirror on the cache volume
  (`git-mirror.git`, fetched incrementally under a lock and never pruned;
  if the mirror cannot fetch, the run fetches from GitHub as before), then [scripts/ci-pac-job](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/ci-pac-job) runs `ci.yml`'s
  own `check` steps in `ghcr.io/tuna-os/tuna-desktop-ci` (pinned by digest,
  pulled through the cluster's registry cache, so a run can land on any
  node): `ubuntu:24.04` with the runner image's apt packages and user
  `runner` baked in by [.tekton/ci-image](https://github.com/tuna-os/tuna-desktop/blob/main/.tekton/ci-image/Containerfile),
  which [ci-image.yml](https://github.com/tuna-os/tuna-desktop/blob/main/.github/workflows/ci-image.yml) rebuilds when the
  package list or the bootstrap change and weekly; Renovate moves the pin.
  [scripts/ci-pac-bootstrap](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/ci-pac-bootstrap) then installs only
  packages missing from the image (none, normally: no apt, no apt lock),
  hands the checkout to `runner`, and installs rustup, the Rust
  release `rust-toolchain.toml` pins and a pinned
  `sccache` on the cache volume.
  The script evaluates `if:` and `${{ }}` like the Actions runner and maps
  the actions `check` uses onto the cluster. The PVC `tuna-desktop-cache`
  (a hostPath on each node) keeps apt archives, rustup, cargo and `ci-tool`
  installs, and up to five flock'd cargo target slots (at least one per run
  Kueue admits on that node), each wiped past 60 GB
  (`CI_PAC_TARGET_MAX_GB`). The last `check.yaml` built with
  `CARGO_PROFILE_{DEV,TEST}_DEBUG=line-tables-only`, which makes a slot
  about 18 GB; full debuginfo makes it 39–43 GB. Leftovers can grow each
  slot to the cap, so before restoring it, allow at least 300 GB per node
  (5 × 60 GB; the size is checked only when a run starts) or lower the cap.
  Rustc output is shared through the cluster's `sccache` WebDAV cache
  (`sccache.build-cache`, key prefix `tuna-desktop`), and the log ends with
  `sccache --show-stats`. Uploaded artifacts are kept only in
  the run's workspace. A job needing `github.token`, a secret or another
  job's artifacts cannot run there (the test rejects one).
- Logs: the check's details link, or
  `kubectl -n pac-tuna-os logs <pod> -c step-check`. Each step prints
  `=== [n/N]` and `--- [n/N] <outcome>`, and a failed job's output ends with
  the failing step's name and last lines, because PaC copies only the log's
  last 40 lines into the check. A restored `check.yaml` must print nothing
  after them (`sccache --show-stats` goes before). Reproduce on a commit with the
  file rendered by hand (`{{ revision }}` etc.) and `kubectl create -f`.

The proof lanes stay on GitHub for now: `gtk-shell`'s and `journey`'s
shards hand artifacts to their aggregator jobs and `parity-ledger`,
`grid-cancel-comparison` reads GitHub's API with the job token, the package lanes
download `arch-package`'s artifact, and `drm-smoke`, `hotplug`,
`colour-native` and `marlin-vm` need `/dev/kvm` or `/dev/dri`
(karnataka has KubeVirt and both devices; a later phase).

## The required ci-gate

Ruleset 28229332 requires `ci-gate`. On a pull request or merge group, the
check named `ci-gate` is the job `pr-gate`. It needs only `select-lanes`,
`check`'s three jobs, `gtk-shell-smoke`, `ratchet` and `runa-tests`, and all
must succeed (a pull request that does not select Ratchet skips it,
`gtk-shell-smoke` is required only in a merge group that selects it, and
`runa-tests` runs only in a merge group that touches Runa). It runs on `&runner-light`, and so does Ratchet.
The job `ci-gate`, which aggregates every lane, reports as `proof-lanes` on
those events. On push, schedule and dispatch it reports as `ci-gate`,
where `scripts/tuna-beta-plan` and `scripts/lib/vm_release.py` read it, and
`pr-gate` is skipped. The exceptions are the two narrow measurements: a
dispatch with `core_apps_only` (the native Core consumer alone) reports as
`core-apps-gate`, and one with `sound_gates_only` (the installed-VM sound
gates alone) as `sound-gates-gate`. Neither has a `ci-gate`, so neither
passes for a full run
([testing.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing.md#which-lanes-a-pull-request-runs)). Each job's
`name:` expression picks its name for the event. `FastRequiredGate` in
`scripts/lib/ci-select-lanes-tests.py` checks that every other run reports
exactly one `ci-gate`, and that a `core_apps_only` or `sound_gates_only` run reports none. A new
name also goes in `GATES` in `scripts/tuna-ci-rerun`
(`scripts/tests/test_ci_rerun.py` checks it).

The proof lanes (gtk-shell, journey, the package lanes, marlin-vm and the
other KVM/DRM lanes) still run on GitHub for every selected pull request
and show red on `proof-lanes`. They no longer hold a merge: their hosted
queue time (up to hours in December 2026) was the merge latency. A
regression they catch shows on the pull request and on the push battery
after the merge. To make them block merges again, require `proof-lanes` in
the ruleset next to `ci-gate`.

### Release branches

The two rulesets above cover `main` only. Pull requests into `release/**`
([docs/release.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/release.md#release-branches)) report the same `ci-gate` and
`zizmor`, but nothing requires them until a repository ruleset does. It must
target the branches `release/**` and have:

- **Require a pull request before merging**, with no required approvals;
- **Require status checks to pass**: `ci-gate` and `zizmor`, both from GitHub
  Actions, with *Require branches to be up to date before merging* on (there is
  no merge queue to test the merged result) and *Do not require status checks
  on creation* on (or cutting a branch may be refused);
- **Block force pushes**.

No merge group runs for these branches, so a fix there skips `coverage` and
`visual-capture` until it is merged back. Neither is required on `main` either.
Runa's tests, which hold a merge group, run in the branch's full run instead.

## What a merge group runs

The merge queue requires `ci-gate` on each merge group (ruleset 28229332).
A group runs a fixed fast battery, not every lane: `select-lanes`,
`gtk-shell-smoke`, and `check` (GitHub-hosted). The smoke
runs on GitHub-hosted `ubuntu-24.04`, not the self-hosted pool: pull request
runs kept every self-hosted slot busy, and a group's `check` waited over 40
minutes for one (27 Nov 2026). The
smoke is one nested GTK session, `scripts/tuna-gtk-shell-proof
--smoke-only`: the session starts, the bar maps (`G-PANEL`, `A11Y-PANEL`),
three app windows map (`G-WINDOWS`), the overview opens and picks one
(`G-OV-OPEN`, `G-OV-PICK`), and the session locks over the open date menu
and quick settings and unlocks through PAM (`G-LOCK-WITH-MENU-OPEN`),
then `G-SHELL-STABLE`. It restores the `gtk-shell` job's cargo cache and
uses its apt steps (YAML anchors), so it builds only the workspace crates.
The required `ci-gate` waits for it: it takes about 5 minutes beside the
14 of `check`, so it adds no time to a group.

A group also calls `coverage`, `visual-capture` and `runa`, on GitHub-hosted
runners, when its diff selects them
([why](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#where-coverage-and-visual-capture-run)). The
required `ci-gate` does not wait for them. It does wait for `runa-tests`, on
a GitHub-hosted runner too, when the diff touches Runa
([why](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#runas-unit-tests-in-the-merge-group)).

Outside `ci`, `actions-security.yml` reports `lockfile` and `zizmor` on
each group and each pull request, on GitHub-hosted runners.

A group's required check therefore takes about as long as `check` (10 to
20 minutes), and the group holds no self-hosted slot instead of about
twenty jobs. Every other lane runs on the push to `main` the group
becomes, and nightly; push, schedule and dispatch never select
`gtk-shell-smoke`, since their full `gtk-shell` job proves every gate it
does. A pull request runs it when it runs every lane (a shared CI input)
or edits its job.

## Queue supersession and closed pull requests

`ci` is the only workflow a pull request triggers; it calls the other
PR-time workflows as jobs (see [testing/ci-lanes.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#workflows-ci-calls-on-a-pull-request)).
Each workflow has native workflow/ref (or PR-number) `concurrency`: a new
push supersedes the older run for that PR without requiring an Actions write
token in PR jobs. Keep those groups separate between workflows; a called
workflow names its group with a literal prefix, since `github.workflow` is
the caller's name there. The `ci` and measured-coverage workflows deliberately do
not cancel an in-progress `main` run: successful main CI supplies the
performance baseline. Scheduled runs are on `main`, so they are never
cancelled either (#2105). Native concurrency keeps at most one running and one
pending run per group; it replaces older pending runs, not every main run
finishing in order. Each scheduled or dispatched `ci` run has its own group:
a push neither replaces it nor is cancelled by it. Pushes to `main` still
share one running and one pending slot. The other workflows' schedule, manual
and performance concurrency policies are their own.

`ci-gate` runs `if: ${{ !cancelled() }}`, so a cancelled run (superseded, or
cancelled by hand) skips it instead of queueing it. With `if: always()` the
superseded run's gate still waited for a `tuna-ci-24.04` slot, and its
replacement in the same concurrency group stayed `pending` until that slot
came, for hours while the queue was full (#1258). In a run that is not
cancelled the gate still runs and still fails when a selected job failed,
timed out or was cancelled on its own.

Closing a PR does not create a newer run in its concurrency group, so native
supersession cannot retire its queued work. The repository-owned
[`cleanup-closed-pr-runs.yml`](https://github.com/tuna-os/tuna-desktop/blob/main/.github/workflows/cleanup-closed-pr-runs.yml)
runs every 15 minutes (subject to GitHub schedule delays), using
[`scripts/ci-cleanup-closed-pr-runs`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/ci-cleanup-closed-pr-runs).
It only cancels runs still `queued`, triggered by `pull_request`, with
nonempty, explicit API PR associations **all confirmed closed**. Open PR
heads, running jobs, push, scheduled, manual and performance-baseline
schedule/dispatch runs are not cleanup targets. There is no age threshold,
branch-name inference, force-cancel, local process reaper or semaphore here.
Runs with absent/ambiguous PR associations are intentionally left alone.

The sweep completes a bounded listing (maximum 1,000 filtered runs) and its
candidate PR reads before any cancellation. Failed, incomplete or changing
listings and invalid API responses fail closed. Each candidate run and its
PR states are read again immediately before cancellation; started runs and
reopened PRs are skipped. GitHub has no atomic conditional-cancel endpoint,
so a run can still start or a PR reopen in the interval after that last read.
An API/cancellation failure stops the pass; the next schedule can retry.

Cleanup has one native concurrency owner on GitHub-hosted runners, a
10-minute job limit, and only job-level `contents: read`, `actions: write`
and `pull-requests: read`. It checks out the trusted default-branch event
SHA, never PR code; manual dispatch on another branch is skipped. There is
no `pull_request_target` trigger.

Behavioral smoke checks (the first two are read-only):

```sh
python3 scripts/tests/test_ci_closed_pr_cleanup.py
GH_TOKEN=$(gh auth token) GITHUB_REPOSITORY=tuna-os/tuna-desktop \
  python3 scripts/ci-cleanup-closed-pr-runs
gh workflow run cleanup-closed-pr-runs.yml --ref main
# Explicit opt-in for a manual mutating pass (scheduled passes apply):
gh workflow run cleanup-closed-pr-runs.yml --ref main -f apply=true
```

For an end-to-end queue check, push twice to a disposable open PR and inspect
each workflow's runs: the newer head should supersede the older PR run while
main/scheduled work keeps its existing policy. Close the disposable PR while
one of its runs is queued, then dispatch cleanup and inspect its log and the
run status. A dry run should only print `Would cancel`; an apply pass should
cancel only the closed PR's queued run. The offline suite covers open heads,
running/scheduled/manual work, reopened/shared PRs, missing associations and
API/list failures without contacting GitHub.

## Reruns: classify first, then once

A failed `ci` run is classified before anything reruns
([policy](https://github.com/tuna-os/ci/blob/main/docs/rerun-policy.md)).
[`rerun-failed-ci.yml`](https://github.com/tuna-os/tuna-desktop/blob/main/.github/workflows/rerun-failed-ci.yml) sweeps every
20 minutes (subject to GitHub schedule delays) over the runs that failed in
the last 3 hours, using [`scripts/tuna-ci-rerun`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/tuna-ci-rerun).
It reruns a run's failed jobs only when **every** failed job is one of:

- **Infrastructure**: the runner died (the job failed with no failed step), or
  the first step that failed is runner setup or a checkout. A job that timed
  out or was cancelled with no failed step is not treated as a lost runner:
  unless it is a quarantined job that timed out, it is left alone.
- **Quarantined**: named, and not past its expiry date, in
  [`.github/flaky-jobs.yml`](https://github.com/tuna-os/tuna-desktop/blob/main/.github/flaky-jobs.yml).

Gates, the joins of sharded lanes (`gtk-shell`, `journey`) and matrix legs
stopped by fail-fast are consequences: the job that caused them is judged
instead. A gate is therefore never quarantined for another job's failure. Any
other failure is treated as deterministic and needs a new commit; that
includes a job that ran out of time in its own steps and a failed package
download, which the job metadata cannot tell from a real one.

A commit gets one automatic rerun: a run already on a second attempt, or a
commit with another failed or rerun run, is left alone. So are runs that are
not the newest of their ref (a rerun rejoins the ref's concurrency group and
could cancel the newer run), pull requests that are closed or have moved on,
runs whose head repository is a fork, merge groups and dispatches. These
checks read the run, its ref and its pull request right before the rerun, the
pull request's head last. Do not dispatch `ci` as a retry.

To quarantine a job, add an entry with its tracking issue and an expiry date a
few weeks out. It still runs and still fails its gate. The issue stays open
until the entry is removed; the sweep warns about an entry whose issue is
closed. An expired entry stops counting and the sweep warns about it: fix the
flake, or renew the entry with evidence. The sweep has the same safeguards as
the cleanup above: default branch code only, job-level permissions (plus
`issues: read` for the closed-issue warning), and a dry run unless `apply` is
set.

```sh
just rerun-policy
GH_TOKEN=$(gh auth token) GITHUB_REPOSITORY=tuna-os/tuna-desktop \
  python3 scripts/tuna-ci-rerun
```

To see what past reruns recovered, run the workflow with its `report` input
(or the script with `--report`) set to a range of UTC dates, such as
`2026-12-13..2026-12-20`. That run only reads and reruns nothing; see
[Why ci-gate looked flaky](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#why-ci-gate-looked-flaky).

### Measurement after the change

The `ci` workflow of tuna-os/tuna-desktop in two tuna-os/ci rerun-audit
reports ([#2112](https://github.com/tuna-os/tuna-desktop/issues/2112)):
before is [run 50565464170](https://github.com/tuna-os/ci/actions/runs/50565464170)
(7 days to 2026-12-20), after is
[run 52460900393](https://github.com/tuna-os/ci/actions/runs/52460900393)
(2026-12-29).

**The after report is partial for tuna-desktop.** It says the slices for
2026-12-23, 24, 25 and 26 hit the 1000-run API cap and were truncated. Its
numbers are therefore only what it did see, shown as "at least", not totals.

| `ci` workflow | Before | After |
| --- | --- | --- |
| Runs | 909 | partial: at least 2689 |
| Reruns | 28 | partial: at least 24 |
| Deterministic-red reruns | 12, 464.9 job-min | partial: at least 12, 464.0 job-min |
| Flake-recovered reruns | 10, 204.1 job-min | partial: at least 9, 68.8 job-min |
| Dispatch-retries | 2 (both failed), 1147.6 job-min | partial: at least 2 (both failed), 1457.7 job-min |
| Rerun and dispatch-retry job-min/day | 259.5 | partial: at least 284.4 |

Job-min/day is the sum of the three job-min figures above (1816.6 before,
1990.5 after) divided by 7. It is not all of CI's job-min.

The after report does not state its start or end. The division by 7 assumes
the same length as the before window. It reaches back to 2026-12-22 or
earlier: it lists run 51195802899, which is older than the
[report of 2026-12-22](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#why-ci-gate-looked-flaky). So it
includes time before `ci-gate` left the quarantine list
([#2362](https://github.com/tuna-os/tuna-desktop/pull/2362), 2026-12-23), and
may include time before the classifier merged
([#2249](https://github.com/tuna-os/tuna-desktop/pull/2249), 2026-12-22 08:43
UTC).

- **Deterministic-red reruns near 0: not met.** The report lists at least 12.
- **Lower job-min/day: not met.** The partial after figure is already higher
  than the before figure. This depends on the assumed 7 days: a window longer
  than 7.67 days would reverse it for the minutes seen.

None of the 12 listed deterministic-red reruns was triggered by the automatic
sweep (`github-actions[bot]`). All 12 came from other accounts:

- `hanthor`, manual (9): 52441052559, 52432470660, 52429475071, 52410229471,
  52380419912, 52380089530, 52102656085, 51600302454, 51195802899.
- `hanthor-hive-agent[bot]`, which the report marks as automatic (3):
  51610315662, 51603852238, 51599160209.

The [report of 2026-12-28](https://github.com/tuna-os/ci/actions/runs/52408784355),
a cross-check over a different window and truncated on the same four days,
shows at least 16 deterministic-red reruns (309.8 job-min), 9 flake-recovered
(96.2) and 4 dispatch-retries, all failed (2580.1).

## Measuring the push battery

[`scripts/tuna-push-battery-report`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/tuna-push-battery-report)
reports, for push runs of `ci` on main, the runner-minutes of full and light
runs and, for each job that failed in a full run, whether it was already red in
the previous full run, failed or passed in the `merge_group` or `pull_request`
runs of the commits covered since then, or did not run there
([#3672](https://github.com/tuna-os/tuna-desktop/issues/3672)). Only the last
two of those, passed and not run, count as caught by the push battery alone.
Missing data is listed as incomplete, never counted as a pass. It only reads
the API.

A hung job ends `cancelled` when `timeout-minutes` stops it. A job of a full run
that was cancelled after it reached a runner is listed and counted apart, cause
unknown, and is not a catch: read those runs before deciding. `ci.yml` turns
fail-fast off on push, so none of them was stopped by a failed matrix sibling. A
job that started before merge and did not finish, with no pass on that commit, is
unknown rather than not run. A shard and the job that joins its shards are
counted as two failures.

Hosted and self-hosted runner-minutes are reported apart, told from each job's
labels; hosted is the figure to compare with #3672's. A push run cancelled while
it was still pending, superseded by the next push, never started: it is counted
apart, not as a light run. The script knows one without reading its jobs, by its
ending within 10 s of the next push run's creation.

**Request budget.** `ci` shares the `GITHUB_TOKEN` limit, and `select-lanes` runs
a full battery when a read fails, so one report makes at most 500 requests
(`--max-requests`) and stops earlier when 400 of the hour are left. It reads the
newest runs first. A report that stops says why and how many push runs it did
not read, and is marked incomplete; a full run whose earlier runs it could not
read has its failures listed as unknown. The cost grows with the merges in the
range, mostly for the runs before merge: a week of heavy merging does not fit.

[`push-battery-report.yml`](https://github.com/tuna-os/tuna-desktop/blob/main/.github/workflows/push-battery-report.yml) runs
it on demand, by default for yesterday (UTC). A day with very many merges can
reach the cap; the report then covers the later part of the day. The report goes
to the run summary and the `push-battery-report` artifact.

```sh
gh workflow run push-battery-report.yml --ref main
gh workflow run push-battery-report.yml --ref main -f since=2026-12-27 -f until=2026-12-27
```

A longer range needs a token with a larger budget of its own, such as yours:

```sh
GH_TOKEN=$(gh auth token) scripts/tuna-push-battery-report \
  --since 2026-12-22 --until 2026-12-28 --max-requests 4500 --out /tmp/push-battery
```

### Result, 2026-12-30: the window stays at 3 hours

[Run 52675216894](https://github.com/tuna-os/tuna-desktop/actions/runs/52675216894) measured 2026-12-27 to 2026-12-29 and stopped
at the 500-request cap. What it read spans main commits from 12-28 20:15 to
12-29 22:32 UTC, not the whole range.

| Runs | Count | Hosted runner-minutes | Self-hosted runner-minutes |
| --- | ---: | ---: | ---: |
| full | 9 | 5915.6 | 0.0 |
| light | 33 | 1046.6 | 0.0 |

Another 80 push runs never started a job. No minutes had an unknown runner.

| Failed job in a full run | Count |
| --- | ---: |
| already failing in the previous full run | 98 |
| failed before merge | 0 |
| passed before merge | 1 |
| not run before merge | 21 |
| unknown (incomplete data) | 9 |

The 22 push-only catches (those passed or not run before merge), by full run:

| Full run | Caught only there |
| --- | --- |
| [52434755067](https://github.com/tuna-os/tuna-desktop/actions/runs/52434755067) | `drm-smoke`, `gtk-shell-shard (1)`, `gtk-shell-shard (3)`, `journey-shard (1)`, `journey-shard (3)`, `marlin-vm-smartcard`, `native-reference-context`, `native-tuna-reference` |
| [52462193900](https://github.com/tuna-os/tuna-desktop/actions/runs/52462193900) | `fedora-package`, `journey-package`, `nix-package`, `orca-speech` |
| [52489452305](https://github.com/tuna-os/tuna-desktop/actions/runs/52489452305) | `check-scripts` (passed before merge), `native-reference-context`, `native-tuna-reference` |
| [52528486929](https://github.com/tuna-os/tuna-desktop/actions/runs/52528486929) | `hotplug` |
| [52562236774](https://github.com/tuna-os/tuna-desktop/actions/runs/52562236774) | `journey-shard (1)`, `journey-shard (3)`, `journey-shard (4)` |
| [52595053401](https://github.com/tuna-os/tuna-desktop/actions/runs/52595053401) | `drm-smoke`, `native-gnome51-reference`, `package-proofs` |

At least two are real regressions, each with its cause among the covered commits
and a later fix on main:

- `nix-package` in 52462193900: 3b50ad53b moved jxl-oxide to a git pin without
  the hashes Nix needs; 28efbde33 added them.
- `drm-smoke` in 52595053401: f9b4f1470 changed how the smoke script loads vkms
  without updating its test double; 45cc6d3b7 updated it.

The logs of the other catches were not read, so they are not counted as evidence
either way.

Cancelled after starting, cause unknown: one, `marlin-vm` in
[52408529772](https://github.com/tuna-os/tuna-desktop/actions/runs/52408529772).

Incomplete, as the report lists it:

- 39 push runs in the range were not read, the oldest ones.
- [52379053771](https://github.com/tuna-os/tuna-desktop/actions/runs/52379053771): no known previous full run.
- [52434755067](https://github.com/tuna-os/tuna-desktop/actions/runs/52434755067): `marlin-vm` cannot be judged: an earlier run of
  it did not finish or could not be read.
- Reading stopped at the cap of 500 requests.

**Decision:** `CI_PUSH_BATTERY_WINDOW_HOURS` keeps its default of 3 hours. The
data is enough for this: eight of the nine full runs have their failures
classified, apart from one job each in two of them, and the unread older runs
cannot undo the two regressions above.

## Measuring evidence uploads

[`scripts/ci-evidence-measure`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/ci-evidence-measure) compares `ci`
before and after a change: job-minutes per day and per run, jobs per run, peak
concurrent job slots, job queue wait (p50 and p90, from a job's creation to its
start), wall critical path, failure rate and upload wall time, overall and by
event, plus the slowest upload steps. A per-job table, "Job durations", compares
each job of the push and pull-request runs by name: median and p90 of its
successful runs, and how often it failed. `report.json` has it for every event.
The script only reads the API. By default it
compares the 7 days on each side of 2026-12-22T05:22:51Z, when uploads of
already-compressed files stopped being compressed again
([#2103](https://github.com/tuna-os/tuna-desktop/issues/2103)). The second
window ended 2026-12-29T05:22:51Z; the result is recorded below.

[`ci-evidence-measure.yml`](https://github.com/tuna-os/tuna-desktop/blob/main/.github/workflows/ci-evidence-measure.yml) runs
it on demand, from the default branch only. The report goes to the run summary
and the `ci-evidence-measure` artifact; `post=true` also comments it on #2103,
on [#2144](https://github.com/tuna-os/tuna-desktop/issues/2144) with
`issue=2144`, or on
[#2057](https://github.com/tuna-os/tuna-desktop/issues/2057) with `issue=2057`.

```sh
gh workflow run ci-evidence-measure.yml --ref main
gh workflow run ci-evidence-measure.yml --ref main -f post=true
# The job folding of #2144:
gh workflow run ci-evidence-measure.yml --ref main -f split=2026-12-22T06:22:24Z -f issue=2144 -f post=true
# The marlin-vm integration leg of #2057:
gh workflow run ci-evidence-measure.yml --ref main -f split=2026-12-22T21:27:58Z -f days=2 -f issue=2057 -f post=true
# Or locally:
GH_TOKEN=$(gh auth token) python3 scripts/ci-evidence-measure \
  --repo tuna-os/tuna-desktop --out /tmp/ci-evidence
```

The #2144 split is the merge of PR
[#2236](https://github.com/tuna-os/tuna-desktop/pull/2236). Its 7-day window
ends 2026-12-29T06:22:24Z; a report from before then is `PARTIAL`.

The #2057 split is the merge of PR
[#2311](https://github.com/tuna-os/tuna-desktop/pull/2311), so the report
measures the `marlin-vm` slice. Its before window already contains the split of
`check`, which merged at 2026-12-22T01:53:22Z, so it mixes `check` runs from both
sides of that change; measuring the `check` split needs a run with that time as
`split`. The after window ends 2026-12-24T21:27:58Z.

Measured 2026-12-29 for #2057, from `ci-evidence-measure` run 52623129036 (split
2026-12-22T21:27:58Z, the #2311 merge; 7-day windows, not partial; 200 of 1508
runs sampled before and 200 of 4511 after, for `push` 25 of 190 and 26 of 855,
for `pull_request` 111 of 869 and 101 of 2238). Job durations are successful
runs only, median / p90 min (n, the runs timed), then failed/decided executions.
`none` means the sample has no such job:

| Job | `push` before | `push` after | `pull_request` before | `pull_request` after |
| --- | --- | --- | --- | --- |
| `check` | 14.2 / 21.4 (9), 2/11 | 12.5 / 13.1 (11), 0/11 | 15.9 / 20.0 (91), 15/106 | 12.3 / 15.6 (98), 2/100 |
| `check-scripts` | 7.0 / 13.9 (5), 0/5 | 9.4 / 11.5 (11), 0/11 | 7.1 / 8.2 (29), 1/30 | 8.8 / 12.8 (96), 4/100 |
| `check-lint` | 3.6 / 5.5 (5), 0/5 | 3.6 / 3.9 (11), 0/11 | 3.4 / 8.3 (29), 0/29 | 3.6 / 5.8 (100), 0/100 |
| `desktop-proofs` | 23.3 / 28.5 (4), 2/6 | 16.8 / 22.8 (2), 0/2 | 19.8 / 25.6 (66), 9/75 | 4.5 / 4.5 (1), 0/1 |
| `clouddrive-mount` | none | 2.1 / 2.1 (1), 0/1 | none | none |
| `grid-cancel-comparison` | none | 10.4 / 12.3 (2), 0/2 | 10.5 / 14.4 (9), 0/9 | 8.8 / 8.8 (1), 0/1 |
| `marlin-vm` | 41.3 / 48.7 (4), 1/5 | 70.5 / 80.2 (2), 0/2 | 45.8 / 47.1 (27), 6/33 | n/a (0), 1/1 |
| `marlin-vm-integration` | none | 38.5 / 38.5 (1), 1/2 | none | 25.9 / 25.9 (1), 0/1 |

The whole workflow, before → after. Job-minutes come from the sample, and the
report has them for the workflow only, not per job or lane:

| Measure | `push` | `pull_request` |
| --- | --- | --- |
| Job-minutes per run (mean) | 94.7 → 59.9 (-36.8%) | 255.3 → 64.5 (-74.7%) |
| Job-minutes per day (est.) | 2,571.0 → 7,314.9 (+184.5%) | 31,689.1 → 20,624.0 (-34.9%) |
| Wall critical path, median / p90, min (n) | 41.3 / 70.2 (13) → 13.8 / 77.4 (11) | 56.3 / 100.7 (110) → 15.6 / 52.6 (101) |

These parts of #2057 have landed:

- The split of `check` into `check`, `check-scripts` and `check-lint`
  ([ae1c7c17c](https://github.com/tuna-os/tuna-desktop/commit/ae1c7c17c)). It
  merged before this report's split time, so the `check` before window mixes
  both layouts.
- The `desktop-proofs` job split: `grid-cancel-comparison` became its own job
  again with [#2239](https://github.com/tuna-os/tuna-desktop/pull/2239), also
  before the split time. `clouddrive-mount` is not part of a split: it is a new
  job, added on 2026-12-25 with the FUSE mount, in the `desktop-proofs` lane.
- The `marlin-vm-integration` leg
  ([#2311](https://github.com/tuna-os/tuna-desktop/pull/2311)).

Against the targets of #2057:

- **Median lane wall time down at least 40%, over 3 or more runs.**
  - `check`: **missed.** `check` is the slowest of its three jobs by median, and
    fell 22.2% on pull requests (15.9 → 12.3 min, n 91 and 98) and 12.0% on
    pushes (14.2 → 12.5 min, n 9 and 11). The mixed before window means this is
    not a clean before and after of the split.
  - `marlin-vm`: **missed** over all events, where it rose from 45.8 to
    60.8 min (n 38 and 3); **too few runs to judge** by event. It has no
    successful `pull_request` run after the split (1 of 1 failed), and its
    `push` median rose from 41.3 to 70.5 min on only 2 runs after. The
    integration leg is shorter than `marlin-vm` in these figures, so it does
    not set the lane's wall time.
  - `desktop-proofs`: **too few runs to judge.** 19.8 → 4.5 min on pull requests
    is a single run after; 23.3 → 16.8 min on pushes is 2 runs. Over all events
    it fell from 18.3 to 10.7 min (n 87 and 11), which mixes events that run
    different work.
  - `grid-cancel-comparison` and `clouddrive-mount`: **too few runs to judge**
    (at most 2 successful runs per event after).
- **Runner-minutes up at most 25%.** **Met for the workflow as a whole** per run
  (both events fell) and per day over all events (42,388.5 → 48,749.3 est.,
  +15.0%). `push` minutes per day rose 184.5%, with 4.5 times as many runs.
  **Not measured per lane.**
- **No gate or test dropped.** **Verified by step for `check` only.** At
  ae1c7c17c, all 164 steps of the old `check` job, matched by name (by command
  or action if unnamed), are in `check`, `check-scripts` or `check-lint`. In
  today's `ci.yml` (4436a6c0d) the steps that no longer match were changed or
  moved: the toolchain action is now `rustup toolchain install`, the two
  `apt-get` steps use `scripts/ci-apt-get` and the Smithay `rustfmt` step and
  test listing have new commands that still cover the old files and list, and
  the Python tests that had their own steps are in "Run the slow script tests
  side by side". The bodies of steps that kept their names were not compared.
  The other lanes were not verified.
- **Flake rate not worse.** **Cannot be judged:** failed/decided counts every
  failure, not only flakes. `check` failed less (15/106 → 2/100 on pull
  requests), `check-scripts` slightly more (1/30 → 4/100), and `marlin-vm`
  failed 6 of 9 over all events after, against 15 of 53 before.

The windows also span other CI changes, and lane selection changes which runs
start a job, so none of these differences is attributed to sharding alone. The
maintainer's decider accepts this result and ends #2057 here. The duration of
the `marlin-vm` lifecycle leg is broken down below.

### The `marlin-vm` lifecycle leg

Measured 2026-12-30 for
[#3725](https://github.com/tuna-os/tuna-desktop/issues/3725), from the Actions
API's job and step times (`GET /repos/tuna-os/tuna-desktop/actions/runs/{run}/jobs`).
The sample is 11 successful `marlin-vm` jobs on `main`, started 2026-12-26T11:54Z
to 2026-12-28T01:19Z on GitHub-hosted `ubuntu-26.04`. A run can fail in another
job while this one succeeds.

| Run | Event | Job, min | Boot step, min |
| --- | --- | --- | --- |
| 51942162437 | `schedule` | 87.5 | 71.2 |
| 51964054803 | `workflow_dispatch` | 69.6 | 60.6 |
| 51977186797 | `push` | 72.0 | 60.3 |
| 51982194428 | `workflow_dispatch` | 87.8 | 71.4 |
| 51998220474 | `push` | 81.6 | 62.9 |
| 52011199767 | `workflow_dispatch` | 86.3 | 70.9 |
| 52019742370 | `push` | 79.9 | 63.2 |
| 52063233578 | `push` | 83.5 | 63.5 |
| 52084289077 | `push` | 87.6 | 68.5 |
| 52103470749 | `schedule` | 78.3 | 62.0 |
| 52196933751 | `push` | 87.1 | 64.5 |

The median job took 83.5 min. Steps with a median of 0.7 min or more, where
share is the median of the step's share of its own job:

| Step | Median, min | Share | Jobs that ran it |
| --- | --- | --- | --- |
| Boot the disk, assert the Tuna Desktop hardware session, record the tour | 63.5 | 79.2% | 11 |
| Build the Marlin Tuna Desktop image and the VM test layer | 8.6 | 10.7% | 11 |
| Install the image to a raw disk with bootc | 3.1 | 3.9% | 11 |
| Retain the exact final native product before deleting image storage | 2.0 | 2.4% | 6 |
| Free disk for the image and the raw disk | 1.9 | 2.6% | 11 |
| Overlay the reference GDM 51 on the final fixture image | 0.8 | 1.0% | 11 |
| Retain the qualified native product data | 0.7 | 0.9% | 6 |

For comparison, 6 successful jobs from before the split (push runs
50418981485, 50524589734, 50566175889, 50582219077, 50607576756 and
50684587895, 2026-12-19 and 2026-12-20) had a median of 45.9 min, with 25.5 min
in the boot step. They also ran the app-integration and fresh-account boots
(3.5 and 2.4 min), which have since left this job. So the rise is in the boot
step itself, not in the image build or the runner setup.

**No successful lifecycle job since.** The 21 `marlin-vm` jobs found that
started after 2026-12-28T01:30Z all failed or were cancelled in the boot step
(`push`, `schedule` and `workflow_dispatch` on `main`; not every run since then
was read). Several ran 85 to 90 min against the 90-minute job timeout, and run
52408529772 was cancelled at 90.2 min.

**2026-12-31: the limit is 110 min.** The green lifecycle jobs of runs
51942162437, 52103470749, 52870109357, 52911900527 and 52969015499 took 78 to
87 min of the 90. Run 53014343063 was cancelled at 90 min in the fifth boot,
after 71.6 min of the boot step, with no gate failed. The limit only stops a
hung job; the lane's own waits are unchanged. Making the job shorter is still
open, as below.

**Decision: nothing moves yet.** Only the boot step is large enough to be worth
splitting. It is one `tuna-vm-lane` command that boots five times and records the
tour, and the API does not time the parts. The lane now writes each boot's and
the tour's wall time to `boot-times.json` in `vm-lane-artifacts`, and logs each
boot's time. The tour's time is part of the fifth boot's. Which boot to move is
a follow-up that reads those files. A second job would repeat the image setup
(free disk, build, overlay and install: about 14 min by the medians above, 17%
of the job), and the step that seals the screenshots and video would still need
the result of all five boots.

[#2055](https://github.com/tuna-os/tuna-desktop/issues/2055), the VM jobs'
wait for the check jobs, is measured by dispatching the workflow with `split`
set to that change's merge time and `post=false`.

Measured 2026-12-26, from `ci-evidence-measure` run 51993819215 (split
2026-12-23T15:40:57Z, the #2509 merge; 3-day windows, 200 of 1565 runs sampled
before and 200 of 2923 after, so job figures are estimates or lower bounds as
marked; failure and cancel counts cover every run). Before → after:

| Measure | Overall | `pull_request` |
| --- | --- | --- |
| Job-minutes per run (mean) | 151.3 → 52.7 (-65.2%) | 169.9 → 47.0 (-72.3%) |
| Job-minutes per day (est.) | 78,903.6 → 51,344.6 (-34.9%) | 48,933.5 → 22,457.1 (-54.1%) |
| Jobs per run (mean) | 17.8 → 10.0 | 22.0 → 11.6 |
| Failure rate (of decided runs) | 33.9% → 19.1% | 44.5% → 17.9% |
| Cancelled runs | 389 → 483 (of 1565 and 2923 runs) | 217 → 78 (of 864 and 1432 runs) |
| Queue wait p50 / p90, min | 1.4 / 29.2 → 0.1 / 2.2 | 2.6 / 28.6 → 0.1 / 2.3 |
| Wall time median / p90, min | 27.9 / 87.4 → 15.1 / 22.1 | 32.0 / 82.6 → 15.0 / 20.1 |
| Peak concurrent jobs (lower bound) | ≥ 40 → ≥ 24 | ≥ 34 → ≥ 24 |

Job-minutes per run and the failure rate both went down, overall and on pull
requests. Overall, the number of cancelled runs rose (389 → 483) while the
cancelled share of runs fell (24.9% → 16.5%); on pull requests it fell on both
counts. The windows also differ in other changes, so this is not attributed to
# 2509 alone.

Measured 2026-12-29 for [#2102](https://github.com/tuna-os/tuna-desktop/issues/2102),
the two jobs that polled for `check`, from `ci-evidence-measure` run 52529931811
(split 2026-12-22T08:25:36Z, the
[#2239](https://github.com/tuna-os/tuna-desktop/pull/2239) merge; 7-day
windows, not partial; 200 of 1343 runs sampled before and 200 of 4510 after,
for `pull_request` 110 of 763 and 112 of 2263). Job figures are estimates
(`est.`) or lower bounds (`≥`) from the sample; failure and cancel counts cover
every run. Before → after:

| Measure | Overall | `pull_request` |
| --- | --- | --- |
| Job-minutes per day | 33,320.6 est. → 40,173.9 est. (+20.6%) | 25,477.6 est. → 21,257.8 est. (-16.6%) |
| Job-minutes per run (mean) | 173.7 → 62.4 (-64.1%) | 233.7 → 65.8 (-71.9%) |
| Jobs per run (mean) | 17.5 → 11.2 | 24.1 → 13.6 |
| Peak concurrent job slots | ≥ 38 → ≥ 24 | ≥ 38 → ≥ 24 |
| Queue wait p50 / p90, min | 0.1 / 19.0 → 0.1 / 7.3 | 0.1 / 20.9 → 0.1 / 8.2 |
| Wall critical path, median / p90, min | 38.6 / 101.2 → 14.8 / 54.0 | 48.9 / 102.7 → 15.6 / 54.2 |
| Failure rate (of decided runs) | 48.6% (506 of 1041) → 21.4% (776 of 3628) | 64.5% (376 of 583) → 21.7% (431 of 1982) |
| Cancelled runs | 299 → 882 (of 1343 and 4510 runs) | 177 → 281 (of 763 and 2263 runs) |

Successful job durations over all events, median / p90 min (n is the runs
timed):

| Job | Before | After |
| --- | --- | --- |
| `check` | 16.0 / 19.4 (155) | 12.3 / 14.7 (165) |
| `desktop-proofs` | 20.9 / 26.5 (77) | 5.3 / 23.2 (9) |
| `grid-cancel-comparison` | no such job | 9.6 / 16.0 (5) |
| `gtk-shell` | 4.5 / 92.2 (40) | 9.0 / 9.0 (1) |

Job-minutes per day rose overall because there were more than three times as
many runs; per run they fell. The `gtk-shell` figure after the split is a
single successful run, so it says little: `gtk-shell` failed 42 of 82 decided
executions before and 6 of 7 after. The windows also span other CI
changes, so none of these differences is attributed to #2239 alone.

Measured 2026-12-29, from `ci-evidence-measure` run 52529004180 (split
2026-12-22T05:22:51Z, the #2103 compression change; 7-day windows, 200 of 1259
runs sampled before and 200 of 4563 after, so job figures are estimates or lower
bounds as marked; failure and cancel counts cover every run). Before → after:

| Measure | Overall | `pull_request` |
| --- | --- | --- |
| Job-minutes per run (mean) | 174.1 → 80.4 (-53.8%) | 236.4 → 69.6 (-70.6%) |
| Job-minutes per day (est.) | 31,318.6 → 52,391.9 (+67.3%) | 24,008.1 → 22,838.1 (-4.9%) |
| Jobs per run (mean) | 16.9 → 11.8 | 23.4 → 13.6 |
| Failure rate (of decided runs) | 48.4% → 22.0% | 62.3% → 23.0% |
| Cancelled runs | 264 → 903 (of 1259 and 4563 runs) | 157 → 294 (of 711 and 2298 runs) |
| Queue wait p50 / p90, min | 0.1 / 24.4 → 0.1 / 11.2 | 0.1 / 27.4 → 0.2 / 14.4 |
| Wall time median / p90, min | 38.0 / 108.2 → 15.6 / 54.6 | 52.5 / 108.2 → 16.9 / 53.5 |
| Peak concurrent jobs (lower bound) | ≥ 38 → ≥ 40 | ≥ 38 → ≥ 22 |
| Upload wall time per run, median / p90, s | 57.0 / 173.0 → 6.0 / 101.0 (median -89.5%) | 107.0 / 141.0 → 7.0 / 64.0 (median -93.5%) |
| Upload wall time, hosted runners, s | 57.0 / 161.0 → 6.0 / 101.0 | 107.0 / 141.0 → 7.0 / 64.0 |
| Upload wall time, self-hosted runners, s | 249.0 / 249.0 (1 run) → no uploading runs | no uploading runs in either window |

Other CI changes, such as #2236, #2311 and #2509, landed in the after window, so
these figures are not from `compression-level: 0` alone. Events other than
`pull_request`, `merge_group` and `push` got slower to upload (median 311.0 →
405.0 s, 3 and 11 uploading runs sampled).

The slowest upload steps of the after window, slowest single upload (median of
that step) in seconds, with the before window's in parentheses:

- `gtk-shell-shard (5)`: 113 (before 85), median 1.0 (2.0).
- `native-core-apps-image`: 58 (34), median 14.5 (10.0).
- `gtk-shell`: 37 (117), median 13.5 (2.0), over 32 uploads (386).
- `marlin-vm`, "Retain the qualified native product data": 36 (20), one upload
  (two).
- `drm-smoke`: 29 (28), median 21.0 (21.0).
- `gtk-shell-shard (1)`: 28 (25), median 2.0 (2.0).
- `visual-capture / build`: 26 (25), median 26.0 (22.5).

`GITHUB_TOKEN` has a limited hourly request budget, shared by every workflow
here, so the jobs of at most 200 runs per window are read (`--max-job-runs`).
Figures from a sample are marked as estimates or lower bounds.

What is uploaded today:

- A passing pull request skips the bulk raw evidence of `gtk-shell`
  (`native-minimize-proof`, `native-wellbeing-proof`, `window-motion-proofs`
  and `gtk-shell-binaries`).
- `scripts/ci-prepare-artifacts --detach` moves the proof executables out of
  the `gtk-shell` evidence into the `gtk-shell-binaries` upload.
- Push, schedule, dispatch and failed runs still upload the bulk evidence.

`ci-prepare-artifacts` also cuts each `nested.log` over 64 MiB to its last
64 MiB.

Decision for part (b) of #2103, from run 52529004180 above: no ORAS push and no
further stripping of push, schedule, dispatch or failure evidence is needed now.
The overall median upload wall time fell 89.5% (57.0 s to 6.0 s, p90 173.0 s to
101.0 s), the pull-request median 93.5% (107.0 s to 7.0 s, p90 141.0 s to
64.0 s), and no self-hosted run in the after sample uploaded anything. Revisit
only if self-hosted runs show an upload bottleneck when `CI_RUNNERS=karnataka`
is enabled.

## Security model

The repository is public, so the controls assume a job can run arbitrary
code as root inside its pod.

1. **Only this repository's own branches reach the runners.**
   - Workflow: the `runs-on` expression above sends fork pull requests to
     GitHub-hosted runners. `scripts/lib/ci-runner-guard-tests.py` (in
     `check`) dry-runs every alias for own/fork/rollback cases, rejects any
     other self-hosted `runs-on`, and runs the job-started hook below.
   - Runner image: a fork could edit that expression in its own pull
     request, so every job first runs
     [`job-started.sh`](https://github.com/tuna-os/tuna-desktop/blob/main/.github/runners/image/job-started.sh)
     (`ACTIONS_RUNNER_HOOK_JOB_STARTED`, baked into the image, out of reach
     of workflows). It fails the job before checkout unless the repository
     is `tuna-os/tuna-desktop` and the event is `push`,
     `workflow_dispatch`, `schedule`, `pull_request` whose head
     repository is `tuna-os/tuna-desktop`, or `merge_group` whose head ref
     is a merge queue branch (`refs/heads/gh-readonly-queue/*`). GitHub
     creates that ref in this repository only for a pull request a
     maintainer put in the queue, so the code it runs has the trust of a
     merge; a fork's pull request still never runs here on its own.
     Changing the hook needs the image rebuilt and rolled out
     (see the rollout steps below).
   - GitHub: the runner group `tuna-desktop-karnataka` has a single selected
     repository, and the repository requires maintainer approval before
     workflows run for **all** outside contributors' pull requests
     (Settings → Actions → General → "Require approval for all external
     contributors").
2. **One job per pod, no state persists between jobs.** ARC registers each pod
   as an ephemeral just-in-time runner; the runner exits after one job and the
   pod is deleted. Kubernetes owns its generic ephemeral PVCs and deletes them
   with the pod. The scratch StorageClass's `Delete` reclaim policy makes
   the static provisioner wipe every entry (including dotfiles) from the
   released slot, delete the old PV, and only then offer a new PV for it.
   Cleanup failure keeps the slot unavailable. No shared writable cache exists.
3. **The pod cannot become the node.** The admission policy
   `tuna-ci-runner-pods` rejects any pod in `tuna-ci` that is not in its own
   user namespace (`hostUsers: false`), is privileged, shares host
   namespaces, binds host ports, mounts anything but emptyDir or fresh generic
   ephemeral `tuna-ci-scratch` volumes, mounts a service account token, or
   adds a capability other than `SYS_ADMIN`. Existing PVC references,
   hostPath, other storage classes, pre-bound volumes and data sources are
   forbidden. Root
   and `CAP_SYS_ADMIN` in the pod (needed for `sudo apt-get` and rootless
   podman's nested user namespace) map to an unprivileged 65536-uid range on
   the node. No host paths are mounted; `/dev/net/tun` (podman's network)
   comes from KubeVirt's device plugin.
4. **No cluster access.** No service account token is mounted and the
   service accounts have no roles. NetworkPolicy `runners-internet-only`
   denies all ingress and allows egress only to cluster DNS and public
   addresses: the Kubernetes API (Service and `:6443` on every node
   address), the kubelet, other namespaces' pods and Services (corral-web,
   punjab, KubeVirt) and link-local metadata are unreachable.
5. **Headroom.** ResourceQuota `runner-ceiling` caps the namespace at 14 pods,
   56 CPU / 276 GiB limits, 28 CPU / 82 GiB requests (karnataka: 28 CPU /
   125 GiB allocatable; punjab is sized at 12 cores / 24 GiB). Each runner
   asks for 1.5 CPU / 5 GiB and is limited to 4 CPU / 24 GiB (shellcheck on
   `scripts/tuna-gtk-shell-proof` peaks near 14 GiB). The limit quota fits
   every configured runner at its own limit: 8 tuna-desktop runners at 24 GiB
   and 3 iso-gpu runners at 28 GiB; when it does not, ARC logs "exceeded
   quota", creates no pod, and jobs queue behind idle slots. The 45 GiB
   ephemeral-storage limit covers the container writable layer/logs, **not**
   the separate scratch PVCs (see below). Runner pods use PriorityClass
   `tuna-ci-runner` (-100, never preempts): new VMs and cluster services
   preempt them, and the kubelet evicts them first under
   memory pressure.
   All 14 new pods reserve 21 CPU / 70 GiB together; the request quota allows
   older pods during rollout. The scheduler also accounts for VM reservations.
   Aggregate memory limits exceed node capacity: they are not a guarantee that
   every runner can peak at once. Check memory pressure and disk latency before
   raising concurrency further.

The ARC listener uses the GitHub credential in secret `tuna-ci-github`
(`tuna-ci` namespace, copied by the controller to `arc-systems`). Runner
pods never mount it and cannot reach the API to read it.

### Dedicated runner scratch (nvme1n1)

`/home/runner/work` (including Cargo targets and rust-cache restore),
`/var/lib/containers`, and `/home/runner/.local/share/containers` are three
fresh generic ephemeral volumes per runner, requesting 40 / 10 / 10 GiB.
`/dev/shm` remains a 2 GiB memory emptyDir. At `maxRunners` (6 + 2) the
8 runners request 480 GiB
on the 900 GiB ext4 LV `vg1/tuna_ci_scratch`, mounted at
`/var/lib/tuna-ci-scratch` on nvme1n1; nvme0n1 still holds the unchanged
kubelet/containerd roots and unrelated workloads.

The upstream `sig-storage-local-static-provisioner` v2.10.0 discovers 42
pre-created bind-mounted slots (three per runner). It cleans released
filesystem volumes **inside its long-running process**, not helper pods or
Jobs, before recreating the PVs. The StorageClass uses
`kubernetes.io/no-provisioner` and `WaitForFirstConsumer`. Each slot reports
the shared filesystem's total capacity, not its requested 40/10 GiB, and
**neither requests nor advertised PV capacities are enforced write quotas**.
The 900 GiB LV is shared physical capacity, not 42 independent 900 GiB disks.
Monitor `df -h /var/lib/tuna-ci-scratch`; allow headroom for filesystem
overhead and asynchronous wipe, and reduce concurrency before it fills.
There is no persistent compiler cache and no extra access from runner pods.
Only the provisioner in `tuna-ci-storage` mounts the host pool. The
k3s-managed `local-path` addon and existing PVCs are unchanged.

On this bootc/ostree host, install the persistent mount unit in writable
`/etc`, not a modified OS image. Initial setup (only for the confirmed empty
VG on nvme1n1; never format an existing LV):

```sh
ssh karnataka 'sudo pvs; sudo vgs; sudo lvs; sudo lsblk -f'
ssh karnataka 'sudo lvcreate -L 900G -n tuna_ci_scratch vg1 &&
  sudo mkfs.ext4 -m 0 -L tuna-ci-scratch /dev/vg1/tuna_ci_scratch &&
  sudo mkdir -p /var/lib/tuna-ci-scratch'
scp .github/runners/scratch.mount karnataka:/tmp/tuna-ci-scratch.mount
ssh karnataka 'unit=$(systemd-escape --path --suffix=mount /var/lib/tuna-ci-scratch) &&
  sudo install -m 0644 /tmp/tuna-ci-scratch.mount "/etc/systemd/system/$unit" &&
  sudo systemctl daemon-reload &&
  sudo systemctl enable --now "$unit" &&
  sudo restorecon /var/lib/tuna-ci-scratch &&
  sudo touch /var/lib/tuna-ci-scratch/.nvme-scratch'
scp .github/runners/prepare-scratch-pool .github/runners/scratch-pool.service karnataka:/tmp/
ssh karnataka 'sudo mkdir -p /etc/tuna-ci &&
  sudo install -m 0755 /tmp/prepare-scratch-pool /etc/tuna-ci/prepare-scratch-pool &&
  sudo install -m 0644 /tmp/scratch-pool.service /etc/systemd/system/tuna-ci-scratch-pool.service &&
  sudo systemctl daemon-reload &&
  sudo systemctl enable --now tuna-ci-scratch-pool.service'
ssh karnataka 'findmnt /var/lib/tuna-ci-scratch; sudo lvs -o lv_name,vg_name,devices'
.github/runners/deploy --sets-only
```

The mount and pool service are ordered before k3s on future boots; **do not
restart k3s, containerd, kubelet or unrelated pods** to deploy them. Pool
preparation verifies the mounted LV and `.nvme-scratch` marker before making
slots. Never create that marker on the underlying unmounted directory.
The provisioner's hostPath requires an existing pool (`Directory`, not
`DirectoryOrCreate`); an absent LV/pool fails closed instead of provisioning
on nvme0n1. Both deploy modes apply guard rails and storage before updating
runner templates. Running jobs keep their old volumes until completion.

To verify a rollout, inspect a newly created runner's PVC ownerReferences,
its PV's `local.path`, and `findmnt -T /home/runner/work` inside that pod.
Compare pod `metadata.creationTimestamp` with the runner container's
`state.running.startedAt` before/after, including provisioning time; observe
both disks' `/sys/block/nvme*n1/stat` counters over the same interval while
a real CI `check` job runs. Check that deleted pods' PVCs disappear and their
released slots are wiped before a new PV is offered, and that shared pods
retain their UIDs/restart counts.

For storage rollback, first use the hosted-runner switch below and drain
the scale sets. Do not delete the provisioner while slots still need reclaim:
wait for all `tuna-ci-scratch` claims to disappear and all 42 slots/PVs to be
empty/Available, then
`kubectl --context karnataka-k3s delete -f .github/runners/storage.yaml`.
Delete the now-unclaimed pool PVs before any future reinstall so they cannot
be bound while cleanup is disabled. Only then stop/disable the pool service,
unmount its 42 bind mounts, and disable/unmount the filesystem if needed.
Leave the LV intact until explicitly deciding to destroy its data. A Helm
rollback to pre-scratch values restores the old per-pod writable-layer/
emptyDir paths for new jobs without restarting shared workloads, but
restores nvme0n1 contention.

#### Runtime maintenance: short-lived helper completion

The first rollout used local-path-provisioner v0.0.37. On this host's
containerd `v2.3.4-k3s1.36`, some short-lived helpers created their directory
but remained `Running`; `failed to get task: context deadline exceeded`,
`FailedKillPod`, and 120-second `ProvisioningFailed` timeouts prevented PVCs
from binding. The same symptom affected the pre-existing default provisioner
and old runner cleanup before this change. Runner templates were rolled back
to emptyDir, restoring 3–6-second starts, before switching to this helper-free
pool. No shared runtime/service or workload was restarted.

This is a maintenance-window runtime investigation, not a confirmed fixed
bug: containerd [v2.3.5](https://github.com/containerd/containerd/releases/tag/v2.3.5)
includes CRI I/O-stream deadlock fixes, but no captured stack proves that
they explain this host's failure. Do not restart/upgrade k3s or containerd
during shared-host CI recovery. Preserve shim/task evidence and qualify an
upgrade separately in a maintenance window.

### Node prerequisite: NetworkPolicy enforcement

k3s enforces NetworkPolicy with its embedded kube-router, which reads rules
with `iptables-save`. Tailscale in nftables mode writes rules that
`iptables-save` cannot parse, which silently stops **all** NetworkPolicy
enforcement (`Aborting sync. Failed to run iptables-save` in the k3s log).
karnataka therefore runs tailscaled in iptables mode:

```
# /etc/systemd/system/tailscaled.service.d/10-firewall-iptables.conf
[Service]
Environment=TS_DEBUG_FIREWALL_MODE=iptables
```

`k3s.service` depends on `tailscaled.service`, so restarting tailscaled
restarts k3s (workloads keep running; the API is down for ~10 s). Check
enforcement after any tailscale or k3s upgrade:

```
ssh karnataka 'sudo iptables-save -t filter >/dev/null && echo ok'
ssh karnataka "sudo journalctl -u k3s --since -10min | grep -c 'Aborting sync'"   # expect 0
```

## Install from scratch

```
# 1. Guard rails (namespace, admission policy, NetworkPolicy, quota, priority).
#    Prepare the dedicated scratch LV/mount as above before deploying runners.
kubectl --context karnataka-k3s apply -f .github/runners/cluster.yaml

# 2. GitHub runner group restricted to this repository.
rid=$(gh api repos/tuna-os/tuna-desktop --jq .id)
gh api -X POST orgs/tuna-os/actions/runner-groups -f name=tuna-desktop-karnataka \
  -f visibility=selected -F "selected_repository_ids[]=$rid" -F allows_public_repositories=true

# 3. Credential, from files, never on the command line (see "Credentials").
kubectl --context karnataka-k3s -n tuna-ci create secret generic tuna-ci-github \
  --from-file=github_app_id=app_id --from-file=github_app_installation_id=installation_id \
  --from-file=github_app_private_key=app.pem

# 4. Images: builds both on karnataka, imports them into k3s' containerd and
#    points values-24.04.yaml / values-26.04.yaml at the new tags.
.github/runners/build-image

# 5. Guard rails again (idempotent), ARC controller, both scale sets.
.github/runners/deploy
```

Check: `kubectl -n tuna-ci get autoscalingrunnersets` shows both `Running`,
and `gh api orgs/tuna-os/actions/runner-groups/<id>/runners` lists the idle
`tuna-ci-24.04-runner-*`.

### Credentials

The listener needs a GitHub credential that may create runner registration
tokens for the org. Preferred: a GitHub App owned by `tuna-os` with only
**Organization → Self-hosted runners: Read and write**, installed on the org
(secret keys `github_app_id`, `github_app_installation_id`,
`github_app_private_key`). A classic PAT works too (key `github_token`, scope
`admin:org`), but carries far more power than ARC needs. Replace the secret
in place and restart the listeners:

```
kubectl --context karnataka-k3s -n tuna-ci create secret generic tuna-ci-github \
  --from-file=… --dry-run=client -o yaml | kubectl --context karnataka-k3s apply -f -
kubectl --context karnataka-k3s -n arc-systems delete pod -l app.kubernetes.io/component=runner-scale-set-listener
```

Files holding credentials: create with `umask 077`, delete after use, strip
the trailing newline (`tr -d '\n'`), never echo them.

## Upgrade

**Runner image** (GitHub stops sending jobs to runners more than 30 days
behind the latest `actions/runner` release, so rebuild at least monthly, and
whenever a job needs a new preinstalled tool):

```
.github/runners/build-image             # new tags written into the values files
.github/runners/deploy --sets-only      # new pods use them; running jobs finish on the old
git commit .github/runners/values-*.yaml
# after running jobs finished, drop the old tags:
ssh karnataka 'sudo k3s ctr -n k8s.io images ls -q | grep tuna-ci-runner'
ssh karnataka 'sudo k3s ctr -n k8s.io images rm localhost/tuna-ci-runner:<old tag>'
```

`values-24.04.yaml` and `values-26.04.yaml` differ only in the scale set
name, image and min/max runners; change both together.

### Preinstalled CI dependencies and image smoke checks

The image preinstalls the common `ci.yml` compositor/shell development
packages (seat/input/udev, DRM/GBM/EGL, Wayland, GTK4/libadwaita, GLib,
PipeWire, font/rendering and PAM headers/wrapper) and the nested proof
runtime (X11/XWayland, media, AT-SPI/Python, IBus, keyring and desktop
portals). This moves repeated apt download/unpack work out of individual
jobs, reducing contention on the node's disk; it does not add runner slots
or a shared writable compiler cache. Each job still gets its own ephemeral
pod and keeps its workflow apt steps for hosted-runner compatibility and
package updates.

Package versions come from the image's own Ubuntu release repositories.
Only 26.04 preinstalls distro `libgtk4-layer-shell-dev`, Orca and
speech-dispatcher for journey/orca-speech. 24.04 keeps the existing pinned
`scripts/ci-install-gtk4-layer-shell` build in its jobs: that release has no
distro package. Do not replace 26.04's distro library with a `/usr/local`
build; its installed-package proofs require distro provenance.

Build only when the node has disk-I/O headroom, not while tuning or running
a heavily loaded queue. `build-image` already builds the releases
sequentially, imports their images, and updates the two local values files;
it does **not** deploy them. No rebuild or rollout is implied by changing
the Containerfile. After review, build and smoke both imported tags before
the separate rollout:

```bash
set -euo pipefail
.github/runners/build-image karnataka
# Offline library/package checks only: these do not register a runner.
for ubuntu in 24.04 26.04; do
  while read -r key ref; do
    [[ "$key" == image: ]] || continue
    ssh karnataka "sudo k3s ctr -n k8s.io run --rm '$ref' \
      'tuna-runner-smoke-${ubuntu//./-}' /bin/sh -ec '
        pkg-config --exists libseat libinput libudev gbm libdrm xkbcommon \
          wayland-client gtk4 libadwaita-1 gweather4 libpipewire-0.3
        dpkg-query -W libpam0g-dev libpam-wrapper libgtk-4-dev \
          libadwaita-1-dev libgweather-4-dev libglib2.0-dev meson xwayland
        test -x /opt/tuna-ci/job-started.sh
        if [ \"$ubuntu\" = 26.04 ]; then
          pkg-config --atleast-version=1.1 gtk4-layer-shell-0
          dpkg-query -W libgtk4-layer-shell-dev orca speech-dispatcher
        else
          ! pkg-config --exists gtk4-layer-shell-0
        fi
      '"
  done < ".github/runners/values-${ubuntu}.yaml"
done
# Deploy only after both smoke checks and review of the new image tags.
.github/runners/deploy --sets-only
```

These checks are not full job qualification. After rollout, require passing
`check`/`gtk-shell` (24.04) and `journey`/`orca-speech` (26.04) on the exact
reviewed commit, including their existing package/proof assertions. Until
the images have been built and these lanes pass, runtime compatibility and
the reduction in apt time remain unverified.

Images are node-local and `imagePullPolicy: Never`; if kubelet image garbage
collection ever removes one (disk above 85%), pods fail with
`ErrImageNeverPull`: rebuild.

**ARC chart**: controller and scale sets must run the same chart version.
Bump `ARC_CHART_VERSION`'s default in `deploy` (and the version in this
page), then run `.github/runners/deploy`: it upgrades the controller first.

## Scale

`minRunners` (idle, pre-registered pods) and `maxRunners` live in the values
files: 24.04 is 1–6, 26.04 is 0–2. Keep `maxRunners` of both sets within the
quota's 14 pods and the limit quota's 276 GiB (each runner at its 24 GiB
limit); the scheduler can still withhold slots for VM reservations.
Change the quota in `cluster.yaml` only after checking punjab and KubeVirt
(`kubectl describe node karnataka`). Apply guard rails with
`kubectl --context karnataka-k3s apply -f .github/runners/cluster.yaml`, then
runner values with `.github/runners/deploy --sets-only`. A temporary change
without editing files applies the same `--set` to both sets:

```
.github/runners/deploy --sets-only -- --set maxRunners=2
```

## Drain (maintenance on karnataka)

1. Send new jobs to GitHub: `gh variable set CI_RUNNERS -b hosted -R tuna-os/tuna-desktop`
   (this also overrides the `self-hosted` label).
2. Stop creating runners:
   `.github/runners/deploy --sets-only -- --set minRunners=0 --set maxRunners=0`.
   Running jobs finish; idle runners are removed.
3. Wait for `kubectl --context karnataka-k3s -n tuna-ci get pods` to be
   empty (or cancel the remaining runs).
4. Undo in reverse order: `.github/runners/deploy --sets-only`, then
   `gh variable delete CI_RUNNERS -R tuna-os/tuna-desktop` (hosted by
   default, label opt-in) or `gh variable set CI_RUNNERS -b karnataka …`
   (the pool for every eligible run).

Jobs already queued for a `tuna-ci-*` label when you flip the variable keep
waiting for that label: re-run them (`gh run rerun <id> --failed` after
cancelling) so they pick the hosted label.

## Roll back to GitHub-hosted runners

One switch:

```
gh variable set CI_RUNNERS -b hosted -R tuna-os/tuna-desktop
```

Every job evaluated afterwards uses its original GitHub-hosted label
(`ubuntu-24.04` / `ubuntu-26.04`); assertions are identical on both.
Re-run queued runs as in [Drain](#drain-maintenance-on-karnataka).
`gh variable delete CI_RUNNERS -R tuna-os/tuna-desktop` returns to the
default (hosted, with the `self-hosted` label as the opt-in).

On 2026-11-02, the five `tuna-ci-26.04` jobs in PR #985's run
`41274593021` remained queued without an assigned runner. Read-only ARC
inspection found all four existing 26.04 runner pods in `ErrImageNeverPull`
for approximately 24 hours: their `imagePullPolicy: Never` image
`localhost/tuna-ci-runner:26.04-2.338.2-202610310435` was absent on
`karnataka`. This is a runner-image provisioning failure, not evidence that
the queued journey, Orca, portal, remote or niri gates passed or failed.
The existing `CI_RUNNERS=hosted` rollback switch was enabled for newly
evaluated jobs, without creating runners, loading images or changing gate
coverage. That switch does not repair ARC or move already queued jobs.
The reviewed source correction must get a new changed-head run; retain its
predecessor's actual VM receipts before retiring only that obsolete PR run.

Full removal:

```
helm --kube-context karnataka-k3s uninstall tuna-ci-24-04 tuna-ci-26-04 -n tuna-ci
helm --kube-context karnataka-k3s uninstall arc -n arc-systems
# After all scratch claims/PVs have reclaimed (keep the provisioner until then):
kubectl --context karnataka-k3s delete -f .github/runners/storage.yaml
kubectl --context karnataka-k3s delete -f .github/runners/cluster.yaml
kubectl --context karnataka-k3s delete namespace arc-systems
gh api -X DELETE orgs/tuna-os/actions/runner-groups/<id>
ssh karnataka 'sudo k3s ctr -n k8s.io images ls -q | grep tuna-ci-runner | xargs -r sudo k3s ctr -n k8s.io images rm'
```

and replace the `*runner-24` / `*runner-26` aliases and anchors in `ci.yml`
with `ubuntu-24.04` / `ubuntu-26.04`.

## Caches

`actions/cache` (and `Swatinem/rust-cache` on top of it) works unchanged on
the self-hosted runners: it talks to GitHub's cache service over HTTPS, and
the cache keys (`ubuntu-24.04`, `ubuntu-26.04` from `/etc/os-release`) match
the hosted runners', so both share entries. As before, only trusted `main`
runs save Rust caches; pull requests restore.

Jobs that build the same target set (the workspace's debug profile into
`target/`) share one Rust cache per toolchain and distro through
`shared-key: rust-stable-<distro>`. A job with another profile, toolchain,
target directory or crate set names its own `shared-key` beside a comment
giving the reason.

Exactly one job (or matrix leg) saves each entry; the others set
`save-if: "false"`. The key changes only with `Cargo.lock` and the toolchain,
so with several savers the first to finish would fix its own subset of crates
as everyone's entry. The saver is the job whose builds cover the others'
dependencies: `check` on 24.04 and `drm-smoke` on 26.04, whose builds cover
all of `hotplug`'s, `churn`'s and `visual-capture`'s and all but a few of
`orca-speech`'s (its greeter build unifies features differently). Compare
`cargo build -p ... --unit-graph -Z unstable-options` between jobs before
moving it. `RustCaches` in `scripts/lib/ci-select-lanes-tests.py` checks the
keys, the single saver, and that jobs sharing a key can restore each other's
entry.

A shared sccache volume or bucket was considered and not deployed. Jobs run
as root in their pod, so any job that could write a shared compiler cache
could plant objects that later `main` builds (and published images) link,
and a shared volume would break "nothing persists between jobs". sccache has
no per-entry integrity check that would make a shared writable cache safe
across branches.

## Node disk pressure (nvme0n1 `/var`)

karnataka has two NVMe disks, and runner jobs depend on the one they do not
write to.

| Disk | Mount | Holds |
| --- | --- | --- |
| nvme0n1 (912G ext4) | `/var` (ostree) | k3s containerd images (`/var/lib/rancher/k3s/agent/containerd`), corral VM disks under `/var/lib/rancher/k3s/storage` (punjab-root about 451G, messages), `/var/tmp`, home directories, the journal |
| nvme1n1, LV `vg1/tuna_ci_scratch` (916G ext4) | `/var/lib/tuna-ci-scratch` | runner scratch pool slots, new local-path volumes, the lemonade model cache, `archived-pvcs/` |

`/var/lib/kubelet/pods/*` also shows punjab's 451G, because the kubelet bind-mounts
the same PVC there. It is not a second copy, and `du` over `/var/lib` counts it
twice.

### Symptom

Every `tuna-ci-*` job stays queued for hours. The node carries
`node.kubernetes.io/disk-pressure:NoSchedule`. The ARC controller
(`arc-systems/arc-gha-rs-controller-*`) sits Pending and
`tuna-ci-storage/tuna-ci-scratch-provisioner-*` loops through Evicted. A
smaller version of the same failure is a job that ends with "The self-hosted
runner lost communication with the server" while other jobs fail at the same
minute: the kubelet evicted every runner at once.

```
ssh karnataka 'sudo k3s kubectl get node karnataka -o jsonpath="{.spec.taints}"; df -h /var /var/lib/tuna-ci-scratch'
ssh karnataka 'sudo k3s kubectl get events -n tuna-ci --sort-by=.lastTimestamp | grep -i evict'
```

### Thresholds

`/etc/rancher/k3s/config.yaml` sets `eviction-hard` at 8% for nodefs and
imagefs (about 73G of `/var`), lowered from the 15% default on 2026-11-25. k3s also writes
`evictionMinimumReclaim` of 10% into its generated kubelet defaults. With that
default the kubelet keeps evicting until 18% (about 164G) is free once
pressure trips, which `/var` does not reach in normal use: every runner is
evicted and the taint stays. Since 2026-12-01 the config sets
`eviction-minimum-reclaim=nodefs.available=1%,imagefs.available=1%`. Check the
live values with:

```
ssh karnataka 'sudo k3s kubectl get --raw /api/v1/nodes/karnataka/proxy/configz' | jq '.kubeletconfig | {evictionHard, evictionMinimumReclaim}'
```

Do not lower the 8% line. Free space instead.

### What fills `/var`

Measured on 2026-12-01:

- Runner pods themselves use about 1G of rootfs each. Their work directory
  and both container stores are `tuna-ci-scratch` volumes on nvme1n1.
- Runner images in containerd grow with every new image tag (about 27G).
  `sudo k3s crictl rmi --prune` reclaims unused ones.
- Corral VM disks are the bulk. Check that a PVC is still referenced by a VM
  (`kubectl get vm -n corral-vms -o yaml`) before touching it.
- Ad-hoc E2E work in `/var/tmp` can grow by about 25G every half hour. The
  wootc Windows E2E in the `shoot` podman container reached 81G. Find large
  writers with
  `sudo find /var/tmp -xdev -type f -mmin -10 -size +1G`.
- `journalctl --vacuum-size` frees nothing here. The journal holds about
  1000 active per-UID 8M files from user-namespaced containers, and vacuum
  only removes archived files.

### Freeing space safely

1. Prune unused containerd images, and remove exited podman containers and
   dangling images by name. A blanket `podman system prune -a` also drops
   locally built images that cannot be pulled again.
2. Move cold data to nvme1n1 and leave a symlink or bind mount at the old
   path. On 2026-12-01 the unreferenced `macos-beeper*` PVC directories moved
   to `/var/lib/tuna-ci-scratch/archived-pvcs/` this way. That directory's
   `README` explains how to restore them.
3. After the taint clears, delete Failed pods in `tuna-ci-storage`, `kubevirt`
   and `arc-systems` so their controllers recreate them. A burst of
   `ErrImagePull: pull QPS exceeded` right after recovery is the kubelet's
   pull rate limit and clears with backoff.

### Moving VM disks or containerd between disks

Moving punjab's disk or containerd needs the VMs stopped and k3s down. Plan
that window with the owner first, for these reasons:

- **The VMs cannot be stopped through KubeVirt.** The ValidatingAdmissionPolicy
  `corral-never-shutdown` rejects any `runStrategy` other than `Always` for VMs
  labelled `corral.dev/never-shutdown`, which includes punjab and messages. A
  guest powered off from inside comes straight back.
- **punjab hosts agent sessions,** including the Claude contributor quadlets
  and interactive sessions that drive this maintenance. Powering punjab off,
  or stopping k3s on karnataka, kills those sessions mid-task. On 2026-12-01
  an attempt to stop punjab from inside the guest rebooted it under three
  running sessions. Run such a move from a machine other than punjab, for
  example spindle or bihar.
- **There is no `k3s-killall.sh` on karnataka.** `KillMode=process` leaves
  pods running after `systemctl stop k3s`, so their shims and mounts must be
  stopped by hand.
- **Bind mounts need guards.** Give `k3s.service` a drop-in with
  `RequiresMountsFor=` and `AssertPathIsMountPoint=` for each one. Without it,
  k3s starts on an empty directory on `/var` if a mount is missing.
- **Copies must keep metadata.** Copy containerd with
  `rsync -aHAXS --numeric-ids` (it relies on overlay xattrs and hard links).
  Compare `ls -lZn` before and after, and `cmp` a VM disk image before its
  first boot from the new location.

Drain runners first (see [Drain](#drain-maintenance-on-karnataka)) and
restore the scale sets afterwards. On 2026-12-01 they were capped at 24.04 1–4,
26.04 0–4 and `tuna-iso-gpu` 0–3, set live with `kubectl patch`, which differs
from the values files' 1–6 and 0–2. The next
`.github/runners/deploy --sets-only` resets them to the values files.

## Troubleshooting

| Symptom | Look at |
| --- | --- |
| Every `tuna-ci-*` job queued for hours, ARC controller Pending | node `disk-pressure` taint: see [Node disk pressure](#node-disk-pressure-nvme0n1-var) |
| Many jobs end at once with "runner lost communication" | runner pods evicted for `ephemeral-storage`: see [Node disk pressure](#node-disk-pressure-nvme0n1-var) |
| Jobs stay queued on a `tuna-ci-*` label | `kubectl -n arc-systems logs -l app.kubernetes.io/component=runner-scale-set-listener`; `kubectl -n tuna-ci get ephemeralrunners`; `kubectl -n tuna-ci describe resourcequota` |
| Pod rejected | `kubectl -n tuna-ci get events` (admission policy message names the rule) |
| `refused this job` in "Set up job" | the job-started hook: fork, foreign repository or disallowed event |
| A step misses a tool GitHub's image has | add it to the Containerfile's package list, rebuild, roll |
| Nested podman/docker errors | needs `/dev/net/tun` (tun resource), the ephemeral scratch storage mounts and `SYS_ADMIN`, all in the values files |
| Controller cannot get a registration token | credential expired or lacks org runner permission; replace the secret |
| Scratch PVC stays Pending | `kubectl -n tuna-ci-storage logs daemonset/tuna-ci-scratch-provisioner`; check pool service/mounts, Available PV count and free space; do not fall back to the OS disk |

## Stacked pull requests

A pull request in a GitHub stack (each one targets the branch of the one
below it, and the bottom one targets `main`) carries
`github.event.pull_request.stack`. `select-lanes` runs proof lanes only on
the top pull request of a stack, which holds every change below it, and
picks them from the diff against the stack's base, not against the branch
below. The lower pull requests run `check` alone, as a draft does. A stack
merges through the merge queue as one group, so the queue's battery and the
push to `main` still prove what lands. Auto-merge does not apply to stacked
pull requests; a stack is merged with the asynchronous merge endpoint
(`PUT /repos/{owner}/{repo}/pulls/{top}/merge-async` with
`merge_action=merge_queue`) or the Merge button on its top pull request.

## Proof lanes in the merge group (`CI_PROOF_LANES_AT`)

By default a ready pull request runs the proof lanes that its diff selects,
on every push. The repository variable `CI_PROOF_LANES_AT` moves them:

| Value | Pull request (ready) | Merge group | Push to `main` |
|---|---|---|---|
| unset or `pull_request` | `check` + selected proof lanes | `check` + `gtk-shell-smoke` | every lane |
| `merge_group` | `check` | `check` + the lanes the group's diff against `main` selects | every lane |
| `main` | `check` | `check` + `gtk-shell-smoke` | every lane |

A push to `main` runs every lane at most once in 3 hours; the nightly covers the
rest. The repository variable `CI_PUSH_BATTERY_WINDOW_HOURS` changes that
window: a whole number of hours up to 999, where `0` runs every lane on every
push. Unset, or any other value, means 3. Delete the variable to return to the
default; no workflow change is needed.

Drafts and lower pull requests in a stack run `check` alone in both modes.

The two pull request cells for `merge_group` and `main` are for pull requests
into `main`. Into a branch with no merge queue (`release/**`) they also run
`gtk-shell-smoke`.

Why: in the week to 2026-12-09, 176 pull request branches started 708 `ci`
runs (four per branch). A sample of 40 averaged 117 runner-minutes; half
were cancelled by the next push after about 95 runner-minutes. The queue
builds each pull request once. Expected effect with the queue's current
volume (120 merge groups a week): pull request `ci` falls from about 79,000
to about 14,000 runner-minutes, and merge groups rise from about 2,900 to
about 24,000 (more if failed groups rebuild the entries behind them), so
about 40,000 runner-minutes and 2,000 jobs a week fewer.

What it costs: a failing proof lane is found in the queue, not on the pull
request, and removes the pull request from the queue; the entries behind it
build again. A queue entry waits for the slowest selected lane (about two
hours for `journey` with `marlin-vm`), so keep the queue's check timeout
(5 h) and build concurrency (4). Set the variable back to `pull_request` to
return to per-push proof lanes; no workflow change is needed.

`main` is in use since 2026-12-22. No ruleset requires `proof-lanes`, so in the
merge group a red lane did not stop a merge, but each group held about 30 jobs
on the shared runners. What it costs: a broken lane shows on `main` up to 3
hours (the window above) later, and the run covers several merges. If `proof-lanes` becomes a
required check, set the variable back to `merge_group` first.

Turn it on with `gh variable set CI_PROOF_LANES_AT --body main` (or
`merge_group`).
Off: `gh variable delete CI_PROOF_LANES_AT`.

## Compile cache

The `tuna-ci-24.04`, `tuna-ci-26.04` and `tuna-ci-bihar` pools run `rustc`
through sccache. Each node keeps the program in `/var/lib/tuna-ci-cache/bin`
(mounted read-only) and the cache in `/var/lib/tuna-ci-cache/sccache` (owner
uid 1001, SELinux type `container_file_t`, 40 GB). These are the only host
paths the admission policy allows. Any job on a pool can write the cache, so
nothing that publishes a release may run there. The pool settings are in
`tuna-os/cluster`, `infrastructure/arc-runners/runner-sets.yaml`.
