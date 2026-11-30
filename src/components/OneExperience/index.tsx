import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import {
  AS_OF,
  DESKTOP_COLUMNS,
  ROWS,
  RUN_URL,
  STATES,
  countStates,
  type Cell,
  type CellState,
} from '@site/src/data/experience';

import styles from './styles.module.css';

const LEGEND_ORDER: CellState[] = ['proven', 'partial', 'failing', 'unrun', 'none'];

function describe(cell: Cell): string {
  const info = STATES[cell.state];
  const runs = cell.runs?.length ? ` Run ${cell.runs.join(', ')}.` : '';
  return `${info.label}.${runs}${cell.note ? ` ${cell.note}` : ''}`;
}

function CellView({cell}: {cell: Cell}): ReactNode {
  const info = STATES[cell.state];
  const label = describe(cell);
  const mark = (
    <span className={`${styles.mark} ${styles[cell.state]}`} aria-hidden>
      {info.mark}
    </span>
  );
  const first = cell.runs?.[0];
  return (
    <td className={styles.cell}>
      {first ? (
        <a
          className={styles.cellLink}
          href={`${RUN_URL}${first}`}
          title={label}
          aria-label={label}
          target="_blank"
          rel="noopener noreferrer">
          {mark}
          <span className={styles.stateText}>{info.label}</span>
        </a>
      ) : (
        <span className={styles.cellLink} title={label} role="img" aria-label={label}>
          {mark}
          <span className={styles.stateText}>{info.label}</span>
        </span>
      )}
    </td>
  );
}

/**
 * The variant x desktop grid. Every cell states what a run showed, or that no
 * run exists. The facts live in src/data/experience.ts.
 */
export default function OneExperience({compact = false}: {compact?: boolean}): ReactNode {
  const counts = countStates();
  return (
    <div className={styles.wrap}>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <caption className={styles.caption}>
            Installer test state of each base and desktop on {AS_OF}. A mark with a run id links to the run.
          </caption>
          <thead>
            <tr>
              <th scope="col" className={styles.corner}>
                Base
              </th>
              {DESKTOP_COLUMNS.map((d) => (
                <th key={d.id} scope="col" className={styles.colHead}>
                  {d.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.id}>
                <th scope="row" className={styles.rowHead}>
                  <Link to={row.to}>{row.name}</Link>
                  <span className={styles.base}>{row.base}</span>
                  <Link
                    to="/download"
                    className={styles.install}
                    aria-label={`Install ${row.name}: download and install guide`}>
                    Install
                  </Link>
                </th>
                {DESKTOP_COLUMNS.map((d) => (
                  <CellView key={d.id} cell={row.cells[d.id] ?? {state: 'none'}} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className={styles.legend} aria-label="Legend">
        {LEGEND_ORDER.map((s) => (
          <li key={s}>
            <span className={`${styles.mark} ${styles[s]}`} aria-hidden>
              {STATES[s].mark}
            </span>{' '}
            <strong>{STATES[s].label}</strong> ({counts[s]}): {STATES[s].meaning}
          </li>
        ))}
      </ul>
      {compact && (
        <p className={styles.more}>
          Other variants (Bonito Rawhide, Flounder Sid, Stingray, Wahoo, Redfin, Guppy) are built and have no
          installer run. <Link to="/docs/validation">Read the full table, the stages and the limits.</Link>
        </p>
      )}
    </div>
  );
}
