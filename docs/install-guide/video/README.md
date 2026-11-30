# Install walkthrough video — recipe

This folder builds the install walkthrough video from real test
screenshots. Edit `segments.yaml`, drop in new shots, run the build,
and the video, the subtitles and the chapters come out again.

## Files

- `segments.yaml` — the video. Shots, captions and timings.
- `build.py` — renders cards and captioned stills, subtitles, chapters.
- `assets/` — the screenshots, 1280 by 800 each.
- `SOURCES.md` — which test run each shot came from.
- `out/` — built files. The mp4 and the srt ship here.

## Rebuild

```sh
python3 build.py
ffmpeg -f concat -safe 0 -i out/list.txt -f lavfi -i anullsrc=r=44100:cl=stereo \
  -c:v libx264 -pix_fmt yuv420p -r 30 -c:a aac -shortest \
  out/tunaos-install-walkthrough.mp4
```

Needs Python with Pillow and PyYAML, DejaVu fonts, and ffmpeg 6.

## Update the video

- New installer screens: save the new shot as `assets/NN-name.png`.
  Keep 1280 by 800. Edit its row in `segments.yaml`.
- New step: add a row. Keep the total near 60 seconds.
- New desktop: add one 4 second row with its desktop shot.
- Then rebuild and watch the mp4 once before upload.

## Upload checklist

Upload the mp4 to YouTube with `out/walkthrough.srt` as subtitles,
`out/thumbnail.png` as the thumbnail, and `out/chapters.txt` in the
description. State that the screens come from automated test runs.
