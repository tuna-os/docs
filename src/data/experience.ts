// What we can show for "one experience, many bases".
//
// Every state below comes from a run of the `image-installer.yml` workflow in
// tuna-os/tunaOS, or of a sibling repository that calls that workflow itself.
// A tunaOS run is its bare id; a sibling run is "<owner>/<repo>:<id>"
// (scripts/update-grid.py). runUrl() links either. A cell with no run id has
// no run: it is never "proven".
// Sources, read on AS_OF: the installer program's INTEGRATION-LOG.md and
// desktops/*.md, DESKTOP-STANDARD.md, and tunaOS installer-medium/docs/
// retire-path.md. Update this file when a newer run changes a cell, and move
// AS_OF with it. Do not write a state here that no run backs.

export const AS_OF = '2026-12-03';

export const RUN_URL = 'https://github.com/tuna-os/tunaOS/actions/runs/';

// The Actions page of a run of a cell: a bare id is a tunaOS run,
// "<owner>/<repo>:<id>" a run of that repository.
export function runUrl(run: string): string {
  const at = run.lastIndexOf(':');
  return at < 0 ? `${RUN_URL}${run}` : `https://github.com/${run.slice(0, at)}/actions/runs/${run.slice(at + 1)}`;
}

export type CellState =
  | 'proven' // all 7 stages pass on USB and on CD, pictures read
  | 'partial' // some stages pass, or all pass with a caveat in the note
  | 'failing' // a run failed at a named stage
  | 'unrun' // the image is built, no installer run exists
  | 'none'; // no such image

export type Cell = {
  state: CellState;
  runs?: string[];
  note?: string;
};

export type Desktop = 'tuna' | 'gnome' | 'kde' | 'cosmic' | 'xfce' | 'niri' | 'pantheon';

export const DESKTOP_COLUMNS: {id: Desktop; label: string}[] = [
  {id: 'tuna', label: 'Tuna'},
  {id: 'gnome', label: 'GNOME'},
  {id: 'kde', label: 'KDE'},
  {id: 'cosmic', label: 'COSMIC'},
  {id: 'xfce', label: 'XFCE'},
  {id: 'niri', label: 'niri'},
  {id: 'pantheon', label: 'Pantheon'},
];

export type Row = {
  id: string;
  name: string;
  base: string;
  // Page on this site.
  to: string;
  cells: Partial<Record<Desktop, Cell>>;
};

const NONE: Cell = {state: 'none'};
const UNRUN: Cell = {state: 'unrun'};

