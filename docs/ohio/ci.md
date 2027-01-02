---
sidebar_position: 7
title: "CI reference"
---

This is a map, not a historical runbook. Workflow YAML is authoritative when it
disagrees with this page.

## Pipeline

| Workflow | Trigger | Purpose |
|---|---|---|
| `test.yml` | Every PR, pushes to `testing`, manual | The PR gates: shellcheck, yamllint, actionlint, Renovate config, `.bst` lint and `just` parsing. A PR that changes `patches/gvfs` also builds the unshipped Google Drive backend and runs its mock-server tests (`just test-gvfs-google-drive`). A PR that changes `patches/gnome-online-accounts` builds GNOME Online Accounts and runs its sign-in tests (`just test-goa-providers`) and the tests of which accounts a sandboxed app gets credentials for (`just test-goa-caller-filter`), and runs the published Lifafa Flatpak in its real sandbox against the patched goa-daemon (`just test-goa-caller-filter-flatpak`). A PR that changes `patches/evolution-data-server` builds the parts of evolution-data-server that use an account's access token and tests which servers an OAuth mail account's token is sent to (`just test-eds-oauth-origins`) |
| `validate.yml` | PRs and merge queue targeting `testing` | `just validate`: the unit tests and the default/NVIDIA BST graphs (the BuildStream graph gate) |
| `codeql.yml` | PRs and pushes on `testing`, weekly | CodeQL over the Python scripts |
| `scorecard.yml` | Pushes to `testing`, branch protection changes, weekly | OpenSSF Scorecard, uploaded to code scanning |
| `vulnerability-scan.yml` | Weekly, manual | Trivy over `ghcr.io/tuna-os/ohio:testing` and `ghcr.io/tuna-os/ohio-nvidia:testing`, uploaded to code scanning |
| `build-ohio.yml` | Daily, manual | The multi-runner build on tuna-os/bst-ci; publishes and signs `ghcr.io/tuna-os/ohio` and `ghcr.io/tuna-os/ohio-nvidia` in lockstep |
| `build-iso.yml` | After each build, PRs, manual, called by promotion | The live ISO and its boot gate |
| `test-plain-install.yml`, `test-luks-install.yml` | PRs, weekly, called by promotion | Install from the ISO with fisherman and boot the installed system; the plain install uses the recipe the installer GUI builds. `test-plain-install.yml` also has a GUI install proof (`gui_install_proof`) that drives the installer over AT-SPI; it runs on dispatch and in promotion's plain gate. The GUI proof reports in the job summary whether Return works on the untouched welcome screen |
| `promote-stable.yml`, `rollback-stable.yml` | Manual (promotion also through `auto-promote-stable.yml`) | Move `:stable` in lockstep on `ohio` and `ohio-nvidia` by digest after both ISO and install gates |
| `merge-dakota.yml` | Daily, manual | One pull request that merges Dakota's newest green `testing` build ([rules](https://github.com/tuna-os/ohio/blob/testing/scripts/merge_dakota.py)). Merge it with a merge commit, never a squash. It leaves Ohio's workflows and signing files alone, and fails with a list of files when a conflict needs a person |
| `track-bst-sources.yml`, `track-tuna-desktop.yml`, `follow-dakota.yml` | Daily | Pull requests that update `.bst` sources, Tuna Desktop and the Dakota junctions |

`build-ohio.yml` has a manual input, `prune_public_cached`, that leaves
publicly cached artifacts out of the CAS archives of both images. It is off by
default and exists to measure tuna-os/bst-ci#152. The control is a separate run
with the input off: `build_final` restores both images' archives into one cache,
so one run cannot hold both. When measuring:

- Dispatch from a branch. A pruned run on `testing` overwrites the shared
  archives that the nightly restores.
- Run the pruned build and the control each from its own new branch, both at
  the same commit. Chunk and rolling tags do not change with the input, so runs
  on one branch share archives.
- The element cache is shared by all branches. A run that logs `element cache
  has every planned ... element` restored no stage archives for that image, so
  it has no restore time to compare.

Keep `quota` in `buildstream-ci.conf` above the unpacked size of each core
archive. Otherwise BuildStream drops part of the restored cache as it starts:
the plan at the top of `Build Core` then shows hundreds of `fetch needed`
elements instead of about a dozen, and the job rebuilds GCC and WebKit.

The tracking workflows open their pull requests with the tuna-os `BOT_TOKEN`
secret. A pull request opened with the built-in `GITHUB_TOKEN` starts no
`pull_request` workflows, so it would never get the gates above.

Ohio keeps Dakota's `build.yml`, `prow.yml`, `pr-autoupdate.yml`,
`pr-cleanup.yml` and `renovate-automerge.yml` in the tree, disabled in the
repository settings. They need projectbluefin's runners, apps and images. Do
not enable them.

## Show Apps evidence

