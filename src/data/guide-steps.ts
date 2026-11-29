// The numbered path of the first-time install guide. One entry for each page
// that holds a step. The time is what a first-time user should plan for. The
// sources of each time are named in the page of the step.

import {GUIDE_BASE} from './guide';

export type GuideStep = {
  n: number;
  id: string;
  title: string;
  short: string;
  time: string;
  to: string;
};

export const GUIDE_STEPS: GuideStep[] = [
  {n: 1, id: 'get-app', title: 'Get TunaOS Media Writer', short: 'Get the app', time: 'about 5 minutes', to: `${GUIDE_BASE}/get-media-writer`},
  {n: 2, id: 'write-usb', title: 'Write the USB stick', short: 'Write the USB stick', time: '15 to 40 minutes, mostly waiting', to: `${GUIDE_BASE}/write-usb-stick`},
  {n: 3, id: 'boot-usb', title: 'Start your computer from the USB stick', short: 'Start from the stick', time: '5 to 10 minutes', to: `${GUIDE_BASE}/start-from-usb`},
  {n: 4, id: 'installer', title: 'Run the installer', short: 'Run the installer', time: '10 to 20 minutes', to: `${GUIDE_BASE}/run-the-installer`},
  {n: 5, id: 'key', title: 'Save your recovery key', short: 'Save the recovery key', time: 'about 5 minutes', to: `${GUIDE_BASE}/recovery-key`},
  {n: 6, id: 'first-start', title: 'Your first start', short: 'First start', time: 'about 5 minutes', to: `${GUIDE_BASE}/first-start`},
  {n: 7, id: 'updates', title: 'Updates, and how to undo one', short: 'Updates and undo', time: 'about 5 minutes to read', to: `${GUIDE_BASE}/updates-and-undo`},
];

export const GUIDE_OTHER = {
  troubleshooting: `${GUIDE_BASE}/troubleshooting`,
  didItWork: `${GUIDE_BASE}/did-it-work`,
  vm: `${GUIDE_BASE}/try-in-a-vm`,
  keepWindows: `${GUIDE_BASE}/keep-windows`,
};
