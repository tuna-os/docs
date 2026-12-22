import {describe, expect, it} from 'vitest';
import snapshot from './release-downloads.json';
import {
  RELEASE_DOWNLOAD_REPOS,
  formatDownloadCount,
  releaseDownloadWarnings,
  summarizeReleaseDownloads,
  validateReleaseDownloads,
} from './release-downloads.mjs';

describe('release downloads snapshot', () => {
  it('validates against the public release downloads schema', () => {
    const now = Date.parse(snapshot.generated_at) + 1000;
    expect(() => validateReleaseDownloads(snapshot, now)).not.toThrow();
    expect(snapshot.repos.map((r) => r.id)).toEqual(RELEASE_DOWNLOAD_REPOS.map((r) => r.id));
  });

  it('summarizes available repos without turning unavailable values into zero', () => {
    const now = Date.parse(snapshot.generated_at) + 1000;
    const summary = summarizeReleaseDownloads(snapshot, now);
    expect(summary.valid).toBe(true);
    expect(summary.totalRepos).toBe(RELEASE_DOWNLOAD_REPOS.length);
    expect(summary.totalDownloads).not.toBeNull();
    expect(formatDownloadCount(null)).toBe('Unavailable');
    expect(formatDownloadCount(0)).toBe('0');
  });

  it('warns about a stale or invalid snapshot and never reports it as zero', () => {
    const generated = Date.parse(snapshot.generated_at);
    const days = 24 * 60 * 60 * 1000;
    expect(releaseDownloadWarnings(snapshot, generated + 3 * days).join(' ')).toMatch(/48 hours old/);
    expect(releaseDownloadWarnings({}, generated)).toEqual([
      'Release download counts are unavailable. Missing data is not zero downloads.',
    ]);
    expect(summarizeReleaseDownloads({}, generated).totalDownloads).toBeNull();
  });
});
