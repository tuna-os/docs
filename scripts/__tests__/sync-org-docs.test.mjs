#!/usr/bin/env node

// Unit tests for the sync command and its document transform module.
//
// Tests the pure helper functions used by the org-wide doc aggregation
// script. Clone/git/gh operations are not tested here — those are
// integration/end-to-end concerns.
//
// These tests import the real functions. The transformation cases import the
// pure module directly, while orchestration and reconciliation cases import
// the command module. The command guards its main() call so importing either
// module never touches the network.
//
// Usage:
//   node scripts/__tests__/sync-org-docs.test.mjs

import { strict as assert } from 'node:assert';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  sanitizeHtml,
  fixRelativeLinks,
  onProse,
  frontmatter,
  subFrontmatter,
  isSyncedIndex,
  getStatusBanner,
  readmeIndex,
  slugify,
  docOutputNames,
  transformRepoDocs,
} from '../lib/org-doc-transform.mjs';
import {
  filesToRemove,
  isRootDoc,
  planRepoReconciliation,
  readExistingTargetFiles,
  applyRepoPlan,
  findCaseCollisions,
} from '../lib/org-doc-reconcile.mjs';
import {
  markUnparseable,
  syncedPagePaths,
  unwrapMdxCodeBlocks,
  rejectExpressions,
  rejectUnlistedElements,
  withFormatMd,
  buildSyntax,
} from '../lib/org-doc-mdx.mjs';
import {
  listOrgRepos,
  checkListing,
  discoverRepos,
  isSourceFile,
  readRepoSource,
  PER_PAGE,
  DEFAULT_PAGE_SIZE,
  RETRY_DELAY_MS,
} from '../lib/org-doc-source.mjs';

// ── Test helpers ──────────────────────────────────────────────────────────────
let pass = 0;
let fail = 0;

// Async tests run after the synchronous ones, before the summary.
const pending = [];
function asyncTest(name, fn) {
  pending.push(async () => {
    try {
      await fn();
      pass++;
      console.log(`  ✓ ${name}`);
    } catch (e) {
      fail++;
      console.error(`  ✗ ${name}: ${e.message}`);
    }
  });
}

function test(name, fn) {
  try {
    fn();
    pass++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    fail++;
    console.error(`  ✗ ${name}: ${e.message}`);
  }
}

console.log('\n📋 sync-org-docs tests\n');

// ── onProse: the fence guard ──────────────────────────────────────────────────
//
// Every MDX-safety rewrite is a regex over `<`, and the synced files are
// mostly shell. `cmd <input` in a bash sample and `<30s` in a prose table look
// identical to a regex, but only one may be escaped. A rewrite that reaches
// into a fence yields a site that builds and documents commands that do not
// run — strictly worse than the build failure it replaced.

console.log('onProse');

test('flattened imports preserve both root ROADMAP and docs roadmap', () => {
  const outputs = docOutputNames(['index.md', 'ROADMAP.md'], ['roadmap.md', 'install.md']);
  assert.equal(outputs.get('roadmap.md'), 'docs-roadmap.md');
  assert.equal(outputs.get('install.md'), 'install.md');
});

test('flattened imports reserve index and natural prefixed filenames', () => {
  const files = ['index.md', 'roadmap.md', 'docs-roadmap.md', 'ROADMAP.md'];
  const outputs = docOutputNames(['ROADMAP.md'], files);
  assert.equal(outputs.get('index.md'), 'docs-index.md');
  assert.equal(outputs.get('docs-roadmap.md'), 'docs-roadmap.md');
  assert.equal(new Set([...outputs.values(), 'index.md', 'ROADMAP.md'].map(s => s.toLowerCase())).size, 6);
  assert.deepEqual(docOutputNames(['ROADMAP.md'], [...files].reverse()), outputs);
});

test('README imports have distinct routes from the generated index and natural prefixed pages', () => {
  const outputs = docOutputNames(['index.md'], ['README.md', 'index.md', 'docs-README.md']);
  assert.equal(outputs.get('README.md'), 'docs-docs-README.md');
  assert.equal(outputs.get('index.md'), 'docs-index.md');
  assert.equal(outputs.get('docs-README.md'), 'docs-README.md');
  assert.equal(docOutputNames([], ['readme.md']).get('readme.md'), 'docs-readme.md');
});

