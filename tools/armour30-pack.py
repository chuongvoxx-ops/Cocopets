#!/usr/bin/env python3
"""Pack the wraparound armour kit's five family sheets into the game's atlases (assets/armour/wrap-<family>.*).

usage: python3 -I tools/armour30-pack.py KIT_DIR [OUT_DIR] [--set 40]
  KIT_DIR: the unpacked kit (armour-30.json + art/<family>-wrap.png, the v3 manifest)
  OUT_DIR: defaults to assets/armour beside this tool
  --set 40 (v601, Armour II): the second kit (armour-40.json: eight families of five outfits, each family's first outfit
  Common or Uncommon, then Rare to Mythic), packed the same way (one 1024 x 1024 texture a family, the same gaps, WebP and
  half-size PNG), its rectangles to tools/armour40-frames.json. The first kit's output is unchanged by this option.

Each kit sheet (about 1500 x 1700, 12 px gutters) holds one family's six outfits, a row each: left shoulder, the whole
chest wrap, right shoulder. They are not powers of two and their gutters are thin once mip-mapped down to battle size.
Each family is repacked into one 1024 x 1024 texture (a power of two: the GPU mip-maps it as it is): the six chest
wraps stacked down the left, the twelve shoulders three to a row on the right, every sprite scaled by the same factor
(the largest that fits) with GAP atlas pixels between sprites and the edge (so mip level 3 still keeps a clear pixel
between neighbours). Saved as WebP (alpha, quality 90) with a half-size PNG fallback. Writes the packed rectangles
(x, y, w, h, top-left origin, atlas pixels) to tools/armour30-frames.json (copied into 03b2b-armour30.js;
see that file). The kit's own rectangles stay the source for every size and aspect the fit uses.
"""
import json, os, sys
from PIL import Image

kit = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'armour')
SET = sys.argv[sys.argv.index('--set') + 1] if '--set' in sys.argv else '30'
assert SET in ('30', '40'), SET
os.makedirs(out, exist_ok=True)
db = json.load(open(os.path.join(kit, 'armour-%s.json' % SET)))
assert db['version'] == 3 and len(db['items']) == int(SET)
S, GAP = 1024, 18
packed = {}
for fam, spec in db['families'].items():
    src = Image.open(os.path.join(kit, spec['file'])).convert('RGBA')
    assert src.size == (spec['width'], spec['height']), (fam, src.size)
    items = [i for i in db['items'] if i['family'] == fam]
    if SET == '30':
        assert [i['rank'] for i in items] == db['ranks']
    else:   # (v601: five a family; read from the data, never from the position)
        assert len(items) == 5 and items[0]['rank'] in ('Common', 'Uncommon') and [i['rank'] for i in items[1:]] == db['ranks'][2:]

    def layout(s):
        rects, y = {}, GAP
        cw = max(round(i['frames']['chest'][2] * s) for i in items)
        for i in items:
            w, h = round(i['frames']['chest'][2] * s), round(i['frames']['chest'][3] * s)
            rects[(i['id'], 'chest')] = [GAP, y, w, h]
            y += h + GAP
        if y > S:
            return None
        x0 = GAP + cw + GAP
        sh = [(i['id'], side, i['frames'][side]) for i in items for side in ('left', 'right')]
        sw = max(round(f[2] * s) for _, _, f in sh)
        shh = max(round(f[3] * s) for _, _, f in sh)
        cols = 3
        for n, (iid, side, f) in enumerate(sh):
            c, r = n % cols, n // cols
            x, yy = x0 + c * (sw + GAP), GAP + r * (shh + GAP)
            if x + sw + GAP > S or yy + shh + GAP > S:
                return None
            rects[(iid, side)] = [x, yy, round(f[2] * s), round(f[3] * s)]
        return rects

    lo, hi = 0.2, 1.0
    for _ in range(40):
        mid = (lo + hi) / 2
        if layout(mid):
            lo = mid
        else:
            hi = mid
    s = lo
    rects = layout(s)
    sheet = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    for (iid, part), r in rects.items():
        it = next(i for i in items if i['id'] == iid)
        x, y, w, h = it['frames'][part]
        piece = src.crop((x, y, x + w, y + h)).resize((r[2], r[3]), Image.LANCZOS)
        sheet.alpha_composite(piece, (r[0], r[1]))
    sheet.save(os.path.join(out, f'wrap-{fam}.webp'), 'WEBP', quality=90, method=6, alpha_quality=95)
    sheet.resize((S // 2, S // 2), Image.LANCZOS).save(os.path.join(out, f'wrap-{fam}.png'), 'PNG', optimize=True)   # (the fallback at half size: rectangles scale by the picture's own width)
    packed[fam] = {'scale': round(s, 5), 'frames': {iid: {p: rects[(iid, p)] for p in ('left', 'chest', 'right')} for iid in [i['id'] for i in items]}}
    print(fam, 'scale %.4f' % s, os.path.getsize(os.path.join(out, f'wrap-{fam}.webp')), os.path.getsize(os.path.join(out, f'wrap-{fam}.png')))
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools', 'armour%s-frames.json' % SET)
json.dump(packed, open(dst, 'w'), separators=(',', ':'))
print('wrote', dst)
