---
sidebar_position: 1
sidebar_label: "Bootables"
title: "Bootables"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/bootables
---

Browse the catalog at **https://bootables.org/**.

A public catalog of bootc images, signed by the people who build them.

Anyone who builds a bootc image can list it here with a small YAML file and a few
screenshots, so people can find it, see what it looks like and switch to it. A
GitHub Actions bot checks every listing: the image exists and is public, it is a
bootc image, and it carries a valid cosign signature from the workflow or key the
listing names.

The catalog is published as a website on GitHub Pages and as a signed
`catalog.json` that any tool can read. Images stay on their own registries; the
catalog only stores listings, so it costs nothing to run.

## Layout

| Path | What it is |
| --- | --- |
| `images/<owner>/<id>/image.yml` | One listing. `<owner>` is the GitHub owner of the source repository. |
| `images/<owner>/<id>/screenshots/` | Up to 5 screenshots, 500 KB each, or links to the project's own screenshots. |
| `images/<owner>/<id>/README.md` | Optional longer description. |
| `systems/<id>.yml` | A desktop that is not a bootc image. Kept apart from the images. |
| `scripts/systems.py` | Validates those, downloads them for the boot test and adds them to the catalog. |
| `families.yml` | Groups owners into families for the catalog page, such as Universal Blue or TunaOS. |
| `schema/image.schema.json` | The listing format. |
| `scripts/bootables.py` | Validates listings, checks images, builds the site. |
| `site/` | The website: plain HTML, CSS and JavaScript, no build step. |
| `site/funnel.js` | Opt-in, anonymous step counts sent to GoatCounter (`https://bootables.goatcounter.com/count`) only after a visitor turns sharing on. `site/privacy.html` says what is sent. |
| `.github/workflows/` | PR checks with a boot test, auto-merge, issue submissions, nightly publish, weekly VM screenshots. |
| `.github/actions/boot-image/` | Installs a bootc image to a disk and boots it in QEMU; shared by the boot test and the VM screenshots. |

