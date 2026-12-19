#!/usr/bin/env python3
"""Measure and pack the Headgears kit's 32 designs into the game's atlas (assets/headgear/).

usage: python3 -I tools/headgear-pack.py ART_DIR [OUT_DIR]
  ART_DIR: the kit's art/ folder (tiaras.png, crowns.png, witch-hats.png, viking-helms.png: 1774 x 887 RGBA, eight
           designs each, the top row left to right, then the bottom row, in the brief's table order)
  OUT_DIR: defaults to assets/headgear beside this tool

The kit came without its catalogue (headgears.json), so this tool measures it:
  - src: each design's source rectangle on its sheet ([x, y, w, h], top-left origin): the tight bounds of the design's
    own pixels (alpha > 8, the design's big shape plus any detached bits within 28 px of it: pearls, a pendant, a
    sparkle), padded by 6 px;
  - anchor: the contact point as fractions of that rectangle: x the centre of the design's lowest 30 % (the band, the
    brim's opening, the brow), y the lowest solid pixel (alpha > 128) in a narrow column round that x (the band's or
    brim's bottom at the middle; a tiara's drop between the brows);
  - frame: where the design lands on the packed 2048 x 1024 atlas (8 x 4 cells of 256 px, each design scaled to fit
    232 x 232, so there are at least 24 px of clear space between neighbours: no bleed when mip-mapped).
Saves headgear-atlas.webp (alpha, quality 90) and a PNG fallback, and prints the catalogue rows as JSON for
03b3-headgear.js.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

art = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'headgear')
os.makedirs(out, exist_ok=True)
FAM = [('T', 'tiaras'), ('C', 'crowns'), ('W', 'witch-hats'), ('V', 'viking-helms')]
W, H, CELL, FIT = 2048, 1024, 256, 232
sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
rows = {}
for fi, (code, fn) in enumerate(FAM):
    im = Image.open(os.path.join(art, fn + '.png')).convert('RGBA')
    assert im.size == (1774, 887), (fn, im.size)
    A = np.array(im)[:, :, 3]
    lab, n = ndimage.label(A > 8)
    sizes = ndimage.sum(np.ones_like(A), lab, range(1, n + 1))
    objs = ndimage.find_objects(lab)
    big = [i for i in range(n) if sizes[i] > 5000]
    assert len(big) == 8, (fn, len(big))
    # in reading order: the top row (by its centre) left to right, then the bottom row
    def ctr(i):
        o = objs[i]; return ((o[0].start + o[0].stop) / 2, (o[1].start + o[1].stop) / 2)
    big.sort(key=lambda i: (ctr(i)[0] > 443, ctr(i)[1]))
    # every pixel goes to its nearest big shape (within 28 px)
    mask_big = np.isin(lab, [i + 1 for i in big])
    dist, (iy, ix) = ndimage.distance_transform_edt(~mask_big, return_indices=True)
    owner = lab[iy, ix]
    own = (A > 8) & (dist <= 28)
    for di, i in enumerate(big):
        m = own & (owner == i + 1)
        ys, xs = np.nonzero(m)
        x0, x1, y0, y1 = max(0, xs.min() - 6), min(1774, xs.max() + 7), max(0, ys.min() - 6), min(887, ys.max() + 7)
        w, h = x1 - x0, y1 - y0
        sub = np.where(m[y0:y1, x0:x1], A[y0:y1, x0:x1], 0)
        # the contact point: the lowest 30 % of the design's rows, its centre; the lowest solid pixel near it
        ry = np.nonzero(sub.max(axis=1) > 8)[0]; top, bot = ry.min(), ry.max()
        band = sub[int(bot - (bot - top) * 0.3):bot + 1]
        cols = band.sum(axis=0).astype(float); cx = float((cols * np.arange(w)).sum() / cols.sum())
        c0, c1 = int(max(0, cx - w * 0.03)), int(min(w, cx + w * 0.03 + 1))
        solid = np.nonzero(sub[:, c0:c1].max(axis=1) > 128)[0]
        ay = float(solid.max() + 1) if len(solid) else float(bot + 1)
        did = '%s%02d' % (code, di + 1)
        # pack: cell (column = design within the family's row pair, row = family)
        s = min(FIT / w, FIT / h)
        tw, th = max(1, round(w * s)), max(1, round(h * s))
        cxp, cyp = (di % 8) * CELL, fi * CELL
        px, py = cxp + (CELL - tw) // 2, cyp + (CELL - th) // 2
        piece = Image.fromarray(np.dstack([np.array(im)[y0:y1, x0:x1, :3], sub.astype(np.uint8)]), 'RGBA').resize((tw, th), Image.LANCZOS)
        sheet.paste(piece, (px, py))
        rows[did] = {'sheet': fn + '.png', 'src': [int(x0), int(y0), int(w), int(h)], 'anchor': [round(cx / w, 3), round(ay / h, 3)], 'frame': [int(px), int(py), int(tw), int(th)]}
# fully transparent pixels black-transparent (no stray colour to bleed in when filtered)
arr = np.array(sheet); arr[arr[:, :, 3] == 0] = 0; sheet = Image.fromarray(arr, 'RGBA')
sheet.save(os.path.join(out, 'headgear-atlas.webp'), 'WEBP', quality=90, method=6, alpha_quality=100)
sheet.save(os.path.join(out, 'headgear-atlas.png'), 'PNG', optimize=True)
for nm in ('headgear-atlas.webp', 'headgear-atlas.png'):
    print(nm, os.path.getsize(os.path.join(out, nm)), 'bytes', file=sys.stderr)
print(json.dumps(rows))
