import type {ReactNode} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import {MAIN_VARIANTS, OTHER_VARIANTS, type Variant} from '@site/src/data/variants';
import {emojiMarkFor} from '@site/src/data/identity';
import {hasInstallerEvidence} from '@site/src/data/installer-support';
import BuildStreamFamily from '@site/src/components/BuildStreamFamily';
import useIsoNames from '@site/src/hooks/useIsoNames';
import {ISO_BASE_URL, isoNameForImage} from '@site/src/utils/isoNaming';
import {defaultPlatform} from '@site/src/components/ImagePicker/selection';
import {getBuilderPresetUrl, isCutOver} from '@site/src/data/delivery-policy.mjs';

// Flavor tag is the image ref part after the colon
// (ghcr.io/tuna-os/albacore:gnome -> gnome), matching both the ISO
// filename scheme and the delivery-policy target identity.
function flavorTagForImage(image: string): string | null {
  const tag = image.split(':')[1];
  return tag || null;
}

// Bases with a hand-written reference page in docs/. Kept explicit: the docs
// tree is largely synced from other repositories, so it cannot be derived.
const VARIANT_DOC_IDS = new Set(['albacore', 'yellowfin', 'skipjack', 'bonito', 'grouper', 'marlin']);

import page from '@site/src/css/page.module.css';
import styles from './variants.module.css';

function desktopList(variant: Variant): string {
  if (variant.desktops.length === 0) return 'Base image only';
  return variant.desktops.map((d) => d.name).join(' · ');
}

function MainCard({variant}: {variant: Variant}): ReactNode {
  return (
    <Link to={`#${variant.id}`} className={clsx(page.card, page.cardLinked)}>
      <div className={styles.cardHead}>
        <img className={styles.mark} src={emojiMarkFor(variant.id)} alt="" width={40} height={40} loading="lazy" />
        <Heading as="h3" className={page.cardTitle}>
          {variant.name}
        </Heading>
        {variant.recommended && <span className={page.chip}>Start here</span>}
      </div>
      <span className={styles.base}>{variant.base}</span>
      <p className={page.cardText}>{variant.blurb}</p>
      <div className={page.cardFoot}>
        <span className={styles.desktops}>{desktopList(variant)}</span>
      </div>
    </Link>
  );
}

function OtherRow({variant}: {variant: Variant}): ReactNode {
  return (
    <Link to={`#${variant.id}`} className={styles.row}>
      <span className={styles.rowName}>
        <img className={styles.rowMark} src={emojiMarkFor(variant.id)} alt="" width={22} height={22} loading="lazy" />
        {variant.name}
      </span>
      <span className={styles.rowBase}>{variant.base}</span>
      <span className={styles.rowBlurb}>{variant.blurb}</span>
      {variant.localBuildOnly && <span className={styles.rowNote}>local build only</span>}
    </Link>
  );
}

function FlavorRows({variant, isoNames}: {variant: Variant; isoNames: Set<string> | null}): ReactNode {
  return (
    <>
      <div className={styles.flavorTable}>
        {variant.flavors.map((f) => {
          const isoName = isoNameForImage(variant.id, f.image);
          const isoUrl = isoName && isoNames?.has(isoName) ? `${ISO_BASE_URL}/${isoName}.iso` : null;
          const tag = flavorTagForImage(f.image);
          const platform = defaultPlatform(variant.id);
          const cutOver = tag ? isCutOver(variant.id, tag, platform) : false;
          const presetUrl =
            tag && cutOver ? getBuilderPresetUrl({variant: variant.id, flavor: tag, platform}) : null;
          return (
            <div key={f.image} className={styles.flavorRow}>
              <span className={styles.flavorName}>
                {f.name}
                {f.note && <span className={styles.flavorNote}>{f.note}</span>}
              </span>
              <code className={styles.flavorImage}>{f.image}</code>
              {!hasInstallerEvidence(variant.id, f.image) ? (
                <Link to="/docs/validation" className={styles.flavorUnproven}>
                  Installer not proven
                </Link>
              ) : presetUrl ? (
                <>
                  <a href={presetUrl} className={clsx('button button--sm button--primary', styles.flavorDownload)}>
                    Build
                  </a>
                  {isoUrl && (
                    <a href={isoUrl} className={clsx('button button--sm button--outline', styles.flavorDownload)}>
                      ISO
                    </a>
                  )}
                </>
              ) : (
                isoUrl && (
                  <a href={isoUrl} className={clsx('button button--sm button--primary', styles.flavorDownload)}>
                    ISO
                  </a>
                )
              )}
            </div>
          );
        })}
      </div>
      <div className={styles.rebaseBox}>
        <span className={styles.rebaseLabel}>
          Move an existing bootc system here with <Link to="/docs/bootc-migrate">bootc-migrate</Link>
        </span>
        <pre className={styles.rebaseCode}>
          <code>{`sudo bootc-migrate --target-image ${variant.flavors[0].image}`}</code>
        </pre>
      </div>
    </>
  );
}

