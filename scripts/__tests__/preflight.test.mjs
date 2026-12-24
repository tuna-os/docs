#!/usr/bin/env node
// `just preflight` must run every `npm run check-*` script that lint.yml runs.

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('just preflight runs each npm check script that lint.yml runs', () => {
  const {scripts} = JSON.parse(read('package.json'));
  const justfile = read('justfile');
  const deps = justfile.match(/^preflight:(.*)$/m)[1].trim().split(/\s+/);
  // A recipe body is the indented (or blank) lines under its header.
  const commands = deps
    .map((dep) => justfile.match(new RegExp(`^${dep}:.*\\n((?:(?:[ \\t].*)?\\n)*)`, 'm'))?.[1] ?? '')
    .join('\n');

  const names = [...read('.github/workflows/lint.yml').matchAll(/npm run (check-[\w-]+)/g)]
    .map((match) => match[1]);
  assert.ok(names.length > 0);
  for (const name of names) {
    assert.ok(
      commands.includes(`npm run ${name}`) || commands.includes(scripts[name]),
      `no preflight dependency runs ${name}`,
    );
  }
});
