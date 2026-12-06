# v482 KE: previews (jpg, under 1800 px tall) from shots/v482-KE: python3 tests/_ke-prev.py NAME tag-scene [tag-scene ...] -> /home/claude/work/prev/v482-KE-NAME.jpg
import sys, os
from PIL import Image, ImageDraw
D = os.path.join(os.path.dirname(__file__), '..', 'shots', 'v482-KE'); name = sys.argv[1]; items = [a for a in sys.argv[2:] if os.path.exists(os.path.join(D, a + '.png'))]
H = 820; ims = []
for a in items:
    im = Image.open(os.path.join(D, a + '.png')).convert('RGB'); w = int(im.width * H / im.height); ims.append((a, im.resize((w, H))))
if not ims: sys.exit('no shots')
W = sum(im.width for _, im in ims) + 8 * (len(ims) - 1); out = Image.new('RGB', (W, H + 24), (16, 10, 14)); d = ImageDraw.Draw(out); x = 0
for a, im in ims: out.paste(im, (x, 24)); d.text((x + 4, 5), a, fill=(240, 220, 210)); x += im.width + 8
os.makedirs('/home/claude/work/prev', exist_ok=True); p = '/home/claude/work/prev/v482-KE-%s.jpg' % name; out.save(p, quality=86); print(p, out.size)
