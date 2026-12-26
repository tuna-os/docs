---
sidebar_position: 22
title: "Dictation"
---

Dictation types what you say into any text field, through the same IBus
input-method path every other input source uses
([#1915](https://github.com/tuna-os/tuna-desktop/issues/1915), epic
[#1916](https://github.com/tuna-os/tuna-desktop/issues/1916)). It is local
first. Recordings go to a speech-to-text server on this computer, and
nothing is sent anywhere else unless you turn that on yourself.

Dictation is off by default. It runs only while you have added the
**Dictation (Tuna)** input source and switched to it.

## Turning it on

1. Run a local OpenAI-compatible transcription server (see
   [Servers](#servers)). The default endpoint is
   `http://127.0.0.1:8000/v1`.
2. In Settings → Keyboard → Input Sources, choose **Add Input Source…**,
   then **Other** → **Dictation (Tuna)**. From a terminal:

   ```sh
   gsettings set org.gnome.desktop.input-sources sources \
     "$(gsettings get org.gnome.desktop.input-sources sources | sed "s/]$/, ('ibus', 'tuna-dictation')]/")"
   ```

3. Switch to it with Super+Space or the input source indicator in the top
   bar. The indicator shows `dic`.

## Using it

While Dictation (Tuna) is the current input source:

| Key or menu item | What it does |
|---|---|
| F9 | Start listening. The field shows the preedit "Listening…". |
| F9 again | Stop listening and transcribe ("Transcribing…"). The text is typed at the cursor when the server answers. |
| Esc, while listening or transcribing | Cancel. The recording is discarded and nothing is typed. |
| Input source menu → Start/Stop dictation, Cancel dictation | The same, with the mouse. |

Every other key, including Ctrl+F9 and other modified F9 presses, goes to
the application as usual. The engine has no keyboard layout of its own: it
types with the first one in your input sources.

Moving focus to another field or window, or switching input source, cancels
dictation, so text is never typed somewhere you did not start it. A
recording stops and is transcribed after five minutes. If something goes
wrong (no server, endpoint refused, recorder failed), the reason appears in
the input method's auxiliary text and in the journal.

**Why F9 and not a global shortcut.** An IBus engine sees keys only while
it is the current input source and a text field has focus. A desktop-wide
hold-to-talk chord such as Super+Ctrl+D would need the shell's keybinding
layer, not an engine. F9 is a key few text applications bind; the property
menu items work without the keyboard. The key is not configurable yet.

## Settings

Schema `org.tuna.dictation`
([`share/glib-2.0/schemas/org.tuna.dictation.gschema.xml`](https://github.com/tuna-os/tuna-desktop/blob/main/share/glib-2.0/schemas/org.tuna.dictation.gschema.xml)).
Settings are read each time dictation starts; no restart is needed.

| Key | Default | Meaning |
|---|---|---|
| `endpoint` | `'http://127.0.0.1:8000/v1'` | The server's OpenAI-compatible base URL. Audio is posted to `<endpoint>/audio/transcriptions`. |
| `model` | `'whisper-1'` | The model name sent with each recording, as the server names it. |
| `language` | `''` | ISO-639-1 code (`en`, `de`, …); empty lets the server detect it. |
| `allow-remote` | `false` | **Allow sending audio off this computer.** |

```sh
gsettings set org.tuna.dictation endpoint 'http://127.0.0.1:8000/api/v1'
gsettings set org.tuna.dictation model 'Whisper-Base'
```

### Local only, unless you say otherwise

With `allow-remote` off, the engine refuses any endpoint whose host is not
this computer. That means `localhost`, `*.localhost`, `127.0.0.0/8` and
`::1`. It refuses before anything is recorded. It does not follow
redirects, and it ignores proxy variables for loopback endpoints, so a
local server cannot pass audio elsewhere. Only `http` and `https` are
accepted, and URLs with credentials are refused. `crates/dictation/src/endpoint.rs`
enforces this, and its tests and the proof's G-DICTATION-REMOTE gate check
it.

Turning on `allow-remote` sends recordings of your voice to whatever server
`endpoint` names. Servers that need an API key are not supported yet.

## Servers

Any server with OpenAI's `POST /v1/audio/transcriptions` (multipart `file`,
`model`, `response_format=json`, answering `{"text": …}`) works:

| Server | Endpoint | Model |
|---|---|---|
| [Lemonade](https://lemonade-server.ai) | `http://127.0.0.1:8000/api/v1` | a Whisper model it serves, e.g. `Whisper-Base` |
| [speaches](https://speaches.ai) | `http://127.0.0.1:8000/v1` | e.g. `Systran/faster-whisper-small` |
| whisper.cpp `whisper-server` | start it with `--inference-path /v1/audio/transcriptions`, then `http://127.0.0.1:8080/v1` | ignored |

## How it works

`tuna-dictation-engine` (`crates/dictation`) is an ordinary IBus engine
process. The component file
[`share/ibus/component/tuna-dictation.xml`](https://github.com/tuna-os/tuna-desktop/blob/main/share/ibus/component/tuna-dictation.xml)
is installed in `/usr/share/ibus/component/`, so ibus-daemon lists the
engine. The daemon starts `/usr/libexec/tuna-dictation-engine --ibus` only
when the input source is selected. The engine owns
`org.freedesktop.IBus.TunaDictation` on IBus's bus and exports
`org.freedesktop.IBus.Factory` and `org.freedesktop.IBus.Engine`, as
libibus engines do. Tuna's IBus bridge and panel need no changes.

- **Recording.** `pw-record --format s16 --rate 16000 --channels 1` writes
  to a private (0600) temporary WAV in `$XDG_RUNTIME_DIR`. Stopping sends it
  SIGINT, so it completes the file. The file is deleted after the request,
  or at once on cancel. Running it as a child keeps PipeWire's libraries
  out of the engine.
- **Request.** The upload runs on GIO's blocking thread pool, never on the
  engine's main loop, with a 120-second timeout.
- **States.** idle → recording → transcribing → commit or error.
  Focus-out, Esc and disable cancel. Each recording is a numbered session,
  and an answer that arrives after a cancel is dropped
  (`crates/dictation/src/state.rs`).
- **Panel.** IBus properties carry the state: `InputMode` (symbol
  `dic`/`●`/`…`) plus the Start/Stop and Cancel items, which the GTK
  shell's IBus menu shows.

## Tests

- `cargo test -p tuna-dictation` covers the endpoint locality guard,
  multipart request building, response parsing, the state machine, the key
  mapping and the properties' wire round trip.
- [`scripts/tuna-dictation-proof`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/tuna-dictation-proof) runs a
  real private ibus-daemon with the built engine, a stub `pw-record` and a
  stub server on 127.0.0.1, and drives a libibus input context. Its gates
  are G-DICTATION-LISTED, -KEYS, -COMMIT, -CANCEL and -REMOTE.

The proof never touches a microphone or a real PipeWire capture, and it
does not run a real speech model. Check those by hand on a session with a
microphone.
