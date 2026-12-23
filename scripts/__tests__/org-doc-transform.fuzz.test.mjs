#!/usr/bin/env node

// Fuzz test for the parsers that read README and docs files from other repos.
//
// Input is built from Markdown and HTML tokens by a seeded generator, so each
// run checks the same inputs. A failure prints the seed and the input. To try
// other inputs, set FUZZ_SEED and FUZZ_RUNS.
//
// Usage:
//   node scripts/__tests__/org-doc-transform.fuzz.test.mjs

import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {fixRelativeLinks, sanitizeHtml, transformSubpage} from '../lib/org-doc-transform.mjs';
import {fuzzTokens} from './lib/fuzz.mjs';

// Each input mixes tokens from a few groups. Tokens picked evenly from one long
// list almost never meet the partner they need, such as a comment's two ends.
const TOKEN_GROUPS = [
  ['`', '```', '~~~', '\n', '\n\n', '\r\n', ' ', 'x'],
  ['<!--', '-->', '<!-', '<!', '-', '--', '---', '>', '\n\n'],
  ['<picture>', '</picture>', '<img src="a.png">', '<img', '>', '<pic', 'ture>'],
  ['<details>', '<summary>', '</summary>', '</details>', ' ', '\t', '\n', 'x'],
  ['<div align="', '<div align="center">', '</div>', '">', '"', '<br>', '<br', '/>', '/', ' '],
  ['[', ']', '(', ')', '](', '![', '!', 'a.png', 'b.md', '../', './', '#', ' "t"', 'releases'],
  ['[a](', ')', 'https://', '<tailnet>', '<', '>', '/', '.', '@', 'mailto:', 'data:', 'x'],
  ['<a href="', '<img src="', '"', "'", '>', '</a>', 'a.png', 'LICENSE', '#x', '../', '//'],
  ['\n', '[ref]: ', '[^1]: ', '<', '>', 'docs/', 'a.png', '(t)', ' ', '# ', '---', '...'],
  ['<script>', '</script>', '<iframe', '<', '</', '>', 'script', 'img', 'a', '7', '30s', '1+u@x.y', '='],
  ['{', '}', '\\', '&lt;', '|', '*', '$1', '$&', '\0', 'é', '🐟', '\ud800'],
];

const fuzz = (check) => fuzzTokens(TOKEN_GROUPS, check);

test('sanitizeHtml never throws and is idempotent', () => {
  fuzz((input) => {
    const once = sanitizeHtml(input);
    assert.equal(sanitizeHtml(once), once);
  });
});

test('fixRelativeLinks never throws', () => {
  fuzz((input) => {
    for (const srcDir of ['', 'docs']) {
      assert.equal(typeof fixRelativeLinks(input, 'repo', srcDir, 'main'), 'string');
    }
  });
});

test('transformSubpage never throws and keeps its front matter first', () => {
  fuzz((input) => {
    const page = transformSubpage(input, {
      repo: 'repo', branch: 'main', srcDir: 'docs', title: input, position: 3,
    });
    assert.ok(page.startsWith(`---\nsidebar_position: 3\ntitle: ${JSON.stringify(input)}\n---\n\n`));
  });
});
