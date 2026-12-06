import type {ReactNode} from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import {useBaseUrlUtils} from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';

import styles from './styles.module.css';

/*
 * Unlisted preview. Universal Blue has not approved the use of the Bazzite
 * mark and name yet (media-writer windows/app/branding/bazzite/blessing.json: pending).
 * See README.md in this directory before you link this page from anywhere.
 */

/*
 * Test status. Change to 'proven' when Bazzite has a green branded E2E cell
 * in media-writer windows/docs/status.md, and put that run's link in the 'proven' text.
 */
const BAZZITE_STATUS: 'testing' | 'proven' = 'testing';

const STATUS_COPY = {
  testing: {
    label: 'In testing',
    text:
      'Bazzite in Escape Hatch is in testing. A full automated test install ' +
      'of Bazzite on a Windows 11 test machine passed in October 2026. The ' +
      'last step of the move, Bazzite taking the whole disk, has no test run ' +
      'yet. Bazzite Deck passed a first test install. Its other tests have ' +
      'not run, and a fresh Bazzite run on the current app is still owed.',
  },
  proven: {
    label: 'Tested',
    text:
      'Bazzite passed the full automated test install on a Windows 11 test ' +
      'machine: install, start Linux, and go back to Windows.',
  },
} as const;

const RELEASES = 'https://github.com/tuna-os/media-writer/releases/latest';
const STATUS_RECORD =
  'https://github.com/tuna-os/media-writer/blob/main/windows/docs/status.md';
const BAZZITE_SITE = 'https://bazzite.gg';
const SOURCE = 'https://github.com/tuna-os/media-writer';

const STEPS: {title: string; body: ReactNode}[] = [
  {
    title: 'Back up your files',
    body: (
      <>
        The move is the point of this page: Bazzite ends up as the system on
        this PC. Back up anything you cannot lose before you start.
      </>
    ),
  },
  {
    title: 'Download Escape Hatch and open it',
    body: (
      <>
        <Link to="/download">Download Escape Hatch</Link> and open it. The app
        has no signature yet, so if Windows says it protected your PC, choose
        More info, then Run anyway. Choose Yes when it asks for administrator
        rights. You do not need a USB stick.
      </>
    ),
  },
  {
    title: 'Choose Move this computer, then Bazzite',
    body: (
      <>
        The first page asks what you want to do. Choose{' '}
        <strong>Move this computer</strong>. Then pick Bazzite or Bazzite Deck
        and set a password. The app suggests your user name, the computer name
        and the disk size. You can change them under Advanced.
      </>
    ),
  },
  {
    title: 'Restart into Bazzite',
    body: (
      <>
        The app downloads Bazzite while you are still on Windows, so Wi-Fi is
        not necessary after the restart. It sets up Bazzite next to Windows
        and restarts the PC. Bazzite then finishes its first start. Windows
        stays in the boot menu while you check that Bazzite works.
      </>
    ),
  },
];

const IMAGES = [
  {
    name: 'Bazzite',
    desktop: 'KDE Plasma',
    tag: 'Passed a test install',
    ref: 'ghcr.io/ublue-os/bazzite:stable',
    description:
      'The next generation of Linux gaming. Steam and game-ready drivers out of the box.',
    fit: 'For a desktop or laptop that you also use for other work.',
  },
  {
    name: 'Bazzite Deck',
    desktop: 'Game Mode (KDE)',
    tag: 'Experimental',
    ref: 'ghcr.io/ublue-os/bazzite-deck:stable',
    description: "Bazzite's console-like experience. It boots straight into Steam.",
    fit: 'For a PC that you use like a games console, for example under a TV.',
  },
];

const SHOTS = [
  {
    file: '01-launchpad.png',
    alt: 'Bazzite Installer, step 1 of 3. Two variant cards, Bazzite and Bazzite Deck, with Bazzite selected, then fields for user name, computer name and password, and an Install button.',
    caption: 'Step 1. Pick Bazzite or Bazzite Deck and set a password.',
  },
  {
    file: '02-progress.png',
    alt: 'Bazzite Installer, step 2 of 3. A progress bar at 60 percent and a list of steps from "Checking your PC" to "Saving your settings".',
    caption: 'Step 2. The app prepares everything on Windows and shows each step.',
  },
  {
    file: '03-done.png',
    alt: 'Bazzite Installer, step 3 of 3. "Bazzite setup is ready", a note about the Windows Boot Manager, a note about MOK enrollment with the password universalblue, and a Reboot Now button.',
    caption: 'Step 3. Setup is ready. Save your work, then restart.',
  },
  {
    file: '04-manage.png',
    alt: 'Manage Bazzite screen. It shows the disk file C:\\wootc\\disks\\root.disk, a "Restart into Bazzite" button, an "Also delete my Linux data" check box, and Reinstall, Uninstall Bazzite and Close buttons.',
    caption: 'Later. Open the app again to restart into Bazzite or to uninstall it.',
  },
];

