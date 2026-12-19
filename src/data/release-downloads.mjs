// Shared schema, allowlist filtering, aggregation, validation, and freshness
// helpers for GitHub Releases ISO and installer download metrics.
// Used by scripts/build-release-downloads.mjs at snapshot time, unit tests,
// and src/pages/metrics.tsx in the browser.

export const RELEASE_DOWNLOAD_STALE_MS = 48 * 3600 * 1000;

export const RELEASE_DOWNLOAD_REPOS = [
  {
    id: 'media-writer',
    repo: 'tuna-os/media-writer',
    label: 'Escape Hatch (Media Writer)',
    role: 'Current desktop installer and USB writer (Windows, macOS, Linux)',
    archived: false,
    assetPattern: /\.(msi|msix|dmg|flatpak)$/,
    patternDescription: '*.msi, *.msix, *.dmg, *.flatpak',
    excludedDescription:
      'SHA256SUMS, boot-SHA256SUMS*, signing.json, artifact-public-key.hex, shim-authorities.json, deployer-*, *.efi',
  },
  {
    id: 'installer',
    repo: 'tuna-os/installer',
    label: 'Native TunaOS Installer',
    role: 'Live-session Flatpak installer bundles (org.bootcinstaller.Installer)',
    archived: false,
    assetPattern: /^org\.bootcinstaller\.Installer(?:-[a-z0-9_]+)?(?:\.Devel)?\.flatpak$/,
    patternDescription: 'org.bootcinstaller.Installer*.flatpak',
    excludedDescription: '*.spdx.json SPDX SBOMs',
  },
  {
    id: 'iso-builder',
    repo: 'tuna-os/iso-builder',
    label: 'Media Writer (historical)',
    role: 'Earlier Escape Hatch / Media Writer releases before moving to tuna-os/media-writer',
    archived: false,
    assetPattern: /^TunaOS-Media-Writer-.*\.(msi|msix|dmg|flatpak)$/,
    patternDescription: 'TunaOS-Media-Writer-*.{msi,msix,dmg,flatpak}',
    excludedDescription: 'SHA256SUMS, signing.json',
  },
  {
    id: 'tunaOS',
    repo: 'tuna-os/tunaOS',
    label: 'TunaOS Live ISOs (historical)',
    role: 'Historical prebuilt ISOs (current ISOs are built in-browser or via Escape Hatch)',
    archived: false,
    assetPattern: /\.iso$/,
    patternDescription: '*.iso',
    excludedDescription: '*.spdx.json, *.png, matrix-provenance*, draft releases',
  },
  {
    id: 'wootc',
    repo: 'tuna-os/wootc',
    label: 'wootc Windows Installer (archived)',
    role: 'Legacy Windows installer superseded by Escape Hatch in tuna-os/media-writer',
    archived: true,
    assetPattern: /\.exe$/,
    patternDescription: '*.exe',
    excludedDescription: 'deployer-*, *.efi, SHA256SUMS*, native-SHA256SUMS, *.json, *.hex',
  },
];

