import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {extractSidebarIds, isReachable, findMarkdownFiles, findMissingDocs} from '../check-sidebar-coverage.mjs';

// --- extractSidebarIds -----------------------------------------------------

const sidebarSource = `
const sidebars = {
  tutorialSidebar: [
    'intro',
    {type: 'category', label: 'Tools', items: ['wootc/getting-started', {type: 'doc', id: 'wootc/index'}]},
    {type: 'link', label: 'External', href: '/albacore'},
  ],
};
`;

const ids = extractSidebarIds(sidebarSource);
assert.ok(ids.has('intro'), 'bare array entries are extracted');
assert.ok(ids.has('wootc/getting-started'), 'nested array entries are extracted');
assert.ok(ids.has('wootc/index'), '{type: "doc", id: ...} entries are extracted');
// hrefs are not doc ids and must not be mistaken for one.
assert.ok(!ids.has('albacore'), 'link hrefs are not treated as doc ids');

// --- isReachable ------------------------------------------------------------

const reachableIds = new Set(['wootc/index', 'wootc/getting-started', 'community']);
assert.equal(isReachable('wootc', reachableIds), true, 'slug reachable via nested id');
assert.equal(isReachable('community', reachableIds), true, 'slug reachable via exact match');
assert.equal(isReachable('hive', reachableIds), false, 'slug with no matching id is unreachable');
// A slug must not falsely match as a substring of an unrelated id.
const trickyIds = new Set(['wootcamp/index']);
assert.equal(isReachable('wootc', trickyIds), false, 'prefix match requires the "/" boundary');

// --- findMarkdownFiles -------------------------------------------------------

const fixtureDir = mkdtempSync(join(tmpdir(), 'sidebar-coverage-test-'));
try {
  mkdirSync(join(fixtureDir, 'nested'));
  writeFileSync(join(fixtureDir, 'index.md'), '# hi');
  writeFileSync(join(fixtureDir, 'nested', 'page.mdx'), '# nested');
  writeFileSync(join(fixtureDir, 'notes.txt'), 'not markdown');

  const found = findMarkdownFiles(fixtureDir).map((f) => f.replace(fixtureDir, '')).sort();
  assert.deepEqual(found, ['/index.md', '/nested/page.mdx'], 'only .md/.mdx files are found, recursively');
} finally {
  rmSync(fixtureDir, {recursive: true, force: true});
}

// --- findMissingDocs --------------------------------------------------------

const docsFixtureDir = mkdtempSync(join(tmpdir(), 'sidebar-docs-test-'));
try {
  const docsDir = join(docsFixtureDir, 'docs');
  mkdirSync(join(docsDir, 'nested'), {recursive: true});
  writeFileSync(join(docsDir, 'plain.md'), '# plain');
  writeFileSync(join(docsDir, 'component.mdx'), '# component');
  writeFileSync(join(docsDir, 'nested', 'index.md'), '# nested');

  assert.deepEqual(
    findMissingDocs(new Set(['plain', 'component', 'nested/index', 'nested', 'missing']), docsDir),
    ['missing', 'nested'],
    'doc ids must match a .md or .mdx file exactly',
  );
} finally {
  rmSync(docsFixtureDir, {recursive: true, force: true});
}

console.log('check-sidebar-coverage.test.mjs: all assertions passed');

// --- sync PR #920 trees (#948) ------------------------------------------------
// bst-image-template and tuna-auth arrive with the sync PR. The real
// sidebars.ts must already reach them, or check-sidebar-coverage fails there.
// Missing ids are dropped at build time (see present() in sidebars.ts), so
// naming them before the docs exist does not break the site build.
import {readFileSync} from 'node:fs';
const realIds = extractSidebarIds(readFileSync(new URL('../../sidebars.ts', import.meta.url), 'utf8'));
for (const slug of ['bst-image-template', 'tuna-auth']) {
  assert.equal(isReachable(slug, realIds), true, `${slug} is reachable from sidebars.ts`);
}
