import type {ReactNode} from 'react';
import {useEffect, useId, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {PC_BRANDS} from '@site/src/data/guide';
import styles from './guide.module.css';

const GUIDE_URL = 'https://tunaos.org/docs/install-guide';

// A command with a Copy button that is always visible. The button is 44 pixels
// high, for a thumb. `children` is the text of the command.
export function Command({children, label = 'Terminal'}: {children: string; label?: string}): ReactNode {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const text = children.trim();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
    window.setTimeout(() => setState('idle'), 2500);
  };
  return (
    <div className={styles.command}>
      <div className={styles.commandHead}>
        <span>{label}</span>
        <button type="button" onClick={copy}>
          {state === 'copied' ? 'Copied' : state === 'failed' ? 'Select and copy' : 'Copy'}
        </button>
      </div>
      <pre>
        <code>{text}</code>
      </pre>
      <span className={styles.srOnly} role="status">
        {state === 'copied' ? 'Copied to the clipboard.' : ''}
      </span>
    </div>
  );
}

// The boot-menu keys, one card for each brand, with a search box.
export function BootKeys(): ReactNode {
  const [query, setQuery] = useState('');
  const inputId = useId();
  const q = query.trim().toLowerCase();
  const list = PC_BRANDS.filter((b) => q === '' || b.name.toLowerCase().includes(q));
  return (
    <div className={styles.bootKeys}>
      <label htmlFor={inputId} className={styles.choiceLabel}>
        Type the brand of your computer
      </label>
      <input
        id={inputId}
        type="search"
        className={styles.search}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="For example Dell or Lenovo"
        autoComplete="off"
      />
      <ul className={styles.brandList}>
        {list.map((b) => (
          <li key={b.name} className={styles.brand}>
            <span className={styles.brandName}>{b.name}</span>
            <span className={styles.brandKey}>{b.key}</span>
            {b.note && <span className={styles.brandNote}>{b.note}</span>}
          </li>
        ))}
      </ul>
      <p className={styles.small} role="status">
        {list.length === 0 ? 'No brand matches. Try F12, F11, F10, F9, F8 or Esc.' : `${list.length} of ${PC_BRANDS.length} brands shown.`}
      </p>
    </div>
  );
}

// "Continue on your phone": a QR code that opens the guide, and a link to share.
export function ContinueOnPhone(): ReactNode {
  const qr = useBaseUrl('/img/guide/qr-guide.svg');
  const [state, setState] = useState<'idle' | 'copied'>('idle');
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({title: 'Install TunaOS: a first-time guide', url: GUIDE_URL});
        return;
      } catch {
        // The reader closed the share sheet. Fall through to the copy.
      }
    }
    try {
      await navigator.clipboard.writeText(GUIDE_URL);
      setState('copied');
      window.setTimeout(() => setState('idle'), 2500);
    } catch {
      // Clipboard blocked: the address is on the page for the reader to select.
    }
  };
  return (
    <aside className={styles.phone} aria-labelledby="phone-title">
      <img className={styles.qr} src={qr} width={132} height={132} alt="A QR code. Scan it with your phone to open this guide." loading="lazy" />
      <div>
        <p className={styles.phoneTitle} id="phone-title">
          Keep this guide on your phone
        </p>
        <p>
          Work on the computer. Read the steps on your phone, or on a second computer. Scan the code, or send the link.
        </p>
        <p className={styles.phoneLink}>
          <code>tunaos.org/docs/install-guide</code>
        </p>
        <button type="button" className="button button--secondary" onClick={share}>
          {state === 'copied' ? 'Link copied' : 'Share or copy the link'}
        </button>
      </div>
    </aside>
  );
}

// While the recovery key page shows, a print leaves out the menus of the site.
// The button prints the sheet and nothing else.
function printSheet(): void {
  const body = document.body;
  body.classList.add('guide-print-only');
  window.addEventListener('afterprint', () => body.classList.remove('guide-print-only'), {once: true});
  window.print();
}

// A sheet to print and fill in by hand.
export function PrintSheet(): ReactNode {
  useEffect(() => {
    document.body.classList.add('guide-print');
    return () => document.body.classList.remove('guide-print');
  }, []);
  const groups = Array.from({length: 8}, (_, i) => i + 1);
  const cells = Array.from({length: 8}, (_, i) => i);
  return (
    <div>
      <div className={styles.printSheet} id="recovery-sheet">
        <p className={styles.printTitle}>TunaOS recovery key</p>
        <p className={styles.printLine}>
          Computer: <span className={styles.blank} />
        </p>
        <p className={styles.printLine}>
          Date: <span className={styles.blank} />
        </p>
        <p className={styles.printHelp}>Copy the key from the installer, group by group. Write one letter in each box.</p>
        <ol className={styles.groups}>
          {groups.map((g) => (
            <li key={g}>
              <span className={styles.groupNum}>Group {g}</span>
              <span className={styles.boxes}>
                {cells.map((c) => (
                  <span key={c} className={styles.box} />
                ))}
              </span>
            </li>
          ))}
        </ol>
        <p className={styles.printHelp}>
          Keep this paper in a safe place, away from the computer. Anyone who has this key and your drive can read your files.
        </p>
      </div>
      <button type="button" className="button button--primary button--lg" onClick={printSheet}>
        Print this sheet
      </button>
    </div>
  );
}
