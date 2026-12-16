import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Icon from '@site/src/components/Icon';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  PROJECTS,
  STATUS_LABELS,
  type Project,
  type ProjectStatus,
} from '@site/src/data/projects';
import page from '@site/src/css/page.module.css';
import styles from './styles.module.css';

// Cards derive straight from the shared project data (src/data/projects.ts)
// — the same source each project's own landing page reads via getProject().
// A second, independently-maintained list here was the cause of this page
// silently dropping projects that existed everywhere else on the site.
//
// The page is grouped by what a project is for, so a visitor can browse
// the portfolio without knowing any project's name. A card shows the
// project's first screenshot when it has one; otherwise a branded band
// with its mark — never a fake screenshot.
const CARD_PROJECTS = PROJECTS.filter((p) => !p.external);

function CardVisual({project}: {project: Project}): ReactNode {
  const shot = project.screenshots?.[0];
  if (shot) {
    return (
      <div className={styles.visual}>
        <img src={shot.src} alt="" loading="lazy" />
      </div>
    );
  }
  return (
    <div
      className={styles.visualFallback}
      style={{background: `linear-gradient(120deg, ${project.accent}, ${project.accent2})`}}
      aria-hidden="true">
      {project.mark ? (
        <img src={project.mark} alt="" loading="lazy" className={styles.visualMark} />
      ) : (
        <span className={styles.visualIcon}>
          <Icon name={project.icon} size={64} strokeWidth={1.25} />
        </span>
      )}
    </div>
  );
}

function ProjectCard({project}: {project: Project}): ReactNode {
  const status: ProjectStatus = project.status;
  const statusClass = styles[`badge-${status}`] || '';
  return (
    <div className={styles.card}>
      <CardVisual project={project} />
      <div className={styles.body}>
        <div className={styles.cardTop}>
          <span className={styles.icon}>
            {project.mark ? (
              <img src={project.mark} alt="" width={32} height={32} loading="lazy" />
            ) : (
              <Icon name={project.icon} size={20} />
            )}
          </span>
          <h3 className={styles.name}>
            <Link to={`/${project.id}`}>{project.name}</Link>
          </h3>
          <span className={`${styles.badge} ${statusClass}`}>{STATUS_LABELS[status]}</span>
        </div>
        {project.plain && <p className={styles.plain}>{project.plain}</p>}
        <p className={styles.tagline}>{project.tagline}</p>
        <p className={styles.desc}>{project.lede}</p>
        <div className={styles.actions}>
          <Link className={clsx('button', page.btnPrimary, styles.aboutBtn)} to={`/${project.id}`}>
            About {project.name}
          </Link>
          <div className={styles.ghostRow}>
            {project.docs && (
              <Link className={clsx('button', page.btnGhost)} to={project.docs}>
                Documentation
              </Link>
            )}
            <Link className={clsx('button', page.btnGhost)} to={project.repo}>
              GitHub
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProjectCards(): ReactNode {
  return (
    <>
      {CATEGORY_ORDER.map((cat) => {
        const projects = CARD_PROJECTS.filter((p) => p.category === cat);
        if (projects.length === 0) return null;
        const label = CATEGORY_LABELS[cat];
        return (
          <section key={cat} className={styles.category}>
            <h2 className={styles.catTitle}>{label.title}</h2>
            <p className={styles.catBlurb}>{label.blurb}</p>
            <div className={styles.grid}>
              {projects.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
