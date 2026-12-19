// build-downstream.mjs — collect public GitHub fork & downstream builder data
// into src/data/downstream-forks.json at build/snapshot time.
//
// Usage: GH_TOKEN=... node scripts/build-downstream.mjs [--org tuna-os]
//
// Reads curated entries and tracked repo list from src/data/downstream-curated.json.
// Never embeds tokens in generated output or client code. Only reads public
// GitHub repository and commit comparison metadata (no contact scraping).
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {
  classifyFork,
  isExcludedTarget,
  isOptedOut,
  summarizeRepoForks,
  validateCuratedConfig,
  validateDownstreamFeed,
} from '../src/data/downstream.mjs';

const MAX_COMMIT_SUBJECTS = 25;
const MAX_FILES_CHANGED = 40;
const CLASSIFICATION_ORDER = {
  diverged: 0,
  unavailable: 1,
  'contribution-vehicle': 2,
  archived: 3,
};

function sanitizeSubject(message) {
  return String(message ?? '').split(/\r?\n/)[0].trim();
}

export function buildBranchOverrides(curated) {
  const overrides = new Map();
  for (const entry of curated.featured ?? []) {
    for (const f of entry.forks ?? []) {
      if (f.branch) {
        overrides.set(`${f.upstream_repo.toLowerCase()}:${f.full_name.toLowerCase()}`, f.branch);
      }
    }
  }
  return overrides;
}

export function collectCuratedOwnRepoNames(curated) {
  const seen = new Set();
  const list = [];
  for (const entry of curated.featured ?? []) {
    for (const r of entry.own_repos ?? []) {
      const key = r.full_name.toLowerCase();
      if (seen.has(key) || isOptedOut(r.full_name, curated.opt_out)) continue;
      seen.add(key);
      list.push(r.full_name);
    }
  }
  return list;
}

export function sortForks(forks) {
  return [...forks].sort((a, b) => {
    const cls = (CLASSIFICATION_ORDER[a.classification] ?? 9) - (CLASSIFICATION_ORDER[b.classification] ?? 9);
    if (cls !== 0) return cls;
    const ahead = (b.ahead_by ?? -1) - (a.ahead_by ?? -1);
    if (ahead !== 0) return ahead;
    const pushA = a.last_push ? Date.parse(a.last_push) : 0;
    const pushB = b.last_push ? Date.parse(b.last_push) : 0;
    if (pushB !== pushA) return pushB - pushA;
    return a.full_name.localeCompare(b.full_name);
  });
}

async function githubRequest(path, token, {allowMissing = false} = {}) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'tunaos-docs-downstream',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let url = `https://api.github.com${path}`;
  while (true) {
    const res = await fetch(url, {headers, signal: AbortSignal.timeout(30000)});
    if (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0') {
      const resetMs = Number(res.headers.get('x-ratelimit-reset')) * 1000 - Date.now() + 2000;
      if (resetMs > 0 && resetMs <= 60000) {
        await new Promise((r) => setTimeout(r, resetMs));
        continue;
      }
    }
    if (allowMissing && (res.status === 404 || res.status === 422 || res.status === 409)) {
      return {ok: false, status: res.status, data: null, headers: res.headers};
    }
    if (!res.ok) {
      throw new Error(`GitHub API ${res.status} for ${url}`);
    }
    return {ok: true, status: res.status, data: await res.json(), headers: res.headers};
  }
}

async function githubPaginate(path, token) {
  const out = [];
  let url = path;
  while (url) {
    const res = await githubRequest(url, token);
    if (Array.isArray(res.data)) out.push(...res.data);
    const link = res.headers.get('link') ?? '';
    const next = link.match(/<https:\/\/api\.github\.com([^>]+)>;\s*rel="next"/);
    url = next ? next[1] : null;
  }
  return out;
}

