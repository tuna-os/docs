import type {ReactNode} from 'react';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import ProjectCards from '@site/src/components/ProjectCards';

import page from '@site/src/css/page.module.css';

export default function Projects(): ReactNode {
  return (
    <Layout
      title="Projects"
      description="All projects in the TunaOS ecosystem — OS images, desktop apps, installers, ISO builders, and tooling.">
      <header className={page.hero}>
        <div className={page.heroInner}>
          <span className={page.eyebrow}>tuna-os</span>
          <Heading as="h1" className={page.heroTitle}>
            Projects
          </Heading>
          <p className={page.heroLede}>
            Everything TunaOS makes, grouped by what it is for — the operating
            system itself, the apps, the tools that install it, and the tools
            that build it. Browse by the job you have, not by a name you
            already need to know.
          </p>
          <p className={page.heroLede}>
            About the badges on each card: Stable means finished and settled.
            Beta and Alpha mean newer — the app works, and it is still
            improving, so expect the odd rough edge. Experimental means early
            days: try it if you are curious.
          </p>
        </div>
      </header>

      <main>
        <section className={`${page.section} ${page.sectionFirst}`}>
          <div className={page.sectionInner}>
            <ProjectCards />
          </div>
        </section>
      </main>
    </Layout>
  );
}
