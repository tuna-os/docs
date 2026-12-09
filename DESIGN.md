# Website design notes

Who tunaos.org is for, what we want each of those people to do, and the site
rules that follow from that. This is the reference for changes to
`src/pages/`, `src/components/` and the nav; the visual language itself
(Vesper dark base, one blue accent, JetBrains Mono, borderless panels on a 6px
radius, no gradients, no emoji) lives in `src/css/custom.css` and
`src/css/page.module.css`.

## Audiences and their calls to action

Five people arrive here. Each has exactly one thing the site wants them to do
next, and each of those actions is reachable from the front page in one click.

| # | Who | What they want | Primary CTA | Where it goes |
| - | --- | --- | --- | --- |
| 1 | **On Windows, curious about Linux.** Has one machine and cannot repartition it. | To try Linux without risking the machine | **Try from Windows** | `/from-windows` |
| 2 | **Wants a desktop Linux to install.** Comparing distributions, or wants a long-support desktop. | A bootable ISO for their hardware | **Download** | `/download` |
| 3 | **Already runs bootc** (Universal Blue, Bluefin, Fedora Atomic). | A one-line move to a TunaOS image | **Rebase** (`bootc-migrate --target-image …`) | `/download`, docs |
| 4 | **On some other distribution, wants the apps.** Does not care about the OS. | The office suite, terminal, file manager | **Flatpaks** | `/flatpak` |
| 5 | **Builder or contributor.** | The tooling and where the code is | **Build an ISO** / **Docs** / GitHub | `/iso-builder`, `/docs`, GitHub |

Persona 1 is the one the site used to serve worst. The keep-Windows app,
Escape Hatch, is the most distinctive thing the org ships and had no page
at all. It now has its own page, /from-windows, and the footer links to it.

## Rules that follow

1. **One click from the front page to every primary CTA.** The hero carries
   personas 1-3; the nav bar carries 2, 4 and 5. If a CTA needs a second hop,
   the front page is wrong.
2. **Lead with the path, not the product.** People choose how to install
   (from Windows, from a USB stick, by rebasing, in a VM) before they choose
   which image. The "Ways to install" band comes before the image lineup.
3. **Four images, not fourteen.** Albacore, Yellowfin, Skipjack and Bonito are
   the images we ask people to choose between. The other distro bases (Ubuntu,
   Arch, Debian, openSUSE, Gentoo, RHEL, and rolling releases) are real, but
   they are for people who came looking for them: they live on `/variants`
   and in the build matrix, not in the nav bar, the footer, or the docs
   sidebar. Each image has its own section on `/variants`. The old image
   URLs (for example `/marlin`) go to that section through
   `static/_redirects`. BuildStream
   products (Athens, Tromsø, and Brussels) also appear on `/variants`
   and `/matrix` in their own family table, outside distro × desktop cell counts.
4. **Name things plainly.** No pitch copy, no "blazing fast", no exclamation
   points. Say what a thing is and what it runs on.
5. **Wordmark for wide contexts, emoji mark for icons.** The tunaOS identity
   comes from [tuna-os/tunaOS](https://github.com/tuna-os/tunaOS). It is
   vendored into `static/img/identity/`, mapped in `src/data/identity.ts`,
   and verified against its manifest by
   `scripts/checks/check-identity-assets.mjs`. Headers, cards and the hero use
   the variant wordmark (`src/components/Wordmark.tsx`). Small icons, the
   navbar and the favicon use the Noto emoji mark. Each project carries a
   glyph from `src/components/Icon.tsx`, named in its `src/data/projects.ts`
   entry. The interface around these marks stays one hue. Put no other emoji
   in interface text. Emoji stay only where they are content, for example a
   project's own docs that sync from its repository.
   Each BuildStream mark references its namesake. Athens uses the Parthenon.
   Tromsø uses its bridge and an aurora. Brussels uses an original iris.
   Their wordmarks name Pantheon, KDE Plasma and Xfce, respectively.
   Copy these assets from each project's `branding/` source directory.
   Do not change the logos of upstream desktops. Do not use official city
   emblems as TunaOS marks.
6. **Every list on the site derives from `src/data/`.** The nav, the footer,
   the matrix, the picker and the `/variants` catalogue read the same arrays.
   A hand-maintained second copy is how images went missing from menus before.
7. **Build state is read, never written.** What has shipped — which ISOs
   exist, how big they are, when they were built — comes from the ISO index
   (`static/iso-index.json`) through `useIsoIndex`. TunaOS publishes no
   prebuilt ISOs (#819), so the R2 bucket is empty and the index has no
   entries. `update-iso-index.yml` runs only on manual dispatch (#851) until
   the index reads GitHub Releases instead. Until then `/matrix` shows no
   live ISO for any cell. `/matrix` renders the shape of things from
   `src/data/` immediately and the live state on arrival, and says "built;
   live ISO state loads with the index" in between rather than asserting
   something it cannot yet know. Never hand-write a build status into the
   site: it would be wrong within a day and nobody would notice.

8. **bootc-migrate is the smarter `bootc switch`.** Anywhere the site tells
   someone to move to another image (another base, desktop or project), it
   shows `bootc-migrate --target-image …` and links `/docs/bootc-migrate`.
   It takes the same target as `bootc switch`, checks it first, and carries
   `/home`, `/var` and `/etc` across. Plain `bootc switch` stays only where
   it is the whole job: pinning a digest, or updating your own derived image.

## Accessibility

The site is audited with axe-core (WCAG 2.2 A and AA rules) against the built
output; `npm run a11y` runs it over the pages people actually land on and gates
the Workers Build workflow. Keep it at zero violations — the checks that matter
most here are contrast on the dark panels, a visible focus ring on every control,
and real button/label semantics in the image picker and the carousels. Matrix
link names include their visible status and age; inline rebase links are
underlined so they do not rely on color alone.

## Credits

The visual direction is by [@HuntedRaven7](https://github.com/HuntedRaven7)
(website remake, #380). It is credited in the site footer.
