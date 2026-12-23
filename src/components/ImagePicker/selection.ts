import {VARIANTS} from '@site/src/data/variants';
import {ISO_BASE_URL} from '@site/src/utils/isoNaming';
import {emojiMarkFor} from '@site/src/data/identity';
import {baseShipsV2} from '@site/src/data/variant-platforms.mjs';
import {
  DELIVERY_POLICY,
  BUILDER_PREREQUISITES,
  getBuilderPresetUrl,
  isCutOver,
  toDocsPlatform,
  toUpstreamPlatform,
} from '@site/src/data/delivery-policy.mjs';

// Pure release-selection policy for the image picker: option catalogs, the
// step-flow state machine, and the derived image/ISO/docs URLs for a
// selection. No React import — index.tsx owns rendering only.
//
// Extracted from index.tsx (tuna-os/docs#414): this policy used to live
// alongside the rendering components, with no test surface except
// rendering the whole wizard. Two real defects originated here before this
// split — the variant list once hardcoded just 4 of the 12 published
// variants, and getIsoUrl once hardcoded HWE/NVIDIA/GNOME 50 combos as
// always unavailable for variant+desktop pairs where an ISO actually
// exists.

export type Variant = string;
export type Desktop = 'gnome' | 'gnome50' | 'kde' | 'cosmic' | 'niri' | 'xfce' | 'pantheon';
export type Edition = 'standard' | 'nvidia' | 'hwe' | 'cachyos';
export type Product = 'tunaos' | 'dakota' | 'tromso' | 'xfce';
export type StepId = 'product' | 'variant' | 'desktop' | 'edition' | 'result';

export type Selection = {
  product?: Product;
  variant?: Variant;
  desktop?: Desktop;
  edition?: Edition;
  platform?: Platform;
};

// CPU platform the ISO is built for. Picker ids stay architecture-neutral
// ('x86_64-v2', not 'amd64-v2') so they never collide with the docs short
// ids or the upstream linux/* strings — see delivery-policy.mjs for maps.
export type Platform = 'x86_64' | 'x86_64-v2' | 'aarch64';

// Rolling-release siblings that ride the same desktop/edition catalog as
// their stable base — kept out of the main variant grid so the picker
// doesn't present 12 equally-weighted choices, but still reachable from
// their parent's card.
export const ROLLING_SIBLING_OF: Record<string, string> = {
  'bonito-rawhide': 'bonito',
  'flounder-sid': 'flounder',
};

export type Option<T extends string> = {
  value: T;
  // Variant options carry their branding mark; the other steps have none.
  mark?: string;
  label: string;
  description: string;
  badge?: string;
};

export const PRODUCT_OPTIONS: Option<Product>[] = [
  {
    value: 'tunaos',
    label: 'TunaOS',
    description: 'Regular images on a Linux distribution: Bonito, Albacore, Yellowfin and more.',
  },
  {
    value: 'dakota',
    label: 'Dakota (Bluefin)',
    description: 'GNOME OS built from source. The reference BuildStream desktop.',
    badge: 'Flagship',
  },
  {
    value: 'tromso',
    label: 'Tromsø',
    description: 'KDE Plasma 6 — built from source on freedesktop-sdk.',
  },
  {
    value: 'xfce',
    label: 'Brussels',
    description: 'Xfce Wayland — built from source on freedesktop-sdk.',
  },
];

// Sourced from the same VARIANTS data that drives the variant landing pages,
// so this list can't silently fall behind as new bases are added (it used to
// hardcode just 4 of the 12 published variants). Rolling-release siblings
// (Bonito Rawhide, Flounder Sid) are excluded here and offered as a
// secondary choice under their parent's card instead.
export const VARIANT_OPTIONS: Option<Variant>[] = VARIANTS.filter((v) => !(v.id in ROLLING_SIBLING_OF)).map((v) => ({
  value: v.id,
  mark: emojiMarkFor(v.id),
  label: v.name,
  description: v.blurb,
  badge: v.recommended ? 'Recommended' : undefined,
}));

