// A symbolic link in a source repository must not bring a file from outside the
// clone into a page. Fake clone, no network.
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {main} from '../sync-org-docs.mjs';

const root = mkdtempSync(join(tmpdir(), 'sync-symlink-'));
const log = console.log;
try {
  const docsDir = join(root, 'docs');
  mkdirSync(docsDir);
  const outside = join(root, 'outside');
  mkdirSync(outside);
  writeFileSync(join(outside, 'secret.md'), 'OUTSIDE-THE-CLONE\n');
  const clone = () => {
    const dir = mkdtempSync(join(root, 'source-'));
    symlinkSync(join(outside, 'secret.md'), join(dir, 'README.md'));
    symlinkSync(join(outside, 'secret.md'), join(dir, 'SECURITY.md'));
    writeFileSync(join(dir, 'CONTRIBUTING.md'), '# Contributing\n\nA real file.\n');
    // A linked file in a real docs/ would be dropped by its type; a linked
    // docs/ directory holds regular files, so only the path check stops it.
    symlinkSync(outside, join(dir, 'docs'));
    return {dir, branch: 'main', revision: 'a'.repeat(40)};
  };
  console.log = () => {};
  await main({
    docsDir, provenancePath: join(root, 'snapshot.json'), clone,
    discover: () => ({listed: ['fixture'], publicRepos: 1, fatal: [], warnings: [], attempts: 1}),
  });
  console.log = log;
  const written = readdirSync(join(docsDir, 'fixture'));
  assert.deepEqual(written, ['CONTRIBUTING.md']);
  for (const file of written) {
    assert.ok(!readFileSync(join(docsDir, 'fixture', file), 'utf8').includes('OUTSIDE-THE-CLONE'), file);
  }
  console.log('Symbolic links in a source repository: no page holds a file from outside the clone.');
} finally {
  console.log = log;
  rmSync(root, {recursive: true, force: true});
}