function StatsRow({variant}: {variant: Variant}): ReactNode {
  return (
    <div className={styles.statRow}>
      {variant.stats.map((s) => (
        <div key={s.label} className={styles.statChip}>
          <span className={styles.statValue}>{s.value}</span>
          <span className={styles.statLabel}>{s.label}</span>
        </div>
      ))}
    </div>
  );
}

function DetailActions({variant}: {variant: Variant}): ReactNode {
  return (
    <div className={clsx(page.btnRow, page.btnRowLeft, styles.detailActions)}>
      <Link className={clsx('button', page.btnPrimary)} to="/download">
        Get {variant.name} with Escape Hatch
      </Link>
      {VARIANT_DOC_IDS.has(variant.id) && (
        <Link className={clsx('button', page.btnGhost)} to={`/docs/${variant.id}`}>
          Full docs
        </Link>
      )}
      {variant.id === 'gurnard' && (
        <Link className={clsx('button', page.btnGhost)} to="/docs/gurnard/pantheon-shortcuts">
          Pantheon shortcuts
        </Link>
      )}
    </div>
  );
}

function VariantDetail({variant, isoNames}: {variant: Variant; isoNames: Set<string> | null}): ReactNode {
  return (
    <article className={styles.detail}>
      <div className={styles.detailHead}>
        <img className={styles.mark} src={emojiMarkFor(variant.id)} alt="" width={40} height={40} loading="lazy" />
        <Heading as="h3" id={variant.id} className={styles.detailName}>
          {variant.name}
        </Heading>
        {variant.recommended && <span className={page.chip}>Start here</span>}
        <a className={styles.detailBase} href={variant.baseUrl} target="_blank" rel="noreferrer">
          Based on {variant.base}
        </a>
      </div>
      <p className={styles.detailLede}>{variant.lede}</p>
      {variant.bestFor && <p className={styles.bestFor}>{variant.bestFor}</p>}
      {variant.gloss && <p className={styles.bestFor}>{variant.gloss}</p>}
      {variant.statusNote && <p className={styles.bestFor}>{variant.statusNote}</p>}
      <p className={styles.desktops}>{desktopList(variant)}</p>
      <StatsRow variant={variant} />
      <FlavorRows variant={variant} isoNames={isoNames} />
      <DetailActions variant={variant} />
    </article>
  );
}

function VariantDetailCompact({variant, isoNames}: {variant: Variant; isoNames: Set<string> | null}): ReactNode {
  return (
    <article className={styles.detail}>
      <div className={styles.detailHead}>
        <img className={styles.mark} src={emojiMarkFor(variant.id)} alt="" width={40} height={40} loading="lazy" />
        <Heading as="h3" id={variant.id} className={styles.detailName}>
          {variant.name}
        </Heading>
        <a className={styles.detailBase} href={variant.baseUrl} target="_blank" rel="noreferrer">
          Based on {variant.base}
        </a>
      </div>
      <p className={styles.detailLede}>{variant.blurb}</p>
      {variant.bestFor && <p className={styles.bestFor}>{variant.bestFor}</p>}
      {variant.gloss && <p className={styles.bestFor}>{variant.gloss}</p>}
      {variant.statusNote && <p className={styles.bestFor}>{variant.statusNote}</p>}
      <p className={styles.desktops}>{desktopList(variant)}</p>
      <StatsRow variant={variant} />
      <FlavorRows variant={variant} isoNames={isoNames} />
      <DetailActions variant={variant} />
    </article>
  );
}

// Dakota is not a Variant in src/data/variants.ts: it is a Project Bluefin
// image, with no tuna-os flavors and no cell in the installer test grid.
// The catalogue still needs an entry, because the homepage recommends it —
// so it gets a hand-written card and detail here, with the same plain
// caveat the homepage carries.
function DakotaCard(): ReactNode {
  return (
    <Link to="#dakota" className={clsx(page.card, page.cardLinked)}>
      <div className={styles.cardHead}>
        <Heading as="h3" className={page.cardTitle}>
          Dakota
        </Heading>
        <span className={page.chip}>Recommended</span>
      </div>
      <span className={styles.base}>GNOME · Project Bluefin</span>
      <p className={page.cardText}>
        The download we recommend. The flagship Bluefin desktop, built from source.
      </p>
      <div className={page.cardFoot}>
        <span className={styles.desktops}>GNOME</span>
      </div>
    </Link>
  );
}

