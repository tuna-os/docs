import {useEffect, useState, type ReactNode} from 'react';
import Heading from '@theme/Heading';
import {
  formatDownloadCount,
  releaseDownloadWarnings,
  summarizeReleaseDownloads,
} from '../../data/release-downloads.mjs';
import styles from './styles.module.css';

export type ReleaseAsset = {
  name: string;
  downloads: number;
  size: number;
};

export type ReleaseEntry = {
  tag: string;
  name: string;
  url: string;
  published_at: string | null;
  prerelease: boolean;
  total_downloads: number;
  assets: ReleaseAsset[];
};

export type RepoDownloadRecord = {
  id: string;
  repo: string;
  label: string;
  role: string;
  archived: boolean;
  status: 'available' | 'unavailable';
  error: string | null;
  pattern_description: string;
  excluded_description: string;
  release_count: number | null;
  total_downloads: number | null;
  excluded_asset_count: number | null;
  excluded_downloads: number | null;
  releases: ReleaseEntry[];
};

export type ReleaseDownloadsFeed = {
  schema: number;
  source: string;
  refresh_cadence: string;
  generated_at: string;
  status: 'available' | 'partial' | 'unavailable';
  repos: RepoDownloadRecord[];
};

export default function ReleaseDownloads({feed}: {feed: ReleaseDownloadsFeed | null}): ReactNode {
  const [selectedRepo, setSelectedRepo] = useState('all');
  const [now, setNow] = useState(0);

  useEffect(() => {
    setNow(Date.now());
  }, []);

  const evaluationNow = now || (feed?.generated_at ? Date.parse(feed.generated_at) : 0);
  const summary = summarizeReleaseDownloads(feed, evaluationNow);
  const warnings = now ? releaseDownloadWarnings(feed, now) : releaseDownloadWarnings(feed, evaluationNow);
  const repos = summary.valid && feed ? feed.repos : [];

  const filteredRepos =
    selectedRepo === 'all' ? repos : repos.filter((repo) => repo.id === selectedRepo);

  const releaseRows = filteredRepos
    .filter((repo) => repo.status === 'available')
    .flatMap((repo) =>
      repo.releases.map((release) => ({
        repoId: repo.id,
        repoSlug: repo.repo,
        repoArchived: repo.archived,
        release,
      })),
    )
    .sort((a, b) => {
      const ta = a.release.published_at ? Date.parse(a.release.published_at) : -Infinity;
      const tb = b.release.published_at ? Date.parse(b.release.published_at) : -Infinity;
      if (tb !== ta) return tb - ta;
      return b.release.tag.localeCompare(a.release.tag);
    });

  const selectedRecord = selectedRepo === 'all' ? null : repos.find((r) => r.id === selectedRepo) ?? null;

  return (
    <div className={styles.root}>
      <Heading as="h2" id="downloads">
        ISO and installer downloads
      </Heading>

      <div role="status" aria-live="polite" className={styles.notice}>
        {!summary.valid || summary.status === 'unavailable' || !feed ? (
          'Release download counts are unavailable. Missing data is not zero downloads.'
        ) : (
          <>
            Snapshot generated <time dateTime={feed.generated_at}>{new Date(feed.generated_at).toUTCString()}</time>.
            Refreshed {feed.refresh_cadence} from the GitHub Releases API. Draft releases and CI assets are excluded.
          </>
        )}
      </div>

      {warnings.map((warning) => (
        <p key={warning} role="status" className={`${styles.notice} ${styles.noticeWarn}`}>
          {warning}
        </p>
      ))}

      <div className={styles.summaryGrid}>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Total user-facing downloads</p>
          <p className={styles.statValue}>{formatDownloadCount(summary.totalDownloads)}</p>
          <p className={styles.statNote}>
            {summary.status === 'partial'
              ? `Partial sum across ${summary.availableRepos} of ${summary.totalRepos} repositories.`
              : summary.status === 'unavailable'
                ? 'Unavailable data is not counted as zero.'
                : 'Installer packages and historical prebuilt ISOs.'}
          </p>
        </div>

        <div className={styles.statCard}>
          <p className={styles.statLabel}>Releases with user assets</p>
          <p className={styles.statValue}>{formatDownloadCount(summary.totalReleases)}</p>
          <p className={styles.statNote}>Published non-draft releases matching asset allowlists.</p>
        </div>

        <div className={styles.statCard}>
          <p className={styles.statLabel}>Tracked repositories</p>
          <p className={styles.statValue}>
            {summary.valid ? `${summary.availableRepos} / ${summary.totalRepos}` : 'Unavailable'}
          </p>
          <p className={styles.statNote}>Repositories publishing TunaOS installers or ISOs.</p>
        </div>
      </div>

      {repos.length > 0 && (
        <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Download totals by repository">
          <table className={styles.table}>
            <caption>User-facing download totals by TunaOS repository</caption>
            <thead>
              <tr>
                <th scope="col">Repository</th>
                <th scope="col">Status</th>
                <th scope="col">Releases</th>
                <th scope="col">User-facing downloads</th>
                <th scope="col">Allowed asset pattern</th>
                <th scope="col">Excluded CI assets</th>
              </tr>
            </thead>
            <tbody>
              {repos.map((repo) => (
                <tr key={repo.id}>
                  <th scope="row">
                    <a href={`https://github.com/${repo.repo}/releases`} rel="noopener noreferrer">
                      {repo.label}
                    </a>
                    {repo.archived && <span className={styles.badge}>Archived</span>}
                    <p className={styles.roleText}>
                      <code>{repo.repo}</code>: {repo.role}
                    </p>
                  </th>
                  <td>{repo.status === 'available' ? 'Available' : 'Unavailable'}</td>
                  <td className={styles.mono}>{formatDownloadCount(repo.release_count)}</td>
                  <td className={styles.mono}>{formatDownloadCount(repo.total_downloads)}</td>
                  <td>
                    <code>{repo.pattern_description}</code>
                  </td>
                  <td>
                    {repo.status === 'available'
                      ? `${formatDownloadCount(repo.excluded_asset_count)} assets (${formatDownloadCount(repo.excluded_downloads)} downloads)`
                      : 'Unavailable'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {repos.length > 0 && (
        <>
          <Heading as="h3">Per-release downloads</Heading>
          <div className={styles.filterRow}>
            <label htmlFor="downloads-repo">Filter by repository</label>
            <select
              id="downloads-repo"
              value={selectedRepo}
              onChange={(event) => setSelectedRepo(event.target.value)}>
              <option value="all">All tracked repositories</option>
              {repos.map((repo) => (
                <option key={repo.id} value={repo.id}>
                  {repo.label} ({repo.repo})
                </option>
              ))}
            </select>
          </div>

          {selectedRecord?.status === 'unavailable' ? (
            <p role="status" className={`${styles.notice} ${styles.noticeWarn}`}>
              Download data for {selectedRecord.repo} is unavailable. Missing data is not zero downloads.
            </p>
          ) : releaseRows.length === 0 ? (
            <p className={styles.notice}>
              {summary.status === 'unavailable'
                ? 'Release download counts are unavailable. Missing data is not zero downloads.'
                : 'No published releases matched the user-facing asset allowlist for this selection.'}
            </p>
          ) : (
            <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Per-release download counts">
              <table className={styles.table}>
                <caption>Per-release user-facing asset downloads, newest first</caption>
                <thead>
                  <tr>
                    <th scope="col">Release</th>
                    <th scope="col">Repository</th>
                    <th scope="col">Published (UTC)</th>
                    <th scope="col">User-facing assets</th>
                    <th scope="col">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {releaseRows.map(({repoId, repoSlug, release}) => (
                    <tr key={`${repoId}:${release.tag}`}>
                      <th scope="row">
                        <a href={release.url} rel="noopener noreferrer">
                          {release.tag}
                        </a>
                        {release.prerelease && <span className={styles.badge}>Prerelease</span>}
                      </th>
                      <td>
                        <code>{repoSlug}</code>
                      </td>
                      <td className={styles.mono}>
                        {release.published_at ? release.published_at.slice(0, 10) : 'Unpublished'}
                      </td>
                      <td>
                        <ul className={styles.assetList}>
                          {release.assets.map((asset) => (
                            <li key={asset.name}>
                              <code>{asset.name}</code>: <span className={styles.mono}>{formatDownloadCount(asset.downloads)}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className={styles.mono}>{formatDownloadCount(release.total_downloads)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
