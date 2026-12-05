import type {IconName} from '@site/src/components/Icon';
import {WOOTC_INSTALLER_SIZE, WOOTC_INSTALLER_URL} from '@site/src/data/wootc';

// Shared metadata for per-project landing pages (src/pages/<project>.tsx),
// rendered by src/components/ProjectLanding. Copy is sourced from each
// project's own docs under docs/<project>/.

export type ProjectStatus = 'stable' | 'beta' | 'alpha' | 'experimental' | 'internal';

export type ProjectCategory = 'os' | 'apps' | 'install' | 'tools';

export const CATEGORY_ORDER: ProjectCategory[] = ['os', 'apps', 'install', 'tools'];

export const CATEGORY_LABELS: Record<ProjectCategory, {title: string; blurb: string}> = {
  os: {
    title: 'The operating system',
    blurb: 'The images you install, the desktops they carry, and the desktop TunaOS is building itself.',
  },
  apps: {
    title: 'Apps',
    blurb: 'The programs you use every day — office, files, mail, chat and more — most of them Flatpaks that run on any Linux.',
  },
  install: {
    title: 'Install and migrate',
    blurb: 'The tools that get TunaOS onto a computer: from Windows, from macOS, from another Linux, or from a USB stick.',
  },
  tools: {
    title: 'Tools and infrastructure',
    blurb: 'Servers, VM tooling and bootc utilities — the machinery behind the OS, useful in its own right.',
  },
};

export type PFeature = {emoji: string; title: string; text: string};
export type PInstall = {label: string; code: string};
export type PShot = {src: string; alt: string};
export type PHighlight = {title: string; text: string};
// A "why this over the thing it forks" section: a heading, an optional
// intro (HTML), and one card per reason.
export type PComparison = {title: string; intro?: string; items: PHighlight[]};
// A measurements table. `columns[0]` heads the row labels; every row has
// one cell per column. `intro` (HTML) says what was measured and how.
export type PPerformance = {intro: string; columns: string[]; rows: string[][]};

export type PBuildStream = {
  base: string;
  desktop: string;
  image?: string;
  target?: string;
  codename?: string;
};

export type BuildStreamProject = Project & {buildstream: PBuildStream};

export type Project = {
  id: string; // route slug (/<id>) + docs slug (/docs/<id>)
  emoji: string;
  // Glyph used on cards and in the carousel when a project mark is not set.
  icon: IconName;
  name: string;
  status: ProjectStatus;
  category: ProjectCategory;
  tagline: string;
  // One plain-English line that says what the project is for, shown under
  // the name on the /projects card. A newcomer should not need the
  // tagline's small print to learn what "Letters" or "Lifafa" does.
  plain?: string;
  lede: string;
  accent: string;
  accent2: string;
  repo: string;
  // Doc path, usually /docs/<id>. Omit it until the sync has created that
  // tree, or the Documentation button links nowhere.
  docs?: string;
  // Optional primary CTA beyond Docs + GitHub.
  cta?: {label: string; to: string};
  // One line under the hero buttons: what the CTA downloads and who it is for.
  ctaNote?: string;
  // Flatpak app ID (renders as install button linking to /install?app=).
  flathub?: string;
  // Rust variant Flatpak app ID (renders as a separate Install button).
  flatpakRust?: string;
  stats?: {label: string; value: string}[];
  features: PFeature[];
  install?: PInstall[];
  screenshots?: PShot[];
  // Dakota-style intro highlights (bold title + description cards).
  highlights?: PHighlight[];
  comparison?: PComparison;
  performance?: PPerformance;
  // External project (not in tuna-os org).
  external?: boolean;
  externalLink?: string;
  // Use the project emoji as a large animated background in the hero.
  heroEmojiLarge?: boolean;
  // Custom logo URL (rendered instead of emoji in hero).
  logo?: string;
  // If true, the logo is already light-colored — skip the invert filter.
  logoLight?: boolean;
  // Product mark used in compact cards, separate from a hero wordmark.
  mark?: string;
  wallpaper?: PShot;
  buildstream?: PBuildStream;
};

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  stable: 'Stable',
  beta: 'Beta',
  alpha: 'Alpha',
  experimental: 'Experimental',
  internal: 'Internal',
};

