import {useEffect} from 'react';
import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import VariantCarousel from '@site/src/components/VariantCarousel';
import ProjectCarousel from '@site/src/components/ProjectCarousel';
import HomepageFeatures from '@site/src/components/HomepageFeatures';
import OneExperience from '@site/src/components/OneExperience';
import Wordmark from '@site/src/components/Wordmark';
import {AS_OF, ROWS, STAGES, countStates, runUrl} from '@site/src/data/experience';
import {WOOTC_INSTALLER_SIZE, WOOTC_INSTALLER_URL} from '@site/src/data/wootc';
import Icon, {type IconName} from '@site/src/components/Icon';
import WallOfFame from '@site/src/components/WallOfFame';
import Heading from '@theme/Heading';

import {MAIN_VARIANTS} from '@site/src/data/variants';

import styles from './index.module.css';

const FEATURED_PROJECTS: Array<{
  name: string;
  desc: string;
  to: string;
  icon: IconName;
  mark?: string;
}> = [
  {name: 'wootc', desc: 'Linux from inside Windows', to: '/wootc', icon: 'window'},
  {name: 'TunaOS', desc: 'Desktop images', to: '/tunaos', icon: 'fish'},
  {name: 'Tacklebox', desc: 'ISO and USB builder', to: '/tacklebox', icon: 'wrench'},
  {
    name: 'Athens',
    desc: 'Pantheon · experimental BuildStream image',
    to: '/athens',
    icon: 'monitor',
    mark: '/img/buildstream/athens/athens-logo.svg',
  },
  {
    name: 'Tromsø',
    desc: 'KDE Plasma · BuildStream image',
    to: '/tromso',
    icon: 'layers',
    mark: '/img/buildstream/tromso/tromso-logo.svg',
  },
  {
    name: 'Brussels',
    desc: 'Xfce Wayland · BuildStream image',
    to: '/brussels',
    icon: 'monitor',
    mark: '/img/buildstream/brussels/brussels-logo.svg',
  },
  {name: 'Tavern', desc: 'Homebrew front end', to: '/tavern', icon: 'package'},
  {name: 'bluefin-cli', desc: 'Shell setup', to: '/bluefin-cli', icon: 'terminal'},
  {name: 'COPR Builds', desc: 'RPM builder', to: '/copr', icon: 'box'},
  {name: 'Corral', desc: 'VM and container manager', to: '/corral', icon: 'cpu'},
  {name: 'Dakota', desc: 'Bluefin GNOME OS', to: '/dakota', icon: 'shield'},
];

type SectionHeadProps = {
  title: string;
  sub?: string;
  eyebrow?: string;
  // On the heading, not the section: Docusaurus checks anchors on Heading ids.
  id?: string;
};

