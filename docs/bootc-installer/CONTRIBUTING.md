---
sidebar_position: 2
title: "Contributing"
---

bootc-installer is a GTK4/Libadwaita Flatpak installer for container-native OS images from [bootc](https://containers.github.io/bootc/). Its install backend is `fisherman`, written in Go.

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Getting started

```bash
git clone --recurse-submodules https://github.com/tuna-os/bootc-installer
cd bootc-installer
```

> **Important:** `fisherman` is a git submodule. Always clone with `--recurse-submodules`, or run `git submodule update --init --recursive` after a plain clone. Without this, `fisherman/` is empty and all build paths fail immediately.

## Prerequisites

- `flatpak` + `org.flatpak.Builder` — for the recommended Flatpak build
- `meson`, `ninja` — for native (non-Flatpak) builds
- Go ≥ 1.22 — for `fisherman` (the install backend, in the submodule)
- Python ≥ 3.10 — for the GUI codebase
- `libadwaita-1-dev`, `gettext`, `desktop-file-utils`, `libgnome-desktop-4-dev`

## Building

### Flatpak (recommended)

```bash
git submodule update --init --recursive   # Required — fisherman is a submodule
flatpak run org.flatpak.Builder --force-clean --user --install _build flatpak/org.bootcinstaller.Installer.json
flatpak run org.bootcinstaller.Installer
```

### Meson (development)

```bash
git submodule update --init --recursive   # Required — fisherman is a submodule
meson setup build
ninja -C build
sudo ninja -C build install
bootc-installer
```

### Dev loop

```bash
./run-dev.sh                               # Rebuild and launch with BOOTC_DEMO=1 (no disk writes)
BOOTC_PREVIEW_SCREEN=confirm ./run-dev.sh  # Jump to a specific screen
```

## Running tests

```bash
pytest tests/unit/ -q                           # Unit tests (no display required)
xvfb-run -a pytest tests/ui/ -q                 # UI tests
python3 -m ruff check bootc_installer/ tests/   # Lint
./QUALIFY_SOFTWARE.sh                           # Full qualification suite
```

CI gate: `--cov-fail-under=51` (the minimum coverage for unit tests).

### PR checks versus the weekly branch sweep

Every PR check runs on GitHub. Path-filtered checks (the screenshots, the
cosmic cargo tests, the niri CI, Validate Flatpak manifests, actionlint) use
the same filter for pull requests as for pushes. The tuna-os cluster
(Pipelines-as-Code, `.tekton/`) keeps only the non-required pilots of the
End to end and Flatpak lanes, which run when a maintainer comments
`/pilot-e2e`, `/pilot-flatpak`, `/pilot-flatpak-frontends` or `/pilot-all`
on a PR.

`CI Tests` checks `dev`, not the PR head. It runs on PRs only when
`.github/workflows/nightly.yml` changes. The Sunday 06:00 UTC schedule and
manual runs still check `dev`. Do not require this path-filtered
workflow: GitHub leaves skipped PR workflows pending.

## Branch workflow

- Default branch: **`dev`**
- **Open all PRs against `dev`** — do not target `main`
- Follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages
- PR title format: `feat:`, `fix:`, `docs:`, `chore:`, `ci:`

## Translations

The GNOME frontend's catalogs are `po/<lang>.po`. A translation is contributed
as a pull request that edits one of them. `gettext` shows English for a message
that is untranslated or marked `#, fuzzy`.

```bash
python3 po/update-pot.py --no-merge   # refresh the template from the source
msgmerge --update --backup=none po/<lang>.po po/bootc-installer.pot
# edit po/<lang>.po: fill each empty msgstr; correct each fuzzy one and remove its "fuzzy" flag
msgfmt --check --statistics -o /dev/null po/<lang>.po
pytest tests/unit/test_i18n.py tests/unit/test_frontend_translation_catalogs.py -q
```

- A fuzzy entry is a guess copied from a similar string, and it is often wrong. Read it against the `msgid` before you remove the flag.
- Keep every placeholder as it is. `%s`, `%d` and `{}` must stay in the same order. Named ones (`{name}`, `%(name)s`) may move.
- The other frontends build their French catalogs from `po/fr.po`. After you edit it, run `python3 shared/i18n/catalogs.py fr` and commit the files it changes. The same applies to any other language they come to ship.
- That script keeps a translation that a frontend catalog already has. When you correct an existing French translation, also correct it in the catalogs under `frontends/`.
- For a new language, create the file with `msginit -i po/bootc-installer.pot -l <lang> -o po/<lang>.po` and add the code to `po/LINGUAS`.
- Review is the normal pull request review. Say in the description whether you speak the language or used machine translation, so the reviewer knows what still needs a reader.
- When a catalog is finished, add its code to `FINISHED_LANGUAGES` in `tests/unit/test_i18n.py`.

## Adding images to the catalog

The image catalog lives in [`fisherman/data/images.json`](https://github.com/tuna-os/fisherman/blob/dev/data/images.json). Refer to [the guidebook](https://github.com/tuna-os/installer/blob/dev/docs/guide/customising.md#add-an-image-to-the-default-catalog) for the JSON schema.

> `fisherman/` is a git submodule that points to [`tuna-os/fisherman`](https://github.com/tuna-os/fisherman). Commit and push changes to the catalog **separately** to the fisherman repo, then update the submodule pointer here.

## Architecture overview

| Component | Language | Role |
|---|---|---|
| `fisherman/fisherman/` | Go | Root-level CLI; reads JSON recipe, executes the disk install pipeline |
| `bootc_installer/` | Python | GTK4/Adwaita GUI; collects user choices, writes recipe JSON, drives fisherman |

See [CLAUDE.md](https://github.com/tuna-os/installer/blob/dev/CLAUDE.md) and [AGENTS.md](https://github.com/tuna-os/installer/blob/dev/AGENTS.md) for deeper architecture documentation.

## Code style

- Python: [Ruff](https://docs.astral.sh/ruff/) (`python3 -m ruff check bootc_installer/ tests/`). CI runs it. `ruff.toml` names the rules; see [the developer guide](https://github.com/tuna-os/installer/blob/dev/docs/guide/developing.md#lint-with-ruff).
- Go: `gofmt` + `go vet`
- Commit messages: Conventional Commits

## Security

Report vulnerabilities through a [private vulnerability report on GitHub](https://github.com/tuna-os/bootc-installer/security/advisories/new). Do not open public issues for security bugs.
