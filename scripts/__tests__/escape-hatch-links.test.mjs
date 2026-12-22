import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkLinks, checkLive, downloadNames, findProblems, newestTag} from '../checks/check-escape-hatch-links.mjs';

const LATEST = 'https://github.com/tuna-os/escape-hatch/releases/latest';

assert.deepEqual(findProblems(`const A = '${LATEST}';`), []);
assert.deepEqual(findProblems(`const A = '${LATEST}/download/a.msi';`), []);
for (const bad of [
  'https://github.com/tuna-os/iso-builder/releases/latest',
  'https://github.com/tuna-os/media-writer/releases/latest/download/a.msi',
  'https://github.com/tuna-os/iso-builder/releases',
  'https://github.com/tuna-os/escape-hatch/releases/tag/media-writer-v0.2.1',
]) {
  assert.deepEqual(findProblems(`// first line\nconst A = '${bad}';`).map((p) => p.line), [2], bad);
}
// Markdown links, as in the native app pages.
assert.deepEqual(findProblems(`Get it from [the releases](${LATEST}).`), []);
assert.equal(findProblems('See [releases](https://github.com/tuna-os/iso-builder/releases) page.').length, 1);
// A file that lost its link must not pass unseen.
assert.equal(findProblems('const A = 1;').length, 1);

const release = (tag_name, extra = {}) => ({tag_name, draft: false, prerelease: false, ...extra});
const releases = [
  release('media-writer-v0.9.5'),
  release('media-writer-v0.26.1'),
  release('media-writer-v0.27.0', {prerelease: true}),
  release('media-writer-v0.28.0', {draft: true}),
  release('something-else-v9.0.0'),
];
assert.equal(newestTag(releases), 'media-writer-v0.26.1');
assert.equal(newestTag([]), null);

const github = (latest, assets = []) => async (url) => ({
  ok: true,
  json: async () =>
    url.endsWith('/latest') ? release(latest, {assets: assets.map((name) => ({name}))}) : releases,
});
assert.deepEqual(await checkLive(github('media-writer-v0.26.1')), {tag: 'media-writer-v0.26.1'});
assert.ok((await checkLive(github('media-writer-v0.9.5'))).problem);
// A releases/latest/download link gives a 404 when the release lacks its file.
const NAMES = ['a.msi', 'b.dmg'];
assert.deepEqual(await checkLive(github('media-writer-v0.26.1', ['b.dmg', 'a.msi', 'c.txt']), NAMES), {
  tag: 'media-writer-v0.26.1',
});
const {problem} = await checkLive(github('media-writer-v0.26.1', ['a.msi']), NAMES);
assert.match(problem, /b\.dmg/);
assert.doesNotMatch(problem, /a\.msi/);
// Offline or rate-limited: skip, do not fail.
assert.ok((await checkLive(async () => { throw new Error('offline'); })).skipped);
assert.ok((await checkLive(async () => ({ok: false, status: 403}))).skipped);

assert.deepEqual(downloadNames(`['${LATEST}/download/a.msi', '${LATEST}', '${LATEST}/download/a.msi']`), ['a.msi']);
assert.deepEqual(downloadNames(readFileSync('src/data/media-writer.ts', 'utf8')).sort(), [
  'TunaOS-Media-Writer-Linux-aarch64.flatpak',
  'TunaOS-Media-Writer-Linux-x86_64.flatpak',
  'TunaOS-Media-Writer-Windows-x64.msi',
  'TunaOS-Media-Writer-macOS.dmg',
]);

// The real sources pass.
assert.deepEqual(checkLinks(), []);
console.log('ok escape-hatch-links');
