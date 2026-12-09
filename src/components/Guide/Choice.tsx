import type {ReactNode} from 'react';
import {createContext, useContext, useEffect, useId} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {DEFAULT_DESKTOP, DESKTOPS, DESKTOP_LOGOS, RUN_URL, noneFor, shotFor, type DesktopId, type PageId} from '@site/src/data/guide';
import {detectPlatform} from '@site/src/data/media-writer';
import {Shot} from './Figure';
import {createStore, useStore} from './store';
import styles from './guide.module.css';

// A small logo on a white chip, so it shows on the light and the dark theme.
function Logo({src}: {src: string}): ReactNode {
  const url = useBaseUrl(src);
  return (
    <span className={styles.logoChip} aria-hidden="true">
      <img src={url} alt="" width={20} height={20} loading="lazy" />
    </span>
  );
}

export type OsId = 'windows' | 'macos' | 'linux';

const OS_OPTIONS: {id: OsId; label: string}[] = [
  {id: 'windows', label: 'Windows'},
  {id: 'macos', label: 'macOS'},
  {id: 'linux', label: 'Linux'},
];

const osStore = createStore<OsId | null>('tunaos-guide-os', null);
const desktopStore = createStore<DesktopId>('tunaos-guide-desktop', DEFAULT_DESKTOP);

// The choice buttons. They are a group of toggle buttons, not tabs: a phone
// reader taps one, and the page below shows only that choice.
function Buttons<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: {id: T; label: string; logo?: string}[];
  value: T | null;
  onChange: (id: T) => void;
}): ReactNode {
  const labelId = useId();
  return (
    <div className={styles.choice}>
      <p className={styles.choiceLabel} id={labelId}>
        {label}
      </p>
      <div role="group" aria-labelledby={labelId} className={styles.choiceButtons}>
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} className={styles.choiceButton} onClick={() => onChange(o.id)}>
            {o.logo && <Logo src={o.logo} />}
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const OsContext = createContext<OsId | null>(null);

// Shows the buttons Windows, macOS and Linux. Before a choice, the page shows
// all three panels: this is also how it prints and how it reads without JavaScript.
export function OsChoice({children}: {children: ReactNode}): ReactNode {
  const os = useStore(osStore);
  useEffect(() => {
    if (osStore.get() !== null) return;
    const p = detectPlatform({
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      maxTouchPoints: navigator.maxTouchPoints,
    });
    if (p.kind === 'windows' || p.kind === 'macos' || p.kind === 'linux') osStore.set(p.kind);
  }, []);
  return (
    <OsContext.Provider value={os}>
      <Buttons label="Which computer will you make the stick on?" options={OS_OPTIONS} value={os} onChange={(id) => osStore.set(id)} />
      {os === null && <p className={styles.small}>Tap one. Until you do, the page shows all three.</p>}
      {children}
    </OsContext.Provider>
  );
}

const DESKTOP_BLURB: Record<DesktopId, string> = {
  gnome: 'Clean and simple, with big controls.',
  kde: 'A taskbar and a start menu. It looks the most like Windows.',
  xfce: 'Light and classic. It suits older computers.',
  cosmic: 'A new desktop with flexible workspaces.',
  niri: 'You control it with the keyboard. It is not for a first install.',
  pantheon: 'The look of elementary OS.',
  tuna: 'GNOME with the TunaOS look.',
};

// One card for each desktop: its logo, its name and one line about it.
export function DesktopCards(): ReactNode {
  const order: DesktopId[] = ['gnome', 'kde', 'xfce', 'cosmic', 'niri', 'pantheon', 'tuna'];
  return (
    <ul className={styles.cards}>
      {order.map((id) => (
        <li key={id} className={styles.card}>
          <Logo src={DESKTOP_LOGOS[id]} />
          <span>
            <strong>{DESKTOPS.find((d) => d.id === id)?.label}.</strong> {DESKTOP_BLURB[id]}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function OsPanel({os, children}: {os: OsId; children: ReactNode}): ReactNode {
  const chosen = useContext(OsContext);
  const label = OS_OPTIONS.find((o) => o.id === os)?.label;
  if (chosen !== null && chosen !== os) return null;
  return (
    <section className={styles.panel} aria-label={label}>
      {chosen === null && <p className={styles.panelTitle}>{label}</p>}
      {children}
    </section>
  );
}

// The desktop of the pictures. The choice is kept for the next page.
export function DesktopPicker(): ReactNode {
  const desktop = useStore(desktopStore);
  const info = DESKTOPS.find((d) => d.id === desktop) ?? DESKTOPS[0];
  return (
    <div className={styles.picker}>
      <Buttons
        label="Which desktop did you pick? The pictures change to match."
        options={DESKTOPS.map((d) => ({id: d.id, label: d.label, logo: DESKTOP_LOGOS[d.id]}))}
        value={desktop}
        onChange={(id) => desktopStore.set(id)}
      />
      <p className={styles.small}>
        Pictures: {info.cell}, <a href={`${RUN_URL}${info.run}`}>test run {info.run}</a>. {info.status}
      </p>
    </div>
  );
}

// The picture of one installer page, for the desktop that the reader chose.
export function InstallerShot({page}: {page: PageId}): ReactNode {
  const desktop = useStore(desktopStore);
  const shot = shotFor(desktop, page);
  if (!shot) {
    return (
      <p className={styles.noShot} role="note">
        <strong>{DESKTOPS.find((d) => d.id === desktop)?.label}:</strong> {noneFor(desktop, page)}
      </p>
    );
  }
  return <Shot id={shot.id} />;
}

export function useDesktop(): DesktopId {
  return useStore(desktopStore);
}

// Text that only one desktop needs, for example the first start.
export function ForDesktop({is, children}: {is: DesktopId[]; children: ReactNode}): ReactNode {
  const desktop = useStore(desktopStore);
  if (!is.includes(desktop)) return null;
  return <div className={styles.forDesktop}>{children}</div>;
}

export function FirstStartNote(): ReactNode {
  const desktop = useStore(desktopStore);
  const info = DESKTOPS.find((d) => d.id === desktop) ?? DESKTOPS[0];
  return <p className={styles.noShot}>{info.firstStart}</p>;
}
