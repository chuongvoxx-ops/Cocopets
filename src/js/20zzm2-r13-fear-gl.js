/* ---------- (v572 RF) R13_FEAR_BROOD: Rift 13's Fear brood in three dimensions, baked once so a crowd of 200 stays light ----------
   The user (2026-12-17): "The normal monsters must still be light to draw and not heavy at all. Each dungeons will have different
   monsters. I want high quality graphics and beautiful shading, textures and lighting. All assets build on gpu."
   THE FEAR BROOD (from the user's concept sheet):
     The latchling: a flat armoured mouth. A domed upper shell of dark basalt plates with molten red seams, hinged at the back over a
     lower jaw of the same stone; crimson gums, two rows of long ivory teeth, a dark throat, six short hooked black legs, two ember
     eyes. 'aim' (the double click) the shell snaps open and shut; 'leap' clamped shut and pitched forward; 'land' squashed, half open.
     The gale hound: a starved violet wolf on long hooked legs, a bare ivory ribcage round a glowing crimson heart sac, a long open
     muzzle full of teeth, swept ears, a red eye, and a pale lilac mane and tail streaming behind it. 'aim' the ribs swell, the sac
     blazes, the head drops and the jaws open (its gust).
     The bell widow: a black and gold spider on eight very long thin legs (gold joints, needle tips reaching the ground), hanging on a
     thread; under it a tarnished bronze bell with a ring of teeth round its mouth and a brass clapper. 'aim' the bell swings and
     glows red inside; 'drop' the bell lowered to the floor.
     The hollow choir: a lumpy crimson body full of pores on four clawed legs, two trumpet throats: one low and forward, one high on a
     curved neck. Each mouth a ring of teeth round a ridged red throat. 'aim' the low mouth draws in (shrinks, dark) while the high one
     flares and glows (its cone).
   Materials RF-FEAR-MAT 1800..1803 (20k5uz): wet crimson flesh, violet hide, ridged gums, the heart sac; ivory teeth and ribs, claws
   (bone into dark horn: the builder's aux carries root 1 .. tip 0), basalt with molten seams, black chitin, tarnished bronze, brass;
   the eye, the mane's wisps, the throat. Lit by the cliff town's dusk lanterns (a warm key) with the breath's red-violet rim.
   As every brood since Rift 04's (20r5 DUNE_BROOD is the pattern): GLM models never drawn live. Each frame the game needs is rendered
   ONCE into the monster sprite cache the 2D art already uses (DunArt.monSprite), so a crowd costs one drawImage a monster a frame.
   Frames are warmed on the loading screen (Rf.preload: every type, size, mode and facing the stage shows); anything first seen in play
   within a budget (two pictures or 4 ms in any 14 ms), the rest painted in 2D for a moment and rendered again later. Pictures and the
   meshes' GPU buffers are let go when a stage closes. Only in the Fear dungeon (biome r13fear).
   Without WebGL, on a software rasteriser (unless window.__R13_GL = 1, tests), with window.__R13_GL = 0 or after three failures in
   20 s, the 2D art (20zzm) is drawn exactly as before. */
