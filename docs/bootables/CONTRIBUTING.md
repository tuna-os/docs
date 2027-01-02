---
sidebar_position: 2
title: "Contributing"
---

Anyone who builds a bootc image can list it, and image-based desktops that are
[not bootc images](#desktops-that-are-not-bootc-images) have a page of their own. The process follows
[Artifact Hub](https://artifacthub.io) and [Flathub](https://flathub.org):
listings live in Git and a bot checks them, boots them and, when it can show
that you speak for the image's source repository, merges them by itself. A person
reviews only what the bot can't decide. After that, the listing's own maintainers
update it without waiting for anyone.

## What an image needs

- Public on a container registry (GitHub Container Registry is the usual one).
- The `containers.bootc=1` label, which bootc base images already set.
- A cosign signature, either:
  - **keyless**, from a GitHub Actions workflow in your repository
    (`cosign sign --yes "$IMAGE@$DIGEST"` with `id-token: write`), or
  - **a key pair**, with `cosign.pub` committed to your repository.
    If you sign without uploading to the public transparency log, add `transparencyLog: false` under `signature`.
- Any architecture bootc supports. Tools that make USB sticks (Escape Hatch among
  them) may need amd64.

## Desktops that are not bootc images

The catalog also lists desktops that are built some other way, such as Vanilla OS
or Ubuntu Core Desktop, on the [More image-based desktops](https://bootables.org/systems.html)
page. They need no signature or bootc label, but they must follow three rules:

1. **Read-only system.** All of the operating system's own files are read-only
   while it runs: the whole root filesystem, or at least `/usr`. Settings in
   `/etc`, `/var` and people's own files may be writable.
2. **Image-based.** The system is delivered and updated as whole images, not
   one package at a time on the computer itself.
3. **Sandboxed apps.** Flatpaks, confined snaps, containers or similar are the
   normal way to add apps.

Add `systems/<id>.yml` in a pull request; the format is in
[schema/system.schema.json](https://github.com/tuna-os/bootables/blob/main/schema/system.schema.json). For each rule, write one
sentence and link a page where the project itself says so. A catalog maintainer
reviews every one of these.

With an `installer` section, Escape Hatch can write the project's own installer to
a USB stick. It names the installer image and the project's checksum file, both on
the project's site: Bootables hosts neither. Escape Hatch refuses a download that
does not match that checksum. Say in `note` what may surprise a newcomer, such as
an installer without windows.

With a `boot` section, the `Other systems` workflow downloads the system from the
project (`boot: installer` for the same installer), compares it with the project's checksum when there is one, and starts it
in a virtual machine. It passes when a graphical screen comes up. That is all it
shows: nothing is installed and nobody signs in. It runs on the pull request and
once a week, and the weekly result is published as the system's `t1`.

In `catalog.json` these systems are in `systems`, never in `entries`, because
installers such as Escape Hatch install what they find in `entries` with bootc.
Their installers are resolved to the newest version every time the catalog is published.

## Two ways to submit

**Pull request.** Fork this repository and add `images/<owner>/<id>/image.yml`,
where `<owner>` is the GitHub owner of your source repository:

```yaml
id: my-image-gnome
name: My Image
variant: GNOME                # optional
summary: One sentence about who it is for.
image: ghcr.io/owner/my-image
tag: stable
source: owner/my-image
signature:
  keyless:
    issuer: https://token.actions.githubusercontent.com
    identityRegexp: ^https://github\.com/owner/my-image/\.github/workflows/build\.yml@refs/heads/main$
  # or, for a key pair:
  # key: https://raw.githubusercontent.com/owner/my-image/main/cosign.pub
desktop: gnome
base: Fedora 44
backend: ostree               # or composefs
architectures: [amd64]
hardware: [nvidia]            # optional: nvidia, handheld, apple, aurora, asahi, arm, server
homepage: https://example.org
maintainers: [your-github-handle]
screenshots:
  - file: screenshots/desktop.png
    caption: The desktop after first boot
```

The full format is in [schema/image.schema.json](https://github.com/tuna-os/bootables/blob/main/schema/image.schema.json).

Visitors can filter the catalog by desktop, base image and hardware. Leave
`hardware` out and the catalog works it out from your variant, keywords,
desktop and architectures (NVIDIA in the variant, `handheld` or a Game Mode
desktop, `mac`, `t2`, `asahi` or `apple-silicon` keywords, arm64 builds, or no
desktop for servers). Set it when that guess is wrong; `hardware: []` means
general PCs only. Use `aurora` or `asahi` to mark an Apple Silicon bootable
image that carries the Aurora Silicon or Asahi Linux kernel, GPU drivers, vendor
firmware loader and Stage 2 boot chain. A generic arm64 image is not Apple
Silicon bootable, so list `hardware: [apple, aurora]` or
`hardware: [apple, asahi]` explicitly unless the catalog can infer it from an
`aurora-silicon` or `asahi` keyword.
Add up to 5 screenshots (PNG, JPEG or WebP, 500 KB each) in `screenshots/`, and
an optional `README.md` with a longer description.

If your project already publishes screenshots, you can link them instead of
copying them, with a credit line that the site shows under them:

```yaml
screenshots:
  - url: https://raw.githubusercontent.com/you/your-image/main/docs/desktop.png
    caption: The desktop after first boot
    credit: Screenshot from the project README
```

The site downloads linked screenshots each night and shrinks them to WebP. If a
link stops working, it keeps the last copy it had.

**Logo and colour.** You can link your project's official logo and give its
brand colour. Installers such as Escape Hatch load the logo from your link and
show it next to your image's name, and use the colour as their accent while
your image is picked. The catalog never copies the logo.

```yaml
logo: https://raw.githubusercontent.com/you/your-image/<commit>/logo.svg
logoDark: https://raw.githubusercontent.com/you/your-image/<commit>/logo-white.png  # optional
color: "#3550ec"
```

- `logo` is an SVG or PNG on your own GitHub or your homepage. Pin it to a
  commit, so the picture people see only changes when you change the link.
- `logoDark` is for a logo that is dark or black, so it still shows on a dark
  background.
- `color` is `#RRGGBB`, from your logo or website. Installers keep text readable
  on it themselves.
- An SVG must not run script, hold HTML or load other files. The check warns if
  it does, or if a link stops working.
- Only link a logo whose licence lets others show it unchanged to name your
  project. [docs/logos.md](https://github.com/tuna-os/bootables/blob/main/docs/logos.md) lists where each logo came from.

A change to these three fields alone needs no new image check or boot test.

Every image with a desktop is also booted in a virtual machine once a week. The
VM signs in to a demo account (user `demo`, password `bootables`, handed in
through systemd credentials, so the installed image is not changed) and the
site shows the first screen, the signed-in desktop and what the Super key opens,
after any screenshots you give. A variant with no screenshots at all shows
those of a sibling with the same name and desktop.

**Issue form.** Open a [Submit an image](https://github.com/tuna-os/bootables/blob/main/issues/new?template=submit-image.yml)
issue. The bot turns it into a pull request that goes through the same checks,
boot test and merge rules as any other, with you as the submitter. To change the
listing, edit the issue. To add your own screenshots, open a pull request against
the bot's `submission/issue-<n>` branch.

## What the bot checks

On every pull request, `PR checks` runs for each changed listing:

1. The YAML matches the schema, the folder matches `owner/id`, and the id is unique.
2. The signing identity or key belongs to the source repository's owner.
3. The image and tag exist and are public.
4. The image has `containers.bootc=1`, and the listed architectures are in it.
5. `cosign verify` passes for the exact digest with the listed identity or key.
   When it fails, the job says who actually signed the image, so you can fix the listing.
6. Screenshots exist, are listed, are 500 KB or less, are real PNG, JPEG or WebP
   pictures that match their file names, and each side is 320 to 7680 pixels.
7. **Boot test.** The exact digest that passed `cosign verify` is installed to a
   disk with `bootc install to-disk` and booted in a virtual machine (job
   `boot <owner>/<id>`). An image with a desktop must reach the signed-in
   desktop of the demo account (user `demo`, password `bootables`, handed in
   through systemd credentials); an image with `desktop: none` must reach a
   login prompt. It tries a plain virtual screen first and a 3D one second.
   The screenshots are in the run's artifacts and in the bot's comment on the
   pull request. Images with no amd64 build can't be booted, since the test
   machines are amd64.

## Review

After the checks pass, the bot decides and leaves one comment on the pull
request with the boot test's screenshots and its reasons.

**It merges by itself** when every changed listing passed the checks and the boot
test, and:

- **Update by a listed maintainer:** always.
- **New listing, or a change by someone not yet a maintainer** (for example
  claiming a listing the catalog team made): the author must be shown, from
  public GitHub data, to speak for the source repository, in one of these ways:
  - the author owns the repository (a repository under their own user), or
  - the author is a **public** member of the organization that owns it
    (`https://github.com/orgs/<org>/people`, then set your membership to Public), or
  - the repository names `@author` in `CODEOWNERS` (`.github/`, the root or
    `docs/`) or `MAINTAINERS`, on its default branch, or
  - the repository has `.github/bootables.yml` on its default branch with
    `maintainers: [author]`.

  All of these need someone who can push to the repository, or own it, to set
  them up. The listing must also not look misleading (below).
- **Removal:** by a listed maintainer, or by someone who speaks for the source
  repository as above.

**A catalog maintainer reviews it** when any of that does not hold, or when the
bot flags something a person should look at:

- the name or id is the same as, contains or looks like (including look-alike
  letters such as `0`/`o` or `1`/`l`, and letters outside plain ASCII) the name or
  id of another owner's listing, a family in `families.yml` or another owner's
  GitHub name. Desktop names and common words such as "linux" or "atomic" are
  fine;
- the name is over 30 characters; the name, variant, summary or description says
  "official", "verified", "certified", "endorsed", "recommended", "best",
  "Bootables" or similar; the name or summary has a web address, is all in
  capitals or has repeated `!` or `?`;
- a screenshot is under 1024 pixels wide or not shaped like a whole screen, or a
  linked screenshot is not on the owner's GitHub (`github.com/<owner>/` or
  `raw.githubusercontent.com/<owner>/`) or the listing's homepage;
- a new or changed `logo` or `logoDark` link is not on the owner's GitHub or the
  listing's homepage;
- the pull request changes anything outside `images/`.

These rules apply to a new listing, a change by someone not yet a maintainer, and
a maintainer's change that renames a listing. When the bot can't show that you
speak for the source repository, its comment says which of the ways above you can
use. After you do, push any commit to the pull request (an empty one is fine) to
run the checks again, or edit the issue if you submitted with the issue form.

Pull requests from people who have not contributed before may need a catalog
maintainer to approve the workflow run once before any checks start.

## After it's listed

The catalog checks every listing each night. A listing whose image goes missing
or loses its signature is marked "Failing checks" right away and hidden after 30
days. An image not rebuilt in 120 days gets a "Not updated in 120 days" badge.

## Listings made by the catalog team

Some popular images were listed by the catalog team so the catalog isn't empty.
Their `maintainers` list is empty. If you maintain one, open a pull request that
adds yourself to `maintainers` (and screenshots, if you like). It merges by itself
if you can be shown to speak for the source repository as described under
[Review](#review); otherwise a catalog maintainer checks it.

## Removal

Open a [Report an image](https://github.com/tuna-os/bootables/blob/main/issues/new?template=report-image.yml) issue.
Owners can remove their own listing with a pull request at any time. The catalog
team removes listings that are malicious, misleading or abandoned.

## Newcomer-safe gating data

The `gating` list in `image.yml` records real-hardware tests, one record for each
starting OS, path and computer tested ([schema](https://github.com/tuna-os/bootables/blob/main/schema/image.schema.json)).
Anyone may propose a change, but only a catalog maintainer merges it; it never
merges by itself. In a listing with `gating` records, a change to what was tested
(such as `image`, `tag`, `source`, `signature`, `architectures` or `desktop`)
waits for a catalog maintainer too, who removes or retests the records it no longer
covers. There is one record at most for each `startingOS`, `path`, `architecture`,
`gpu` and `secureBoot`. To set `newcomerSafe: true` a record needs:

- `evidence`: a link to the report, the real-hardware run id, the installer and
  version tested, and the date. A virtual machine boot test does not count.
- `evidence.digest`: the digest of the image tested (the listing's
  `check.digest` in `catalog.json` at the time of the test).
- A run in which the whole path worked, including getting back to the starting OS
  where the path keeps it. The reviewer checks this in the linked report.
- `minRamGiB` and `minDiskGiB`, `minEspMiB` for `keep` and `replace`, and no `blockers`.
- An `architecture` that is in the listing's `architectures`.

The catalog publishes "Not tested" for a record unless all of these hold:

- the hardware evidence is at most 180 days old;
- the image passed its latest check, and that check is at most 2 days old;
- the entry's `t1`, a boot test in a virtual machine, is a pass of the current
  digest (`check.digest`) that is at most 14 days old ([tiers](https://github.com/tuna-os/bootables/blob/main/docs/testing-tiers.md));
- the entry is not quarantined. Two failed boots in a row of one digest
  quarantine it until a later boot of the current digest passes;
- the record's `architecture` is `amd64`. T1 boots nothing else, so an `arm64`
  record cannot be newcomer-safe yet, even when the listing also has `amd64`.

So a failed boot of the current digest ends the status at once, and a later
passing one restores it. Nothing produces T1 results yet
([#175](https://github.com/tuna-os/bootables/issues/175)), so no record is
published as newcomer-safe for now. A `t1` pass does not replace the real
hardware evidence above.

While the tag points at the digest that was tested, no newer hardware test is
needed. After a rebuild, a record stays newcomer-safe only if, besides the rules
above, the hardware evidence is at most 30 days old and the boot of the new digest
is less than 14 days old. The catalog then adds `bootedDigest` to the record:
`evidence.digest` was tested on real hardware, `bootedDigest` was only booted in a
VM.

```yaml
gating:
  - startingOS: windows
    path: keep
    architecture: amd64
    gpu: intel
    secureBoot: true
    minRamGiB: 8          # example values, not test results
    minDiskGiB: 64
    minEspMiB: 260
    newcomerSafe: true
    evidence:
      url: https://example.org/test-report
      runId: "example-1"
      installer: Escape Hatch 0.0.0
      date: "2026-01-31"
      digest: sha256:0000000000000000000000000000000000000000000000000000000000000000
```

## Writing for newcomers, featuring, and variants

Bootables' audience is people trying Linux for the first time, not
experienced Linux users. Write summaries for them: describe the experience,
not the stack ("A gaming desktop with Steam and game-ready drivers out of
the box", not the base, backend, or compositor). Avoid jargon a newcomer
would have to search for (bootc, Atomic, ostree, image, switch, digest).
Sibling listings must differentiate: if two listings share a name, each
summary says what changes if you pick that one.

**Featuring.** The catalog page features desktops for first-time visitors. Being
featured does not mean tested on real hardware: the site says "Not tested"
unless a newcomer-safe [gating record](#newcomer-safe-gating-data) covers the
visitor's system. A desktop is eligible only when it is not experimental or pre-alpha, is
actively maintained, passes its nightly checks, has screenshots, and
opens in Escape Hatch from a button on its page. The catalog must also mark it
`featurable`: a passing contract check at most 2 days old, a passing virtual
machine boot of the current digest at most 14 days old, and no quarantine
([tiers](https://github.com/tuna-os/bootables/blob/main/docs/testing-tiers.md#failure-rules)). So a new or rebuilt desktop is not
featured until the nightly rotation has booted it. Among eligible
desktops the site prefers the no-USB install. It also ranks a short,
hand-picked list of broadly compatible, well-known projects higher
(`FEATURED_BOOST` in `site/app.js`; currently Bazzite, Bluefin Classic and Aurora).
That list only changes the order among eligible desktops: it never makes a
desktop eligible, and a desktop on it stops being featured the night it
stops meeting the bar.

**Variants.** If your product has variants, mark the one a newcomer should
start with `recommended: true` in its `image.yml` (at most one per name),
and give hardware- or audience-specific variants a plain-language
`variantNote`, such as "For older NVIDIA graphics cards." When no listing
is marked, the site recommends the plain, no-variant listing.

**Variant choice.** If your image has several variants, mark the one a newcomer
should start with using `recommended: true` on that listing (one per product).
`variantNote` is an optional one-sentence note, up to 160 characters, on who a
variant is for; the site shows it in the variant picker. Both are optional.

## Mutation testing

To mutation-test the auto-merge policy functions in `scripts/bootables.py`
(`decide`, `look_only`, `text_flags`, `impersonation_flags`, and
`screenshot_flags`, configured in `setup.cfg` and `mutmut_config.py`):

```sh
pip install -r tests/requirements-mutation.txt
mutmut run
mutmut results
```
