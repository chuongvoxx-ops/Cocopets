/* ---------- (R13 CA) R13_CTHU_ARENA: Cthulhu's arena rebuilt (the user: "it looks like a placeholder still"; docs/RIFT13-BRIEF.md 8 and
   the final encounter) ----------
   The pet has landed on the UNDERSIDE of the Hall of Three Doors' dais, expanded into a broad platform standing in an ancient ocean:
   THE PLATFORM (a GLM model, materials CA-CTHU-ARENA-MAT 2040..2059 in 20k5uz, rendered ONCE a zoom into a grid of pictures laid under
     everything, as the hall's dais): wet black-green slabs in rings with bevelled seams, the twelve gold seal lines and three gold rings
     of the old dais as worn inlays, jade swirls, worn tentacle relief in the outer band, the carved seal at the centre (where the fight
     starts), barnacle crusts and puddles near the rim; the GLASS RIM (dark jade panes, gold joints, see-through) with the hall's three
     doors glimmering far below it, upside down (the old drawDoor, turned upright by the ending's T0.doorsUp); the bevelled gold trim,
     the rim's face (dressed courses, a carved glyph frieze, water running down, algae, barnacles and kelp at the waterline, coral) and
     the familiar chipped edge (here on the west, where the map's notch is).
   THE OCEAN (GAP_EXT.r13abyss's backdrop, in place of the stage's two flat pictures): violent water at the platform's waterline (two
     wave layers turning round the arena at different speeds, spiral foam arms drawn into the whirl, surf breaking round the rim, spray),
     colossal sunken ruins standing in the sea (broken fluted columns, a crooked arch, carved monoliths, a drowned idol's head: GPU models
     baked once into sprites, hazed with distance), the horizon folding up into a distorted storm sky (cloud bands, a vortex over his
     shoulders, lightning), and far off, as hazy echoes, Fear's hanging cliff town, Love's rainforest canopy, Sadness's drowned town and,
     past the south rim, the hall itself. Everything stands on rings round the arena's centre, its tops away from it (Rift 13's folded
     view), anchored to the world, so the arrival's roll turns it with the platform; the sky and its echoes move a little slower than the
     sea (parallax). The drowned obelisks of 20zzmc3 (r + 1.1 .. r + 2.2) keep their gap: every ruin stands at 16 tiles or more.
   The floor is kept calm and dark (its values well under the warnings' reds, cyans and golds); the lightning never flashes over it.
   Without WebGL (or __R13_GL = 0, or a software rasteriser unless __R13_GL = 1): the stage's own 2D platform, with this backdrop and its
   ruins painted in 2D. lowFx: one wave layer, fewer ruins, no spray or lightning flashes, coarser meshes. Reduced motion: nothing turns
   or flashes by itself. window.__CTHU_ARENA = 0: the arena exactly as before. Pictures and meshes are let go when the dungeon closes.
   API (global R13_CTHU_ARENA): drawGround(c, X, C, T0) -> drew the platform? (the stage then skips its own lines and rim), back(c, o, AR)
   -> drew the backdrop?, preload(P), release(), stats, test. */
