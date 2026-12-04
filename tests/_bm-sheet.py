# (v478 BM) before (HEAD, the 2D brood) | after (GPU brood) contact sheets from the in-game photos (tests/_bm-shots.js), one per moment
# (idle, attacking, struck/slain), and the studio sheets stacked; jpg previews for review.
# usage: python3 tests/_bm-sheet.py [dpr 3] [stages 0,4,6] [prev dir]
#   -> shots/v478-BM/sheet-{idle,atk,die}-d3.png, studio/studio-all.png, <prev>/v478-BM-*.jpg
import sys, os
from PIL import Image, ImageDraw, ImageFont
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shots', 'v478-BM')
dpr = sys.argv[1] if len(sys.argv) > 1 else '3'
stages = (sys.argv[2] if len(sys.argv) > 2 else '0,4,6').split(',')
PREV = sys.argv[3] if len(sys.argv) > 3 else None
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
except Exception: F = ImageFont.load_default()
CW = 420
LAND = {'0': 'Outer Cloister + Veil', '4': 'Calcite Courtyard + Witness', '6': 'Ritual Avenue + Basalt'}
WHAT = {'idle': 'idle / poses', 'atk': 'attacking', 'die': 'struck and slain'}
out = []
for mom in ('idle', 'atk', 'die'):
    rows = []
    for s in stages:
        pair = []
        for tag in ('before', 'after'):
            p = os.path.join(D, tag, f'{tag}-{mom}-d{dpr}-s{s}.png')
            if not os.path.exists(p): pair.append(None); continue
            im = Image.open(p).convert('RGB'); W, H = im.size
            im = im.crop((0, int(H * 0.2), W, int(H * 0.8)))
            im = im.resize((CW, int(im.size[1] * CW / im.size[0])), Image.LANCZOS); pair.append((tag, im))
        rows.append((s, pair))
    h = max((p[1].size[1] for _, pr in rows for p in pr if p), default=100)
    sheet = Image.new('RGB', (CW * 2 + 30, (h + 34) * len(rows) + 10), (16, 14, 18)); d = ImageDraw.Draw(sheet)
    for i, (s, pair) in enumerate(rows):
        y = 10 + i * (h + 34)
        for j, p in enumerate(pair):
            if not p: continue
            tag, im = p; x = 10 + j * (CW + 10); sheet.paste(im, (x, y + 26)); d.text((x + 4, y + 2), f'{"2D (HEAD)" if tag == "before" else "GPU (v478)"} {WHAT[mom]}, stage {s}', fill=(240, 232, 220), font=F)
    o = os.path.join(D, f'sheet-{mom}-d{dpr}.png'); sheet.save(o); out.append(o); print(o)
st = [os.path.join(D, 'studio', f'studio-{t}{sfx}.png') for t in ('calciteleech', 'witnessscarab', 'brokensentinel') for sfx in ('-cloister', '-sanctuary')]
ims = [Image.open(p).convert('RGB') for p in st if os.path.exists(p)]
if ims:
    W = max(i.size[0] for i in ims); Hh = sum(i.size[1] for i in ims); A = Image.new('RGB', (W, Hh), (16, 14, 18)); y = 0
    for i in ims: A.paste(i, (0, y)); y += i.size[1]
    A.save(os.path.join(D, 'studio', 'studio-all.png')); print(os.path.join(D, 'studio', 'studio-all.png')); out.append(os.path.join(D, 'studio', 'studio-all.png'))
if PREV:
    os.makedirs(PREV, exist_ok=True)
    for o, name in zip(out, ['idle', 'atk', 'die', 'studio']):
        im = Image.open(o).convert('RGB'); W, H = im.size; k = min(1.0, 1780 / H, 2400 / W)
        if k < 1: im = im.resize((int(W * k), int(H * k)), Image.LANCZOS)
        p = os.path.join(PREV, f'v478-BM-{name}.jpg'); im.save(p, quality=86); print(p)
