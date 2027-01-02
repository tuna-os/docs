---
sidebar_position: 8
title: "Release flow: dev → validate → tag"
---

This repository ships six installer frontends from one branch, `dev`. Every
PR targets it. People merge through PRs, and bots push `[skip ci]` screenshot
refreshes. A release is a `v*` tag on a `dev` commit. There is no release
branch.

Everything from a merge to a release is automated. The only manual actions
are escape hatches, listed at the end.

### Release ref protection

`release.yml` trusts one name: a `v*` tag. The ruleset `release tags: no
delete or move` (#529) stops a tag from being moved or deleted. It does not
limit who can create one: an account with write access can push a `v*` tag on
any commit, and that ships the commit.

## The pipeline

```
PR ──merge──▶ dev ──▶ release-gate.yml ──tag──▶ v* ──▶ release.yml
                      test, then tag                  ├─ GitHub release (GNOME bundles, --latest)
                                                      └─ Publish Flatpak (×6) to the tuna-os remote
```

### 1. Pull request

A PR runs the fast checks that its paths touch: unit and UI tests, Go tests,
recipe compliance, screenshots and browser walkthroughs. The merge queue of
`dev` then runs the builds and `e2e.yml` on the change as it would merge. The
ruleset on `dev` requires the main ones; `.github/CI_CD_GUIDE.md` lists them.

### 2. Test and tag (`release-gate.yml`)

Each push to `dev` starts it. It calls these workflows and, when all of them
succeed, tags the commit `vYYYY.MM.DD-<short sha>` and dispatches
`release.yml` on the tag:

| Job | Workflow | What it proves |
|---|---|---|
| Python | `python-test.yml` | GTK frontend unit and UI tests, coverage ratchet |
| Go | `go-test.yml` | fisherman vet, tests and race detector |
| End to end | `e2e.yml` | every frontend drives its real backend path, and the recipe each produced is installed and booted in a VM |
| Recipes | `recipe-compliance.yml` | the six frontends write the same recipe |
| Manifests | `validate-flatpak.yml` | each GNOME Flatpak manifest is valid |

`release.yml` then builds the bundles and SBOMs itself, so a commit that does
not build is tagged but gets no release.

One run goes at a time. A newer push never cancels a run in progress: it
waits, and only the newest waiting commit runs next. Screenshot and
walkthrough bot commits carry `[skip ci]`, so they start nothing. A merge of
only those pictures is therefore never released by itself.

To add a release test, give its workflow `workflow_call`, remove its
`push` trigger, call it from `release-gate.yml`, and add the job to the
`needs` and `if` of `tag`. `tests/unit/test_release_gate.py` holds that shape.

### 3. Release (`release.yml`)

Runs only on a `v*` tag: dispatched by the gate, or started by a hand-pushed
tag. It refuses any other ref, and refuses a dispatch whose `expected_sha`
does not match the tag.

1. Builds the GNOME bundles by calling `flatpak.yml` (same job, same
   artifacts).
2. Cuts the GitHub release on that tag, marked
   `--latest`, carrying `org.bootcinstaller.Installer.flatpak`,
   `org.bootcinstaller.Installer.Devel.flatpak` and, when the aarch64 build
   produced one, `org.bootcinstaller.Installer-aarch64.flatpak`. It then
   verifies both `/releases/latest/download/` URLs resolve before continuing.
3. Publishes each frontend's Flatpak to the tuna-os remote through the shared
   `tuna-os/.github` reusable workflow, but only the frontends whose tree
   changed since the last commit that a release run published for that
   frontend (`shared/ci/release_changes.py`). An unchanged frontend is not
   republished. A frontend whose publish failed is published again by the
   next release run, with no change to its files.

The release also carries supply-chain evidence (#151).

- `<frontend>.spdx.json`: one SPDX SBOM for each frontend. It lists the
  Flatpak that the release commit builds. The `sbom` job makes it. Syft
  (`anchore/sbom-action`) reads the lock files of the build. These are the
  fisherman `go.mod`, the Niri backend `go.mod` and the COSMIC `Cargo.lock`.
  Then `shared/ci/flatpak_sbom.py` adds the app, its runtime and its SDK.
  It also adds each module of the Flatpak manifest, with its URL, checksum,
  tag or commit.
  The GNOME SBOM describes the production manifest. The Devel bundle builds
  the same modules.
- A GitHub build-provenance attestation for each `.flatpak` bundle and each
  SBOM (`actions/attest-build-provenance`). The attestation is keyless: the
  run signs it with its OIDC identity through Sigstore, and GitHub keeps it.
  Only the `release` job has `id-token: write` and `attestations: write`.

The `sbom` job calls `sbom.yml`. A pull request and a push to `dev` run the
same workflow as a dry run when an input of the SBOM changes. The dry run
uploads a run artifact only, with no attestation and no release. A release
with no SBOM for a frontend fails before `gh release create`.

The date + sha tag is deliberate: it is monotonic, unique per release, and
never a rolling name an immutable-release ruleset can permanently ban (see
`runbooks/auto-release-rollback.md` for the history).

## Downstream contract

| Consumer wants | URL | Comes from |
|---|---|---|
| The GNOME installer a live ISO installs | `/releases/latest/download/org.bootcinstaller.Installer.flatpak` | the last released `dev` commit |
| The GNOME devel app id, same commit | `/releases/latest/download/org.bootcinstaller.Installer.Devel.flatpak` | the last released `dev` commit |
| Bleeding edge, unvalidated | `/releases/download/latest-dev/org.bootcinstaller.Installer.Devel.flatpak` | every push to `dev` (pre-release) |
| Any frontend from the tuna-os Flatpak remote | `https://tunaos.org/flatpak/index/static` | the last released `dev` commit |

**What changed for downstreams:** before this flow, `/releases/latest/` and
the Flatpak remote were rewritten on every push to `dev`, gated on nothing but
"the bundle built". Now they move only when a `dev` commit has passed every
check. A consumer that wants `dev` bits takes the
`latest-dev` pre-release, which is the same asset it was before.

## Verify a release

Download a bundle and its SBOM from the release, then ask GitHub for the
attestation. You need the GitHub CLI 2.49 or later.

```bash
tag=vYYYY.MM.DD-abcdef1
gh release download "$tag" --repo tuna-os/bootc-installer \
  --pattern 'org.bootcinstaller.Installer.flatpak' --pattern '*.spdx.json'
gh attestation verify org.bootcinstaller.Installer.flatpak \
  --repo tuna-os/bootc-installer \
  --signer-workflow tuna-os/bootc-installer/.github/workflows/release.yml
gh attestation verify kde.spdx.json --repo tuna-os/bootc-installer
```

A pass shows that `release.yml` in this repository built the file, and it
shows the commit and the run. `--signer-workflow` refuses a file that
another workflow attested. To check with no GitHub CLI, download the
Sigstore bundle with `gh attestation download <file> --repo
tuna-os/bootc-installer`, then give it to `cosign verify-blob-attestation
--bundle`, with `--certificate-identity-regexp` set to the `release.yml`
workflow and `--certificate-oidc-issuer
https://token.actions.githubusercontent.com`.

The SBOM lists what the Flatpak contains or builds from. Open it with any
SPDX tool, for example `jq '.packages[].name' kde.spdx.json`. The four
frontends other than GNOME have no `.flatpak` bundle in the release. They
ship as OCI images in `ghcr.io/tuna-os/bootc-installer`, and those images
have no attestation yet.

## Escape hatches

| Situation | Do this |
|---|---|
| A test is wrong and `dev` must ship now | Actions → *Release gate* → Run workflow on `dev` with `force: true`. The tests are skipped. |
| Try again after a flaky test | Re-run the failed jobs of that *Release gate* run. |
| The release run failed | Re-run its failed jobs. The tag stays, so the gate does not tag that commit again. |
| Release a specific commit | Push a `v*` tag on it; `release.yml` runs for the tag. Prefer a normal PR to `dev`. |
| A bad release is `latest` | `runbooks/auto-release-rollback.md`: demote it with `gh release edit --latest=false` and mark the last good one latest. Never delete releases or tags. |
| Republish a frontend's Flatpak by hand | Actions → *Publish Flatpak* → Run workflow on a release tag, and select the frontend. The workflow refuses to publish from a branch; with `publish` off it builds only, on any ref. |
| A publish job fails with `permission_denied: write_package` | Every frontend now publishes to the one package `ghcr.io/tuna-os/bootc-installer` (tags `gnome`, `kde`, `cosmic`, `niri`, `xfce`, each also `-<arch>` and `-<tag>-<arch>`; GNOME keeps `latest`). That package belongs to this repository, so this should not recur. If it does, the token lacks `packages: write` on the calling workflow. |
| Pause releases | Disable the *Release gate* workflow in the Actions UI. Merges keep landing on `dev`; nothing ships until it is enabled again. |

## Action pinning

Every action `uses:` in `.github/workflows/` names an exact release tag, or
a branch for `dtolnay/rust-toolchain@stable` and the org's own `tuna-os/*`
actions. `.github/workflows/actions.lock` records the commit that each one
runs. `actions-security.yml` runs `gh actions-lock --verify`, which fails
when the lockfile and the workflows do not agree, and zizmor. To change an
action, edit its `uses:` line, then run `gh actions-lock`. Renovate waits 7
days before it takes a new action release. Container images stay pinned by
digest. GHCR and the Fedora registry give a digest no release time, so
Renovate cannot wait for the Flatpak builder and Fedora images, and a person
merges their updates. The actionlint image follows the same Renovate rules as
an action. The `flatpak-builder-image` column of `shared/ci/frontends.json`
and the `image:` lines of `publish-oci.yml` must name the same digests. The
`.tekton/` pilots name the digests of `publish-oci.yml` and `e2e.yml`. The
lockfile does not cover a reusable workflow in another repository, so
`tuna-os/*` reusable workflows are pinned to a full commit SHA with `# main`
as a trailing comment. Renovate updates that SHA.

## Packages that a job installs

A `run:` step that installs from PyPI or npm follows one of two rules. A job
that holds a write permission, or a secret other than `GITHUB_TOKEN`,
installs only from a file with hashes: `pip install --require-hashes -r
<file>` or `npm ci`. Each other job names an exact version, for example
`pytest==9.2.0`.

`shared/ci/job_installs.py` prints each install that does not follow its
rule. The script is a report. It does not fail a check.
`tests/unit/test_ci_job_installs.py` shows the report in the warnings of
pytest.
`frontends/niri/tests/gui/requirements.txt` is the file with hashes for
`capture-screens.py` of the Niri frontend and for the page walk in
`ci-niri.yml`.

## Things the flow does not do

- It does not run fisherman's full image matrix. `e2e.yml` installs and
  boots one canary per frontend recipe; the matrix over every supported
  image lives in `tuna-os/fisherman` (`bootcrew-vm.yml`), and the live-ISO
  smoke test in `tuna-os/tunaOS` (`installer-smoke.yml`).
- It does not version the fisherman submodule. Renovate moves the pointer:
  the gitlink tracks fisherman's `dev` branch (`.gitmodules`,
  `renovate.json` group `fisherman`). A commit reaches that branch only with
  fisherman's required checks green. Every Flatpak builds fisherman from the submodule, so the
  gitlink is the only pin. Renovate opens one PR to `dev`
  and merges it when every check is green; from there it ships like any other
  change. To pin by hand, run `shared/ci/fisherman_pins.py --commit <sha>`.
- It does not need a personal access token. A tag that `GITHUB_TOKEN` pushes
  does not trigger a workflow, which is why the gate dispatches `release.yml`
  on it.
