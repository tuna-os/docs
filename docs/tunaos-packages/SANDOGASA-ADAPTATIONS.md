---
sidebar_position: 18
title: "Tooling adapted from sandogasa"
---

[slopfest/sandogasa](https://github.com/slopfest/sandogasa) is a Rust
workspace of Fedora/CentOS/Debian tools for package work (Apache-2.0 OR MIT).
Several of its tools solve, in mature form, problems that the factory
met one by one. Each adaptation below ties to a factory incident that
came before it. We rewrote the ideas and algorithms in this
repository's Python and did not link binaries. The algorithms are
small, and the factory already reads its own repo metadata. A Rust
toolchain dependency for CI-side checks would cost more than it saves.

License: sandogasa has two licenses, Apache-2.0 OR MIT. Both let us
rewrite and adapt it here. The per-file docstrings record the origin.
We copied the test vectors for the version comparator verbatim.

## What was adapted, and from where

| Factory piece | Adapted from | The incident it pins |
| --- | --- | --- |
| `scripts/rpm_vercmp.py` — librpm's rpmvercmp with `~`/`^`, EVR compare, constraint check | `sandogasa-rpmvercmp` crate (vectors carried over) | `FACTORY-STATUS.md` measures presence, not freshness; every version-aware check below needs this primitive |
| `scripts/preflight-buildrequires.py` `version_blocked` | ebranch `BlockedByBase` | libnotify `>= 0.8.7` unsatisfiable on both arches, found by mock 2.5 h in, twice (#480) |
| `scripts/preflight-buildrequires.py` `runtime_unsatisfied` | ebranch `check_installability` | gtkgreet → greetd, xfce4-pulseaudio-plugin → pulseaudio: runtime holes found at clean-install time after a 53-minute build (#480) |
| `scripts/check-published-hygiene.py` | hs-relmon `dupe-subpkgs` + `file-conflicts` | the createrepo_c `--update` stale-entry class (#358); 107 same-NEVRA pairs with differing checksums on xfce/10-stream (#471) |
| `scripts/check-reverse-deps.py` + the NEVER BREAK RDEPS gate in `publish-rpm-wave.sh` | ebranch `check-update` | the gnome50 bootstrap glib2 `Obsoletes` hijacking AppStream (run 32405815822); publishing a libnotify the factory could no longer rebuild |
| `scripts/extract-buildroot-manifest.py` + `scripts/diff-buildroots.py`, recorded per package by `build-chain.sh` into `artifacts/buildroots/` | koji-diff | the #480 libnotify buildroot diagnosis, reconstructed from issue comments when mock's root.log had the answer |
| `scripts/collect-cell-throughput.py` | koji-lag's measure-from-metadata approach | `docs/hummingbird-throughput.md` was a one-off hand scrape (it found concurrency 1.0 with `--jobs 2`); now re-runnable against any cell log |

## One level of support across targets

sandogasa itself centers on Fedora/CentOS, so a direct port would have
bolted an EL-focused toolset onto a multi-target factory. We built the
adaptations on a format-neutral layer, `scripts/repo_index.py`. It has one index shape for every reader
(rpm-md primary.xml, flat-APT Packages, pacman .db). It also has one
version comparator per format — `rpm_vercmp`, `deb_version` (validated against real
`dpkg --compare-versions`, 900/900 pairs), and libalpm's variant in
`pacman_db`. The comparators provably disagree on real versions, so no
format is ever judged with another's ruler.
`tests/test_target_tooling_parity.py` is the enforcement: a format
declared in `manifests/package-factory.yaml` without a reader, a
comparator, a publish gate, and a buildroot record is a red test.

| Capability | rpm (el10/fedora/hummingbird/tumbleweed) | deb (ubuntu/debian) | pkg.tar.zst (arch) |
| --- | --- | --- | --- |
| index reader + version comparator | ✅ | ✅ | ✅ |
| served-index hygiene | ✅ | ✅ (no file lists in flat APT → file-conflict check inert, said in-tool) | ✅ once a `published_index` is declared |
| reverse-dep publish gate | ✅ `publish-rpm-wave.sh` | ✅ `publish-tideforge-debs.yml` (old-vs-new Packages) | ✅ `publish-tideforge-arch.yml` (old-vs-new .db) |
| buildroot manifests + differ | ✅ mock root.log / installed_pkgs | ✅ dpkg-query after build-dep | — no arch build chain exists yet; the differ already parses any manifest a future one writes |
| build/version/runtime preflight | ✅ (gap-engine manifests) | measured by the deb backport gap engine (`measure-deb-backport-gap.py`, pre-existing) | — no chain to preflight yet |
| throughput timers | ✅ mock's own timers | — the deb chain logs no per-package timer; add one there before extending the tool | — |

## Where each runs

- **Preflight** (`preflight-buildrequires.py`): a manual gate that you
  run before you start a chain. One run answers build-time
  satisfiability, version constraints, and runtime installability.
- **Hygiene** (`check-published-hygiene.py`): run it ad hoc or on a
  schedule. It reads the same `published_index` contract that every
  buildroot reads, for every format, through `repo_index`. A clean
  report therefore covers the *combination* of prefixes that a
  buildroot sees. The first live run found 8 problems on el10: both
  prefixes served the gtk-layer-shell and xfconf families. The
  hummingbird and both deb targets were clean.
- **Reverse-dep gates**: every publish path refuses a publish that
  breaks what the repo already serves. The check runs fully locally.
  The rpm gate runs inside `publish-rpm-wave.sh` (staged repodata
  against the synced-down tree). The deb and arch publishers rebuild
  their whole index in place. They compare old and new
  (`check-index-regression.py`) with native rules: apt's
  highest-version candidate and `|` alternatives on deb, and libalpm
  order on arch. All gates are differential by design. Only what a
  publish *newly* breaks counts, so distro-archive dependencies
  outside the view never add noise. The blind spots all lean lenient.
  Each script documents them.
- **Buildroot manifests**: the rpm chains record the buildroot that
  mock resolved. You opt in with `BUILDROOT_MANIFESTS`, which the
  cell runner sets. The chains write to `artifacts/buildroots/`. The
  deb chain records a dpkg-query snapshot after every `build-dep`
  into its uploaded `buildroots/`. One differ reads both conventions.
- **Throughput**: run it by hand on the job log of a cell that you
  downloaded. Use it when the 6-hour-ceiling work needs numbers.

## What was considered and NOT adapted

Recorded so the next reader does not re-survey the same ground:

- The forge/bureaucracy tooling (Bodhi, Bugzilla, FESCo, Pagure ACLs,
  meetbot, activity reports) has no counterpart in this factory's
  problem space.
- `dbranch` assumes Debian's dist-git/PPA workflow; the deb side here
  is the backport chain (`backport-deb-chain.yml`), a different shape.
- We did not copy ebranch's `fedrq` shell-outs. The factory already
  reads primary.xml itself. A run-time dependency on a Fedora-packaged
  query tool would not work in the deb and arch legs.
- koji-lag's SQLite store is the right shape if throughput collection
  ever runs on a schedule. For on-demand use, a stateless read of one
  log is enough and simpler.
