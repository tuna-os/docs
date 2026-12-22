#!/usr/bin/env node

// Every Escape Hatch download link must open the current release. The app
// moved from tuna-os/iso-builder to tuna-os/media-writer, now
// tuna-os/escape-hatch, and the old iso-builder releases still exist, so a link
// to them gives an old app without an error (#1001). The two native app pages
// describe that old app, so their release links must also open Escape Hatch.
//
// docs/iso-builder/index.md is not in FILES yet. The daily sync writes it from
// the tuna-os/iso-builder README, so its release link must be fixed there. Add
// the page once that README links to the Escape Hatch releases/latest page and
// the sync has run. Adding it sooner fails this check on every pull request.
//
// The link check reads only this checkout. The live check then asks GitHub
// whether releases/latest is the newest release and has every file that the
// links name. It is skipped when GitHub does not answer, so CI does not depend
// on the network.

import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const REPO = 'tuna-os/escape-hatch';
const FILES = [
  'src/components/InstallChooser/index.tsx',
  'src/components/SwitchToBazzite/index.tsx',
  'src/data/media-writer.ts',
  'docs/iso-builder/native/index.md',
  'docs/iso-builder/native/user-guide.md',
];
const RELEASE_LINK = /https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/releases(?![\w-])([^\s'"`)<>]*)/g;

// Returns a list of problems in one source file: {line, what}.
export function findProblems(text) {
  const problems = [];
  let links = 0;
  text.split('\n').forEach((line, i) => {
    for (const [url, repo, path] of line.matchAll(RELEASE_LINK)) {
      links += 1;
      if (repo !== REPO) {
        problems.push({line: i + 1, what: `${url} is not a ${REPO} release`});
      } else if (!/^\/latest(\/|$)/.test(path)) {
        problems.push({line: i + 1, what: `${url} does not follow the latest release`});
      }
    }
  });
  // Without this, moving the links to another file would turn the check off.
  if (links === 0) problems.push({line: 1, what: 'no release link found; update FILES in this check'});
  return problems;
}

export function checkLinks(root = process.cwd()) {
  return FILES.flatMap((file) =>
    findProblems(readFileSync(join(root, file), 'utf8')).map((p) => `${file}:${p.line}: ${p.what}`),
  );
}

// The file names in the releases/latest/download/<name> links of one source file.
export function downloadNames(text) {
  const names = [...text.matchAll(RELEASE_LINK)]
    .map(([, , path]) => /^\/latest\/download\/([^/]+)$/.exec(path)?.[1])
    .filter(Boolean);
  return [...new Set(names)];
}

// The highest media-writer-vX.Y.Z tag among the published releases, or null.
export function newestTag(releases) {
  const versions = releases
    .filter((r) => !r.draft && !r.prerelease)
    .map((r) => /^media-writer-v(\d+)\.(\d+)\.(\d+)$/.exec(r.tag_name))
    .filter(Boolean)
    .sort((a, b) => b[1] - a[1] || b[2] - a[2] || b[3] - a[3]);
  return versions[0]?.[0] ?? null;
}

// Returns {skipped}, {problem} or {tag}. `names` are the files that the latest
// release must have.
export async function checkLive(fetchImpl = fetch, names = []) {
  const get = async (path) => {
    const res = await fetchImpl(`https://api.github.com/repos/${REPO}/${path}`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };
  let latest;
  let releases;
  try {
    [latest, releases] = await Promise.all([get('releases/latest'), get('releases?per_page=100')]);
  } catch (error) {
    return {skipped: error.message};
  }
  const newest = newestTag(releases);
  if (latest.tag_name !== newest) {
    return {problem: `${REPO} releases/latest is ${latest.tag_name}, but the newest release is ${newest}`};
  }
  const assets = new Set(latest.assets.map((a) => a.name));
  const missing = names.filter((name) => !assets.has(name));
  if (missing.length) {
    return {problem: `${REPO} ${newest} has no ${missing.join(', ')}, so its download link fails`};
  }
  return {tag: newest};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const problems = checkLinks();
  const names = FILES.flatMap((file) => downloadNames(readFileSync(file, 'utf8')));
  const live = await checkLive(fetch, [...new Set(names)]);
  if (live.problem) problems.push(live.problem);
  if (problems.length) {
    console.error('Each Escape Hatch download link must open the current release:');
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log(`ok: the Escape Hatch download links open ${REPO} releases/latest`);
  console.log(live.tag ? `ok: the latest release is ${live.tag}` : `skipped the live release check: ${live.skipped}`);
}
