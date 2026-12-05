/* ---------- (v479 TB) HubGeoGL: Pocket Town's buildings and structures rebuilt on the GPU ----------
   The user (2026-12-05): "Now can you remake pocket town on the gpu the same way you remake the rifts (0 to 8) on the gpu? All
   environments and assets got to be redrawn on the gpu."
   Every kind HubGeo (24b) knows keeps its scene (the same solids, footprint, height, anchor, door spot, depth key and live bits), so the
   layout, collision and interaction spots are untouched. This file turns a scene into a low-poly GLM model (20k5uz) and renders it ONCE
   per kind x zoom bucket into a picture, which 24b's draw() then lays down with one drawImage, exactly where its 2D picture went:
   - the solids become meshes: each face that looks toward the camera (the camera never turns), tessellated where it is large so the
     light can vary across it, in one of the town's procedural materials (TB-MAT, GLM 1230: roof tiles with rounded feet and lapping
     rows, slate shingles, thatch, boards with seams, knots and nails, plaster with speckle and hairline cracks, stone courses with
     mortar, bevels and moss, flagstones, timber grain, iron, brass, glazed ceramic, crystal, canvas, leaves, soil, water, lamp light);
   - what 24b's face painters drew flat becomes geometry: each painter runs once into a recording context (24b's CAP hook) and hands over
     its meaning: window frames, mullions and sills standing proud of the wall with warm-lit glass behind, shutters with slats, flower
     boxes heaped with leaves and blooms, doors in thick frames with iron hinges, a ring and a stone step, half-timbering as real beams,
     shoji lattices over glowing paper, awning stripes; the rest of a painter's strokes and fills are laid on the face as thin decals;
   - light: GeoKit's key light and its three cel tones (the town's look), with soft cast shadows (eaves on walls, porches, chimneys on
     roofs, one part on another) and sky occlusion under eaves and in corners, both found once per model on the CPU by rays against the
     model's own convex solids and stored per vertex; an ink hull (a pushed-out shell set back in depth) draws the inked silhouette and
     the lines where one part stands in front of another;
   - the flats (24b's 2D bits laid in depth: awning scallops, ropes, produce) are painted over the picture as before, and the live bits
     (lantern glow, swinging signs, banners, fountain droplets) still draw every frame over it, as before.
   Cost: no GL work per frame. Models are built in slices (a few ms each) and pictures rendered from the bake queue (TP's HubGPU.bake when
   it is there, else this file's own budget of a few ms a frame); until a picture is ready the 2D picture draws (never a stall). A picture
   replaces the 2D one (that one is let go). Meshes' GPU buffers are freed as soon as a picture is made; pictures are dropped when the town
   is released (HubGPU.onRelease). Off: window.__HUB_GL = 0 or window.__HUBGEO_GL = 0 (the 2D town), no WebGL, a lost context, three
   failures; on a software rasteriser only with window.__HUB_GL = 1 or __HUBGEO_GL = 1 (tests). Fewer effects: the same pictures with
   cheaper models (coarser faces, shadows without occlusion rays). Test hooks: window.__HUBGEO_SYNC = 1 bakes at once (sheets). */
