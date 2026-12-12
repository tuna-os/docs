import {describe, expect, it} from 'vitest';
import snapshot from './release-downloads.json';
import {
  RELEASE_DOWNLOAD_REPOS,
  formatDownloadCount,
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
});
