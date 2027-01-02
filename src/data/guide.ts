// Data for the first-time install guide (docs/install-guide/).
//
// Every picture is one of three kinds:
//   installer  a real screenshot from a CI run of the native installer (a
//              virtual machine). The run id and the file name are kept here.
//   app        a real screenshot of Escape Hatch from a CI smoke run.
//              The drives and the system names in it are test data.
//   drawing    an illustration drawn for this guide (SVG). Never a real
//              screenshot of a BIOS, a boot menu or a dialog of another vendor.
//
// Sources, read on GUIDE_AS_OF: the e2e run records of the installer program
// (INTEGRATION-LOG.md and desktops/*.md), docs/validation.mdx and
// src/data/experience.ts for the status of each cell, the release notes and
// SHA256SUMS of media-writer-v0.2.0 in tuna-os/iso-builder, and the open issues
// named in the text.

import {GUIDE_IMAGES, type GuideImageSize} from './guide-images';

export const GUIDE_AS_OF = '2026-11-30';

export const GUIDE_BASE = '/docs/install-guide';
export const IMG_BASE = '/img/guide/';

export type DesktopId = 'gnome' | 'kde' | 'cosmic' | 'xfce' | 'niri' | 'pantheon' | 'tuna';

export type DesktopInfo = {
  id: DesktopId;
  label: string;
  // The cell that the pictures come from.
  cell: string;
  // The installer run that the pictures come from.
  run: string;
  // What the picture set shows about the status, in plain words.
  status: string;
  // How the first start differs from the others, in one sentence.
  firstStart: string;
};

export const RUN_URL = 'https://github.com/tuna-os/tunaOS/actions/runs/';

export const DESKTOPS: DesktopInfo[] = [
  {
    id: 'gnome',
    label: 'GNOME',
    cell: 'Albacore (AlmaLinux 10) with GNOME',
    run: '46182189725',
    status: 'Our tests passed all seven stages on a virtual computer.',
    firstStart: 'GNOME asks for your name and password at the first start, not in the installer.',
  },
  {
    id: 'kde',
    label: 'KDE Plasma',
    cell: 'Bonito (Fedora 44) with KDE',
    run: '46306272082',
    status: 'Our tests passed all seven stages on a virtual computer. The installer screens are not final yet.',
    firstStart: 'KDE asks for your name and password in the installer. The first start is the login screen.',
  },
  {
    id: 'cosmic',
    label: 'COSMIC',
    cell: 'Bonito (Fedora 44) with COSMIC',
    run: '46311063559',
    status: 'Our tests passed all seven stages on a virtual computer. The installer screens are not final yet.',
    firstStart: 'COSMIC asks for your name and password in the installer. A short window about accessibility opens at the first login.',
  },
  {
    id: 'xfce',
    label: 'XFCE',
    cell: 'Bonito (Fedora 44) with XFCE',
    run: '46215623415',
    status: 'Our tests passed all seven stages on a virtual computer. The installer screens are not final yet.',
    firstStart: 'XFCE asks for your name and password in the installer. The first start is the login screen.',
  },
  {
    id: 'niri',
    label: 'Niri',
    cell: 'Bonito (Fedora 44) with niri',
    run: '46185028574',
    status: 'Only part of the tests passed. The installer that we ship fails the recovery key test.',
    firstStart: 'niri asks for your name and password in the installer. A Welcome window with key shortcuts opens at the first login.',
  },
  {
    id: 'pantheon',
    label: 'Pantheon',
    cell: 'Gurnard (Ubuntu 24.04) with Pantheon',
    run: '46170085570',
    status: 'Our tests passed all seven stages on a virtual computer. The desktop crashed in some earlier runs.',
    firstStart: 'Pantheon asks for your language, keyboard, name and password at the first start, not in the installer.',
  },
  {
    id: 'tuna',
    label: 'Tuna',
    cell: 'Bonito (Fedora 44) with Tuna (GNOME with the TunaOS look)',
    run: '46189487282',
    status: 'Our tests passed all seven stages on a virtual computer. We have only a few pictures of it. Its pages are the GNOME pages.',
    firstStart: 'Tuna asks for your name and password at the first start, like GNOME.',
  },
];

