/* ---------- (v575 RS) R13_SAD_BROOD: Rift 13's Sadness brood in three dimensions, baked once so a crowd of 200 stays light ----------
   The user (2026-12-17): "I want high quality graphics and beautiful shading, textures and lighting. All assets build on gpu." and
   "The normal monsters must still be light to draw."
   THE SADNESS BROOD (from the user's concept sheet; rules and 2D painters in 20zzm7):
     The rainling: a small figure of rainwater. Clear refractive blue water with a bright fresnel edge, caustics and sparkle inside
     and the town's amber windows faint in it; a big droplet head whose tip curls back, two white-blue eyes, stubby arms and legs,
     standing in a puddle ring, drops falling round it. 'aim' arms raised, wobbling; 'splash' collapsed into a crown of water.
     The hollow ferryman: a hooded rower (a rain-soaked dark indigo robe with tatters streaming back, a void hood with two pale
     ghost-blue eyes, pale hands) standing in a small spectral boat of ghost-blue glass (its rim and curled prows glowing, the town's
     windows reflected in it), a long wooden pole with an iron hook, a little amber lantern on the prow. 'aim' poised, the pole
     raised; 'row' leaning into the stroke; 'drift' idle, the pole trailing.
     The veiled heron: a tall grey-blue heron (long scaled legs, an S-neck, a pale breast, a yellow beak, a golden eye, a dark crest)
     with veil wings: long translucent feather blades (thin membrane, a shaft and barbs letting the light through, a faint
     iridescence, rain beads at the tips). 'aim' wings raised and spread wide, the veils hanging; 'fold' crouched low, wings folded.
     The memory keeper: a tall cloaked figure in layered indigo cloth (gold trims and gold flower embroidery, gold tassels), a dark
     hood with one golden eye, holding out a house-shaped iron lantern whose glass shows a miniature lit street (tiny houses with
     amber windows, a clock tower, a street lamp). 'aim' the lantern raised, its door open; 'open' the lantern blazes amber.
   Materials RS-SAD-MAT 1780..1784 (20k5uz): see-through water, ghost glass, veil feathers and lantern glass (their own alpha);
   cloth and plumage; wood, iron, beak, legs, gold; the lights; the miniature town. Lit by a rainy indigo night: a cool silver-blue
   key from the upper left, the windows' warm amber bounce as the rim.
   As Rift 13's Fear brood (20zzm2 R13_FEAR_BROOD is the pattern): GLM models never drawn live. Each frame the game needs is
   rendered ONCE into the monster sprite cache the 2D art already uses (DunArt.monSprite), so a crowd costs one drawImage a monster
   a frame. Frames are warmed on the loading screen (Rf.preload: every type, size, mode and facing the stage shows); anything first
   seen in play within a budget (two pictures or 4 ms in any 14 ms), the rest painted in 2D for a moment and rendered again later.
   Pictures and the meshes' GPU buffers are let go when a stage closes. Only in the Sadness dungeon (biome r13sad).
   Without WebGL, on a software rasteriser (unless window.__R13_GL = 1, tests), with window.__R13_GL = 0 or after three failures in
   20 s, the 2D art (20zzm7) is drawn exactly as before. */
