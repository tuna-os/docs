---
sidebar_position: 7
title: "Support matrix for newcomers"
---

This page says which paths are proven safe for a newcomer.
[ADR 0003](https://github.com/tuna-os/escape-hatch/blob/main/docs/adr/0003-golden-path.md) defines the paths and the gate. **No path has
passed.** The apps offer more than this page lists; all of it is "Not tested"
for newcomers.

Featured desktop ID: `bonito-gnome`

| Path ID | Path | Status | Date | Machine | Starting OS | Go-back result | Evidence |
|---|---|---|---|---|---|---|---|
| windows-keep | Windows, switch and keep | Not tested | | | | | |
| linux-keep-package | Linux, switch and keep (package host) | Not tested | | | | | |
| linux-keep-bootc | Linux, switch and keep (bootc host) | Not tested | | | | | |
| macos-usb | Install from a USB stick made on macOS | Not tested | | | | | |

To mark a path "Passed", fill in every column. Start the go-back result with
"Passed", and link the record with every gate step in "Evidence". Then run
`just check` in `catalog/`.

Related: epic [#1138](https://github.com/tuna-os/escape-hatch/issues/1138) and
the picker data in
[tuna-os/bootables#148](https://github.com/tuna-os/bootables/issues/148).
