#!/usr/bin/env node

// The first-time install guide (docs/install-guide/) is for people who have never
// used a terminal. It must stay that way: no code block, no inline code, no
// Command component, and none of the words that send a reader to a terminal.
// Anything that needs a terminal belongs on a page outside the guide, marked for
// experienced users.

import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const GUIDE_DIR = join(process.cwd(), 'docs', 'install-guide');

const RULES = [
  [/^\s*(```|~~~)/m, 'a fenced code block'],
  [/`[^`\n]+`/, 'inline code'],
  [/<Command[\s>]/, 'the Command component'],
  [/<pre[\s>]/i, 'a pre block'],
  [/\b(terminal|command[- ]line|sudo|bash|powershell|cmd\.exe|cryptsetup|cryptenroll|bootc\s+(status|upgrade|rollback|switch))\b/i, 'a terminal word'],
];

// Returns a list of problems in one page: {line, what}.
export function findProblems(text) {
  const problems = [];
  const lines = text.split('\n');
  // Front matter is not page text.
  let start = 0;
  if (lines[0] === '---') start = lines.indexOf('---', 1) + 1;
  lines.slice(start).forEach((line, i) => {
    for (const [re, what] of RULES) {
      if (re.test(line)) problems.push({line: start + i + 1, what});
    }
  });
  return problems;
}

export function checkGuide(dir = GUIDE_DIR) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (!/\.mdx?$/.test(name)) continue;
    for (const p of findProblems(readFileSync(join(dir, name), 'utf8'))) {
      out.push(`docs/install-guide/${name}:${p.line}: ${p.what}`);
    }
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const problems = checkGuide();
  if (problems.length) {
    console.error('The install guide must not need a terminal:');
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log('ok: the install guide has no code, no inline code and no terminal words');
}
