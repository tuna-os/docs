import type {ReactNode} from 'react';
import {useRef, useState} from 'react';
import Link from '@docusaurus/Link';
import {MATRIX_DESKTOPS, MATRIX_VARIANTS, getMatrixCell} from '@site/src/data/matrix';
import type {MatrixCell} from '@site/src/data/matrix';
import type {Variant} from '@site/src/data/variants';
import {desktopLogo, emojiMarkFor} from '@site/src/data/identity';

import styles from './styles.module.css';

/** One word for a built cell: a public image, or a local build only. */
function stateWord(variant: Variant): 'image' | 'local' {
  return variant.localBuildOnly === true ? 'local' : 'image';
}

/**
 * The sentence a cell says, in one place: used for the visible tooltip, the
 * link's accessible name and the mobile rows, so all three always agree.
 */
function describe(variant: Variant, desktop: string, cell: MatrixCell): string {
  if (!cell.available) return `${variant.name} · ${desktop} — not built`;
  const bits = [
    stateWord(variant) === 'local' ? 'local build only, no public image' : 'OCI image',
  ];
  if (cell.nvidia) bits.push('NVIDIA edition');
  if (cell.hwe) bits.push('HWE kernel edition');
  return `${variant.name} · ${desktop} — ${bits.join(', ')}`;
}

type CellProps = {
  variant: Variant;
  desktop: {name: string; tag: string};
  cell: MatrixCell;
  onPeek: (text: string, el: HTMLElement | null) => void;
};

function Cell({variant, desktop, cell, onPeek}: CellProps): ReactNode {
  const label = describe(variant, desktop.name, cell);

  if (!cell.available) {
    return (
      <td className={styles.cellEmpty}>
        <span aria-hidden>·</span>
        <span className={styles.srOnly}>{label}</span>
      </td>
    );
  }

  const state = stateWord(variant);
  const visibleName = [state, cell.nvidia ? 'N' : null, cell.hwe ? 'H' : null]
    .filter(Boolean).join(' ');

  return (
    <td className={styles.cell}>
      <Link
        className={styles.cellImage}
        aria-label={`${visibleName} — ${label}`}
        onMouseEnter={(e: React.MouseEvent<HTMLElement>) => onPeek(label, e.currentTarget)}
        onFocus={(e: React.FocusEvent<HTMLElement>) => onPeek(label, e.currentTarget)}
        onMouseLeave={() => onPeek('', null)}
        onBlur={() => onPeek('', null)}
        to={`/variants#${variant.id}`}>
        <span className={styles.cellState}>{state}</span>{' '}
        {(cell.nvidia || cell.hwe) && (
          <span className={styles.cellEditions} aria-hidden>
            {' '}{cell.nvidia && <span className={styles.edition}>N</span>}{' '}
            {cell.hwe && <span className={styles.edition}>H</span>}
          </span>
        )}
      </Link>
    </td>
  );
}

/**
 * Every base image against every desktop: which pairs have an image, and which
 * editions come with it. Each cell carries its own word ("image", "local",
 * "·") and a full sentence as its accessible name.
 */