const R13_FEAR_BROOD = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195], nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const M3 = (x, y, z) => ({ x, y, z }), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, rotY = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }, rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const I3 = () => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
  const LANDS = { r13fear: 1 };
  /* the light (world: x east, y south toward the viewer, z up): the cliff town's lanterns (a warm key from the upper left) and the
     breath's red-violet rim from behind */
  const LIGHT = { r13fear: { lk: vnrm([-0.5, 0.42, 0.78]), ls: vnrm([0.3, 0.22, 0.93]), lr: vnrm([0.55, -0.78, 0.32]), key: [1.5, 1.27, 1.1], rim: [1.3, 0.42, 0.74] } };
  const OUTC = [0.07, 0.03, 0.06], UPW = [0, 0, 1], GLCAP = 1400, GLI = [], GLJ = [];
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__R13_GL') !== 1) return false; } catch (e) { return false; } return true; }
  const MODELS = [];
  function model(name, build) {
    const G = { name, MESH: null, PB: {}, ms: 0, n: 0, meshMs: 0,
      on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('R13_FEAR_BROOD ' + name + ': meshes', e); return false; } } return true; },
      bounds(part) { let b = G.PB[part]; if (b) return b; const M = G.MESH && G.MESH[part]; if (!M) return [[-1, -1, -1], [1, 1, 1]]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos;
        for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; }
        return (G.PB[part] = [[x0, y0, z0], [x1, y1, z1]]); },
      get tris() { return G.MESH ? Object.values(G.MESH).reduce((a, m) => a + (m ? m.ntri : 0), 0) : 0; } };
    MODELS.push(G); return G; }
  /* one GPU pass: parts { part, R, o, s, sc, al, glow, glow2, kind, fx, wear, outline } in model units; the view V { k, Rh, X0, Y0 } */
  function glPass(c, V, list, o, G) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW, LT = LIGHT[o.light] || LIGHT.r13fear;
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
  function blob(c, x, y, rx2, ry2, a) { if (!BLOB) { BLOB = document.createElement('canvas'); BLOB.width = BLOB.height = 64; const g = BLOB.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(6,2,8,1)'); gr.addColorStop(0.5, 'rgba(6,2,8,.6)'); gr.addColorStop(1, 'rgba(6,2,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    c.save(); c.globalAlpha = a; c.drawImage(BLOB, x - rx2, y - ry2, rx2 * 2, ry2 * 2); c.restore(); }
  /* two-bone reach: the joint between a and f for bones l1, l2, bent toward `bend` */
  function knee(a, f, l1, l2, bend) { const d = vsub(f, a), D = Math.max(1e-4, Math.min(l1 + l2 - 1e-3, vlen(d))), u = vnrm(d), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    let b = vsub(bend, vmul(u, vdot(bend, u))); if (vlen(b) < 1e-5) b = [0, 0, 1]; b = vnrm(b); return vadd(a, vadd(vmul(u, x), vmul(b, h))); }
  const RED = '#FF3A4E', REDH = '#FFB0A0', EMB = '#FF7A3A', LIL = '#C9A8FF';
  /* materials (RF-FEAR-MAT, 20k5uz) */
  const FLESH = 1800, HIDE = 1800.1, GUMS = 1800.2, SAC = 1800.3, BONE = 1801, CLAW = 1801.1, SINEW = 1801.2, SHELL = 1802, CHIT = 1802.1, BRONZE = 1802.2, BRASS = 1802.3, EYE = 1803, WISP = 1803.1, THROAT = 1803.2;
  /* a hooked claw along +x: a curve of tapering tubes, root 1 .. tip 0 in the builder's aux (the claw's dark horn tip) */
  function clawInto(B, a, dir, len, r, hook, m) { const n = 5; let p = a; const d0 = vnrm(dir), side = vnrm(vcross(d0, [0, 0, 1])), dn = vnrm(vcross(side, d0));
    for (let i = 0; i < n; i++) { const t = (i + 1) / n, ang = hook * t * t, d = vnrm(vadd(vmul(d0, Math.cos(ang)), vmul(dn, -Math.sin(ang)))), q = vadd(p, vmul(d, len / n));
      if (B.aux) B.aux(1 - i / n); B.tube(p, q, r * (1 - i / n) + 0.004, r * (1 - t) + 0.002, m == null ? CLAW : m, { seg: 6 }); p = q; }
    if (B.aux) B.aux(1); return p; }
  /* a wisp: a tapering curve of tubes (mane, tail, thread) */
  function wisp(B, a, pts, r0, m) { let p = a; const n = pts.length; for (let i = 0; i < n; i++) { const q = pts[i], t0 = i / n, t1 = (i + 1) / n; B.tube(p, q, r0 * (1 - t0 * 0.85), r0 * (1 - t1 * 0.85), m, { seg: 5 }); p = q; } }
  const upLathe = (B, prof, m, o) => { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe(prof, m, o); B.pop(); return B; };
  const R1 = s => { let x = (s * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

  /* ======================= the models ======================= */
  const DEF = {};
  /* ---- the latchling: a flat armoured mouth hinged at the back ---- */
  const LA = { cx: 1.02, rx: 1.08, ry: 0.94, h: 0.33, jh: 0.26 };
  DEF.latchling = { ext: 2.0, k: 0.9, nf: 4, faced: true, head: 0.5, modes: ['', 'aim', 'leap', 'land'], foot: 0.5,
    G: model('latchling', q => { const out = {}, Bd = () => GLM.builder(q), { cx, rx: RX, ry: RY, h } = LA;
      /* the upper shell (its hinge at the origin): a basalt dome, plate ridges, a gum band under the rim, a fringe of long teeth */
      out.upper = (() => { const B = Bd(); B.ell([cx, 0, 0], [RX, RY, h], SHELL, { seg: 30, rings: 12, th0: 0, th1: PI * 0.5 });
        for (const [rho, rr] of [[0.32, 0.045], [0.56, 0.05], [0.78, 0.05], [0.94, 0.045]]) { B.push([1, 0, 0], [0, RY / RX, 0], [0, 0, 1], [cx, 0, h * Math.sqrt(Math.max(0, 1 - rho * rho)) - 0.012]); B.tor([0, 0, 0], rho * RX, rr, SHELL, { seg: 30, rseg: 5 }); B.pop(); }
        B.tube([cx - 0.85, 0, 0.18], [cx + 0.55, 0, h + 0.005], 0.06, 0.05, SHELL, { seg: 6 });
        B.ell([cx, 0, -0.01], [RX * 0.93, RY * 0.92, 0.1], GUMS, { seg: 24, rings: 4, th0: PI * 0.5, th1: PI });
        B.push([1, 0, 0], [0, RY / RX, 0], [0, 0, 1], [cx, 0, -0.02]); B.tor([0, 0, 0], RX * 0.93, 0.075, GUMS, { seg: 30, rseg: 6 }); B.pop();
        const NT = 19; for (let i = 0; i < NT; i++) { const f = -2.15 + 4.3 * i / (NT - 1), big = i % 2 ? 0.7 : 1, b = [cx + RX * 0.9 * Math.cos(f), RY * 0.88 * Math.sin(f), -0.04], tip = vadd(b, [-0.09 * Math.cos(f), -0.09 * Math.sin(f), -0.4 * big]); B.spike(b, tip, 0.075 * big, BONE, { seg: 6 }); }
        for (const s of [1, -1]) B.sph([cx + 0.62, 0.3 * s, h * 0.64], 0.07, EYE, 10);
        return B.done(); })();
      /* the lower jaw: the same stone underneath, a gum band, the teeth pointing up, the throat and a tongue */
      out.lower = (() => { const B = Bd(); B.ell([cx, 0, 0], [RX * 0.98, RY * 0.97, LA.jh], SHELL, { seg: 28, rings: 8, th0: PI * 0.5, th1: PI });
        B.push([1, 0, 0], [0, RY / RX, 0], [0, 0, 1], [cx, 0, 0.0]); B.tor([0, 0, 0], RX * 0.9, 0.08, GUMS, { seg: 30, rseg: 6 }); B.pop();
        B.ell([cx, 0, -0.06], [RX * 0.84, RY * 0.8, 0.1], THROAT, { seg: 22, rings: 5, th0: 0, th1: PI * 0.5 });
        B.ell([cx + 0.18, 0, -0.01], [0.48, 0.26, 0.07], FLESH, { seg: 14, rings: 6 });
        const NT = 17; for (let i = 0; i < NT; i++) { const f = -2.05 + 4.1 * i / (NT - 1), big = i % 2 ? 1 : 0.7, b = [cx + RX * 0.86 * Math.cos(f), RY * 0.84 * Math.sin(f), 0.03], tip = vadd(b, [-0.08 * Math.cos(f), -0.08 * Math.sin(f), 0.34 * big]); B.spike(b, tip, 0.07 * big, BONE, { seg: 6 }); }
        return B.done(); })();
      out.lseg = Bd().tube([0, 0, 0], [1, 0, 0], 0.07, 0.05, CHIT, { seg: 7 }).done();
      out.foot = (() => { const B = Bd(); B.sph([0, 0, 0], 0.07, CHIT, 8); clawInto(B, [0, 0, 0], [1, 0, -0.2], 0.26, 0.05, 1.3); return B.done(); })();
      return out; }),
    pose(ph, md) { const L = [], walk = md === '' ? 1 : 0, clk = md === 'aim' ? Math.abs(Math.sin(ph * TAU * 2)) : 0;
      const open = md === 'aim' ? 0.18 + 0.5 * clk : md === 'leap' ? 0.03 : md === 'land' ? 0.34 : 0.2 + 0.05 * Math.sin(ph * TAU);
      const bz = md === 'leap' ? 0.62 : md === 'land' ? 0.24 : md === 'aim' ? 0.4 : 0.32 + 0.025 * Math.abs(Math.sin(ph * TAU * 2)), Rb = md === 'leap' ? ry(0.28) : md === 'land' ? ry(-0.06) : I3();
      const hinge = vadd([0, 0, bz], at3(Rb, [-LA.cx, 0, 0.12])), glow = md === 'aim' ? 0.7 + clk : md === 'leap' ? 1.3 : 0.35;
      L.push(P('lower', hinge, mm(Rb, ry(0.04)), { wear: 0.3, glow: glow * 0.6 }), P('upper', hinge, mm(Rb, ry(-open)), { wear: 0.6, glow }));
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const ax = -0.6 + i * 0.6, ph2 = ph * TAU * 2 + i * 2.1 + (s > 0 ? 0 : PI), lift = walk ? Math.max(0, Math.sin(ph2)) * 0.1 : 0, sw = walk ? Math.cos(ph2) * 0.12 : 0;
        const hip = vadd([0, 0, bz], at3(Rb, [ax, 0.7 * s, -0.04])), trail = md === 'leap' ? -0.4 : 0, foot = [ax * 1.25 + 0.05 + sw + trail, (1.02 + (i === 1 ? 0.06 : 0)) * s, md === 'leap' ? 0.25 : lift], kn = knee(hip, foot, 0.36, 0.38, [0, s * 0.3, 1]);
        L.push(seg('lseg', hip, kn, { wear: 0.3 }), seg('lseg', kn, foot, { wear: 0.6, sc: [vlen(vsub(foot, kn)), 0.8, 0.8] }), P('foot', foot, rz(s * 0.9 + (i - 1) * 0.3), { wear: 0.5 })); }
      const eyeP = s => vadd(hinge, at3(mm(Rb, ry(-open)), [LA.cx + 0.62, 0.3 * s, LA.h * 0.64 + 0.04]));
      const H = [[eyeP(1), 0.2, EMB, 0.55], [eyeP(-1), 0.2, EMB, 0.55], [vadd([0.25, 0, bz], [0, 0, 0.05]), 0.75, RED, 0.12 + open * 0.55]];
      return { parts: L, halos: H, shadow: [1.25, 0.46, 0.34] }; } };

  /* ---- the gale hound: a starved violet wolf, ribcage, heart sac, a streaming lilac mane ---- */
  DEF.galehound = { ext: 3.0, k: 0.95, nf: 6, faced: true, head: 0.42, modes: ['', 'aim'], foot: 0.78,
    G: model('galehound', q => { const out = {}, Bd = () => GLM.builder(q), rnd = R1(77);
      out.torso = (() => { const B = Bd(); B.ell([-0.78, 0, 0], [0.42, 0.3, 0.3], HIDE, { seg: 18, rings: 10 }); B.ell([0.48, 0, 0.06], [0.38, 0.33, 0.38], HIDE, { seg: 18, rings: 10 });
        B.tube([-0.8, 0, 0.22], [0.5, 0, 0.36], 0.1, 0.12, HIDE, { seg: 10 }); for (let i = 0; i < 9; i++) { const x = -0.75 + i * 0.16; B.sph([x, 0, 0.3 + i * 0.012 + 0.04], 0.055, SINEW, 7); }
        B.tube([-0.78, 0, -0.1], [0.42, 0, -0.18], 0.1, 0.12, HIDE, { seg: 8 }); return B.done(); })();
      out.sac = Bd().ell([0, 0, 0], [0.52, 0.27, 0.3], SAC, { seg: 22, rings: 12 }).done();
      out.ribs = (() => { const B = Bd(); for (let i = 0; i < 7; i++) { const x = -0.5 + i * 0.155, R = 0.34 + 0.07 * Math.sin((i + 0.5) / 7 * PI); B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [x, 0, 0.0]); B.tor([0, 0, 0], R, 0.028, BONE, { seg: 18, rseg: 5, ph0: -0.3, ph1: PI + 0.3 }); B.pop(); }
        B.tube([-0.5, 0, 0.36], [0.5, 0, 0.4], 0.045, 0.045, BONE, { seg: 6 }); return B.done(); })();
      out.neck = Bd().tube([0, 0, 0], [1, 0, 0], 0.17, 0.12, HIDE, { seg: 10 }).done();
      out.skull = (() => { const B = Bd(); B.ell([0.06, 0, 0.04], [0.26, 0.19, 0.18], HIDE, { seg: 16, rings: 9 }); B.tube([0.12, 0, 0.04], [0.66, 0, -0.02], 0.15, 0.06, HIDE, { seg: 10 });
        B.ell([0.3, 0, 0.13], [0.24, 0.11, 0.06], SINEW, { seg: 10, rings: 5 });
        for (const s of [1, -1]) { B.spike([-0.02, 0.12 * s, 0.14], [-0.2, 0.2 * s, 0.56], 0.07, HIDE, { seg: 5 }); B.sph([0.2, 0.13 * s, 0.1], 0.042, EYE, 8); }
        for (let i = 0; i < 6; i++) for (const s of [1, -1]) { const x = 0.22 + i * 0.075, b = [x, 0.07 * s * (1 - i * 0.08), -0.04 - i * 0.004]; B.spike(b, vadd(b, [0.01, 0, -0.12 + i * 0.012]), 0.022, BONE, { seg: 5 }); }
        B.spike([0.6, 0.03, -0.05], [0.64, 0.03, -0.2], 0.025, BONE, { seg: 5 }); B.spike([0.6, -0.03, -0.05], [0.64, -0.03, -0.2], 0.025, BONE, { seg: 5 }); return B.done(); })();
      out.jaw = (() => { const B = Bd(); B.tube([0, 0, 0], [0.5, 0, -0.03], 0.08, 0.04, HIDE, { seg: 8 }); B.ell([0.22, 0, 0.02], [0.2, 0.06, 0.03], THROAT, { seg: 10, rings: 4 });
        for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const b = [0.1 + i * 0.08, 0.055 * s, 0.05]; B.spike(b, vadd(b, [0.01, 0, 0.1 - i * 0.008]), 0.02, BONE, { seg: 5 }); } return B.done(); })();
      out.bone1 = Bd().tube([0, 0, 0], [1, 0, 0], 0.1, 0.07, HIDE, { seg: 8 }).done();
      out.bone2 = (() => { const B = Bd(); B.tube([0, 0, 0], [1, 0, 0], 0.065, 0.045, HIDE, { seg: 7 }); B.tube([0.05, 0, 0.04], [0.9, 0, 0.04], 0.02, 0.015, SINEW, { seg: 5 }); return B.done(); })();
      out.paw = (() => { const B = Bd(); B.ell([0, 0, 0.02], [0.1, 0.075, 0.05], HIDE, { seg: 10, rings: 5 }); for (const y of [-0.05, 0, 0.05]) clawInto(B, [0.06, y, 0.02], [1, y * 2, 0.6], 0.24 + (y ? 0 : 0.06), 0.035, 2.2); return B.done(); })();
      out.mane = (() => { const B = Bd(); B.ell([0.42, 0, 0.26], [0.36, 0.3, 0.22], HIDE, { seg: 14, rings: 7 });
        for (let i = 0; i < 30; i++) { const u = i / 29, root = [0.72 - u * 1.25, (rnd() - 0.5) * 0.36, 0.3 + Math.sin(u * PI) * 0.06 + 0.03 * rnd()], len = 0.7 + rnd() * 0.6 + (1 - u) * 0.6, up = 0.18 + rnd() * 0.45, sy = (rnd() - 0.5) * 0.7, wv = rnd() * 6;
          const pts = []; for (let j = 1; j <= 7; j++) { const t = j / 7; pts.push(vadd(root, [-len * t, sy * t * t + 0.05 * Math.sin(t * 5 + wv), up * Math.sin(t * PI * 0.75) + 0.1 * t + 0.07 * Math.sin(t * 7 + wv)])); } wisp(B, root, pts, 0.075 + rnd() * 0.035, WISP); }
        for (const s2 of [1, -1]) for (let i = 0; i < 4; i++) { const root = [0.95 + i * 0.03, 0.12 * s2, 0.5 - i * 0.06], pts = []; for (let j = 1; j <= 5; j++) { const t = j / 5; pts.push(vadd(root, [-0.55 * t, s2 * (0.08 + 0.12 * t), 0.12 * Math.sin(t * PI) - 0.05 * i * t])); } wisp(B, root, pts, 0.05, WISP); }
        return B.done(); })();
      out.tail = (() => { const B = Bd(); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 0.7, len = 1.2 + rnd() * 0.7, pts = []; for (let j = 1; j <= 7; j++) { const t = j / 7; pts.push([-len * t, Math.sin(a) * len * t * 0.6 + 0.06 * Math.sin(t * 7 + i), 0.4 * Math.sin(t * PI * 0.9) + a * 0.3 * t]); } wisp(B, [0, 0, 0], pts, 0.08 + rnd() * 0.03, WISP); } return B.done(); })();
      return out; }),
    pose(ph, md) { const L = [], aim = md === 'aim' ? 1 : 0, run = aim ? 0 : 1, s1 = Math.sin(ph * TAU), bob = run * Math.abs(Math.cos(ph * TAU)) * 0.05, bz = 1.22 + bob - aim * 0.08;
      const Rb = ry(aim ? 0.08 : -0.02 + run * 0.03 * s1), o = [0, 0, bz], sw = 1 + aim * 0.2 + 0.03 * Math.sin(ph * TAU * 2);
      L.push(P('torso', o, Rb, { wear: 0.4 }), P('sac', vadd(o, at3(Rb, [-0.1, 0, -0.02])), Rb, { s: sw, glow: 0.12 + aim * 1.5 + 0.12 * Math.max(0, Math.sin(ph * TAU * 2)), wear: 0.5 }), P('ribs', vadd(o, at3(Rb, [-0.02, 0, -0.02])), Rb, { sc: [1, sw, sw], wear: 0.25 }));
      const nb = vadd(o, at3(Rb, [0.62, 0, 0.28])), hp = vadd(o, at3(Rb, aim ? [1.05, 0, 0.02] : [1.02, 0, 0.42 + run * 0.03 * Math.cos(ph * TAU)]));
      L.push(seg('neck', nb, hp, { wear: 0.4 }));
      const HR = mm(Rb, ry(aim ? 0.32 : 0.08)), jaw = aim ? 0.55 : 0.18 + 0.06 * Math.max(0, s1);
      L.push(P('skull', hp, HR, { wear: 0.3 }), P('jaw', vadd(hp, at3(HR, [0.1, 0, -0.06])), mm(HR, ry(jaw)), { wear: 0.6, glow: aim }));
      L.push(P('mane', vadd(o, at3(Rb, [0.05, 0, 0.02])), mm(Rb, ry(-0.05 + 0.05 * Math.sin(ph * TAU * 2))), { wear: 0.3, outline: false }));
      L.push(P('tail', vadd(o, at3(Rb, [-1.12, 0, 0.1])), mm(Rb, mm(rz(0.12 * Math.sin(ph * TAU)), ry(-0.1 * Math.cos(ph * TAU)))), { wear: 0.6, outline: false }));
      const legs = [[0.5, 1, 0], [0.5, -1, 0.5], [-0.82, 1, 0.5], [-0.82, -1, 0]];
      for (const [x, s, off] of legs) { const front = x > 0, g = ph * TAU + off * TAU, st = run ? Math.cos(g) * 0.42 : (front ? 0.15 : -0.2), lift = run ? Math.max(0, Math.sin(g)) * 0.22 : 0;
        const top = vadd(o, at3(Rb, [x, 0.2 * s, -0.12])), foot = [x + st + (front ? 0.2 : -0.05), 0.3 * s, 0.06 + lift], l1 = front ? 0.62 : 0.66, l2 = front ? 0.7 : 0.72, kn = knee(top, foot, l1, l2, front ? [-1, 0, 0.2] : [1, 0, 0.3]);
        L.push(seg('bone1', top, kn, { sc: [vlen(vsub(kn, top)), 1, 1], wear: 0.3 }), seg('bone2', kn, foot, { sc: [vlen(vsub(foot, kn)), 1, 1], wear: 0.6 }), P('paw', foot, rz(s * 0.05), { wear: 0.5 })); }
      const eye = vadd(hp, at3(HR, [0.2, 0.13, 0.1])), mouth = vadd(hp, at3(HR, [0.55, 0, -0.1]));
      return { parts: L, halos: [[eye, 0.2, RED, 0.8], [eye, 0.07, REDH, 0.7], [vadd(o, [-0.1, 0, -0.02]), 0.85 * sw, RED, 0.16 + aim * 0.45], [mouth, 0.45, LIL, aim * 0.6]], shadow: [1.55, 0.42, 0.3] }; } };

  /* ---- the bell widow: a black and gold spider on very long legs, a toothed bronze bell under it ---- */
  DEF.bellwidow = { ext: 3.0, k: 0.82, nf: 4, faced: false, modes: ['', 'aim', 'drop'], foot: 1.25,
    G: model('bellwidow', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd(); B.ell([0.24, 0, 0], [0.22, 0.19, 0.15], CHIT, { seg: 16, rings: 9 }); B.ell([-0.24, 0, 0.12], [0.34, 0.27, 0.3], CHIT, { seg: 18, rings: 10 });
        B.tube([-0.5, 0, 0.32], [0.0, 0, 0.36], 0.035, 0.03, BRASS, { seg: 6 }); for (const s of [1, -1]) { B.tube([-0.42, 0.1 * s, 0.3], [-0.05, 0.15 * s, 0.32], 0.025, 0.02, BRASS, { seg: 5 }); B.sph([0.43, 0.06 * s, 0.05], 0.03, EYE, 7); B.sph([0.4, 0.11 * s, 0.08], 0.022, EYE, 6); }
        B.sph([-0.24, 0, 0.44], 0.05, BRASS, 8); for (const s of [1, -1]) B.spike([0.42, 0.05 * s, -0.04], [0.5, 0.03 * s, -0.16], 0.03, BONE, { seg: 5 }); return B.done(); })();
      out.lseg = Bd().tube([0, 0, 0], [1, 0, 0], 0.03, 0.022, CHIT, { seg: 6 }).done();
      out.joint = Bd().sph([0, 0, 0], 0.045, BRASS, 8).done();
      out.tip = Bd().spike([0, 0, 0], [1, 0, 0], 0.025, CHIT, { seg: 5 }).done();
      out.thread = Bd().tube([0, 0, 0], [1, 0, 0], 0.012, 0.012, WISP, { seg: 4 }).done();
      out.link = Bd().torZ([0, 0, 0], 0.05, 0.016, BRASS, { seg: 10, rseg: 4 }).done();
      out.bell = (() => { const B = Bd(); const pr = [[0.06, 0.0], [0.04, 0.12], [-0.02, 0.2], [-0.15, 0.23], [-0.35, 0.27], [-0.55, 0.34], [-0.72, 0.45], [-0.8, 0.52], [-0.84, 0.55], [-0.86, 0.53]];
        upLathe(B, pr, BRONZE, { seg: 30 }); upLathe(B, [[-0.86, 0.5], [-0.8, 0.46], [-0.6, 0.34], [-0.35, 0.24], [-0.12, 0.17], [-0.05, 0.0]], THROAT, { seg: 26 });
        B.torZ([0, 0, -0.42], 0.285, 0.025, BRONZE, { seg: 28, rseg: 5 }); B.torZ([0, 0, -0.58], 0.35, 0.02, BRONZE, { seg: 28, rseg: 5 }); B.torX([0, 0, 0.1], 0.07, 0.022, BRASS, { seg: 12, rseg: 5 });
        const NT = 16; for (let i = 0; i < NT; i++) { const a = i / NT * TAU, big = i % 2 ? 0.8 : 1, b = [Math.cos(a) * 0.5, Math.sin(a) * 0.5, -0.84], tip = [Math.cos(a) * 0.43, Math.sin(a) * 0.43, -0.84 - 0.2 * big]; B.spike(b, tip, 0.045 * big, BONE, { seg: 5 }); }
        B.tube([0, 0, -0.1], [0, 0, -0.86], 0.02, 0.02, BRASS, { seg: 5 }); B.sph([0, 0, -0.93], 0.075, BRASS, 10); return B.done(); })();
      return out; }),
    pose(ph, md) { const L = [], aim = md === 'aim' ? 1 : 0, drop = md === 'drop' ? 1 : 0, bob = Math.sin(ph * TAU) * 0.05, bz = 2.25 + bob - drop * 0.12, o = [0, 0, bz];
      L.push(P('body', o, I3(), { wear: 0.4 }), seg('thread', vadd(o, [-0.24, 0, 0.42]), [-0.24, 0, 4.6], { outline: false, wear: 0.5 }));
      const ANG = [0.45, 1.05, 1.85, 2.55]; for (const s of [1, -1]) ANG.forEach((a0, i) => { const a = s * a0 + Math.sin(ph * TAU + i + (s > 0 ? 0 : 1)) * 0.05, dir = [Math.cos(a), Math.sin(a), 0], hip = vadd(o, [0.2 + dir[0] * 0.12, dir[1] * 0.12, 0.02]);
        const kn = vadd(hip, vadd(vmul(dir, 0.55 + i * 0.05), [0, 0, 0.62 - i * 0.06])), tipP = [dir[0] * (1.7 + 0.1 * Math.cos(i)), dir[1] * (1.7 + 0.1 * Math.cos(i)), 0.06 + 0.06 * (i % 2) + drop * 0.1], mid = vadd(vlerp3(kn, tipP, 0.55), [0, 0, 0.12]);
        L.push(seg('lseg', hip, kn, { sc: [vlen(vsub(kn, hip)), 1, 1], wear: 0.3 }), P('joint', kn, I3()), seg('lseg', kn, mid, { sc: [vlen(vsub(mid, kn)), 0.9, 0.9], wear: 0.6 }), P('joint', mid, I3(), { s: 0.8 }), seg('tip', mid, tipP, { sc: [vlen(vsub(tipP, mid)), 1, 1], wear: 0.2 })); });
      const top = vadd(o, [0.05, 0, -0.12 - (drop ? 0.08 : 0)]), len = drop ? 0.75 : 0.32, sway = aim ? Math.sin(ph * TAU * 4) * 0.28 : Math.sin(ph * TAU) * 0.06, BR = rx(sway), bellTop = vadd(top, at3(BR, [0, 0, -len]));
      for (let i = 1; i <= 4; i++) { const p = vadd(top, at3(BR, [0, 0, -len * i / 5])); L.push(P('link', p, mm(BR, i % 2 ? rx(PI / 2) : ry(PI / 2)), { wear: 0.5, outline: false })); }
      L.push(P('bell', bellTop, BR, { s: 1.45, wear: 0.45, glow: 0.3 + aim * 1.4 + drop * 0.8 }));
      const mouth = vadd(bellTop, at3(BR, [0, 0, -1.16]));
      return { parts: L, halos: [[vadd(o, [0.43, 0, 0.06]), 0.16, RED, 0.7], [mouth, 0.65, RED, 0.18 + aim * 0.5 + drop * 0.3]], shadow: [1.3, 0.42, 0.22] }; } };
  function vlerp3(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }

  /* ---- the hollow choir: a lumpy crimson body, two trumpet throats ---- */
  DEF.hollowchoir = { ext: 2.6, k: 0.78, nf: 4, faced: true, head: 0.55, modes: ['', 'aim'], foot: 0.66,
    G: model('hollowchoir', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd(); B.ell([0, 0, 0], [0.82, 0.6, 0.55], FLESH, { seg: 24, rings: 12 }); B.ell([-0.38, 0, 0.18], [0.5, 0.5, 0.48], FLESH, { seg: 18, rings: 10 }); B.ell([0.35, 0.05, -0.08], [0.5, 0.52, 0.42], FLESH, { seg: 18, rings: 10 });
        const holes = [[-0.2, 1, 0.12, 0.15], [0.18, 1, -0.06, 0.11], [-0.52, 1, 0.0, 0.12], [-0.05, 1, 0.32, 0.08], [-0.35, -1, 0.15, 0.14], [0.1, -1, 0.02, 0.12], [-0.6, -1, -0.05, 0.1]];
        for (const [x, s, z, r] of holes) { const yy = s * (0.55 - Math.abs(x) * 0.12); B.push([1, 0, 0], [0, 0, 1], [0, s, 0], [x, yy, z]); B.tor([0, 0, 0], r, r * 0.38, FLESH, { seg: 14, rseg: 5 }); B.ell([0, 0, -0.01], [r * 0.95, r * 0.95, 0.03], THROAT, { seg: 12, rings: 3 }); B.pop(); }
        return B.done(); })();
      out.neck = Bd().tube([0, 0, 0], [1, 0, 0], 0.26, 0.24, FLESH, { seg: 14 }).done();
      out.horn = (() => { const B = Bd(); B.lathe([[-0.05, 0.25], [0.2, 0.29], [0.42, 0.37], [0.6, 0.5], [0.72, 0.62], [0.78, 0.69], [0.8, 0.7]], FLESH, { seg: 28 });
        B.lathe([[0.8, 0.7, GUMS], [0.79, 0.64, GUMS], [0.7, 0.53, GUMS], [0.55, 0.4, GUMS], [0.4, 0.3, THROAT], [0.2, 0.2, THROAT], [0.05, 0.0, THROAT]], GUMS, { seg: 26 });
        const NT = 20; for (let i = 0; i < NT; i++) { const a = i / NT * TAU, big = i % 2 ? 0.72 : 1, b = [0.79, Math.cos(a) * 0.65, Math.sin(a) * 0.65], tip = [0.6 - 0.1 * big, Math.cos(a) * (0.5 - 0.14 * big), Math.sin(a) * (0.5 - 0.14 * big)]; B.spike(b, tip, 0.085 * big, BONE, { seg: 6 }); }
        for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, b = [0.6, Math.cos(a) * 0.47, Math.sin(a) * 0.47], tip = [0.5, Math.cos(a) * 0.32, Math.sin(a) * 0.32]; B.spike(b, tip, 0.04, BONE, { seg: 5 }); }
        return B.done(); })();
      out.leg = Bd().tube([0, 0, 0], [1, 0, 0], 0.17, 0.12, FLESH, { seg: 10 }).done();
      out.paw = (() => { const B = Bd(); B.ell([0, 0, 0.03], [0.15, 0.13, 0.07], FLESH, { seg: 12, rings: 5 }); for (const y of [-0.08, 0, 0.08]) clawInto(B, [0.1, y, 0.03], [1, y * 2.5, 0.4], 0.22, 0.04, 1.9); B.ell([-0.13, 0, 0.03], [0.06, 0.05, 0.04], FLESH, { seg: 8, rings: 4 }); return B.done(); })();
      return out; }),
    pose(ph, md) { const L = [], aim = md === 'aim' ? 1 : 0, br = Math.sin(ph * TAU), bz = 0.86 + 0.03 * br, o = [0, 0, bz], walk = aim ? 0 : 1;
      L.push(P('body', o, ry(0.04 * br), { sc: [1 + 0.02 * br, 1 + 0.03 * br, 1 + 0.03 * br], wear: 0.4 }));
      /* the low throat (forward) and the high one (a curved neck rising from its back) */
      const ka = 1 - aim * 0.22 + 0.03 * br, kb = 1 + aim * 0.22 - 0.03 * br;
      const a0 = vadd(o, [0.62, 0, 0.12]), a1 = vadd(o, [0.95, 0, 0.12 + 0.03 * br]); L.push(seg('neck', a0, a1, { sc: [vlen(vsub(a1, a0)), 1, 1], wear: 0.5 }));
      L.push(P('horn', a1, frameXZ([1, 0, 0.18 - aim * 0.1], [0, 0, 1]), { s: ka * 0.92, wear: 0.4, glow: 0.25 * (1 - aim) }));
      const n0 = vadd(o, [-0.3, 0, 0.45]), n1 = vadd(o, [-0.38, 0, 0.98]), n2 = vadd(o, [-0.14, 0, 1.42 + 0.03 * br]), n3 = vadd(o, [0.18, 0, 1.6 + 0.04 * br]);
      L.push(seg('neck', n0, n1, { sc: [vlen(vsub(n1, n0)), 0.95, 0.95], wear: 0.3 }), seg('neck', n1, n2, { sc: [vlen(vsub(n2, n1)), 0.88, 0.88], wear: 0.45 }), seg('neck', n2, n3, { sc: [vlen(vsub(n3, n2)), 0.82, 0.82], wear: 0.6 }));
      const hb = frameXZ([0.75, 0, 0.62 - aim * 0.2], [0, 0, 1]); L.push(P('horn', n3, hb, { s: kb * 0.95, wear: 0.55, glow: 0.3 + aim * 1.6 }));
      for (const [x, s, off] of [[0.45, 1, 0], [0.45, -1, 0.5], [-0.5, 1, 0.5], [-0.5, -1, 0]]) { const g = ph * TAU + off * TAU, st = walk ? Math.cos(g) * 0.16 : 0, lift = walk ? Math.max(0, Math.sin(g)) * 0.08 : 0;
        const top = vadd(o, [x, 0.36 * s, -0.25]), foot = [x + 0.08 + st, 0.62 * s, 0.05 + lift], kn = knee(top, foot, 0.4, 0.42, [0.4, s, 0.4]);
        L.push(seg('leg', top, kn, { sc: [vlen(vsub(kn, top)), 1, 1], wear: 0.3 }), seg('leg', kn, foot, { sc: [vlen(vsub(foot, kn)), 0.8, 0.8], wear: 0.6 }), P('paw', foot, rz(s * 0.25), { wear: 0.5 })); }
      const mA = vadd(a1, at3(frameXZ([1, 0, 0.18], [0, 0, 1]), [0.5 * ka, 0, 0])), mB = vadd(n3, at3(hb, [0.55 * kb, 0, 0]));
      return { parts: L, halos: [[mA, 0.5, RED, 0.12 * (1 - aim)], [mB, 0.7 + aim * 0.35, RED, 0.14 + aim * 0.7], [mB, 0.25, REDH, aim * 0.55]], shadow: [1.35, 0.5, 0.34] }; } };
  const TYPES = Object.keys(DEF);

  /* ======================= baking a sprite frame ======================= */
  let CUR_BIO = null, ACT = null, ACTT = -1e9;
  const gameBio = () => { try { const D = typeof arc !== 'undefined' && arc && arc.game && arc.game._dbg; return D && D.F ? D.F.biome : null; } catch (e) { return null; } };
  function bio() { return CUR_BIO || gameBio() || 'r13fear'; }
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
    try { const Ps = D.pose(ph, D.modes.indexOf(md) >= 0 ? md : ''), head = D.faced ? (left ? Math.PI - (D.head || 0.4) : (D.head || 0.4)) : 0, rk = r * (D.k || 1), V = { k: rk, Rh: rz(head), X0: 0, Y0: D.foot * r }, sh = Ps.shadow;
      if (sh) blob(c, 0, V.Y0, sh[0] * rk * 1.05, sh[1] * rk * 1.05, sh[2]);
      ok = glPass(c, V, Ps.parts, { light: 'r13fear', t: ph * 10, res: lowFx() ? 0.8 : 1, outline: 1.1 }, D.G);
      if (ok) { halos(c, V, Ps.halos); const half = c.canvas ? c.canvas.width / 2 : 0, b = D.G.box; if (half && b) { const ov = Math.max(-b[0], b[2], -b[1], b[3]) / half; if (ov > (ST.over[type] || 0)) ST.over[type] = +ov.toFixed(2); } }
    } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('R13_FEAR_BROOD bake ' + type, e); ok = false; }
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
  function ensureFaced() { const f0 = DunArt.FACED; if (f0 && f0.__r13) return; const f = t => { const D = DEF[t]; if (D) return !!(D.faced && active()); return !!(f0 && f0(t)); }; f.__r13 = 1; DunArt.FACED = f; }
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
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13fb) { Rf.__r13fb = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ } }
  hookRift();
  function mem() { const MC = DunArt.monCache, by = {}; let px = 0, n = 0; if (MC) for (const [k, s] of MC) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t) || !s || !s.cv) continue; const p = s.cv.width * s.cv.height; px += p; n++; by[t] = (by[t] || 0) + p; }
    const MB = {}; for (const t in by) MB[t] = +(by[t] * 4 / 1048576).toFixed(2); return { n, px, MB: +(px * 4 / 1048576).toFixed(2), by: MB }; }
  let REL_N = 0;
  function release() { const MC = DunArt.monCache; if (MC) for (const k of [...MC.keys()]) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t)) continue; const s = MC.get(k); MC.delete(k); if (s && s.cv && s.cv.width > 1) { s.cv.width = 1; s.cv.height = 1; } }
    for (const G of MODELS) if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]);
    PROV.length = 0; if (PRAF && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(PRAF); PRAF = 0; CUR_BIO = null; ACT = null; ACTT = -1e9; REL_N++; }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__r13Rel) { const c0 = GD.create; GD.__r13Rel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  return { DEF, TYPES, LIGHT, bake, preload, release, mem, active, hookRift, get stats() { return Object.assign({ prov: PROV.length, models: MODELS.map(G => ({ name: G.name, tris: G.tris, meshMs: +G.meshMs.toFixed(1), passMs: +G.ms.toFixed(2), n: G.n })), released: REL_N, bio: bio() }, ST); }, get bio() { return bio(); }, set bio(v) { CUR_BIO = v; ACTT = -1e9; } };
})();
if (typeof window !== 'undefined') window.R13_FEAR_BROOD = R13_FEAR_BROOD;

