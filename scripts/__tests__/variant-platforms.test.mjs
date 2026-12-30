import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {dirname, join, relative, sep} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {
  requiredVariantPlatforms,
  publishedFlavorTags,
  flavorRowAllowReason,
  FLAVOR_ROW_ALLOWLIST,
  PAGE_IMAGE_ALLOWLIST,
  unpublishedImages,
  architectureSummary,
  HELD_TARGETS,
} from '../../src/data/variant-platforms.mjs';
import {syncedTrees} from '../synced-trees.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
// variants.ts is TypeScript imported through relative .mjs paths. Node 26
// strips erasable TypeScript, so only the module format needs naming.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const resolved = nextResolve(specifier, context);
    return resolved.url.endsWith('.ts') ? {...resolved, format: 'module-typescript'} : resolved;
  },
});
const {VARIANTS} = await import(pathToFileURL(join(ROOT, 'src/data/variants.ts')).href);

const coverage = JSON.parse(readFileSync(new URL('../../src/data/build-health-required.json', import.meta.url)));
const pin = JSON.parse(readFileSync(new URL('../build-health-source.json', import.meta.url)));
const variants = [...new Set(coverage.targets.map(row => row.target.variant))];
const DESKTOP_TAGS = ['gnome', 'kde', 'cosmic', 'niri', 'xfce', 'pantheon', 'tuna'];
const desktopTag = tag => DESKTOP_TAGS.find(desktop => tag === desktop || tag.startsWith(`${desktop}-`)) ?? null;
const imageTag = image => image.split(':').at(-1) ?? '';

assert.equal(coverage.targets.length, pin.requiredCount, 'coverage copy must match the reviewed pin');
for (const variant of variants) {
  const expected = ['albacore', 'yellowfin', 'skipjack'].includes(variant) ? ['amd64', 'amd64-v2', 'arm64'] : ['amd64', 'arm64'];
  assert.deepEqual(requiredVariantPlatforms(variant), expected, `${variant} must display exact required platforms`);
}
assert.equal(requiredVariantPlatforms('redfin').length, 0, 'local-only variant has no fabricated public target');
assert.equal(architectureSummary(requiredVariantPlatforms('albacore')), 'AMD64 · AMD64 (x86-64-v2) · ARM64');
assert.equal(architectureSummary(requiredVariantPlatforms('marlin')), 'AMD64 · ARM64');
// Gurnard is retired, so the contract has no targets for it. Its old tags still resolve.
assert.deepEqual(requiredVariantPlatforms('gurnard'), [], 'the contract no longer lists the retired variant');
assert.equal(
  VARIANTS.find(variant => variant.id === 'gurnard')?.stats.find(stat => stat.label === 'Arch')?.value,
  'AMD64 · ARM64',
  'a retired variant keeps its architecture label',
);

for (const tag of ['gnome', 'xfce', 'tuna', 'kde-nvidia', 'xfce-nvidia']) {
  assert.ok(
    publishedFlavorTags('bonito').includes(tag),
    `published flavor tags come from the pinned contract, including ${tag}`,
  );
}
assert.deepEqual(publishedFlavorTags('redfin'), [], 'local-only variant has no published flavor tags');

// A held target is declared upstream, but the site must not offer it.
for (const key of HELD_TARGETS.keys()) {
  const [name, tag] = key.split(':');
  const image = `ghcr.io/tuna-os/${key}`;
  assert.ok(
    coverage.targets.some(row => `${row.publication.repository}:${row.publication.tag}` === image),
    `${key} is held but the pinned contract no longer lists it; remove the held entry`,
  );
  assert.ok(
    !VARIANTS.some(variant => variant.flavors.some(flavor => flavor.image === image)),
    `${key} is held, so it must have no VARIANTS flavor row`,
  );
  assert.ok(!publishedFlavorTags(name).includes(tag), `${key} is held, so its tag is not published`);
}
assert.deepEqual(unpublishedImages('ghcr.io/tuna-os/guppy:pantheon'), ['guppy:pantheon']);

