import {existsSync} from 'node:fs';
import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  tutorialSidebar: [
    {
      type: 'category',
      label: 'Get started',
      collapsed: false,
      // The install flow, in order. Every install instruction lives on
      // /download or on these pages; nothing else repeats them.
      items: [
        'intro',
        'getting-started',
        {type: 'link', label: 'Download and install', href: '/download'},
        {
          type: 'category',
          label: 'First-time install guide',
          collapsed: false,
          link: {type: 'doc', id: 'install-guide/index'},
          items: [
            'install-guide/get-media-writer',
            'install-guide/write-usb-stick',
            'install-guide/start-from-usb',
            'install-guide/run-the-installer',
            'install-guide/recovery-key',
            'install-guide/first-start',
            'install-guide/updates-and-undo',
            'install-guide/did-it-work',
            'install-guide/troubleshooting',
            'install-guide/try-in-a-vm',
            'install-guide/keep-windows',
            'install-guide/credits',
          ],
        },
        'installer',
        'choosing-a-variant',
        'validation',
        'system-requirements',
        'secure-boot',
        'tunaos/evaluating-in-a-vm',
        'virtual-machines',
        'faq',
        'apple-silicon',
      ],
    },
    {
      type: 'category',
      label: 'Use TunaOS',
      collapsed: false,
      items: ['desktop-comparison', 'accessibility', 'plasma-shortcuts', 'layering', 'smart-card-login', 'bootc-rollback', 'troubleshooting', 'user-data-backup-strategy', 'verifying-downloads', 'ublue-ecosystem', 'bootc-resources'],
    },
    {
      type: 'category',
      label: 'Guides',
      collapsed: false,
      link: {type: 'doc', id: 'guides/index'},
      items: [
        'accessibility-features-guide',
        'gpu-cuda-setup-guide',
        'ssh-remote-access-guide',
        'performance-tuning',
        'performance-tuning-power-management',
        {type: 'category', label: 'Development', collapsed: true, items: ['guides/AI-DEVELOPMENT-QUICKSTART', 'guides/GAMEDEV-QUICKSTART', 'guides/KERNEL-DEVELOPER-QUICKSTART', 'guides/linux-audio-creative-bootc', 'guides/linux-gaming-bootc']},
        {type: 'category', label: 'Deployment', collapsed: true, items: ['guides/ENTERPRISE-VDI-DEPLOYMENT', 'guides/EDU-LAB-DEPLOYMENT', 'guides/DIGITAL-SIGNAGE-KIOSK-DEPLOYMENT', 'guides/INDUSTRIAL-IOT-EDGE-DEPLOYMENT', 'guides/PUBLIC-LIBRARY-DEPLOYMENT', 'guides/RETAIL-POS-DEPLOYMENT']},
        {type: 'category', label: 'Administration', collapsed: true, items: ['guides/SECURITY-WORKSTATION-QUICKSTART', 'guides/EPHEMERAL-SESSION-RESET']},
      ],
    },
    {
      type: 'category',
      label: 'Variants',
      collapsed: false,
      // Showcase: the rich, visual landing pages (custom React pages), with the
      // detailed per-variant reference docs nested beneath.
      items: [
        {type: 'link', label: 'Albacore — AlmaLinux 10', href: '/variants#albacore'},
        {type: 'link', label: 'Yellowfin — AlmaLinux Kitten', href: '/variants#yellowfin'},
        {type: 'link', label: 'Skipjack — CentOS Stream 10', href: '/variants#skipjack'},
        {type: 'link', label: 'Bonito — Fedora 44', href: '/variants#bonito'},
        {type: 'link', label: 'All variants (Ubuntu, Arch, Debian, …)', href: '/variants'},
        'siblings',
        'ubuntu-core-desktop',
        {type: 'category', label: 'Reference docs', collapsed: true, items: [
          {type: 'doc', id: 'albacore', label: 'Albacore — AlmaLinux 10'},
          {type: 'doc', id: 'yellowfin', label: 'Yellowfin — AlmaLinux Kitten'},
          {type: 'doc', id: 'bonito', label: 'Bonito — Fedora 44'},
          {type: 'doc', id: 'skipjack', label: 'Skipjack — CentOS Stream 10'},
          {type: 'doc', id: 'grouper', label: 'Grouper — Ubuntu 26.04'},
          'gurnard/index',
          'gurnard/pantheon-shortcuts',
          {type: 'doc', id: 'marlin', label: 'Marlin — Arch Linux'},
          {type: 'doc', id: 'gurnard-pantheon', label: 'Pantheon on Gurnard — Ubuntu 24.04'},
          {type: 'doc', id: 'icefish/index', label: 'Icefish — NixOS'},
          'niri-quickstart', 'cosmic-quickstart']},
      ],
    },
    {
      type: 'category',
      label: 'TunaOS',
      link: {type: 'doc', id: 'tunaos/index'},
      items: ['tunaos/introduction', 'tunaos/bootc-usage', 'tunaos/homebrew', 'tunaos/cosmic-desktop', 'tunaos/ai-ml-development', 'tunaos/troubleshooting'],
    },
    {
      type: 'category',
      label: 'BuildStream Desktops',
      collapsed: false,
      items: [
        // Link items, not doc items: these pages set their own
        // sidebar_label in frontmatter synced from their repos, and
        // frontmatter wins over a doc item's label — so a doc item can
        // never show the plain desktop name. A link item can.
        {type: 'link', label: 'Tromsø — KDE Plasma', href: '/docs/tromso'},
        {type: 'link', label: 'Brussels — XFCE', href: '/docs/brussels', className: 'sidebar-alpha'},
        {type: 'link', label: 'Athens — Pantheon', href: '/docs/athens'},
        {type: 'link', label: 'Ohio — Tuna Desktop', href: '/docs/ohio'},
      ],
    },
    {
      type: 'category',
      label: 'Tools',
      collapsed: false,
      items: [
        {type: 'category', label: 'Escape Hatch', link: {type: 'doc', id: 'media-writer/index'}, items: []},
        {type: 'category', label: 'Tacklebox', link: {type: 'doc', id: 'tacklebox/index'}, items: ['tacklebox/USER-GUIDE']},
        {type: 'category', label: 'ISO Builder', link: {type: 'doc', id: 'iso-builder/index'}, items: [{type: 'category', label: 'Native App', link: {type: 'doc', id: 'iso-builder/native/index'}, items: ['iso-builder/native/user-guide']}]},
        {type: 'category', label: 'remora', link: {type: 'doc', id: 'remora/index'}, items: []},
        {type: 'category', label: 'Corral', link: {type: 'doc', id: 'corral/index'}, items: ['corral/user-guide', 'corral/vdi', 'corral/host-power']},
        {
          type: 'category',
          label: 'bluefin-cli',
          link: {type: 'doc', id: 'bluefin-cli/index'},
          items: ['bluefin-cli/ai', 'bluefin-cli/cncf', 'bluefin-cli/gnome', 'bluefin-cli/menus', 'bluefin-cli/tools', 'bluefin-cli/vanilla-vs-extra'],
        },
        {type: 'category', label: 'bootc-migrate', link: {type: 'doc', id: 'bootc-migrate/index'}, items: ['bootc-migrate/filesystem-support']},
        {type: 'category', label: 'Flatpak', link: {type: 'doc', id: 'flatpak/index'}, items: ['flatpak/guide']},
        {type: 'category', label: 'FlatPark', link: {type: 'doc', id: 'flatpark/index'}, items: []},
      ],
    },
    {
      type: 'category', label: 'Services', collapsed: true,
      items: [
        {type: 'category', label: 'Spindle', link: {type: 'doc', id: 'spindle/index'}, items: [
          'spindle/lifecycle', 'spindle/maintenance',
          'spindle/matrix-rtc', 'spindle/mesh-federation', 'spindle/delegated-auth',
          'spindle/benchmarks', 'spindle/metrics', 'spindle/synapse-migration-drill']},
        {type: 'category', label: 'Hive', link: {type: 'doc', id: 'hive/index'}, items: [
          'hive/backend-setup', 'hive/inference-backends', 'hive/OBSERVABILITY', 'hive/HUB_DISASTER_RECOVERY',
          'hive/troubleshooting', 'hive/migration-v1-v2',
          {type: 'category', label: 'Hive Operator', link: {type: 'doc', id: 'hive-operator/index'}, items: [
            'hive-operator/release', 'hive-operator/rotation-promotion',
            'hive-operator/liveness-promotion', 'hive-operator/housekeeping',
            'hive-operator/upstream-ccusage']}]},
        {type: 'category', label: 'Protota', link: {type: 'doc', id: 'protota/index'}, items: [
          'protota/components', 'protota/designer-experience']},
      ],
    },
    {
      type: 'category', label: 'Installers', collapsed: true,
      items: [
        {type: 'category', label: 'bootc-installer', link: {type: 'doc', id: 'bootc-installer/index'}, items: [
          'bootc-installer/gui-walkthrough', 'bootc-installer/live-iso']},
        {type: 'category', label: 'bootc-installer-asahi', link: {type: 'doc', id: 'bootc-installer-asahi/index'}, items: [
          'bootc-installer-asahi/gui-walkthrough']},
        {type: 'category', label: 'Bootsahi', link: {type: 'doc', id: 'bootsahi/index'}, items: [
          'bootsahi/gui-walkthrough']},
      ],
    },
    {
      type: 'category',
      label: 'Apps',
      collapsed: false,
      items: [
        {type: 'category', label: 'Tavern', link: {type: 'doc', id: 'tavern/index'}, items: []},
        {type: 'category', label: 'Compass', link: {type: 'doc', id: 'compass/index'}, items: ['compass/getting-started']},
        {
          type: 'category',
          label: 'Office Suite',
          link: {type: 'doc', id: 'gtk-office-suite/index'},
          items: ['gtk-office-suite/letters', 'gtk-office-suite/tables', 'gtk-office-suite/decks'],
        },
        {type: 'category', label: 'Mariner', link: {type: 'doc', id: 'mariner/index'}, items: []},
        {type: 'category', label: 'Mandelbrot', link: {type: 'doc', id: 'mandelbrot/index'}, items: ['mandelbrot/features']},
        {type: 'category', label: 'Blueshell', link: {type: 'doc', id: 'blueshell/index'}, items: []},
        {type: 'category', label: 'Ghostty', className: 'sidebar-external', link: {type: 'doc', id: 'ghostty/index'}, items: []},
        {type: 'category', label: 'GNOME Hive Monitor', link: {type: 'doc', id: 'gnome-hive-monitor/index'}, items: ['gnome-hive-monitor/observability']},
        {type: 'category', label: 'Orca Spiel', link: {type: 'doc', id: 'orca-spiel/index'}, items: ['orca-spiel/application-developers', 'orca-spiel/remote-controller', 'orca-spiel/remote-controller-commands', 'orca-spiel/user-extensions', 'orca-spiel/gsettings-schemas', 'orca-spiel/generated-help']},
        {type: 'category', label: 'Quickcast', link: {type: 'doc', id: 'quickcast/index'}, items: []},
        {type: 'category', label: 'tuna-desktop', link: {type: 'doc', id: 'tuna-desktop/index'}, items: []},
        {type: 'category', label: 'Tuna Mail', link: {type: 'doc', id: 'tuna-mail/index'}, items: []},
        {type: 'category', label: 'TunaOS System', link: {type: 'doc', id: 'tuna-system/index'}, items: []},
      ],
    },
    {
      type: 'category',
      label: 'For developers',
      collapsed: true,
      // Roadmaps, contributor guides, specs, architecture and test notes.
      // Readers who only want to install and use TunaOS never need these, so
      // they stay out of the sections above.
      items: [
        {type: 'category', label: 'TunaOS', items: [
          'tunaos/ROADMAP', 'tunaos/CONTRIBUTING', 'tunaos/SECURITY', 'tunaos/hacktoberfest-2026',
          'architecture', 'site-architecture', 'tunaos/building', 'tunaos/platform-engineering',
          'tunaos/live-iso-generation', 'tunaos/ci-cd', 'sync-org-docs-guide']},
        {type: 'category', label: 'Tromsø', items: ['tromso/SPEC', 'tromso/ROADMAP', 'tromso/SECURITY', 'tromso/CONTRIBUTING', 'tromso/ci-and-iso-pipeline']},
        {type: 'category', label: 'Brussels', items: ['brussels/docs-README', 'brussels/CONTRIBUTING', 'brussels/ROADMAP', 'brussels/SECURITY', 'brussels/ci-and-iso-pipeline', 'brussels/signing', 'brussels/winblues']},
        {type: 'category', label: 'Ohio', items: ['ohio/SECURITY', 'ohio/CONTRIBUTING', 'ohio/build', 'ohio/ci', 'ohio/workflow', 'ohio/live-iso', 'ohio/oci-assembly', 'ohio/patches', 'ohio/pr-checklist', 'ohio/feedback-loop', 'ohio/tunaos-live-iso', 'ohio/speech', 'ohio/branding']},
        {type: 'category', label: 'Tacklebox', items: ['tacklebox/ARCHITECTURE', 'tacklebox/github-iso-setup', 'tacklebox/TODO', 'tacklebox/ROADMAP', 'tacklebox/SECURITY', 'tacklebox/CONTRIBUTING', 'tacklebox/opfs-streaming-handoff']},
        {type: 'category', label: 'Corral', items: [
          'corral/ROADMAP', 'corral/SPEC', 'corral/architecture', 'corral/api', 'corral/backend-support', 'corral/backend-parity',
          'corral/ci-boot-gate', 'corral/first-party-plugins', 'corral/kubevirt-proxmox-setup', 'corral/plugin-marketplace',
          'corral/proxmox-api', 'corral/testing']},
        {type: 'category', label: 'bluefin-cli', items: ['bluefin-cli/ROADMAP', 'bluefin-cli/CONTRIBUTING']},
        {type: 'category', label: 'bootc-migrate', items: [
          'bootc-migrate/architecture', 'bootc-migrate/luks-testing', 'bootc-migrate/testing', 'bootc-migrate/references',
          'bootc-migrate/ROADMAP', 'bootc-migrate/CONTRIBUTING', 'bootc-migrate/cfs-cli-generations']},
        {type: 'category', label: 'Flatpak', items: [
          'flatpak-remote-operations', 'flatpak-index/index', 'flatpak-index/METAINFO', 'flatpak-index/SCREENSHOTS',
          'flatpak-index/OBSERVABILITY', 'flatpak-index/CONTRIBUTING', 'flatpak-index/ROADMAP']},
        {type: 'category', label: 'tunaos-packages', link: {type: 'doc', id: 'tunaos-packages/index'}, items: [
          'tunaos-packages/ARCHITECTURE', 'tunaos-packages/PACKAGE_FACTORY', 'tunaos-packages/PATCH_POLICY', 'tunaos-packages/ROADMAP',
          'tunaos-packages/SECURITY', 'tunaos-packages/TIDEFORGE-READINESS', 'tunaos-packages/UPSTREAM_PARITY', 'tunaos-packages/XFWL4-PORTING',
          'tunaos-packages/hummingbird-desktop-gap', 'tunaos-packages/CONTRIBUTING']},
        {type: 'category', label: 'bst-image-template', link: {type: 'doc', id: 'bst-image-template/index'}, items: [
          'bst-image-template/desktops', 'bst-image-template/iso', 'bst-image-template/layered',
          'bst-image-template/signing', 'bst-image-template/reference']},
        {type: 'category', label: 'tuna-auth', link: {type: 'doc', id: 'tuna-auth/index'}, items: ['tuna-auth/SECURITY']},
        {type: 'category', label: 'Spindle', items: [
          'spindle/SPEC', 'spindle/conformance-testing', 'spindle/releasing', 'spindle/CONTRIBUTING', 'spindle/ROADMAP', 'spindle/SECURITY']},
        {type: 'category', label: 'Hive', items: [
          'hive/architecture', 'hive/federation-design', 'hive/development', 'hive/CONTRIBUTING', 'hive/ROADMAP', 'hive/SECURITY']},
        {type: 'category', label: 'Protota', items: [
          'protota/diagnostics-design', 'protota/render-api', 'protota/runtime-probe', 'protota/source-widget-architecture',
          'protota/OBSERVABILITY_ASSESSMENT', 'protota/CONTRIBUTING', 'protota/ROADMAP', 'protota/SECURITY']},
        {type: 'category', label: 'bootc-installer', items: [
          'bootc-installer/MIGRATION', 'bootc-installer/PARITY', 'bootc-installer/RELEASE', 'bootc-installer/DESIGN-AUDIT',
          'bootc-installer/CONTRIBUTING', 'bootc-installer/ROADMAP']},
        {type: 'category', label: 'bootc-installer-asahi', items: [
          'bootc-installer-asahi/UNIFIED-INSTALL-CONTRACT', 'bootc-installer-asahi/TESTING-CHECKLIST', 'bootc-installer-asahi/DESIGN',
          'bootc-installer-asahi/CONTRIBUTING', 'bootc-installer-asahi/ROADMAP']},
        {type: 'category', label: 'Apps', items: [
          'tavern/ROADMAP', 'tavern/CONTRIBUTING', 'compass/CONTRIBUTING',
          'gnome-hive-monitor/CONTRIBUTING', 'gnome-hive-monitor/ROADMAP', 'tuna-system/ROADMAP', 'orca-spiel/CONTRIBUTING']},
        {type: 'category', label: 'Libraries', items: [
          {type: 'doc', id: 'proton-unofficial-sdk/index', label: 'proton-unofficial-sdk'},
          {type: 'doc', id: 'tuta-unofficial-sdk/index', label: 'tuta-unofficial-sdk'},
          {type: 'doc', id: 'libspiel/index', label: 'libspiel'},
          {type: 'doc', id: 'libspeechprovider/index', label: 'libspeechprovider'},
          {type: 'doc', id: 'speech-provider-espeak/index', label: 'speech-provider-espeak'},
          {type: 'doc', id: 'speech-provider-piper/index', label: 'speech-provider-piper'},
          {type: 'doc', id: 'speechd-spiel/index', label: 'speechd-spiel'}]},
        {
          type: 'category',
          label: 'Archived',
          // Retired repositories and images. The pages stay published so old
          // links still land somewhere, but nothing here is installable today.
          items: [
            {type: 'doc', id: 'tromso-iso/index', label: 'Tromsø ISO'},
            {type: 'doc', id: 'dakota-iso/index', label: 'Dakota ISO'},
            {type: 'doc', id: 'xfce-linux-iso/index', label: 'XFCE Linux ISO'},
            {type: 'doc', id: 'ubuntu-26-04-iso/index', label: 'Ubuntu 26.04 ISO'},
            {type: 'doc', id: 'bonito-x13s/index', label: 'Bonito X13s'},
            {type: 'doc', id: 'dakota-x13s/index', label: 'Dakota X13s'},
            {type: 'doc', id: 'ubuntu/index', label: 'Ubuntu'},
            {type: 'doc', id: 'bootc-installer-tui/index', label: 'bootc-installer-tui'},
            {type: 'doc', id: 'chunkah/index', label: 'chunkah'},
            {type: 'doc', id: 'lifafa/index', label: 'lifafa'},
            {type: 'doc', id: 'tuna-installer-cosmic/gui-walkthrough', label: 'COSMIC installer walkthrough'},
            {type: 'doc', id: 'tuna-installer-kde/gui-walkthrough', label: 'KDE installer walkthrough'},
            {type: 'doc', id: 'tuna-installer-niri/gui-walkthrough', label: 'Niri installer walkthrough'},
            {type: 'doc', id: 'tuna-installer-xfce/gui-walkthrough', label: 'XFCE installer walkthrough'},
          ],
        },
      ],
    },
    {type: 'html', value: '<div class="sidebar-section-label">Community</div>', defaultStyle: true},
    'community',
    {type: 'category', label: 'Dakota (Bluefin)', className: 'sidebar-external', link: {type: 'doc', id: 'dakota/index'}, items: ['dakota/migration']},
  ],
};

