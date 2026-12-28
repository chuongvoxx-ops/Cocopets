/* ---------- (v512 DM) DUNE_BROOD: Rift 03's brood in three dimensions, baked once so a crowd stays light ----------
   The user (2026-12-14): "I just remembered that all the monsters in this rift are still 2d. Please rebuilt them on gpu so
   they look better, they still got to be really light on the performance though I don't want that to be effected."

   THE BROOD. The dune skitter: a low five-legged star of bleached bone plates over black basalt joints, an amber slit eye
   in the dome at its heart; it scuttles, and spreads its legs high and wide before its swipe ('block'). The hollow grub: a
   fat ringed ivory worm reared out of a collar of sand, three bone petals round a dark throat full of teeth; under the sand
   ('dug') only a hump with a crack shows, 'rise' its crown breaking out, 'up' reared and swaying, 'bite' lunged with the
   petals flung open and amber light in the throat. The echo manta: a glossy black ray a metre over the sand, cyan pores
   down its back, two long cyan whiskers and a cyan gem; 'block' (its call) the wings lifted, the gem and pores blazing. The
   dune skeleton: a tall skeleton in a sackcloth wrap, green light in its sockets and ribs, a steel scimitar ('raise' over
   its head, 'cut' swept low in front, 'pile' a heap of bones round its skull). The bone archer: the same frame under a torn
   hood with a short wooden bow; 'draw' the string at its cheek and a green-lit arrow nocked.
   They reuse the shading of Rift 03's own bosses (DB-DUNE-MAT 360..389: bone, basalt, ink, sand, the amber eye, the cyan
   pores) and the Sepulchre brood's (SM-SEP-MAT 535..549: steel, gold, old wood, sackcloth, a void, light), so no new shader.
   As every other rift's brood (20s7 SEP_BROOD and after) they are GLM models never drawn live: each frame the game needs is
   rendered ONCE into the monster sprite cache the 2D art already uses (DunArt.monSprite), so a crowd costs exactly what the
   2D crowd cost (one drawImage a monster a frame, no GL pass). Frames are rendered on the loading screen (Rf.preload: every
   type, size, mode and facing the stage shows); anything first seen in play within a budget (two pictures or 4 ms in any
   14 ms), the rest painted in 2D for a moment and rendered again later. Pictures and the meshes' GPU buffers are let go when
   a stage closes. Only in Rift 03's three lands (the dunes, the Rust Flats, the Moonlit Barrows).
   Without WebGL, on a software rasteriser (unless window.__DB_GL = 1, tests), with window.__DB_GL = 0 or after three
   failures in 20 s, the 2D art is drawn exactly as before. */
