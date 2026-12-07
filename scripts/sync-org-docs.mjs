#!/usr/bin/env node
// Aggregates READMEs and docs from every active project in the tuna-os
// GitHub org into the Docusaurus site.
//
// Protection rules (which docs/<slug>/ trees the sync must never overwrite,
// and which root docs each repo contributes) live in scripts/sync-org-docs.config.json
// so documentation maintainers can change them without a code PR. This script
// only holds the sync engine.
//
// Usage:
//   node scripts/sync-org-docs.mjs

import {execSync} from 'node:child_process';
import {existsSync, lstatSync, readFileSync, readdirSync, realpathSync, writeFileSync, mkdirSync, rmSync} from 'node:fs';
import {dirname, join, sep} from 'node:path';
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
} from './lib/org-doc-transform.mjs';

// Projects that get their own doc section. Add a slug → label entry to
// give a repo a human-readable name; repos not listed here still get
// picked up but use their raw repo name as the label.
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
};

const ORG = 'tuna-os';
const DOCS_DIR = 'docs';

// GitHub's REST list endpoints page. 100 is the maximum per_page; 30 is the
// default, and therefore the number this script used to stop at.
const PER_PAGE = 100;
const DEFAULT_PAGE_SIZE = 30;
const RETRY_DELAY_MS = 5000;

// Returns {dir, branch, revision}. `git clone` with no --branch checks out the repo's
// actual default branch (dev/master, not always main — see tuna-os/docs#263,
// bootc-installer/changelog-action/kde-build-meta/mariner all use something
// other than main), so read it back from the clone itself instead of
// assuming or making a separate API call.
function cloneRepo(repo) {
  const tmp = execSync('mktemp -d', {encoding: 'utf8'}).trim();
  execSync(`git clone --depth=1 https://github.com/${ORG}/${repo}.git ${tmp}`, {
    stdio: 'pipe',
    timeout: 60_000,
  });
  const branch = execSync('git rev-parse --abbrev-ref HEAD', {
    cwd: tmp,
    encoding: 'utf8',
  }).trim();
  const revision = execSync('git rev-parse HEAD', {cwd: tmp, encoding: 'utf8'}).trim();
  return {dir: tmp, branch, revision};
}

// isSourceFile reports whether `path` is a regular file inside the clone at
// `dir`. A symbolic link in a source repository names a path on the machine
// that runs the sync. Reading through it would copy that file into a page, and
// the page goes into a public pull request.
function isSourceFile(dir, path) {
  try {
    return lstatSync(path).isFile() && realpathSync(path).startsWith(realpathSync(dir) + sep);
  } catch {
    return false;
  }
}

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
}
// filesToRemove reconciles what a repo's sync wrote against what its
// docs/<slug>/ tree already held, so a page deleted upstream is deleted here
// too instead of outliving its source indefinitely (the kde-build-meta case:
// TRACKING-POLICY.md stayed published for weeks after the workflow it
// documented, and the repo itself, were retired).
//
// Takes plain arrays rather than touching the filesystem, so this is testable
// without a real docs/ tree: `existingFiles` is what readdirSync(targetDir)
// found before this run wrote anything, `writtenFiles` is every filename this
// run's three write sites (README, root docs, docs/ folder) actually wrote.
//
// A file present before and not written this run is a candidate for removal
// only if this script can prove it wrote it originally:
//   - index.md is provable via isSyncedIndex — frontmatter()'s front matter
//     is deliberately unlike anything a person types (see the comment above
//     SYNCED_INDEX).
//   - Every other synced filename is provable by construction, not content:
//     this function is only ever called with the targetDir of a repo this
//     run is actively syncing (never a HAND_AUTHORED slug, which `continue`s
//     before reaching this loop at all), and every non-index write in that
//     loop goes through subFrontmatter() — whose front matter shape is
//     deliberately indistinguishable from a hand-written page's (see
//     docs/flatpak/guide.md, cited in the isSyncedIndex tests). So content
//     cannot tell a synced subpage from a hand-added one in the general
//     case — but *which directory this run is allowed to touch* already
//     answers that question for every file this function is asked about,
//     because the caller never asks it about a directory it didn't just
//     finish writing into.
//
// `existingFiles` must already exclude directory entries before it's passed
// in — a synced repo's targetDir can hold a genuine subdirectory this script
// never created (docs/iso-builder/img/ — real, manually maintained), and this
// function has no way to re-check that a name it's given isn't one; the
// caller does that filtering (readdirSync with withFileTypes, keeping only
// isFile() entries) before ever
// calling this.
//
// `couldWrite(file)` says whether this run could have written `file` at all.
// A repo in SKIP_DOCS_DIR has its docs/ folder left alone, so its targetDir
// mixes synced root docs with pages written by hand here (docs/tunaos/
// introduction.md, building.md, …). Those were never this script's to write,
// so they are never candidates — without this, every run deleted them and
// the site build then failed on the sidebar entries that point at them.
function filesToRemove(existingFiles, writtenFiles, readIndexContent, couldWrite = () => true) {
  const written = new Set(writtenFiles);
  const removable = [];
  const refused = [];
  for (const file of existingFiles) {
    if (written.has(file)) continue;
    if (!couldWrite(file)) continue;
    if (file === 'index.md') {
      const content = readIndexContent();
      if (content !== null && isSyncedIndex(content)) {
        removable.push(file);
      } else {
        refused.push(file);
      }
      continue;
    }
    removable.push(file);
  }
  return {removable, refused};
}

