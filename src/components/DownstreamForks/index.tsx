import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import curatedData from '@site/src/data/downstream-curated.json';
import snapshotData from '@site/src/data/downstream-forks.json';
import {
  downstreamWarnings,
  enrichFeatured,
  formatAheadBehind,
  formatIsoDate,
  summarizeTotals,
} from '@site/src/data/downstream.mjs';
import page from '@site/src/css/page.module.css';
import styles from './styles.module.css';

export type ForkRecord = {
  owner: string;
  repo: string;
  full_name: string;
  upstream_repo: string;
  branch: string;
  fork_date: string;
  last_push: string | null;
  ahead_by: number | null;
  behind_by: number | null;
  compare_status: string;
  classification: string;
  archived: boolean;
  html_url: string;
  commit_subjects: string[];
  files_changed: string[];
};

export type RepoSummary = {
  repo: string;
  default_branch: string | null;
  html_url: string;
  status: 'available' | 'unavailable';
  forks_count: number | null;
  excluded_count: number | null;
  summary: {
    total_active: number;
    diverged: number;
    contribution_vehicles: number;
    unavailable: number;
    archived: number;
  } | null;
};

export type OwnRepoRecord = {
  full_name: string;
  html_url: string;
  description: string | null;
  last_push: string | null;
  status: 'available' | 'unavailable';
};

export type DownstreamFeed = {
  schema: number;
  org: string;
  generated_at: string;
  status: 'available' | 'partial' | 'unavailable';
  repos: RepoSummary[];
  forks: ForkRecord[];
  own_repos: OwnRepoRecord[];
};

export type EnrichedFeaturedEntry = {
  id: string;
  name: string;
  what_they_build: string;
  link: string;
  tracking_issue: string | null;
  forks: Array<{
    upstream_repo: string;
    full_name: string;
    branch: string | null;
    data: ForkRecord | null;
  }>;
  own_repos: Array<{
    full_name: string;
    note: string | null;
    data: OwnRepoRecord | null;
  }>;
};

export type CuratedConfig = typeof curatedData;

const CURATED = curatedData as CuratedConfig;
const FEED = snapshotData as DownstreamFeed;

function formatCount(value: number | null): string {
  return value === null ? 'Unavailable' : value.toLocaleString();
}

