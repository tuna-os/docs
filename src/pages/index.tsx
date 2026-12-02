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
              open every day. One image is proven end to end, and it is the download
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
 * The one download a first-time visitor is asked to make. The choice is
 * evidence-led: Bonito has the most installer runs of any variant
 * (docs/bonito.md), and its Tuna cell is proven in src/data/experience.ts
 * with no caveat. The proof line renders from that cell, so the claim on
 * the page changes if the state ever does. Note the tension this leaves:
 * src/data/variants.ts flags Albacore `recommended`, and the download page
 * recommends a Yellowfin image that has no installer run at all. Those are
 * James's to align; this card follows the runs.
 */
function RecommendedBand(): ReactNode {
  const row = ROWS.find((r) => r.id === 'bonito');
  const cell = row?.cells.tuna;
  const run = cell?.runs?.[0];
  return (
    <section className={styles.section}>
      <div className="container">
        <SectionHead
          id="start"
          eyebrow="Start here"
          title="The download we recommend"
          sub="One image and one desktop, chosen because the test evidence backs them. Everything else on this page is optional."
        />
        <div className={styles.recCard}>
          <Wordmark variantId="bonito" height={40} className={styles.recWordmark} />
          <Heading as="h3" className={styles.recName}>
            Bonito, with the Tuna desktop
          </Heading>
          <p className={styles.recBase}>Fedora 44 · our own GNOME desktop</p>
          <p className={styles.recText}>
            Bonito is the most tested TunaOS image. Its Tuna desktop passes all seven
            install stages, from a USB stick and from a CD. The disk is encrypted by
            default, an update keeps the old system until the new one proves itself,
            and the step-by-step guide assumes you have never installed a system
            before.
          </p>
          {cell?.state === 'proven' && run && (
            <p className={styles.recProof}>
              Proven: all 7 stages, on USB and on CD —{' '}
              <a href={runUrl(run)} target="_blank" rel="noopener noreferrer">
                run {run}
              </a>
              . State of the grid on {AS_OF}.
            </p>
          )}
          <p className={styles.recCaveat}>
            One caveat, stated plainly: the ISO you download today may still use the
            older installer. The runs above use the new one.
          </p>
          <div className={styles.btnGroup}>
            <Link className={clsx('button', styles.btnPrimary)} to="/download">
              Download Bonito
            </Link>
            <Link className={clsx('button', styles.btnGhost)} to="/docs/install-guide">
              Follow the step-by-step guide
            </Link>
          </div>
          <p className={styles.recNote}>
            Prefer a different base? <Link to="#one-experience">See what is proven</Link>{' '}
            before you choose.
          </p>
        </div>
      </div>
    </section>
  );
}

function WindowsBand(): ReactNode {
  const steps: Array<{icon: IconName; name: string; desc: string}> = [
    {
      icon: 'window',
      name: 'Download and open the installer',
      desc: 'Open TunaOS-Installer.exe. It is not signed yet, so if Windows says it protected your PC, choose More info, then Run anyway. Choose Yes when it asks for administrator rights.',
    },
    {
      icon: 'monitor',
      name: 'Choose an image and a password',
      desc: 'That is the whole form. Restart when the installer asks you to.',
    },
    {
      icon: 'arrow-right',
      name: 'Pick a system at each start',
      desc: 'At each start the computer asks whether you want TunaOS or Windows. Windows is still there, unchanged, whenever you want it.',
    },
  ];

  return (
    <section className={clsx(styles.section, styles.sectionTint)}>
      <div className="container">
        <SectionHead
          id="windows"
          eyebrow="From Windows"
          title="Coming from Windows? No USB stick, no repartitioning"
          sub="wootc is a small Windows app that installs TunaOS next to Windows. Windows stays on the computer, and you choose a system at each start."
        />
        <div className={styles.stepGrid}>
          {steps.map((s, i) => (
            <div key={s.name} className={styles.stepCard}>
              <div className={styles.cardTop}>
                <span className={styles.cardIcon}>
                  <Icon name={s.icon} size={22} />
                </span>
                <span className={styles.cardIndex}>{String(i + 1).padStart(2, '0')}</span>
              </div>
              <Heading as="h3" className={styles.cardName}>
                {s.name}
              </Heading>
              <p className={styles.cardBlurb}>{s.desc}</p>
            </div>
          ))}
        </div>
        <p className={styles.winNote}>
          wootc is an alpha, so back up your files first. If drive C: is encrypted with
          BitLocker, this alpha stops; use the <Link to="/download">USB installer</Link>{' '}
          instead. Changed your mind later? Uninstall wootc in Windows from Settings,
          then Apps, like any other app.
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
      description="A complete Linux desktop that installs in minutes and keeps itself up to date: one recommended download proven end to end, a Windows installer that needs no USB stick, and the test evidence to check both.">
      <Hero />
      <Backdrop />
      <main>
        <RecommendedBand />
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