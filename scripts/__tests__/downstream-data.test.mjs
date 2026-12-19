// downstream-data.test.mjs — guards the committed curated config and generated
// downstream fork snapshot: valid schema, no excluded/opted-out owners, and
// consistent classification.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  isExcludedTarget,
  validateCuratedConfig,
  validateDownstreamFeed,
} from '../../src/data/downstream.mjs';

const curated = JSON.parse(
  readFileSync(new URL('../../src/data/downstream-curated.json', import.meta.url), 'utf8'),
);
validateCuratedConfig(curated);

const feed = JSON.parse(
  readFileSync(new URL('../../src/data/downstream-forks.json', import.meta.url), 'utf8'),
);
validateDownstreamFeed(feed);

for (const fork of feed.forks) {
  assert.equal(
    isExcludedTarget(fork.owner, fork.full_name, curated),
    false,
    `${fork.full_name} must not appear when excluded or opted out`,
  );
}

console.log(
  `downstream-data tests: OK (${feed.forks.length} forks across ${feed.repos.length} repos, ${curated.featured.length} featured)`,
);
