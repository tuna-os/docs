// The home page chooser (DESKTOPS in src/pages/index.tsx) decides which image
// we recommend for each desktop. The guides repeat that choice in a table, and
// the siblings page lists our BuildStream images. These checks fail when one
// page moves to another image and the rest do not (#1017).

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
