/* ---------- v481 CE: The Sea of Fallen Colours repainted in 2.5D (Rift 10's three lands, their props, hazards, doors) ----------
   Rift 10 rebuilt to the standard of Rifts 06-09 (v472 YE, v474 LE, v476 HE, v478 BE): every solid piece of the rift is painted ONCE into
   its own cached picture by the Drowned Belfry's software shading pass (BELPROPS.kit, 20n9; the extra primitives are Rift 06's
   YUG_PROPS.kitx: lump, plate, disc, prism), each land in its own light:
     gry  (the Grey Shore, section 1): an overcast with no colour left in it: a flat pale key, grey-blue shadows, a pale rim; the only
          colour the shards' and the drops' own light
     ref  (the Prism Reefs, section 2): shallows of liquid light: a bright key, cyan bounce off the water, a violet-pink rim (the rainbow's
          far end)
     dep  (the Deep of the Fallen Colour, section 3): the stellar sea's floor: a dim cool key, indigo shadows, the impossible colour (magenta
          and its sea-green twin) as the rim and the bounce
   then finished with a soft ink edge. Nothing is painted per frame: the frame lays the pictures down; what glows (the last shards of
   colour, the drops on the coral, the lighthouse's grey lamp, the arches' and spires' rainbows, the kelp's tips, the blooms' hearts, the
   meteors' veins, the stars on the coral, the pearl's sliding colour, the colour welling up) is the GPU painter's light (FGFX, 20k6h;
   CE-FX 850..855 and glows), lowFx respected; without it the pictures stay (their own glow painted in) and the light is left out.
   The materials are the rift's own: grey glass sand (fine grain, a glint of a lost colour here and there), bleached coral (chalky,
   porous), grey driftwood (silvered fibres, splits), grey stone, glass (clear, tinted, a clear coat, light through it), prism crystal
   (faceted, its colour lit from inside), the deep's indigo stone and sand (starlit specks, veins of the impossible colour), meteor
   glass (black, glossy, magenta veins), and the iridescence of the fallen colour itself.
   Props (DunWorld.PROPS through the engine's prop cache, so BREAK_FX shatters these pictures in their own materials, each break adding its
   own debris (coral chalk, driftwood splinters, grey grit, glass and crystal of every colour, starlit chips, magenta sparks) and a feathered
   GPU burst; a clean floor after): bleachcoral, driftwood, greyrock, prismshard, greylighthouse, glasscoral, crystalarch, prismspire,
   lightkelp, glassurchin, huebloom, meteorshard, starcoral, voidpearl, huecolumn; DEF.nv painted variants (4: each its own colour; 2:
   v 2..3 mirrored). Only in the three lands (and the arenas, through 20zo3b's drawProp wraps).
   Textures (made once per sharpness and land, wrapping): floor (FN tiles square, continuous: grey glass sand rippled by the still tide,
   pebbles, half-sunk stones, shell bits, tide pools; pale glass sand with slabs of fused glass and beads of coloured glass; indigo sand in
   long dunes, starlit specks, veins of the fallen colour), bank (a wall's face: grey strata with bleached rubble; columns of glass; indigo
   strata with stars), roof, cliff (the island's edge over the sea: strata, the two bands of colour along the rim as the 2D's, the
   waterline), bridge (a pane of glass on its rails, a rainbow along its edges) and bunder. The lands (BIOMES.greyshore / prismreef /
   huedeep): floorFn, wallFn, roofFn, cliffTint, bridgeFn, bridgeEdge, floorUnder, floor as getters (the old art whenever the painter is off).
   Hazards: the lands' 'laser' (20b: its rule, timing and damage) has a GPU tell: a line of light kindling from its ends (CE-FX 853; no
   dashed box), silver on the shore, white on the reefs, the fallen colour in the deep.
   The exits are the Drowned Belfry's doors (BEL_DOORS, 20n9d), themed 'colshore' / 'colreef' / 'coldeep' (grey stone and silvered bronze
   with a pale light; glass and pale gold with a rainbow light; indigo stone and dark bronze with the fallen colour's light). Positions,
   labels and progression stay the stage's own.
   ONE ground pass a frame (under everything standing) and at most one over pass (only when something glows over the pieces): the rift's
   own light, the drifting flecks of colour (the 2D's falling flecks), the sea's light (20zo4), the pieces' light (20zo3b) and the brood's
   marks (20zo5, through onGround / ql) are all laid in them.
   Hooks: RIFT_BY_ID.colours.everyStage (chained), .preload (chained), DunWorld.dropProps (chained), BREAK_FX.prop (chained), COL.gl.flecks
   (20zo's falling flecks).
   window.__COLP = 0 (or __BELP = 0) turns all of it off (the old 2D art); __COLP_GL = 0 the GPU's part only. */
