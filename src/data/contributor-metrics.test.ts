import {describe, expect, it} from 'vitest';
import snapshot from './contributor-metrics.json';
import {
  STALE_AFTER_MS,
  contributorMetricsWarnings,
  formatMetricCount,
  summarizeContributorMetrics,
  validateContributorMetrics,
} from './contributor-metrics.mjs';

describe('contributor-metrics data', () => {
  it('validates the committed snapshot', () => {
    const feed = validateContributorMetrics(snapshot, Date.parse(snapshot.generated_at));
    expect(feed.org).toBe('tuna-os');
    expect(feed.status).toBe('available');
    expect(feed.totals.unique_humans).toBeGreaterThan(0);
    expect(feed.months.length).toBeGreaterThan(0);
  });

  it('labels missing and stale snapshots instead of showing zero', () => {
    expect(formatMetricCount(null)).toBe('Unavailable');
    expect(formatMetricCount(0)).toBe('0');
    expect(summarizeContributorMetrics(null).status).toBe('unavailable');
    expect(contributorMetricsWarnings(null)[0]).toMatch(/Missing data is not zero/);

    const staleAt = Date.parse(snapshot.generated_at) + STALE_AFTER_MS + 1000;
    const summary = summarizeContributorMetrics(snapshot, staleAt);
    expect(summary.stale).toBe(true);
    expect(summary.warnings.join(' ')).toMatch(/more than 8 days old/);
  });
});