/* ---------- (R13 IM) Fear's brood seen through every attack: wind, splintering stone and embers (R13_FX, 20zzm0b) ----------
   Each kind's wind-up, travel, impact and recovery, laid on the exact area its rule tests (the warning it lays: W) at the frame it tests it.
     Latchling   aim: its teeth click (two sparks), grit shivers off it, a hairline crack creeps up the marked lane. leap: the lane is
                 gouged and lit behind the pounce as it covers it (the whole lane is the hitbox, from the pounce's first third), dust
                 trails it. land: the stone splinters under it (shards, dust, a shock ring, a crack).
     Gale Hound  aim: the wind is drawn into its jaws; in the last 0.15 s the gust's front runs down the lane and reaches its end on the
                 frame it strikes. strike: the lane flashes, streaks of wind race along it, dust is torn off its edges; struck: pushed.
     Bell Widow  aim: the bell's rings spread from the widow; its shadow swells on the marked circle; in the last 0.35 s a bronze bell
                 drops along the thread onto it. strike: a shock ring crosses the floor to the circle's edge (the hitbox), the stone
                 splinters, a crack is left; embers and bronze sparks.
     Hollow Choir aim: one throat drinks in embers, the other kindles; in the last 0.15 s its song's arcs cross the cone. strike: the cone
                 flashes and a gale of embers and splinters blows down it, a scorch where it sang. */
