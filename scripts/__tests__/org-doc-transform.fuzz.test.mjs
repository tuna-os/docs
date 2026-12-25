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

const FENCE_TOKENS = [
  '```mdx-code-block\n', '````mdx-code-block\n', '``` mdx-code-block\r\n', '```', '````',
  '\n```\n', '\n````\n', '\r\n```\r\n', '\n', '\r\n', '\r', ' ', 'x', '$&',
];

const fuzz = (check, groups = TOKEN_GROUPS) => fuzzTokens(groups, check);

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

// #1064: the input has no code of its own, so the fence around it stays closed.
test('fixRelativeLinks leaves code unchanged', () => {
  fuzz((input) => {
    const body = input.replace(/[`~]/g, '');
    for (const code of [`\`\`\`\n${body}\n\`\`\`\n`, `\`${body.replace(/[\s\\#|*+.)-]/g, '')}\`\n`]) {
      assert.equal(fixRelativeLinks(code, 'repo', 'docs', 'main'), code);
    }
  });
});
