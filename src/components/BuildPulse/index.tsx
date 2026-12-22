import type {ReactNode} from 'react';
import {matrixSummary} from '@site/src/data/matrix';

import styles from './styles.module.css';

function Tile({value, label}: {value: string; label: string}): ReactNode {
  return (
    <div className={styles.tile}>
      <span className={styles.tileValue}>{value}</span>
      <span className={styles.tileLabel}>{label}</span>
    </div>
  );
}

/** Headline numbers for the matrix, counted from the same data as its rows. */
export default function BuildPulse(): ReactNode {
  const summary = matrixSummary();
  return (
    <div className={styles.tiles}>
      <Tile value={String(summary.variants)} label="Base images" />
      <Tile value={String(summary.desktops)} label="Desktops" />
      <Tile value={String(summary.combinations)} label="Built combinations" />
    </div>
  );
}