export const DEFAULT_DESKTOP: DesktopId = 'gnome';

export type Shot = {
  id: string;
  file: string;
  alt: string;
  size: GuideImageSize;
};

// The logo of each desktop. They are small marks that name the desktop. Each one
// belongs to its project (see the credits on the first page of the guide).
// Pantheon has no mark here, so it gets a plain icon that we drew. Tuna uses the
// TunaOS fish.
export const DESKTOP_LOGOS: Record<DesktopId, string> = {
  gnome: '/img/desktops/gnome.svg',
  kde: '/img/desktops/kde.svg',
  cosmic: '/img/desktops/cosmic.svg',
  xfce: '/img/desktops/xfce.svg',
  niri: '/img/desktops/niri.svg',
  pantheon: '/img/guide/logo-pantheon.svg',
  tuna: '/img/identity/emoji/tunaos.svg',
};

// [id, file name of the original in the run, alt text]. The id is
// `<desktop>-<page>`. The processed files are static/img/guide/<id>-sm.webp and
// -lg.webp (see GUIDE_IMAGES). Boxes and numbers are drawn on the pictures.
type Row = [string, string, string];

const GNOME: Row[] = [
  ['gnome-language', 'usb-2-page-01.png', 'The Welcome page of the GNOME installer: a search box and a list of languages. English (United States) has a tick.'],
  ['gnome-keyboard', 'usb-2-page-02.png', 'The Keyboard Layout page: a search box and a list of layouts. English (US) has a tick.'],
  ['gnome-tryinstall', 'usb-2-page-03.png', 'The Welcome Albacore page with two buttons, Try Albacore and Install Now. Orange box 1 marks Install Now.'],
  ['gnome-disk', 'usb-2-installer-pages.png', 'The Select a Disk page. One disk is listed: Virtual disk 68.7 GB, This disk is fully empty. Orange box 1 marks the row.'],
  ['gnome-confirm', 'usb-3-step-04.png', 'A question, Begin Installation, with the text that the changes are irreversible. Cancel and Install buttons. Orange box 1 marks Install.'],
  ['gnome-progress', 'usb-3-progress.png', 'The Installing Albacore page: a blue progress bar and the text Copying Partition (10%).'],
  ['gnome-key', 'usb-4-unlock.png', 'The Back Up Recovery Key page: a key icon, the key as letters in groups, a tick box I backed up my recovery key and a grey Done button. Box 1 marks the key. Box 2 marks the tick box.'],
  ['gnome-keyticked', 'usb-4-after-key.png', 'The same page after the tick box is ticked: the Done button is blue. Box 1 marks the tick box. Box 2 marks Done.'],
  ['gnome-restart', 'usb-4-done.png', 'The Installation Complete page: a green tick and two buttons, Not Now and Reboot.'],
  ['gnome-fb-welcome', 'usb-5-first-boot-setup.png', 'The first start setup: Welcome to Albacore, a drawing of a desk and a button Start Setup.'],
  ['gnome-fb-privacy', 'usb-5-setup-02.png', 'The Privacy page of the first start setup, with a Location Services switch that is on.'],
  ['gnome-fb-timezone', 'usb-5-setup-03.png', 'The Time Zone page: a world map, a search box and one marked city.'],
  ['gnome-fb-account', 'usb-5-setup-04.png', 'The About You page: the fields Full Name and Username.'],
  ['gnome-fb-password', 'usb-5-setup-05.png', 'The Set a Password page: a password field, a confirm field and a green strength bar.'],
  ['gnome-fb-done', 'usb-5-setup-last.png', 'The All done page: a green tick, the text Albacore is ready to be used, and a button Start Using Albacore.'],
  ['gnome-desktop', 'usb-6-desktop-status.png', 'The GNOME desktop in the Activities view: a preview of the wallpaper and a dock with four icons.'],
  ['gnome-login', 'usb-7-switch.png', 'The GNOME login screen: the user name Tester, the link Not listed, and the word Albacore.'],
];