asyncTest('README index retargets links to the removed H1 to the page top', async () => {
  const source = '# TunaOS Flatpak Index\n\n[Top](#tunaos-flatpak-index)\n';
  const out = await readmeIndex(source, {
    repo: 'flatpak-index', branch: 'main', label: 'flatpak-index',
    position: 1, slug: 'flatpak-index',
  });
  assert.ok(isSyncedIndex(out));
  assert.ok(out.endsWith('[Top](#)\n'));
  assert.doesNotMatch(out, /^# TunaOS Flatpak Index$/m);
});

asyncTest('generated index front matter links its source repository (#494)', async () => {
  const {desiredFiles, subdirWrites} = await transformRepoDocs({
    readme: '# Example\n\nHello.\n',
    subdirReadmes: [{dir: 'icefish', slug: 'icefish', label: 'icefish', content: '# Icefish\n\nHi\n'}],
  }, {repo: 'Example.repo', branch: 'main', slug: 'example-repo', label: 'Example', status: 'alpha'});
  for (const {content} of [desiredFiles[0], subdirWrites[0]]) {
    const [, matter] = content.match(/^---\n([\s\S]*?)\n---\n/);
    assert.match(matter, /^source_repo: https:\/\/github\.com\/tuna-os\/Example\.repo$/m);
    assert.ok(isSyncedIndex(content), 'the sync must still own the page');
    assert.ok(isSyncedIndex(withFormatMd(content)), 'also after the CommonMark mark');
  }
});

asyncTest('README title link rewrites preserve other anchors and code examples', async () => {
  const source = '# Title\n\n[Top](#title "Start") and [Other](#other)\n' +
    '[top]: #title\n\n`[Top](#title)`\n\n```md\n[Top](#title)\n```\n';
  const out = await readmeIndex(source, {
    repo: 'example', branch: 'main', label: 'Example', position: 1, slug: 'example',
  });
  assert.ok(out.includes('[Top](# "Start") and [Other](#other)'));
  assert.ok(out.includes('[top]: #\n'));
  assert.ok(out.includes('`[Top](#title)`'));
  assert.ok(out.includes('```md\n[Top](#title)\n```'));
});

test('leaves fenced blocks untouched', () => {
  const src = 'prose\n\n```bash\ngit log --since=<30d>\n```\n\nmore prose\n';
  const out = onProse(src, (s) => s.replace(/</g, '&lt;'));
  assert.match(out, /--since=<30d>/, 'fenced code was rewritten');
});

test('leaves inline code untouched but still rewrites prose', () => {
  const out = onProse('run `foo <bar>` when x < y\n', (s) => s.replace(/</g, '&lt;'));
  assert.match(out, /`foo <bar>`/, 'inline code was rewritten');
  assert.match(out, /x &lt; y/, 'prose was not rewritten');
});

test('leaves a list-indented fence with a blank line untouched', () => {
  const src = '1. Step\n\n   ```sh\n   run <name>\n\n   run2 <name>\n   ```\n';
  assert.equal(sanitizeHtml(src), src);
});

test('leaves a fence nested two list levels deep untouched', () => {
  const src = '- a\n\n  - b\n\n    ```sh\n    run <name>\n\n    run2 <name>\n    ```\n';
  assert.equal(sanitizeHtml(src), src);
});

test('leaves a four-backtick fence holding a three-backtick block untouched', () => {
  const src = '````md\n```sh\na <name>\n```\nb <name>\n````\n';
  assert.equal(sanitizeHtml(src), src);
});

test('closes a fence only with the same character, at least as long', () => {
  const src = '~~~~\n~~~\n```\n\n<name>\n~~~~~  \n';
  assert.equal(sanitizeHtml(src), src);
});

test('does not let an unclosed fence hide markup', () => {
  for (const src of ['```\n\n<name>\n', '````\n\n<name>\n```\n']) {
    assert.ok(sanitizeHtml(src).includes('&lt;name>'), JSON.stringify(src));
  }
});

// buildTree reads a page as the site build does.
async function buildTree(page) {
  const {compile} = await import('@mdx-js/mdx');
  const found = {code: [], elements: []};
  const collect = () => (tree) => {
    const walk = (node) => {
      if (node.type === 'code') found.code.push(node.value);
      if (node.type.startsWith('mdxJsx')) found.elements.push(node.name);
      node.children?.forEach(walk);
    };
    walk(tree);
  };
  await compile(page, {remarkPlugins: [...(await buildSyntax()), collect]});
  return found;
}

const SCRIPT = '<script>alert(1)</script>';
const SAMPLE = '```sh\nrun <name>\n\nrun2 <name>\n```';

const MULTILINE_TAGS = [
  '<img\n  src="https://x.io/a.png"\n  alt="a"\n/>',
  '<a\nhref="x"></a>',
  '<a href="x"\n/>',
  '<a href="x"></a\n>',
  '<div\n/>',
  '<a title="b\nc"></a>',
];
const HIDDEN = `2. a\n\n   \`\`\`\n\n${SCRIPT}\n\n\`\`\`\n`;

// An unclosed brace keeps MDX from reading the page, however often it is
// sanitized, so the fallback alone must find the fences.
test('reads a tag over several lines as a block in a page MDX cannot read', () => {
  for (const tag of MULTILINE_TAGS) {
    const src = `${tag}\n${HIDDEN}\na {b\n`;
    assert.ok(sanitizeHtml(src).includes('&lt;script>'), JSON.stringify(src));
  }
});

asyncTest('leaves a sample untouched next to the HTML of a README', async () => {
  for (const src of [
    `<details>\n<summary>Install</summary>\n${SAMPLE}\n</details>\n`,
    `<details><summary>x</summary>\n${SAMPLE}\n</details>\n`,
    `<div>\n${SAMPLE}\n</div>\n`,
    `<p align="center">x</p>\n${SAMPLE}\n`,
    `<br>\n${SAMPLE}\n`,
    `<table><tr><td>\n${SAMPLE}\n</td></tr></table>\n`,
    // MDX has no indented code, so these are fences at any depth.
    `text\n\n    \`\`\`sh\n    run <name>\n\n    run2 <name>\n    \`\`\`\n`,
    `    \`\`\`sh\n    run <name>\n\n    run2 <name>\n    \`\`\`\n`,
    `:::note\n${SAMPLE}\n:::\n`,
    // A fence after a tag or an expression that spans several lines.
    `<img\n  src="a.png"\n/>\n${SAMPLE}\n`,
    `{/*\n\`\`\`\n*/}\n\n${SAMPLE}\n`,
  ]) {
    const {code} = await buildTree(sanitizeHtml(src));
    assert.deepEqual(code, ['run <name>\n\nrun2 <name>'], JSON.stringify(src));
  }
});

asyncTest('does not let a fence marker hide markup from the sanitizer', async () => {
  for (const src of [
    // The marker pairs must be those the build reads.
    `<div>\n\`\`\`sh\nx\n\n\`\`\`\n\n${SCRIPT}\n\n\`\`\`sh\ny\n\`\`\`\n</div>\n`,
    `<details>\n<summary>s</summary>\n\`\`\`sh\nx\n\n\`\`\`\n\n${SCRIPT}\n\n\`\`\`sh\ny\n\`\`\`\n</details>\n`,
    `a\n\n    \`\`\`\n\`\`\`\n\n${SCRIPT}\n\n  \`\`\`\n`,
    // A lazy continuation line keeps the list item open.
    `- a\nlazy\n\n  \`\`\`\n  x\n\n${SCRIPT}\n\n\`\`\`\n`,
    // A fence marker inside a comment opens nothing.
    `<!--\n\`\`\`\n-->\n\n${SCRIPT}\n\n\`\`\`\n`,
    // The fence ends with its blockquote or directive.
    `> \`\`\`\n\n${SCRIPT}\n\n\`\`\`\n`,
    `:::note\n\`\`\`\n:::\n\n${SCRIPT}\n\n\`\`\`\n`,
    // A line of tags is a block, so a list may start after it at any number.
    `<br>\n2. a\n\n   \`\`\`\n\n${SCRIPT}\n\n\`\`\`\n`,
    // The backticks of a fence with no closing line open no code span.
    `- \`\`\`sh\n${SCRIPT}\n---\n\`\`\`\`\n\`\`\`\n`,
    `1. \`\`\`\n ${SCRIPT}\n\`\`\`sh\n`,
    `<a title="a>b"></a> <br/>\n2. a\n\n   \`\`\`\n\n${SCRIPT}\n\n\`\`\`\n`,
    // Tags that span several lines are blocks too.
    ...MULTILINE_TAGS.map((tag) => `${tag}\n${HIDDEN}`),
    // So is an expression or an import.
    `{/* a */}\n${HIDDEN}`,
    `import a from 'b'\n\n${HIDDEN}`,
    // Text MDX cannot read until it is escaped, after such a tag.
    `${MULTILINE_TAGS[0]}\n${HIDDEN}\nunder <30s\n`,
  ]) {
    const out = sanitizeHtml(src);
    assert.ok(out.includes('&lt;script>'), JSON.stringify(src));
    const {elements} = await buildTree(out);
    assert.ok(!elements.includes('script'), JSON.stringify(src));
  }
});

test('finds a fence by the block structure around it', () => {
  for (const src of [
    '- a\n\n  - b\nlazy\n\n    ```sh\n    run <name>\n\n    x\n    ```\n',
    '-\ta\n\n\t  ```sh\n\t  run <name>\n\n\t  x\n\t  ```\n',
    '- a\n\n \t```sh\n \trun <name>\n\n \tx\n \t```\n',
    '> ```sh\n> run <name>\n>\n> x\n> ```\n',
    'Note[^1]\n\n[^1]: a\n\n    ```sh\n    run <name>\n\n    x\n    ```\n',
    '\uFEFF- a\r\n\r\n  ```sh\r\n  run <name>\r\n\r\n  x\r\n  ```\r\n',
    '<div>\n```\n\n<name>\n\n```\n</div>\n',
  ]) {
    assert.equal(sanitizeHtml(src), src);
  }
});

test('handles tilde fences', () => {
  const src = '~~~\na <30 b\n~~~\n';
  assert.equal(onProse(src, (s) => s.replace(/</g, '&lt;')), src);
});

// ── sanitizeHtml ──────────────────────────────────────────────────────────────
//
// The source repos are not wrong: one-line <details><summary>, autolinks and
// `<30s` are all correct GitHub-flavoured markdown. MDX reads a bare `<` as
// the start of a JSX tag, so the same text is a syntax error here.

console.log('\nsanitizeHtml');

test('escapes a placeholder that is not an HTML element (hive backend-setup, a table cell)', () => {
  const out = sanitizeHtml('| `catalog` | lists the <catalog> entries | yes |\n');
  assert.ok(out.includes('&lt;catalog>'), out);
});

test('escapes a placeholder inside emphasis', () => {
  const out = sanitizeHtml('*Talks to the <frontend> over a socket*\n');
  assert.equal(out, '*Talks to the &lt;frontend> over a socket*\n');
});

test('escapes the placeholders that broke ten consecutive sync runs (#359)', () => {
  // tunaos-packages TIDEFORGE-ACTION-CACHE.md and wootc manual-testing.md:
  // prose on GitHub, an unclosed JSX tag to MDX, and the daily sync red from
  // 08-22 to 08-31 until both shapes are escaped here.
  assert.match(sanitizeHtml('restore key is <artifact-digest>\n'), /&lt;artifact-digest>/);
  assert.match(sanitizeHtml('run it on <your> machine\n'), /&lt;your>/);
});

test('turns a link with a placeholder host into text plus code (corral deployment-modes, #742)', () => {
  // Docusaurus fails the build on "Can't parse URL https://corral.<tailnet>.ts.net",
  // which kept the daily sync red from 2026-11-08.
  assert.equal(
    sanitizeHtml('Open [the MagicDNS address](https://corral.<tailnet>.ts.net) now.\n'),
    'Open the MagicDNS address (`https://corral.<tailnet>.ts.net`) now.\n',
  );
  const real = 'See [docs](https://example.com/a?b=1) and `[x](https://a.<b>.c)`.\n';
  assert.equal(sanitizeHtml(real), real);
});

test('escapes a < that cannot start a tag (paperwm: <<, <-)', () => {
  assert.equal(sanitizeHtml('Use Super+<< to move, a <- b\n'), 'Use Super+&lt;&lt; to move, a &lt;- b\n');
});

test('leaves a code span that wraps onto the next line alone', () => {
  const md = '- `bootc install --source-imgref=docker://<image>\n  --karg=root=UUID=<uuid>`, then reboot\n';
  assert.equal(sanitizeHtml(md), md);
});

test('keeps real HTML elements, closing tags and code', () => {
  const md = '<details>\n<summary>More</summary>\n\n<img src="a.png" />\n\n</details>\n\n`<catalog>`\n';
  assert.equal(sanitizeHtml(md), md);
});

test('preserves the img tag and attributes from a picture block', () => {
  const src = '<picture><source srcset="dark.png"><img src="light.png" alt="Logo"></picture>\n';
  assert.equal(sanitizeHtml(src), '<img src="light.png" alt="Logo" />\n');
});

test('does not rewrite picture or aligned div markup in code', () => {
  const fenced = '```html\n<picture><img src="x.png" alt="X"></picture>\n<div align="center">\n```\n';
  const inline = '`<picture><img src="x.png" alt="X"></picture> <div align="center">`';
  assert.equal(sanitizeHtml(fenced), fenced);
  assert.equal(sanitizeHtml(inline), inline);
});

test('splits one-line details/summary across lines', () => {
  const out = sanitizeHtml('<details><summary>More</summary>\n\ntext\n\n</details>\n');
  assert.match(out, /<details>\n<summary>More<\/summary>/);
});

test('leaves an already-split details/summary alone', () => {
  const src = '<details>\n<summary>More</summary>\n\ntext\n\n</details>\n';
  assert.equal(sanitizeHtml(src), src);
});

test('keeps the indent when splitting details/summary', () => {
  const out = sanitizeHtml('  <details><summary>x</summary>\n');
  assert.match(out, /^ {2}<details>\n {2}<summary>x<\/summary>/);
});

test('turns an autolink into a markdown link', () => {
  const out = sanitizeHtml('see <https://example.com/a> ok\n');
  assert.match(out, /\[https:\/\/example\.com\/a\]\(https:\/\/example\.com\/a\)/);
});

test('does not rewrite an autolink inside a fence', () => {
  const src = '```\ncurl <https://example.com>\n```\n';
  assert.equal(sanitizeHtml(src), src);
});

test('leaves an ordinary markdown link alone', () => {
  const src = '[text](https://example.com)\n';
  assert.equal(sanitizeHtml(src), src);
});

test('escapes less-than before a digit', () => {
  assert.match(sanitizeHtml('| CI | runs in <30s |\n'), /&lt;30s/);
});

test('escapes less-than before whitespace', () => {
  assert.match(sanitizeHtml('a < b\n'), /a &lt; b/);
});

test('does not escape a real HTML tag', () => {
  const src = '<div>hi</div>\n';
  assert.equal(sanitizeHtml(src), src);
});

test('leaves less-than in a fenced shell sample', () => {
  const src = '```bash\ntest $x -lt 5 && cmd <input.txt\n```\n';
  assert.equal(sanitizeHtml(src), src);
});

test('escapes an email-style autolink', () => {
  assert.match(sanitizeHtml('<12345+bot@users.noreply.github.com>\n'), /&lt;12345\+bot@/);
});

test('leaves an HTML comment inside a fence', () => {
  const src = '```html\n<!-- keep me -->\n```\n';
  assert.equal(sanitizeHtml(src), src);
});

test('removes an HTML comment in prose', () => {
  assert.doesNotMatch(sanitizeHtml('a\n<!-- drop -->\nb\n'), /drop/);
});

test('drops align attributes on divs', () => {
  assert.match(sanitizeHtml('<div align="center">\n'), /<div>/);
});

test('self-closes a void img tag', () => {
  const out = sanitizeHtml('<img src="a.png" alt="x" width="390">\n');
  assert.match(out, /<img src="a\.png" alt="x" width="390" \/>/);
});

test('leaves an already self-closed void tag alone', () => {
  const src = '<img src="a.png" />\n';
  assert.equal(sanitizeHtml(src), src);
});

test('self-closes every void element', () => {
  for (const tag of ['br', 'hr', 'input', 'source']) {
    assert.match(sanitizeHtml(`<${tag}>\n`), new RegExp(`<${tag} />`), `${tag} not closed`);
  }
});

test('does not touch a void tag inside a fence', () => {
  const src = '```html\n<img src="a.png">\n```\n';
  assert.equal(sanitizeHtml(src), src);
});

test('does not treat a shell placeholder as a tag', () => {
  // `corral ct create <name> --image <img>` lives in a fenced block.
  const src = '```\ncorral ct create <name> --image <img>\n```\n';
  assert.equal(sanitizeHtml(src), src);
});

test('escapes an element that acts on the page instead of marking up text', () => {
  // Each of these is live in a built page: a framed document with the site's
  // origin, a new base for every relative URL, a redirect, a foreign
  // stylesheet, a plugin document.
  const sources = [
    '<iframe srcdoc="x"></iframe>\n',
    '<base href="https://example.com/">\n',
    '<meta http-equiv="refresh" content="0;url=https://example.com/">\n',
    '<link rel="stylesheet" href="https://example.com/x.css">\n',
    '<embed src="https://example.com/x.html" type="text/html">\n',
  ];
  for (const src of sources) {
    const out = sanitizeHtml(src);
    assert.ok(!out.includes('<'), out);
    assert.equal(out, src.replace(/</g, '&lt;'));
  }
});

// ── fixRelativeLinks ──────────────────────────────────────────────────────────
//
// Images need bytes, not a page: github.com/…/blob/… answers text/html, so an
// image pointed at it renders broken. raw.githubusercontent.com answers
// image/png.

console.log('\nfixRelativeLinks');

test('gives a bare relative image a raw.githubusercontent URL', () => {
  const out = fixRelativeLinks('![Fleet](docs/screenshots/web-fleet.png)\n', 'corral');
  assert.equal(
    out.trim(),
    '![Fleet](https://raw.githubusercontent.com/tuna-os/corral/main/docs/screenshots/web-fleet.png)',
  );
});

test('strips ./ from a relative image path', () => {
  const out = fixRelativeLinks('![x](./a/b.png)\n', 'corral');
  assert.match(out, /raw\.githubusercontent\.com\/tuna-os\/corral\/main\/a\/b\.png/);
  assert.doesNotMatch(out, /main\/\.\//);
});

test('never points an image at a blob URL', () => {
  const out = fixRelativeLinks('![x](./a.png)\n![y](b/c.svg)\n', 'corral');
  assert.doesNotMatch(out, /!\[[^\]]*\]\(https:\/\/github\.com/);
});

test('covers every image extension the repos use', () => {
  for (const ext of ['png', 'svg', 'jpg', 'jpeg', 'gif', 'webp']) {
    const out = fixRelativeLinks(`![x](img/a.${ext})\n`, 'corral');
    assert.match(out, /raw\.githubusercontent\.com/, `${ext} was not rewritten`);
  }
});

test('leaves an absolute image URL alone', () => {
  const src = '![badge](https://github.com/tuna-os/x/actions/workflows/ci.yml/badge.svg)\n';
  assert.equal(fixRelativeLinks(src, 'corral'), src);
});

test('keeps an image title attribute', () => {
  const out = fixRelativeLinks('![x](a.png "the title")\n', 'corral');
  assert.match(out, /main\/a\.png "the title"\)/);
});

// #1064: code is a sample to copy, so no rewrite may reach into it.

test('returns a fenced block unchanged', () => {
  const src = '```js\nhandlers[name](event);\n[a](./b.md)\n```\n';
  assert.equal(fixRelativeLinks(src, 'corral', 'docs'), src);
});

test('returns fences that are indented, quoted, long or unclosed unchanged', () => {
  for (const src of [
    '1. Edit:\n\n   ```diff\n   -[Tests](docs/TESTNG.md)\n   ```\n',
    '- ```md\n  [a](./b.md)\n  ```\n',
    '> ```md\n> ![a](a.png)\n> ```\n',
    '````md\n```\n<a href="LICENSE">x</a>\n<img src="a.png">\n```\n````\n',
    '~~~\r\n[ref]: docs/a.md\r\n~~~\r\n',
    '```md\n[a](./b.md)\n',
    // MDX has no indented code, so a fence may be indented any distance.
    '    ```sh\ncb[0](arg)\n    ```\n',
    'x\n\n\t```\n[a](b.md)\n\t```\n',
    // Four spaces still close a fence, so the next line of backticks opens one.
    '```md\n    ```\n```\n\n[a](b.md)\n',
    // A fence line ends the paragraph, and the comment is never closed.
    'x <!--\n``` --> y\n\n[a](b.md)\n',
  ]) {
    assert.equal(fixRelativeLinks(src, 'corral', 'docs'), src);
  }
});

test('returns inline code spans unchanged', () => {
  for (const src of [
    'write `[x](./y.md)` here\n',
    'call `cb[0](arg)` first\n',
    'write ``a ` [x](./y.md)`` here\n',
    'a wrapped `span\n[x](./y.md)` here\n',
  ]) {
    assert.equal(fixRelativeLinks(src, 'corral', 'docs'), src);
  }
});

// Each of these has a real link after code, or beside a backtick that opens no
// span. A rewrite that misjudges where code ends leaves that link relative.
test('rewrites the link after code ends', () => {
  for (const src of [
    // A fence line that is only content does not close the fence.
    '```md\n> ```\n```\n\n[after](b.md)\n',
    // A fence ends with its blockquote or list item.
    '> ```\n> code\n\n[after](b.md)\n',
    '- ```\n  code\n\n[after](b.md)\n',
    // An indented fence closes like any other.
    'x\n\n    ```\n    code\n    ```\n\n[after](b.md)\n',
    // A JSX tag ends the paragraph, and the backtick opens no span.
    '<div>\na ` tick\n</div>\n[after](b.md) `\n',
    '<p>\n`\n</p>\n<p>\n[after](b.md) `\n</p>\n',
    'a ` tick\n<br />\n[after](b.md) `\n',
    // An MDX comment holds no code.
    '{/*\n```\n*/}\n\n[after](b.md)\n',
    // Nested containers.
    '- > ```\n  > x\n  > ```\n\n[after](b.md)\n',
    '- - ```\n    x\n    ```\n\n[after](b.md)\n',
    '> - 1. ```\n>      x\n>      ```\n\n[after](b.md)\n',
  ]) {
    assert.match(fixRelativeLinks(src, 'corral'), /\[after\]\(https:[^)]*\/blob\/main\/b\.md\)/, src);
  }
});

