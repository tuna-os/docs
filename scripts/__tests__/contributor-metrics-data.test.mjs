// contributor-metrics-data.test.mjs — guards the committed contributor-metrics
// snapshot: schema-valid, non-unavailable, and bots excluded from human counts.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  classifyContributor,
  isHumanContributor,
  validateContributorMetrics,
} from '../../src/data/contributor-metrics.mjs';

const feed = JSON.parse(
  readFileSync(new URL('../../src/data/contributor-metrics.json', import.meta.url), 'utf8'),
);
validateContributorMetrics(feed, Math.max(Date.now(), Date.parse(feed.generated_at)));
assert.ok(feed.status === 'available' || feed.status === 'partial');
assert.ok(feed.totals.unique_humans > 0);
assert.ok(feed.months.length > 0);

for (const bot of feed.bot_accounts) {
  assert.equal(
    isHumanContributor(bot.login, bot.type),
    false,
    `${bot.login} in bot_accounts must not pass isHumanContributor`,
  );
  assert.equal(classifyContributor(bot.login, bot.type), 'bot');
}

console.log(
  `contributor-metrics-data tests: OK (${feed.totals.unique_humans} humans, ${feed.totals.unique_bots} bots across ${feed.months.length} months)`,
);