function nonNegInt(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function isoTimestamp(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}

/**
 * Returns true if an asset filename matches the repository's explicit
 * user-facing allowlist pattern.
 */
export function isUserFacingAsset(repoConfig, assetName) {
  if (!repoConfig || !(repoConfig.assetPattern instanceof RegExp)) {
    throw Error('Invalid repository config');
  }
  if (typeof assetName !== 'string' || !assetName) return false;
  return repoConfig.assetPattern.test(assetName);
}

/**
 * Filters GitHub Releases API records for a single repository to non-draft
 * releases containing at least one user-facing asset, computing per-release
 * and total download counts while tallying excluded CI/metadata assets.
 */
export function aggregateRepoReleases(repoConfig, rawReleases) {
  if (!Array.isArray(rawReleases)) {
    throw Error(`Expected releases array for ${repoConfig?.repo ?? 'unknown'}`);
  }

  let excludedAssetCount = 0;
  let excludedDownloads = 0;
  const releases = [];

  for (const rel of rawReleases) {
    if (!rel || typeof rel !== 'object' || rel.draft === true) continue;

    const matchedAssets = [];
    for (const asset of rel.assets ?? []) {
      if (!asset || typeof asset !== 'object') continue;
      const name = typeof asset.name === 'string' ? asset.name : '';
      const downloads = nonNegInt(asset.download_count) ? asset.download_count : 0;
      const size = nonNegInt(asset.size) ? asset.size : 0;

      if (isUserFacingAsset(repoConfig, name)) {
        matchedAssets.push({name, downloads, size});
      } else {
        excludedAssetCount += 1;
        excludedDownloads += downloads;
      }
    }

    if (matchedAssets.length === 0) continue;

    matchedAssets.sort((a, b) => b.downloads - a.downloads || a.name.localeCompare(b.name));
    const releaseTotal = matchedAssets.reduce((sum, asset) => sum + asset.downloads, 0);
    const tag = String(rel.tag_name ?? '');

    releases.push({
      tag,
      name: String(rel.name || tag),
      url:
        typeof rel.html_url === 'string' && rel.html_url
          ? rel.html_url
          : `https://github.com/${repoConfig.repo}/releases/tag/${encodeURIComponent(tag)}`,
      published_at: typeof rel.published_at === 'string' ? rel.published_at : null,
      prerelease: Boolean(rel.prerelease),
      total_downloads: releaseTotal,
      assets: matchedAssets,
    });
  }

  releases.sort((a, b) => {
    const ta = a.published_at ? Date.parse(a.published_at) : -Infinity;
    const tb = b.published_at ? Date.parse(b.published_at) : -Infinity;
    if (tb !== ta) return tb - ta;
    return b.tag.localeCompare(a.tag);
  });

  const totalDownloads = releases.reduce((sum, rel) => sum + rel.total_downloads, 0);

  return {
    id: repoConfig.id,
    repo: repoConfig.repo,
    label: repoConfig.label,
    role: repoConfig.role,
    archived: Boolean(repoConfig.archived),
    status: 'available',
    error: null,
    pattern_description: repoConfig.patternDescription,
    excluded_description: repoConfig.excludedDescription,
    release_count: releases.length,
    total_downloads: totalDownloads,
    excluded_asset_count: excludedAssetCount,
    excluded_downloads: excludedDownloads,
    releases,
  };
}

/**
 * Builds an unavailable repository entry whose counts are strictly null (never zero).
 */
export function unavailableRepoEntry(repoConfig, error = 'GitHub Releases API fetch failed') {
  return {
    id: repoConfig.id,
    repo: repoConfig.repo,
    label: repoConfig.label,
    role: repoConfig.role,
    archived: Boolean(repoConfig.archived),
    status: 'unavailable',
    error: typeof error === 'string' && error ? error : 'GitHub Releases API fetch failed',
    pattern_description: repoConfig.patternDescription,
    excluded_description: repoConfig.excludedDescription,
    release_count: null,
    total_downloads: null,
    excluded_asset_count: null,
    excluded_downloads: null,
    releases: [],
  };
}

/**
 * Builds the complete snapshot payload from per-repository fetch outcomes.
 */
export function buildReleaseDownloadsSnapshot(repoResults, now = Date.now()) {
  if (!Array.isArray(repoResults) || repoResults.length === 0) {
    throw Error('Expected non-empty repoResults');
  }

  const repos = repoResults.map((entry) =>
    entry.ok
      ? aggregateRepoReleases(entry.config, entry.releases)
      : unavailableRepoEntry(entry.config, entry.error),
  );

  const availableCount = repos.filter((r) => r.status === 'available').length;
  const status =
    availableCount === repos.length
      ? 'available'
      : availableCount === 0
        ? 'unavailable'
        : 'partial';

  return {
    schema: 1,
    source: 'github-releases-api',
    refresh_cadence: 'manually',
    generated_at: new Date(now).toISOString(),
    status,
    repos,
  };
}

function checkKeys(value, expected) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).sort().join() !== [...expected].sort().join()
  ) {
    throw Error('Invalid release downloads fields');
  }
}

/**
 * Validates the snapshot payload structure and numerical invariants.
 */