var HubGeoGL = (() => {
  const TAU = Math.PI * 2, HASW = typeof window !== 'undefined';
  const win = k => { try { return HASW ? window[k] : undefined; } catch (e) { return undefined; } };
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mv = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
  const EL = 0.62, SE = Math.sin(EL), CE = Math.cos(EL), V = [0, CE, SE], UP = [0, 0, 1];
  const LD = norm([-0.5, 0.32, 0.8]), LR = norm([0.55, -0.75, 0.38]), LS = norm([0.3, -0.35, 0.88]);
  const ID = 1230, INKID = 1231;
  const P = { plain: 0, plaster: 1, plankH: 2, plankV: 3, stone: 4, stoneMoss: 5, stoneBig: 6, stoneSmall: 7, tile: 8, shingle: 9, tileS: 10, thatch: 11, iron: 12, brass: 13, glass: 14, crystal: 15, cloth: 16, leaf: 17, water: 18, soil: 19, ink: 20, paper: 21, gloss: 22, lamp: 23, flag: 24, wood: 25, dressed: 26, marble: 27, rune: 28, blossom: 29, bark: 30 };
  const KIT = () => { let H = null; try { H = globalThis.HubGeo || null; } catch (e) { H = null; } return H && H._kit && H._kit.gl ? H._kit : null; };
  const GPU = () => { let G = null; try { G = globalThis.HubGPU || null; } catch (e) { G = null; } return G && typeof G.bake === 'function' ? G : null; };   // (24e loads after this file: read it late, from globalThis)
  const STATS = { models: 0, buildMs: 0, rays: 0, verts: 0, tris: 0, bakes: 0, bakeMs: 0, pics: 0, bytes: 0, misses: 0, fails: 0, released: 0, flats: 0 };
  const SKIP = {};

  /* ======================= colours ======================= */
  const CC = new Map();
  function parseCol(s) {
    if (s && typeof s === 'object' && s.stops) { let r = 0, g = 0, b = 0, a = 0, n = 0; for (const c of s.stops) { const q = parseCol(c); if (!q) continue; r += q[0]; g += q[1]; b += q[2]; a += q[3]; n++; } return n ? [r / n, g / n, b / n, a / n] : null; }
    if (typeof s !== 'string') return null; let q = CC.get(s); if (q !== undefined) return q; q = null;
    const t = s.trim();
    if (t[0] === '#') { let h = t.slice(1); if (h.length === 3 || h.length === 4) h = h.split('').map(c => c + c).join(''); const n = parseInt(h.slice(0, 6), 16); if (!isNaN(n)) q = [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1]; }
    else { const m = t.match(/rgba?\(([^)]+)\)/i); if (m) { const p = m[1].split(',').map(v => parseFloat(v)); q = [p[0] || 0, p[1] || 0, p[2] || 0, p.length > 3 ? p[3] : 1]; } else if (t === 'white') q = [255, 255, 255, 1]; else if (t === 'black') q = [0, 0, 0, 1]; }
    if (CC.size < 4000) CC.set(s, q); return q;
  }
  const pack = c => Math.round(clamp(c[0], 0, 255) / 255 * 63) * 4096 + Math.round(clamp(c[1], 0, 255) / 255 * 63) * 64 + Math.round(clamp(c[2], 0, 255) / 255 * 63);
  const lighten = (c, k) => [c[0] + (255 - c[0]) * k, c[1] + (255 - c[1]) * k, c[2] + (255 - c[2]) * k, c[3]];
  const darken = (c, k) => [c[0] * (1 - k), c[1] * (1 - k), c[2] * (1 - k), c[3]];
  const INKC = [43, 26, 34, 1];
  const isInk = c => c && c[0] < 70 && c[1] < 60 && c[2] < 70;
  const sat = c => { const mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]); return mx > 0 ? (mx - mn) / mx : 0; };
  const lum = c => (c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15) / 255;
  const rnd = seed => { let a = (seed * 2654435761) >>> 0 || 7; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* ======================= the recording context: a canvas that remembers instead of painting ======================= */
  // its matrix starts as the face's own (face units -> screen), so 24b's fs() makes the same choices it makes when painting; every
  // point is carried back into the face's (u, v) by Ji (the inverse of that starting matrix)
  function makeRC() {
    let M = [1, 0, 0, 1, 0, 0], Ji = [1, 0, 0, 1], path = [], cur = null, lx = 0, ly = 0; const stack = [];
    const ap = (x, y) => { const sx = M[0] * x + M[2] * y + M[4], sy = M[1] * x + M[3] * y + M[5]; return [Ji[0] * sx + Ji[2] * sy, Ji[1] * sx + Ji[3] * sy]; };
    const rc = { out: [], fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, globalCompositeOperation: 'source-over', lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', shadowColor: 'transparent', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, imageSmoothingEnabled: true, filter: 'none', lineDashOffset: 0,
      begin(J) { M = [J[0], J[1], J[2], J[3], 0, 0]; const d = J[0] * J[3] - J[2] * J[1] || 1e-9; Ji = [J[3] / d, -J[1] / d, -J[2] / d, J[0] / d]; stack.length = 0; path = []; cur = null; rc.out = []; rc.globalAlpha = 1; rc.globalCompositeOperation = 'source-over'; rc.lineWidth = 1; },
      // the local -> (u, v) map now (2x3): for the meaning-carrying records
      L() { const a = Ji[0] * M[0] + Ji[2] * M[1], b = Ji[1] * M[0] + Ji[3] * M[1], c = Ji[0] * M[2] + Ji[2] * M[3], d = Ji[1] * M[2] + Ji[3] * M[3], e = Ji[0] * M[4] + Ji[2] * M[5], f = Ji[1] * M[4] + Ji[3] * M[5]; return [a, b, c, d, e, f]; },
      save() { stack.push([M.slice(), rc.fillStyle, rc.strokeStyle, rc.lineWidth, rc.globalAlpha, rc.globalCompositeOperation]); },
      restore() { const s = stack.pop(); if (!s) return; M = s[0]; rc.fillStyle = s[1]; rc.strokeStyle = s[2]; rc.lineWidth = s[3]; rc.globalAlpha = s[4]; rc.globalCompositeOperation = s[5]; },
      transform(a, b, c, d, e, f) { const m = M; M = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; },
      setTransform(a, b, c, d, e, f) { if (a && typeof a === 'object') { M = [a.a, a.b, a.c, a.d, a.e, a.f]; return; } M = [a, b, c, d, e, f]; },
      resetTransform() { M = [1, 0, 0, 1, 0, 0]; },
      getTransform() { return { a: M[0], b: M[1], c: M[2], d: M[3], e: M[4], f: M[5] }; },
      translate(x, y) { rc.transform(1, 0, 0, 1, x, y); }, scale(x, y) { rc.transform(x, 0, 0, y, 0, 0); }, rotate(t) { const c = Math.cos(t), s = Math.sin(t); rc.transform(c, s, -s, c, 0, 0); },
      beginPath() { path = []; cur = null; },
      moveTo(x, y) { cur = [ap(x, y)]; path.push(cur); lx = x; ly = y; },
      lineTo(x, y) { if (!cur) { rc.moveTo(x, y); return; } cur.push(ap(x, y)); lx = x; ly = y; },
      closePath() { if (cur) { cur.closed = true; const f = cur[0]; cur = [f]; cur.cont = 1; path.push(cur); } },
      rect(x, y, w, h) { rc.moveTo(x, y); rc.lineTo(x + w, y); rc.lineTo(x + w, y + h); rc.lineTo(x, y + h); cur.closed = true; cur = null; },
      roundRect(x, y, w, h) { rc.rect(x, y, w, h); },
      arc(x, y, r, a0, a1, ccw) { rc.ellipse(x, y, r, r, 0, a0, a1, ccw); },
      ellipse(x, y, rx, ry, rot, a0, a1, ccw) { let da = a1 - a0;
        if (!ccw) { if (da >= TAU) da = TAU; else { da = ((da % TAU) + TAU) % TAU; if (da === 0 && a1 !== a0) da = TAU; } } else { if (-da >= TAU) da = -TAU; else { da = -(((-da % TAU) + TAU) % TAU); if (da === 0 && a1 !== a0) da = -TAU; } }
        const n = Math.max(3, Math.ceil(Math.abs(da) / TAU * 18)), cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
        for (let i = 0; i <= n; i++) { const a = a0 + da * i / n, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry, px = x + ex * cr - ey * sr, py = y + ex * sr + ey * cr; if (i === 0 && !cur) rc.moveTo(px, py); else rc.lineTo(px, py); } },
      arcTo(x1, y1) { rc.lineTo(x1, y1); },
      quadraticCurveTo(cx, cy, x, y) { const x0 = lx, y0 = ly; for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t; rc.lineTo(u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y); } },
      bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { const x0 = lx, y0 = ly; for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; rc.lineTo(u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x, u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y); } },
      fill() { const col = parseCol(rc.fillStyle); if (!col) return; const subs = path.filter(s => s.length >= 3); if (subs.length) rc.out.push({ k: 'fill', subs: subs.map(s => s.slice()), col, a: col[3] * rc.globalAlpha, gco: rc.globalCompositeOperation, seq: SEQ++ }); },
      stroke() { const col = parseCol(rc.strokeStyle); if (!col) return; const L = rc.L(), sc = Math.sqrt(Math.abs(L[0] * L[3] - L[2] * L[1])); const subs = path.filter(s => s.length >= 2); if (subs.length) rc.out.push({ k: 'stroke', subs: subs.map(s => { const c = s.slice(); c.closed = s.closed; return c; }), col, w: rc.lineWidth * sc, a: col[3] * rc.globalAlpha, gco: rc.globalCompositeOperation, seq: SEQ++ }); },
      fillRect(x, y, w, h) { const keep = path, kc = cur; path = []; cur = null; rc.rect(x, y, w, h); rc.fill(); path = keep; cur = kc; },
      strokeRect(x, y, w, h) { const keep = path, kc = cur; path = []; cur = null; rc.rect(x, y, w, h); rc.stroke(); path = keep; cur = kc; },
      clearRect() {}, clip() {}, fillText() {}, strokeText() {}, drawImage() {}, setLineDash() {}, getLineDash() { return []; }, measureText(s) { return { width: String(s).length * 5 }; }, isPointInPath() { return false; },
      createLinearGradient() { return { stops: [], addColorStop(o, c) { this.stops.push(c); } }; }, createRadialGradient() { return { stops: [], addColorStop(o, c) { this.stops.push(c); } }; }, createPattern() { return null; } };
    return rc;
  }

  /* ======================= a model under construction ======================= */
  function newModel() {
    return { vp: [], vn: [], vid: [], vcol: [], vcls: [], vocc: [], vsh: [], ix: [], hp: [], hn: [], hix: [], tp: [], tn: [], tid: [], tcol: [], tix: [], occ: [], done: false, stage: 0, pi: 0, vi: 0, t0: 0, ms: 0, failed: false };
  }
  // the light's sight lines are tested against the model's convex solids: each a centre, a radius and its face planes
  function addOcc(m, pts, faces) {
    if (pts.length < 4) return -1; let c = [0, 0, 0]; for (const p of pts) c = add(c, p); c = mul(c, 1 / pts.length); let r = 0; for (const p of pts) r = Math.max(r, len(sub(p, c)));
    if (r < 0.12) return -1;
    const pl = []; for (const F of faces) { if (F.length < 3) continue; let n = norm(cross(sub(pts[F[1]], pts[F[0]]), sub(pts[F[2]], pts[F[0]]))); const fc = mul(F.reduce((a, i) => add(a, pts[i]), [0, 0, 0]), 1 / F.length); if (dot(n, sub(fc, c)) < 0) n = mul(n, -1); pl.push(n[0], n[1], n[2], dot(n, pts[F[0]])); }
    m.occ.push({ c, r, pl }); return m.occ.length - 1;
  }
  // the nearest entry of a ray into any solid but `skip` (Infinity when it meets none)
  function rayHit(m, o, d, skip, maxT) {
    let best = Infinity; STATS.rays++;
    for (let qi = 0; qi < m.occ.length; qi++) { if (qi === skip) continue; const q = m.occ[qi];
      const cx = q.c[0] - o[0], cy = q.c[1] - o[1], cz = q.c[2] - o[2], tca = cx * d[0] + cy * d[1] + cz * d[2]; if (tca < -q.r) continue; const d2 = cx * cx + cy * cy + cz * cz - tca * tca; if (d2 > q.r * q.r) continue; if (tca - q.r > maxT) continue;
      let t0 = 0.0, t1 = 1e9, ok = true; const pl = q.pl;
      for (let i = 0; i < pl.length; i += 4) { const den = pl[i] * d[0] + pl[i + 1] * d[1] + pl[i + 2] * d[2], dist = pl[i + 3] - (pl[i] * o[0] + pl[i + 1] * o[1] + pl[i + 2] * o[2]);
        if (den > -1e-9 && den < 1e-9) { if (dist < 0) { ok = false; break; } continue; }
        const t = dist / den; if (den < 0) { if (t > t0) t0 = t; } else if (t < t1) t1 = t; if (t0 > t1) { ok = false; break; } }
      if (ok && t1 > 0.02 && t0 < best) best = t0; }
    return best;
  }

  /* ---- emitting faces: a convex polygon, tessellated in cells when large so shadows and occlusion can vary over it ---- */
  function clipRect(poly, x0, y0, x1, y1) {
    const cut = (P, f) => { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b); if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; };
    let P2 = poly; P2 = cut(P2, p => p[0] - x0); if (P2.length < 3) return P2; P2 = cut(P2, p => x1 - p[0]); if (P2.length < 3) return P2; P2 = cut(P2, p => p[1] - y0); if (P2.length < 3) return P2; return cut(P2, p => y1 - p[1]);
  }
  let CELL = 1.1;
  function emitPoly(m, pts, n, col, sk, o) {
    o = o || {}; if (pts.length < 3) return; const id = (o.id || ID) + sk / 100, cp = pack(col), occ = o.occ == null ? -1 : o.occ, shade = o.shade !== false, dz = (o.dz || 0) + DZ;
    const T = o.trans ? { p: m.tp, n: m.tn, id: m.tid, c: m.tcol, i: m.tix } : null;
    const off = dz ? mul(V, dz) : null;
    const put = p => { const q = off ? add(p, off) : p; if (T) { T.p.push(q[0], q[1], q[2]); T.n.push(n[0], n[1], n[2]); T.id.push(id); T.c.push(cp); return T.p.length / 3 - 1; }
      m.vp.push(q[0], q[1], q[2]); m.vn.push(n[0], n[1], n[2]); m.vid.push(id); m.vcol.push(cp); m.vcls.push(CLS); m.vocc.push(occ); m.vsh.push(shade ? 1 : 0); return m.vp.length / 3 - 1; };
    const I = T ? T.i : m.ix;
    // the polygon's own frame
    const A = pts[0], e1 = norm(sub(pts[1], A)), e2 = cross(n, e1), uv = pts.map(p => { const d = sub(p, A); return [dot(d, e1), dot(d, e2)]; });
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const q of uv) { if (q[0] < u0) u0 = q[0]; if (q[0] > u1) u1 = q[0]; if (q[1] < v0) v0 = q[1]; if (q[1] > v1) v1 = q[1]; }
    const g = o.cell || CELL;
    if (o.tess === false || T || (u1 - u0 <= g * 1.5 && v1 - v0 <= g * 1.5)) {
      if (o.concave && pts.length > 3) { const tri = earcut(uv); if (!tri.length) return; const base = pts.map(put); for (let i = 0; i < tri.length; i += 3) I.push(base[tri[i]], base[tri[i + 1]], base[tri[i + 2]]); return; }
      const base = pts.map(put); for (let i = 1; i < base.length - 1; i++) I.push(base[0], base[i], base[i + 1]); return; }
    const nu = Math.min(40, Math.ceil((u1 - u0) / g)), nv = Math.min(40, Math.ceil((v1 - v0) / g)), gu = (u1 - u0) / nu, gv = (v1 - v0) / nv, cache = new Map();
    const vtx = (u, v) => { const key = Math.round(u * 500) + ',' + Math.round(v * 500); let k = cache.get(key); if (k == null) { k = put(add(A, add(mul(e1, u), mul(e2, v)))); cache.set(key, k); } return k; };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const cx0 = u0 + i * gu, cy0 = v0 + j * gv, C2 = clipRect(uv, cx0 - 1e-6, cy0 - 1e-6, cx0 + gu + 1e-6, cy0 + gv + 1e-6); if (C2.length < 3) continue;
      const ks = C2.map(q => vtx(q[0], q[1])); for (let k = 1; k < ks.length - 1; k++) if (ks[0] !== ks[k] && ks[k] !== ks[k + 1] && ks[0] !== ks[k + 1]) I.push(ks[0], ks[k], ks[k + 1]); }
  }
  // a small ear-clipping triangulation for decal outlines that may be concave (2D points; returns index triples)
  function earcut(P2) {
    const n = P2.length; if (n < 3) return []; let ar = 0; for (let i = 0; i < n; i++) { const a = P2[i], b = P2[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
    const idx = []; for (let i = 0; i < n; i++) idx.push(ar > 0 ? i : n - 1 - i); const out = []; let guard = 0;
    const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    while (idx.length > 3 && guard++ < 4000) { let cut = false;
      for (let i = 0; i < idx.length; i++) { const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length], a = P2[ia], b = P2[ib], c = P2[ic]; if (cr(a, b, c) <= 1e-9) continue;
        let inside = false; for (const k of idx) { if (k === ia || k === ib || k === ic) continue; const p = P2[k]; if (cr(a, b, p) >= 0 && cr(b, c, p) >= 0 && cr(c, a, p) >= 0) { inside = true; break; } }
        if (inside) continue; out.push(ia, ib, ic); idx.splice(i, 1); cut = true; break; }
      if (!cut) break; }
    if (idx.length === 3) out.push(idx[0], idx[1], idx[2]); return out;
  }
  // the part of a polygon inside a convex one (both in the face's (u, v)): a painted decal stays on its face, as the 2D clip kept it
  function clipConvex(P2, Cp) {
    let ar = 0; for (let i = 0; i < Cp.length; i++) { const a = Cp[i], b = Cp[(i + 1) % Cp.length]; ar += a[0] * b[1] - b[0] * a[1]; }
    const sg = ar >= 0 ? 1 : -1; let out = P2;
    for (let i = 0; i < Cp.length && out.length > 2; i++) { const a = Cp[i], b = Cp[(i + 1) % Cp.length], ex = b[0] - a[0], ey = b[1] - a[1], side = p => sg * (ex * (p[1] - a[1]) - ey * (p[0] - a[0])) + 1e-7, inp = out; out = [];
      for (let j = 0; j < inp.length; j++) { const p = inp[j], q = inp[(j + 1) % inp.length], sp = side(p), sq = side(q); if (sp >= 0) out.push(p); if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } }
    return out;
  }
  // a convex solid given by its corners and faces (index lists): the faces turned toward the camera are emitted; it shades others
  function emitSolid(m, pts, faces, col, sk, o) {
    o = o || {}; let c = [0, 0, 0]; for (const p of pts) c = add(c, p); c = mul(c, 1 / pts.length);
    const occ = o.occ === false ? -1 : addOcc(m, pts, faces);
    for (const F of faces) { let n = norm(cross(sub(pts[F[1]], pts[F[0]]), sub(pts[F[2]], pts[F[0]]))); const fc = mul(F.reduce((a, i) => add(a, pts[i]), [0, 0, 0]), 1 / F.length); let fp = F.map(i => pts[i]); if (dot(n, sub(fc, c)) < 0) { n = mul(n, -1); fp = fp.reverse(); }
      if (dot(n, V) <= 0.002) continue; emitPoly(m, fp, n, col, sk, { occ, dz: o.dz, tess: o.tess, cell: o.cell }); }
    return occ;
  }
  const BOXF = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  // a sphere (a bloom, a leaf clump, a fruit): smooth normals, lit fully (|aN| 3: the light survives interpolation)
  function emitSphere(m, c, r, col, sk, o) {
    o = o || {}; const seg = o.seg || 7, rings = o.rings || 4, cp = pack(col), id = ID + sk / 100, base = m.vp.length / 3, sy = o.sy || 1;
    for (let j = 0; j <= rings; j++) { const th = Math.PI * j / rings, s = Math.sin(th), z = Math.cos(th); for (let i = 0; i <= seg; i++) { const ph = TAU * i / seg, x = s * Math.cos(ph), y = s * Math.sin(ph), q = [c[0] + x * r + V[0] * DZ, c[1] + y * r * sy + V[1] * DZ, c[2] + z * r * (o.sz || 1) + V[2] * DZ];
      m.vp.push(q[0], q[1], q[2]); m.vn.push(x, y, z); m.vid.push(id); m.vcol.push(cp); m.vcls.push(0); m.vocc.push(-1); m.vsh.push(2); } }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i, b = a + seg + 1; m.ix.push(a, b, b + 1, a, b + 1, a + 1); }
  }

  /* ======================= the scene -> the model ======================= */
  // a solid's material in the town's patterns, from 24b's material objects (and their colours when made inline)
  function defSub(K, mt, n) {
    const M = K.M; if (!mt) return P.plain;
    if (mt.gl && P[mt.gl] != null) return P[mt.gl];   // (v480 TB: a material may name its GPU pattern: 'rune' glows, 'lamp' is warm light, ...)
    if (mt === M.iron) return P.iron; if (mt === M.brass) return P.brass; if (mt === M.copper) return P.iron;
    if (mt === M.slate) return n[2] > 0.2 && n[2] < 0.97 ? P.shingle : P.dressed;
    if (mt === M.tile || mt === M.tileM) return n[2] > 0.2 && n[2] < 0.97 ? P.tile : P.plain;
    if (mt === M.thatch) return P.thatch; if (mt === M.plaster || mt === M.cream) return P.plaster;
    if (mt === M.stone || mt === M.stoneM || mt === M.stoneD) return P.dressed;
    if (mt === M.timber || mt === M.timberD || mt === M.timberL) return P.wood;
    if (mt === M.soil) return P.soil; if (mt === M.leaf) return P.leaf; if (mt === M.paper) return P.paper; if (mt === M.pearl || mt === M.rose) return P.gloss;
    const c = parseCol(mt.base) || [200, 200, 200, 1];
    if (mt.edge) return P.crystal;
    if (mt.a != null && mt.a < 0.97) { if (c[2] > c[0] + 40 && c[2] > 150 && lum(c) < 0.8) return P.water; if (c[0] > 200 && c[1] > 190 && c[2] < 200) return P.lamp; return P.glass; }
    if (mt.gloss >= 0.9) { if (sat(c) > 0.3 && lum(c) > 0.45 && c[2] >= c[0] * 0.9) return P.crystal;   /* (blue, violet, cyan: a crystal; rose and pearl stay glazed stone) */ if (c[0] > c[2] + 60) return P.brass; return P.gloss; }
    if (mt.gloss > 0) return lum(c) < 0.35 ? P.iron : P.gloss;
    return P.plain;
  }
  // the stone variants by course size
  const stoneSub = o => o.moss ? P.stoneMoss : (o.ch || 0.9) >= 1.2 ? P.stoneBig : (o.ch || 0.9) <= 0.7 ? P.stoneSmall : P.stone;
  const tileSub = o => o.flat ? P.shingle : (o.rh || 1.15) < 1.05 ? P.tileS : P.tile;

  // build one face's decals from what its painter recorded
  function faceDecals(m, K, fc, recs, face) {
    const C = K.C, Ff = face, toW = (u, v) => add(Ff.A, add(mul(Ff.ex, u), mul(Ff.ey, v)));
    let layer = 0; const dl = () => 0.004 + 0.0032 * Math.min(layer++, 30);
    const fw = Ff.u1 - Ff.u0, fh = Ff.v1 - Ff.v0;
    const covers = (us, vs) => { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let i = 0; i < us.length; i++) { a0 = Math.min(a0, us[i]); a1 = Math.max(a1, us[i]); b0 = Math.min(b0, vs[i]); b1 = Math.max(b1, vs[i]); } return (a1 - a0) >= fw * 0.9 && (b1 - b0) >= fh * 0.9; };
    for (const r of recs) {
      const L = r.L, map = (x, y) => [L[0] * x + L[2] * y + L[4], L[1] * x + L[3] * y + L[5]], P3 = (x, y, z) => { const q = map(x, y); return add(toW(q[0], q[1]), mul(Ff.n, z || 0)); };
      const quad = (x0, y0, x1, y1, z, col, sk, o) => emitPoly(m, [P3(x0, y0, z), P3(x1, y0, z), P3(x1, y1, z), P3(x0, y1, z)].map(p => p), orientN(Ff.n), col, sk, Object.assign({ occ: Ff.occ, tess: (Math.abs(x1 - x0) > 2.5 || Math.abs(y1 - y0) > 2.5) }, o || {}));
      const box = (x0, y0, x1, y1, z0, z1, col, sk) => { const pts = [P3(x0, y0, z0), P3(x1, y0, z0), P3(x1, y1, z0), P3(x0, y1, z0), P3(x0, y0, z1), P3(x1, y0, z1), P3(x1, y1, z1), P3(x0, y1, z1)]; emitSolid(m, pts, BOXF, col, sk, { tess: false }); };
      const bar = (xa, ya, xb, yb, w, z0, z1, col, sk) => { const dx = xb - xa, dy = yb - ya, l = Math.hypot(dx, dy) || 1e-6, ux = dx / l, uy = dy / l, px = -uy * w / 2, py = ux * w / 2, ex = ux * w * 0.5, ey = uy * w * 0.5;
        const a = [xa - ex, ya - ey], b = [xb + ex, yb + ey], c2 = [[a[0] + px, a[1] + py], [b[0] + px, b[1] + py], [b[0] - px, b[1] - py], [a[0] - px, a[1] - py]];
        const pts = c2.map(q => P3(q[0], q[1], z0)).concat(c2.map(q => P3(q[0], q[1], z1))); emitSolid(m, pts, BOXF, col, sk, { tess: false, occ: l * w > 0.3 ? undefined : false }); };
      const outline = (x, y, w, h, arch) => { if (!arch) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; const pts = [[x, y + h], [x, y + w / 2]]; for (let i = 1; i < 10; i++) { const a = Math.PI + i / 10 * Math.PI; pts.push([x + w / 2 + Math.cos(a) * w / 2, y + w / 2 + Math.sin(a) * w / 2]); } pts.push([x + w, y + w / 2], [x + w, y + h]); return pts; };
      const polyD = (pts2, z, col, sk, o) => { const c2 = clipConvex(pts2.map(q => map(q[0], q[1])), Ff.poly); if (c2.length < 3) return; emitPoly(m, c2.map(q => add(toW(q[0], q[1]), mul(Ff.n, z))), orientN(Ff.n), col, sk, Object.assign({ occ: Ff.occ, tess: false, concave: true }, o || {})); };
      const frameAlong = (pts2, w, z0, z1, col, sk, closed) => { for (let i = 0; i < pts2.length - (closed ? 0 : 1); i++) { const a = pts2[i], b = pts2[(i + 1) % pts2.length]; bar(a[0], a[1], b[0], b[1], w, z0, z1, col, sk); } };
      const A = r.a, cl = s => parseCol(s) || [200, 200, 200, 1];
      if (!/^(plaster|planks|stones|roofTiles|thatch)$/.test(r.k) && !(r.k === 'fill' && r.a < 0.3 && r.gco !== 'lighter')) fc.solid = (fc.solid || 0) + 1;   // (what a faint wash may no longer be mixed over)
      switch (r.k) {
        case 'plaster': case 'planks': case 'stones': case 'roofTiles': case 'thatch': {
          const F = A[0], sk = r.k === 'plaster' ? P.plaster : r.k === 'planks' ? (A[2].v ? P.plankV : P.plankH) : r.k === 'stones' ? stoneSub(A[2]) : r.k === 'roofTiles' ? tileSub(A[2]) : P.thatch;
          const corners = [map(F.x0, F.y0), map(F.x1, F.y0), map(F.x1, F.y1), map(F.x0, F.y1)];
          if (covers(corners.map(q => q[0]), corners.map(q => q[1]))) { fc.sk = sk; if (r.k !== 'plaster' && A[1]) fc.col = cl(A[1]); }
          else quad(F.x0, F.y0, F.x1, F.y1, dl(), r.k === 'plaster' ? fc.col : cl(A[1]), sk);
          break; }
        case 'stripes': { const F = A[0], a = cl(A[1]), b = cl(A[2]), w = A[3] || 1.4; const corners = [map(F.x0, F.y0), map(F.x1, F.y1)];
          if (covers(corners.map(q => q[0]), corners.map(q => q[1]))) { fc.col = a; fc.sk = P.cloth; } else quad(F.x0, F.y0, F.x1, F.y1, dl(), a, P.cloth);
          const z = dl(); for (let x = F.x0 - w, i = 0; x < F.x1 + w; x += w, i++) if (i % 2) { const xa = Math.max(F.x0, x), xb = Math.min(F.x1, x + w); if (xb > xa) quad(xa, F.y0, xb, F.y1, z, b, P.cloth, { tess: false }); }
          break; }
        case 'recess': { const [x, y, w, h, dark] = A; quad(x, y, x + w, y + h, dl(), cl(dark), P.plain); break; }
        case 'window': { const [x, y, w, h, o] = A, fr = cl(o.frame || C.timberL), fwd = o.fw || 0.22, ol = outline(x, y, w, h, o.arch);
          polyD(ol, 0.012, [190, 224, 238, 1], P.glass);
          frameAlong(ol, fwd, -0.02, 0.2, fr, P.wood, !o.arch);
          if (o.arch) bar(x, y + h, x + w, y + h, fwd, -0.02, 0.2, fr, P.wood);
          bar(x + w / 2, o.arch ? y + 0.05 : y, x + w / 2, y + h, fwd, 0, 0.13, fr, P.wood); bar(x, y + h * 0.45, x + w, y + h * 0.45, fwd * 0.8, 0, 0.12, fr, P.wood);
          box(x - 0.3, y + h, x + w + 0.3, y + h + 0.32, 0, 0.45, lighten(fr, 0.1), P.wood);
          if (o.shut) { const sc = cl(o.shut); for (const sx of [x - 0.95, x + w + 0.1]) { box(sx, y - 0.05, sx + 0.85, y + h + 0.05, 0, 0.1, sc, P.plain); for (let k = 1; k < 5; k++) bar(sx + 0.12, y + h * k / 5, sx + 0.73, y + h * k / 5, 0.1, 0.1, 0.16, darken(sc, 0.35), P.plain); } }
          if (o.box) { const bx = x - 0.4, by = y + h + 0.5, bw = w + 0.8, bh = 0.9, R = rnd(o.seed || 3), cols = ['#F26B8A', '#FFD54F', '#F49AC1', '#FF8A65', '#FFFFFF'];
            box(bx, by, bx + bw, by + bh, 0, 0.9, cl(C.timber), P.plankH);
            for (let i = 0; i < bw * 2.6; i++) { const q = P3(bx + 0.3 + R() * (bw - 0.6), by - 0.05 - R() * 0.3, 0.25 + R() * 0.45); emitSphere(m, q, 0.3, cl(C.leafD), P.leaf, { seg: 6, rings: 3 }); }
            for (let i = 0; i < bw * 2.2; i++) { const q = P3(bx + 0.3 + R() * (bw - 0.6), by - 0.2 - R() * 0.5, 0.3 + R() * 0.5), col = cl(cols[Math.floor(R() * cols.length)]); emitSphere(m, q, 0.2 + R() * 0.1, col, P.plain, { seg: 6, rings: 3 }); } }
          break; }
        case 'door': { const [x, y, w, h, o] = A, ol = outline(x, y, w, h, o.arch);
          if (!o.open) { polyD(ol, 0.02, cl(o.col || C.timber), P.plankV); for (const hy of [y + h * 0.25, y + h * 0.7]) bar(x + 0.25, hy + 0.13, x + 0.25 + w * 0.55, hy + 0.13, 0.26, 0.02, 0.08, cl(C.iron), P.iron);
            const rx = x + w * 0.72, ry = y + h * 0.55; for (let i = 0; i < 8; i++) { const a0 = i / 8 * TAU, a1 = (i + 1) / 8 * TAU; bar(rx + Math.cos(a0) * 0.26, ry + Math.sin(a0) * 0.26, rx + Math.cos(a1) * 0.26, ry + Math.sin(a1) * 0.26, 0.09, 0.05, 0.13, cl(C.brass), P.brass); } }
          else polyD(ol, 0.02, [30, 20, 26, 1], P.plain);
          frameAlong(ol, 0.26, -0.02, 0.22, cl(o.frame || C.timberD), P.wood, !o.arch); if (o.arch) bar(x, y + h, x + w, y + h, 0.26, -0.02, 0.22, cl(o.frame || C.timberD), P.wood);
          if (o.step !== false) box(x - 0.4, y + h - 0.55, x + w + 0.4, y + h, 0, 1.0, cl(C.stone), P.dressed);
          break; }
        case 'shoji': { const [x, y, w, h, o] = A, wd = [74, 46, 34, 1];
          quad(x + 0.15, y + 0.15, x + w - 0.15, y + h, 0.015, [255, 246, 226, 1], P.paper, { tess: false });
          for (let k = 1; k < 4; k++) bar(x + w * k / 4, y, x + w * k / 4, y + h, 0.14, 0, 0.07, wd, P.wood);
          for (let k = 1; k < 5; k++) bar(x, y + h * k / 5, x + w, y + h * k / 5, 0.14, 0, 0.07, wd, P.wood);
          frameAlong(outline(x, y, w, h, false), 0.3, -0.02, 0.13, wd, P.wood, true); bar(x + w / 2, y, x + w / 2, y + h, 0.3, 0, 0.12, wd, P.wood);
          break; }
        case 'timber': { const [F, o] = A, col = cl(o.col || C.timberD), pw = o.pw || 0.42, posts = o.posts || [F.x0 + pw / 2, F.x1 - pw / 2], rails = o.rails || [F.y0 + pw / 2, F.y1 - 1.2];
          for (const x of posts) bar(x, F.y0 + pw / 2, x, F.y1 - pw / 2, pw, -0.02, 0.15, col, P.wood);
          for (const y of rails) bar(F.x0 + pw / 2, y, F.x1 - pw / 2, y, pw, -0.02, 0.14, col, P.wood);
          for (const [x0, y0, x1, y1] of o.braces || []) bar(x0, y0, x1, y1, pw * 0.8, -0.02, 0.12, col, P.wood);
          break; }
        case 'blob': { const [x, y, rr0, col, o] = A, s = ((o.sx || 1) + (o.sy || 1)) / 2, rr = rr0 * s; emitSphere(m, P3(x, y, rr * 0.3), rr, cl(col), P.plain, { seg: 7, rings: 4, sz: 0.8 }); break; }
        case 'fill': { if (r.a < 0.12 && r.gco !== 'lighter') break; if (fc.decals > 220) break; if (r.a < 0.3 && r.gco !== 'lighter' && fc.solid) break;   /* (a faint wash is mixed into the face's own colour: only straight on the face, never over a decal) */ const sk = r.gco === 'lighter' ? P.rune : isInk(r.col) && r.a >= 0.5 ? P.ink : P.plain;
          for (const s of r.subs) { const us = s.map(q => q[0]), vs = s.map(q => q[1]);
            if (covers(us, vs)) { if (sk === P.plain && r.a >= 0.85 && fc.decals === 0) fc.col = r.col; continue; }   // (a fill over the whole face: its colour, or a 2D shading wash the GPU's light replaces)
            const sc = clipConvex(s, Ff.poly); if (sc.length < 3) continue;
            let ar = 0; for (let i = 0; i < sc.length; i++) { const a = sc[i], b = sc[(i + 1) % sc.length]; ar += a[0] * b[1] - b[0] * a[1]; } if (Math.abs(ar) < 0.008) continue;
            const z = dl(); fc.decals++; emitPoly(m, sc.map(q => add(toW(q[0], q[1]), mul(Ff.n, z))), orientN(Ff.n), r.a < 0.85 ? mixCol(fc.col, r.col, r.a) : r.col, sk, { occ: Ff.occ, tess: false, concave: true, shade: sk !== P.rune }); }
          break; }
        case 'stroke': { const w = r.w; if (!(w > 0.035) || r.a < 0.4) break; if (isInk(r.col) && (w < 0.06 || r.a < 0.5)) break; const sk = r.gco === 'lighter' ? P.rune : isInk(r.col) ? P.ink : P.plain;
          const z = dl(); let nseg = 0;
          for (const s of r.subs) { const n2 = s.length - (s.closed ? 0 : 1); for (let i = 0; i < n2 && nseg < 400; i++, nseg++) { const a = s[i], b = s[(i + 1) % s.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-4) continue; const px = -dy / l * w / 2, py = dx / l * w / 2, ex = dx / l * w * 0.35, ey = dy / l * w * 0.35;
            const q = [[a[0] - ex + px, a[1] - ey + py], [b[0] + ex + px, b[1] + ey + py], [b[0] + ex - px, b[1] + ey - py], [a[0] - ex - px, a[1] - ey - py]];
            const qc = clipConvex(q, Ff.poly); if (qc.length < 3) continue; emitPoly(m, qc.map(p => add(toW(p[0], p[1]), mul(Ff.n, z))), orientN(Ff.n), r.a < 0.85 ? mixCol(fc.col, r.col, r.a) : r.col, sk, { occ: Ff.occ, tess: false, shade: sk !== P.rune }); } }
          fc.decals++; break; }
      }
    }
  }
  const orientN = n => n;
  const mixCol = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 1];

  // stage 0, a part at a time: its faces (with their painters' records turned into decals) and its ink hull
  function buildPart(m, K, S, p) {
    const GK = K.gl, R = p.xf.R, t = p.xf.t || [0, 0, 0], s = p.xf.s == null ? 1 : p.xf.s, sv = Array.isArray(s) ? s : [s, s, s];
    const Wv = p.M.v.map(v => { const q = [v[0] * sv[0], v[1] * sv[1], v[2] * sv[2]]; return add(t, R ? mv(R, q) : q); });
    const mats = p.o.mats || [p.o.mat], fcb = p.o.face, dz = p.o.gldz != null ? p.o.gldz : Math.min(1.6, (p.o.dz || 0) * DZK); DZ = dz;   // (24b's painter's-order nudges become a nudge toward the camera: same place on screen, in front of what it was meant to cover)
    const occ = addOcc(m, Wv, p.M.f);
    let ext = 0; { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (const w of Wv) { x0 = Math.min(x0, w[0]); x1 = Math.max(x1, w[0]); y0 = Math.min(y0, w[1]); y1 = Math.max(y1, w[1]); z0 = Math.min(z0, w[2]); z1 = Math.max(z1, w[2]); } ext = Math.max(x1 - x0, y1 - y0, z1 - z0); }
    let trans = false;
    for (let i = 0; i < p.M.f.length; i++) {
      const F = p.M.f[i]; if (F.length < 3) continue; const n = norm(cross(sub(Wv[F[1]], Wv[F[0]]), sub(Wv[F[2]], Wv[F[0]])));
      if (!(dot(n, V) > 0.002)) continue;
      const mt = mats[p.M.mat[i]] || mats[0] || {}; const base = parseCol(mt.base) || [200, 190, 180, 1];
      const isT = mt.a != null && mt.a < 0.9 && !mt.glo; if (isT) trans = true;   // (v480 TB: glo: see-through in 2D, solid glass on the GPU)
      const fc = { col: base, sk: defSub(K, mt, n), decals: 0 }, cls = shadeClass(mt, base);
      const pts = F.map(k => Wv[k]);
      let recs = null, face = null;
      if (fcb && !isT) {
        const A = Wv[F[0]], ex = norm(sub(Wv[F[1]], A)), ey = cross(n, ex), uv = q => { const d = sub(q, A); return [dot(d, ex), dot(d, ey)]; };
        let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const k of F) { const q = uv(Wv[k]); u0 = Math.min(u0, q[0]); u1 = Math.max(u1, q[0]); v0 = Math.min(v0, q[1]); v1 = Math.max(v1, q[1]); }
        const J = [ex[0], ex[1] * SE - ex[2] * CE, ey[0], ey[1] * SE - ey[2] * CE];
        if (Math.abs(J[0] * J[3] - J[2] * J[1]) > 1e-6) {
          const rc = RC; rc.begin(J); recs = []; CAPREC = recs;
          const fr = { u0, u1, v0, v1, ext: Math.max(u1 - u0, v1 - v0), n, i, uv, band: 2 };
          try { rc.save(); const FF = GK.fs(rc, fr); fcb(rc, FF, GK.sideOf(n, R), 2, fr, i); rc.restore(); } catch (e) { /* a painter that fails leaves its face plain */ }
          for (const o of rc.out) recs.push(o); recs.sort((a, b) => a.seq - b.seq); CAPREC = null;
          face = { A, ex, ey, n, u0, u1, v0, v1, occ, poly: F.map(k => uv(Wv[k])) };
        }
      }
      // decals first (they may set the face's colour and pattern), then the face itself
      if (recs && recs.length) { const m2 = m; faceDecals(m2, K, fc, recs, face); }
      CLS = cls; emitPoly(m, pts, n, fc.col, fc.sk, { occ, trans: isT, tess: !isT }); CLS = 0;
    }
    DZ = 0;
    // the ink hull (the inverted-hull way): the part's faces that look AWAY from the camera, pushed out along its smoothed normals.
    // They lie behind everything of the part that is seen, so they only show past its silhouette (its ink line) and over what stands
    // farther behind it (the line where one part is in front of another); where a part sits on another its far side is buried
    if (ext > 0.2 && !trans && p.o.ink !== false) {
      const acc = Wv.map(() => [0, 0, 0]), fn = p.M.f.map(F => F.length < 3 ? null : norm(cross(sub(Wv[F[1]], Wv[F[0]]), sub(Wv[F[2]], Wv[F[0]]))));
      p.M.f.forEach((F, j) => { if (fn[j]) for (const k of F) acc[k] = add(acc[k], fn[j]); });
      const th = 0.1 + Math.min(0.05, ext * 0.004), back = mul(V, -0.04 + dz), base = m.hp.length / 3;
      Wv.forEach((w, k) => { const nn = norm(acc[k]), q = add(add(w, mul(nn, th)), back); m.hp.push(q[0], q[1], q[2]); m.hn.push(nn[0], nn[1], nn[2]); });
      p.M.f.forEach((F, j) => { if (!fn[j] || dot(fn[j], V) > 0) return; for (let i2 = 1; i2 < F.length - 1; i2++) m.hix.push(base + F[0], base + F[i2], base + F[i2 + 1]); });
      m.hcol = pack(INKC);
    }
  }
  let RC = null, CAPREC = null, SEQ = 0, DZ = 0, CLS = 0;
  // (a material whose 2D shadow tone is deeper than the kit's usual two thirds - rose stone, crystal, glossy paint - keeps it: TB-MAT's class 1)
  const shadeClass = (mt, base) => { if (!mt || !mt.c || !mt.c[0]) return 0; const s0 = parseCol(mt.c[0]); return s0 && lum(s0) < lum(base) * 0.6 ? 1 : 0; }; const DZK = 0.5;
  // 24b's painters hand their meaning here while a face is recorded; plain strokes and fills arrive through the context itself
  function capHook(c, k, ...a) { if (!CAPREC) return; const L = c && c.L ? c.L() : [1, 0, 0, 1, 0, 0]; c.out.push({ k, a, L, seq: SEQ++ }); }

  // stage 1: light and occlusion per vertex (a slice at a time)
  function shadeSlice(m, budget) {
    const t0 = now(), n = m.vp.length / 3, low = lowFx(), dirsAO = [];
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.4; dirsAO.push([Math.cos(a), Math.sin(a)]); }
    if (!m.lit) { m.lit = new Float32Array(n); m.ao = new Float32Array(n); }
    let i = m.vi;
    for (; i < n; i++) {
      if ((i & 31) === 0 && now() - t0 > budget) break;
      const p = [m.vp[i * 3], m.vp[i * 3 + 1], m.vp[i * 3 + 2]], nr = [m.vn[i * 3], m.vn[i * 3 + 1], m.vn[i * 3 + 2]], sh = m.vsh[i];
      if (sh === 2) { m.lit[i] = 2; m.ao[i] = 0.92; continue; }
      if (!sh) { m.lit[i] = 1; m.ao[i] = 1; continue; }
      const o = add(p, mul(nr, 0.05)), skip = m.vocc[i];
      let lit = 1; if (dot(nr, LD) > -0.05) { if (rayHit(m, o, LD, skip, 1e9) < 1e9) lit = 0; } else lit = 0.0;
      let ao = 1;
      if (!low) { const t1 = Math.abs(nr[2]) < 0.9 ? norm(cross(nr, UP)) : [1, 0, 0], t2 = cross(nr, t1); let occ = 0;
        for (const [ca, sa] of dirsAO) { const d = norm(add(add(mul(nr, 0.55), mul(UP, 0.35)), add(mul(t1, ca * 0.75), mul(t2, sa * 0.75)))); if (d[2] < -0.2 && o[2] + d[2] * 2.5 < 0) { occ += 0.5; continue; } if (rayHit(m, o, d, skip, 3.2) < 3.2) occ++; }
        ao = 1 - occ / 5 * 0.75; }
      if (Math.abs(nr[2]) < 0.6) ao *= 0.74 + 0.26 * clamp(p[2] / 1.4, 0, 1);
      m.lit[i] = lit; m.ao[i] = ao;
    }
    m.vi = i; return i >= n;
  }
  // stage 2: typed arrays for GLM
  function finish(m) {
    const n = m.vp.length / 3, pos = new Float32Array(m.vp), nrm = new Float32Array(n * 3), att = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const L = 1 + m.lit[i]; nrm[i * 3] = m.vn[i * 3] * L; nrm[i * 3 + 1] = m.vn[i * 3 + 1] * L; nrm[i * 3 + 2] = m.vn[i * 3 + 2] * L; att[i * 3] = m.vid[i]; att[i * 3 + 1] = m.vcol[i]; att[i * 3 + 2] = m.vcls[i] + Math.min(0.998, m.ao[i]); }
    const mk = (pos, nrm, att, ix) => { const nv = pos.length / 3; return { pos, nrm, att, idx: nv > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), nv, ntri: ix.length / 3, gl: null }; };
    m.mesh = n ? mk(pos, nrm, att, m.ix) : null;
    const hn = m.hp.length / 3; if (hn) { const ha = new Float32Array(hn * 3), hnr = new Float32Array(m.hn); for (let i = 0; i < hn; i++) { ha[i * 3] = INKID; ha[i * 3 + 1] = m.hcol; ha[i * 3 + 2] = 1; hnr[i * 3] *= 2; hnr[i * 3 + 1] *= 2; hnr[i * 3 + 2] *= 2; } m.hull = mk(new Float32Array(m.hp), hnr, ha, m.hix); }
    const tn = m.tp.length / 3; if (tn) { const ta = new Float32Array(tn * 3), tnr = new Float32Array(m.tn); for (let i = 0; i < tn; i++) { ta[i * 3] = m.tid[i]; ta[i * 3 + 1] = m.tcol[i]; ta[i * 3 + 2] = 0.998; tnr[i * 3] *= 2; tnr[i * 3 + 1] *= 2; tnr[i * 3 + 2] *= 2; } m.trans = mk(new Float32Array(m.tp), tnr, ta, m.tix); }
    // the model's extent (for the picture's frame)
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const take = (A) => { for (let i = 0; i < A.length; i += 3) { const sx = A[i], sy = A[i + 1] * SE - A[i + 2] * CE; if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy; } };
    take(m.vp); take(m.hp); take(m.tp); m.bb = [x0, y0, x1, y1];
    STATS.verts += n + hn + tn; STATS.tris += (m.ix.length + m.hix.length + m.tix.length) / 3;
    m.vp = m.vn = m.vid = m.vcol = m.vcls = m.vocc = m.vsh = m.ix = m.hp = m.hn = m.hix = m.tp = m.tn = m.tid = m.tcol = m.tix = null; m.lit = m.ao = null; m.occ = null;
    m.done = true;
  }
  // advance a model's build by about `budget` ms; true when it is ready
  function stepModel(m, S, budget) {
    const K = KIT(); if (!K) { m.failed = true; return false; }
    const t0 = now();
    try {
      if (m.stage === 0) { const parts = S.parts; CELL = lowFx() ? 2.2 : 1.1;
        if (!RC) RC = makeRC();
        K.gl.setCap(capHook);
        try { while (m.pi < parts.length) { const p = parts[m.pi++]; if (!p.flat && p.M) buildPart(m, K, S, p); if (now() - t0 > budget) break; } } finally { K.gl.setCap(null); }
        if (m.pi >= parts.length) m.stage = 1; }
      if (m.stage === 1 && now() - t0 < budget) { if (shadeSlice(m, budget - (now() - t0))) m.stage = 2; }
      if (m.stage === 2) finish(m);
    } catch (e) { m.failed = true; STATS.fails++; if (win('__HUBGEO_DEBUG')) console.log('TBGL build failed', e && e.stack); }
    const dt = now() - t0; m.ms += dt; STATS.buildMs += dt; if (m.done) STATS.models++;
    return m.done;
  }

  /* ======================= (v480 TB) the great cherry tree by the fountain: the town's centrepiece ======================= */
  /* The user (2026-12-05): "The main pink tree hasn't been redrawn yet in gpu ... This is the main decorative part in town better make it
     extra beautiful". A model of its own (24b's bigtree scene stays the 2D picture, and what draws until this one is baked): a sturdy, gnarled
     trunk of twisting ridges with a flared root plate, five limbs and their twigs reaching up into a crown of some fifty blossom clouds in
     three depths (deep rose underneath and behind, pale shell-pink on top and in front, a few nearly white), bumpy like real clusters, each
     covered in five-petalled florets (TB-MAT 29), sprigs of blossom drooping round the rim; light through the petals on the shadow side,
     a soft pink rim, the crown's own shadow on the limbs and in its hollows (rays against its clouds, worked out once). Two pictures per
     zoom, the wood and the crown, so the crown can sway; under them a soft dappled shade with petals strewn on the ground (in the wood's
     picture). Every frame: two drawImage for the tree, a pool of falling petals (14, 6 with Fewer effects) and two soft glows of light in
     the crown, no GL. The pet walking behind the tree sees the crown thin as every building's roof does. */
  const TREE = { m: null, pics: new Map(), jobs: new Map(), petals: [], lastT: 0, pend: new Set(), spr: null, failed: 0 };
  const PINK = [[238, 128, 162], [243, 150, 182], [247, 178, 204], [233, 112, 150], [222, 96, 136], [252, 212, 226]];
  // a surface from a grid of points: smooth normals from its neighbours (turned outward by `out`), ink hull from its back half
  function emitGrid(m, nu, nv, pt, wrap, colf, sk, out, o) {
    o = o || {}; const P2 = [], base = m.vp.length / 3, id = ID + sk / 100;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P2.push(pt(wrap ? (i % nu) / nu : i / nu, j / nv));
    const at = (i, j) => P2[clamp(j, 0, nv) * (nu + 1) + (wrap ? ((i % nu) + nu) % nu : clamp(i, 0, nu))];
    const N2 = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at(i, j), cr = cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1))); let n = norm(cr);
      if (!(len(cr) > 1e-4) || j === 0 || j === nv) n = norm(sub(p, out(p)));   /* (a pole: its neighbours meet in a point, the normal is the radius) */ if (dot(n, sub(p, out(p))) < 0) n = mul(n, -1); N2.push(n);
      const c = colf(i / nu, j / nv, p), q = DZ ? add(p, mul(V, DZ)) : p; m.vp.push(q[0], q[1], q[2]); m.vn.push(n[0], n[1], n[2]); m.vid.push(id); m.vcol.push(pack(c)); m.vcls.push(0); m.vocc.push(-1); m.vsh.push(3); m.vsk.push(o.sph == null ? -1 : o.sph); }
    const ix = (i, j) => base + j * (nu + 1) + i;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) m.ix.push(ix(i, j), ix(i + 1, j), ix(i + 1, j + 1), ix(i, j), ix(i + 1, j + 1), ix(i, j + 1));
    if (o.ink) { const hb = m.hp.length / 3, th = o.ink, back = mul(V, -0.03 + DZ);
      for (let k = 0; k < P2.length; k++) { const q = add(add(P2[k], mul(N2[k], th)), back); m.hp.push(q[0], q[1], q[2]); m.hn.push(N2[k][0], N2[k][1], N2[k][2]); m.hcc.push(pack(o.inkCol || INKC)); }
      const hix = (i, j) => hb + j * (nu + 1) + i;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const n0 = N2[j * (nu + 1) + i], n1 = N2[(j + 1) * (nu + 1) + i + 1]; if (dot(n0, V) > 0.02 || dot(n1, V) > 0.02) continue; m.hix.push(hix(i, j), hix(i + 1, j + 1), hix(i + 1, j), hix(i, j), hix(i, j + 1), hix(i + 1, j + 1)); }
      }
  }
  // a branch or the trunk: a tube along a path of points, radius r(u), gnarled ridges twisting up it
  function emitBranch(m, path, r, col, o) {
    o = o || {}; const n = path.length, seg = o.seg || 10, T = [];
    for (let i = 0; i < n; i++) T.push(norm(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])));
    let b1 = Math.abs(T[0][2]) < 0.9 ? norm(cross(T[0], UP)) : [1, 0, 0]; const F = [];
    for (let i = 0; i < n; i++) { if (i) { const b2 = sub(b1, mul(T[i], dot(b1, T[i]))); b1 = len(b2) > 1e-4 ? norm(b2) : b1; } F.push([b1, cross(T[i], b1)]); }
    const g = o.gnarl || 0, tw = o.twist || 0;
    const pt = (u, v) => { const fi = v * (n - 1), i0 = Math.min(n - 2, Math.floor(fi)), f = fi - i0, c0 = add(mul(path[i0], 1 - f), mul(path[i0 + 1], f)), fr = F[f < 0.5 ? i0 : i0 + 1], a = u * TAU, aa = a + v * tw,
      rr = r(v) * (1 + g * (0.13 * Math.sin(aa * 3 + 0.7) + 0.07 * Math.sin(aa * 7 + v * 9) + 0.05 * Math.sin(a * 2 + v * 17))); return add(c0, add(mul(fr[0], Math.cos(a) * rr), mul(fr[1], Math.sin(a) * rr))); };
    const out = p => { let best = path[0], bd = 1e9; for (const q of path) { const d = len(sub(p, q)); if (d < bd) { bd = d; best = q; } } return best; };
    emitGrid(m, seg, o.rings || (n - 1) * 2, pt, true, () => col, P.bark, out, { ink: o.ink == null ? 0.09 : o.ink, inkCol: [58, 30, 34, 1] });
  }
  // a cloud of blossom: a bumpy squashed sphere (its own seed), flatter beneath
  function emitCloud(m, c, r, col, sd, o) {
    o = o || {}; const nu = o.nu || 16, nv = o.nv || 10, sz = o.sz || 0.86;
    const lk = o.smooth ? 0.35 : 1, pt = (u, v) => { const th = (0.001 + 0.998 * v) * Math.PI, ph = u * TAU, st = Math.sin(th), ct = Math.cos(th);
      const d = 1 + lk * st * (0.07 * Math.sin(ph * 5 + sd) * Math.sin(th * 4 + sd * 1.3) + 0.035 * Math.sin(ph * 9 + th * 7 + sd * 2.1) + 0.015 * Math.sin(ph * 14 + sd * 3.7));   // (the lumps fade out at the poles: no pinch)
      return [c[0] + r * st * Math.cos(ph) * d, c[1] + r * st * Math.sin(ph) * d * 0.92, c[2] + r * ct * (ct < 0 ? 0.8 : 1) * sz * d]; };
    emitGrid(m, nu, nv, pt, true, () => col, 29, () => c, { ink: o.ink == null ? 0.1 : o.ink, inkCol: [92, 34, 62, 1], sph: o.sph });
  }
  /* (v480 TB round 3) a blossom on a puff: a flat five-petalled flower facing the camera (each petal notched at its tip), a white-pink
     heart and a ring of yellow-red stamens, or a closed bud; at the rim an ink backing a little larger behind it, so the puff's edge
     turns lacy and inked. Its shading normal is the puff's (it takes the puff's cel band); all its vertices share one light sample */
  const CE1 = [1, 0, 0], CE2 = norm(cross(V, CE1));
  function emitFlower(m, p, nrm, R0, col, sph, o) {
    o = o || {}; const rot = o.rot || 0, idS = ID + 31 / 100, nn = norm(add(mul(nrm, 0.8), mul(V, 0.2))), first = m.vp.length / 3;
    const put = (q, c, sk) => { const z = add(q, mul(V, DZ)); m.vp.push(z[0], z[1], z[2]); m.vn.push(nn[0], nn[1], nn[2]); m.vid.push(ID + sk / 100); m.vcol.push(pack(c)); m.vcls.push(0); m.vocc.push(-1); m.vsh.push(3); m.vsk.push(sph); if (m.vp.length / 3 - 1 !== first) m.vref.set(m.vp.length / 3 - 1, first); return m.vp.length / 3 - 1; };
    const at = (u, v, lift) => add(add(p, add(mul(CE1, u), mul(CE2, v))), mul(V, lift));
    const fan = (pts, c, sk, lift) => { const c0 = put(at(0, 0, lift), c, sk), base = m.vp.length / 3; pts.forEach(([u, v]) => put(at(u, v, lift), c, sk)); for (let i = 0; i < pts.length; i++) m.ix.push(c0, base + i, base + (i + 1) % pts.length); };
    if (o.bud) { const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; pts.push([Math.cos(a) * R0 * 0.42, Math.sin(a) * R0 * 0.55 + R0 * 0.05]); }
      if (o.rim) fan(pts.map(([u, v]) => [u * 1.3, v * 1.25]), [104, 36, 66, 1], 20, -0.02);
      fan(pts, o.leaf ? [122, 138, 70, 1] : darken(col, 0.18), 31, 0.01); return; }
    const outline = []; for (let k = 0; k < 5; k++) { const a0 = rot + k / 5 * TAU;
      for (const [da, rr] of [[-0.5, 0.42], [-0.3, 0.9], [-0.12, 1.0], [0, 0.84], [0.12, 1.0], [0.3, 0.9]]) { const a = a0 + da * TAU / 5; outline.push([Math.cos(a) * R0 * rr, Math.sin(a) * R0 * rr]); } }
    if (o.rim) fan(outline.map(([u, v]) => [u * 1.2, v * 1.2]), [104, 36, 66, 1], 20, -0.02);
    fan(outline, col, 31, 0.01);
    const heart = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; heart.push([Math.cos(a) * R0 * 0.3, Math.sin(a) * R0 * 0.3]); }
    fan(heart, [255, 236, 242, 1], 31, 0.02);
    for (let k = 0; k < 5; k++) { const a = rot + (k + 0.5) / 5 * TAU, cx = Math.cos(a) * R0 * 0.2, cy2 = Math.sin(a) * R0 * 0.2, rs = R0 * 0.065, d = [];
      for (let i = 0; i < 4; i++) { const b = i / 4 * TAU; d.push([cx + Math.cos(b) * rs, cy2 + Math.sin(b) * rs]); }
      const c0 = put(at(cx, cy2, 0.03), k % 2 ? [214, 72, 90, 1] : [240, 196, 70, 1], 31), base = m.vp.length / 3; d.forEach(([u, v]) => put(at(u, v, 0.03), k % 2 ? [214, 72, 90, 1] : [240, 196, 70, 1], 31)); for (let i = 0; i < 4; i++) m.ix.push(c0, base + i, base + (i + 1) % 4); }
  }
  // flowers over a puff's visible surface: dense round its rim (the lacy edge) and over its face, bigger and paler on its lit top
  function flowerPuff(m, c, r, col, sph, R, low) {
    const n = Math.round((low ? 0.5 : 1) * r * r * 4.2);
    for (let i = 0; i < n; i++) { const th = Math.acos(1 - 2 * R()), ph = R() * TAU, d = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph) * 0.92, Math.cos(th) * 0.86];
      const nd = norm(d), facing = dot(nd, V); if (facing < -0.05) continue;
      const rim = facing < 0.3, top = nd[2] > 0.35; if (!rim && R() < 0.35) continue;
      const pos = add(c, mul(d, r * (rim ? 1.0 : 1.02))), size = (top ? 0.5 : 0.4) * (0.85 + 0.35 * R()) * (rim ? 1.05 : 1);
      const fc = top ? lighten(col, 0.25 + 0.2 * R()) : R() < 0.5 ? lighten(col, 0.12) : darken(col, 0.04), q = R();
      emitFlower(m, pos, nd, size, fc, sph, { rot: R() * TAU, rim, bud: q < 0.07, leaf: q < 0.025 && nd[2] < 0.2 }); }
  }
  function treeBuild(low) {
    /* (v480 TB round 2) a storybook crown: distinct big puffs in layered rows (a back row high, a middle row, a front row low and
       nearest, two on top, two hanging at the sides), each a smooth ball with its own ink line; hidden cores fill the gaps behind */
    const m = newModel(); m.vsk = []; m.sph = []; m.hcc = []; m.vref = new Map(); const R = rnd(4801), cy = -2.4, C0 = [0, cy - 1.5, 17.5], E = [14.5, 8.0, 8.5];
    const blobs = [], J = () => (R() - 0.5) * 1.6;
    blobs.push([0, cy - 6, 17.5, 6.2, 0], [-7, cy - 5.4, 16.5, 5.2, 0], [7, cy - 5.4, 16.5, 5.2, 0]);   // (cores: kept behind the middle row, they close the gaps)
    for (const x of [-9.4, -4.7, 0, 4.7, 9.4]) blobs.push([x + J(), cy - 6.4 + J(), 21.6 + J() * 0.6 - Math.abs(x) * 0.26, 4.4 + R() * 0.8, 1]);         // back row, a dome
    for (const x of [-4.4, 0, 4.4]) blobs.push([x + J() * 0.5, cy - 4.2, 25.4 + (x ? -0.9 : 0.5), x ? 4.0 + R() * 0.3 : 4.5, 3]);                            // the top
    for (const x of [-12.4, -7.5, -2.5, 2.5, 7.5, 12.4]) blobs.push([x + J() * 0.5, cy - 1.6 + J() * 0.5, 18.2 + J() - Math.abs(x) * 0.24, Math.abs(x) > 12 ? 3.8 + R() * 0.5 : 4.3 + R() * 1.1, 1]);   // middle row
    for (const x of [-9.6, -4.8, 0, 4.8, 9.6]) blobs.push([x + J() * 0.5, cy + 3.4 + J() * 0.4, 14.2 + J() * 0.8 - Math.abs(x) * 0.16, 4.0 + R() * 1.1, 2]);   // front row
    blobs.push([-13.6, cy + 0.6, 13.2, 3.4, 2], [13.4, cy + 0.6, 13.4, 3.3, 2]);                                                                   // hanging at the sides
    // (each row nudged toward the camera along the line of sight - the same place in the picture - so the nearer row's ink line and
    // body always lie over the row behind: the rows sit closely stacked in depth and would otherwise poke through each other)
    const rowDZ = (kind, y) => kind === 2 ? 5.0 : kind === 3 ? 1.2 : kind === 1 && y > cy - 3 ? 2.6 : 0;
    blobs.forEach(([x, y, z, r, kind]) => { const q = add([x, y, z], mul(V, rowDZ(kind, y))); m.sph.push([q[0], q[1], q[2], r * 0.9]); });
    // the wood: the gnarled trunk and roots (kept), limbs up into the crown, twigs peeking out between the front puffs
    const bark = [110, 72, 60, 1], barkL = [124, 84, 66, 1], trunkTop = [0.4, cy, 9.0];
    const tp = [[0, cy, -0.6], [-0.25, cy, 2.2], [0.15, cy - 0.1, 4.6], [0.55, cy, 7.0], trunkTop];
    emitBranch(m, tp, v => 2.55 - 1.0 * Math.sqrt(v) + (v < 0.12 ? (0.12 - v) * 6 : 0), bark, { seg: low ? 12 : 18, rings: low ? 8 : 14, gnarl: 1, twist: 2.2, ink: 0.11 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.35 + R() * 0.3, dx = Math.cos(a), dy = Math.sin(a) * 0.75, L = 3.6 + R() * 1.4;
      emitBranch(m, [[dx * 1.3, cy + dy * 1.3, 1.6], [dx * 2.4, cy + dy * 2.4, 0.5], [dx * L, cy + dy * L, -0.15], [dx * (L + 1.0), cy + dy * (L + 1.0), -0.6]], v => 1.05 - 0.8 * v, bark, { seg: 8, rings: 6, gnarl: 0.6, twist: 1 }); }
    const curve = (a, b, bend) => { const mid = add(mul(add(a, b), 0.5), bend), path = []; for (let k = 0; k <= 5; k++) { const u = k / 5; path.push(add(add(mul(a, (1 - u) * (1 - u)), mul(mid, 2 * u * (1 - u))), mul(b, u * u))); } return path; };
    for (const [tx, ty, tz, w] of [[-9, cy - 2, 17, 1.2], [-3.5, cy - 3, 20, 1.15], [3.5, cy - 3, 20, 1.15], [9, cy - 2, 17, 1.2], [0, cy - 5, 22, 1.0]]) emitBranch(m, curve(trunkTop, [tx, ty, tz], [tx * 0.15, 0, -1.5]), v => w - 0.75 * v, barkL, { seg: 9, rings: 8, gnarl: 0.5, twist: 1.5 });
    // (twigs into the gaps of the front row, so a little dark wood shows between the puffs, as in a storybook cherry)
    for (const [tx, tz] of [[-7.2, 9.7], [7.0, 9.9]]) { const end = [tx, cy + 5.2, tz]; emitBranch(m, curve(trunkTop, end, [tx * 0.15, 0.6, -0.9]), v => 0.7 - 0.4 * v, bark, { seg: 7, rings: 6, gnarl: 0.3, ink: 0.08 }); }
    m.woodEnd = { v: m.vp.length / 3, i: m.ix.length, hv: m.hp.length / 3, hi: m.hix.length };
    // the puffs: the top and back row the palest, the front row a warmer mid pink, one or two rosier; smooth balls, a clear ink line each
    const COL = { 1: [246, 172, 198], 2: [241, 150, 180], 3: [250, 190, 212] };
    blobs.forEach(([x, y, z, r, kind], bi) => { let col = kind === 0 ? [228, 120, 156] : COL[kind]; const q = R(); if (kind !== 0 && q < 0.18) col = [236, 136, 168]; else if (kind !== 0 && q > 0.86) col = [250, 194, 214];
      DZ = rowDZ(kind, y);
      emitCloud(m, [x, y, z], r, col, bi * 1.37 + 0.4, { sph: bi, nu: low ? 18 : kind === 0 ? 14 : 36, nv: low ? 10 : kind === 0 ? 9 : 20, ink: kind === 0 ? 0 : 0.2, smooth: 1 }); if (kind !== 0) flowerPuff(m, [x, y, z], r, col, bi, R, low); DZ = 0; });
    m.C0 = C0; m.E = E; m.blobs = blobs; return m;
  }
  // light for the tree: rays toward the sun through the crown's clouds (soft: how deep they pass), occlusion by the clouds round about
  function treeShade(m, budget) {
    const t0 = now(), n = m.vp.length / 3, S2 = m.sph, low = lowFx();
    if (!m.lit) { m.lit = new Float32Array(n); m.ao = new Float32Array(n); while (m.vsk.length < n) m.vsk.push(-1); }
    const through = (o, d, skip) => { let tot = 0; for (let s = 0; s < S2.length; s++) { if (s === skip) continue; const q = S2[s], cx = q[0] - o[0], cy2 = q[1] - o[1], cz = q[2] - o[2], tca = cx * d[0] + cy2 * d[1] + cz * d[2]; if (tca < -q[3]) continue; const d2 = cx * cx + cy2 * cy2 + cz * cz - tca * tca, r2 = q[3] * q[3]; if (d2 >= r2) continue; tot += 2 * Math.sqrt(r2 - d2); if (tot > 6) break; } STATS.rays++; return tot; };
    const dirs = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; dirs.push([Math.cos(a), Math.sin(a)]); }
    let i = m.vi;
    for (; i < n; i++) { if ((i & 63) === 0 && now() - t0 > budget) break;
      const ref = m.vref ? m.vref.get(i) : undefined; if (ref != null && ref < i) { m.lit[i] = m.lit[ref]; m.ao[i] = m.ao[ref]; continue; }   // (a flower's vertices share its first one's light)
      const p = [m.vp[i * 3], m.vp[i * 3 + 1], m.vp[i * 3 + 2]], nr = [m.vn[i * 3], m.vn[i * 3 + 1], m.vn[i * 3 + 2]], o = add(p, mul(nr, 0.06)), sk = m.vsk[i];
      const d = through(o, LD, sk); let lit = Math.exp(-d * 0.2); if (dot(nr, LD) < -0.1) lit *= 0.5;
      let ao = 1; if (!low) { const t1 = Math.abs(nr[2]) < 0.9 ? norm(cross(nr, UP)) : [1, 0, 0], t2 = cross(nr, t1); let oc = 0; for (const [ca, sa] of dirs) { const dd = norm(add(mul(nr, 0.7), add(mul(t1, ca * 0.7), mul(t2, sa * 0.7)))); oc += Math.min(1, through(o, dd, sk) / 3.5); } ao = 1 - oc / dirs.length * (sk >= 0 ? 0.4 : 0.6); }
      // the crown's heart and underside are darker; the wood darker low under the crown's shade
      if (sk >= 0) { const q = sub(p, m.C0), rr = Math.hypot(q[0] / m.E[0], q[1] / m.E[1], q[2] / m.E[2]); ao *= 0.74 + 0.26 * clamp((rr - 0.45) / 0.6, 0, 1); }
      m.lit[i] = clamp(lit, 0, 1); m.ao[i] = clamp(ao, 0.25, 1); }
    m.vi = i; return i >= n;
  }
  // the model's two meshes: the wood (with its ink) and the crown (with its ink), same frame
  function treeFinish(m) {
    const n = m.vp.length / 3, W = m.woodEnd, mk = (vs, ve, is, ie, src) => { const nv = ve - vs, pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), att = new Float32Array(nv * 3), ix = [];
        for (let k = 0; k < nv; k++) { const g = vs + k; for (let c = 0; c < 3; c++) pos[k * 3 + c] = src.p[g * 3 + c]; if (src.hull) { for (let c = 0; c < 3; c++) nrm[k * 3 + c] = src.n[g * 3 + c] * 2; att[k * 3] = INKID; att[k * 3 + 1] = src.cc[g]; att[k * 3 + 2] = 1; } else { const Lf = 1 + m.lit[g]; for (let c = 0; c < 3; c++) nrm[k * 3 + c] = src.n[g * 3 + c] * Lf; att[k * 3] = m.vid[g]; att[k * 3 + 1] = m.vcol[g]; att[k * 3 + 2] = Math.min(0.998, m.ao[g]); } }
        for (let k = is; k < ie; k++) ix.push(src.i[k] - vs); return nv ? { pos, nrm, att, idx: nv > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), nv, ntri: ix.length / 3, gl: null } : null; };
    const V0 = { p: m.vp, n: m.vn, i: m.ix }, H0 = { p: m.hp, n: m.hn, i: m.hix, hull: true, cc: m.hcc };
    m.wood = mk(0, W.v, 0, W.i, V0); m.crown = mk(W.v, n, W.i, m.ix.length, V0); m.woodInk = mk(0, W.hv, 0, W.hi, H0); m.crownInk = mk(W.hv, m.hp.length / 3, W.hi, m.hix.length, H0);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const A of [m.vp, m.hp]) for (let k = 0; k < A.length; k += 3) { const sx = A[k], sy = A[k + 1] * SE - A[k + 2] * CE; if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy; }
    m.bb = [x0 - 9, y0, x1 + 9, y1 + 4];   // (room for the shade and the strewn petals on the ground)
    STATS.verts += n + m.hp.length / 3; STATS.tris += (m.ix.length + m.hix.length) / 3;
    m.vp = m.vn = m.vid = m.vcol = m.vcls = m.vocc = m.vsh = m.vsk = m.ix = m.hp = m.hn = m.hix = m.hcc = null; m.vref = null; m.lit = m.ao = null; m.sph = null; m.done = true;
  }
  function treeStep(budget) {
    const t0 = now(), low = lowFx();
    if (!TREE.m) { TREE.m = treeBuild(low); TREE.m.low = low; TREE.m.vi = 0; TREE.m.stage = 1; }
    const m = TREE.m; if (m.done) return true;
    if (m.stage === 1 && treeShade(m, budget - (now() - t0))) m.stage = 2;
    if (m.stage === 2) treeFinish(m);
    STATS.buildMs += now() - t0; return m.done;
  }
  function treeRender(Tpx) {
    const m = TREE.m, t0 = now(); if (!m || !m.done) return null;
    const pad = Math.ceil(Tpx * 0.4) + 3, [x0, y0, x1, y1] = m.bb.map(v => v * Tpx), ox = Math.ceil(-x0 + pad), oy = Math.ceil(-y0 + pad), Wd = Math.ceil(x1 - x0 + pad * 2), Ht = Math.ceil(y1 - y0 + pad * 2);
    if (Wd > 4096 || Ht > 4096) return null;
    const Sg = { px: [1, 0, 0], py: [0, SE, -CE], pd: mul(V, 1 / 7), cl: [2 * Tpx / Wd, 2 * ox / Wd - 1, -2 * Tpx / Ht, 1 - 2 * oy / Ht], v: V, lk: LD, ls: LS, lr: LR, up: UP, low: lowFx(), rim: [1.0, 0.86, 0.9], amb: [1, 1, 1], t: 0 };
    const I3 = { R0: [1, 0, 0], R1: [0, 1, 0], R2: [0, 0, 1], T: [0, 0, 0], glow: 0, kind: 0, alpha: 1 };
    const pass = list => { const items = list.filter(Boolean).map(mesh => Object.assign({ mesh }, I3)); if (!items.length) return null; const glc = GLM.render(Wd, Ht, Sg, items); if (!glc) return null; const cv = document.createElement('canvas'); cv.width = Wd; cv.height = Ht; return { cv, glc }; };
    // the wood's picture: the dappled shade and strewn petals on the ground first, then the trunk and limbs
    const A = pass([m.woodInk, m.wood]); if (!A) return null; const g = A.cv.getContext('2d');
    { const T = Tpx, gx = ox + 2.5 * T, gy = oy - 3.5 * T * SE, rx = 12.5 * T, ry = 5.4 * T, R = rnd(77); g.save(); g.translate(gx, gy); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, 'rgba(70,40,60,.26)'); gr.addColorStop(0.65, 'rgba(70,40,60,.16)'); gr.addColorStop(1, 'rgba(70,40,60,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill();
      g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { const a = R() * TAU, d = Math.sqrt(R()) * rx * 0.85, r2 = T * (0.5 + R() * 0.9), dg = g.createRadialGradient(Math.cos(a) * d, Math.sin(a) * d, 0, Math.cos(a) * d, Math.sin(a) * d, r2); dg.addColorStop(0, 'rgba(0,0,0,.55)'); dg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = dg; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r2, 0, TAU); g.fill(); } g.restore();
      for (let i = 0; i < 46; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 14 * T, px = ox + Math.cos(a) * d, py = oy + (Math.sin(a) * d * 0.45 - 1.4 * T) * 1, s = T * (0.2 + R() * 0.12); g.save(); g.translate(px, py); g.rotate(R() * TAU); g.fillStyle = R() < 0.35 ? '#FFE6EF' : '#F7B3CB'; g.beginPath(); g.ellipse(0, 0, s, s * 0.6, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(200,90,130,.35)'; g.beginPath(); g.ellipse(s * 0.2, s * 0.15, s * 0.5, s * 0.3, 0, 0, TAU); g.fill(); g.restore(); } }
    g.drawImage(A.glc, 0, 0, Wd, Ht, 0, 0, Wd, Ht);
    const B = pass([m.crownInk, m.crown]); if (!B) return null; B.cv.getContext('2d').drawImage(B.glc, 0, 0, Wd, Ht, 0, 0, Wd, Ht);
    const dt = now() - t0; STATS.bakes++; STATS.bakeMs += dt;
    const pic = { wood: A.cv, crown: B.cv, ox, oy, bytes: Wd * Ht * 8 }; STATS.pics += 2; STATS.bytes += pic.bytes; return pic;
  }
  function treeJob(key, Tpx) {
    return () => { if (!usable()) { TREE.pend.delete(key); return true; }
      if (!treeStep(win('__HUBGEO_SYNC') ? 1e9 : 6)) return false;
      let pic = null; try { pic = treeRender(Tpx); } catch (e) { STATS.fails++; if (win('__HUBGEO_DEBUG')) console.log('TBGL tree failed', e && e.stack); }
      TREE.pend.delete(key); TREE.jobs.delete(key);
      if (pic) { TREE.pics.set(key, pic); const G = GPU(); if (G && typeof G.pic === 'function') { try { G.pic('tb:' + key + ':w', pic.wood, () => dropTree(key)); G.pic('tb:' + key + ':c', pic.crown, () => dropTree(key)); } catch (e) {} } }
      else TREE.failed = (TREE.failed || 0) + 1;
      return true; };
  }
  function dropTree(key) { const p = TREE.pics.get(key); if (!p) return; TREE.pics.delete(key); STATS.bytes -= p.bytes; STATS.pics -= 2; }
  // a falling petal's picture (one, scaled)
  function petalSpr() { if (TREE.spr) return TREE.spr; const cv = document.createElement('canvas'); cv.width = 24; cv.height = 16; const g = cv.getContext('2d'), gr = g.createLinearGradient(2, 2, 22, 14); gr.addColorStop(0, '#FFF0F5'); gr.addColorStop(0.6, '#F7B3CB'); gr.addColorStop(1, '#E8869F'); g.fillStyle = gr; g.beginPath(); g.moveTo(2, 8); g.quadraticCurveTo(8, 0, 20, 4); g.quadraticCurveTo(23, 8, 20, 12); g.quadraticCurveTo(8, 16, 2, 8); g.fill(); g.strokeStyle = 'rgba(160,60,100,.45)'; g.lineWidth = 1; g.stroke(); return (TREE.spr = cv); }
  // the drawer for 'bigtree': true when it drew (the GPU pictures are ready), false to let 24b draw its picture
  function custom(kind, c, X, Y, k, t, o, entry) {
    if (kind !== 'bigtree' || SKIP.bigtree || (TREE.failed || 0) >= 2 || !usable()) return false;
    const tr = c.getTransform ? c.getTransform() : null, dpr = clamp(tr ? Math.hypot(tr.a, tr.b) : 1, 0.5, 3), res = k * dpr, rb = Math.pow(1.05, Math.round(Math.log(res) / Math.log(1.05))), Tpx = rb * 10, sc = k * 10 / Tpx;
    const key = 'bigtree|' + Tpx.toFixed(2), P2 = TREE.pics.get(key);
    if (!P2) { if (!PROBE) STATS.misses++;
      let fn = TREE.jobs.get(key); if (!fn) { fn = treeJob(key, Tpx); TREE.jobs.set(key, fn); }
      const G = GPU(), sync = win('__HUBGEO_SYNC');
      if (sync) { let guard = 0; while (!fn() && guard++ < 2000); }
      else if (G) { if (!(typeof G.queued === 'function' && G.queued('tb:' + key))) { try { G.bake('tb:' + key, fn, { x: entry && entry.x, y: entry && entry.y }); } catch (e) {} } }
      else if (!PROBE) fn();   // (no queue: a slice a frame)
      if (PROBE) return true;
      const Q = TREE.pics.get(key); if (!Q) return false; return custom(kind, c, X, Y, k, t, o, entry); }
    const G = GPU(); if (G && typeof G.touch === 'function') { try { G.touch('tb:' + key + ':w'); G.touch('tb:' + key + ':c'); } catch (e) {} }
    if (PROBE) return true;
    const fade = o && o.fade != null ? clamp(o.fade, 0, 1) : 1, x0 = X - P2.ox * sc, y0 = Y - P2.oy * sc, w = P2.wood.width * sc, h = P2.wood.height * sc, ga = c.globalAlpha;
    c.drawImage(P2.wood, x0, y0, w, h);
    // the crown sways gently (a slow drift and a quicker shiver), thinning when the pet is behind it
    const sx = (Math.sin(t * 0.55 + 0.4) * 0.9 + Math.sin(t * 1.35) * 0.3) * k, sy = Math.sin(t * 0.8) * 0.25 * k;
    c.globalAlpha = ga * (0.35 + 0.65 * fade); c.drawImage(P2.crown, x0 + sx, y0 + sy, w, h); c.globalAlpha = ga;
    // soft light caught in the crown, and petals drifting down
    const glow2 = (gx, gy, r, a) => { if (G && typeof G.glow === 'function') G.glow(c, gx, gy, r, '#FFE4EE', a); else glowFallback(c, gx, gy, r, a); };
    const top = Y - 24 * CE * 10 * k;
    glow2(X - 5 * 10 * k + sx, top + 30 * k, 60 * k, (0.12 + 0.04 * Math.sin(t * 0.9)) * fade); glow2(X + 4 * 10 * k + sx, top + 70 * k, 44 * k, (0.08 + 0.04 * Math.sin(t * 1.3 + 1)) * fade);
    const n = lowFx() ? 6 : 14, pet = TREE.petals, spr = petalSpr(), dt = Math.min(0.1, Math.max(0, t - (TREE.lastT || t))); TREE.lastT = t;
    while (pet.length < n) pet.push({ u: Math.random(), x: (Math.random() - 0.5) * 22, y: (Math.random() - 0.5) * 10, z: 6 + Math.random() * 16, vz: 1.1 + Math.random() * 0.9, ph: Math.random() * TAU, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 3, life: 0 });
    if (pet.length > n) pet.length = n;
    for (const q of pet) { q.z -= q.vz * dt; q.x += (Math.sin(t * 1.3 + q.ph) * 0.9 + 0.35) * dt; q.rot += q.vr * dt; q.life += dt;
      if (q.z <= 0) { q.x = (Math.random() - 0.5) * 28; q.y = (Math.random() - 0.5) * 12; q.z = 12 + Math.random() * 12; q.life = 0; }
      const px = X + q.x * 10 * k, py = Y + ((q.y - 2.4) * SE - q.z * CE) * 10 * k, s = (7 + 3 * Math.sin(q.ph)) * k, a = Math.min(1, q.life / 0.6, q.z / 1.5) * 0.92;
      c.globalAlpha = ga * a; c.save(); c.translate(px, py); c.rotate(q.rot); c.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(t * 2.2 + q.ph))); c.drawImage(spr, -s / 2, -s / 3, s, s * 0.66); c.restore(); }
    c.globalAlpha = ga;
    return true;
  }
  function glowFallback(c, x, y, r, a) { const K = KIT(); try { if (globalThis.HubGeo && HubGeo.glow) HubGeo.glow(c, x, y, r, '#FFE4EE', a); } catch (e) {} void K; }
  function treeRelease() { for (const k of [...TREE.pics.keys()]) dropTree(k); TREE.pics.clear(); TREE.pend.clear(); TREE.jobs.clear(); TREE.petals.length = 0; const m = TREE.m; if (m && m.done) for (const q of [m.wood, m.crown, m.woodInk, m.crownInk]) if (q) GLM.free(q); }
  const treeOn = () => !SKIP.bigtree && (TREE.failed || 0) < 2 && usable();
  /* ======================= the picture ======================= */
  const models = new Map(), pics = new Map(), pend = new Map();
  let tick = 0;
  function render(m, S, pk, Tpx) {
    const t0 = now(), K = KIT();
    const pad = Math.ceil(Tpx * 0.4) + 3;
    let [x0, y0, x1, y1] = m.bb.map(v => v * Tpx);
    if (S.bb1) { const s = Tpx / 10; x0 = Math.min(x0, S.bb1[0] * s); y0 = Math.min(y0, S.bb1[1] * s); x1 = Math.max(x1, S.bb1[2] * s); y1 = Math.max(y1, S.bb1[3] * s); }
    const ox = Math.ceil(-x0 + pad), oy = Math.ceil(-y0 + pad), W = Math.ceil(x1 - x0 + pad * 2), H = Math.ceil(y1 - y0 + pad * 2);
    if (W > 4096 || H > 4096 || W < 2 || H < 2) return null;
    const Sg = { px: [1, 0, 0], py: [0, SE, -CE], pd: mul(V, 1 / 7),   /* (depth: +-50 units fill most of the depth range: the ink hull lies only 0.27 units behind its part) */ cl: [2 * Tpx / W, 2 * ox / W - 1, -2 * Tpx / H, 1 - 2 * oy / H], v: V, lk: LD, ls: LS, lr: LR, up: UP, low: lowFx(), rim: [1.0, 0.86, 0.66], amb: [1, 1, 1], t: 0 };
    const I3 = { R0: [1, 0, 0], R1: [0, 1, 0], R2: [0, 0, 1], T: [0, 0, 0], glow: 0, kind: 0 }, items = [];
    if (m.hull && !win('__HUBGEO_NOHULL')) items.push(Object.assign({ mesh: m.hull, alpha: 1 }, I3));
    if (m.mesh) items.push(Object.assign({ mesh: m.mesh, alpha: 1 }, I3));
    if (m.trans) items.push(Object.assign({ mesh: m.trans, alpha: 0.55 }, I3));
    const glc = GLM.render(W, H, Sg, items); if (!glc) return null;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    g.drawImage(glc, 0, 0, W, H, 0, 0, W, H);
    for (const it of items) GLM.free(it.mesh);
    if (S.parts.some(p => p.flat)) { K.gl.paintFlats(g, S, ox, oy, Tpx); STATS.flats++; }
    const pic = { cv, ox, oy, at: ++tick, gl: 1, bytes: W * H * 4 };
    const dt = now() - t0; STATS.bakes++; STATS.bakeMs += dt; STATS.pics++; STATS.bytes += pic.bytes;
    return pic;
  }
  function usable() {
    if (win('__HUBGEO_GL') === 0 || win('__HUB_GL') === 0) return false;
    if (typeof GLM === 'undefined' || !KIT() || STATS.fails >= 3) return false;
    if (!GLM.ok()) return false;
    if (GLM.soft && win('__HUB_GL') !== 1 && win('__HUBGEO_GL') !== 1) return false;
    return true;
  }
  // a job: build the model (in slices), then render the picture; true when finished (made or given up)
  function job(pk, S, key, Tpx) {
    return () => {
      if (!usable()) { pend.delete(pk); return true; }
      let m = models.get(key); if (!m) { m = newModel(); models.set(key, m); }
      if (m.failed) { pend.delete(pk); return true; }
      if (!m.done) { stepModel(m, S, win('__HUBGEO_SYNC') ? 1e9 : 6); if (!m.done) return !!m.failed && (pend.delete(pk), true); }
      let pic = null; try { pic = render(m, S, pk, Tpx); } catch (e) { STATS.fails++; if (win('__HUBGEO_DEBUG')) console.log('TBGL render failed', e && e.stack); }
      pend.delete(pk);
      if (pic) { pics.set(pk, pic); const K = KIT(); if (K && K.sprites) K.sprites.delete(pk); const G = GPU(); if (G && typeof G.pic === 'function') { try { G.pic('tb:' + pk, pic.cv, () => dropPic(pk)); } catch (e) {} } }
      else models.get(key).failed = true;
      return true;
    };
  }
  // the local runner when TP's queue is not there: a few ms a frame
  let winT = 0, spent = 0;
  function pump() {
    const t = now(); if (t - winT > 14) { winT = t; spent = 0; }
    const budget = win('__HUBGEO_SYNC') ? 1e9 : 6;
    for (const [pk, J] of pend) { if (spent >= budget) break; const t1 = now(); let done = false; try { done = J.fn(); } catch (e) { done = true; pend.delete(pk); } spent += now() - t1; if (!done) break; }
  }
  // 24b's draw asks for the GPU picture of a scene at a sharpness: the picture, or null (and the bake is queued)
  let PROBE = null;
  function sprite(S, key, Tpx, entry, kind) {
    if (SKIP[kind] || !S || !S.parts || !S.parts.length) return null;
    if (kind === 'bigtree' && treeOn()) return null;   // (v480 TB: the great cherry has its own model; its 2D picture holds until that is baked)
    const pk = key + '|' + Tpx.toFixed(2), p = pics.get(pk);
    if (p) { p.at = ++tick; const G = GPU(); if (G && typeof G.touch === 'function') { try { G.touch('tb:' + pk); } catch (e) {} } return p; }
    if (!usable()) return null;
    if (!PROBE) STATS.misses++;
    const G = GPU(), ext = !!G && !win('__HUBGEO_SYNC');
    let J = pend.get(pk);
    if (!J) { J = { fn: job(pk, S, key, Tpx) }; pend.set(pk, J); }
    // (TP's queue: handed over once, and again if that queue let it go - the town was released, or the job ran too long)
    if (ext && !(typeof G.queued === 'function' && G.queued('tb:' + pk))) { try { G.bake('tb:' + pk, J.fn, { x: entry && entry.x, y: entry && entry.y }); J.ext = 1; } catch (e) { J.ext = 0; } }
    if (!J.ext && !PROBE) pump();
    return pics.get(pk) || PROBE;
  }
  /* on town entry (HubGPU.onWarm): every building and prop of the layout is asked for once at the town's zoom, so their bakes are all
     queued (nearest first) during the warm-up instead of one by one as they come into view; nothing is painted meanwhile */
  function warm() {
    let H = null; try { H = globalThis.HubCore || null; } catch (e) { H = null; } const h = H && H.hub; if (!h || !(h.k > 0) || !usable()) return;
    const L = H.HUB || (typeof HUB !== 'undefined' ? HUB : null); if (!L || typeof document === 'undefined') return;
    const cv = document.createElement('canvas'); cv.width = cv.height = 2; const c = cv.getContext('2d'); c.setTransform(h.dpr || 1, 0, 0, h.dpr || 1, 0, 0);
    PROBE = { cv, ox: 0, oy: 0, at: 0 };
    // (and what the facilities file adds: the six farm beds, dry and watered, and the greenhouse once it is built)
    const extra = (L.plots || []).map(([x, y]) => ({ kind: 'plot', x, y, w: 90, d: 70 })); if (L.greenhouseSite) { const g = L.greenhouseSite; extra.push({ kind: 'greenhouse', x: g.x, y: g.y, w: g.w, d: g.d, face: 's' }); }
    try { for (const e of L.buildings.concat(L.props, extra)) { try { const D = HubGeo.make(e); D.draw(c, 1, 1, h.k, 0, { fade: 1, lit: 0, stage: -1 }); if (e.kind === 'plot') D.draw(c, 1, 1, h.k, 0, { fade: 1, lit: 0, stage: -1, wet: true }); } catch (err) {} } } finally { PROBE = null; }
  }
  // drop every picture and the meshes' GPU buffers (the town was left); the next visit bakes again from the kept models
  function release() {
    treeRelease();
    for (const m of models.values()) { if (m.mesh) GLM.free(m.mesh); if (m.hull) GLM.free(m.hull); if (m.trans) GLM.free(m.trans); }
    const K = KIT(); for (const pk of pics.keys()) { const G = GPU(); if (G && typeof G.unpic === 'function') { try { G.unpic('tb:' + pk); } catch (e) {} } }
    pics.clear(); pend.clear(); STATS.pics = 0; STATS.bytes = 0; STATS.released++;
    if (K && K.sprites) K.sprites.clear();
  }
  // (a dropped picture: TP's memory cap let it go)
  function dropPic(k) { const pk = String(k).replace(/^tb:/, ''), p = pics.get(pk); if (p) { STATS.bytes -= p.bytes; STATS.pics--; pics.delete(pk); } }
  function hook() { const K = KIT(); if (!K) return false; K.gl.setGL({ sprite, custom }); const G = GPU(); if (G && typeof G.onRelease === 'function') { try { G.onRelease(release); } catch (e) {} } if (G && typeof G.onWarm === 'function') { try { G.onWarm(warm); } catch (e) {} } return true; }   // (both register once: HubGPU keeps a callback a single time)
  hook(); if (HASW) setTimeout(hook, 0);   // (again once every file has loaded: TP's HubGPU comes after this one)
  return { sprite, release, warm, skip: kind => { SKIP[kind] = 1; }, stats: () => Object.assign({}, STATS, { pending: pend.size, held: pics.size, mb: +(STATS.bytes / 1048576).toFixed(1), keptModels: models.size }), get usable() { return usable(); }, _models: models, _pics: pics, rehook: hook };
})();
globalThis.HubGeoGL = HubGeoGL;
