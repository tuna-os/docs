---
sidebar_position: 19
title: "Tideforge action cache"
---

Tideforge identifies a package build by declared inputs, not by workflow runs.
The action key covers the recipe directory, target, and architecture. It also
includes the target contract, dependency slice, and the digest of the OCI
build image. Finally, it covers the renderers, dependency keys, and the
reproducibility contract with `SOURCE_DATE_EPOCH`.

The engine hashes only renderer inputs that a target uses. A change to the
Debian assembler does not invalidate RPM, Arch, or openSUSE actions. The engine
resolves every build image to an `image@sha256` digest before it generates the
key.

Native build-chain cells use `scripts/build_chain_inputs.py` as the one
inventory of the scripts they execute. The planner and the action key read the
same inventory. It includes `scripts/parse-build-order.py` and
`scripts/extract-buildroot-manifest.py`, which the chain and its repository
backend invoke. The inventory scopes dist-git and signed-candidate helpers to
the cells that run them. Backend modules come from `scripts/lib/build-chain/`.

An ActionResult records the action key and each artifact's safe basename,
byte size, and SHA-256. For an artifact in a subdirectory it also records the
relative path. Publishers ship only the top level of `artifacts/`, so a restore
must put the packages in `artifacts/peers/` back there. Restore verifies the
requested key, schema, unique safe filenames, sizes, and hashes before a result
may skip compilation. Lint, clean-install, and smoke validation still run on
hits.

GitHub Actions cache is an acceleration transport. Workflows restore before
compilation and save only after all validation; the cache action never saves
implicitly. The CAS layout uses `actions/sha256/<action-key>.json` as the
result index and `blobs/sha256/<artifact-digest>` for immutable content. A
lease for an action key is at `leases/sha256/<action-key>.json`. Only a job
on the protected `main` branch can promote a result. It writes the blobs
first and the ActionResult last.

The runner keeps the CAS layout on its own disk. No job copies it to R2,
because no job read that copy.

## Authoritative CAS promotion and lease contract

1. **CAS layout**:
   - `actions/sha256/<action-key>.json`: the ActionResult. It is the commit marker.
   - `blobs/sha256/<artifact-digest>`: the artifact bytes, by digest.
   - `leases/sha256/<action-key>.json`: the lease for an action key.

2. **Leases**:
   - A worker gets a lease of 30 to 45 minutes before it builds or promotes (`scripts/tideforge-action-cache.py acquire-lease`).
   - A worker needs a valid lease to promote to the CAS.
   - When a lease expires, other workers look for a valid ActionResult.

3. **Order of the commit**:
   - The promote step verifies each blob, then writes it (`blobs/sha256/<digest>`).
   - The promote step writes the ActionResult (`actions/sha256/<action-key>.json`) last.
   - Thus, when an ActionResult is in the CAS, each blob that it refers to is also there.

4. **Promotion behind the factory boundary**:
   - Publication reads the ActionResults, verifies the digests and copies the bytes into the repository indexes.
   - Builds on the protected `main` branch stage the ActionResults and blobs on the runner. No job copies them to R2.

## Reproducibility verification and quarantine

The reproducibility verifier monitors the cache-reuse contract: identical
inputs must return a verified result and skip compilation. For each sampled
cell, the job builds twice from canonical inputs and compares the artifact
digests. The comparison of the two builds skips `artifacts/buildroots/`: it holds
build-environment evidence (dnf history, repository list, build log) with
timestamps, not the product. It also skips `artifacts/peers/`: the peer's own
cell answers for those packages. The verifier skips cells from the build chain: a
chain can take the full six-hour limit, so two builds cannot finish in one job.

The report job adds each divergent cell to `manifests/reproducibility-quarantine.yaml`.
On a cache hit, `package-factory-cell.yml` runs
`tideforge-action-cache.py quarantine-check`. A quarantined cell discards the
cached result and builds again. The report records aggregate rates (% reproducible per engine and
format) in `docs/reproducibility-status.json`. `scripts/factory-status.py`
shows them in `docs/FACTORY-STATUS.md`.
