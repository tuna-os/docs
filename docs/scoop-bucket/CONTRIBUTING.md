---
sidebar_position: 2
title: "Contributing"
---

Thank you for your help with the TunaOS Scoop bucket.

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Contribution scope

This bucket publishes the Scoop manifests for the command-line tools of the
[`tuna-os`](https://github.com/tuna-os) organization. Add each manifest as a
JSON file under `bucket/`, named after the Scoop package.

A script in this repository makes the `bluefin-cli` manifest:
`scripts/update_manifest.py` makes `bucket/bluefin-cli.json` from the latest
stable `bluefin-cli` release. It gets the SHA-256 digests from the
`checksums.txt` file of that release. To change that manifest, change the
script or the upstream release. Do not edit a generated manifest by hand,
because the next run of the script replaces your changes.

## Manifest expectations

Each manifest must include non-blank `version`, `description`, `homepage`, and
`license` fields. `homepage` must be a valid HTTPS URL, because Scoop's
`checkver` fetches it when `checkver` names no other source. `license` is either
a string (`"Apache-2.0"`) or an object for licenses with no SPDX identifier,
`{"identifier": "...", "url": "https://..."}`:
`identifier` must be a non-blank string, and `url` is optional but must be a
valid HTTPS URL when present. Each manifest also needs at least one
installation entry (`bin`, `shortcuts`, or `installer`), either at the top level
or in every `architecture` entry. The validator applies the same rules to these
fields in both places. Downloads must use HTTPS URLs and include hashes. When a
manifest uses architecture-specific downloads, every architecture entry must
provide its own URL and hash.

Hashes must use SHA-256 or SHA-512 — either a bare SHA-256 digest of 64 characters
(Scoop's default) or a `sha256:`/`sha512:` prefixed digest of the matching
length. The validator rejects MD5 and SHA-1 digests: both are collision-broken,
so a pin with one of them does not verify the download.

Write all manifest keys in lower case. Scoop reads a key in any letter case,
so the validator rejects a key that is not lower-case ASCII. Scoop uses a
top-level `url` for each architecture that the `architecture` object does not
list. Thus the validator applies the same URL and hash rules to a top-level
download when `architecture` is also there. The validator checks each `.json`
file in `bucket/` and in its subdirectories.

Do not set `version` to `nightly`. Scoop does not do the hash check for that
version, so the validator rejects it. Use only ASCII letters, digits, and the
characters `.`, `-`, `+`, and `_` in a version.

Follow the upstream tool's supported Windows architectures and use release
artifacts from its official TunaOS repository. Do not add manifests for
third-party projects or unpublished artifacts.

## Validate locally

Install Ruff before you run the checks; use the [official installation
instructions](https://docs.astral.sh/ruff/installation/) for your platform.
From the repository root, run all three checks:

```console
ruff check .
python3 scripts/validate_manifests.py --forbid-empty
python3 -m unittest discover -s tests -v
```

Ruff runs the same lint command as CI. The validator and its unit tests use
only the Python standard library; Ruff is the only additional tool that these
checks need.

Another CI check can fail a pull request. The `actions-security` workflow
verifies `.github/workflows/actions.lock` and scans the workflows with zizmor.
If you change a `uses:` line in a workflow, update `actions.lock` in the same
pull request.

## Test the tests with mutations

Line coverage does not show if a test fails when a rule is wrong. Mutation
testing does: [Cosmic Ray](https://cosmic-ray.readthedocs.io/) makes one small
change at a time in `scripts/validate_manifests.py` and
`scripts/update_manifest.py`, and runs the unit tests for each change. A change
that no test finds is a survivor. This check is optional and CI does not run
it. Run it when you change a rule in `scripts/`.

Commit your work first. Cosmic Ray changes the files in `scripts/` while it
runs, and a run that you stop can leave a change there. `git diff scripts/`
shows it.

```console
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements-mutation.txt
cosmic-ray init cosmic-ray.toml mutation.sqlite --force
cr-filter-operators mutation.sqlite cosmic-ray.toml
cosmic-ray baseline cosmic-ray.toml
cosmic-ray exec cosmic-ray.toml mutation.sqlite
cr-report --surviving-only --show-diff mutation.sqlite
```

The tests write many small files. If the run is slow on Linux, put
`TMPDIR=/dev/shm` before the `cosmic-ray exec` command.

Add a test for each survivor, unless the change cannot have an effect. These
survivors are equivalent to the original code, so no test can find them:

| Code | Surviving change | Why it is equivalent |
| --- | --- | --- |
| `key != key.lower()` | `<` | An ASCII upper-case letter sorts before its lower-case letter. |
| `len(body) != length` | `is not` | CPython keeps one object for each integer up to 256. |
| `len(url) != len(digest)` | `is not` | The same, for lists of up to 256 items. |
| `int(... // 3600)` in `freshness_error` (two) | `/` | `int()` removes the fraction of a positive number. |
| `DEFAULT_MAX_LAG.total_seconds() / 3600` | `//` | 24 hours is a whole number of hours. |
| `__name__ == "__main__"` (both scripts) | `<=`, `is` | The result is the same for the names that these files get. |

## Make the bluefin-cli manifest

From the repository root, run the script:

```console
python3 scripts/update_manifest.py
```

The script uses only the Python standard library. It reads the GitHub API, so
it needs network access, but it needs no token. If `GITHUB_TOKEN` is set, the
script sends it to get a higher rate limit from the API. The script validates
the manifest that it writes. If the release has no Windows archive or no digest
for an archive, the script stops with an error.

To check the manifest on your branch against the latest release, run this
command:

```console
python3 scripts/update_manifest.py --check-freshness
```

This command writes nothing. It fails when the manifest version is not the
latest release version and that release is more than 24 hours old. Use
`--max-lag-hours` to change the 24-hour limit.

The command also compares a manifest that has the latest release version with
the file that the script makes for that release. If the two files are not the
same, the command fails. There is no time limit for this check.

## Pull requests

Keep each pull request focused on one package or one documentation concern. In
the description, identify the upstream release and artifact used, summarize
the local validation results, and explain any manual manifest changes. If a
release pipeline should publish the manifest, link the corresponding upstream
configuration change or issue.
