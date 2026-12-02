// The numbered path of the first-time install guide. One entry for each page
// that holds a step. The time is what a first-time user should plan for. The
// sources of each time are named in the page of the step.

import {GUIDE_BASE} from './guide';

export type GuideStep = {
  n: number;
  id: string;
  title: string;
  short: string;
  icon: string;
  time: string;
  to: string;
};

export const GUIDE_STEPS: GuideStep[] = [
  {n: 1, id: 'get-app', title: 'Get the app', short: 'Get the app', icon: 'app', time: 'about 5 minutes', to: `${GUIDE_BASE}/get-media-writer`},
  {n: 2, id: 'write-usb', title: 'Make the install stick', short: 'Make the stick', icon: 'stick', time: '20 to 45 minutes, mostly waiting', to: `${GUIDE_BASE}/write-usb-stick`},
  {n: 3, id: 'boot-usb', title: 'Start from the stick', short: 'Start from the stick', icon: 'menu', time: '5 to 10 minutes', to: `${GUIDE_BASE}/start-from-usb`},
  {n: 4, id: 'installer', title: 'Install TunaOS', short: 'Install TunaOS', icon: 'installer', time: '10 to 20 minutes', to: `${GUIDE_BASE}/run-the-installer`},
  {n: 5, id: 'key', title: 'Save your recovery key', short: 'Save the key', icon: 'key', time: 'about 5 minutes', to: `${GUIDE_BASE}/recovery-key`},
  {n: 6, id: 'first-start', title: 'Your first start', short: 'First start', icon: 'desktop', time: 'about 5 minutes', to: `${GUIDE_BASE}/first-start`},
  {n: 7, id: 'updates', title: 'Updates, and going back', short: 'Updates', icon: 'update', time: 'about 5 minutes to read', to: `${GUIDE_BASE}/updates-and-undo`},
];

export const GUIDE_OTHER = {
  troubleshooting: `${GUIDE_BASE}/troubleshooting`,
  didItWork: `${GUIDE_BASE}/did-it-work`,
  vm: `${GUIDE_BASE}/try-in-a-vm`,
  keepWindows: `${GUIDE_BASE}/keep-windows`,
};