export const DESKTOP_OPTIONS: Option<Desktop>[] = [
  {
    value: 'gnome',
    label: 'GNOME',
    description: 'GNOME 50 backported to Enterprise Linux.',
    badge: 'Default',
  },
  {
    value: 'gnome50',
    label: 'GNOME 50',
    description: 'The newest GNOME. Newer than the default, and still being tested.',
  },
  {
    value: 'kde',
    label: 'KDE Plasma',
    description: 'Highly customizable. Familiar if you\'re coming from Windows.',
  },
  {
    value: 'cosmic',
    label: 'COSMIC',
    description: 'New Rust-built desktop from System76. Modern and fast.',
  },
  {
    value: 'niri',
    label: 'Niri',
    description: 'Unique scrollable tiling Wayland compositor. For the keyboard-driven power user.',
  },
  {
    value: 'xfce',
    label: 'XFCE',
    description: 'The classic lightweight desktop, now on Wayland with the new xfwl4 compositor.',
  },
  {
    value: 'pantheon',
    label: 'Pantheon',
    description: 'The minimal elementary OS desktop.',
  },
];

// Catalog of every possible edition; which ones actually apply to a given
// variant is looked up from that variant's real `editions` list (sourced
// from build-config.yml) via getEditionOptions() below — so a base that
// doesn't build an HWE or NVIDIA flavor (Sailfin, Guppy, Grouper, Flounder,
// Flounder Sid) never even offers the choice, and Marlin's real third
// edition (a CachyOS kernel overlay) shows up instead of a fake NVIDIA/HWE
// option it doesn't have.
export const EDITION_CATALOG: Record<Edition, Option<Edition>> = {
  standard: {
    value: 'standard',
    label: 'Standard',
    description: 'Just the desktop — great for everyday use.',
  },
  nvidia: {
    value: 'nvidia',
    label: 'AI / ML (NVIDIA)',
    description: 'Adds NVIDIA drivers and CUDA support for AI/ML, graphics, and VFX workloads.',
  },
  hwe: {
    value: 'hwe',
    label: 'New Hardware (HWE)',
    description: 'A newer kernel for very recent hardware like the latest AMD and Intel platforms.',
  },
  cachyos: {
    value: 'cachyos',
    label: 'CachyOS kernel',
    description: 'The performance-tuned CachyOS kernel overlay on the same Arch userspace.',
  },
};

export function getEditionOptions(variantId: Variant | undefined): Option<Edition>[] {
  const variant = VARIANTS.find((v) => v.id === variantId);
  const extra = variant?.editions ?? [];
  return [EDITION_CATALOG.standard, ...extra.map((e) => EDITION_CATALOG[e])];
}

// Only offer desktops a variant actually ships (from the same VARIANTS data
// that drives its landing page). Base-only variants like Hummingbird end up
// with an empty list, which skips the desktop step entirely.
export function getDesktopOptions(variantId: Variant | undefined): Option<Desktop>[] {
  if (!variantId) return DESKTOP_OPTIONS;
  const variant = VARIANTS.find((v) => v.id === variantId);
  if (!variant) return DESKTOP_OPTIONS;
  const tags = new Set(variant.desktops.map((d) => d.tag));
  return DESKTOP_OPTIONS.filter((o) => tags.has(o.value));
}

export function hasDesktopOptions(variantId: Variant | undefined): boolean {
  return getDesktopOptions(variantId).length > 0;
}

export const STEP_LABELS: Record<StepId, string> = {
  product: 'Product',
  variant: 'Base',
  desktop: 'Desktop',
  edition: 'Edition',
  result: 'Your Image',
};

// The suffix a given edition appends to a desktop tag, matching build-config.yml
// flavor ids exactly (gnome-nvidia, gnome-hwe, gnome-cachyos, ...).
export function editionSuffix(edition: Edition | undefined): string {
  if (edition === 'nvidia') return '-nvidia';
  if (edition === 'hwe') return '-hwe';
  if (edition === 'cachyos') return '-cachyos';
  return '';
}

// True when the selected variant only builds the standard edition — the
// edition step has nothing to offer, so it's skipped entirely rather than
// showing a one-option "choice."
export function hasExtraEditions(variantId: Variant | undefined): boolean {
  return getEditionOptions(variantId).length > 1;
}

