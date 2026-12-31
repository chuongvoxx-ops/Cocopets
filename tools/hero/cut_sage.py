"""v723 THE SAGE: the portraits for the menus, cut from the user's own costume sheets (three pictures, the boy left, the girl right, on a dark ground)
   python3 -I tools/hero/cut_sage.py <sheet I> <sheet III> <sheet V> <out dir>      -> sage-{g,b}{1,3,5}.webp (whole, clear ground) and sage-{g,b}{1,3,5}-face.webp (192 px, the sheet's own ground)
   The ground is a smooth dark colour: fitted, then everything that differs from it only by light laid on it (the halo's rays, the mist at the feet, the lens's glow) keeps just that light; what lies inside an edge is solid."""
import sys, os
import numpy as np, cv2
from scipy import ndimage as nd
S, OUT = sys.argv[1:4], sys.argv[4]
FACE = {('1', 'b'): (400, 185, 175), ('1', 'g'): (1075, 200, 175), ('3', 'b'): (425, 195, 180), ('3', 'g'): (1125, 215, 180), ('5', 'b'): (400, 195, 185), ('5', 'g'): (1135, 215, 185)}
for look, f in zip('135', S):
    I = cv2.imdecode(np.fromfile(f, np.uint8), cv2.IMREAD_COLOR)[:, :, ::-1].astype(np.float32); H, W = I.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(np.float32); X = x / W * 2 - 1; Y = y / H * 2 - 1
    A = np.stack([np.ones_like(X), X, Y, X * X, Y * Y, X * Y, Y ** 3, X * X * Y, X ** 4, Y ** 4], -1); m = I.max(2) < np.percentile(I.max(2), 45)
    for _ in range(12):
        s = np.flatnonzero(m.ravel())[::7]; k = np.linalg.lstsq(A.reshape(-1, 10)[s], I.reshape(-1, 3)[s], rcond=None)[0]; B = A @ k; d = np.abs(I - B).max(2); m = d < 9
    G = cv2.GaussianBlur(I, (0, 0), 0.7); g = np.sqrt(sum(cv2.Sobel(G[:, :, c], cv2.CV_32F, 1, 0) ** 2 + cv2.Sobel(G[:, :, c], cv2.CV_32F, 0, 1) ** 2 for c in range(3))) / 8
    calm = nd.binary_opening(d < 11, iterations=1); lab, n = nd.label(calm); size = nd.sum(calm, lab, range(1, n + 1)); seed = np.isin(lab, 1 + np.flatnonzero(size > 140))
    """ light on the ground: from the bare ground on over whatever rises softly """; soft = (g < 5.5) & ((I - B).min(2) > -9); glow = nd.binary_propagation(seed, mask=soft | seed)
    al = np.clip(((I - B) / np.maximum(255 - B, 1)).max(2) * 1.12, 0, 1); al = np.where(d < 7, al * np.clip((d - 3) / 4, 0, 1), al)
    """ inside an edge: solid; the edge itself (2 px) by its light or its distance from the ground """; far = nd.distance_transform_edt(~glow); """ thin light alone in the ground (rays, sparks): never solid """; core = nd.binary_opening(~glow, iterations=4); body = nd.binary_dilation(core, iterations=6) & ~glow
    edge = np.clip((far - 0.6) / 1.6, 0, 1); a = np.where(body, np.maximum(al, edge), al); a[glow] = al[glow]
    C = np.where(a[..., None] > 0.004, (I - B * (1 - a[..., None])) / np.maximum(a[..., None], 0.02), 0); C = np.clip(C, 0, 255); P = np.dstack([C, a * 255])
    """ apart: the column with the least on it """; col = a[:, W * 40 // 100:W * 60 // 100].sum(0); cut = W * 40 // 100 + int(np.argmin(cv2.GaussianBlur(col[None], (0, 0), 6)[0])); lb, n = nd.label(a > 0.25)
    for who, x0, x1 in (('b', 0, cut), ('g', cut, W)):
        Q = P[:, x0:x1].copy(); v = Q[..., 3] > 40; ys, xs = np.flatnonzero(v.sum(1) > 2), np.flatnonzero(v.sum(0) > 2); Q = Q[max(0, ys[0] - 6):ys[-1] + 7, max(0, xs[0] - 6):xs[-1] + 7]
        from PIL import Image; im = Image.fromarray(np.round(Q).astype(np.uint8), 'RGBA'); p = os.path.join(OUT, f'sage-{who}{look}.webp'); im.save(p, 'WEBP', quality=88, alpha_quality=90, method=6)
        cx, cy, r = FACE[(look, who)]; h = Image.fromarray(I.astype(np.uint8)).crop((cx - r, cy - r, cx + r, cy + r)).resize((192, 192), Image.LANCZOS); h.save(os.path.join(OUT, f'sage-{who}{look}-face.webp'), 'WEBP', quality=86, method=6); print(p, im.size, os.path.getsize(p))
