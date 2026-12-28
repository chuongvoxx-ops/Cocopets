/* ---------- (R13 Fear scene) R13_FEAR_SCENE: the Hanging Maw's cliff town, its dusk and its bell, painted once ----------
   The user's concept art for Fear: a cliff town in a bruised violet dusk; timber houses bolted sideways onto basalt; hanging
   lanterns that swing toward the pet with each breath of the cliff; salt-white ropes; iron lift cages on cranes; red light in the
   rock's joints; the inverted market's striped stalls; one great verdigris bell with a ring of ivory teeth hanging in its shaft.
   What is here (all of it painted ONCE into cached pictures; a frame only lays them down and adds a few cheap glows):
     THE DUSK (GAP_EXT.r13dusk, the backdrop seen through every gap, in place of Rift 12's 'cathdeep'): a violet sky running to a red
       glow at the foot of the view, far stars, a red glow deep below, two banks of violet cloud drifting with the wind at their own
       depths, far basalt spires with lit windows between them; and, through the bell shaft, the spiral walkways going down into the
       dark ring under ring (each farther one smaller and slower, so the shaft reads as deep). Houses hang under the platforms' rims
       here too (under the floor pictures, so a lip of cliff covers their roof). Once R13_FEAR_CITY (20zzm3c) has made its
       pictures, the folded city takes the far town's place: the town going on round every side, ring after ring into the haze,
       turning with the camera's roll (window.__R13_CITY = 0: the dusk as before).
     THE TOWN (drawGround, after the floor): lanterns on brackets and lampposts round every rim (a warm glow each; they swing gently,
       and with the cliff's breath swing toward the pet; at 200/200 they all pull toward the sea), cranes with lift cages bobbing on
       their ropes, the inverted market's stalls (upright on the ceiling), an inverted fish weathervane on the first broken roof, a
       red pulse in the cliff faces' joints with each breath.
     THE BELL (drawBell, called by makeFear in place of its plain picture): verdigris bronze, gold filigree bands, a ring of ivory
       teeth round its mouth, its red throat and clapper, two chains rising out of the shaft; it sways slowly, its mouth glows with
       the breath.
     THE FLOORS (BIOMES.r13fear.floorFn / cliffTint / wallFn): weathered timber boards laid across the walks (long boards in
       staggered courses, salt-silvered, nailed; one set of board strips painted per zoom and copied into the floor pictures), rope
       rails on posts along every drop, the first roof's slate shakes, basalt columns under every rim with thin red joints.
   The models (houses in three kinds, the lantern, the lift cage, the crane, the stall, the bell) are GLM meshes (materials
   R13S-FEAR-SCENE-MAT 1820..1839, 20k5uz) rendered once a zoom into pictures; without WebGL, on a software rasteriser (unless
   window.__R13_GL = 1, tests), with __R13_GL = 0 or after three failures, each is a plain 2D painting instead (and the bell is
   makeFear's own 2D bell). lowFx: fewer sky layers, no breath pulse in the rock, coarser meshes; lowFx or reduced motion: nothing
   sways or drifts. window.__R13_SCENE = 0: the stage exactly as before (Rift 12's backdrop, the plain painters).
   Pictures and meshes are let go when the dungeon closes. API (global R13_FEAR_SCENE): attach(X, o) -> the stage's painter
   { drawGround(c), drawBell(c, t, breath) }, preload(P), release(), stats. */
