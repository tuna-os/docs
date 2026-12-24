// CONTRIBUTING.md says its markdownlint commands select the same files as CI.
// Run each documented block with a stub markdownlint and check what it was
// asked to skip. Without the synced-tree exclusions the local count is several
// times the CI count.

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {delimiter, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {syncedTrees} from '../synced-trees.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const guide = readFileSync(join(root, 'CONTRIBUTING.md'), 'utf8');
const blocks = [...guide.matchAll(/^```bash\n(.*?)^```$/gms)]
  .map((match) => match[1])
  .filter((block) => /^markdownlint /m.test(block));

test('documented markdownlint commands skip the same paths as CI', () => {
  assert.ok(blocks.length > 0, 'CONTRIBUTING.md documents no markdownlint command');
  const expected = ['docs/docs/tacklebox', ...syncedTrees(root)];
  const dir = mkdtempSync(join(tmpdir(), 'contributing-lint-'));
  try {
    const stub = join(dir, 'markdownlint');
    writeFileSync(stub, '#!/bin/sh\nprintf \'%s\\n\' "$@" > "$STUB_ARGS"\n');
    chmodSync(stub, 0o755);
    for (const [index, block] of blocks.entries()) {
      const log = join(dir, `args-${index}`);
      // Keep the block's report file inside the scratch directory.
      execFileSync('bash', ['-c', `${block.replaceAll('/tmp/', `${dir}/`)}\ntrue`], {
        cwd: root,
        env: {...process.env, PATH: `${dir}${delimiter}${process.env.PATH}`, STUB_ARGS: log},
        stdio: 'pipe',
      });
      const args = readFileSync(log, 'utf8').split('\n');
      const ignored = args.filter((_, i) => args[i - 1] === '--ignore');
      assert.deepEqual(ignored, expected, `block:\n${block}`);
    }
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
