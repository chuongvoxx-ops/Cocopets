/* ---------- (R13 HN) R13_HALL: the Hall of Three Doors finished as a neon sci-fi city (the user's brief docs/RIFT13-BRIEF-2.md 5) ----------
   The user's concept art: the round black-green dais with its pool, its twelve gold seal lines and the floating die, the three doors
   on its north rim (Fear's broken arch of ivory teeth, Love's flowering fig roots crowned by a pink orchid, Sadness's silver teardrop
   with rain rising inside), a dark moon overhead, and all round it a city of neon towers: a metropolis falling away into cloud below,
   another hanging upside down from the ocean above.
   THE CITY (GAP_EXT.r13neon, the backdrop seen through every gap of the hall, in place of Rift 12's 'cathdeep'): a HALL-ONLY variant of
   Fear's backdrop (20zzm3 skyBack + 20zzm3c R13_FEAR_CITY; Fear and its boss room keep their own): the same folded tunnel of streets
   (each street standing on its side of the fold: below the platform the metropolis upright, falling away ring after ring into cloud;
   overhead the inverted skyline hanging toward it), the same depth rings, parallax and mist; the basalt columns turned into clustered
   towers of black glass and brushed metal (recessed lit windows, neon edges in electric cyan, violet and magenta, rooftop beacons), the
   hanging huts into suspended high-rises on pylons, the rope bridges into illuminated skybridges, the lift cages into glass transit
   pods; abstract signs flicker on the nearest towers, beacons blink, and a train of lights slips across a distant bridge and vanishes
   into the fog. A dark gap stays behind each doorway (so the doors read against it) and the dark moon overhead is left clear for
   Cthulhu's reveal. On the third return the skyline dims as the die opens into the launch ring.
   THE DAIS, THE DIE, THE DOORS (GPU models, GLM, materials HN-HALL-MAT 2100..2139 in 20k5uz): the dais (polished black-green slabs with
   engraved seams, jade swirl inlays, the twelve gold seal lines and three gold rings, inset brushed-metal panels with neon strips, a
   bevelled rim with gold trim and lit panels, the chipped edge on the east, the pool's basin) rendered ONCE a zoom into a grid of
   pictures laid under everything; the die (polished obsidian, gold bevels, recessed luminous pips; the faces as R13's: opposite faces
   add to seven, the face toward the viewer the saved roll) rendered live while it turns and kept while it is still; the three door
   frames rendered once a zoom (their thresholds painted in 2D: a dark gap when locked, the door's light streaming when open, the
   completed arena when cleared). Neon ripples cross the pool every frame; after the roll one pulse runs from the pool to the opened door.
   Without WebGL (or __R13_GL = 0, or a software rasteriser unless __R13_GL = 1): R13's own 2D die, doors and lines, with the city's
   towers painted in 2D. lowFx: fewer rings, fewer towers, no signs or train, no ripples. Reduced motion: nothing moves by itself.
   window.__R13_HALL = 0: the hall exactly as before (Rift 12's backdrop, R13's 2D pictures).
   (R13 DR, the user's brief docs/RIFT13-BRIEF-3.md 1) the doors are now sculpted 3D models (20zzm1d R13_DOORS, materials DOORS-MAT 2230..2259):
   drawDoor draws them with their states (locked / open / cleared), their opening (live while it plays), their portals and their light in
   the pool (THE DOORS IN 3D below); window.__R13_DOORS3 = 0: the v585 door frames above.
   API (global R13_HALL): attach(X, self, H, o) -> the hall's painter { update(dt), drawGround(c) -> drew the dais?, drawDie(c, X, Y, T, M,
   glow, bob) -> drew?, drawDoor(c, X, Y, T, id, state, t) -> drew?, drawOver(c) }, preload(P), release(), test, stats. */