const KDE: Row[] = [
  ['kde-live', 'usb-1-live-boot.png', 'The first page of the KDE installer, Welcome to Albacore, step 1 of 11, with buttons Try Albacore and Install now.'],
  ['kde-language', 'usb-2-native-02.png', 'The Language page, step 2 of 11: a search box and a list. The first row says Keep the image setting.'],
  ['kde-keyboard', 'usb-2-native-03.png', 'The Keyboard Layout page, step 3 of 11: a search box and a list. The first row says Keep the image setting.'],
  ['kde-timezone', 'usb-2-native-04.png', 'The Time Zone page, step 4 of 11: a list of places and a Location services switch that is off.'],
  ['kde-disk', 'usb-2-native-05.png', 'The Target Disk page, step 5 of 11. A warning says that everything on the selected disk will be erased. One disk: Virtual disk, /dev/vda, 64 GiB. Box 1 marks the warning and the disk.'],
  ['kde-account', 'usb-2-native-07.png', 'The User Account page, step 6 of 11: Full name, Username, Password and Confirm password.'],
  ['kde-confirm', 'usb-2-native-08.png', 'The Confirm installation page, step 7 of 11. Box 1 marks a warning that everything on /dev/vda will be erased. Below it: target disk, encryption TPM, host name and user. Box 2 marks the Install button.'],
  ['kde-progress', 'usb-3-progress.png', 'The Installing page, step 8 of 11, with the text Do not power off the computer and a log.'],
  ['kde-key', 'usb-3-install.png', 'The Save your recovery key page, step 9 of 11: a padlock, the key (blurred in this picture), the buttons Copy to clipboard and Show QR Code for Recovery Key, a tick box and a grey Done button.'],
  ['kde-keyticked', 'usb-4-after-key.png', 'The same page with the tick box ticked and the text Saving the recovery key to the disk.'],
  ['kde-restart', 'usb-4-done.png', 'The Restart the computer page, step 10 of 11, with buttons Not now and Continue.'],
  ['kde-login', 'usb-5-first-boot-setup.png', 'The Plasma login screen: a clock, the user name tester and a password field.'],
  ['kde-desktop', 'usb-6-desktop-status.png', 'The Plasma desktop with a Plasma Welcome Center window open over it, a fishing pier wallpaper and a panel at the bottom with a clock.'],
];

const COSMIC: Row[] = [
  ['cosmic-live', 'usb-2-ocr-00.png', 'The first page of the COSMIC installer, Welcome to Bonito, with buttons Try Bonito and Get started and an Accessibility button. The fish icon is in the dock.'],
  ['cosmic-language', 'usb-2-ocr-01.png', 'The Language page, step 2 of 11: a list with the first row Keep the image setting.'],
  ['cosmic-keyboard', 'usb-2-ocr-02.png', 'The Keyboard page, step 3 of 11: a list with the first row Keep the image setting.'],
  ['cosmic-timezone', 'usb-2-ocr-03.png', 'The Time zone page, step 4 of 11: a search box, a list and a Location services switch.'],
  ['cosmic-disk', 'usb-2-ocr-04.png', 'The Select a disk page: Everything on the disk you pick will be erased. One disk: Virtual disk, /dev/vda, 64 GiB, VirtIO.'],
  ['cosmic-account', 'usb-2-ocr-05.png', 'The Create your account page: Username, Full name, Password, Confirm password and Computer name.'],
  ['cosmic-confirm', 'usb-2-ocr-06.png', 'The Confirm installation page: a warning that everything on /dev/vda will be erased and cannot be undone, a bar of the disk after the install, and a red Install button.'],
  ['cosmic-progress', 'usb-2-ocr-07.png', 'The Installing Bonito page: 8 percent, a progress bar, and Do not power off the computer.'],
  ['cosmic-key', 'usb-4-unlock.png', 'The Recovery key page: Write it down now. The installer will not show it again. The key (blurred in this picture), two buttons and a tick box.'],
  ['cosmic-keyticked', 'usb-4-ticked.png', 'The same page with the tick box ticked. Box 1 marks the tick box. Box 2 marks the Done button.'],
  ['cosmic-restart', 'usb-4-after-key.png', 'The Handoff page: The installation is complete. The computer restarts into the installed system. Buttons Not now and Continue.'],
  ['cosmic-login', 'usb-5-first-boot-setup.png', 'The COSMIC login screen: a clock, the user name tester and a password field, on a nebula wallpaper.'],
  ['cosmic-desktop', 'usb-6-desktop-status.png', 'The COSMIC desktop with an Accessibility setup window open: Screen reader, Magnifier and Display scaling.'],
];

