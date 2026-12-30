import coverage from './build-health-required.json' with {type: 'json'};

const aliases = {'linux/amd64': 'amd64', 'linux/amd64/v2': 'amd64-v2', 'linux/arm64': 'arm64'};
export function requiredVariantPlatforms(id) {
  return [...new Set(coverage.targets.filter(row => row.target.variant === id).map(row => aliases[row.target.platform]))].sort();
}
// True when the variant's plain `base` image has an x86-64-v2 build. A variant
// can ship v2 for some desktops only (Skipjack GNOME); that is not enough to
// make v2 the default for all its images.
export function baseShipsV2(id) {
  return coverage.targets.some(({target}) =>
    target.variant === id && target.flavor === 'base' && target.platform === 'linux/amd64/v2');
}
// Targets the contract declares for a build that the site must not offer yet.
// The key is `<repository name>:<tag>`. Build health still counts them.
export const HELD_TARGETS = new Map([
  ['guppy:pantheon', 'Declared upstream with promotion held, and no image is published (tuna-os/tunaos#6460).'],
]);
const offeredTargets = coverage.targets.filter(
  ({publication}) => !HELD_TARGETS.has(`${publication.repository.split('/').at(-1)}:${publication.tag}`),
);
// The published image tags of one variant in the same reviewed contract.
// variants.ts keeps display names and notes; this decides which image rows
// the site may claim, so a new upstream flavor cannot be missed silently.
export function publishedFlavorTags(id) {
  return [...new Set(
    offeredTargets
      .filter(row => row.target.variant === id)
      .map(row => row.publication.tag),
  )].sort();
}
// Flavor rows the contract does not publish, kept on purpose. The key is
// `<variant id>:<tag>`; `<variant id>:*` covers a whole local-only or retired variant.
// scripts/__tests__/variant-platforms.test.mjs fails on any other row, so
// every exception carries its reason here.
export const FLAVOR_ROW_ALLOWLIST = new Map([
  ['redfin:*', 'Local build only: RHEL terms allow no public ghcr target, so these rows use local/ refs.'],
  ['gurnard:*', 'Retired on 2026-12-04: the old tags still resolve, but there are no new builds.'],
  ['flounder-sid:gnome', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/flounder:gnome-sid.'],
  ['flounder-sid:kde', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/flounder:kde-sid.'],
  ['flounder-sid:cosmic', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/flounder:cosmic-sid.'],
  ['flounder-sid:niri', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/flounder:niri-sid.'],
  ['flounder-sid:xfce', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/flounder:xfce-sid.'],
  ['bonito-rawhide:gnome', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/bonito:gnome-rawhide.'],
  ['bonito-rawhide:kde', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/bonito:kde-rawhide.'],
  ['bonito-rawhide:niri', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/bonito:niri-rawhide.'],
  ['bonito-rawhide:xfce', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/bonito:xfce-rawhide.'],
  ['flounder:gnome', 'The tag still resolves, but upstream turned the build off: Debian 13 GNOME cannot meet the GNOME 50 floor (tuna-os/tunaos-packages#687).'],
  ['flounder:cosmic', 'The tag still resolves, but upstream removed COSMIC: Debian has no COSMIC packages and the apt source is Ubuntu-only (tunaOS#964).'],
  ['flounder:niri', 'The tag still resolves, but upstream removed niri: the published image had no compositor (tunaOS#915).'],
]);
export function flavorRowAllowReason(id, tag) {
  return FLAVOR_ROW_ALLOWLIST.get(`${id}:${tag}`) ?? FLAVOR_ROW_ALLOWLIST.get(`${id}:*`) ?? null;
}
// Images that pages name outside the flavor rows and that the contract does
// not publish. The key is `<repository>:<tag>`; `<repository>:*` covers a
// project that is not a TunaOS variant, or a retired variant.
export const PAGE_IMAGE_ALLOWLIST = new Map([
  ['brussels:*', 'Sibling project with its own build; not a TunaOS variant.'],
  ['tromso:*', 'Sibling project with its own build; not a TunaOS variant.'],
  ['xfce-linux:*', 'Repository name of the Brussels sibling project; not a TunaOS variant.'],
  ['ohio:*', 'Separate project with its own build; not a TunaOS variant.'],
  ['gurnard:*', 'Retired on 2026-12-04: the old tags still resolve, but there are no new builds.'],
  ['albacore:latest', 'Generic example in the layering and verification guides; the contract lists only desktop tags. Not checked against the registry.'],
  ['bonito:latest', 'Generic example in the school lab guide; the contract lists only desktop tags. Not checked against the registry.'],
  ['yellowfin:latest', 'Generic example in the public library guide; the contract lists only desktop tags. Not checked against the registry.'],
]);
const publishedImages = new Set(
  offeredTargets.map(row => `${row.publication.repository}:${row.publication.tag}`),
);
// The `<repository>:<tag>` of each ghcr.io/tuna-os image in a text that the
// contract does not publish. Placeholders such as <variant>:<tag> do not match.
export function unpublishedImages(text) {
  const images = text.match(/ghcr\.io\/tuna-os\/[a-z0-9._-]+:\w(?:[\w.-]*\w)?/g) ?? [];
  return [...new Set(images)]
    .filter(image => !publishedImages.has(image))
    .map(image => image.slice('ghcr.io/tuna-os/'.length));
}
export function architectureSummary(platforms) {
  const labels = {amd64: 'AMD64', 'amd64-v2': 'AMD64 (x86-64-v2)', arm64: 'ARM64'};
  return platforms.map(platform => labels[platform]).join(' · ');
}
