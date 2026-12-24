#!/usr/bin/env node

// Fuzz test for the text steps of the MDX guard, which read pages from other
// repos. See lib/fuzz.mjs for the generator and its FUZZ_SEED and FUZZ_RUNS.
//
// Usage:
//   node scripts/__tests__/org-doc-mdx.fuzz.test.mjs

import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {unwrapMdxCodeBlocks, withFormatMd} from '../lib/org-doc-mdx.mjs';
import {fuzzTokens} from './lib/fuzz.mjs';

// The function the site build runs, resolved from the loader that calls it.
const require = createRequire(import.meta.url);
const docusaurus = createRequire(require.resolve('@docusaurus/mdx-loader'))('@docusaurus/utils');

const OPEN3 = '```mdx-code-block\n';
const OPEN4 = '````mdx-code-block\n';
const FORMAT_MD = 'mdx:\n  format: md\n';

const TEXT_GROUPS = [
  ['`', '``', '```', '````', '~~~', '\n', '\r\n', ' ', 'x'],
  ['{', '}', '{x}', '${', '\\', '$1', '$&', '$<children>', '\n', '\0', '🐟', '\ud800'],
  ['<', '>', '<<', '</', '/>', '<A', '<a b={', '<!--', '-->', '\n', 'x'],
  ['---', '---\n', '\n---\n', '--', 'title: x\n', FORMAT_MD, '\n', '\r\n', ' '],
];
const PAGE_GROUPS = [
  [OPEN3, OPEN4, '\n```\n', '\n````\n', '\n', 'x', '{x}', '<b>'],
  ['```', '````', ' ', 'mdx-code-block', '\n', '\r\n', 'x'],
  ...TEXT_GROUPS,
];

const HOSTILE = [
  '',
  OPEN3,
  `${OPEN3}{x}`,
  `${OPEN4}{x}\n\`\`\`\n`,
  `${OPEN3}{x}\n\`\`\`\`\n`,
  '`'.repeat(1000),
  '<'.repeat(1000) + '>'.repeat(1000),
  '<a <b <c>>>',
  '{',
  '{'.repeat(1000),
  `${OPEN3}$& $1 $<children>\n\`\`\`\n`,
  '---\n',
  '---\n---\n',
  '---\ntitle: x\n',
  '---\ntitle: $&\n---\n{',
];

function eachPage(check) {
  HOSTILE.forEach(check);
  fuzzTokens(PAGE_GROUPS, check);
}

test('unwrapMdxCodeBlocks never throws and agrees with the site build', () => {
  eachPage((input) => {
    assert.equal(unwrapMdxCodeBlocks(input), docusaurus.unwrapMdxCodeBlocks(input));
  });
});

// Idempotence holds only for closed blocks with a blank line between them. One
// pass leaves the inner of two nested blocks, and the second of two adjacent
// ones. The build also runs one pass, so the guard must not unwrap more.
test('unwrapMdxCodeBlocks is idempotent on separate, closed blocks', () => {
  const check = (text) => {
    const page = `${text}\n\n${OPEN3}${text}\n\`\`\`\n\n${OPEN4}${text}\n\`\`\`\`\n\n${text}`;
    const once = unwrapMdxCodeBlocks(page);
    assert.ok(!once.includes('mdx-code-block'), 'a block is still wrapped');
    assert.equal(unwrapMdxCodeBlocks(once), once);
  };
  HOSTILE.filter((text) => !text.includes('mdx-code-block')).forEach(check);
  fuzzTokens(TEXT_GROUPS, check);
});

test('unwrapMdxCodeBlocks unwraps nested and adjacent blocks once, as the build does', () => {
  for (const [page, once] of [
    [`${OPEN3}${OPEN3}x\n\`\`\`\n\`\`\`\n`, `${OPEN3}x\n\`\`\`\n`],
    [`${OPEN3}a\n\`\`\`\n${OPEN3}b\n\`\`\`\n`, `a\n${OPEN3}b\n\`\`\`\n`],
  ]) {
    assert.equal(docusaurus.unwrapMdxCodeBlocks(page), once);
    assert.equal(unwrapMdxCodeBlocks(page), once);
  }
});

test('withFormatMd never throws and only adds the format to the front matter', () => {
  eachPage((input) => {
    // Any text: unchanged without front matter, otherwise longer by the format.
    const marked = withFormatMd(input);
    const hasFrontMatter = /^---\n[\s\S]*?\n---\n/.test(input);
    assert.equal(marked.length, input.length + (hasFrontMatter ? FORMAT_MD.length : 0));
    if (!hasFrontMatter) assert.equal(marked, input);

    // Any body: kept as it is after the marked front matter.
    assert.equal(
      withFormatMd(`---\ntitle: x\n---\n${input}`),
      `---\ntitle: x\n${FORMAT_MD}---\n${input}`,
    );
  });
});
