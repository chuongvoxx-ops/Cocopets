/* ---------- (v574 RL) R13_LOVE_BROOD: Rift 13's Love brood in three dimensions, baked once so a crowd of 200 stays light ----------
   The user (2026-12-17): "I want high quality graphics and beautiful shading, textures and lighting. All assets build on gpu." and
   "The normal monsters must still be light to draw."
   THE LOVE BROOD (the rules and the 2D pictures are 20zzm5's; the same types and modes):
     The thornwing fae (flies): a hunting fairy. A slim green body, a pale face, leaf hair, a blush petal skirt, four rigid pointed
     leaf-blade wings (translucent leaf, a pale midrib and veins) and a thorn lance. 'aim' / 'dash' the body tips forward, the wings fold
     back into an arrow, the lance points ahead; 'hover' low, the wings unfolding.
     The orchid mantis: a white and pink moth orchid that is also a long-legged mantis. Its petals are its body and cowl; a pale green
     mantis thorax and triangular head rise from the flower's heart, two raptorial forelegs, four long thin legs with petal lobes.
     'aim' the forelegs spread in a wide V; 'cast' the petals flared wide open, the head raised, fuchsia light at its heart.
     The nectar drake (flies): a small emerald glider (a lizard on rib-stretched membrane wings), a clear throat sac full of glowing
     amber. 'aim' the throat swollen and bright; 'drink' landed, wings folded, its neck down to the ground.
     The heartvine stag (faced): a pale rainforest deer, moss on its back and its antlers, paired blossoms (blush and white) on the
     antler tips, a fine red vine strung between them. 'aim' the head lowered, the vine drawn tight and glowing; 'charge' galloping,
     head down; 'tangle' the head twisted, the antlers caught in the vine.
   Materials RL-LOVE-MAT 1760..1779 (20k5uz): sheets (a leaf blade, white and blush petals, the drake's membrane, the orchid's lip) with
   the sun shining through them; skins (the fae's green, the mantis's pale chitin, emerald scales, the stag's pale hide, pale skin);
   moss (fuzzy, a velvet sheen), antler, wood, hoof, thorn; the amber throat (glass full of glowing honey), eyes, the red vine, the
   mantis's compound eyes, an emissive core. Lit by a bright rainforest: a warm honey sun from the upper left and the lagoon's cool
   turquoise bounce and rim.
   As Fear's brood (20zzm2, the pattern): GLM models never drawn live. Each frame the game needs is rendered ONCE into the monster
   sprite cache the 2D art already uses (DunArt.monSprite), so a crowd costs one drawImage a monster a frame. Frames are warmed on the
   loading screen (Rf.preload: every type, size, mode and facing the stage shows); anything first seen in play within a budget (two
   pictures or 4 ms in any 14 ms), the rest painted in 2D for a moment and rendered again later. Pictures and the meshes' GPU buffers
   are let go when a stage closes. Only in the Love dungeon (biome r13love).
   Without WebGL, on a software rasteriser (unless window.__R13_GL = 1, tests), with window.__R13_GL = 0 or after three failures in
   20 s, the 2D art (20zzm5) is drawn exactly as before. */
