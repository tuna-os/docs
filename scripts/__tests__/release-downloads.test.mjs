import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  RELEASE_DOWNLOAD_REPOS,
  RELEASE_DOWNLOAD_STALE_MS,
  aggregateRepoReleases,
  buildReleaseDownloadsSnapshot,
  formatDownloadCount,
  isUserFacingAsset,
  releaseDownloadWarnings,
  summarizeReleaseDownloads,
  validateReleaseDownloads,
} from '../../src/data/release-downloads.mjs';
import {collectReleaseDownloads} from '../build-release-downloads.mjs';

const byId = Object.fromEntries(RELEASE_DOWNLOAD_REPOS.map((r) => [r.id, r]));
const now = Date.parse('2026-12-12T12:00:00Z');

// 1. Explicit allowlist / CI asset exclusion checks per repository.
assert.equal(isUserFacingAsset(byId.installer, 'org.bootcinstaller.Installer.flatpak'), true);
assert.equal(isUserFacingAsset(byId.installer, 'org.bootcinstaller.Installer-aarch64.flatpak'), true);
assert.equal(isUserFacingAsset(byId.installer, 'org.bootcinstaller.Installer.Devel.flatpak'), true);
assert.equal(isUserFacingAsset(byId.installer, 'gnome.spdx.json'), false);
assert.equal(isUserFacingAsset(byId.installer, 'SHA256SUMS'), false);

assert.equal(isUserFacingAsset(byId['media-writer'], 'TunaOS-Media-Writer-Windows-x64.msi'), true);
assert.equal(isUserFacingAsset(byId['media-writer'], 'EscapeHatch.msix'), true);
assert.equal(isUserFacingAsset(byId['media-writer'], 'TunaOS-Media-Writer-macOS.dmg'), true);
assert.equal(isUserFacingAsset(byId['media-writer'], 'TunaOS-Media-Writer-Linux-x86_64.flatpak'), true);
assert.equal(isUserFacingAsset(byId['media-writer'], 'deployer-initramfs.img'), false);
assert.equal(isUserFacingAsset(byId['media-writer'], 'grubx64.efi'), false);
assert.equal(isUserFacingAsset(byId['media-writer'], 'boot-SHA256SUMS.sig'), false);
assert.equal(isUserFacingAsset(byId['media-writer'], 'signing.json'), false);

assert.equal(isUserFacingAsset(byId['iso-builder'], 'TunaOS-Media-Writer-macOS.dmg'), true);
assert.equal(isUserFacingAsset(byId['iso-builder'], 'signing.json'), false);

assert.equal(isUserFacingAsset(byId.tunaOS, 'flounder-gnome-13-x86_64.iso'), true);
assert.equal(isUserFacingAsset(byId.tunaOS, 'sbom-yellowfin-gnome-linux-amd64.spdx.json'), false);
assert.equal(isUserFacingAsset(byId.tunaOS, 'albacore-gnome-latest.png'), false);

assert.equal(isUserFacingAsset(byId.wootc, 'TunaOS-Installer.exe'), true);
assert.equal(isUserFacingAsset(byId.wootc, 'deployer-vmlinuz'), false);
assert.equal(isUserFacingAsset(byId.wootc, 'SHA256SUMS'), false);

// 2. Filtering and aggregation with fixture data (including drafts, CI assets, zero-download releases).
const installerAgg = aggregateRepoReleases(byId.installer, [
  {
    tag_name: 'v2026.11.25-draft',
    name: 'Draft release',
    draft: true,
    prerelease: false,
    published_at: null,
    html_url: 'https://github.com/tuna-os/installer/releases/tag/v2026.11.25-draft',
    assets: [{name: 'org.bootcinstaller.Installer.flatpak', download_count: 99, size: 1000}],
  },
  {
    tag_name: 'v2026.11.20-old',
    name: 'v2026.11.20-old',
    draft: false,
    prerelease: false,
    published_at: '2026-11-20T01:00:00Z',
    html_url: 'https://github.com/tuna-os/installer/releases/tag/v2026.11.20-old',
    assets: [
      {name: 'org.bootcinstaller.Installer.flatpak', download_count: 0, size: 7800000},
      {name: 'gnome.spdx.json', download_count: 2, size: 8000},
    ],
  },
  {
    tag_name: 'v2026.11.25-13b83601',
    name: 'v2026.11.25-13b83601',
    draft: false,
    prerelease: false,
    published_at: '2026-11-25T16:52:59Z',
    html_url: 'https://github.com/tuna-os/installer/releases/tag/v2026.11.25-13b83601',
    assets: [
      {name: 'org.bootcinstaller.Installer.flatpak', download_count: 30, size: 7802416},
      {name: 'org.bootcinstaller.Installer-aarch64.flatpak', download_count: 3, size: 7582776},
      {name: 'cosmic.spdx.json', download_count: 2, size: 2115565},
      {name: 'gnome.spdx.json', download_count: 2, size: 8903},
    ],
  },
]);

