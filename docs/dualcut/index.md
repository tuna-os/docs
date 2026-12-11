---
sidebar_position: 1
sidebar_label: "dualcut"
title: "dualcut"
hide_title: true

status: unknown
---

> **Deprecated:** Development has moved to [shrimply](https://github.com/soirihiroka/shrimply), which is the recommended project for new work. We keep this repository for its history and existing releases. Port useful ideas to shrimply, and do not start new feature work in dualcut.

A GNOME video editor with **dual usage**: edit manually (scene timeline +
inspector) or programmatically (live JSON document, TypeScript scripts,
HTTP API for agents) — every surface stays in sync while the app runs.

> Concept and spec by **[KiKaraage](https://github.com/KiKaraage)** (main author).
> Implementation built with Claude Code.

![dualcut editor](https://raw.githubusercontent.com/tuna-os/dualcut/main/docs/screenshot.png)

**[📘 User Guide](https://github.com/tuna-os/dualcut/blob/main/docs/USER_GUIDE.md)** — screenshots captured from the real app. Problems? See [Troubleshooting](https://github.com/tuna-os/dualcut/blob/main/docs/TROUBLESHOOTING.md).

**Install (Flatpak release bundle):**

```sh
# x86_64
curl -LO https://github.com/tuna-os/dualcut/releases/latest/download/dualcut.flatpak && flatpak install --user --reinstall -y dualcut.flatpak
# aarch64
curl -LO https://github.com/tuna-os/dualcut/releases/latest/download/dualcut-aarch64.flatpak && flatpak install --user --reinstall -y dualcut-aarch64.flatpak

flatpak run org.tunaos.dualcut ~/Videos/myproject.json
```

The bundle needs the GNOME runtime from [Flathub](https://flathub.org/setup).
A bundle does not update itself: install the next release the same way.

Dualcut is not on [FlatPark](https://flatpark.org) yet; its listing there is
planned. TunaOS no longer uses its old `tuna-os` Flatpak remote
(`tunaos.org/flatpak`), so this README no longer points at it.

If you installed Dualcut from the old `tuna-os` remote, that install gets no more
updates. Install the release bundle with the commands above.

If you installed Dualcut from the old `tuna-os` remote, that install gets no more
updates. Install the release bundle with the commands above.

## Contribute compute — no code needed

**[Donate time with your AI CLI](https://hub.tunaos.org/#contribute).**

Your machine runs one task at a time using your signed-in AI coding CLI.
The relay alternates between eligible **School** (OS) and **Reef** (apps)
hives after each task. If one hive has no work, the other can continue.

The guide covers prerequisites, verified `just` setup, credentials, provider
costs, and how to stop with Ctrl+C. Your subscription quota or API charges apply.
Never post account credentials or API keys in issues or pull requests.

## How it works

One JSON **project document** is the single source of truth —
**scenes** (sequential narrative spine) + **overlays** (tracks that cross
scene cuts) + **defs** (reusable parameterised templates). Rendering is
GStreamer Editing Services; shapes draw on the GPU via Vello; the UI is
GTK4/libadwaita.

| Surface | What | Sync |
|---|---|---|
| App | scene strip w/ thumbnails, inspector, script tab, preview | writes the document, hot-reloads external edits |
| File | edit the project JSON in any editor/agent | app reloads live (mtime watch) |
| HTTP | `GET/POST /project`, `POST /script` (TypeScript), `/status` on `127.0.0.1:7357` | file-backed, works against the running app |

Agents: point your tool at **[skills/dualcut/SKILL.md](https://github.com/tuna-os/dualcut/blob/main/skills/dualcut/SKILL.md)**
(ships in-repo, versioned with every commit). Deep reference:
[AGENTS.md](https://github.com/tuna-os/dualcut/blob/main/AGENTS.md) · types [engine/schema/dualcut.d.ts](https://github.com/tuna-os/dualcut/blob/main/engine/schema/dualcut.d.ts)
· [JSON Schema](https://github.com/tuna-os/dualcut/blob/main/engine/schema/dualcut.schema.json).

## From source

```sh
cd engine
cargo run --features preview,vector,scripting --bin preview -- examples/demo-project.json
cargo run --bin render -- new myproject.json "My video"   # scaffold
cargo run --bin render -- myproject.json out.mp4          # or out.webm
cargo run --bin serve  -- myproject.json                  # headless agent API
```

Needs GStreamer (+GES), GTK4, libadwaita dev packages; see
[engine/build-aux/org.tunaos.dualcut.json](https://github.com/tuna-os/dualcut/blob/main/engine/build-aux/org.tunaos.dualcut.json)
for the canonical dependency list.

## Features

- Scene-based editing with crossfade transitions and overlay tracks
- Text, video, audio, image clips + GPU vector shapes (rect, circle,
  ellipse, star, polygon, line, arrow)
- Tweened animations (x/y/opacity, easing) compiled to GStreamer control sources
- Reusable parameterised templates (lower third, title card, caption built in)
- Detach audio, undo/redo, multi-select, first-frame thumbnails
- TypeScript scripting in-app and over HTTP (`export function edit(p) {…}`)
- MP4 (H.264/AAC) and WebM (VP8/Vorbis) export
- Releases: every `v*` tag auto-builds the Flatpak (`scripts/release.sh`)

Roadmap and status: [ROADMAP.md](https://github.com/tuna-os/dualcut/blob/main/ROADMAP.md) ·
open work: [issues](https://github.com/tuna-os/dualcut/issues)

## License

GPL-3.0-only — see [LICENSE](https://github.com/tuna-os/dualcut/blob/main/LICENSE).
