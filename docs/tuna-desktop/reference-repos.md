---
sidebar_position: 57
title: "Reference repositories (read-only)"
---

Cloned 2026-09-28 into `/home/ubuntu/dev/references/` (outside this repo,
never vendored). Study behavior and protocol handling there; all Tuna Desktop code
stays original — do not copy source from these checkouts.

| Project | Path | Revision | License | Use for |
|---|---|---|---|---|
| niri | `references/niri` (`src/`) | `1f03391` | GPL-3.0-or-later | Smithay compositor structure, layout, input, IPC |
| cosmic-comp | `references/cosmic-comp` (`src/`) | `9f746ea` | GPL-3.0-only | Smithay compositor, shell surfaces, session, XWayland |
| mutter | `references/mutter` (`src/`) | `888a7b7` | GPL-2.0-or-later | GNOME compositor behavior, Wayland protocol handling |

Notes:

- Clones are shallow (`--depth 1`) with `--filter=blob:none` and a `src`
  sparse checkout; run `git fetch --unshallow` or widen sparse-checkout if
  history or other paths are needed.
- License check before borrowing even ideas with license implications;
  niri is GPL-3.0-or-later (compatible), cosmic-comp is GPL-3.0-only
  (compatible as a combination), mutter is GPL-2.0-or-later.
- Cite file paths under `/home/ubuntu/dev/references/` in research notes,
  never as build inputs.

## Projects to watch for ideas

Similar desktop projects, noted 2026-12-29 from their READMEs and a partial
read of their source; none was built or run. Look at them again when choosing
new work. The rule above applies: all Tuna Desktop code stays original.

| Project | License | Worth watching for |
|---|---|---|
| [Olo](https://github.com/benmyles/olo) (Rust, BeOS-style) | MIT | Agent screens (#3704), limiting background jobs to some CPU cores |
| [RediWM](https://github.com/oxydizer/rediwm) (Zig) | See repository | UI tests that target widgets by identity (#3705), nested theme preview session, try-in-browser demo |
| [Sinty](https://github.com/singularityos-lab/singularity-desktop) (on labwc), [shell](https://github.com/singularityos-lab/singularity-shell) | See repository | Snap-layout picker on the maximize button, window groups |
| [Ferron](https://github.com/jeganxthan/Ferron) (Rust, Smithay) | Apache-2.0 at the root; compositor GPL-3.0-or-later | Little beyond niri: its compositor derives from niri |
| [Strata Shell](https://github.com/GlitchSlayed/Strata-Shell) (Rust, Smithay, follows GNOME 51) | GPL-3.0-only | The closest in approach: paired GNOME 51 benchmarks with published method and raw data, per-component blur, editable tiling layouts |
| [gnutshell](https://github.com/miklo187/gnutshell) (Rust on libmutter) | GPL-2.0-or-later | GNOME-style shell without GJS, keeping Mutter: taskbar, window previews, grouping |
