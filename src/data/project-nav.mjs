// Which group each project's docs belong to, and which of its pages a reader
// wants first. scripts/lib/docs-nav.mjs turns this into the sidebars, and
// docs/project-docs.mdx lists it. Plain data: the browser loads this file.

// Project docs, grouped by what a reader came for. `pages` are the reader's
// pages in reading order. Do not list developer pages: they appear by themselves.
// `about` is the line on /docs/project-docs.
export const PROJECT_GROUPS = [
  {
    label: 'Desktops built from source',
    projects: [
      {slug: 'tromso', label: 'Tromsø (KDE Plasma)', about: 'KDE Plasma image built with BuildStream', pages: ['secure-boot']},
      {slug: 'brussels', label: 'Brussels (XFCE)', about: 'XFCE on Wayland, built with BuildStream', pages: ['secure-boot', 'session-and-locking']},
      {slug: 'athens', label: 'Athens (Pantheon)', about: 'Pantheon image built with BuildStream'},
      {slug: 'ohio', label: 'Ohio (Tuna Desktop)', about: 'Bluefin Dakota with Tuna Desktop in place of GNOME Shell'},
      {slug: 'tuna-desktop', label: 'Tuna Desktop', about: 'A Rust reimplementation of GNOME Shell for TunaOS', pages: ['install', 'walkthrough', 'keymap', 'extensions', 'troubleshooting']},
      {slug: 'dakota', label: 'Dakota (Project Bluefin)', about: 'The related GNOME image from Project Bluefin', pages: ['migration']},
    ],
  },
  {
    label: 'Install and media tools',
    projects: [
      {slug: 'media-writer', label: 'Escape Hatch', about: 'Move a computer to TunaOS, or write a USB installer', nested: [
        {slug: 'bootc-migrate', label: 'bootc-migrate', about: 'Convert a running bootc system in place', pages: ['support-matrix', 'filesystem-support', 'first-boot-repair', 'local-images']},
        {slug: 'bootsahi', label: 'Bootsahi (Apple Silicon)', about: 'Install beside macOS on M1 and M2 Macs', pages: ['gui-walkthrough']},
      ]},
      {slug: 'bootc-installer', label: 'TunaOS installer', about: 'The install wizard for bootc images, on six desktops', pages: ['gui-walkthrough', 'live-iso']},
      {slug: 'iso-builder', label: 'ISO builder', about: 'Build a live ISO in the browser', pages: ['browser-quickstart', 'native/index', 'native/user-guide', 'MULTI-BOOT-DRIVE-MANAGEMENT']},
      {slug: 'tacklebox', label: 'Tacklebox', about: 'Put several bootc images on one USB drive or ISO', pages: ['USER-GUIDE', 'write-medium', 'CONTAINER-IMAGE', 'ENVIRONMENT-VARIABLES']},
      {slug: 'bootables', label: 'Bootables', about: 'A public catalog of bootc images'},
    ],
  },
  {
    label: 'Apps',
    projects: [
      {slug: 'gtk-office-suite', label: 'Office suite', about: 'Letters, Tables and Decks: documents, spreadsheets and slides', pages: ['letters', 'tables', 'decks']},
      {slug: 'tavern', label: 'Tavern', about: 'A graphical app for Homebrew', pages: ['HOMEBREW_FEATURES', 'ACCESSIBILITY', 'DIAGNOSTICS']},
      {slug: 'compass', label: 'Compass', about: 'A keyboard-first launcher', pages: ['getting-started', 'extensions']},
      {slug: 'mariner', label: 'Mariner', about: 'A file manager for GNOME'},
      {slug: 'mandelbrot', label: 'Mandelbrot', about: 'A Matrix chat client for GNOME', pages: ['features']},
      {slug: 'blueshell', label: 'Blueshell', about: 'A terminal for GNOME with container support'},
      {slug: 'ghostty', label: 'Ghostty', about: 'The upstream Ghostty terminal, as TunaOS builds it'},
      {slug: 'quickcast', label: 'Quickcast', about: 'A small GNOME screen recorder'},
      {slug: 'tuna-mail', label: 'Tuna Mail', about: 'Email for Android with Tuta and Proton accounts'},
      {slug: 'tuna-system', label: 'TunaOS System', about: 'Update the system, or go back to the previous version'},
      {slug: 'tuna-remote', label: 'Tuna Remote', about: 'Remote desktop and remote support'},
      {slug: 'gnome-extensions-store', label: 'GNOME Extensions Store', about: 'Find, install and update GNOME Shell extensions'},
      {slug: 'agents', label: 'TunaOS Agents', about: 'Chat with your AI agent in a native window'},
      {slug: 'orca-spiel', label: 'Orca Spiel', about: 'The Orca screen reader with Spiel speech', pages: ['remote-controller', 'remote-controller-commands', 'user-extensions', 'gsettings-schemas']},
      {slug: 'flatpark', label: 'FlatPark', about: 'The community Flatpak remote that carries our apps'},
    ],
  },
  {
    label: 'Command-line tools and services',
    projects: [
      {slug: 'bluefin-cli', label: 'bluefin-cli', about: 'Set up your shell and development tools', pages: [
        'getting-started', 'setup-linux', 'setup-macos', 'setup-windows', 'tools', 'shell-experience', 'menus',
        'profiles', 'configuration', 'brewfile-guide', 'ai', 'cncf', 'gnome', 'vanilla-vs-extra', 'troubleshooting']},
      {slug: 'remora', label: 'Remora', about: 'Add local packages to a bootc system'},
      {slug: 'corral', label: 'Corral', about: 'Run virtual machines and containers', pages: [
        'user-guide', 'vdi', 'host-power', 'deployment-modes', 'backend-support', 'libvirt-backend-setup',
        'incus-backend-setup', 'kubevirt-proxmox-setup', 'troubleshooting']},
      {slug: 'spindle', label: 'Spindle', about: 'A Matrix homeserver in one binary', pages: [
        'deploy', 'operations', 'lifecycle', 'maintenance', 'metrics', 'rate-limits', 'delegated-auth', 'matrix-rtc',
        'mesh-federation', 'synapse-migration-drill', 'synapse-kubernetes-cutover', 'troubleshooting']},
    ],
  },
];

