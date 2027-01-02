---
sidebar_position: 12
title: "Targeting Hummingbird"
---

What "build for Hummingbird" means in this repository, stated once with the
measurements behind it, so the same facts stop being re-derived from
version strings.  Written 2026-09-02 after comparing this factory with
[projectbluefin/utah-packages](https://github.com/projectbluefin/utah-packages),
which built GNOME 51 for Hummingbird in a fraction of the time this
repository has spent on it.  Every number below came out of a real
`primary.xml`; the reproduction is
`scripts/check-hummingbird-installability.py` and
`scripts/gap_engine.py --catalog manifests/hummingbird-desktops.yaml`.

**Hummingbird's own documentation is authoritative** over anything here.
When the two disagree, theirs wins and this file is the bug
([https://hummingbird-project.io/docs/](https://hummingbird-project.io/docs/), [https://gitlab.com/redhat/hummingbird](https://gitlab.com/redhat/hummingbird)).

## 1. What Hummingbird is, by ABI

Indexes read 2026-09-02, x86_64 (`primary.xml` sha256 prefixes:
public-hummingbird `5c75eb01881b`, Fedora 44 `c48e47563bbf`, Rawhide
`8daf5868c675`):

| package | hummingbird | fedora 44 | rawhide |
|---|---|---|---|
| glibc | 2.43-8.4.hum1 | 2.43-2.fc44 | 2.44.9000-1.fc46 |
| openssl-libs | 3.5.8-0.1.hum1 (`libcrypto.so.3`) | 3.5.5-1.fc44 (`.so.3`) | 4.0.2-1.fc46 (**`.so.4`**) |
| python3 | 3.14.7-1.hum1 | 3.14.3-2.fc44 | 3.15.0~rc1-1.fc45 |
| perl-libs | 5.42.2-525.hum1 | 5.42.1-523.fc44 | 5.44.0-527.fc45 |
| libxml2 | 2.15.3-0.1.4.hum1 | 2.12.10-6.fc44 | 2.13.9-4.fc45 |
| glib2 | 2.89.3-1.hum1 | 2.88.0-1.fc44 | 2.89.4-1.fc46 |
| harfbuzz | 14.3.1-1.hum1 | 12.3.2-1.fc44 | 14.4.0-1.fc46 |

Two things are true at once, and the 2026-08-06 measurement
(`docs/hummingbird-desktop-gap.md`, Finding 1) saw only the first:

- The packages Hummingbird **rebuilds** (glib2, harfbuzz, gcc, rust, meson)
  are at Rawhide's versions.  That is why "30 of 38 core packages match
  Rawhide" was a true sentence.
- The packages that **define the ABI** -- glibc, openssl, python, perl -- are
  Fedora 44's.  Hummingbird is an overlay of rebuilt packages on a pinned
  Fedora release; its own container repository maps the "rawhide" variant to
  `fedora-44.repo` (`redhat/hummingbird/containers`, `images/variables.yml`),
  and its `mock/mock.cfg` composes the build root from that release's
  repositories with the Hummingbird Pulp repos shadowing them by priority.

So the build root is **Fedora 44 plus public-hummingbird at higher
priority**.  That is what Hummingbird builds in, what utah-packages builds
in, and -- since 2026-09-02 -- what `mock/hummingbird-ci*.cfg` builds in.

## 2. What the Rawhide root cost

The Rawhide root was not a harmless approximation.  Read off our own
published prefix, `repo.tunaos.org/hummingbird/20251124-x86_64` (index
`dacef1b3b4c9…`, 8738 binaries):

```
libm.so.6(GLIBC_2.44)(64bit)   needed by gstreamer1-plugins-good, libavutil-free, zvbi
```

Those three were built, signed, published, and cannot install on the target
they were built for: Hummingbird's glibc is 2.43.  utah-packages hit the
same class one soname over (`gnome-shell` built on Rawhide needing
`libcrypto.so.4`) and documented it as the reason for the Fedora 44 root.
The three interpreter pins the old config carried (`[fedora-44-python]`,
`[fedora-44-perl]`, `[fedora-44-mpich]`, each an `includepkgs` list) were
patching Fedora 44 back in one namespace at a time, and each said "remove
when Hummingbird catches up with Rawhide".  It was never going to.

## 3. Does what we publish resolve on Hummingbird?

The question a consumer image asks, and the one utah-packages gates its
publish on (it runs the consumer transaction inside the bootc-os image with
only Hummingbird and its factory enabled).  Static answer, 2026-09-02, roots
from `manifests/hummingbird-desktops.yaml`, closure over
public-hummingbird ∪ the named repository, nothing pre-installed:

| repositories enabled | gnome roots absent | closure | unresolved capabilities |
|---|---|---|---|
| hummingbird alone | 53 of 58 | 94 | 5 |
| hummingbird + **utah-packages** (Pages mirror, 421 binaries) | 33 | 208 | 185 |
| hummingbird + **tunaos-hummingbird** (8738 binaries) | 3 | 602 | **30** |
| hummingbird + Fedora 44 (if a consumer enabled it) | 0 | 695 | 0 |

Per desktop, against our prefix: gnome 30 unresolved, kde 25, cosmic 9,
niri 28, xfce 18 -- **no desktop is resolvable today**, and the blockers are
concrete (`scripts/check-hummingbird-installability.py` prints them):

- the GLIBC_2.44 leak above (gnome, kde, cosmic all reach it);
- `gdm` requires `gnome50-el10-compat`, an EL10-only package, because
  `src/gnome-51` is a byte copy of `src/gnome-50` (#537);
- `gtk4` requires `libgstplay-1.0.so.0` and nothing ships
  `gstreamer1-plugins-bad-free` (#540);
- libraries the closure needs and the chain has not produced: libcanberra,
  evolution-data-server (`libecal`, `libedataserver`), webkitgtk6.0,
  libosinfo, samba (`libsmbclient`), udisks2, libvorbis, poppler-data;
- roots in neither repository: `fprintd-pam`, `gnome-disk-utility`,
  `gnome-user-share`.

Two readings of that table matter more than the counts.  First, the
utah-packages row is **not** evidence that utah's approach fails: its Pages
mirror lags the OCI image utah consumes, and its consumer contract is
Bluefin's list, not this catalog's 58 roots.  Second, the Fedora 44 row is
the shape of the shortcut: a Hummingbird image that enabled Fedora 44
would resolve GNOME 50 entirely, modulo the name conflicts the walk cannot
see (`libxml2` 2.12 vs 2.15 under one name).  This factory exists because
consumer images do not enable Fedora 44; that row is the ceiling, not the
plan.

`scripts/check-hummingbird-installability.py` runs daily
(`.github/workflows/hummingbird-installability.yml`), advisory, per arch.
It becomes a gate the day a desktop first resolves. Since §10 it is also
a *ratchet* on the publish path. This does not wait for that day:
a wave may fix blockers, but it may not add one.

## 4. What utah-packages does differently, and what this repository took

| | utah-packages | tunaos-packages before | after 2026-09-02 |
|---|---|---|---|
| build root | Fedora 44 + public-hummingbird (priority) | Rawhide + hummingbird + three F44 pins | Fedora 44 + public-hummingbird + our prefix |
| recipes | Rawhide dist-git, pinned by commit | Rawhide dist-git, imported at build time | unchanged |
| sources | upstream release tarballs, SHA-512 locked | dist-git lookaside | unchanged (see §6) |
| what gets built | a hand-curated, dependency-first list (193 sources) | the measured runtime closure (670 sources, 18 tiers) | unchanged (see §5) |
| staging | 5 stages, each a local repo for the next | tiers over one topological order, `[local-build]` | unchanged |
| disttag | `.hum1.bfin` (sorts above `.hum1`) | `.bfin1` (sorts below `.hum1`) | unchanged, deliberate: a rebuild never shadows the base |
| publish | OCI image, consumed with `COPY --from` by digest | R2 prefix behind a Worker | unchanged |
| **installability gate** | dnf transaction inside the bootc-os image before publish | none | static checker, daily; container gate is the next step |
| preflight | resolves every recipe's BuildRequires in the real root, as a worklist | `scripts/preflight-buildrequires.py` exists | unchanged |

The root and the gate are the two that decide whether output is usable.
The rest is scope.

## 5. Why the gap did not shrink when the reference moved

An obvious hypothesis was that measuring the closure against Rawhide
inflated it.  Measured, same day, same roots:

| reference | gnome sources to build | kde | cosmic | niri | xfce |
|---|---|---|---|---|---|
| Rawhide (committed) | 301 | 375 | 175 | 297 | 268 |
| Fedora 44 | 311 | 378 | 152 | 306 | 256 |

No.  The closure is what the roots need that Hummingbird does not ship, and
Hummingbird ships no desktop stack at all; every cairo, gdk-pixbuf and
pipewire is a gap whichever Fedora you read the Requires: from.  The
reference stays Rawhide, because the recipes are Rawhide's and Rawhide's
binary index is the closest proxy for what those recipes produce.

What utah-packages did about the size was not a measurement trick.  It
built a *narrower contract* -- one desktop, Bluefin's list -- and it built
it in the right root, so what came out installed.  This catalog declares
five desktops; that is a scope decision for the maintainer, and §7 makes
the case.

## 6. Open, and deliberately not asserted

- **Rawhide recipes on a Fedora 44 root will hit version floors.**  Rawhide
  specs BuildRequire what Rawhide has.  The toolchain floors are covered --
  Hummingbird itself ships gcc 16, rust 1.97, meson 1.11 at priority 10 --
  but library floors (utah met `pango >= 1.58`, `wayland-protocols >=
  1.48`, `gsettings-desktop-schemas >= 51.alpha`) will surface as
  `preflight-buildrequires.py` findings and become build-order entries.
  That is the expected cost, and it is the cost utah paid.
- **Published GLIBC_2.44 leaks must be rebuilt.**  The static installability
  check covers both every desktop closure and `retained_packages`: served
  output that is intentionally outside those closures but still needs repair.
  `pandoc-cli` is retained until its full runtime closure (`ghc-pandoc` and
  `pandoc-cli`) is rebuilt in the Fedora 44 root; otherwise removing it from
  a desktop build order leaves the incompatible artifact published (#557).
  The checker's `needer_from: published` column identifies these leaks.
- **The overlay uses name masks for packages.**  DNF's priority filter drops a *name*
  from every lower-priority repo. A Fedora 44 package can need a library that
  the base ships with another soname. The package does not resolve that
  library. F44 `fontforge` wants `libxml2.so.2`. The base `libxml2` 2.15
  provides `.so.16`, so F44's `libxml2` is never a candidate.
  The list had four names. It kept those names *out*. For each package, choose
  one action: exclude the Fedora name or build against the base. This is a
  per-package decision, not a global list. utah-packages carries this list as
  `HB_EXCLUDE` (libicu, ruby-default-gems, gpgme, qt6-qtbase).
- **Upstream sources.**  utah's direct-source model (fetch the release
  tarball, verify SHA-512, fail closed) is the Hummingbird project's own
  freshness model; this repository still builds from dist-git lookaside.
  Not changed here; it is orthogonal to whether output installs.
- **The container gate.**  The static checker cannot judge version
  constraints or conflicts.  The next step is utah's step verbatim: run the
  catalog's roots through `dnf --assumeno install` inside
  `quay.io/hummingbird-community/bootc-os` with only public-hummingbird
  and our prefix enabled, in `verify-package-factory-cell.sh`, and refuse
  to publish a wave that regresses it.

## 7. The decision this measurement asks for

tunaOS's hummingbird images consume `ghcr.io/projectbluefin/common` and
`ghcr.io/ublue-os/brew` by digest today.  `ghcr.io/projectbluefin/utah-packages`
is published the same way, is Bluefin's GNOME 51 for Hummingbird, and is
built by the project tunaOS is derived from.  Building a second GNOME 51 for
the same base, in this repository, on a smaller team, is the part of the
plan that has not been paying back.

Proposed split, for the maintainer to decide (tracked in the issue that
accompanies this document):

- **GNOME on hummingbird: consume utah-packages.**  tunaOS's
  `manifests/desktops/gnome.yaml` hummingbird section points at the OCI
  repository by digest; `src/gnome-51` here stops being a second copy.
- **This factory builds what utah does not:** the KDE, COSMIC, Niri and
  XFCE stacks for Hummingbird, in the Fedora 44 root, gated on
  installability -- the same shape, one desktop at a time, dependency-first.
- **Both factories share the base-image audit** (`components:` in the
  catalog) so a package neither builds is a named gap, not a surprise.

That is the model utah-packages proved: right root, one contract, a gate
that asks the consumer's question.  Not a bigger build order.

## 8. Taken, 2026-09-02, and what it measured

The split in §7 is implemented, on both sides:

- **tunaOS** (`hummingbird:gnome`): `image-versions.yaml` pins
  `ghcr.io/projectbluefin/utah-packages` by digest, `Containerfile.el10`
  bind-mounts its `/repository` at `/run/utah-packages` for the gnome
  stage's install, and `manifests/desktops/gnome.yaml`'s hummingbird
  section enables it as a `file://` repo at priority 4, above the
  `tunaos-hummingbird` prefix (5).
- **This factory**: the same digest is a `consumed_indexes` entry on the
  hummingbird target (`manifests/package-factory.yaml`), read straight out
  of the registry by `scripts/oci_repository.py` (token, manifest, one
  streamed layer; only `repository/repodata/*` is kept).  The gap engine
  counts everything utah ships as already had; the installability walk
  enables it; the container gate (`scripts/check-hummingbird-installability-container.sh`,
  utah's `dnf --assumeno` step verbatim in shape, inside the pinned
  bootc-os image) materialises it from the digest and asks dnf.  The
  catalog's gnome desktop is `consumed_from: utah-packages`; its roots stay
  declared so the audit and both gates still cover them.

Measured on the regeneration that landed with it (target primary
`3f8c4b86…`, utah primary `38da5357…`, 421 binaries counted as had):

| desktop | sources to build, before | after | Δ |
|---|---|---|---|
| gnome | 301 | 248 | −53 |
| kde | 375 | 353 | −22 |
| cosmic | 175 | 115 | −60 |
| niri | 297 | 252 | −45 |
| xfce | 268 | 115 | −153 |
| bluefin (parity set) | 392 | 186 | −206 |
| **build order, packages** | **778** | **664** | **−114** |

Two readings.  The GNOME row is the smallest shrink, not the largest:
utah's 421 binaries are Bluefin's contract, and this catalog's 58 GNOME
roots reach past it (the `fedora` list's extras -- `gnome-initial-setup`,
`ptyxis`, `gjs`, `nautilus` and five more are still built here from
`src/gnome-51`).  The other four desktops shrink because utah ships the
platform every desktop stands on -- gtk4, glib2, pipewire, mesa, the
portals -- and that is the part of the closure this factory no longer has
to build twice.  The reference is unchanged (Rawhide, §5).

What was NOT cut, because measurement said otherwise (§7's "scope
decision"): openSUSE Tumbleweed serves a resolvable index on both
architectures (`rpm/opensuse-tumbleweed/{x86_64,aarch64}`, 2026-09-02),
so it stays declared -- with the note that no tunaOS manifest consumes it
yet (sailfin's niri reads Tumbleweed's own repositories); the flat apt
repositories serve amd64 **and** arm64 debs, so the deb targets keep both;
EL10, Fedora and Hummingbird have aarch64 legs.  The only architecture
that fails the bar is `arch`'s aarch64: no leg, no index, no consumer.
Narrowing it is decided but ships separately: editing `architectures`
schedules every Arch cell, and the Arch engine cannot yet build a cell
whose runtime dependencies are sibling recipes (`dms-cli` needs `dms` and
`quickshell`; `makepkg` has no repository to find them in), so that PR
waits on same-wave sibling staging for the Arch engine.  GNOME-on-DEB was
not removed either: it is its own measured chain now
(`manifests/gnome51-deb.yaml`, `docs/gnome51-deb-gap.json`), not the
1-of-9 recipe gap the July readiness note described.

## 9. What the first legs on this root failed, and why it was not the root

Run 33597624514 (this branch, both architectures, 2026-09-02) was the first
full build on the Fedora 44 root.  Both legs hit the four-hour deadline with
the chain healthy -- x86_64 built 132 packages and deferred 646, aarch64
built 189 and deferred 622 -- and failed three:

| package | leg | what dnf or rpmbuild said | on main's Rawhide root |
|---|---|---|---|
| `langtable` | both | `%check`: `xmllint: command not found` | identical (runs 33580878734, both legs) |
| `python-dbus-next` | aarch64 | builddep: `python3-pytest-asyncio-1.1.0-3.fc44 requires python3.14dist(pytest) < 9`, `cannot install both python3-pytest-9.1.1-1.1.hum1 and python3-pytest-8.4.2-3.2.hum1` | never reached (deferred) |
| `python-aiohappyeyeballs` | aarch64 | same | never reached (deferred) |

**langtable** is Fedora's spec calling a tool it never names: Koji's
buildroot carries libxml2, Hummingbird's does not.  It is now a vendored spec
in `src/hummingbird/langtable/` differing from Rawhide's by one
`BuildRequires: libxml2`, and the build order no longer re-imports it.

**pytest-asyncio** is the shape of failure this root will keep producing and
the one to recognise: a BuildRequires-only tool that Fedora 44 ships in a
version window Hummingbird's own packages have moved out of.  Hummingbird
publishes pytest 9.1.1 (with 8.4.2 and 9.0.3 beside it in the same Pulp
repository); F44's pytest-asyncio wants `< 9`; mock's `best=1` will not settle
for the older pytest, so the transaction fails rather than degrades.  Three
answers were possible:

- `best=0`, which is what utah-packages effectively runs (plain `dnf builddep`
  in a container, where `best` defaults off).  It fixes this and every case
  like it silently -- including the ones where "the older candidate" is a C
  library's `-devel` and the produced binary then wants a soname the image no
  longer ships.  Rejected: this file's own rule is fail closed.
- an `excludepkgs=` for the newer pytest, the by-name precedent
  `mock/hummingbird-ci.cfg` already uses for docutils/sphinx.  Rejected: it
  would build every consumer against a pytest the target no longer installs.
- build Rawhide's pytest-asyncio 1.4.0 (`pytest < 10`) first, so local-build
  (priority 1) masks Fedora's by name.  Taken: `bootstrap-04` in
  `manifests/hummingbird-desktops.yaml`, next to the PEP-517 backends the
  measurement cannot discover for the same reason (they appear only in
  BuildRequires).

The rule that falls out: **a BuildRequires-only tool whose Fedora 44 copy
cannot install beside the target's own packages is built here from the
Rawhide reference.**  `tests/test_the_first_fedora44_legs_taught_two_buildroot_gaps.py`
pins both fixes to the files the chain reads.

## 9. Buildroot consumes utah-packages (2026-10-08)

§8 put utah in the gap engine and the installability walk. The mock
buildroot still resolved utah-shipped BuildRequires from Fedora 44.
The build order already excludes what utah ships. Measure-target-gap
counts 421 utah binaries as had. The rest of the rebuild was all in
the root, not in the plan.

`mock/hummingbird-ci*.cfg` now has `[utah]` at priority 11. It sits
between the base (10) and our prefix (12, was 11). Utah wins ties, so
a stale factory RPM can never hide the build utah did. The repo is
`file:///run/utah-repo/repository`. Utah has no HTTP baseurl.

`scripts/materialize-consumed-repo.py` streams the pinned OCI digest.
It fails closed. With `--allow-empty` it writes valid empty repodata
for arches utah does not publish (aarch64 today).

The chain-band workflow caches the tree by pin and mounts it for
the build. Its cache action is commit-pinned to a published release:
an unresolved action reference stops every fan-out shard before the
package build begins. `build-chain.sh` stops a hummingbird config
without the tree. `tests/test_materialize_consumed_repo.py` covers the
extractor, the fail-closed paths, and the empty-repo shape.

## 10. Why the leak outlived the root move, and what now stops it (2026-10-24)

§2 named three packages that leaked from the Rawhide buildroot:
`gstreamer1-plugins-good`, `libavutil-free`, and `zvbi`.
They need `libm.so.6(GLIBC_2.44)`, which Hummingbird's glibc 2.43 cannot provide.
§6 said they "must be rebuilt". The root moved to Fedora 44 on 2026-09-02.
The measurement on 2026-10-24 used the live indexes
(`repo.tunaos.org/hummingbird/20251124-x86_64`, 8822 binaries, utah
`38da5357…` consumed). The prefix still answers:

| capability | needed by, in OUR prefix | class |
|---|---|---|
| `libm.so.6(GLIBC_2.44)(64bit)` | `libavutil-free`, `libavfilter-free`, `zvbi` | `abi_symbol` |
| `libjsoncpp.so.26()(64bit)` | `openxr-libs`, `waybar` | `abi_soname` |

The root was never the whole mechanism. `build-chain.sh --served-nvrs`
treats the published index as the durable record of what exists (#544).
A package from the wrong root has exactly the NVR that the correct root
would produce: the same `%{VERSION}` and `.bfin1`.
Every leg since the move computed the NVR, found it served, and skipped it.
Seven weeks of waves could not fix these packages; no step requested a rebuild.

Three changes, each small, together a closed loop:

1. **The checker classifies each unresolved capability.**
   `scripts/check-hummingbird-installability.py` assigns one of three labels.
   With `abi_symbol`, the index serves the library but not the symbol version.
   With `abi_soname`, it serves another major version.
   With `absent`, nothing serves the name at any version: build that package.

   A rebuild can fix the first two classes, but only for a package from our prefix.
   `--print-rebuild-names` prints exactly those packages.
2. **Do not skip served packages that the target cannot install.**
   `scripts/list-served-nvrs.py --except-names` withholds these names and all binaries from the same source.
   The skip uses the first binary that `rpmspec -q` names for the spec.
   Thus, to withhold `libavutil-free` alone changes nothing if the index still serves `ffmpeg-free`.
   Both chain callers (`publish-build-chain-rpms.yml`, `chain-band.yml`) pass this option for hummingbird.

   On the live index, 5 names withhold 146 NVRs out of 14353 served.
   These are the ffmpeg, zvbi, openxr and waybar source builds.
   Everything else still skips, so legs stay incremental.

   The checker misses a library that the base replaced but still indexes.
   Hummingbird moved to perl 5.44 and still lists its perl 5.42 `perl-libs`.
   Thus `--except-requires libperl.so.5.42` names that soname directly (#1514).
   It withholds `liboping` until a rebuild against perl 5.44 is served.
   `--except-glibc-newer-than 2.43` does the same for builds that need a newer `glibc`
   than the target's. A `glibc` of our own in the index hides them from the checker (#1252).
   `--except-requires libcrypto.so.4` and `libssl.so.4` do the same for OpenSSL 4 builds.
   We served both until the withdrawal in "One rebuild for both leaks" below.
3. **A wave that regresses installability does not publish.**
   `publish-rpm-wave.sh` signs and indexes the tree.
   Before `rclone sync` makes it the served index, the publisher checks the exact bytes about to ship.
   It walks `file://…/repo` with `--fail-on-regression` against `docs/hummingbird-installability-baseline.json`.
   A wave may fix blockers, but it may not add one.

   A desktop that resolved must continue to resolve.
   The contract compares sets, not counts.

This is not a green gate: no desktop resolves yet.
The x86_64 counts on this date were: gnome 24 unresolved, kde 24, niri 22, tuna 17, xfce 14, cosmic 10.
A requirement for green would refuse every wave forever.
The baseline records this distance per architecture, with provenance for the indexes used in the measurement.
When the target's own repository changes, refresh it deliberately:

```
scripts/check-hummingbird-installability.py --arch x86_64 --write-baseline
scripts/check-hummingbird-installability.py --arch aarch64 --write-baseline
```

and commit the diff — a baseline that refreshes itself is a gate that
ratchets nothing.

## 11. Native Tuna power and sound closure (2026-10-31)

Image run `tunaOS/41213419115`, job `124573016129`, stops in the
Tuna package transaction. Both the native and Utah TuneD 2.28 packages
need `(rpm-ostree if bootc)`. Commit
`552f03c0fd7fbd62e62d7a1e89c4fa7bb01a291f` in Fedora TuneD dist-git gives
the reason. The bootloader plugin uses rpm-ostree to manage kernel arguments
when the native bootc API `loader-entries set-options-for-source` is not
available. The dependency is real. Do not remove it, fabricate a capability
or drop the power-profile provider.

The Tuna roots now explicitly include the real `rpm-ostree` source.
At commit `daf6d42a0d7c21f60fb770ddd56bd7bf7cab442c`, the Fedora dist-git
spec builds rpm-ostree 2026.3 with its vendored Rust source. The
existing native chain imports and builds it in the Fedora 44 plus
Hummingbird root. The image gets no Fedora binary repository.
The generated order includes its runtime closure and the real BuildRequires
order. It does not assume that a rich dependency became a build root.

Tuna Desktop beta.2 release 2 built in run `41213268502`, but the
publisher refused to sync: `libcanberra` was a new unresolved Tuna
requirement. A signature on the unpublished tree did not publish it. The
baseline stays unchanged. The roots now explicitly include libcanberra and
use the Fedora dist-git spec for it, not the EL10 replacement rules in
`src/deps/libcanberra`. The inspected upstream commit was
`58ede5c70d9f6885b0d5e24695fc50c258ebe5c8`.
The generated chain builds libvorbis before libcanberra and keeps its
real ALSA, GStreamer and PulseAudio backend packages.

The source change is not a package or image qualification receipt.
Native build CI must produce the real RPMs. Then the signed publisher must
pass its unchanged regression gate and serve the new index.
Only then may tunaOS advance its package pin and run image and runtime
qualification. Existing image PR `tunaOS#3885` retains its manual merge
fence and the observed beta.1 pin until that served evidence exists.

## 12. The current utah-packages pin closes Tuna (2026-11-14)

The section 11 blockers came from a stale input, not from a missing build.
The consumed utah-packages pin was `sha256:9cb66729…`, set on 2026-09-02.
Renovate moves the tunaOS pin, but nothing moved this one.

On 2026-11-14, the pin on tunaOS main is `sha256:fc3c1f34…`. That
repository has 2615 binary packages, against 421 in the old pin. Utah
builds them in Hummingbird's own root. They include these packages:

- `rpm-ostree-2026.3-1.hum1.bfin`, the provider for TuneD's
  `(rpm-ostree if bootc)`.
- `tuned-2.28.0-1.hum1.bfin` and `tuned-ppd`.
- `libcanberra-0.30-1.hum1.bfin` with its backends, and `libvorbis`.
- `iw`, which `tuned` needs.

Run `41213268502` measured the old pin, so its gate saw no `libcanberra`.
With the new pin, `scripts/check-hummingbird-installability.py --arch x86_64`
resolves the `tuna` set with zero blockers. dnf gives the same answer.

We used the pinned `bootc-os` base (`sha256:00006de2…`), with
`tunaos-hummingbird` at priority 5 and utah at priority 4. In it, dnf
resolves the full Tuna list of tunaOS. That transaction installs 527
packages. `rpm-ostree`, `libcanberra` and `tuned` come from utah.

This change moves the pin to the tunaOS pin and records a new x86_64
baseline. The aarch64 baseline does not change, because utah has no
aarch64 build. The new pin also adds three blockers outside Tuna:

- `gnome`: `ppp`, which `NetworkManager-ppp` from the target needs.
- `kde` and `niri`: `libIex-3_2.so.31` and `libOpenEXR-3_2.so.31`, which
  `kf6-kimageformats` from utah needs.

These blockers do not come from our packages. The baseline records them,
and also each blocker that the new pin closes. A wave that adds a new
blocker still fails the gate.

This change does not regenerate the build order. A regeneration against
the Rawhide of today adds `glibc`, `openssl`, `llvm` and `python3.15`.
That drift is for the scheduled drift review, not for this change. The
order keeps `rpm-ostree` and `libcanberra` as the fallback if utah drops
them. Images prefer utah at priority 4.

To publish Tuna Desktop beta.3, dispatch `publish-build-chain-rpms.yml`
with `cells=hummingbird-x86_64` and `tiers=local-00`. That leg builds
only `src/hummingbird/tuna-desktop`. Its buildroot uses the new utah pin,
and its gate compares against the new baseline.

## 13. Published to GHCR with ORAS, the utah-packages shape (2026-12-02)

The owner directed on 2026-12-02: "we publish to ghcr oras not r2". The owner
also said "utah-packages is successful, so we should follow its lead". The
hummingbird-x86_64 cell therefore moves to the ORAS lane of
`publish-build-chain-rpms.yml`. The image is
`ghcr.io/tuna-os/tunaos-packages:hummingbird-x86_64`, pinned by digest, and
tunaOS bind-mounts it as it does utah-packages.

| Rule | Where |
|---|---|
| The image has two layers. `layers[0]` holds only `repository/repodata`. `layers[1]` holds the whole tree. This is the layer contract of utah-packages. | `oras_distribution.py prepare --metadata-layer` |
| The repository holds one current build of each package, without debuginfo or debugsource. Each wave replaces the builds that it supersedes. `tuna-desktop` also keeps the previous build, because tunaOS pins an exact version. A rollback still removes the newer build. | `select-current-rpms.py` |
| The first image comes from a one-time seed. The seed is the R2 tree as served, plus one finished build, signed with cosign. It runs only when the cell has no tag. | `distribution=oras-bootstrap`, `bootstrap-oras-rpm-seed.sh` |
| After the seed, each publish starts from a verified seed digest. A publish never falls back to R2. | `distribution=oras`, `publish-oras-rpm.sh` |

hummingbird-x86_64 publishes with `distribution=oras`. The plan job of
`publish-build-chain-rpms.yml` prints a notice with each selected cell's live
seed digest (or says to use `distribution=oras-bootstrap` if the tag is
absent); pass it as `oras_seeds`. `distribution=r2` is refused for this cell by
design.

`hummingbird-installability.yml` resolves
`ghcr.io/tuna-os/tunaos-packages:hummingbird-x86_64` to its immutable digest at
runtime and passes `--published-index oci://...` to both
`scripts/check-hummingbird-installability.py` (x86_64) and
`scripts/check-hummingbird-installability-container.sh` (which extracts only
`repository/repodata/`). `aarch64` stays on `published_index.aarch64`
(`https://repo.tunaos.org/hummingbird/20251124-aarch64/`), and
`manifests/package-factory.yaml` keeps `published_index.x86_64` as the HTTP
prefix for buildroots and status consumers.

Measured on 2026-11-14 on `hummingbird/20251124-x86_64`: 14,321 RPMs and 32 GB.
The newest build of each (name, arch) without debug packages is 6,284 RPMs
and 6.8 GB. That fits one layer under the 9 GB policy, so the tree layer is
not split. The 32 GB tree did not fit: a `podman build` of it filled the
runner disk (run 43641087208).

The build stays in the build chain, on the 16-vCPU runs-on pool. One hosted
leg built only 79 of the 209 packages in `layer-00` in 4.5 hours (run
46895998535).

## 14. Laptop audio firmware roots (#2064)

GNOME and COSMIC need and install `alsa-sof-firmware` and `alsa-firmware`.
Fedora ships these separately from `linux-firmware`; Rawhide does not provide
the name `sof-firmware`. The component audit checks both names in each desktop's
install list.

The gap report and the static gate use the `serves` list for each index.
The index for Utah supplies packages to GNOME but not to COSMIC.
For target-wide retained roots, both checks use the target and unscoped
indexes. They exclude indexes that serve only specific desktops.

Regenerate the runtime closure with the command above. After the RPM release,
rebuild both images. Check each image's `.packages` artifact for both firmware
packages. Virtio audio does not exercise laptop firmware.

## aarch64 base prerequisite: xfsprogs (#1252)

`hummingbird:base` hard-requires `xfsprogs` (`bootc install to-disk` execs
`mkfs.xfs` from inside the image). x86_64 Hummingbird ships it, so the
x86_64-measured gap never lists it, while the aarch64 index (2026-12-12
measurement) carries none. It is therefore declared as `bootstrap-05` in
`manifests/hummingbird-desktops.yaml` and built from Rawhide dist-git on
every leg; the aarch64 publish gains it, which is the signal tunaOS watches.
`malcontent` (`libmalcontent-0.so.0`, needed by `hummingbird:base` and
`flatpak`) is declared as `bootstrap-06` for the same reason, as a separate
`-Dui=disabled` pass (`src/hummingbird/malcontent-bootstrap`, Release 3). The
full `-Dui=enabled` `src/deps/malcontent` (Release 4) stays in `layer-08`; the
build skips a `*-bootstrap` package whenever the index already serves that
package at an equal or higher EVR, so the bootstrap never overwrites it. Publish the aarch64 base signal with
`tiers=bootstrap-05,bootstrap-06`, never a whole `layer-NN`: a whole layer
queues x86_64-only packages (for example the Intel media stack) and adds
desktop blockers that the installability ratchet refuses. Remaining for #1252: an
aarch64-measured gap for the desktop closure, one desktop at a time.

**2026-12-22: aarch64 installability baseline re-measured.** Both indexes had
moved since the 2026-12-19 measurement: the served one from revision
`1792160459` to `1797820568`, the target from `1797652471` to `1797905329`. The
unmodified served index, with no wave added, therefore failed the ratchet, which
blamed a wave for blockers it did not add. Only the aarch64 entry of
`docs/hummingbird-installability-baseline.json` was refreshed; the gate is
unchanged. The served aarch64 index now carries both `xfsprogs` and
`malcontent` (with `malcontent-libs`), so the base signal is in place.

**Publishing a named list of packages.** The `packages` input of
`publish-build-chain-rpms.yml` takes comma-separated source package names from
the cell's build order: an entry's `distgit:` value or, if it has none, the last
component of its `path`. The leg builds only those, tier by tier in build-order
sequence. An unknown name fails the leg before anything is imported, and
`packages` together with `tiers` is refused. The leg is a slice, so it does not
use the action cache, a banked partial or the ORAS staging area, and it does not
bank a partial.

**First GNOME slice.** Measured 2026-12-22 on the live indexes, with target and
served packages counted as had, GNOME on aarch64 needs a short list spread over
`bootstrap-07` and `layer-00` to `layer-10`. Dispatch `cells=hummingbird-aarch64`
with:

```text
packages=openpgm,stoken,ppp,satyr,libvorbis,oo7,samba,fprintd,libsoup3,gstreamer1-plugins-bad-free,libadwaita,libreport,gnome-control-center,nautilus
```

`openpgm` must be in the same wave. A simulation with Rawhide's aarch64 metadata
showed that without it the installability ratchet reports a new blocker,
`libpgm-5.3.so.0`, for GNOME, Niri and Tuna; with it there is no new blocker.
`gnome-initial-setup` and `gnome-user-share` are not in the build order and
remain for a later slice.

Result of the first attempt, run 51097566239: 4 of the 14 packages built
(`openpgm`, `ppp`, `libadwaita`, `gnome-control-center`). The installability gate
refused the partial wave, because `gnome-control-center` without `samba` adds a
`libsmbclient` blocker, so nothing was published. That run kept no failure logs.
`stoken` failed on nettle 4.0 and is now a local spec with a port; the causes of
the other nine are not known yet. Every leg now uploads the full logs as the
artifact `failure-logs-<cell>`, and quotes the decisive lines for each failed
package in the job summary and in one error annotation.

## Dependencies missing beneath the target's own packages (#1308)

The gap measurement does not walk the dependencies of a package Hummingbird
already ships, so it never lists what such a package itself lacks. Four sources
that kde and niri need are missed this way. `openpgm` is declared in
`bootstrap-07` and the other three in `bootstrap-08`:

| Source | Provides | Needed by |
|---|---|---|
| `mesa-demos` | `glx-utils` | Hummingbird's `qt6-qtbase-gui` |
| `tslib` | `libts.so.0` | Hummingbird's `qt6-qtbase-gui` |
| `openpgm` | `libpgm-5.3.so.0` | Hummingbird's `zeromq` |
| `newt` | `libnewt.so.0.52` | `NetworkManager-tui`, a niri root (missing on aarch64) |

Publish exactly these four with:

```text
packages=mesa-demos,newt,openpgm,tslib
```

`tslib` also needs `libSDL2-2.0.so.0`, because Fedora builds it with
`--with-sdl2`. `sdl2-compat` provides that library and needs `SDL3`. Both are
queued only in `layer-07`, but they do not have to join this wave: on 2026-12-22
the served aarch64 index (revision `1797932275`) and the x86_64 ORAS image
(revision `1797951869`) already carried both. Adding Rawhide's builds of the four
to each index and running the installability check gave no new blocker on either
architecture. If a later index drops `sdl2-compat` or `SDL3`, add the missing one
to the list, or the aarch64 ratchet will refuse the wave.

No single tier builds all four: `tiers=bootstrap-08` leaves out `openpgm`, and
`tiers=bootstrap-07` builds only `openpgm` of the four, plus `stoken` and `ppp`
from the GNOME slice above. The same simulation with both tiers on aarch64 reported
`libxml2.so.2` as a new GNOME blocker, needed by `stoken-libs`. Rawhide's `stoken`
is linked to that old soname, while Hummingbird ships `libxml2.so.16`. A build in
our root should link to `.so.16`, but no build has confirmed it. Until one has,
use the `packages=` list, so that `stoken` cannot hold these four back.

A change that only adds packages to `bootstrap-*` tiers of a build order now
builds those tiers plus the canary tier, not the full chain. This applies to the
pull request, the merge queue and the push to `main`. See "Queue-only pull
requests and native canaries" in `docs/PACKAGE_FACTORY.md` for the exact rule.

**When Hummingbird moves `qt6-qtbase` to a new minor version**, rebuild
`layer-07` (`qt6-qtdeclarative` and its siblings) before any `tiers`-limited leg
that builds later Qt or KDE layers. Our published `qt6-qtdeclarative` requires
the exact `qt6-qtbase` version it was built against, plus that minor version's
private API. Until it is rebuilt, builddep cannot resolve for anything that needs
both. This is the likely cause of the `kf6-kirigami-addons` failure in run
51064772793: the target had moved to Qt 6.12.1 while we still served 6.11.2.

## Slices that close kde, niri and xfce (#1308)

`--print-missing-sources` turns the installability report into the next
`packages=` list. It maps each absent root or capability to its source package
through the Fedora Rawhide index of the same architecture, or through the build
order when Fedora does not carry the package. It is read-only and prints:

- **Queued**: one `packages=` line in build-order sequence, ready to dispatch.
- **Not queued**: the source is known, but the build order lacks it.
- **Unmapped**: nothing in Rawhide provides the capability.
- **Rebuild**: published packages built against an ABI that is not served, with
  their source names.

```bash
image=$(python3 scripts/oci_repository.py resolve \
  ghcr.io/tuna-os/tunaos-packages:hummingbird-x86_64)
python3 scripts/check-hummingbird-installability.py --arch x86_64 \
  --published-index "$image" --desktop kde --print-missing-sources
python3 scripts/check-hummingbird-installability.py --arch aarch64 \
  --desktop kde --print-missing-sources
```

Pass a fresh `--cache` directory to measure again: indexes are cached by URL.
The option sees one hop only. What a missing package itself needs appears after
that package is published, so measure again after each wave.

The lists below were measured on 2026-12-23 against:

| Arch | Published index | Target revision | Rawhide revision |
|---|---|---|---|
| x86_64 | ORAS image `sha256:bed4577001b0b7e9892fb7b02f0af5421aaaac6bd4ed90967f8e84385da582b5` | `1798015783` | `1798004585` |
| aarch64 | served prefix, revision `1797932275` | `1798015567` | `1798004578` |

Each list was also simulated: Rawhide's builds of its sources were added to the
published index and the check was run again, as in the section above. "Added"
and "held back" name every difference from what the option printed. No list has
been built and published yet; the first aarch64 attempt is described below.

Some XFCE specs need newer libraries than Fedora 44 serves (`libxfce4util`
4.20.1, `libxfce4ui` 4.20.2, `libxfce4windowing` 4.20.4). Until ours are served,
add these to every list below:

| List names | Add |
|---|---|
| `xfdesktop` | `libxfce4util,libxfce4ui,libxfce4windowing,xfce4-session` |
| `xfce4-settings` or `xfce4-power-manager` | `libxfce4ui` |

Package factory run 51737573688 failed on `xfce4-session-devel >= 4.21.2`. A
later run built `xfce4-session` without the newer `libxfce4util` and failed in
its `meson.build`. None of these has been built for Hummingbird yet.

### x86_64 (image `sha256:bed45770…`, 2026-12-23)

First slice, per desktop:

```text
kde:  packages=librist,libvorbis,samba,gstreamer1-plugins-bad-free,libcanberra,gpsd,qca
niri: packages=librist,libvorbis,samba,libffado,vdirsyncer,gstreamer1-plugins-bad-free,libcanberra,gpsd,granite,libreport
xfce: packages=libvorbis,samba,gstreamer1-plugins-bad-free,libcanberra,libreport,xfce4-settings,xfdesktop,xfce4-power-manager
```

All three in one wave:

```text
packages=librist,libvorbis,samba,libffado,vdirsyncer,gstreamer1-plugins-bad-free,libcanberra,gpsd,granite,libreport,qca,xfce4-settings,xfdesktop,xfce4-power-manager
```

- **Held back**: `qt6-qtwebengine` (kde), `webkitgtk` and
  `evolution-data-server` (xfce). See the large builds below.
- **Rebuild**, after the first slice: `libcdio-paranoia` (niri, xfce) needs
  `libcdio.so.21` while we serve `.so.19`, and `waybar` (niri) needs
  `libjsoncpp.so.26` while Hummingbird ships `.so.27`. `libcdio`,
  `libcdio-paranoia` and `gvfs` have to move together:
  `scripts/hold-back-breaking-builds.py` records that a new `libcdio` alone
  breaks the served `gvfs` and `libcdio-paranoia`.

  ```text
  packages=libcdio,libcdio-paranoia,waybar,gvfs
  ```

- **Unmapped**: `gnome50-el10-compat` (xfce), needed by the served
  `gdm` 51~beta. The current `src/gnome-51/gdm` spec requires it only on EL, so a
  newer `gdm` removes the blocker and the compat package must not be added here.
  That spec needs `gnome-session` 51.0 or newer, so `gdm` is not in a list above.

### aarch64 (served revision `1797932275`, 2026-12-23)

First slice, per desktop, without the Qt and KDE packages:

```text
kde:  packages=openpgm,mesa-demos,tslib,libvorbis,samba,libsoup3,fwupd,gstreamer1-plugins-bad-free
niri: packages=openpgm,mesa-demos,newt,tslib,libvorbis,samba,libsoup3,vdirsyncer,gstreamer1-plugins-bad-free,libadwaita,libreport,nautilus
xfce: packages=libvorbis,samba,libsoup3,gstreamer1-plugins-bad-free,libadwaita,libreport,gnome-control-center,xfce4-settings,xfdesktop,xfce4-power-manager
```

All three in one wave. In the simulation this makes xfce resolvable:

```text
packages=openpgm,mesa-demos,newt,tslib,libvorbis,samba,libsoup3,vdirsyncer,fwupd,gstreamer1-plugins-bad-free,libadwaita,libreport,gnome-control-center,nautilus,xfce4-settings,xfdesktop,xfce4-power-manager
```

- **Added**, because the simulation showed new blockers without them:
  `gstreamer1-plugins-bad-free` for kde (`qt6-qtmultimedia` needs it later),
  `openpgm` and `samba` for niri, and `samba` for xfce (`gnome-control-center`
  needs `libsmbclient`).
- **Held back, second slice**: the KDE libraries that the option printed for kde
  and niri. `kf6-kunitconversion` is added because `plasma5support` needs it.

  ```text
  packages=kf6-kguiaddons,kf6-kcoreaddons,kf6-kwidgetsaddons,qca,kf6-knotifications,kf6-kstatusnotifieritem,kf6-kunitconversion,kf6-kjobwidgets,kf6-kxmlgui
  ```

- **Held back, not ready**: `qt6-qtmultimedia` (kde, niri), `plasma-workspace`
  and `plasma-desktop` (kde). Rawhide's builds need the Qt 6.12 private API, and
  we still serve `qt6-qtdeclarative` 6.11.2. Move Qt first, as the last paragraph
  of the section above says. Moving the `qt6-*` sources alone is not enough: in
  the simulation the served `quickshell`, `kf6-bluez-qt` and others then lost the
  6.11 private API, so they have to be rebuilt in the same wave.
- **Rebuild**: none.

#### After run 51305744206: the next aarch64 list

The installability ratchet refused this wave, correctly: `gnome-control-center`
was in it without `samba`, so nothing provided the `libsmbclient` it needs. Two
causes are fixed in the repository:

- **`samba`: simulated, not built.** Hummingbird ships `gpgme` 2.3.1, but its
  `python3-gpg` 2.0.1 requires exactly `gpgme` 2.0.1, and its `poppler` needs the
  old set's `libgpgmepp.so.7` (`samba` reaches it through `doxygen` and
  `graphviz`). Both `mock/hummingbird-ci*.cfg` files now exclude `gpgme*` and
  `python3-gpg` from `[hummingbird]`, so Fedora 44's matching 2.0.1 set is used.
  In a dnf5 simulation `samba`'s BuildRequires then resolve on both
  architectures. Remove the exclusion when Hummingbird ships a `python3-gpg` and
  a `poppler` that match its `gpgme`.
- **`fwupd`: `%check` is skipped on Hummingbird.** `fu-engine-gtypes-test` aborts
  because the target's GLib disables HMAC for FIPS compliance, and no bcond
  reaches the spec's hardcoded `enable_tests`. `NOCHECK_PACKAGES` in
  `scripts/build-chain.sh` exempts `fwupd` only, and only under the Hummingbird
  mock configs.

Three packages from the lists above still do not resolve in the simulation. Hold
them back from the next wave:

- `vdirsyncer`: `python3-pkg-resources` needs setuptools 80, the target has 83.
- `gstreamer1-plugins-bad-free`: Fedora's `opencv` needs the older `openexr`.
- `nautilus`: needs our `samba` published first, because Fedora's
  `samba-core-libs` wants ICU 77.

Next aarch64 list:

```text
packages=openpgm,mesa-demos,newt,tslib,libvorbis,samba,libsoup3,fwupd,libadwaita,libreport,gnome-control-center,xfce4-settings,xfdesktop,xfce4-power-manager
```

A failed wave now names its failed packages, and the ratchet its new blockers, in
the job's annotations.

#### After run 51335185694: why seven packages failed

This aarch64 wave was refused for the same missing `libsmbclient.so.0`: `samba`
did not build, and `gnome-control-center` needs it. The fixes below are
**simulated only**: BuildRequires resolve in dnf5 against the live indexes of
2026-12-23, and nothing has been built with them.

| Failed package | Cause | Change |
|---|---|---|
| `samba` | The spec enables its Ceph modules on Fedora. Fedora 44's `librgw2` and `libcephfs2` need ICU 77; the target has ICU 78. The 404 downloads in its log are not the cause. | `PACKAGE_WITHOUT` in `scripts/build-chain.sh` turns the three Ceph bconds off, for `samba` under the Hummingbird mock configs only. Resolves on both architectures. |
| `libreport` | Our `xmlrpc-c-devel` needs `xmlrpc-c-client++`, which the `*+*` exclude hides. | `xmlrpc-c*` is excluded from `[tunaos-hummingbird]`, so Fedora 44's set is used. Resolves on aarch64. |
| `xfce4-settings`, `xfce4-power-manager` | Fedora has no package named `wlr-protocols`. | They ask for `pkgconfig(wlr-protocols)`. Resolves on aarch64. |
| `xfdesktop` | Fedora has no package named `thunar-devel`. | It asks for `pkgconfig(thunarx-3)`. Resolves on aarch64. |
| `libvorbis`, `libsoup3` | **Undiagnosed.** Their main BuildRequires resolve in the simulation, so it is something else. | None. |

Each of the first eight failed packages now gets its own annotation with the last
error lines of its log, so the next run should say why `libvorbis` and `libsoup3`
fail. The next aarch64 list stays as it is above.

The pull request's Package factory run 51376477972 then failed `giflib`, `opus`
and `wavpack` on a duplicate `debuginfo` package, and `openjph` on the missing
`ucrt64-libtiff`. All four come from Rawhide's MinGW subpackages, so
`PACKAGE_WITHOUT` also turns `mingw` off for them. `giflib`, `opus` and `openjph`
have since been vendored with it off, so only `wavpack` depends on the entry.
No spec changed for this, and nothing has been built with it yet.

#### After run 51370057976: the next aarch64 GNOME list

The publish job succeeded. The served aarch64 index gained `openpgm`, `stoken`,
`ppp` 2.5.5, `libadwaita`, `fwupd`, `mesa-demos`, `newt` and `tslib`. The build job
is red because five packages failed. Three of them, and `ppp`, are fixed in the
repository. No RPM has been built from these fixes yet; the next publish leg is
the proof.

- **`libvorbis`**: Rawhide's spec has `%autochangelog` but no `%changelog` line, so
  the changelog text lands in the last `%files` section. It is now a local spec
  with a real changelog.
- **`fprintd`**: 1.94.5 needs `libfprint-2` 1.94.9 or newer, and this order built
  the EL10 pin, 1.94.8. `libfprint` is now in `prefer_distgit` and comes from
  Rawhide. The EL10 spec in `src/deps` is unchanged.
- **`libsoup3`**: `ntlm-test` calls `g_hmac_new()`, which logs a warning in the
  target's GLib, and warnings are fatal in that test. This is the `fwupd` cause
  again, so `NOCHECK_PACKAGES` now exempts `libsoup3` too. At run time libsoup
  does not offer NTLM.
- **`ppp`**: it built, but Hummingbird's `NetworkManager-ppp` requires exactly
  2.5.1. It is now a local spec held at that version, and 2.5.5-1.1.bfin1 is
  withdrawn, because dnf would otherwise prefer it.
- **`oo7` and `satyr` are dropped.** Measured again against the served index
  (revision `1798044153`), GNOME no longer lists either as missing. `oo7` needs
  newer Rust crates than Fedora 44 has, and `libreport` can take `satyr-devel` from
  Fedora 44.

The full-chain CI run 51410087601 of the pull request with these fixes (#1517)
reported one failed package on both architectures, `giflib`. The cause is Rawhide's
`giflib` packaging, not these fixes, and #1510 tracks it.

```text
packages=ppp,libvorbis,samba,libfprint,fprintd,libsoup3,libreport
```

Left out:

- `gnome-control-center`, on purpose: if `samba` failed, the ratchet would refuse
  the whole wave. It and `nautilus` follow once `samba` is served.
- `gstreamer1-plugins-bad-free`: still blocked, because Fedora's `opencv` needs the
  older `openexr`.
- `gnome-initial-setup` and `gnome-user-share`: not in the build order yet.

#### After run 51490869850: the next aarch64 list

Nothing was published. In the build job only `samba` and `libreport` failed. The
installability gate then refused the wave for one new blocker,
`gnome: libatm.so.1()(64bit)`, which came from `ppp`.

- **`ppp`**: its `pppoatm` plugin linked to `libatm`, which only Fedora 44's
  `linux-atm-libs` provides. Fedora 44 is a buildroot input and is never enabled
  on an image. `ppp` 2.5.1-8 uses its bundled ATM code instead.
- **`samba`**: fails because Fedora 44's Ceph libraries need ICU 77.
- **`libreport`**: fails because our served `xmlrpc-c-devel` does not install in
  the buildroot.

Open PR #1512 (issue #1308) carries the fixes for `samba` and `libreport`, so both
are left out until it merges. No publish has confirmed any of this yet.

Next list:

```text
packages=ppp,libvorbis,libfprint,fprintd,libsoup3
```

After #1512 merges:

```text
packages=samba,libreport
```

#### After run 51538762386: the next aarch64 GNOME list

All jobs passed. Measured on 2026-12-24 against the served index (revision
`1798099969`), GNOME no longer lists `ppp`, `libvorbis`, `libfprint`, `fprintd` or
`libsoup3` as missing. It still lacks `samba`, `gstreamer1-plugins-bad-free`,
`libreport`, `gnome-control-center`, `nautilus`, `gnome-initial-setup` and
`gnome-user-share`.

`gnome-user-share` is now declared as `bootstrap-09`. Its first canary build, from
the unmodified Rawhide spec (run 51564296760), failed on both architectures. The
BuildRequires resolved and the Rust code compiled, but packaging stopped at:

```text
error: File not found: .../BUILDROOT/usr/lib/systemd/user/gnome-user-share-webdav.service
```

Meson looks up the user unit directory in `systemd.pc`. The buildroot has
`systemd-devel` and `systemd-rpm-macros` but not that file (`Run-time dependency
systemd found: NO`), so Meson fell back to `/usr/lib64/systemd/user`. The package is
now a local spec, `src/hummingbird/gnome-user-share`, which passes
`-Dsystemduserunitdir=%{_userunitdir}`. The canary cells of the change that added
it are the proof that it builds. Rawhide's build of the package installs from the
Hummingbird and TunaOS repositories alone. Next list:

```text
packages=gnome-user-share
```

`samba` and `libreport` still wait for #1512, as above. What blocks the rest, in the
same simulation:

- `gnome-control-center`: needs `samba` to build and to run, so it follows that.
- `gnome-initial-setup`: not in the build order then (added later, below). `gdm-devel` pulls in
  `gdm`, `gnome-session`, `gnome-shell` and then `gnome-control-center`, so it can
  only be built once `gnome-control-center` is served.
- `nautilus`: needs `samba` (through `localsearch` and FFmpeg), and a `glycin`
  that does not need `GLIBC_2.45`.
- `gstreamer1-plugins-bad-free`: three conflicts. Fedora's `opencv` needs OpenEXR
  3.2 and we serve 3.4; Fedora's `onnxruntime` needs an older `abseil-cpp` than
  our `webrtc-audio-processing`; our `zvbi` needs `GLIBC_2.44`.

That list is as of revision `1798099969`. In revision `1798215268`, `samba`,
`gnome-user-share` and `gnome-control-center` are served. The newest `glycin-libs`
(2.0.8-116.bfin1) and `zvbi` (0.2.46-1.1.bfin1) need nothing newer than
`GLIBC_2.43`.

**The aarch64 prefix served its own `glibc`** until the withdrawal below. It
carried 2.44.9000-12.bfin1, while Hummingbird shipped 2.43. `glycin-libs`, `zvbi`,
`rpm-ostree`, `tuna-desktop` and most of the `cosmic-*` packages, among others,
needed `GLIBC_2.44` or `GLIBC_2.45` from it. The installability check counted that
`glibc` as a provider, so it did not list them under "Rebuild".

The cause was our own build order. It listed `glibc` in `layer-00`, because Rawhide's
is newer than the target's. The chain built it into `[local-build]` (priority 1),
where it beat Hummingbird's 2.43 (priority 10), and later tiers linked against it.
`never_build: [glibc]` in `manifests/hummingbird-desktops.yaml` now keeps it out of
the order and the gap report, also after a re-measure.

#### Rebuilds against glibc 2.43

The builds still served that need `GLIBC_2.44` or newer are listed under
"One rebuild for both leaks" below.

#### The OpenSSL 4 leak

The build order also listed Rawhide's `openssl`. It was built into `[local-build]`
(priority 1), so later tiers linked against `libcrypto.so.4` and `libssl.so.4`.
Hummingbird's ABI is OpenSSL 3.5 (`.so.3`). While we served `openssl`
4.0.4-1.1.bfin1, it satisfied those builds, so the installability checker did not
name them.

`never_build` now holds `openssl` too. Both chain callers pass
`--except-requires libcrypto.so.4` and `--except-requires libssl.so.4`. No local
spec in the order requires OpenSSL 4 at build time. The Rawhide specs of the five
sources below, read on 2026-12-24, name no OpenSSL version either. In a rebuild,
Hummingbird's `openssl-devel` (priority 10) hides ours (priority 12).

In the served aarch64 index of revision `1798113353`, five source builds besides
`openssl` needed OpenSSL 4: `pipewire`, `qt6-qtbase`, `rpm-ostree`,
`xorg-x11-server` and `xorg-x11-server-Xwayland`. Each also needed a newer `glibc`
than the target's.

#### One rebuild for both leaks

**The list is rebuilt, `ffmpeg` and `samba` are published, and the withdrawal is
served.** The measurement below closes #1541. What remains is under #1252.

An earlier measurement (revision `1798166273`) found `glycin`, `tuna-desktop`
and `xfwl4` still needing `GLIBC_2.44` or `GLIBC_2.45`, very likely from our own
served `glibc`. Both mock configs now exclude `glibc*` from
`[tunaos-hummingbird]`, and all three are clean since.

The served aarch64 index, read on 2026-12-25 after the publish, has `ffmpeg`
8.1.4-1.1.bfin1 and `samba` 4.25.3-1.bfin1. The new `ffmpeg` needs nothing newer
than `GLIBC_2.43`.

`manifests/withdrawn-packages.yaml` now withdraws every binary of `openssl`
4.0.4-1.1.bfin1, `glibc` 2.44.9000-12.bfin1 and `qt6-qtbase` 6.12.1-1.1.bfin1.
The last one needs `libcrypto.so.4`, so it goes with `openssl`; Hummingbird ships
those binaries. A withdrawal applies to the whole `hummingbird` target. The
x86_64 primary index in
`ghcr.io/tuna-os/tunaos-repo/hummingbird-20251124-x86_64:current` has no source
build of these three, so the entries should match nothing there. The separate
ORAS publish image was not read.

The served aarch64 primary index was read again on 2026-12-25, after the publish
that applies the withdrawal (revision `1798215268`, 9967 packages, through
`scripts/ghcr-repo-shim.sh`):

- It lists no binary from `glibc` 2.44.9000-12.bfin1, `openssl` 4.0.4-1.1.bfin1
  or `qt6-qtbase` 6.12.1-1.1.bfin1.
- No package requires `libcrypto.so.4` or `libssl.so.4`.
- `ffmpeg` 8.1.4-1.1.bfin1 (as `ffmpeg-free` and its libraries) and `samba`
  4.25.3-1.bfin1 are present.
- Some builds still require `GLIBC_2.44` (from `libm.so.6`), and none requires
  anything newer.

| Binaries that require `GLIBC_2.44` | Builds that do | Newer or clean build served |
|---|---|---|
| `python3-imath` | `imath` 3.1.12-9.1.fc43 | 3.1.12-9.1.bfin1 is clean, but sorts **below** `.fc43` |
| `libavutil-free`, `libavfilter-free` | `ffmpeg` 8.1.2-12.1.bfin1 and .fc43 | 8.1.4-1.1.bfin1 |
| `zvbi` | 0.2.45-1.1.bfin1 and .fc43 | 0.2.46-1.1.bfin1 |
| `cosmic-initial-setup` | 1.6.0-1.bfin1 and .fc43 | 1.12.0-1.bfin1 |

**Left under #1252:** the newest `python3-imath` that we serve is the `.fc43`
build, which needs `GLIBC_2.44`. The other old builds are superseded by a higher
version.

The full list of the first rebuild, GNOME's names first (the chain builds them in
tier order):

```text
packages=imath,zvbi,glycin,pipewire,xorg-x11-server-Xwayland,xorg-x11-server,rpm-ostree,cxx-rust-cssparser,pandoc-cli,tuna-desktop,xfwl4,xwayland-satellite,cosmic-app-library,cosmic-applets,cosmic-files,cosmic-greeter,cosmic-idle,cosmic-initial-setup,cosmic-launcher,cosmic-notifications,cosmic-osd,cosmic-osk,cosmic-panel,cosmic-screenshot,cosmic-session,cosmic-settings,cosmic-settings-daemon,cosmic-term,cosmic-workspaces,pop-launcher,xdg-desktop-portal-cosmic
```

`qt6-qtbase` is not in the list. Hummingbird's aarch64 index ships all 11 binary
packages that we served from it (debug packages aside), at 6.12.1, so it needs no
rebuild. That index ships none of the listed sources. utah publishes x86_64 only,
so it supplies nothing on aarch64.

Held back from the first rebuild, and now pinned to Fedora 44:

```text
packages=ffmpeg
```

Before its publish, the served aarch64 index (revision `1798175788`, measured on
2026-12-25 through `scripts/ghcr-repo-shim.sh`) showed every source in the list
above with a most recently built build that needs no `GLIBC_2.44` or newer and no
OpenSSL 4. There were two exceptions. `ffmpeg` 8.1.2-12.1.bfin1 still required
`GLIBC_2.44` (`libavutil-free` and `libavfilter-free`). The clean `imath` build
sorted below the `.fc43` one, which requires it too.

Rawhide's `ffmpeg` is 9.x, which changes the soname. Fedora 44's is 8.1.4, with
the sonames we serve (`libavcodec.so.62`). `distgit_branches` in
`manifests/hummingbird-desktops.yaml` now imports `ffmpeg` from `f44`, so it can
be rebuilt without moving `chromaprint`, `samba` or its other consumers.

**`ffmpeg` needs two things fixed in its buildroot.** Fedora 44's `ffmpeg`
BuildRequires were resolved with dnf5 against the aarch64 repositories of the
mock config on 2026-12-25. Two did not resolve, and everything else did:

- `pkgconfig(smbclient)`: Fedora 44's `samba-core-libs` needs ICU 77 and the
  target ships ICU 78. No repository we read carries another `libsmbclient`, so
  `samba` has to be built first. It builds without its Ceph modules on
  Hummingbird (`PACKAGE_WITHOUT` in `scripts/build-chain.sh`, taken from #1512).
  `build_with` in `manifests/hummingbird-desktops.yaml` records the need, so the
  canary of a pull request that changes `ffmpeg` builds `samba` before it. A
  named publish does not read `build_with`: name both, as above.
- `libcdio-paranoia`: our `libcdio` 2.4.0 hides Fedora's, and Fedora's
  `libcdio-paranoia` needs the old `libcdio.so.19`. We already serve 9.1.bfin1
  built against `.so.21`, but `[tunaos-hummingbird]` excluded it for a `+` in its
  version. The served files are renamed and download now, so the exclusion is
  gone from both mock configs.

`samba`'s own BuildRequires resolve the same way, without the Ceph ones. Both are
now built and served.

### `gnome-initial-setup`, the last GNOME source in the order

Measured on 2026-12-25 against the served aarch64 index (revision `1798215268`),
`gnome-control-center` and `gnome-user-share` are served. GNOME lists
`gstreamer1-plugins-bad-free`, `libreport` and `nautilus` as queued, and
`gnome-initial-setup` as the one source the build order lacked.

It is now in `local-00`, through `after_layers:` in
`manifests/hummingbird-desktops.yaml`. No measurement lists it, because
utah-packages ships it for x86_64, and no bootstrap tier can hold it, because it
needs `gdm-devel`. It also needs `malcontent-ui-devel`, which the served aarch64
`malcontent` (the `-Dui=disabled` bootstrap) does not have. `build_with` makes a
pull request build the full `malcontent` first. A named publish does not read
`build_with`, so name both:

```text
packages=malcontent,gnome-initial-setup
```

### Large builds, as their own later slice

`qt6-qtwebengine` and `webkitgtk` are very large builds. Do not put them in a
first slice.

| Arch | Desktop | List | Note |
|---|---|---|---|
| x86_64 | xfce | `packages=webkitgtk,evolution-data-server` | `evolution-data-server` needs WebKitGTK, so without it the ratchet refuses the wave. Publish after the first slice. |
| x86_64, aarch64 | kde | `packages=qt6-qtwebengine,qt6-qtwebview` | Needs the Qt 6.12 move first. The served `qt6-qtwebview` is a 6.11 build that asks for `Qt_6.11_PRIVATE_API` of WebEngine, which is the unmapped kde capability on both architectures. |

### What the simulation cannot show

Rawhide's binaries are linked against Rawhide. These blockers appeared only for
that reason, and a build in our root should not have them, but no build has
confirmed it: Python 3.15 for `vdirsyncer` (Hummingbird has 3.14), `libical.so.4`
for `evolution-data-server` (our `libical` is 3.0), `libbluray.so.3` for `gvfs`
(we serve `.so.4`), `libjsoncpp.so.26` for `waybar`, and FFmpeg 9 for
`qt6-qtmultimedia` and `qt6-qtwebengine` (we serve 8.1). The publish ratchet
still checks the real builds.

### `gstreamer1-plugins-bad-free` without OpenCV and ONNX (#1252)

Measured on 2026-12-25, before the `samba,ffmpeg` publish, when the served
aarch64 index was at revision `1798175788`. GNOME, Niri, XFCE,
COSMIC and Tuna listed `gstreamer1-plugins-bad-free` as queued. A dnf5 resolution
of its Rawhide BuildRequires against the repositories of the mock config failed
on two Fedora 44 libraries: `opencv` needs OpenEXR 3.2 and we serve 3.4, and
`onnxruntime` needs an older `abseil-cpp` than our `webrtc-audio-processing`.

`PACKAGE_WITHOUT` in `scripts/build-chain.sh` now turns both bconds off on
Hummingbird, so the `-opencv` subpackage and the ONNX plugin are not built.
Neither index served them. With the bconds off, all BuildRequires resolve on
aarch64. On x86_64 one blocker remained: the newest served `zvbi`
(0.2.45-1.1.fc43) needs `GLIBC_2.44`. No build had been run. The resolution did
not need the `samba,ffmpeg` publish first. Next list for this package:

```text
packages=gstreamer1-plugins-bad-free
```

### aarch64 after run 51813238099 (#1252)

Measured on 2026-12-25 with
`scripts/check-hummingbird-installability.py --arch aarch64`, read through
`scripts/ghcr-repo-shim.sh`. Served aarch64 index revision `1798225361`, target
revision `1798136787`.

| Desktop | Result |
|---|---|
| gnome | Resolvable: 60 roots, 0 unresolved. The retained set is resolvable too. |
| kde | Not resolvable. Queued: `kf6-kguiaddons`, `kf6-kcoreaddons`, `kf6-kwidgetsaddons`, `qca`, `kf6-knotifications`, `kf6-kstatusnotifieritem`, `kf6-kjobwidgets`, `qt6-qtmultimedia`, `qt6-qtwebengine`, `kf6-kxmlgui`, `plasma-workspace`, `plasma-desktop`. Unmapped: `libQt6WebEngineQuick.so.6(Qt_6.11_PRIVATE_API)`, needed by `qt6-qtwebview`. |
| cosmic | Queued: `cosmic-comp` (1.4.0 is served but does not satisfy `cosmic-session`). |
| niri | Queued: `kf6-kguiaddons`, `vdirsyncer`, `kf6-kwidgetsaddons`, `qt6-qtmultimedia`. |
| xfce | Queued: `xfce4-settings`, `xfdesktop`, `xfce4-power-manager`. |
| tuna | Queued: `brltty` (`orca` needs `python3-brlapi`). |

- cosmic also listed `mcstrans` as a missing source. That was a checker artifact:
  for `selinux-policy-any` it chose `selinux-policy-mls`, the shortest name, which
  pulls in `setransd`. It now chooses `selinux-policy-targeted`.
- The served `libxfce4util` 4.21.0, `libxfce4ui` 4.21.9, `libxfce4windowing`
  4.20.7 and `xfce4-session` 4.21.2 are newer than the minimums in the older
  table, so those prerequisites need not be listed again.

Next small publish, without the Qt and KDE builds. This measurement confirms no
build in the list:

```text
packages=cosmic-comp,brltty,xfce4-settings,xfdesktop,xfce4-power-manager
```

`brltty` then failed in run 51882420681: `linuxdoc-tools` could not be installed,
because its TeX Live packages need ICU 77 and the target has ICU 78. It is now a
local spec, `src/hummingbird/brltty`, that builds without the linuxdoc manuals
(#1582). The spec also turns off `brltty-minimal`, ICU and the Lua binding, so
that the built set installs on the cell's Fedora 44 verify image (see
`SRPM-CHANGES.md`). It has since been published; see
"aarch64 after the #1582 publish" below.

Still to be verified, and left out of that list: `vdirsyncer`. It was recorded
above as blocked because `python3-pkg-resources` needs setuptools 80 while the
target has 83, and nothing in the repository shows that this was addressed.

The KDE and KF6 builds follow as their own slice, with `qt6-qtwebengine` last.

### aarch64 after the #1582 publish

Measured on 2026-12-26 with
`scripts/check-hummingbird-installability.py --arch aarch64`, read through
`scripts/ghcr-repo-shim.sh`. Served aarch64 index revision `1798260800`, target
revision `1798261832`. `utah-packages` was skipped because its manifest is amd64
only.

| Desktop | Roots | Absent roots | Unresolved capabilities | Result |
|---|---|---|---|---|
| gnome | 60 | 0 | 0 | Resolvable |
| cosmic | 24 | 0 | 0 | Resolvable |
| xfce | 23 | 0 | 0 | Resolvable |
| tuna | 33 | 0 | 0 | Resolvable |
| retained | 1 | 0 | 0 | Resolvable |
| kde | 15 | 4 | 16 | Not resolvable |
| niri | 28 | 0 | 4 | Not resolvable |

The served index holds `cosmic-comp` 1.9.0-1.bfin1, `brltty` 6.9-1.1.bfin1 (with
`python3-brlapi`), `xfce4-settings` 4.21.3-2.bfin1, `xfdesktop` 4.21.1-2.bfin1
and `xfce4-power-manager` 4.21.1-3.bfin1.

Still blocking:

- kde: the roots `plasma-desktop`, `plasma-workspace`, `qca-qt6` and
  `qca-qt6-ossl` are absent. The missing libraries are from KF6 CoreAddons,
  GuiAddons, JobWidgets, Notifications, StatusNotifierItem, WidgetsAddons and
  XmlGui, and from Qt6 Multimedia and WebEngine.
- niri: `libKF6GuiAddons.so.6`, `libKF6WidgetsAddons.so.6`, `qt6-qtmultimedia`
  and `vdirsyncer`.

### Both arches after the 2026-12-26 publishes

Measured on 2026-12-26 with a fresh `--cache`, through the commands in "Slices
that close kde, niri and xfce". x86_64 read the ORAS image
`sha256:8c0812d77dcdca35d9d19a82cb1a34b2f34496a2f3f33934375266f99ef70790`
(index revision `1798213481`, 6290 binaries; target revision `1798261658`,
Rawhide `1798263429`). aarch64 read the served prefix through
`scripts/ghcr-repo-shim.sh` (revision `1798260800`; target `1798261832`,
Rawhide `1798263424`). `utah-packages` is consumed on x86_64 only.

| Arch | Desktop | Roots | Absent roots | Unresolved capabilities | Result |
|---|---|---|---|---|---|
| x86_64 | kde | 15 | 2 | 18 | Not resolvable |
| x86_64 | niri | 28 | 1 | 19 | Not resolvable |
| x86_64 | xfce | 23 | 3 | 16 | Not resolvable |
| x86_64 | retained | 1 | 0 | 0 | Resolvable |
| aarch64 | kde | 15 | 4 | 16 | Not resolvable |
| aarch64 | niri | 28 | 0 | 4 | Not resolvable |
| aarch64 | xfce | 23 | 0 | 0 | Resolvable |
| aarch64 | retained | 1 | 0 | 0 | Resolvable |

`--print-missing-sources` printed:

```text
x86_64 kde:  packages=librist,libvorbis,samba,gstreamer1-plugins-bad-free,libcanberra,gpsd,qca,qt6-qtwebengine
x86_64 niri: packages=librist,libvorbis,samba,libffado,vdirsyncer,gstreamer1-plugins-bad-free,libcanberra,gpsd,granite,libreport
x86_64 xfce: packages=libvorbis,samba,gstreamer1-plugins-bad-free,libcanberra,libreport,webkitgtk,evolution-data-server,xfce4-settings,xfdesktop,xfce4-power-manager
aarch64 kde:  packages=kf6-kguiaddons,kf6-kcoreaddons,kf6-kwidgetsaddons,qca,kf6-knotifications,kf6-kstatusnotifieritem,kf6-kjobwidgets,qt6-qtmultimedia,qt6-qtwebengine,kf6-kxmlgui,plasma-workspace,plasma-desktop
aarch64 niri: packages=kf6-kguiaddons,vdirsyncer,kf6-kwidgetsaddons,qt6-qtmultimedia
aarch64 xfce: nothing missing
```

- The KF6 sources are already served on x86_64 (built against Qt 6.11). The
  x86_64 blockers are the first slice above (`librist`, `libvorbis`, `samba`,
  `libcanberra`, `gpsd`, `qca`, `granite`, `libreport`, `xfce4-*`), which no
  publish has carried yet, and `webkitgtk` with `evolution-data-server`.
- x86_64 xfce still needs `webkitgtk` and `evolution-data-server` (through
  `gnome-shell`). They stay in "Large builds, as their own later slice".
- aarch64 xfce resolves; x86_64 xfce does not, because of the same first-slice
  sources.
- Rebuilds still needed on x86_64: `ffmpeg` (`GLIBC_2.44`), `libcdio-paranoia`
  and `waybar`, as listed under "x86_64" above.

#### The Qt 6.12 move

Hummingbird ships `qt6-qtbase` 6.12.1 and Rawhide's `qt6-*` are 6.12.1. Its
`qt6-qtbase` still provides `Qt_6.11_PRIVATE_API` for Core and Gui, so
consumers of those two keep resolving. We serve `qt6-qtdeclarative` 6.11.2 and
the other `qt6-*` siblings, which provide the 6.11 private API of Qml, Quick,
Qt3D, Positioning, WaylandClient and others, and the siblings pin
`qt6-qtbase = 6.11.x`. Neither can stay once the target's Qt is the only one:
a sibling that moves to 6.12 stops providing what its dependants asked for,
so the dependants must be rebuilt in the same wave.

The list is every served source with a binary that requires a
`Qt_6.11_PRIVATE_API` capability the target does not provide, or that pins
`qt6-qtbase` or `qt6-qtdeclarative` to 6.11 (44 sources on aarch64, 55 on
x86_64), plus the KF6 sources that kde and niri queue (`kf6-kguiaddons`,
`kf6-kcoreaddons`, `kf6-kwidgetsaddons`, `qca`, `kf6-knotifications`,
`kf6-kstatusnotifieritem`, `kf6-kunitconversion`, `kf6-kjobwidgets`,
`kf6-kxmlgui`), in build-order sequence. `qt6-qtbase` is left out (the target
ships it and our build is withdrawn), and so are `qt6-qtwebengine` and
`webkitgtk` (large builds). The simulation added Rawhide's Plasma 6.8 builds
`kpipewire`, `plasma-milou`, `plasma-union` and `kscreenlocker`, which the
Rawhide `kwin`, `libplasma` and `plasma-workspace` need; the served Plasma 6.7
builds cannot sit next to them.

aarch64:

```text
packages=kf6-kguiaddons,qt6-qt5compat,qt6-qtdeclarative,qt6-qtshadertools,qt6-qttools,kf6-bluez-qt,kf6-kcoreaddons,kf6-kirigami,kf6-kquickcharts,kf6-kuserfeedback,kf6-kwidgetsaddons,qca,qt6-qtquicktimeline,qt6-qtvirtualkeyboard,qt6-qtwayland,qt6-qtwebsockets,quickshell,kf6-knotifications,kf6-kstatusnotifieritem,kf6-kunitconversion,kpipewire,qcoro,qt6-qtpositioning,qt6-qtwebchannel,kf6-kjobwidgets,qt6-qtlocation,qt6-qtquick3d,qt6-qtmultimedia,kf6-kirigami-addons,kf6-kxmlgui,kf6-qqc2-desktop-style,qqc2-breeze-style,qt6-qtspeech,qt6-qtwebview,qt6ct,kf6-kcmutils,kf6-kdeclarative,kf6-knewstuff,libplasma,xdg-desktop-portal-kde,aurorae,kf6-purpose,kscreenlocker,libksysguard,plasma-keyboard,plasma-milou,kwin,plasma-union,plasma-workspace,plasma-desktop,plasma-systemsettings,powerdevil
```

x86_64 (the first slice's sources are in it, because they feed the same
roots; `vdirsyncer`, `webkitgtk` and `evolution-data-server` are not):

```text
packages=librist,libvorbis,libxfce4util,kf6-kguiaddons,samba,libffado,gstreamer1-plugins-bad-free,libcanberra,qt6-qt5compat,qt6-qtdeclarative,qt6-qtshadertools,qt6-qttools,gpsd,granite,kf6-bluez-qt,kf6-kcoreaddons,kf6-kirigami,kf6-kquickcharts,kf6-kuserfeedback,kf6-kwidgetsaddons,libreport,libxfce4ui,qca,qt6-qtimageformats,qt6-qtquicktimeline,qt6-qtserialport,qt6-qtvirtualkeyboard,qt6-qtwayland,qt6-qtwebsockets,quickshell,kf6-knotifications,kf6-kstatusnotifieritem,kf6-kunitconversion,kpipewire,libxfce4windowing,qcoro,qt6-qtpositioning,qt6-qtwebchannel,kf6-kjobwidgets,qt6-qtlocation,qt6-qtquick3d,xfce4-session,xfce4-settings,qt6-qtmultimedia,kf6-kirigami-addons,kf6-kxmlgui,kf6-qqc2-desktop-style,qqc2-breeze-style,qt6-qtspeech,qt6-qtwebview,qt6ct,xfdesktop,kf6-kcmutils,kf6-kdeclarative,kf6-knewstuff,libplasma,xdg-desktop-portal-kde,aurorae,kf6-purpose,kscreenlocker,libksysguard,plasma-keyboard,plasma-milou,kwin,plasma-union,plasma-workspace,plasma-desktop,plasma-systemsettings,powerdevil,xfce4-power-manager
```

The list carries the XFCE prerequisites from "Some XFCE specs need newer
libraries": `libxfce4util`, `libxfce4ui`, `libxfce4windowing` and
`xfce4-session` (for `xfdesktop`), and `libxfce4ui` for `xfce4-settings` and
`xfce4-power-manager`. Each sits before its first consumer, in build-order
sequence. The simulation did not add them, because the check only reads the
published index; if the served x86_64 builds already satisfy the minimums, the
rebuild is harmless. aarch64 needs none of them: its xfce resolves already.

Simulation: Rawhide's builds of every source in the list were put in place of
the served ones and the check was run again.

| Arch | Desktop | Absent roots | Unresolved capabilities | What is left |
|---|---|---|---|---|
| aarch64 | kde | 0 | 22 | `qt6-qtwebview` asks for WebEngine; FFmpeg 9 and `GLIBC_2.44` leaks of the Rawhide binaries |
| aarch64 | niri | 0 | 12 | `vdirsyncer`; FFmpeg 9 and `GLIBC_2.44` leaks |
| aarch64 | xfce | 0 | 0 | Resolvable |
| x86_64 | kde | 0 | 22 | the same as aarch64 |
| x86_64 | niri | 0 | 15 | `vdirsyncer`; `libcdio-paranoia` and `waybar` rebuilds; the leaks |
| x86_64 | xfce | 0 | 7 | `webkitgtk`, `evolution-data-server` (gnome-shell), `gnome50-el10-compat`, `libcdio-paranoia` |

Every capability left is a held-back build, a rebuild named above, or a
Rawhide-link artifact that "What the simulation cannot show" explains (FFmpeg 9,
`GLIBC_2.44`, OpenSSL 4 and Python 3.15 in Rawhide's binaries). No Qt
private-API capability is left, so the list is complete for what the check can
see.

Held back, and why:

- `qt6-qtwebengine` (with the WebEngine capabilities of `qt6-qtwebview`) and
  `webkitgtk`, with `evolution-data-server`: large builds.
- `qt6-qt3d`, `qt6-qtconnectivity`, `qt6-qtgraphs`, `qt6-qtlanguageserver` and
  `python-pyside6` on x86_64: served, pinned to Qt 6.11, but not in the build
  order, and no kde, niri or xfce root needs them.
- `vdirsyncer`: `khal` (niri) needs it on both arches. Rawhide's 0.21.0
  BuildRequires `python3-pkg-resources`, which Rawhide only has in
  `python3-setuptools80` (80.10.2) while Hummingbird ships `python3-setuptools`
  83 without it. `src/hummingbird/libfyaml` already BuildRequires
  `python3-pkg_resources` in the same root, so the Rawhide fallback may
  provide it; no build has confirmed that, and no mock root is available to
  check. No in-repo change is made, and `vdirsyncer` is dispatched alone
  after the Qt wave: `packages=vdirsyncer`.

## x86_64 baseline refresh (2026-12-29)

`scripts/check-hummingbird-installability.py --arch x86_64 --write-baseline`,
with a fresh empty `--cache` and the default indexes. It replaces the x86_64
baseline of 2026-11-14. The aarch64 baseline does not change.

| Index | Revision |
|---|---|
| served (`repo.tunaos.org/hummingbird/20251124-x86_64`) | `1794696001` |
| target (`public-hummingbird/x86_64`) | `1798425579` |
| utah-packages (`sha256:fc3c1f34…`) | `1794632272` |

Counts are unresolved capabilities / absent roots.

| Set | 2026-11-14 | 2026-12-29 |
|---|---|---|
| `gnome` | 1 / 0 | 1 / 0 |
| `kde` | 9 / 0 | 23 / 2 |
| `cosmic` | 1 / 0 | 0 / 0 |
| `niri` | 7 / 1 | 21 / 3 |
| `xfce` | 1 / 3 | 14 / 6 |
| `tuna` | 0 / 0 | 0 / 0 |
| `retained` | 1 / 0 | 1 / 0 |

`cosmic` now resolves because of #1581. `selinux-policy-any` now selects
`selinux-policy-targeted`, not `selinux-policy-mls`, which needs `setransd`.
With `gap_engine.py` from before #1581, the same indexes still report
`setransd`.

`tuna` and `cosmic` count `utah-packages` through `installability_serves`
(#1580). `serves` stays `[gnome]`, so the build order does not change.

### The default served index is not the published image

x86_64 publishes to GHCR (section 13), but the default `published_index.x86_64`
is still the earlier HTTP prefix. CI passes the GHCR image with
`--published-index`, so its results differ from this baseline for `kde`,
`niri`, `xfce` and `retained`.

The publish gate compares a wave with this baseline. On the same day, the gate
ran against the image `sha256:8c0812d7…`:

- With the 2026-11-14 baseline, it reported 46 new blockers.
- With this baseline, it reports 5: `libcdio.so.21` (two capabilities) in
  `niri` and in `xfce`, and `libcanberra-gtk3.so.0` in `xfce`. A wave that
  still has them fails the gate.

This baseline also records blockers that only the HTTP prefix has, such as
`libm.so.6(GLIBC_2.44)` in `retained`. The gate does not stop a wave that adds
one of these to the image.