const XFCE: Row[] = [
  ['xfce-live', 'usb-1-live-boot.png', 'The first page of the XFCE installer, Welcome to Bonito, with buttons Try Bonito and Get started.'],
  ['xfce-language', 'usb-2-native-01.png', 'The Language page: a search box and a short list. en_US.UTF-8 is selected.'],
  ['xfce-keyboard', 'usb-2-native-02.png', 'The Keyboard layout page: a list of layouts. us is selected.'],
  ['xfce-timezone', 'usb-2-native-03.png', 'The Time zone page: a search box, a list of places and a tick box Allow apps to determine the location.'],
  ['xfce-source', 'usb-2-native-05.png', 'The What do you want to install page: Install Bonito (this system) is selected.'],
  ['xfce-disk', 'usb-2-installer-pages.png', 'The Where should Bonito be installed page: one disk, /dev/vda, 64 GiB, and a warning that everything on it will be erased.'],
  ['xfce-encryption', 'usb-2-native-06.png', 'The Disk encryption page with three choices: Passphrase, TPM and TPM + passphrase. TPM is selected and has box 1.'],
  ['xfce-account', 'usb-2-native-07.png', 'The Name this computer page: Hostname, Username, Full name, Password, Confirm password and a tick box Sign in automatically.'],
  ['xfce-confirm', 'usb-2-native-08.png', 'The Confirm installation page: a summary of disk, file system, encryption, host name, user, language and keyboard, and a warning that everything on /dev/vda will be erased.'],
  ['xfce-progress', 'usb-3-progress.png', 'The Installing Bonito page: the text Setting up your drive, a log area and a Cancel button.'],
  ['xfce-key', 'usb-4-unlock.png', 'The Save your recovery key page: the key, a Copy to clipboard button, a tick box and a grey Done button.'],
  ['xfce-keyticked', 'usb-4-after-key.png', 'The same page with the tick box ticked. The Done button is on.'],
  ['xfce-restart', 'usb-4-done.png', 'The Handoff page: The system is installed. Buttons Not now and Continue.'],
  ['xfce-login', 'usb-5-first-boot-setup.png', 'The XFCE login window: the user name tester, a password field and a Log In button.'],
  ['xfce-desktop', 'usb-6-desktop-status.png', 'The XFCE desktop: a panel at the top, a dock at the bottom and the icons Home, File System and Trash at the left.'],
];

const NIRI: Row[] = [
  ['niri-live', 'niri-live-installer-fullscreen-welcome.png', 'The first page of the niri installer, full screen: Welcome to Bonito, with buttons Try Bonito and Install now.'],
  ['niri-session', 'niri-live-installer-fullscreen-session.png', 'The Session page, step 2 of 11, full screen: keyboard, language, time zone, network state and a privacy switch.'],
  ['niri-source', 'usb-2-ocr-02.png', 'The What do you want to install page: Install Bonito (to your internal disk) is selected.'],
  ['niri-disk', 'usb-2-ocr-03-disk.png', 'The Destination page with a warning and one disk selected: Virtual disk, /dev/vda, 64 GiB.'],
  ['niri-encryption', 'usb-2-ocr-04.png', 'The Disk encryption page: Passphrase, TPM and TPM + passphrase. TPM is selected.'],
  ['niri-passphrase', 'usb-2-ocr-04-passphrase.png', 'The Disk encryption page with Passphrase chosen. Two fields for the passphrase show.'],
  ['niri-account', 'usb-2-ocr-06.png', 'The Your account page: Username, Full name, Password and Confirm password.'],
  ['niri-confirm', 'usb-2-ocr-07.png', 'The Confirm installation page: a summary of disk, encryption, user, language and host name, and a red Install button.'],
  ['niri-progress', 'usb-2-ocr-08.png', 'The Installing Bonito page: Step 2 of 10, a small progress bar, Do not power off the computer, and the buttons Copy log and Cancel.'],
  ['niri-key', 'usb-4-unlock.png', 'The Back Up Recovery Key page: the key, three buttons and a grey Done button.'],
  ['niri-keyticked', 'usb-4-ticked.png', 'The same page after I have saved my recovery key is chosen. The Done button is on.'],
  ['niri-login', 'usb-5-greeter-user.png', 'The niri login screen: a clock and a password field on a blurred wallpaper.'],
  ['niri-desktop', 'niri-desktop-clean.png', 'The niri desktop: a bar at the top with a clock, battery and network icons, and an abstract purple and dark wallpaper with a hat-wearing bird in a circle.'],
];

