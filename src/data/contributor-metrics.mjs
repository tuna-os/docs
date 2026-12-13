// Public schema, bot/agent classifier, aggregation, and warning helpers for
// contributor metrics on /metrics. Pure ES module with no runtime dependencies so
// both Node scripts/tests and the Docusaurus site can import it directly.

export const STALE_AFTER_MS = 8 * 86400000;

export const METHODOLOGY_ID = 'merged-prs-utc-month-v1';

export const BOT_EXACT_LOGINS = new Set(
  [
    // Org automation and Hive agent deployments
    'tuna-reef-hive',
    'hanthor-hive-agent',
    'hivecommons-hive',
    'hive',
    // Dependency and CI automation
    'renovate',
    'renovate-bot',
    'dependabot',
    'github-actions',
    'codecov',
    'codecov-io',
    'mergify',
    'mergify-bot',
    'bors',
    'bors-bot',
    'greenkeeper',
    'greenkeeper-bot',
    'allcontributors',
    'all-contributors',
    'pre-commit-ci',
    'semantic-release-bot',
    // AI coding agents that open PRs under their own login
    'claude',
    'claude-bot',
    'claude-code-bot',
    'copilot',
    'copilot-sweeper',
    'sweep',
    'sweep-bot',
    'devin',
    'devin-ai',
    'cursor',
    'cursor-bot',
    'codex',
    'gemini-cli',
    'goose',
    'aider',
    'opencode',
    'kilocode',
    'antigravity',
    'antigravity-google-bot',
  ].map((s) => s.toLowerCase()),
);

const UNKNOWN_LOGINS = new Set(['ghost', 'unknown']);

export function parseExtraBotLogins(raw) {
  return new Set(
    String(raw ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}

/**
 * Classify a GitHub account into 'human', 'bot', or 'unknown'.
 * Bot/agent accounts are never classified as human.
 */
export function classifyContributor(login, type, extraBotLogins = null) {
  if (!login || typeof login !== 'string') return 'unknown';
  const lower = login.trim().toLowerCase();
  if (!lower || UNKNOWN_LOGINS.has(lower)) return 'unknown';
  if (type === 'Bot') return 'bot';
  if (lower.endsWith('[bot]') || /-bot$/.test(lower)) return 'bot';
  if (BOT_EXACT_LOGINS.has(lower)) return 'bot';
  if (extraBotLogins && extraBotLogins.has(lower)) return 'bot';
  return 'human';
}

export function isHumanContributor(login, type, extraBotLogins = null) {
  return classifyContributor(login, type, extraBotLogins) === 'human';
}

function keysMatch(value, expected) {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).sort().join() === [...expected].sort().join()
  );
}

function assertTimestamp(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value) ||
    !Number.isFinite(Date.parse(value))
  ) {
    throw Error('Invalid generated_at timestamp');
  }
}

function assertNonNegInt(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw Error(`Invalid ${label}`);
  }
}

