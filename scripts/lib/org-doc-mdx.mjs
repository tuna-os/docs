// MDX compilation guard and CommonMark fallback for synced pages.
//
// Kept separate from the pure transform and reconciliation planner so site
// rendering packages (@mdx-js/mdx, @docusaurus/mdx-loader) are only loaded
// lazily when markUnparseable() runs, preserving zero-dependency ownership
// imports in lint/STE checkouts.

import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {HTML_ELEMENTS} from './org-doc-transform.mjs';

// unwrapMdxCodeBlocks strips the ```mdx-code-block fence wrapper, leaving its
// contents inline — exactly what Docusaurus's own MDX preprocessor does before
// compiling any page (see @docusaurus/mdx-loader preprocessor.js, which calls
// @docusaurus/utils unwrapMdxCodeBlocks). The output must equal that of
// @docusaurus/utils 3.10.2 lib/markdownUtils.js so the guard below compiles the
// same text the site build will. Only the `mdx-code-block` info-string is
// touched; an ordinary ``` code fence is left intact.
//
// Docusaurus matches opener, contents and closer with one lazy pattern, which
// reads to the end of the page for every unclosed opener. Upstream pages are
// untrusted, so this version searches for the closer separately and stops at
// the first opener that has none: no later opener can have one either.
function unwrapMdxCodeBlocks(content) {
  // Docusaurus supports only 3 and 4 backticks.
  const threeBackticks = unwrapFences(
    content,
    /(?<begin>^|\r?\n)\x20*```\x20*mdx-code-block\r?\n/g,
    /\r?\n\x20*```(?<end>\r?\n|$)/g,
  );
  return unwrapFences(
    threeBackticks,
    /(?<begin>^|\r?\n)\x20*````\x20*mdx-code-block\r?\n/g,
    /\r?\n\x20*````(?<end>\r?\n|$)/g,
  );
}

function unwrapFences(content, opener, closer) {
  let result = '';
  let position = 0;
  for (let open = opener.exec(content); open; open = opener.exec(content)) {
    closer.lastIndex = opener.lastIndex;
    const close = closer.exec(content);
    if (!close) break;
    result += content.slice(position, open.index) + open.groups.begin
      + content.slice(opener.lastIndex, close.index) + close.groups.end;
    position = closer.lastIndex;
    opener.lastIndex = position;
  }
  return result + content.slice(position);
}

// buildSyntax returns the syntax extensions the site build parses a page with.
//
// The guard is only as good as its agreement with the build about what is
// code, what is a comment and what is markup. A regular expression that removed
// `<!-- … -->` from the page first did not agree: a comment marker inside a
// code span is code to the parser, so the text between two such spans was
// hidden from the guard and still compiled by the build. Parse with the build's
// own extensions instead, loaded from the loader that builds the site, in the
// order that loader applies them.
async function buildSyntax() {
  const {createRequire} = await import('node:module');
  const loader = createRequire(createRequire(import.meta.url).resolve('@docusaurus/mdx-loader'));
  const plugin = async (name) => (await import(pathToFileURL(loader.resolve(name)).href)).default;
  return [
    await plugin('remark-directive'),
    await plugin('remark-gfm'),
    await plugin('@slorber/remark-comment'),
  ];
}

function findExpression(node) {
  if (node.type === 'mdxjsEsm') return node.value.trim().split('\n')[0];
  if ((node.type === 'mdxFlowExpression' || node.type === 'mdxTextExpression') && node.value.trim()) {
    return `{${node.value.trim()}}`;
  }
  // A directive node (`:name[label]{key=value}`) keeps its attributes in an
  // object. Only a JSX element has the list this loop reads.
  for (const attr of Array.isArray(node.attributes) ? node.attributes : []) {
    if (attr.type === 'mdxJsxExpressionAttribute') return `{${attr.value}}`;
    if (attr.value?.type === 'mdxJsxAttributeValueExpression') return `{${attr.value.value}}`;
  }
  return null;
}

