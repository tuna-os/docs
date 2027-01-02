---
sidebar_position: 23
title: "Dictation"
---

Dictation types what you say into any text field. [Hex](https://anoma.ly/hex/)
records and recognises the speech on this computer; Tuna's IBus input method
types it, so it works wherever typing does
([#3757](https://github.com/tuna-os/tuna-desktop/issues/3757),
[#1915](https://github.com/tuna-os/tuna-desktop/issues/1915)).

It is off by default. Turn on `org.tuna.dictation enabled` (Settings, or
`gsettings set org.tuna.dictation enabled true`) and F9 dictates, as on a Mac.
An image can turn it on for everyone with a schema override or dconf default.

## What it needs

Hex: the FlatPark Flatpak `io.github.anomalyco.Hex`, or a `hex` on `PATH`,
which is used first.

```sh
flatpak remote-add --if-not-exists flatpark https://dl.flatpark.org/flatpark.flatpakrepo
flatpak install flatpark io.github.anomalyco.Hex
```

Nothing else needs setting up. When dictation is on, Runa runs
`tuna-dictation-engine --prepare` at the start of the session and when the
setting is turned on: it starts Hex without a window and downloads Hex's
speech model (several hundred MB, once), trying again while the Flatpak is
still being installed or the network is down. A key press before that is done
says what is missing, such as how to get Hex, and records nothing. While Hex
is still enabling, dictation waits for it, and Esc ends that wait without
recording. If listening is turned off in Hex, or it could not start listening
or finds no microphone, dictation says so.

No Hex command is waited on for ever: one that does not answer is killed after
30 seconds, or 120 for the transcript, and dictation reports it.

No permission dialog appears: Tuna never asks Hex to paste, so Hex needs no
RemoteDesktop or global shortcut portal.

## Using it

| Key or menu item | What it does |
|---|---|
| F9 | Start listening. The field shows "Starting…", then "Listening…". Speak then. |
| F9 again | Stop listening. The field shows "Transcribing…", then the text. |
| Esc, while busy | Cancel. Nothing is typed. |
| Input source menu → Start dictation | In Runa, start listening once the menu is closed. |

Runa takes the **dictate** key (`org.tuna.shell.keybindings dictate`, F9 and
XF86Dictate by default; Settings > Keyboard > Shortcuts) only while `enabled`
is on, and does nothing without a focused text field. Every other key,
including a modified F9, goes to the application.

Moving focus, switching input source or opening a top bar menu cancels, so
text is never typed somewhere you did not start it. A recording stops after
five minutes. Errors appear on the shell's OSD, in the input method's
auxiliary text and in the journal.

With event sounds on, the sound theme plays `message-new-instant` as
"Listening…" appears. Hex plays its own sounds as you stop (its
`sound_effects` setting).

**F9 conflicts.** The grab takes plain F9 from every application. Files,
Calendar, Disks, Image Viewer, Text Editor, Papers and File Roller bind it;
change the dictation key if you use those.

## Language and model

They are Hex's: open Hex, or run `flatpak run io.github.anomalyco.Hex model
list`. Hex's own shortcuts, History and settings stay as Hex has them.

## How it works

With `enabled` on, the dictate key runs `tuna-dictation-engine --toggle`. If a
field has focus it makes `tuna-dictation` IBus's global engine and calls
`org.tuna.Dictation.Toggle` on it; the engine gives the earlier input source
back when it is done. You can also add **Dictation (Tuna)** as an input source
and switch to it.

The engine (`crates/dictation`) drives Hex's command line, one command at a
time:

| Step | Command |
|---|---|
| F9 | `hex status --json` until Hex is ready to record, then `hex dictation start` |
| F9 again | `hex dictation stop --print`: answers with the text, pastes nothing |
| Cancel | `hex dictation cancel` |
| Prepare | `hex app --hidden`, `hex model install`, then `hex status --json` until it is ready |

With the Flatpak, `hex` is `flatpak run io.github.anomalyco.Hex`.

## Tests

- `cargo test -p tuna-dictation`: the state machine, the key mapping, the
  properties' wire round trip, and the Hex commands against the stand-in `hex`:
  a first run, a failed download, a Hex still enabling, a cancelled start,
  listening turned off, no microphone and a hung command.
- [`scripts/tuna-dictation-proof`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/tuna-dictation-proof): a private
  ibus-daemon with the built engine and a stand-in `hex`
  ([`scripts/lib/tuna-dictation-hex`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/lib/tuna-dictation-hex)).
- [`runa/dictation`](https://github.com/tuna-os/tuna-desktop/blob/main/runa/dictation): the same in a session of Runa.

Neither uses a microphone or a real Hex.
