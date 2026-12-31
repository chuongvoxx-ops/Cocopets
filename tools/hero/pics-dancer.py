"""v723 HERO: the Dancer's pictures for the menus, cut from the user's own renders (transparent PNGs of his pack).   python3 -I tools/hero/pics-dancer.py /mnt/user-data/uploads assets/hero
   dancer-<g|b><1|3|5>.webp the whole figure (cut to what is seen), dancer-face-<..>.webp 192 x 192: head and shoulders on a warm dark ground, as the Assassin's faces are framed. """
import sys, glob, os
import numpy as np
from PIL import Image
U, O = sys.argv[1:3]; FULL = dict(g1='9deb8fb4', g3='3580a59a', g5='e020583c', b1='48ff7771', b3='50ad4d9a', b5='633e3a79'); HEAD = dict(g5='69e03ea2', b5='b79afbbb')
# the square of a face: middle x, middle y, half its side (px of the picture it is cut from)
BOX = dict(g1=(505, 235, 158), g3=(505, 235, 158), b1=(500, 240, 158), b3=(500, 240, 158), g5=(540, 480, 430), b5=(500, 480, 440)); GR = {'1': ((150, 46, 44), (52, 18, 34)), '3': ((176, 74, 30), (58, 18, 26)), '5': ((196, 60, 40), (70, 14, 30))}
for k, i in FULL.items():
    im = Image.open(glob.glob('%s/%s-*' % (U, i))[0]).convert('RGBA'); a = np.array(im.getchannel('A')); ys, xs = np.where(a > 10); f = im.crop((xs.min() - 4, ys.min() - 4, xs.max() + 5, ys.max() + 5)); f.save('%s/dancer-%s.webp' % (O, k), quality=86, alpha_quality=88, method=6)
    h = Image.open(glob.glob('%s/%s-*' % (U, HEAD[k]))[0]).convert('RGBA') if k in HEAD else im; x, y, r = BOX[k]; n = 384; q = Image.new('RGBA', (2 * r, 2 * r)); q.paste(h, (r - x, r - y)); q = q.resize((n, n), Image.LANCZOS); yy, xx = np.mgrid[0:n, 0:n] / (n - 1.); d = np.clip(np.hypot(xx - .42, yy - .38) / .85, 0, 1)[..., None]; c = np.array(GR[k[1]][0]) * (1 - d) + np.array(GR[k[1]][1]) * d; bg = Image.fromarray(np.dstack([c, np.full((n, n), 255)]).astype(np.uint8), 'RGBA'); bg.alpha_composite(q); bg.convert('RGB').resize((192, 192), Image.LANCZOS).save('%s/dancer-face-%s.webp' % (O, k), quality=88, method=6)
    print(k, f.size, os.path.getsize('%s/dancer-%s.webp' % (O, k)), os.path.getsize('%s/dancer-face-%s.webp' % (O, k)))