export function getNextStep(step: StepId, sel: Selection): StepId {
  if (step === 'product') {
    if (sel.product === 'tunaos') return 'variant';
    return 'result'; // skip to result for non-tunaOS products
  }
  if (step === 'variant') return hasDesktopOptions(sel.variant) ? 'desktop' : 'result';
  if (step === 'desktop') return hasExtraEditions(sel.variant) ? 'edition' : 'result';
  if (step === 'edition') return 'result';
  return 'result';
}

export function getPrevStep(step: StepId, sel: Selection): StepId | null {
  if (step === 'variant') return 'product';
  if (step === 'desktop') return 'variant';
  if (step === 'edition') return 'desktop';
  if (step === 'result') {
    if (sel.product !== 'tunaos') return 'product';
    return hasDesktopOptions(sel.variant) ? (hasExtraEditions(sel.variant) ? 'edition' : 'desktop') : 'variant';
  }
  return null;
}

// The GHCR image of each non-tunaOS product; the builder makes its ISO.
const PRODUCT_IMAGES: Partial<Record<Product, string>> = {
  dakota: 'ghcr.io/projectbluefin/dakota:stable',
  tromso: 'ghcr.io/tuna-os/tromso:latest',
  xfce: 'ghcr.io/tuna-os/xfce-linux:latest',
};

export function buildImageName(sel: Selection): string {
  const productImage = sel.product && PRODUCT_IMAGES[sel.product];
  if (productImage) return productImage;
  const variant = sel.variant ?? 'albacore';
  // Base-only variants (e.g. Hummingbird) have no desktop step; fall back to
  // their sole published flavor tag instead of a desktop that doesn't exist.
  const desktop = sel.desktop ?? (getDesktopOptions(sel.variant)[0]?.value ?? 'base');
  return `ghcr.io/tuna-os/${variant}:${desktop}${editionSuffix(sel.edition)}`;
}

export function getIsoUrl(sel: Selection, isoNames: Set<string> | null): string | null {
  // No prebuilt ISOs for the other products; they build from GHCR images.
  if (sel.product && sel.product !== 'tunaos') return null;
  // TunaOS variants — validated against the live ISO index (static/iso-index.json)
  // rather than guessed, so this never wrongly claims an HWE/NVIDIA/GNOME 50
  // combo is or isn't downloadable. (HWE ISOs, for example, do exist for some
  // variant+desktop pairs — this used to hardcode them as always unavailable.)
  if (!sel.variant || !sel.desktop) return null;
  if (VARIANTS.find((v) => v.id === sel.variant)?.localBuildOnly) return null;
  const name = `${sel.variant}-${sel.desktop}${editionSuffix(sel.edition)}-latest`;
  if (!isoNames || !isoNames.has(name)) return null;
  return `${ISO_BASE_URL}/${name}.iso`;
}

// iso.tunaos.org accepts the image as a URL parameter, so a picked image can
// be handed straight to the in-browser builder (see /iso-builder).
export const BUILDER_URL = 'https://iso.tunaos.org';