function SectionHead({title, sub, eyebrow, id}: SectionHeadProps): ReactNode {
  return (
    <div className={styles.sectionHead}>
      {eyebrow && <span className={styles.sectionEyebrow}>{eyebrow}</span>}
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
  return (
    <header className={styles.hero}>
      <div className={clsx('container', styles.heroInner)}>
        <div className={styles.heroGrid}>
          <div className={styles.heroText}>
            <Heading as="h1" className={styles.heroTitle}>
              <span className={styles.grad}>Linux</span> that does not make you become a
              Linux person.
            </Heading>
            <p className={styles.heroLede}>
              TunaOS is a complete desktop for an ordinary computer. It installs in
              minutes, keeps itself up to date, and comes with the apps most people
              open every day. One image leads the pack, and it is the download
              we recommend below.
              <br /><br />
              Underneath, TunaOS is an experiment: the same desktop, installer and
              update model on many Linux bases, built mostly by AI agents under human
              direction. We say what we proved, with a link to each run, and what we
              did not. <Link to="#one-experience">See the grid</Link>.
            </p>
            <div className={styles.btnGroup}>
              <Link className={clsx('button', styles.btnPrimary)} to="#start">
                Start with the recommended download
              </Link>
              <Link className={clsx('button', styles.btnGhost)} to="#windows">
                Coming from Windows?
              </Link>
              <Link className={clsx('button', styles.btnGhost)} to="/download">
                All the ways to install
              </Link>
            </div>
            <p className={styles.heroContribute}>
              No time to write code?{' '}
              <a href="https://hub.tunaos.org/#contribute">Lend your AI CLI</a> through Hive.
              Tasks rotate between School (OS and builds) and Reef (apps), using your provider&apos;s
              subscription quota or API billing. <Link to="#contributors">Meet our contributors</Link>.
            </p>
          </div>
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
 * remains the evidence for the bootc images. Note the tension this leaves:
 * src/data/variants.ts flags Albacore `recommended`, and the download page
 * recommends a Yellowfin image that has no installer run at all. Those are
 * James's to align; this card follows his call.
 */
function RecommendedBand(): ReactNode {
  return (
    <section className={styles.section}>
      <div className="container">
        <SectionHead
          id="start"
          eyebrow="Start here"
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
            the installer test grid below — that grid covers the TunaOS bootc images.
            We recommend it as the flagship, not as a grid-proven install.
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
          <p className={styles.recNote}>
            Prefer one of the bootc images? <Link to="#one-experience">See what is proven</Link>{' '}
            before you choose.
          </p>
        </div>
      </div>
    </section>
  );
}

/**
 * The Windows journey, decision-first. A Windows visitor's real first
 * question is "do I keep Windows or replace it?", and the site used to
 * answer it three different ways: this band pushed wootc (keep), the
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
 * the BuildStream ones where they exist (GNOME is Dakota); where no
 * BuildStream image is ready, the card names a proven bootc image as the
 * interim and says a BuildStream one is in the works — handover issues
 * track each swap. COSMIC points at Razorfin, a community project James
 * chose to recommend. niri is shown greyed out: its install passes but the
 * desktop does not come up properly yet (tunaOS#5211, high priority), so
 * it gets no download until a build passes.
 */
type DesktopChoice = {
  name: string;
  blurb: string;
  image: string;
  get?: {label: string; href: string; external?: boolean};
  looks: {href: string; external?: boolean};
  disabled?: boolean;
};

const DESKTOPS: DesktopChoice[] = [
  {
    name: 'Tuna',
    blurb: 'Our own desktop. Clean and calm, designed by us — and the one we test the most.',
    image: 'You get: Bonito, our most tested image.',
    get: {label: 'Get it on the download page', href: '/download'},
    looks: {href: '/bonito'},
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
    image: 'You get: Bonito for now. A BuildStream KDE is in the works.',
    get: {label: 'Get it on the download page', href: '/download'},
    looks: {href: 'https://kde.org/plasma-desktop/', external: true},
  },
  {
    name: 'COSMIC',
    blurb: 'New and modern. Windows snap into tidy tiles on their own, if you like things organized.',
    image: 'You get: Razorfin, a community project we recommend.',
    get: {label: 'Get Razorfin', href: 'https://razorfin.org', external: true},
    looks: {href: 'https://system76.com/cosmic/', external: true},
  },
  {
    name: 'XFCE',
    blurb: 'Light and quick, with a classic menu and panels. A good pick for an older computer.',
    image: 'You get: Bonito for now. A BuildStream XFCE is in the works.',
    get: {label: 'Get it on the download page', href: '/download'},
    looks: {href: 'https://www.xfce.org/', external: true},
  },
  {
    name: 'Pantheon',
    blurb: 'Elegant and minimal, a bit like a Mac. Simple on purpose.',
    image: 'You get: Gurnard for now. A BuildStream Pantheon is in the works.',
    get: {label: 'Get it on the download page', href: '/download'},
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
          eyebrow="Desktops"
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
              <p className={styles.cardLinks}>
                {d.get &&
                  (d.get.external ? (
                    <a href={d.get.href} target="_blank" rel="noopener noreferrer">
                      {d.get.label}
                    </a>
                  ) : (
                    <Link to={d.get.href}>{d.get.label}</Link>
                  ))}
                {d.get && ' · '}
                {d.looks.external ? (
                  <a href={d.looks.href} target="_blank" rel="noopener noreferrer">
                    See what it looks like
                  </a>
                ) : (
                  <Link to={d.looks.href}>See what it looks like</Link>
                )}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function WindowsBand(): ReactNode {
  return (
    <section className={clsx(styles.section, styles.sectionTint)}>
      <div className="container">
        <SectionHead
          id="windows"
          eyebrow="From Windows"
          title="Coming from Windows? Start with one question"
          sub="Do you want to keep Windows on this computer, or replace it? That one answer picks your path. Both paths start the same way: copy your important files somewhere safe first."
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
              Install next to Windows — no USB stick
            </Heading>
            <ol className={styles.pathSteps}>
              <li>
                <strong>Check BitLocker first.</strong> Search the Start menu for
                &quot;Manage BitLocker&quot;. If it is on for drive C:, this path stops
                here — use the USB path instead.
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
              Changed your mind later? Uninstall it in Windows Settings, under Apps,
              like any other app.
            </p>
            <div className={styles.bandFooter}>
              <a className={clsx('button', styles.btnPrimary)} href={WOOTC_INSTALLER_URL}>
                Download for Windows ({WOOTC_INSTALLER_SIZE})
              </a>{' '}
              <Link className={clsx('button', styles.btnGhostSmall)} to="/wootc">
                How wootc works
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
              Install from a USB stick — Windows goes away
            </Heading>
            <ol className={styles.pathSteps}>
              <li>
                <strong>Back up first.</strong> This path erases the whole drive,
                Windows included. Copy your files to another drive or the cloud, and
                open a few copies to check they work.
              </li>
              <li>
                <strong>Make the stick.</strong> Our Media Writer app puts TunaOS on
                a USB stick of 16 GB or more.
              </li>
              <li>
                <strong>Try it before you install.</strong> Start the computer from
                the stick and use TunaOS. Nothing on the drive changes until you
                press the final Install button.
              </li>
              <li>
                <strong>Install, guided.</strong> Seven short steps with pictures,
                written for people who have never installed a system. About an hour
                and a half, most of it waiting.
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
              <Link className={clsx('button', styles.btnGhostSmall)} to="/download">
                All the ways to install
              </Link>
            </div>
          </div>
        </div>
        <p className={styles.winNote}>
          Stated plainly: the keep-Windows app (wootc) is an alpha. The project has
          tested it in virtual machines, not yet on real hardware. The USB path is
          the tested one. Whichever path you take, the backup comes first.
        </p>
        <div className={styles.bandFooter}>
          <Link className={clsx('button', styles.btnGhostSmall)} to="/from-windows">
            Both paths in full, on one page
          </Link>
        </div>
      </div>
    </section>
  );
}

function VariantsBand(): ReactNode {
  return (
    <section className={styles.section}>
      <div className="container">
        <SectionHead
          eyebrow="Images"
          title="The four main images"
          sub="These are the images we ask people to choose between. The other bases are real and published; they are for people who came looking for them, and they live on the variants page."
        />
        <VariantCarousel variants={MAIN_VARIANTS} />
        <div className={styles.bandFooter}>
          <Link className={clsx('button', styles.btnGhostSmall)} to="/variants">
            All variants
          </Link>{' '}
          <Link className={clsx('button', styles.btnGhostSmall)} to="/docs/choosing-a-variant">
            Choosing a variant
          </Link>
        </div>
      </div>
    </section>
  );
}

function ProjectsBand(): ReactNode {
  return (
    <section className={styles.section}>
      <div className="container">
        <SectionHead
          eyebrow="Projects"
          title="The projects"
          sub="The installers, builders and desktops the org maintains, including the BuildStream images Athens, Tromsø and Brussels."
        />
        <ProjectCarousel projects={FEATURED_PROJECTS} />
        <div className={styles.bandFooter}>
          <Link className={clsx('button', styles.btnGhostSmall)} to="/projects">
            All projects
          </Link>
        </div>
      </div>
    </section>
  );
}

function InstallPathsBand(): ReactNode {
  const paths: Array<{
    icon: IconName;
    name: string;
    desc: string;
    cta: string;
    to: string;
    code?: string;
  }> = [
    {
      icon: 'disc',
      name: 'Make a USB installer',
      desc: 'Recommended. TunaOS Media Writer puts TunaOS on a USB stick (16 GB or larger). Start the computer from it and install. This replaces the system on the computer.',
      cta: 'Get Media Writer',
      to: '/download#usb',
    },
    {
      icon: 'shield',
      name: 'Try it from Windows, keep Windows',
      desc: 'wootc installs TunaOS next to Windows, with no USB stick and no change to your Windows partitions. You choose TunaOS or Windows at each start.',
      cta: 'Get wootc',
      to: '/download#windows',
    },
    {
      icon: 'layers',
      name: 'I already run Linux',
      desc: 'On Bluefin, Aurora, Fedora Atomic or another bootc system, switch to TunaOS and keep your files. ISO files and the in-browser ISO builder are here too.',
      cta: 'Switch, or get an ISO',
      to: '/download#linux',
      code: 'sudo bootc-migrate --target-image ghcr.io/tuna-os/yellowfin:gnome',
    },
  ];

  return (
    <section className={clsx(styles.section, styles.sectionGlow)}>
      <div className="container">
        <SectionHead
          eyebrow="Install"
          title="Ways to install"
          sub="Three ways onto TunaOS. The download page walks you through each one."
        />
        <div className={styles.pathGrid}>
          {paths.map((p, i) => (
            <Link
              key={p.name}
              to={p.to}
              className={clsx(styles.pathCard, i === 0 && styles.pathCardFeatured)}
            >
              <div className={styles.cardTop}>
                <span className={styles.cardIcon}>
                  <Icon name={p.icon} size={22} />
                </span>
                <span className={styles.cardIndex}>{String(i + 1).padStart(2, '0')}</span>
              </div>
              <Heading as="h3" className={styles.cardName}>
                {p.name}
              </Heading>
              <p className={styles.cardBlurb}>{p.desc}</p>
              {p.code && (
                <code className={styles.pathCode}>{p.code}</code>
              )}
              <span className={styles.cardLink}>
                {p.cta}
                <Icon name="arrow-right" size={14} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function HomepageFeaturesBand(): ReactNode {
  return (
    <section className={clsx(styles.section, styles.sectionTint)}>
      <div className={clsx('container', styles.split)}>
        <div className={styles.splitHead}>
          <SectionHead
            eyebrow="Overview"
            title="What TunaOS builds"
            sub="Images, apps, and the tooling in between."
          />
        </div>
        <HomepageFeatures />
      </div>
    </section>
  );
}

function PipelineBand(): ReactNode {
  const tools: Array<{
    icon: IconName;
    name: string;
    desc: string;
    to: string;
    external?: boolean;
  }> = [
    {
      icon: 'wrench',
      name: 'Tacklebox',
      desc: 'Turns bootc OCI images into multi-desktop, deduplicated live ISOs and installable disk images — one shared squashfs store instead of a separate ISO per desktop.',
      to: '/tacklebox',
    },
    {
      icon: 'cpu',
      name: 'Corral',
      desc: "Boots every published image in a real VM (QEMU locally, KubeVirt in CI) and checks it actually reaches a working desktop before promotion — TunaOS's boot gate.",
      to: '/corral',
    },
    {
      icon: 'package',
      name: 'tunaos-packages',
      desc: "TunaOS's package factory — builds, tests, signs, and publishes RPM and DEB repositories with GitHub Actions and Cloudflare R2 (the packages EL10 doesn't ship yet: GNOME 50, the XFCE Wayland stack).",
      to: 'https://github.com/tuna-os/tunaos-packages',
      external: true,
    },
  ];

  return (
    <section className={styles.section}>
      <div className="container">
        <SectionHead
          eyebrow="Pipeline"
          title="Build pipeline"
          sub="The tools that turn a Containerfile into media: image build, boot test in a VM, ISO and USB authoring, package repositories."
        />
        <div className={styles.flow}>
          {tools.map((t, i) => (
            <Link
              key={t.name}
              to={t.to}
              {...(t.external ? {target: '_blank', rel: 'noopener noreferrer'} : {})}
              className={styles.flowStep}
            >
              <div className={styles.cardTop}>
                <span className={styles.cardIcon}>
                  <Icon name={t.icon} size={22} />
                </span>
                <span className={styles.cardIndex}>{String(i + 1).padStart(2, '0')}</span>
              </div>
              <Heading as="h3" className={styles.cardName}>
                {t.name}
                {t.external && <span className={styles.externalMark}> ↗</span>}
              </Heading>
              <p className={styles.cardBlurb}>{t.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function AppsBand(): ReactNode {
  const apps: Array<{icon: IconName; name: string; desc: string; to: string}> = [
    {
      icon: 'grid',
      name: 'GNOME office suite',
      desc: 'Letters, Tables and Decks: a GTK4 word processor, spreadsheet and presentation app written in Rust. They read DOCX, XLSX, ODS and PPTX, and export PDF.',
      to: '/office',
    },
    {
      icon: 'code',
      name: 'Blueshell and Ghostty',
      desc: 'Blueshell is a container-native terminal for GNOME built on the Ghostty engine with a Ptyxis-style interface. Upstream Ghostty is republished here unmodified and rebuilt weekly.',
      to: '/blueshell',
    },
    {
      icon: 'box',
      name: 'Mariner and Tavern',
      desc: 'Mariner is a GNOME Files alternative with typeahead, dual-pane and Quick Look. Tavern is a GTK4 front end for Homebrew on Linux.',
      to: '/tavern',
    },
    {
      icon: 'package',
      name: 'Flatpaks',
      desc: 'One remote-add makes every app above installable on any distribution that runs Flatpak. The index is rebuilt on a schedule and served from this site.',
      to: '/flatpak',
    },
  ];

  return (
    <section className={clsx(styles.section, styles.sectionTint)}>
      <div className="container">
        <SectionHead
          eyebrow="Apps"
          title="Applications"
          sub="GTK4 apps built in the org and published as Flatpaks. They install on any distribution that runs Flatpak, not only on TunaOS images."
        />
        <div className={styles.appGrid}>
          {apps.map((a, i) => (
            <Link
              key={a.name}
              to={a.to}
              className={clsx(styles.appCard, i === 0 && styles.appCardLead)}
            >
              <div className={styles.cardTop}>
                <span className={styles.cardIcon}>
                  <Icon name={a.icon} size={22} />
                </span>
                <span className={styles.cardIndex}>{String(i + 1).padStart(2, '0')}</span>
              </div>
              <Heading as="h3" className={styles.cardName}>
                {a.name}
              </Heading>
              <p className={styles.cardBlurb}>{a.desc}</p>
            </Link>
          ))}
        </div>
        <div className={styles.bandFooter}>
          <Link className={clsx('button', styles.btnGhostSmall)} to="/projects">
            All projects
          </Link>
        </div>
      </div>
    </section>
  );
}

function DocsBand(): ReactNode {
  return (
    <section className={clsx(styles.section, styles.docsSection)}>
      <div className="container">
        <div className={styles.docsInner}>
          <div>
            <Heading as="h2" className={styles.docsTitle}>
              Documentation
            </Heading>
            <p className={styles.docsText}>
              Installation, image building, variant reference and troubleshooting. The
              pages are synced daily from each project&apos;s own repository, so they match
              what that project currently ships.
            </p>
          </div>
          <div className={styles.docsLinks}>
            <Link className={clsx('button', styles.btnPrimary)} to="/docs/intro">
              Read the Docs
            </Link>
            <a
              className={clsx('button', styles.btnGhost)}
              href="https://github.com/tuna-os/tunaOS"
            >
              Contribute on GitHub
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function FinalCta(): ReactNode {
  return (
    <section className={styles.ctaBand}>
      <div className={clsx('container', styles.ctaInner)}>
        <span className={styles.ctaKicker}>Get started</span>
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
      desc: 'One daemon, fishermand, does the disk work for every desktop. Each desktop has its own native screens on top. One medium file boots as a CD and as a USB stick.',
      limit: 'CI builds this medium and tests it. The ISO you download today may still use the older installer.',
    },
    {
      icon: 'layers',
      name: 'The same updates',
      desc: 'Every image is a bootc image. An update is a whole new image. The old one stays, and you can roll back.',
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
          eyebrow="What you get"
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
          eyebrow="The experiment"
          title="One experience, many bases"
          sub={`We test the same install on each base and desktop. ${counts.proven} cells are proven so far. Most are not. The grid shows which.`}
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
          eyebrow="Evidence"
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
      description="A complete Linux desktop that installs in minutes and keeps itself up to date: one recommended download, a Windows installer that needs no USB stick, and the test evidence to check both.">
      <Hero />
      <Backdrop />
      <main>
        <RecommendedBand />
        <DesktopBand />
        <WindowsBand />
        <PromiseBand />
        <InstallPathsBand />
        <VariantsBand />
        <GridBand />
        <HowWeCheckBand />
        <HomepageFeaturesBand />
        <PipelineBand />
        <ProjectsBand />
        <AppsBand />
        <DocsBand />
        <WallOfFame />
        <FinalCta />
      </main>
    </Layout>
  );
}