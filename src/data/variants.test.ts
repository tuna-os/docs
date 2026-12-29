import {describe, expect, it} from 'vitest';
import {VARIANTS} from './variants';

describe('Guppy Pantheon status', () => {
  const guppy = VARIANTS.find((v) => v.id === 'guppy')!;

  it('cites the image build run', () => {
    expect(guppy.statusNote).toContain('52568048210');
  });

  it('offers no Pantheon image', () => {
    expect(guppy.flavors.filter((f) => f.image.includes('pantheon'))).toEqual([]);
    expect(guppy.desktops.map((d) => d.tag)).not.toContain('pantheon');
  });
});
