#!/usr/bin/env python3
"""The baked overview put together: the pictures of over-bake.js (one .webp for each 16 x 16 tiles) made smaller and packed, 4 x 4 of them to a file, into assets/forest/<ix>_<iy>.bin,
and what the game must know beforehand written into src/js/30d4-forest-overview.js: which pictures there are, which ground pictures (8 x 8 tiles) hold nothing at all, and a version for the address.
A pack: n (uint32), then n times (ix, iy: uint16, length: uint32), then the pictures one after another; little endian.
  python3 -I tools/forest/over-pack.py <scratch dir> [pixels a tile, 24] [quality, 42] [quality of the cover, 25]"""
import base64, hashlib, io, os, struct, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); SRC = os.path.join(ROOT, 'src/js/30d4-forest-overview.js'); OUT = os.path.join(ROOT, 'assets/forest')
src = sys.argv[1]; PX = int(sys.argv[2]) if len(sys.argv) > 2 else 24; Q = int(sys.argv[3]) if len(sys.argv) > 3 else 42; AQ = int(sys.argv[4]) if len(sys.argv) > 4 else 25
TW, TH, CW, CH = 41, 44, 82, 88
there = bytearray((TW * TH + 7) // 8); paint = bytearray((CW * CH + 7) // 8); packs = {}; total = 0; unseen = 0
for iy in range(TH):
    for ix in range(TW):
        f = os.path.join(src, '%d_%d.webp' % (ix, iy)); none = os.path.join(src, '%d_%d.none' % (ix, iy))
        if not os.path.exists(f):
            if not os.path.exists(none):   # (never seen: the game paints there as before, should it ever have to)
                for j in range(2):
                    for i in range(2):
                        n = (iy * 2 + j) * CW + ix * 2 + i
                        if ix * 2 + i < CW and iy * 2 + j < CH: paint[n >> 3] |= 1 << (n & 7); unseen += 1
            continue
        im = Image.open(f).convert('RGBA'); a = im.getchannel('A'); s = im.width // 2; some = False
        for j in range(2):
            for i in range(2):
                cx, cy = ix * 2 + i, iy * 2 + j
                if cx >= CW or cy >= CH or a.crop((i * s, j * s, i * s + s, j * s + s)).getextrema()[1] <= 2: continue
                n = cy * CW + cx; paint[n >> 3] |= 1 << (n & 7); some = True
        if not some: continue
        # (made smaller with its colours weighed by their cover, or the empty air's black would bleed into every edge)
        im = im.convert('RGBa').resize((16 * PX, 16 * PX), Image.LANCZOS).convert('RGBA'); b = io.BytesIO(); im.save(b, 'WEBP', quality=Q, method=6, alpha_quality=AQ)
        n = iy * TW + ix; there[n >> 3] |= 1 << (n & 7); packs.setdefault((ix >> 2, iy >> 2), []).append((ix, iy, b.getvalue()))
os.makedirs(OUT, exist_ok=True)
for n in os.listdir(OUT):
    if n.endswith('.bin'): os.unlink(os.path.join(OUT, n))
h = hashlib.sha256(); most = 0
for (a, b), L in sorted(packs.items()):
    d = struct.pack('<I', len(L)) + b''.join(struct.pack('<HHI', x, y, len(p)) for x, y, p in L) + b''.join(p for _, _, p in L)
    open(os.path.join(OUT, '%d_%d.bin' % (a, b)), 'wb').write(d); h.update(d); total += len(d); most = max(most, len(d))
line = "const DATA = { v: '%s', px: %d, there: '%s', paint: '%s' };" % (h.hexdigest()[:8], PX, base64.b64encode(bytes(there)).decode(), base64.b64encode(bytes(paint)).decode())
s = open(SRC, encoding='utf8').read(); a = s.index('/*<AF-OVER-DATA>*/') + len('/*<AF-OVER-DATA>*/'); b = s.index('/*</AF-OVER-DATA>*/'); open(SRC, 'w', encoding='utf8').write(s[:a] + ' ' + line + ' ' + s[b:])
print('%d pictures in %d packs, %.1f MB in all, the largest %d KB; ground pictures with something on them: %d, never seen: %d, of %d' % (sum(len(L) for L in packs.values()), len(packs), total / 1e6, most // 1024, sum(bin(v).count('1') for v in paint) - unseen, unseen, CW * CH))
