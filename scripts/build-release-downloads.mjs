// build-release-downloads.mjs — snapshot GitHub Releases download counts for
// user-facing ISO and installer assets across relevant tuna-os repositories into
// src/data/release-downloads.json.
//
// Usage: GH_TOKEN=... node scripts/build-release-downloads.mjs [--allow-partial] [--out <path>]
//
// Network: reads public GitHub Releases API metadata only; no tokens are written
// to output or client code.

import {writeFileSync} from 'node:fs';
import {
  RELEASE_DOWNLOAD_REPOS,
  buildReleaseDownloadsSnapshot,
  validateReleaseDownloads,
} from '../src/data/release-downloads.mjs';

export async function fetchRepoReleases(repo, token, fetchImpl = fetch) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'tunaos-docs-release-downloads',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const out = [];
  let url = `https://api.github.com/repos/${repo}/releases?per_page=100`;
  while (url) {
    const res = await fetchImpl(url, {headers, signal: AbortSignal.timeout(15000)});
    if (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0') {
      const resetEpochMs = Number(res.headers.get('x-ratelimit-reset')) * 1000;
      const waitMs = Math.max(0, resetEpochMs - Date.now() + 2000);
      if (Number.isFinite(waitMs) && waitMs <= 65000) {
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      throw Error(`GitHub API rate limit exceeded for ${repo}`);
    }
    if (!res.ok) {
      throw Error(`GitHub API HTTP ${res.status} for ${repo}`);
    }
    const page = await res.json();
    if (!Array.isArray(page)) {
      throw Error(`GitHub API returned non-array releases payload for ${repo}`);
    }
    out.push(...page);
    const link = res.headers.get('link') ?? '';
    const next = link.match(/<([^>]+)>;\s*rel="next"/);
    url = next ? next[1] : null;
  }
  return out;
}

export async function collectReleaseDownloads({
  repos = RELEASE_DOWNLOAD_REPOS,
  token = null,
  fetchImpl = fetch,
  allowPartial = false,
  now = Date.now(),
} = {}) {
  const results = [];
  for (const config of repos) {
    try {
      const releases = await fetchRepoReleases(config.repo, token, fetchImpl);
      results.push({config, ok: true, releases});
    } catch (error) {
      if (!allowPartial) throw error;
      results.push({
        config,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  const snapshot = buildReleaseDownloadsSnapshot(results, now);
  return validateReleaseDownloads(snapshot, now);
}

async function main() {
  const args = process.argv.slice(2);
  const allowPartial = args.includes('--allow-partial');
  const outIndex = args.indexOf('--out');
  const outPath =
    outIndex !== -1 && args[outIndex + 1]
      ? args[outIndex + 1]
      : new URL('../src/data/release-downloads.json', import.meta.url);

  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? null;
  const snapshot = await collectReleaseDownloads({token, allowPartial});
  writeFileSync(outPath, JSON.stringify(snapshot, null, 2) + '\n');

  for (const repo of snapshot.repos) {
    if (repo.status === 'available') {
      console.error(
        `  ${repo.repo}: ${repo.release_count} releases, ${repo.total_downloads} downloads (excluded ${repo.excluded_asset_count} CI/non-user assets with ${repo.excluded_downloads} downloads)`,
      );
    } else {
      console.error(`  ${repo.repo}: UNAVAILABLE (${repo.error})`);
    }
  }
  console.error(`wrote ${snapshot.status} snapshot -> ${typeof outPath === 'string' ? outPath : outPath.pathname}`);
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  await main();
}