export const ROWS: Row[] = [
  {
    id: 'bonito',
    name: 'Bonito',
    base: 'Fedora 44',
    to: '/docs/bonito',
    cells: {
      tuna: {state: 'proven', runs: ['47052226564']},
      gnome: {state: 'proven', runs: ['47052226564']},
      kde: {state: 'proven', runs: ['47052226564']},
      cosmic: {state: 'proven', runs: ['47052226564']},
      xfce: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1 to 4 pass on USB and CD. Stage 5 (First boot) is not verified on USB and CD. Stage 6 (Desktop) fails on USB and CD.',
      },
      niri: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1, 2, 3 and 7 pass on USB. Stage 4 (Recovery key) fails on USB and CD. Stages 5 (First boot) and 6 (Desktop) fail on USB: the screen is blank after login. Stages 1, 2, 3, 5, 6 and 7 pass on CD.',
      },
      pantheon: NONE,
    },
  },
  {
    id: 'albacore',
    name: 'Albacore',
    base: 'AlmaLinux 10',
    to: '/docs/albacore',
    cells: {
      tuna: {state: 'proven', runs: ['47052226564']},
      gnome: {state: 'proven', runs: ['47052226564']},
      kde: {state: 'proven', runs: ['47052226564']},
      cosmic: {state: 'proven', runs: ['47052226564']},
      xfce: {state: 'proven', runs: ['47052226564']},
      niri: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1 to 3 pass on USB and CD. Stage 4 (Recovery key) fails on USB and CD.',
      },
      pantheon: NONE,
    },
  },
  {
    id: 'yellowfin',
    name: 'Yellowfin',
    base: 'AlmaLinux Kitten 10',
    to: '/docs/yellowfin',
    cells: {
      tuna: {state: 'proven', runs: ['47052226564']},
      gnome: {state: 'proven', runs: ['47052226564']},
      kde: {state: 'proven', runs: ['47052226564']},
      cosmic: {state: 'proven', runs: ['47052226564']},
      xfce: {state: 'proven', runs: ['47052226564']},
      niri: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1, 2, 3, 5, 6 and 7 pass on USB and CD. Stage 4 (Recovery key) fails on USB and CD.',
      },
      pantheon: NONE,
    },
  },
  {
    id: 'skipjack',
    name: 'Skipjack',
    base: 'CentOS Stream 10',
    to: '/docs/skipjack',
    cells: {
      tuna: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1 and 2 pass on USB and CD. Stage 3 (Install) fails on USB and CD.',
      },
      gnome: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1 and 2 pass on USB and CD. Stage 3 (Install) fails on USB and CD.',
      },
      kde: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1 and 2 pass on USB and CD. Stage 3 (Install) fails on USB and CD.',
      },
      cosmic: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1 and 2 pass on USB and CD. Stage 3 (Install) fails on USB and CD.',
      },
      xfce: NONE,
      niri: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1 and 2 pass on USB and CD. Stage 3 (Install) fails on USB and CD.',
      },
      pantheon: NONE,
    },
  },
  {
    id: 'grouper',
    name: 'Grouper',
    base: 'Ubuntu 26.04',
    to: '/docs/grouper',
    cells: {
      tuna: {state: 'proven', runs: ['47052226564']},
      gnome: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1 and 2 pass on USB and CD. Stage 3 (Install) fails on USB and CD.',
      },
      kde: {state: 'proven', runs: ['47052226564']},
      cosmic: {state: 'proven', runs: ['47052226564']},
      xfce: {state: 'proven', runs: ['47052226564']},
      niri: NONE,
      pantheon: NONE,
    },
  },
  {
    id: 'gurnard',
    name: 'Gurnard',
    base: 'Ubuntu 24.04',
    to: '/docs/gurnard-pantheon',
    cells: {
      tuna: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stage 1 passes on USB. Stage 2 (Pages) fails on USB. Stages 1 and 2 pass on CD. Stage 3 (Install) fails on CD.',
      },
      gnome: NONE,
      kde: NONE,
      cosmic: NONE,
      xfce: NONE,
      niri: NONE,
      pantheon: {state: 'proven', runs: ['47052226564']},
    },
  },
  {
    id: 'marlin',
    name: 'Marlin',
    base: 'Arch Linux',
    to: '/docs/marlin',
    cells: {
      tuna: {state: 'proven', runs: ['47052226564']},
      gnome: {state: 'proven', runs: ['47052226564']},
      kde: {state: 'proven', runs: ['47052226564']},
      cosmic: {state: 'proven', runs: ['47052226564']},
      xfce: {state: 'proven', runs: ['47052226564']},
      niri: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1, 2, 3, 5, 6 and 7 pass on USB and CD. Stage 4 (Recovery key) fails on USB and CD.',
      },
      pantheon: NONE,
    },
  },
  {
    id: 'sailfin',
    name: 'Sailfin',
    base: 'openSUSE Tumbleweed',
    to: '/variants',
    cells: {
      tuna: {state: 'proven', runs: ['47052226564']},
      gnome: {state: 'proven', runs: ['47052226564']},
      kde: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1 to 4 pass on USB and CD. Stage 5 (First boot) is not verified on USB and CD. Stage 6 (Desktop) fails on USB and CD.',
      },
      cosmic: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1 to 5 and 7 pass on USB and CD. Stage 6 shows the wallpaper only, with no COSMIC panel or dock, on USB and CD.',
      },
      xfce: {state: 'failing', runs: ['47052226564'], note: 'Stage 1 (Live boot) fails on USB and CD.'},
      niri: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1, 2, 3, 5 and 6 pass on USB and CD. Stage 4 (Recovery key) fails on USB and CD.',
      },
      pantheon: NONE,
    },
  },
  {
    id: 'flounder',
    name: 'Flounder',
    base: 'Debian 13',
    to: '/variants',
    cells: {
      tuna: {state: 'proven', runs: ['47052226564']},
      gnome: UNRUN,
      kde: {state: 'proven', runs: ['47052226564']},
      cosmic: NONE,
      xfce: {
        state: 'failing',
        runs: ['47052226564'],
        note: 'Stages 1 to 4 pass on USB and CD. Stage 5 (First boot) is not verified on USB and CD. Stage 6 (Desktop) fails on USB and CD.',
      },
      niri: NONE,
      pantheon: NONE,
    },
  },
  {
    id: 'hummingbird',
    name: 'Hummingbird',
    base: 'Fedora Hummingbird',
    to: '/variants',
    cells: {
      tuna: {state: 'proven', runs: ['47052226564']},
      gnome: {state: 'proven', runs: ['47052226564']},
      kde: NONE,
      cosmic: {state: 'proven', runs: ['47052226564']},
      xfce: NONE,
      niri: NONE,
      pantheon: NONE,
    },
  },
  {
    id: 'brussels',
    name: 'Brussels',
    base: 'GNOME OS',
    to: '/docs/siblings',
    cells: {
      xfce: {
        state: 'partial',
        runs: ['47052226564'],
        note: 'Stages 1 to 6 pass on USB and CD. Stage 7 did not run on USB and CD.',
      },
    },
  },
  {
    id: 'tromso',
    name: 'Tromsø',
    base: 'freedesktop-sdk',
    to: '/docs/siblings',
    cells: {
      kde: {state: 'failing', runs: ['47052226564'], note: 'Stage 1 (Live boot) fails on USB and CD.'},
    },
  },
  {
    id: 'athens',
    name: 'Athens',
    base: 'GNOME OS',
    to: '/docs/siblings',
    cells: {pantheon: {state: 'unrun', note: 'No public image.'}},
  },
  {
    id: 'icefish',
    name: 'Icefish',
    base: 'NixOS',
    to: '/docs/siblings',
    cells: {
      tuna: NONE,
      gnome: {state: 'unrun', note: 'No installer medium yet (tunaOS#5291).'},
      kde: {state: 'unrun', note: 'No installer medium yet (tunaOS#5291).'},
      cosmic: {state: 'unrun', note: 'No installer medium yet (tunaOS#5291).'},
      xfce: {state: 'unrun', note: 'No installer medium yet (tunaOS#5291).'},
      niri: {state: 'unrun', note: 'No installer medium yet (tunaOS#5291).'},
      pantheon: NONE,
    },
  },
];

