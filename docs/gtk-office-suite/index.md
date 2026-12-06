---
sidebar_position: 1
sidebar_label: "Office Suite"
---

# 🏢 TunaOS Office Suite

A native office suite for GNOME — three apps written in **Rust** with
**GTK 4** and **Libadwaita**. They use a common document engine and
we distribute them as Flatpaks.

| App | Description | Install |
|---|---|---|
| [**Letters**](./letters.md) 📝 | Word processor — open DOCX/ODT/Markdown/HTML, save DOCX/ODT/Markdown, PDF export | `flatpak install flatpark org.tunaos.letters` |
| [**Tables**](./tables.md) 📊 | Spreadsheet — XLSX/XLS/ODS/CSV, IronCalc formula engine, PDF export | `flatpak install flatpark org.tunaos.tables` |
| [**Decks**](./decks.md) 📽️ | Presentations — PPTX/ODP, present mode, per-slide speaker notes | `flatpak install flatpark org.tunaos.decks` |

## Which one do I want?

- **Write a letter, report, or README?** Letters — it round-trips real
  DOCX/ODT structure, not a flattened text dump.
- **Track numbers, a budget, or anything with formulas?** Tables — type
  `=SUM(...)` straight into a cell, IronCalc does the rest.
- **Build slides for a talk?** Decks — PPTX/ODP in and out, with
  per-slide notes and a present mode.

Each app page below has the concrete menu paths, keyboard shortcuts, and
file-format details.

## 🚀 Quick install

```bash
flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak remote-add --if-not-exists flatpark https://dl.flatpark.org/flatpark.flatpakrepo

flatpak install flatpark org.tunaos.letters
flatpak install flatpark org.tunaos.tables
flatpak install flatpark org.tunaos.decks
```

The three apps are on [FlatPark](https://flatpark.org). FlatPark apps use
Flathub runtimes, so add both remotes.

Installable `.flatpak` bundles are also attached to each
[GitHub release](https://github.com/tuna-os/gtk-office-suite/releases).

## Screenshots

Regenerated automatically from the real apps by CI:

![Letters](https://raw.githubusercontent.com/tuna-os/gtk-office-suite/main/docs/screenshots/letters.png)

![Tables](https://raw.githubusercontent.com/tuna-os/gtk-office-suite/main/docs/screenshots/tables.png)

![Decks](https://raw.githubusercontent.com/tuna-os/gtk-office-suite/main/docs/screenshots/decks.png)

## Why this suite

- **🦀 Pure Rust engines** — each app's document model lives in a
  GTK-free core crate (`letters-core`, `tables-core`, `decks-core`)
  with the UI as a thin shell. The formula engine is
  [IronCalc](https://ironcalc.com); DOCX I/O is
  [rdocx](https://github.com/tensorbee/rdocx).
- **📏 Measured LibreOffice parity, not claimed** — tests prove every
  feature. We test files with headless LibreOffice in CI.
  We maintain 65 oracle tests, LibreOffice corpora, and a CommonMark
  round-trip ratchet at 630/652. See
  [PARITY.md](https://github.com/tuna-os/gtk-office-suite/blob/main/docs/PARITY.md).
- **⌨️ Strong without clutter** — a Ctrl+K command palette lists every
  action with its shortcut in all three apps. Selection shows the format
  controls you need. Status bars are live (word count and style in Letters,
  Sum/Avg/Count in Tables, slide/object readout in Decks).
- **🎨 GNOME native** — libadwaita chrome, adaptive layouts, AT-SPI
  accessible. The smoke-test suite drives the apps through a screen
  reader's eyes on every push.

## Source

[github.com/tuna-os/gtk-office-suite](https://github.com/tuna-os/gtk-office-suite) —
GPL-3.0-or-later. The roadmap lives in
[docs/ROADMAP.md](https://github.com/tuna-os/gtk-office-suite/blob/main/docs/ROADMAP.md).
