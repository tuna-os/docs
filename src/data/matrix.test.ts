import {describe, expect, it} from 'vitest';
import {getMatrixCell, matrixSummary} from './matrix';
import {VARIANTS, type Flavor, type Variant} from './variants';

const variant = (flavors: Flavor[], extra: Partial<Variant> = {}): Variant => ({
  ...VARIANTS[0], id: 'test', flavors, ...extra,
});
const flavor = (tag: string): Flavor => ({
  name: tag, image: `ghcr.io/tuna-os/test:${tag}`,
});
describe('getMatrixCell', () => {
  it('distinguishes unavailable cells from a plain desktop', () => {
    expect(getMatrixCell(variant([]), 'gnome')).toEqual({available: false, hwe: false, nvidia: false});
    expect(getMatrixCell(variant([flavor('gnome')]), 'gnome')).toEqual({available: true, hwe: false, nvidia: false});
  });

  it('combines edition flags across matching flavors', () => {
    const v = variant([flavor('gnome-hwe'), flavor('gnome-nvidia')]);
    expect(getMatrixCell(v, 'gnome')).toEqual({available: true, hwe: true, nvidia: true});
    expect(getMatrixCell(v, 'kde')).toEqual({available: false, hwe: false, nvidia: false});
  });

  it('requires a desktop boundary, including for versioned tags', () => {
    const v = variant([flavor('gnome49-hwe'), flavor('mygnome-nvidia')]);
    expect(getMatrixCell(v, 'gnome').available).toBe(false);
    expect(getMatrixCell(v, 'gnome49').hwe).toBe(true);
  });
});

describe('matrixSummary', () => {
  it('counts the bases, the desktops and the built combinations', () => {
    const summary = matrixSummary();
    expect(summary.variants).toBe(VARIANTS.length);
    expect(summary.desktops).toBeGreaterThan(0);
    expect(summary.combinations).toBeGreaterThan(summary.variants);
  });
});
