// Pure Markdown-to-MDX transformations used by the organization-doc sync.
//
// This module deliberately has no filesystem, process, or network dependencies.
// The command entrypoint owns repository discovery and destination mutation;
// callers can use these helpers without loading that orchestration.

import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);

const ORG = 'tuna-os';

// onProse applies fn to the prose of a markdown document, leaving fenced code
// blocks and inline-code spans exactly as they were.
//
// Every MDX-safety rewrite below is a regex over `<`, and README files are
// mostly shell. `--since=<30d>` in a bash sample and `<30s` in a prose table
// look identical to a regex; only one of them may be escaped. Rewriting inside
// a fence produces a site that builds and documents commands that do not run,
// which is worse than the build failure it replaces.
function onProse(content, fn) {
  // Split on fenced blocks, so the odd-indexed parts are code and pass through
  // untouched.
  return splitFences(content)
    .map((part, i) => {
      if (i % 2 === 1) return part; // a fenced block
      // Same again for inline `code` spans within the prose. A span may wrap
      // onto the next line of its paragraph (CommonMark allows it), but not
      // across a blank line.
      return part
        .split(/(`(?:[^`\n]|\n(?![ \t]*\n))*`)/g)
        .map((span, j) => (j % 2 === 1 ? span : fn(span)))
        .join('');
    })
    .join('');
}

// splitFences returns [prose, fence, prose, …, prose]. Whether a line opens or
// ends a fence depends on the blocks around it, so micromark finds the fences,
// reading the page as the MDX build does (buildSyntax in org-doc-mdx.mjs). A
// fence with no closing line is prose, which hides nothing from the sanitizer:
// only its marker is set apart, like a fence.
function splitFences(content) {
  if (!/```|~~~/.test(content)) return [content];
  // Loaded here so that the module still imports without node_modules.
  const {parse, postprocess, preprocess} = require('micromark');
  const {directive} = require('micromark-extension-directive');
  const {gfm} = require('micromark-extension-gfm');
  const {comment} = require('@slorber/remark-comment');
  const {mdxjs} = require('micromark-extension-mdxjs');
  const read = (...syntax) => {
    const extensions = [...syntax, directive(), gfm(), comment];
    return postprocess(
      parse({extensions}).document().write(preprocess()(content, null, true)),
    );
  };
  // MDX's own syntax is exact, and throws on a page it cannot read, such as one
  // with `<30s` still to escape. mdxBlocks stands in for that page. The next
  // round of sanitizeHtml reads the escaped text with MDX's syntax again.
  let events;
  try {
    events = read(mdxjs());
  } catch {
    events = read(mdxBlocks);
  }
  // Cut by line: the parser's offsets leave out a byte order mark.
  const lines = content.split(/(?<=\n|\r(?!\n))/);
  const offsets = [0];
  for (const line of lines) offsets.push(offsets.at(-1) + line.length);

  const parts = [];
  let copied = 0;
  let markers = 0;
  for (const [kind, {type, start, end}] of events) {
    if (kind !== 'exit') continue;
    if (type === 'codeFencedFence') markers++;
    if (type !== 'codeFenced') continue;
    const closed = markers === 2;
    markers = 0;
    const opener = lines[start.line - 1];
    const marker = opener.search(/```|~~~/);
    const from = offsets[start.line - 1] + marker;
    // Of an unclosed fence only the marker is kept apart, so that its
    // backticks cannot pair into an inline code span.
    const to = closed
      ? offsets[end.line - 1] + lines[end.line - 1].trimEnd().length
      : from + opener.slice(marker).match(/^(`+|~+)/)[0].length;
    parts.push(content.slice(copied, from), content.slice(from, to));
    copied = to;
  }
  parts.push(content.slice(copied));
  return parts;
}

