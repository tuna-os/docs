// Facts on the install path that a page can state wrongly without breaking the
// build (#1002). Each check reads the authored pages, not their wording.

import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {syncedTrees} from '../synced-trees.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

function files(dir, pattern) {
  return readdirSync(join(ROOT, dir), {recursive: true, withFileTypes: true})
    .filter((entry) => entry.isFile() && pattern.test(entry.name))
    .map((entry) => relative(ROOT, join(entry.parentPath, entry.name)));
}

const docs = files('docs', /\.mdx?$/);

// The Albacore GNOME installer image is 16,647,209,472 bytes, so it does not
// fit on a 16 GB stick.
const MIN_STICK_GB = 32;
const STICK_SIZE = /\b(\d+) ?GB (?:or (?:more|larger)\b(?! of RAM)|USB stick\b)/gi;
const stickSizes = (text) =>
  text.split('\n')
    .filter((line) => /\bsticks?\b/i.test(line))
    .flatMap((line) => [...line.matchAll(STICK_SIZE)].map((match) => Number(match[1])));

test('stickSizes reads the size a page asks for', () => {
  assert.deepEqual(stickSizes('A USB stick, 16 GB or larger.'), [16]);
  assert.deepEqual(stickSizes('a 32 GB USB stick'), [32]);
  assert.deepEqual(stickSizes('Try another stick. Take one with 16 GB or more.'), [16]);
  assert.deepEqual(stickSizes('A USB stick. You need 16 GB or more of RAM.'), []);
});

test('no authored page asks for a USB stick that is too small', () => {
  const synced = syncedTrees(ROOT);
  const authored = docs.filter((path) => !synced.some((tree) => path.startsWith(`${tree}/`)));
  const found = [...authored, ...files('src', /\.tsx?$/)]
    .flatMap((path) => stickSizes(read(path)).map((size) => ({path, size})));
  assert.ok(found.length > 0, 'no page states a stick size; update STICK_SIZE');
  assert.deepEqual(found.filter(({size}) => size < MIN_STICK_GB), []);
});

test('the verification examples use a current image tag and signature type', () => {
  const page = read('docs/verifying-downloads.md');
  // albacore:latest is an image of 2026-03-12 and fails the keyless check.
  assert.doesNotMatch(page, /ghcr\.io\/tuna-os\/[\w-]+:latest/);
  // Images are signed keylessly; a key check on one always fails.
  assert.doesNotMatch(page, /cosign verify\s[^\n]*--key/);
});

// Docusaurus checks Markdown links, but not a raw HTML href. A relative one
// resolves against the page URL and is a 404.
test('no doc page has a relative href in raw HTML', () => {
  const found = docs.flatMap((path) =>
    [...read(path).matchAll(/<a\b[^>]*?\bhref="(?![a-z][a-z0-9+.-]*:|\/|#)([^"]+)"/gi)]
      .map((match) => `${path}: ${match[1]}`));
  assert.deepEqual(found, []);
});