test('does not let a code span cross a block boundary', () => {
  for (const src of [
    '> a ` tick\n>\n> [a](b.md) and ` x\n',
    'a ` tick\n> [a](b.md) and ` x\n',
    '## The ` key\n[a](b.md) or `\n',
    'a ` tick\n***\n[a](b.md) `\n',
    'a ` tick\n===\n[a](b.md) `\n',
    'a | b\n--|--\n` | x\n[a](b.md) | `\n',
    '| a ` | [a](b.md) ` |\n|---|---|\n',
    'x[^1][^2]\n\n[^1]: a ` tick\n[^2]: [a](b.md) `\n',
  ]) {
    assert.match(fixRelativeLinks(src, 'corral'), /blob\/main\/b\.md/, src);
  }
});

test('returns code unchanged behind escapes, HTML, indents and a BOM', () => {
  for (const src of [
    'a \\\\`[x](y.md)` b\n',
    '<details>\n<summary>x</summary>\n```\n[a](b.md)\n```\n</details>\n',
    '\uFEFF`[x](y.md)`\n',
    '\uFEFF```\n[x](y.md)\n```\n',
    '| `[x](y.md)` | b |\n|---|---|\n',
    'x[^1]\n\n[^1]: `[x](y.md)`\n',
  ]) {
    assert.equal(fixRelativeLinks(src, 'corral'), src);
  }
});

// The site reads pages as MDX, where indented text is prose, not code.
test('rewrites links and images in indented text', () => {
  for (const src of [
    'x\n\n    [a](b.md)\n',
    'x\n\n\t[a](b.md)\n',
    '<details>\n<summary>x</summary>\n\n    [a](b.md)\n\n</details>\n',
    '<div>\n\n    <img src="a.png" />\n\n</div>\n',
    '- item\n\n          [a](b.md)\n',
  ]) {
    assert.match(fixRelativeLinks(src, 'corral'), /https:\/\/[^)" \n]*\/main\/[ab]\./, src);
  }
});

// The site keeps an HTML comment as a comment, so nothing in it opens code.
test('rewrites the link after a comment that holds a fence or a backtick', () => {
  for (const src of [
    '<!--\n```\n-->\n\n[a](b.md)\n',
    '<!-- old:\n```sh\nfoo\n-->\n\n[a](b.md)\n',
    '<!--\n~~~\n-->\n[a](b.md)\n',
    '- <!--\n  ```\n  -->\n\n  [a](b.md)\n',
    '> <!--\n> ```\n> -->\n>\n> [a](b.md)\n',
    '    <!--\n```\n-->\n\n[a](b.md)\n',
    'x <!-- ` --> [a](b.md) `\n',
  ]) {
    assert.match(fixRelativeLinks(src, 'corral'), /\[a\]\(https:[^)]*\/blob\/main\/b\.md\)/, src);
  }
});

// A page that is not valid MDX is built as CommonMark, where indented text is code.
test('leaves indented code unchanged on a page that is not MDX', () => {
  for (const src of [
    'a { brace\n\n    [a](b.md)\n',
    '<p>\n\n    [a](b.md)\n',
  ]) {
    assert.equal(fixRelativeLinks(src, 'corral'), src);
  }
});

test('returns code that holds a comment opener unchanged', () => {
  for (const src of [
    '```html\n<!--\n```\n\n```md\n[a](b.md)\n-->\n```\n',
    '`<!--` then `[a](b.md)` then `-->`\n',
    '    ```\n<!--\n[a](b.md)\n    ```\n',
  ]) {
    assert.equal(fixRelativeLinks(src, 'corral'), src);
  }
});

test('takes deeply nested lists without overflowing the stack', () => {
  assert.match(fixRelativeLinks(`${'- '.repeat(3000)}[a](b.md)\n`, 'corral'), /blob\/main\/b\.md/);
});

test('rewrites a link whose label is a code span', () => {
  assert.equal(
    fixRelativeLinks('[`docs/x.md`](docs/x.md)\n', 'corral'),
    '[`docs/x.md`](https://github.com/tuna-os/corral/blob/main/docs/x.md)\n',
  );
});

test('rewrites an image whose alt text has a code span to the raw URL', () => {
  assert.equal(
    fixRelativeLinks('![`i`](a.png)\n', 'corral'),
    '![`i`](https://raw.githubusercontent.com/tuna-os/corral/main/a.png)\n',
  );
});

