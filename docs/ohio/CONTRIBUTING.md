---
sidebar_position: 2
title: "Contributing"
---

Thanks for helping out!

## ⚠️ Ohio uses BuildStream 2 — not Containerfiles

Ohio is built with **[BuildStream 2](https://buildstream.build/)** (BST), not a Containerfile or DNF/RPM like mainline Bluefin. Ohio is forked from Project Bluefin's [Dakota](https://github.com/projectbluefin/dakota), which uses the same BuildStream build — if you're here to change Dakota itself, that repository is the place. Ohio's own changes (Tuna Desktop in place of GNOME Shell, TunaOS branding, and its elements under `elements/tuna/`) live here.

If you're here to package new software for the BST-based image, read [`AGENTS.md`](https://github.com/tuna-os/ohio/blob/testing/AGENTS.md) first — all build instructions, BST workflow, PR checklist, branch conventions, and mandatory gates live there. The README also references AGENTS.md.

## Prerequisites

- `podman` — required for BST sandbox execution
- `just` — `brew install just` or your OS package manager

BST itself runs inside the pinned `bst2` container — use `just bst ...` rather than installing `bst` directly.

## Pull requests

- Open PRs against the `testing` branch
- Run `just validate && just lint` before opening a PR
- Follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages

## Where things live

```
project.conf          # BST project configuration
elements/             # BST element files (.bst) — one per package
patches/              # Patches applied to junction elements via patch_queue
files/                # Static files installed by elements
```

Full build reference and BST workflow: [`AGENTS.md`](https://github.com/tuna-os/ohio/blob/testing/AGENTS.md)