const R13_LOVE_BROOD = (() => {
  if (typeof DunArt === 'undefined' || !DunArt || !DunArt.MP) return null;
  const TAU = Math.PI * 2, PI = Math.PI, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195], nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], vlerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const M3 = (x, y, z) => ({ x, y, z }), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, rotY = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }, rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const I3 = () => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
  const LANDS = { r13love: 1 };
  /* the light (world: x east, y south toward the viewer, z up): a bright rainforest. The honey sun from the upper left, high; the
     lagoon's turquoise bounce from below and its rim from behind on the right */
  const LIGHT = { r13love: { lk: vnrm([-0.55, 0.36, 0.78]), ls: vnrm([0.25, 0.3, 0.92]), lr: vnrm([0.6, -0.72, 0.2]), key: [1.78, 1.56, 1.2], rim: [0.42, 1.12, 1.06] } };
  const OUTC = [0.05, 0.11, 0.08], UPW = [0, 0, 1], GLCAP = 1400, GLI = [], GLJ = [];
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__R13_GL') !== 1) return false; } catch (e) { return false; } return true; }
  const MODELS = [];
  function model(name, build) {
    const G = { name, MESH: null, PB: {}, ms: 0, n: 0, meshMs: 0,
      on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('R13_LOVE_BROOD ' + name + ': meshes', e); return false; } } return true; },
      bounds(part) { let b = G.PB[part]; if (b) return b; const M = G.MESH && G.MESH[part]; if (!M) return [[-1, -1, -1], [1, 1, 1]]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos;
        for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; }
        return (G.PB[part] = [[x0, y0, z0], [x1, y1, z1]]); },
      get tris() { return G.MESH ? Object.values(G.MESH).reduce((a, m) => a + (m ? m.ntri : 0), 0) : 0; } };
    MODELS.push(G); return G; }
  /* one GPU pass: parts { part, R, o, s, sc, al, glow, glow2, kind, fx, wear, outline } in model units; the view V { k, Rh, X0, Y0 } */
  function glPass(c, V, list, o, G) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW, LT = LIGHT[o.light] || LIGHT.r13love;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const it of list) { if (!G.MESH[it.part]) continue; const [lo, hi] = G.bounds(it.part), sc = it.sc || [1, 1, 1], s = it.s || 1;
      for (let q = 0; q < 8; q++) { const lc = [(q & 1 ? hi[0] : lo[0]) * sc[0] * s, (q & 2 ? hi[1] : lo[1]) * sc[1] * s, (q & 4 ? hi[2] : lo[2]) * sc[2] * s], w = mv(V.Rh, vadd(it.o, mv(it.R, lc))), sx = V.X0 + w[0] * k, sy = V.Y0 + (w[1] * GY - w[2] * ZK) * k;
        if (sx < bx0) bx0 = sx; if (sx > bx1) bx1 = sx; if (sy < by0) by0 = sy; if (sy > by1) by1 = sy; } }
    { const pad = 2 + k * 0.03; bx0 -= pad; by0 -= pad; bx1 += pad; by1 += pad; }
    if (!(bx1 > bx0)) return false;
    const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__R13_GLHQ'), dev = (m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const scl = Math.min(1, GLCAP / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * k / bw, 2 * (V.X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (V.Y0 - by0) / bh], v: PD, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, (o.outline || 1.1) * (W / bw)), outlineCol: OUTC, keep: 1 };
    let n = 0; const items = GLJ; items.length = 0;
    for (const it of list) { const mesh = G.MESH[it.part]; if (!mesh) continue; const al = it.al == null ? 1 : it.al; if (!(al > 0.004)) continue; const Rw = mm(V.Rh, it.R), s2 = it.s || 1, sc = it.sc || [1, 1, 1], Tt = mv(V.Rh, it.o);
      const g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s2 * sc[0]; g.R1[i] = Rw.y[i] * s2 * sc[1]; g.R2[i] = Rw.z[i] * s2 * sc[2]; g.T[i] = Tt[i]; }
      g.alpha = al; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.37 : it.wear; g.fx = it.fx || 0; g.outline = it.outline; g.first = 0; g.cnt = 0; g.d = vdot(Tt, PD); items.push(g); }
    items.sort((p, q) => (p.alpha > 0.995 ? 0 : 1) - (q.alpha > 0.995 ? 0 : 1) || (p.alpha > 0.995 ? 0 : p.d - q.d));
    const t0 = nowMs(), cvs = GLM.render(W, H, S, items); if (!cvs) return false;
    c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); G.box = [bx0, by0, bx1, by1];
    G.ms = G.ms * 0.9 + (nowMs() - t0) * 0.1; G.n++; return true;
  }
  /* pose helpers (model units; z up, the model's front +x) */
  const P = (part, o, R, ex) => Object.assign({ part, o, R: R || I3() }, ex || {});
  const seg = (part, a, b, ex) => { const d = vsub(b, a), L = vlen(d) || 1e-4; return P(part, a, frameXZ(d, Math.abs(d[2]) / L > 0.95 ? [1, 0, 0] : [0, 0, 1]), Object.assign({ sc: [L, 1, 1] }, ex || {})); };
  const rz = rotZ, ry = rotY, rx = rotX, at3 = (R, p) => mv(R, p);
  const proj = (V, p) => { const w = mv(V.Rh, p); return [V.X0 + w[0] * V.k, V.Y0 + (w[1] * GY - w[2] * ZK) * V.k]; };
  function halos(c, V, list) { if (!list || !list.length || typeof glowSprite !== 'function') return; c.save(); c.globalCompositeOperation = 'lighter';
    for (const [p, r, col, a] of list) { if (!(a > 0.01)) continue; const [x, y] = proj(V, p), R = r * V.k; c.globalAlpha = Math.min(1, a); c.drawImage(glowSprite(col), x - R, y - R, R * 2, R * 2); } c.restore(); }
  let BLOB = null;
  function blob(c, x, y, rx2, ry2, a) { if (!BLOB) { BLOB = document.createElement('canvas'); BLOB.width = BLOB.height = 64; const g = BLOB.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(4,22,16,1)'); gr.addColorStop(0.5, 'rgba(4,22,16,.6)'); gr.addColorStop(1, 'rgba(4,22,16,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    c.save(); c.globalAlpha = a; c.drawImage(BLOB, x - rx2, y - ry2, rx2 * 2, ry2 * 2); c.restore(); }
  /* two-bone reach: the joint between a and f for bones l1, l2, bent toward `bend` */
  function knee(a, f, l1, l2, bend) { const d = vsub(f, a), D = Math.max(1e-4, Math.min(l1 + l2 - 1e-3, vlen(d))), u = vnrm(d), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    let b = vsub(bend, vmul(u, vdot(bend, u))); if (vlen(b) < 1e-5) b = [0, 0, 1]; b = vnrm(b); return vadd(a, vadd(vmul(u, x), vmul(b, h))); }
  const JADE = '#7FD08A', FUCH = '#FF4FA8', HONEY = '#FFB84A', HONEYH = '#FFE2A0', VINEC = '#FF4A6A', BLUSHC = '#FFB8D2';
  /* materials (RL-LOVE-MAT, 20k5uz) */
  const LEAF = 1760, PETAL = 1760.1, BLUSH = 1760.2, MEMB = 1760.3, LIP = 1760.4, FAE = 1761, MANT = 1761.1, SCALE = 1761.2, HIDE = 1761.3, SKIN = 1761.4,
    MOSS = 1762, ANTLER = 1762.1, WOOD = 1762.2, HOOF = 1762.3, THORN = 1762.4, AMBER = 1763, EYE = 1763.1, VINE = 1763.2, CEYE = 1763.3, LITE = 1763.4;
  /* a sheet in the current frame: x along it (root 0 .. len), y across (half width hw x the shape), z its face; cup lifts the margins
     toward +z, curl the tip, crease the midline; the edge attribute carries the place along it (0..1), the aux the place across */
  const SHAPE = { leaf: u => Math.pow(Math.sin(PI * Math.pow(u, 0.75)), 0.9), petal: u => Math.pow(Math.sin(PI * Math.pow(u, 0.5)), 0.55), sepal: u => Math.pow(Math.sin(PI * Math.pow(u, 0.62)), 0.75), lip: u => 0.55 + 0.45 * Math.sin(PI * u) };
  function sheet(B, q, len, hw, m, o) { o = o || {}; const f = SHAPE[o.shape || 'leaf'], nu = Math.max(4, Math.round((o.nu || 10) * q)), nv = Math.max(3, Math.round((o.nv || 6) * q)), cup = o.cup || 0, curl = o.curl || 0, cr = o.crease || 0, tw = o.twist || 0, mn = o.min == null ? 0.05 : o.min;
    B.surf((u, v) => { const w = hw * Math.max(mn, f(u)), s = v * 2 - 1, y = s * w, ct = Math.cos(tw * u), st2 = Math.sin(tw * u), z0 = cup * s * s * w + curl * u * u * len - cr * (1 - Math.abs(s)) * w;
      return [u * len, y * ct - z0 * st2, y * st2 + z0 * ct]; }, nu, nv, () => m, { e: u => u, a: (u, v) => v });
    return B; }
  const inF = (B, o, R, fn) => { B.push(R.x, R.y, R.z, o); fn(); B.pop(); };
  /* a curve of tapering tubes through pts (r0 at the first point .. r1 at the last) */
  function strand(B, pts, r0, r1, m, sg) { for (let i = 0; i < pts.length - 1; i++) { const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1); B.tube(pts[i], pts[i + 1], r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, m, { seg: sg || 6 }); } }
  /* a thorn from a to b: tapering tubes, the builder's aux root 1 .. tip 0 */
  function thornInto(B, a, b, r, n) { n = n || 4; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; B.aux(1 - t0); B.tube(vlerp(a, b, t0), vlerp(a, b, t1), r * (1 - t0) + 0.002, r * (1 - t1) + 0.0015, THORN, { seg: 6, cap1: i === n - 1 ? false : 'round' }); } B.aux(1); }
  /* a little five-petalled blossom facing nrm at c (petal length l), a centre of mat cm */
  function blossom(B, q, c, nrm, l, m, cm, rot) { const nz = vnrm(nrm), t = vnrm(vcross(nz, Math.abs(nz[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), t2 = vcross(nz, t);
    for (let i = 0; i < 5; i++) { const a = (rot || 0) + i / 5 * TAU, d = vnrm(vadd(vadd(vmul(t, Math.cos(a)), vmul(t2, Math.sin(a))), vmul(nz, 0.35)));
      inF(B, c, frameXZ(d, nz), () => sheet(B, q * 0.5, l, l * 0.46, m, { shape: 'petal', cup: 0.35, curl: -0.12, nu: 6, nv: 4, min: 0.12 })); }
    B.sph(vadd(c, vmul(nz, l * 0.08)), l * 0.2, cm, 6); return B; }

  /* ======================= the models ======================= */
  const DEF = {};
  /* ---- the thornwing fae: a slim green hunting fairy, a petal skirt, four rigid leaf-blade wings, a thorn lance ---- */
  DEF.thornfae = { ext: 2.3, k: 1.12, nf: 4, faced: false, yaw: 0.38, modes: ['', 'aim', 'dash', 'hover'], foot: 0.62,
    G: model('thornfae', q => { const out = {}, Bd = () => GLM.builder(q);
      /* the body about its waist: torso, head and face, leaf hair, ears, legs pointed down, the petal skirt */
      out.body = (() => { const B = Bd(); B.ell([0, 0, 0.17], [0.085, 0.1, 0.17], FAE, { seg: 14, rings: 9 }); B.ell([0.005, 0, 0.0], [0.075, 0.085, 0.07], FAE, { seg: 12, rings: 6 });
        B.ell([0.03, 0, 0.27], [0.05, 0.09, 0.05], FAE, { seg: 10, rings: 5 });
        B.tube([0.01, 0, 0.3], [0.025, 0, 0.42], 0.034, 0.03, SKIN, { seg: 7 });
        B.ell([0.035, 0, 0.53], [0.13, 0.12, 0.135], SKIN, { seg: 16, rings: 10 }); B.ell([0.12, 0, 0.47], [0.055, 0.065, 0.055], SKIN, { seg: 10, rings: 5 });
        for (const s of [1, -1]) { B.ell([0.14, 0.052 * s, 0.54], [0.032, 0.03, 0.042], EYE, { seg: 8, rings: 5 }); B.spike([0.0, 0.11 * s, 0.55], [-0.12, 0.26 * s, 0.68], 0.032, SKIN, { seg: 5 }); }
        /* leaf hair: blades swept back from the crown */
        for (const [y, up, l] of [[0, 0.55, 0.36], [0.06, 0.3, 0.3], [-0.06, 0.3, 0.3], [0.09, 0.0, 0.22], [-0.09, 0.0, 0.22]]) inF(B, [-0.0, y * 0.6, 0.6], frameXZ([-0.85, y * 2.2, up], [0, -y, 1]), () => sheet(B, q * 0.7, l, l * 0.22, LEAF, { cup: 0.4, curl: 0.25, crease: 0.15, nu: 7, nv: 4 }));
        /* legs: dangling, toes pointed */
        for (const s of [1, -1]) { const hip = [0.0, 0.045 * s, -0.03], kn = [0.07, 0.05 * s, -0.26], ft = [-0.02, 0.052 * s, -0.5]; B.tube(hip, kn, 0.036, 0.03, FAE, { seg: 7 }); B.tube(kn, ft, 0.03, 0.018, FAE, { seg: 7 }); B.spike(ft, vadd(ft, [-0.06, 0, -0.06]), 0.018, FAE, { seg: 5 }); }
        /* the petal skirt */
        for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.2, rd = [Math.cos(a), Math.sin(a), 0], b = vadd([0, 0, 0.03], vmul(rd, 0.06)); inF(B, b, frameXZ([rd[0] * 0.75, rd[1] * 0.75, -0.66], rd), () => sheet(B, q * 0.7, 0.3, 0.11, BLUSH, { shape: 'petal', cup: -0.25, curl: 0.18, nu: 7, nv: 4, min: 0.2 })); }
        return B.done(); })();
      out.arm = Bd().tube([0, 0, 0], [1, 0, 0], 0.03, 0.024, FAE, { seg: 6 }).done();
      out.hand = Bd().sph([0, 0, 0], 0.034, SKIN, 7).done();
      /* the thorn lance along +x: a wooden shaft, a long thorn point, small thorns along it, a leaf bound at the grip */
      out.lance = (() => { const B = Bd(); B.tube([0, 0, 0], [0.98, 0, 0], 0.026, 0.021, WOOD, { seg: 7 }); thornInto(B, [0.94, 0, 0], [1.34, 0, 0], 0.052, 5);
        for (const [x, a] of [[0.3, 0.4], [0.52, 2.6], [0.74, 4.4]]) { const d = [0.6, Math.cos(a), Math.sin(a)]; thornInto(B, [x, 0, 0], vadd([x, 0, 0], vmul(vnrm(d), 0.075)), 0.016, 2); }
        inF(B, [0.42, 0, 0.02], frameXZ([1, 0, 0.25], [0, 0.4, 1]), () => sheet(B, q * 0.6, 0.18, 0.05, LEAF, { cup: 0.5, nu: 5, nv: 3 })); B.sph([0, 0, 0], 0.03, WOOD, 6);
        return B.done(); })();
      /* the wings: rigid pointed leaf blades (a fore and a hind pair), a stiff green midrib */
      const wing = (l, w) => { const B = Bd(); sheet(B, q, l, w, LEAF, { cup: 0.12, curl: 0.06, crease: 0.1, nu: 12, nv: 6 }); B.tube([0, 0, 0.004], [l * 0.9, 0, 0.004 + 0.06 * l * 0.81], 0.012, 0.004, FAE, { seg: 5 }); return B.done(); };
      out.wingA = wing(1.0, 0.17); out.wingB = wing(0.76, 0.13);
      return out; }),
    pose(ph, md) { const L = [], aim = md === 'aim' || md === 'dash' ? 1 : 0, dash = md === 'dash' ? 1 : 0, hov = md === 'hover' ? 1 : 0, bob = Math.sin(ph * TAU);
      const bz = aim ? 1.5 - dash * 0.1 : hov ? 0.82 + 0.04 * bob : 1.62 + 0.07 * bob, pitch = aim ? 1.22 + dash * 0.12 : hov ? 0.32 : 0.16 + 0.03 * bob, Rb = ry(pitch), o = [dash * 0.25, 0, bz];
      L.push(P('body', o, Rb, { wear: 0.3 }));
      /* the wings: open (back and up, a buzz of a few degrees), folded back into an arrow, or unfolding */
      const unf = aim ? 0 : hov ? 0.5 + 0.32 * Math.sin(ph * TAU) : 1, buzz = aim ? 0 : Math.sin(ph * TAU * 2) * 0.12;
      const OPN = { A: [-0.36, 0.56, 0.75], B: [-0.66, 0.7, -0.12] }, FLD = { A: [-0.2, 0.2, -0.96], B: [-0.12, 0.34, -0.93] };
      for (const s of [1, -1]) for (const w of ['A', 'B']) { const root = vadd(o, at3(Rb, [-0.07, 0.05 * s, w === 'A' ? 0.3 : 0.17])), op = OPN[w], fd = FLD[w];
        const dOpen = at3(mm(Rb, rx(-s * (buzz * (w === 'A' ? 1 : -0.8)))), vnrm([op[0], op[1] * s, op[2]])), dFold = at3(Rb, vnrm([fd[0], fd[1] * s, fd[2]])), d = vnrm(vlerp(dFold, dOpen, unf));
        const zh = vnrm(vlerp([0, 0, 1], [0.2, 0.7, 0.7], unf)); L.push(P(w === 'A' ? 'wingA' : 'wingB', root, frameXZ(d, zh), { al: 0.9, outline: false, wear: w === 'A' ? 0.2 + (s > 0 ? 0.1 : 0) : 0.6 + (s > 0 ? 0.1 : 0) })); }
      /* the lance and the arms that hold it */
      const ld = aim ? vnrm([1, 0, -0.04]) : hov ? vnrm([0.85, 0, -0.42]) : vnrm([0.85, 0, 0.5 + 0.04 * bob]), G1 = vadd(o, at3(Rb, aim ? [0.1, 0.16, 0.26] : [0.13, 0.16, 0.2])), G2 = vsub(G1, vmul(ld, 0.22)), tail = vsub(G1, vmul(ld, aim ? 0.36 : 0.42));
      L.push(P('lance', tail, frameXZ(ld, [0, 0, 1]), { wear: 0.5 }));
      for (const [s, h] of [[1, G1], [-1, G2]]) { const sh = vadd(o, at3(Rb, [0.0, 0.1 * s, 0.33])), el = knee(sh, h, 0.18, 0.18, at3(Rb, [-0.6, 0.3 * s, -0.5])); L.push(seg('arm', sh, el, { wear: 0.3 }), seg('arm', el, h, { wear: 0.4, sc: [vlen(vsub(h, el)), 0.85, 0.85] }), P('hand', h, I3())); }
      const tip = vadd(tail, vmul(ld, 1.34)), eye = vadd(o, at3(Rb, [0.14, 0, 0.53]));
      return { parts: L, halos: [[tip, 0.3, JADE, 0.15 + aim * 0.45], [eye, 0.12, '#FF6A80', 0.35]], shadow: [0.62 + hov * 0.1, 0.26, 0.22 + hov * 0.1] }; } };

  /* ---- the orchid mantis: a white moth orchid that is also a long-legged mantis ---- */
  const OM = { H: [-0.2, -0.04, 1.12] };
  DEF.orchidmantis = { ext: 1.5, k: 0.84, nf: 4, faced: false, yaw: 0.3, modes: ['', 'aim', 'cast'], foot: 0.62,
    G: model('orchidmantis', q => { const out = {}, Bd = () => GLM.builder(q);
      out.petal = (() => { const B = Bd(); sheet(B, q, 0.86, 0.43, PETAL, { shape: 'petal', cup: 0.2, curl: -0.12, crease: 0.04, nu: 12, nv: 8, min: 0.14 }); return B.done(); })();
      out.sepal = (() => { const B = Bd(); sheet(B, q, 0.8, 0.21, PETAL, { shape: 'sepal', cup: 0.3, curl: -0.08, crease: 0.06, nu: 11, nv: 6, min: 0.2 }); return B.done(); })();
      out.lip = (() => { const B = Bd(); sheet(B, q, 0.4, 0.14, LIP, { shape: 'lip', cup: 0.7, curl: 0.25, nu: 8, nv: 6 }); for (const s of [1, -1]) inF(B, [0.06, 0.05 * s, 0.02], frameXZ([0.3, s, 0.5], [0, -s * 0.5, 1]), () => sheet(B, q * 0.6, 0.16, 0.07, LIP, { shape: 'petal', cup: 0.5, nu: 5, nv: 4 })); return B.done(); })();
      /* the heart: the column and the fuchsia light in it */
      out.heart = (() => { const B = Bd(); B.ell([0.02, 0, 0], [0.07, 0.06, 0.06], PETAL, { seg: 10, rings: 6 }); B.sph([0.05, 0, 0], 0.05, LITE, 8); return B.done(); })();
      /* the abdomen below the flower: a pale pink-green curl */
      out.abd = (() => { const B = Bd(); B.ell([-0.2, 0, 0], [0.32, 0.17, 0.11], MANT, { seg: 14, rings: 8 }); B.ell([-0.45, 0, 0.05], [0.14, 0.11, 0.08], MANT, { seg: 10, rings: 6 }); return B.done(); })();
      /* the thorax: a long neck of pale chitin with the pronotum's shield */
      out.thorax = (() => { const B = Bd(); B.tube([0, 0, 0], [1, 0, 0], 0.07, 0.045, MANT, { seg: 9 }); B.ell([0.72, 0, 0.0], [0.2, 0.075, 0.05], MANT, { seg: 10, rings: 6 }); return B.done(); })();
      /* the head: triangular, two big conical compound eyes, mouthparts, long antennae */
      out.head = (() => { const B = Bd(); B.ell([0.05, 0, 0.0], [0.07, 0.11, 0.08], MANT, { seg: 12, rings: 7 }); B.tube([0.08, 0, -0.02], [0.17, 0, -0.12], 0.045, 0.025, MANT, { seg: 7 });
        for (const s of [1, -1]) { B.ell([0.05, 0.11 * s, 0.05], [0.055, 0.05, 0.07], CEYE, { seg: 10, rings: 6 }); B.spike([0.04, 0.12 * s, 0.1], [0.02, 0.15 * s, 0.2], 0.03, CEYE, { seg: 5 }); strand(B, [[0.1, 0.03 * s, 0.07], [0.22, 0.09 * s, 0.26], [0.4, 0.2 * s, 0.38], [0.6, 0.3 * s, 0.36]], 0.009, 0.004, MANT, 4); }
        return B.done(); })();
      /* a raptorial femur: a tube, a row of spines underneath, a petal lobe; the tibia with its hook */
      out.fem = (() => { const B = Bd(); B.tube([0, 0, 0], [1, 0, 0], 0.042, 0.032, MANT, { seg: 8 }); for (let i = 0; i < 5; i++) { const x = 0.25 + i * 0.15; B.spike([x, 0, -0.025], [x + 0.06, 0, -0.1], 0.014, THORN, { seg: 4 }); }
        inF(B, [0.15, 0, 0.02], frameXZ([1, 0, 0.15], [0, 1, 0.3]), () => sheet(B, q * 0.6, 0.6, 0.09, PETAL, { shape: 'petal', cup: 0.2, nu: 7, nv: 4, min: 0.25 })); return B.done(); })();
      out.tib = (() => { const B = Bd(); B.tube([0, 0, 0], [1, 0, 0], 0.028, 0.018, MANT, { seg: 7 }); B.aux(0.6); B.tube([0.95, 0, 0], [1.08, 0, -0.08], 0.018, 0.004, THORN, { seg: 5, cap1: false }); B.aux(1); return B.done(); })();
      /* walking legs: a femur with a pink petal lobe, a thin tibia */
      out.lfem = (() => { const B = Bd(); B.tube([0, 0, 0], [1, 0, 0], 0.03, 0.024, MANT, { seg: 7 }); inF(B, [0.25, 0, 0.0], frameXZ([1, 0, 0], [0, 0.3, 1]), () => sheet(B, q * 0.5, 0.5, 0.075, BLUSH, { shape: 'petal', cup: 0.15, nu: 6, nv: 3, min: 0.3 })); return B.done(); })();
      out.ltib = Bd().tube([0, 0, 0], [1, 0, 0], 0.021, 0.012, MANT, { seg: 6 }).done();
      return out; }),
    pose(ph, md) { const L = [], aim = md === 'aim' ? 1 : 0, cast = md === 'cast' ? 1 : 0, br = Math.sin(ph * TAU), walk = aim || cast ? 0 : 1, sw = 0.03 * br;
      const H = vadd(OM.H, [sw, 0, 0.02 * Math.cos(ph * TAU) + cast * 0.06]);
      /* the flower: its face toward the front and up; petals cupped (flared wide open in 'cast') */
      const nf = vnrm(cast ? [0.22, 0.5, 0.95] : [0.38, 0.58, 0.72]), up = vnrm(vsub([0, 0, 1], vmul(nf, nf[2]))), side = vnrm(vcross(nf, up)), cup = cast ? -0.22 : 0.34 + 0.04 * br, fl = cast ? 1.16 : 1;
      const petalAt = (part, th, cp, s, ex) => { const d0 = vadd(vmul(up, Math.cos(th)), vmul(side, Math.sin(th))), d = vnrm(vadd(vmul(d0, Math.cos(cp)), vmul(nf, Math.sin(cp)))); L.push(P(part, vsub(H, vmul(nf, 0.03)), frameXZ(d, nf), Object.assign({ s: s * fl, outline: false }, ex))); };
      petalAt('sepal', 0, cup * 0.9, 1, { wear: 0.1 }); petalAt('sepal', 2.5, cup * 0.8, 0.95, { wear: 0.2 }); petalAt('sepal', -2.5, cup * 0.8, 0.95, { wear: 0.3 });
      petalAt('petal', 1.38, cup, 1, { wear: 0.4 }); petalAt('petal', -1.38, cup, 1, { wear: 0.5 });
      petalAt('lip', PI, 0.3 + cup * 0.6, 1, { glow: 0.2 + cast * 1.6, wear: 0.6 });
      L.push(P('heart', vadd(H, vmul(nf, 0.02)), frameXZ(nf, up), { glow: 0.3 + cast * 2.0, wear: 0.7 }));
      L.push(P('abd', vsub(H, [0.05, 0, 0.12]), ry(-0.35 - 0.04 * br), { wear: 0.4 }));
      /* the thorax rising from the heart, the head on top */
      const t0 = vadd(H, vmul(nf, 0.08)), nk = vadd(H, cast ? [0.34, 0.12, 0.86] : aim ? [0.48, 0.12, 0.6] : [0.44, 0.12, 0.66 + 0.02 * br]);
      L.push(seg('thorax', t0, nk, { wear: 0.5 }));
      const HR = mm(rz(0.04 * br), ry(cast ? -0.45 : aim ? 0.15 : 0.05)); L.push(P('head', vadd(nk, [0.03, 0, 0.06]), HR, { wear: 0.6, s: 1.25 }));
      /* the raptorial forelegs: folded in prayer, spread in a wide V ('aim') */
      const C = vlerp(t0, nk, 0.62);
      for (const s of [1, -1]) { const cx = vadd(C, [0.02, 0.06 * s, 0]), E = aim ? vadd(cx, [0.1, 0.56 * s, 0.16]) : cast ? vadd(cx, [0.2, 0.2 * s, 0.22]) : vadd(cx, [0.3, 0.09 * s, -0.02]), T = aim ? vadd(E, [0.4, 0.26 * s, 0.02]) : cast ? vadd(E, [0.02, 0.06 * s, 0.24]) : vadd(E, [-0.1, 0.01 * s, -0.24]);
        L.push(seg('fem', cx, E, { wear: 0.3 + (s > 0 ? 0.1 : 0) }), seg('tib', E, T, { wear: 0.5 })); }
      /* four long walking legs, knees high */
      const LEGS = [[0.12, 1, 0, [0.62, 0.66]], [0.12, -1, 0.5, [0.62, 0.66]], [-0.22, 1, 0.5, [-0.55, 0.76]], [-0.22, -1, 0, [-0.55, 0.76]]];
      for (const [x, s, off, [fx, fy]] of LEGS) { const g = ph * TAU + off * TAU, st = walk ? Math.cos(g) * 0.12 : 0, lift = walk ? Math.max(0, Math.sin(g)) * 0.07 : 0;
        const hip = vadd(H, [x + 0.12, 0.07 * s + 0.04, -0.12]), foot = [fx + st + aim * 0.06 * Math.sign(fx), fy * s * (1 + cast * 0.08), 0.03 + lift], kn = knee(hip, foot, 0.62, 0.96, [x > 0 ? 0.3 : -0.3, s * 0.6, 1]);
        L.push(seg('lfem', hip, kn, { wear: 0.35 }), seg('ltib', kn, foot, { wear: 0.55 })); }
      const heart = vadd(H, vmul(nf, 0.06));
      return { parts: L, halos: [[heart, 0.42 + cast * 0.3, FUCH, 0.1 + cast * 0.75], [heart, 0.15, '#FFE0F0', cast * 0.6]], shadow: [1.0, 0.4, 0.22] }; } };

  /* ---- the nectar drake: a small emerald glider, rib-stretched membrane wings, a clear amber throat ---- */
  DEF.nectardrake = { ext: 1.55, k: 0.88, nf: 4, faced: false, yaw: 0.32, modes: ['', 'aim', 'drink'], foot: 0.6,
    G: model('nectardrake', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd(); B.ell([-0.05, 0, 0], [0.4, 0.18, 0.15], SCALE, { seg: 16, rings: 9 }); B.ell([0.24, 0, 0.01], [0.22, 0.16, 0.15], SCALE, { seg: 14, rings: 8 });
        for (let i = 0; i < 8; i++) { const x = 0.32 - i * 0.09, b = [x, 0, 0.11 - Math.abs(x - 0.05) * 0.08]; B.spike(b, vadd(b, [-0.06, 0, 0.07 - i * 0.004]), 0.024, THORN, { seg: 4 }); }
        for (const s of [1, -1]) for (const [x, fx] of [[0.24, 0.36], [-0.28, -0.36]]) { const h = [x, 0.11 * s, -0.04], k2 = [fx, 0.26 * s, -0.1], f = [fx + 0.04, 0.3 * s, -0.17];
          B.tube(h, k2, 0.04, 0.03, SCALE, { seg: 6 }); B.tube(k2, f, 0.03, 0.02, SCALE, { seg: 6 }); for (const a of [-0.5, 0, 0.5]) B.spike(f, vadd(f, [0.06 * Math.cos(a), 0.06 * Math.sin(a) * s + 0.01 * s, -0.01]), 0.012, HOOF, { seg: 4 }); }
        return B.done(); })();
      out.tail = (() => { const B = Bd(), pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([-t * 0.9, 0.05 * Math.sin(t * 3), 0.1 * Math.sin(t * PI * 0.8) - 0.02]); } strand(B, pts, 0.12, 0.02, SCALE, 8);
        inF(B, pts[7], frameXZ([-1, 0, 0.1], [0, 0, 1]), () => sheet(B, q * 0.6, 0.24, 0.08, MEMB, { shape: 'leaf', cup: 0.2, nu: 6, nv: 4 })); return B.done(); })();
      out.neck = Bd().tube([0, 0, 0], [1, 0, 0], 0.085, 0.07, SCALE, { seg: 9 }).done();
      out.head = (() => { const B = Bd(); B.ell([0.06, 0, 0.02], [0.13, 0.1, 0.085], SCALE, { seg: 14, rings: 8 }); B.tube([0.1, 0, 0.0], [0.3, 0, -0.03], 0.07, 0.032, SCALE, { seg: 9 });
        for (const s of [1, -1]) { B.ell([0.11, 0.075 * s, 0.05], [0.032, 0.022, 0.028], EYE, { seg: 8, rings: 5 }); B.spike([0.0, 0.05 * s, 0.08], [-0.16, 0.09 * s, 0.16], 0.03, THORN, { seg: 5 }); B.spike([-0.03, 0.08 * s, 0.03], [-0.13, 0.15 * s, 0.03], 0.02, SCALE, { seg: 4 }); }
        return B.done(); })();
      out.sac = Bd().ell([0, 0, 0], [0.16, 0.12, 0.14], AMBER, { seg: 16, rings: 10 }).done();
      out.honey = Bd().ell([0, 0, 0], [0.09, 0.065, 0.075], LITE, { seg: 10, rings: 6 }).done();
      /* a wing: the membrane stretched over five ribs from the flank; x along the body, y out along the span */
      out.wing = (() => { const B = Bd(), rootP = v => [0.24 - 0.5 * v, 0, 0], tipP = v => { const a = 0.55 - 1.5 * v, R = 0.86 * (1 - 0.18 * v); return [0.24 - 0.5 * v + Math.sin(a) * R * 0.45 - 0.12 * v, Math.cos(a) * R * 0.8 + 0.12, 0]; };
        const pos = (u, v) => { const r0 = rootP(v), t = tipP(v), sc = 1 - 0.09 * Math.abs(Math.sin(v * PI * 4)) * Math.pow(u, 3), p = vlerp(r0, t, u * sc); p[2] = 0.07 * Math.sin(PI * u) * (1 - Math.abs(v - 0.5)) - 0.04 * u * u; return p; };
        B.surf(pos, Math.max(5, Math.round(10 * q)), Math.max(8, Math.round(16 * q)), () => MEMB, { e: u => u, a: (u, v) => v });
        for (let i = 0; i <= 4; i++) { const v = i / 4, a = pos(0, v), b = pos(1, v), m2 = pos(0.5, v); strand(B, [a, vadd(m2, [0, 0, 0.012]), vadd(b, [0, 0, 0.006])], 0.02, 0.006, SCALE, 5); }
        return B.done(); })();
      return out; }),
    pose(ph, md) { const L = [], aim = md === 'aim' ? 1 : 0, drink = md === 'drink' ? 1 : 0, s1 = Math.sin(ph * TAU), fly = drink ? 0 : 1;
      const bz = drink ? 0.2 : 1.42 + 0.08 * s1 - aim * 0.06, Rb = drink ? ry(0.22) : ry(aim ? -0.22 : 0.04 * Math.cos(ph * TAU)), o = [0, 0, bz];
      L.push(P('body', o, Rb, { wear: 0.4 }));
      L.push(P('tail', vadd(o, at3(Rb, [-0.38, 0, 0.02])), mm(Rb, mm(rz(0.18 * Math.sin(ph * TAU + 1)), ry(drink ? 0.12 : -0.08 + 0.06 * s1))), { wear: 0.6 }));
      /* the wings: a slow glider's beat; folded down along the flanks to drink */
      const fl = drink ? 0 : aim ? 0.08 + 0.05 * s1 : 0.12 + 0.3 * s1;
      for (const s of [1, -1]) { const root = vadd(o, at3(Rb, [0, 0.12 * s, 0.05])), R = drink ? mm(Rb, rx(s * -1.05)) : mm(Rb, rx(s * fl));
        L.push(P('wing', root, R, { sc: [1, s * (drink ? 0.42 : 1), 1], al: 0.92, outline: false, wear: s > 0 ? 0.2 : 0.5 })); }
      /* the neck and head: forward and up in flight, curved down to spit ('aim'), down to the ground to drink */
      const nb = vadd(o, at3(Rb, [0.4, 0, 0.04])), hp = drink ? [0.86, 0, 0.12] : vadd(o, aim ? [0.66, 0, -0.08] : [0.64, 0, 0.18 + 0.03 * Math.cos(ph * TAU)]);
      L.push(seg('neck', nb, hp, { wear: 0.4 }));
      const HR = drink ? ry(0.85) : ry(aim ? 0.55 : 0.08), sw = 1 + aim * 0.5 + (fly ? 0.04 * Math.sin(ph * TAU * 2) : 0.0) - drink * 0.15;
      L.push(P('head', hp, HR, { wear: 0.5, s: 1.2 }));
      const sacP = vadd(hp, at3(HR, [0.04, 0, -0.14 - aim * 0.05])); L.push(P('honey', sacP, HR, { s: sw, kind: 1, glow: 0.3 + aim * 1.3, outline: false }), P('sac', sacP, HR, { s: sw, glow: 0.4 + aim * 1.5, al: 0.99, outline: false, wear: 0.3 }));
      return { parts: L, halos: [[sacP, 0.36 * sw, HONEY, 0.16 + aim * 0.55], [sacP, 0.12 * sw, HONEYH, 0.2 + aim * 0.5]], shadow: [0.85, 0.36, drink ? 0.34 : 0.22] }; } };

  /* ---- the heartvine stag: a pale rainforest deer, moss on its back and antlers, blossoms, a red vine between the antlers ---- */
  const ST2 = { tip: s => [0.04, 0.48 * s, 1.2] };
  const antlerPts = s => [[-0.02, 0.07 * s, 0.13], [-0.12, 0.21 * s, 0.5], [-0.12, 0.36 * s, 0.86], ST2.tip(s)];
  DEF.heartstag = { ext: 2.25, k: 0.76, nf: 6, faced: true, head: 0.42, modes: ['', 'aim', 'charge', 'tangle'], foot: 0.82,
    G: model('heartstag', q => { const out = {}, Bd = () => GLM.builder(q), rnd = (s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(4127);
      out.torso = (() => { const B = Bd(); B.ell([-0.42, 0, 0], [0.46, 0.3, 0.33], HIDE, { seg: 20, rings: 11 }); B.ell([0.36, 0, 0.05], [0.42, 0.29, 0.36], HIDE, { seg: 20, rings: 11 });
        B.tube([-0.5, 0, 0.12], [0.45, 0, 0.2], 0.26, 0.27, HIDE, { seg: 14 }); B.ell([0.0, 0, -0.12], [0.6, 0.24, 0.16], HIDE, { seg: 16, rings: 7 });
        B.ell([-0.86, 0, 0.18], [0.1, 0.07, 0.13], HIDE, { seg: 10, rings: 6 });
        /* the moss blanket along the back, with a few fronds and blossoms growing in it */
        for (let i = 0; i < 7; i++) { const x = -0.7 + i * 0.22, y = (rnd() - 0.5) * 0.1; B.ell([x, y, 0.26 + 0.05 * Math.sin((i + 0.5) / 7 * PI)], [0.17 + rnd() * 0.05, 0.19 + rnd() * 0.04, 0.09], MOSS, { seg: 12, rings: 5, th1: PI * 0.55 }); }
        for (let i = 0; i < 9; i++) { const x = -0.65 + rnd() * 1.1, y = (rnd() - 0.5) * 0.32; B.sph([x, y, 0.33 + rnd() * 0.04], 0.05 + rnd() * 0.04, MOSS, 7); }
        for (const [x, y, a] of [[-0.35, 0.12, 0.5], [0.1, -0.1, -0.6], [0.4, 0.08, 0.3]]) inF(B, [x, y, 0.33], frameXZ([Math.cos(a) * 0.5, Math.sin(a) * 0.6, 0.75], [0, 0, 1]), () => sheet(B, q * 0.5, 0.26, 0.06, LEAF, { cup: 0.4, curl: -0.25, nu: 6, nv: 3 }));
        blossom(B, q, [-0.15, 0.1, 0.38], [0.1, 0.3, 1], 0.07, BLUSH, LIP, 0.3); blossom(B, q, [0.25, -0.12, 0.38], [0, -0.2, 1], 0.06, PETAL, LIP, 1.1);
        return B.done(); })();
      out.neck = Bd().tube([0, 0, 0], [1, 0, 0], 0.17, 0.12, HIDE, { seg: 12 }).done();
      /* the head about the poll: skull, muzzle, nose, eyes, ears, the two mossy antlers with their blossoms */
      out.skull = (() => { const B = Bd(); B.ell([0.08, 0, 0.0], [0.19, 0.13, 0.13], HIDE, { seg: 16, rings: 9 }); B.tube([0.14, 0, -0.02], [0.44, 0, -0.1], 0.11, 0.065, HIDE, { seg: 12 });
        B.ell([0.45, 0, -0.1], [0.05, 0.055, 0.045], HOOF, { seg: 10, rings: 5 });
        for (const s of [1, -1]) { B.ell([0.15, 0.105 * s, 0.05], [0.035, 0.022, 0.03], EYE, { seg: 8, rings: 5 });
          inF(B, [-0.02, 0.11 * s, 0.08], frameXZ([-0.35, s, 0.35], [0, 0, 1]), () => { B.ell([0.1, 0, 0], [0.11, 0.05, 0.022], HIDE, { seg: 10, rings: 5 }); });
          const A = antlerPts(s); strand(B, A, 0.058, 0.022, ANTLER, 7);
          strand(B, [A[1], vadd(A[1], [0.13, 0.04 * s, 0.17]), vadd(A[1], [0.26, 0.07 * s, 0.3])], 0.036, 0.016, ANTLER, 6);
          strand(B, [A[2], vadd(A[2], [-0.12, 0.06 * s, 0.15]), vadd(A[2], [-0.2, 0.08 * s, 0.3])], 0.03, 0.014, ANTLER, 6);
          B.tor([A[0][0], A[0][1], A[0][2] + 0.01], 0.045, 0.02, ANTLER, { seg: 10, rseg: 4 });
          /* moss on the antlers */
          for (const [i, u, r] of [[0, 0.6, 0.06], [1, 0.3, 0.07], [1, 0.85, 0.05], [2, 0.4, 0.045]]) { const p = vlerp(A[i], A[i + 1], u); B.sph(p, r, MOSS, 8); B.sph(vadd(p, [0.02, 0.02 * s, 0.03]), r * 0.7, MOSS, 7); }
          /* the paired blossoms: blush on the right antler, white on the left; smaller ones on the tines */
          const big = s > 0 ? BLUSH : PETAL, small = s > 0 ? PETAL : BLUSH;
          blossom(B, q, vadd(A[3], [0, 0.02 * s, 0.03]), [0.2, 0.6 * s, 1], 0.13, big, LIP, s > 0 ? 0 : 0.6); blossom(B, q, vadd(A[3], [-0.09, -0.04 * s, -0.06]), [-0.6, 0.3 * s, 0.6], 0.1, small, LIP, 1.2);
          blossom(B, q, vadd(A[1], [0.26, 0.07 * s, 0.3]), [0.6, 0.2 * s, 1], 0.075, small, LIP, 0.4); blossom(B, q, vadd(A[2], [-0.2, 0.08 * s, 0.3]), [-0.5, 0.3 * s, 1], 0.075, big, LIP, 0.9); }
        return B.done(); })();
      /* the vine between the antler tips: slack (a hanging curve), drawn tight, or caught round the tines; small heart leaves on it */
      const vine = kind => { const B = Bd(), a = ST2.tip(1), b = ST2.tip(-1), N = 14, pts = [];
        for (let i = 0; i <= N; i++) { const t = i / N, p = vlerp(a, b, t), sag = kind === 'tight' ? 0.02 : 0.3; p[2] -= sag * Math.sin(PI * t); p[0] += (kind === 'tight' ? 0.0 : 0.05) * Math.sin(PI * t) + 0.012 * Math.sin(t * 19); if (kind === 'tangle') { p[2] += 0.08 * Math.sin(t * TAU * 2); p[0] += 0.06 * Math.cos(t * TAU * 2.3); } pts.push(p); }
        strand(B, pts, 0.02, 0.02, VINE, 6);
        if (kind === 'tangle') { const A = antlerPts(1), c0 = A[1], c1 = A[2]; const hp = []; for (let i = 0; i <= 18; i++) { const t = i / 18, c = vlerp(c0, c1, t), ang = t * TAU * 3, d = vnrm(vsub(c1, c0)), e1 = vnrm(vcross(d, [1, 0, 0])), e2 = vcross(d, e1); hp.push(vadd(c, vadd(vmul(e1, Math.cos(ang) * 0.05), vmul(e2, Math.sin(ang) * 0.05)))); } strand(B, hp, 0.018, 0.018, VINE, 5); }
        for (let i = 2; i < N - 1; i += 3) { const p = pts[i], d = vnrm(vsub(pts[i + 1], pts[i - 1])); inF(B, p, frameXZ(vnrm(vadd(vcross(d, [0, 0, 1]), [0, 0, -0.6])), [0, 0, 1]), () => sheet(B, q * 0.5, 0.1, 0.05, LEAF, { shape: 'petal', cup: 0.3, nu: 4, nv: 3 })); }
        return B.done(); };
      out.vineS = vine('slack'); out.vineT = vine('tight'); out.vineX = vine('tangle');
      out.bone1 = Bd().tube([0, 0, 0], [1, 0, 0], 0.095, 0.06, HIDE, { seg: 9 }).done();
      out.bone2 = Bd().tube([0, 0, 0], [1, 0, 0], 0.045, 0.036, HIDE, { seg: 7 }).done();
      out.hoof = (() => { const B = Bd(); B.tube([0, 0, 0.09], [0.03, 0, 0.0], 0.04, 0.05, HOOF, { seg: 8, cap1: 'flat' }); B.spike([0.04, 0.02, 0.02], [0.1, 0.025, 0.0], 0.025, HOOF, { seg: 4 }); B.spike([0.04, -0.02, 0.02], [0.1, -0.025, 0.0], 0.025, HOOF, { seg: 4 }); return B.done(); })();
      return out; }),
    pose(ph, md) { const L = [], aim = md === 'aim' ? 1 : 0, run = md === 'charge' ? 1 : 0, tg = md === 'tangle' ? 1 : 0, walk = md === '' ? 1 : 0, g = ph * TAU, s1 = Math.sin(g);
      const bz = 1.26 + run * (0.05 * Math.abs(Math.cos(g)) - 0.04) + walk * 0.015 * Math.cos(g * 2) - aim * 0.06, pitch = run ? 0.05 + 0.07 * Math.sin(g + 1) : aim ? 0.08 : tg ? -0.03 : 0, Rb = ry(pitch), o = [0, 0, bz];
      L.push(P('torso', o, Rb, { wear: 0.4 }));
      /* the neck and head: up and proud; lowered to charge ('aim' braced, 'charge' galloping); twisted, caught ('tangle') */
      const nb = vadd(o, at3(Rb, [0.52, 0, 0.22])), hp = vadd(o, at3(Rb, aim ? [1.02, 0, 0.2] : run ? [1.08, 0, 0.24 + 0.04 * s1] : tg ? [0.92, 0.1 * Math.sin(g * 2), 0.6] : [0.92, 0, 0.72 + 0.03 * Math.sin(g * 2)]));
      L.push(seg('neck', nb, hp, { wear: 0.4 }));
      const HR = aim ? mm(Rb, ry(0.98)) : run ? mm(Rb, ry(0.85 + 0.06 * s1)) : tg ? mm(Rb, mm(rz(0.35 * Math.sin(g * 2)), mm(rx(0.55 * Math.sin(g * 2 + 0.6)), ry(0.35)))) : mm(Rb, ry(0.18 + 0.04 * Math.sin(g)));
      L.push(P('skull', hp, HR, { wear: 0.3, s: 1.12 }));
      L.push(P(aim || run ? 'vineT' : tg ? 'vineX' : 'vineS', hp, HR, { s: 1.12, glow: aim ? 1.6 + 0.3 * Math.sin(g * 4) : run ? 0.9 : tg ? 0.3 : 0.12, wear: 0.5, outline: false }));
      /* the legs: a walk, a gallop, braced; front knees forward, hocks back */
      const LG = [[0.5, 1, 0, 1], [0.5, -1, 0.5, 1], [-0.68, 1, 0.5, 0], [-0.68, -1, 0, 0]];
      for (const [x, s, off, front] of LG) { const gg = g + off * TAU + (run ? (front ? 0.3 : 0) : 0), strd = run ? 0.55 : walk ? 0.22 : tg ? 0.06 : 0, st = Math.cos(gg) * strd + (aim ? (front ? 0.2 : -0.12) : 0), lift = run ? Math.max(0, Math.sin(gg)) * 0.36 : walk ? Math.max(0, Math.sin(gg)) * 0.14 : tg ? Math.max(0, Math.sin(gg * 2)) * 0.05 : 0;
        const top = vadd(o, at3(Rb, [x, 0.17 * s, -0.16])), foot = [x + st + (front ? 0.06 : -0.02), 0.2 * s, 0.09 + lift], l1 = front ? 0.6 : 0.62, l2 = front ? 0.58 : 0.62, kn = knee(top, foot, l1, l2, front ? [1, 0, 0.1] : [-1, 0, 0.1]);
        L.push(seg('bone1', top, kn, { sc: [vlen(vsub(kn, top)), 1, 1], wear: 0.3 }), seg('bone2', kn, foot, { sc: [vlen(vsub(foot, kn)), 1, 1], wear: 0.6 }), P('hoof', vsub(foot, [0, 0, 0.09]), rz(0), { wear: 0.5 })); }
      const mid = vadd(hp, at3(HR, [0.07, 0, aim || run ? 1.32 : 1.0])), eye = vadd(hp, at3(HR, [0.15, 0.11, 0.05]));
      return { parts: L, halos: [[mid, 0.65, VINEC, aim * 0.42 + run * 0.15], [vadd(hp, at3(HR, vmul(ST2.tip(1), 1.12))), 0.3, BLUSHC, 0.25], [vadd(hp, at3(HR, vmul(ST2.tip(-1), 1.12))), 0.28, '#FFF6F0', 0.22], [eye, 0.08, '#FFFFFF', 0.12]], shadow: [1.35, 0.4, 0.3] }; } };
  const TYPES = Object.keys(DEF);

  /* ======================= baking a sprite frame ======================= */
  let CUR_BIO = null, ACT = null, ACTT = -1e9;
  const gameBio = () => { try { const D = typeof arc !== 'undefined' && arc && arc.game && arc.game._dbg; return D && D.F ? D.F.biome : null; } catch (e) { return null; } };
  function bio() { return CUR_BIO || gameBio() || 'r13love'; }
  function active() { const t = nowMs(); if (t - ACTT < 250 && ACT != null) return ACT; ACTT = t; const b = CUR_BIO || gameBio(); ACT = !!b && !!LANDS[b] && glBase(); return ACT; }
  const ST = { baked: 0, ms: 0, prov: 0, over: {}, lazy: 0 };
  const BW = { t: -1e9, n: 0, ms: 0 }, PROV = [];
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  function budget() { const t = nowMs(); if (t - BW.t > 14) { BW.t = t; BW.n = 0; BW.ms = 0; flushProv(); } return !playing() || win('__R13_NOBUDGET') === 1 || (BW.n < 2 && BW.ms < 4); }
  let PRAF = 0;
  function provTick() { if (PRAF || typeof requestAnimationFrame !== 'function') return; const f = () => { PRAF = 0; if (!PROV.length) return; if (nowMs() - BW.t > 14) { BW.t = nowMs(); BW.n = 0; BW.ms = 0; flushProv(); } if (PROV.length) PRAF = requestAnimationFrame(f); }; PRAF = requestAnimationFrame(f); }
  function flushProv() { const MC = DunArt.monCache; for (let i = 0; i < 2 && PROV.length; i++) { const k = PROV.shift(); if (MC) { MC.delete(k); MC.delete(k + '|f'); } } }
  function bake(c, type, r, ph, o) {
    const D = DEF[type], md0 = (o && o.mode) || '', left = md0.charCodeAt(md0.length - 1) === 60, md = left ? md0.slice(0, -1) : md0;
    if (!D || !active() || !D.G.on()) return false;
    if (!budget()) { ST.prov++; provTick(); PROV.push(type + '|' + r + '|' + Math.round(ph * ((DunArt.NF && DunArt.NF[type]) || 4)) + '|' + (o && o.color) + '|' + md0); return false; }
    const t0 = nowMs(); let ok = false;
    try { const Ps = D.pose(ph, D.modes.indexOf(md) >= 0 ? md : ''), head = D.faced ? (left ? Math.PI - (D.head || 0.4) : (D.head || 0.4)) : (D.yaw || 0), rk = r * (D.k || 1), V = { k: rk, Rh: rz(head), X0: 0, Y0: D.foot * r }, sh = Ps.shadow;
      if (sh) blob(c, 0, V.Y0, sh[0] * rk * 1.05, sh[1] * rk * 1.05, sh[2]);
      ok = glPass(c, V, Ps.parts, { light: 'r13love', t: ph * 10, res: lowFx() ? 0.8 : 1, outline: 1.1 }, D.G);
      if (ok) { halos(c, V, Ps.halos); const half = c.canvas ? c.canvas.width / 2 : 0, b = D.G.box; if (half && b) { const ov = Math.max(-b[0], b[2], -b[1], b[3]) / half; if (ov > (ST.over[type] || 0)) ST.over[type] = +ov.toFixed(2); } }
    } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('R13_LOVE_BROOD bake ' + type, e); ok = false; }
    const dt = nowMs() - t0; BW.n++; BW.ms += dt; ST.ms += dt; if (ok) { ST.baked++; if (playing()) ST.lazy++; }
    return ok;
  }
  /* the painters wrapped; the sprites' room (EXT) the models' own while the GPU is used (the 2D art's otherwise) */
  const { MP, EXT, NF } = DunArt, ORIG = {};
  for (const t of TYPES) { const p0 = MP[t]; if (typeof p0 !== 'function') continue; const e0 = EXT[t] || 1.6; ORIG[t] = { p0, e0 };
    MP[t] = function (c, r, ph, o) { if (bake(c, t, r, ph, o)) return; const md = (o && o.mode) || '';
      if (md.charCodeAt(md.length - 1) === 60) { c.save(); c.scale(-1, 1); p0(c, r, ph, Object.assign({}, o, { mode: md.slice(0, -1) })); c.restore(); return; }
      return p0(c, r, ph, o); };
    try { Object.defineProperty(EXT, t, { get: () => (active() ? DEF[t].ext : ORIG[t].e0), set: v => { ORIG[t].e0 = v; }, configurable: true, enumerable: true }); } catch (e) { /* (kept as it was) */ }
    if (DEF[t].nf && NF[t] !== DEF[t].nf) NF[t] = DEF[t].nf; }
  /* faced types (their own left-facing frames): chained over whatever FACED was (Fear's brood wraps it first; marked so neither wraps
     the other again) */
  function ensureFaced() { const f0 = DunArt.FACED; if (f0 && f0.__r13l) return; const f = t => { const D = DEF[t]; if (D) return !!(D.faced && active()); return !!(f0 && f0(t)); }; f.__r13 = 1; f.__r13l = 1; DunArt.FACED = f; }
  ensureFaced();

  /* ======================= warming on the loading screen, and letting go ======================= */
  const KEEP = new Set(TYPES);
  function preload(Pp) {
    try { CUR_BIO = Pp && Pp.F && Pp.F.biome || null; ACTT = -1e9; } catch (e) { CUR_BIO = null; }
    ensureFaced(); if (!active()) return [];
    const want = new Map(), add = (t, rpx, col) => { if (!DEF[t] || !(rpx > 0) || typeof MON === 'undefined' || !MON[t]) return; const key = t + '|' + Math.max(4, Math.round(rpx)) + '|' + (col || MON[t].color); if (!want.has(key)) want.set(key, [t, rpx, col || MON[t].color]); };
    for (const m of (Pp.mons || []).concat(Pp.reserve || [])) if (m && !m.dead && !m.boss && !m.fiend && DEF[m.type]) add(m.type, m.r * Pp.T * Pp.k, m.color);
    const jobs = [];
    jobs.push(() => { for (const t of new Set([...want.values()].map(w => w[0]))) DEF[t].G.on(); });
    for (const [t, rpx, col] of want.values()) { const D = DEF[t], nf = D.nf || 4; for (const md of D.modes) for (const lf of D.faced ? [false, true] : [false]) jobs.push(() => { for (let f = 0; f < nf; f++) DunArt.monSprite(t, rpx, (f + 0.5) / nf, col, lf ? md + '<' : md, false); }); }
    return jobs;
  }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13lb) { Rf.__r13lb = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ } }
  hookRift();
  function mem() { const MC = DunArt.monCache, by = {}; let px = 0, n = 0; if (MC) for (const [k, s] of MC) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t) || !s || !s.cv) continue; const p = s.cv.width * s.cv.height; px += p; n++; by[t] = (by[t] || 0) + p; }
    const MB = {}; for (const t in by) MB[t] = +(by[t] * 4 / 1048576).toFixed(2); return { n, px, MB: +(px * 4 / 1048576).toFixed(2), by: MB }; }
  let REL_N = 0;
  function release() { const MC = DunArt.monCache; if (MC) for (const k of [...MC.keys()]) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t)) continue; const s = MC.get(k); MC.delete(k); if (s && s.cv && s.cv.width > 1) { s.cv.width = 1; s.cv.height = 1; } }
    for (const G of MODELS) if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]);
    PROV.length = 0; if (PRAF && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(PRAF); PRAF = 0; CUR_BIO = null; ACT = null; ACTT = -1e9; REL_N++; }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__r13lRel) { const c0 = GD.create; GD.__r13lRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  return { DEF, TYPES, LIGHT, bake, preload, release, mem, active, hookRift, get stats() { return Object.assign({ prov: PROV.length, models: MODELS.map(G => ({ name: G.name, tris: G.tris, meshMs: +G.meshMs.toFixed(1), passMs: +G.ms.toFixed(2), n: G.n })), released: REL_N, bio: bio() }, ST); }, get bio() { return bio(); }, set bio(v) { CUR_BIO = v; ACTT = -1e9; } };
})();
if (typeof window !== 'undefined') window.R13_LOVE_BROOD = R13_LOVE_BROOD;

