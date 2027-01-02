---
sidebar_position: 1
sidebar_label: "Athens (Pantheon)"
title: "Athens (Pantheon)"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/athens
---

![Athens wordmark](https://raw.githubusercontent.com/tuna-os/athens/bst/branding/athens/athens-wordmark.svg)

The [Athens application icon](https://github.com/tuna-os/athens/blob/bst/branding/athens/athens-logo.svg) and wallpaper
are original TunaOS artwork, separate from Elementary OS branding. The desktop
components and recipe basis retain their upstream names and attribution.

![Athens desktop wallpaper preview](https://raw.githubusercontent.com/tuna-os/athens/bst/branding/athens/athens-wallpaper.png)

Athens is TunaOS's Pantheon-based BuildStream recipe. Its initial recipe and image-build setup are adapted from [JumpyVi's `elementary-build-meta`](https://github.com/jumpyvi/elementary-build-meta); this is not an original TunaOS implementation. Upstream Elementary/Pantheon components retain their own names, licenses, and attribution. See [LICENSE](https://github.com/tuna-os/athens/blob/bst/LICENSE) and the pinned source definitions under `elements/`.

Athens is a hard fork. It does not track `elementary-build-meta` any more.

## Dakota junctions and caches

Athens uses the same freedesktop-sdk and gnome-build-meta junctions as
[projectbluefin/dakota](https://github.com/projectbluefin/dakota): the same
refs, options, overrides and patch queues. Then most junction elements have
Dakota's cache keys, and CI pulls them from `cache.projectbluefin.io`
(`buildstream-ci.conf`) instead of building them.

- `follow-dakota.yml` runs each day. It opens a pull request that moves the
  junctions to Dakota's newest green `testing` build.
- Athens' own gnome-build-meta patches are numbered 0100 and up. The sync
  keeps them.
- `estimate-build.yml` comments on each pull request with the elements that
  no cache has and the build time they cost.
- `.github/dakota-alignment-allow.txt` lists the differences from Dakota that
  Athens needs, with the reason for each. A new difference makes junction
  elements rebuild. Fix it, or add it to the file with a reason.
- Use gnome-build-meta's element when it has one (for example `sdk/gtk.bst`
  or `core/mutter.bst`). Keep a copy only when Pantheon needs another
  version or other build options, and say why in the element.

## Branding

Athens takes its brand from `tunaos.toml` in tuna-os/tunaOS. The
`[[sibling_images]]` record `athens` gives the name, accent, base and splash.
`[project]` and `[defaults.branding]` give the project name and the URLs.
`branding/tunaos.pin` names the tunaOS commit. Renovate moves that pin.

`scripts/render-branding.sh` runs the
[tunaOS renderer](https://github.com/tuna-os/tunaOS/blob/main/scripts/branding/render-sibling-branding.py)
at that commit. It writes `files/branding/generated/`. Do not edit those
files. `elements/os-release.bst` adds the technical keys to the rendered
os-release. `elements/branding/athens.bst` installs the rest: fastfetch,
`/etc/issue`, the logo, the TunaOS splash and the runtime check. The OCI
layer stages both after the GNOME OS stack, so their files replace those of
GNOME OS.

The icon, the wordmark and the wallpaper are drawn, so they stay in
`branding/athens/`. The Athens icon replaces the logo under its icon names.

To change the brand, edit `tunaos.toml` in tunaOS. Then move the pin and run
`scripts/render-branding.sh`. `tests/test_branding_from_config.py` fails when
the files differ from the pinned config. It also runs
`scripts/check-branding-hardcodes.sh`, which fails on a brand value outside
the generated files. The image prints `TUNAOS_BRANDING_OK` or
`TUNAOS_BRANDING_FAIL` on the console at each boot. The boot gate of
`build-multirunner.yml` needs `TUNAOS_BRANDING_OK`.

## Build locally

Requirements:

- Podman
- `just`
- Mkosi meeting the minimum in `mkosi.conf`
- OpenSSL (`just genkey` runs `openssl` on the host)
- `sudo` access (`just build-image` and `just clean` run Mkosi as root)
- `zstd`
- `systemd`

Generate a local development signing key, then build the Mkosi disk image:

```bash
just genkey
just build-image
```

The Mkosi image and partition artifacts are written to `mkosi.output/`. This
path remains the existing disk-image build; it does not produce an OCI image.
It does not produce a qualified installer ISO or production release.

The committed configuration sets no root password. For a root login on a local
test build, write a password to `mkosi.images/os/mkosi.rootpw` (mode `0600`,
git-ignored) before building; Mkosi reads it in place of `RootPassword=`. Mkosi
stores that password inside the image's `/usr`, so do not hand such an image to
anyone else.

Build the separate Athens bootc OCI image with BuildStream, then export its OCI
layout to `buildstream-oci/`:

```bash
just build-oci
just export-oci
just load-oci
just lint-oci
```

`just export-oci` checks out the already-built `oci/athens.bst` artifact and
requires the `buildstream-oci/` destination not to exist. `just load-oci`
imports that local OCI layout into Podman without a registry operation;
`just lint-oci` runs `bootc container lint` on the imported image, then
`scripts/check-image-access.sh`, which fails if the image has an account with an
empty password, a password stored for any account, sudo with its password turned
off (`NOPASSWD` or `!authenticate`) or an autologin. It expects every account
the image ships to be locked. It then runs `scripts/check-image-links.sh`, which
fails if `/root` or `/home` is not a relative link into `/var`.
The target layers only Athens's Pantheon/codecs content over the GNOME OS OCI
base runtime and sets the `containers.bootc` image label. It does not produce a
disk image or push to a registry.

To follow the CI path locally instead (rootful Podman, so it uses `sudo`):

```bash
just build-oci
just export      # localhost/athens:latest and its ownership manifest
just chunkify    # component layers; BUILD_SKIP_CHUNKIFY=1 skips it
just lint
```

BuildStream elements can also be inspected or built directly inside the pinned
container with `just bst show oci/athens.bst` or
`just bst build oci/athens.bst`. Add
`BST_FLAGS="--config /src/buildstream-ci.conf"` to pull from the same remote
caches as CI. The container has BuildStream 2.8, which gnome-build-meta
requires.

## Validation and status

Pull requests run YAML/action lint, structural BuildStream lint,
product-contract tests, and read-only BuildStream graph validation for
`x86_64` and `aarch64`. Pull requests do not install or boot the image. In
`build-multirunner.yml`, `boot_gate` installs each candidate to a disk and boots
it before `publish`; it checks that the greeter is up and that the image prints
`TUNAOS_BRANDING_OK`. The update flow (`bootc upgrade` or `bootc switch`) is
still untested.

### CI build and publish

`build-multirunner.yml` builds the OCI image each day, and on manual
dispatch. It uses the shared tuna-os/bst-ci workflow, as Brussels and Ohio do:

- A planning job lists the elements that no remote cache has. Core and
  parallel chunk jobs build them and pass their CAS on GHCR.
- `build_final` restores that CAS, builds `oci/athens.bst`, and runs
  `just export`, `just chunkify` and `just lint`.
- Only a run on `bst` pushes to `ghcr.io/tuna-os/athens`. A branch run builds
  and stops before the push.
- `build_final` pushes only to `ghcr.io/tuna-os/athens-staging`.
  `secure_boot_sign` adds the tunaOS Secure Boot layer to that digest with
  `sign-image.sh` of tunaOS, as for Tromsø and Brussels. It is the only job
  with the key: `TUNAOS_SB_KEY` and `TUNAOS_SB_CERT`, secrets of the
  environment `secure-boot-signing`, which admits only `bst`. Without them the
  run stops there and nothing is published.
- `candidate` checks the signatures without a key and gives the digest the tag
  `candidate`. `boot_gate` installs that digest to a
  disk and boots it under UEFI with tunaOS's `scripts/corral-boot-gate.sh`.
  It passes when the Pantheon greeter is up
  (`files/boot-contract/athens-boot-contract`) and the image prints
  `TUNAOS_BRANDING_OK`.
- `publish` moves `testing`, `testing-<date>` and the commit tag to the digest
  when it is signed and the boot gate passed. There is no `latest` or `stable`
  tag.
- Builds run on GitHub's runners. Only a dispatch with `runner=runs-on` runs
  core and `build_final` on the AWS pool
  `bst-amd64` of [tuna-os/ci](https://github.com/tuna-os/ci/blob/main/docs/runs-on-aws.md),
  once tuna-os/ci decision 0004 allows it for BuildStream.

`just chunkify` runs bst-ci's `scripts/chunkify.sh`. It splits the image
into component layers with chunkah. The component of each file comes from
the build: `oci/chunkah/athens.bst` uses Dakota's `chunkah-ownership`
plugin, and `just export` binds the result to the image ID. The plugin,
`scripts/ownership_metadata.py` and `files/fakecap/fakecap-restore.c` are
copies of Dakota's files, and `follow-dakota.yml` keeps them the same.

The `sign` job signs each pushed digest with cosign, without a key, and then
verifies it. To check an image yourself:

```bash
cosign verify ghcr.io/tuna-os/athens:testing \
  --certificate-identity https://github.com/tuna-os/athens/.github/workflows/build-multirunner.yml@refs/heads/bst \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

`track-bst-sources.yml` moves the refs of the elements under
`elements/desktop` and `elements/deps` each day, in one pull request.
`run-report.yml` reports where each build spent its time. Installer and
promotion workflows are not set up yet.

To run the contract tests and YAML lint locally (Python 3, `git` and the PyYAML
that `tests/requirements.txt` pins; yamllint 1.37.1 is the version `test.yml`
installs):

```bash
python3 -m pip install -r tests/requirements.txt
python3 -m unittest discover -s tests -p 'test_*.py' -v
python3 -m pip install yamllint==1.37.1
yamllint -d relaxed .
```

Install both in a virtual environment if your system Python refuses
`pip install`.

`just fuzz` feeds malformed OCI layouts and sidecars to the parsers of
`scripts/ownership_metadata.py`, which must refuse them through `_fail`. It
installs hypothesis in `.cache/fuzz-venv` and takes one or two minutes. CI does
not run it. `KNOWN_FAULTS` in `tests/fuzz_ownership_metadata.py` lists the
faults to fix in Dakota, because that script is a copy.

`just mutate` changes one operator at a time in a scratch copy of the same
script and fails when its unit tests still pass. It needs only `python3` and
takes less than a minute. CI does not run it.

Pull requests and pushes to `bst` also run `actions-security.yml`, which checks
the workflows themselves:

- The `lockfile` job runs `gh actions-lock --verify` (the
  [`github/gh-actions-lock`](https://github.com/github/gh-actions-lock)
  extension, version pinned in the job). It fails when
  `.github/workflows/actions.lock` no longer matches the `uses:` lines in the
  workflows, or when a locked pin no longer verifies upstream.
- The `zizmor` job runs the zizmor workflow security linter and fails on any
  finding.

The contract tests include `tests/test_access_invariants.py`. It fails when a
file either image build reads sets a root password, blanks a password, turns
off the sudo password (`NOPASSWD` or `!authenticate`) or turns on an autologin.
Access for a test build belongs in git-ignored local configuration, as under
"Build locally".

`actions.lock` is generated; do not edit it by hand. After adding a workflow
or changing any `uses:` line (including a Dependabot action bump), install the
extension once with `gh extension install github/gh-actions-lock`, run
`gh actions-lock` from the repository root, and commit the updated lockfile in
the same pull request.

The GNOME OS junction's secure-boot key sources use its checked-in key-generation
template in the default `snakeoil` mode, a public test key. No signing key is
committed. For the OCI image, `secure_boot_sign` replaces that signature with the
tunaOS one (see "CI build and publish"); the Mkosi disk image keeps the test
signature.

Release publication and Athens update feeds are not configured. The inherited Elementary systemd-sysupdate sources and signing key
are intentionally excluded from the active Mkosi image until Athens has an
approved update endpoint and trust contract. Do not distribute generated
images as production releases.

## Acknowledgments

- [JumpyVi](https://github.com/jumpyvi) for the original BuildStream recipe and image-build basis in [`elementary-build-meta`](https://github.com/jumpyvi/elementary-build-meta).
- [Elementary OS](https://github.com/elementary) and Pantheon component maintainers for the desktop components and upstream recipes.
- [FreeDesktopSDK](https://gitlab.com/freedesktop-sdk/freedesktop-sdk) for build cache and upstream elements.
- [GnomeOS](https://gitlab.gnome.org/GNOME/gnome-build-meta) for remote element definitions.
- [Zirconium](https://github.com/zirconium-dev/zirconium-hawaii) for the repository template.