const PANTHEON: Row[] = [
  ['pantheon-language', 'usb-2-page-01.png', 'The Welcome page of the Gurnard installer: a search box and a list of languages.'],
  ['pantheon-keyboard', 'usb-2-page-02.png', 'The Keyboard Layout page: a search box and a list of layouts.'],
  ['pantheon-tryinstall', 'usb-2-page-03.png', 'The Welcome Gurnard page: a robot and two buttons, Try Gurnard and Install Now.'],
  ['pantheon-disk', 'usb-2-installer-pages.png', 'The Select a Disk page with one disk, Virtual disk 68.7 GB.'],
  ['pantheon-confirm', 'usb-3-step-03.png', 'The Begin Installation question with the buttons Cancel and Install.'],
  ['pantheon-progress', 'usb-3-progress.png', 'The Installing Gurnard page: a robot and a progress bar, Copying Partition (10%).'],
  ['pantheon-key', 'usb-4-unlock.png', 'The Back Up Recovery Key page: a key icon, the key, a tick box and a grey Done button.'],
  ['pantheon-keyticked', 'usb-4-after-key.png', 'The same page with the tick box ticked. The Done button is blue.'],
  ['pantheon-restart', 'usb-4-done.png', 'The Installation Complete page: a green tick and the buttons Not Now and Reboot.'],
  ['pantheon-fb-language', 'usb-5-setup-01.png', 'The first start: a Select a Language list.'],
  ['pantheon-fb-keyboard', 'usb-5-setup-02.png', 'The first start: Select Keyboard Layout with English (US) chosen.'],
  ['pantheon-fb-account', 'usb-5-setup-last.png', 'The first start: Create an Account with Full Name, Username, Choose a Password, Confirm Password and Device name.'],
  ['pantheon-login', 'usb-5-greeter.png', 'The Pantheon login screen: a clock, a picture and a password field.'],
  ['pantheon-desktop', 'usb-6-desktop-status.png', 'The Pantheon desktop: a robot on a rocky beach wallpaper and a dock at the bottom.'],
];

const TUNA: Row[] = [
  ['tuna-live', 'usb-1-live-boot.png', 'The Welcome page of the Tuna installer (a language list) in front, in the GNOME Activities view. The fish icon is in the dock and above it.'],
  ['tuna-fb-done', 'usb-5-setup-last.png', 'The All done page of the first start: Bonito is ready to be used, and a button Start Using Bonito.'],
  ['tuna-desktop', 'usb-6-desktop-status.png', 'The Tuna desktop: a fishing pier wallpaper and a dock with Firefox, Files and the app grid.'],
  ['tuna-login', 'usb-7-switch.png', 'The login screen: the user name Tester and the word Bonito on a blue background.'],
];

