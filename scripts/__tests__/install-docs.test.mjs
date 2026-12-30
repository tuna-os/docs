// Facts on the install path that a page can state wrongly without breaking the
// build (#1002). Each check reads the authored pages, not their wording.

import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {maskCode} from '../lib/org-doc-transform.mjs';
import {syncedTrees} from '../synced-trees.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

function files(dir, pattern) {
  return readdirSync(join(ROOT, dir), {recursive: true, withFileTypes: true})
    .filter((entry) => entry.isFile() && pattern.test(entry.name))
    .map((entry) => relative(ROOT, join(entry.parentPath, entry.name)));
}

const docs = files('docs', /\.mdx?$/);
const synced = syncedTrees(ROOT);
// The pages this repository answers for. The sync writes the others.
const authored = [
  ...docs.filter((path) => !synced.some((tree) => path.startsWith(`${tree}/`))),
  ...files('blog', /\.mdx?$/),
  ...files('src', /\.tsx?$/),
];
const findIn = (paths, find) =>
  paths.flatMap((path) => find(read(path)).map((match) => `${path}: ${match}`));
const findInAuthored = (find) => findIn(authored, find);

// A synced tree can also hold pages that the sync does not write, such as
// docs/tunaos/building.md (#1034). The sync records the pages that it writes.
const syncedPages = new Set(
  Object.values(JSON.parse(read('src/data/synced-docs.json')))
    .flatMap(({pages}) => Object.keys(pages)),
);
const notSynced = [...new Set([
  ...authored,
  ...docs.filter((path) => !syncedPages.has(path.replace(/^docs\//, '').replace(/\.mdx?$/, ''))),
])];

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
  const found = authored
    .flatMap((path) => stickSizes(read(path)).map((size) => ({path, size})));
  assert.ok(found.length > 0, 'no page states a stick size; update STICK_SIZE');
  assert.deepEqual(found.filter(({size}) => size < MIN_STICK_GB), []);
});

// The variants publish one tag per desktop. Their `latest` tag is an image of
// 2026-03-12 that nothing updates, and it fails the keyless check. These
// images have one desktop each and do publish `latest`. A warning block may name
// the old tags, because readers of older guides still have them.
const PUBLISHES_LATEST = new Set(['brussels', 'tromso', 'xfce-linux']);
const staleLatest = (text) =>
  [...text.replace(/^:::warning\b[\s\S]*?^:::$/gm, '').matchAll(/ghcr\.io\/tuna-os\/([\w-]+):latest\b/g)]
    .filter((match) => !PUBLISHES_LATEST.has(match[1]))
    .map((match) => match[0]);

test('staleLatest reads the image references of a page', () => {
  assert.deepEqual(staleLatest('FROM ghcr.io/tuna-os/albacore:latest'), ['ghcr.io/tuna-os/albacore:latest']);
  assert.deepEqual(staleLatest('ghcr.io/tuna-os/albacore:gnome ghcr.io/tuna-os/brussels:latest'), []);
  const warning = ':::warning[Old]\n\nghcr.io/tuna-os/albacore:latest\n\n:::\n';
  assert.deepEqual(staleLatest(warning), []);
  assert.deepEqual(staleLatest(`${warning}FROM ghcr.io/tuna-os/bonito:latest`), ['ghcr.io/tuna-os/bonito:latest']);
});

test('no authored page uses the stale latest tag of a variant', () => {
  assert.deepEqual(findInAuthored(staleLatest), []);
});

// Commands that fail on what TunaOS publishes. Images are signed keylessly, and
// an SBOM is a signed attestation.
const deadCosign = (text) =>
  text.replace(/\\\n\s*/g, ' ')
    .match(/cosign (?:verify[\w-]*[^\n]*? --key\b|download sbom\b)/g) ?? [];

test('deadCosign reads commands that span lines', () => {
  assert.equal(deadCosign('cosign verify --key cosign.pub image').length, 1);
  assert.equal(deadCosign('cosign verify-blob \\\n  --signature a.sig \\\n  --key cosign.pub \\\n  a').length, 1);
  assert.equal(deadCosign('cosign download sbom image > sbom.json').length, 1);
  assert.equal(deadCosign('cosign verify \\\n  --certificate-oidc-issuer "x" \\\n  image').length, 0);
});

test('no page written here has a cosign command that cannot pass', () => {
  assert.deepEqual(findIn(notSynced, deadCosign), []);
});

// QEMU's -bios loads the firmware code without a store for UEFI variables, so
// boot entries do not persist. Use a CODE and a VARS pflash drive.
const biosFirmware = (text) =>
  text.replace(/\\\n\s*/g, ' ').match(/qemu-system-[^\n]*? -bios\b/g) ?? [];

test('biosFirmware reads commands that span lines', () => {
  assert.equal(biosFirmware('qemu-system-x86_64 \\\n  -m 8192 \\\n  -bios OVMF_CODE.fd').length, 1);
  assert.equal(biosFirmware('qemu-system-x86_64 \\\n  -drive if=pflash,file=OVMF_CODE.fd').length, 0);
});

test('no page written here starts QEMU with -bios', () => {
  assert.deepEqual(findIn(notSynced, biosFirmware), []);
});

// The Snapper logo has no clear license (#1034). Remove this test when there is
// a logo that has one.
test('no page shows the Snapper logo', () => {
  assert.deepEqual(docs.filter((path) => read(path).includes('snapper-logo.svg')), []);
});

// Addresses that returned 404 on 2026-12-22. Only the root of
// projectbluefin.dev is dead: the Dakota ISO path on that host works.
const deadLinks = (text) =>
  text.match(/(?:\]\(|href[=:] ?["'])https:\/\/(?:projectbluefin\.dev\/?|github\.com\/tuna-os\/tromso-iso\/releases\b[^)"']*)(?=[)"'])/g) ?? [];

test('deadLinks tells the dead root from the working ISO path', () => {
  assert.equal(deadLinks('<a href="https://projectbluefin.dev">').length, 1);
  assert.equal(deadLinks("href: 'https://projectbluefin.dev/'").length, 1);
  assert.equal(deadLinks('[Releases](https://github.com/tuna-os/tromso-iso/releases)').length, 1);
  assert.equal(deadLinks('<a href="https://projectbluefin.dev/dakota-live-latest.iso">').length, 0);
});

test('no page links to an address that is known to be dead', () => {
  const found = [...new Set([...authored, ...docs])]
    .flatMap((path) => deadLinks(read(path)).map((match) => `${path}: ${match}`));
  assert.deepEqual(found, []);
});

// TunaOS publishes no prebuilt ISOs, and this host had no DNS record on
// 2026-12-22. Only pages are checked: src/utils/isoNaming.ts names the host for
// the ISO index.
test('no authored docs or blog page links to a prebuilt ISO', () => {
  const found = authored
    .filter((path) => /^(?:docs|blog)\//.test(path))
    .filter((path) => read(path).includes('download.tunaos.org/live-isos'));
  assert.deepEqual(found, []);
});

// ISOs are built in the browser or in Escape Hatch. The variant pages and the
// ISO builder page said until 2026-12-22 that TunaOS published some.
test('no page or site data says that TunaOS publishes an ISO', () => {
  const claim = /live ISO published|every published ISO|ISOs published|for the current ISO list/i;
  const found = authored.filter((path) => claim.test(read(path)));
  assert.deepEqual(found, []);
});

// A sample inside a code block or span is text, not a link.
const relativeHrefs = (text) =>
  [...maskCode(text).masked.matchAll(/<a\b[^>]*?\bhref="(?![a-z][a-z0-9+.-]*:|\/|#)([^"]+)"/gi)]
    .map((match) => match[1]);

test('a relative href counts outside code only', () => {
  const page = [
    '| Markup | `<a href="span.md">` |',
    '',
    '- item',
    '',
    '  ```html',
    '  <a href="fence.md">x</a>',
    '  ```',
    '',
    '~~~',
    '<a href="tilde.md">x</a>',
    '~~~',
    '',
    '<a href="real.md">x</a>',
  ].join('\n');
  assert.deepEqual(relativeHrefs(page), ['real.md']);
});

// Docusaurus checks Markdown links, but not a raw HTML href. A relative one
// resolves against the page URL and is a 404.
test('no doc page has a relative href in raw HTML', () => {
  assert.deepEqual(findIn(docs, relativeHrefs), []);
});

test('each required -nvidia-hwe cell is named on its variant page and the GPU guide', () => {
  const {targets} = JSON.parse(read('src/data/build-health-required.json'));
  const guide = read('docs/gpu-cuda-setup-guide.md');
  for (const {publication, target} of targets) {
    if (!target.flavor.endsWith('-nvidia-hwe')) continue;
    const image = `${publication.repository}:${publication.tag}`;
    assert.ok(read(`docs/${target.variant}.md`).includes(image), image);
    assert.ok(guide.includes(image), `GPU guide: ${image}`);
  }
});

// tunaOS#6522: all three EL10 cells build again, and albacore passed its Gate
// boot (tunaOS build-albacore.yml run 52773504100).
test('no page repeats the old -nvidia-hwe claims', () => {
  for (const page of [
    'docs/albacore.md',
    'docs/yellowfin.md',
    'docs/skipjack.md',
    'docs/gpu-cuda-setup-guide.md',
    'docs/tunaos/ai-ml-development.md',
  ]) {
    const text = read(page).replace(/\s+/g, ' ');
    assert.doesNotMatch(text, /does not build (them|these)/, page);
    assert.doesNotMatch(text, /no boot test of it past/, page);
  }
});