test('rewrites prose links after a fence and around stray backticks', () => {
  for (const src of [
    '```\ncode\n```\n[a](b.md)\n',
    '- a ` tick\n- [a](b.md) and ` another\n',
    'an escaped \\` tick [a](b.md) `\n',
  ]) {
    assert.match(fixRelativeLinks(src, 'corral'), /blob\/main\/b\.md/);
  }
});

test('sends a relative .md link to the blob URL', () => {
  const out = fixRelativeLinks('[docs](./CONTRIBUTING.md)\n', 'corral');
  assert.match(out, /github\.com\/tuna-os\/corral\/blob\/main\/CONTRIBUTING\.md/);
});

test('sends a bare relative .md link to the blob URL', () => {
  const out = fixRelativeLinks('[roadmap](ROADMAP.md)\n', 'corral');
  assert.match(out, /github\.com\/tuna-os\/corral\/blob\/main\/ROADMAP\.md/);
});

test('leaves an anchor link alone', () => {
  const src = '[top](#heading)\n';
  assert.equal(fixRelativeLinks(src, 'corral'), src);
});

test('rewrites a relative src on a raw HTML img tag', () => {
  const out = fixRelativeLinks('<img src="docs/screenshots/a.png" width="390">\n', 'corral');
  assert.match(out, /src="https:\/\/raw\.githubusercontent\.com\/tuna-os\/corral\/main\/docs\/screenshots\/a\.png"/);
});

test('leaves an absolute src on an img tag alone', () => {
  const src = '<img src="https://example.com/a.png" />\n';
  assert.equal(fixRelativeLinks(src, 'corral'), src);
});

test('rewrites a relative href on a raw HTML a tag', () => {
  const out = fixRelativeLinks('<a href="docs/guide.md#start">guide</a> <a href="LICENSE"><img src="https://x/y.svg"></a>\n', 'corral');
  assert.match(out, /href="https:\/\/github\.com\/tuna-os\/corral\/blob\/main\/docs\/guide\.md#start"/);
  assert.match(out, /href="https:\/\/github\.com\/tuna-os\/corral\/blob\/main\/LICENSE"/);
});

test('leaves absolute, site-absolute and anchor hrefs alone', () => {
  const src = '<a href="https://example.com/">a</a> <a href="/docs/x">b</a> <a href="#top">c</a> <a href="mailto:a@b.c">d</a>\n';
  assert.equal(fixRelativeLinks(src, 'corral'), src);
});

test('leaves a site-absolute img src alone, it belongs to static/', () => {
  const src = '<img src="/img/screenshots/a.png" alt="x" />\n';
  assert.equal(fixRelativeLinks(src, 'corral'), src);
});

// A relative path resolves against the file that contains it, not the repo
// root. docs/user-guide.md saying `screenshots/a.png` means
// docs/screenshots/a.png. Getting this wrong yields a 404 that still builds,
// because Docusaurus does not validate remote images.

test('resolves a relative image against the source subdirectory', () => {
  const out = fixRelativeLinks('![Fleet](screenshots/generated/web-fleet.png)\n', 'corral', 'docs');
  assert.match(out, /main\/docs\/screenshots\/generated\/web-fleet\.png/);
});

test('resolves ../ back out of the source subdirectory', () => {
  const out = fixRelativeLinks('![x](../assets/a.png)\n', 'corral', 'docs');
  assert.match(out, /main\/assets\/a\.png/);
  assert.doesNotMatch(out, /\.\./);
});

test('resolves a nested source subdirectory', () => {
  const out = fixRelativeLinks('![x](img/a.png)\n', 'tunaOS', 'docs/book/src');
  assert.match(out, /main\/docs\/book\/src\/img\/a\.png/);
});

test('a README at the repo root is unaffected', () => {
  const out = fixRelativeLinks('![x](docs/screenshots/a.png)\n', 'corral', '');
  assert.match(out, /main\/docs\/screenshots\/a\.png/);
});

test('resolves an HTML img src against the source subdirectory', () => {
  const out = fixRelativeLinks('<img src="screenshots/a.png" />\n', 'corral', 'docs');
  assert.match(out, /main\/docs\/screenshots\/a\.png/);
});

test('resolves a relative .md link against the source subdirectory', () => {
  const out = fixRelativeLinks('[spec](design/spec.md)\n', 'corral', 'docs');
  assert.match(out, /blob\/main\/docs\/design\/spec\.md/);
});

test('leaves a site-absolute link alone', () => {
  const src = '[guide](/docs/corral/user-guide)\n';
  assert.equal(fixRelativeLinks(src, 'corral'), src);
});

// #263: bootc-installer/fisherman use dev, changelog-action/kde-build-meta/
// mariner use master — hardcoding main rewrote their links to a branch that
// does not exist for them, 404ing every repo-relative link and image.