export function validateReleaseDownloads(feed, now = Date.now()) {
  checkKeys(feed, ['generated_at', 'refresh_cadence', 'repos', 'schema', 'source', 'status']);
  if (feed.schema !== 1 || feed.source !== 'github-releases-api') {
    throw Error('Unsupported release downloads schema');
  }
  if (typeof feed.refresh_cadence !== 'string' || !feed.refresh_cadence) {
    throw Error('Invalid refresh_cadence');
  }
  if (!isoTimestamp(feed.generated_at)) throw Error('Invalid generated_at');
  if (Date.parse(feed.generated_at) > now + 300000) throw Error('Future snapshot timestamp');
  if (!['available', 'partial', 'unavailable'].includes(feed.status)) {
    throw Error('Invalid snapshot status');
  }
  if (!Array.isArray(feed.repos) || feed.repos.length === 0) {
    throw Error('Invalid repos array');
  }

  let availableCount = 0;
  for (const repo of feed.repos) {
    checkKeys(repo, [
      'archived',
      'error',
      'excluded_asset_count',
      'excluded_description',
      'excluded_downloads',
      'id',
      'label',
      'pattern_description',
      'release_count',
      'releases',
      'repo',
      'role',
      'status',
      'total_downloads',
    ]);
    if (typeof repo.id !== 'string' || !repo.id || typeof repo.repo !== 'string' || !repo.repo) {
      throw Error('Invalid repository identifier');
    }
    if (typeof repo.archived !== 'boolean') throw Error('Invalid archived flag');
    if (!['available', 'unavailable'].includes(repo.status)) {
      throw Error('Invalid repository status');
    }

    if (repo.status === 'unavailable') {
      if (
        repo.total_downloads !== null ||
        repo.release_count !== null ||
        repo.excluded_asset_count !== null ||
        repo.excluded_downloads !== null ||
        !Array.isArray(repo.releases) ||
        repo.releases.length !== 0
      ) {
        throw Error('Unavailable repository must use null counts and empty releases');
      }
      continue;
    }

    availableCount += 1;
    if (
      !nonNegInt(repo.total_downloads) ||
      !nonNegInt(repo.release_count) ||
      !nonNegInt(repo.excluded_asset_count) ||
      !nonNegInt(repo.excluded_downloads) ||
      !Array.isArray(repo.releases) ||
      repo.releases.length !== repo.release_count
    ) {
      throw Error('Invalid repository counts');
    }

    let repoSum = 0;
    for (const rel of repo.releases) {
      checkKeys(rel, ['assets', 'name', 'prerelease', 'published_at', 'tag', 'total_downloads', 'url']);
      if (typeof rel.tag !== 'string' || !rel.tag || typeof rel.url !== 'string' || !rel.url) {
        throw Error('Invalid release entry');
      }
      if (rel.published_at !== null && !isoTimestamp(rel.published_at)) {
        throw Error('Invalid release published_at');
      }
      if (typeof rel.prerelease !== 'boolean') throw Error('Invalid prerelease flag');
      if (!nonNegInt(rel.total_downloads) || !Array.isArray(rel.assets) || rel.assets.length === 0) {
        throw Error('Invalid release assets');
      }
      let relSum = 0;
      for (const asset of rel.assets) {
        checkKeys(asset, ['downloads', 'name', 'size']);
        if (typeof asset.name !== 'string' || !asset.name) throw Error('Invalid asset name');
        if (!nonNegInt(asset.downloads) || !nonNegInt(asset.size)) throw Error('Invalid asset counts');
        relSum += asset.downloads;
      }
      if (relSum !== rel.total_downloads) throw Error('Release download sum mismatch');
      repoSum += rel.total_downloads;
    }
    if (repoSum !== repo.total_downloads) throw Error('Repository download sum mismatch');
  }

  const expectedStatus =
    availableCount === feed.repos.length
      ? 'available'
      : availableCount === 0
        ? 'unavailable'
        : 'partial';
  if (feed.status !== expectedStatus) throw Error('Snapshot status mismatch');

  return feed;
}

/**
 * Summarizes totals across available repositories; returns null counts when unavailable.
 */
export function summarizeReleaseDownloads(feed, now = Date.now()) {
  try {
    validateReleaseDownloads(feed, now);
  } catch {
    return {
      valid: false,
      status: 'unavailable',
      totalDownloads: null,
      totalReleases: null,
      availableRepos: 0,
      totalRepos: RELEASE_DOWNLOAD_REPOS.length,
    };
  }

  const available = feed.repos.filter((repo) => repo.status === 'available');
  const hasAvailable = available.length > 0;
  return {
    valid: true,
    status: feed.status,
    totalDownloads: hasAvailable ? available.reduce((sum, repo) => sum + repo.total_downloads, 0) : null,
    totalReleases: hasAvailable ? available.reduce((sum, repo) => sum + repo.release_count, 0) : null,
    availableRepos: available.length,
    totalRepos: feed.repos.length,
  };
}

/**
 * Produces status warnings when the snapshot is stale, partial, or unavailable.
 */
export function releaseDownloadWarnings(feed, now = Date.now()) {
  const summary = summarizeReleaseDownloads(feed, now);
  if (!summary.valid || summary.status === 'unavailable') {
    return ['Release download counts are unavailable. Missing data is not zero downloads.'];
  }

  const warnings = [];
  if (now - Date.parse(feed.generated_at) > RELEASE_DOWNLOAD_STALE_MS) {
    warnings.push(
      'The release download snapshot is more than 48 hours old. Download counts may be stale.',
    );
  }
  if (summary.status === 'partial') {
    warnings.push(
      'Download data for one or more repositories is unavailable. Unavailable repositories are labelled and are not zero.',
    );
  }
  return warnings;
}

/**
 * Formats a count for display; null or undefined is labelled Unavailable, never zero.
 */
export function formatDownloadCount(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Unavailable';
  }
  return value.toLocaleString('en-US');
}
