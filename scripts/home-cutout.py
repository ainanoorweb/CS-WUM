"""Home hero assets (run by scripts/prepare-home.mjs, or directly: python3 scripts/home-cutout.py).

1. Removes the plain sky from source/Home/building-main.jpg so the wordmark can sit behind the dome.
   The sky is found as the region connected to the top edge whose pixels are bright and bluish;
   the edge is feathered by 1.5 px. The photo itself is not retouched.
2. Generates soft white fog textures (fractal noise, white with alpha) for the hero fog layers.
Outputs PNGs into source/Home/generated/ (sharp converts them to AVIF/WebP afterwards).
"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'source', 'Home')
OUT = os.path.join(SRC, 'generated')
os.makedirs(OUT, exist_ok=True)

# ---------- building cutout ----------
im = Image.open(os.path.join(SRC, 'building-main.jpg')).convert('RGB')
a = np.asarray(im).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lum = (r + g + b) / 3
sky_like = (b > r + 14) & (b >= g - 4) & (lum > 150) & (b > 200)
# only the upper part can be sky (the lawn and windows never are)
H, W = sky_like.shape
sky_like[int(H * 0.47):, :] = False
lab, _ = ndimage.label(sky_like)
top_labels = np.unique(lab[0, :])
top_labels = top_labels[top_labels > 0]
sky = np.isin(lab, top_labels)
# close tiny holes (haze) inside the sky, then drop thin lamp-post gaps
sky = ndimage.binary_closing(sky, iterations=2)
alpha = (~sky).astype(np.float32)
alpha = ndimage.gaussian_filter(alpha, 1.2)
rgba = np.dstack([a, alpha * 255]).astype(np.uint8)
Image.fromarray(rgba, 'RGBA').save(os.path.join(OUT, 'building-cutout.png'))
# average sky colour at the top and just above the roof (for the CSS sky gradient)
top = a[:40][sky[:40]].mean(0)
low_rows = sky[int(H * 0.3):int(H * 0.34)]
low = a[int(H * 0.3):int(H * 0.34)][low_rows].mean(0)
print('sky top', top.round().astype(int).tolist(), 'sky low', low.round().astype(int).tolist())

# ---------- fog textures ----------
rng = np.random.default_rng(7)


def fractal(w, h, octaves=6, base=4):
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        f = base * 2 ** o
        n = rng.random((int(h * f / w) + 3, f + 3)).astype(np.float32)
        n = np.asarray(Image.fromarray(n).resize((w + int(w / f) * 3, h + int(w / f) * 3), Image.BICUBIC))[:h, :w]
        out += n * amp
        tot += amp
        amp *= 0.5
    return out / tot


for name, (w, h, soft, density) in {
    'fog-back': (2400, 900, 18, 0.95),
    'fog-mid': (2400, 900, 10, 1.05),
    'fog-front': (2400, 1000, 6, 1.15),
}.items():
    n = fractal(w, h)
    n = (n - n.min()) / (n.max() - n.min())
    # vertical falloff: dense at the bottom, wispy at the top
    y = np.linspace(0, 1, h)[:, None]
    shape = np.clip((y - 0.05) / 0.75, 0, 1) ** 1.4
    al = np.clip((n * 1.25 - 0.32) * density + shape * 0.85 - 0.25, 0, 1) * np.clip(y * 2.2, 0, 1)
    al = ndimage.gaussian_filter(al, soft)
    # seamless horizontally: cross-fade the edges
    edge = int(w * 0.08)
    ramp = np.linspace(0, 1, edge)[None, :]
    al[:, :edge] = al[:, :edge] * ramp + al[:, -edge:] * (1 - ramp)
    al = al[:, : w - edge]
    rgba = np.dstack([np.full(al.shape + (3,), 255, np.uint8), (al * 255).astype(np.uint8)])
    Image.fromarray(rgba, 'RGBA').save(os.path.join(OUT, f'{name}.png'))
print('fog done')

# ---------- society logos: cut each square logo into a clean circle ----------
# The emblem is found as everything that differs from the corner (background) colour; the circle is
# centred on it and sized to hold it, then the outside is made transparent. The logo is not redrawn.
SOC = os.path.join(SRC, 'societies')
if os.path.isdir(SOC):
    for f in sorted(os.listdir(SOC)):
        if not f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')):
            continue
        im = Image.open(os.path.join(SOC, f)).convert('RGB')
        a = np.asarray(im).astype(np.int16)
        h, w = a.shape[:2]
        corners = np.array([a[2, 2], a[2, -3], a[-3, 2], a[-3, -3]])
        bg = np.median(corners, 0)
        diff = np.abs(a - bg).sum(2) > 60
        diff = ndimage.binary_opening(diff, iterations=2)
        ys, xs = np.nonzero(diff)
        if len(xs) == 0:
            continue
        x0, x1, y0, y1 = np.percentile(xs, 0.2), np.percentile(xs, 99.8), np.percentile(ys, 0.2), np.percentile(ys, 99.8)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        # radius: the farthest emblem pixel from the centre (so nothing is cut), plus a small margin
        d = np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2)
        r = min(np.percentile(d, 99.97) * 1.04, max(w, h))
        side = int(r * 2)
        canvas = Image.new('RGB', (side, side), tuple(int(v) for v in bg))
        canvas.paste(im, (int(side / 2 - cx), int(side / 2 - cy)))
        S = 600
        canvas = canvas.resize((S, S), Image.LANCZOS)
        mask = Image.new('L', (S * 4, S * 4), 0)
        from PIL import ImageDraw
        ImageDraw.Draw(mask).ellipse((0, 0, S * 4 - 1, S * 4 - 1), fill=255)
        mask = mask.resize((S, S), Image.LANCZOS)
        out = canvas.convert('RGBA')
        out.putalpha(mask)
        name = os.path.splitext(f)[0].split('-', 1)[1]
        out.save(os.path.join(OUT, f'soc-{name}.png'))
    print('society logos done')