// The builder ignores picker ids, so an optional picker platform is converted
// to its upstream form (linux/arm64, ...) before it goes into the URL.
export function getBuilderUrl(imageName: string, platform?: Platform): string {
  const short = imageName.replace(/^ghcr\.io\//, '');
  const upstream = platform ? toUpstreamPlatform(platform) : null;
  const base = `${BUILDER_URL}/?image=${encodeURIComponent(short)}`;
  return upstream ? `${base}&platform=${encodeURIComponent(upstream)}` : base;
}

export const PLATFORM_OPTIONS: Option<Platform>[] = [
  {value: 'x86_64', label: 'x86-64', description: 'Runs on any 64-bit Intel or AMD PC from the last 15 years.'},
  {value: 'x86_64-v2', label: 'x86-64-v2', badge: 'Most Common', description: 'Needs a ~2009-or-newer x86-64 CPU; faster builds for modern PCs.'},
  {value: 'aarch64', label: 'ARM64', description: 'For ARM64 machines such as the ThinkPad X13s and Apple Silicon VMs.'},
];

// The platform a variant defaults to: the v2 baseline where the variant's
// base image ships one (Albacore, Yellowfin), else plain x86-64, else ARM64.
// Skipjack has v2 builds for GNOME only, so it defaults to plain x86-64.
export function defaultPlatform(variantId: Variant | undefined): Platform {
  const meta = VARIANTS.find((v) => v.id === variantId);
  if (meta && baseShipsV2(meta.id)) return 'x86_64-v2';
  if (!meta || meta.platforms.includes('amd64')) return 'x86_64';
  return 'aarch64';
}

export function flavorTag(sel: Selection): string {
  const desktop = sel.desktop ?? (getDesktopOptions(sel.variant)[0]?.value ?? 'base');
  return `${desktop}${editionSuffix(sel.edition)}`;
}

export type DeliveryRoute =
  | {kind: 'builder-preset'; url: string; retainedUrl: string | null; prerequisites: typeof BUILDER_PREREQUISITES}
  | {kind: 'prebuilt'; url: string; builderUrl: string}
  | {kind: 'unsupported'; reason: 'local-build-only' | 'unsupported-platform' | 'no-prebuilt'; builderUrl: string};

// Shared delivery routing for a picker selection: a builder-preset deep
// link (variant/flavor/platform) is primary when the delivery policy marks
// the target cut over, with the retained R2 URL secondary; otherwise the
// prebuilt R2 ISO stays primary; unsupported targets get an explicit
// reason — never a mismatched-arch download. Published ISOs are x86-64
// builds, so an ARM64 selection without a cut-over entry has no prebuilt.
// With the empty initial policy this always lands on prebuilt/unsupported
// exactly as before (getIsoUrl untouched).
export function getDeliveryRoute(
  sel: Selection,
  isoNames: Set<string> | null,
  policy = DELIVERY_POLICY,
): DeliveryRoute {
  const imageName = buildImageName(sel);
  const platform: Platform = sel.platform ?? defaultPlatform(sel.variant);
  const variant = sel.variant ?? 'albacore';
  const flavor = flavorTag(sel);
  const presetUrl = getBuilderPresetUrl({variant, flavor, platform});
  if (VARIANTS.find((v) => v.id === sel.variant)?.localBuildOnly) {
    return {kind: 'unsupported', reason: 'local-build-only', builderUrl: presetUrl};
  }
  const docsPlatform = toDocsPlatform(platform);
  const supported =
    !sel.variant ||
    VARIANTS.find((v) => v.id === sel.variant)?.platforms.includes(
      docsPlatform as 'amd64' | 'amd64-v2' | 'arm64',
    );
  if (!supported) {
    return {kind: 'unsupported', reason: 'unsupported-platform', builderUrl: presetUrl};
  }
  if (sel.product === 'tunaos' && isCutOver(variant, flavor, platform, policy)) {
    return {
      kind: 'builder-preset',
      url: presetUrl,
      retainedUrl: getIsoUrl(sel, isoNames),
      prerequisites: BUILDER_PREREQUISITES,
    };
  }
  const isoUrl = getIsoUrl(sel, isoNames);
  const builderPlatform = sel.product === 'tunaos' ? platform : undefined;
  if (isoUrl && (platform !== 'aarch64' || sel.product !== 'tunaos')) {
    return {kind: 'prebuilt', url: isoUrl, builderUrl: getBuilderUrl(imageName, builderPlatform)};
  }
  if (isoUrl && sel.product === 'tunaos') {
    // Published ISOs are x86-64 builds: an ARM64 pick must not offer them.
    return {kind: 'unsupported', reason: 'no-prebuilt', builderUrl: presetUrl};
  }
  return {kind: 'unsupported', reason: 'no-prebuilt', builderUrl: getBuilderUrl(imageName, builderPlatform)};
}

export function getDocsUrl(sel: Selection): string {
  if (sel.product === 'dakota') return '/dakota';
  if (sel.product === 'tromso') return '/tromso';
  if (sel.product === 'xfce') return '/brussels';
  const variant = sel.variant ?? 'albacore';
  const desktop = sel.desktop ?? (getDesktopOptions(sel.variant)[0]?.value ?? 'base');
  return `/docs/${variant}#${desktop}${editionSuffix(sel.edition)}`;
}

export function getVisibleSteps(sel: Selection): StepId[] {
  if (sel.product !== 'tunaos') return ['product', 'result'];
  const steps: StepId[] = ['product', 'variant'];
  if (hasDesktopOptions(sel.variant)) steps.push('desktop');
  if (hasExtraEditions(sel.variant)) steps.push('edition');
  steps.push('result');
  return steps;
}
