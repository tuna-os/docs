---
sidebar_position: 2
title: "Contributing"
---

Thank you for your help with the TunaOS Homebrew channel.

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Repository layout

- `Formula/` contains source-built Homebrew formulae.
- `Casks/` contains packaged application casks.
- `scripts/validate-tap.sh` checks every formula and cask. It checks the Ruby
  syntax, the download URLs, and the `sha256` digests. It needs `ruby` to pass
  a file that mentions `version`. With `ruby`, it also refuses `eval`, `send`
  and similar calls (`scripts/check-eval.rb`).
- `tests/test-validate-tap.sh` is the regression suite for the validation
  script.
- `tests/test-auto-qa-tuner.mjs` tests `scripts/auto-qa-tuner.mjs`.
- `tests/mutation-auto-qa-tuner.mjs` checks that those tests fail for each listed
  mutant of the tuner. Update its list when you change a mutated expression.
- `README.md` lists packages that are available now or not yet added.
- `ROADMAP.md` describes admission, ownership, freshness, and validation goals.

Each upstream project owns its own formula and cask releases. Before you
change a version, URL, checksum, or supported platform, check the matching
release in the upstream repository linked from the package definition.

## Local prerequisites

The repository's validation script and tests need:

- Bash
- Ruby, including the `ruby` executable on `PATH`
- Node.js, in a version that has `node --test`, for the tuner tests
- ShellCheck, to lint the shell scripts (CI uses v0.11.0)

Homebrew is also needed for install or package-specific tests, but it is not
required by the syntax validation script.

## Making a change

1. Create a branch from the latest `main`.
2. Update the formula, cask, or documentation.
3. Run the local validation command from the repository root:

   ```sh
   ./scripts/validate-tap.sh
   ```

   If you change `scripts/validate-tap.sh`, also run its regression suite:

   ```sh
   bash tests/test-validate-tap.sh
   ```

   If you change a `.sh` file, also run ShellCheck:

   ```sh
   shellcheck scripts/*.sh tests/*.sh
   ```

   If you change `scripts/auto-qa-tuner.mjs` or its tests, also run the tuner
   tests and the mutation run:

   ```sh
   node --test tests/test-auto-qa-tuner.mjs
   node tests/mutation-auto-qa-tuner.mjs
   ```

4. In the pull request, name the upstream release or issue that motivates
   the change. For a release update, state how you checked the download URL
   and the checksum.

The validation script runs `ruby -c` against every `.rb` file under `Formula/`
and `Casks/`. It also makes sure that each download URL is under
`https://github.com/tuna-os/` and that each download has a 64-character
`sha256` digest. It does not download artifacts or compare a digest with the
downloaded file. To check a download by hand, run this command in a directory
that holds the release checksums file. Replace `<url>`, `<asset>` and
`<checksums-file>` with the release values:

```sh
curl -sSfL -o <asset> <url> && grep ' <asset>$' <checksums-file> | sha256sum -c -
```

The command prints `<asset>: OK` when the digest matches.

The script also checks each formula that GoReleaser generates. The header of
such a file says `DO NOT EDIT`. Renovate must not change such a formula, so
`renovate.json` must have a `packageRules` entry for the file, with
`"enabled": false`. Do not add other `match*` or `exclude*` keys to this
entry, and do not enable the file again in a later entry. Keep `renovate.json`
as plain JSON, with no comments. If you add a generated formula, add this entry
in the same pull request.

CI (`.github/workflows/ci.yml`) has a `Validate formulas and casks` job
(`validate-tap`). It checks that `ruby` is available, runs the regression suite,
installs ShellCheck and lints the shell scripts, runs the tuner tests and the
mutation run, and then runs the validation script. CI also runs `brew audit`, installs `corral-vm` and `bluefin-cli` with
their `brew test` blocks, and installs the `tavern` cask on Linux. The
`brew fetch --os=all --arch=all` step downloads the package for each platform
and compares it with the pinned `sha256` digest. A wrong digest for macOS fails
the check too. CI does not install on macOS. For behaviour that occurs only on
macOS, examine the download URL and the checksum yourself, and say in the pull
request how you did it.

Run the script for documentation-only changes too, when Ruby is available, so
the pull request reports the repository's current validation state.

For a change to Markdown only, CI skips the validation and test jobs in
`ci.yml`. The `Select checks` job examines the changed files. It starts these
jobs only when the change includes `Formula/`, `Casks/`, `scripts/`,
`tests/`, `renovate.json`, `.github/auto-qa-tuning.json` or `ci.yml`. One other check runs:

- The `actions-security` check (`.github/workflows/actions-security.yml`)
  runs on all pull requests. It compares the workflow action pins with
  `.github/workflows/actions.lock` and runs `zizmor` on the workflows. If you
  change an action pin in a workflow, update `actions.lock` in the same pull
  request.
