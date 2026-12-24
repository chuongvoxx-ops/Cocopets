import sys
from PIL import Image, ImageDraw
out, cols, z, fs = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4:]
L = [Image.open(f).convert('RGB') for f in fs]; L = [i.resize((max(1, int(i.width * z)), max(1, int(i.height * z)))) for i in L]; w = max(i.width for i in L); h = max(i.height for i in L); r = -(-len(L) // cols)
S = Image.new('RGB', (cols * (w + 4), r * (h + 4)))
for k, i in enumerate(L):
    x, y = (k % cols) * (w + 4), (k // cols) * (h + 4); S.paste(i, (x, y)); ImageDraw.Draw(S).text((x + 6, y + 6), str(k + 1), fill='white', stroke_width=2, stroke_fill='black', font_size=22)
S.save(out, quality=86)