// The root files the sync copies besides README.md, when a repo has no
// ROOT_DOC_FILTER entry.
const ROOT_DOC_NAMES = ['ARCHITECTURE', 'CONTRIBUTING', 'ROADMAP', 'TODO', 'SECURITY', 'SPEC'];

// isRootDoc reports whether `file` in a targetDir is one the README or
// root-docs stage writes: index.md, or a root doc the repo's filter allows.
function isRootDoc(file, rootFilter = null) {
  if (file === 'index.md') return true;
  if (rootFilter !== null) return rootFilter.includes(file);
  return /\.(md|rst)$/.test(file) && ROOT_DOC_NAMES.includes(file.replace(/\.(md|rst)$/, ''));
}


// listOrgRepos returns every repo name in the org, across every page.
//
// The call this replaced was `gh api orgs/<org>/repos --jq '.[].name'` with no
// --paginate, so GitHub answered with the default first page — 30 names — and
// the loop below simply never reached the rest (#103). Nothing failed and
// nothing was logged: a short list is indistinguishable from a small org,
// which is the whole reason it went unnoticed.
//
// Two properties of `gh --paginate --jq` decide how this is written:
//
//   * gh applies the jq filter to each page separately and concatenates the
//     results — it does not build one document out of the pages. So the filter
//     has to be a per-page filter. `.[].name` is one, and yields one name per
//     line across every page. A whole-document filter (`length`, `map(...)`,
//     `.[0]`) would answer once per page and look like it had worked.
//   * a repo can appear twice if the org list shifts between page requests, so
//     the names are de-duplicated rather than trusted to be unique.
//
// Returns {names, archived}: `names` is the de-duplicated list of active
// (non-archived) repos — what downstream actually syncs — and `archived` is
// the count of archived repos in the same listing, kept so the truncation
// cross-check can compare the *full* listing (active + archived) against
// org.public_repos, which includes archived public repos. Counting only the
// active names made a completed listing look truncated the first time twenty
// repos were archived at once: 57 public repos became 37 active + 20 archived
// and the guard read 37 < 57 as a --paginate regression (#278).
function listOrgRepos(exec = execSync) {
  // The archived flag rides along on each line (name<TAB>archived) so the
  // listing needs only one gh call; archived/read-only repos are still
  // dropped from `names` before anything downstream sees them. Without that
  // an archived repo's stale README/docs keep re-landing on the live site on
  // every sync run — SKIP only removes repos by name, so an archive after the
  // fact (rather than a rename or a move) was invisible here (#154).
  const out = exec(
    `gh api "orgs/${ORG}/repos?per_page=${PER_PAGE}" --paginate --jq ` +
      `'.[] | "\\(.name)\\t\\(.archived)"'`,
    {encoding: 'utf8'},
  );
  const names = new Set();
  let archived = 0;
  for (const line of String(out).split('\n')) {
    const [name, flag] = line.split('\t');
    if (!name || !name.trim()) continue;
    if (flag === 'true') {
      archived += 1;
      continue; // archived repos are counted but never synced (#154)
    }
    names.add(name.trim());
  }
  return {names: [...names], archived};
}

