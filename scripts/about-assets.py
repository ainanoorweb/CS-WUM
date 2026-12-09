#!/usr/bin/env python3
"""
About Us page assets (npm run about-assets).

source/About/student-council-cutout.webp  -> public/img/about/student-{560,900}.{avif,webp}
source/About/wum-logo.png (white bg)       -> public/img/about/wum-logo.png (white made transparent)
source/Home/generated/building-cutout.png  -> public/img/about/matital-{1280,1920}.{avif,webp}
"""
from pathlib import Path
from collections import deque
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "source/About"
OUT = ROOT / "public/img/about"
OUT.mkdir(parents=True, exist_ok=True)


def save_set(im, name, widths, q=82):
    for w in widths:
        h = round(im.height * w / im.width)
        r = im.resize((w, h), Image.LANCZOS)
        r.save(OUT / f"{name}-{w}.webp", "WEBP", quality=q, method=6)
        r.save(OUT / f"{name}-{w}.avif", "AVIF", quality=q - 22)
        print(f"  {name}-{w} ({w}x{h})")


# 1 · student (already transparent); trim empty margins
girl = Image.open(SRC / "student-council-cutout.webp").convert("RGBA")
girl = girl.crop(girl.getchannel("A").getbbox())
save_set(girl, "student", [560, 900])

# 2 · WUM logo: flood-fill the white background from the edges to transparent
logo = Image.open(SRC / "wum-logo.png").convert("RGBA")
px = logo.load()
w, h = logo.size
seen = set()
q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
while q:
    x, y = q.popleft()
    if (x, y) in seen or not (0 <= x < w and 0 <= y < h):
        continue
    seen.add((x, y))
    r, g, b, a = px[x, y]
    if min(r, g, b) < 225:
        continue
    px[x, y] = (r, g, b, 0)
    q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
logo = logo.crop(logo.getchannel("A").getbbox())
logo.save(OUT / "wum-logo.png", optimize=True)
print("  wum-logo.png", logo.size)

# 3 · Katchery campus: lift the blue sky out (flood fill from the top edge), soft edge
kat = SRC / "katchery-campus.webp"
if kat.exists():
    from PIL import ImageFilter
    im = Image.open(kat).convert("RGB")
    w, h = im.size
    src = im.load()
    def sky(c):
        r, g, b = c
        return b > 170 and b - r > 70 and b >= g
    mask = Image.new("L", (w, h), 255)
    m = mask.load()
    seen = set()
    q = deque([(x, 0) for x in range(w)] + [(0, y) for y in range(h // 2)] + [(w - 1, y) for y in range(h // 2)])
    while q:
        x, y = q.popleft()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h):
            continue
        seen.add((x, y))
        if not sky(src[x, y]):
            continue
        m[x, y] = 0
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    out = im.convert("RGBA")
    out.putalpha(mask)
    save_set(out, "katchery", [1200], q=80)

# 3b · Matital campus building cut out of its sky (made by scripts/home-cutout.py)
cut = ROOT / "source/Home/generated/building-cutout.png"
if cut.exists():
    save_set(Image.open(cut).convert("RGBA"), "matital", [1280, 1920], q=80)
else:
    print("  (skip matital: run npm run setup for the home cutout first)")
