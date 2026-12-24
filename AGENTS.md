# AGENTS.md — agent guide for tuna-os/docs

The **TunaOS website** (<https://tunaos.org>) — Docusaurus, served by the
`tunaos-org` Cloudflare Worker. It is also the repo that **serves the Flatpak
remote** and the ISO index.

Human docs: [`README.md`](README.md) (deployment),
[`CONTRIBUTING.md`](CONTRIBUTING.md) (`just preflight` and the validation
list), [`ROADMAP.md`](ROADMAP.md).

Follow the [naming conventions](CONTRIBUTING.md#naming-conventions): use
TunaOS in prose and preserve literal repository and infrastructure identifiers.

## Most of `docs/` is generated — fix it upstream

`sync-org-docs.yml` runs daily (`0 6 * * *`) and pulls READMEs and docs from
every active repo in the org into `docs/<slug>/`, opening a PR when anything
changed. New repos with a README are picked up automatically; there is no
per-project config here.

So editing a page under a repo-slug directory is undone by the next sync. The
fix belongs in the source repository. The Markdown Lint budget skips those
trees for the same reason, and decides which they are from the sync's own
index-page template rather than guessing from a file's links (#102).

The Markdown Lint job has no site dependencies. Keep the sync's ownership
exports importable without `node_modules`; load rendering packages only when
needed.

### Navigation

The docs have three sidebars, one per reader: use TunaOS (`tutorialSidebar`),
use another project (`projectsSidebar`), and work on any of it
(`contributeSidebar`). `sidebars.ts` lists the hand-written pages.
`scripts/lib/docs-nav.mjs` builds the project trees from disk, so a synced page
is always reachable. Change `src/data/project-nav.mjs` to move a project to another group,
to put a page for readers first, or to archive a project.

Hand-written pages live at the top level of `docs/` (`architecture.md`,
`choosing-a-variant.md`, …) and in `blog/`.

## This repo serves the Flatpak remote

**Retired (2026-12-09).** TunaOS uses FlatPark only. Nothing updates the
index any more; it stays served, frozen, for old installs, and is not to be
deleted. Do not add apps, publishers or install instructions for it
(`docs/flatpak-remote-operations.md`).

`flatpak remote-add tuna-os https://tunaos.org/flatpak/...` resolves against
`static/flatpak/` here — the index is *built* in
[`tuna-os/flatpak-index`](https://github.com/tuna-os/flatpak-index) and
*published* from this repo. Publishing is therefore a two-repo operation, and
a correct index over there can still be stale in production until it lands
here. `deploy-flatpak.yml` deploys on any push touching `static/flatpak/**`.

`build-flatpaks.yml` updates the index through the shared
`update-flatpak-index` action in `tuna-os/.github`. Do not vendor
`update-index.py` here again.

## What the lint gates actually enforce

```bash
just preflight     # typecheck + lint + tests + checks + test-python + check-install-commands + check-sidebar-coverage
just build         # run this whenever a change can affect the generated site
```

`lint.yml` has six jobs, and it is worth knowing which ones bite:

| Job | Enforces |
| --- | --- |
| `changes` | Nothing by itself — it reads the diff and decides which jobs below run. A job that its `if:` skips reports success |
| `js-syntax` | Yes — `node --check` on every script, runs `scripts/__tests__/*.test.mjs`, `scripts/checks/*.mjs` and the Vitest data tests (`npm run test:unit`), plus `check-install-commands` and `check-sidebar-coverage` |
| `python-tests` | Yes — the Flatpak Python unit tests under `.github/scripts/tests/` (`just test-python`), and the workflow install policy (`scripts/check-job-installs.py --strict`) |
| `markdown-lint` | Against `.markdownlint-budget`, with `markdownlint-cli` pinned in the workflow. Synced `docs/<slug>/` trees (`scripts/synced-trees.mjs`) are not counted. `just lint` prints the same findings but does not compare them to the budget |
| `link-check` | Yes — broken internal `.md` links fail the job |
| `pinned-source` | The build-health source pin and the schemas copied from tuna-os/tunaOS. Runs only when those inputs change, and is not a required check |

The budget is a ratchet: a gate that fails on day one gets disabled on day
two, so the number only ever goes down. Lower it when a batch of cleanup
lands; never raise it to make a PR pass.

`.markdownlint-budget` is in the `changes` job's path list on purpose — a
change to the number a job is measured against must trigger that job.

## Deployment is automatic and this is production

A push to `main` triggers Cloudflare Workers Builds, which builds and
publishes. `workers-build.yml` runs the same Docusaurus and Workers build on
pull requests, so a deploy failure shows up before it reaches production —
that PR job is the only thing standing between a merge and the live site.

## Keep the site in step with the program

This site shows facts that come from tuna-os/tunaOS: status, cells, variants,
flavors, package lists and installer pages. The canonical agent rules are in
[AGENTS.md of tunaOS](https://github.com/tuna-os/tunaOS/blob/main/AGENTS.md).
Read them first. This section covers the site side.

A change that alters one of those facts is not done until this site says so.
Update the site in the same step as the change. Or open a linked PR here at
once and name it in the first PR. Do not wait for someone to ask.

| Fact | Where it lives here |
| --- | --- |
| Front-page grid "one experience, many bases" | `src/data/experience.ts`. Move `AS_OF` with every change. |
| The seven-stage standard and the status of each base and desktop | `docs/validation.mdx` |
| Status block of one variant | The "Installer test status" section of `docs/<variant>.md` (for example `docs/bonito.md`). It links to the grid in `docs/validation.mdx`. Do not copy cell states into it. |
| Siblings (Ohio, Tromsø, Brussels, Athens) | `docs/siblings.md` |
| Install guide, its pictures and its credits | `docs/install-guide/`, `static/img/guide/`, `docs/install-guide/credits.mdx` |
| Pictures list of the guide | `src/data/guide-images.ts`. It is generated. Do not edit it by hand. |
| Pages under `docs/<slug>/` of another repository | Generated by the sync. Fix them in the source repository. |

If you cannot find a page, run `git grep` for the cell id, the variant name or
the old value. Fix every hit.

### Pictures

When a screen changes, take the guide pictures again from the e2e run and
replace the old files. This holds for the installer frontends, the desktops,
first boot, Media Writer and TunaOS System. Open each new picture and look at
it first. Never leave a picture that shows an old screen or the wrong thing.
Each picture shows the run id in its caption.

## Install guide rules

`docs/install-guide/` is for people who have never used a terminal. Keep to
these rules on every page:

- **Plain words.** Write for a reader who is about 12 years old. Use short sentences.
- **No terminal.** No terminal command and no terminal word anywhere in the
  guide. `scripts/checks/check-guide-no-terminal.mjs` enforces this, and
  `just preflight` runs it. Put anything that needs a terminal on a page outside
  the guide, marked for experienced users.
- **Calm tone.** Nothing scary. Say what the reader can undo.
- **Every step has a picture.** Each step also has "You should see" and "If
  not" text.
- **Licensed art.** Every logo and icon has a license. List each one on the
  credits page. Add the new one there when you add art.
- **Phone-friendly.** The page works at 390 px width. `npm run a11y` runs axe on
  the guide pages. It must report no violation.
- **App icon.** The fish emoji (Noto Emoji) is the TunaOS app icon.

## Words and voice

The site is written for a person who has never used Linux. These rules
hold for all authored copy: pages, cards, data files, docs.
Straightforward beats clever. If a line sounds like it belongs in an
ad, rewrite it to the plain fact, even if it uses no banned word.

- **The counter-test.** A sentence earns its place with a concrete,
  checkable fact: a name, a number, a step, a limit. If a line could
  describe any OS, rewrite it or cut it.
- **No em dashes in prose.** Where an em dash does a pause or an
  aside, restructure: a full stop and a new sentence, or plain words.
  A colon is fine where it introduces a list or follows a label.
- **Short sentences.** Prefer two short sentences over one long
  comma-chained one. Colons are for lists and labels, not rhythm.
- **Words we do not use.** delve, seamless, robust, leverage, unlock
  (as a metaphor), empower, streamline, cutting-edge, state-of-the-art,
  supercharge, harness, landscape, realm, journey (as a metaphor),
  rock-solid, bleeding-edge, next-gen, polished, elegant, powerful,
  "out of the box", "designed to", "not just X — it is Y", "more than
  just", "ideal for". Say the plain thing instead.
- **No insider jargon unexplained.** bootc, ISO, partition, kernel,
  repository, distro, dual-boot, live USB, flashing: at the first use
  on a page, replace the term with plain words, or add a one-clause
  explanation. The variant pages gloss Rawhide and Sid this way.
- **Adjectives are not evidence.** One adjective with a fact beats
  three without one. Do not stack them in threes.

## Design

The same test as the copy: every flourish must be motivated. If an
element does not communicate state or guide attention, cut it.

- **No eyebrows.** Do not stamp a small label above a heading to say
  what the heading already says. The heading carries the section.
  Monospace is for code, image references and data marks, not for
  decorative labels.
- **No emoji in the interface.** Not in headings, buttons, cards or
  bullets. Use the shared `Icon` set when a mark adds clarity.
- **Badges only for real state.** A badge, pill or dot exists only for
  a state that is non-default and matters to the reader: alpha,
  unproven, a failed run. If a state is normal and perpetual, do not
  badge it. Never animate a badge that is not an in-flight process.
- **No unmotivated motion or gradients.** Flat colour over gradients.
  No ambient animation, no blur backdrops, no decorative background
  blobs. Animation is for a process or a state change.

## Evidence rules

- A stage or a claim counts only with a run id and with pictures that you
  opened. A green run alone is not enough.
- Mark each unproven item as unproven on every public page that names it.
  Use "proven", "unproven" and "not run". Do not soften them.
- A frontend that CI builds from `frontend_ref` is an "unmerged frontend (sha)
  built in tunaOS CI". It is never evidence for a promotion.
- Keep the desktop standard (summarized in `docs/validation.mdx`) and the siblings
  standard in step with `installer-medium/docs/retire-path.md` in tuna-os/tunaOS.
- Do not write a state in `src/data/experience.ts` that no run backs.

## Program rules

The full list is in the AGENTS.md of tunaOS. These apply here too:

- A publish needs the owner's explicit OK for each request. This covers any
  dispatch that pushes images and any Flatpak publish.
- Never bypass a check. Never force-push. Merge through the merge queue.
- Do not touch secrets, environments, Secure Boot keys or package visibility.
- Never post to another organization. Write the draft for the owner.
- Never raise `.markdownlint-budget`.
- A test must not pin the text of a sentence.
- The home of fishermand is tuna-os/installer.

## Working alongside Hive

This repository is worked by Hive, an automated agent fleet that claims
issues labelled `stage/010-actionable` + `approved-direction`. If you are
an agent that is not Hive, feed and unblock that pipeline rather than
running a parallel one. Canonical guidance:
<https://github.com/tuna-os/.github/blob/main/AGENTS.md#working-alongside-hive>

- Don't implement or open a PR covering a `stage/010-actionable` +
  `approved-direction` issue unless James explicitly directs you to;
  skip anything with a live `hive:claim`, `stage/020-claimed`, or
  `stage/030-pr-in-progress`.
- Shape Hive-ready issues (problem, evidence, scope, acceptance
  checklist) instead of writing parallel PRs, and never add
  `approved-direction` to your own filings — that is a human signal.
- An open PR covering an issue locks Hive out of it
  (`stage/040-covered-by-pr`), even if red or abandoned: land promptly
  or close it and release the issue. Resolve review threads promptly.
- Be CI-light: never re-run a full suite to check greenness (cancelled
  ≠ failed), don't push no-op branch updates, batch related changes.
- Label honestly (`epic` is never-claim; `stage/045-needs-decision`
  parks for a maintainer ruling) and don't strip Hive's `stage/*`,
  `agent/*`, or `hive/*` labels.
- Security-sensitive work (auth, crypto, canonicalisation,
  account-recovery, sec-check findings) stays human-gated: shape the
  issue, flag the risk, and stop.