export const PROJECTS: Project[] = [
  {
    id: 'wootc',
    icon: 'window',
    emoji: '🪟',
    name: 'wootc',
    status: 'alpha',
    category: 'install',
    plain: 'Installs TunaOS next to Windows — no USB stick needed.',
    tagline: 'Install TunaOS next to Windows, without a USB stick. Windows stays.',
    lede:
      'wootc puts a TunaOS desktop in one file next to your Windows files and adds TunaOS to the start-up menu. It does not change your Windows partitions, and Windows starts by default until you choose otherwise. To remove it, uninstall wootc in Windows Settings › Apps. This is an alpha: the uninstaller tries to remove everything, but it can leave files or a start-up entry behind.',
    accent: '#5dabf0',
    accent2: '#7bbdf5',
    repo: 'https://github.com/tuna-os/wootc',
    docs: '/docs/wootc',
    cta: {label: 'Download for Windows', to: WOOTC_INSTALLER_URL},
    ctaNote: `TunaOS-Installer.exe · ${WOOTC_INSTALLER_SIZE} · for Windows 10 and 11 PCs only`,
    stats: [
      {label: 'Runs on', value: 'Windows 10 · 11'},
      {label: 'Installs to', value: 'one file on C:'},
      {label: 'Remove it in', value: 'Settings › Apps'},
    ],
    features: [
      {emoji: '', title: 'A password is the whole form', text: 'Your user name and computer name come from your PC, the size comes from your free space, and the TunaOS drive is encrypted by default. Everything else is on screen, and you can change it under Advanced.'},
      {emoji: '', title: 'Your setup carries over', text: 'Files, Wi-Fi networks, wallpaper, accent colour, keyboard layout, taskbar pins, browser profiles, Steam libraries and WSL packages. Passwords, keys and tokens stay on Windows: you sign in again where it matters.'},
      {emoji: '', title: 'Secure Boot stays on', text: 'wootc starts TunaOS with start-up files signed by Microsoft and Fedora, so you do not turn Secure Boot off and nothing else on the computer changes.'},
      {emoji: '', title: 'Many images', text: 'GNOME, KDE Plasma, Niri and XFCE on Enterprise Linux, Fedora, Arch and Debian bases, or a custom image.'},
      {emoji: '', title: 'Try it before you restart', text: 'Open the result in a window inside Windows first.'},
      {emoji: '', title: 'A way back', text: "Uninstall wootc in Windows Settings › Apps. It removes the start-up entry and the installer, restores the settings it changed, and only removes a partition that wootc itself made. This is an alpha: if the clean-up is not complete, it says so."},
    ],
    highlights: [
      {title: '1. Prepare', text: 'The app makes the file for TunaOS on drive C: and tells the computer to start the TunaOS installer once.'},
      {title: '2. Install', text: 'One restart: a small installer writes TunaOS into that file, and can encrypt it.'},
      {title: '3. Use both', text: 'Choose TunaOS or Windows at each start. In TunaOS, your Windows drive shows in the file manager.'},
      {title: '4. Decide later', text: 'Move TunaOS to its own partition when you are sure, keep both, or uninstall it.'},
    ],
    screenshots: [
      {src: '/img/screenshots/wootc-launchpad.png', alt: 'wootc launchpad: choose a variant and install TunaOS next to Windows'},
      {src: '/img/screenshots/wootc-progress.png', alt: 'wootc installing TunaOS, with the step list and a progress bar'},
    ],
  },
  {
    id: 'tacklebox',
    icon: 'wrench',
    emoji: '🛠',
    name: 'Tacklebox',
    status: 'stable',
    category: 'install',
    tagline: 'A high-performance bootc orchestrator for multi-boot, updatable, deduplicated media.',
    lede:
      'Tacklebox provisions multi-tenant, updatable, deduplicated bootable media — USB drives, SD cards, disk images, and ISOs — from bootc OCI images. Born from superiso, it evolves static ISOs into dynamic, writable GPT disks with a unified bootloader.',
    accent: '#b45309',
    accent2: '#f59e0b',
    repo: 'https://github.com/tuna-os/tacklebox',
    docs: '/docs/tacklebox',
    stats: [
      {label: 'Bootloader', value: 'systemd-boot'},
      {label: 'Dedup', value: 'shared store + ostree'},
      {label: 'Targets', value: 'USB · disk · ISO'},
    ],
    features: [
      {emoji: '🚀', title: 'Multi-boot, unified', text: 'Installs and manages systemd-boot on a unified ESP, resolving Ostree/Composefs backend conflicts.'},
      {emoji: '🧠', title: 'Intelligent dedup', text: 'Shares one containers/storage + ostree repo across every environment on a disk — ~80%+ savings.'},
      {emoji: '🔄', title: 'In-place updates', text: '`tacklebox update` rotates BLS entries and extracts new kernels/initrd safely, without wiping persistence.'},
      {emoji: '💾', title: 'Modal booting', text: 'Live (ephemeral) and persistent boot entries for the same image via smart kernel-arg manipulation.'},
      {emoji: '📂', title: 'Shared persistence', text: 'OverlayFS mounts share /home/liveuser across OSes while isolating per-desktop config (KDE vs GNOME).'},
      {emoji: '🛡️', title: 'Integrity first', text: 'Auto-enables fs-verity to support modern container backends like Composefs.'},
    ],
    install: [
      {label: 'Build a multi-boot image', code: 'sudo tacklebox build recipe.json --xz'},
      {label: 'Provision a physical USB', code: 'sudo tacklebox build recipe.json /dev/sda'},
      {label: 'Refresh an existing drive', code: 'sudo tacklebox update recipe.json /dev/sda'},
    ],
  },
  {
    id: 'bootc-migrate',
    icon: 'anchor',
    emoji: '🧭',
    name: 'bootc-migrate',
    status: 'stable',
    category: 'install',
    tagline: 'In-place migration from OSTree-backed bootc systems to ComposeFS — no reinstall.',
    lede:
      'bootc-migrate converts an already-installed OSTree-backed bootc system (e.g. Bluefin) into a ComposeFS-backed system (e.g. Dakota) in place — /home, /var, /etc customizations, flatpaks, container storage, and user accounts all survive the trip. An interactive TUI wizard walks through the whole process; the previous OSTree deployment stays bootable as a fallback until you run commit.',
    accent: '#1e3a5f',
    accent2: '#38bdf8',
    repo: 'https://github.com/tuna-os/bootc-migrate',
    docs: '/docs/bootc-migrate',
    stats: [
      {label: 'Reversible', value: 'until commit'},
      {label: 'Interfaces', value: 'CLI · TUI wizard'},
      {label: 'Ships as', value: 'binary · container'},
    ],
    features: [
      {emoji: '🧙', title: 'Interactive TUI wizard', text: 'Target image selection, a plain-English review of what will happen, and a live phase-by-phase progress view with scrollable logs — `bootc-migrate tui`.'},
      {emoji: '↩️', title: 'Reversible until commit', text: 'The previous OSTree deployment stays in the boot menu the whole time. `commit` is the one-way step that removes it and reclaims disk space.'},
      {emoji: '🔔', title: 'Self-clearing login reminder', text: 'A login banner nudges you to run `commit` (or `undo`) so a migration never sits forgotten in the dual-boot "limbo" state.'},
      {emoji: '🔄', title: 'undo for partial migrations', text: 'Cleans up composefs boot artifacts and staged deployments while preserving the object store, so a failed run is cheap to retry.'},
      {emoji: '📦', title: 'Binary or container image', text: 'Prebuilt per-arch binaries and a ghcr.io OCI image — pull it directly or COPY --from= it into another Containerfile.'},
      {emoji: '🧪', title: 'CI-validated', text: 'Four E2E scenarios (btrfs, XFS+ext4-loopback, LUKS+XFS, LVM-on-LUKS with a dedicated /var) run on every push.'},
    ],
    install: [
      {label: 'Run the wizard', code: 'sudo bootc-migrate tui'},
      {label: 'Download the binary', code: 'curl -fsSL -o bmc.tar.gz \\\n  https://github.com/tuna-os/bootc-migrate/releases/latest/download/bootc-migrate-x86_64-unknown-linux-gnu.tar.gz\ntar xzf bmc.tar.gz\nsudo install -m755 bootc-migrate /usr/local/bin/bootc-migrate'},
    ],
    screenshots: [
      {src: '/img/screenshots/dakota-migrate-welcome.png', alt: 'TUI wizard welcome screen'},
      {src: '/img/screenshots/dakota-migrate-review.png', alt: 'TUI wizard review screen showing the command that will run'},
      {src: '/img/screenshots/dakota-migrate-running.png', alt: 'TUI wizard live migration progress with phase tracking and logs'},
    ],
  },
  {
    id: 'athens',
    icon: 'monitor',
    emoji: '🏛️',
    name: 'Athens',
    status: 'experimental',
    category: 'os',
    tagline: 'Pantheon, built with BuildStream for TunaOS.',
    lede:
      'Athens is a TunaOS BuildStream variant for the Pantheon desktop. Its initial recipe and image-build setup are adapted from JumpyVi’s elementary-build-meta; this is recipe-basis credit, not an original TunaOS implementation. The local OCI target is experimental: no public image or boot/install qualification is available.',
    accent: '#d89a4c',
    accent2: '#7d9ab6',
    repo: 'https://github.com/tuna-os/athens',
    logo: '/img/buildstream/athens/athens-wordmark.svg',
    logoLight: true,
    mark: '/img/buildstream/athens/athens-logo.svg',
    wallpaper: {
      src: '/img/buildstream/athens/athens-wallpaper.svg',
      alt: 'Athens wallpaper with a Parthenon-inspired pediment and columns.',
    },
    buildstream: {
      base: 'GNOME OS OCI runtime',
      desktop: 'Pantheon',
      target: 'oci/athens.bst',
    },
    stats: [
      {label: 'Desktop', value: 'Pantheon'},
      {label: 'Built with', value: 'BuildStream'},
      {label: 'Base', value: 'GNOME OS OCI runtime'},
      {label: 'Status', value: 'Experimental · local-only'},
    ],
    highlights: [
      {title: 'Pantheon desktop', text: 'A TunaOS image recipe for the Pantheon desktop and its GNOME OS OCI base.'},
      {title: 'Recipe attribution', text: 'The initial BuildStream recipe basis is <a href="https://github.com/jumpyvi/elementary-build-meta" target="_blank" rel="noreferrer">JumpyVi’s elementary-build-meta</a>.'},
      {title: 'Experimental OCI target', text: 'The repository documents a local-only <code>oci/athens.bst</code> target. It is not published to a registry and has not been qualified for boot, installation, or updates.'},
    ],
    features: [
      {emoji: '🧱', title: 'BuildStream recipe', text: 'BuildStream defines the Pantheon and GNOME OS OCI image graph; CI checks the graph, not a completed image build.'},
      {emoji: '🔒', title: 'Local-only output', text: 'The OCI layout can be built and loaded locally. Registry publication, update feeds, and production signing are not configured.'},
      {emoji: '🎨', title: 'Athens and Pantheon', text: 'The mark references the Parthenon in Athens. The wordmark names the Pantheon desktop. TunaOS created this artwork; it does not replace Elementary OS or Pantheon project marks.'},
    ],
  },
  {
    id: 'tromso',
    icon: 'layers',
    emoji: '🌌',
    name: 'Tromsø',
    status: 'alpha',
    category: 'os',
    tagline: 'KDE Plasma 6, built with BuildStream for TunaOS.',
    lede:
      'Tromsø is an independent TunaOS KDE Plasma image built from source with BuildStream on freedesktop-sdk and delivered as a bootc OCI image. Its identity and artwork are original TunaOS work; it is not Aurora Linux branding.',
    accent: '#89f0cf',
    accent2: '#59a9c4',
    repo: 'https://github.com/tuna-os/tromso',
    docs: '/docs/tromso',
    logo: '/img/buildstream/tromso/tromso-wordmark.svg',
    logoLight: true,
    mark: '/img/buildstream/tromso/tromso-logo.svg',
    wallpaper: {
      src: '/img/buildstream/tromso/tromso-wallpaper.svg',
      alt: 'Tromsø wallpaper with Tromsø Bridge beneath an aurora.',
    },
    buildstream: {
      base: 'freedesktop-sdk',
      desktop: 'KDE Plasma 6',
      image: 'ghcr.io/tuna-os/tromso:latest',
    },
    highlights: [
      {title: 'KDE Plasma 6', text: 'A Wayland Plasma desktop built from source with BuildStream.'},
      {title: 'freedesktop-sdk base', text: 'The image uses freedesktop-sdk as its BuildStream foundation.'},
      {title: 'Independent TunaOS image', text: 'Tromsø has its own BuildStream graph and bootc OCI output, separate from TunaOS’s distro × desktop builds.'},
    ],
    stats: [
      {label: 'Desktop', value: 'KDE Plasma 6'},
      {label: 'Built with', value: 'BuildStream'},
      {label: 'Base', value: 'freedesktop-sdk'},
      {label: 'Output', value: 'bootc OCI'},
    ],
    features: [
      {emoji: '🧱', title: 'Built from source', text: 'BuildStream builds the KDE desktop stack on freedesktop-sdk.'},
      {emoji: '🔁', title: 'BuildStream pipeline', text: 'The project maintains its own pinned build graph and CI checks.'},
      {emoji: '🎨', title: 'Tromsø and KDE Plasma', text: 'The mark references Tromsø Bridge and the northern lights. The wordmark names KDE Plasma. This is original TunaOS artwork, not a KDE or Aurora Linux logo.'},
      {emoji: '🐳', title: 'bootc OCI image', text: 'The project publishes a bootc OCI image at <code>ghcr.io/tuna-os/tromso</code>.'},
      {emoji: '🖥️', title: 'BuildStream family', text: 'Tromsø, Brussels, and Athens are separately built TunaOS image projects with different desktops and runtimes.'},
    ],
    install: [
      {label: 'Build from source', code: 'git clone https://github.com/tuna-os/tromso.git\ncd tromso\njust build'},
      {label: 'Boot in a VM', code: 'just generate-bootable-image\njust boot-vm'},
      {label: 'Move an existing bootc system (bootc-migrate)', code: 'sudo bootc-migrate --target-image ghcr.io/tuna-os/tromso:latest'},
    ],
  },
  {
    id: 'tavern',
    icon: 'package',
    emoji: '🍻',
    name: 'Tavern',
    status: 'stable',
    category: 'tools',
    tagline: 'A modern, fast, beautiful Homebrew client for Linux — GTK 4 + Libadwaita.',
    lede:
      'Tavern is a premium “App Store” experience for managing your Homebrew formulae and casks, built with Python, GTK 4, and Libadwaita. Browse, search, and install with a native, responsive, dark-mode-ready interface.',
    accent: '#a16207',
    accent2: '#eab308',
    repo: 'https://github.com/tuna-os/Tavern',
    docs: '/docs/tavern',
    stats: [
      {label: 'Toolkit', value: 'GTK 4 · Libadwaita'},
      {label: 'Backend', value: 'Homebrew'},
      {label: 'Install', value: 'Flatpak · brew'},
    ],
    features: [
      {emoji: '🏠', title: 'Curated browse', text: 'Discover popular and featured applications at a glance.'},
      {emoji: '🔍', title: 'Fast search', text: 'Instant searching across thousands of formulae and casks.'},
      {emoji: '📦', title: 'Rich package details', text: 'Descriptions, versions, dependencies, and screenshots for every package.'},
      {emoji: '📄', title: 'Brewfile support', text: 'Open and manage .Brewfiles to bulk-install or remove entire environments.'},
      {emoji: '⚡', title: 'Parallel tasks', text: 'Concurrent installs and removals with a global progress indicator.'},
      {emoji: '🐧', title: 'Linux first', text: 'Smart filtering hides macOS-only casks on Linux; full dark-mode and responsive layouts.'},
    ],
    install: [
      {label: 'Flatpak (Linux, recommended)', code: 'flatpak remote-add --user --if-not-exists tuna-os https://tunaos.org/flatpak/tuna-os.flatpakrepo\nflatpak install --user tuna-os org.tunaos.Tavern'},
      {label: 'Homebrew (macOS + Linux)', code: 'brew tap tuna-os/homebrew-tap\nbrew install --cask tuna-os/tap/tavern'},
    ],
    screenshots: [
      {src: 'https://raw.githubusercontent.com/tuna-os/Tavern/main/data/screenshots/main-window.png', alt: 'Tavern main window'},
      {src: 'https://raw.githubusercontent.com/tuna-os/Tavern/main/data/screenshots/search%20results.png', alt: 'Tavern search results'},
      {src: 'https://raw.githubusercontent.com/tuna-os/Tavern/main/data/screenshots/App%20View.png', alt: 'Tavern package detail view'},
      {src: 'https://raw.githubusercontent.com/tuna-os/Tavern/main/data/screenshots/Tap%20View.png', alt: 'Tavern taps browser'},
    ],
  },
  {
    id: 'mandelbrot',
    icon: 'message-circle',
    emoji: '🌀',
    name: 'Mandelbrot',
    status: 'alpha',
    category: 'apps',
    plain: 'Chat and calls — group chats on the Matrix network.',
    tagline: 'The GNOME-native Matrix client, evolved — calling, sliding sync, and QR login. Forked from Fractal.',
    lede:
      'Mandelbrot is a friendly fork of GNOME Fractal that pushes further into the modern Matrix feature set: native MatrixRTC voice & video calling, simplified sliding sync, QR login, threads, and polls — all in a fast Rust + GTK 4 + Libadwaita app that keeps everything you love about Fractal.',
    accent: '#1a5fb4',
    accent2: '#62a0ea',
    repo: 'https://github.com/tuna-os/mandelbrot',
    docs: '/docs/mandelbrot',
    flathub: 'org.tunaos.mandelbrot',
    logo: 'https://raw.githubusercontent.com/tuna-os/mandelbrot/main/data/icons/org.tunaos.mandelbrot.svg',
    stats: [
      {label: 'Toolkit', value: 'GTK 4 · Libadwaita'},
      {label: 'Engine', value: 'matrix-rust-sdk'},
      {label: 'Install', value: 'Flatpak'},
    ],
    features: [
      {emoji: '📞', title: 'Native calls', text: 'End-to-end encrypted MatrixRTC voice & video calling with fully native GNOME UI — no embedded browser. Experimental.'},
      {emoji: '⚡', title: 'Sliding sync', text: 'Simplified sliding sync (MSC4186) for instant startup, with automatic classic-sync fallback.'},
      {emoji: '📱', title: 'QR login', text: 'Sign in by scanning a code from another device, or link a new device from settings.'},
      {emoji: '🧵', title: 'Threads & polls', text: 'Adaptive thread panel with per-thread drafts; create, vote on, and end polls.'},
      {emoji: '🎙️', title: 'Voice messages', text: 'Record and send voice messages with live level metering and waveforms.'},
      {emoji: '🔐', title: 'Full E2EE', text: 'Cross-signing, QR & emoji verification, key backup, and recovery — inherited from Fractal.'},
    ],
    install: [
      {label: 'Flatpak (TunaOS remote)', code: 'flatpak remote-add --user --if-not-exists tuna-os https://tunaos.org/flatpak/tuna-os.flatpakrepo\nflatpak install --user tuna-os org.tunaos.mandelbrot'},
      {label: 'Build from source', code: 'git clone https://github.com/tuna-os/mandelbrot\ncd mandelbrot\nflatpak-builder --user --install build org.tunaos.mandelbrot.json'},
    ],
    screenshots: [
      {src: 'https://raw.githubusercontent.com/tuna-os/mandelbrot/main/screenshots/main.png', alt: 'Mandelbrot main window'},
      {src: 'https://raw.githubusercontent.com/tuna-os/mandelbrot/main/screenshots/media-history.png', alt: 'Media history of a Matrix room'},
      {src: 'https://raw.githubusercontent.com/tuna-os/mandelbrot/main/screenshots/adaptive.png', alt: 'Adaptive interface on small screens'},
    ],
  },
  {
    id: 'bluefin-cli',
    icon: 'terminal',
    emoji: '⌨️',
    name: 'bluefin-cli',
    status: 'stable',
    category: 'tools',
    tagline: 'A modern CLI for shell config and dev-environment customization, with beautiful Charm TUIs.',
    lede:
      'bluefin-cli manages your shell configuration and development-environment tooling from one place — toggle modern shell enhancements, install curated tool bundles, apply Starship themes, and more, all through polished terminal UIs.',
    accent: '#1d4ed8',
    accent2: '#22d3ee',
    repo: 'https://github.com/tuna-os/bluefin-cli',
    docs: '/docs/bluefin-cli',
    stats: [
      {label: 'Language', value: 'Go'},
      {label: 'TUI', value: 'Charm'},
      {label: 'OS', value: 'Linux · macOS · Windows'},
    ],
    features: [
      {emoji: '🎨', title: 'Interactive menu', text: 'A default TUI experience for easy navigation of every command.'},
      {emoji: '✨', title: 'Bling', text: 'Toggle modern shell enhancements: eza, bat, ugrep, zoxide, atuin, starship.'},
      {emoji: '📰', title: 'MOTD', text: 'A beautiful Message of the Day with system info and random tips.'},
      {emoji: '📦', title: 'Bundle installer', text: 'Install curated tool bundles (ai, cli, fonts, k8s) from Universal Blue.'},
      {emoji: '🖼️', title: 'Wallpapers & themes', text: 'Install wallpaper collections and browse/apply Starship prompt themes.'},
      {emoji: '📊', title: 'Status at a glance', text: 'View your configuration and installed tools with one command.'},
    ],
    install: [
      {label: 'macOS / Linux (Go)', code: 'go install github.com/tuna-os/bluefin-cli@latest'},
      {label: 'Homebrew (experimental)', code: 'brew tap ublue-os/homebrew-experimental-tap\nbrew install bluefin-cli'},
    ],
  },
  {
    id: 'corral',
    icon: 'cpu',
    emoji: '🤠',
    name: 'Corral',
    status: 'alpha',
    category: 'tools',
    tagline: 'One seamless fleet across QEMU, KubeVirt, Incus, libvirt, and remote Corrals.',
    lede:
      'Corral gives your laptop, hypervisors, Kubernetes clusters, and remote Corral servers one inventory. Named contexts switch as quickly as kubectx, while --context and --backend keep scripts explicit. Use the same fleet from the CLI, a fast terminal UI, or a Proxmox-style browser dashboard.',
    accent: '#78350f',
    accent2: '#f59e0b',
    repo: 'https://github.com/tuna-os/corral',
    docs: '/docs/corral',
    stats: [
      {label: 'Backends', value: 'QEMU · KubeVirt · Incus · libvirt'},
      {label: 'Interfaces', value: 'CLI · TUI · Web UI'},
      {label: 'Binary', value: 'One static Go binary'},
    ],
    features: [
      {emoji: '🐄', title: 'One multi-context fleet', text: 'Aggregate local QEMU, several KubeVirt clusters, Incus remotes, libvirt URIs, and remote Corral peers without flattening their identities.'},
      {emoji: '📦', title: 'Containers (CT) — distrobox on k8s', text: 'Proxmox-style pet pods alongside VMs. Privileged CTs seed a persistent, mutable root filesystem onto their volume and chroot into it — package installs and dotfiles survive Stop/Start, like a real distrobox container.'},
      {emoji: '🖥️', title: 'Proxmox-style web UI', text: 'Dark dashboard with datacenter→node→VM/CT tree (Server View and Folder View), live status, create wizards, in-browser VNC and serial consoles, a per-VM boot/options editor, and ISO/template upload.'},
      {emoji: '🔑', title: 'SSH that just works', text: 'Public key injected at create time. Corral picks the right path: K8s tunnel for cluster VMs, Tailscale port-forward for local ones.'},
      {emoji: '🌐', title: 'VMs join your tailnet', text: 'Drop a Tailscale auth key and every cloud-init VM registers itself — MagicDNS name and all.'},
      {emoji: '🩺', title: 'Backend-aware doctor', text: 'Runs scoped diagnostics for QEMU, KubeVirt, Incus, and libvirt, while preserving healthy inventory when another context is unavailable.'},
      {emoji: '💾', title: 'Scheduled backups', text: 'corral backup schedule runs entirely in-cluster via CronJobs — export, upload to any rclone remote (S3/R2), and prune old backups on a schedule, with no workstation required.'},
      {emoji: '🧩', title: 'Plugin marketplace', text: 'Extensions ship as plugins — browse, install, and run from CLI or web UI. bootc plugin builds OS disks on-cluster from container images; corral-windows sets up UEFI/TPM/virtio for Windows guests.'},
      {emoji: '📟', title: 'Context-switching TUI', text: 'Search the whole fleet, cycle contexts with Tab, inspect canonical identity and capabilities, run doctor, and launch lifecycle or console actions without leaving the terminal.'},
      {emoji: '🗜️', title: 'One static binary', text: 'No daemons, no controllers, no client-side K8s SDK. Drives kubectl/virtctl/systemctl — the tools you already trust.'},
    ],
    install: [
      {label: 'Build from source', code: 'git clone https://github.com/tuna-os/corral.git\ncd corral\ngo build -o corral .'},
      {label: 'Explore without infrastructure', code: './corral --demo\n./corral web --demo'},
    ],
    screenshots: [
      {src: '/img/screenshots/corral/web-fleet.png', alt: 'Corral multi-backend web dashboard showing the unified demo fleet'},
      {src: '/img/screenshots/corral/tui-fleet.png', alt: 'Corral terminal UI showing a searchable multi-backend fleet and selected VM details'},
      {src: '/img/screenshots/corral/web-create.png', alt: 'Corral web create wizard with image catalog choices'},
      {src: '/img/screenshots/corral/web-vm-summary.png', alt: 'VM summary with status, tags, live usage, and guest agent, beside the Server View tree of VMs and Containers (CT)'},
      {src: '/img/screenshots/corral-vnc.png', alt: 'Live in-browser VNC console showing a bootc desktop VM'},
      {src: '/img/screenshots/corral-ct-detail.png', alt: 'Container (CT) detail — distrobox-style persistent rootfs'},
      {src: '/img/screenshots/corral/web-vm-options.png', alt: 'Per-VM boot options editor — start-on-boot, firmware, boot order'},
      {src: '/img/screenshots/corral-terminal.png', alt: 'Live serial console via xterm.js'},
      {src: '/img/screenshots/corral/web-namespace-view.png', alt: 'Cluster health readiness checks, with VMs and Containers grouped by namespace in the Namespace View tree'},
      {src: '/img/screenshots/corral/web-doctor.png', alt: 'Cluster health — KubeVirt/CDI/storage readiness checks'},
      {src: '/img/screenshots/corral/web-mobile.png', alt: 'Corral datacenter dashboard on mobile'},
    ],
  },
  {
    id: 'tables',
    icon: 'table',
    emoji: '📊',
    name: 'Tables',
    status: 'alpha',
    category: 'apps',
    plain: 'Spreadsheets — numbers, budgets and lists. Opens Excel files.',
    tagline: 'A pure Rust GNOME spreadsheet with a formula engine, charts, and multi-sheet workbooks.',
    lede:
      'Tables is a libadwaita spreadsheet application for GNOME, written in Rust with GTK4 — no WebKit, no Python. Powered by the ironcalc_base formula engine, it reads and writes XLSX, XLS, and ODS via calamine and rust_xlsxwriter. Shares the suite-common scaffold with Letters and Decks.',
    accent: '#1d6f42',
    accent2: '#22c55e',
    logo: 'https://raw.githubusercontent.com/tuna-os/gtk-office-suite/main/flatpak/icons/org.tunaos.tables.svg',
    repo: 'https://github.com/tuna-os/gtk-office-suite',
    docs: '/docs/gtk-office-suite',
    flatpakRust: 'org.tunaos.tables',
    stats: [
      {label: 'Engine', value: 'ironcalc_base'},
      {label: 'Formats', value: 'XLSX · XLS · ODS'},
      {label: 'Functions', value: '83 compatible'},
    ],
    features: [
      {emoji: '🧮', title: 'Live formulas', text: '83 functions via ironcalc_base, with live Sum/Avg/Count range statistics.'},
      {emoji: '📑', title: 'Multi-sheet', text: 'Workbook tabs, sheet rename/delete/reorder, freeze panes, sort, and row filtering.'},
      {emoji: '🖊️', title: 'Fill handle', text: 'Drag-to-copy with series detection and relative formula reference shifting.'},
      {emoji: '⌨️', title: 'Familiar shortcuts', text: 'Ctrl+B/I/U, Ctrl+D/R fill, Ctrl/Space column select, Shift+Space row select.'},
      {emoji: '🎨', title: 'Libadwaita native', text: 'Responsive, dark-mode-ready GTK 4 interface that looks at home on GNOME.'},
      {emoji: '🤝', title: 'Suite family', text: 'Shares the suite-common scaffold with <a href="/letters">Letters</a> and <a href="/decks">Decks</a>.'},
    ],
    install: [
      {label: 'Flatpak (TunaOS remote)', code: 'flatpak remote-add --if-not-exists tuna-os https://tunaos.org/flatpak/tuna-os.flatpakrepo\nflatpak install tuna-os org.tunaos.tables'},
      {label: 'Build from source', code: 'git clone https://github.com/tuna-os/gtk-office-suite.git\ncd gtk-office-suite\ncargo run -p tables'},
    ],
    screenshots: [
      {src: '/img/screenshots/tables-grid.png', alt: 'Tables editing a spreadsheet, with the formula bar showing a SUM over the selected cells'},
    ],
  },
  {
    id: 'letters',
    icon: 'file-text',
    emoji: '📝',
    name: 'Letters',
    status: 'alpha',
    category: 'apps',
    plain: 'Word processor — write documents, and open Word files.',
    tagline: 'A pure Rust, minimalist word processor for the GNOME desktop — DOCX, ODT, Markdown, and PDF.',
    lede:
      'Letters is a clean, focused word processor for GNOME, written in Rust with GTK4 — no WebKit, no Python. It reads and writes DOCX natively via rdocx, ODT, and Markdown via pulldown-cmark, with footnotes and CommonMark round-trip fidelity. Shares the suite-common scaffold with Tables and Decks.',
    accent: '#1e40af',
    accent2: '#3b82f6',
    logo: 'https://raw.githubusercontent.com/tuna-os/gtk-office-suite/main/flatpak/icons/org.tunaos.letters.svg',
    repo: 'https://github.com/tuna-os/gtk-office-suite',
    docs: '/docs/gtk-office-suite',
    stats: [
      {label: 'Formats', value: 'DOCX · ODT · Markdown'},
      {label: 'Engine', value: 'rdocx + pulldown-cmark'},
      {label: 'Spelling', value: 'zspell'},
    ],
    features: [
      {emoji: '✍️', title: 'Rich editing', text: 'Bold, italic, underline, headings, lists, footnotes, and find/replace.'},
      {emoji: '📄', title: 'Multi-format I/O', text: 'Native DOCX and ODT read/write, CommonMark-faithful Markdown round-trips.'},
      {emoji: '💾', title: 'Autosave + recovery', text: 'Configurable autosave, crash recovery, and an atomic-write close/quit guard.'},
      {emoji: '⌨️', title: 'Command palette', text: 'Ctrl+K command palette with searchable actions across the app.'},
      {emoji: '🎨', title: 'Libadwaita native', text: 'Clean, responsive GTK 4 interface with light and dark mode.'},
      {emoji: '🤝', title: 'Suite family', text: 'Shares the suite-common scaffold with <a href="/tables">Tables</a> and <a href="/decks">Decks</a>.'},
    ],
    flatpakRust: 'org.tunaos.letters',
    install: [
      {label: 'TunaOS Flatpak remote', code: 'flatpak remote-add --if-not-exists tuna-os https://tunaos.org/flatpak/tuna-os.flatpakrepo\nflatpak install tuna-os org.tunaos.letters'},
      {label: 'Build from source', code: 'git clone https://github.com/tuna-os/gtk-office-suite.git\ncd gtk-office-suite\ncargo run -p letters'},
    ],
    screenshots: [
      {src: '/img/screenshots/letters-document.png', alt: 'Letters editing a document with headings and a bulleted list'},
    ],
  },
  {
    id: 'decks',
    icon: 'presentation',
    emoji: '📽️',
    name: 'Decks',
    status: 'alpha',
    category: 'apps',
    plain: 'Presentations — make slides and show them. Opens PowerPoint files.',
    tagline: 'A pure Rust GNOME presentation app with canvas editing and an object inspector.',
    lede:
      'Decks is a presentation app for GNOME, written in Rust with GTK4 — no WebKit, no Python. Edit slides on a native GTK canvas with an object inspector and presenter pill, and present fullscreen. Reads and writes PPTX and ODP via quick-xml and zip, with master slides and multi-page PDF export.',
    accent: '#991b1b',
    accent2: '#ef4444',
    logo: 'https://raw.githubusercontent.com/tuna-os/gtk-office-suite/main/flatpak/icons/org.tunaos.decks.svg',
    repo: 'https://github.com/tuna-os/gtk-office-suite',
    docs: '/docs/gtk-office-suite',
    flatpakRust: 'org.tunaos.decks',
    stats: [
      {label: 'Engine', value: 'quick-xml + zip'},
      {label: 'Formats', value: 'PPTX · ODP'},
      {label: 'Export', value: 'Multi-page PDF'},
    ],
    features: [
      {emoji: '🎨', title: 'Canvas editing', text: 'Text boxes, shapes, and images on a native GTK canvas with undo/redo.'},
      {emoji: '🖼️', title: 'Slide management', text: 'Live thumbnails, master slides read from PPTX, and a sidebar thumbnail strip.'},
      {emoji: '🔍', title: 'Object inspector', text: 'Per-object properties, a presenter pill, and fit-to-viewport canvas scaling.'},
      {emoji: '🎬', title: 'Fullscreen present mode', text: 'Present fullscreen with slide transitions and keyboard navigation.'},
      {emoji: '⌨️', title: 'Command palette', text: 'Ctrl+K command palette with searchable actions across the app.'},
      {emoji: '🤝', title: 'Suite family', text: 'Shares the suite-common scaffold with <a href="/tables">Tables</a> and <a href="/letters">Letters</a>.'},
    ],
    install: [
      {label: 'Flatpak (TunaOS remote)', code: 'flatpak remote-add --if-not-exists tuna-os https://tunaos.org/flatpak/tuna-os.flatpakrepo\nflatpak install tuna-os org.tunaos.decks'},
      {label: 'Build from source', code: 'git clone https://github.com/tuna-os/gtk-office-suite.git\ncd gtk-office-suite\ncargo run -p decks'},
    ],
    screenshots: [
      {src: '/img/screenshots/decks-editor.png', alt: 'Decks presentation editor with the slide list, canvas and speaker notes'},
    ],
  },
  {
    id: 'mariner',
    icon: 'folder',
    emoji: '🗺️',
    name: 'Mariner',
    status: 'alpha',
    category: 'apps',
    plain: 'Files — browse, copy and organize your files and folders.',
    tagline: 'GNOME Files, plus everything the issue tracker rejected.',
    lede:
      'Mariner is a GTK4 + libadwaita file manager for the GNOME desktop. It drives the same widgets as GNOME Files (Nautilus), so it looks and behaves like home — then adds type-ahead navigation, dual-pane split view, a Quick Look preview, a command palette, full-text search, and a built-in disk analyzer on top.',
    accent: '#0e7490',
    accent2: '#22d3ee',
    repo: 'https://github.com/tuna-os/mariner',
    docs: '/docs/mariner',
    flathub: 'org.tunaos.mariner',
    stats: [
      {label: 'Toolkit', value: 'GTK 4 · Libadwaita'},
      {label: 'Based on', value: 'GNOME Files (Nautilus)'},
      {label: 'Status', value: 'Beta'},
    ],
    features: [
      {emoji: '⌨️', title: 'Type-ahead navigation', text: 'Just start typing and Mariner navigates straight to the matching file.'},
      {emoji: '🪟', title: 'Dual-pane split view', text: 'Two folders side by side — copy, move, or drag files between them without juggling windows.'},
      {emoji: '👀', title: 'Quick Look preview', text: 'Press Space on any file to preview images, video, audio, text, and code instantly.'},
      {emoji: '⌘', title: 'Command palette', text: 'Ctrl+P runs any command or jumps to a recent folder — like VS Code, for your files.'},
      {emoji: '🔍', title: 'Full-text search', text: 'Search file contents, not just names, with an optional ripgrep-powered Contents filter.'},
      {emoji: '📊', title: 'Built-in disk analyzer', text: 'See what\'s eating your disk space without a separate app.'},
    ],
    install: [
      {label: 'Flatpak (TunaOS remote)', code: 'flatpak remote-add --if-not-exists tuna-os https://tunaos.org/flatpak/tuna-os.flatpakrepo\nflatpak install tuna-os org.tunaos.mariner'},
      {label: 'Arch Linux (AUR)', code: 'paru -S mariner-git      # or: yay -S mariner-git'},
      {label: 'Build from source', code: 'git clone https://github.com/tuna-os/mariner.git\ncd mariner\nnpm install\nnpm start'},
    ],
    screenshots: [
      {src: '/img/screenshots/mariner-main-window.png', alt: 'Mariner file manager showing the Home folder'},
    ],
  },
  {
    id: 'blueshell',
    icon: 'terminal',
    emoji: '🐚',
    name: 'Blueshell',
    status: 'alpha',
    category: 'apps',
    plain: 'Terminal — a window for typing commands.',
    tagline: 'A container-native terminal for GNOME — the Ghostty engine, the Ptyxis experience.',
    lede:
      'Blueshell is a fork of Ghostty carrying the features of Ptyxis. It pairs Ghostty\'s GPU-accelerated terminal engine with the container-first workflow Ptyxis brought to GNOME: Toolbox, Distrobox and Podman containers straight in the new-tab menu, profiles that snapshot a whole configuration, and a preferences window that drives the Ghostty config live.',
    accent: '#1c71d8',
    accent2: '#62a0ea',
    repo: 'https://github.com/tuna-os/blueshell',
    docs: '/docs/blueshell',
    flathub: 'org.tunaos.blueshell',
    stats: [
      {label: 'Toolkit', value: 'GTK 4 · Libadwaita'},
      {label: 'Forked from', value: 'Ghostty'},
      {label: 'Upstream sync', value: 'Weekly'},
    ],
    features: [
      {emoji: '📦', title: 'Container tabs', text: 'Toolbox, Distrobox and Podman containers appear in the new-tab menu — one click opens a shell inside.'},
      {emoji: '🤠', title: 'Corral targets', text: 'Corral VMs and containers appear as spawn targets, alongside opt-in Lima, LibVirt, Incus and Kubernetes providers.'},
      {emoji: '👤', title: 'Profiles', text: 'Named snapshots of a full configuration, with live switching and a per-profile editor.'},
      {emoji: '🎨', title: 'Preferences window', text: '244 palettes from the Gogh collection, plus font, cursor, scrollback, bell and shortcut controls.'},
      {emoji: '🖥️', title: 'GPU acceleration', text: 'The Ghostty engine underneath — ligatures, HarfBuzz text layout and fast scrollback.'},
      {emoji: '🖼️', title: 'Kitty graphics', text: 'Inline images in the terminal, plus OSC 8 hyperlinks, splits and a fuzzy command palette.'},
    ],
    install: [
      {label: 'Flatpak (TunaOS remote)', code: 'flatpak remote-add --if-not-exists tuna-os https://tunaos.org/flatpak/tuna-os.flatpakrepo\nflatpak install tuna-os org.tunaos.blueshell'},
      {label: 'Build the Flatpak yourself', code: 'flatpak-builder --install --user build-dir flatpak/org.tunaos.blueshell.yml'},
      {label: 'Build from source', code: 'sudo dnf install blueprint-compiler gtk4-layer-shell-devel libadwaita-devel\nzig build -Dapp-runtime=gtk -Doptimize=ReleaseFast'},
    ],
  },
  {
    id: 'ghostty',
    icon: 'zap',
    emoji: '👻',
    name: 'Ghostty',
    status: 'stable',
    category: 'apps',
    plain: 'Terminal — the original Ghostty, a window for typing commands.',
    tagline: 'The upstream terminal, republished on the TunaOS remote and rebuilt weekly.',
    lede:
      'Ghostty is a fast, feature-rich terminal by Mitchell Hashimoto — GPU rendering, the Kitty graphics protocol, and a native GTK4 app on Linux. TunaOS carries it on the Flatpak remote as a convenience: the stock upstream terminal with no TunaOS patches, rebuilt every week from ghostty-org/ghostty:main.',
    accent: '#5b21b6',
    accent2: '#a78bfa',
    repo: 'https://github.com/ghostty-org/ghostty',
    docs: '/docs/ghostty',
    flathub: 'com.mitchellh.ghostty',
    stats: [
      {label: 'Upstream', value: 'ghostty-org/ghostty'},
      {label: 'TunaOS patches', value: 'None'},
      {label: 'Rebuilt', value: 'Weekly'},
    ],
    features: [
      {emoji: '🖥️', title: 'GPU acceleration', text: 'The renderer draws on the GPU, with ligatures and fast scrollback.'},
      {emoji: '🖼️', title: 'Kitty graphics protocol', text: 'Inline images in the terminal.'},
      {emoji: '🪟', title: 'Splits and tabs', text: 'A native GTK4 and libadwaita app, on Wayland and X11.'},
      {emoji: '⌘', title: 'Command palette', text: 'A fuzzy search over every Ghostty command.'},
      {emoji: '📄', title: 'One config file', text: 'Every option lives in ~/.config/ghostty/config.'},
      {emoji: '🔄', title: 'Tracks upstream', text: 'CI resolves the head of ghostty-org/ghostty:main weekly and builds with that commit\'s own manifest.'},
    ],
    install: [
      {label: 'Flatpak (TunaOS remote)', code: 'flatpak remote-add --if-not-exists tuna-os https://tunaos.org/flatpak/tuna-os.flatpakrepo\nflatpak install tuna-os com.mitchellh.ghostty'},
      {label: 'Other sources', code: '# distro packages and the macOS app:\n# https://ghostty.org/download'},
    ],
  },
  {
    id: 'compass',
    icon: 'compass',
    emoji: '🧭',
    name: 'Compass',
    status: 'alpha',
    category: 'apps',
    plain: 'Launcher — press a key, type a few letters, open any app.',
    tagline: 'A keyboard-first launcher for Linux, rewritten in Rust from Vicinae.',
    lede:
      'Compass puts applications, commands, clipboard history, snippets, files, a calculator, emoji, windows and extensions behind one search field. It is a hard fork of Vicinae with the engine and interface rewritten in Rust and Iced, it draws on Wayland only, and it ships as a Flatpak on the TunaOS remote.',
    accent: '#0f766e',
    accent2: '#2dd4bf',
    repo: 'https://github.com/tuna-os/compass',
    flathub: 'org.tunaos.compass',
    stats: [
      {label: 'Language', value: 'Rust'},
      {label: 'Toolkit', value: 'Iced · wgpu'},
      {label: 'Forked from', value: 'Vicinae'},
    ],
    features: [
      {emoji: '🔎', title: 'One search field', text: 'Applications, commands, clipboard history, snippets, file search, a calculator, an emoji picker and a window switcher. Matching is fuzzy, so <code>fox</code> finds Firefox.'},
      {emoji: '🧩', title: 'Raycast extensions', text: 'Runs Raycast extensions written in TypeScript and React through its extension host, and installs them from the Raycast Store or the Extension Store. <code>raycast://</code> sign-in links come back to the extension that asked.'},
      {emoji: '📜', title: 'Scripts', text: 'Raycast-style script commands in any language, and Rhai scripts that declare the capabilities they need. A Rhai script you add yourself gets none of them until you allow it.'},
      {emoji: '🪟', title: 'Made for Wayland', text: 'A layer-shell surface on Sway, Hyprland and niri; a normal window on GNOME, with the GNOME Shell extension for window switching and clipboard. On GNOME the hotkey comes from the GlobalShortcuts portal.'},
      {emoji: '🌗', title: 'Follows the desktop', text: 'Draws light or dark to match the system setting, and changes when you switch it.'},
      {emoji: '🩺', title: 'Says what works', text: '<code>doctor</code> reports the session, portals, engine and index state on your machine, and names what is missing.'},
    ],
    comparison: {
      title: 'Why Compass over Vicinae',
      intro:
        'Compass is a hard fork of <a href="https://github.com/vicinaehq/vicinae">Vicinae</a>, and it exists because of the work of Vicinae\'s maintainers and contributors. Vicinae\'s C++ engine and its extension ecosystem are the behavioural reference for the port. These are the differences.',
      items: [
        {title: 'Faster, and lighter', text: 'Measured head-to-head on the same machine, the engine is ready to answer in 96 ms against Vicinae\'s 1.7 s, the launcher is populated in under a second against 2.3 s, and results follow a keystroke in 56 ms against 153 ms, with less memory and a third of the shared libraries. See the table below.'},
        {title: 'Memory-safe Rust', text: 'The engine, the interface and the extension host are Rust, with <code>unsafe_code = "forbid"</code> across the workspace. The only exceptions are three small binding crates, for SQLCipher, the Wayland protocols and the bridge that puts blur behind the launcher.'},
        {title: 'No Qt', text: 'The interface is drawn with Iced on wgpu. The Flatpak contains no Qt, no C++ and no CMake build, and it runs on <code>org.freedesktop.Platform</code> instead of the KDE runtime.'},
        {title: 'Wayland-native', text: 'On compositors with <code>wlr-layer-shell</code> (Sway, Hyprland, niri) the launcher is a layer surface on the top layer, the way a launcher is meant to appear. There is no X11 code path, and the Flatpak asks for no X11 socket.'},
        {title: 'A Flatpak with an extension sandbox', text: 'Extensions run in a Node worker behind Landlock and a seccomp filter. An extension can write only its own directories, it reads a short allowlist of <code>$HOME</code>, and it cannot run a file it wrote. When an extension needs a program on the host, Compass asks first: Raycast\'s Brew extension gets "Allow Brew to run brew?" with Allow Once, Always Allow or Deny, and Script Permissions takes the grant back. The engine refuses to run extensions if the sandbox helper is missing.'},
        {title: 'Raycast extension compatibility', text: 'Extensions built for Raycast install from the Raycast Store and run through the same TypeScript API that Vicinae exposes, including OAuth sign-in through <code>raycast://</code> links. Where an extension assumes macOS, Compass maps it to Linux: <code>open</code> goes to <code>xdg-open</code>, <code>pbcopy</code> and <code>pbpaste</code> to the clipboard, and Homebrew to Linuxbrew. AppleScript is refused by name rather than failing obscurely.'},
        {title: 'Full feature parity', text: 'Every Linux feature of the C++ engine has a row in the <a href="https://github.com/tuna-os/compass/blob/main/docs/rust-engine/PARITY.md">parity ledger</a>, and all 152 are implemented in Rust and covered by tests. Where Compass behaves differently on purpose, the ledger says so and why.'},
      ],
    },
    screenshots: [
      {src: '/img/screenshots/compass-search.png', alt: 'Compass searching applications and commands for "term"'},
      {src: '/img/screenshots/compass-calculator.png', alt: 'The calculator converting sqrt(2) * 12 kg to pounds in the search field'},
      {src: '/img/screenshots/compass-emoji.png', alt: 'The emoji picker searching for heart'},
      {src: '/img/screenshots/compass-settings.png', alt: 'The settings view, General page'},
    ],
    // <!-- PERF-TABLE -->
    // From docs/rust-engine/BENCHMARKS.md in tuna-os/compass (2026-09-25 run).
    performance: {
      intro:
        'Both launchers were measured head-to-head by the same script on the same machine: Compass against the unmodified Vicinae 0.29.0 AppImage, cold-starting on headless Sway with software rendering, medians of five alternating runs. The machine was shared with other builds, so compare the ratios rather than the absolute times. Per core, Compass\'s fuzzy scorer is slower than Vicinae\'s; spread across cores it roughly evens out. <a href="https://github.com/tuna-os/compass/blob/main/docs/rust-engine/BENCHMARKS.md">Method, raw data and the command to reproduce it</a>.',
      columns: ['Measurement', 'Compass', 'Vicinae 0.29.0'],
      rows: [
        ['Engine ready to answer', '96 ms', '1,746 ms'],
        ['Launcher populated on screen', '0.9 s', '2.3 s'],
        ['Keystroke to updated results', '56 ms', '153 ms'],
        ['Idle memory (PSS, all processes)', '218 MiB', '263 MiB'],
        ['Shared libraries loaded', '46', '136'],
        ['Program files on disk', '72 MB', '310 MB'],
      ],
    },
    // <!-- /PERF-TABLE -->
    install: [
      {label: 'Flatpak (TunaOS remote)', code: 'flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo\nflatpak remote-add --if-not-exists tuna-os https://tunaos.org/flatpak/tuna-os.flatpakrepo\nflatpak install tuna-os org.tunaos.compass'},
      {label: 'Start it, and check your desktop', code: 'flatpak run org.tunaos.compass start\nflatpak run org.tunaos.compass doctor'},
      {label: 'Run from source', code: 'git clone https://github.com/tuna-os/compass.git\ncd compass\ncargo run -p compass -- ui'},
    ],
  },
  {
    id: 'brussels',
    icon: 'monitor',
    emoji: '🖥️',
    name: 'Brussels',
    status: 'alpha',
    category: 'os',
    tagline: 'Xfce on Wayland, built with BuildStream for TunaOS.',
    lede:
      'Brussels is an independent TunaOS bootc image with Xfce on Wayland. It shares a freedesktop-sdk base with Tromsø but has its own BuildStream project and build pipeline. The project was named XFCE Linux before. The earlier image name, ghcr.io/tuna-os/xfce-linux, stays an alias of the same image for installed systems.',
    accent: '#efb36c',
    accent2: '#d47755',
    repo: 'https://github.com/tuna-os/brussels',
    docs: '/docs/brussels',
    logo: '/img/buildstream/brussels/xfce-linux-wordmark.svg',
    logoLight: true,
    mark: '/img/buildstream/brussels/brussels-logo.svg',
    wallpaper: {
      src: '/img/buildstream/brussels/brussels-wallpaper.svg',
      alt: 'Brussels wallpaper with an original iris motif that references the Brussels region.',
    },
    buildstream: {
      base: 'freedesktop-sdk',
      desktop: 'Xfce Wayland',
      image: 'ghcr.io/tuna-os/brussels:latest',
    },
    stats: [
      {label: 'Desktop', value: 'Xfce Wayland'},
      {label: 'Built with', value: 'BuildStream'},
      {label: 'Base', value: 'freedesktop-sdk'},
      {label: 'Namesake', value: 'Brussels, Belgium'},
    ],
    features: [
      {emoji: '🪶', title: 'Xfce on Wayland', text: 'A Wayland session with the Xfce desktop.'},
      {emoji: '🧱', title: 'freedesktop-sdk base', text: 'The same SDK base family used by <a href="/tromso">Tromsø</a>, built in a separate BuildStream repository.'},
      {emoji: '🔁', title: 'Pinned BuildStream graph', text: 'The project maintains its own source pins and build pipeline.'},
      {emoji: '🐳', title: 'bootc OCI image', text: 'The bootc OCI image is <code>ghcr.io/tuna-os/brussels</code>. Not published yet: until the first build at that name is public, use the earlier name <code>ghcr.io/tuna-os/xfce-linux</code>, which gets the same image.'},
      {emoji: '🖱️', title: 'A 1990s look, in preview', text: 'The <a href="/docs/brussels/winblues">brussels-winblues</a> variant gives the Wayland session the Chicago95 look. There is no public image yet.'},
      {emoji: '🎨', title: 'Brussels and Xfce', text: 'The original iris motif references the Brussels region. The wordmark names Xfce. This is TunaOS artwork, not the official regional emblem or an Xfce project logo.'},
    ],
    install: [
      {label: 'Build from source', code: 'git clone https://github.com/tuna-os/brussels.git\ncd brussels\njust build'},
      {label: 'Move an existing bootc system (bootc-migrate; ghcr.io/tuna-os/brussels is not published yet, so use ghcr.io/tuna-os/xfce-linux until then)', code: 'sudo bootc-migrate --target-image ghcr.io/tuna-os/brussels:latest'},
    ],
  },

  {
    id: 'dakota',
    icon: 'shield',
    emoji: '🎣',
    name: 'Dakota',
    status: 'beta',
    category: 'os',
    tagline: 'The Final Form. Bluefin Perfected.',
    lede:
      "A freedesktop.org and GNOME OS image, designed from the ground up to be the most modern raptor in the pack. The familiar Bluefin desktop and developer experience in a whole new streamlined package — built from the best OS tech from the CNCF, Apache Foundation, and the UAPI Group.",
    accent: '#0f172a',
    accent2: '#3b82f6',
    repo: 'https://github.com/projectbluefin/dakota',
    docs: '',
    external: true,
    externalLink: 'https://github.com/projectbluefin/dakota',
    stats: [
      {label: 'Desktop', value: 'GNOME'},
      {label: 'Built with', value: 'BuildStream'},
      {label: 'Base', value: 'freedesktop-sdk / GNOME OS'},
    ],
    highlights: [
      {title: 'GNOME OS', text: 'The latest stable release of GNOME, no delays. Built from source on the same pipelines as <a href="https://os.gnome.org" target="_blank">GNOME OS</a> itself.'},
      {title: 'Freedesktop SDK', text: 'Same battle-tested libraries as <a href="https://flathub.org" target="_blank">Flathub</a>. Continuously upgraded, always up to date.'},
      {title: 'Modern Userspace', text: '<a href="https://github.com/bootc-dev/bootc" target="_blank">bootc</a>, brew, uutils, systemd-boot, container-first, and legacy-free.'},
      {title: 'Designed for Contributors', text: 'Your path to contributing to some of the coolest projects in desktop Linux. Start here, then level up and become part of the upstream teams.'},
      {title: 'BuildStream & BuildGrid', text: 'Hermetic sandbox builds with <a href="https://buildstream.build" target="_blank">distributed execution</a>, reproducible and fully auditable.'},
    ],
    features: [
      {emoji: '🦖', title: 'GNOME on freedesktop-sdk', text: 'The reference BuildStream desktop — <a href="https://os.gnome.org" target="_blank">GNOME OS</a> patterns, Bluefin experience, built from source with <a href="https://buildstream.build" target="_blank">BuildStream</a>.'},
      {emoji: '🔁', title: 'Built-in feedback loop', text: '<code>ujust report</code>, <code>ujust confirm</code>, <code>ujust verify</code> — structured hardware diagnostics that flow back to upstream.'},
      {emoji: '🧱', title: 'Reproducible', text: '<a href="https://buildstream.build" target="_blank">BuildStream</a> pipelines. Same inputs, same image — every time. Fully auditable.'},
    ],
  },
  {
    id: 'tunaos',
    icon: 'fish',
    emoji: '🐟',
    name: 'TunaOS',
    status: 'stable',
    category: 'os',
    tagline: 'Cloud-native Enterprise Linux desktop images built with bootc.',
    lede:
      'TunaOS is a curated collection of bootc-based desktop operating systems that bring a modern desktop experience to Enterprise Linux — stable, immutable, and up-to-date. GNOME, KDE, COSMIC, and Niri on AlmaLinux, CentOS Stream, and Fedora.',
    accent: '#0056b3',
    accent2: '#0ea5e9',
    repo: 'https://github.com/tuna-os/tunaOS',
    docs: '/docs/tunaos',
    cta: {label: 'Download ISOs', to: '/download'},
    stats: [
      {label: 'Variants', value: '4 bases'},
      {label: 'Desktops', value: 'GNOME · KDE · COSMIC · Niri'},
      {label: 'Built on', value: 'bootc'},
    ],
    features: [
      {emoji: '🖥️', title: 'Modern desktops', text: 'GNOME, KDE Plasma, COSMIC, and Niri — your choice, on Enterprise Linux.'},
      {emoji: '✨', title: 'Latest GNOME', text: 'We backport the latest desktop features instead of leaving you on a 3-year-old GNOME.'},
      {emoji: '🍺', title: 'Homebrew baked in', text: 'All your CLI apps and fonts are a `brew` command away.'},
      {emoji: '📦', title: 'Flathub by default', text: 'Full Flathub access out of the box.'},
      {emoji: '🔧', title: 'HWE option', text: 'Hardware Enablement kernel for newer hardware.'},
      {emoji: '🎮', title: 'NVIDIA option', text: 'NVIDIA drivers and CUDA for graphics and AI workflows.'},
    ],
    install: [
      {label: 'Move an existing bootc system (bootc-migrate)', code: 'sudo bootc-migrate --target-image ghcr.io/tuna-os/albacore:gnome'},
    ],
    screenshots: [
      {src: '/img/screenshots/tunaos-desktop.png', alt: 'The TunaOS GNOME desktop, with its dock and wallpaper'},
    ],
  },
  {
    id: 'media-writer',
    icon: 'disc',
    emoji: '💾',
    name: 'Escape Hatch',
    status: 'alpha',
    category: 'install',
    tagline: 'Move this computer to TunaOS, or write a USB installer.',
    lede:
      'Escape Hatch (formerly Media Writer) is the front door of TunaOS. On Windows, macOS or Linux it downloads TunaOS and writes it to a USB stick — and on the right kind of Linux computer it can move that computer to TunaOS directly.',
    accent: '#0f4c81',
    accent2: '#38bdf8',
    repo: 'https://github.com/tuna-os/media-writer',
    docs: '/docs/media-writer',
    features: [
      {emoji: '💾', title: 'Write a USB installer', text: 'Download TunaOS and put it on a USB stick, with the desktop you picked.'},
      {emoji: '🔁', title: 'Move this computer', text: 'On the right kind of Linux computer, Escape Hatch can move the computer you are running it on to TunaOS.'},
      {emoji: '🪟', title: 'Windows, macOS and Linux', text: 'The same app on all three, so the stick can be made on any computer you have.'},
    ],
    screenshots: [
      {src: '/img/screenshots/media-writer-choose.png', alt: 'Escape Hatch: choose the desktop the installer will carry'},
      {src: '/img/screenshots/media-writer-migrate.png', alt: 'Escape Hatch reviewing a move of this computer to Dakota, before it starts'},
    ],
  },
  {
    id: 'installer',
    icon: 'zap',
    emoji: '⚙️',
    name: 'TunaOS Installer',
    status: 'alpha',
    category: 'install',
    tagline: 'Per-desktop native installers for bootc images.',
    lede:
      'The installer that runs from the USB stick. Each desktop — GNOME, KDE, COSMIC, niri, XFCE — gets its own native installer, all on the fisherman backend and its Varlink daemon.',
    accent: '#7c2d12',
    accent2: '#f97316',
    repo: 'https://github.com/tuna-os/installer',
    docs: '/docs/installer',
    features: [
      {emoji: '🖥️', title: 'Native to each desktop', text: 'A GNOME installer that feels like GNOME, a KDE installer that feels like KDE — not one generic wizard.'},
      {emoji: '🐟', title: 'One backend', text: 'Every front end drives the same fisherman backend over Varlink, so the install itself behaves the same everywhere.'},
      {emoji: '🧪', title: 'Tested in CI', text: 'The seven-stage installer test runs on every image, so a broken install fails the build, not your weekend.'},
    ],
  },
  {
    id: 'iso-builder',
    icon: 'box',
    emoji: '📦',
    name: 'ISO Builder',
    status: 'alpha',
    category: 'install',
    tagline: 'Build a live ISO from any bootable container image, entirely in your browser.',
    lede:
      'No downloads, no command line: give the ISO Builder a bootable container image and it builds a live ISO right in the browser tab, using tacklebox compiled to WebAssembly.',
    accent: '#14532d',
    accent2: '#4ade80',
    repo: 'https://github.com/tuna-os/iso-builder',
    docs: '/docs/iso-builder',
    features: [
      {emoji: '🌐', title: 'Entirely in your browser', text: 'The whole build runs client-side as WebAssembly. Nothing is uploaded to a server.'},
      {emoji: '📦', title: 'Any bootable container image', text: 'Point it at a bootc image and get a live ISO you can write to a stick.'},
      {emoji: '🧰', title: 'Powered by tacklebox', text: 'The same ISO machinery the project uses in CI, compiled for the web.'},
    ],
  },
  {
    id: 'bootsahi',
    icon: 'package',
    emoji: '🍎',
    name: 'Bootsahi',
    status: 'experimental',
    category: 'install',
    tagline: 'A macOS installer for bootc images.',
    lede:
      'Bootsahi brings the bootc install story to the Mac: a macOS installer for bootc-based Linux images, sibling to wootc on Windows.',
    accent: '#3f3f46',
    accent2: '#a1a1aa',
    repo: 'https://github.com/tuna-os/bootsahi',
    docs: '/docs/bootsahi',
    features: [
      {emoji: '🍎', title: 'Runs on macOS', text: 'Start the install from the Mac you already have.'},
      {emoji: '🥾', title: 'bootc images', text: 'Installs the same bootc images as every other TunaOS route.'},
      {emoji: '🪟', title: 'The wootc counterpart', text: 'wootc covers Windows; Bootsahi covers macOS.'},
    ],
  },
  {
    id: 'ohio',
    icon: 'layers',
    emoji: '🌾',
    name: 'Ohio',
    status: 'experimental',
    category: 'os',
    tagline: 'The BuildStream project that builds Bluefin.',
    lede:
      'Ohio is the BuildStream recipe behind Bluefin — a sibling of Dakota, Tromsø, Brussels and Athens, building the GNOME flagship image from source.',
    accent: '#713f12',
    accent2: '#eab308',
    repo: 'https://github.com/tuna-os/ohio',
    features: [
      {emoji: '🧱', title: 'BuildStream', text: 'Hermetic, reproducible builds — same inputs, same image, every time.'},
      {emoji: '🐟', title: 'Builds Bluefin', text: 'The image recipe for the Bluefin GNOME desktop.'},
      {emoji: '👨‍👩‍👧‍👦', title: 'One family', text: 'Shares its structure with Dakota, Tromsø, Brussels and Athens, so fixes land across all of them.'},
    ],
    screenshots: [
      {src: '/img/screenshots/ohio-desktop.png', alt: 'The Ohio-built image booted to its desktop, running fastfetch in a terminal'},
    ],
  },
  {
    id: 'icefish',
    icon: 'fish',
    emoji: '🧊',
    name: 'Icefish',
    status: 'experimental',
    category: 'os',
    tagline: 'TunaOS on NixOS: sealed bootc images on the composefs backend.',
    lede:
      'An experiment: TunaOS images built on NixOS, sealed with bootc on the composefs backend. A look at where image-based desktops can go next.',
    accent: '#164e63',
    accent2: '#22d3ee',
    repo: 'https://github.com/tuna-os/icefish',
    docs: '/docs/icefish',
    features: [
      {emoji: '❄️', title: 'NixOS base', text: 'The declarative NixOS system underneath a TunaOS image.'},
      {emoji: '🔒', title: 'Sealed images', text: 'bootc images on the composefs backend, verified at boot.'},
      {emoji: '🧪', title: 'Experimental', text: 'A research track, not a download we recommend yet.'},
    ],
    screenshots: [
      {src: '/img/screenshots/icefish-gnome.png', alt: 'Icefish first-run welcome on the GNOME desktop'},
    ],
  },
  {
    id: 'tuna-desktop',
    icon: 'monitor',
    emoji: '🌊',
    name: 'Tuna Desktop',
    status: 'experimental',
    category: 'os',
    tagline: 'A Wayland desktop in Rust and GTK 4 that follows GNOME 51.',
    lede:
      'TunaOS building its own desktop: a Smithay compositor and GTK 4 shell that follows GNOME 51. The shell runs out of process, so a shell crash does not take your apps with it, and tiling scrolls natively.',
    accent: '#1e3a8a',
    accent2: '#60a5fa',
    repo: 'https://github.com/tuna-os/tuna-desktop',
    docs: '/docs/tuna-desktop',
    features: [
      {emoji: '🦀', title: 'Rust and GTK 4', text: 'A Smithay-based Wayland compositor with a GTK 4 shell.'},
      {emoji: '🛡️', title: 'Shell out of process', text: 'If the shell crashes, your apps keep running.'},
      {emoji: '🗔', title: 'Scrollable tiling', text: 'Native scrollable tiling, following the GNOME 51 design language.'},
    ],
    screenshots: [
      {src: '/img/screenshots/tuna-desktop-overview.png', alt: 'Tuna Desktop overview: search and the dock over the desktop'},
    ],
  },
  {
    id: 'lifafa',
    icon: 'message-circle',
    emoji: '✉️',
    name: 'Lifafa',
    status: 'alpha',
    category: 'apps',
    plain: 'Email — ordinary accounts like Gmail and Outlook, plus Tuta and Proton Mail.',
    tagline: 'Email for GNOME — ordinary accounts, plus native Tuta and Proton Mail.',
    lede:
      'A GNOME email client (a fork of Hylki). Ordinary email accounts work as you would expect — IMAP, POP3 and JMAP, with Gmail and Outlook sign-in — and Tuta and Proton Mail are first-class accounts too, instead of being forced through a bridge.',
    accent: '#831843',
    accent2: '#f472b6',
    repo: 'https://github.com/tuna-os/lifafa',
    docs: '/docs/lifafa',
    features: [
      {emoji: '📥', title: 'Regular email too', text: 'Any IMAP, POP3 or JMAP account, plus Gmail and Outlook sign-in through GNOME Online Accounts.'},
      {emoji: '🔐', title: 'Native Tuta and Proton', text: 'Encrypted providers as real accounts, not IMAP workarounds.'},
      {emoji: '📬', title: 'A GNOME citizen', text: 'Built for the GNOME desktop, in the GNOME style.'},
    ],
  },
  {
    id: 'tuna-mail',
    icon: 'message-circle',
    emoji: '📬',
    name: 'Tuna Mail',
    status: 'alpha',
    category: 'apps',
    plain: 'Email on your phone — ordinary accounts, plus Tuta and Proton Mail.',
    tagline: 'The TunaOS email app for Android, with native Tuta and Proton Mail accounts.',
    lede:
      'Lifafa\u2019s phone sibling: a fork of Thunderbird for Android that adds native Tuta and Proton Mail accounts.',
    accent: '#4a044e',
    accent2: '#e879f9',
    repo: 'https://github.com/tuna-os/tuna-mail',
    docs: '/docs/tuna-mail',
    features: [
      {emoji: '🔐', title: 'Native Tuta and Proton', text: 'The same first-class encrypted accounts as Lifafa, on your phone.'},
      {emoji: '🐦', title: 'Thunderbird underneath', text: 'A fork of Thunderbird for Android, with its proven mail engine.'},
    ],
  },
  {
    id: 'tuna-system',
    icon: 'shield',
    emoji: '🛡️',
    name: 'TunaOS System',
    status: 'alpha',
    category: 'apps',
    plain: 'System care — updates, rollback and disk protection, with clicks.',
    tagline: 'One point-and-click app for your image version, updates, rollback and disk protection.',
    lede:
      'The system app every TunaOS desktop shares: see which image you are running, update it, roll back to the previous one, and check disk protection — no terminal needed.',
    accent: '#134e4a',
    accent2: '#2dd4bf',
    repo: 'https://github.com/tuna-os/tuna-system',
    docs: '/docs/tuna-system',
    features: [
      {emoji: '🔄', title: 'Updates and rollback', text: 'Move to the newest image, or back to the previous one, with clicks.'},
      {emoji: '🖥️', title: 'The same on every desktop', text: 'GNOME, KDE, COSMIC, XFCE — one app, one way of doing things.'},
      {emoji: '🔒', title: 'Disk protection status', text: 'See at a glance whether your disk protection is on and healthy.'},
    ],
    screenshots: [
      {src: '/img/screenshots/tuna-system-overview.png', alt: 'TunaOS System overview showing the running image and an available update'},
    ],
  },
  {
    id: 'quickcast',
    icon: 'activity',
    emoji: '🎥',
    name: 'Quickcast',
    status: 'alpha',
    category: 'apps',
    plain: 'Screen recorder — record your screen, with voice and camera.',
    tagline: 'Quick GNOME screen recordings with microphone, webcam overlay and automatic file copying.',
    lede:
      'Hit record and share: a small GNOME recorder (based on Kooha) with your voice and webcam included, and the finished file copied where you want it.',
    accent: '#7f1d1d',
    accent2: '#f87171',
    repo: 'https://github.com/tuna-os/quickcast',
    docs: '/docs/quickcast',
    features: [
      {emoji: '🎙️', title: 'Mic and webcam', text: 'Narrate over your recording with a webcam overlay.'},
      {emoji: '📂', title: 'Automatic copying', text: 'Finished recordings are copied to your chosen folder automatically.'},
    ],
    screenshots: [
      {src: '/img/screenshots/quickcast-preview.png', alt: 'Quickcast in three states: ready to record, recording with a timer, and the countdown'},
    ],
  },
  {
    id: 'flatpark',
    icon: 'grid',
    emoji: '🏪',
    name: 'Flatpark',
    status: 'experimental',
    category: 'apps',
    plain: 'App store — where TunaOS apps are published.',
    tagline: 'Yet another Flatpak hub — where TunaOS apps are published.',
    lede:
      'A Flatpak hub with a packager\u2019s door: submit an app, follow the packaging playbook, and ship reviewed, signed releases to the TunaOS Flatpak remote.',
    accent: '#422006',
    accent2: '#fbbf24',
    repo: 'https://github.com/tuna-os/flatpark',
    docs: '/docs/flatpark',
    features: [
      {emoji: '📤', title: 'Submit an app', text: 'A documented path from package to published Flatpak.'},
      {emoji: '📖', title: 'Packaging playbook', text: 'The end-to-end process, written down for packagers and reviewers.'},
      {emoji: '✍️', title: 'Reviewed and signed', text: 'Releases are reviewed and the repository is signed.'},
    ],
  },
  {
    id: 'spindle',
    icon: 'users',
    emoji: '🕸️',
    name: 'Spindle',
    status: 'alpha',
    category: 'tools',
    tagline: 'One-binary Matrix homeserver in Rust — chat, OIDC login and MatrixRTC calls, no PostgreSQL.',
    lede:
      'A Matrix homeserver you can actually run yourself: one Rust binary, built-in OIDC login and MatrixRTC calls, with rooms stored as a linear log — no database server to babysit.',
    accent: '#312e81',
    accent2: '#818cf8',
    repo: 'https://github.com/tuna-os/spindle',
    docs: '/docs/spindle',
    features: [
      {emoji: '📦', title: 'One binary', text: 'No PostgreSQL, no moving parts: download it and run it.'},
      {emoji: '🔑', title: 'Built-in OIDC login', text: 'Sign-in is part of the server, not another service to deploy.'},
      {emoji: '📞', title: 'MatrixRTC calls', text: 'Voice and video calls built in.'},
    ],
  },
  {
    id: 'remora',
    icon: 'layers',
    emoji: '🐠',
    name: 'Remora',
    status: 'alpha',
    category: 'tools',
    tagline: 'User-friendly local layering for bootc systems.',
    lede:
      'Remora rides along on your base image and makes local package layering friendly: add what you need on top of a bootc system without forking the whole image.',
    accent: '#365314',
    accent2: '#a3e635',
    repo: 'https://github.com/tuna-os/remora',
    docs: '/docs/remora',
    features: [
      {emoji: '🐠', title: 'Rides along', text: 'Layers sit on your base image instead of replacing it.'},
      {emoji: '📦', title: 'Layering without the sharp edges', text: 'The bootc layering workflow, made approachable.'},
    ],
  },
];

export const BUILDSTREAM_VARIANTS: BuildStreamProject[] = PROJECTS.filter(
  (project): project is BuildStreamProject => project.buildstream !== undefined,
);

export function getProject(id: string): Project | undefined {
  return PROJECTS.find((p) => p.id === id);
}