// rejectExpressions fails the compile on a JavaScript expression or import.
// `{server}` in an upstream README is prose to GitHub, but MDX compiles it to a
// reference to a variable that does not exist, and the page then fails when
// the site renders it rather than when it compiles. A synced page never means
// JavaScript, so any expression marks it.
function rejectExpressions() {
  return (tree) => {
    const walk = (node) => {
      const found = findExpression(node);
      if (found) throw new Error(`JavaScript expression \`${found}\` in prose`);
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

function findUnlistedElement(node) {
  // MDX: a tag is a JSX element. JSX names are case-sensitive, and a name that
  // is not a listed HTML element is a component the site does not define.
  if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
    return node.name === null || HTML_ELEMENTS.has(node.name) ? null : node.name;
  }
  // CommonMark: raw HTML is one opaque node that the build parses as HTML.
  if (node.type === 'html') {
    for (const [, name] of node.value.matchAll(/<\/?([a-zA-Z][^\s/>]*)/g)) {
      if (!HTML_ELEMENTS.has(name.toLowerCase())) return name;
    }
  }
  return null;
}

// rejectUnlistedElements fails a page whose parsed tree holds an HTML element
// outside the allowlist.
//
// sanitizeHtml escapes those elements in the text, but it finds code blocks
// and code spans with regular expressions, and the parser does not always
// agree with it: a fence closed by a line with trailing spaces is closed for
// the parser and still open for the regular expression. Markup after such a
// line reached the build as written. The tree is what the build renders, so
// the allowlist is checked there too.
function rejectUnlistedElements() {
  return (tree) => {
    const walk = (node) => {
      const found = findUnlistedElement(node);
      if (found) throw new Error(`Element \`<${found}>\` is outside the allowlist`);
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

// withFormatMd adds `mdx: {format: md}` at the end of the front matter.
function withFormatMd(content) {
  return content.replace(/^(---\n[\s\S]*?\n)---\n/, '$1mdx:\n  format: md\n---\n');
}

// markUnparseable compiles each synced page as MDX, the way the site build
// will, and marks one that does not compile `mdx: {format: md}` (Docusaurus's
// per-page front matter, `frontMatter.mdx.format`) so Docusaurus reads
// it as CommonMark instead.
//
// sanitizeHtml handles the shapes of upstream markdown seen so far, but an
// upstream README is free to contain anything GitHub renders, and one page MDX
// cannot parse fails the whole site build: every synced update then waits
// until someone teaches the sanitizer the new shape. As CommonMark the page
// builds. Raw HTML is live in that format, so the page is compiled once more
// as CommonMark with the element allowlist, and one that fails has every `<`
// escaped. The warning names the page so the sanitizer can learn the shape
// later.
//
// The body is run through unwrapMdxCodeBlocks first, because Docusaurus does
// the same before it compiles. Without that, a ```mdx-code-block fence hid its
// contents from this guard — rejectExpressions saw only a fenced code span and
// passed — while the build unwrapped the fence and compiled (and prerendered)
// the JavaScript expression or `import`/`export` inside it. The guard must see
// what the build sees, or an upstream README smuggles executable MDX past it.
async function markUnparseable(paths, compile = null) {
  const mdxCompile = compile ?? (await import('@mdx-js/mdx')).compile;
  const options = compile
    ? {}
    : {remarkPlugins: [...(await buildSyntax()), rejectExpressions, rejectUnlistedElements]};
  let marked = 0;
  for (const path of paths) {
    const content = readFileSync(path, 'utf8');
    const fm = content.match(/^---\n[\s\S]*?\n---\n/);
    if (!fm) continue;
    // A page that is CommonMark already is not exempt. Its front matter says
    // how the build reads it, not that its text was checked as it stands now:
    // a step that rewrites a page after the first pass can change what the
    // parser reads as markup.
    const isMd = /\nmdx:\n  format: md\n/.test(fm[0]);
    const body = unwrapMdxCodeBlocks(content.slice(fm[0].length));
    let reason = 'marked CommonMark';
    if (!isMd) {
      try {
        await mdxCompile(body, options);
        continue;
      } catch (e) {
        reason = `not valid MDX (${String(e.message).split('\n')[0]})`;
      }
    }
    // CommonMark renders raw HTML as it is written, so a page that leaves MDX
    // needs the element check again in the format it will be built in. A page
    // that fails it keeps its text and loses every tag.
    let page = content;
    try {
      await mdxCompile(body, {...options, format: 'md'});
      if (isMd) continue;
    } catch (e) {
      page = fm[0] + content.slice(fm[0].length).replace(/</g, '&lt;');
      reason += `; ${String(e.message).split('\n')[0]}, so every \`<\` is escaped`;
    }
    writeFileSync(path, isMd ? page : withFormatMd(page));
    marked++;
    console.warn(`  ⚠️  ${path} is ${reason}; built as CommonMark`);
  }
  return marked;
}

// syncedPagePaths lists the pages the sync has written, from the snapshot the
// sync keeps of them. `--recheck` reads the pages again after a later step of
// the workflow has rewritten them.
function syncedPagePaths(provenancePath = 'src/data/synced-docs.json', destination = 'docs') {
  const provenance = JSON.parse(readFileSync(provenancePath, 'utf8'));
  const paths = [];
  for (const {pages = {}} of Object.values(provenance)) {
    for (const id of Object.keys(pages)) {
      for (const ext of ['md', 'rst']) {
        const path = join(destination, `${id}.${ext}`);
        if (existsSync(path)) paths.push(path);
      }
    }
  }
  return paths;
}

export {
  markUnparseable,
  syncedPagePaths,
  unwrapMdxCodeBlocks,
  rejectExpressions,
  rejectUnlistedElements,
  withFormatMd,
};
