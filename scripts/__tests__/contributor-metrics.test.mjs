// contributor-metrics.test.mjs — fixture-based unit tests for the contributor
// metrics aggregation, bot/agent separation, schema validation, and collector.
import assert from 'node:assert/strict';
import {
  STALE_AFTER_MS,
  aggregateContributorMetrics,
  classifyContributor,
  contributorMetricsWarnings,
  formatMetricCount,
  isHumanContributor,
  summarizeContributorMetrics,
  validateContributorMetrics,
} from '../../src/data/contributor-metrics.mjs';
import {collectContributorMetrics} from '../build-contributor-metrics.mjs';

// --- Bot and AI-agent classification ---
for (const login of [
  'tuna-reef-hive',
  'tuna-reef-hive[bot]',
  'hanthor-hive-agent',
  'hanthor-hive-agent[bot]',
  'hivecommons-hive[bot]',
  'dependabot',
  'dependabot[bot]',
  'renovate',
  'renovate[bot]',
  'github-actions',
  'github-actions[bot]',
  'claude',
  'claude-bot',
  'copilot',
  'codex',
  'antigravity-google-bot',
  'custom-helper-bot',
]) {
  assert.equal(classifyContributor(login, 'User'), 'bot', `${login} must be classified as bot`);
  assert.equal(isHumanContributor(login, 'User'), false, `${login} must not count as human`);
}
assert.equal(classifyContributor('octocat', 'Bot'), 'bot');
assert.equal(classifyContributor('ghost', 'User'), 'unknown');
assert.equal(classifyContributor('', 'User'), 'unknown');
assert.equal(classifyContributor(null, 'User'), 'unknown');

for (const login of ['hanthor', 'thatguywob', 'castrojo', 'Danathar', 'tulilirockz', 'p5', 'RenovateFan42']) {
  assert.equal(classifyContributor(login, 'User'), 'human', `${login} must be human`);
  assert.equal(isHumanContributor(login, 'User'), true);
}

// --- Fixture aggregation across repos and months ---
const generatedAt = '2026-12-13T06:00:00.000Z';
const fixtureFeed = aggregateContributorMetrics(
  [
    {
      repo: 'tunaOS',
      status: 'available',
      pulls: [
        // Month 1 (2026-10): 2 unique humans, 3 human PRs; 1 bot, 2 bot PRs
        {id: 1, merged_at: '2026-10-05T10:00:00Z', user: {id: 10, login: 'hanthor', type: 'User'}},
        {id: 2, merged_at: '2026-10-12T10:00:00Z', user: {id: 11, login: 'castrojo', type: 'User'}},
        {id: 3, merged_at: '2026-10-20T10:00:00Z', user: {id: 10, login: 'hanthor', type: 'User'}},
        {id: 4, merged_at: '2026-10-21T10:00:00Z', user: {id: 201, login: 'hanthor-hive-agent[bot]', type: 'Bot'}},
        {id: 5, merged_at: '2026-10-22T10:00:00Z', user: {id: 201, login: 'hanthor-hive-agent[bot]', type: 'Bot'}},
        // Unmerged PR must be ignored
        {id: 6, merged_at: null, user: {id: 99, login: 'unmerged-user', type: 'User'}},
        // Deleted/null author must never inflate human count
        {id: 7, merged_at: '2026-10-23T10:00:00Z', user: null},
      ],
    },
    {
      repo: 'docs',
      status: 'available',
      pulls: [
        // Same human across a second repo in 2026-10 still counts as 1 unique human
        {id: 8, merged_at: '2026-10-25T10:00:00Z', user: {id: 10, login: 'hanthor', type: 'User'}},
        // Duplicate PR ID (pagination overlap) must not double count
        {id: 8, merged_at: '2026-10-25T10:00:00Z', user: {id: 10, login: 'hanthor', type: 'User'}},
        // Month 2 (2026-11): 0 human PRs, only bot PRs -> human count stays 0, gap month preserved
        {id: 9, merged_at: '2026-11-03T10:00:00Z', user: {id: 202, login: 'tuna-reef-hive[bot]', type: 'Bot'}},
        {id: 10, merged_at: '2026-11-15T10:00:00Z', user: {id: 203, login: 'renovate[bot]', type: 'Bot'}},
        // Month 3 (2026-12): 1 returning human + 1 new human -> cumulative grows to 3
        {id: 11, merged_at: '2026-12-01T10:00:00Z', user: {id: 11, login: 'castrojo', type: 'User'}},
        {id: 12, merged_at: '2026-12-04T10:00:00Z', user: {id: 12, login: 'Danathar', type: 'User'}},
        {id: 13, merged_at: '2026-12-05T10:00:00Z', user: {id: 204, login: 'github-actions[bot]', type: 'Bot'}},
        {id: 14, merged_at: '2026-12-06T10:00:00Z', user: {id: 205, login: 'dependabot[bot]', type: 'Bot'}},
      ],
    },
  ],
  {org: 'tuna-os', generatedAt},
);

