/* ---------- v478 BE: The Basilica of the Veiled Eye repainted in 2.5D (Rift 09's three lands, their props, hazards, doors) ----------
   Rift 09 rebuilt to the standard of Rifts 06 / 07 / 08 (v472 YE, v474 LE, v476 HE): every solid piece of the rift is painted ONCE into its
   own cached picture by the Drowned Belfry's software shading pass (BELPROPS.kit, 20n9; the extra primitives are Rift 06's
   YUG_PROPS.kitx: lump, plate, disc, prism), each land in its own light:
     clo  (the Outer Cloister, section 1): a high mountain dusk: a warm pale key on the calcite, slate shadows, the slits' red as the rim,
          the ochre dust's warm bounce
     crt  (the Calcite Courtyard, section 2): open sky over the navy-grey court: a cool lavender key, deep blue-violet shadows, an ochre rim
     snc  (the Petrified Sanctuary, section 3): the dark of the inner sanctuary: a dim warm key, near-black shadows, a strong red rim
   then finished with a soft ink edge. Nothing is painted per frame: the frame lays the pictures down; what glows (the eye stones under
   their lids, a basalt block's red crack, the split monolith's seam, the spires' veiled light, the shrines' red) is the GPU painter's
   light (FGFX, 20k6h; BE-FX 750..753 and glows), lowFx respected; without it the pictures stay and the light is left out.
   The materials are the rift's own: calcite (pale cream, sugary sparkle, ochre veins, chalky), basalt (black-blue, vesicles, a faint
   sheen where it is worked), ochre (dust and inlay), the courtyard's navy-grey stone, the sanctuary's volcanic slabs with ochre inlay, and
   the eye stones (calcite lids sealed over a seam with three lash grooves).
   Props (DunWorld.PROPS through the engine's prop cache, so BREAK_FX shatters these pictures in their own materials, each break adding
   its own debris (calcite chips and chalk, basalt shards, ochre dust, petrified leaves) and a feathered GPU burst; a clean floor after):
   narrowpillar, stonebanner, beaststatue, eyelidmonolith, eyepylon, calcitecairn, purifybasin, veilarch, hornpillar, petrifiedplant,
   eyeshrine, basaltblock, veilshard, eyespire, splitmonolith; v 0..1 painted, 2..3 the same mirrored. Only in the three lands.
   Textures (made once per sharpness and land, wrapping): floor (FN tiles square, continuous: calcite flagstones with ochre grout,
   crust and worn carved eyes; navy court slabs with ochre joints, calcite blooms and dust; black volcanic slabs with ochre inlay and
   faint red seams), bank (a wall's face: basalt courses leaning inward, a calcite string course, carved closed eyes, red stains),
   roof, cliff (over the chasm), bridge (a calcite slab on black beams) and bunder. The lands (BIOMES.cloister / courtyard / sanctuary):
   floorFn, wallFn, roofFn, cliffTint, bridgeFn, bridgeEdge, floorUnder, floor as getters (the old art whenever the painter is off).
   The ceiling slits' red light (20zt2 stripes(), through BAS.gl.stripes): soft bands of red light across the floor on the GPU (BE-FX 750),
   restrained and still (never a lane, no edge), dust turning in them; the old 2D motes become GPU dust (BAS.gl.motes).
   Hazards: the lands' 'laser' (20b: its rule, timing and damage) has a GPU tell: a gaze line of red light kindling from its ends (BE-FX
   753; no dashed box).
   The exits are the Drowned Belfry's doors (BEL_DOORS, 20n9d), themed 'bascloister' / 'bascourt' / 'bassanct' (calcite, navy stone or
   basalt with ochre; dark gilt bronze; a warm, lavender or red light). Positions, labels and progression stay the stage's own.
   Hooks: RIFT_BY_ID.basilica.everyStage (chained), .preload (chained), DunWorld.dropProps (chained), BREAK_FX.prop (chained).
   window.__BASP = 0 (or __BELP = 0) turns all of it off (the old 2D art); __BASP_GL = 0 the GPU's part only. */
