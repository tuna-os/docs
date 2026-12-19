// downstream.test.mjs — unit tests for downstream fork classification,
// summary counts, freshness/availability warnings, opt-out filtering,
// and snapshot builder using fixture data (no network calls).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  classifyFork,
  downstreamWarnings,
  enrichFeatured,
  isExcludedTarget,
  summarizeRepoForks,
  summarizeTotals,
  validateCuratedConfig,
  validateDownstreamFeed,
} from '../../src/data/downstream.mjs';
import {
  buildBranchOverrides,
  collectDownstreamSnapshot,
  sortForks,
} from '../build-downstream.mjs';

// --- ahead/behind classification ---
assert.equal(classifyFork({aheadBy: 5, behindBy: 4547, compareStatus: 'diverged'}), 'diverged');
assert.equal(classifyFork({aheadBy: 1, behindBy: 0, compareStatus: 'ahead'}), 'diverged');
assert.equal(classifyFork({aheadBy: 0, behindBy: 367, compareStatus: 'behind'}), 'contribution-vehicle');
assert.equal(classifyFork({aheadBy: 0, behindBy: 0, compareStatus: 'identical'}), 'contribution-vehicle');

// Missing or invalid comparisons must classify as unavailable, never zero-filled.
assert.equal(classifyFork({aheadBy: null, behindBy: null, compareStatus: 'unavailable'}), 'unavailable');
assert.equal(classifyFork({aheadBy: null, behindBy: 10, compareStatus: 'behind'}), 'unavailable');
assert.equal(classifyFork({aheadBy: 0, behindBy: null, compareStatus: 'error'}), 'unavailable');
assert.equal(classifyFork({aheadBy: undefined, behindBy: undefined, compareStatus: 'identical'}), 'unavailable');
assert.equal(classifyFork({aheadBy: -1, behindBy: 0, compareStatus: 'behind'}), 'unavailable');

// Archived forks classify as archived regardless of counts.
assert.equal(classifyFork({aheadBy: 3, behindBy: 10, compareStatus: 'diverged', archived: true}), 'archived');
assert.equal(classifyFork({aheadBy: null, behindBy: null, compareStatus: 'unavailable', archived: true}), 'archived');

// --- opt-out and exclusion filtering ---
const curated = {
  schema: 1,
  tracking_index_url: 'https://github.com/tuna-os/tunaOS/issues/5697',
  opt_out_url: 'https://github.com/tuna-os/docs/issues/new',
  repos: ['tunaOS', 'installer', 'broken-repo'],
  excluded_owners: ['hanthor'],
  opt_out: ['optout-user', 'someone/specific-repo'],
  featured: [
    {
      id: 'builder-a',
      name: 'Builder A',
      what_they_build: 'Custom offline installer variant.',
      link: 'https://github.com/builder-a/tunaOS',
      tracking_issue: 'https://github.com/tuna-os/tunaOS/issues/5696',
      forks: [{upstream_repo: 'tunaOS', full_name: 'builder-a/tunaOS'}],
      own_repos: [],
    },
    {
      id: 'builder-b',
      name: 'Builder B',
      what_they_build: 'Installer fork on custom branch plus own ISO repo.',
      link: 'https://github.com/builder-b',
      tracking_issue: 'https://github.com/tuna-os/installer/issues/550',
      forks: [{upstream_repo: 'installer', full_name: 'builder-b/bootc-installer', branch: 'custom'}],
      own_repos: [{full_name: 'builder-b/iso-repo', note: 'Custom installer ISO'}],
    },
    {
      id: 'optout-builder',
      name: 'Opted Out Builder',
      what_they_build: 'Should be filtered out.',
      link: 'https://github.com/optout-user/tunaOS',
      tracking_issue: null,
      forks: [{upstream_repo: 'tunaOS', full_name: 'optout-user/tunaOS'}],
      own_repos: [],
    },
  ],
};
validateCuratedConfig(curated);
assert.equal(isExcludedTarget('HanThor', 'HanThor/tunaOS', curated), true);
assert.equal(isExcludedTarget('OptOut-User', 'optout-user/tunaOS', curated), true);
assert.equal(isExcludedTarget('someone', 'Someone/Specific-Repo', curated), true);
assert.equal(isExcludedTarget('someone', 'Someone/Other-Repo', curated), false);

assert.deepEqual(
  Object.fromEntries(buildBranchOverrides(curated)),
  {'installer:builder-b/bootc-installer': 'custom'},
);

