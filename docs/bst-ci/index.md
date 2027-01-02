---
sidebar_position: 1
sidebar_label: "bst-ci"
title: "bst-ci"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/bst-ci
---

Shared workflows for GitHub Actions that the BuildStream desktop-image repos
of tuna-os call. The callers now are `tuna-os/tromso`,
`tuna-os/brussels` (formerly `tuna-os/xfce-linux`), `tuna-os/ohio` and
`tuna-os/athens` (`lint-bst.yml` only). The [Consumers](#consumers) table
gives the caller workflow of each. Any other repo that builds a desktop image
with BuildStream can use them too, in or out of the `tuna-os` org.

To start a new image, use
[tuna-os/bst-image-template](https://github.com/tuna-os/bst-image-template).
It junctions Bluefin (projectbluefin/dakota) at a commit with a green build.
Thus Dakota's elements come from Bluefin's cache, and you build only what you
add. Its CI already calls these workflows.

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Why

The pipeline for a chunked build on many runners has three stages: plan,
core, and parallel dependency chunks. The stages keep their CAS state in zstd
tarballs on GHCR. This pipeline is the same in each desktop repo, except for
the image name, the build target, and the number of chunks. Maintainers
copied it by hand between `tromso` and `brussels`, and the copies drifted.
Each CI fix had to go in twice, and it was easy to forget one copy.

## Usage

```yaml
jobs:
  multirunner:
    uses: tuna-os/bst-ci/.github/workflows/multirunner-build.yml@<sha>  # a commit SHA of this repo, not a branch: see "Versioning"
    with:
      image_name: your-image
      bst_target: oci/your-image.bst
      num_chunks: '10'      # optional, default 10
      core_split: '200'     # optional, default 200

  build_final:
    needs: multirunner
    if: always() && !contains(needs.*.result, 'failure') && !contains(needs.*.result, 'cancelled')
    runs-on: ubuntu-24.04
    # ... export, sign, push — stays in your own repo. See "Scope" below.
```

`multirunner-build.yml` runs `scripts/ci-build-matrix.py` (also in this repo)
inside the pinned `bst2` container. The script divides the uncached elements
into a core set and `num_chunks` round-robin chunks, with composite cache
keys. It is a plain script, and it makes no assumptions about the repo that
calls it.

`multirunner-build.yml` checks this repo out into `.bst-ci/` next to the
checkout of the caller, and runs the script from there. Thus **consumers must
not keep their own copy** of this script. tromso and brussels both had a
copy. Both repos removed it when this workflow no longer used it.

### Stop chunks from a rebuild of the same expensive elements

Chunks are **round-robin** slices of the dependency order. Thus chunk *i* holds
elements from all parts of the graph. Some of these elements are near the
end, and their transitive closure is almost everything. A chunk builds each
dependency that is not already in the core CAS that it restored. Thus
different chunks do the same work again.

A measurement on tuna-os/brussels found 2.6× (487 distinct elements, 1281
element builds in one run). On tuna-os/tromso, the factor was 3.4×. In each
run, 4–5 chunks built LLVM, and each LLVM build took about 2 hours.

These inputs address this, and none of them disturbs the chunk caches that
are already on GHCR:

| Input | Default | What it does |
| --- | --- | --- |
| `extra_core_targets` | `''` | Extra elements built in `build_core` *in addition to* the first `core_split` plan entries. The chunk matrix is still derived from `core_split` alone, so chunk names and cache keys are unchanged. Anything listed here is built once and reaches every chunk through the shared core CAS. |
| `keep_going` | `false` | Builds every element that can still build after one fails, instead of stopping at the first failure. The job still fails, and its log names every failed element. Use it while bringing up a project that has never built, where each run would otherwise show only the next error. |
| `soft_core_budget` | `false` | Lets `build_core` exhaust its budget without failing the job. Core is a cache-warming job whose partial CAS is pushed either way, so when you deliberately give it more work than fits in one job the timeout is a checkpoint, not a fault. Only exit code 124 is softened. |
| `soft_chunk_budget` | `false` | Lets dependency chunks treat exit code 124 as a cache-warming checkpoint instead of failing the run. This allows the caller's `build_final` job to consume the partial CAS and lets later runs resume from the rolling cache. Real build errors still fail. |
| `delta_chunk_archives` | `false` | Archives each chunk without the CAS objects that it restored from core. Then a chunk archive holds only the work of that chunk, and `build_final` does not download core again for each chunk. Restore core before the chunks, as `build_final` already does. |

An increase of `num_chunks` is *not* a substitute. With round-robin slices,
more chunks copy the duplicated closure onto more runners, and do not divide
the work. Also, the workflow names each chunk from its first element
(`chunk{i}-{label}`). Thus a change to `num_chunks` **or** `core_split` gives
every chunk a new name and discards every warm chunk cache. The maintainers
added `extra_core_targets` for this reason. With it, you can move the shared
spine into core and not pay that cost.

`core_budget_minutes` (default `'270'`) sets the `timeout` around the
`bst build` of core. This timeout must stay inside the 360-minute job timeout.
It must also leave time for the archive and push of the CAS that follow it,
and that step grows with the cache. One chunk took 16 minutes to push a CAS
of a similar size.

`chunk_budget_minutes` (default `'270'`) sets the same timeout for each
dependency chunk. A job-level timeout cancels the job and discards the whole
chunk. A large chunk CAS can take an hour to push. If the chunks of a repo
stop at 6 hours in the "Push Chunk CAS" step, decrease this value.

`chunk_timeout_minutes` (default `360`) sets the job timeout of each chunk.
When a chunk reaches it, GitHub stops the job and the chunk does not push its
CAS. Thus set it to at least `chunk_budget_minutes` + 60. If you set a lower
value, the `planning` job fails. In tromso and brussels, the restore, archive
and push took up to 56 minutes more than the build budget. To make chunks
shorter, decrease `chunk_budget_minutes` and this value together.

### Plan only what no remote cache has

`plan_from_remotes` (default `false`) removes elements from the plan when a
remote cache has them. The `planning` job runs `bst artifact show --deps all`
with the caller's `buildstream-ci.conf`, so the remote caches in that file
count. Without this input, the planner sees only an empty local cache. Thus
it gives every element to core or to a chunk, and each job pulls those
elements and archives them again.

On Ohio, remote caches have 1,136 of 1,206 elements. With this input, core
gets the other 70 and no chunk runs. The jobs pull the remote elements when
they need them. A caller without `buildstream-ci.conf` gets the usual plan.
The chunk names and cache keys change, so the chunk caches start again one
time. Set the same input on `estimate-build.yml` to estimate this plan.

If remote pruning leaves no build jobs, the workflow schedules the uncached
dependency graph as a fallback. Those jobs populate the per-element and stage
caches that `build_final` restores, rather than leaving it to build the graph
serially if its remote cache is unavailable.

A remote can list an artifact after its storage deleted the content. The pull
then fails, and BuildStream builds the element in the job that needs it. That
job can be `build_final`. Thus the query also asks the storage of the remote
for the content that a pull fetches. It downloads the artifact proto and the
directory listings, but no files. An element that a remote cannot deliver
stays in the plan. The log of the `Generate Build Matrix` step names it
("is listed but cannot be pulled"). `prune_public_cached` and
`estimate-build.yml` use the same query.

The query can check file blobs only on a remote that implements
`FindMissingBlobs`. The public BuildStream caches do not. For such a remote,
the query downloads the metadata, public data and build logs too. If the
remote serves them, the element counts as available, and one warning for each
remote says "file blobs were not checked". If only file blobs are gone, the
pull can still fail, and the job that needs the element builds it.

BuildStream asks the remote caches about one element at a time. On Ohio's
1,206 elements with three remotes, that takes about 17 minutes. So both
workflows run `bst` through `scripts/bst_parallel_query.py`, which asks 16 at
a time. In the container, `BST_CI_QUERY_JOBS` sets that number, and 1
gives BuildStream's own loop.

### Give each element one owner

`plan_strategy` (default `round_robin`) says how the planner divides the
elements to build between core and the chunks. `round_robin` puts the first
`core_split` elements in core and deals the rest out in turn. Each chunk
then builds again much of what the other chunks need. With
`plan_from_remotes`, few elements are left, so core gets all of them: on
Ohio, core built 86 elements on one runner for 167 minutes
(run 47607752294).

`single_owner` uses `graph_plan.plan_graph` instead. An element that two or
more chunks need goes to core. Every other element goes to the one chunk
that needs it. The plan balances the chunks by the build minutes in
`data/build-times.json`. `core_split` does not apply. The estimate shows
this plan in its own row.

### Skip the stages that GHCR already has

In the plan job, a query asks GHCR for the exact archive of each stage, by
its cache key (`scripts/cached_stages.py`). A chunk or a core that is there gets no
job. A job that only finds its own archive on GHCR costs a runner. It also
costs the wait for that runner. On Ohio run 47922584678 three such chunks waited 47 minutes,
and core restored for 11 minutes to build nothing. `build_final` waited for
all of them.

Core gets a key like a chunk does (`core_key`, from its elements' keys).
After a complete core build, the build job tags the archive with that key.
It also moves the tag that other runs restore. That tag is `latest` on the
default branch, and the ref scope on another ref. When the plan skips core,
the chunks restore core by its key, and the `core_tag` output names it for
the caller's final job. A lookup that fails counts as "not there", so the
stage runs. With `prune_public_cached`, core's key tag ends in `-pruned`, so
the plan does not take an unpruned archive.

### Keep other refs out of the default branch's cache tags

Only a run on the repository's default branch writes the `latest` and
unprefixed exact-key tags. These are the tags that the other runs and
`scripts/cas_bootstrap.py` restore.

A run on another ref writes under a scope that comes from the ref. The scope
is `ref-` and the first 16 hex digits of
the SHA-256 of the full ref. The tag for other runs to restore is `ref-HASH`,
and the exact-key tag is `ref-HASH-KEY`. A run on a branch executes that
branch's Justfile and elements with `packages: write`. No reviewer approved
that content, so it must not replace the cache of the default branch.

A run restores its own scope first. When that scope has no archive, the run
restores the default branch's tag. A new branch therefore starts from the
default branch's cache and keeps its own checkpoints. The `cache_tag` output gives the tag that the run writes for other runs
to restore. The `core_tag` output gives the core archive to restore. On
another ref, `core_tag` has the scope prefix when the plan finds a complete
core archive for that ref.

A caller's final job must restore the same scope before it falls back to the
default branch's tags. Pass `needs.multirunner.outputs.cache_tag` to it. For
core, restore `CACHE_TAG`, then `latest`. For each chunk, restore
`CACHE_TAG-CACHE_KEY`, then `CACHE_TAG`, then `CACHE_KEY`, then `latest`.
On the default branch, `CACHE_TAG` is `latest`, so these are the tags that
the caller uses today.

The plan job also outputs `final_key`, `final_cached` and `final_tag`. `final_key` is the
full key of `bst_target`, combined with the keys of any `extra_final_targets`
(such as variant layer elements). When `cache-<image><arch>-final:<final_tag>`
exists on GHCR, `final_cached` is `true`. `final_tag` is `final_key` with the
cache scope prefix (`cache_key_prefix`), which is empty on the default branch.
Callers restore and push the final archive under `final_tag`, never the bare
`final_key`, so a scoped ref cannot write into the default branch's tags.

### Speed up the caller's final job

Callers own `build_final`, so they adopt these helpers in their own workflow:

1. **Reuse the checked-out final artifact when `final_cached` is `true`.**
   Before you restore core or chunks, run `cas_transport.py restore-final` on
   `cache-<image><arch>-final:<final_tag>`. When it succeeds, skip the CAS
   restore, the `bst build`, and the cache drop, and go straight to export. If
   the restore fails, give a warning, remove any partial `.build-out*` tree,
   and run the full build. After a full build and checkout, pack and push
   `.build-out` (and any `.build-out-<variant>` trees) with `archive-final` and
   `push --best-effort`:

```yaml
      - name: Restore cached final artifact
        id: final_cache
        if: needs.multirunner.outputs.final_cached == 'true'
        env:
          FINAL_TAG: ${{ needs.multirunner.outputs.final_tag }}
        run: |
          REPO_LOWER=$(echo "${{ github.repository }}" | tr '[:upper:]' '[:lower:]')
          FINAL_REF="ghcr.io/${REPO_LOWER}/cache-${IMAGE_NAME}-final:${FINAL_TAG}"
          if python3 .bst-ci/scripts/cas_transport.py restore-final "$FINAL_REF" "$GITHUB_WORKSPACE"; then
            echo "restored=true" >> "$GITHUB_OUTPUT"
          else
            echo "::warning::final archive restore failed; running full build_final"
            rm -rf .build-out .build-out-*
            echo "restored=false" >> "$GITHUB_OUTPUT"
          fi
```

```bash
# After checkout on a full build:
FINAL_REF=$(python3 .bst-ci/scripts/cas_transport.py ref "$GITHUB_REPOSITORY" "$IMAGE_NAME" "" final "$FINAL_TAG")
if python3 .bst-ci/scripts/cas_transport.py archive-final "$GITHUB_WORKSPACE" "$RUNNER_TEMP" \
    final.tar.zst .build-out --bst2-image "$BST2_IMAGE" --shards 8 --reserve-bytes $((2 * 1024 * 1024 * 1024)); then
  shopt -s nullglob
  files=("$RUNNER_TEMP"/final.tar.zst "$RUNNER_TEMP"/final.tar.zst.part*)
  python3 .bst-ci/scripts/cas_transport.py push --best-effort "$FINAL_REF" "${files[@]}"
  rm -f "${files[@]}"
fi
```

1. **Mount a sparse image for the CAS.** Mount a sparse ext4 image at
   `~/.cache/buildstream` before you restore core and chunks. After checkout,
   unmount and remove that one file to free the CAS instead of `rm -rf`
   across millions of CAS objects:

```bash
python3 .bst-ci/scripts/cas_transport.py scratch-mount "$HOME/.cache/buildstream" --size 100G
# ... restore CAS, build, and check out .build-out ...
python3 .bst-ci/scripts/cas_transport.py scratch-drop "$HOME/.cache/buildstream"
```

1. **Run the single-pass export in `scripts/chunkify.sh`.** Pass `--oci-dir .build-out`
   to `chunkify.sh` instead of a `podman load` and `podman build --squash-all`.
   `chunkify.sh` unpacks the layers once, edits `os-release` (`--version-id`),
   deletes any `--remove` paths, checks the tree against
   `.dakota/ownership-final.json`, applies xattrs directly, and runs chunkah
   with `--compressed`:

```bash
.bst-ci/scripts/chunkify.sh \
  --project-dir . \
  --oci-dir .build-out \
  --output-oci .chunked-oci \
  --compressed \
  --max-layers 128 \
  --version-id "$DATE_TAG" \
  --label "org.opencontainers.image.created=$CREATED" \
  --label "org.opencontainers.image.revision=$GITHUB_SHA" \
  --label "org.opencontainers.image.version=latest" \
  "localhost/${IMAGE_NAME}:latest"
```

Omit the trailing `<image_ref>` when no later step needs podman storage, and
push `.chunked-oci` directly with
`skopeo copy --preserve-digests oci:.chunked-oci docker://...`.

### Split CAS archives into shards

`cas_shards` (default `1`) splits each core and chunk CAS archive into that
many files. Objects go to a shard by their two-hex directory; everything
outside `cas/objects` stays in the first file. The files are the layers of
one manifest. `cas_transport.py restore` reads the layers at the same time,
each with its own download, zstd and `cas_untar.py`.

One stream on a GitHub runner downloads at 58 MB/s, and one writer creates
CAS files at 64 MB/s. Eight ranges at once downloaded at 220 MB/s, and eight
writers created 2.3 times as many files per second as one
([#152](https://github.com/tuna-os/bst-ci/issues/152)). Callers that
restore with `cas_transport.py` must pin this revision or a later one before
they set `cas_shards`; an older restore reads the first layer only.
`cas_bootstrap.py pull` seeds every layer.

### Start chunks beside core

`early_chunks` (default `false`) splits each chunk in two. The first part
holds the elements that need nothing core builds. It runs in the
`build_early` job, which starts after the plan, at the same time as core.
The second part waits for core, as before, and restores the archives of the
early parts that it needs.

On Ohio run 48148720021 the kernel needed only artifacts that a remote had.
It waited 109 minutes for core to build and push. The estimate for that plan
goes from 3 h 00 min to 1 h 39 min. Use it with `plan_strategy:
single_owner`. The caller's final job restores every chunk in `matrix_keys`,
and the early chunks are in that list.

### Keep each element as its own cache entry

`element_cache` (default `false`) keeps a second cache next to the stage
archives: one OCI artifact for each element, at
`ghcr.io/<owner>/<repo>/bst-cache-<image>:<cache key>`
([#187](https://github.com/tuna-os/bst-ci/issues/187)). Each build job runs
`scripts/element_cache.py watch` in the background. When an element is in
the local cache, the script pushes it. Thus a job that stops keeps the
elements that it completed. The first pass also pushes the job's own targets
that the restored archives hold.

An entry holds the artifact ref and the CAS objects of the artifact. These
are the objects that BuildStream needs to use it as a dependency: the files,
the metadata, the public data and the logs. An entry does not hold the build
tree or the sources.

The script pushes the elements in the plan, which are normally the
elements that no remote cache has. It also pushes an unplanned element that
a job had to build, because no remote delivered it. If remote pruning leaves
no build jobs, the fallback also schedules all uncached dependencies so the
final job can restore their element or stage caches. It does not push a failed
build. A registry error gives a warning and does not stop the build. Runs for
pull requests do not push.

The stage archives do not change. The workflow output `plan_artifact` names
the artifact that holds the files of the plan. Each line of a key file is
`element=key`:

| File | Elements |
| --- | --- |
| `plan-keys.txt` | The planned elements. The output `element_keys` has the same list. |
| `final-keys.txt` | The planned elements that only the final job builds (`final_element_keys`). |
| `graph-keys.txt` | All the elements that the target needs, planned or not. |

The final job of a caller can download the artifact, pull the elements, and
then restore the stage archives only if planned keys are missing:

```yaml
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333  # v8.0.2
        continue-on-error: true
        with:
          name: ${{ needs.multirunner.outputs.plan_artifact }}
          path: ${{ runner.temp }}/plan
```

```bash
plan="$RUNNER_TEMP/plan"
base=$(python3 element_cache.py ref "$GITHUB_REPOSITORY" "$IMAGE_NAME" "")
python3 element_cache.py pull ~/.cache/buildstream "$base" \
  --plan-keys "$plan/plan-keys.txt" --graph-keys "$plan/graph-keys.txt" --missing missing.txt
if [ -s missing.txt ]; then restore_the_stage_archives; fi
```

If the download fails, there is no `plan-keys.txt`. The `pull` then warns and
reports a missing key, so the job restores the stage archives.

Do not put `element_keys` in an environment variable. Linux refuses a
variable of 128 KiB, and the keys of about 1,100 elements are longer. When the
list is too long, the output holds one key that no cache has. Thus a caller
that still reads the output finds a missing key and restores the stage
archives.

A stage that GHCR already has runs no job, so its elements do not go into the
element cache. Also, the final build can make some planned elements itself.
After the final build, the final job has every planned element. On a run that
is not for a pull request, it can push the elements that the cache does not
have yet. The next runs then find them.

A remote can also lose an artifact after the plan. The final job then builds
elements that are not in the plan. The final job is in the caller's workflow,
so bst-ci does not save these elements: the caller must add the step below.
With `--graph-keys`, the final job pushes these elements too, and the `pull`
of the next run gets them. Start `watch` before the
build, not `push` after it. Then a final job that reaches its time limit
keeps the elements that it completed. The job needs `packages: write`:

```bash
nohup python3 element_cache.py watch ~/.cache/buildstream "$base" \
  --plan-keys "$plan/plan-keys.txt" --own-keys "$plan/plan-keys.txt" \
  --graph-keys "$plan/graph-keys.txt" \
  --state "$RUNNER_TEMP/element-cache.state" --stop-file "$RUNNER_TEMP/element-cache.stop" \
  > "$RUNNER_TEMP/element-cache.log" 2>&1 &
watch_pid=$!
status=0
just bst build "$TARGET" || status=$?   # a failed build also keeps what it completed
touch "$RUNNER_TEMP/element-cache.stop"
wait "$watch_pid"   # in the same step; it makes one more pass for the last elements
exit "$status"
```

If the build and the end of the push are in different steps, do as the "Finish
the element cache push" step of `multirunner-build.yml` does, with
`if: always()`.

### Spread core's leftovers when core runs out of time

`core_overflow_jobs` (default `0`) starts that many `build_core_overflow`
jobs after core, but only when core ran out of `core_budget_minutes`. Each
job restores the partial core archive and builds its own share of what core
left unbuilt (`scripts/core_overflow.py` splits it with the same planner as
`plan_strategy: single_owner`). The chunks restore those archives before they
build, and the caller's final job gets them in `matrix_keys` and `cache_keys`,
so callers need no change. The jobs tag their archives with the run, never
`:latest`: the next run's core resumes from its own partial archive.

Without them, every chunk built the leftovers it needed itself. Each core
element is one that two or more chunks need, so they built the same ones
again. On tromso run 48480773363 the chunks made 251 builds of 131 elements.
They built 99 of them twice, and three chunks ran out of time. The final job
then built the 164 missing elements on one runner, for about 4 hours. The jobs use `chunk_budget_minutes`,
`chunk_timeout_minutes` and `soft_chunk_budget`, as the chunks do.

### Call the workflow more than once in a run

`artifact_suffix` (default empty) goes at the end of the names of the
`plan-report` and `build-logs` artifacts. Artifact names must be different in
one run. Thus a workflow that calls `multirunner-build.yml` two or more times
must set a different suffix for each call. The canary uses `-pass1`, `-pass2`
and `-pass3`.

### Stop the run after a chunk fails

`fail_fast` (default `false`) sets `fail-fast` on the chunk matrix. When one
chunk fails, GitHub cancels the other chunks. When a chunk fails, the caller
skips `build_final`. Thus the other chunks only fill the cache
for the next run.

A cancelled chunk still pushes its CAS to the `:latest` tag, because that step
uses `if: always()`. It does not push the exact `:<cache_key>` tag. A chunk
that stops at its budget under `soft_chunk_budget` does not fail, so it does
not cancel the other chunks.

Set `fail_fast: true` when the same build error occurs again in each run.
Keep it `false` when failures are transient (for example, registry errors)
and the other chunks must run to the end to fill a cold cache.

### Cancel a run that a newer manual run replaces

Each caller sets `concurrency` in its own workflow. This repository
cannot control the queue of its caller. With the configuration
that follows, a new `workflow_dispatch` run on a ref cancels the active run
on the same ref. Scheduled runs and push runs do not cancel the active run.

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'workflow_dispatch' }}
```

A manual run also cancels an active scheduled run on the same ref. The
cancelled chunks still push their CAS, as the previous section tells.

Cache restores extract the compressed blob as it streams from the registry.
They do not keep a compressed copy beside the expanded CAS.
Legacy source archives, logs and temporary CAS files do not enter the restore.
This avoids the extra disk copy that exhausted an Athens runner during restore.
A missing cache leads to a fresh build; a corrupt download or extraction fails.

The registry can stop a large download before the end. The restore then
continues from the last byte with an HTTP `Range` request, and the job does
not fail. The restore calculates the SHA-256 of the full stream. If the value
is not the layer digest in the manifest, the step fails.

Enable `soft_chunk_budget` when chunks often reach their budget but still
make useful progress. A chunk that times out publishes only its
`:latest` cache tag, which moves forward with each run. It does not publish
the exact `:<cache_key>` tag, because that tag means that the chunk is
complete. Thus repeated runs converge, and a chunk that is not complete
cannot show as complete.

Keep the input disabled when a timeout must stop the final assembly.
`soft_core_budget` applies the same policy for exit code 124 to the serial
core job. The two inputs are independent.

The build jobs use `--on-error quit`.
After a task fails, they finish active tasks and stop.
They do not start more work after a compilation error.

The action caches sources in `~/.cache/buildstream/sources`.
The `just bst` recipe mounts this host directory.
Keys include the runner architecture, element definitions, project configuration,
includes, and patches. The architecture-specific prefix allows reuse after
recipe changes. The plan job uses the same host mount as core and chunk builds.

The core job and each chunk use separate restore and save actions.
They save sources even if compilation fails.
Each snapshot key includes its stage, run ID, and `github.run_attempt`.
Cache entries are immutable.
The save action therefore uses a new key for each snapshot.

The restore uses the newest snapshot for the same recipes and architecture first.
If none exists, it uses an older snapshot for that architecture.
The plan job has a separate cache for junction discovery.
A chunk with an exact GHCR hit does not save sources because it ran no fetch.
See GitHub's [cache strategies](https://github.com/actions/cache/blob/main/caching-strategies.md#saving-cache-even-if-the-build-fails) for the explicit save policy.

The CAS archives on GHCR omit sources and unfinished `cas/staging`/`cas/tmp` entries.
Thus each chunk does not upload the source cache again.
This also reduces the temporary disk space that an archive needs.
Archive pipelines use `pipefail`: a failed tar operation must not publish
a truncated archive as an exact-key hit.

These changes reduce disk pressure but do not guarantee that a large CAS fits
a hosted runner. The core archive deletes each CAS file after tar adds it
(`cas_transport.py archive --remove-files`), so the disk holds the CAS or its
archive, not both. If the core archive fails, the job fails.

If the core build processes no element (it builds, pulls and fetches nothing),
the job does not archive or push the core CAS. That CAS has the same contents
as the CAS that the job restored from `core:latest`. `scripts/bst_summary.py` reads
this from the Pipeline Summary in `logs/build-core.log`.

A chunk archive failure does not fail the job.
The chunk archive keeps 1 GiB of runner disk free.
If less space is free, or if the archive fails, the job gives a warning and
skips the cache push. The next run builds that chunk again.

Before each snapshot, the job stops its builder containers.
It matches both the pinned image and the workspace bind mount.
Thus another job on a shared runner can continue without interruption.
A timeout can stop the `just` client but leave its container active.
The stop prevents changes to CAS objects during the archive.
Archives also omit daemon logs and sockets; separate artifacts retain build logs.

`runner_label` / `runner_label_aarch64` (default `ubuntu-24.04` /
`ubuntu-24.04-arm`) set `runs-on` for the plan job, core, and the chunks. Only
this lever can make a *single* expensive element build faster. Chunks cannot
divide the build of one `bst` element across runners. A job waits forever in
the queue if the caller repository has no runner with its label. Thus set a
label only if you know that it resolves there.

`core_runner_label` (default empty) sets `runs-on` for the core job only, on
both architectures. The other jobs stay on `runner_label`. Use it to give the
long core job a large machine, for example a RunsOn pool. On a self-hosted
machine the core job:

- does not run the disk cleanup;
- sets `kernel.apparmor_restrict_unprivileged_userns=0`, which rootless podman
  needs on an Ubuntu 24.04 image that is not from GitHub;
- starts one BuildStream builder for each 4 CPUs. BuildStream uses a maximum
  of 8 jobs for one element.

The workflow uses `core_runner_label` only on `schedule`, `workflow_dispatch`,
`merge_group` and a `push` to the default branch. On all other events, for
example `pull_request`, core stays on `runner_label`. For the RunsOn pool in
`tuna-os/ci`, a caller passes:

```yaml
      core_runner_label: ${{ inputs.runner == 'runs-on' && format('runs-on={0}/runner=bst-amd64', github.run_id) || '' }}
```

The job limit of 360 minutes and `core_budget_minutes`
do not change. The core job pushes its full CAS archive to GHCR when it built
something. A cloud provider can charge for that transfer (Tromso: 41 GB).

### Build plan report

The plan job writes a report to the run summary and to the
`plan-report-<image>` artifact. The report gives the number of dependency
waves in the uncached elements. It also gives the predicted builds per element
for two plans:

- The round-robin plan. The chunk jobs use this plan.
- A plan in which each element has one owner. Elements that two or more
  chunks need go to core. This plan is a report only. The chunk jobs do not
  use it.

The single-owner plan has no duplicate builds. But when many elements need
the same uncached base, most elements go to the serial core job. Waves with a
cache for each element remove this problem
([#142](https://github.com/tuna-os/bst-ci/issues/142)). The report does not
change chunk names or cache tags.

### Estimate a build before it runs

`scripts/estimate_build.py` says what a change costs before any build runs.
It reads three inputs:

- `bst show` gives the dependency graph.
- `bst artifact show` gives the elements that a remote cache already has.
  It uses the caller's `buildstream-ci.conf`, so Dakota's, GNOME's and
  freedesktop-sdk's caches count.
- `data/build-times.json` gives the measured build time of each element.
  Junction elements have the same names in all callers, so one file serves
  all of them.

The report gives the number of elements that no cache has, and their build
time if each one is built once. It also gives the build wall time for three
cases:

- The current plan: core, round-robin chunks and final, with the duplicate
  builds that this plan makes.
- A per-element cache with dependency waves on the same number of runners
  ([#142](https://github.com/tuna-os/bst-ci/issues/142)).
- The longest dependency chain. No plan can be faster than this chain.

Build time does not include the time that runners wait in the queue or the
time to move CAS state between jobs. Set `overhead_minutes` to the run time
of a run that has no elements to build. An element without a recorded
time counts as the median, and the report gives the number of such elements.

`.github/workflows/estimate-build.yml` runs the estimate and adds the build
logs of the caller's newest successful runs to the build times. On a pull
request from the same repository, it keeps one comment up to date. Nothing
is built.

```yaml
on:
  pull_request:
    paths: ['elements/**', 'patches/**', 'include/**', 'project.conf']
jobs:
  estimate:
    uses: tuna-os/bst-ci/.github/workflows/estimate-build.yml@<sha> # main
    permissions:
      contents: read
      actions: read
      pull-requests: write
    with:
      image_name: brussels
      bst_target: oci/xfce-linux.bst
      history_workflow: build-multirunner.yml  # optional
      overhead_minutes: '240'                  # optional
```

To add the times from a run's `build-logs-*` artifacts to the shipped file:

```sh
python3 scripts/estimate_build.py harvest --times data/build-times.json path/to/logs
```

### Report where a run spent its time

`scripts/run_metrics.py` measures a finished run from the GitHub API and its
build logs. It sorts each step into a phase: queue, setup, restore, build,
push, export or other. It then gives the minutes of each phase for two
scopes:

- The chain of jobs that set the wall time, for example the plan job, core,
  the slowest chunk and final.
- All runners together.

`.github/workflows/run-report.yml` runs this report after each build. It
writes the report to the job summary and to the `run-metrics-<run id>`
artifact. If the build ran on a branch with an open pull request, it also
posts the report on that pull request
([#152](https://github.com/tuna-os/bst-ci/issues/152)).

```yaml
on:
  workflow_run:
    workflows: [Build Multirunner]
    types: [completed]
jobs:
  report:
    uses: tuna-os/bst-ci/.github/workflows/run-report.yml@<sha> # main
    permissions:
      contents: read
      actions: read
      pull-requests: write
    with:
      run_id: ${{ github.event.workflow_run.id }}
```

To put several runs side by side, dispatch `.github/workflows/compare-runs.yml`
with `repo`, a space-separated `run_ids` and optionally an `issue` of this
repository to comment on. It measures each run with `run_metrics.py` and posts
one table with a column per run: the phases on the chain and on all runners,
and every step of the `build_final` jobs. The same table comes from
`run_metrics.py --compare run-1.json run-2.json` on the `--json` outputs.

### Report a build that stopped succeeding

With soft budgets, a build that never publishes looks the same as one that is
still converging. `staleness-check.yml` is a reusable workflow that checks the
result. When the build workflow has no successful run on the default branch in
`stale_hours` (default 48), it opens an issue in the repository of the caller.
It closes the issue after the next success.

```yaml
on:
  schedule:
    - cron: '20 9 * * *'
jobs:
  check:
    uses: tuna-os/bst-ci/.github/workflows/staleness-check.yml@<sha> # main
    permissions:
      actions: read
      issues: write
    with:
      build_workflow: build-multirunner.yml
```

### Report old cache versions

`cache-retention.yml` is a reusable workflow. It counts the versions of the
cache packages of a caller and tells which versions are old enough to
delete ([#188](https://github.com/tuna-os/bst-ci/issues/188)). It does not
delete. It keeps these versions:

- the versions with the tag `latest`;
- the versions from the last `grace_days` days (default 7);
- the `keep_newest` newest versions with a tag (default 3).

It reads only packages with a name that starts with `cache-` or
`bst-cache-`. It refuses the name of a published image.

```yaml
jobs:
  retention:
    uses: tuna-os/bst-ci/.github/workflows/cache-retention.yml@<sha> # main
    permissions:
      contents: read
      packages: read
    with:
      packages: brussels/cache-brussels-core brussels/bst-cache-brussels
```

`scripts/cache_retention.py --delete` deletes the old versions. It needs a
token that can delete packages. Use it only after the reports show that the
rules keep what the builds need.

### Canary for the cache

`canary.yml` runs `multirunner-build.yml` three times on a small
BuildStream project in `tests/canary`
([#186](https://github.com/tuna-os/bst-ci/issues/186)). In pass 2, only the
target can build. Pass 3 changes one element, and only that element and the stack that
depends on it can build. The elements import `scripts/` and the workflow, so
a change to the pipeline changes every cache key. See
[`tests/canary/README.md`](https://github.com/tuna-os/bst-ci/blob/main/tests/canary/README.md).

### Chunkify an image

`scripts/chunkify.sh` splits an exported bootc image into component layers
with chunkah. It is the one copy for every tuna-os BuildStream image, so a
fix lands once. It is Dakota's method, as Ohio runs it:

- The ownership manifest comes from the build. Dakota's `chunkah-ownership`
  plugin writes it, and `ownership_metadata.py prepare-chunkify` checks it
  against the image ID. Then `fakecap-restore` applies it as
  `user.component` xattrs on an overlay of the image.
- chunkah writes the layers to a directory, and `podman pull oci:` imports
  them. A pipe into `podman load` took 25.8 min on Brussels; this takes
  about 3 min on Ohio.
- `--prune /sysroot/` keeps the ostree object store out of the chunks.

The project keeps `scripts/ownership_metadata.py` and
`files/fakecap/fakecap-restore.c` as copies of Dakota's files. Add them to
the `files` input of `follow-junctions.yml` so that they stay the same.
A Justfile recipe fetches the script at a pinned commit:

```just
bst_ci_commit := "<sha>"

chunkify image_ref:
    #!/usr/bin/env bash
    set -euo pipefail
    dir="${HOME}/.cache/bst-ci/{{bst_ci_commit}}"
    if [ ! -x "$dir/scripts/chunkify.sh" ]; then
        rm -rf "$dir"; git init -q "$dir"
        git -C "$dir" fetch -q --depth 1 https://github.com/tuna-os/bst-ci "{{bst_ci_commit}}"
        git -C "$dir" checkout -q FETCH_HEAD
    fi
    "$dir/scripts/chunkify.sh" --project-dir "{{justfile_directory()}}" "{{image_ref}}"
```

### Follow Dakota's junctions

Two projects can junction freedesktop-sdk or gnome-build-meta with the same
ref, patch files, options and overrides. Then an element from that junction
has the same cache key in the two projects. Thus
[projectbluefin/dakota](https://github.com/projectbluefin/dakota)'s public
cache at `cache.projectbluefin.io:11001` serves that element, and the
caller does not build it. For Brussels, about 1,000 of 1,100 elements come
from this cache ([#142](https://github.com/tuna-os/bst-ci/issues/142)).

`.github/workflows/follow-junctions.yml` keeps a caller's junctions the same
as Dakota's. The workflow finds the newest Dakota commit with a successful
push build on `testing`. That build put its artifacts in Dakota's cache. Then
`scripts/follow_junctions.py` does these steps:

- It copies the `ref:` and `track:` of each junction's git source. The
  caller's options and overrides do not change.
- It mirrors the patch queue directories. It copies Dakota's patch files and
  deletes the caller's other files. It keeps the caller's own patches that
  match `keep`, which by default means numbers 0100 to 0199. Pass more
  globs in `keep` to keep other names.
- It copies regular files only. A symbolic link in Dakota's files is an
  error, and the run stops before the pull request.

The workflow puts the result in one pull request on `auto/follow-dakota`,
and updates that pull request on later runs.

```yaml
on:
  schedule:
    - cron: '30 6 * * *'
  workflow_dispatch:
jobs:
  follow:
    uses: tuna-os/bst-ci/.github/workflows/follow-junctions.yml@<sha> # main
    permissions:
      contents: write
      pull-requests: write
    with:
      base_branch: main   # optional; the default branch if empty
      automerge: false    # optional
    secrets:
      token: ${{ secrets.BOT_TOKEN }}  # a GITHUB_TOKEN pull request starts no CI
```

Turn off all other trackers of these junctions in the caller. Another
tracker moves the junctions away from Dakota's. Then the two trackers open
pull requests that conflict.

## Verification without a build

The tests and lint checks here do not need BuildStream, podman, or a real
chunked build:

- `tests/pytest/` contains unit tests for the pure functions in
  `ci-build-matrix.py`. It also contains CLI tests that run the script as a
  subprocess against a synthetic `build-plan.txt`, with no `bst show`.
  To run them on your machine, use `pytest tests/pytest/ -v`.
- `actionlint` and `yamllint` check every workflow file. This includes the
  `.github/workflows/test.yml` file of this repo, so this repo lints itself.
  The runner-label configuration includes GitHub's Ubuntu 26.04 image because
  the pinned actionlint list does not yet include it.
- GitHub does not validate the contract between repos for you. Thus, before
  you change the `inputs:`/`outputs:` contract of `workflow_call`, do these
  steps:
  1. Search each `multirunner-build.yml` consumer in the
     [Consumers](#consumers) table for `with:` keys and
     `needs.multirunner.outputs.*` references.
  2. Make sure that this repo still matches what the consumers expect.
- `scripts/lint_bst.py` is a static lint for `.bst` element files (see below).

### Check alignment with Dakota

The same keys are only useful while the caller's graph stays the same as
Dakota's. Some changes give those elements other keys: a junction override,
a patch, or a project element that a junction element depends on. Then the
caller builds them itself. On Ohio run 48148720021, Ohio's own copy of the
accounts element added 35 minutes to core. An added sushi added 10
minutes.

`scripts/alignment_check.py` reads the output of `bst show` and
`bst artifact show` from the estimate or the plan. It lists the junction
elements that no remote cache has. Then it traces each one to its cause.
The cause is the project element under it, or the junction element itself
when a patch or an option changed it. Each cause gets the number of
elements and the build minutes that it costs.

An element whose content the remote deleted still has Dakota's key, so it is
not a cause. The estimate reads those from the messages of
`scripts/bst_parallel_query.py` (`--query-log`) and only counts them.

- The plan job of `multirunner-build.yml` puts this report in its summary
  before each build.
- `estimate-build.yml` puts it in the pull request comment. With
  `alignment_fatal: true`, the job fails when a cause is not in the caller's
  `.github/dakota-alignment-allow.txt` (`alignment_allow`). That file has
  one element name or fnmatch pattern on each line. A `#` starts a comment;
  write there why the project needs the difference.

```text
# Ohio carries the Matrix provider and the PKCE fix (tuna-os/ohio#52).
tuna/gnome-online-accounts.bst
# Ohio's own kernel, boot and initramfs.
core/linux-fdsdk.bst
bluefin/*
oci/os-release.bst
```

### `scripts/lint_bst.py`

This script finds two classes of mistake in new or changed `.bst` files. It
does not need BuildStream, a junction fetch, or a real build. It needs
Python 3 and PyYAML (`python3 -m pip install pyyaml`):

1. **Structure**: invalid YAML, a missing `kind:`, a `kind:` that is not a
   string and a malformed dependency list are errors. If the
   script does not know a BuildStream plugin kind, it gives a warning, not an
   error. The unknown kind can be a typo, such as `kind: meason`. But the
   list in the script possibly does not include every valid third-party
   plugin.
2. **Cross-reference**: the script finds each junction-qualified dependency
   in a new or changed file. This is a name with a `:` in it, for example
   `freedesktop-sdk.bst:components/foo.bst`. A mapping with `junction:` and
   `filename:` keys is the same name. The script then compares each
   of these names with all the `.bst` files that are already in the tree.

   The script flags a dependency if no other file refers to it. The
   dependency possibly does not exist in the junctioned project. The script
   knows only if *this* codebase used that name with success before. It does
   not know if the name is real.

   The script found this type of gap on its first use. A new `cage.bst` for
   tuna-os/brussels#39 referred to
   `freedesktop-sdk.bst:components/wlroots.bst`. No other element in
   `tromso` or `brussels` used that dependency. Thus that PR needed a
   second look before the merge.

```sh
# Lint an entire tree (structural checks only):
python3 scripts/lint_bst.py path/to/elements

# Also flag unconfirmed dependencies introduced by specific new/changed files:
python3 scripts/lint_bst.py path/to/elements --check-new path/to/elements/foo/new-thing.bst

# In CI, pair --check-new with a diff against the PR's base branch to
# scope it to files actually touched by the PR, e.g.:
#   git diff --name-only --diff-filter=AM origin/main... -- '*.bst'
```

The script exits with 0 unless it finds a structural error (see
"Structure" above), or a `--check-new` path that is not a `.bst` file under
the given roots. By default, an unknown kind or an unconfirmed dependency
gives only a warning. These findings tell you to look at something, and they
are not always failures. When you trust their false-positive rate, add
`--strict` to make unconfirmed dependencies fatal. Unknown kinds stay
warnings.

### Reusable lint workflow

Consumers do not copy the lint commands into their CI. They call
`.github/workflows/lint-bst.yml`:

```yaml
jobs:
  lint-bst:
    uses: tuna-os/bst-ci/.github/workflows/lint-bst.yml@<sha>  # a commit SHA of this repo, not a branch: see "Versioning"
    with:
      elements_roots: elements  # optional; separate more roots with spaces
      strict: false             # optional
```

The workflow checks out `scripts/lint_bst.py` at `${{ job.workflow_sha }}`.
Thus the `uses:` ref pins the workflow and the linter together. For a pull
request or a merge group, the workflow lints the full tree. It also checks
the added or modified `.bst` files under `elements_roots` for unconfirmed
dependencies. For other events, it does only the structural checks on the
full tree.

## Local builds from the CI cache

`scripts/cas_bootstrap.py` copies the CAS archives that the workflow
publishes into the BuildStream cache of a developer machine. After that,
`bst build` rebuilds only the elements whose cache key is different from the
published key. The script reads the registry. It cannot write to it.

It needs Python 3 and `zstd`. It does not need `oras` or a login. The
cache packages of `tromso` and `xfce-linux` are public. The script asks GHCR
for an anonymous token with the `pull` scope only.

```bash
# Show the published archives, their sizes and dates
python3 scripts/cas_bootstrap.py list tuna-os/tromso tromso core

# Download, verify and extract the core archive into a cache directory
python3 scripts/cas_bootstrap.py pull tuna-os/tromso tromso ~/.cache/buildstream core

# Count the cached elements of a target
bst show --deps all --format '%{name}||%{state}' oci/tromso.bst \
  | python3 scripts/cas_bootstrap.py states
```

The script gives these guarantees:

- **Integrity**: the script calculates the SHA-256 of the downloaded file.
  It extracts the archive only when the value equals the layer digest in the
  registry manifest.
- **Objects**: the script writes a CAS object only when its content matches
  its name. It drops a damaged object, and BuildStream then pulls or builds
  that artifact again. The workflow restore uses the same check.
- **Resume**: a download that stops continues from the last byte with an HTTP
  `Range` request. The registry stops a large download after some minutes,
  and `oras` cannot continue it. Thus the script does not call `oras`.
- **No repeated work**: the script records the digest of each stage in
  `<cache_dir>/.cas-bootstrap/`. A second run skips a stage when the
  published digest is the same.
- **Disk check**: the script stops before a download when the disk is too
  small. It needs room for the archive and for three times that size.
- **No push**: the script has no command that writes to the registry.

The default stage is `core`. It holds the shared spine of the graph and each
chunk job starts from it. A chunk stage has a name from the planner, for
example `chunk0-cmake`. The log of the `planning` job of a nightly run shows
the names.

Pull `core` before a chunk. A caller that sets `delta_chunk_archives` pushes
chunk archives without the core elements. The other chunk archives also
contain the core elements. Chunk archives are large, and the `list` command
shows the size of each archive. Get a chunk only when you work on its
elements.

Use the same pinned `bst2` image as CI, or the cache keys do not match. If a
cache package is private, make a token with the `read:packages` scope, write
it to a Docker-style auth file, and give that file with `--auth-file`.

A consumer repository must not keep a copy of this script. Get it at a
pinned commit of this repository and check its SHA-256 before you run it.
`tromso` does this in `just/local-cache.just` (`just bootstrap-cache` and
`just build-local`). To port it to a different repository, copy that file
and change the repository name, the image name and the default target.

## Scope

This repo owns the **plan, core, and parallel dependency chunks**. These are
the parts of the pipeline that are the same in each repo and that change
most frequently. This repo does **not** own these parts:

- **`build_final`** (export, `bootc container lint`, GHCR push, cosign
  signature, Trivy scan). Each consumer repo keeps this job. A keyless cosign
  signature contains the identity of the workflow that *calls* this one, in
  the Fulcio certificate. Assume that this shared workflow made the
  signature. Then the signature of each consumer would show the identity of
  `tuna-os/bst-ci`, not its own. Then the verification instructions in the
  README of each consumer would not work.
- **ISO builds, Containerfiles, dracut modules, install scripts**. These are
  different for each desktop, with different base images and live-session
  setup. They are not good candidates for a shared abstraction.

## Versioning

You can pin the workflow to a commit SHA. This repository has no tags or
releases, so a SHA is the only stable ref to pin.

```yaml
jobs:
  multirunner:
    uses: tuna-os/bst-ci/.github/workflows/multirunner-build.yml@<sha>
    with:
      image_name: your-image
      bst_target: oci/your-image.bst
```

The `uses:` ref selects one versioned unit: both the reusable workflow and
`scripts/ci-build-matrix.py`. The plan job checks the helper out at
`${{ job.workflow_sha }}`, the exact commit from which GitHub loaded the
reusable workflow. A helper change therefore cannot bypass a consumer's pin.

Existing callers that pass `bst_ci_ref` can keep using it when it identifies
the same ref or commit as `uses:`. The input only asserts compatibility:
it cannot select a different helper revision. A mismatch stops the workflow
before it checks out the helper. New callers should omit it.

If a change here breaks a consumer, read `runbooks/rollback.md`. It gives two
levers for a rollback:

- **Lever A**: Revert the bad change on `main`. Each consumer recovers when
  its pinned SHA moves to the revert commit.
- **Lever B**: Pin one consumer's `uses:` line to a good SHA. The workflow and
  helper move together; other consumers keep their own pins.

The runbook also tells you which GHCR chunk caches a rollback can affect, and
how to verify the rollback.

## Incident records

Use [`runbooks/incident-template.md`](https://github.com/tuna-os/bst-ci/blob/main/runbooks/incident-template.md) to record
a shared-workflow incident. It captures the resolved workflow and helper-script
SHAs, affected consumers, containment choice, and recovery proof. Keep the
rollback procedure in [`runbooks/rollback.md`](https://github.com/tuna-os/bst-ci/blob/main/runbooks/rollback.md).

## Consumers

| Repository | Calls | Caller workflow |
| --- | --- | --- |
| [tuna-os/tromso](https://github.com/tuna-os/tromso) | `multirunner-build.yml` | `.github/workflows/build-tromso-multirunner.yml` |
| [tuna-os/brussels](https://github.com/tuna-os/brussels) (formerly `xfce-linux`) | `multirunner-build.yml` | `.github/workflows/build-multirunner.yml` |
| [tuna-os/ohio](https://github.com/tuna-os/ohio) | `multirunner-build.yml` | `.github/workflows/build-ohio.yml` |
| [tuna-os/athens](https://github.com/tuna-os/athens) | `lint-bst.yml` | `.github/workflows/test.yml` |
| [tuna-os/bst-image-template](https://github.com/tuna-os/bst-image-template) | `multirunner-build.yml`, `estimate-build.yml`, `lint-bst.yml` | `.github/workflows/build.yml`, `.github/workflows/pull-request.yml` |

Each consumer pins a commit SHA of this repository in its `uses:` line.
In tromso and brussels, Renovate updates that SHA. Athens has no Renovate
configuration, so a person must update its SHA. A change on `main` reaches a
consumer only when the SHA in that consumer moves.