const DUNE_BROOD = (() => {
  const TAU = Math.PI * 2, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195], nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const M3 = (x, y, z) => ({ x, y, z }), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, rotY = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }, rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const I3 = () => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
  const LANDS = { dunes: 1, mesa: 1, nightdune: 1 };
  /* the lights (world: x east, y south toward the viewer, z up): the low desert sun with a cyan sky rim; the rust flats' red
     dusk; the Barrows' blue moon with the grave-light's green rim */
  const LIGHT = {
    dunes: { lk: vnrm([-0.5, 0.35, 0.8]), ls: vnrm([0.3, 0.2, 0.93]), lr: vnrm([0.55, -0.78, 0.3]), key: [1.55, 1.3, 0.98], rim: [0.55, 0.95, 1.05] },
    mesa: { lk: vnrm([-0.55, 0.3, 0.78]), ls: vnrm([0.25, 0.25, 0.93]), lr: vnrm([0.5, -0.8, 0.35]), key: [1.55, 1.08, 0.76], rim: [1.1, 0.58, 0.32] },
    nightdune: { lk: vnrm([-0.45, 0.4, 0.8]), ls: vnrm([0.3, 0.25, 0.92]), lr: vnrm([-0.5, -0.78, 0.36]), key: [0.92, 1.05, 1.4], rim: [0.45, 1.15, 0.7] } };
  const OUTC = [0.07, 0.05, 0.06], UPW = [0, 0, 1], GLCAP = 1400, GLI = [], GLJ = [];
  /* ---- a model's GL state: meshes built once on first use (lowFx: fewer segments), failures counted ---- */
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || win('__DB_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__DB_GL') !== 1) return false; } catch (e) { return false; } return true; }
  const MODELS = [];
  function model(name, build) {
    const G = { name, MESH: null, PB: {}, ms: 0, n: 0, meshMs: 0,
      on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('DUNE_BROOD ' + name + ': meshes', e); return false; } } return true; },
      bounds(part) { let b = G.PB[part]; if (b) return b; const M = G.MESH && G.MESH[part]; if (!M) return [[-1, -1, -1], [1, 1, 1]]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos;
        for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; }
        return (G.PB[part] = [[x0, y0, z0], [x1, y1, z1]]); },
      get tris() { return G.MESH ? Object.values(G.MESH).reduce((a, m) => a + (m ? m.ntri : 0), 0) : 0; } };
    MODELS.push(G); return G; }
  /* ---- one GPU pass (as SEP_BROOD's): parts { part, R, o, s, sc, al, glow, glow2, spill, kind, fx, wear, outline } in model
     units, the view V { k (px a unit), Rh (the heading), X0, Y0 (where the model's origin falls) } on c ---- */
  function glPass(c, V, list, o, G) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW, LT = LIGHT[o.light] || LIGHT.dunes;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const it of list) { if (!G.MESH[it.part]) continue; const [lo, hi] = G.bounds(it.part), sc = it.sc || [1, 1, 1], s = it.s || 1;
      for (let q = 0; q < 8; q++) { const lc = [(q & 1 ? hi[0] : lo[0]) * sc[0] * s, (q & 2 ? hi[1] : lo[1]) * sc[1] * s, (q & 4 ? hi[2] : lo[2]) * sc[2] * s], w = mv(V.Rh, vadd(it.o, mv(it.R, lc))), sx = V.X0 + w[0] * k, sy = V.Y0 + (w[1] * GY - w[2] * ZK) * k;
        if (sx < bx0) bx0 = sx; if (sx > bx1) bx1 = sx; if (sy < by0) by0 = sy; if (sy > by1) by1 = sy; } }
    { const pad = 2 + k * 0.03; bx0 -= pad; by0 -= pad; bx1 += pad; by1 += pad; }
    if (!(bx1 > bx0)) return false;
    const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__DB_GLHQ'), dev = (m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const scl = Math.min(1, GLCAP / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * k / bw, 2 * (V.X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (V.Y0 - by0) / bh], v: PD, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, (o.outline || 1.1) * (W / bw)), outlineCol: OUTC, keep: 1 };
    let n = 0; const items = GLJ; items.length = 0;
    for (const it of list) { const mesh = G.MESH[it.part]; if (!mesh) continue; const al = it.al == null ? 1 : it.al; if (!(al > 0.004)) continue; const Rw = mm(V.Rh, it.R), s2 = it.s || 1, sc = it.sc || [1, 1, 1], Tt = mv(V.Rh, it.o);
      const g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s2 * sc[0]; g.R1[i] = Rw.y[i] * s2 * sc[1]; g.R2[i] = Rw.z[i] * s2 * sc[2]; g.T[i] = Tt[i]; }
      g.alpha = al; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = it.spill || 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.37 : it.wear; g.fx = it.fx || 0; g.outline = it.outline; g.first = 0; g.cnt = 0; g.d = vdot(Tt, PD); items.push(g); }
    items.sort((p, q) => (p.alpha > 0.995 ? 0 : 1) - (q.alpha > 0.995 ? 0 : 1) || (p.alpha > 0.995 ? 0 : p.d - q.d));
    const t0 = nowMs(), cvs = GLM.render(W, H, S, items); if (!cvs) return false;
    c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); G.box = [bx0, by0, bx1, by1];
    G.ms = G.ms * 0.9 + (nowMs() - t0) * 0.1; G.n++; return true;
  }
  /* ---- pose helpers (model units: the body radius r is 1; z up, the model's front +x) ---- */
  const P = (part, o, R, ex) => Object.assign({ part, o, R: R || I3() }, ex || {});
  /* a unit-long part (built along +x from 0 to 1) laid from a to b */
  const seg = (part, a, b, ex) => { const d = vsub(b, a), L = vlen(d) || 1e-4; return P(part, a, frameXZ(d, Math.abs(d[2]) / L > 0.95 ? [1, 0, 0] : [0, 0, 1]), Object.assign({ sc: [L, 1, 1] }, ex || {})); };
  const rz = rotZ, ry = rotY, rx = rotX;
  const at3 = (R, p) => mv(R, p);
  const proj = (V, p) => { const w = mv(V.Rh, p); return [V.X0 + w[0] * V.k, V.Y0 + (w[1] * GY - w[2] * ZK) * V.k]; };
  function halos(c, V, list) { if (!list || !list.length || typeof glowSprite !== 'function') return; c.save(); c.globalCompositeOperation = 'lighter';
    for (const [p, r, col, a] of list) { if (!(a > 0.01)) continue; const [x, y] = proj(V, p), R = r * V.k; c.globalAlpha = Math.min(1, a); c.drawImage(glowSprite(col), x - R, y - R, R * 2, R * 2); } c.restore(); }
  let BLOB = null;
  function blob(c, x, y, rx, ry, a) { if (!BLOB) { BLOB = document.createElement('canvas'); BLOB.width = BLOB.height = 64; const g = BLOB.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.5, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    c.save(); c.globalAlpha = a; c.drawImage(BLOB, x - rx, y - ry, rx * 2, ry * 2); c.restore(); }
  const CYAN = '#62BFC9', CYANH = '#BFF6FA', AMBER = '#E8A33A', EYE = '#7CFF6A', EYEH = '#D8FFD0';
  /* a fin, a blade, a plate: an outline in the x-z plane (x out, z up), thickness th across y */
  const plate = (B, pts, th, m, b) => { B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); B.prism(pts, -th, th, m, { b: b == null ? Math.min(0.03, th * 0.5) : b }); B.pop(); return B; };
  const upLathe = (B, prof, m, o) => { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe(prof, m, o); B.pop(); return B; };
  const VIEW_X = frameXZ(CW, [0, 0, 1]);   // (an eye whose +x is its gaze, turned to look at the camera)
  /* materials (DB-DUNE-MAT, SM-SEP-MAT) */
  const BONE = 373, LIP = 360.4, PORE = 360.2, BASALT = 363, SAND = 364, INK = 374, AEYE = 371, FLESH = 361, STEEL = 535, STEELB = 535.1, GOLD = 537, WOOD = 544.1, CLOTH = 544, VOID = 549, LITE = 540;
  const sandKind = () => bio() === 'nightdune' ? 2 : 0;

  /* ======================= the models ======================= */
  const DEF = {};
  /* ---- the dune skitter: five bone-plated legs round a domed carapace, an amber eye in its crown ---- */
  DEF.skitter = { ext: 2.0, nf: 6, faced: false, modes: ['', 'block'], foot: 0.62,
    G: model('skitter', q => { const out = {}, Bd = () => GLM.builder(q);
      out.dome = (() => { const B = Bd(); B.ell([0, 0, 0], [0.62, 0.62, 0.36], BONE, { seg: 22, rings: 9, th0: 0, th1: Math.PI * 0.55 });
        for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + TAU / 10; B.tube([Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0.33], [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.05], 0.035, 0.03, BASALT, { seg: 6 }); }
        B.torZ([0, 0, 0.02], 0.6, 0.06, LIP, { seg: 28, rseg: 6 }); return B.done(); })();
      out.belly = Bd().ell([0, 0, 0], [0.55, 0.55, 0.2], BASALT, { seg: 16, rings: 5, th0: Math.PI * 0.5, th1: Math.PI }).done();
      out.socket = Bd().torZ([0, 0, 0], 0.2, 0.06, BASALT, { seg: 18, rseg: 6 }).done();
      out.eye = Bd().sph([0, 0, 0], 0.17, AEYE, 16).done();
      out.thigh = (() => { const B = Bd(); B.tube([0, 0, 0], [1, 0, 0], 0.14, 0.1, BONE, { seg: 8 }); plate(B, [[0.02, 0.08], [0.45, 0.24], [0.98, 0.12], [0.92, 0.04], [0.1, 0.02]], 0.1, LIP, 0.035); return B.done(); })();
      out.shin = (() => { const B = Bd(); B.tube([0, 0, 0], [0.82, 0, 0], 0.1, 0.045, BONE, { seg: 7 }); plate(B, [[0.05, 0.05], [0.4, 0.15], [0.7, 0.06], [0.1, 0.0]], 0.075, LIP, 0.03); B.spike([0.8, 0, 0], [1.04, 0, 0], 0.05, INK, { seg: 5 }); return B.done(); })();
      out.knee = Bd().sph([0, 0, 0], 0.12, BASALT, 8).done();
      out.mand = Bd().spike([0, 0, 0], [0.32, 0, -0.06], 0.05, INK, { seg: 5 }).done();
      return out; }),
    pose(ph, md) { const spread = md === 'block' ? 1 : 0, L = [], bz = 0.42 - spread * 0.14 + (spread ? 0 : Math.abs(Math.sin(ph * TAU * 2)) * 0.03), sp = ph * TAU / 5 * 0.25, o = [0, 0, bz], R = rz(sp);
      L.push(P('belly', vadd(o, [0, 0, 0.02]), R, { wear: 0.4 }), P('dome', o, R, { wear: 0.3, glow: spread * 0.4 }));
      const ep = vadd(o, [0, 0.03, 0.34]); L.push(P('socket', vadd(ep, [0, 0, -0.04]), I3(), { wear: 0.6 }), P('eye', ep, VIEW_X, { kind: spread ? 0.05 : 0.55, glow: 0.6 + spread * 1.2, outline: false }));
      for (let i = 0; i < 5; i++) { const a = sp + i * TAU / 5 + Math.sin(ph * TAU + i * 1.3) * 0.12 * (1 - spread), lift = spread ? 0.75 : 0.18 + 0.14 * Math.max(0, Math.sin(ph * TAU * 2 + i * 2.5)), reach = spread ? 1.15 : 0.92,
          dir = [Math.cos(a), Math.sin(a), 0], hip = vadd(o, vmul(dir, 0.5)), knee = vadd(hip, vadd(vmul(dir, reach * 0.55), [0, 0, lift * 0.7])), foot = vadd(o, vadd(vmul(dir, reach * 1.32), [0, 0, -bz + (spread ? 0.12 : 0.02)]));
        L.push(seg('thigh', hip, knee, { wear: 0.2 + i * 0.13 }), P('knee', knee, I3()), seg('shin', knee, foot, { sc: [vlen(vsub(foot, knee)) / 1.02, 1, 1], wear: 0.5 + i * 0.07 })); }
      for (const s of [1, -1]) L.push(P('mand', vadd(o, [0.5, 0.12 * s, 0.0]), rz(0.4 * s * (1 + spread)), { wear: 0.3 }));
      return { parts: L, halos: [[ep, 0.42, AMBER, 0.38 + spread * 0.5]], shadow: [1.25, 0.42, 0.3] }; } };

  /* ---- the hollow grub: a fat ringed ivory worm reared from a collar of sand, three petals round a toothed throat ---- */
  const GRUB_N = 6;
  DEF.grub = { ext: 2.0, k: 0.8, nf: 4, faced: false, modes: ['', 'dug', 'rise', 'up', 'bite'], foot: 0.72,
    G: model('grub', q => { const out = {}, Bd = () => GLM.builder(q);
      out.ring = (() => { const B = Bd(); B.ell([0, 0, 0], [1, 1, 0.62], BONE, { seg: 22, rings: 10 }); B.torZ([0, 0, 0.0], 0.96, 0.055, LIP, { seg: 26, rseg: 6 }); return B.done(); })();
      out.collar = (() => { const B = Bd(); B.ell([0, 0, 0], [1.25, 1.25, 0.42], SAND, { seg: 24, rings: 6, th0: 0, th1: Math.PI * 0.5 }); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.3; B.ell([Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0.04], [0.28, 0.2, 0.12], SAND, { seg: 8, rings: 4, th0: 0, th1: Math.PI * 0.5 }); } return B.done(); })();
      out.hump = (() => { const B = Bd(); B.ell([0, 0, 0], [1.15, 0.95, 0.5], SAND, { seg: 22, rings: 8, th0: 0, th1: Math.PI * 0.5 }); B.ell([0.55, 0.2, 0.02], [0.5, 0.45, 0.25], SAND, { seg: 12, rings: 5, th0: 0, th1: Math.PI * 0.5 }); B.ell([-0.6, -0.25, 0.02], [0.45, 0.38, 0.2], SAND, { seg: 12, rings: 5, th0: 0, th1: Math.PI * 0.5 }); return B.done(); })();
      out.crack = Bd().box([0, 0, 0], [0.42, 0.05, 0.02], 0.015, VOID).done();
      out.throat = Bd().ell([0, 0, 0], [0.5, 0.5, 0.16], VOID, { seg: 18, rings: 4 }).done();
      out.flesh = Bd().torZ([0, 0, 0], 0.5, 0.09, FLESH, { seg: 20, rseg: 6 }).done();
      out.teeth = (() => { const B = Bd(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; B.spike([Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.02], [Math.cos(a) * 0.22, Math.sin(a) * 0.22, -0.02], 0.045, BONE, { seg: 4 }); } for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2; B.spike([Math.cos(a) * 0.3, Math.sin(a) * 0.3, -0.05], [Math.cos(a) * 0.1, Math.sin(a) * 0.1, -0.1], 0.03, BONE, { seg: 4 }); } return B.done(); })();
      out.petal = (() => { const B = Bd(); B.prism([[0.0, -0.3], [0.36, -0.34], [0.74, -0.2], [0.98, 0.0], [0.74, 0.2], [0.36, 0.34], [0.0, 0.3]], -0.05, 0.05, LIP, { b: 0.03 }); B.spike([0.92, 0, 0.0], [1.16, 0, 0.0], 0.06, INK, { seg: 4 }); return B.done(); })();
      return out; }),
    pose(ph, md) { const L = [], sk = sandKind(), sw = Math.sin(ph * TAU);
      if (md === 'dug' || md === 'rise') { const rise = md === 'rise' ? 1 : 0, wob = rise ? Math.sin(ph * TAU * 3) * 0.05 : 0;
        L.push(P('hump', [0, 0, 0], rz(ph * 0.4), { kind: sk, wear: 0.3, s: 0.82 + rise * 0.12 + Math.sin(ph * TAU) * 0.03 }), P('crack', [0.05, 0.05, 0.42 + rise * 0.08], rz(0.6 + wob), { kind: 0, outline: false }), P('crack', [-0.15, -0.05, 0.38 + rise * 0.08], rz(-0.4), { kind: 0, outline: false, s: 0.7 }));
        if (rise) { L.push(P('throat', [0, 0, 0.55], I3(), { s: 0.7 }), P('teeth', [0, 0, 0.58], rz(ph * 2), { s: 0.7, wear: 0.4 })); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.4; L.push(P('petal', [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.5], mm(rz(a), ry(-0.9)), { s: 0.7, wear: 0.2 + i * 0.2 })); } }
        return { parts: L, halos: rise ? [[[0, 0, 0.6], 0.6, AMBER, 0.3]] : [], shadow: [1.0, 0.32, 0.18] }; }
      const bite = md === 'bite' ? 1 : 0, lean = bite ? 0.42 : 0.12 * sw, tw = bite ? 0 : Math.cos(ph * TAU) * 0.1, open = bite ? 1 : 0.18 + 0.1 * Math.max(0, sw);
      L.push(P('collar', [0, 0, 0], rz(ph), { kind: sk, wear: 0.5 }));
      let pos = [0, 0, 0.18], dir = [0, 0, 1], last = null;
      for (let i = 0; i < GRUB_N; i++) { const u = i / (GRUB_N - 1), a = lean * u * 1.4, b = tw * u, d = vnrm([Math.sin(a), Math.sin(b), Math.cos(a) * Math.cos(b)]); const rr = 0.95 - u * 0.14 + (i === 0 ? 0.05 : 0) + 0.04 * Math.sin(u * Math.PI);
        pos = vadd(pos, vmul(vadd(dir, d), 0.17)); dir = d; const R = frameXZ([d[2], 0, -d[0]].some(v => v) ? vcross([0, 1, 0], d) : [1, 0, 0], d); const RR = M3(R.x, R.y, d);
        L.push(P('ring', pos, M3(vcross(RR.y, d), RR.y, d), { sc: [rr, rr, 0.56], s: 1, wear: 0.15 + u * 0.6 })); last = { pos, d, rr }; }
      const top = vadd(last.pos, vmul(last.d, 0.2)), Rt = frameXZ(vcross([0, 1, 0], last.d), last.d), RT = M3(vcross(Rt.y, last.d), Rt.y, last.d);
      L.push(P('throat', vadd(top, vmul(last.d, 0.02)), RT, { glow: bite }), P('flesh', top, RT, { glow: 0.4 + bite * 1.3, wear: 0.5 }), P('teeth', top, mm(RT, rz(ph * 0.6)), { wear: 0.4 }));
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.4, pr = mm(RT, mm(rz(a), ry(-(1.3 - open * 1.15)))); L.push(P('petal', vadd(top, at3(RT, [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0])), pr, { s: 0.85, wear: 0.2 + i * 0.25, glow: bite * 0.3 })); }
      return { parts: L, halos: [[vadd(top, vmul(last.d, 0.1)), 0.55 + bite * 0.35, AMBER, 0.22 + bite * 0.6]], shadow: [1.05, 0.36, 0.3] }; } };

  /* ---- the echo manta: a glossy black ray hovering a metre up, cyan pores, a cyan gem, two long cyan whiskers ---- */
  DEF.manta = { ext: 2.3, nf: 6, faced: false, yaw: -Math.PI / 2, modes: ['', 'block'], foot: 0.9,
    G: model('manta', q => { const out = {}, Bd = () => GLM.builder(q);
      /* a half wing (side sd: +1 its left, +y; -1 its right), top or bottom (sgn): a swept, pointed outline, thickest at the spine */
      const wing = (sd, sgn) => Bd().surf((u, v) => { const ax = v, f0 = 0.78 * Math.pow(1 - ax, 1.15) - 0.18 * ax, b0 = -0.55 * (1 - ax) - 0.18 * ax - 0.12 * Math.sin(ax * Math.PI), yy = b0 + (f0 - b0) * u,
          th = (0.2 * Math.pow(1 - ax, 1.6) + 0.012) * Math.sin(u * Math.PI) + 0.006;
        return [yy, sd * ax * 1.8, sgn * th]; }, 14, 14, () => INK, { e: () => 0, a: () => 1, flip: (sd * sgn) < 0 }).done();
      out.topL = wing(1, 1); out.botL = wing(1, -1); out.topR = wing(-1, 1); out.botR = wing(-1, -1);
      out.pores = (() => { const B = Bd(); for (let i = 0; i < 5; i++) { const t = i / 4; B.sph([0.32 - t * 0.7, 0, 0.13 - t * 0.02], 0.045 - t * 0.008, PORE, 8); B.sph([0.18 - t * 0.6, 0.32 + t * 0.12, 0.1 - t * 0.03], 0.035, PORE, 6); B.sph([0.18 - t * 0.6, -0.32 - t * 0.12, 0.1 - t * 0.03], 0.035, PORE, 6); } return B.done(); })();
      out.gem = Bd().crystal([0, 0, -0.06], [0, 0, 0.12], 0.12, LITE, { n: 6 }).done();
      out.tail = Bd().spike([0, 0, 0], [1, 0, 0], 0.05, INK, { seg: 5 }).done();
      out.whisk = Bd().tube([0, 0, 0], [1, 0, 0], 0.045, 0.02, LITE, { seg: 5 }).done();
      out.horn = Bd().spike([0, 0, 0], [0.3, 0, 0.05], 0.06, INK, { seg: 5 }).done();
      return out; }),
    pose(ph, md) { const call = md === 'block' ? 1 : 0, bob = Math.sin(ph * TAU) * 0.12, fl = Math.sin(ph * TAU * 2) * 0.35 + call * 0.5, zc = 1.45 + bob + call * 0.15, o = [0, 0, zc], L = [], Rb = ry(-0.05);
      // the wings: the two halves of the surface flexed at their tips (each side rolled up by the flap)
      for (const s of [1, -1]) { const R = mm(Rb, rx(-s * fl * 0.32)); L.push(P(s > 0 ? 'topL' : 'topR', o, R, { wear: 0.4, glow: call * 0.2 }), P(s > 0 ? 'botL' : 'botR', o, R, { wear: 0.6 })); }
      L.push(P('pores', o, Rb, { glow: 0.6 + call * 1.6, outline: false }), P('gem', vadd(o, [0.05, 0, 0.1]), I3(), { kind: 2, glow: 0.8 + call * 1.4, outline: false }));
      L.push(seg('tail', vadd(o, [-0.55, 0, 0.0]), vadd(o, [-1.45, 0, -0.25 + Math.sin(ph * TAU + 1) * 0.12])));
      for (const s of [1, -1]) { L.push(P('horn', vadd(o, [0.52, 0.16 * s, 0.02]), rz(0.35 * s), { wear: 0.3 }));
        const w0 = vadd(o, [0.5, 0.22 * s, 0.06]), w1 = vadd(o, [0.95, 0.65 * s, 0.7 + call * 0.2]), w2 = vadd(o, [1.15, 1.2 * s, 1.3 + Math.sin(ph * TAU + s) * 0.15 + call * 0.3]);
        L.push(seg('whisk', w0, w1, { kind: 2, glow: 0.5 + call, outline: false }), seg('whisk', w1, w2, { kind: 2, glow: 0.5 + call, outline: false, s: 0.8 })); }
      return { parts: L, halos: [[vadd(o, [0.05, 0, 0.15]), 0.5 + call * 0.5, CYAN, 0.45 + call * 0.5], [o, 1.2, CYAN, call * 0.35]], shadow: [1.1, 0.34, 0.24 - call * 0.04] }; } };

  /* ---- the dune skeleton and the bone archer: one frame of bones, two outfits ---- */
  const skullParts = B => { B.ell([0, 0, 0.06], [0.3, 0.27, 0.3], BONE, { seg: 18, rings: 10 }); B.box([0.13, 0, -0.14], [0.13, 0.16, 0.08], 0.05, BONE); B.box([0.12, 0.2, -0.02], [0.08, 0.05, 0.08], 0.03, BONE); B.box([0.12, -0.2, -0.02], [0.08, 0.05, 0.08], 0.03, BONE); return B; };
  function skelModel(name, extra) { return model(name, q => { const out = {}, Bd = () => GLM.builder(q);
    out.skull = skullParts(Bd()).done();
    out.sock = Bd().sph([0, 0, 0], 0.085, VOID, 10).done();
    out.nose = Bd().box([0, 0, 0], [0.02, 0.035, 0.05], 0.01, VOID).done();
    out.jaw = (() => { const B = Bd(); B.box([0.12, 0, -0.05], [0.12, 0.15, 0.05], 0.04, BONE); for (let i = 0; i < 5; i++) B.box([0.23, -0.1 + i * 0.05, 0.02], [0.015, 0.018, 0.03], 0.008, LIP); return B.done(); })();
    out.pupil = Bd().sph([0, 0, 0], 0.035, LITE, 8).done();
    out.spine = (() => { const B = Bd(); for (let i = 0; i < 7; i++) B.ell([i / 6, 0, 0], [0.06, 0.08, 0.07], BONE, { seg: 8, rings: 4 }); B.tube([0, 0, 0], [1, 0, 0], 0.035, 0.035, BASALT, { seg: 5 }); return B.done(); })();
    out.ribs = (() => { const B = Bd(); for (let i = 0; i < 4; i++) { const z = -0.08 - i * 0.12, R = 0.3 - i * 0.025; B.tor([0.04, 0, z], R, 0.042, BONE, { seg: 16, rseg: 5, ph0: -2.5, ph1: 2.5 }); } B.box([0.26, 0, -0.2], [0.035, 0.03, 0.2], 0.02, BONE); return B.done(); })();
    out.clav = Bd().tube([0, 0, 0], [1, 0, 0], 0.04, 0.04, BONE, { seg: 6 }).done();
    out.pelvis = (() => { const B = Bd(); B.ell([0, 0, 0], [0.18, 0.26, 0.12], BONE, { seg: 14, rings: 6 }); B.ell([0, 0, -0.03], [0.1, 0.12, 0.1], VOID, { seg: 10, rings: 4 }); return B.done(); })();
    out.bone = (() => { const B = Bd(); B.tube([0, 0, 0], [1, 0, 0], 0.068, 0.056, BONE, { seg: 7 }); B.sph([0, 0, 0], 0.095, BONE, 8); B.sph([1, 0, 0], 0.085, BONE, 8); return B.done(); })();
    out.foot = Bd().box([0.08, 0, 0], [0.13, 0.07, 0.04], 0.03, BONE).done();
    out.hand = Bd().box([0, 0, 0], [0.06, 0.05, 0.06], 0.03, BONE).done();
    out.ember = Bd().sph([0, 0, 0], 0.12, LITE, 10).done();
    Object.assign(out, extra(Bd)); return out; }); }
  /* the frame posed: returns the parts and its joints (the shoulders, the head) for the outfit; lean forward + */
  function skelBody(ph, o2) { const L = [], walk = o2.still ? 0 : Math.sin(ph * TAU), bz = 1.32 + (o2.still ? 0 : Math.abs(Math.cos(ph * TAU)) * 0.04), lean = o2.lean || 0, tw = o2.twist || 0;
    const hip = [0, 0, bz], TR = mm(rz(tw), ry(-lean)), chest = vadd(hip, at3(TR, [0, 0, 0.95])), neck = vadd(hip, at3(TR, [0, 0, 1.22]));
    L.push(P('pelvis', hip, rz(tw * 0.4), { wear: 0.4 }), seg('spine', hip, neck, { wear: 0.3 }), P('ribs', vadd(hip, at3(TR, [0, 0, 1.05])), TR, { wear: 0.5 }), P('ember', vadd(hip, at3(TR, [0.02, 0, 0.8])), I3(), { kind: 3, glow: 0.4, outline: false, al: 0.0 }));
    const sh = s => vadd(chest, at3(TR, [0, 0.34 * s, 0.16]));
    L.push(seg('clav', sh(-1), sh(1), { sc: [1, 1, 1] }));
    for (const s of [1, -1]) { const st = walk * 0.32 * s, h = vadd(hip, [0, 0.17 * s, -0.04]), kn = vadd(h, [st * 0.5 + 0.08, 0.03 * s, -0.62]), ft = vadd(kn, [st - 0.02, 0.02 * s, -0.62 + Math.max(0, -walk * s) * 0.12]);
      L.push(seg('bone', h, kn, { wear: 0.2 }), seg('bone', kn, ft, { wear: 0.6, sc: [vlen(vsub(ft, kn)), 0.9, 0.9] }), P('foot', vadd(ft, [0, 0, -0.04]), I3(), { wear: 0.5 })); }
    const HR = mm(TR, mm(ry(o2.nod || 0), rz(o2.look || 0))), hc = vadd(neck, at3(HR, [0.02, 0, 0.3]));
    L.push(P('skull', hc, HR, { wear: 0.2 }), P('jaw', vadd(hc, at3(HR, [0, 0, -0.16 - (o2.jaw || 0)])), HR, { wear: 0.7 }), P('nose', vadd(hc, at3(HR, [0.28, 0, -0.02])), HR, { outline: false }));
    const eyes = [], k = o2.eye || 0;
    for (const s of [1, -1]) { const ep = vadd(hc, at3(HR, [0.21, 0.11 * s, 0.07])); L.push(P('sock', ep, HR, { outline: false }), P('pupil', vadd(ep, at3(HR, [0.06, 0, 0])), I3(), { kind: 3, glow: 1, outline: false })); eyes.push([ep, 0.2 + 0.08 * k, EYE, 0.6 + 0.35 * k], [ep, 0.07, EYEH, 0.55]); }
    eyes.push([vadd(hip, at3(TR, [0.05, 0, 0.8])), 0.42, EYE, 0.16 + 0.1 * k]);
    return { L, sh: [sh(1), sh(-1)], hip, chest, hc, HR, TR, halos: eyes }; }
  const arm = (L, a, e, h, ex) => { L.push(seg('bone', a, e, Object.assign({ sc: [vlen(vsub(e, a)), 0.85, 0.85], wear: 0.3 }, ex || {})), seg('bone', e, h, Object.assign({ sc: [vlen(vsub(h, e)), 0.75, 0.75], wear: 0.7 }, ex || {})), P('hand', h, I3())); };
  /* a heap of bones round the skull (both outfits' 'pile') */
  const PILE = [[-0.45, 0.25, 0.4, 0.6], [0.4, -0.22, -0.5, 0.58], [0.05, 0.4, 1.4, 0.5], [-0.22, -0.32, 2.3, 0.52], [0.32, 0.28, 0.9, 0.44], [-0.55, -0.05, -1.1, 0.46], [0.55, 0.05, 2.0, 0.4], [-0.1, -0.5, 0.2, 0.42]];
  function pilePose(ph) { const L = []; PILE.forEach(([x, y, a, l], i) => { const p = [x, y, 0.07 + (i % 3) * 0.05], d = [Math.cos(a) * l, Math.sin(a) * l, (i % 2 ? 0.05 : -0.03)]; L.push(seg('bone', vsub(p, vmul(d, 0.5)), vadd(p, vmul(d, 0.5)), { sc: [l, 1, 1], wear: 0.2 + i * 0.12 })); });
    L.push(P('ribs', [0.1, -0.1, 0.18], mm(ry(1.35), rz(0.6)), { wear: 0.4 }), P('pelvis', [-0.35, 0.1, 0.12], rx(0.5), { wear: 0.6 }));
    const HR = mm(rz(0.5), ry(-0.25)), hc = [0.05, 0.05, 0.3]; L.push(P('skull', hc, HR, { wear: 0.2 }), P('jaw', vadd(hc, at3(HR, [0, 0, -0.17])), mm(HR, ry(0.25)), { wear: 0.7 }));
    const fl = 0.5 + 0.5 * Math.sin(ph * TAU), H = [];
    for (const s of [1, -1]) { const ep = vadd(hc, at3(HR, [0.21, 0.11 * s, 0.07])); L.push(P('sock', ep, HR, { outline: false })); H.push([ep, 0.14, EYE, 0.25 + 0.25 * fl]); }
    return { parts: L, halos: H, shadow: [1.0, 0.36, 0.3] }; }
  DEF.skelwar = { ext: 3.0, k: 1.12, nf: 6, faced: true, modes: ['', 'raise', 'cut', 'pile'], foot: 0.92, head: 0.85,
    G: skelModel('skelwar', Bd => ({
      blade: (() => { const B = Bd(); plate(B, [[0.0, -0.05], [0.35, -0.08], [0.8, -0.06], [1.15, 0.02], [1.42, 0.2], [1.28, 0.12], [0.95, 0.07], [0.5, 0.07], [0.0, 0.05]], 0.022, STEEL, 0.012); return B.done(); })(),
      hilt: (() => { const B = Bd(); B.box([0, 0, 0], [0.03, 0.12, 0.05], 0.02, GOLD); B.tube([-0.26, 0, 0], [0, 0, 0], 0.035, 0.035, WOOD, { seg: 6 }); B.sph([-0.29, 0, 0], 0.05, GOLD, 8); return B.done(); })(),
      wrap: (() => { const B = Bd(); upLathe(B, [[-0.4, 0.3], [-0.22, 0.31], [-0.04, 0.27], [0.08, 0.23]], CLOTH, { seg: 16 }); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.3; B.push([Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [Math.cos(a) * 0.29, Math.sin(a) * 0.29, -0.38]); plate(B, [[0, 0.04], [0.06, -0.16], [0.02, -0.4], [-0.03, -0.24], [-0.06, -0.3], [-0.05, 0.04]], 0.1 + (i % 2) * 0.03, CLOTH, 0.01); B.pop(); } return B.done(); })() })),
    pose(ph, md) { if (md === 'pile') return pilePose(ph);
      const raise = md === 'raise' ? 1 : 0, cut = md === 'cut' ? 1 : 0, Bd = skelBody(ph, { lean: raise * -0.12 + cut * 0.28, twist: raise * 0.35 - cut * 0.45, nod: cut * 0.15, eye: raise + cut, jaw: cut * 0.06 + Math.max(0, Math.sin(ph * TAU * 2)) * 0.03, still: raise || cut }), L = Bd.L, [sr, sl] = Bd.sh;
      L.push(P('wrap', vadd(Bd.hip, [0, 0, 0.06]), rz(0), { wear: 0.5 }));
      // the off arm (its left, -y) hangs and swings; the sword arm (+y)
      const sw = Math.sin(ph * TAU) * 0.15 * (raise || cut ? 0 : 1); arm(L, sl, vadd(sl, [-0.08 - sw, -0.1, -0.5]), vadd(sl, [0.12 - sw, -0.12, -0.95]));
      let el, hd, bR;
      if (raise) { el = vadd(sr, [-0.05, 0.12, 0.5]); hd = vadd(sr, [0.05, 0.02, 1.0]); bR = frameXZ([-0.55, 0.1, 0.85], [0, 1, 0]); }
      else if (cut) { el = vadd(sr, [0.45, 0.25, -0.2]); hd = vadd(sr, [0.95, 0.1, -0.45]); bR = frameXZ([0.85, -0.45, -0.15], [0, 0, 1]); }
      else { el = vadd(sr, [0.12, 0.12, -0.48]); hd = vadd(sr, [0.55, 0.12, -0.7]); bR = frameXZ([0.75, 0.05, 0.62], [0, 1, 0]); }
      arm(L, sr, el, hd); L.push(P('hilt', hd, bR, { wear: 0.4 }), P('blade', hd, bR, { wear: 0.6, glow2: cut * 0.25 }));
      const H = Bd.halos.slice(); if (raise || cut) H.push([vadd(hd, at3(bR, [0.8, 0, 0.05])), 0.6, EYE, 0.22 + raise * 0.25]);
      return { parts: L, halos: H, shadow: [0.85, 0.3, 0.3] }; } };
  DEF.skelarcher = { ext: 2.4, k: 1.22, nf: 6, faced: true, modes: ['', 'draw', 'pile'], foot: 0.92, head: 0.85,
    G: skelModel('skelarcher', Bd => ({
      hood: (() => { const B = Bd(); B.ell([0, 0, 0], [0.35, 0.34, 0.38], CLOTH, { seg: 18, rings: 8, th0: 0, th1: Math.PI * 0.62 }); plate(B, [[-0.1, -0.05], [0.2, -0.3], [0.0, -0.62], [-0.3, -0.55], [-0.36, -0.1]], 0.3, CLOTH, 0.03); return B.done(); })(),
      cape: (() => { const B = Bd(); plate(B, [[0, 0.1], [0.06, -0.35], [0.02, -0.62], [-0.05, -0.52], [-0.08, -0.7], [-0.11, -0.42], [-0.1, 0.1]], 0.22, CLOTH, 0.02); return B.done(); })(),
      bow: (() => { const B = Bd(); const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10, z = (u - 0.5) * 1.5, x = 0.22 * Math.cos((u - 0.5) * Math.PI) - 0.06 * Math.cos((u - 0.5) * TAU * 1.5) * 0; pts.push([x, 0, z]); }
        for (let i = 0; i < 10; i++) B.tube(pts[i], pts[i + 1], 0.04 - Math.abs(i - 4.5) * 0.004, 0.04 - Math.abs(i - 3.5) * 0.004, WOOD, { seg: 6 }); B.box([0.22, 0, 0], [0.03, 0.045, 0.09], 0.02, CLOTH); return B.done(); })(),
      string: Bd().tube([0, 0, 0], [1, 0, 0], 0.008, 0.008, BONE, { seg: 4 }).done(),
      arrow: (() => { const B = Bd(); B.tube([0, 0, 0], [0.95, 0, 0], 0.016, 0.016, WOOD, { seg: 5 }); B.crystal([0.92, 0, 0], [1.1, 0, 0], 0.045, LITE, { n: 4 }); plate(B, [[0.0, 0.0], [0.14, 0.06], [0.04, 0.0]], 0.004, BONE, 0.002); return B.done(); })() })),
    pose(ph, md) { if (md === 'pile') return pilePose(ph);
      const draw = md === 'draw' ? 1 : 0, Bd = skelBody(ph, { lean: draw * -0.05, twist: draw * -0.5, eye: draw, still: draw, look: draw * 0.4 }), L = Bd.L, [sr, sl] = Bd.sh;
      L.push(P('hood', vadd(Bd.hc, at3(Bd.HR, [-0.02, 0, 0.05])), Bd.HR, { wear: 0.4 }), P('cape', vadd(Bd.chest, at3(Bd.TR, [-0.2, 0, 0.18])), Bd.TR, { wear: 0.6 }));
      // the bow hand (its left, -y) held out in front; the string hand at its cheek when drawing
      const bh = draw ? vadd(Bd.chest, at3(Bd.TR, [0.85, -0.2, 0.15])) : vadd(sl, [0.42, -0.05, -0.45]);
      arm(L, sl, draw ? vadd(sl, at3(Bd.TR, [0.42, -0.08, 0.0])) : vadd(sl, [0.15, -0.1, -0.35]), bh);
      const BR = draw ? mm(Bd.TR, I3()) : mm(rz(0.15), ry(-0.5));
      L.push(P('bow', vadd(bh, at3(BR, [-0.22, 0, 0])), BR, { wear: 0.5 }));
      const top = vadd(bh, at3(BR, [-0.22, 0, 0.75])), bot = vadd(bh, at3(BR, [-0.22, 0, -0.75]));
      if (draw) { const nock = vadd(Bd.chest, at3(Bd.TR, [0.12, -0.12, 0.22])); arm(L, sr, vadd(sr, at3(Bd.TR, [0.05, 0.12, -0.25])), nock);
        L.push(seg('string', top, nock), seg('string', nock, bot), P('arrow', nock, frameXZ(vsub(bh, nock), [0, 0, 1]), { kind: 3, glow: 1.4, sc: [vlen(vsub(bh, nock)) / 0.85, 1, 1] }));
        const tip = vadd(nock, vmul(vnrm(vsub(bh, nock)), vlen(vsub(bh, nock)) * 1.28)); const H = Bd.halos.slice(); H.push([tip, 0.4, EYE, 0.75], [tip, 0.14, EYEH, 0.7]); return { parts: L, halos: H, shadow: [0.85, 0.3, 0.3] }; }
      L.push(seg('string', top, bot));
      const sw = Math.sin(ph * TAU) * 0.12; arm(L, sr, vadd(sr, [-0.05 + sw, 0.12, -0.48]), vadd(sr, [0.1 + sw, 0.14, -0.92]));
      return { parts: L, halos: Bd.halos, shadow: [0.85, 0.3, 0.3] }; } };
  const TYPES = Object.keys(DEF);

  /* ======================= baking a sprite frame ======================= */
  let CUR_BIO = null, ACT = null, ACTT = -1e9;
  const gameBio = () => { try { const D = typeof arc !== 'undefined' && arc && arc.game && arc.game._dbg; return D && D.F ? D.F.biome : null; } catch (e) { return null; } };
  function bio() { return CUR_BIO || gameBio() || 'dunes'; }
  function active() { const t = nowMs(); if (t - ACTT < 250 && ACT != null) return ACT; ACTT = t; const b = CUR_BIO || gameBio(); ACT = !!b && !!LANDS[b] && glBase(); return ACT; }
  const ST = { baked: 0, ms: 0, prov: 0, over: {}, lazy: 0 };
  const BW = { t: -1e9, n: 0, ms: 0 }, PROV = [];
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  function budget() { const t = nowMs(); if (t - BW.t > 14) { BW.t = t; BW.n = 0; BW.ms = 0; flushProv(); } return !playing() || win('__DB_NOBUDGET') === 1 || (BW.n < 2 && BW.ms < 4); }
  let PRAF = 0;
  function provTick() { if (PRAF || typeof requestAnimationFrame !== 'function') return; const f = () => { PRAF = 0; if (!PROV.length) return; if (nowMs() - BW.t > 14) { BW.t = nowMs(); BW.n = 0; BW.ms = 0; flushProv(); } if (PROV.length) PRAF = requestAnimationFrame(f); }; PRAF = requestAnimationFrame(f); }
  function flushProv() { const MC = DunArt.monCache; for (let i = 0; i < 2 && PROV.length; i++) { const k = PROV.shift(); if (MC) { MC.delete(k); MC.delete(k + '|f'); } } }
  /* render type's frame ph in mode md0 ('<' at its end: facing left) into the sprite canvas c; false: the caller paints 2D */
  function bake(c, type, r, ph, o) {
    const D = DEF[type], md0 = (o && o.mode) || '', left = md0.charCodeAt(md0.length - 1) === 60, md = left ? md0.slice(0, -1) : md0;
    if (!D || !active() || !D.G.on()) return false;
    if (!budget()) { ST.prov++; provTick(); PROV.push(type + '|' + r + '|' + Math.round(ph * ((DunArt.NF && DunArt.NF[type]) || 4)) + '|' + (o && o.color) + '|' + md0); return false; }
    const t0 = nowMs(); let ok = false;
    try { const Ps = D.pose(ph, D.modes.indexOf(md) >= 0 ? md : ''), head = D.faced ? (left ? Math.PI - (D.head || 0.4) : (D.head || 0.4)) : 0, rk = r * (D.k || 1), V = { k: rk, Rh: rz(head + (D.yaw || 0)), X0: 0, Y0: D.foot * r }, sh = Ps.shadow;
      if (sh) blob(c, 0, V.Y0, sh[0] * rk * 1.05, sh[1] * rk * 1.05, sh[2]);
      ok = glPass(c, V, Ps.parts, { light: LANDS[bio()] ? bio() : 'dunes', t: ph * 10, res: lowFx() ? 0.8 : 1, outline: 1.1 }, D.G);
      if (ok) { halos(c, V, Ps.halos); const half = c.canvas ? c.canvas.width / 2 : 0, b = D.G.box; if (half && b) { const ov = Math.max(-b[0], b[2], -b[1], b[3]) / half; if (ov > (ST.over[type] || 0)) ST.over[type] = +ov.toFixed(2); } }
    } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('DUNE_BROOD bake ' + type, e); ok = false; }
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
  /* 20b's drawMon: does this type have its own left-facing frames? (chained with any rift's earlier answer) */
  function ensureFaced() { const f0 = DunArt.FACED; if (f0 && f0.__dub) return; const f = t => { const D = DEF[t]; if (D) return !!(D.faced && active()); return !!(f0 && f0(t)); }; f.__dub = 1; DunArt.FACED = f; }
  ensureFaced();

  /* ======================= warming on the loading screen, and letting go ======================= */
  const KEEP = new Set(TYPES);
  const STAGE_TYPES = { 'The Grub Mounds': ['grub', 'manta'] };
  function preload(Pp) {
    try { CUR_BIO = Pp && Pp.F && Pp.F.biome || null; ACTT = -1e9; } catch (e) { CUR_BIO = null; }
    ensureFaced(); if (typeof DUN_MONS !== 'undefined' && DUN_MONS && DUN_MONS.on()) return []; /* v650 HD: the brood is drawn from its new models (345b): none of these is made */ if (!active()) return [];
    const want = new Map(), add = (t, rpx, col) => { if (!DEF[t] || !(rpx > 0) || !MON[t]) return; const key = t + '|' + Math.max(4, Math.round(rpx)) + '|' + (col || MON[t].color); if (!want.has(key)) want.set(key, [t, rpx, col || MON[t].color]); };
    for (const m of (Pp.mons || []).concat(Pp.reserve || [])) if (m && !m.dead && !m.boss && !m.fiend && DEF[m.type]) { add(m.type, m.r * Pp.T * Pp.k, m.color); if (m.type === 'manta' && Pp.monPx) add('grub', Pp.monPx('grub')); }   // (a manta calls grubs)
    const nm = Pp.S && (Pp.S.name || Pp.S.goal); if (Pp.monPx) for (const t of STAGE_TYPES[nm] || []) add(t, Pp.monPx(t));
    const jobs = [];
    jobs.push(() => { for (const t of new Set([...want.values()].map(w => w[0]))) DEF[t].G.on(); });
    for (const [t, rpx, col] of want.values()) { const D = DEF[t], nf = D.nf || 4; for (const md of D.modes) for (const lf of D.faced && md !== 'pile' ? [false, true] : [false]) jobs.push(() => { for (let f = 0; f < nf; f++) DunArt.monSprite(t, rpx, (f + 0.5) / nf, col, lf ? md + '<' : md, false); }); }
    return jobs;
  }
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.dunes; if (Rf) { const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ }
  function mem() { const MC = DunArt.monCache, by = {}; let px = 0, n = 0; if (MC) for (const [k, s] of MC) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t) || !s || !s.cv) continue; const p = s.cv.width * s.cv.height; px += p; n++; by[t] = (by[t] || 0) + p; }
    const MB = {}; for (const t in by) MB[t] = +(by[t] * 4 / 1048576).toFixed(2); return { n, px, MB: +(px * 4 / 1048576).toFixed(2), by: MB }; }
  let REL_N = 0;
  function release() { const MC = DunArt.monCache; if (MC) for (const k of [...MC.keys()]) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t)) continue; const s = MC.get(k); MC.delete(k); if (s && s.cv && s.cv.width > 1) { s.cv.width = 1; s.cv.height = 1; } }
    for (const G of MODELS) if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]);
    PROV.length = 0; if (PRAF && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(PRAF); PRAF = 0; CUR_BIO = null; ACT = null; ACTT = -1e9; REL_N++; }
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(release); } catch (e) { /* (no rift hook) */ }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__dbRel) { const c0 = GD.create; GD.__dbRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  return { DEF, TYPES, LIGHT, bake, preload, release, mem, active, get stats() { return Object.assign({ prov: PROV.length, models: MODELS.map(G => ({ name: G.name, tris: G.tris, meshMs: +G.meshMs.toFixed(1), passMs: +G.ms.toFixed(2), n: G.n })), released: REL_N, bio: bio() }, ST); }, get bio() { return bio(); }, set bio(v) { CUR_BIO = v; ACTT = -1e9; }, env: () => ({ DunArt, MON, BIOMES }) };
})();
if (typeof window !== 'undefined') window.DUNE_BROOD = DUNE_BROOD;
