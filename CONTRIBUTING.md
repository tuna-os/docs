# Contributing

Thanks for your interest! This project is part of the [TunaOS](https://tunaos.org) ecosystem.

<!-- hive-contribute-plea: donated-compute appeal, keep in sync across repos -->
## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## Getting Started

### Local Environment Setup

Install Node.js 26, npm, and the
[repository command runner](https://github.com/casey/just).
Check them with `node --version`, `npm --version`, and `just --version`.

**First-time setup:**

```bash
git clone https://github.com/YOUR-USERNAME/docs.git
cd docs
npm ci
```

Fork the repository on GitHub first. Replace `YOUR-USERNAME` with your GitHub name.
`npm ci` installs the versions in the lockfile.

The Flatpak script tests also need Python 3.13 and pytest. In your Python
virtual environment, install the test dependency:

```bash
python3 -m pip install -r .github/scripts/tests/requirements.txt
```

**Local development:**

```bash
just start
```

Open the local address that `just start` prints. The site reloads when you edit a file.

**Before you submit a PR:**

```bash
just preflight
just build
```

`just preflight` checks types, prose, code, install commands, and tests.
`just build` creates the production site in `build/`.

### Opening an Issue

Open an issue before a substantial documentation or site change (new sections,
navigation rework, new components) so maintainers can confirm its scope.
Small fixes (typos, links, single-page updates) do not need pre-approval.

## Naming conventions

Use these names in documentation:

- **TunaOS** for the project and product in prose, including headings and link text.
- **`tuna-os`** for the GitHub organization.
- **`tunaos.org`** for the domain, including its subdomains and URL paths.
- **`tunaos-org`** for the Cloudflare Worker that serves the site.
- **`tuna-os#123`** for issue citations in the main OS repository. Link the
  label to the full issue URL, for example
  [tuna-os#1175](https://github.com/tuna-os/tunaOS/issues/1175).
  An organization has no issue tracker of its own, so this label needs an
  explicit link. Use `#123` for this repository's issues and a linked
  `repo#123` label for other repositories.

Keep literal identifiers as defined by their source: repository paths such as
`tuna-os/tunaOS`, commands, filenames, service names, image references, and
Matrix room addresses. For example, `tunaos-countme` is a service name;
TunaOS is the product name. Apply prose fixes to copied project pages in their
source repository, as described below.

## Content Ownership

This repository owns the pages at the top level of `docs/` and in `blog/`.
For example, edit `docs/architecture.md` in this repository.
Site code in `src/` and navigation in `docusaurus.config.js` also live here.

Each day, [`sync-org-docs.yml`](/.github/workflows/sync-org-docs.yml)
copies pages from projects into many `docs/<project>/` directories.
It runs at 06:00 UTC and opens a PR for changes. A merge of that PR can
replace edits made directly to copied pages. To fix a copied page, edit its
source repository and wait for the sync PR to merge.

The sync creates each project's `index.md` from its source `README.md`.
Other files can come from the source root or its `docs/` directory.
For example, `docs/bluefin-cli/index.md` comes from the bluefin-cli README.
Look at the sync script and the source repository to confirm a file's owner.

Some project directories also contain pages written here. For example,
this repository owns `docs/tunaos/introduction.md`, while the sync copies
that directory's `index.md` from its source. See [`AGENTS.md`](./AGENTS.md) for
the sync rules and more detail about these mixed directories.

### Vendored Flatpak index script

`.github/scripts/update-index.py` is a vendored copy of the canonical script
in [`tuna-os/flatpak-index`](https://github.com/tuna-os/flatpak-index).
Do not edit the copy here. Make changes in the source repository instead.
The two copies have drifted before, and no check confirms that they match.
For fixes that must apply to both copies, open an issue in
[`tuna-os/flatpak-index`](https://github.com/tuna-os/flatpak-index/issues).

## Validation

Install the Markdown linter at the version that CI uses:

```bash
npm install --global markdownlint-cli@0.49.1
```

CI compares the number of findings with `.markdownlint-budget`. A different
release can add rules and change that number. `just lint` shows the findings
but does not fail on them, so compare the count with the budget yourself.

The count does not include the `docs/<slug>/` trees that the org sync writes.
Their text comes from other repositories, and the next sync replaces a fix
that you make here. `scripts/synced-trees.mjs` lists these trees. The STE
check skips the same trees.

Run all local pre-submission checks:

```bash
just preflight
```

This command type-checks the site, checks Markdown and JavaScript, and enforces the
prose budget for Simplified Technical English. It also tests documentation
scripts and frontend data. Run `npm run test:unit` for the Vitest data-layer
tests under `src/`. Also run `just build` when the change can affect the generated site.

`just test-python` runs only the Flatpak Python tests. These tests use local
fixtures and mocks; they do not need Flatpak, a display server, or credentials.

Use `just --list` to see individual setup, preview, build, and validation
recipes.

### Simplified Technical English (STE)

STE is a set of rules for clear technical English. It favors common words,
short sentences, and active voice. These rules help readers whose first
language is not English and readers who use assistive technology.
TunaOS checks prose to keep its documentation clear and easy to follow.

If the STE check fails, run:

```bash
just ste
```

This prints counts per file and fails when the total exceeds
[`.ste-budget`](./.ste-budget). To see details with the file, line,
rule number, and text, run the cached linter after `just ste`:

```bash
node "${XDG_CACHE_HOME:-$HOME/.cache}/tuna-os/ste-lint/ste-lint.mjs"
```

Read the rule and revise the affected prose. Split long sentences, choose
simple words, and say who does the action. For example, replace
`The system will be updated` with `We will update the system`.
Run `just ste` again to check the total. The shared
[STE linter and rules](https://github.com/tuna-os/.github/tree/main/.github/actions/ste-lint)
live in `tuna-os/.github`. Fix findings in synced pages in their source
repository; see [Content Ownership](#content-ownership).

### Markdown lint findings

Markdown lint checks the format, such as heading levels, spaces around lists,
and code fences. Its output includes a file, line, rule ID (such as `MD032`),
and a message. Use those details to fix the affected Markdown.
The rules and exclusions live in [`.markdownlint.yaml`](./.markdownlint.yaml).

`just lint` reports Markdown findings but continues after them. CI counts
findings and fails when the total exceeds
[`.markdownlint-budget`](./.markdownlint-budget). A successful local
`just preflight` therefore does not guarantee a pass in CI for Markdown.
To see findings with the same version and file selection as CI, run:

```bash
markdownlint 'docs/**/*.md' '*.md' --ignore docs/docs/tacklebox
```

This command exits with a failure if it finds any violations, including
existing ones within the budget. To compare the total with the CI budget:

```bash
markdownlint 'docs/**/*.md' '*.md' --ignore docs/docs/tacklebox > /tmp/tunaos-markdownlint.out 2>&1
# Continue here even if markdownlint exits with a failure.
grep -c ' error ' /tmp/tunaos-markdownlint.out
cat .markdownlint-budget
```

Review the output file and fix findings from your changes before you submit.

### Budgets only decrease

Both budgets are ratchets: they allow existing findings so cleanup can happen
in small steps, while CI rejects totals above the limit. Read the budget
files for the current limits. Do not raise either budget to make a PR pass.
When you remove a batch of findings, lower the matching budget to the new
total so later changes cannot add them back. Fix new findings even if the
total still fits within the budget.
### Script layout

Put unit tests that import and assert on production modules in
`scripts/__tests__/*.test.mjs`. Run them with `just test`. Put standalone
repository checks in `scripts/checks/*.mjs` and run them with `just checks`.
Both CI and `just lint` check syntax in both directories, including tests;
`node --check` parses files without import resolution or execution.
`just preflight` runs both groups.

### Additional validation before submission

These checks open the built site in a Playwright browser. `npm ci` does not
download that browser. Install it one time, with the same command as CI:

```bash
npx playwright install --with-deps chromium
```

On Linux, `--with-deps` also installs the system libraries for the browser,
and it asks for `sudo`. Without these libraries, the browser does not start.

Run `npm run build` first, then run these checks before you submit:

- **Accessibility:** `npm run a11y` audits the built site with axe-core (WCAG 2.2 A/AA) and must pass with zero violations.
- **Metrics:** `npm run test:metrics` validates the adoption metrics page with browser automation. Useful for changes that affect `/metrics`.
- **Build health:** `npm run test:build-health` validates the `/build-health` page with browser automation. Useful for changes that affect `/build-health`.

## Synchronized Project Documentation

The daily sync of documentation generates many `docs/<project>/` trees from
their source repositories. Fix documentation for a generated project in its
source repository. The next sync overwrites direct changes here. The generated
index page at the start of a project tree identifies the source repository.

See the [documentation sync guide](./docs/sync-org-docs-guide.md) for details
about discovery, changes to links, failure diagnosis, and pipeline maintenance.

## Adding a Variant Page

TunaOS provides multiple operating system variants (such as Albacore, Yellowfin,
Bonito, and Gurnard). Follow these steps to add documentation for a new variant:

### 1. File Location and Frontmatter

Variant reference pages live at the top level of `docs/`:

- Path: `docs/<variant>.md` (for example, `docs/yellowfin.md`).
- Frontmatter must include `sidebar_position`:

```markdown
---
sidebar_position: 11
---

# VariantName (Base Distribution)
```

Next, add your variant page to `sidebars.ts` under the **Variants** category in
`tutorialSidebar`:

- If the variants page (`src/pages/variants.tsx`) shows a card for the variant, add a link item to that card: `{type: 'link', label: 'VariantName — Base', href: '/variants#<variant>'}`.
- Add the variant ID to `VARIANT_DOC_IDS` in `src/pages/variants.tsx` so its card shows a **Full docs** button.
- Add a doc item to `tutorialSidebar` under `Variants` -> `Reference docs`: `{type: 'doc', id: '<variant>', label: 'VariantName — Base'}`.

### 2. Standard Page Structure

A standard variant page includes the following sections:

1. **Header and Overview:** A link to the start page or quick-start guide.
2. **Metadata:** Upstream base name and link (for example, AlmaLinux, Fedora, or Ubuntu).
3. **Features:** Key capabilities (for example, integrated Homebrew, desktop environment, kernel options).
4. **Downloads:**
   - Container image references on GitHub Packages (`ghcr.io/tuna-os/<variant>:<tag>`).
   - Links to live ISO files at `https://download.tunaos.org/live-isos/<variant>-<flavor>-latest.iso`.
5. **Installation:**
   - Image pull command with `podman pull ghcr.io/tuna-os/<variant>:latest`.
   - Local ISO build steps using `just build-iso <variant>` in the `tuna-os/tunaOS` repository.
6. **Community Support and Help:** Links to TunaOS Matrix chat and upstream forums.

### 3. Download Index and ISO Links

The download catalog on `/download` reads metadata from `static/iso-index.json`.

- The Cloudflare R2 bucket (`download.tunaos.org`) stores all published ISOs.
- `scripts/build-iso-index.mjs` transforms the object list into structured categories.
- Ensure your ISO file uses the standard name pattern (`<variant>-<flavor>-latest.iso`) so `detectArch()` in `scripts/lib/iso-index.mjs` detects the architecture correctly.

### 4. Checklist for Pull Requests

Before you submit a pull request with a new variant page:

- [ ] The file exists at `docs/<variant>.md`.
- [ ] You added the sidebar entry to `sidebars.ts` under `Reference docs`.
- [ ] You added the variant to `docs/choosing-a-variant.md` in the table and decision paths.
- [ ] All internal links resolve without 404 errors.
- [ ] Preflight checks pass: run `just preflight`.
- [ ] The production build succeeds: run `just build`.

## Pull Requests

- Keep PRs focused — one change per PR.
- Include the commands you ran in the PR description.
- Do not commit `build/`, dependency directories, or local preview output.
- Update navigation and cross-references when you add, move, or remove a page.

## Blog Posts

- Blog posts live in `blog/` with a `YYYY-MM-DD-<slug>.md` filename.
- Each post's `slug:` must be unique across `blog/`.
- A duplicate slug shadows the other post at the same URL and breaks canonical links.
- If you rewrite a post, reuse the existing file (update it in place).
- Do not add a second file with the same slug.
- **Publish before you merge.** A post is visible on tunaos.org/blog only when its frontmatter has no `draft: true`. Posts merge to `main` and publish at once when `draft` is `false` or absent. The `date` field does not gate visibility, so a future `date` never delays a post. Keep `draft: true` with a future `date` (for example, `date: 2026-12-25`) to hide the post. Flip the flag to `draft: false` when you want it live.
- After you edit a post, run `just preflight` and `just build`. These checks
  include blog content in the prose budget and production build.

## Questions?

- [TunaOS Documentation](https://tunaos.org)
- [GitHub Issues for the docs site](https://github.com/tuna-os/docs/issues)
- For general TunaOS questions, see [TunaOS Issues](https://github.com/tuna-os/tunaOS/issues)

## Flatpak icon artifacts

After a publisher updates `static/flatpak/index/static`, run
`npm run generate:flatpak`. This is the only step that writes remote icon
metadata and the PNG files in `static/flatpak/icons/`. Commit both together.
The Flatpak publish workflow runs the same producer before it stages files.

`npm run check:flatpak`, the site build, and the sanity workflow check these
artifacts and do not write to them. A stale artifact fails the check and names the
generation command. The producer removes PNG files for entries no longer in
the index. The producer warns if an icon label is absent or invalid. The remote sanity
check reports missing remote icons.
