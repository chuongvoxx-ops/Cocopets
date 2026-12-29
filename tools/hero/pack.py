"""v684 HERO: the girl Assassin's model (Cocopets_Assassin_V2_Lite.glb) made into src/js/31y0-hero-model.js.
   python3 -I tools/hero/pack.py model.glb out.js        needs numpy, scipy, Pillow, trimesh + embreex (the soft shadows where things touch, baked a point: vertex byte `occ`)
   python3 -I tools/hero/pack.py boy.glb assets/hero/b1.js b1     (v691: the boy: b1 b3 b5, the same bones, blades and iris; a file beside the page each, fetched when he is worn; his hair's picture goes to the path in argv[4])
   The game's space: x ahead, y her right side, z up, 1 = a tile; the model's (gltf): x her left, y up, z ahead. K: her scale (feet to skull as the first model had it)."""
import sys, json, struct, base64, io
import numpy as np
from PIL import Image
K = 0.95
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); o = 20 + n; B = b[o + 8:o + 8 + struct.unpack('<I', b[o:o + 4])[0]]
CT = {5126: np.float32, 5121: np.uint8, 5123: np.uint16, 5125: np.uint32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; return np.frombuffer(B, CT[a['componentType']], a['count'] * NC[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1).astype(np.float64)
N = J['nodes']; par = {c: i for i, q in enumerate(N) for c in q.get('children', [])}
def qm(q): x, y, z, w = np.array(q) / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def loc(i, tr=None):
    q = dict(N[i]); q.update((tr or {}).get(i, {})); M = np.eye(4); M[:3, :3] = qm(q.get('rotation', [0, 0, 0, 1])) * np.array(q.get('scale', [1, 1, 1])); M[:3, 3] = q.get('translation', [0, 0, 0]); return M
def glob(i, tr=None): M = loc(i, tr); return M if i not in par else glob(par[i], tr) @ M
A = np.array([[0, 0, 1.], [-1, 0, 0], [0, 1, 0]])   # gltf -> the game's space
js = J['skins'][0]['joints']; names = [N[j]['name'] for j in js]; bind = [glob(j) for j in js]; pos = {nm: K * A @ m[:3, 3] for nm, m in zip(names, bind)}
MID = {'Portrait': 0, 'Amber': 1, 'Silk': 2, 'Chestnut': 3, 'Alloy': 4, 'Velvet': 2, 'Aether': 5, 'Corona': 6}
LOOK = sys.argv[3] if len(sys.argv) > 3 else None; BOY = bool(LOOK) and LOOK[0] == 'b'   # an ascension's look ('a3', 'a5'): its body alone; bones, blades and pictures are the first model's
def prims(mi, M, bone=None):
    out = []
    for p in J['meshes'][mi]['primitives']:
        a = p['attributes']; P = acc(a['POSITION']); Nn = acc(a['NORMAL']); P = (M[:3, :3] @ P.T).T + M[:3, 3]; Nn = (np.linalg.inv(M[:3, :3]).T @ Nn.T).T; Nn /= np.maximum(1e-9, np.linalg.norm(Nn, axis=1))[:, None]
        n0 = len(P); C = np.clip(acc(a['COLOR_0'])[:, :3], 0, 1); U = acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else np.zeros((n0, 2)); I = acc(p['indices']).astype(int).reshape(-1, 3)[:, ::-1]
        if bone is None:
            W = acc(a['WEIGHTS_0']); Q = acc(a['JOINTS_0']).astype(int); s = np.argsort(-W, 1)[:, :2]; w = np.take_along_axis(W, s, 1); q = np.take_along_axis(Q, s, 1); wb = w[:, 1] / w.sum(1)
        else: q = np.full((n0, 2), bone); wb = np.zeros(n0)
        out.append(dict(m=MID[J['materials'][p['material']]['name']], P=K * P @ A.T, W=(None if bone is not None or 'WEIGHTS_0' not in a else 1), N=Nn @ A.T, C=C, U=U, I=I, q=q, w=wb))
    return out
if BOY: MID['Chestnut'] = 7   # (his own hair picture)
nid = {q.get('name'): i for i, q in enumerate(N)}
body = prims(N[nid['Assassin']]['mesh'], np.eye(4)); bl = prims(N[nid['Blade_Ivory']]['mesh'], glob(nid['Blade_Ivory']), 0) + prims(N[nid['Blade_Onyx']]['mesh'], glob(nid['Blade_Onyx']), 1)
def occl(ps):
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
    V = np.concatenate([p['P'] for p in ps]); F = []; k = 0
    for p in ps: F.append(p['I'] + k); k += len(p['P'])
    m = trimesh.Trimesh(V, np.concatenate(F), process=False); R = RayMeshIntersector(m); NN = np.concatenate([p['N'] for p in ps]); S = 96; i = np.arange(S) + .5; ph = i * 2.399963; r = np.sqrt(i / S); D0 = np.stack([r * np.cos(ph), r * np.sin(ph), np.sqrt(1 - i / S)], 1); up = np.where(np.abs(NN[:, 2:3]) < .9, [[0, 0, 1.]], [[1., 0, 0]]); T = np.cross(up, NN); T /= np.linalg.norm(T, axis=1)[:, None]; Bt = np.cross(NN, T); O = np.zeros(len(V)); REACH = .16
    for d in D0:
        dr = T * d[0] + Bt * d[1] + NN * d[2]; t = np.full(len(V), 9.); loci, ir, _ = R.intersects_location(V + NN * .0022, dr, multiple_hits=False); t[ir] = np.linalg.norm(loci - (V + NN * .0022)[ir], axis=1); O += np.clip(1 - t / REACH, 0, 1) ** .7
    a = 1 - O / S; k = 0
    for p in ps: p['ao'] = a[k:k + len(p['P'])]; k += len(p['P'])
occl(body); occl(bl)
# ---- v685: her own bones, for what hangs: the tail in five, each scarf end in five, eight panels of skirt, a lock before each ear, the ribbon's ends. Root and the two grips hold no point: they go. 47 in all (a draw takes 48)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def walk(P, n):   # n + 1 points at even steps along a line of points
    P = np.array(P); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return [np.array([np.interp(v, l, P[:, k]) for k in range(3)]) for v in np.linspace(0, l[-1], n + 1)]
def along(P, X):  # how far along the line each point lies, 0..1
    P = np.array(P); L = np.linalg.norm(np.diff(P, axis=0), axis=1); at = np.r_[0, np.cumsum(L)]; best = np.full(len(X), 9.); u = np.zeros(len(X))
    for i in range(len(L)):
        d = P[i + 1] - P[i]; t = np.clip((X - P[i]) @ d / (d @ d), 0, 1); e = np.linalg.norm(X - (P[i] + t[:, None] * d), axis=1); m = e < best; best[m] = e[m]; u[m] = (at[i] + t[m] * L[i]) / at[-1]
    return u
KEEP = [n for n in names if n not in ('Root', 'Grip_R', 'Grip_L') and not n.startswith(('Ponytail', 'Sash'))]; NT = 5; NK = 8
tail = [pos['Ponytail_1'], pos['Ponytail_2'], pos['Ponytail_3'], np.array([-0.395, -0.275, 1.300]), np.array([-0.430, -0.330, 1.200])]; tails = walk(tail, NT)
scf = {s: walk([pos['Sash_%s_1' % s], pos['Sash_%s_2' % s], pos['Sash_%s_3' % s], pos['Sash_%s_3' % s] + (pos['Sash_%s_3' % s] - pos['Sash_%s_2' % s]) * 1.0 + np.array([.02, 0, -.10])], NT) for s in 'RL'}
NEW = KEEP + ['Tail_%d' % (i + 1) for i in range(NT)] + ['Scarf_%s_%d' % (s, i + 1) for s in 'RL' for i in range(NT)] + ['Skirt_%d' % i for i in range(NK)] + ['Lock_R', 'Lock_L', 'Ribbon']; IDX = {n: i for i, n in enumerate(NEW)}; assert len(NEW) <= 48, len(NEW)
at2 = {n: pos[n] for n in KEEP}; at2.update({'Tail_%d' % (i + 1): tails[i] for i in range(NT)}); at2.update({'Scarf_%s_%d' % (s, i + 1): scf[s][i] for s in 'RL' for i in range(NT)})
for i in range(NK): a = i / NK * 2 * np.pi; at2['Skirt_%d' % i] = np.array([np.cos(a) * .085, np.sin(a) * .115, .835])
at2['Lock_R'] = np.array([.075, .150, 1.360]); at2['Lock_L'] = np.array([.075, -.150, 1.360]); at2['Ribbon'] = np.array([-.045, -.095, 1.585])
def comps(p):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, w = np.unique(np.round(p['P'] * 4000).astype(int), axis=0, return_inverse=True); w = w.ravel(); I = w[p['I']]; n = w.max() + 1; g = coo_matrix((np.ones(len(I) * 2), (np.r_[I[:, 0], I[:, 1]], np.r_[I[:, 1], I[:, 2]])), (n, n)); k, l = connected_components(g, False); return k, l[w]
def chain(u, root, first, n):   # soft joints; what lies before the first belongs to the root
    k = u * n - .5; i = np.clip(np.floor(k).astype(int), 0, n - 2); f = np.clip(k - i, 0, 1); a, b, w = first + i, first + i + 1, f; m = k < 0; return np.where(m, root, a), np.where(m, first, b), np.where(m, np.clip(u * n * 2, 0, 1), w)
moved = {}
if LOOK:   # the long coats: whatever hangs from the hips outside the legs goes with the eight panels, cloth and trim alike
    for p in body:
        p['hip'] = np.array([[names[j] == 'Hips' for j in r] for r in p['q']]); p['hip'] = np.where(p['hip'][:, 0], 1 - p['w'], 0) + np.where(p['hip'][:, 1], p['w'], 0)
for p in body:
    q = np.array([[IDX.get(names[j], IDX['Hips'] if names[j] == 'Root' else 0) for j in r] for r in p['q']]); w = p['w'].copy(); k, L = comps(p)
    for c in range(k):
        m = L == c; X = p['P'][m]; lo, hi = X.min(0), X.max(0); J_ = {names[j] for r, ww in zip(p['q'][m], p['w'][m]) for j, v in ((r[0], 1 - ww), (r[1], ww)) if v > .02}; kind = None
        if any(n.startswith('Ponytail') for n in J_): kind = 'tail'; a, b, v = chain(along(tail, X), IDX['Head'], IDX['Tail_1'], NT)
        elif any(n.startswith('Sash') for n in J_): s = 'R' if X[:, 1].mean() > 0 else 'L'; kind = 'scarf'; a, b, v = chain(along(scf[s], X), IDX['Chest'], IDX['Scarf_%s_1' % s], NT)
        elif p['m'] == 2 and 'Hips' in J_ and m.sum() in (98, 40) and .78 < hi[2] < .89 and lo[2] < .72: kind = 'skirt'; an = (np.arctan2(X[:, 1] / 1.2, X[:, 0]) / (2 * np.pi) * NK) % NK; i = np.floor(an).astype(int) % NK; a, b, v = IDX['Skirt_0'] + i, IDX['Skirt_0'] + (i + 1) % NK, an - np.floor(an)
        elif BOY and p['m'] == 2 and J_ == {'Head'} and hi[1] > .28 and lo[1] > .12: kind = 'ribbon'; a = np.full(len(X), IDX['Head']); b = np.full(len(X), IDX['Ribbon']); v = ss(.20, .30, X[:, 1])   # his headband's tails
        elif p['m'] == 3 and J_ == {'Head'} and lo[2] < 1.20 and hi[2] < 1.40 and min(abs(lo[1]), abs(hi[1])) > .10: kind = 'lock'; a = np.full(len(X), IDX['Head']); b = np.full(len(X), IDX['Lock_R' if X[:, 1].mean() > 0 else 'Lock_L']); v = ss(1.365, 1.27, X[:, 2])
        elif p['m'] == 2 and J_ == {'Head'} and lo[1] < -.15 and hi[1] < -.05 and lo[2] < 1.40 and hi[2] < 1.64: kind = 'ribbon'; a = np.full(len(X), IDX['Head']); b = np.full(len(X), IDX['Ribbon']); v = ss(1.60, 1.50, X[:, 2])
        if kind: q[m] = np.stack([a, b], 1); w[m] = v; moved[kind] = moved.get(kind, 0) + 1
    if LOOK and LOOK != 'b1' and p['m'] in (2, 4):
        X = p['P']
        for c in range(k):
            m = L == c; Y_ = X[m]
            if p['hip'][m].mean() < .6 or Y_[:, 2].min() > .78: continue
            g = m & (X[:, 2] < .835) & (np.hypot(X[:, 0], X[:, 1] / 1.2) > .095); an = (np.arctan2(X[:, 1] / 1.2, X[:, 0]) / (2 * np.pi) * NK) % NK; i = np.floor(an).astype(int) % NK; q[g] = np.stack([IDX['Skirt_0'] + i, IDX['Skirt_0'] + (i + 1) % NK], 1)[g]; w[g] = (an - np.floor(an))[g]; moved['coat'] = moved.get('coat', 0) + 1
    p['q'] = q; p['w'] = w
print('hanging pieces', moved, len(NEW), 'bones')
def pack(ps):
    P = np.concatenate([p['P'] for p in ps]); lo, hi = P.min(0), P.max(0); U = np.concatenate([p['U'] for p in ps]); ul, uh = U.min(0), U.max(0) + 1e-9; nv = len(P)
    f = lambda a, t: a.astype(t).tobytes(); F = []; k = 0
    for p in ps: F.append(p['I'] + k); k += len(p['P'])
    F = np.concatenate(F); assert nv < 65536
    raw = f(np.round((P - lo) / (hi - lo) * 65535), '<u2') + f(np.round((U - ul) / (uh - ul) * 65535), '<u2') + f(F.ravel(), '<u2') + f(np.round(np.concatenate([p['N'] for p in ps]) * 127), 'i1') + f(np.round(np.concatenate([p['C'] for p in ps]) ** (1 / 2.2) * 255), 'u1') + f(np.concatenate([p['q'] for p in ps]), 'u1') + f(np.round(np.concatenate([p['w'] for p in ps]) * 255), 'u1') + f(np.round(np.concatenate([p['ao'] for p in ps]) * 255), 'u1') + f(np.concatenate([np.full(len(p['P']), p['m']) for p in ps]), 'u1')
    print(nv, 'points', len(F), 'triangles', len(raw), 'bytes', 'ao', [round(float(p['ao'].mean()), 2) for p in ps]); r = lambda a: [round(float(x), 5) for x in a]
    return dict(n=nv, t=len(F), lo=r(lo), hi=r(hi), ul=r(ul), uh=r(uh), d=base64.b64encode(raw).decode())
if LOOK:   # the aura: the floor's seal and the wisps turn about her (bone 47), the halo and the six blades go with her chest
    ex = []
    for nm in ('Aura_A3', 'Aura_A5', 'Eclipse_Blades'):
        if nm in nid:
            for p in prims(N[nid[nm]]['mesh'], np.eye(4), 0):
                _, L = comps(p); q = np.full((len(p['P']), 2), 47)
                for c in range(L.max() + 1):
                    m = L == c; mid = p['P'][m].mean(0)
                    if nm == 'Eclipse_Blades' or (mid[2] > 1.0 and mid[0] < .1): q[m] = IDX['Chest']
                p['q'] = q; p['ao'] = np.ones(len(q)); ex.append(p)
    print('extras', [(p['m'], len(p['P'])) for p in ex], [([round(float(v), 2) for v in p['P'].min(0)], [round(float(v), 2) for v in p['P'].max(0)]) for p in ex])
    if BOY:
        s = 'window.HERO_BOY=window.HERO_BOY||{};window.HERO_BOY.%s=' % LOOK + json.dumps(dict(body=pack(body + ex)), separators=(',', ':')) + ';\n'; open(sys.argv[2], 'w').write(s); print('file', len(s))
        if len(sys.argv) > 4:
            im = next(q for q in J['images'] if q['name'] == 'Chestnut_Flow'); v = J['bufferViews'][im['bufferView']]; I = Image.open(io.BytesIO(B[v['byteOffset']:v['byteOffset'] + v['byteLength']])).convert('RGB').resize((512, 512), Image.LANCZOS); I.save(sys.argv[4], 'WEBP', quality=84, method=6)
        sys.exit()
    s = '/* ---------- v687 HERO: an ascension of the Assassin, the user\'s own model, packed by tools/hero/pack.py ---------- */\nvar HERO_%s = ' % LOOK.upper() + json.dumps(dict(body=pack(body + ex)), separators=(',', ':')) + ';\n'; open(sys.argv[2], 'w').write(s); print('file', len(s)); sys.exit()
def tex(name, size):
    im = next(q for q in J['images'] if q['name'] == name); v = J['bufferViews'][im['bufferView']]; I = Image.open(io.BytesIO(B[v['byteOffset']:v['byteOffset'] + v['byteLength']])).convert('RGB')
    if I.size != (size, size): I = I.resize((size, size), Image.LANCZOS)
    s = io.BytesIO(); I.save(s, 'WEBP', quality=90, method=6); print(name, len(s.getvalue())); return 'data:image/webp;base64,' + base64.b64encode(s.getvalue()).decode()
r = lambda a: [round(float(x), 5) for x in a]
gb = {s: K * A @ glob(nid[q])[:3, 3] for s, q in (('R', 'Blade_Ivory'), ('L', 'Blade_Onyx'))}; gd = {s: r(A @ (glob(nid[q])[:3, :3] @ np.array([0, 0, -1.]))) for s, q in (('R', 'Blade_Ivory'), ('L', 'Blade_Onyx'))}; gw = {s: r(A @ (glob(nid[q])[:3, :3] @ np.array([1., 0, 0]))) for s, q in (('R', 'Blade_Ivory'), ('L', 'Blade_Onyx'))}
out = dict(k=K, names=NEW, at=[r(at2[q]) for q in NEW], tip=dict(tail=r(tails[-1]), R=r(scf['R'][-1]), L=r(scf['L'][-1])), grip={s: r(v) for s, v in gb.items()}, dir=gd, wide=gw, body=pack(body), blade=pack(bl), tex=[tex('Chestnut_Flow', 512), tex('Amber_Iris', 512)])
if len(sys.argv) > 2:
    s = "/* ---------- v684, v685 HERO · the girl Assassin's model: the user's own Cocopets_Assassin_V2_Lite.glb, packed by tools/hero/pack.py (that file says how). Read by 31y1. ---------- */\nvar HERO_V2 = " + json.dumps(out, separators=(',', ':')) + ';\n'; open(sys.argv[2], 'w').write(s); print('file', len(s))
# ---- her clips as this game's pose words (31y2): the guard out of Idle, checks for Run and Cut
def samp(name, t):
    a = next(q for q in J['animations'] if q['name'] == name); tr = {}
    for c in a['channels']:
        s = a['samplers'][c['sampler']]; T = acc(s['input'])[:, 0]; V = acc(s['output']); i = min(max(0, np.searchsorted(T, t, 'right') - 1), len(T) - 2) if len(T) > 1 else 0; k = 0 if len(T) < 2 else min(1, max(0, (t - T[i]) / (T[i + 1] - T[i]))); u, v = V[i], V[min(i + 1, len(V) - 1)]
        if c['target']['path'] == 'rotation' and u @ v < 0: v = -v
        tr.setdefault(c['target']['node'], {})[c['target']['path']] = u * (1 - k) + v * k
    return tr
def eul(R): return [float(np.arctan2(R[1, 0], R[0, 0])), float(np.arcsin(-np.clip(R[2, 0], -1, 1))), float(np.arctan2(R[2, 1], R[2, 2]))]
def words(name, t):
    tr = samp(name, t); G = {nm: glob(j, tr) for nm, j in zip(names, js)}; D = {nm: A @ G[nm][:3, :3] @ np.linalg.inv(m[:3, :3]) @ A.T for nm, m in zip(names, bind)}; Q = {nm: K * A @ G[nm][:3, 3] for nm in names}
    pr, wr, cr = eul(D['Hips']), eul(D['Hips'].T @ D['Spine']), eul(D['Spine'].T @ D['Chest']); H = eul(D['Head']); sm = [pr[i] + wr[i] + cr[i] for i in range(3)]; nr = [H[0] - .45 * sm[0], H[1] + .13 - .30 * sm[1], H[2] - .25 * sm[2]]
    mid = Q['Chest'] + D['Chest'] @ np.array([0, 0, pos['UpperArm_R'][2] - pos['Chest'][2]]); C = D['Chest'].T; w = dict(root=Q['Hips'] - pos['Hips'], pr=pr, wr=wr, cr=cr, nr=nr)
    for s in 'RL':
        w[s] = C @ (Q['Hand_' + s] - mid); w[s + 'd'] = C @ (D['Hand_' + s] @ np.array(gd[s])); w[s + 'p'] = C @ (Q['Forearm_' + s] - (Q['UpperArm_' + s] + Q['Hand_' + s]) / 2); f = D['Foot_' + s]; e = eul(f); w['f' + s] = [Q['Foot_' + s][0], Q['Foot_' + s][1], Q['Foot_' + s][2] - pos['Foot_' + s][2], e[1], e[0]]
        fa = Q['Hand_' + s] - Q['Forearm_' + s]; w['ang' + s] = [float(np.degrees(np.arccos((fa / np.linalg.norm(fa)) @ (D['Hand_' + s] @ np.array(gd[s])))))]
    print(name, t, {k: [round(float(x), 3) for x in v] for k, v in w.items()})
words('Assassin_Idle', 0.); words('Assassin_Idle', 1.)
for t in (0, .1, .2, .3, .4, .5, .6, .7): words('Assassin_Run', t)
for t in (0, .15, .25, .35, .5): words('Assassin_Cut', t)
for s in 'RL':
    fa = pos['Hand_' + s] - pos['Forearm_' + s]; print('bind angle', s, np.degrees(np.arccos(fa / np.linalg.norm(fa) @ np.array(gd[s]))), 'blade', gd[s], 'wide', gw[s], 'fore', fa)
print({k: r(v) for k, v in pos.items()})
