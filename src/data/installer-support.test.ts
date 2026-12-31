import {describe, expect, it} from 'vitest';
import {ROWS} from './experience';
import {hasInstallerEvidence} from './installer-support';

describe('installer support', () => {
  it('follows the state of every grid cell', () => {
    for (const row of ROWS) {
      for (const [desktop, cell] of Object.entries(row.cells)) {
        const image = `ghcr.io/tuna-os/${row.id}:${desktop}`;
        expect(hasInstallerEvidence(row.id, image), image).toBe(cell.state === 'proven');
      }
    }
  });

  it('claims nothing for an image the grid does not test', () => {
    expect(hasInstallerEvidence('albacore', 'ghcr.io/tuna-os/albacore:gnome-nvidia')).toBe(false);
    expect(hasInstallerEvidence('no-such-base', 'ghcr.io/tuna-os/no-such-base:gnome')).toBe(false);
  });
});
