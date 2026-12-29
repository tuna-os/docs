// The home page chooser (DESKTOPS in src/pages/index.tsx) decides which image
// we recommend for each desktop. The guides repeat that choice in a table, and
// the siblings page lists our BuildStream images. These checks fail when one
// page moves to another image and the rest do not (#1017).

import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

// {name, image, alpha, href} of each card. A card with no download has no image.
function homepageCards(source) {
  const list = source.match(/const DESKTOPS: DesktopChoice\[\] = \[\n([\s\S]*?)\n\];/);
  assert.ok(list, 'DESKTOPS is not in src/pages/index.tsx; update this test');
  return list[1].split(/^ {2}\},?$/m).filter((card) => card.trim()).map((card) => {
    const text = card.match(/^ {4}image: (['"])(.*)\1,$/m)?.[2] ?? '';
    return {
      name: card.match(/^ {4}name: '([^']+)'/m)?.[1],
      image: text.match(/^You get: ([\p{L}]+)/u)?.[1] ?? null,
      alpha: /\balpha\b/i.test(text),
      href: card.match(/get: \{[\s\S]*?href: '([^']+)'/)?.[1] ?? null,
    };
  });
}

// The rows of the first Markdown table whose header has all these columns, as
// one object per row, keyed by column.
function tableRows(text, columns) {
  const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
  const lines = text.split('\n');
  const start = lines.findIndex((line) =>
    line.trim().startsWith('|') && columns.every((column) => cells(line).includes(column)));
  if (start < 0) return [];
  const header = cells(lines[start]);
  const rows = [];
  for (const line of lines.slice(start + 2)) {
    if (!line.trim().startsWith('|')) break;
    rows.push(Object.fromEntries(cells(line).map((cell, i) => [header[i], cell])));
  }
  return rows;
}

const cards = homepageCards(read('src/pages/index.tsx'));

test('tableRows reads the table with the named columns', () => {
  const text = '| A | B |\n| --- | --- |\n| 1 | 2 |\n\n| A | C |\n| --- | --- |\n| 3 | 4 |\n\nend\n';
  assert.deepEqual(tableRows(text, ['A', 'C']), [{A: '3', C: '4'}]);
  assert.deepEqual(tableRows(text, ['D']), []);
});

test('the home page recommends Ohio for Tuna and Dakota for GNOME', () => {
  const card = (name) => cards.find((c) => c.name === name);
  assert.equal(card('Tuna')?.image, 'Ohio');
  assert.equal(card('Tuna')?.alpha, true, 'the Tuna card must say that Ohio is alpha');
  assert.equal(card('Tuna')?.href, '/download#ohio');
  assert.equal(card('GNOME')?.image, 'Dakota');
});

test('every home page card with an image has a way to get it', () => {
  assert.deepEqual(cards.filter((c) => !c.name || Boolean(c.image) !== Boolean(c.href)), []);
});

for (const page of ['docs/choosing-a-variant.md', 'docs/getting-started.md']) {
  test(`${page} recommends the same image for each desktop as the home page`, () => {
    const rows = tableRows(read(page), ['Desktop', 'We recommend']);
    const images = rows.map((row) => [
      row.Desktop,
      row['We recommend'].match(/\[([^\]]+)\]\(/)?.[1] ?? null,
      /\balpha\b/i.test(row['We recommend']),
    ]);
    assert.deepEqual(images, cards.map((c) => [c.name, c.image, c.alpha]));
  });
}

test('docs/siblings.md recommends the same images as the home page', () => {
  const rows = tableRows(read('docs/siblings.md'), ['Image', 'Desktop', 'Recommended for']);
  assert.ok(rows.some((row) => row.Image === 'Ohio'), 'siblings.md has no Ohio row');
  for (const row of rows) {
    const expected = cards.filter((c) => c.image === row.Image).map((c) => c.name).join(', ');
    assert.equal(row['Recommended for'], expected || '-', row.Image);
  }
});

test('the FAQ table names the recommended image for each desktop', () => {
  const rows = tableRows(read('docs/faq.md'), ['Need', 'Variant', 'Base']);
  for (const card of cards) {
    // The row's first word is the desktop: "Tuna", "GNOME", "KDE Plasma".
    const row = rows.find((r) => r.Need.toLowerCase().startsWith(card.name.toLowerCase()));
    assert.ok(row, `faq.md has no row for ${card.name}`);
    if (card.image) assert.ok(row.Variant.includes(card.image), `${card.name}: ${row.Variant}`);
    else assert.doesNotMatch(row.Variant, /`[^`]*:/, `${card.name} has no image to recommend`);
  }
});

