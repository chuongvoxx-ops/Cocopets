/* ---------- (R13 Sadness scene) R13_SAD_CITY: the folded town of The Rain That Remembers, seen through every gap ----------
   The user's concept art for Rift 13 (towns folded over on themselves: streets and houses on every side, a whole town hanging upside down
   overhead across a glassy floor, towers receding into a glowing haze, lit windows, bridges crossing between them) and the brief for
   Sadness (docs/RIFT13-BRIEF.md section 7: layered indigo, blue-grey stone, silver rain, small amber windows; in the reflection the town
   is whole and lit). Under Mirror Lake's skin (20zzm7b's backdrop, GAP_EXT.r13lake) the drowned town folds away in layers:
     NEAR  the whole, lit town hanging upside down (its streets, slate roofs, chimneys and stacked houses, a second clock tower pointing
           down, arched bridges in its streets), the other face of each street carrying a few houses the right way up;
     MID   the town climbing the walls: streets running the other way with their houses turned a quarter, viaducts crossing between them,
           stairs going down from them;
     FAR   the drowned half far below, the right way up: rows of roofs and windows round its own clock tower, lit from its streets;
     and under it all the indigo haze with a golden glow at depth (and, from the lake's underside, the sky of stars).
   The layers are anchored to the WORLD and drawn in its turned frame: each lies at its own depth (parallax), so when the camera rolls
   onto the lake's underside the hanging town comes into view the right way up, and on the wall the town that climbs it does. Silver
   rain falls between the layers (rising seen from the underside).
   Cost: every building is a GLM model (FS-SAD-CITY-MAT 1960..1979 for the facades' window grids, SS-SAD-SCENE-MAT 1900..1919 for the
   stone, slate and brick; 20k5uz) rendered ONCE into a picture, the pictures composed ONCE into three wrapping layer pictures and a rain
   sheet; a frame lays those down in the lake's half-resolution buffer (drawImage only). The building pictures are let go once the layers
   are made. Without WebGL (or on a software rasteriser) each building is a plain 2D painting. The layers are made a step a frame (or on
   the loading screen) and fade in when ready. lowFx: two layers, smaller pictures, coarser models, no rain; reduced motion: no rain, no
   drift. window.__R13_SCENE = 0: nothing (the stage as before). Released with the scene when the dungeon closes.
   API (global R13_SAD_CITY): draw(g, o) (from 20zzm7b's backdrop; false until ready), jobs(kb, T) (loading-screen steps), step(kb, T),
   release(), stats. */
