import {existsSync} from 'node:fs';
import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';
import {archiveSidebar, infraSidebar, projectSidebar} from './scripts/lib/docs-nav.mjs';

// Three sidebars, one per reader:
//
//   tutorialSidebar    people who install and use TunaOS
//   projectsSidebar    people who use one of the other projects
//   contributeSidebar  people who work on any of it
//
// The first one is written by hand, in reading order. The project trees come
// from scripts/lib/docs-nav.mjs, which reads docs/<slug>/ from disk. Change
// the group, the name or the first pages of a project in
// src/data/project-nav.mjs.
//
// `npm run check-sidebar-coverage` fails when a page is in no sidebar.

const sidebars: SidebarsConfig = {
  tutorialSidebar: [
    {
      type: 'category',
      label: 'Get started',
      collapsed: false,
      items: [
        'intro',
        'getting-started',
        'system-requirements',
        'choosing-a-variant',
        'desktop-comparison',
        'faq',
      ],
    },
    {
      type: 'category',
      label: 'Install',
      collapsed: false,
      // Every install instruction lives on /download or on these pages;
      // nothing else repeats them.
      items: [
        {type: 'link', label: 'Download', href: '/download'},
        {
          type: 'category',
          label: 'First-time install guide',
          collapsed: true,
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
        {
          type: 'category',
          label: 'Virtual machines',
          collapsed: true,
          items: ['tunaos/evaluating-in-a-vm', 'virtual-machines'],
        },
        'verifying-downloads',
        'secure-boot',
        'apple-silicon',
        'validation',
      ],
    },
    {
      type: 'category',
      label: 'Use your system',
      collapsed: false,
      items: [
        'tunaos/bootc-usage',
        'bootc-rollback',
        'tunaos/homebrew',
        {type: 'category', label: 'TunaOS apps on Flatpak', link: {type: 'doc', id: 'flatpak/index'}, items: ['flatpak/guide']},
        'layering',
        'user-data-backup-strategy',
        'ssh-remote-access-guide',
        'smart-card-login',
        {type: 'category', label: 'Accessibility', collapsed: true, items: ['accessibility', 'accessibility-features-guide']},
        {type: 'category', label: 'Desktop guides', collapsed: true, items: ['cosmic-quickstart', 'niri-quickstart', 'plasma-shortcuts', 'gurnard/pantheon-shortcuts']},
        {type: 'category', label: 'Performance and GPU', collapsed: true, items: ['performance-tuning', 'performance-tuning-power-management', 'gpu-cuda-setup-guide']},
      ],
    },
    'troubleshooting',
    {
      type: 'category',
      label: 'Guides by use',
      collapsed: true,
      link: {type: 'doc', id: 'guides/index'},
      items: [
        {type: 'category', label: 'Development', collapsed: false, items: ['tunaos/ai-ml-development', 'guides/GAMEDEV-QUICKSTART', 'guides/KERNEL-DEVELOPER-QUICKSTART', 'guides/SECURITY-WORKSTATION-QUICKSTART']},
        {type: 'category', label: 'Home and studio', collapsed: false, items: ['guides/linux-gaming-bootc', 'guides/linux-audio-creative-bootc']},
        {type: 'category', label: 'Fleets and deployment', collapsed: false, items: ['tunaos/platform-engineering', 'guides/ENTERPRISE-VDI-DEPLOYMENT', 'guides/EDU-LAB-DEPLOYMENT', 'guides/PUBLIC-LIBRARY-DEPLOYMENT', 'guides/DIGITAL-SIGNAGE-KIOSK-DEPLOYMENT', 'guides/RETAIL-POS-DEPLOYMENT', 'guides/INDUSTRIAL-IOT-EDGE-DEPLOYMENT', 'guides/EPHEMERAL-SESSION-RESET']},
      ],
    },
    {
      type: 'category',
      label: 'Images',
      collapsed: true,
      items: [
        'siblings',
        {type: 'link', label: 'All images with downloads', href: '/variants'},
        {type: 'doc', id: 'albacore', label: 'Albacore (AlmaLinux 10)'},
        {type: 'doc', id: 'yellowfin', label: 'Yellowfin (AlmaLinux Kitten)'},
        {type: 'doc', id: 'skipjack', label: 'Skipjack (CentOS Stream 10)'},
        {type: 'doc', id: 'bonito', label: 'Bonito (Fedora 44)'},
        {type: 'doc', id: 'grouper', label: 'Grouper (Ubuntu 26.04)'},
        {type: 'doc', id: 'marlin', label: 'Marlin (Arch Linux)'},
        {type: 'doc', id: 'wolffish', label: 'Wolffish (Wolfi)'},
        {type: 'doc', id: 'hummingbird', label: 'Hummingbird (Fedora Hummingbird)'},
        // Link item: the page's synced sidebar_label overrides a doc label.
        {type: 'category', label: 'Icefish (NixOS)', link: {type: 'doc', id: 'icefish/index'}, items: []},
        {type: 'doc', id: 'gurnard-pantheon', label: 'Gurnard (retired)'},
        'ubuntu-core-desktop',
      ],
    },
    {
      type: 'category',
      label: 'Community and background',
      collapsed: true,
      items: ['community', 'ublue-ecosystem', 'bootc-resources'],
    },
    {type: 'html', value: '<hr class="sidebar-divider">'},
    {type: 'ref', id: 'project-docs', label: 'Project docs'},
    {type: 'ref', id: 'contribute', label: 'Contribute'},
  ],

  projectsSidebar: [
    {type: 'ref', id: 'intro', label: '← TunaOS docs'},
    'project-docs',
    ...projectSidebar(),
    {type: 'category', label: 'Archived', collapsed: true, items: archiveSidebar()},
  ],

  contributeSidebar: [
    {type: 'ref', id: 'intro', label: '← TunaOS docs'},
    'contribute',
    'donate-compute',
    {
      type: 'category',
      label: 'TunaOS images',
      collapsed: false,
      items: [
        {type: 'category', label: 'tunaOS repository', link: {type: 'doc', id: 'tunaos/index'}, items: []},
        'architecture',
        'tunaos/building',
        'tunaos/live-iso-generation',
        'tunaos/ci-cd',
        'tunaos/troubleshooting',
        'tunaos/ROADMAP',
        'tunaos/CONTRIBUTING',
        'tunaos/SECURITY',
        'tunaos/hacktoberfest-2026',
      ],
    },
    {
      type: 'category',
      label: 'This website',
      collapsed: false,
      items: ['site-architecture', 'sync-org-docs-guide', 'observability', 'adoption-metrics', 'flatpak-remote-operations'],
    },
    ...infraSidebar(),
  ],
};

// The sync can rename or remove a page upstream. An entry whose page is gone
// is dropped with a warning, so that one rename does not fail the whole build
// and block every synced update. check-sidebar-coverage reports it as an error.
type Item = Extract<SidebarsConfig[string], unknown[]>[number];

function docExists(id: string): boolean {
  return ['.md', '.mdx'].some(ext => existsSync(`docs/${id}${ext}`));
}

const missing: string[] = [];

function present(items: Item[]): Item[] {
  return items.flatMap<Item>(item => {
    if (typeof item === 'string') {
      if (docExists(item)) return [item];
      missing.push(item);
      return [];
    }
    if (item && typeof item === 'object' && 'type' in item) {
      if ((item.type === 'doc' || item.type === 'ref') && !docExists(item.id)) {
        missing.push(item.id);
        return [];
      }
      if (item.type === 'category') {
        const category = {...item, items: present(item.items as Item[])};
        if (category.link && category.link.type === 'doc' && !docExists(category.link.id)) {
          missing.push(category.link.id);
          delete category.link;
        }
        if (!category.link && category.items.length === 0) return [];
        return [category];
      }
    }
    return [item];
  });
}

for (const name of Object.keys(sidebars)) {
  sidebars[name] = present(sidebars[name] as Item[]);
}
for (const id of missing) console.warn(`[sidebars] dropping '${id}': docs/${id}.md is gone`);

export {missing};
export default sidebars;