export default function BuildMatrix(): ReactNode {
  const [peek, setPeek] = useState<{text: string; x: number; y: number} | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const onPeek = (text: string, el: HTMLElement | null) => {
    if (!text || !el || !wrapRef.current) {
      setPeek(null);
      return;
    }
    const cell = el.getBoundingClientRect();
    const wrap = wrapRef.current.getBoundingClientRect();
    setPeek({
      text,
      x: cell.left - wrap.left + cell.width / 2,
      y: cell.top - wrap.top,
    });
  };

  const rows = MATRIX_VARIANTS.map((variant) => ({
    variant,
    cells: MATRIX_DESKTOPS.map((desktop) => ({
      desktop,
      cell: getMatrixCell(variant, desktop.tag),
    })),
  }));

  return (
    <div className={styles.matrix} ref={wrapRef}>
      <div
        className={styles.tableWrap}
        tabIndex={0}
        role="region"
        aria-label="Build matrix: every base image against every desktop">
        <table className={styles.table}>
          <caption className={styles.srOnly}>
            Every TunaOS base image against every desktop, showing which pairs have an
            image and which editions come with it.
          </caption>
          <thead>
            <tr>
              <th scope="col" className={styles.cornerHeader}>
                Base image
              </th>
              {MATRIX_DESKTOPS.map((d) => (
                <th scope="col" key={d.tag} className={styles.deskHeader}>
                  {desktopLogo(d.tag) && (
                    <img
                      className={styles.deskLogo}
                      src={desktopLogo(d.tag)!}
                      alt=""
                      width={18}
                      height={18}
                      loading="lazy"
                    />
                  )}
                  <span>{d.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({variant, cells}) => (
              <tr key={variant.id}>
                <th scope="row" className={styles.variantHeader}>
                  <span className={styles.variantInner}>
                    <img
                      className={styles.variantMark}
                      src={emojiMarkFor(variant.id)}
                      alt=""
                      width={24}
                      height={24}
                      loading="lazy"
                    />
                    <span className={styles.variantNames}>
                      <Link to={`/variants#${variant.id}`} className={styles.variantLink}>
                        {variant.name}
                      </Link>
                      <span className={styles.variantBase}>{variant.base}</span>
                    </span>
                  </span>
                </th>
                {cells.map(({desktop, cell}) => (
                  <Cell
                    key={desktop.tag}
                    variant={variant}
                    desktop={desktop}
                    cell={cell}
                    onPeek={onPeek}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {peek && (
        <span className={styles.peek} style={{left: peek.x, top: peek.y}} aria-hidden>
          {peek.text}
        </span>
      )}

      {/* Phones get the same rows as cards; the wide table hides itself there. */}
      <div className={styles.cards}>
        {rows.map(({variant, cells}) => {
          const shipped = cells.filter((c) => c.cell.available);
          return (
            <article key={variant.id} className={styles.card}>
              <header className={styles.cardHead}>
                <img
                  className={styles.variantMark}
                  src={emojiMarkFor(variant.id)}
                  alt=""
                  width={26}
                  height={26}
                  loading="lazy"
                />
                <span className={styles.variantNames}>
                  <Link to={`/variants#${variant.id}`} className={styles.variantLink}>
                    {variant.name}
                  </Link>
                  <span className={styles.variantBase}>{variant.base}</span>
                </span>
              </header>
              {shipped.length === 0 ? (
                <p className={styles.cardEmpty}>Base image only — no desktop flavors.</p>
              ) : (
                <ul className={styles.cardList}>
                  {shipped.map(({desktop}) => (
                    <li key={desktop.tag} className={styles.cardRow}>
                      <span className={styles.cardDesktop}>
                        {desktopLogo(desktop.tag) && (
                          <img
                            className={styles.deskLogo}
                            src={desktopLogo(desktop.tag)!}
                            alt=""
                            width={16}
                            height={16}
                            loading="lazy"
                          />
                        )}
                        {desktop.name}
                      </span>
                      <span className={styles.cardState}>{stateWord(variant)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </div>

      <ul className={styles.legend}>
        <li className={styles.legendItem}>
          <span className={styles.legendSwatchImage} aria-hidden>
            image
          </span>
          OCI image
        </li>
        <li className={styles.legendItem}>
          <span className={styles.legendSwatchImage} aria-hidden>
            local
          </span>
          Build it yourself — no public image (Redfin)
        </li>
        <li className={styles.legendItem}>
          <span className={styles.legendSwatchNone} aria-hidden>
            ·
          </span>
          Not built for this base
        </li>
        <li className={styles.legendItem}>
          <span className={styles.legendSwatchEdition} aria-hidden>
            N
          </span>
          NVIDIA edition
        </li>
        <li className={styles.legendItem}>
          <span className={styles.legendSwatchEdition} aria-hidden>
            H
          </span>
          HWE kernel edition
        </li>
      </ul>
    </div>
  );
}