assert.equal(installerAgg.release_count, 2);
assert.equal(installerAgg.total_downloads, 33);
assert.equal(installerAgg.excluded_asset_count, 3);
assert.equal(installerAgg.excluded_downloads, 6);
assert.equal(installerAgg.releases[0].tag, 'v2026.11.25-13b83601');
assert.equal(installerAgg.releases[0].total_downloads, 33);
assert.equal(installerAgg.releases[1].tag, 'v2026.11.20-old');
assert.equal(installerAgg.releases[1].total_downloads, 0);

// Screenshot/SBOM-only releases in tunaOS are omitted when no user-facing ISO asset is present.
const tunaOsAgg = aggregateRepoReleases(byId.tunaOS, [
  {
    tag_name: 'gnome-20261210',
    draft: false,
    prerelease: false,
    published_at: '2026-12-10T00:00:00Z',
    assets: [
      {name: 'release-card.png', download_count: 20, size: 68},
      {name: 'sbom-yellowfin-gnome-linux-amd64.spdx.json', download_count: 5, size: 1000},
    ],
  },
  {
    tag_name: 'gnome-20260712',
    draft: false,
    prerelease: false,
    published_at: '2026-07-12T00:00:00Z',
    assets: [
      {name: 'flounder-gnome-13-x86_64.iso', download_count: 3, size: 2000000000},
      {name: 'release-card.png', download_count: 10, size: 68},
    ],
  },
]);
assert.equal(tunaOsAgg.release_count, 1);
assert.equal(tunaOsAgg.total_downloads, 3);
assert.equal(tunaOsAgg.excluded_asset_count, 3);
assert.equal(tunaOsAgg.excluded_downloads, 35);

// 3. Partial / unavailable handling never turns missing data into zero.
const partialSnapshot = buildReleaseDownloadsSnapshot(
  [
    {
      config: byId.installer,
      ok: true,
      releases: [
        {
          tag_name: 'v1',
          draft: false,
          prerelease: false,
          published_at: '2026-12-11T00:00:00Z',
          assets: [{name: 'org.bootcinstaller.Installer.flatpak', download_count: 5, size: 100}],
        },
      ],
    },
    {config: byId['media-writer'], ok: false, error: 'GitHub API HTTP 503'},
  ],
  now,
);

assert.equal(validateReleaseDownloads(partialSnapshot, now).status, 'partial');
assert.equal(partialSnapshot.repos[1].status, 'unavailable');
assert.equal(partialSnapshot.repos[1].total_downloads, null);
assert.equal(partialSnapshot.repos[1].release_count, null);
const partialSummary = summarizeReleaseDownloads(partialSnapshot, now);
assert.equal(partialSummary.status, 'partial');
assert.equal(partialSummary.totalDownloads, 5);
assert.equal(partialSummary.availableRepos, 1);
assert.equal(partialSummary.totalRepos, 2);
assert.match(releaseDownloadWarnings(partialSnapshot, now).join(' '), /unavailable/i);

const allUnavailable = buildReleaseDownloadsSnapshot(
  [
    {config: byId.installer, ok: false, error: 'HTTP 502'},
    {config: byId['media-writer'], ok: false, error: 'HTTP 502'},
  ],
  now,
);
assert.equal(validateReleaseDownloads(allUnavailable, now).status, 'unavailable');
assert.equal(summarizeReleaseDownloads(allUnavailable, now).totalDownloads, null);
assert.equal(formatDownloadCount(null), 'Unavailable');
assert.equal(formatDownloadCount(undefined), 'Unavailable');
assert.equal(formatDownloadCount(0), '0');
assert.match(releaseDownloadWarnings(allUnavailable, now).join(' '), /not zero downloads/);

