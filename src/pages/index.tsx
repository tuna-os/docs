import {useEffect, useState} from 'react';
import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import OneExperience from '@site/src/components/OneExperience';
import ShotImg from '@site/src/components/ShotImg';
import Wordmark from '@site/src/components/Wordmark';
import {AS_OF, ROWS, STAGES, countStates, runUrl} from '@site/src/data/experience';
import {WINDOWS_INSTALLER_URL} from '@site/src/data/media-writer';
import Icon, {type IconName} from '@site/src/components/Icon';
import Heading from '@theme/Heading';


import styles from './index.module.css';

type SectionHeadProps = {
  title: string;
  sub?: string;
  // On the heading, not the section: Docusaurus checks anchors on Heading ids.
  id?: string;
};

function SectionHead({title, sub, id}: SectionHeadProps): ReactNode {
  return (
    <div className={styles.sectionHead}>
      <Heading as="h2" id={id} className={styles.sectionTitle}>
        {title}
      </Heading>
      {sub && <p className={styles.sectionSub}>{sub}</p>}
    </div>
  );
}

/**
 * Fixed art backdrop behind the hero, borrowed from the robin.tarxz.zip
 * layout: a dimmed "seascape" that the page scrolls over, with a solid
 * overlay that fades in as you scroll so the hero sinks into the page.
 */
function Backdrop(): ReactNode {
  return (
    <div className={styles.bgScene} aria-hidden>
      <div className={styles.bgImage} />
    </div>
  );
}

function Hero(): ReactNode {
  // The hero shows the desktop, the way Endless OS and Fedora do: a new
  // visitor should see what they would get before they read about it.
  // The shot is the GNOME desktop as it ships on Bonito, from the same
  // CI screenshot release the variant pages use. If it ever fails to
  // load, the figure hides itself — a broken image in the hero would be
  // worse than no image.
  const [shotGone, setShotGone] = useState(false);
  return (
    <header className={styles.hero}>
      <div className={clsx('container', styles.heroInner)}>
        <div className={styles.heroGrid}>
          <div className={styles.heroText}>
            <Heading as="h1" className={styles.heroTitle}>
              <span className={styles.grad}>Linux</span> that doesn&apos;t have to
              become your lifestyle.
            </Heading>
            <p className={styles.heroLede}>
              TunaOS is a complete desktop for an ordinary computer. Most installs
              take 45 to 90 minutes. It keeps itself up to date, and it comes with
              the apps most people open every day. One image leads the pack, and
              it is the download we recommend below.
            </p>
            <div className={styles.btnGroup}>
              <Link className={clsx('button', styles.btnPrimary)} to="#start">
                Start with the recommended download
              </Link>
              <Link className={clsx('button', styles.btnGhost)} to="#windows">
                Coming from Windows?
              </Link>
            </div>
          </div>
          {!shotGone && (
            <figure className={styles.heroShot}>
              <ShotImg
                path="bonito-gnome-latest.png"
                alt="The TunaOS desktop: the GNOME desktop as it ships on Bonito, with the app grid open"
                onError={() => setShotGone(true)}
              />
              <figcaption className={styles.heroShotCaption}>
                The GNOME desktop, as it ships on Bonito — a screenshot from our
                own test runs, not a mock-up.
              </figcaption>
            </figure>
          )}
        </div>
      </div>
    </header>
  );
}

/**
 * The one download a first-time visitor is asked to make. The choice is the
 * owner's (James, 2026-12-02): recommend the BuildStream flagship, Dakota —
 * Bluefin built from source on GNOME OS — over the bootc images the test
 * grid covers. Dakota has no cell in src/data/experience.ts, so this card
 * claims no installer proof for it and says so on the page; the grid below
 * remains the evidence for the bootc images. The download page recommends
 * Bonito with the Tuna desktop, because Dakota is a direct ISO download and
 * not a choice in Escape Hatch. That page says so and links to Dakota.
 */
