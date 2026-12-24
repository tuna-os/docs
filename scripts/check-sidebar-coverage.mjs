#!/usr/bin/env node

// Fails when a published page is in no sidebar, or when a sidebar names a page
// that is not there.
//
// Docusaurus builds and routes every file under docs/, so a page can be live
// and in the search index while no reader can navigate to it (#312). The
// project trees cannot cause that any more: scripts/lib/docs-nav.mjs reads them
// from disk. What is left is a hand-written page that nobody added to
// sidebars.ts. This check reads the sidebars as Docusaurus gets them, so it
// covers both.
//
// Node runs sidebars.ts directly (type stripping, Node.js 22.18 and later).

import {relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import {walkMarkdownFiles} from './lib/fs-walk.mjs';

// Files under docs/ that are not pages. Keep in step with `exclude` in
// docusaurus.config.ts.
const NOT_PAGES = /^install-guide\/video\//;

// sidebarIds collects the doc ids a reader can click in one list of items.
function sidebarIds(items, ids = new Set()) {
  for (const item of items) {
    if (typeof item === 'string') ids.add(item);
    else if (item.type === 'doc' || item.type === 'ref') ids.add(item.id);
    else if (item.type === 'category') {
      if (item.link?.type === 'doc') ids.add(item.link.id);
      sidebarIds(item.items, ids);
    }
  }
  return ids;
}

function pageIds(docsDir) {
  return walkMarkdownFiles(docsDir)
    .map((file) => relative(docsDir, file).replaceAll('\\', '/').replace(/\.mdx?$/, ''))
    .filter((id) => !NOT_PAGES.test(`${id}`));
}

function findUnreachable(sidebars, pages) {
  const ids = new Set(Object.values(sidebars).flatMap((items) => [...sidebarIds(items)]));
  return pages.filter((id) => !ids.has(id)).sort();
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const {default: sidebars, missing} = await import('../sidebars.ts');
  const unreachable = findUnreachable(sidebars, pageIds('docs'));
  if (missing.length > 0) {
    console.error('sidebars.ts names pages that do not exist under docs/:');
    for (const id of missing) console.error(`  ${id}`);
  }
  if (unreachable.length > 0) {
    console.error('These pages are published but are in no sidebar:');
    for (const id of unreachable) console.error(`  ${id}`);
    console.error('Add each one to sidebars.ts, or merge it into a page that is there.');
  }
  if (missing.length > 0 || unreachable.length > 0) process.exitCode = 1;
  else console.log('Every page is in a sidebar, and every sidebar entry has a page.');
}

export {sidebarIds, pageIds, findUnreachable};
