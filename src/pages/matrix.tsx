import type {ReactNode} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import BuildMatrix from '@site/src/components/BuildMatrix';
import BuildPulse from '@site/src/components/BuildPulse';
import BuildStreamFamily from '@site/src/components/BuildStreamFamily';
import {ALL_DESKTOPS} from '@site/src/data/variants';
import {desktopLogo} from '@site/src/data/identity';

import page from '@site/src/css/page.module.css';
import styles from './matrix.module.css';

function Desktops(): ReactNode {
  return (
    <ul className={styles.desktops}>
      {ALL_DESKTOPS.map((d) => (
        <li key={d.tag} className={styles.desktop}>
          {desktopLogo(d.tag) && (
            <img
              className={styles.desktopLogo}
              src={desktopLogo(d.tag)!}
              alt=""
              width={26}
              height={26}
              loading="lazy"
            />
          )}
          <span className={styles.desktopName}>{d.name}</span>
          <span className={styles.desktopBlurb}>{d.blurb}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Matrix(): ReactNode {
  return (
    <Layout
      title="Build matrix"
      description="The TunaOS distro × desktop image grid, plus a separate catalog of independently built BuildStream images.">
      <header className={page.hero}>
        <div className={clsx(page.heroInner, page.heroWide)}>
          <Heading as="h1" className={page.heroTitle}>
            Every base, every desktop
          </Heading>
          <p className={page.heroLede}>
            Fourteen base distributions × six desktops. The separately built BuildStream
            image family is listed below; its products are not distro-by-desktop cells.
          </p>
        </div>
      </header>

      <main>
        <section className={clsx(page.section, page.sectionFirst)}>
          <div className={page.sectionInner}>
            <BuildPulse />
          </div>
        </section>

        <section className={clsx(page.section, page.sectionAlt)}>
          <div className={page.sectionInner}>
            <div className={page.sectionHead}>
              <Heading as="h2" className={page.sectionTitle}>
                The matrix
              </Heading>
              <p className={page.sectionSub}>
                Each cell is one base plus one desktop. A cell with a word in it is an
                image that you can install or switch to. <strong>N</strong> and{' '}
                <strong>H</strong> mark bases that also ship NVIDIA and HWE-kernel editions.
                TunaOS has no prebuilt ISOs: <Link to="/download">Escape Hatch</Link> or the{' '}
                <a href="https://iso.tunaos.org">ISO builder</a> in your browser makes the ISO
                from the image.
              </p>
            </div>
            <BuildMatrix />
            <div className={clsx(page.btnRow, page.btnRowLeft)}>
              <Link className={clsx('button', page.btnPrimary)} to="/download">
                Install TunaOS
              </Link>
              <Link className={clsx('button', page.btnGhost)} to="/iso-builder">
                Build your own
              </Link>
              <Link className={clsx('button', page.btnGhost)} to="/variants">
                Compare the bases
              </Link>
            </div>
          </div>
        </section>

        <section className={page.section}>
          <div className={page.sectionInner}>
            <div className={page.sectionHead}>
              <Heading as="h2" className={page.sectionTitle}>
                The desktops
              </Heading>
              <p className={page.sectionSub}>
                The same desktop layer, built across every base that can carry it. Pick
                the desktop you want and the base you trust — they are separate choices.
              </p>
            </div>
            <Desktops />
          </div>
        </section>

        <section className={clsx(page.section, page.sectionAlt)}>
          <div className={page.sectionInner}>
            <div className={page.sectionHead}>
              <Heading as="h2" className={page.sectionTitle}>
                BuildStream image variants
              </Heading>
              <p className={page.sectionSub}>
                These TunaOS images have independent BuildStream projects and release pipelines.
                Their rows belong in this image matrix, but not in the distro × desktop counts
                above. Athens is experimental and has no published image.
              </p>
            </div>
            <BuildStreamFamily />
          </div>
        </section>
      </main>
    </Layout>
  );
}
