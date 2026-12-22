import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import {readdirSync} from 'node:fs';
import {MAIN_VARIANTS} from './src/data/variants';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

// Pages that are built and reachable by URL but must not be listed: not in the
// sitemap, not in search, not linked from nav, footer or src/data/. Each one
// also sets `noindex, nofollow` and is named in static/_headers.
// /switch-to-bazzite waits for Universal Blue's approval of the Bazzite mark.
const UNLISTED_ROUTES = ['/switch-to-bazzite'];

// These sections are part of the TunaOS docs, so they stay in the ROOT index.
// A search from any reader page then finds the guides and the install steps.
const READER_SECTIONS = new Set(['flatpak', 'guides', 'gurnard', 'icefish', 'install-guide', 'tunaos']);

// One search index per project tree. A single index for the whole
// site outgrew the 25 MiB Cloudflare Workers asset limit (search-index.json
// reached 25.5 MiB), so each project's docs/<slug> gets its own search context
// and file. All other pages keep the ROOT index.
const SEARCH_CONTEXTS = readdirSync('docs', {withFileTypes: true})
  .filter((entry) => entry.isDirectory() && !READER_SECTIONS.has(entry.name))
  .map((entry) => `docs/${entry.name}`)
  .sort();

const config: Config = {
  title: 'TunaOS',
  tagline: 'Linux desktops as bootc images, built from source',
  favicon: 'img/identity/emoji/tunaos.svg',

  // Future flags, see https://docusaurus.io/docs/api/docusaurus-config#future
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },

  // Set the production url of your site here
  url: 'https://tunaos.org',
  // Set the /<baseUrl>/ pathname under which your site is served
  baseUrl: '/',
  trailingSlash: false,
  onBrokenLinks: "warn",

  markdown: {
    // Every page is parsed as MDX, where `<!-- ... -->` is a syntax error.
    // This compat flag turns HTML comments into MDX comments, and it was on by
    // default until `future.v4` started disabling it in Docusaurus 3.10 — which
    // broke the build on the `<!-- truncate -->` marker in every blog post.
    // Writing `{/* ... */}` instead is not a drop-in replacement: an MDX
    // comment survives createExcerpt(), so a leading comment becomes the
    // page's meta description.
    mdx1Compat: {comments: true},
    hooks: {
      // Moved from the top-level `onBrokenMarkdownLinks` option, deprecated for removal in Docusaurus v4.
      onBrokenMarkdownLinks: 'warn',
    },
  },

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
      [
        'classic',
        {
          docs: {
            sidebarPath: './sidebars.ts',
            // The build notes of the install video are not pages of the guide.
            exclude: ['install-guide/video/**'],
            editUrl:
              'https://github.com/tuna-os/docs/tree/main/',
          },
          blog: {
            routeBasePath: 'blog',
            showReadingTime: true,
            blogTitle: 'TunaOS Blog',
            blogDescription: 'Announcements and engineering updates from the TunaOS project.',
            blogSidebarTitle: 'Recent posts',
            blogSidebarCount: 10,
            editUrl: 'https://github.com/tuna-os/docs/tree/main/',
            feedOptions: {
              type: ['rss', 'atom'],
              title: 'TunaOS Blog',
              description: 'Announcements and engineering updates from the TunaOS project.',
              copyright: `Copyright © ${new Date().getFullYear()} TunaOS Project.`,
            },
          },
          theme: {
            customCss: './src/css/custom.css',
          },
          sitemap: {
            // Unlisted previews: keep them out of the sitemap. See
            // src/components/SwitchToBazzite/README.md.
            ignorePatterns: UNLISTED_ROUTES.flatMap((r) => [r, `${r}/**`]),
          },
        } satisfies Preset.Options,
      ],
  ],

  // Local search index built at build time — no external service/API key
  // needed (unlike Algolia DocSearch).
  themes: [
    [
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: true,
        indexDocs: true,
        indexPages: true,
        docsRouteBasePath: '/docs',
        searchContextByPaths: SEARCH_CONTEXTS,
        // Unlisted previews stay out of the search index too.
        ignoreFiles: UNLISTED_ROUTES.map((r) => new RegExp(`^${r.slice(1)}(/|$)`)),
      },
    ],
  ],

  themeConfig: {
    // Replace with your project's social card
    image: 'img/tunaos-social-card.png',
    colorMode: {
      // The TunaOS look is ocean-dark; land everyone there first.
      defaultMode: 'dark',
      disableSwitch: false,
    },
    navbar: {
      logo: {
        alt: 'TunaOS',
        // The header stays dark in both themes. The unsuffixed source has light ink.
        src: 'img/identity/wordmarks/tunaos.svg',
        className: 'tunaos-wordmark',
        width: 125,
        height: 32,
      },
      items: [
        {to: '/download', label: 'Download', position: 'left'},
        {to: '/from-windows', label: 'From Windows', position: 'left'},
        {to: '/projects', label: 'Projects', position: 'left'},
        {
          type: 'docSidebar',
          sidebarId: 'tutorialSidebar',
          position: 'left',
          label: 'Docs',
        },
        {to: '/blog', label: 'Blog', position: 'left'},
        {
          href: 'https://github.com/tuna-os/tunaOS',
          position: 'right',
          className: 'header-github-link',
          'aria-label': 'GitHub repository',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'TunaOS',
          items: [
            {
              label: 'Download',
              to: '/download',
            },
            {
              label: 'Try from Windows',
              to: '/from-windows',
            },
            {
              label: 'Documentation',
              to: 'docs/intro',
            },
            {
              label: 'Project docs',
              to: 'docs/project-docs',
            },
            {
              label: 'Contribute',
              to: 'docs/contribute',
            },
            {
              label: 'Troubleshooting',
              to: 'docs/troubleshooting',
            },
            {
              label: 'Blog',
              to: '/blog',
            },
          ],
        },
        {
          title: 'Images',
          items: [
            {label: 'Flagship: BuildStream images', to: '/docs/siblings'},
            ...MAIN_VARIANTS.map((v) => ({label: `${v.name} (${v.base})`, to: `/variants#${v.id}`})),
            {label: 'All variants', to: '/variants'},
            {label: 'Build matrix', to: '/matrix'},
            // Restore the 'Build health' link (/build-health) when tuna-os/tunaOS
            // publishes docs/build-health.json. Until then the page has no data.
            {label: 'Adoption metrics', to: '/metrics'},
          ],
        },
        {
          title: 'Community',
          items: [
            {
              label: 'Matrix Chat',
              href: 'https://matrix.to/#/%23tunaos:reilly.asia',
            },
            {
              label: 'AlmaLinux Atomic SIG',
              href: 'https://chat.almalinux.org/almalinux/channels/sigatomic',
            },
          ],
        },
        {
          title: 'More',
          items: [
            {
              label: 'GitHub',
              href: 'https://github.com/tuna-os/tunaOS',
            },
            {
              label: 'Donate AI CLI time',
              href: 'https://hub.tunaos.org/#contribute',
            },
            {
              label: 'Flatpaks',
              to: '/flatpak',
            },
            {
              label: 'Project Bluefin',
              href: 'https://docs.projectbluefin.io',
            },
            {
              label: 'AlmaLinux Wiki',
              href: 'https://wiki.almalinux.org',
            },
          ],
        },
      ],
      copyright:
        `Copyright © ${new Date().getFullYear()} TunaOS Project. ` +
        'Site design by <a href="https://github.com/HuntedRaven7">HuntedRaven</a>. ' +
        'Built with Docusaurus.',
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
