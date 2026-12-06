import type {ReactNode} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import KeepWindowsGetStarted from '@site/src/components/KeepWindowsGetStarted';
import {WINDOWS_INSTALLER_SIZE, WINDOWS_INSTALLER_URL} from '@site/src/data/media-writer';
import page from '@site/src/css/page.module.css';
import styles from './from-windows.module.css';

// The move from Windows on one page. The homepage asks the one question:
// keep Windows or replace it? This page holds both answers end to end,
// so a Windows visitor never has to assemble the path from the download
// page and the install guide themselves.
// The keep path is KeepWindowsGetStarted (Escape Hatch and its
// "Move this PC" mode, one source). The replace path is Escape Hatch and
// its Move this computer mode: one app, no USB stick. The USB stick route stays
// at the foot of the replace section as the tested alternative, and the
// install guide, with pictures, stays its authority.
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
      title: 'Download Escape Hatch and open it',
      body: (
        <>
          <Link to="/docs/install-guide/get-media-writer">Download Escape Hatch</Link>{' '}
          and open it. The app has no signature yet, so if Windows says it protected
          your PC, choose More info, then Run anyway. Choose Yes when it asks for
          administrator rights.
        </>
      ),
    },
    {
      title: 'Choose Move this computer to TunaOS',
      body: (
        <>
          The first page asks what you want to do. Choose{' '}
          <strong>Move this computer to TunaOS</strong>. The other choice, Write a
          USB installer, makes a stick instead. Then choose your desktop and follow
          the steps in the app. The app replaces the system on this computer.
        </>
      ),
    },
    {
      title: 'Restart into TunaOS',
      body: (
        <>
          When the app finishes, restart the computer. TunaOS starts, and the first
          start asks for your name, a password and your Wi-Fi. The guide&apos;s{' '}
          <Link to="/docs/install-guide/first-start">first start page</Link> has a
          picture of each screen.
        </>
      ),
    },
  ];
  return (
    <section id="replace" className={clsx(page.section, page.sectionAlt)}>
      <div className={clsx('container', page.sectionInner)}>
        <div className={page.sectionHead}>
          <Heading as="h2" className={page.sectionTitle}>
            Replace Windows: Escape Hatch moves this computer
          </Heading>
          <p className={page.sectionSub}>
            No USB stick and no separate installer. Escape Hatch is one Windows
            app. In its Move this computer mode, the app replaces Windows on this
            computer with TunaOS.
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
          Stated plainly: Escape Hatch is alpha software, and it is not signed
          yet. The project has tested the move in virtual machines, not yet on
          real hardware. If you want the tested route today, use the USB stick
          path below.
        </p>
        <Heading as="h3" className={styles.stepTitle}>
          The other way to replace: a USB stick
        </Heading>
        <p className={page.sectionSub}>
          Escape Hatch can also put TunaOS on a USB stick of 16 GB or more. You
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
      description="Move a Windows PC to TunaOS: keep Windows and install alongside it with Escape Hatch, or replace it with Escape Hatch in its Move this computer mode. Both paths on one page, with the USB stick guide as the tested route.">
      <header className={page.hero}>
        <div className={page.heroInner}>
          <span className={page.eyebrow}>From Windows</span>
          <Heading as="h1" className={page.heroTitle}>
            From Windows to TunaOS
          </Heading>
          <p className={page.heroLede}>
            Start with one question: do you want to keep Windows on this computer, or
            replace it? Keep it, and a small Windows app installs TunaOS next to it, with
            no USB stick. Replace it, and Escape Hatch moves this computer to TunaOS in
            its Move this computer mode, also with no USB stick. Both paths are on this
            page, and both start the same way: copy your important files somewhere safe
            first.
          </p>
          <div className={clsx(page.btnRow, page.btnRowLeft)}>
            <a className={clsx('button', page.btnPrimary)} href="#replace">
              Replace Windows: move this computer
            </a>
            <a className={clsx('button', page.btnGhost)} href={WINDOWS_INSTALLER_URL}>
              Keep Windows: download the installer ({WINDOWS_INSTALLER_SIZE})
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
