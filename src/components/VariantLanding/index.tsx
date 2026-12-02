import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import DesktopScreenshots from '@site/src/components/DesktopScreenshots';
import {VARIANTS, type Variant} from '@site/src/data/variants';
import {emojiMarkFor, desktopLogo} from '@site/src/data/identity';
import Wordmark from '@site/src/components/Wordmark';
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
import styles from './styles.module.css';

// Bases with a hand-written reference page in docs/. Kept explicit: the docs
// tree is largely synced from other repositories, so it cannot be derived.
const VARIANT_DOC_IDS = new Set(['albacore', 'yellowfin', 'skipjack', 'bonito', 'grouper', 'marlin']);

function Hero({variant, isoNames}: {variant: Variant; isoNames: Set<string> | null}): ReactNode {
  const heroFlavor = variant.flavors.find(
    (f) => isoNames && isoNames.has(isoNameForImage(variant.id, f.image) ?? ''),
  );
  const heroIsoUrl = heroFlavor ? `${ISO_BASE_URL}/${isoNameForImage(variant.id, heroFlavor.image)}.iso` : null;
  const heroTag = heroFlavor ? flavorTagForImage(heroFlavor.image) : null;
  const heroPlatform = defaultPlatform(variant.id);
  const heroCutOver = heroFlavor && heroTag ? isCutOver(variant.id, heroTag, heroPlatform) : false;
  const heroPresetUrl =
    heroFlavor && heroTag && heroCutOver
      ? getBuilderPresetUrl({variant: variant.id, flavor: heroTag, platform: heroPlatform})
      : null;
  return (
    <header className={styles.hero}>
      <div className={clsx('container', styles.heroInner)}>
        {variant.recommended && <span className={styles.recommendedTag}>Recommended</span>}
        {heroCutOver && <span className={styles.recommendedTag}>Qualified browser build</span>}
        {/* The variant's wordmark from tuna-os/tunaOS — see src/data/identity.ts. */}
        <Heading as="h1" className={styles.heroTitle}>
          <Wordmark className={styles.heroMark} variantId={variant.id} height={104} alt={variant.name} />
        </Heading>
        <a className={styles.heroBase} href={variant.baseUrl} target="_blank" rel="noreferrer">
          Based on {variant.base}
        </a>
        <p className={styles.heroLede}>{variant.lede}</p>

        <div className={styles.statRow}>
          {variant.stats.map((s) => (
            <div key={s.label} className={styles.statChip}>
              <span className={styles.statValue}>{s.value}</span>
              <span className={styles.statLabel}>{s.label}</span>
            </div>
          ))}
        </div>

        <div className={styles.heroButtons}>
          {heroPresetUrl ? (
            <>
              <a className={clsx('button button--lg', styles.btnPrimary)} href={heroPresetUrl}>
                Build ISO in the browser
              </a>
              {heroIsoUrl && (
                <a className={clsx('button button--lg', styles.btnGhost)} href={heroIsoUrl}>
                  Download prebuilt ISO
                </a>
              )}
            </>
          ) : heroIsoUrl ? (
            <a className={clsx('button button--lg', styles.btnPrimary)} href={heroIsoUrl}>
              Download ISO
            </a>
          ) : (
            <Link className={clsx('button button--lg', styles.btnPrimary)} to="/download">
              Get {variant.name} with Media Writer
            </Link>
          )}
          {/* Only the bases with a reference page under docs/ get a docs
              button; the rest linked to a page that was never written. */}
          {VARIANT_DOC_IDS.has(variant.id) ? (
            <Link className={clsx('button button--lg', styles.btnGhost)} to={`/docs/${variant.id}`}>
              Full docs
            </Link>
          ) : (
            <Link className={clsx('button button--lg', styles.btnGhost)} to="/docs/choosing-a-variant">
              Choosing a variant
            </Link>
          )}
          {variant.id === 'gurnard' && (
            <Link className={clsx('button button--lg', styles.btnGhost)} to="/docs/gurnard/pantheon-shortcuts">
              Pantheon shortcuts
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function Desktops({variant}: {variant: Variant}): ReactNode {
  return (
    <section className={styles.section}>
      <div className="container">
        <div className={styles.sectionHead}>
          <Heading as="h2">One base, every desktop</Heading>
          <p>Each {variant.name} flavor ships a different desktop on the same {variant.base} foundation.</p>
        </div>
        <div className={styles.deskGrid}>
          {variant.desktops.map((d) => (
            <div key={d.tag} className={styles.deskCard}>
              {desktopLogo(d.tag) && (
                <img className={styles.deskLogo} src={desktopLogo(d.tag)!} alt="" width={32} height={32} loading="lazy" />
              )}
              <Heading as="h3" className={styles.deskName}>{d.name}</Heading>
              <p className={styles.deskBlurb}>{d.blurb}</p>
              <code className={styles.deskTag}>:{d.tag}</code>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Features({variant}: {variant: Variant}): ReactNode {
  return (
    <section className={clsx(styles.section, styles.sectionAlt)}>
      <div className="container">
        <div className={styles.sectionHead}>
          <Heading as="h2">Why {variant.name}</Heading>
        </div>
        <div className={styles.featGrid}>
          {variant.features.map((f) => (
            <div key={f.title} className={styles.featCard}>
              <Heading as="h3" className={styles.featTitle}>{f.title}</Heading>
              <p className={styles.featText}>{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Flavors({variant, isoNames}: {variant: Variant; isoNames: Set<string> | null}): ReactNode {
  return (
    <section className={styles.section}>
      <div className="container">
        <div className={styles.sectionHead}>
          <Heading as="h2">Images & flavors</Heading>
          <p>Pull any flavor directly, or grab a live ISO where one's published. Qualified flavors build in the browser instead, with the retained prebuilt ISO kept alongside.</p>
        </div>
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
                {presetUrl ? (
                  <>
                    <a
                      href={presetUrl}
                      className={clsx('button button--sm button--primary', styles.flavorDownload)}
                    >
                      🛠️ Build
                    </a>
                    {isoUrl && (
                      <a
                        href={isoUrl}
                        className={clsx('button button--sm button--outline', styles.flavorDownload)}
                      >
                        ⬇️ ISO
                      </a>
                    )}
                  </>
                ) : (
                  isoUrl && (
                    <a
                      href={isoUrl}
                      className={clsx('button button--sm button--primary', styles.flavorDownload)}
                    >
                      ⬇️ ISO
                    </a>
                  )
                )}
              </div>
            );
          })}
        </div>
        <div className={styles.rebaseBox}>
          <span className={styles.rebaseLabel}>
            Move an existing bootc system here with{' '}
            <Link to="/docs/bootc-migrate">bootc-migrate</Link>
          </span>
          <pre className={styles.rebaseCode}>
            <code>{`sudo bootc-migrate --target-image ${variant.flavors[0].image}`}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}

function OtherVariants({variant}: {variant: Variant}): ReactNode {
  const others = VARIANTS.filter((v) => v.id !== variant.id);
  return (
    <section className={clsx(styles.section, styles.sectionAlt)}>
      <div className="container">
        <div className={styles.sectionHead}>
          <Heading as="h2">Prefer a different cadence?</Heading>
          <p>Same desktops, same tooling — pick the base that fits you.</p>
        </div>
        <div className={styles.otherGrid}>
          {others.map((v) => (
            <Link key={v.id} to={`/${v.id}`} className={styles.otherCard}>
              <img className={styles.otherMark} src={emojiMarkFor(v.id)} alt="" width={34} height={34} loading="lazy" />
              <div>
                <strong className={styles.otherName}>{v.name}</strong>
                <span className={styles.otherBase}>{v.base}</span>
                <span className={styles.otherBlurb}>{v.blurb}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Cta({variant}: {variant: Variant}): ReactNode {
  return (
    <section className={styles.ctaBand}>
      <div className="container text--center">
        <Wordmark className={styles.ctaMark} variantId={variant.id} height={56} />
        <Heading as="h2" className={styles.ctaTitle}>Dive into {variant.name}</Heading>
        <p className={styles.ctaText}>
          Make a USB installer, try it from Windows, or switch from another Linux system.
        </p>
        <div className={styles.heroButtons}>
          <Link className={clsx('button button--lg', styles.btnPrimary)} to="/download">
            Make a USB installer
          </Link>
          <Link className={clsx('button button--lg', styles.btnGhost)} to="/docs/install-guide/start-from-usb">
            Start from a USB stick
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function VariantLanding({variant}: {variant: Variant}): ReactNode {
  const isoNames = useIsoNames();
  return (
    <Layout
      title={`${variant.name} — ${variant.base}`}
      description={variant.blurb}>
      <Hero variant={variant} isoNames={isoNames} />
      <main>
        <Desktops variant={variant} />
        <DesktopScreenshots variant={variant.id} desktops={variant.desktops} />
        <Features variant={variant} />
        <Flavors variant={variant} isoNames={isoNames} />
        <OtherVariants variant={variant} />
        <Cta variant={variant} />
      </main>
    </Layout>
  );
}