test('no guide tells the reader to choose a desktop that has no image to recommend', () => {
  const names = cards.filter((c) => !c.image).map((c) => c.name);
  for (const page of ['docs/choosing-a-variant.md', 'docs/getting-started.md', 'docs/faq.md']) {
    for (const name of names) {
      assert.doesNotMatch(read(page), new RegExp(`\\b(?:choose|or)\\s+[*[]*${name}\\b`, 'i'), page);
    }
  }
});

// Lists such as "Brussels, Tromsø and Athens", also across a line break.
const SIBLING = '(?:Ohio|Brussels|Tromsø|Athens|Dakota)';
const siblingLists = (text) =>
  text.match(new RegExp(`${SIBLING}(?:(?:,\\s+(?:and\\s+)?|\\s+and\\s+)${SIBLING}){2,}`, 'g')) ?? [];

test('siblingLists finds a list of three or more images', () => {
  assert.deepEqual(siblingLists('Brussels, Tromsø and\nAthens come. Tromsø and Brussels.'), [
    'Brussels, Tromsø and\nAthens',
  ]);
});

test('every list of the BuildStream images has Ohio in it', () => {
  const docs = readdirSync(join(ROOT, 'docs')).filter((f) => /\.mdx?$/.test(f)).map((f) => `docs/${f}`);
  const source = readdirSync(join(ROOT, 'src'), {recursive: true})
    .filter((f) => /\.tsx?$/.test(f)).map((f) => `src/${f}`);
  const missing = ['AGENTS.md', 'DESIGN.md', ...docs, ...source].flatMap((file) =>
    siblingLists(read(file)).filter((list) => !list.includes('Ohio')).map((list) => `${file}: ${list}`));
  assert.deepEqual(missing, []);
});

// The VM guide sends an unsure reader to the same images as the site (#1070):
// the home page's recommendation, and the chooser's default regular image.
test('the VM guide names the same default images as the site', () => {
  const page = read('docs/tunaos/evaluating-in-a-vm.md');
  const flagship = cards.find((c) => c.name === 'GNOME');
  const rebase = read('src/components/InstallChooser/index.tsx')
    .match(/REBASE_COMMAND = '[^']*--target-image (ghcr\.io\/[^']+)'/)?.[1];
  assert.ok(rebase, 'REBASE_COMMAND is not in the install chooser; update this test');
  // The link must be the download itself. /dakota has no ISO on it.
  assert.ok(page.includes(`](${flagship.href})`), `no download link for ${flagship.image}`);
  assert.ok(page.includes(`\`${rebase}\``), `${rebase} is not named`);
  assert.doesNotMatch(page, /yellowfin/i);
  assert.doesNotMatch(page, /GNOME's initial setup|a\s+GNOME desktop/);
});

// Dakota cannot switch to the regular images (another backend and another base)
// and has no package manager, so these steps must say which image they are for.
test('the VM guide limits switching and layering to the regular images', () => {
  const blocks = read('docs/tunaos/evaluating-in-a-vm.md').split(/\n\s*\n|\n(?=- )/);
  const steps = blocks.filter((b) => /bootc switch|--target-image|layering\.md/.test(b));
  assert.ok(steps.length, 'no switch or layering step found; update this test');
  assert.deepEqual(steps.filter((b) => !/regular|Bonito,/.test(b)), []);
});

// Ohio has a ready installer image, which the builder link downloads and Escape
// Hatch can write (#1085). The pages must not send a reader to build an ISO.
test('the Ohio text offers the installer image download, not a browser build', () => {
  const link = 'https://iso.tunaos.org/?image=ghcr.io/tuna-os/ohio:stable';
  const chooser = read('src/components/InstallChooser/index.tsx');
  const card = chooser.match(/^function OhioDownload\(\)[\s\S]*?^}/m)?.[0];
  assert.ok(card, 'OhioDownload is not in the install chooser; update this test');
  const siblings = read('docs/siblings.md').match(/^## Ohio\n[\s\S]*?(?=^## )/m)?.[0];
  const getIt = siblings?.match(/^- \*\*Get it\.\*\*[\s\S]*?(?=^- )/m)?.[0];
  assert.ok(getIt, 'siblings.md has no Ohio "Get it" line');

  assert.ok(chooser.includes(`'${link}'`), 'the chooser does not link to the Ohio installer');
  assert.ok(getIt.includes(`](${link})`), 'siblings.md does not link to the Ohio installer');
  for (const [name, text] of [['chooser', card], ['siblings.md', getIt]]) {
    assert.match(text, /installer\s+image/, name);
    assert.match(text, /USB\s+stick/, name);
    assert.match(text, /Escape Hatch/, name);
    assert.doesNotMatch(text, /build (the|an)|in your browser|custom image|does not list|cannot/i, name);
  }
  const guide = read('docs/getting-started.md');
  assert.doesNotMatch(guide, /Ohio\s+ISO|USB\s+(drive|stick)\s+for\s+Ohio/);
});
