"""v723 HERO: the Dancer's six bodies (the user's own Dancer_{Girl,Boy}_A{1,3,5}_*_Lite.glb) and his 26 clips, made small for the page. His shapes, colours, pictures, joints and keys are used as they are.
   python3 -I tools/hero/pack-dancer.py model.glb assets/hero/dancer-g1.js g1       a body: g1 g3 g5 b1 b3 b5 (window.HERO_DANCER.g1); needs numpy, scipy, trimesh + embreex (the soft shadow where things touch, baked a point)
   python3 -I tools/hero/pack-dancer.py model.glb assets/hero/dancer-clips.js clips   what all six share: the joints, the 26 clips (keys that a straight line gives are dropped, the rest 16 bit), the two pictures (webp)
   The game's space, as pack.py: x ahead, y the right side, z up, 1 = a tile, K the Assassin's own scale. A turn (v, w) of his becomes (-A v, w).
   The free byte of a point says how loosely it hangs (0 on the body, 1 at the hem or the feather's tip): 31yk1 swings it late, stands it out in a spin, lets it ripple. """
import sys, json, struct, base64, io
import numpy as np
from PIL import Image
K = 0.95; A = np.array([[0, 0, 1.], [-1, 0, 0], [0, 1, 0]]); SRC, OUT, WHAT = sys.argv[1:4]
b = open(SRC, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); o = 20 + n; B = b[o + 8:o + 8 + struct.unpack('<I', b[o:o + 4])[0]]
CT = {5126: np.float32, 5121: np.uint8, 5123: np.uint16, 5125: np.uint32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; q = np.frombuffer(B, CT[a['componentType']], a['count'] * NC[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1).astype(np.float64); return q / {5121: 255., 5123: 65535.}[a['componentType']] if a.get('normalized') else q
N = J['nodes']; par = {c: i for i, q in enumerate(N) for c in q.get('children', [])}; js = J['skins'][0]['joints']; names = [N[j]['name'] for j in js]; nid = {q.get('name'): i for i, q in enumerate(N)}
def at(j): p = np.array(N[j].get('translation', [0, 0, 0]), float); return p + at(par[j]) if j in par else p     # (no joint is turned at rest)
assert all(np.allclose(N[j].get('rotation', [0, 0, 0, 1]), [0, 0, 0, 1], atol=1e-5) for j in js)
pos = {nm: K * A @ at(j) for nm, j in zip(names, js)}; parent = [names.index(N[par[j]]['name']) if j in par and N[par[j]].get('name') in names else -1 for j in js]; r5 = lambda a: [round(float(x), 5) for x in a]
if WHAT == 'clips':
    def slerp(p, q, t):
        d = p @ q; q = -q if d < 0 else q; d = abs(d)
        if d > .9995: r = p * (1 - t) + q * t
        else: th = np.arccos(d); r = (np.sin((1 - t) * th) * p + np.sin(t * th) * q) / np.sin(th)
        return r / np.linalg.norm(r)
    def keep(T, V, rot, tol):   # the keys that a straight line between two others does not give
        S = {0, len(T) - 1}; st = [(0, len(T) - 1)]
        while st:
            i, j = st.pop()
            if j - i < 2: continue
            e = [(2 * np.arccos(min(1, abs(slerp(V[i], V[j], (T[k] - T[i]) / (T[j] - T[i])) @ V[k]))) if rot else np.abs(V[i] + (V[j] - V[i]) * (T[k] - T[i]) / (T[j] - T[i]) - V[k]).max()) for k in range(i + 1, j)]; m = int(np.argmax(e))
            if e[m] > tol: m += i + 1; S.add(m); st += [(i, m), (m, j)]
        return sorted(S)
    raw = b''; C = []; tot = kept = 0
    for a in J['animations']:
        L = []; D = 0
        for c in a['channels']:
            nm = N[c['target']['node']]['name']; p = c['target']['path']; s = a['samplers'][c['sampler']]; T = acc(s['input'])[:, 0]; V = acc(s['output']); D = max(D, T[-1]); tot += len(T)
            if p == 'scale': continue   # (the eyes: 31yk2 shuts them)
            if p == 'rotation':
                V = np.c_[-(V[:, :3] @ A.T), V[:, 3]]; V /= np.linalg.norm(V, axis=1)[:, None]
                for i in range(1, len(V)):
                    if V[i] @ V[i - 1] < 0: V[i] = -V[i]
                k = keep(T, V, True, np.radians(.30)); q = V[k]
                if len(k) == 2 and abs(q[0] @ q[1]) > .999999: k = k[:1]; q = q[:1]
                if len(k) == 1 and abs(q[0][3]) > .999999: continue
                d = np.round(q * 32767).astype('<i2')
            else:
                V = K * V @ A.T - (K * A @ np.array(N[c['target']['node']].get('translation', [0, 0, 0]), float)); k = keep(T, V, False, .0016); q = V[k]
                if len(k) == 2 and np.abs(q[0] - q[1]).max() < 5e-4: k = k[:1]; q = q[:1]
                if len(k) == 1 and np.abs(q[0]).max() < 5e-4: continue
                d = np.round(q / 4 * 32767).astype('<i2')
            kept += len(k); raw += np.round(T[k] * 10000).astype('<u2').tobytes() + d.tobytes(); L += [names.index(nm), 0 if p == 'rotation' else 1, len(k)]
        C.append([a['name'].replace('Dancer_', ''), round(float(D), 4), L])
    def tex(nm, s, q): im = next(x for x in J['images'] if x['name'] == nm); v = J['bufferViews'][im['bufferView']]; I = Image.open(io.BytesIO(B[v['byteOffset']:v['byteOffset'] + v['byteLength']])).convert('RGB'); print(nm, I.size); w = io.BytesIO(); I.resize((s, s), Image.LANCZOS).save(w, 'WEBP', quality=q, method=6); return 'data:image/webp;base64,' + base64.b64encode(w.getvalue()).decode()
    S = dict(names=names, parent=parent, at=[r5(pos[q]) for q in names], clips=C, d=base64.b64encode(raw).decode(), tex=[tex('Honey', 512, 90), tex('Cinnamon', 512, 88)])
    s = '/* v723 HERO: the Dancer, what her six bodies share (tools/hero/pack-dancer.py) */\nwindow.HERO_DANCER=window.HERO_DANCER||{};window.HERO_DANCER.clips=' + json.dumps(S, separators=(',', ':')) + ';\n'; open(OUT, 'w').write(s); print('keys', tot, '->', kept, 'raw', len(raw), 'file', len(s)); sys.exit()
MID = dict(Portrait=0, Amber=1, Silk=2, Chestnut=3, Gold=4, Ember=5, Ruby=6, Plume=7)
def prims(mi):
    out = []
    for p in J['meshes'][mi]['primitives']:
        a = p['attributes']; P = K * acc(a['POSITION']) @ A.T; Nn = acc(a['NORMAL']) @ A.T; n0 = len(P); W = acc(a['WEIGHTS_0']); Q = acc(a['JOINTS_0']).astype(int); s = np.argsort(-W, 1)[:, :2]; w = np.take_along_axis(W, s, 1); q = np.take_along_axis(Q, s, 1); wb = w[:, 1] / w.sum(1); q[wb < .004, 1] = q[wb < .004, 0]
        out.append(dict(m=MID[J['materials'][p['material']]['name']], P=P, N=Nn / np.maximum(1e-9, np.linalg.norm(Nn, axis=1))[:, None], C=np.clip(acc(a['COLOR_0'])[:, :3], 0, 1), U=acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else np.zeros((n0, 2)), I=acc(p['indices']).astype(int).reshape(-1, 3)[:, ::-1], q=q, w=wb))
    return out
body = [p for nm in ('Dancer', 'PhoenixTrain') if nm in nid for p in prims(N[nid[nm]]['mesh'])]; ring = [p for i in range(4) for p in prims(N[nid['Anklet_%d' % (i + 1)]]['mesh'])]
def occl(ps):
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
    V = np.concatenate([p['P'] for p in ps]); F = []; k = 0
    for p in ps: F.append(p['I'] + k); k += len(p['P'])
    R = RayMeshIntersector(trimesh.Trimesh(V, np.concatenate(F), process=False)); NN = np.concatenate([p['N'] for p in ps]); S = 96; i = np.arange(S) + .5; ph = i * 2.399963; r = np.sqrt(i / S); D0 = np.stack([r * np.cos(ph), r * np.sin(ph), np.sqrt(1 - i / S)], 1); up = np.where(np.abs(NN[:, 2:3]) < .9, [[0, 0, 1.]], [[1., 0, 0]]); T = np.cross(up, NN); T /= np.linalg.norm(T, axis=1)[:, None]; Bt = np.cross(NN, T); O = np.zeros(len(V)); REACH = .16
    for d in D0: dr = T * d[0] + Bt * d[1] + NN * d[2]; t = np.full(len(V), 9.); loci, ir, _ = R.intersects_location(V + NN * .0022, dr, multiple_hits=False); t[ir] = np.linalg.norm(loci - (V + NN * .0022)[ir], axis=1); O += np.clip(1 - t / REACH, 0, 1) ** .7
    a = 1 - O / S; k = 0
    for p in ps: p['ao'] = a[k:k + len(p['P'])]; k += len(p['P'])
occl(body); occl(ring)
# how loosely a point hangs: along the chain of joints it belongs to; the skirts by how far below the belt and out from the legs they are
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); P3 = lambda n: pos[n]
HANG = dict(Ponytail=('Ponytail_1', .55, .55), Sash=('Sash_%s_1', .75, 1.), Tail=('Tail_1', .55, 1.), Wing=('Wing_%s', .30, .8), Train=('Train', .60, 1.), Tasset=('Tasset_%s', .30, .8), Comb=('Comb', .42, .55), FeatherTip=('Comb', .42, .55), Drop=('Drop', .26, .7))
for p in body:
    k = np.zeros(len(p['P']))
    for j in range(2):
        ww = (1 - p['w']) if j == 0 else p['w']
        for q in np.unique(p['q'][:, j]):
            nm = names[q]; m = (p['q'][:, j] == q) & (ww > 0); X = p['P'][m]; key = 'FeatherTip' if nm == 'FeatherTip' else nm.replace('Tip', '').split('_')[0]
            if key in HANG: r, L, top = HANG[key]; r = P3(r % nm.split('_')[1] if '%' in r else r); v = top * ss(.02, L * K, np.linalg.norm(X - r, axis=1))
            elif nm == 'Hips' and p['m'] != 0: v = .8 * ss(.02, .40, P3('Hips')[2] - .02 - X[:, 2])
            else: continue
            k[m] += v * ww[m]
    p['fr'] = np.clip(k, 0, 1)
EYE = names.index('Blink')
for p in body: p['mm'] = np.where((p['q'][:, 0] == EYE) & (p['w'] < .5) & np.isin(p['m'], (0, 5)), p['m'] + np.where(p['m'] == 0, 8, 4), p['m'])   # what shuts with the eyes: 8 (their whites and lashes), 9 (the light in them)
used = sorted({int(v) for p in body for v in p['q'].ravel()} - {EYE}); assert len(used) + 1 <= 48; used = [names.index('Head')] + [u for u in used if names[u] != 'Head']; SLOT = {u: i for i, u in enumerate(used)}; SLOT[EYE] = 0
def pack(ps, slot):
    P = np.concatenate([p['P'] for p in ps]); lo, hi = P.min(0), P.max(0); tx = np.concatenate([np.full(len(p['P']), p['m'] in (1, 3)) for p in ps]); U = np.concatenate([p['U'] for p in ps])[tx]; U = U if len(U) else np.zeros((1, 2)); ul, uh = U.min(0), U.max(0) + 1e-9; nv = len(P); f = lambda a, t: a.astype(t).tobytes(); F = []; k = 0
    for p in ps: F.append(p['I'] + k); k += len(p['P'])
    F = np.concatenate(F); assert nv < 65536; q = np.concatenate([np.vectorize(slot.get)(p['q']) for p in ps]); g = lambda n, d=None: np.concatenate([p.get(n, d if n not in p and d is not None else None) if n in p else np.zeros(len(p['P'])) for p in ps]); mm = np.concatenate([p.get('mm', np.full(len(p['P']), 10)) for p in ps])
    raw = f(np.round((P - lo) / (hi - lo) * 65535), '<u2') + (f(np.round((U - ul) / (uh - ul) * 65535), '<u2') if tx.any() else b'') + f(F.ravel(), '<u2') + f(np.round(np.concatenate([p['N'] for p in ps]) * 127), 'i1') + f(np.round(np.concatenate([p['C'] for p in ps]) ** (1 / 2.2) * 255), 'u1') + f(q, 'u1') + f(np.round(np.concatenate([p['w'] for p in ps]) * 255), 'u1') + f(np.round(np.concatenate([p['ao'] for p in ps]) * 255), 'u1') + f(np.round(g('fr') * 255), 'u1') + f(mm, 'u1')
    print(nv, 'points', len(F), 'triangles', len(raw), 'bytes'); return dict(n=nv, t=len(F), nu=int(tx.sum()), lo=r5(lo), hi=r5(hi), ul=r5(ul), uh=r5(uh), d=base64.b64encode(raw).decode())
S = dict(bones=used, body=pack(body, SLOT), ring=pack(ring, {names.index('Orbit_%d' % (i + 1)): i for i in range(4)}))
s = '/* v723 HERO: the Dancer, a body of hers (tools/hero/pack-dancer.py) */\nwindow.HERO_DANCER=window.HERO_DANCER||{};window.HERO_DANCER.%s=' % WHAT + json.dumps(S, separators=(',', ':')) + ';\n'; open(OUT, 'w').write(s); print(WHAT, 'joints', len(used), 'file', len(s))
