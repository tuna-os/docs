#!/usr/bin/env python3
"""Cut the TunaOS install walkthrough from a screen recording.

The footage is a continuous screen recording of one automated installer
test run (tuna-os/tunaOS image-installer.yml with record=true). The
recording comes with an index: the time of each stage screenshot the
harness took (recording/<name>.json). segments.yaml picks time ranges
by those marks, and this script cuts, speeds up, captions and joins them.

Usage:
    python3 build.py                 # out/*.mp4, walkthrough.srt, chapters.txt, thumbnail.png
    python3 build.py --check         # print the resolved cut list, render nothing

Needs: Python 3 with Pillow and PyYAML, DejaVu fonts, ffmpeg 6.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import textwrap

import yaml
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONTB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
BG = (16, 22, 30)
ACCENT = (140, 180, 220)
# Layout of a footage frame: the recording on top, the caption bar under it.
# The bar never covers the installer, so its buttons stay visible.
BAR = 200


def load(path):
    with open(path) as f:
        return yaml.safe_load(f)


def resolve_time(spec, index, clip):
    """A time in the recording: seconds, or {mark: <shot name>, offset: s}."""
    if isinstance(spec, (int, float)):
        return float(spec)
    if spec == "end":
        return index["seconds"]
    if isinstance(spec, dict) and "mark" in spec:
        name = spec["mark"]
        times = [m["t"] for m in index["marks"] if m["shot"] == name]
        if not times:
            known = sorted({m["shot"] for m in index["marks"]})
            sys.exit(f"{clip}: no mark {name!r}; the index has {', '.join(known)}")
        pick = spec.get("pick", "first")
        t = times[0] if pick == "first" else times[-1]
        return max(0.0, min(index["seconds"], t + float(spec.get("offset", 0))))
    sys.exit(f"{clip}: cannot read time {spec!r}")


def plan(recipe):
    """Every segment with its source range and its length in the video."""
    clips = {}
    for name, rel in recipe["clips"].items():
        video = os.path.join(HERE, rel)
        index_path = os.path.splitext(video)[0] + ".json"
        if not os.path.exists(index_path):
            # The index is committed; the recording itself is downloaded.
            index_path = os.path.join(HERE, "marks", os.path.basename(index_path))
        with open(index_path) as f:
            clips[name] = {"video": video, "index": json.load(f)}
    out = []
    for seg in recipe["segments"]:
        seg = dict(seg)
        if "card" in seg:
            seg["length"] = float(seg.get("seconds", 4))
        else:
            clip = clips[seg["clip"]]
            a = resolve_time(seg["from"], clip["index"], seg["clip"])
            b = resolve_time(seg["to"], clip["index"], seg["clip"])
            if b <= a:
                sys.exit(f"segment {seg.get('title')!r}: ends at {b:.1f}s, before {a:.1f}s")
            seg.update(src=clip["video"], start=a, end=b)
            seg["speed"] = float(seg.get("speed", 1))
            seg["length"] = (b - a) / seg["speed"]
        out.append(seg)
    return out


def font(path, size):
    return ImageFont.truetype(path, size)


def card_png(seg, w, h, path):
    im = Image.new("RGB", (w, h), BG)
    d = ImageDraw.Draw(im)
    f1, f2 = font(FONTB, 76), font(FONT, 44)
    lines = textwrap.wrap(seg["card"], width=28)
    subs = textwrap.wrap(seg.get("sub", ""), width=52)[:3]
    notes = textwrap.wrap(seg.get("note", ""), width=60)[:2]
    y = h // 2 - (len(lines) * 96 + (len(subs) + len(notes)) * 60) // 2
    for line in lines:
        bb = d.textbbox((0, 0), line, font=f1)
        d.text(((w - bb[2]) // 2, y), line, font=f1, fill="white")
        y += 96
    y += 20
    for line, colour in [(s, ACCENT) for s in subs] + [(n, (150, 150, 150)) for n in notes]:
        bb = d.textbbox((0, 0), line, font=f2)
        d.text(((w - bb[2]) // 2, y), line, font=f2, fill=colour)
        y += 60
    im.save(path)


def overlay_png(seg, w, h, path, footer):
    """Transparent frame: the caption bar, the footer and a speed badge."""
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, h - BAR, w, h], fill=BG + (255,))
    f1, f2, f3 = font(FONTB, 50), font(FONT, 36), font(FONT, 24)
    d.text((80, h - BAR + 20), seg["title"], font=f1, fill="white")
    if seg.get("sub"):
        d.text((80, h - BAR + 86), seg["sub"], font=f2, fill=(210, 210, 210))
    # Under the caption, never beside it: a long sub line would run into it.
    d.text((80, h - 46), footer, font=f3, fill=(140, 140, 140))
    if seg["speed"] > 1:
        badge = f"{seg['speed']:g}x speed"
        bb = d.textbbox((0, 0), badge, font=f2)
        x0, y0 = w - bb[2] - 80, 30
        d.rounded_rectangle([x0, y0, w - 40, y0 + bb[3] + 30], 16, fill=(0, 0, 0, 200))
        d.text((x0 + 20, y0 + 12), badge, font=f2, fill="white")
    im.save(path)


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *args], check=True)


def encode_args(fps):
    return [
        "-r", str(fps), "-c:v", "libx264", "-preset", "slow", "-crf", "24",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "64k", "-ar", "44100",
    ]


def render(segments, recipe, tmp):
    w, h = recipe["meta"]["size"]
    fps = recipe["meta"].get("fps", 30)
    footer = recipe["meta"]["footer"]
    vh = h - BAR
    parts = []
    for i, seg in enumerate(segments):
        part = os.path.join(tmp, f"part{i:02}.mp4")
        silence = ["-f", "lavfi", "-t", f"{seg['length']:.3f}", "-i", "anullsrc=r=44100:cl=stereo"]
        if "card" in seg:
            png = os.path.join(tmp, f"card{i:02}.png")
            card_png(seg, w, h, png)
            ffmpeg("-loop", "1", "-t", f"{seg['length']:.3f}", "-i", png, *silence,
                   "-map", "0:v", "-map", "1:a", *encode_args(fps), "-shortest", part)
        else:
            png = os.path.join(tmp, f"bar{i:02}.png")
            overlay_png(seg, w, h, png, footer)
            graph = (
                f"[0:v]setpts=(PTS-STARTPTS)/{seg['speed']},"
                f"scale=-2:{vh}:flags=lanczos,"
                f"pad={w}:{h}:(ow-iw)/2:0:color=0x{''.join(f'{c:02x}' for c in BG)}[v];"
                f"[v][1:v]overlay=0:0,fps={fps}[out]"
            )
            ffmpeg("-ss", f"{seg['start']:.3f}", "-to", f"{seg['end']:.3f}", "-i", seg["src"],
                   "-loop", "1", "-i", png, *silence, "-filter_complex", graph,
                   "-map", "[out]", "-map", "2:a", "-t", f"{seg['length']:.3f}",
                   *encode_args(fps), part)
        parts.append(part)
    listing = os.path.join(tmp, "list.txt")
    with open(listing, "w") as f:
        f.writelines(f"file '{p}'\n" for p in parts)
    out = os.path.join(OUT, recipe["meta"]["out"])
    ffmpeg("-f", "concat", "-safe", "0", "-i", listing, "-c", "copy",
           "-movflags", "+faststart", out)
    return out


def ts(s):
    ms = round(s * 1000)
    h, r = divmod(ms, 3600000)
    m, r = divmod(r, 60000)
    sec, ms = divmod(r, 1000)
    return f"{h:02}:{m:02}:{sec:02},{ms:03}"


def text_files(segments):
    t, srt, chapters = 0.0, [], []
    for seg in segments:
        title = seg.get("card") or seg["title"]
        sub = seg.get("sub", "")
        srt.append((t, t + seg["length"], title + (f"\n{sub}" if sub else "")))
        if seg.get("chapter"):
            chapters.append((t, seg["chapter"]))
        t += seg["length"]
    with open(os.path.join(OUT, "walkthrough.srt"), "w") as f:
        f.writelines(
            f"{n}\n{ts(a)} --> {ts(b)}\n{cap}\n\n" for n, (a, b, cap) in enumerate(srt, 1)
        )
    with open(os.path.join(OUT, "chapters.txt"), "w") as f:
        for a, title in chapters:
            m, s = divmod(int(a), 60)
            f.write(f"{m:02}:{s:02} {title}\n")
    return t


def thumbnail(recipe, tmp):
    spec = recipe["meta"]["thumbnail"]
    seg = plan({"clips": recipe["clips"], "segments": [dict(spec, to="end", title="")]})[0]
    frame = os.path.join(tmp, "thumb-src.png")
    ffmpeg("-ss", f"{seg['start']:.3f}", "-i", seg["src"], "-frames:v", "1", frame)
    im = Image.open(frame).convert("RGB")
    im.thumbnail((1280, 720), Image.LANCZOS)
    th = Image.new("RGB", (1280, 720), BG)
    th.paste(im, ((1280 - im.width) // 2, 0))
    d = ImageDraw.Draw(th)
    d.rectangle([0, 560, 1280, 720], fill=BG)
    d.text((60, 572), spec["title"], font=font(FONTB, 64), fill="white")
    d.text((60, 652), spec.get("sub", ""), font=font(FONT, 34), fill=ACCENT)
    th.save(os.path.join(OUT, "thumbnail.png"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="print the cut list only")
    args = ap.parse_args()
    recipe = load(os.path.join(HERE, "segments.yaml"))
    segments = plan(recipe)
    t = 0.0
    for seg in segments:
        if "card" in seg:
            print(f"{t:7.1f}s card  {seg['length']:5.1f}s  {seg['card']}")
        else:
            print(f"{t:7.1f}s {seg['clip']:<9} {seg['start']:7.1f}-{seg['end']:7.1f}"
                  f" x{seg['speed']:<4g} -> {seg['length']:5.1f}s  {seg['title']}")
        t += seg["length"]
    print(f"total {t:.1f}s")
    if args.check:
        return
    os.makedirs(OUT, exist_ok=True)
    missing = [s["src"] for s in segments if "src" in s and not os.path.exists(s["src"])]
    if missing:
        sys.exit("no recording: " + ", ".join(sorted(set(missing))) + " (see README.md)")
    tmp = tempfile.mkdtemp(prefix="walkthrough-")
    try:
        out = render(segments, recipe, tmp)
        text_files(segments)
        thumbnail(recipe, tmp)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print(f"wrote {out}")


if __name__ == "__main__":
    main()