/* ---------- (R13 IM) Love's brood seen through every attack: thorn lashes and luminous pollen (R13_FX, 20zzm0b) ----------
     Thornfae      aim: pollen gathers on its lance, a vine creeps up the marked lane. dash: the lane is lashed with thorns behind it
                   as it covers it, petals torn off in its wake. hover: a puff of pollen where it stops.
     Orchid Mantis wedge: two thorn lashes swing in from the wedge's edges and meet on the frame it snaps; the wedge flashes, thorns and
                   pollen burst down it. closing flower: pollen rises off the bloom, then the bloom shuts: a ring of pollen crosses the
                   circle to its edge (the hitbox), petals burst out, a stain of petals is left.
     Nectar Drake  aim: an amber drop swells and falls along the local up onto the marked patch, landing as the warning locks. strike: a
                   splash of amber ripples to the circle's edge; the sticky patch is laid (it glistens, bubbles, then dries and cracks as
                   it subsides, as long as the slow lasts).
     Heartvine Stag aim: the vine between its antlers pulls tight (a red glint), it paws the ground; the lane's vine kindles. charge: the
                   lane lit behind it as it runs, torn moss and dust. tangle: leaves and a snapped vine's sparks. */
(() => {
  if (typeof R13_FX === 'undefined' || !R13_FX) return;
  const TAU = Math.PI * 2, PI = Math.PI, RU = (typeof R13_LOVE !== 'undefined' && R13_LOVE && R13_LOVE.RULE) || {};
  const R = { fae: Object.assign({ wind: 0.7, dash: 0.24 }, RU.fae), mantis: Object.assign({ wind: 0.6, flower: 1.0 }, RU.mantis), drake: Object.assign({ wind: 1.0, patch: 3.2 }, RU.drake), stag: Object.assign({ wind: 1.0, speed: 12 }, RU.stag) };
  const FRONT = 0.14, FALL = 0.4;
  function vine(c, G, W, s, col, a, wob) { const X = G.X, T = G.T; if (s <= 0.05) return; const ca = Math.cos(W.a), sa = Math.sin(W.a); c.save(); c.globalAlpha = a; c.lineCap = 'round'; c.beginPath();
    for (let d = 0, i = 0; d <= s; d += 0.18, i++) { const o = Math.sin(d * 3.1 + (wob || 0)) * 0.16, px = W.x + ca * d - sa * o, py = W.y + sa * d + ca * o; i ? c.lineTo(X.sx(px), X.sy(py)) : c.moveTo(X.sx(px), X.sy(py)); }
    c.strokeStyle = '#1E3A1A'; c.lineWidth = Math.max(1.4, T * 0.07); c.stroke(); c.strokeStyle = G.rgba(col, 0.95); c.lineWidth = Math.max(1, T * 0.035); c.stroke();
    // thorns along it
    c.fillStyle = '#1E3A1A'; for (let d = 0.3; d < s; d += 0.45) { const o = Math.sin(d * 3.1 + (wob || 0)) * 0.16, px = W.x + ca * d - sa * o, py = W.y + sa * d + ca * o, Xs = X.sx(px), Ys = X.sy(py), sd = (Math.floor(d / 0.45) % 2 ? 1 : -1), nx = -sa * sd, ny = ca * sd; c.beginPath(); c.moveTo(Xs - ca * T * 0.06, Ys - sa * T * 0.06); c.lineTo(Xs + nx * T * 0.14, Ys + ny * T * 0.14); c.lineTo(Xs + ca * T * 0.06, Ys + sa * T * 0.06); c.fill(); }
    c.restore(); }
  function gatherMotes(c, G, p, u, col, n, R0) { const T = G.T, im = G.glow(col); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const ph = (u * 2.4 + i / n) % 1, a = i / n * TAU + u, d = (1 - ph) * T * R0; G.blit(c, im, p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d * 0.8, T * 0.2, 0.8 * Math.sin(ph * PI)); } }
  function lash(c, G, W, side, p, col) { // a thorn lash swinging from the wedge's edge (side ±1) toward its middle; p 0..1
    const X = G.X, T = G.T, ang = W.a + side * W.spread * (1 - G.eout(p)), L = W.len; c.save(); c.lineCap = 'round'; c.beginPath(); const n = 8;
    for (let i = 0; i <= n; i++) { const d = L * i / n, bend = Math.sin(i / n * PI) * 0.25 * side * (1 - p), a = ang + bend, px = W.x + Math.cos(a) * d, py = W.y + Math.sin(a) * d; i ? c.lineTo(X.sx(px), X.sy(py)) : c.moveTo(X.sx(px), X.sy(py)); }
    c.strokeStyle = '#1E3A1A'; c.lineWidth = Math.max(1.6, T * 0.09); c.stroke(); c.strokeStyle = G.rgba(col, 0.95); c.lineWidth = Math.max(1, T * 0.045); c.stroke(); c.restore(); }
  function amberDrop(c, G, x, y, s, up, k) { const a = Math.atan2(up[0], -up[1]); c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -s * 1.3); c.quadraticCurveTo(s * 0.9, -s * 0.1, 0, s * 0.7); c.quadraticCurveTo(-s * 0.9, -s * 0.1, 0, -s * 1.3);
    const gr = c.createRadialGradient(-s * 0.2, -s * 0.2, s * 0.05, 0, 0, s); gr.addColorStop(0, '#FFF4C8'); gr.addColorStop(0.5, '#FFB84A'); gr.addColorStop(1, '#B86A10'); c.fillStyle = gr; c.globalAlpha = 0.92 * k; c.fill(); c.strokeStyle = 'rgba(120,60,0,.6)'; c.lineWidth = 1; c.stroke();
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 * k; const im = G.glow('#FFB84A'); if (im) c.drawImage(im, -s * 1.4, -s * 1.4, s * 2.8, s * 2.8); c.restore(); }

  R13_FX.brood('thornfae', { motion: 'dash',
    ground(c, G, m, S, W) { if (!W || S.t >= R.fae.wind) return; const u = S.t / R.fae.wind; vine(c, G, W, W.len * 0.4 * G.sm(u), '#7FD08A', 0.45 + 0.4 * u, W.x); },
    air(c, G, m, S, W) { if (S.t >= R.fae.wind || !W) return; const p = G.at(m.x + Math.cos(W.a) * m.r * 0.7, m.y + Math.sin(W.a) * m.r * 0.7, m.r * 0.5 + (m.z || 0)); gatherMotes(c, G, p, S.t / R.fae.wind, '#FFF2A8', 7, 1.2); },
    launch(F, m, S, W) { const fl = F.FLAV(); F.motes(m.x, m.y, 5, { col: fl.pollen, v: 1.2, r: 0.3 }); if (!W) return; const t0 = F.now(), grow = () => (F.now() - t0) / R.fae.dash;
      F.mark('line', { x: W.x, y: W.y, a: W.a, len: W.len, w: W.w, grow }, fl.thornHi, R.fae.dash + 0.4); },
    tick(F, m, S, W) { const fl = F.FLAV(); if (F.rnd() < 0.6 * F.load()) { const a = (W ? W.a : 0) + PI + (F.rnd() - 0.5); F.emit(F.rnd() < 0.5 ? F.K.PETAL : F.K.THORN, m.x, m.y, 0.4, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 1, 3, 0.9, 0.18, F.rnd() < 0.5 ? fl.petal : fl.thorn, { drag: 3 }); } },
    land(F, m) { const fl = F.FLAV(); F.motes(m.x, m.y, 8, { col: fl.pollen, v: 1, r: 0.4, vz: 1.6 }); F.debris(m.x, m.y, 4, { kind: F.K.PETAL, col: fl.petal, v: 1.5, vz: 2.2, life: 1.2 }); },
  });

  R13_FX.brood('orchidmantis', {
    ground(c, G, m, S, W) { if (!W) return; if (W.shape === 'cone') { const wd = R.mantis.wind, p = (S.t - (wd - FRONT * 1.6)) / (FRONT * 1.6); if (p > 0 && S.t < wd + 0.02) for (const sd of [-1, 1]) lash(c, G, W, sd, Math.min(1, p), '#7FD08A'); } },
    air(c, G, m, S, W) { if (!W) return; if (W.shape === 'cone') { if (S.t < R.mantis.wind) gatherMotes(c, G, G.at(m.x, m.y, m.r * 0.9), S.t / R.mantis.wind, '#FFB8D2', 5, 0.9); return; }
      const u = S.t / R.mantis.flower; if (u >= 1) return; const T = G.T, im = G.glow('#FFF2A8'); c.globalCompositeOperation = 'lighter';
      // pollen rising off the bloom, drawn back into its heart as it shuts
      for (let i = 0; i < 9; i++) { const ph = (u * 1.6 + i / 9) % 1, a = i / 9 * TAU + u * 1.5, rr = W.r * (u > 0.75 ? 1 - G.sm((u - 0.75) / 0.25) : 0.4 + 0.5 * ph), p = G.at(W.x + Math.cos(a) * rr, W.y + Math.sin(a) * rr, 0.2 + ph * 0.9 * (1 - G.sm((u - 0.75) / 0.25))); G.blit(c, im, p[0], p[1], T * 0.2, 0.75 * Math.sin(ph * PI) + 0.2 * u); } },
    strike(F, m, S, W) { if (!W) return; const fl = F.FLAV();
      if (W.shape === 'cone') { F.mark('cone', { x: W.x, y: W.y, a: W.a, len: W.len, spread: W.spread }, fl.hot, 0.4); for (let i = 0; i < F.share(10); i++) { const a = W.a + (F.rnd() * 2 - 1) * W.spread, s0 = F.rnd() * W.len, v = 2 + F.rnd() * 2; F.emit(i % 2 ? F.K.THORN : F.K.MOTE, W.x + Math.cos(a) * s0, W.y + Math.sin(a) * s0, 0.3, Math.cos(a) * v, Math.sin(a) * v, 1.5, i % 2 ? 12 : -0.6, 0.7, i % 2 ? 0.2 : 0.1, i % 2 ? fl.thorn : fl.pollen, { drag: 2 }); } return; }
      F.wave(W.x, W.y, 0.2, W.r, 0.22, fl.ring, 'pollen', { w: 0.22 }); F.mark('disc', { x: W.x, y: W.y, r: W.r }, fl.hot, 0.38); F.debris(W.x, W.y, 14, { kind: F.K.PETAL, col: fl.petal, v: 2.6, vz: 3, r: W.r * 0.5, life: 1.4, size: 0.2 });
      F.motes(W.x, W.y, 10, { col: fl.pollen, r: W.r, v: 1.2, vz: 1.8 }); F.decal('petals', W.x, W.y, W.r, 2.8, { grow: 1 }); },
  });

  R13_FX.brood('nectardrake', {
    air(c, G, m, S, W) { if (!W) return; const wd = R.drake.wind, u = S.t / wd; if (u >= 1) return; const T = G.T, up = G.upOf(G.surf(W.x, W.y)), sw = G.sm(u / 0.6);
      // the drop swells in the drake's throat, then falls onto the marked patch
      const f = (S.t - (wd - FALL)) / FALL; if (f <= 0) { const p = G.at(m.x, m.y, m.r * 0.5 + (m.z || 0)); amberDrop(c, G, p[0], p[1], T * 0.18 * (0.5 + 0.5 * sw), up, 0.8); return; }
      const h = 3.2 * (1 - f * f), p = G.at(W.x, W.y, h); amberDrop(c, G, p[0], p[1], T * W.r * 0.28, up, 1);
      const im = G.streak('#FFB84A'); if (im && h > 0.5) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(p[0], p[1]); c.rotate(Math.atan2(up[1], up[0])); c.globalAlpha = 0.45; c.drawImage(im, 0, -T * 0.08, T * 1.2 * f, T * 0.16); c.restore(); } },
    strike(F, m, S, W) { if (!W) return; const fl = F.FLAV(); F.wave(W.x, W.y, 0.2, W.r, 0.24, fl.sap, 'ripple', { w: 0.24 }); F.mark('disc', { x: W.x, y: W.y, r: W.r }, fl.sap, 0.35);
      F.debris(W.x, W.y, 12, { kind: F.K.DROP, col: fl.sap, v: 2.6, vz: 3.6, r: W.r * 0.3, size: 0.12 }); F.hazard('amber', W.x, W.y, W.r * 0.95, R.drake.patch); },
  });

  R13_FX.brood('heartstag', { motion: 'charge',
    ground(c, G, m, S, W) { if (!W || S.t >= R.stag.wind) return; const u = S.t / R.stag.wind; vine(c, G, W, W.len * 0.3 * G.sm(u), '#D2304A', 0.35 + 0.4 * u, 1.7); },
    air(c, G, m, S, W) { if (S.t >= R.stag.wind) return; const u = S.t / R.stag.wind, p = G.at(m.x + m.r * 0.5 * (m.face || 1), m.y, m.r * 1.2), T = G.T; c.globalCompositeOperation = 'lighter'; G.blit(c, G.glow('#FF4A6A'), p[0], p[1], T * (0.4 + 0.5 * u), 0.3 + 0.5 * u * (0.6 + 0.4 * Math.sin(S.t * 30))); },
    start(F, m) { F.dust(m.x, m.y, 2, { v: 0.6, size: 0.35 }); },
    launch(F, m, S, W) { const fl = F.FLAV(); F.dust(m.x, m.y, 5, { a: (W ? W.a : 0) + PI, spread: 1.3, v: 2.4, size: 0.45 }); if (!W) return; const t0 = F.now(), dur = W.len / R.stag.speed, grow = () => (F.now() - t0) / dur;
      F.mark('line', { x: W.x, y: W.y, a: W.a, len: W.len, w: W.w, grow }, fl.vine, dur + 0.4); },
    tick(F, m, S, W) { const fl = F.FLAV(); const ld = F.load(); if (F.rnd() < 0.7 * ld) F.dust(m.x, m.y, 1, { v: 0.6, size: 0.4, life: 0.6 }); if (F.rnd() < 0.4 * ld) { const a = F.rnd() * TAU; F.emit(F.K.PETAL, m.x, m.y, 0.6, Math.cos(a), Math.sin(a), 1.2, 2.5, 1.0, 0.16, F.rnd() < 0.5 ? '#6E9A4A' : fl.petal, { drag: 2 }); } },
    land(F, m) { const fl = F.FLAV(); F.debris(m.x, m.y, 6, { kind: F.K.PETAL, col: '#6E9A4A', v: 1.8, vz: 2.5, life: 1.2 }); for (let i = 0; i < F.share(5); i++) { const a = F.rnd() * TAU; F.emit(F.K.SPARK, m.x, m.y, 0.9, Math.cos(a) * 2, Math.sin(a) * 2, 1, 6, 0.4, 0.07, fl.vine, { drag: 2 }); } },
  });
})();
