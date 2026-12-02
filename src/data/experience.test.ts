import {describe, expect, it} from 'vitest';
import {AS_OF, DESKTOP_COLUMNS, ROWS, STAGES, STATES, countStates, runUrl} from './experience';

// The home page and /docs/validation print these facts. The tests keep the
// claims honest: a "proven" cell must name a run, and an unrun cell must not.

describe('experience facts', () => {
  it('dates the facts', () => {
    expect(AS_OF).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('keeps seven stages in order', () => {
    expect(STAGES.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('gives every cell state a mark and a label', () => {
    for (const info of Object.values(STATES)) {
      expect(info.mark.length).toBeGreaterThan(0);
      expect(info.label.length).toBeGreaterThan(0);
    }
  });

  it('has unique row ids and only known desktops', () => {
    const ids = ROWS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    const known = new Set(DESKTOP_COLUMNS.map((d) => d.id));
    for (const row of ROWS) {
      for (const desktop of Object.keys(row.cells)) expect(known.has(desktop as never)).toBe(true);
    }
  });

  it('backs every proven, partial or failing cell with run ids', () => {
    for (const row of ROWS) {
      for (const cell of Object.values(row.cells)) {
        if (cell.state === 'proven' || cell.state === 'partial' || cell.state === 'failing') {
          expect(cell.runs?.length ?? 0).toBeGreaterThan(0);
        }
        for (const run of cell.runs ?? []) expect(run).toMatch(/^(tuna-os\/[a-z0-9-]+:)?\d{10,12}$/);
      }
    }
  });

  it('never gives an unrun or unbuilt cell a run id', () => {
    for (const row of ROWS) {
      for (const cell of Object.values(row.cells)) {
        if (cell.state === 'unrun' || cell.state === 'none') expect(cell.runs).toBeUndefined();
      }
    }
  });

  it('explains every partial or failing cell', () => {
    for (const row of ROWS) {
      for (const cell of Object.values(row.cells)) {
        if (cell.state === 'partial' || cell.state === 'failing') expect(cell.note).toBeTruthy();
      }
    }
  });

  it('counts the states', () => {
    const counts = countStates();
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const cells = ROWS.reduce((n, r) => n + Object.keys(r.cells).length, 0);
    expect(total).toBe(cells);
    expect(counts.proven).toBeGreaterThan(0);
  });

  it('links tunaOS and sibling runs', () => {
    expect(runUrl('46285672565')).toBe('https://github.com/tuna-os/tunaOS/actions/runs/46285672565');
    expect(runUrl('tuna-os/brussels:46700000002')).toBe('https://github.com/tuna-os/brussels/actions/runs/46700000002');
  });
});