export async function collectDownstreamSnapshot({
  org = 'tuna-os',
  curated,
  token = null,
  request = githubRequest,
  paginate = githubPaginate,
  now = new Date(),
} = {}) {
  validateCuratedConfig(curated);
  const branchOverrides = buildBranchOverrides(curated);
  const repos = [];
  const forks = [];
  let availableRepos = 0;
  let unavailableRepos = 0;

  for (const repoName of curated.repos) {
    let repoInfo;
    try {
      const res = await request(`/repos/${org}/${repoName}`, token, {allowMissing: true});
      if (!res.ok || !res.data) {
        unavailableRepos += 1;
        repos.push({
          repo: repoName,
          default_branch: null,
          html_url: `https://github.com/${org}/${repoName}`,
          status: 'unavailable',
          forks_count: null,
          excluded_count: null,
          summary: null,
        });
        continue;
      }
      repoInfo = res.data;
    } catch {
      unavailableRepos += 1;
      repos.push({
        repo: repoName,
        default_branch: null,
        html_url: `https://github.com/${org}/${repoName}`,
        status: 'unavailable',
        forks_count: null,
        excluded_count: null,
        summary: null,
      });
      continue;
    }

    let rawForks;
    try {
      rawForks = await paginate(`/repos/${org}/${repoName}/forks?per_page=100`, token);
    } catch {
      unavailableRepos += 1;
      repos.push({
        repo: repoName,
        default_branch: null,
        html_url: repoInfo.html_url ?? `https://github.com/${org}/${repoName}`,
        status: 'unavailable',
        forks_count: null,
        excluded_count: null,
        summary: null,
      });
      continue;
    }

    availableRepos += 1;
    const repoForks = [];
    let excludedCount = 0;
    for (const fork of rawForks) {
      const owner = fork.owner?.login ?? '';
      const fullName = fork.full_name ?? `${owner}/${fork.name}`;
      if (!owner || isExcludedTarget(owner, fullName, curated)) {
        excludedCount += 1;
        continue;
      }

      const branch =
        branchOverrides.get(`${repoName.toLowerCase()}:${fullName.toLowerCase()}`) ??
        fork.default_branch ??
        repoInfo.default_branch;

      let aheadBy = null;
      let behindBy = null;
      let compareStatus = 'unavailable';
      let commitSubjects = [];
      let filesChanged = [];

      if (!fork.archived) {
        try {
          const ref = `${encodeURIComponent(repoInfo.default_branch)}...${encodeURIComponent(owner)}:${encodeURIComponent(fork.name)}:${encodeURIComponent(branch)}`;
          const cmp = await request(`/repos/${org}/${repoName}/compare/${ref}`, token, {allowMissing: true});
          if (cmp.ok && cmp.data && Number.isSafeInteger(cmp.data.ahead_by) && Number.isSafeInteger(cmp.data.behind_by)) {
            aheadBy = cmp.data.ahead_by;
            behindBy = cmp.data.behind_by;
            compareStatus = ['ahead', 'behind', 'diverged', 'identical'].includes(cmp.data.status)
              ? cmp.data.status
              : 'unavailable';
            if (aheadBy > 0) {
              commitSubjects = (cmp.data.commits ?? [])
                .slice(-MAX_COMMIT_SUBJECTS)
                .map((c) => sanitizeSubject(c?.commit?.message))
                .filter(Boolean);
              filesChanged = (cmp.data.files ?? [])
                .slice(0, MAX_FILES_CHANGED)
                .map((f) => f?.filename)
                .filter((name) => typeof name === 'string' && name.length > 0);
            }
          }
        } catch {
          aheadBy = null;
          behindBy = null;
          compareStatus = 'unavailable';
        }
      }

      const classification = classifyFork({
        aheadBy,
        behindBy,
        compareStatus,
        archived: Boolean(fork.archived),
      });

      const record = {
        owner,
        repo: fork.name,
        full_name: fullName,
        upstream_repo: repoName,
        branch,
        fork_date: fork.created_at,
        last_push: fork.pushed_at ?? null,
        ahead_by: classification === 'unavailable' ? null : aheadBy,
        behind_by: classification === 'unavailable' ? null : behindBy,
        compare_status: classification === 'unavailable' ? 'unavailable' : compareStatus,
        classification,
        archived: Boolean(fork.archived),
        html_url: fork.html_url ?? `https://github.com/${fullName}`,
        commit_subjects: commitSubjects,
        files_changed: filesChanged,
      };
      repoForks.push(record);
      forks.push(record);
    }

    repos.push({
      repo: repoName,
      default_branch: repoInfo.default_branch,
      html_url: repoInfo.html_url ?? `https://github.com/${org}/${repoName}`,
      status: 'available',
      forks_count: repoInfo.forks_count ?? rawForks.length,
      excluded_count: excludedCount,
      summary: summarizeRepoForks(repoForks),
    });
  }

  const ownRepos = [];
  for (const fullName of collectCuratedOwnRepoNames(curated)) {
    try {
      const res = await request(`/repos/${fullName}`, token, {allowMissing: true});
      if (res.ok && res.data) {
        ownRepos.push({
          full_name: res.data.full_name ?? fullName,
          html_url: res.data.html_url ?? `https://github.com/${fullName}`,
          description: res.data.description ?? null,
          last_push: res.data.pushed_at ?? null,
          status: 'available',
        });
        continue;
      }
    } catch {
      // fall through to unavailable record
    }
    ownRepos.push({
      full_name: fullName,
      html_url: `https://github.com/${fullName}`,
      description: null,
      last_push: null,
      status: 'unavailable',
    });
  }

  const hasUnavailableFork = forks.some((f) => f.classification === 'unavailable');
  const status =
    availableRepos === 0 ? 'unavailable' : unavailableRepos > 0 || hasUnavailableFork ? 'partial' : 'available';

  const feed = {
    schema: 1,
    org,
    generated_at: now.toISOString(),
    status,
    repos,
    forks: sortForks(forks),
    own_repos: ownRepos,
  };
  return validateDownstreamFeed(feed);
}

async function main() {
  const org = process.argv.includes('--org')
    ? process.argv[process.argv.indexOf('--org') + 1]
    : 'tuna-os';
  const curatedPath = new URL('../src/data/downstream-curated.json', import.meta.url);
  const curated = JSON.parse(readFileSync(curatedPath, 'utf8'));
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? null;
  const feed = await collectDownstreamSnapshot({org, curated, token});
  if (feed.status === 'unavailable') {
    throw new Error('All tracked repositories were unavailable; refusing to overwrite snapshot');
  }
  const outPath = new URL('../src/data/downstream-forks.json', import.meta.url);
  writeFileSync(outPath, JSON.stringify(feed, null, 2) + '\n');
  const diverged = feed.forks.filter((f) => f.classification === 'diverged').length;
  const contrib = feed.forks.filter((f) => f.classification === 'contribution-vehicle').length;
  const unavail = feed.forks.filter((f) => f.classification === 'unavailable').length;
  console.error(
    `wrote ${feed.forks.length} forks across ${feed.repos.length} repos (diverged=${diverged}, contribution=${contrib}, unavailable=${unavail}) -> ${outPath.pathname}`,
  );
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  await main();
}
