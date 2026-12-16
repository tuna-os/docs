import coverage from './build-health-required.json' with {type: 'json'};

const aliases = {'linux/amd64': 'amd64', 'linux/amd64/v2': 'amd64-v2', 'linux/arm64': 'arm64'};
export function requiredVariantPlatforms(id) {
  return [...new Set(coverage.targets.filter(row => row.target.variant === id).map(row => aliases[row.target.platform]))].sort();
}
// The published image tags of one variant in the same reviewed contract.
// variants.ts keeps display names and notes; this decides which image rows
// the site may claim, so a new upstream flavor cannot be missed silently.
export function publishedFlavorTags(id) {
  return [...new Set(
    coverage.targets
      .filter(row => row.target.variant === id)
      .map(row => row.publication.tag),
  )].sort();
}
// Flavor rows the contract does not publish, kept on purpose. The key is
// `<variant id>:<tag>`; `<variant id>:*` covers a whole local-only variant.
// scripts/__tests__/variant-platforms.test.mjs fails on any other row, so
// every exception carries its reason here.
export const FLAVOR_ROW_ALLOWLIST = new Map([
  ['redfin:*', 'Local build only: RHEL terms allow no public ghcr target, so these rows use local/ refs.'],
  ['flounder-sid:gnome', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/flounder:gnome-sid.'],
  ['flounder-sid:kde', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/flounder:kde-sid.'],
  ['flounder-sid:cosmic', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/flounder:cosmic-sid.'],
  ['flounder-sid:niri', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/flounder:niri-sid.'],
  ['flounder-sid:xfce', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/flounder:xfce-sid.'],
  ['bonito-rawhide:gnome', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/bonito:gnome-rawhide.'],
  ['bonito-rawhide:kde', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/bonito:kde-rawhide.'],
  ['bonito-rawhide:niri', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/bonito:niri-rawhide.'],
  ['bonito-rawhide:xfce', 'Legacy repository name; the contract publishes ghcr.io/tuna-os/bonito:xfce-rawhide.'],
  ['grouper:niri', 'The tag still resolves on GHCR, but upstream removed niri: Ubuntu 26.04 has no niri package and the apt path installed nothing (tunaOS#915).'],
  ['flounder:gnome', 'The tag still resolves, but upstream turned the build off: Debian 13 GNOME cannot meet the GNOME 50 floor (tuna-os/tunaos-packages#687).'],
  ['flounder:cosmic', 'The tag still resolves, but upstream removed COSMIC: Debian has no COSMIC packages and the apt source is Ubuntu-only (tunaOS#964).'],
  ['flounder:niri', 'The tag still resolves, but upstream removed niri: the published image had no compositor (tunaOS#915).'],
  ['marlin:pantheon', 'Pantheon moved from Gurnard to Marlin on 2026-12-04 and the tag still resolves; the pinned contract does not list it yet.'],
]);
export function flavorRowAllowReason(id, tag) {
  return FLAVOR_ROW_ALLOWLIST.get(`${id}:${tag}`) ?? FLAVOR_ROW_ALLOWLIST.get(`${id}:*`) ?? null;
}
export function architectureSummary(platforms) {
  const labels = {amd64: 'AMD64', 'amd64-v2': 'AMD64 (x86-64-v2)', arm64: 'ARM64'};
  return platforms.map(platform => labels[platform]).join(' · ');
}
