import {useEffect, useState, type ReactNode} from 'react';
import clsx from 'clsx';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import {
  detectPlatform,
  WINDOWS_INSTALLER_NAME,
  WINDOWS_INSTALLER_SIZE,
  WINDOWS_INSTALLER_URL,
  type Platform,
} from '@site/src/data/media-writer';
import page from '@site/src/css/page.module.css';
import styles from './styles.module.css';

// The steps a person sees on the keep-Windows path of /from-windows: the
// download itself, then the Windows dialogs the site cannot show. The
// app is Escape Hatch; its "Move this PC" mode installs TunaOS next to
// Windows, in one file of its own.
export default function KeepWindowsGetStarted(): ReactNode {
  const [platform, setPlatform] = useState<Platform | null>(null);
  useEffect(() => {
    setPlatform(
      detectPlatform({
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        maxTouchPoints: navigator.maxTouchPoints,
      }),
    );
  }, []);
  const notWindows = platform !== null && platform.kind !== 'windows';

  return (
    <section id="get-started" className={styles.section}>
      <div className="container">
        <Heading as="h2" className={styles.title}>
          Get started
        </Heading>

        {notWindows && (
          <p className={styles.notice}>
            <strong>This path is for Windows PCs.</strong> This computer does not run Windows. To
            install TunaOS on it, <Link to="/download">make a USB installer</Link>.
          </p>
        )}

        <div className={styles.columns}>
          <div>
            <Heading as="h3" className={styles.subTitle}>
              Before you start
            </Heading>
            <ul className={styles.list}>
              <li>A PC with Windows 10 or 11, and an administrator account.</li>
              <li>
                <strong>Your photos and files stay where they are.</strong> TunaOS goes
                into one file of its own, next to your Windows files. Escape Hatch does not
                move them, and it does not change them.
              </li>
              <li>
                <strong>BitLocker:</strong> this alpha stops if drive C: is encrypted with
                BitLocker, which many Windows 11 laptops turn on. To check, search the Start menu
                for &quot;Manage BitLocker&quot;. If it is on, you can{' '}
                <a
                  href="https://support.microsoft.com/en-us/windows/find-your-bitlocker-recovery-key-6b71ad27-0b89-ea08-f143-056f5ab347d6"
                  target="_blank"
                  rel="noopener noreferrer">
                  find your BitLocker recovery key
                </a>{' '}
                on Microsoft&apos;s site and turn BitLocker off, or use the{' '}
                <Link to="/download">USB installer</Link> instead.
              </li>
              <li>
                <strong>Unsigned alpha:</strong> Escape Hatch is not signed yet. If you are new to
                this, the USB path is the safer choice until it is signed.
              </li>
              <li>Back up your files. Escape Hatch is an alpha.</li>
            </ul>
          </div>
          <div>
            <Heading as="h3" className={styles.subTitle}>
              Steps
            </Heading>
            <ol className={styles.list}>
              <li>
                <a href={WINDOWS_INSTALLER_URL}>Download {WINDOWS_INSTALLER_NAME}</a> (
                {WINDOWS_INSTALLER_SIZE}) and open it.
              </li>
              <li>
                The installer is not code-signed yet. If Windows shows &quot;Windows protected your
                PC&quot;, select <strong>More info</strong>, then <strong>Run anyway</strong>.
              </li>
              <li>
                Select <strong>Yes</strong> when Windows asks to allow changes: the installer needs
                administrator rights.
              </li>
              <li>
                Choose <strong>Move this PC</strong>, choose an image, type a password, and restart
                when the app asks.
              </li>
              <li>At each start, choose TunaOS or Windows.</li>
            </ol>
          </div>
          <div>
            <Heading as="h3" className={styles.subTitle}>
              Remove it
            </Heading>
            <p className={styles.text}>
              In Windows, open <strong>Settings › Apps</strong>, select <strong>Escape
              Hatch</strong> (older builds list it as <strong>TunaOS Media Writer</strong>), then{' '}
              <strong>Uninstall</strong>. The uninstaller tries to remove everything. In this alpha
              it can leave files or a start-up entry behind, and it tells you when it does.
            </p>
          </div>
        </div>

        {!notWindows && (
          <div className={clsx(page.btnRow, page.btnRowLeft)}>
            <a className={clsx('button', page.btnPrimary)} href={WINDOWS_INSTALLER_URL}>
              Download for Windows ({WINDOWS_INSTALLER_SIZE})
            </a>
          </div>
        )}
        <p className={styles.text}>
          After your first start, the{' '}
          <Link to="/docs/media-writer">Escape Hatch documentation</Link> covers the app in full.
        </p>
      </div>
    </section>
  );
}
