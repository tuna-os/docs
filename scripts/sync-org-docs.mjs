#!/usr/bin/env node
// Aggregates READMEs and docs from every active project in the tuna-os
// GitHub org into the Docusaurus site.
//
// Protection rules (which docs/<slug>/ trees the sync must never overwrite,
// and which root docs each repo contributes) live in scripts/sync-org-docs.config.json
// so documentation maintainers can change them without a code PR. This script
// composes source discovery, pure document transforms, reconciliation planning,
// MDX validation, and run reporting.
//
// Usage:
//   node scripts/sync-org-docs.mjs

import {existsSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {
  HTML_ELEMENTS,
  sanitizeHtml,
  fixRelativeLinks,
  onProse,
  frontmatter,
  subFrontmatter,
  isSyncedIndex,
  getStatusBanner,
  readmeIndex,
  slugify,
  docOutputNames,
  transformRepoDocs,
} from './lib/org-doc-transform.mjs';
import {
  cloneRepo,
  discoverRepos,
  readRepoSource,
  ORG,
} from './lib/org-doc-source.mjs';
import {projectLabel} from './lib/docs-nav.mjs';
import {
  isRootDoc,
  filesToRemove,
  planRepoReconciliation,
  readExistingTargetFiles,
  applyRepoPlan,
  findCaseCollisions,
} from './lib/org-doc-reconcile.mjs';
import {
  markUnparseable,
  syncedPagePaths,
  unwrapMdxCodeBlocks,
  rejectExpressions,
  rejectUnlistedElements,
  withFormatMd,
} from './lib/org-doc-mdx.mjs';

// Projects that get their own doc section. Add a slug → label entry to
// give a repo a human-readable name; repos not listed here still get
// picked up. They use their name in src/data/project-nav.mjs, or the raw repo
// name when they are not there either.
const PROJECTS = {
  tunaOS:      {label: 'TunaOS',           icon: '🐟', slug: 'tunaos',          status: 'stable'},
  tacklebox:   {label: 'Tacklebox',        icon: '🧰', slug: 'tacklebox',       status: 'stable'},
  tromso:      {label: 'Tromsø',           icon: '🏔️', slug: 'tromso',           status: 'alpha'},
  // tuna-os/xfce-linux was renamed to tuna-os/brussels. The old docs/xfce-linux/
  // tree was removed; static/_redirects sends its URLs to docs/brussels/.
  brussels:    {label: 'Brussels',         icon: '🖥️', slug: 'brussels',        status: 'alpha'},
  // tuna-os/bootc-installer was renamed to tuna-os/installer. The slug stays
  // 'bootc-installer': the default slug 'installer' would write docs/installer/,
  // whose index has the same route as docs/installer.mdx, and it would leave
  // docs/bootc-installer/ behind with no source.
  installer:   {label: 'TunaOS installer', icon: '💿', slug: 'bootc-installer'},
  // NOTE: 'github-copr' was renamed to 'tunaos-packages'; the listing picks
  // it up under its real name (default slug 'tunaos-packages'). The old
  // docs/copr/ tree was hand-maintained leftovers from before the rename
  // (stale GNOME version, orphaned since sync target moved to
  // docs/tunaos-packages/) and was removed rather than kept in sync.
  Tavern:      {label: 'Tavern',          icon: '🍺', slug: 'tavern',          status: 'stable'},
  // tuna-os/media-writer was renamed to tuna-os/escape-hatch. The slug stays
  // 'media-writer', like the /media-writer landing page, so links keep working
  // and the old tree is not left behind beside a second copy.
  'escape-hatch': {label: 'Escape Hatch', icon: '🛟', slug: 'media-writer', status: 'alpha'},
  'bluefin-cli': {label: 'bluefin-cli',   icon: '⌨️', slug: 'bluefin-cli',      status: 'stable'},
};

// Repos to skip (moved, dead, or internal-only).
const SKIP = new Set([
  'fisherman', 'tuna-installer',  // moved to projectbluefin
  'bootc-builder', 'bootc-isos',  // legacy
  'images', 'packages', 'egg', 'dakota',  // buildstream infra
  'demo-repository', '.github', 'docs',  // boilerplate / this repo
  'first-setup', 'thinkpad-x13s-gnome-build-meta',  // internal
  'tables', 'letters', 'decks',  // archived Python apps, superseded by gtk-office-suite
  'icefish',  // moved into tunaOS (icefish/); see SUBDIR_READMES
  // Forks of third-party projects. Their READMEs describe the upstream project,
  // not anything TunaOS documents; static/_redirects sends the old URLs to GitHub.
  'iced', 'libcosmic', 'PaperWM', 'rdocx', 'rust-atomicwrites', 'gnome-online-accounts', 'valent',
]);

// The sync config. Loaded once at startup from scripts/sync-org-docs.config.json, next
// to this script. Keeping it in a file (not a code comment) is the whole point
// of this change: documentation maintainers edit protection rules there without
// a code PR, and the file is auditable — every protected repo lists its slug,
// why it is protected, and the date it was protected.
const SYNC_CONFIG_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  'sync-org-docs.config.json',
);