// mdxBlocks is what MDX changes about blocks, for a page MDX cannot read yet.
// There is no indented code and there are no HTML blocks, and tags that end
// their line are a block of their own, however many lines they span.
const mdxBlocks = {
  disable: {null: ['autolink', 'codeIndented', 'htmlFlow', 'htmlText']},
  flow: {60: {name: 'tagLine', tokenize: tokenizeTagLine}},
};

function tokenizeTagLine(effects, ok, nok) {
  const self = this;
  let quote = null;
  return start;

  function start(code) {
    effects.enter('tagLine');
    effects.enter('data');
    return open(code);
  }

  function open(code) {
    effects.consume(code); // `<`
    return name;
  }

  function name(code) {
    if (code === 47) { // `/`
      effects.consume(code);
      return letter;
    }
    return letter(code);
  }

  function letter(code) {
    if (code === null || !/[a-z]/i.test(String.fromCharCode(code))) return nok(code);
    effects.consume(code);
    return inside;
  }

  function inside(code) {
    if (code === null) return nok(code);
    if (code < -2) { // line ending
      effects.exit('data');
      effects.enter('lineEnding');
      effects.consume(code);
      effects.exit('lineEnding');
      return lineStart;
    }
    // MDX has no `<` there. Stopping keeps a page of unclosed tags quick.
    if (code === 60 && !quote) return nok(code);
    effects.consume(code);
    if (quote) {
      if (code === quote) quote = null;
    } else if (code === 34 || code === 39) {
      quote = code;
    } else if (code === 62) { // `>`
      return after;
    }
    return inside;
  }

  // A tag goes on to the next line, but not past a blank line, nor onto a lazy
  // line of a blockquote or list item.
  function lineStart(code) {
    if (self.parser.lazy[self.now().line]) return nok(code);
    effects.enter('data');
    return indent(code);
  }

  function indent(code) {
    if (code === -2 || code === -1 || code === 32) {
      effects.consume(code);
      return indent;
    }
    if (code === null || code < -2) return nok(code); // blank line
    return inside(code);
  }

  function after(code) {
    if (code === -2 || code === -1 || code === 32) { // tab or space
      effects.consume(code);
      return after;
    }
    if (code === 60) return open(code);
    if (code !== null && code >= -2) return nok(code); // text follows
    effects.exit('data');
    effects.exit('tagLine');
    return ok(code);
  }
}

// sanitizeHtml repeats its passes until the text stops changing.
//
// Removing markup can join the text on each side of it into new markup:
// `<!-<!-- -->- x -->` loses the inner comment and becomes `<!-- x -->`. One
// round left that for MDX to read. The loop ends because each change removes
// or escapes markup, or puts a tag in the form that no pass matches again.
function sanitizeHtml(content) {
  let previous;
  let c = content;
  do {
    previous = c;
    c = sanitizeHtmlOnce(c);
  } while (c !== previous);
  return c;
}