const APPS: Row[] = [
  ['app-linux-funnel', '0-funnel-question.png', 'The first start of Escape Hatch on Linux: a question called Share Which Steps You Reach? over the start page. It says only the names of steps are counted, by the service GoatCounter, that no files or names are sent, and that the service sees the IP address of the request. Buttons Don\'t Share and Share.'],
  ['app-linux-start', '7-start.png', 'The first page of Escape Hatch on Linux: What would you like to do, a note that begins Not tested and says this way of moving to a new system has not passed a test on a real computer yet, then Move This Computer to a New System and Write a USB Installer, and a Share step counts switch that is off.'],
  ['app-linux-choose', '1-choose.png', 'Try a new desktop on Linux: a search box, a Desktop filter set to Any Desktop, Move This Computer to a New System under For This Computer, and under For a Different Computer the test systems Fake OS, ARM Only OS and PC Only OS with letter tiles.'],
  ['app-linux-system', '1-system.png', 'The page of a test system called Fake OS: a letter tile, the words For a Different Computer, a Version list set to Standard, Computer type Intel or AMD PC, Desktop GNOME, Based on Fedora, a link to screenshots on Bootables and the button Continue.'],
  ['app-linux-destination', '2-destination.png', 'Choose a USB stick: the stick with its label and a summary of what is on it, and a row to save the installer as a file.'],
  ['app-linux-confirm', '2-confirm-erase.png', 'The last question before the erase. It names the stick, its size and what is on it. Buttons Cancel and Erase.'],
  ['app-linux-downloading', '3-progress-downloading.png', 'Downloading TunaOS, with the amount downloaded so far and the stages Download, Build, Write and Check below.'],
  ['app-linux-building', '3-progress-building.png', 'Making the installer, with the current step and the stages Download, Build, Write and Check below.'],
  ['app-linux-writing', '3-progress-writing.png', 'Writing to the USB stick, with the stages Download, Build, Write and Check below.'],
  ['app-linux-done', '4-done-usb.png', 'The last page: a green tick, Your USB stick is ready, with How to install TunaOS and Make another.'],
  ['app-linux-error', '5-error.png', 'An error page: Could not download TunaOS, with the buttons Try again and Show details. This one comes from a test that cuts the network.'],
  ['app-linux-error-storage', '5-error-storage.png', 'Not enough space: This needs about 26 GB free; you have 14 GB. Buttons Try again and Show details.'],
  ['app-linux-error-mismatch', '5-error-image-mismatch.png', 'This system is being updated: the published installer does not fit this system yet. Buttons Choose a different system, Try again and Show details.'],
  ['app-windows-start', 'usb-start.png', 'The first page of Escape Hatch on Windows: What would you like to do, a note that begins Not tested and says this way of moving to a new system has not passed a test on a real computer yet, then Move This Computer to a New System and Write a USB Installer, a Share step counts switch that is off, and the button Next.'],
  ['app-windows-choose', 'usb-choose.png', 'Escape Hatch on Windows, Write a USB Installer: the Installer image list shows TunaOS GNOME, and two USB sticks, SanDisk Ultra 30.8 GB and Kingston DataTraveler 3.0 61.5 GB. Box 1 marks the list. Box 2 marks the first stick. Box 3 marks Continue.'],
  ['app-windows-confirm', 'usb-confirm.png', 'Erase this USB stick? Everything on SanDisk Ultra will be erased and replaced with the TunaOS GNOME installer. Buttons Back and Erase and write. Box 1 marks Erase and write.'],
  ['app-windows-building', 'usb-building.png', 'Building the installer image on Windows, with a progress bar and a Cancel button.'],
  ['app-windows-writing', 'usb-writing.png', 'Writing to the USB stick on Windows, with a progress bar and a Cancel button.'],
  ['app-windows-done', 'usb-done.png', 'The USB installer is ready, with the buttons Back and Write another USB stick.'],
  ['app-windows-systems', 'usb-this-computer.png', 'Try a new desktop on Windows: a Desktop list set to Any Desktop, then systems with letters in coloured or grey discs. Bazzite is under New Here, marked Good First Desktop. Bluefin is under Universal Blue. Yellowfin and Marlin, marked Preview, are under TunaOS. Below are a link to the Bootables catalog and the button Move This Computer.'],
  ['app-macos-funnel', 'writer-0-funnel-question.png', 'The first start of Escape Hatch on macOS: a box over the start page with the fish logo, the title Share Which Steps You Reach?, a short note that only the names of steps are counted and that the counting service sees your IP address, and the buttons Don\'t Share and Share.'],
  ['app-macos-start', 'writer-0-start.png', 'The first page of Escape Hatch on macOS: What would you like to do? Two rows, Move This Computer to a New System and Write a USB Installer, and below them the Share step counts switch, which is off.'],
  ['app-macos-choose', 'writer-1-choose.png', 'Escape Hatch on macOS, Try a new desktop. The list starts with For This Mac and two TunaOS GNOME systems, the one with an Ubuntu base marked Preview. Below is For a Different Computer, then New Here with Bazzite and Universal Blue with Aurora. Box 1 marks For a Different Computer.'],
  ['app-macos-system', 'writer-2-system.png', 'The page of Bonito on macOS: the fish logo, the words For a Different Computer, a Version list set to GNOME, Computer type Intel or AMD PC, Desktop GNOME, Based on Fedora 44, and the button Continue. Box 1 marks the Version list. Box 2 marks Continue.'],
  ['app-macos-destination', 'writer-3-destination.png', 'Choose a USB Stick on macOS: a note that tuna-os/tunaOS built and signed the system, then SanDisk Ultra 32.01 GB, Kingston DataTraveler 15.94 GB and a row to save the installer as a file. Box 1 marks the first stick.'],
  ['app-macos-confirm', 'writer-4-erase.png', 'A question on macOS, Erase SanDisk Ultra (32.01 GB)? Everything on it will be deleted, and the text says who signed the system. Buttons Cancel and Erase. Box 1 marks Erase.'],
  ['app-macos-downloading', 'writer-5-downloading.png', 'Downloading Bonito GNOME on macOS: a bar at 17 percent, 1.1 GB of 2.6 GB, with the stages Download, Build, Write and Check below.'],
  ['app-macos-building', 'writer-6-building.png', 'Making the installer on macOS: a bar at 52 percent, with the stages Download, Build, Write and Check below.'],
  ['app-macos-writing', 'writer-7-writing.png', 'Writing to the USB stick on macOS: a bar at 84 percent, with the stages Download, Build, Write and Check below.'],
  ['app-macos-done', 'writer-8-done.png', 'The last page on macOS: a green tick, Your USB stick is ready, a line that says to start the PC from the USB stick, a link on how to start a PC from the stick and the button Make Another.'],
];