function monthRange(firstMonth, lastMonth) {
  const [startYear, startMon] = firstMonth.split('-').map(Number);
  const [endYear, endMon] = lastMonth.split('-').map(Number);
  const out = [];
  let y = startYear;
  let m = startMon;
  while (y < endYear || (y === endYear && m <= endMon)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

function accountKey(user) {
  if (Number.isSafeInteger(user.id)) return `id:${user.id}`;
  return `login:${user.login.trim().toLowerCase()}`;
}

/**
 * Aggregate per-repository closed PRs into monthly and org-wide human
 * contributor metrics, keeping bot/agent accounts strictly separate.
 */
export function aggregateContributorMetrics(perRepo, options = {}) {
  const org = options.org || 'tuna-os';
  const generatedAt = options.generatedAt || new Date().toISOString();
  assertTimestamp(generatedAt);
  const refreshCadence = options.refreshCadence || 'weekly';
  const extraBotLogins =
    options.extraBotLogins instanceof Set
      ? options.extraBotLogins
      : parseExtraBotLogins(options.extraBotLogins);

  const records = Array.isArray(perRepo) ? perRepo : [];
  const failedRepos = [];
  let scannedRepos = 0;

  for (const entry of records) {
    if (entry?.status === 'unavailable') {
      failedRepos.push({
        repo: String(entry.repo || 'unknown'),
        error: String(entry.error || 'Repository fetch failed'),
      });
    } else if (entry && typeof entry.repo === 'string') {
      scannedRepos += 1;
    }
  }

  const totalRepos =
    options.totalRepos === null
      ? null
      : Number.isSafeInteger(options.totalRepos)
        ? options.totalRepos
        : scannedRepos + failedRepos.length;

  if (options.unavailable || totalRepos === null || (records.length > 0 && scannedRepos === 0)) {
    return {
      schema: 1,
      org,
      methodology: METHODOLOGY_ID,
      refresh_cadence: refreshCadence,
      generated_at: generatedAt,
      status: 'unavailable',
      repo_scope: {
        total_repos: totalRepos,
        scanned_repos: 0,
        failed_repos: failedRepos,
      },
      totals: {
        unique_humans: null,
        human_merged_prs: null,
        unique_bots: null,
        bot_merged_prs: null,
        repos_with_human_prs: null,
      },
      months: [],
      bot_accounts: [],
    };
  }

  const seenPulls = new Set();
  const orgHumans = new Set();
  const reposWithHumanPrs = new Set();
  const byMonth = new Map();
  const botAccounts = new Map();
  let humanMergedPrs = 0;
  let botMergedPrs = 0;

  const ensureMonth = (month) => {
    let bucket = byMonth.get(month);
    if (!bucket) {
      bucket = {
        humans: new Set(),
        human_merged_prs: 0,
        bots: new Set(),
        bot_merged_prs: 0,
      };
      byMonth.set(month, bucket);
    }
    return bucket;
  };

  for (const entry of records) {
    if (!entry || entry.status === 'unavailable') continue;
    const repoName = entry.repo;
    for (const pull of entry.pulls ?? []) {
      if (!pull || !pull.merged_at || !Number.isSafeInteger(pull.id) || seenPulls.has(pull.id)) {
        continue;
      }
      const mergedMs = Date.parse(pull.merged_at);
      if (!Number.isFinite(mergedMs)) continue;
      const month = new Date(mergedMs).toISOString().slice(0, 7);
      seenPulls.add(pull.id);

      const user = pull.user;
      const kind = classifyContributor(user?.login, user?.type, extraBotLogins);
      if (kind === 'human') {
        const key = accountKey(user);
        const bucket = ensureMonth(month);
        bucket.humans.add(key);
        bucket.human_merged_prs += 1;
        orgHumans.add(key);
        reposWithHumanPrs.add(repoName);
        humanMergedPrs += 1;
      } else if (kind === 'bot') {
        const botKey = user.login.trim().toLowerCase();
        const bucket = ensureMonth(month);
        bucket.bots.add(botKey);
        bucket.bot_merged_prs += 1;
        botMergedPrs += 1;

        const existingBot = botAccounts.get(botKey);
        if (existingBot) {
          existingBot.merged_prs += 1;
          if (!existingBot.repos.includes(repoName)) existingBot.repos.push(repoName);
        } else {
          botAccounts.set(botKey, {
            login: user.login,
            type: user.type === 'Bot' ? 'Bot' : 'User',
            merged_prs: 1,
            repos: [repoName],
          });
        }
      }
    }
  }

  const allMonths = [...byMonth.keys()].sort();
  const generatedMonth = generatedAt.slice(0, 7);
  const timeline =
    allMonths.length > 0
      ? monthRange(allMonths[0], allMonths[allMonths.length - 1] > generatedMonth ? allMonths[allMonths.length - 1] : generatedMonth)
      : [];

  const cumulativeHumans = new Set();
  const months = timeline.map((month) => {
    const bucket = byMonth.get(month);
    if (bucket) {
      for (const h of bucket.humans) cumulativeHumans.add(h);
    }
    return {
      month,
      unique_humans: bucket ? bucket.humans.size : 0,
      cumulative_humans: cumulativeHumans.size,
      human_merged_prs: bucket ? bucket.human_merged_prs : 0,
      unique_bots: bucket ? bucket.bots.size : 0,
      bot_merged_prs: bucket ? bucket.bot_merged_prs : 0,
    };
  });

  const sortedBots = [...botAccounts.values()]
    .map((b) => ({...b, repos: [...b.repos].sort()}))
    .sort((a, b) => b.merged_prs - a.merged_prs || a.login.localeCompare(b.login));

  return {
    schema: 1,
    org,
    methodology: METHODOLOGY_ID,
    refresh_cadence: refreshCadence,
    generated_at: generatedAt,
    status: failedRepos.length > 0 ? 'partial' : 'available',
    repo_scope: {
      total_repos: totalRepos,
      scanned_repos: scannedRepos,
      failed_repos: failedRepos,
    },
    totals: {
      unique_humans: orgHumans.size,
      human_merged_prs: humanMergedPrs,
      unique_bots: sortedBots.length,
      bot_merged_prs: botMergedPrs,
      repos_with_human_prs: reposWithHumanPrs.size,
    },
    months,
    bot_accounts: sortedBots,
  };
}

export function validateContributorMetrics(feed, now = Date.now()) {
  if (
    !keysMatch(feed, [
      'schema',
      'org',
      'methodology',
      'refresh_cadence',
      'generated_at',
      'status',
      'repo_scope',
      'totals',
      'months',
      'bot_accounts',
    ])
  ) {
    throw Error('Invalid contributor metrics fields');
  }
  if (feed.schema !== 1 || feed.methodology !== METHODOLOGY_ID) {
    throw Error('Unknown contributor metrics methodology');
  }
  if (typeof feed.org !== 'string' || !feed.org) throw Error('Invalid org');
  if (typeof feed.refresh_cadence !== 'string' || !feed.refresh_cadence) {
    throw Error('Invalid refresh_cadence');
  }
  assertTimestamp(feed.generated_at);
  if (now > 0 && Date.parse(feed.generated_at) > now + 300000) {
    throw Error('Future contributor snapshot');
  }
  if (!['available', 'partial', 'unavailable'].includes(feed.status)) {
    throw Error('Invalid contributor metrics status');
  }

  if (!keysMatch(feed.repo_scope, ['total_repos', 'scanned_repos', 'failed_repos'])) {
    throw Error('Invalid repo_scope');
  }
  const scope = feed.repo_scope;
  assertNonNegInt(scope.scanned_repos, 'scanned_repos');
  if (!Array.isArray(scope.failed_repos)) throw Error('Invalid failed_repos');
  for (const failed of scope.failed_repos) {
    if (
      !keysMatch(failed, ['repo', 'error']) ||
      typeof failed.repo !== 'string' ||
      !failed.repo ||
      typeof failed.error !== 'string'
    ) {
      throw Error('Invalid failed_repos entry');
    }
  }

  if (
    !keysMatch(feed.totals, [
      'unique_humans',
      'human_merged_prs',
      'unique_bots',
      'bot_merged_prs',
      'repos_with_human_prs',
    ])
  ) {
    throw Error('Invalid totals fields');
  }

  if (!Array.isArray(feed.months) || !Array.isArray(feed.bot_accounts)) {
    throw Error('Invalid months or bot_accounts');
  }

  if (feed.status === 'unavailable') {
    if (scope.total_repos !== null) assertNonNegInt(scope.total_repos, 'total_repos');
    if (scope.scanned_repos !== 0) throw Error('Unavailable snapshot cannot claim scanned repos');
    for (const key of Object.keys(feed.totals)) {
      if (feed.totals[key] !== null) throw Error('Unavailable totals must be null');
    }
    if (feed.months.length !== 0 || feed.bot_accounts.length !== 0) {
      throw Error('Unavailable snapshot must not carry synthetic counts');
    }
    return feed;
  }

  assertNonNegInt(scope.total_repos, 'total_repos');
  if (feed.status === 'available' && (scope.failed_repos.length !== 0 || scope.total_repos !== scope.scanned_repos)) {
    throw Error('Available status disagrees with repo_scope');
  }
  if (feed.status === 'partial' && (scope.failed_repos.length === 0 || scope.scanned_repos === 0)) {
    throw Error('Partial status disagrees with repo_scope');
  }
  if (scope.scanned_repos + scope.failed_repos.length > scope.total_repos) {
    throw Error('Repo counts exceed total_repos');
  }

  for (const [key, val] of Object.entries(feed.totals)) {
    assertNonNegInt(val, key);
  }
  if (feed.totals.repos_with_human_prs > scope.scanned_repos) {
    throw Error('repos_with_human_prs exceeds scanned_repos');
  }

  let prevMonth = '';
  let prevCumulative = 0;
  let sumHumanPrs = 0;
  let sumBotPrs = 0;

  for (const m of feed.months) {
    if (
      !keysMatch(m, [
        'month',
        'unique_humans',
        'cumulative_humans',
        'human_merged_prs',
        'unique_bots',
        'bot_merged_prs',
      ])
    ) {
      throw Error('Invalid month fields');
    }
    if (typeof m.month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(m.month)) {
      throw Error('Invalid month format');
    }
    if (prevMonth && m.month <= prevMonth) throw Error('Months must be strictly ascending');
    prevMonth = m.month;

    assertNonNegInt(m.unique_humans, 'unique_humans');
    assertNonNegInt(m.cumulative_humans, 'cumulative_humans');
    assertNonNegInt(m.human_merged_prs, 'human_merged_prs');
    assertNonNegInt(m.unique_bots, 'unique_bots');
    assertNonNegInt(m.bot_merged_prs, 'bot_merged_prs');

    if (m.unique_humans > feed.totals.unique_humans) {
      throw Error('Monthly unique_humans exceeds org total');
    }
    if (m.cumulative_humans < prevCumulative || m.cumulative_humans > feed.totals.unique_humans) {
      throw Error('Invalid cumulative_humans progression');
    }
    if (m.unique_humans > m.cumulative_humans) {
      throw Error('unique_humans exceeds cumulative_humans');
    }
    if (m.unique_humans > m.human_merged_prs) {
      throw Error('unique_humans cannot exceed human_merged_prs');
    }
    if (m.unique_bots > m.bot_merged_prs) {
      throw Error('unique_bots cannot exceed bot_merged_prs');
    }
    prevCumulative = m.cumulative_humans;
    sumHumanPrs += m.human_merged_prs;
    sumBotPrs += m.bot_merged_prs;
  }

  if (sumHumanPrs !== feed.totals.human_merged_prs) {
    throw Error('Monthly human_merged_prs sum disagrees with totals');
  }
  if (sumBotPrs !== feed.totals.bot_merged_prs) {
    throw Error('Monthly bot_merged_prs sum disagrees with totals');
  }
  const lastCumulative = feed.months.length > 0 ? feed.months[feed.months.length - 1].cumulative_humans : 0;
  if (lastCumulative !== feed.totals.unique_humans) {
    throw Error('Final cumulative_humans disagrees with total unique_humans');
  }

  let botPrSum = 0;
  for (const bot of feed.bot_accounts) {
    if (!keysMatch(bot, ['login', 'type', 'merged_prs', 'repos'])) {
      throw Error('Invalid bot_accounts entry fields');
    }
    if (typeof bot.login !== 'string' || !bot.login) throw Error('Invalid bot login');
    if (typeof bot.type !== 'string' || !bot.type) throw Error('Invalid bot type');
    assertNonNegInt(bot.merged_prs, 'bot merged_prs');
    if (bot.merged_prs <= 0) throw Error('Bot merged_prs must be positive');
    if (!Array.isArray(bot.repos) || bot.repos.length === 0 || !bot.repos.every((r) => typeof r === 'string' && r)) {
      throw Error('Invalid bot repos');
    }
    botPrSum += bot.merged_prs;
  }
  if (botPrSum !== feed.totals.bot_merged_prs || feed.bot_accounts.length !== feed.totals.unique_bots) {
    throw Error('bot_accounts disagrees with bot totals');
  }

  return feed;
}

export function formatMetricCount(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Unavailable';
  return value.toLocaleString('en-US');
}

export function contributorMetricsWarnings(feed, now = Date.now()) {
  if (!feed) {
    return ['Contributor metrics are unavailable. Missing data is not zero contributor activity.'];
  }
  try {
    validateContributorMetrics(feed, now);
  } catch {
    return ['Contributor metrics are unavailable. Missing data is not zero contributor activity.'];
  }

  const warnings = [];
  if (feed.status === 'unavailable') {
    warnings.push('Contributor metrics are unavailable. Missing data is not zero contributor activity.');
    return warnings;
  }
  if (feed.status === 'partial') {
    const failed = feed.repo_scope.failed_repos.length;
    warnings.push(
      `Contributor data is partial: ${failed} repository ${failed === 1 ? 'fetch' : 'fetches'} failed (${feed.repo_scope.scanned_repos} of ${feed.repo_scope.total_repos} scanned). Counts are a lower bound across reachable repositories.`,
    );
  }
  if (now > 0 && now - Date.parse(feed.generated_at) > STALE_AFTER_MS) {
    warnings.push('This contributor snapshot is more than 8 days old. Counts may be stale.');
  }
  return warnings;
}

export function summarizeContributorMetrics(feed, now = Date.now()) {
  if (!feed) {
    return {
      valid: false,
      status: 'unavailable',
      stale: false,
      warnings: contributorMetricsWarnings(null, now),
      totals: {
        unique_humans: null,
        human_merged_prs: null,
        unique_bots: null,
        bot_merged_prs: null,
        repos_with_human_prs: null,
      },
      months: [],
      botAccounts: [],
      repoScope: {total_repos: null, scanned_repos: 0, failed_repos: []},
      generatedAt: null,
    };
  }
  try {
    validateContributorMetrics(feed, now || Date.parse(feed.generated_at));
  } catch {
    return {
      valid: false,
      status: 'unavailable',
      stale: false,
      warnings: contributorMetricsWarnings(null, now),
      totals: {
        unique_humans: null,
        human_merged_prs: null,
        unique_bots: null,
        bot_merged_prs: null,
        repos_with_human_prs: null,
      },
      months: [],
      botAccounts: [],
      repoScope: {total_repos: null, scanned_repos: 0, failed_repos: []},
      generatedAt: null,
    };
  }

  const evaluationNow = now || Date.parse(feed.generated_at);
  const stale = evaluationNow - Date.parse(feed.generated_at) > STALE_AFTER_MS;
  return {
    valid: true,
    status: feed.status,
    stale,
    warnings: contributorMetricsWarnings(feed, evaluationNow),
    totals: feed.totals,
    months: feed.months,
    botAccounts: feed.bot_accounts,
    repoScope: feed.repo_scope,
    generatedAt: feed.generated_at,
  };
}