function sanitizeHtmlOnce(content) {
  // Make GitHub-flavoured markdown parse as MDX.
  //
  // The source repos are not wrong: `<details><summary>x</summary>`, autolinks
  // and `<30s` are all correct GFM and render properly on GitHub. MDX reads a
  // bare `<` as the start of a JSX tag, so the same text is a syntax error
  // here. That makes this the sync boundary's problem, not something to push
  // back onto ten upstream repos which would only regress the next time
  // somebody writes ordinary markdown.
  let c = content;
  c = onProse(c, (s) =>
    s
      // Keep the image and its attributes while dropping the <picture> wrapper.
      .replace(/<picture>[\s\S]*?(<img\b[^>]*>)[\s\S]*?<\/picture>/gi, '$1')
      // Remove align attributes on divs that confuse MDX.
      .replace(/<div\s+align="[^"]*">/gi, '<div>'),
  );
  // A link whose destination holds a `<placeholder>` host, such as
  // `[the address](https://corral.<tailnet>.ts.net)`, is correct GFM and a
  // dead link on GitHub too. The escape below turns `<tailnet>` into an entity
  // that Markdown decodes straight back into the URL, and Docusaurus then fails
  // the whole build with "Can't parse URL". There is no real target to link,
  // so keep the text and show the destination as code, which MDX leaves alone.
  c = onProse(c, (s) =>
    s.replace(
      /\[([^\]\n]*)\]\(((?:https?|ftp):\/\/[^()\s<>]*<[^<>\s]+>[^()\s]*)\)/g,
      '$1 (`$2`)',
    ),
  );
  // Remove HTML comments that contain markdown (breaks MDX)
  c = onProse(c, (s) => s.replace(/<!--[\s\S]*?-->/g, ''));

  c = onProse(c, (s) => {
    // <details><summary>x</summary> on one line: MDX parses the whole line as
    // a paragraph, so <details> is still open when the paragraph ends. The
    // same tags on separate lines parse as a block and accept markdown inside.
    s = s.replace(
      /^([ \t]*)<details>[ \t]*<summary>([\s\S]*?)<\/summary>[ \t]*$/gm,
      '$1<details>\n$1<summary>$2</summary>',
    );
    // Autolinks: <https://example.com> is CommonMark, but MDX sees a tag whose
    // name starts with `/`. The link text is the URL either way.
    s = s.replace(/<((?:https?|ftp):\/\/[^\s<>]+)>/g, '[$1]($1)');
    // <email@domain> or <number+name@domain>
    s = s.replace(/<(\d+[+]?[^>]*@[^>]+)>/g, '&lt;$1&gt;');
    // A `<` used as less-than: `<30s`, `<5%`. A JSX tag name cannot start with
    // a digit or whitespace, so anything that does is arithmetic, not markup.
    s = s.replace(/<(?=[\d\s=])/g, '&lt;');
    // Void elements. HTML lets <img src="…"> stand alone; JSX has no void
    // elements, so MDX keeps looking for </img> and reports the mismatch
    // against whatever closes next — the error names </details>, several
    // lines away from the actual cause.
    s = s.replace(
      /<(img|br|hr|input|source|col|area|track|wbr)\b([^>]*?)\s*\/?>/gi,
      (_, tag, attrs) => `<${tag}${attrs.trimEnd()} />`,
    );
    // Anything else after `<` is text. A synced README never means JSX, so
    // `<catalog>` and `<frontend>` (placeholders in a table or in emphasis),
    // `<<` and `<-` would otherwise reach MDX as tags it cannot close. Only a
    // known HTML element, a closing tag or a comment keeps its `<`.
    s = s.replace(/<(?!\/?(?:[a-zA-Z][\w-]*)\b|!--)/g, '&lt;');
    s = s.replace(/<(\/?)([a-zA-Z][\w-]*)\b/g, (whole, slash, name) =>
      HTML_ELEMENTS.has(name.toLowerCase()) ? whole : `&lt;${slash}${name}`,
    );
    return s;
  });
  return c;
}

// The HTML elements a synced README may use and MDX renders as HTML.
//
// An element is here because it marks up text or shows media. One that acts on
// the page is not: `iframe` (its `srcdoc` document has the site's origin),
// `base` (moves every relative URL, script chunks included, to another origin),
// `meta` (`http-equiv="refresh"`), `link` (a foreign stylesheet) and `embed`.
// A README that names one of those gets the text of the tag, like any other
// tag outside this list.
const HTML_ELEMENTS = new Set([
  'a', 'abbr', 'area', 'audio', 'b', 'track', 'blockquote', 'br', 'caption', 'center', 'cite',
  'code', 'col', 'colgroup', 'dd', 'del', 'details', 'dfn', 'div', 'dl', 'dt',
  'em', 'figcaption', 'figure', 'font', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'hr', 'i', 'img', 'input', 'ins', 'kbd', 'li', 'mark', 'ol', 'p',
  'picture', 'pre', 'q', 's', 'samp', 'small', 'source', 'span', 'strong',
  'sub', 'summary', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead',
  'tr', 'u', 'ul', 'var', 'video', 'wbr',
]);

