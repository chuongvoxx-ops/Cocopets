/* ---------- Gate 08, Pisces: the Silverline Basin's GPU pieces (PISCES_GL; the gate's rules are 20zj's) ----------
   Rift 08's moon-castle look rebuilt as GPU models and GPU light, drawn from the same numbers as the gate's rules:
   THE DAIS (Leviathan's arena: a GLM model, materials PG-PISCES-MAT 2400..2419 in 20k5uz, rendered ONCE a zoom into a grid of pictures
     laid under everything, as Cthulhu's platform): white moon-marble in rings of bevelled slabs, a lapis band of carved waves in gold, the
     Pisces sign at the centre in moonstone (lit) with two pearl fish circling it, the outer gold ring and its silver beads, frost creeping
     in from the rim; a polished silver trim; the rim's face (dressed courses, a frieze of fish, rime) with icicles hanging from it and
     frost crusts on the lip (the Glacial Sovereign's cold). Nothing tall stands at its rim: the whale has open sky round it.
   THE KERB (the trial's starlit pool): the same marble round the pool's edge, its lapis band of waves right at the water, the silver
     lip, its face dropping into the water.
   THE FISH (GLM models baked once a scale into sprites, drawn turned along their leaps): the star-fish (pearl-silver scales, a dark blue
     back, star points glowing in its flank, silvery fins), the golden knot-fish, the eclipse eel (violet-black, an oily violet sheen).
   THE LIGHT (the shared GPU painter, NIDHOGG_MOVES.FGFX, kinds PG-FX 1280..1289 in 20k6h): the pool's starlight, the landing ripples,
     the reflection's stars and cords, splashes and ice bursts, the eels' eclipse marks, Leviathan's frost wedges, the dais's runes, the
     leaps' trails (fx.*: each takes a quad function q(kind, x, y, ux, uy, vx, vy, col, a, q0, q1, q2) in the canvas's own coordinates).
   Without WebGL (or a software rasteriser unless window.__PIS_GL = 1, or __PIS_GL = 0) dais(), kerb() and fish() answer false and the
   gate draws its 2D art; fx is used only when the painter is usable. lowFx: coarser meshes, smaller pictures. Everything is let go when
   the dungeon closes (release). */
