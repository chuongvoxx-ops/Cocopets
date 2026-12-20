#!/usr/bin/env python3
"""Measure and pack the Headgears kit's 32 designs into the game's atlas (assets/headgear/).

usage: python3 -I tools/headgear-pack.py ART_DIR [OUT_DIR] [--fit FIT_DIR]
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
(v599) --fit FIT_DIR: the crown and witch-hat fit update (FIT_DIR/art/crowns.png and art/witch-hats.png, 1774 x 887: every
crown ending at its front band, six witch hats at their finished brim, nothing drawn under them). Its catalogue is
tools/headgear-fit/crowns-update.json and witch-hats-update.json (the kit's, verbatim). The designs listed there (by their
code: C01..C08, W01 W02 W03 W04 W06 W08) are cut from the new sheets instead, at the kit's own source rectangle:
  - the rectangle's full width is kept (its x, w: so the kit's widthInHeads is the drawn width as it is), and its height
    is trimmed to the design's own pixels padded by 6 px (as above), never past the kit's rectangle; the anchor's y is
    moved with the trim (the same point on the sheet), its x kept;
  - lo: the art's lower edge across the frame (21 samples, u = 0, 0.05 .. 1: the lowest solid pixel, alpha > 128, in a
    bin of 5 % round each, as a fraction of the trimmed height; -1 where there is none), for the eye clearance.
The other 18 (tiaras, Morgana's Hat W05, Belladonna's Hat W07, Viking helms) are measured from ART_DIR exactly as before,
so their cells and rows do not change.
Saves headgear-atlas.webp (alpha, quality 90) and a PNG fallback, and prints the catalogue rows as JSON for
03b3-headgear.js.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

args = sys.argv[1:]
fit = None
if '--fit' in args:
    i = args.index('--fit'); fit = args[i + 1]; del args[i:i + 2]
art = args[0]
out = args[1] if len(args) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'headgear')
HERE = os.path.dirname(os.path.abspath(__file__))
UPD = {}   # code -> (the kit's update row, family sheet name)
if fit:
    for fn in ('crowns', 'witch-hats'):
        J = json.load(open(os.path.join(HERE, 'headgear-fit', fn + '-update.json'), encoding='utf-8'))
        assert J['origin'] == 'top-left' and J['sheet']['width'] == 1774 and J['sheet']['height'] == 887, fn
        for u in J['updates']: UPD[u['code']] = (u, fn)
os.makedirs(out, exist_ok=True)
FAM = [('T', 'tiaras'), ('C', 'crowns'), ('W', 'witch-hats'), ('V', 'viking-helms')]
W, H, CELL, FIT = 2048, 1024, 256, 232
sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
rows = {}
def shapes(A, fn):
    """the eight designs on a sheet's alpha: (labels, nearest-shape owner, owned mask, the shapes in reading order)"""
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
    return owner, own, big


def put(sheet, rgb, sub, fi, di):
    """pack: cell (column = design within the family's row pair, row = family); returns the frame"""
    h, w = sub.shape
    s = min(FIT / w, FIT / h)
    tw, th = max(1, round(w * s)), max(1, round(h * s))
    cxp, cyp = (di % 8) * CELL, fi * CELL
    px, py = cxp + (CELL - tw) // 2, cyp + (CELL - th) // 2
    piece = Image.fromarray(np.dstack([rgb, sub.astype(np.uint8)]), 'RGBA').resize((tw, th), Image.LANCZOS)
    sheet.paste(piece, (px, py))
    return [int(px), int(py), int(tw), int(th)]


for fi, (code, fn) in enumerate(FAM):
    im = Image.open(os.path.join(art, fn + '.png')).convert('RGBA')
    assert im.size == (1774, 887), (fn, im.size)
    A = np.array(im)[:, :, 3]
    owner, own, big = shapes(A, fn)
    NEW = None
    if any(v[1] == fn for v in UPD.values()):
        im2 = Image.open(os.path.join(fit, 'art', fn + '.png')).convert('RGBA')
        assert im2.size == (1774, 887), (fn, im2.size)
        A2 = np.array(im2)[:, :, 3]
        NEW = (np.array(im2), A2) + shapes(A2, fn)
    for di, i in enumerate(big):
        did = '%s%02d' % (code, di + 1)
        if NEW is not None and did in UPD:
            # (v599) the fit update: cut from the new sheet at the kit's rectangle (its full width), trimmed in height
            u = UPD[did][0]; px2, A2, owner2, own2, big2 = NEW
            m = own2 & (owner2 == big2[di] + 1)
            ys, xs = np.nonzero(m)
            rx, ry, rw, rh = u['rect']
            assert xs.min() >= rx and xs.max() < rx + rw and ys.min() >= ry and ys.max() < ry + rh, (did, 'pixels outside the kit rectangle')
            x0, x1 = rx, rx + rw
            y0, y1 = max(ry, ys.min() - 6), min(ry + rh, ys.max() + 7)
            w, h = x1 - x0, y1 - y0
            sub = np.where(m[y0:y1, x0:x1], A2[y0:y1, x0:x1], 0)
            ax = float(u['anchor'][0]); ay = (ry + u['anchor'][1] * rh - y0) / h
            lo = []
            for k in range(21):
                c0, c1 = int(round(max(0, (k / 20 - 0.025) * w))), int(round(min(w, (k / 20 + 0.025) * w)))
                col = np.nonzero(sub[:, c0:max(c1, c0 + 1)].max(axis=1) > 128)[0]
                lo.append(round(float(col.max() + 1) / h, 3) if len(col) else -1)
            frame = put(sheet, px2[y0:y1, x0:x1, :3], sub, fi, di)
            rows[did] = {'sheet': fn + '.png', 'src': [int(x0), int(y0), int(w), int(h)], 'anchor': [round(ax, 3), round(ay, 4)], 'frame': frame,
                         'wih': u['widthInHeads'], 'lo': lo, 'kit': {'id': u['id'], 'rect': u['rect'], 'anchor': u['anchor']}}
            if 'description' in u: rows[did]['desc'] = u['description']
            continue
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
        frame = put(sheet, np.array(im)[y0:y1, x0:x1, :3], sub, fi, di)
        rows[did] = {'sheet': fn + '.png', 'src': [int(x0), int(y0), int(w), int(h)], 'anchor': [round(cx / w, 3), round(ay / h, 3)], 'frame': frame}
assert not fit or all(c in rows and 'kit' in rows[c] for c in UPD), 'every kit update packed'
# fully transparent pixels black-transparent (no stray colour to bleed in when filtered)
arr = np.array(sheet); arr[arr[:, :, 3] == 0] = 0; sheet = Image.fromarray(arr, 'RGBA')
sheet.save(os.path.join(out, 'headgear-atlas.webp'), 'WEBP', quality=90, method=6, alpha_quality=100)
sheet.save(os.path.join(out, 'headgear-atlas.png'), 'PNG', optimize=True)
for nm in ('headgear-atlas.webp', 'headgear-atlas.png'):
    print(nm, os.path.getsize(os.path.join(out, nm)), 'bytes', file=sys.stderr)
print(json.dumps(rows))
