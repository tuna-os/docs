---
sidebar_position: 1
sidebar_label: "speechd-spiel"
title: "speechd-spiel"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/speechd-spiel
---

A [Speech Dispatcher](https://github.com/brailcom/speechd) output module,
`sd_spiel`, that speaks through [Spiel](https://github.com/project-spiel)
(libspiel). Every Spiel speech provider on the session bus (eSpeak NG,
Piper, ...) becomes voices of the `spiel` module, so every Speech Dispatcher
client (Firefox's Web Speech, `spd-say`, apps using speechd) gets the same
voices as Orca's Spiel backend.

```sh
spd-say -o spiel -L                      # list the Spiel voices
spd-say -o spiel "Hello from Spiel"
spd-say -o spiel -y "Piper: lessac (medium)" "Hello"
```

## Building

Dependencies: libspiel ≥ 1.0.4 (`spiel-1.0`), GLib/GIO ≥ 2.76, GStreamer and
gstreamer-app 1.x, and speech-dispatcher's development headers
(`speech-dispatcher.pc`, from libspeechd-dev/speech-dispatcher-devel; only
`speechd_types.h` and `spd_audio_plugin.h` are used). At run time:
gst-plugins-base (`audioconvert`, `rawaudioparse`, `volume`, `appsink`) and
gst-plugins-good, because libspiel will not create a speaker without
`autoaudiosink`, even though this module replaces it.

```sh
meson setup build --prefix=/usr --sysconfdir=/etc
meson compile -C build
meson test -C build
meson install -C build
```

This installs `sd_spiel` into speech-dispatcher's module directory
(`modulebindir` from `speech-dispatcher.pc`, e.g.
`/usr/libexec/speech-dispatcher-modules`; override with `-Dmodulebindir=`)
and `spiel.conf` into `/etc/speech-dispatcher/modules/` (override with
`-Dmoduleconfdir=`). speech-dispatcher finds the module by itself unless
`speechd.conf` lists modules with `AddModule`; then add

```
AddModule "spiel" "sd_spiel" "spiel.conf"
```

and, to make it the default, `DefaultModule spiel`. Options are documented
in [`data/spiel.conf`](https://github.com/tuna-os/speechd-spiel/blob/main/data/spiel.conf).

## Tests

- `segment` (unit): SSML splitting at marks, entity decoding, parameter
  scaling.
- `speechd` (integration, `tests/run-speechd.sh`): starts a private session
  bus and a private `speech-dispatcher` with `sd_spiel`, its ALSA output sent
  to a file (ALSA `file` plugin over `null`), and checks that
  `spd-say -o spiel -L` lists voices and `spd-say -o spiel -w` produces
  non-silent audio. Then, through the Python client: begin/end events, index
  marks in order, stop (CANCEL, no audio after it), speaking right after a
  stop, rate, pitch, volume, characters and keys, and explicit voice
  selection. It needs `speech-dispatcher`, `spd-say`, `gdbus`, `python3` with
  the `speechd` module, and the eSpeak provider
  (`org.espeak.Speech.Provider`) installed on the session bus; it is skipped
  otherwise. `SPIEL_TEST_PROVIDER=ai.piper.Speech.Provider
  SPIEL_TEST_VOICE_PREFIX="Piper: "` runs it against another provider.

## Voices and parameters

- **Listing**: each Spiel voice is listed as `<provider>: <voice>` (for
  example `eSpeak NG: Adam`, `Piper: lessac (medium)`), once per language it
  speaks. Voices that speak more than `SpielMaxLanguagesPerVoice` languages
  (eSpeak NG's variants speak about 130) are listed once: under the
  language a client asks for (`LIST VOICES <lang>`) if they speak it,
  otherwise as `mul`.
- **Choosing**: `synthesis_voice` selects a listed voice by name. Otherwise
  the voice comes from the language: first libspiel's own settings
  (`org.monotonous.libspiel` `language-voice-mapping`, then
  `default-voice`, the same settings Orca's Spiel backend uses), then a voice
  for the exact language, then for the same primary language (`en` matches
  `en-GB`), preferring voices made for few languages. The language is passed
  to the provider with the utterance.
- **Rate, pitch, volume**: speechd's −100..100 scale maps linearly on each
  side of 0 to a Spiel rate factor `SpielMinRate`..1..`SpielMaxRate`
  (default 0.47..2.5), a Spiel pitch `SpielMinPitch`..1..`SpielMaxPitch`
  (0.5..1.5) and a volume 0..1 (speechd's usual 100 is full volume).
- `spelling_mode` speaks text as characters; `CHAR` uses
  `say-as interpret-as="characters"` when the voice supports it; `KEY` names
  are spoken with `_` and `-` as spaces; sound icons are handed to the
  server. Punctuation and capital-letter handling are left to the server.
  speechd voice types (`male1`...) have no Spiel equivalent and are ignored.

## Design

**Language: C, on speechd's module helper.** The module is a small C
program built on speech-dispatcher's BSD-licensed module helper
(`libspeechd_module`: `module_main.c`, `module_process.c`,
`module_readline.c`), vendored in `src/vendor/speechd` because Debian and
Ubuntu do not ship it and its installed header is not self-contained (see
`src/vendor/speechd/SOURCE` for the two small changes). Why C rather than a
Python module (`speechd_python_modules`):

- *Latency*: a C module has no interpreter start-up, no GIL between the
  protocol, the GLib main loop and GStreamer's streaming thread, and pushes
  audio to the server straight from the streaming thread. speech-dispatcher
  starts the module once, but every key press goes through it.
- *Fewer moving parts*: libspiel and speechd are both C/GLib; the module
  needs no PyGObject, no Python bindings of libspiel or GStreamer, and
  `speechd_python_modules` is not packaged by every distribution.
- *Maintainability and upstreaming*: it follows the structure of
  speechd's own modules (`skeleton0_espeak-ng-async-server.c`) and uses the
  module API speechd maintainers support, so it can move into
  brailcom/speechd (`src/modules/spiel.c`) almost unchanged. It is about 900
  lines plus a 400-line SSML helper.

**Audio through the server.** libspiel's audio sink is replaced by an
appsink; every buffer is sent to speech-dispatcher as a `705 AUDIO` frame
from GStreamer's streaming thread, unsynchronised, so the server always has
audio queued and plays it with the user's speechd audio settings, like
speechd's built-in modules. The server synchronises index marks with
playback and implements pause at the last mark.

**Index marks.** If the voice reports SSML marks itself
(`EVENTS_SSML_MARK`, e.g. the libpiper Piper provider), the SSML message is
one utterance and its marks are taken from the stream on the streaming
thread (GstBus sync messages), in order with the audio. Otherwise (e.g. the
eSpeak provider) the message is split at its marks, keeping the other SSML
elements balanced, the pieces are spoken one after the other, and each mark
is reported once all audio before it has been sent. Since audio is sent
faster than real time, the server is still playing when the next piece
starts. Range and word events are not used: speechd has no use for them.

**Stop and pause** cancel the Spiel speaker (which closes the provider's
pipe) and report `703 STOP`/`704 PAUSE`; the streaming thread has stopped
before that, so no audio follows. In the integration test, `stop()` to the
client's CANCEL event takes 7–14 ms with the eSpeak provider and 7–50 ms with Piper (libspiel waits for the provider's next write), and speaking right after a stop reaches
BEGIN in 1–2 ms.

**Threads.** `module_loop()` runs a GLib main loop that feeds stdin to
`module_process()`; libspiel's signals arrive on the same thread.
`module_speak()` runs with the protocol's stdout lock held, so it only
prepares the job; the job starts from the main loop.

## Known issues elsewhere

- Spiel's eSpeak provider (2025-01) crashes above 450 words per minute
  (panic in its synth callback, aborting the process), hence the default
  `SpielMaxRate 2.5`. It can also hang at start-up (an async-io deadlock in
  its voices watcher) and, through libespeak-ng's pcaudiolib, stalls ~30 s at
  start-up when PulseAudio is unreachable; the test works around both.
- libspiel emits `mark-reached` with a NULL name (it reads `name`, the
  source posts `mark_name`); this module reads the bus message directly.
- libspiel does not expose its voice choice for an utterance, so
  `choose_voice()` mirrors it.

## Licence

GPL-2.0-or-later (`COPYING`), like speech-dispatcher's modules. The vendored
module helper in `src/vendor/speechd` is BSD-2-Clause (see the file
headers).