// --- fixture snapshot collection ---
const fixtureNow = new Date('2026-12-12T12:00:00Z');
const responses = new Map([
  ['/repos/tuna-os/tunaOS', {ok: true, data: {default_branch: 'main', forks_count: 5, html_url: 'https://github.com/tuna-os/tunaOS'}}],
  ['/repos/tuna-os/installer', {ok: true, data: {default_branch: 'dev', forks_count: 1, html_url: 'https://github.com/tuna-os/installer'}}],
  ['/repos/tuna-os/broken-repo', {ok: false, status: 404, data: null}],
  [
    '/repos/tuna-os/tunaOS/compare/main...builder-a:tunaOS:main',
    {
      ok: true,
      data: {
        status: 'diverged',
        ahead_by: 5,
        behind_by: 42,
        commits: [{commit: {message: 'fix: offline imgref\n\nDetailed body'}}],
        files: [{filename: 'build_scripts/90-image-info.sh'}],
      },
    },
  ],
  [
    '/repos/tuna-os/tunaOS/compare/main...contrib-user:tunaOS:main',
    {ok: true, data: {status: 'behind', ahead_by: 0, behind_by: 12, commits: [], files: []}},
  ],
  [
    '/repos/tuna-os/tunaOS/compare/main...missing-cmp:tunaOS:main',
    {ok: false, status: 404, data: null},
  ],
  [
    '/repos/tuna-os/installer/compare/dev...builder-b:bootc-installer:custom',
    {
      ok: true,
      data: {
        status: 'diverged',
        ahead_by: 14,
        behind_by: 8,
        commits: [{commit: {message: 'feat: custom installer page'}}],
        files: [{filename: 'bootc_installer/main.py'}],
      },
    },
  ],
  [
    '/repos/builder-b/iso-repo',
    {
      ok: true,
      data: {
        full_name: 'builder-b/iso-repo',
        html_url: 'https://github.com/builder-b/iso-repo',
        description: 'Custom ISO profile',
        pushed_at: '2026-12-01T10:00:00Z',
      },
    },
  ],
]);

const pages = new Map([
  [
    '/repos/tuna-os/tunaOS/forks?per_page=100',
    [
      {name: 'tunaOS', full_name: 'builder-a/tunaOS', owner: {login: 'builder-a'}, default_branch: 'main', created_at: '2026-10-18T00:00:00Z', pushed_at: '2026-11-02T00:00:00Z', archived: false, html_url: 'https://github.com/builder-a/tunaOS'},
      {name: 'tunaOS', full_name: 'contrib-user/tunaOS', owner: {login: 'contrib-user'}, default_branch: 'main', created_at: '2026-12-03T00:00:00Z', pushed_at: '2026-12-05T00:00:00Z', archived: false, html_url: 'https://github.com/contrib-user/tunaOS'},
      {name: 'tunaOS', full_name: 'missing-cmp/tunaOS', owner: {login: 'missing-cmp'}, default_branch: 'main', created_at: '2026-08-14T00:00:00Z', pushed_at: '2026-08-15T00:00:00Z', archived: false, html_url: 'https://github.com/missing-cmp/tunaOS'},
      {name: 'tunaOS', full_name: 'hanthor/tunaOS', owner: {login: 'hanthor'}, default_branch: 'main', created_at: '2026-08-01T00:00:00Z', pushed_at: '2026-12-12T00:00:00Z', archived: false, html_url: 'https://github.com/hanthor/tunaOS'},
      {name: 'tunaOS', full_name: 'optout-user/tunaOS', owner: {login: 'optout-user'}, default_branch: 'main', created_at: '2026-09-01T00:00:00Z', pushed_at: '2026-09-02T00:00:00Z', archived: false, html_url: 'https://github.com/optout-user/tunaOS'},
      {name: 'tunaOS', full_name: 'old-archived/tunaOS', owner: {login: 'old-archived'}, default_branch: 'main', created_at: '2026-05-01T00:00:00Z', pushed_at: '2026-05-02T00:00:00Z', archived: true, html_url: 'https://github.com/old-archived/tunaOS'},
    ],
  ],
  [
    '/repos/tuna-os/installer/forks?per_page=100',
    [
      {name: 'bootc-installer', full_name: 'builder-b/bootc-installer', owner: {login: 'builder-b'}, default_branch: 'dev', created_at: '2026-10-28T00:00:00Z', pushed_at: '2026-11-08T00:00:00Z', archived: false, html_url: 'https://github.com/builder-b/bootc-installer'},
    ],
  ],
]);

const snapshot = await collectDownstreamSnapshot({
  org: 'tuna-os',
  curated,
  now: fixtureNow,
  request: async (path) => responses.get(path) ?? {ok: false, status: 404, data: null},
  paginate: async (path) => pages.get(path) ?? [],
});

assert.equal(snapshot.status, 'partial');
assert.equal(snapshot.repos.length, 3);

// Excluded and opted-out owners must never appear in generated snapshot.
assert.equal(snapshot.forks.some((f) => f.owner === 'hanthor' || f.owner === 'optout-user'), false);

// Broken repo must have null summary, never zero-filled.
const brokenRepo = snapshot.repos.find((r) => r.repo === 'broken-repo');
assert.equal(brokenRepo.status, 'unavailable');
assert.equal(brokenRepo.summary, null);

// Forks hidden by excluded_owners/opt_out are counted, so forks_count reconciles.
assert.equal(snapshot.repos.find((r) => r.repo === 'tunaOS').excluded_count, 2);
assert.equal(snapshot.repos.find((r) => r.repo === 'installer').excluded_count, 0);
assert.equal(snapshot.repos.find((r) => r.repo === 'broken-repo').excluded_count, null);

