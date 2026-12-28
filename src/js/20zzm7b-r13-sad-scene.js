/* ---------- (R13 Sadness scene) R13_SAD_SCENE: The Rain That Remembers, its drowned town, its lake and its clock, painted once ----------
   The brief (docs/RIFT13-BRIEF.md section 7) and the user's concept art for Sadness: a hill town standing in Mirror Lake, its roofs just
   above the waterline, wrapped round one clock tower; layered indigo, blue-grey stone, silver rain, small amber windows. In the
   reflection the town is whole and every window is lit. The last pier, a half-submerged staircase, a little red boat tied to a chimney
   within sight of the clock face; from the lakebed the red boat drifts across a sky of stars; one large golden eye in each window the
   pet has passed.
   What is here (all of it painted ONCE into cached pictures; a frame only lays them down and adds a few cheap glows and the rain):
     MIRROR LAKE (GAP_EXT.r13lake, the backdrop seen through every gap, in place of the stage's flat 'r13mirror'): indigo water at
       three depths (the sky's violet clouds reflected far below, the drowned town's lit reflection smeared in the deep, silver ripple
       lines near the top), the flooded houses (their roofs, chimneys and dormers above the water, each with its whole, lit
       reflection under it), silver rain rings opening on the water, the lamps' amber streaks, the clock tower's lit reflection
       beyond its terraces, the red boat on its rope from a chimney, the half-submerged staircase at the pier. Seen from the lake's
       underside (the camera rolled toward a half turn) it crossfades to the lake from below: a sky of stars and a violet galaxy,
       light rays, the red boat's hull drifting overhead on its rope and the tower hanging upside down far off.
     THE FOLDED TOWN under the lake's skin (20zzm7c R13_SAD_CITY, drawn in this backdrop's buffer when it is ready): the whole, lit town
       hanging upside down, more of it climbing the walls, the drowned half far below, in layers anchored to the world; this file lends it
       its models' kit and bake (kit), its sky pictures, its loading-screen steps and its release.
     THE CLOCK TOWER (the centrepiece): a stone plinth filling its round base, a square shaft with arched lit windows and a door, the
       clock stage with its glowing face (the hands stopped at eight minutes to eleven), the open belfry with its bell lit from
       inside, a slate spire with pinnacles, a dormer and a gilt finial. The plinth is laid under everything; the tower stands in the
       depth order (a rift object) and thins to a ghost while the pet is behind it; the face breathes a soft light.
     THE LAMPS: iron lamp posts along the walks (rift objects in the depth order), each with a warm glow, a pool of light baked into
       the floor under it and, where it stands over the water, an amber streak in the lake.
     THE RAIN: silver streaks in screen space (one path a frame; rising instead of falling on the lake's underside), rings on the
       paving near the pet. lowFx: fewer; reduced motion: none.
     THE FLOORS (BIOMES.r13sad.floorFn / cliffTint): wet blue-grey setts (twelve tiles painted once a zoom; puddles holding the sky and
       a window's glint), coping stones along every drop, the lamps' light; quay walls of wet ashlar with an algae band under the rims.
   The models (the tower, three houses, a chimney, the boat, the staircase, the lamp) are GLM meshes (materials SS-SAD-SCENE-MAT
   1900..1919, 20k5uz) rendered once a zoom into pictures; their reflections are the same meshes mirrored in the water's plane
   (every window lit), softened once; without WebGL, on a software rasteriser (unless window.__R13_GL = 1, tests), with
   __R13_GL = 0 or after three failures, each is a plain 2D painting. lowFx: fewer sky layers and rings, coarser meshes; lowFx or
   reduced motion: nothing drifts or bobs. window.__R13_SCENE = 0: the stage exactly as before. Pictures and meshes are let go when
   the dungeon closes. API (global R13_SAD_SCENE): attach(X, o) -> the stage's painter { drawGround(c) }, preload(P), release(), stats. */