// A Markdown parser says what is code. Where a fence or a span ends depends on
// the block around it, which a regex over lines does not know.
//
// It parses as the site does: as MDX, or as CommonMark when the page is not
// valid MDX. The two disagree: indented text is prose in MDX and code in
// CommonMark, and a JSX tag ends a paragraph only in MDX.
function parseAsSite(content) {
  // Loaded on first use: the Markdown Lint job imports this module without
  // node_modules.
  const require = createRequire(import.meta.url);
  const {unified} = require('unified');
  const parse = (...syntax) => {
    const processor = unified().use(require('remark-parse').default);
    for (const plugin of syntax) processor.use(require(plugin).default);
    // A comment opens no code, whatever fence or backtick it holds. It comes
    // last, as on the site: the order decides what an indented comment is.
    return processor
      .use(require('remark-gfm').default)
      .use(require('@slorber/remark-comment').default)
      .parse(content);
  };
  try {
    return parse('remark-mdx');
  } catch {
    return parse();
  }
}

// maskCode swaps code blocks and inline-code spans for placeholders, and
// returns a restore function that puts them back. A link rewrite cannot use
// onProse: splitting at a code span cuts ![`i`](a.png) in two, and the label
// and destination must stay in one string.
function maskCode(content) {
  const tree = parseAsSite(content);

  // The parser drops a byte order mark before it counts offsets.
  const bom = content.startsWith('\uFEFF') ? 1 : 0;
  const ranges = [];
  // A loop, not recursion: a few thousand nested list markers overflow it.
  const nodes = [tree];
  while (nodes.length) {
    const node = nodes.pop();
    if (node.type === 'code' || node.type === 'inlineCode') {
      ranges.push([node.position.start.offset + bom, node.position.end.offset + bom]);
    }
    for (const child of node.children ?? []) nodes.push(child);
  }
  // A literal placeholder character is held too, so restore cannot misread it.
  for (const {index} of content.matchAll(/\uE000/g)) {
    if (!ranges.some(([start, end]) => index >= start && index < end)) {
      ranges.push([index, index + 1]);
    }
  }
  ranges.sort(([a], [b]) => a - b);

  let masked = '';
  let done = 0;
  const saved = ranges.map(([start, end], i) => {
    masked += `${content.slice(done, start)}\uE000${i}\uE001`;
    done = end;
    return content.slice(start, end);
  });
  masked += content.slice(done);
  const restore = (s) => s.replace(/\uE000(\d+)\uE001/g, (_, i) => saved[i]);
  return {masked, restore};
}

