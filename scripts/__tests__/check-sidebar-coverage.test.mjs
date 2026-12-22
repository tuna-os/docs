import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {findUnreachable, pageIds, sidebarIds} from '../check-sidebar-coverage.mjs';
import {
  ARCHIVED, INFRA_GROUPS, PROJECT_GROUPS, humanize, projectCategory, projectSidebar, unsortedProjects,
} from '../lib/docs-nav.mjs';

const docs = mkdtempSync(join(tmpdir(), 'docs-nav-test-'));
const page = (path, text = '# x\n') => {
  mkdirSync(dirname(join(docs, path)), {recursive: true});
  writeFileSync(join(docs, path), text);
};

try {
  // --- sidebarIds, findUnreachable -------------------------------------------
  const items = [
    'intro',
    {type: 'link', label: 'Download', href: '/download'},
    {type: 'category', label: 'A', link: {type: 'doc', id: 'a/index'}, items: ['a/b', {type: 'doc', id: 'a/c'}]},
    {type: 'ref', id: 'other'},
  ];
  assert.deepEqual([...sidebarIds(items)], ['intro', 'a/index', 'a/b', 'a/c', 'other']);
  assert.deepEqual(findUnreachable({one: items}, ['intro', 'a/c', 'lost']), ['lost']);
  assert.deepEqual(findUnreachable({one: ['intro'], two: ['lost']}, ['intro', 'lost']), [], 'any sidebar counts');

  // --- projectCategory --------------------------------------------------------
  page('corral/index.md');
  page('corral/user-guide.md');
  page('corral/api.md');
  page('corral/SECURITY.md');
  page('corral/ROADMAP.md');
  page('corral/native/index.mdx');
  const corral = projectCategory({slug: 'corral', label: 'Corral', pages: ['user-guide', 'not-synced-yet']}, docs);
  assert.deepEqual(corral.link, {type: 'doc', id: 'corral/index'});
  assert.deepEqual(corral.items[0], {type: 'doc', id: 'corral/user-guide', label: 'User guide'});
  assert.equal(corral.items.length, 2, 'a listed page that is not on disk is left out');
  assert.deepEqual(
    corral.items[1].items.map((item) => item.id),
    ['corral/api', 'corral/native/index', 'corral/ROADMAP', 'corral/SECURITY'],
    'the rest is under Developer docs, with the project policy pages last',
  );
  assert.equal(projectCategory({slug: 'absent', label: 'Absent'}, docs), null);

  // --- a repository nobody listed ---------------------------------------------
  page('brand-new/index.md', '---\nsidebar_position: 1\nsidebar_label: "Brand New"\n---\n');
  page('brand-new/usage.md');
  assert.deepEqual(unsortedProjects(docs), [{slug: 'brand-new', label: 'Brand New'}]);
  const more = projectSidebar(docs).at(-1);
  assert.equal(more.label, 'More projects');
  assert.deepEqual(
    findUnreachable({projects: projectSidebar(docs)}, pageIds(docs)), [],
    'a new repository is reachable without a change here, so it cannot block the sync',
  );

  // --- files that are not pages -------------------------------------------------
  page('install-guide/video/README.md');
  assert.ok(!pageIds(docs).some((id) => id.startsWith('install-guide/video/')));
} finally {
  rmSync(docs, {recursive: true, force: true});
}

// --- humanize -------------------------------------------------------------------
for (const [name, label] of [
  ['ci-and-iso-pipeline', 'CI and ISO pipeline'],
  ['BUILDER-CONFIG', 'Builder config'],
  ['USER_GUIDE', 'User guide'],
  ['native/index', 'Native'],
  ['docs-README', 'Docs overview'],
  ['macos', 'macOS'],
]) {
  assert.equal(humanize(name), label);
}

// --- the lists themselves --------------------------------------------------------
const flatten = (projects) => projects.flatMap((p) => [p.slug, ...flatten(p.nested || [])]);
const slugs = [...PROJECT_GROUPS, ...INFRA_GROUPS].flatMap((g) => flatten(g.projects)).concat(flatten(ARCHIVED));
assert.equal(new Set(slugs).size, slugs.length, 'each project is in one group only');

console.log('check-sidebar-coverage.test.mjs: all assertions passed');
