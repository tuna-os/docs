---
sidebar_position: 10
title: "CI & ISO pipeline"
---

How Brussels gets from `.bst` elements to a bootable, installable live ISO —
and how to debug it when it breaks. (Same architecture as tuna-os/tromso;
patterns originate in projectbluefin/dakota and dakota-iso.)

## Secure Boot layer and the image installer

The publish path of `build-multirunner.yml` adds the Secure Boot files to the
image as one layer, before the variant images and the push. BuildStream does
not sign with the tunaOS key. Read [Secure Boot](https://github.com/tuna-os/brussels/blob/main/docs/secure-boot.md) for the
chain, the limits and the test state.

`image-installer.yml` calls the 7-stage installer workflow of tuna-os/tunaOS
for the cell `brussels:xfce`. It is dispatch-only, and it does not publish by
default. The ISO workflows below stay the release path
([#315](https://github.com/tuna-os/brussels/issues/315)).

## Build chain

```
elements/**  ──►  Build Brussels (Multi-Runner)  ──►  ghcr.io/tuna-os/brussels:latest
                        │ (workflow_run)
                        ▼
              Build and Publish Brussels Live ISO  ──►  Actions artifact (no R2)
                        │
                        │
                        ▼ (boot gate: XFCE_LINUX_LIVE_READY on serial + screenshot)
              LUKS Install End-to-End Test (PR round-robin / weekly / dispatch)
```

### Multi-runner build (`build-multirunner.yml`)

With the repository variable `BST_RUNNER=runs-on`, or a dispatch with
`runner=runs-on`, `build_final` runs on the AWS pool `bst-amd64`
of [tuna-os/ci](https://github.com/tuna-os/ci/blob/main/docs/runs-on-aws.md).
The other jobs stay on GitHub's runners. To go back, delete the variable.

The plan, core, and parallel dependency chunks (steps 1-3) use the shared
[tuna-os/bst-ci](https://github.com/tuna-os/bst-ci) reusable workflow. Each
BuildStream desktop repository uses this workflow, with different image names,
targets, and chunk counts.

On main and stable, the local `build_final` job
(step 4) stages the unsigned image. The `secure_boot_sign` job adds the
Secure Boot layer. It is the only job with the key (see
[`secure-boot.md`](https://github.com/tuna-os/brussels/blob/main/docs/secure-boot.md)). The `publish` job pushes the image.

The `sign_final` job then signs the digest under
each name with cosign and no key, and checks the result. `sign_final` has the
only `id-token` permission, and it runs no repository code. See
[`signing.md`](https://github.com/tuna-os/brussels/blob/main/docs/signing.md).

`publish` pushes the image as `ghcr.io/tuna-os/brussels` (`PUBLISH_NAME`).
It then runs `scripts/publish-alias.sh`, which copies each tag to
`ghcr.io/tuna-os/xfce-linux` (`ALIAS_NAMES`) with
`skopeo copy --preserve-digests` and compares the two digests on the
registry. Installed systems that track the earlier name thus get the same
image. `IMAGE_NAME` stays `xfce-linux`: it names the BuildStream target and
the CAS cache artifacts, not the published image. See
[`migration-brussels.md`](https://github.com/tuna-os/brussels/blob/main/docs/migration-brussels.md).

Free GitHub runners can't hold the whole GNOME+XFCE build, so the workflow
splits it:

1. **plan** — The `scripts/ci-build-matrix.py` script from bst-ci plans the
   build. The job checks out the script from bst-ci at run time. This
   repository no longer contains a copy. The job plans all elements, because
   `plan_from_remotes` and `element_cache` are off. Core and the chunks still
   pull what the public caches serve. Change these two inputs together. Turn
   them on again when the junction pins match a current Dakota build and a
   nightly build is green (see the 2026-12-17 row in the troubleshooting log).
   With `plan_strategy: single_owner`, core gets the elements that two or more
   chunks need. Each other element goes to the one chunk that needs it. Each
   chunk has a composite cache key.
2. **build_core** — builds the bootstrap set, pushes the CAS as
   `ghcr.io/…/cache-xfce-linux-core:latest` (zstd tarball via oras).
3. **build_deps** (matrix) — each chunk restores core + its own previous CAS,
   builds, and pushes `cache-xfce-linux-<chunk>:{latest,<cache-key>}`. With
   `delta_chunk_archives`, the pushed archive does not contain the objects
   that the chunk restored from core. Restore core before a chunk. The job
   skips a chunk when GHCR already has its exact cache key.
4. **build_final** — merges the core and chunk CAS tarballs, builds the final
   target (210-minute limit), then builds the variant layers (60-minute
   limit). The variants use the cache of the base build. While it builds,
   `element_cache.py watch` pushes each element that the job built to
   `ghcr.io/…/bst-cache-xfce-linux:<cache-key>`, also an element that is not
   in the plan. The next run pulls these elements first. The key files come
   from the plan artifact of the **plan** job. The job then runs
   `just export` (squash + OCI labels + chunkify) and `just lint`
   (`bootc container lint`, then no empty password, no sudo rule without a
   password and no automatic login in the image). It stages the unsigned image by digest (main
   only).
   **secure_boot_sign** adds the Secure Boot layer. **boot_gate** boots that
   image to the login screen. **publish** checks the layer.
   It then lays the variants over it. It pushes `latest` + date + sha tags
   (main only).

BuildStream settings CI uses live in the checked-in `buildstream-ci.conf`.

**Cache-key invalidation warning:** a change to the cache key of every element
causes a full world rebuild. A change to `name:` in `project.conf` is one
example. Expect chunk jobs to run for hours or reach their six-hour limit once.
They recover after they refresh the GHCR caches.

### Boot gate (`boot-gate.yml`)

`boot-gate.yml` installs the signed image from staging to a disk on ext4 and
boots it with the boot gate harness of tuna-os/tunaOS, before
`publish` moves `latest`. A failure stops `publish`, so no tag moves. The image
decides the verdict itself: `files/boot-contract/` runs only with the kernel
argument `tunaos.e2e`. It checks that greetd
is the display manager, that the greeter runs and stays, and that the session
file is there. The branding check must pass too.

The gate stops at the login screen. The XFCE session (xfwl4) needs a render
node, which a hosted runner does not have, so **no gate covers the session
yet** (tuna-os/tunaOS#5087).

A pull request that changes the contract or the workflow tests its contract on
the published `latest`. To test a digest that is already on GHCR, dispatch
`boot-gate.yml` with it. Neither moves a tag. The serial log and the
screenshots are in the artifact `boot-gate-*`.

### Cache diagnosis (`cache-diagnosis.yml`)

This workflow runs only when you dispatch it, and it builds nothing. The
`compare-run` job compares the plan of an earlier run (`run_id`) with the
final logs of that run. It shows if the pulls failed for the elements that
`build_final` built. Dispatch it soon: the final logs expire after 7 days. The
`query-caches` job runs the remote cache query of the bst-ci planning job on
the full graph. It measures the time, and it counts the artifacts that a cache
lists but cannot deliver. The nightly does not run this query while
`plan_from_remotes` is off, so a nightly log does not show these numbers. The
artifact names of the run contain the results.

### Live ISO (`iso.justfile` + `xfce-linux/`)

`just iso-sd-boot xfce-linux` (see `iso.justfile`, imported from `Justfile`):

1. `just container xfce-linux` — 3-stage `xfce-linux/Containerfile`:
   ghcr payload (kernel modules) → Debian stage builds a dmsquash-live
   initramfs (incl. the `95xfce-linux-isofile` Ventoy dracut module) → final
   stage installs flatpaks (`src/install-flatpaks.sh`) and configures the
   live env (`src/configure-live.sh`).
2. The recipe squashes the payload image and puts it in the squashfs as an
   OCI layout. `/etc/bootc-installer/media-input.json` binds fisherman to
   this layout through the read-only squashfs mount at `/run/rootfsbase`.
   This process enables the offline installation.
3. `xfce-linux/src/build-iso.sh` assembles a systemd-boot UEFI ISO.

The live session automatically logs in to XFCE on Wayland through xfwl4 as
`liveuser`. It starts `org.tunaos.InstallerXfce`.

The ISO build installs this installer from the Flatpak OCI
bundle `ghcr.io/tuna-os/bootc-installer:xfce-x86_64`. The manifest digest
(`INSTALLER_OCI_DIGEST`) pins the bundle. The Containerfile stage
`installer-flatpak` gets the bundle with skopeo and imports it with
`flatpak build-import-bundle --oci`. Then `install-flatpaks.sh` installs
it from a temporary `file://` remote and deletes the remote. The build
uses no TunaOS Flatpak remote.

A symbolic link at `/usr/local/bin/fisherman` points to fisherman.
It uses the shared `org.tunaos.Installer.install` polkit action. See
INSTALLER-FRONTENDS.md in the organization workspace.

### LUKS end-to-end test (`test-luks-install.yml`)

Local equivalent:

```bash
just debug=1 iso-sd-boot xfce-linux     # debug=1 enables SSH (liveuser/live)
just luks-test-qemu xfce-linux          # boot → fisherman LUKS install → reboot → unlock
```

`xfce-linux/src/luks-unlock.py` drives the QEMU monitor. It checks screen dumps
until Plymouth appears, types the passphrase with `sendkey`, and verifies the
installed system boot. The workflow publishes screenshots to the
`ci-screenshots` branch and PR comments. They show the live desktop, Plymouth
prompt, and installed desktop.

## Local builds from the CI cache

CI publishes the BuildStream cache of each build stage on GHCR as a public
package: `ghcr.io/tuna-os/brussels/cache-xfce-linux-<stage>:latest`. The
recipes in `just/local-cache.just` copy that cache to your machine. A local
build then compiles only the elements that differ from `main`.

```bash
just cache-list                    # size, date and digest of the core archive
just bootstrap-cache               # download the core stage (about 13 GiB)
just bootstrap-cache core chunk0-json-c   # add a chunk stage by name
just cache-status                  # count the cached elements of the image
just build-local                   # build oci/xfce-linux.bst from the cache
```

The recipes only read the registry, and they need no login. The download
continues after a cut connection and checks the SHA-256 of the archive.
Set `BST_CACHE_DIR` to use a cache directory other than
`~/.cache/buildstream`.

The script is `scripts/cas_bootstrap.py` from
[tuna-os/bst-ci](https://github.com/tuna-os/bst-ci), shared with tromso.
The recipe downloads it at a pinned commit and checks its SHA-256 before it
runs. `tests/pytest/test_local_cache_pinned.py` guards the pin.

`cache-status` and `build-local` stop if `files/`, `patches/`, `include/` or
`elements/` contain untracked or ignored files. BuildStream puts each file
of a local source directory into the cache key, so one stray file makes the
build miss the cache.

## Source updates

- **Renovate** (`renovate.json`) — GitHub Actions, container tags. Automerge
  on green CI, majors included.
- **`track-bst-sources.yml`** — Renovate can't parse `.bst`; this runs
  `bst source track`. The daily schedule tracks only the local elements
  (`elements/xfce-linux`, `elements/core`) into one automergeable PR. Its
  `junctions` group (also part of `all`) runs only on manual dispatch. Do not
  run it: it tracks upstream and moves the junctions off Dakota's pins. PRs
  made with the default `GITHUB_TOKEN` don't trigger CI. Set the
  `BST_BOT_TOKEN` org secret or a `BOT_TOKEN` repo secret to fix that.
- **`follow-dakota.yml`** — runs daily at 06:30 UTC. It follows the newest
  green `testing` build of projectbluefin/dakota. It sets the
  `freedesktop-sdk.bst` and `gnome-build-meta.bst` junctions, their patch
  queues and the plugin junctions to that build. Junction elements then keep
  Dakota's cache keys and come from cache.projectbluefin.io. It keeps the
  Brussels gnome-build-meta patches (`0100` and up). It opens or updates one PR on `auto/follow-dakota`
  without automerge, because a junction bump can rebuild the world.

## Troubleshooting log (symptom → root cause → fix)

| Date | Symptom | Root cause | Fix |
|---|---|---|---|
| 2026-11-18 | The documented `cosign verify-blob` command accepts an ISO signature made by `build-iso.yml` on any branch | The identity pattern in `README.md` stopped at `build-iso.yml@` and did not name a ref | The pattern ends in `@refs/heads/main$`. Automatic ISO builds run the workflow file on `main`, also for the stable channel. Invariant: `test_iso_verify_instructions_pin_the_signing_branch` |
| 2026-12-04 | A stable ISO boots a nightly live session and installs a system that tracks `:latest` (#298) | Only the embedded OCI layout read `payload_ref`; the live `BASE_IMAGE`, `recipe.json` `imgref` and both installer catalogs stayed on `:latest` | `container` takes `payload_ref` as `BASE_IMAGE`; `embed-oci-payload.sh` rewrites the receipt target, recipe and catalogs to the payload ref. `test_embed_binds_installer_to_payload_ref` guards it. |
| 2026-11-12 | zizmor `dangerous-triggers`: if the image build gets a `pull_request` trigger, a fork PR branch named `main` can start the Live ISO job with its R2 secrets | The `workflow_run` `branches:` filter checks only the branch name, not the repository or the event | The ISO job accepts only successful `schedule` or `workflow_dispatch` runs from this repository. `test_chained_iso_requires_successful_same_repo_image_build` guards it. |
| 2026-10-25 | Failed Multi-Runner runs immediately launch failing Live ISO builds (#131) | `workflow_run: completed` includes failed and cancelled builds | Require a successful upstream conclusion at the ISO job boundary; push and manual triggers remain available. This suppresses failure cascades; it does not verify image publication or gate independent install E2E runs. |
| 2026-07-19 | Every `just` call in CI fails: "multiple candidate justfiles" | `justfile` + `Justfile` both at root; just ≥1.30 hard-errors | ISO recipes moved to `iso.justfile`, imported from `Justfile` |
| 2026-07-19 | All 10 chunk jobs building for 5+ h | `project.conf` `name:` (tromso example) renaming project changes every cache key → world rebuild | expected one-time cost; caches repopulate |
| 2026-07-19 | Installer flatpak never launched in live session | install-flatpaks.sh baked `org.bootcinstaller.Installer` while configure-live.sh wired `org.xfceinstaller.Installer` | both sides now use `org.tunaos.InstallerXfce` |
| 2026-07-19 | Multi-runner never went green since May; every run "cancelled" at ~6.5 h | chunk jobs killed by job-level `timeout-minutes` — a cancelled job never reaches the CAS-push step, so 6 h × 10 chunks of build work was discarded daily (≈720 runner-hours; zero chunk cache packages ever existed on GHCR) | build bounded *inside* the step (`timeout 270m`), push steps `if: always()` — partial CAS salvaged, builds converge across days |
| 2026-07-19 | Failed chunks could publish their exact-cache-key tag and be skipped forever | `for i in 1 2 3 … done` retry loop exits 0 on total failure (status of last `sleep`) | retry loop removed (bst retry-failed/network-retries already cover it); rc propagated |
| 2026-07-19 | LUKS e2e / ISO jobs die in seconds: "Unknown attribute `group`" at Justfile:5 | Ubuntu 24.04 apt ships just 1.21 (predates `[group()]`); old runs survived because ancient just silently picked the group-free lowercase justfile we removed | workflows install just via extractions/setup-just and invoke `sudo "$(command -v just)"` |
| 2026-07-21 | Superseded push checks and image/ISO builds remained queued for hours | high-frequency workflows lacked concurrency groups or explicitly queued stale same-ref work | same-ref concurrency groups cancel superseded image publishes; Test and automatic ISO builds now preserve every run (see #140 below) |
| 2026-10-25 | Merged commits retain cancelled required checks (#140); ISO triggers can also evict each other | Ref-based concurrency groups cancel running work and replace pending work during merge trains | Test uses PR numbers only for PRs and unique run IDs otherwise; ISO uses unique run IDs for automatic triggers and branch groups only for manual reruns. Event-scoped cancellation preserves automatic verdicts; `test_automatic_checks_and_iso_builds_preserve_every_run` guards both policies |
| 2026-09-10 | `build_final` dies with no job log and no uploaded build log; `:latest` last published ~2026-07-19, so every LUKS/Plain E2E run fails with `manifest unknown` | Runner disk exhaustion, not a build error: the check-run annotation on runs 34072176433, 34176106533 and 34298830711 is the runner agent's own `System.IO.IOException: No space left on device` on its `_diag` log. Core plus ten chunk CAS tarballs measured ~266 GB compressed on 2026-09-10 (chunks 20-29 GB each) against ~100-110 GB of runner disk, because each chunk tarball embeds a full copy of core, nothing expires (no `cache.quota`), and `oras pull -o .` staged each tarball on disk before extracting. Run 34298830711 is decisive: the build itself succeeded in 18 min and the runner died in `Export OCI image` | Stream restores via `scripts/cas-restore-stream.sh` (`oras blob fetch --output -`); `cache: quota: 60G` in `buildstream-ci.conf`; check the artifact out and delete the CAS before `just export` (`EXPORT_REUSE_CHECKOUT=1`); log `df -h /` around every merge. Invariants in `tests/pytest/test_ci_disk_invariants.py` |
| 2026-10-25 | Live ISO builds but signing fails with `create bundle file: open : no such file or directory` (run 40116760576) | cosign 3 defaults to signing-config/bundle mode and ignores detached signature/certificate output flags | Explicitly disable signing-config and new-bundle modes for the existing detached-output contract; require nonempty `.sig` and `.cert` before upload. OCI publishing already recovered in merged PR #241 (successful multi-runner run 40051281113). Invariant: `test_iso_signing_preserves_detached_outputs_with_cosign3` |
| 2026-11-25 | Trivy scan and cosign get `MANIFEST_UNKNOWN` for the published image; a tag that fails to push leaves the job green (#308) | `podman inspect` gives the digest of the local copy, not of the manifest on the registry; the retry loop ends with `sleep 5` and returns 0 | Read the digest from `podman push --digestfile`, stop when a tag fails three times, and require one digest for all tags. The alias copy (`scripts/publish-alias.sh`) compares registry digests. Invariant: `test_publish_digest_comes_from_the_registry` |
| 2026-11-25 | A cache restore in `build_core` or a chunk job stops with `stream error: stream ID 1; PROTOCOL_ERROR` and `tar: Error is not recoverable` (each nightly run since 2026-11-02, for example run 45344668715) | GHCR cuts the download of a large blob, and `oras blob fetch` cannot continue it | tuna-os/bst-ci#130: the restore continues with HTTP `Range` and checks the SHA-256 of the stream; the workflow pin moves to that commit |
| 2026-11-25 | Chunk jobs fail at `xfce-linux/xfce4-screensaver.bst`: `meson.build:44:12: ERROR: Dependency "dbus-glib-1" not found, tried pkgconfig` (run 45344668715) | `dbus-glib.bst` ran a bare `./configure --prefix=/usr`, so the library and `dbus-glib-1.pc` went to `/usr/lib`; pkg-config in the SDK reads `%{libdir}` (`/usr/lib/<multiarch>`) | Remove the `configure-commands` override and pass the flags in `conf-local`, which keeps the project's configure arguments. Invariant: `test_dbus_glib_installs_into_the_project_libdir` |
| 2026-12-04 | The build dashboard and the debug-ISO SSH forwards answer on every network interface (#291) | The dashboard bound `0.0.0.0` and accepted cross-site POSTs. `hostfwd=tcp::PORT-:22` has an empty address, and a debug ISO has published passwords. | The dashboard listens on `127.0.0.1` unless `--bind` or `BST_DASHBOARD_BIND` says otherwise, refuses a POST whose `Origin` matches neither `Host` nor `X-Forwarded-Host`, and compares log paths by whole components. Both QEMU forwards bind `127.0.0.1`. Invariant: `test_qemu_ssh_forwards_bind_loopback` |
| 2026-12-12 | LUKS E2E fails in `finalize` with `mount point is busy`, and fork or bot PR runs add HTTP 403 errors (#283) | `xfce-linux/Containerfile` pinned a 2026-11-25 `INSTALLER_OCI_DIGEST` whose fisherman predated `fisherman#530`, and `test-luks-install.yml` and `test-plain-install.yml` failed on HTTP 403 when writing screenshots or PR comments with a read-only token | Update `INSTALLER_OCI_DIGEST` to `sha256:c32daec7ff4514cc41549e5a3882a9ada9c7504a3696de6ddd14c8abc86ec737` (includes `fisherman#530`), and skip HTTP 403 errors in the screenshot upload and PR comment steps. Invariants: `test_installer_bundle_includes_fisherman_var_tmp_fix`, `test_e2e_workflows_tolerate_readonly_token` |
| 2026-12-04 | E2E install gates stayed green while the shipped installer config was never run (#299) | The gates wrote their own recipe (`composeFsBackend: true`) while the ISO ships `composeFsBackend: false`, and `fisherman-install.sh` wrote the hostname and a `rechunker-group-fix` override into the installed `/etc` | `lib_build_recipe` builds the recipe from the ISO's `recipe.json` and `images.json` (only disk, hostname and encryption are test-set); fisherman runs directly and its exit status decides. If the gate goes red, fix `recipe.json`/`images.json`, not the harness. Invariant: `test_install_gates_use_the_shipped_installer_config` |
| 2026-12-17 | The nightly build skips core and all chunks, then `build_final` compiles junction elements from the freedesktop-sdk bootstrap and stops at a time limit (run 50918509114: the 60-minute limit of `Build variant layers`). Commit `c231815` was green on 2026-12-16 and red on 2026-12-17 (#315) | `plan_from_remotes` left out each element that a public cache reported as available. GHCR had all the other planned elements, so no core or chunk job ran and `build_final` did not restore their archives. `Fill the element cache` pushes only planned keys, so the work was lost and each night started cold. The same commit was green one day before, so an outside change is likely. Eviction from the public cache is the suspected cause, not a proven one. #441 put the variant build before the base build, so the variant reached its limit first | Set `plan_from_remotes` and `element_cache` to `false` together: core and the chunks save partial work to their `:latest` archives, and later runs continue from it. Build the variants after the base. The first runs can still stop at a time limit while the archives fill. Invariants: `test_every_element_is_planned_and_no_stage_is_left_out`, `test_remote_plan_and_element_cache_change_together`, `test_stage_archives_are_restored_when_a_key_is_missing`, `test_estimate_describes_the_nightly_plan`, `test_variant_layer_build_follows_base_build` |
| 2026-12-22 | `build_final` builds elements that are not in the plan and no run saves them, so each night builds them again (#459, tuna-os/bst-ci#239) | A public cache lists an artifact but cannot deliver it. The old push step sent only planned keys, and it did nothing while `element_cache` was off | `build_final` reads `plan-keys.txt` and `graph-keys.txt` from the plan artifact, and `element_cache.py watch --graph-keys` pushes each element that the job builds. Invariants: `test_watch_saves_what_the_final_job_builds`, `test_watch_surrounds_the_builds_and_stops_after_a_failure`, `test_pull_gets_the_unplanned_elements_too` |
| 2026-12-30 | No successful publish on `main` for more than 48 h (#504). In run 52416711297 `build_final` succeeded and `secure_boot_sign` failed with exit code 125 about 7 seconds into `Pull the unsigned image`. The gate then skipped the next night (run 52622788527) | Suspected, not proven: a short ghcr.io login or pull failure. The job log was not read. The step tried each once | `Pull the unsigned image` and `Pull the signed image` try the login and the digest pull up to five times with a growing delay. Invariants: `tests/pytest/test_signing_pull_retry.py`. If the step fails again, read the podman error in the job log |

Add rows to this table as you change CI. See the organization `ci-fix-loop`
skill. The
[`docs/ci-troubleshooting/failure-catalog.md`](https://github.com/tuna-os/tunaos/blob/main/docs/ci-troubleshooting/failure-catalog.md)
file in tuna-os/tunaos shows the format.

## Channels: nightly (main) and stable

- **main** is the nightly trunk: the daily scheduled multi-runner build
  publishes `:latest`, `:nightly`, `:nightly-YYYYMMDD`, `:<sha>`. The chained
  ISO build then makes the ISO, but it does not sign or upload it.
- **stable** is a release bookmark branch. A weekly schedule or manual dispatch
  starts `promote-stable.yml`; set `force=true` for an override. A dispatch on
  a branch other than the default branch skips the promotion. The workflow
  verifies the newest nightly build and ISO. It force-pushes that commit to
  `stable` and starts the stable build. The build creates the `:stable` and
  `:stable-YYYYMMDD` tags. The stable ISO embeds the `:stable` payload. The
  build-iso.yml workflow changes `payload_ref` for each channel. It is the only
  channel input. `iso.justfile` `container` uses it as the live `BASE_IMAGE`.
  `embed-oci-payload.sh` writes it to `media-input.json` `targetImgref`,
  `recipe.json` and both installer catalogs
  ([#298](https://github.com/tuna-os/brussels/issues/298)).
- **No R2.** `build-iso.yml` uploads nothing outside GitHub. Every run keeps
  the ISO and checksum as Actions artifacts. A manual dispatch on main with
  `sign=true` also signs it and keeps the signature as an artifact. User
  media moves to the signed installer image on ghcr.io (tunaOS ADR 0018).
- Update PRs from source trackers or Renovate target only main. Stable moves
  only through promotion.

## Release-linked sources

Local elements use upstream **release tags** (globs such as `v[0-9]*`) instead
of development branches. Thus, the daily `bst source track` selects releases.
Some content repositories use branches, such as aurora common, docs,
wallpapers, and the xfwl4 development repositories. Junctions also use a fixed
branch. Do not set `track:` to one exact tag, because the tracker cannot move it.

## Guard rails (what stops a bad commit)

Branch protection needs the pre-merge checks on main. Automerge starts when
they pass. The checks include shellcheck, yamllint, actionlint, BATS, and pytest.
They also include the 52-test luks-unlock suite and `test_iso_invariants.py`.
Each invariant represents a defect that reached users.

The BuildStream graph gate runs `bst show --deps all` on the release target and
resolves junctions. `Just Parse` is also a check. `pr-build-changed.yml`
builds the elements that a PR changes against the core CAS from GHCR. It is
not a required check, and it runs only when a PR changes a `.bst` element.
`estimate-build.yml` builds nothing. When a PR changes `elements/`, `patches/`,
`include/`, `files/` or `project.conf`, it comments with the elements that no
cache has and the estimated time to build them.
It keeps `plan_from_remotes` on while the nightly build has it off. Thus the
"Current" row of its report shows the plan that the nightly build returns to,
not the plan of today. The number of elements to build does not depend on this
input.

Post-merge: salvage-enabled nightly world build → ISO boot gate
(ready-marker + screenshot artifact) → weekly LUKS install e2e
(screenshots on the `ci-screenshots` branch + PR comments). After each
multi-runner build, `run-report.yml` reports where the run spent its time.
The report goes to the job summary, a run-metrics artifact and the PR of the
branch, if one exists. A cloud
routine ("tromso + brussels CI babysitter", every 3 h) diagnoses
completed failures from logs and pushes fixes.

**Rules that keep this healthy:** do not add `paths:` filters to workflows with
required jobs. An absent required check prevents automerge. If you rename a
required job, update the branch protection contexts in the same PR. Do not wrap
a gate in `|| echo`. Such a wrapper hid failures in bst-validate and pytest for
months.

### Pull request CI (`test.yml`)

All required pre-merge checks are in one workflow, `test.yml`. Its `changes` job lists
the changed files and starts only the jobs that those files can affect. A
skipped job reports success, so each required check always reports. If the
`changes` job fails, all checks run. A change to `test.yml` runs all checks.

| Job | Runs when the change touches |
|-----|------------------------------|
| shellcheck | `*.sh`, `*.bash` |
| yamllint | `*.yml`, `*.yaml` |
| actionlint | `.github/workflows/`, `.github/actions/` |
| Renovate Config Validate | `renovate.json` |
| lint .bst files | `*.bst` |
| BuildStream Graph | a file outside docs, tests, scripts, tools, `xfce-linux/`, `.github/` and the justfiles |
| Unit Tests | a file that is not `*.md` or `LICENSE*` |
| Just Parse | `Justfile`, `iso.justfile`, `just/` |

Other workflows also run on pull requests. They are not required checks, but a
failure shows as a red check on the pull request:

| Workflow | Jobs | Runs when the change touches |
|----------|------|------------------------------|
| `actions-security.yml` | `lockfile` (`gh actions-lock --verify` against `.github/workflows/actions.lock`), `zizmor` | any file |
| `codeql.yml` | CodeQL `analyze` | `scripts/**.py`, `tests/pytest/**.py` |
| `pr-build-changed.yml` | `build-changed` | `elements/**.bst` |

A change to one of these workflow files also runs that workflow.

The plain and LUKS install tests build the same ISO and use different install
paths. A change to their shared inputs (`xfce-linux/`, the justfiles,
`scripts/lib-install-qemu.sh`) runs one of
the two tests. The run number selects the test. Set the repository variable
`E2E_ROUND_ROBIN_SIZE` to 2 to run both. A change to the install script or
workflow of one test always runs that test. The two tests run fully on their
weekly schedules and on manual dispatch.

## Rollback

`rollback-stable.yml` runs only through manual dispatch and defaults `dry_run`
to true. Only a run on the default branch moves the tags and the branch; a run
on another branch only verifies the target. It reverses a promotion. First, it
verifies that the target `:<sha>` image exists. Then, `skopeo copy
--preserve-digests` sets `:stable` and a dated `stable-rollback-*` tag.

The workflow force-pushes the stable branch to the same commit so the branch and
tag cannot differ. It shares the concurrency group of the promotion workflow,
so both cannot run at once. The workflow does not check a signature
before the retag. An image from before the keyless signature has none.

### Serial log permissions in install E2E (#135)

| Symptom | Cause | Fix / invariant |
| --- | --- | --- |
| Plain installed boot times out, then `tail` reports `Permission denied` (run 39399656661) | QEMU runs under sudo and can create root-owned 0600 serial logs; unprivileged grep hides the read error and never sees readiness or emergency markers | Read live and plain-installed serial logs with sudo, matching QEMU and the LUKS unlock helper; `test_qemu_serial_readers_use_qemu_privileges` guards both readiness and diagnostic reads. |
| The ISO boot gate fails with "the XFCE session did not come up", and the screenshot shows GNOME Shell (run 45545036042) | `configure-live.sh` set `DefaultSession=xfwl4`. The ISO is built from the last published image, and that image (2026-11-02) names the session `xfce-wayland`. GDM does not find the name and uses the GNOME session of gnome-build-meta, with no error. | `configure-live.sh` takes the session name from the image and stops the build when the image has no XFCE Wayland session. `test_live_session_name_comes_from_the_payload_image` |
| The ISO boot gate fails with "the XFCE session did not come up", the screenshot shows the GDM greeter, and the serial log has no `XFCE_LINUX_SESSION_*` line (runs 45896953176 to 51068909066; #350) | Two causes. The gate started QEMU with `-display none`, so the guest GPU had no render node; xfwl4 has no software path, stops with `NoRenderNode`, and GDM returns to the greeter. And `session-ready.service` opened `/dev/ttyS0` itself: `serial-getty@ttyS0` hung up the line, and the FAILED report was lost. | `scripts/live-boot-check.sh` boots the ISO with `virtio-vga-gl` in Xvfb, like `capture-screenshots.py --gl`, and the marker units write to `journal+console`. `test_iso_boot_check_gives_xfwl4_a_render_node` and `test_live_markers_do_not_open_the_serial_port` |
| `just dashboard` prints "Dashboard starting" but nothing listens; the log says `can't open file` | The cleanup moved the dashboard to `tools/`; the recipe kept the old root path and runs backgrounded, so the failure is silent. The script also defaulted to `oci/aurora.bst` and to `tools/` as project dir | Recipe launches `tools/bst-dashboard.py`; defaults are `oci/xfce-linux.bst` and the repo root. `test_justfile_directory_paths_resolve` checks every `{{justfile_directory()}}/` path exists (generated outputs allow-listed); `test_dashboard_defaults_target_this_project` |
| LUKS E2E fails in finalize with `mount: /var/mnt/fisherman-target: mount point is busy`, then `cryptsetup luksClose fisherman-root: Device or resource busy` (runs 47373883639, 47906031229; tracked by #283) | The fisherman bundled in the installer Flatpak predates tuna-os/fisherman#530: it bind-mounts the target scratch over the host `/var/tmp` for the whole install and ignores a failed restore. A host `PrivateTmp=yes` service that starts in that window pins the target btrfs and blocks `remount ro` (tuna-os/fisherman#505). | `scripts/lib-install-qemu.sh` (`lib_fisherman_cmd`) runs fisherman under `unshare --mount --propagation private` when the namespace can be made, so the bind is private and gone at exit; it falls back to the old host-wide bind otherwise. `test_fisherman_var_tmp_redirect_is_contained` guards it. |
| LUKS E2E accepts the passphrase, then reports `emergency shell suspected (framebuffer stable but dark, brightness=0.00)` (run 51260473127) | `luks-unlock.py` did not see `Started greetd.service` on the serial console, and its framebuffer fallback took two equal black frames for an emergency shell. systemd stops its status output when the serial getty takes the console; only the plain install test forwarded the journal there. | `luks-install-qemu.sh` also sets `systemd.journald.forward_to_console=1`, and a blank frame is no verdict: the script polls until its deadline. `test_install_gates_forward_the_journal_to_the_serial_console` and `test_post_passphrase_blank_screen_waits_for_the_greeter` guard both. |
| `capture-screenshots.yml` fails at the disk install with `root partition 3 has type <none>` (run 50684191168; #425) | The host loopback `bootc install to-disk` depends on the runner's udev, which does not see the loop partitions, and the `/run/udev` mount from #437 did not help | The workflow builds the disk with `just generate-bootable-image-bcvk` (`bcvk to-disk` runs the install in an ephemeral VM), installs bcvk pinned to a `--tag`, and installs `virtiofsd`. `tests/pytest/test_capture_screenshots_bcvk.py` guards it. |
| The screenshot VM exits before Thunar appears on the xfwl4 4.21.1 image (run 50710955153; #425) | QEMU's `virtio-vga` had no virgl render node. xfwl4 logged `Unable to become drm master`, `NoRenderNode`, and `Failed to initialize primary GPU node`; GDM closed the session before xfce4-panel started. | `capture-screenshots.py --gl` uses `virtio-vga-gl`, which provides a render node to xfwl4 and lets the session start. The upstream report remains a draft because the failure was specific to the no-virgl VM. Re-run `capture-screenshots.yml` to verify the Thunar frame, terminal, and os-release on the 4.21.1 image. `test_screenshot_capture_enables_virgl` guards the setup. |
| `capture-screenshots.yml` exits before QMP connects (run 50786761798; #425) | QEMU's EGL display could not load `libEGL.so.1`, so it exited before creating the QMP socket; the script then reported a bare socket error after waiting. | Install the `libegl1`, `libgles2`, and `libgl1` loaders, preflight `libEGL.so.1` and `libGLESv2.so.2` before building the ISO, and use Mesa software rendering. `capture-screenshots.py` polls QEMU while waiting for QMP and reports its exit code. `test_screenshot_capture_checks_egl_and_qemu_startup` guards the workflow and script. |
| Screenshot capture reaches the xfwl4 session but QMP screendump fails with `no surface` (run 50836915663; #425) | QEMU's `egl-headless` display could not make an EGL context current on the host's vgem node (`EGL_BAD_ACCESS`), leaving screendump with no surface. | Remove vgem and use QEMU's SDL GL display under Xvfb with Mesa llvmpipe (`LIBGL_ALWAYS_SOFTWARE=1`). Retry missing-surface screendumps, then log `NOT captured` and continue to collect versions and remaining shots. `test_screenshot_capture_enables_virgl`, `test_screenshot_capture_qemu_gpu_modes`, and `test_screenshot_capture_retries_missing_surface` guard this path. |
| Every `capture-screenshots.py --gl` picture would be `NOT captured: ... no surface`, also with the SDL display (found in the QEMU 10.2 source, before a run; #425) | With virgl the guest scans out a GL texture. `qemu_console_surface()` returns NULL for it, so QMP `screendump` fails on every display type, not only on `egl-headless`. | With `--gl` the script finds the QEMU SDL window with `xwininfo` and reads it with ImageMagick `import`. The Xvfb screen is 3840x2160, because SDL does not center its window again after the guest changes to 1920x1080. A failed `failure.png` no longer hides the first error. `test_screenshot_capture_gl_reads_the_qemu_window` and `test_screenshot_capture_failure_picture_keeps_the_first_error` guard this path. |
| The `Capture screenshots` step fails after about 3 minutes with `RuntimeError: the serial socket closed` (run 50917238032; #425) | Open. The connection to the VM closed while the script used the debug shell. The script did not record how QEMU ended, so the cause is not known. | The next run records it: the error gives QEMU's exit code or signal, the display mode, and the last shell command; `qemu-<mode>.log`, `serial-<mode>.log`, and `shell-<mode>.log` keep the output of each attempt; `qemu-backtrace.txt` has the backtrace of a core file; and the job log shows `dmesg` and `free -m`. If QEMU itself dies with `sdl,gl=on`, the script boots once more with `sdl,gl=es`. `facts.txt` (os-release, kernel, xfwl4 version, `ldd` of xfce4-terminal and Thunar) is written before the wait for the desktop. The `test_screenshot_capture_*` tests with a fake QEMU and `test_screenshot_workflow_keeps_a_qemu_backtrace` guard this. |

The earlier missing `:latest` publication failure is distinct: merged #147
unblocked the build and #241 restored scheduled publication. The October 20
Plain run successfully built its ISO and booted QEMU before this log-access
failure. This fix does not resolve all guest boot failures.