export type StateInfo = {label: string; mark: string; meaning: string};

export const STATES: Record<CellState, StateInfo> = {
  proven: {label: 'proven', mark: '✓', meaning: 'All 7 stages pass on USB and CD in a run. A person or agent read the pictures.'},
  partial: {label: 'partial', mark: '◐', meaning: 'Some stages pass, or a caveat applies. Read the note.'},
  failing: {label: 'failing', mark: '✗', meaning: 'The latest run failed at a named stage.'},
  unrun: {label: 'not run', mark: '·', meaning: 'The image exists. No installer run exists. Not proven.'},
  none: {label: 'not built', mark: '–', meaning: 'This base has no image for this desktop.'},
};

export const STAGES: {n: number; name: string; text: string}[] = [
  {n: 1, name: 'Live boot', text: 'The medium boots to a desktop, and the installer opens.'},
  {n: 2, name: 'Pages', text: 'Every installer page shows, with the language, keyboard and disk chosen.'},
  {n: 3, name: 'Install', text: 'The install ends with no error.'},
  {n: 4, name: 'Recovery key', text: 'The key is shown and saved. The TPM unlocks the disk. The key unlocks it without the TPM.'},
  {n: 5, name: 'First boot', text: 'The installed system boots, and the first-boot setup ends in a login.'},
  {n: 6, name: 'Desktop', text: 'The user has a desktop session. bootc status works. SELinux is enforcing.'},
  {n: 7, name: 'Switch and roll back', text: 'The system switches to a second image, then rolls back.'},
];

export function countStates(): Record<CellState, number> {
  const counts: Record<CellState, number> = {proven: 0, partial: 0, failing: 0, unrun: 0, none: 0};
  for (const row of ROWS) {
    for (const cell of Object.values(row.cells)) counts[cell.state] += 1;
  }
  return counts;
}
