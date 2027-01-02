---
sidebar_position: 17
title: "R2 to GHCR: distribution migration (#912)"
---

## Scope and evidence

Inventory as of 2026-10-19. The goal is to remove the R2 dependency for publication, as [utah-packages](https://github.com/projectbluefin/utah-packages) does.
We must preserve installed systems and accumulated packages.
The original stage is a **manual, isolated publication rehearsal**, not the
completed migration. The ORAS work below also adds a disabled-by-default
production branch. Since 2026-12-03 that branch has been live for the
Hummingbird x86_64 cell only (see the activation status below); no other
cell, credential, Worker route or consumer pin has changed.

### Publishers

| Path | Current behavior | Migration disposition |
| --- | --- | --- |
| `.github/workflows/publish-build-chain-rpms.yml` | R2 sync-down, sign/index accumulated RPMs, R2 sync-up, signed GHCR family image, HTTP verification | First candidate lane; preserve the shared `publish-rpms` lock |
| `.github/workflows/publish-tideforge-rpms.yml` | RPM target paths and mirrors; a GHCR-routed prefix (source or mirror, independently) is pulled from and pushed to GHCR instead of R2 | Route prefixes one at a time; unrouted stay on R2 |
| `.github/workflows/publish-tideforge-debs.yml` | Debian/Ubuntu signed APT repositories; a GHCR-routed `tideforge/<distro>/` prefix is pulled from and pushed to GHCR instead of R2 | Route prefixes one at a time; unrouted stay on R2 |
| `.github/workflows/publish-tideforge-arch.yml` | Arch package databases and packages; a GHCR-routed prefix is pulled from and pushed to GHCR instead of R2 | Route prefixes one at a time; unrouted stay on R2 |
| `.github/workflows/publish-tideforge-gentoo.yml` | Gentoo binary repository and overlay; each prefix routes independently and a GHCR-routed one is pulled from / pushed to GHCR instead of R2 | Route prefixes one at a time; unrouted stay on R2 |
| `.github/workflows/build.yml`, `build-distributed.yml` | Legacy build/publication paths also reference R2 | Audit triggers and actual usage before retirement |
| `.github/workflows/package-factory-cell.yml` | Action cache and local CAS staging | R2 CAS copy removed; `cas-gc.yml` (R2 CAS report) deleted with it |
| `.github/workflows/pages.yml` | Catalog generation | Pages is not a substitute RPM origin; `r2-inventory.yml` (read-only bucket listing) deleted |

Utah's `.github/workflows/publish-repository.yml` verifies and materializes
a prior OCI repository before adding the next wave. Its `/repository`
layout and digest-pinned consumption are the useful model. A catalog page
does not itself serve a usable DNF/APT/Pacman repository.

### Consumers and routes that prevent an immediate R2 shutdown

- Installed-system definitions and bootstrap scripts: `contrib/tuna-os.repo`,
  `contrib/install.sh`, `contrib/install-gnome49.sh`; including URLs for the public GPG key.
- Mock buildroots: `mock/*.cfg` use `repo.tunaos.org` family and target URLs.
  Some also materialize Utah repositories on disk. These do not replace all HTTP repos.
- Factory measurements/plans: `manifests/package-factory.yaml`,
  `scripts/list-served-nvrs.py`, `scripts/verify-published-wave.py` and callers
  depend on live indexes and package reachability.
- `workers/repo-proxy.ts` routes existing URLs to R2. The `/repo/...`
  transform and direct family paths are distinct. This change preserves those routes.
- tuna-os/tunaOS image builds already have digest-pinned GHCR inputs and
  `/repository` bind mounts, but installed-system HTTP access remains a
  separate contract. Audit each image's enabled repositories before cutover.

## Rehearse publication without R2

After maintainers review and merge this workflow, manually run
`publish-oci-candidate.yml` on main with:

1. One planner-recognized build-chain `cell`, such as `gnome50-el10-x86_64`.
2. The `sha256:...` digest now behind that cell's live GHCR family tag.
3. A completed main-branch `publish-build-chain-rpms.yml` `wave_run_id` with
   a retained `publish-rpm-<cell>` artifact. Partial-failure builds may have useful RPMs.
   The validator rejects cancelled, unfinished, unrelated and fork runs.

The lock prevents updates to the live tag while the candidate validates it. The requested digest must equal the selected cell's
current tag, and must verify under the exact main build-chain publisher's
keyless identity. Registry pull or verification failures stop the job;
there is no empty seed, alternate registry, R2 fallback, or tag substitution.

The seed must carry nonempty architecture-matching RPMs and GPG-verifiable
repodata. The workflow materializes the seed first. It then calls the shared script for RPM signatures,
reverse dependencies, deduplication, the no-shrink guard, and repomd signatures.
Foreign-package eviction is intentionally not enabled for this rehearsal.

The output is a new, signed
`<cell>-candidate-<run-id>-<attempt>` tag and immutable digest. No production
tag advances. The run uploads signature evidence, input run metadata,
digest and signed repomd. A failed push/signature step is not a promoted or
qualified repository. Candidate tags have a different signer workflow;
production trust policies must not silently accept them as live indexes.

### Cost measurement boundaries

The candidate publication job makes **no calls to the R2 API**: no R2 secrets,
rclone configuration, sync-down, sync-up or HTTP origin verification.
The old path enumerates/downloads an accumulated family and uploads/syncs
its next state on every publish. Avoided request counts and bytes depend
on the family tree and rclone listing/comparison behavior; do not claim a
bill reduction from YAML alone. The source wave may have been built and
published using R2 before the rehearsal, and mock/build/cache consumers
still use it. Record actual R2 operation/byte telemetry for comparable
waves before you claim cost savings. The draft does not access invoices.

## Promotion and retirement checklist

- [ ] Execute the candidate for each intended family/architecture. Compare
  package NEVRA/checksum inventory with the seed and the staged wave. Explain
  every intentional supersession; old package names must not disappear.
- [ ] Pull the **candidate digest** on a fresh runner. Verify the exact signer identity and GPG repodata. Check package checksums.
  Do a representative DNF dependency resolution/install with
  `gpgcheck=1` and `repo_gpgcheck=1`, including the actual image install set.
- [ ] Prove candidate publication works with no R2 credentials. Archive
  successful run evidence and measure data/request deltas.
- [ ] Design serialized live OCI advancement with verified previous-digest
  carry-forward and stale-base rejection. Add a safe initial bootstrap and
  rollback procedure. A manual stale digest must never replace newer work.
- [ ] Move image/build consumers to verified digest pins, with architecture
  mapping and complete install/boot qualification. Preserve a known-good pin.
- [ ] Separate the live HTTP compatibility publisher from the authoritative
  OCI pipeline. Preserve incremental/additive packages, metadata signatures,
  and no-shrink guards. Verify actual existing URLs on installed systems.
- [ ] Choose and validate an HTTP distribution solution for DNF/APT/Pacman
  and Gentoo before ending their R2 updates. OCI registries alone do not
  provide their repository protocols. Get approval for any route changes.
- [ ] Audit legacy writers, GPG keys, catalog assets, buildroots, scheduled
  jobs and non-image consumers. Treat cache/CAS costs independently.
- [ ] Only after qualified consumer migration and a rollback window, retire
  redundant publication to R2. Object deletion and credential changes need
  separate approval and are not part of this change.

Do not close #912 on the strength of this first-stage rehearsal alone.

## ORAS transport and the Utah distribution model

Utah main `96856f43e3bbef8e9e40e8e26c5fab654e71e3c0` publishes a signed OCI
image with Podman. The RFC for its ORAS lookaside proposes a source contract.
It does not supply a package publisher. We reuse the coherent repository,
immutable digest and local native clients. ORAS transports bytes; it does not
replace the package manager.

The candidate workflow uses official ORAS **1.3.4**. The code records hashes
of archives for both runner architectures. `scripts/oras_distribution.py` creates
an OCI layout with standard image/config/layer media types and `/repository`.
`oras cp --from-oci-layout` copies that image to the candidate tag.
A generic `oras push` artifact does not supply the root filesystem that
`COPY --from` consumers need.

The publisher calculates the manifest digest locally before upload. All signatures and round-trip checks use that digest,
not the mutable tag.

The pull command needs a GHCR digest and the exact identity of the Cosign workflow.
It verifies the signer before ORAS downloads the layout. It checks the bytes
of the manifest, config and layer. It checks the target, format and architecture,
and rejects members that are unsafe. Only then does an atomic rename expose
the repository. It never executes package content.

Failure leaves no destination repository. There is no HTTP, empty-tree,
alternate-registry or R2 fallback. It rejects images without signatures or
scope labels. For its old seed, the rehearsal retains
the verified import path through Podman.

It preserves whole repositories and signatures for RPM, openSUSE,
DEB, Arch and Gentoo. It converts safe aliases of files to ordinary files
with identical bytes.
Examples include Arch database symlinks. It preserves all native
metadata.

It does **not** replace GPG verification, native indexes,
dependency-closure checks, target admission or tests of native installation.
The RPM candidate retains the shared wave merger and its checks for signatures
and reverse dependencies. It compares the pulled tree with the original and
verifies the repomd signature again.

Labels for format, target and architecture describe scope, not native
validation. Callers must use the planner for their format and retain its
signature and solver gates. The code supplies the isolated RPM candidate and
an opt-in branch for build-chain RPMs. The opt-in branch is live for the
Hummingbird x86_64 cell only. The first candidate rehearsal for that cell,
run 48456230885, used a pinned seed and failed at the RPM key import, before any
OCI step. The rehearsal now takes `cell=hummingbird-x86_64` with defaults:
`seed_digest=current`
resolves the live tag's digest under the `publish-rpms` lock, then validates it
and runs the same Cosign, GPG, RPM and native checks; an empty `wave_run_id`
resolves the newest completed main publisher run with an unexpired artifact for
the cell, and only waves whose `publish-oras` job for that cell succeeded (the live
ORAS publisher accepted them). The rehearsal merges the wave like the live ORAS publisher (hold back breaking builds, prune to current builds, then the unchanged reverse-dependency gate) on `ubuntu-24.04`. An explicit digest keeps the stale-pin check. Evidence is uploaded as
`oci-candidate-evidence-<cell>-<12 hex of the candidate digest>`.
No other publisher, consumer pin, HTTP route or credential has changed.

#### Hummingbird x86_64 rehearsal receipt

- Run [50672652465](https://github.com/tuna-os/tunaos-packages/actions/runs/50672652465),
  `publish-oci-candidate.yml` on `main`, dispatched 2026-12-20 with
  `cell=hummingbird-x86_64`, `seed_digest=current` and an empty `wave_run_id`.
  Its single job, `candidate`, concluded success.
- The wave resolved to publisher run 48186472228 (head
  `e4e23fa17341772655b2a7e414089f51f70de101`).
- The seed was the live `hummingbird-x86_64` tag digest, resolved under the
  `publish-rpms` lock and recorded in the step summary and `seed-signature.json`.
- Evidence artifact: `oci-candidate-evidence-hummingbird-x86_64-98dd6dec7f34`.
  The candidate digest starts with `sha256:98dd6dec7f34`; the full digest is in
  the artifact's `candidate.digest` file. Retention is 30 days (expires around
  2027-01-19).

The publish step runs under `set -euo pipefail`, so success proves: the
candidate was pushed to the isolated tag
`hummingbird-x86_64-candidate-50672652465-1`; it was Cosign-signed and verified
against the `publish-oci-candidate.yml@refs/heads/main` identity
(`candidate-signature.json`); it was pulled back by digest; `diff -qr` against
the staged repo was clean; and `scripts/verify-native-rpm-repository.sh` passed
on the round-trip tree. There were no R2 calls and the live tag was untouched.

Limits: this qualifies upload, download and extraction of the Hummingbird
x86_64 family as it is published today, which is the accumulated tree held by
the live tag. The seed layer recorded for the 2026-12-09 live tag was
6,854,010,880 bytes
uncompressed (about 6.9 GB; read from the OCI manifest of seed
`sha256:9e04086d...`, recorded in the #912 thread). The candidate's own layer
size is not restated here; read it from the evidence artifact. No workflow sets
`ORAS_MAX_LAYER_BYTES`, so the run passed under the default 9,000,000,000-byte
ceiling. The older "32 GB" figure for this family (see *Capacity and runtime*)
is not what the live tag published at that point; treat it as stale. If the
family grows past 9 GB it needs a new rehearsal with an explicit override. This
does not cover the larger `hummingbird-aarch64` layer (about 19.5 GB), which needs its own
rehearsal with `ORAS_MAX_LAYER_BYTES` set explicitly. It is not
install-qualified and not a production cutover. The next gate is a
fresh-consumer pull of exact signed digests with R2 paths denied, through a full
image build and boot. Further cells, production rollout and any R2 deletion
still need separate owner authorization.

APT and Pacman remain native clients. Before cutover, materialize the verified
tree as a local repository or get approval for a compatible HTTP origin.

### Verification boundaries

Tests use fixtures for every format and both architectures. They check
deterministic digests, byte preservation and a real ORAS copy between layouts.
They test corrupt or absent identities, scope mismatches, unsafe archive
members, signature failures and registry errors. These fixtures are not real
packages with native signatures.

The controlled rehearsal and qualification checklist above remain necessary.
They must cover live GHCR publication, real Cosign/OIDC checks, native dependency
resolution, package installation, COPY consumers and upgrades of installed systems.
Local tests alone do not complete production migration.

Official transport and installation references:
[ORAS copy](https://oras.land/docs/commands/oras_cp/) and
[ORAS installation](https://oras.land/docs/installation/).

## Opt-in build-chain production branch

**Activation status:** the Hummingbird x86_64 cell has been live on the `oras`
branch since 2026-12-03 (bootstrap run 47110209458). The owner confirmed this
is intended. All other cells use `distribution: r2` and need separate
authorization, as does any deletion of retained R2 objects.

`publish-build-chain-rpms.yml` keeps `distribution: r2` as its default.
The `oras` branch needs all these operator choices after review:

- Set `ORAS_PRODUCTION_ENABLED=true` and a JSON `ORAS_PRODUCTION_CELLS` list
  in repository variables. This code does not set those variables.
- Supply an explicit `oras_seeds` JSON map. It must contain exactly the selected
  cell IDs and their current digests. Each digest identifies an immutable manifest.
  No empty seed or tag bootstrap exists.
- Use main, retain target admission and hold the shared `publish-rpms` lock.
  A dry run cannot promote a repository. For admitted cells, the planner rejects
  publication with `distribution: r2`, so no run can skip the ORAS channel.

### The served route also gets the ORAS wave

`publish-oras` writes `ghcr.io/tuna-os/tunaos-packages:<cell>`. Image builds and
installed systems do not read that tag. They read the `GHCR_ROUTES` artifact of
the cell's prefix (see "Serve repo.tunaos.org from GHCR"). Thus, after
`publish-oras` succeeds, the same run also runs `publish` and `verify`. They
pull the served tree, merge the wave into it additively, sign, push and verify.
They never replace the served tree with the ORAS tree. They also do not write
the family image, because its tag is the ORAS channel. A failed or cancelled
`publish-oras` leaves the route as it was. With several cells, one failure holds
all of them back from the route.

`distribution: served-mirror` carries the wave of an earlier run to the route
without a build. Set `bootstrap_run` to that run's ID. It takes admitted cells
only and no `oras_seeds`. The `mirror-source` job first checks that the run is a
dispatch of this workflow on main, and that its `publish-oras` job for the cell
succeeded. Only that job has `actions: read`. The `publish-rpm-<cell>` artifact
is kept for 30 days.

The `publish-oras` job receives no R2 credentials and never calls R2.
It verifies its output directly, not through an HTTP substitute.
Before Podman imports the old image, it verifies that cell's signed digest.
This bootstrap path accepts the existing OCI format without scope labels.

It retains and verifies the accumulated repository. It checks the architecture
and dist of the wave, then calls the existing RPM merger.
It does not evict foreign packages.

The native verifier creates fresh trust databases for GPG and RPM.
It imports only committed `public.gpg`. It needs RPM signatures, not only valid
digests. It verifies both the seed and the final repository after pull.
If the secret and public keys do not match, publication fails.
This rule applies even if the runner already has the secret key.

The publisher uploads a temporary tag unique to the run. It signs the local
digest, verifies and materializes that digest, then compares all bytes.
It verifies native signatures again and rechecks the previous live digest.
Only then may `oras tag` update the cell channel.
A receipt retains the prior digest for rollback.

An intent record precedes the tag command. The job uploads that record even
on failure. A timeout or failed read after the write leaves the result
**uncertain**; it does not prove that the tag stayed unchanged.
Inspect the current digest before any retry.

### Single-writer activation prerequisite

An OCI tag PUT is atomic for one manifest, but is **not compare-and-swap**.
The second read is safe only if every writer uses the shared lock.
Before activation, restrict or disable all other writers to admitted cell tags.
This includes manual, external, old-revision and legacy writers.
All writers must honor the same lock.

Admission variables in the new workflow do not control old revisions or
unrelated registry credentials. Do not activate until operators enforce this
restriction and a rehearsal of failure cases passes.
Rollback needs separate authorization. First confirm the channel's current
state. Then hold the same lock and move to the retained, verified prior digest.

This branch changes publication only. The build job still uses the existing
buildroot, cache and source paths. Thus an ORAS publication does not prove
that the full factory has no R2 dependency.
This branch does not switch the Tideforge RPM, DEB/APT, Arch/Pacman or Gentoo
publishers. Each needs explicit contracts for seeds, admission, signatures and
solver checks; an RPM-specific merger is not a substitute.
The transport preserves their formats, but fixtures do not qualify their
production pipelines.

### Capacity and runtime

The image uses one uncompressed layer. This preserves transparent bytes and
simple verification, not minimum download size.

GitHub documents a limit of 10 GB for each layer and 10 minutes for each upload.
See [the registry limits](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry#troubleshooting).
That limit is a documented figure, not a measured one.
The registry holds a layer of 19,508,954,174 bytes: the `hummingbird-aarch64` tag of `ghcr.io/tuna-os/tunaos-packages`.
A `HEAD` request on its blob returned that length on 2026-10-25.

By default the publisher applies a conservative policy ceiling of 9,000,000,000 bytes.
It rejects a serialized layer above the ceiling before it reads package contents or creates the layout.
The size includes tar headers, PAX headers and padding.
The error text says that the ceiling is a policy and not a measured registry limit.

After the size check, `prepare` computes a SHA-256 digest for each file in bounded chunks.
It compares each archived payload with that digest before it publishes an OCI index.
A file can keep its size and timestamps even when its bytes change.
A source can return to its original bytes after the archive has read different bytes.
The check uses the actual archive, so it catches both cases.
Both digest passes use bounded reads and no second temporary archive.

A larger repository needs an explicit override.
An example is the `hummingbird-aarch64` family (about 19.5 GB). The
`hummingbird` x86_64 family once measured about 32 GB, but its published layer
is now about 6.9 GB and fits the default ceiling.
Use `--max-layer-bytes N` on `prepare`, or set `ORAS_MAX_LAYER_BYTES=N`.

N must be a positive integer of bytes.
Any other value is an error, and so is an empty value.
The flag wins over the variable.
A layer above the override is still rejected.

Nobody has qualified an upload above 19,508,954,174 bytes.
Raise the ceiling only after a candidate run of that size succeeds.
More scratch space does not change the ceiling.

Before upload, the publisher also checks for
`2 * repository_bytes + 1 GiB` of spare capacity.
Archive overhead and concurrent users can still exhaust disk space.
A layer below the ceiling can still exceed the upload timeout on a slow link.
The job timeout does not extend that registry timeout.

Such failures stop before the channel advances. Production jobs have a
180-minute limit; candidate jobs have a 120-minute limit.
The successful 522 MB candidate does not qualify large families.
The publisher streams the archive once to the selected layout filesystem.
It does not create a second temporary tar. It removes the upload layout before
pull and uses `/mnt` for scratch space where possible.

The verifier enforces these limits:

- 4 MiB per metadata blob.
- 1,000,000 members per archive.
- 64 GiB per file.
- Total extracted bytes no greater than the verified size of the raw layer.

It rejects sparse files, links and special members during extraction.
Before publication, the publisher converts aliases that are safe to ordinary files.

## Minimal no-R2 consumer path and compatibility decisions

The tunaOS guide prescribes `uupd`/`bootc` for image updates.
It prescribes Flatpak, Homebrew and containers for applications.
Those users do not need a new HTTP service for native packages solely because
the build repository moved.

For the minimal core path, materialize verified ORAS/OCI repositories during
image builds. Use native package managers with those local repositories.
Retain all signature and dependency checks. After the final native transaction,
remove or disable temporary configs. Day-2 image updates remain GHCR-based.

Utah follows this pattern. Its Containerfile binds the repository during the
build and disables the temporary repo after the last install. See
[Utah's final repository cleanup](https://github.com/projectbluefin/utah/blob/17222de27c6db6c0a32eb704c72814ff8f7b644d/Containerfile#L346-L366).
The disable comment changes the file size so the layer diff retains that edit.
Verify cleanup in the final image; do not infer success from the command alone.

Standalone native use has a separate compatibility contract.
`contrib/install.sh`, `contrib/install-gnome49.sh` and `contrib/tuna-os.repo`
promise DNF installation and updates over `repo.tunaos.org`.
Do not silently break those interfaces or label them build-only.
Operators must approve either a compatible HTTP origin without R2 or an explicit
retirement or migration of that interface. This code makes neither choice.
Existing R2 endpoints stay untouched until that decision and consumer rollout.

## Serve repo.tunaos.org from GHCR

On 2026-12-11 the owner chose to move the package repositories from R2 to GHCR,
and to keep the R2 folders until that move is complete. The Worker is the
compatible HTTP origin: URLs, routes and native clients do not change.

`workers/repo-proxy.ts` reads `GHCR_ROUTES`, a JSON object in
`workers/wrangler.toml`. Each key is a path prefix, such as
`repo/gnome50-el10-x86_64/`. Each value is a public GHCR artifact, such as
`tuna-os/tunaos-repo/repo-gnome50-el10-x86_64:current`. The artifact has one
layer for each file, and the layer's `org.opencontainers.image.title` annotation
gives the file's path under the prefix. `oras push` writes this layout. An
index of manifests can hold more files than one manifest.

For a routed prefix, the Worker gets an anonymous pull token, reads the
manifest, and streams the blob. A file that the artifact does not have returns
404. A GHCR error returns 500. Neither falls back to R2. Thus, after a
move, the Worker never serves an old copy from R2. A path under no route
returns 404.

Move one prefix at a time:

1. Stop that prefix's publisher, so the copy cannot miss a new object.
2. Copy the prefix from R2 into its GHCR artifact. This only reads R2. Sign the
   artifact, and compare every path and SHA-256 with the R2 listing.
3. Add the prefix to `GHCR_ROUTES` in a reviewed pull request. After the deploy,
   install a package through `repo.tunaos.org` with `gpgcheck=1` and
   `repo_gpgcheck=1`.
4. Change the publisher to pull its tree from the GHCR artifact. It then pushes
   the next state there. Give it no R2 credentials.
5. When no prefix reads R2, remove the `R2_BUCKET` binding. The owner then
   empties the bucket.

Step 5 is done (2026-12-12): `GHCR_ROUTES` names every package prefix, the Worker has
no `R2_BUCKET` binding, and the one-time copy workflow
(`mirror-r2-prefix-to-ghcr.yml`) is gone. A new prefix starts on GHCR: add its
route, and its first publish creates the artifact.

The build-chain and Tideforge publishers ask `GHCR_ROUTES` in their own
steps. The hummingbird publisher in `build-chain-fanout.yml` and the legacy
`build.yml` and `build-distributed.yml` read and write their prefixes through
`.github/scripts/repo-store.sh`, which asks the same file as the Worker. For a
routed prefix the script pulls from GHCR, then pushes, signs and verifies
there. A prefix with no route fails to publish.

Two files sit at the root of the site: `public.gpg` and `install.sh`. A key
with no `/` in `GHCR_ROUTES` routes one such file. Both files are in this
repository, so `publish-repo-root-files.yml` pushes them to
`tuna-os/tunaos-repo/root:current` when they change. Before the push, the
workflow downloads each file that R2 still serves and compares it with the
commit. If the bytes differ, the workflow stops, because a route must not
change the key that clients trust. `build.yml` and `build-distributed.yml`
do not upload these files any more.

## repo.tunaos.org is gone

On 2026-12-19 the owner deleted the R2 bucket `bluefin`, and the DNS record of
`repo.tunaos.org` went with it. The packages are still on GHCR: every route
in `GHCR_ROUTES` names a public artifact, and the publishers still write
there. Only the HTTP host is gone.

`scripts/ghcr-repo-shim.py` runs the routing of `workers/repo-proxy.ts` on the
machine that needs a repository. It reads `GHCR_ROUTES` from
`workers/wrangler.toml`, maps a path to an artifact and a file, and sends the
blob from ghcr.io. A path with no route gets 404. A registry error gets 502.
Nothing falls back to another source. `scripts/ghcr-repo-shim.sh ensure`
starts it on `127.0.0.1:8735` when it is not already up.

- **Mock buildroots.** `mock/*.cfg` keep the canonical URLs. The podman
  backend maps them to `http://127.0.0.1:8735/` where it copies the configs
  for mock, and keeps their mtime. It runs mock with `--network host`, so the
  chroot can reach the shim. `build-chain.sh` starts the shim.
- **Publish verification.** The jobs that list or install from a served
  repository start the shim first. Each reads the canonical
  `https://repo.tunaos.org/...` name through it. Receipts keep that name.
- **Signatures.** Nothing changes. The shim serves `/public.gpg` only when
  the GHCR bytes equal the committed `public.gpg`. apt keeps `signed-by`,
  pacman keeps `SigLevel = Required`, and portage keeps `verify-signature`.

tunaOS image builds use the same shim (tunaOS ADR 0019). Publish to GHCR
only, and verify against GHCR through the shim. Do not add an R2 or
`repo.tunaos.org` fallback.