var R13_SAD_SCENE = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, HAS_W = typeof window !== 'undefined';
  const win = k => { try { return HAS_W ? window[k] : undefined; } catch (e) { return undefined; } };
  const off = () => win('__R13_SCENE') === 0;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const calm = () => lowFx() || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const still = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u, ease = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const hx = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (h, a) => { const q = hx(h); return `rgba(${q[0]},${q[1]},${q[2]},${cl(a, 0, 1).toFixed(3)})`; };
  const hash = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const rnd = s => { let q = (s * 9301 + 49297) % 233280 || 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? cl(Math.hypot(m.a, m.b), 0.5, 4) : 1) * DRAWK.world /* v680 */; };
  const STATS = { pics: 0, gl: 0, flat: 0, bakeMs: 0, sky: 0, skyMs: 0, tiles: 0, frames: 0, houses: 0, lamps: 0, eyes: 0, rings: 0, drawn: 0, released: 0, tower: '', fade: 1 };
  const C = { AMBER: '#FFB648', AMBER_HI: '#FFE2A0', LAMP: '#FFB45A', RAIN: '#C8D8F0', GOLD: '#FFD86A', DIAL: '#FFE6A8', SILVER: '#DCE6FF', LAKE: '#1A2450', VIOLET: '#8A7AD8' };
  let GS = null;   // (a glow sprite: warm light laid with 'lighter')
  function glowS(col) { GS = GS || {}; if (GS[col]) return GS[col]; const s = mkc(64, 64), g = s.getContext('2d'), q = hx(col), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32), cs = `${q[0]},${q[1]},${q[2]}`;
    gr.addColorStop(0, `rgba(${cs},1)`); gr.addColorStop(0.25, `rgba(${cs},.55)`); gr.addColorStop(0.6, `rgba(${cs},.14)`); gr.addColorStop(1, `rgba(${cs},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (GS[col] = s); }
  const glow = (c, x, y, r, col, a, sy) => { if (!(a > 0.01) || !(r > 0.5)) return; c.globalAlpha = Math.min(1, a); const ry = r * (sy || 1); c.drawImage(glowS(col), x - r, y - ry, r * 2, ry * 2); };

  /* ======================= the GPU: GLM meshes rendered once into pictures ======================= */
  const GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195], WL = -0.9;   // (WL: the lake's surface under the floors' plane, in model units)
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const M3 = (x, y, z) => ({ x, y, z }), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  const I3 = () => M3([1, 0, 0], [0, 1, 0], [0, 0, 1]), MIR = () => M3([1, 0, 0], [0, 1, 0], [0, 0, -1]);
  /* the light (world: x east, y south toward the viewer, z up): a rainy night's cool silver-blue key from the upper left, the windows'
     warm amber bounce from below and behind as the rim */
  const LT = { lk: vnrm([-0.5, 0.45, 0.74]), ls: vnrm([-0.3, 0.35, 0.88]), lr: vnrm([0.45, -0.75, -0.25]), key: [1.0, 1.1, 1.42], rim: [1.25, 0.74, 0.36] };
  const OUTC = [0.03, 0.035, 0.08], UPW = [0, 0, 1], GLCAP = 1600;
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__R13_GL') !== 1) return false; } catch (e) { return false; } return true; }
  const STONE = 1900, STONE_R = 1900.1, TRIM = 1900.2, PAVE = 1900.3, MOSS = 1900.4, SLATE = 1901, BRICK = 1901.1, COPPER = 1901.2, TIMBER = 1901.3, PLANK = 1901.4,
    IRON = 1902, BRASS = 1902.1, HULL = 1902.2, PAINT = 1902.3, ROPE = 1902.4, DIAL = 1903, WINL = 1903.1, WIND = 1903.2, LAMPG = 1903.3, BELFRY = 1903.4;
  const upLathe = (B, prof, m, o) => { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe(prof, m, o); B.pop(); return B; };
  /* a slab (a box in a frame: x along ux, y along uy, z their cross) */
  const slab = (B, c, ux, uy, h, b, m) => { const uz = vnrm(vcross(ux, uy)); B.push(ux, uy, uz, c); B.box([0, 0, 0], h, b, m); B.pop(); return B; };
  /* a window on a face looking toward +y (its centre c): the pane, a stone frame, a cross of mullions, a sill; an arch over it when ar */
  function winY(B, c, hw, hh, m, ar) { const [x, y, z] = c;
    B.box([x, y, z], [hw, 0.025, hh], 0.004, m);
    for (const s of [-1, 1]) B.box([x + s * (hw + 0.045), y + 0.02, z], [0.045, 0.045, hh + 0.04], 0.012, TRIM);
    B.box([x, y + 0.03, z - hh - 0.05], [hw + 0.1, 0.06, 0.04], 0.012, TRIM);
    if (ar) { B.ell([x, y, z + hh], [hw, 0.025, hw * 0.9], m, { seg: 12, rings: 4, th0: 0, th1: PI / 2 + 0.01, ph0: 0, ph1: PI, mf: () => m }); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [x, y + 0.03, z + hh]); B.tor([0, 0, 0], hw + 0.045, 0.045, TRIM, { seg: 12, rseg: 4, ph0: 0, ph1: PI }); B.pop(); }
    else B.box([x, y + 0.02, z + hh + 0.05], [hw + 0.08, 0.05, 0.05], 0.012, TRIM);
    B.box([x, y + 0.04, z], [0.014, 0.014, hh], 0, TRIM); B.box([x, y + 0.04, z + hh * 0.15], [hw, 0.014, 0.014], 0, TRIM); }
  /* a gabled roof (ridge along x) over walls w x d whose top is at h: the gables, two slate slopes, a ridge cap */
  function roofX(B, w, d, h, rh, oh, gable) {
    B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0, 0, 0]); B.prism([[-d / 2, h - 0.01], [d / 2, h - 0.01], [0, h + rh - 0.03]], -w / 2, w / 2, gable || STONE); B.pop();
    const a = d / 2, b = rh, sl = Math.hypot(a, b), Lr = sl * (a + oh) / a, us = vnrm([0, a, -b]), un = vnrm([0, -a, -b]), ridge = [0, 0, h + rh];
    slab(B, vadd(vadd(ridge, vmul(us, Lr / 2)), vmul(vnrm([0, b, a]), 0.04)), [1, 0, 0], us, [w / 2 + oh, Lr / 2, 0.04], 0.015, SLATE);
    slab(B, vadd(vadd(ridge, vmul(un, Lr / 2)), vmul(vnrm([0, -b, a]), 0.04)), [-1, 0, 0], un, [w / 2 + oh, Lr / 2, 0.04], 0.015, SLATE);
    B.tube([-w / 2 - oh - 0.02, 0, h + rh + 0.05], [w / 2 + oh + 0.02, 0, h + rh + 0.05], 0.05, 0.05, TRIM, { seg: 6 });
    for (const s of [-1, 1]) B.box([s * (w / 2 + 0.02), 0, h - 0.04], [0.06, d / 2 + oh * 0.6, 0.05], 0.01, TRIM); }
  /* a chimney stack from z0 to z1 (its foot at c): brick, a stone cap, its pots */
  function chimney(B, c, z0, z1, n, hw, hd) { hw = hw || 0.2; hd = hd || 0.17; B.box([c[0], c[1], (z0 + z1) / 2], [hw, hd, (z1 - z0) / 2], 0.015, BRICK); B.box([c[0], c[1], z1 + 0.04], [hw + 0.05, hd + 0.05, 0.05], 0.012, TRIM);
    for (let i = 0; i < n; i++) { const px = c[0] + (n > 1 ? (i - (n - 1) / 2) * hw * 0.95 : 0); B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [px, c[1], z1 + 0.08]); upLathe(B, [[0, 0.075], [0.14, 0.06], [0.2, 0.068], [0.24, 0.078], [0.25, 0.06]], BRICK, { seg: 10 }); B.pop(); } }

  /* ---- the flooded houses (their waterline at z 0): stone walls running down to the old street, two floors of windows, a slate roof,
     chimneys, dormers; three kinds (long, gable-fronted, wide) ---- */
  const WD = -2.6;   // (the old street, under the water)
  const HV = [
    { w: 2.5, d: 1.7, hw: 0.34, rh: 0.95, oh: 0.14, ry: 0, chim: [[-0.85, -0.05, 2], [0.95, 0.05, 1]], dorm: [[0.05, 1]], win: [-0.8, 0.05, 0.85], head: 0.06 },
    { w: 1.7, d: 2.2, hw: 0.6, rh: 1.15, oh: 0.12, ry: 1, chim: [[0.42, -0.55, 2]], dorm: [], win: [-0.42, 0.42], gwin: 1, head: -0.08 },
    { w: 3.1, d: 1.6, hw: 0.24, rh: 0.86, oh: 0.14, ry: 0, chim: [[-1.2, 0, 1], [0.12, -0.08, 3], [1.28, 0, 2]], dorm: [[-0.62, 1], [0.72, 0]], win: [-1.15, -0.4, 0.4, 1.15], head: 0.1 },
  ];
  function houseMesh(q, v) { const P = HV[v], B = GLM.builder(q), { w, d, hw, rh, oh } = P;
    B.box([0, 0, (WD + hw) / 2], [w / 2, d / 2, (hw - WD) / 2], 0.02, STONE);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.box([sx * w / 2, sy * d / 2, (WD + hw) / 2], [0.075, 0.075, (hw - WD) / 2 + 0.01], 0.02, TRIM);
    B.box([0, 0, -1.25], [w / 2 + 0.04, d / 2 + 0.04, 0.05], 0.015, TRIM); B.box([0, 0, WD + 0.12], [w / 2 + 0.05, d / 2 + 0.05, 0.12], 0.02, TRIM);
    // two floors of windows on the front (the upper one's tops just above the water), the door on the old street
    P.win.forEach((wx, i) => { winY(B, [wx, d / 2 + 0.01, -0.42], 0.17, 0.3, hash(v, i, 3) < 0.55 ? WINL : WIND, false); winY(B, [wx, d / 2 + 0.01, -1.85], 0.17, 0.32, hash(v, i, 5) < 0.6 ? WINL : WIND, i % 2 === 1); });
    { const dx = P.win.length > 2 ? (P.win[0] + P.win[1]) / 2 : 0; B.box([dx, d / 2 + 0.012, WD + 0.5], [0.2, 0.02, 0.42], 0.005, TIMBER); B.ell([dx, d / 2 + 0.012, WD + 0.92], [0.2, 0.02, 0.18], TIMBER, { seg: 10, rings: 3, th0: 0, th1: PI / 2, ph0: 0, ph1: PI }); }
    // the roof
    if (P.ry) { B.push([0, 1, 0], [-1, 0, 0], [0, 0, 1], [0, 0, 0]); roofX(B, d, w, hw, rh, oh); B.pop(); }
    else roofX(B, w, d, hw, rh, oh);
    // a window in the front gable (the gable-fronted kind), dormers on the front slope
    if (P.gwin) { winY(B, [0, d / 2 + 0.012, hw + rh * 0.36], 0.15, 0.2, WINL, true); B.box([0, d / 2 + 0.02, hw + 0.02], [w / 2 + 0.06, 0.05, 0.045], 0.01, TRIM); }
    for (const [dx, lit] of P.dorm) { const yc = d / 4 + 0.04, zb = hw + rh * 0.42, zf = hw + rh * (1 - (yc + 0.22) / (d / 2)) - 0.05;
      B.box([dx, yc, (zf + zb + 0.38) / 2], [0.24, 0.22, (zb + 0.38 - zf) / 2], 0.015, STONE); winY(B, [dx, yc + 0.225, zb + 0.15], 0.12, 0.13, lit ? WINL : WIND, false);
      B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [dx, 0, 0]); B.prism([[-0.31, zb + 0.36], [0.31, zb + 0.36], [0, zb + 0.6]], -yc - 0.27, -yc + 0.15, SLATE); B.pop(); }
    for (const [cx, cy, n] of P.chim) chimney(B, P.ry ? [cx, cy] : [cx, cy], hw + rh * 0.35, hw + rh + 0.42, n);
    return { body: B.done() }; }
  /* ---- the chimney the boat is tied to (its waterline at z 0): a broad brick stack with two pots and a coil of rope ---- */
  function chimMesh(q) { const B = GLM.builder(q);
    B.box([0, 0, -0.6], [0.36, 0.28, 1.6], 0.02, BRICK); B.box([0, 0, 1.0], [0.4, 0.32, 0.05], 0.015, TRIM); B.box([0, 0, 0.62], [0.38, 0.3, 0.035], 0.01, TRIM);
    for (const s of [-1, 1]) { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [s * 0.17, 0, 1.05]); upLathe(B, [[0, 0.11], [0.26, 0.09], [0.34, 0.1], [0.38, 0.115], [0.4, 0.09]], BRICK, { seg: 12 }); B.pop(); }
    B.tor([0, 0, 0.3], 0.41, 0.035, ROPE, { seg: 20, rseg: 5 }); B.tor([0, 0, 0.37], 0.41, 0.035, ROPE, { seg: 20, rseg: 5 }); B.sph([0.3, 0.33, 0.33], 0.07, ROPE, 8);
    return { body: B.done() }; }
  /* ---- a chimney stack on a roof the pet walks over (its foot at the origin): brick, a stone cap, three pots ---- */
  function stackMesh(q) { const B = GLM.builder(q); chimney(B, [0, 0], 0, 1.05, 3, 0.34, 0.22); B.box([0, 0, 0.06], [0.4, 0.28, 0.06], 0.02, TRIM); return { body: B.done() }; }
  /* ---- the little red boat (its waterline at z 0, its bow toward +x): a planked hull painted red, a cream gunwale, two thwarts,
     the oars shipped inside, a ring at the bow for the rope ---- */
  const BL = 2.3, HBW = 0.62;
  function boatMesh(q) { const B = GLM.builder(q), nu = Math.round(22 * q), nv = Math.round(10 * q);
    const half = u => Math.pow(Math.max(0, Math.sin(PI * cl(0.04 + 0.92 * u, 0, 1))), 0.55) * (u < 0.12 ? 0.75 + 2.1 * u : 1);   // (a blunt transom at the stern)
    const sheer = u => 0.26 + 0.22 * Math.pow(Math.abs(u - 0.45) / 0.55, 2.2), keel = u => -0.24 * Math.pow(Math.sin(PI * cl(u, 0, 1)), 0.4);
    const hull = (k, m) => B.surf((u, v) => { const th = PI * v, x = (u - 0.5) * BL, hw = HBW * half(u) * k, top = sheer(u) * (k < 1 ? 0.97 : 1), bot = keel(u) * k + (1 - k) * 0.02;
      return [x, Math.cos(th) * hw, lerp(top, bot, Math.pow(Math.sin(th), 0.8))]; }, nu, nv, () => m);
    hull(1, HULL); B.surf((u, v) => { const th = PI * v, x = (u - 0.5) * BL * 0.98, hw = HBW * half(u) * 0.9, top = sheer(u) * 0.97, bot = keel(u) * 0.9 + 0.02; return [x, Math.cos(th) * hw, lerp(top, bot, Math.pow(Math.sin(th), 0.8))]; }, nu, nv, (u, v) => (v < 0.3 || v > 0.7 ? HULL : PLANK));
    // the gunwale (a cream rail along both sheers), the stem, the transom
    for (const s of [-1, 1]) { let p0 = null; for (let i = 0; i <= nu; i++) { const u = i / nu, p = [(u - 0.5) * BL, s * HBW * half(u), sheer(u) + 0.02]; if (p0) B.tube(p0, p, 0.035, 0.035, PAINT, { seg: 5, cap0: false, cap1: i === nu ? 'round' : false }); p0 = p; } }
    B.tube([BL * 0.47, 0, sheer(0.97)], [BL * 0.5, 0, -0.05], 0.045, 0.04, PAINT, { seg: 6 });
    B.box([-BL * 0.455, 0, 0.18], [0.035, HBW * 0.6, 0.14], 0.01, PAINT);
    for (const u of [0.32, 0.62]) B.box([(u - 0.5) * BL, 0, 0.16], [0.09, HBW * half(u) * 0.88, 0.025], 0.008, PLANK);
    for (const s of [-1, 1]) { B.tube([-BL * 0.3, s * 0.14, 0.2], [BL * 0.34, s * 0.06, 0.22], 0.022, 0.022, PLANK, { seg: 5 }); slab(B, [BL * 0.4, s * 0.06, 0.22], [1, 0, 0], [0, 1, 0], [0.18, 0.07, 0.012], 0.006, PLANK); }
    B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [BL * 0.49, 0, sheer(0.98) - 0.02]); B.tor([0, 0, 0], 0.06, 0.014, IRON, { seg: 10, rseg: 4 }); B.pop();
    B.tor([-BL * 0.15, 0.1, 0.1], 0.12, 0.03, ROPE, { seg: 14, rseg: 4 });
    return { body: B.done() }; }
  /* ---- the half-submerged staircase (its top at the pier's edge, the origin, descending toward +y): broad stone steps going down
     into the lake, a parapet each side, an iron ring in the wall ---- */
  const SN = 8, SR = 0.42, SH = 0.28, SWID = 1.25;
  function stairsMesh(q) { const B = GLM.builder(q);
    for (let i = 0; i < SN; i++) { const y = i * SR + SR / 2, z = -i * SH; B.box([0, y, z - 0.5], [SWID, SR / 2 + 0.01, 0.5], 0.03, i < 2 ? TRIM : MOSS); B.box([0, y + SR / 2 - 0.02, z - 0.02], [SWID, 0.03, 0.025], 0.01, TRIM); }
    for (const s of [-1, 1]) { const L = SN * SR, Z = SN * SH, d = vnrm([0, L, -Z]);
      slab(B, [s * (SWID + 0.14), L / 2, -Z / 2 - 0.08], [0, d[1], d[2]], [s, 0, 0], [Math.hypot(L, Z) / 2 + 0.1, 0.14, 0.34], 0.03, STONE);
      slab(B, [s * (SWID + 0.14), L / 2, -Z / 2 + 0.28], [0, d[1], d[2]], [s, 0, 0], [Math.hypot(L, Z) / 2 + 0.12, 0.17, 0.05], 0.02, TRIM);
      B.box([s * (SWID + 0.16), -0.15, 0.25], [0.24, 0.24, 0.3], 0.03, TRIM); B.sph([s * (SWID + 0.16), -0.15, 0.62], 0.16, TRIM, 10); }
    B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [-SWID + 0.02, SR * 3, -0.35]); B.tor([0, 0, 0], 0.1, 0.022, IRON, { seg: 12, rseg: 4 }); B.pop();
    return { body: B.done() }; }
  /* ---- the lamp post (its foot at the origin): a stone foot, a fluted iron column, a scroll bracket, a four-sided lantern ---- */
  const LH = 2.05;
  function lampMesh(q) { const B = GLM.builder(q);
    B.box([0, 0, 0.1], [0.17, 0.17, 0.1], 0.025, TRIM);
    upLathe(B, [[0.18, 0.1], [0.26, 0.11], [0.32, 0.075], [0.4, 0.055], [LH - 0.38, 0.042], [LH - 0.34, 0.07], [LH - 0.3, 0.05]], IRON, { seg: 10 });
    B.box([0, 0, LH - 0.29], [0.13, 0.13, 0.015], 0.005, IRON);
    upLathe(B, [[LH - 0.28, 0.0], [LH - 0.28, 0.09], [LH - 0.26, 0.1]], IRON, { seg: 4 });
    B.push([Math.SQRT1_2, Math.SQRT1_2, 0], [-Math.SQRT1_2, Math.SQRT1_2, 0], [0, 0, 1], [0, 0, 0]); upLathe(B, [[LH - 0.26, 0.11], [LH - 0.02, 0.15]], LAMPG, { seg: 4 }); upLathe(B, [[LH - 0.03, 0.17], [LH + 0.02, 0.2], [LH + 0.16, 0.07], [LH + 0.18, 0.0]], IRON, { seg: 4 }); B.pop();
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; B.tube([Math.cos(a) * 0.13, Math.sin(a) * 0.13, LH - 0.27], [Math.cos(a) * 0.17, Math.sin(a) * 0.17, LH - 0.03], 0.011, 0.011, IRON, { seg: 4 }); }
    B.sph([0, 0, LH + 0.22], 0.04, BRASS, 6);
    for (const s of [-1, 1]) { B.tube([0, 0, LH - 0.55], [s * 0.24, 0, LH - 0.45], 0.016, 0.012, IRON, { seg: 4 }); B.push([0, 1, 0], [s, 0, 0], [0, 0, 1], [s * 0.26, 0, LH - 0.52]); B.tor([0, 0, 0], 0.06, 0.012, IRON, { seg: 10, rseg: 3, ph0: 0, ph1: PI * 1.5 }); B.pop(); }
    return { body: B.done() }; }

  /* ---- the clock tower (its centre at the origin, on the terraces' plane): the plinth (round on the screen: it fills its base of
     wall tiles), the square shaft, the clock stage and its face, the open belfry, the slate spire ---- */
  const PR = 5.45, PR2 = 4.35, PR3 = 3.45, PH = 0.8, PH2 = 1.45, Z0 = 2.0, SW = 2.5, Z1 = 8.6, Z2 = 11.8, Z3 = 14.6, ZT = 19.6, DZ = 10.2, DR = 1.22, DY = SW + 0.25;
  const HOUR = (10 + 52 / 60) / 12, MIN = 52 / 60;   // (stopped: eight minutes to eleven)
  function towerMesh(q) { const out = {};
    /* the plinth: three tiers of wet ashlar (the lowest fills the base of wall tiles), coping, an iron rail, small lit windows */ { const B = GLM.builder(q), sg = Math.round(64 * q);
      B.push([1, 0, 0], [0, 1 / GY, 0], [0, 0, 1], [0, 0, 0]);
      const tier = (r, z0, z1, top) => upLathe(B, [[z0, r + 0.04], [z1 - 0.14, r], [z1 - 0.14, r, TRIM], [z1 - 0.14, r + 0.1, TRIM], [z1 - 0.02, r + 0.1, TRIM], [z1, r - 0.04, TRIM], [z1, r - 0.24, TRIM], [z1, r - 0.24, PAVE], [z1, top, PAVE]], STONE_R, { seg: sg });
      tier(PR, -0.05, PH, PR2 - 0.2); tier(PR2, PH - 0.05, PH2, PR3 - 0.2); tier(PR3, PH2 - 0.05, Z0, 0);
      for (const z of [PH + 0.24, PH + 0.46]) B.tor([0, 0, z], PR - 0.2, 0.025, IRON, { seg: sg, rseg: 4 });
      B.pop();
      for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, c = Math.cos(a), s = Math.sin(a); B.tube([c * (PR - 0.2), s * (PR - 0.2) / GY, PH], [c * (PR - 0.2), s * (PR - 0.2) / GY, PH + 0.47], 0.02, 0.02, IRON, { seg: 4, cap0: false }); }
      const onRing = (r, a, z, w, h, m, thick, bev) => { const c = Math.cos(a), s = Math.sin(a), o2 = vnrm([c, s * GY, 0]), tg = [-o2[1], o2[0], 0]; slab(B, [c * r, s * r / GY, z], tg, [0, 0, 1], [w, h, thick], bev, m); };
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + PI / 16, c = Math.cos(a), s = Math.sin(a), o2 = vnrm([c, s * GY, 0]), tg = [-o2[1], o2[0], 0]; slab(B, [c * (PR + 0.06), s * (PR + 0.06) / GY, (PH - 0.16) / 2], o2, tg, [0.12, 0.16, (PH - 0.16) / 2], 0.02, TRIM); }
      for (let i = 0; i < 7; i++) { const a = PI / 2 + (i - 3) * 0.28; onRing(PR + 0.02, a, 0.36, 0.13, 0.15, i % 3 === 1 ? WIND : WINL, 0.012, 0.004); onRing(PR + 0.05, a, 0.53, 0.17, 0.03, TRIM, 0.04, 0.01); }
      for (let i = 0; i < 9; i++) { const a = PI / 2 + (i - 4) * 0.33; onRing(PR2 + 0.02, a, (PH + PH2) / 2 - 0.05, 0.1, 0.12, i % 4 === 2 ? WIND : WINL, 0.012, 0.004); }
      out.plinth = B.done(); }
    const B = GLM.builder(q);
    // the shaft: walls, corner quoins, a plinth course, string courses
    B.box([0, 0, (Z0 + Z1) / 2], [SW, SW, (Z1 - Z0) / 2], 0.03, STONE);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { for (let k = 0; k < 11; k++) { const z = Z0 + 0.3 + k * 0.6, big = k % 2; B.box([sx * (SW - 0.02 + (big ? 0 : 0.0)), sy * (SW - 0.02), z], [big ? 0.3 : 0.2, big ? 0.2 : 0.3, 0.29], 0.03, TRIM); } }
    B.box([0, 0, Z0 + 0.22], [SW + 0.2, SW + 0.2, 0.22], 0.04, TRIM); B.box([0, 0, 4.85], [SW + 0.1, SW + 0.1, 0.09], 0.02, TRIM);
    // the door (arched, dark oak with iron straps), two lanterns beside it, the steps up to it
    { const y = SW + 0.01; B.box([0, y, Z0 + 0.95], [0.5, 0.03, 0.75], 0.01, TIMBER); B.ell([0, y, Z0 + 1.7], [0.5, 0.03, 0.45], TIMBER, { seg: 14, rings: 4, th0: 0, th1: PI / 2, ph0: 0, ph1: PI });
      for (const z of [Z0 + 0.55, Z0 + 1.25]) B.box([0, y + 0.03, z], [0.48, 0.015, 0.03], 0.005, IRON);
      B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, y + 0.05, Z0 + 1.7]); B.tor([0, 0, 0], 0.6, 0.1, TRIM, { seg: 16, rseg: 5, ph0: 0, ph1: PI }); B.pop();
      for (const s of [-1, 1]) { B.box([s * 0.62, y + 0.05, Z0 + 0.85], [0.1, 0.08, 0.85], 0.02, TRIM); B.tube([s * 0.95, y, Z0 + 1.9], [s * 0.95, y + 0.25, Z0 + 1.9], 0.02, 0.02, IRON, { seg: 4 });
        B.push([Math.SQRT1_2, Math.SQRT1_2, 0], [-Math.SQRT1_2, Math.SQRT1_2, 0], [0, 0, 1], [s * 0.95, y + 0.27, 0]); upLathe(B, [[Z0 + 1.55, 0.09], [Z0 + 1.82, 0.11]], LAMPG, { seg: 4 }); upLathe(B, [[Z0 + 1.81, 0.13], [Z0 + 1.95, 0.05], [Z0 + 1.97, 0]], IRON, { seg: 4 }); B.pop(); }
      }
    // tall arched windows, a round window over the door
    for (const s of [-1, 1]) winY(B, [s * 1.25, SW + 0.01, 3.55], 0.3, 0.72, WINL, true);
    for (const s of [-1, 1]) winY(B, [s * 1.25, SW + 0.01, 6.6], 0.26, 0.6, s < 0 ? WINL : WIND, true);
    { const y = SW + 0.012; B.ell([0, y, 5.75], [0.42, 0.02, 0.42], WINL, { seg: 18, rings: 3, th0: 0, th1: PI / 2 + 0.02, mf: () => WINL }); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, y + 0.02, 5.75]); B.tor([0, 0, 0], 0.46, 0.07, TRIM, { seg: 20, rseg: 5 }); B.pop();
      for (let i = 0; i < 4; i++) { const a = i / 4 * PI; B.box([0, y + 0.03, 5.75], [0.42 * Math.abs(Math.cos(a)) + 0.012, 0.012, 0.42 * Math.abs(Math.sin(a)) + 0.012], 0, TRIM); } }
    // the clock stage: a wider block, its cornices, the face and its hands
    B.box([0, 0, (Z1 + Z2) / 2], [SW + 0.22, SW + 0.22, (Z2 - Z1) / 2], 0.04, STONE);
    B.box([0, 0, Z1 + 0.08], [SW + 0.32, SW + 0.32, 0.12], 0.03, TRIM); B.box([0, 0, Z2 - 0.06], [SW + 0.42, SW + 0.42, 0.14], 0.03, TRIM);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.box([sx * (SW + 0.2), sy * (SW + 0.2), (Z1 + Z2) / 2], [0.16, 0.16, (Z2 - Z1) / 2], 0.03, TRIM);
    { const y = DY + 0.02, dial = (r, m) => B.surf((u, v) => [Math.sin(v * TAU) * r * (0.03 + 0.97 * u), y, DZ + Math.cos(v * TAU) * r * (0.03 + 0.97 * u)], 4, Math.round(56 * Math.max(0.7, q)), () => m, { e: (u, v) => v, a: u => u });
      dial(DR, DIAL);
      B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, y + 0.02, DZ]); B.tor([0, 0, 0], DR + 0.02, 0.07, BRASS, { seg: 40, rseg: 6 }); B.tor([0, 0, 0], DR + 0.2, 0.11, TRIM, { seg: 40, rseg: 6 }); B.pop();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, d2 = [Math.sin(a), 0, Math.cos(a)], p2 = [Math.cos(a), 0, -Math.sin(a)], r = DR * 0.8; slab(B, [d2[0] * r, y + 0.03, DZ + d2[2] * r], d2, p2, [i % 3 ? 0.07 : 0.11, i % 3 ? 0.022 : 0.035, 0.018], 0.005, BRASS); }
      const hand = (f, len, wd, back) => { const a = f * TAU, d2 = [Math.sin(a), 0, Math.cos(a)], p2 = [Math.cos(a), 0, -Math.sin(a)]; slab(B, [d2[0] * (len - back) / 2, y + 0.07 + wd, DZ + d2[2] * (len - back) / 2], d2, p2, [(len + back) / 2, wd, 0.02], 0.008, BRASS);
        slab(B, [d2[0] * len * 0.86, y + 0.07 + wd, DZ + d2[2] * len * 0.86], vnrm(vadd(d2, p2)), vnrm(vsub(p2, d2)), [wd * 1.9, wd * 1.9, 0.02], 0.006, BRASS); };
      hand(HOUR, DR * 0.55, 0.045, 0.15); hand(MIN, DR * 0.82, 0.03, 0.2); B.sph([0, y + 0.13, DZ], 0.08, BRASS, 10); }
    // the belfry: corner piers, an arch on each face, its floor, the bell lit from inside, a balustrade
    { const zb = Z2 + 0.08, zh = Z3 - 0.2, pz = (zb + zh) / 2;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.box([sx * (SW - 0.25), sy * (SW - 0.25), pz], [0.36, 0.36, (zh - zb) / 2], 0.03, STONE);
      B.box([0, 0, zh + 0.12], [SW + 0.05, SW + 0.05, 0.16], 0.03, TRIM);
      for (const [ux, uy, o] of [[[1, 0, 0], [0, 0, 1], [0, SW - 0.2, 0]], [[0, 1, 0], [0, 0, 1], [SW - 0.2, 0, 0]], [[0, 1, 0], [0, 0, 1], [-SW + 0.2, 0, 0]]]) { B.push(ux, uy, vcross(ux, uy), vadd(o, [0, 0, zh - 1.85])); B.tor([0, 0, 0], 1.7, 0.17, STONE, { seg: 18, rseg: 5, ph0: 0, ph1: PI }); B.pop(); }
      B.box([0, -SW + 0.35, pz], [SW - 0.55, 0.06, (zh - zb) / 2], 0.01, BELFRY); for (const s of [-1, 1]) B.box([s * (SW - 0.35), 0, pz], [0.06, SW - 0.55, (zh - zb) / 2], 0.01, BELFRY);
      B.box([0, 0, zh - 0.25], [SW - 0.5, 0.1, 0.1], 0.02, TIMBER);
      B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, -0.1, zh - 0.38]); upLathe(B, [[0.0, 0.0], [-0.05, 0.22], [-0.18, 0.34], [-0.5, 0.4], [-0.9, 0.52], [-1.15, 0.7], [-1.22, 0.74], [-1.24, 0.7]], BRASS, { seg: Math.round(22 * q) }); B.pop();
      for (let i = 0; i <= 8; i++) { const x = -SW + 0.55 + i * (2 * SW - 1.1) / 8; B.tube([x, SW - 0.08, zb], [x, SW - 0.08, zb + 0.5], 0.05, 0.05, TRIM, { seg: 6 }); } B.box([0, SW - 0.08, zb + 0.55], [SW - 0.4, 0.08, 0.05], 0.02, TRIM); }
    // the spire: four slate faces (copper near the top), eaves, four pinnacles, a dormer, the finial
    { const e = SW + 0.5, z0 = Z3, zc = ZT - 1.1, apex = [0, 0, ZT], ring = [[-e, -e], [e, -e], [e, e], [-e, e]], mid = [[-0.55, -0.55], [0.55, -0.55], [0.55, 0.55], [-0.55, 0.55]];
      B.box([0, 0, z0 + 0.05], [e + 0.1, e + 0.1, 0.11], 0.03, TRIM);
      for (let i = 0; i < 4; i++) { const a = ring[i], b = ring[(i + 1) % 4], m0 = mid[i], m1 = mid[(i + 1) % 4];
        B.facet([[a[0], a[1], z0 + 0.12], [b[0], b[1], z0 + 0.12], [m1[0], m1[1], zc], [m0[0], m0[1], zc]], SLATE); B.facet([[m0[0], m0[1], zc], [m1[0], m1[1], zc], apex], COPPER); }
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = sx * (e - 0.05), y = sy * (e - 0.05); B.box([x, y, z0 + 0.45], [0.26, 0.26, 0.35], 0.03, TRIM);
        B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [x, y, 0]); B.push([Math.SQRT1_2, Math.SQRT1_2, 0], [-Math.SQRT1_2, Math.SQRT1_2, 0], [0, 0, 1], [0, 0, 0]); upLathe(B, [[z0 + 0.8, 0.32], [z0 + 0.84, 0.28], [z0 + 2.2, 0.0]], SLATE, { seg: 4 }); B.pop(); B.pop(); B.sph([x, y, z0 + 2.22], 0.06, BRASS, 6); }
      { const zd = z0 + 1.35, yd = e * (1 - (zd - z0) / (ZT - z0)) - 0.05; B.box([0, yd - 0.1, zd], [0.36, 0.34, 0.4], 0.02, STONE); winY(B, [0, yd + 0.25, zd - 0.02], 0.17, 0.24, WINL, true);
        B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); B.prism([[-0.46, zd + 0.38], [0.46, zd + 0.38], [0, zd + 0.78]], -yd - 0.3, -yd + 0.45, SLATE); B.pop(); }
      B.tube([0, 0, ZT - 0.1], [0, 0, ZT + 1.25], 0.045, 0.03, BRASS, { seg: 6 }); B.sph([0, 0, ZT + 0.35], 0.14, BRASS, 10); B.sph([0, 0, ZT + 0.75], 0.08, BRASS, 8);
      slab(B, [0.05, 0, ZT + 1.02], [1, 0, 0], [0, 1, 0], [0.36, 0.06, 0.012], 0.004, BRASS); B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0.42, 0, ZT + 1.02]); B.prism([[-0.12, 0], [0.12, 0], [0, 0.18]], -0.012, 0.012, BRASS); B.pop(); }
    out.body = B.done();
    return out; }

  /* the models: their meshes made on first use; a pose is a list of parts with their light (glow) and an anchor table */
  const MODELS = {};
  function model(name, build) { const G = { name, MESH: null, meshMs: 0, on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('R13_SAD_SCENE ' + name + ': meshes', e); return false; } } return true; } }; MODELS[name] = G; return G; }
  const G_TOWER = model('tower', towerMesh), G_H = [0, 1, 2].map(v => model('house' + v, q => houseMesh(q, v))), G_CHIM = model('chim', chimMesh), G_BOAT = model('boat', boatMesh), G_STAIRS = model('stairs', stairsMesh), G_LAMP = model('lamp', lampMesh), G_STACK = model('stack', stackMesh);
  const winHalo = (P, a) => { const L = []; for (const [dx, lit] of P.dorm) if (lit) L.push([[dx, P.d / 4 + 0.3, P.hw + P.rh * 0.42 + 0.15], 0.5, C.AMBER, a]); if (P.gwin) L.push([[0, P.d / 2 + 0.05, P.hw + P.rh * 0.36], 0.5, C.AMBER, a]); return L; };
  const reflHalo = P => P.win.map(x => [[x, P.d / 2 + 0.05, -0.42], 0.46, C.AMBER, 0.5]).concat(P.win.map(x => [[x, P.d / 2 + 0.05, -1.85], 0.46, C.AMBER, 0.5]), winHalo(P, 0.5));
  const DEF = {
    plinth: { G: G_TOWER, parts: () => [{ part: 'plinth', o: [0, 0, 0], R: I3(), glow: 1, wear: 0.3 }], an: { base: [0, 0, 0] } },
    tower: { G: G_TOWER, parts: () => [{ part: 'body', o: [0, 0, 0], R: I3(), glow: 1, wear: 0.3 }], an: { base: [0, 0, 0], dial: [0, DY + 0.05, DZ], bell: [0, -0.1, Z3 - 1.2], door: [0, SW + 0.3, Z0 + 1.0] },
      halo: () => [[[0, DY + 0.05, DZ], 2.1, C.DIAL, 0.32], [[-1.25, SW + 0.1, 3.6], 0.9, C.AMBER, 0.35], [[1.25, SW + 0.1, 3.6], 0.9, C.AMBER, 0.35], [[0, SW + 0.1, 5.75], 0.7, C.AMBER, 0.3], [[-1.25, SW + 0.1, 6.7], 0.7, C.AMBER, 0.3], [[0, -0.1, Z3 - 1.6], 1.5, C.AMBER, 0.32], [[0, SW * 0.7, Z3 + 1.35], 0.5, C.AMBER, 0.35], [[-0.95, SW + 0.3, Z0 + 1.7], 0.5, C.LAMP, 0.55], [[0.95, SW + 0.3, Z0 + 1.7], 0.5, C.LAMP, 0.55]] },
    towerR: { G: G_TOWER, refl: 1, parts: () => [{ part: 'body', o: [0, 0, 2 * WL], R: MIR(), glow: 1.6, kind: 1, outline: false }, { part: 'plinth', o: [0, 0, 2 * WL], R: MIR(), glow: 1.6, kind: 1, outline: false }], an: { base: [0, 0, 0] },
      halo: () => [[[0, DY + 0.05, DZ], 2.6, C.DIAL, 0.45], [[0, SW, 3.2], 2.0, C.AMBER, 0.3], [[0, SW, 6.0], 1.6, C.AMBER, 0.3]] },
    chim: { G: G_CHIM, clip: 0, parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(0.25) }], an: { wl: [0, 0, 0], rope: [0.3, 0.33, 0.35] } },
    chimR: { G: G_CHIM, refl: 1, parts: () => [{ part: 'body', o: [0, 0, 0], R: mm(MIR(), rotZ(0.25)), kind: 1, outline: false }], an: { wl: [0, 0, 0] } },
    boat: { G: G_BOAT, clip: -0.03, parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(-0.35), wear: 0.5 }], an: { wl: [0, 0, 0], bow: () => mv(rotZ(-0.35), [BL * 0.5, 0, 0.32]) } },
    boatR: { G: G_BOAT, refl: 1, parts: () => [{ part: 'body', o: [0, 0, 0], R: mm(MIR(), rotZ(-0.35)), kind: 1, outline: false }], an: { wl: [0, 0, 0] } },
    boatS: { G: G_BOAT, sun: 1, parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(PI / 2), kind: 1, wear: 0.2 }], an: { wl: [0, 0, 0] } },
    boatU: { G: G_BOAT, parts: () => [{ part: 'body', o: [0, 0, 0], R: mm(rotZ(0.5), rotX(PI)), wear: 0.5 }], an: { wl: [0, 0, 0], bow: () => mv(mm(rotZ(0.5), rotX(PI)), [BL * 0.5, 0, 0.32]) } },
    stairs: { G: G_STAIRS, clip: WL, parts: () => [{ part: 'body', o: [0, 0, 0], R: I3(), wear: 0.6 }], an: { top: [0, 0, 0] } },
    stairsW: { G: G_STAIRS, under: 1, parts: () => [{ part: 'body', o: [0, 0, 0], R: I3(), wear: 0.6, outline: false }], an: { top: [0, 0, 0] } },
    stack: { G: G_STACK, parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(0.18), wear: 0.5 }], an: { foot: [0, 0, 0] } },
    lamp: { G: G_LAMP, parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(0.4), glow: 1 }], an: { foot: [0, 0, 0], light: [0, 0, LH - 0.14] }, halo: () => [[[0, 0, LH - 0.14], 0.45, C.LAMP, 0.6]] },
  };
  HV.forEach((P, v) => { DEF['house' + v] = { G: G_H[v], clip: 0, parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(P.head), glow: 1, wear: 0.4 + v * 0.1 }], an: { wl: [0, 0, 0], eye: () => mv(rotZ(P.head), P.dorm.length ? [P.dorm[0][0], P.d / 4 + 0.27, P.hw + P.rh * 0.42 + 0.15] : [0, P.d / 2 + 0.03, P.hw + P.rh * 0.36]), top: [0, 0, P.hw + P.rh] }, halo: () => winHalo(P, 0.55) };
    DEF['house' + v + 'R'] = { G: G_H[v], refl: 1, parts: () => [{ part: 'body', o: [0, 0, WD], R: mm(MIR(), rotZ(P.head)), glow: 1.6, kind: 1, outline: false }], an: { wl: [0, 0, 0], eye: () => vadd([0, 0, WD], mv(mm(MIR(), rotZ(P.head)), P.dorm.length ? [P.dorm[0][0], P.d / 4 + 0.27, P.hw + P.rh * 0.42 + 0.15] : [0, P.d / 2 + 0.03, P.hw + P.rh * 0.36])) }, halo: () => reflHalo(P) }; });
  /* a reflection softened once: tinted toward the lake, broken into ripples, fading away from its waterline (anchor row ay) */
  function softRefl(cv, ay, s) { const W = cv.width, H = cv.height, out = mkc(W, H), g = out.getContext('2d'), st2 = Math.max(2, Math.round(s * 0.045)), amp = s * 0.055;
    for (let y = 0; y < H; y += st2) { const u = cl((y - ay) / Math.max(1, H - ay), 0, 1), dx = Math.sin(y / Math.max(1, s) * 21 + 1.3) * amp * (0.4 + u) + Math.sin(y / Math.max(1, s) * 7.3) * amp * 0.6; g.drawImage(cv, 0, y, W, st2, dx, y, W, st2); }
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(24,34,90,.52)'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-in'; const gr = g.createLinearGradient(0, ay, 0, H); gr.addColorStop(0, 'rgba(0,0,0,.82)'); gr.addColorStop(0.4, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,.06)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.5)'; for (let y = ay + st2 * 2; y < H; y += st2 * (3 + (y * 7 % 5))) g.fillRect(0, y, W, Math.max(1, st2 * 0.5));
    g.globalCompositeOperation = 'source-over'; return out; }
  /* render a model's pose once into a picture: px per model unit s; returns { cv, s, an: { name: [x, y] px } } */
  function glPic(name, s) { const D = DEF[name], G = D.G; if (!G.on()) return null;
    const list = D.parts(); let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; const P2 = p => [p[0] * s, (p[1] * GY - p[2] * ZK) * s];
    const bnd = {}; for (const it of list) { const M = G.MESH[it.part]; if (!M) continue; let b = bnd[it.part]; if (!b) { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos; for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); } b = bnd[it.part] = [[x0, y0, z0], [x1, y1, z1]]; }
      for (let q = 0; q < 8; q++) { const lc = [q & 1 ? b[1][0] : b[0][0], q & 2 ? b[1][1] : b[0][1], q & 4 ? b[1][2] : b[0][2]], w = vadd(it.o, mv(it.R, lc)); if (D.clip != null && w[2] < D.clip) w[2] = D.clip; const [x, y] = P2(w); bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); } }
    const pad = 4 + s * 0.04; bx0 = Math.floor(bx0 - pad); by0 = Math.floor(by0 - pad); bx1 = Math.ceil(bx1 + pad); by1 = Math.ceil(by1 + pad);
    let W = bx1 - bx0, H = by1 - by0; if (!(W > 2 && H > 2)) return null;
    if (Math.max(W, H) > GLCAP) return glPic(name, s * GLCAP / Math.max(W, H) * 0.98);
    const S = { px: [1, 0, 0], py: [0, GY, -ZK], pd: CW, cl: [2 * s / W, -2 * bx0 / W - 1, -2 * s / H, 1 + 2 * by0 / H], v: CW, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: 2.3,
      outline: D.refl || D.under ? 0 : cl(s * 0.014, 1, 2.6), outlineCol: OUTC, keep: 2 };
    if (D.clip != null) S.clip = [D.clip, 0.0004];
    if (D.key) S.amb = D.key; if (D.rimK) S.rim = D.rimK;   // (20zzm7c: the folded town's dimmer night)
    if (D.sun) { S.amb = [1.75, 1.5, 1.12]; S.rim = [0.8, 0.75, 0.7]; S.lk = vnrm([0.55, 0.45, 0.8]); S.ls = vnrm([0.4, 0.4, 0.9]); }
    const items = []; for (const it of list) { const mesh = G.MESH[it.part]; if (!mesh) continue; const R = it.R;
      items.push({ mesh, R0: new Float32Array(R.x), R1: new Float32Array(R.y), R2: new Float32Array(R.z), T: new Float32Array(it.o), alpha: 1, glow: it.glow || 0, glow2: 0, spill: 0, kind: it.kind || 0, wear: it.wear == null ? 0.37 : it.wear, fx: 0, outline: it.outline }); }
    const cvs = GLM.render(W, H, S, items); if (!cvs) return null;
    let cv = mkc(W, H), g = cv.getContext('2d'); g.drawImage(cvs, 0, 0, W, H, 0, 0, W, H);
    const an = {}; for (const k in D.an) { const p = typeof D.an[k] === 'function' ? D.an[k]() : D.an[k], [x, y] = P2(p); an[k] = [x - bx0, y - by0]; }
    if (D.halo) { g.save(); g.globalCompositeOperation = 'lighter'; const L0 = list[0]; for (const [p, r, col, a] of D.halo()) { const w = vadd(L0.o, mv(L0.R, p)), [x, y] = P2(w); glow(g, x - bx0, y - by0, r * s, col, a); } g.restore(); }
    if (D.refl) { const ay = an.wl ? an.wl[1] : an.base ? an.base[1] : 0, o2 = softRefl(cv, ay, s); cv.width = cv.height = 1; cv = o2; }
    if (D.under) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,34,80,.55)'; g.fillRect(0, 0, W, H); g.restore(); }
    return { cv, s, an, gl: true }; }

  /* ======================= the plain 2D pictures (no WebGL): the same names, units and anchors ======================= */
  function flatPic(w, h, ox, oy, s, fn, an) { const cv = mkc(w * s, h * s), g = cv.getContext('2d'); g.translate(ox * s, oy * s); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round'; try { fn(g); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_SAD_SCENE flat', e); }
    const A = {}; for (const k in an) A[k] = [(ox + an[k][0]) * s, (oy + an[k][1]) * s]; return { cv, s, an: A, gl: false }; }
  const ink = (g, w) => { g.strokeStyle = 'rgba(8,10,24,.85)'; g.lineWidth = w || 0.035; g.stroke(); };
  const vg = (g, y0, y1, a, b) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
  function flatRoof(g, w, rz, hz, oh) { g.beginPath(); g.moveTo(-w / 2 - oh, -hz); g.lineTo(-w / 2 + 0.25, -hz - rz); g.lineTo(w / 2 - 0.25, -hz - rz); g.lineTo(w / 2 + oh, -hz); g.closePath(); g.fillStyle = vg(g, -hz - rz, -hz, '#2E3448', '#1A1E2E'); g.fill(); ink(g);
    g.strokeStyle = 'rgba(150,170,220,.18)'; g.lineWidth = 0.015; for (let i = 1; i < 4; i++) { const y = -hz - rz * i / 4; g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke(); } }
  function flatHouse(v, s, refl) { const P = HV[v], w = P.w, rz = P.rh * ZK, hz = P.hw * ZK, dy = P.d * GY * 0.5;
    if (refl) return flatPic(w + 1, 3.6, w / 2 + 0.5, 0.2, s, g => { const hh = (P.hw - WD) * ZK; g.globalAlpha = 0.5; g.fillStyle = '#28305A'; g.fillRect(-w / 2, 0, w, hh); g.beginPath(); g.moveTo(-w / 2 - 0.1, hh); g.lineTo(0, hh + rz); g.lineTo(w / 2 + 0.1, hh); g.closePath(); g.fill();
      for (const x of P.win) for (const z of [0.45, 1.3]) { g.fillStyle = 'rgba(255,182,72,.55)'; g.fillRect(x - 0.12, z, 0.24, 0.3); } }, { wl: [0, 0], eye: [P.win[0], 0.6] });
    return flatPic(w + 1, rz + hz + 1.2, w / 2 + 0.5, rz + hz + 0.5, s, g => { g.fillStyle = '#3A4256'; g.fillRect(-w / 2, -hz, w, hz + 0.02); flatRoof(g, w, rz, hz, P.oh);
      for (const [cx] of P.chim) { g.fillStyle = '#6A3A2E'; g.fillRect(cx - 0.18, -hz - rz - 0.32, 0.36, 0.5); ink(g, 0.025); }
      for (const [dx, lit] of P.dorm) { g.fillStyle = '#3A4256'; g.fillRect(dx - 0.22, -hz - rz * 0.6, 0.44, 0.3); g.fillStyle = lit ? '#FFB648' : '#182040'; g.fillRect(dx - 0.11, -hz - rz * 0.55, 0.22, 0.2); }
      g.strokeStyle = 'rgba(200,216,240,.5)'; g.lineWidth = 0.03; g.beginPath(); g.moveTo(-w / 2 - 0.1, 0); g.lineTo(w / 2 + 0.1, 0); g.stroke(); }, { wl: [0, 0], eye: [P.dorm.length ? P.dorm[0][0] : 0, -hz - rz * 0.45], top: [0, -hz - rz] }); }
  function flatTower(s, part) { if (part === 'plinth') return flatPic(PR * 2 + 1, PR * 2 + 2, PR + 0.5, PR + 1, s, g => { g.beginPath(); g.ellipse(0, -PH * ZK, PR, PR, 0, 0, TAU); g.fillStyle = '#3E4658'; g.fill(); g.fillStyle = vg(g, 0, PR, '#4A5266', '#2A3040'); g.beginPath(); g.ellipse(0, -PH * ZK, PR, PR, 0, 0, PI); g.lineTo(-PR, 0); g.ellipse(0, 0, PR, PR, 0, PI, 0, true); g.fill(); ink(g, 0.05); }, { base: [0, 0] });
    const zt = ZT * ZK, zc = DZ * ZK; return flatPic(7, zt + 5, 3.5, zt + 2.5, s, g => { const y0 = SW * GY; g.fillStyle = vg(g, -Z3 * ZK, y0, '#5A6478', '#2E3444'); g.fillRect(-SW, -Z3 * ZK, SW * 2, Z3 * ZK + y0); g.beginPath(); g.rect(-SW, -Z3 * ZK, SW * 2, Z3 * ZK + y0); ink(g, 0.05);
      g.beginPath(); g.moveTo(-SW - 0.5, -Z3 * ZK); g.lineTo(0, -zt); g.lineTo(SW + 0.5, -Z3 * ZK); g.closePath(); g.fillStyle = '#20263A'; g.fill(); ink(g, 0.05);
      g.beginPath(); g.arc(0, y0 - zc, DR, 0, TAU); g.fillStyle = '#FFE6A8'; g.fill(); ink(g, 0.06); g.strokeStyle = '#2A2018'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(0, y0 - zc); g.lineTo(Math.sin(HOUR * TAU) * 0.65, y0 - zc - Math.cos(HOUR * TAU) * 0.65); g.moveTo(0, y0 - zc); g.lineTo(Math.sin(MIN * TAU) * 0.95, y0 - zc - Math.cos(MIN * TAU) * 0.95); g.stroke();
      for (const x of [-1.2, 1.2]) { g.fillStyle = '#FFB648'; g.fillRect(x - 0.3, y0 - 3.8 * ZK, 0.6, 1.5 * ZK); } g.fillStyle = '#1A1410'; g.fillRect(-0.5, y0 - 2.4 * ZK, 1, 1.6 * ZK); }, { base: [0, 0], dial: [0, SW * GY - zc], bell: [0, -Z3 * ZK + 1], door: [0, SW * GY - 1.2] }); }
  function flatBoat(s, under) { return flatPic(3, 1.6, 1.5, 0.9, s, g => { g.rotate(under ? 0.5 : -0.35); g.beginPath(); g.moveTo(-BL / 2, -0.2); g.quadraticCurveTo(0, 0.5, BL / 2, -0.3); g.quadraticCurveTo(0, -0.05, -BL / 2, -0.2); g.closePath(); g.fillStyle = '#C8323A'; g.fill(); ink(g, 0.04);
      if (!under) { g.fillStyle = '#5A4434'; g.beginPath(); g.ellipse(0, -0.1, BL * 0.42, 0.14, 0, 0, TAU); g.fill(); } g.strokeStyle = '#EAE0C8'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(-BL / 2, -0.2); g.quadraticCurveTo(0, -0.02, BL / 2, -0.3); g.stroke(); }, { wl: [0, 0], bow: [BL / 2 * Math.cos(-0.35), BL / 2 * Math.sin(-0.35) - 0.25] }); }
  function flatChim(s) { return flatPic(1.2, 2, 0.6, 1.6, s, g => { g.fillStyle = vg(g, -1.1, 0, '#7A4434', '#4A2820'); g.fillRect(-0.36, -1.05, 0.72, 1.05); g.beginPath(); g.rect(-0.36, -1.05, 0.72, 1.05); ink(g); g.fillStyle = '#8A8A90'; g.fillRect(-0.42, -1.12, 0.84, 0.1); for (const s2 of [-1, 1]) { g.fillStyle = '#8A4A36'; g.fillRect(s2 * 0.17 - 0.09, -1.38, 0.18, 0.28); } }, { wl: [0, 0], rope: [0.3, -0.25] }); }
  function flatStairs(s) { return flatPic(3.4, 4.6, 1.7, 0.4, s, g => { for (let i = SN - 1; i >= 0; i--) { const y = i * SR * GY, z = i * SH * ZK; g.fillStyle = i > 3 ? 'rgba(60,80,90,.5)' : '#5A6478'; g.fillRect(-SWID, y + z, SWID * 2, SR * GY + 0.05); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-SWID, y + z + SR * GY - 0.04, SWID * 2, 0.04); } g.fillStyle = '#3E4658'; for (const s2 of [-1, 1]) g.fillRect(s2 * SWID + (s2 < 0 ? -0.3 : 0), -0.3, 0.3, 4); }, { top: [0, 0] }); }
  function flatLamp(s) { return flatPic(0.8, LH * ZK + 0.6, 0.4, LH * ZK + 0.35, s, g => { g.strokeStyle = '#14161E'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -LH * ZK + 0.2); g.stroke(); g.fillStyle = '#FFC070'; g.fillRect(-0.1, -LH * ZK - 0.05, 0.2, 0.2); g.beginPath(); g.rect(-0.1, -LH * ZK - 0.05, 0.2, 0.2); ink(g, 0.025); g.fillStyle = '#14161E'; g.beginPath(); g.moveTo(-0.15, -LH * ZK - 0.05); g.lineTo(0, -LH * ZK - 0.2); g.lineTo(0.15, -LH * ZK - 0.05); g.closePath(); g.fill();
      g.globalCompositeOperation = 'lighter'; glow(g, 0, -LH * ZK + 0.05, 0.35, C.LAMP, 0.6); }, { foot: [0, 0], light: [0, -(LH - 0.14) * ZK] }); }
  const FLAT = { plinth: s => flatTower(s, 'plinth'), tower: s => flatTower(s, 'tower'), house0: s => flatHouse(0, s), house1: s => flatHouse(1, s), house2: s => flatHouse(2, s), house0R: s => flatHouse(0, s, 1), house1R: s => flatHouse(1, s, 1), house2R: s => flatHouse(2, s, 1),
    boat: s => flatBoat(s), boatS: s => flatBoat(s), boatU: s => flatBoat(s, 1), chim: flatChim, stack: s => { const q = flatChim(s); q.an.foot = q.an.wl; return q; }, stairs: flatStairs, lamp: flatLamp };

  /* ======================= the picture cache: one per model and zoom (px per tile in 4 px steps) ======================= */
  const PIC = new Map(); const BW = { t: -1e9, n: 0 };
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  function budget() { const t = nowMs(); if (t - BW.t > 16) { BW.t = t; BW.n = 0; } return !playing() || win('__R13_NOBUDGET') === 1 || BW.n < 1; }
  let GLWAIT = 0;
  /* GL not ready yet but likely to be (its program still compiling): wait for it a while rather than paint the 2D picture */
  function glPending() { if (NOGL || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { const S = GLM.stats; if (S.failed || (S.soft && win('__R13_GL') !== 1)) return false; } catch (e) { return false; }
    const t = nowMs(); if (!GLWAIT) GLWAIT = t; return t - GLWAIT < 12000; }
  const WANT = {}, HAVE = {};   // (a picture is kept while the zoom wanders; rebaked once the new size has held for half a second and differs by a fifth)
  function pic(name, px) { let b = Math.max(8, Math.round(px / 4) * 4); const have = HAVE[name];
    if (have && have.b !== b) { const w = WANT[name], t = nowMs(); if (!w || w.b !== b) WANT[name] = { b, t }; if (Math.abs(b / have.b - 1) < 0.2 || t - WANT[name].t < 500) b = have.b; }
    const key = name + '|' + b; let p = PIC.get(key);
    if (p && (p.gl || !DEF[name] || !(nowMs() - p.t > 2000) || !glBase())) return p; if (p === null) return null;
    if (!budget()) { if (p) return p; for (const [k, q] of PIC) if (q && k.startsWith(name + '|')) return q; return null; }
    if (p) p.t = nowMs();
    const gl = DEF[name] && glBase(); if (!gl && !p && DEF[name] && glPending()) return null;
    if (!gl && p) return p;
    BW.n++; const t0 = nowMs(); let q = null;
    try { if (gl) { q = glPic(name, b); if (q) STATS.gl++; } } catch (e) { failed(); q = null; if (typeof console !== 'undefined') console.warn('R13_SAD_SCENE ' + name, e); }
    if (!q && p) return p;
    if (!q && FLAT[name]) { q = FLAT[name](b); STATS.flat++; }
    for (const k of [...PIC.keys()]) if (k.startsWith(name + '|')) { const o = PIC.get(k); if (o && o.cv && o !== q) o.cv.width = o.cv.height = 1; PIC.delete(k); }
    if (q) { q.t = nowMs(); HAVE[name] = { b }; } PIC.set(key, q || null); STATS.pics++; const ms = nowMs() - t0; STATS.bakeMs += ms; (STATS.log = STATS.log || []).length < 40 && STATS.log.push(name + ':' + b + ':' + Math.round(ms) + (q && q.gl ? 'g' : 'f'));
    if (name === 'tower') STATS.tower = q ? (q.gl ? 'gl' : 'flat') : 'none'; return q || null; }
  /* lay a picture down: its anchor at (X, Y), turned by rot, mirrored by fl, the tile T px wide (k: an extra scale) */
  function lay(c, p, an, X, Y, T, rot, fl, alpha, k2) { if (!p) return; const A = p.an[an] || [0, 0], k = T / p.s * (k2 || 1); c.save(); c.translate(X, Y); if (rot) c.rotate(rot); if (fl) c.scale(-1, 1); if (alpha != null) c.globalAlpha = alpha;
    c.drawImage(p.cv, -A[0] * k, -A[1] * k, p.cv.width * k, p.cv.height * k); c.restore(); STATS.drawn++; }
  const anOf = (p, an, T, fl) => { const A = p.an[an] || [0, 0], k = T / p.s; return [A[0] * k * (fl ? -1 : 1), A[1] * k]; };
  const rel = (p, a, b, T, fl) => { const A = anOf(p, a, T, fl), B2 = anOf(p, b, T, fl); return [A[0] - B2[0], A[1] - B2[1]]; };

  /* ======================= MIRROR LAKE: the backdrop seen through the gaps ======================= */
  const SKY = { key: '', lake: null, under: null, cloud: null, town: null, ripple: null, stars: null, galaxy: null, caus: null, ring: null, eye: null };
  function gradPic(stops) { const cv = mkc(4, 512), g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([u, col]) => gr.addColorStop(u, col)); g.fillStyle = gr; g.fillRect(0, 0, 4, 512); return cv; }
  const wrapAt = (S, fn, x, y, r) => { for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy; if (X < -r || Y < -r || X > S + r || Y > S + r) continue; fn(X, Y); } };
  /* the sky's violet clouds as the lake holds them (a wrapping tile; soft, dim) */
  function paintCloud(q) { const S = 1024, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(4711); g.scale(q, q);
    for (let i = 0; i < 9; i++) { const cx = R() * S, cy = R() * S, len = 200 + R() * 300, n = 10 + Math.floor(R() * 10);
      for (let j = 0; j < n; j++) { const u = j / (n - 1) - 0.5, r = (30 + R() * 46) * (0.55 + 0.6 * Math.cos(u * PI)), x = cx + u * len + (R() - 0.5) * 40, y = cy + (R() - 0.5) * 34, a = 0.25 + R() * 0.3;
        wrapAt(S, (X, Y) => { const gr = g.createRadialGradient(X - r * 0.25, Y + r * 0.2, r * 0.05, X, Y, r); gr.addColorStop(0, rgba(R() < 0.5 ? '#6A62B8' : '#7A6AC8', a)); gr.addColorStop(0.55, rgba('#3A3C84', a * 0.6)); gr.addColorStop(1, rgba('#2A2C64', 0)); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); }, x, y, r); } }
    return cv; }
  /* the drowned town's reflection deep in the water: clusters of upside-down houses, every window lit and smeared downward, a
     tower with its clock (a wrapping tile) */
  function paintTown(q) { const S = 768, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(97); g.scale(q, q);
    for (let k = 0; k < 6; k++) { const cx = R() * S, cy = R() * S, n = 5 + Math.floor(R() * 5);
      for (let i = 0; i < n; i++) { const x = cx + (i - n / 2) * (18 + R() * 8), w = 14 + R() * 12, h = 22 + R() * 26, y = cy + (R() - 0.5) * 10;
        wrapAt(S, (X, Y) => { g.fillStyle = 'rgba(14,18,44,.55)'; g.fillRect(X - w / 2, Y, w, h); g.beginPath(); g.moveTo(X - w / 2 - 3, Y + h); g.lineTo(X, Y + h + w * 0.55); g.lineTo(X + w / 2 + 3, Y + h); g.closePath(); g.fill();
          for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < 2; c2++) { if (R() < 0.25) continue; const wx = X - w / 2 + 3 + c2 * (w - 9), wy = Y + 4 + r2 * h / 3.2; g.fillStyle = 'rgba(255,190,90,.55)'; g.fillRect(wx, wy, 3, 4); const gr = g.createLinearGradient(0, wy, 0, wy + 26); gr.addColorStop(0, 'rgba(255,170,70,.22)'); gr.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = gr; g.fillRect(wx - 1, wy + 4, 5, 26); } }, x, y, 120); }
      if (k === 2) wrapAt(S, (X, Y) => { g.fillStyle = 'rgba(14,18,44,.6)'; g.fillRect(X - 12, Y, 24, 90); g.beginPath(); g.moveTo(X - 15, Y + 90); g.lineTo(X, Y + 150); g.lineTo(X + 15, Y + 90); g.closePath(); g.fill(); glow(g, X, Y + 62, 22, C.DIAL, 0.55); g.globalAlpha = 1; g.fillStyle = 'rgba(255,230,168,.7)'; g.beginPath(); g.arc(X, Y + 62, 7, 0, TAU); g.fill(); }, cx, cy - 40, 200); }
    return cv; }
  /* silver ripple lines near the water's skin (a wrapping tile) */
  function paintRipple(q) { const S = 512, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(31); g.scale(q, q); g.lineCap = 'round';
    for (let i = 0; i < 150; i++) { const x = R() * S, y = R() * S, l = 6 + R() * 28, a = 0.06 + R() * 0.16; wrapAt(S, (X, Y) => { g.strokeStyle = `rgba(200,216,240,${a.toFixed(3)})`; g.lineWidth = 0.6 + R() * 0.8; g.beginPath(); g.moveTo(X - l / 2, Y); g.quadraticCurveTo(X, Y + 1.2, X + l / 2, Y); g.stroke(); }, x, y, 40); }
    return cv; }
  /* the sky of stars under the lake: far stars (a wrapping tile), a violet galaxy band, caustic light rings on the skin above */
  function paintStars(q) { const S = 512, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(1717); g.scale(q, q);
    for (let i = 0; i < 300; i++) { const x = R() * S, y = R() * S, b = R(), r = b > 0.95 ? 2.0 : b > 0.75 ? 1.3 : 0.85, col = R() < 0.25 ? '#C8B8FF' : R() < 0.3 ? '#A8D0FF' : '#F2F4FF';
      wrapAt(S, (X, Y) => { g.globalAlpha = 0.45 + b * 0.55; g.fillStyle = col; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill(); if (b > 0.93) { glow(g, X, Y, r * 5, col, 0.35); g.globalAlpha = 0.7; g.strokeStyle = col; g.lineWidth = 0.8; g.beginPath(); g.moveTo(X - 7, Y); g.lineTo(X + 7, Y); g.moveTo(X, Y - 7); g.lineTo(X, Y + 7); g.stroke(); } }, x, y, 10); }
    g.globalAlpha = 1; return cv; }
  function paintGalaxy(q) { const S = 1024, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(2024); g.scale(q, q);
    for (let i = 0; i < 70; i++) { const u = R(), x = u * S, y = S * 0.5 + Math.sin(u * TAU) * S * 0.12 + (R() - 0.5) * 90, r = 40 + R() * 90;
      wrapAt(S, (X, Y) => { const gr = g.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, rgba(R() < 0.5 ? '#9A6AE8' : '#6A7AF0', 0.26 + R() * 0.16)); gr.addColorStop(1, rgba('#2A1A6A', 0)); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); }, x, y, r); }
    for (let i = 0; i < 520; i++) { const u = R(), x = u * S, y = S * 0.5 + Math.sin(u * TAU) * S * 0.12 + (R() + R() - 1) * 70; wrapAt(S, (X, Y) => { g.globalAlpha = 0.3 + R() * 0.6; g.fillStyle = R() < 0.3 ? '#FFD8F0' : '#FFFFFF'; g.fillRect(X, Y, R() < 0.9 ? 1 : 1.8, 1); }, x, y, 3); }
    g.globalAlpha = 1; return cv; }
  function paintCaustic(q) { const S = 512, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(555); g.scale(q, q);
    for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = 14 + R() * 40; for (let k = 0; k < 3; k++) wrapAt(S, (X, Y) => { g.strokeStyle = `rgba(190,210,255,${(0.12 - k * 0.03).toFixed(3)})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(X, Y, r * (1 + k * 0.45), r * (0.55 + k * 0.25), R() * 0.4, 0, TAU); g.stroke(); }, x, y, r * 2); }
    return cv; }
  /* a rain ring on the water (a soft silver ellipse), a golden eye (an almond of light with a slit pupil) */
  function ringS() { if (SKY.ring) return SKY.ring; const cv = mkc(96, 48), g = cv.getContext('2d'); g.strokeStyle = 'rgba(220,232,255,.9)'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(48, 24, 44, 21, 0, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(220,232,255,.35)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(48, 24, 30, 14, 0, 0, TAU); g.stroke(); return (SKY.ring = cv); }
  function eyeS() { if (SKY.eye) return SKY.eye; const cv = mkc(96, 64), g = cv.getContext('2d'); g.translate(48, 32);
    g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(0, -34, 40, 0); g.quadraticCurveTo(0, 34, -40, 0); g.closePath(); const gr = g.createRadialGradient(0, 0, 2, 0, 0, 30); gr.addColorStop(0, '#FFF6C8'); gr.addColorStop(0.35, '#FFD24A'); gr.addColorStop(0.8, '#E08A18'); gr.addColorStop(1, '#6A2A08'); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(80,30,4,.9)'; g.lineWidth = 3; g.stroke(); g.strokeStyle = 'rgba(255,230,150,.35)'; g.lineWidth = 1; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); g.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); g.stroke(); }
    return (SKY.eye = cv); }
  function skyPics(kb) { const q = cl(Math.round(kb * 4) / 4, 0.5, 1.5), key = 'q' + q + (lowFx() ? 'l' : '');
    if (SKY.key === key && SKY.ripple) return SKY; const t0 = nowMs();
    for (const n of ['cloud', 'town', 'ripple', 'stars', 'galaxy', 'caus']) { if (SKY[n]) SKY[n].width = SKY[n].height = 1; SKY[n] = null; }
    SKY.lake = SKY.lake || gradPic([[0, '#0E1230'], [0.35, '#161C48'], [0.7, '#1E2A62'], [0.9, '#2A3470'], [1, '#343C7A']]);
    SKY.under = SKY.under || gradPic([[0, '#060A26'], [0.4, '#0E1644'], [0.8, '#182462'], [1, '#22307A']]);
    SKY.cloud = paintCloud(q * 0.5); SKY.town = lowFx() || city() ? null : paintTown(q); SKY.ripple = paintRipple(q);
    SKY.stars = paintStars(q); SKY.galaxy = lowFx() ? null : paintGalaxy(q * 0.6); SKY.caus = lowFx() ? null : paintCaustic(q); SKY.key = key;
    STATS.sky++; STATS.skyMs += nowMs() - t0; return SKY; }
  function wrapLay(c, cv, S, ox, oy, x0, y0, w, h) { const sx = ((ox % S) + S) % S - S, sy = ((oy % S) + S) % S - S; for (let y = y0 + ((sy - y0) % S + S) % S - S; y < y0 + h; y += S) for (let x = x0 + ((sx - x0) % S + S) % S - S; x < x0 + w; x += S) c.drawImage(cv, x, y, S, S); }
  /* how far the camera has turned toward the lake's underside (0 the lake, 1 the stars) */
  const underK = () => { const L = LIVE; if (!L) return 0; const a = Math.abs(Math.atan2(Math.sin(L.X.g.roll.a), Math.cos(L.X.g.roll.a))); return ease((a - PI * 0.3) / (PI * 0.55)); };
  let SBUF = null;
  /* the folded town (20zzm7c R13_SAD_CITY) when it is there and the scene is on */
  const city = () => (typeof R13_SAD_CITY !== 'undefined' && R13_SAD_CITY && !off() ? R13_SAD_CITY : null);
  function skyBack(c, o) { const W = o.W, H = o.H, t = calm() ? 0 : o.t || 0, k = kOf(c), wx = o.wx || 0, wy = o.wy || 0, u = underK();
    const rolled = (() => { const m = c.getTransform ? c.getTransform() : null; return !!(m && (Math.abs(m.b) > 1e-4 || Math.abs(m.c) > 1e-4)); })();
    const R = rolled ? Math.hypot(W, H) / 2 + 2 : 0, x0 = rolled ? W / 2 - R : 0, y0 = rolled ? H / 2 - R : 0, w = rolled ? R * 2 : W, h = rolled ? R * 2 : H;
    const kb = win('__R13_SKYFULL') === 1 ? k : Math.max(0.5, k * 0.5), bw = Math.ceil(w * kb), bh = Math.ceil(h * kb), P = skyPics(kb);
    if (!SBUF || SBUF.width < bw || SBUF.height < bh || SBUF.width * SBUF.height > bw * bh * 2.2) { if (SBUF) SBUF.width = SBUF.height = 1; SBUF = mkc(bw, bh); }
    const g = SBUF.getContext('2d'); if (!g) return; g.setTransform(kb, 0, 0, kb, -x0 * kb, -y0 * kb); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true;
    const CT = city(); if (CT && CT.draw(g, { x0, y0, w, h, W, H, wx, wy, t, u, kb, T: o.T || 40, base: P })) { /* (the folded town under the lake's skin: 20zzm7c) */ }
    else { if (u < 0.999) {   // the lake: the clouds far below, the drowned town's reflection deep in it, ripples near its skin
      g.drawImage(P.lake, 0, 0, 4, 512, x0, y0, w, h);
      g.globalAlpha = 0.75; wrapLay(g, P.cloud, 1024, -wx * 0.12 - t * 2.4, -wy * 0.12 + t * 0.6, x0, y0, w, h);
      if (P.town) { g.globalAlpha = 0.85; wrapLay(g, P.town, 768, -wx * 0.34, -wy * 0.34 + 120, x0, y0, w, h); }
      g.globalAlpha = 0.9; wrapLay(g, P.ripple, 512, -wx * 0.7 - t * 3, -wy * 0.7 + Math.sin(t * 0.4) * 3, x0, y0, w, h); g.globalAlpha = 1; }
    if (u > 0.001) {   // the lake from below: a sky of stars, a violet galaxy, rings of light on the skin overhead
      g.globalAlpha = u; g.drawImage(P.under, 0, 0, 4, 512, x0, y0, w, h);
      wrapLay(g, P.stars, 512, -wx * 0.1, -wy * 0.1, x0, y0, w, h);
      if (P.galaxy) wrapLay(g, P.galaxy, 1024, -wx * 0.2 - t * 1.2, -wy * 0.2 + 300, x0, y0, w, h);
      if (P.caus) { g.globalAlpha = u * 0.8; wrapLay(g, P.caus, 512, -wx * 0.55 + Math.sin(t * 0.3) * 8, -wy * 0.55 + t * 2, x0, y0, w, h); }
      g.globalAlpha = 1; } }
    // (R13 AU) the aqua aurora (20zzm1a): long pale curtains through the rain over Mirror Lake and the drowned town
    if (typeof R13_AURORA !== 'undefined') { const XM = LIVE && LIVE.X && LIVE.X.M; R13_AURORA.draw(g, { W, H, x0, y0, w, h, wx, wy, T: o.T || 40, t, mx: XM ? XM.MW / 2 : null, my: XM ? XM.MH / 2 : null }, 'sad'); }
    c.save(); c.imageSmoothingEnabled = true; c.drawImage(SBUF, 0, 0, bw, bh, x0, y0, w, h); c.restore(); }

  /* ======================= the town's layout (from the stage's map, once a stage) ======================= */
  let LIVE = null;
  const DIR = [[0, 1], [-1, 0], [0, -1], [1, 0]];   // (a surface's local down for q = 0..3: its angle q * PI/2)
  function layout(X, o) { const M = X.M, G = M.G, MW = M.MW, MH = M.MH, TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
    const gapAt = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || G[y * MW + x] === TG, floorAt = (x, y) => !gapAt(x, y) && G[y * MW + x] !== TS, solidAt = (x, y) => !gapAt(x, y) && G[y * MW + x] === TS;
    const qOf = (x, y) => ((Math.round((o.surfAt(x + 0.5, y + 0.5) || 0) / (PI / 2)) % 4) + 4) % 4;
    const tw = o.tower, pads = o.pads || [], plat = o.plat, L = { houses: [], lamps: [], rimLamps: [], boat: null, chim: null, stairs: null };
    const nearPad = (x, y, r) => pads.some(p => Math.hypot(p.x - x, p.y - y) < r);
    // the floor's distance field (to the nearest floor or solid tile, in tiles; capped), and the nearest floor's surface
    const D = new Float32Array(MW * MH).fill(99), Q = new Int8Array(MW * MH).fill(-1), qu = [];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (!gapAt(x, y)) { D[y * MW + x] = 0; Q[y * MW + x] = solidAt(x, y) ? 0 : qOf(x, y); qu.push(y * MW + x); }
    for (let i = 0; i < qu.length; i++) { const id = qu[i], x = id % MW, y = (id / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X2 = x + dx, Y2 = y + dy; if (X2 < 0 || Y2 < 0 || X2 >= MW || Y2 >= MH) continue; const j = Y2 * MW + X2; if (D[j] <= D[id] + 1) continue; D[j] = D[id] + 1; Q[j] = Q[id]; qu.push(j); } }
    const dist = (x, y) => { const X2 = Math.floor(x), Y2 = Math.floor(y); if (X2 < 0 || Y2 < 0 || X2 >= MW || Y2 >= MH) { const ex = Math.max(0, -X2, X2 - MW + 1), ey = Math.max(0, -Y2, Y2 - MH + 1); const cx = cl(X2, 0, MW - 1), cy = cl(Y2, 0, MH - 1); return D[cy * MW + cx] + Math.max(ex, ey); } return D[Y2 * MW + X2]; };
    const qAt = (x, y) => { const X2 = cl(Math.floor(x), 0, MW - 1), Y2 = cl(Math.floor(y), 0, MH - 1); return Q[Y2 * MW + X2]; };
    // the flooded houses: a jittered grid of streets over the water, each house clear of the floors, only where the lake is the lake (not under the
    // underside's paving nor by the wall)
    const R = rnd(4242); let hi = 0;
    for (let gy = -5; gy < MH + 6; gy += 3.7) for (let gx = -6; gx < MW + 6; gx += 4.3) { const x = gx + (hash(gx * 3 | 0, gy * 3 | 0, 7) - 0.5) * 1.4 + (Math.floor(gy / 3.7) % 2) * 1.9, y = gy + (hash(gx * 3 | 0, gy * 3 | 0, 9) - 0.5) * 0.9, v = Math.floor(hash(gx | 0, gy | 0, 13) * 3), P = HV[v];
      if (R() < 0.2) continue; const hw = P.w / 2 + 0.3, hd = P.d * GY / 2 + 0.3;
      let ok = true; for (const [dx, dy] of [[-hw, -hd - 1.2], [hw, -hd - 1.2], [-hw, hd], [hw, hd], [0, 0], [0, -hd - 1.2], [-hw, 0], [hw, 0]]) if (dist(x + dx, y + dy) < 1.3) { ok = false; break; }
      if (!ok || qAt(x, y) !== 0 || dist(x, y) < 1.8) continue;
      if (tw && Math.hypot(x - tw.x, y - tw.y) < 11.5 && y > tw.y) continue;   // (keep the tower's reflection clear)
      if (o.boatAt && Math.hypot(x - o.boatAt.x, y - o.boatAt.y) < 4) continue;
      L.houses.push({ x, y, v, fl: hash(gx | 0, gy | 0, 21) < 0.5, i: hi++, seen: 0, eye: 0, ph: hash(gx | 0, gy | 0, 23) * TAU }); }
    // the red boat and its chimney: on the water by the boat's mark at the pier, clear of the floor
    if (o.boat) { let best = null; for (let y = Math.floor(o.boat.y) - 8; y <= o.boat.y + 4; y++) for (let x = Math.floor(o.boat.x) - 6; x <= o.boat.x + 8; x++) { const cx = x + 0.5, cy = y + 0.5; if (dist(cx, cy) < 1.6 || dist(cx - 1.2, cy) < 1.2 || dist(cx + 1.2, cy) < 1.2 || dist(cx, cy - 1.1) < 1.2) continue; if (qAt(cx, cy) !== 0) continue;
        const d = Math.hypot(cx - o.boat.x, cy - o.boat.y) + (cy > o.boat.y ? 3 : 0); if (!best || d < best.d) best = { x: cx, y: cy, d }; }
      if (best) { L.boat = { x: best.x, y: best.y }; let bc = null; for (const [dx, dy] of [[-1.9, -1.0], [-2.0, 0.4], [1.9, -1.0], [0, -1.9], [2.0, 0.3]]) { const cx = best.x + dx, cy = best.y + dy; if (dist(cx, cy) >= 1 && qAt(cx, cy) === 0) { bc = { x: cx, y: cy }; break; } } L.chim = bc || { x: best.x - 1.8, y: best.y - 0.6 }; } }
    // the half-submerged staircase: from the pier's south edge, near the start, down into the lake
    if (o.start) { let best = null; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { if (!floorAt(x, y) || G[y * MW + x] === TB || qOf(x, y) !== 0) continue; if (!(gapAt(x - 1, y + 1) && gapAt(x, y + 1) && gapAt(x + 1, y + 1) && gapAt(x, y + 3) && floorAt(x - 1, y) && floorAt(x + 1, y))) continue;
        const d = Math.hypot(x + 0.5 - (o.start.x - 2.5), y + 1 - o.start.y); if (d > 9) continue; if (!best || d < best.d) best = { x: x + 0.5, y: y + 1, d }; }
      if (best) L.stairs = best; }
    // the lamp posts: along the rims (every surface), apart, off the wells, the platform, the stairs and the tower's door
    const rims = []; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { if (!floorAt(x, y) || G[y * MW + x] === TB) continue; const q = qOf(x, y);
      for (let s = 0; s < 4; s++) { const d = DIR[(q + s) % 4]; if (!gapAt(x + d[0], y + d[1])) continue; rims.push({ x, y, q, side: s, d, h: hash(x, y, 11 + s) }); } }
    rims.sort((a, b) => a.h - b.h);
    for (const r of rims) { const ex = r.x + 0.5 + r.d[0] * 0.3, ey = r.y + 0.5 + r.d[1] * 0.3;
      if (nearPad(ex, ey, 2.2) || (plat && Math.hypot(ex - plat.x, ey - plat.y) < 5.5) || (L.stairs && Math.hypot(ex - L.stairs.x, ey - L.stairs.y) < 2.2) || (tw && Math.abs(ex - tw.x) < 1.6 && ey > tw.y && ey < tw.y + 9)) continue;
      if (o.start && Math.hypot(ex - o.start.x, ey - o.start.y) < 1.5) continue;
      if (L.lamps.some(l => Math.hypot(l.x - ex, l.y - ey) < 4.6)) continue;
      L.lamps.push({ x: ex, y: ey, q: r.q, side: r.side, d: r.d, ph: r.h * TAU, water: r.q === 0 && r.side === 0 }); }
    // chimney stacks along the north edges of the roofs the pet crosses
    L.stacks = []; for (const r of ROOFS) for (const [x, y] of [[r[0] + 0.75, r[1] + 0.45], [r[2] + 0.25, r[1] + 0.45], [(r[0] + r[2]) / 2 + 0.5, r[3] + 0.6]]) { const tx = Math.floor(x), ty = Math.floor(y);
      if (!floorAt(tx, ty) || nearPad(x, y, 2.2) || L.lamps.some(l => Math.hypot(l.x - x, l.y - y) < 1.4) || (o.start && Math.hypot(x - o.start.x, y - o.start.y) < 3)) continue; L.stacks.push({ x, y }); }
    STATS.houses = L.houses.length; STATS.lamps = L.lamps.length; STATS.where = { boat: L.boat, chim: L.chim, stairs: L.stairs, stacks: L.stacks.length };
    return L; }

  /* ======================= per frame ======================= */
  const px = (c, T) => T * kOf(c);
  const camOf = X => { const T = X.Tz(); return { x: (X.W() / 2 - X.sx(0)) / T, y: (X.H() / 2 - X.sy(0)) / T }; };
  const wlY = T => -WL * ZK * T;   // (the lake's skin below the floors' plane, in px on the screen)
  /* (the reflections are soft: baked at a fraction of the screen's sharpness) */
  const RK = { towerR: 0.5, house: 0.65 };
  /* what lies on the water (laid in the backdrop, before the floor pictures: their quay walls cover its edge) */
  function backTown(c, o) { const Lv = LIVE; if (!Lv || !Lv.L) return; const X = Lv.X, T = X.Tz(), me = camOf(X), rr = Math.hypot(X.W(), X.H()) / 2 / T + 4, ppt = px(c, T), t = calm() ? 0 : X.g.t, u = underK(), lake = 1 - u, dy = wlY(T);
    const vis = (x, y, m) => Math.abs(x - me.x) < rr + (m || 0) && Math.abs(y - me.y) < rr + (m || 0);
    if (lake > 0.01) { c.save(); c.globalAlpha = lake;
      // the tower's whole, lit reflection beyond its terraces
      const tw = Lv.tower; if (tw && vis(tw.x, tw.y + 12, 14)) { const p = pic('towerR', ppt * RK.towerR); if (p) lay(c, p, 'base', X.sx(tw.x), X.sy(tw.y), T, 0, false, lake * 0.8); }
      // the houses' reflections (the town whole, every window lit), the rings round them, their roofs; a golden eye where the pet has passed
      const hs = []; for (const h of Lv.L.houses) if (vis(h.x, h.y, 3)) hs.push(h);
      for (const h of hs) { const p = pic('house' + h.v + 'R', ppt * RK.house); if (p) lay(c, p, 'wl', X.sx(h.x), X.sy(h.y) + dy, T, 0, h.fl, lake * 0.85); }
      const ring = ringS(); c.globalCompositeOperation = 'source-over';
      for (const h of hs) { const P = HV[h.v], wv = (P.w + 0.5) * T, Xs = X.sx(h.x), Ys = X.sy(h.y) + dy; c.globalAlpha = 0.28 * lake; c.drawImage(ring, Xs - wv / 2, Ys - wv * 0.12, wv, wv * 0.24); }
      c.globalAlpha = lake;
      for (const h of hs) { const p = pic('house' + h.v, ppt); if (p) lay(c, p, 'wl', X.sx(h.x), X.sy(h.y) + dy, T, 0, h.fl, lake); }
      // the rain's rings on the water (a cell's ring opens and fades; only over the lake)
      if (!still()) { const cs = lowFx() ? 3.2 : 2.2, x0 = Math.floor((me.x - rr) / cs), x1 = Math.ceil((me.x + rr) / cs), y0 = Math.floor((me.y - rr) / cs), y1 = Math.ceil((me.y + rr) / cs); let n = 0;
        for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) { const h1 = hash(gx, gy, 41), ph = (X.g.t * (0.55 + h1 * 0.4) + h1 * 7) % 1, cyc = Math.floor(X.g.t * (0.55 + h1 * 0.4) + h1 * 7), x = (gx + hash(gx, gy + cyc * 131, 43)) * cs, y = (gy + hash(gx + cyc * 71, gy, 45)) * cs;
          if (!Lv.gapAt(x, y) || !Lv.gapAt(x, y - 1)) continue; const r = (0.12 + ph * 0.55) * T; c.globalAlpha = 0.55 * (1 - ph) * lake; c.drawImage(ring, X.sx(x) - r, X.sy(y) + dy - r * 0.5, r * 2, r); n++; }
        STATS.rings = n; }
      c.globalAlpha = lake;
      // the lamps' amber streaks in the water under the rims
      c.globalCompositeOperation = 'lighter'; for (const l of Lv.L.lamps) { if (!l.water || !vis(l.x, l.y, 2)) continue; const Xs = X.sx(l.x), Ys = X.sy(l.y) + T * 0.5 + dy; const f = calm() ? 1 : 0.85 + 0.15 * Math.sin(t * 2.3 + l.ph); glow(c, Xs, Ys + T * 0.9, T * 0.55, C.LAMP, 0.32 * f * lake, 2.6); glow(c, Xs, Ys + T * 0.5, T * 0.22, C.AMBER_HI, 0.35 * f * lake, 2.4); }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      // the golden eyes in the windows the pet has passed (and their reflections)
      for (const h of hs) { if (!(h.eye > 0.01)) continue; const p = pic('house' + h.v, ppt), pr = pic('house' + h.v + 'R', ppt * RK.house); if (!p) continue; const Xs = X.sx(h.x), Ys = X.sy(h.y) + dy;
        const E = anOf(p, 'eye', T, h.fl), W2 = anOf(p, 'wl', T, h.fl); eyeAt(c, Xs + E[0] - W2[0], Ys + E[1] - W2[1], T, h, lake * h.eye);
        if (pr && pr.an.eye) { const E2 = anOf(pr, 'eye', T, h.fl), W3 = anOf(pr, 'wl', T, h.fl); eyeAt(c, Xs + E2[0] - W3[0], Ys + E2[1] - W3[1], T * 0.95, h, lake * h.eye * 0.45, true); } }
      // the chimney and the red boat on its rope, both with their reflections, bobbing
      if (Lv.L.boat && vis(Lv.L.boat.x, Lv.L.boat.y, 4)) { const b = Lv.L.boat, ch = Lv.L.chim, bob = calm() ? 0 : Math.sin(t * 0.8) * T * 0.045, rk = calm() ? 0 : Math.sin(t * 0.55) * 0.035;
        const cp = pic('chim', ppt), cr = pic('chimR', ppt * RK.house), bp = pic('boat', ppt), br = pic('boatR', ppt * RK.house), Cx = X.sx(ch.x), Cy = X.sy(ch.y) + dy, Bx = X.sx(b.x), By = X.sy(b.y) + dy + bob;
        if (cr) lay(c, cr, 'wl', Cx, Cy + T * 0.04, T, 0, false, 0.7 * lake); if (br) lay(c, br, 'wl', Bx, By - bob * 2, T, -rk, false, 0.8 * lake);
        c.globalAlpha = 0.4 * lake; c.drawImage(ringS(), Bx - T * 1.5, By - T * 0.3, T * 3, T * 0.6); c.globalAlpha = 1;
        if (cp) lay(c, cp, 'wl', Cx, Cy, T, 0, false, lake); if (bp) lay(c, bp, 'wl', Bx, By, T, rk, false, lake);
        if (cp && bp) { const R0 = rel(cp, 'rope', 'wl', T), B0 = rel(bp, 'bow', 'wl', T), ax = Cx + R0[0], ay = Cy + R0[1], ca = Math.cos(rk), sa = Math.sin(rk), bx2 = Bx + B0[0] * ca - B0[1] * sa, by2 = By + B0[0] * sa + B0[1] * ca;
          c.save(); c.globalAlpha = lake; c.lineCap = 'round'; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx2) / 2, Math.max(ay, by2) + T * 0.35, bx2, by2); c.strokeStyle = 'rgba(30,26,30,.7)'; c.lineWidth = Math.max(1.5, T * 0.07); c.stroke(); c.strokeStyle = '#E4DCC6'; c.lineWidth = Math.max(1, T * 0.035); c.stroke(); c.restore(); } }
      c.restore(); }
    if (u > 0.01) { const W = X.W(), H = X.H(); c.save();
      // from the lakebed: the tower hanging upside down far off, the red boat's hull drifting overhead on its rope
      const tp = pic('tower', ppt); if (tp && vis(1.5, 7, 12)) lay(c, tp, 'base', X.sx(1.5), X.sy(7), T, 0, false, u * 0.42, 0.5);
      const bu = pic('boatU', ppt); if (bu) { const bx = 14 + (calm() ? 0 : Math.sin(X.g.t * 0.05) * 9), by = 1.2 + (calm() ? 0 : Math.sin(X.g.t * 0.031) * 0.5), k2 = 1.5;
        if (vis(bx, by, 4)) { const Xs = X.sx(bx), Ys = X.sy(by); c.globalCompositeOperation = 'lighter'; glow(c, Xs, Ys, T * 3, '#C8323A', 0.16 * u); c.globalCompositeOperation = 'source-over';
          lay(c, bu, 'wl', Xs, Ys, T, calm() ? 0 : Math.sin(X.g.t * 0.3) * 0.05, false, u, k2); const B0 = rel(bu, 'bow', 'wl', T); c.globalAlpha = u * 0.8; c.strokeStyle = '#D8D0BC'; c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); const rx = Xs + B0[0] * k2, ry = Ys + B0[1] * k2, sw2 = calm() ? 0 : Math.sin(X.g.t * 0.9) * T * 0.3; c.moveTo(rx, ry); c.quadraticCurveTo(rx + sw2, ry - T * 1.4, rx + sw2 * 1.6, ry - T * 3.0); c.stroke(); } }
      // light falling through the skin, in soft rays
      if (!lowFx()) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const xr = W * (0.15 + i * 0.25) + Math.sin(X.g.t * 0.2 + i) * W * 0.04 * (calm() ? 0 : 1); c.globalAlpha = 0.05 * u; c.fillStyle = '#9FB8FF'; c.beginPath(); c.moveTo(xr - W * 0.05, -H * 0.2); c.lineTo(xr + W * 0.05, -H * 0.2); c.lineTo(xr + W * 0.12, H * 1.2); c.lineTo(xr - W * 0.12, H * 1.2); c.closePath(); c.fill(); } }
      c.restore(); } }
  /* a golden eye in a window: the almond of light, the slit pupil turned toward the pet, a slow blink */
  function eyeAt(c, x, y, T, h, a, refl) { if (!(a > 0.01)) return; const L = LIVE, pet = L.X.me, s = T * 0.34, bl = calm() ? 1 : Math.max(0.12, Math.min(1, Math.abs(Math.sin(L.X.g.t * 0.37 + h.ph)) * 6)), dx = cl((pet.x - h.x) * 0.05, -0.22, 0.22) * s;
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y, s * 2.2, C.GOLD, 0.45 * a); c.restore();
    c.save(); c.globalAlpha = a; c.translate(x, y); if (refl) c.scale(1, -1); c.drawImage(eyeS(), -s, -s * 0.66 * bl, s * 2, s * 1.33 * bl); c.fillStyle = '#140804'; c.beginPath(); c.ellipse(dx, 0, s * 0.11, s * 0.5 * bl, 0, 0, TAU); c.fill(); c.restore(); STATS.eyes++; }
  /* THE SHEET OF WATER across the market street: through it the day before the flood (a sunlit square, the boatbuilder painting the same
     red hull on its trestles), painted once a zoom; a frame lays it down under a silver skin with a slow glint */
  const SHEET = { at: [21.7, 53.2], ang: Math.atan2(-4, 11), L: 1.5, A: 3.3, key: 0, cv: null };
  function pastPic(T) { const key = Math.max(8, Math.round(T)); if (SHEET.key === key && SHEET.cv) return SHEET.cv; const bp = pic('boatS', T); if (!bp) return null;
    if (SHEET.cv) SHEET.cv.width = SHEET.cv.height = 1; const W = Math.ceil(SHEET.L * key), H = Math.ceil(SHEET.A * key), cv = mkc(W, H), g = cv.getContext('2d'), R = rnd(77);
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#E8C890'); gr.addColorStop(0.6, '#D4A868'); gr.addColorStop(1, '#B88A50'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += key / 3) for (let x = (y / (key / 3)) % 2 ? -key / 6 : 0; x < W; x += key / 3) { g.fillStyle = `rgba(${R() < 0.5 ? '255,240,200' : '120,80,40'},${(0.08 + R() * 0.12).toFixed(3)})`; g.fillRect(x + 1, y + 1, key / 3 - 2, key / 3 - 2); }
    g.fillStyle = 'rgba(90,60,40,.28)'; g.beginPath(); g.ellipse(W * 0.48 + key * 0.18, H * 0.5 + key * 0.2, key * 0.42, key * 1.25, 0, 0, TAU); g.fill();
    for (const ty of [-0.7, 0.7]) { g.fillStyle = '#6A4A2A'; g.fillRect(W * 0.48 - key * 0.5, H * 0.5 + ty * key - key * 0.05, key, key * 0.1); }
    const k = key / bp.s, A = bp.an.wl; g.drawImage(bp.cv, W * 0.48 - A[0] * k, H * 0.5 - A[1] * k - key * 0.1, bp.cv.width * k, bp.cv.height * k);
    { const fx = W * 0.82, fy = H * 0.36, u = key; g.fillStyle = 'rgba(90,60,40,.3)'; g.beginPath(); g.ellipse(fx + u * 0.12, fy + u * 0.22, u * 0.16, u * 0.08, 0.6, 0, TAU); g.fill();
      g.fillStyle = '#3A5A8A'; g.beginPath(); g.ellipse(fx, fy, u * 0.13, u * 0.17, 0, 0, TAU); g.fill(); g.fillStyle = '#F0D8B8'; g.beginPath(); g.arc(fx, fy - u * 0.16, u * 0.08, 0, TAU); g.fill(); g.fillStyle = '#E8C060'; g.beginPath(); g.ellipse(fx, fy - u * 0.2, u * 0.1, u * 0.05, 0, 0, TAU); g.fill();
      g.strokeStyle = '#5A3A20'; g.lineWidth = Math.max(1, u * 0.03); g.beginPath(); g.moveTo(fx - u * 0.08, fy - u * 0.02); g.lineTo(fx - u * 0.3, fy + u * 0.05); g.stroke(); g.fillStyle = '#C8323A'; g.beginPath(); g.arc(fx - u * 0.32, fy + u * 0.06, u * 0.03, 0, TAU); g.fill();
      g.fillStyle = '#8A8A90'; g.fillRect(fx + u * 0.1, fy + u * 0.12, u * 0.1, u * 0.1); g.fillStyle = '#C8323A'; g.fillRect(fx + u * 0.11, fy + u * 0.12, u * 0.08, u * 0.03); }
    for (let i = 0; i < 5; i++) { g.fillStyle = ['#E85A6A', '#F0D050', '#FFFFFF'][i % 3]; g.beginPath(); g.arc(W * (0.1 + R() * 0.2), H * (0.08 + i * 0.2), key * 0.04, 0, TAU); g.fill(); }
    const sun = g.createRadialGradient(W * 0.9, 0, 0, W * 0.9, 0, H * 0.8); sun.addColorStop(0, 'rgba(255,250,220,.45)'); sun.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, H);
    SHEET.key = key; SHEET.cv = cv; return cv; }
  function drawSheet(c, X, T, t) { const cv = pastPic(px(c, T)); if (!cv) return; const k = T / SHEET.key, L = SHEET.L * T, A = SHEET.A * T;
    c.save(); c.translate(X.sx(SHEET.at[0]), X.sy(SHEET.at[1])); c.rotate(SHEET.ang);
    c.beginPath(); c.moveTo(-L / 2, -A / 2); for (let i = 0; i <= 12; i++) c.lineTo(L / 2 + Math.sin(i * 1.7 + t * 1.3) * T * 0.04, -A / 2 + A * i / 12); for (let i = 12; i >= 0; i--) c.lineTo(-L / 2 + Math.sin(i * 2.1 - t * 1.1) * T * 0.04, -A / 2 + A * i / 12); c.closePath();
    c.save(); c.clip(); c.globalAlpha = 0.72; c.drawImage(cv, -L / 2, -A / 2, cv.width * k, cv.height * k); c.globalAlpha = 1; c.fillStyle = 'rgba(40,60,130,.16)'; c.fillRect(-L / 2 - 2, -A / 2, L + 4, A);
    const ed = c.createLinearGradient(-L / 2, 0, L / 2, 0); ed.addColorStop(0, 'rgba(40,56,130,.7)'); ed.addColorStop(0.25, 'rgba(40,56,130,0)'); ed.addColorStop(0.75, 'rgba(40,56,130,0)'); ed.addColorStop(1, 'rgba(40,56,130,.7)'); c.fillStyle = ed; c.fillRect(-L / 2 - 2, -A / 2, L + 4, A);
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const yy = ((t * 0.35 + i / 3) % 1) * A * 1.4 - A * 0.7; c.globalAlpha = 0.22; c.strokeStyle = '#E8F0FF'; c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.moveTo(-L / 2, yy); c.lineTo(L / 2, yy - L * 0.6); c.stroke(); }
    c.restore(); c.strokeStyle = 'rgba(220,232,255,.55)'; c.lineWidth = Math.max(1, T * 0.04); c.stroke(); c.restore(); }
  /* the stage's ground (after the floor): the tower's plinth, the lamps' pools, rain rings on the paving; the eyes' watch */
  let BASE = null;
  function drawGround(c) { const Lv = LIVE; if (!Lv || !Lv.L || off()) return false; const X = Lv.X, T = X.Tz(), me = camOf(X), pet = X.me, W = X.W(), H = X.H(), rr = Math.hypot(W, H) / 2 / T + 3, ppt = px(c, T), t = X.g.t;
    STATS.frames++; const vis = (x, y, m) => Math.abs(x - me.x) < rr + (m || 0) && Math.abs(y - me.y) < rr + (m || 0);
    try { const m = c.getTransform(), a = X.g.roll.a || 0; BASE = a ? m.translate(W / 2, H / 2).rotate(a * 180 / PI).translate(-W / 2, -H / 2) : m; } catch (e) { BASE = null; }
    // the half-submerged staircase off the pier (over the quay wall it leaves: its drowned steps seen through the water, then the steps above it)
    if (Lv.L.stairs && vis(Lv.L.stairs.x, Lv.L.stairs.y, 4)) { const s2 = Lv.L.stairs, pw = pic('stairsW', ppt), pa = pic('stairs', ppt); if (pw) lay(c, pw, 'top', X.sx(s2.x), X.sy(s2.y), T, 0, false, 0.5); if (pa) lay(c, pa, 'top', X.sx(s2.x), X.sy(s2.y), T, 0, false); }
    // the plinth of the clock tower (under everything that stands)
    const tw = Lv.tower; if (tw && vis(tw.x, tw.y, 8)) { const p = pic('plinth', ppt); if (p) lay(c, p, 'base', X.sx(tw.x), X.sy(tw.y), T, 0, false); }
    // the sheet of water across the market street
    if (vis(SHEET.at[0], SHEET.at[1], 3)) drawSheet(c, X, T, calm() ? 0 : t);
    // the windows the pet passes: once it has been near a house and walked on, an eye opens there
    const dt = Math.min(0.1, Math.max(0, t - (Lv.lastT || t))); Lv.lastT = t;
    for (const h of Lv.L.houses) { const d = Math.hypot(pet.x - h.x, pet.y - h.y); if (d < 6.5) h.seen = 1; else if (h.seen === 1 && d > 8) h.seen = 2; if (h.seen === 2 && h.eye < 1) h.eye = Math.min(1, h.eye + dt * (calm() ? 9 : 0.8)); }
    // rain rings on the paving near the pet (a few; none with reduced motion)
    if (!still()) { const ring = ringS(), n = lowFx() ? 5 : 11; c.save(); for (let i = 0; i < n; i++) { const sp = 0.9 + hash(i, 3, 5) * 0.5, ph = (t * sp + hash(i, 7, 9)) % 1, cyc = Math.floor(t * sp + hash(i, 7, 9)), x = me.x + (hash(i, cyc, 11) - 0.5) * W / T, y = me.y + (hash(cyc, i, 13) - 0.5) * H / T;
        if (Lv.gapAt(x, y)) continue; const r = (0.06 + ph * 0.28) * T; c.globalAlpha = 0.4 * (1 - ph); c.drawImage(ring, X.sx(x) - r, X.sy(y) - r * 0.5, r * 2, r); } c.restore(); }
    return true; }
  /* a rift object turned to stand on its own surface (q quarter turns) in the world, whatever the depth pass turned it by */
  function upright(c, X0, Y0, q) { const L = LIVE; let m = null; try { m = c.getTransform(); } catch (e) { return; } const phi = Math.atan2(m.b, m.a), want = q * PI / 2 - (L ? L.X.g.roll.a || 0 : 0); let d = want - phi; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 1e-3) { c.translate(X0, Y0); c.rotate(d); c.translate(-X0, -Y0); } }
  /* the tower, standing in the depth order (a rift object just in front of its door's line): thinned while the pet is behind it */
  function drawTower(c, Xs, Ys, T) { const Lv = LIVE; if (!Lv || off()) return; const X = Lv.X, tw = Lv.tower, p = pic('tower', px(c, T)); if (!p) return; const pet = X.me, t = X.g.t;
    const behind = pet.y < tw.y + SW * GY + 0.2 && pet.y > tw.y - ZT * ZK - 2 && Math.abs(pet.x - tw.x) < SW + 0.9 - Math.max(0, (tw.y - ZT * ZK * 0.55 - pet.y)) * 0.25;
    const dt = Math.min(0.1, Math.max(0, t - (Lv.towT || t))); Lv.towT = t; Lv.fade = cl((Lv.fade == null ? 1 : Lv.fade) + (behind ? -dt * 4 : dt * 3), 0.32, 1); STATS.fade = +Lv.fade.toFixed(2);
    const Bx = X.sx(tw.x), By = X.sy(tw.y); c.save(); upright(c, Xs, Ys, 0); lay(c, p, 'base', Bx, By, T, 0, false, Lv.fade);
    // the face's breath of light, the belfry's warmth, the door's lanterns
    const br = calm() ? 0.6 : 0.5 + 0.5 * Math.sin(t * 0.9), D0 = rel(p, 'dial', 'base', T), B0 = rel(p, 'bell', 'base', T), O0 = rel(p, 'door', 'base', T);
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, Bx + D0[0], By + D0[1], T * (2.6 + br * 0.4), C.DIAL, (0.16 + 0.1 * br) * Lv.fade); glow(c, Bx + D0[0], By + D0[1], T * 1.25, '#FFF4D8', (0.12 + 0.06 * br) * Lv.fade);
    glow(c, Bx + B0[0], By + B0[1], T * 2.2, C.AMBER, 0.14 * Lv.fade); for (const s of [-1, 1]) glow(c, Bx + O0[0] + s * 0.95 * T, By + O0[1] - T * 0.5, T * 0.8, C.LAMP, 0.3 * Lv.fade); c.restore(); c.restore(); }
  /* a lamp post (a rift object): its picture, its light */
  function drawLamp(c, Xs, Ys, T, o) { const Lv = LIVE; if (!Lv || off()) return; const X = Lv.X, me = camOf(X), rr = Math.hypot(X.W(), X.H()) / 2 / T + 3; if (Math.abs(o.x - me.x) > rr || Math.abs(o.y - me.y) > rr) return;
    const p = pic('lamp', px(c, T)); if (!p) return; c.save(); upright(c, Xs, Ys, o.l.q); lay(c, p, 'foot', Xs, Ys, T, 0, o.l.ph > PI);
    const L0 = rel(p, 'light', 'foot', T), f = calm() ? 1 : 0.88 + 0.12 * Math.sin(X.g.t * 6.1 + o.l.ph * 3) * Math.sin(X.g.t * 2.3 + o.l.ph);
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, Xs + L0[0], Ys + L0[1], T * 1.2, C.LAMP, 0.32 * f); glow(c, Xs + L0[0], Ys + L0[1], T * 0.35, C.AMBER_HI, 0.55 * f); glow(c, Xs, Ys + T * 0.05, T * 1.1, C.LAMP, 0.12 * f, 0.5); c.restore(); c.restore(); }
  /* the rain (a rift object behind everything else's depth: laid last, in the screen's own frame) */
  function drawRain(c) { const Lv = LIVE; if (!Lv || off() || still() || !BASE) return; const X = Lv.X, W = X.W(), H = X.H(), t = X.g.t, n = lowFx() ? 34 : 72, dir = Math.cos(X.g.roll.a || 0) < -0.2 ? -1 : 1;
    c.save(); c.setTransform(BASE); c.lineCap = 'round'; const len = 20, vy = 620, vx = -40;
    for (let pass = 0; pass < 2; pass++) { c.beginPath(); for (let i = pass; i < n; i += 2) { const h1 = hash(i, 5, 77), h2 = hash(i, 9, 79), sp = 0.75 + h2 * 0.5, Ly = len * sp, cyc = (t * vy * sp / (H + 60) + h1) % 1, y = dir > 0 ? cyc * (H + 60) - 30 : H + 30 - cyc * (H + 60), x = ((h2 * 997 + t * vx * sp * dir) % (W + 40) + W + 40) % (W + 40) - 20;
        c.moveTo(x, y); c.lineTo(x + vx / vy * Ly * dir, y - Ly * dir); }
      c.strokeStyle = pass ? 'rgba(220,232,255,.42)' : 'rgba(190,208,245,.22)'; c.lineWidth = pass ? 1.2 : 0.9; c.stroke(); }
    c.restore(); }

  /* ======================= the floors (the biome's painters, wrapped) ======================= */
  /* twelve tiles of wet setts painted once a zoom (rows of worn blue-grey stones, dark grout, a silver sheen, puddles holding the sky) */
  const TILES = { key: 0, v: [], s: [] };
  const STONES = ['#4A5266', '#525B70', '#444C5F', '#5A6378', '#3E4658', '#4E5872', '#565E6E'];
  function paintSetts(g, S, seed) { const R = rnd(seed * 37 + 11); g.fillStyle = '#161A2A'; g.fillRect(0, 0, S, S); const rows = 3, rh = S / rows, gap = Math.max(0.6, S * 0.022);
    for (let j = 0; j < rows; j++) { const n = 3 + (R() < 0.5 ? 1 : 0), ws = []; let sum = 0; for (let i = 0; i < n; i++) { const w = 0.7 + R() * 0.6; ws.push(w); sum += w; } let x = j % 2 ? -S * 0.12 : 0; const tot = S + (j % 2 ? S * 0.12 : 0);
      for (let i = 0; i < n; i++) { const w = ws[i] / sum * tot, x0 = x + gap, y0 = j * rh + gap, x1 = x + w - gap, y1 = (j + 1) * rh - gap, rad = Math.min(w, rh) * 0.22, col = STONES[Math.floor(R() * STONES.length)];
        g.beginPath(); g.moveTo(x0 + rad, y0); g.lineTo(x1 - rad, y0); g.quadraticCurveTo(x1, y0, x1, y0 + rad); g.lineTo(x1, y1 - rad); g.quadraticCurveTo(x1, y1, x1 - rad, y1); g.lineTo(x0 + rad, y1); g.quadraticCurveTo(x0, y1, x0, y1 - rad); g.lineTo(x0, y0 + rad); g.quadraticCurveTo(x0, y0, x0 + rad, y0); g.closePath();
        const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(20,24,40,1)'); g.fillStyle = col; g.fill(); g.globalAlpha = 0.45; g.fillStyle = gr; g.fill(); g.globalAlpha = 1;
        g.fillStyle = `rgba(200,215,245,${(0.06 + R() * 0.1).toFixed(3)})`; g.beginPath(); g.ellipse(x0 + (x1 - x0) * 0.35, y0 + (y1 - y0) * 0.3, (x1 - x0) * 0.28, (y1 - y0) * 0.16, -0.2, 0, TAU); g.fill();
        if (R() < 0.18) { g.strokeStyle = 'rgba(10,12,24,.45)'; g.lineWidth = Math.max(0.5, S * 0.008); g.beginPath(); g.moveTo(x0 + (x1 - x0) * R(), y0); g.lineTo(x0 + (x1 - x0) * R(), y1); g.stroke(); }
        x += w; } }
    if (R() < 0.3) { g.fillStyle = 'rgba(70,110,80,.22)'; for (let i = 0; i < 6; i++) g.fillRect(R() * S, Math.floor(R() * rows) * rh - gap, S * 0.1, gap * 2); }
    if (seed % 6 === 1) { const cx = S * (0.35 + R() * 0.3), cy = S * (0.35 + R() * 0.3), rx = S * (0.3 + R() * 0.12), ry = rx * (0.42 + R() * 0.12);   // a puddle: the night sky in it, a window's glint
      g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.ellipse(cx + rx * 0.45, cy + ry * 0.35, rx * 0.6, ry * 0.7, 0, 0, TAU); g.ellipse(cx - rx * 0.5, cy + ry * 0.2, rx * 0.5, ry * 0.6, 0, 0, TAU); g.clip();
      const gr = g.createLinearGradient(0, cy - ry, 0, cy + ry * 1.5); gr.addColorStop(0, 'rgba(58,62,128,.85)'); gr.addColorStop(0.5, 'rgba(34,40,92,.88)'); gr.addColorStop(1, 'rgba(22,28,66,.9)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
      g.fillStyle = 'rgba(150,140,230,.16)'; g.fillRect(0, cy - ry * 0.1, S, ry * 0.25); const gx = cx + rx * (R() - 0.5), gw = Math.max(1, S * 0.035), g2 = g.createLinearGradient(0, cy - ry, 0, cy + ry); g2.addColorStop(0, 'rgba(255,190,100,0)'); g2.addColorStop(0.5, 'rgba(255,190,100,.42)'); g2.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = g2; g.fillRect(gx - gw / 2, cy - ry, gw, ry * 2);
      g.restore(); g.strokeStyle = 'rgba(200,215,255,.18)'; g.lineWidth = Math.max(0.6, S * 0.012); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, PI * 1.05, PI * 1.75); g.stroke(); } }
  /* wet slate for the roofs the pet walks on: rows of staggered slates, a sheen, moss in the joints */
  function paintSlates(g, S, seed) { const R = rnd(seed * 53 + 5); g.fillStyle = '#0E111C'; g.fillRect(0, 0, S, S); const rows = 4, rh = S / rows;
    for (let j = 0; j < rows; j++) { const n = 3, w = S / n, off2 = (j % 2) * w / 2; for (let i = -1; i < n + 1; i++) { const x0 = i * w + off2 + 0.6, x1 = x0 + w - 1.2, y0 = j * rh + 0.4, y1 = y0 + rh * 1.1, t = R();
        const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, t < 0.3 ? '#3A4258' : t < 0.7 ? '#323A4E' : '#2A3144'); gr.addColorStop(1, '#161A28'); g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        g.fillStyle = `rgba(190,205,245,${(0.05 + R() * 0.08).toFixed(3)})`; g.fillRect(x0, y0, x1 - x0, rh * 0.18);
        if (R() < 0.12) { g.fillStyle = 'rgba(80,120,90,.3)'; g.beginPath(); g.ellipse(x0 + (x1 - x0) * R(), y1 - rh * 0.2, w * 0.18, rh * 0.15, 0, 0, TAU); g.fill(); } } }
    g.fillStyle = 'rgba(8,10,18,.6)'; for (let j = 1; j < rows; j++) g.fillRect(0, j * rh - Math.max(0.6, S * 0.012), S, Math.max(1, S * 0.024)); }
  function tiles(ppt) { const key = Math.max(8, Math.round(ppt)); if (TILES.key === key) return TILES; const t0 = nowMs(); for (const cv of TILES.v.concat(TILES.s)) cv.width = cv.height = 1; TILES.v = []; TILES.s = [];
    for (let i = 0; i < 12; i++) { const cv = mkc(key, key); paintSetts(cv.getContext('2d'), key, i + 1); TILES.v.push(cv); }
    for (let i = 0; i < 4; i++) { const cv = mkc(key, key); paintSlates(cv.getContext('2d'), key, i + 1); TILES.s.push(cv); }
    TILES.key = key; STATS.tiles++; STATS.tileMs = (STATS.tileMs || 0) + nowMs() - t0; return TILES; }
  /* the roofs the pet crosses from the market street toward the tower (the stage's map, 20zzm7: its three roof blocks; game tiles) */
  const ROOFS = [[31, 39, 39, 45], [42, 41, 49, 48], [33, 30, 41, 36]];
  const isRoof = (x, y) => ROOFS.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]);
  function floorFn(c, X, Y, T, h, h2, x, y, lw, gN, gS, gW, gE, isWall, isGap) {
    const S = tiles(T * kOf(c)), roof = isRoof(x, y), v = Math.floor(hash(x, y, 3) * (roof ? 4 : 12)), flip = !roof && hash(x, y, 5) < 0.5, pic2 = roof ? S.s[v] : S.v[v]; c.save(); c.imageSmoothingEnabled = true;
    if (flip) { c.translate(X + T, Y + T); c.rotate(PI); c.drawImage(pic2, -0.2, -0.2, T + 0.4, T + 0.4); }
    else c.drawImage(pic2, X - 0.2, Y - 0.2, T + 0.4, T + 0.4);
    c.restore(); c.save();
    // coping stones along the drops: a lighter dressed edge with a wet highlight
    const cp = T * 0.16; c.fillStyle = '#626C82';
    if (gN) { c.fillRect(X, Y, T, cp); c.fillStyle = 'rgba(220,232,255,.28)'; c.fillRect(X, Y, T, Math.max(1, T * 0.03)); c.fillStyle = '#626C82'; }
    if (gS) { c.fillRect(X, Y + T - cp, T, cp); c.fillStyle = 'rgba(220,232,255,.22)'; c.fillRect(X, Y + T - cp, T, Math.max(1, T * 0.025)); c.fillStyle = '#626C82'; }
    if (gW) c.fillRect(X, Y, cp, T); if (gE) c.fillRect(X + T - cp, Y, cp, T);
    c.fillStyle = 'rgba(10,12,26,.55)'; const jn = Math.max(1, T * 0.02); for (let i = 1; i < 3; i++) { if (gN) c.fillRect(X + i * T / 3, Y, jn, cp); if (gS) c.fillRect(X + i * T / 3, Y + T - cp, jn, cp); if (gW) c.fillRect(X, Y + i * T / 3, cp, jn); if (gE) c.fillRect(X + T - cp, Y + i * T / 3, cp, jn); }
    // the lamps' light on the wet stones
    const Lv = LIVE; if (Lv && Lv.L) for (const l of Lv.L.lamps) { const d = Math.hypot(l.x - x - 0.5, l.y - y - 0.5); if (d > 2.8) continue; const gr = c.createRadialGradient(X + (l.x - x) * T, Y + (l.y - y) * T, 0, X + (l.x - x) * T, Y + (l.y - y) * T, T * 2.6); gr.addColorStop(0, 'rgba(255,180,90,.3)'); gr.addColorStop(0.4, 'rgba(255,170,80,.12)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = gr; c.fillRect(X, Y, T, T); }
    c.restore(); }
  /* the quay walls under the rims: wet ashlar, darker and greener toward the water, a bright line where the lake meets it */
  function cliffTint(c, x, y, X, Y, T) { const H = T * 0.62; c.save(); c.beginPath(); c.rect(X - 0.5, Y, T + 1, H * 1.3); c.clip(); c.globalCompositeOperation = 'source-atop';
    const g = c.createLinearGradient(0, Y, 0, Y + H * 1.3); g.addColorStop(0, '#5A6478'); g.addColorStop(0.45, '#3A4256'); g.addColorStop(0.8, '#1E2A34'); g.addColorStop(1, '#14202A'); c.fillStyle = g; c.fillRect(X - 0.5, Y, T + 1, H * 1.3);
    c.fillStyle = 'rgba(8,10,22,.6)'; const rh = H * 0.42; for (let r = 0; r < 3; r++) { const yy = Y + r * rh; c.fillRect(X, yy, T, Math.max(1, T * 0.025)); const off2 = (r + x) % 2 ? T * 0.5 : 0; for (let k = 0; k < 2; k++) c.fillRect(X + off2 + k * T * 0.5 - (off2 ? T * 0.5 : 0), yy, Math.max(1, T * 0.025), rh); }
    c.fillStyle = 'rgba(70,120,90,.25)'; c.fillRect(X, Y + H * 0.85, T, H * 0.3);
    const v = hash(x, y, 5); if (v < 0.3) { c.fillStyle = 'rgba(220,232,255,.18)'; c.fillRect(X + T * (0.2 + v * 2), Y + H * 0.1, Math.max(1, T * 0.02), H * 0.8); }
    c.fillStyle = 'rgba(200,220,255,.4)'; c.fillRect(X, Y + H * 1.18, T, Math.max(1, T * 0.025)); c.restore(); }

  /* ======================= the hooks: the land, the stage, the loading screen, the dungeon's close ======================= */
  const OLD = {};
  function install() { if (typeof BIOMES === 'undefined' || !BIOMES.r13sad || BIOMES.r13sad.__r13ss) return; const B = BIOMES.r13sad; B.__r13ss = 1; OLD.gap = B.gap; OLD.floorFn = B.floorFn; OLD.cliffTint = B.cliffTint;
    const def = (k, fn) => { try { Object.defineProperty(B, k, { configurable: true, enumerable: true, get: () => (off() ? OLD[k] : fn), set: v => { OLD[k] = v; } }); } catch (e) { B[k] = fn; } };
    def('gap', 'r13lake'); def('floorFn', floorFn); def('cliffTint', cliffTint);
    if (HAS_W) { window.GAP_EXT = window.GAP_EXT || {}; window.GAP_EXT.r13lake = { base: C.LAKE,
      paint(c, S, R) { c.fillStyle = '#18204A'; c.fillRect(0, 0, S, S); c.strokeStyle = 'rgba(200,216,240,.25)'; c.lineWidth = 1; for (let i = 0; i < 14; i++) { const x = R() * S, y = R() * S, r = 2 + R() * 5; c.beginPath(); c.ellipse(x, y, r, r * 0.45, 0, 0, TAU); c.stroke(); } },
      back(c, o) { try { skyBack(c, o); backTown(c, o); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_SAD_SCENE lake', e); c.fillStyle = C.LAKE; c.fillRect(0, 0, o.W, o.H); } } }; } }
  install();
  /* a stage of Sadness begins: its town laid out from its map; returns the stage's painter */
  function attach(X, o) { if (off()) return null; install();
    try {
      const M = X.M, G = M.G, MW = M.MW, MH = M.MH, TG = typeof T_GAP !== 'undefined' ? T_GAP : 2;
      LIVE = { X, tower: o.tower || null, L: null, fade: 1, gapAt: (x, y) => { const X2 = Math.floor(x), Y2 = Math.floor(y); return X2 < 0 || Y2 < 0 || X2 >= MW || Y2 >= MH || G[Y2 * MW + X2] === TG; } };
      LIVE.L = layout(X, { surfAt: o.surfAt, tower: o.tower, pads: o.pads, plat: o.plat, boat: o.boat, boatAt: o.boat, start: o.start });
      if (typeof o.obj === 'function') { const L = LIVE.L;
        if (o.tower) o.obj({ x: o.tower.x, y: o.tower.y + SW * GY + 0.1, r: 0, kind: 'r13tower', draw: (c, Xs, Ys, T) => { try { drawTower(c, Xs, Ys, T); } catch (e) { failed(); } } });
        for (const k of L.stacks) o.obj({ x: k.x, y: k.y, r: 0, kind: 'r13stack', draw: (c, Xs, Ys, T) => { try { const p = pic('stack', px(c, T)); if (p) { c.save(); upright(c, Xs, Ys, 0); lay(c, p, 'foot', Xs, Ys, T, 0, false); c.restore(); } } catch (e) { failed(); } } });
        for (const l of L.lamps) o.obj({ x: l.x, y: l.y, r: 0, kind: 'r13lamp', l, draw: (c, Xs, Ys, T, ob) => { try { drawLamp(c, Xs, Ys, T, ob); } catch (e) { failed(); } } });
        o.obj({ x: o.tower ? o.tower.x : 0, y: 1e5, r: 0, kind: 'r13rain', draw: c => { try { drawRain(c); } catch (e) { /* (no rain this frame) */ } } }); }
    } catch (e) { if (typeof console !== 'undefined') console.warn('R13_SAD_SCENE attach', e); LIVE = null; return null; }
    return { drawGround: c => { try { return drawGround(c); } catch (e) { failed(); return false; } } }; }
  /* the loading screen: the pictures the first minute shows, at the screen's sharpness */
  function preload(Pp) { if (off() || !LIVE) return []; const jobs = []; let ppt = 0; try { ppt = Pp.Tz() * kOf(Pp.c); } catch (e) { ppt = 48; }
    jobs.push(() => { const k = kOf(Pp.c); skyPics(Math.max(0.5, k * 0.5)); }, () => tiles(ppt));
    { const CT = city(); if (CT) { let T = 40; try { T = Pp.Tz(); } catch (e) { /* (a default) */ } for (const j of CT.jobs(Math.max(0.5, kOf(Pp.c) * 0.5), T)) jobs.push(j); } }
    for (const n of ['plinth', 'tower', 'towerR', 'lamp', 'house0', 'house1', 'house2', 'house0R', 'house1R', 'house2R', 'chim', 'chimR', 'boat', 'boatR', 'stairs', 'stairsW', 'boatU', 'stack', 'boatS']) jobs.push(() => { try { pic(n, ppt * (n === 'towerR' ? RK.towerR : /R$/.test(n) ? RK.house : 1)); } catch (e) {} });
    return jobs; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13sad) { Rf.__r13sad = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { if (Pp && Pp.F && Pp.F.biome === 'r13sad') b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ } }
  hookRift();
  function release() { for (const [, p] of PIC) if (p && p.cv) p.cv.width = p.cv.height = 1; PIC.clear(); for (const k in HAVE) delete HAVE[k]; for (const k in WANT) delete WANT[k];
    for (const cv of TILES.v.concat(TILES.s)) cv.width = cv.height = 1; TILES.v = []; TILES.s = []; TILES.key = 0;
    if (SHEET.cv) SHEET.cv.width = SHEET.cv.height = 1; SHEET.cv = null; SHEET.key = 0;
    for (const n of ['cloud', 'town', 'ripple', 'stars', 'galaxy', 'caus']) { if (SKY[n]) SKY[n].width = SKY[n].height = 1; SKY[n] = null; } SKY.key = ''; if (SBUF) { SBUF.width = SBUF.height = 1; SBUF = null; }
    for (const k in MODELS) { const G = MODELS[k]; if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const p in G.MESH) if (G.MESH[p]) GLM.free(G.MESH[p]); G.MESH = null; }
    { const CT = typeof R13_SAD_CITY !== 'undefined' ? R13_SAD_CITY : null; if (CT) try { CT.release(); } catch (e) { /* (nothing held) */ } }
    LIVE = null; BASE = null; STATS.released++; }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__r13sadRel) { const c0 = GD.create; GD.__r13sadRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { if (LIVE) release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  /* (tests) one model rendered afresh, timed: { ms, w, h, gl } */
  function timeBake(name, ppt) { const t0 = nowMs(); let p = null; try { p = glBase() && DEF[name] ? glPic(name, ppt) : null; } catch (e) { p = null; } const ms = nowMs() - t0; const r = { ms: +ms.toFixed(1), w: p ? p.cv.width : 0, h: p ? p.cv.height : 0, gl: !!p }; if (p) p.cv.width = p.cv.height = 1; return r; }
  /* (20zzm7c, the folded town) one model's pose rendered afresh into a picture (not cached): GL when it can, else its 2D painting (if
     it has one); the kit its models are built with */
  function bake(name, s) { let p = null; if (DEF[name] && glBase()) { try { p = glPic(name, s); if (p) STATS.gl++; } catch (e) { failed(); p = null; if (typeof console !== 'undefined') console.warn('R13_SAD_SCENE ' + name, e); } }
    if (!p && FLAT[name]) { p = FLAT[name](s); STATS.flat++; } return p; }
  const kit = { GY, ZK, WD, SW, Z0, DY, DZ, ZT, HV, C, slab, roofX, chimney, winY, upLathe, rotZ, rotX, mm, mv, vadd, vmul, vnrm, vcross, I3, glow, glowS, mkc, rnd, hash, model, bake, glOk: () => glBase(), glWait: () => glPending(), lowFx, calm, still, kOf, underK, failed };
  return { attach, preload, release, install, DEF, timeBake, kit, get stats() { return Object.assign({ live: !!LIVE, gl: glBase(), pics: PIC.size }, STATS); }, get live() { return LIVE; } };
})();
if (typeof window !== 'undefined') window.R13_SAD_SCENE = R13_SAD_SCENE;
