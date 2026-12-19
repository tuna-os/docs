// Reconciliation planner and destination filesystem boundary for the
// organization-doc sync (#391, phase 3).
//
// Compares transformed desired files against existing destination files and
// produces an inspectable plan of writes, deletions, and ownership conflicts
// before any destination filesystem mutation occurs.

import {existsSync, mkdirSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT_DOC_NAMES} from './org-doc-source.mjs';
import {isSyncedIndex} from './org-doc-transform.mjs';

// isRootDoc reports whether `file` in a targetDir is one the README or
// root-docs stage writes: index.md, or a root doc the repo's filter allows.
function isRootDoc(file, rootFilter = null, rootDocNames = ROOT_DOC_NAMES) {
  if (file === 'index.md') return true;
  if (rootFilter !== null) return rootFilter.includes(file);
  return /\.(md|rst)$/.test(file) && rootDocNames.includes(file.replace(/\.(md|rst)$/, ''));
}

// filesToRemove reconciles what a repo's sync wrote against what its
// docs/<slug>/ tree already held, so a page deleted upstream is deleted here
// too instead of outliving its source indefinitely (the kde-build-meta case:
// TRACKING-POLICY.md stayed published for weeks after the workflow it
// documented, and the repo itself, were retired).
//
// Takes plain arrays rather than touching the filesystem, so this is testable
// without a real docs/ tree: `existingFiles` is what readdirSync(targetDir)
// found before this run wrote anything, `writtenFiles` is every filename this
// run's write sites (README, root docs, docs/ folder) produced.
//
// A file present before and not written this run is a candidate for removal
// only if this script can prove it wrote it originally:
//   - index.md is provable via isSyncedIndex — frontmatter()'s front matter
//     is deliberately unlike anything a person types.
//   - Every other synced filename is provable by construction, not content:
//     this function is only ever called with the targetDir of a repo this
//     run is actively syncing (never a HAND_AUTHORED slug), and every
//     non-index write goes through subFrontmatter() — whose front matter
//     shape is indistinguishable from a hand-written page's.
//
// `existingFiles` must already exclude directory entries before it's passed in.
// `couldWrite(file)` says whether this run could have written `file` at all
// (used for SKIP_DOCS_DIR repos whose targetDir mixes synced root docs with
// hand-authored subpages).
function filesToRemove(existingFiles, writtenFiles, readIndexContent, couldWrite = () => true) {
  const written = new Set(writtenFiles);
  const removable = [];
  const refused = [];
  for (const file of existingFiles) {
    if (written.has(file)) continue;
    if (!couldWrite(file)) continue;
    if (file === 'index.md') {
      const content = readIndexContent();
      if (content !== null && isSyncedIndex(content)) {
        removable.push(file);
      } else {
        refused.push(file);
      }
      continue;
    }
    removable.push(file);
  }
  return {removable, refused};
}

// planRepoReconciliation compares desired destination files against the
// existing files in a repo's target directory and returns an inspectable plan
// of writes, subdirWrites, deletions, conflicts, and provenance page mappings
// without performing any filesystem writes.
function planRepoReconciliation({
  slug,
  desiredFiles = [],
  subdirWrites = [],
  existingFiles = [],
  readIndexContent = () => null,
  skipDocsDir = false,
  rootFilter = null,
  handAuthored = false,
}) {
  if (handAuthored) {
    return {
      slug,
      handAuthored: true,
      writes: [],
      subdirWrites: [],
      deletions: [],
      conflicts: [],
      pages: {},
    };
  }

  const writes = desiredFiles.map((entry) => ({...entry}));
  const writtenNames = writes.map((entry) => entry.file);
  const couldWrite = skipDocsDir ? (file) => isRootDoc(file, rootFilter) : undefined;
  const {removable, refused} = filesToRemove(
    existingFiles,
    writtenNames,
    readIndexContent,
    couldWrite,
  );

  const pages = {};
  for (const entry of writes) {
    if (entry.pageId && entry.source) pages[entry.pageId] = entry.source;
  }
  for (const entry of subdirWrites) {
    if (entry.pageId && entry.source) pages[entry.pageId] = entry.source;
  }

  return {
    slug,
    handAuthored: false,
    writes,
    subdirWrites: subdirWrites.map((entry) => ({...entry})),
    deletions: removable,
    conflicts: refused,
    pages,
  };
}

// readExistingTargetFiles snapshots regular filenames directly inside
// `targetDir`, excluding subdirectories (such as manually maintained img/).
function readExistingTargetFiles(targetDir) {
  if (!existsSync(targetDir)) return [];
  return readdirSync(targetDir, {withFileTypes: true})
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name);
}

// applyRepoPlan executes a planned repository reconciliation against
// `destination`, writing desired pages and removing obsolete generated files.
function applyRepoPlan(destination, plan) {
  if (plan.handAuthored) {
    return {writtenPaths: [], removed: [], conflicts: []};
  }

  const targetDir = join(destination, plan.slug);
  mkdirSync(targetDir, {recursive: true});

  const writtenPaths = [];
  for (const entry of plan.writes) {
    const outPath = join(targetDir, entry.file);
    writeFileSync(outPath, entry.content);
    writtenPaths.push(outPath);
  }

  for (const entry of plan.subdirWrites || []) {
    const subTarget = join(destination, entry.slug);
    mkdirSync(subTarget, {recursive: true});
    const outPath = join(subTarget, entry.file);
    writeFileSync(outPath, entry.content);
    writtenPaths.push(outPath);
  }

  for (const file of plan.deletions) {
    rmSync(join(targetDir, file), {force: true});
  }

  return {
    writtenPaths,
    removed: [...plan.deletions],
    conflicts: [...plan.conflicts],
  };
}

// findCaseCollisions walks rootDir recursively and returns groups of file
// paths (relative to rootDir, forward-slash separated) that are distinct but
// become identical when lowercased.
//
// tacklebox/USER-GUIDE.md (synced) and tacklebox/user-guide.md (hand-authored)
// coexisted in the tree until #153 removed the duplicate by hand. On a
// case-sensitive filesystem (every CI runner, every Linux dev machine) that
// is two files and nothing complains. On a case-insensitive one (macOS,
// default-configured) it is one file silently overwriting the other on
// checkout, and Docusaurus would serve the two source paths as duplicate
// routes even where the filesystem itself tolerates it. A future sync run
// can recreate this class of bug the same way the first one happened, so
// this is a standing guard, not a one-off cleanup.
function findCaseCollisions(rootDir) {
  const byLower = new Map();
  const walk = (dir, prefix) => {
    for (const entry of readdirSync(dir, {withFileTypes: true})) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(join(dir, entry.name), rel);
        continue;
      }
      const lower = rel.toLowerCase();
      if (!byLower.has(lower)) byLower.set(lower, []);
      byLower.get(lower).push(rel);
    }
  };
  walk(rootDir, '');
  return [...byLower.values()].filter((paths) => paths.length > 1);
}

export {
  isRootDoc,
  filesToRemove,
  planRepoReconciliation,
  readExistingTargetFiles,
  applyRepoPlan,
  findCaseCollisions,
};