const R13_SAD_BROOD = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195], nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const vlerp3 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const bez2 = (a, b, c, t) => vlerp3(vlerp3(a, b, t), vlerp3(b, c, t), t), bez3 = (a, b, c, d, t) => vlerp3(bez2(a, b, c, t), bez2(b, c, d, t), t);
  const M3 = (x, y, z) => ({ x, y, z }), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, rotY = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }, rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const I3 = () => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
  const LANDS = { r13sad: 1 };
  /* the light (world: x east, y south toward the viewer, z up): a rainy indigo night, a cool silver-blue key from the upper left and
     the windows' warm amber bounce as the rim from behind */
  const LIGHT = { r13sad: { lk: vnrm([-0.55, 0.38, 0.75]), ls: vnrm([-0.32, 0.3, 0.9]), lr: vnrm([0.6, -0.7, 0.36]), key: [1.12, 1.25, 1.58], rim: [1.65, 1.0, 0.42] } };
  const OUTC = [0.03, 0.035, 0.09], UPW = [0, 0, 1], GLCAP = 1400, GLI = [], GLJ = [];
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__R13_GL') !== 1) return false; } catch (e) { return false; } return true; }
  const MODELS = [];
  function model(name, build) {
    const G = { name, MESH: null, PB: {}, ms: 0, n: 0, meshMs: 0,
      on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('R13_SAD_BROOD ' + name + ': meshes', e); return false; } } return true; },
      bounds(part) { let b = G.PB[part]; if (b) return b; const M = G.MESH && G.MESH[part]; if (!M) return [[-1, -1, -1], [1, 1, 1]]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos;
        for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; }
        return (G.PB[part] = [[x0, y0, z0], [x1, y1, z1]]); },
      get tris() { return G.MESH ? Object.values(G.MESH).reduce((a, m) => a + (m ? m.ntri : 0), 0) : 0; } };
    MODELS.push(G); return G; }
  /* one GPU pass: parts { part, R, o, s, sc, al, glow, glow2, kind, fx, wear, outline } in model units; the view V { k, Rh, X0, Y0 }.
     The see-through parts (water, ghost glass, veils, lantern glass) carry al 0.99: drawn after the solid ones, far to near, with
     no outline (their own fresnel edge reads instead) */
  function glPass(c, V, list, o, G) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW, LT = LIGHT[o.light] || LIGHT.r13sad;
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
      g.alpha = al; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.37 : it.wear; g.fx = it.fx || 0; g.outline = it.outline; g.first = 0; g.cnt = 0; g.d = vdot(Tt, PD) + (it.dz || 0); items.push(g); }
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
  function blob(c, x, y, rx2, ry2, a) { if (!BLOB) { BLOB = document.createElement('canvas'); BLOB.width = BLOB.height = 64; const g = BLOB.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(4,6,20,1)'); gr.addColorStop(0.5, 'rgba(4,6,20,.6)'); gr.addColorStop(1, 'rgba(4,6,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    c.save(); c.globalAlpha = a; c.drawImage(BLOB, x - rx2, y - ry2, rx2 * 2, ry2 * 2); c.restore(); }
  /* two-bone reach: the joint between a and f for bones l1, l2, bent toward `bend` */
  function knee(a, f, l1, l2, bend) { const d = vsub(f, a), D = Math.max(1e-4, Math.min(l1 + l2 - 1e-3, vlen(d))), u = vnrm(d), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    let b = vsub(bend, vmul(u, vdot(bend, u))); if (vlen(b) < 1e-5) b = [0, 0, 1]; b = vnrm(b); return vadd(a, vadd(vmul(u, x), vmul(b, h))); }
  const upLathe = (B, prof, m, o) => { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe(prof, m, o); B.pop(); return B; };
  /* a curve of tapering tubes through pts (a tail, a crest plume, a scroll) */
  function wisp(B, a, pts, r0, r1, m, o) { let p = a; const n = pts.length; for (let i = 0; i < n; i++) { const q = pts[i], t0 = i / n, t1 = (i + 1) / n; B.tube(p, q, r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, m, Object.assign({ seg: 7 }, o || {})); p = q; } return p; }
  /* a ribbon along a curve Pf(u) (u 0..1), its half width wf(u) across the side vector (the curve's tangent x up), cupped by o.cup;
     o.e / o.a the vertex's second and third attributes (u, v) */
  function ribbon(B, Pf, wf, upv, m, nu, nv, o) { o = o || {};
    const tan = u => vnrm(vsub(Pf(Math.min(1, u + 0.01)), Pf(Math.max(0, u - 0.01))));
    B.surf((u, v) => { const p = Pf(u), t = tan(u), sd = vnrm(vcross(t, typeof upv === 'function' ? upv(u) : upv)), w = wf(u), x = (v - 0.5) * 2; let q = vadd(p, vmul(sd, w * x)); if (o.cup) q = vadd(q, vmul(vnrm(vcross(sd, t)), o.cup * w * (1 - x * x))); return q; }, nu, nv, () => m, { e: o.e, a: o.a, flip: o.flip }); return B; }
  /* a tube swept along a curve Pf(u) (one continuous surface: no beads where see-through segments would overlap), radius rf(u), its
     frame's side from the up hint o.up */
  function sweep(B, Pf, rf, m, nu, nr, o) { o = o || {}; const up = o.up || [0, 0, 1], tan = u => vnrm(vsub(Pf(Math.min(1, u + 0.004)), Pf(Math.max(0, u - 0.004))));
    B.surf((u, v) => { const p = Pf(u), t = tan(u); let a = vcross(t, up); if (vlen(a) < 1e-4) a = vcross(t, [1, 0, 0]); a = vnrm(a); const b = vcross(a, t), g = v * TAU, r = rf(u); return vadd(p, vadd(vmul(a, Math.cos(g) * r), vmul(b, Math.sin(g) * r))); }, nu, nr, () => m, { e: o.e, a: o.a });
    if (o.caps !== false) { B.sph(Pf(0), rf(0) * 0.98, m, 8); B.sph(Pf(1), Math.max(0.006, rf(1)) * 0.98, m, 8); } return B; }
  /* a cloth skirt round z: u the angle, v 0 its hem (zh(angle)) .. 1 its top (z1); radius r0 at the hem .. r1 at the top (pw its curve),
     folds (amplitude o.fold, o.nf lobes), the hem trailing back (o.back), squashed across (o.sy); o.trim: the hem's gold band (vA.y 1) */
  function skirt(B, zh, z1, r0, r1, m, o, q) { o = o || {}; const nu = Math.max(12, Math.round((o.nu || 40) * q)), nv = Math.max(4, Math.round((o.nv || 10) * q));
    B.surf((u, v) => { const f = u * TAU, z0 = zh(f), vv = o.vp ? Math.pow(v, o.vp) : v, z = z0 + (z1 - z0) * vv, r = (r0 + (r1 - r0) * Math.pow(vv, o.pw || 1)) * (1 + (o.fold || 0) * Math.pow(1 - vv, o.fpw || 1) * Math.sin(f * (o.nf || 7) + 0.9 * Math.sin(f * 3 + (o.ph || 0)))), bx = (o.back || 0) * (1 - vv) * (1 - vv) * (0.5 - 0.5 * Math.cos(f));
      return [r * Math.cos(f) - bx, r * Math.sin(f) * (o.sy || 1), z]; }, nu, nv, () => m, { e: o.trim ? (u, v) => Math.max(0, 1 - (o.vp ? Math.pow(v, o.vp) : v) / o.trim) : undefined }); return B; }
  const R1 = s => { let x = (s * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const AMBER = '#FFB648', AMBH = '#FFE2A0', GHOST = '#9FD0FF', RAINC = '#C8E0FF', GOLDC = '#FFD86A';
  /* materials (RS-SAD-MAT, 20k5uz) */
  const WAT = 1780, PUD = 1780.1, GLS = 1780.2, VEIL = 1780.3, LGL = 1780.4, ROBE = 1781, KCL = 1781.1, VOID = 1781.2, PLUM = 1781.3, PALE = 1781.4;
  const WOOD = 1782, IRON = 1782.1, BEAK = 1782.2, LEG = 1782.3, GOLD = 1782.4, EGH = 1783, EGO = 1783.1, WIN = 1783.2, EWAT = 1783.3, FLM = 1783.4, WALL = 1784, SLATE = 1784.1, SKIN = 1784.2;
  const SEE = { al: 0.99, outline: false };   /* (a see-through part's item fields) */

  /* ======================= the models ======================= */
  const DEF = {};
  /* ---- the rainling: a small figure of rainwater in a puddle ring ---- */
  DEF.rainling = { ext: 2.0, k: 0.9, nf: 4, faced: false, head: 1.22, modes: ['', 'aim', 'splash'], foot: 0.5,
    G: model('rainling', q => { const out = {}, Bd = () => GLM.builder(q), S = n => Math.max(6, Math.round(n * q));
      /* the puddle: a thin lens of water and two ripple rings */
      out.puddle = (() => { const B = Bd(); B.push([1, 0, 0], [0, 0.86, 0], [0, 0, 1], [0, 0, 0]); B.ell([0, 0, 0], [0.82, 0.82, 0.03], PUD, { seg: 32, rings: 5, th0: 0, th1: PI * 0.5 });
        B.tor([0, 0, 0.01], 0.66, 0.016, PUD, { seg: 36, rseg: 4 }); B.tor([0, 0, 0.006], 0.95, 0.011, PUD, { seg: 40, rseg: 4 }); B.pop(); return B.done(); })();
      /* the body: a squat pear of water, two stubby legs flaring into the puddle */
      out.body = (() => { const B = Bd(); upLathe(B, [[-0.02, 0.0], [0.0, 0.2], [0.04, 0.3], [0.16, 0.28], [0.34, 0.31], [0.55, 0.33], [0.72, 0.29], [0.86, 0.2], [0.96, 0.0]], WAT, { seg: 24 });
        for (const s of [1, -1]) B.tube([0.02, 0.15 * s, 0.26], [0.06, 0.19 * s, 0.02], 0.1, 0.12, WAT, { seg: 12 }); return B.done(); })();
      /* the head: a big droplet, its tip curling back, a bead on the curl */
      out.head = (() => { const B = Bd(); upLathe(B, [[-0.5, 0.0], [-0.47, 0.18], [-0.38, 0.34], [-0.22, 0.47], [0.0, 0.52], [0.18, 0.49], [0.33, 0.39], [0.45, 0.26], [0.55, 0.14], [0.63, 0.06], [0.7, 0.0]], WAT, { seg: 28 });
        const tip = wisp(B, [0.0, 0, 0.62], [[-0.03, 0, 0.74], [-0.1, 0, 0.86], [-0.22, 0, 0.93], [-0.34, 0, 0.9], [-0.4, 0, 0.8], [-0.37, 0, 0.71]], 0.075, 0.025, WAT, { seg: 10 });
        B.sph(vadd(tip, [0.02, 0, -0.02]), 0.05, WAT, 10); return B.done(); })();
      out.eye = Bd().ell([0, 0, 0], [0.045, 0.072, 0.09], EWAT, { seg: 12, rings: 8 }).done();
      out.arm = Bd().tube([0, 0, 0], [1, 0, 0], 0.075, 0.06, WAT, { seg: 10 }).done();
      out.hand = Bd().sph([0, 0, 0], 0.085, WAT, 12).done();
      out.drop = (() => { const B = Bd(); upLathe(B, [[-0.05, 0.0], [-0.04, 0.03], [-0.01, 0.048], [0.02, 0.04], [0.05, 0.022], [0.08, 0.0]], WAT, { seg: 10 }); return B.done(); })();
      /* the splash: a crown of water (seven points, a bead on each) round a flattened dome */
      out.crown = (() => { const B = Bd(), NP = 7, h = u => 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.cos(u * TAU * NP), 2.0);
        B.surf((u, v) => { const f = u * TAU, hh = h(u), r = 0.42 + 0.34 * v + 0.12 * v * v * hh, z = 0.95 * v * hh; return [r * Math.cos(f), r * Math.sin(f), z]; }, S(70), S(6), () => WAT, {});
        B.surf((u, v) => { const f = u * TAU, hh = h(u), r = 0.36 + 0.34 * v + 0.12 * v * v * hh, z = 0.92 * v * hh; return [r * Math.cos(f), r * Math.sin(f), z]; }, S(70), S(6), () => WAT, { flip: true });
        for (let i = 0; i < NP; i++) { const f = i / NP * TAU, r = 0.39 + 0.34 + 0.12, p = [r * Math.cos(f), r * Math.sin(f), 0.95 + 0.07]; B.sph(p, 0.06, WAT, 10); }
        B.ell([0, 0, 0.0], [0.46, 0.46, 0.24], WAT, { seg: 24, rings: 8, th0: 0, th1: PI * 0.5 }); return B.done(); })();
      return out; }),
    pose(ph, md) { const L = [], aim = md === 'aim' ? 1 : 0, sp = md === 'splash' ? 1 : 0, s1 = Math.sin(ph * TAU), c1 = Math.cos(ph * TAU), wob = aim ? Math.sin(ph * TAU * 2) : 0;
      const H = [];
      L.push(P('puddle', [0, 0, 0.004], rz(ph * 0.4), Object.assign({ s: 1 + 0.04 * s1 + sp * 0.32, glow: 0.4 + sp }, SEE)));
      if (sp) { L.push(P('crown', [0, 0, 0.0], rz(ph * 0.9), Object.assign({ sc: [1 + 0.06 * s1, 1 + 0.06 * s1, 0.85 + 0.25 * c1], glow: 0.9 }, SEE)));
        for (const s of [1, -1]) L.push(P('eye', [0.36, 0.13 * s, 0.14], rz(0), { outline: false, glow: 1, sc: [1, 1, 0.7] }));
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.3, u = (ph + i * 0.37) % 1, r = 0.55 + u * 0.75, z = 0.25 + 1.3 * u * (1 - u) * (1.2 + 0.3 * Math.sin(i * 2.1)); L.push(P('drop', [r * Math.cos(a), r * Math.sin(a) * 0.9, z], frameXZ([Math.cos(a) * 0.5, Math.sin(a) * 0.5, 1 - 2 * u], [0, 1, 0]), Object.assign({ s: 0.9 + 0.3 * ((i * 7) % 3) / 2 }, SEE))); }
        H.push([[0.36, 0, 0.14], 0.5, RAINC, 0.22], [[0.0, 0, 0.3], 1.1, GHOST, 0.1]);
        return { parts: L, halos: H, shadow: [1.0, 0.36, 0.14] }; }
      /* idle: a slow sway; aim: squash and stretch, arms up */
      const sq = aim ? 0.07 * wob : 0.025 * s1, bz = 0.0, lean = aim ? 0.08 * wob : 0.04 * s1;
      const Rb = mm(rx(lean), ry(-0.03 * c1)), sb = [1 - sq * 0.6, 1 - sq * 0.6, 1 + sq];
      L.push(P('body', [0, 0, bz], Rb, Object.assign({ sc: sb, glow: 0.6 + aim * 0.5, wear: 0.3 }, SEE)));
      const hc = vadd([0, 0, bz], at3(Rb, [0, 0, (1.36 + aim * 0.06) * sb[2]])), Rh = mm(Rb, mm(rx(lean * 0.8), ry(-0.06 + 0.05 * s1))), shd = [1 + sq * 0.5, 1 + sq * 0.5, 1 - sq * 0.8];
      L.push(P('head', hc, Rh, Object.assign({ sc: shd, glow: 0.8 + aim * 0.6, wear: 0.6 }, SEE)));
      for (const s of [1, -1]) L.push(P('eye', vadd(hc, at3(Rh, [0.43, 0.17 * s, 0.17 - aim * 0.02])), mm(Rh, mm(rz(0.36 * s), ry(-0.3))), { outline: false, glow: 1 + aim * 0.5 }));
      for (const s of [1, -1]) { const sh = vadd([0, 0, bz], at3(Rb, [0.04, 0.27 * s, 0.7])), hand = aim ? vadd(hc, [0.1 + 0.05 * Math.sin(ph * TAU * 2 + s), (0.56 + 0.05 * wob * s) * s, 0.25 + 0.08 * Math.cos(ph * TAU * 2 + s)]) : [0.16 + 0.03 * s1, (0.5 + 0.02 * c1) * s, 0.36 + 0.02 * s1 * s];
        const el = knee(sh, hand, 0.3, 0.3, aim ? [0.2, s, -0.4] : [-0.2, s * 0.6, 0.4]);
        L.push(seg('arm', sh, el, Object.assign({ sc: [vlen(vsub(el, sh)), 1, 1], dz: 0.2 }, SEE)), seg('arm', el, hand, Object.assign({ sc: [vlen(vsub(hand, el)), 0.95, 0.95], dz: 0.2 }, SEE)), P('hand', hand, I3(), Object.assign({ dz: 0.2 }, SEE))); }
      /* rain drops falling past it into the puddle */
      for (let i = 0; i < 3; i++) { const u = (ph + i / 3) % 1, a = 0.7 + i * 2.2, r = 0.62 + 0.12 * i; L.push(P('drop', [r * Math.cos(a), r * Math.sin(a), 2.3 * (1 - u) + 0.05], I3(), Object.assign({ s: 0.8 }, SEE))); }
      for (const s of [1, -1]) H.push([vadd(hc, at3(Rh, [0.47, 0.17 * s, 0.17])), 0.16, RAINC, 0.6 + aim * 0.25]);
      H.push([vadd(hc, [0, 0, -0.1]), 0.95, GHOST, 0.1 + aim * 0.08]);
      return { parts: L, halos: H, shadow: [0.85, 0.32, 0.16] }; } };

  /* ---- the hollow ferryman: a hooded rower in a small spectral boat ---- */
  const BOAT = { x0: -1.3, x1: 1.3, w: 0.5, zg: u => 0.42 + 0.36 * Math.pow(Math.abs(2 * u - 1), 3), keel: u => 0.08 + 0.3 * Math.pow(Math.abs(2 * u - 1), 2.5) };
  DEF.ferryman = { ext: 2.3, k: 0.74, nf: 4, faced: true, head: 0.38, modes: ['', 'aim', 'row', 'drift'], foot: 0.42,
    G: model('ferryman', q => { const out = {}, Bd = () => GLM.builder(q), S = n => Math.max(6, Math.round(n * q));
      /* the boat: a hull of ghost glass (a thin shell, its gunwale glowing), curled prows, rim tubes */
      out.boat = (() => { const B = Bd(), { x0, x1, w, zg, keel } = BOAT;
        const hp = (u, v) => { const s = Math.sin(PI * u), ww = w * Math.pow(s, 0.55), a = (v - 0.5) * PI, z1 = zg(u), D = z1 - keel(u); return [x0 + (x1 - x0) * u, ww * Math.sin(a), z1 - D * Math.cos(a)]; };
        B.surf(hp, S(36), S(12), () => GLS, { e: (u, v) => Math.max(0, 1 - Math.min(v, 1 - v) / 0.5) * 0.9, a: u => u });
        for (const v of [0, 1]) sweep(B, u => hp(0.015 + 0.97 * u, v), () => 0.03, GLS, S(40), S(7), { e: () => 1 });
        /* the prow's scroll (a spiral curling back over the bow) and the stern's smaller one */
        for (const [sx, R0, C] of [[1, 0.36, [1.16, 0, 1.12]], [-1, 0.26, [-1.18, 0, 1.02]]]) { const pts = [], th0 = -1.15; let p0 = null;
          for (let i = 0; i <= 16; i++) { const t = i / 16, th = th0 + t * 3.9, R = R0 * (1 - 0.68 * t); const p = [C[0] + sx * R * Math.cos(th), 0, C[2] + R * Math.sin(th)]; if (!p0) p0 = p; pts.push(p); }
          const a0 = [sx * 1.27, 0, sx > 0 ? 0.72 : 0.7], all = [a0].concat(pts), NPt = all.length - 1, cp = u => { const f = u * NPt, i = Math.min(NPt - 1, Math.floor(f)), t = f - i, pa = all[Math.max(0, i - 1)], p0 = all[i], p1 = all[i + 1], pb = all[Math.min(NPt, i + 2)], t2 = t * t, t3 = t2 * t;
            return [0, 1, 2].map(k => 0.5 * ((2 * p0[k]) + (-pa[k] + p1[k]) * t + (2 * pa[k] - 5 * p0[k] + 4 * p1[k] - pb[k]) * t2 + (-pa[k] + 3 * p0[k] - 3 * p1[k] + pb[k]) * t3)); };
          sweep(B, cp, u => 0.065 - 0.04 * u, GLS, S(48), S(9), { up: [0, 1, 0], e: () => 1 }); }
        return B.done(); })();
      /* the prow lantern on its iron arm */
      out.blamp = (() => { const B = Bd(); B.tube([0, 0, 0], [0.24, 0, 0.06], 0.018, 0.014, IRON, { seg: 6 }); B.tube([0.24, 0, 0.06], [0.24, 0, -0.04], 0.008, 0.008, IRON, { seg: 5 });
        B.box([0.24, 0, -0.1], [0.05, 0.05, 0.065], 0.012, FLM); for (const sx of [1, -1]) for (const sy of [1, -1]) B.tube([0.24 + sx * 0.052, sy * 0.052, -0.165], [0.24 + sx * 0.052, sy * 0.052, -0.035], 0.008, 0.008, IRON, { seg: 4 });
        B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0.24, 0, -0.036]); upLathe(B, [[0.0, 0.078], [0.035, 0.05], [0.065, 0.012], [0.07, 0.0]], IRON, { seg: 10 }); B.pop(); return B.done(); })();
      /* the figure: a robe with a ragged hem, a capelet with tatters streaming back, the shoulders, a deep hood with a void and two eyes */
      out.fig = (() => { const B = Bd();
        skirt(B, f => 0.16 + 0.06 * (0.5 + 0.5 * Math.sin(f * 5 + 0.6)) + 0.05 * Math.max(0, Math.sin(f * 11 + 2)), 1.62, 0.44, 0.24, ROBE, { fold: 0.09, nf: 7, back: 0.14, sy: 0.92, pw: 0.85, nu: 44, nv: 12 }, q);
        B.ell([0, 0, 1.58], [0.25, 0.235, 0.15], ROBE, { seg: 20, rings: 6, th0: 0, th1: PI * 0.5 });
        skirt(B, f => 1.2 + 0.07 * Math.sin(f * 6 + 0.4) + 0.05 * Math.max(0, Math.sin(f * 13)), 1.7, 0.43, 0.24, ROBE, { fold: 0.07, nf: 6, back: 0.16, sy: 0.95, nu: 40, nv: 6 }, q);
        const rnd = R1(31); for (let i = 0; i < 6; i++) { const f = PI + (i / 5 - 0.5) * 1.9, r0 = [0.3 * Math.cos(f), 0.3 * Math.sin(f) * 0.92, 1.25 + rnd() * 0.15], len = 0.6 + rnd() * 0.5, wv = rnd() * 6, sy = Math.sin(f) * 0.35;
          ribbon(B, u => vadd(r0, [-len * 0.75 * u, sy * u + 0.05 * Math.sin(u * 5 + wv), -0.75 * len * u * u - 0.05 * Math.sin(u * 6 + wv)]), u => 0.1 * (1 - u * 0.75) + 0.012, u => vnrm([0.2, Math.sin(f), 1]), ROBE, S(10), 2, { cup: 0.35 }); }
        B.ell([0.0, 0, 1.88], [0.24, 0.225, 0.27], ROBE, { seg: 22, rings: 12, ph0: 0.78, ph1: TAU - 0.78 });
        B.tube([-0.08, 0, 2.05], [-0.3, 0, 2.3], 0.13, 0.012, ROBE, { seg: 10, cap1: false });
        B.ell([0.035, 0, 1.86], [0.2, 0.19, 0.235], VOID, { seg: 18, rings: 10 });
        for (const s of [1, -1]) B.ell([0.205, 0.068 * s, 1.885], [0.018, 0.03, 0.022], EGH, { seg: 10, rings: 6 });
        return B.done(); })();
      out.slv = (() => { const B = Bd(); B.tube([0, 0, 0], [1, 0, 0], 0.085, 0.12, ROBE, { seg: 12, cap1: 'flat', capM: VOID }); return B.done(); })();
      out.hand = (() => { const B = Bd(); B.ell([0, 0, 0], [0.06, 0.045, 0.05], SKIN, { seg: 10, rings: 6 }); for (const z of [-0.025, 0, 0.025]) B.tube([0.03, 0.03, z], [0.07, 0.035, z * 1.2], 0.014, 0.011, SKIN, { seg: 5 }); return B.done(); })();
      out.pole = Bd().tube([0, 0, 0], [1, 0, 0], 0.032, 0.026, WOOD, { seg: 9 }).done();
      out.hook = (() => { const B = Bd(); B.tube([-0.04, 0, 0], [0.12, 0, 0], 0.036, 0.036, IRON, { seg: 8 }); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0.12, 0, 0.09]); B.tor([0, 0, 0], 0.09, 0.02, IRON, { seg: 16, rseg: 5, ph0: -PI * 0.5, ph1: PI * 0.75 }); B.pop(); return B.done(); })();
      out.ripple = (() => { const B = Bd(); B.push([1, 0, 0], [0, 0.44, 0], [0, 0, 1], [0, 0, 0]); B.tor([0, 0, 0], 1.45, 0.022, PUD, { seg: 44, rseg: 4 }); B.tor([0, 0, 0], 1.7, 0.016, PUD, { seg: 48, rseg: 4 }); B.ell([0, 0, -0.01], [1.42, 1.42, 0.02], PUD, { seg: 30, rings: 3, th0: 0, th1: PI * 0.5 }); B.pop(); return B.done(); })();
      return out; }),
    pose(ph, md) { const L = [], aim = md === 'aim' ? 1 : 0, row = md === 'row' ? 1 : 0, dr = md === 'drift' ? 1 : 0, s1 = Math.sin(ph * TAU), c1 = Math.cos(ph * TAU);
      const bob = 0.03 * s1, pitch = row ? -0.05 : 0.02 * c1, roll = dr ? 0.06 + 0.03 * s1 : 0.025 * s1, RB = mm(ry(pitch), rx(roll)), bo = [0, 0, bob];
      L.push(P('ripple', [0, 0, 0.015], rz(0), Object.assign({ sc: [1 + 0.05 * s1 + row * 0.12, 1 + 0.05 * s1 + row * 0.1, 1], glow: 0.3 + row * 0.4 }, SEE)));
      /* the rower: stands toward the stern; leans into the stroke */
      const fo = vadd(bo, at3(RB, [-0.28, 0, 0.0])), lean = row ? 0.2 + 0.12 * s1 : aim ? -0.04 : dr ? 0.1 : 0.03 * s1, RF = mm(RB, ry(lean));
      L.push(P('fig', fo, RF, { wear: 0.4, glow: aim ? 1 : 0.5 }));
      /* the pole: aim raised and poised, row pushing (its foot in the water behind), drift trailing, idle a slow push */
      let top, bot; if (aim) { top = [0.75, 0.32, 2.75]; bot = [-0.55, 0.42, 0.35]; } else if (row) { const sw = 0.5 + 0.5 * s1; top = [0.55 - 0.5 * sw, 0.36, 2.45 - 0.2 * sw]; bot = [-0.4 - 0.9 * sw, 0.62, -0.35]; } else if (dr) { top = [0.3, 0.4, 1.95]; bot = [-1.6, 0.6, 0.2]; } else { top = [0.45 + 0.08 * s1, 0.36, 2.55]; bot = [-0.7 + 0.1 * s1, 0.6, -0.3]; }
      top = vadd(bo, top); bot = vadd(bo, bot); const pd = vsub(bot, top), plen = vlen(pd), pu = vnrm(pd);
      L.push(seg('pole', top, bot, { wear: 0.5 }), P('hook', top, frameXZ(vmul(pu, -1), [0, 1, 0]), { wear: 0.5 }));
      const h1 = vadd(top, vmul(pu, aim ? 0.75 : 0.62)), h2 = vadd(top, vmul(pu, aim ? 1.15 : 1.08));
      for (const [s, hand] of [[1, h1], [-1, h2]]) { const sh = vadd(fo, at3(RF, [0.06, 0.22 * s, 1.5])), el = knee(sh, hand, 0.42, 0.42, [-0.3, s * 0.8, -0.6]);
        L.push(seg('slv', sh, el, { sc: [vlen(vsub(el, sh)), 1, 1], wear: 0.3 }), seg('slv', el, hand, { sc: [vlen(vsub(hand, el)) - 0.04, 0.95, 0.95], wear: 0.6 }), P('hand', hand, frameXZ(vsub(hand, el), [0, 0, 1]), { wear: 0.4 })); }
      L.push(P('blamp', vadd(bo, at3(RB, [1.28, 0, 0.98])), mm(RB, ry(0.08 * s1)), { glow: 1 + aim * 0.5, wear: 0.5 }));
      L.push(P('boat', bo, RB, Object.assign({ glow: 0.6 + aim * 0.5 + row * 0.6, wear: 0.4 }, SEE)));
      const eye = vadd(fo, at3(RF, [0.24, 0, 1.89])), lamp = vadd(bo, at3(RB, [1.52, 0, 0.88]));
      return { parts: L, halos: [[vadd(eye, [0, 0.07, 0]), 0.12, GHOST, 0.75 + aim * 0.2], [vadd(eye, [0, -0.07, 0]), 0.12, GHOST, 0.75 + aim * 0.2], [lamp, 0.42, AMBER, 0.5], [lamp, 0.14, AMBH, 0.6], [vadd(bo, [0, 0, 0.35]), 1.6, GHOST, 0.1 + row * 0.12]], shadow: [1.5, 0.45, 0.16] }; } };

  /* ---- the veiled heron: grey-blue, long legs, an S-neck, veil wings of translucent feathers ---- */
  /* a wing (the near side, +y): its leading edge from the shoulder, folded (s 0) .. raised and spread (s 1); feathers hang from it */
  function heronWing(B, s, part, q) { const P1 = vlerp3([-0.38, 0.11, 0.06], [-0.18, 0.34, 0.62], s), P2 = vlerp3([-0.86, 0.14, -0.02], [-0.72, 0.5, 1.42], s), E = t => bez2([0, 0, 0], P1, P2, t);
    const Fd0 = vnrm(vlerp3([-1, 0.05, -0.3], [-0.32, 0.12, -1], s)), Etan = t => vnrm(vsub(E(Math.min(1, t + 0.02)), E(Math.max(0, t - 0.02)))), nW = t => vnrm(vcross(Fd0, Etan(t)));
    const cw = t => 0.3 * (1 - 0.6 * t) + 0.05;
    if (part === 'arm') { sweep(B, E, t => 0.075 - 0.04 * t, PLUM, Math.max(8, Math.round(16 * q)), Math.max(6, Math.round(9 * q)));
      /* the covert band: an opaque fan of plumage under the leading edge */
      B.surf((u, v) => { const p = E(0.02 + 0.96 * u), w = cw(u) * (0.15 + 0.85 * Math.sin(PI * Math.min(1, 0.15 + u))); return vadd(vadd(p, vmul(Fd0, v * w)), vmul(nW(u), 0.04 * Math.sin(PI * v))); }, Math.max(8, Math.round(16 * q)), 4, () => PLUM, { e: (u, v) => v * 0.7 });
      B.surf((u, v) => { const p = E(0.02 + 0.96 * u), w = cw(u) * (0.15 + 0.85 * Math.sin(PI * Math.min(1, 0.15 + u))); return vadd(vadd(p, vmul(Fd0, v * w)), vmul(nW(u), 0.04 * Math.sin(PI * v) - 0.012)); }, Math.max(8, Math.round(16 * q)), 4, () => PLUM, { e: (u, v) => v * 0.7, flip: true });
      return B; }
    const N = 12;
    for (let i = 0; i < N; i++) { const t = 0.04 + 0.94 * i / (N - 1), sdv = Etan(t), root = vadd(E(t), vmul(Fd0, cw(t) * 0.45)), Fd = vnrm(vadd(Fd0, vmul(sdv, -0.15 + 0.08 * (i % 3)))), Lf = (0.5 + 0.55 * t) * (1 - s) + (0.75 + 1.0 * t) * s, W0 = 0.13 + 0.06 * t, nr = vnrm(vcross(Fd, sdv));
      const Pf = u => vadd(vadd(root, vmul(Fd, Lf * u)), vadd(vmul([0, 0, -1], (1 - s) * 0.14 * u * u), vmul(nr, 0.06 * Math.sin(u * PI) + s * 0.12 * u * u)));
      B.surf((u, v) => { const w = W0 * Math.pow(Math.sin(PI * Math.min(1, 0.1 + u * 1.0)), 0.5) * (1 - 0.3 * u), x = (v - 0.5) * 2; return vadd(vadd(Pf(u), vmul(sdv, w * x)), vmul(nr, 0.25 * w * (1 - x * x))); }, Math.max(6, Math.round(10 * q)), 4, () => VEIL, { e: (u, v) => v, a: (u) => u });
      if (i % 2 === 0 || s > 0.5) B.sph(vadd(Pf(1.0), [0, 0, -0.035]), 0.028 + 0.01 * (i % 2), WAT, 8); }
    return B; }
  DEF.veilheron = { ext: 2.45, k: 0.72, nf: 4, faced: true, head: 0.34, modes: ['', 'aim', 'fold'], foot: 0.62,
    G: model('veilheron', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd(); B.ell([0, 0, 0], [0.52, 0.26, 0.29], PLUM, { seg: 22, rings: 12 }); B.ell([0.27, 0, -0.03], [0.3, 0.215, 0.27], PALE, { seg: 18, rings: 10 });
        const rnd = R1(5); for (let i = 0; i < 7; i++) { const y = (i / 6 - 0.5) * 0.24, len = 0.55 + rnd() * 0.3; wisp(B, [-0.42, y * 0.6, 0.04], [[-0.6, y, -0.02], [-0.78, y * 1.3, -0.12], [-0.42 - len, y * 1.6, -0.24 - rnd() * 0.08]], 0.05, 0.008, PLUM, { seg: 6 }); }
        for (let i = 0; i < 5; i++) { const y = (i / 4 - 0.5) * 0.24; wisp(B, [0.4, y, -0.06], [[0.46, y * 1.1, -0.22], [0.44, y * 1.2, -0.38 - 0.06 * (i % 2)]], 0.035, 0.006, PALE, { seg: 6 }); }
        return B.done(); })();
      out.nseg = Bd().tube([0, 0, 0], [1, 0, 0], 0.085, 0.07, PALE, { seg: 10 }).done();
      out.head = (() => { const B = Bd(); B.ell([0, 0, 0], [0.13, 0.072, 0.082], PALE, { seg: 16, rings: 9 }); B.ell([-0.01, 0, 0.035], [0.12, 0.075, 0.055], PLUM, { seg: 14, rings: 5, th0: 0, th1: PI * 0.42 });
        B.tube([0.08, 0, -0.005], [0.62, 0, -0.045], 0.036, 0.003, BEAK, { seg: 8, cap1: false }); B.tube([0.08, 0, -0.03], [0.5, 0, -0.05], 0.024, 0.004, BEAK, { seg: 7, cap1: false });
        for (const s of [1, -1]) B.sph([0.055, 0.058 * s, 0.018], 0.024, EGO, 8);
        for (const [y, l] of [[0.02, 0.5], [-0.02, 0.42], [0, 0.34]]) wisp(B, [-0.08, y, 0.05], [[-0.2, y * 2, 0.06], [-0.08 - l, y * 3, -0.02 - l * 0.12]], 0.016, 0.004, PLUM, { seg: 5 });
        return B.done(); })();
      out.leg = Bd().tube([0, 0, 0], [1, 0, 0], 0.03, 0.024, LEG, { seg: 7 }).done();
      out.thigh = Bd().tube([0, 0, 0], [1, 0, 0], 0.07, 0.04, PLUM, { seg: 8 }).done();
      out.foot = (() => { const B = Bd(); B.sph([0, 0, 0.0], 0.035, LEG, 8); for (const a of [-0.45, 0, 0.45]) B.tube([0, 0, 0], [0.24 * Math.cos(a), 0.24 * Math.sin(a), -0.01], 0.016, 0.006, LEG, { seg: 5 }); B.tube([0, 0, 0], [-0.13, 0, -0.005], 0.014, 0.006, LEG, { seg: 5 }); return B.done(); })();
      for (const [k, s] of [['F', 0], ['I', 0.16], ['A', 1]]) { out['warm' + k] = heronWing(Bd(), s, 'arm', q).done(); out['wveil' + k] = heronWing(Bd(), s, 'veil', q).done(); }
      return out; }),
    pose(ph, md) { const L = [], aim = md === 'aim' ? 1 : 0, fold = md === 'fold' ? 1 : 0, s1 = Math.sin(ph * TAU), c1 = Math.cos(ph * TAU);
      const bz = fold ? 0.92 : 1.36 + 0.02 * s1 + aim * 0.06, pitch = fold ? 0.12 : aim ? -0.32 : -0.2, Rb = mm(ry(pitch), rx(0.02 * c1)), o = [0.02 * s1, 0, bz];
      L.push(P('body', o, Rb, { wear: 0.4 }));
      /* the neck: an S of eight short tubes */
      const B0 = vadd(o, at3(Rb, [0.36, 0, 0.12])), nk = fold ? [[0.2, 0, 0.1], [-0.06, 0, 0.26], [0.16, 0, 0.36]] : aim ? [[0.3, 0, 0.3], [-0.1, 0, 0.62], [0.3, 0, 1.1]] : [[0.32, 0, 0.26], [-0.14, 0, 0.56], [0.18 + 0.02 * s1, 0, 0.98 + 0.02 * c1]];
      const N0 = B0, N1 = vadd(B0, nk[0]), N2 = vadd(B0, nk[1]), N3 = vadd(B0, nk[2]), NS = 8; let pp = N0;
      for (let i = 1; i <= NS; i++) { const t = i / NS, p = bez3(N0, N1, N2, N3, t), k2 = 1 - 0.28 * t; L.push(seg('nseg', pp, p, { sc: [vlen(vsub(p, pp)), k2, k2], wear: 0.3 })); pp = p; }
      const hd = vnrm(vsub(bez3(N0, N1, N2, N3, 1), bez3(N0, N1, N2, N3, 0.9))), HR = mm(rz(0), ry(aim ? -0.05 : fold ? 0.25 : 0.12 + 0.04 * s1)), hp = vadd(N3, vmul(hd, 0.05));
      L.push(P('head', hp, HR, { wear: 0.5 }));
      /* the legs: the long tarsus below a backward-bending ankle; fold: crouched */
      for (const s of [1, -1]) { const hip = vadd(o, at3(Rb, [0.04, 0.1 * s, -0.22])), fx = (s > 0 ? 0.1 : -0.08) + (fold ? 0.05 : 0) + 0.02 * s1 * s, foot = [fx, 0.16 * s, 0.035], kn = knee(hip, foot, 0.62, 0.66, [-1, 0.1 * s, 0.1]);
        L.push(seg('thigh', hip, vlerp3(hip, kn, 0.45), { sc: [vlen(vsub(kn, hip)) * 0.45, 1, 1], wear: 0.4 }), seg('leg', hip, kn, { sc: [vlen(vsub(kn, hip)), 1, 1], wear: 0.3 }), seg('leg', kn, foot, { sc: [vlen(vsub(foot, kn)), 0.85, 0.85], wear: 0.6 }), P('foot', foot, rz(s * 0.12), { wear: 0.5 })); }
      /* the wings: idle loosely folded, aim raised and spread (the veils hanging), fold tucked along the body */
      const wk = aim ? 'A' : fold ? 'F' : 'I', flap = aim ? 0.06 * s1 : 0.02 * s1;
      for (const s of [1, -1]) { const sh = vadd(o, at3(Rb, [0.14, 0.2 * s, 0.14])), RW = mm(Rb, mm(rx(-s * flap), rz(s * (aim ? 0.0 : 0.04)))), ex = s < 0 ? { sc: [1, -1, 1] } : {};
        L.push(P('warm' + wk, sh, RW, Object.assign({ wear: 0.4 }, ex)), P('wveil' + wk, sh, RW, Object.assign({ glow: 0.4 + aim * 0.6, wear: 0.5, dz: s * 0.4 }, SEE, ex))); }
      const eye = vadd(hp, at3(HR, [0.06, 0.06, 0.02]));
      return { parts: L, halos: [[eye, 0.09, GOLDC, 0.7], [vadd(o, [0, 0, 0.6 + aim * 0.5]), 1.5 + aim * 0.4, RAINC, 0.05 + aim * 0.1]], shadow: [0.9 + aim * 0.4, 0.34, 0.2] }; } };

  /* ---- the memory keeper: a tall layered cloak, a hood with one golden eye, a house-shaped lantern holding a lit street ---- */
  const LW = 0.2, LZ0 = -0.66, LZ1 = -0.2;
  DEF.memkeeper = { ext: 2.2, k: 0.86, nf: 4, faced: true, head: 0.62, modes: ['', 'aim', 'open'], foot: 0.56,
    G: model('memkeeper', q => { const out = {}, Bd = () => GLM.builder(q);
      out.robe = (() => { const B = Bd();
        skirt(B, f => 0.0 + 0.025 * Math.sin(f * 9), 1.55, 0.64, 0.33, KCL, { fold: 0.075, nf: 9, back: 0.1, sy: 0.94, pw: 0.7, trim: 0.07, nu: 48, nv: 14 }, q);
        skirt(B, f => 0.95 + 0.11 * Math.abs(Math.sin(f * 3.5)), 1.78, 0.62, 0.3, KCL, { fold: 0.08, nf: 7, back: 0.08, sy: 0.95, pw: 0.8, trim: 0.12, nu: 42, nv: 8, ph: 1 }, q);
        skirt(B, f => 1.52 + 0.06 * Math.abs(Math.sin(f * 4)), 1.98, 0.46, 0.2, KCL, { fold: 0.05, nf: 8, sy: 0.96, pw: 0.9, trim: 0.18, nu: 36, nv: 6, ph: 2 }, q);
        /* gold tassels from the middle tier's points */
        for (let i = 0; i < 7; i++) { const f = i * PI / 3.5, r = 0.62 * (1 + 0.08 * Math.sin(f * 7 + 0.9 * Math.sin(f * 3 + 1))), p = [r * Math.cos(f) - 0.08 * (0.5 - 0.5 * Math.cos(f)), r * Math.sin(f) * 0.95, 0.95];
          if (Math.cos(f) < -0.3) continue; B.tube(p, vadd(p, [0, 0, -0.16]), 0.008, 0.008, GOLD, { seg: 4 }); B.sph(vadd(p, [0, 0, -0.17]), 0.026, GOLD, 8); B.tube(vadd(p, [0, 0, -0.19]), vadd(p, [0, 0, -0.32]), 0.03, 0.006, GOLD, { seg: 7, cap1: false }); }
        return B.done(); })();
      /* the hood (its opening to the front), the void inside it, one golden eye, a gold finial on its peak */
      out.hood = (() => { const B = Bd(); B.ell([0, 0, 0], [0.26, 0.25, 0.3], KCL, { seg: 24, rings: 12, ph0: 0.82, ph1: TAU - 0.82 });
        B.tube([-0.06, 0, 0.22], [-0.2, 0, 0.5], 0.14, 0.02, KCL, { seg: 12, cap1: false }); B.sph([-0.2, 0, 0.52], 0.035, GOLD, 8); B.tube([-0.2, 0, 0.55], [-0.2, 0, 0.68], 0.02, 0.003, GOLD, { seg: 6, cap1: false });
        B.ell([0.04, 0, -0.01], [0.21, 0.2, 0.25], VOID, { seg: 18, rings: 10 });
        B.ell([0.235, 0, 0.0], [0.026, 0.06, 0.045], EGO, { seg: 12, rings: 8 }); return B.done(); })();
      out.slv = (() => { const B = Bd(); B.tube([0, 0, 0], [1, 0, 0], 0.1, 0.16, KCL, { seg: 12, cap1: 'flat', capM: VOID }); return B.done(); })();
      out.cuff = (() => { const B = Bd(); B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0], [0, 0, 0]); B.tor([0, 0, 0], 0.15, 0.022, GOLD, { seg: 18, rseg: 5 }); B.pop(); return B.done(); })();
      out.hand = (() => { const B = Bd(); B.ell([0, 0, 0], [0.065, 0.05, 0.055], SKIN, { seg: 10, rings: 6 }); for (const z of [-0.028, 0, 0.028]) B.tube([0.03, 0.03, z], [0.08, 0.03, z * 1.2], 0.015, 0.012, SKIN, { seg: 5 }); return B.done(); })();
      /* the lantern (its origin the hanger ring; it hangs down): an iron frame, a pitched roof with a chimney, and inside it a street */
      out.lant = (() => { const B = Bd(); B.box([0, 0, LZ0 - 0.02], [LW + 0.045, LW + 0.045, 0.028], 0.012, IRON); B.box([0, 0, LZ0 - 0.06], [LW - 0.02, LW - 0.02, 0.02], 0.01, IRON);
        for (const sx of [1, -1]) for (const sy of [1, -1]) B.tube([sx * LW, sy * LW, LZ0], [sx * LW, sy * LW, LZ1], 0.018, 0.018, IRON, { seg: 6 });
        B.box([0, 0, LZ1 + 0.012], [LW + 0.03, LW + 0.03, 0.018], 0.008, IRON);
        B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, LZ1 + 0.03]); B.prism([[-(LW + 0.09), 0], [LW + 0.09, 0], [0, 0.2]], -(LW + 0.07), LW + 0.07, IRON, { b: 0.012 }); B.pop();
        B.box([0.09, -0.09, LZ1 + 0.2], [0.028, 0.028, 0.06], 0.006, IRON); B.tube([0, 0, LZ1 + 0.22], [0, 0, -0.03], 0.012, 0.012, IRON, { seg: 5 }); B.torX([0, 0, 0.02], 0.045, 0.012, IRON, { seg: 12, rseg: 4 });
        for (const sy of [1, -1]) { B.sph([0, sy * (LW + 0.07), LZ1 + 0.24], 0.022, GOLD, 8); }
        /* the street: cobbles, four houses (pitched roofs, lit windows), a slim clock tower, a lamp */
        B.box([0, 0, LZ0 + 0.004], [LW - 0.012, LW - 0.012, 0.006], 0, SLATE);
        const HS = [[-0.095, 0.085, 0.06, 0.05, 0.13], [0.065, 0.1, 0.055, 0.05, 0.17], [0.1, -0.06, 0.05, 0.06, 0.11], [-0.06, -0.085, 0.055, 0.05, 0.15]];
        for (const [x, y, w, d, h] of HS) { const zb = LZ0 + 0.01; B.box([x, y, zb + h / 2], [w, d, h / 2], 0.004, WALL);
          B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [x, y, zb + h]); B.prism([[-(w + 0.012), 0], [w + 0.012, 0], [0, 0.065]], -(d + 0.01), d + 0.01, SLATE); B.pop();
          for (const k of [-1, 1]) { B.box([x + w + 0.002, y + k * d * 0.45, zb + h * 0.62], [0.003, 0.012, 0.017], 0, WIN); B.box([x + k * w * 0.45, y + d + 0.002, zb + h * 0.62], [0.012, 0.003, 0.017], 0, WIN); }
          B.box([x + w + 0.002, y, zb + 0.025], [0.003, 0.014, 0.025], 0, WIN); }
        B.box([-0.02, -0.01, LZ0 + 0.17], [0.032, 0.032, 0.16], 0.004, WALL); B.tube([-0.02, -0.01, LZ0 + 0.33], [-0.02, -0.01, LZ0 + 0.43], 0.045, 0.002, SLATE, { seg: 4, cap1: false });
        B.ell([0.014, -0.01, LZ0 + 0.27], [0.004, 0.022, 0.022], WIN, { seg: 10, rings: 5 }); B.ell([-0.02, 0.024, LZ0 + 0.27], [0.022, 0.004, 0.022], WIN, { seg: 10, rings: 5 });
        B.tube([0.12, 0.03, LZ0 + 0.01], [0.12, 0.03, LZ0 + 0.13], 0.006, 0.005, IRON, { seg: 4 }); B.sph([0.12, 0.03, LZ0 + 0.14], 0.016, FLM, 7);
        return B.done(); })();
      /* its glass: three panes (the fourth, at the front, is the door) */
      out.lglass = (() => { const B = Bd(), hz = (LZ1 - LZ0) / 2, zc = (LZ1 + LZ0) / 2; B.box([-LW, 0, zc], [0.004, LW, hz], 0, LGL); B.box([0, LW, zc], [LW, 0.004, hz], 0, LGL); B.box([0, -LW, zc], [LW, 0.004, hz], 0, LGL); return B.done(); })();
      /* the door: hinged at its corner (the origin), the pane reaching -y; its iron frame */
      out.ldoor = (() => { const B = Bd(), hz = (LZ1 - LZ0) / 2; B.box([0, -LW, 0], [0.004, LW - 0.01, hz - 0.01], 0, LGL); return B.done(); })();
      out.ldframe = (() => { const B = Bd(), hz = (LZ1 - LZ0) / 2; B.tube([0, -0.01, -hz], [0, -0.01, hz], 0.01, 0.01, IRON, { seg: 5 }); B.tube([0, -2 * LW + 0.01, -hz], [0, -2 * LW + 0.01, hz], 0.01, 0.01, IRON, { seg: 5 });
        B.tube([0, -0.01, hz - 0.005], [0, -2 * LW + 0.01, hz - 0.005], 0.009, 0.009, IRON, { seg: 5 }); B.tube([0, -0.01, -hz + 0.005], [0, -2 * LW + 0.01, -hz + 0.005], 0.009, 0.009, IRON, { seg: 5 }); B.tube([0, -LW, -hz], [0, -LW, hz], 0.006, 0.006, IRON, { seg: 4 }); B.sph([0.012, -2 * LW + 0.05, 0], 0.014, GOLD, 6); return B.done(); })();
      return out; }),
    pose(ph, md) { const L = [], aim = md === 'aim' ? 1 : 0, op = md === 'open' ? 1 : 0, up = Math.max(aim, op), s1 = Math.sin(ph * TAU), c1 = Math.cos(ph * TAU);
      const sw = 0.03 * s1, Rb = mm(rz(0.03 * c1), ry(0.02 * s1 - up * 0.03)), o = [0, 0, 0];
      L.push(P('robe', o, Rb, { wear: 0.45 }));
      const hc = at3(Rb, [0.02 + up * 0.03, 0, 2.08 + 0.01 * s1]), HR = mm(Rb, mm(ry(0.08 - up * 0.08), rz(0.05 * s1)));
      L.push(P('hood', hc, HR, { wear: 0.5, glow: 1 + up * 0.6 }));
      /* the near arm holds the lantern out (raised for aim and open); the far hand steadies it */
      const hand = up ? [0.58, 0.12, 2.0 + 0.02 * s1] : [0.6 + sw, 0.14, 1.34 + 0.02 * c1], LR = mm(rz(0.12 + 0.05 * s1), rx(0.05 * c1 * (1 - up))), ltop = vadd(hand, [0, 0, -0.05]);
      const lc = vadd(ltop, at3(LR, [0, 0, (LZ0 + LZ1) / 2]));
      { const sh = at3(Rb, [0.05, 0.3, 1.72]), wr = vadd(hand, [-0.09, 0.02, 0.02]), el = knee(sh, wr, 0.42, 0.42, up ? [0.2, 1, -0.6] : [-0.2, 1, -0.7]);
        L.push(seg('slv', sh, el, { sc: [vlen(vsub(el, sh)), 1, 1], wear: 0.3 }), seg('slv', el, wr, { sc: [vlen(vsub(wr, el)), 0.9, 0.9], wear: 0.6 }), P('cuff', wr, frameXZ(vsub(wr, el), [0, 0, 1]), { s: 0.95 }), P('hand', hand, frameXZ([0.3, -0.2, -1], [1, 0, 0]), { wear: 0.4 })); }
      { const sh = at3(Rb, [0.05, -0.3, 1.72]), hf = vadd(lc, at3(LR, [-0.03, -LW - 0.06, -0.12])), wr = vadd(hf, [-0.08, -0.03, -0.02]), el = knee(sh, wr, 0.42, 0.42, [-0.3, -1, -0.6]);
        L.push(seg('slv', sh, el, { sc: [vlen(vsub(el, sh)), 1, 1], wear: 0.3 }), seg('slv', el, wr, { sc: [vlen(vsub(wr, el)), 0.9, 0.9], wear: 0.6 }), P('cuff', wr, frameXZ(vsub(wr, el), [0, 0, 1]), { s: 0.95 }), P('hand', hf, frameXZ([0.4, 1, 0.3], [0, 0, 1]), { wear: 0.4 })); }
      const gl = 0.9 + 0.15 * s1 + aim * 0.8 + op * 2.2;
      L.push(P('lant', ltop, LR, { glow: gl, wear: 0.5 }), P('lglass', ltop, LR, Object.assign({ glow: gl }, SEE)));
      const hinge = vadd(ltop, at3(LR, [LW, LW, (LZ0 + LZ1) / 2])), RD = mm(LR, rz(up ? 1.25 + 0.08 * s1 : 0));
      L.push(P('ldframe', hinge, RD, { wear: 0.4 }), P('ldoor', hinge, RD, Object.assign({ glow: gl }, SEE)));
      const eye = vadd(hc, at3(HR, [0.25, 0, 0.0]));
      return { parts: L, halos: [[eye, 0.12, GOLDC, 0.85], [eye, 0.05, AMBH, 0.7], [lc, 0.55 + aim * 0.35 + op * 0.9, AMBER, 0.35 + aim * 0.25 + op * 0.5], [lc, 0.22 + op * 0.2, AMBH, 0.4 + op * 0.45]], shadow: [0.95, 0.38, 0.28] }; } };
  const TYPES = Object.keys(DEF);

  /* ======================= baking a sprite frame ======================= */
  let CUR_BIO = null, ACT = null, ACTT = -1e9;
  const gameBio = () => { try { const D = typeof arc !== 'undefined' && arc && arc.game && arc.game._dbg; return D && D.F ? D.F.biome : null; } catch (e) { return null; } };
  function bio() { return CUR_BIO || gameBio() || 'r13sad'; }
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
    try { const Ps = D.pose(ph, D.modes.indexOf(md) >= 0 ? md : ''), head = D.faced ? (left ? Math.PI - (D.head || 0.4) : (D.head || 0.4)) : (D.head || 0), rk = r * (D.k || 1), V = { k: rk, Rh: rz(head), X0: 0, Y0: D.foot * r }, sh = Ps.shadow;
      if (sh) blob(c, 0, V.Y0, sh[0] * rk * 1.05, sh[1] * rk * 1.05, sh[2]);
      ok = glPass(c, V, Ps.parts, { light: 'r13sad', t: ph * 10, res: lowFx() ? 0.8 : 1, outline: 1.1 }, D.G);
      if (ok) { halos(c, V, Ps.halos); const half = c.canvas ? c.canvas.width / 2 : 0, b = D.G.box; if (half && b) { const ov = Math.max(-b[0], b[2], -b[1], b[3]) / half; if (ov > (ST.over[type] || 0)) ST.over[type] = +ov.toFixed(2); } }
    } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('R13_SAD_BROOD bake ' + type, e); ok = false; }
    const dt = nowMs() - t0; BW.n++; BW.ms += dt; ST.ms += dt; if (ok) { ST.baked++; if (playing()) ST.lazy++; }
    return ok;
  }
  /* the painters wrapped; the sprites' room (EXT) the models' own while the GPU is used (the 2D art's otherwise) */
  if (typeof DunArt === 'undefined' || typeof MON === 'undefined') return null;
  const { MP, EXT, NF } = DunArt, ORIG = {};
  for (const t of TYPES) { const p0 = MP[t]; if (typeof p0 !== 'function') continue; const e0 = EXT[t] || 1.6; ORIG[t] = { p0, e0 };
    MP[t] = function (c, r, ph, o) { if (bake(c, t, r, ph, o)) return; const md = (o && o.mode) || '';
      if (md.charCodeAt(md.length - 1) === 60) { c.save(); c.scale(-1, 1); p0(c, r, ph, Object.assign({}, o, { mode: md.slice(0, -1) })); c.restore(); return; }
      return p0(c, r, ph, o); };
    try { Object.defineProperty(EXT, t, { get: () => (active() ? DEF[t].ext : ORIG[t].e0), set: v => { ORIG[t].e0 = v; }, configurable: true, enumerable: true }); } catch (e) { /* (kept as it was) */ }
    if (DEF[t].nf && NF[t] !== DEF[t].nf) NF[t] = DEF[t].nf; }
  /* (20b's drawMon asks DunArt.FACED whether a type has its own left-facing frames. Taken over here, every other type's answer kept;
     marked with the Fear brood's flag too, so its own ensureFaced (on every Rift 13 preload) finds a wrapper in place and does not
     stack another round this one) */
  function ensureFaced() { const f0 = DunArt.FACED; if (f0 && f0.__r13s) return; const f = t => { const D = DEF[t]; if (D) return !!(D.faced && active()); return !!(f0 && f0(t)); }; f.__r13s = 1; f.__r13 = 1; DunArt.FACED = f; }
  ensureFaced();

  /* ======================= warming on the loading screen, and letting go ======================= */
  const KEEP = new Set(TYPES);
  function preload(Pp) {
    try { CUR_BIO = Pp && Pp.F && Pp.F.biome || null; ACTT = -1e9; } catch (e) { CUR_BIO = null; }
    ensureFaced(); if (!active()) return [];
    const want = new Map(), add = (t, rpx, col) => { if (!DEF[t] || !(rpx > 0) || !MON[t]) return; const key = t + '|' + Math.max(4, Math.round(rpx)) + '|' + (col || MON[t].color); if (!want.has(key)) want.set(key, [t, rpx, col || MON[t].color]); };
    for (const m of (Pp.mons || []).concat(Pp.reserve || [])) if (m && !m.dead && !m.boss && !m.fiend && DEF[m.type]) add(m.type, m.r * Pp.T * Pp.k, m.color);
    const jobs = [];
    jobs.push(() => { for (const t of new Set([...want.values()].map(w => w[0]))) DEF[t].G.on(); });
    for (const [t, rpx, col] of want.values()) { const D = DEF[t], nf = D.nf || 4; for (const md of D.modes) for (const lf of D.faced ? [false, true] : [false]) jobs.push(() => { for (let f = 0; f < nf; f++) DunArt.monSprite(t, rpx, (f + 0.5) / nf, col, lf ? md + '<' : md, false); }); }
    return jobs;
  }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13sb) { Rf.__r13sb = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ } }
  hookRift();
  function mem() { const MC = DunArt.monCache, by = {}; let px = 0, n = 0; if (MC) for (const [k, s] of MC) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t) || !s || !s.cv) continue; const p = s.cv.width * s.cv.height; px += p; n++; by[t] = (by[t] || 0) + p; }
    const MB = {}; for (const t in by) MB[t] = +(by[t] * 4 / 1048576).toFixed(2); return { n, px, MB: +(px * 4 / 1048576).toFixed(2), by: MB }; }
  let REL_N = 0;
  function release() { const MC = DunArt.monCache; if (MC) for (const k of [...MC.keys()]) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t)) continue; const s = MC.get(k); MC.delete(k); if (s && s.cv && s.cv.width > 1) { s.cv.width = 1; s.cv.height = 1; } }
    for (const G of MODELS) if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]);
    PROV.length = 0; if (PRAF && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(PRAF); PRAF = 0; CUR_BIO = null; ACT = null; ACTT = -1e9; REL_N++; }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__r13sRel) { const c0 = GD.create; GD.__r13sRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  return { DEF, TYPES, LIGHT, bake, preload, release, mem, active, hookRift, get stats() { return Object.assign({ prov: PROV.length, models: MODELS.map(G => ({ name: G.name, tris: G.tris, meshMs: +G.meshMs.toFixed(1), passMs: +G.ms.toFixed(2), n: G.n })), released: REL_N, bio: bio() }, ST); }, get bio() { return bio(); }, set bio(v) { CUR_BIO = v; ACTT = -1e9; } };
})();
if (typeof window !== 'undefined') window.R13_SAD_BROOD = R13_SAD_BROOD;

