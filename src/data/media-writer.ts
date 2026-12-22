// Picks the Escape Hatch build for the visitor's computer. The download links
// are the fixed DOWNLOAD_URLS. iso.tunaos.org/downloads.json adds only the file
// size and the signed flag, under mediaWriter.assets, keyed by the ids in
// AssetKey. Its generate-downloads.py reads the tuna-os/escape-hatch releases,
// but only when iso.tunaos.org is deployed (from tuna-os/iso-builder or from
// iso-builder/ in tuna-os/escape-hatch). Until the next deploy it describes an
// older release than the one the links give, so:
// - the size is shown as approximate (formatSize);
// - the signed flag only chooses whether to show the first-start help, which
//   tells the visitor what to do if the system shows a warning. An old flag can
//   show help that is not needed, or hide it if a signed release is followed by
//   an unsigned one. It never changes which file the visitor gets.

export type AssetKey = 'windows-x64' | 'macos' | 'linux-x86_64' | 'linux-aarch64';

// Each file keeps one name on every Escape Hatch release, so these URLs always
// give the current one. downloads.json names one version, so its URLs can be old
// (#1001). Write each URL in full: scripts/checks/check-escape-hatch-links.mjs
// reads them as text.
export const DOWNLOAD_URLS: Record<AssetKey, string> = {
  'windows-x64':
    'https://github.com/tuna-os/escape-hatch/releases/latest/download/TunaOS-Media-Writer-Windows-x64.msi',
  macos: 'https://github.com/tuna-os/escape-hatch/releases/latest/download/TunaOS-Media-Writer-macOS.dmg',
  'linux-x86_64':
    'https://github.com/tuna-os/escape-hatch/releases/latest/download/TunaOS-Media-Writer-Linux-x86_64.flatpak',
  'linux-aarch64':
    'https://github.com/tuna-os/escape-hatch/releases/latest/download/TunaOS-Media-Writer-Linux-aarch64.flatpak',
};

// The name of the file that the browser saves.
export function downloadName(key: AssetKey): string {
  return DOWNLOAD_URLS[key].split('/').pop() ?? '';
}

export type Platform =
  | {kind: 'windows'; asset: 'windows-x64'}
  | {kind: 'macos'; asset: 'macos'}
  | {kind: 'linux'; asset: 'linux-x86_64' | 'linux-aarch64'}
  | {kind: 'mobile'}
  | {kind: 'unknown'};

export type MediaWriterAsset = {url: string; size?: number; signed?: boolean};

export type MediaWriterRelease = {
  version?: string;
  assets: Partial<Record<AssetKey, MediaWriterAsset>>;
};

export type ClientHints = {
  userAgent: string;
  // navigator.platform; iPadOS reports "MacIntel" with a desktop user agent.
  platform?: string;
  maxTouchPoints?: number;
};

export const OS_LABEL: Record<'windows' | 'macos' | 'linux', string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
};

export function detectPlatform({userAgent, platform = '', maxTouchPoints = 0}: ClientHints): Platform {
  const ua = userAgent;
  // Android and iOS user agents also contain "Linux" or "Mac OS X", so test
  // for phones and tablets first.
  if (/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(ua)) return {kind: 'mobile'};
  if (platform === 'MacIntel' && maxTouchPoints > 1) return {kind: 'mobile'};
  if (/Windows/i.test(ua)) return {kind: 'windows', asset: 'windows-x64'};
  if (/Macintosh|Mac OS X/i.test(ua)) return {kind: 'macos', asset: 'macos'};
  // ChromeOS cannot install a Flatpak outside its Linux container; send it to
  // the browser builder rather than guess.
  if (/CrOS/i.test(ua)) return {kind: 'unknown'};
  if (/Linux|X11/i.test(ua)) {
    const arm = /aarch64|arm64|armv8/i.test(`${ua} ${platform}`);
    return {kind: 'linux', asset: arm ? 'linux-aarch64' : 'linux-x86_64'};
  }
  return {kind: 'unknown'};
}

const ASSET_KEYS: readonly AssetKey[] = ['windows-x64', 'macos', 'linux-x86_64', 'linux-aarch64'];

// downloads.json comes from another site at page load and names installers
// that are not code-signed, so an entry from it is used only when its URL is a
// release asset of a repository of this organization on GitHub. The repository
// name is not fixed: the releases moved from tuna-os/iso-builder to
// tuna-os/media-writer.
const RELEASE_ORIGIN = 'https://github.com';
const RELEASE_PATH = /^\/tuna-os\/[^/]+\/releases\/download\/[^/]+\/[^/]+$/;

// Compares the parsed URL, not the text: the parser resolves `..` segments the
// way the browser does when it follows the link.
function isReleaseAsset(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  return parsed.origin === RELEASE_ORIGIN && RELEASE_PATH.test(parsed.pathname);
}

// Reads one property of an untrusted JSON value; undefined unless it is an object with that key.
function field(value: unknown, key: string): unknown {
  return value && typeof value === 'object' && key in value ? Reflect.get(value, key) : undefined;
}

// Returns the mediaWriter block of downloads.json, or null when it does not
// have the expected shape.
export function parseMediaWriter(doc: unknown): MediaWriterRelease | null {
  const mw = field(doc, 'mediaWriter');
  const assets = field(mw, 'assets');
  if (!assets || typeof assets !== 'object') return null;
  const out: MediaWriterRelease['assets'] = {};
  for (const key of ASSET_KEYS) {
    const entry = field(assets, key);
    const url = field(entry, 'url');
    if (typeof url !== 'string' || !isReleaseAsset(url)) continue;
    const size = field(entry, 'size');
    const signed = field(entry, 'signed');
    out[key] = {
      url,
      size: typeof size === 'number' ? size : undefined,
      signed: typeof signed === 'boolean' ? signed : undefined,
    };
  }
  const version = field(mw, 'version');
  return {version: typeof version === 'string' ? version : undefined, assets: out};
}

// "about", because the size can be that of an older release (see the top).
export function formatSize(bytes: number): string {
  return `about ${Math.max(1, Math.round(bytes / 1e6))} MB`;
}

// The Windows installer for the keep-Windows path (Escape Hatch's
// "Move this PC" mode). It is the same file as the Windows button on
// /download. Do not add its size here: each release changes it.
export const WINDOWS_INSTALLER_NAME = downloadName('windows-x64');
export const WINDOWS_INSTALLER_URL = DOWNLOAD_URLS['windows-x64'];
