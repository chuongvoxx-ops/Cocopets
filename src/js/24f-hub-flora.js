/* ---------- (v479 TP) HubFlora: Pocket Town's trees, shrubs, rocks, reeds, flowers and crops as GPU models ----------
   Every plant and stone of the town (HUB.trees, the orchard, HUB.shrubs, HUB.rocks, the reeds along the river, the standing flower
   clumps, the six farm plots' crops in each growth stage) is a small low-poly GLM model in the town's cel look (TP-MAT 1270..1288 in
   20k5uz: three soft bands, a cool violet shadow, a warm light cap, each surface's own pattern; the ink is GLM's outline pass), rendered
   ONCE at the screen's resolution into a picture and blitted like today's sprites: a tree is two pictures (the trunk with its soft
   contact shadow, and the crown, which sways), a willow three (its hanging strands sway further), everything else one. The crowns are
   clusters of leafy, displaced spheres whose leaf clumps break the light bands; the pine is four scalloped tiers of needles; the cherry
   a pink cloud of blossom over dark branches; the willow a curtain of strands; rocks are speckled lumps with moss on their tops.
   The camera is the buildings' (GeoKit's 0.62 rad elevation, 10 world px a model unit), the key light from the upper left as the
   ground's. Bakes go through HubGPU's queue (24e: nearest first, a time budget a frame; the 2D sprite is drawn until the picture is
   ready), pictures are counted in its memory and let go with the town (meshes' GPU buffers freed).
   The kit wraps HubLand.entities() (24c): each landscape entity keeps its 2D draw as the fallback. Crops: 24d's plots call crop().
   window.__HUB_GL = 0 (or no WebGL, a software rasteriser unless __HUB_GL = 1): the 2D art exactly as before. */
