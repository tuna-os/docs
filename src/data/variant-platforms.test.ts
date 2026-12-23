import {describe, expect, it} from 'vitest';
import {
  architectureSummary,
  baseShipsV2,
  flavorRowAllowReason,
  publishedFlavorTags,
  requiredVariantPlatforms,
  unpublishedImages,
} from './variant-platforms.mjs';

describe('variant platform contract', () => {
  it('lists the platforms and the tags of a published variant', () => {
    expect(requiredVariantPlatforms('yellowfin')).toContain('amd64');
    expect(publishedFlavorTags('yellowfin')).toContain('gnome');
  });

  it('gives nothing for an unknown variant', () => {
    expect(requiredVariantPlatforms('no-such-fish')).toEqual([]);
    expect(publishedFlavorTags('no-such-fish')).toEqual([]);
  });

  it.each([
    ['albacore', true],
    ['yellowfin', true],
    ['skipjack', false],
    ['gurnard', false],
  ])('knows if the base image of %s has an x86-64-v2 build', (id, expected) => {
    expect(baseShipsV2(id)).toBe(expected);
  });

  it('names each architecture for a reader', () => {
    expect(architectureSummary(['amd64', 'arm64'])).toBe('AMD64 · ARM64');
  });
});

describe('allowed flavor rows', () => {
  it('prefers an exact row, then the whole variant, then nothing', () => {
    expect(flavorRowAllowReason('flounder', 'niri')).toMatch(/no compositor/);
    expect(flavorRowAllowReason('redfin', 'any-tag')).toMatch(/Local build only/);
    expect(flavorRowAllowReason('yellowfin', 'gnome')).toBeNull();
  });
});

describe('unpublishedImages', () => {
  it('reports each unknown image once and skips published ones and placeholders', () => {
    const text = [
      'bootc switch ghcr.io/tuna-os/yellowfin:gnome',
      'bootc switch ghcr.io/tuna-os/yellowfin:not-a-tag.',
      'again ghcr.io/tuna-os/yellowfin:not-a-tag',
      'ghcr.io/tuna-os/<variant>:<tag>',
    ].join('\n');
    expect(unpublishedImages(text)).toEqual(['yellowfin:not-a-tag']);
    expect(unpublishedImages('no image here')).toEqual([]);
  });
});