function DakotaDetail(): ReactNode {
  return (
    <article className={styles.detail}>
      <div className={styles.detailHead}>
        <Heading as="h3" id="dakota" className={styles.detailName}>
          Dakota
        </Heading>
        <span className={page.chip}>Recommended</span>
        <a className={styles.detailBase} href="https://projectbluefin.io" target="_blank" rel="noreferrer">
          A Project Bluefin image
        </a>
      </div>
      <p className={styles.detailLede}>
        Dakota is the flagship: the Bluefin desktop rebuilt from source, with the latest
        GNOME and the same system libraries Flatpak apps are built against. Its stable
        stream is promoted weekly, Secure Boot is supported, and every build is
        reproducible. Same inputs, same image, every time.
      </p>
      <p className={styles.bestFor}>
        Stated plainly: Dakota is a Project Bluefin image, and it is not part of the
        installer test grid. That grid tests our own TunaOS images, so Dakota has no cell
        in it. We recommend it as the flagship, not as a grid-proven install.
      </p>
      <p className={styles.desktops}>GNOME</p>
      <div className={clsx(page.btnRow, page.btnRowLeft, styles.detailActions)}>
        <a className={clsx('button', page.btnPrimary)} href="https://projectbluefin.dev/dakota-live-latest.iso">
          Download the Dakota ISO
        </a>
        <Link className={clsx('button', page.btnGhost)} to="/dakota">
          About Dakota
        </Link>
      </div>
    </article>
  );
}

export default function Variants(): ReactNode {
  const isoNames = useIsoNames();
  return (
    <Layout
      title="Variants"
      description="The flagship BuildStream images, built from source, and the regular TunaOS images on Linux distributions.">
      <header className={page.hero}>
        <div className={page.heroInner}>
          <Heading as="h1" className={page.heroTitle}>
            Which TunaOS image is for you?
          </Heading>
          <p className={page.heroLede}>
            Most people do not need to pick from this page at all: the download we
            recommend is Dakota, and it is the first thing on the homepage. This
            page is the full catalogue, every base and every desktop, for people
            who want to choose for themselves.
          </p>
        </div>
      </header>

      <main>
        <section className={clsx(page.section, page.sectionFirst)}>
          <div className={page.sectionInner}>
            <div className={page.sectionHead}>
              <Heading as="h2" className={page.sectionTitle}>
                The flagship: built from source
              </Heading>
              <p className={page.sectionSub}>
                BuildStream builds these desktops from source, on GNOME OS or
                freedesktop-sdk instead of a distribution. Dakota is the one to
                download today. Ohio, Tromsø and Brussels are alphas. Athens has
                no public image yet.
              </p>
            </div>
            <div className={styles.dakotaCardWrap}>
              <DakotaCard />
            </div>
            <BuildStreamFamily />
          </div>
        </section>

        <section className={clsx(page.section, page.sectionAlt)}>
          <div className={page.sectionInner}>
            <div className={page.sectionHead}>
              <Heading as="h2" className={page.sectionTitle}>
                Regular images
              </Heading>
              <p className={page.sectionSub}>
                All four install the same way and keep themselves up to date the
                same way. They differ in where their software comes from, and how
                new that software is.
              </p>
            </div>
            <div className={clsx(page.grid, page.gridTight)}>
              {MAIN_VARIANTS.map((v) => (
                <MainCard key={v.id} variant={v} />
              ))}
            </div>
            <div className={clsx(page.btnRow, page.btnRowLeft)}>
              <Link className={clsx('button', page.btnPrimary)} to="/download">
                Get Escape Hatch
              </Link>
              <Link className={clsx('button', page.btnGhost)} to="/matrix">
                Build matrix
              </Link>
            </div>
          </div>
        </section>

        <section className={page.section}>
          <div className={page.sectionInner}>
            <div className={page.sectionHead}>
              <Heading as="h2" className={page.sectionTitle}>
                Other bases
              </Heading>
              <p className={page.sectionSub}>
                The same desktop layer on other distributions, plus rolling-release
                siblings. These are separate from the BuildStream images above.
              </p>
            </div>
            <div className={styles.rows}>
              {OTHER_VARIANTS.map((v) => (
                <OtherRow key={v.id} variant={v} />
              ))}
            </div>
          </div>
        </section>

        <section className={clsx(page.section, page.sectionAlt)}>
          <div className={page.sectionInner}>
            <div className={page.sectionHead}>
              <Heading as="h2" className={page.sectionTitle}>
                Each image in detail
              </Heading>
              <p className={page.sectionSub}>
                Everything about each image on this one page: what it is, its
                flavors, and how to get it. The cards above jump straight to
                the image you want.
              </p>
            </div>
            <DakotaDetail />
            {MAIN_VARIANTS.map((v) => (
              <VariantDetail key={v.id} variant={v} isoNames={isoNames} />
            ))}
            {OTHER_VARIANTS.map((v) => (
              <VariantDetailCompact key={v.id} variant={v} isoNames={isoNames} />
            ))}
          </div>
        </section>
      </main>
    </Layout>
  );
}