// orgPublicRepoCount reads how many public repos the org says it has.
//
// This is a second, independent source of truth for "how long should the
// listing be". Any token can see every public repo of a public org, so a
// listing shorter than this number was cut short — that is a fact about the
// listing, not a heuristic. Returns null when the count cannot be read, so a
// missing cross-check degrades to the weaker signals below instead of failing
// the sync.
function orgPublicRepoCount(exec = execSync) {
  try {
    const n = Number(
      String(exec(`gh api orgs/${ORG} --jq '.public_repos'`, {encoding: 'utf8'})).trim(),
    );
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

// checkListing looks for the fingerprints of a truncated repo listing.
//
// Paginating the call fixes today's truncation. It does not make tomorrow's
// visible: the failure mode of #103 is that the wrong answer is a well-formed
// shorter list, so the only defence is to state out loud what a plausible
// answer looks like and complain when the listing is not one.
//
// `count` is the raw listing length (active + archived), before SKIP is
// applied — SKIP removes repos that do exist, so filtering first would mask
// a real shortfall. `archived` is how many of those repos are archived:
// org.public_repos counts archived public repos too, so an active-only count
// under-reports a complete listing (#278).
function checkListing(count, publicRepos = null, perPage = PER_PAGE, archived = 0) {
  const fatal = [];
  const warnings = [];

  if (count === 0) {
    fatal.push(
      `the ${ORG} repo listing came back empty. An empty org is not a real ` +
      'answer here, so treat this as a failed listing rather than as nothing to do.',
    );
  }
  if (publicRepos !== null && count < publicRepos) {
    fatal.push(
      `the listing holds ${count} repos (${archived} archived, so ${count - archived} active) ` +
      `but ${ORG} reports ${publicRepos} public ` +
      'repos, and every token can see every public repo of a public org. The ' +
      'listing is truncated — check that --paginate survived on the gh api call.',
    );
  }
  if (archived > 0 && publicRepos !== null && count >= publicRepos) {
    warnings.push(
      `${archived} repos are archived and excluded from the sync; the listing is ` +
      `complete (${count} repos total, org reports ${publicRepos} public).`,
    );
  }
  if (count > 0 && count === DEFAULT_PAGE_SIZE) {
    warnings.push(
      `exactly ${DEFAULT_PAGE_SIZE} repos — GitHub's default page size, and the ` +
      'exact signature of the bug in #103. Verify this is a coincidence.',
    );
  } else if (count > 0 && count % perPage === 0) {
    warnings.push(
      `exactly ${count} repos, a whole multiple of the ${perPage}-per-page size. ` +
      'That is what a listing that stopped at a page boundary looks like.',
    );
  }
  return {fatal, warnings};
}

// findCaseCollisions walks rootDir recursively and returns groups of file
// paths (relative to rootDir, forward-slash separated) that are distinct but
// become identical when lowercased.
//
// tacklebox/USER-GUIDE.md (synced) and tacklebox/user-guide.md (hand-authored)
// coexisted in the tree until #153 removed the duplicate by hand. On a
// case-sensitive filesystem (every CI runner, every Linux dev machine) that
// is two files and nothing complains. On a case-insensitive one (macOS,
// default-configured) it is one file silently overwriting the other on
// checkout, and Docusaurus would serve the two source paths as duplicate
// routes even where the filesystem itself tolerates it. A future sync run
// can recreate this class of bug the same way the first one happened, so
// this is a standing guard, not a one-off cleanup.
// discoverRepos lists org repos and cross-checks the count, retrying once
// before treating a fatal truncation as real. checkListing's job is to catch
// a permanent regression (#103: --paginate silently dropped from the gh api
// call) but a short listing can also come from something that clears itself
// on the next call — GitHub secondary-rate-limiting the account mid-
// pagination is the one that actually hit this script (#242: 37/57 repos,
// no --paginate regression in sight). A single retry absorbs that without
// masking a real regression: a structural bug produces the same short
// listing on both attempts and still fails after the retry.
function discoverRepos(exec = execSync, sleep = sleepSync) {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const {names, archived} = listOrgRepos(exec);
    const publicRepos = orgPublicRepoCount(exec);
    const {fatal, warnings} = checkListing(
      names.length + archived,
      publicRepos,
      PER_PAGE,
      archived,
    );
    if (!fatal.length || attempt === 2) {
      return {listed: names, archived, publicRepos, fatal, warnings, attempts: attempt};
    }
    console.warn(
      `⚠️  repo listing looked truncated on attempt ${attempt} ` +
      `(${names.length + archived} repos) — retrying once in case this is transient ` +
      '(e.g. secondary rate limiting mid-pagination) rather than a real ' +
      '--paginate regression.',
    );
    sleep(RETRY_DELAY_MS);
  }
  /* istanbul ignore next -- loop above always returns by attempt 2 */
  return undefined;
}

// Synchronous sleep so main() (all execSync, no async) can back off between
// discovery attempts without a rewrite to async/await. Atomics.wait blocks
// the event loop on purpose — there is nothing else for this script to do
// while it waits.
function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function findCaseCollisions(rootDir) {
  const byLower = new Map();
  const walk = (dir, prefix) => {
    for (const entry of readdirSync(dir, {withFileTypes: true})) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(join(dir, entry.name), rel);
        continue;
      }
      const lower = rel.toLowerCase();
      if (!byLower.has(lower)) byLower.set(lower, []);
      byLower.get(lower).push(rel);
    }
  };
  walk(rootDir, '');
  return [...byLower.values()].filter((paths) => paths.length > 1);
}