var COL_PROPS = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__COLP === 0 || window.__BELP === 0);
  const BP = () => (!off() && HAS_W && window.BELPROPS && window.BELPROPS.kit && window.YUG_PROPS && window.YUG_PROPS.kitx) ? window.BELPROPS : null;
  const XK = () => window.YUG_PROPS.kitx;
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const md = (a, n) => ((a % n) + n) % n;
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return m ? Math.max(0.5, Math.min(3, Math.hypot(m.a, m.b))) : 1; };
  const hexF = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const STATS = { painted: 0, paintMs: 0, draws: 0, misses: 0, released: 0, tex: 0, texMs: 0, land: 0, pieces: 0, breaks: 0, empty: 0, tells: 0, lights: 0, flecks: 0, passes: 0, overPasses: 0, folded: 0, hooked: 0 };
  // the rift's palette (COL, 20zo) and its light colours
  const HUE = ['#FF5C7A', '#FF9F43', '#FFE37A', '#5FE0A0', '#4FB8FF', '#B07CFF'], UNSEEN = '#E04CFF', UNSEEN2 = '#4CFFD8', GLASS = '#C8EEF4', GLASS_D = '#7FB8C8', STAR = '#F4F0FF', GREY_HI = '#E2E2EA';
  const HUEF = HUE.map(hexF), E_UN = hexF(UNSEEN), E_UN2 = hexF(UNSEEN2), E_STAR = [0.95, 0.94, 1.0], E_GLASS = [0.7, 0.92, 1.0];
  const hueAt = u => { const q = ((u % 1) + 1) % 1 * 6, i = Math.floor(q), f = q - i, a = HUEF[i % 6], b = HUEF[(i + 1) % 6]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; };
  const hexOf = c => '#' + c.map(v => ('0' + Math.round(clamp(v, 0, 1) * 255).toString(16)).slice(-2)).join('');

  /* ======================= the light of each land ======================= */
  const LIGHT = {
    gry: { a0: [0.16, 0.16, 0.18], a1: [0.07, 0.07, 0.09], e0: [0.13, 0.13, 0.15], e1: [0.5, 0.5, 0.56], k: [1.16, 1.16, 1.2], rim: [0.42, 0.42, 0.48], bo: [0.12, 0.12, 0.14] },
    ref: { a0: [0.1, 0.17, 0.21], a1: [0.06, 0.12, 0.16], e0: [0.08, 0.15, 0.19], e1: [0.5, 0.72, 0.82], k: [1.15, 1.15, 1.1], rim: [0.62, 0.42, 0.82], bo: [0.1, 0.26, 0.3] },
    dep: { a0: [0.07, 0.07, 0.15], a1: [0.04, 0.04, 0.11], e0: [0.05, 0.05, 0.12], e1: [0.3, 0.3, 0.55], k: [0.86, 0.88, 1.12], rim: [0.78, 0.26, 0.92], bo: [0.06, 0.24, 0.22] } };
  const BIO_L = { greyshore: 'gry', prismreef: 'ref', huedeep: 'dep' };
  const INK = { gry: [22, 22, 32], ref: [12, 36, 52], dep: [6, 4, 20] };
  // (the floors and wall tops lie flat: the land's rim light would wash every one of them; a texture is lit with a quarter of it)
  const LIGHT_T = {}; for (const k in LIGHT) LIGHT_T[k] = Object.assign({}, LIGHT[k], { rim: LIGHT[k].rim.map(v => v * 0.25), bo: LIGHT[k].bo.map(v => v * 0.6) });
  function litT(K, name, fn) { const L = K.LIGHTS.bel, save = {}; for (const k in L) save[k] = L[k]; Object.assign(L, LIGHT_T[name] || LIGHT_T.gry); try { fn(); } finally { for (const k in save) L[k] = save[k]; } }
  function lit(K, name, fn) { const L = K.LIGHTS.bel, save = {}; for (const k in L) save[k] = L[k]; Object.assign(L, LIGHT[name] || LIGHT.gry); try { fn(); } finally { for (const k in save) L[k] = save[k]; } }
  const bioOf = B => { if (!B || typeof BIOMES === 'undefined') return null; return B === BIOMES.greyshore ? 'greyshore' : B === BIOMES.prismreef ? 'prismreef' : B === BIOMES.huedeep ? 'huedeep' : null; };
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
  // sand: grey glass sand (the shore), pale glass sand (the reefs), indigo sand (the deep); grains, a glint of a lost colour (stars in the deep)
  function sandM(u, v, sd, L, t) { const M = MM(), g = fb(u, v, 1.6, sd), f = nf(u, v, 14, sd + 3), sp = nf(u, v, 38, sd + 5), k = (t || 1) * (0.88 + 0.18 * g + 0.07 * (f - 0.5));
    if (L === 'ref') { M.r = 0.9 * k; M.g = 0.97 * k; M.b = 0.99 * k; M.rg = 0.5; M.cc = 0.18; }
    else if (L === 'dep') { M.r = 0.19 * k; M.g = 0.19 * k; M.b = 0.36 * k; M.rg = 0.72; M.cc = 0.05; }
    else { M.r = 0.7 * k; M.g = 0.7 * k; M.b = 0.73 * k; M.rg = 0.82; M.cc = 0.04; }
    if (sp > 0.88) { const s2 = (sp - 0.88) * 8.3; if (L === 'dep') glowAdd(M, E_STAR, 0.4 * s2); else { const h = HUEF[Math.floor(nf(u, v, 6, sd + 9) * 5.99)], tn = L === 'gry' ? 0.5 * ss(0.94, 0.99, sp) : 0.45; M.r = lerp(M.r, h[0], tn * s2); M.g = lerp(M.g, h[1], tn * s2); M.b = lerp(M.b, h[2], tn * s2); M.cc = 0.9; M.rg = 0.1; if (L === 'gry' && sp > 0.95) glowAdd(M, h, 0.1); } }
    if (f < 0.16) M.ao *= 0.8 + f; }
  // bleached coral: chalky white-grey, porous, faint growth ridges
  function boneM(u, v, sd, t) { const M = MM(), g = fb(u, v, 2, sd), p = nf(u, v, 24, sd + 3), k = (t || 1) * (0.9 + 0.14 * g); M.r = 0.87 * k; M.g = 0.87 * k; M.b = 0.89 * k; M.rg = 0.9; M.cc = 0.03;
    if (p > 0.7) M.ao *= 1 - (p - 0.7) * 1.7; if (Math.abs(nf(u * 0.6, v * 3, 4, sd + 5) - 0.5) < 0.035) M.ao *= 0.86; }
  // grey driftwood: silvered fibres along it (a along, s across), splits, knots
  function woodM(a, s, sd, t) { const M = MM(), gr = nf(a * 1.2, s * 9, 1, sd) * 0.6 + nf(a * 3, s * 26, 1, sd + 2) * 0.4, k = (t || 1) * (0.72 + 0.42 * gr); M.r = 0.67 * k; M.g = 0.64 * k; M.b = 0.6 * k; M.rg = 0.88; M.cc = 0.03;
    if (Math.abs(nf(a * 0.5, s * 5, 1, sd + 4) - 0.5) < 0.022) M.ao *= 0.5; if (nf(a * 2, s * 2, 1, sd + 6) > 0.86) { M.r *= 0.7; M.g *= 0.68; M.b *= 0.66; } }
  // grey stone: weathered, specks, faint strata
  function rockM(u, v, sd, t) { const M = MM(), g = fb(u, v, 1.8, sd), sp = nf(u, v, 30, sd + 2), k = (t || 1) * (0.78 + 0.32 * g); M.r = 0.55 * k; M.g = 0.55 * k; M.b = 0.6 * k; M.rg = 0.78; M.cc = 0.05;
    if (sp > 0.84) { M.r *= 1.18; M.g *= 1.18; M.b *= 1.16; } if (sp < 0.12) M.ao *= 0.85; if (Math.abs(nf(u * 0.4, v * 2.2, 1, sd + 4) - 0.5) < 0.03) M.ao *= 0.8; }
  // glass: clear, a tint t of the colour c, a clear coat, a little light through it (the glass's own glow)
  function glassM(c, tint, u, v, sd, gl) { const M = MM(), f = nf(u, v, 3, sd), w = 0.9; M.r = lerp(w, c[0], tint) * 0.74; M.g = lerp(w, c[1], tint) * 0.74; M.b = lerp(w, c[2], tint) * 0.76; M.rg = 0.06; M.cc = 1; M.mt = 0;
    M.fr = lerp(0.05, c[0] * 0.3, tint); M.fg = lerp(0.05, c[1] * 0.3, tint); M.fb = lerp(0.06, c[2] * 0.3, tint); glowAdd(M, c, (gl == null ? 0.1 : gl) * (0.75 + 0.5 * f)); }
  // a prism crystal's face: its colour lit from inside, brighter toward its tip
  function crystM(c, face, wt, sd, q) { const M = MM(), k = face < 0 ? 1.15 : face > 0 ? 0.62 : 0.88; M.r = c[0] * 0.55 * k; M.g = c[1] * 0.55 * k; M.b = c[2] * 0.55 * k; M.rg = 0.08; M.cc = 1; glowAdd(M, c, 0.14 + 0.2 * wt); if (Math.abs((q || 0) + 0.55) < 0.06 && face < 0) { M.r += 0.25; M.g += 0.25; M.b += 0.25; } void sd; }
  // the deep's stone: indigo, starlit specks, a faint vein of the fallen colour
  function deepM(u, v, sd, t, veins) { const M = MM(), g = fb(u, v, 2, sd), sp = nf(u, v, 34, sd + 3), k = (t || 1) * (0.8 + 0.36 * g); M.r = 0.15 * k; M.g = 0.15 * k; M.b = 0.3 * k; M.rg = 0.6; M.cc = 0.12;
    if (sp > 0.93) glowAdd(M, E_STAR, (sp - 0.93) * 9); if (veins) { const ve = Math.abs(nf(u * 0.7 + g * 0.6, v * 0.7, 2, sd + 5) - 0.5); if (ve < 0.018) { const w = 1 - ve / 0.018, c2 = nf(u, v, 1, sd + 7) > 0.5 ? E_UN : E_UN2; M.r = lerp(M.r, c2[0] * 0.5, w); M.g = lerp(M.g, c2[1] * 0.5, w); M.b = lerp(M.b, c2[2] * 0.5, w); glowAdd(M, c2, 0.3 * w); } } }
  // meteor glass: black, glossy, veins of the impossible colour in its cracks
  function meteorM(u, v, sd, k) { const M = MM(), g = fb(u, v, 2.4, sd); M.r = 0.07 * (0.8 + 0.4 * g); M.g = 0.06 * (0.8 + 0.4 * g); M.b = 0.11 * (0.8 + 0.4 * g); M.rg = 0.14; M.cc = 0.7;
    const ve = Math.abs(nf(u * 0.9 + g * 0.8, v * 0.5, 2, sd + 3) - 0.5); if (ve < 0.03) { const w = 1 - ve / 0.03, c2 = nf(u, v, 1.3, sd + 5) > 0.45 ? E_UN : E_UN2; M.r = c2[0] * 0.6; M.g = c2[1] * 0.6; M.b = c2[2] * 0.6; glowAdd(M, c2, (k || 0.5) * w); } }
  // the fallen colour itself: an iridescence sliding between its two hues with the angle s (0..1)
  function unseenM(s, sd, gl) { const M = MM(), w = 0.5 + 0.5 * Math.sin(s * TAU * 1.5 + sd), c = [lerp(E_UN[0], E_UN2[0], w), lerp(E_UN[1], E_UN2[1], w), lerp(E_UN[2], E_UN2[2], w)]; M.r = c[0] * 0.62; M.g = c[1] * 0.62; M.b = c[2] * 0.62; M.rg = 0.18; M.cc = 0.8; glowAdd(M, c, gl == null ? 0.18 : gl); }

  /* ======================= shape helpers ======================= */
  const contact = (K, S, rx, ry, a, x, y) => K.contact(S, x || 0, y == null ? 0.03 : y, rx, ry, a);
  const bez = (p0, p1, p2, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; o.push([a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]]); } return o; };
  const R1 = s => { let x = (s * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  // a branching coral (the 2D's own: two trunks from its foot, each forking twice): segments [x0, y0, x1, y1, r0, r1, n] and tips [x, y]
  const TREES = new Map();
  function tree(seed, sc, spread) { const key = seed + '|' + sc + '|' + spread; let T = TREES.get(key); if (T) return T; const R = R1(seed), seg = [], tips = []; let n = 0;
    const br = (x, y, a, L, d) => { const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L, r0 = 0.05 * (d + 1.6) * sc, r1 = 0.05 * (d + 1.05) * sc; seg.push([x, y, x2, y2, r0, r1, n++]);
      if (d > 0) { br(x2, y2, a - (0.48 + R() * 0.2) * spread, L * 0.7, d - 1); br(x2, y2, a + (0.44 + R() * 0.2) * spread, L * 0.7, d - 1); } else tips.push([x2, y2]); };
    br(-0.19, -0.06, -Math.PI / 2 - 0.32, 0.88, 2); br(0.2, -0.06, -Math.PI / 2 + 0.3, 0.98, 2);
    T = { seg, tips }; TREES.set(key, T); return T; }
  // a lump of rubble at a thing's foot
  function rubble(K, S, R, n, w, sd, mat) { const X = XK(); for (let i = 0; i < n; i++) { const x = (R() - 0.5) * w * 2, y = 0.02 + R() * 0.16, r = 0.05 + R() * 0.08; contact(K, S, r * 1.3, r * 0.45, 0.32, x, y + 0.02); X.lump(K, S, x, y - r * 0.4, r, r * 0.7, { amp: 0.2, fr: 3, sd: sd + i * 7, bump: 0.4, leaf: 8, mat: (dx, dy, ao, e, nz, wx, wy) => mat(wx * 3, wy * 3, sd + i, i) }); } S.unlock(); }
  // a 2D soft light painted into a picture (the light it holds when the GPU is off: kept faint, the GPU adds the live light over it)
  // (round 2: the ink bolder, nearer the 2D's: a firm line and, on a picture big enough, a second softer pixel outside it)
  function inkB(K, S, col, a) { K.ink(S, col, Math.min(0.88, a * 1.75)); if (S.w * S.h > 1600) K.ink(S, col, Math.min(0.5, a * 0.8)); }
  // (and the values spread a little about their middle, so the lit faces and the shade read apart as in the 2D)
  function punch(S, k) { S.lock(); const d = S.d, n = d.length; for (let i = 0; i < n; i += 4) { if (d[i + 3] < 8) continue; for (let j = 0; j < 3; j++) { const v = d[i + j] / 255, w = v + (v - 0.52) * k; d[i + j] = w <= 0 ? 0 : w >= 1 ? 255 : w * 255; } } S.unlock(); }
  function softIn(S, x, y, r, col, a, sy) { const c = S.c; c.save(); try { c.globalCompositeOperation = 'lighter'; c.translate(x, y); if (sy) c.scale(1, sy); const q = col.map(v => Math.round(v * 255)).join(','), g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${q},${a})`); g.addColorStop(0.45, `rgba(${q},${a * 0.4})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); } finally { c.restore(); } }

  /* ======================= the props ======================= */
  // (box: the picture's box about its feet in tiles; paint(K, S, v, L); el: its element; hp; nv: painted variants (2: v 2..3 mirrored))
  const LIGHTHOUSE_H = 3.95, KELP = v => Math.sin(v * 1.7) * 0.2;
  const DEF = {
    /* a coral bleached grey: round branches porous and chalky, a weathered foot; one tip still holds a drop of colour (each variant its own) */
    bleachcoral: { box: () => [-1.3, -2.95, 1.3, 0.42], el: 'earth', hp: 3, nv: 4,
      paint(K, S, v, L) { const X = XK(), sd = 11 + v * 7, T = tree(13 + v * 7, 1, 1), ci = v % T.tips.length;
        contact(K, S, 0.95, 0.3, 0.55);
        X.lump(K, S, 0, -0.1, 0.5, 0.22, { amp: 0.2, fr: 3, sd, bump: 0.5, leaf: 9, flat: 0.5, mat: (dx, dy, ao, e, nz, wx, wy) => boneM(wx * 3, wy * 3, sd, 0.82) }); S.unlock();
        for (const s of T.seg) { K.tube(S, [[s[0], s[1]], [s[2], s[3]]], s[4], s[5], (t, s2) => { boneM(t * 2 + s[6], s2 * 0.6, sd + s[6], 1.0); if (Math.abs(s2) > 0.8) MM().ao *= 0.9; }); S.unlock(); }
        T.tips.forEach((p, i) => { const col = i === ci ? HUEF[v % 6] : null; K.ball(S, p[0], p[1], 0.1, 0.1, (dx, dy) => { if (col) glassM(col, 0.95, dx, dy, sd, 0.45); else boneM(dx * 3 + i, dy * 3, sd + i, 1.06); }); }); S.unlock();
        inkB(K, S, INK[L], 0.4); const tp = T.tips[ci]; softIn(S, tp[0], tp[1], 0.4, HUEF[v % 6], 0.35); } },
    /* a log of grey driftwood: a silvered cylinder lying on the sand, its end showing rings, a broken branch, splits along it */
    driftwood: { box: () => [-1.5, -1.05, 1.5, 0.42], el: 'nature', hp: 3, nv: 2,
      paint(K, S, v, L) { const X = XK(), sd = 31 + v * 9, R = K.R1(33 + v), L0 = 1.05, rr = 0.26;
        contact(K, S, 1.25, 0.3, 0.55);
        const path = bez([-L0, -0.3], [0, -0.42 - v * 0.05], [L0, -0.36], 10);
        K.tube(S, [[0.25, -0.5], [0.6 - v * 0.2, -0.92]], 0.075, 0.05, (t, s2) => woodM(t * 2, s2, sd + 3, 0.95)); S.unlock();
        K.tube(S, path, rr, rr * 0.86, (t, s2) => { woodM(t * 4, s2, sd, 1); const M = MM(); if (s2 < -0.55) { M.r *= 1.06; M.g *= 1.06; M.b *= 1.07; } }); S.unlock();
        X.disc(K, S, -L0, -0.3, rr * 0.45, rr, (dx, dy, r) => { const M = MM(); woodM(r * 3, dx, sd + 5, 1.05); M.r *= 1.12; M.g *= 1.1; M.b *= 1.06; const ring = md(r * 4.5 + nf(dx, dy, 3, sd) * 0.4, 1); if (ring < 0.12) M.ao *= 0.72; if (r < 0.12) { M.r *= 0.7; M.g *= 0.68; M.b *= 0.66; } }, { bv: 0.12 }); S.unlock();
        rubble(K, S, R, 3, 1.0, sd + 9, (u, vv, s2) => rockM(u, vv, s2, 0.95)); inkB(K, S, INK[L], 0.42); } },
    /* a grey boulder of the shore: weathered, faceted, a shard of colour stuck in it glowing (each variant its own colour) */
    greyrock: { box: () => [-1.15, -1.95, 1.15, 0.42], el: 'earth', hp: 4, nv: 4,
      paint(K, S, v, L) { const X = XK(), sd = 51 + v * 11, R = K.R1(53 + v), w = 0.78 + R() * 0.12, h = 0.6 + R() * 0.15, col = HUEF[v % 6];
        contact(K, S, 1.0, 0.32, 0.6);
        X.lump(K, S, 0, -h * 0.62, w, h * 0.85, { amp: 0.2, fr: 2.2, sd, bump: 1.2, leaf: 2.6, flat: 0.5, mat: (dx, dy, ao, e, nz, wx, wy) => { rockM(wx * 1.6, wy * 1.6, sd, 1.42); const M = MM(); if (nz > 0.5) { M.r *= 1.18; M.g *= 1.18; M.b *= 1.16; } else if (dx > 0.3) { M.r *= 0.86; M.g *= 0.86; M.b *= 0.9; } if (e > 0.92) M.ao *= 0.9; const ck = Math.abs(nf(wx * 0.8, wy * 0.6, 2, sd + 5) - 0.5); if (ck < 0.02) M.ao *= 0.6; } }); S.unlock();
        X.prism(K, S, w * 0.32, -h * 0.85, 0.12, 0.09, 0.42, 0.22, 0.3, (f, q, wt) => crystM(col, f, wt, sd, q), { flat: 0.2 }); S.unlock();
        X.prism(K, S, w * 0.52, -h * 0.78, 0.07, 0.05, 0.2, 0.12, 0.62, (f, q, wt) => crystM(col, f, wt, sd + 1, q), { flat: 0.2 }); S.unlock();
        rubble(K, S, R, 3, 0.8, sd + 9, (u, vv, s2) => rockM(u, vv, s2, 0.9)); inkB(K, S, INK[L], 0.42); softIn(S, w * 0.36, -h * 1.1, 0.55, col, 0.32); } },
    /* a great shard of colour fallen on the beach: a cluster of prism crystals on a mound of fused glassy sand, lit from inside */
    prismshard: { box: () => [-1.15, -2.75, 1.15, 0.45], el: 'light', hp: 4, nv: 4,
      paint(K, S, v, L) { const X = XK(), sd = 71 + v * 13, col = HUEF[v % 6];
        contact(K, S, 1.0, 0.34, 0.5);
        X.lump(K, S, 0, -0.1, 0.66, 0.26, { amp: 0.14, fr: 3, sd, bump: 0.45, leaf: 10, flat: 0.6, mat: (dx, dy, ao, e, nz, wx, wy) => { sandM(wx * 2, wy * 2, sd, L, 1.0); const M = MM(); M.cc = 0.5; M.rg = 0.3; glowAdd(M, col, 0.06 * (1 - e)); } }); S.unlock();
        const mk = (x, y, r, h2, tip, a, s2) => { X.prism(K, S, x, y, r, r * 0.8, h2, tip, a, (f, q, wt) => crystM(col, f, wt, s2, q), { flat: 0.25 }); S.unlock(); };
        mk(-0.4, -0.08, 0.14, 0.7, 0.28, -0.34, sd + 1); mk(0.44, -0.06, 0.12, 0.5, 0.22, 0.42, sd + 2); mk(0.04, -0.12, 0.24, 1.6, 0.55, 0.06, sd + 3); mk(-0.14, -0.02, 0.09, 0.32, 0.18, -0.12, sd + 4);
        inkB(K, S, INK[L], 0.38); softIn(S, 0.04, -1.15, 0.95, col, 0.35); } },
    /* a grey lighthouse: a round tapering tower, weathered bands round it, a gallery and rail, a lamp room of glass gone colourless, its cap */
    greylighthouse: { box: () => [-0.95, -5.45, 0.95, 0.42], el: 'light', hp: 6, nv: 2,
      paint(K, S, v, L) { const X = XK(), sd = 91 + v * 5, H = LIGHTHOUSE_H, R = K.R1(93 + v);
        contact(K, S, 0.85, 0.3, 0.6);
        X.lump(K, S, 0, -0.08, 0.78, 0.3, { amp: 0.2, fr: 3, sd, bump: 0.6, leaf: 6, flat: 0.5, mat: (dx, dy, ao, e, nz, wx, wy) => rockM(wx * 2, wy * 2, sd, 0.9) }); S.unlock();
        K.rev(S, 0, 0.02, h => lerp(0.5, 0.31, h / H), 0.12, H, { mat: (u, h, ao) => { rockM(u * 2.2, h * 1.4, sd + 1, 1.12); const M = MM(), b = h / H; M.r = lerp(M.r, 0.86, 0.6); M.g = lerp(M.g, 0.86, 0.6); M.b = lerp(M.b, 0.9, 0.6);
          if ([0.2, 0.47, 0.74].some(q => b > q && b < q + 0.1)) { M.r *= 0.55; M.g *= 0.55; M.b *= 0.6; } if (md(h * 3.2 + (md(Math.floor(h * 3.2), 2) ? u * 0.0 : 0.5), 1) < 0.03) M.ao *= 0.85;
          if (Math.abs(u) < 0.08 && Math.abs(h - H * 0.58) < 0.16) { M.r = 0.08; M.g = 0.08; M.b = 0.1; M.ao = 0.5; M.cc = 0; } }, top: true, capMat: (x) => rockM(x * 3, 0, sd + 2, 0.95) }); S.unlock();
        K.rev(S, 0, 0.02, () => 0.48, H, H + 0.1, { mat: (u, h) => rockM(u * 3, h * 3, sd + 3, 0.8), top: true, capMat: (x, h, ao, a, b, c2, ey) => { rockM(x * 3, ey, sd + 4, 1.0); MM().ao *= 0.8; } }); S.unlock();
        K.rev(S, 0, 0.02, () => 0.26, H + 0.1, H + 0.58, { mat: (u, h) => { glassM([0.86, 0.86, 0.9], 0.3, u * 3, h * 3, sd + 5, 0.22); if (Math.abs(md(u * 3.2, 1) - 0.5) > 0.42) { const M = MM(); M.r = 0.18; M.g = 0.18; M.b = 0.2; M.cc = 0.3; M.er = M.eg = M.eb = 0; } } }); S.unlock();
        for (let i = -3; i <= 3; i++) { const x = i * 0.13; K.tube(S, [[x, -H - 0.1], [x, -H - 0.3]], 0.018, 0.018, () => rockM(0, 0, sd, 0.45)); } S.unlock();
        K.tube(S, [[-0.46, -H - 0.3], [0.46, -H - 0.3]], 0.022, 0.022, () => rockM(0, 0, sd, 0.5)); S.unlock();
        K.rev(S, 0, 0.02, h => lerp(0.34, 0.02, (h - H - 0.58) / 0.45), H + 0.58, H + 1.03, { mat: (u, h) => rockM(u * 3, h * 3, sd + 6, 0.62) }); S.unlock();
        rubble(K, S, R, 3, 0.7, sd + 9, (u, vv, s2) => rockM(u, vv, s2, 0.9)); inkB(K, S, INK[L], 0.42); softIn(S, 0, -H - 0.34, 0.5, [0.92, 0.92, 0.96], 0.3); } },
    /* a coral of glass: branches of clear coloured glass, light through them, a crystal at each tip */
    glasscoral: { box: () => [-1.35, -3.05, 1.35, 0.42], el: 'light', hp: 3, nv: 4,
      paint(K, S, v, L) { const X = XK(), sd = 111 + v * 9, T = tree(31 + v * 17, 1, 0.92);
        contact(K, S, 0.95, 0.3, 0.45);
        X.lump(K, S, 0, -0.1, 0.46, 0.18, { amp: 0.16, fr: 3, sd, bump: 0.4, leaf: 9, flat: 0.5, mat: (dx, dy, ao, e, nz, wx, wy) => glassM(E_GLASS, 0.5, wx * 3, wy * 3, sd, 0.06) }); S.unlock();
        for (const s of T.seg) { const col = HUEF[(v + s[6]) % 6]; K.tube(S, [[s[0], s[1]], [s[2], s[3]]], s[4], s[5], (t, s2) => { glassM(col, 0.85, t * 2, s2, sd + s[6], 0.14); if (s2 < -0.45 && s2 > -0.7) { const M = MM(); M.r += 0.3; M.g += 0.3; M.b += 0.3; } }, { alpha: 0.88 }); S.unlock(); }
        T.tips.forEach((p, i) => { const col = HUEF[(v + i + 2) % 6]; X.prism(K, S, p[0], p[1] + 0.08, 0.06, 0.05, 0.14, 0.12, 0, (f, q, wt) => crystM(col, f, wt, sd + i, q)); }); S.unlock();
        inkB(K, S, INK[L], 0.36); softIn(S, 0, -1.3, 1.0, HUEF[(v + 2) % 6], 0.2); } },
    /* an arch of crystal over the shallows: a thick faceted span of glass, its feet in crystal clusters; its rainbow on the sand is the GPU's */
    crystalarch: { box: () => [-1.75, -3.25, 1.75, 0.5], el: 'light', hp: 5, nv: 2,
      paint(K, S, v, L) { const X = XK(), sd = 131 + v * 7, W = 1.12, Ht = 2.6;
        contact(K, S, 1.5, 0.4, 0.5);
        // (a thick span cut from crystal: the inner (shaded) thickness first, then the lit front face, bevelled, a rainbow caught in its lower edge)
        const arc = (rx, ry, n, rev) => { const o = []; for (let i = 0; i <= n; i++) { const t = (rev ? n - i : i) / n, a = Math.PI * (1 - t); o.push([Math.cos(a) * rx, -Math.pow(Math.sin(a), 0.9) * ry]); } return o; };
        const outer = arc(W + 0.3, Ht, 24), inner = arc(W - 0.16, Ht - 0.46, 24, true), innF = arc(W - 0.16, Ht - 0.46, 24);
        X.plate(K, S, innF.concat(innF.slice().reverse().map(p => [p[0] + 0.13, p[1] + 0.12])), [0.1, 0.6, -0.8], 0.03, (x, y) => { glassM(E_GLASS, 0.7, x, y, sd + 1, 0.1); const M = MM(); M.r *= 0.62; M.g *= 0.78; M.b *= 0.86; glowAdd(M, hueAt(x * 0.3 - y * 0.2 + v * 0.4), 0.08); }, { alpha: 0.85 }); S.unlock();
        X.plate(K, S, outer.concat(inner), [-0.08, 1, 0.12], 0.09, (x, y, ao, e) => { const g = clamp((x + W) / (2 * W) * 0.6 + (-y / Ht) * 0.4, 0, 1); glassM(E_GLASS, 0.35 + 0.4 * g, x * 2, y, sd, 0.1); const M = MM(); M.r += 0.32 * (1 - g); M.g += 0.32 * (1 - g); M.b += 0.3 * (1 - g);
          if (e > 0.25) { const hc = hueAt((x + W) / (2 * W) * 1.2 + v * 0.3); M.r = lerp(M.r, hc[0], 0.35 * e); M.g = lerp(M.g, hc[1], 0.35 * e); M.b = lerp(M.b, hc[2], 0.35 * e); glowAdd(M, hc, 0.1 * e); }
          const rr = Math.hypot(x / (W + 0.1), y / (Ht - 0.15)); if (Math.abs(rr - 0.93) < 0.018 && x < 0.2) { M.r += 0.4; M.g += 0.4; M.b += 0.4; } }, { alpha: 0.92 }); S.unlock();
        for (const sx of [-1, 1]) { X.prism(K, S, sx * W - 0.18, 0.04, 0.13, 0.1, 0.45, 0.2, -sx * 0.3, (f, q, wt) => crystM(E_GLASS, f, wt, sd + 3, q)); X.prism(K, S, sx * W + 0.2, 0.06, 0.1, 0.08, 0.3, 0.16, sx * 0.4, (f, q, wt) => crystM(HUEF[(v * 3 + (sx > 0 ? 1 : 4)) % 6], f, wt, sd + 4, q)); } S.unlock();
        inkB(K, S, INK[L], 0.34); softIn(S, 0, -Ht - 0.1, 0.6, [1, 1, 1], 0.35); } },
    /* a tall prism on a crystal foot: three lit faces of glass, a bright edge; the rainbow it throws is the GPU's */
    prismspire: { box: () => [-0.75, -4.1, 0.75, 0.42], el: 'light', hp: 4, nv: 2,
      paint(K, S, v, L) { const X = XK(), sd = 151 + v * 5, h = 2.9 + v * 0.25;
        contact(K, S, 0.65, 0.24, 0.5);
        for (const sx of [-1, 1]) { X.prism(K, S, sx * 0.4, 0.04, 0.1, 0.08, 0.32, 0.18, sx * 0.42, (f, q, wt) => crystM(E_GLASS, f, wt, sd + 2, q)); } S.unlock();
        X.prism(K, S, 0, 0.02, 0.36, 0.27, h, 0.42, 0.02, (f, q, wt, inTip) => { glassM(E_GLASS, 0.4, q, wt * 4, sd, 0.12 + 0.12 * wt); const M = MM(); if (f < 0) { M.r += 0.3; M.g += 0.32; M.b += 0.32; } else if (f > 0) { const hc = hueAt(wt * 1.3 + (q - 0.5) * 0.6 + v * 0.3); M.r = lerp(M.r * 0.7, hc[0], 0.4); M.g = lerp(M.g * 0.78, hc[1], 0.4); M.b = lerp(M.b * 0.82, hc[2], 0.4); glowAdd(M, hc, 0.16); } else { M.r += 0.12; M.g += 0.16; M.b += 0.18; }
          if (Math.abs(q + 0.5) < 0.05 || Math.abs(q - 0.5) < 0.035) { M.r += 0.4; M.g += 0.4; M.b += 0.4; } if (inTip) glowAdd(M, [1, 1, 1], 0.16); }, { alpha: 0.9 }); S.unlock();
        inkB(K, S, INK[L], 0.36); softIn(S, 0, -h * 0.65, 0.8, [1, 1, 1], 0.22); } },
    /* a kelp of light: three ribbon fronds of glowing colour, twisting as they rise, a bright tip on each */
    lightkelp: { box: v => [-0.95, -3.55, 0.95, 0.42], el: 'water', hp: 2, nv: 4,
      paint(K, S, v, L) { const X = XK(), sd = 171 + v * 9, sw = KELP(v);
        contact(K, S, 0.6, 0.22, 0.45);
        for (let k = 0; k < 3; k++) { const x0 = (k - 1) * 0.24, col = HUEF[(v + k * 2) % 6], top = -(2.6 + k * 0.3), tx = x0 + sw * 1.5, Lp = [], Rp = [];
          for (let i = 0; i <= 16; i++) { const t = i / 16, cx = lerp(x0, tx, t) + Math.sin(t * Math.PI) * (sw * 0.8 + (k - 1) * 0.12), cy = top * t, w = 0.19 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.08)) * (1 - t * 0.3) + 0.025, tw = Math.cos(t * 5 + k); Lp.push([cx - w * tw, cy]); Rp.push([cx + w * tw, cy]); }
          const pts = Lp.concat(Rp.reverse());
          X.plate(K, S, pts, [0.25 * (k - 1), 1, 0.1], 0.035, (x, y, ao, e) => { const t = clamp(y / top, 0, 1), M = MM(); M.r = col[0] * (0.35 + 0.4 * t); M.g = col[1] * (0.35 + 0.4 * t); M.b = col[2] * (0.35 + 0.4 * t); M.rg = 0.2; M.cc = 0.6; glowAdd(M, col, 0.08 + 0.28 * t + 0.15 * e); if (Math.abs(x - lerp(x0, tx, t) - Math.sin(t * Math.PI) * (sw * 0.8 + (k - 1) * 0.12)) < 0.012) { M.r += 0.2; M.g += 0.2; M.b += 0.2; } }, { alpha: 0.9 }); S.unlock(); }
        X.lump(K, S, 0, -0.06, 0.32, 0.14, { amp: 0.25, fr: 3, sd, bump: 0.6, leaf: 9, flat: 0.5, mat: (dx, dy, ao, e, nz, wx, wy) => { sandM(wx * 3, wy * 3, sd, L, 0.7); MM().cc = 0.3; } }); S.unlock();
        inkB(K, S, INK[L], 0.32); for (let k = 0; k < 3; k++) softIn(S, (k - 1) * 0.24 + sw * 1.5, -(2.6 + k * 0.3) + 0.2, 0.32, HUEF[(v + k * 2) % 6], 0.35); } },
    /* a glass urchin: a sphere of clear glass on the sand, clear spines all round it, each catching a colour */
    glassurchin: { box: () => [-1.05, -1.65, 1.05, 0.42], el: 'water', hp: 3, nv: 2,
      paint(K, S, v, L) { const sd = 191 + v * 11, cy = -0.5;
        contact(K, S, 0.75, 0.25, 0.5);
        const sp = []; for (let i = 0; i < 22; i++) { const a = -Math.PI * 1.06 + (i + 0.5) / 22 * Math.PI * 1.12, Ln = 0.76 + (i % 3) * 0.12 + v * 0.05; sp.push([a, Ln, i]); }
        for (const [a, Ln, i] of sp) { const col = HUEF[(i + v) % 6]; K.tube(S, [[Math.cos(a) * 0.3, cy + Math.sin(a) * 0.26], [Math.cos(a) * Ln, cy + Math.sin(a) * Ln * 0.9]], 0.035, 0.008, (t) => glassM(col, 0.75, t, i, sd + i, 0.12 + 0.2 * t), { alpha: 0.9 }); } S.unlock();
        K.ball(S, 0, cy, 0.44, 0.44, (dx, dy) => { glassM(E_GLASS, 0.45, dx, dy, sd, 0.08); const M = MM(), r = Math.hypot(dx, dy); if (r > 0.82) { M.r += 0.14; M.g += 0.2; M.b += 0.22; } if (Math.hypot(dx + 0.35, dy + 0.4) < 0.16) { M.r += 0.5; M.g += 0.5; M.b += 0.5; } if (Math.abs(r - 0.6) < 0.04 && dx > 0.1 && dy > 0) glowAdd(M, HUEF[v % 6], 0.2); }); S.unlock();
        inkB(K, S, INK[L], 0.36); } },
    /* a bloom of the fallen colour: six petals sliding between the two impossible hues on a dark stem, a heart that will not hold still */
    huebloom: { box: () => [-1.05, -2.5, 1.05, 0.42], el: 'cosmic', hp: 2, nv: 2,
      paint(K, S, v, L) { const X = XK(), sd = 211 + v * 5, hy = -1.32;
        contact(K, S, 0.7, 0.24, 0.55);
        K.tube(S, bez([0, 0], [0.16, -0.62], [0, hy + 0.12], 10), 0.06, 0.045, (t, s2) => { const M = MM(); M.r = 0.12; M.g = 0.26; M.b = 0.26; M.rg = 0.5; M.cc = 0.3; if (Math.abs(s2) > 0.7) M.ao *= 0.85; }); S.unlock();
        for (const [lx, ly, a] of [[0.12, -0.42, 0.7], [-0.04, -0.7, -0.8]]) { const ca = Math.cos(a), sa = Math.sin(a), lf = []; for (let j = 0; j <= 10; j++) { const t = j / 10, w = Math.sin(t * Math.PI) * 0.1; lf.push([lx + ca * t * 0.42 - sa * w, ly + sa * t * 0.3 + ca * w]); } for (let j = 9; j > 0; j--) { const t = j / 10, w = Math.sin(t * Math.PI) * 0.1; lf.push([lx + ca * t * 0.42 + sa * w, ly + sa * t * 0.3 - ca * w]); }
          X.plate(K, S, lf, [ca * 0.3, 1, 0.3], 0.03, () => { const M = MM(); M.r = 0.1; M.g = 0.32; M.b = 0.3; M.rg = 0.4; M.cc = 0.4; glowAdd(M, E_UN2, 0.05); }); S.unlock(); }
        const order = [0, 1, 2, 3, 4, 5].map(i => [i, i / 6 * TAU + v + 0.3]).sort((p, q) => Math.sin(p[1]) - Math.sin(q[1]));
        for (const [i, a] of order) { const ca = Math.cos(a), sa = Math.sin(a), pts = []; for (let j = 0; j <= 12; j++) { const t = j / 12, w = Math.sin(t * Math.PI) * 0.22 * (1 - t * 0.3); pts.push([ca * t * 0.68 - sa * w * 0.55, hy + sa * t * 0.42 + ca * w * 0.4]); } for (let j = 11; j > 0; j--) { const t = j / 12, w = Math.sin(t * Math.PI) * 0.22 * (1 - t * 0.3); pts.push([ca * t * 0.68 + sa * w * 0.55, hy + sa * t * 0.42 - ca * w * 0.4]); }
          X.plate(K, S, pts, [ca * 0.4, 1, -sa * 0.35 + 0.2], 0.045, (x, y, ao, e) => { const t = Math.hypot(x, (y - hy) * 1.4) / 0.68; unseenM(t * 0.6 + i * 0.15, sd + i, 0.14 + 0.18 * t); const M = MM(); if (e > 0.6) { M.r += 0.15; M.g += 0.15; M.b += 0.15; } }); S.unlock(); }
        K.ball(S, 0, hy, 0.15, 0.14, (dx, dy) => { const M = MM(); M.r = 0.9; M.g = 0.9; M.b = 0.95; M.cc = 0.8; M.rg = 0.1; glowAdd(M, [1, 1, 1], 0.4); }); S.unlock();
        inkB(K, S, INK[L], 0.38); softIn(S, 0, hy, 0.9, E_UN, 0.32); } },
    /* a black meteor shard half sunk in the floor: a heaved lip of indigo stone round it, veins of the fallen colour glowing in its cracks */
    meteorshard: { box: () => [-1.1, -2.75, 1.1, 0.45], el: 'cosmic', hp: 5, nv: 2,
      paint(K, S, v, L) { const X = XK(), sd = 231 + v * 9, m = v ? -1 : 1, R = K.R1(233 + v);
        contact(K, S, 1.0, 0.34, 0.65);
        X.lump(K, S, 0, -0.08, 0.95, 0.3, { amp: 0.22, fr: 3, sd, bump: 0.7, leaf: 7, flat: 0.55, mat: (dx, dy, ao, e, nz, wx, wy) => deepM(wx * 2, wy * 2, sd, 0.95) }); S.unlock();
        const P = (x, y) => [x * m, y], F = [P(-0.82, -0.1), P(-0.55, -1.4), P(-0.1, -2.5), P(0.46, -1.7), P(0.8, -0.12)], Sd = [P(0.8, -0.12), P(0.46, -1.7), P(0.68, -1.52), P(0.98, -0.18)];
        X.plate(K, S, Sd, [0.85 * m, 0.35, 0.12], 0.03, (x, y) => { meteorM(x * 2, y * 1.2, sd + 3, 0.35); const M = MM(); M.r *= 0.7; M.g *= 0.7; M.b *= 0.75; }); S.unlock();
        X.plate(K, S, F, [-0.2 * m, 1, 0.12], 0.05, (x, y, ao, e) => { meteorM(x * 1.6, y * 0.9, sd, 0.6); const M = MM(); if (e > 0.6) { M.r += 0.08; M.g += 0.07; M.b += 0.12; } }); S.unlock();
        rubble(K, S, R, 4, 0.9, sd + 30, (u, vv, s2, i) => i % 2 ? meteorM(u, vv, s2, 0.3) : deepM(u, vv, s2, 1)); inkB(K, S, INK[L], 0.42); softIn(S, 0, -1.3, 1.0, E_UN, 0.2); } },
    /* a coral grown from starlight: deep violet branches tipped with little stars */
    starcoral: { box: () => [-1.3, -2.85, 1.3, 0.42], el: 'cosmic', hp: 3, nv: 2,
      paint(K, S, v, L) { const X = XK(), sd = 251 + v * 3, T = tree(51 + v * 3, 0.85, 1.05);
        contact(K, S, 0.9, 0.3, 0.55);
        X.lump(K, S, 0, -0.08, 0.42, 0.18, { amp: 0.2, fr: 3, sd, bump: 0.5, leaf: 9, flat: 0.5, mat: (dx, dy, ao, e, nz, wx, wy) => deepM(wx * 3, wy * 3, sd, 1.0) }); S.unlock();
        for (const s of T.seg) { K.tube(S, [[s[0], s[1]], [s[2], s[3]]], s[4], s[5], (t, s2) => { const M = MM(), k = 0.85 + 0.25 * nf(t * 3, s2, 4, sd + s[6]); M.r = 0.24 * k; M.g = 0.22 * k; M.b = 0.46 * k; M.rg = 0.45; M.cc = 0.35; if (s2 < -0.5) { M.r += 0.05; M.g += 0.05; M.b += 0.1; } glowAdd(M, E_UN, 0.03 * t); }); S.unlock(); }
        T.tips.forEach((p, i) => { K.ball(S, p[0], p[1], 0.07, 0.07, () => { const M = MM(); M.r = 0.95; M.g = 0.94; M.b = 1; M.cc = 0.6; glowAdd(M, E_STAR, 0.6); }); }); S.unlock();
        inkB(K, S, INK[L], 0.4); for (const p of T.tips) softIn(S, p[0], p[1], 0.28, E_STAR, 0.4); } },
    /* a black pearl the size of a boulder in its shell, the fallen colour sliding over its skin */
    voidpearl: { box: () => [-0.85, -1.55, 0.85, 0.42], el: 'cosmic', hp: 3, nv: 2,
      paint(K, S, v, L) { const X = XK(), sd = 271 + v * 7, cy = -0.76;
        contact(K, S, 0.75, 0.26, 0.6);
        X.disc(K, S, 0, -0.2, 0.68, 0.24, (dx, dy, r) => { const M = MM(); M.r = 0.34; M.g = 0.3; M.b = 0.46; M.rg = 0.3; M.cc = 0.6; const rib = md(Math.atan2(dy, dx) / TAU * 14, 1); if (rib < 0.12) M.ao *= 0.75; if (r > 0.86) { M.r *= 1.25; M.g *= 1.2; M.b *= 1.2; } }, { bv: 0.2, dome: -0.25 }); S.unlock();
        K.ball(S, 0, cy, 0.55, 0.55, (dx, dy) => { const M = MM(), r = Math.hypot(dx, dy); M.r = 0.05; M.g = 0.045; M.b = 0.09; M.rg = 0.08; M.cc = 1; const an = Math.atan2(dy, dx), b = Math.abs(r - 0.72) < 0.1 && md(an - (0.1 + v * 0.3) * Math.PI, TAU) < Math.PI * 0.6; if (b) unseenM(an / TAU + r, sd, 0.32); if (r > 0.9) glowAdd(M, E_UN2, 0.06); }); S.unlock();
        inkB(K, S, INK[L], 0.38); softIn(S, 0, cy, 0.8, E_UN, 0.14); } },
    /* a well of the fallen colour in the floor: a lip of indigo stones round a glowing hole; the colour welling up out of it is the GPU's
       (a soft column of it painted in, for when the GPU is off) */
    huecolumn: { box: () => [-0.85, -4.3, 0.85, 0.42], el: 'cosmic', hp: 3, nv: 2,
      paint(K, S, v, L) { const sd = 291 + v * 9, rx = 0.55, ry = 0.2, X = XK();
        contact(K, S, 0.8, 0.28, 0.5);
        X.disc(K, S, 0, -0.14, rx * 0.95, ry * 0.9, (dx, dy, r) => { const M = MM(); M.r = 0.08; M.g = 0.05; M.b = 0.14; M.rg = 0.3; M.cc = 0.4; const c2 = r < 0.5 ? E_UN2 : E_UN; glowAdd(M, c2, 0.45 * (1 - r * 0.7)); }, { bv: 0.1, dome: -0.3 }); S.unlock();
        const st = []; for (let i = 0; i < 11; i++) { const a = (i + 0.5) / 11 * TAU; st.push([Math.cos(a) * rx * 1.05, -0.14 + Math.sin(a) * ry * 1.15, i]); } st.sort((p, q) => p[1] - q[1]);
        const blk = ([px, py, i]) => { X.lump(K, S, px, py - 0.05, 0.13, 0.1, { amp: 0.2, fr: 3, sd: sd + i * 3, bump: 0.5, leaf: 9, mat: (dx, dy, ao, e, nz, wx, wy) => deepM(wx * 3, wy * 3, sd + i, 1.05, true) }); S.unlock(); };
        for (const b of st) if (b[1] < -0.14) blk(b); for (const b of st) if (b[1] >= -0.14) blk(b);
        inkB(K, S, INK[L], 0.36);
        const c = S.c; c.save(); try { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const u = i / 6, y = -(0.4 + u * 3.2), r = 0.5 - u * 0.22, col = i % 2 ? E_UN : E_UN2, q = col.map(x => Math.round(x * 255)).join(','), g = c.createRadialGradient(Math.sin(u * 5 + v) * 0.08, y, 0, Math.sin(u * 5 + v) * 0.08, y, r); g.addColorStop(0, `rgba(${q},${0.22 * (1 - u * 0.7)})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(-r, y - r, r * 2, r * 2); } } finally { c.restore(); } } },
  };
  /* the floors' scattered features (painted once, small, laid in the floor tiles at places hashed from the world tile: the floor's own
     texture repeats every FN tiles, these do not): a flat stone half sunk, a bit of shell, a tide pool, a shard of colour glinting; a slab of
     fused glass, a cluster of glass beads; chips of meteor glass */
  const FEAT = {
    fstone: { box: () => [-0.46, -0.32, 0.46, 0.26], nv: 4, paint(K, S, v, L) { const X = XK(), sd = 701 + v * 13; contact(K, S, 0.42, 0.14, 0.32, 0.03, 0.05);
      X.lump(K, S, 0, -0.02, 0.32 + 0.06 * (v % 2), 0.17 + 0.04 * (v >> 1), { amp: 0.22, fr: 2.4, sd, bump: 0.5, leaf: 5, flat: 0.7, mat: (dx, dy, ao, e, nz, wx, wy) => { rockM(wx * 3, wy * 3, sd, 1.62); const M = MM(); if (nz > 0.5) { M.r *= 1.06; M.g *= 1.06; M.b *= 1.07; } if (Math.abs(nf(wx * 2, wy * 2, 3, sd + 3) - 0.5) < 0.02) M.ao *= 0.6; } }); S.unlock(); K.ink(S, INK[L], 0.28); } },
    fshell: { box: () => [-0.3, -0.24, 0.3, 0.16], nv: 2, paint(K, S, v, L) { const X = XK(), sd = 721 + v * 7, n = 9, pts = [[0, 0.05]]; contact(K, S, 0.24, 0.08, 0.25, 0, 0.05);
      for (let i = 0; i <= n; i++) { const a = Math.PI * (1.1 + 0.8 * i / n); pts.push([Math.cos(a) * 0.22, 0.05 + Math.sin(a) * 0.2]); } const a0 = v ? 0.5 : -0.4;
      X.plate(K, S, pts.map(([x, y]) => [x * Math.cos(a0) - (y - 0.05) * Math.sin(a0), 0.05 + x * Math.sin(a0) + (y - 0.05) * Math.cos(a0)]), [0.1, 1, 0.5], 0.04, (x, y, ao, e) => { boneM(x * 8, y * 8, sd, 1.15); const an = Math.atan2(y - 0.05, x) - a0; if (md(an * 4.5, 1) < 0.16) MM().ao *= 0.72; }); S.unlock(); K.ink(S, INK[L], 0.3); } },
    fpool: { box: () => [-0.46, -0.24, 0.46, 0.24], nv: 2, paint(K, S, v, L) { const X = XK(), sd = 741 + v * 5, hc = HUEF[(v * 3 + 1) % 6];
      X.disc(K, S, 0, 0, 0.4, 0.2, (dx, dy, r) => { const M = MM(); if (r > 0.82) { sandM(dx * 2, dy * 2, sd, L, 0.9); M.ao *= 0.85; return; } M.r = 0.46; M.g = 0.47; M.b = 0.53; M.rg = 0.05; M.cc = 1; const sh = Math.exp(-((dx - 0.25) ** 2 + (dy - 0.2) ** 2) * 6); M.r = lerp(M.r, hc[0] * 0.7, sh * 0.35); M.g = lerp(M.g, hc[1] * 0.7, sh * 0.35); M.b = lerp(M.b, hc[2] * 0.7, sh * 0.35); }, { bv: 0.1, dome: -0.4 }); S.unlock(); } },
    fglint: { box: () => [-0.2, -0.34, 0.2, 0.1], nv: 8, paint(K, S, v, L) { const X = XK(), col = v < 6 ? HUEF[v] : v === 6 ? E_UN : E_UN2; contact(K, S, 0.14, 0.05, 0.3);
      X.prism(K, S, 0.02, 0.02, 0.05, 0.04, 0.12, 0.1, (v % 2 ? 0.5 : -0.4), (f, q, wt) => crystM(col, f, wt, 761 + v, q), { flat: 0.3 }); X.prism(K, S, -0.07, 0.04, 0.035, 0.03, 0.06, 0.06, (v % 2 ? -0.6 : 0.7), (f, q, wt) => crystM(col, f, wt, 763 + v, q), { flat: 0.3 }); S.unlock(); K.ink(S, INK[L], 0.25); softIn(S, 0, -0.12, 0.2, col, 0.3); } },
    fslab: { box: () => [-0.44, -0.28, 0.44, 0.22], nv: 4, paint(K, S, v, L) { const X = XK(), sd = 781 + v * 9, R = R1(783 + v), n = 6, pts = []; contact(K, S, 0.36, 0.12, 0.2, 0.02, 0.04);
      for (let i = 0; i < n; i++) { const a = i / n * TAU + v, rr = 0.24 + R() * 0.14; pts.push([Math.cos(a) * rr * 1.25, -0.03 + Math.sin(a) * rr * 0.62]); }
      X.plate(K, S, pts, [0.15, 0.5, 1], 0.06, (x, y, ao, e) => { glassM(E_GLASS, 0.3, x * 4, y * 4, sd, 0.08); const M = MM(); M.r += 0.34; M.g += 0.38; M.b += 0.4; if (e > 0.3) { const hc = hueAt(x * 1.5 + v * 0.25); M.r = lerp(M.r, hc[0], 0.5 * e); M.g = lerp(M.g, hc[1], 0.5 * e); M.b = lerp(M.b, hc[2], 0.5 * e); glowAdd(M, hc, 0.08 * e); } if (Math.abs(x - y * 1.4 - 0.05) < 0.02) { M.r += 0.3; M.g += 0.3; M.b += 0.3; } }, { alpha: 0.9 }); S.unlock(); K.ink(S, INK[L], 0.22); } },
    fbeads: { box: () => [-0.34, -0.26, 0.34, 0.14], nv: 3, paint(K, S, v, L) { const R = R1(801 + v * 7); for (let i = 0; i < 5; i++) { const x = (R() - 0.5) * 0.44, y = -0.02 - R() * 0.12, r = 0.04 + R() * 0.035, col = HUEF[(v * 2 + i) % 6]; contact(K, S, r * 1.3, r * 0.5, 0.25, x, y + r * 0.6); K.ball(S, x, y, r, r, (dx, dy) => { glassM(col, 0.85, dx, dy, 803 + i, 0.18); const M = MM(); M.r += 0.15; M.g += 0.15; M.b += 0.15; if (Math.hypot(dx + 0.35, dy + 0.4) < 0.25) { M.r += 0.45; M.g += 0.45; M.b += 0.45; } }); } S.unlock(); K.ink(S, INK[L], 0.25); } },
    fchip: { box: () => [-0.38, -0.3, 0.38, 0.16], nv: 3, paint(K, S, v, L) { const X = XK(), R = R1(821 + v * 5); for (let i = 0; i < 4; i++) { const x = (R() - 0.5) * 0.5, y = -0.02 - R() * 0.1, w = 0.06 + R() * 0.06, h = 0.1 + R() * 0.12; contact(K, S, w * 1.4, w * 0.5, 0.3, x, y + 0.02);
      X.plate(K, S, [[x - w, y], [x - w * 0.4, y - h], [x + w * 0.6, y - h * 0.7], [x + w, y]], [-0.2, 1, 0.3], 0.02, (px, py) => meteorM(px * 6, py * 6, 823 + i, 0.5)); } S.unlock(); K.ink(S, INK[L], 0.3); } } };
  for (const k in FEAT) DEF[k] = Object.assign({ el: 'earth', hp: 1 }, FEAT[k]);
  const FEATS = { greyshore: [['fstone', 0.07], ['fshell', 0.05], ['fpool', 0.025], ['fglint', 0.025]], prismreef: [['fslab', 0.09], ['fbeads', 0.06], ['fglint', 0.03]], huedeep: [['fchip', 0.06], ['fglint', 0.025]] };
  function features(c, X, Y, T, x, y, bio, L) { const r = hh(x, y, 851); let acc = 0; for (const [k, p] of FEATS[bio] || []) { acc += p; if (r >= acc) continue; const D = DEF[k], nv = D.nv || 2, v = k === 'fglint' ? (bio === 'huedeep' ? 6 + Math.floor(hh(x, y, 853) * 2) : Math.floor(hh(x, y, 853) * 6)) : Math.floor(hh(x, y, 853) * nv);
      const b = D.box(v), fx = 0.12 - b[0] + (0.76 + b[0] - b[2]) * hh(x, y, 855), fy = 0.12 - b[1] + (0.76 + b[1] - b[3]) * hh(x, y, 857), P = Math.max(8, Math.min(CAP, Math.round(T * kOf(c)))), s = sprite(k, v, BASE && P <= BASE * 1.1 && P >= BASE * 0.5 ? BASE : P, true, L); if (!s) return;
      const q = T / s.P; c.save(); c.translate(X + fx * T, Y + fy * T); if (hh(x, y, 859) < 0.5) c.scale(-1, 1); c.drawImage(s.cv, -s.ax * q, -s.ay * q, s.cv.width * q, s.cv.height * q); c.restore(); STATS.feats = (STATS.feats || 0) + 1; return; } }
  const KINDS = ['bleachcoral', 'driftwood', 'greyrock', 'prismshard', 'greylighthouse', 'glasscoral', 'crystalarch', 'prismspire', 'lightkelp', 'glassurchin', 'huebloom', 'meteorshard', 'starcoral', 'voidpearl', 'huecolumn'];
  const NV = k => DEF[k].nv || 2;
  const vOf = (k, v) => { const n = NV(k), vv = (v | 0); return n >= 4 ? { pv: md(vv, 4), flip: false } : { pv: md(vv, 4) % 2, flip: md(vv, 4) >= 2 }; };

  /* ======================= the cache and the drawing ======================= */
  const CACHE = new Map(); let BASE = 0, budT = 0, budMs = 0; const CAP = 80, TCAP = 96;
  function paint(name, v, P, L) { const B = BP(); if (!B) return null; const K = B.kit, D = DEF[name]; if (!D) return null; const b = D.box(v), t0 = now(); let S = null;
    try { KK = K; S = K.surface(b[0], b[1], b[2], b[3], P); lit(K, L, () => { D.paint(K, S, v, L); S.unlock(); }); if (!D.flat) punch(S, name.charAt(0) === 'f' && name !== 'font' ? 0.08 : 0.16); } catch (e) { if (typeof console !== 'undefined') console.warn('COL_PROPS', name, e); if (S) S.cv.width = S.cv.height = 1; return null; }
    const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1;
    const ms = now() - t0; STATS.painted++; STATS.paintMs += ms; budMs += ms; return { cv, ax: S.ax, ay: S.ay, P }; }
  function sprite(name, v, P, force, L) { if (!DEF[name] || !BP()) return null; L = L || 'gry'; P = Math.max(8, Math.min(CAP, Math.round(P || BASE || 48))); const key = name + '|' + v + '|' + L + '|' + P; let s = CACHE.get(key); if (s) return s;
    const t = now(); if (t - budT > 30) { budT = t; budMs = 0; } if (!force && budMs > 12) return null;
    s = paint(name, v, P, L); if (s) { if (CACHE.size > 180) release(true); CACHE.set(key, s); } return s; }
  const qP = P => Math.max(8, Math.round(Math.exp(Math.round(Math.log(P) * 10) / 10)));
  function pic(c, name, v, T, L, sc) { let P = Math.min(CAP, qP(T * (sc || 1) * kOf(c) * DRAWK.world)); if (BASE && P <= BASE * 1.1 && P >= BASE * 0.5) P = BASE;
    let s = sprite(name, v, P, false, L); if (!s) { const pre = name + '|' + v + '|' + L + '|'; for (const [k, s2] of CACHE) if (k.startsWith(pre)) { s = s2; break; } } if (!s) STATS.misses++; return s; }
  const put = (c, s, Xs, Ys, T, sx, sy, rot) => { const f = T / s.P; c.save(); c.translate(Xs, Ys); if (rot) c.rotate(rot); if ((sx || 1) !== 1 || (sy || 1) !== 1) c.scale(sx || 1, sy || 1); c.drawImage(s.cv, -s.ax * f, -s.ay * f, s.cv.width * f, s.cv.height * f); c.restore(); STATS.draws++; };
  // a piece of a trial or a prop at a screen spot (its feet), T the tile in px: false when it could not be drawn (the caller draws its old 2D)
  function piece(c, name, v, Xs, Ys, T, o) { if (off() || !DEF[name]) return false; o = o || {}; const L = o.L || (LIVE && LIVE.L) || 'gry', s = pic(c, name, v, T * (o.s || 1), L) || sprite(name, v, BASE || qP(T * (o.s || 1) * kOf(c)), true, L); if (!s) return false;
    c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha; put(c, s, Xs, Ys, T * (o.s || 1), (o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1, o.rot); c.restore(); STATS.pieces++; return true; }
  // a prop of this rift by its world variant (the arenas' rings of props): the painted variant, mirrored as the lands do
  function propPiece(c, kind, v, Xs, Ys, T, L) { if (!DEF[kind]) return false; const q = vOf(kind, v); return piece(c, kind, q.pv, Xs, Ys, T, { L, flip: q.flip }); }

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
  const FN = 6, WN = 6;
  const cellPt = (ci, cj, n, sd) => [ci + 0.2 + 0.6 * hh(md(ci, n), md(cj, n), sd), cj + 0.2 + 0.6 * hh(md(ci, n), md(cj, n), sd + 1)];
  /* ---- the floors (x, y in tiles inside the FN-square; mode 0 the height, 1 the material) ---- */
  // the Grey Shore: grey glass sand rippled by the still tide; pebbles, a flat stone half sunk here and there, bits of bleached shell, a
  // tide pool's wet sheen, a grain glinting with a lost colour
  function gryFloor(x, y, mode) { const ph = (x + 2 * y) * 5 / FN + wn(x, y, 0.5, 201) * 1.6, rip = Math.sin(ph * TAU), wet = ss(0.6, 0.74, wn(x, y, 0.5, 203));
    // a flat stone (cells of 2 x 2, about one in three)
    const ci = Math.floor(x / 2), cj = Math.floor(y / 2), sid = hh(md(ci, 3), md(cj, 3), 205); let stone = 0, sx = 0, sy = 0;
    if (sid < 0.0) { const cx = ci * 2 + 1 + (hh(md(ci, 3), md(cj, 3), 207) - 0.5) * 0.5, cy = cj * 2 + 1 + (hh(md(ci, 3), md(cj, 3), 209) - 0.5) * 0.5, rx = 0.45 + 0.7 * sid, ry = 0.3 + 0.2 * hh(md(ci, 3), md(cj, 3), 211); sx = x - cx; sy = y - cy; const an = Math.atan2(sy / ry, sx / rx), d = Math.hypot(sx / rx, sy / ry) * (1 + 0.14 * Math.sin(an * 5 + sid * 30) + 0.06 * Math.sin(an * 9)); stone = ss(1.02, 0.84, d); }
    // pebbles and shells (one-tile cells)
    const pi = Math.floor(x), pj = Math.floor(y), pr = hh(md(pi, FN), md(pj, FN), 213), [qx, qy] = cellPt(pi, pj, FN, 215), pd = Math.hypot(x - qx, (y - qy) * 1.3), prr = 0.09 + 0.08 * hh(md(pi, FN), md(pj, FN), 217), peb = pr < 0.24 ? ss(prr * 0.75, prr * 0.3, pd) : 0, shell = 0, pring = pr < 0.24 ? ss(prr * 1.15, prr * 0.75, pd) * (1 - peb) : 0;
    const h = 0.006 * rip * (1 - stone) * (1 - wet * 0.7) + 0.03 * stone + 0.02 * peb + 0.008 * shell - 0.004 * wet + 0.002 * wn(x, y, 20, 219); if (!mode) return h; const M = GK.M;
    if (stone > 0.4) { rockM(x * 1.5, y * 1.5, 221, 1.6 + 0.15 * sid); M.r *= 0.97; M.b *= 1.04; M.ao *= 0.8 + 0.2 * stone; return h; }
    if (peb > 0.3) { rockM(x * 4, y * 4, 223, [1.75, 0.8, 1.35][Math.floor(pr * 10) % 3]); if (pr < 0.06) { const hc = HUEF[md(pi + pj, 6)]; M.r = lerp(M.r, hc[0], 0.45); M.g = lerp(M.g, hc[1], 0.45); M.b = lerp(M.b, hc[2], 0.45); glowAdd(M, hc, 0.05); } M.cc = 0.25; return h; }
    if (shell > 0.3) { boneM(x * 6, y * 6, 225, 1.12); const a = Math.atan2(y - qy, x - qx); if (md(a * 3, 1) < 0.18) M.ao *= 0.78; return h; }
    sandM(x, y, 227, 'gry', 1.0 - 0.05 * rip); if (stone > 0.05) M.ao *= 0.7 + 0.3 * (1 - stone); if (pring > 0) M.ao *= 1 - 0.3 * pring;
    if (wet > 0.05) { M.r = lerp(M.r, 0.5, wet * 0.6); M.g = lerp(M.g, 0.5, wet * 0.6); M.b = lerp(M.b, 0.56, wet * 0.6); M.cc = Math.max(M.cc, 0.55 * wet); M.rg = lerp(M.rg, 0.15, wet); if (wn(x, y, 1, 229) > 0.7) { const hc = HUEF[Math.floor(wn(x, y, 0.5, 231) * 5.99)]; glowAdd(M, hc, 0.03 * wet); } }
    if (rip > 0.75) { M.r *= 1.04; M.g *= 1.04; M.b *= 1.05; } return h; }
  // the Prism Reefs: pale glass sand; slabs of fused glass in it (bevelled, a colour caught in their edges); beads of coloured glass; fine
  // ripples whose crests sparkle
  function refFloor(x, y, mode) { const ph = (2 * x + y) * 7 / FN + wn(x, y, 0.5, 301) * 1.4, rip = Math.sin(ph * TAU);
    // (a slab of fused glass: an irregular shard, turned in its cell, one corner cut)
    const ci = Math.floor(x / 2), cj = Math.floor(y / 2), id = hh(md(ci, 3), md(cj, 3), 303), h2 = hh(md(ci, 3), md(cj, 3), 304), th = id * 17 + h2 * 3, a2 = 0.42 + 0.22 * h2, b2 = 0.28 + 0.16 * hh(md(ci, 3), md(cj, 3), 306);
    const lx0 = x - (ci * 2 + 1 + (h2 - 0.5) * 0.2), ly0 = y - (cj * 2 + 1 + (id - 0.5) * 0.2), px = lx0 * Math.cos(th) + ly0 * Math.sin(th), py = -lx0 * Math.sin(th) + ly0 * Math.cos(th), sd0 = Math.max(Math.abs(px) / a2, Math.abs(py) / b2, (px + py) / (a2 + b2) * 1.35) + 0.04 * wn(x, y, 4, 308);
    const fx = px / a2, fy = py / b2, dj = (1 - sd0) * Math.min(a2, b2), slab = id < 0.0 ? ss(-0.02, 0.05, dj) : 0, bev = id < 0.0 ? ss(0.0, 0.1, dj) : 0;   // (the slabs moved out of the repeating texture: scattered features now)
    const pi = Math.floor(x), pj = Math.floor(y), pr = hh(md(pi, FN), md(pj, FN), 305), [qx, qy] = cellPt(pi, pj, FN, 307), pd = Math.hypot(x - qx, (y - qy) * 1.25), prr = 0.05 + 0.05 * hh(md(pi, FN), md(pj, FN), 309), bead = pr < 0.12 && slab < 0.1 ? ss(prr, prr * 0.35, pd) : 0;
    const h = 0.0025 * rip * (1 - slab) + 0.016 * bev + 0.01 * bead + 0.002 * wn(x, y, 22, 311); if (!mode) return h; const M = GK.M;
    if (slab > 0.4) { const hc = hueAt(id * 3 + (fx + fy) * 0.08); glassM(E_GLASS, 0.35, x, y, 313, 0.05); M.r += 0.32; M.g += 0.36; M.b += 0.38; if (bev < 0.9) { const k = 1 - bev; M.r = lerp(M.r, hc[0], 0.45 * k); M.g = lerp(M.g, hc[1], 0.45 * k); M.b = lerp(M.b, hc[2], 0.45 * k); glowAdd(M, hc, 0.08 * k); }
      if (Math.abs(fx - fy - 0.3) < 0.07 && dj > 0.07) { M.r += 0.15; M.g += 0.15; M.b += 0.15; } return h; }
    if (bead > 0.3) { const hc = HUEF[Math.floor(pr * 17.6) % 6]; glassM(hc, 0.85, x * 4, y * 4, 315, 0.12); M.r += 0.12; M.g += 0.12; M.b += 0.12; return h; }
    sandM(x, y, 317, 'ref', 1.04 - 0.025 * rip); if (slab > 0.02) M.ao *= 0.8 + 0.2 * (1 - slab); if (rip > 0.8 && wn(x, y, 8, 319) > 0.62) { M.cc = 0.9; M.rg = 0.08; M.r += 0.05; M.g += 0.06; M.b += 0.06; } return h; }
  // the Deep of the Fallen Colour: indigo sand in long low dunes, starlit specks, veins of the fallen colour in it, chips of meteor glass, cracks
  function depFloor(x, y, mode) { const ph = (x - y * 2) * 3 / FN + wn(x, y, 0.4, 401) * 1.2, dune = Math.sin(ph * TAU) * 0.5 + 0.5;
    const ve = Math.abs(wn(x, y, 0.75, 403) + 0.25 * wn(x, y, 2.5, 405) - 0.62), vein = ss(0.014, 0.004, ve) * ss(0.5, 0.64, wn(x, y, 0.5, 407)), crack = ss(0.012, 0.003, Math.abs(wn(x, y, 1.2, 409) - 0.5)) * ss(0.6, 0.72, wn(x, y, 0.5, 411));
    const pi = Math.floor(x), pj = Math.floor(y), pr = hh(md(pi, FN), md(pj, FN), 413), [qx, qy] = cellPt(pi, pj, FN, 415), pd = Math.hypot(x - qx, (y - qy) * 1.3), chip = pr < 0.06 ? ss(0.08, 0.03, pd) : 0;
    const h = 0.012 * dune - 0.006 * crack - 0.003 * vein + 0.01 * chip + 0.002 * wn(x, y, 24, 417); if (!mode) return h; const M = GK.M;
    if (chip > 0.3) { meteorM(x * 4, y * 4, 419, 0.25); return h; }
    sandM(x, y, 421, 'dep', 0.92 + 0.16 * dune); if (crack > 0.2) M.ao *= 1 - crack * 0.6;
    if (vein > 0.05) { const c2 = wn(x, y, 0.3, 423) > 0.5 ? E_UN : E_UN2; M.r = lerp(M.r, c2[0] * 0.42, vein * 0.7); M.g = lerp(M.g, c2[1] * 0.42, vein * 0.7); M.b = lerp(M.b, c2[2] * 0.42, vein * 0.7); glowAdd(M, c2, 0.09 * vein); } return h; }
  /* ---- the walls' faces (x across, y down 0..0.55; mode as above) ---- */
  function bank(L) { return (x, y, mode) => { const M = GK.M, top = y < 0.04;
    if (L === 'ref') { const col = Math.floor(x * 2), fx = x * 2 - col, cid = hh(md(col, WN * 2), 1, 501), bev = Math.min(fx, 1 - fx), seam = bev < 0.05, h = top ? 0.03 : seam ? 0 : 0.018 * ss(0, 0.3, bev) + 0.006 * cid; if (!mode) return h;
      glassM(E_GLASS, 0.4 + 0.2 * cid, x * 2, y * 4, 503, 0.06); M.r += 0.22; M.g += 0.26; M.b += 0.28; if (seam) { const hc = HUEF[md(col, 6)]; M.r = hc[0] * 0.7; M.g = hc[1] * 0.7; M.b = hc[2] * 0.7; glowAdd(M, hc, 0.14); } if (bev > 0.3 && Math.abs(fx - 0.3) < 0.03) { M.r += 0.2; M.g += 0.2; M.b += 0.2; }
      M.ao *= (0.6 + 0.4 * ss(0.0, 0.18, y)) * (0.75 + 0.25 * ss(0.55, 0.3, y)); return h; }
    const rows = 4, r = Math.floor(y / 0.55 * rows + wn(x, y, 1.5, 505) * 0.5), fyr = y / 0.55 * rows + wn(x, y, 1.5, 505) * 0.5 - r, course = Math.min(fyr, 1 - fyr) < 0.08, h = top ? 0.03 : course ? 0.002 : 0.016 + 0.006 * wn(x, y, 8, 507); if (!mode) return h;
    if (L === 'dep') { deepM(x * 1.4, y * 3, 509, 1.0 + 0.12 * md(r, 2), true); } else { rockM(x * 1.4, y * 3, 509, 1.4 + 0.12 * md(r, 2)); if (md(r, 3) === 1) { boneM(x * 3, y * 6, 511, 1.0); } }
    if (course) M.ao *= L === 'dep' ? 0.62 : 0.8; M.ao *= (0.55 + 0.45 * ss(0.0, 0.18, y)) * (0.75 + 0.25 * ss(0.55, 0.3, y)); return h; }; }
  // the wall tops: grey stone with drifts of sand; glass; indigo stone
  function roof(L) { return (x, y, mode) => { const crust = ss(0.6, 0.72, wn(x, y, 1, 521)), h = 0.012 * wn(x, y, 3, 523) + 0.006 * crust; if (!mode) return h; const M = GK.M;
    if (L === 'ref') { glassM(E_GLASS, 0.45, x, y, 525, 0.05); M.r += 0.25; M.g += 0.3; M.b += 0.32; if (crust > 0.2) sandM(x * 2, y * 2, 527, 'ref', 1.0); return h; }
    if (L === 'dep') deepM(x, y, 529, 1.0, true); else rockM(x, y, 529, 1.05); if (crust > 0.2) sandM(x * 2, y * 2, 531, L, 0.95); return h; }; }
  // the island's edge over the sea: a lip of the land's floor, two bands of colour along it (the 2D's rim), strata, the waterline
  function cliff(L) { return (x, y, mode) => { const M = GK.M, lip = y < 0.08, tear = 0.66 + 0.2 * wn(x, 0.5, 2, 541) + 0.1 * wn(x, 0.5, 7, 543), lay = md(y * 5 + wn(x, y, 2, 545) * 1.1, 1), tx = Math.floor(x), b1 = Math.abs(y - 0.13) < 0.028, b2 = Math.abs(y - 0.2) < 0.02;
    const h = lip ? 0.035 : b1 || b2 ? 0.03 : 0.014 * ss(0.3, 0.1, Math.abs(lay - 0.5)) + 0.02 * ss(0.62, 0.8, wn(x, y, 4, 547)); if (!mode) return h;
    if (lip) { if (L === 'ref') { glassM(E_GLASS, 0.4, x * 2, y, 549, 0.06); M.r += 0.3; M.g += 0.34; M.b += 0.36; } else sandM(x * 2, y * 2, 549, L, 1.05); return h; }
    if (b1 || b2) { const hc = HUEF[md(tx + (b2 ? 3 : 0), 6)]; glassM(hc, 0.9, x * 3, y * 3, 551, L === 'dep' ? 0.3 : 0.18); M.r += 0.12; M.g += 0.12; M.b += 0.12; return h; }
    FA = ss(tear + 0.08, tear - 0.06, y);
    if (L === 'ref') { glassM(E_GLASS, 0.5, x * 2, y * 3, 553, 0.08); M.r += 0.1; M.g += 0.16; M.b += 0.18; if (Math.abs(lay - 0.5) < 0.06) M.ao *= 0.7; glowAdd(M, [0.6, 0.95, 1.0], 0.18 * ss(tear - 0.3, tear, y)); return h; }
    if (L === 'dep') deepM(x * 1.4, y * 2.5, 553, 0.9, true); else rockM(x * 1.4, y * 2.5, 553, 1.3);
    M.ao *= (L === 'dep' ? 0.78 + 0.22 * ss(0.3, 0.6, Math.abs(lay - 0.5)) : 0.9 + 0.1 * ss(0.3, 0.6, Math.abs(lay - 0.5))) * (1 - 0.35 * ss(0.25, 1.0, y));
    if (y > tear - 0.22) { const w = ss(tear - 0.22, tear - 0.05, y); if (L === 'dep') glowAdd(M, md(tx, 2) ? E_UN : E_UN2, 0.12 * w); else { M.r = lerp(M.r, 0.3, w * 0.5); M.g = lerp(M.g, 0.3, w * 0.5); M.b = lerp(M.b, 0.34, w * 0.5); M.cc = 0.6 * w; M.rg = 0.2; if (y > tear - 0.07) { M.r += 0.4 * w; M.g += 0.4 * w; M.b += 0.42 * w; } } } return h; }; }
  // the bridges: a pane of glass on two rails, a rainbow along its edges (one colour a tile, as the 2D's), a glint across each pane
  function bridge(L) { return (x, y, mode) => { const M = GK.M, fx = md(x, 1), tx = Math.floor(x), rail = y < 0.1 || y > 0.9, b1 = Math.abs(y - 0.15) < 0.035, b2 = Math.abs(y - 0.84) < 0.03, joint = ss(0.025, 0.01, Math.min(fx, 1 - fx));
    const h = rail ? 0.012 : 0.026 - 0.01 * joint + 0.003 * wn(x, y, 9, 561); if (!mode) return h;
    if (rail) { if (L === 'dep') deepM(x * 3, y * 3, 563, 0.9); else rockM(x * 3, y * 3, 563, 0.75); return h; }
    if (b1 || b2) { const hc = HUEF[md(tx + (b2 ? 3 : 0), 6)]; glassM(hc, 0.9, x * 3, y * 3, 565, 0.2); M.r += 0.1; M.g += 0.1; M.b += 0.1; return h; }
    const base = L === 'dep' ? [0.29, 0.29, 0.48] : L === 'ref' ? hexF(GLASS) : [0.85, 0.89, 0.92]; glassM(base, 0.6, x * 2, y * 2, 567, 0.05); M.r += L === 'dep' ? 0.04 : 0.26; M.g += L === 'dep' ? 0.04 : 0.28; M.b += L === 'dep' ? 0.08 : 0.3;
    if (joint > 0.4) M.ao *= 0.6; if (Math.abs((fx - 0.2) - (y - 0.3) * 0.6) < 0.025 && y > 0.25 && y < 0.75) { M.r += 0.3; M.g += 0.3; M.b += 0.3; } return h; }; }
  // its underside over the water: the glass's thickness, then a soft shadow fading away
  function under(L) { return (x, y, mode) => { const M = GK.M; if (y > 0.34) { FA = 0; return 0; } const h = 0.01 * wn(x, y, 6, 571); if (!mode) return h; FA = ss(0.34, 0.18, y); glassM(L === 'dep' ? [0.3, 0.3, 0.5] : E_GLASS, 0.6, x * 2, y * 3, 573, 0.05); M.ao *= 0.8 - 0.4 * ss(0.05, 0.3, y); return h; }; }
  const TDEF = {};
  for (const L of ['gry', 'ref', 'dep']) {
    TDEF['floor:' + L] = { w: FN, h: FN, L, fn: () => (L === 'gry' ? gryFloor : L === 'ref' ? refFloor : depFloor), o: { wrap: true, wrapY: true, bump: 2.2 } };
    TDEF['bank:' + L] = { w: WN, h: 0.55, L, fn: () => bank(L), o: { wrap: true, face: true, bump: 2.2 } };
    TDEF['roof:' + L] = { w: WN, h: WN, L, fn: () => roof(L), o: { wrap: true, wrapY: true, bump: 1.4 } };
    TDEF['cliff:' + L] = { w: WN, h: 1.25, L, fn: () => cliff(L), o: { wrap: true, face: true, bump: 2.0 } };
    TDEF['bridge:' + L] = { w: WN, h: 1, L, fn: () => bridge(L), o: { wrap: true, bump: 1.6 } };
    TDEF['bunder:' + L] = { w: WN, h: 0.4, L, fn: () => under(L), o: { wrap: true, face: true } };
    // (the arenas' floor grain: the land's sand without its stones, laid over a fight's own floor, 20zo4)
    TDEF['grain:' + L] = { w: FN, h: FN, L, fn: () => (x, y, mode) => { const rip = Math.sin(((x + 2 * y) * 5 / FN + wn(x, y, 0.5, 601) * 1.6) * TAU); if (!mode) return 0.004 * rip + 0.002 * wn(x, y, 14, 603); sandM(x, y, 605, L, 1.0); return 0; }, o: { wrap: true, wrapY: true, bump: 2 } }; }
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
    const t0 = now(), K = B.kit; let cv = null; try { GK = K; KK = K; DOM = D.w; litT(K, D.L, () => { const F = fieldBegin(K, D.w, D.h, P, D.fn(), D.o); F.heights(0, F.Hh); F.shade(0, F.Hh); cv = F.finish(); }); } catch (e) { if (typeof console !== 'undefined') console.warn('COL_PROPS tex', name, e); cv = null; } GK = null;
    if (!cv || !texOK(name, cv)) return null; t = { cv, P }; TEX.set(key, t); STATS.tex++; STATS.texMs += now() - t0; return t; }
  const EMPTY = {};
  const texOK = (name, cv) => { if (!/^(floor|roof|bank)/.test(name)) return true; try { const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data; if (d[3] > 0) return true; } catch (e) { return true; } STATS.empty++; EMPTY[name] = (EMPTY[name] || 0) + 1; return EMPTY[name] > 2; };

  /* ======================= the lands: each biome's own floor, walls, wall tops, cliffs, bridges ======================= */
  // world-space washes (continuous across tiles): soft pools of the land's light laid over the floor (a pale bloom and a grey shadow on
  // the shore; pools of colour thrown by the prisms on the reefs; the fallen colour's two hues and the deep's dark)
  const WASH = { greyshore: [['236,236,244', 0.07, 0.28], ['70,70,86', 0.07, 0.46]], prismreef: [['150,230,255', 0.08, 0.22], ['230,170,255', 0.06, 0.36], ['255,236,190', 0.05, 0.48], ['40,110,140', 0.05, 0.56]], huedeep: [['224,76,255', 0.06, 0.2], ['76,255,216', 0.05, 0.34], ['4,4,18', 0.16, 0.6]] };
  const EDGE = { greyshore: ['40,40,54', 0.36], prismreef: ['30,90,110', 0.32], huedeep: ['4,4,16', 0.6] };
  function washes(c, X, Y, T, x, y, list) { const G = 3.4;
    for (let gy = Math.floor((y - 3) / G); gy <= Math.floor((y + 4) / G); gy++) for (let gx = Math.floor((x - 3) / G); gx <= Math.floor((x + 4) / G); gx++) { const kind = hh(gx, gy, 141); let col = null, a = 0;
      for (const [cc, aa, upto] of list) if (kind < upto) { col = cc; a = aa * (0.7 + 0.6 * hh(gx, gy, 143)); break; } if (!col) continue;
      const cx = (gx + hh(gx, gy, 153)) * G, cy = (gy + hh(gx, gy, 159)) * G, rr = 1 + hh(gx, gy, 161) * 1.9; if (cx + rr < x || cx - rr > x + 1 || cy + rr * 0.8 < y || cy - rr * 0.8 > y + 1) continue;
      const px = X + (cx - x) * T, py = Y + (cy - y) * T; c.save(); c.translate(px, py); c.scale(1, 0.75); const g = c.createRadialGradient(0, 0, 0, 0, 0, rr * T); g.addColorStop(0, `rgba(${col},${a.toFixed(3)})`); g.addColorStop(0.6, `rgba(${col},${(a * 0.5).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rr * T, 0, TAU); c.fill(); c.restore(); } }
  function landFloor(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, h, h2, x, y, lw, gN, gS, gW, gE, isWall) { const t = tex('floor:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.save(); try { c.beginPath(); c.rect(X, Y, T, T); c.clip();   // (try/finally: the clip always given back)
    c.drawImage(t.cv, md(x, FN) * P, md(y, FN) * P, P, P, X, Y, T + 0.02, T + 0.02); STATS.land++;
    features(c, X, Y, T, x, y, bio, L);
    washes(c, X, Y, T, x, y, WASH[bio]);
    const ec = EDGE[bio][0], ea = EDGE[bio][1];
    if (typeof isWall === 'function' && isWall(x, y - 1)) { const g = c.createLinearGradient(0, Y, 0, Y + T * 0.6); g.addColorStop(0, `rgba(${ec},${ea})`); g.addColorStop(0.5, `rgba(${ec},${ea * 0.3})`); g.addColorStop(1, `rgba(${ec},0)`); c.fillStyle = g; c.fillRect(X, Y, T, T * 0.6); }
    const side = (x0, y0, x1, y1, w, hh2) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(${ec},${ea})`); g.addColorStop(0.5, `rgba(${ec},${ea * 0.26})`); g.addColorStop(1, `rgba(${ec},0)`); c.fillStyle = g; c.fillRect(Math.min(x0, x1), Math.min(y0, y1), w, hh2); };
    if (gN) side(X, Y, X, Y + T * 0.5, T, T * 0.5); if (gS) side(X, Y + T, X, Y + T * 0.55, T, T * 0.45); if (gW) side(X, Y, X + T * 0.45, Y, T * 0.45, T); if (gE) side(X + T, Y, X + T * 0.55, Y, T * 0.45, T);
    // (the 2D's motif kept: two bands of colour along every side that drops into the sea, here soft glass light)
    //  (one soft band of a colour fading inward, a colour a tile along the rim: the island's edge catching the lost colours, never a hard line)
    const bw = T * 0.16, a0 = bio === 'huedeep' ? 0.32 : bio === 'prismreef' ? 0.3 : 0.2, band = (x0, y0, x1, y1, rx, ry, rw, rh, col) => { const g = c.createLinearGradient(x0, y0, x1, y1), q = hexRGB(col); g.addColorStop(0, `rgba(${q},${a0})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(rx, ry, rw, rh); }, hq = i => HUE[md(i, 6)];
    if (gN) band(0, Y, 0, Y + bw, X, Y, T, bw, hq(x)); if (gW) band(X, 0, X + bw, 0, X, Y, bw, T, hq(y)); if (gE) band(X + T, 0, X + T - bw, 0, X + T - bw, Y, bw, T, hq(y + 3));
    } finally { c.restore(); } }; }
  const hexRGB = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`; };
  function landWall(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, H, h, x) { const t = tex('bank:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, WN) * P, 0, P, t.cv.height, X, Y, T + 0.5, H);
    const g = c.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, `rgba(${EDGE[bio][0]},.4)`); g.addColorStop(0.25, `rgba(${EDGE[bio][0]},0)`); g.addColorStop(1, `rgba(${EDGE[bio][0]},.26)`); c.fillStyle = g; c.fillRect(X, Y, T + 0.5, H); }; }
  function landRoof(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, x, y, isWall) { const t = tex('roof:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, WN) * P, md(y, WN) * P, P, P, X, Y, T + 0.5, T + 0.5);
    if (!isWall(x, y + 1)) { c.fillStyle = L === 'ref' ? 'rgba(240,255,255,.55)' : L === 'dep' ? 'rgba(120,120,190,.45)' : 'rgba(236,236,242,.5)'; c.fillRect(X, Y + T * 0.9, T + 0.5, Math.max(1, T * 0.06)); }
    if (!isWall(x - 1, y)) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(X, Y, Math.max(1, T * 0.05), T); } if (!isWall(x + 1, y)) { c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(X + T * 0.94, Y, T * 0.06, T); } }; }
  function landCliff(bio) { const L = BIO_L[bio]; return function (c, x, y, X, Y, T, lw, B, isGap) { const t = tex('cliff:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    const rr = B && B.out ? T * 0.38 : 0, l = isGap && isGap(x - 1, y) ? rr : 0, r = isGap && isGap(x + 1, y) ? rr : 0, sx = md(x, WN) * P, k = P / T;
    c.save(); try { if (l || r) { c.beginPath(); c.moveTo(X + l, Y - 1); c.lineTo(X + T - r, Y - 1); c.lineTo(X + T - r * 0.6, Y + T * 1.3); c.lineTo(X + l * 0.6, Y + T * 1.3); c.closePath(); c.clip(); }
    c.drawImage(t.cv, sx, 0, P, t.cv.height, X, Y - T * 0.02, T, t.cv.height / k); } finally { c.restore(); } }; }
  function landBridge(bio) { const L = BIO_L[bio]; return function (c, x, y, X, Y, T, isGap, tt) { const t = tex('bridge:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    const gNS = isGap(x, y - 1) || isGap(x, y + 1), gWE = isGap(x - 1, y) || isGap(x + 1, y), TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : -1;
    const run = (dx, dy) => { let n = 0; for (const s of [-1, 1]) for (let k = 1; k <= 6 && tt(x + dx * k * s, y + dy * k * s) === TB; k++) n++; return n; };
    const horiz = gNS && !gWE ? true : gWE && !gNS ? false : run(1, 0) >= run(0, 1);
    c.save(); try { c.translate(X, Y); if (!horiz) c.transform(0, 1, 1, 0, 0, 0); c.drawImage(t.cv, md(horiz ? x : y, WN) * P, 0, P, P, 0, 0, T + 0.02, T + 0.02); } finally { c.restore(); } }; }
  function landBridgeEdge(bio) { const L = BIO_L[bio]; return function (c, x, y, X, Y, T) { const t = tex('bunder:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, WN) * P, 0, P, t.cv.height, X, Y - T * 0.02, T + 0.02, t.cv.height * T / P); }; }

  /* ======================= the props in their lands: installed ======================= */
  const OLD = {};
  const FLOORC = { greyshore: ['#C9C8CC', '#C2C1C6', '#CFCED2'], prismreef: ['#E4F4F6', '#DCEEF2', '#EAF8FA'], huedeep: ['#2E2E58', '#2A2A52', '#33335E'] };
  function install() { if (typeof DunWorld === 'undefined' || !DunWorld.PROPS) return; const PR = DunWorld.PROPS, EXT = (HAS_W && (window.PROP_EXT = window.PROP_EXT || {})) || {};
    for (const k of KINDS) { if (PR[k] && PR[k].__colp) continue; const old = OLD[k] = PR[k] || function () {};
      const f = function (c, P, v, B) { const L = LOF(B); if (!L || off()) return old.apply(this, arguments); const q = vOf(k, v), s = sprite(k, q.pv, Math.max(8, Math.min(CAP, Math.round(P))), true, L); if (!s) return old.apply(this, arguments);
        const r = P / s.P; c.save(); if (q.flip) c.scale(-1, 1); c.drawImage(s.cv, -s.ax * r, -s.ay * r, s.cv.width * r, s.cv.height * r); c.restore(); };
      f.__colp = 1; PR[k] = f;
      let b = [0, 0, 0, 0]; for (let v = 0; v < NV(k); v++) { const q = DEF[k].box(v); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; }
      const E = EXT[k] || [2.4, 2.9]; EXT[k] = [Math.max(E[0], Math.max(-b[0], b[2]) * 2 - 1.6 + 0.1), Math.max(E[1], -b[1] - 0.25 + 0.1)]; }
    if (typeof BREAK_FX !== 'undefined' && BREAK_FX.KIND) for (const k of KINDS) BREAK_FX.KIND[k] = Object.assign({}, BREAK_FX.KIND[k] || {}, MAT[k]);
    if (typeof PROP_EL !== 'undefined') for (const k of KINDS) PROP_EL[k] = DEF[k].el;
    // (the 2D's floor decals (shells, shards, glints, caustics, veins, star sand) are in the painted floors now: none laid over them twice)
    if (typeof DECALS !== 'undefined') for (const bio of ['greyshore', 'prismreef', 'huedeep']) { const d0 = Object.getOwnPropertyDescriptor(DECALS, bio); if (d0 && d0.get) continue; const was = DECALS[bio]; try { Object.defineProperty(DECALS, bio, { configurable: true, enumerable: true, get: () => (BP() ? [] : was), set: () => {} }); } catch (e) {} }
    for (const bio of ['greyshore', 'prismreef', 'huedeep']) { const B = typeof BIOMES !== 'undefined' && BIOMES[bio]; if (!B || B.__colp) continue; B.__colp = 1;
      const fns = { floorFn: landFloor(bio), wallFn: landWall(bio), roofFn: landRoof(bio), cliffTint: landCliff(bio), bridgeFn: landBridge(bio), bridgeEdge: landBridgeEdge(bio), floorUnder: true };
      { let oldF = B.floor; const F2 = FLOORC[bio]; Object.defineProperty(B, 'floor', { configurable: true, enumerable: true, get: () => (BP() ? F2 : oldF), set: v2 => { oldF = v2; } }); }
      for (const n in fns) { OLD[bio + ':' + n] = B[n]; Object.defineProperty(B, n, { configurable: true, enumerable: true, get: () => (BP() ? fns[n] : OLD[bio + ':' + n]), set: v2 => { OLD[bio + ':' + n] = v2; } }); } } }
  // what BREAK_FX breaks each picture into (its shards' material)
  const MAT = { bleachcoral: { mat: 'stone' }, driftwood: { mat: 'wood' }, greyrock: { mat: 'stone' }, prismshard: { mat: 'crystal' }, greylighthouse: { mat: 'stone' }, glasscoral: { mat: 'crystal' }, crystalarch: { mat: 'crystal' }, prismspire: { mat: 'crystal' },
    lightkelp: { mat: 'crystal' }, glassurchin: { mat: 'crystal' }, huebloom: { mat: 'crystal' }, meteorshard: { mat: 'basalt', hot: UNSEEN }, starcoral: { mat: 'crystal', mix: 'stone' }, voidpearl: { mat: 'crystal' }, huecolumn: { mat: 'basalt' } };
  // (a break stays local and short: the engine's class kept small (no big collapse, no wide dust cloud) whatever the picture's height)
  for (const k in MAT) Object.assign(MAT[k], { size: 1.3, quiet: true });
  install();

  /* ======================= release, warm-up ======================= */
  function release(keepTex) { CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); STATS.released += CACHE.size; CACHE.clear(); if (!keepTex) { BURSTS.length = 0; TEX.forEach(t => { if (t && t.cv) t.cv.width = t.cv.height = 1; }); TEX.clear(); BASE = 0; TBASE = 0; } }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__colp) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; QL.length = 0; QO.length = 0; } }; for (const k in od) f[k] = od[k]; f.__colp = 1; DunWorld.dropProps = f; } catch (e) {} }
  hookRelease();
  const PIECES_OF = [];   // [stage name pattern, [[name, v, L], ...]] (the trials' and arenas' pieces; 20zo3b)
  const EXTRA = [];        // [[name, v, L], ...] painted for every stage of the land (the prism crystals; 20zo3b)
  function warm(P) { if (!BP() || !P || !(P.T > 0)) return []; const S2 = P.S || {}, F = P.F || {}, fid = F.fiend && F.fiend.id, AL = { grisaille: 'gry', xelvara: 'ref', chromatica: 'dep' }[fid];
    const L = BIO_L[F.biome] || AL; if (!L) return [];
    const k = (P.k || 1) * DRAWK.world /* v680 */, PB = Math.min(CAP, Math.round(P.T * k)), PT = Math.min(TCAP, Math.round(P.T * k)); BASE = PB; TBASE = PT; const jobs = [], job = f => jobs.push(() => { try { f(); } catch (e) {} });
    // (the shared GPU painter's program made ready on the loading screen, as Rift 09's: its first use is one long frame otherwise)
    job(() => { if (HAS_W && (window.__DUN_GL === 0 || window.__COLP_GL === 0)) return; const NM = HAS_W ? window.NIDHOGG_MOVES : null; if (NM && NM.FGFX) NM.FGFX.usable(); });
    if (S2.kind === 'boss' || F.fiend) { for (const j of texJobs('grain:' + L, Math.min(72, PT))) jobs.push(j); const n = S2.name || ''; for (const [re, list] of PIECES_OF) if (re.test(n) || re.test(fid || '') || re.test(S2.boss || '')) for (const [nm, v, L2] of list) job(() => sprite(nm, v, PB, true, L2 || L)); return jobs; }
    for (const n of ['floor', 'bank', 'roof', 'cliff', 'bridge', 'bunder']) for (const j of texJobs(n + ':' + L, PT)) jobs.push(j);
    const B = typeof BIOMES !== 'undefined' && BIOMES[F.biome]; if (B) for (const kd of new Set(B.props || [])) if (DEF[kd]) for (let v = 0; v < NV(kd); v++) job(() => sprite(kd, v, PB, true, L));
    for (const [nm, v, L2] of EXTRA) job(() => sprite(nm, v, PB, true, L2 || L));
    for (const [k] of FEATS[F.biome] || []) for (let v = 0; v < (DEF[k].nv || 2); v++) if (k !== 'fglint' || (F.biome === 'huedeep') === (v >= 6)) job(() => sprite(k, v, PB, true, L));
    const n = S2.name || ''; for (const [re, list] of PIECES_OF) if (re.test(n)) for (const [nm, v, L2] of list) job(() => sprite(nm, v, PB, true, L2 || L));
    return jobs; }

  /* ======================= breaking them =======================
     The engine breaks them (20l): the tile turns to floor (the land's own floor painted under props too: floorUnder) and BREAK_FX shatters
     the picture in its material. Here: the hit points (the big ones take more), each kind's debris and a feathered GPU burst; lowFx: fewer
     pieces, no ring. */
  const DEBRIS = { bleachcoral: { col: GREY_HI, dust: '#D9D9E0', n: [['shard', '#ECECF0', 12], ['shard', '#B4B4BC', 5], ['spore', HUE[2], 3], ['smoke', 'rgba(226,226,232,', 6]] },
    driftwood: { col: '#E2DDD0', dust: '#ACA79C', n: [['shard', '#C8C2B4', 12], ['shard', '#7A766C', 6], ['smoke', 'rgba(200,196,186,', 5]] },
    greyrock: { col: GREY_HI, dust: '#A8A8B2', n: [['shard', '#9A9AA4', 12], ['shard', '#D4D4DA', 5], ['spark', HUE[0], 5], ['smoke', 'rgba(170,170,180,', 6]] },
    prismshard: { col: '#FFFFFF', dust: '#E2E2EA', n: [['shard', HUE[0], 4], ['shard', HUE[2], 4], ['shard', HUE[4], 4], ['spark', '#FFFFFF', 8], ['spore', HUE[5], 4]] },
    greylighthouse: { col: GREY_HI, dust: '#A8A8B2', n: [['shard', '#E2E2EA', 14], ['shard', '#6A6A74', 8], ['shard', GLASS, 4], ['smoke', 'rgba(190,190,200,', 8]] },
    glasscoral: { col: GLASS, dust: '#C8EEF4', n: [['shard', HUE[1], 4], ['shard', HUE[3], 4], ['shard', HUE[5], 4], ['spark', '#FFFFFF', 6], ['spore', GLASS, 4]] },
    crystalarch: { col: '#FFFFFF', dust: GLASS, n: [['shard', GLASS, 14], ['shard', '#F2FFFF', 6], ['spark', '#FFFFFF', 8], ['spore', HUE[4], 4]] },
    prismspire: { col: '#FFFFFF', dust: GLASS, n: [['shard', GLASS, 12], ['shard', '#F2FFFF', 5], ['spark', '#FFFFFF', 8], ['spore', HUE[0], 3], ['spore', HUE[4], 3]] },
    lightkelp: { col: HUE[3], dust: '#8CD6EE', n: [['shard', HUE[3], 6], ['shard', HUE[5], 6], ['spore', HUE[1], 6], ['spark', '#FFFFFF', 4]] },
    glassurchin: { col: GLASS, dust: '#C8EEF4', n: [['shard', GLASS, 10], ['shard', HUE[4], 4], ['spark', '#FFFFFF', 6]] },
    huebloom: { col: UNSEEN, dust: '#3A6A6A', n: [['shard', UNSEEN, 8], ['shard', UNSEEN2, 8], ['spore', UNSEEN, 6], ['spark', '#FFFFFF', 3]] },
    meteorshard: { col: UNSEEN, dust: '#2A2840', n: [['shard', '#1A1830', 14], ['shard', '#3A3858', 6], ['spark', UNSEEN, 8], ['smoke', 'rgba(60,56,90,', 6]] },
    starcoral: { col: STAR, dust: '#3A3E7A', n: [['shard', '#3A3E7A', 12], ['spark', STAR, 8], ['spore', STAR, 5]] },
    voidpearl: { col: UNSEEN, dust: '#3A3858', n: [['shard', '#1A1830', 10], ['shard', '#6A6890', 5], ['spark', UNSEEN2, 6], ['spore', UNSEEN, 4]] },
    huecolumn: { col: UNSEEN2, dust: '#1A1830', n: [['shard', '#1A1830', 10], ['spore', UNSEEN, 8], ['spore', UNSEEN2, 8]] } };
  const HPK = {}; for (const k of KINDS) HPK[k] = DEF[k].hp;
  const BURSTS = [];
  function colBreak(X, p) { const D = DEBRIS[p.kind]; if (!D || !X || !X.part) return; STATS.breaks++; const lf = lowFx(), k = lf ? 0.3 : 0.5, R = Math.random, h = Math.min(1.2, Math.max(0.5, -(DEF[p.kind].box(0)[1]) * 0.3));   // (small, short, local: about the prop's footprint, gone in about half a second)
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
  function hookBreak() { try { if (typeof BREAK_FX === 'undefined' || !BREAK_FX.prop || BREAK_FX.prop.__colp) return; const op = BREAK_FX.prop;
      // (the shared break keeps its sound, flash and a few small chips, but not the prop's own picture cut into big resting pieces nor the
      //  rubble decal: a prop's break here is small, short and local (colBreak's shards, ~0.5 s), never hiding the field)
      const EMPTYS = (() => { try { const cv = document.createElement('canvas'); cv.width = 8; cv.height = 8; return { cv, ax: 4, ay: 8 }; } catch (e) { return null; } })();
      const f = function (Xa, p, o) { const mine = !!(EMPTYS && p && DEBRIS[p.kind] && BIO_L[p.biome] && !off()); const r = op.apply(this, mine ? [Xa, p, Object.assign({}, o || {}, { sprite: EMPTYS, size: 0.6, rubble: false, shake: 0 })] : arguments); try { if (mine) colBreak(Xa, p); } catch (e) {} return r; }; for (const k in op) f[k] = op[k]; f.__colp = 1; BREAK_FX.prop = f; } catch (e) {} }
  hookBreak();
  const toughen = props => { for (const p of props || []) if (HPK[p.kind] && BIO_L[p.biome] && !p.colHp && !p.broken) { p.colHp = 1; p.hp = Math.max(p.hp || 0, HPK[p.kind]); } };

  /* ======================= the light (GPU) =======================
     ONE ground pass a frame under everything standing (the props' light on the sand, the arches' rainbows, the flecks of colour, the sea's
     light (20zo4), the pieces' floor light (20zo3b), the brood's marks (20zo5): queued with ql or laid by an onGround fn) and at most one
     over pass (the props' glows, bursts, what is queued with qo or laid by an onOver fn), each made only when it holds something. */
  // where each prop's live lights are (tiles from its feet, before mirroring): [dx, dy, r, colour, kind]
  const GL_CACHE = new Map();
  function glowsOf(kind, v) { const key = kind + '|' + (v | 0); let out = GL_CACHE.get(key); if (out) return out; out = [];
    const q = vOf(kind, v), pv = q.pv, m = q.flip ? -1 : 1, hc = HUE[pv % 6];
    if (kind === 'bleachcoral') { const T = tree(13 + pv * 7, 1, 1), p = T.tips[pv % T.tips.length]; out.push([p[0] * m, p[1], 0.4, hc, 'drop']); }
    else if (kind === 'greyrock') out.push([0.27 * m, -1.0, 0.5, hc, 'shard']);
    else if (kind === 'prismshard') { out.push([0.04 * m, -1.15, 0.95, hc, 'shard']); out.push([0, -0.05, 1.3, hc, 'pool']); }
    else if (kind === 'greylighthouse') out.push([0, -LIGHTHOUSE_H - 0.34, 0.5, '#ECECF4', 'lamp']);
    else if (kind === 'glasscoral') { out.push([0, -1.3, 1.0, HUE[(pv + 2) % 6], 'soft']); out.push([0, -0.05, 1.1, HUE[(pv + 2) % 6], 'pool']); }
    else if (kind === 'crystalarch') { out.push([0, 0.05, 1.25, '#FFFFFF', 'arch']); out.push([0, -2.7, 0.6, '#FFFFFF', 'glint']); }
    else if (kind === 'prismspire') out.push([0.18 * m, -(2.9 + pv * 0.25) * 0.72, 1.0, '#FFFFFF', 'spire']);
    else if (kind === 'lightkelp') { const sw = KELP(pv); for (let k = 0; k < 3; k++) out.push([((k - 1) * 0.24 + sw * 1.5) * m, -(2.6 + k * 0.3) + 0.2, 0.32, HUE[(pv + k * 2) % 6], 'tip']); }
    else if (kind === 'glassurchin') out.push([-0.15 * m, -0.68, 0.5, '#FFFFFF', 'glint']);
    else if (kind === 'huebloom') out.push([0, -1.32, 0.6, UNSEEN, 'heart']);
    else if (kind === 'meteorshard') out.push([0, -1.25, 0.9, UNSEEN, 'vein']);
    else if (kind === 'starcoral') { const T = tree(51 + pv * 3, 0.85, 1.05); for (const p of T.tips) out.push([p[0] * m, p[1], 0.25, STAR, 'star']); }
    else if (kind === 'voidpearl') out.push([0, -0.76, 0.6, UNSEEN, 'pearl']);
    else if (kind === 'huecolumn') out.push([0, -0.14, 0.6, UNSEEN2, 'column']);
    GL_CACHE.set(key, out); return out; }
  const gpuOK = () => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__COLP_GL === 0)) return false; const NM = HAS_W ? window.NIDHOGG_MOVES : null; return !!(NM && NM.FGFX && NM.FGFX.usable()); } catch (e) { return false; } };
  const gpu = c => { try { if (!gpuOK()) return null; const F = window.NIDHOGG_MOVES.FGFX; return { F, Q: F.begin(c, null) }; } catch (e) { return null; } };
  const gpuEnd = (c, G) => { if (G) try { G.F.flush(c); } catch (e) {} };
  const QL = [], QO = []; let LIVE = null;
  const ql = (fn, a, b, c2, d, e, f, g2, h, i, j, k, l) => { if (QL.length < 600) QL.push([fn, a, b, c2, d, e, f, g2, h, i, j, k, l]); };
  const qo = (fn, a, b, c2, d, e, f, g2, h, i, j, k, l) => { if (QO.length < 600) QO.push([fn, a, b, c2, d, e, f, g2, h, i, j, k, l]); };
  // (a recorder with the painter's own calls: an onGround / onOver fn lays into it as into a pass; nothing laid, no pass made)
  const REC = q => ({ quad: (...a) => q('quad', ...a), glow: (...a) => q('glow', ...a), beam: (...a) => q('beam', ...a), rbeam: (...a) => q('rbeam', ...a), ring: (...a) => q('ring', ...a), star: (...a) => q('star', ...a), caustic: (...a) => q('caustic', ...a), ripple: (...a) => q('ripple', ...a), ewave: (...a) => q('ewave', ...a), eorb: (...a) => q('eorb', ...a) });
  const RL = REC(ql), RO = REC(qo);
  const onGround = [], onOver = [], beforeGround = [];   // (beforeGround: fn(c, X) painting pictures in 2D on the floor, before the pass: under its light)
  function runHooks(list, R, X) { let n = 0; for (const f of list) { try { const r = f(R, X); n += r > 0 ? r : 0; } catch (e) {} } STATS.hooked += n; return n; }
  function qFlush(Q, list) { for (const q of list) { try { Q[q[0]](q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8], q[9], q[10], q[11], q[12]); } catch (e) {} } STATS.folded += list.length; list.length = 0; }
  const ready = X => !!(X && LIVE && LIVE.X === X && !off() && BP() && gpuOK());
  function lights(X) { const F = X.F || {}, fid = F.fiend && F.fiend.id, bio = BIO_L[F.biome] ? F.biome : ({ grisaille: 'greyshore', xelvara: 'prismreef', chromatica: 'huedeep' })[fid] || 'greyshore', L = BIO_L[bio], fiend = !!F.fiend; let glows = null, t = 0; const fl = [], LF = lowFx;
    const collect = () => { glows = []; for (const p of (X.props || [])) { if (!BIO_L[p.biome]) continue; for (const [dx, dy, r, col, kind] of glowsOf(p.kind, p.v | 0)) glows.push({ p, dx, dy, r, col, kind, ph: hh(p.k || Math.round(p.x * 7 + p.y * 13), 1, 3) * TAU }); } };
    // the flecks of colour falling slowly (the 2D's, 20zo): every hue over the shore and the reefs, the fallen colour's two in the deep
    const FCOL = L === 'dep' ? [UNSEEN, UNSEEN2, UNSEEN, STAR] : L === 'ref' ? HUE.concat(['#FFFFFF']) : HUE.concat([GREY_HI, GREY_HI]);
    const onScreen = () => { const T = X.Tz(), W = X.W(), Hh = X.H(); for (const q of glows) { const p = q.p; if (p.broken) continue; const Xs = X.sx(p.x) + q.dx * T, Ys = X.sy(p.y); if (Xs > -T * 4 && Xs < W + T * 4 && Ys > -T * 3 && Ys < Hh + T * 6) return true; } return false; };
    return { X, L, fid,
      update(dt) { t += dt; burstsTick(dt); if (!glows) { collect(); toughen(X.props); } if (QL.length > 500) QL.length = 0; if (QO.length > 500) QO.length = 0;
        const me = X.me, want = fiend ? 8 : LF() ? 6 : 14;
        if (fl.length < want && Math.random() < dt * 5) { const W = X.W() / X.Tz(), Hh = X.H() / X.Tz(); fl.push({ x: me.x + (Math.random() - 0.5) * W * 1.1, y: me.y - Hh * 0.55 + Math.random() * Hh * 0.5, vy: 0.25 + Math.random() * 0.35, t: 0, life: 5 + Math.random() * 5, s: 0.6 + Math.random() * 0.9, ph: Math.random() * 6, col: FCOL[Math.floor(Math.random() * FCOL.length)] }); }
        for (const e of fl) { e.t += dt; e.x += Math.sin(e.t * 0.6 + e.ph) * 0.12 * dt; e.y += e.vy * dt; } for (let i = fl.length - 1; i >= 0; i--) if (fl[i].t > fl[i].life) fl.splice(i, 1); },
      drawGround(c) { for (const f of beforeGround) { try { f(c, X); } catch (e) {} } if (!gpuOK()) { QL.length = 0; return; } const n0 = runHooks(onGround, RL, X); if (!QL.length && !n0 && !fl.length && !(glows && glows.length)) return; if (!QL.length && !fl.length && !onScreen()) return;
        const G = gpu(c); if (!G) { QL.length = 0; return; } STATS.passes++; try { const T = X.Tz(), W = X.W(), Hh = X.H(), lf = LF(), Q = G.Q;   // (try/finally: a begun pass is always flushed)
        if (glows) for (const q of glows) { const p = q.p; if (p.broken || (X.isExp && !X.isExp(p.x, p.y) && !X.isExp(p.x, p.y + 1))) continue; const Xs = X.sx(p.x), Ys = X.sy(p.y); if (Xs < -T * 5 || Xs > W + T * 5 || Ys < -T * 3 || Ys > Hh + T * 3) continue;
          if (q.kind === 'pool') { Q.glow(Xs + q.dx * T, Ys + q.dy * T, T * q.r, q.col, (L === 'ref' ? 0.07 : 0.1) + 0.03 * Math.sin(t * 1.1 + q.ph), 0.42); STATS.lights++; continue; }
          if (q.kind === 'arch') { Q.quad(851, Xs, Ys + T * 0.05, T * 1.55, 0, 0, T * 0.62, '#FFFFFF', lf ? 0.5 : 0.8, q.ph, 0, 0.78); STATS.lights++; continue; }
          if (q.kind === 'column' || q.kind === 'heart' || q.kind === 'vein') { Q.glow(Xs, Ys - T * 0.05, T * (q.kind === 'column' ? 1.4 : 1.1), q.kind === 'column' ? UNSEEN2 : UNSEEN, 0.1 + 0.04 * Math.sin(t * 1.3 + q.ph), 0.42); STATS.lights++; continue; }
          if (q.kind === 'shard' && !lf) { Q.glow(Xs + q.dx * T * 0.3, Ys - T * 0.05, T * 1.2, q.col, 0.08 + 0.03 * Math.sin(t * 1.1 + q.ph), 0.42); STATS.lights++; } }
        // (the flecks of colour: falling soft dots, laid in this pass so the over pass is made only when something glows over the pieces)
        for (const e of fl) { const a = Math.sin(e.t / e.life * Math.PI), Xs = X.sx(e.x) , Ys = X.sy(e.y); if (Xs < -10 || Xs > W + 10 || Ys < -10 || Ys > Hh + 10) continue; Q.glow(Xs, Ys, T * 0.09 * e.s, e.col, a * (0.35 + 0.15 * Math.sin(t * 2 + e.ph))); Q.glow(Xs, Ys, T * 0.025 * e.s, '#FFFFFF', a * 0.45); STATS.flecks++; }
        qFlush(Q, QL); } finally { QL.length = 0; gpuEnd(c, G); } },
      drawOver(c) { if (!gpuOK()) { QO.length = 0; return; } const n0 = runHooks(onOver, RO, X); if (!QO.length && !n0 && !BURSTS.length && !(glows && glows.length && onScreen())) return; const G = gpu(c); if (!G) { QO.length = 0; return; } STATS.overPasses++; try { const T = X.Tz(), W = X.W(), Hh = X.H(), lf = LF(), Q = G.Q;
        if (glows) for (const q of glows) { const p = q.p; if (p.broken || (X.isExp && !X.isExp(p.x, p.y) && !X.isExp(p.x, p.y + 1))) continue; const Xs = X.sx(p.x) + q.dx * T, Ys = X.sy(p.y) + q.dy * T; if (Xs < -T * 3 || Xs > W + T * 3 || Ys < -T * 6 || Ys > Hh + T * 3) continue;
          const k = 0.75 + 0.25 * Math.sin(t * 1.3 + q.ph);
          if (q.kind === 'pool' || q.kind === 'arch') continue;
          if (q.kind === 'shard' || q.kind === 'drop') { Q.glow(Xs, Ys, T * q.r * 1.6, q.col, 0.22 * k); Q.glow(Xs, Ys, T * q.r * 0.35, '#FFFFFF', 0.25 * k); continue; }
          if (q.kind === 'lamp') { const sw = t * 0.5 + q.ph; Q.glow(Xs, Ys, T * 0.8, q.col, 0.14 + 0.05 * Math.sin(t * 0.8 + q.ph)); if (!lf) { const dx = Math.cos(sw), a2 = 0.05 * (0.5 + 0.5 * Math.abs(dx)); Q.beam(Xs, Ys, Xs + dx * T * 2.6, Ys + Math.sin(sw) * T * 0.35, T * 0.3, q.col, a2); } continue; }
          if (q.kind === 'soft') { Q.glow(Xs, Ys, T * q.r * 0.6, q.col, 0.08 * k); continue; }   // (round 2: small and faint, the coral's own colour; no pale veil over what stands by it)
          if (q.kind === 'glint') { const tw = Math.max(0, Math.sin(t * 0.9 + q.ph * 3)); Q.glow(Xs, Ys, T * 0.32, q.col, 0.04 + 0.16 * tw * tw); if (!lf && tw > 0.6) Q.star(Xs, Ys, T * 0.35 * tw, 0.35 * tw, q.col); continue; }
          if (q.kind === 'spire') { if (!lf) Q.quad(851, Xs + T * 0.9, Ys + T * 0.55, T * 1.0, T * 0.5, -T * 0.1, T * 0.22, '#FFFFFF', 0.36 + 0.1 * k, q.ph, 1, 0); Q.glow(Xs - T * 0.2, Ys - T * 0.3, T * 0.45, '#FFFFFF', 0.07 * k); continue; }
          if (q.kind === 'tip') { Q.glow(Xs, Ys, T * q.r * 1.2, q.col, 0.18 * k); continue; }
          if (q.kind === 'heart') { const u = 0.5 + 0.5 * Math.sin(t * 1.7 + q.ph), col = u > 0.5 ? UNSEEN : UNSEEN2; Q.glow(Xs, Ys, T * 0.95, col, 0.2 + 0.08 * u); Q.glow(Xs, Ys, T * 0.16, '#FFFFFF', 0.4); continue; }
          if (q.kind === 'vein') { const pu = Math.pow(0.5 + 0.5 * Math.sin(t * 1.1 + q.ph), 2); Q.glow(Xs, Ys, T * 1.2, UNSEEN, 0.1 + 0.12 * pu); continue; }
          if (q.kind === 'star') { const tw = 0.5 + 0.5 * Math.sin(t * 2.3 + q.ph + q.dx * 9); Q.glow(Xs, Ys, T * 0.32, q.col, 0.18 + 0.2 * tw); if (!lf && tw > 0.8) Q.star(Xs, Ys, T * 0.22, 0.4 * (tw - 0.8) * 5, '#FFFFFF'); continue; }
          if (q.kind === 'pearl') { const a = t * 0.6 + q.ph; Q.glow(Xs + Math.cos(a) * T * 0.3, Ys + Math.sin(a) * T * 0.3, T * 0.4, Math.sin(a * 0.7) > 0 ? UNSEEN : UNSEEN2, 0.2); continue; }
          if (q.kind === 'column') { Q.quad(852, Xs, Ys - T * 1.85, T * 0.62, 0, 0, T * 1.9, UNSEEN, lf ? 0.6 : 0.9, q.ph, 0, 0); continue; }
          Q.glow(Xs, Ys, q.r * T * 2, q.col, 0.2 * k); }
        qFlush(Q, QO); burstsDraw(Q, X);
        } finally { QO.length = 0; gpuEnd(c, G); } },
      refresh() { glows = null; } }; }

  /* ======================= the hazards: the lasers' tell (a line of light kindling from its ends) ======================= */
  const LIVEBIO = () => LIVE && LIVE.X && LIVE.X.F && BIO_L[LIVE.X.F.biome] ? LIVE.X.F.biome : null;
  const TELL = { greyshore: '#E8E8F4', prismreef: '#FFFFFF', huedeep: UNSEEN };
  // a laser's warning (20b: its line, then the beam): a feathered band kindling from its ends inward as the strike nears, a bead of light
  // scanning along it, a soft light at each end (CE-FX 853 mode 0; no dashed box)
  function lineTell(x, y, a, len, w, life) { if (off() || !LIVEBIO() || !gpuOK()) return undefined; const t0 = now(), X = LIVE.X, col = TELL[LIVEBIO()] || '#FFFFFF';
    return () => { if (!gpuOK() || !LIVE || LIVE.X !== X) return false; const u = clamp((now() - t0) / 1000 / (life || 1), 0, 1), T = X.Tz(), ax = X.sx(x), ay = X.sy(y), bx = X.sx(x + Math.cos(a) * len), by = X.sy(y + Math.sin(a) * len);
      const dx = (bx - ax) / 2, dy = (by - ay) / 2, l = Math.hypot(dx, dy) || 1, ww = T * w * 0.5 * (1.1 + 0.4 * u);
      ql('quad', 853, ax + dx, ay + dy, dx, dy, -dy / l * ww, dx / l * ww, col, 0.75 + 0.25 * u, Math.floor(x * 7 + y * 3) % 97, u, l * 2 / Math.max(1, ww * 2));
      for (const [px, py] of [[ax, ay], [bx, by]]) { qo('glow', px, py - T * 0.1, T * (0.35 + 0.3 * u), col, 0.3 + 0.15 * Math.sin(now() / 70)); qo('glow', px, py - T * 0.1, T * 0.1, '#FFFFFF', 0.6); }
      STATS.tells++; return true; }; }

  /* ======================= the doors (the Drowned Belfry's, themed for the Sea of Fallen Colours) ======================= */
  const DOOR_TH = { greyshore: 'colshore', prismreef: 'colreef', huedeep: 'coldeep' };
  // the door's stone: grey weathered stone banded with bleached coral (the shore), glass blocks (the reefs), indigo stone with stars (the deep)
  const doorStone = L => (K, o, x, z, sd) => { KK = K; const blk = o.blk || 0, u = x * 1.3 + (o.u || 0) * 0.7, v = z * 1.1 + (o.v || 0) * 0.5;
    if (L === 'ref') { glassM(E_GLASS, 0.45, u, v, sd + blk * 1.7, 0.08); const M = K.M; M.r += 0.28; M.g += 0.32; M.b += 0.34; if (blk % 4 === 1) glowAdd(M, HUEF[blk % 6], 0.08); return; }
    if (L === 'dep') { deepM(u, v, sd + blk * 1.7, 1.25, true); return; }
    if (blk % 3 === 1) boneM(u, v, sd + blk * 1.7, 0.95); else rockM(u, v, sd + blk * 1.7, 1.2); };
  const doorMetal = L => (K, x, z, sd, wear) => { K.brass(x * 1.4, z * 1.2, 0.8, sd, wear); const M = K.M; if (L === 'gry') { M.fr = M.fg = M.fb = (M.fr + M.fg + M.fb) / 3 * 0.95; } else if (L === 'dep') { M.fr *= 0.7; M.fg *= 0.6; M.fb *= 0.85; } };
  function doorThemes() { try { if (typeof BEL_DOORS === 'undefined' || !BEL_DOORS || !BEL_DOORS.defTheme) return; const D = BEL_DOORS.defTheme;
    D('colshore', { light: LIGHT.gry, gem: [0.92, 0.92, 0.98], rune: GREY_HI, runeHi: '#FFFFFF', ring: '#D9D9E0', lit: '#F4F4FA', litFloor: '#E2E2EA', caustic: '#FFFFFF', mote: GREY_HI, smoke: '#A8A8B2', drip: '#D9D9E0',
      recess: ['#14141C', '#3A3A46', '#1C1C26'], glowIn: [[244, 244, 250], [190, 190, 204], [50, 50, 64]], stoneM: doorStone('gry'), metalM: doorMetal('gry') });
    D('colreef', { light: LIGHT.ref, gem: [0.7, 0.94, 1.0], rune: '#8CE8FF', runeHi: '#FFFFFF', ring: '#FFE37A', lit: '#F2FFFF', litFloor: GLASS, caustic: '#FFFFFF', mote: GLASS, smoke: '#7FB8C8', drip: GLASS,
      recess: ['#0A2A38', '#2A6A80', '#0E3444'], glowIn: [[240, 255, 255], [160, 230, 250], [40, 90, 120]], stoneM: doorStone('ref'), metalM: doorMetal('ref') });
    D('coldeep', { light: LIGHT.dep, gem: [0.88, 0.3, 1.0], rune: UNSEEN, runeHi: '#FFE0FF', ring: UNSEEN2, lit: '#F4E8FF', litFloor: UNSEEN, caustic: UNSEEN2, mote: UNSEEN, smoke: '#3A3858', drip: UNSEEN2,
      recess: ['#06041A', '#3A1A5A', '#0C0828'], glowIn: [[255, 230, 255], [224, 76, 255], [40, 14, 70]], stoneM: doorStone('dep'), metalM: doorMetal('dep') }); } catch (e) {} }
  doorThemes();
  const DOORS = () => (!off() && typeof BEL_DOORS !== 'undefined' && BEL_DOORS && BEL_DOORS.stage && BEL_DOORS.themed) ? BEL_DOORS : null;
  const doorKind = (Rf, i) => { const nx = Rf.stages[i + 1]; return nx && nx.kind === 'boss' ? 'boss' : 'std'; };
  let INPASS = false;
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.colours; if (!Rf || Rf.__colp) return; Rf.__colp = 1;
    const oe = Rf.everyStage; Rf.everyStage = function (X, self, H) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; } if (off()) return a;
      let C = null; try { const D = DOORS(), S2 = (self && self.S) || {}; if (D && S2.kind !== 'boss' && X.F.rift && !X.F.rift.gate && H && H.exit) { C = { t: 0, X, exitPos: () => H.exit() }; D.stage(X, C, doorKind(Rf, X.F.rift.stage), D.themed(DOOR_TH[X.F.biome] || 'colshore')); } } catch (e) { C = null; }
      const tickDoor = dt => { if (!C) return; C.t += dt; try { BEL_DOORS.tick(C, dt, !!self.done); } catch (e) {} };
      const fid = X.F && X.F.fiend && X.F.fiend.id, inLand = BIO_L[X.F.biome] || fid === 'grisaille' || fid === 'xelvara' || fid === 'chromatica';
      let L = null; try { L = inLand ? lights(X) : null; } catch (e) { L = null; } if (!L) return C ? Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); tickDoor(dt); }, door: C }) : a; LIVE = L; QL.length = 0; QO.length = 0;
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); L.update(dt); tickDoor(dt); },
        drawGround(c) { INPASS = true; try { if (a.drawGround) a.drawGround(c); } finally { INPASS = false; } L.drawGround(c); }, drawOver(c) { INPASS = true; try { if (a.drawOver) a.drawOver(c); } finally { INPASS = false; } L.drawOver(c); }, colp: L, door: C }); };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { b = warm(P); } catch (e) {}
      let d = []; try { const D = DOORS(), S2 = P && P.S; if (D && S2 && S2.kind !== 'boss' && P.F && P.F.rift && !P.F.rift.gate) d = D.warmDoor(P, doorKind(Rf, P.F.rift.stage), DOOR_TH[P.F.biome] || 'colshore') || []; } catch (e) {}
      return a.concat(b, d); }; } catch (e) {} }
  hookRift();
  // the 2D base's hooks (20zo: COL.gl): the falling flecks (drawn in the ground pass instead); the old 2D stays whenever these return false
  if (typeof COL !== 'undefined') { COL.gl = COL.gl || {}; COL.gl.flecks = (c, X) => ready(X); }

  const API = { piece, propPiece, sprite: (n, v, P, L) => sprite(n, v, P, true, L), pic, put, tex, texJobs, warm, release, install, glowsOf, vOf, OLD, DEF, TDEF, KINDS, HPK, DEBRIS, BURSTS, LIGHT, BIO_L, PIECES_OF, EXTRA, QL, QO, ql, qo, onGround, onOver, beforeGround, ready, gpuOK, lineTell,
    kitx: { inkB, punch, sandM, boneM, woodM, rockM, glassM, crystM, deepM, meteorM, unseenM, glowAdd, lit, rubble, bez, tree, softIn, INK, HUEF, E_UN, E_UN2, E_STAR, E_GLASS, hueAt, hexOf, setKit: K => { KK = K; } },
    get inPass() { return INPASS; }, get col() { return typeof COL !== 'undefined' ? COL : null; },
    live(X) { return ready(X); },
    get L() { return LIVE; }, get base() { return BASE; }, set base(v) { if (v > 2) BASE = Math.round(v); },
    get stats() { return Object.assign({ cached: CACHE.size, textures: TEX.size, texKeys: [...TEX.keys()], px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) + [...TEX.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) }, STATS); } };
  if (HAS_W) window.COL_PROPS = API;
  return API;
})();