[docs/testing-tiers.md](https://github.com/tuna-os/bootables/blob/main/docs/testing-tiers.md) says how listings are tested and
when a test result stops counting.

## Published files

- `https://bootables.org/` - the website
- `https://bootables.org/v1/catalog.json` - every listing with its latest check
- `https://bootables.org/v1/catalog.json.sigstore.json` - cosign bundle for catalog.json, signed by `publish.yml` on `main`

Verify the catalog with:

```sh
cosign verify-blob \
  --bundle catalog.json.sigstore.json \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  --certificate-identity https://github.com/tuna-os/bootables/.github/workflows/publish.yml@refs/heads/main \
  catalog.json
```

## Using the catalog in a tool

`catalog.json` lists every entry with its image reference, how it is signed, and
the result of the latest check (digest, signer, architectures, build date). Desktops that are not bootc images are in a separate `systems` list, which has no image, signature or check, so bootc cannot install them. Their `installer` block, when there is one, holds the project's own USB installer: its name, its `urls` (join the parts in order), about how many `bytes` it has, the project's checksum file as `sha256Url`, and the checksum itself as `sha256` when the links name one version. The catalog's signature covers that block, not the project's file. `tunaos-media-writer://build?system=ID` opens Escape Hatch ready to write it. Each entry names its family, and a top-level `families` list gives them in display order. Read
it, verify the bundle above, and check each image's signature yourself before you
use it.

Each entry has a `hardware` list of categories such as `nvidia`, `handheld`,
`apple`, `aurora`, `asahi`, `arm` and `server`. `aurora` and `asahi` mark images
that carry the Aurora Silicon or Asahi Linux Apple Silicon boot stack; generic
`arm64` images are not Apple Silicon bootable.

Each entry and each system has a `t0` block, the result of the nightly contract
check ([tiers](https://github.com/tuna-os/bootables/blob/main/docs/testing-tiers.md)): `result` (`pass` or `fail`), `checkedAt`,
`digest` (`null` for a system) and `problems`. It boots nothing. An entry's `t0`
is `null` if it has never had one.

Each entry also has a `t1` block, the latest boot test in a virtual machine, with
the same four fields; `checkedAt` is when it booted. A nightly rotation boots some
entries each night, so it is `null` for an entry it has not booted yet.

Each entry also has what follows from those boots:

- `lastGreen`: `digest` and `date` of the newest passing boot, or `null` if none is known.
- `quarantine`: `null`, unless two boots in a row of one digest failed. Then `reason`,
  `since`, `digest` (the one that failed), `failedAt` (the latest failure),
  `lastGreenDigest` and `lastGreenDate` (both `null` if none is known). Only a later
  passing boot of the digest now in `check` ends it.
- `featurable`: `true` only when `t0` passed, the check is at most 2 days old, `t1` is
  a pass of the digest in `check` that is at most 14 days old, and there is no
  quarantine. The website features nothing else.

Each entry has a `gating` list: what was tested on real hardware, per `startingOS`,
`path`, `architecture`, `gpu` and `secureBoot`, with `minRamGiB`, `minDiskGiB`,
`minEspMiB`, `evidence` and `blockers`. Recommend a combination to a newcomer only
when its record has `newcomerSafe: true`. Otherwise, and when there is no record,
show "Not tested". A result counts only for the way in, computer type, installer
and image digest (`evidence.digest`) it names. The one exception: a record with
`bootedDigest` was tested on hardware at `evidence.digest`, and the newer
`bootedDigest` was only booted in a VM, so do not call that build tested on
hardware ([rule](https://github.com/tuna-os/bootables/blob/main/CONTRIBUTING.md#newcomer-safe-gating-data)).
No record is `newcomerSafe` unless the entry's `t0` passed, its `escapeHatch`
has a `link` or a `migrateLink`, its
`t1` is a pass of the digest in `check` that is at most 14 days old, and the
record is for `amd64`, the only architecture T1 boots. Nor is any record of a
quarantined entry.

[Escape Hatch](https://github.com/tuna-os/escape-hatch) is one such tool. Each entry
has an `escapeHatch` block:

| Field | What it is |
| --- | --- |
| `available` | Escape Hatch's helper can check this image: it passed its check, it has an amd64 build, it is on ghcr.io or quay.io, and its signer can be named below. |
| `imageRef` | The image pinned to the digest the catalog checked. |
| `signer` | The signer as the helper names it ([escape-hatch#236](https://github.com/tuna-os/escape-hatch/issues/236)): `{"keyless": "OWNER/REPO[@BRANCH]"}` or `{"key": "OWNER/REPO@BRANCH:PATH", "keySha256": "HEX"}`, with the helper flags in `args`. |
| `link` | Opens Escape Hatch ready to write a USB stick: `tunaos-media-writer://build?target=ID` for an image Escape Hatch builds itself, whose stick is an installer, else `tunaos-media-writer://build?bootables=OWNER%2FID`, whose stick starts the system to try it and may have no installer. |
| `migrateLink` | Opens Escape Hatch on "Move this computer" with the image marked, so it installs with no USB stick: `tunaos-media-writer://migrate?image=ID`. Only for an image in Escape Hatch's own migrate catalog. |
| `migratePlatforms` | Where that move is offered: `linux`, `windows`. |
| `reason` | Why `available` is false. |

A link names a listing or an entry, never an image or a digest. Escape Hatch reads
this catalog itself, verifies the bundle above, and checks the image's signature
before it builds or installs anything. A move installs the entry's own tag, so the
computer keeps getting updates. The website shows these links as its
buttons, with a download of Escape Hatch for the visitor's system.

The helper reads keyless signatures in the Sigstore bundle format. A keyless image
signed only in the older `.sig` format is listed but not `available`.

With the helper, every `available` listing can be built with:

```sh
tunaos-media-helper build --bootables OWNER/ID
tunaos-media-helper build --image "<escapeHatch.imageRef>" <escapeHatch.signer.args...>
```

## Run it locally

```sh
pip install -r scripts/requirements.txt
python3 scripts/bootables.py validate
python3 scripts/bootables.py check images/tuna-os/ohio   # needs skopeo and cosign
python3 scripts/bootables.py build --out _site && python3 -m http.server -d _site
```

To lint the Python code (the rules are in `ruff.toml`):

```sh
pip install -r tests/requirements-lint.txt
ruff check scripts tests
```

To run the tests, and to fuzz the reading and validation of listing YAML
(`-seed=N` makes a run repeatable; a crash is saved to a `crash-<hash>` file that
you can pass back to replay it):

```sh
python3 -m unittest discover -s tests
pip install -r tests/requirements-fuzz.txt   # Atheris needs a Python version it has wheels for, such as 3.14
python3 tests/fuzz_listing.py -runs=10000
```

## Weekly funnel report

`scripts/funnel_report.py` prints, as Markdown, how many opted-in visitors
triggered each step in a range of UTC days. Create a GoatCounter API key with permission to read statistics
only, and keep it out of the repository and of issues.

```sh
export GOATCOUNTER_SITE=https://bootables.goatcounter.com
export GOATCOUNTER_TOKEN=...   # the API key
python3 scripts/funnel_report.py --start 2026-12-21 --end 2026-12-27
```

`--file hits.json` reads a saved `/api/v0/stats/hits` response instead.

## Listing your image

See [CONTRIBUTING.md](https://github.com/tuna-os/bootables/blob/main/CONTRIBUTING.md).
