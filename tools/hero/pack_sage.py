"""v723 THE SAGE: the user's own models (Sage_{Female,Male}_A{1,3,5}_*_Lite.glb), packed small: one file a look and avatar beside the page, fetched when worn.
   python3 -I tools/hero/pack_sage.py <Lite.glb> <out.js> <key: g1 g3 g5 b1 b3 b5> [Full.glb]       needs numpy, scipy, Pillow, trimesh + embreex
   Full.glb: the same look's Full model: where the Lite one has lost points between two colours (a red feather with a gold rim: four points a cut instead of eight, so the gold ran over the red), its large triangles are cut in four, twice, and the new points ask the Full model for their colour
   python3 -I tools/hero/pack_sage.py clips <any of them> <src/js/31yl0-sage-clips.js>        his eight clips, the rest places of the bones, the iris: the same in all six, once in the page
   python3 -I tools/hero/pack_sage.py --full <Full.glb> <out.js> <key>                             the same out of a Full model (for the stills only: never shipped)
   The game's space: x ahead, y the right side, z up, 1 = a tile; the model's (gltf): x left, y up, z ahead. K as the Assassin's: the same skeleton.
   A clip's turn is kept as what a joint has turned since its rest, seen from its parent, in the BODY's axes: at rest all are nothing, so our own poses are laid over his by simple words.
   What hangs has bones of our own (his 36 joints: 15 hold no point in any look): eight strips of skirt and train in two lengths, the cape's two fans, the panel on the back, the sleeves' lower half, the plume, the jewels at the hat.
   Free byte: how far a point flutters (cloth, plume). The vertex bytes: see `enc`; the reader is 31yl1 (unpack). """