for (const variant of VARIANTS) {
  const published = publishedFlavorTags(variant.id);
  const rowTags = variant.flavors.map(flavor => imageTag(flavor.image));
  const publishedDesktops = [...new Set(published.map(desktopTag).filter(Boolean))];
  const rowDesktops = new Set(rowTags.map(desktopTag).filter(Boolean));
  for (const desktop of publishedDesktops) {
    assert.ok(
      rowDesktops.has(desktop),
      `${variant.id}: the pinned contract publishes ${desktop}, but VARIANTS[].flavors has no ${desktop} row`,
    );
  }
  for (const flavor of variant.flavors) {
    const tag = imageTag(flavor.image);
    if (published.includes(tag)) {
      const repositories = new Set(
        coverage.targets
          .filter(row => row.target.variant === variant.id && row.publication.tag === tag)
          .map(row => row.publication.repository),
      );
      assert.ok(
        repositories.has(flavor.image.slice(0, flavor.image.lastIndexOf(':'))),
        `${variant.id}: ${flavor.image} must use the published repository for ${tag}`,
      );
      continue;
    }
    assert.ok(
      flavorRowAllowReason(variant.id, tag),
      `${variant.id}: row ${flavor.image} is not published by the pinned contract; add it upstream or allow-list it with a reason`,
    );
  }
}

// An allow-list entry that no row uses is stale, and hides the next real drift.
const usedAllowlistKeys = new Set(
  VARIANTS.flatMap(variant => variant.flavors.map(flavor => `${variant.id}:${imageTag(flavor.image)}`)),
);
for (const [key] of FLAVOR_ROW_ALLOWLIST) {
  if (key.endsWith(':*')) {
    const id = key.slice(0, -2);
    const variant = VARIANTS.find(candidate => candidate.id === id);
    assert.ok(variant && variant.flavors.length > 0, `${key} must cover a variant with rows`);
    assert.ok(
      variant.flavors.every(flavor => flavorRowAllowReason(id, imageTag(flavor.image))),
      `${key} must cover every row of ${id}`,
    );
    continue;
  }
  assert.ok(usedAllowlistKeys.has(key), `${key} is allow-listed but no flavor row uses it`);
  const [id, tag] = key.split(':');
  assert.ok(
    !publishedFlavorTags(id).includes(tag),
    `${key} is allow-listed but the pinned contract publishes it now; remove the allow-list entry`,
  );
}

// The desktop cards feed the image picker, which builds an image name from each.
for (const variant of VARIANTS) {
  const rowDesktops = new Set(variant.flavors.map(flavor => desktopTag(imageTag(flavor.image))));
  for (const {tag} of variant.desktops) {
    assert.ok(rowDesktops.has(tag), `${variant.id}: desktop card ${tag} has no flavor row`);
  }
}

// Every full image reference in the pages and data this repo owns. Synced
// docs/<slug>/ trees are fixed upstream, and blog posts are dated records.
assert.deepEqual(
  unpublishedImages('ghcr.io/tuna-os/grouper:gnome, `ghcr.io/tuna-os/grouper:niri`. ghcr.io/tuna-os/<variant>:<tag>'),
  ['grouper:niri'],
  'a hand-written image outside the contract is reported, a published one and a placeholder are not',
);
const synced = new Set(syncedTrees(ROOT).map(tree => tree.split(sep).join('/')));
const siteFiles = ['docs', 'src'].flatMap(top =>
  readdirSync(join(ROOT, top), {recursive: true, withFileTypes: true})
    .filter(entry => entry.isFile() && /\.(mdx?|tsx?|mjs|js|json)$/.test(entry.name))
    .map(entry => relative(ROOT, join(entry.parentPath, entry.name)).split(sep).join('/')),
).filter(file =>
  !synced.has(file.split('/').slice(0, 2).join('/'))
  && !/\.test\.\w+$/.test(file)
  && file !== 'src/data/variant-platforms.mjs');
for (const page of ['docs/niri-quickstart.md', 'src/data/variants.ts']) {
  assert.ok(siteFiles.includes(page), `${page} must be scanned`);
}
const usedPageKeys = new Set();
for (const file of siteFiles) {
  for (const image of unpublishedImages(readFileSync(join(ROOT, file), 'utf8'))) {
    if (FLAVOR_ROW_ALLOWLIST.has(image)) continue;
    const key = [image, `${image.split(':')[0]}:*`].find(candidate => PAGE_IMAGE_ALLOWLIST.has(candidate));
    assert.ok(
      key,
      `${file}: ghcr.io/tuna-os/${image} is not published by the pinned contract; remove it or allow-list it with a reason`,
    );
    usedPageKeys.add(key);
  }
}
for (const key of PAGE_IMAGE_ALLOWLIST.keys()) {
  assert.ok(usedPageKeys.has(key), `${key} is allow-listed but no page needs it`);
}

const source = readFileSync(new URL('../../src/data/variants.ts', import.meta.url), 'utf8');
assert.match(source, /requiredVariantPlatforms\(variant\.id\)/);
assert.match(source, /architectureSummary\(platforms\)/);
console.log('variant architecture labels and flavor rows derive from required coverage');
