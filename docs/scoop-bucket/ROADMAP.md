---
sidebar_position: 3
title: "Roadmap"
---

**Last updated:** 2026-12-08  
**Owner:** tuna-os  
**Mission:** Give Windows users a verified, current package-manager path to
TunaOS command-line tools.

## Current state

The bucket publishes one manifest, `bucket/bluefin-cli.json` (#196).
`bluefin-cli` is the
first declared producer and has shipped Windows amd64 and arm64 archives with
checksums since v0.10.6. The maintainer ruling on #4 makes the bucket own
publication with only the repository `GITHUB_TOKEN`:
`scripts/update_manifest.py` (#105) generates the manifest and checks its
freshness. `.github/workflows/publish-manifests.yml` (#116) runs it every six
hours and opens the manifest PR. Since #126 (2026-12-04) its runs start. The
first one opened #127 (`bluefin-cli` 0.15.9). A run that finds a newer release
opens a new manifest PR and closes the older one as superseded, so #127 and
# 132 (0.15.10) closed without a merge. Each run fails once the oldest release that
`main` lacks is more than 24 hours old.

The near-term objective is not catalog growth. It is proving one
complete install-and-update loop for `bluefin-cli`, with ownership and failure
signals that can be reused safely by later producers.

## Near term: launch the channel

| Outcome | Evidence required | Tracking | Status |
| --- | --- | --- | --- |
| Decide bucket publication ownership and credential model | Named owner, least-privilege write identity, and producer/consumer failure contract documented | #4 | Done: the bucket publishes with its own `GITHUB_TOKEN` ([`AGENTS.md`](https://github.com/tuna-os/scoop-bucket/blob/main/AGENTS.md)) |
| Publish the first `bluefin-cli` manifest | Manifest on `main` targets the current stable Windows amd64 and arm64 assets and passes repository validation | #14 | Done: [`bucket/bluefin-cli.json`](https://github.com/tuna-os/scoop-bucket/blob/main/bucket/bluefin-cli.json) (0.16.11, #196); #127 and #132 were superseded before a merge |
| Verify the user journey | Clean Windows amd64 run completes `scoop bucket add`, `scoop install bluefin-cli`, and `bluefin-cli --version` | #14 | Open |
| Make release drift visible | A declared stable upstream release older than 24 hours without a matching manifest produces an owner-visible failure | #116, #14 | Open: the publish run fails when `main` lags a release by more than 24 hours (#116); runs 47422011915 and 47495147511 failed that step while #127 was unmerged |

## Mid term: operate a dependable channel

After the launch evidence is recorded:

- Keep each declared stable package within 24 hours of its upstream release.
- Verify manifest URLs, hashes, architectures, and a clean install before
  promotion.
- Document rollback for a bad manifest and retain the prior working version.
- Review channel health monthly: package count, stale packages, failed
  publications, and verified installs.
- Admit another producer only after the `bluefin-cli` publication contract has
  survived at least two consecutive stable releases.

## Definition of healthy

The channel is healthy when it has at least one installable package, every
declared package matches an upstream stable release within 24 hours, and a
failed or skipped publication cannot remain silently green.

## Governance

Roadmap status changes must link to verifiable artifacts such as a manifest,
an upstream release, an automated freshness result, or an install transcript.
Technical implementation belongs in the relevant issue or pull request; this
document records user-visible outcomes and sequencing.

---
*Maintained by the strategist agent (ACMM L6 — full mode).*
