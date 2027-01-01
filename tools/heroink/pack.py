# the two films of ink smoke -> src/js/31y9a0-hero-smoke-film.js.  python3 pack.py burst.f plume.f out.js   (grey = how much moon is on it, alpha = how thick)
import numpy as np, sys, io, base64
from PIL import Image, ImageFilter
def load(f, h, w): return np.fromfile(f, np.float32).reshape(-1, h, w, 3)
def atlas(F, cols):
    n, h, w, _ = F.shape; A = np.zeros((-(-n // cols) * h, cols * w, 2), np.float32)
    for i in range(n): A[i // cols * h:i // cols * h + h, i % cols * w:i % cols * w + w] = F[i]
    return A
def edge(F, m, top):  # soft before the picture ends
    n, h, w, _ = F.shape; x = np.clip(np.minimum(np.arange(w), w - 1 - np.arange(w)) / m, 0, 1); y = np.clip((h - 1 - np.arange(h)) / 6., 0, 1) * np.clip(np.arange(h) / top, 0, 1); F[..., 1] *= (x * x * (3 - 2 * x))[None, None] * (y * y * (3 - 2 * y))[None, :, None]; return F
def pic(A, q, aq):
    l = np.clip(A[..., 0], 0, 1) ** .62; a = np.clip(A[..., 1], 0, 1); a[a < .010] = 0; g = (l * 255 + .5).astype(np.uint8); im = Image.fromarray(np.dstack([g, g, g, (a * 255 + .5).astype(np.uint8)]), 'RGBA'); b = io.BytesIO(); im.save(b, 'WEBP', quality=q, alpha_quality=aq, method=6); print(A.shape, len(b.getvalue())); return base64.b64encode(b.getvalue()).decode()
B = load(sys.argv[1], 178, 256); B = edge(np.stack([B[..., 1], B[..., 0]], -1), 14, 14)
P = load(sys.argv[2], 256, 112)[::2]; n = 16; P = np.stack([P[..., 1], P[..., 0]], -1); f = 4; L = P[:n].copy()
for i in range(f): k = (i + 1) / (f + 1); L[n - f + i] = P[n - f + i] * (1 - k) + P[0] * k   # (its end melts into its beginning)
L = edge(L, 10, 70)
open(sys.argv[3], 'w').write('/* ---------- HERO_SMOKE · two films of simulated ink smoke for the Assassin (tools/heroink/smoke.c, pack.py): burst, 24 moments of it thrown out low over a floor; plume, 16 of a column that loops. Grey: how much of the moon is on it; alpha: how thick ---------- */\nvar HERO_SMOKE = { burst: { w: 256, h: 178, n: 24, cols: 6, src: "data:image/webp;base64,' + pic(atlas(B, 6), 46, 40) + '" }, plume: { w: 112, h: 256, n: 16, cols: 8, src: "data:image/webp;base64,' + pic(atlas(L, 8), 46, 40) + '" } };\n')
