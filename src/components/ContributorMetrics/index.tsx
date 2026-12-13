import {useEffect, useState, type ReactNode} from 'react';
import Heading from '@theme/Heading';
import {
  formatMetricCount,
  summarizeContributorMetrics,
} from '../../data/contributor-metrics.mjs';
import styles from './styles.module.css';

export type ContributorMonth = {
  month: string;
  unique_humans: number;
  cumulative_humans: number;
  human_merged_prs: number;
  unique_bots: number;
  bot_merged_prs: number;
};

export type BotAccountRecord = {
  login: string;
  type: string;
  merged_prs: number;
  repos: string[];
};

export type ContributorMetricsFeed = {
  schema: number;
  org: string;
  methodology: string;
  refresh_cadence: string;
  generated_at: string;
  status: 'available' | 'partial' | 'unavailable';
  repo_scope: {
    total_repos: number | null;
    scanned_repos: number;
    failed_repos: Array<{repo: string; error: string}>;
  };
  totals: {
    unique_humans: number | null;
    human_merged_prs: number | null;
    unique_bots: number | null;
    bot_merged_prs: number | null;
    repos_with_human_prs: number | null;
  };
  months: ContributorMonth[];
  bot_accounts: BotAccountRecord[];
};

export default function ContributorMetrics({
  feed,
}: {
  feed: ContributorMetricsFeed | null;
}): ReactNode {
  const [now, setNow] = useState(0);

  useEffect(() => {
    setNow(Date.now());
  }, []);

  const evaluationNow = now || (feed?.generated_at ? Date.parse(feed.generated_at) : 0);
  const summary = summarizeContributorMetrics(feed, evaluationNow);
  const months = summary.months as ContributorMonth[];
  const botAccounts = summary.botAccounts as BotAccountRecord[];
  const latestMonth = months.at(-1) ?? null;
  const maxMonthlyHumans = Math.max(1, ...months.map((m) => m.unique_humans));

  return (
    <div className={styles.root}>
      <Heading as="h2">
        Human contributors
        {summary.status === 'unavailable' && <span className={styles.stateTag}>Unavailable</span>}
        {summary.status === 'partial' && <span className={styles.stateTag}>Partial</span>}
        {summary.stale && summary.status !== 'unavailable' && (
          <span className={styles.stateTag}>Stale</span>
        )}
      </Heading>
      <p>
        Unique human GitHub accounts with merged pull requests across public{' '}
        <code>{feed?.org ?? 'tuna-os'}</code> repositories, grouped by UTC merge month. Bot and
        AI-agent accounts are tracked separately and excluded from human counts.
      </p>

      {summary.status !== 'unavailable' && summary.generatedAt && (
        <div role="status" className={styles.notice}>
          Snapshot generated {new Date(summary.generatedAt).toUTCString()} across{' '}
          {formatMetricCount(summary.repoScope.scanned_repos)} of{' '}
          {formatMetricCount(summary.repoScope.total_repos)} public repositories. Refreshed weekly on
          Mondays at 06:00 UTC.
        </div>
      )}

      {summary.warnings.map((warning) => (
        <p key={warning} role="status" className={`${styles.notice} ${styles.noticeWarn}`}>
          {warning}
        </p>
      ))}

      <div className={styles.summaryGrid}>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Unique human contributors</p>
          <p className={styles.statValue}>{formatMetricCount(summary.totals.unique_humans)}</p>
          <p className={styles.statSub}>Distinct human accounts with merged PRs across the org</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Human merged PRs</p>
          <p className={styles.statValue}>{formatMetricCount(summary.totals.human_merged_prs)}</p>
          <p className={styles.statSub}>
            Across {formatMetricCount(summary.totals.repos_with_human_prs)} active repositories
          </p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>
            {latestMonth ? `Active humans (${latestMonth.month})` : 'Latest month active humans'}
          </p>
          <p className={styles.statValue}>
            {formatMetricCount(latestMonth ? latestMonth.unique_humans : null)}
          </p>
          <p className={styles.statSub}>
            {latestMonth
              ? `${formatMetricCount(latestMonth.human_merged_prs)} human merged PRs in UTC month`
              : 'Monthly breakdown unavailable'}
          </p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Bot &amp; agent PRs (excluded)</p>
          <p className={styles.statValue}>{formatMetricCount(summary.totals.bot_merged_prs)}</p>
          <p className={styles.statSub}>
            Across {formatMetricCount(summary.totals.unique_bots)} separated automation and agent
            accounts
          </p>
        </div>
      </div>

      {months.length > 0 && (
        <>
          <div className={styles.chart} aria-hidden="true">
            {months.map((m) => (
              <div
                key={m.month}
                className={styles.column}
                title={`${m.month}: ${m.unique_humans} unique human ${m.unique_humans === 1 ? 'contributor' : 'contributors'} (${m.human_merged_prs} human PRs; ${m.bot_merged_prs} bot/agent PRs excluded)`}
              >
                <div
                  className={styles.bar}
                  style={{
                    height: `${m.unique_humans === 0 ? 0 : Math.max(4, (m.unique_humans / maxMonthlyHumans) * 100)}%`,
                  }}
                />
              </div>
            ))}
          </div>
          <p className={styles.caption}>
            Monthly unique human contributors, oldest to newest. Months with zero human merged PRs
            render at height 0; unavailable data is never shown as zero. The table below has the
            same figures.
          </p>

          <div
            className={styles.tableWrap}
            tabIndex={0}
            role="region"
            aria-label="Monthly unique human contributors table"
          >
            <table>
              <caption>Monthly unique human contributors and excluded bot activity (UTC)</caption>
              <thead>
                <tr>
                  <th scope="col">Month (UTC)</th>
                  <th scope="col">Unique human contributors</th>
                  <th scope="col">Cumulative humans</th>
                  <th scope="col">Human merged PRs</th>
                  <th scope="col">Bot &amp; agent PRs (excluded)</th>
                </tr>
              </thead>
              <tbody>
                {[...months].reverse().map((m) => (
                  <tr key={m.month}>
                    <th scope="row">{m.month}</th>
                    <td>{formatMetricCount(m.unique_humans)}</td>
                    <td>{formatMetricCount(m.cumulative_humans)}</td>
                    <td>{formatMetricCount(m.human_merged_prs)}</td>
                    <td>{formatMetricCount(m.bot_merged_prs)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {botAccounts.length > 0 && (
        <div className={styles.subSection}>
          <Heading as="h3">Bot and agent accounts (excluded from human counts)</Heading>
          <p>
            These automation and AI-agent accounts merged pull requests in{' '}
            <code>{feed?.org ?? 'tuna-os'}</code> repositories and are counted separately from human
            contributors.
          </p>
          <div
            className={styles.tableWrap}
            tabIndex={0}
            role="region"
            aria-label="Excluded bot and agent accounts table"
          >
            <table>
              <caption>Excluded bot and AI-agent pull request accounts</caption>
              <thead>
                <tr>
                  <th scope="col">Account</th>
                  <th scope="col">GitHub type</th>
                  <th scope="col">Merged PRs</th>
                  <th scope="col">Repositories</th>
                </tr>
              </thead>
              <tbody>
                {botAccounts.map((bot) => (
                  <tr key={bot.login}>
                    <th scope="row">
                      <code>{bot.login}</code>
                    </th>
                    <td>{bot.type}</td>
                    <td>{formatMetricCount(bot.merged_prs)}</td>
                    <td>{formatMetricCount(bot.repos.length)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className={styles.methodology}>
        <Heading as="h3">Contributor methodology and refresh cadence</Heading>
        <ul>
          <li>
            <strong>Definition:</strong> Unique human GitHub accounts with at least one merged pull
            request across public <code>tuna-os</code> repositories (including forks and archived
            projects), grouped by the UTC month of <code>merged_at</code>.
          </li>
          <li>
            <strong>Why merged pull requests:</strong> Several <code>tuna-os</code> repositories are
            forked from upstream projects and carry pre-fork git commit history. Counting merged pull
            requests avoids misattributing inherited upstream commits to TunaOS. Unmerged pull
            requests and deleted/unknown authors (<code>ghost</code>, <code>unknown</code>) are
            excluded.
          </li>
          <li>
            <strong>Bot and agent handling:</strong> Accounts with API type <code>Bot</code>, a{' '}
            <code>[bot]</code> or <code>-bot</code> suffix, or a login on the automation/AI-agent
            list (including <code>tuna-reef-hive</code>, <code>hanthor-hive-agent</code>,{' '}
            <code>dependabot</code>, <code>renovate</code>, <code>github-actions</code>, and listed
            AI coding agents) are separated into their own table and never merged into human counts.
          </li>
          <li>
            <strong>Refresh cadence and privacy:</strong> <code>scripts/build-contributor-metrics.mjs</code>{' '}
            writes the static snapshot <code>src/data/contributor-metrics.json</code> weekly on
            Mondays at 06:00 UTC via <code>.github/workflows/update-contributors.yml</code>. Browsers
            read the committed snapshot with no client-side GitHub API calls, no tokens, and no
            visitor tracking. Snapshots older than 8 days are labelled stale, and unavailable data
            displays as <code>Unavailable</code> instead of <code>0</code>.
          </li>
        </ul>
      </div>
    </div>
  );
}
