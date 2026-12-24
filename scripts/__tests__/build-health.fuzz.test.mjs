#!/usr/bin/env node

// Fuzz test for parseBuildHealth, which reads a remote feed. See lib/fuzz.mjs
// for the generator and its FUZZ_SEED and FUZZ_RUNS.
//
// Usage:
//   node scripts/__tests__/build-health.fuzz.test.mjs

import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {parseBuildHealth, requiredBuildTargets} from '../../src/data/build-health.mjs';
import coverage from '../../src/data/build-health-required.json' with {type: 'json'};
import {fuzzTokens} from './lib/fuzz.mjs';

const NOW = Date.parse('2026-10-10T12:00:00Z');
const AT = new Date(NOW).toISOString();
const DIGEST = `sha256:${'b'.repeat(64)}`;

// A valid feed. The first row is healthy, so that the evidence, attempt and
// publication fields are there to be mutated.
const rows = requiredBuildTargets.map((target) => ({
  target, required: true, scheduled: true, latestAttempt: null, lastVerifiedPublication: null,
  packageReadiness: {status: 'missing', measuredAt: null, evidence: []},
  contractStatus: 'missing', status: 'missing', reasons: ['required-attempt-missing'], measuredAt: null,
}));
rows[0] = {
  ...rows[0], status: 'healthy', contractStatus: 'pass', measuredAt: AT, reasons: [],
  packageReadiness: {status: 'healthy', measuredAt: AT, factoryDigest: DIGEST, contractDigest: DIGEST,
    evidence: [{url: 'https://github.com/tuna-os/tunaos-packages/actions/runs/2', digest: DIGEST}]},
  latestAttempt: {
    identity: {repository: 'tuna-os/tunaOS', workflow: '.github/workflows/albacore.yml',
      runId: 1, runAttempt: 1, sourceRevision: 'a'.repeat(40), startedAt: AT},
    status: 'success', measuredAt: AT, imageDigest: DIGEST,
    evidence: [{url: 'https://github.com/tuna-os/tunaOS/actions/runs/1', digest: DIGEST}],
  },
  lastVerifiedPublication: {repository: 'ghcr.io/tuna-os/albacore', tag: 'base-hwe', digest: DIGEST,
    evidence: [`https://ghcr.io/tuna-os/albacore@${DIGEST}`]},
};
const FEED = JSON.stringify({
  schemaVersion: 1, kind: 'build-health', generatedAt: AT, sourceRevision: 'a'.repeat(40),
  coverageDigest: coverage.coverageDigest,
  collection: {status: 'available', sources: [{id: 'tunaos', repository: 'tuna-os/tunaOS', status: 'available', evidence: []}]},
  freshnessPolicy: {buildSeconds: 172800, feedSeconds: 3600},
  targets: rows,
});

