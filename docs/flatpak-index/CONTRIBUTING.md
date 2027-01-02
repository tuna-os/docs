---
sidebar_position: 2
title: "Contributing"
---

Thank you for your work on the TunaOS Flatpak index. This repository holds
scripts, templates, and CI actions to build and audit the Flatpak remote.
[`README.md`](https://github.com/tuna-os/flatpak-index/blob/main/README.md) is the user guide; [`tuna-os/docs`](https://github.com/tuna-os/docs)
owns the live index assets. The `tunaos-org` Cloudflare Worker serves the live
index; see the README's "Index format" section for that distinction.
The [runbook for the application lifecycle](https://github.com/tuna-os/flatpak-index/blob/main/docs/APP-LIFECYCLE.md) explains how contributors add, update, pause, and retire an application.

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Repository layout

| Path | What lives here |
|---|---|
| `scripts/update-index.py` | Standalone, self-contained implementation that adds/replaces one app's entry in an OCI index. This file is the canonical copy. Kept for repairs to the frozen index and contract tests; do not adopt it for new publishing (use [FlatPark](https://flatpark.org)). The [`update-flatpak-index` action in `tuna-os/.github`](https://github.com/tuna-os/.github/tree/main/.github/actions/update-flatpak-index) is a retired, frozen older copy that is not kept in sync. See the README's "How to add a new Flatpak" section for historical context before changing its interface. |
| `.github/actions/update-flatpak-index/` | **Deprecated.** Emits a deprecation warning and must not be used for new publishing because the `tuna-os` Flatpak remote is retired (publish new apps to [FlatPark](https://flatpark.org)). Kept temporarily so repairs to the frozen index still run `scripts/update-index.py` from the same commit. `tests/test_publisher_action.py` pins it to the script. |
| `scripts/enrich-index.py` | Re-reads AppStream labels from the registry and repairs/audits an index file in place (missing metadata, missing screenshots). |
| `scripts/oci.py` | Shared OCI layout/registry helpers used by the other scripts. |
| `templates/` | Starting points for new app metainfo files; see `docs/METAINFO.md`. |
| `tests/` | `unittest`-based test suite for the scripts above. |

## Development

You need Python 3.11+ and the standard library only — no extra dependencies
to install.

Run the test suite locally:

```bash
python3 -m unittest discover -s tests -v
```

Audit the live remote index against what the registry publishes (this
check needs no local setup beyond `curl`):

```bash
curl -sSfL -o served-index.json https://tunaos.org/flatpak/index/static
./scripts/enrich-index.py served-index.json --check
```

## Making a change

1. Branch from `main`.
2. Keep `scripts/update-index.py` self-contained (one file, standard library
   only). Application repos vendor it directly; a new dependency or file split
   breaks every consumer.
3. If you change the CLI contract for `update-index.py` or `enrich-index.py`,
   check the docs. Update the README, `docs/METAINFO.md`, and
   `docs/SCREENSHOTS.md` if needed.
4. Run `python3 -m unittest discover -s tests -v` before you open a PR; add
   or extend tests under `tests/` for any behavior change.
5. Open a PR that describes what changed and why, and link any related issue.

Changes to the **production** index (`static/flatpak/index/static`) belong in
`tuna-os/docs` or in the publish workflow of the target application
repository. Do not change it here; see the README's "Index format" note.

## Questions or problems

Open an issue in this repository: [https://github.com/tuna-os/flatpak-index/issues](https://github.com/tuna-os/flatpak-index/issues).