var PISCES_GL = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, HAS_W = typeof window !== 'undefined';
  const win = k => { try { return HAS_W ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u;
  const rnd = s => { let q = (Math.abs(Math.round(s)) * 9301 + 49297) % 233280 || 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const vnrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const ZK = 0.695, CW = [0, 0.6945, 0.7195], WL = 1.25, DZ = 2.2;   // (as Cthulhu's platform: the view's height scale and direction; WL the face's depth below the top)
  const STATS = { gl: 0, bakeMs: 0, tiles: 0, tilePx: 0, sprites: 0, spritePx: 0, key: '', fails: 0, log: [] };

  /* ======================= the GPU: a pass, its budget in play, three failures and it stops trying ======================= */
  let NOGL = false, FAILS = 0, FAILT = 0;
  function failed() { const t = nowMs(); STATS.fails++; if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || win('__PIS_GL') === 0 || typeof GLM === 'undefined' || typeof document === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__PIS_GL') !== 1) return false; } catch (e) { return false; } return true; }
  const NMv = () => (typeof NIDHOGG_MOVES !== 'undefined' ? NIDHOGG_MOVES : (HAS_W ? window.NIDHOGG_MOVES : null));
  function fxOn() { if (win('__PIS_GL') === 0 || win('__PIS_FX') === 0) return false; try { const N = NMv(); return !!(N && N.FGFX && N.FGFX.usable()); } catch (e) { return false; } }
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  const BW = { t: -1e9, n: 0 }; function budget() { const t = nowMs(); if (t - BW.t > 16) { BW.t = t; BW.n = 0; } return !playing() || win('__PIS_NOBUDGET') === 1 || BW.n < 1; }
  const ID = { TOP: 2400, SIL: 2400.1, MST: 2400.2, FACE: 2400.3, ICE: 2400.4, STAR: 2401, FIN: 2401.1, KNOT: 2401.2, EEL: 2401.3, EYE: 2401.4, WATER: 2402 };
  const LT = { key: [1.12, 1.15, 1.26], rim: [0.45, 0.72, 1.0], lk: vnrm([-0.5, 0.3, 0.8]), ls: vnrm([-0.35, 0.55, 0.76]), lr: vnrm([0.45, -0.7, -0.4]) };
  function pass(items, Pj, x0, y0, W, H, o) { o = o || {};
    const S = { px: Pj.px, py: Pj.py, pd: Pj.pd, cl: [2 * Pj.s / W, -2 * x0 / W - 1, -2 * Pj.s / H, 1 + 2 * y0 / H], v: Pj.v, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: Pj.up, low: lowFx(), rim: o.rim || LT.rim, amb: o.amb || LT.key, t: 1.7,
      outline: o.outline || 0, outlineCol: [0.02, 0.03, 0.08], keep: 2 };
    const its = items.map(it => ({ mesh: it.mesh, R0: new Float32Array(it.R[0]), R1: new Float32Array(it.R[1]), R2: new Float32Array(it.R[2]), T: new Float32Array(it.o || [0, 0, 0]), alpha: 1, glow: it.glow || 0, glow2: 0, spill: it.spill || 0, kind: it.kind || 0, wear: it.wear == null ? 0.4 : it.wear, fx: 0, outline: it.outline }));
    let cvs = null; try { cvs = GLM.render(W, H, S, its); } catch (e) { cvs = null; failed(); if (typeof console !== 'undefined') console.warn('Pisces gate: pass', e); }
    return cvs; }
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const copy = (cvs, W, H) => { const cv = mkc(W, H); cv.getContext('2d').drawImage(cvs, 0, 0, W, H, 0, 0, W, H); return cv; };
  const MESH = {}; let MESHQ = 0;
  function mesh(name, build) { if (!glBase()) return null; const q = lowFx() ? 0.65 : 1; if (MESHQ !== q) { freeMeshes(); MESHQ = q; } let m = MESH[name]; if (m === null) return null; if (m) return m;
    try { m = build(q); } catch (e) { m = null; NOGL = true; if (typeof console !== 'undefined') console.warn('Pisces gate: mesh ' + name, e); } MESH[name] = m; return m; }
  function freeMeshes() { for (const k in MESH) { const m = MESH[k]; if (m && typeof GLM !== 'undefined' && GLM.free) GLM.free(m); delete MESH[k]; } }

  /* ======================= THE DAIS and THE KERB (one builder: a ring of marble from ri to the top's edge RT, its face, its ice) ======================= */
  /* g: { ri (0 a full disc), RT (the top's edge), face (its depth), ice (icicles 0..1), seed } */
  function ringMesh(q, g) { const B = GLM.builder(1), nu = Math.round((g.ri ? 160 : 220) * q), RTR = g.RT - 0.36, R = rnd(g.seed || 77);
    const band = (prof, flip) => { for (let j = 0; j < prof.length - 1; j++) { const A = prof[j], Bp = prof[j + 1];
      B.surf((u, v) => { const th = u * TAU, r = lerp(A.r, Bp.r, v), z = lerp(A.z, Bp.z, v); return [Math.cos(th) * r, Math.sin(th) * r, z]; }, nu, A.rows || 1, () => A.m, { e: () => A.e || 0, flip }); } };
    // the top (a full disc from its centre, or a ring from ri), the silver trim, the face down to the water or the void
    if (g.ri) { band([{ r: g.ri, z: -0.06, m: ID.SIL, e: 1 }, { r: g.ri + 0.1, z: 0, m: ID.SIL, e: 1 }, { r: g.ri + 0.14, z: 0, m: ID.TOP, rows: 4 }, { r: RTR, z: 0, m: ID.TOP }], true);
      band([{ r: g.ri - 0.02, z: -g.face, m: ID.FACE, rows: 6 }, { r: g.ri, z: -0.06, m: ID.FACE }], true);
      band([{ r: 0.03, z: -0.42, m: ID.WATER, rows: 10 }, { r: g.ri - 0.01, z: -0.42, m: ID.WATER }], true); }   // (the pool's still water, the starlight's own light laid over it)
    else band([{ r: 0.04, z: 0, m: ID.TOP, rows: Math.round(36 * q) }, { r: RTR, z: 0, m: ID.TOP }], true);
    band([{ r: RTR, z: 0, m: ID.SIL, e: 1 }, { r: g.RT - 0.06, z: 0.02, m: ID.SIL, e: 1 }, { r: g.RT, z: -0.08, m: ID.SIL, e: 1 }, { r: g.RT + 0.04, z: -0.2, m: ID.FACE, rows: 8 }, { r: g.RT + 0.08, z: -g.face, m: ID.FACE }], true);
    const onFace = (th, z, out) => { const r = g.RT + 0.08 + (out || 0); return [Math.cos(th) * r, Math.sin(th) * r, z]; };
    // icicles hanging from under the silver lip and from the face's foot, thicker on the south (the side seen); frost crusts on the lip
    if (g.ice > 0) { const nI = Math.round(150 * q * g.ice); for (let i = 0; i < nI; i++) { const th = R() < 0.8 ? 0.05 + R() * (PI - 0.1) : R() * TAU, top = R() < 0.55 ? -0.2 : -g.face + 0.05, len = 0.18 + Math.pow(R(), 2) * (top > -0.3 ? 0.55 : 0.9), w = 0.035 + R() * 0.05;
        const a = onFace(th, top, 0.02), b = onFace(th + (R() - 0.5) * 0.004, top - len, 0.04); B.crystal(a, b, w, ID.ICE, { n: 5, seed: i, belly: 0.25 }); }
      const nC = Math.round(46 * q * g.ice); for (let i = 0; i < nC; i++) { const th = R() * TAU, r = g.RT - 0.12 - R() * 0.2, s = 0.05 + R() * 0.07, c = Math.cos(th), sn = Math.sin(th); B.push([-sn, c, 0], [c, sn, 0], [0, 0, 1], [c * r, sn * r, -0.01]); B.ell([0, 0, 0], [s * 2.4, s, s * 0.3], ID.ICE, { seg: 8, rings: 3, th1: PI / 2 });  B.pop(); }   /* (rime along the lip, lying flat) */ }
    return B.done(); }
  /* a set of picture tiles of a ring's top view (z rising up the screen by ZK), made a tile a frame in play (all at once on the loading
     screen); kept across zooms unless the scale wants to change by more than 40% */
  function newSet() { return { key: '', s: 0, g: null, tiles: [], x0: 0, y0: 0, n: 0, tw: 0, th: 0, steps: null, i: 0, done: false, next: null, low: false }; }
  const SETS = { dais: newSet(), kerb: newSet() };
  function tilesFree(P) { for (const t of P.tiles) if (t && t.cv) { STATS.tilePx = Math.max(0, STATS.tilePx - t.cv.width * t.cv.height); t.cv.width = t.cv.height = 1; } P.tiles = []; P.done = false; P.steps = null; P.key = ''; }
  const same = (a, b) => !!a && !!b && a.ri === b.ri && a.RT === b.RT && a.face === b.face && a.spill === b.spill;
  function setPrep(name, ppt, g, all) { if (!glBase()) return false; const PT = SETS[name], want = cl(Math.round(ppt * 0.85 / 4) * 4, 20, lowFx() ? 36 : 56);
    const cur = PT.done ? PT : null; let B = PT.next;
    if (cur && want / cur.s > 0.6 && want / cur.s < 1.4 && same(cur.g, g) && cur.low === lowFx()) { if (B) { tilesFree(B); PT.next = null; } return true; }
    if (!B || B.s !== want || !same(B.g, g) || B.low !== lowFx()) { if (B) tilesFree(B); B = PT.next = makeSet(name, want, g); }
    stepSet(B, all);
    if (B.done) { tilesFree(PT); Object.assign(PT, B, { next: null }); STATS.tiles = SETS.dais.tiles.filter(Boolean).length + SETS.kerb.tiles.filter(Boolean).length; STATS.key = name + ' s' + PT.s; }
    return PT.done; }
  function makeSet(name, s, g) { const M = g.RT + 0.5, X0 = -M, X1 = M, Y0 = -M, Y1 = M + g.face * ZK + 1.0, n = g.ri ? 3 : 4, P = Object.assign(newSet(), { key: name + 's' + s, s, g, low: lowFx(), x0: X0, y0: Y0, n, tw: (X1 - X0) / n, th: (Y1 - Y0) / n, steps: [] });
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) P.steps.push(() => { const tw = P.tw, th = P.th, cx = P.x0 + (i + 0.5) * tw, cy = P.y0 + (j + 0.5) * th, rad = Math.hypot(tw, th) / 2;
      const dC = Math.hypot(cx, Math.min(cy, Math.max(cy - (g.face + 1) * ZK, 0)));
      if (dC > M + rad) { P.tiles[j * n + i] = null; return; }   // (a tile wholly outside the ring and its face)
      const Me = mesh(name + g.RT + ':' + g.ri, q => ringMesh(q, g)); if (!Me) throw new Error('no ring mesh');
      const W = Math.ceil(tw * s), H = Math.ceil(th * s), px0 = (P.x0 + i * tw) * s, py0 = (P.y0 + j * th) * s;
      const Pj = { s, px: [1, 0, 0], py: [0, 1, -ZK], pd: CW, v: CW, up: [0, 0, 1] }, cvs = pass([{ mesh: Me, R: I3, o: [0, ZK * DZ, DZ], glow: 1, wear: g.seed * 0.01, spill: g.spill }], Pj, px0, py0, W, H);
      if (!cvs) throw new Error('ring pass'); P.tiles[j * n + i] = { cv: copy(cvs, W, H), x: P.x0 + i * tw, y: P.y0 + j * th }; STATS.tilePx += W * H; STATS.gl++; });
    P.steps.push(() => { P.done = true; }); if (STATS.log.length < 12) STATS.log.push(name + ' s' + s + (playing() ? ' in play' : ' loading')); return P; }
  function stepSet(P, all) { while (P.steps && P.i < P.steps.length) { if (!all && !budget()) break; BW.n++; const t0 = nowMs(); try { P.steps[P.i](); } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('Pisces gate: tile', e); tilesFree(P); P.steps = null; return; } STATS.bakeMs += nowMs() - t0; P.i++; if (!all) break; }
    if (P.steps && P.i >= P.steps.length) P.steps = null; }
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? cl(Math.hypot(m.a, m.b), 0.5, 4) : 1) * DRAWK.world /* v680 */; };
  function drawSet(c, X, name, cx, cy) { const PT = SETS[name], T = X.Tz(), W = X.W(), H = X.H();
    for (const tl of PT.tiles) { if (!tl) continue; const x = X.sx(cx + tl.x), y = X.sy(cy + tl.y), w = PT.tw * T, h = PT.th * T; if (x > W || y > H || x + w < 0 || y + h < 0) continue; c.drawImage(tl.cv, x, y, w + 0.5, h + 0.5); } }
  const daisG = r => ({ ri: 0, RT: +(r + 0.65).toFixed(2), face: WL, ice: 1, spill: r, seed: 41 });
  const kerbG = ri => ({ ri, RT: +(ri + 1.05).toFixed(2), face: 0.75, ice: 0.35, spill: +((ri + 0.42) / 0.52).toFixed(2), seed: 83 });
  // the dais under everything (centre cx, cy, walkable radius r): false while it is not ready (or without the GPU)
  function dais(c, X, cx, cy, r) { if (typeof document === 'undefined') return false; const T = X.Tz(), g = daisG(r), M = g.RT + 0.5, Xs = X.sx(cx), Ys = X.sy(cy);
    if (Xs + M * T < 0 || Xs - M * T > X.W() || Ys + (M + 2) * T < 0 || Ys - M * T > X.H()) return !!SETS.dais.done;   // (off screen: nothing to draw)
    let ok = false; try { ok = setPrep('dais', T * kOf(c), g, !playing()); } catch (e) { failed(); ok = false; } if (!ok) return false; drawSet(c, X, 'dais', cx, cy); return true; }
  function kerb(c, X, cx, cy, ri) { if (typeof document === 'undefined') return false; const T = X.Tz(), g = kerbG(ri), M = g.RT + 0.5, Xs = X.sx(cx), Ys = X.sy(cy);
    if (Xs + M * T < 0 || Xs - M * T > X.W() || Ys + (M + 2) * T < 0 || Ys - M * T > X.H()) return !!SETS.kerb.done;
    let ok = false; try { ok = setPrep('kerb', T * kOf(c), g, !playing()); } catch (e) { failed(); ok = false; } if (!ok) return false; drawSet(c, X, 'kerb', cx, cy); return true; }

  /* ======================= THE FISH (sprites baked once a scale) ======================= */
  // a fish along x (head at +x), z up: an ellipsoid body, a forked tail, a dorsal fin, two pectorals, eyes
  function fishMesh(q, body, fin, big) { const B = GLM.builder(q), L = big ? 0.62 : 0.5, H = big ? 0.25 : 0.2, Wd = big ? 0.2 : 0.16;
    B.ell([0, 0, 0], [L, Wd, H], body, { seg: 22, rings: 12, mf: (x, y, z) => body });
    const fin2 = (pts, o, frame) => { B.push(frame[0], frame[1], frame[2], o); B.prism(pts, -0.012, 0.012, fin, { b: 0.004 }); B.pop(); };
    // the tail (in the x-z plane), the dorsal fin, the pectorals
    fin2([[0, 0], [-0.34, 0.3], [-0.24, 0.02], [-0.36, -0.28]], [-L * 0.88, 0, 0], [[1, 0, 0], [0, 0, 1], [0, -1, 0]]);
    fin2([[0.16, 0], [-0.1, 0.17], [-0.26, 0.02]], [-0.02, 0, H * 0.88], [[1, 0, 0], [0, 0, 1], [0, -1, 0]]);
    for (const sy of [-1, 1]) fin2([[0, 0], [-0.2, 0.06], [-0.16, -0.08]], [L * 0.35, sy * Wd * 0.85, -H * 0.3], [[1, 0, 0], [0, sy * 0.5, -0.86], [0, 0.86 * sy, 0.5]]);
    for (const sy of [-1, 1]) B.ell([L * 0.66, sy * Wd * 0.62, H * 0.2], [0.05, 0.03, 0.05], ID.EYE, { seg: 10, rings: 6 });
    return B.done(); }
  function eelMesh(q) { const B = GLM.builder(q), N = 9; let p0 = null;
    for (let i = 0; i <= N; i++) { const u = i / N, x = 0.75 - u * 1.55, z = Math.sin(u * PI * 1.6) * 0.08, r = 0.1 * (1 - u * 0.75) + 0.02, p = [x, 0, z]; if (p0) B.tube(p0, p, p0[3] || r, r, ID.EEL, { seg: 10, cap0: i === 1 ? 'round' : false, cap1: i === N ? 'round' : false }); p0 = p; p0[3] = r; }
    B.ell([0.74, 0, 0.01], [0.13, 0.095, 0.085], ID.EEL, { seg: 14, rings: 8 });
    B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0.1, 0, 0.1]); B.prism([[0.4, 0], [-0.7, 0.07], [-0.9, 0]], -0.008, 0.008, ID.FIN, { b: 0.003 }); B.pop();
    for (const sy of [-1, 1]) B.ell([0.8, sy * 0.07, 0.035], [0.025, 0.016, 0.025], ID.EYE, { seg: 8, rings: 5 });
    return B.done(); }
  const FISH = { star: { build: q => fishMesh(q, ID.STAR, ID.FIN, false), kind: 0 }, knot: { build: q => fishMesh(q, ID.KNOT, ID.FIN, true), kind: 1 }, eel: { build: eelMesh, kind: 2 } };
  const SPR = { s: 0, low: false, pics: {}, queue: null };
  function sprFree() { for (const k in SPR.pics) { const p = SPR.pics[k]; if (p && p.cv) p.cv.width = p.cv.height = 1; } SPR.pics = {}; SPR.s = 0; STATS.spritePx = 0; }
  function sprBake(name, s) { const F = FISH[name], M = mesh('fish-' + name, F.build); if (!M) return null; const p = M.pos; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < p.length; i += 3) { const X = p[i], Y = p[i + 1] - p[i + 2] * ZK; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
    x0 -= 0.06; y0 -= 0.06; x1 += 0.06; y1 += 0.06; const W = Math.ceil((x1 - x0) * s), H = Math.ceil((y1 - y0) * s); if (!(W > 2 && H > 2) || W > 900 || H > 900) return null;
    const Pj = { s, px: [1, 0, 0], py: [0, 1, -ZK], pd: CW, v: CW, up: [0, 0, 1] }, cvs = pass([{ mesh: M, R: I3, o: [0, 0, 0], glow: 0.8, wear: F.kind * 0.31, kind: F.kind }], Pj, x0 * s, y0 * s, W, H, { outline: 0 });
    if (!cvs) return null; const cv = copy(cvs, W, H); STATS.gl++; STATS.sprites++; return { cv, ox: -x0 * s, oy: -y0 * s, s }; }
  function sprPrep(ppt, all) { if (!glBase()) return false; const want = cl(Math.round(ppt * 1.6 / 8) * 8, 24, lowFx() ? 64 : 112);
    if (SPR.s && SPR.low === lowFx() && want / SPR.s > 0.6 && want / SPR.s < 1.5 && !SPR.queue) return true;
    if (!SPR.queue || SPR.queue.s !== want) SPR.queue = { s: want, names: Object.keys(FISH), pics: {} };
    const Qd = SPR.queue; while (Qd.names.length) { if (!all && !budget()) break; BW.n++; const nm = Qd.names.shift(), t0 = nowMs(); let p = null; try { p = sprBake(nm, want); } catch (e) { failed(); p = null; } STATS.bakeMs += nowMs() - t0; if (!p) { SPR.queue = null; return false; } Qd.pics[nm] = p; if (!all) break; }
    if (!Qd.names.length) { sprFree(); SPR.pics = Qd.pics; SPR.s = want; SPR.low = lowFx(); SPR.queue = null; for (const k in SPR.pics) STATS.spritePx += SPR.pics[k].cv.width * SPR.pics[k].cv.height; }
    return !!SPR.s; }
  // a fish at (Xs, Ys) (its middle), T a tile in px, turned by ang (its head along it), scale k (1 = its model size in tiles)
  function fish(c, X, name, Xs, Ys, ang, k, alpha) { if (typeof document === 'undefined') return false; const T = X.Tz(); let ok = false; try { ok = sprPrep(T * kOf(c), !playing()); } catch (e) { failed(); ok = false; } if (!ok) return false;
    const P = SPR.pics[name]; if (!P) return false; const f = T * (k || 1) / P.s, flip = Math.cos(ang) < 0;
    c.save(); c.translate(Xs, Ys); c.rotate(flip ? ang - PI : ang); if (flip) c.scale(-1, 1); if (alpha != null) c.globalAlpha *= cl(alpha, 0, 1); c.drawImage(P.cv, -P.ox * f, -P.oy * f, P.cv.width * f, P.cv.height * f); c.restore(); return true; }

  /* ======================= THE LIGHT (the shared painter's quads, through the caller's q) ======================= */
  const fx = {
    pool(q, Xs, Ys, R, col, a, lit, sd, calm) { if (R > 1) q(1280, Xs, Ys, R, 0, 0, R, col, a, lit, sd || 0, calm ? 1 : 0); },
    ripple(q, Xs, Ys, R, col, a, u, mode, on) { if (R > 1) q(1281, Xs, Ys, R / 0.86, 0, 0, R / 0.86, col, a, u, 0, (mode || 0) + (on ? 10 : 0)); },
    cord(q, ax, ay, bx, by, hw, col, a, lit, sd) { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy); if (L < 0.5 || !(hw > 0.3)) return; const ux = dx / L, uy = dy / L, hl = L / 2 + hw; q(1282, (ax + bx) / 2, (ay + by) / 2, ux * hl, uy * hl, -uy * hw, ux * hw, col, a, lit, sd || 0, hl / hw); },
    star(q, Xs, Ys, R, col, a, lit, sd) { if (R > 0.5) q(1283, Xs, Ys, R, 0, 0, R, col, a, lit, sd || 0, 0); },
    burst(q, Xs, Ys, R, col, a, pg, mode, sd) { if (R > 1) q(1284, Xs, Ys, R, 0, 0, R, col, a, pg, sd || 0, mode || 0); },
    eclipse(q, Xs, Ys, R, a, u, sd) { if (R > 1) q(1285, Xs, Ys, R / 0.86, 0, 0, R / 0.86, '#7A5AA0', a, u, sd || 0, 0); },
    wedge(q, Xs, Ys, Ro, rin, ang, ha, stg, col, a) { if (!(Ro > 2)) return; const z = (Math.atan2(Math.sin(ang), Math.cos(ang)) + 4) + 10 * Math.round(cl(rin, 0, 0.99) * 100); q(1286, Xs, Ys, Ro, 0, 0, Ro, '#BFEFFF', a, stg, ha, z); q(1287, Xs, Ys, Ro, 0, 0, Ro, col || '#BFEFFF', a, stg, ha, z); },
    runes(q, Xs, Ys, R, col, a, k, spin) { if (R > 1) q(1288, Xs, Ys, R / 0.86, 0, 0, R / 0.86, col, a, k, 0, spin || 1); },
    trail(q, ax, ay, bx, by, hw, col, a, mode, sd) { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy); if (L < 1 || !(hw > 0.3)) return; const ux = dx / L, uy = dy / L, hl = L / 2 + hw; q(1289, (ax + bx) / 2, (ay + by) / 2, ux * hl, uy * hl, -uy * hw, ux * hw, col, a, mode || 0, sd || 0, hl / hw); },
  };

  /* ======================= the loading screen, the release ======================= */
  function preload(Pp, o) { const jobs = []; if (!glBase()) return jobs; let ppt = 30; try { ppt = (Pp.T || Pp.Tz()) * kOf(Pp.c) * 0.6; } catch (e) {}
    for (let i = 0; i < 18; i++) jobs.push(() => { try { if (o && o.kerb) setPrep('kerb', ppt, kerbG(o.kerb), false); if (o && o.dais) setPrep('dais', ppt, daisG(o.dais), false); } catch (e) {} });
    for (let i = 0; i < 4; i++) jobs.push(() => { try { sprPrep(ppt, false); } catch (e) {} });
    return jobs; }
  function release() { for (const k in SETS) { const P = SETS[k]; tilesFree(P); if (P.next) { tilesFree(P.next); P.next = null; } } sprFree(); SPR.queue = null; freeMeshes(); STATS.tilePx = 0; }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__pisglRel) { const c0 = GD.create; GD.__pisglRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { if (SETS.dais.tiles.length || SETS.kerb.tiles.length || SPR.s) release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }

  const API = { glBase, fxOn, dais, kerb, fish, fx, preload, release, ID, STATS, test: { SETS, SPR, daisG, kerbG, ringMesh, fishMesh, eelMesh } };
  if (HAS_W) window.PISCES_GL = API;
  return API;
})();
