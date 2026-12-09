#!/usr/bin/env python3
"""
Cut "Glossy Starred Folder UI Card.png" into the layers the folder card animates:
  folder-back.webp        black body + tab + 5 stars (paper sliver and flap painted out)
  folder-back-plain.webp  the same without stars (featured / Director card)
  folder-flap.webp        the glossy yellow flap, bookmark painted out (the bookmark is DOM)
The card scales them as 9-slice border-images, so the rounded corners never stretch.

    python3 scripts/folder-slices.py
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "source/Faculty/Elemets/Glossy Starred Folder UI Card.png"
OUT = ROOT / "public/img/folder"
OUT.mkdir(parents=True, exist_ok=True)

X0, X1 = 60, 2000          # shared horizontal crop
BACK_Y0, BACK_Y1 = 10, 725
FLAP_Y0, FLAP_Y1 = 181, 725

im = np.array(Image.open(SRC).convert("RGBA")).astype(np.int32)
H, W = im.shape[:2]

# ---------- back ----------
back = im.copy()
# rows from 112 down: repeat a clean body row (no stars, no paper) → plain black body behind paper + flap
clean = back[112].copy()
back[112:FLAP_Y1] = clean
# the flap always covers the bottom third of the body, so the body simply stops there
back[650:, :, 3] = 0

def save(arr, name, y0, y1):
    out = Image.fromarray(np.clip(arr[y0:y1, X0:X1], 0, 255).astype(np.uint8), "RGBA")
    out.save(OUT / f"{name}.webp", "WEBP", quality=90, method=6)
    print(name, out.size)

save(back, "folder-back", BACK_Y0, BACK_Y1)

plain = back.copy()
# paint the stars out with the tab colour of the same row (sampled just right of the stars)
for y in range(40, 112):
    plain[y, 110:425, :3] = plain[y, 440, :3]
save(plain, "folder-back-plain", BACK_Y0, BACK_Y1)

# ---------- flap ----------
flap = im.copy()
# bookmark sits at x≈1845–1950, y≈176–305: rebuild each row by blending the flap pixels
# on either side of it (the gloss is a smooth gradient, so a row-wise blend is seamless)
XL, XR = 1834, 1960
for y in range(170, 336):
    left, right = flap[y, XL].astype(float), flap[y, XR].astype(float)
    for x in range(XL + 1, XR):
        t = (x - XL) / (XR - XL)
        flap[y, x] = left * (1 - t) + right * t if right[3] > 250 else left
# above the flap's top edge only the flap may remain (drop the black body)
top = flap[FLAP_Y0:FLAP_Y0 + 10]
dark = top[..., :3].sum(-1) < 240
top[..., 3] = np.where(dark, 0, top[..., 3])
save(flap, "folder-flap", FLAP_Y0, FLAP_Y1)