// Repositories that build, test and ship everything else. Their readers are
// contributors, so they live in the Contribute sidebar.
export const INFRA_GROUPS = [
  {
    label: 'Packages and releases',
    projects: [
      {slug: 'tunaos-packages', label: 'tunaos-packages'},
      {slug: 'homebrew-tap', label: 'homebrew-tap'},
      {slug: 'scoop-bucket', label: 'scoop-bucket'},
      {slug: 'changelog-action', label: 'changelog-action'},
      {slug: 'branding', label: 'branding'},
    ],
  },
  {
    label: 'Build and test',
    projects: [
      {slug: 'bst-image-template', label: 'bst-image-template'},
      {slug: 'bst-ci', label: 'bst-ci'},
      {slug: 'ci', label: 'ci'},
      {slug: 'cluster', label: 'cluster'},
      {slug: 'tuna-auth', label: 'tuna-auth'},
    ],
  },
  {
    label: 'Agent tools',
    projects: [
      {slug: 'hive-lite', label: 'hive-lite'},
      {slug: 'gnome-hive-monitor', label: 'GNOME Hive Monitor'},
      {slug: 'ccleft', label: 'ccleft'},
    ],
  },
  {
    label: 'Libraries',
    projects: [
      {slug: 'proton-unofficial-sdk', label: 'proton-unofficial-sdk'},
      {slug: 'tuta-unofficial-sdk', label: 'tuta-unofficial-sdk'},
      {slug: 'speechd-spiel', label: 'speechd-spiel'},
      {slug: 'libspiel', label: 'libspiel'},
      {slug: 'libspeechprovider', label: 'libspeechprovider'},
      {slug: 'speech-provider-espeak', label: 'speech-provider-espeak'},
      {slug: 'speech-provider-piper', label: 'speech-provider-piper'},
    ],
  },
];

// Retired or replaced. The pages stay published so that old links land
// somewhere. Nothing here is installable or maintained today.
export const ARCHIVED = [
  {slug: 'hive', label: 'Hive (TunaOS fork)'},
  {slug: 'hive-operator', label: 'Hive Operator'},
  {slug: 'protota', label: 'Protota'},
  {slug: 'dualcut', label: 'Dualcut'},
  {slug: 'lifafa', label: 'Lifafa'},
  {slug: 'flatpak-index', label: 'flatpak-index (old Flatpak remote)'},
  {slug: 'debian-copr', label: 'debian-copr'},
  {slug: 'suite-common', label: 'suite-common (Python)'},
  {slug: 'suite-common-rust', label: 'suite-common (early Rust crate)'},
  {slug: 'kde-build-meta', label: 'kde-build-meta'},
  {slug: 'bootc-installer-asahi', label: 'bootc-installer-asahi'},
  {slug: 'bootc-installer-tui', label: 'bootc-installer-tui'},
  {slug: 'tuna-installer-cosmic', label: 'COSMIC installer'},
  {slug: 'tuna-installer-kde', label: 'KDE installer'},
  {slug: 'tuna-installer-niri', label: 'Niri installer'},
  {slug: 'tuna-installer-xfce', label: 'XFCE installer'},
  {slug: 'tromso-iso', label: 'Tromsø ISO'},
  {slug: 'dakota-iso', label: 'Dakota ISO'},
  {slug: 'xfce-linux-iso', label: 'XFCE Linux ISO'},
  {slug: 'ubuntu-26-04-iso', label: 'Ubuntu 26.04 ISO'},
  {slug: 'bonito-x13s', label: 'Bonito X13s'},
  {slug: 'dakota-x13s', label: 'Dakota X13s'},
  {slug: 'ubuntu', label: 'Ubuntu'},
  {slug: 'chunkah', label: 'chunkah'},
];
