// build-contributor-metrics.mjs — aggregate monthly and org-wide human
// contributor metrics from merged pull requests across public tuna-os repos,
// keeping bot and AI-agent accounts strictly separate in src/data/contributor-metrics.json.
//
// Usage: GH_TOKEN=... node scripts/build-contributor-metrics.mjs [--org tuna-os] [--out path]
//
// Network: lists public org repos (including forks and archived projects),
// then their closed PRs. Only merged PRs count; inherited git history is not
// counted. Writes committed JSON; no GitHub tokens or calls run in browsers.
import {writeFileSync} from 'node:fs';
import {
  aggregateContributorMetrics,
  parseExtraBotLogins,
  validateContributorMetrics,
} from '../src/data/contributor-metrics.mjs';

const DEFAULT_ORG = 'tuna-os';
const DEFAULT_CONCURRENCY = 6;

async function fetchPaginated(path, {token = null, fetchImpl = fetch} = {}) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'tunaos-docs-contributor-metrics',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const out = [];
  let url = `https://api.github.com${path}`;
  while (url) {
    const res = await fetchImpl(url, {headers});
    if (
      (res.status === 403 || res.status === 429) &&
      res.headers?.get?.('x-ratelimit-remaining') === '0'
    ) {
      const resetSec = Number(res.headers.get('x-ratelimit-reset'));
      const wait = Number.isFinite(resetSec)
        ? Math.max(0, resetSec * 1000 - Date.now() + 5000)
        : 60000;
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }
    if (!res.ok) {
      throw Error(`GitHub API ${res.status} for ${url}`);
    }
    const page = await res.json();
    if (!Array.isArray(page)) {
      throw Error(`Expected JSON array for ${url}`);
    }
    out.push(...page);
    const link = res.headers?.get?.('link') ?? '';
    const next = link.match(/<([^>]+)>;\s*rel="next"/);
    url = next ? next[1] : null;
  }
  return out;
}

async function mapWithConcurrency(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;
  const limit = Math.max(1, Math.min(concurrency, items.length));
  await Promise.all(
    Array.from({length: limit}, async () => {
      while (nextIndex < items.length) {
        const index = nextIndex;
        nextIndex += 1;
        results[index] = await worker(items[index], index);
      }
    }),
  );
  return results;
}

export async function collectContributorMetrics({
  org = DEFAULT_ORG,
  token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? null,
  fetchImpl = fetch,
  generatedAt = new Date().toISOString(),
  concurrency = DEFAULT_CONCURRENCY,
  extraBotLogins = parseExtraBotLogins(process.env.EXTRA_BOT_LOGINS),
  log = (msg) => console.error(msg),
} = {}) {
  let repos;
  try {
    repos = await fetchPaginated(`/orgs/${org}/repos?per_page=100&type=public`, {token, fetchImpl});
  } catch (err) {
    log(`failed to list repos for ${org}: ${err.message}`);
    const unavailable = aggregateContributorMetrics([], {
      org,
      generatedAt,
      totalRepos: null,
      unavailable: true,
      extraBotLogins,
    });
    validateContributorMetrics(unavailable, Date.parse(generatedAt));
    return unavailable;
  }

  log(`repos: ${repos.length}`);
  const perRepo = await mapWithConcurrency(repos, concurrency, async (repo) => {
    try {
      const pulls = await fetchPaginated(
        `/repos/${org}/${repo.name}/pulls?state=closed&sort=created&direction=asc&per_page=100`,
        {token, fetchImpl},
      );
      log(`  ${repo.name}: ${pulls.length} closed PRs`);
      return {repo: repo.name, status: 'available', pulls};
    } catch (err) {
      log(`  ${repo.name}: FAILED (${err.message})`);
      return {repo: repo.name, status: 'unavailable', error: err.message, pulls: []};
    }
  });

  const feed = aggregateContributorMetrics(perRepo, {
    org,
    generatedAt,
    totalRepos: repos.length,
    extraBotLogins,
  });
  validateContributorMetrics(feed, Date.parse(generatedAt));
  return feed;
}

async function main() {
  const orgIndex = process.argv.indexOf('--org');
  const org = orgIndex >= 0 && process.argv[orgIndex + 1] ? process.argv[orgIndex + 1] : DEFAULT_ORG;
  const outIndex = process.argv.indexOf('--out');
  const outPath =
    outIndex >= 0 && process.argv[outIndex + 1]
      ? process.argv[outIndex + 1]
      : new URL('../src/data/contributor-metrics.json', import.meta.url);
  const allowUnavailable = process.argv.includes('--allow-unavailable');

  const feed = await collectContributorMetrics({org});
  if (feed.status === 'unavailable' && !allowUnavailable) {
    throw Error('Contributor metrics collection failed completely; refusing to overwrite snapshot');
  }
  writeFileSync(outPath, JSON.stringify(feed, null, 2) + '\n');
  console.error(
    `wrote contributor metrics (${feed.status}, ${feed.totals.unique_humans ?? 'unavailable'} humans, ${feed.months.length} months) -> ${typeof outPath === 'string' ? outPath : outPath.pathname}`,
  );
}

if (process.argv[1] === new URL(import.meta.url).pathname) await main();