function RecommendedBand(): ReactNode {
  return (
    <section className={styles.section}>
      <div className="container">
        <SectionHead
          id="start"
          title="The download we recommend"
          sub="The flagship image, built from source. Everything else on this page is optional."
        />
        <div className={styles.recCard}>
          <Heading as="h3" className={styles.recName}>
            Dakota
          </Heading>
          <p className={styles.recBase}>
            GNOME · built from source with BuildStream on freedesktop-sdk and GNOME OS
          </p>
          <p className={styles.recText}>
            Dakota is the flagship: the Bluefin desktop rebuilt from source, with the
            latest GNOME and the same system libraries Flatpak apps are built against.
            Its stable stream is promoted weekly, Secure Boot is supported, and every
            build is reproducible — same inputs, same image, every time.
          </p>
          <p className={styles.recCaveat}>
            Stated plainly: Dakota is a Project Bluefin image, and it is not part of
            the installer test grid below. That grid tests our own TunaOS images, so
            Dakota has no cell in it. Bluefin promotes a new stable build of Dakota
            every week. We recommend it as the flagship, not as a grid-proven install.
          </p>
          <div className={styles.btnGroup}>
            <a
              className={clsx('button', styles.btnPrimary)}
              href="https://projectbluefin.dev/dakota-live-latest.iso">
              Download the Dakota ISO
            </a>
            <Link className={clsx('button', styles.btnGhost)} to="/dakota">
              About Dakota
            </Link>
          </div>
          <p className={styles.recText}>
            An ISO is a complete copy of the installer in a single file.
          </p>
          <p className={styles.recText}>
            <strong>What to do next:</strong> download the ISO, then{' '}
            <Link to="/docs/install-guide/write-usb-stick">put it on a USB stick</Link>{' '}
            and <Link to="/docs/install-guide/start-from-usb">start your computer from
            the stick</Link>. The install guide walks through both steps with pictures.
          </p>
          <p className={styles.recNote}>
            This download is the ISO file itself. It is the only file you need from
            this page: Escape Hatch is a separate route, and it downloads a TunaOS
            image itself, so it does not use this file. Prefer one of the bootc
            images? <Link to="#one-experience">See what is proven</Link> before you
            choose.
          </p>
        </div>
      </div>
    </section>
  );
}

/**
 * The switcher reassurance bands, borrowed from the Apple/Microsoft
 * pattern (benchmark notes, 2026-12-04): before asking a newcomer to
 * decide anything, answer the two fears every switcher brings — "do my
 * things come with me?" and "will it even run on my computer?". Every
 * claim here restates a fact already published on this site: the
 * keep-Windows file behaviour from the Windows band above, Lifafa's
 * account support from src/data/projects.ts, the apps in every image
 * from docs/faq.md, and the guide's own opening checks from
 * docs/install-guide/index.mdx. Nothing new is claimed.
 */
function YourStuffBand(): ReactNode {
  const cards: Array<{icon: IconName; name: string; desc: string}> = [
    {
      icon: 'folder',
      name: 'Your files and photos',
      desc: 'Keep Windows, and they stay exactly where they are: TunaOS lives in one file of its own, next to them, and does not move or change them. Replace Windows, and you copy them to another drive or the cloud first — the backup is step one, before anything is erased.',
    },
    {
      icon: 'message-circle',
      name: 'Your email',
      desc: 'The mail app, Lifafa, works with the account you already have: Gmail, Outlook, or any ordinary IMAP, POP3 or JMAP account. Encrypted services like Tuta and Proton Mail work as real accounts too, not through a workaround.',
    },
    {
      icon: 'grid',
      name: 'Your everyday apps',
      desc: 'Every TunaOS image includes Firefox for the web, and Letters, Tables and Decks for documents, spreadsheets and slides. Bazaar, the app store, covers the rest, and Flatpak is set up and ready from the first start.',
    },
  ];
  return (
    <section className={styles.section}>
      <div className="container">
        <SectionHead
          id="your-stuff"
          title="Your files, photos and email come with you"
          sub="Switching should not mean starting over. The things you open every day have a home here from the first start."
        />
        <div className={styles.stepGrid}>
          {cards.map((c) => (
            <div key={c.name} className={styles.stepCard}>
              <div className={styles.cardTop}>
                <span className={styles.cardIcon}>
                  <Icon name={c.icon} size={22} />
                </span>
              </div>
              <Heading as="h3" className={styles.cardName}>
                {c.name}
              </Heading>
              <p className={styles.cardBlurb}>{c.desc}</p>
            </div>
          ))}
        </div>
        <div className={styles.bandFooter}>
          <Link className={clsx('button', styles.btnGhost)} to="/projects">
            See the apps
          </Link>
        </div>
      </div>
    </section>
  );
}