const REQUIREMENTS: ReactNode[] = [
  <>Windows 10 or Windows 11, 64-bit, with UEFI firmware.</>,
  <>
    Free space on the Windows drive. Linux needs at least 20 GB, and the app
    keeps room free for Windows. The app checks your space before it starts.
  </>,
  <>Administrator rights on the PC.</>,
  <>
    Secure Boot can stay on. The app checks that your firmware trusts its
    signed loader. If it cannot confirm this, it stops.
  </>,
  <>
    BitLocker must be off on the Windows drive for now. The app stops on an
    encrypted drive. It does not decrypt Windows for you.
  </>,
];

const FAQ: {q: string; a: ReactNode}[] = [
  {
    q: 'Is this an official Bazzite installer?',
    a: (
      <>
        No. The TunaOS project made it with{' '}
        <a href={SOURCE}>Escape Hatch</a>, its open-source app. The Bazzite
        name and logo belong to Universal Blue. We have not received their
        approval yet. For official Bazzite downloads, go to{' '}
        <a href={BAZZITE_SITE}>bazzite.gg</a>.
      </>
    ),
  },
  {
    q: 'Where is the Bazzite Installer download?',
    a: (
      <>
        There is none yet. A build of Escape Hatch with the Bazzite name and
        logo exists in the project, and its screens are on this page. It is
        not published as a download. Today, download Escape Hatch and pick
        Bazzite in the app. It is the same move.
      </>
    ),
  },
  {
    q: 'Do I need a USB stick?',
    a: <>No. You run the app on Windows, and it does the rest after a restart.</>,
  },
  {
    q: 'Does it remove Windows?',
    a: (
      <>
        That is the end of the move, and that step is still in testing. Today
        the app puts Bazzite next to Windows first, so you can check your
        games and files and go back. The app cannot remove Windows for normal
        use yet.
      </>
    ),
  },
  {
    q: 'What about my Steam games?',
    a: (
      <>
        On Bazzite, <strong>Bring Over From Windows</strong> has a Steam
        library bridge. It can use your games in place, without a new download.
        It also helps with your files, Wi-Fi networks and browser data. Check
        each item on Bazzite before you delete anything on Windows.
      </>
    ),
  },
  {
    q: 'What about Fortnite?',
    a: (
      <>
        Epic opened a Fortnite beta for Linux in December 2026. Bazzite is one
        of the systems Epic names as tested. It is a beta, and tournament play
        is not in it. Epic&apos;s anti-cheat asks your PC to meet a set of
        requirements, and Bazzite 45 ships a checker for them. Nobody has run
        that checker on a Bazzite that Escape Hatch installed yet. That check
        is still owed.
      </>
    ),
  },
  {
    q: 'Which games do not work on Linux?',
    a: (
      <>
        Games whose anti-cheat blocks Linux. The big ones are Valorant, Apex
        Legends, Destiny 2, GTA Online and recent Call of Duty games. PC Game
        Pass installs do not work either. Game Pass cloud streaming in a
        browser does.
      </>
    ),
  },
  {
    q: 'What is the blue "MOK management" screen?',
    a: (
      <>
        Bazzite uses its own kernel key. On the first start, your PC can ask
        you to trust it. Choose <strong>Enroll MOK</strong>, then{' '}
        <strong>Continue</strong>, then <strong>Yes</strong>, and type the
        password <code>universalblue</code>. Secure Boot stays on.
      </>
    ),
  },
  {
    q: 'Why does Windows warn me about the download?',
    a: (
      <>
        Escape Hatch does not have a code signature yet. SmartScreen can show
        &ldquo;Windows protected your PC&rdquo;. If you trust the source, click{' '}
        <strong>More info</strong>, then <strong>Run anyway</strong>. You can
        compare the file with the <code>SHA256SUMS</code> file on the release
        page.
      </>
    ),
  },
  {
    q: 'Can I keep Windows and Bazzite both?',
    a: (
      <>
        Yes. That is how the app installs Bazzite today: next to Windows, with
        Windows in the boot menu. The <Link to="/from-windows">move from
        Windows page</Link> walks through keeping Windows. If you want Bazzite
        only, that last step is still in testing.
      </>
    ),
  },
];