var R13_HALL = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, HAS_W = typeof window !== 'undefined';
  const win = k => { try { return HAS_W ? window[k] : undefined; } catch (e) { return undefined; } };
  const off = () => win('__R13_HALL') === 0;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const still = () => win('__R13_STILL') === 1 || (typeof reduceMotion !== 'undefined' && !!reduceMotion);   // (__R13_STILL = 1: as reduced motion, for tests)
  const calm = () => lowFx() || still();
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u, ease = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const hx = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (h, a) => { const q = hx(h); return `rgba(${q[0]},${q[1]},${q[2]},${cl(a, 0, 1).toFixed(3)})`; };
  const mix = (h1, h2, u) => { const a = hx(h1), b = hx(h2); return '#' + [0, 1, 2].map(i => Math.round(lerp(a[i], b[i], cl(u, 0, 1))).toString(16).padStart(2, '0')).join(''); };
  const rnd = s => { let q = (Math.abs(Math.round(s)) * 9301 + 49297) % 233280 || 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? cl(Math.hypot(m.a, m.b), 0.5, 4) : 1) * DRAWK.world /* v680 */; };
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const vnrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const STATS = { gl: 0, flat: 0, bakeMs: 0, dais: '', daisPx: 0, die: 0, dieCache: 0, doors: '', towers: 0, strips: 0, px: 0, rings: 0, frames: 0, backMs: 0, pulse: 0, log: [] };
  const C = { CY: '#3FF4FF', MG: '#FF3FD0', VI: '#9A6BFF', GOLD: '#FFD27A', GOLD_HI: '#FFE9B0', NIGHT: '#070816', BEACON: '#FF3A4A' };
  let GS = null;
  function glowS(col) { GS = GS || {}; if (GS[col]) return GS[col]; const s = mkc(64, 64), g = s.getContext('2d'), q = hx(col), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32), cs = `${q[0]},${q[1]},${q[2]}`;
    gr.addColorStop(0, `rgba(${cs},1)`); gr.addColorStop(0.25, `rgba(${cs},.55)`); gr.addColorStop(0.6, `rgba(${cs},.14)`); gr.addColorStop(1, `rgba(${cs},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (GS[col] = s); }
  /* (R13 HN2) a neon edge's bloom: a soft vertical streak of light along it */
  function streak(c, x, y, len, w, col, a) { if (!(a > 0.01) || !(len > 1)) return; const gr = c.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.5, rgba(col, Math.min(1, a))); gr.addColorStop(1, rgba(col, 0)); c.globalAlpha = 1; c.fillStyle = gr; c.fillRect(x - w, y - len / 2, w * 2, len); }
  let DS = null; function dashS(col) { DS = DS || {}; if (DS[col]) return DS[col]; const s = mkc(64, 8), g = s.getContext('2d'), gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.85, rgba(col, 0.9)); gr.addColorStop(1, rgba('#FFFFFF', 1)); g.fillStyle = gr; g.fillRect(0, 2, 64, 4); g.globalAlpha = 0.35; g.fillRect(0, 0, 64, 8); return (DS[col] = s); }
  const glow = (c, x, y, r, col, a) => { if (!(a > 0.01) || !(r > 0.3)) return; c.globalAlpha = Math.min(1, a); c.drawImage(glowS(col), x - r, y - r, r * 2, r * 2); };

  /* ======================= the GPU ======================= */
  let NOGL = false, FAILS = 0, FAILT = 0, GLWAIT = 0;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || off() || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__R13_GL') !== 1) return false; } catch (e) { return false; } return true; }
  function glPending() { if (NOGL || off() || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { const S = GLM.stats; if (S.failed || (S.soft && win('__R13_GL') !== 1)) return false; } catch (e) { return false; } const t = nowMs(); if (!GLWAIT) GLWAIT = t; return t - GLWAIT < 12000; }
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  const BW = { t: -1e9, n: 0 }; function budget() { const t = nowMs(); if (t - BW.t > 16) { BW.t = t; BW.n = 0; } return !playing() || win('__R13_NOBUDGET') === 1 || BW.n < 1; }
  const ID = { DAIS: 2100, RIMF: 2100.1, BASIN: 2100.2, CHIP: 2100.3, GOLDT: 2100.4, OBS: 2101, PIP: 2101.1, IVORY: 2102, BASALT: 2102.1, BARK: 2102.2, PETAL: 2102.3, SILVER: 2102.4,
    LEAF: 2103, BLOS: 2103.1, LIP: 2103.2, GOLD: 2103.3, DROP: 2103.4, GLASS: 2104, METAL: 2104.1, NEONC: 2104.2, NEONM: 2104.3, NEONV: 2104.4, BEACON: 2105, POD: 2105.1, SIGN: 2105.2, DARKM: 2105.3 };
  const LT = { key: [0.78, 0.74, 1.0], rim: [0.35, 0.9, 1.1], lk: vnrm([-0.45, 0.5, 0.74]), ls: vnrm([-0.3, 0.4, 0.86]), lr: vnrm([0.4, -0.7, -0.5]) };
  const GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195];
  /* one GLM pass of items ({ mesh, R: [x, y, z] columns, o, glow, kind, wear }) seen through a projection P (P(p) -> [x, y] px; px, py,
     pd, v, up the pass's rows) into a picture covering the window [x0, y0, W, H] px; null on failure */
  function pass(items, Pj, x0, y0, W, H, o) { o = o || {};
    const S = { px: Pj.px, py: Pj.py, pd: Pj.pd, cl: [2 * Pj.s / W, -2 * x0 / W - 1, -2 * Pj.s / H, 1 + 2 * y0 / H], v: Pj.v, lk: o.lk || LT.lk, ls: LT.ls, lr: LT.lr, up: Pj.up, low: lowFx(), rim: o.rim || LT.rim, amb: o.amb || LT.key, t: o.t || 1.7,
      outline: o.outline == null ? 0 : o.outline, outlineCol: [0.02, 0.02, 0.05], keep: o.keep == null ? 2 : o.keep };
    const its = items.map(it => ({ mesh: it.mesh, R0: new Float32Array(it.R[0]), R1: new Float32Array(it.R[1]), R2: new Float32Array(it.R[2]), T: new Float32Array(it.o || [0, 0, 0]), alpha: 1, glow: it.glow || 0, glow2: 0, spill: 0, kind: it.kind || 0, wear: it.wear == null ? 0.4 : it.wear, fx: 0, outline: it.outline }));
    let cvs = null; try { cvs = GLM.render(W, H, S, its); } catch (e) { cvs = null; failed(); if (typeof console !== 'undefined') console.warn('R13_HALL pass', e); }
    return cvs; }
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const copy = (cvs, W, H) => { const cv = mkc(W, H); cv.getContext('2d').drawImage(cvs, 0, 0, W, H, 0, 0, W, H); return cv; };

  /* ======================= THE MODELS ======================= */
  const DAIS_R = 11.75, POOL_R = 2.25, CHIP = { a: 0, w: 0.16, d: 0.7 };   // (the dais in tiles; the chipped edge faces east)
  /* the dais: its top (a polar grid from the pool's edge to the rim), the pool's basin and wall, the bevelled gold trim, the rim's face,
     its underside tapering away; the chip: the rim bitten in round the east */
  function daisMesh(q) { const B = GLM.builder(1), nu = Math.round(144 * q), chipK = th => { const d = Math.abs(Math.atan2(Math.sin(th - CHIP.a), Math.cos(th - CHIP.a))); return d < CHIP.w ? Math.pow(1 - d / CHIP.w, 1.5) : 0; };
    /* a band of the dais turned round its axis between profile points { r, z, bite (how much the chip bites the radius), rows, m, e };
       flip: the profile runs outward or down (the normals turned out and up) */
    const ring = (prof, flip) => { for (let j = 0; j < prof.length - 1; j++) { const A = prof[j], Bp = prof[j + 1], chipM = Bp.m || A.m;
      B.surf((u, v) => { const th = u * TAU, ck = chipK(th), bite = lerp(A.bite || 0, Bp.bite || 0, v), r = lerp(A.r, Bp.r, v) - ck * CHIP.d * bite, z = lerp(A.z, Bp.z, v) - ck * 0.16 * bite; return [Math.cos(th) * r, Math.sin(th) * r, z]; }, nu, A.rows || 1,
        (u, v) => (chipK(u * TAU) > 0.12 && lerp(A.bite || 0, Bp.bite || 0, v) > 0.25 ? ID.CHIP : A.m), { e: () => A.e || 0, flip }); } };
    // the top, from the pool's gold lip to the rim
    ring([{ r: POOL_R + 0.12, z: 0, m: ID.DAIS, rows: Math.round(24 * q) }, { r: DAIS_R - 1.1, z: 0, m: ID.DAIS, rows: 3 }, { r: DAIS_R - 0.02, z: 0, bite: 1, m: ID.DAIS }], true);
    // the bevelled gold trim, the rim's face (dressed stone, panels), its underside tapering away
    ring([{ r: DAIS_R - 0.02, z: 0, bite: 1, m: ID.GOLDT, e: 1 }, { r: DAIS_R + 0.14, z: -0.07, bite: 1, m: ID.GOLDT, e: 1 }, { r: DAIS_R + 0.2, z: -0.2, bite: 1, m: ID.RIMF, rows: 4 }, { r: DAIS_R + 0.22, z: -1.15, bite: 1, m: ID.RIMF, rows: 2 },
      { r: DAIS_R - 0.4, z: -1.45, bite: 1, m: ID.RIMF }, { r: DAIS_R - 2.6, z: -2.6, bite: 0.6, m: ID.RIMF }], true);
    // the pool: its gold lip, its wall, its basin (the profile runs inward: the normals face in and up)
    ring([{ r: POOL_R + 0.12, z: 0, m: ID.GOLDT, e: 1 }, { r: POOL_R, z: -0.02, m: ID.GOLDT, e: 1 }, { r: POOL_R - 0.02, z: -0.16, m: ID.BASIN, rows: 3 }, { r: 0.01, z: -0.2, m: ID.BASIN }], false);
    // broken stones fallen from the chip (on the face below it)
    const R = rnd(91); for (let i = 0; i < 5; i++) { const th = CHIP.a + (R() - 0.5) * CHIP.w * 1.4, r = DAIS_R - 0.2 + R() * 0.4; B.push([Math.cos(th + 0.5), Math.sin(th + 0.5), 0], [-Math.sin(th + 0.5), Math.cos(th + 0.5), 0], [0, 0, 1], [Math.cos(th) * r, Math.sin(th) * r, -0.5 - R() * 0.6]); B.box([0, 0, 0], [0.12 + R() * 0.1, 0.1 + R() * 0.08, 0.1], 0.02, ID.CHIP); B.pop(); }
    return B.done(); }
  /* the die: a bevelled cube of obsidian (its bevels gold), each face's pips (R13's faces: +z 1, -z 6, +x 3, -x 4, +y 2, -y 5): a gold lip
     round a luminous disc set just into the face (the shader darkens the disc's rim, so it reads recessed) */
  const FACES = [{ n: [0, 0, 1], v: 1 }, { n: [0, 0, -1], v: 6 }, { n: [1, 0, 0], v: 3 }, { n: [-1, 0, 0], v: 4 }, { n: [0, 1, 0], v: 2 }, { n: [0, -1, 0], v: 5 }];
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  function dieMesh(q) { const B = GLM.builder(q); B.box([0, 0, 0], [1, 1, 1], 0.2, ID.OBS);
    for (const f of FACES) { const z = f.n, x = Math.abs(z[0]) ? [0, 1, 0] : [1, 0, 0], y = vcross(z, x);
      B.push(x, y, z, [0, 0, 0]); for (const [u, v] of PIPS[f.v]) { const pu = u * 0.5, pv = v * 0.5, r = f.v === 1 ? 0.24 : 0.17;
        B.tor([pu, pv, 1.0], r, 0.03, ID.GOLD, { seg: 18, rseg: 5 });
        B.ell([pu, pv, 0.995], [r * 0.92, r * 0.92, 0.035], ID.PIP, { seg: 18, rings: 5, th1: PI / 2 }); }
      B.pop(); }
    return B.done(); }
  /* Fear's door: two dark basalt jambs, an arch of ivory teeth pointing inward (one broken away: the arch is broken there), a split lintel */
  function fearDoorMesh(q) { const B = GLM.builder(q), rx = 1.62, rz = 3.65, cz = 2.15;
    for (const s of [-1, 1]) { B.box([s * 1.55, 0, 1.05], [0.32, 0.36, 1.08], 0.06, ID.BASALT); B.box([s * 1.55, 0, 0.08], [0.44, 0.46, 0.1], 0.04, ID.BASALT); }
    for (let i = 0; i <= 10; i++) { const a = PI + i / 10 * PI, ox = Math.cos(a) * rx * 1.02, oz = cz - Math.sin(a) * rz * 0.6, ix = Math.cos(a) * rx * 0.55, iz = cz - Math.sin(a) * rz * 0.36;
      if (i === 7) { B.crystal([ox, 0, oz], [lerp(ox, ix, 0.35), 0.05, lerp(oz, iz, 0.35)], 0.22, ID.IVORY, { n: 6, seed: i, thin: 0.75 }); continue; }   // (the broken tooth: a stump)
      B.crystal([ox, 0, oz], [ix, 0.1, iz], 0.25 + (i % 3) * 0.03, ID.IVORY, { n: 7, seed: i, thin: 0.72, bend: (i - 5) * 0.012 });
      B.sph([ox, -0.05, oz], 0.24, ID.BASALT, 8); }
    return B.done(); }
  /* Love's door: two fig roots braided up from the floor to meet at the crown, leaves and small pink blossoms along them, the great orchid */
  function loveDoorMesh(q) { const B = GLM.builder(q), R = rnd(31);
    const bez = (p0, p1, p2, p3, u) => { const a = 1 - u; return [0, 1, 2].map(k => a * a * a * p0[k] + 3 * a * a * u * p1[k] + 3 * a * u * u * p2[k] + u * u * u * p3[k]); };
    for (const s of [-1, 1]) for (let st2 = 0; st2 < 3; st2++) { const off = (st2 - 1) * 0.16, P0 = [s * (1.75 + off), 0.05 * st2, -0.05], P1 = [s * (2.05 + off * 0.5), 0.1, 2.2], P2 = [s * (1.1 + off), 0, 4.6], P3 = [s * 0.12, 0.05, 5.0];
      let prev = bez(P0, P1, P2, P3, 0); const n = Math.round(14 * q) + 4; for (let i = 1; i <= n; i++) { const u = i / n, p = bez(P0, P1, P2, P3, u), tw = Math.sin(u * 9 + st2 * 2) * 0.05, pp = [p[0] + tw, p[1] + tw, p[2]];
        B.tube(prev, pp, lerp(0.17, 0.08, (i - 1) / n) * (st2 === 1 ? 1.15 : 0.85), lerp(0.17, 0.08, i / n) * (st2 === 1 ? 1.15 : 0.85), ID.BARK, { seg: 7, cap0: false, cap1: false }); prev = pp;
        if (st2 === 1 && i % 2 === 0 && u > 0.1 && u < 0.95) { const lx = pp[0] + s * 0.18, la = R() * TAU; B.push([Math.cos(la), 0, Math.sin(la)], [0, 1, 0], [-Math.sin(la), 0, Math.cos(la)], [lx, 0.18, pp[2]]); B.ell([0, 0, 0], [0.2, 0.04, 0.1], ID.LEAF, { seg: 8, rings: 4 }); B.pop();
          B.sph([pp[0] - s * 0.1, 0.22, pp[2] + 0.12], 0.08, ID.BLOS, 7); B.sph([pp[0] - s * 0.02, 0.25, pp[2] - 0.08], 0.06, ID.BLOS, 6); } } }
    // the orchid: five petals round its column, the magenta lip
    const oc = [0, 0.3, 5.25];
    for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i - 2) * 0.78 + PI, ca = Math.cos(a), sa = Math.sin(a); B.push([ca, 0, sa], [0, 1, 0], [-sa, 0, ca], vadd(oc, [ca * 0.5, 0, sa * 0.42])); B.ell([0, 0, 0], [0.55, 0.06, 0.26], ID.PETAL, { seg: 14, rings: 6 }); B.pop(); }
    B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], vadd(oc, [0, 0.12, -0.18])); B.ell([0, 0, 0], [0.24, 0.12, 0.3], ID.LIP, { seg: 12, rings: 6 }); B.pop();
    B.ell(vadd(oc, [0, 0.2, 0.05]), [0.09, 0.09, 0.14], ID.GOLD, { seg: 10, rings: 5 });
    return B.done(); }
  /* Sadness's door: a teardrop of polished silver (a tube along its outline), little curls at its shoulders, a drop of water at its tip */
  function sadDoorMesh(q) { const B = GLM.builder(q), n = Math.round(24 * q) + 8, h = 5.9;
    // (the outline as R13's 2D tear: from the tip two curves swelling out and round to the foot)
    const bez = (p0, p1, p2, p3, u) => { const a = 1 - u; return [0, 1].map(k => a * a * a * p0[k] + 3 * a * a * u * p1[k] + 3 * a * u * u * p2[k] + u * u * u * p3[k]); };
    for (const s of [-1, 1]) { let prev = null; for (let i = 0; i <= n; i++) { const [x, z] = bez([0, h], [s * 1.95, h * 0.45], [s * 1.4, 0], [0, 0.04], i / n), p = [x, 0, z + 0.06];
        if (prev) { B.tube(prev, p, 0.16, 0.16, ID.SILVER, { seg: 9, cap0: false, cap1: false }); B.tube(vadd(prev, [0, 0.1, 0]), vadd(p, [0, 0.1, 0]), 0.055, 0.055, ID.SILVER, { seg: 6, cap0: false, cap1: false }); } prev = p; } }
    for (const s of [-1, 1]) { B.torY([s * 1.38, 0.05, 3.4], 0.26, 0.05, ID.SILVER, { seg: 16, rseg: 5 }); B.torY([s * 1.25, 0.05, 1.5], 0.18, 0.04, ID.SILVER, { seg: 14, rseg: 5 }); B.box([s * 0.55, 0, 0.08], [0.32, 0.3, 0.09], 0.03, ID.SILVER); }
    B.ell([0, 0.12, h - 0.75], [0.2, 0.2, 0.3], ID.DROP, { seg: 14, rings: 8 }); B.spike([0, 0.12, h - 0.53], [0, 0.12, h - 0.25], 0.14, ID.DROP);
    return B.done(); }
  /* the city's towers (x along the street, y toward the viewer, z up; feet at z = 0): black glass and brushed metal, neon edges */
  function towerMesh(v, q) { const B = GLM.builder(q), L = [];
    const neon = [ID.NEONC, ID.NEONM, ID.NEONV][v % 3], neon2 = [ID.NEONV, ID.NEONC, ID.NEONM][v % 3], NCOL = { [ID.NEONC]: C.CY, [ID.NEONM]: C.MG, [ID.NEONV]: C.VI };
    const block = (x, z0, w, d, h, nn) => { B.box([x, 0, z0 + h / 2], [w / 2, d / 2, h / 2], 0.015, ID.GLASS);
      for (const sx of [-1, 1]) { B.box([x + sx * w / 2, d / 2, z0 + h / 2], [0.025, 0.025, h / 2], 0, nn || neon); L.push({ p: [x + sx * w / 2, d / 2, z0 + h * 0.5], r: h * 0.35, a: 0.16, c: NCOL[nn || neon], line: h }); }
      B.box([x, 0, z0 + h + 0.03], [w / 2 + 0.04, d / 2 + 0.04, 0.04], 0.01, ID.METAL); B.box([x, d / 2 + 0.015, z0 + h], [w / 2 + 0.02, 0.02, 0.02], 0, nn || neon); };
    const beacon = (x, z) => { B.tube([x, 0, z], [x, 0, z + 0.5], 0.025, 0.012, ID.METAL, { seg: 5 }); B.sph([x, 0, z + 0.52], 0.06, ID.BEACON, 8); L.push({ p: [x, 0, z + 0.52], r: 0.4, a: 0.6, c: C.BEACON, beacon: 1 }); };
    let H = 0;
    if (v === 0) { block(0, 0, 1.15, 0.85, 4.6); B.box([0, 0.44, 2.3], [0.08, 0.04, 2.3], 0.01, ID.METAL); B.box([0, 0.45, 3.6], [0.4, 0.03, 0.22], 0.01, ID.SIGN); L.push({ p: [0, 0.48, 3.6], r: 0.6, a: 0.35, c: C.CY, sign: 1 }); beacon(0.3, 4.66); H = 5.2; }
    if (v === 1) { block(0, 0, 1.4, 1.0, 2.2); block(0, 2.2, 1.05, 0.8, 1.6, neon2); block(0, 3.8, 0.7, 0.6, 1.0); B.tube([0, 0, 4.85], [0, 0, 5.9], 0.05, 0.01, ID.METAL, { seg: 6 }); beacon(0, 5.9); H = 6.5; }
    if (v === 2) { block(-0.48, 0, 0.62, 0.62, 4.0); block(0.5, 0, 0.62, 0.62, 3.3, neon2);
      for (const z of [1.4, 2.6]) { B.box([0, 0, z], [0.3, 0.16, 0.1], 0.02, ID.GLASS); B.box([0, 0.165, z - 0.09], [0.3, 0.01, 0.012], 0, neon); L.push({ p: [0, 0.17, z], r: 0.5, a: 0.3, c: NCOL[neon] }); } beacon(-0.48, 4.06); H = 4.6; }
    if (v === 3) { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe([[0, 0.5], [3.8, 0.42], [4.3, 0.2], [4.5, 0.02]], ID.GLASS, { seg: 16 }); B.pop();
      for (const z of [1.0, 2.0, 3.0]) { B.torZ([0, 0, z], 0.5 - z * 0.015, 0.03, z === 2.0 ? neon2 : neon, { seg: 20, rseg: 4 }); L.push({ p: [0, 0.48, z], r: 0.6, a: 0.25, c: NCOL[z === 2.0 ? neon2 : neon] }); }
      B.torZ([0, 0, 3.4], 0.75, 0.06, ID.METAL, { seg: 20, rseg: 4 }); beacon(0, 4.5); H = 5.1; }
    if (v === 4) { // a high-rise held up on a cluster of black pylons (the hanging huts, suspended)
      for (const [x, y] of [[-0.35, 0.2], [0.3, 0.25], [0, -0.2]]) B.tube([x, y, 0], [x * 0.5, y * 0.5, 1.6], 0.09, 0.06, ID.DARKM, { seg: 6 });
      B.box([0, 0, 1.62], [0.75, 0.55, 0.06], 0.02, ID.METAL); block(0, 1.68, 1.3, 0.9, 2.4); B.box([0, 0.46, 1.6], [0.75, 0.02, 0.025], 0, neon2); L.push({ p: [0, 0.48, 1.6], r: 0.8, a: 0.3, c: NCOL[neon2] }); beacon(-0.4, 4.1); H = 4.7; }
    if (v === 5) { // a tower with a transit arm and a glass pod (the lift cages, as glass transit pods)
      block(0, 0, 0.9, 0.8, 3.6); B.box([0.95, 0, 3.0], [0.6, 0.06, 0.05], 0.01, ID.METAL); B.tube([1.4, 0, 2.96], [1.4, 0, 2.3], 0.015, 0.015, ID.METAL, { seg: 4 });
      B.ell([1.4, 0, 2.05], [0.22, 0.22, 0.3], ID.POD, { seg: 14, rings: 8 }); L.push({ p: [1.4, 0.2, 2.05], r: 0.5, a: 0.45, c: C.CY }); beacon(0.2, 3.66); H = 4.2; }
    return { body: B.done(), L, H }; }

  /* ======================= the pictures ======================= */
  const MESH = {}; let MESHQ = 0;
  function mesh(name, build) { if (!glBase()) return null; const q = lowFx() ? 0.65 : 1; if (MESHQ !== q) { freeMeshes(); MESHQ = q; } let m = MESH[name]; if (m === null) return null; if (m) return m;
    try { m = build(q); } catch (e) { m = null; NOGL = true; if (typeof console !== 'undefined') console.warn('R13_HALL mesh ' + name, e); } MESH[name] = m; return m; }
  function freeMeshes() { for (const k in MESH) { const m = MESH[k]; if (m && typeof GLM !== 'undefined' && GLM.free) { if (m.pos) GLM.free(m); else if (m.body) GLM.free(m.body); else if (m.parts) { for (const p of m.parts) GLM.free(p.mesh); if (m.card) GLM.free(m.card); } } delete MESH[k]; } }
  /* the dais: a grid of pictures (the top view, z rising up the screen by ZK) */
  const DAIS = { key: '', tiles: [], s: 0, x0: 0, y0: 0, nx: 0, ny: 0, tw: 0, th: 0, steps: null, i: 0, done: false };
  function daisFree() { for (const t of DAIS.tiles) if (t && t.cv) t.cv.width = t.cv.height = 1; DAIS.tiles = []; STATS.daisPx = 0; DAIS.done = false; DAIS.steps = null; DAIS.key = ''; }
  function daisPrep(ppt, all) { if (!glBase()) return false; const s = cl(Math.round(ppt * 0.8 / 4) * 4, 24, lowFx() ? 40 : 56), key = s + (lowFx() ? 'l' : '');
    if (DAIS.key !== key) { daisFree(); DAIS.key = key; DAIS.s = s; const X0 = -(DAIS_R + 0.4), X1 = DAIS_R + 0.4, Y0 = -(DAIS_R + 0.4), Y1 = DAIS_R + 2.7 * ZK + 0.4, n = 4;
      Object.assign(DAIS, { x0: X0, y0: Y0, nx: n, ny: n, tw: (X1 - X0) / n, th: (Y1 - Y0) / n, i: 0 }); const st2 = [];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) st2.push(() => { const M = mesh('dais', daisMesh); if (!M) throw new Error('no dais mesh'); const tw = DAIS.tw, th = DAIS.th, W = Math.ceil(tw * s), H = Math.ceil(th * s), px0 = (DAIS.x0 + i * tw) * s, py0 = (DAIS.y0 + j * th) * s;
        // (skip a tile wholly outside the dais and its face)
        const cxT = DAIS.x0 + (i + 0.5) * tw, cyT = DAIS.y0 + (j + 0.5) * th; if (Math.hypot(cxT, Math.min(cyT, Math.max(cyT - 2.7 * ZK, 0))) > DAIS_R + 0.6 + Math.hypot(tw, th) / 2) { DAIS.tiles[j * n + i] = null; return; }
        const Pj = { s, px: [1, 0, 0], py: [0, 1, -ZK], pd: CW, v: CW, up: [0, 0, 1] }, cvs = pass([{ mesh: M, R: I3, o: [0, 0, 0], glow: 1, wear: 0.4 }], Pj, px0, py0, W, H, { keep: 2 });
        if (!cvs) throw new Error('dais pass'); DAIS.tiles[j * n + i] = { cv: copy(cvs, W, H), x: DAIS.x0 + i * tw, y: DAIS.y0 + j * th }; STATS.daisPx += W * H; });
      st2.push(() => { DAIS.done = true; STATS.dais = key; }); DAIS.steps = st2; }
    if (DAIS.steps) { while (DAIS.i < DAIS.steps.length) { if (!all && !budget()) break; BW.n++; const t0 = nowMs(); try { DAIS.steps[DAIS.i](); } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('R13_HALL dais', e); daisFree(); return false; } STATS.bakeMs += nowMs() - t0; DAIS.i++; if (!all) break; }
      if (DAIS.i >= DAIS.steps.length) DAIS.steps = null; }
    return DAIS.done; }
  /* the die: rendered while it turns (its picture kept while it is still) */
  const DIE = { cv: null, key: '', W: 0, s: 0 }, DIE_K = 0.86;   // (the die a little smaller than R13's 2D one: its bevels and pips need no outline)
  /* the view: R13's orientation (its z toward the viewer: the face shown is the roll), seen a little from above (the top face too) */
  const DIE_E = 0.36, DIE_V = [0, Math.sin(DIE_E), Math.cos(DIE_E)], DIE_PY = [0, -Math.cos(DIE_E), Math.sin(DIE_E)];
  function dieView(M) { return [M[0].slice(), M[1].slice(), M[2].slice()]; }
  /* (px: picture px per die unit; the die is 2 units across) */
  function diePic(M, px, glow) { const Me = mesh('die', dieMesh); if (!Me) return null; const s = Math.max(8, Math.round(px)), V = dieView(M), key = s + '|' + V.map(r => r.map(x => x.toFixed(3)).join(',')).join(';') + '|' + glow.toFixed(2);
    if (DIE.key === key && DIE.cv) { STATS.dieCache++; return DIE; }
    const W = Math.ceil(s * 3.8), Pj = { s, px: [1, 0, 0], py: DIE_PY, pd: DIE_V, v: DIE_V, up: [0, 1, 0] };
    const cvs = pass([{ mesh: Me, R: V, o: [0, 0, 0], glow, wear: 0.3 }], Pj, -W / 2, -W / 2, W, W, { lk: vnrm([-0.45, 0.6, 0.66]), amb: [1.0, 0.92, 0.85], rim: [0.4, 0.95, 1.1], keep: 'r3' }); if (!cvs) return null;
    if (!DIE.cv || DIE.cv.width !== W) { if (DIE.cv) DIE.cv.width = DIE.cv.height = 1; DIE.cv = mkc(W, W); }
    const g = DIE.cv.getContext('2d'); g.clearRect(0, 0, W, W); g.drawImage(cvs, 0, 0, W, W, 0, 0, W, W); DIE.key = key; DIE.W = W; DIE.s = s; STATS.die++; return DIE; }
  /* the doors: one picture each a zoom (the prop view, as the cliff town's) */
  const DOORPIC = {}; const DOORM = { fear: fearDoorMesh, love: loveDoorMesh, sad: sadDoorMesh };
  const P2p = (p, s) => [p[0] * s, (p[1] * GY - p[2] * ZK) * s];
  function doorPic(id, px) { const b = Math.max(12, Math.round(px / 6) * 6), k = id + '|' + b; let p = DOORPIC[k]; if (p !== undefined) return p; if (!glBase()) return null; if (!budget()) { for (const k2 in DOORPIC) if (k2.startsWith(id + '|') && DOORPIC[k2]) return DOORPIC[k2]; return null; } BW.n++;
    const M = mesh('door-' + id, DOORM[id]); if (!M) return (DOORPIC[k] = null); const t0 = nowMs(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < M.pos.length; i += 3) { const [x, y] = P2p([M.pos[i], M.pos[i + 1], M.pos[i + 2]], b); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    x0 = Math.floor(x0 - 4); y0 = Math.floor(y0 - 4); x1 = Math.ceil(x1 + 4); y1 = Math.ceil(y1 + 4); const W = x1 - x0, H = y1 - y0;
    const Pj = { s: b, px: [1, 0, 0], py: [0, GY, -ZK], pd: CW, v: CW, up: [0, 0, 1] }, cvs = pass([{ mesh: M, R: I3, o: [0, 0, 0], glow: 1, wear: 0.5 }], Pj, x0, y0, W, H, { outline: cl(b * 0.02, 1, 2.5) });
    for (const k2 in DOORPIC) if (k2.startsWith(id + '|')) { const q = DOORPIC[k2]; if (q && q.cv) q.cv.width = q.cv.height = 1; delete DOORPIC[k2]; }
    p = cvs ? { cv: copy(cvs, W, H), ox: -x0, oy: -y0, s: b } : null; DOORPIC[k] = p; STATS.bakeMs += nowMs() - t0; STATS.doors += (p ? id[0] : 'x'); if (p) STATS.gl++; return p; }

  /* ======================= THE CITY: the backdrop ======================= */
  /* the sky's tiles: far stars, a cloud deck lit violet and cyan from the city below */
  const SKY = { key: '', grad: null, cloud: null, cloudFar: null };
  function skyGrad() { if (SKY.grad) return SKY.grad; const cv = mkc(4, 512), g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
    [[0, '#04030E'], [0.3, '#0A0724'], [0.55, '#160C3A'], [0.75, '#241050'], [0.9, '#3A1462'], [1, '#521A6E']].forEach(([u, col]) => gr.addColorStop(u, col)); g.fillStyle = gr; g.fillRect(0, 0, 4, 512); return (SKY.grad = cv); }
  function paintClouds(q, seed, far) { const S = 1024, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(seed); g.scale(q, q);
    if (far) for (let i = 0; i < 160; i++) { const x = R() * S, y = R() * S, b = R(); g.globalAlpha = 0.2 + b * 0.6; g.fillStyle = R() < 0.3 ? '#9FF4FF' : R() < 0.4 ? '#FFB0F0' : '#F0ECFF'; g.beginPath(); g.arc(x, y, b > 0.92 ? 1.2 : 0.6, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    const puff = (x, y, r, a) => { for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy; if (X < -r || Y < -r || X > S + r || Y > S + r) continue;
      let gr = g.createRadialGradient(X + r * 0.25, Y + r * 0.3, r * 0.2, X, Y, r); gr.addColorStop(0, rgba(far ? '#3A1A6A' : '#7A2A9A', a * 0.5)); gr.addColorStop(1, rgba('#1A0A3A', 0)); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2);
      gr = g.createRadialGradient(X - r * 0.28, Y - r * 0.3, r * 0.05, X - r * 0.05, Y - r * 0.05, r * 0.95); gr.addColorStop(0, rgba(far ? '#4A4A9A' : '#9A8AE8', a * 0.85)); gr.addColorStop(0.45, rgba(far ? '#2A2060' : '#4A3A9A', a * 0.7)); gr.addColorStop(1, rgba('#160C30', 0)); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); } };
    const N = far ? 9 : 7; for (let i = 0; i < N; i++) { const cx = R() * S, cy = R() * S, len = 160 + R() * 260, ang = -0.25 + R() * 0.5, n = 10 + Math.floor(R() * 12);
      for (let j = 0; j < n; j++) { const u = j / (n - 1) - 0.5, bulge = Math.cos(u * PI), r = (22 + R() * 34) * (0.55 + 0.7 * bulge); puff(cx + Math.cos(ang) * u * len + (R() - 0.5) * 30, cy + Math.sin(ang) * u * len + (R() - 0.5) * 26 * bulge, r, 0.5 + R() * 0.35); } }
    return cv; }
  /* (R13 HN2) the cloud banks the metropolis sinks into: broad soft billows, their undersides lit cyan and magenta by the city */
  function paintFog(q, seed) { const S = 1024, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(seed); g.scale(q, q);
    const puff = (x, y, r, a, tint) => { for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy; if (X < -r || Y < -r || X > S + r || Y > S + r) continue;
      let gr = g.createRadialGradient(X, Y + r * 0.35, r * 0.1, X, Y + r * 0.2, r * 1.05); gr.addColorStop(0, rgba(tint, a * 0.55)); gr.addColorStop(1, rgba(tint, 0)); g.fillStyle = gr; g.fillRect(X - r * 1.1, Y - r * 1.1, r * 2.2, r * 2.4);
      gr = g.createRadialGradient(X - r * 0.2, Y - r * 0.25, r * 0.05, X, Y, r); gr.addColorStop(0, rgba('#C8B4F4', a * 0.8)); gr.addColorStop(0.5, rgba('#6A4AB0', a * 0.6)); gr.addColorStop(1, rgba('#24124A', 0)); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); } };
    for (let i = 0; i < 11; i++) { const cx = R() * S, cy = R() * S, len = 220 + R() * 320, ang = R() * PI, n = 9 + Math.floor(R() * 9), tint = R() < 0.5 ? C.CY : C.MG;
      for (let j = 0; j < n; j++) { const u = j / (n - 1) - 0.5, bulge = Math.cos(u * PI), r = (34 + R() * 46) * (0.5 + 0.8 * bulge); puff(cx + Math.cos(ang) * u * len + (R() - 0.5) * 40, cy + Math.sin(ang) * u * len + (R() - 0.5) * 40 * bulge, r, 0.42 + R() * 0.3, tint); } }
    return cv; }
  function skyPics(kb) { const q = cl(Math.round(kb * 4) / 4, 0.5, 1.5), key = 'q' + q + (lowFx() ? 'l' : ''); if (SKY.key === key && SKY.cloudFar) return SKY;
    for (const n of ['cloud', 'cloudFar']) { if (SKY[n]) SKY[n].width = SKY[n].height = 1; SKY[n] = null; }
    if (SKY.fog) SKY.fog.width = SKY.fog.height = 1; SKY.cloudFar = paintClouds(q * 0.75, 717, true); SKY.cloud = lowFx() ? null : paintClouds(q * 0.6, 4141, false); SKY.fog = paintFog(q * (lowFx() ? 0.4 : 0.55), 9091); SKY.key = key; return SKY; }
  function wrapLay(c, cv, S, ox, oy, x0, y0, w, h) { const sx = ((ox % S) + S) % S - S, sy = ((oy % S) + S) % S - S; for (let y = y0 + ((sy - y0) % S + S) % S - S; y < y0 + h; y += S) for (let x = x0 + ((sx - x0) % S + S) % S - S; x < x0 + w; x += S) c.drawImage(cv, x, y, S, S); }

  /* the towers' pictures (the street's view: from the tunnel's axis, a little from above), or their 2D paintings */
  const EL = 0.2, SE = Math.sin(EL), CE = Math.cos(EL), P2t = (p, s) => [p[0] * s, (p[1] * SE - p[2] * CE) * s], NTW = 6;
  function glTower(v, s, q) { const M = towerMesh(v, q), p = M.body.pos; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < p.length; i += 3) { const [x, y] = P2t([p[i], p[i + 1], p[i + 2]], s); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    x0 = Math.floor(x0 - 3); y0 = Math.floor(y0 - 3); x1 = Math.ceil(x1 + 3); y1 = Math.ceil(y1 + 3); const W = x1 - x0, H = y1 - y0;
    if (!(W > 2 && H > 2) || W > 1600 || H > 1600) { if (GLM.free) GLM.free(M.body); return null; }
    const Pj = { s, px: [1, 0, 0], py: [0, SE, -CE], pd: [0, CE, SE], v: [0, CE, SE], up: [0, 0, 1] }, cvs = pass([{ mesh: M.body, R: I3, o: [0, 0, 0], glow: 1, kind: v * 0.13, wear: 0.3 + v * 0.11 }], Pj, x0, y0, W, H, { outline: cl(s * 0.012, 0.6, 1.8), t: 2.3 });
    if (GLM.free) GLM.free(M.body); if (!cvs) return null;
    const b = P2t([0, 0.45, 0], s); return { cv: copy(cvs, W, H), s, base: [b[0] - x0, b[1] - y0], L: M.L.map(l => { const [x, y] = P2t(l.p, s); return { x: x - x0, y: y - y0, r: l.r * s, a: l.a, c: l.c, beacon: l.beacon, sign: l.sign, line: l.line ? l.line * s * CE : 0 }; }), gl: true }; }
  function flatTower(v, s) { const R = rnd(v * 31 + 5), H = [5.2, 6.5, 4.6, 5.1, 4.7, 4.2][v], Wm = v === 5 ? 2.6 : 1.8, cv = mkc(Wm * s, (H + 0.4) * s), g = cv.getContext('2d'), L = [], ox = (v === 5 ? 0.9 : Wm / 2) * s, oy = (H + 0.1) * s;
    g.translate(ox, oy); g.scale(s, s); const neon = [C.CY, C.MG, C.VI][v % 3];
    const blk = (x, z0, w, h) => { const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, '#141826'); gr.addColorStop(0.5, '#0A0C16'); gr.addColorStop(1, '#05060C'); g.fillStyle = gr; g.fillRect(x - w / 2, -z0 - h, w, h);
      for (let zz = z0 + 0.12; zz < z0 + h - 0.1; zz += 0.16) for (let xx = x - w / 2 + 0.08; xx < x + w / 2 - 0.06; xx += 0.15) if (R() < 0.5) { g.fillStyle = R() < 0.7 ? '#FFE8C0' : R() < 0.5 ? '#8FF4FF' : '#C8A0FF'; g.globalAlpha = 0.5 + R() * 0.5; g.fillRect(xx, -zz - 0.05, 0.08, 0.06); g.globalAlpha = 1; }
      g.strokeStyle = neon; g.lineWidth = 0.035; g.beginPath(); g.moveTo(x - w / 2, -z0); g.lineTo(x - w / 2, -z0 - h); g.lineTo(x + w / 2, -z0 - h); g.lineTo(x + w / 2, -z0); g.stroke(); L.push({ x: x - w / 2, y: -z0 - h / 2, r: h * 0.35, a: 0.14, c: neon }); };
    if (v === 1) { blk(0, 0, 1.4, 2.2); blk(0, 2.2, 1.05, 1.6); blk(0, 3.8, 0.7, 1.0); } else if (v === 2) { blk(-0.48, 0, 0.62, 4.0); blk(0.5, 0, 0.62, 3.3); } else if (v === 4) { g.fillStyle = '#0A0A12'; g.fillRect(-0.4, -1.6, 0.12, 1.6); g.fillRect(0.28, -1.6, 0.12, 1.6); blk(0, 1.68, 1.3, 2.4); } else blk(0, 0, v === 3 ? 1.0 : v === 5 ? 0.9 : 1.15, v === 3 ? 4.4 : v === 5 ? 3.6 : 4.6);
    L.push({ x: 0, y: -H + 0.2, r: 0.4, a: 0.6, c: C.BEACON, beacon: 1 }); g.fillStyle = C.BEACON; g.beginPath(); g.arc(0, -H + 0.2, 0.06, 0, TAU); g.fill();
    return { cv, s, base: [ox, oy], L: L.map(l => ({ x: ox + l.x * s, y: oy + l.y * s, r: l.r * s, a: l.a, c: l.c, beacon: l.beacon })), gl: false }; }
  function mips(p) { const out = [p]; let cur = p; while (cur.cv.width > 24 && cur.cv.height > 24 && out.length < 6) { const cv = mkc(cur.cv.width / 2, cur.cv.height / 2), g = cv.getContext('2d'); g.imageSmoothingEnabled = true; try { g.imageSmoothingQuality = 'high'; } catch (e) {} g.drawImage(cur.cv, 0, 0, cv.width, cv.height);
      const k = cv.width / cur.cv.width; cur = { cv, s: cur.s * k, base: [cur.base[0] * k, cur.base[1] * k], L: cur.L, Lk: (cur.Lk || 1) * k, gl: cur.gl }; out.push(cur); } return out; }
  /* the rings (Fear's rule: depth by F, a ring's street band hg, its strip's period P) */
  const F = 0.72, HAZE = [0.03, 0.2, 0.4, 0.56, 0.7, 0.8, 0.88], HAZEC = ['#0C0A2A', '#1C1250', '#30186A', '#4A2486', '#6A3498', '#8A4AAA', '#A866BC'];
  const CITY = { key: '', gl: false, R: null, steps: null, i: 0, done: false, TP: [], strips: [], sprites: null, want: null, made: -1e9 };
  function cityFree() { for (const m of CITY.TP) if (m) for (const p of m) if (p && p.cv) p.cv.width = p.cv.height = 1; CITY.TP = []; for (const sp of CITY.strips) if (sp && sp.cv) sp.cv.width = sp.cv.height = 1; CITY.strips = [];
    if (CITY.sprites) for (const k in CITY.sprites) { const sp = CITY.sprites[k]; if (sp && sp.cv) sp.cv.width = sp.cv.height = 1; } CITY.sprites = null; CITY.done = false; CITY.steps = null; CITY.key = ''; STATS.px = 0; }
  function rings(W, H, kb) { const low = lowFx(), N = low ? 4 : 6, Rs = Math.hypot(W, H) / 2, D0 = Math.ceil(Math.max(360, Rs * 1.04) / 48) * 48, R = { N, D0, D: [], hg: [], P: [], s: [], par: [], low }; let A = 0;
    for (let i = 0; i < N; i++) { const D = D0 * Math.pow(F, i), hg = D * (1 - F); R.D.push(D); R.hg.push(hg); R.s.push(hg / 2.7); R.P.push(Math.ceil(2 * D)); R.par.push(0.5 * Math.pow(F, i)); A += R.P[i] * hg * 2.4; }
    const cap = low ? 0.5e6 : Rs > 640 ? 2.6e6 : 1.6e6; R.q = cl(Math.floor(Math.min(kb * (low ? 0.8 : 1), Math.sqrt(cap / A)) * 4) / 4, 0.25, 2); return R; }
  function bakeTower(v, R, gl) { const s = R.s[0] * R.q * 1.12; let p = null; if (gl) { try { p = glTower(v, s, R.low ? 0.6 : 1); } catch (e) { p = null; failed(); } }
    if (p) STATS.gl++; else { p = flatTower(v, s); STATS.flat++; } STATS.towers++; CITY.TP[v] = mips(p); }
  /* a ring's street: its ground band (a grid of lit avenues receding), rows of small far towers with lit windows and neon roofs, the
     tall towers at their depths, skybridges between neighbours, glass pods on their rails; the ring's haze; the lights again over it.
     Remembers where its beacons and signs are (they blink and flicker each frame) */
  function bakeStrip(i, R) { const q = R.q, P = R.P[i], hg = R.hg[i], s = R.s[i], hz = HAZE[i] || 0.86, hc = HAZEC[i] || '#8A3A98', Rn = rnd(2301 + i * 977), low = R.low;
    // (R13 HN2) the skyline in clusters: two to four towers close together (one a landmark, taller), then open sky to the next
    const slots = []; let Hs = hg * 1.1, cx0 = Rn() * s * 2;
    while (cx0 < P - s * 1.2) { const n = 2 + Math.floor(Rn() * (low ? 2 : 3)), lead = Math.floor(Rn() * n); let x = cx0;
      for (let j = 0; j < n; j++) { const v = Math.floor(Rn() * (low ? 4 : NTW)), b = Math.pow(Rn(), 1.6) * 0.45 * hg, big = j === lead ? 1.35 + Rn() * 0.35 : 0.72 + Rn() * 0.4, kk = big * (1 - 0.35 * b / hg), M = CITY.TP[v], th = M ? M[0].cv.height / M[0].s * s * kk : 0;
        if (x > P - s * 0.6) break; slots.push({ x, v, b, k: kk }); Hs = Math.max(Hs, b + th + 2); x += s * kk * (1.05 + Rn() * 0.5); }
      cx0 = x + s * (1.6 + Rn() * 3.2); }
    const cv = mkc(P * q, Hs * q), g = cv.getContext('2d'); g.scale(q, q); g.lineJoin = 'round'; g.lineCap = 'round'; const top = Hs - hg, lights = [], marks = [];
    const wrap = (x, half, fn) => { fn(x); if (x + half > P) fn(x - P); if (x - half < 0) fn(x + P); };
    // the ground: dark, a grid of lit avenues
    let gr = g.createLinearGradient(0, top, 0, Hs); gr.addColorStop(0, '#120C2A'); gr.addColorStop(1, '#07061A'); g.fillStyle = gr; g.fillRect(0, top, P, hg);
    g.strokeStyle = rgba(C.CY, 0.22); g.lineWidth = Math.max(0.5, hg * 0.012); for (let k = 1; k < 4; k++) { const y = top + hg * Math.pow(k / 4, 1.2); g.beginPath(); g.moveTo(0, y); g.lineTo(P, y); g.stroke(); }
    for (let x = Rn() * hg; x < P; x += hg * (0.6 + Rn() * 0.8)) { g.strokeStyle = rgba(Rn() < 0.5 ? C.MG : C.CY, 0.16); g.beginPath(); g.moveTo(x, top); g.lineTo(x + hg * 0.1, Hs); g.stroke(); }
    // rows of small far towers (2D), the far rows first
    const NR = 2; for (let r = 0; r < NR; r++) { const u = (r + 1) / NR, yb = top + hg * Math.pow(u, 1.3) * 0.9, hh = hg * (0.2 + 0.4 * u), dk = 1 - u, near = r === NR - 1;
      // (a row's own fog behind it: the far row melts into the haze, the near one stands out dark against it)
      const fg = g.createLinearGradient(0, yb - hh * 1.6, 0, yb); fg.addColorStop(0, rgba(hc, 0)); fg.addColorStop(1, rgba(mix(hc, '#B27ACC', 0.35), 0.35 * (1 - hz * 0.5))); g.fillStyle = fg; g.fillRect(0, yb - hh * 1.6, P, hh * 1.6);
      let x = Rn() * hh * 0.5; while (x < P - hh * 0.2) { const w = hh * (0.2 + Rn() * 0.34), h = hh * (0.35 + Math.pow(Rn(), 1.5) * 1.1), y0 = yb - h, col = mix('#05050E', '#14142A', dk * 0.6 + Rn() * 0.15), nc = [C.CY, C.MG, C.VI][Math.floor(Rn() * 3)], x1 = x, roof = Rn() < 0.38, stub = Rn() < 0.3;
        const wins = []; const ws = Math.max(0.8, w * 0.1); if (near) for (let zz = y0 + ws * 2; zz < yb - ws; zz += ws * 2.6) for (let xx = x + ws; xx < x + w - ws; xx += ws * 2.2) if (Rn() < 0.14) wins.push([xx, zz, Rn() < 0.7 ? '#FFD9A8' : '#9FF4FF']);
        wrap(x + w / 2, w, X => { const o = X - (x1 + w / 2); g.fillStyle = col; g.fillRect(x1 + o, y0, w, h); if (stub) g.fillRect(x1 + o + w * 0.35, y0 - h * 0.12, w * 0.3, h * 0.12);
          for (const [wx2, wz, wc] of wins) { g.fillStyle = wc; g.globalAlpha = 0.85; g.fillRect(wx2 + o, wz, ws, ws * 0.7); } g.globalAlpha = 1;
          if (roof) { g.fillStyle = nc; g.fillRect(x1 + o, y0, w, Math.max(0.6, ws * 0.45)); } });
        if (roof) lights.push([((x + w / 2) % P + P) % P, y0, w * 0.8, 0.26, nc]); if (near && Rn() < 0.16) marks.push({ k: 'beacon', x: x + w / 2, y: y0 - ws, r: ws * 2.2 });
        x += w + hh * (Rn() < 0.22 ? 0.6 + Rn() * 0.9 : 0.02 + Rn() * 0.12); } }
    // the tall towers (the farthest first), skybridges between neighbours
    const drawn = []; for (const t of slots.slice().sort((a, b) => b.b - a.b)) { const M = CITY.TP[t.v]; if (!M) continue; const ss = s * t.k * q; let p = M[0]; for (const m of M) if (m.s >= ss * 0.98) p = m;
      const sc = s * t.k / p.s, w = p.cv.width * sc, h = p.cv.height * sc, by = Hs - t.b;
      wrap(t.x, w / 2, X => { g.drawImage(p.cv, X - p.base[0] * sc, by - p.base[1] * sc, w, h); });
      const lk = sc * (p.Lk || 1); for (const l of p.L) { const X = t.x + (l.x * (p.Lk || 1) - p.base[0]) * sc, Y = by + (l.y * (p.Lk || 1) - p.base[1]) * sc; if (l.beacon) marks.push({ k: 'beacon', x: ((X % P) + P) % P, y: Y, r: l.r * lk }); else if (l.sign) marks.push({ k: 'sign', x: ((X % P) + P) % P, y: Y, r: l.r * lk, c: l.c }); else lights.push([((X % P) + P) % P, Y, l.r * lk, l.a, l.c, (l.line || 0) * lk]); }
      drawn.push({ x: t.x, by, h: h * 0.8, w }); }
    drawn.sort((a, b) => a.x - b.x);
    for (let k = 0; k < drawn.length; k++) { const A = drawn[k], Bt = drawn[(k + 1) % drawn.length], bx = Bt.x + (k + 1 === drawn.length ? P : 0); if (Rn() < (low ? 0.3 : 0.55)) {
        const y0 = A.by - A.h * (0.35 + Rn() * 0.35), y1 = Bt.by - Bt.h * (0.35 + Rn() * 0.35), x0 = A.x + A.w * 0.2, x1 = bx - Bt.w * 0.2; if (x1 - x0 < s * 0.4) continue; const nc = Rn() < 0.5 ? C.CY : C.MG, th = Math.max(1, s * 0.12);
        wrap(x0, x1 - x0, X => { const o = X - x0; g.strokeStyle = '#0C0E1A'; g.lineWidth = th; g.beginPath(); g.moveTo(x0 + o, y0); g.lineTo(x1 + o, y1); g.stroke(); g.strokeStyle = nc; g.lineWidth = Math.max(0.5, th * 0.22); g.beginPath(); g.moveTo(x0 + o, y0 + th * 0.4); g.lineTo(x1 + o, y1 + th * 0.4); g.stroke();
          g.fillStyle = '#FFF0D0'; const n = Math.max(2, Math.round((x1 - x0) / (s * 0.25))); for (let j = 1; j < n; j++) { const u = j / n; g.globalAlpha = 0.7; g.fillRect(lerp(x0, x1, u) + o - 0.5, lerp(y0, y1, u) - th * 0.15, Math.max(1, s * 0.04), Math.max(0.8, th * 0.25)); } g.globalAlpha = 1; });
        for (const u of [0.3, 0.7]) lights.push([((lerp(x0, x1, u) % P) + P) % P, lerp(y0, y1, u), s * 0.5, 0.35, nc]); } }
    // the haze (the farther, the more), the lights again over it
    g.globalCompositeOperation = 'source-atop'; gr = g.createLinearGradient(0, 0, 0, Hs); gr.addColorStop(0, rgba(hc, Math.min(0.92, hz + 0.14))); gr.addColorStop(top / Hs, rgba(hc, Math.min(0.92, hz + 0.18))); gr.addColorStop(1, rgba(hc, hz * 0.45)); g.fillStyle = gr; g.fillRect(0, 0, P, Hs);
    g.globalCompositeOperation = 'lighter'; const la = 1 - hz * 0.65; for (const [x, y, r, a, c, ln] of lights) wrap(x, r, X => { if (ln > 2) streak(g, X, y, ln, Math.max(1.2, r * 0.22), c, a * la * 1.6); glow(g, X, y, ln > 2 ? r * 0.6 : r, c, a * la); }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    STATS.strips++; STATS.px += cv.width * cv.height; const lanes = []; for (let k = 1; k < 4; k++) lanes.push(top + hg * Math.pow(k / 4, 1.2)); return { cv, P, Hs, hg, lanes, marks: i <= 2 ? marks : [] }; }
  /* the sprites laid across the tunnel: an illuminated skybridge, a rail bridge (its train drawn each frame), a pod rail */
  function bakeSprites(R) { const q = R.q * 1.25, Lb = 400, out = {};
    { const Hh = 40, cv = mkc(Lb * q, Hh * q), g = cv.getContext('2d'); g.scale(q, q); const y0 = 18;
      g.fillStyle = '#0C0E1C'; g.fillRect(0, y0 - 5, Lb, 10); g.fillStyle = 'rgba(150,230,255,.25)'; g.fillRect(0, y0 - 4, Lb, 4); g.fillStyle = C.CY; g.fillRect(0, y0 + 4, Lb, 1.2); g.fillStyle = C.MG; g.fillRect(0, y0 - 5.5, Lb, 0.8);
      for (let x = 6; x < Lb; x += 9) { g.fillStyle = '#FFF0D8'; g.globalAlpha = 0.6; g.fillRect(x, y0 - 3, 4, 2.4); } g.globalAlpha = 1;
      g.globalCompositeOperation = 'lighter'; for (let x = 20; x < Lb; x += 60) glow(g, x, y0 + 4, 10, C.CY, 0.5); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; out.bridge = { cv, L: Lb, H: Hh, y0 }; }
    { const Hh = 30, cv = mkc(Lb * q, Hh * q), g = cv.getContext('2d'); g.scale(q, q); const y0 = 15; g.fillStyle = '#0A0A16'; g.fillRect(0, y0 - 2, Lb, 4); g.fillStyle = C.VI; g.fillRect(0, y0 + 2, Lb, 0.8);
      g.strokeStyle = '#141626'; g.lineWidth = 1.5; for (let x = 0; x < Lb; x += 50) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 25, y0 + 12); g.lineTo(x + 50, y0); g.stroke(); } out.rail = { cv, L: Lb, H: Hh, y0 }; }
    for (const k in out) STATS.px += out[k].cv.width * out[k].cv.height; CITY.sprites = out; }
  /* the crossings (a ring's frame, units of its D): two skybridges; the rail (the train), the pod rail */
  const CROSS = [{ r: 1, k: 'bridge', a: [-1, 0.5], b: [1, 0.58] }, { r: 2, k: 'bridge', a: [0.55, -0.9], b: [0.62, 0.9] }, { r: 3, k: 'rail', a: [-1, -0.36], b: [1, -0.3], train: 1 }, { r: 2, k: 'rail', a: [-0.9, -0.95], b: [-0.95, 0.9], pods: 1 }];
  function cityPrep(o) { if (typeof document === 'undefined') return false; const gl = !!glBase(); if (!gl && !CITY.done && glPending()) return false;
    let R = rings(o.W, o.H, o.kb), key = R.N + '|' + R.D0 + '|' + R.q + '|' + (gl ? 'g' : 'f');
    if (CITY.R && CITY.key && key !== CITY.key) { const P0 = CITY.R, r = R.q / P0.q, same = R.N === P0.N && R.D0 === P0.D0 && (gl === CITY.gl || (CITY.done && CITY.gl)), t = nowMs();
      if (same && r < 1.6) { R = P0; key = CITY.key; } else { if (!CITY.want || CITY.want.key !== key) CITY.want = { key, t }; if (t - CITY.want.t < 3000 || t - CITY.made < 20000) { R = P0; key = CITY.key; } } }
    if (CITY.key !== key) { cityFree(); Object.assign(CITY, { key, R, gl, want: null, made: nowMs(), i: 0 }); const st2 = [], nv = R.low ? 4 : NTW;
      for (let v = 0; v < nv; v++) st2.push(() => bakeTower(v, R, gl)); st2.push(() => bakeSprites(R)); for (let i = 0; i < R.N; i++) st2.push(() => { CITY.strips[i] = bakeStrip(i, R); });
      st2.push(() => { for (const m of CITY.TP) if (m) for (const p of m) if (p && p.cv) p.cv.width = p.cv.height = 1; CITY.TP = []; CITY.done = true; STATS.rings = R.N; }); CITY.steps = st2; }
    if (CITY.steps) { const one = o.mode === 'one', all = !one && (!playing() || win('__R13_NOBUDGET') === 1);
      while (CITY.i < CITY.steps.length) { if (!all && !one) { if (!budget()) break; BW.n++; } const t0 = nowMs(); try { CITY.steps[CITY.i](); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_HALL city', e); CITY.steps = null; CITY.done = false; return false; }
        STATS.bakeMs += nowMs() - t0; CITY.i++; if (!all) break; }
      if (CITY.i >= CITY.steps.length) CITY.steps = null; }
    return CITY.done; }
  /* the rings' centre (the camera's bounded offset from the dais's centre, by depth) */
  function centres(o) { const Lv = LIVE, T = o.T || 48, cx = o.wx / T, cy = o.wy / T, mx = Lv ? Lv.cx : cx, my = Lv ? Lv.cy : cy, KM = 6; return { sx: KM * T * Math.tanh((cx - mx) / KM), sy: KM * T * Math.tanh((cy - my) / KM) }; }
  /* the depth: the cloud the metropolis falls into, lit from below by the city */
  function cityBase(g, o) { const R = CITY.R, Cn = centres(o), far = R.par[R.N - 1], vx = o.W / 2 - Cn.sx * far, vy = o.H / 2 - Cn.sy * far;
    const gr = g.createRadialGradient(vx, vy, 0, vx, vy, R.D0 * 1.1); gr.addColorStop(0, '#E8D8FF'); gr.addColorStop(0.03, '#B89AF0'); gr.addColorStop(0.09, '#7A4ACA'); gr.addColorStop(0.2, '#4A2690'); gr.addColorStop(0.4, '#26145A'); gr.addColorStop(0.7, '#120A30'); gr.addColorStop(1, '#07061A');
    g.fillStyle = gr; g.fillRect(o.x0, o.y0, o.w, o.h); }
  function cityDraw(g, o) { const R = CITY.R; if (!R || !CITY.done) return false; const Cn = centres(o), t = o.t, X0 = o.x0, Y0 = o.y0, X1 = o.x0 + o.w, Y1 = o.y0 + o.h, SP = CITY.sprites, quiet = calm();
    for (let i = R.N - 1; i >= 0; i--) { const S = CITY.strips[i]; if (!S) continue; const D = R.D[i], par = R.par[i], cx = o.W / 2 - Cn.sx * par, cy = o.H / 2 - Cn.sy * par;
      if (cx + D < X0 || cx - D > X1 || cy + D < Y0 || cy - D > Y1) continue; const inner = D - S.Hs;
      for (let s = 0; s < 4; s++) { const th = s * PI / 2, c = Math.round(Math.cos(th)), sn = Math.round(Math.sin(th));
        let lx0 = 1e9, lx1 = -1e9, ly0 = 1e9, ly1 = -1e9; for (const [X, Y] of [[X0, Y0], [X1, Y0], [X0, Y1], [X1, Y1]]) { const dx = X - cx, dy = Y - cy, lx = dx * c + dy * sn, ly = -dx * sn + dy * c; if (lx < lx0) lx0 = lx; if (lx > lx1) lx1 = lx; if (ly < ly0) ly0 = ly; if (ly > ly1) ly1 = ly; }
        const ax = Math.max(-D, lx0 - 1), bx = Math.min(D, lx1 + 1), ay = Math.max(inner, ly0 - 1), by = Math.min(D, ly1 + 1); if (!(bx > ax && by > ay)) continue;
        const u = -(o.wx * c + o.wy * sn) * par + s * S.P * 0.37, off2 = ((u % S.P) + S.P) % S.P, clip = Math.max(-ax, bx) > ay;
        g.save(); g.translate(cx, cy); if (s) g.rotate(th); if (clip) { const t0 = Math.max(0, inner); g.beginPath(); g.moveTo(-t0, t0); g.lineTo(t0, t0); g.lineTo(D + 1, D + 1); g.lineTo(-D - 1, D + 1); g.closePath(); g.clip(); }
        const kq = S.cv.width / S.P, ky = S.cv.height / S.Hs, sy = (ay - inner) * ky, sh = (by - ay) * ky;
        for (let x = off2 - S.P * Math.ceil((off2 + D) / S.P); x < bx; x += S.P) { const a = Math.max(x, ax), b2 = Math.min(x + S.P, bx); if (b2 - a < 0.5) continue; g.drawImage(S.cv, (a - x) * kq, sy, (b2 - a) * kq, sh, a, ay, b2 - a, by - ay);
          // (R13 HN2) the traffic: short light trails slipping along the avenues of the three nearest rings, fading with depth
          if (i <= 2 && !quiet && !lowFx() && S.lanes) { g.globalCompositeOperation = 'lighter'; const fa = 1 - (HAZE[i] || 0) * 0.8, dl = S.hg * 0.16;
            for (let li = 0; li < S.lanes.length; li++) { const ly = inner + S.lanes[li], dir = li % 2 ? 1 : -1, n = 5 + li * 2; if (ly < ay - 2 || ly > by + 2) continue;
              for (let j = 0; j < n; j++) { const sp = S.P * (0.018 + 0.012 * ((j * 7 + li * 3) % 5) / 4), xx = x + ((((j * 0.618 + li * 0.37 + s * 0.21) * S.P + dir * t * sp) % S.P) + S.P) % S.P; if (xx < a - dl || xx > b2 + dl) continue;
                const col = dir > 0 ? '#FFD9A0' : '#9FF4FF', th2 = Math.max(1.6, S.hg * 0.026); g.globalAlpha = 0.9 * fa; if (dir > 0) g.drawImage(dashS(col), xx - dl, ly - th2 / 2, dl, th2); else { g.save(); g.translate(xx, ly); g.scale(-1, 1); g.drawImage(dashS(col), -dl, -th2 / 2, dl, th2); g.restore(); }
                glow(g, xx, ly, Math.max(2, S.hg * 0.03), col, 0.45 * fa); } }
            g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
          // the beacons blink and the signs flicker (the nearest rings)
          if (S.marks.length && !lowFx()) { g.globalCompositeOperation = 'lighter'; for (const m of S.marks) { const mx = x + m.x, my = inner + m.y; if (mx < a - 4 || mx > b2 + 4 || my < ay - 4 || my > by + 4) continue;
              if (m.k === 'beacon') { const on = quiet ? 0.6 : 0.5 + 0.5 * Math.sin(t * 2.2 + m.x * 0.37); glow(g, mx, my, m.r * (0.6 + 0.6 * on), C.BEACON, 0.25 + 0.6 * on); }
              else { const ph = quiet ? 0 : Math.floor(t * 1.3 + m.x * 0.1), fl = quiet ? 1 : 0.7 + 0.3 * Math.sin(t * 17 + m.x); sign(g, mx, my, m.r * 0.9, ph, fl, m.c); } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
        g.restore(); }
      // (R13 HN2) a bank of cloud between this ring and the nearer one: the city sinks into it, thicker the deeper it lies
      const VEIL = [0, 0.3, 0.36, 0.42][i] || 0; if (VEIL > 0 && o.fog && !(R.low && i > 2)) { g.globalAlpha = VEIL; wrapLay(g, o.fog, 1024 * par * 2.2, -o.wx * par - t * (3 + i) - i * 311, -o.wy * par + i * 523, X0, Y0, o.w, o.h); g.globalAlpha = 1; }
      if (SP) for (const Xc of CROSS) { if (Xc.r !== i || (R.low && Xc.r !== 1)) continue; const sp = SP[Xc.k]; if (!sp) continue; const ax = cx + Xc.a[0] * D, ay = cy + Xc.a[1] * D, bx2 = cx + Xc.b[0] * D, by2 = cy + Xc.b[1] * D, len = Math.hypot(bx2 - ax, by2 - ay), thk = D / R.D[1] * 1.2, m = sp.H * thk;
        if (Math.max(ax, bx2) + m < X0 || Math.min(ax, bx2) - m > X1 || Math.max(ay, by2) + m < Y0 || Math.min(ay, by2) - m > Y1) continue;
        g.save(); g.translate(ax, ay); g.rotate(Math.atan2(by2 - ay, bx2 - ax)); g.globalAlpha = 1 - (HAZE[i] || 0) * 0.55; g.drawImage(sp.cv, 0, -sp.y0 * thk, len, sp.H * thk);
        // the train: a string of lit cars slipping along the rail, fading into the fog at both ends; the pods: one by one
        if ((Xc.train || Xc.pods) && !quiet && !lowFx()) { g.globalCompositeOperation = 'lighter';
          if (Xc.train) { const per = 14, u0 = ((t % per) / per) * 1.6 - 0.3; for (let j = 0; j < 7; j++) { const u = u0 - j * 0.022, fade = Math.sin(cl(u, 0, 1) * PI); if (u < 0 || u > 1 || fade < 0.02) continue; const x = u * len; glow(g, x, -1.5 * thk, 7 * thk, j ? '#FFE8C8' : '#FFFFFF', 0.85 * fade); g.globalAlpha = fade; g.fillStyle = '#FFF4E0'; g.fillRect(x - 3 * thk, -2.4 * thk, 5.4 * thk, 1.8 * thk); } }
          else for (let j = 0; j < 3; j++) { const u = ((t * 0.035 + j / 3) % 1), fade = Math.sin(u * PI); const x = u * len; glow(g, x, 4 * thk, 6 * thk, C.CY, 0.6 * fade); g.globalAlpha = fade * 0.9; g.fillStyle = '#C8FCFF'; g.beginPath(); g.ellipse(x, 4 * thk, 3.2 * thk, 2.2 * thk, 0, 0, TAU); g.fill(); }
          g.globalCompositeOperation = 'source-over'; }
        g.restore(); } }
    return true; }
  /* (R13 HN2) searchlights sweeping up out of the depths (three slow beams turning round the vanishing point) and the void's falloff:
     the city's edges sink into darkness toward the screen's rim, as the stages' own backdrops do */
  function beams(g, o) { const R = CITY.R, Cn = centres(o), far = R.par[R.N - 1], vx = o.W / 2 - Cn.sx * far, vy = o.H / 2 - Cn.sy * far, L = R.D0 * 1.25, t = o.t;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [w0, sp, col, wd, al] of [[0.4, 0.07, C.CY, 0.06, 0.16], [2.6, -0.05, C.MG, 0.05, 0.13], [4.4, 0.035, '#E8DCFF', 0.08, 0.1]]) { const a = w0 + t * sp, gr = g.createRadialGradient(vx, vy, 0, vx, vy, L);
      gr.addColorStop(0, rgba(col, al * 1.6)); gr.addColorStop(0.25, rgba(col, al)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(vx, vy); g.arc(vx, vy, L, a - wd, a + wd); g.closePath(); g.fill(); }
    g.restore(); g.globalAlpha = 1;
    const vg = g.createRadialGradient(o.W / 2, o.H / 2, Math.min(o.W, o.H) * 0.3, o.W / 2, o.H / 2, Math.hypot(o.W, o.H) * 0.62); vg.addColorStop(0, 'rgba(3,2,10,0)'); vg.addColorStop(1, 'rgba(3,2,10,0.5)'); g.fillStyle = vg; g.fillRect(o.x0, o.y0, o.w, o.h); }
  /* an abstract sign: a ring, a bar or a chevron of light, changing a few times a second */
  function sign(g, x, y, r, ph, fl, col) { const k = ((ph % 4) + 4) % 4, c = col || C.CY; glow(g, x, y, r * 1.6, c, 0.25 * fl); g.globalAlpha = 0.9 * fl; g.strokeStyle = c; g.lineWidth = Math.max(0.6, r * 0.14); g.beginPath();
    if (k === 0) g.arc(x, y, r * 0.5, 0, TAU); else if (k === 1) { g.moveTo(x - r * 0.5, y + r * 0.3); g.lineTo(x, y - r * 0.4); g.lineTo(x + r * 0.5, y + r * 0.3); } else if (k === 2) { g.moveTo(x - r * 0.5, y); g.lineTo(x + r * 0.5, y); g.moveTo(x, y - r * 0.45); g.lineTo(x, y + r * 0.45); } else { g.rect(x - r * 0.35, y - r * 0.35, r * 0.7, r * 0.7); }
    g.stroke(); g.globalAlpha = 1; }
  /* the backdrop: the sky, the far cloud, the city, the near cloud, then the hall's own darkness (the doorways' gaps), the moon, the dimming */
  let SBUF = null, LAST = null;
  function back(c, o) { const t0 = nowMs(), W = o.W, H = o.H, t = calm() ? 0 : o.t || 0, k = kOf(c), wx = o.wx || 0, wy = o.wy || 0;
    const rolled = (() => { const m = c.getTransform ? c.getTransform() : null; return !!(m && (Math.abs(m.b) > 1e-4 || Math.abs(m.c) > 1e-4)); })();
    const Rr = rolled ? Math.hypot(W, H) / 2 + 2 : 0, x0 = rolled ? W / 2 - Rr : 0, y0 = rolled ? H / 2 - Rr : 0, w = rolled ? Rr * 2 : W, h = rolled ? Rr * 2 : H;
    const kb = win('__R13_SKYFULL') === 1 ? k : Math.max(0.5, k * 0.5), bw = Math.ceil(w * kb), bh = Math.ceil(h * kb), P = skyPics(kb);
    if (!SBUF || SBUF.width < bw || SBUF.height < bh || SBUF.width * SBUF.height > bw * bh * 2.2) { if (SBUF) SBUF.width = SBUF.height = 1; SBUF = mkc(bw, bh); }
    const g = SBUF.getContext('2d'); if (!g) return; g.setTransform(kb, 0, 0, kb, -x0 * kb, -y0 * kb); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true;
    const co = { W, H, x0, y0, w, h, wx, wy, T: o.T || 48, kb, t, fog: P.fog }, city = win('__R13_CITY') !== 0 && cityPrep(co);
    // (with the city: its depth's glow in place of the sky's gradient, the far cloud a thin veil over it, then the rings)
    if (city) cityBase(g, co); else g.drawImage(skyGrad(), 0, 0, 4, 512, x0, y0, w, h);
    g.globalAlpha = city ? 0.28 : 0.9; wrapLay(g, P.cloudFar, 1024, -wx * 0.1 - t * 2.4, -wy * 0.1, x0, y0, w, h); g.globalAlpha = 1;
    if (city) cityDraw(g, co);
    if (city && !lowFx()) beams(g, co);
    if (P.cloud) { g.globalAlpha = city ? 0.34 : 0.5; wrapLay(g, P.cloud, 1100, -wx * 0.45 - t * 5.5 + 300, -wy * 0.45 + 400, x0, y0, w, h); g.globalAlpha = 1; }
    const Lv = LIVE, T = o.T || 48;
    if (Lv) {
      // the skyline dims as the die opens into the launch ring (the third return)
      const dim = Lv.dim(); if (dim > 0.01) { g.fillStyle = `rgba(2,3,10,${(0.62 * dim).toFixed(3)})`; g.fillRect(x0, y0, w, h); }
      // the dark moon overhead (left clear: nothing is drawn over it)
      const mxp = W / 2 + (Lv.cx - o.camX) * T * 0.8, myp = H / 2 + (Lv.cy - 20.5 - o.camY) * T * 0.8, mr = T * 2.6;
      const mg = g.createRadialGradient(mxp, myp, mr * 0.9, mxp, myp, mr * 1.5); mg.addColorStop(0, 'rgba(4,4,12,.55)'); mg.addColorStop(1, 'rgba(4,4,12,0)'); g.fillStyle = mg; g.fillRect(mxp - mr * 1.5, myp - mr * 1.5, mr * 3, mr * 3);
      g.fillStyle = '#05060E'; g.beginPath(); g.arc(mxp, myp, mr, 0, TAU); g.fill();
      g.save(); g.beginPath(); g.arc(mxp, myp, mr, 0, TAU); g.clip(); g.strokeStyle = 'rgba(190,230,255,.5)'; g.lineWidth = Math.max(1, mr * 0.03); g.beginPath(); g.arc(mxp + mr * 0.05, myp + mr * 0.08, mr, PI * 1.08, PI * 1.92); g.stroke(); g.restore();
      // a dark gap behind each doorway (world-anchored at the door, just above its threshold)
      for (const d of Lv.doors) { const X = (d.x - o.camX) * T + W / 2, Y = (d.y - 2.6 - o.camY) * T + H / 2, rx = T * 2.4, ry = T * 3.4; if (X + rx < x0 || X - rx > x0 + w || Y + ry < y0 || Y - ry > y0 + h) continue;
        g.save(); g.translate(X, Y); g.scale(1, ry / rx); const dg = g.createRadialGradient(0, 0, 0, 0, 0, rx); dg.addColorStop(0, 'rgba(2,2,8,.92)'); dg.addColorStop(0.6, 'rgba(2,2,8,.7)'); dg.addColorStop(1, 'rgba(2,2,8,0)'); g.fillStyle = dg; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); }
    }
    c.save(); c.imageSmoothingEnabled = true; c.drawImage(SBUF, 0, 0, bw, bh, x0, y0, w, h); c.restore(); LAST = { bw, bh, x0, y0, w, h, f: STATS.frames + 1 };
    STATS.frames++; STATS.backMs = STATS.backMs * 0.9 + (nowMs() - t0) * 0.1; }

  /* ======================= THE HALL ======================= */
  let LIVE = null;
  const OLD = {};
  function install() { if (typeof BIOMES === 'undefined' || !BIOMES.r13hall || BIOMES.r13hall.__r13hn) return; const B = BIOMES.r13hall; B.__r13hn = 1; OLD.gap = B.gap;
    try { Object.defineProperty(B, 'gap', { configurable: true, enumerable: true, get: () => (off() || !LIVE ? OLD.gap : 'r13neon'), set: v => { OLD.gap = v; } }); } catch (e) { B.gap = 'r13neon'; }
    if (HAS_W) { window.GAP_EXT = window.GAP_EXT || {}; window.GAP_EXT.r13neon = { base: C.NIGHT,
      paint(c, S, R) { c.fillStyle = C.NIGHT; c.fillRect(0, 0, S, S); for (let i = 0; i < 24; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '160,240,255' : '255,170,240'},${0.1 + R() * 0.3})`; c.beginPath(); c.arc(R() * S, R() * S, 0.5 + R() * 0.6, 0, TAU); c.fill(); } },
      back(c, o) { try { back(c, o); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_HALL back', e); c.fillStyle = C.NIGHT; c.fillRect(0, 0, o.W, o.H); } } }; } }
  /* the threshold's opening (as R13's drawDoor) */
  function opening(c, X, Y, T, id) { const h = T * 4.2, w = T * 2.6; c.beginPath();
    if (id === 'sad') { c.moveTo(X, Y - h); c.bezierCurveTo(X + w * 0.9, Y - h * 0.45, X + w * 0.62, Y, X, Y); c.bezierCurveTo(X - w * 0.62, Y, X - w * 0.9, Y - h * 0.45, X, Y - h); }
    else { c.moveTo(X - w * 0.5, Y); c.lineTo(X - w * 0.5, Y - h * 0.55); c.quadraticCurveTo(X - w * 0.5, Y - h, X, Y - h); c.quadraticCurveTo(X + w * 0.5, Y - h, X + w * 0.5, Y - h * 0.55); c.lineTo(X + w * 0.5, Y); }
    c.closePath(); }
  /* the completed arenas seen through a cleared door (painted once each: the guardian's room under its aurora) */
  const ARENA = {};
  function arenaPic(id) { if (ARENA[id]) return ARENA[id]; const W = 128, H = 200, cv = mkc(W, H), g = cv.getContext('2d');
    const sky = { fear: ['#1A0A2A', '#5A1A4A', '#FF8A2A'], love: ['#0A2A2A', '#1A6A5A', '#3CF08C'], sad: ['#08102A', '#1A2A5A', '#5FF0E0'] }[id], gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, sky[0]); gr.addColorStop(0.65, sky[1]); gr.addColorStop(1, '#05050C'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const x = 8 + i * 14, h0 = 40 + Math.sin(i * 1.7) * 18; const ag = g.createLinearGradient(0, 20, 0, 20 + h0); ag.addColorStop(0, rgba(sky[2], 0)); ag.addColorStop(1, rgba(sky[2], 0.55)); g.fillStyle = ag; g.fillRect(x, 20 + Math.sin(i) * 8, 9, h0); }
    g.globalCompositeOperation = 'source-over';
    if (id === 'fear') { g.fillStyle = '#2A1E2E'; g.beginPath(); g.ellipse(64, 160, 56, 18, 0, 0, TAU); g.fill(); g.fillStyle = '#F0E6D0'; for (const x of [22, 106]) { g.beginPath(); g.moveTo(x - 5, 150); g.lineTo(x, 118); g.lineTo(x + 5, 150); g.fill(); } g.fillStyle = '#FFB45A'; for (const x of [30, 64, 98]) { g.beginPath(); g.arc(x, 150, 2.5, 0, TAU); g.fill(); } }
    if (id === 'love') { g.fillStyle = '#FFB0D8'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.ellipse(64 + Math.cos(a) * 26, 160 + Math.sin(a) * 9, 22, 8, a, 0, TAU); g.fill(); } g.fillStyle = '#FFE070'; g.beginPath(); g.arc(64, 158, 6, 0, TAU); g.fill(); g.fillStyle = 'rgba(220,255,240,.5)'; g.fillRect(14, 40, 5, 110); g.fillRect(108, 50, 5, 100); }
    if (id === 'sad') { g.fillStyle = '#3A4460'; g.beginPath(); g.moveTo(14, 168); g.lineTo(114, 168); g.lineTo(96, 142); g.lineTo(32, 142); g.closePath(); g.fill(); g.fillStyle = 'rgba(160,200,255,.35)'; g.fillRect(30, 148, 68, 3); g.fillStyle = '#1A2238'; g.fillRect(100, 70, 8, 60); g.fillStyle = '#FFC870'; g.fillRect(102, 80, 4, 4); }
    return (ARENA[id] = cv); }
  const DCOL = { fear: '#FF4D6A', love: '#FF8FC8', sad: '#7FA8FF' };
  function drawDoor(c, X, Y, T, id, state, t) { const Lv = LIVE; if (!Lv || off()) return false; if (has3() && glBase()) return drawDoor3(c, X, Y, T, id, state, t); const k = kOf(c), p = doorPic(id, T * k); if (!p) return false;
    const open = state === 'open', done = state === 'done', dim = !open && !done, h = T * 4.2, w = T * 2.6, tt = calm() ? 0 : t;
    // the threshold: a dark gap (locked), the door's light streaming (open), the completed arena (cleared)
    c.save(); opening(c, X, Y, T, id); c.clip();
    if (done) { c.drawImage(arenaPic(id), X - w * 0.62, Y - h * 1.02, w * 1.24, h * 1.04); c.fillStyle = 'rgba(255,233,176,.08)'; c.fillRect(X - w, Y - h, w * 2, h); }
    else if (open) { const gr = c.createLinearGradient(X, Y - h, X, Y); gr.addColorStop(0, '#0A0616'); gr.addColorStop(0.5, rgba(DCOL[id], 0.55)); gr.addColorStop(1, rgba(DCOL[id], 0.95)); c.fillStyle = '#05040C'; c.fillRect(X - w, Y - h * 1.1, w * 2, h * 1.1); c.fillStyle = gr; c.fillRect(X - w, Y - h * 1.1, w * 2, h * 1.1);
      c.globalCompositeOperation = 'lighter'; for (let i = 0; i < (calm() ? 4 : 10); i++) { const u = ((tt * 0.35 + i * 0.137) % 1), x = X + Math.sin(i * 2.3 + tt * 0.7) * w * 0.3; glow(c, x, Y - u * h * 0.9, T * 0.16, '#FFFFFF', 0.5 * (1 - u)); } c.globalAlpha = 1; }
    else { const gr = c.createLinearGradient(X, Y - h, X, Y); gr.addColorStop(0, '#020208'); gr.addColorStop(1, '#0A0A16'); c.fillStyle = gr; c.fillRect(X - w, Y - h * 1.1, w * 2, h * 1.1); }
    if (id === 'sad' && (open || done) && !calm()) { c.strokeStyle = 'rgba(200,225,255,.5)'; c.lineWidth = Math.max(1, T * 0.03); for (let i = 0; i < 12; i++) { const xx = X - w * 0.42 + i / 11 * w * 0.84, yy = Y - ((tt * 0.9 + i * 0.37) % 1) * h; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy - T * 0.35); c.stroke(); } }   // (the rain rising)
    c.restore();
    // the frame (dim when locked)
    const kk = T / p.s; c.drawImage(p.cv, X - p.ox * kk, Y - p.oy * kk, p.cv.width * kk, p.cv.height * kk);
    if (dim) { c.save(); c.globalAlpha = 0.5; c.globalCompositeOperation = 'multiply'; c.drawImage(p.cv, X - p.ox * kk, Y - p.oy * kk, p.cv.width * kk, p.cv.height * kk); c.restore(); }
    if (open) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, X, Y - h * 0.45, w * (1.0 + 0.12 * Math.sin(tt * 1.6)), DCOL[id], 0.28 + 0.1 * Math.sin(tt * 0.9)); glow(c, X, Y + T * 0.1, w * 0.9, DCOL[id], 0.35); c.restore(); }
    if (id === 'sad' && !dim && !calm()) { c.save(); c.strokeStyle = 'rgba(127,168,255,.6)'; c.lineWidth = Math.max(1, T * 0.025); for (let i = 0; i < 6; i++) { const u = ((tt * 0.5 + i / 6) % 1), yy = Y - u * h; c.beginPath(); c.moveTo(X - w * 0.66, yy); c.lineTo(X - w * 0.66, yy - T * 0.3); c.moveTo(X + w * 0.66, yy); c.lineTo(X + w * 0.66, yy - T * 0.3); c.stroke(); } c.restore(); }
    // its name and its state (as R13's)
    const D = Lv.DOORS[id] || { name: id }, lab = done ? `${D.name} · cleared` : open ? `${D.name} · open` : state === 'soon' ? `${D.name} · being built` : D.name;
    c.save(); c.font = `800 ${Math.max(11, Math.round(T * 0.36))}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(lab, X, Y + T * 0.7); c.fillStyle = open ? '#FFFFFF' : done ? C.GOLD_HI : 'rgba(220,230,226,.7)'; c.fillText(lab, X, Y + T * 0.7); c.restore();
    return true; }
  /* ======================= (R13 DR) THE DOORS IN 3D (20zzm1d R13_DOORS) =======================
     Each door's parts posed by u (0 shut .. 1 open) and lit by its state: locked (shut: a dim cool key, no glow, the jaw clenched / the
     orchid a bud / the glass dark, the portal a dark sealed surface), open (the selected door: a bright key, its colour as the rim, its
     own lights; it unlocks once, then the portal swirls in its colour and its particles stream: embers, pollen, rain rising), cleared
     (open, a warm gold key, the guardian's arena in the portal under a gold veil). While a door opens it is rendered live every frame
     (window.__R13_DOORS3LIVE = 0: key poses only); still, one picture per door is kept. Under the picture its contact shadow and its
     light on the dais; the portal (the only flat part) painted through the model's card; the pool reflects the open door's light.
     lowFx: the opening in four key poses; reduced motion: no opening (open at once), nothing moves. window.__R13_DOORS3 = 0: v585's doors. */
  const has3 = () => typeof R13_DOORS !== 'undefined' && !!R13_DOORS && win('__R13_DOORS3') !== 0;
  const DSTATE = id => { try { return typeof R13 !== 'undefined' ? (R13.isDone(id) ? 'done' : R13.activeDoor() === id ? 'open' : 'shut') : 'shut'; } catch (e) { return 'shut'; } };
  const RIMC = { fear: [1.3, 0.28, 0.4], love: [1.25, 0.52, 0.95], sad: [0.5, 0.72, 1.35] };
  const DLIT = st => st === 'open' ? { amb: [0.92, 0.86, 1.04], glow: 1 } : st === 'done' ? { amb: [1.02, 0.9, 0.72], rim: [1.1, 0.8, 0.4], glow: 0.5 } : { amb: [0.44, 0.45, 0.6], rim: [0.22, 0.3, 0.5], glow: 0.04 };
  const DUR3 = 2.6, DA = {}, DP3 = {};
  /* the door's pose: u eases in once after it opens (after the pulse reaches it; on entering the hall, a moment after) */
  function doorU(id, state, t) { let a = DA[id]; if (!a) a = DA[id] = { st: null, t0: 0, u: 0 }; const S = LIVE && LIVE.S;
    if (state !== a.st) { const prev = a.st; a.st = state; if (state === 'open') a.t0 = t + (prev == null ? 0.9 : S && S.rollT >= 0 ? 1.15 : 0.3); }   // (after a roll: as the pulse reaches it)
    let u = state === 'done' ? 1 : state !== 'open' ? 0 : still() ? 1 : cl((t - a.t0) / DUR3, 0, 1);
    if (u > 0 && u < 1 && (lowFx() || win('__R13_DOORS3LIVE') === 0)) u = Math.floor(u * 4) / 4;   // (key poses)
    return (a.u = u); }
  /* a view: the gameplay camera (elev null) or a studio one (an elevation in radians; yaw an extra turn of the model) */
  function view3(s, elev) { if (elev == null) return { s, px: [1, 0, 0], py: [0, GY, -ZK], pd: CW, v: CW, up: [0, 0, 1] }; const se = Math.sin(elev), ce = Math.cos(elev); return { s, px: [1, 0, 0], py: [0, se, -ce], pd: [0, ce, se], v: [0, ce, se], up: [0, 0, 1] }; }
  const P2v = (V, p) => [p[0] * V.s, (p[1] * V.py[1] + p[2] * V.py[2]) * V.s];
  function door3Model(id) { return mesh('door3-' + id, q => R13_DOORS.build(id, q)); }
  /* the door's picture for (state, u) at b px per tile: kept while still; live (straight from the GPU's canvas) while it opens */
  function door3Pic(id, px, state, u, o) { o = o || {}; if (!glBase() || !has3()) return null; const M = door3Model(id); if (!M) return null;
    const b = Math.max(12, Math.min(o.elev != null || o.yaw ? 400 : 132, Math.round(px / 6) * 6)), studio = o.elev != null || !!o.yaw, live = (u > 0 && u < 1 && !lowFx() && win('__R13_DOORS3LIVE') !== 0) || studio;
    const key = b + '|' + state + '|' + u.toFixed(3) + (lowFx() ? 'l' : ''); let p = DP3[id];
    if (!studio && p && p.key === key) return p;
    if (!live && !budget()) return p && (p.cv || p.lay) ? p : null;   // (one bake a frame in play: the old picture meanwhile)
    if (!live) BW.n++;
    const t0 = nowMs(), V = view3(b, o.elev), yaw = o.yaw || 0, bk = 'bnd' + yaw.toFixed(3), bd = M[bk] || (M[bk] = R13_DOORS.bound(id, M, yaw)); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let k = 0; k < 8; k++) { const [x, y] = P2v(V, [bd[k & 1 ? 3 : 0], bd[k & 2 ? 4 : 1], bd[k & 4 ? 5 : 2]]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    x0 = Math.floor(x0 - 3); y0 = Math.floor(y0 - 3); x1 = Math.ceil(x1 + 3); y1 = Math.ceil(y1 + 3); const W = x1 - x0, H = y1 - y0;
    if (!(W > 2 && H > 2) || W > 3000 || H > 3000) return null;
    const L = DLIT(state), its = R13_DOORS.items(id, M, u, { glow: L.glow, yaw });
    const cvs = pass(its, V, x0, y0, W, H, { amb: L.amb, rim: L.rim || RIMC[id], outline: 0, t: LIVE ? LIVE.S.t : 1.7, keep: 2 });
    STATS.door3Ms = (STATS.door3Ms || 0) * 0.8 + (nowMs() - t0) * 0.2;
    if (!cvs) return null; if (live) { STATS.door3Live = (STATS.door3Live || 0) + 1; return { cv: cvs, live: true, ox: -x0, oy: -y0, s: b, W, H, V, yaw }; }
    if (p && p.cv) p.cv.width = p.cv.height = 1; if (p && p.lay) p.lay.under.width = p.lay.under.height = 1;
    p = DP3[id] = { key, cv: copy(cvs, W, H), ox: -x0, oy: -y0, s: b, W, H, V, yaw }; STATS.door3Bakes = (STATS.door3Bakes || 0) + 1; STATS.bakeMs += nowMs() - t0; STATS.doors += id[0]; STATS.gl++; return p; }
  /* the portal: the only flat part, painted inside the aperture (the model's card lets it through). mode 'base' its still layers (kept
     with the picture), 'anim' what moves in an open door (the turning arms, the particles), else both */
  function portal(c, poly, id, state, u, tt, T, mode) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = y0 + h * 0.58, col = DCOL[id], e = state === 'open' ? ease(u * 1.25) : state === 'done' ? 1 : 0, quiet = calm(), base = mode !== 'anim', anim = mode !== 'base';
    c.save(); c.beginPath(); poly.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip(); let gr;
    if (base) { // sealed: a dark glassy surface, the door's colour barely stirring deep in it
      gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#030208'); gr.addColorStop(1, '#0C0A16'); c.fillStyle = gr; c.fillRect(x0, y0, w, h);
      if (state === 'done') { c.drawImage(arenaPic(id), x0 - w * 0.05, y0 - h * 0.02, w * 1.1, h * 1.04); gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(255,214,140,.22)'); gr.addColorStop(0.6, 'rgba(255,214,140,.05)'); gr.addColorStop(1, 'rgba(255,233,176,.28)'); c.fillStyle = gr; c.fillRect(x0, y0, w, h); }
      else { c.globalCompositeOperation = 'lighter'; const k0 = 1 - e;
        if (k0 > 0.01) { glow(c, cx, cy, Math.max(w, h) * 0.5, col, 0.1 * k0); c.strokeStyle = rgba(col, 0.1 * k0); c.lineWidth = Math.max(1, T * 0.03); for (let i = 0; i < 3; i++) { const r = (0.3 + i / 3) % 1; c.beginPath(); c.ellipse(cx, cy, w * 0.45 * r + 1, h * 0.3 * r + 1, 0, 0, TAU); c.stroke(); } }
        if (e > 0.01) { // open: the door's light from deep inside
          c.globalAlpha = e; gr = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.62); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.12, mix(col, '#FFFFFF', 0.5)); gr.addColorStop(0.45, rgba(col, 0.75)); gr.addColorStop(1, rgba(col, 0.12)); c.fillStyle = gr; c.fillRect(x0, y0, w, h); c.globalAlpha = 1;
          if (id === 'love') { gr = c.createLinearGradient(cx - w * 0.1, 0, cx + w * 0.1, 0); gr.addColorStop(0, 'rgba(200,255,230,0)'); gr.addColorStop(0.5, rgba('#DCFFF0', 0.35 * e)); gr.addColorStop(1, 'rgba(200,255,230,0)'); c.fillStyle = gr; c.fillRect(cx - w * 0.1, y0, w * 0.2, h); } } }
      // (its rim in shade: the portal sits back in the frame)
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.lineJoin = 'round'; c.beginPath(); poly.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
      c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = T * 0.7; c.stroke(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = T * 0.3; c.stroke(); }
    if (anim && e > 0.01 && state === 'open') { c.globalCompositeOperation = 'lighter'; // the turning arms of light, the particles (embers, pollen, rain rising)
      const R = Math.max(w, h) * 0.6, n = quiet || lowFx() ? 2 : 4; c.lineCap = 'round';
      for (let a = 0; a < n; a++) { c.strokeStyle = rgba(a % 2 ? '#FFFFFF' : col, 0.3 * e); c.lineWidth = Math.max(1, T * (0.06 + 0.04 * (a % 2))); c.beginPath(); for (let j = 0; j <= 16; j++) { const r = j / 16 * R, an = a / n * TAU + tt * 0.7 + r / R * 3.4, x = cx + Math.cos(an) * r * w / Math.max(w, h), y = cy + Math.sin(an) * r * 0.8 * h / Math.max(w, h); if (j) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
      const np = quiet ? 0 : lowFx() ? 6 : 14;
      if (id === 'fear') for (let i = 0; i < np; i++) { const v = (tt * 0.3 + i * 0.137) % 1, x = cx + Math.sin(i * 2.3 + tt * 1.3) * w * 0.35, y = y1 - v * h; glow(c, x, y, T * 0.18, i % 3 ? '#FFB45A' : '#FFFFFF', 0.7 * e * Math.sin(v * PI)); }
      if (id === 'love') for (let i = 0; i < np; i++) { const v = (tt * 0.12 + i * 0.173) % 1, x = cx + Math.sin(i * 1.9 + tt * 0.6) * w * 0.4, y = y0 + v * h; glow(c, x, y, T * 0.14, i % 2 ? '#FFE070' : '#FFB4DA', 0.65 * e * Math.sin(v * PI)); }
      if (id === 'sad') { c.strokeStyle = rgba('#DDEBFF', 0.55 * e); c.lineWidth = Math.max(1, T * 0.03); for (let i = 0; i < (quiet ? 6 : lowFx() ? 10 : 22); i++) { const xx = x0 + w * (0.08 + 0.84 * ((i * 0.618) % 1)), v = ((quiet ? 0.4 : tt) * (0.7 + (i % 3) * 0.15) + i * 0.37) % 1, yy = y1 - v * h; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy - T * 0.4); c.stroke(); } } }
    c.restore(); }
  /* the contact shadow under a door (at its mark X, Y; fy the floor's depth scale) */
  function shadow3(c, X, Y, T, fy) { c.save(); c.globalAlpha = 0.75; c.drawImage(glowS('#000000'), X - T * 3.0, Y - fy * 1.3, T * 6.0, fy * 2.8); c.globalAlpha = 0.5; c.drawImage(glowS('#000000'), X - T * 2.3, Y - fy * 0.7, T * 4.6, fy * 1.6); c.restore(); }
  /* a kept picture's still layers, made once: locked / cleared: shadow, portal and model in one picture; open: shadow and the portal's
     still light under the model (its moving light drawn between them each frame) */
  function layers3(p, id, state) { if (p.lay) return p.lay; const W = p.W, H = p.H, b = p.s, poly = R13_DOORS.aperture(id, p.yaw).map(q => { const r = P2v(p.V, q); return [r[0] + p.ox, r[1] + p.oy]; });
    const cv = mkc(W, H), g = cv.getContext('2d'); shadow3(g, p.ox, p.oy, b, p.V.py[1] * b); portal(g, poly, id, state, p.u, 0, b, 'base');
    if (state !== 'open') { g.drawImage(p.cv, 0, 0); p.cv.width = p.cv.height = 1; p.cv = null; }
    return (p.lay = { under: cv, poly, one: state !== 'open' }); }
  /* a door: its shadow and light on the dais, the portal, the model, its lights in front, its name */
  function drawDoor3(c, X, Y, T, id, state, t, o) { o = o || {}; const Sh = LIVE && LIVE.S; if (state === 'open' && o.u == null && Sh && Sh.rollT >= 0 && Sh.opened !== id) state = 'shut';   // (the die still tumbling: the door it chose waits)
    const k = kOf(c), u = o.u != null ? o.u : doorU(id, state, t), p = door3Pic(id, T * k, state, u, o); if (!p) return false;
    const kk = T / p.s, V = p.V, tt = calm() ? 0 : t, col = DCOL[id], open = state === 'open', done = state === 'done', yaw = p.yaw || 0, sc = T / V.s, fy = V.py[1] * T;
    const S2 = q => { const r = P2v(V, q); return [X + r[0] * sc, Y + r[1] * sc]; }, dx = X - p.ox * kk, dy = Y - p.oy * kk, dw = p.W * kk, dh = p.H * kk;
    // the door's light on the dais in front of it
    if (open || done) { c.save(); c.globalCompositeOperation = 'lighter'; const a = open ? 0.55 * ease(u * 1.3) : 0.25; c.globalAlpha = a * (0.85 + 0.15 * Math.sin(tt * 1.7)); c.drawImage(glowS(open ? col : C.GOLD), X - T * 2.0, Y + fy * 0.2, T * 4.0, fy * 3.4); c.restore(); }
    if (p.live) { shadow3(c, X, Y, T, fy); portal(c, R13_DOORS.aperture(id, yaw).map(S2), id, state, u, tt, T); c.drawImage(p.cv, 0, 0, p.W, p.H, dx, dy, dw, dh); }
    else { p.u = u; const Ly = layers3(p, id, state); c.drawImage(Ly.under, 0, 0, p.W, p.H, dx, dy, dw, dh);
      if (!Ly.one) { if (open && u > 0) { c.save(); c.translate(dx, dy); c.scale(kk, kk); portal(c, Ly.poly, id, state, u, tt, p.s, 'anim'); c.restore(); } c.drawImage(p.cv, 0, 0, p.W, p.H, dx, dy, dw, dh); } }
    // its lights in front
    const top = S2(R13_DOORS.mv(R13_DOORS.rotZ(R13_DOORS.YAW[id] + yaw), [0, 0.3, id === 'love' ? 5.35 : id === 'sad' ? 5.0 : 3.9])), foot = S2([0, 0.4, 0.3]);
    c.save(); c.globalCompositeOperation = 'lighter';
    if (open) { const e = ease(u * 1.2), pu = 0.85 + 0.15 * Math.sin(tt * 1.6); glow(c, (top[0] + foot[0]) / 2, (top[1] + foot[1]) / 2, T * 2.6 * pu, col, 0.22 * e); glow(c, top[0], top[1], T * 1.1, col, 0.35 * e);
      if (!calm()) { const np = lowFx() ? 5 : 12;
        if (id === 'sad') { c.strokeStyle = rgba('#CFE2FF', 0.5 * e); c.lineWidth = Math.max(1, T * 0.028); for (let i = 0; i < np; i++) { const v = (tt * 0.55 + i * 0.29) % 1, xx = lerp(foot[0], top[0], 0.5) + (((i * 0.618) % 1) - 0.5) * T * 2.6 * (1 - v * 0.6), yy = lerp(foot[1], top[1] - T * 1.2, v); c.globalAlpha = Math.sin(v * PI); c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy - T * 0.32); c.stroke(); } c.globalAlpha = 1; }
        if (id === 'fear') for (let i = 0; i < np; i++) { const v = (tt * 0.4 + i * 0.21) % 1, xx = foot[0] + Math.sin(i * 2.7 + tt) * T * 1.8, yy = lerp(foot[1], top[1] - T * 1.5, v); glow(c, xx, yy, T * 0.12, i % 2 ? '#FF8A3A' : '#FFD27A', 0.8 * e * Math.sin(v * PI)); }
        if (id === 'love') for (let i = 0; i < np; i++) { const v = (tt * 0.15 + i * 0.19) % 1, xx = top[0] + Math.sin(i * 2.1 + tt * 0.8) * T * (0.6 + v * 1.6), yy = lerp(top[1], foot[1] + T * 0.4, v); glow(c, xx, yy, T * 0.13, i % 2 ? '#FFB4DA' : '#FFE9A0', 0.75 * e * Math.sin(v * PI)); } } }
    if (done) { glow(c, top[0], top[1] - T * 0.9, T * 0.9, C.GOLD, 0.3 + 0.06 * Math.sin(tt * 1.2)); c.strokeStyle = rgba(C.GOLD_HI, 0.7); c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.ellipse(top[0], top[1] - T * 0.9, T * 0.34, T * 0.34, 0, 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(top[0] - T * 0.15, top[1] - T * 0.9); c.lineTo(top[0] - T * 0.03, top[1] - T * 0.78); c.lineTo(top[0] + T * 0.17, top[1] - T * 1.04); c.stroke(); }
    c.restore();
    if (o.noLabel) return true;
    const D = (LIVE && LIVE.DOORS[id]) || { name: id }, lab = done ? `${D.name} · cleared` : open ? `${D.name} · open` : state === 'soon' ? `${D.name} · being built` : `${D.name} · locked`;
    c.save(); c.font = `800 ${Math.max(11, Math.round(T * 0.36))}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(lab, X, Y + T * 0.95); c.fillStyle = open ? '#FFFFFF' : done ? C.GOLD_HI : 'rgba(200,210,220,.62)'; c.fillText(lab, X, Y + T * 0.95); c.restore();
    return true; }
  /* the pool: the open door's light in the water (a shimmering column toward it), the cleared doors' gold glints */
  function poolDoors(c, Xc, Yc, pr, T, t) { const Lv = LIVE; if (!Lv || !has3()) return; const X = Lv.X;
    for (const id of ['fear', 'love', 'sad']) { const a = DA[id], d = Lv.doorP[id]; if (!a || !d) continue; const st = a.st; if (st !== 'open' && st !== 'done') continue;
      const dx = X.sx(d.x) - Xc, dy = X.sy(d.y) - Yc, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, col = st === 'open' ? DCOL[id] : C.GOLD, k = st === 'open' ? ease(a.u * 1.3) : 0.35;
      if (k < 0.02) continue; const x0 = Xc + ux * pr * 0.98, y0 = Yc + uy * pr * 0.98, x1 = Xc - ux * pr * 0.7, y1 = Yc - uy * pr * 0.7, n = lowFx() ? 6 : 14;
      glow(c, x0, y0, pr * 1.25, col, (st === 'open' ? 0.7 : 0.3) * k); glow(c, lerp(x0, x1, 0.4), lerp(y0, y1, 0.4), pr * 0.8, col, (st === 'open' ? 0.3 : 0.1) * k); c.lineCap = 'round';
      for (let i = 0; i < n; i++) { const s = i / (n - 1), x = lerp(x0, x1, s), y = lerp(y0, y1, s), wv = pr * (0.42 - 0.3 * s) * (0.75 + 0.25 * Math.sin(t * 3.1 + i * 1.3)), al = k * (st === 'open' ? 0.75 : 0.4) * (1 - s * 0.8) * (0.65 + 0.35 * Math.sin(t * 4.3 + i * 1.7));
        c.strokeStyle = rgba(i % 3 ? col : '#FFFFFF', Math.min(1, al * 1.3)); c.lineWidth = Math.max(1.5, T * (0.11 - 0.05 * s)); c.beginPath(); c.moveTo(x - wv + Math.sin(t * 2 + i) * T * 0.05, y); c.lineTo(x + wv + Math.sin(t * 2 + i) * T * 0.05, y); c.stroke(); } } }
  function drawDie(c, Xs, Ys, T, M, glw, bob) { const Lv = LIVE; if (!Lv || off()) return false; const k = kOf(c), s = T * 0.95 * DIE_K, D = diePic(M, s * k, glw); if (!D) return false;
    // its warm gold light (brighter than the cool skyline) on the pool and round it
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, Xs, Ys - T * 1.5 + bob, T * 2.6, C.GOLD, 0.34 + 0.22 * glw); glow(c, Xs, Ys, T * 1.6, C.GOLD, 0.22 + 0.15 * glw); c.restore();
    c.save(); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(Xs, Ys + T * 0.2, s * 1.1, s * 0.32, 0, 0, TAU); c.fill(); c.restore();
    const sz = D.W / D.s * s; c.drawImage(D.cv, Xs - sz / 2, Ys - T * 1.6 + bob - sz / 2, sz, sz); return true; }
  /* the ground: the dais's pictures, the pool's neon ripples, the pulse to the opened door */
  function drawGround(c) { const Lv = LIVE; if (!Lv || off()) return false; const X = Lv.X, T = X.Tz(), k = kOf(c), ok = daisPrep(T * k, !playing()); const cx = Lv.cx, cy = Lv.cy, t = calm() ? 0 : Lv.S.t;
    // (the map's border walls lie beyond the gaps, outside the hall: the city is laid over them again, so nothing cuts across it)
    if (SBUF && LAST && LAST.f === STATS.frames && X.M) { const MW = X.M.MW, MH = X.M.MH, x0 = X.sx(0), x1 = X.sx(MW), y0 = X.sy(0), y1 = X.sy(MH), t1 = T * 1.25;
      c.save(); c.beginPath(); c.rect(x0 - T, y0 - T, x1 - x0 + 2 * T, t1 + T); c.rect(x0 - T, y1 - t1, x1 - x0 + 2 * T, t1 + T); c.rect(x0 - T, y0 - T, T * 2, y1 - y0 + 2 * T); c.rect(x1 - T, y0 - T, T * 2, y1 - y0 + 2 * T); c.clip();
      c.imageSmoothingEnabled = true; c.drawImage(SBUF, 0, 0, LAST.bw, LAST.bh, LAST.x0, LAST.y0, LAST.w, LAST.h); c.restore(); }
    if (ok) { const W = X.W(), H = X.H(); for (const tl of DAIS.tiles) { if (!tl) continue; const x = X.sx(cx + tl.x), y = X.sy(cy + tl.y), w = DAIS.tw * T, h = DAIS.th * T; if (x > W + 4 || y > H + 4 || x + w < -4 || y + h < -4) continue; c.drawImage(tl.cv, x, y, w + 0.5, h + 0.5); } }
    // the pool: neon caught in the water, rippling (clipped to the water)
    const Xc = X.sx(Lv.die.x), Yc = X.sy(Lv.die.y), pr = (POOL_R - 0.05) * T;
    c.save(); c.beginPath(); c.arc(Xc, Yc, pr, 0, TAU); c.clip();
    if (ok) { const wg = c.createRadialGradient(Xc, Yc, 0, Xc, Yc, pr); wg.addColorStop(0, 'rgba(40,120,130,.35)'); wg.addColorStop(1, 'rgba(10,40,60,.55)'); c.fillStyle = wg; c.fillRect(Xc - pr, Yc - pr, pr * 2, pr * 2); }
    c.globalCompositeOperation = 'lighter'; const nR = lowFx() ? 3 : 7;
    for (let i = 0; i < nR; i++) { const col = [C.CY, C.MG, C.VI][i % 3], yy = Yc - pr + (i + 0.5) / nR * pr * 2, a = 0.16 + 0.08 * Math.sin(t * 1.3 + i); c.strokeStyle = rgba(col, a); c.lineWidth = Math.max(1, T * 0.05); c.beginPath();
      for (let j = 0; j <= 12; j++) { const x = Xc - pr + j / 12 * pr * 2, y = yy + Math.sin(j * 0.9 + t * 2.1 + i * 1.7) * T * 0.06; if (j) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
    for (let i = 0; i < (lowFx() ? 1 : 3); i++) { const u = ((t * 0.25 + i / 3) % 1); c.strokeStyle = rgba(C.GOLD_HI, 0.3 * (1 - u)); c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.ellipse(Xc, Yc, pr * u, pr * u * 0.9, 0, 0, TAU); c.stroke(); }
    try { poolDoors(c, Xc, Yc, pr, T, t); } catch (e) { /* (no reflection) */ }
    glow(c, Xc, Yc, T * 2.4, C.GOLD, 0.2 + 0.05 * Math.sin(t * 1.7)); c.restore();
    // the pulse: once, from the pool along the floor to the opened door's threshold
    const Pu = Lv.pulse; if (Pu && Pu.t >= 0) { const d = Lv.doorP[Pu.id], u = cl(Pu.t / 1.3, 0, 1), e = ease(u), x0 = Xc, y0 = Yc, x1 = X.sx(d.x), y1 = X.sy(d.y + 0.6), x = lerp(x0, x1, e), y = lerp(y0, y1, e), col = DCOL[Pu.id];
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; const tail = Math.max(0, e - 0.25); c.strokeStyle = rgba(C.GOLD_HI, 0.8 * (1 - u * 0.4)); c.lineWidth = Math.max(3, T * 0.22); c.shadowColor = col; c.shadowBlur = T * 0.5; c.beginPath(); c.moveTo(lerp(x0, x1, tail), lerp(y0, y1, tail)); c.lineTo(x, y); c.stroke();
      c.shadowBlur = 0; glow(c, x, y, T * 1.1, '#FFFFFF', 0.9 * (1 - u * 0.3)); glow(c, x, y, T * 2.2, col, 0.65);
      if (Pu.t > 1.3) { const v = cl((Pu.t - 1.3) / 0.8, 0, 1); c.strokeStyle = rgba(col, 0.7 * (1 - v)); c.lineWidth = Math.max(2, T * 0.1); c.beginPath(); c.ellipse(x1, y1, T * (0.5 + 1.8 * v), T * (0.25 + 0.8 * v), 0, 0, TAU); c.stroke(); glow(c, x1, y1, T * 2, col, 0.5 * (1 - v)); }
      c.restore(); }
    return ok; }
  /* the hall begins: o = { S (the hall's state), die, doorP, DOORS, ext() (Cthulhu's launch ring, after three clears), center } */
  function attach(X, self, H, o) { if (off()) return null; install(); for (const k in DA) delete DA[k];
    try { LIVE = { X, S: o.S, die: o.die, doorP: o.doorP, DOORS: o.DOORS || {}, cx: o.center.x, cy: o.center.y, doors: Object.keys(o.doorP).map(id => o.doorP[id]).filter(Boolean), pulse: null, ext: o.ext || (() => null), seenOpen: o.S && o.S.opened,
      dim() { const e = LIVE && LIVE.ext(); if (!e || !e.L) return 0; return ease((e.L.t - 0.4) / 2.6); } }; }
    catch (e) { if (typeof console !== 'undefined') console.warn('R13_HALL attach', e); LIVE = null; return null; }
    return { drawGround: c => { try { return drawGround(c); } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('R13_HALL ground', e); return false; } },
      drawDie: (c, Xs, Ys, T, M, g2, bob) => { try { return drawDie(c, Xs, Ys, T, M, g2, bob || 0); } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('R13_HALL die', e); return false; } },
      drawDoor: (c, Xs, Ys, T, id, s2, t) => { try { return drawDoor(c, Xs, Ys, T, id, s2, t); } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('R13_HALL door', e); return false; } },
      update(dt) { const Lv = LIVE; if (!Lv) return; const S = Lv.S; if (S && S.opened && !Lv.seenOpen) { Lv.seenOpen = S.opened; Lv.pulse = { id: S.opened, t: 0 }; STATS.pulse++; } if (Lv.pulse) { Lv.pulse.t += dt; if (Lv.pulse.t > 2.2) Lv.pulse = null; } } }; }
  /* the loading screen: the city, the dais and the doors made before the first frame */
  function preload(Pp) { if (off()) return []; const jobs = []; let ppt = 48, k = 1, W = 390, H = 844; try { k = kOf(Pp.c); ppt = Pp.Tz() * k; const cv = Pp.c && Pp.c.canvas; if (cv) { W = cv.width / k; H = cv.height / k; } } catch (e) {}
    jobs.push(() => skyPics(Math.max(0.5, k * 0.5)));
    for (let i = 0; i < 14; i++) jobs.push(() => { if (i === 0 || CITY.steps) cityPrep({ W, H, kb: Math.max(0.5, k * 0.5), mode: 'one' }); });
    for (let i = 0; i < 17; i++) jobs.push(() => { if (i === 0 || DAIS.steps) daisPrep(ppt, false); });
    for (const id of ['fear', 'love', 'sad']) jobs.push(() => { try { if (has3() && glBase()) { const st = DSTATE(id); door3Pic(id, ppt, st, st === 'done' || (st === 'open' && still()) ? 1 : 0); } else doorPic(id, ppt); } catch (e) {} });
    return jobs; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13hn) { Rf.__r13hn = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { if (Pp && Pp.F && Pp.F.biome === 'r13hall' && LIVE) b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ } }
  hookRift();
  function release() { daisFree(); cityFree(); for (const k in DP3) { const p = DP3[k]; if (p && p.cv) p.cv.width = p.cv.height = 1; if (p && p.lay) p.lay.under.width = p.lay.under.height = 1; delete DP3[k]; } for (const k in DA) delete DA[k]; CITY.R = null; for (const k in DOORPIC) { const p = DOORPIC[k]; if (p && p.cv) p.cv.width = p.cv.height = 1; delete DOORPIC[k]; } if (DIE.cv) DIE.cv.width = DIE.cv.height = 1; DIE.cv = null; DIE.key = '';
    for (const n of ['cloud', 'cloudFar']) { if (SKY[n]) SKY[n].width = SKY[n].height = 1; SKY[n] = null; } SKY.key = ''; if (SBUF) { SBUF.width = SBUF.height = 1; SBUF = null; } freeMeshes(); LIVE = null; }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__r13hnRel) { const c0 = GD.create; GD.__r13hnRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { if (LIVE) release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  /* (tests) the die's faces as built: each face's outward normal and its pips; which face looks at the viewer for an orientation */
  const test = { faces: () => FACES.map(f => ({ n: f.n.slice(), v: f.v, pips: PIPS[f.v].length })),
    topFace(M) { const V = dieView(M), view = DIE_V; let best = null, bd = -2; for (const f of FACES) { const n = [V[0][0] * f.n[0] + V[1][0] * f.n[1] + V[2][0] * f.n[2], V[0][1] * f.n[0] + V[1][1] * f.n[1] + V[2][1] * f.n[2], V[0][2] * f.n[0] + V[1][2] * f.n[1] + V[2][2] * f.n[2]]; const dd = n[0] * view[0] + n[1] * view[1] + n[2] * view[2]; if (dd > bd) { bd = dd; best = f.v; } } return best; },
    get die() { return DIE.cv; }, get dais() { return DAIS; }, glBase, cityPrep, back,
    door3: { pic: (id, px, state, u, o) => door3Pic(id, px, state, u, o), draw: (c, X, Y, T, id, state, t, o) => drawDoor3(c, X, Y, T, id, state, t, o), model: id => door3Model(id), anim: () => JSON.parse(JSON.stringify(DA)), has: () => has3() },
    render: { door: (id, px) => doorPic(id, px), die: (M, px) => diePic(M, px, 1), tower: (v, s) => glTower(v, s, 1), dais: ppt => (daisPrep(ppt, true), DAIS) } };
  return { attach, preload, release, install, test, get live() { return LIVE; }, get stats() { return Object.assign({ live: !!LIVE, gl: glBase(), city: CITY.done, cityKey: CITY.key, daisDone: DAIS.done, mb: +((STATS.px + STATS.daisPx) * 4 / 1048576).toFixed(2) }, STATS); } };
})();
if (typeof window !== 'undefined') window.R13_HALL = R13_HALL;