// fixRelativeLinks rewrites repo-relative links and images to absolute URLs.
//
// srcDir is the directory the file was read from, relative to the repo root —
// '' for a README, 'docs' for a file synced out of docs/. A relative path
// resolves against the file that contains it, not against the repo root, so
// docs/user-guide.md saying `screenshots/a.png` means docs/screenshots/a.png.
// Ignoring srcDir produced URLs that 404: the site still built, because
// Docusaurus only validates repo-local images, and shipped broken ones.
function fixRelativeLinks(content, repo, srcDir = '', branch = 'main') {
  // Convert relative repo links to absolute GitHub links.
  // [something](./foo.md) → [something](https://github.com/tuna-os/<repo>/blob/<branch>/foo.md)
  // But keep intra-doc links within the Docusaurus site as-is.
  // Strategy: any repo-relative link (./, ../, or bare) is resolved against
  // the repo root and rewritten to github.com — not just .md/.rst links, so
  // LICENSE, package-factory.yaml and CLAUDE.md#anchor stop shipping as 404s.
  //
  // branch is the repo's actual default branch (tuna-os/docs#263):
  // bootc-installer/fisherman use dev, changelog-action/kde-build-meta/mariner
  // use master. Hardcoding main here rewrote their links to a branch that
  // does not exist for them, 404ing every repo-relative link and image.
  const prefix = srcDir ? `${srcDir.replace(/\/+$/, '')}/` : '';
  const base = `https://github.com/${ORG}/${repo}/blob/${branch}`;
  // Images need bytes, not a page. github.com/…/blob/… answers text/html, so
  // an <img> pointed at it renders broken; raw.githubusercontent.com answers
  // image/png. Only the site's own assets can use a repo-relative path, and the
  // synced files' assets are not copied into this repo.
  const raw = `https://raw.githubusercontent.com/${ORG}/${repo}/${branch}`;
  const IMAGE = /\.(?:png|svg|jpe?g|gif|webp)$/i;
  // Resolve a path written inside srcDir against the repo root, collapsing
  // the ./ and ../ segments the way the source repo's own renderer would.
  const clean = (p) => {
    const out = [];
    for (const seg of (prefix + p).split('/')) {
      if (seg === '' || seg === '.') continue;
      if (seg === '..') out.pop();
      else out.push(seg);
    }
    return out.join('/');
  };

  // Every rewrite below runs on the masked text, so code samples stay as written.
  const {masked, restore} = maskCode(content);

  // Images first, so the link rules below cannot claim them.
  // Both ./-prefixed and bare relative paths; absolute URLs, anchors and
  // site-absolute paths are left alone.
  let c = masked.replace(
    /!\[([^\]]*)\]\((?!https?:|#|\/|data:)([^)\s]+)([^)]*)\)/g,
    (m, alt, p, rest) => (IMAGE.test(p) ? `![${alt}](${raw}/${clean(p)}${rest})` : m),
  );
  // Raw HTML <img src="…">. Markdown image syntax is handled above, but
  // README files also use HTML tags for the width attribute, and a relative
  // src there is just as broken. Site-absolute /img/… paths belong to this
  // repo's static/ and are left alone.
  c = c.replace(
    /(<img\b[^>]*?\bsrc=")(?!https?:|\/|data:)([^"]+)(")/gi,
    (_, pre, p, post) => `${pre}${raw}/${clean(p)}${post}`,
  );
  // Raw HTML <a href="…">, for the same reason: READMEs put centred badge and
  // link rows in HTML (compass's `href="LICENSE"`, bootsahi's
  // `href="docs/gui-walkthrough.md"`), and on this site a relative href
  // resolves against the docs tree and 404s. Anchors, schemes and
  // site-absolute paths are left alone.
  c = c.replace(
    /(<a\b[^>]*?\bhref=")(?![a-z][a-z0-9+.-]*:|\/|#)([^"#]+)(#[^"]*)?(")/gi,
    (m, pre, p, anchor = '', post) => {
      const cleaned = clean(p);
      return cleaned === '' ? m : `${pre}${base}/${cleaned}${anchor}${post}`;
    },
  );
  // Rewrite repo-relative markdown links to absolute URLs.
  //
  // A repo-relative link can point at a markdown file, a plain file
  // (LICENSE, package-factory.yaml), the GitHub release list (../../releases),
  // or carry an anchor (CLAUDE.md#adding-a-new-page). All of those live in
  // the source repo, not on the docs site, so they must resolve against
  // github.com — the previous .md/.rst-only regexes left the rest 404ing
  // (#135).
  const github = `https://github.com/${ORG}/${repo}`;
  c = c.replace(
    /(?<!!)]\(([^()\s][^()]*)\)/g,
    (m, target) => {
      // An anchor belongs to the destination, not to the path that has to be
      // resolved against the repo root.
      const hash = target.indexOf('#');
      const path = hash === -1 ? target : target.slice(0, hash);
      const anchor = hash === -1 ? '' : target.slice(hash);

      // Absolute URLs, angle-bracket targets, mailto:/data:/ftp: links,
      // pure anchors and site-absolute paths are not repo-relative.
      if (
        path === '' ||
        path.startsWith('<') ||
        /^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(path)
      ) {
        return m;
      }

      const cleaned = clean(path);
      if (cleaned === '') return m;

      // `releases` is the GitHub releases page, not a file in the repo.
      if (cleaned === 'releases') return `](${github}/releases${anchor})`;

      return `](${base}/${cleaned}${anchor})`;
    },
  );
  // Reference-style link definitions: `[label]: target`.
  //
  // The rules above only see inline `](target)` links. A definition has no
  // `](…)`, so a relative definition survived untouched and stayed
  // site-relative: Docusaurus resolved it against the docs tree and 404'd
  // (#410 — iced's README definitions for runtime/, wgpu/, … and spindle's
  // ADR references are all this shape). Upstream these resolve on GitHub;
  // rewrite them by the same rules as inline links, with two differences:
  //   * directory targets (trailing '/', or no file extension) go to the
  //     tree URL — blob/ names a file;
  //   * image definitions go to the raw URL, like inline images.
  // A definition is only rewritten when its target is path-like (contains
  // '/' or '.'): footnote definitions (`[^1]: See …`) carry prose, not a
  // path, and are left alone.
  const tree = `https://github.com/${ORG}/${repo}/tree/${branch}`;
  c = c.replace(
    /^(\[[^\]\n]+\]:[ \t]*)(?:<([^>\n]+)>|(\S+))([ \t]+(?:"[^"\n]*"|'[^'\n]*'|\([^)\n]*\)))?[ \t]*$/gm,
    (m, def, angleTarget, bareTarget, title = '') => {
      const target = angleTarget ?? bareTarget;
      const hash = target.indexOf('#');
      const path = hash === -1 ? target : target.slice(0, hash);
      const anchor = hash === -1 ? '' : target.slice(hash);
      if (path === '' || /^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(path)) return m;
      if (!/[./]/.test(path)) return m;
      const cleaned = clean(path);
      if (cleaned === '') return m;
      if (cleaned === 'releases') return `${def}${github}/releases${anchor}${title}`;
      if (IMAGE.test(path)) return `${def}${raw}/${cleaned}${anchor}${title}`;
      const isDir = path.endsWith('/') || !/[^/]+\.[^/]+$/.test(cleaned);
      return `${def}${isDir ? tree : base}/${cleaned}${anchor}${title}`;
    },
  );
  return restore(c);
}

// `title` names the page in the browser tab, search results and pagination.
// Without it Docusaurus falls back to the file id, so every synced project page
// was titled "index". `hide_title` keeps the page body as the README wrote it:
// a README that opens with a logo or badges, not a heading, gets no extra
// heading on top. `source_repo` tells a contributor who opens the file where to
// send a fix. It is front matter, not a line in the body, because Docusaurus
// uses the first line of the body as the page description.
function frontmatter(title, position, slug, status, repo) {
  return `---
sidebar_position: ${position}
sidebar_label: "${title}"
title: "${title}"
hide_title: true

status: ${status || 'unknown'}
${repo ? `source_repo: https://github.com/${ORG}/${repo}\n` : ''}---

`;
}

// SYNCED_INDEX matches the front matter frontmatter() writes, and only that.
//
// This is the one mark every docs/<slug>/ tree this script creates carries: the
// index page is written from the upstream README before anything else, and its
// front matter is built here rather than copied from the source repo. The blank
// line before `status:` is part of the template above and is what separates it
// from front matter a person typed — see docs/mariner/index.md, which has the
// same keys with no blank line.
//
// Anything that reads this as "the tree is generated" is reading a fact about
// how the file was produced. That is deliberately not the same question as
// "does this file link to GitHub", which any hand-written page may answer yes
// to.
//
// The matcher is written out rather than derived from the template, so a change
// to frontmatter() does not silently change what counts as generated. The test
// in scripts/__tests__/sync-org-docs.test.mjs feeds frontmatter()'s real output
// through isSyncedIndex, so the two cannot drift apart quietly: edit one and
// that test fails.
// `mdx: {format: md}` is added after the fact by markUnparseable (below), so an
// index it marked is still one this script wrote. `source_repo` is optional
// because pages written before it existed stay generated until, or without, a
// new sync.
const SYNCED_INDEX = /^---\nsidebar_position: \d+\nsidebar_label: "[^"]*"\ntitle: "[^"]*"\nhide_title: true\n\nstatus: \S+\n(?:source_repo: \S+\n)?(?:mdx:\n  format: md\n)?---\n/;

// isSyncedIndex reports whether a document's front matter was written by this
// script's frontmatter() rather than by a person.
function isSyncedIndex(content) {
  return SYNCED_INDEX.test(content);
}

// The title of a page from docs/ is its first heading, or its file name when it
// has none. The source repository chooses both. JSON.stringify writes it as one double-quoted YAML scalar: a quote
// or a line break in the name stays inside the title and cannot add a key to
// the front matter.
function subFrontmatter(title, position) {
  return `---
sidebar_position: ${position}
title: ${JSON.stringify(title)}
---\n\n`;
}

function getStatusBanner(status) {
  const banners = {
    alpha:        '> ⚠️ **Alpha** — early development. Not production-ready. APIs and behaviour may change without notice.',
    experimental: '> ⚠️ **Experimental** — proof of concept. Not for production use. Expect breakage.',
    beta:         '> 🚧 **Beta** — feature-complete but still stabilizing. Feedback welcome.',
    internal:     '> 🔧 **Internal tooling** — used by the TunaOS build pipeline. Not user-facing.',
    deprecated:   '> ⚠️ **Deprecated** — no longer actively maintained.',
  };
  return banners[status] || null;
}

// Docusaurus omits IDs on H1 headings. Retarget local links to the removed
// README title to the page top instead of leaving a fragment with no target.
async function readmeIndex(content, {repo, branch, label, position, slug, status = 'unknown', srcDir = ''}) {
  let body = fixRelativeLinks(sanitizeHtml(content), repo, srcDir, branch);
  const title = body.match(/^# (.*)\n\n?/);
  if (title) {
    // Classification also imports this module in clean lint checkouts. Load
    // the renderer's package only when a README title needs an anchor.
    const {slug: githubSlug} = await import('github-slugger');
    body = body.slice(title[0].length);
    const anchor = githubSlug(title[1]);
    body = onProse(body, prose => prose
      .replace(/(\]\(\s*)#([^\s)]+)(?=[\s)])/g,
        (match, prefix, id) => id === anchor ? `${prefix}#` : match)
      .replace(/^( {0,3}\[[^\]\n]+\]:\s*)#(\S+)/gm,
        (match, prefix, id) => id === anchor ? `${prefix}#` : match));
  }
  const banner = getStatusBanner(status);
  return frontmatter(label, position, slug, status, repo) +
    (banner ? banner + '\n\n' : '') + body;
}

