// Navigation for the project trees under docs/<slug>/.
//
// sidebars.ts used to name each page of each project by hand. The daily sync
// adds pages and projects by itself, so the list fell behind: more than half of
// the published pages had no sidebar entry, and one new repository was enough
// to fail the sidebar check on the sync PR.
//
// Now src/data/project-nav.mjs names only the pages a *reader* wants first. Every other page
// in its tree goes into "Developer docs" below them, read from disk. A project
// with no entry there goes to "More projects". So a page is always reachable,
// and a new repository never blocks the sync.

import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {ARCHIVED, INFRA_GROUPS, PROJECT_GROUPS} from '../../src/data/project-nav.mjs';

// Pages that belong to the people who work on a project, in the order they
// are most useful. They come after the other developer pages.
const LAST = ['TODO', 'ROADMAP', 'CONTRIBUTING', 'SECURITY'];

// Words that a file name writes in lower case, or a repository in upper case.
const WORDS = new Map(Object.entries({
  ai: 'AI', api: 'API', cas: 'CAS', cfs: 'ComposeFS', ci: 'CI', cli: 'CLI', cncf: 'CNCF', ct: 'CT',
  d2: 'D2', ddi: 'DDI', deb: 'DEB', e2e: 'E2E', epic: 'epic', ess: 'ESS', ghcr: 'GHCR', github: 'GitHub',
  gnome: 'GNOME', gnome50: 'GNOME 50', gsettings: 'GSettings', gui: 'GUI', iso: 'ISO', json: 'JSON',
  kde: 'KDE', kubevirt: 'KubeVirt', luks: 'LUKS', macos: 'macOS', mls: 'MLS', mscs: 'MSCs', oci: 'OCI',
  opfs: 'OPFS', p2p: 'P2P', pr: 'PR', r2: 'R2', rfc: 'RFC', rtc: 'RTC', rust: 'Rust', sdk: 'SDK',
  tunaos: 'TunaOS', ui: 'UI', usb: 'USB', vdi: 'VDI', vm: 'VM', x13s: 'X13s', xfce: 'XFCE', xfwl4: 'xfwl4',
  xwayland: 'Xwayland',
}));

// Directories whose pages sidebars.ts names one by one.
const HAND_LISTED = new Set(['flatpak', 'guides', 'gurnard', 'icefish', 'install-guide', 'tunaos']);

// humanize turns a file name into a sidebar label: 'ci-and-iso-pipeline'
// becomes 'CI and ISO pipeline', 'BUILDER-CONFIG' becomes 'Builder config'.
function humanize(id) {
  const name = id.replace(/\/index$/, '').split('/').pop().replace(/^docs-README$/, 'docs overview');
  const words = name.replace(/^docs-(?=.)/, '').split(/[-_\s]+/).filter(Boolean).map((word) => {
    const known = WORDS.get(word.toLowerCase());
    if (known) return known;
    return /^[A-Z][A-Z]+$/.test(word) ? word.toLowerCase() : word;
  });
  const label = words.join(' ');
  return WORDS.has(words[0]?.toLowerCase()) ? label : label.charAt(0).toUpperCase() + label.slice(1);
}

// listPages returns the page ids of one tree relative to it, without index.
function listPages(slug, docsDir) {
  const pages = [];
  const walk = (dir, prefix) => {
    for (const entry of readdirSync(dir, {withFileTypes: true})) {
      if (entry.isDirectory()) walk(join(dir, entry.name), `${prefix}${entry.name}/`);
      else if (/\.mdx?$/.test(entry.name)) pages.push(prefix + entry.name.replace(/\.mdx?$/, ''));
    }
  };
  walk(join(docsDir, slug), '');
  return pages.filter((page) => page !== 'index');
}

function compareDeveloperPages(a, b) {
  const rank = (page) => LAST.indexOf(page.toUpperCase());
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  return humanize(a).localeCompare(humanize(b), 'en', {sensitivity: 'base'}) || (a < b ? -1 : 1);
}