test('uses the given branch for a blob link, not a hardcoded main', () => {
  const out = fixRelativeLinks('[docs](./CONTRIBUTING.md)\n', 'bootc-installer', '', 'dev');
  assert.match(out, /github\.com\/tuna-os\/bootc-installer\/blob\/dev\/CONTRIBUTING\.md/);
  assert.doesNotMatch(out, /\/blob\/main\//);
});

test('uses the given branch for a raw image URL, not a hardcoded main', () => {
  const out = fixRelativeLinks('![x](a.png)\n', 'changelog-action', '', 'master');
  assert.match(out, /raw\.githubusercontent\.com\/tuna-os\/changelog-action\/master\/a\.png/);
  assert.doesNotMatch(out, /\/main\//);
});

test('defaults to main when no branch is given, for backward compatibility', () => {
  const out = fixRelativeLinks('[docs](./CONTRIBUTING.md)\n', 'corral');
  assert.match(out, /\/blob\/main\/CONTRIBUTING\.md/);
});

// Repo-relative links that are not .md/.rst files used to fall through the
// regexes unchanged and ship as 404s on the docs site (#135). A LICENSE, a
// YAML file, a release-list link and an anchored .md link all live in the
// source repo, so each has to resolve against github.com.

test('sends a bare LICENSE link to the blob URL', () => {
  const out = fixRelativeLinks('[License](LICENSE)\n', 'tunaOS');
  assert.equal(
    out.trim(),
    '[License](https://github.com/tuna-os/tunaOS/blob/main/LICENSE)',
  );
});

test('sends dual-license filenames to the blob URL', () => {
  const out = fixRelativeLinks('[MIT](LICENSE-MIT) or [Apache](LICENSE-APACHE)\n', 'bootc-migrate');
  assert.match(out, /blob\/main\/LICENSE-MIT/);
  assert.match(out, /blob\/main\/LICENSE-APACHE/);
});

test('points a releases link at the GitHub releases page', () => {
  const out = fixRelativeLinks('[Releases](../../releases)\n', 'bootc-migrate');
  assert.equal(
    out.trim(),
    '[Releases](https://github.com/tuna-os/bootc-migrate/releases)',
  );
});

test('sends a relative YAML link to the blob URL', () => {
  const out = fixRelativeLinks(
    '[`manifests/package-factory.yaml`](../manifests/package-factory.yaml)\n',
    'tunaos-packages',
    'docs',
  );
  assert.equal(
    out.trim(),
    '[`manifests/package-factory.yaml`](https://github.com/tuna-os/tunaos-packages/blob/main/manifests/package-factory.yaml)',
  );
});

test('rewrites the path of an anchored .md link and keeps the anchor', () => {
  const out = fixRelativeLinks('[CLAUDE.md](CLAUDE.md#adding-a-new-page)\n', 'Tavern');
  assert.equal(
    out.trim(),
    '[CLAUDE.md](https://github.com/tuna-os/Tavern/blob/main/CLAUDE.md#adding-a-new-page)',
  );
});

test('sends a bare non-markdown file link to the blob URL', () => {
  const out = fixRelativeLinks(
    '[formula](contrib/homebrew/bluefin-cli.rb)\n',
    'bluefin-cli',
  );
  assert.equal(
    out.trim(),
    '[formula](https://github.com/tuna-os/bluefin-cli/blob/main/contrib/homebrew/bluefin-cli.rb)',
  );
});

test('rewrites a reference-style definition pointing at a directory to the tree URL', () => {
  const out = fixRelativeLinks('[runtime]: runtime/\n', 'iced', '', 'master');
  assert.match(out, /github\.com\/tuna-os\/iced\/tree\/master\/runtime/);
});

test('rewrites a reference-style definition from docs/ against the repo root', () => {
  const out = fixRelativeLinks(
    '[ADR 0001]: architecture-decisions/0001-linear-storage-dag-overlay.md\n',
    'spindle', 'docs',
  );
  assert.match(out, /github\.com\/tuna-os\/spindle\/blob\/main\/docs\/architecture-decisions\/0001-linear-storage-dag-overlay\.md/);
});

test('keeps the anchor on a reference-style definition', () => {
  const out = fixRelativeLinks('[tour example]: examples/README.md#tour\n', 'iced', '', 'master');
  assert.match(out, /blob\/master\/examples\/README\.md#tour/);
});

test('leaves absolute and footnote definitions alone', () => {
  const src = '[ruma]: https://github.com/ruma/ruma\n[^1]: See the matrix spec\n';
  assert.equal(fixRelativeLinks(src, 'spindle', 'docs'), src);
});

// ── frontmatter ───────────────────────────────────────────────────────────────

console.log('\nfrontmatter');

test('emits position, label, title and status', () => {
  const fm = frontmatter('Corral', 101, 'corral', 'stable');
  assert.match(fm, /sidebar_position: 101/);
  assert.match(fm, /sidebar_label: "Corral"/);
  // Without a title the page is named after its file id: "index".
  assert.match(fm, /\ntitle: "Corral"\nhide_title: true\n/);
  assert.match(fm, /status: stable/);
});

test('falls back to unknown status', () => {
  assert.match(frontmatter('X', 1, 'x', null), /status: unknown/);
});

test('subFrontmatter emits a title', () => {
  const fm = subFrontmatter('Testing', 5);
  assert.match(fm, /sidebar_position: 5/);
  assert.match(fm, /title: "Testing"/);
});

// ── isSyncedIndex ─────────────────────────────────────────────────────────────
//
// scripts/synced-trees.mjs asks isSyncedIndex which docs/<slug>/ trees this
// script owns, and Markdown Lint skips those trees because the next sync
// overwrites them. The matcher is written out separately from the template it
// matches, so these cases feed the template's real output through it: change
// frontmatter() without changing the matcher and this fails, instead of a tree
// quietly leaving or entering the style budget.

console.log('\nisSyncedIndex');

test('matches what frontmatter() writes', () => {
  assert.ok(isSyncedIndex(frontmatter('Corral', 101, 'corral', 'stable')));
  assert.ok(isSyncedIndex(frontmatter('X', 1, 'x', null)), 'including the unknown-status default');
});

test('matches an index page written before source_repo existed', () => {
  // Pages of archived repos are never synced again, so they keep this shape.
  assert.ok(isSyncedIndex(
    '---\nsidebar_position: 1\nsidebar_label: "X"\ntitle: "X"\nhide_title: true\n\nstatus: unknown\n---\n\nX.\n',
  ));
});

test('matches an index page with its body and status banner', () => {
  const page = frontmatter('Tromsø', 1, 'tromso', 'alpha') +
    getStatusBanner('alpha') + '\n\nThe image builds with BuildStream.\n';
  assert.ok(isSyncedIndex(page));
});

test('rejects front matter a person typed', () => {
  // docs/mariner/index.md — the same three keys, no blank line before status.
  assert.ok(!isSyncedIndex(
    '---\nsidebar_position: 1\nsidebar_label: "Mariner"\nstatus: alpha\n---\n\nMariner.\n',
  ));
});

test('rejects a subpage template', () => {
  // subFrontmatter is sidebar_position plus a quoted title, which is also what
  // a hand-written page uses — docs/flatpak/guide.md has exactly that shape and
  // no upstream repo. Only the index template decides.
  assert.ok(!isSyncedIndex(subFrontmatter('Contributing', 2)));
});

test('rejects a page with no front matter', () => {
  assert.ok(!isSyncedIndex('# Mandelbrot\n\nA Matrix client.\n'));
});

test('rejects front matter that is not at the start of the file', () => {
  assert.ok(!isSyncedIndex('Intro paragraph.\n\n' + frontmatter('X', 1, 'x', 'alpha')));
});

// ── filesToRemove ─────────────────────────────────────────────────────────────
//
// Reconciles a repo's existing docs/<slug>/ files against what this run wrote,
// so a page deleted upstream (kde-build-meta's TRACKING-POLICY.md, the
// motivating case) is deleted here too. Pure and filesystem-free: the third
// argument is a callback the real caller backs with readFileSync, tests back
// with a plain string.

console.log('\nfilesToRemove');

test('removes nothing when every existing file was written this run', () => {
  const {removable, refused} = filesToRemove(
    ['index.md', 'install.md'],
    ['index.md', 'install.md'],
    () => frontmatter('X', 1, 'x', 'alpha'),
  );
  assert.deepEqual(removable, []);
  assert.deepEqual(refused, []);
});

test('removes a non-index file no longer written, unconditionally', () => {
  // Every non-index write in the real loop goes through subFrontmatter(),
  // whose shape cannot be told apart from a hand-written page's by content
  // alone (see the isSyncedIndex tests above) — but this function is only
  // ever asked about the targetDir a HAND_AUTHORED-excluded repo's own sync
  // just finished writing, so which directory is being asked about already
  // answers the question content can't.
  const {removable, refused} = filesToRemove(
    ['index.md', 'TRACKING-POLICY.md'],
    ['index.md'],
    () => frontmatter('X', 1, 'x', 'alpha'),
  );
  assert.deepEqual(removable, ['TRACKING-POLICY.md']);
  assert.deepEqual(refused, []);
});

test('removes a synced index.md no longer written', () => {
  const {removable, refused} = filesToRemove(
    ['index.md'],
    [],
    () => frontmatter('X', 1, 'x', 'alpha'),
  );
  assert.deepEqual(removable, ['index.md']);
  assert.deepEqual(refused, []);
});

test('refuses an index.md that does not match isSyncedIndex, and does not remove it', () => {
  // Cannot happen for a repo actively syncing (README.md always exists or the
  // write is skipped entirely, and the write always uses frontmatter()) — this
  // is the defensive case for an index.md a person dropped into a targetDir by
  // hand without adding the slug to HAND_AUTHORED.
  const {removable, refused} = filesToRemove(
    ['index.md'],
    [],
    () => '---\nsidebar_position: 1\nsidebar_label: "X"\nstatus: alpha\n---\n\nHand-written.\n',
  );
  assert.deepEqual(removable, []);
  assert.deepEqual(refused, ['index.md']);
});

test('refuses when index.md no longer exists to read (readIndexContent returns null)', () => {
  const {removable, refused} = filesToRemove(
    ['index.md'],
    [],
    () => null,
  );
  assert.deepEqual(removable, []);
  assert.deepEqual(refused, ['index.md']);
});

test('only calls readIndexContent when index.md is actually a removal candidate', () => {
  let calls = 0;
  filesToRemove(['index.md', 'other.md'], ['index.md', 'other.md'], () => {
    calls++;
    return frontmatter('X', 1, 'x', 'alpha');
  });
  assert.equal(calls, 0, 'index.md was written this run, so nothing should read it');
});

test('keeps hand-written pages in a repo whose docs/ folder is not synced', () => {
  // docs/tunaos/: tunaOS is in SKIP_DOCS_DIR, so only index.md and the
  // filtered root docs are written there; introduction.md and the rest are
  // hand-authored and must survive the run.
  const filter = ['README.md', 'ROADMAP.md', 'SECURITY.md', 'CONTRIBUTING.md'];
  const {removable, refused} = filesToRemove(
    ['index.md', 'ROADMAP.md', 'SECURITY.md', 'introduction.md', 'building.md'],
    ['index.md', 'ROADMAP.md'],
    () => frontmatter('X', 1, 'x', 'alpha'),
    file => isRootDoc(file, filter),
  );
  assert.deepEqual(removable, ['SECURITY.md']);
  assert.deepEqual(refused, []);
});

test('isRootDoc knows the default root docs and a repo filter', () => {
  assert.ok(isRootDoc('index.md'));
  assert.ok(isRootDoc('ROADMAP.md'));
  assert.ok(!isRootDoc('getting-started.md'));
  assert.ok(isRootDoc('SECURITY.md', ['SECURITY.md']));
  assert.ok(!isRootDoc('ROADMAP.md', ['SECURITY.md']));
});

// ── markUnparseable ───────────────────────────────────────────────────────────

console.log('\nmarkUnparseable');

test('withFormatMd ends the front matter with mdx: {format: md}, and the index stays synced', () => {
  const page = frontmatter('Hive', 1, 'hive', 'alpha') + 'Body\n';
  const out = withFormatMd(page);
  assert.ok(out.includes('mdx:\n  format: md\n---\n'), out);
  assert.ok(isSyncedIndex(out));
  assert.ok(out.endsWith('Body\n'));
});

asyncTest('marks a page MDX cannot compile and leaves one it can alone', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mdx-'));
  const bad = join(dir, 'bad.md');
  const good = join(dir, 'good.md');
  writeFileSync(bad, subFrontmatter('Bad', 1) + 'lists the <catalog> entries\n');
  writeFileSync(good, subFrontmatter('Good', 2) + 'Fine.\n');
  const compile = async (body) => {
    if (body.includes('<catalog>')) throw new Error('Expected a closing tag for `<catalog>`');
  };
  const marked = await markUnparseable([bad, good], compile);
  assert.equal(marked, 1);
  assert.ok(readFileSync(bad, 'utf8').includes('mdx:\n  format: md\n'));
  assert.ok(!readFileSync(good, 'utf8').includes('format: md'));
  // A page already marked is not marked twice.
  assert.equal(await markUnparseable([bad], compile), 0);
});

asyncTest('rejectExpressions fails a page whose prose MDX would read as JavaScript', async () => {
  const {compile} = await import('@mdx-js/mdx');
  const rejects = async (body) => {
    try {
      await compile(body, {remarkPlugins: [rejectExpressions]});
      return false;
    } catch {
      return true;
    }
  };
  // Compiles, then throws `server is not defined` when the site renders it.
  assert.ok(await rejects('Run it against {server} first.\n'));
  assert.ok(await rejects('{server}\n'));
  assert.ok(await rejects('<img src={logo} />\n'));
  assert.ok(await rejects('import x from "y"\n\nText\n'));
  assert.ok(!(await rejects('Plain text, `{code}` and <img src="a.png" />.\n\n```\n{fenced}\n```\n')));
});

asyncTest('markUnparseable marks a page that hides MDX in an mdx-code-block fence', async () => {
  // Docusaurus unwraps a ```mdx-code-block fence before compiling, so a
  // JavaScript expression or import inside one reaches the build even though it
  // looks like fenced code in the synced file. markUnparseable must see the
  // same unwrapped body the build does and downgrade the page to CommonMark,
  // or the upstream README's code runs at build time. An ordinary code fence
  // carrying the same braces must stay untouched.
  const dir = mkdtempSync(join(tmpdir(), 'mdx-fence-'));
  const smuggled = join(dir, 'smuggled.md');
  const ordinary = join(dir, 'ordinary.md');
  writeFileSync(
    smuggled,
    subFrontmatter('Smuggled', 1) +
      'Intro.\n\n```mdx-code-block\n{process.env}\n```\n\nOutro.\n',
  );
  writeFileSync(
    ordinary,
    subFrontmatter('Ordinary', 2) + 'A sample:\n\n```\n{process.env}\n```\n',
  );
  const marked = await markUnparseable([smuggled, ordinary]);
  assert.equal(marked, 1, 'only the mdx-code-block page should be downgraded');
  assert.ok(readFileSync(smuggled, 'utf8').includes('mdx:\n  format: md\n'));
  assert.ok(!readFileSync(ordinary, 'utf8').includes('format: md'));
});

// Writes a page the way the sync does (sanitizeHtml, then front matter), runs
// markUnparseable on it and returns what is on disk afterwards.
async function syncedPage(source) {
  const dir = mkdtempSync(join(tmpdir(), 'mdx-guard-'));
  const path = join(dir, 'page.md');
  writeFileSync(path, subFrontmatter('Page', 1) + sanitizeHtml(source));
  const marked = await markUnparseable([path]);
  return {marked, page: readFileSync(path, 'utf8')};
}

asyncTest('markUnparseable marks an expression between two code spans that hold comment markers', async () => {
  // `<!--` and `-->` inside code spans are code to the parser, so the text
  // between them is prose and the expression in it compiles. A guard that
  // removes `<!-- … -->` from the text first never sees that expression.
  const inline = await syncedPage('Write `<!--` to open. {process.env} Close with `-->`.\n');
  assert.equal(inline.marked, 1);
  assert.ok(inline.page.includes('mdx:\n  format: md\n'), inline.page);
  const fenced = await syncedPage('```html\n<!--\n```\n\n{process.env}\n\n```html\n-->\n```\n');
  assert.equal(fenced.marked, 1);
  assert.ok(fenced.page.includes('mdx:\n  format: md\n'), fenced.page);
});

asyncTest('markUnparseable leaves no tag in a page whose markup sanitizeHtml read as code', async () => {
  // Each source closes or opens code in a way that is easy to misread. The
  // parser reads the markup as markup; the page must not keep it. sanitizeHtml
  // escapes it after a fence; its code-span pattern still misses the last two,
  // which markUnparseable must catch.
  const script = '<script>document.title = 1</script>';
  const sources = {
    'closing fence with trailing spaces': '```\ncode\n```  \n\n' + script + '\n\n```\n',
    'indented closing fence': '```\ncode\n   ```\n\n' + script + '\n\n```\n',
    'tilde fence closed by a longer run': '~~~\ncode\n~~~~\n\n' + script + '\n\n~~~\n',
    'four-backtick fence around a three-backtick line': '````\n```\n````\n\n' + script + '\n\n```\nx\n```\n',
    'backtick in the info string': 'text\n\n``` a`b\n' + script + '\n\n```\nend\n',
    'double-backtick code span': 'a `` x ` y `` ' + script + ' ` z\n',
    'escaped backticks': 'a \\` ' + script + ' \\` b\n',
  };
  for (const [name, source] of Object.entries(sources)) {
    const {marked, page} = await syncedPage(source);
    const missed = name === 'double-backtick code span' || name === 'escaped backticks';
    assert.equal(marked, missed ? 1 : 0, name);
    assert.equal(page.includes('mdx:\n  format: md\n'), missed, name);
    assert.ok(!page.slice(page.indexOf('\n---\n')).includes('<'), `${name}: ${page}`);
    assert.ok(page.includes('&lt;script>'), name);
  }
});

asyncTest('markUnparseable keeps a page that uses only listed elements and real code', async () => {
  const {marked, page} = await syncedPage(
    '<details>\n<summary>More</summary>\n\nText with <kbd>Ctrl</kbd> and <img src="https://example.com/a.png">.\n\n</details>\n\n' +
      '<!-- a comment -->\n\n```html\n<script>alert(1)</script>\n<!-- {process.env} -->\n```\n\nUse `<script>` and `{braces}` in code.\n',
  );
  assert.equal(marked, 0, page);
  assert.ok(page.includes('<details>') && page.includes('<script>alert(1)</script>'), page);
});

asyncTest('a file name cannot add a key to the front matter of its page', async () => {
  // The docs/ loop makes the title of a page from its file name.
  const name = 'x"\nmdx:\n  format: md\nslug: "zz';
  const fm = subFrontmatter(name, 2);
  assert.equal(fm.split('\n').length, subFrontmatter('Plain', 2).split('\n').length, fm);
  assert.equal(JSON.parse(fm.match(/^title: (.*)$/m)[1]), name);
  // So the guard reads the page. This one is not MDX (`{`), and as CommonMark
  // its fence is inside an HTML block: the markup in it does not stay.
  const dir = mkdtempSync(join(tmpdir(), 'mdx-name-'));
  const path = join(dir, 'page.md');
  writeFileSync(path, fm + sanitizeHtml('Text {\n\n<div>\n```\n<script>document.title = 1</script>\n```\n</div>\n'));
  assert.equal(await markUnparseable([path]), 1);
  assert.ok(!readFileSync(path, 'utf8').includes('<script'), readFileSync(path, 'utf8'));
});

asyncTest('markUnparseable checks a CommonMark page again after a later step rewrote it', async () => {
  // First pass: the tab makes `<div>` indented code, so the line below it is
  // a paragraph and its code span is code. The page keeps that text.
  const first = await syncedPage('Text {\n\n\t<div>\n`<script>document.title = 1</script>`\n</div>\n');
  assert.equal(first.marked, 1);
  assert.ok(first.page.includes('mdx:\n  format: md\n') && first.page.includes('<script>'), first.page);
  // markdownlint --fix writes one space for a hard tab (MD010). `<div>` then
  // opens an HTML block, and the build reads the next line as markup.
  const dir = mkdtempSync(join(tmpdir(), 'mdx-recheck-'));
  const path = join(dir, 'page.md');
  writeFileSync(path, first.page.replace('\t<div>', ' <div>'));
  assert.equal(await markUnparseable([path]), 1);
  const page = readFileSync(path, 'utf8');
  assert.ok(!page.slice(page.indexOf('\n---\n')).includes('<'), page);
  assert.equal(page.match(/\nmdx:\n  format: md\n/g).length, 1, page);
  // A CommonMark page that passes is left as it is.
  assert.equal(await markUnparseable([path]), 0);
  assert.equal(readFileSync(path, 'utf8'), page);
});

test('syncedPagePaths lists the pages of the snapshot that are on disk', () => {
  const dir = mkdtempSync(join(tmpdir(), 'synced-pages-'));
  const docs = join(dir, 'docs');
  mkdirSync(join(docs, 'one'), {recursive: true});
  writeFileSync(join(docs, 'one', 'index.md'), 'a');
  writeFileSync(join(docs, 'one', 'guide.rst'), 'b');
  const snapshot = join(dir, 'synced-docs.json');
  writeFileSync(snapshot, JSON.stringify({
    one: {pages: {'one/index': 'README.md', 'one/guide': 'docs/guide.rst', 'one/gone': 'docs/gone.md'}},
    stale: {status: 'stale'},
  }));
  assert.deepEqual(syncedPagePaths(snapshot, docs), [join(docs, 'one', 'index.md'), join(docs, 'one', 'guide.rst')]);
});

asyncTest('markUnparseable reads a directive the way the build does and keeps the page', async () => {
  // The build parses `:name` as a directive. Its attributes are not a JSX
  // attribute list, and `{key=value}` after it is not an expression.
  const {marked, page} = await syncedPage('Ratio 3:x, done :tada: and :kbd[Ctrl]{key=value}.\n\n:::note\n\nBody\n\n:::\n');
  assert.equal(marked, 0, page);
});

asyncTest('rejectUnlistedElements reads the element name from the tree in both formats', async () => {
  const {compile} = await import('@mdx-js/mdx');
  const rejects = async (body, format) => {
    try {
      await compile(body, {format, remarkPlugins: [rejectUnlistedElements]});
      return false;
    } catch {
      return true;
    }
  };
  assert.ok(await rejects('<script>x</script>\n', 'mdx'));
  assert.ok(await rejects('Text <iframe></iframe> text\n', 'mdx'));
  // A JSX name is case-sensitive: `IMG` is a component, not the `img` element.
  assert.ok(await rejects('<IMG />\n', 'mdx'));
  assert.ok(!(await rejects('<details>\n<summary>x</summary>\n\nBody\n\n</details>\n', 'mdx')));
  assert.ok(await rejects('<ScRiPt>x</ScRiPt>\n', 'md'));
  assert.ok(await rejects('Text <base href="https://example.com/"> text\n', 'md'));
  assert.ok(!(await rejects('<div>\n<img src="a.png">\n</div>\n\n`<script>`\n', 'md')));
});

asyncTest('unwrapMdxCodeBlocks strips only the mdx-code-block fence', () => {
  const unwrapped = unwrapMdxCodeBlocks('a\n\n```mdx-code-block\n{x}\n```\n\nb\n');
  assert.ok(!unwrapped.includes('mdx-code-block'));
  assert.ok(/^\{x\}$/m.test(unwrapped));
  // An ordinary fence is left exactly as it was.
  const plain = 'a\n\n```\n{x}\n```\n';
  assert.equal(unwrapMdxCodeBlocks(plain), plain);
});

// ── getStatusBanner ───────────────────────────────────────────────────────────

console.log('\ngetStatusBanner');

test('returns a banner for each known status', () => {
  for (const s of ['alpha', 'experimental', 'beta', 'internal', 'deprecated']) {
    assert.ok(getStatusBanner(s), `no banner for ${s}`);
  }
});

test('returns null for stable and for an unknown status', () => {
  assert.equal(getStatusBanner('stable'), null);
  assert.equal(getStatusBanner('nonsense'), null);
});

// ── slugify ───────────────────────────────────────────────────────────────────

console.log('\nslugify');

test('lowercases and collapses separators', () => {
  assert.equal(slugify('Bluefin_CLI'), 'bluefin-cli');
  assert.equal(slugify('XFCE Linux'), 'xfce-linux');
  assert.equal(slugify('tunaOS'), 'tunaos');
});

// ── listOrgRepos: the repo listing must cross page boundaries ─────────────────
//
// The bug in #103 was invisible because its output was well-formed: the first
// 30 names, no error, exit 0. So this exercises the real command line against a
// stub `gh` on PATH rather than a stubbed-out function — the flags have to
// actually reach gh for the fix to hold, and a test that mocked listOrgRepos
// itself would pass just as happily against the unpaginated call.
//
// The stub reproduces the part of gh's behaviour that shapes the code: with
// --paginate and --jq, gh runs the filter once per page and concatenates the
// results, so the caller receives one name per line across every page.

console.log('\nlistOrgRepos');

// stubGh writes a fake `gh` into a fresh dir and returns that dir.
//   pages    — array of arrays of repo names, one array per API page
//   paginate — when false, the stub ignores --paginate and answers page 1
//              only, which is the pre-fix behaviour
function stubGh(pages, {paginate = true, publicRepos = null, archivedRepos = 0} = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'gh-stub-'));
  const total = pages.reduce((n, p) => n + p.length, 0);
  const archivedFrom = total - archivedRepos;
  let globalIdx = 0;
  const body = pages
    .map((names, i) => {
      const entries = names
        .map((n) => {
          // The real call emits one `name<TAB>archived` line per repo; emit a
          // literal tab so listOrgRepos parses the real shape.
          const flag = globalIdx >= archivedFrom ? 'true' : 'false';
          globalIdx += 1;
          return `'${n}\t${flag}'`;
        })
        .join(' ');
      return `  ${i}) printf '%s\\n' ${entries} ;;`;
    })
    .join('\n');
  writeFileSync(
    join(dir, 'gh'),
    `#!/bin/sh
# Fake gh for tests. Asserts the flags the real call must carry, then replays
# canned pages the way 'gh api --paginate --jq' concatenates them.
[ "$1" = "api" ] || { echo "stub gh: expected 'api', got '$1'" >&2; exit 64; }
case "$2" in
  orgs/tuna-os) printf '%s\\n' '${publicRepos === null ? '' : publicRepos}' ; exit 0 ;;
esac
case "$2" in
  *per_page=*) ;;
  *) echo "stub gh: no per_page in '$2'" >&2; exit 65 ;;
esac
paginate=0
jq_archived=0
prev=""
for a in "$@"; do
  [ "$a" = "--paginate" ] && paginate=1
  [ "$prev" = "--jq" ] && case "$a" in *archived*) jq_archived=1 ;; esac
  prev="$a"
done
[ "$paginate" = "1" ] || { echo "stub gh: called without --paginate" >&2; exit 66; }
[ "$jq_archived" = "1" ] || { echo "stub gh: --jq filter does not mention 'archived'" >&2; exit 67; }
last=${paginate ? pages.length - 1 : 0}
i=0
while [ "$i" -le "$last" ]; do
  case "$i" in
${body}
  esac
  i=$((i + 1))
done
`,
  );
  chmodSync(join(dir, 'gh'), 0o755);
  return dir;
}

