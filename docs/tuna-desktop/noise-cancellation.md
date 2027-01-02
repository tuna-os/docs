---
sidebar_position: 46
title: "Noise cancellation for microphones"
---

Settings > Sound > Input has a **Noise Cancellation** switch for the microphone
in use. It is off by default and remembered for each microphone. While it is on,
every app that records from that microphone gets its sound with the background
noise removed, dictation included.

## How it works

- The choice is `noise-cancelled-inputs` in `org.tuna.shell.audio-devices`: the
  PipeWire `node.name`s of microphones.
- For each chosen microphone that is connected, Runa runs a PipeWire
  filter-chain with the LADSPA plugin of
  [`crates/mic-dsp`](https://github.com/tuna-os/tuna-desktop/blob/main/crates/mic-dsp/src/lib.rs). The configuration comes from
  [`mic_tuning.rs`](https://github.com/tuna-os/tuna-desktop/blob/main/runa/src/mic_tuning.rs).
- The filter is a WirePlumber
  [smart filter](https://pipewire.pages.freedesktop.org/wireplumber/policies/smart_filters.html),
  which needs WirePlumber 0.5: apps still see and choose the real microphone,
  and WirePlumber links the filter in between. Volume and mute stay the
  microphone's own.
- It uses no CPU until an app records.
- When the filter stops, apps hear the microphone as it is.

A microphone that is itself made by a PipeWire module, such as a loopback, gets
no filter: WirePlumber left it out in our test.

## The models

| | DPDFNet2, 48 kHz | RNNoise |
|---|---|---|
| Used on | x86-64 with AVX2 and FMA | everything else, and when the model file is missing |
| CPU, one core at 2.6 GHz | 0.87 ms for each 10 ms (9 %) | 0.07 ms (1 %) |
| Added delay | 60 ms | 20 ms |
| Level in pauses: fan, café, keyboard | -70, -50, -75 dB | -52, -33, -41 dB |
| The same pauses before | -23, -26, -31 dB | |
| Licence | Apache-2.0, code and weights | BSD-3-Clause |

Measured on 2027-01-01 on an Intel Xeon with `cargo run --release -p
tuna-mic-dsp --example clean`, on HushMic's three public test recordings. Speech
came out within 2 dB of its level. PipeWire's own buffers add to the delay. This
says how much noise is gone, not how natural the voice sounds.

[DPDFNet](https://github.com/ceva-ip/DPDFNet) (Ceva, 2025) was chosen over:

- FastEnhancer, similar in cost: its author says some of its training data is
  under non-commercial licences, and what that means for the weights is unclear.
- GigaEdge Enhance (MIT), lighter: it scored below DPDFNet2 in
  [its own paper](https://arxiv.org/abs/2611.13243).
- DeepFilterNet 3 and RNNoise: both scored lower in
  [HushMic's comparison](https://github.com/Fovty/HushMic/blob/main/docs/comparison.md),
  which is three recordings of one voice.
- Inworld's Voice Isolator: about 58 million parameters, where DPDFNet2 has 2.6.

Its C runtime is in `third-party/dpdfnet`. The 10 MB of weights are not in this
repository: `scripts/tuna-mic-model` downloads them at a fixed commit, checks
them and puts them beside the plugin.

## Checking it

```sh
TUNA_MIC_MODEL=FOLDER/dpdfnet2_48khz_hr.f32 cargo test --release -p tuna-mic-dsp
runa/microphones target/debug runa/target/debug/runa-tuna
```

`runa/microphones` needs `libtuna_mic_dsp.so` (from a release build) and the
model (`scripts/tuna-mic-model runa/target/debug`) beside `runa-tuna`. It records
from two made-up microphones in a headless session, one of them chosen, and
measures both. To see whether a filter is in use, record something and run
`pw-link -l | grep tuna.microphone`.