const RUNS: Record<string, string> = {
  gnome: '46182189725',
  kde: '46176146745',
  cosmic: '46200071843',
  xfce: '46215623415',
  niri: '46185028574',
  pantheon: '46170085570',
  tuna: '46189487282',
};

function build(rows: Row[]): [string, Shot][] {
  return rows.map(([id, file, alt]) => {
    const size = GUIDE_IMAGES[id];
    if (!size) throw new Error(`guide picture ${id} has no processed file`);
    return [id, {id, file, alt, size}];
  });
}

export const SHOTS: Record<string, Shot> = Object.fromEntries([
  ...build(GNOME),
  ...build(KDE),
  ...build(COSMIC),
  ...build(XFCE),
  ...build(NIRI),
  ...build(PANTHEON),
  ...build(TUNA),
  ...build(APPS),
]);

// The run of one picture. Two niri pictures come from a newer test run with a
// full-screen installer (a test build of the frontend, not yet the published one).
const RUN_OF_SHOT: Record<string, string> = {
  'niri-live': '46305569097',
  'niri-session': '46305569097',
  'tuna-live': '46312240965',
  'niri-desktop': '46317100340',
};

export function runOf(desktop: DesktopId, shot?: string): string {
  return (shot && RUN_OF_SHOT[shot]) || RUNS[desktop];
}

export {DRAWINGS, type DrawingId} from './guide-drawings';

// Pages of the installer, in order. `none` tells the reader why a desktop has
// no picture for a page, and where the choice is made instead.
export type PageId =
  | 'live'
  | 'language'
  | 'keyboard'
  | 'timezone'
  | 'tryinstall'
  | 'passphrase'
  | 'source'
  | 'session'
  | 'disk'
  | 'encryption'
  | 'account'
  | 'confirm'
  | 'progress'
  | 'key'
  | 'keyticked'
  | 'restart'
  | 'login'
  | 'desktop';

