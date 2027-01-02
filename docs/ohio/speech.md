---
sidebar_position: 15
title: "Speech synthesis"
---

Ohio speaks through [Spiel](https://project-spiel.org/). `libspiel` finds
speech providers on the session bus, and each provider is a D-Bus service for
one engine. Ohio ships three providers, eSpeak NG, Piper and Kokoro, as system packages
rather than Flatpaks. dbus starts each one the first time a client asks it for
voices.

All three ways of speaking go through Spiel:

| Client | Default | Voice for English |
|---|---|---|
| Spiel clients (the `spiel` command, apps using libspiel) | Spiel | Piper, `en_US-ljspeech-high` |
| Orca | Spiel, with the eSpeak NG provider | eSpeak NG |
| Speech Dispatcher clients (`spd-say`, read-aloud apps) | the `spiel` module (speechd-spiel) | Piper, `en_US-ljspeech-high` |

Orca uses eSpeak NG because a screen reader needs instant key echo at high
rates. On Spiel, key echo starts in about 17.5 ms (median), against 25 ms
through Speech Dispatcher. Piper takes longer to start speaking.

## What ships

All of it is under `elements/tuna/spiel/`, gathered by `spiel.bst`, and Orca
is `elements/tuna/orca.bst`.

| Component | Element | Pin | Licence |
|---|---|---|---|
| libspeechprovider, the provider library and D-Bus interface | `libspeechprovider.bst` | tuna-os fork, `SPEECHPROVIDER_1_0_3+tuna2` | LGPL-2.1-or-later |
| libspiel and the `spiel` command | `libspiel.bst` | tuna-os fork, `SPIEL_1_0_5+tuna2` | LGPL-2.1-or-later |
| eSpeak NG provider (`org.espeak.Speech.Provider`), on the image's espeak-ng 1.52.0 | `speech-provider-espeak.bst` | tuna-os fork, `SPEECH_PROVIDER_ESPEAK_0_1_0+tuna2` | GPL-3.0-or-later |
| libpiper, with its own eSpeak NG data and ONNX Runtime 1.22.0, under `/usr/lib/speech-provider-piper` | `libpiper.bst` | piper1-gpl `v1.9.0`; eSpeak NG 212928b and open_jtalk 4a1ef70 as its CMake pins them; ONNX Runtime from Microsoft's NuGet package (sha256-pinned) | GPL-3.0-or-later; ONNX Runtime MIT (notices installed); open_jtalk Modified BSD |
| Piper provider (`ai.piper.Speech.Provider`) on libpiper | `speech-provider-piper.bst` | tuna-os fork, branch `libpiper` at cac1f3a | GPL-3.0-or-later |
| Kokoro provider (`ai.kokoro.Speech.Provider`), on libpiper's ONNX Runtime and the image's eSpeak NG | `speech-provider-kokoro.bst` | hanthor/speech-provider-kokoro `v0.1.0` | GPL-3.0-or-later |
| Kokoro-82M int8 model and its 41 listed voices (54 in the file) | `kokoro-model-int8.bst` | kokoro-onnx `model-files-v1.0`, sha256-pinned | Apache-2.0 |
| Default English voice `en_US-ljspeech-high` | `piper-voice-en-us-ljspeech-high.bst` | rhasspy/piper-voices at 9642c3d, sha256-pinned | Public domain (see below) |
| Spiel's default English voice | `spiel-defaults.bst` | | |
| Speech Dispatcher's `spiel` module (`sd_spiel`), made the default | `speechd-spiel.bst` | tuna-os/speechd-spiel at 80e559b | GPL-2.0-or-later and BSD-2-Clause |
| Orca's defaults: Spiel, with the eSpeak NG provider | `orca-defaults.bst` | | |
| Orca with its Spiel backend and the Spiel-parity patches from [tuna-os/orca-spiel](https://github.com/tuna-os/orca-spiel) (`patches/orca/`) | `elements/tuna/orca.bst` | Orca `gnome-51` at 33422734 (51.2 and 2 commits) | LGPL-2.1-or-later |

Every source is pinned by a commit or a checksum. The voice is never
downloaded at runtime. Licence texts are in `/usr/share/licenses/`.

The three tuna-os Spiel forks, libspeechprovider, libspiel and
speech-provider-espeak, are pinned together. Each pin is the one `ref:` line
in its element, and source tracking follows each fork's `+tunaN` tags. They
fix lost SSML mark names, keep the audio pipeline ready between utterances
(key echo latency), time events to playback, correct the eSpeak provider's
mark forwarding and MBROLA listing, and fix a provider crash above about 450
words per minute.

### Kokoro voices

Kokoro-82M voices (American and British English, Spanish, French, Hindi,
Italian, Brazilian Portuguese) are listed by Spiel next to the Piper and
eSpeak NG voices, so Read Aloud and the Settings Speech page can pick them. No
client defaults to Kokoro. The model adds about 125 MB to the image (92 MB int8
model, 28 MB voices, 4 MB provider; ONNX Runtime is already there for Piper).
On one core of an AMD Ryzen AI Max+ 395 it speaks the first sentence after about 0.7 s
and holds 410 MB of memory while loaded; the provider starts the model on the
first request and keeps it. Japanese and Mandarin voices are not listed, as
they need Kokoro's own G2P (misaki).

### The default voice and its licence

`en_US-ljspeech-high` is a US English female voice at Piper's highest quality
tier (22.05 kHz). It was trained from scratch on the
[LJ Speech dataset](https://keithito.com/LJ-Speech-Dataset/), which is in the
public domain, so no restricted dataset is anywhere in its training chain.
Many Piper voices are fine-tuned from the lessac voice, whose dataset is
licensed for research only. piper1-gpl's
[voice licensing](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/LICENSING.md)
and [commercial use](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md)
pages explain how to check a voice, and list this one among the voices with a
permissive chain. Its `MODEL_CARD`, the only record of the voice's licence,
is installed beside it in `/usr/share/piper/voices/en_US-ljspeech-high/`.

## Try it

From a terminal in a session:

```sh
spiel --list-providers
spiel --list-voices
spiel "Hello from Ohio"                                    # English: the Piper voice
spiel -p org.espeak.Speech.Provider -v adam "Hello from eSpeak"
spd-say "Hello through Speech Dispatcher"                   # the spiel module
spd-say -o spiel -L                                         # its voices
spd-say -o espeak-ng "The espeak-ng module is still there"
```

To choose Spiel's own defaults (used by Spiel clients and by Speech
Dispatcher's `spiel` module), edit the libspiel keys with `gsettings` or
dconf-editor. eSpeak NG's voices are variants that speak every language it
supports; `spiel --list-voices` shows their identifiers.

```sh
gsettings set org.monotonous.libspiel language-voice-mapping \
  "{'en': ('ai.piper.Speech.Provider', 'en_US-ljspeech-high'), 'de': ('org.espeak.Speech.Provider', 'adam')}"
```

## Orca

Orca speaks through Spiel with the eSpeak NG provider. Ohio sets this in the
dconf system database (`/etc/dconf/db/distro.d/50-ohio-orca-spiel`), keys
`speech-server-factory` and `synthesizer` under
`/org/gnome/orca/default/speech/`. Stock Orca reads only values a user set
and ignores system defaults, so Ohio carries `patches/orca/0013`, which makes
Orca honour defaults from a dconf system database or a schema override.
Anything you choose in Orca's Preferences is stored in your own dconf and
takes precedence.

- **Use a Piper voice in Orca:** open Orca's Preferences (Orca+Space), and on
  the Speech page pick the Piper synthesizer and voice.
- **Switch Orca back to Speech Dispatcher:** in Orca's Preferences, set
  **Speech system** to Speech Dispatcher. Speech Dispatcher's own default is
  the `spiel` module, so to get its espeak-ng module also pick the espeak-ng
  synthesizer there. For one session only:

  ```sh
  orca --replace --speech-system=speechdispatcherfactory
  ```

## Adding voices

The Piper provider reads voices from these directories, in order:

1. `$PIPER_VOICES_PATH` (colon-separated), if set.
2. `/usr/share/piper/voices` (the image's voices, read-only).
3. `piper/voices` under `$XDG_DATA_HOME` (`~/.local/share/piper/voices`) and
   under each directory in `$XDG_DATA_DIRS`.

Each voice is a directory holding the `.onnx` model and its `.onnx.json`
config. For example, to add the German `thorsten` voice for yourself:

```sh
v=de_DE-thorsten-medium
mkdir -p ~/.local/share/piper/voices/$v
cd ~/.local/share/piper/voices/$v
base=https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/medium
curl -LO $base/$v.onnx -LO $base/$v.onnx.json -LO $base/MODEL_CARD
```

The provider reads voices when it starts: run
`pkill -f speech-provider-piper`, then `spiel --list-voices`. Use Piper's
regular voices; its streaming ("RT") voices are not supported.

Before you add a voice, read its `MODEL_CARD` on
[Hugging Face](https://huggingface.co/rhasspy/piper-voices) and follow its
training chain as piper1-gpl's licensing page describes. Many voices are not
licensed for commercial use.

To ship another voice in the image, add an element like
`piper-voice-en-us-ljspeech-high.bst`: three pinned `remote` sources (the
`.onnx`, the `.onnx.json` and the `MODEL_CARD`) from one piper-voices
revision, installed to `%{datadir}/piper/voices/<voice>/`.

## Maintenance

- `scripts/update_sources.py` tracks the forks' `+tunaN` tags, libpiper's
  releases, the Piper provider's `libpiper` branch, speechd-spiel's `main`
  and Orca's `gnome-51` branch. Cargo crates are re-tracked from `Cargo.lock`.
  A libpiper bump needs a check that the eSpeak NG and open_jtalk commits and
  the ONNX Runtime package in `libpiper.bst` still match its
  `libpiper/CMakeLists.txt`. The voice is pinned on purpose: a new revision
  changes what users hear, and its licence chain must be checked again.
- `elements/tuna/orca.bst` overrides gnome-build-meta's `core/orca.bst` with
  Orca's `gnome-51` branch and `patches/orca/`: 0001 to 0012 are a copy of
  tuna-os/orca-spiel's `patches/gnome-51/`, and 0013 (administrator
  defaults) is Ohio's own. The patches need the git tree, not the release
  tarball. Source tracking fails if a patch stops applying. When
  gnome-build-meta moves to a new GNOME series, move the element's `track`
  and take the matching series from orca-spiel.
- libspiel must stay at 1.0.2 or later, the first release that passes the
  utterance language to providers.
- Speech Dispatcher 0.12 reads only `speechd.conf`, so `speechd-spiel.bst`
  sets its `DefaultModule` line at image assembly.

## How CI proves it

The plain-install e2e ([test-plain-install](https://github.com/tuna-os/ohio/blob/testing/.github/workflows/test-plain-install.yml),
step "Speech proof") runs `scripts/spiel-tts-proof.sh` on the installed
system, in the logged-in Tuna session. The installed VM has a sound card with
a null backend, so the session has a real sink.

1. `scripts/spiel-proof.py` requires voices from both providers, requires
   Spiel to choose `en_US-ljspeech-high` for an English utterance, speaks it
   and fails on silence. The audio is in the `plain-e2e-speech-*` artifact as
   `spiel-piper.wav`.
2. `scripts/orca-spiel-proof.py` drives the installed Orca's Spiel backend
   with Ohio's defaults. A key echo must be spoken by the eSpeak NG provider
   and be audible, and a Say All must report word progress from named SSML
   marks and complete. Then Orca itself starts with no options, and its
   debug log must show the Spiel speech system and the eSpeak NG provider,
   with no errors.
3. Speech Dispatcher's default module must be `spiel`, `spd-say -o spiel -L`
   must list Piper voices, and `spd-say -w` must be audible on the default
   sink (`spd-say.wav` in the artifact).

Locally, after `just plain-test-qemu ohio` with `DESKTOP_PROOF=1`, run
`just plain-speech-proof ohio`.