// Stale warning triggers past 48 hours and stays silent inside 48 hours.
const freshSnapshot = buildReleaseDownloadsSnapshot([{config: byId.installer, ok: true, releases: []}], now);
assert.deepEqual(releaseDownloadWarnings(freshSnapshot, now), []);
assert.deepEqual(releaseDownloadWarnings(freshSnapshot, now + RELEASE_DOWNLOAD_STALE_MS), []);
assert.match(
  releaseDownloadWarnings(freshSnapshot, now + RELEASE_DOWNLOAD_STALE_MS + 1).join(' '),
  /more than 48 hours old/,
);

// Tampered snapshots fail validation.
for (const mutate of [
  (s) => (s.repos[0].total_downloads = 999),
  (s) => (s.status = 'unavailable'),
  (s) => (s.generated_at = '2026-12-13T00:00:00Z'),
  (s) => (s.repos[0] = {...s.repos[0], status: 'unavailable', total_downloads: 0}),
]) {
  const copy = structuredClone(partialSnapshot);
  mutate(copy);
  assert.throws(() => validateReleaseDownloads(copy, now));
}

// 4. Collector script test with mocked pagination and secret token isolation.
const pages = new Map([
  [
    'https://api.github.com/repos/tuna-os/installer/releases?per_page=100',
    {
      status: 200,
      headers: {link: '<https://api.github.com/repos/tuna-os/installer/releases?page=2>; rel="next"'},
      body: [
        {
          tag_name: 'v2',
          draft: false,
          prerelease: false,
          published_at: '2026-12-11T00:00:00Z',
          assets: [{name: 'org.bootcinstaller.Installer.flatpak', download_count: 6, size: 10}],
        },
      ],
    },
  ],
  [
    'https://api.github.com/repos/tuna-os/installer/releases?page=2',
    {
      status: 200,
      headers: {},
      body: [
        {
          tag_name: 'v1',
          draft: false,
          prerelease: false,
          published_at: '2026-12-10T00:00:00Z',
          assets: [
            {name: 'org.bootcinstaller.Installer.flatpak', download_count: 4, size: 10},
            {name: 'gnome.spdx.json', download_count: 2, size: 10},
          ],
        },
      ],
    },
  ],
]);

const seenAuth = [];
const collected = await collectReleaseDownloads({
  repos: [byId.installer, byId['media-writer']],
  token: 'ghp_secret_test_token',
  allowPartial: true,
  now,
  fetchImpl: async (url, options) => {
    seenAuth.push(options?.headers?.Authorization);
    const hit = pages.get(url);
    if (!hit) return new Response(null, {status: 503});
    return new Response(JSON.stringify(hit.body), {status: hit.status, headers: hit.headers});
  },
});

assert.equal(seenAuth[0], 'Bearer ghp_secret_test_token');
assert.equal(collected.status, 'partial');
assert.equal(collected.repos[0].total_downloads, 10);
assert.equal(collected.repos[1].status, 'unavailable');
assert.equal(collected.repos[1].total_downloads, null);
assert.equal(JSON.stringify(collected).includes('ghp_secret_test_token'), false);

await assert.rejects(() =>
  collectReleaseDownloads({
    repos: [byId.installer, byId['media-writer']],
    allowPartial: false,
    now,
    fetchImpl: async (url) => {
      const hit = pages.get(url);
      return hit
        ? new Response(JSON.stringify(hit.body), {status: hit.status, headers: hit.headers})
        : new Response(null, {status: 503});
    },
  }),
);

// 5. Committed snapshot on disk validates cleanly and contains no token strings.
const committedText = readFileSync(
  new URL('../../src/data/release-downloads.json', import.meta.url),
  'utf8',
);
const committed = JSON.parse(committedText);
validateReleaseDownloads(committed, Date.parse(committed.generated_at) + 1000);
assert.equal(committed.repos.length, RELEASE_DOWNLOAD_REPOS.length);
assert.ok(!committedText.includes('ghp_') && !committedText.includes('github_pat_'));

console.log('release downloads filtering, aggregation, validation, and collector tests pass');