function CommitAndFileDetails({fork}: {fork: ForkRecord}): ReactNode {
  if (fork.commit_subjects.length === 0 && fork.files_changed.length === 0) return null;
  return (
    <details className={styles.details}>
      <summary>
        Commit subjects and changed files ({fork.commit_subjects.length} commits, {fork.files_changed.length} files shown)
      </summary>
      {fork.commit_subjects.length > 0 && (
        <ul className={styles.detailsList}>
          {fork.commit_subjects.map((subject, idx) => (
            <li key={`${fork.full_name}-commit-${idx}`}>{subject}</li>
          ))}
        </ul>
      )}
      {fork.files_changed.length > 0 && (
        <ul className={styles.detailsList}>
          {fork.files_changed.map((file) => (
            <li key={`${fork.full_name}-file-${file}`}>
              <code>{file}</code>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}

export function DownstreamStatusAndSummary({
  curated = CURATED,
  feed = FEED,
  showFullPageLink = true,
}: {
  curated?: CuratedConfig;
  feed?: DownstreamFeed;
  showFullPageLink?: boolean;
}): ReactNode {
  const totals = summarizeTotals(feed);
  const warnings = downstreamWarnings(feed);
  const featured = enrichFeatured(curated, feed);
  const generatedLabel = Number.isFinite(Date.parse(feed.generated_at))
    ? new Date(feed.generated_at).toUTCString()
    : 'Unavailable';

  return (
    <>
      <div role="status" aria-live="polite" className={styles.notice}>
        {feed.status === 'unavailable'
          ? 'Downstream fork snapshot is unavailable. Missing data is not zero forks.'
          : `Public snapshot generated ${generatedLabel}. Tracks ${totals.available_repos} of ${totals.total_repos} key repositories in ${feed.org}.`}
      </div>
      {warnings.map((warning) => (
        <p key={warning.kind} role="status" className={`${styles.notice} ${styles.noticeWarn}`}>
          {warning.message}
        </p>
      ))}
      <div className={styles.stats}>
        <div className={page.panel}>
          <p className={styles.statLabel}>Featured builders</p>
          <p className={styles.statValue}>{featured.length.toLocaleString()}</p>
          <p className={styles.statHint}>Curated downstream projects</p>
        </div>
        <div className={page.panel}>
          <p className={styles.statLabel}>Diverged forks</p>
          <p className={styles.statValue}>{formatCount(totals.diverged)}</p>
          <p className={styles.statHint}>Commits ahead of default branch</p>
        </div>
        <div className={page.panel}>
          <p className={styles.statLabel}>Contribution forks</p>
          <p className={styles.statValue}>{formatCount(totals.contribution_vehicles)}</p>
          <p className={styles.statHint}>Zero commits ahead; PR vehicles</p>
        </div>
        {(totals.status === 'unavailable' || (totals.unavailable_forks ?? 0) > 0) && (
          <div className={page.panel}>
            <p className={styles.statLabel}>Unavailable forks</p>
            <p className={styles.statValue}>
              {totals.unavailable_forks === null ? 'Unavailable' : totals.unavailable_forks.toLocaleString()}
            </p>
            <p className={styles.statHint}>Comparison unavailable; not zero</p>
          </div>
        )}
      </div>
      <div className={styles.linksRow}>
        {showFullPageLink && (
          <Link to="/downstream">View per-repository counts and diverged commits</Link>
        )}
        <a href={curated.tracking_index_url} rel="noopener noreferrer">
          Contributors and downstream forks index (tuna-os/tunaOS#5697)
        </a>
      </div>
    </>
  );
}

export function FeaturedBuilders({
  curated = CURATED,
  feed = FEED,
  headingAs = 'h3',
}: {
  curated?: CuratedConfig;
  feed?: DownstreamFeed;
  headingAs?: 'h3' | 'h4';
}): ReactNode {
  const featured = enrichFeatured(curated, feed) as EnrichedFeaturedEntry[];
  if (featured.length === 0) {
    return <p className={styles.builderDesc}>No featured downstream builders are currently listed.</p>;
  }

  return (
    <div className={page.grid}>
      {featured.map((entry) => (
        <article className={styles.builderCard} key={entry.id}>
          <Heading as={headingAs} className={styles.builderName}>
            {entry.name}
          </Heading>
          <p className={styles.builderDesc}>{entry.what_they_build}</p>
          <ul className={styles.metaList}>
            {entry.forks.map((fork) => {
              const data = fork.data;
              return (
                <li key={`${fork.upstream_repo}:${fork.full_name}`}>
                  <a href={data?.html_url ?? `https://github.com/${fork.full_name}`} rel="noopener noreferrer">
                    {fork.full_name}
                  </a>
                  <span className={styles.metaDetail}>
                    Upstream: {fork.upstream_repo} · Branch: {fork.branch ?? 'default'} · Status: {formatAheadBehind(data)}
                  </span>
                  <span className={styles.metaDetail}>
                    Forked: {formatIsoDate(data?.fork_date)} · Last push: {formatIsoDate(data?.last_push)}
                  </span>
                  {data && <CommitAndFileDetails fork={data} />}
                </li>
              );
            })}
            {entry.own_repos.map((repo) => {
              const data = repo.data;
              return (
                <li key={repo.full_name}>
                  <a href={data?.html_url ?? `https://github.com/${repo.full_name}`} rel="noopener noreferrer">
                    {repo.full_name}
                  </a>
                  {repo.note && <span className={styles.metaDetail}>{repo.note}</span>}
                  <span className={styles.metaDetail}>
                    {data?.status === 'available'
                      ? `Own repo · Last push: ${formatIsoDate(data.last_push)}`
                      : 'Own repo · Metadata unavailable'}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className={styles.cardLinks}>
            <a href={entry.link} rel="noopener noreferrer">
              Project on GitHub
            </a>
            {entry.tracking_issue && (
              <a href={entry.tracking_issue} rel="noopener noreferrer">
                Pinned tracking issue
              </a>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

export function DivergedForksList({feed = FEED}: {feed?: DownstreamFeed}): ReactNode {
  if (feed.status === 'unavailable') {
    return (
      <p className={styles.notice}>
        Diverged fork details are unavailable because this snapshot could not be loaded.
      </p>
    );
  }
  const diverged = feed.forks.filter((f) => f.classification === 'diverged');
  if (diverged.length === 0) {
    return <p className={styles.builderDesc}>No active forks with commits ahead of upstream were found in this snapshot.</p>;
  }
  return (
    <div className={page.grid}>
      {diverged.map((fork) => (
        <article className={styles.builderCard} key={`${fork.upstream_repo}:${fork.full_name}`}>
          <Heading as="h3" className={styles.builderName}>
            <a href={fork.html_url} rel="noopener noreferrer">
              {fork.full_name}
            </a>
          </Heading>
          <span className={styles.metaDetail}>
            Fork of {fork.upstream_repo} · Branch: {fork.branch} · {formatAheadBehind(fork)}
          </span>
          <span className={styles.metaDetail}>
            Forked: {formatIsoDate(fork.fork_date)} · Last push: {formatIsoDate(fork.last_push)}
          </span>
          <CommitAndFileDetails fork={fork} />
        </article>
      ))}
    </div>
  );
}

export function RepositoryForksTable({feed = FEED}: {feed?: DownstreamFeed}): ReactNode {
  return (
    <div className={styles.tableWrap}>
      <table>
        <caption>Fork summary across tracked tuna-os repositories</caption>
        <thead>
          <tr>
            <th scope="col">Repository</th>
            <th scope="col">Default branch</th>
            <th scope="col">Active forks</th>
            <th scope="col">Excluded forks</th>
            <th scope="col">Diverged</th>
            <th scope="col">Contribution vehicles</th>
            <th scope="col">Unavailable comparisons</th>
            <th scope="col">Archived</th>
          </tr>
        </thead>
        <tbody>
          {feed.repos.map((repo) => (
            <tr key={repo.repo}>
              <th scope="row">
                <a href={repo.html_url} rel="noopener noreferrer">
                  {repo.repo}
                </a>
              </th>
              <td>{repo.default_branch ?? 'Unavailable'}</td>
              <td>{repo.summary ? repo.summary.total_active.toLocaleString() : 'Unavailable'}</td>
              <td>{repo.excluded_count === null ? 'Unavailable' : repo.excluded_count.toLocaleString()}</td>
              <td>{repo.summary ? repo.summary.diverged.toLocaleString() : 'Unavailable'}</td>
              <td>{repo.summary ? repo.summary.contribution_vehicles.toLocaleString() : 'Unavailable'}</td>
              <td>{repo.summary ? repo.summary.unavailable.toLocaleString() : 'Unavailable'}</td>
              <td>{repo.summary ? repo.summary.archived.toLocaleString() : 'Unavailable'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DownstreamMethodology({curated = CURATED}: {curated?: CuratedConfig}): ReactNode {
  return (
    <div className={styles.methodology}>
      <p>
        This snapshot is built at build or refresh time by <code>scripts/build-downstream.mjs</code> using public GitHub repository and branch comparison APIs. Client pages load static committed JSON only and ship no GitHub tokens.
      </p>
      <p>
        Each non-archived fork is compared against its upstream default branch (or a curated downstream branch override in <code>src/data/downstream-curated.json</code>). Forks with commits ahead classify as diverged. Forks with zero commits ahead classify as contribution vehicles and appear only in aggregate counts. Maintainer forks listed in <code>excluded_owners</code> (including upstream-organisation forks such as <code>projectbluefin</code>) and opted-out owners are excluded from active counts; the Excluded forks column shows how many forks were left out. Archived forks are listed in the Archived column and not counted as active, and GitHub's reported fork total may differ slightly from the forks list, so counts here may not match it exactly. Excluded and active counts come from the committed snapshot and are refreshed weekly by the <code>update-contributors</code> workflow.
      </p>
      <p>
        When a repository fetch or branch comparison fails, its counts are labelled <code>Unavailable</code> and never filled with zero. Snapshots older than 14 days display a stale warning.
      </p>
      <p>
        Only public GitHub repository metadata is collected, with no contact scraping or email harvesting. Featured entries are opt-out friendly: fork owners can ask to be removed by{' '}
        <a href={curated.opt_out_url} rel="noopener noreferrer">
          opening an opt-out issue
        </a>{' '}
        or adding their login or repository to <code>opt_out</code> in <code>src/data/downstream-curated.json</code>.
      </p>
    </div>
  );
}

export default function DownstreamMetricsSection(): ReactNode {
  return (
    <>
      <DownstreamStatusAndSummary showFullPageLink />
      <Heading as="h3" className={styles.subHeading}>
        Featured downstream builders
      </Heading>
      <FeaturedBuilders headingAs="h4" />
      <Heading as="h3" className={styles.subHeading}>
        Methodology and opt-out
      </Heading>
      <DownstreamMethodology />
    </>
  );
}