var BAS_PROPS = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__BASP === 0 || window.__BELP === 0);
  const BP = () => (!off() && HAS_W && window.BELPROPS && window.BELPROPS.kit && window.YUG_PROPS && window.YUG_PROPS.kitx) ? window.BELPROPS : null;
  const XK = () => window.YUG_PROPS.kitx;
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const md = (a, n) => ((a % n) + n) % n;
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return m ? Math.max(0.5, Math.min(3, Math.hypot(m.a, m.b))) : 1; };
  const STATS = { painted: 0, paintMs: 0, draws: 0, misses: 0, released: 0, tex: 0, texMs: 0, land: 0, pieces: 0, breaks: 0, empty: 0, tells: 0, lights: 0, dust: 0, stripes: 0 };
  // the rift's palette (BAS) and its light colours
  const CAL = '#D8D1BB', CAL_HI = '#F0EBDB', OCH = '#A18E65', OCH_HI = '#C4B38C', RED = '#BF675D', RED_HI = '#E08A7E', ROSE = '#FF8A7A', LAV = '#C9C5EC';
  const E_RED = [1.0, 0.34, 0.28], E_ROSE = [1.0, 0.55, 0.48], E_OCH = [1.0, 0.76, 0.42], E_LAV = [0.72, 0.68, 1.0];

  /* ======================= the light of each land ======================= */
  const LIGHT = {
    clo: { a0: [0.12, 0.11, 0.11], a1: [0.06, 0.055, 0.06], e0: [0.12, 0.1, 0.08], e1: [0.44, 0.41, 0.4], k: [1.24, 1.15, 1.0], rim: [0.62, 0.3, 0.26], bo: [0.17, 0.14, 0.09] },
    crt: { a0: [0.09, 0.09, 0.16], a1: [0.06, 0.06, 0.13], e0: [0.08, 0.08, 0.14], e1: [0.42, 0.42, 0.62], k: [1.02, 1.0, 1.18], rim: [0.8, 0.6, 0.32], bo: [0.13, 0.11, 0.08] },
    snc: { a0: [0.1, 0.075, 0.08], a1: [0.05, 0.035, 0.04], e0: [0.1, 0.06, 0.06], e1: [0.34, 0.25, 0.25], k: [1.1, 0.98, 0.9], rim: [0.92, 0.32, 0.26], bo: [0.16, 0.08, 0.06] } };
  const BIO_L = { cloister: 'clo', courtyard: 'crt', sanctuary: 'snc' };
  const INK = { clo: [30, 24, 26], crt: [16, 16, 34], snc: [14, 9, 11] };
  // (the floors and wall tops lie flat: the land's rim light would wash every one of them; a texture is lit with a quarter of it)
  const LIGHT_T = {}; for (const k in LIGHT) LIGHT_T[k] = Object.assign({}, LIGHT[k], { rim: LIGHT[k].rim.map(v => v * 0.25), bo: LIGHT[k].bo.map(v => v * 0.6) });
  function litT(K, name, fn) { const L = K.LIGHTS.bel, save = {}; for (const k in L) save[k] = L[k]; Object.assign(L, LIGHT_T[name] || LIGHT_T.clo); try { fn(); } finally { for (const k in save) L[k] = save[k]; } }
  function lit(K, name, fn) { const L = K.LIGHTS.bel, save = {}; for (const k in L) save[k] = L[k]; Object.assign(L, LIGHT[name] || LIGHT.clo); try { fn(); } finally { for (const k in save) L[k] = save[k]; } }
  const bioOf = B => { if (!B || typeof BIOMES === 'undefined') return null; return B === BIOMES.cloister ? 'cloister' : B === BIOMES.courtyard ? 'courtyard' : B === BIOMES.sanctuary ? 'sanctuary' : null; };
  const LOF = B => { const b = bioOf(B); return b ? BIO_L[b] : null; };

  /* ======================= noise that wraps (for the textures) ======================= */
  function pvn(x, y, p, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = p | 0 || 1;
    const X0 = ((xi % q) + q) % q, X1 = (X0 + 1) % q, Y0 = ((yi % q) + q) % q, Y1 = (Y0 + 1) % q, a = hh(X0, Y0, s), b = hh(X1, Y0, s), c = hh(X0, Y1, s), d = hh(X1, Y1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  let DOM = 6; const wn = (x, y, f, s) => pvn(x * f, y * f, Math.max(1, Math.round(DOM * f)), s);
  // one noise for the materials: periodic while a texture is made (GK set), the kit's own for a picture
  let GK = null, KK = null;
  const nf = (x, y, f, s) => GK ? wn(x, y, f, s) : KK.vn(x * f + s * 3.17, y * f - s * 1.31);
  const fb = (x, y, f, s) => nf(x, y, f, s) * 0.52 + nf(x, y, f * 2, s + 7) * 0.3 + nf(x, y, f * 4, s + 13) * 0.18;
  const MM = () => (GK || KK).M;

  /* ======================= materials ======================= (each sets the kit's M; u, v surface coordinates in tiles) */
  const glowAdd = (M, e, k) => { M.er += e[0] * k; M.eg += e[1] * k; M.eb += e[2] * k; };
  // calcite: pale cream, chalky, a sugary sparkle, faint ochre veins, little pits; tone t
  function calcM(u, v, sd, t, o) { const M = MM(), g = fb(u, v, 1.5, sd), f = nf(u, v, 12, sd + 3), sp = nf(u, v, 30, sd + 5), k = (t || 1) * (0.86 + 0.2 * g + 0.05 * (f - 0.5));
    M.r = 0.84 * k; M.g = 0.8 * k; M.b = 0.7 * k; M.rg = 0.74; M.cc = 0.06;
    const vein = ss(0.025, 0.0, Math.abs(nf(u + 0.6 * g, v, 1.2, sd + 9) - 0.5)) * ss(0.45, 0.7, nf(u, v, 0.6, sd + 11)); if (vein > 0) { M.r = lerp(M.r, 0.62, vein * 0.7); M.g = lerp(M.g, 0.52, vein * 0.7); M.b = lerp(M.b, 0.36, vein * 0.7); }
    if (sp > 0.84) { const s2 = (sp - 0.84) * 5; M.r += 0.08 * s2; M.g += 0.08 * s2; M.b += 0.08 * s2; M.cc = 0.35; M.rg = 0.3; }
    if (f < 0.18) M.ao *= 0.78 + f; if (o && o.smooth) { M.rg = 0.5; M.cc = 0.18; } }
  // basalt: black blue-grey, fine vesicles, a faint sheen where it is worked
  function basM(u, v, sd, t, worked) { const M = MM(), g = fb(u, v, 2.2, sd), ve = nf(u, v, 26, sd + 2), k = (t || 1) * (0.78 + 0.36 * g);
    M.r = 0.13 * k; M.g = 0.13 * k; M.b = 0.155 * k; M.rg = worked ? 0.38 : 0.6; M.cc = worked ? 0.22 : 0.08; if (ve > 0.78) M.ao *= 1 - (ve - 0.78) * 2.4; if (nf(u, v, 7, sd + 4) > 0.8) { M.r *= 1.18; M.g *= 1.18; M.b *= 1.22; } }
  // ochre: earth yellow-brown, dust or polished inlay
  function ochM(u, v, sd, t, polished) { const M = MM(), g = fb(u, v, 3, sd), k = (t || 1) * (0.84 + 0.3 * g); M.r = 0.62 * k; M.g = 0.5 * k; M.b = 0.31 * k; M.rg = polished ? 0.3 : 0.88; M.cc = polished ? 0.4 : 0; if (polished) { M.mt = 0.25; M.fr = 0.7; M.fg = 0.55; M.fb = 0.3; } }
  // the courtyard's stone: navy purple-grey, its grain, pale specks
  function navyM(u, v, sd, t) { const M = MM(), g = fb(u, v, 2, sd), f = nf(u, v, 18, sd + 3), k = (t || 1) * (0.9 + 0.14 * g + 0.04 * (f - 0.5)); M.r = 0.25 * k; M.g = 0.26 * k; M.b = 0.37 * k; M.rg = 0.62; M.cc = 0.08; if (f > 0.86) { M.r *= 1.3; M.g *= 1.3; M.b *= 1.25; } if (f < 0.15) M.ao *= 0.8; }
  // the navy shard's lit, mid and dark faces (the 2D's three tones), crystalline
  const SHARD = [[0.86, 0.84, 0.92], [0.5, 0.49, 0.66], [0.1, 0.1, 0.18]];
  function shardM(face, u, v, sd, tip) { const M = MM(), g = fb(u, v, 2.5, sd), c = SHARD[face < 0 ? 0 : face > 0 ? 2 : 1], k = 0.85 + 0.25 * g; M.r = c[0] * k; M.g = c[1] * k; M.b = c[2] * k; M.rg = 0.3; M.cc = 0.4; if (tip) { M.r *= 1.1; M.g *= 1.1; M.b *= 1.12; } }
  // a sealed eye stone: a calcite lid over a seam (lid fold, the seam's groove, three lash grooves under it); dx, dy over the almond
  // (-1..1); open > 0: the lids part over a wet red iris and a black slit pupil
  function eyeM(dx, dy, sd, col, open) { const M = MM(); calcM(dx * 0.6, dy * 0.6, sd, col || 1, { smooth: true });
    const fold = Math.abs(dy + 0.42 + 0.25 * (1 - dx * dx)), seam = Math.abs(dy - 0.08 * (1 - dx * dx)), o = clamp(open || 0, 0, 1);
    if (o > 0.02 && Math.abs(dy) < o * 0.8 * (1 - dx * dx)) { irisM(dx, dy / Math.max(0.2, o), sd); return; }
    if (seam < 0.07) { M.ao *= 0.45 + seam * 6; M.r *= 0.7; M.g *= 0.66; M.b *= 0.64; }
    else if (fold < 0.07 && dy < 0) M.ao *= 0.8 + fold * 2;
    for (const u of [-0.42, 0, 0.42]) { const t = clamp((dy - 0.2) / 0.45, 0, 1), lx = u * (1 + 0.25 * t); if (dy > 0.15 && dy < 0.68 && Math.abs(dx - lx) < 0.045) M.ao *= 0.6; }
    if (dy < -0.1) { M.r *= 1.04; M.g *= 1.03; M.b *= 1.02; } }
  // a wet red iris: radial fibres, a dark limbal ring, a black slit pupil, a key glint (cc 1)
  function irisM(dx, dy, sd) { const M = MM(), r = Math.hypot(dx, dy * 1.1), an = Math.atan2(dy, dx), fib = 0.75 + 0.25 * Math.sin(an * 23 + nf(dx, dy, 6, sd) * 6);
    M.r = 0.62 * fib; M.g = 0.14 * fib; M.b = 0.12 * fib; M.rg = 0.05; M.cc = 1; M.mt = 0; if (r > 0.72) { const k = ss(0.72, 0.95, r); M.r *= 1 - 0.6 * k; M.g *= 1 - 0.6 * k; M.b *= 1 - 0.5 * k; }
    if (Math.abs(dx) < 0.13 * (1 - dy * dy)) { M.r = 0.03; M.g = 0.02; M.b = 0.025; } glowAdd(M, E_RED, 0.12 * (1 - r)); }

  /* ======================= shape helpers ======================= */
  const contact = (K, S, rx, ry, a, x, y) => K.contact(S, x || 0, y == null ? 0.03 : y, rx, ry, a);
  // an almond's outline (w wide, half height hgt) as points about (cx, cy)
  const almond = (cx, cy, w, hgt, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push([cx - w / 2 + w * t, cy - hgt * 4 * t * (1 - t)]); } for (let i = n - 1; i > 0; i--) { const t = i / n; o.push([cx - w / 2 + w * t, cy + hgt * 4 * t * (1 - t)]); } return o; };
  // a sealed eye stone set in a thing: an almond plate of calcite with its seam and lashes (open: parts over the iris)
  function eyeStone(K, S, cx, cy, w, sd, o) { o = o || {}; const X = XK(), hg = w * 0.24; X.plate(K, S, almond(cx, cy, w, hg, 14), o.n || [0, 1, 0.1], Math.min(0.06, w * 0.08), (x, y) => eyeM((x - cx) / (w / 2), (y - cy) / hg, sd, o.tone, o.open)); S.unlock(); }
  // rubble at a thing's foot: a few small stones
  function rubble(K, S, R, n, w, sd, mat) { const X = XK(); for (let i = 0; i < n; i++) { const x = (R() - 0.5) * w * 2, y = 0.02 + R() * 0.16, r = 0.05 + R() * 0.09; contact(K, S, r * 1.3, r * 0.45, 0.35, x, y + 0.02); X.lump(K, S, x, y - r * 0.4, r, r * 0.7, { amp: 0.2, fr: 3, sd: sd + i * 7, bump: 0.4, leaf: 8, mat: (dx, dy, ao, e, nz, wx, wy) => mat(wx * 3, wy * 3, sd + i, i) }); } S.unlock(); }
  const quadPts = (x0, y0, x1, y1, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); } return o; };
  const bez = (p0, p1, p2, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; o.push([a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]]); } return o; };
  // a carved closed eye on a face (local x across, y down, the eye's centre at 0,0, w wide): true where the groove is
  function carvedEye(x, y, w) { const k = x / (w / 2); if (Math.abs(k) > 1.05) return false; const arc = 0.22 * w * (1 - k * k); if (Math.abs(y - arc * 0.35) < w * 0.045) return true;
    for (const u of [-0.45, 0, 0.45]) { const t = (y - arc * 0.4) / (w * 0.3); if (t > 0.05 && t < 1 && Math.abs(k - u * (1 + 0.3 * t)) < 0.07) return true; } return false; }
  // a stone banner's sheet (hanging from y0, w wide, h tall, stiff points at its foot) about cx
  const sheetPts = (cx, y0, w, h, n) => { const o = [[cx - w / 2, y0], [cx + w / 2, y0], [cx + w / 2, y0 + h * 0.78]]; for (let i = 1; i < n * 2; i++) { const u = i / (n * 2); o.push([cx + w / 2 - u * w, y0 + h * (i % 2 ? 1 : 0.8)]); } o.push([cx - w / 2, y0 + h * 0.78]); return o; };
  function sheetMat(cx, y0, w, h, v, sd, tone) { return (x, y, ao, e) => { calcM(x * 2, y * 2, sd, tone || 1, { smooth: true }); const M = MM(), ry = (y - y0) / h, lx = x - cx;
    if (Math.abs(ry - 0.12) < 0.035 || Math.abs(ry - 0.64) < 0.025) { ochM(x * 3, y * 3, sd, 1, true); return; } if (Math.abs(ry - 0.165) < 0.008) { M.r = 0.06; M.g = 0.06; M.b = 0.07; return; }
    const gl = (v | 0) % 3; if (gl === 0 ? carvedEye(lx, y - (y0 + h * 0.36), w * 0.6) : gl === 1 ? (Math.abs(lx) < w * 0.26 && [0.3, 0.38, 0.46].some(q => Math.abs(ry - q) < 0.012)) : carvedEye(lx, y - (y0 + h * 0.4), w * 0.5)) { M.r *= 0.35; M.g *= 0.34; M.b *= 0.36; M.ao *= 0.6; }
    if (e > 0.5) { M.r *= 1.08; M.g *= 1.08; M.b *= 1.06; } }; }

  /* ======================= the props ======================= */
  // (box: the picture's box about its feet in tiles; paint(K, S, v, L); el: its element; hp)
  const DEF = {
    /* a tall narrow square pillar of calcite on a black plinth, drums jointed, an ochre band near its capital (v1: a closed eye carved) */
    narrowpillar: { box: v => [-0.6, -(4.45 + v * 0.2), 0.6, 0.4], el: 'earth', hp: 3,
      paint(K, S, v, L) { const H = 3.95 + v * 0.2, sd = 11 + v * 7, R = K.R1(13 + v);
        contact(K, S, 0.62, 0.24, 0.6);
        K.rbox(S, 0, 0.06, 0.36, 0.28, 0, 0.3, 0.04, (f, u, vv) => basM(u * 3, vv * 3, sd, 1, f === 't')); S.unlock();
        K.rbox(S, 0, 0.04, 0.27, 0.21, 0.3, 0.44, 0.03, (f, u, vv) => calcM(u * 3, vv * 3, sd + 1, 0.92)); S.unlock();
        K.rbox(S, 0, 0.02, 0.165, 0.14, 0.44, H - 0.42, 0.025, (f, u, vv) => { calcM(u * 2.5, vv * 1.4, sd + 2, v ? 0.93 : 1); const M = MM();
          if (md(vv - 0.44, 0.62) < 0.022) M.ao *= 0.66; if (f === 'f' && Math.abs(vv - (H - 0.72)) < 0.045) ochM(u * 3, vv * 3, sd, 1, true); else if (f === 'f' && Math.abs(vv - (H - 0.78)) < 0.012) { M.r *= 0.15; M.g *= 0.15; M.b *= 0.16; }
          if (v && f === 'f' && carvedEye(u, -(vv - H * 0.55), 0.26)) { M.r *= 0.42; M.g *= 0.4; M.b *= 0.42; } }); S.unlock();
        K.rbox(S, 0, 0.02, 0.23, 0.19, H - 0.42, H - 0.22, 0.03, (f, u, vv) => calcM(u * 3, vv * 3, sd + 3, 1.05)); S.unlock();
        K.rbox(S, 0, 0.02, 0.27, 0.22, H - 0.22, H - 0.08, 0.03, (f, u, vv) => basM(u * 3, vv * 3, sd + 4, 1.1, true)); S.unlock();
        rubble(K, S, R, 2, 0.5, sd + 9, (u, vv, s) => calcM(u, vv, s, 0.9)); K.ink(S, INK[L], 0.42); } },
    /* a rigid stone banner on a black pole: a crossbar high up, the calcite sheet hanging stiff, cut into points, ochre bands, a glyph */
    stonebanner: { box: () => [-0.55, -4.45, 1.3, 0.4], el: 'earth', hp: 3,
      paint(K, S, v, L) { const X = XK(), sd = 31 + v * 9;
        contact(K, S, 0.75, 0.24, 0.55, 0.3);
        K.rbox(S, 0, 0.05, 0.26, 0.2, 0, 0.22, 0.04, (f, u, vv) => basM(u * 3, vv * 3, sd, 1, f === 't')); S.unlock();
        K.tube(S, [[0, -0.2], [0, -3.92]], 0.07, 0.06, (t, s2) => basM(t * 6, s2, sd + 1, 1.15, true)); S.unlock();
        X.prism(K, S, 0, -3.92, 0.11, 0.09, 0.06, 0.24, 0, (f, q, wt) => ochM(q, wt * 3, sd, 1.1, true)); S.unlock();
        K.tube(S, [[-0.08, -3.55], [0.88, -3.55]], 0.05, 0.05, (t, s2) => basM(t * 6, s2, sd + 2, 1.1, true)); S.unlock();
        X.plate(K, S, sheetPts(0.42, -3.5, 0.74, 2.6, 3), [0.1, 1, 0.04], 0.035, sheetMat(0.42, -3.5, 0.74, 2.6, v, sd + 3)); S.unlock();
        K.ink(S, INK[L], 0.42); } },
    /* an abstract stone beast curled round an eye stone on a black plinth: a thick C of a body, tucked legs, a blunt head, back knobs */
    beaststatue: { box: () => [-1.15, -2.0, 1.15, 0.42], el: 'earth', hp: 4,
      paint(K, S, v, L) { const X = XK(), sd = 51 + v * 11, s = 0.95, mat = v % 2 ? (u, vv, q) => ochM(u, vv, q, 1.05, true) : (u, vv, q) => calcM(u, vv, q, 0.9, { smooth: true });
        contact(K, S, 1.0, 0.32, 0.6);
        K.rbox(S, 0, 0.06, 0.76, 0.36, 0, 0.32, 0.05, (f, u, vv) => { basM(u * 2, vv * 2, sd, 1, f === 't'); if (f === 'f' && Math.abs(vv - 0.26) < 0.025) ochM(u * 3, vv, sd, 1, true); }); S.unlock();
        const by = -0.38, P = (x, y) => [x * s, by + y * s];
        eyeStone(K, S, -0.05 * s, by - 0.52 * s, 0.6 * s, sd + 5, { tone: v % 2 ? 1 : 1.06 });
        for (const [lx, ly] of [[-0.35, -0.06], [0.3, -0.05]]) X.lump(K, S, lx * s, by + ly * s, 0.2 * s, 0.1 * s, { amp: 0.08, fr: 2, sd: sd + lx * 9, bump: 0.2, leaf: 5, flat: 0.4, mat: (dx, dy, ao, e, nz, wx, wy) => mat(wx * 2, wy * 2, sd + 3) }); S.unlock();
        const body = bez(P(0.55, -0.22), P(0.78, -0.92), P(0.1, -1.06)).concat(bez(P(0.1, -1.06), P(-0.72, -1.12), P(-0.6, -0.45)).slice(1)).concat(bez(P(-0.6, -0.45), P(-0.55, -0.1), P(-0.2, -0.14)).slice(1));
        K.tube(S, body, 0.19 * s, 0.12 * s, (t, s2) => { mat(t * 5, s2, sd + 1); if (Math.abs(s2) > 0.85) MM().ao *= 0.9; }); S.unlock();
        X.plate(K, S, [P(0.42, -0.44), P(0.8, -0.3), P(0.74, -0.02), P(0.4, -0.06)], [0.5, 1, 0.25], 0.05, (x, y) => mat(x * 3, y * 3, sd + 2)); S.unlock();
        for (let i = 0; i < 3; i++) { const u = 0.25 + i * 0.22, px = 0.55 - u * 1.1, py = -(0.97 + Math.sin(u * Math.PI) * 0.2); K.ball(S, px * s, by + py * s, 0.075 * s, 0.07 * s, () => mat(i, i, sd + 7)); } S.unlock();
        K.ink(S, INK[L], 0.42); } },
    /* a monolithic closed eyelid carved into a mass of black mountain rock: the heavy calcite lid, its fold, seam and lashes; an ochre band */
    eyelidmonolith: { box: () => [-2.1, -4.0, 2.1, 0.5], el: 'earth', hp: 6,
      paint(K, S, v, L) { const X = XK(), sd = 71 + v * 13, R = K.R1(73 + v);
        contact(K, S, 2.0, 0.55, 0.6);
        X.lump(K, S, 0, -1.72, 1.9, 1.88, { amp: 0.13, fr: 2.2, sd, bump: 0.5, leaf: 5, flat: 0.25, mat: (dx, dy, ao, e, nz, wx, wy) => { basM(wx * 1.2, wy * 1.2, sd, 1.05); const M = MM(); const crk = Math.abs(nf(wx * 0.5, wy * 0.12, 3, sd + 3) - 0.5); if (crk < 0.03) M.ao *= 0.55;
          if (Math.abs(wy + 0.55) < 0.04 && Math.abs(wx) < 1.35) ochM(wx * 3, wy * 3, sd, 1.05, true); if (nz > 0.6) { M.r *= 1.15; M.g *= 1.15; M.b *= 1.2; } } }); S.unlock();
        X.plate(K, S, almond(0, -1.8, 3.0, 0.72, 20), [0, 1, 0.12], 0.12, (x, y, ao, e) => { eyeM(x / 1.5, (y + 1.8) / 0.72, sd + 2, 0.95); const M = MM(); if (e > 0.4) { M.r *= 0.85; M.g *= 0.84; M.b *= 0.84; } if (Math.abs((y + 1.8) / 0.72 - 0.08 * (1 - (x / 1.5) ** 2)) < 0.03) glowAdd(M, E_RED, 0.05); }); S.unlock();
        rubble(K, S, R, 5, 1.8, sd + 30, (u, vv, s2) => basM(u, vv, s2, 1)); K.ink(S, INK[L], 0.42); } },
    /* a dead eye pylon of the cloister: a tapering black monolith on a stepped foot, calcite bands, its socket empty and cracked, stained */
    eyepylon: { box: () => [-0.85, -4.95, 0.95, 0.42], el: 'dark', hp: 4,
      paint(K, S, v, L) { const X = XK(), sd = 91 + v * 5, y0 = -0.52, H = 3.6, wb = 0.5, wt = 0.3, ey = y0 - H * 0.72;
        contact(K, S, 0.85, 0.3, 0.6);
        K.rbox(S, 0, 0.06, 0.65, 0.36, 0, 0.3, 0.04, (f, u, vv) => basM(u * 3, vv * 3, sd, 1.1, f === 't')); S.unlock();
        K.rbox(S, 0, 0.04, 0.5, 0.28, 0.3, 0.52, 0.04, (f, u, vv) => ochM(u * 3, vv * 3, sd, 0.75)); S.unlock();
        const face = (x, y, ao, e, side) => { basM(x * 2, y * 1.2, sd + side, side ? 0.75 : 1, true); const M = MM(), u = (y0 - y) / H;
          if (!side) { if (Math.abs(u - 0.18) < 0.012 || Math.abs(u - 0.3) < 0.012) calcM(x * 3, y * 3, sd, 0.95); else if (Math.abs(u - 0.24) < 0.008) ochM(x * 3, y * 3, sd, 1.1, true);
            const ex = x / 0.28, eyv = (y - ey) / 0.13; if (Math.abs(eyv) < (1 - ex * ex) && Math.abs(ex) < 1) { M.r = 0.03; M.g = 0.03; M.b = 0.04; M.ao = 0.4; M.cc = 0; }
            else if (Math.abs(x - 0.06 + (y - ey) * 0.08) < 0.018 && y > ey && y < ey + 1.0) { M.r = lerp(M.r, 0.3, 0.6); M.g *= 0.8; M.b *= 0.8; }
            const ck = Math.abs(nf(x * 0.6, y * 0.3, 5, sd + 7) - 0.5); if (ck < 0.02 && Math.abs(y - ey) < 0.6) M.ao *= 0.5; } if (e > 0.6) { M.r *= 1.3; M.g *= 1.3; M.b *= 1.35; } };
        X.plate(K, S, [[wb, y0], [wb + 0.16, y0 - 0.1], [wt + 0.16, y0 - H - 0.1], [wt, y0 - H]], [0.85, 0.35, 0.08], 0.02, (x, y, ao, e) => face(x, y, ao, e, 1)); S.unlock();
        X.plate(K, S, [[-wb, y0], [wb, y0], [wt, y0 - H], [-wt, y0 - H]], [-0.1, 1, 0.05], 0.03, (x, y, ao, e) => face(x, y, ao, e, 0)); S.unlock();
        for (const u of [-0.6, 0, 0.6]) X.prism(K, S, u * wt, y0 - H + 0.02, 0.07, 0.05, 0.08, 0.28 - Math.abs(u) * 0.1, u * 0.2, (f, q, wt2) => basM(q, wt2 * 3, sd + 9, f === -1 ? 1.4 : 0.9, true)); S.unlock();
        K.ink(S, INK[L], 0.42); } },
    /* a cairn of calcite lumps, the stone of what the gaze has turned, a sealed eye stone on top */
    calcitecairn: { box: () => [-1.05, -1.65, 1.05, 0.42], el: 'earth', hp: 3,
      paint(K, S, v, L) { const X = XK(), sd = 111 + v * 9, R = K.R1(113 + v * 5);
        contact(K, S, 0.95, 0.3, 0.55);
        for (let i = 0; i < 7; i++) { const u = i / 7, x = (R() - 0.5) * (0.9 - u * 0.6), y = -(0.12 + u * 0.75), r = 0.28 - u * 0.1; X.lump(K, S, x, y, r * 1.1, r * 0.8, { amp: 0.14, fr: 2.4, sd: sd + i * 5, bump: 0.45, leaf: 8, flat: 0.3, mat: (dx, dy, ao, e, nz, wx, wy) => calcM(wx * 2, wy * 2, sd + i, i % 3 ? 1 : 0.88) }); S.unlock(); }
        eyeStone(K, S, 0.1, -0.98, 0.48, sd + 3); K.ink(S, INK[L], 0.42); } },
    /* a purification basin: a high pale rim of calcite blocks (two gaps), a still milky pool over the ochre floor, a closed eye carved under it */
    purifybasin: { box: () => [-1.5, -0.95, 1.5, 0.62], el: 'water', hp: 4,
      paint(K, S, v, L) { const X = XK(), sd = 131 + v * 7, rx = 1.1, ry = 0.42;
        contact(K, S, 1.35, 0.5, 0.5, 0, 0.08);
        const blocks = []; for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; if (Math.abs(Math.cos(a)) > 0.93) continue; blocks.push([Math.cos(a) * rx, -0.08 + Math.sin(a) * ry, i]); } blocks.sort((a, b) => a[1] - b[1]);
        const blk = ([px, py, i]) => { K.rbox(S, px, py, 0.15, 0.1, 0, 0.4, 0.03, (f, u, vv) => { calcM(u * 3 + i, vv * 3, sd + i, f === 't' ? 1.08 : 0.98); if (f === 'f' && Math.abs(vv - 0.3) < 0.02) ochM(u * 3, vv, sd, 1, true); }); S.unlock(); };
        for (const b of blocks) if (b[1] < -0.08) blk(b);
        X.disc(K, S, 0, -0.1, rx * 0.98, ry * 0.95, (dx, dy, r) => { const M = MM(); ochM(dx * 3, dy * 3, sd, 0.8); M.ao *= 0.6 + 0.4 * r; if (carvedEye(dx * 1.1, dy * 0.9, 1.0)) { M.r *= 0.55; M.g *= 0.55; M.b *= 0.55; }
          const k = ss(0.98, 0.85, r); if (k > 0) { M.r = lerp(M.r, 0.62, 0.55 * k); M.g = lerp(M.g, 0.6, 0.55 * k); M.b = lerp(M.b, 0.56, 0.55 * k); M.rg = 0.06; M.cc = 0.9 * k; } }, { bv: 0.08, dome: -0.2 }); S.unlock();
        for (const b of blocks) if (b[1] >= -0.08) blk(b);
        K.ink(S, INK[L], 0.38); } },
    /* a veiled arch: two narrow pillars, a black lintel banded in ochre, a stone veil hanging from it like a banner */
    veilarch: { box: () => [-1.65, -4.15, 1.65, 0.45], el: 'earth', hp: 5,
      paint(K, S, v, L) { const X = XK(), sd = 151 + v * 7, H = 3.2;
        contact(K, S, 1.55, 0.4, 0.55);
        for (const sx of [-1.1, 1.1]) { K.rbox(S, sx, 0.05, 0.27, 0.22, 0, 0.3, 0.03, (f, u, vv) => basM(u * 3, vv * 3, sd, 1, f === 't')); S.unlock();
          K.rbox(S, sx, 0.03, 0.15, 0.13, 0.3, H, 0.02, (f, u, vv) => { calcM(u * 2.5, vv * 1.4, sd + sx * 3, 1); if (md(vv - 0.3, 0.6) < 0.02) MM().ao *= 0.68; }); S.unlock(); }
        K.rbox(S, 0, 0.03, 1.45, 0.2, H, H + 0.4, 0.04, (f, u, vv) => { basM(u * 2, vv * 2, sd + 5, 1.05, true); if (f === 'f' && Math.abs(vv - H - 0.2) < 0.04) ochM(u * 3, vv, sd, 1.1, true); }); S.unlock();
        X.plate(K, S, sheetPts(0, -H + 0.02, 1.3, 2.0, 3), [0, 1, 0.04], 0.035, sheetMat(0, -H + 0.02, 1.3, 2.0, v + 2, sd + 7, 0.97)); S.unlock();
        K.ink(S, INK[L], 0.4); } },
    /* a calcite horn: a ruined column grown crooked like a tusk, ribbed, broken at its top, an eye stone sealed in it */
    hornpillar: { box: () => [-0.9, -4.35, 0.9, 0.42], el: 'earth', hp: 4,
      paint(K, S, v, L) { const X = XK(), sd = 171 + v * 9, R = K.R1(173 + v), lean = v ? 0.22 : 0.36, top = v ? 3.6 : 3.85;
        contact(K, S, 0.75, 0.26, 0.55);
        const path = bez([0, 0.02], [lean * 0.5, -top * 0.56], [lean, -top], 18);
        K.tube(S, path, 0.42, 0.13, (t, s2) => { calcM(t * 6, s2 * 0.6, sd, 0.96); const M = MM(), rib = md(t * 8 + s2 * 0.15, 1); if (rib < 0.1) M.ao *= 0.68; else if (rib < 0.2) { M.r *= 1.06; M.g *= 1.05; M.b *= 1.04; }
          if (Math.abs(t - 0.1) < 0.018) ochM(t * 9, s2, sd, 1, true); if (t > 0.94) M.ao *= 0.8; }); S.unlock();
        const tp = path[path.length - 1]; X.lump(K, S, tp[0], tp[1] + 0.02, 0.14, 0.08, { amp: 0.35, fr: 4, sd: sd + 3, bump: 0.6, leaf: 9, mat: (dx, dy, ao, e, nz, wx, wy) => calcM(wx * 3, wy * 3, sd + 3, 0.85) }); S.unlock();
        const ep = path[7]; eyeStone(K, S, ep[0] - 0.02, ep[1], 0.38, sd + 5, { tone: 0.95 });
        rubble(K, S, R, 3, 0.6, sd + 9, (u, vv, s2) => calcM(u, vv, s2, 0.9)); K.ink(S, INK[L], 0.4); } },
    /* a calcified plant: a shrub turned to grey stone in an ochre planter, every leaf stiff (v1: a last trace of green at its heart) */
    petrifiedplant: { box: () => [-1.55, -2.85, 1.55, 0.42], el: 'nature', hp: 2,
      paint(K, S, v, L) { const X = XK(), sd = 191 + v * 11, R = K.R1(193 + v * 7);
        contact(K, S, 0.75, 0.25, 0.55);
        const stems = []; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.28 + (R() - 0.5) * 0.12, Ln = 1.2 + R() * 1.0; stems.push([a, Ln, i]); } stems.sort((p, q) => Math.abs(q[0] + Math.PI / 2) - Math.abs(p[0] + Math.PI / 2));
        const leafM = (x, y, i, k) => { calcM(x * 3, y * 3, sd + i, 0.78); const M = MM(); M.r *= 0.92; M.g *= 0.95; M.b *= 0.92; if (v && k > 0.5) { M.r = lerp(M.r, 0.34, 0.5); M.g = lerp(M.g, 0.5, 0.5); M.b = lerp(M.b, 0.32, 0.5); } };
        for (const [a, Ln, i] of stems) { const x1 = Math.cos(a) * Ln, y1 = -0.3 + Math.sin(a) * Ln, mid = [x1 * 0.5 + Math.cos(a + Math.PI / 2) * 0.06, -0.3 + (y1 + 0.3) * 0.5];
          K.tube(S, bez([0, -0.3], mid, [x1, y1], 8), 0.045, 0.03, (t, s2) => leafM(t * 4, s2, i, 0)); S.unlock();
          const ca = Math.cos(a), sa = Math.sin(a), leaf = []; for (let j = 0; j <= 10; j++) { const t = j / 10, w = Math.sin(t * Math.PI) * 0.17; leaf.push([x1 + ca * t * 0.55 - sa * w, y1 + sa * t * 0.55 + ca * w]); } for (let j = 9; j > 0; j--) { const t = j / 10, w = Math.sin(t * Math.PI) * 0.17; leaf.push([x1 + ca * t * 0.55 + sa * w, y1 + sa * t * 0.55 - ca * w]); }
          X.plate(K, S, leaf, [ca * 0.3, 1, -sa * 0.4], 0.04, (x, y) => { leafM(x, y, i, Math.abs(a + Math.PI / 2) < 0.35 ? 1 : 0); const d = Math.abs((x - x1) * -sa + (y - y1) * ca); if (d < 0.012) MM().ao *= 0.7; }); S.unlock(); }
        K.rbox(S, 0, 0.05, 0.42, 0.3, 0, 0.32, 0.04, (f, u, vv) => { if (f === 't') { const M = MM(); basM(u * 4, vv * 4, sd, 0.7); M.rg = 0.9; return; } ochM(u * 3, vv * 3, sd, 0.95); if (Math.abs(vv - 0.24) < 0.02) MM().ao *= 0.7; }); S.unlock();
        K.ink(S, INK[L], 0.4); } },
    /* a little shrine: a black niche with an eye stone sealed in it, an ochre arch round the niche, calcite dripping below, a calcite cap */
    eyeshrine: { box: () => [-0.85, -2.75, 0.85, 0.42], el: 'dark', hp: 3,
      paint(K, S, v, L) { const X = XK(), sd = 211 + v * 5;
        contact(K, S, 0.8, 0.28, 0.6);
        K.rbox(S, 0, 0.06, 0.65, 0.3, 0, 0.35, 0.04, (f, u, vv) => basM(u * 3, vv * 3, sd, 1.1, f === 't')); S.unlock();
        const niche = (u, z) => Math.abs(u) < 0.3 && z > 0.62 && (z < 1.62 || Math.hypot(u, (z - 1.62) * 1.25) < 0.3);
        K.rbox(S, 0, 0.04, 0.5, 0.24, 0.35, 2.35, 0.04, (f, u, vv) => { basM(u * 2.5, vv * 2, sd + 1, 1, true); const M = MM(); if (f !== 'f') return;
          if (niche(u, vv)) { M.r = 0.03; M.g = 0.025; M.b = 0.03; M.ao = 0.35 + 0.3 * ss(0.62, 1.5, vv); M.cc = 0; glowAdd(M, E_RED, 0.03 * ss(1.4, 0.8, Math.abs(vv - 1.15))); return; }
          if (niche(u * 0.86, vv - 0.04) || niche(u * 0.86, vv + 0.06)) { ochM(u * 4, vv * 4, sd, 1.1, true); return; } if (md(vv - 0.35, 0.5) < 0.018) M.ao *= 0.7; }); S.unlock();
        eyeStone(K, S, 0, -1.15, 0.46, sd + 3, { tone: 1.02 });
        for (let i = 0; i < 3; i++) X.prism(K, S, -0.18 + i * 0.18, -0.62, 0.05, 0.04, 0.02, 0.2 + (i % 2) * 0.08, Math.PI, (f, q, wt) => calcM(q, wt, sd + i, 1.1, { smooth: true })); S.unlock();
        K.rbox(S, 0, 0.04, 0.6, 0.28, 2.35, 2.58, 0.04, (f, u, vv) => calcM(u * 3, vv * 3, sd + 4, 1.0)); S.unlock();
        K.ink(S, INK[L], 0.42); } },
    /* a block of basalt fallen from the roof, a red crack glowing in it, a chip broken off beside it */
    basaltblock: { box: v => [-1.0, -(1.7 + v * 0.2), 1.1, 0.45], el: 'fire', hp: 4,
      paint(K, S, v, L) { const X = XK(), sd = 231 + v * 7, H = 1.05 + v * 0.2;
        contact(K, S, 1.0, 0.34, 0.6);
        const crack = (u, z) => { const p = [[-0.3, 0.1], [-0.05, 0.5], [0.15, 0.4], [0.3, 0.9 + v * 0.1]]; let d = 9; for (let i = 1; i < p.length; i++) { const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az, t = clamp(((u - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(u - ax - dx * t, z - az - dz * t)); } return d; };
        K.rbox(S, -0.05, 0.06, 0.62, 0.36, 0, H, 0.09, (f, u, vv) => { basM(u * 2, vv * 2, sd, 1.08); const M = MM(); if (f !== 'f') { if (f === 't') { M.r *= 1.2; M.g *= 1.2; M.b *= 1.25; } return; } const d = crack(u, vv);
          if (d < 0.028) { M.r = 0.5; M.g = 0.1; M.b = 0.08; M.rg = 0.4; glowAdd(M, E_RED, 0.55 * (1 - d / 0.028)); } else if (d < 0.07) { M.ao *= 0.7; glowAdd(M, E_RED, 0.06 * (1 - d / 0.07)); } }); S.unlock();
        X.lump(K, S, 0.78, -0.12, 0.22, 0.15, { amp: 0.25, fr: 3, sd: sd + 3, bump: 0.5, leaf: 8, mat: (dx, dy, ao, e, nz, wx, wy) => basM(wx * 3, wy * 3, sd + 3, 1.05) }); S.unlock();
        K.ink(S, INK[L], 0.42); } },
    /* the courtyard's growth: a cluster of great calcite-and-navy shards bursting from heaved flagstones, the tallest leaning, an eye sealed at its foot */
    veilshard: { box: v => [-1.9, -(5.6 + v * 0.5), 1.9, 0.55], el: 'earth', hp: 6,
      paint(K, S, v, L) { const X = XK(), sd = 251 + v * 13, R = K.R1(253 + v), H = 4.6 + v * 0.5;
        contact(K, S, 1.7, 0.5, 0.6);
        for (let i = 0; i < 6; i++) { const a = Math.PI + i / 5 * Math.PI, x = Math.cos(a) * 1.25, y = Math.sin(a) * 0.32 + 0.12; K.rbox(S, x, y, 0.28, 0.14, 0, 0.16 + R() * 0.12, 0.03, (f, u, vv) => navyM(u * 3, vv * 3, sd + i, 0.95)); } S.unlock();
        const mk = (x, ang, r, h, tip) => X.prism(K, S, x, 0.02, r, r * 0.55, h, tip, ang, (f, q, wt, inTip) => { shardM(f, q + x, wt * 3, sd, inTip); if (Math.abs(q - 0.2) < 0.05 && wt > 0.25 && wt < 0.62 && f === 0) ochM(q, wt, sd, 1.1, true); }, { flat: 0.45 });
        mk(-0.75, -0.24, 0.36, H * 0.42, H * 0.12); S.unlock(); mk(0.72, 0.3, 0.4, H * 0.48, H * 0.13); S.unlock(); mk(0.02, 0.08, 0.58, H * 0.8, H * 0.2); S.unlock(); mk(-0.28, -0.12, 0.28, H * 0.28, H * 0.09); S.unlock();
        eyeStone(K, S, 0.06, -0.55, 0.56, sd + 5, { tone: 0.95 });
        K.ink(S, INK[L], 0.36); } },
    /* a tall twisting obelisk of stacked sharp wedges, each turned from the one below, fins out like a spine, a veiled eye glowing in it */
    eyespire: { box: v => [-1.4, -(6.0 + v * 0.4), 1.4, 0.5], el: 'cosmic', hp: 6,
      paint(K, S, v, L) { const X = XK(), sd = 271 + v * 7, H = 4.9 + v * 0.4, N = 8;
        contact(K, S, 1.15, 0.36, 0.6);
        K.rbox(S, 0, 0.06, 0.7, 0.36, 0, 0.35, 0.04, (f, u, vv) => navyM(u * 3, vv * 3, sd, 0.9)); S.unlock();
        K.rbox(S, 0, 0.04, 0.52, 0.28, 0.35, 0.6, 0.04, (f, u, vv) => ochM(u * 3, vv * 3, sd, 0.75)); S.unlock();
        let y = -0.6; for (let i = 0; i < N; i++) { const u = i / N, h = (H - 1.2) / N * 1.12, w = 0.62 - u * 0.4, x = Math.sin(u * 4 + v) * 0.22, turn = Math.sin(i * 1.3 + v) * 0.12;
          X.prism(K, S, x, y + 0.04, w, w * 0.62, h * 0.8, h * 0.3, turn, (f, q, wt, inTip) => shardM(turn > 0 ? f : -f, q + i, wt * 2, sd + i, inTip), { flat: 0.2 }); S.unlock();
          if (i % 2 === 0 && u < 0.8) for (const s2 of [-1, 1]) { X.prism(K, S, x + s2 * w * 0.8, y - 0.05, 0.1, 0.04, 0.4, 0.4, s2 * 1.05, (f, q, wt) => shardM(s2 < 0 ? -1 : 1, q, wt, sd + 7), { flat: 0.7 }); S.unlock(); }
          y -= h; }
        X.prism(K, S, Math.sin(4 * 0.97 + v) * 0.22, y + 0.1, 0.09, 0.05, 0.3, 0.7, 0.04, (f, q, wt) => shardM(-1, q, wt, sd + 9, true)); S.unlock();
        eyeStone(K, S, Math.sin(4 * 0.45 + v) * 0.22, -H * 0.5, 0.5, sd + 3, { tone: 1.0 });
        K.ink(S, INK[L], 0.36); } },
    /* a great split monolith: two sharp slabs leaning apart out of the floor, a red seam of the eye's light between them, ochre bands */
    splitmonolith: { box: v => [-1.85, -(5.0 + v * 0.5), 1.85, 0.5], el: 'dark', hp: 6,
      paint(K, S, v, L) { const X = XK(), sd = 291 + v * 9, H = 4.1 + v * 0.5;
        contact(K, S, 1.6, 0.45, 0.6);
        X.plate(K, S, [[-0.1, 0], [0.04, -H * 0.86], [0.14, 0]], [0, 1, 0], 0.02, (x, y) => { const M = MM(); M.r = 0.7; M.g = 0.18; M.b = 0.14; M.rg = 0.4; glowAdd(M, E_RED, 0.7); }); S.unlock();
        for (const s2 of [-1, 1]) { const lean = s2 * 0.6, bx = s2 * 0.65, top = [bx + lean - s2 * 0.1, -H * (s2 === 1 ? 1 : 0.86)], fl = [bx - 0.55, 0], fr = [bx + 0.55, 0], tl = [top[0] - 0.25, top[1] + 0.35], dep = [s2 * 0.3, -0.2];
          const mat = (x, y, ao, e) => { if (s2 < 0) navyM(x * 2, y * 1.4, sd, 1.5); else navyM(x * 2, y * 1.4, sd + 3, 1.0); const M = MM(); if (Math.abs(y + H * 0.3) < 0.05) ochM(x * 3, y * 3, sd, 1.1, true); if (e > 0.6) { M.r *= 1.2; M.g *= 1.2; M.b *= 1.2; } if (Math.abs(x) < 0.25 && s2 * x < 0.2) glowAdd(M, E_RED, 0.06 * ss(0.25, 0, Math.abs(x))); };
          X.plate(K, S, [fl, tl, top, fr], [-s2 * 0.25, 1, 0.1], 0.05, mat); S.unlock();
          X.plate(K, S, [fr, top, [top[0] + dep[0], top[1] + dep[1]], [fr[0] + dep[0], fr[1] + dep[1]]], [s2 * 0.85, 0.35, 0.1], 0.03, (x, y, ao, e) => { navyM(x * 2, y * 2, sd + 5, 0.55); }); S.unlock(); }
        eyeStone(K, S, (v % 2 ? 1 : -1) * 0.65, -H * 0.55, 0.48, sd + 3, { tone: 0.95, n: [0, 1, 0.1] });
        K.ink(S, INK[L], 0.38); } },
  };
  const KINDS = ['narrowpillar', 'stonebanner', 'beaststatue', 'eyelidmonolith', 'eyepylon', 'calcitecairn', 'purifybasin', 'veilarch', 'hornpillar', 'petrifiedplant', 'eyeshrine', 'basaltblock', 'veilshard', 'eyespire', 'splitmonolith'];

  /* ======================= the cache and the drawing ======================= */
  const CACHE = new Map(); let BASE = 0, budT = 0, budMs = 0; const CAP = 80, TCAP = 96;
  function paint(name, v, P, L) { const B = BP(); if (!B) return null; const K = B.kit, D = DEF[name]; if (!D) return null; const b = D.box(v), t0 = now(); let S = null;
    try { KK = K; S = K.surface(b[0], b[1], b[2], b[3], P); lit(K, L, () => { D.paint(K, S, v, L); S.unlock(); }); } catch (e) { if (typeof console !== 'undefined') console.warn('BAS_PROPS', name, e); if (S) S.cv.width = S.cv.height = 1; return null; }
    const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1;
    const ms = now() - t0; STATS.painted++; STATS.paintMs += ms; budMs += ms; return { cv, ax: S.ax, ay: S.ay, P }; }
  function sprite(name, v, P, force, L) { if (!DEF[name] || !BP()) return null; L = L || 'clo'; P = Math.max(8, Math.min(CAP, Math.round(P || BASE || 48))); const key = name + '|' + v + '|' + L + '|' + P; let s = CACHE.get(key); if (s) return s;
    const t = now(); if (t - budT > 30) { budT = t; budMs = 0; } if (!force && budMs > 12) return null;
    s = paint(name, v, P, L); if (s) { if (CACHE.size > 180) release(true); CACHE.set(key, s); } return s; }
  const qP = P => Math.max(8, Math.round(Math.exp(Math.round(Math.log(P) * 10) / 10)));
  function pic(c, name, v, T, L, sc) { let P = Math.min(CAP, qP(T * (sc || 1) * kOf(c) * DRAWK.world)); if (BASE && P <= BASE * 1.1 && P >= BASE * 0.5) P = BASE;
    let s = sprite(name, v, P, false, L); if (!s) { const pre = name + '|' + v + '|' + L + '|'; for (const [k, s2] of CACHE) if (k.startsWith(pre)) { s = s2; break; } } if (!s) STATS.misses++; return s; }
  const put = (c, s, Xs, Ys, T, sx, sy, rot) => { const f = T / s.P; c.save(); c.translate(Xs, Ys); if (rot) c.rotate(rot); if ((sx || 1) !== 1 || (sy || 1) !== 1) c.scale(sx || 1, sy || 1); c.drawImage(s.cv, -s.ax * f, -s.ay * f, s.cv.width * f, s.cv.height * f); c.restore(); STATS.draws++; };
  // a piece of a trial or a prop at a screen spot (its feet), T the tile in px: false when it could not be drawn (the caller draws its old 2D)
  function piece(c, name, v, Xs, Ys, T, o) { if (off() || !DEF[name]) return false; o = o || {}; const L = o.L || (LIVE && LIVE.L) || 'clo', s = pic(c, name, v, T * (o.s || 1), L) || sprite(name, v, BASE || qP(T * (o.s || 1) * kOf(c)), true, L); if (!s) return false;
    c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha; put(c, s, Xs, Ys, T * (o.s || 1), (o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1, o.rot); c.restore(); STATS.pieces++; return true; }

  /* ======================= textures that wrap (the lands) ======================= */
  const TEX = new Map(); let FA = 1, TBASE = 0;
  function fieldBegin(K, w, h, P, fn, o) { o = o || {}; const S = K.surface(0, 0, w, h, P), W = S.w, Hh = S.h, Hm = new Float32Array(W * Hh), bump = o.bump || 1, kk = P / 2 * bump;
    const F = { S, W, Hh,
      heights(y0, y1) { for (let py = y0; py < Math.min(Hh, y1); py++) for (let px = 0; px < W; px++) Hm[py * W + px] = fn((px + 0.5) / P, (py + 0.5) / P, 0); },
      shade(y0, y1) { S.lock(); for (let py = y0; py < Math.min(Hh, y1); py++) for (let px = 0; px < W; px++) { const xl = px > 0 ? px - 1 : (o.wrap ? W - 1 : 0), xr = px < W - 1 ? px + 1 : (o.wrap ? 0 : W - 1), yu = py > 0 ? py - 1 : (o.wrapY ? Hh - 1 : 0), yd = py < Hh - 1 ? py + 1 : (o.wrapY ? 0 : Hh - 1);
        const hx = (Hm[py * W + xr] - Hm[py * W + xl]) * kk, hy = (Hm[yd * W + px] - Hm[yu * W + px]) * kk;
        K.M0(); FA = 1; fn((px + 0.5) / P, (py + 0.5) / P, 1); if (FA <= 0.003) continue;
        let nx, ny, nz; if (o.face) { nx = -hx; ny = 1; nz = hy; } else { nx = -hx; ny = -hy; nz = 1; } const l = Math.hypot(nx, ny, nz); K.shade(nx / l, ny / l, nz / l); K.put(S, px, py, FA); } },
      finish() { S.unlock(); const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1; return cv; } };
    return F; }
  const FN = 6, WN = 4;
  // a slab grid (rows h tall, cells 2 wide split in two by the hash, every other row shifted one): the slab's local place and size
  function slabAt(x, y, h, sd, n) { const row = Math.floor(y / h), fy = y / h - row, sh = md(row, 2), xs = x + sh, cell = Math.floor(xs / 2), cw = md(cell, n), rw = md(row, Math.round(FN / h)), split = hh(cw, rw, sd) < 0.55, fx = xs - cell * 2, x0 = split && fx >= 1 ? 1 : 0, w = split ? 1 : 2;
    const lx = fx - x0; return { lx, ly: fy * h, w, h, dj: Math.min(lx, w - lx, fy * h, (1 - fy) * h), id: hh(cw * 2 + (split && fx >= 1 ? 1 : 0), rw, sd + 1) }; }
  // the glyph on a slab (a carved closed eye, worn): true in its groove
  const slabEye = (s, sc) => carvedEye(s.lx - s.w / 2, s.ly - s.h * 0.45, Math.min(s.w, s.h) * (sc || 0.62));
  /* ---- the floors (x, y in tiles inside the FN-square; mode 0 the height, 1 the material) ---- */
  // the Outer Cloister: pale calcite flagstones (1 and 2 long), bevelled, ochre grout, calcite crust crept over them, ochre dust drifted
  // into the joints, hairline cracks, a carved closed eye worn by feet here and there
  // a flagstone grid: cells of 2 x 2 tiles, each one stone, two long ones (either way) or four small ones (by the hash)
  function flagAt(x, y, sd) { const ci = Math.floor(x / 2), cj = Math.floor(y / 2), fx = x - ci * 2, fy = y - cj * 2, wi = md(ci, 3), wj = md(cj, 3), r = hh(wi, wj, sd); let x0 = 0, y0 = 0, w = 2, h = 2, q = 0;
    if (r < 0.3) {} else if (r < 0.55) { w = 1; x0 = fx >= 1 ? 1 : 0; q = x0 + 1; } else if (r < 0.8) { h = 1; y0 = fy >= 1 ? 1 : 0; q = y0 + 3; } else { w = 1; h = 1; x0 = fx >= 1 ? 1 : 0; y0 = fy >= 1 ? 1 : 0; q = 5 + x0 + y0 * 2; }
    const lx = fx - x0, ly = fy - y0; return { lx, ly, w, h, dj: Math.min(lx, w - lx, ly, h - ly), id: hh(wi * 9 + q, wj, sd + 1) }; }
  function cloFloor(x, y, mode) { const s = flagAt(x, y, 21), grout = ss(0.04, 0.022, s.dj), bev = ss(0.012, 0.07, s.dj), crack = ss(0.014, 0.003, Math.abs(wn(x, y, 1.5, 23) - 0.5)) * ss(0.58, 0.68, wn(x, y, 1, 25)), crust = ss(0.62, 0.72, wn(x, y, 1, 27)) * (1 - grout), eye = s.id < 0.09 && slabEye(s);
    const h = 0.022 * bev * (1 - grout) - 0.01 * crack + 0.006 * crust * wn(x, y, 9, 29) - (eye ? 0.008 : 0) + 0.002 * wn(x, y, 20, 31); if (!mode) return h; const M = GK.M;
    if (grout > 0.5) { ochM(x * 3, y * 3, 33, 0.62); M.ao *= 0.75; return h; }
    calcM(x, y, 35, 1.06 + 0.14 * s.id); const dust = ss(0.2, 0.02, s.dj) * ss(0.4, 0.72, wn(x, y, 1.5, 37)); if (dust > 0) { M.r = lerp(M.r, 0.62, dust * 0.6); M.g = lerp(M.g, 0.52, dust * 0.6); M.b = lerp(M.b, 0.36, dust * 0.6); M.rg = 0.9; }
    if (crust > 0.2) { const k = crust; M.r = lerp(M.r, 0.95, k * 0.5); M.g = lerp(M.g, 0.93, k * 0.5); M.b = lerp(M.b, 0.86, k * 0.5); if (wn(x, y, 40, 39) > 0.8) { M.cc = 0.4; M.rg = 0.25; } }
    if (crack > 0.2) M.ao *= 1 - crack * 0.55; if (eye) { M.r *= 0.62; M.g *= 0.6; M.b *= 0.6; } M.ao *= 0.86 + 0.14 * bev; return h; }
  // the Calcite Courtyard: navy-grey slabs (2 x 2), ochre joints, a calcite square at every crossing, blooms of pale calcite crust, ochre
  // dust pools, an ochre ring or cross inlaid in some slabs
  function crtFloor(x, y, mode) { const pi = Math.floor(x / 2), pj = Math.floor(y / 2), fx = x - pi * 2, fy = y - pj * 2, id = hh(md(pi, 3), md(pj, 3), 41), dj = Math.min(fx, 2 - fx, fy, 2 - fy), qx = Math.min(fx, 2 - fx), qy = Math.min(fy, 2 - fy), cross = qx < 0.16 && qy < 0.16;
    const joint = ss(0.045, 0.028, dj), bev = ss(0.015, 0.08, dj), bloom = ss(0.9, 0.97, wn(x, y, 6, 43)) * 0.6, cx = fx - 1, cy = fy - 1, rr = Math.hypot(cx, cy), ring = id < 0.33 && Math.abs(rr - 0.62) < 0.035, crs = id > 0.85 && (Math.abs(cx) < 0.03 || Math.abs(cy) < 0.03) && rr < 0.7;
    const h = cross ? 0.02 : 0.024 * bev * (1 - joint) + 0.008 * bloom * wn(x, y, 12, 47) - (ring || crs ? 0.004 : 0) + 0.002 * wn(x, y, 20, 49); if (!mode) return h; const M = GK.M;
    if (cross) { calcM(x * 2, y * 2, 51, 1.0); return h; } if (joint > 0.5 || ring || crs) { ochM(x * 3, y * 3, 53, 0.9, true); M.ao *= joint > 0.5 ? 0.8 : 1; return h; }
    navyM(x * 0.8, y * 0.8, 55, 0.94 + 0.12 * id);   // (clean court stone: its own fine grain only; no blotches)
    if (bloom > 0.1) { const k = bloom; M.r = lerp(M.r, 0.86, k * 0.75); M.g = lerp(M.g, 0.84, k * 0.75); M.b = lerp(M.b, 0.86, k * 0.75); M.rg = lerp(M.rg, 0.4, k); if (wn(x, y, 40, 59) > 0.78) { M.cc = 0.6; M.rg = 0.2; } } M.ao *= 0.84 + 0.16 * bev; return h; }
  // the Petrified Sanctuary: black volcanic slabs (2 x 2), polished ochre inlay strips in the joints, an inner ochre frame in some slabs, a
  // faint red seam, white calcite deposits, glassy flecks
  function sncFloor(x, y, mode) { const pi = Math.floor(x / 2), pj = Math.floor(y / 2), fx = x - pi * 2, fy = y - pj * 2, id = hh(md(pi, 3), md(pj, 3), 61), dj = Math.min(fx, 2 - fx, fy, 2 - fy), strip = ss(0.05, 0.035, dj) - ss(0.018, 0.008, dj), gap = ss(0.012, 0.004, dj);
    const frame = id < 0.5 && Math.abs(dj - 0.32) < 0.02, bev = ss(0.015, 0.07, dj), seam = ss(0.012, 0.002, Math.abs(wn(x, y, 1, 63) - 0.5)) * ss(0.6, 0.7, wn(x, y, 0.5, 65)), dep = ss(0.8, 0.88, wn(x, y, 1, 67)) * (1 - strip), eye = id > 0.88 && carvedEye(fx - 1, fy - 1, 0.7);
    const h = strip > 0.5 || frame ? 0.016 : 0.022 * bev * (1 - gap) - 0.006 * seam + 0.006 * dep - (eye ? 0.006 : 0) + 0.002 * wn(x, y, 24, 69); if (!mode) return h; const M = GK.M;
    if (strip > 0.5 || frame) { ochM(x * 3, y * 3, 71, 1.0, true); return h; } if (gap > 0.5) { basM(x * 3, y * 3, 73, 0.4); return h; }
    basM(x, y, 75, 0.9 + 0.2 * id, true); M.rg = 0.42; M.cc = 0.18; if (wn(x, y, 30, 77) > 0.86) { M.cc = 0.7; M.rg = 0.12; }
    if (seam > 0.15) { M.r = lerp(M.r, 0.42, seam); M.g = lerp(M.g, 0.08, seam); M.b = lerp(M.b, 0.07, seam); glowAdd(M, E_RED, 0.1 * seam); }
    if (dep > 0.1) { M.r = lerp(M.r, 0.6, dep * 0.5); M.g = lerp(M.g, 0.58, dep * 0.5); M.b = lerp(M.b, 0.52, dep * 0.5); M.rg = 0.7; M.cc = 0; }
    if (eye) { ochM(x * 3, y * 3, 79, 0.8, true); } M.ao *= 0.84 + 0.16 * bev; return h; }
  /* ---- the walls' faces (x across, y down 0..h; mode as above): basalt courses leaning inward, a calcite string course, carved closed eyes,
     red stains (the courtyard's navy stone dusted ochre; the sanctuary's black with an ochre band) ---- */
  function bank(L) { return (x, y, mode) => { const M = GK.M, rows = 3, r = Math.floor(y / 0.55 * rows), fyr = y / 0.55 * rows - r, off = (r % 2 ? 0.5 : 0) + 0.25, jx = md(x * 1.0 + off, 1), course = Math.min(fyr, 1 - fyr) < 0.06 || Math.min(jx, 1 - jx) < 0.035, band = Math.abs(y - 0.165) < 0.014, top = y < 0.04;
    const tx = md(Math.floor(x), WN), lx = md(x, 1) - 0.5, eye = tx === 1 && carvedEye(lx, y - 0.34, 0.42), stain = tx === 3 && Math.abs(lx) < 0.04 + 0.02 * wn(x, y, 3, 81) && y > 0.27;
    const h = top ? 0.03 : band ? 0.014 : course ? 0 : 0.016 + 0.004 * wn(x, y, 14, 83) - (eye ? 0.008 : 0); if (!mode) return h;
    if (band) { if (L === 'crt') ochM(x * 3, y * 3, 85, 1.05, true); else if (L === 'snc') ochM(x * 3, y * 3, 85, 0.95, true); else calcM(x * 3, y * 3, 85, 0.85); return h; }
    if (L === 'crt') navyM(x, y * 2, 87, 0.8); else basM(x, y * 2, 87, L === 'snc' ? 0.9 : 1.05, true);
    if (course) M.ao *= 0.6; if (eye) { if (L === 'snc') calcM(x * 3, y * 3, 89, 0.7); else { M.r *= 0.45; M.g *= 0.45; M.b *= 0.45; } }
    if (stain) { M.r = lerp(M.r, 0.42, 0.6); M.g *= 0.75; M.b *= 0.75; } if (L === 'crt' && wn(x, y, 2, 91) > 0.62) { M.r = lerp(M.r, 0.52, 0.3); M.g = lerp(M.g, 0.44, 0.3); M.b = lerp(M.b, 0.3, 0.3); }
    M.ao *= (0.55 + 0.45 * ss(0.0, 0.18, y)) * (0.75 + 0.25 * ss(0.55, 0.3, y)); return h; }; }
  // the wall tops: basalt (navy) slabs crusted with calcite at their edges
  function roof(L) { return (x, y, mode) => { const pj = Math.floor(y * 2), fy = y * 2 - pj, gap = ss(0.04, 0.015, Math.min(fy, 1 - fy)), crust = ss(0.66, 0.76, wn(x, y, 1, 93)); const h = 0.015 * (1 - gap) + 0.006 * crust; if (!mode) return h;
    if (L === 'crt') navyM(x, y, 95, 0.95); else basM(x, y, 95, 1.1, true); if (gap > 0.5) GK.M.ao *= 0.6; if (crust > 0.2) calcM(x * 2, y * 2, 97, 0.85 * crust + 0.2); return h; }; }
  // the island's edge over the chasm: a calcite lip, then black basalt strata breaking and crumbling away, a red haze rising from below
  function cliff(L) { return (x, y, mode) => { const M = GK.M, lip = y < 0.09, tear = 0.62 + 0.25 * wn(x, 0.5, 2, 101) + 0.12 * wn(x, 0.5, 7, 103), lay = md(y * 6 + wn(x, y, 2, 105) * 1.2, 1), bl = wn(x, y, 4, 107);
    const h = lip ? 0.035 : 0.014 * ss(0.3, 0.1, Math.abs(lay - 0.5)) + 0.025 * ss(0.62, 0.8, bl); if (!mode) return h;
    if (lip) { if (L === 'crt') navyM(x * 2, y * 2, 109, 1.15); else calcM(x * 2, y * 2, 109, L === 'snc' ? 0.7 : 0.95); return h; }
    FA = ss(tear + 0.06, tear - 0.08, y + 0.15 * ss(0.6, 0.85, bl) * (y > tear - 0.2 ? 1 : 0));
    if (L === 'crt') navyM(x, y * 2, 111, 0.7); else basM(x, y * 2, 111, 0.95); M.ao *= (0.78 + 0.22 * ss(0.3, 0.6, Math.abs(lay - 0.5))) * (1 - 0.5 * ss(0.2, 1.0, y));
    if (Math.abs(lay - 0.15) < 0.04 && L !== 'snc') calcM(x * 3, y * 3, 113, 0.75);
    if (y > tear - 0.3) glowAdd(M, L === 'crt' ? E_LAV : E_RED, (L === 'snc' ? 0.06 : 0.03) * ss(tear - 0.3, tear, y)); return h; }; }
  // the bridges: a slab of calcite (navy in the courtyard) on two black beams, a joint mid-tile, a closed eye carved on every other slab
  function bridge(L) { return (x, y, mode) => { const M = GK.M, fx = md(x, 1), beam = y < 0.12 || y > 0.86, edge = ss(0.16, 0.12, Math.min(y, 1 - y)), joint = ss(0.03, 0.012, Math.abs(fx - 0.5)), eye = md(Math.floor(x), 2) === 0 && carvedEye(fx - 0.5, y - 0.45, 0.5);
    const h = beam ? 0.018 : 0.03 - 0.008 * joint - (eye ? 0.006 : 0) + 0.003 * wn(x, y, 9, 121) + 0.004 * edge; if (!mode) return h;
    if (beam) { basM(x * 3, y * 3, 123, 0.9, true); return h; } if (L === 'crt') navyM(x * 2, y * 2, 125, 1.2); else calcM(x * 2, y * 2, 125, L === 'snc' ? 0.85 : 1.0); if (joint > 0.4) M.ao *= 0.6; if (eye) { M.r *= 0.5; M.g *= 0.5; M.b *= 0.52; } if (edge > 0.3) { M.r *= 1.08; M.g *= 1.08; M.b *= 1.08; } return h; }; }
  // its underside over the drop: the beams' thickness, then a soft shadow fading away
  function under(L) { return (x, y, mode) => { const M = GK.M; if (y > 0.34) { FA = 0; return 0; } const h = 0.01 * wn(x, y, 6, 131); if (!mode) return h; FA = ss(0.34, 0.2, y); basM(x * 2, y * 3, 133, 0.8); M.ao *= 0.8 - 0.4 * ss(0.05, 0.3, y); void L; return h; }; }
  const TDEF = {};
  for (const L of ['clo', 'crt', 'snc']) {
    TDEF['floor:' + L] = { w: FN, h: FN, L, fn: () => (L === 'clo' ? cloFloor : L === 'crt' ? crtFloor : sncFloor), o: { wrap: true, wrapY: true, bump: 2.2 } };
    TDEF['bank:' + L] = { w: WN, h: 0.55, L, fn: () => bank(L), o: { wrap: true, face: true, bump: 2.2 } };
    TDEF['roof:' + L] = { w: WN, h: WN, L, fn: () => roof(L), o: { wrap: true, wrapY: true, bump: 1.4 } };
    TDEF['cliff:' + L] = { w: WN, h: 1.25, L, fn: () => cliff(L), o: { wrap: true, face: true, bump: 2.0 } };
    TDEF['bridge:' + L] = { w: 2, h: 1, L, fn: () => bridge(L), o: { wrap: true, bump: 1.6 } };
    TDEF['bunder:' + L] = { w: 2, h: 0.4, L, fn: () => under(L), o: { wrap: true, face: true } };
    // (the arenas' floor grain: the land's stone without its joints, laid over a fight's own floor, 20zt4)
    TDEF['grain:' + L] = { w: FN, h: FN, L, fn: () => (x, y, mode) => { const crust = ss(0.62, 0.74, wn(x, y, 1, 141)); if (!mode) return 0.004 * wn(x, y, 6, 143) + 0.006 * crust * wn(x, y, 12, 145);
      if (L === 'clo') calcM(x, y, 147, 0.95); else if (L === 'crt') navyM(x, y, 147, 1.0); else basM(x, y, 147, 1.0, true); if (crust > 0.2) calcM(x * 2, y * 2, 149, 0.8 + 0.3 * crust); return 0; }, o: { wrap: true, wrapY: true, bump: 2 } }; }
  function texJobs(name, P) { const B = BP(), D = TDEF[name]; if (!B || !D) return []; P = Math.max(8, Math.min(TCAP, Math.round(P))); const key = name + '|' + P; if (TEX.has(key)) return [];
    const K = B.kit; let F = null, t0 = 0; const run = f => () => { if (TEX.has(key)) return; try { GK = K; KK = K; DOM = D.w; litT(K, D.L, f); } catch (e) { F = null; } GK = null; }, jobs = [];
    jobs.push(run(() => { t0 = now(); F = fieldBegin(K, D.w, D.h, P, D.fn(), D.o); }));
    const H = Math.ceil(D.h * P), n = Math.max(1, Math.ceil(D.w * P * H / 24000)), band2 = Math.ceil(H / n);
    for (let i = 0; i < n; i++) jobs.push(run(() => { if (F) F.heights(i * band2, (i + 1) * band2); }));
    for (let i = 0; i < n; i++) jobs.push(run(() => { if (F) F.shade(i * band2, (i + 1) * band2); }));
    jobs.push(run(() => { if (!F) return; const cv = F.finish(); F = null; if (!texOK(name, cv)) return; TEX.set(key, { cv, P }); STATS.tex++; STATS.texMs += now() - t0; }));
    return jobs; }
  function tex(name, P) { const B = BP(), D = TDEF[name]; if (!B || !D) return null; P = Math.max(8, Math.min(TCAP, Math.round(P))); const key = name + '|' + P; let t = TEX.get(key); if (t) return t;
    if (TBASE) { const t2 = TEX.get(name + '|' + TBASE); if (t2) return t2; }
    const t0 = now(), K = B.kit; let cv = null; try { GK = K; KK = K; DOM = D.w; litT(K, D.L, () => { const F = fieldBegin(K, D.w, D.h, P, D.fn(), D.o); F.heights(0, F.Hh); F.shade(0, F.Hh); cv = F.finish(); }); } catch (e) { if (typeof console !== 'undefined') console.warn('BAS_PROPS tex', name, e); cv = null; } GK = null;
    if (!cv || !texOK(name, cv)) return null; t = { cv, P }; TEX.set(key, t); STATS.tex++; STATS.texMs += now() - t0; return t; }
  const EMPTY = {};
  const texOK = (name, cv) => { if (!/^(floor|roof|bank)/.test(name)) return true; try { const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data; if (d[3] > 0) return true; } catch (e) { return true; } STATS.empty++; EMPTY[name] = (EMPTY[name] || 0) + 1; return EMPTY[name] > 2; };

  /* ======================= the lands: each biome's own floor, walls, wall tops, cliffs, bridges ======================= */
  // world-space washes (continuous across tiles): soft pools of the land's light laid over the floor (warm ochre dust and a rose cast;
  // lavender sky and ochre; the sanctuary's red and deep shadow)
  const WASH = { cloister: [['120,90,50', 0.09, 0.3], ['224,138,126', 0.05, 0.42], ['20,16,22', 0.1, 0.56]], courtyard: [['12,10,40', 0.07, 0.3]], sanctuary: [['8,4,6', 0.16, 0.36], ['191,103,93', 0.07, 0.52]] };
  const EDGE = { cloister: ['20,14,16', 0.45], courtyard: ['8,8,26', 0.55], sanctuary: ['6,2,4', 0.6] };
  function washes(c, X, Y, T, x, y, list) { const G = 3.4;
    for (let gy = Math.floor((y - 3) / G); gy <= Math.floor((y + 4) / G); gy++) for (let gx = Math.floor((x - 3) / G); gx <= Math.floor((x + 4) / G); gx++) { const kind = hh(gx, gy, 141); let col = null, a = 0;
      for (const [cc, aa, upto] of list) if (kind < upto) { col = cc; a = aa * (0.7 + 0.6 * hh(gx, gy, 143)); break; } if (!col) continue;
      const cx = (gx + hh(gx, gy, 153)) * G, cy = (gy + hh(gx, gy, 159)) * G, rr = 1 + hh(gx, gy, 161) * 1.9; if (cx + rr < x || cx - rr > x + 1 || cy + rr * 0.8 < y || cy - rr * 0.8 > y + 1) continue;
      const px = X + (cx - x) * T, py = Y + (cy - y) * T; c.save(); c.translate(px, py); c.scale(1, 0.75); const g = c.createRadialGradient(0, 0, 0, 0, 0, rr * T); g.addColorStop(0, `rgba(${col},${a.toFixed(3)})`); g.addColorStop(0.6, `rgba(${col},${(a * 0.5).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rr * T, 0, TAU); c.fill(); c.restore(); } }
  function landFloor(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, h, h2, x, y, lw, gN, gS, gW, gE, isWall) { const t = tex('floor:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.save(); try { c.beginPath(); c.rect(X, Y, T, T); c.clip();   // (try/finally: the clip always given back)
    c.drawImage(t.cv, md(x, FN) * P, md(y, FN) * P, P, P, X, Y, T + 0.02, T + 0.02); STATS.land++;
    washes(c, X, Y, T, x, y, WASH[bio]);
    const ec = EDGE[bio][0], ea = EDGE[bio][1];
    if (typeof isWall === 'function' && isWall(x, y - 1)) { const g = c.createLinearGradient(0, Y, 0, Y + T * 0.6); g.addColorStop(0, `rgba(${ec},${ea})`); g.addColorStop(0.5, `rgba(${ec},${ea * 0.3})`); g.addColorStop(1, `rgba(${ec},0)`); c.fillStyle = g; c.fillRect(X, Y, T, T * 0.6); }
    const side = (x0, y0, x1, y1, w, hh2) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(${ec},${ea})`); g.addColorStop(0.5, `rgba(${ec},${ea * 0.26})`); g.addColorStop(1, `rgba(${ec},0)`); c.fillStyle = g; c.fillRect(Math.min(x0, x1), Math.min(y0, y1), w, hh2); };
    if (gN) side(X, Y, X, Y + T * 0.5, T, T * 0.5); if (gS) side(X, Y + T, X, Y + T * 0.55, T, T * 0.45); if (gW) side(X, Y, X + T * 0.45, Y, T * 0.45, T); if (gE) side(X + T, Y, X + T * 0.55, Y, T * 0.45, T); } finally { c.restore(); } }; }
  function landWall(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, H, h, x) { const t = tex('bank:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, WN) * P, 0, P, t.cv.height, X, Y, T + 0.5, H);
    // the wall leans inward: its top in shade under the overhang
    const g = c.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, `rgba(${EDGE[bio][0]},.45)`); g.addColorStop(0.25, `rgba(${EDGE[bio][0]},0)`); g.addColorStop(1, `rgba(${EDGE[bio][0]},.28)`); c.fillStyle = g; c.fillRect(X, Y, T + 0.5, H); }; }
  function landRoof(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, x, y, isWall) { const t = tex('roof:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, WN) * P, md(y, WN) * P, P, P, X, Y, T + 0.5, T + 0.5);
    if (!isWall(x, y + 1)) { c.fillStyle = L === 'crt' ? 'rgba(196,179,140,.5)' : L === 'snc' ? 'rgba(161,142,101,.45)' : 'rgba(240,235,219,.5)'; c.fillRect(X, Y + T * 0.9, T + 0.5, Math.max(1, T * 0.06)); }
    if (!isWall(x - 1, y)) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(X, Y, Math.max(1, T * 0.05), T); } if (!isWall(x + 1, y)) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(X + T * 0.94, Y, T * 0.06, T); } }; }
  function landCliff(bio) { const L = BIO_L[bio]; return function (c, x, y, X, Y, T, lw, B, isGap) { if (typeof BAS9_VOID !== 'undefined' && BAS9_VOID && BAS9_VOID.on()) return; /* Rift 9 HD (421e) */ const t = tex('cliff:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    const rr = B && B.out ? T * 0.38 : 0, l = isGap && isGap(x - 1, y) ? rr : 0, r = isGap && isGap(x + 1, y) ? rr : 0, sx = md(x, WN) * P, k = P / T;
    c.save(); if (l || r) { c.beginPath(); c.moveTo(X + l, Y - 1); c.lineTo(X + T - r, Y - 1); c.lineTo(X + T - r * 0.6, Y + T * 1.3); c.lineTo(X + l * 0.6, Y + T * 1.3); c.closePath(); c.clip(); }
    c.drawImage(t.cv, sx, 0, P, t.cv.height, X, Y - T * 0.02, T, t.cv.height / k); c.restore(); }; }
  function landBridge(bio) { const L = BIO_L[bio]; return function (c, x, y, X, Y, T, isGap, tt) { if (typeof BAS9_VOID !== 'undefined' && BAS9_VOID && BAS9_VOID.on()) return; /* Rift 9 HD (421e) */ const t = tex('bridge:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    const gNS = isGap(x, y - 1) || isGap(x, y + 1), gWE = isGap(x - 1, y) || isGap(x + 1, y), TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : -1;
    const run = (dx, dy) => { let n = 0; for (const s of [-1, 1]) for (let k = 1; k <= 6 && tt(x + dx * k * s, y + dy * k * s) === TB; k++) n++; return n; };
    const horiz = gNS && !gWE ? true : gWE && !gNS ? false : run(1, 0) >= run(0, 1);
    c.save(); c.translate(X, Y); if (!horiz) c.transform(0, 1, 1, 0, 0, 0); c.drawImage(t.cv, md(horiz ? x : y, 2) * P, 0, P, P, 0, 0, T + 0.02, T + 0.02); c.restore(); }; }
  function landBridgeEdge(bio) { const L = BIO_L[bio]; return function (c, x, y, X, Y, T) { if (typeof BAS9_VOID !== 'undefined' && BAS9_VOID && BAS9_VOID.on()) return; /* Rift 9 HD (421e) */ const t = tex('bunder:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, 2) * P, 0, P, t.cv.height, X, Y - T * 0.02, T + 0.02, t.cv.height * T / P); }; }

  /* ======================= the props in their lands: installed ======================= */
  const OLD = {};
  const FLOORC = { cloister: ['#CFC8B3', '#C8C1AC', '#D6CFBA'], courtyard: ['#3F4159', '#3A3C53', '#44475F'], sanctuary: ['#26262B', '#232328', '#2A2A30'] };
  function install() { if (typeof DunWorld === 'undefined' || !DunWorld.PROPS) return; const PR = DunWorld.PROPS, EXT = (HAS_W && (window.PROP_EXT = window.PROP_EXT || {})) || {};
    for (const k of KINDS) { if (PR[k] && PR[k].__basp) continue; const old = OLD[k] = PR[k] || function () {};
      const f = function (c, P, v, B) { const L = LOF(B); if (!L || off()) return old.apply(this, arguments); const vv = (v | 0) % 4, s = sprite(k, vv % 2, Math.max(8, Math.min(CAP, Math.round(P))), true, L); if (!s) return old.apply(this, arguments);
        const q = P / s.P; c.save(); if (vv >= 2) c.scale(-1, 1); c.drawImage(s.cv, -s.ax * q, -s.ay * q, s.cv.width * q, s.cv.height * q); c.restore(); };
      f.__basp = 1; PR[k] = f;
      let b = [0, 0, 0, 0]; for (let v = 0; v < 2; v++) { const q = DEF[k].box(v); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; }
      const E = EXT[k] || [2.4, 2.9]; EXT[k] = [Math.max(E[0], Math.max(-b[0], b[2]) * 2 - 1.6 + 0.1), Math.max(E[1], -b[1] - 0.25 + 0.1)]; }
    if (typeof BREAK_FX !== 'undefined' && BREAK_FX.KIND) for (const k of KINDS) BREAK_FX.KIND[k] = Object.assign({}, BREAK_FX.KIND[k] || {}, MAT[k]);
    if (typeof PROP_EL !== 'undefined') for (const k of KINDS) PROP_EL[k] = DEF[k].el;
    for (const bio of ['cloister', 'courtyard', 'sanctuary']) { const B = typeof BIOMES !== 'undefined' && BIOMES[bio]; if (!B || B.__basp) continue; B.__basp = 1;
      const fns = { floorFn: landFloor(bio), wallFn: landWall(bio), roofFn: landRoof(bio), cliffTint: landCliff(bio), bridgeFn: landBridge(bio), bridgeEdge: landBridgeEdge(bio), floorUnder: true };
      { let oldF = B.floor; const F2 = FLOORC[bio]; Object.defineProperty(B, 'floor', { configurable: true, enumerable: true, get: () => (BP() ? F2 : oldF), set: v2 => { oldF = v2; } }); }
      for (const n in fns) { OLD[bio + ':' + n] = B[n]; Object.defineProperty(B, n, { configurable: true, enumerable: true, get: () => (BP() ? fns[n] : OLD[bio + ':' + n]), set: v2 => { OLD[bio + ':' + n] = v2; } }); } } }
  // what BREAK_FX breaks each picture into (its shards' material)
  const MAT = { narrowpillar: { mat: 'stone' }, stonebanner: { mat: 'stone' }, beaststatue: { mat: 'stone' }, eyelidmonolith: { mat: 'basalt' }, eyepylon: { mat: 'basalt' }, calcitecairn: { mat: 'stone' }, purifybasin: { mat: 'stone' }, veilarch: { mat: 'stone' },
    hornpillar: { mat: 'stone' }, petrifiedplant: { mat: 'stone' }, eyeshrine: { mat: 'basalt' }, basaltblock: { mat: 'basalt', hot: '#E08A7E' }, veilshard: { mat: 'crystal', mix: 'stone' }, eyespire: { mat: 'crystal', mix: 'stone' }, splitmonolith: { mat: 'basalt' } };
  // (a break stays local and short: the engine's class kept small (no big collapse, no wide dust cloud) whatever the picture's height)
  for (const k in MAT) Object.assign(MAT[k], { size: 1.3, quiet: true });
  install();

  /* ======================= release, warm-up ======================= */
  function release(keepTex) { CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); STATS.released += CACHE.size; CACHE.clear(); if (!keepTex) { BURSTS.length = 0; TEX.forEach(t => { if (t && t.cv) t.cv.width = t.cv.height = 1; }); TEX.clear(); BASE = 0; TBASE = 0; } }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__basp) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; QL.length = 0; QO.length = 0; } }; for (const k in od) f[k] = od[k]; f.__basp = 1; DunWorld.dropProps = f; } catch (e) {} }
  hookRelease();
  const PIECES_OF = [];   // [stage name pattern, [[name, v, L], ...]] (the trials' and arenas' pieces; 20zt3b)
  function warm(P) { if (!BP() || !P || !(P.T > 0)) return []; const S2 = P.S || {}, F = P.F || {}; if (!BIO_L[F.biome]) return [];
    const k = (P.k || 1) * DRAWK.world /* v680 */, PB = Math.min(CAP, Math.round(P.T * k)), PT = Math.min(TCAP, Math.round(P.T * k)); BASE = PB; TBASE = PT; const L = BIO_L[F.biome], jobs = [], job = f => jobs.push(() => { try { f(); } catch (e) {} });
    // (round 2: the shared GPU painter's program made ready on the loading screen, as the Animas' warm-ups do: its first use was one
    //  long frame (12.6 s under a 6x throttled CPU on the test machine, 0.74 s once made ready here))
    job(() => { if (HAS_W && (window.__DUN_GL === 0 || window.__BASP_GL === 0)) return; const NM = HAS_W ? window.NIDHOGG_MOVES : null; if (NM && NM.FGFX) NM.FGFX.usable(); });
    if (S2.kind === 'boss' || F.fiend) { for (const j of texJobs('grain:' + L, Math.min(72, PT))) jobs.push(j); const n = S2.name || ''; for (const [re, list] of PIECES_OF) if (re.test(n) || re.test(F.fiend && F.fiend.id || '') || re.test(S2.boss || '')) for (const [nm, v, L2] of list) job(() => sprite(nm, v, PB, true, L2 || L)); return jobs; }
    for (const n of ['floor', 'bank', 'roof', 'cliff', 'bridge', 'bunder']) for (const j of texJobs(n + ':' + L, PT)) jobs.push(j);
    const B = typeof BIOMES !== 'undefined' && BIOMES[F.biome]; if (B) for (const kd of new Set((B.props || []).concat(F.biome === 'courtyard' ? ['veilshard', 'eyespire', 'splitmonolith'] : []))) if (DEF[kd]) for (let v = 0; v < 2; v++) job(() => sprite(kd, v, PB, true, L));
    const n = S2.name || ''; for (const [re, list] of PIECES_OF) if (re.test(n)) for (const [nm, v, L2] of list) job(() => sprite(nm, v, PB, true, L2 || L));
    return jobs; }

  /* ======================= breaking them =======================
     The engine breaks them (20l): the tile turns to floor (the land's own floor painted under props too: floorUnder) and BREAK_FX shatters
     the picture in its material. Here: the hit points (the big ones take more), each kind's debris (calcite chips and chalk dust, basalt
     shards, ochre dust, crystal, petrified leaves, an eye stone's red spark) and a feathered GPU burst; lowFx: fewer pieces, no ring. */
  const DB_CAL = [['shard', '#E8E2CF', 12], ['shard', '#B3AB95', 6], ['smoke', 'rgba(226,220,200,', 7]];
  const DEBRIS = { narrowpillar: { col: CAL_HI, dust: '#D8D1BB', n: DB_CAL.concat([['shard', OCH, 3]]) }, stonebanner: { col: CAL_HI, dust: '#D8D1BB', n: [['shard', '#E8E2CF', 10], ['shard', '#2A2A30', 4], ['shard', OCH, 3], ['smoke', 'rgba(226,220,200,', 5]] },
    beaststatue: { col: CAL_HI, dust: '#C9C0A4', n: [['shard', '#CFC6AE', 12], ['shard', '#2A2A30', 5], ['spore', RED_HI, 4], ['smoke', 'rgba(220,212,190,', 6]] }, eyelidmonolith: { col: RED_HI, dust: '#3A3A42', n: [['shard', '#2A2A30', 16], ['shard', '#E8E2CF', 6], ['spore', RED_HI, 6], ['smoke', 'rgba(90,86,96,', 8]] },
    eyepylon: { col: RED_HI, dust: '#3A3A42', n: [['shard', '#26262C', 14], ['shard', '#D8D1BB', 4], ['spore', RED, 4], ['smoke', 'rgba(80,78,90,', 6]] }, calcitecairn: { col: CAL_HI, dust: '#D8D1BB', n: DB_CAL.concat([['spore', RED_HI, 3]]) },
    purifybasin: { col: CAL_HI, dust: '#D8D1BB', n: [['shard', '#E8E2CF', 12], ['spore', '#F4EEDC', 10], ['shard', OCH, 4], ['smoke', 'rgba(236,230,212,', 5]] }, veilarch: { col: CAL_HI, dust: '#D8D1BB', n: [['shard', '#E8E2CF', 14], ['shard', '#2A2A30', 6], ['shard', OCH, 3], ['smoke', 'rgba(226,220,200,', 7]] },
    hornpillar: { col: CAL_HI, dust: '#D8D1BB', n: DB_CAL.concat([['spore', RED_HI, 3]]) }, petrifiedplant: { col: '#E6E2D2', dust: '#A8A496', n: [['shard', '#B8B4A4', 14], ['shard', OCH, 4], ['spore', '#C8DCB8', 5], ['smoke', 'rgba(190,186,170,', 4]] },
    eyeshrine: { col: RED_HI, dust: '#3A3A42', n: [['shard', '#26262C', 12], ['shard', '#E8E2CF', 4], ['spore', RED_HI, 6], ['smoke', 'rgba(80,78,90,', 5]] }, basaltblock: { col: ROSE, dust: '#3A3A42', n: [['shard', '#26262C', 14], ['spark', '#FFB0A0', 10], ['smoke', 'rgba(80,70,74,', 6]] },
    veilshard: { col: LAV, dust: '#5A5B7E', n: [['shard', '#C9C6E2', 10], ['shard', '#2A2C48', 10], ['spore', LAV, 8], ['smoke', 'rgba(150,148,190,', 5]] }, eyespire: { col: LAV, dust: '#5A5B7E', n: [['shard', '#C9C6E2', 10], ['shard', '#2A2C48', 10], ['spore', LAV, 8], ['spark', '#FFFFFF', 4]] },
    splitmonolith: { col: ROSE, dust: '#3A3C58', n: [['shard', '#3A3C58', 14], ['shard', '#A7A4C8', 6], ['spark', '#FFB0A0', 8], ['smoke', 'rgba(90,90,120,', 6]] } };
  const HPK = {}; for (const k of KINDS) HPK[k] = DEF[k].hp;
  const BURSTS = [];
  function basBreak(X, p) { const D = DEBRIS[p.kind]; if (!D || !X || !X.part) return; if (typeof BAS_PROPS_HD !== 'undefined' && BAS_PROPS_HD && BAS_PROPS_HD.broke(X, p)) { STATS.breaks++; return; } /* Rift 9 in HD (422a4) */ STATS.breaks++; const lf = lowFx(), k = lf ? 0.3 : 0.5, R = Math.random, h = Math.min(1.2, Math.max(0.5, -(DEF[p.kind].box(0)[1]) * 0.3));   // (small, short, local: about the prop's footprint, gone in about half a second)
    for (const [kind, col, n] of D.n) for (let i = 0; i < Math.round(n * k); i++) { const a = R() * TAU, v = 0.8 + R() * 1.4, x = p.x + (R() - 0.5) * 0.6, y = p.y - 0.15 - R() * h;
      if (kind === 'smoke') X.part({ kind: 'smoke', x, y: p.y - 0.2, vx: (R() - 0.5) * 0.5, vy: -0.2 - R() * 0.2, life: 0.5, max: 0.5, size: 0.2 + R() * 0.15, color: col });
      else if (kind === 'spore') X.part({ kind: 'glow', x, y, vx: Math.cos(a) * v * 0.3, vy: -0.4 - R() * 0.4, drag: 1, life: 0.5, max: 0.5, size: 0.08 + R() * 0.05, color: col });
      else X.part({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.8, g: kind === 'spark' ? 2 : 9, life: 0.35 + R() * 0.2, max: 0.55, size: 2 + R() * 2, rot: R() * 6, vr: (R() - 0.5) * 9, color: col }); }
    if (BURSTS.length < 24) BURSTS.push({ x: p.x, y: p.y, h, col: D.col, dust: D.dust, t: 0, life: 0.55, X }); }
  function burstsTick(dt) { for (let i = BURSTS.length - 1; i >= 0; i--) { BURSTS[i].t += dt; if (BURSTS[i].t >= BURSTS[i].life) BURSTS.splice(i, 1); } }
  function burstsDraw(Q, X) { const T = X.Tz(), lf = lowFx();
    for (const b of BURSTS) { if (b.X !== X) continue; const u = b.t / b.life, Xs = X.sx(b.x), Ys = X.sy(b.y), f = Math.pow(1 - u, 1.6);
      Q.glow(Xs, Ys - T * b.h * 0.5, T * (0.6 + b.h * 0.3) * (0.7 + u * 0.4), b.col, 0.22 * f); Q.glow(Xs, Ys, T * (0.8 + u * 0.5), b.dust, 0.12 * f, 0.4);
      if (!lf) Q.ring(Xs, Ys, T * (0.4 + u * 0.8), b.col, 0.14 * f, T * 0.2 * (1 - u * 0.5), 0.45); } }
  function hookBreak() { try { if (typeof BREAK_FX === 'undefined' || !BREAK_FX.prop || BREAK_FX.prop.__basp) return; const op = BREAK_FX.prop;
      // (round 2: the shared break keeps its sound, flash and a few small chips, but not the prop's own picture cut into big resting
      //  pieces nor the rubble decal: a Basilica prop's break is small, short and local (basBreak's shards, ~0.5 s), never hiding the field)
      const EMPTY = (() => { try { const cv = document.createElement('canvas'); cv.width = 8; cv.height = 8; return { cv, ax: 4, ay: 8 }; } catch (e) { return null; } })();
      const f = function (Xa, p, o) { const mine = !!(EMPTY && p && DEBRIS[p.kind] && BIO_L[p.biome] && !off()); const r = op.apply(this, mine ? [Xa, p, Object.assign({}, o || {}, { sprite: EMPTY, size: 0.6, rubble: false, shake: 0 })] : arguments); try { if (p && DEBRIS[p.kind] && BIO_L[p.biome] && !off()) basBreak(Xa, p); } catch (e) {} return r; }; for (const k in op) f[k] = op[k]; f.__basp = 1; BREAK_FX.prop = f; } catch (e) {} }
  hookBreak();
  const toughen = props => { for (const p of props || []) if (HPK[p.kind] && BIO_L[p.biome] && !p.basHp && !p.broken) { p.basHp = 1; p.hp = Math.max(p.hp || 0, HPK[p.kind]); } };

  /* ======================= the light (GPU): props' glows, the trials' queued light, the slits' red light, the drifting dust ======================= */
  // where each prop's live lights are (tiles from its feet; v 0..1, mirrored for 2..3): [dx, dy, r, colour, kind]
  function glowsOf(kind, v, L) { const vv = (v | 0) % 2, m = (v | 0) % 4 >= 2 ? -1 : 1, out = [];
    if (kind === 'eyelidmonolith') out.push([0, -1.78, 1.4, RED, 'seam']);
    else if (kind === 'eyeshrine') out.push([0, -1.15, 0.55, RED_HI, 'niche']);
    else if (kind === 'basaltblock') out.push([0.0, -0.55 - vv * 0.05, 0.55, ROSE, 'ember']);
    else if (kind === 'splitmonolith') out.push([0.02 * m, -(4.1 + vv * 0.5) * 0.45, 1.0, RED_HI, 'seamv']);
    else if (kind === 'eyespire') out.push([Math.sin(4 * 0.45 + vv) * 0.22 * m, -(4.9 + vv * 0.4) * 0.5, 0.8, LAV, 'veil']);
    else if (kind === 'veilshard') out.push([0.05 * m, -(4.6 + vv * 0.5) * 0.5, 1.0, LAV, 'veil']);
    else if (kind === 'purifybasin') out.push([0, -0.1, 0.9, '#F4EEDC', 'pool']);
    void L; return out; }
  const gpu = c => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__BASP_GL === 0)) return null; const NM = HAS_W ? window.NIDHOGG_MOVES : null, F = NM && NM.FGFX; if (!F || !F.usable()) return null; return { F, Q: F.begin(c, null) }; } catch (e) { return null; } };
  const gpuEnd = (c, G) => { if (G) try { G.F.flush(c); } catch (e) {} };
  const gpuOK = () => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__BASP_GL === 0)) return false; const NM = HAS_W ? window.NIDHOGG_MOVES : null; return !!(NM && NM.FGFX && NM.FGFX.usable()); } catch (e) { return false; } };
  const QL = [], QO = []; let LIVE = null;
  const ql = (fn, a, b, c2, d, e, f, g2, h, i, j, k, l) => { if (QL.length < 600) QL.push([fn, a, b, c2, d, e, f, g2, h, i, j, k, l]); };
  const qo = (fn, a, b, c2, d, e, f, g2, h, i, j, k, l) => { if (QO.length < 600) QO.push([fn, a, b, c2, d, e, f, g2, h, i, j, k, l]); };
  function qFlush(Q, list) { for (const q of list) { try { Q[q[0]](q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8], q[9], q[10], q[11], q[12]); } catch (e) {} } list.length = 0; }
  const ready = X => !!(X && LIVE && LIVE.X === X && !off() && BP() && gpuOK());
  // the red light of the ceiling slits: soft bands across the floor (BE-FX 750), anchored to the world as the 2D's (direction (0.42, 0.907),
  // every 7.5 tiles, 2.5 wide); dust turning in them; never an edge or a lane: restrained, still, far dimmer than any gaze
  const SN = [0.42, 0.907], SP = 7.5, SW = 1.25;
  function stripesGL(X, k) { const T = X.Tz(), W = X.W(), Hh = X.H(), lf = lowFx(), cx = X.me.x, cy = X.me.y, s0 = cx * SN[0] + cy * SN[1], L = Math.hypot(W, Hh) * 0.75 / T + 4, dx = -SN[1], dy = SN[0], L2 = LIVE && LIVE.L;
    const col = L2 === 'crt' ? '#A98A90' : L2 === 'snc' ? '#B0665E' : '#B88A7E';   // (desaturated, low: the 2D's strength, never a lane)
    // each band is laid only over the land (walls and floor), in runs along it: never over the chasm's far view, where light would float on
    // nothing; a run's ends fade over a tile
    const M = X.M, G = M && M.G, TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, land = (x, y) => { if (!G) return true; const tx = Math.floor(x), ty = Math.floor(y); if (tx < 0 || ty < 0 || tx >= M.MW || ty >= M.MH) return false; return G[ty * M.MW + tx] !== TG; };
    const ccx = (W / 2 - X.sx(0)) / T, ccy = (Hh / 2 - X.sy(0)) / T, c0 = ccx * dx + ccy * dy;
    for (let i = -4; i <= 4; i++) { const s = (Math.round(s0 / SP) + i) * SP; if (Math.abs(ccx * SN[0] + ccy * SN[1] - s) > Math.hypot(W, Hh) / T * 0.5 + SW * 1.2) continue;   // (only the bands that cross the screen)
      const a = SN[0] * s, b = SN[1] * s, sd = (md(Math.round(s / SP), 97) * 0.37) % 7; let run = null; const emit = (u0, u1) => { const h = (u1 - u0) / 2, um = (u0 + u1) / 2; if (h < 0.4) return; const Xs = X.sx(a + dx * um), Ys = X.sy(b + dy * um);
        ql('quad', 750, Xs, Ys, dx * h * T, dy * h * T, SN[0] * SW * T, SN[1] * SW * T, col, (lf ? 0.22 : 0.3) * Math.min(1.2, k), sd, lf ? 0 : 1, h); STATS.stripes++; };
      for (let u = c0 - L; u <= c0 + L; u += 0.5) { const on = land(a + dx * u, b + dy * u); if (on && run == null) run = u; else if (!on && run != null) { emit(run, u); run = null; } } if (run != null) emit(run, c0 + L); }
    return true; }
  function lights(X) { const F = X.F || {}, bio = BIO_L[F.biome] ? F.biome : 'cloister', L = BIO_L[bio], fiend = !!F.fiend; let glows = null, t = 0; const dust = [], LF = lowFx;
    const collect = () => { glows = []; for (const p of (X.props || [])) { if (!BIO_L[p.biome]) continue; for (const [dx, dy, r, col, kind] of glowsOf(p.kind, p.v | 0, L)) glows.push({ p, dx, dy, r, col, kind, ph: hh(p.k || Math.round(p.x * 7 + p.y * 13), 1, 3) * TAU }); } };
    // the drifting dust: calcite chalk in the air, a red mote now and then caught in a slit's light (the courtyard: lavender and ochre)
    const DCOL = { clo: ['#F0EBDB', '#E8DCC4', '#E08A7E'], crt: ['#E4E2F4', LAV, OCH_HI], snc: ['#E08A7E', '#F0EBDB', '#BF675D'] }[L];
    const onScreen = () => { const T = X.Tz(), W = X.W(), Hh = X.H(); for (const q of glows) { const p = q.p; if (p.broken) continue; const Xs = X.sx(p.x) + q.dx * T, Ys = X.sy(p.y); if (Xs > -T * 4 && Xs < W + T * 4 && Ys > -T * 3 && Ys < Hh + T * 6) return true; } return false; };
    return { X, L,
      update(dt) { t += dt; burstsTick(dt); if (!glows) { collect(); toughen(X.props); } if (typeof BAS_PROPS_HD !== 'undefined' && BAS_PROPS_HD && BAS_PROPS_HD.on()) { if (glows.length) glows = []; dust.length = 0; return; } /* Rift 9 in HD: (422a4: the new models carry their own light ; 421e has the dust) */ if (QL.length > 500) QL.length = 0; if (QO.length > 500) QO.length = 0;
        const me = X.me, want = fiend ? 6 : LF() ? 6 : 16;
        if (dust.length < want && Math.random() < dt * 6) { const W = X.W() / X.Tz(), Hh = X.H() / X.Tz(); dust.push({ x: me.x + (Math.random() - 0.5) * W * 1.1, y: me.y + (Math.random() - 0.3) * Hh * 0.9, vx: (Math.random() - 0.5) * 0.18, vy: -0.05 - Math.random() * 0.12, t: 0, life: 4 + Math.random() * 5, s: 0.4 + Math.random() * 0.9, ph: Math.random() * 6, col: DCOL[Math.floor(Math.random() * DCOL.length)] }); }
        for (const e of dust) { e.t += dt; e.x += (e.vx + Math.sin(e.t * 0.7 + e.ph) * 0.1) * dt; e.y += (e.vy + Math.cos(e.t * 0.5 + e.ph) * 0.04) * dt; } for (let i = dust.length - 1; i >= 0; i--) if (dust[i].t > dust[i].life) dust.splice(i, 1); },
      drawGround(c) { if (!QL.length && !dust.length && !(glows && glows.length)) return; if (!QL.length && !dust.length && !onScreen()) return;
        const G = gpu(c); if (!G) { QL.length = 0; return; } try { const T = X.Tz(), W = X.W(), Hh = X.H(), lf = LF();   // (try/finally: a begun pass is always flushed)
        if (glows) for (const q of glows) { const p = q.p; if (p.broken || q.kind === 'veil') continue; const Xs = X.sx(p.x), Ys = X.sy(p.y); if (Xs < -T * 4 || Xs > W + T * 4 || Ys < -T * 3 || Ys > Hh + T * 3) continue; if (lf && q.kind !== 'ember') continue;
          const pool = q.kind === 'seam' ? 2.0 : q.kind === 'pool' ? 1.2 : 1.3; G.Q.glow(Xs + q.dx * T * 0.3, Ys - T * 0.05, T * pool, q.col, (q.kind === 'pool' ? 0.06 : 0.1) + 0.03 * Math.sin(t * 1.1 + q.ph), 0.42); STATS.lights++; }
        // (the chalk dust drifts low over the floor: laid in this pass, so the over-layer pass is only made when something glows over the pieces)
        for (const e of dust) { const a = Math.sin(e.t / e.life * Math.PI), Xs = X.sx(e.x), Ys = X.sy(e.y); if (Xs < -10 || Xs > W + 10 || Ys < -10 || Ys > Hh + 10) continue; G.Q.glow(Xs, Ys, T * 0.08 * e.s, e.col, a * 0.32); G.Q.glow(Xs, Ys, T * 0.022 * e.s, '#FFFFFF', a * 0.5); STATS.dust++; }
        qFlush(G.Q, QL); } finally { QL.length = 0; gpuEnd(c, G); } },
      drawOver(c) { if (!QO.length && !BURSTS.length && !(glows && glows.length && onScreen())) return; const G = gpu(c); if (!G) { QO.length = 0; return; } try { const T = X.Tz(), W = X.W(), Hh = X.H(), lf = LF();
        if (glows) for (const q of glows) { const p = q.p; if (p.broken) continue; const Xs = X.sx(p.x) + q.dx * T, Ys = X.sy(p.y) + q.dy * T; if (Xs < -T * 3 || Xs > W + T * 3 || Ys < -T * 6 || Ys > Hh + T * 3) continue;
          const k = 0.75 + 0.25 * Math.sin(t * 1.3 + q.ph);
          if (q.kind === 'seam') { G.Q.beam(Xs - T * 1.2, Ys + T * 0.05, Xs + T * 1.2, Ys + T * 0.05, T * 0.12, q.col, 0.16 * k); G.Q.glow(Xs, Ys, T * 0.9, q.col, 0.1 * k); continue; }
          if (q.kind === 'niche') { G.Q.glow(Xs, Ys, T * 0.6, q.col, 0.22 * k); G.Q.glow(Xs, Ys, T * 0.12, '#FFD8CC', 0.25 * k); continue; }
          if (q.kind === 'ember') { const fl = 0.8 + 0.2 * Math.sin(t * 7 + q.ph) * Math.sin(t * 2.3 + q.ph); G.Q.glow(Xs, Ys, T * 0.6, q.col, 0.28 * fl); continue; }
          if (q.kind === 'seamv') { G.Q.beam(Xs, Ys + T * 1.6, Xs, Ys - T * 1.5, T * 0.22, q.col, 0.22 * k); G.Q.glow(Xs, Ys, T * 1.2, q.col, 0.14 * k); continue; }
          if (q.kind === 'veil') { G.Q.glow(Xs, Ys, T * q.r * 1.4, q.col, 0.14 * k); if (!lf) G.Q.glow(Xs, Ys, T * 0.2, '#FFFFFF', 0.2 * k); continue; }
          if (q.kind === 'pool') { if (!lf) { const u = (t * 0.25 + q.ph) % 1; G.Q.ring(Xs, Ys, T * (0.3 + u * 0.6), '#FFFFFF', 0.1 * (1 - u), T * 0.05, 0.45); } continue; }
          G.Q.glow(Xs, Ys, q.r * T * 2, q.col, 0.2 * k); }
        qFlush(G.Q, QO); burstsDraw(G.Q, X);
        } finally { QO.length = 0; gpuEnd(c, G); } },
      refresh() { glows = null; } }; }

  /* ======================= the hazards: the lasers' tell (a gaze line of red light) ======================= */
  const LIVEBIO = () => LIVE && LIVE.X && LIVE.X.F && BIO_L[LIVE.X.F.biome] ? LIVE.X.F.biome : null;
  // a laser's warning (20b: its line, then the beam): a thin line of eye-light kindling from its ends inward as the strike nears, a bead of
  // light scanning along it, a lid-shaped glow at each end (BE-FX 753; no dashed box)
  function lineTell(x, y, a, len, w, life) { const h9 = typeof BAS_TRAPS_HD !== 'undefined' && BAS_TRAPS_HD && BAS_TRAPS_HD.beam(x, y, a, len, w, life); if (h9) return h9; /* Rift 9 in HD (422b) */ if (off() || !LIVEBIO() || !gpuOK()) return undefined; const t0 = now(), X = LIVE.X;
    return () => { if (!gpuOK() || !LIVE || LIVE.X !== X) return false; const u = clamp((now() - t0) / 1000 / (life || 1), 0, 1), T = X.Tz(), ax = X.sx(x), ay = X.sy(y), bx = X.sx(x + Math.cos(a) * len), by = X.sy(y + Math.sin(a) * len), col = '#FF7A6A';
      const dx = (bx - ax) / 2, dy = (by - ay) / 2, l = Math.hypot(dx, dy) || 1, ww = T * w * (0.9 + 0.5 * u);
      ql('quad', 753, ax + dx, ay + dy, dx, dy, -dy / l * ww, dx / l * ww, col, 0.6 + 0.4 * u, Math.floor(x * 7 + y * 3) % 97, u, l * 2 / Math.max(1, ww * 2));
      for (const [px, py] of [[ax, ay], [bx, by]]) { qo('glow', px, py - T * 0.15, T * (0.4 + 0.3 * u), col, 0.35 + 0.2 * Math.sin(now() / 60)); qo('glow', px, py - T * 0.15, T * 0.1, '#FFE2DA', 0.7); }
      STATS.tells++; return true; }; }

  /* ======================= the doors (the Drowned Belfry's, themed for the Basilica) ======================= */
  const DOOR_TH = { cloister: 'bascloister', courtyard: 'bascourt', sanctuary: 'bassanct' };
  // the door's stone: calcite (the cloister), navy court stone with calcite (the courtyard), black basalt with ochre (the sanctuary);
  // its bronze a dark gilt
  const doorStone = L => (K, o, x, z, sd) => { KK = K; const blk = o.blk || 0, u = x * 1.3 + (o.u || 0) * 0.7, v = z * 1.1 + (o.v || 0) * 0.5;
    if (L === 'crt') { if (blk % 3 === 1) calcM(u, v, sd + blk * 1.7, 0.9); else navyM(u, v, sd + blk * 1.7, 1.25); return; }
    if (L === 'snc') { basM(u, v, sd + blk * 1.7, 1.6, true); if (Math.abs(md(v * 1.6, 1) - 0.5) < 0.03) ochM(u, v, sd, 1, true); return; }
    calcM(u, v, sd + blk * 1.7, 0.9 + 0.12 * ((blk * 0.37) % 1)); };
  const doorMetal = () => (K, x, z, sd, wear) => { K.brass(x * 1.4, z * 1.2, 0.8, sd, wear); const M = K.M; M.fr *= 0.85; M.fg *= 0.78; M.fb *= 0.7; };
  function doorThemes() { try { if (typeof BEL_DOORS === 'undefined' || !BEL_DOORS || !BEL_DOORS.defTheme) return; const D = BEL_DOORS.defTheme;
    D('bascloister', { light: LIGHT.clo, gem: [1.0, 0.5, 0.42], rune: RED_HI, runeHi: '#FFE6DC', ring: CAL_HI, lit: '#FFF6E8', litFloor: OCH_HI, caustic: CAL_HI, mote: CAL_HI, smoke: '#B3AB95', drip: CAL_HI,
      recess: ['#0E0A0C', '#3A2A26', '#160E10'], glowIn: [[255, 244, 228], [224, 138, 126], [60, 30, 30]], stoneM: doorStone('clo'), metalM: doorMetal() });
    D('bascourt', { light: LIGHT.crt, gem: [0.78, 0.72, 1.0], rune: LAV, runeHi: '#FFFFFF', ring: OCH_HI, lit: '#F2F0FF', litFloor: LAV, caustic: '#FFFFFF', mote: LAV, smoke: '#5A5B7E', drip: CAL_HI,
      recess: ['#06061A', '#2A2A58', '#0C0C24'], glowIn: [[240, 238, 255], [201, 197, 236], [40, 36, 90]], stoneM: doorStone('crt'), metalM: doorMetal() });
    D('bassanct', { light: LIGHT.snc, gem: [1.0, 0.36, 0.3], rune: RED, runeHi: '#FFD0C4', ring: OCH_HI, lit: '#FFE8E0', litFloor: RED_HI, caustic: RED_HI, mote: RED_HI, smoke: '#3A3A42', drip: RED_HI,
      recess: ['#0A0204', '#4A1410', '#14060A'], glowIn: [[255, 226, 216], [224, 110, 96], [70, 16, 14]], stoneM: doorStone('snc'), metalM: doorMetal() }); } catch (e) {} }
  doorThemes();
  const DOORS = () => (!off() && typeof BEL_DOORS !== 'undefined' && BEL_DOORS && BEL_DOORS.stage && BEL_DOORS.themed) ? BEL_DOORS : null;
  const doorKind = (Rf, i) => { const nx = Rf.stages[i + 1]; return nx && nx.kind === 'boss' ? 'boss' : 'std'; };
  let INPASS = false;
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.basilica; if (!Rf || Rf.__basp) return; Rf.__basp = 1;
    const oe = Rf.everyStage; Rf.everyStage = function (X, self, H) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; } if (off()) return a;
      let C = null; try { const D = DOORS(), S2 = (self && self.S) || {}; if (D && S2.kind !== 'boss' && X.F.rift && !X.F.rift.gate && H && H.exit) { C = { t: 0, X, exitPos: () => H.exit() }; D.stage(X, C, doorKind(Rf, X.F.rift.stage), D.themed(DOOR_TH[X.F.biome] || 'bascloister')); } } catch (e) { C = null; }
      const tickDoor = dt => { if (!C) return; C.t += dt; try { BEL_DOORS.tick(C, dt, !!self.done); } catch (e) {} };
      let L = null; try { L = BIO_L[X.F.biome] ? lights(X) : null; } catch (e) { L = null; } if (!L) return C ? Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); tickDoor(dt); }, door: C }) : a; LIVE = L; QL.length = 0; QO.length = 0;
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); L.update(dt); tickDoor(dt); },
        drawGround(c) { INPASS = true; try { if (a.drawGround) a.drawGround(c); } finally { INPASS = false; } L.drawGround(c); }, drawOver(c) { INPASS = true; try { if (a.drawOver) a.drawOver(c); } finally { INPASS = false; } L.drawOver(c); }, basp: L, door: C }); };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { b = warm(P); } catch (e) {}
      let d = []; try { const D = DOORS(), S2 = P && P.S; if (D && S2 && S2.kind !== 'boss' && P.F && P.F.rift && !P.F.rift.gate) d = D.warmDoor(P, doorKind(Rf, P.F.rift.stage), DOOR_TH[P.F.biome] || 'bascloister') || []; } catch (e) {}
      return a.concat(b, d); }; } catch (e) {} }
  hookRift();
  // the 2D base's hooks (20zt2: BAS.gl): the slits' light and the motes; the old 2D stays whenever these return false
  if (typeof BAS !== 'undefined') { BAS.gl = BAS.gl || {};
    // (in a boss's arena the bands would run on over the far view past the arena's rim, bright on the dark: left out there, the 2D's too)
    BAS.gl.stripes = (c, X, k) => { if (off()) return false; if (X.F && X.F.fiend) return true; if (!ready(X)) return false; return stripesGL(X, k); };
    BAS.gl.motes = (c, X) => ready(X); }

  const API = { piece, sprite: (n, v, P, L) => sprite(n, v, P, true, L), pic, put, tex, texJobs, warm, release, install, glowsOf, OLD, DEF, TDEF, KINDS, HPK, DEBRIS, BURSTS, LIGHT, BIO_L, PIECES_OF, QL, QO, ql, qo, ready, gpuOK, lineTell,
    kitx: { calcM, basM, ochM, navyM, shardM, eyeM, irisM, glowAdd, lit, rubble, eyeStone, almond, carvedEye, sheetPts, sheetMat, bez, INK, E_RED, E_ROSE, E_OCH, E_LAV, setKit: K => { KK = K; } },
    get inPass() { return INPASS; }, get bas() { return typeof BAS !== 'undefined' ? BAS : null; },
    live(X) { return ready(X); },
    get L() { return LIVE; }, get base() { return BASE; }, set base(v) { if (v > 2) BASE = Math.round(v); },
    get stats() { return Object.assign({ cached: CACHE.size, textures: TEX.size, texKeys: [...TEX.keys()], px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) + [...TEX.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) }, STATS); } };
  if (HAS_W) window.BAS_PROPS = API;
  return API;
})();