/* ---------- (R13 IM) Sadness's brood seen through every attack: glass fractures and rippling water (R13_FX, 20zzm0b) ----------
     Rainling      aim: a sphere of rain gathers above the marked circle, drops starting to fall; in the last 0.3 s it falls onto it.
                   strike: ripples run out to the circle's edge (the hitbox), a splash of drops, a wet patch that ripples and dries.
     Ferryman      aim: ripples bloom one after another along the marked lane. row: the lane lit behind the boat as it glides, a wake of
                   ripples and spray. drift: a last ring of ripples.
     Veiled Heron  aim: glass glints drawn into its spread wings. strike: a burst of glass at its breast as the fan of rain leaves; the
                   drops fly as before and break into glass where they land (R13_FX's shots).
     Memory Keeper open: the lantern flares; its ring's front crosses the floor exactly where it hurts (the band it tests, S.R), a crest of
                   glass splinters riding it and water rippling behind; the safe pocket by the keeper stays clear. */
(() => {
  if (typeof R13_FX === 'undefined' || !R13_FX) return;
  const TAU = Math.PI * 2, PI = Math.PI, RU = (typeof R13_SAD !== 'undefined' && R13_SAD && R13_SAD.RULE) || {};
  const R = { rain: Object.assign({ wind: 0.95 }, RU.rain), ferry: Object.assign({ wind: 1.0, speed: 7.5 }, RU.ferry), heron: Object.assign({ wind: 0.85 }, RU.heron), keeper: Object.assign({ wind: 1.0, R: 5.6, safe: 1.4, band: 0.55, speed: 4.2 }, RU.keeper) };
  const FALL = 0.3;

  R13_FX.brood('rainling', {
    air(c, G, m, S, W) { if (!W) return; const wd = R.rain.wind, u = S.t / wd; if (u >= 1) return; const T = G.T, up = G.upOf(G.surf(W.x, W.y)), f = (S.t - (wd - FALL)) / FALL;
      const h = f > 0 ? 2.6 * (1 - f * f) : 2.6, p = G.at(W.x, W.y, h), s = T * W.r * 0.55 * (0.35 + 0.65 * G.sm(u / 0.7));
      // the gathering sphere of rain (glassy: a rim, a highlight), drops already loosening below it
      c.save(); c.globalAlpha = 0.85; const gr = c.createRadialGradient(p[0] - s * 0.3, p[1] - s * 0.3, s * 0.1, p[0], p[1], s); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(0.4, 'rgba(159,208,255,.45)'); gr.addColorStop(1, 'rgba(60,90,160,.25)'); c.fillStyle = gr; c.beginPath(); c.arc(p[0], p[1], s, 0, TAU); c.fill(); c.strokeStyle = 'rgba(230,245,255,.8)'; c.lineWidth = 1; c.stroke(); c.restore();
      const im = G.drop('#9FD0FF'); if (im) { const n = 6; c.save(); for (let i = 0; i < n; i++) { const ph = (u * 3 + i / n) % 1, a = i * 2.4, rr = W.r * 0.7 * ((i * 0.37) % 1), q = G.at(W.x + Math.cos(a) * rr, W.y + Math.sin(a) * rr, h * (1 - ph)); c.globalAlpha = 0.7 * Math.sin(ph * PI); c.drawImage(im, q[0] - T * 0.04, q[1] - T * 0.07, T * 0.08, T * 0.14); } c.restore(); } },
    strike(F, m, S, W) { if (!W) return; const fl = F.FLAV(); F.wave(W.x, W.y, 0.1, W.r, 0.26, fl.water, 'ripple', { w: 0.24 }); F.wave(W.x, W.y, 0.1, W.r * 0.75, 0.4, fl.ring, 'ripple', { w: 0.16 }); F.mark('disc', { x: W.x, y: W.y, r: W.r }, fl.water, 0.32);
      F.debris(W.x, W.y, 14, { kind: F.K.DROP, col: fl.water, v: 2.4, vz: 4.4, r: W.r * 0.3, size: 0.11 }); F.hazard('wet', W.x, W.y, W.r, 2.2); },
  });

  R13_FX.brood('ferryman', { motion: 'row',
    ground(c, G, m, S, W) { if (!W || S.t >= R.ferry.wind) return; const X = G.X, T = G.T, u = S.t / R.ferry.wind, n = Math.max(2, Math.round(W.len / 1.2)); c.strokeStyle = 'rgba(200,225,255,.75)'; c.lineWidth = Math.max(1, T * 0.03);
      for (let i = 0; i < n; i++) { const k = i / n, ph = u * 1.6 - k; if (ph <= 0 || ph > 1) continue; const px = W.x + Math.cos(W.a) * W.len * (k + 0.5 / n), py = W.y + Math.sin(W.a) * W.len * (k + 0.5 / n); c.globalAlpha = 0.7 * (1 - ph); c.beginPath(); c.arc(X.sx(px), X.sy(py), T * W.w * 0.5 * (0.3 + 0.7 * ph), 0, TAU); c.stroke(); } },
    launch(F, m, S, W) { const fl = F.FLAV(); F.debris(m.x, m.y, 6, { kind: F.K.DROP, col: fl.water, v: 1.8, vz: 3, size: 0.1 }); if (!W) return; const t0 = F.now(), dur = W.len / R.ferry.speed, grow = () => (F.now() - t0) / dur;
      F.mark('line', { x: W.x, y: W.y, a: W.a, len: W.len, w: W.w, grow }, fl.water, dur + 0.45); },
    tick(F, m, S, W, A) { const fl = F.FLAV(), t = F.now(); const ld = F.load(); if (!A.wk || t - A.wk > 0.16 / Math.max(0.2, ld)) { A.wk = t; F.wave(m.x, m.y, 0.15, 0.6, 0.4, fl.ring, 'ripple', { w: 0.08, deco: true, n: 1, tail: 0.1 }); }
      if (W && F.rnd() < 0.6 * ld) for (const sd of [-1, 1]) { const a = W.a + PI + sd * 1.1; F.emit(F.K.DROP, m.x, m.y, 0.15, Math.cos(a) * 2, Math.sin(a) * 2, 1.8, 12, 0.5, 0.09, fl.water, { drag: 2 }); } },
    land(F, m) { const fl = F.FLAV(); F.wave(m.x, m.y, 0.3, 1.2, 0.5, fl.ring, 'ripple', { w: 0.12, deco: true }); },
  });

  R13_FX.brood('veilheron', {
    air(c, G, m, S, W) { if (S.t >= R.heron.wind) return; const u = S.t / R.heron.wind, p = G.at(m.x, m.y, m.r * 0.8 + (m.z || 0)), T = G.T, im = G.glow('#FFFFFF'); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) { const ph = (u * 2 + i / 8) % 1, a = (W ? W.a : 0) + PI + (i / 7 - 0.5) * 3, d = (1 - ph) * T * 1.6; G.blit(c, im, p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d * 0.8, T * 0.12, 0.9 * Math.sin(ph * PI)); }
      G.blit(c, G.glow('#BFE6FF'), p[0], p[1], T * (0.4 + 0.6 * u), 0.3 + 0.4 * u); },
    strike(F, m, S, W) { const fl = F.FLAV(), a = W ? W.a : 0, x = m.x + Math.cos(a) * m.r * 0.6, y = m.y + Math.sin(a) * m.r * 0.6; F.flash(x, y, 0.8, fl.glow, 0.25, m.r * 0.8);
      for (let i = 0; i < F.share(8); i++) { const aa = a + (F.rnd() - 0.5) * 1.8, v = 2 + F.rnd() * 3; F.emit(F.K.GLASS, x, y, m.r * 0.8, Math.cos(aa) * v, Math.sin(aa) * v, 1 + F.rnd() * 2, 12, 0.7, 0.12, fl.glass, { drag: 2 }); } },
  });

  R13_FX.brood('memkeeper', { motion: 'open',
    air(c, G, m, S) { if (S.t >= R.keeper.wind) return; const u = S.t / R.keeper.wind, p = G.at(m.x + 0.3 * (m.face || 1), m.y, m.r * 0.9), T = G.T; c.globalCompositeOperation = 'lighter'; G.blit(c, G.glow('#FFB648'), p[0], p[1], T * (0.6 + 0.9 * u), 0.3 + 0.5 * u);
      const im = G.glow('#FFFFFF'); for (let i = 0; i < 5; i++) { const a = S.t * 3 + i / 5 * TAU, d = T * (0.6 - 0.3 * u); G.blit(c, im, p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d * 0.7, T * 0.1, 0.8); } },
    ground(c, G, m, S) { const Rr = S.R; if (!(Rr > 0) || S.t < R.keeper.wind) return; const X = G.X, T = G.T, Xs = X.sx(S.x), Ys = X.sy(S.y), rr = Rr * T, k = 1 - Rr / R.keeper.R;
      // water rippling behind the front, a crest of glass on it (exactly the band it tests: |d - R| < band)
      c.save(); c.strokeStyle = 'rgba(200,225,255,.5)'; c.lineWidth = 1; for (let i = 1; i <= 2; i++) { const r2 = rr - i * T * 0.45; if (r2 > R.keeper.safe * T) { c.globalAlpha = 0.6 * k / i; c.beginPath(); c.arc(Xs, Ys, r2, 0, TAU); c.stroke(); } }
      c.globalAlpha = 0.9 * (0.4 + 0.6 * k); c.strokeStyle = '#FFFFFF'; c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); const n = 28; for (let i = 0; i < n; i++) { const a = i / n * TAU + S.x, l = T * R.keeper.band * (0.5 + 0.5 * ((i * 7) % 3) / 2); c.moveTo(Xs + Math.cos(a) * (rr - l * 0.5), Ys + Math.sin(a) * (rr - l * 0.5)); c.lineTo(Xs + Math.cos(a + 0.04) * (rr + l * 0.5), Ys + Math.sin(a + 0.04) * (rr + l * 0.5)); } c.stroke();
      c.globalCompositeOperation = 'lighter'; const im = G.glow('#FFFFFF'); if (im) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + S.t * 0.7, s = T * 0.16 * (0.6 + 0.4 * Math.sin(S.t * 20 + i)); c.globalAlpha = 0.8 * k; c.drawImage(im, Xs + Math.cos(a) * rr - s / 2, Ys + Math.sin(a) * rr - s / 2, s, s); } c.restore(); },
    launch(F, m, S) { const fl = F.FLAV(); F.flash(S.x, S.y, R.keeper.safe * 0.8, fl.amber, 0.3, 0.9); F.mark('disc', { x: S.x, y: S.y, r: R.keeper.safe }, fl.amber, 0.5); },
    tick(F, m, S, W, A) { const fl = F.FLAV(), t = F.now(); if (S.R > R.keeper.safe && (!A.gl || t - A.gl > 0.05 / Math.max(0.2, F.load()))) { A.gl = t; const a = F.rnd() * TAU; F.emit(F.K.GLASS, S.x + Math.cos(a) * S.R, S.y + Math.sin(a) * S.R, 0.05, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 2 + F.rnd() * 2, 12, 0.6, 0.11, fl.glass, { drag: 2 }); } },
    end(F, m, S) { const fl = F.FLAV(); if (S.R > 0) F.wave(S.x, S.y, Math.max(0.2, S.R - 0.2), S.R + 0.3, 0.3, fl.ring, 'glass', { w: 0.12 }); },
  });
})();
