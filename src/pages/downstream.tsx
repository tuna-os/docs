import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import {
  DivergedForksList,
  DownstreamMethodology,
  DownstreamStatusAndSummary,
  FeaturedBuilders,
  RepositoryForksTable,
} from '@site/src/components/DownstreamForks';
import page from '@site/src/css/page.module.css';

export default function DownstreamPage(): ReactNode {
  return (
    <Layout
      title="Downstream builders and forks"
      description="Curated downstream builders, diverged forks, and contribution-vehicle counts across tuna-os repositories.">
      <header className={page.hero}>
        <div className={page.heroInner}>
          <Heading as="h1" className={page.heroTitle}>
            Downstream builders and forks
          </Heading>
          <p className={page.heroLede}>
            Projects and downstream distributions building on TunaOS repositories, separated from zero-ahead contribution forks. Back to{' '}
            <Link to="/metrics">adoption metrics</Link>.
          </p>
        </div>
      </header>
      <main>
        <section className={`${page.section} ${page.sectionFirst}`}>
          <div className={page.sectionInner}>
            <Heading as="h2">Snapshot summary</Heading>
            <DownstreamStatusAndSummary showFullPageLink={false} />
            <Heading as="h2">Featured downstream builders</Heading>
            <FeaturedBuilders headingAs="h3" />
          </div>
        </section>
        <section className={`${page.section} ${page.sectionAlt}`}>
          <div className={page.sectionInner}>
            <Heading as="h2">Diverged forks at a glance</Heading>
            <p className={page.sectionSub}>
              Active forks with commits ahead of the upstream default branch, with recent commit subjects and changed files.
            </p>
            <DivergedForksList />
          </div>
        </section>
        <section className={page.section}>
          <div className={page.sectionInner}>
            <Heading as="h2">Tracked repositories</Heading>
            <RepositoryForksTable />
          </div>
        </section>
        <section className={`${page.section} ${page.sectionAlt}`}>
          <div className={`${page.sectionInner} ${page.sectionNarrow}`}>
            <Heading as="h2">Methodology and opt-out</Heading>
            <DownstreamMethodology />
          </div>
        </section>
      </main>
    </Layout>
  );
}