var R13_SAD_CITY = (() => {
  const S0 = typeof R13_SAD_SCENE !== 'undefined' ? R13_SAD_SCENE : null; if (!S0 || !S0.kit) return null;
  const K = S0.kit, DEF = S0.DEF, { GY, ZK, WD, SW, Z0, DY, DZ, HV, C, rotZ, mv, vadd, glow, mkc, rnd, hash } = K;
  const TAU = Math.PI * 2, PI = Math.PI;
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u;
  const STATS = { ready: 0, builds: 0, jobs: 0, bakeMs: 0, composeMs: 0, gl: 0, flat: 0, bytes: 0, drawn: 0, frames: 0, tiles: '', fail: 0, released: 0 };

  /* ======================= the models (built once, their meshes let go with the scene's) ======================= */
  const FAC = 1960, FAC_T = 1960.1, FAC_B = 1960.2, FAC_S = 1960.3, FAC_W = 1960.4;   // facades: ashlar, timber-framed, brick, a shop row, a tower's lancets
  const STONE = 1900, TRIM = 1900.2, PAVE = 1900.3, MOSS = 1900.4, SLATE = 1901, TIMBER = 1901.3, PLANK = 1901.4, IRON = 1902, WINL = 1903.1, WIND = 1903.2, LAMPG = 1903.3;
  const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  /* a facade: a flat wall from p (its lower left as seen from outside) across U (its width, toward the viewer's right) and up V; the
     builder's attributes carry the bays across (vA.y) and the storeys up (vA.z) for the shader's window grid */
  function facade(B, p, U, V, nb, ns, m) { B.surf((u, v) => vadd(vadd(p, vmul(U, u)), vmul(V, v)), 1, 1, () => m, { e: u => u * nb, a: (u, v) => v * ns }); }
  /* a block of storeys: centre (cx, cy), w wide (nb bays) along x, d deep, from z0 up ns storeys of sh; four facades, a plinth course,
     a cornice, corner quoins */
  function block(B, cx, cy, w, d, z0, nb, ns, sh, m) { const h = ns * sh, x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - d / 2, y1 = cy + d / 2, nd = Math.max(1, Math.round(nb * d / w));
    facade(B, [x1, y1, z0], [-w, 0, 0], [0, 0, h], nb, ns, m); facade(B, [x0, y0, z0], [w, 0, 0], [0, 0, h], nb, ns, m);
    facade(B, [x0, y1, z0], [0, -d, 0], [0, 0, h], nd, ns, m); facade(B, [x1, y0, z0], [0, d, 0], [0, 0, h], nd, ns, m);
    B.box([cx, cy, z0 + h - 0.01], [w / 2, d / 2, 0.02], 0, STONE);
    B.box([cx, cy, z0 + 0.1], [w / 2 + 0.05, d / 2 + 0.05, 0.1], 0.02, TRIM); B.box([cx, cy, z0 + h - 0.06], [w / 2 + 0.09, d / 2 + 0.09, 0.08], 0.02, TRIM);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.box([cx + sx * w / 2, cy + sy * d / 2, z0 + h / 2], [0.06, 0.06, h / 2], 0.015, TRIM);
    return h; }
  /* a front door on the street (+y face at y, centre x) */
  const door = (B, x, y, z0) => { B.box([x, y + 0.02, z0 + 0.42], [0.2, 0.025, 0.42], 0.005, TIMBER); B.ell([x, y + 0.02, z0 + 0.84], [0.2, 0.025, 0.17], TIMBER, { seg: 10, rings: 3, th0: 0, th1: PI / 2, ph0: 0, ph1: PI }); B.box([x, y + 0.04, z0 + 1.08], [0.26, 0.04, 0.05], 0.01, TRIM); };
  /* a roof over walls w x d (centred at c, their top at z): ridge along x, or along y (ry) */
  function roof(B, c, w, d, z, rh, oh, ry) { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], c); if (ry) { B.push([0, 1, 0], [-1, 0, 0], [0, 0, 1], [0, 0, 0]); K.roofX(B, d, w, z, rh, oh); B.pop(); } else K.roofX(B, w, d, z, rh, oh); B.pop(); }
  /* the town's buildings (w = nb x bay along x, d deep, ns storeys of sh; their street at z 0, their front at +y) */
  const BV = [
    { nb: 3, bay: 0.62, d: 1.6, ns: 4, sh: 0.82, m: FAC, rh: 0.95, oh: 0.14, ry: 0, chim: [[0.5, -0.15, 2]], head: 0.32, lit: 0.55 },
    { nb: 4, bay: 0.6, d: 1.8, ns: 3, sh: 0.86, m: FAC_T, rh: 1.3, oh: 0.12, ry: 1, chim: [[-0.62, -0.35, 1], [0.66, 0.45, 2]], head: -0.38, lit: 0.6 },
    { nb: 4, bay: 0.7, d: 2.0, ns: 6, sh: 0.8, m: FAC_B, rh: 0.8, oh: 0.12, ry: 0, chim: [[-1.0, 0, 3], [1.02, 0.05, 2]], dorm: [-0.5, 0.62], head: 0.2, lit: 0.5 },
    { nb: 6, bay: 0.6, d: 1.6, ns: 3, sh: 0.86, m: FAC_S, rh: 0.9, oh: 0.14, ry: 0, chim: [[-1.2, 0, 2], [1.3, 0.05, 1]], head: 0.1, lit: 0.6 },
    { nb: 4, bay: 0.66, d: 1.9, ns: 3, sh: 0.9, m: FAC_W, rh: 1.1, oh: 0.12, ry: 1, chim: [[0.7, 0.2, 2]], head: -0.22, lit: 0.55, stack: 1 },
  ];
  function bldMesh(q, v) { const P = BV[v], B = GLM.builder(q), w = P.nb * P.bay, d = P.d;
    let h = block(B, 0, 0, w, d, 0, P.nb, P.ns, P.sh, P.m); door(B, P.nb > 3 ? -P.bay * (P.nb / 2 - 1.5) : 0, d / 2, 0);
    if (P.stack) {   // a smaller house perched on the flat roof (set back, a little askew), a timber balcony on the roof's edge
      B.box([0, 0, h + 0.06], [w / 2 + 0.06, d / 2 + 0.06, 0.06], 0.015, TRIM);
      for (let i = 0; i <= 8; i++) { const x = -w / 2 + 0.1 + i * (w - 0.2) / 8; B.tube([x, d / 2 - 0.02, h + 0.1], [x, d / 2 - 0.02, h + 0.48], 0.03, 0.03, TIMBER, { seg: 5, cap0: false }); }
      B.tube([-w / 2, d / 2 - 0.02, h + 0.5], [w / 2, d / 2 - 0.02, h + 0.5], 0.04, 0.04, TIMBER, { seg: 5 });
      B.push(...[[Math.cos(0.18), Math.sin(0.18), 0], [-Math.sin(0.18), Math.cos(0.18), 0], [0, 0, 1]], [0.25, -0.3, h + 0.1]);
      const w2 = 3 * 0.56, d2 = 1.25, h2 = block(B, 0, 0, w2, d2, 0, 3, 2, 0.8, FAC_T); door(B, 0, d2 / 2, 0); roof(B, [0, 0, 0], w2, d2, h2, 1.0, 0.12, 1); K.chimney(B, [-0.45, -0.2], h2 + 0.3, h2 + 1.2, 2); B.pop();
      B.box([w / 2 - 0.3, d / 2 - 0.25, h + 0.75], [0.07, 0.07, 0.62], 0.01, IRON); B.box([w / 2 - 0.3, d / 2 - 0.25, h + 1.42], [0.12, 0.12, 0.1], 0.01, LAMPG);
      return { body: B.done() }; }
    roof(B, [0, 0, 0], w, d, h, P.rh, P.oh, P.ry);
    if (P.dorm) for (const dx of P.dorm) { const yc = d / 4 + 0.05, zb = h + P.rh * 0.3; B.box([dx, yc, zb + 0.2], [0.22, 0.2, 0.26], 0.015, STONE); K.winY(B, [dx, yc + 0.205, zb + 0.24], 0.11, 0.13, WINL, false);
      B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [dx, 0, 0]); B.prism([[-0.29, zb + 0.44], [0.29, zb + 0.44], [0, zb + 0.66]], -yc - 0.24, -yc + 0.12, SLATE); B.pop(); }
    for (const [cx, cy, n] of P.chim) K.chimney(B, [cx, cy], h + P.rh * 0.3, h + P.rh + 0.45, n);
    return { body: B.done() }; }
  /* an arched stone bridge along x (its deck's top at z 0, the arch's void under it): paving, parapets with coping, the arch ring, the
     spandrels, the piers running down, a lamp at each end */
  const BRL = 3.1, BRR = 2.05, BRW = 0.62, BRZ = -0.55 - 2.05;
  function bridgeMesh(q) { const B = GLM.builder(q), n = Math.max(8, Math.round(16 * q));
    B.box([0, 0, -0.2], [BRL, BRW, 0.2], 0.02, PAVE);
    for (const s of [-1, 1]) { B.box([0, s * (BRW - 0.07), 0.22], [BRL, 0.07, 0.22], 0.02, STONE); B.box([0, s * (BRW - 0.07), 0.47], [BRL + 0.02, 0.1, 0.04], 0.01, TRIM);
      B.surf((u, v) => { const a = PI - u * PI, ax = Math.cos(a) * BRR, az = BRZ + Math.sin(a) * BRR; return [lerp(ax, lerp(-BRL + 0.95, BRL - 0.95, u), v), s * BRW, lerp(az, -0.4, v)]; }, n, 2, () => STONE, { flip: s < 0 });
      for (const sx of [-1, 1]) { B.box([sx * (BRL - 0.48), 0, BRZ - 0.4], [0.5, BRW, 1.55], 0.03, STONE); B.box([sx * (BRL - 0.48), s * (BRW + 0.02), BRZ + 0.95], [0.56, 0.05, 0.08], 0.01, TRIM); }
      B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, s * (BRW + 0.03), BRZ]); B.tor([0, 0, 0], BRR + 0.12, 0.12, TRIM, { seg: n, rseg: 4, ph0: 0, ph1: PI }); B.pop(); }
    B.surf((u, v) => { const a = PI - u * PI; return [Math.cos(a) * BRR, lerp(-BRW, BRW, v), BRZ + Math.sin(a) * BRR]; }, n, 1, () => MOSS, { flip: true });
    for (const sx of [-1, 1]) { const x = sx * (BRL - 0.25), y = BRW - 0.07; B.tube([x, y, 0.45], [x, y, 1.35], 0.035, 0.03, IRON, { seg: 6 }); B.box([x, y, 1.47], [0.09, 0.09, 0.12], 0.01, LAMPG); B.box([x, y, 1.62], [0.12, 0.12, 0.03], 0.01, IRON); }
    return { body: B.done() }; }
  /* a flight of stone steps rising along +x (its foot at the origin): broad steps, a wall each side with coping, a lamp at its head */
  const STN = 7, STR = 0.42, STH = 0.3, STW = 0.6;
  function stairsMesh(q) { const B = GLM.builder(q);
    for (let i = 0; i < STN; i++) { const x = i * STR + STR / 2, z = (i + 1) * STH; B.box([x, 0, z / 2 - 0.3], [STR / 2 + 0.01, STW, z / 2 + 0.3], 0.02, i % 3 ? STONE : MOSS); B.box([x - STR / 2 + 0.03, 0, z - 0.02], [0.04, STW, 0.025], 0.01, TRIM); }
    for (const s of [-1, 1]) { const L = STN * STR, Z = STN * STH, d = [L, 0, Z], dl = Math.hypot(L, Z), u = [L / dl, 0, Z / dl];
      K.slab(B, [L / 2, s * (STW + 0.1), Z / 2 + 0.05], u, [0, s, 0], [dl / 2 + 0.1, 0.1, 0.42], 0.02, STONE); K.slab(B, [L / 2, s * (STW + 0.1), Z / 2 + 0.5], u, [0, s, 0], [dl / 2 + 0.12, 0.13, 0.05], 0.01, TRIM); }
    const x = STN * STR + 0.15; B.tube([x, STW + 0.1, STN * STH + 0.5], [x, STW + 0.1, STN * STH + 1.4], 0.035, 0.03, IRON, { seg: 6 }); B.box([x, STW + 0.1, STN * STH + 1.52], [0.09, 0.09, 0.12], 0.01, LAMPG);
    return { body: B.done() }; }
  const G_B = BV.map((P, v) => K.model('city' + v, q => bldMesh(q, v))), G_BR = K.model('cityBridge', bridgeMesh), G_ST = K.model('cityStairs', stairsMesh);
  /* the poses: a building turned a little on its street (so a side shows), every window of the old houses lit (their reflection's look);
     a dimmer, bluer night than the scene's own models (the town is deep under the water), the windows' warmth stronger */
  const halos = L => () => L, NIGHT = { key: [0.5, 0.56, 0.8], rimK: [1.45, 0.82, 0.4] };
  BV.forEach((P, v) => { const R = rotZ(P.head), w = P.nb * P.bay; DEF['cityB' + v] = { ...NIGHT, G: G_B[v], parts: () => [{ part: 'body', o: [0, 0, 0], R, glow: P.lit, wear: 0.2 + v * 0.13 }], an: { foot: mv(R, [0, P.d / 2, 0]) }, w: w + 0.5 }; });
  HV.forEach((P, v) => { const src = DEF['house' + v]; if (!src) return; const R = rotZ(P.head * 3 + (v - 1) * 0.25); DEF['cityH' + v] = { ...NIGHT, key: [0.4, 0.45, 0.66], G: src.G, parts: () => [{ part: 'body', o: [0, 0, -WD], R, glow: 1.3, kind: 1, wear: 0.4 + v * 0.1 }], an: { foot: mv(R, [0, P.d / 2, 0]) }, w: P.w + 0.5 }; });
  DEF.cityBridge = { ...NIGHT, G: G_BR, parts: () => [{ part: 'body', o: [0, 0, 0], R: K.I3(), wear: 0.45 }], an: { foot: [0, BRW, 0], west: [-BRL, BRW, 0], east: [BRL, BRW, 0] }, w: BRL * 2,
    halo: halos([[[-(BRL - 0.25), BRW - 0.07, 1.47], 0.6, C.LAMP, 0.7], [[BRL - 0.25, BRW - 0.07, 1.47], 0.6, C.LAMP, 0.7]]) };
  DEF.cityStairs = { ...NIGHT, G: G_ST, parts: () => [{ part: 'body', o: [0, 0, 0], R: K.I3(), wear: 0.55 }], an: { foot: [0, STW, 0], head: [STN * STR, STW, STN * STH] }, w: STN * STR + 0.4,
    halo: halos([[[STN * STR + 0.15, STW + 0.1, STN * STH + 1.52], 0.6, C.LAMP, 0.7]]) };
  if (DEF.tower) DEF.cityTower = { ...NIGHT, G: DEF.tower.G, parts: () => [{ part: 'body', o: [0, 0, 0], R: K.I3(), glow: 1.6, kind: 1, wear: 0.3 }], an: { foot: [0, SW + 0.25, Z0], base: [0, 0, 0] }, w: SW * 2 + 1.2,
    halo: () => [[[0, DY + 0.05, DZ], 2.4, C.DIAL, 0.5], [[0, SW + 0.1, 5.75], 0.9, C.AMBER, 0.35]] };

  /* ======================= the plain 2D paintings (no WebGL): the same names, units and anchors ======================= */
  const WALL = { [FAC]: ['#4A5266', '#2E3444'], [FAC_T]: ['#6A665E', '#3A3630'], [FAC_B]: ['#5A3028', '#3A1E1A'], [FAC_S]: ['#585660', '#35343C'], [FAC_W]: ['#4A5266', '#2E3444'] };
  function flatPic(wu, hu, ox, oy, s, fn, an) { const cv = mkc(wu * s, hu * s), g = cv.getContext('2d'); g.translate(ox * s, oy * s); g.scale(s, s); g.lineJoin = 'round'; try { fn(g); } catch (e) { /* (an empty picture) */ }
    const A = {}; for (const k in an) A[k] = [(ox + an[k][0]) * s, (oy + an[k][1]) * s]; return { cv, s, an: A, gl: false }; }
  const ink = (g, w) => { g.strokeStyle = 'rgba(8,10,24,.85)'; g.lineWidth = w || 0.05; g.stroke(); };
  function flatWin(g, x0, y0, w, h, nb, ns, R, lit) { const bw = w / nb, sh = h / ns; for (let j = 0; j < ns; j++) for (let i = 0; i < nb; i++) { const x = x0 + i * bw + bw * 0.27, y = y0 - (j + 0.78) * sh, on = R() < lit;
      g.fillStyle = on ? '#FFB648' : '#141A34'; g.fillRect(x, y, bw * 0.46, sh * 0.54); if (on) { g.fillStyle = 'rgba(255,226,160,.6)'; g.fillRect(x + bw * 0.05, y + sh * 0.05, bw * 0.18, sh * 0.2); } } }
  function flatRoofP(g, x0, w, yb, rh) { g.beginPath(); g.moveTo(x0 - 0.12, yb); g.lineTo(x0 + w * 0.22, yb - rh); g.lineTo(x0 + w * 0.78, yb - rh); g.lineTo(x0 + w + 0.12, yb); g.closePath(); const gr = g.createLinearGradient(0, yb - rh, 0, yb); gr.addColorStop(0, '#2E3448'); gr.addColorStop(1, '#181C2C'); g.fillStyle = gr; g.fill(); ink(g, 0.04); }
  function flatBld(v, s) { const P = BV[v], w = P.nb * P.bay, h = P.ns * P.sh * ZK, rh = P.rh * ZK + 0.2, dd = P.d * GY * 0.45, R = rnd(31 + v * 7);
    return flatPic(w + 1, h + rh + dd + 1.6, w / 2 + 0.5, h + rh + 1.2, s, g => { const col = WALL[P.m] || WALL[FAC];
      const gr = g.createLinearGradient(0, -h, 0, 0); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; g.fillRect(-w / 2, -h, w, h); g.beginPath(); g.rect(-w / 2, -h, w, h); ink(g);
      flatWin(g, -w / 2, 0, w, h, P.nb, P.ns, R, P.lit); flatRoofP(g, -w / 2, w, -h, rh);
      for (const [cx] of P.chim || []) { g.fillStyle = '#6A3A2E'; g.fillRect(cx - 0.16, -h - rh - 0.3, 0.32, 0.55); g.beginPath(); g.rect(cx - 0.16, -h - rh - 0.3, 0.32, 0.55); ink(g, 0.03); } }, { foot: [0, 0] }); }
  function flatHouse(v, s) { const P = HV[v], w = P.w, h = (P.hw - WD) * ZK, rh = P.rh * ZK + 0.2, R = rnd(57 + v * 5);
    return flatPic(w + 1, h + rh + 1.6, w / 2 + 0.5, h + rh + 1.1, s, g => { g.fillStyle = '#4A5266'; g.fillRect(-w / 2, -h, w, h); g.beginPath(); g.rect(-w / 2, -h, w, h); ink(g); flatWin(g, -w / 2, 0, w, h, P.win.length, 3, R, 0.92); flatRoofP(g, -w / 2, w, -h, rh); }, { foot: [0, 0] }); }
  function flatBridge(s) { return flatPic(BRL * 2 + 1, 4.2, BRL + 0.5, 1.2, s, g => { const zc = -BRZ * ZK;
      g.beginPath(); g.moveTo(-BRL, -0.35); g.lineTo(BRL, -0.35); g.lineTo(BRL, 2.9); g.lineTo(BRL - 0.95, 2.9); g.lineTo(BRL - 0.95, zc); g.ellipse(0, zc, BRR, BRR * ZK, 0, 0, PI, true); g.lineTo(-BRL + 0.95, 2.9); g.lineTo(-BRL, 2.9); g.closePath();
      const gr = g.createLinearGradient(0, -0.4, 0, 2.9); gr.addColorStop(0, '#3E465C'); gr.addColorStop(1, 'rgba(30,34,50,.2)'); g.fillStyle = gr; g.fill(); ink(g, 0.04);
      g.fillStyle = '#4A5268'; g.fillRect(-BRL, -0.62, BRL * 2, 0.27); g.globalCompositeOperation = 'lighter'; for (const sx of [-1, 1]) glow(g, sx * (BRL - 0.25), -1.15, 0.5, C.LAMP, 0.8); }, { foot: [0, 0], west: [-BRL, 0], east: [BRL, 0] }); }
  function flatStairs(s) { return flatPic(STN * STR + 1.5, STN * STH * ZK + 2.5, 0.5, STN * STH * ZK + 1.5, s, g => { for (let i = 0; i < STN; i++) { g.fillStyle = i % 2 ? '#5A6478' : '#4A5266'; g.fillRect(i * STR, -(i + 1) * STH * ZK, STR + 0.02, (i + 1) * STH * ZK); }
      g.beginPath(); g.moveTo(0, 0); for (let i = 0; i < STN; i++) { g.lineTo(i * STR, -(i + 1) * STH * ZK); g.lineTo((i + 1) * STR, -(i + 1) * STH * ZK); } g.lineTo(STN * STR, 0); g.closePath(); ink(g, 0.04); }, { foot: [0, 0], head: [STN * STR, -STN * STH * ZK] }); }
  const FLAT = { cityBridge: flatBridge, cityStairs: flatStairs };
  BV.forEach((P, v) => { FLAT['cityB' + v] = s => flatBld(v, s); }); HV.forEach((P, v) => { FLAT['cityH' + v] = s => flatHouse(v, s); });
  FLAT.cityTower = s => { const p = S0.kit.bake('tower', s); if (p && p.an.base) p.an.foot = [p.an.base[0], p.an.base[1] + (SW * GY - (p.gl ? Z0 * ZK : 0)) * s]; return p; };
  /* one picture: the GLM model when the GPU can, else its 2D painting; null while the GPU is still compiling (wait for it a while) */
  function picOf(name, s) { let p = null; if (K.glOk()) { p = name === 'cityTower' && !DEF.cityTower ? null : K.bake(name, s); if (p && p.gl) { STATS.gl++; return p; } }
    if (!p && K.glWait() && !K.glOk()) return 'wait';
    if (!p || !p.gl) { const f = FLAT[name]; p = f ? f(s) : p; if (p) STATS.flat++; } return p; }

  /* ======================= the layers: composed once from the pictures ======================= */
  /* (sizes in the layer's own units: css px at the reference tile size T0; u px per model unit) */
  const LAY = [   // (par: the depth's parallax; S: the tile in layer px; ds: its sharpness; cap: the largest tile side in pixels; u: px per model unit at T = 1)
    { n: 'far', par: 0.16, S: 1024, ds: 0.42, cap: 700, u: 0.2, haze: 'rgba(10,14,44,.62)', bloom: 0.5 },
    { n: 'mid', par: 0.32, S: 1024, ds: 0.58, cap: 1000, u: 0.28, haze: 'rgba(12,16,48,.48)', bloom: 0.5 },
    { n: 'near', par: 0.52, S: 1024, ds: 0.85, cap: 1400, u: 0.42, haze: 'rgba(14,18,52,.2)', bloom: 0.55 },
  ];
  const SKIN = 'rgba(24,32,78,.26)';   // (the lake's skin over everything under it, baked into the layers and the haze)
  const dOf = (L, pl) => Math.min(L.ds * pl.dk * pl.T / 40, L.cap / L.S);   // (a layer's pixels per layer px)
  const wrap9 = (S, cx, cy, r, fn) => { for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = cx + ox, Y = cy + oy; if (X < -r || Y < -r || X > S + r || Y > S + r) continue; fn(ox, oy); } };
  /* lay a picture with its anchor at (x, y) of the layer, turned by rot, u layer px per model unit (wrapping) */
  function put(g, S, P, x, y, rot, u, an) { if (!P) return; const A = P.an[an || 'foot'] || [P.cv.width / 2, P.cv.height], k = u / P.s, w = P.cv.width * k, h = P.cv.height * k, r = Math.hypot(w, h);
    wrap9(S, x, y, r, (ox, oy) => { g.save(); g.translate(x + ox, y + oy); if (rot) g.rotate(rot); g.drawImage(P.cv, -A[0] * k, -A[1] * k, w, h); g.restore(); }); }
  /* a street: a slab of paving seen from its two faces (along +x of its frame from 0 to len, its top face from y 0, its edge, its other
     face), setts, a coping line, lamps along both kerbs; gaps [a, b] (px along it) left open for bridges */
  const TH = 1.05 * GY * 2 + 0.5 * ZK;   // (a street's thickness in model units: its two faces and its edge)
  function street(g, S, x, y, len, rot, u, R, gaps, lamps) { const pv = 1.05 * GY * u, qf = 0.5 * ZK * u, th = TH * u, ca = Math.cos(rot), sa = Math.sin(rot);
    const segs = []; let a0 = 0; for (const [a, b] of (gaps || []).slice().sort((p, q) => p[0] - q[0])) { if (a > a0) segs.push([a0, a]); a0 = Math.max(a0, b); } if (a0 < len) segs.push([a0, len]);
    const cx = x + ca * len / 2 - sa * th / 2, cy = y + sa * len / 2 + ca * th / 2;
    wrap9(S, cx, cy, len / 2 + th + 4, (ox, oy) => { g.save(); g.translate(x + ox, y + oy); g.rotate(rot);
      for (const [s0, s1] of segs) { const L = s1 - s0;
        let gr = g.createLinearGradient(0, 0, 0, pv); gr.addColorStop(0, '#2A3146'); gr.addColorStop(1, '#1A1F30'); g.fillStyle = gr; g.fillRect(s0, 0, L, pv);
        g.fillStyle = '#121626'; g.fillRect(s0, pv, L, qf); g.fillStyle = 'rgba(200,215,245,.22)'; g.fillRect(s0, pv, L, Math.max(0.6, u * 0.05));
        gr = g.createLinearGradient(0, pv + qf, 0, th); gr.addColorStop(0, '#161A2A'); gr.addColorStop(1, '#22283C'); g.fillStyle = gr; g.fillRect(s0, pv + qf, L, pv);
        g.fillStyle = 'rgba(10,12,24,.4)'; const st = Math.max(3, u * 0.55); for (let xx = s0 + st; xx < s1; xx += st) { g.fillRect(xx, 0, Math.max(0.5, u * 0.03), pv); g.fillRect(xx + st / 2, pv + qf, Math.max(0.5, u * 0.03), pv); }
        g.fillStyle = 'rgba(10,12,24,.55)'; g.fillRect(s0, 0, L, Math.max(0.6, u * 0.04)); g.fillRect(s0, th - Math.max(0.6, u * 0.04), L, Math.max(0.6, u * 0.04));
        g.fillStyle = 'rgba(255,190,110,.10)'; g.fillRect(s0, pv * 0.1, L, pv * 0.8); g.fillRect(s0, pv + qf + pv * 0.1, L, pv * 0.8); }
      if (lamps !== false) { g.globalCompositeOperation = 'lighter'; const sp = u * (lamps === 'few' ? 9 : 4.4); for (const [s0, s1] of segs) for (let xx = s0 + sp * (0.2 + R() * 0.6); xx < s1 - u * 0.3; xx += sp * (0.8 + R() * 0.4)) for (const yy of [pv * 0.25, pv + qf + pv * 0.75]) { glow(g, xx, yy, u * 0.95, C.LAMP, 0.3); glow(g, xx, yy, u * 0.18, C.AMBER_HI, 0.8); } g.globalCompositeOperation = 'source-over'; }
      g.restore(); });
    return th; }
  /* a row of buildings along a street (its frame as street's): upright on its top face (fill up), hanging from its other face (fill dn),
     except over its gaps and its kept-clear stretches (keepUp / keepDn: [a, b] px along it); returns the street's thickness */
  function row(g, S, x, y, len, rot, u, R, pics, o) { o = o || {}; const ca = Math.cos(rot), sa = Math.sin(rot), at = (lx, ly) => [x + lx * ca - ly * sa, y + lx * sa + ly * ca], th = TH * u;
    const kinds = o.kinds || pics.houses, gaps = (o.gaps || []).slice(), hit = (L, a, b) => (L || []).some(([p, q]) => b > p && a < q), sz = o.size || [0.9, 1.1];
    for (const side of [1, 0]) { const fill = side ? o.dn : o.up, keep = side ? o.keepDn : o.keepUp; if (!(fill > 0)) continue; let s = R() * u * 1.2;
      while (s < len) { const P = kinds[Math.floor(R() * kinds.length)]; if (!P) break; const k = lerp(sz[0], sz[1], R()), wu = (P.wu || 3) * u * k * 0.94;
        if (s + wu > len) break;
        if (R() < fill && !hit(gaps, s, s + wu) && !hit(keep, s, s + wu)) { const [X, Y] = side ? at(s + wu / 2, th - 0.5) : at(s + wu / 2, 0.5); put(g, S, P, X, Y, rot + (side ? PI : 0), u * k); }
        s += wu + u * (R() < 0.2 ? 0.5 + R() * 1.2 : 0.02); } }
    return street(g, S, x, y, len, rot, u, R, gaps, o.lamps); }
  /* the glowing haze in the gap between two streets' facing roofs (along the frame's x at y, before the buildings) */
  let BEHIND = [];   // (the haze's glows, laid behind the finished layer once its buildings are tinted: they keep their gold)
  function haze(g, S, x, y, len, rot, u, R, a) { const ca = Math.cos(rot), sa = Math.sin(rot);
    for (let i = 0; i < len / 90; i++) { const lx = R() * len, X = x + lx * ca, Y = y + lx * sa, r = u * (5 + R() * 7), al = a * (0.6 + R() * 0.6), col = i % 3 ? C.AMBER : '#FFD58A';
      BEHIND.push(() => wrap9(S, X, Y, r * 1.6, (ox, oy) => { g.save(); g.translate(X + ox, Y + oy); g.rotate(rot); glow(g, 0, 0, r * 1.6, col, al, 0.34); g.restore(); })); } }
  /* a viaduct of n arched spans crossing from (x, y) along the frame's x for len (its piers on the streets at each end) */
  function viaduct(g, S, x, y, len, rot, u, pics) { const B = pics.bridge; if (!B) return; const bw = (B.wu || 6.2) * u, n = Math.max(1, Math.round(len / bw)), k = len / (n * bw), ca = Math.cos(rot), sa = Math.sin(rot);
    for (let i = 0; i < n; i++) { const lx = (i + 0.5) * bw * k; put(g, S, B, x + lx * ca, y + lx * sa, rot, u * k); } }

  /* the three layers' designs (in layer px; S the tile). Each is a set of fold streets: the town on both faces of each street, the
     hanging town of one facing the upright town of the next roof to roof across a band of glowing haze, viaducts crossing between */
  function folds(g, L, pics, R, o) { const S = L.S, u = L.u, th = TH * u, n = o.n, gap = S / n, rot = o.rot, ca = Math.cos(rot), sa = Math.sin(rot);
    // (the frame: along a street is (ca, sa); across, toward the next street, (-sa, ca); streets at across = c0 + i * gap)
    const P0 = (al, ac) => [al * ca - ac * sa, al * sa + ac * ca], c0 = o.c0 || 40;
    for (let i = 0; i < n; i++) { const ac = c0 + i * gap + th + (gap - th) / 2, [X, Y] = P0(0, ac); haze(g, S, X, Y, S, rot, u, R, o.haze || 0.16); }
    const via = []; for (let i = 0; i < n; i++) via.push(o.via ? (i * 0.37 + R() * 0.25 + 0.08) * S : -1);
    for (let i = 0; i < n; i++) { const ac = c0 + i * gap, [X, Y] = P0(0, ac), vU = via[(i + n - 1) % n], vD = via[i], kU = [], kD = [], cw = 2.2 * u;
      if (vU >= 0) kU.push([vU - cw, vU + cw]); if (vD >= 0) kD.push([vD - cw, vD + cw]);
      if (o.tower && i === o.tower.i) { kD.push([o.tower.at - 3.6 * u, o.tower.at + 3.6 * u]); }
      if (o.tower && i === (o.tower.i + 1) % n) { kU.push([o.tower.at - 3.2 * u, o.tower.at + 3.2 * u]); }
      if (o.towerUp && i === o.towerUp.i) { kU.push([o.towerUp.at - 3.6 * u, o.towerUp.at + 3.6 * u]); }
      row(g, S, X, Y, S, rot, u, R, pics, { up: o.up, dn: o.dn, keepUp: kU, keepDn: kD, lamps: o.lamps, size: o.size });
      if (o.tower && i === o.tower.i && pics.tower) { const [tx, ty] = P0(o.tower.at, ac + th - 0.5); put(g, S, pics.tower, X + tx - P0(0, ac)[0], Y + ty - P0(0, ac)[1], rot + PI, u * (o.tower.k || 1)); }
      if (o.towerUp && i === o.towerUp.i && pics.tower) { const [tx, ty] = P0(o.towerUp.at, ac + 0.5); put(g, S, pics.tower, tx, ty, rot, u * (o.towerUp.k || 1)); }
      if (vD >= 0) { const [vx, vy] = P0(vD, ac + th); viaduct(g, S, vx, vy, gap - th, rot + PI / 2, u, pics);
        if (pics.stairs && o.stairs) { const [sx, sy] = P0(vD + 3.4 * u, ac + th); put(g, S, pics.stairs, sx, sy, rot + PI / 2, u * 0.9); } } } }
  function composeFar(g, L, pics, R) { folds(g, L, pics, R, { n: 7, rot: 0, up: 0.96, dn: 0.9, haze: 0.3, lamps: 'few', size: [0.85, 1.15], towerUp: { i: 3, at: 0.62 * L.S, k: 1.0 } }); }
  function composeMid(g, L, pics, R) { folds(g, L, pics, R, { n: 4, rot: PI / 2, up: 0.92, dn: 0.9, haze: 0.22, via: 1, stairs: 1, size: [0.9, 1.15], c0: 60 }); }
  function composeNear(g, L, pics, R) { folds(g, L, pics, R, { n: 3, rot: 0, up: 0.9, dn: 0.95, haze: 0.18, via: 1, stairs: 1, size: [0.92, 1.18], c0: 50, tower: { i: 0, at: 0.58 * L.S, k: 0.95 } }); }
  const ST = { key: '', layers: null, rain: null, next: null, fade: 0, t0: 0 };
  const PICS = ['cityB0', 'cityB1', 'cityB2', 'cityB3', 'cityB4', 'cityH0', 'cityH1', 'cityH2', 'cityBridge', 'cityStairs', 'cityTower'];
  function plan(kb, T) { const low = K.lowFx(), dk = cl(kb, 0.5, 1.25) * (low ? 0.72 : 1), Tk = Math.round(T / 4) * 4;
    const key = 'k' + dk.toFixed(2) + (low ? 'l' : '') + 'T' + Tk; return { key, dk, T: Tk, low }; }
  /* the steps toward a set of layers (one a call): every picture, then each layer, then the rain; the pictures let go at the end */
  function start(pl) { const N = { key: pl.key, pl, pics: {}, flat: 0, i: 0, steps: [], out: [], rain: null, t: 0, waitT: nowMs() };
    const lays = pl.low ? [LAY[0], LAY[2]] : LAY, sPic = LAY[2].u * 40 * dOf(LAY[2], pl) * 1.05;   // (the pictures at the nearest layer's sharpness)
    for (const n of PICS) N.steps.push(() => { const t0 = nowMs(); const p = picOf(n, Math.max(4, sPic)); if (p === 'wait') { if (nowMs() - N.waitT < 12000) return false; N.pics[n] = null; return true; }
      if (p && DEF[n]) p.wu = DEF[n].w || 3; if (p && !p.gl) N.flat++; N.pics[n] = p || null; STATS.bakeMs += nowMs() - t0; return true; });
    for (const L of lays) N.steps.push(() => { const t0 = nowMs(), d = dOf(L, pl), S = L.S, cv = mkc(S * d, S * d), g = cv.getContext('2d'); g.scale(d, d); g.imageSmoothingEnabled = true;
      const P = N.pics, pics = { houses: ['cityB0', 'cityB1', 'cityB2', 'cityB3', 'cityB4', 'cityH0', 'cityH1', 'cityH2'].map(n => P[n]).filter(Boolean), bridge: P.cityBridge, stairs: P.cityStairs, tower: P.cityTower };
      BEHIND = []; const R = rnd(L.n === 'far' ? 1311 : L.n === 'mid' ? 2422 : 3533), Lu = Object.assign({}, L, { u: L.u * 40 });   // (u: layer px per model unit at T0 = 40)
      try { if (pics.houses.length) (L.n === 'far' ? composeFar : L.n === 'mid' ? composeMid : composeNear)(g, Lu, pics, R); } catch (e) { STATS.fail++; if (typeof console !== 'undefined') console.warn('R13_SAD_CITY ' + L.n, e); }
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = L.haze; g.fillRect(0, 0, S, S); g.fillStyle = SKIN; g.fillRect(0, 0, S, S);
      g.globalCompositeOperation = 'destination-over'; for (const f of BEHIND) f(); BEHIND = []; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      bloom(cv, L.bloom);
      N.out.push({ n: L.n, cv, par: L.par, S, d }); STATS.composeMs += nowMs() - t0; return true; });
    if (!pl.low) N.steps.push(() => { N.rain = paintRain(pl.dk); return true; });
    N.steps.push(() => { for (const n in N.pics) { const p = N.pics[n]; if (p && p.cv) p.cv.width = p.cv.height = 1; } N.pics = {}; return true; });
    return N; }
  /* the windows' and lamps' bloom: the layer halved three times (a soft average, on black), its bright parts kept (a threshold on the
     two smallest, their dark made clear) and laid back over itself, added */
  function keepBright(c2) { const g2 = c2.getContext('2d'); let im; try { im = g2.getImageData(0, 0, c2.width, c2.height); } catch (e) { return false; } const d = im.data;
    for (let i = 0; i < d.length; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]) / 255, k = m > 0.24 ? Math.pow((m - 0.24) / 0.76, 1.2) : 0; if (k <= 0) { d[i + 3] = 0; continue; }
      const a = m * k; d[i] = Math.min(255, d[i] / m); d[i + 1] = Math.min(255, d[i + 1] / m); d[i + 2] = Math.min(255, d[i + 2] / m); d[i + 3] = Math.round(a * 255); }
    g2.putImageData(im, 0, 0); return true; }
  function bloom(cv, a) { if (!(a > 0)) return; let src = cv; const tmp = []; for (let i = 0; i < 3; i++) { const w = Math.max(2, Math.ceil(src.width / 2)), h = Math.max(2, Math.ceil(src.height / 2)), c2 = mkc(w, h), g2 = c2.getContext('2d'); g2.imageSmoothingEnabled = true; if (!i) { g2.fillStyle = '#000'; g2.fillRect(0, 0, w, h); } g2.drawImage(src, 0, 0, w, h); tmp.push(c2); src = c2; }
    const ok = keepBright(tmp[2]) && keepBright(tmp[1]);
    if (ok) { const g = cv.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(tmp[2], 0, 0, cv.width, cv.height); g.globalAlpha = a * 0.7; g.drawImage(tmp[1], 0, 0, cv.width, cv.height); g.restore(); }
    for (const c2 of tmp) c2.width = c2.height = 1; }
  /* a sheet of silver rain (wrapping; laid between the layers, falling along the world's down) */
  function paintRain(dk) { const S = 512, q = cl(dk * 0.75, 0.4, 1), cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(919); g.scale(q, q); g.lineCap = 'round';
    for (let i = 0; i < 140; i++) { const x = R() * S, y = R() * S, l = 14 + R() * 30, a = 0.08 + R() * 0.2, lw = 0.6 + R() * 0.7; wrap9(S, x, y, l, (ox, oy) => { g.strokeStyle = `rgba(214,226,255,${a.toFixed(3)})`; g.lineWidth = lw; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox - l * 0.06, y + oy - l); g.stroke(); }); }
    return { cv, S }; }
  function freeSet(st) { if (!st) return; for (const L of st.layers || []) if (L.cv) L.cv.width = L.cv.height = 1; if (st.rain && st.rain.cv) st.rain.cv.width = st.rain.cv.height = 1; }
  /* one step toward the layers this sharpness and tile size want (true when they are ready) */
  function step(kb, T) { const pl = plan(kb, T);
    if (ST.layers && ST.flat && !ST.glRetry && !ST.next && K.glOk()) { ST.glRetry = 1; ST.key = ''; ST.T = 0; }   // (made in 2D while the GPU was still getting ready: once more, now it is)
    if (ST.key === pl.key && ST.layers) return true;
    if (ST.layers && ST.T && T / ST.T < 1.3 && T / ST.T > 0.55 && ST.key.split('T')[0] === pl.key.split('T')[0]) return true;   // (a zoom's change: the layers scaled; made afresh only zoomed well in or far out)
    if (!ST.next || ST.next.key !== pl.key) { if (ST.next) for (const n in ST.next.pics) { const p = ST.next.pics[n]; if (p && p.cv) p.cv.width = p.cv.height = 1; } ST.next = start(pl); }
    const N = ST.next; if (N.i < N.steps.length) { STATS.jobs++; let ok = false; try { ok = N.steps[N.i](); } catch (e) { STATS.fail++; ok = true; if (typeof console !== 'undefined') console.warn('R13_SAD_CITY', e); } if (ok) N.i++; }
    if (N.i >= N.steps.length) { freeSet(ST); ST.layers = N.out; ST.rain = N.rain; ST.key = N.key; ST.flat = N.flat; ST.T = N.pl.T; ST.next = null; if (!ST.t0) ST.t0 = nowMs(); STATS.builds++; STATS.ready = 1;
      let b = 0; for (const L of ST.layers) b += L.cv.width * L.cv.height * 4; if (ST.rain) b += ST.rain.cv.width * ST.rain.cv.height * 4; STATS.bytes = b; STATS.tiles = ST.layers.map(L => L.n + ':' + L.cv.width).join(' '); return true; }
    return !!ST.layers; }
  /* the loading screen's steps (each one step; extras do nothing) */
  function jobs(kb, T) { const J = []; for (let i = 0; i < PICS.length + 6; i++) J.push(() => { try { step(kb, T); } catch (e) { /* (later, in play) */ } }); return J; }

  /* ======================= per frame (into the lake's buffer g, in the world's turned frame) ======================= */
  function lay(g, cv, S, ox, oy, x0, y0, w, h) { const sx = ((ox % S) + S) % S, sy = ((oy % S) + S) % S; for (let y = y0 - ((y0 - sy) % S + S) % S; y < y0 + h; y += S) for (let x = x0 - ((x0 - sx) % S + S) % S; x < x0 + w; x += S) { g.drawImage(cv, x, y, S, S); STATS.drawn++; } }
  /* the deep haze: the lake's indigo darkening toward the view's edges, a golden glow round its middle (where the fold closes, far
     down), the lake's skin tint over it (a small picture made once, stretched over the view) */
  function basePic() { if (ST.base) return ST.base; const w = 96, h = 192, cv = mkc(w, h), g = cv.getContext('2d');
    let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0E1230'); gr.addColorStop(0.35, '#161C48'); gr.addColorStop(0.7, '#1E2A62'); gr.addColorStop(1, '#2A3470'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h / 2); g.scale(1, h / w); gr = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.62); gr.addColorStop(0, 'rgba(255,206,130,.42)'); gr.addColorStop(0.3, 'rgba(232,160,80,.22)'); gr.addColorStop(0.7, 'rgba(150,100,120,.06)'); gr.addColorStop(1, 'rgba(120,90,140,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(-w, -w, w * 2, w * 2); g.restore();
    g.fillStyle = SKIN; g.fillRect(0, 0, w, h); return (ST.base = cv); }
  const cityOff = () => { try { return typeof window !== 'undefined' && window.__R13_CITY_OFF === 1; } catch (e) { return false; } };   // (tests: the lake without the town)
  function draw(g, o) { if (cityOff() || !step(o.kb, o.T)) return false; STATS.frames++;
    const { x0, y0, w, h, wx, wy, u } = o, t = K.calm() ? 0 : o.t || 0, P = o.base, lake = 1 - u, sc = o.T / 40, fade = cl((nowMs() - ST.t0) / 900, 0, 1);
    // the haze at depth (the golden glow in it); from the underside the starry dark and its galaxy
    g.globalAlpha = 1; g.drawImage(basePic(), x0, y0, w, h);
    if (u > 0.001) { g.globalAlpha = u; g.drawImage(P.under, 0, 0, 4, 512, x0, y0, w, h); lay(g, P.stars, 512, -wx * 0.06, -wy * 0.06, x0, y0, w, h); if (P.galaxy) lay(g, P.galaxy, 1024, -wx * 0.1 - t * 1.2, -wy * 0.1 + 300, x0, y0, w, h); }
    // the layers, deep to near (each anchored to the world at its depth, the lake's skin already in them); the rain between the last two
    const n = ST.layers.length; ST.layers.forEach((L, i) => { g.globalAlpha = fade; lay(g, L.cv, L.S * sc, -wx * L.par, -wy * L.par, x0, y0, w, h);
      if (i === n - 2 && ST.rain && !K.still()) { g.globalAlpha = 0.55 * fade; lay(g, ST.rain.cv, ST.rain.S * sc * 0.8, -wx * 0.42 + Math.sin(t * 0.1) * 6, -wy * 0.42 + t * 260, x0, y0, w, h); } });
    // the lake's silver ripples; seen from below, the light's rings on its skin
    if (lake > 0.001) { g.globalAlpha = 0.9 * lake; lay(g, P.ripple, 512, -wx * 0.7 - t * 3, -wy * 0.7 + Math.sin(t * 0.4) * 3, x0, y0, w, h); }
    if (u > 0.001 && P.caus) { g.globalAlpha = u * 0.7; lay(g, P.caus, 512, -wx * 0.55 + Math.sin(t * 0.3) * 8, -wy * 0.55 + t * 2, x0, y0, w, h); }
    g.globalAlpha = 1; return true; }

  function release() { freeSet(ST); if (ST.base) ST.base.width = ST.base.height = 1; ST.base = null; ST.t0 = 0; ST.flat = 0; ST.glRetry = 0; ST.layers = null; ST.rain = null; ST.key = ''; if (ST.next) for (const n in ST.next.pics) { const p = ST.next.pics[n]; if (p && p.cv) p.cv.width = p.cv.height = 1; } ST.next = null; STATS.ready = 0; STATS.bytes = 0; STATS.released++; }
  return { draw, jobs, step, release, BV, get _layers() { return ST.layers; }, get stats() { return Object.assign({ pending: ST.next ? ST.next.i + '/' + ST.next.steps.length : '' }, STATS); } };
})();
if (typeof window !== 'undefined') window.R13_SAD_CITY = R13_SAD_CITY;
