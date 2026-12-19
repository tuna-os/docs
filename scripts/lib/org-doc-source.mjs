// Source adapter for the organization-doc sync (#558, phase 2 of #391).
//
// Everything the sync reads from GitHub before it writes anything: the org
// repo listing, the public-repo count it is cross-checked against, the retry
// policy for a truncated listing, and the shallow clone that reports each
// repo's real default branch. scripts/sync-org-docs.mjs composes these with
// the transforms in org-doc-transform.mjs and owns every destination write.

import {execSync} from 'node:child_process';
import {existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync} from 'node:fs';
import {join, sep} from 'node:path';

const ORG = 'tuna-os';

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

// The root files the sync copies besides README.md, when a repo has no
// ROOT_DOC_FILTER entry.
const ROOT_DOC_NAMES = ['ARCHITECTURE', 'CONTRIBUTING', 'ROADMAP', 'TODO', 'SECURITY', 'SPEC'];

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

// readRepoSource collects eligible Markdown and RST source documents from a
// cloned repository directory into a plain snapshot object before any
// transformation or destination planning occurs.
function readRepoSource(dir, {
  rootFilter = null,
  skipDocsDir = false,
  docsSubdir = 'docs',
  subdirReadmes = [],
} = {}) {
  const readmePath = join(dir, 'README.md');
  const readme = isSourceFile(dir, readmePath) ? readFileSync(readmePath, 'utf8') : null;

  const rootDocs = [];
  for (const file of readdirSync(dir).sort()) {
    const upper = file.replace(/\.(md|rst)$/, '');
    if (file === 'README.md') continue;
    if (rootFilter !== null) {
      if (!rootFilter.includes(file)) continue;
    } else if (!ROOT_DOC_NAMES.includes(upper)) {
      continue;
    }
    const fullPath = join(dir, file);
    if (!isSourceFile(dir, fullPath)) continue;
    rootDocs.push({file, upper, content: readFileSync(fullPath, 'utf8')});
  }

  const docsFiles = [];
  const docsPath = join(dir, docsSubdir);
  if (!skipDocsDir && existsSync(docsPath) && statSync(docsPath).isDirectory()) {
    const docNames = readdirSync(docsPath, {withFileTypes: true})
      .filter((entry) => entry.isFile() && entry.name !== 'SUMMARY.md' && /\.(md|rst)$/.test(entry.name))
      .map((entry) => entry.name)
      .filter((name) => isSourceFile(dir, join(docsPath, name)))
      .sort();
    for (const file of docNames) {
      docsFiles.push({file, content: readFileSync(join(docsPath, file), 'utf8')});
    }
  }

  const subdirSources = [];
  for (const sub of subdirReadmes) {
    const subReadme = join(dir, sub.dir, 'README.md');
    if (!isSourceFile(dir, subReadme)) continue;
    subdirSources.push({
      dir: sub.dir,
      slug: sub.slug,
      label: sub.label,
      content: readFileSync(subReadme, 'utf8'),
    });
  }

  return {readme, rootDocs, docsSubdir, docsFiles, subdirReadmes: subdirSources};
}

export {
  ORG,
  PER_PAGE,
  DEFAULT_PAGE_SIZE,
  RETRY_DELAY_MS,
  ROOT_DOC_NAMES,
  cloneRepo,
  listOrgRepos,
  orgPublicRepoCount,
  checkListing,
  discoverRepos,
  isSourceFile,
  readRepoSource,
};
