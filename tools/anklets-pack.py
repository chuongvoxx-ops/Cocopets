#!/usr/bin/env python3
"""(v604 AK) Pack the Anklets kit's ten ring pictures for the game.

usage: python3 -I tools/anklets-pack.py /path/to/anklets-kit

Writes
  assets/anklets/anklets-atlas.webp (+ anklets-atlas.png, half size): the ten rings, each scaled so its longer side is CELL px,
      in a 5 x 2 grid of CELL x CELL cells (GAP px apart), mip-friendly; the battle draws four instances of one cell (20b5b)
  assets/anklets/icon-ANxx.webp: a 224 px menu picture per design (the ring on the weapons' navy, as 03d's concept art)
  src/js/03d2-anklet-art.js: the cells' rectangles and each ring's pivot (from the kit's art/anklets.json, measured from each
      frame's top left, carried through the scale and the centring), and the files' cache key
The kit's preview material (video, preview page, PDF, verify, prompt) is never copied.
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFilter

KIT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/work/anklets-kit'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'anklets')
CELL, GAP, COLS, VER = 240, 16, 5, 604
os.makedirs(OUT, exist_ok=True)
atlas = json.load(open(os.path.join(KIT, 'art', 'anklets.json')))
ids = sorted(atlas['frames'])
W = COLS * CELL + (COLS + 1) * GAP
H = 2 * CELL + 3 * GAP
A = Image.new('RGBA', (W, H), (0, 0, 0, 0))
rows = {}
for i, k in enumerate(ids):
    fr = atlas['frames'][k]
    im = Image.open(os.path.join(KIT, fr['preview'])).convert('RGBA')
    w, h = im.size
    s = CELL / max(w, h)
    nw, nh = max(1, round(w * s)), max(1, round(h * s))
    sm = im.resize((nw, nh), Image.LANCZOS)
    cx, cy = GAP + (i % COLS) * (CELL + GAP), GAP + (i // COLS) * (CELL + GAP)
    ox, oy = cx + (CELL - nw) // 2, cy + (CELL - nh) // 2
    A.alpha_composite(sm, (ox, oy))
    px, py = fr['pivotPx']
    # the cell (x, y, w, h) and the pivot as a fraction of the cell; the ring's own size in the cell (its outer diameter)
    rows[k] = {'r': [cx, cy, CELL, CELL], 'pv': [round((ox - cx + px * s) / CELL, 4), round((oy - cy + py * s) / CELL, 4)], 'sz': [round(nw / CELL, 4), round(nh / CELL, 4)]}
    # the menu picture: the ring on the weapons' navy with a soft glow, 224 px
    ic = Image.new('RGBA', (224, 224), (24, 20, 46, 255))
    g = Image.new('RGBA', (224, 224), (0, 0, 0, 0)); d = ImageDraw.Draw(g); d.ellipse((30, 30, 194, 194), fill=(120, 96, 200, 90)); g = g.filter(ImageFilter.GaussianBlur(24))
    ic.alpha_composite(g)
    s2 = 196 / max(w, h); r2 = im.resize((round(w * s2), round(h * s2)), Image.LANCZOS)
    ic.alpha_composite(r2, ((224 - r2.size[0]) // 2, (224 - r2.size[1]) // 2))
    ic.convert('RGB').save(os.path.join(OUT, 'icon-%s.webp' % k), 'WEBP', quality=86, method=6)
A.save(os.path.join(OUT, 'anklets-atlas.webp'), 'WEBP', quality=90, method=6, exact=True)
A.resize((W // 2, H // 2), Image.LANCZOS).save(os.path.join(OUT, 'anklets-atlas.png'), optimize=True)
js = ['/* ---------- (v604 AK) the Anklets\' ring art: written by tools/anklets-pack.py from the kit (do not edit by hand) ----------',
      '   ANK_ART.cells[id]: r the cell in assets/anklets/anklets-atlas.webp (px; the PNG fallback is half size), pv the ring\'s pivot',
      '   (its turning centre, from the kit\'s pivotPx) as a fraction of the cell, sz the ring\'s width and height in the cell. icon(id):',
      '   the 224 px menu picture. One cell drawn four times makes a set (20b5b) ---------- */',
      'const ANK_ART = { v: %d, W: %d, H: %d, cells: %s };' % (VER, W, H, json.dumps(rows, separators=(',', ':')))]
open(os.path.join(ROOT, 'src', 'js', '03d2-anklet-art.js'), 'w').write('\n'.join(js) + '\n')
print('atlas %dx%d, %d rings' % (W, H, len(ids)))
