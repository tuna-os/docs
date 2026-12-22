---
sidebar_position: 1
---

# Welcome to TunaOS

## Find what you need

| You want to | Go to |
| :--- | :--- |
| Install TunaOS for the first time | [First-time install guide](install-guide/index.mdx) |
| Try it without changing your computer | [Run TunaOS in a virtual machine](tunaos/evaluating-in-a-vm.md) |
| Choose an image and a desktop | [Choose a variant](choosing-a-variant.md) |
| Update, or go back to the previous version | [Update, switch and pin images](tunaos/bootc-usage.md) |
| Add software | [Homebrew](tunaos/homebrew.md), [our Flatpaks](flatpak/index.mdx), or [your own image](layering.md) |
| Fix a problem | [Troubleshooting](troubleshooting.md) |
| Read about an app or a tool | [Project docs](project-docs.mdx) |
| Help build TunaOS | [Contribute](contribute.md) |

## An experiment: how little can the distribution matter?

TunaOS is a set of desktop operating systems that use **Bootc**. It tests one
idea. Once you use the desktop, the Linux distribution under it should not
matter. You should get the same desktop, the same installer, the same update
model, the same first boot and the same accessibility. The base can be
AlmaLinux, CentOS Stream, Fedora, Ubuntu, Debian, Arch, openSUSE or GNOME OS.

It is an act of AI hubris. AI agents build and test most of it, under human
direction. So this site shows what we proved, with a link to each run. It also
says what is not. Read [How we test the install](validation.mdx) for the grid,
and the [FAQ](faq.md#is-it-really-the-same-on-every-distro) for the short answer.

TunaOS began as a fork of [Bluefin LTS](https://github.com/ublue-os/bluefin-lts)
for enterprise desktops. That is history. The flagship is now the BuildStream
family: desktops built from source on GNOME OS or the
[Freedesktop SDK](https://freedesktop-sdk.io/), not on a distribution.

## Why TunaOS?

- **One experience**: The same installer flow, the same encryption and the
  same update model. It holds on each base that passes the test.
- **Built from source**: BuildStream builds the flagship images from source,
  with the same system libraries that Flatpak apps use.
- **Baked-in Homebrew**: Homebrew is installed. You get immediate access to
  a large library of command-line tools and fonts.
- **Bootc Technology**: Modern container technology makes the system
  immutable, reliable, and easy to reproduce.
- **Choice of base**: The regular images use a distribution. AlmaLinux 10 and CentOS 10 give support for as many as
  10 years. Fedora, Ubuntu, Debian, Arch and openSUSE give newer packages.
- **Flathub Enabled**: Flathub is on at installation. A full set of desktop
  applications is available immediately.

## The flagship: BuildStream images

| Image | Desktop | Status |
| :--- | :--- | :--- |
| **[Dakota](/dakota)** | GNOME | Beta. A Project Bluefin image, and the download we recommend |
| **[Ohio](/docs/ohio)** | Tuna | Alpha |
| **[Brussels](/docs/brussels)** | XFCE | Alpha |
| **[Tromsø](/docs/tromso)** | KDE Plasma | Alpha. It fails the installer test today |
| **[Athens](/docs/athens)** | Pantheon | Experimental. No public image |

An alpha is for a virtual machine or a computer you can reinstall. The
[sibling images](siblings) page has the test results. Dakota is not in our installer test.

## Regular images

These images use a Linux distribution as the base. Take one if you want a
certain distribution, or if you do not want an alpha.

| Variant | Base OS | Target Audience |
| :--- | :--- | :--- |
| **[Albacore](albacore)** | AlmaLinux 10 | Long support, slow changes |
| **[Yellowfin](yellowfin)** | AlmaLinux Kitten | Developers |
| **[Skipjack](skipjack)** | CentOS Stream 10 | Upstream Testing |
| **[Bonito](bonito)** | Fedora 44 | Newest Fedora (published for testing) |
| **[Grouper](grouper)** | Ubuntu 26.04 | Ubuntu on bootc (beta) |
| **[Marlin](marlin)** | Arch Linux | Rolling packages |

The [variant guide](choosing-a-variant) lists the others: Redfin, Hummingbird,
Flounder, Sailfin and Guppy. It also shows what the installer test found on
each one.

## Specialized Editions

Albacore and Yellowfin have these editions:

- **Regular**: The standard edition.
- **NVIDIA**: The `-nvidia` flavor. It has NVIDIA drivers and CUDA for AI,
  graphics, and VFX work. The previous name was "GDX".
- **HWE (Hardware Enablement)**: For new hardware that needs a later kernel.

### Desktop Flavors

Seven desktop flavors are available. A base does not have all of them.

- **Tuna**: The TunaOS-branded GNOME. Each variant has one.
- **GNOME**: The latest GNOME.
- **KDE Plasma**: A desktop environment with many options, for power users.
- **COSMIC**: The new desktop environment from System76. It uses Rust.
- **Niri**: A scrollable tiling compositor. It manages windows differently.
  We do not recommend an image yet: the desktop does not start properly.
- **XFCE**: The classic lightweight desktop, on the new xfwl4 Wayland compositor.
- **Pantheon**: elementary OS's simple, minimal desktop (Marlin).

## Next Steps

To start:

1.  **[Pick Your Variant](choosing-a-variant)** - Choose the right base and desktop for your needs.
2.  **[System Requirements](system-requirements)** - Make sure the system supports your hardware.
    Then see [How we test the install](validation) for what is proven.
3.  **[Download and install](/download)** - Make a USB installer, or try TunaOS from Windows.

## Beyond the OS

TunaOS is also a set of tools. The tools build the images, install them,
and distribute them:

- **[Tacklebox](/docs/tacklebox)**: makes multi-boot USB drives, disk images,
  and deduplicated ISOs from OCI images.
- **[Ubuntu Core Desktop](ubuntu-core-desktop)**: Canonical's snap-based
  desktop. We build it and boot-test it in CI. We do not publish it.
- **[tunaos-packages](/docs/tunaos-packages)**: the RPM build system. It
  adds GNOME 50 to EL10.
- **[Tavern](/docs/tavern)** and **[bluefin-cli](/docs/bluefin-cli)**: tools
  for the desktop and the shell.

The **[Projects page →](/projects)** has the full list.

---

*TunaOS is a labor of love by James. [Project Bluefin](https://projectbluefin.io)
and the [Universal Blue](https://universal-blue.org/) community are its
inspiration.*
