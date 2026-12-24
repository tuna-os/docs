// Derives the variant x desktop build matrix purely from VARIANTS[].flavors —
// the same data that already drives each variant's landing page — so the
// matrix cannot drift out of sync with what those pages claim. The rows
// themselves are gated against the pinned coverage contract by
// scripts/__tests__/variant-platforms.test.mjs; only reviewed legacy or
// local-only tags may sit outside it.
//
// The site states no ISO or publication state per cell: TunaOS publishes no
// ISOs. Each ISO is built in the browser or in Escape Hatch.
import {ALL_DESKTOPS, VARIANTS} from './variants';
import type {Variant} from './variants';

export type MatrixCell = {
  available: boolean;
  hwe: boolean;
  nvidia: boolean;
};

function tagSuffix(image: string): string {
  return image.split(':').pop() ?? '';
}

export function getMatrixCell(variant: Variant, desktopTag: string): MatrixCell {
  const matches = variant.flavors.filter((f) => {
    const suffix = tagSuffix(f.image);
    return suffix === desktopTag || suffix.startsWith(`${desktopTag}-`);
  });
  return {
    available: matches.length > 0,
    hwe: matches.some((f) => tagSuffix(f.image).includes('hwe')),
    nvidia: matches.some((f) => tagSuffix(f.image).includes('nvidia')),
  };
}

export const MATRIX_DESKTOPS = ALL_DESKTOPS;
export const MATRIX_VARIANTS = VARIANTS;

/** Headline numbers for the matrix page. */
export type MatrixSummary = {
  variants: number;
  desktops: number;
  combinations: number;
};

export function matrixSummary(): MatrixSummary {
  return {
    variants: VARIANTS.length,
    desktops: ALL_DESKTOPS.length,
    combinations: VARIANTS.reduce(
      (n, v) => n + ALL_DESKTOPS.filter((d) => getMatrixCell(v, d.tag).available).length,
      0,
    ),
  };
}