function hasPage(id, docsDir) {
  return ['.md', '.mdx'].some((ext) => existsSync(join(docsDir, id + ext)));
}

// projectCategory builds the sidebar entry of one project, or null when its
// tree is not here (yet): the config may name a repository before its first sync.
function projectCategory({slug, label, pages = [], nested = []}, docsDir = 'docs') {
  if (!existsSync(join(docsDir, slug))) return null;
  const all = listPages(slug, docsDir);
  const doc = (page) => ({type: 'doc', id: `${slug}/${page}`, label: humanize(page)});
  const reader = pages.filter((page) => all.includes(page));
  const developer = all.filter((page) => !reader.includes(page)).sort(compareDeveloperPages);
  const children = nested.map((project) => projectCategory(project, docsDir)).filter(Boolean);
  const items = [...reader.map(doc), ...children];
  if (developer.length > 0) {
    items.push({type: 'category', label: 'Developer docs', collapsed: true, items: developer.map(doc)});
  }
  const hasIndex = hasPage(`${slug}/index`, docsDir);
  if (!hasIndex && items.length === 0) return null;
  return {
    type: 'category',
    label,
    collapsed: true,
    ...(hasIndex ? {link: {type: 'doc', id: `${slug}/index`}} : {}),
    items,
  };
}

function groupCategories(groups, docsDir = 'docs') {
  return groups
    .map(({label, projects}) => ({
      type: 'category',
      label,
      collapsed: false,
      items: projects.map((project) => projectCategory(project, docsDir)).filter(Boolean),
    }))
    .filter((group) => group.items.length > 0);
}

function knownSlugs() {
  const flatten = (projects) => projects.flatMap((project) => [project.slug, ...flatten(project.nested || [])]);
  return new Set([
    ...HAND_LISTED,
    ...flatten([...PROJECT_GROUPS, ...INFRA_GROUPS].flatMap((group) => group.projects)),
    ...flatten(ARCHIVED),
  ]);
}

// unsortedProjects finds the trees that no list above names: a repository that
// is new in the organization. They are reachable at once, under "More projects".
function unsortedProjects(docsDir = 'docs') {
  const known = knownSlugs();
  return readdirSync(docsDir, {withFileTypes: true})
    .filter((entry) => entry.isDirectory() && !known.has(entry.name))
    .map((entry) => ({slug: entry.name, label: indexLabel(entry.name, docsDir)}))
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

// projectLabel is the display name of a slug, or null. The sync writes it into
// the page, because a page without subpages shows its own label in the sidebar.
function projectLabel(slug) {
  const find = (projects) => {
    for (const project of projects) {
      const label = project.slug === slug ? project.label : find(project.nested || []);
      if (label) return label;
    }
    return null;
  };
  return find([...PROJECT_GROUPS, ...INFRA_GROUPS].flatMap((group) => group.projects).concat(ARCHIVED));
}

function indexLabel(slug, docsDir) {
  const path = join(docsDir, slug, 'index.md');
  const label = existsSync(path) && readFileSync(path, 'utf8').match(/^sidebar_label: "([^"]+)"$/m);
  return label ? label[1] : slug;
}

function projectSidebar(docsDir = 'docs') {
  return groupCategories([
    ...PROJECT_GROUPS,
    {label: 'More projects', projects: unsortedProjects(docsDir)},
  ], docsDir);
}

function infraSidebar(docsDir = 'docs') {
  return groupCategories(INFRA_GROUPS, docsDir).map((group) => ({...group, collapsed: true}));
}

function archiveSidebar(docsDir = 'docs') {
  return ARCHIVED.map((project) => projectCategory(project, docsDir)).filter(Boolean);
}

export {
  PROJECT_GROUPS,
  INFRA_GROUPS,
  ARCHIVED,
  HAND_LISTED,
  humanize,
  projectLabel,
  projectCategory,
  projectSidebar,
  infraSidebar,
  archiveSidebar,
  unsortedProjects,
  knownSlugs,
};