// Root docs keep their public routes. Flattened docs/ pages receive a prefix
// only when their name would overwrite another import, including index.md.
// Reserve natural names first so a generated prefix cannot steal a later page.
function docOutputNames(rootFiles, docFiles) {
  // Docusaurus maps README.md and index.md to the same directory route.
  const routeKey = name => name.toLowerCase().replace(/^readme\.md$/, 'index.md');
  const used = new Set(['index.md', ...rootFiles].map(routeKey));
  const reserved = new Set([...used, ...docFiles.map(routeKey)]);
  const outputs = new Map();
  for (const file of [...docFiles].sort()) {
    let output = file;
    if (used.has(routeKey(output))) {
      output = `docs-${file}`;
      while (reserved.has(routeKey(output))) output = `docs-${output}`;
    }
    used.add(routeKey(output));
    reserved.add(routeKey(output));
    outputs.set(file, output);
  }
  return outputs;
}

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

  const sidebar = [];
  let globalPos = 100; // start after existing docs

  for (const repo of repos) {
    const meta = PROJECTS[repo] || {label: repo, icon: '📄', slug: slugify(repo)};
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
      const pages = {};
      const targetDir = join(destination, slug);
      mkdirSync(targetDir, {recursive: true});

      // Snapshot what's already there before writing anything, so removal
      // (below) can tell "was here before, not written this run" from "this
      // run just created it". Directories are excluded up front — img/
      // and the like are never something this script
      // wrote and must never be candidates for removal.
      const existingFiles = readdirSync(targetDir, {withFileTypes: true})
        .filter(e => e.isFile())
        .map(e => e.name);
      const writtenFiles = [];

      let localPos = 1;

      // ── README.md → index page ──
      const readmePath = join(dir, 'README.md');
      if (isSourceFile(dir, readmePath)) {
        const content = await readmeIndex(readFileSync(readmePath, 'utf8'), {
          repo, branch, label: meta.label, position: localPos++, slug,
          status: meta.status || 'unknown',
        });
        writeFileSync(join(targetDir, 'index.md'), content);
        WRITTEN.push(join(targetDir, 'index.md'));
        writtenFiles.push('index.md');
        pages[`${slug}/index`] = 'README.md';
        console.log(`  ✓ README.md → index.md`);
      }

      // ── Additional root docs ──
      const rootFilter = ROOT_DOC_FILTER[repo] || null;
      for (const file of readdirSync(dir).sort()) {
        const upper = file.replace(/\.(md|rst)$/, '');
        if (file === 'README.md') continue;
        if (rootFilter !== null) {
          // Use explicit allowlist
          if (!rootFilter.includes(file)) continue;
        } else {
          // Default: only known doc files
          if (!ROOT_DOC_NAMES.includes(upper)) continue;
        }
        if (!isSourceFile(dir, join(dir, file))) continue;
        let content = readFileSync(join(dir, file), 'utf8');
        content = sanitizeHtml(content);
        content = fixRelativeLinks(content, repo, '', branch);
        content = content.replace(/^# .*\n\n?/, '');
        const title = upper.charAt(0) + upper.slice(1).toLowerCase();
        content = subFrontmatter(title, localPos++) + content;
        writeFileSync(join(targetDir, file), content);
        WRITTEN.push(join(targetDir, file));
        writtenFiles.push(file);
        pages[`${slug}/${file.replace(/\.(md|rst)$/, '')}`] = file;
        console.log(`  ✓ ${file}`);
      }

      // ── docs/ folder (recursive) ──
      const docsSubdir = DOCS_SUBDIR[repo] || 'docs';
      const docsDir = join(dir, docsSubdir);
      if (!SKIP_DOCS_DIR.has(repo) && existsSync(docsDir) && readdirSync(docsDir).length > 0) {
        const docFiles = readdirSync(docsDir, {withFileTypes: true})
          .filter(entry => entry.isFile() && entry.name !== 'SUMMARY.md' && /\.(md|rst)$/.test(entry.name))
          .map(entry => entry.name)
          .filter(name => isSourceFile(dir, join(docsDir, name)));
        const outputs = docOutputNames(writtenFiles, docFiles);
        for (const file of docFiles.sort()) {
          const output = outputs.get(file);
          let content = readFileSync(join(docsDir, file), 'utf8');
          content = sanitizeHtml(content);
          content = fixRelativeLinks(content, repo, docsSubdir, branch);
          content = content.replace(/^# .*\n\n?/, '');
          const title = file.replace(/\.(md|rst)$/, '').replace(/[-_]/g, ' ');
          content = subFrontmatter(title, localPos++) + content;
          writeFileSync(join(targetDir, output), content);
          WRITTEN.push(join(targetDir, output));
          writtenFiles.push(output);
          pages[`${slug}/${output.replace(/\.(md|rst)$/, '')}`] = `${docsSubdir}/${file}`;
          console.log(`  ✓ ${docsSubdir}/${file} → ${output}`);
        }
      }

      // ── Subdirectory READMEs (projects that live inside this repo) ──
      for (const sub of SUBDIR_READMES[repo] || []) {
        const subReadme = join(dir, sub.dir, 'README.md');
        if (!isSourceFile(dir, subReadme)) continue;
        const subTarget = join(destination, sub.slug);
        mkdirSync(subTarget, {recursive: true});
        const content = await readmeIndex(readFileSync(subReadme, 'utf8'), {
          repo, branch, label: sub.label, position: 1, slug: sub.slug,
          status: 'unknown', srcDir: sub.dir,
        });
        writeFileSync(join(subTarget, 'index.md'), content);
        WRITTEN.push(join(subTarget, 'index.md'));
        pages[`${sub.slug}/index`] = `${sub.dir}/README.md`;
        console.log(`  ✓ ${sub.dir}/README.md → ${sub.slug}/index.md`);
      }

      // ── Reconcile deletions ──
      // A page removed upstream (kde-build-meta's TRACKING-POLICY.md, deleted
      // alongside the workflow it documented) otherwise stays published here
      // forever: every write above is unconditional, and nothing until now
      // ever looked at what was already in targetDir.
      const {removable, refused} = filesToRemove(
        existingFiles,
        writtenFiles,
        () => {
          const indexPath = join(targetDir, 'index.md');
          return existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : null;
        },
        SKIP_DOCS_DIR.has(repo) ? file => isRootDoc(file, rootFilter) : undefined,
      );
      for (const file of removable) {
        rmSync(join(targetDir, file), {force: true});
        removed++;
        console.log(`  ✗ removed (no longer upstream): ${file}`);
      }
      for (const file of refused) {
        refusedRemovals++;
        console.warn(
          `  ⚠️  ${file} looks hand-written and is no longer upstream — ` +
          'left in place. Add its slug to protected_repos in ' +
          'scripts/sync-org-docs.config.json if it should stay ' +
          'permanently, or delete it by hand if it should go.',
        );
      }

      provenance[repo] = {revision, lastSuccessfulFetch: fetchedAt, status: 'ok', pages};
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

// Every page this run wrote, for markUnparseable.
const WRITTEN = [];

// unwrapMdxCodeBlocks strips the ```mdx-code-block fence wrapper, leaving its
// contents inline — exactly what Docusaurus's own MDX preprocessor does before
// compiling any page (see @docusaurus/mdx-loader preprocessor.js, which calls
// @docusaurus/utils unwrapMdxCodeBlocks). Copied verbatim from
// @docusaurus/utils 3.10.2 lib/markdownUtils.js so the guard below compiles the
// same text the site build will. Only the `mdx-code-block` info-string is
// touched; an ordinary ``` code fence is left intact.
function unwrapMdxCodeBlocks(content) {
  // We only support 3/4 backticks on purpose, should be good enough
  const regexp3 = /(?<begin>^|\r?\n)(?<indentStart>\x20*)```(?<spaces>\x20*)mdx-code-block\r?\n(?<children>.*?)\r?\n(?<indentEnd>\x20*)```(?<end>\r?\n|$)/gs;
  const regexp4 = /(?<begin>^|\r?\n)(?<indentStart>\x20*)````(?<spaces>\x20*)mdx-code-block\r?\n(?<children>.*?)\r?\n(?<indentEnd>\x20*)````(?<end>\r?\n|$)/gs;
  const replacer = (substring, ...args) => {
    const groups = args.at(-1);
    return `${groups.begin}${groups.children}${groups.end}`;
  };
  return content.replaceAll(regexp3, replacer).replaceAll(regexp4, replacer);
}

// markUnparseable compiles each synced page as MDX, the way the site build
// will, and marks one that does not compile `mdx: {format: md}` (Docusaurus's
// per-page front matter, `frontMatter.mdx.format`) so Docusaurus reads
// it as CommonMark instead.
//
// sanitizeHtml handles the shapes of upstream markdown seen so far, but an
// upstream README is free to contain anything GitHub renders, and one page MDX
// cannot parse fails the whole site build: every synced update then waits
// until someone teaches the sanitizer the new shape. As CommonMark the page
// builds. Raw HTML is live in that format, so the page is compiled once more
// as CommonMark with the element allowlist, and one that fails has every `<`
// escaped. The warning names the page so the sanitizer can learn the shape
// later.
//
// The body is run through unwrapMdxCodeBlocks first, because Docusaurus does
// the same before it compiles. Without that, a ```mdx-code-block fence hid its
// contents from this guard — rejectExpressions saw only a fenced code span and
// passed — while the build unwrapped the fence and compiled (and prerendered)
// the JavaScript expression or `import`/`export` inside it. The guard must see
// what the build sees, or an upstream README smuggles executable MDX past it.
async function markUnparseable(paths, compile = null) {
  const mdxCompile = compile ?? (await import('@mdx-js/mdx')).compile;
  const options = compile
    ? {}
    : {remarkPlugins: [...(await buildSyntax()), rejectExpressions, rejectUnlistedElements]};
  let marked = 0;
  for (const path of paths) {
    const content = readFileSync(path, 'utf8');
    const fm = content.match(/^---\n[\s\S]*?\n---\n/);
    if (!fm) continue;
    // A page that is CommonMark already is not exempt. Its front matter says
    // how the build reads it, not that its text was checked as it stands now:
    // a step that rewrites a page after the first pass can change what the
    // parser reads as markup.
    const isMd = /\nmdx:\n  format: md\n/.test(fm[0]);
    const body = unwrapMdxCodeBlocks(content.slice(fm[0].length));
    let reason = 'marked CommonMark';
    if (!isMd) {
      try {
        await mdxCompile(body, options);
        continue;
      } catch (e) {
        reason = `not valid MDX (${String(e.message).split('\n')[0]})`;
      }
    }
    // CommonMark renders raw HTML as it is written, so a page that leaves MDX
    // needs the element check again in the format it will be built in. A page
    // that fails it keeps its text and loses every tag.
    let page = content;
    try {
      await mdxCompile(body, {...options, format: 'md'});
      if (isMd) continue;
    } catch (e) {
      page = fm[0] + content.slice(fm[0].length).replace(/</g, '&lt;');
      reason += `; ${String(e.message).split('\n')[0]}, so every \`<\` is escaped`;
    }
    writeFileSync(path, isMd ? page : withFormatMd(page));
    marked++;
    console.warn(`  ⚠️  ${path} is ${reason}; built as CommonMark`);
  }
  return marked;
}

// buildSyntax returns the syntax extensions the site build parses a page with.
//
// The guard is only as good as its agreement with the build about what is
// code, what is a comment and what is markup. A regular expression that removed
// `<!-- … -->` from the page first did not agree: a comment marker inside a
// code span is code to the parser, so the text between two such spans was
// hidden from the guard and still compiled by the build. Parse with the build's
// own extensions instead, loaded from the loader that builds the site, in the
// order that loader applies them.
async function buildSyntax() {
  const {createRequire} = await import('node:module');
  const loader = createRequire(createRequire(import.meta.url).resolve('@docusaurus/mdx-loader'));
  const plugin = async (name) => (await import(pathToFileURL(loader.resolve(name)).href)).default;
  return [
    await plugin('remark-directive'),
    await plugin('remark-gfm'),
    await plugin('@slorber/remark-comment'),
  ];
}

// rejectExpressions fails the compile on a JavaScript expression or import.
// `{server}` in an upstream README is prose to GitHub, but MDX compiles it to a
// reference to a variable that does not exist, and the page then fails when
// the site renders it rather than when it compiles. A synced page never means
// JavaScript, so any expression marks it.
function rejectExpressions() {
  return (tree) => {
    const walk = (node) => {
      const found = findExpression(node);
      if (found) throw new Error(`JavaScript expression \`${found}\` in prose`);
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

function findExpression(node) {
  if (node.type === 'mdxjsEsm') return node.value.trim().split('\n')[0];
  if ((node.type === 'mdxFlowExpression' || node.type === 'mdxTextExpression') && node.value.trim()) {
    return `{${node.value.trim()}}`;
  }
  // A directive node (`:name[label]{key=value}`) keeps its attributes in an
  // object. Only a JSX element has the list this loop reads.
  for (const attr of Array.isArray(node.attributes) ? node.attributes : []) {
    if (attr.type === 'mdxJsxExpressionAttribute') return `{${attr.value}}`;
    if (attr.value?.type === 'mdxJsxAttributeValueExpression') return `{${attr.value.value}}`;
  }
  return null;
}

// rejectUnlistedElements fails a page whose parsed tree holds an HTML element
// outside the allowlist.
//
// sanitizeHtml escapes those elements in the text, but it finds code blocks
// and code spans with regular expressions, and the parser does not always
// agree with it: a fence closed by a line with trailing spaces is closed for
// the parser and still open for the regular expression. Markup after such a
// line reached the build as written. The tree is what the build renders, so
// the allowlist is checked there too.
function rejectUnlistedElements() {
  return (tree) => {
    const walk = (node) => {
      const found = findUnlistedElement(node);
      if (found) throw new Error(`Element \`<${found}>\` is outside the allowlist`);
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

function findUnlistedElement(node) {
  // MDX: a tag is a JSX element. JSX names are case-sensitive, and a name that
  // is not a listed HTML element is a component the site does not define.
  if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
    return node.name === null || HTML_ELEMENTS.has(node.name) ? null : node.name;
  }
  // CommonMark: raw HTML is one opaque node that the build parses as HTML.
  if (node.type === 'html') {
    for (const [, name] of node.value.matchAll(/<\/?([a-zA-Z][^\s/>]*)/g)) {
      if (!HTML_ELEMENTS.has(name.toLowerCase())) return name;
    }
  }
  return null;
}

// syncedPagePaths lists the pages the sync has written, from the snapshot the
// sync keeps of them. `--recheck` reads the pages again after a later step of
// the workflow has rewritten them.
function syncedPagePaths(provenancePath = 'src/data/synced-docs.json', destination = DOCS_DIR) {
  const provenance = JSON.parse(readFileSync(provenancePath, 'utf8'));
  const paths = [];
  for (const {pages = {}} of Object.values(provenance)) {
    for (const id of Object.keys(pages)) {
      for (const ext of ['md', 'rst']) {
        const path = join(destination, `${id}.${ext}`);
        if (existsSync(path)) paths.push(path);
      }
    }
  }
  return paths;
}

// withFormatMd adds `mdx: {format: md}` at the end of the front matter.
function withFormatMd(content) {
  return content.replace(/^(---\n[\s\S]*?\n)---\n/, '$1mdx:\n  format: md\n---\n');
}

export {
  loadProtectedRepos,
  main,
  cloneRepo,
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
  listOrgRepos,
  orgPublicRepoCount,
  checkListing,
  discoverRepos,
  findCaseCollisions,
  docOutputNames,
  HAND_AUTHORED,
  ROOT_DOC_FILTER,
  PER_PAGE,
  DEFAULT_PAGE_SIZE,
  RETRY_DELAY_MS,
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