var R13_CTHU_ARENA = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, HAS_W = typeof window !== 'undefined';
  const win = k => { try { return HAS_W ? window[k] : undefined; } catch (e) { return undefined; } };
  const off = () => win('__CTHU_ARENA') === 0;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const still = () => win('__R13_STILL') === 1 || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const calm = () => lowFx() || still();
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u, ease = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const hx = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (h, a) => { const q = hx(h); return `rgba(${q[0]},${q[1]},${q[2]},${cl(a, 0, 1).toFixed(3)})`; };
  const rnd = s => { let q = (Math.abs(Math.round(s)) * 9301 + 49297) % 233280 || 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? cl(Math.hypot(m.a, m.b), 0.5, 4) : 1) * DRAWK.world /* v680 */; };
  const angW = a => Math.atan2(Math.sin(a), Math.cos(a));
  const vnrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const ZK = 0.695, CW = [0, 0.6945, 0.7195], WL = 1.75, DZ = 2.2;   // (DZ: the platform moved along [0, ZK, 1], which the screen does not see, to keep its far rim inside GLM's depth range; ZK, CW: the view's height scale and direction, as the hall's; WL: the waterline, tiles below the top)
  const STATS = { gl: 0, flat: 0, bakeMs: 0, tiles: 0, tilePx: 0, key: '', ruins: '', ruinPx: 0, picPx: 0, ms: 0, backMs: 0, groundMs: 0, frames: 0, bolts: 0, spray: 0, log: [] };
  const COL = { GOLD: '#D9B35F', GOLD_HI: '#FFE2A0', TEAL: '#8FF0E4', FOAM: '#E8FFF8', SEA: '#0B3A40', DEEP: '#03141A' };

  /* ======================= the GPU (as the hall's: a pass, its budget in play, three failures and it stops trying) ======================= */
  let NOGL = false, FAILS = 0, FAILT = 0, GLWAIT = 0;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || off() || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__R13_GL') !== 1) return false; } catch (e) { return false; } return true; }
  function glPending() { if (NOGL || off() || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { const S = GLM.stats; if (S.failed || (S.soft && win('__R13_GL') !== 1)) return false; } catch (e) { return false; } const t = nowMs(); if (!GLWAIT) GLWAIT = t; return t - GLWAIT < 12000; }
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  const BW = { t: -1e9, n: 0 }; function budget() { const t = nowMs(); if (t - BW.t > 16) { BW.t = t; BW.n = 0; } return !playing() || win('__R13_NOBUDGET') === 1 || BW.n < 1; }
  const ID = { TOP: 2040, GLASS: 2040.1, GOLDT: 2040.2, RIMF: 2040.3, CHIP: 2040.4, ROCK: 2041, BARN: 2041.1, BARNO: 2041.2, KELP: 2041.3, CORAL: 2041.4,
    RUIN: 2042, CARV: 2042.1, BRK: 2042.2, RGOLD: 2042.3, WEED: 2042.4, IDOL: 2043, EYE: 2043.1, TENT: 2043.2, GLYPH: 2043.3 };
  const LT = { key: [0.66, 0.8, 0.92], rim: [0.22, 0.8, 0.76], lk: vnrm([-0.5, 0.32, 0.8]), ls: vnrm([-0.35, 0.55, 0.76]), lr: vnrm([0.45, -0.7, -0.4]) };
  function pass(items, Pj, x0, y0, W, H, o) { o = o || {};
    const S = { px: Pj.px, py: Pj.py, pd: Pj.pd, cl: [2 * Pj.s / W, -2 * x0 / W - 1, -2 * Pj.s / H, 1 + 2 * y0 / H], v: Pj.v, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: Pj.up, low: lowFx(), rim: o.rim || LT.rim, amb: o.amb || LT.key, t: 1.7,
      outline: o.outline || 0, outlineCol: [0.01, 0.02, 0.03], keep: 2 };
    const its = items.map(it => ({ mesh: it.mesh, R0: new Float32Array(it.R[0]), R1: new Float32Array(it.R[1]), R2: new Float32Array(it.R[2]), T: new Float32Array(it.o || [0, 0, 0]), alpha: 1, glow: it.glow || 0, glow2: 0, spill: it.spill || 0, kind: it.kind || 0, wear: it.wear == null ? 0.4 : it.wear, fx: 0, outline: it.outline }));
    let cvs = null; try { cvs = GLM.render(W, H, S, its); } catch (e) { cvs = null; failed(); if (typeof console !== 'undefined') console.warn('Cthulhu arena: pass', e); }
    return cvs; }
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const copy = (cvs, W, H) => { const cv = mkc(W, H); cv.getContext('2d').drawImage(cvs, 0, 0, W, H, 0, 0, W, H); return cv; };
  const MESH = {}; let MESHQ = 0;
  function mesh(name, build) { if (!glBase()) return null; const q = lowFx() ? 0.65 : 1; if (MESHQ !== q) { freeMeshes(); MESHQ = q; } let m = MESH[name]; if (m === null) return null; if (m) return m;
    try { m = build(q); } catch (e) { m = null; NOGL = true; if (typeof console !== 'undefined') console.warn('Cthulhu arena: mesh ' + name, e); } MESH[name] = m; return m; }
  function freeMeshes() { for (const k in MESH) { const m = MESH[k]; if (m && typeof GLM !== 'undefined' && GLM.free) GLM.free(m); delete MESH[k]; } }

  /* ======================= THE PLATFORM ======================= */
  /* its measures from the playable radius r0 (C.r): the glass from r0 - 1.3, the gold trim from r0 + 0.28, the top's edge at r0 + 0.65 (over
     every walkable tile's corner); the chip: the map's notch (20zzmc AR: west, a little south) bitten into the rim */
  const geo = r0 => ({ R0: r0, RG: r0 - 1.3, RTR: r0 + 0.28, RT: r0 + 0.65, CH: { a: PI - 0.15, w: 0.22, d: 2.35 } });
  const jag = th => 0.85 + 0.3 * (0.5 + 0.5 * Math.sin(th * 97) * Math.sin(th * 31 + 1.3));
  function chipK(g, th) { const d = Math.abs(angW(th - g.CH.a)); return d < g.CH.w ? Math.pow(1 - d / g.CH.w, 1.15) * jag(th) : 0; }
  function platMesh(q, g) { const B = GLM.builder(1), nu = Math.round(256 * q), d0 = g.RT - g.CH.d - 0.15, biteAt = r => cl((r - d0) / (g.RT - d0), 0, 1);
    /* a band turned round the axis between profile points { r, z, m, rows, e, bite (0..1: how far the chip bites in; else from r) } */
    const band = (prof, flip) => { for (let j = 0; j < prof.length - 1; j++) { const A = prof[j], Bp = prof[j + 1], bA = A.bite == null ? biteAt(A.r) : A.bite, bB = Bp.bite == null ? biteAt(Bp.r) : Bp.bite;
      B.surf((u, v) => { const th = u * TAU, k = chipK(g, th), bite = lerp(bA, bB, v), r = lerp(A.r, Bp.r, v) - k * g.CH.d * bite, z = lerp(A.z, Bp.z, v); return [Math.cos(th) * r, Math.sin(th) * r, z]; }, nu, A.rows || 1,
        (u, v) => { const k = chipK(g, u * TAU), bite = lerp(bA, bB, v); if (A.m === ID.GLASS && k > 0.01) return ID.TOP; if (A.m === ID.RIMF && k > 0.08 && bite > 0.5) return ID.CHIP; return A.m; }, { e: () => A.e || 0, flip }); } };
    // the top, the seal to the glass; the glass rim; the gold trim; the rim's face down to the waterline
    band([{ r: 0.04, z: 0, m: ID.TOP, rows: Math.round(30 * q) }, { r: d0, z: 0, m: ID.TOP, rows: 3 }, { r: g.RG, z: 0, m: ID.TOP }], true);
    band([{ r: g.RG, z: 0, m: ID.GLASS, rows: 3 }, { r: g.RTR, z: 0, m: ID.GLASS }], true);
    band([{ r: g.RTR, z: 0, m: ID.GOLDT, e: 1 }, { r: g.RT, z: -0.02, m: ID.GOLDT, e: 1 }, { r: g.RT + 0.12, z: -0.12, m: ID.GOLDT, e: 1 }, { r: g.RT + 0.16, z: -0.24, m: ID.RIMF, rows: 10, bite: 1 }, { r: g.RT + 0.2, z: -WL, m: ID.RIMF, bite: 1 }], true);
    const R = rnd(4127), onFace = (th, z, out) => { const k = chipK(g, th), r = g.RT + 0.2 - k * g.CH.d + (out || 0); return [Math.cos(th) * r, Math.sin(th) * r, z]; };
    const frame = (th, p, f) => { const c = Math.cos(th), s = Math.sin(th); B.push([-s, c, 0], [0, 0, 1], [c, s, 0], p); f(); B.pop(); };
    // barnacles in clusters along the waterline, thicker on the south (the side seen), and in the chip's raw break
    const nB = Math.round(420 * q); for (let i = 0; i < nB; i++) { const th = R() < 0.75 ? 0.1 + R() * (PI - 0.2) : R() * TAU, z = -WL + 0.04 + Math.pow(R(), 1.8) * 0.75, s = 0.035 + Math.pow(R(), 3) * 0.1;
      frame(th, onFace(th, z, 0), () => B.ell([0, 0, 0], [s, s, s * 0.75], ID.BARN, { seg: 7, rings: 3, th1: PI / 2, mf: (x, y, zz) => (zz > 0.72 ? ID.BARNO : ID.BARN) })); }
    // kelp draped down the face from the frieze to the water; coral at the waterline
    const nK = Math.round(46 * q); for (let i = 0; i < nK; i++) { const th = 0.12 + R() * (PI - 0.24), z0 = -0.35 - R() * 0.4, sw = (R() - 0.5) * 0.25;
      let p0 = onFace(th, z0, 0.03); for (let k = 1; k <= 3; k++) { const p1 = onFace(th + sw * k * 0.012, z0 - (WL + z0 - 0.02) * k / 3, 0.03 + 0.02 * k); B.tube(p0, p1, 0.05 - k * 0.008, 0.045 - k * 0.008, ID.KELP, { seg: 4, cap0: false, cap1: false }); p0 = p1; } }
    const nC = Math.round(16 * q); for (let i = 0; i < nC; i++) { const th = 0.15 + R() * (PI - 0.3), base = onFace(th, -WL + 0.05, 0.05);
      for (let k = 0; k < 4; k++) { const a = (R() - 0.5) * 1.6, h = 0.18 + R() * 0.3, tip = [base[0] + Math.cos(th) * 0.08 + Math.cos(th + PI / 2) * Math.sin(a) * h * 0.6, base[1] + Math.sin(th) * 0.08 + Math.sin(th + PI / 2) * Math.sin(a) * h * 0.6, base[2] + h * Math.cos(a * 0.6)];
        B.tube(base, tip, 0.04, 0.018, ID.CORAL, { seg: 5, cap0: false }); } }
    // broken stones fallen from the chip, caught on the face below it
    for (let i = 0; i < 6; i++) { const th = g.CH.a + (R() - 0.5) * g.CH.w * 1.4, p = onFace(th, -0.6 - R() * 0.9, 0.15); frame(th + R(), p, () => B.box([0, 0, 0], [0.12 + R() * 0.12, 0.1 + R() * 0.1, 0.09 + R() * 0.06], 0.02, ID.CHIP)); }
    return B.done(); }
  /* the tiles: a grid of pictures of the top view (z rising up the screen by ZK), made a tile a frame in play (all at once on the loading
     screen); kept across zooms unless the scale wants to change by more than 40% (then the old set is drawn until the new one is done) */
  const PT = { key: '', s: 0, g: null, tiles: [], x0: 0, y0: 0, n: 0, tw: 0, th: 0, steps: null, i: 0, done: false, next: null };
  function tilesFree(P) { for (const t of P.tiles) if (t && t.cv) { STATS.tilePx = Math.max(0, STATS.tilePx - t.cv.width * t.cv.height); t.cv.width = t.cv.height = 1; } P.tiles = []; P.done = false; P.steps = null; P.key = ''; }
  function platPrep(ppt, r0, all) { if (!glBase()) { if (glPending() || win('__R13_GL') === 0 && win('__CTHU_ARENA2D') !== 1) return false; return platFlat(r0); }   // (no GPU: the 2D painting; tests in 2D keep the stage's own unless __CTHU_ARENA2D = 1)
    const want = cl(Math.round(ppt * 0.85 / 4) * 4, 24, lowFx() ? 40 : 60);
    const cur = PT.done ? PT : null; let B = PT.next;
    if (cur && cur.key !== 'flat' && want / cur.s > 0.55 && want / cur.s < 1.35 && cur.g && cur.g.R0 === r0 && cur.low === lowFx()) { if (B) { tilesFree(B); PT.next = null; } return true; }   // (kept unless the view wants it a third sharper, or much smaller)
    if (!B || B.s !== want || B.g.R0 !== r0 || B.low !== lowFx()) { if (B) tilesFree(B); B = PT.next = makeSet(want, r0); }
    stepSet(B, all);
    if (B.done) { tilesFree(PT); Object.assign(PT, B, { next: null }); STATS.tiles = PT.tiles.filter(Boolean).length; STATS.key = 's' + PT.s; }
    return PT.done; }
  /* without the GPU: the platform painted once in 2D (one picture, ~22 px a tile): the slabs, the gold lines and rings, the swirls, the glass
     rim (see-through), the gold trim, the face on the south, the chip */
  function platFlat(r0) { if (PT.done && PT.key === 'flat' && PT.g.R0 === r0) return true; tilesFree(PT); const g = geo(r0), s = lowFx() ? 16 : 22, M = g.RT + 0.45, X0 = -M, Y0 = -M, Wt = 2 * M, Ht = 2 * M + WL * ZK + 0.2;
    const cv = mkc(Wt * s, Ht * s), c = cv.getContext('2d'), cx = -X0 * s, cy = -Y0 * s, R = rnd(5151), RT = g.RT * s, fd = WL * ZK * s;
    // the face (south half): dressed stone darkening to the waterline, a gold band, a frieze of glyph marks
    c.save(); c.beginPath(); c.arc(cx, cy, RT, 0, PI); c.arc(cx, cy + fd, RT, PI, 0, true); c.closePath(); c.clip();
    let gr = c.createLinearGradient(0, cy, 0, cy + RT + fd); gr.addColorStop(0, '#1A2824'); gr.addColorStop(1, '#050A09'); c.fillStyle = gr; c.fillRect(0, cy, cv.width, RT + fd + 2);
    c.strokeStyle = 'rgba(217,179,95,.55)'; c.lineWidth = Math.max(1, s * 0.06); c.beginPath(); c.ellipse(cx, cy + fd * 0.35, RT, RT, 0, 0, PI); c.stroke();
    c.fillStyle = 'rgba(143,240,228,.35)'; for (let i = 0; i < 70; i++) { const a = 0.05 + i / 70 * (PI - 0.1); c.fillRect(cx + Math.cos(a) * RT - 1, cy + Math.sin(a) * RT + fd * 0.55, Math.max(1, s * 0.07), Math.max(1, s * 0.1)); }
    c.restore();
    // the top: a dark green disc, slabs in rings, the seal
    c.save(); c.beginPath(); c.arc(cx, cy, RT, 0, TAU); c.clip();
    gr = c.createRadialGradient(cx - RT * 0.3, cy - RT * 0.35, RT * 0.1, cx, cy, RT); gr.addColorStop(0, '#1E302A'); gr.addColorStop(0.7, '#121E1A'); gr.addColorStop(1, '#0A1210'); c.fillStyle = gr; c.fillRect(0, 0, cv.width, cv.height);
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = Math.max(1, s * 0.05);
    for (let rr = 3.0; rr < g.RG; rr += 1.47) { c.beginPath(); c.arc(cx, cy, rr * s, 0, TAU); c.stroke(); const r2 = rr + 0.73, ns = Math.max(8, Math.round(r2 * TAU / 1.75)), o = R() * TAU; for (let i = 0; i < ns; i++) { const a = o + i / ns * TAU; c.beginPath(); c.moveTo(cx + Math.cos(a) * rr * s, cy + Math.sin(a) * rr * s); c.lineTo(cx + Math.cos(a) * Math.min(g.RG, rr + 1.47) * s, cy + Math.sin(a) * Math.min(g.RG, rr + 1.47) * s); c.stroke(); } }
    c.strokeStyle = 'rgba(40,140,110,.6)'; c.lineWidth = Math.max(1, s * 0.1); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, x = cx + Math.cos(a) * 5.25 * s, y = cy + Math.sin(a) * 5.25 * s; c.beginPath(); for (let k = 0; k <= 30; k++) { const u = k / 30, aa = u * 4.5, rr = (0.1 + u * 0.85) * s; c.lineTo(x + Math.cos(aa + i) * rr, y + Math.sin(aa + i) * rr); } c.stroke(); }
    c.strokeStyle = 'rgba(217,179,95,.8)'; c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; c.lineWidth = Math.max(1, s * 0.12); c.beginPath(); c.moveTo(cx + Math.cos(a) * 3.15 * s, cy + Math.sin(a) * 3.15 * s); c.lineTo(cx + Math.cos(a) * (r0 - 1.4) * s, cy + Math.sin(a) * (r0 - 1.4) * s); c.stroke(); }
    for (const [rr, w] of [[3.0, 0.12], [7.4, 0.08], [r0 - 1.4, 0.14], [1.5, 0.06], [2.82, 0.06]]) { c.lineWidth = Math.max(1, s * w); c.beginPath(); c.arc(cx, cy, rr * s, 0, TAU); c.stroke(); }
    c.lineWidth = Math.max(1, s * 0.08); for (let k = 0; k < 3; k++) { c.beginPath(); for (let j = 0; j <= 24; j++) { const u = j / 24, rr = (0.25 + u * 1.2) * s, a = k / 3 * TAU + Math.log(0.12 + u * 1.2) * 5.5; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.stroke(); }
    c.fillStyle = '#1FB8B0'; c.beginPath(); c.arc(cx, cy, s * 0.22, 0, TAU); c.fill();
    // the glass rim: cut out, then laid back see-through, its panes jointed in gold; the gold trim
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(cx, cy, g.RTR * s, 0, TAU); c.arc(cx, cy, g.RG * s, 0, TAU, true); c.fill('evenodd'); c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(14,60,52,.5)'; c.beginPath(); c.arc(cx, cy, g.RTR * s, 0, TAU); c.arc(cx, cy, g.RG * s, 0, TAU, true); c.fill('evenodd');
    c.strokeStyle = 'rgba(217,179,95,.7)'; c.lineWidth = Math.max(1, s * 0.06); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; c.beginPath(); c.moveTo(cx + Math.cos(a) * g.RG * s, cy + Math.sin(a) * g.RG * s); c.lineTo(cx + Math.cos(a) * g.RTR * s, cy + Math.sin(a) * g.RTR * s); c.stroke(); }
    c.lineWidth = Math.max(1.5, s * (g.RT - g.RTR)); c.strokeStyle = '#B08A3E'; c.beginPath(); c.arc(cx, cy, (g.RTR + g.RT) / 2 * s, 0, TAU); c.stroke();
    c.restore();
    // the chip: the rim bitten away on the west (the map's notch)
    c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); for (let i = 0; i <= 24; i++) { const th = g.CH.a - g.CH.w + i / 24 * g.CH.w * 2, r = g.RT - chipK(g, th) * g.CH.d; const x = cx + Math.cos(th) * r * s, y = cy + Math.sin(th) * r * s; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
    for (let i = 24; i >= 0; i--) { const th = g.CH.a - g.CH.w + i / 24 * g.CH.w * 2; c.lineTo(cx + Math.cos(th) * (g.RT + 1) * s, cy + Math.sin(th) * (g.RT + 1) * s + fd); } c.closePath(); c.fill(); c.restore();
    Object.assign(PT, { key: 'flat', s, g, low: lowFx(), tiles: [{ cv, x: X0, y: Y0 }], x0: X0, y0: Y0, n: 1, tw: Wt, th: Ht, steps: null, i: 0, done: true, next: null }); STATS.flat++; STATS.tilePx += cv.width * cv.height; STATS.key = 'flat'; return true; }
  function makeSet(s, r0) { const g = geo(r0), M = g.RT + 0.45, X0 = -M, X1 = M, Y0 = -M, Y1 = M + WL * ZK + 0.2, n = 4, P = { key: 's' + s, s, g, low: lowFx(), tiles: [], x0: X0, y0: Y0, n, tw: (X1 - X0) / n, th: (Y1 - Y0) / n, steps: [], i: 0, done: false };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) P.steps.push(() => { const tw = P.tw, th = P.th, cx = P.x0 + (i + 0.5) * tw, cy = P.y0 + (j + 0.5) * th;
      if (Math.hypot(cx, Math.min(cy, Math.max(cy - WL * ZK, 0))) > M + Math.hypot(tw, th) / 2) { P.tiles[j * n + i] = null; return; }   // (a tile wholly outside the platform and its face)
      const Me = mesh('plat' + r0, q => platMesh(q, g)); if (!Me) throw new Error('no platform mesh');
      const W = Math.ceil(tw * s), H = Math.ceil(th * s), px0 = (P.x0 + i * tw) * s, py0 = (P.y0 + j * th) * s;
      const Pj = { s, px: [1, 0, 0], py: [0, 1, -ZK], pd: CW, v: CW, up: [0, 0, 1] }, cvs = pass([{ mesh: Me, R: I3, o: [0, ZK * DZ, DZ], glow: 1, wear: 0.4, spill: r0 }], Pj, px0, py0, W, H);
      if (!cvs) throw new Error('platform pass'); P.tiles[j * n + i] = { cv: copy(cvs, W, H), x: P.x0 + i * tw, y: P.y0 + j * th }; STATS.tilePx += W * H; STATS.gl++; });
    P.steps.push(() => { P.done = true; }); if (STATS.log.length < 12) STATS.log.push('set s' + s + (playing() ? ' in play' : ' loading')); return P; }
  function stepSet(P, all) { while (P.steps && P.i < P.steps.length) { if (!all && !budget()) break; BW.n++; const t0 = nowMs(); try { P.steps[P.i](); } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('Cthulhu arena: tile', e); tilesFree(P); P.steps = null; return; } STATS.bakeMs += nowMs() - t0; P.i++; if (!all) break; }
    if (P.steps && P.i >= P.steps.length) P.steps = null; }

  /* ======================= the deep under the glass (2D, painted once): far below, the hall's neon city in the dark, light falling ======================= */
  let DEEP = null;
  function deepPic() { if (DEEP) return DEEP; const S = lowFx() ? 256 : 512, cv = mkc(S, S), g = cv.getContext('2d'), c0 = S / 2, R = rnd(733);
    let gr = g.createRadialGradient(c0, c0, S * 0.3, c0, c0, S * 0.5); gr.addColorStop(0, '#061218'); gr.addColorStop(0.6, '#050C16'); gr.addColorStop(1, '#0A0618'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 260; i++) { const a = R() * TAU, r = S * (0.38 + R() * 0.12), x = c0 + Math.cos(a) * r, y = c0 + Math.sin(a) * r, col = ['#3FF4FF', '#FF3FD0', '#9A6BFF', '#FFD27A'][Math.floor(R() * 4)];
      g.globalAlpha = 0.1 + R() * 0.35; g.fillStyle = col; g.fillRect(x, y, 1 + R() * 1.5, 1 + R() * 1.5); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + R() * 0.2, x = c0 + Math.cos(a) * S * 0.44, y = c0 + Math.sin(a) * S * 0.44, rr = S * (0.04 + R() * 0.05), q = g.createRadialGradient(x, y, 0, x, y, rr);
      q.addColorStop(0, i % 2 ? 'rgba(63,244,255,.08)' : 'rgba(154,107,255,.07)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    g.globalCompositeOperation = 'source-over'; STATS.picPx += S * S; return (DEEP = cv); }
  /* the doors far below the glass (the old drawDoor: upside down, as the hall's north rim seen from beneath; turned upright by the ending) */
  const DOORA = [['fear', PI / 2 + 0.72], ['love', PI / 2], ['sad', PI / 2 - 0.72]];
  function drawDeep(c, X, C, T0, g, t) { const T = X.Tz(), Xc = X.sx(C.x), Yc = X.sy(C.y), ri = (g.RG - 0.05) * T, ro = (g.RTR + 0.05) * T, cw = g.CH.w + 0.03;
    c.save(); c.beginPath(); c.arc(Xc, Yc, ro, g.CH.a + cw, g.CH.a - cw + TAU); c.arc(Xc, Yc, ri, g.CH.a - cw + TAU, g.CH.a + cw, true); c.closePath(); c.clip();
    c.drawImage(deepPic(), Xc - ro, Yc - ro, ro * 2, ro * 2);
    const R13x = typeof R13 !== 'undefined' ? R13 : null, up = T0 && T0.doorsUp ? T0.doorsUp : 0;
    if (R13x && R13x.drawDoor) for (const [id, a] of DOORA) { const rr = (g.RG + g.RTR) / 2 * T, x = Xc + Math.cos(a) * rr, y = Yc + Math.sin(a) * rr;
      c.save(); c.globalAlpha = 0.85; c.translate(x, y); c.rotate(a - PI / 2 + PI * (1 - up)); c.translate(-x, -y);
      try { R13x.drawDoor(c, x, y + T * 0.55, T * 0.36, id, R13x.isDone && R13x.isDone(id) ? 'done' : 'shut', t); } catch (e) { /* (no door) */ }
      c.restore(); }
    c.restore(); }

  /* ======================= THE RUINS (GPU models baked once into sprites; plain 2D shapes without the GPU) ======================= */
  function colMesh(q, v) { const B = GLM.builder(q), R = rnd(71 + v * 13), h = v === 1 ? 3.6 : 6.8, r0 = 0.85, nf = 16;
    B.box([0, 0, 0.18], [1.3, 1.3, 0.42], 0.1, ID.RUIN); B.box([0, 0, 0.66], [1.1, 1.1, 0.12], 0.04, ID.CARV);
    const top = u => h + (v === 1 ? 0.5 : 0.25) * (Math.sin(u * TAU * 3 + 1) * 0.6 + Math.sin(u * TAU * 7) * 0.4);
    B.surf((u, w) => { const th = u * TAU, fl = 1 - 0.075 * Math.pow(Math.abs(Math.cos(th * nf / 2)), 0.5), tp = 1 - w * 0.1, r = r0 * tp * fl, z = 0.78 + w * (top(u) - 0.78), lean = (z - 0.78) * 0.07; return [Math.cos(th) * r + lean, Math.sin(th) * r, z]; }, Math.round(64 * q), 14,
      (u, w) => (w > 0.32 && w < 0.4 ? ID.CARV : w > 0.68 && w < 0.74 ? ID.CARV : ID.RUIN), { flip: true });
    B.surf((u, w) => { const th = u * TAU, r = r0 * 0.9 * (1 - w) * (1 - 0.06), z = top(u) - w * 0.18 + (R() - 0.5) * 0.05, lean = (top(u) - 0.78) * 0.07; return [Math.cos(th) * r + lean, Math.sin(th) * r, z]; }, Math.round(32 * q), 2, () => ID.BRK, { flip: true });
    for (const z of [0.8 + (h - 0.8) * 0.36, 0.8 + (h - 0.8) * 0.71]) if (z < h - 0.2) B.tor([(z - 0.78) * 0.07, 0, z], r0 * 0.95, 0.09, ID.RGOLD, { seg: 28, rseg: 5 });
    if (v === 1) { // the fallen capital beside it
      B.push([0.94, 0.34, 0], [-0.34, 0.94, 0], [0, 0.3, 0.95], [1.9, 0.8, 0.25]); B.box([0, 0, 0], [0.95, 0.95, 0.38], 0.08, ID.CARV); B.box([0, 0, 0.45], [1.15, 1.15, 0.1], 0.03, ID.RUIN); B.pop(); }
    return B.done(); }
  function archMesh(q) { const B = GLM.builder(q), R = rnd(331);
    const pillar = (x, lean, h) => { let z = 0; for (let i = 0; i < 6; i++) { const hh = h / 6, w = 0.62 - i * 0.025 + (R() - 0.5) * 0.06; B.push([1, 0, lean * 0.6], [0, 1, 0], [lean, 0, 1], [x + lean * (z + hh / 2), (R() - 0.5) * 0.08, z + hh / 2]); B.box([0, 0, 0], [w, w * 0.85, hh / 2 - 0.02], 0.05, i === 2 || i === 4 ? ID.CARV : ID.RUIN); B.pop(); z += hh; } return z; };
    const hA = pillar(-1.9, 0.06, 5.6), hB = pillar(1.9, -0.1, 5.0);
    // the lintel: too long and set at an angle no mason would choose
    B.push([0.97, 0, 0.24], [0, 1, 0], [-0.24, 0, 0.97], [0.15, 0, 5.75]); B.box([0, 0, 0], [3.0, 0.7, 0.45], 0.08, ID.CARV); B.box([0, 0, 0.55], [2.6, 0.6, 0.12], 0.04, ID.RGOLD); B.pop();
    B.push([0.97, 0, 0.24], [0, 1, 0], [-0.24, 0, 0.97], [0.0, 0.45, 5.6]); B.box([0, 0, 0], [0.42, 0.25, 0.55], 0.05, ID.RUIN); B.ell([0, 0.27, 0.05], [0.18, 0.08, 0.18], ID.GLYPH, { seg: 10, rings: 5 }); B.pop();
    for (let i = 0; i < 4; i++) B.box([(R() - 0.5) * 4, 0.4 + R() * 0.6, 0.15], [0.3 + R() * 0.3, 0.25 + R() * 0.2, 0.25], 0.05, ID.BRK);
    void hA; void hB; return B.done(); }
  function monoMesh(q) { const B = GLM.builder(q), R = rnd(919), pts = [[0.95, 0.1], [0.35, 0.8], [-0.7, 0.62], [-0.9, -0.3], [0.1, -0.85]];
    B.push([1, 0, 0.05], [0, 1, 0], [-0.05, 0, 1], [0, 0, 0]); B.prism(pts.map(p => [p[0] * 1.05, p[1] * 0.75]), 0, 5.4, ID.BRK, { b: 0.06, sideM: ID.CARV, backM: ID.RUIN }); B.pop();
    B.push([0.9, 0, -0.42], [0, 1, 0], [0.42, 0, 0.9], [0.2, 0, 5.3]); B.prism(pts.map(p => [p[0] * 0.95, p[1] * 0.68]), 0, 0.9, ID.BRK, { b: 0.05, sideM: ID.RUIN }); B.pop();
    B.crystal([1.4, 0.4, 0], [1.75, 0.6, 2.2], 0.45, ID.RUIN, { n: 5, seed: 3, belly: 0.25 }); B.crystal([-1.5, 0.2, 0], [-1.9, 0.1, 1.5], 0.4, ID.RUIN, { n: 5, seed: 7, belly: 0.3 });
    B.ell([0, 0.7, 3.0], [0.28, 0.06, 0.28], ID.GLYPH, { seg: 12, rings: 4 });
    for (let i = 0; i < 3; i++) B.box([(R() - 0.5) * 3, 0.5 + R() * 0.5, 0.1], [0.25, 0.2, 0.18], 0.05, ID.BRK);
    return B.done(); }
  function idolMesh(q) { const B = GLM.builder(q), R = rnd(512);
    B.ell([0, 0, 0.0], [2.0, 1.6, 2.3], ID.IDOL, { seg: 28, rings: 14, th1: PI * 0.55 });
    B.ell([0, 0.95, 1.55], [1.55, 0.6, 0.45], ID.IDOL, { seg: 20, rings: 8 });   // (the brow)
    for (const sx of [-1, 1]) { B.ell([sx * 0.62, 1.32, 1.2], [0.42, 0.25, 0.32], ID.ROCK, { seg: 14, rings: 7 }); B.ell([sx * 0.62, 1.42, 1.2], [0.27, 0.16, 0.2], ID.EYE, { seg: 14, rings: 7 }); }
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.32, a = [x * 0.9, 1.4, 0.85], b = [x * 1.15, 1.95, 0.5 + (R() - 0.5) * 0.1], c2 = [x * 1.4 + (R() - 0.5) * 0.4, 2.35, -0.05];
      B.tube(a, b, 0.17, 0.13, ID.TENT, { seg: 8, cap0: false, cap1: false }); B.tube(b, c2, 0.13, 0.08, ID.TENT, { seg: 8, cap0: false }); }
    // tentacles arching out of the sea beside it
    for (const [x0, y0, s] of [[2.6, 1.0, 1], [-2.8, 0.6, -1]]) { let p = [x0, y0, -0.1]; for (let k = 1; k <= 5; k++) { const u = k / 5, n = [x0 + s * u * 1.2, y0 + u * 0.6, Math.sin(u * PI) * 1.7 - 0.1]; B.tube(p, n, 0.26 * (1 - u * 0.7) + 0.06, 0.26 * (1 - u * 0.75) + 0.05, ID.TENT, { seg: 8, cap0: false, cap1: k === 5 ? 'round' : false }); p = n; } }
    for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; B.spike([Math.sin(a) * 1.4, -0.2, 1.8 + Math.cos(a) * 0.3], [Math.sin(a) * 2.0, -0.5, 2.9 + Math.cos(a) * 0.4], 0.18, ID.RUIN); }
    return B.done(); }
  function zigMesh(q) { const B = GLM.builder(q); let z = 0;
    for (let i = 0; i < 5; i++) { const w = 2.4 - i * 0.42, h = 0.65, rot = i * 0.09; const c = Math.cos(rot), s = Math.sin(rot); B.push([c, s, 0], [-s, c, 0], [0, 0, 1], [i * 0.08, 0, z + h / 2]); B.box([0, 0, 0], [w, w * 0.8, h / 2], 0.05, i % 2 ? ID.CARV : ID.RUIN); B.pop(); z += h; }
    B.push([1, 0, 0], [0, 1, 0], [0.12, 0, 1], [0.35, 0, z]); B.box([-0.55, 0, 1.0], [0.18, 0.18, 1.0], 0.03, ID.RUIN); B.box([0.55, 0, 1.0], [0.18, 0.18, 1.0], 0.03, ID.RUIN); B.box([0, 0, 2.1], [0.85, 0.24, 0.14], 0.03, ID.RGOLD); B.ell([0, 0.05, 1.0], [0.36, 0.05, 0.75], ID.GLYPH, { seg: 14, rings: 6 }); B.pop();
    // stairs climbing its face, toward the viewer
    for (let i = 0; i < 8; i++) B.box([0, 1.95 - i * 0.12, 0.1 + i * 0.28], [0.5, 0.18, 0.08], 0.02, ID.RUIN);
    return B.done(); }
  const RUIN_KINDS = [['col', q => colMesh(q, 0)], ['colb', q => colMesh(q, 1)], ['arch', archMesh], ['mono', monoMesh], ['idol', idolMesh], ['zig', zigMesh]];
  /* where they stand: on rings round the centre (angle from north, radius, kind, scale, haze 0 near .. 1 far); 16+ tiles out, past the obelisks */
  const RUINS = [
    { o: -0.44, r: 17.4, k: 0, sc: 1.45, hz: 0 }, { o: 0.42, r: 17.8, k: 2, sc: 1.35, hz: 0 }, { o: -0.86, r: 16.6, k: 3, sc: 1.3, hz: 0 }, { o: 0.88, r: 16.8, k: 1, sc: 1.4, hz: 0 },
    { o: -1.3, r: 17.0, k: 4, sc: 1.35, hz: 0 }, { o: 1.32, r: 17.2, k: 5, sc: 1.35, hz: 0 }, { o: -1.85, r: 16.8, k: 0, sc: 1.25, hz: 0 }, { o: 1.9, r: 16.8, k: 3, sc: 1.25, hz: 0 },
    { o: -0.14, r: 23.5, k: 0, sc: 1.7, hz: 1 }, { o: 0.2, r: 24.5, k: 3, sc: 1.6, hz: 1 }, { o: -0.66, r: 22.5, k: 2, sc: 1.5, hz: 1 }, { o: 0.68, r: 22.8, k: 0, sc: 1.6, hz: 1 },
    { o: -2.45, r: 17.5, k: 1, sc: 1.3, hz: 0 }, { o: 2.5, r: 17.3, k: 4, sc: 1.2, hz: 0 }, { o: PI - 0.35, r: 18.5, k: 5, sc: 1.3, hz: 0.5 }, { o: -PI + 0.4, r: 18.2, k: 2, sc: 1.3, hz: 0.5 },
    { o: -1.1, r: 21.5, k: 1, sc: 1.5, hz: 1 }, { o: 1.12, r: 21.8, k: 2, sc: 1.5, hz: 1 } ];
  const RS = { key: '', s: 0, pics: {}, steps: null, i: 0, done: false };
  function ruinsFree() { for (const k in RS.pics) { const p = RS.pics[k]; if (p) for (const cv of [p.cv, p.hz1, p.hz2]) if (cv) cv.width = cv.height = 1; } RS.pics = {}; RS.done = false; RS.steps = null; RS.key = ''; STATS.ruinPx = 0; }
  function hazed(cv, col, a) { const h = mkc(cv.width, cv.height), g = h.getContext('2d'); g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(col, a); g.fillRect(0, 0, h.width, h.height); return h; }
  function ruinPic(name, build, s) { const M = mesh('ruin-' + name, build); if (!M) return null; const p = M.pos; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < p.length; i += 3) { const X = p[i], Y = p[i + 1] - p[i + 2] * ZK; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
    x0 -= 0.1; y0 -= 0.1; x1 += 0.1; y1 += 0.1; const W = Math.ceil((x1 - x0) * s), H = Math.ceil((y1 - y0) * s); if (!(W > 2 && H > 2) || W > 1400 || H > 1400) return null;
    const Pj = { s, px: [1, 0, 0], py: [0, 1, -ZK], pd: CW, v: CW, up: [0, 0, 1] }, cvs = pass([{ mesh: M, R: I3, o: [0, 0, 0], glow: 0.6, wear: name.length * 0.13 }], Pj, x0 * s, y0 * s, W, H, { outline: 0 });
    if (!cvs) return null; const cv = copy(cvs, W, H); STATS.gl++; STATS.ruinPx += W * H * 3;
    return { cv, hz1: hazed(cv, '#20404E', 0.32), hz2: hazed(cv, '#26384E', 0.55), ox: -x0 * s, oy: -y0 * s, s, W, H }; }
  /* the 2D stand-ins (no GPU): a dark shape with a gold band, by kind */
  function ruinFlat(k, s) { const W = 6 * s, H = 9 * s, cv = mkc(W, H), g = cv.getContext('2d'), ox = W / 2, oy = H - s * 0.6, R = rnd(k * 37 + 5);
    const gr = g.createLinearGradient(ox - s, 0, ox + s, 0); gr.addColorStop(0, '#2A3E38'); gr.addColorStop(0.5, '#16241F'); gr.addColorStop(1, '#070D0B'); g.fillStyle = gr; g.strokeStyle = '#050A08'; g.lineWidth = Math.max(1, s * 0.05);
    const poly = pts => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(ox + p[0] * s, oy - p[1] * s) : g.moveTo(ox + p[0] * s, oy - p[1] * s))); g.closePath(); g.fill(); g.stroke(); };
    if (k === 0 || k === 1) { const h = k ? 3.4 : 6.2; poly([[-1.2, 0], [-0.9, 0.5], [-0.8, h], [-0.3, h + 0.35], [0.2, h - 0.1], [0.8, h + 0.2], [0.85, 0.5], [1.2, 0]]); }
    else if (k === 2) { poly([[-2.6, 0], [-2.5, 5.6], [2.8, 6.3], [2.6, 0], [1.4, 0], [1.4, 4.6], [-1.3, 4.4], [-1.4, 0]]); }
    else if (k === 3) { poly([[-1.0, 0], [-0.9, 5.4], [0.4, 6.0], [1.0, 5.0], [1.05, 0]]); }
    else if (k === 4) { poly([[-2.2, 0], [-2.0, 1.4], [-1.2, 2.4], [0, 2.7], [1.2, 2.4], [2.0, 1.4], [2.2, 0]]); g.fillStyle = '#C8E060'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(ox + sx * 0.62 * s, oy - 1.6 * s, s * 0.22, s * 0.14, 0, 0, TAU); g.fill(); } }
    else { poly([[-2.4, 0], [-2.4, 0.65], [-2.0, 0.65], [-2.0, 1.3], [-1.6, 1.3], [-1.6, 1.95], [1.6, 1.95], [1.6, 1.3], [2.0, 1.3], [2.0, 0.65], [2.4, 0.65], [2.4, 0]]); }
    g.strokeStyle = 'rgba(217,179,95,.55)'; g.lineWidth = Math.max(1, s * 0.06); for (let i = 0; i < 3; i++) { const y = oy - s * (1 + i * 1.3 + R()); g.beginPath(); g.moveTo(ox - s * 0.6, y); g.lineTo(ox + s * 0.6, y - s * 0.05); g.stroke(); }
    STATS.flat++; return { cv, hz1: hazed(cv, '#3A5A70', 0.45), hz2: hazed(cv, '#4A4A78', 0.68), ox, oy, s, W, H }; }
  function ruinsPrep(ppt, all) { const gl = !!glBase(); if (!gl && glPending() && !RS.done) return false; const want = cl(Math.round(ppt * 0.6 / 4) * 4, 16, lowFx() ? 28 : 40), key = 's' + want + (gl ? 'g' : 'f') + (lowFx() ? 'l' : '');
    if (RS.done && RS.key.slice(-2) === key.slice(-2) && Math.abs(want / RS.s - 1) < 0.45) return true;
    if (RS.key !== key) { ruinsFree(); RS.key = key; RS.s = want; RS.i = 0; RS.steps = RUIN_KINDS.map(([name, build], k) => () => { let p = null; if (gl) { try { p = ruinPic(name, build, want); } catch (e) { p = null; failed(); } } RS.pics[name] = p || ruinFlat(k, want); });
      RS.steps.push(() => { RS.done = true; STATS.ruins = key; }); }
    while (RS.steps && RS.i < RS.steps.length) { if (!all && !budget()) break; BW.n++; const t0 = nowMs(); RS.steps[RS.i](); STATS.bakeMs += nowMs() - t0; RS.i++; if (!all) break; }
    if (RS.steps && RS.i >= RS.steps.length) RS.steps = null; return RS.done; }

  /* ======================= THE BACKDROP'S PICTURES (2D, painted once) ======================= */
  const PIC = { key: '', water: null, water2: null, swirl: null, swirl2: null, caustic: null, sky: null, vortex: null, echo: {}, foam: null, glowT: null, glowW: null, pats: new WeakMap() };
  function picsFree() { for (const k of ['water', 'water2', 'swirl', 'swirl2', 'caustic', 'sky', 'vortex', 'foam', 'glowT', 'glowW']) { const cv = PIC[k]; if (cv) cv.width = cv.height = 1; PIC[k] = null; } for (const k in PIC.echo) { const cv = PIC.echo[k]; if (cv) cv.width = cv.height = 1; } PIC.echo = {}; PIC.pats = new WeakMap(); PIC.key = ''; STATS.picPx = 0; if (DEEP) { DEEP.width = DEEP.height = 1; DEEP = null; } }
  const SW = 8;   // (the wave tile: 8 tiles of sea)
  function paintWater(S, seed, crest) { const cv = mkc(S, S), g = cv.getContext('2d'), R = rnd(seed), k = S / 512;
    const wrap = f => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) f(ox, oy); };
    // swells: soft dark and pale lumps (the sea's body moving under the foam)
    for (let i = 0; i < 46; i++) { const x = R() * S, y = R() * S, rr = S * (0.05 + R() * 0.1), dk = R() < 0.55;
      wrap((ox, oy) => { if (x + ox < -rr || x + ox > S + rr || y + oy < -rr || y + oy > S + rr) return; const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rr); q.addColorStop(0, dk ? 'rgba(0,10,14,.28)' : 'rgba(70,150,150,.12)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x + ox - rr, y + oy - rr, rr * 2, rr * 2); }); }
    // whitecaps: small pale curls with a darker face under them, spray flecks
    g.lineCap = 'round';
    for (let i = 0; i < crest; i++) { const x = R() * S, y = R() * S, l = S * (0.015 + Math.pow(R(), 2) * 0.05), b = -0.3 - R() * 0.3, a = 0.08 + Math.pow(R(), 1.5) * 0.4, w = (0.8 + R() * 1.6) * k;
      wrap((ox, oy) => { if (x + ox < -l || x + ox > S + l || y + oy < -l || y + oy > S + l) return; const X0 = x + ox, Y0 = y + oy;
        g.strokeStyle = `rgba(0,16,20,${(a * 0.6).toFixed(3)})`; g.lineWidth = w * 2.2; g.beginPath(); g.moveTo(X0 - l / 2, Y0 + w * 1.6); g.quadraticCurveTo(X0, Y0 + l * b + w * 1.6, X0 + l / 2, Y0 + w * 1.6); g.stroke();
        g.strokeStyle = `rgba(215,250,245,${a.toFixed(3)})`; g.lineWidth = w; g.beginPath(); g.moveTo(X0 - l / 2, Y0); g.quadraticCurveTo(X0, Y0 + l * b, X0 + l / 2, Y0); g.stroke();
        if (a > 0.3) { g.fillStyle = `rgba(240,255,252,${(a * 0.7).toFixed(3)})`; for (let q = 0; q < 3; q++) g.fillRect(X0 + (R() - 0.5) * l, Y0 - R() * l * 0.35, w * 0.8, w * 0.8); } }); }
    STATS.picPx += S * S; return cv; }
  /* the whirl (polar pictures, 56 tiles across): mode 0 the broad swell bands and long foam arms spiralling in, with the surf ring at the
     rim; mode 1 fine streaks of spindrift running with the flow */
  function paintSwirl(S, mode) { const cv = mkc(S, S), g = cv.getContext('2d'), c0 = S / 2, R = rnd(mode ? 9191 : 4242), k = S / 56, px = S / 1024;
    g.lineCap = 'round';
    if (!mode) { const gr = g.createRadialGradient(c0, c0, 12.6 * k, c0, c0, 28 * k); gr.addColorStop(0, '#01080B'); gr.addColorStop(0.1, '#031A20'); gr.addColorStop(0.45, '#082E36'); gr.addColorStop(0.8, '#082430'); gr.addColorStop(1, COL.DEEP); g.fillStyle = gr; g.beginPath(); g.arc(c0, c0, 28 * k, 0, TAU); g.fill(); }   // (the sea's body, under the arms)
    // a streak of foam: tapered (a faint wide stroke, a brighter narrower one, a bright thin core), a little wavy
    const streak = (r, a, len, w, rgb, al) => { for (const [lk, wk, ak] of [[1, 2.2, 0.22], [0.66, 1.2, 0.5], [0.34, 0.6, 1]]) { const a0 = a + len * (1 - lk) / 2; g.strokeStyle = `rgba(${rgb},${cl(al * ak, 0, 1).toFixed(3)})`; g.lineWidth = Math.max(0.5, w * wk); g.beginPath();
      const n = 5; for (let i = 0; i <= n; i++) { const aa = a0 + len * lk * i / n, rr = r + Math.sin(aa * 23 + r) * k * 0.05; if (i) g.lineTo(c0 + Math.cos(aa) * rr, c0 + Math.sin(aa) * rr); else g.moveTo(c0 + Math.cos(aa) * rr, c0 + Math.sin(aa) * rr); } g.stroke(); } };
    if (!mode) {
      for (let arm = 0; arm < 6; arm++) { const a0 = arm / 6 * TAU; for (let j = 0; j < 26; j++) { const u = j / 26, r = (13.6 + u * 13) * k, a = a0 - u * 2.4, len = 0.35 + R() * 0.3;
        g.strokeStyle = `rgba(0,8,12,${(0.22 * Math.sin(PI * u)).toFixed(3)})`; g.lineWidth = (2 + 5 * Math.sin(PI * u)) * k * 0.5; g.beginPath(); g.arc(c0, c0, r + k * 0.8, a, a + len); g.stroke();
        g.strokeStyle = `rgba(90,170,170,${(0.1 * Math.sin(PI * u)).toFixed(3)})`; g.lineWidth = (1.5 + 3 * Math.sin(PI * u)) * k * 0.45; g.beginPath(); g.arc(c0, c0, r, a, a + len * 0.8); g.stroke(); } }
      for (let arm = 0; arm < 9; arm++) { const a0 = arm / 9 * TAU + R() * 0.3; for (let j = 0; j < 44; j++) { const u = j / 44, r = (13.3 + u * 11) * k, a = a0 - u * 2.6 + (R() - 0.5) * 0.12, len = 0.1 + R() * 0.22, al = (0.06 + 0.3 * Math.pow(1 - u, 1.5)) * (0.5 + R() * 0.7);
        streak(r, a, len, (0.8 + 2.8 * (1 - u)) * px, R() < 0.6 ? '225,255,250' : '150,225,228', al * 1.3); } }
      // the surf ring: broken foam heaped round the rim, thinning outward
      for (let i = 0; i < 520; i++) { const a = R() * TAU, r = (13.05 + Math.pow(R(), 2.2) * 2.6) * k, len = 0.015 + R() * 0.06, al = 0.1 + R() * 0.45 * (1 - (r / k - 13.05) / 2.6);
        streak(r, a, len, (1 + R() * 3) * px, '238,255,252', al * 1.2); }
    } else {
      for (let i = 0; i < 480; i++) { const u = Math.pow(R(), 1.3), r = (13.2 + u * 14) * k, a = R() * TAU, len = 0.04 + R() * 0.16, al = (0.04 + 0.16 * (1 - u)) * (0.4 + R());
        streak(r, a, len, (0.6 + R() * 1.4) * px, '200,245,240', al * 1.4); }
    }
    STATS.picPx += S * S; return cv; }
  const SKY_SPAN = 92;   // (the sky picture: tiles across, centred on the arena)
  function paintSky(S) { const cv = mkc(S, S), g = cv.getContext('2d'), c0 = S / 2, k = S / SKY_SPAN, R = rnd(13013);
    // the horizon: the sea's haze folding up into the storm (transparent inside, where the sea is)
    let gr = g.createRadialGradient(c0, c0, 18.5 * k, c0, c0, 46 * k);
    gr.addColorStop(0, 'rgba(20,60,70,0)'); gr.addColorStop(0.06, 'rgba(30,80,92,.3)'); gr.addColorStop(0.14, 'rgba(40,74,98,.8)'); gr.addColorStop(0.24, 'rgba(34,46,86,.97)'); gr.addColorStop(0.4, '#1A1640'); gr.addColorStop(0.65, '#120C2C'); gr.addColorStop(1, '#06040E');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    // the distorted sky: rings warped as if seen through water, faint
    g.lineWidth = Math.max(1, S / 700);
    for (let i = 0; i < 14; i++) { const r0 = (25 + i * 1.6) * k; g.strokeStyle = `rgba(${i % 3 ? '120,90,200' : '80,190,200'},${(0.05 + R() * 0.06).toFixed(3)})`; g.beginPath(); for (let j = 0; j <= 120; j++) { const a = j / 120 * TAU, rr = r0 * (1 + 0.035 * Math.sin(a * (3 + i % 4) + i) + 0.02 * Math.sin(a * 11 + i * 2)); const x = c0 + Math.cos(a) * rr, y = c0 + Math.sin(a) * rr; if (j) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
    // storm cloud banks: soft dark lumps lit violet and teal along their rims
    for (let i = 0; i < 160; i++) { const a = R() * TAU, r = (22.5 + Math.pow(R(), 0.8) * 18) * k, x = c0 + Math.cos(a) * r, y = c0 + Math.sin(a) * r, rr = (1.2 + R() * 3.2) * k;
      const q = g.createRadialGradient(x, y, 0, x, y, rr); const lit = R(); q.addColorStop(0, lit < 0.3 ? 'rgba(110,80,170,.32)' : lit < 0.5 ? 'rgba(60,150,160,.26)' : 'rgba(10,8,24,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    // stars far out, between the clouds
    for (let i = 0; i < 380; i++) { const a = R() * TAU, r = (30 + R() * 16) * k, x = c0 + Math.cos(a) * r, y = c0 + Math.sin(a) * r; g.fillStyle = `rgba(${R() < 0.3 ? '255,210,240' : '220,240,255'},${(0.25 + R() * 0.6).toFixed(3)})`; const z = R() < 0.92 ? 1 : 2; g.fillRect(x, y, z * S / 1024, z * S / 1024); }
    STATS.picPx += S * S; return cv; }
  function paintVortex(S) { const cv = mkc(S, S), g = cv.getContext('2d'), c0 = S / 2, R = rnd(777);
    let gr = g.createRadialGradient(c0, c0, 0, c0, c0, S * 0.5); gr.addColorStop(0, 'rgba(40,30,80,.55)'); gr.addColorStop(0.5, 'rgba(24,16,56,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    const blob = (x, y, rr, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, rr); q.addColorStop(0, rgba(col, a)); q.addColorStop(0.6, rgba(col, a * 0.35)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); };
    // dark cloud masses wound into arms, their inner edges lit violet and teal by the eye
    for (let arm = 0; arm < 5; arm++) { const a0 = arm / 5 * TAU; for (let j = 0; j < 34; j++) { const u = j / 34, r = S * (0.06 + u * 0.4), a = a0 + u * 3.6 + (R() - 0.5) * 0.3, x = c0 + Math.cos(a) * r, y = c0 + Math.sin(a) * r, rr = S * (0.03 + 0.07 * Math.sin(PI * Math.pow(u, 0.8))) * (0.7 + R() * 0.6);
      blob(x, y, rr, '#07051A', 0.55 * Math.sin(PI * Math.min(1, u * 1.15)));
      const li = c0 + Math.cos(a - 0.12) * (r - rr * 0.4), lj = c0 + Math.sin(a - 0.12) * (r - rr * 0.4); blob(li, lj, rr * 0.55, R() < 0.5 ? '#7A5AD8' : '#4AC8C8', 0.16 * (1 - u)); } }
    // the eye: a cold light deep in the funnel
    blob(c0, c0, S * 0.16, '#5A48C0', 0.5); blob(c0, c0, S * 0.08, '#8AF0EC', 0.7); blob(c0, c0, S * 0.03, '#FFFFFF', 0.9);
    STATS.picPx += S * S; return cv; }
  /* the echoes: hazy silhouettes of the three guardian lands, and of the hall, far across the sea (base at the bottom centre) */
  function paintEcho(id, s) { const W = Math.round(12 * s), H = Math.round(6.5 * s), cv = mkc(W, H), g = cv.getContext('2d'), R = rnd(id.length * 977 + 3), gy = H * 0.92;
    const haze = { fear: '#7A3A6A', love: '#2E7A5A', sad: '#3A5A9A', hall: '#5A3A9A' }[id], lit = { fear: '#FFB060', love: '#FF9AD8', sad: '#FFC870', hall: '#3FF4FF' }[id];
    let gr = g.createRadialGradient(W / 2, gy, 0, W / 2, gy, W * 0.55); gr.addColorStop(0, rgba(haze, 0.5)); gr.addColorStop(1, rgba(haze, 0)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const dark = { fear: '#1A0E22', love: '#0A1E18', sad: '#0E1830', hall: '#140E2A' }[id]; g.fillStyle = dark;
    const win2 = (x, y, n) => { for (let i = 0; i < n; i++) { g.globalAlpha = 0.4 + R() * 0.5; g.fillStyle = lit; g.fillRect(x + (R() - 0.5) * s * 0.8, y - R() * s * 0.9, s * 0.07, s * 0.09); } g.globalAlpha = 1; g.fillStyle = dark; };
    if (id === 'fear') { // a cliff town hanging over the sea: a crag with houses on stilts and a bell tower, lanterns
      g.beginPath(); g.moveTo(W * 0.15, gy); g.lineTo(W * 0.2, H * 0.35); g.lineTo(W * 0.32, H * 0.18); g.lineTo(W * 0.5, H * 0.1); g.lineTo(W * 0.66, H * 0.2); g.lineTo(W * 0.78, H * 0.4); g.lineTo(W * 0.85, gy); g.closePath(); g.fill();
      for (let i = 0; i < 9; i++) { const x = W * (0.24 + i * 0.065), y = H * (0.3 + R() * 0.35), w = s * (0.5 + R() * 0.4), h = s * (0.5 + R() * 0.5); g.fillRect(x - w / 2, y - h, w, h); g.beginPath(); g.moveTo(x - w * 0.65, y - h); g.lineTo(x, y - h - s * 0.4); g.lineTo(x + w * 0.65, y - h); g.fill(); g.fillRect(x - s * 0.03, y, s * 0.06, s * 0.9); win2(x, y - h * 0.3, 2); }
      g.fillRect(W * 0.49, H * 0.02, s * 0.4, H * 0.12); g.beginPath(); g.moveTo(W * 0.49 - s * 0.1, H * 0.03); g.lineTo(W * 0.49 + s * 0.2, -s * 0.2); g.lineTo(W * 0.49 + s * 0.5, H * 0.03); g.fill();
      for (let i = 0; i < 10; i++) { g.globalAlpha = 0.6; g.fillStyle = '#FF7040'; g.beginPath(); g.arc(W * (0.22 + R() * 0.56), H * (0.25 + R() * 0.45), s * 0.06, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    if (id === 'love') { // the rainforest canopy: great crowns, a waterfall, orchid lights
      for (let i = 0; i < 14; i++) { const x = W * (0.08 + i * 0.065 + (R() - 0.5) * 0.03), y = H * (0.55 + R() * 0.25), r = s * (0.9 + R() * 1.1); g.fillRect(x - s * 0.1, y, s * 0.2, gy - y); g.beginPath(); g.arc(x, y, r, PI, 0); g.arc(x + r * 0.5, y - r * 0.3, r * 0.6, PI, 0); g.arc(x - r * 0.5, y - r * 0.2, r * 0.55, PI, 0); g.fill(); }
      g.fillStyle = 'rgba(200,255,240,.35)'; g.fillRect(W * 0.47, H * 0.3, s * 0.25, gy - H * 0.3); g.fillStyle = dark;
      for (let i = 0; i < 14; i++) { g.globalAlpha = 0.55; g.fillStyle = i % 3 ? lit : '#C8FF9A'; g.beginPath(); g.arc(W * (0.1 + R() * 0.8), H * (0.35 + R() * 0.4), s * 0.07, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    if (id === 'sad') { // the drowned town: roofs above the water round a clock tower, amber windows, rain
      for (let i = 0; i < 10; i++) { const x = W * (0.12 + i * 0.08), h = s * (0.6 + R() * 0.8), w = s * (0.7 + R() * 0.3); g.fillRect(x - w / 2, gy - h, w, h); g.beginPath(); g.moveTo(x - w * 0.6, gy - h); g.lineTo(x, gy - h - s * 0.55); g.lineTo(x + w * 0.6, gy - h); g.fill(); win2(x, gy - h * 0.4, 2); }
      g.fillRect(W * 0.5 - s * 0.35, gy - s * 4.2, s * 0.7, s * 4.2); g.beginPath(); g.moveTo(W * 0.5 - s * 0.5, gy - s * 4.2); g.lineTo(W * 0.5, gy - s * 5.6); g.lineTo(W * 0.5 + s * 0.5, gy - s * 4.2); g.fill();
      g.fillStyle = 'rgba(255,220,150,.7)'; g.beginPath(); g.arc(W * 0.5, gy - s * 3.6, s * 0.22, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(190,210,255,.18)'; g.lineWidth = 1; for (let i = 0; i < 40; i++) { const x = R() * W, y = R() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - s * 0.1, y + s * 0.6); g.stroke(); } }
    if (id === 'hall') { // the hall far below: its dais seen from beneath, the three doors lit on its rim, the neon city round it
      for (let i = 0; i < 22; i++) { const x = W * (0.04 + R() * 0.92), h = s * (0.8 + R() * 2.6), w = s * (0.25 + R() * 0.35); g.fillStyle = '#100A22'; g.fillRect(x - w / 2, gy - h, w, h); g.globalAlpha = 0.6; g.fillStyle = ['#3FF4FF', '#FF3FD0', '#9A6BFF'][i % 3]; g.fillRect(x - w / 2, gy - h, w, s * 0.05); g.globalAlpha = 1; }
      g.fillStyle = dark; g.beginPath(); g.ellipse(W / 2, gy - s * 1.6, W * 0.3, s * 0.75, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,210,122,.55)'; g.lineWidth = s * 0.06; g.stroke();
      for (const [dx, col] of [[-1.7, '#FF7A9A'], [0, '#FFB4DA'], [1.7, '#9AC8FF']]) { const x = W / 2 + dx * s, y = gy - s * 1.9; g.fillStyle = rgba(col, 0.55); g.beginPath(); g.moveTo(x - s * 0.42, y); g.lineTo(x - s * 0.42, y - s * 1.0); g.quadraticCurveTo(x, y - s * 1.7, x + s * 0.42, y - s * 1.0); g.lineTo(x + s * 0.42, y); g.closePath(); g.fill();
        const q = g.createRadialGradient(x, y - s * 0.7, 0, x, y - s * 0.7, s * 1.4); q.addColorStop(0, rgba(col, 0.35)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.fillRect(x - s * 1.4, y - s * 2.1, s * 2.8, s * 2.8); } }
    // the haze over it all, thicker at its foot (the sea's spray)
    gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, rgba(haze, 0.18)); gr.addColorStop(1, rgba('#3A6A78', 0.6)); g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    STATS.picPx += W * H; return cv; }
  /* the storm's light rippling through the film of water on the platform: a web of bright lines (seamless) */
  function paintCaustic(S) { const cv = mkc(S, S), g = cv.getContext('2d'), R = rnd(2718); g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const x0 = R() * S, y0 = R() * S, a = R() * TAU, l = S * (0.25 + R() * 0.35), bx = Math.cos(a) * l, by = Math.sin(a) * l, cx2 = (R() - 0.5) * l * 0.8, cy2 = (R() - 0.5) * l * 0.8;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { for (const [w, al] of [[3.2, 0.12], [1.2, 0.45]]) { g.strokeStyle = `rgba(170,255,240,${al})`; g.lineWidth = w * S / 256; g.beginPath(); g.moveTo(x0 + ox, y0 + oy); g.quadraticCurveTo(x0 + ox + bx / 2 + cx2, y0 + oy + by / 2 + cy2, x0 + ox + bx, y0 + oy + by); g.stroke(); } } }
    STATS.picPx += S * S; return cv; }
  function glowPic(col) { const s = mkc(64, 64), g = s.getContext('2d'), q = hx(col), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32), cs = `${q[0]},${q[1]},${q[2]}`;
    gr.addColorStop(0, `rgba(${cs},1)`); gr.addColorStop(0.3, `rgba(${cs},.5)`); gr.addColorStop(0.65, `rgba(${cs},.12)`); gr.addColorStop(1, `rgba(${cs},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return s; }
  function picsPrep() { const lo = lowFx(), key = lo ? 'l' : 'h'; if (PIC.key === key) return; picsFree(); PIC.key = key;
    PIC.water = paintWater(lo ? 256 : 512, 101, lo ? 160 : 300); PIC.water2 = null; PIC.swirl = paintSwirl(lo ? 640 : 1024, 0); PIC.swirl2 = lo ? null : paintSwirl(1024, 1); PIC.sky = paintSky(lo ? 640 : 1024); PIC.vortex = paintVortex(lo ? 256 : 512);
    for (const id of ['fear', 'love', 'sad', 'hall']) PIC.echo[id] = paintEcho(id, lo ? 22 : 34);
    PIC.caustic = lo ? null : paintCaustic(256); PIC.foam = glowPic('#E8FFF8'); PIC.glowT = glowPic('#9AF8F0'); PIC.glowW = glowPic('#F4F0FF'); }
  function patOf(c, cv) { let m = PIC.pats.get(c); if (!m) { m = new Map(); PIC.pats.set(c, m); } let p = m.get(cv); if (!p) { p = c.createPattern(cv, 'repeat'); m.set(cv, p); } return p; }

  /* ======================= THE LIVE PIECES: lightning, spray (pooled) ======================= */
  const LIVE = { t: 0, bolt: null, nextBolt: 3, flash: 0, spray: [], nextSpray: 0, lastT: -1, C: null, g: null };
  for (let i = 0; i < 28; i++) LIVE.spray.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, s: 1 });
  const BOLTS = (() => { const out = [], R = rnd(4711); for (let b = 0; b < 5; b++) { const pts = [[0, 0]]; let x = 0, y = 0; const n = 11; for (let i = 1; i <= n; i++) { x += (R() - 0.5) * 2.4; y += 1.1 + R() * 0.8; pts.push([x, y]); }
      const br = []; for (let k = 0; k < 2; k++) { const i0 = 2 + Math.floor(R() * 6), p = pts[i0], q = [[p[0], p[1]]]; let bx = p[0], by = p[1]; for (let i = 0; i < 4; i++) { bx += (R() - 0.3) * 2.2 * (k ? -1 : 1); by += 0.8 + R() * 0.6; q.push([bx, by]); } br.push(q); }
      out.push({ pts, br }); } return out; })();
  function liveTick(t, C, g) { const dt = LIVE.lastT < 0 ? 0 : cl(t - LIVE.lastT, 0, 0.1); LIVE.lastT = t; LIVE.t = t; LIVE.C = C; LIVE.g = g;
    if (still()) { LIVE.bolt = null; LIVE.flash = 0; for (const p of LIVE.spray) p.on = false; return; }
    // lightning round the vortex: a bolt every few seconds (rarer with lowFx), each a strike and a flicker
    LIVE.nextBolt -= dt; if (LIVE.bolt) { LIVE.bolt.t += dt; if (LIVE.bolt.t > 0.42) LIVE.bolt = null; }
    if (LIVE.nextBolt <= 0) { LIVE.nextBolt = (lowFx() ? 7 : 3.2) + Math.random() * 4; LIVE.bolt = { t: 0, i: Math.floor(Math.random() * BOLTS.length), a: PI + (Math.random() - 0.5) * 2.6, ox: (Math.random() - 0.5) * 8 }; STATS.bolts++; }
    LIVE.flash = LIVE.bolt ? Math.max(0, 1 - LIVE.bolt.t / 0.18) * 0.7 + (LIVE.bolt.t > 0.22 && LIVE.bolt.t < 0.3 ? 0.4 : 0) : 0;
    // spray where the surf breaks on the rim (not with lowFx)
    if (!lowFx()) { LIVE.nextSpray -= dt; if (LIVE.nextSpray <= 0) { LIVE.nextSpray = 0.08 + Math.random() * 0.14; const a = Math.random() * TAU, r = g.RT + 0.35, n = 3 + Math.floor(Math.random() * 4);
        for (let k = 0; k < n; k++) { const p = LIVE.spray.find(q => !q.on); if (!p) break; Object.assign(p, { on: true, x: Math.cos(a) * r + (Math.random() - 0.5) * 0.6, y: Math.sin(a) * r + (Math.random() - 0.5) * 0.3, z: -WL, vx: Math.cos(a) * (0.4 + Math.random() * 0.8), vy: Math.sin(a) * (0.4 + Math.random() * 0.8), vz: 2.2 + Math.random() * 2.6, life: 0, max: 0.7 + Math.random() * 0.5, s: 0.25 + Math.random() * 0.35 }); STATS.spray++; } } }
    for (const p of LIVE.spray) if (p.on) { p.life += dt; if (p.life >= p.max) { p.on = false; continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 6.5 * dt; } }

  /* ======================= THE BACKDROP (GAP_EXT.r13abyss.back) ======================= */
  let ARENA = null;   // ({ cx, cy, R } of the arena map, from the stage's hook)
  const SEA = { cv: null };
  /* the shared budget for decorations (09c FXB): the spindrift, the caustics, the surf's foam, the spray are thinned under load first */
  const keepFx = (h, tier, px2) => { try { return typeof FXB === 'undefined' || !FXB.on || FXB.keepH(h, tier, px2); } catch (e) { return true; } };
  const SKIP = k => { const v = win('__CA_SKIP'); return !!v && v.indexOf(k) >= 0; };   // (tests: time the pieces)
  function back(c, o, AR) { if (off() || !AR || typeof document === 'undefined') return false; const t0 = nowMs();
    try { picsPrep(); } catch (e) { if (typeof console !== 'undefined') console.warn('Cthulhu arena: pictures', e); return false; }
    ARENA = AR; const W = o.W, H = o.H, T = o.T, t = still() ? 0 : (o.t || 0), g = geo(AR.R), lo = lowFx(), k = kOf(c);
    if (!LIVE.g || LIVE.g.R0 !== g.R0) LIVE.g = g;
    const cx = (AR.cx - o.camX) * T + W / 2, cy = (AR.cy - o.camY) * T + H / 2, wy = cy + WL * ZK * T;   // (the arena's centre on the screen; the sea's plane: the waterline)
    const big = Math.hypot(W, H) * 1.5 + T * 4;
    c.save();
    // (nothing of the sea is painted under the platform's middle: the tiles cover it there; the chip's notch reaches in to r - 1.7)
    c.beginPath(); c.rect(-W * 2, -H * 2, W * 5, H * 5); c.arc(cx, cy, (g.RT - g.CH.d - 0.25) * T, 0, TAU, true); c.clip('evenodd');
    // the sea: its body and the swell and foam arms drawn into the whirl (one picture, turning), a layer of whitecaps turning a little
    // faster, the spindrift faster still (a decoration: thinned under load). All soft: painted at half the screen's sharpness into a
    // buffer each frame and laid once (three layers for the price of one and a bit)
    { const m = c.getTransform ? c.getTransform() : null, rolled = !!m && (Math.abs(m.b) > 1e-6 || Math.abs(m.c) > 1e-6), RR = Math.hypot(W, H) / 2, ox = rolled ? RR - W / 2 : 0, oy = rolled ? RR - H / 2 : 0, q = (lo ? 0.4 : 0.5) * k;
      const bw = Math.ceil((W + 2 * ox) * q), bh = Math.ceil((H + 2 * oy) * q), B = SEA.cv || (SEA.cv = mkc(bw, bh)); if (B.width !== bw || B.height !== bh) { B.width = bw; B.height = bh; }
      const b = B.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.fillStyle = COL.DEEP; b.fillRect(0, 0, bw, bh); b.setTransform(q, 0, 0, q, ox * q, oy * q);
      const sp = 28 * T;
      if (PIC.swirl && !SKIP('swirl')) { b.save(); b.translate(cx, wy); b.rotate(-t * 0.03); b.drawImage(PIC.swirl, -sp, -sp, sp * 2, sp * 2); b.restore(); }
      if (!SKIP('wave') && !lo && PIC.water) { const p = patOf(b, PIC.water); if (p) { b.save(); b.globalAlpha = 0.6; b.translate(cx, wy); b.rotate(-t * 0.02); const s2 = SW * T / PIC.water.width; b.scale(s2, s2); b.fillStyle = p; const R2 = big / s2; b.fillRect(-R2, -R2, R2 * 2, R2 * 2); b.restore(); } }
      if (PIC.swirl2 && !SKIP('swirl') && keepFx(0.31, 0, W * H * 0.15)) { b.save(); b.translate(cx, wy); b.rotate(-t * 0.07 + 0.8); b.globalAlpha = 0.6; b.drawImage(PIC.swirl2, -sp, -sp, sp * 2, sp * 2); b.restore(); }
      c.drawImage(B, -ox, -oy, W + 2 * ox, H + 2 * oy); }
    // the sky folding up beyond the horizon, the vortex over his shoulders, the lightning (a little slower than the sea: parallax)
    const par = 0.9, scx = W / 2 + (AR.cx - o.camX) * T * par, scy = H / 2 + (AR.cy - o.camY) * T * par;
    if (PIC.sky && !SKIP('sky')) { const sp2 = SKY_SPAN / 2 * T; c.save(); c.beginPath(); c.rect(-W * 2, -H * 2, W * 5, H * 5); c.arc(scx, scy, 18.6 * T, 0, TAU, true); c.clip('evenodd'); c.drawImage(PIC.sky, scx - sp2, scy - sp2, sp2 * 2, sp2 * 2); c.restore(); }   // (transparent inside 18.5 tiles: not laid there at all)
    const vx = scx, vy = scy - 29 * T, vr = 14 * T;
    if (PIC.vortex) { c.save(); c.translate(vx, vy); c.rotate(t * 0.06); c.globalAlpha = 0.9; c.drawImage(PIC.vortex, -vr, -vr, vr * 2, vr * 2); c.restore(); }
    if (LIVE.flash > 0.01 && PIC.glowW) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, LIVE.flash) * 0.55; c.drawImage(PIC.glowW, vx - vr * 1.4, vy - vr * 1.4, vr * 2.8, vr * 2.8); c.restore(); }
    if (LIVE.bolt) drawBolt(c, vx, vy, vr, T);
    // the echoes of the three lands (and the hall, past the south rim), hazy, on the horizon
    const echo = (id, o2, r, w) => { const cv = PIC.echo[id]; if (!cv) return; const a = -PI / 2 + o2, x = scx + Math.cos(a) * r * T, y = scy + Math.sin(a) * r * T, ww = w * T, hh = ww * cv.height / cv.width;
      c.save(); c.translate(x, y); c.rotate(a + PI / 2); c.globalAlpha = 0.62; c.drawImage(cv, -ww / 2, -hh, ww, hh); c.restore(); };
    echo('fear', -0.62, 22.5, 12); echo('love', 0.02, 24.5, 15); echo('sad', 0.64, 22.5, 12); echo('hall', PI, 23, 13);
    // the ruins, standing in the sea (their tops away from the arena), each with its foam and its wake
    const rp = RS.done && !SKIP('ruins') ? RS.pics : null;
    if (rp) for (let i = 0; i < RUINS.length; i++) { const Rn = RUINS[i]; if (lo && i % 3 === 2) continue; const p = rp[RUIN_KINDS[Rn.k][0]]; if (!p) continue;
      const a = -PI / 2 + Rn.o, x = cx + Math.cos(a) * Rn.r * T, y = wy + Math.sin(a) * Rn.r * T, sc = T * Rn.sc / p.s, ww = p.W * sc, hh = p.H * sc;
      if (x + hh < -W * 0.5 || x - hh > W * 1.5 || y + hh < -H * 0.5 || y - hh > H * 1.5) continue;
      c.save(); c.translate(x, y); c.rotate(a + PI / 2);
      if (PIC.foam) { const fw = T * 2.6 * Rn.sc, pu = 0.65 + 0.35 * Math.sin(t * 1.6 + i * 1.9); c.globalAlpha = (Rn.hz ? 0.3 : 0.5) * pu; c.drawImage(PIC.foam, -fw, -fw * 0.3, fw * 2, fw * 0.6); }
      c.globalAlpha = 1; c.drawImage(Rn.hz >= 1 ? p.hz2 : Rn.hz > 0 ? p.hz1 : p.cv, -p.ox * sc, -p.oy * sc, ww, hh);
      c.restore(); }
    const n0 = lo ? 24 : 48;
    // the surf breaking round the rim: blobs of foam swelling and fading round the waterline
    if (PIC.foam && !SKIP('foam') && keepFx(0.43, 0, n0 * T * T * 1.5)) { const n = lo ? 24 : 48, rr = (g.RT + 0.45) * T; c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.07 * Math.sin(i * 3.1), pu = 0.5 + 0.5 * Math.sin(t * (1.7 + (i % 5) * 0.21) + i * 2.39); if (pu < 0.25) continue; const x = cx + Math.cos(a) * rr, y = wy + Math.sin(a) * rr, s = T * (0.7 + 0.6 * pu);
        c.globalAlpha = 0.16 * pu; c.drawImage(PIC.foam, x - s, y - s * 0.55, s * 2, s * 1.1); }
      c.restore(); }
    c.restore();
    STATS.backMs = STATS.backMs * 0.9 + (nowMs() - t0) * 0.1; void k; return true; }
  function drawBolt(c, vx, vy, vr, T) { const B = LIVE.bolt, bl = BOLTS[B.i], u = B.t, on = u < 0.12 || (u > 0.22 && u < 0.32); if (!on) return; const s = T * 0.62, x0 = vx + B.ox * T * 0.4, y0 = vy + vr * 0.2;
    c.save(); c.translate(x0, y0); c.rotate(B.a); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round';
    const path = pts => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0] * s, p[1] * s) : c.moveTo(p[0] * s, p[1] * s))); };
    for (const [w, col, a] of [[T * 0.9, '#7A6AFF', 0.18], [T * 0.35, '#B8F8FF', 0.5], [T * 0.1, '#FFFFFF', 0.95]]) { c.strokeStyle = col; c.globalAlpha = a; c.lineWidth = Math.max(1, w); path(bl.pts); c.stroke(); for (const b of bl.br) { c.lineWidth = Math.max(1, w * 0.55); path(b); c.stroke(); } }
    c.restore(); }

  /* ======================= THE GROUND (the stage's drawGround: under every warning) ======================= */
  function drawGround(c, X, C, T0) { if (off() || typeof document === 'undefined') return false; const t0 = nowMs(), T = X.Tz(), k = kOf(c), g = geo(C.r), t = (T0 && T0.t) || 0;
    let ok = false; try { ok = platPrep(T * k, C.r, !playing()); ruinsPrep(T * k, !playing()); } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('Cthulhu arena: prep', e); ok = false; }
    liveTick(t, C, g);
    if (!ok) return false;
    if (!SKIP('deep')) try { drawDeep(c, X, C, T0, g, t); } catch (e) { /* (no deep) */ }
    const W = X.W(), H = X.H(), rl = Math.max(W, H);
    if (!SKIP('tiles')) for (const tl of PT.tiles) { if (!tl) continue; const x = X.sx(C.x + tl.x), y = X.sy(C.y + tl.y), w = PT.tw * T, h = PT.th * T; if (x > W + rl || y > H + rl || x + w < -rl || y + h < -rl) continue; c.drawImage(tl.cv, x, y, w + 0.5, h + 0.5); }
    // the storm's light rippling through the water film on the stone (faint: the floor stays calm under the warnings)
    if (PIC.caustic && !calm() && !SKIP('caustic') && keepFx(0.57, 0, PI * 2 * 13.4 * T * T)) { const p = patOf(c, PIC.caustic); if (p) { const Xc = X.sx(C.x), Yc = X.sy(C.y); c.save(); c.beginPath(); for (let i = 0; i < 2; i++) { const a = t * 0.05 + i * PI, rr = (3.5 + 3 * Math.sin(t * 0.07 + i * 2)) * T, px = Xc + Math.cos(a) * rr, py = Yc + Math.sin(a) * rr * 0.8; c.moveTo(px + 4.2 * T, py); c.ellipse(px, py, 4.2 * T, 3.2 * T, 0, 0, TAU); } c.clip(); c.beginPath(); c.arc(Xc, Yc, (g.RG - 0.1) * T, 0, TAU); c.clip(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.09;
        c.translate(Xc + t * T * 0.22, Yc + t * T * 0.13); const sc = 5 * T / PIC.caustic.width; c.scale(sc, sc); c.fillStyle = p; const R2 = (g.RG + 2) * T / sc; c.fillRect(-R2 - t * T * 0.22 / sc, -R2 - t * T * 0.13 / sc, R2 * 2, R2 * 2); c.restore(); } }
    // the spray thrown up where the surf breaks (in front of the face on the south)
    if (PIC.foam && !lowFx()) { c.save(); c.globalCompositeOperation = 'lighter'; for (const p of LIVE.spray) { if (!p.on) continue; if (!keepFx(p.h || (p.h = Math.random()), 1, T * T * p.s * p.s * 4)) continue; const u = p.life / p.max, x = X.sx(C.x + p.x), y = X.sy(C.y + p.y) - p.z * ZK * T, s = T * p.s * (0.6 + u * 0.8);
        c.globalAlpha = 0.5 * (1 - u) * Math.min(1, u * 6); c.drawImage(PIC.foam, x - s, y - s, s * 2, s * 2); } c.restore(); }
    STATS.frames++; STATS.groundMs = STATS.groundMs * 0.9 + (nowMs() - t0) * 0.1; STATS.ms = +(STATS.groundMs + STATS.backMs).toFixed(3); return true; }

  /* ======================= the loading screen, the release ======================= */
  function preload(Pp) { if (off()) return []; const jobs = []; let ppt = 30, r0 = 12.3; try { ppt = (Pp.T || Pp.Tz()) * kOf(Pp.c) * 0.6; } catch (e) {} try { if (typeof R13_CTHU !== 'undefined' && R13_CTHU.test && R13_CTHU.test.AR) r0 = R13_CTHU.test.AR.R; } catch (e) {}   // (ppt: the arena's camera, zoom 0.56 to 0.72)
    jobs.push(() => { try { picsPrep(); deepPic(); } catch (e) {} });
    for (let i = 0; i < 18; i++) jobs.push(() => { try { platPrep(ppt, r0, false); } catch (e) {} });
    for (let i = 0; i < RUIN_KINDS.length + 1; i++) jobs.push(() => { try { ruinsPrep(ppt, false); } catch (e) {} });
    return jobs; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13ca) { Rf.__r13ca = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { if (Pp && Pp.F && Pp.F.biome === 'r13deep') b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ } }
  hookRift();
  function release() { if (SEA.cv) { SEA.cv.width = SEA.cv.height = 1; SEA.cv = null; } tilesFree(PT); if (PT.next) { tilesFree(PT.next); PT.next = null; } ruinsFree(); picsFree(); freeMeshes(); LIVE.bolt = null; LIVE.lastT = -1; for (const p of LIVE.spray) p.on = false; STATS.tilePx = 0; }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__r13caRel) { const c0 = GD.create; GD.__r13caRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { if (PT.tiles.length || PIC.key || RS.key) release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }

  /* ======================= tests: a studio picture of the arena alone (no stage), the state ======================= */
  const test = {
    glBase, geo, RUINS, get PT() { return PT; }, get RS() { return RS; }, get LIVE() { return LIVE; },
    /* the arena drawn alone into a canvas: o = { W, H, T (px per tile), camX, camY (tiles from the centre), roll, t, r0, deep: show the doors } */
    preview(o) { o = Object.assign({ W: 390, H: 844, T: 21, camX: 0, camY: -2.6, roll: 0, t: 4, r0: 12.3, dpr: 1 }, o || {}); const cv = mkc(o.W * o.dpr, o.H * o.dpr), c = cv.getContext('2d'); c.scale(o.dpr, o.dpr);
      const AR = { cx: 0, cy: 0, R: o.r0 }, X = { Tz: () => o.T, W: () => o.W, H: () => o.H, sx: x => (x - o.camX) * o.T + o.W / 2, sy: y => (y - o.camY) * o.T + o.H / 2 };
      if (o.roll) { c.translate(o.W / 2, o.H / 2); c.rotate(-o.roll); c.translate(-o.W / 2, -o.H / 2); }
      picsPrep(); ruinsPrep(o.T * o.dpr, true); platPrep(o.T * o.dpr, o.r0, true);
      LIVE.lastT = -1; if (o.bolt) { LIVE.bolt = { t: 0.05, i: 1, a: PI + 0.7, ox: 2 }; LIVE.flash = 0.6; } else { LIVE.bolt = null; LIVE.flash = 0; }
      if (o.only !== 'ground') back(c, { W: o.W, H: o.H, T: o.T, camX: o.camX, camY: o.camY, t: o.t }, AR); else { c.fillStyle = '#F0F'; c.fillRect(-o.W, -o.H, o.W * 3, o.H * 3); }
      const drew = o.only === 'back' ? false : drawGround(c, X, { x: 0, y: 0, r: o.r0 }, { t: o.t, began: false });
      return { url: cv.toDataURL('image/png'), drew, stats: Object.assign({}, STATS) }; },
  };
  return { drawGround, back, preload, release, test, get stats() { return Object.assign({ gl: glBase(), done: PT.done, ruinsDone: RS.done, mb: +((STATS.tilePx + STATS.ruinPx + STATS.picPx) * 4 / 1048576).toFixed(2) }, STATS); } };
})();
if (typeof window !== 'undefined') window.R13_CTHU_ARENA = R13_CTHU_ARENA;
