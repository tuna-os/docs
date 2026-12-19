// Downstream fork and builder classification, validation, and freshness rules.
// Shared between scripts/build-downstream.mjs, unit tests, and site pages.

export const STALE_AFTER_MS = 14 * 24 * 60 * 60 * 1000;
export const FORK_CLASSIFICATIONS = ['diverged', 'contribution-vehicle', 'unavailable', 'archived'];
export const COMPARE_STATUSES = ['ahead', 'behind', 'diverged', 'identical', 'unavailable'];
export const FEED_STATUSES = ['available', 'partial', 'unavailable'];

const ISO_TIMESTAMP_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;

function assertKeys(value, expected, label) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).sort().join() !== [...expected].sort().join()
  ) {
    throw new Error(`Invalid ${label} fields`);
  }
}

function assertTimestamp(value, label) {
  if (typeof value !== 'string' || !ISO_TIMESTAMP_RE.test(value) || !Number.isFinite(Date.parse(value))) {
    throw new Error(`Invalid ${label}`);
  }
}

function assertNonEmptyString(value, label) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Invalid ${label}`);
  }
}

function assertStringArray(value, label) {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string' && item.trim())) {
    throw new Error(`Invalid ${label}`);
  }
}

function assertNonNegativeInt(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`Invalid ${label}`);
  }
}

/**
 * Classify a fork from its GitHub compare metrics.
 * Never zero-fills missing/error comparisons: null or invalid counts classify as 'unavailable'.
 */
export function classifyFork({aheadBy, behindBy, compareStatus, archived = false}) {
  if (archived === true) return 'archived';
  if (
    compareStatus === 'unavailable' ||
    compareStatus === 'error' ||
    !Number.isSafeInteger(aheadBy) ||
    !Number.isSafeInteger(behindBy) ||
    aheadBy < 0 ||
    behindBy < 0
  ) {
    return 'unavailable';
  }
  return aheadBy > 0 ? 'diverged' : 'contribution-vehicle';
}

/**
 * Check whether an owner or owner/repo is excluded or opted out (case-insensitive).
 */
export function isExcludedTarget(owner, fullName, curated) {
  const ownerLower = String(owner ?? '').toLowerCase();
  const fullLower = String(fullName ?? '').toLowerCase();
  const excludedOwners = new Set((curated?.excluded_owners ?? []).map((x) => x.toLowerCase()));
  const optOut = new Set((curated?.opt_out ?? []).map((x) => x.toLowerCase()));
  return excludedOwners.has(ownerLower) || optOut.has(ownerLower) || optOut.has(fullLower);
}

/**
 * Check whether an owner or owner/repo opted out (case-insensitive).
 */
export function isOptedOut(ownerOrFullName, optOutList = []) {
  const target = String(ownerOrFullName ?? '').toLowerCase();
  const owner = target.includes('/') ? target.split('/')[0] : target;
  const set = new Set(optOutList.map((x) => x.toLowerCase()));
  return set.has(target) || set.has(owner);
}

/**
 * Summarize fork classifications for a single upstream repository.
 */
export function summarizeRepoForks(forks) {
  let diverged = 0;
  let contribution_vehicles = 0;
  let unavailable = 0;
  let archived = 0;
  for (const fork of forks) {
    if (fork.classification === 'diverged') diverged += 1;
    else if (fork.classification === 'contribution-vehicle') contribution_vehicles += 1;
    else if (fork.classification === 'unavailable') unavailable += 1;
    else if (fork.classification === 'archived') archived += 1;
  }
  return {
    total_active: diverged + contribution_vehicles + unavailable,
    diverged,
    contribution_vehicles,
    unavailable,
    archived,
  };
}

/**
 * Summarize org-wide totals across tracked repositories.
 * Returns null counts when no repository data is available (never zero-filled).
 */
export function summarizeTotals(feed) {
  const repos = Array.isArray(feed?.repos) ? feed.repos : [];
  if (!feed || feed.status === 'unavailable' || repos.length === 0) {
    return {
      status: 'unavailable',
      total_repos: repos.length,
      available_repos: 0,
      unavailable_repos: repos.length,
      total_active: null,
      diverged: null,
      contribution_vehicles: null,
      unavailable_forks: null,
    };
  }
  let availableRepos = 0;
  let unavailableRepos = 0;
  let totalActive = 0;
  let diverged = 0;
  let contributionVehicles = 0;
  let unavailableForks = 0;

  for (const repo of repos) {
    if (repo.status !== 'available' || !repo.summary) {
      unavailableRepos += 1;
      continue;
    }
    availableRepos += 1;
    totalActive += repo.summary.total_active;
    diverged += repo.summary.diverged;
    contributionVehicles += repo.summary.contribution_vehicles;
    unavailableForks += repo.summary.unavailable;
  }

  if (availableRepos === 0) {
    return {
      status: 'unavailable',
      total_repos: repos.length,
      available_repos: 0,
      unavailable_repos: unavailableRepos,
      total_active: null,
      diverged: null,
      contribution_vehicles: null,
      unavailable_forks: null,
    };
  }

  return {
    status: unavailableRepos > 0 || unavailableForks > 0 ? 'partial' : 'available',
    total_repos: repos.length,
    available_repos: availableRepos,
    unavailable_repos: unavailableRepos,
    total_active: totalActive,
    diverged,
    contribution_vehicles: contributionVehicles,
    unavailable_forks: unavailableForks,
  };
}

/**
 * Compute freshness and availability warnings for a downstream snapshot.
 */
export function downstreamWarnings(feed, now = Date.now()) {
  const warnings = [];
  if (!feed || feed.status === 'unavailable') {
    warnings.push({
      kind: 'unavailable',
      message: 'Downstream fork data is unavailable. Unavailable data is never counted as zero forks.',
    });
    return warnings;
  }

  const generatedMs = Date.parse(feed.generated_at);
  if (!Number.isFinite(generatedMs) || now - generatedMs > STALE_AFTER_MS) {
    warnings.push({
      kind: 'stale',
      message: 'This downstream fork snapshot is more than 14 days old. Counts and ahead/behind states may be stale.',
    });
  }

  const totals = summarizeTotals(feed);
  if (totals.status === 'unavailable') {
    warnings.push({
      kind: 'unavailable',
      message: 'All tracked repositories failed to load in this snapshot. Missing data is not zero forks.',
    });
  } else if (totals.unavailable_repos > 0 || totals.unavailable_forks > 0) {
    const parts = [];
    if (totals.unavailable_repos > 0) {
      parts.push(`${totals.unavailable_repos} ${totals.unavailable_repos === 1 ? 'repository' : 'repositories'} could not be fetched`);
    }
    if (totals.unavailable_forks > 0) {
      parts.push(`${totals.unavailable_forks} fork ${totals.unavailable_forks === 1 ? 'comparison' : 'comparisons'} returned unavailable`);
    }
    warnings.push({
      kind: 'partial',
      message: `Partial snapshot: ${parts.join(' and ')}. Unavailable items are labelled rather than counted as zero.`,
    });
  }

  return warnings;
}

/**
 * Enrich curated featured builder entries with automated fork and repo metadata.
 */
export function enrichFeatured(curated, feed) {
  const optOut = curated?.opt_out ?? [];
  const forkMap = new Map(
    (feed?.forks ?? []).map((f) => [`${f.upstream_repo.toLowerCase()}:${f.full_name.toLowerCase()}`, f]),
  );
  const ownMap = new Map((feed?.own_repos ?? []).map((r) => [r.full_name.toLowerCase(), r]));
  const feedUnavailable = !feed || feed.status === 'unavailable';

  return (curated?.featured ?? [])
    .filter((entry) => {
      if (isOptedOut(entry.id, optOut)) return false;
      const linkOwner = entry.link?.match(/github\.com\/([^/]+)/i)?.[1];
      if (linkOwner && isOptedOut(linkOwner, optOut)) return false;
      return true;
    })
    .map((entry) => {
      const forks = (entry.forks ?? [])
        .filter((f) => !isOptedOut(f.full_name, optOut))
        .map((f) => {
          const matched = forkMap.get(`${f.upstream_repo.toLowerCase()}:${f.full_name.toLowerCase()}`);
          return {
            upstream_repo: f.upstream_repo,
            full_name: f.full_name,
            branch: f.branch ?? matched?.branch ?? null,
            data: feedUnavailable ? null : matched ?? null,
          };
        });
      const ownRepos = (entry.own_repos ?? [])
        .filter((r) => !isOptedOut(r.full_name, optOut))
        .map((r) => ({
          full_name: r.full_name,
          note: r.note ?? null,
          data: feedUnavailable ? null : ownMap.get(r.full_name.toLowerCase()) ?? null,
        }));
      return {
        ...entry,
        forks,
        own_repos: ownRepos,
      };
    });
}

export function validateCuratedConfig(curated) {
  assertKeys(
    curated,
    ['schema', 'tracking_index_url', 'opt_out_url', 'repos', 'excluded_owners', 'opt_out', 'featured'],
    'curated config',
  );
  if (curated.schema !== 1) throw new Error('Invalid curated schema');
  assertNonEmptyString(curated.tracking_index_url, 'tracking_index_url');
  assertNonEmptyString(curated.opt_out_url, 'opt_out_url');
  assertStringArray(curated.repos, 'repos');
  if (curated.repos.length === 0) throw new Error('repos must not be empty');
  assertStringArray(curated.excluded_owners, 'excluded_owners');
  assertStringArray(curated.opt_out, 'opt_out');
  if (!Array.isArray(curated.featured)) throw new Error('Invalid featured');
  for (const entry of curated.featured) {
    assertKeys(
      entry,
      ['id', 'name', 'what_they_build', 'link', 'tracking_issue', 'forks', 'own_repos'],
      'featured entry',
    );
    assertNonEmptyString(entry.id, 'featured.id');
    assertNonEmptyString(entry.name, 'featured.name');
    assertNonEmptyString(entry.what_they_build, 'featured.what_they_build');
    assertNonEmptyString(entry.link, 'featured.link');
    if (entry.tracking_issue !== null) assertNonEmptyString(entry.tracking_issue, 'featured.tracking_issue');
    if (!Array.isArray(entry.forks)) throw new Error('Invalid featured.forks');
    for (const f of entry.forks) {
      if (!f || typeof f !== 'object' || Array.isArray(f)) throw new Error('Invalid featured.fork');
      const keys = Object.keys(f).sort().join();
      if (keys !== 'full_name,upstream_repo' && keys !== 'branch,full_name,upstream_repo') {
        throw new Error('Invalid featured.fork fields');
      }
      assertNonEmptyString(f.upstream_repo, 'featured.fork.upstream_repo');
      assertNonEmptyString(f.full_name, 'featured.fork.full_name');
      if ('branch' in f) assertNonEmptyString(f.branch, 'featured.fork.branch');
    }
    if (!Array.isArray(entry.own_repos)) throw new Error('Invalid featured.own_repos');
    for (const r of entry.own_repos) {
      if (!r || typeof r !== 'object' || Array.isArray(r)) throw new Error('Invalid featured.own_repo');
      const keys = Object.keys(r).sort().join();
      if (keys !== 'full_name' && keys !== 'full_name,note') {
        throw new Error('Invalid featured.own_repo fields');
      }
      assertNonEmptyString(r.full_name, 'featured.own_repo.full_name');
      if ('note' in r) assertNonEmptyString(r.note, 'featured.own_repo.note');
    }
  }
  return curated;
}

export function validateDownstreamFeed(feed) {
  assertKeys(feed, ['schema', 'org', 'generated_at', 'status', 'repos', 'forks', 'own_repos'], 'feed');
  if (feed.schema !== 1) throw new Error('Invalid feed schema');
  assertNonEmptyString(feed.org, 'feed.org');
  assertTimestamp(feed.generated_at, 'feed.generated_at');
  if (!FEED_STATUSES.includes(feed.status)) throw new Error('Invalid feed.status');
  if (!Array.isArray(feed.repos) || !Array.isArray(feed.forks) || !Array.isArray(feed.own_repos)) {
    throw new Error('Invalid feed arrays');
  }

  for (const repo of feed.repos) {
    assertKeys(repo, ['repo', 'default_branch', 'html_url', 'status', 'forks_count', 'excluded_count', 'summary'], 'repo');
    assertNonEmptyString(repo.repo, 'repo.repo');
    assertNonEmptyString(repo.html_url, 'repo.html_url');
    if (repo.status !== 'available' && repo.status !== 'unavailable') {
      throw new Error('Invalid repo.status');
    }
    if (repo.status === 'unavailable') {
      if (repo.default_branch !== null || repo.forks_count !== null || repo.excluded_count !== null || repo.summary !== null) {
        throw new Error('Unavailable repo must not zero-fill counts');
      }
    } else {
      assertNonEmptyString(repo.default_branch, 'repo.default_branch');
      assertNonNegativeInt(repo.forks_count, 'repo.forks_count');
      assertNonNegativeInt(repo.excluded_count, 'repo.excluded_count');
      assertKeys(
        repo.summary,
        ['total_active', 'diverged', 'contribution_vehicles', 'unavailable', 'archived'],
        'repo.summary',
      );
      for (const value of Object.values(repo.summary)) {
        assertNonNegativeInt(value, 'repo.summary count');
      }
    }
  }

  for (const fork of feed.forks) {
    assertKeys(
      fork,
      [
        'owner',
        'repo',
        'full_name',
        'upstream_repo',
        'branch',
        'fork_date',
        'last_push',
        'ahead_by',
        'behind_by',
        'compare_status',
        'classification',
        'archived',
        'html_url',
        'commit_subjects',
        'files_changed',
      ],
      'fork',
    );
    assertNonEmptyString(fork.owner, 'fork.owner');
    assertNonEmptyString(fork.repo, 'fork.repo');
    assertNonEmptyString(fork.full_name, 'fork.full_name');
    assertNonEmptyString(fork.upstream_repo, 'fork.upstream_repo');
    assertNonEmptyString(fork.branch, 'fork.branch');
    assertTimestamp(fork.fork_date, 'fork.fork_date');
    if (fork.last_push !== null) assertTimestamp(fork.last_push, 'fork.last_push');
    if (!COMPARE_STATUSES.includes(fork.compare_status)) throw new Error('Invalid fork.compare_status');
    if (!FORK_CLASSIFICATIONS.includes(fork.classification)) throw new Error('Invalid fork.classification');
    if (typeof fork.archived !== 'boolean') throw new Error('Invalid fork.archived');
    assertNonEmptyString(fork.html_url, 'fork.html_url');
    if (!Array.isArray(fork.commit_subjects) || !fork.commit_subjects.every((s) => typeof s === 'string')) {
      throw new Error('Invalid fork.commit_subjects');
    }
    if (!Array.isArray(fork.files_changed) || !fork.files_changed.every((s) => typeof s === 'string')) {
      throw new Error('Invalid fork.files_changed');
    }
    const expected = classifyFork({
      aheadBy: fork.ahead_by,
      behindBy: fork.behind_by,
      compareStatus: fork.compare_status,
      archived: fork.archived,
    });
    if (fork.classification !== expected) {
      throw new Error(`Fork ${fork.full_name} classification mismatch: expected ${expected}, got ${fork.classification}`);
    }
    if (fork.classification === 'unavailable' && (fork.ahead_by !== null || fork.behind_by !== null)) {
      throw new Error('Unavailable fork must have null ahead/behind counts');
    }
  }

  for (const own of feed.own_repos) {
    assertKeys(own, ['full_name', 'html_url', 'description', 'last_push', 'status'], 'own_repo');
    assertNonEmptyString(own.full_name, 'own_repo.full_name');
    assertNonEmptyString(own.html_url, 'own_repo.html_url');
    if (own.description !== null && typeof own.description !== 'string') {
      throw new Error('Invalid own_repo.description');
    }
    if (own.last_push !== null) assertTimestamp(own.last_push, 'own_repo.last_push');
    if (own.status !== 'available' && own.status !== 'unavailable') {
      throw new Error('Invalid own_repo.status');
    }
  }

  return feed;
}

export function formatAheadBehind(fork) {
  if (!fork || fork.classification === 'unavailable' || fork.ahead_by === null || fork.behind_by === null) {
    return 'Unavailable';
  }
  return `${fork.ahead_by.toLocaleString()} ahead, ${fork.behind_by.toLocaleString()} behind`;
}

export function formatIsoDate(value) {
  if (!value) return 'Unavailable';
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return 'Unavailable';
  return new Date(parsed).toISOString().slice(0, 10);
}
