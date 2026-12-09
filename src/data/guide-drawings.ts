// Illustrations of the install guide (static/img/guide/*.svg). Each one is made
// from Lucide icons (ISC licence, see docs/install-guide/credits.mdx) and has
// at most six words of text. Each one is labelled "Illustration" on the page.
// An illustration is never a real screenshot.

export type DrawingId =
  | 'erase-twice'
  | 'boot-menu-illustration'
  | 'recovery-key-diagram'
  | 'i-backup'
  | 'i-plug'
  | 'i-wait'
  | 'i-restart-key'
  | 'i-unplug-test'
  | 'i-pick-by-size'
  | 'i-two-copies'
  | 'i-photo-key'
  | 'i-chat-help'
  | 'i-ports'
  | 'i-vm-window'
  | 'i-two-drives'
  | 'i-update'
  | 'i-download'
  | 'i-pull-stick';

export const DRAWINGS: Record<DrawingId, {alt: string; w: number; h: number}> = {
  'erase-twice': {alt: 'Icon of a USB stick with an orange warning triangle. Text: everything on it is erased.', w: 420, h: 230},
  'boot-menu-illustration': {alt: 'Icons: a keyboard, an arrow, and a menu list. Text: tap the start-up key.', w: 420, h: 230},
  'recovery-key-diagram': {alt: 'Icons: a chip and a key, an arrow, and an open lock. Text: either one unlocks the drive.', w: 420, h: 250},
  'i-backup': {alt: 'Icons: a laptop, an arrow, a drive and a cloud. Text: copy your files first.', w: 420, h: 230},
  'i-plug': {alt: 'Icons: a USB stick, an arrow, and a laptop. Text: plug in the stick.', w: 420, h: 230},
  'i-wait': {alt: 'Icon of a clock. Text: wait, do not unplug it.', w: 420, h: 210},
  'i-restart-key': {alt: 'Icons: a power button, a keyboard, and a menu list. Text: turn on, tap the key.', w: 420, h: 230},
  'i-unplug-test': {alt: 'Icon of an unplugged cable. Text: unplug it, watch the list.', w: 420, h: 210},
  'i-pick-by-size': {alt: 'Icons: a big drive with a green tick, and a small USB stick with a red cross. Text: pick the big drive.', w: 420, h: 250},
  'i-two-copies': {alt: 'Icons: a key, an arrow, a locked app, and a sheet of paper. Text: save it in two places.', w: 420, h: 250},
  'i-photo-key': {alt: 'Icons: a phone, a camera, an arrow, and a screen. Text: photo it, check each letter.', w: 420, h: 230},
  'i-chat-help': {alt: 'Icon of a life buoy. Text: ask us in the chat.', w: 420, h: 210},
  'i-ports': {alt: 'Icons: a laptop and a USB plug with a green tick. Text: use a port on the computer.', w: 420, h: 230},
  'i-vm-window': {alt: 'Icons: a screen, an arrow, and an app window. Text: a computer in a window.', w: 420, h: 230},
  'i-two-drives': {alt: 'Two drive icons, labelled Windows and TunaOS. Text: pick only one drive.', w: 420, h: 250},
  'i-update': {alt: 'Icon of a green check badge. Text: your old system is kept.', w: 420, h: 210},
  'i-download': {alt: 'Icons: a download arrow and a folder. Text: saved in Downloads.', w: 420, h: 210},
  'i-pull-stick': {alt: 'Icons: a USB stick and an eject symbol. Text: pull out the stick.', w: 420, h: 210},
};