validateContributorMetrics(fixtureFeed, Date.parse(generatedAt));
assert.equal(fixtureFeed.status, 'available');
assert.deepEqual(fixtureFeed.totals, {
  unique_humans: 3,
  human_merged_prs: 6,
  unique_bots: 5,
  bot_merged_prs: 6,
  repos_with_human_prs: 2,
});
assert.deepEqual(fixtureFeed.months, [
  {month: '2026-10', unique_humans: 2, cumulative_humans: 2, human_merged_prs: 4, unique_bots: 1, bot_merged_prs: 2},
  {month: '2026-11', unique_humans: 0, cumulative_humans: 2, human_merged_prs: 0, unique_bots: 2, bot_merged_prs: 2},
  {month: '2026-12', unique_humans: 2, cumulative_humans: 3, human_merged_prs: 2, unique_bots: 2, bot_merged_prs: 2},
]);
assert.equal(fixtureFeed.bot_accounts[0].login, 'hanthor-hive-agent[bot]');
assert.equal(fixtureFeed.bot_accounts[0].merged_prs, 2);

// --- Partial and unavailable states ---
const partialFeed = aggregateContributorMetrics(
  [
    {
      repo: 'tunaOS',
      status: 'available',
      pulls: [{id: 100, merged_at: '2026-12-01T00:00:00Z', user: {id: 10, login: 'hanthor', type: 'User'}}],
    },
    {
      repo: 'broken-repo',
      status: 'unavailable',
      error: 'GitHub API 502',
      pulls: [],
    },
  ],
  {org: 'tuna-os', generatedAt},
);
validateContributorMetrics(partialFeed, Date.parse(generatedAt));
assert.equal(partialFeed.status, 'partial');
assert.equal(partialFeed.repo_scope.scanned_repos, 1);
assert.equal(partialFeed.repo_scope.failed_repos.length, 1);
assert.match(contributorMetricsWarnings(partialFeed, Date.parse(generatedAt)).join(' '), /partial/i);

const unavailableFeed = aggregateContributorMetrics([], {
  org: 'tuna-os',
  generatedAt,
  totalRepos: null,
  unavailable: true,
});
validateContributorMetrics(unavailableFeed, Date.parse(generatedAt));
assert.equal(unavailableFeed.status, 'unavailable');
assert.equal(unavailableFeed.totals.unique_humans, null);
assert.equal(formatMetricCount(unavailableFeed.totals.unique_humans), 'Unavailable');
assert.equal(formatMetricCount(0), '0');
assert.match(
  contributorMetricsWarnings(unavailableFeed, Date.parse(generatedAt)).join(' '),
  /Missing data is not zero/,
);

// --- Stale snapshot warning (> 8 days) ---
const staleNow = Date.parse(generatedAt) + STALE_AFTER_MS + 60000;
assert.match(contributorMetricsWarnings(fixtureFeed, staleNow).join(' '), /more than 8 days old/);
assert.equal(summarizeContributorMetrics(fixtureFeed, staleNow).stale, true);
assert.equal(summarizeContributorMetrics(fixtureFeed, Date.parse(generatedAt)).stale, false);
assert.equal(summarizeContributorMetrics(null).status, 'unavailable');

// --- Schema tampering rejected ---
for (const mutate of [
  (f) => (f.schema = 2),
  (f) => (f.methodology = 'other'),
  (f) => (f.totals.unique_humans = 99),
  (f) => (f.months[1].cumulative_humans = 1),
  (f) => (f.months[0].unique_humans = 10),
  (f) => (f.bot_accounts = []),
  (f) => {
    f.status = 'unavailable';
    f.totals.unique_humans = 0;
  },
]) {
  const bad = structuredClone(fixtureFeed);
  mutate(bad);
  assert.throws(() => validateContributorMetrics(bad, Date.parse(generatedAt)));
}

// --- Collector pagination + partial failure with mocked fetch ---
const mockFetch = async (url) => {
  if (url === 'https://api.github.com/orgs/tuna-os/repos?per_page=100&type=public') {
    return new Response(JSON.stringify([{name: 'repo-a'}, {name: 'repo-b'}]), {status: 200});
  }
  if (url === 'https://api.github.com/repos/tuna-os/repo-a/pulls?state=closed&sort=created&direction=asc&per_page=100') {
    return new Response(
      JSON.stringify([{id: 501, merged_at: '2026-12-01T12:00:00Z', user: {id: 1, login: 'p5', type: 'User'}}]),
      {
        status: 200,
        headers: {link: '<https://api.github.com/repos/tuna-os/repo-a/pulls?page=2>; rel="next"'},
      },
    );
  }
  if (url === 'https://api.github.com/repos/tuna-os/repo-a/pulls?page=2') {
    return new Response(
      JSON.stringify([{id: 502, merged_at: '2026-12-02T12:00:00Z', user: {id: 2, login: 'tuna-reef-hive[bot]', type: 'Bot'}}]),
      {status: 200},
    );
  }
  return new Response('Upstream Error', {status: 502});
};

const collected = await collectContributorMetrics({
  org: 'tuna-os',
  token: null,
  fetchImpl: mockFetch,
  generatedAt,
  log: () => {},
});
assert.equal(collected.status, 'partial');
assert.equal(collected.totals.unique_humans, 1);
assert.equal(collected.totals.bot_merged_prs, 1);
assert.equal(collected.repo_scope.failed_repos[0].repo, 'repo-b');

const failedOrg = await collectContributorMetrics({
  org: 'tuna-os',
  token: null,
  fetchImpl: async () => new Response('Boom', {status: 500}),
  generatedAt,
  log: () => {},
});
assert.equal(failedOrg.status, 'unavailable');
assert.equal(failedOrg.totals.unique_humans, null);

console.log('contributor-metrics tests: OK');
