import assert from 'node:assert/strict';
import {findProblems, checkGuide} from '../checks/check-guide-no-terminal.mjs';

const kinds = (t) => findProblems(t).map((p) => p.what);

assert.deepEqual(kinds('Tap **Next**.'), []);
assert.deepEqual(kinds('---\ntitle: x\n---\nTap Next.'), []);
assert.ok(kinds('Run `ls` now.').includes('inline code'));
assert.ok(kinds('```bash\nls\n```').includes('a fenced code block'));
assert.ok(kinds('<Command>ls</Command>').includes('the Command component'));
assert.ok(kinds('Open a Terminal.').includes('a terminal word'));
assert.ok(kinds('Use sudo here.').includes('a terminal word'));
assert.ok(kinds('Open a command line.').includes('a terminal word'));
assert.equal(findProblems('a\nb\n`x`').at(0).line, 3);

// The real guide passes.
assert.deepEqual(checkGuide(), []);
console.log('ok guide-no-terminal');