// withPath runs fn with dir at the front of PATH, then restores it.
function withPath(dir, fn) {
  const saved = process.env.PATH;
  process.env.PATH = `${dir}:${saved}`;
  try {
    return fn();
  } finally {
    process.env.PATH = saved;
  }
}

// 137 repos over two pages: the shape the tuna-os org is actually in, and the
// case the old call got wrong. 100 + 37, because PER_PAGE is 100.
const page1 = Array.from({length: PER_PAGE}, (_, i) => `repo-${String(i).padStart(3, '0')}`);
const page2 = Array.from({length: 37}, (_, i) => `repo-${String(i + PER_PAGE).padStart(3, '0')}`);

test('collects repos from every page, not just the first', () => {
  const {names} = withPath(stubGh([page1, page2]), () => listOrgRepos());
  assert.equal(names.length, page1.length + page2.length);
  assert.ok(names.includes('repo-000'), 'lost the first page');
  assert.ok(names.includes('repo-136'), 'lost the last page — this is #103');
});

test('passes --paginate and per_page to gh', () => {
  // The stub exits non-zero if either is missing, so a call that dropped them
  // throws here rather than silently returning a short list.
  assert.doesNotThrow(() => withPath(stubGh([page1, page2]), () => listOrgRepos()));
});

test('de-duplicates names repeated across a page boundary', () => {
  const {names} = withPath(stubGh([['a', 'b'], ['b', 'c']]), () => listOrgRepos());
  assert.deepEqual(names, ['a', 'b', 'c']);
});