const NOT_HERE = 'The installer of this desktop has no separate page for this.';
const AT_FIRST_START = 'This desktop asks for this at the first start, not in the installer (Step 6).';

export const PAGE_NONE: Partial<Record<PageId, Partial<Record<DesktopId, string>>>> = {
  timezone: {
    gnome: AT_FIRST_START,
    pantheon: NOT_HERE,
    tuna: AT_FIRST_START,
    niri: 'On niri the Session page holds the language, the keyboard and the time zone.',
  },
  account: {
    gnome: AT_FIRST_START,
    pantheon: AT_FIRST_START,
    tuna: AT_FIRST_START,
  },
  encryption: {
    gnome: 'This desktop has no encryption page. The disk is encrypted, and the recovery key page comes at the end.',
    kde: 'This desktop shows the encryption choice on the Confirm page (Encryption: TPM). It has no page of its own.',
    cosmic: 'This desktop has no encryption page in these pictures. The disk is encrypted, and the recovery key page comes at the end.',
    pantheon: 'This desktop has no encryption page. The disk is encrypted, and the recovery key page comes at the end.',
    tuna: 'This desktop has no encryption page. The disk is encrypted, and the recovery key page comes at the end.',
  },
  source: {
    gnome: NOT_HERE,
    kde: NOT_HERE,
    cosmic: NOT_HERE,
    pantheon: NOT_HERE,
    tuna: NOT_HERE,
  },
  session: {
    gnome: NOT_HERE,
    kde: NOT_HERE,
    cosmic: NOT_HERE,
    xfce: NOT_HERE,
    pantheon: NOT_HERE,
    tuna: NOT_HERE,
  },
  key: {
    tuna: 'We have no clean picture of this page on Tuna. It looks like the GNOME page.',
  },
};

// The first page of the installer. On GNOME and Pantheon the first page is the
// language page. The live desktop alone, with no installer window, is not a
// picture of the installer, so it is not used.
const FIRST_PAGE: Partial<Record<DesktopId, string>> = {
  gnome: 'gnome-language',
  pantheon: 'pantheon-language',
};

export function shotFor(desktop: DesktopId, page: string): Shot | undefined {
  if (page === 'live' && FIRST_PAGE[desktop]) return SHOTS[FIRST_PAGE[desktop]];
  return SHOTS[`${desktop}-${page}`];
}

export function noneFor(desktop: DesktopId, page: PageId): string {
  return PAGE_NONE[page]?.[desktop] ?? 'We have no picture of this page for this desktop.';
}

export type Brand = {name: string; key: string; note?: string};

// Boot-menu keys. Source: docs/start-from-usb.md, which this guide replaces.
export const PC_BRANDS: Brand[] = [
  {name: 'Acer', key: 'F12', note: 'If nothing shows, push F2 at the start, set F12 Boot Menu to on, save, and try again.'},
  {name: 'ASUS', key: 'Esc on laptops, F8 on desktops'},
  {name: 'Dell', key: 'F12'},
  {name: 'Framework', key: 'F12'},
  {name: 'Gigabyte', key: 'F12'},
  {name: 'HP', key: 'Esc, then F9'},
  {name: 'Lenovo ThinkPad or ThinkCentre', key: 'F12', note: 'On some laptops, push Fn and F12 together.'},
  {name: 'Lenovo IdeaPad or Yoga', key: 'F12, or the small Novo button on the side', note: 'The Novo button opens a menu. Choose Boot Menu.'},
  {name: 'Microsoft Surface', key: 'Volume Down plus the power button', note: 'Shut the Surface down. Hold Volume Down, push and release the power button, and keep holding Volume Down until the logo shows.'},
  {name: 'MSI', key: 'F11'},
  {name: 'Samsung', key: 'F10 or Esc'},
  {name: 'Toshiba or Dynabook', key: 'F12'},
  {name: 'Another brand', key: 'Try F12, F11, F10, F9, F8 or Esc'},
];