function loadSyncConfig() {
  let raw;
  try {
    raw = readFileSync(SYNC_CONFIG_PATH, 'utf8');
  } catch (e) {
    throw new Error(
      `sync-org-docs: could not read ${SYNC_CONFIG_PATH}: ${e.message}. ` +
        'Refusing to sync — hand-authored protection is empty.',
    );
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new Error(
      `sync-org-docs: ${SYNC_CONFIG_PATH} is not valid JSON: ${e.message}. ` +
        'Refusing to sync — hand-authored protection is empty.',
    );
  }
}

const SYNC_CONFIG = loadSyncConfig();

// Per-repo filter, keyed by repo name: only sync these root doc files.
// A repo with no entry syncs the default ROOT_DOC_NAMES. Kept in the sync
// config next to the other sync rules.
const ROOT_DOC_FILTER = SYNC_CONFIG.sync_filters || {};

// The slugs the sync MUST protect. This is the fail-closed guard: the write path
// is unconditional (writeFileSync, no comparison, no prompt) and paginating the
// org listing reaches every repo, so the first paginated run would replace every
// protected page with its upstream README and drop the site-specific content.
// If the config is missing, empty, or drops a slug, the sync throws and aborts
// rather than silently overwriting a page that used to be protected.
const HAND_AUTHORED_EXPECTED = new Set([
  'mariner',
  'gtk-office-suite',
  'mandelbrot',
  'remora',
  'dakota',
  'blueshell',
  'ghostty',
  'tuna-mail',
]);

function loadProtectedRepos(config = SYNC_CONFIG) {
  const protectedRepos = Array.isArray(config.protected_repos)
    ? config.protected_repos
    : [];
  if (protectedRepos.length === 0) {
    throw new Error(
      'sync-org-docs: scripts/sync-org-docs.config.json has no protected_repos. ' +
        'Refusing to sync — hand-authored protection is empty.',
    );
  }
  const slugs = new Set(protectedRepos.map((entry) => entry.slug));
  const missing = [...HAND_AUTHORED_EXPECTED].filter((slug) => !slugs.has(slug));
  if (missing.length) {
    throw new Error(
      `sync-org-docs: protected_repos is missing ${missing.join(', ')}. ` +
        'Refusing to sync — protection set is incomplete.',
    );
  }
  return new Set(slugs);
}

const HAND_AUTHORED = loadProtectedRepos();

// Repos whose docs/ folder should NOT be synced (too noisy / internal).
const SKIP_DOCS_DIR = new Set([
  // tunaOS's docs/ holds developer/maintainer references (AGENT_GUIDE.md,
  // CI_SPEC.md, TESTING.md, …) that are deliberately NOT part of the
  // user-facing site (see tuna-os/tunaos docs/README.md). The old
  // DOCS_SUBDIR 'docs/book/src' value silently no-opped after the in-repo
  // mdBook was removed; this makes that intent explicit and protects the
  // hand-authored docs/tunaos/ pages (introduction.md, building.md, …) from
  // being bulk-synced over.
  'tunaOS',
]);

// Per-repo subdirectory to sync instead of docs/ (for repos with nested doc structure).
const DOCS_SUBDIR = {};