// tunaOS repo counts: 1 diverged, 1 contribution-vehicle, 1 unavailable, 1 archived.
const tunaOsRepo = snapshot.repos.find((r) => r.repo === 'tunaOS');
assert.deepEqual(tunaOsRepo.summary, {
  total_active: 3,
  diverged: 1,
  contribution_vehicles: 1,
  unavailable: 1,
  archived: 1,
});

// Diverged fork surfaces commit subjects (first line only) and files changed.
const builderAFork = snapshot.forks.find((f) => f.full_name === 'builder-a/tunaOS');
assert.equal(builderAFork.classification, 'diverged');
assert.equal(builderAFork.ahead_by, 5);
assert.equal(builderAFork.behind_by, 42);
assert.deepEqual(builderAFork.commit_subjects, ['fix: offline imgref']);
assert.deepEqual(builderAFork.files_changed, ['build_scripts/90-image-info.sh']);

// Branch override on builder-b/bootc-installer used 'custom' branch.
const builderBFork = snapshot.forks.find((f) => f.full_name === 'builder-b/bootc-installer');
assert.equal(builderBFork.branch, 'custom');
assert.equal(builderBFork.classification, 'diverged');
assert.equal(builderBFork.ahead_by, 14);

// Unavailable fork keeps null counts (never zero-filled).
const missingFork = snapshot.forks.find((f) => f.full_name === 'missing-cmp/tunaOS');
assert.equal(missingFork.classification, 'unavailable');
assert.equal(missingFork.ahead_by, null);
assert.equal(missingFork.behind_by, null);

// Totals aggregate available repos and report partial status.
const totals = summarizeTotals(snapshot);
assert.deepEqual(totals, {
  status: 'partial',
  total_repos: 3,
  available_repos: 2,
  unavailable_repos: 1,
  total_active: 4,
  diverged: 2,
  contribution_vehicles: 1,
  unavailable_forks: 1,
});

// All-unavailable feed must keep null totals, never zero-filled.
const allUnavailable = summarizeTotals({
  schema: 1,
  org: 'tuna-os',
  generated_at: fixtureNow.toISOString(),
  status: 'unavailable',
  repos: [{repo: 'tunaOS', default_branch: null, html_url: 'https://github.com/tuna-os/tunaOS', status: 'unavailable', forks_count: null, summary: null}],
  forks: [],
  own_repos: [],
});
assert.equal(allUnavailable.status, 'unavailable');
assert.equal(allUnavailable.diverged, null);
assert.equal(allUnavailable.contribution_vehicles, null);

// Freshness & partial warnings.
assert.deepEqual(
  downstreamWarnings(snapshot, Date.parse('2026-12-13T12:00:00Z')).map((w) => w.kind),
  ['partial'],
);
assert.deepEqual(
  downstreamWarnings(snapshot, Date.parse('2027-01-15T12:00:00Z')).map((w) => w.kind),
  ['stale', 'partial'],
);

// Enriched featured builders exclude opted-out builder and attach live fork + own_repo data.
const featured = enrichFeatured(curated, snapshot);
assert.deepEqual(featured.map((f) => f.id), ['builder-a', 'builder-b']);
assert.equal(featured[0].forks[0].data.ahead_by, 5);
assert.equal(featured[1].forks[0].data.ahead_by, 14);
assert.equal(featured[1].own_repos[0].data.status, 'available');

// Validation rejects zero-filled unavailable records.
const invalidZeroFilled = structuredClone(snapshot);
invalidZeroFilled.forks.find((f) => f.classification === 'unavailable').ahead_by = 0;
assert.throws(() => validateDownstreamFeed(invalidZeroFilled));

// summarizeRepoForks and sortForks sanity checks.
assert.deepEqual(summarizeRepoForks(sortForks(snapshot.forks)), {
  total_active: 4,
  diverged: 2,
  contribution_vehicles: 1,
  unavailable: 1,
  archived: 1,
});

// Weekly refresh workflow regenerates and validates the downstream snapshot.
const updateWorkflow = readFileSync(
  new URL('../../.github/workflows/update-contributors.yml', import.meta.url),
  'utf8',
);
assert.match(updateWorkflow, /node scripts\/build-downstream\.mjs/);
assert.match(updateWorkflow, /node scripts\/__tests__\/downstream\.test\.mjs/);
assert.match(updateWorkflow, /node scripts\/__tests__\/downstream-data\.test\.mjs/);
assert.match(updateWorkflow, /src\/data\/downstream-forks\.json/);

// RepositoryForksTable displays the Archived column and DownstreamMethodology names the weekly refresh workflow.
const downstreamComponent = readFileSync(
  new URL('../../src/components/DownstreamForks/index.tsx', import.meta.url),
  'utf8',
);
assert.match(downstreamComponent, /<th scope="col">Archived<\/th>/);
assert.match(downstreamComponent, /repo\.summary\.archived/);
assert.match(downstreamComponent, /update-contributors/);

console.log('downstream unit tests: OK');
