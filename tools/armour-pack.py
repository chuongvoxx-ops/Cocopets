#!/usr/bin/env python3
"""Pack the wearable armour kit's nine pieces into the game's atlas (assets/armour/).

usage: python3 -I tools/armour-pack.py KIT_DIR [OUT_DIR]
  KIT_DIR: the unpacked kit's armour/ folder (armour-atlas.png + armour.json)
  OUT_DIR: defaults to assets/armour beside this tool

The kit's sheet (1536 x 1024) has the pieces close together (17 px between rows), which bleeds once a GPU texture is
mip-mapped down to battle size. Each piece is copied unchanged (same size, so the kit's fit numbers still hold) into
a 2048 x 1024 sheet with 48 px between pieces, and saved as WebP (alpha, quality 90) with a half-size PNG fallback for
browsers without WebP. Prints the packed rectangles (x, y, w, h, top-left origin) for 03b2-armour.js.
"""
import json, os, sys
from PIL import Image

kit = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'armour')
os.makedirs(out, exist_ok=True)
man = json.load(open(os.path.join(kit, 'armour.json')))
src = Image.open(os.path.join(kit, man['image'])).convert('RGBA')
assert src.size == (1536, 1024), src.size
W, H, PAD, GAP = 2048, 1024, 24, 48
sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
rects = {}
# the chests stacked down the left, the guards four to a row on the right
y = PAD
chest_w = max(it['frames']['chest'][2] for it in man['items'])
for it in man['items']:
    x0, y0, w, h = it['frames']['chest']
    sheet.paste(src.crop((x0, y0, x0 + w, y0 + h)), (PAD, y))
    rects.setdefault(it['id'], {})['chest'] = [PAD, y, w, h]
    y += h + GAP
assert y - GAP + PAD // 2 <= H, y
gx0 = PAD + chest_w + GAP
slots = [(it['id'], side) for it in man['items'] for side in ('left', 'right')]
gw = max(it['frames'][s][2] for it in man['items'] for s in ('left', 'right'))
gh = max(it['frames'][s][3] for it in man['items'] for s in ('left', 'right'))
for i, (iid, side) in enumerate(slots):
    it = next(t for t in man['items'] if t['id'] == iid)
    x0, y0, w, h = it['frames'][side]
    px, py = gx0 + (i % 4) * (gw + GAP), PAD + (i // 4) * (gh + GAP)
    assert px + w <= W and py + h <= H, (iid, side, px, py)
    sheet.paste(src.crop((x0, y0, x0 + w, y0 + h)), (px, py))
    rects[iid][side] = [px, py, w, h]
# fully transparent pixels kept black-transparent (no stray colour to bleed in when filtered)
px = sheet.load()
for yy in range(H):
    for xx in range(W):
        if px[xx, yy][3] == 0: px[xx, yy] = (0, 0, 0, 0)
sheet.save(os.path.join(out, 'armour-atlas.webp'), 'WEBP', quality=90, method=6, alpha_quality=100)
# (the PNG fallback at half size: a full-size PNG is 1.5 MB; the game scales its rectangles by the picture's own width)
sheet.resize((W // 2, H // 2), Image.LANCZOS).save(os.path.join(out, 'armour-atlas.png'), 'PNG', optimize=True)
for n in ('armour-atlas.webp', 'armour-atlas.png'):
    print(n, os.path.getsize(os.path.join(out, n)), 'bytes')
print(json.dumps(rects))
