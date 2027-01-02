---
sidebar_position: 2
title: "bump-keeper"
---

An hourly user timer on karnataka. It merges dependency PRs (Renovate and
Dependabot) across tuna-os once their checks pass, and keeps one issue,
"Stuck dependency updates" in `tuna-os/.github`, listing those that have not
merged after 3 days.

It never merges a PR with no checks, a draft, a held label, or one Renovate
marks for review by hand. Private repos are left out of the public issue.
`~/bin/bump-keeper --dry-run` prints what it would do.

It uses the `gh` login on karnataka, so merges show as that account. It is not
a workflow because no org secret can merge across repos.

Install: copy `bump-keeper` to `~/bin/` and the units to
`~/.config/systemd/user/`, then `systemctl --user enable --now bump-keeper.timer`.
