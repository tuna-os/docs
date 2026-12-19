---
title: Adoption metrics
---

The [adoption dashboard](/metrics) shows weekly estimates of TunaOS installations that send reports. It reads the [public JSON feed](pathname:///api/adoption). It does
not count unique people, downloads, or individual retention.

See the [downstream page](/downstream) and the [adoption dashboard](/metrics) for builders on TunaOS and fork counts from public GitHub data.

## Participation

Installed images enable reports by default once operators configure collection.
Your opt-out persists across image updates. These commands are only for adoption reports from TunaOS. Countme for distribution repositories has separate controls.
Use these commands:

```bash
sudo tunaos-countme status
sudo tunaos-countme enable
sudo tunaos-countme disable
```

Disable creates `/etc/tunaos/countme/disabled` and masks
`tunaos-countme.timer` and `tunaos-countme.service`. Live media and CI do not
participate. The client sends the image variant, flavor, architecture, and an
age bucket since the first eligible try. It sends no device ID or account.

Age starts at the first eligible try, not the installation date. A failed
request also starts this clock.

Cloudflare must process the IP address of each source to deliver reports. Application
storage contains aggregate counters, but database history can let an operator
reconstruct a report's category tuple. This does not promise absolute
anonymity.

Cloudflare automatically keeps database recovery history for up to
30 days. Counter deletion does not immediately erase this history. See
[Cloudflare database backups](https://developers.cloudflare.com/d1/reference/time-travel/).
Published aggregates remain public after you disable reports.

## Public data

Weeks start on Monday in UTC. The current week stays private. Counts round
down to multiples of ten. Counts from one to nine stay private; a category
with a small group has its whole margin suppressed. The collector publishes no category cross-tabs. Suppressed and unavailable values are not zero.

A published zero means no
reports; the collector suppresses counts from one to nine.

The dashboard warns when the latest closed week is absent or the feed is
more than 24 hours old. A fresh timestamp alone does not prove that the
publication schedule still runs. Degraded weeks can undercount. Offline systems, opt-outs, reinstalls, resets,
and automated reports also affect estimates. The dashboard gives ranges and
shares based on rounded counts, with tables for each available category.

## Website deployment

The website Worker serves `/api/adoption` before static assets. It fetches
`https://countme.tunaos.org/v1/metrics`. To use a test collector, set the
Worker variable `ADOPTION_METRICS_URL` to the HTTPS endpoint of a collector
that you trust. Do not put credentials, query strings, or visitor-controlled
values in that variable.

The proxy validates the public schema and closed weeks before it returns
JSON. The proxy copies no visitor cookies or headers. Cloudflare may add
transport headers; the collector does not read or store them. See
[Cloudflare’s header reference](https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-connecting-ip-in-worker-subrequests).
The proxy does not send the query strings of visitors to the collector.

Valid feeds cache for five minutes in browsers and fifteen minutes at the
edge. Invalid or unreachable feeds return HTTP 503 with no cache; the
interface shows that metrics are unavailable. It does not insert sample data.

You must deploy the collector separately from the website, with its database
migrations and publication schedule, before the dashboard can show data. See the
[source and deployment guide](https://github.com/tuna-os/tunaos/tree/main/services/countme).

The public category allowlist in `src/data/adoption-categories.json` comes
from `services/countme/src/allowlist.json` in tuna-os/tunaos. When supported
images change, regenerate it with `node scripts/sync-adoption-categories.mjs`
and the path to that file. The proxy rejects new categories until you update the website allowlist.

## Contributor metrics

The [adoption dashboard](/metrics#contributors) also shows how many unique
humans contribute each month across public `tuna-os` repositories.

- **What counts:** Each unique human account on GitHub with a pull request
  that merged in that UTC month. This includes all public `tuna-os`
  repositories, forks, and archived projects. It ignores pull requests that did
  not merge and commits from upstream forks.
- **Bot and agent filter:** GitHub App accounts (`[bot]` or API type `Bot`)
  and `-bot` logins stay in a separate table. Known automation and AI-agent
  accounts (`tuna-reef-hive`, `hanthor-hive-agent`, `dependabot`, `renovate`,
  and `github-actions`) stay separate too. They never enter human totals.
- **Snapshot schedule and privacy:** `scripts/build-contributor-metrics.mjs`
  writes `src/data/contributor-metrics.json` every Monday at 06:00 UTC through
  `.github/workflows/update-contributors.yml`. Browsers read the static file
  with no GitHub API calls and no tokens. The page adds no cookies or visitor
  analytics. Snapshots older than eight days show a stale warning, and missing
  data shows as `Unavailable`.

## Release downloads

The [adoption dashboard](/metrics#downloads) also shows download counts from the
GitHub Releases API for `tuna-os/media-writer`, `tuna-os/installer`,
`tuna-os/iso-builder`, `tuna-os/tunaOS`, and `tuna-os/wootc`.

Each repository uses an explicit filename allowlist for user installers and
ISOs. It skips draft releases, SPDX SBOM files, checksums, signature
files, boot files, and release images. The data file
`src/data/release-downloads.json` is regenerated manually with
`npm run release-downloads` (`scripts/build-release-downloads.mjs`); no workflow
writes to the repository and no API token reaches browser code. The
page marks missing or stale data as unavailable and never as zero.