(() => {
  if (typeof R13_FX === 'undefined' || !R13_FX) return;
  const TAU = Math.PI * 2, PI = Math.PI, B = { latchling: { wind: 0.6, leap: 0.26 }, galehound: { wind: 0.7 }, bellwidow: { wind: 0.9 }, hollowchoir: { wind: 0.8 } };
  const FRONT = 0.15, FALL = 0.35;
  const lanePt = (W, s) => [W.x + Math.cos(W.a) * s, W.y + Math.sin(W.a) * s];
  const mouth = (G, m, k) => G.at(m.x, m.y, m.r * (k || 0.55) + (m.z || 0));
  /* a hairline crack drawn along a lane from its start to s tiles (deterministic wobble), lit col */
  function laneCrack(c, G, W, s, col, a) { const X = G.X, T = G.T; if (s <= 0.05) return; c.save(); c.globalAlpha = a; c.strokeStyle = 'rgba(14,6,12,.85)'; c.lineWidth = Math.max(1, T * 0.05); c.lineCap = 'round'; c.beginPath();
    const ca = Math.cos(W.a), sa = Math.sin(W.a); for (let d = 0, i = 0; d <= s; d += 0.22, i++) { const o = Math.sin(i * 2.3 + W.x * 3) * 0.12 * (W.w || 1), px = W.x + ca * d - sa * o, py = W.y + sa * d + ca * o; i ? c.lineTo(X.sx(px), X.sy(py)) : c.moveTo(X.sx(px), X.sy(py)); } c.stroke();
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = G.rgba(col, 0.8); c.lineWidth = Math.max(1, T * 0.022); c.stroke(); c.restore(); }
  /* a band filling a lane from its start to p (0..1) of its length: the travelling front of an attack whose damage is instant */
  function laneFront(c, G, W, p, col) { if (p <= 0) return; const X = G.X, T = G.T, L = W.len * T * p, w = W.w * T; c.save(); c.translate(X.sx(W.x), X.sy(W.y)); c.rotate(W.a); c.globalCompositeOperation = 'lighter';
    const gr = c.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, G.rgba(col, 0.05)); gr.addColorStop(Math.max(0, 1 - 0.5 / Math.max(0.5, W.len * p)), G.rgba(col, 0.35)); gr.addColorStop(1, G.rgba('#FFFFFF', 0.85)); c.fillStyle = gr; c.fillRect(0, -w * 0.42, L, w * 0.84); c.restore(); }
  function coneFront(c, G, W, p, col) { if (p <= 0) return; const X = G.X, T = G.T, R = W.len * T * p; c.save(); c.translate(X.sx(W.x), X.sy(W.y)); c.rotate(W.a); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let k = 0; k < 3; k++) { const rr = R - k * T * 0.45; if (rr <= 2) continue; c.globalAlpha = 0.85 - k * 0.25; c.strokeStyle = k ? G.rgba(col, 0.9) : '#FFFFFF'; c.lineWidth = Math.max(1.5, T * (0.12 - k * 0.03)); c.beginPath(); c.arc(0, 0, rr, -W.spread, W.spread); c.stroke(); } c.restore(); }
  /* a bronze bell (its mouth at the screen point x,y; size s px; up the local up) */
  function bell(c, G, x, y, s, up, glowA) { const a = Math.atan2(up[0], -up[1]); c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(-s * 0.16, -s * 0.95); c.quadraticCurveTo(-s * 0.28, -s * 0.5, -s * 0.5, 0); c.lineTo(s * 0.5, 0); c.quadraticCurveTo(s * 0.28, -s * 0.5, s * 0.16, -s * 0.95); c.closePath();
    const gr = c.createLinearGradient(-s * 0.5, 0, s * 0.5, 0); gr.addColorStop(0, '#5A3E1E'); gr.addColorStop(0.4, '#D9A85A'); gr.addColorStop(1, '#4A3018'); c.fillStyle = gr; c.fill(); c.strokeStyle = '#2A1A0A'; c.lineWidth = Math.max(1, s * 0.05); c.stroke();
    c.fillStyle = '#2A0810'; c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.1, 0, 0, TAU); c.fill(); c.fillStyle = '#F4EADA'; for (let i = 0; i < 7; i++) { const x0 = -s * 0.42 + i * s * 0.14; c.beginPath(); c.moveTo(x0 - s * 0.05, 0); c.lineTo(x0, s * 0.1); c.lineTo(x0 + s * 0.05, 0); c.fill(); }
    if (glowA > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = glowA; const im = G.glow('#FF3A4E'); if (im) c.drawImage(im, -s * 0.6, -s * 0.3, s * 1.2, s * 0.6); } c.restore(); }

  R13_FX.brood('latchling', { motion: 'leap',
    ground(c, G, m, S, W) { if (!W || S.t >= B.latchling.wind) return; const u = S.t / B.latchling.wind; laneCrack(c, G, W, W.len * 0.35 * G.sm(u), '#FF4D6A', 0.5 + 0.4 * u); },
    air(c, G, m, S, W) { const u = S.t / B.latchling.wind; if (u >= 1) return; const p = mouth(G, m, 0.3), T = G.T; c.globalCompositeOperation = 'lighter';
      for (const tk of [0.1, 0.35]) { const d = S.t - tk; if (d >= 0 && d < 0.12) { G.blit(c, G.glow('#FFFFFF'), p[0], p[1], T * 0.9 * (1 - d / 0.12), 0.9); G.blit(c, G.glow('#FF7A3A'), p[0], p[1], T * 1.4, 0.6 * (1 - d / 0.12)); } } },
    start(F, m, S, W) { F.dust(m.x, m.y, 3, { v: 0.6, size: 0.3, life: 0.5 }); },
    launch(F, m, S, W) { const fl = F.FLAV(), a = W ? W.a : 0; F.dust(m.x, m.y, 5, { a: a + PI, spread: 1.4, v: 2.2, size: 0.4 }); F.debris(m.x, m.y, 4, { a: a + PI, spread: 1.2, v: 2.4, vz: 2.4, size: 0.12 });
      if (W) { const t0 = F.now(), L = B.latchling.leap, grow = () => (F.now() - t0) / L; F.mark('line', { x: W.x, y: W.y, a: W.a, len: W.len, w: W.w, grow }, '#FF6A4A', L + 0.4); F.decal('gouge', W.x, W.y, 0, 2.2, { a: W.a, len: W.len, w: W.w * 0.7, grow }); } },
    tick(F, m, S, W, A) { if (F.rnd() < 0.5 * F.load()) F.dust(m.x, m.y, 1, { v: 0.4, size: 0.32, life: 0.45 }); },
    land(F, m, S, W) { const fl = F.FLAV(); F.wave(m.x, m.y, 0.2, 0.95, 0.22, fl.ring, 'shock'); F.debris(m.x, m.y, 10, { v: 3.2, vz: 3.8 }); F.dust(m.x, m.y, 5, { v: 1.8, r: 0.4 }); F.decal('crack', m.x, m.y, 0.85, 2.4, { grow: 1 });
      for (let i = 0; i < F.share(4); i++) { const a = F.rnd() * TAU; F.emit(F.K.EMBER, m.x, m.y, 0.1, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 1.5 + F.rnd() * 2, -1, 0.8, 0.1, fl.ember, { drag: 2 }); } },
  });

  R13_FX.brood('galehound', {
    ground(c, G, m, S, W) { if (!W) return; const wd = B.galehound.wind, p = (S.t - (wd - FRONT)) / FRONT; if (p > 0 && p <= 1.05) laneFront(c, G, W, Math.min(1, p), '#D8C8F0'); },
    air(c, G, m, S, W) { const wd = B.galehound.wind, u = S.t / wd; if (u >= 1 || !W) return; const T = G.T, X = G.X, mx = m.x + Math.cos(W.a) * m.r * 0.8, my = m.y + Math.sin(W.a) * m.r * 0.8, p = G.at(mx, my, m.r * 0.45), im = G.streak('#E8DCFF'); if (!im) return;
      // the wind drawn in: streaks sliding toward its jaws from the sides and behind
      c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const ph = (u * 2.2 + i / 7) % 1, a = W.a + PI + (i / 6 - 0.5) * 2.6, d = (1 - ph) * T * 2.2, x = p[0] + Math.cos(a) * d, y = p[1] + Math.sin(a) * d * 0.8; c.save(); c.translate(x, y); c.rotate(a + PI); c.globalAlpha = 0.55 * Math.sin(ph * PI) * (0.4 + 0.6 * u); c.drawImage(im, -T * 0.7, -T * 0.05, T * 0.7, T * 0.1); c.restore(); }
      G.blit(c, G.glow('#FF3A4E'), p[0], p[1], T * (0.6 + 0.6 * u), 0.3 + 0.4 * u); },
    strike(F, m, S, W, hurt) { if (!W) return; const fl = F.FLAV(); F.mark('line', { x: W.x, y: W.y, a: W.a, len: W.len, w: W.w }, '#D8C8F0', 0.42, 'gust'); F.lanestreaks(W.x, W.y, W.a, 0.3, W.len, W.w * 0.9, 14, fl.wind, 11, 0.3);
      for (let i = 0; i < F.share(6); i++) { const s = F.rnd() * W.len, side = F.rnd() < 0.5 ? -1 : 1, [x, y] = lanePt(W, s), o = W.w * 0.5 * side; F.dust(x - Math.sin(W.a) * o, y + Math.cos(W.a) * o, 1, { a: W.a + side * 0.6, spread: 0.4, v: 2.5, size: 0.35, life: 0.6 }); } },
    hit(F, m, S, W, hurt) { F.petHit(F, m, S, W, hurt); if (W) F.lanestreaks(hurt.x - Math.cos(W.a) * 0.5, hurt.y - Math.sin(W.a) * 0.5, W.a, 0, 1.6, 0.6, 5, '#FFFFFF', 8, 0.3); },
  });

  R13_FX.brood('bellwidow', {
    ground(c, G, m, S, W) { if (!W) return; const wd = B.bellwidow.wind, u = S.t / wd; if (u >= 1) return; const X = G.X, T = G.T, k = G.sm((S.t - (wd - FALL)) / FALL); c.fillStyle = `rgba(10,4,10,${0.12 + 0.35 * k})`; c.beginPath(); c.arc(X.sx(W.x), X.sy(W.y), W.r * T * (0.35 + 0.65 * k), 0, TAU); c.fill(); },
    air(c, G, m, S, W) { if (!W) return; const wd = B.bellwidow.wind, u = S.t / wd; if (u >= 1) return; const T = G.T, X = G.X, bp = G.at(m.x, m.y, m.r * 1.1);
      // the bell's ringing: rings out from the widow, quickening
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = G.rgba('#E8C890', 0.7); c.lineWidth = Math.max(1, T * 0.03); for (let k = 0; k < 2; k++) { const ph = (u * (2 + 2 * u) + k * 0.5) % 1; c.globalAlpha = 0.6 * (1 - ph); c.beginPath(); c.arc(bp[0], bp[1], T * (0.3 + 1.1 * ph), 0, TAU); c.stroke(); } c.restore();
      // the drop: a bronze bell falling along its thread onto the circle, landing as the warning locks
      const f = (S.t - (wd - FALL)) / FALL; if (f <= 0) return; const h = 3.6 * (1 - f * f), up = G.upOf(G.surf(W.x, W.y)), p = G.at(W.x, W.y, h), s = W.r * T * 1.2;
      c.strokeStyle = 'rgba(232,224,204,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(bp[0], bp[1]); c.lineTo(p[0] + up[0] * s * 0.95, p[1] + up[1] * s * 0.95); c.stroke();
      if (h > 0.6) { const im = G.streak('#E8C890'); if (im) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(p[0] + up[0] * s, p[1] + up[1] * s); c.rotate(Math.atan2(up[1], up[0])); c.globalAlpha = 0.5; c.drawImage(im, 0, -s * 0.25, T * 1.6 * f, s * 0.5); c.restore(); } }
      bell(c, G, p[0], p[1], s, up, 0.3 + 0.5 * f); },
    strike(F, m, S, W) { if (!W) return; const fl = F.FLAV(); F.wave(W.x, W.y, W.r * 0.25, W.r, 0.2, fl.bronze, 'shock', { w: 0.26 }); F.mark('disc', { x: W.x, y: W.y, r: W.r }, '#E8C890', 0.38);
      F.decal('crack', W.x, W.y, W.r, 2.6, { grow: 1 }); F.debris(W.x, W.y, 14, { v: 3.6, vz: 4.2, r: W.r * 0.4 }); F.dust(W.x, W.y, 7, { v: 1.6, r: W.r * 0.8 });
      for (let i = 0; i < F.share(8); i++) { const a = F.rnd() * TAU; F.emit(i % 2 ? F.K.SPARK : F.K.EMBER, W.x + Math.cos(a) * W.r * 0.5, W.y + Math.sin(a) * W.r * 0.5, 0.3, Math.cos(a) * 3, Math.sin(a) * 3, 2 + F.rnd() * 3, i % 2 ? 10 : -0.8, 0.7, i % 2 ? 0.07 : 0.11, i % 2 ? fl.bronze : fl.ember, { drag: 2 }); } },
  });

  R13_FX.brood('hollowchoir', {
    ground(c, G, m, S, W) { if (!W) return; const wd = B.hollowchoir.wind, p = (S.t - (wd - FRONT)) / FRONT; if (p > 0 && p <= 1.05) coneFront(c, G, W, Math.min(1, p), '#FF4D6A'); },
    air(c, G, m, S, W) { const wd = B.hollowchoir.wind, u = S.t / wd; if (u >= 1) return; const T = G.T, back = G.at(m.x - m.r * 0.4 * m.face, m.y, m.r * 0.9), front = G.at(m.x + m.r * 0.4 * m.face, m.y, m.r * 0.9), im = G.glow('#FF7A3A');
      c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const ph = (u * 2.6 + i / 8) % 1, a = i / 8 * TAU, d = (1 - ph) * T * 1.4; G.blit(c, im, back[0] + Math.cos(a) * d, back[1] + Math.sin(a) * d * 0.8, T * 0.22, 0.75 * Math.sin(ph * PI)); }
      G.blit(c, G.glow('#FF3A4E'), front[0], front[1], T * (0.5 + 0.9 * u), 0.25 + 0.5 * u); },
    strike(F, m, S, W) { if (!W) return; const fl = F.FLAV(); F.mark('cone', { x: W.x, y: W.y, a: W.a, len: W.len, spread: W.spread }, '#FF4D6A', 0.45);
      for (let i = 0; i < F.share(16); i++) { const a = W.a + (F.rnd() * 2 - 1) * W.spread, v = 5 + F.rnd() * 5, s0 = 0.4 + F.rnd() * 0.6; F.emit(i % 4 ? F.K.EMBER : F.K.SHARD, W.x + Math.cos(a) * s0, W.y + Math.sin(a) * s0, 0.4, Math.cos(a) * v, Math.sin(a) * v, 0.8 + F.rnd(), i % 4 ? -0.3 : 9, Math.min(0.9, W.len / v + 0.15), i % 4 ? 0.11 : 0.14, i % 4 ? fl.ember : fl.stone, { drag: 0.8 }); }
      for (let k = 0; k < 2; k++) F.wave(W.x, W.y, 0.3, W.len, 0.18 + k * 0.08, fl.ring, 'wind', { w: 0.1, arc: [W.a - W.spread, W.a + W.spread], tail: 0.15 });
      F.decal('scorch', W.x + Math.cos(W.a) * W.len * 0.45, W.y + Math.sin(W.a) * W.len * 0.45, W.len * 0.4, 2.0); },
  });
})();
