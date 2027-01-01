"""v735 HERO: the Dragoon's pictures for the menus, made from the user's own FULL models in our studio.   python3 -I tools/hero/pics-dragoon.py <scratch dir> <uploads dir> assets/hero [g1 g3 ...]
   Each Full model is packed into the scratch dir (pack-dragoon.py; never into the repo), stood in DRAGOON_MOVES' film `pose` by tests/_dragoon-stage.sh (FULL=scratch, floor clear) at twice the size, then cut:
   dragoon-<g|b><1|3|5>.webp the whole figure (cut to what is seen, some 1000 high), dragoon-face-<..>.webp 192 x 192: head and shoulders on a cold dark ground, framed as the Dancer's. """
import sys, glob, os, subprocess, json
import numpy as np
from PIL import Image
D, U, O = sys.argv[1:4]; HERE = os.path.dirname(os.path.abspath(__file__)); SRC = dict(g1='4a26618b', g3='de6b3944', g5='8465e2a1', b1='5766ca89', b3='e0deeb6d', b5='f0b4e0c7'); PX, W, H, FOOT = 900, 2040, 2080, .975
GR = {'1': ((70, 104, 158), (16, 26, 58)), '3': ((48, 100, 176), (10, 24, 62)), '5': ((58, 128, 200), (10, 22, 66))}
for k in sys.argv[4:] or SRC:
    if not os.path.exists('%s/dragoon-%s.js' % (D, k)): subprocess.run([sys.executable, '-I', HERE + '/pack-dragoon.py', glob.glob('%s/%s-*' % (U, SRC[k]))[0], '%s/dragoon-%s.js' % (D, k), k], check=True)
    arg = dict(look=k, cols=1, px=PX, W=W, H=H, foot=FOOT, floor='clear', ink=.45, cells=[dict(act='pose', u=1, yaw=1.30, pitch=6)]); subprocess.run([HERE + '/../../tests/_dragoon-stage.sh', '%s/pic.png' % D, json.dumps(arg)], check=True, env=dict(os.environ, FULL=D, LOOKS=k))
    im = Image.open('%s/pic-a.png' % D).convert('RGBA'); a = np.array(im.getchannel('A')); ys, xs = np.where(a > 10); f = im.crop((xs.min() - 6, ys.min() - 6, xs.max() + 7, ys.max() + 7)); s = 1000 / f.height; f = f.resize((round(f.width * s), 1000), Image.LANCZOS); f.save('%s/dragoon-%s.webp' % (O, k), quality=86, alpha_quality=88, method=6)
    # the face: middle of the head 1.36 units over the floor
    x, y, r = W // 2 + 14, round(H * FOOT - 1.36 * PX), round(.345 * PX); n = 384; q = Image.new('RGBA', (2 * r, 2 * r)); q.paste(im, (r - x, r - y)); q = q.resize((n, n), Image.LANCZOS); yy, xx = np.mgrid[0:n, 0:n] / (n - 1.); d = np.clip(np.hypot(xx - .42, yy - .38) / .85, 0, 1)[..., None]; c = np.array(GR[k[1]][0]) * (1 - d) + np.array(GR[k[1]][1]) * d; bg = Image.fromarray(np.dstack([c, np.full((n, n), 255)]).astype(np.uint8), 'RGBA'); bg.alpha_composite(q); bg.convert('RGB').resize((192, 192), Image.LANCZOS).save('%s/dragoon-face-%s.webp' % (O, k), quality=88, method=6)
    print(k, f.size, os.path.getsize('%s/dragoon-%s.webp' % (O, k)), os.path.getsize('%s/dragoon-face-%s.webp' % (O, k)))
