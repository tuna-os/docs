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
| `families.yml` | Groups owners into families for the home page, such as Universal Blue or TunaOS. |
| `schema/image.schema.json` | The listing format. |
| `scripts/bootables.py` | Validates listings, checks images, builds the site. |
| `site/` | The website: plain HTML, CSS and JavaScript, no build step. |
| `.github/workflows/` | PR checks with a boot test, auto-merge, issue submissions, nightly publish, weekly VM screenshots. |
| `.github/actions/boot-image/` | Installs a bootc image to a disk and boots it in QEMU; shared by the boot test and the VM screenshots. |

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

[Escape Hatch](https://github.com/tuna-os/escape-hatch) is one such tool. Each entry
has an `escapeHatch` block:

| Field | What it is |
| --- | --- |
| `available` | Escape Hatch's helper can check this image: it passed its check, it has an amd64 build, it is on ghcr.io or quay.io, and its signer can be named below. |
| `imageRef` | The image pinned to the digest the catalog checked. |
| `signer` | The signer as the helper names it ([escape-hatch#236](https://github.com/tuna-os/escape-hatch/issues/236)): `{"keyless": "OWNER/REPO[@BRANCH]"}` or `{"key": "OWNER/REPO@BRANCH:PATH", "keySha256": "HEX"}`, with the helper flags in `args`. |
| `link` | Opens Escape Hatch ready to write a USB installer: `tunaos-media-writer://build?target=ID` for an image Escape Hatch builds itself, else `tunaos-media-writer://build?bootables=OWNER%2FID`. |
| `migrateLink` | Opens Escape Hatch on "Move this computer" with the image marked, so it installs with no USB stick: `tunaos-media-writer://migrate?image=ID`. Only for an image in Escape Hatch's own migrate catalog. |
| `migratePlatforms` | Where that move is offered: `linux`, `windows`. |
| `reason` | Why `available` is false. |

A link names a listing or an entry, never an image or a digest. Escape Hatch reads
this catalog itself, verifies the bundle above, and checks the image's signature
before it builds or installs anything. A move installs the entry's own tag, so the
computer keeps getting updates. The website shows these links as its install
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

## Listing your image

See [CONTRIBUTING.md](https://github.com/tuna-os/bootables/blob/main/CONTRIBUTING.md).