// Tint note. The Windows band keeps its tint in its new slot under the
// recommended download. This band takes the tint YourStuffBand had.
// YourStuffBand goes plain. The tints still take turns down the page.
function FitsBand(): ReactNode {
  const checks: Array<{icon: IconName; name: string; desc: string}> = [
    {
      icon: 'monitor',
      name: 'A computer from the last ten years',
      desc: 'TunaOS needs UEFI, the start-up system almost every computer from the last ten years already uses. It does not run on a computer with only the old BIOS.',
    },
    {
      icon: 'hard-drive',
      name: 'Room on the drive',
      desc: 'At least 20 GB free on the drive. 50 GB or more is better, so your files and apps have room to grow.',
    },
    {
      icon: 'disc',
      name: 'A USB stick, for one path only',
      desc: 'The USB path needs a stick of 32 GB or more, and TunaOS replaces what is on it. The keep-Windows path needs no stick at all.',
    },
  ];
  return (
    <section className={clsx(styles.section, styles.sectionTint)}>
      <div className="container">
        <SectionHead
          id="will-it-run"
          title="Will it run on your computer?"
          sub="Three checks — the same ones the install guide starts with. Most computers pass all three, and you can try TunaOS from the USB stick before you install: nothing on the drive changes until you press the final Install button."
        />
        <div className={styles.stepGrid}>
          {checks.map((c) => (
            <div key={c.name} className={styles.stepCard}>
              <div className={styles.cardTop}>
                <span className={styles.cardIcon}>
                  <Icon name={c.icon} size={22} />
                </span>
              </div>
              <Heading as="h3" className={styles.cardName}>
                {c.name}
              </Heading>
              <p className={styles.cardBlurb}>{c.desc}</p>
            </div>
          ))}
        </div>
        <p className={styles.winNote}>
          Not yet, stated plainly: TunaOS does not run on Apple Silicon Macs, and
          it does not support laptops with a Snapdragon X Elite chip. The guide
          starts with the full checklist, so you can check before you download
          anything.
        </p>
        <div className={styles.bandFooter}>
          <Link className={clsx('button', styles.btnPrimary)} to="/docs/install-guide">
            Check the full list in the guide
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * The Windows journey, decision-first. A Windows visitor's real first
 * question is "do I keep Windows or replace it?", and the site used to
 * answer it three different ways: this band pushed the keep path, the
 * install guide assumed replace, and the page that explains the choice
 * sat at position 12 in the guide's sidebar. So the band now asks the
 * question and gives each answer its own numbered path: one action per
 * step, the BitLocker check first instead of as a footnote, and the
 * undo stated on the card, not below it.
 */
/**
 * The desktop chooser (owner decisions, James, 2026-12-02). Seven desktops,
 * one friendly line each, no screenshots on this page — every card links to
 * the desktop's own upstream site for pictures, so the site stays light and
 * upstream stays the authority on its own look. The recommended images are
 * the BuildStream ones where they exist (GNOME is Dakota, Tuna is Ohio, KDE
 * Plasma is Tromsø, XFCE is Brussels, COSMIC is cosmic-build-meta from the
 * Razorfin team, James, 2026-12-22); where there is no public BuildStream
 * image, the card names a proven bootc image as the interim and says a
 * BuildStream one is in the works — handover issues track each swap. niri is
 * shown greyed out: its install passes but the
 * desktop does not come up properly yet (tunaOS#5211, high priority), so
 * it gets no download until a build passes. The guides repeat these choices:
 * scripts/__tests__/recommended-images.test.mjs checks that they agree.
 */
type DesktopChoice = {
  name: string;
  blurb: string;
  image: string;
  get?: {label: string; href: string; external?: boolean};
  gaming?: {name: string; href: string};
  looks: {href: string; external?: boolean};
  disabled?: boolean;
};

const DESKTOPS: DesktopChoice[] = [
  {
    name: 'Tuna',
    blurb: 'Our own desktop, and the one we test the most.',
    image: 'You get: Ohio, built from source with BuildStream. It is an alpha. Bonito is the regular image with Tuna.',
    get: {label: 'Get Tuna on Ohio (alpha)', href: '/download#ohio'},
    looks: {href: '/tuna-desktop'},
  },
  {
    name: 'GNOME',
    blurb: 'Simple and focused. Big, friendly windows that stay out of your way.',
    image: 'You get: Dakota, the flagship — the download we recommend above.',
    get: {
      label: 'Download the Dakota ISO',
      href: 'https://projectbluefin.dev/dakota-live-latest.iso',
      external: true,
    },
    looks: {href: 'https://www.gnome.org/', external: true},
  },
  {
    name: 'KDE Plasma',
    blurb: "The most familiar if you're coming from Windows: a start menu, a taskbar, and lots you can tweak.",
    image: 'You get: Tromsø, built from source with BuildStream. It is an alpha. Bonito is the regular image with KDE.',
    get: {label: 'Get KDE on Tromsø (alpha)', href: '/download#tromso'},
    looks: {href: 'https://kde.org/plasma-desktop/', external: true},
  },
  {
    name: 'COSMIC',
    blurb: 'Windows snap into tidy tiles on their own, if you like things organized.',
    image: 'You get: cosmic-build-meta, built from source with BuildStream by the Razorfin team. It is an alpha and unproven.',
    get: {label: 'Get COSMIC (alpha)', href: '/download#cosmic'},
    gaming: {name: 'Razorfin', href: 'https://razorfin.org'},
    looks: {href: 'https://system76.com/cosmic/', external: true},
  },
  {
    name: 'XFCE',
    blurb: 'Light and quick, with a classic menu and panels. A good pick for an older computer.',
    image: 'You get: Brussels, built from source with BuildStream. It is an alpha. Bonito is the regular image with XFCE.',
    get: {label: 'Get XFCE on Brussels (alpha)', href: '/download#brussels'},
    looks: {href: 'https://www.xfce.org/', external: true},
  },
  {
    name: 'Pantheon',
    blurb: 'A bit like a Mac, and minimal on purpose: a dock, a top bar, and few settings.',
    image: 'You get: Marlin for now. A BuildStream Pantheon is in the works.',
    get: {label: 'Get Pantheon on Marlin', href: '/variants#marlin'},
    looks: {href: 'https://elementary.io/', external: true},
  },
  {
    name: 'niri',
    blurb: 'Something different: your windows sit on an endless scrolling strip, side by side.',
    image: 'Not ready yet: the install works, but the desktop does not come up properly. We are fixing it.',
    looks: {href: 'https://github.com/YaLTeR/niri', external: true},
    disabled: true,
  },
];

function DesktopBand(): ReactNode {
  return (
    <section className={styles.section}>
      <div className="container">
        <SectionHead
          id="desktops"
          title="Or choose your desktop"
          sub="Underneath, every one of these is the same TunaOS — same installer, same updates. The desktop is just the look and feel. Pick the one that sounds like you. No pictures here on purpose: each card links to the desktop's own site, which shows it best."
        />
        <div className={styles.stepGrid}>
          {DESKTOPS.map((d) => (
            <div
              key={d.name}
              className={clsx(styles.stepCard, d.disabled && styles.cardDisabled)}>
              <Heading as="h3" className={styles.cardName}>
                {d.name}
              </Heading>
              <p className={styles.cardBlurb}>{d.blurb}</p>
              <p className={styles.cardMeta}>{d.image}</p>
              {d.gaming && (
                <p className={styles.cardMeta}>
                  For gaming, take <a href={d.gaming.href}>{d.gaming.name}</a>.
                </p>
              )}
              <div className={styles.cardActions}>
                {d.get &&
                  (d.get.external && !d.get.href.endsWith('.iso') ? (
                    <a
                      className={clsx('button', styles.btnPrimary, styles.cardCta)}
                      href={d.get.href}
                      target="_blank"
                      rel="noopener noreferrer">
                      {d.get.label}
                    </a>
                  ) : d.get.external ? (
                    <a className={clsx('button', styles.btnPrimary, styles.cardCta)} href={d.get.href}>
                      {d.get.label}
                    </a>
                  ) : (
                    <Link className={clsx('button', styles.btnPrimary, styles.cardCta)} to={d.get.href}>
                      {d.get.label}
                    </Link>
                  ))}
                <p className={styles.cardLinks}>
                  {d.looks.external ? (
                    <a href={d.looks.href} target="_blank" rel="noopener noreferrer">
                      See what it looks like
                    </a>
                  ) : (
                    <Link to={d.looks.href}>See what it looks like</Link>
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// The migrate-from-Windows route is a headline route, not a mid-page
// band (James, 2026-12-04). This band sits directly under the recommended
// download. Its closing button is the large primary into /from-windows.
// The pitch is the move itself. Escape Hatch does the moving in its Move
// this computer mode. The keep-or-replace question stays first. The
// BitLocker check stays first on the keep path. The undo is stated.
function WindowsBand(): ReactNode {
  return (
    <section className={clsx(styles.section, styles.sectionTint)}>
      <div className="container">
        <SectionHead
          id="windows"
          title="Coming from Windows? Move this computer to TunaOS"
          sub="This is the move route. Escape Hatch does the moving in its Move this computer mode. One question picks your path. Do you keep Windows on this computer, or replace it? Keep Windows, and your files stay where they are. Replace it, and you copy your files somewhere safe first. On the keep path, you can take TunaOS off again in Windows Settings, like any other app."
        />
        <div className={styles.winPathGrid}>
          <div className={styles.stepCard}>
            <div className={styles.cardTop}>
              <span className={styles.cardIcon}>
                <Icon name="window" size={22} />
              </span>
              <span className={styles.pathTag}>Keep Windows</span>
            </div>
            <Heading as="h3" className={styles.cardName}>
              Install next to Windows, with no USB stick
            </Heading>
            <ol className={styles.pathSteps}>
              <li>
                <strong>Check BitLocker first.</strong> Search the Start menu for
                &quot;Manage BitLocker&quot;. If it is on for drive C:, this path stops
                here. You can{' '}
                <a
                  href="https://support.microsoft.com/en-us/windows/find-your-bitlocker-recovery-key-6b71ad27-0b89-ea08-f143-056f5ab347d6"
                  target="_blank"
                  rel="noopener noreferrer">
                  find your BitLocker recovery key
                </a>{' '}
                on Microsoft&apos;s site and turn BitLocker off, or use the USB path
                below instead.
              </li>
              <li>
                <strong>Download and open the installer.</strong> It is not signed yet,
                so if Windows says it protected your PC, choose More info, then Run
                anyway. Choose Yes when it asks for administrator rights.
              </li>
              <li>
                <strong>Choose an image and a password.</strong> That is the whole
                form. Restart when the installer asks you to.
              </li>
              <li>
                <strong>Pick a system at each start.</strong> TunaOS or Windows.
                Windows is still there, unchanged, whenever you want it.
              </li>
            </ol>
            <p className={styles.cardBlurb}>
              <strong>Your photos and files stay where they are.</strong> TunaOS
              lives in one file of its own, next to your Windows files. It does not
              move them, and it does not change them.
            </p>
            <p className={styles.cardBlurb}>
              Changed your mind later? Uninstall it in Windows Settings, under Apps,
              like any other app.
            </p>
            <div className={styles.bandFooter}>
              <a className={clsx('button', styles.btnPrimary)} href={WINDOWS_INSTALLER_URL}>
                Download for Windows
              </a>{' '}
              <Link className={clsx('button', styles.btnGhostSmall)} to="/from-windows">
                How keeping Windows works
              </Link>
            </div>
          </div>
          <div className={styles.stepCard}>
            <div className={styles.cardTop}>
              <span className={styles.cardIcon}>
                <Icon name="disc" size={22} />
              </span>
              <span className={styles.pathTag}>Replace Windows</span>
            </div>
            <Heading as="h3" className={styles.cardName}>
              Install from a USB stick and erase Windows
            </Heading>
            <ol className={styles.pathSteps}>
              <li>
                <strong>Back up first.</strong> This path erases the whole drive,
                Windows included. Copy your files to another drive or the cloud, and
                open a few copies to check they work.
              </li>
              <li>
                <strong>Make the stick.</strong> Our Escape Hatch app puts TunaOS on
                a USB stick of 32 GB or more.
              </li>
              <li>
                <strong>Try it before you install.</strong> Start the computer from
                the stick and use TunaOS. Nothing on the drive changes until you
                press the final Install button.
              </li>
              <li>
                <strong>Install, guided.</strong> Seven short steps with pictures,
                written for people who have never installed a system. The whole path
                takes 45 to 90 minutes, most of it waiting.
              </li>
            </ol>
            <p className={styles.cardBlurb}>
              This is the path our install guide covers end to end, and the one to
              take if BitLocker blocks the other path.
            </p>
            <div className={styles.bandFooter}>
              <Link className={clsx('button', styles.btnPrimary)} to="/docs/install-guide">
                Follow the step-by-step guide
              </Link>{' '}
              <Link className={clsx('button', styles.btnGhost)} to="/download">
                All the ways to install
              </Link>
            </div>
          </div>
        </div>
        <p className={styles.winNote}>
          Stated plainly: the keep-Windows app (Escape Hatch) is an unsigned alpha. The
          project has tested it in virtual machines, not yet on real hardware. If
          you are new to this, the USB path is the safer choice until the app is
          signed. Whichever path you take, the backup comes first.
        </p>
        <div className={styles.bandFooter}>
          <Link className={clsx('button', styles.btnPrimary)} to="/from-windows">
            See the full move from Windows
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * A short FAQ at the end of the funnel, the way the Apple and Microsoft
 * pages close (benchmark notes, 2026-12-04). Every answer restates a
 * fact already published on this site or in docs/faq.md; the full FAQ
 * stays the authority and this band links to it.
 */
function FaqBand(): ReactNode {
  const faqs: Array<{q: string; a: string}> = [
    {
      q: 'Is TunaOS free?',
      a: 'Yes. TunaOS is open source, under the Apache 2.0 licence, and the downloads cost nothing.',
    },
    {
      q: 'How long does the install take?',
      a: 'Most installs take 45 to 90 minutes, and most of that is waiting. The guide gives a time for each step.',
    },
    {
      q: 'Can I keep Windows?',
      a: 'Yes. One path installs TunaOS next to Windows, with no USB stick, and Windows stays on the menu at each start. The other path replaces Windows. The Windows section above walks through both.',
    },
    {
      q: 'What if I change my mind?',
      a: 'On the keep-Windows path, uninstall TunaOS in Windows Settings, under Apps, like any other app. And after any update, you can roll back to the system you had before it.',
    },
    {
      q: 'Will my computer run it?',
      a: 'Probably, if it is from the last ten years: the three checks above are the whole test. Apple Silicon Macs and Snapdragon X Elite laptops are not supported yet.',
    },
  ];
  return (
    <section className={styles.section}>
      <div className="container">
        <SectionHead
          id="faq"
          title="Questions people ask first"
          sub="Short answers, in plain words. The full FAQ covers the rest, including the technical questions."
        />
        <div className={styles.faqGrid}>
          {faqs.map((f) => (
            <div key={f.q} className={styles.faqItem}>
              <Heading as="h3" className={styles.faqQ}>
                {f.q}
              </Heading>
              <p className={styles.cardBlurb}>{f.a}</p>
            </div>
          ))}
        </div>
        <div className={styles.bandFooter}>
          <Link className={clsx('button', styles.btnGhost)} to="/docs/faq">
            Read the full FAQ
          </Link>
        </div>
      </div>
    </section>
  );
}

function FinalCta(): ReactNode {
  return (
    <section className={styles.ctaBand}>
      <div className={clsx('container', styles.ctaInner)}>
        <Heading as="h2" className={styles.ctaTitle}>
          Install TunaOS
        </Heading>
        <p className={styles.ctaText}>
          Make a USB installer, try it from Windows, or switch from another Linux system.
        </p>
        <div className={styles.btnGroup}>
          <Link className={clsx('button', styles.btnPrimary)} to="/download">
            Install TunaOS
          </Link>
          <Link className={clsx('button', styles.btnGhost)} to="/docs/install-guide">
            First time? Follow the step-by-step guide
          </Link>
        </div>
      </div>
    </section>
  );
}

function PromiseBand(): ReactNode {
  const tunaProven = ROWS.filter((r) => r.cells.tuna?.state === 'proven').length;
  const promise: Array<{icon: IconName; name: string; desc: string; limit: string}> = [
    {
      icon: 'monitor',
      name: 'The same desktop',
      desc: 'The Tuna flavor is a TunaOS-branded GNOME. Each variant has one in the build matrix. GNOME, KDE, COSMIC, XFCE, niri and Pantheon come where the base has the packages.',
      limit: `Tuna passes the install test on ${tunaProven} bases. The other bases are not proven yet.`,
    },
    {
      icon: 'disc',
      name: 'The same installer',
      desc: 'One installer does the disk work for every desktop. Each desktop has its own screens on top. One download boots as a CD and as a USB stick.',
      limit: 'We build and test the installer. The ISO you download today may still use the older installer.',
    },
    {
      icon: 'layers',
      name: 'The same updates',
      desc: 'Every image is a bootc image: the whole system is one image. An update swaps in a new image. The old one stays, and you can roll back.',
      limit: 'Stage 7 of the test switches and rolls back. Brussels has only one image, so it cannot run this stage.',
    },
    {
      icon: 'shield',
      name: 'The same first boot',
      desc: 'The disk is encrypted by default. A TPM unlocks it, and a recovery key unlocks it without the TPM. The language and keyboard you chose carry over.',
      limit: 'The no-TPM path is proven on fewer cells than the TPM path.',
    },
    {
      icon: 'users',
      name: 'The same accessibility',
      desc: 'Each image should ship a screen reader, and the installer should carry the setting to the installed system.',
      limit: 'Proven on COSMIC. Not confirmed on every desktop.',
    },
  ];

  return (
    <section className={styles.section}>
      <div className="container">
        <SectionHead
          title="One experience, whichever base you pick"
          sub="The same desktop, installer, update model and first boot on every base. Each card says what is proven today, and what is not."
        />
        <div className={styles.promiseGrid}>
          {promise.map((p) => (
            <div key={p.name} className={styles.promiseCard}>
              <div className={styles.cardTop}>
                <span className={styles.cardIcon}>
                  <Icon name={p.icon} size={22} />
                </span>
              </div>
              <Heading as="h3" className={styles.cardName}>
                {p.name}
              </Heading>
              <p className={styles.cardBlurb}>{p.desc}</p>
              <p className={styles.promiseLimit}>{p.limit}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function GridBand(): ReactNode {
  const counts = countStates();
  return (
    <section className={clsx(styles.section, styles.sectionGlow)}>
      <div className="container">
        <SectionHead
          id="one-experience"
          title="One experience, many bases"
          sub={`We test the same install on each base and desktop. ${counts.proven} cells are proven so far. Most are not. The grid shows which. New here? You do not need the grid: take the recommended download above, or choose your desktop.`}
        />
        <OneExperience compact />
      </div>
    </section>
  );
}

function HowWeCheckBand(): ReactNode {
  return (
    <section className={clsx(styles.section, styles.sectionTint)}>
      <div className="container">
        <SectionHead
          id="how-we-check"
          title="How we check it"
          sub="A desktop counts as done when a real install passes seven stages. It must pass from a USB stick and from a CD. Someone reads the pictures."
        />
        <div className={styles.checkGrid}>
          <ol className={styles.stageList}>
            {STAGES.map((s) => (
              <li key={s.n} className={styles.stageItem}>
                <span className={styles.stageNo}>{s.n}</span>
                <span>
                  <strong>{s.name}.</strong> {s.text}
                </span>
              </li>
            ))}
          </ol>
          <div className={styles.limits}>
            <Heading as="h3" className={styles.cardName}>
              What this does not show
            </Heading>
            <ul>
              <li>The runs use virtual machines. Real hardware is not covered.</li>
              <li>An AI agent reads the pictures. A person does not read each one.</li>
              <li>
                Most passing runs use a test branch. It holds main and the fishermand pin of tunaOS#5135, which is
                still open.
              </li>
              <li>Several desktop screens come from unmerged installer commits, built in CI for the test.</li>
              <li>The nightly run is off. The release gate asks for 14 green nights.</li>
            </ul>
            <div className={styles.btnGroup}>
              <Link className={clsx('button', styles.btnPrimary)} to="/docs/validation">
                Read the standard and the status
              </Link>
              <Link className={clsx('button', styles.btnGhost)} to="/docs/faq#is-it-really-the-same-on-every-distro">
                Is it really the same?
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();

  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;
    const navbar = document.querySelector('.navbar');

    const update = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY <= 0) {
        navbar?.classList.remove('navbar--hidden');
        navbar?.classList.add('navbar--visible');
      } else if (currentScrollY > lastScrollY) {
        navbar?.classList.add('navbar--hidden');
        navbar?.classList.remove('navbar--visible');
      } else {
        navbar?.classList.remove('navbar--hidden');
        navbar?.classList.add('navbar--visible');
      }
      lastScrollY = currentScrollY;
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <Layout
      title={`${siteConfig.title} — a complete, friendly Linux desktop`}
      description="A complete Linux desktop that installs in 45 to 90 minutes and keeps itself up to date: one recommended download, a Windows installer that needs no USB stick, and the test evidence to check both.">
      <Hero />
      <Backdrop />
      <main>
        <RecommendedBand />
        <WindowsBand />
        <YourStuffBand />
        <FitsBand />
        <DesktopBand />
        <PromiseBand />
        <GridBand />
        <HowWeCheckBand />
        <FaqBand />
        <FinalCta />
      </main>
    </Layout>
  );
}