import sys, json, struct, base64, io
import numpy as np
from PIL import Image
K = 0.95
argv = sys.argv[1:]; FULL = argv[0] == '--full'
if FULL: argv = argv[1:]
CLIPS = argv[0] == 'clips'; SRC = argv[1] if CLIPS else argv[0]
b = open(SRC, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); o = 20 + n; B = b[o + 8:o + 8 + struct.unpack('<I', b[o:o + 4])[0]]
CT = {5126: np.float32, 5121: np.uint8, 5123: np.uint16, 5125: np.uint32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; q = np.frombuffer(B, CT[a['componentType']], a['count'] * NC[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1).astype(np.float64)
    return q / {5121: 255., 5123: 65535.}[a['componentType']] if a.get('normalized') else q
N = J['nodes']; par = {c: i for i, q in enumerate(N) for c in q.get('children', [])}
def qm(q): x, y, z, w = np.array(q) / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def mq(M):
    t = np.trace(M)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(M[2, 1] - M[1, 2]) / s, (M[0, 2] - M[2, 0]) / s, (M[1, 0] - M[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(M))); j = (i + 1) % 3; k = (i + 2) % 3; s = np.sqrt(1 + M[i, i] - M[j, j] - M[k, k]) * 2; q = [0, 0, 0, 0]; q[i] = s / 4; q[j] = (M[j, i] + M[i, j]) / s; q[k] = (M[k, i] + M[i, k]) / s; q[3] = (M[k, j] - M[j, k]) / s
    q = np.array(q); return q / np.linalg.norm(q) * (1 if q[3] >= 0 else -1)
def loc(i, tr=None):
    q = dict(N[i]); q.update((tr or {}).get(i, {})); M = np.eye(4); M[:3, :3] = qm(q.get('rotation', [0, 0, 0, 1])) * np.array(q.get('scale', [1, 1, 1])); M[:3, 3] = q.get('translation', [0, 0, 0]); return M
def glob(i, tr=None): M = loc(i, tr); return M if i not in par else glob(par[i], tr) @ M
A = np.array([[0, 0, 1.], [-1, 0, 0], [0, 1, 0]])   # gltf -> the game's space
js = J['skins'][0]['joints']; names = [N[j]['name'] for j in js]; bind = {nm: glob(j) for nm, j in zip(names, js)}; pos = {nm: K * A @ m[:3, 3] for nm, m in bind.items()}
r5 = lambda a: [round(float(x), 5) for x in a]; b64 = lambda raw: base64.b64encode(raw).decode()
# his joints that carry something, each with the nearest of them above it
TREE = [('Hips', None), ('Spine', 'Hips'), ('Chest', 'Spine'), ('Neck', 'Chest'), ('Head', 'Neck'), ('Ponytail_1', 'Head'), ('Ponytail_2', 'Ponytail_1'), ('Ponytail_3', 'Ponytail_2')] + [(n + '_' + s, p if p == 'Chest' or p == 'Hips' else p + '_' + s) for s in 'RL' for n, p in (('UpperArm', 'Chest'), ('Forearm', 'UpperArm'), ('Drape', 'Forearm'), ('Hand', 'Forearm'), ('Thigh', 'Hips'), ('Shin', 'Thigh'), ('Foot', 'Shin'))]
def image(name, size, q=90, mode='RGB'):
    im = next(i for i in J['images'] if i['name'].startswith(name)); v = J['bufferViews'][im['bufferView']]; I = Image.open(io.BytesIO(B[v['byteOffset']:v['byteOffset'] + v['byteLength']])).convert(mode)
    if I.size != (size, size): I = I.resize((size, size), Image.LANCZOS)
    s = io.BytesIO(); I.save(s, 'WEBP', quality=q, method=6); print('  ', name, I.size, len(s.getvalue())); return 'data:image/webp;base64,' + b64(s.getvalue())
if CLIPS:
    def samp(a, t):
        tr = {}
        for c in a['channels']:
            s = a['samplers'][c['sampler']]; T = acc(s['input'])[:, 0]; V = acc(s['output']); i = min(max(0, np.searchsorted(T, t, 'right') - 1), len(T) - 2) if len(T) > 1 else 0; k = 0 if len(T) < 2 else min(1, max(0, (t - T[i]) / (T[i + 1] - T[i]))); u, v = V[i], V[min(i + 1, len(V) - 1)]
            if c['target']['path'] == 'rotation' and u @ v < 0: v = -v
            tr.setdefault(c['target']['node'], {})[c['target']['path']] = u * (1 - k) + v * k
        return tr
    out = {}; nid = {q.get('name'): i for i, q in enumerate(N)}
    for a in J['animations']:
        D = max(J['accessors'][s['input']]['max'][0] for s in a['samplers']); F = int(round(D * 30)) + 1; Q = np.zeros((F, len(TREE) + 1, 4)); P = np.zeros((F, 6))
        for f in range(F):
            tr = samp(a, f / (F - 1) * D); G = {nm: glob(nid[nm], tr) for nm in names}; un = lambda M: M / np.linalg.norm(M, axis=0); W = {nm: A @ un(G[nm][:3, :3]) @ np.linalg.inv(un(bind[nm][:3, :3])) @ A.T for nm in names}
            for i, (nm, p) in enumerate(TREE):
                q = mq((W[p].T if p else np.eye(3)) @ W[nm]); Q[f, i] = q if f == 0 or q @ Q[f - 1, i] >= 0 else -q
            q = mq(W['Satellite']); Q[f, -1] = q if f == 0 or q @ Q[f - 1, -1] >= 0 else -q; P[f, :3] = K * A @ G['Hips'][:3, 3] - pos['Hips']; P[f, 3:] = K * A @ G['Satellite'][:3, 3] - pos['Satellite']
        live = [i for i in range(len(TREE) + 1) if np.abs(Q[:, i] - np.array([0, 0, 0, 1.])).max() > 1e-3]; out[a['name'][5:].lower()] = dict(d=round(D, 4), n=F, j=live, q=b64(np.round(Q[:, live] * 32767).astype('<i2').tobytes()), p=b64(np.round(P * 20000).astype('<i2').tobytes())); print(a['name'], D, F, len(live), 'P', np.abs(P).max(0).round(3))
    s = "/* ---------- v723 THE SAGE: the user's own eight clips, the rest places of the bones and the amber iris: the same in all six models (tools/hero/pack_sage.py clips). Read by 31yl1. ---------- */\nvar SAGE_CLIPS = " + json.dumps(dict(k=K, tree=[[a, [t[0] for t in TREE].index(p) if p else -1] for a, p in TREE], at={nm: r5(pos[nm]) for nm in [t[0] for t in TREE] + ['Satellite', 'Grip_L', 'Grip_R', 'Toe_R', 'Toe_L']}, clips=out, iris=image('Amber_Iris', 512, 86)), separators=(',', ':')) + ';\n'; open(argv[2], 'w').write(s); print('file', len(s)); sys.exit()

KEY = argv[2]; LOOK = KEY[1]; GIRL = KEY[0] == 'g'
MID = {'Portrait': 0, 'Amber': 1, 'Silk': 2, 'Chestnut': 3, 'Alloy': 4, 'Weave': 5, 'Brocade': 6, 'Gilt': 7, 'Enamel': 8, 'Glow': 9, 'Crystal': 10}
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def prims(mi):
    out = []
    for p in J['meshes'][mi]['primitives']:
        a = p['attributes']; P = acc(a['POSITION']); Nn = acc(a['NORMAL']); Nn /= np.maximum(1e-9, np.linalg.norm(Nn, axis=1))[:, None]; mt = J['materials'][p['material']]; n0 = len(P)
        C = np.clip(acc(a['COLOR_0'])[:, :3], 0, 1) if 'COLOR_0' in a else np.tile(np.clip(np.array(mt.get('emissiveFactor') or mt['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1, 1]))[:3], 0, 1), (n0, 1)); U = acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else np.zeros((n0, 2)); I = acc(p['indices']).astype(int).reshape(-1, 3)
        W = acc(a['WEIGHTS_0']); Q = acc(a['JOINTS_0']).astype(int); W = W / W.sum(1)[:, None]; s = np.argsort(-W, 1)[:, :2]; w = np.take_along_axis(W, s, 1); q = np.take_along_axis(Q, s, 1)
        out.append(dict(m=MID[mt['name']], P=P, N=Nn, C=C, U=U, I=I, q=q, w=w[:, 1] / w.sum(1), fl=np.zeros(n0)))
    return out
def comps(p):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, w = np.unique(np.round(p['P'] * 4000).astype(int), axis=0, return_inverse=True); w = w.ravel(); I = w[p['I']]; n = w.max() + 1; g = coo_matrix((np.ones(len(I) * 2), (np.r_[I[:, 0], I[:, 1]], np.r_[I[:, 1], I[:, 2]])), (n, n)); k, l = connected_components(g, False); return k, l[w]
def occl(ps):
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
    V = np.concatenate([p['P'] for p in ps]); F = []; k = 0
    for p in ps: F.append(p['I'] + k); k += len(p['P'])
    m = trimesh.Trimesh(V, np.concatenate(F), process=False); R = RayMeshIntersector(m); NN = np.concatenate([p['N'] for p in ps]); S = 96; i = np.arange(S) + .5; ph = i * 2.399963; r = np.sqrt(i / S); D0 = np.stack([r * np.cos(ph), r * np.sin(ph), np.sqrt(1 - i / S)], 1); up = np.where(np.abs(NN[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); T = np.cross(up, NN); T /= np.linalg.norm(T, axis=1)[:, None]; Bt = np.cross(NN, T); O = np.zeros(len(V)); REACH = .17
    for d in D0:
        dr = T * d[0] + Bt * d[1] + NN * d[2]; t = np.full(len(V), 9.); loci, ir, _ = R.intersects_location(V + NN * .0025, dr, multiple_hits=False); t[ir] = np.linalg.norm(loci - (V + NN * .0025)[ir], axis=1); O += np.clip(1 - t / REACH, 0, 1) ** .7
    a = 1 - O / S; k = 0
    for p in ps: p['ao'] = a[k:k + len(p['P'])]; k += len(p['P'])
nid = {q.get('name'): i for i, q in enumerate(N)}
def recolour(ps, path):
    import trimesh
    global J, B
    keep = (J, B); b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); o = 20 + n; B = b[o + 8:o + 8 + struct.unpack('<I', b[o:o + 4])[0]]; F = {p['m']: p for p in prims(next(q for q in J['nodes'] if q.get('name') == 'Vestments')['mesh'])}; J, B = keep; cut = 0
    for p in ps:
        if p['m'] not in (5, 7) or p['av']: continue
        f = F[p['m']]; M = trimesh.Trimesh(f['P'], f['I'], process=False)
        for lev in range(2):
            C = p['C'] ** (1 / 2.2); I = p['I']; d = np.abs(C[I] - C[I[:, [1, 2, 0]]]).max(2).max(1); A_ = np.linalg.norm(np.cross(p['P'][I[:, 1]] - p['P'][I[:, 0]], p['P'][I[:, 2]] - p['P'][I[:, 0]]), axis=1); hot = (d > .30) & (A_ > (6e-4 if lev == 0 else 3e-4)); H = I[hot]
            if not len(H): break
            E = {}; n0 = len(p['P']); mid = []
            def m_(a, b):
                k = (min(a, b), max(a, b))
                if k not in E: E[k] = n0 + len(mid); mid.append(k)
                return E[k]
            T = []
            for a, b_, c in H: x, y, z = m_(a, b_), m_(b_, c), m_(c, a); T += [[a, x, z], [x, b_, y], [z, y, c], [x, y, z]]
            K2 = np.array(mid); a, b_ = K2[:, 0], K2[:, 1]; av = lambda q: (q[a] + q[b_]) / 2; NP = av(p['P']); NN = av(p['N']); NN /= np.maximum(1e-9, np.linalg.norm(NN, axis=1))[:, None]
            # the nearest place of the Full model that looks the same way
            q_, dist, ti = trimesh.proximity.closest_point(M, NP + NN * .002); bc = np.clip(trimesh.triangles.points_to_barycentric(M.triangles[ti], q_), 0, 1); bc /= bc.sum(1)[:, None]; NC_ = (f['C'][f['I'][ti]] * bc[:, :, None]).sum(1); far = dist > .02; NC_[far] = av(p['C'])[far]; cut += len(H)
            sw = lambda w, o1, o2: None
            # (its bones: the first end's, whose pair the second end nearly always shares)
            p['P'] = np.concatenate([p['P'], NP]); p['N'] = np.concatenate([p['N'], NN]); p['C'] = np.concatenate([p['C'], NC_]); p['U'] = np.concatenate([p['U'], av(p['U'])]); same = (p['q'][a] == p['q'][b_]).all(1); p['w'] = np.concatenate([p['w'], np.where(same, (p['w'][a] + p['w'][b_]) / 2, p['w'][a])]); p['q'] = np.concatenate([p['q'], p['q'][a]]); p['fl'] = np.zeros(len(p['P'])); p['I'] = np.concatenate([I[~hot], np.array(T)])
    print('  recoloured', cut, 'triangles cut')
body = prims(N[nid['Avatar']]['mesh']) + prims(N[nid['Vestments']]['mesh']); lens = prims(N[nid['Pearl_Lens']]['mesh']); aura = prims(N[nid['Aura_A' + LOOK]]['mesh']) if 'Aura_A' + LOOK in nid else []
for p in body: p['av'] = p['m'] in (0, 1, 2, 3, 4)
if len(argv) > 3: recolour(body, argv[3])
occl(body); occl([p for p in lens if p['m'] != 10])
# ---- the bones of a body
KEEP = [t[0] for t in TREE if GIRL or not t[0].startswith('Pony')]; NK = 8
NEW = KEEP + ['Skirt_%d' % i for i in range(NK)] + ['Train_%d' % i for i in range(NK)] + ['Cape_R', 'Cape_L', 'Tab', 'Fall_R', 'Fall_L', 'Plume_1', 'Plume_2', 'Jewel_R', 'Jewel_L']; IDX = {n: i for i, n in enumerate(NEW)}; assert len(NEW) <= 47, len(NEW)
g2 = lambda v: K * A @ np.array(v, float)
at2 = {n: pos[n] for n in KEEP}
for i in range(NK): a = i / NK * 2 * np.pi; d = np.array([np.sin(a), 0, np.cos(a)]); at2['Skirt_%d' % i] = g2(np.array([0, .865, 0]) + d * [.13, 0, .10]); at2['Train_%d' % i] = g2(np.array([0, .56, -.02]) + d * [.30, 0, .24])   # sector i: the way a = atan2(x left, z ahead)
at2['Cape_R'] = g2([-.14, .98, -.16]); at2['Cape_L'] = g2([.14, .98, -.16]); at2['Tab'] = g2([0, 1.10, -.15]); at2['Fall_R'] = g2([-.40, .66, .03]); at2['Fall_L'] = g2([.40, .66, .03])
# ---- which part of the clothes is what
V_ = [p for p in body if not p['av']]
for p in V_: p['k'], p['L'] = comps(p)
def J_(p, m): return {names[j] for r, ww in zip(p['q'][m], p['w'][m]) for j, v in ((r[0], 1 - ww), (r[1], ww)) if v > .02}
from scipy.spatial import cKDTree
PAN = []; kinds = {}
def note(k): kinds[k] = kinds.get(k, 0) + 1
def lay_skirt(p, m, sec):
    X = p['P'][m]; y = X[:, 1]; p['nq'][m] = [IDX['Skirt_%d' % sec], IDX['Train_%d' % sec]]; p['nw'][m] = ss(.70, .40, y); p['fl'][m] = ss(.72, .15, y) * .9
def lay_ring(p, m):
    X = p['P'][m]; f = (np.arctan2(X[:, 0], X[:, 2]) / (2 * np.pi) * NK) % NK; i = np.floor(f).astype(int) % NK; p['nq'][m] = np.stack([IDX['Skirt_0'] + i, IDX['Skirt_0'] + (i + 1) % NK], 1); p['nw'][m] = f - np.floor(f); p['fl'][m] = ss(.80, .30, X[:, 1]) * .8
def lay_cape(p, m, s): X = p['P'][m]; p['nq'][m] = [IDX['Chest'], IDX['Cape_' + s]]; p['nw'][m] = ss(.10, .30, np.abs(X[:, 0])); p['fl'][m] = ss(.25, .85, np.abs(X[:, 0])) * .9
def lay_tab(p, m): X = p['P'][m]; p['nq'][m] = [IDX['Chest'], IDX['Tab']]; p['nw'][m] = ss(1.12, 1.0, X[:, 1]); p['fl'][m] = ss(1.0, .66, X[:, 1]) * .7
PLR = np.array([-.215, 1.735, .21])
def lay_plume(p, m): X = p['P'][m]; d = np.linalg.norm(X - PLR, axis=1); f = ss(.03, .20, d); g_ = ss(.16, .42, d); p['nq'][m] = np.where((d < .16)[:, None], [[IDX['Head'], IDX['Plume_1']]], [[IDX['Plume_1'], IDX['Plume_2']]]); p['nw'][m] = np.where(d < .16, f / max(1e-6, ss(.03, .20, .16)) * 1.0, g_); p['fl'][m] = ss(.10, .50, d) * .8
def lay_fall(p, m, s): X = p['P'][m]; p['nq'][m] = [IDX['Drape_' + s], IDX['Fall_' + s]]; p['nw'][m] = ss(.76, .54, X[:, 1]); p['fl'][m] = ss(.80, .32, X[:, 1]) * .8
for p in body:
    p['nq'] = np.array([[IDX.get(names[j], IDX['Hips']) for j in r] for r in p['q']]); p['nw'] = p['w'].copy()
trims = []; JW = {'R': [], 'L': []}
for p in V_:
    for c in range(p['k']):
        m = p['L'] == c; X = p['P'][m]; lo, hi = X.min(0), X.max(0); cc = X.mean(0); js_ = J_(p, m); kind = None
        if js_ & {'Drape_R', 'Drape_L'}: s = 'R' if 'Drape_R' in js_ else 'L'; lay_fall(p, m, s); note('sleeve'); continue
        if js_ == {'Head'}:
            if p['m'] in (5, 6) and hi[0] < -.15 and hi[1] > 1.85 and lo[0] < -.45: lay_plume(p, m); PAN.append(('plume', X)); note('plume'); continue
            if hi[1] < 1.70 and abs(cc[0]) > .22 and hi[1] - lo[1] < .24 and max(abs(lo[0]), abs(hi[0])) - min(abs(lo[0]), abs(hi[0])) < .16 and p['m'] in (7, 8) and lo[1] < 1.56: JW['L' if cc[0] > 0 else 'R'].append((p, m)); note('jewel'); continue
            trims.append((p, m, 'head')); continue
        if js_ <= {'Hips', 'Thigh_R', 'Thigh_L'} and 'Hips' in js_:
            rad = np.hypot(X[:, 0], X[:, 2]).max(); wrap = lo[0] < -.12 and hi[0] > .12 and lo[2] < -.08 and hi[2] > .08
            if rad < .17: continue
            if wrap and hi[1] - lo[1] > .05 and p['m'] in (5, 6): lay_ring(p, m); note('ring'); PAN.append(('ring', X)); continue
            if p['m'] in (5, 6) and lo[1] < .70: low = X[X[:, 1] < lo[1] + .6 * (hi[1] - lo[1])].mean(0); sec = int(round(np.arctan2(low[0], low[2]) / (2 * np.pi) * NK)) % NK; lay_skirt(p, m, sec); PAN.append(('s%d' % sec, X)); note('panel'); continue
            trims.append((p, m, 'hip')); continue
        if js_ == {'Chest'}:
            if p['m'] in (5, 6) and max(-lo[0], hi[0]) > .45 and lo[2] < -.2: s = 'L' if cc[0] > 0 else 'R'; lay_cape(p, m, s); PAN.append(('c' + s, X)); note('cape'); continue
            if p['m'] in (5, 6) and lo[1] < .80 and abs(cc[0]) < .06 and hi[2] < -.10: lay_tab(p, m); PAN.append(('tab', X)); note('tab'); continue
            trims.append((p, m, 'chest'))
# the gold and the stones on a panel go with the panel they lie on
TR = [(k, cKDTree(X)) for k, X in PAN]
for p, m, w in trims:
    X = p['P'][m]; best = None
    for k, t in TR:
        if (w == 'hip') != (k[0] in 'sr') or (w == 'chest') != (k in ('cR', 'cL', 'tab')) or (w == 'head') != (k == 'plume'): continue
        d = t.query(X)[0]; v = float(np.percentile(d, 60)) + .4 * float(d.min())
        if best is None or v < best[0]: best = (v, k)
    if best is None or best[0] > (.075 if w == 'hip' else .055 if w == 'chest' else .035): continue
    if w == 'hip' and X[:, 1].min() > .70: continue
    if w == 'chest' and np.hypot(X[:, 0], X[:, 2]).max() < .20: continue
    k = best[1]; note('trim ' + (k[0] if k[0] in 'src' and k != 'plume' else k)); (lay_ring(p, m) if k == 'ring' else lay_skirt(p, m, int(k[1:])) if k[0] == 's' else lay_cape(p, m, k[1]) if k in ('cR', 'cL') else lay_tab(p, m) if k == 'tab' else lay_plume(p, m))
for s in 'RL':
    tops = [p['P'][m][:, :][np.argmax(p['P'][m][:, 1])] for p, m in JW[s]]; top = max([t[1] for t in tops], default=1.55); piv = np.mean([t for t in tops if t[1] > top - .05], axis=0) if tops else np.array([-.45 if s == 'R' else .45, 1.55, 0]); at2['Jewel_' + s] = g2(piv)
    for p, m in JW[s]: y = p['P'][m][:, 1]; p['nq'][m] = [IDX['Head'], IDX['Jewel_' + s]]; p['nw'][m] = ss(top + .002, top - .05, y);
at2['Plume_1'] = g2(PLR); at2['Plume_2'] = g2([-.38, 1.86, .15])
print(KEY, 'pieces', kinds, len(NEW), 'bones')
# ---- the lens: the globe, the fish (body, tail), four bubbles, the ring that goes round it
SC = np.array(J['nodes'][nid['Satellite']]['translation']); LB = ['Globe', 'Fish', 'Tail', 'Bub_0', 'Bub_1', 'Bub_2', 'Bub_3', 'Ring']; lat = {n: K * A @ SC for n in LB}; ringN = None
arcs = []
for p in lens:
    p['k'], p['L'] = comps(p); p['nq'] = np.zeros((len(p['P']), 2), int); p['nw'] = np.zeros(len(p['P'])); p.setdefault('ao', np.ones(len(p['P']))); bub = 0
    if p['m'] == 8:
        for c in range(p['k']):
            m = p['L'] == c; X = p['P'][m]; cc = X.mean(0)
            if cc[1] > 1.495 and cc[0] < .56 and np.ptp(X, axis=0).max() < .03: p['nq'][m] = 3 + min(3, bub); lat['Bub_%d' % min(3, bub)] = K * A @ cc; bub += 1
            else: p['nq'][m] = [1, 2]; p['nw'][m] = ss(.60, .665, X[:, 0])   # (its head looks to -x)
        lat['Fish'] = K * A @ np.array([.585, 1.462, .07]); lat['Tail'] = K * A @ np.array([.625, 1.465, .07])
    if p['m'] == 7:
        for c in range(p['k']):
            m = p['L'] == c; X = p['P'][m]; e = np.ptp(X, axis=0); far = np.linalg.norm(X - SC, axis=1).max()
            if abs(X.mean(0)[1] - SC[1]) < .055 and (abs(X.mean(0)[0] - SC[0]) > .125 or (e[2] > .07 and e[0] > .2)): p['nq'][m] = 7; arcs.append(X)
if arcs: Y = np.concatenate(arcs) - SC; ringN = r5(A @ np.linalg.svd(Y, full_matrices=False)[2][2])
print('  ring', len(arcs), ringN)
solid = [p for p in lens if p['m'] != 10]; glass = [p for p in lens if p['m'] == 10]
# ---- the aura: 0 the circle on the floor and what drifts over it, 1 the halo (it goes with the head)
for p in aura:
    p['k'], p['L'] = comps(p); p['nq'] = np.zeros((len(p['P']), 2), int); p['nw'] = np.zeros(len(p['P'])); p['ao'] = np.ones(len(p['P']))
    for c in range(p['k']):
        m = p['L'] == c; X = p['P'][m]; hi = X[:, 1].max(); p['nq'][m] = 1 if X[:, 1].mean() > 1.0 and LOOK == '5' else 0
    print('  aura', len(p['P']), 'halo', int((p['nq'][:, 0] == 1).sum()), [r5(p['P'][p['nq'][:, 0] == 1].min(0)), r5(p['P'][p['nq'][:, 0] == 1].max(0))] if (p['nq'][:, 0] == 1).any() else '')
# ---- the bytes. Points in the order the triangles first ask for them; an index as how far it lies under the newest one (a byte; 255: two bytes follow)
def enc(ps):
    P = np.concatenate([K * p['P'] @ A.T for p in ps]); NN = np.concatenate([p['N'] @ A.T for p in ps]); C = np.round(np.concatenate([p['C'] for p in ps]) ** (1 / 2.2) * 255).astype(int); U = np.concatenate([p['U'] for p in ps]); q = np.concatenate([p['nq'] for p in ps]); w = np.round(np.concatenate([p['nw'] for p in ps]) * 255).astype(int); ao = np.concatenate([p['ao'] for p in ps]); fl = np.concatenate([p['fl'] for p in ps]); M = np.concatenate([np.full(len(p['P']), p['m']) for p in ps]); F = []; k = 0
    for p in ps: F.append(p['I'][:, ::-1] + k); k += len(p['P'])
    F = np.concatenate(F); sw = w > 127; q[sw] = q[sw][:, ::-1]; w = np.where(sw, 255 - w, w); q[w == 0, 1] = q[w == 0, 0]
    # the same point twice: once
    key = np.concatenate([np.round(P * 20000), np.round(NN * 60), C, np.round(U * 4096), q, w[:, None], M[:, None]], 1).astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); F = first[inv][F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    # triangles in an order that keeps to its neighbours (each part apart, by material)
    seen = {}; order = []; ib = bytearray(); top = 0
    for i in F.ravel():
        j = seen.get(i)
        if j is None: j = seen[i] = len(order); order.append(i)
        d = len(order) - 1 - j
        if j == len(order) - 1 and d == 0 and top != len(order): d = 0; ib.append(0); top = len(order)
        elif d + 1 < 255: ib.append(d + 1)
        else: ib += bytes([255, (d + 1) & 255, (d + 1) >> 8])
    o = np.array(order); P, NN, C, U, q, w, ao, fl, M = P[o], NN[o], C[o], U[o], q[o], w[o], ao[o], fl[o], M[o]; nv = len(o); assert nv < 65536
    lo, hi = P.min(0), P.max(0); tx = np.isin(M, (1, 3, 6)); Ut = U[tx]; ul, uh = (Ut.min(0), Ut.max(0) + 1e-9) if tx.any() else (np.zeros(2), np.ones(2))
    pal, ci = np.unique(C, axis=0, return_inverse=True); ci = ci.ravel(); qp, qi = np.unique(q, axis=0, return_inverse=True); qi = qi.ravel(); assert len(qp) < 256, len(qp)
    # octahedral normals: two bytes
    a = NN / np.abs(NN).sum(1)[:, None]; ox, oy = a[:, 0], a[:, 1]; neg = a[:, 2] < 0; fx = np.where(neg, (1 - np.abs(oy)) * np.where(ox >= 0, 1, -1), ox); fy = np.where(neg, (1 - np.abs(ox)) * np.where(oy >= 0, 1, -1), oy)
    B_ = lambda a, t: np.asarray(a).astype(t).tobytes()
    runs = []; k0 = 0
    for i in range(1, nv + 1):
        if i == nv or M[i] != M[k0]: runs += [int(M[k0]), i - k0]; k0 = i
    bw = np.round(ao * 15).astype(int) * 16 + np.round(fl * 15).astype(int)   # occlusion and flutter: half a byte each
    raw = B_(np.round((P - lo) / (hi - lo) * 65535), '<u2') + B_(np.round((Ut - ul) / (uh - ul) * 65535), '<u2') + B_(ci, '<u2') + B_(np.round(np.stack([fx, fy], 1) * 127), 'i1') + B_(qi, 'u1') + B_(w, 'u1') + B_(bw, 'u1') + B_(pal, 'u1') + B_(qp, 'u1') + bytes(ib)
    print('   ', nv, 'points', len(F), 'triangles', len(raw), 'bytes; index', len(ib), 'colours', len(pal), 'pairs', len(qp), 'runs', len(runs) // 2)
    return dict(n=nv, t=len(F), nt=int(tx.sum()), np=len(pal), nq=len(qp), ni=len(ib), m=runs, lo=r5(lo), hi=r5(hi), ul=r5(ul), uh=r5(uh), d=b64(raw))
out = dict(key=KEY, names=NEW, at=[r5(at2[n]) for n in NEW], lens=dict(names=LB, at=[r5(lat[n]) for n in LB], ring=ringN), body=enc(body), solid=enc(solid), glass=enc(glass), tex=[image('Chestnut_Flow', 1024 if FULL else 512, 88), image('Brocade', 1024 if FULL else 512, 90)])
if aura: out['aura'] = enc(aura)
s = 'window.SAGE_BODY_FILES=window.SAGE_BODY_FILES||{};window.SAGE_BODY_FILES.%s=' % KEY + json.dumps(out, separators=(',', ':')) + ';\n'; open(argv[1], 'w').write(s); print('  file', len(s))
