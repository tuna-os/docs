import type {ReactNode} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {
  DESKTOPS,
  DRAWINGS,
  IMG_BASE,
  RUN_URL,
  SHOTS,
  runOf,
  type DesktopId,
  type DrawingId,
} from '@site/src/data/guide';
import styles from './guide.module.css';

type ShotProps = {
  // The id of a picture in src/data/guide.ts.
  id: string;
  // Text under the picture. Optional: the picture has a default caption.
  caption?: ReactNode;
};

function kindOf(id: string): 'app' | 'installer' {
  return id.startsWith('app-') ? 'app' : 'installer';
}

function desktopOf(id: string): DesktopId | undefined {
  const head = id.split('-')[0];
  return DESKTOPS.find((d) => d.id === head)?.id;
}

// A real screenshot. Small phones load the small file. A tap opens the large one.
export function Shot({id, caption}: ShotProps): ReactNode {
  const shot = SHOTS[id];
  const small = useBaseUrl(`${IMG_BASE}${id}-sm.webp`);
  const large = useBaseUrl(`${IMG_BASE}${id}-lg.webp`);
  if (!shot) throw new Error(`Unknown guide picture: ${id}`);
  const {size} = shot;
  const kind = kindOf(id);
  const desktop = desktopOf(id);
  const info = desktop ? DESKTOPS.find((d) => d.id === desktop) : undefined;
  const hasLarge = size.lg !== undefined;
  const img = (
    <img
      src={small}
      srcSet={hasLarge ? `${small} ${size.sm}w, ${large} ${size.lg}w` : undefined}
      sizes={hasLarge ? '(max-width: 720px) 100vw, 720px' : undefined}
      width={size.sm}
      height={Math.round((size.h * size.sm) / size.w)}
      loading="lazy"
      decoding="async"
      alt={shot.alt}
    />
  );
  return (
    <figure className={`${styles.figure} ${kind === 'app' ? styles.figureApp : ''}`}>
      {hasLarge ? (
        <a href={large} target="_blank" rel="noreferrer" className={styles.figureLink} aria-label="Open the large picture in a new tab">
          {img}
        </a>
      ) : (
        img
      )}
      <figcaption>
        <span className={`${styles.badge} ${styles.badgeReal}`}>{kind === 'app' ? 'Real app, test data' : 'Real screenshot'}</span>{' '}
        {caption}
        {kind === 'installer' && info && (
          <span className={styles.source}>
            {' '}
            From a test run in a virtual machine: {info.cell},{' '}
            <a href={`${RUN_URL}${runOf(info.id, id)}`}>run {runOf(info.id, id)}</a>.
          </span>
        )}
        {kind === 'app' && (
          <span className={styles.source}> The drives are test data. Your list shows your own drives.</span>
        )}
      </figcaption>
    </figure>
  );
}

// A drawing made for this guide. It is never a screenshot of a BIOS, a boot menu
// or a dialog of another vendor.
export function Drawing({id, caption}: {id: DrawingId; caption?: ReactNode}): ReactNode {
  const src = useBaseUrl(`${IMG_BASE}${id}.svg`);
  const d = DRAWINGS[id];
  return (
    <figure className={`${styles.figure} ${styles.figureDrawing}`}>
      <img src={src} width={d.w} height={d.h} loading="lazy" decoding="async" alt={d.alt} />
      <figcaption>
        <span className={`${styles.badge} ${styles.badgeDrawing}`}>Illustration</span> {caption}
      </figcaption>
    </figure>
  );
}
