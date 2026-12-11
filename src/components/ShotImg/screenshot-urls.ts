// Where the workflow screenshots live. Kept free of imports so that
// scripts/__tests__/screenshot-urls.test.mjs can load it with plain Node.
//
// tuna-os/tunaOS publishes each `-latest` PNG to the rolling `screenshots`
// GitHub release only; the old R2 copies were cleared 2026-12-11. The asset
// name is the old R2 key without `screenshots/`, with each `/` written as
// `__` (tunaOS docs/SCREENSHOT-RELEASE.md).

export const RELEASE_BASE = 'https://github.com/tuna-os/tunaos/releases/download/screenshots';

// `path` is the R2 key without `screenshots/`, for example
// `yellowfin-gnome-latest.png` or `installer/cosmic_01_welcome-latest.png`.
export function releaseUrl(path: string): string {
  return `${RELEASE_BASE}/${path.split('/').join('__')}`;
}

// Sources in the order to try them.
export function screenshotSources(path: string): string[] {
  return [releaseUrl(path)];
}

export function desktopShotPath(variant: string, tag: string): string {
  return `${variant}-${tag}-latest.png`;
}

export function installerShotPath(prefix: string, file: string): string {
  return `installer/${prefix}${file}-latest.png`;
}
