// Runs the link-check step of lint.yml, as written there, on sample pages.

import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';

const workflow = readFileSync(new URL('../../.github/workflows/lint.yml', import.meta.url), 'utf8');
const script = workflow
  .match(/- name: Check for broken internal references\n +run: \|\n((?:(?: {10}.*)?\n)+)/)[1]
  .replace(/^ {10}/gm, '');

function check(lines) {
  const dir = mkdtempSync(join(tmpdir(), 'link-check-'));
  try {
    mkdirSync(join(dir, 'docs'));
    writeFileSync(join(dir, 'docs', 'page.md'), `${lines.join('\n')}\n`);
    // The shell GitHub uses for a run step with no `shell:` key.
    return spawnSync('bash', ['-e', '-c', script], {cwd: dir, encoding: 'utf8'});
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
}

const broken = (result) => [...result.stdout.matchAll(/BROKEN: \S+ -> (\S+)/g)].map((m) => m[1]);

test('links written inside code are not checked', () => {
  const result = check([
    'Reads `[Tests](span.md)` and ``a ` b [x](double.md)``.',
    'A span `can wrap',
    '[x](wrapped.md)` over lines.',
    '',
    '2. In your editor:',
    '',
    '   ```diff',
    '   -[Tests](fence.md)',
    '   ```',
    '',
    '- ```md',
    '  [x](item-fence.md)',
    '  ```',
    '',
    '````md',
    '```',
    '[x](nested.md)',
    '````',
    '',
    '~~~',
    '```',
    '[x](tilde.md)',
    '~~~',
  ]);
  assert.deepEqual(broken(result), []);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('a broken link outside code still fails', () => {
  const result = check([
    '```',
    'sample',
    '```',
    '[x](after-fence.md)',
    '',
    'A span `can wrap',
    'here` [x](between.md) `and` end.',
    '',
    'One stray ` backtick.',
    '',
    '[x](after-stray.md) `code`',
    '',
    '- a stray ` in one item',
    '- [x](next-item.md) `code`',
    '',
    'An escaped \\` mark [x](escaped.md) `code`',
    '',
    '```inline``` then',
    '[x](after-inline.md)',
    '',
    '[`label`](code-label.md)',
  ]);
  assert.deepEqual(broken(result), [
    'after-fence.md', 'between.md', 'after-stray.md', 'next-item.md',
    'escaped.md', 'after-inline.md', 'code-label.md',
  ]);
  assert.equal(result.status, 1);
});