// A project that lives in a subdirectory of another repo: its README becomes
// docs/<slug>/index.md, taken from the clone that repo already gets.
// Icefish moved into tunaOS (tuna-os/tunaOS#5358).
const SUBDIR_READMES = {
  tunaOS: [{dir: 'icefish', slug: 'icefish', label: 'icefish'}],
  // The old repositories of both tools are archived.
  'escape-hatch': [
    {dir: 'bootc-migrate', slug: 'bootc-migrate', label: 'bootc-migrate'},
    {dir: 'macos', slug: 'bootsahi', label: 'Bootsahi'},
  ],
};

const DOCS_DIR = 'docs';

// Every page this run wrote, for markUnparseable.
const WRITTEN = [];

async function main({
  discover = discoverRepos, clone = cloneRepo,
  docsDir: destination = DOCS_DIR, provenancePath = 'src/data/synced-docs.json',
  now = () => new Date().toISOString(),
} = {}) {
  const provenance = existsSync(provenancePath)
    ? JSON.parse(readFileSync(provenancePath, 'utf8')) : {};
  // Only the sync writes this snapshot; site builds consume it unchanged.
  const saveProvenance = () => writeFileSync(provenancePath, JSON.stringify(provenance, null, 2) + '\n');
  // Discover repos from the org.
  const {listed, publicRepos, fatal, warnings, attempts} = discover();

  console.log(
    `🔎 ${listed.length} repos listed in ${ORG}` +
    (publicRepos === null
      ? ' (org repo count unavailable — cross-check skipped)'
      : ` (org reports ${publicRepos} public)`) +
    (attempts > 1 ? ` (attempt ${attempts}/2)` : ''),
  );
  for (const w of warnings) console.warn(`⚠️  suspicious repo listing: ${w}`);
  for (const f of fatal) console.error(`✗ ${f}`);
  if (fatal.length) process.exit(1);

  // A slug in HAND_AUTHORED that matches nothing on disk protects nothing, and
  // does it quietly — the same shape of bug as the truncation above.
  for (const slug of HAND_AUTHORED) {
    if (!existsSync(join(destination, slug))) {
      console.warn(`⚠️  HAND_AUTHORED lists '${slug}', but docs/${slug}/ does not exist`);
    }
  }

  const skipped = listed.filter((n) => SKIP.has(n));
  const repos = listed.filter((n) => !SKIP.has(n));
  let synced = 0;
  let protectedDirs = 0;
  let removed = 0;
  let refusedRemovals = 0;
  const failures = [];

  for (const repo of repos) {
    const meta = PROJECTS[repo] || {label: projectLabel(slugify(repo)) || repo, icon: '📄', slug: slugify(repo)};
    const slug = meta.slug || slugify(repo);

    if (HAND_AUTHORED.has(slug)) {
      protectedDirs++;
      console.log(`\n🖐 ${repo} → docs/${slug}/ is hand-authored — left alone`);
      continue;
    }

    console.log(`\n📥 ${repo} → docs/${slug}/`);

    let dir;
    let branch;
    let revision;
    let fetchedAt;
    try {
      ({dir, branch, revision} = clone(repo));
      if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error('Source revision is missing or invalid');
      fetchedAt = now();

      const rootFilter = ROOT_DOC_FILTER[repo] || null;
      const skipDocsDir = SKIP_DOCS_DIR.has(repo);
      const docsSubdir = DOCS_SUBDIR[repo] || 'docs';

      const sourceSnapshot = readRepoSource(dir, {
        rootFilter,
        skipDocsDir,
        docsSubdir,
        subdirReadmes: SUBDIR_READMES[repo] || [],
      });

      const {desiredFiles, subdirWrites} = await transformRepoDocs(sourceSnapshot, {
        repo,
        branch,
        slug,
        label: meta.label,
        status: meta.status || 'unknown',
        docsSubdir,
      });

      const targetDir = join(destination, slug);
      const existingFiles = readExistingTargetFiles(targetDir);
      const plan = planRepoReconciliation({
        slug,
        desiredFiles,
        subdirWrites,
        existingFiles,
        readIndexContent: () => {
          const indexPath = join(targetDir, 'index.md');
          return existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : null;
        },
        skipDocsDir,
        rootFilter,
      });

      const {writtenPaths} = applyRepoPlan(destination, plan);
      WRITTEN.push(...writtenPaths);

      for (const entry of plan.writes) console.log(`  ✓ ${entry.logLabel}`);
      for (const entry of plan.subdirWrites) console.log(`  ✓ ${entry.logLabel}`);
      for (const file of plan.deletions) {
        removed++;
        console.log(`  ✗ removed (no longer upstream): ${file}`);
      }
      for (const file of plan.conflicts) {
        refusedRemovals++;
        console.warn(
          `  ⚠️  ${file} looks hand-written and is no longer upstream — ` +
          'left in place. Add its slug to protected_repos in ' +
          'scripts/sync-org-docs.config.json if it should stay ' +
          'permanently, or delete it by hand if it should go.',
        );
      }

      provenance[repo] = {revision, lastSuccessfulFetch: fetchedAt, status: 'ok', pages: plan.pages};
      saveProvenance();
      synced++;
    } catch (e) {
      if (provenance[repo]) {
        provenance[repo].status = 'stale';
        provenance[repo].error = 'Source refresh failed';
        saveProvenance();
      }
      failures.push(`${repo}: ${e.message}`);
      console.error(`  ✗ Failed: ${e.message}`);
    } finally {
      // Each repo is cloned into its own mktemp -d and was never removed, so
      // a full run left ~25 shallow clones behind. On the CI runner that is
      // invisible because the runner is thrown away; run it twice on a
      // workstation with a 2G /tmp and the disk fills.
      if (dir) rmSync(dir, {recursive: true, force: true});
    }
  }

  // Say what the run actually covered. Until now a run that reached a third of
  // the org and a run that reached all of it printed the same thing and exited
  // 0, so partial coverage could only be noticed by spotting an absence.
  console.log(
    `\n📊 ${listed.length} listed · ${skipped.length} in SKIP · ` +
    `${protectedDirs} hand-authored · ${synced} synced · ${failures.length} failed · ` +
    `${removed} removed (no longer upstream) · ${refusedRemovals} refused (looked hand-written)`,
  );
  if (failures.length) {
    for (const f of failures) console.error(`  ✗ ${f}`);
    console.error(
      `✗ ${failures.length} of ${synced + failures.length} attempted repos did not sync. ` +
      'Exiting non-zero: ' +
      'a run that covered part of the org must not report success.',
    );
    throw new Error('Documentation sync failed');
  }

  // Case-collision guard (#154): run after every write, not just the ones
  // this invocation made, so a collision introduced by a hand edit sitting
  // next to synced content is still caught the next time sync runs.
  const collisions = findCaseCollisions(destination);
  if (collisions.length) {
    console.error(`\n✗ ${collisions.length} case-insensitive path collision(s) under ${DOCS_DIR}/:`);
    for (const group of collisions) console.error(`  ✗ ${group.join('  ==  ')}`);
    console.error(
      'These paths are distinct on a case-sensitive filesystem but identical on ' +
      'a case-insensitive one (macOS) and are served as duplicate routes either ' +
      'way. Remove or rename one of each pair.',
    );
    process.exit(1);
  }
}

export {
  loadProtectedRepos,
  main,
  cloneRepo,
  HTML_ELEMENTS,
  sanitizeHtml,
  fixRelativeLinks,
  onProse,
  frontmatter,
  subFrontmatter,
  isSyncedIndex,
  getStatusBanner,
  readmeIndex,
  filesToRemove,
  isRootDoc,
  markUnparseable,
  syncedPagePaths,
  unwrapMdxCodeBlocks,
  rejectExpressions,
  rejectUnlistedElements,
  withFormatMd,
  slugify,
  findCaseCollisions,
  docOutputNames,
  HAND_AUTHORED,
  ROOT_DOC_FILTER,
};

// The command module is imported by tests for orchestration and reconciliation
// helpers; its guarded main() call keeps those imports network-free.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--recheck') {
    await markUnparseable(syncedPagePaths());
  } else {
    await main();
    await markUnparseable(WRITTEN);
  }
}
