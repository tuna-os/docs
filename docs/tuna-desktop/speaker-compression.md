---
sidebar_position: 70
title: "Louder built-in speakers"
---

Small laptop speakers are quiet, and turning them up past 100% clips. With
**Settings → Sound → Louder Built-In Speakers** on, sound on its way to them
goes through a compressor: quiet sound gets up to 9 dB louder, loud sound
hardly changes, and nothing is cut off. It is off by default.

```sh
gsettings set org.tuna.shell.audio-devices compress-built-in-speakers true
```

It works together with [over-amplification](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-SN-01.md): what the
volume adds past 100% comes after the compressor, which leaves that much more
room, so amplified sound doesn't clip either.

## Which speakers

Only the default output, and only when all of this is true
(`runa/src/speaker_tuning.rs`):

- the port in use is a speaker (`port.type` in PipeWire's route) on a card
  that isn't USB or Bluetooth. Speakers and headphones often share a device;
  plugging headphones in switches the port, and the compressor stops;
- it has two channels. The plugin has two, and would lose what a laptop with
  four plays;
- nothing else tunes it. That is a filter that plays to the speakers (such as
  a laptop maker's profile, or asahi-audio on a Mac), another smart filter for
  them, or EasyEffects. The switch then does nothing.

HDMI, headphones, line out, USB and Bluetooth outputs are never changed.
A sound card whose driver doesn't say which port is a speaker isn't either.

## What it does to the sound

`crates/speaker-dsp` is a LADSPA plugin without dependencies. In order:

| Part | What it does |
|---|---|
| Low cut | Turns down what is below 120 Hz. Small speakers can't play it, and it moves them the most |
| Compressor | 9 dB more at −30 dB (RMS, below full scale) and less, then ever less up to full scale. Nothing for hiss below −75 dB. Both channels get the same gain |
| Guard | Keeps the level that lasts (2 s) 5 dB below the ceiling, as loud pop music is without any of this. Speakers overheat from lasting power, not from peaks |
| Limiter | No sample passes the ceiling, 1 dB below full scale. It looks 3 ms ahead and turns down instead of cutting off |

When the volume is above 100%, the ceiling is lowered by the same factor. So
the guard holds for amplified sound too: over-amplification makes quiet sound
louder still, but never drives the speakers harder than loud music at 100%.

These numbers are measured by `crates/speaker-dsp/tests/sound.rs`. They were
chosen without listening to real speakers.

## How it runs

Runa follows PipeWire's graph already. When there are speakers to compress it
starts `pipewire -c` with one filter-chain (`runa/src/audio_filter.rs`), and it
stops it when there aren't. The filter is a WirePlumber
[smart filter](https://pipewire.pages.freedesktop.org/wireplumber/policies/smart_filters.html)
aimed at the speakers, so they stay the default output, with their own volume.
Its nodes have "Internal" classes, which no list of outputs or apps shows.

- It needs WirePlumber 0.5 or later. An older one leaves the filter unused,
  and sound plays as before.
- If the filter stops, sound goes straight to the speakers, and it starts again
  after 2 s, later each time.
- It ends with the shell.
- While nothing plays it sleeps with the speakers.
- Recordings of the output (screencasts) have the sound from before it.
- Only Runa does this, not the GTK shell.

## Checking it

```sh
cargo test -p tuna-speaker-dsp
runa/speakers target/debug runa/target/debug/runa-tuna
```

`runa/speakers` needs `target/debug/libtuna_speaker_dsp.so` copied beside
`runa-tuna`. It plays through a made-up speaker in a headless session and
measures what arrives. To see whether the compressor is in use, play something
and run `pw-link -l | grep tuna.speakers`.