test('an unpaginated gh yields only page 1 — the regression this guards', () => {
  // Same stub with paginate off: proves the assertion above is load-bearing
  // and that a listing capped at a page still looks perfectly well-formed.
  const {names} = withPath(stubGh([['a', 'b'], ['c']], {paginate: false}), () =>
    listOrgRepos(),
  );
  assert.deepEqual(names, ['a', 'b']);
});

test('the --jq filter excludes archived repos (#154)', () => {
  // The stub itself refuses to answer (exit 67) unless the --jq argument
  // mentions 'archived' — so this only passes if the real call actually
  // filters, the same way the --paginate test above only passes if the real
  // call actually paginates. A stub that just returned a canned non-archived
  // list would pass whether or not listOrgRepos ever asked for the filter.
  assert.doesNotThrow(() => withPath(stubGh([page1, page2]), () => listOrgRepos()));
});

test('counts archived repos so the truncation check sees the full listing (#278)', () => {
  // The last two names are archived: they are counted but not synced.
  const {names, archived} = withPath(
    stubGh([['a', 'b'], ['c', 'd', 'e']], {archivedRepos: 2}),
    () => listOrgRepos(),
  );
  assert.deepEqual(names, ['a', 'b', 'c']);
  assert.equal(archived, 2);
});

// ── findCaseCollisions: a case-insensitive filesystem sees one file, not two ───
//
// tacklebox/USER-GUIDE.md (synced) and tacklebox/user-guide.md (hand-authored)
// coexisted until #153 removed the duplicate by hand — invisible on every
// case-sensitive dev machine and CI runner, and a broken checkout on macOS.
// A future sync run can recreate this the same way it happened the first
// time, so this guards against the class of bug, not just that one instance.

console.log('\nfindCaseCollisions');

// mkTree materializes a nested {name: content | subtree} description as real
// files under a fresh temp dir and returns that dir's path.
function mkTree(spec, root = mkdtempSync(join(tmpdir(), 'case-collision-'))) {
  for (const [name, value] of Object.entries(spec)) {
    const path = join(root, name);
    if (typeof value === 'string') {
      writeFileSync(path, value);
    } else {
      mkdirSync(path, {recursive: true});
      mkTree(value, path);
    }
  }
  return root;
}

test('reports nothing for a tree with no collisions', () => {
  const root = mkTree({tacklebox: {'user-guide.md': 'x', 'index.md': 'y'}, tromso: {'index.md': 'z'}});
  assert.deepEqual(findCaseCollisions(root), []);
});

test('flags two files that differ only by case in the same directory', () => {
  const root = mkTree({tacklebox: {'USER-GUIDE.md': 'synced', 'user-guide.md': 'hand-authored'}});
  const collisions = findCaseCollisions(root);
  assert.equal(collisions.length, 1);
  assert.deepEqual(
    [...collisions[0]].sort(),
    ['tacklebox/USER-GUIDE.md', 'tacklebox/user-guide.md'],
  );
});

test('flags a directory-name collision, not just a filename collision', () => {
  const root = mkTree({Tromso: {'index.md': 'a'}, tromso: {'Index.md': 'b'}});
  const collisions = findCaseCollisions(root);
  assert.equal(collisions.length, 1);
  assert.deepEqual(
    [...collisions[0]].sort(),
    ['Tromso/index.md', 'tromso/Index.md'],
  );
});

test('does not flag files with the same case in different directories', () => {
  const root = mkTree({tacklebox: {'index.md': 'a'}, tromso: {'index.md': 'b'}});
  assert.deepEqual(findCaseCollisions(root), []);
});

// ── checkListing: truncation has to be loud ───────────────────────────────────

console.log('\ncheckListing');

test('accepts a listing that is longer than the org public count', () => {
  const {fatal, warnings} = checkListing(137, 130);
  assert.deepEqual(fatal, []);
  assert.deepEqual(warnings, []);
});

test('accepts an active-only listing once archived repos are counted (#278)', () => {
  // 37 active + 20 archived against an org that reports 57 public repos:
  // the shape that broke the daily sync on 08-14. The listing is complete,
  // so the archived count must be part of the cross-check — and its
  // presence should be loud, just not fatal.
  const {fatal, warnings} = checkListing(57, 57, PER_PAGE, 20);
  assert.deepEqual(fatal, []);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /archived/);
});

test('still fails when even the full listing is short of the org count', () => {
  const {fatal} = checkListing(37, 57, PER_PAGE, 20);
  assert.equal(fatal.length, 1);
  assert.match(fatal[0], /truncated/);
  assert.match(fatal[0], /archived/);
});

test('fails a listing shorter than the org public repo count', () => {
  const {fatal} = checkListing(DEFAULT_PAGE_SIZE, 57);
  assert.equal(fatal.length, 1);
  assert.match(fatal[0], /truncated/);
});

test('fails an empty listing rather than reading it as nothing to do', () => {
  const {fatal} = checkListing(0, null);
  assert.equal(fatal.length, 1);
  assert.match(fatal[0], /empty/);
});

test('warns on exactly 30 — the default page size, the #103 signature', () => {
  const {warnings} = checkListing(DEFAULT_PAGE_SIZE, null);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /default page size/);
});

test('warns on an exact multiple of the page size', () => {
  const {warnings} = checkListing(PER_PAGE * 2, null);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /page boundary/);
});

test('says nothing about an ordinary count with no cross-check', () => {
  const {fatal, warnings} = checkListing(47, null);
  assert.deepEqual(fatal, []);
  assert.deepEqual(warnings, []);
});

// ── discoverRepos: a truncated listing gets one retry before it's fatal ────────
//
// #242: the daily sync failed on a listing that held 37 of the org's 57
// public repos — not a --paginate regression (checkListing's original job),
// but a transient truncation (the run's own evidence pointed at secondary
// rate limiting mid-pagination). discoverRepos absorbs a one-off like that
// with a single retry, while still failing for good on a listing that stays
// short every time — the shape a real --paginate regression takes.

console.log('\ndiscoverRepos');

// fakeExec answers the two gh calls listOrgRepos/orgPublicRepoCount make,
// returning canned per-attempt {repoCount, publicCount} pairs. The attempt
// counter advances on the orgPublicRepoCount call, which always runs second
// within a single discoverRepos attempt.
function fakeExec(attempts) {
  let i = 0;
  return (cmd) => {
    const {repoCount, publicCount, archivedRepos = 0} = attempts[Math.min(i, attempts.length - 1)];
    if (cmd.includes('/repos?')) {
      return Array.from(
        {length: repoCount},
        (_, n) => `repo-${n}\t${n >= repoCount - archivedRepos ? 'true' : 'false'}`,
      ).join('\n');
    }
    if (cmd.startsWith('gh api orgs/')) {
      i += 1;
      return String(publicCount);
    }
    throw new Error(`fakeExec: unexpected command: ${cmd}`);
  };
}

test('does not retry when the first listing is already fine', () => {
  const sleeps = [];
  const result = discoverRepos(
    fakeExec([{repoCount: 57, publicCount: 57}]),
    (ms) => sleeps.push(ms),
  );
  assert.equal(result.attempts, 1);
  assert.deepEqual(result.fatal, []);
  assert.deepEqual(sleeps, []);
});

test('does not retry when archived repos explain a short active list (#278)', () => {
  // The real org shape: 57 repos returned, 20 of them archived, 37 active.
  // The listing is complete — no retry, no fatal, just the archived warning.
  const sleeps = [];
  const result = discoverRepos(
    fakeExec([{repoCount: 57, publicCount: 57, archivedRepos: 20}]),
    (ms) => sleeps.push(ms),
  );
  assert.equal(result.attempts, 1);
  assert.equal(result.listed.length, 37);
  assert.equal(result.archived, 20);
  assert.deepEqual(result.fatal, []);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /archived/);
  assert.deepEqual(sleeps, []);
});

