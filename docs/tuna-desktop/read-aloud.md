---
sidebar_position: 56
title: "Read Aloud"
---

Speech for people who do not run a full screen reader, like macOS Spoken
Content or Narrator's lighter modes. Orca stays the screen reader; Read
Aloud speaks only when asked, and does nothing while Orca runs.

| Chord | Does |
|---|---|
| Super+Alt+V (`org.tuna.shell.keybindings speak-selection`) | Speak the selection; press again to stop |
| Super+Alt+W (`read-window`) | Read the active window's text; press again to stop |

Super+Alt+S stays Orca's. Both chords are in Settings > Keyboard and the
Super+? list; the top-bar accessibility menu has a Read Aloud row (the
`shortcuts-enabled` switch), and overview search finds "Speak Selection",
"Read Aloud" and "Text to Speech".

## Parts

`tuna-read-aloud` (`crates/read-aloud`) is a session service on the bus name
`org.tuna.ReadAloud`, started by D-Bus activation on the first call
(`share/dbus-1/services/org.tuna.ReadAloud.service`). The two shells only send
it commands (`Do(command)`, `Speak(text)`), and a settings app may ask
it for the voices (`ListVoices`, below); the same code serves the GTK
shell and Runa. It has no network access
(`share/systemd/user/tuna-read-aloud.service`, `PrivateNetwork=yes`).

- Text: the selected text of an accessible (AT-SPI `Text`), the active
  window's first, else the whole text of the focused accessible. Wayland gives
  the primary selection only to the focused client, so it is not read. Reading a window walks the
  active window's accessibles, bounded at 3000 nodes and 2.5 s, off the main loop.
- Speech: libspiel's `spiel` tool, one process per sentence (stop kills it,
  pause stops it), so the service links no C library. With no Spiel voice
  installed it speaks nothing, logs a message and quits after 5 s. Each sentence is one utterance, so
  skip, pause and the controller work on sentence boundaries.
- Voice: `provider` and `voice` when set, else the voice Settings >
  Accessibility > Speech chose for every Spiel client (`org.monotonous.libspiel
  default-voice`), else Piper's `en_US-ljspeech-high`, else any Piper voice,
  else eSpeak NG.
- Controller: the service announces each reading with the `Changed(state,
  sentence, show_sentence)` signal, and each shell draws an OSD-styled pill at
  the bottom of the screen with slower, pause, skip sentence, faster and stop
  buttons; Escape stops. Only the shell may place surfaces above the windows.
- Orca: no speech while `org.gnome.desktop.a11y.applications
  screen-reader-enabled` is on or a process named `orca` runs.

## Voice list: `ListVoices`

`ListVoices() → a(sss)` on `/org/tuna/ReadAloud`, interface
`org.tuna.ReadAloud`, is read-only and returns each installed Spiel voice as
(provider, identifier, display name). Provider and identifier are the values
the `org.tuna.speech` `provider` and `voice` keys take. With no voice installed
(or no `spiel` tool) the reply is an empty array, not an error. The list is
read when the service starts: a voice installed while it runs appears after a
restart (with no voices it quits after 5 s, so the next call reads it again).

## Settings: `org.tuna.speech`

Ohio's Settings > Accessibility > Speech page (ohio#448) sets the voice of
every Spiel client, Read Aloud included, through libspiel's `default-voice`.
The keys below are Read Aloud's own, and their names are stable: `voice` and
`provider` override that voice for Read Aloud only.

| Key | Type, default | Meaning |
|---|---|---|
| `provider` | s, `''` | Provider to prefer, matched against its bus name (`piper`, `espeak`) |
| `voice` | s, `''` | Spiel voice identifier, for example `en_US-ljspeech-high` |
| `rate` | d 0.1 to 10.0, 1.0 | Speed, Spiel's range: the Speech page maps its slider as Orca does (middle 1.0, right end 10.0) |
| `pitch` | d 0.5 to 2.0, 1.0 | Pitch |
| `highlight-words` | b, true | Show the sentence being read in the controller (per-word marks need Spiel range events, not wired yet) |
| `shortcuts-enabled` | b, true | The two chords speak |
| `read-notifications` | b, false | Speak each notification as it arrives |
| `read-clipboard` | b, false | Reserved for reading a clipboard history entry; not wired yet |
| `quick-settings-toggle` | b, false | Show the Read Aloud tile in Quick Settings |

## Limits

- Speaking what is under the pointer is not built: the compositor has no
  pointer-position request for clients.
- Apps without AT-SPI text (some Electron and Java apps) have nothing to read.
- No Spiel in the build container: the nested proof records utterances
  (`TUNA_READ_ALOUD_RECORD=<file>`) instead of playing them.
