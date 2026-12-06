import type {ReactNode} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import Icon, {type IconName} from '@site/src/components/Icon';

import styles from '@site/src/css/page.module.css';

// TunaOS apps are published on FlatPark (flatpark.org). FlatPark apps use
// Flathub runtimes, so both remotes are added. The old tuna-os remote
// (tunaos.org/flatpak) is not used.
const REMOTE_ADD = [
  'flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo',
  'flatpak remote-add --if-not-exists flatpark https://dl.flatpark.org/flatpark.flatpakrepo',
].join('\n');

const APPS: {
  id: string;
  name: string;
  icon: IconName;
  description: string;
}[] = [
  {
    id: 'org.tunaos.letters',
    name: 'Letters',
    icon: 'code',
    description: 'Pure Rust GTK4 word processor — DOCX, ODT, Markdown, PDF export.',
  },
  {
    id: 'org.tunaos.tables',
    name: 'Tables',
    icon: 'grid',
    description: 'Pure Rust GTK4 spreadsheet — 83 Excel-compatible functions.',
  },
  {
    id: 'org.tunaos.decks',
    name: 'Decks',
    icon: 'layers',
    description: 'Pure Rust GTK4 presentation app — native canvas editing.',
  },
  {
    id: 'org.tunaos.tavern',
    name: 'Tavern',
    icon: 'package',
    description: 'Homebrew client for Linux — GTK 4 + Libadwaita.',
  },
  {
    id: 'org.tunaos.blueshell',
    name: 'Blueshell',
    icon: 'activity',
    description:
      'Container-native terminal for GNOME — the Ghostty engine, the Ptyxis experience.',
  },
  {
    id: 'org.tunaos.compass',
    name: 'Compass',
    icon: 'compass',
    description:
      'Keyboard-first launcher — a Rust rewrite of Vicinae that runs Raycast extensions.',
  },
];

// Not on FlatPark yet: their FlatPark submissions are open. Until they land,
// install them from their own repositories.
const PENDING: {name: string; repo: string}[] = [
  {name: 'Mariner', repo: 'https://github.com/tuna-os/mariner'},
  {name: 'Ghostty (TunaOS build)', repo: 'https://github.com/tuna-os/blueshell'},
  {name: 'Mandelbrot', repo: 'https://github.com/tuna-os/mandelbrot'},
  {name: 'Dualcut', repo: 'https://github.com/tuna-os/dualcut'},
  {name: 'Quickcast', repo: 'https://github.com/tuna-os/quickcast'},
];

function AppCard({app}: {app: (typeof APPS)[number]}): ReactNode {
  return (
    <Link to={`/install?app=${app.id}`} className={clsx(styles.card, styles.cardLinked)}>
      <span className={styles.cardIcon}>
        <Icon name={app.icon} size={22} />
      </span>
      <Heading as="h3" className={styles.cardTitle}>
        {app.name}
      </Heading>
      <p className={styles.cardText}>{app.description}</p>
      <div className={styles.cardFoot}>
        <span className={clsx(styles.chip, styles.chipPlain)}>{app.id}</span>
      </div>
    </Link>
  );
}

export default function Flatpak(): ReactNode {
  return (
    <Layout
      title="Flatpaks"
      description="Flatpaks on FlatPark: the GNOME office suite, a terminal, a launcher, and a Homebrew front end, installable on any distribution.">
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <span className={styles.eyebrow}>Flatpaks</span>
          <Heading as="h1" className={styles.heroTitle}>
            Flatpaks
          </Heading>
          <p className={styles.heroLede}>
            Letters, Tables, Decks, Tavern, Blueshell and Compass, published on{' '}
            <a href="https://flatpark.org">FlatPark</a> and installable on any
            distribution that runs Flatpak.
          </p>
        </div>
      </header>

      <main>
        <section className={clsx(styles.section, styles.sectionFirst)}>
          <div className={clsx(styles.sectionInner, styles.sectionNarrow)}>
            <div className={styles.sectionHead}>
              <Heading as="h2" className={styles.sectionTitle}>
                <span className={styles.sectionMark}>01.</span>
                Add the FlatPark remote
              </Heading>
            </div>
            <pre className={styles.code}>
              <code>{REMOTE_ADD}</code>
            </pre>
            <p className={styles.prose} style={{marginTop: '1rem'}}>
              Or download{' '}
              <a href="https://dl.flatpark.org/flatpark.flatpakrepo">flatpark.flatpakrepo</a>{' '}
              and open it with GNOME Software. FlatPark apps use Flathub runtimes, so
              add both remotes.
            </p>
          </div>
        </section>

        <section className={clsx(styles.section, styles.sectionAlt)}>
          <div className={styles.sectionInner}>
            <div className={styles.sectionHead}>
              <Heading as="h2" className={styles.sectionTitle}>
                <span className={styles.sectionMark}>02.</span>
                Available apps
              </Heading>
              <p className={styles.sectionSub}>
                Each app has an install page with its flatpakref and terminal commands.
              </p>
            </div>
            <div className={styles.grid}>
              {APPS.map((app) => (
                <AppCard key={app.id} app={app} />
              ))}
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={clsx(styles.sectionInner, styles.sectionNarrow)}>
            <div className={styles.sectionHead}>
              <Heading as="h2" className={styles.sectionTitle}>
                <span className={styles.sectionMark}>03.</span>
                Install an app
              </Heading>
            </div>
            <pre className={styles.code}>
              <code>flatpak install flatpark org.tunaos.letters</code>
            </pre>
            <p className={styles.prose} style={{marginTop: '1rem'}}>
              Replace <code>org.tunaos.letters</code> with any app ID above. The office
              suite is built from{' '}
              <a href="https://github.com/tuna-os/gtk-office-suite">
                tuna-os/gtk-office-suite
              </a>
              .
            </p>
            <p className={styles.prose} style={{marginTop: '1rem'}}>
              Not on FlatPark yet:{' '}
              {PENDING.map((app, i) => (
                <span key={app.name}>
                  {i > 0 && ', '}
                  <a href={app.repo}>{app.name}</a>
                </span>
              ))}
              . Their FlatPark submissions are open; until then, refer to each
              repository for how to install it.
            </p>
            <div className={clsx(styles.btnRow, styles.btnRowLeft)}>
              <Link className={clsx('button', styles.btnPrimary)} to="/office">
                Office suite
              </Link>
              <Link className={clsx('button', styles.btnGhost)} to="/projects">
                All projects
              </Link>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