function StatusPill(): ReactNode {
  const s = STATUS_COPY[BAZZITE_STATUS];
  return (
    <span className={styles.pill} data-status={BAZZITE_STATUS}>
      {s.label}
    </span>
  );
}

export default function SwitchToBazzite(): ReactNode {
  const {withBaseUrl} = useBaseUrlUtils();
  const img = (f: string) => withBaseUrl(`/img/switch-to-bazzite/${f}`);
  const logo = img('bazzite-logo.svg');
  const shots = SHOTS.map((s) => ({...s, src: img(s.file)}));
  const status = STATUS_COPY[BAZZITE_STATUS];

  return (
    <Layout
      title="Switch to Bazzite (preview)"
      description="Preview: move a Windows gaming PC to Bazzite with Escape Hatch. Pending approval from the Bazzite project."
      noFooter
      wrapperClassName={styles.wrapper}>
      <Head>
        <meta name="robots" content="noindex, nofollow" />
        <meta name="googlebot" content="noindex, nofollow" />
      </Head>

      <div className={styles.preview} role="note" aria-label="Preview notice">
        <strong>Preview:</strong> pending approval from the Bazzite project.
        Not an official Bazzite page.{' '}
        <Link to="/" className={styles.previewLink}>
          Made by TunaOS
        </Link>
      </div>

      <main className={styles.page} id="bazzite-main">
        <header className={styles.hero}>
          <div className={styles.inner}>
            <div className={styles.brandRow}>
              <img src={logo} alt="" className={styles.brandMark} width={40} height={40} />
              <span className={styles.brandName}>Bazzite Installer</span>
              <span className={styles.brandFor}>a build of Escape Hatch for Windows</span>
            </div>
            <h1 className={styles.heroTitle}>
              Switch to Bazzite: Escape Hatch moves this computer
            </h1>
            <p className={styles.tagline}>
              Linux gaming on the PC you already own. Your Windows files and
              your Steam library come along.
            </p>
            <div className={styles.ctaRow}>
              <Link className={styles.btnPrimary} to="/download">
                Download Escape Hatch
              </Link>
              <a className={styles.btnGhost} href={RELEASES}>
                All release files
              </a>
            </div>
            <p className={styles.ctaNote}>
              Windows 10 or 11, 64-bit. Alpha software: Escape Hatch is not
              signed yet. Keep a backup of your files.
            </p>
            <div className={styles.status} role="status">
              <StatusPill />
              <span>
                {status.text}{' '}
                <a href={STATUS_RECORD}>Read the test record</a>.
              </span>
            </div>
          </div>
          <img
            src={logo}
            alt=""
            aria-hidden="true"
            className={styles.heroMark}
            width={600}
            height={600}
          />
        </header>

        <section className={styles.section} aria-labelledby="bz-who">
          <div className={styles.inner}>
            <h2 id="bz-who">For Windows gamers</h2>
            <p className={styles.lede}>
              You play games on Windows and you want this PC on Bazzite. Not
              next to Windows for a trial. On Bazzite, for good. Escape Hatch
              is the app that makes the move. It runs on Windows. It needs no
              USB stick and no partitioning by hand. It brings your files and
              your Steam library across.
            </p>
            <p className={styles.lede}>
              This page previews a build of Escape Hatch with the Bazzite name
              and logo. That build is not published yet. The app you can
              download today is Escape Hatch itself, and Bazzite is in its
              list of systems. The steps below use Escape Hatch.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="bz-how">
          <div className={styles.inner}>
            <h2 id="bz-how">How it works</h2>
            <ol className={styles.steps}>
              {STEPS.map((s, i) => (
                <li key={s.title} className={styles.step}>
                  <span className={styles.stepNum} aria-hidden="true">
                    {i + 1}
                  </span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="bz-games">
          <div className={styles.inner}>
            <h2 id="bz-games">Your games</h2>
            <ul className={styles.list}>
              <li>
                Most Steam games run on Bazzite. The app has a Steam library
                bridge. It uses the games on your disk in place, so you do not
                download them again.
              </li>
              <li>
                Fortnite is in beta on Linux. Epic opened the beta in December
                2026 and names Bazzite as one of the systems it tested.
                Bazzite 45 carries a signing key that Epic accepts, and it
                ships a checker for the PC requirements. The beta has no
                tournament play.
              </li>
              <li>
                Some games stay on Windows. Valorant, Apex Legends, Destiny 2,
                GTA Online and recent Call of Duty games block Linux in their
                anti-cheat. If you finish the move, you give those games up
                on this PC.
              </li>
              <li>
                PC Game Pass installs do not work on Linux. Game Pass cloud
                streaming in a browser does.
              </li>
            </ul>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="bz-pick">
          <div className={styles.inner}>
            <h2 id="bz-pick">Pick your Bazzite</h2>
            <div className={styles.cards}>
              {IMAGES.map((im) => (
                <article key={im.name} className={styles.card}>
                  <div className={styles.cardHead}>
                    <img src={logo} alt="" width={28} height={28} />
                    <h3>{im.name}</h3>
                    <span className={styles.chip}>{im.desktop}</span>
                  </div>
                  <p className={styles.cardDesc}>{im.description}</p>
                  <p className={styles.cardFit}>{im.fit}</p>
                  <p className={styles.cardMeta}>
                    <span className={styles.tag}>{im.tag}</span>{' '}
                    <code>{im.ref}</code>
                  </p>
                </article>
              ))}
            </div>
            <p className={styles.lede}>
              The Bazzite in the app today is the build for AMD and Intel
              graphics. Builds for NVIDIA graphics cards are not in the app
              yet.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="bz-look">
          <div className={styles.inner}>
            <h2 id="bz-look">What you see</h2>
            <p className={styles.lede}>
              These are the real screens of the Bazzite build. An automated
              test of the current app makes them.
            </p>
            <div className={styles.shots}>
              {shots.map((s) => (
                <figure key={s.file} className={styles.shot}>
                  <img src={s.src} alt={s.alt} width={820} height={620} loading="lazy" />
                  <figcaption>{s.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="bz-need">
          <div className={styles.inner}>
            <div className={styles.twoCol}>
              <div>
                <h2 id="bz-need">What you need</h2>
                <ul className={styles.list}>
                  {REQUIREMENTS.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 id="bz-safe">What happens to Windows</h2>
                <ul className={styles.list}>
                  <li>
                    The app first puts Bazzite next to Windows, in a disk file
                    on your Windows drive. Windows stays in the boot menu.
                  </li>
                  <li>
                    You can start Bazzite, check your games and files, and go
                    back to Windows at any point in this phase.
                  </li>
                  <li>
                    The last step of the move takes the whole disk and removes
                    Windows. That step is still in testing. The app cannot do
                    it for normal use yet.
                  </li>
                  <li>
                    If setup stops, open the app again. Its recovery screen
                    can keep Windows only or repair the boot files.
                  </li>
                  <li>Keep your own backup. A failed install can need recovery.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="bz-back">
          <div className={styles.inner}>
            <h2 id="bz-back">Go back to Windows, or uninstall</h2>
            <ul className={styles.list}>
              <li>
                To use Windows, choose <strong>Windows Boot Manager</strong> in
                the boot menu.
              </li>
              <li>
                To uninstall, open the app again and choose{' '}
                <strong>Uninstall</strong> on its manage screen. You can also
                use <strong>Settings → Apps → Installed apps</strong>.
              </li>
              <li>
                Uninstall keeps your Linux disk file. Select{' '}
                <strong>Also delete my Linux data</strong> only if you want to
                delete it and the files in it.
              </li>
              <li>
                Cleanup can be incomplete. Read any error that it shows before
                you try again.
              </li>
            </ul>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="bz-faq">
          <div className={styles.inner}>
            <h2 id="bz-faq">Questions</h2>
            <div className={styles.faq}>
              {FAQ.map((f) => (
                <details key={f.q} className={styles.faqItem}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="bz-links">
          <div className={styles.inner}>
            <h2 id="bz-links">Links</h2>
            <ul className={styles.links}>
              <li>
                <Link to="/download">Download Escape Hatch</Link>: the app that
                makes the move
              </li>
              <li>
                <Link to="/from-windows">Moving from Windows</Link>: both paths
                on one page, keep Windows or replace it
              </li>
              <li>
                <a href={BAZZITE_SITE}>bazzite.gg</a>: the Bazzite project
              </li>
              <li>
                <a href={STATUS_RECORD}>Test record</a>: the project&apos;s
                install test results, Bazzite included
              </li>
              <li>
                <Link to="/docs/media-writer">Escape Hatch documentation</Link>:
                the app in full detail
              </li>
              <li>
                <a href={SOURCE}>Source code on GitHub</a>
              </li>
            </ul>
          </div>
        </section>

        <footer className={styles.footer}>
          <div className={styles.inner}>
            <p>
              Bazzite and the Bazzite logo belong to Universal Blue. This page
              uses them as a preview, pending their approval. Made by the{' '}
              <Link to="/">TunaOS</Link> project with{' '}
              <a href={SOURCE}>Escape Hatch</a>.
            </p>
          </div>
        </footer>
      </main>
    </Layout>
  );
}
