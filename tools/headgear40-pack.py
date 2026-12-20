#!/usr/bin/env python3
"""(v603) Cocopets · Headgears II: pack the kit's eight new sheets into the game's headgear family atlases.

usage: python3 -I tools/headgear40-pack.py KIT_DIR [OUT_DIR]
  KIT_DIR: the Headgears II kit (its art/head-<family>.png sheets and sprites/<id>.png; not kept in the repo)
  OUT_DIR: defaults to assets/headgear beside this tool

The catalogue is the kit's headgears-40.json, kept verbatim in tools/headgear-fit/headgears-40.json (ids, codes, names,
ranks, families, descriptions, styles, rect, anchor, widthInHeads, eyeBands, armourId). For each of the eight families:
  - one 1024 x 512 RGBA texture (a power of two: the GPU mip-maps it as it is), 3 x 2 cells of 341 x 256 px, its five
    designs in reading order (the catalogue's order), each cut from its sheet at the kit's own rectangle (top-left atlas
    pixels; the whole rectangle, untrimmed, so the kit's anchor and eyeBands apply as they are) and scaled with its aspect
    kept to fit 316 x 232 in its cell, centred: at least 24 px of clear space between neighbours and 12 px to the edges, so
    mip-maps never bleed (the original atlas's 232 px cells and 24 px gaps);
  - the cut is checked pixel for pixel against the kit's loose sprite of that design (sprites/<id>.png: the same pixels);
  - lo: the art's lower edge across the rectangle (21 samples, u = 0, 0.05 .. 1: the lowest solid pixel, alpha > 128, in a
    bin of 5 % round each, as a fraction of the rectangle's height; -1 where there is none), as tools/headgear-pack.py --fit
    measures it, for the band's middle (the forehead floor) and the tests;
  - fully transparent pixels made black-transparent (no stray colour to bleed in when filtered).
Saves hg-<family>.webp (alpha, quality 90) and a half-size PNG fallback (512 x 256, for a browser without WebP), writes tools/headgear-fit/headgears-40-frames.json and prints
the JS rows for src/js/03b3b-headgear40.js. The original 32 designs' atlas (headgear-atlas.*) is not touched.
"""
import json, os, sys
import numpy as np
from PIL import Image

args = sys.argv[1:]
kit = args[0]
HERE = os.path.dirname(os.path.abspath(__file__))
out = args[1] if len(args) > 1 else os.path.join(HERE, '..', 'assets', 'headgear')
os.makedirs(out, exist_ok=True)
J = json.load(open(os.path.join(HERE, 'headgear-fit', 'headgears-40.json'), encoding='utf-8'))
assert J['origin'] == 'top-left' and J['rankOrder'] == ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic']
TW, TH, COLS, ROWS, CH, FW, FH = 1024, 512, 3, 2, 256, 316, 232
cx0 = [round(i * TW / COLS) for i in range(COLS + 1)]
frames, rows = {}, []
for fam, sheet in J['art'].items():
    im = Image.open(os.path.join(kit, sheet['file'])).convert('RGBA')
    assert im.size == (sheet['width'], sheet['height']), (fam, im.size)
    S = np.array(im)
    tex = Image.new('RGBA', (TW, TH), (0, 0, 0, 0))
    items = [d for d in J['items'] if d['family'] == fam]
    assert len(items) == 5, fam
    for di, d in enumerate(items):
        x, y, w, h = d['rect']
        sub = S[y:y + h, x:x + w]
        sp = np.array(Image.open(os.path.join(kit, 'sprites', d['id'] + '.png')).convert('RGBA'))
        assert sp.shape == sub.shape and (sp[:, :, 3] == sub[:, :, 3]).all() and (np.abs(sp.astype(int) - sub.astype(int)) * (sp[:, :, 3:4] > 0)).max() == 0, (d['id'], 'sprite differs from the sheet cut')
        s = min(FW / w, FH / h)
        tw, th = max(1, round(w * s)), max(1, round(h * s))
        col, row = di % COLS, di // COLS
        cw = cx0[col + 1] - cx0[col]
        px, py = cx0[col] + (cw - tw) // 2, row * CH + (CH - th) // 2
        tex.paste(Image.fromarray(sub, 'RGBA').resize((tw, th), Image.LANCZOS), (px, py))
        A = sub[:, :, 3]
        lo = []
        for k in range(21):
            c0, c1 = int(round(max(0, (k / 20 - 0.025) * w))), int(round(min(w, (k / 20 + 0.025) * w)))
            colm = np.nonzero(A[:, c0:max(c1, c0 + 1)].max(axis=1) > 128)[0]
            lo.append(round(float(colm.max() + 1) / h, 3) if len(colm) else -1)
        frames[d['id']] = {'frame': [int(px), int(py), int(tw), int(th)], 'lo': lo}
    arr = np.array(tex); arr[arr[:, :, 3] == 0] = 0; tex = Image.fromarray(arr, 'RGBA')
    key = fam[3:] if fam.startswith('hg_') else fam
    tex.save(os.path.join(out, 'hg-%s.webp' % key), 'WEBP', quality=90, method=6, alpha_quality=100)
    tex.resize((TW // 2, TH // 2), Image.LANCZOS).save(os.path.join(out, 'hg-%s.png' % key), 'PNG', optimize=True)   # (the fallback at half size, as the armour's: rectangles scale by the picture's own width)
    print('hg-%s' % key, os.path.getsize(os.path.join(out, 'hg-%s.webp' % key)), os.path.getsize(os.path.join(out, 'hg-%s.png' % key)), 'bytes', file=sys.stderr)
# the packed frames 24 px apart, inside the texture with 12 px to spare
for fam in J['art']:
    F = [frames[d['id']]['frame'] for d in J['items'] if d['family'] == fam]
    for i, a in enumerate(F):
        assert a[0] >= 12 and a[1] >= 12 and a[0] + a[2] <= TW - 12 and a[1] + a[3] <= TH - 12, (fam, a)
        for b in F[i + 1:]:
            assert a[0] + a[2] + 24 <= b[0] or b[0] + b[2] + 24 <= a[0] or a[1] + a[3] + 24 <= b[1] or b[1] + b[3] + 24 <= a[1], (fam, a, b)
json.dump(frames, open(os.path.join(HERE, 'headgear-fit', 'headgears-40-frames.json'), 'w'), separators=(',', ':'))
R = J['rankOrder']
for d in J['items']:
    f = frames[d['id']]
    row = [d['code'], d['id'], d['name'], d['family'][3:], R.index(d['rarity']), d['style'], d['description'], d['rect'], d['anchor'], d['widthInHeads'], d['eyeBands'], d['armourId'], f['frame'], f['lo']]
    print('  ' + json.dumps(row, ensure_ascii=True) + ',')
