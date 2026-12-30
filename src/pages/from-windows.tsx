import type {ReactNode} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import KeepWindowsGetStarted from '@site/src/components/KeepWindowsGetStarted';
import {WINDOWS_INSTALLER_URL} from '@site/src/data/media-writer';
import page from '@site/src/css/page.module.css';
import styles from './from-windows.module.css';

// The move from Windows on one page. The homepage asks the one question:
// keep Windows or replace it? This page holds both answers end to end,
// so a Windows visitor never has to assemble the path from the download
// page and the install guide themselves.
// The keep path is KeepWindowsGetStarted (Escape Hatch installs TunaOS next to
// Windows, one source). The app has no path that erases Windows at once:
// replacing Windows starts with the same install and adds two later steps.
// The facts are in windows/docs/status.md of tuna-os/escape-hatch, "Replace
// Windows". The USB stick route does erase the drive. It stays at the foot of
// the replace section, and the install guide, with pictures, is its authority.
function ReplacePath(): ReactNode {
  const steps: Array<{title: string; body: ReactNode}> = [
    {
      title: 'Back up your files',
      body: (
        <>
          The install keeps Windows and your files. Removing Windows later cannot be
          undone. Copy your photos and documents to another drive or the cloud, and
          open a few copies to check they work.
        </>
      ),
    },
    {
      title: 'Install TunaOS next to Windows',
      body: (
        <>
          Follow the steps in <a href="#get-started">the section above</a>. On the
          page <strong>Your account and disk</strong>, also select{' '}
          <strong>Replace Windows when I am sure</strong>. The app then sets aside
          space on drive C: for TunaOS. Windows still works as before.
        </>
      ),
    },
    {
      title: 'Use TunaOS for a while',
      body: (
        <>
          At each start, choose TunaOS or Windows. If you change your mind, uninstall
          TunaOS in Windows and give the space back.
        </>
      ),
    },
    {
      title: 'Move TunaOS into its own space',
      body: (
        <>
          In Windows, open Escape Hatch and choose <strong>Move Linux…</strong>. The
          computer restarts and copies TunaOS, with your files in it, into the space
          set aside. Keep the computer plugged in. Windows stays.
        </>
      ),
    },
    {
      title: 'Remove Windows when you are sure',
      body: (
        <>
          In TunaOS, open <strong>Move Fully to Linux</strong> and choose{' '}
          <strong>Remove Windows…</strong>. The choice appears after TunaOS has
          started three times from its own space and a day has passed. It first copies
          the folders that TunaOS shares with Windows, such as Documents. Then it
          deletes Windows and everything else on drive C:. You cannot undo this step.
        </>
      ),
    },
  ];
  return (
    <section id="replace" className={clsx(page.section, page.sectionAlt)}>
      <div className={clsx('container', page.sectionInner)}>
        <div className={page.sectionHead}>
          <Heading as="h2" className={page.sectionTitle}>
            Replace Windows: install next to it first, remove it later
          </Heading>
          <p className={page.sectionSub}>
            Escape Hatch does not erase Windows when it installs TunaOS. You use both
            for a while. When you are sure, you remove Windows, and TunaOS gets the
            space. You do not need a USB stick.
          </p>
        </div>
        <ol className={styles.steps}>
          {steps.map((s, i) => (
            <li key={s.title} className={styles.step}>
              <span className={styles.stepIndex}>{i + 1}</span>
              <div>
                <Heading as="h3" className={styles.stepTitle}>
                  {s.title}
                </Heading>
                <p className={styles.stepBody}>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className={clsx(page.btnRow, page.btnRowLeft)}>
          <Link className={clsx('button', page.btnPrimary)} to="/download">
            Download Escape Hatch
          </Link>
        </div>
        <p className={page.sectionSub}>
          The app does not offer to replace Windows on every PC. It refuses when
          BitLocker (Windows drive encryption) is on for drive C:, when you encrypt the
          TunaOS disk, and for some systems. You can still install next to Windows, or
          use a USB stick.
        </p>
        <p className={page.sectionSub}>
          Escape Hatch is alpha software, and it is not signed yet. The project has
          tested removing Windows in a virtual machine, with one system (Yellowfin with
          GNOME). It has not tested it on real hardware.
        </p>
        <Heading as="h3" className={styles.stepTitle}>
          The other way to replace: a USB stick
        </Heading>
        <p className={page.sectionSub}>
          This way erases the whole drive, Windows and your files included, so back up
          first. Escape Hatch puts TunaOS on a USB stick of 32 GB or more. You
          start the computer from the stick and look around first. Nothing on the
          drive changes until the final Install button. The install guide covers
          this path end to end with pictures, in 45 to 90 minutes in total. It is
          also the path to take if BitLocker blocks the app.
        </p>
        <div className={clsx(page.btnRow, page.btnRowLeft)}>
          <Link className={clsx('button', page.btnGhost)} to="/docs/install-guide">
            Open the full install guide
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function FromWindows(): ReactNode {
  return (
    <Layout
      title="From Windows to TunaOS"
      description="Move a Windows PC to TunaOS with Escape Hatch: install next to Windows, then keep Windows or remove it later. Or replace Windows at once with a USB stick, as the install guide shows.">
      <header className={page.hero}>
        <div className={page.heroInner}>
          <Heading as="h1" className={page.heroTitle}>
            From Windows to TunaOS
          </Heading>
          <p className={page.heroLede}>
            Escape Hatch, a small Windows app, installs TunaOS next to Windows, with no
            USB stick. Then you decide: keep both, or remove Windows later, when you are
            sure. To replace Windows at once, use a USB stick instead. Copy your
            important files somewhere safe before you start any of them.
          </p>
          <div className={clsx(page.btnRow, page.btnRowLeft)}>
            <a className={clsx('button', page.btnPrimary)} href="#replace">
              Replace Windows: how it works
            </a>
            <a className={clsx('button', page.btnGhost)} href={WINDOWS_INSTALLER_URL}>
              Keep Windows: download the installer
            </a>
          </div>
        </div>
      </header>
      <main>
        <KeepWindowsGetStarted />
        <ReplacePath />
        <section className={page.section}>
          <div className={clsx('container', page.sectionInner)}>
            <div className={page.sectionHead}>
              <Heading as="h2" className={page.sectionTitle}>
                Not sure yet?
              </Heading>
              <p className={page.sectionSub}>
                <Link to="/docs/install-guide/try-in-a-vm">Try TunaOS in a window</Link>{' '}
                on your Windows PC first. Nothing is installed and nothing is erased.
                Stuck on either path? The{' '}
                <Link to="/docs/install-guide/troubleshooting">troubleshooting page</Link>{' '}
                covers the common stops, and the{' '}
                <a href="https://matrix.to/#/%23tunaos:reilly.asia">community chat</a>{' '}
                answers the rest.
              </p>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
