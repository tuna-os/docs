import type {ReactNode} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import KeepWindowsGetStarted from '@site/src/components/KeepWindowsGetStarted';
import {WINDOWS_INSTALLER_SIZE, WINDOWS_INSTALLER_URL} from '@site/src/data/media-writer';
import page from '@site/src/css/page.module.css';
import styles from './from-windows.module.css';

// The Windows journey on one page. The homepage asks the one question:
// keep Windows or replace it? This page holds both answers end to end,
// so a Windows visitor never has to assemble the path from the
// download page and the install guide themselves.
// The keep path is KeepWindowsGetStarted (Escape Hatch and its
// "Move this PC" mode, one source). The replace path is the checklist
// form of the install guide; the guide itself, with pictures, stays
// the authority and every step links into it.
function ReplacePath(): ReactNode {
  const steps: Array<{title: string; body: ReactNode}> = [
    {
      title: 'Back up your files',
      body: (
        <>
          This path erases the whole drive, Windows included. Copy your photos and
          documents to another drive or the cloud, and open a few copies to check
          they work.
        </>
      ),
    },
    {
      title: 'Get Escape Hatch and make the stick',
      body: (
        <>
          <Link to="/docs/install-guide/get-media-writer">Download Escape Hatch</Link>{' '}
          and <Link to="/docs/install-guide/write-usb-stick">write the installer to a USB
          stick</Link> of 16 GB or more. The stick is erased too.
        </>
      ),
    },
    {
      title: 'Start from the stick and try TunaOS',
      body: (
        <>
          <Link to="/docs/install-guide/start-from-usb">Start the computer from the
          stick</Link>. TunaOS runs from the stick first. Look around as long as you
          like. Nothing on the drive changes until the final Install button.
        </>
      ),
    },
    {
      title: 'Install, guided',
      body: (
        <>
          <Link to="/docs/install-guide/run-the-installer">Run the installer</Link>,{' '}
          <Link to="/docs/install-guide/recovery-key">save your recovery key</Link>, and{' '}
          <Link to="/docs/install-guide/first-start">finish the first start</Link>. The
          guide has a picture for every screen and a recommended answer for every
          choice.
        </>
      ),
    },
  ];
  return (
    <section id="replace" className={clsx(page.section, page.sectionAlt)}>
      <div className={clsx('container', page.sectionInner)}>
        <div className={page.sectionHead}>
          <Heading as="h2" className={page.sectionTitle}>
            Replace Windows: the USB path
          </Heading>
          <p className={page.sectionSub}>
            The tested path, covered end to end by the install guide. Plan for 45 to
            90 minutes in total. You are busy for about 20 minutes of it, and the
            rest is waiting. This is also the path to take if BitLocker blocks the
            other one.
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
          <Link className={clsx('button', page.btnPrimary)} to="/docs/install-guide">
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
      description="Move a Windows PC to TunaOS: keep Windows and install alongside it with Escape Hatch, or replace it from a USB stick with the step-by-step guide. Both paths on one page.">
      <header className={page.hero}>
        <div className={page.heroInner}>
          <span className={page.eyebrow}>From Windows</span>
          <Heading as="h1" className={page.heroTitle}>
            From Windows to TunaOS
          </Heading>
          <p className={page.heroLede}>
            Start with one question: do you want to keep Windows on this computer, or
            replace it? Keep it, and a small Windows app installs TunaOS next to it, with
            no USB stick. Replace it, and a USB stick and a picture-by-picture guide
            do the job. Both paths are on this page, and both start the same way:
            copy your important files somewhere safe first.
          </p>
          <div className={clsx(page.btnRow, page.btnRowLeft)}>
            <a className={clsx('button', page.btnPrimary)} href={WINDOWS_INSTALLER_URL}>
              Keep Windows: download the installer ({WINDOWS_INSTALLER_SIZE})
            </a>
            <a className={clsx('button', page.btnGhost)} href="#replace">
              Replace Windows: see the USB path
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