To see how the dock's Show Apps icon draws
([tuna-desktop#3727](https://github.com/tuna-os/tuna-desktop/issues/3727)),
dispatch `test-plain-install.yml`; set `payload_ref` to
`ghcr.io/tuna-os/ohio@sha256:...` to photograph an older image. The
`plain-e2e-desktop-stable` artifact (`-nvidia` appended for that variant) holds
`show-apps-rest.png`, `show-apps-hover.png`, `show-apps-evidence.log`,
`desktop-wallpaper.png`, `desktop-fastfetch.png`, `branding-proof.log` and,
after a failed terminal proof, `desktop-session-state.log`. The CI VM has
`virtio-vga` without virgl: the compositor's OpenGL is llvmpipe and
`runa-tuna` maps only lavapipe for Vulkan. A correct icon there says nothing
about faults in hardware GPU drivers (radv, anv, NVK, NVIDIA) or on real
displays.

## Stable release

`just release` dispatches `promote-stable.yml` on `testing` as a dry run;
`just release --apply` moves `:stable` on both `ghcr.io/tuna-os/ohio` and
`ghcr.io/tuna-os/ohio-nvidia` in lockstep. Add `sha=<full-40-character-SHA>` to
promote a given signed build. The promotion verifies both candidates' cosign
signatures, runs the live ISO, plain install and LUKS install gates against each
digest, and copies each digest to `:stable` and `:stable-YYYYMMDD` without
rebuilding. `rollback-stable.yml` moves both `:stable` tags back to an earlier
signed commit's digests the same way.

## Automatic stable promotion

In Ohio, `ghcr.io/tuna-os/ohio:stable` and
`ghcr.io/tuna-os/ohio-nvidia:stable` follow `testing` in lockstep; the owner
gave standing approval for this. Machines that track `:stable` (the owner's
daily laptop among them) take every promotion on their next `bootc upgrade`, so
the automation only picks a candidate and leaves all checking to the unchanged
`promote-stable.yml`.

`auto-promote-stable.yml` runs after each `Build Ohio (Multi-Runner)` run on
`testing`, every 4 hours, and by hand (`dry_run` defaults to true there).
`scripts/auto_promote.py` decides:

| Rule | Result |
|---|---|
| A `promote-stable.yml` or `rollback-stable.yml` run has not finished | wait for the next trigger |
| `rollback-stable.yml` moved `:stable` after the last promotion, or its move job started and did not succeed (it copies `:stable` first, so a failed run may have moved it) | pause until a person promotes by hand (`just release --apply`) |
| Candidate: the newest `build-ohio.yml` run on `testing` whose `sign_final` succeeded at least 12 h ago | newer builds keep soaking |
| The candidate's digest is already `:stable`, or it is not ahead of `:stable`'s commit | nothing to do |
| `promote-stable.yml` already failed for the candidate and `testing` has moved past it (or a newer signed build is soaking) | wait for the newer build instead of retrying |
| `promote-stable.yml` already failed twice for the candidate | stop with an error; a person looks |
| Otherwise | dispatch `promote-stable.yml` with `target_sha` and `dry_run=false` |

`promote-stable.yml` then verifies the keyless signatures and the key
signatures (`files/tuna/signing/tuna-os.pub`) that installed systems require for
both `ohio` and `ohio-nvidia`, refuses to move `:stable` backwards on either,
and runs the full gates on both exact digests: live ISO build and boot, plain
install, LUKS install. The `ohio` plain install gate also runs the GUI install
proof (`gui_install_proof`), one install driven through the installer as a
person does it, and fails if it does. Only when all six gates pass does skopeo copy each
digest to `:stable` and `:stable-YYYYMMDD`, followed by both stable ISO builds
(kept as Actions artifacts; nothing goes to R2). A failed gate moves nothing. Each gate
checks out the candidate's commit, so its scripts and ISO recipes match the
image even when `testing` has added proofs since. The workflow steps themselves
still come from `testing`: add a new check inside a script the gate already
runs, or make a new step skip a candidate whose commit does not have it. The run
name carries the commit, which is how failures are counted.

The soak is 12 hours of wall-clock time after the build was signed, not a
second gate pass: the full gates take about 2.5 hours of ISO builds and VM
installs, so running them twice per build would double the cost without
covering what the soak covers, which is time for a person or the next
nightly to notice a bad `testing` build before it ships. The 4-hourly
schedule only re-runs the decision, so a build is promoted within about
4 hours of its soak ending, however long `build-ohio.yml` took.

To stop automatic promotion, set the repository variable
`OHIO_AUTO_PROMOTE=off`. To go back, run `rollback-stable.yml` as before; a
rollback pauses automatic promotion until the next manual promotion.
`python3 -m unittest scripts.test_auto_promote` covers the decision rules
offline and runs in `just validate`.

## Changelogs

`changelog.yml` gives each image on `:testing` and `:stable` a GitHub release:
`testing-YYYYMMDD-<commit>` (a pre-release) and `stable-YYYYMMDD` (the latest
release). It compares with the channel's previous release, so a stable release
covers everything since the last stable one.

`scripts/release_notes.py` takes the notes that the range added to
`changelog.d/`, Ohio's `feat`, `fix` and `perf` commits that added none, and
Tuna Desktop's between the two commits pinned in
`elements/tuna/tuna-desktop.bst`. Add a `changelog.d/<kind>-<name>.md` note
(`added`, `changed`, `fixed`, `removed` or `security`) for a change that a
person using Ohio should read about.

It runs after each build and promotion and hourly, publishes only a signed
image whose commit has no release yet, and changes nothing in the registry.
To preview, run it by hand (`dry_run` defaults to true) or locally:
`python3 scripts/release_notes.py --desktop <tuna-desktop clone> render <old> <new>`.

## Operating rules

- Read the workflow at the commit that produced a failure.
- A workflow with no jobs/logs usually failed parsing or validation before job
  creation; inspect syntax and permissions.
- Third-party actions are pinned to full SHAs. Managed
  `projectbluefin/actions@v1` references are intentional exceptions.
- Remote cache access and remote execution are separate; diagnose them
  independently.
- Never report CI as green while required runs are pending or failing.
- Use `just validate` for local graph/configuration validation. Full image build
  and publication evidence come from CI.

Task-specific guidance is loaded on demand from `dakota-ci` or
`dakota-release` under `.agents/skills/`.
