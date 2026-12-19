import {describe, expect, it} from 'vitest';
import curated from './downstream-curated.json';
import snapshot from './downstream-forks.json';
import {
  classifyFork,
  downstreamWarnings,
  enrichFeatured,
  isExcludedTarget,
  summarizeTotals,
  validateCuratedConfig,
  validateDownstreamFeed,
} from './downstream.mjs';

describe('downstream classification and snapshot integrity', () => {
  it('classifies ahead/behind/unavailable/archived forks accurately without zero-filling', () => {
    expect(classifyFork({aheadBy: 5, behindBy: 4547, compareStatus: 'diverged'})).toBe('diverged');
    expect(classifyFork({aheadBy: 1, behindBy: 0, compareStatus: 'ahead'})).toBe('diverged');
    expect(classifyFork({aheadBy: 0, behindBy: 100, compareStatus: 'behind'})).toBe('contribution-vehicle');
    expect(classifyFork({aheadBy: 0, behindBy: 0, compareStatus: 'identical'})).toBe('contribution-vehicle');
    expect(classifyFork({aheadBy: null, behindBy: null, compareStatus: 'unavailable'})).toBe('unavailable');
    expect(classifyFork({aheadBy: 0, behindBy: 0, compareStatus: 'error'})).toBe('unavailable');
    expect(classifyFork({aheadBy: 2, behindBy: 10, compareStatus: 'diverged', archived: true})).toBe('archived');
  });

  it('validates curated config and generated snapshot without excluded owners', () => {
    expect(() => validateCuratedConfig(curated)).not.toThrow();
    expect(() => validateDownstreamFeed(snapshot)).not.toThrow();
    for (const fork of snapshot.forks) {
      expect(isExcludedTarget(fork.owner, fork.full_name, curated)).toBe(false);
    }
  });

  it('enriches featured builders and keeps totals honest', () => {
    const featured = enrichFeatured(curated, snapshot);
    expect(featured.length).toBeGreaterThan(0);
    const totals = summarizeTotals(snapshot);
    expect(totals.total_repos).toBe(curated.repos.length);
    expect(downstreamWarnings(snapshot, Date.parse(snapshot.generated_at) + 20 * 86400000).some((w) => w.kind === 'stale')).toBe(true);
  });
});