var R13_FEAR_SCENE = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, HAS_W = typeof window !== 'undefined';
  const win = k => { try { return HAS_W ? window[k] : undefined; } catch (e) { return undefined; } };
  const off = () => win('__R13_SCENE') === 0;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const calm = () => lowFx() || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u, ease = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const hx = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (h, a) => { const q = hx(h); return `rgba(${q[0]},${q[1]},${q[2]},${cl(a, 0, 1).toFixed(3)})`; };
  const mix = (h1, h2, u) => { const a = hx(h1), b = hx(h2); return `rgb(${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))})`; };
  const hash = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const rnd = s => { let q = (s * 9301 + 49297) % 233280 || 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? cl(Math.hypot(m.a, m.b), 0.5, 4) : 1) * DRAWK.world /* v680 */; };
  const STATS = { pics: 0, gl: 0, flat: 0, bakeMs: 0, sky: 0, skyMs: 0, strips: 0, frames: 0, houses: 0, lanterns: 0, cranes: 0, stalls: 0, faces: 0, drawn: 0, released: 0, bell: '' };
  const C = { VIOLET: '#8E6BD0', ROPE: '#E8E0CC', ROPE_D: '#8A806C', TIMBER: '#6B4A36', TIMBER_D: '#3A2418', LAMP: '#FFB45A', LAMP_HI: '#FFE2A0', RED: '#FF3A52', EMBER: '#FF6A4A' };
  let GS = null;   // (a glow sprite: warm light laid with 'lighter')
  function glowS(col) { GS = GS || {}; if (GS[col]) return GS[col]; const s = mkc(64, 64), g = s.getContext('2d'), q = hx(col), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32), cs = `${q[0]},${q[1]},${q[2]}`;
    gr.addColorStop(0, `rgba(${cs},1)`); gr.addColorStop(0.25, `rgba(${cs},.55)`); gr.addColorStop(0.6, `rgba(${cs},.14)`); gr.addColorStop(1, `rgba(${cs},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (GS[col] = s); }
  const glow = (c, x, y, r, col, a) => { if (!(a > 0.01) || !(r > 0.5)) return; c.globalAlpha = Math.min(1, a); c.drawImage(glowS(col), x - r, y - r, r * 2, r * 2); };

  /* ======================= the GPU: GLM meshes rendered once into pictures ======================= */
  const GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195];
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const M3 = (x, y, z) => ({ x, y, z }), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, rotY = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }, rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  const I3 = () => M3([1, 0, 0], [0, 1, 0], [0, 0, 1]);
  /* the light (world: x east, y south toward the viewer, z up): the town's lanterns and the last of the dusk from the upper left, the
     breath's violet-red from behind and below */
  const LT = { lk: vnrm([-0.55, 0.38, 0.75]), ls: vnrm([-0.35, 0.3, 0.9]), lr: vnrm([0.5, -0.8, 0.32]), key: [1.32, 1.08, 1.0], rim: [1.1, 0.4, 0.86] };
  const OUTC = [0.06, 0.03, 0.07], UPW = [0, 0, 1], GLCAP = 1600;
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__R13_GL') !== 1) return false; } catch (e) { return false; } return true; }
  const BOARD = 1820, BEAM = 1820.1, SHAKE = 1820.2, WIN = 1820.3, DOOR = 1820.4, IRON = 1821, BRASS = 1821.1, BRONZE = 1821.2, GOLD = 1821.3, BRONZE_IN = 1821.4,
    ROPE = 1822, CANVAS = 1822.1, SACK = 1822.2, GLASS = 1823, THROAT = 1823.1, FLAME = 1823.2, IVORY = 1824, BASALT = 1824.1, FISH = 1824.2;
  const upLathe = (B, prof, m, o) => { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe(prof, m, o); B.pop(); return B; };
  /* a slab (a box in a frame: x along ux, y along uy, z their cross) */
  const slab = (B, c, ux, uy, h, b, m) => { const uz = vnrm(vcross(ux, uy)); B.push(ux, uy, uz, c); B.box([0, 0, 0], h, b, m); B.pop(); return B; };
  /* a chain of n links from a toward b (alternate links turned a quarter) */
  function chain(B, a, b, r, m) { const d = vsub(b, a), L = vlen(d), u = vnrm(d), n = Math.max(2, Math.floor(L / (r * 3.2))); let side = vnrm(vcross(u, [0, 0, 1])); if (vlen(vcross(u, [0, 0, 1])) < 1e-4) side = [1, 0, 0]; const up = vnrm(vcross(side, u));
    for (let i = 0; i < n; i++) { const p = vadd(a, vmul(u, (i + 0.5) * L / n)), e = i % 2 ? side : up; B.push(vmul(u, 1.55), e, vcross(u, e), p); B.tor([0, 0, 0], r, r * 0.32, m, { seg: 10, rseg: 4 }); B.pop(); } }

  /* ---- the houses: timber, bolted on; three kinds (tall, wide with a striped awning and a lean-to, a small shack with a balcony) ---- */
  const HV = [
    { w: 1.55, d: 1.15, h: 1.5, rh: 0.75, oh: 0.16, win: [[-0.38, 0.98], [0.38, 0.98], [-0.38, 0.42]], door: 0.38, fish: 1, head: 0.28 },
    { w: 2.15, d: 1.2, h: 1.15, rh: 0.62, oh: 0.15, win: [[-0.62, 0.62], [0.05, 0.62]], door: 0.62, awn: 1, annex: 1, head: -0.24 },
    { w: 1.2, d: 1.0, h: 1.0, rh: 0.6, oh: 0.13, win: [[0.26, 0.55]], door: -0.24, balc: 1, head: 0.34 },
  ];
  function houseMesh(q, v) { const P = HV[v], B = GLM.builder(q), { w, d, h, rh, oh } = P;
    B.box([0, 0.08, -0.07], [w / 2 + 0.16, d / 2 + (P.balc ? 0.5 : 0.22), 0.07], 0.02, BOARD);   // the deck it stands on
    B.box([0, 0, h / 2], [w / 2, d / 2, h / 2], 0.02, BOARD);                                      // the walls
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.box([sx * w / 2, sy * d / 2, h / 2 + 0.01], [0.055, 0.055, h / 2 + 0.03], 0.015, BEAM);
    for (const z of [0.05, h - 0.03]) B.box([0, d / 2 + 0.01, z], [w / 2 + 0.04, 0.05, 0.045], 0.012, BEAM);
    if (h > 1.3) B.box([0, d / 2 + 0.01, h * 0.55], [w / 2 + 0.03, 0.04, 0.035], 0.01, BEAM);
    B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0, 0, 0]); B.prism([[-d / 2, h - 0.01], [d / 2, h - 0.01], [0, h + rh - 0.03]], -w / 2, w / 2, BOARD); B.pop();   // the gables
    const a = d / 2, b = rh, sl = Math.hypot(a, b), Lr = sl * (a + oh) / a, us = vnrm([0, a, -b]), un = vnrm([0, -a, -b]), ridge = [0, 0, h + rh];
    slab(B, vadd(vadd(ridge, vmul(us, Lr / 2)), vmul(vnrm([0, b, a]), 0.045)), [1, 0, 0], us, [w / 2 + oh, Lr / 2, 0.045], 0.02, SHAKE);
    slab(B, vadd(vadd(ridge, vmul(un, Lr / 2)), vmul(vnrm([0, -b, a]), 0.045)), [-1, 0, 0], un, [w / 2 + oh, Lr / 2, 0.045], 0.02, SHAKE);
    B.tube([-w / 2 - oh - 0.03, 0, h + rh + 0.06], [w / 2 + oh + 0.03, 0, h + rh + 0.06], 0.055, 0.055, BEAM, { seg: 8 });
    for (const [wx, wz] of P.win) { const y = d / 2 + 0.012;   // a window: the lit pane, its frame, a cross of mullions, a sill, a crooked shutter
      B.box([wx, y, wz], [0.13, 0.02, 0.15], 0.004, WIN);
      for (const s of [-1, 1]) { B.box([wx + s * 0.145, y + 0.02, wz], [0.025, 0.025, 0.17], 0.006, BEAM); B.box([wx, y + 0.02, wz + s * 0.165], [0.17, 0.025, 0.022], 0.006, BEAM); }
      B.box([wx, y + 0.035, wz], [0.012, 0.012, 0.15], 0, BEAM); B.box([wx, y + 0.035, wz + 0.02], [0.13, 0.012, 0.012], 0, BEAM);
      B.box([wx, y + 0.07, wz - 0.2], [0.18, 0.06, 0.018], 0.006, BEAM);
      slab(B, [wx - 0.26, y + 0.05, wz - 0.01], vnrm([0.25, 0.15, -0.95]), vnrm([1, -0.05, 0.2]), [0.15, 0.12, 0.012], 0.005, BOARD); }
    { const dx = P.door, y = d / 2 + 0.012; B.box([dx, y, 0.34], [0.15, 0.022, 0.32], 0.008, DOOR); for (const s of [-1, 1]) B.box([dx + s * 0.17, y + 0.02, 0.36], [0.025, 0.025, 0.35], 0.006, BEAM); B.box([dx, y + 0.02, 0.69], [0.2, 0.03, 0.03], 0.006, BEAM);
      // a lamp by the door
      B.tube([dx + 0.26, y + 0.02, 0.78], [dx + 0.26, y + 0.16, 0.78], 0.012, 0.012, IRON, { seg: 5 }); B.sph([dx + 0.26, y + 0.16, 0.66], 0.055, GLASS, 8); B.ell([dx + 0.26, y + 0.16, 0.72], [0.06, 0.06, 0.025], BRASS, { seg: 8, rings: 3 }); }
    B.box([w * 0.26, -d * 0.18, h + rh * 0.75], [0.1, 0.1, 0.36], 0.02, BASALT); B.box([w * 0.26, -d * 0.18, h + rh * 0.75 + 0.36], [0.13, 0.13, 0.03], 0.01, BEAM);   // a chimney
    // the struts under the deck, back into the cliff
    for (const s of [-1, 1]) { B.tube([s * (w / 2 + 0.05), d / 2 + 0.1, -0.1], [s * w * 0.32, -d / 2 - 0.35, -1.05], 0.045, 0.04, BEAM, { seg: 6 }); B.tube([s * w * 0.32, -d / 2 - 0.2, -0.12], [s * w * 0.18, -d / 2 - 0.4, -0.95], 0.04, 0.035, BEAM, { seg: 6 }); }
    B.tube([0, d / 2 + 0.12, -0.12], [0, -d / 2 - 0.3, -1.2], 0.05, 0.045, BEAM, { seg: 6 });
    B.tube([w / 2 + 0.06, d / 2 + 0.05, h - 0.1], [w / 2 + 0.12, d / 2 + 0.12, -0.6], 0.016, 0.014, ROPE, { seg: 5 });   // a rope from the eaves
    B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [w / 2 + 0.06, 0.05, 0.4]); B.tor([0, 0, 0], 0.13, 0.035, ROPE, { seg: 16, rseg: 5 }); B.pop();   // a coil on the side wall
    if (P.fish) for (let i = 0; i < 4; i++) { const x = -w / 2 - 0.02 + 0.0, y = -0.3 + i * 0.2; B.tube([x - 0.05, y, h - 0.12], [x - 0.05, y, h - 0.32], 0.008, 0.008, ROPE, { seg: 4 }); B.ell([x - 0.05, y, h - 0.46], [0.035, 0.05, 0.14], FISH, { seg: 8, rings: 5 }); }
    if (P.awn) { const y0 = d / 2, z0 = 0.86; slab(B, [P.door, y0 + 0.26, z0], [1, 0, 0], vnrm([0, 1, -0.55]), [0.34, 0.27, 0.018], 0.006, CANVAS); for (const s of [-1, 1]) B.tube([P.door + s * 0.32, y0 + 0.5, 0.74], [P.door + s * 0.32, y0 + 0.02, 0.96], 0.012, 0.012, IRON, { seg: 4 }); }
    if (P.annex) { const ax = -w / 2 - 0.36; B.box([ax, 0.05, 0.42], [0.34, d / 2 - 0.08, 0.42], 0.02, BOARD); slab(B, [ax - 0.02, 0.05, 0.95], vnrm([-1, 0, -0.55]), [0, 1, 0], [0.42, d / 2, 0.035], 0.015, SHAKE);
      B.box([ax, d / 2 - 0.05, 0.5], [0.12, 0.02, 0.12], 0.004, WIN); }
    if (P.balc) { const y = d / 2 + 0.45; for (let i = -2; i <= 2; i++) B.box([i * (w / 4 + 0.04), y, 0.18], [0.025, 0.025, 0.18], 0.006, BEAM); B.tube([-w / 2 - 0.12, y, 0.33], [w / 2 + 0.12, y, 0.33], 0.018, 0.018, ROPE, { seg: 5 }); B.tube([-w / 2 - 0.12, y, 0.18], [w / 2 + 0.12, y, 0.18], 0.014, 0.014, ROPE, { seg: 5 });
      B.box([w * 0.3, y - 0.2, 0.12], [0.12, 0.12, 0.12], 0.015, BOARD); upLathe(B, [[0.0, 0.0], [0.02, 0.1], [0.16, 0.12], [0.18, 0.13]], SACK, { seg: 10 }); }
    return { body: B.done() }; }
  /* ---- the lantern (its hook at the origin, hanging down -z): a brass cap, glass, six bars, a cup ---- */
  function lanternMesh(q) { const B = GLM.builder(q);
    B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, -0.01]); B.tor([0, 0, 0], 0.045, 0.012, BRASS, { seg: 10, rseg: 4 }); B.pop();
    upLathe(B, [[-0.05, 0.012], [-0.075, 0.05], [-0.11, 0.1], [-0.135, 0.13], [-0.145, 0.13], [-0.15, 0.11]], BRASS, { seg: 14 });
    upLathe(B, [[-0.15, 0.104], [-0.2, 0.118], [-0.34, 0.118], [-0.4, 0.096]], GLASS, { seg: 14 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26; B.tube([Math.cos(a) * 0.122, Math.sin(a) * 0.122, -0.145], [Math.cos(a) * 0.122, Math.sin(a) * 0.122, -0.4], 0.009, 0.009, BRASS, { seg: 4 }); }
    B.tor([0, 0, -0.148], 0.112, 0.012, BRASS, { seg: 14, rseg: 4 }); B.tor([0, 0, -0.4], 0.1, 0.012, BRASS, { seg: 14, rseg: 4 });
    upLathe(B, [[-0.4, 0.1], [-0.43, 0.08], [-0.46, 0.035], [-0.48, 0.0]], BRASS, { seg: 12 }); B.sph([0, 0, -0.5], 0.02, BRASS, 6);
    return { body: B.done() }; }
  /* ---- the lift cage (hung from its ring at the origin): an iron dome, a ring of bars, a plank floor, a crate and a sack inside ---- */
  function cageMesh(q) { const B = GLM.builder(q), R = 0.36, H = 0.9;
    B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0.02]); B.tor([0, 0, 0], 0.06, 0.016, IRON, { seg: 10, rseg: 4 }); B.pop();
    upLathe(B, [[-0.03, 0.02], [-0.07, 0.16], [-0.12, 0.29], [-0.16, R + 0.01]], IRON, { seg: 16 });
    for (const z of [-0.16, -0.5, -H]) B.tor([0, 0, z], R, 0.018, IRON, { seg: 20, rseg: 4 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.tube([Math.cos(a) * R, Math.sin(a) * R, -0.16], [Math.cos(a) * R, Math.sin(a) * R, -H], 0.011, 0.011, IRON, { seg: 4, cap0: false, cap1: false }); }
    B.ell([0, 0, -H - 0.02], [R + 0.02, R + 0.02, 0.035], BOARD, { seg: 18, rings: 4 });
    B.box([0.08, 0.06, -H + 0.14], [0.13, 0.12, 0.12], 0.015, BOARD); B.ell([-0.13, -0.06, -H + 0.12], [0.1, 0.09, 0.12], SACK, { seg: 10, rings: 6 });
    return { body: B.done() }; }
  /* ---- the crane (its post's foot at the origin, the arm out along +x) ---- */
  function craneMesh(q) { const B = GLM.builder(q), PH = 1.35, AL = 1.35;
    B.box([0, 0, 0.04], [0.2, 0.2, 0.04], 0.015, BEAM); for (const s of [-1, 1]) for (const t of [-1, 1]) B.sph([s * 0.14, t * 0.14, 0.09], 0.025, IRON, 6);
    B.box([0, 0, PH / 2], [0.065, 0.065, PH / 2], 0.012, BEAM); B.box([AL / 2 - 0.1, 0, PH + 0.05], [AL / 2 + 0.15, 0.055, 0.055], 0.012, BEAM);
    B.tube([0.03, 0, PH * 0.62], [AL * 0.45, 0, PH + 0.01], 0.032, 0.032, BEAM, { seg: 6 });
    for (const z of [PH * 0.62, PH + 0.05]) B.box([0, 0, z], [0.08, 0.08, 0.04], 0.008, IRON);
    B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [AL - 0.02, 0, PH - 0.03]); B.tor([0, 0, 0], 0.1, 0.025, IRON, { seg: 14, rseg: 4 }); B.pop(); B.tube([AL - 0.02, -0.07, PH - 0.03], [AL - 0.02, 0.07, PH - 0.03], 0.02, 0.02, IRON, { seg: 5 });
    B.tube([0.16, -0.12, 0.32], [0.16, 0.12, 0.32], 0.1, 0.1, IRON, { seg: 10 }); B.tube([0.16, -0.11, 0.32], [0.16, 0.11, 0.32], 0.112, 0.112, ROPE, { seg: 10, cap0: false, cap1: false });
    B.tube([0.2, 0, 0.42], [AL - 0.05, 0, PH + 0.06], 0.016, 0.016, ROPE, { seg: 5 });
    B.box([-0.2, 0, PH + 0.0], [0.1, 0.09, 0.1], 0.015, IRON);
    return { body: B.done() }; }
  /* ---- a market stall (its back on the rim at the origin, its counter toward +y) ---- */
  function stallMesh(q, v) { const B = GLM.builder(q), W = 0.72;
    B.box([0, 0.38, 0.3], [W, 0.22, 0.3], 0.02, BOARD); B.box([0, 0.38, 0.62], [W + 0.05, 0.27, 0.03], 0.012, BEAM);
    for (const s of [-1, 1]) { B.box([s * (W + 0.02), 0.04, 0.72], [0.04, 0.04, 0.72], 0.01, BEAM); B.box([s * (W + 0.02), 0.66, 0.55], [0.04, 0.04, 0.55], 0.01, BEAM); }
    slab(B, [0, 0.42, 1.28], [1, 0, 0], vnrm([0, 1, -0.42]), [W + 0.14, 0.5, 0.02], 0.008, CANVAS);
    for (let i = 0; i < 7; i++) { const x = -W - 0.08 + i * (2 * W + 0.16) / 6; B.ell([x, 0.88, 1.08], [0.06, 0.02, 0.06], CANVAS, { seg: 8, rings: 4, th0: PI / 2, th1: PI }); }
    for (const s of [-1, 1]) { const x0 = s * 0.38; B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [x0, 0.4, 0.65]); upLathe(B, [[0.0, 0.0], [0.01, 0.12], [0.1, 0.2], [0.13, 0.21]], SACK, { seg: 12 }); B.pop();
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + s, x = x0 + Math.cos(a) * 0.07, y = 0.4 + Math.sin(a) * 0.06; B.push(vnrm([Math.cos(a + 1.2), Math.sin(a + 1.2), 0.15]), vnrm([-Math.sin(a + 1.2), Math.cos(a + 1.2), 0]), [0, 0, 1], [x, y, 0.79]); B.ell([0, 0, 0], [0.17, 0.05, 0.04], FISH, { seg: 10, rings: 5 }); B.pop(); } }
    for (let i = 0; i < 3; i++) { const x = -0.5 + i * 0.5; B.tube([x, 0.9, 1.07], [x, 0.9, 0.9], 0.007, 0.007, ROPE, { seg: 4 }); B.ell([x, 0.9, 0.78], [0.03, 0.045, 0.12], FISH, { seg: 8, rings: 5 }); }
    if (v) { B.box([W + 0.32, 0.3, 0.18], [0.18, 0.16, 0.18], 0.015, BOARD); upLathe(B, [[0, 0], [0.02, 0.16], [0.28, 0.17]], BEAM, { seg: 12 }); } else { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [-W - 0.3, 0.35, 0]); upLathe(B, [[0, 0.12], [0.06, 0.18], [0.36, 0.19], [0.4, 0.17]], BEAM, { seg: 14 }); B.pop(); }
    return { body: B.done() }; }
  /* ---- the great bell (its crown's ring at the origin, hanging down -z): verdigris bronze, filigree bands, a ring of teeth ---- */
  function bellMesh(q) { const B = GLM.builder(q);
    upLathe(B, [[0.0, 0.0], [-0.05, 0.42], [-0.16, 0.58], [-0.3, 0.66], [-0.42, 0.68, GOLD], [-0.62, 0.7, GOLD], [-0.86, 0.73, GOLD], [-0.88, 0.73], [-1.4, 0.79], [-1.9, 0.9], [-2.3, 1.06], [-2.52, 1.2, GOLD], [-2.72, 1.33, GOLD], [-2.75, 1.35], [-3.0, 1.5], [-3.16, 1.6], [-3.24, 1.62], [-3.3, 1.58]], BRONZE, { seg: Math.round(56 * q) });
    upLathe(B, [[-3.29, 1.55], [-3.05, 1.4], [-2.6, 1.17], [-1.9, 0.86], [-1.0, 0.66], [-0.5, 0.48], [-0.35, 0.0]], BRONZE_IN, { seg: Math.round(48 * q) });
    B.ell([0, 0, -0.62], [0.42, 0.42, 0.1], THROAT, { seg: 18, rings: 4 });
    for (const [z, R, r] of [[-0.42, 0.69, 0.035], [-0.87, 0.74, 0.035], [-2.5, 1.19, 0.04], [-2.76, 1.36, 0.045], [-3.27, 1.61, 0.06]]) B.tor([0, 0, z], R, r, z < -3 ? BRONZE : GOLD, { seg: Math.round(56 * q), rseg: 5 });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4, r = 0.86; B.push([Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [Math.cos(a) * r, Math.sin(a) * r, -1.62]); B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0, 0, 0]); B.lathe([[0.0, 0.2], [0.04, 0.2], [0.06, 0.12], [0.07, 0.0]], GOLD, { seg: 16 }); B.pop(); B.pop(); }
    const NT = 26; for (let i = 0; i < NT; i++) { const a = i / NT * TAU, big = i % 2 ? 0.68 : 1, b = [Math.cos(a) * 1.5, Math.sin(a) * 1.5, -3.22], tip = [Math.cos(a) * (1.5 - 0.22 * big), Math.sin(a) * (1.5 - 0.22 * big), -3.22 - 0.62 * big]; B.spike(b, tip, 0.11 * big, IVORY, { seg: 6 }); }
    for (const s of [0, PI / 2]) { B.push([Math.cos(s), Math.sin(s), 0], [0, 0, 1], [Math.sin(s), -Math.cos(s), 0], [0, 0, 0.2]); B.tor([0, 0, 0], 0.22, 0.07, BRONZE, { seg: 18, rseg: 6 }); B.pop(); }
    B.sph([0, 0, 0.08], 0.16, BRONZE, 12);
    B.tube([0, 0, -0.4], [0, 0, -2.55], 0.06, 0.06, IRON, { seg: 8 }); B.ell([0, 0, -2.82], [0.3, 0.3, 0.42], BRONZE, { seg: 18, rings: 10 }); B.tor([0, 0, -2.82], 0.3, 0.035, GOLD, { seg: 18, rseg: 4 });
    const out = { body: B.done() };
    const C2 = GLM.builder(q); for (const s of [-1, 1]) chain(C2, [0, 0, 0.3], [s * 0.32, 0, 1.02], 0.09, IRON); out.chains = C2.done();
    return out; }
  /* ---- clutter by the rims (its foot at the origin): a barrel, crates, a basket of fish, a coil of rope ---- */
  function clutterMesh(q, v) { const B = GLM.builder(q);
    const barrel = (x, y, h, r) => { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [x, y, 0]); upLathe(B, [[0, r * 0.82], [h * 0.25, r * 0.97], [h * 0.5, r], [h * 0.75, r * 0.97], [h, r * 0.82]], BOARD, { seg: 16 }); B.ell([0, 0, h], [r * 0.8, r * 0.8, 0.02], BEAM, { seg: 14, rings: 3 });
      for (const z of [0.12, 0.5, 0.88]) B.tor([0, 0, h * z], r * (z === 0.5 ? 1.0 : 0.92), 0.018, IRON, { seg: 16, rseg: 4 }); B.pop(); };
    const crate = (x, y, z, h, a) => { B.push([Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [x, y, z + h]); B.box([0, 0, 0], [h, h, h], 0.02, BOARD); for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.box([sx * h, sy * h, 0], [0.03, 0.03, h + 0.01], 0.008, BEAM); B.box([0, h + 0.005, 0], [h * 0.95, 0.012, 0.03], 0, BEAM); B.pop(); };
    const basket = (x, y) => { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [x, y, 0]); upLathe(B, [[0, 0.12], [0.06, 0.17], [0.2, 0.2], [0.22, 0.2]], SACK, { seg: 14 });
      for (let i = 0; i < 4; i++) { const a = i * 1.7; B.push(vnrm([Math.cos(a), Math.sin(a), 0.25]), vnrm([-Math.sin(a), Math.cos(a), 0]), [0, 0, 1], [Math.cos(a) * 0.06, Math.sin(a) * 0.05, 0.22]); B.ell([0, 0, 0], [0.16, 0.045, 0.035], FISH, { seg: 10, rings: 5 }); B.pop(); } B.pop(); };
    if (v === 0) { barrel(-0.18, 0, 0.5, 0.17); crate(0.22, 0.05, 0, 0.16, 0.3); basket(0.05, 0.32); }
    else { crate(-0.15, -0.05, 0, 0.19, -0.2); crate(-0.12, -0.02, 0.38, 0.13, 0.5); barrel(0.28, 0.1, 0.42, 0.15); B.tor([0.05, 0.36, 0.04], 0.14, 0.04, ROPE, { seg: 16, rseg: 5 }); B.tor([0.05, 0.36, 0.1], 0.11, 0.035, ROPE, { seg: 16, rseg: 5 }); }
    return { body: B.done() }; }
  /* ---- the beam across the shaft the bell hangs from (centred at the origin, along x): squared timber, iron straps, two hanging lanterns' hooks ---- */
  function beamMesh(q, len) { const B = GLM.builder(q), h = len / 2;
    B.box([0, 0, 0], [h, 0.2, 0.17], 0.04, BEAM); B.box([0, 0, 0.2], [h - 0.1, 0.12, 0.05], 0.02, BEAM);
    for (let i = 0; i <= 8; i++) { const x = -h + 0.35 + i * (len - 0.7) / 8; B.box([x, 0, 0], [0.06, 0.215, 0.185], 0.01, IRON); for (const s of [-1, 1]) B.sph([x, s * 0.22, 0.06], 0.03, IRON, 6); }
    for (const s of [-1, 1]) { B.box([s * (h - 0.25), 0, -0.25], [0.12, 0.12, 0.3], 0.02, BEAM); B.tube([s * (h - 0.25), 0, -0.1], [s * (h - 1.3), 0, 0.0], 0.06, 0.05, BEAM, { seg: 6 }); }
    B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, -0.2]); B.tor([0, 0, 0], 0.22, 0.06, IRON, { seg: 14, rseg: 5 }); B.pop();
    for (const s of [-1, 1]) { const x = s * h * 0.55; B.tube([x, 0, -0.1], [x, 0, -0.4], 0.02, 0.02, IRON, { seg: 5 }); B.tube([x - 0.25, 0.22, 0.1], [x + 0.3, 0.24, 0.12], 0.03, 0.03, ROPE, { seg: 5 }); }
    return { body: B.done() }; }
  /* the models: their meshes made on first use; a pose is a list of parts with their light (glow) and an anchor table */
  const MODELS = {}, BEAM_LEN = 9.6, BELL_S = 1.8, BELL_TILT = 0.58;
  function model(name, build) { const G = { name, MESH: null, meshMs: 0, on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('R13_FEAR_SCENE ' + name + ': meshes', e); return false; } } return true; } }; MODELS[name] = G; return G; }
  const DEF = {
    house0: { G: model('house0', q => houseMesh(q, 0)), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(HV[0].head), glow: 1 }], an: { top: [0, -HV[0].d / 2, HV[0].h + HV[0].rh + 0.1], base: [0, HV[0].d / 2 + 0.22, -0.06] }, halo: v => HV[0].win.map(([x, z]) => [[x, HV[0].d / 2, z], 0.42, C.LAMP, 0.4]) },
    house1: { G: model('house1', q => houseMesh(q, 1)), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(HV[1].head), glow: 1 }], an: { top: [0, -HV[1].d / 2, HV[1].h + HV[1].rh + 0.1], base: [0, HV[1].d / 2 + 0.22, -0.06] }, halo: () => HV[1].win.map(([x, z]) => [[x, HV[1].d / 2, z], 0.42, C.LAMP, 0.4]) },
    house2: { G: model('house2', q => houseMesh(q, 2)), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(HV[2].head), glow: 1 }], an: { top: [0, -HV[2].d / 2, HV[2].h + HV[2].rh + 0.1], base: [0, HV[2].d / 2 + 0.5, -0.06] }, halo: () => HV[2].win.map(([x, z]) => [[x, HV[2].d / 2, z], 0.4, C.LAMP, 0.4]) },
    lantern: { G: model('lantern', lanternMesh), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(0.3), glow: 1 }], an: { hook: [0, 0, 0], light: [0, 0, -0.27] }, halo: () => [[[0, 0, -0.27], 0.28, C.LAMP_HI, 0.5]] },
    cage: { G: model('cage', cageMesh), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(0.35) }], an: { hook: [0, 0, 0.06] } },
    crane: { G: model('crane', craneMesh), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(-0.32) }], an: { foot: [0, 0, 0], tip: [1.33, 0, 1.3] } },
    stall0: { G: model('stall0', q => stallMesh(q, 0)), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(0.12) }], an: { back: [0, 0, 0] } },
    stall1: { G: model('stall1', q => stallMesh(q, 1)), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(-0.12) }], an: { back: [0, 0, 0] } },
    clutter0: { G: model('clutter0', q => clutterMesh(q, 0)), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(0.25) }], an: { foot: [0, 0, 0] } },
    clutter1: { G: model('clutter1', q => clutterMesh(q, 1)), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(-0.3) }], an: { foot: [0, 0, 0] } },
    beam: { G: model('beam', q => beamMesh(q, BEAM_LEN)), parts: () => [{ part: 'body', o: [0, 0, 0], R: I3(), wear: 0.5 }], an: { mid: [0, 0, 0], l: [-BEAM_LEN / 2 * 0.55, 0, -0.42], r: [BEAM_LEN / 2 * 0.55, 0, -0.42] } },
    bell: { G: model('bell', bellMesh), parts: () => { const R = mm(rotZ(0.2), rotX(BELL_TILT)), s = BELL_S; return [{ part: 'chains', o: [0, 0, 0], R: I3(), s, outline: false, wear: 0.6 }, { part: 'body', o: [0, 0, 0], R, s, glow: 1.0, wear: 0.4 }]; },
      an: { crown: [0, 0, 0], mouth: () => vmul(mv(mm(rotZ(0.2), rotX(BELL_TILT)), [0, 0, -3.1]), BELL_S) } },
  };
  /* render a model's pose once into a picture: px per model unit s; returns { cv, s, an: { name: [x, y] px } } */
  function glPic(name, s) { const D = DEF[name], G = D.G; if (!G.on()) return null;
    const list = D.parts(); let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; const P2 = p => [p[0] * s, (p[1] * GY - p[2] * ZK) * s];
    const bnd = {}; for (const it of list) { const M = G.MESH[it.part]; if (!M) continue; let b = bnd[it.part]; if (!b) { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos; for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); } b = bnd[it.part] = [[x0, y0, z0], [x1, y1, z1]]; }
      const sc = it.s || 1; for (let q = 0; q < 8; q++) { const lc = [(q & 1 ? b[1][0] : b[0][0]) * sc, (q & 2 ? b[1][1] : b[0][1]) * sc, (q & 4 ? b[1][2] : b[0][2]) * sc], w = vadd(it.o, mv(it.R, lc)), [x, y] = P2(w); bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); } }
    const pad = 4 + s * 0.04; bx0 = Math.floor(bx0 - pad); by0 = Math.floor(by0 - pad); bx1 = Math.ceil(bx1 + pad); by1 = Math.ceil(by1 + pad);
    let W = bx1 - bx0, H = by1 - by0; if (!(W > 2 && H > 2)) return null;
    if (Math.max(W, H) > GLCAP) return glPic(name, s * GLCAP / Math.max(W, H) * 0.98);
    const S = { px: [1, 0, 0], py: [0, GY, -ZK], pd: CW, cl: [2 * s / W, -2 * bx0 / W - 1, -2 * s / H, 1 + 2 * by0 / H], v: CW, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: 3.7,
      outline: cl(s * 0.016, 1, 3), outlineCol: OUTC, keep: 2 };
    const items = []; for (const it of list) { const mesh = G.MESH[it.part]; if (!mesh) continue; const R = it.R, sc = it.s || 1;
      items.push({ mesh, R0: new Float32Array([R.x[0] * sc, R.x[1] * sc, R.x[2] * sc]), R1: new Float32Array([R.y[0] * sc, R.y[1] * sc, R.y[2] * sc]), R2: new Float32Array([R.z[0] * sc, R.z[1] * sc, R.z[2] * sc]), T: new Float32Array(it.o), alpha: 1, glow: it.glow || 0, glow2: 0, spill: 0, kind: 0, wear: it.wear == null ? 0.37 : it.wear, fx: 0, outline: it.outline }); }
    const cvs = GLM.render(W, H, S, items); if (!cvs) return null;
    const cv = mkc(W, H), g = cv.getContext('2d'); g.drawImage(cvs, 0, 0, W, H, 0, 0, W, H);
    const an = {}; for (const k in D.an) { const p = typeof D.an[k] === 'function' ? D.an[k]() : D.an[k], [x, y] = P2(p); an[k] = [x - bx0, y - by0]; }
    if (D.halo) { g.save(); g.globalCompositeOperation = 'lighter'; for (const [p, r, col, a] of D.halo()) { const R0 = list[0].R, w = mv(R0, p), [x, y] = P2(w); glow(g, x - bx0, y - by0, r * s, col, a); } g.restore(); }
    if (D.fadeTop) { g.save(); g.globalCompositeOperation = 'destination-out'; const gr = g.createLinearGradient(0, 0, 0, H * D.fadeTop); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H * D.fadeTop); g.restore(); }
    return { cv, s, an, gl: true }; }

  /* ======================= the plain 2D pictures (no WebGL): the same names, units and anchors ======================= */
  function flatPic(w, h, ox, oy, s, fn, an) { const cv = mkc(w * s, h * s), g = cv.getContext('2d'); g.translate(ox * s, oy * s); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round'; try { fn(g); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_FEAR_SCENE flat', e); }
    const A = {}; for (const k in an) A[k] = [(ox + an[k][0]) * s, (oy + an[k][1]) * s]; return { cv, s, an: A, gl: false }; }
  const ink = (g, w) => { g.strokeStyle = 'rgba(20,10,24,.85)'; g.lineWidth = w || 0.035; g.stroke(); };
  const vg = (g, y0, y1, a, b) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
  function flatHouse(v, s) { const P = HV[v], w = P.w, hz = P.h * ZK, rz = P.rh * ZK, dy = P.d * GY;
    return flatPic(w + 1.2, hz + rz + dy + 1.6, w / 2 + 0.6, hz + rz + 0.35, s, g => {
      g.strokeStyle = '#2A1810'; g.lineWidth = 0.06; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * w / 2, dy * 0.5); g.lineTo(sx * w * 0.3, dy * 0.5 + 0.85); g.stroke(); }
      g.fillStyle = '#3A2A22'; g.fillRect(-w / 2 - 0.15, 0, w + 0.3, dy * 0.5 + 0.08);
      g.beginPath(); g.rect(-w / 2, -hz, w, hz); g.fillStyle = vg(g, -hz, 0, '#6A5040', '#3A2820'); g.fill(); ink(g);
      g.strokeStyle = 'rgba(20,10,8,.45)'; g.lineWidth = 0.015; for (let y = -hz + 0.1; y < 0; y += 0.12) { g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke(); }
      for (const [x, z] of P.win) { g.fillStyle = '#FFB45A'; g.fillRect(x - 0.13, -z * ZK - 0.12, 0.26, 0.24); g.strokeStyle = '#2A1810'; g.lineWidth = 0.035; g.strokeRect(x - 0.13, -z * ZK - 0.12, 0.26, 0.24); g.beginPath(); g.moveTo(x, -z * ZK - 0.12); g.lineTo(x, -z * ZK + 0.12); g.moveTo(x - 0.13, -z * ZK); g.lineTo(x + 0.13, -z * ZK); g.stroke(); }
      g.fillStyle = '#140C10'; g.fillRect(P.door - 0.15, -0.45, 0.3, 0.45);
      g.beginPath(); g.moveTo(-w / 2 - P.oh, -hz + 0.05); g.lineTo(0, -hz - rz - 0.1); g.lineTo(w / 2 + P.oh, -hz + 0.05); g.lineTo(w / 2 + P.oh, -hz + 0.2); g.lineTo(-w / 2 - P.oh, -hz + 0.2); g.closePath(); g.fillStyle = vg(g, -hz - rz, -hz + 0.2, '#4A3C48', '#2A2028'); g.fill(); ink(g);
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 0.012; for (let i = 1; i < 4; i++) { const y = -hz - rz + (rz + 0.2) * i / 4; g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke(); }
      g.globalCompositeOperation = 'lighter'; for (const [x, z] of P.win) glow(g, x, -z * ZK, 0.4, C.LAMP, 0.35); },
      { top: [0, -hz - rz - 0.12], base: [0, dy * 0.5] }); }
  function flatLantern(s) { return flatPic(0.5, 0.6, 0.25, 0.05, s, g => { g.strokeStyle = '#B08A4A'; g.lineWidth = 0.02; g.beginPath(); g.arc(0, 0.01, 0.03, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(-0.02, 0.04); g.lineTo(-0.12, 0.1); g.lineTo(0.12, 0.1); g.lineTo(0.02, 0.04); g.closePath(); g.fillStyle = '#8A6A3A'; g.fill(); ink(g, 0.015);
      g.fillStyle = '#FFC070'; g.fillRect(-0.09, 0.1, 0.18, 0.2); g.strokeStyle = '#6A4A2A'; g.lineWidth = 0.02; g.strokeRect(-0.09, 0.1, 0.18, 0.2); g.beginPath(); g.moveTo(0, 0.1); g.lineTo(0, 0.3); g.stroke();
      g.fillStyle = '#8A6A3A'; g.beginPath(); g.moveTo(-0.08, 0.3); g.lineTo(0.08, 0.3); g.lineTo(0, 0.36); g.closePath(); g.fill(); g.globalCompositeOperation = 'lighter'; glow(g, 0, 0.2, 0.2, C.LAMP_HI, 0.5); }, { hook: [0, 0], light: [0, 0.2] }); }
  function flatCage(s) { return flatPic(0.9, 1.1, 0.45, 0.06, s, g => { g.strokeStyle = '#2A2228'; g.lineWidth = 0.025; for (let i = 0; i <= 8; i++) { const x = -0.34 + i * 0.085; g.beginPath(); g.moveTo(x, 0.14); g.lineTo(x, 0.74); g.stroke(); }
      g.beginPath(); g.ellipse(0, 0.14, 0.36, 0.08, 0, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-0.36, 0.14); g.quadraticCurveTo(0, -0.12, 0.36, 0.14); g.fillStyle = '#2A2228'; g.fill(); g.fillStyle = '#5A4030'; g.beginPath(); g.ellipse(0, 0.76, 0.38, 0.08, 0, 0, TAU); g.fill(); ink(g, 0.02);
      g.fillStyle = '#6A4A36'; g.fillRect(-0.05, 0.56, 0.2, 0.18); }, { hook: [0, 0] }); }
  function flatCrane(s) { const PH = 1.35 * ZK, AL = 1.35; return flatPic(2.0, 1.4, 0.35, 1.15, s, g => { g.fillStyle = '#3A2418'; g.fillRect(-0.06, -PH, 0.12, PH); g.fillRect(-0.15, -PH - 0.08, AL + 0.2, 0.1); g.strokeStyle = '#3A2418'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, -PH * 0.62); g.lineTo(AL * 0.45, -PH); g.stroke();
      g.strokeStyle = '#222'; g.lineWidth = 0.03; g.beginPath(); g.arc(AL - 0.02, -PH + 0.02, 0.07, 0, TAU); g.stroke(); g.fillStyle = '#4A3A30'; g.fillRect(-0.18, -0.06, 0.36, 0.08); }, { foot: [0, 0], tip: [AL - 0.02, -PH + 0.05] }); }
  function flatStall(v, s) { return flatPic(2.2, 1.8, 1.1, 1.2, s, g => { const W = 0.72; g.fillStyle = '#3A2418'; for (const sx of [-1, 1]) g.fillRect(sx * (W + 0.02) - 0.03, -1.0, 0.06, 1.0 + 0.45);
      g.fillStyle = vg(g, 0, 0.5, '#6A4A36', '#3A2418'); g.fillRect(-W, 0.05, 2 * W, 0.42); ink(g, 0.025);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#EDE2CF' : '#B81E2A'; g.beginPath(); const x0 = -W - 0.1 + i * (2 * W + 0.2) / 6; g.moveTo(x0, -0.95); g.lineTo(x0 + (2 * W + 0.2) / 6, -0.95); g.lineTo(x0 + (2 * W + 0.2) / 6, -0.6); g.lineTo(x0, -0.6); g.closePath(); g.fill(); }
      g.fillStyle = '#C8D0DA'; for (const sx of [-0.38, 0.38]) { g.beginPath(); g.ellipse(sx, 0.08, 0.16, 0.06, 0, 0, TAU); g.fill(); } }, { back: [0, 0] }); }
  function flatClutter(v, s) { return flatPic(1.2, 1.0, 0.6, 0.75, s, g => { g.fillStyle = '#5A4030'; g.fillRect(-0.32, -0.36, 0.28, 0.36); ink(g, 0.025); g.fillStyle = '#6A4A36'; g.beginPath(); g.ellipse(0.2, -0.2, 0.16, 0.22, 0, 0, TAU); g.fill(); ink(g, 0.025); g.strokeStyle = '#222'; g.lineWidth = 0.02; g.beginPath(); g.moveTo(0.05, -0.3); g.lineTo(0.35, -0.3); g.moveTo(0.05, -0.1); g.lineTo(0.35, -0.1); g.stroke(); if (v) { g.strokeStyle = C.ROPE; g.lineWidth = 0.04; g.beginPath(); g.ellipse(0, 0.1, 0.14, 0.06, 0, 0, TAU); g.stroke(); } }, { foot: [0, 0] }); }
  const FLAT = { clutter0: s => flatClutter(0, s), clutter1: s => flatClutter(1, s), house0: s => flatHouse(0, s), house1: s => flatHouse(1, s), house2: s => flatHouse(2, s), lantern: flatLantern, cage: flatCage, crane: flatCrane, stall0: s => flatStall(0, s), stall1: s => flatStall(1, s) };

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
    try { if (gl) { q = glPic(name, b); if (q) STATS.gl++; } } catch (e) { failed(); q = null; if (typeof console !== 'undefined') console.warn('R13_FEAR_SCENE ' + name, e); }
    if (!q && p) return p;
    if (!q && FLAT[name]) { q = FLAT[name](b); STATS.flat++; }
    for (const k of [...PIC.keys()]) if (k.startsWith(name + '|')) { const o = PIC.get(k); if (o && o.cv && o !== q) o.cv.width = o.cv.height = 1; PIC.delete(k); }
    if (q) { q.t = nowMs(); HAVE[name] = { b }; } PIC.set(key, q || null); STATS.pics++; const ms = nowMs() - t0; STATS.bakeMs += ms; (STATS.log = STATS.log || []).length < 40 && STATS.log.push(name + ':' + b + ':' + Math.round(ms) + (q && q.gl ? 'g' : 'f'));
    if (name === 'bell') STATS.bell = q ? (q.gl ? 'gl' : 'flat') : 'none'; return q || null; }
  /* lay a picture down: its anchor at (X, Y), turned by rot, mirrored by fl, the tile T px wide */
  function lay(c, p, an, X, Y, T, rot, fl, alpha) { if (!p) return; const A = p.an[an] || [0, 0], k = T / p.s; c.save(); c.translate(X, Y); if (rot) c.rotate(rot); if (fl) c.scale(-1, 1); if (alpha != null) c.globalAlpha = alpha;
    c.drawImage(p.cv, -A[0] * k, -A[1] * k, p.cv.width * k, p.cv.height * k); c.restore(); STATS.drawn++; }

  /* ======================= THE DUSK: the backdrop seen through the gaps ======================= */
  const SKY = { key: '', grad: null, stars: null, cloud: null, cloudFar: null, spires: null, ring: null };
  function skyGrad() { if (SKY.grad) return SKY.grad; const cv = mkc(4, 512), g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
    [[0, '#0C0720'], [0.28, '#1A0E36'], [0.55, '#2C174C'], [0.74, '#3C1C5E'], [0.87, '#521F62'], [0.95, '#6E2458'], [1, '#8A2A4E']].forEach(([u, col]) => gr.addColorStop(u, col)); g.fillStyle = gr; g.fillRect(0, 0, 4, 512); return (SKY.grad = cv); }
  /* far stars on a wrapping tile (S css px painted at q) */
  function paintStars(q) { const S = 512, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(1313); g.scale(q, q);
    for (let i = 0; i < 150; i++) { const x = R() * S, y = R() * S, b = R(), r = b > 0.94 ? 1.3 : b > 0.7 ? 0.85 : 0.55, col = R() < 0.2 ? '#FFC8E8' : R() < 0.3 ? '#C8B8FF' : '#F4EEFF';
      for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy; if (X < -4 || Y < -4 || X > S + 4 || Y > S + 4) continue; g.globalAlpha = 0.25 + b * 0.7; g.fillStyle = col; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill();
        if (b > 0.965) { g.globalAlpha = 0.5; g.strokeStyle = col; g.lineWidth = 0.5; g.beginPath(); g.moveTo(X - 4, Y); g.lineTo(X + 4, Y); g.moveTo(X, Y - 4); g.lineTo(X, Y + 4); g.stroke(); } } }
    g.globalAlpha = 1; return cv; }
  /* a wrapping tile of violet cloud seen from above (puffs lit from the upper left, their under-rims red from the glow below) */
  function paintClouds(q, seed, dark, stars) { const S = 1024, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(seed); if (stars) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.drawImage(stars, i * S * q / 2, j * S * q / 2, S * q / 2, S * q / 2); g.scale(q, q);
    const puff = (x, y, r, a) => { for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy; if (X < -r || Y < -r || X > S + r || Y > S + r) continue;
      let gr = g.createRadialGradient(X + r * 0.25, Y + r * 0.3, r * 0.2, X, Y, r); gr.addColorStop(0, rgba(dark ? '#6A2A5A' : '#B04A72', a * 0.45)); gr.addColorStop(1, rgba('#3A1A4A', 0)); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2);
      gr = g.createRadialGradient(X - r * 0.28, Y - r * 0.3, r * 0.05, X - r * 0.05, Y - r * 0.05, r * 0.95); gr.addColorStop(0, rgba(dark ? '#6A52A0' : '#B9A2EC', a * 0.9)); gr.addColorStop(0.45, rgba(dark ? '#3A2460' : '#5E3C8E', a * 0.8)); gr.addColorStop(1, rgba('#2A1840', 0)); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); } };
    if (dark) for (let i = 0; i < 5; i++) { const x = R() * S, y = R() * S, r = 180 + R() * 160; for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, rgba(i % 2 ? '#B02C50' : '#7A2A8A', 0.26)); gr.addColorStop(1, rgba('#5A1A4A', 0)); g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } }
    const N = dark ? 9 : 7; for (let i = 0; i < N; i++) { const cx = R() * S, cy = R() * S, len = 160 + R() * 260, ang = -0.25 + R() * 0.5, n = 10 + Math.floor(R() * 12);
      for (let j = 0; j < n; j++) { const u = j / (n - 1) - 0.5, bulge = Math.cos(u * PI), r = (22 + R() * 34) * (0.55 + 0.7 * bulge); puff(cx + Math.cos(ang) * u * len + (R() - 0.5) * 30, cy + Math.sin(ang) * u * len + (R() - 0.5) * 26 * bulge, r, 0.55 + R() * 0.35); } }
    return cv; }
  /* the far town below, seen from above through the haze: dark knots of rock with roofs and lit windows, strings of lanterns
     sagging between them (a wrapping tile; drawn at its own depth) */
  function paintSpires(q) { const S = 768, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(77); g.scale(q, q);
    const at = (fn, x, y, r) => { for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy; if (X < -r || Y < -r || X > S + r || Y > S + r) continue; fn(X, Y); } };
    const sp = []; for (let i = 0; i < 40 && sp.length < 7; i++) { const x = R() * S, y = R() * S, r = 26 + R() * 34; if (sp.some(([a, b2, c2]) => Math.hypot(a - x, b2 - y) < c2 + r + 60)) continue; sp.push([x, y, r]); }
    // the lantern strings first (under the knots)
    for (let i = 0; i < sp.length; i++) { const [a, b2] = sp[i], [c2, d] = sp[(i + 1) % sp.length]; if (Math.hypot(a - c2, b2 - d) > 330) continue;
      at((X, Y) => { const dx = c2 - a, dy = d - b2; g.strokeStyle = 'rgba(200,180,210,.14)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + dx / 2, Y + dy / 2 + 24, X + dx, Y + dy); g.stroke();
        for (let k = 1; k < 9; k++) { const u = k / 9, px2 = X + dx * u, py = Y + dy * u + 24 * 2 * u * (1 - u); glow(g, px2, py, 5, C.LAMP, 0.55); g.globalAlpha = 1; } }, a, b2, 400); }
    for (const [x, y, r] of sp) at((X, Y) => { const gr = g.createRadialGradient(X - r * 0.2, Y - r * 0.25, r * 0.1, X, Y, r); gr.addColorStop(0, 'rgba(46,32,62,.95)'); gr.addColorStop(0.7, 'rgba(24,14,34,.9)'); gr.addColorStop(1, 'rgba(24,14,34,0)'); g.fillStyle = gr; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill();
      const Rr = rnd(Math.round(x * 7 + y)); const m = 5 + Math.floor(Rr() * 6); for (let i = 0; i < m; i++) { const a = Rr() * TAU, dd = r * 0.62 * Math.sqrt(Rr()), hx2 = X + Math.cos(a) * dd, hy = Y + Math.sin(a) * dd * 0.85, hw = 5 + Rr() * 6;
        g.fillStyle = '#1C1218'; g.fillRect(hx2 - hw / 2, hy - hw * 0.3, hw, hw * 0.6); g.fillStyle = '#3A2830'; g.beginPath(); g.moveTo(hx2 - hw * 0.62, hy - hw * 0.28); g.lineTo(hx2, hy - hw * 0.72); g.lineTo(hx2 + hw * 0.62, hy - hw * 0.28); g.closePath(); g.fill();
        if (Rr() < 0.75) { g.fillStyle = Rr() < 0.8 ? '#FFB45A' : '#FF6A4A'; g.fillRect(hx2 - 1, hy - 0.5, 1.8, 1.8); glow(g, hx2, hy, 6, C.LAMP, 0.35); g.globalAlpha = 1; } } }, x, y, r);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(80,46,120,.28)'; g.fillRect(0, 0, S, S);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; return cv; }
  /* one ring of the shaft's spiral walkway seen from above (radius 1 = 128 px): radial boards, a rope rail, lanterns */
  function paintRing(q) { const S = 300, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(5); g.scale(q, q); const c = S / 2, r0 = 128, r1 = 104;
    g.beginPath(); g.arc(c, c, r0, 0, TAU); g.arc(c, c, r1, 0, TAU, true); g.fillStyle = '#4A3428'; g.fill('evenodd');
    g.strokeStyle = 'rgba(20,10,6,.6)'; g.lineWidth = 0.8; for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; g.beginPath(); g.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.lineTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.stroke(); }
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; g.fillStyle = `rgba(${R() < 0.5 ? '255,220,180' : '0,0,0'},${0.05 + R() * 0.08})`; g.beginPath(); g.arc(c, c, r0, a, a + TAU / 48); g.arc(c, c, r1, a + TAU / 48, a, true); g.fill(); }
    g.strokeStyle = 'rgba(232,224,204,.55)'; g.lineWidth = 1.2; g.beginPath(); g.arc(c, c, r1 + 3, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(10,4,12,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(c, c, r0, 0, TAU); g.stroke();
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.13, x = c + Math.cos(a) * (r1 + 6), y = c + Math.sin(a) * (r1 + 6); glow(g, x, y, 10, C.LAMP, 0.7); g.globalAlpha = 1; g.fillStyle = '#FFE0A0'; g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-over'; const dk = g.createRadialGradient(c, c, r1 * 0.3, c, c, r1 + 2); dk.addColorStop(0, 'rgba(8,3,12,0)'); dk.addColorStop(1, 'rgba(8,3,12,.45)'); g.fillStyle = dk; g.beginPath(); g.arc(c, c, r1 + 2, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-over'; return cv; }
  /* the sky's tiles are painted at the sky buffer's own sharpness (kb), so each is copied 1:1 every frame (no scaling) */
  function skyPics(kb, k) { const q = cl(Math.round(kb * 4) / 4, 0.5, 1.5), qr = cl(Math.round(k * 2) / 2, 1, 1.5), key = 'q' + q + '|' + qr + (lowFx() ? 'l' : '');
    if (SKY.key === key && SKY.cloudFar) return SKY; const t0 = nowMs();
    for (const n of ['stars', 'cloud', 'cloudFar', 'spires', 'ring']) { if (SKY[n]) SKY[n].width = SKY[n].height = 1; SKY[n] = null; }
    const stars = paintStars(q); SKY.cloudFar = paintClouds(q, 909, true, stars); stars.width = stars.height = 1;
    SKY.cloud = lowFx() ? null : paintClouds(q * 0.6, 4242, false); SKY.spires = lowFx() ? null : paintSpires(q); SKY.ring = paintRing(qr); SKY.key = key;
    STATS.sky++; STATS.skyMs += nowMs() - t0; return SKY; }
  /* cover the rect (x0, y0, w, h) with a wrapping picture of css size S (scale sc), its origin shifted by (ox, oy) */
  function wrapLay(c, cv, S, ox, oy, x0, y0, w, h) { const sx = ((ox % S) + S) % S - S, sy = ((oy % S) + S) % S - S; for (let y = y0 + ((sy - y0) % S + S) % S - S; y < y0 + h; y += S) for (let x = x0 + ((sx - x0) % S + S) % S - S; x < x0 + w; x += S) c.drawImage(cv, x, y, S, S); }
  /* the sky's layers are soft: they are laid into a buffer at half the screen's sharpness, which is laid on the screen once */
  let SBUF = null;
  function skyBack(c, o) { const W = o.W, H = o.H, t = calm() ? 0 : o.t || 0, k = kOf(c), wx = o.wx || 0, wy = o.wy || 0;
    const rolled = (() => { const m = c.getTransform ? c.getTransform() : null; return !!(m && (Math.abs(m.b) > 1e-4 || Math.abs(m.c) > 1e-4)); })();
    const R = rolled ? Math.hypot(W, H) / 2 + 2 : 0, x0 = rolled ? W / 2 - R : 0, y0 = rolled ? H / 2 - R : 0, w = rolled ? R * 2 : W, h = rolled ? R * 2 : H;
    const kb = win('__R13_SKYFULL') === 1 ? k : Math.max(0.5, k * 0.5), bw = Math.ceil(w * kb), bh = Math.ceil(h * kb), P = skyPics(kb, k);
    if (!SBUF || SBUF.width < bw || SBUF.height < bh || SBUF.width * SBUF.height > bw * bh * 2.2) { if (SBUF) SBUF.width = SBUF.height = 1; SBUF = mkc(bw, bh); }
    const g = SBUF.getContext('2d'); if (!g) return; g.setTransform(kb, 0, 0, kb, -x0 * kb, -y0 * kb); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true;
    // the sky: violet to a red glow at the foot of the view (turning with the camera: below is always toward the foot)
    g.drawImage(skyGrad(), 0, 0, 4, 512, x0, y0, w, h);
    // (R13 Fear city) the folded city (20zzm3c): the town going on past the walks on every side, ring after ring into the haze; it
    // takes the place of the far town below, its tunnel's back in place of the sky's gradient, the far cloud a thin veil in it
    const CT = typeof R13_FEAR_CITY !== 'undefined' ? R13_FEAR_CITY : null, co = CT ? { W, H, x0, y0, w, h, wx, wy, T: o.T, kb, t } : null, city = !!(CT && CT.prep(co));
    if (city) CT.base(g, co);
    // the far cloud deck (with the stars above it and the red glow under it), the far town, the near cloud (each its own depth; the wind from the east)
    if (city) g.globalAlpha = 0.32; wrapLay(g, P.cloudFar, 1024, -wx * 0.12 - t * 3.2, -wy * 0.12, x0, y0, w, h); g.globalAlpha = 1;
    if (city) CT.draw(g, co); else if (P.spires) wrapLay(g, P.spires, 768, -wx * 0.3, -wy * 0.3 + 200, x0, y0, w, h);
    // (R13 AU) the orange aurora (20zzm1a) rolling in the depth among the far streets, behind the near storm cloud
    if (typeof R13_AURORA !== 'undefined') { const XM = LIVE && LIVE.X && LIVE.X.M; R13_AURORA.draw(g, { W, H, x0, y0, w, h, wx, wy, T: o.T, t, mx: XM ? XM.MW / 2 : null, my: XM ? XM.MH / 2 : null }, 'fear'); }
    if (P.cloud) { g.globalAlpha = city ? 0.3 : 0.55; wrapLay(g, P.cloud, 1100, -wx * 0.48 - t * 7.5 + 300, -wy * 0.48 + 400, x0, y0, w, h); g.globalAlpha = 1; }
    c.save(); c.imageSmoothingEnabled = true; c.drawImage(SBUF, 0, 0, bw, bh, x0, y0, w, h); c.restore(); }

  /* ======================= the town's layout (from the stage's map, once a stage) ======================= */
  let LIVE = null;
  const DIR = [[0, 1], [-1, 0], [0, -1], [1, 0]];   // (a surface's local down for q = 0..3: its angle q * PI/2)
  function layout(X, o) { const M = X.M, G = M.G, MW = M.MW, MH = M.MH, TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
    const gapAt = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || G[y * MW + x] === TG, floorAt = (x, y) => !gapAt(x, y) && G[y * MW + x] !== TS;
    const qOf = (x, y) => ((Math.round((o.surfAt(x + 0.5, y + 0.5) || 0) / (PI / 2)) % 4) + 4) % 4;
    const bell = o.bell, pads = o.pads || [], guard = o.guard, L = { houses: [], lanterns: [], cranes: [], stalls: [], faces: [], ropes: [], vane: null };
    const nearPad = (x, y, r) => pads.some(p => Math.hypot(p.x - x, p.y - y) < r);
    const rims = []; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { if (!floorAt(x, y)) continue; const isB = G[y * MW + x] === TB, q = qOf(x, y);
      if (gapAt(x, y + 1) && !isB) L.faces.push({ x, y, v: hash(x, y, 5) });
      if (isB) continue;
      for (let s = 0; s < 4; s++) { const d = DIR[(q + s) % 4]; if (!gapAt(x + d[0], y + d[1])) continue; rims.push({ x, y, q, side: s, d, h: hash(x, y, 11 + s) }); } }   // (side 0 its local down, 1 left, 2 up, 3 right)
    const clear = (x, y, d, n, wide) => { const p = [-d[1], d[0]]; for (let i = 1; i <= n; i++) for (let j = -wide; j <= wide; j++) if (!gapAt(x + d[0] * i + p[0] * j, y + d[1] * i + p[1] * j)) return false; return true; };
    const far = (list, x, y, r) => list.every(it => Math.hypot(it.x - x, it.y - y) >= r);
    const order = rims.slice().sort((a, b) => a.h - b.h);
    const dB = (x, y) => bell ? Math.hypot(x + 0.5 - bell.x, y + 0.5 - bell.y) : 99, dG = (x, y) => guard ? Math.hypot(x + 0.5 - guard.x, y + 0.5 - guard.y) : 99;
    // houses: under the local-down rims (hanging), and sideways on the left and right rims
    for (const r of order) { if (r.side === 2) continue; const ex = r.x + 0.5 + r.d[0] * 0.5, ey = r.y + 0.5 + r.d[1] * 0.5;
      if (dB(r.x, r.y) < 10 || dG(r.x, r.y) < 9 || nearPad(ex, ey, 2.5)) continue;
      if (!clear(r.x, r.y, r.d, 3, 1) || !far(L.houses, ex, ey, 3.6)) continue;
      L.houses.push({ x: ex, y: ey, q: r.q, side: r.side, kind: 'house' + Math.floor(r.h * 997 % 3), rot: r.q * PI / 2 + (r.side === 1 ? -PI / 2 : r.side === 3 ? PI / 2 : 0) }); }
    // cranes and their cages: on the side rims, away from the houses
    for (const r of order) { if (r.side !== 1 && r.side !== 3) continue; const ex = r.x + 0.5 + r.d[0] * 0.5, ey = r.y + 0.5 + r.d[1] * 0.5;
      if (dB(r.x, r.y) < 10 || dG(r.x, r.y) < 9 || nearPad(ex, ey, 2.5) || L.cranes.length >= 9) continue;
      if (!clear(r.x, r.y, r.d, 3, 1) || !far(L.cranes, ex, ey, 9) || !far(L.houses, ex, ey, 3)) continue;
      L.cranes.push({ x: r.x + 0.5 + r.d[0] * 0.18, y: r.y + 0.5 + r.d[1] * 0.18, q: r.q, fl: r.side === 1, rot: r.q * PI / 2, ph: r.h * TAU, len: 1.1 + r.h * 0.8 }); }
    // lanterns: on every rim (the bell shaft's ring all round), apart
    for (const r of order) { const ex = r.x + 0.5 + r.d[0] * 0.5, ey = r.y + 0.5 + r.d[1] * 0.5; if (nearPad(ex, ey, 1.4) || dG(r.x, r.y) < 3.6) continue;
      if (!far(L.lanterns, ex, ey, dB(r.x, r.y) < 10 ? 2.6 : 3.3) || !far(L.cranes, ex, ey, 1.6)) continue;
      L.lanterns.push({ x: ex, y: ey, q: r.q, side: r.side, d: r.d, ph: r.h * TAU, sw: 0.8 + r.h * 0.5 }); }
    // the inverted market's stalls (backs to its rim)
    for (const r of order) { if (r.q !== 2 || r.side !== 2) continue; const ex = r.x + 0.5 + r.d[0] * 0.38, ey = r.y + 0.5 + r.d[1] * 0.38; if (nearPad(ex, ey, 2.2) || !far(L.stalls, ex, ey, 2.7)) continue;
      L.stalls.push({ x: ex, y: ey, q: r.q, kind: 'stall' + (L.stalls.length % 2), rot: r.q * PI / 2 }); }
    // clutter: barrels, crates, fish baskets and rope by the rims (the market's thickest), kept off the wells and the bell's walk
    L.clutter = []; for (const r of order) { if (r.side === 0 && r.q === 0) continue; const ex = r.x + 0.5 - r.d[0] * 0.05, ey = r.y + 0.5 - r.d[1] * 0.05, mk = r.q === 2;
      if (nearPad(ex, ey, 2.4) || dG(r.x, r.y) < 8 || (dB(r.x, r.y) < 10 && !mk) || !far(L.clutter, ex, ey, mk ? 2.6 : 6.5) || !far(L.stalls, ex, ey, 1.8) || !far(L.cranes, ex, ey, 2) || !far(L.lanterns, ex, ey, 0.9)) continue;
      const lu = DIR[(r.q + 2) % 4], up = r.side === 2; L.clutter.push({ x: ex + (up ? 0 : lu[0] * 0.15), y: ey + (up ? 0 : lu[1] * 0.15), q: r.q, kind: 'clutter' + Math.floor(r.h * 7 % 2), rot: r.q * PI / 2 }); }
    // ropes dangling from the hanging rims
    for (const r of order) { if (r.side !== 0 || r.h > 0.3) continue; const ex = r.x + 0.2 + r.h * 2, ey = r.y + 0.5 + r.d[1] * 0.5; if (!clear(r.x, r.y, r.d, 2, 0) || !far(L.houses, ex, ey, 1.6) || !far(L.ropes, ex, ey, 2.2)) continue;
      L.ropes.push({ x: r.x + 0.5 + r.d[0] * 0.5 + (r.h - 0.15) * 2 * r.d[1], y: r.y + 0.5 + r.d[1] * 0.5 - (r.h - 0.15) * 2 * r.d[0], q: r.q, len: 1.2 + r.h * 6, ph: r.h * 40 }); }
    if (o.roof) L.vane = { x: o.roof.x1 - 1.4, y: o.roof.y0 + 0.9 };
    STATS.houses = L.houses.length; STATS.lanterns = L.lanterns.length; STATS.cranes = L.cranes.length; STATS.stalls = L.stalls.length; STATS.faces = L.faces.length; STATS.clutter = L.clutter.length;
    return L; }

  /* ======================= per frame ======================= */
  const px = (c, T) => T * kOf(c);
  const camOf = X => { const T = X.Tz(); return { x: (X.W() / 2 - X.sx(0)) / T, y: (X.H() / 2 - X.sy(0)) / T }; };
  /* what hangs under the rims (laid in the backdrop, before the floor pictures: their lips cover it) */
  function backTown(c, o) { const Lv = LIVE; if (!Lv || !Lv.L) return; const X = Lv.X, T = X.Tz(), me = camOf(X), rr = Math.hypot(X.W(), X.H()) / 2 / T + 4, ppt = px(c, T), t = calm() ? 0 : X.g.t;
    // the bell shaft's walkways going down into the dark, ring under ring (each farther one smaller and slower)
    if (Lv.bell && Math.hypot(Lv.bell.x - me.x, Lv.bell.y - me.y) < rr + 6) { const P = SKY.ring, cx = me.x, cy = me.y, W = X.W(), H = X.H();
      if (P) { c.save(); for (const [par, a] of [[0.3, 0.25], [0.44, 0.38], [0.58, 0.55], [0.72, 0.75]]) { const Xs = W / 2 + (Lv.bell.x - cx) * T * par, Ys = H / 2 + (Lv.bell.y - cy) * T * par, r = 5.9 * T * par * 1.17;
          c.globalAlpha = a; c.drawImage(P, Xs - r, Ys - r, r * 2, r * 2); c.globalAlpha = 1; }
        const Xs = W / 2 + (Lv.bell.x - cx) * T * 0.2, Ys = H / 2 + (Lv.bell.y - cy) * T * 0.2; c.globalCompositeOperation = 'lighter'; glow(c, Xs, Ys, T * 3.2, '#E0304A', 0.45 + 0.25 * (Lv.breath ? Lv.breath() : 0)); c.restore(); } }
    for (const h of Lv.L.houses) { if (Math.abs(h.x - me.x) > rr || Math.abs(h.y - me.y) > rr) continue; const p = pic(h.kind, ppt); if (!p) continue;
      const side = h.side === 1 || h.side === 3; lay(c, p, side ? 'base' : 'top', X.sx(h.x), X.sy(h.y), T, h.rot, false); }
    c.save(); c.lineCap = 'round'; for (const r of Lv.L.ropes) { if (Math.abs(r.x - me.x) > rr || Math.abs(r.y - me.y) > rr) continue; const a = r.q * PI / 2, ca = Math.cos(a), sa = Math.sin(a), sw = Math.sin(t * 0.9 + r.ph) * 0.18, L = r.len;
      const P0 = [X.sx(r.x), X.sy(r.y)], dx = (x, y) => [P0[0] + (x * ca - y * sa) * T, P0[1] + (x * sa + y * ca) * T], m = dx(sw * 0.4, L * 0.5), e = dx(sw, L);
      c.strokeStyle = 'rgba(40,24,30,.7)'; c.lineWidth = Math.max(1.5, T * 0.07); c.beginPath(); c.moveTo(P0[0], P0[1]); c.quadraticCurveTo(m[0], m[1], e[0], e[1]); c.stroke(); c.strokeStyle = C.ROPE; c.lineWidth = Math.max(1, T * 0.04); c.stroke(); }
    c.restore(); }
  /* the town over the floor: cranes and cages, stalls, lanterns, the vane, the breath in the rock */
  function drawGround(c) { const Lv = LIVE; if (!Lv || !Lv.L || off()) return; const X = Lv.X, T = X.Tz(), me = camOf(X), pet = X.me, W = X.W(), H = X.H(), rr = Math.hypot(W, H) / 2 / T + 3, ppt = px(c, T), t = X.g.t, still = calm(), br = Lv.breath ? Lv.breath() : 0.5, woke = Lv.woke ? Lv.woke() : false;
    STATS.frames++; const vis = (x, y, m) => Math.abs(x - me.x) < rr + (m || 0) && Math.abs(y - me.y) < rr + (m || 0);
    // the breath in the cliff's joints (a red pulse laid over the faces under the rims)
    if (!lowFx() && br > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; const a = br * br * 0.75; for (const f of Lv.L.faces) { if (f.v > 0.55 || !vis(f.x, f.y)) continue; const jx = X.sx(f.x + 0.2 + f.v * 1.1), jy = X.sy(f.y + 1);
        c.globalAlpha = a; c.drawImage(veinS(), jx - T * 0.12, jy, T * 0.24, T * 0.6); } c.restore(); }
    // the cranes, their ropes and cages
    const cp = pic('crane', ppt), gp = pic('cage', ppt);
    for (const k of Lv.L.cranes) { if (!vis(k.x, k.y, 2) || !cp) continue; const Xs = X.sx(k.x), Ys = X.sy(k.y); lay(c, cp, 'foot', Xs, Ys, T, k.rot, k.fl);
      const A = cp.an.tip, F0 = cp.an.foot, kk = T / cp.s, lx = (A[0] - F0[0]) * kk * (k.fl ? -1 : 1), ly = (A[1] - F0[1]) * kk, ca = Math.cos(k.rot), sa = Math.sin(k.rot), tx = Xs + lx * ca - ly * sa, ty = Ys + lx * sa + ly * ca;
      const bob = still ? 0 : Math.sin(t * 0.35 + k.ph) * 0.35, L = (k.len + bob) * T, ex = tx - sa * L, ey = ty + ca * L;
      c.save(); c.strokeStyle = C.ROPE; c.lineWidth = Math.max(1, T * 0.035); c.beginPath(); c.moveTo(tx, ty); c.lineTo(ex, ey); c.stroke(); c.restore();
      if (gp) lay(c, gp, 'hook', ex, ey, T, k.rot, false); }
    // the market's stalls (upright on the ceiling)
    for (const s of Lv.L.stalls) { if (!vis(s.x, s.y, 2)) continue; const p = pic(s.kind, ppt); if (p) lay(c, p, 'back', X.sx(s.x), X.sy(s.y), T, s.rot, false); }
    for (const k of Lv.L.clutter) { if (!vis(k.x, k.y, 1)) continue; const p = pic(k.kind, ppt); if (p) lay(c, p, 'foot', X.sx(k.x), X.sy(k.y), T, k.rot, false); }
    // the inverted fish weathervane on the first roof
    if (Lv.L.vane && vis(Lv.L.vane.x, Lv.L.vane.y, 2)) vane(c, X.sx(Lv.L.vane.x), X.sy(Lv.L.vane.y), T, still ? 0 : t);
    // the lanterns: brackets and lampposts, the lantern swinging (gently in the wind; with the breath, toward the pet; at 200/200, toward the sea)
    const lp = pic('lantern', ppt); if (!lp) return;
    const glows = [];
    for (const L of Lv.L.lanterns) { if (!vis(L.x, L.y, 1)) continue; const a = L.q * PI / 2, ca = Math.cos(a), sa = Math.sin(a), Xe = X.sx(L.x), Ye = X.sy(L.y);
      const loc = (x, y) => [Xe + (x * ca - y * sa) * T, Ye + (x * sa + y * ca) * T];
      let hook; c.save(); c.lineCap = 'round';
      if (L.side === 0) { hook = loc(0, 0.12); c.strokeStyle = '#1A1218'; c.lineWidth = Math.max(1.5, T * 0.06); const b0 = loc(0, -0.02); c.beginPath(); c.moveTo(b0[0], b0[1]); c.lineTo(hook[0], hook[1]); c.stroke(); }
      else { const out = L.side === 1 ? -1 : L.side === 3 ? 1 : 1, base = L.side === 2 ? loc(0.32, 0.3) : loc(-out * 0.16, 0), top = L.side === 2 ? loc(0.32, -0.62) : loc(-out * 0.16, -0.88), arm = L.side === 2 ? loc(0.68, -0.62) : loc(out * 0.36, -0.88), brace = L.side === 2 ? loc(0.32, -0.38) : loc(-out * 0.16, -0.64);
        c.strokeStyle = '#140C10'; c.lineWidth = Math.max(2.5, T * 0.11); c.beginPath(); c.moveTo(base[0], base[1]); c.lineTo(top[0], top[1]); c.lineTo(arm[0], arm[1]); c.stroke();
        c.strokeStyle = '#4A3020'; c.lineWidth = Math.max(1.5, T * 0.065); c.stroke(); c.lineWidth = Math.max(1, T * 0.035); c.beginPath(); c.moveTo(brace[0], brace[1]); c.lineTo(lerp(top[0], arm[0], 0.55), lerp(top[1], arm[1], 0.55)); c.stroke(); hook = arm; }
      c.restore();
      // the swing: an idle sway; with the breath toward the pet (along the surface's own across); at the end toward the sea (east)
      const rx = woke ? 40 : pet.x - L.x, ry = woke ? 0 : pet.y - L.y, across = rx * ca + ry * sa, pull = woke ? 0.55 : 0.42 * ease((br - 0.35) / 0.65) * cl(across / 3, -1, 1);
      const ang = still ? -pull * 0.6 : Math.sin(t * L.sw + L.ph) * 0.07 - pull;
      lay(c, lp, 'hook', hook[0], hook[1], T, a + ang, false);
      const lk = lp.an.light, hk = lp.an.hook, kk = T / lp.s, ly = (lk[1] - hk[1]) * kk, gx = hook[0] - Math.sin(a + ang) * ly, gy = hook[1] + Math.cos(a + ang) * ly; glows.push(gx, gy, hash(L.x | 0, L.y | 0, 3)); }
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < glows.length; i += 3) { const f = still ? 1 : 0.85 + 0.15 * Math.sin(t * 7.3 + glows[i + 2] * 40) * Math.sin(t * 3.1 + glows[i + 2] * 9); glow(c, glows[i], glows[i + 1], T * 1.15, C.LAMP, 0.4 * f); } c.restore(); }
  let VEIN = null; function veinS() { if (VEIN) return VEIN; const cv = mkc(24, 64), g = cv.getContext('2d'), R = rnd(31); g.lineCap = 'round';
    const path = () => { g.beginPath(); let x = 12, y = 0; g.moveTo(x, y); while (y < 60) { y += 6 + R() * 8; x = cl(x + (R() - 0.5) * 8, 4, 20); g.lineTo(x, y); } };
    g.strokeStyle = 'rgba(255,40,70,.35)'; g.lineWidth = 7; path(); g.stroke(); g.strokeStyle = 'rgba(255,120,110,.95)'; g.lineWidth = 1.6; g.stroke(); return (VEIN = cv); }
  /* the inverted fish weathervane (a rod, an arrow, a silver fish hung upside down) */
  let VANE = null;
  function vane(c, X, Y, T, t) { const s = 64; if (!VANE) { VANE = mkc(s * 1.6, s * 2.2); const g = VANE.getContext('2d'); g.translate(s * 0.8, s * 2.05); g.scale(s, s); g.lineCap = 'round';
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 0, 0.18, 0.06, 0, 0, TAU); g.fill(); g.strokeStyle = '#1A1218'; g.lineWidth = 0.07; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -1.5); g.stroke(); g.strokeStyle = '#6A5A4A'; g.lineWidth = 0.035; g.stroke();
      g.strokeStyle = '#B08A4A'; g.lineWidth = 0.03; g.beginPath(); g.moveTo(-0.3, -0.75); g.lineTo(0.3, -0.75); g.moveTo(0, -1.05); g.lineTo(0, -0.45); g.stroke();
      g.fillStyle = '#E8D8B0'; g.font = 'bold 0.14px sans-serif'; g.textAlign = 'center'; g.fillText('N', 0, -1.1);
      g.save(); g.translate(0, -1.32); g.rotate(PI); g.beginPath(); g.ellipse(0, 0, 0.42, 0.13, 0, 0, TAU); const gr = g.createLinearGradient(0, -0.13, 0, 0.13); gr.addColorStop(0, '#E4EAF2'); gr.addColorStop(0.5, '#8A9AB0'); gr.addColorStop(1, '#3A4656'); g.fillStyle = gr; g.fill(); g.strokeStyle = '#1A1218'; g.lineWidth = 0.03; g.stroke();
      g.beginPath(); g.moveTo(0.38, 0); g.lineTo(0.62, -0.16); g.lineTo(0.58, 0); g.lineTo(0.62, 0.16); g.closePath(); g.fillStyle = '#6A7A90'; g.fill(); g.stroke(); g.fillStyle = '#1A1218'; g.beginPath(); g.arc(-0.27, -0.03, 0.03, 0, TAU); g.fill(); g.restore(); }
    c.save(); c.translate(X, Y); const k = T / s * 0.9; c.scale(k, k); c.drawImage(VANE, -s * 0.8, -s * 2.05); c.restore(); void t; }

  /* ---- the bell (makeFear's drawGround asks; false: it draws its own 2D bell) ---- */
  function drawBell(c, t, breath) { const Lv = LIVE; if (!Lv || off() || !Lv.bell) return false; const X = Lv.X, T = X.Tz(), p = pic('bell', px(c, T)); if (!p || !p.gl) return false;
    const sw = calm() ? 0 : Math.sin(t * 0.55) * 0.022 + Math.sin(t * 0.21) * 0.01, Xs = X.sx(Lv.bell.x + Lv.bellOff[0]), Ys = X.sy(Lv.bell.y + Lv.bellOff[1]);
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, X.sx(Lv.bell.x), X.sy(Lv.bell.y + 0.6), T * 5.2, '#8A2A6A', 0.25); c.restore();
    lay(c, p, 'crown', Xs, Ys, T, sw, false);
    const m = p.an.mouth, cr = p.an.crown, kk = T / p.s, mx = (m[0] - cr[0]) * kk, my = (m[1] - cr[1]) * kk, gx = Xs + mx * Math.cos(sw) - my * Math.sin(sw), gy = Ys + mx * Math.sin(sw) + my * Math.cos(sw);
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, gx, gy, T * 2.6, '#FF2A48', 0.18 + 0.5 * (breath || 0)); glow(c, gx, gy, T * 1.1, '#FF8A6A', 0.12 + 0.3 * (breath || 0)); c.restore();
    // the beam it hangs from, across the shaft, and two lanterns under it
    const bp = pic('beam', px(c, T)), lp = pic('lantern', px(c, T)); if (bp) { const By = Ys - 1.02 * BELL_S * ZK * T; lay(c, bp, 'mid', Xs, By, T, 0, false);
      if (lp) { const gl2 = []; for (const k of ['l', 'r']) { const A = bp.an[k], M0 = bp.an.mid, hx2 = Xs + (A[0] - M0[0]) * T / bp.s, hy = By + (A[1] - M0[1]) * T / bp.s, a = calm() ? 0 : Math.sin(t * 0.9 + (k === 'l' ? 0 : 2)) * 0.06;
          lay(c, lp, 'hook', hx2, hy, T, a, false); const L0 = lp.an.light, H0 = lp.an.hook, ly = (L0[1] - H0[1]) * T / lp.s; gl2.push(hx2 - Math.sin(a) * ly, hy + Math.cos(a) * ly); }
        c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < gl2.length; i += 2) { glow(c, gl2[i], gl2[i + 1], T * 1.3, C.LAMP, 0.35); glow(c, gl2[i], gl2[i + 1], T * 0.45, C.LAMP_HI, 0.5); } c.restore(); } }
    return true; }

  /* ======================= the floors (the biome's painters, wrapped) ======================= */
  /* board strips: 16 lanes, each a long board course 8 tiles long (staggered joints, its own boards' tones, grain, nails),
     painted once a zoom; a floor tile copies four of them. 'h' runs east-west, 'v' north-south, 'r' the first roof's slate shakes */
  const STRIP = { key: 0, h: [], v: [], r: [], b: [] };
  const TONES = ['#4E3828', '#5A4231', '#45311F', '#63493A', '#3F2E22', '#57402F', '#6A5246', '#4A3A30'];
  function paintLane(g, Lw, Lh, seed, roof) { const R = rnd(seed * 31 + 7); let x = 0; const segs = [];
    while (x < Lw - 1e-3) { const len = roof ? Lh * (1.1 + R() * 1.4) : Lh * (6 + R() * 9), e = Math.min(Lw, x + len); segs.push([x, e]); x = e; }
    for (const [a, b] of segs) { const tone = roof ? ['#3A2E3A', '#463844', '#2E2430', '#4E3E48', '#362A34'][Math.floor(R() * 5)] : TONES[Math.floor(R() * TONES.length)], salt = !roof && R() < 0.22;
      g.fillStyle = tone; g.fillRect(a, 0, b - a, Lh);
      if (salt) { g.fillStyle = 'rgba(190,184,196,.16)'; g.fillRect(a, 0, b - a, Lh); }
      if (!roof) { for (let i = 0; i < 9; i++) { const y = R() * Lh, l = (b - a) * (0.3 + R() * 0.7), x0 = a + R() * (b - a - l); g.strokeStyle = R() < 0.5 ? `rgba(20,10,6,${0.12 + R() * 0.2})` : `rgba(255,226,190,${0.05 + R() * 0.08})`; g.lineWidth = Math.max(0.5, Lh * (0.03 + R() * 0.05)); g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + l * 0.3, y + (R() - 0.5) * Lh * 0.2, x0 + l * 0.7, y + (R() - 0.5) * Lh * 0.2, x0 + l, y + (R() - 0.5) * Lh * 0.1); g.stroke(); }
        if (R() < 0.35) { const kx = a + (b - a) * (0.2 + R() * 0.6), ky = Lh * (0.3 + R() * 0.4); g.strokeStyle = 'rgba(30,16,10,.45)'; g.lineWidth = Math.max(0.5, Lh * 0.05); g.beginPath(); g.ellipse(kx, ky, Lh * 0.22, Lh * 0.12, 0, 0, TAU); g.stroke(); g.fillStyle = 'rgba(30,16,10,.5)'; g.beginPath(); g.ellipse(kx, ky, Lh * 0.08, Lh * 0.05, 0, 0, TAU); g.fill(); }
        const eg = g.createLinearGradient(a, 0, a + Lh * 1.5, 0); eg.addColorStop(0, 'rgba(210,200,200,.14)'); eg.addColorStop(1, 'rgba(210,200,200,0)'); g.fillStyle = eg; g.fillRect(a, 0, Lh * 1.5, Lh);
        g.fillStyle = 'rgba(12,6,4,.85)'; g.fillRect(a, 0, Math.max(1, Lh * 0.07), Lh);
        for (const nx of [a + Lh * 0.32, b - Lh * 0.32]) for (const ny of [Lh * 0.28, Lh * 0.72]) { g.fillStyle = '#2A140C'; g.beginPath(); g.arc(nx, ny, Math.max(0.7, Lh * 0.075), 0, TAU); g.fill(); g.fillStyle = 'rgba(200,120,80,.45)'; g.beginPath(); g.arc(nx - Lh * 0.02, ny - Lh * 0.02, Math.max(0.4, Lh * 0.035), 0, TAU); g.fill(); } }
      else { g.fillStyle = 'rgba(255,240,255,.07)'; g.fillRect(a, 0, b - a, Lh * 0.25); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(a, 0, Math.max(1, Lh * 0.06), Lh); if (R() < 0.3) { g.fillStyle = 'rgba(150,150,180,.22)'; g.beginPath(); g.arc(a + (b - a) * R(), Lh * R(), Lh * 0.22, 0, TAU); g.fill(); } } }
    // the course's long edges: a dark gap above, a light lip
    g.fillStyle = roof ? 'rgba(0,0,0,.55)' : 'rgba(10,5,4,.82)'; g.fillRect(0, roof ? Lh - Math.max(1, Lh * 0.16) : 0, Lw, Math.max(1, Lh * (roof ? 0.16 : 0.08)));
    g.fillStyle = 'rgba(255,230,200,.1)'; g.fillRect(0, roof ? 0 : Math.max(1, Lh * 0.08), Lw, Math.max(0.5, Lh * 0.06)); }
  /* a basalt column's face along the lane (the cliff wall the awning carries the pet onto): cross joints, a sheen, salt, a red seam */
  function paintBasalt(g, Lw, Lh, seed) { const R = rnd(seed * 17 + 3), base = mix('#2E2440', '#3C3050', R()); g.fillStyle = base; g.fillRect(0, 0, Lw, Lh);
    const sh = g.createLinearGradient(0, 0, 0, Lh); sh.addColorStop(0, 'rgba(160,140,200,.22)'); sh.addColorStop(0.35, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(6,2,10,.5)'); g.fillStyle = sh; g.fillRect(0, 0, Lw, Lh);
    let x = R() * Lh * 4; while (x < Lw) { g.fillStyle = 'rgba(8,4,12,.75)'; g.fillRect(x, 0, Math.max(1, Lh * 0.08), Lh); if (R() < 0.3) { g.fillStyle = 'rgba(255,60,90,.5)'; g.fillRect(x, Lh * 0.15, Math.max(1, Lh * 0.05), Lh * 0.7); } x += Lh * (3 + R() * 7); }
    for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '220,210,230' : '0,0,0'},${0.04 + R() * 0.08})`; g.fillRect(R() * Lw, R() * Lh, Lh * (1 + R() * 4), Lh * (0.1 + R() * 0.25)); }
    g.fillStyle = 'rgba(6,2,10,.85)'; g.fillRect(0, 0, Lw, Math.max(1, Lh * 0.07)); }
  function strips(ppt) { const key = Math.max(8, Math.round(ppt)); if (STRIP.key === key) return STRIP; const t0 = nowMs(); for (const n of ['h', 'v', 'r', 'b']) { for (const cv of STRIP[n]) cv.width = cv.height = 1; STRIP[n] = []; }
    const Lw = key * 8, Lh = key / 4;
    for (let i = 0; i < 16; i++) { const h = mkc(Lw, Lh), g = h.getContext('2d'); paintLane(g, Lw, Lh, i + 1, false); STRIP.h.push(h);
      const v = mkc(Lh, Lw), gv = v.getContext('2d'); gv.translate(Lh, 0); gv.rotate(PI / 2); gv.drawImage(h, 0, 0); STRIP.v.push(v); }
    for (let i = 0; i < 8; i++) { const r = mkc(Lw, Lh), g = r.getContext('2d'); paintLane(g, Lw, Lh, 100 + i, true); STRIP.r.push(r); }
    for (let i = 0; i < 8; i++) { const r = mkc(Lw, Lh), g = r.getContext('2d'); paintBasalt(g, Lw, Lh, 200 + i); STRIP.b.push(r); }
    STRIP.key = key; STATS.strips++; STATS.stripMs = (STATS.stripMs || 0) + nowMs() - t0; return STRIP; }
  const DIRC = new Map();
  function boardDir(x, y, isGap) { const k = y * 4096 + x; let d = DIRC.get(k); if (d != null) return d; let rh = 1, rv = 1;
    for (let i = 1; i < 7 && !isGap(x + i, y); i++) rh++; for (let i = 1; i < 7 && !isGap(x - i, y); i++) rh++; for (let i = 1; i < 7 && !isGap(x, y + i); i++) rv++; for (let i = 1; i < 7 && !isGap(x, y - i); i++) rv++;
    d = rv <= 3 && rh >= 4 ? 1 : 0; DIRC.set(k, d); return d; }   // (0: boards east-west, across a north-south walk and in the open; 1: north-south, across an east-west walk)
  let ROOF = null;   // the first broken roof's tiles (map coordinates), set by attach
  const isRoof = (x, y) => ROOF && x >= ROOF.x0 && x <= ROOF.x1 && y >= ROOF.y0 && y <= ROOF.y1;
  let SURF = null;   // the stage's surfAt (a wall's tiles are basalt)
  const isRock = (x, y) => { if (!SURF) return false; const a = SURF(x + 0.5, y + 0.5) || 0; return Math.abs(Math.abs(a) - PI / 2) < 0.05; };
  function floorFn(c, X, Y, T, h, h2, x, y, lw, gN, gS, gW, gE, isWall, isGap) {
    const S = strips(T * kOf(c)), roof = isRoof(x, y), rock = !roof && isRock(x, y), dir = roof || rock ? 0 : boardDir(x, y, isGap), Lh = T / 4, key = S.key;
    c.save(); c.imageSmoothingEnabled = true;
    for (let i = 0; i < 4; i++) { if (dir === 0) { const ri = y * 4 + i, lane = roof || rock ? (ri * 5 + 3) & 7 : (ri * 7 + (ri >> 3) * 3) & 15, sh = Math.floor(hash(ri, 0, 9) * 8), ax = ((x + sh) % 8 + 8) % 8;
        c.drawImage((roof ? S.r : rock ? S.b : S.h)[lane], ax * key, 0, key, key / 4, X, Y + i * Lh, T + 0.4, Lh + 0.4); }
      else { const ci = x * 4 + i, lane = (ci * 7 + (ci >> 3) * 3) & 15, sh = Math.floor(hash(ci, 1, 9) * 8), ay = ((y + sh) % 8 + 8) % 8; c.drawImage(S.v[lane], 0, ay * key, key / 4, key, X + i * Lh, Y, Lh + 0.4, T + 0.4); } }
    // weathering: a salt bloom, a dark stain, a joint the breath lights red
    const r1 = hash(x, y, 21); if (r1 < 0.22) { const gr = c.createRadialGradient(X + T * 0.5, Y + T * 0.5, 0, X + T * 0.5, Y + T * 0.5, T * 0.7); gr.addColorStop(0, r1 < 0.1 ? 'rgba(210,200,215,.12)' : 'rgba(10,4,8,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(X, Y, T, T); }
    if (!roof && hash(x, y, 23) < 0.09) { c.fillStyle = 'rgba(255,60,80,.28)'; const i = 1 + Math.floor(hash(x, y, 24) * 3); if (dir === 0) c.fillRect(X, Y + i * Lh - Math.max(0.5, T * 0.01), T, Math.max(1, T * 0.025)); else c.fillRect(X + i * Lh - Math.max(0.5, T * 0.01), Y, Math.max(1, T * 0.025), T); }
    if (roof && hash(x, y, 25) < 0.18) { c.fillStyle = 'rgba(8,3,8,.85)'; c.beginPath(); const cx = X + T * (0.25 + hash(x, y, 26) * 0.5), cy = Y + T * (0.3 + hash(x, y, 27) * 0.4); c.moveTo(cx - T * 0.18, cy - T * 0.05); c.lineTo(cx + T * 0.05, cy - T * 0.12); c.lineTo(cx + T * 0.16, cy + T * 0.04); c.lineTo(cx - T * 0.02, cy + T * 0.1); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,60,80,.35)'; c.fillRect(cx - T * 0.06, cy - T * 0.01, T * 0.12, Math.max(1, T * 0.02)); }
    // rope rails along the drops: posts, and a salt-white rope sagging between them
    const rope = (x0, y0, x1, y1, sag) => { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.strokeStyle = 'rgba(30,18,16,.55)'; c.lineWidth = Math.max(1.2, T * 0.07); c.stroke(); c.strokeStyle = C.ROPE; c.lineWidth = Math.max(0.8, T * 0.038); c.stroke(); };
    const post = (px2, py, hgt) => { c.fillStyle = '#20140E'; c.fillRect(px2 - T * 0.05, py - hgt, T * 0.1, hgt); c.fillStyle = '#6A4A36'; c.fillRect(px2 - T * 0.035, py - hgt, T * 0.05, hgt); c.fillStyle = '#9A7A62'; c.fillRect(px2 - T * 0.05, py - hgt - T * 0.03, T * 0.1, T * 0.04); };
    c.lineCap = 'round';
    if (gS) { const yb = Y + T * 0.96; post(X + T * 0.08, yb, T * 0.36); if (!isGap(x + 1, y) && !isGap(x + 1, y + 1)) {} else post(X + T * 0.92, yb, T * 0.36); rope(X + T * 0.08, yb - T * 0.3, X + T * 1.08, yb - T * 0.3, T * 0.1); }
    if (gN) { const yb = Y + T * 0.16; post(X + T * 0.08, yb, T * 0.34); if (isGap(x + 1, y)) post(X + T * 0.92, yb, T * 0.34); rope(X + T * 0.08, yb - T * 0.28, X + T * 1.08, yb - T * 0.28, T * 0.1); }
    for (const [g0, xx] of [[gW, X + T * 0.1], [gE, X + T * 0.9]]) { if (!g0) continue; rope(xx, Y + T * 0.05 - T * 0.25, xx, Y + T * 1.05 - T * 0.25, 0); rope(xx, Y - T * 0.25, xx, Y + T * 0.75, T * 0.02); c.fillStyle = '#20140E'; c.fillRect(xx - T * 0.06, Y - T * 0.06 - T * 0.25, T * 0.12, T * 0.34); c.fillStyle = '#8A6A52'; c.fillRect(xx - T * 0.05, Y - T * 0.06 - T * 0.25, T * 0.1, T * 0.06); }
    c.restore(); }
  /* the cliff under a rim: basalt columns, salt streaks, a thin red joint (the breath lights it: drawGround's pulse) */
  function cliffTint(c, x, y, X, Y, T) { const H = T * 0.62; c.save(); c.beginPath(); c.rect(X - 0.5, Y, T + 1, H * 1.3); c.clip(); c.globalCompositeOperation = 'source-atop';
    let cx = X; const R = rnd(x * 131 + y * 71 + 3); while (cx < X + T) { const w = T * (0.2 + R() * 0.2), g = c.createLinearGradient(cx, 0, cx + w, 0), top = mix('#4A3A5A', '#3A2C4A', R()); g.addColorStop(0, top); g.addColorStop(0.35, mix(top, '#2A2038', 0.3)); g.addColorStop(1, '#140E1E'); c.fillStyle = g; c.fillRect(cx, Y, w + 0.5, H * 1.3);
      c.fillStyle = 'rgba(8,4,12,.7)'; c.fillRect(cx, Y, Math.max(1, T * 0.025), H * 1.3); if (R() < 0.5) { c.fillRect(cx, Y + H * (0.3 + R() * 0.5), w, Math.max(1, T * 0.02)); } cx += w; }
    const vg2 = c.createLinearGradient(0, Y, 0, Y + H * 1.2); vg2.addColorStop(0, 'rgba(255,240,255,.12)'); vg2.addColorStop(0.15, 'rgba(0,0,0,0)'); vg2.addColorStop(1, 'rgba(10,4,14,.55)'); c.fillStyle = vg2; c.fillRect(X, Y, T, H * 1.3);
    const v = hash(x, y, 5); if (v <= 0.55) { const jx = X + T * (0.2 + v * 1.1) - X + X; c.strokeStyle = 'rgba(255,50,80,.5)'; c.lineWidth = Math.max(0.8, T * 0.025); c.beginPath(); c.moveTo(jx, Y); c.lineTo(jx + T * 0.03, Y + H * 0.4); c.lineTo(jx - T * 0.02, Y + H); c.stroke(); }
    c.restore(); }
  function wallFn(c, X, Y, T, H, h, x, lw, B) { const g = c.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, '#46385A'); g.addColorStop(0.4, B.face); g.addColorStop(1, B.faceD); c.fillStyle = g; c.fillRect(X, Y, T + 0.5, H);
    const R = rnd(x * 97 + 5); let cx = X; c.fillStyle = 'rgba(8,4,12,.6)'; while (cx < X + T) { c.fillRect(cx, Y, Math.max(1, T * 0.025), H); cx += T * (0.22 + R() * 0.2); }
    if (h < 0.5) { const jx = X + T * (0.25 + h); c.strokeStyle = 'rgba(255,50,80,.55)'; c.lineWidth = Math.max(0.8, T * 0.03); c.beginPath(); c.moveTo(jx, Y + H * 0.1); c.lineTo(jx + T * 0.04, Y + H * 0.5); c.lineTo(jx - T * 0.02, Y + H * 0.95); c.stroke(); } }

  /* ======================= the hooks: the land, the stage, the loading screen, the dungeon's close ======================= */
  const OLD = {};
  function install() { if (typeof BIOMES === 'undefined' || !BIOMES.r13fear || BIOMES.r13fear.__r13s) return; const B = BIOMES.r13fear; B.__r13s = 1; OLD.gap = B.gap; OLD.floorFn = B.floorFn; OLD.wallFn = B.wallFn; OLD.cliffTint = B.cliffTint;
    const def = (k, fn) => { try { Object.defineProperty(B, k, { configurable: true, enumerable: true, get: () => (off() ? OLD[k] : fn), set: v => { OLD[k] = v; } }); } catch (e) { B[k] = fn; } };
    def('gap', 'r13dusk'); def('floorFn', floorFn); def('wallFn', wallFn); def('cliffTint', cliffTint);
    if (HAS_W) { window.GAP_EXT = window.GAP_EXT || {}; window.GAP_EXT.r13dusk = { base: '#2A1444',
      paint(c, S, R) { c.fillStyle = '#2A1444'; c.fillRect(0, 0, S, S); for (let i = 0; i < 24; i++) { c.fillStyle = `rgba(240,230,255,${0.1 + R() * 0.3})`; c.beginPath(); c.arc(R() * S, R() * S, 0.5 + R() * 0.6, 0, TAU); c.fill(); } },
      back(c, o) { try { skyBack(c, o); backTown(c, o); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_FEAR_SCENE sky', e); c.fillStyle = '#2A1444'; c.fillRect(0, 0, o.W, o.H); } } }; } }
  install();
  /* a stage of Fear begins: its town laid out from its map; returns the stage's painter */
  function attach(X, o) { if (off()) return null; install(); DIRC.clear();
    try {
      const bell = o.bell ? { x: o.bell.x, y: o.bell.y } : null, roof = o.roof || null; ROOF = roof; SURF = o.surfAt || null;
      LIVE = { X, bell, bellOff: [0, -2.15], breath: o.breath, woke: o.woke, L: null };
      LIVE.L = layout(X, { surfAt: o.surfAt, bell, pads: o.pads, guard: o.guard, roof });
    } catch (e) { if (typeof console !== 'undefined') console.warn('R13_FEAR_SCENE attach', e); LIVE = null; return null; }
    return { drawGround, drawBell: (c, t, b) => { try { return drawBell(c, t, b); } catch (e) { failed(); return false; } } }; }
  /* the loading screen: the pictures the first minute shows, at the screen's sharpness */
  function preload(Pp) { if (off() || !LIVE) return []; const jobs = []; let ppt = 0; try { ppt = Pp.Tz() * kOf(Pp.c); } catch (e) { ppt = 48; }
    jobs.push(() => { const k = kOf(Pp.c); skyPics(Math.max(0.5, k * 0.5), k); }, () => strips(ppt));
    try { if (typeof R13_FEAR_CITY !== 'undefined') { const k = kOf(Pp.c), cv = Pp.c && Pp.c.canvas; if (cv) jobs.push(...R13_FEAR_CITY.jobs(cv.width / k, cv.height / k, k)); } } catch (e) { /* (the city waits for the first frame) */ }
    for (const n of ['bell', 'beam', 'lantern', 'house0', 'house1', 'house2', 'crane', 'cage', 'stall0', 'stall1', 'clutter0', 'clutter1']) jobs.push(() => { try { pic(n, ppt); } catch (e) {} });
    return jobs; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13s) { Rf.__r13s = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { if (Pp && Pp.F && Pp.F.biome === 'r13fear') b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ } }
  hookRift();
  function release() { for (const [, p] of PIC) if (p && p.cv) p.cv.width = p.cv.height = 1; PIC.clear(); for (const k in HAVE) delete HAVE[k]; for (const k in WANT) delete WANT[k];
    for (const n of ['h', 'v', 'r', 'b']) { for (const cv of STRIP[n]) cv.width = cv.height = 1; STRIP[n] = []; } STRIP.key = 0;
    for (const n of ['stars', 'cloud', 'cloudFar', 'spires', 'ring']) { if (SKY[n]) SKY[n].width = SKY[n].height = 1; SKY[n] = null; } SKY.key = ''; if (SBUF) { SBUF.width = SBUF.height = 1; SBUF = null; }
    for (const k in MODELS) { const G = MODELS[k]; if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const p in G.MESH) if (G.MESH[p]) GLM.free(G.MESH[p]); G.MESH = null; }
    try { if (typeof R13_FEAR_CITY !== 'undefined') R13_FEAR_CITY.release(); } catch (e) { /* (nothing held) */ }
    LIVE = null; ROOF = null; SURF = null; DIRC.clear(); STATS.released++; }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__r13sRel) { const c0 = GD.create; GD.__r13sRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { if (LIVE) release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  /* (tests) one model rendered afresh, timed: { ms, w, h, gl } */
  function timeBake(name, ppt) { const t0 = nowMs(); let p = null; try { p = glBase() && DEF[name] ? glPic(name, ppt) : null; } catch (e) { p = null; } const ms = nowMs() - t0; const r = { ms: +ms.toFixed(1), w: p ? p.cv.width : 0, h: p ? p.cv.height : 0, gl: !!p }; if (p) p.cv.width = p.cv.height = 1; return r; }
  /* (R13 Fear city, 20zzm3c) what the folded city shares with the scene: the GPU's state, the bake budget, the stage */
  const kit = { glBase, glPending, failed, budget, spend: () => { BW.n++; }, playing, get live() { return LIVE; } };
  return { attach, preload, release, install, DEF, timeBake, kit, get stats() { return Object.assign({ live: !!LIVE, gl: glBase(), pics: PIC.size }, STATS); }, get live() { return LIVE; } };
})();
if (typeof window !== 'undefined') window.R13_FEAR_SCENE = R13_FEAR_SCENE;
