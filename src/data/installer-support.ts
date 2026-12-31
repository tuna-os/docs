// TunaOS supports installing only the images that have installer evidence:
// a "proven" cell of the grid in experience.ts. The grid has no cell for a
// hardware flavor (-nvidia, -hwe), so those are not proven.

import {ROWS, type Desktop} from './experience';

export function hasInstallerEvidence(variantId: string, image: string): boolean {
  const tag = image.split(':')[1] as Desktop;
  return ROWS.find((row) => row.id === variantId)?.cells[tag]?.state === 'proven';
}
