#!/usr/bin/env python3
"""Render the TunaOS install walkthrough from segments.yaml.

Usage:
    python3 build.py            # renders out/*.png, walkthrough.srt, chapters.txt, list.txt
    # then:
    ffmpeg -f concat -safe 0 -i out/list.txt -i anullsrc \
        -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest out/tunaos-install-walkthrough.mp4

Needs: Pillow, PyYAML, DejaVu fonts, ffmpeg.
"""
import os
import textwrap
import yaml
from PIL import Image, ImageDraw as ImageDrawMod, ImageFont, ImageFilter
Draw = ImageDrawMod.Draw

HERE = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(HERE, "assets")
O = os.path.join(HERE, "out")
os.makedirs(O, exist_ok=True)

FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONTB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def fit(img_path, w, h):
    im = Image.open(img_path).convert("RGB")
    bg = im.resize((w, h)).filter(ImageFilter.GaussianBlur(40)).point(lambda v: int(v * 0.45))
    im.thumbnail((w, h - 260), Image.LANCZOS)
    c = bg.copy()
    c.paste(im, ((w - im.width) // 2, (h - 260 - im.height) // 2 + 20))
    return c


def caption_bar(im, title, sub="", w=1920, h=1080):
    d = Draw(im)
    bar_h, y0 = 200, h - 200
    d.rectangle([0, y0, w, h], fill=(0, 0, 0, 190))
    f1, f2 = ImageFont.truetype(FONTB, 54), ImageFont.truetype(FONT, 40)
    y = y0 + 28
    for line in textwrap.wrap(title, width=52)[:2]:
        d.text((80, y), line, font=f1, fill="white")
        y += 66
    for line in textwrap.wrap(sub, width=72)[:1]:
        d.text((80, y + 6), line, font=f2, fill=(200, 200, 200))
    return im


def card(title, sub="", note="", w=1920, h=1080):
    im = Image.new("RGB", (w, h), (16, 22, 30))
    d = Draw(im)
    f1, f2 = ImageFont.truetype(FONTB, 72), ImageFont.truetype(FONT, 44)
    y = h // 2 - 60 - len(textwrap.wrap(title, width=30)) * 44
    for line in textwrap.wrap(title, width=26):
        bb = d.textbbox((0, 0), line, font=f1)
        d.text(((w - (bb[2] - bb[0])) // 2, y), line, font=f1, fill="white")
        y += 92
    for line in (textwrap.wrap(sub, width=40)[:2] + textwrap.wrap(note, width=40)[:1]):
        bb = d.textbbox((0, 0), line, font=f2)
        d.text(((w - (bb[2] - bb[0])) // 2, y + 10), line, font=f2, fill=(140, 180, 220))
        y += 60
    return im


def ts(s):
    ms = int(round(s * 1000))
    h, r = divmod(ms, 3600000)
    m, r = divmod(r, 60000)
    sec, ms = divmod(r, 1000)
    return f"{h:02}:{m:02}:{sec:02},{ms:03}"


def main():
    with open(os.path.join(HERE, "segments.yaml")) as f:
        recipe = yaml.safe_load(f)
    w, h = recipe["meta"]["size"]
    files, srt, chapters, t = [], [], [], 0.0
    for i, seg in enumerate(recipe["segments"]):
        title, sub = seg["title"], seg.get("sub", "")
        if seg["shot"] == "CARD":
            im = card(title, sub, seg.get("note", ""), w, h)
            cap = title + (". " + sub if sub else "")
        else:
            im = caption_bar(fit(os.path.join(A, seg["shot"]), w, h), title, sub, w, h)
            cap = title + (". " + sub if sub else "")
        fp = os.path.join(O, f"seg{i:02}.png")
        im.save(fp)
        dur = float(seg.get("seconds", 5))
        files.append((fp, dur))
        srt.append((t, t + dur, cap))
        chapters.append((t, cap.split(".")[0].strip()))
        t += dur
    with open(os.path.join(O, "walkthrough.srt"), "w") as f:
        for n, (a, b, cap) in enumerate(srt, 1):
            f.write(f"{n}\n{ts(a)} --> {ts(b)}\n{cap}\n\n")
    with open(os.path.join(O, "chapters.txt"), "w") as f:
        for a, title in chapters:
            m, s = divmod(int(a), 60)
            f.write(f"{m:02}:{s:02} {title}\n")
    with open(os.path.join(O, "list.txt"), "w") as f:
        for fp, dur in files:
            f.write(f"file '{fp}'\nduration {dur}\n")
        f.write(f"file '{files[-1][0]}'\n")
    th = fit(os.path.join(A, "07-pantheon-desktop.png"), 1280, 720)
    d = Draw(th)
    d.rectangle([0, 560, 1280, 720], fill=(0, 0, 0, 200))
    d.text((60, 580), "Install TunaOS: watch it first",
           font=ImageFont.truetype(FONTB, 64), fill="white")
    th.save(os.path.join(O, "thumbnail.png"))
    print(f"segments={len(files)} total={t:.0f}s")


if __name__ == "__main__":
    main()