// Where each scalar member value of the feed starts and ends.
const VALUES = [...FEED.matchAll(/(?<=":)(?:"(?:[^"\\]|\\.)*"|true|false|null|\d+)/g)]
  .map((match) => [match.index, match.index + match[0].length]);
// The top-level fields and the healthy row. The other rows are all alike.
const HEAD = FEED.indexOf('"target":', FEED.indexOf('"target":') + 1);
const HEAD_VALUES = VALUES.filter(([start]) => start < HEAD);
// Where JSON allows whitespace: before, between and after the feed's tokens.
const GAPS = [0, ...[...FEED.matchAll(/"[^"]*"|[{}[\]:,]|[^"{}[\]:,]+/g)].map((match) => match.index + match[0].length)];
// Where each character of each string in the feed is, keys included.
const CHARACTERS = [...FEED.matchAll(/"[^"]*"/g)]
  .flatMap((match) => Array.from({length: match[0].length - 2}, (_, i) => match.index + 1 + i));
// Fields that may hold another value, each with a way to make one from a number.
const FREE = [
  ['runId', (n) => n + 1],
  ['runAttempt', (n) => n + 1],
  ['sourceRevision', (n) => n.toString(16).padStart(40, '0')],
  ['id', (n) => `source-${n}`],
  ['buildSeconds', () => 172800],
  ['feedSeconds', (n) => 1 + n % 86400],
];
const escaped = (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`;

const GROUPS = [
  ['{', '}', '[', ']', ':', ',', '"', ' ', '\t', '\n', '\r'],
  ['"', '\\', '\\"', '\\\\', '\\/', '\\n', '\\x', 'a', '\0', '\n', '\ud800', '🐟', '\ufeff', '\u00a0'],
  ['"', '\\u', '\\u0061', '\\u00', '\\ud800', '\\udc00', '\\u0000', '0', 'a', 'F', 'g'],
  ['-', '+', '.', 'e', 'E', '0', '1', '9', '1e999', '-0', '9007199254740993', ','],
  ['true', 'false', 'null', 'NaN', 'Infinity', 'undefined', 'tru', ',', ' '],
  ['{', '}', ':', ',', '"a":', '"\\u0061":', '"__proto__":', '"constructor":', '1', '{}'],
  ['['.repeat(8), ']'.repeat(8), '{"a":'.repeat(8), '}'.repeat(8), '['.repeat(30), '[', ']', '0'],
  ['"schemaVersion":', '"target":', '"evidence":', '"url":', '"https://', 'github.com', '@', '%', '/..', '"', '{', '}', '[]', ',', '1'],
];

// Returns the parsed feed, or undefined when the input is rejected as it should be.
function check(input) {
  let feed;
  try {
    feed = parseBuildHealth(input, NOW);
  } catch (error) {
    assert.equal(error.constructor, Error, `threw ${error.stack}`);
    assert.equal(error.message, 'Invalid build health feed');
    return undefined;
  }
  // JSON.parse throws here if the parser accepted text that is not JSON.
  assert.deepStrictEqual(feed, JSON.parse(input));
  return feed;
}

test('parseBuildHealth rejects token soup with its own error', () => {
  for (const input of ['', ' ', '"', '"\\', '{', '[', '{"a"', '{"a":', '\ufeff{}', '['.repeat(100000), '{"a":'.repeat(100000)]) {
    check(input);
  }
  fuzzTokens(GROUPS, check);
});

// Calls mutate with each fuzz input and a number that spreads the edits over the
// feed without a second random source.
function mutations(mutate) {
  let run = 0;
  fuzzTokens(GROUPS, (tokens) => {
    const spread = Math.imul(++run, 0x9e3779b1) >>> 0;
    mutate(tokens, spread, run);
  });
}

test('parseBuildHealth holds on mutations of a valid feed', () => {
  assert.ok(check(FEED), 'the unmutated feed is not accepted');
  mutations((tokens, spread, run) => {
    const values = spread & 2 ? HEAD_VALUES : VALUES;
    const [start, end] = values[(spread >>> 8) % values.length];
    const at = (spread >>> 4) % (spread & 4 ? HEAD : FEED.length);
    check([
      // Another value for one member.
      () => FEED.slice(0, start) + tokens + FEED.slice(end),
      // The same, as a string, which gets as far as the validator.
      () => FEED.slice(0, start) + JSON.stringify(tokens) + FEED.slice(end),
      // Another member after one.
      () => `${FEED.slice(0, end)},${tokens}${FEED.slice(end)}`,
      // Text inserted or overwritten anywhere, or the rest cut off.
      () => FEED.slice(0, at) + tokens + FEED.slice(at + (spread >>> 28)),
      () => FEED.slice(0, at) + tokens,
    ][run % 5]());
  });
});

// Random edits are almost never valid, so these are valid by construction. An
// accepted feed costs a full validation and comparison, so take every tenth run.
test('parseBuildHealth accepts a feed that is written or filled in another way', () => {
  mutations((tokens, spread, run) => {
    if (run % 10 !== 1) return;
    const at = (list) => list[(spread >>> 8) % list.length];
    const mutant = [
      // Whitespace between two tokens.
      () => {
        const gap = at(GAPS);
        const space = Array.from(tokens, (c) => ' \t\r\n'[c.charCodeAt(0) % 4]).join('');
        return FEED.slice(0, gap) + space + FEED.slice(gap);
      },
      // One character of a string, written as its escape.
      () => {
        const i = at(CHARACTERS);
        return FEED.slice(0, i) + escaped(FEED[i]) + FEED.slice(i + 1);
      },
      // Another value for a free field.
      () => {
        const [field, make] = at(FREE);
        const member = new RegExp(`(?<="${field}":)(?:"[^"]*"|\\d+)`);
        assert.match(FEED, member);
        return FEED.replace(member, JSON.stringify(make(spread)));
      },
    ][(run - 1) / 10 % 3]();
    assert.ok(check(mutant), `a valid feed was rejected: ${mutant.slice(0, 2000)}`);
  });
});

// JSON.parse keeps only the last of two equal keys, so the scan must reject them.
test('parseBuildHealth rejects a repeated key', () => {
  mutations((tokens, spread, run) => {
    if (run % 10 !== 1) return;
    const [start, end] = VALUES[(spread >>> 8) % VALUES.length];
    const key = /"([^"]+)":$/.exec(FEED.slice(0, start))[1];
    // Every other time, the repeat is spelled with an escape.
    const repeat = spread & 0x10000 ? escaped(key[0]) + key.slice(1) : key;
    const mutant = `${FEED.slice(0, end)},"${repeat}":${FEED.slice(start, end)}${FEED.slice(end)}`;
    assert.equal(check(mutant), undefined, `accepted a repeated key "${repeat}"`);
  });
});