// Many entries point into docs/<project>/ trees that sync-org-docs rewrites
// from their source repos every day. A page renamed or removed upstream used
// to fail the whole build (checkSidebarsDocIds), which blocked every synced
// update for a week until someone edited this file. An entry whose page is
// gone is now dropped with a warning instead; the build log still names it.
type Item = Extract<SidebarsConfig[string], unknown[]>[number];

function docExists(id: string): boolean {
  return ['.md', '.mdx'].some(ext => existsSync(`docs/${id}${ext}`));
}

function present(items: Item[]): Item[] {
  return items.flatMap<Item>(item => {
    if (typeof item === 'string') {
      if (docExists(item)) return [item];
      console.warn(`[sidebars] dropping '${item}': docs/${item}.md is gone`);
      return [];
    }
    if (item && typeof item === 'object' && 'type' in item) {
      if (item.type === 'doc' && !docExists(item.id)) {
        console.warn(`[sidebars] dropping '${item.id}': docs/${item.id}.md is gone`);
        return [];
      }
      if (item.type === 'category') {
        const category = {...item, items: present(item.items as Item[])};
        if (category.link && category.link.type === 'doc' && !docExists(category.link.id)) {
          console.warn(`[sidebars] '${category.label}' loses its link: docs/${category.link.id}.md is gone`);
          delete category.link;
        }
        if (!category.link && category.items.length === 0) {
          console.warn(`[sidebars] dropping '${category.label}': none of its pages is left`);
          return [];
        }
        return [category];
      }
    }
    return [item];
  });
}

for (const name of Object.keys(sidebars)) {
  sidebars[name] = present(sidebars[name] as Item[]);
}

export default sidebars;