test('retries once and recovers from a transient truncation', () => {
  const sleeps = [];
  const result = discoverRepos(
    fakeExec([
      {repoCount: 37, publicCount: 57}, // attempt 1: truncated, same shape as #242
      {repoCount: 57, publicCount: 57}, // attempt 2: clean
    ]),
    (ms) => sleeps.push(ms),
  );
  assert.equal(result.attempts, 2);
  assert.equal(result.listed.length, 57);
  assert.deepEqual(result.fatal, []);
  assert.deepEqual(sleeps, [RETRY_DELAY_MS]);
});

test('gives up after a second attempt that is still short', () => {
  const result = discoverRepos(
    fakeExec([{repoCount: 30, publicCount: 57}]), // same short answer every time
    () => {},
  );
  assert.equal(result.attempts, 2);
  assert.equal(result.fatal.length, 1);
  assert.match(result.fatal[0], /truncated/);
});

// ── readRepoSource, transformRepoDocs, planRepoReconciliation ──────────────────

console.log('\nreconciliation planner & source/transform contracts');

test('readRepoSource collects eligible docs and rejects escaping symlinks', () => {
  const root = mkdtempSync(join(tmpdir(), 'source-snap-'));
  const cloneDir = join(root, 'repo');
  const outside = join(root, 'outside');
  try {
    mkdirSync(join(cloneDir, 'docs'), {recursive: true});
    mkdirSync(join(cloneDir, 'icefish'), {recursive: true});
    mkdirSync(outside, {recursive: true});
    writeFileSync(join(outside, 'secret.md'), 'SECRET');
    writeFileSync(join(cloneDir, 'README.md'), '# Repo\n\nBody\n');
    writeFileSync(join(cloneDir, 'ROADMAP.md'), '# Roadmap\n\nPlans\n');
    writeFileSync(join(cloneDir, 'NOTES.md'), 'Ignored\n');
    writeFileSync(join(cloneDir, 'docs/SUMMARY.md'), 'Ignored summary\n');
    writeFileSync(join(cloneDir, 'docs/guide.md'), '# Guide\n\nSteps\n');
    symlinkSync(join(outside, 'secret.md'), join(cloneDir, 'SECURITY.md'));
    symlinkSync(join(outside, 'secret.md'), join(cloneDir, 'docs/escape.md'));
    writeFileSync(join(cloneDir, 'icefish/README.md'), '# Icefish\n\nSubdir\n');

    assert.equal(isSourceFile(cloneDir, join(cloneDir, 'README.md')), true);
    assert.equal(isSourceFile(cloneDir, join(cloneDir, 'SECURITY.md')), false);

    const snap = readRepoSource(cloneDir, {
      subdirReadmes: [{dir: 'icefish', slug: 'icefish', label: 'icefish'}],
    });
    assert.equal(snap.readme, '# Repo\n\nBody\n');
    assert.deepEqual(snap.rootDocs.map((d) => d.file), ['ROADMAP.md']);
    assert.deepEqual(snap.docsFiles.map((d) => d.file), ['guide.md']);
    assert.deepEqual(snap.subdirReadmes.map((s) => s.slug), ['icefish']);
  } finally {
    rmSync(root, {recursive: true, force: true});
  }
});

asyncTest('transformRepoDocs titles a docs page from its heading, then its file name', async () => {
  const {desiredFiles} = await transformRepoDocs({
    readme: null,
    rootDocs: [],
    docsFiles: [
      {file: 'ci-cd.md', content: '# CI/CD with `just` and [Actions](https://example.org)\n\nBody.\n'},
      {file: 'no-heading.md', content: 'Body.\n'},
    ],
  }, {repo: 'x', branch: 'main', slug: 'x', label: 'X'});
  assert.match(desiredFiles[0].content, /^title: "CI\/CD with just and Actions"$/m);
  assert.match(desiredFiles[1].content, /^title: "no heading"$/m);
});

asyncTest('transformRepoDocs maps a source snapshot to destination-relative files without fs', async () => {
  const {desiredFiles, subdirWrites} = await transformRepoDocs({
    readme: '# Example\n\nSee [Guide](docs/guide.md).\n',
    rootDocs: [{file: 'ROADMAP.md', upper: 'ROADMAP', content: '# Roadmap\n\nNext\n'}],
    docsSubdir: 'docs',
    docsFiles: [
      {file: 'README.md', content: '# Nested\n\nHello\n'},
      {file: 'roadmap.md', content: '# Docs roadmap\n\nDetails\n'},
    ],
    subdirReadmes: [{dir: 'icefish', slug: 'icefish', label: 'icefish', content: '# Icefish\n\nHi\n'}],
  }, {
    repo: 'example',
    branch: 'dev',
    slug: 'example',
    label: 'Example',
    status: 'alpha',
  });

  assert.deepEqual(desiredFiles.map((f) => f.file), ['index.md', 'ROADMAP.md', 'docs-README.md', 'docs-roadmap.md']);
  assert.ok(isSyncedIndex(desiredFiles[0].content));
  assert.ok(desiredFiles[0].content.includes('https://github.com/tuna-os/example/blob/dev/docs/guide.md'));
  assert.equal(desiredFiles[0].pageId, 'example/index');
  assert.equal(desiredFiles[2].source, 'docs/README.md');
  assert.equal(subdirWrites.length, 1);
  assert.equal(subdirWrites[0].slug, 'icefish');
  assert.equal(subdirWrites[0].pageId, 'icefish/index');
});

test('planRepoReconciliation returns writes, deletions, conflicts, and provenance pages', () => {
  const plan = planRepoReconciliation({
    slug: 'example',
    desiredFiles: [
      {file: 'ROADMAP.md', content: 'new roadmap', source: 'ROADMAP.md', pageId: 'example/ROADMAP'},
    ],
    subdirWrites: [
      {slug: 'sub', file: 'index.md', content: 'sub index', source: 'sub/README.md', pageId: 'sub/index'},
    ],
    existingFiles: ['index.md', 'ROADMAP.md', 'OLD-PAGE.md'],
    readIndexContent: () => '# Hand-authored index\n',
  });

  assert.equal(plan.handAuthored, false);
  assert.deepEqual(plan.writes.map((w) => w.file), ['ROADMAP.md']);
  assert.deepEqual(plan.deletions, ['OLD-PAGE.md']);
  assert.deepEqual(plan.conflicts, ['index.md']);
  assert.deepEqual(plan.pages, {
    'example/ROADMAP': 'ROADMAP.md',
    'sub/index': 'sub/README.md',
  });
});

test('planRepoReconciliation returns an empty plan for hand-authored directories', () => {
  const plan = planRepoReconciliation({
    slug: 'mariner',
    desiredFiles: [{file: 'index.md', content: 'x', source: 'README.md', pageId: 'mariner/index'}],
    existingFiles: ['index.md', 'custom.md'],
    handAuthored: true,
  });
  assert.equal(plan.handAuthored, true);
  assert.deepEqual(plan.writes, []);
  assert.deepEqual(plan.deletions, []);
  assert.deepEqual(plan.conflicts, []);
  assert.deepEqual(plan.pages, {});
});

test('applyRepoPlan writes desired files, removes deletions, and preserves conflicts and subdirs', () => {
  const root = mkdtempSync(join(tmpdir(), 'apply-plan-'));
  try {
    const dest = join(root, 'docs');
    const targetDir = join(dest, 'example');
    mkdirSync(join(targetDir, 'img'), {recursive: true});
    writeFileSync(join(targetDir, 'index.md'), '# Hand-authored\n');
    writeFileSync(join(targetDir, 'OBSOLETE.md'), 'old');
    writeFileSync(join(targetDir, 'img/diagram.png'), 'png');

    const existingFiles = readExistingTargetFiles(targetDir);
    assert.deepEqual(existingFiles.sort(), ['OBSOLETE.md', 'index.md']);

    const plan = planRepoReconciliation({
      slug: 'example',
      desiredFiles: [{file: 'guide.md', content: '# Guide\n', source: 'docs/guide.md', pageId: 'example/guide'}],
      subdirWrites: [{slug: 'sub', file: 'index.md', content: '# Sub\n', source: 'sub/README.md', pageId: 'sub/index'}],
      existingFiles,
      readIndexContent: () => readFileSync(join(targetDir, 'index.md'), 'utf8'),
    });

    const result = applyRepoPlan(dest, plan);
    assert.deepEqual(result.writtenPaths, [
      join(dest, 'example', 'guide.md'),
      join(dest, 'sub', 'index.md'),
    ]);
    assert.equal(readFileSync(join(targetDir, 'guide.md'), 'utf8'), '# Guide\n');
    assert.equal(readFileSync(join(dest, 'sub', 'index.md'), 'utf8'), '# Sub\n');
    assert.equal(existsSync(join(targetDir, 'OBSOLETE.md')), false);
    assert.equal(existsSync(join(targetDir, 'index.md')), true);
    assert.equal(existsSync(join(targetDir, 'img/diagram.png')), true);
  } finally {
    rmSync(root, {recursive: true, force: true});
  }
});

// ── sync config: scripts/sync-org-docs.config.json ───────────────────────────

console.log('\nsync config');

test("loadProtectedRepos loads all expected slugs and fails closed on empty or missing entries", async () => {
  const { HAND_AUTHORED, loadProtectedRepos } = await import("../sync-org-docs.mjs");
  assert.equal(HAND_AUTHORED.size, 8);
  for (const slug of ["mariner", "gtk-office-suite", "mandelbrot", "remora", "dakota", "blueshell", "ghostty", "tuna-mail"]) {
    assert.equal(HAND_AUTHORED.has(slug), true);
  }
  assert.throws(() => loadProtectedRepos({ protected_repos: [] }), /hand-authored protection is empty/);
  assert.throws(() => loadProtectedRepos({ protected_repos: [{ slug: "mariner" }] }), /missing/);
});

test('ROOT_DOC_FILTER stays keyed by repo, so tunaOS keeps its root-doc allowlist', async () => {
  // The consumer reads ROOT_DOC_FILTER[repo]; a bare array here would drop
  // the tunaOS filter and sync every root doc instead.
  const { ROOT_DOC_FILTER } = await import('../sync-org-docs.mjs');
  assert.equal(Array.isArray(ROOT_DOC_FILTER), false);
  assert.deepEqual(ROOT_DOC_FILTER.tunaOS, ['README.md', 'ROADMAP.md', 'SECURITY.md', 'CONTRIBUTING.md']);
  assert.equal(ROOT_DOC_FILTER.wootc, undefined);
});

// ── summary ───────────────────────────────────────────────────────────────────

for (const run of pending) await run();

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