globalThis.HubFlora = (() => {   /* (a global property, not a const: files loaded before this one may test typeof HubFlora safely) */
  'use strict';
  const TAU = Math.PI * 2, EL = 0.62, SE = Math.sin(EL), CE = Math.cos(EL), U = 10;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const hash = (x, y, s) => { let h = (Math.floor(x) * 374761393 + Math.floor(y) * 668265263 + ((s | 0) + 1) * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const rng = seed => { let a = seed | 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const vnrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const GPU = () => globalThis.HubGPU || null;
  /* ---- the materials (TP-MAT, 20k5uz) ---- */
  const M = { OAK: 1270, APPLE: 1270.1, WILLOW: 1270.2, SHRUB: 1270.3, CROPL: 1270.4, BLOSSOM: 1271, ROSE: 1271.1, PINK: 1271.2, BUTTER: 1271.3, WHITE: 1271.4, PINE: 1272,
    BARK: 1273, CBARK: 1273.1, PBARK: 1273.2, STEM: 1273.3, STRAW: 1273.4, ROCK: 1274, MOSS: 1274.1, PEBBLE: 1274.2, APPLEF: 1275, BERRY: 1275.1, CARROT: 1275.2, PUMPKIN: 1275.3, STARF: 1275.4, REED: 1276, CATTAIL: 1276.1 };
  /* the light (world: x east, y south toward the viewer, z up): the ground's warm key from the upper left, a pale rim from behind right */
  const LT = { lk: vnrm([-0.78, 0.2, 0.6]), ls: vnrm([-0.32, 0.5, 0.82]), lr: vnrm([0.62, -0.55, 0.42]), up: [0, 0, 1], amb: [1.02, 1.0, 0.97], rim: [1.0, 0.94, 0.82] };
  const OUTC = [0.17, 0.14, 0.2], PX = [1, 0, 0], PY = [0, SE, -CE], PD = [0, CE, SE];
  let NOGL = false, FAILS = 0;
  const glOn = () => { if (NOGL) return false; const G = GPU(); return !!(G && G.on()); };
  /* ================= the renderer: parts -> one picture ================= */
  const GLI = [];
  function boundsOf(mesh) { if (mesh._bb) return mesh._bb; const p = mesh.pos; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; }
    return (mesh._bb = [x0, y0, z0, x1, y1, z1]); }
  /* parts: [{ mesh, s (scale), t ([x, y, z] units), kind, wear }]; o: { res (picture px a world px), shadow: [dx, dy, rx, ry, a] world px,
     outline (world px) }. Returns { cv, ax, ay, res } (ax, ay: where the model's origin falls in the picture, in its px) or null */
  function render(parts, o) {
    const G = typeof GLM !== 'undefined' ? GLM : null; if (!G) return null;
    const res = o.res, pad = 2 + (o.outline || 1) * 1.5;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    parts = parts.filter(P => P && P.mesh && P.mesh.nv > 0); if (!parts.length) return null;
    for (const P of parts) { const b = boundsOf(P.mesh), s = P.s || 1, t = P.t || [0, 0, 0];
      const Rm = P.R; for (let q = 0; q < 8; q++) { const lx = (q & 1 ? b[3] : b[0]) * s, ly = (q & 2 ? b[4] : b[1]) * s, lz = (q & 4 ? b[5] : b[2]) * s, x = (Rm ? Rm[0][0] * lx + Rm[1][0] * ly + Rm[2][0] * lz : lx) + t[0], y = (Rm ? Rm[0][1] * lx + Rm[1][1] * ly + Rm[2][1] * lz : ly) + t[1], z = (Rm ? Rm[0][2] * lx + Rm[1][2] * ly + Rm[2][2] * lz : lz) + t[2], sx = x * U, sy = (y * SE - z * CE) * U;   /* (the part's rotation and scale too: posed parts were cut at the box's edge) */
        if (sx < bx0) bx0 = sx; if (sx > bx1) bx1 = sx; if (sy < by0) by0 = sy; if (sy > by1) by1 = sy; } }
    const sh = o.shadow; if (sh) { bx0 = Math.min(bx0, sh[0] - sh[2]); bx1 = Math.max(bx1, sh[0] + sh[2]); by0 = Math.min(by0, sh[1] - sh[3]); by1 = Math.max(by1, sh[1] + sh[3]); }
    bx0 -= pad; by0 -= pad; bx1 += pad; by1 += pad; if (!(bx1 > bx0)) return null;
    const bw = bx1 - bx0, bh = by1 - by0, W = Math.max(2, Math.min(1600, Math.ceil(bw * res))), H = Math.max(2, Math.min(1600, Math.ceil(bh * res))), kx = W / bw, ky = H / bh;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * U / bw, 2 * (0 - bx0) / bw - 1, -2 * U / bh, 1 - 2 * (0 - by0) / bh], v: PD, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: LT.up, low: lowFx(), rim: LT.rim, amb: LT.amb, t: 0,
      outline: o.outline === 0 ? 0 : Math.max(1, (o.outline || 1.1) * kx), outlineCol: OUTC, outlineBias: 0.032, keep: 2 };
    const items = []; let n = 0;
    for (const P of parts) { const s = P.s || 1, t = P.t || [0, 0, 0], g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      const R = P.R || null; g.mesh = P.mesh;
      for (let i = 0; i < 3; i++) { g.R0[i] = (R ? R[0][i] : i === 0 ? 1 : 0) * s; g.R1[i] = (R ? R[1][i] : i === 1 ? 1 : 0) * s; g.R2[i] = (R ? R[2][i] : i === 2 ? 1 : 0) * s; g.T[i] = t[i]; }
      g.alpha = 1; g.glow = P.glow || 0; g.glow2 = 0; g.spill = 0; g.kind = P.kind || 0; g.wear = P.wear == null ? 0.3 : P.wear; g.fx = 0; g.outline = P.outline; g.first = 0; g.cnt = 0; items.push(g); }
    let glc = null; try { glc = G.render(W, H, S, items); } catch (e) { glc = null; }
    if (!glc) { if (++FAILS >= 3) NOGL = true; return null; }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    if (sh) { const X = (sh[0] - bx0) * kx, Y = (sh[1] - by0) * ky, rx = sh[2] * kx, ry = sh[3] * ky, g = c.createRadialGradient(X, Y, 0, X, Y, rx); g.addColorStop(0, `rgba(24,30,26,${sh[4]})`); g.addColorStop(0.6, `rgba(24,30,26,${sh[4] * 0.55})`); g.addColorStop(1, 'rgba(24,30,26,0)');
      c.save(); c.translate(X, Y); c.scale(1, ry / rx); c.translate(-X, -Y); c.fillStyle = g; c.beginPath(); c.arc(X, Y, rx, 0, TAU); c.fill(); c.restore(); }
    c.drawImage(glc, 0, 0, W, H, 0, 0, W, H);
    return { cv, ax: -bx0 * kx, ay: -by0 * ky, res: kx };
  }
  /* ================= the meshes ================= */
  const B0 = q => GLM.builder(q);
  /* a leafy blob: a sphere of radius r at c, displaced in clumps (sd its seed), flattened underneath; o.sy, o.sz squash; ao darker below */
  function blob(B, c, r, m, sd, o) { o = o || {}; const sx = o.sx || 1, sy = o.sy || 1, sz = o.sz || 1, cl = o.clump == null ? 1 : o.clump, nu = o.nu || 22, nv = o.nv || 14;
    const pt = (u, v) => { const th = (0.002 + 0.996 * v) * Math.PI, ph = u * TAU, st = Math.sin(th), ct = Math.cos(th);
      const d = 1 + cl * (0.07 * Math.sin(ph * 5 + sd) * Math.sin(th * 4 + sd * 1.3) + 0.035 * Math.sin(ph * 8 + th * 6 + sd * 2.1));
      const zz = ct < 0 ? ct * (o.flat == null ? 0.72 : o.flat) : ct; return [c[0] + r * sx * st * Math.cos(ph) * d, c[1] + r * sy * st * Math.sin(ph) * d, c[2] + r * sz * zz * d]; };
    // occlusion: each clump darker underneath, and (o.crown: [cx, cz0, cz1, back]) the whole crown darker low, behind and to the right
    const C0 = o.crown; B.surf(pt, nu, nv, () => m, { flip: true, a: (u, v) => { let a = 0.98 - Math.pow(v, 1.6) * (o.dark == null ? 0.55 : o.dark); if (C0) { const p = pt(u, v), h = clamp((p[2] - C0[1]) / (C0[2] - C0[1]), 0, 1); a *= (0.62 + 0.38 * Math.sqrt(h)) * (p[1] < C0[3] ? 0.8 : 1); } return clamp(a, 0, 1); } }); return B; }
  /* a ribbon blade: from base p0, up/along a curved path f(v) -> [x, y, z], width w(v) across direction `across` */
  function blade(B, f, w, across, m, nv, o) { o = o || {}; B.surf((u, v) => { const p = f(v), h = (u - 0.5) * w(v); return [p[0] + across[0] * h, p[1] + across[1] * h, p[2] + across[2] * h]; }, 1, nv || 6, () => m, { flip: !!o.flip, e: () => 0 }); return B; }
  const MESH = new Map(), allMeshes = [];
  function meshOf(key, build) { let m = MESH.get(key); if (m) return m; const q = lowFx() ? 0.7 : 1; m = build(q); MESH.set(key, m); for (const k in m) if (m[k] && m[k].pos) allMeshes.push(m[k]); return m; }
  /* the trees: blob tables from the 2D art (px from the trunk top: x, y up, r), lifted into 3D: z = trunk top + up / (10 cos EL) */
  const TREES = {
    oak: { th: 30, mat: M.OAK, bark: M.BARK, blobs: [[-22, -16, 24], [22, -18, 24], [-30, -40, 20], [30, -42, 20], [0, -34, 30], [-10, -62, 24], [14, -64, 22], [0, -82, 18]], sway: 2.2 },
    apple: { th: 22, mat: M.APPLE, bark: M.BARK, blobs: [[-16, -14, 19], [16, -14, 19], [0, -30, 24], [-12, -46, 16], [12, -46, 16], [0, -58, 13]], sway: 1.8, fruit: M.APPLEF },
    cherry: { th: 28, mat: M.BLOSSOM, bark: M.CBARK, blobs: [[-26, -14, 20], [24, -16, 22], [-34, -36, 17], [32, -38, 18], [-2, -30, 26], [-14, -56, 20], [14, -58, 19], [0, -76, 15]], sway: 2.8, branches: true },
    willow: { th: 32, mat: M.WILLOW, bark: M.BARK, blobs: [[-26, -44, 24], [26, -46, 24], [0, -62, 30], [-12, -82, 18], [14, -82, 17]], sway: 3.4, strands: true },
    pine: { th: 0, sway: 1.2 },
  };
  const upZ = px => px / (U * CE);
  function treeMesh(kind, v) {
    return meshOf('tree:' + kind + ':' + v, q => {
      const T = TREES[kind], R = rng(1000 + v * 77 + kind.length * 13), out = {};
      if (kind === 'pine') {
        const C = B0(q), Bb = B0(q); Bb.tube([0, 0, 0], [0, 0, 1.5], 0.5, 0.4, M.PBARK, { seg: 8, cap0: 'flat', cap1: false });
        for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + R(); Bb.tube([0, 0, 0.25], [Math.cos(a) * 0.9, Math.sin(a) * 0.6, -0.05], 0.22, 0.06, M.PBARK, { seg: 5, cap0: false, cap1: 'round' }); }
        const VW = [1, 0.92, 1.08, 0.97][v], VH = [1, 1.06, 0.95, 1.1][v], tiers = [[0.9, 4.3, 4.1], [3.7, 3.6, 3.9], [6.3, 2.85, 3.6], [8.7, 2.0, 3.4]].map(([zb, rb, h]) => [zb * VH, rb * VW, h * VH]);
        tiers.forEach(([zb, rb, h], ti) => { const sc = 8 + ti, ph0 = R() * TAU, nu = Math.round(36 * q) + 8, nv = Math.max(4, Math.round(6 * q));
          C.surf((u, w) => { const ph = u * TAU, sca = 0.5 + 0.5 * Math.cos(ph * sc + ph0), rr = rb * Math.pow(w, 0.92) * (1 + 0.05 * Math.sin(ph * 17 + ti)) * (1 + 0.04 * sca * w), z = zb + h * (1 - w) - 0.55 * sca * w * w * w + (w > 0.6 ? (Math.sin(ph * 5 + ti) * 0.12) : 0);
            return [Math.cos(ph) * rr, Math.sin(ph) * rr * 0.98, z]; }, nu, nv, () => M.PINE, { flip: true, a: (u, w) => 0.55 + 0.45 * (1 - w * 0.8) });
          C.surf((u, w) => { const ph = u * TAU, sca = 0.5 + 0.5 * Math.cos(ph * sc + ph0), rr = rb * (1 - w) * 0.98, z = zb - 0.55 * sca * (1 - w) + w * 0.9; return [Math.cos(ph) * rr, Math.sin(ph) * rr, z]; }, nu, 2, () => M.PINE, { flip: false, a: () => 0.2 }); });
        out.crown = C.done(); out.base = Bb.done(); return out; }
      const th = upZ(T.th), Bb = B0(q), C = B0(q);
      // the trunk: a tapered column into the crown, root flare, a soft lean
      const lean = (R() - 0.5) * 0.25, top = [lean, 0, th + 1.4];
      Bb.tube([0, 0, 0], top, kind === 'apple' ? 0.55 : 0.72, 0.46, T.bark, { seg: Math.round(10 * q) + 2, cap0: 'flat', cap1: 'round', rings: 3 });
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4 + R() * 0.5; Bb.tube([Math.cos(a) * 0.25, Math.sin(a) * 0.2, 0.5], [Math.cos(a) * 1.15, Math.sin(a) * 0.8, -0.05], 0.34, 0.08, T.bark, { seg: 6, cap0: false, cap1: 'round' }); }
      if (T.branches) for (const [bx, bz] of [[-2.1, 3.4], [2.3, 3.6], [0.2, 5.0], [-0.9, 4.6]]) C.tube([lean * 0.6, 0.1, th + 0.6], [bx, 0.45, th + bz], 0.3, 0.12, T.bark, { seg: 6, cap0: false, cap1: 'round' });
      else for (const [bx, bz] of [[-1.6, 2.6], [1.7, 2.8]]) C.tube([lean * 0.6, 0, th + 0.5], [bx, 0, th + bz], 0.32, 0.14, T.bark, { seg: 6, cap0: false, cap1: 'round' });
      // the crown: the 2D blobs in depth: the low, outer ones forward, the high ones back
      const VX = [1, -1, 1.08, -0.94][v], VZ = [1, 1, 0.94, 1.07][v], bl = T.blobs.map(([x0, y0, r], i) => { const x = x0 * VX, y = y0 * VZ, up = -y, depth = (up < 36 ? 0.9 : up < 60 ? 0.15 : -0.55) + (R() - 0.5) * 0.6 + (Math.abs(x) > 25 ? -0.3 : 0.2); return [x / U + (R() - 0.5) * 0.35, depth, th + upZ(up) + (R() - 0.5) * 0.3, r / U * (1.04 + R() * 0.08)]; });
      // a second ring of smaller clumps behind, so the crown has a back (seen through the gaps)
      const back = T.blobs.slice(0, 4).map(([x, y, r]) => [x / U * 0.55, -1.2, th + upZ(-y) + 0.9, r / U * 0.62]);
      const nu = Math.round(22 * q) + 4, nv = Math.round(14 * q) + 3;
      const zlo = th + 0.2, zhi = th + upZ(Math.max(...T.blobs.map(b => -b[1] + b[2]))); back.concat(bl).forEach(([x, y, z, r], i) => blob(C, [x, y, z], r, T.mat, i * 1.7 + v * 3.1, { nu, nv, dark: kind === 'cherry' ? 0.4 : 0.55, crown: [0, zlo, zhi, -0.6] }));
      if (T.fruit) for (let i = 0; i < 9; i++) { const b = bl[i % bl.length], a = -Math.PI * 0.15 + R() * Math.PI * 1.1, e = 0.15 + R() * 0.5, d = b[3] * 0.98;
        C.sph([b[0] + Math.cos(a) * Math.cos(e) * d, b[1] + Math.sin(a) * Math.cos(e) * d * 0.9 + 0.2, b[2] + Math.sin(e) * d * 0.6 - 0.2], 0.33, T.fruit, 8); }
      out.crown = C.done(); out.base = Bb.done();
      if (T.strands) { const S = B0(q), N = Math.round(46 * q) + 6;
        for (let i = 0; i < N; i++) { const u = i / (N - 1), a = Math.PI * (-0.12 + 1.24 * u) + (R() - 0.5) * 0.12, rad = 4.5 + R() * 0.6, sw = Math.sin(u * Math.PI), z0 = th + 4.2 + sw * 1.2 + R() * 0.5, L = 3.6 + sw * 3.8 + R() * 1.6, z1 = Math.max(0.7, z0 - L), ox = Math.cos(a), oy = Math.sin(a) * 0.62 + 0.25;
          const f = w => [ox * rad * (0.82 + 0.26 * Math.sin(Math.min(1, w * 1.6) * Math.PI / 2)), oy * rad * (0.82 + 0.28 * Math.sin(Math.min(1, w * 1.6) * Math.PI / 2)), z0 + (z1 - z0) * w];
          blade(S, f, w => 0.6 * (1 - w * 0.5), [-Math.sin(a), Math.cos(a) * 0.62, 0], i % 3 === 0 ? M.WILLOW : M.OAK, 6); }
        out.strands = S.done(); }
      return out; });
  }
  function shrubMesh(v) { return meshOf('shrub:' + v, q => { const C = B0(q), R = rng(300 + v * 31), nu = Math.round(14 * q) + 4, nv = Math.round(9 * q) + 3;
    const B = [[-14, -10, 14], [14, -11, 14], [0, -18, 17], [-6, -26, 10], [8, -27, 10]].map(([x, y, r], i) => [x / U, (i < 2 ? 0.5 : i === 2 ? 0 : -0.4) + (R() - 0.5) * 0.3, upZ(-y) - 0.2, r / U * 1.05]);
    B.forEach(([x, y, z, r], i) => blob(C, [x, y, z], r, M.SHRUB, i * 2.3 + v, { nu, nv, flat: 0.5 }));
    const Fn = C, cols = [M.PINK, M.BUTTER, M.WHITE]; for (let i = 0; i < 7; i++) { const b = B[i % B.length], a = -0.2 + R() * 3.4, e = 0.2 + R() * 0.6, d = b[3] * 1.0, c = [b[0] + Math.cos(a) * Math.cos(e) * d, b[1] + Math.sin(a) * Math.cos(e) * d * 0.8 + 0.25, b[2] + Math.sin(e) * d * 0.7];
      flower(Fn, c, 0.32, cols[(i + v) % 3]); }
    return { crown: C.done() }; }); }
  /* a five-petal flower head facing up-and-out at c (radius r) */
  function flower(B, c, r, m) { for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; B.ell([c[0] + Math.cos(a) * r * 0.9, c[1] + Math.sin(a) * r * 0.75, c[2] + 0.05], [r * 0.75, r * 0.55, r * 0.22], m, { seg: 6, rings: 3 }); } B.sph([c[0], c[1], c[2] + 0.12], r * 0.38, M.BUTTER, 6); return B; }
  function rockMesh(v) { return meshOf('rock:' + v, q => { const C = B0(q), R = rng(500 + v * 19), m = v === 1 ? M.MOSS : M.ROCK, sd = v * 2.7, nu = Math.round(14 * q) + 4, nv = Math.round(9 * q) + 3;
    const lump = (c, rx, ry, rz, mm, s2) => C.surf((u, w) => { const th = (0.002 + 0.996 * w) * Math.PI, ph = u * TAU, st = Math.sin(th), ct = Math.cos(th), d = 1 + 0.12 * Math.sin(ph * 3 + s2) * Math.sin(th * 2 + s2) + 0.07 * Math.sin(ph * 7 + th * 5 + s2 * 2) + 0.06 * Math.abs(Math.sin(ph * 4 + s2 * 3));
      return [c[0] + rx * st * Math.cos(ph) * d, c[1] + ry * st * Math.sin(ph) * d, Math.max(0, c[2] + rz * ct * d)]; }, nu, nv, () => mm, { flip: true, a: (u, w) => clamp(1 - w * 0.6, 0.3, 1) });
    lump([0, 0, 0.55], 2.1, 1.6, 1.45, m, sd); lump([1.7, 0.9, 0.2], 0.75, 0.6, 0.55, M.PEBBLE, sd + 1.3); if (v === 2) lump([-1.6, 0.8, 0.15], 0.55, 0.45, 0.4, M.PEBBLE, sd + 2.1);
    return { crown: C.done() }; }); }
  function reedMesh(v) { return meshOf('reed:' + v, q => { const C = B0(q), Fn = B0(q), R = rng(700 + v * 23);
    for (let i = 0; i < 8; i++) { const x = (-1.3 + i * 0.37 + (R() - 0.5) * 0.25), y = (R() - 0.5) * 0.8, h = upZ(26 + R() * 22), lean = (R() - 0.5) * 1.2, a = R() * TAU;
      blade(Fn, w => [x + lean * w * w, y, h * w], w => 0.42 * (1 - w * 0.8), [Math.cos(a), Math.sin(a) * 0.5, 0], M.REED, 5);
      if (R() < 0.55) C.ell([x + lean, y, h * 0.92], [0.17, 0.17, 0.62], M.CATTAIL, { seg: 6, rings: 4 }); }
    return { crown: C.done(), fine: Fn.done() }; }); }
  function clumpMesh(v) { return meshOf('clump:' + v, q => { const Fn = B0(q), C = Fn, R = rng(900 + v * 41), cols = [M.ROSE, M.PINK, M.BUTTER, M.WHITE];
    for (let i = 0; i < 6; i++) { const x = -1.2 + i * 0.5 + (R() - 0.5) * 0.2, y = (R() - 0.5) * 0.7, h = upZ(10 + R() * 10), fx = x + (R() - 0.5) * 0.6;
      C.tube([x, y, 0], [fx, y, h], 0.07, 0.05, M.STEM, { seg: 4, cap0: false, cap1: false }); C.ell([x + 0.25, y + 0.1, h * 0.35], [0.28, 0.12, 0.05], M.CROPL, { seg: 6, rings: 2 });
      flower(C, [fx, y, h], 0.26, cols[(i + v) % 4]); }
    return { crown: null, fine: Fn.done() }; }); }
  /* ---- the crops: six plants on a bed (90 x 70 world px), each crop in four stages ---- */
  const PD0 = 70 / (SE * U), PLANTS = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) PLANTS.push([(i - 1) * 2.5, -PD0 / 2 + (r - 0.5) * PD0 * 0.42, 0.9]);
  function cropMesh(crop, stage) { return meshOf('crop:' + crop + ':' + stage, q => { const C = B0(q), Fn = B0(q), g = clamp(stage / 3, 0, 1), s = 0.45 + g * 0.85, R = rng(1300 + stage * 7 + crop.length * 3);
    /* each plant built round its own base, then scaled up as the 2D's bold plants (CS) and set on its spot */
    const CS = 1.65, plant = (pi, x, y, z, rot) => {
      if (crop === 'carrot') { const nf = 4 + stage; for (let k = 0; k < nf; k++) { const a = rot + k / nf * TAU, out = 0.25 + 0.2 * g, h = (0.9 + 1.4 * g) * (0.8 + R() * 0.4);
          blade(Fn, w => [x + Math.cos(a) * out * w * 2, y + Math.sin(a) * out * w * 1.4, z + h * Math.sin(w * 1.4) / Math.sin(1.4)], w => 0.32 * s * (1 - w * 0.7), [-Math.sin(a), Math.cos(a), 0], M.CROPL, 4); }
        if (stage === 3) C.tube([x, y + 0.25, z + 0.12], [x, y + 0.25, z - 0.2], 0.24, 0.16, M.CARROT, { seg: 8, cap0: 'round', cap1: false });
        return; }
      if (crop === 'pumpkin') { const nl = 2 + Math.min(3, stage + 1); for (let k = 0; k < nl; k++) { const a = rot + k / nl * TAU, d = 0.35 + 0.35 * g; Fn.ell([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, z + 0.25 + 0.15 * g], [0.55 * s, 0.45 * s, 0.1], M.CROPL, { seg: 8, rings: 3 }); }
        Fn.tube([x, y, z], [x + 0.6 * s, y - 0.3, z + 0.3], 0.06, 0.04, M.STEM, { seg: 4, cap0: false, cap1: false });
        if (stage === 2) flower(Fn, [x + 0.2, y + 0.3, z + 0.55], 0.26, M.BUTTER);
        if (stage === 3) { C.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [x + 0.35, y + 0.55, z + 0.55]); C.ell([0, 0, 0], [0.82, 0.72, 0.58], M.PUMPKIN, { seg: 14, rings: 7 }); C.tube([0, 0, 0.5], [0.08, 0, 0.82], 0.1, 0.07, M.STEM, { seg: 5, cap0: false, cap1: 'flat' }); C.pop(); }
        return; }
      if (crop === 'starfruit' && stage >= 2) { const h = 1.1 + 0.4 * (stage - 2); Fn.tube([x, y, z], [x, y, z + h], 0.13, 0.09, M.BARK, { seg: 6, cap0: false, cap1: false });
        blob(C, [x, y, z + h + 0.55], 0.8, M.CROPL, pi * 1.3 + stage, { nu: 12, nv: 7, flat: 0.7 });
        if (stage === 3) for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.3, fx = x + Math.cos(a) * 0.5, fy = y + 0.85, fz = z + h + 0.45 + Math.sin(a) * 0.35, pts = [];
          for (let m2 = 0; m2 < 10; m2++) { const aa = m2 / 10 * TAU - Math.PI / 2, rr = m2 % 2 ? 0.17 : 0.38; pts.push([Math.cos(aa) * rr, Math.sin(aa) * rr]); }
          C.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [fx, fy, fz]); C.prism(pts, -0.1, 0.1, M.STARF, { b: 0.04 }); C.pop(); }
        return; }
      // sunberry and young starfruit: a leafy fan, then a bush; flowers, then berries
      if (crop === 'sunberry' && stage >= 1) { const r0 = 0.42 + 0.3 * g; blob(C, [x, y, z + r0 * 0.8], r0, M.CROPL, pi * 1.9 + stage, { nu: 12, nv: 7, flat: 0.6 }); blob(C, [x - r0 * 0.6, y + 0.15, z + r0 * 0.55], r0 * 0.7, M.CROPL, pi + 4, { nu: 10, nv: 6, flat: 0.6 });
        if (stage === 2) for (let k = 0; k < 3; k++) Fn.sph([x + (k - 1) * 0.35, y + r0 * 0.7, z + r0 * 1.2 + (k % 2) * 0.15], 0.11, M.WHITE, 6);
        if (stage === 3) for (let k = 0; k < 5; k++) Fn.sph([x + (k - 2) * 0.27, y + r0 * 0.72, z + r0 * (0.8 + (k % 2) * 0.45)], 0.17, M.BERRY, 7);
        return; }
      const n = 3 + Math.min(2, stage); for (let k = 0; k < n; k++) { const a = rot + k / n * TAU, L = (0.55 + 0.6 * g) * (0.85 + R() * 0.3);
        blade(Fn, w => [x + Math.cos(a) * L * w, y + Math.sin(a) * L * w * 0.8, z + 0.5 * L * Math.sin(w * 2.4) + 0.05], w => 0.55 * s * Math.sin(Math.PI * Math.min(1, 0.12 + w)), [-Math.sin(a), Math.cos(a), 0], M.CROPL, 4); } };
    PLANTS.forEach(([px, py, pz], pi) => { const j = (R() - 0.5) * 0.3, jy = (R() - 0.5) * 0.3, rot = R() * TAU; for (const Bq of [C, Fn]) Bq.push([CS, 0, 0], [0, CS, 0], [0, 0, CS], [px + j, py + jy, pz]); plant(pi, 0, 0, 0, rot); C.pop(); Fn.pop(); });
    return { crown: C.done(), fine: Fn.done() }; }); }
  /* ================= pictures ================= */
  const PICS = new Map();   // key -> { cv, ax, ay, res }
  const resOf = (c, k) => { const a = c.getTransform ? c.getTransform().a : 1; return Math.round(k * Math.max(1, Math.min(3, a || 1)) * 20) / 20; };
  function picKey(base, res) { return 'fl:' + base + '@' + res.toFixed(2); }
  /* the picture for (base, res): ready, or queued (null now); a picture at another resolution stands in while the new one bakes */
  const lastRes = new Map();
  function getPic(base, res, x, y, make) {
    const key = picKey(base, res), P = PICS.get(key); if (P) { const G = GPU(); if (G) G.touch(key); return P; }
    const G = GPU(); if (!G) return null;
    if (!G.queued(key)) G.bake(key, () => { if (!glOn()) return true; const t0 = now(); let pic = null; try { pic = make(res); } catch (e) { pic = null; if (typeof console !== 'undefined') console.warn('HubFlora bake ' + base, e); }
      if (pic) { PICS.set(key, pic); lastRes.set(base, key); G.pic(key, pic.cv, () => { PICS.delete(key); if (lastRes.get(base) === key) lastRes.delete(base); }); } stats.bakes++; stats.bakeMs += now() - t0; return true; }, { x, y });
    const alt = lastRes.get(base); return alt ? PICS.get(alt) || null : null; }
  function blit(c, P, X, Y, k, alpha) { const f = k / P.res, a = c.getTransform ? c.getTransform().a || 1 : 1, x = Math.round((X - P.ax * f) * a) / a, y = Math.round((Y - P.ay * f) * a) / a;
    if (alpha != null && alpha < 0.999) { const ga = c.globalAlpha; c.globalAlpha = ga * alpha; c.drawImage(P.cv, x, y, P.cv.width * f, P.cv.height * f); c.globalAlpha = ga; } else c.drawImage(P.cv, x, y, P.cv.width * f, P.cv.height * f); stats.blits++; }
  const OUT = 1.15, parts2 = (m, s) => [{ mesh: m.crown, s: s || 1 }, { mesh: m.fine, s: s || 1, outline: false }];
  /* ---- the entities' GPU draws ---- */
  const windNow = () => { try { return globalThis.HubLand ? HubLand.wind : 0.5; } catch (e) { return 0.5; } };
  function drawTree(e, c, X, Y, k, t, o) {
    const kind = TREES[e.tree] ? e.tree : 'oak', s = Math.round((e.size || 1) * 10) / 10, v = (e.seed || 0) % 4, res = resOf(c, k), base = kind + ':' + v + ':' + s;
    const Pb = getPic(base + ':b', res, e.x, e.y, r => { const m = treeMesh(kind, v); return render([{ mesh: m.base, s }], { res: r, outline: OUT, shadow: [1, 1, (kind === 'pine' ? 16 : 13) * s, (kind === 'pine' ? 6 : 5) * s, 0.4] }); });
    const Pc = getPic(base + ':c', res, e.x, e.y - 1, r => { const m = treeMesh(kind, v); return render([{ mesh: m.crown, s, wear: v * 0.37 + 0.1 }], { res: r, outline: OUT }); });
    let Ps = null; if (kind === 'willow') Ps = getPic(base + ':s', res, e.x, e.y - 2, r => { const m = treeMesh(kind, v); return render([{ mesh: m.strands, s }], { res: r, outline: OUT * 0.5 }); });
    if (!Pb || !Pc || (kind === 'willow' && !Ps)) return false;
    const fade = o && o.fade != null ? o.fade : 1, wind = windNow(), ph = t * 0.9 + e.x * 0.013 + e.y * 0.007, sw = (Math.sin(ph) * 0.7 + Math.sin(ph * 2.3 + 1) * 0.3) * TREES[kind].sway * s * (0.5 + wind);
    blit(c, Pb, X, Y, k); if (Ps) blit(c, Ps, X + (sw * 1.4 + wind * 3) * k, Y, k, fade);
    blit(c, Pc, X + sw * k, Y + Math.abs(sw) * 0.15 * k, k, fade);
    return true; }
  function drawOne(c, X, Y, k, base, x, y, mk, alpha) { const P = getPic(base, resOf(c, k), x, y, mk); if (!P) return false; blit(c, P, X, Y, k, alpha); return true; }
  let WARMING = false;
  const fb = (d2, self, a) => { if (!WARMING) d2.apply(self, a); };
  function adopt(e) {
    if (!e || e._tp || typeof e.draw !== 'function') return; const d2 = e.draw; e._tp = 1; e._draw2d = d2;
    if (e.kind === 'tree') { e.draw = function (c, X, Y, k, t, o) { if (!glOn() || !drawTree(e, c, X, Y, k, t, o)) fb(d2, this, arguments); }; return; }
    if (e.kind === 'shrub') { const s = Math.round((e.w || 34) / 34 * 10) / 10, v = Math.floor(hash(e.x, e.y, 31) * 2);
      e.draw = function (c, X, Y, k, t, o) { if (!glOn() || !drawOne(c, X, Y, k, 'shrub:' + v + ':' + s, e.x, e.y, r => render(parts2(shrubMesh(v), s), { res: r, outline: OUT * 1.15, shadow: [1, 1, 20 * s, 6 * s, 0.26] }), o && o.fade != null ? o.fade : 1)) fb(d2, this, arguments); }; return; }
    if (e.kind === 'rock') { const s = Math.round((e.w || 36) / 36 * 10) / 10, v = Math.floor(hash(e.x, e.y, 33) * 3);
      e.draw = function (c, X, Y, k, t, o) { if (!glOn() || !drawOne(c, X, Y, k, 'rock:' + v + ':' + s, e.x, e.y, r => render(parts2(rockMesh(v), s * 0.95), { res: r, outline: OUT, shadow: [1, 1, 22 * s, 6 * s, 0.3] }))) fb(d2, this, arguments); }; return; }
    if (e.kind === 'reeds') { const sz = Math.round((e.top || 50) / 50 * 5) / 5, v = Math.floor(hash(e.x, e.y, 35) * 3);
      e.draw = function (c, X, Y, k, t, o) { if (glOn()) { const P = getPic('reed:' + v + ':' + sz, resOf(c, k), e.x, e.y, r => render(parts2(reedMesh(v), sz), { res: r, outline: OUT * 0.75 }));
          if (P) { const sw = Math.sin(t * 1.6 + e.x * 0.02) * 2 * (0.4 + windNow()); c.save(); c.translate(X, Y); c.transform(1, 0, sw * 0.04, 1, 0, 0); blit(c, P, 0, 0, k); c.restore(); return; } }
        fb(d2, this, arguments); }; return; }
    if (e.kind === 'flowers') { const sz = Math.round((e.top || 26) / 26 * 5) / 5, v = Math.floor(hash(e.x, e.y, 37) * 4);
      e.draw = function (c, X, Y, k, t, o) { if (!glOn() || !drawOne(c, X, Y, k, 'clump:' + v + ':' + sz, e.x, e.y, r => render(parts2(clumpMesh(v), sz), { res: r, outline: OUT * 0.7, shadow: [0, 0, 14 * sz, 4 * sz, 0.22] }))) fb(d2, this, arguments); }; return; }
    e._tp = 0; e.draw = d2; }
  /* ---- the crops (24d's plots): true when the GPU picture was drawn ---- */
  const CROPS = { sunberry: 1, carrot: 1, pumpkin: 1, starfruit: 1 };
  function crop(c, X, Y, k, t, kind, stage, x, y, probe) {
    if (!glOn() || stage == null || stage < 0) return false; kind = CROPS[kind] ? kind : 'sunberry'; stage = clamp(stage | 0, 0, 3);
    const P = getPic('crop:' + kind + ':' + stage, resOf(c, k), x || 0, y || 0, r => render(parts2(cropMesh(kind, stage)), { res: r, outline: OUT * 0.8 }));
    if (!P) return false; if (probe) return true; const sw = Math.sin(t * 1.5 + (x || 0) * 0.01) * 0.02; c.save(); c.translate(X, Y); c.transform(1, 0, sw, 1, 0, 0); blit(c, P, 0, 0, k); c.restore(); return true; }
  /* ---- wiring: the landscape kit's entities, warm-up, release ---- */
  const stats = { bakes: 0, bakeMs: 0, blits: 0 };
  function wrapLand() { const L = globalThis.HubLand; if (!L || L._tpFlora || typeof L.entities !== 'function') return false; const ents0 = L.entities;
    L.entities = function () { const E = ents0.apply(this, arguments); if (Array.isArray(E) && !E._tpFlora) { E._tpFlora = 1; for (const e of E) adopt(e); } return E; };
    L._tpFlora = true; return true; }
  wrapLand();
  function warm(cam) { const L = globalThis.HubLand; if (!L || !cam || typeof hub === 'undefined' || !hub) return; let E = null; try { E = L.entities(); } catch (e) { return; }
    const c = typeof hubC !== 'undefined' ? hubC : null; if (!c) return; const k = hub.k, dpr = hub.dpr || 1;
    const fake = { getTransform: () => ({ a: dpr }), drawImage() {}, save() {}, restore() {}, translate() {}, transform() {}, globalAlpha: 1 };
    WARMING = true; try { for (const e of E) { if (!e._tp) continue; try { e.draw(fake, 0, 0, k, 0, { fade: 1 }); } catch (err) {} } } finally { WARMING = false; }
    const G = GPU(), res = Math.round(k * dpr * 20) / 20, P0 = (typeof HUB !== 'undefined' && HUB.plots && HUB.plots[0]) || [500, 1200];
    if (G) for (const kind in CROPS) for (let sg = 0; sg < 4; sg++) { const base = 'crop:' + kind + ':' + sg; if (!PICS.has(picKey(base, res))) getPic(base, res, P0[0], P0[1] + 3000, r => render(parts2(cropMesh(kind, sg)), { res: r, outline: OUT * 0.8 })); } }
  if (GPU()) { GPU().onWarm(warm); GPU().onRelease(() => { PICS.clear(); lastRes.clear(); if (typeof GLM !== 'undefined') for (const m of allMeshes) try { GLM.free(m); } catch (e) {} }); }
  const _ex = () => [['shrub0', () => parts2(shrubMesh(0))], ['shrub1', () => parts2(shrubMesh(1))], ['rock0', () => parts2(rockMesh(0))], ['rock1', () => parts2(rockMesh(1))], ['rock2', () => parts2(rockMesh(2))],
    ['reed0', () => parts2(reedMesh(0))], ['reed1', () => parts2(reedMesh(1))], ['clump0', () => parts2(clumpMesh(0))], ['clump1', () => parts2(clumpMesh(1))], ['clump2', () => parts2(clumpMesh(2))]]
    .concat([].concat(...Object.keys(CROPS).map(kd => [0, 1, 2, 3].map(sg => [kd + sg, () => parts2(cropMesh(kd, sg))]))));
  return { _ex, crop, adopt, render, stats, glOn, meshes: () => allMeshes.length, pics: () => PICS.size, M, LT, treeMesh, _reset() { PICS.clear(); lastRes.clear(); NOGL = false; FAILS = 0; } };
})();
