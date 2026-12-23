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
import {unwrapMdxCodeBlocks} from '../lib/org-doc-mdx.mjs';
import {fixRelativeLinks, sanitizeHtml, transformSubpage} from '../lib/org-doc-transform.mjs';

const SEED = Number(process.env.FUZZ_SEED ?? 1020);
const RUNS = Number(process.env.FUZZ_RUNS ?? 5000);
const MAX_TOKENS = 40;
const MAX_GROUPS = 3;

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

const FENCE_TOKENS = [
  '```mdx-code-block\n', '````mdx-code-block\n', '``` mdx-code-block\r\n', '```', '````',
  '\n```\n', '\n````\n', '\r\n```\r\n', '\n', '\r\n', '\r', ' ', 'x', '$&',
];

// mulberry32: a small generator whose whole state is one 32-bit seed.
function prng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function fuzz(check, groups = TOKEN_GROUPS) {
  const random = prng(SEED);
  const below = (n) => Math.floor(random() * n);
  for (let run = 0; run < RUNS; run++) {
    const pick = (list) => list[below(list.length)];
    const tokens = Array.from({length: 1 + below(MAX_GROUPS)}, () => pick(groups)).flat();
    const input = Array.from({length: 1 + below(MAX_TOKENS)}, () => pick(tokens)).join('');
    try {
      check(input);
    } catch (cause) {
      throw new Error(`seed ${SEED}, run ${run}, input ${JSON.stringify(input)}: ${cause.message}`, {cause});
    }
  }
}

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

// The patterns of @docusaurus/utils 3.10.2, which the site build runs. They are
// slow on unclosed fences, but they define the right output.
function referenceUnwrap(content) {
  const regexp3 = /(?<begin>^|\r?\n)(?<indentStart>\x20*)```(?<spaces>\x20*)mdx-code-block\r?\n(?<children>.*?)\r?\n(?<indentEnd>\x20*)```(?<end>\r?\n|$)/gs;
  const regexp4 = /(?<begin>^|\r?\n)(?<indentStart>\x20*)````(?<spaces>\x20*)mdx-code-block\r?\n(?<children>.*?)\r?\n(?<indentEnd>\x20*)````(?<end>\r?\n|$)/gs;
  const replacer = (substring, ...args) => {
    const groups = args.at(-1);
    return `${groups.begin}${groups.children}${groups.end}`;
  };
  return content.replaceAll(regexp3, replacer).replaceAll(regexp4, replacer);
}

test('unwrapMdxCodeBlocks gives the same output as Docusaurus', () => {
  let unwrapped = 0;
  fuzz((input) => {
    const expected = referenceUnwrap(input);
    if (expected !== input) unwrapped++;
    assert.equal(unwrapMdxCodeBlocks(input), expected);
  }, [FENCE_TOKENS]);
  assert.ok(unwrapped > 0, 'no input held a closed fence');
});

test('unwrapMdxCodeBlocks takes linear time on unclosed fences', () => {
  // The larger size separates linear from quadratic time on any machine.
  for (const size of [200_000, 1_000_000]) {
    for (const opener of ['```mdx-code-block\n', '````mdx-code-block\n']) {
      const input = opener.repeat(Math.ceil(size / opener.length));
      const start = performance.now();
      const output = unwrapMdxCodeBlocks(input);
      const elapsed = performance.now() - start;
      assert.ok(output === input, 'an unclosed fence was changed');
      assert.ok(elapsed < 1000, `${input.length} characters took ${Math.round(elapsed)} ms`);
    }
  }
});