// slugify normalizes a repository name to a URL-safe doc directory slug.
function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
}

// Root docs keep their public routes. Flattened docs/ pages receive a prefix
// only when their name would overwrite another import, including index.md.
// Reserve natural names first so a generated prefix cannot steal a later page.
function docOutputNames(rootFiles, docFiles) {
  // Docusaurus maps README.md and index.md to the same directory route.
  const routeKey = (name) => name.toLowerCase().replace(/^readme\.md$/, 'index.md');
  const used = new Set(['index.md', ...rootFiles].map(routeKey));
  const reserved = new Set([...used, ...docFiles.map(routeKey)]);
  const outputs = new Map();
  for (const file of [...docFiles].sort()) {
    let output = file;
    if (used.has(routeKey(output))) {
      output = `docs-${file}`;
      while (reserved.has(routeKey(output))) output = `docs-${output}`;
    }
    used.add(routeKey(output));
    reserved.add(routeKey(output));
    outputs.set(file, output);
  }
  return outputs;
}

// headingTitle returns the plain text of a leading '# Heading', or null. The
// transform strips that heading, so the title is the only place it survives.
// Before, every page took its file name: 'ci cd', 'rfc 4002 phased roadmap'.
function headingTitle(raw) {
  const match = raw.match(/^\uFEFF?(?:<!--[\s\S]*?-->\s*)*# +(.+?)\s*#*\s*(?:\n|$)/);
  if (!match) return null;
  const text = match[1]
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/[`*]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text || null;
}

// transformSubpage applies HTML sanitization, link rewriting, title stripping,
// and generated subpage front matter to a non-README markdown/rst document.
function transformSubpage(raw, {repo, branch, srcDir, title, position}) {
  let content = sanitizeHtml(raw);
  content = fixRelativeLinks(content, repo, srcDir, branch);
  content = content.replace(/^# .*\n\n?/, '');
  return subFrontmatter(title, position) + content;
}

// transformRepoDocs maps a repository's source snapshot to destination-relative
// documents without touching the filesystem.
async function transformRepoDocs(sourceSnapshot, {
  repo,
  branch,
  slug,
  label,
  status = 'unknown',
  docsSubdir = sourceSnapshot.docsSubdir || 'docs',
}) {
  const desiredFiles = [];
  const writtenNames = [];
  let localPos = 1;

  if (sourceSnapshot.readme !== null && sourceSnapshot.readme !== undefined) {
    const content = await readmeIndex(sourceSnapshot.readme, {
      repo,
      branch,
      label,
      position: localPos++,
      slug,
      status,
    });
    desiredFiles.push({
      file: 'index.md',
      content,
      source: 'README.md',
      pageId: `${slug}/index`,
      logLabel: 'README.md → index.md',
    });
    writtenNames.push('index.md');
  }

  for (const {file, upper, content: raw} of sourceSnapshot.rootDocs || []) {
    const title = upper.charAt(0) + upper.slice(1).toLowerCase();
    const content = transformSubpage(raw, {
      repo,
      branch,
      srcDir: '',
      title,
      position: localPos++,
    });
    desiredFiles.push({
      file,
      content,
      source: file,
      pageId: `${slug}/${file.replace(/\.(md|rst)$/, '')}`,
      logLabel: file,
    });
    writtenNames.push(file);
  }

  const docsFiles = sourceSnapshot.docsFiles || [];
  if (docsFiles.length > 0) {
    const outputs = docOutputNames(
      writtenNames,
      docsFiles.map((entry) => entry.file),
    );
    for (const {file, content: raw} of [...docsFiles].sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0))) {
      const output = outputs.get(file);
      const title = headingTitle(raw) || file.replace(/\.(md|rst)$/, '').replace(/[-_]/g, ' ');
      const content = transformSubpage(raw, {
        repo,
        branch,
        srcDir: docsSubdir,
        title,
        position: localPos++,
      });
      desiredFiles.push({
        file: output,
        content,
        source: `${docsSubdir}/${file}`,
        pageId: `${slug}/${output.replace(/\.(md|rst)$/, '')}`,
        logLabel: `${docsSubdir}/${file} → ${output}`,
      });
      writtenNames.push(output);
    }
  }

  const subdirWrites = [];
  for (const sub of sourceSnapshot.subdirReadmes || []) {
    const content = await readmeIndex(sub.content, {
      repo,
      branch,
      label: sub.label,
      position: 1,
      slug: sub.slug,
      status: 'unknown',
      srcDir: sub.dir,
    });
    subdirWrites.push({
      slug: sub.slug,
      file: 'index.md',
      content,
      source: `${sub.dir}/README.md`,
      pageId: `${sub.slug}/index`,
      logLabel: `${sub.dir}/README.md → ${sub.slug}/index.md`,
    });
  }

  return {desiredFiles, subdirWrites};
}

export {
  HTML_ELEMENTS,
  readmeIndex,
  sanitizeHtml,
  fixRelativeLinks,
  maskCode,
  onProse,
  frontmatter,
  subFrontmatter,
  headingTitle,
  isSyncedIndex,
  getStatusBanner,
  slugify,
  docOutputNames,
  transformSubpage,
  transformRepoDocs,
};
