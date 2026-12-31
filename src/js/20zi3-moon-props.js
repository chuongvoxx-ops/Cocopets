/* ---------- v476 HE: The Hollow Moon repainted in 2.5D (Rift 08's three lands, their props, hazards, doors) ----------
   Rift 08 rebuilt to the standard of Rifts 06 / 07 (v472 YE, v474 LE): every solid piece of the rift is painted ONCE into its own
   cached picture by the Drowned Belfry's software shading pass (BELPROPS.kit, 20n9; the extra primitives are Rift 06's
   YUG_PROPS.kitx: lump, plate, disc, prism; materials shared with Rift 07's LIB_PROPS.kitx: marble, gold), each land in its own light:
     ash     (the Mare of Ash, section 1): the black sky's hard white sun, Gaia's blue earthshine in every shadow and rim, the grey
             regolith's pale bounce
     deep    (the Hollow Shafts, section 2): moonstone light in the dark: a cool silver key, violet shadows, a blue-violet rim
     castle  (the Moon Castle, section 3): white marble under the black sun: a cool moonlit key, the sun's gold corona as the rim
   then finished with a soft ink edge. Nothing is painted per frame: the frame lays the pictures down; what glows (the obelisks'
   glyphs and crescents, the moonstone, the geodes' hearts, the gravity rings' motes, the lanterns' flames, the fountains' plumes)
   is the GPU painter's light (FGFX, 20k6h; HE-FX 700..704 and the shared kinds), lowFx respected; without it the pictures stay and
   the light is left out.
   Props (DunWorld.PROPS through the engine's prop cache, so BREAK_FX shatters these pictures in their own materials, each break
   adding its own debris (regolith grit, basalt shards, moonstone crystal, marble chips, gold, cypress needles) and a feathered GPU
   burst; a clean floor after): moonrock, obelisk, geodecleft, moonspire (the Mare), moonstone, floatrock, gravring (the Shafts),
   minaret, chhatri, tajdome, pishtaq, cypress, fountain, jali, moonlantern (the Castle); v 0..1 painted, 2..3 the same mirrored.
   Only in the three lands (another land, or a boss arena asking for one without its biome, gets the 2D art).
   Textures (made once per sharpness and land, wrapping): floor (FN tiles square, continuous across tiles: regolith with craters,
   ash ripples and fractures; moonstone-veined cavern slabs; white marble with pietra-dura inlay), bank (a wall's face), roof (a
   wall's top), cliff (the island's edge over the void), bridge (a floating basalt slab with a moonstone rune; a marble causeway)
   and bunder (its underside). The lands (BIOMES.mare / .shafts / .innertide): floorFn (13 arguments), wallFn, roofFn, cliffTint,
   bridgeFn, bridgeEdge, floorUnder, floor as getters (the old art whenever the painter is off).
   Hazards: the lands' 'laser' (20b: its rule, timing and damage) has a GPU tell, a fracture of moonlight kindling from its ends
   (HE-FX 700; no dashed box).
   The exits are the Drowned Belfry's doors (BEL_DOORS, 20n9d: 'std' out of a stage, 'boss' before a boss), themed for the Moon
   ('moonash' / 'moondeep' / 'mooncastle': regolith, moonstone-veined basalt or white marble for its stone, silver or gold for its
   bronze, a moonlit / moonstone / gold light); positions, trigger radius, labels and progression stay the stage's own (H.setExit).
   Hooks: RIFT_BY_ID.moon.everyStage (chained: the light, the drifting dust, the doors), .preload (chained: textures, props, pieces,
   the door), DunWorld.dropProps (chained: everything given back), BREAK_FX.prop (chained: debris and burst).
   window.__MOONP = 0 (or __BELP = 0) turns all of it off (the old 2D art); __MOONP_GL = 0 the GPU's part only. */
var MOON_PROPS = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__MOONP === 0 || window.__BELP === 0);
  const BP = () => (!off() && HAS_W && window.BELPROPS && window.BELPROPS.kit && window.YUG_PROPS && window.YUG_PROPS.kitx && window.LIB_PROPS && window.LIB_PROPS.kitx) ? window.BELPROPS : null;
  const XK = () => window.YUG_PROPS.kitx, X2 = () => window.LIB_PROPS.kitx;
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const md = (a, n) => ((a % n) + n) % n;
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return m ? Math.max(0.5, Math.min(3, Math.hypot(m.a, m.b))) : 1; };
  const STATS = { painted: 0, paintMs: 0, draws: 0, misses: 0, released: 0, tex: 0, texMs: 0, land: 0, pieces: 0, breaks: 0, empty: 0, tells: 0, lights: 0, dust: 0 };
  const MS = '#A9C8F0', MS_HI = '#E2EEFF', VIO = '#B9A6FF', GOLD = '#E8C46A', GOLD_HI = '#FFF0B8', SILVER = '#D9DEE8', EARTH = '#7FB8FF', PEARL = '#F4EEF6';
  const E_MS = [0.5, 0.7, 1.0], E_VIO = [0.6, 0.48, 1.0], E_GOLD = [1.0, 0.78, 0.4], E_SIL = [0.82, 0.88, 1.0];

  /* ======================= the light of each land ======================= */
  const LIGHT = {
    ash: { a0: [0.08, 0.08, 0.1], a1: [0.04, 0.05, 0.08], e0: [0.06, 0.06, 0.08], e1: [0.28, 0.31, 0.4], k: [1.28, 1.25, 1.2], rim: [0.3, 0.46, 0.85], bo: [0.15, 0.15, 0.16] },
    deep: { a0: [0.08, 0.07, 0.17], a1: [0.06, 0.06, 0.15], e0: [0.07, 0.06, 0.15], e1: [0.4, 0.5, 0.88], k: [0.95, 1.02, 1.22], rim: [0.52, 0.46, 1.0], bo: [0.09, 0.09, 0.2] },
    castle: { a0: [0.18, 0.19, 0.25], a1: [0.09, 0.11, 0.18], e0: [0.18, 0.2, 0.28], e1: [0.66, 0.72, 0.9], k: [1.12, 1.12, 1.18], rim: [0.86, 0.7, 0.4], bo: [0.2, 0.19, 0.18] } };
  const BIO_L = { mare: 'ash', shafts: 'deep', innertide: 'castle' };
  const INK = { ash: [14, 16, 28], deep: [16, 12, 38], castle: [40, 36, 56] };
  function lit(K, name, fn) { const L = K.LIGHTS.bel, save = {}; for (const k in L) save[k] = L[k]; Object.assign(L, LIGHT[name] || LIGHT.ash); try { fn(); } finally { for (const k in save) L[k] = save[k]; } }
  const bioOf = B => { if (!B || typeof BIOMES === 'undefined') return null; return B === BIOMES.mare ? 'mare' : B === BIOMES.shafts ? 'shafts' : B === BIOMES.innertide ? 'innertide' : null; };
  const LOF = B => { const b = bioOf(B); return b ? BIO_L[b] : null; };

  /* ======================= noise that wraps (for the textures) ======================= */
  function pvn(x, y, p, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = p | 0 || 1;
    const X0 = ((xi % q) + q) % q, X1 = (X0 + 1) % q, Y0 = ((yi % q) + q) % q, Y1 = (Y0 + 1) % q, a = hh(X0, Y0, s), b = hh(X1, Y0, s), c = hh(X0, Y1, s), d = hh(X1, Y1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const pfbm = (x, y, p, s) => pvn(x, y, p, s) * 0.52 + pvn(x * 2, y * 2, p * 2, s + 7) * 0.3 + pvn(x * 4, y * 4, p * 4, s + 13) * 0.18;
  let DOM = 6; const wn = (x, y, f, s) => pvn(x * f, y * f, Math.max(1, Math.round(DOM * f)), s);

  /* ======================= materials ======================= (each sets K.M; u, v surface coordinates in tiles; L the land) */
  const glowAdd = (M, e, k) => { M.er += e[0] * k; M.eg += e[1] * k; M.eb += e[2] * k; };
  const REGC = { ash: [0.56, 0.57, 0.61], deep: [0.34, 0.32, 0.46], castle: [0.6, 0.58, 0.57] };
  // regolith rock: fine grain, pale specks of anorthosite, little pits; tone o.tone
  function regM(K, u, v, sd, L, o) { const M = K.M, g = K.fbm(u * 2.3 + sd, v * 2.3), f = K.vn(u * 23 + sd, v * 23), sp = K.vn(u * 57 - sd, v * 57), t = ((o && o.tone) || 1) * (0.8 + 0.3 * g + 0.08 * (f - 0.5)), c = REGC[L] || REGC.ash;
    M.r = c[0] * t; M.g = c[1] * t; M.b = c[2] * t; M.rg = 0.88; if (sp > 0.83) { M.r *= 1.2; M.g *= 1.2; M.b *= 1.22; } if (f < 0.2) M.ao *= 0.72 + f; }
  // little craters pocking a rock: a shadowed bowl, a lit rim
  function pits(K, x, y, sd, f) { const M = K.M, q = K.vn(x * (f || 5) + sd * 1.7, y * (f || 5) + 3.1), bowl = ss(0.74, 0.84, q), rim = ss(0.66, 0.71, q) * (1 - ss(0.71, 0.75, q)); if (bowl > 0) M.ao *= 1 - 0.5 * bowl; if (rim > 0) { const k = 1 + 0.25 * rim; M.r *= k; M.g *= k; M.b *= k; } }
  // dark mare basalt: near black-grey, vesicles, a faint sheen
  function basaltM(K, u, v, sd, L) { const M = K.M, g = K.fbm(u * 3 + sd, v * 3), ve = K.vn(u * 31 + sd, v * 31), t = 0.8 + 0.35 * g, c = L === 'deep' ? [0.15, 0.13, 0.24] : [0.17, 0.17, 0.21];
    M.r = c[0] * t; M.g = c[1] * t; M.b = c[2] * t; M.rg = 0.55; M.cc = 0.15; if (ve > 0.78) M.ao *= 1 - (ve - 0.78) * 2.2; }
  // moonstone: pale blue-white crystal, a cool adularescent sheen gliding over it, its own light k (0..1)
  function msM(K, u, v, sd, k, tint) { const M = K.M, w = K.vn(u * 6 + sd, v * 6), sh = 0.5 + 0.5 * Math.sin((u * 3 + v * 5) * 2.4 + w * 4), c = tint || [0.7, 0.8, 0.98];
    M.r = c[0] * (0.82 + 0.18 * w); M.g = c[1] * (0.82 + 0.18 * w); M.b = c[2]; M.rg = 0.1; M.cc = 0.95; M.mt = 0.04; glowAdd(M, tint === VIO_T ? E_VIO : E_MS, 0.05 + 0.24 * sh * (k == null ? 1 : k)); }
  const VIO_T = [0.68, 0.58, 0.98];
  // silver: bright cool metal, faintly tarnished in the hollows
  function silverM(K, u, v, sd, wear) { const M = K.M, s1 = K.vn(u * 5 + sd, v * 5), s2 = K.vn(u * 19 - sd, v * 19), w = clamp(wear || 0, 0, 1); M.mt = 1; M.fr = 0.84 * (0.9 + 0.12 * s1); M.fg = 0.87 * (0.9 + 0.12 * s1); M.fb = 0.94 * (0.9 + 0.12 * s1); M.rg = lerp(0.24, 0.1, w) * (0.8 + 0.4 * s2); if (M.ao < 0.75) { M.fr *= 0.74; M.fg *= 0.75; M.fb *= 0.8; M.rg = 0.42; } }
  const goldM = (K, u, v, sd, wear) => X2().metalM(K, u, v, sd, 'cat', wear);
  // the castle's white marble (warm white, grey-gold veins)
  const marbM = (K, u, v, sd, tone) => { const t = tone || 1; X2().marbleM(K, u, v, sd, [0.95 * t, 0.94 * t, 0.91 * t], [0.66, 0.62, 0.56]); };
  // pietra dura: carnelian, jade, lapis set flush in the marble
  const STONES = [[0.62, 0.13, 0.16], [0.16, 0.44, 0.28], [0.16, 0.24, 0.6]];
  function inlayM(K, i) { const M = K.M, c = STONES[i % 3]; M.r = c[0]; M.g = c[1]; M.b = c[2]; M.rg = 0.14; M.cc = 0.85; }
  // a cypress's dark foliage: scaled sprays, deep green, a little blue in the shadow
  function cypM(K, u, v, sd) { const M = K.M, s = K.vn(u * 18 + sd, v * 9), s2 = K.vn(u * 5, v * 3 + sd), t = 0.7 + 0.5 * s * s2; M.r = 0.07 * t; M.g = 0.2 * t; M.b = 0.13 * t; M.rg = 0.82; if (s < 0.3) M.ao *= 0.6 + s; }
  // still water: near black blue, mirror-glossy, a little moonlight in it
  function waterM(K) { const M = K.M; M.r = 0.03; M.g = 0.08; M.b = 0.14; M.rg = 0.04; M.cc = 1; M.mt = 0.08; M.fr = 0.1; M.fg = 0.15; M.fb = 0.22; glowAdd(M, E_SIL, 0.04); }

  /* ======================= shape helpers ======================= */
  // a profile from a table [[t, k], ...] (t 0..1 up, k the radius' fraction), smooth between its points
  const tab = (T, t) => { if (t <= T[0][0]) return T[0][1]; if (t >= T[T.length - 1][0]) return T[T.length - 1][1]; let i = 1; while (T[i][0] < t) i++; const p0 = T[Math.max(0, i - 2)][1], p1 = T[i - 1][1], p2 = T[i][1], p3 = T[Math.min(T.length - 1, i + 1)][1], u = (t - T[i - 1][0]) / ((T[i][0] - T[i - 1][0]) || 1), u2 = u * u, u3 = u2 * u;
    return Math.max(0, 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3)); };
  const ONION = [[0, 0.62], [0.12, 0.9], [0.28, 1.0], [0.44, 0.92], [0.58, 0.7], [0.7, 0.42], [0.8, 0.2], [0.9, 0.07], [1, 0]];
  // a Mughal pointed arch's half-width at height z (0 .. h): straight sides to 0.55 h, then curving to a point
  const archW = (w, h, z) => z < h * 0.55 ? w : z >= h ? 0 : w * Math.sqrt(Math.max(0, 1 - Math.pow((z - h * 0.55) / (h * 0.45), 1.6)));
  const inArch = (x, z, w, h) => z >= 0 && z <= h && Math.abs(x) <= archW(w, h, z);
  const archPts = (cx, w, h, n) => { const o = [[cx - w, 0]]; for (let i = 0; i <= n; i++) { const z = h * 0.55 + h * 0.45 * i / n; o.push([cx - archW(w, h, z), -z]); } for (let i = n; i >= 0; i--) { const z = h * 0.55 + h * 0.45 * i / n; o.push([cx + archW(w, h, z), -z]); } o.push([cx + w, 0]); return o; };
  const ring = (cx, cy, rx, ry, rot, n) => { const o = [], c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i <= n; i++) { const a = i / n * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; o.push([cx + x * c - y * s, cy + x * s + y * c]); } return o; };
  const contact = (K, S, rx, ry, a, x, y) => K.contact(S, x || 0, y == null ? 0.03 : y, rx, ry, a);
  // rubble at a thing's foot: a few small stones
  function rubble(K, S, R, n, w, sd, L, o) { const X = XK(); for (let i = 0; i < n; i++) { const x = (R() - 0.5) * w * 2, y = 0.02 + R() * 0.16, r = 0.06 + R() * 0.1; contact(K, S, r * 1.3, r * 0.45, 0.35, x, y + 0.02); X.lump(K, S, x, y - r * 0.4, r, r * 0.7, { amp: 0.2, fr: 3, sd: sd + i * 7, bump: 0.4, leaf: 8, mat: (dx, dy, ao, e, nz, wx, wy) => { if (o && o.marble) marbM(K, wx * 3, wy * 3, sd + i); else regM(K, wx * 3, wy * 3, sd + i, L, { tone: 0.9 + R() * 0.15 }); } }); } S.unlock(); }

  /* ======================= the props ======================= */
  // (box: the picture's box about its feet in tiles; paint(K, S, v, L); el: its element; hp)
  const DEF = {
    /* a grey moon boulder, pitted with little craters (v1: a split pair, a fracture between them) */
    moonrock: { box: () => [-1.3, -1.75, 1.3, 0.45], el: 'earth', hp: 3,
      paint(K, S, v, L) { const X = XK(), sd = 13 + v * 29, R = K.R1(5 + v * 31);
        const mat = s2 => (dx, dy, ao, e, nz, wx, wy) => { regM(K, wx * 1.4, wy * 1.4, s2, L); pits(K, wx, wy, s2, 4.2); pits(K, wx * 2.3, wy * 2.3, s2 + 5, 4); if (nz > 0.55) { K.M.r *= 1.08; K.M.g *= 1.08; K.M.b *= 1.1; } };
        if (v === 0) { contact(K, S, 1.05, 0.34, 0.6); X.lump(K, S, 0, -0.52, 0.86, 0.58, { amp: 0.13, fr: 2.3, sd, bump: 0.45, leaf: 7, flat: 0.35, mat: mat(sd) }); S.unlock();
          X.lump(K, S, 0.7, -0.14, 0.3, 0.2, { amp: 0.2, fr: 3, sd: sd + 3, bump: 0.5, leaf: 8, flat: 0.3, mat: mat(sd + 3) }); S.unlock(); }
        else { contact(K, S, 1.15, 0.34, 0.6); X.lump(K, S, -0.32, -0.68, 0.58, 0.72, { amp: 0.15, fr: 2.6, sd, bump: 0.5, leaf: 7, flat: 0.3, mat: mat(sd) }); S.unlock();
          X.lump(K, S, 0.5, -0.36, 0.52, 0.4, { amp: 0.16, fr: 2.4, sd: sd + 9, bump: 0.5, leaf: 7, flat: 0.35, mat: mat(sd + 9) }); S.unlock(); }
        rubble(K, S, R, 4, 1.0, sd + 40, L); K.ink(S, INK[L], 0.42); } },
    /* an ancient lunar obelisk of dark basalt on a regolith plinth, its glyphs cut in moonstone, a silver crescent at its tip */
    obelisk: { box: () => [-0.8, -4.25, 0.8, 0.45], el: 'earth', hp: 4,
      paint(K, S, v, L) { const X = XK(), sd = 71 + v * 13, R = K.R1(77 + v);
        contact(K, S, 0.85, 0.3, 0.6);
        K.rbox(S, 0, 0.06, 0.52, 0.36, 0, 0.24, 0.05, (f, u, vv) => { regM(K, u * 3, vv * 3, sd, L, { tone: 0.92 }); pits(K, u * 2, vv * 2, sd, 5); }); S.unlock();
        const glyph = (x, y) => { for (let i = 0; i < 5; i++) { const gy = -0.7 - i * 0.48, dy = y - gy; if (Math.abs(dy) > 0.17) continue; const gx = x + 0.06;
            if (i % 2) { if (Math.abs(Math.hypot(gx * 1.1, dy) - 0.085) < 0.02) return 1; }
            else { if ((Math.abs(dy + gx * 0.9) < 0.022 && Math.abs(gx) < 0.1) || (Math.abs(gx - 0.08) < 0.02 && Math.abs(dy) < 0.12)) return 1; } } return 0; };
        const face = (x, y, ao, e, side) => { basaltM(K, x * 2, y * 1.3, sd + side, L); if (!side && glyph(x, y)) { msM(K, x, y, sd, 0.9); K.M.ao *= 0.75; return; } if (e > 0.6) { K.M.r *= 1.25; K.M.g *= 1.25; K.M.b *= 1.3; } };
        X.plate(K, S, [[0.22, -0.22], [0.36, -0.3], [0.26, -3.12], [0.15, -3.05]], [0.85, 0.35, 0.08], 0.02, (x, y, ao, e) => face(x, y, ao, e, 1)); S.unlock();
        X.plate(K, S, [[-0.34, -0.22], [0.22, -0.22], [0.15, -3.05], [-0.25, -3.05]], [-0.12, 1, 0.06], 0.03, (x, y, ao, e) => face(x, y, ao, e, 0)); S.unlock();
        X.plate(K, S, [[0.15, -3.05], [0.26, -3.12], [-0.03, -3.56]], [0.6, 0.25, 0.75], 0.01, (x, y) => basaltM(K, x * 2, y * 2, sd + 3, L)); S.unlock();
        X.plate(K, S, [[-0.25, -3.05], [0.15, -3.05], [-0.03, -3.56]], [-0.3, 0.7, 0.65], 0.01, (x, y) => { basaltM(K, x * 2, y * 2, sd + 4, L); K.M.r *= 1.2; K.M.g *= 1.2; K.M.b *= 1.25; }); S.unlock();
        const cr = []; for (let i = 0; i <= 16; i++) { const a = 1.35 + i / 16 * (TAU - 2.7), w = 0.2 + 0.03 * Math.sin(i / 16 * Math.PI); cr.push([-0.03 + Math.cos(a + Math.PI / 2 + 0.5) * w, -3.8 + Math.sin(a + Math.PI / 2 + 0.5) * w]); }
        K.tube(S, [[-0.03, -3.56], [-0.03, -3.64]], 0.03, 0.03, (t, s2) => silverM(K, t, s2, sd, 0.3)); K.tube(S, cr, 0.042, 0.042, (t, s2) => { silverM(K, t * 4, s2, sd, 0.6); glowAdd(K.M, E_SIL, 0.12); }); S.unlock();
        rubble(K, S, R, 3, 0.7, sd + 20, L); K.ink(S, INK[L], 0.42); } },
    /* a geode split open: a grey shell, its hollow lined with violet and moonstone crystals */
    geodecleft: { box: () => [-1.3, -1.8, 1.3, 0.45], el: 'earth', hp: 3,
      paint(K, S, v, L) { const X = XK(), sd = 101 + v * 17, R = K.R1(103 + v * 3);
        contact(K, S, 1.0, 0.32, 0.6);
        X.lump(K, S, 0, -0.45, 0.8, 0.5, { amp: 0.12, fr: 2.2, sd, bump: 0.45, leaf: 7, flat: 0.35, mat: (dx, dy, ao, e, nz, wx, wy) => { regM(K, wx * 1.5, wy * 1.5, sd, L, { tone: 0.82 }); pits(K, wx, wy, sd, 4.5); } }); S.unlock();
        X.disc(K, S, 0.05, -0.56, 0.52, 0.3, (dx, dy, r) => { const M = K.M, k = 1 - r; if (r > 0.86) { regM(K, dx, dy, sd + 2, L, { tone: 1.15 }); return; } M.r = 0.12 + 0.08 * k; M.g = 0.08 + 0.05 * k; M.b = 0.26 + 0.12 * k; M.rg = 0.3; M.cc = 0.4; glowAdd(M, E_VIO, 0.08 + 0.18 * k * k); M.ao *= 0.55 + 0.45 * r; }, { bv: 0.16, dome: -0.4 }); S.unlock();
        const cs = []; for (let i = 0; i < 9; i++) { const a = -Math.PI + (i + 0.5) / 9 * Math.PI, x = 0.05 + Math.cos(a) * 0.34, y = -0.56 + Math.sin(a) * 0.13 + 0.12, h = 0.2 + R() * 0.2; cs.push([x, y, h, Math.cos(a) * 0.5, i]); }
        for (let i = 0; i < 5; i++) cs.push([0.05 + (R() - 0.5) * 0.4, -0.5 + R() * 0.12, 0.12 + R() * 0.14, (R() - 0.5) * 0.6, 9 + i]);
        cs.sort((a, b) => a[1] - b[1]);
        for (const [x, y, h, a, i] of cs) X.prism(K, S, x, y, 0.06, 0.05, h, 0.09, a, (f, q, wt, inTip) => { msM(K, q + i, wt * 3, sd + i, 0.7 + 0.3 * wt, i % 2 ? VIO_T : null); if (f === 1) { K.M.r *= 0.7; K.M.g *= 0.7; K.M.b *= 0.85; } if (inTip) glowAdd(K.M, i % 2 ? E_VIO : E_MS, 0.15); });
        S.unlock(); rubble(K, S, R, 3, 1.0, sd + 30, L); K.ink(S, INK[L], 0.42); } },
    /* a thin leaning needle of moon stone, banded with strata, a crescent of light caught at its tip */
    moonspire: { box: v => [-1.0, -3.75, 1.0, 0.45], el: 'earth', hp: 3,
      paint(K, S, v, L) { const X = XK(), sd = 131 + v * 7, R = K.R1(133 + v), lean = (v % 2 ? 1 : -1) * 0.07;
        contact(K, S, 0.65, 0.24, 0.6);
        X.lump(K, S, 0, -0.2, 0.42, 0.24, { amp: 0.18, fr: 3, sd: sd + 1, bump: 0.5, leaf: 8, flat: 0.4, mat: (dx, dy, ao, e, nz, wx, wy) => regM(K, wx * 2, wy * 2, sd, L, { tone: 0.9 }) }); S.unlock();
        X.prism(K, S, 0, -0.1, 0.27, 0.07, 2.75, 0.42, lean, (f, q, wt, inTip) => { regM(K, q * 0.3 + 3, wt * 3.6, sd, L, { tone: f === -1 ? 1.12 : f === 1 ? 0.78 : 1 }); const band = md(wt * 6.5 + K.vn(q * 2, wt * 4) * 0.4, 1); if (band < 0.12) K.M.ao *= 0.7; else if (band < 0.2) { K.M.r *= 1.12; K.M.g *= 1.12; K.M.b *= 1.14; } pits(K, q * 0.4, wt * 4, sd, 5); if (wt > 0.92) glowAdd(K.M, E_SIL, 0.25 * (wt - 0.92) / 0.08); }, { flat: 0.35 }); S.unlock();
        rubble(K, S, R, 3, 0.6, sd + 9, L); K.ink(S, INK[L], 0.42); } },
    /* a cluster of pale moonstone crystals, lit from within, on a heap of dark rubble */
    moonstone: { box: () => [-1.3, -2.75, 1.3, 0.45], el: 'cosmic', hp: 3,
      paint(K, S, v, L) { const X = XK(), sd = 151 + v * 11, R = K.R1(17 + v * 7), m = v % 2 ? -1 : 1;
        contact(K, S, 1.0, 0.32, 0.55);
        X.lump(K, S, 0, -0.16, 0.8, 0.28, { amp: 0.18, fr: 3, sd, bump: 0.5, leaf: 8, flat: 0.4, mat: (dx, dy, ao, e, nz, wx, wy) => basaltM(K, wx * 2, wy * 2, sd, L) }); S.unlock();
        for (const [x, h, w, a, i] of [[0, 2.1, 0.3, 0.02, 0], [-0.2, 1.6, 0.22, -0.1, 1], [0.25, 1.5, 0.2, 0.15, 2], [-0.45, 1.3, 0.22, -0.25, 3], [0.45, 1.1, 0.2, 0.3, 4], [0.68, 0.55, 0.12, 0.6, 5], [-0.66, 0.6, 0.12, -0.55, 6]])
          X.prism(K, S, x * m, -0.18 - (i < 3 ? 0.06 : 0), w, w * 0.82, h * 0.8, h * 0.2, a * m, (f, q, wt, inTip) => { msM(K, q + i * 3, wt * 4, sd + i, 0.55 + 0.45 * wt, i === 2 || i === 5 ? VIO_T : null); if (f === -1) { K.M.r = Math.min(1, K.M.r * 1.12); K.M.g = Math.min(1, K.M.g * 1.1); } else if (f === 1) { K.M.r *= 0.72; K.M.g *= 0.78; K.M.b *= 0.92; } if (inTip) glowAdd(K.M, E_MS, 0.2); });
        S.unlock(); rubble(K, S, R, 4, 0.9, sd + 30, L); K.ink(S, INK[L], 0.38); } },
    /* a boulder floating where the pull is weak: its soft shadow far below, a vein of moonstone through it, its broken underside */
    floatrock: { box: v => [-1.4, -(3.0 + (v % 2) * 0.3), 1.4, 0.45], el: 'earth', hp: 3,
      paint(K, S, v, L) { const X = XK(), sd = 171 + v * 13, lift = 1.4 + (v % 2) * 0.3, cy = -lift - 0.35;
        contact(K, S, 0.75, 0.22, 0.35); contact(K, S, 0.4, 0.12, 0.3);
        X.plate(K, S, [[-0.66, cy + 0.2], [-0.4, cy + 0.6], [-0.1, cy + 0.82], [0.22, cy + 0.66], [0.48, cy + 0.5], [0.7, cy + 0.2]], [0, 0.5, -0.85], 0.06, (x, y) => { basaltM(K, x * 3, y * 3, sd, L); if (Math.abs(x + 0.05 - (y - cy) * 0.2) < 0.04) msM(K, x, y, sd, 1); }); S.unlock();
        X.lump(K, S, 0, cy - 0.05, 0.86, 0.55, { amp: 0.12, fr: 2.4, sd, bump: 0.45, leaf: 7, cut: cy + 0.35, mat: (dx, dy, ao, e, nz, wx, wy) => { regM(K, wx * 1.5, wy * 1.5, sd, L, { tone: 0.92 }); pits(K, wx, wy, sd, 4.4); const vein = Math.abs(wx * 0.9 + (wy - cy) * 0.5 + 0.1 + 0.08 * Math.sin(wy * 9)); if (vein < 0.045) { msM(K, wx, wy, sd, 1); K.M.ao *= 0.9; } } }); S.unlock();
        K.ink(S, INK[L], 0.4); } },
    /* a silver gravity ring standing on a tripod: two rings at angles about a mote of white light */
    gravring: { box: () => [-1.5, -3.2, 1.5, 0.45], el: 'cosmic', hp: 4,
      paint(K, S, v, L) { const sd = 191 + v, H = 1.9; contact(K, S, 0.9, 0.3, 0.55);
        K.rbox(S, 0, 0.05, 0.28, 0.2, 0, 0.1, 0.04, (f, u, vv) => basaltM(K, u * 3, vv * 3, sd, L)); S.unlock();
        for (const [ax, ay] of [[-0.55, 0.02], [0.55, 0.02], [0, 0.12]]) K.tube(S, [[ax, ay], [0, -0.48]], 0.05, 0.04, (t, s2) => silverM(K, t * 3, s2, sd, 0.4)); S.unlock();
        K.tube(S, [[0, -0.48], [0, -H + 0.86]], 0.05, 0.04, (t, s2) => silverM(K, t * 3, s2, sd, 0.4)); S.unlock();
        const back = (p, front) => p.filter(q => (q[1] > -H) === front);
        for (const [rx, ry, rot] of [[1.0, 0.3, 0.4 + v * 0.3], [0.85, 0.85, 0]]) { const pts = ring(0, -H, rx, ry, rot, 48); K.tube(S, pts, 0.065, 0.065, (t, s2) => { silverM(K, t * 9, s2, sd, 0.5); if (Math.abs(s2) < 0.3) glowAdd(K.M, E_SIL, 0.06); }); S.unlock(); void back; }
        K.ball(S, 0, -H, 0.12, 0.12, (dx, dy) => { const M = K.M; M.r = 0.9; M.g = 0.94; M.b = 1; M.rg = 0.2; glowAdd(M, E_SIL, 0.8); }); S.unlock();
        K.ink(S, INK[L], 0.4); } },
    /* a slender white minaret: an octagonal foot, a tapering shaft with three balconies on corbels, a pavilion and onion dome */
    minaret: { box: () => [-0.95, -6.35, 0.95, 0.45], el: 'holy', hp: 5,
      paint(K, S, v, L) { const sd = 211 + v * 5, Hm = 4.6, B3 = [0.38, 0.68, 0.98].map(u => 0.35 + (Hm - 0.35) * u);
        contact(K, S, 0.75, 0.26, 0.55);
        const prof = h => { if (h < 0.35) return 0.44; if (h > Hm + 0.05 && h < Hm + 0.42) return 0.2; if (h >= Hm + 0.42 && h < Hm + 0.5) return 0.3; if (h >= Hm + 0.5) return 0.29 * tab(ONION, (h - Hm - 0.5) / 0.62);
          let r = lerp(0.3, 0.22, (h - 0.35) / (Hm - 0.35)); for (const b of B3) { const d = h - b; if (d > -0.14 && d < 0.04) r = Math.max(r, lerp(0.2, 0.42 - (b / Hm) * 0.1, ss(-0.14, -0.02, d))); } if (h > Hm - 0.08) r = 0.3; return r; };
        K.rev(S, 0, 0, prof, 0, Hm + 1.12, { mat: (u, h) => { marbM(K, u * 2.2, h * 1.6, sd, 1); const M = K.M;
            if (B3.some(b => Math.abs(h - b - 0.02) < 0.025) || Math.abs(h - 0.33) < 0.03 || Math.abs(h - Hm - 0.46) < 0.03) { goldM(K, u * 4, h * 4, sd, 0.4); return; }
            if (h > Hm + 0.05 && h < Hm + 0.42 && Math.abs(md(u * 4.5, 1) - 0.5) < 0.32) { M.r *= 0.28; M.g *= 0.27; M.b *= 0.34; M.ao *= 0.5; M.cc = 0; }
            if (h < Hm && md(h, 0.48) < 0.02) M.ao *= 0.85; if (h > Hm + 0.5) M.cc = 0.7; } }); S.unlock();
        K.tube(S, [[0, -(Hm + 1.1)], [0, -(Hm + 1.5)]], 0.035, 0.025, (t, s2) => goldM(K, t * 3, s2, sd, 0.3)); S.unlock();
        K.ball(S, 0, -(Hm + 1.24), 0.05, 0.05, () => goldM(K, 0, 0, sd, 0.6)); S.unlock();
        const cr = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * 0.15 + i / 12 * Math.PI * 0.7; cr.push([Math.cos(a) * 0.08, -(Hm + 1.55) - Math.sin(a) * 0.08]); } K.tube(S, cr, 0.022, 0.022, () => goldM(K, 0, 0, sd, 0.6)); S.unlock();
        K.ink(S, INK[L], 0.35); } },
    /* a domed pavilion on four slim columns with cusped arches, a gold band, an onion dome */
    chhatri: { box: () => [-1.3, -4.1, 1.3, 0.5], el: 'holy', hp: 4,
      paint(K, S, v, L) { const X = XK(), sd = 231 + v * 9, base = 0.3, colH = 1.25, top = base + colH;
        contact(K, S, 1.2, 0.4, 0.55);
        K.rbox(S, 0, 0.08, 0.95, 0.42, 0, base, 0.04, (f, u, vv) => { marbM(K, u * 2, vv * 2, sd); if (f === 'f' && Math.abs(vv - 0.16) < 0.025) goldM(K, u * 4, vv, sd, 0.4); }); S.unlock();
        X.plate(K, S, [[-0.72, -base], [0.72, -base], [0.72, -top], [-0.72, -top]], [0, 1, 0], 0.01, (x, y) => { const M = K.M; M.r = 0.1; M.g = 0.1; M.b = 0.16; M.rg = 0.8; M.ao = 0.4 + 0.3 * ss(-top, -base, y); }); S.unlock();
        for (const k of [-0.68, -0.23, 0.23, 0.68]) K.rev(S, k, 0.2, h => h < base + 0.08 ? 0.1 : h > top - 0.1 ? 0.1 : 0.065, base, top, { mat: (u, h) => { marbM(K, u * 3, h * 2, sd + k * 10); if (Math.abs(h - base - 0.08) < 0.02 || Math.abs(h - top + 0.1) < 0.02) goldM(K, u * 4, h * 4, sd, 0.4); } });
        S.unlock();
        for (const k of [-0.455, 0, 0.455]) { const pts = archPts(k, 0.17, colH * 0.86, 8).map(([x, y]) => [x, y - base]); K.tube(S, pts.slice(1, -1), 0.022, 0.022, () => goldM(K, 0, 0, sd, 0.4)); } S.unlock();
        K.rbox(S, 0, 0.08, 0.86, 0.4, top, top + 0.24, 0.04, (f, u, vv) => { marbM(K, u * 2, vv * 2, sd + 1); if (f === 'f' && Math.abs(vv - top - 0.12) < 0.06 && md(u * 5, 1) < 0.18) inlayM(K, Math.floor(u * 5 + 10)); }); S.unlock();
        K.rev(S, 0, 0.08, h => 0.64 * tab(ONION, (h - top - 0.24) / 1.15), top + 0.24, top + 1.39, { mat: (u, h) => { marbM(K, u * 2.2, h * 2, sd + 2); K.M.cc = 0.7; if (Math.abs(h - top - 0.28) < 0.025) goldM(K, u * 4, h, sd, 0.3); } }); S.unlock();
        K.tube(S, [[0, -(top + 1.36)], [0, -(top + 1.72)]], 0.03, 0.02, (t, s2) => goldM(K, t * 3, s2, sd, 0.3)); S.unlock();
        K.ink(S, INK[L], 0.35); } },
    /* the great dome on its drum, arched windows round it, two small domed kiosks at its sides: a little Moon Castle in itself */
    tajdome: { box: () => [-2.0, -5.0, 2.0, 0.55], el: 'holy', hp: 6,
      paint(K, S, v, L) { const sd = 251 + v * 7, base = 0.4, drumH = 1.1, dTop = base + drumH;
        contact(K, S, 1.8, 0.55, 0.55);
        K.rbox(S, 0, 0.1, 1.6, 0.55, 0, base, 0.05, (f, u, vv) => { marbM(K, u * 2, vv * 2, sd); if (f === 'f') { if (Math.abs(vv - 0.2) < 0.025) goldM(K, u * 4, vv, sd, 0.4); else if (Math.abs(vv - 0.2) < 0.1 && Math.abs(md(u * 2, 1) - 0.5) < 0.12) inlayM(K, Math.floor(u * 2 + 9)); } }); S.unlock();
        for (const sd2 of [-1, 1]) { const kx = sd2 * 1.25; for (const k of [-0.18, 0.18]) K.rev(S, kx + k, 0.05, () => 0.05, base, base + 0.62, { mat: (u, h) => marbM(K, u * 3, h * 2, sd + 5) }); S.unlock();
          K.rbox(S, kx, 0.05, 0.3, 0.16, base + 0.62, base + 0.72, 0.03, (f, u, vv) => marbM(K, u * 3, vv * 3, sd + 6)); S.unlock();
          K.rev(S, kx, 0.05, h => 0.24 * tab(ONION, (h - base - 0.72) / 0.5), base + 0.72, base + 1.22, { mat: (u, h) => { marbM(K, u * 3, h * 3, sd + 7); K.M.cc = 0.7; } }); S.unlock(); }
        K.rev(S, 0, 0.05, h => h > dTop - 0.12 ? 1.0 : 0.95, base, dTop, { mat: (u, h) => { marbM(K, u * 1.6, h * 1.6, sd + 1); const M = K.M, wu = md(u / 0.62 + 0.5, 1) - 0.5, wz = h - base - 0.14;
            if (Math.abs(h - dTop + 0.07) < 0.025) { goldM(K, u * 4, h * 4, sd, 0.4); return; } if (inArch(wu * 0.62, wz, 0.16, drumH * 0.66)) { M.r *= 0.32; M.g *= 0.3; M.b *= 0.36; M.ao *= 0.55; M.cc = 0; if (!inArch(wu * 0.62, wz, 0.12, drumH * 0.6)) goldM(K, u * 4, h * 4, sd, 0.5); } } }); S.unlock();
        K.rev(S, 0, 0.05, h => 1.16 * tab(ONION, (h - dTop) / 2.2), dTop, dTop + 2.2, { mat: (u, h) => { marbM(K, u * 1.4, h * 1.2, sd + 2); K.M.cc = 0.75; for (const k of [-1, 0, 1]) if (Math.abs(u - k * 0.55) < 0.012 && h < dTop + 2.0) K.M.ao *= 0.85; if (Math.abs(h - dTop - 0.05) < 0.03) goldM(K, u * 4, h, sd, 0.3); } }); S.unlock();
        K.tube(S, [[0, -(dTop + 2.15)], [0, -(dTop + 2.75)]], 0.045, 0.03, (t, s2) => goldM(K, t * 3, s2, sd, 0.3)); S.unlock();
        for (const z of [2.3, 2.45]) K.ball(S, 0, -(dTop + z), 0.07, 0.07, () => goldM(K, 0, 0, sd, 0.6)); S.unlock();
        const cr = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * 0.15 + i / 12 * Math.PI * 0.7; cr.push([Math.cos(a) * 0.13, -(dTop + 2.82) - Math.sin(a) * 0.13]); } K.tube(S, cr, 0.03, 0.03, () => goldM(K, 0, 0, sd, 0.6)); S.unlock();
        K.ink(S, INK[L], 0.32); } },
    /* a marble gateway: a tall frame with a deep pointed arch, a band of inlay, corner finials with little domes */
    pishtaq: { box: () => [-1.45, -3.95, 1.45, 0.5], el: 'holy', hp: 5,
      paint(K, S, v, L) { const X = XK(), sd = 271 + v * 9, w = 1.15, h = 2.9;
        contact(K, S, 1.3, 0.42, 0.55);
        K.rbox(S, 0, 0.06, w, 0.3, 0, h, 0.05, (f, u, vv) => { marbM(K, u * 2, vv * 2, sd); const M = K.M; if (f !== 'f') return;
          const fx = Math.abs(u), inner = inArch(u, vv, w * 0.62, h * 0.78), frame = fx > w - 0.12 || vv > h - 0.12;
          if (Math.abs(fx - (w - 0.14)) < 0.02 || Math.abs(vv - (h - 0.14)) < 0.02) { goldM(K, u * 4, vv * 4, sd, 0.4); return; }
          if (!inner && vv > h - 0.45 && vv < h - 0.2 && fx < w - 0.2) { const k = Math.abs(K.vn(u * 26, vv * 9) - 0.5); if (k < 0.05) { M.r = 0.12; M.g = 0.11; M.b = 0.14; M.rg = 0.4; } else if (Math.abs(vv - (h - 0.22)) < 0.015 || Math.abs(vv - (h - 0.43)) < 0.015) goldM(K, u * 4, vv * 4, sd, 0.4); return; }
          if (inner) { const deep = inArch(u, vv, w * 0.4, h * 0.55); M.r *= deep ? 0.2 : 0.5; M.g *= deep ? 0.2 : 0.48; M.b *= deep ? 0.27 : 0.52; M.ao *= deep ? 0.45 : 0.7; M.cc = 0;
            if (!deep && Math.abs(fx - archW(w * 0.4, h * 0.55, vv)) < 0.03 && vv < h * 0.55) goldM(K, u * 4, vv * 4, sd, 0.5); if (!deep && K.vn(u * 8 + 3, vv * 8) > 0.7) M.ao *= 0.85; return; }
          if (!frame && Math.abs(Math.hypot(fx - w * 0.78, vv - h * 0.82) - 0.06) < 0.025) inlayM(K, 1); }); S.unlock();
        const ar = archPts(0, w * 0.62, h * 0.78, 10); K.tube(S, ar.slice(1, -1), 0.025, 0.025, () => goldM(K, 0, 0, sd, 0.4)); S.unlock();
        for (const sx of [-1, 1]) { K.rev(S, sx * w, 0.2, () => 0.09, h - 0.05, h + 0.32, { mat: (u, hh2) => marbM(K, u * 3, hh2 * 3, sd + 2) }); S.unlock();
          K.rev(S, sx * w, 0.2, hh2 => 0.13 * tab(ONION, (hh2 - h - 0.32) / 0.34), h + 0.32, h + 0.66, { mat: (u, hh2) => { marbM(K, u * 3, hh2 * 3, sd + 3); K.M.cc = 0.7; } }); S.unlock();
          K.tube(S, [[sx * w, -(h + 0.64)], [sx * w, -(h + 0.82)]], 0.02, 0.015, () => goldM(K, 0, 0, sd, 0.4)); S.unlock(); }
        K.ink(S, INK[L], 0.35); } },
    /* a dark cypress of the palace gardens, a flame of foliage, in a marble planter banded with gold */
    cypress: { box: v => [-0.8, -(3.55 + (v % 2) * 0.25), 0.8, 0.45], el: 'nature', hp: 3,
      paint(K, S, v, L) { const X = XK(), sd = 291 + v * 13, hgt = 2.95 + (v % 2) * 0.25;
        contact(K, S, 0.7, 0.24, 0.55);
        K.rbox(S, 0, 0.05, 0.33, 0.24, 0, 0.34, 0.04, (f, u, vv) => { marbM(K, u * 3, vv * 3, sd); if (f === 'f' && Math.abs(vv - 0.26) < 0.025) goldM(K, u * 4, vv, sd, 0.4); if (f === 't') { const M = K.M; M.r = 0.12; M.g = 0.09; M.b = 0.08; M.rg = 0.9; } }); S.unlock();
        const segs = 6; for (let i = 0; i < segs; i++) { const u0 = i / segs, u1 = (i + 1) / segs, y0 = 0.3 + (hgt - 0.3) * u0, y1 = 0.3 + (hgt - 0.3) * u1, cy = (y0 + y1) / 2, wdt = 0.44 * Math.pow(Math.sin(Math.min(1, (u0 + u1) / 2 * 1.25 + 0.12) * Math.PI * 0.86), 0.8) * (1 - u0 * 0.5) + 0.05;
          X.lump(K, S, (i % 2 ? 0.02 : -0.02), -cy, wdt, (y1 - y0) * 0.95, { amp: 0.16, fr: 4.5, sd: sd + i * 3, bump: 0.9, leaf: 15, mat: (dx, dy, ao, e, nz, wx, wy) => { cypM(K, wx * 3, wy * 2, sd + i); if (nz > 0.4) { K.M.g *= 1.15; } } }); S.unlock(); }
        K.ink(S, INK[L], 0.32); } },
    /* an octagonal marble fountain: a basin of dark still water, a gold rim, a column and a lotus spout */
    fountain: { box: () => [-1.25, -1.95, 1.25, 0.55], el: 'water', hp: 3,
      paint(K, S, v, L) { const X = XK(), sd = 311 + v * 3, R = K.R1(313 + v);
        contact(K, S, 1.15, 0.38, 0.55);
        K.rev(S, 0, 0.12, h => h > 0.24 ? 0.98 : 0.95, 0, 0.3, { top: true, mat: (u, h) => { marbM(K, u * 2, h * 2, sd); if (Math.abs(md(u / 0.74 + 0.5, 1) - 0.5) < 0.04) K.M.ao *= 0.82; if (h > 0.25) goldM(K, u * 4, h * 4, sd, 0.4); },
          capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 0.98, ey || 0); if (r > 0.9) { goldM(K, x * 4, 0, sd, 0.4); return; } waterM(K); if (Math.abs(r - 0.52) < 0.02 || Math.abs(r - 0.3) < 0.015) glowAdd(K.M, E_SIL, 0.12); } }); S.unlock();
        K.rev(S, 0, 0.12, h => h < 0.4 ? 0.12 : h < 0.48 ? 0.17 : 0.08, 0.28, 0.88, { mat: (u, h) => { marbM(K, u * 3, h * 3, sd + 1); if (Math.abs(h - 0.44) < 0.03) goldM(K, u * 4, h * 4, sd, 0.4); } }); S.unlock();
        for (let i = 0; i < 6; i++) { const a = -Math.PI + (i + 0.5) / 6 * Math.PI, px = Math.cos(a) * 0.14, py = -0.9 + Math.sin(a) * 0.05; K.tube(S, [[px, py], [px * 2.2, py - 0.2]], 0.06, 0.025, (t, s2) => { const M = K.M; M.r = 0.96; M.g = 0.88; M.b = 0.9; M.rg = 0.4; M.cc = 0.4; glowAdd(M, [1, 0.8, 0.9], 0.04); }); } S.unlock();
        void R; K.ink(S, INK[L], 0.35); } },
    /* a marble lattice screen under a cusped arch: hexagons pierced through, a gold edge round the lattice */
    jali: { box: () => [-1.1, -2.7, 1.1, 0.45], el: 'holy', hp: 3,
      paint(K, S, v, L) { const X = XK(), sd = 331 + v * 5, w = 0.9, h = 2.2;
        contact(K, S, 1.0, 0.3, 0.55);
        K.rbox(S, 0, 0.06, w + 0.04, 0.22, 0, 0.14, 0.03, (f, u, vv) => marbM(K, u * 3, vv * 3, sd + 3)); S.unlock();
        X.plate(K, S, archPts(0, w, h, 14).map(([x, y]) => [x, y - 0.12]), [0, 1, 0.08], 0.05, (x, y) => { marbM(K, x * 2, y * 2, sd); const z = -y - 0.12, M = K.M;
          if (inArch(x, z - 0.12, w * 0.8, h * 0.86)) { const gy = (z - 0.12) / 0.17, ry = Math.round(gy), gx = (x - (md(ry, 2) ? 0.085 : 0)) / 0.17, rx = Math.round(gx), d = Math.hypot((gx - rx) * 0.17, (gy - ry) * 0.17 * 1.1);
            if (d < 0.055) { M.r = 0.05; M.g = 0.05; M.b = 0.09; M.rg = 0.9; M.ao = 0.35; M.cc = 0; } else if (d < 0.07) M.ao *= 0.75; }
          else if (Math.abs(x) < archW(w * 0.8, h * 0.86, z - 0.12) + 0.04 && z > 0.1 && z < h) goldM(K, x * 4, z * 4, sd, 0.4); }); S.unlock();
        K.ink(S, INK[L], 0.35); } },
    /* a pierced brass lantern on a slim marble post, its glass glowing gold through the holes */
    moonlantern: { box: () => [-0.62, -2.75, 0.62, 0.45], el: 'fire', hp: 2,
      paint(K, S, v, L) { const sd = 351 + v * 3; contact(K, S, 0.5, 0.18, 0.55);
        K.rbox(S, 0, 0.04, 0.2, 0.14, 0, 0.14, 0.03, (f, u, vv) => marbM(K, u * 3, vv * 3, sd)); S.unlock();
        K.rbox(S, 0, 0.04, 0.12, 0.1, 0.14, 1.42, 0.03, (f, u, vv) => { marbM(K, u * 3, vv * 2, sd + 1); if (f === 'f' && (Math.abs(vv - 1.3) < 0.02 || Math.abs(vv - 0.3) < 0.02)) goldM(K, u * 4, vv, sd, 0.4); }); S.unlock();
        K.rev(S, 0, 0.04, h => { const t = (h - 1.44) / 0.78; return t < 0.08 ? 0.2 : t < 0.55 ? lerp(0.26, 0.31, t / 0.55) : 0.31 * tab(ONION, (t - 0.55) / 0.45) + 0.01; }, 1.44, 2.22, { mat: (u, h) => { K.brass(u * 3, h * 3, K.M.ao, sd, 0.35); const t = (h - 1.44) / 0.78;
            if (t > 0.12 && t < 0.55) { const hx = md(u * 9 + (Math.floor(t * 8) % 2) * 0.5, 1) - 0.5, hy = md(t * 8, 1) - 0.5; if (Math.hypot(hx, hy) < 0.2) { const M = K.M; M.mt = 0; M.r = 1; M.g = 0.82; M.b = 0.45; M.rg = 0.3; glowAdd(M, E_GOLD, 0.9); } } } }); S.unlock();
        K.tube(S, [[0, -2.2], [0, -2.48]], 0.03, 0.02, (t, s2) => K.brass(t, s2, 1, sd, 0.5)); S.unlock();
        K.ink(S, INK[L], 0.35); } },
  };
  const KINDS = ['moonrock', 'obelisk', 'geodecleft', 'moonspire', 'moonstone', 'floatrock', 'gravring', 'minaret', 'chhatri', 'tajdome', 'pishtaq', 'cypress', 'fountain', 'jali', 'moonlantern'];

  /* ======================= the cache and the drawing ======================= */
  const CACHE = new Map(); let BASE = 0, budT = 0, budMs = 0; const CAP = 80, TCAP = 96;
  function paint(name, v, P, L) { const B = BP(); if (!B) return null; const K = B.kit, D = DEF[name]; if (!D) return null; const b = D.box(v), t0 = now(); let S = null;
    try { S = K.surface(b[0], b[1], b[2], b[3], P); lit(K, L, () => { D.paint(K, S, v, L); S.unlock(); }); } catch (e) { if (typeof console !== 'undefined') console.warn('MOON_PROPS', name, e); if (S) S.cv.width = S.cv.height = 1; return null; }
    const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1;
    const ms = now() - t0; STATS.painted++; STATS.paintMs += ms; budMs += ms; return { cv, ax: S.ax, ay: S.ay, P }; }
  function sprite(name, v, P, force, L) { if (!DEF[name] || !BP()) return null; L = L || 'ash'; P = Math.max(8, Math.min(CAP, Math.round(P || BASE || 48))); const key = name + '|' + v + '|' + L + '|' + P; let s = CACHE.get(key); if (s) return s;
    const t = now(); if (t - budT > 30) { budT = t; budMs = 0; } if (!force && budMs > 12) return null;
    s = paint(name, v, P, L); if (s) { if (CACHE.size > 160) release(true); CACHE.set(key, s); } return s; }
  const qP = P => Math.max(8, Math.round(Math.exp(Math.round(Math.log(P) * 10) / 10)));
  function pic(c, name, v, T, L, sc) { let P = Math.min(CAP, qP(T * (sc || 1) * kOf(c) * DRAWK.world)); if (BASE && P <= BASE * 1.1 && P >= BASE * 0.5) P = BASE;
    let s = sprite(name, v, P, false, L); if (!s) { const pre = name + '|' + v + '|' + L + '|'; for (const [k, s2] of CACHE) if (k.startsWith(pre)) { s = s2; break; } } if (!s) STATS.misses++; return s; }
  const put = (c, s, Xs, Ys, T, sx, sy, rot) => { const f = T / s.P; c.save(); c.translate(Xs, Ys); if (rot) c.rotate(rot); if ((sx || 1) !== 1 || (sy || 1) !== 1) c.scale(sx || 1, sy || 1); c.drawImage(s.cv, -s.ax * f, -s.ay * f, s.cv.width * f, s.cv.height * f); c.restore(); STATS.draws++; };
  // a piece of a trial or a prop at a screen spot (its feet), T the tile in px: false when it could not be drawn (the caller draws its old 2D)
  function piece(c, name, v, Xs, Ys, T, o) { if (off() || !DEF[name]) return false; o = o || {}; const L = o.L || (LIVE && LIVE.L) || 'ash', s = pic(c, name, v, T, L) || sprite(name, v, BASE || qP(T * kOf(c)), true, L); if (!s) return false;   /* (not warmed in this size or land: painted now, once, rather than the old 2D for a frame) */ c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha; put(c, s, Xs, Ys, T * (o.s || 1), (o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1, o.rot); c.restore(); STATS.pieces++; return true; }

  /* ======================= textures that wrap (the lands) ======================= */
  const TEX = new Map(); let FA = 1, GK = null, TBASE = 0;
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
  // the field materials (periodic noise: they repeat with the texture)
  function regT(x, y, sd, L, tone) { const M = GK.M, g = wn(x, y, 0.8, sd) * 0.5 + wn(x, y, 2.2, sd + 1) * 0.3 + wn(x, y, 7, sd + 2) * 0.2, f = wn(x, y, 22, sd + 3), sp = wn(x, y, 40, sd + 4), c = REGC[L] || REGC.ash, t = (tone || 1) * (0.82 + 0.3 * g + 0.06 * (f - 0.5));
    M.r = c[0] * t; M.g = c[1] * t; M.b = c[2] * t; M.rg = 0.9; if (sp > 0.8) { M.r *= 1.16; M.g *= 1.16; M.b *= 1.18; } return g; }
  function marbleT(x, y, sd, tint, vc, f) { const M = GK.M, k = f || 1, w = wn(x, y, 0.6 * k, sd) * 0.5 + wn(x, y, 1.7 * k, sd + 1) * 0.3 + wn(x, y, 4 * k, sd + 5) * 0.2, x2 = x + 0.8 * wn(x, y, 0.9 * k, sd + 6), y2 = y + 0.8 * wn(x, y, 0.9 * k, sd + 7);
    const n = wn(x2, y2, 1.2 * k, sd + 2) * 0.55 + wn(x2, y2, 2.6 * k, sd + 3) * 0.3 + wn(x2, y2, 6 * k, sd + 8) * 0.15, vein = ss(0.022, 0.0, Math.abs(n - 0.5)) * ss(0.3, 0.62, wn(x, y, 0.8 * k, sd + 9)) * 0.8 + ss(0.008, 0.0, Math.abs(wn(x2 * 1.3, y2 * 1.3, 5 * k, sd + 4) - 0.5)) * 0.3;
    M.r = lerp(tint[0] * (0.92 + 0.1 * w), vc[0], vein); M.g = lerp(tint[1] * (0.92 + 0.1 * w), vc[1], vein); M.b = lerp(tint[2] * (0.92 + 0.1 * w), vc[2], vein); M.rg = 0.16; M.cc = 0.55; return vein; }
  const MARB_C = [[0.95, 0.94, 0.91], [0.66, 0.62, 0.56]];
  function goldT(x, y, sd) { const M = GK.M, s = wn(x, y, 6, sd); M.mt = 1; M.fr = 0.92 + 0.08 * s; M.fg = 0.7 + 0.08 * s; M.fb = 0.3 + 0.06 * s; M.rg = 0.2 + 0.1 * s; M.r = M.g = M.b = 0; }
  function silverT(x, y, sd) { const M = GK.M, s = wn(x, y, 6, sd); M.mt = 1; M.fr = 0.8 + 0.1 * s; M.fg = 0.83 + 0.1 * s; M.fb = 0.9 + 0.08 * s; M.rg = 0.2 + 0.1 * s; M.r = M.g = M.b = 0; }
  // craters laid in a jittered grid (period p tiles, cell c): the nearest crater's (dist / radius, its seed) at x, y
  function craterAt(x, y, cell, n, sd, prob) { let best = 9, bs = 0; const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = gx + i, cy = gy + j, wx = md(cx, n), wy = md(cy, n); if (hh(wx, wy, sd) > prob) continue;
      const px = (cx + 0.2 + 0.6 * hh(wx, wy, sd + 1)) * cell, py = (cy + 0.2 + 0.6 * hh(wx, wy, sd + 2)) * cell, r = cell * (0.18 + 0.3 * hh(wx, wy, sd + 3)), d = Math.hypot(x - px, (y - py) * 1.0) / r; if (d < best) { best = d; bs = hh(wx, wy, sd + 4); } }
    return [best, bs]; }
  // a crater's height profile at d (its distance / radius): the bowl, the raised rim, the ejecta's fall off
  const crH = d => d < 1 ? -0.07 * (1 - d * d) + 0.03 * ss(0.6, 1, d) : 0.03 * Math.exp(-(d - 1) * (d - 1) / 0.05);
  /* ---- the floors (x, y in tiles inside the FN-square; mode 0 the height, 1 the material) ---- */
  // the Mare of Ash: grey regolith, craters of three sizes (bowls shadowed, rims lit, pale ejecta), ash ripples drifted by the pull,
  // hairline fractures, a little moonstone grit glinting
  function ashFloor(x, y, mode) { const M = GK.M, [d1, s1] = craterAt(x, y, 2, 3, 101, 0.45), [d2] = craterAt(x, y, 0.75, 8, 111, 0.22), [d3, s3] = craterAt(x, y, 6, 1, 121, 1.0);
    const rip = Math.sin((x * 0.5 + y) * 9 + pvn(x * 1.5, y * 1.5, 9, 131) * 7) * ss(0.45, 0.7, pvn(x * 0.5, y * 0.5, 3, 133)), crack = ss(0.016, 0.003, Math.abs(pvn(x * 1.5, y * 1.5, 9, 135) - 0.5)) * ss(0.58, 0.68, pvn(x * 5 / 6, y * 5 / 6, 5, 137));
    const big = d3 < 1.6 ? d3 / (0.5 + s3 * 0.2) : 9;
    let h = crH(d1) * 0.8 + crH(d2) * 0.3 + (big < 2 ? crH(big) * 1.6 : 0) + 0.006 * rip - 0.012 * crack + 0.003 * pvn(x * 12, y * 12, 72, 139);
    if (!mode) return h;
    const g = regT(x * 0.7, y * 0.7, 141, 'ash'); void g;
    const ej = Math.max(d1 > 1 && d1 < 2.2 ? (1 - (d1 - 1) / 1.2) * (0.35 + 0.65 * ss(0.4, 0.75, pvn(x * 5, y * 5, 30, 147 + Math.floor(s1 * 3)))) : 0, big > 1 && big < 2.4 ? (1 - (big - 1) / 1.4) * 0.8 : 0);
    if (ej > 0) { const k = 1 + 0.18 * ej; M.r *= k; M.g *= k; M.b *= k * 1.02; }
    if (d1 < 0.8 || d2 < 0.8) { M.r *= 0.9; M.g *= 0.9; M.b *= 0.94; }
    if (rip > 0.6) { M.r *= 1.04; M.g *= 1.04; M.b *= 1.05; }
    if (crack > 0.2) M.ao *= 1 - crack * 0.6;
    const ch = pvn(x * 9, y * 9, 54, 143); if (ch > 0.9 && pvn(x, y, 6, 145) > 0.62) { M.r = 0.66; M.g = 0.78; M.b = 0.96; M.rg = 0.15; M.cc = 0.8; glowAdd(M, E_MS, 0.12); }
    return h; }
  // the Hollow Shafts: dark violet cavern stone broken into natural slabs (a cell per slab), the fissures between them lined with
  // moonstone glowing faintly, crystal chips set in the stone, a sheen of damp
  function deepFloor(x, y, mode) { const M = GK.M, cell = 1.5, n = 4, gx = Math.floor(x / cell), gy = Math.floor(y / cell); let d1 = 9, d2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = gx + i, cy = gy + j, wx = md(cx, n), wy = md(cy, n), px = (cx + 0.15 + 0.7 * hh(wx, wy, 201)) * cell, py = (cy + 0.15 + 0.7 * hh(wx, wy, 202)) * cell, d = Math.hypot(x - px, y - py); if (d < d1) { d2 = d1; d1 = d; id = wx + wy * 7; } else if (d < d2) d2 = d; }
    const edge = d2 - d1, fis = ss(0.09, 0.03, edge), crack = ss(0.015, 0.003, Math.abs(pvn(x * 2, y * 2, 12, 205) - 0.5)) * ss(0.6, 0.7, pvn(x, y, 6, 207));
    let h = 0.025 * ss(0.03, 0.16, edge) + 0.004 * pvn(x * 8, y * 8, 48, 209) - 0.01 * crack; if (!mode) return h;
    const tone = 0.85 + 0.25 * hh(id, 3, 211); regT(x * 0.8, y * 0.8, 213, 'deep', tone); M.rg = 0.6; M.cc = 0.15;
    if (fis > 0.02) { const k = fis; M.r = lerp(M.r, 0.18, k); M.g = lerp(M.g, 0.2, k); M.b = lerp(M.b, 0.42, k); M.rg = lerp(M.rg, 0.2, k); M.cc = lerp(M.cc, 0.9, k); glowAdd(M, E_MS, 0.14 * k * (0.6 + 0.4 * pvn(x * 1.5, y * 1.5, 9, 215))); }
    if (crack > 0.2) M.ao *= 1 - crack * 0.5;
    const ch = pvn(x * 9, y * 9, 54, 217); if (ch > 0.91 && edge > 0.2 && pvn(x, y, 6, 218) > 0.5) { M.r = 0.62; M.g = 0.7; M.b = 0.98; M.rg = 0.1; M.cc = 0.9; glowAdd(M, hh(Math.floor(x * 7), Math.floor(y * 7), 219) < 0.5 ? E_VIO : E_MS, 0.16); }
    return h; }
  // the Moon Castle: white marble slabs (2 x 2), polished; gold lines in the joints; at every crossing an eight-pointed star of
  // pietra dura (carnelian, jade, lapis) ringed in gold; soft grey veins
  function castleFloor(x, y, mode) { const M = GK.M, pi = Math.floor(x / 2), pj = Math.floor(y / 2), fx = x - pi * 2, fy = y - pj * 2, sid = md(pi, 3) + md(pj, 3) * 3;
    const dj = Math.min(fx, 2 - fx, fy, 2 - fy), strip = ss(0.026, 0.016, dj), qx = fx > 1 ? 2 - fx : fx, qy = fy > 1 ? 2 - fy : fy, cr = Math.hypot(qx, qy), an = Math.atan2(qy, qx);
    const starR = 0.3 * (0.62 + 0.38 * Math.abs(Math.cos(an * 4 / 2 * 2))), star = ss(starR + 0.01, starR - 0.01, cr), starE = ss(starR + 0.035, starR + 0.015, cr) * (1 - star), core = ss(0.1, 0.08, cr);
    let h = 0.02 * ss(0.02, 0.06, dj) + 0.002 * pvn(x * 10, y * 10, 60, 311); if (strip > 0.5 || starE > 0.5) h = 0.014; if (star > 0.5) h = 0.017;
    if (!mode) return h;
    if (strip > 0.5 || starE > 0.5) { goldT(x, y, 313); return h; }
    if (star > 0.5) { const seg = Math.floor(md(an / TAU * 16 + 0.5, 4)), c = core > 0.5 ? STONES[2] : STONES[seg % 2]; M.r = c[0]; M.g = c[1]; M.b = c[2]; M.rg = 0.12; M.cc = 0.9; if (core > 0.5) glowAdd(M, [0.4, 0.5, 1], 0.05); return h; }
    marbleT(x * 0.7 + sid, y * 0.7, 315 + sid, [0.95 * (0.96 + 0.06 * hh(sid, 1, 317)), 0.94, 0.9], [0.62, 0.6, 0.6]); M.rg = 0.12; M.cc = 0.8; M.ao *= 0.8 + 0.2 * ss(0.02, 0.07, dj);
    return h; }
  /* ---- the walls' faces (x across, y down 0..h; mode as above) ---- */
  // the Mare's: a crater wall of layered regolith, boulders half buried in it, a crust at its top
  function ashBank(L) { return (x, y, mode) => { const M = GK.M, lay = md(y * 9 + pvn(x * 1.5, y, WN * 1.5, 501) * 1.6, 1), crust = y < 0.06, bl = pvn(x * 3, y * 4, WN * 3, 503), boulder = ss(0.7, 0.76, bl);
    const h = crust ? 0.03 : 0.012 * ss(0.3, 0.1, Math.abs(lay - 0.5)) + 0.03 * boulder * Math.sqrt(Math.max(0, bl - 0.7) * 4) + 0.004 * pvn(x * 14, y * 14, WN * 14, 505); if (!mode) return h;
    regT(x, y * 2, 507, L, crust ? 1.1 : 0.86 - 0.12 * y); if (boulder > 0.3) { M.r *= 1.08; M.g *= 1.08; M.b *= 1.1; } if (Math.abs(lay - 0.5) > 0.42) M.ao *= 0.8;
    if (L === 'deep') { const v = ss(0.015, 0.003, Math.abs(pvn(x * 1.25, y * 2.4, 5, 509) - 0.5)); if (v > 0.1) { M.r = lerp(M.r, 0.6, v); M.g = lerp(M.g, 0.72, v); M.b = lerp(M.b, 0.98, v); M.cc = v; glowAdd(M, E_MS, 0.3 * v); } }
    M.ao *= 0.6 + 0.4 * ss(0.55, 0.0, y); return h; }; }
  // the Castle's: white marble, a deep pointed niche in every tile, a gold band and a dark line under its coping, inlay flowers
  function castleBank() { return (x, y, mode) => { const M = GK.M, fx = md(x, 1) - 0.5, z = 0.55 - y, ni = inArch(fx, z - 0.05, 0.26, 0.4), cop = y < 0.05, band = y > 0.06 && y < 0.075;
    const h = cop ? 0.03 : ni ? -0.02 : band ? 0.006 : 0.0; if (!mode) return h;
    marbleT(x, y * 2, 521, MARB_C[0], MARB_C[1]); if (band) { goldT(x, y, 523); return h; }
    if (ni) { M.r *= 0.6; M.g *= 0.58; M.b *= 0.62; M.ao *= 0.5 + 0.4 * ss(0, 0.3, z - 0.05); M.cc = 0; return h; }
    if (Math.abs(Math.abs(fx) - archW(0.29, 0.44, z - 0.03)) < 0.018 && z > 0.05 && z < 0.47) { goldT(x, y, 525); return h; }
    const fl = Math.hypot(fx, (z - 0.5) * 1.4); if (fl < 0.03) { const c = STONES[0]; M.r = c[0]; M.g = c[1]; M.b = c[2]; M.cc = 0.9; } else if (fl < 0.06 && Math.abs(Math.atan2(z - 0.5, fx)) < 2.4) { const c = STONES[1]; M.r = c[0]; M.g = c[1]; M.b = c[2]; M.cc = 0.9; }
    M.ao *= 0.75 + 0.25 * ss(0.55, 0.3, y); return h; }; }
  // the wall tops: regolith rubble / marble coping slabs
  function ashRoof(L) { return (x, y, mode) => { const [d] = craterAt(x, y, 1, WN, 601, 0.4), h = 0.02 * pvn(x * 3, y * 3, WN * 3, 603) + crH(d) * 0.4; if (!mode) return h; regT(x, y, 605, L, 0.95); return h; }; }
  function castleRoof() { return (x, y, mode) => { const pj = Math.floor(y / 0.5), fy = y - pj * 0.5, gap = ss(0.02, 0.008, Math.min(fy, 0.5 - fy)), h = 0.015 * (1 - gap); if (!mode) return h; marbleT(x, y, 611, MARB_C[0], MARB_C[1]); if (gap > 0.5) goldT(x, y, 613); return h; }; }
  // the island's edge over the void: the floor's crust, then the island's underside: strata of regolith breaking into boulders and
  // crumbling away (Shafts: veins of moonstone glowing in it; Castle: a marble ledge, a gold band, then rough foundation stone)
  function ashCliff(L) { return (x, y, mode) => { const M = GK.M, lip = y < 0.09, tear = 0.62 + 0.25 * pvn(x * 2, 0.5, WN * 2, 701) + 0.12 * pvn(x * 7, 0.5, WN * 7, 703), lay = md(y * 7 + pvn(x * 2, y * 2, WN * 2, 705) * 1.2, 1), bl = pvn(x * 4, y * 3, WN * 4, 707);
    const h = lip ? 0.035 : 0.014 * ss(0.3, 0.1, Math.abs(lay - 0.5)) + 0.025 * ss(0.62, 0.8, bl); if (!mode) return h;
    if (lip) { regT(x, y, 709, L, 1.08); return h; }
    FA = ss(tear + 0.06, tear - 0.08, y + 0.15 * ss(0.6, 0.85, bl) * (y > tear - 0.2 ? 1 : 0));
    regT(x, y * 2, 711, L, 0.85); M.ao *= (0.78 + 0.22 * ss(0.3, 0.6, Math.abs(lay - 0.5))) * (1 - 0.5 * ss(0.2, 1.0, y));
    if (L === 'deep') { const v = ss(0.02, 0.004, Math.abs(pvn(x * 1.5, y * 2, 6, 713) - 0.5)); if (v > 0.1) { M.r = lerp(M.r, 0.6, v); M.g = lerp(M.g, 0.7, v); M.b = lerp(M.b, 1, v); M.cc = v; glowAdd(M, E_MS, 0.35 * v); } }
    else if (y > tear - 0.25) glowAdd(M, E_SIL, 0.03 * ss(tear - 0.25, tear, y));
    return h; }; }
  function castleCliff() { return (x, y, mode) => { const M = GK.M, lip = y < 0.1, band = y >= 0.1 && y < 0.14, tear = 0.62 + 0.22 * pvn(x * 2, 0.5, WN * 2, 721) + 0.1 * pvn(x * 6, 0.5, WN * 6, 723), bk = md(y * 5, 1), course = Math.min(bk, 1 - bk) < 0.06 || Math.abs(md(x * 1.5 + Math.floor(y * 5) * 0.5, 1) - 0.5) > 0.47;
    const h = lip ? 0.04 : band ? 0.02 : course ? 0.0 : 0.015; if (!mode) return h;
    if (lip) { marbleT(x, y, 725, MARB_C[0], MARB_C[1]); return h; } if (band) { goldT(x, y, 727); return h; }
    FA = ss(tear + 0.06, tear - 0.08, y); marbleT(x, y, 729, [0.78, 0.76, 0.74], [0.5, 0.48, 0.46]); M.rg = 0.6; M.cc = 0.1; if (course) M.ao *= 0.6; M.ao *= 1 - 0.45 * ss(0.2, 1, y); return h; }; }
  // the bridges: a floating slab of basalt per tile, a thin gap of void between them, a moonstone rune glowing on every other one
  // (the Castle: a marble causeway, gold-edged, an inlay star in each tile)
  function slabBridge(L) { return (x, y, mode) => { const M = GK.M, fx = md(x, 1), gap = ss(0.06, 0.03, Math.min(fx, 1 - fx)), edge = ss(0.1, 0.05, Math.min(y, 1 - y)), rr = Math.hypot(fx - 0.5, y - 0.5), rune = md(Math.floor(x), 2) === 0 && rr < 0.17 && Math.hypot(fx - 0.56, y - 0.47) > 0.135;   // (a crescent cut in every other slab, lit moonstone)
    const h = 0.03 * (1 - gap) - 0.008 * edge - (rune ? 0.006 : 0) + 0.003 * pvn(x * 9, y * 9, 18, 801); if (!mode) return h;
    if (gap > 0.6) { FA = 1 - gap; } basaltM(GK, x * 2, y * 2, 803, L); M.rg = 0.5; if (edge > 0.3) { M.r *= 1.2; M.g *= 1.2; M.b *= 1.25; } if (rune) { M.r = 0.62; M.g = 0.76; M.b = 1.0; M.rg = 0.1; M.cc = 0.9; glowAdd(M, L === 'deep' ? E_VIO : E_MS, 0.45); } return h; }; }
  function marbleBridge() { return (x, y, mode) => { const M = GK.M, fx = md(x, 1), edge = Math.min(y, 1 - y), strip = ss(0.1, 0.09, edge) - ss(0.07, 0.06, edge), cr = Math.hypot(fx - 0.5, y - 0.5), an = Math.atan2(y - 0.5, fx - 0.5), sr = 0.16 * (0.62 + 0.38 * Math.abs(Math.cos(an * 4))), star = ss(sr + 0.01, sr - 0.01, cr), joint = ss(0.02, 0.008, Math.min(fx, 1 - fx));
    const h = 0.02 * (1 - joint) + (strip > 0.5 ? -0.004 : 0) + (star > 0.5 ? 0.004 : 0) + (edge < 0.06 ? 0.01 : 0); if (!mode) return h;
    if (strip > 0.5) { goldT(x, y, 821); return h; } if (star > 0.5) { const c = STONES[cr < 0.06 ? 2 : Math.floor(md(an / TAU * 16 + 0.5, 2))]; M.r = c[0]; M.g = c[1]; M.b = c[2]; M.rg = 0.12; M.cc = 0.9; return h; }
    marbleT(x, y, 823, MARB_C[0], MARB_C[1]); if (joint > 0.4) M.ao *= 0.6; return h; }; }
  // its underside over the drop: the slab's thickness, then a soft shadow fading away (the Castle: corbelled marble)
  function slabUnder(L) { return (x, y, mode) => { const M = GK.M; if (y > 0.34) { FA = 0; return 0; } const fx = md(x, 1), gap = ss(0.06, 0.03, Math.min(fx, 1 - fx)), h = 0.01 * pvn(x * 6, y * 6, 12, 831); if (!mode) return h;
    if (L === 'castle') { marbleT(x, y, 833, [0.8, 0.78, 0.76], [0.5, 0.48, 0.46]); M.ao *= 1 - 0.5 * ss(0.05, 0.34, y); FA = ss(0.34, 0.24, y); return h; }
    FA = ss(0.34, 0.2, y) * (1 - gap); basaltM(GK, x * 2, y * 3, 835, L); M.ao *= 0.8 - 0.4 * ss(0.05, 0.3, y); return h; }; }
  const TDEF = {};
  for (const L of ['ash', 'deep', 'castle']) { const c = L === 'castle';
    TDEF['floor:' + L] = { w: FN, h: FN, L, fn: () => (L === 'ash' ? ashFloor : L === 'deep' ? deepFloor : castleFloor), o: { wrap: true, wrapY: true, bump: L === 'ash' ? 2.6 : 2.0 } };
    TDEF['bank:' + L] = { w: WN, h: 0.55, L, fn: () => (c ? castleBank() : ashBank(L)), o: { wrap: true, face: true, bump: 2.2 } };
    TDEF['roof:' + L] = { w: WN, h: WN, L, fn: () => (c ? castleRoof() : ashRoof(L)), o: { wrap: true, wrapY: true, bump: 1.4 } };
    TDEF['cliff:' + L] = { w: WN, h: 1.25, L, fn: () => (c ? castleCliff() : ashCliff(L)), o: { wrap: true, face: true, bump: 2.0 } };
    TDEF['bridge:' + L] = { w: 2, h: 1, L, fn: () => (c ? marbleBridge() : slabBridge(L)), o: { wrap: true, bump: 1.6 } };
    TDEF['bunder:' + L] = { w: 2, h: 0.4, L, fn: () => slabUnder(L), o: { wrap: true, face: true } };
    // (the arenas' floor grain: the land's ground without its joints, laid over a fight's own floor, 20zi4)
    TDEF['grain:' + L] = { w: FN, h: FN, L, fn: () => (x, y, mode) => { if (L === 'ash') { const [d] = craterAt(x, y, 0.75, 8, 151, 0.4); if (!mode) return crH(d) * 0.4 + 0.004 * pvn(x * 6, y * 6, 36, 153); regT(x * 0.7, y * 0.7, 155, 'ash'); return 0; }
      if (!mode) return 0.004 * pvn(x * 6, y * 6, 36, 251); if (L === 'deep') { regT(x * 0.8, y * 0.8, 253, 'deep'); GK.M.rg = 0.5; } else { marbleT(x * 0.8, y * 0.8, 253, MARB_C[0], MARB_C[1]); GK.M.rg = 0.3; } return 0; }, o: { wrap: true, wrapY: true, bump: 2 } }; }
  function texJobs(name, P) { const B = BP(), D = TDEF[name]; if (!B || !D) return []; P = Math.max(8, Math.min(TCAP, Math.round(P))); const key = name + '|' + P; if (TEX.has(key)) return [];
    const K = B.kit; let F = null, t0 = 0; const run = f => () => { if (TEX.has(key)) return; try { GK = K; DOM = D.w; lit(K, D.L, f); } catch (e) { F = null; } GK = null; }, jobs = [];
    jobs.push(run(() => { t0 = now(); F = fieldBegin(K, D.w, D.h, P, D.fn(), D.o); }));
    const H = Math.ceil(D.h * P), n = Math.max(1, Math.ceil(D.w * P * H / 24000)), band2 = Math.ceil(H / n);
    for (let i = 0; i < n; i++) jobs.push(run(() => { if (F) F.heights(i * band2, (i + 1) * band2); }));
    for (let i = 0; i < n; i++) jobs.push(run(() => { if (F) F.shade(i * band2, (i + 1) * band2); }));
    jobs.push(run(() => { if (!F) return; const cv = F.finish(); F = null; if (!texOK(name, cv)) return; TEX.set(key, { cv, P }); STATS.tex++; STATS.texMs += now() - t0; }));
    return jobs; }
  function tex(name, P) { const B = BP(), D = TDEF[name]; if (!B || !D) return null; P = Math.max(8, Math.min(TCAP, Math.round(P))); const key = name + '|' + P; let t = TEX.get(key); if (t) return t;
    if (TBASE) { const t2 = TEX.get(name + '|' + TBASE); if (t2) return t2; }
    const t0 = now(), K = B.kit; let cv = null; try { GK = K; DOM = D.w; lit(K, D.L, () => { const F = fieldBegin(K, D.w, D.h, P, D.fn(), D.o); F.heights(0, F.Hh); F.shade(0, F.Hh); cv = F.finish(); }); } catch (e) { if (typeof console !== 'undefined') console.warn('MOON_PROPS tex', name, e); cv = null; } GK = null;
    if (!cv || !texOK(name, cv)) return null; t = { cv, P }; TEX.set(key, t); STATS.tex++; STATS.texMs += now() - t0; return t; }
  const EMPTY = {};
  const texOK = (name, cv) => { if (!/^(floor|roof|bank)/.test(name)) return true; try { const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data; if (d[3] > 0) return true; } catch (e) { return true; } STATS.empty++; EMPTY[name] = (EMPTY[name] || 0) + 1; return EMPTY[name] > 2; };

  /* ======================= the lands: each biome's own floor, walls, wall tops, cliffs, bridges ======================= */
  // world-space washes (continuous across tiles): soft pools of the land's light laid over the floor (earthshine and the sun's
  // glare; moonstone glow and violet dark; moonlight and the black sun's gold)
  const WASH = { mare: [['20,24,44', 0.12, 0.32], ['150,190,255', 0.05, 0.46]], shafts: [['10,8,30', 0.14, 0.32], ['150,180,255', 0.07, 0.5]], innertide: [['20,28,56', 0.06, 0.28], ['255,224,160', 0.05, 0.4]] };
  const EDGE = { mare: ['6,8,18', 0.5], shafts: ['8,6,24', 0.55], innertide: ['30,34,60', 0.35] };
  function washes(c, X, Y, T, x, y, list) { const G = 3.4;
    for (let gy = Math.floor((y - 3) / G); gy <= Math.floor((y + 4) / G); gy++) for (let gx = Math.floor((x - 3) / G); gx <= Math.floor((x + 4) / G); gx++) { const kind = hh(gx, gy, 141); let col = null, a = 0;
      for (const [cc, aa, upto] of list) if (kind < upto) { col = cc; a = aa * (0.7 + 0.6 * hh(gx, gy, 143)); break; } if (!col) continue;
      const cx = (gx + hh(gx, gy, 153)) * G, cy = (gy + hh(gx, gy, 159)) * G, rr = 1 + hh(gx, gy, 161) * 1.9; if (cx + rr < x || cx - rr > x + 1 || cy + rr * 0.8 < y || cy - rr * 0.8 > y + 1) continue;
      const px = X + (cx - x) * T, py = Y + (cy - y) * T; c.save(); c.translate(px, py); c.scale(1, 0.75); const g = c.createRadialGradient(0, 0, 0, 0, 0, rr * T); g.addColorStop(0, `rgba(${col},${a.toFixed(3)})`); g.addColorStop(0.6, `rgba(${col},${(a * 0.5).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rr * T, 0, TAU); c.fill(); c.restore(); } }
  function landFloor(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, h, h2, x, y, lw, gN, gS, gW, gE, isWall) { const t = tex('floor:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.save(); c.beginPath(); c.rect(X, Y, T, T); c.clip();
    c.drawImage(t.cv, md(x, FN) * P, md(y, FN) * P, P, P, X, Y, T + 0.02, T + 0.02); STATS.land++;
    washes(c, X, Y, T, x, y, WASH[bio]);
    const ec = EDGE[bio][0], ea = EDGE[bio][1];
    if (typeof isWall === 'function' && isWall(x, y - 1)) { const g = c.createLinearGradient(0, Y, 0, Y + T * 0.55); g.addColorStop(0, `rgba(${ec},${ea})`); g.addColorStop(0.5, `rgba(${ec},${ea * 0.3})`); g.addColorStop(1, `rgba(${ec},0)`); c.fillStyle = g; c.fillRect(X, Y, T, T * 0.55); }
    const side = (x0, y0, x1, y1, w, hh2) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(${ec},${ea})`); g.addColorStop(0.5, `rgba(${ec},${ea * 0.26})`); g.addColorStop(1, `rgba(${ec},0)`); c.fillStyle = g; c.fillRect(Math.min(x0, x1), Math.min(y0, y1), w, hh2); };
    if (gN) side(X, Y, X, Y + T * 0.5, T, T * 0.5); if (gS) side(X, Y + T, X, Y + T * 0.55, T, T * 0.45); if (gW) side(X, Y, X + T * 0.45, Y, T * 0.45, T); if (gE) side(X + T, Y, X + T * 0.55, Y, T * 0.45, T); c.restore(); }; }
  function landWall(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, H, h, x) { const t = tex('bank:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, WN) * P, 0, P, t.cv.height, X, Y, T + 0.5, H);
    const g = c.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, `rgba(${EDGE[bio][0]},0)`); g.addColorStop(1, `rgba(${EDGE[bio][0]},.3)`); c.fillStyle = g; c.fillRect(X, Y, T + 0.5, H); }; }
  function landRoof(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, x, y, isWall) { const t = tex('roof:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, WN) * P, md(y, WN) * P, P, P, X, Y, T + 0.5, T + 0.5);
    if (!isWall(x, y + 1)) { c.fillStyle = L === 'castle' ? 'rgba(232,196,106,.6)' : L === 'deep' ? 'rgba(169,200,240,.35)' : 'rgba(228,230,236,.4)'; c.fillRect(X, Y + T * 0.9, T + 0.5, Math.max(1, T * 0.06)); }
    if (!isWall(x - 1, y)) { c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(X, Y, Math.max(1, T * 0.05), T); } if (!isWall(x + 1, y)) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X + T * 0.94, Y, T * 0.06, T); } }; }
  function landCliff(bio) { const L = BIO_L[bio]; return function (c, x, y, X, Y, T, lw, B, isGap) { if (typeof MOON_VOID !== 'undefined' && MOON_VOID && MOON_VOID.on()) return; /* Rift 8 HD (411e) */ const t = tex('cliff:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    const rr = B && B.out ? T * 0.38 : 0, l = isGap && isGap(x - 1, y) ? rr : 0, r = isGap && isGap(x + 1, y) ? rr : 0, sx = md(x, WN) * P, k = P / T;
    c.save(); if (l || r) { c.beginPath(); c.moveTo(X + l, Y - 1); c.lineTo(X + T - r, Y - 1); c.lineTo(X + T - r * 0.6, Y + T * 1.3); c.lineTo(X + l * 0.6, Y + T * 1.3); c.closePath(); c.clip(); }
    c.drawImage(t.cv, sx, 0, P, t.cv.height, X, Y - T * 0.02, T, t.cv.height / k); c.restore(); }; }
  function landBridge(bio) { const L = BIO_L[bio]; return function (c, x, y, X, Y, T, isGap, tt) { if (typeof MOON_VOID !== 'undefined' && MOON_VOID && MOON_VOID.on()) return; /* Rift 8 HD (411e) */ const t = tex('bridge:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    const gNS = isGap(x, y - 1) || isGap(x, y + 1), gWE = isGap(x - 1, y) || isGap(x + 1, y), TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : -1;
    const run = (dx, dy) => { let n = 0; for (const s of [-1, 1]) for (let k = 1; k <= 6 && tt(x + dx * k * s, y + dy * k * s) === TB; k++) n++; return n; };
    const horiz = gNS && !gWE ? true : gWE && !gNS ? false : run(1, 0) >= run(0, 1);
    c.save(); c.translate(X, Y); if (!horiz) c.transform(0, 1, 1, 0, 0, 0); c.drawImage(t.cv, md(horiz ? x : y, 2) * P, 0, P, P, 0, 0, T + 0.02, T + 0.02); c.restore(); }; }
  function landBridgeEdge(bio) { const L = BIO_L[bio]; return function (c, x, y, X, Y, T) { if (typeof MOON_VOID !== 'undefined' && MOON_VOID && MOON_VOID.on()) return; /* Rift 8 HD (411e) */ const t = tex('bunder:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, 2) * P, 0, P, t.cv.height, X, Y - T * 0.02, T + 0.02, t.cv.height * T / P); }; }

  /* ======================= the props in their lands: installed ======================= */
  const OLD = {};
  const FLOORC = { mare: ['#9EA1AA', '#989BA5', '#A4A7B0'], shafts: ['#4A4664', '#46425F', '#4E4A69'], innertide: ['#EEEAE2', '#E8E3DA', '#F2EEE7'] };
  function install() { if (typeof DunWorld === 'undefined' || !DunWorld.PROPS) return; const PR = DunWorld.PROPS, EXT = (HAS_W && (window.PROP_EXT = window.PROP_EXT || {})) || {};
    for (const k of KINDS) { if (PR[k] && PR[k].__moonp) continue; const old = OLD[k] = PR[k] || function () {};
      const f = function (c, P, v, B) { const L = LOF(B); if (!L || off()) return old.apply(this, arguments); const vv = (v | 0) % 4, s = sprite(k, vv % 2, Math.max(8, Math.min(CAP, Math.round(P))), true, L); if (!s) return old.apply(this, arguments);
        const q = P / s.P; c.save(); if (vv >= 2) c.scale(-1, 1); c.drawImage(s.cv, -s.ax * q, -s.ay * q, s.cv.width * q, s.cv.height * q); c.restore(); };
      f.__moonp = 1; PR[k] = f;
      let b = [0, 0, 0, 0]; for (let v = 0; v < 2; v++) { const q = DEF[k].box(v); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; }
      const E = EXT[k] || [2.4, 2.9]; EXT[k] = [Math.max(E[0], Math.max(-b[0], b[2]) * 2 - 1.6 + 0.1), Math.max(E[1], -b[1] - 0.25 + 0.1)]; }
    if (typeof BREAK_FX !== 'undefined' && BREAK_FX.KIND) for (const k of KINDS) BREAK_FX.KIND[k] = Object.assign({}, BREAK_FX.KIND[k] || {}, MAT[k]);
    if (typeof PROP_EL !== 'undefined') for (const k of KINDS) PROP_EL[k] = DEF[k].el;
    for (const bio of ['mare', 'shafts', 'innertide']) { const B = typeof BIOMES !== 'undefined' && BIOMES[bio]; if (!B || B.__moonp) continue; B.__moonp = 1;
      const fns = { floorFn: landFloor(bio), wallFn: landWall(bio), roofFn: landRoof(bio), cliffTint: landCliff(bio), bridgeFn: landBridge(bio), bridgeEdge: landBridgeEdge(bio), floorUnder: true };
      { let oldF = B.floor; const F2 = FLOORC[bio]; Object.defineProperty(B, 'floor', { configurable: true, enumerable: true, get: () => (BP() ? F2 : oldF), set: v2 => { oldF = v2; } }); }
      for (const n in fns) { OLD[bio + ':' + n] = B[n]; Object.defineProperty(B, n, { configurable: true, enumerable: true, get: () => (BP() ? fns[n] : OLD[bio + ':' + n]), set: v2 => { OLD[bio + ':' + n] = v2; } }); } } }
  // what BREAK_FX breaks each picture into (its shards' material)
  const MAT = { moonrock: { mat: 'stone' }, obelisk: { mat: 'basalt' }, geodecleft: { mat: 'crystal', mix: 'stone' }, moonspire: { mat: 'stone' }, moonstone: { mat: 'crystal' }, floatrock: { mat: 'stone' }, gravring: { mat: 'iron' },
    minaret: { mat: 'stone' }, chhatri: { mat: 'stone' }, tajdome: { mat: 'stone' }, pishtaq: { mat: 'stone' }, cypress: { mat: 'foliage' }, fountain: { mat: 'stone' }, jali: { mat: 'stone' }, moonlantern: { mat: 'glass', hot: '#FFD27A' } };
  install();

  /* ======================= release, warm-up ======================= */
  function release(keepTex) { CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); STATS.released += CACHE.size; CACHE.clear(); if (!keepTex) { BURSTS.length = 0; TEX.forEach(t => { if (t && t.cv) t.cv.width = t.cv.height = 1; }); TEX.clear(); BASE = 0; TBASE = 0; } }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__moonp) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; QL.length = 0; QO.length = 0; } }; for (const k in od) f[k] = od[k]; f.__moonp = 1; DunWorld.dropProps = f; } catch (e) {} }
  hookRelease();
  const PIECES_OF = [];   // [stage name pattern, [[name, v], ...]] (the trials' and arenas' pieces; 20zi3b)
  function warm(P) { if (!BP() || !P || !(P.T > 0)) return []; const S2 = P.S || {}, F = P.F || {}; if (!BIO_L[F.biome]) return [];
    const k = (P.k || 1) * DRAWK.world /* v680 */, PB = Math.min(CAP, Math.round(P.T * k)), PT = Math.min(TCAP, Math.round(P.T * k)); BASE = PB; TBASE = PT; const L = BIO_L[F.biome], jobs = [], job = f => jobs.push(() => { try { f(); } catch (e) {} });
    if (S2.kind === 'boss' || F.fiend) { for (const j of texJobs('grain:' + L, Math.min(72, PT))) jobs.push(j); const n = S2.name || ''; for (const [re, list] of PIECES_OF) if (re.test(n) || re.test(F.fiend && F.fiend.id || '')) for (const [nm, v, L2] of list) job(() => sprite(nm, v, PB, true, L2 || L)); return jobs; }
    for (const n of typeof MOON_GROUND !== 'undefined' && MOON_GROUND && MOON_GROUND.on() ? [] /* Rift 8 HD (411b, 411d) */ : ['floor', 'bank', 'roof', 'cliff', 'bridge', 'bunder']) for (const j of texJobs(n + ':' + L, PT)) jobs.push(j);
    const B = typeof BIOMES !== 'undefined' && BIOMES[F.biome]; if (B) for (const kd of new Set(B.props || [])) if (DEF[kd]) for (let v = 0; v < 2; v++) job(() => sprite(kd, v, PB, true, L));
    const n = S2.name || ''; for (const [re, list] of PIECES_OF) if (re.test(n)) for (const [nm, v, L2] of list) job(() => sprite(nm, v, PB, true, L2 || L));
    return jobs; }

  /* ======================= breaking them =======================
     The engine breaks them (20l): the tile turns to floor (the land's own floor painted under props too: floorUnder) and BREAK_FX
     shatters the picture in its material. Here: the hit points (the big ones take more), each kind's debris (regolith grit and
     dust, basalt shards, moonstone crystals that glow as they fall, silver, marble chips and gold, cypress needles, water) and a
     feathered GPU burst; lowFx: fewer pieces, no ring. Every burst ends within 1.6 s. */
  const DEBRIS = { moonrock: { col: MS_HI, dust: '#9A9EAC', n: [['shard', '#8C909E', 12], ['shard', '#B9BCC6', 8], ['smoke', 'rgba(170,174,188,', 7]] },
    obelisk: { col: MS, dust: '#6A6E84', n: [['shard', '#2E3040', 12], ['spore', MS, 8], ['shard', SILVER, 4], ['smoke', 'rgba(140,144,160,', 5]] },
    geodecleft: { col: VIO, dust: '#8C909E', n: [['shard', '#8C909E', 8], ['shard', '#B9A6FF', 8], ['spore', VIO, 10], ['smoke', 'rgba(160,150,200,', 4]] },
    moonspire: { col: MS_HI, dust: '#9A9EAC', n: [['shard', '#A4A7B4', 12], ['smoke', 'rgba(170,174,188,', 6]] },
    moonstone: { col: MS, dust: '#5A5880', n: [['shard', '#C9DDF8', 14], ['spore', MS, 12], ['spark', '#FFFFFF', 6], ['smoke', 'rgba(150,170,230,', 3]] },
    floatrock: { col: MS, dust: '#7A7E92', n: [['shard', '#7A7E92', 12], ['spore', MS, 6], ['smoke', 'rgba(130,130,170,', 5]] },
    gravring: { col: '#FFFFFF', dust: '#9AA4B6', n: [['shard', SILVER, 12], ['spark', '#FFFFFF', 12], ['spore', MS_HI, 6]] },
    minaret: { col: GOLD_HI, dust: '#E6E0D4', n: [['shard', '#F2EEE6', 14], ['shard', GOLD, 4], ['smoke', 'rgba(240,236,226,', 7]] },
    chhatri: { col: GOLD_HI, dust: '#E6E0D4', n: [['shard', '#F2EEE6', 12], ['shard', GOLD, 4], ['smoke', 'rgba(240,236,226,', 6]] },
    tajdome: { col: GOLD_HI, dust: '#E6E0D4', n: [['shard', '#F2EEE6', 16], ['shard', GOLD, 6], ['smoke', 'rgba(240,236,226,', 8]] },
    pishtaq: { col: GOLD_HI, dust: '#E6E0D4', n: [['shard', '#F2EEE6', 14], ['shard', '#B8404E', 3], ['shard', GOLD, 4], ['smoke', 'rgba(240,236,226,', 7]] },
    cypress: { col: '#BFE8C8', dust: '#2E5A44', n: [['shard', '#2E5A44', 14], ['shard', '#1A3A2C', 6], ['shard', '#F2EEE6', 4], ['smoke', 'rgba(60,90,70,', 3]] },
    fountain: { col: MS_HI, dust: '#D6CFC2', n: [['shard', '#F2EEE6', 10], ['spore', '#BFE0FF', 12], ['smoke', 'rgba(220,235,255,', 5]] },
    jali: { col: GOLD_HI, dust: '#E6E0D4', n: [['shard', '#F2EEE6', 14], ['shard', GOLD, 3], ['smoke', 'rgba(240,236,226,', 5]] },
    moonlantern: { col: GOLD, dust: '#B8863A', n: [['shard', '#B8863A', 8], ['spark', GOLD_HI, 12], ['shard', '#F2EEE6', 4], ['smoke', 'rgba(120,100,70,', 3]] } };
  const HPK = {}; for (const k of KINDS) HPK[k] = DEF[k].hp;
  const BURSTS = [];
  function moonBreak(X, p) { const D = DEBRIS[p.kind]; if (!D || !X || !X.part) return; if (window.MOON_PROPS_HD && MOON_PROPS_HD.broke(X, p)) { STATS.breaks++; return; } /* Rift 8 in HD (412a4) */ STATS.breaks++; const lf = lowFx(), k = lf ? 0.5 : 1, R = Math.random, h = Math.max(0.6, -(DEF[p.kind].box(0)[1]) * 0.45);
    // (low gravity: the pieces drift up a little longer and fall slower than on the islands)
    for (const [kind, col, n] of D.n) for (let i = 0; i < Math.round(n * k); i++) { const a = R() * TAU, v = 1.5 + R() * 3.5, x = p.x + (R() - 0.5) * 0.8, y = p.y - 0.2 - R() * h;
      if (kind === 'smoke') X.part({ kind: 'smoke', x, y: p.y - 0.3, vx: (R() - 0.5) * 0.8, vy: -0.3 - R() * 0.3, life: 1.3, max: 1.3, size: 0.5 + R() * 0.35, color: col });
      else if (kind === 'spore') X.part({ kind: 'glow', x, y, vx: Math.cos(a) * v * 0.3, vy: -0.6 - R() * 0.8, drag: 1, life: 1.3, max: 1.3, size: 0.1 + R() * 0.08, color: col });
      else X.part({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.8, g: kind === 'spark' ? 2 : 5.5, life: 0.9 + R() * 0.4, max: 1.3, size: 3 + R() * 3, rot: R() * 6, vr: (R() - 0.5) * 9, color: col }); }
    if (BURSTS.length < 24) BURSTS.push({ x: p.x, y: p.y, h, col: D.col, dust: D.dust, t: 0, life: 1.6, X }); }
  function burstsTick(dt) { for (let i = BURSTS.length - 1; i >= 0; i--) { BURSTS[i].t += dt; if (BURSTS[i].t >= BURSTS[i].life) BURSTS.splice(i, 1); } }
  function burstsDraw(Q, X) { const T = X.Tz(), lf = lowFx();
    for (const b of BURSTS) { if (b.X !== X) continue; const u = b.t / b.life, Xs = X.sx(b.x), Ys = X.sy(b.y), f = Math.pow(1 - u, 1.6);
      Q.glow(Xs, Ys - T * b.h * 0.6, T * (1.1 + b.h * 0.8) * (0.6 + u * 0.8), b.col, 0.3 * f); Q.glow(Xs, Ys, T * (1.6 + u * 1.7), b.dust, 0.16 * f, 0.4);
      if (!lf) Q.ring(Xs, Ys, T * (0.5 + u * 2.2), b.col, 0.2 * f, T * 0.35 * (1 - u * 0.5), 0.45); } }
  function hookBreak() { try { if (typeof BREAK_FX === 'undefined' || !BREAK_FX.prop || BREAK_FX.prop.__moonp) return; const op = BREAK_FX.prop; const f = function (Xa, p) { const r = op.apply(this, arguments); try { if (p && DEBRIS[p.kind] && BIO_L[p.biome] && !off()) moonBreak(Xa, p); } catch (e) {} return r; }; for (const k in op) f[k] = op[k]; f.__moonp = 1; BREAK_FX.prop = f; } catch (e) {} }
  hookBreak();
  const toughen = props => { for (const p of props || []) if (HPK[p.kind] && BIO_L[p.biome] && !p.moonHp && !p.broken) { p.moonHp = 1; p.hp = Math.max(p.hp || 0, HPK[p.kind]); } };

  /* ======================= the light (GPU): props' glows, the trials' queued light, the drifting dust ======================= */
  // where each prop's live lights are (tiles from its feet; v 0..1, mirrored for 2..3): [dx, dy, r, colour, kind]
  function glowsOf(kind, v, L) { const h1 = window.MOON_PROPS_HD && MOON_PROPS_HD.lights(kind); if (h1) return h1; /* Rift 8 in HD: (the new models carry their own light) */ const vv = (v | 0) % 2, m = (v | 0) % 4 >= 2 ? -1 : 1, out = [];
    if (kind === 'obelisk') out.push([-0.03 * m, -3.82, 0.5, MS_HI, 'crescent'], [-0.06 * m, -1.65, 0.6, MS, 'glyphs']);
    else if (kind === 'geodecleft') out.push([0.05 * m, -0.65, 0.7, VIO, 'heart']);
    else if (kind === 'moonspire') out.push([(vv ? 1 : -1) * 0.2 * m, -3.2, 0.3, MS_HI, 'tip']);
    else if (kind === 'moonstone') out.push([0, -1.0, 1.2, MS, 'crys']);
    else if (kind === 'floatrock') out.push([0, -(1.4 + vv * 0.3) + 0.4, 0.55, MS, 'lift']);
    else if (kind === 'gravring') out.push([0, -1.9, 0.9, MS_HI, 'mote']);
    else if (kind === 'minaret') { if (v % 3 === 0) out.push([0, -4.8, 0.45, GOLD_HI, 'lamp']); }
    else if (kind === 'fountain') out.push([0, -0.95, 0.5, MS_HI, 'plume']);
    else if (kind === 'moonlantern') out.push([0, -1.78, 0.3, GOLD, 'flame']);
    else if (kind === 'tajdome') out.push([0, -4.5, 1.6, '#FFFFFF', 'sheen']);
    void L; return out; }
  const gpu = c => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__MOONP_GL === 0)) return null; const NM = HAS_W ? window.NIDHOGG_MOVES : null, F = NM && NM.FGFX; if (!F || !F.usable()) return null; return { F, Q: F.begin(c, null) }; } catch (e) { return null; } };
  const gpuEnd = (c, G) => { if (G) try { G.F.flush(c); } catch (e) {} };
  const gpuOK = () => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__MOONP_GL === 0)) return false; const NM = HAS_W ? window.NIDHOGG_MOVES : null; return !!(NM && NM.FGFX && NM.FGFX.usable()); } catch (e) { return false; } };
  const QL = [], QO = []; let LIVE = null;
  const ql = (fn, a, b, c2, d, e, f, g2, h, i, j, k, l) => { if (QL.length < 500) QL.push([fn, a, b, c2, d, e, f, g2, h, i, j, k, l]); };
  const qo = (fn, a, b, c2, d, e, f, g2, h, i, j, k, l) => { if (QO.length < 500) QO.push([fn, a, b, c2, d, e, f, g2, h, i, j, k, l]); };
  function qFlush(Q, list) { for (const q of list) { try { Q[q[0]](q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8], q[9], q[10], q[11], q[12]); } catch (e) {} } list.length = 0; }
  const ready = X => !!(X && LIVE && LIVE.X === X && !off() && BP() && gpuOK());
  // a small flame (LE-FX 622, Rift 07's candle flame: shared): a teardrop of light, flickering (uv.y 1 at its wick)
  const flame = (Q, x, y, s, col, a, sd, white) => { Q.quad(622, x, y - s * 0.9, s * 0.55, 0, 0, s * 1.0, col, a, sd, 0.6, white || 0); };
  function lights(X) { const F = X.F || {}, bio = BIO_L[F.biome] ? F.biome : 'mare', L = BIO_L[bio], fiend = !!F.fiend; let glows = null, t = 0; const dust = [], LF = lowFx;
    const collect = () => { glows = []; for (const p of (X.props || [])) { if (!BIO_L[p.biome]) continue; for (const [dx, dy, r, col, kind] of glowsOf(p.kind, p.v | 0, L)) glows.push({ p, dx, dy, r, col, kind, ph: hh(p.k || Math.round(p.x * 7 + p.y * 13), 1, 3) * TAU }); } };
    // the drifting dust: motes of moon dust rising slowly in the weak pull (the Shafts: moonstone sparks; the Castle: gold and pearl)
    const DCOL = { ash: ['#E4E6EC', '#FFFFFF', '#C8D4F0'], deep: [MS_HI, VIO, '#FFFFFF'], castle: [GOLD_HI, PEARL, '#FFFFFF'] }[L];
    const onScreen = () => { const T = X.Tz(), W = X.W(), Hh = X.H(); for (const q of glows) { const p = q.p; if (p.broken) continue; const Xs = X.sx(p.x) + q.dx * T, Ys = X.sy(p.y); if (Xs > -T * 4 && Xs < W + T * 4 && Ys > -T * 3 && Ys < Hh + T * 6) return true; } return false; };
    return { X, L,
      update(dt) { t += dt; burstsTick(dt); if (!glows) { collect(); toughen(X.props); } if (QL.length > 400) QL.length = 0; if (QO.length > 400) QO.length = 0;
        const me = X.me, want = fiend ? 0 : LF() ? 6 : 18;
        if (dust.length < want && Math.random() < dt * 8) { const W = X.W() / X.Tz(), Hh = X.H() / X.Tz(); dust.push({ x: me.x + (Math.random() - 0.5) * W * 1.1, y: me.y + (Math.random() - 0.3) * Hh * 0.9, vx: (Math.random() - 0.5) * 0.25, vy: -0.12 - Math.random() * 0.22, t: 0, life: 4 + Math.random() * 5, s: 0.4 + Math.random() * 0.9, ph: Math.random() * 6, col: DCOL[Math.floor(Math.random() * DCOL.length)] }); }
        for (const e of dust) { e.t += dt; e.x += (e.vx + Math.sin(e.t * 0.9 + e.ph) * 0.12) * dt; e.y += (e.vy + Math.cos(e.t * 0.7 + e.ph) * 0.05) * dt; } for (let i = dust.length - 1; i >= 0; i--) if (dust[i].t > dust[i].life) dust.splice(i, 1); },
      drawGround(c) { if (!QL.length && !(glows && glows.length)) return; if (!QL.length && !onScreen()) return;
        const G = gpu(c); if (!G) { QL.length = 0; return; } const T = X.Tz(), W = X.W(), Hh = X.H(), lf = LF();
        // the pools of light the glows cast on the floor round them
        if (glows) for (const q of glows) { const p = q.p; if (p.broken || q.kind === 'sheen' || q.kind === 'tip') continue; const Xs = X.sx(p.x), Ys = X.sy(p.y); if (Xs < -T * 4 || Xs > W + T * 4 || Ys < -T * 3 || Ys > Hh + T * 3) continue; if (lf && q.kind !== 'flame' && q.kind !== 'crys') continue;
          const pool = q.kind === 'flame' || q.kind === 'lamp' ? 1.7 : q.kind === 'crys' || q.kind === 'heart' ? 1.6 : 1.1; G.Q.glow(Xs + q.dx * T * 0.3, Ys - T * 0.05, T * pool, q.col, (L === 'castle' ? 0.1 : 0.14) + 0.04 * Math.sin(t * 1.1 + q.ph), 0.42); STATS.lights++; }
        qFlush(G.Q, QL); gpuEnd(c, G); },
      drawOver(c) { if (!QO.length && !(glows && glows.length) && !BURSTS.length && !dust.length) return; const G = gpu(c); if (!G) { QO.length = 0; return; } const T = X.Tz(), W = X.W(), Hh = X.H(), lf = LF();
        if (glows) for (const q of glows) { const p = q.p; if (p.broken) continue; const Xs = X.sx(p.x) + q.dx * T, Ys = X.sy(p.y) + q.dy * T; if (Xs < -T * 3 || Xs > W + T * 3 || Ys < -T * 5 || Ys > Hh + T * 3) continue;
          const k = 0.75 + 0.25 * Math.sin(t * 1.6 + q.ph);
          if (q.kind === 'flame') { const fl = 0.85 + 0.15 * Math.sin(t * 17 + q.ph * 3) * Math.sin(t * 5.3 + q.ph); flame(G.Q, Xs, Ys + T * 0.1, T * 0.22 * fl, GOLD, 0.9, q.ph); G.Q.glow(Xs, Ys - T * 0.05, T * 0.85, GOLD, 0.24 * fl); continue; }
          if (q.kind === 'crescent') { G.Q.glow(Xs, Ys, T * 0.55, q.col, 0.32 * k); G.Q.ring(Xs, Ys, T * 0.2, '#FFFFFF', 0.25 * k, T * 0.08, 0.6); continue; }
          if (q.kind === 'glyphs') { if (!lf) G.Q.quad(623, Xs, Ys, T * 0.06, 0, 0, T * 1.2, q.col, 0.28 * k, q.ph, 1, 0); G.Q.glow(Xs, Ys, T * 0.7, q.col, 0.1 * k); continue; }
          if (q.kind === 'heart') { G.Q.glow(Xs, Ys, T * q.r, q.col, 0.3 * k); G.Q.glow(Xs, Ys, T * 0.2, '#FFFFFF', 0.35 * k); continue; }
          if (q.kind === 'tip') { const tw = Math.max(0, Math.sin(t * 0.9 + q.ph)); G.Q.glow(Xs, Ys, T * 0.35, q.col, 0.25 + 0.2 * tw); if (tw > 0.85 && !lf) G.Q.star(Xs, Ys, T * 0.5 * (tw - 0.7), (tw - 0.85) * 6, '#FFFFFF'); continue; }
          if (q.kind === 'crys') { G.Q.glow(Xs, Ys, q.r * T * 1.4, q.col, 0.2 * k); const tw = Math.max(0, Math.sin(t * 1.3 + q.ph)); if (tw > 0.8 && !lf) G.Q.star(Xs - T * 0.2, Ys - T * 0.5, T * 0.5 * (tw - 0.6), (tw - 0.8) * 5, '#FFFFFF'); continue; }
          if (q.kind === 'lift') { G.Q.glow(Xs, Ys, T * 0.6, q.col, 0.16 * k); if (!lf) for (let i = 0; i < 3; i++) { const u = (t * 0.25 + i / 3 + q.ph) % 1; G.Q.glow(Xs + Math.sin(i * 2.1 + q.ph) * T * 0.35, Ys + T * (1.3 - u * 1.3), T * 0.06, MS_HI, 0.5 * Math.sin(u * Math.PI)); } continue; }
          if (q.kind === 'mote') { G.Q.glow(Xs, Ys, T * 0.9, q.col, 0.3 * k); G.Q.glow(Xs, Ys, T * 0.18, '#FFFFFF', 0.8); if (!lf) G.Q.ring(Xs, Ys, T * (0.86 + 0.05 * Math.sin(t * 2 + q.ph)), MS_HI, 0.12 * k, T * 0.12, 0.6); continue; }
          if (q.kind === 'lamp') { G.Q.glow(Xs, Ys, T * 0.6, q.col, 0.3 * k); continue; }
          if (q.kind === 'plume') { if (lf) { G.Q.glow(Xs, Ys, T * 0.5, q.col, 0.2); continue; } for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const u = (t * 0.7 + i / 4 + (sd > 0 ? 0.13 : 0)) % 1, px = Xs + sd * T * 0.55 * u, py = Ys - T * 0.45 * Math.sin(u * Math.PI) + T * 0.55 * u * u; G.Q.glow(px, py, T * 0.08, '#E2EEFF', 0.5 * (1 - u)); }
            G.Q.glow(Xs, Ys + T * 0.55, T * 0.75, q.col, 0.1); G.Q.ring(Xs, Ys + T * 0.62, T * (0.3 + 0.4 * ((t * 0.5 + q.ph) % 1)), '#E2EEFF', 0.2 * (1 - (t * 0.5 + q.ph) % 1), T * 0.06, 0.5); continue; }
          if (q.kind === 'sheen') { if (lf) continue; const u = (t * 0.07 + q.ph) % 1; if (u < 0.3) G.Q.beam(Xs - T * 1.0 + u / 0.3 * T * 2, Ys - T * 0.9, Xs - T * 0.7 + u / 0.3 * T * 2, Ys + T * 0.9, T * 0.3, '#FFFFFF', 0.12 * Math.sin(u / 0.3 * Math.PI)); continue; }
          G.Q.glow(Xs, Ys, q.r * T * 2, q.col, 0.3 * k); }
        qFlush(G.Q, QO); burstsDraw(G.Q, X);
        for (const e of dust) { const a = Math.sin(e.t / e.life * Math.PI), Xs = X.sx(e.x), Ys = X.sy(e.y); if (Xs < -10 || Xs > W + 10 || Ys < -10 || Ys > Hh + 10) continue; G.Q.glow(Xs, Ys, T * 0.09 * e.s, e.col, a * (L === 'castle' ? 0.3 : 0.38)); G.Q.glow(Xs, Ys, T * 0.025 * e.s, '#FFFFFF', a * 0.6); STATS.dust++; }
        gpuEnd(c, G); },
      refresh() { glows = null; } }; }

  /* ======================= the hazards: the lasers' tell (a fracture of moonlight) ======================= */
  const LIVEBIO = () => LIVE && LIVE.X && LIVE.X.F && BIO_L[LIVE.X.F.biome] ? LIVE.X.F.biome : null;
  // a laser's warning (20b: its line, then the beam): a seam of pale light cracking along the line, kindling from its ends inward as
  // the strike nears (HE-FX 700), a glow at each end (no dashed box)
  function lineTell(x, y, a, len, w, life) { const h8 = window.MOON_TRAPS_HD && MOON_TRAPS_HD.beam(x, y, a, len, w, life); if (h8) return h8; /* Rift 8 in HD (412b) */ if (off() || !LIVEBIO() || !gpuOK()) return undefined; const t0 = now(), X = LIVE.X;
    return () => { if (!gpuOK() || !LIVE || LIVE.X !== X) return false; const u = clamp((now() - t0) / 1000 / (life || 1), 0, 1), T = X.Tz(), ax = X.sx(x), ay = X.sy(y), bx = X.sx(x + Math.cos(a) * len), by = X.sy(y + Math.sin(a) * len), L = BIO_L[LIVEBIO()], col = L === 'deep' ? '#B9C8FF' : L === 'castle' ? '#FFE2A0' : MS_HI;
      const dx = (bx - ax) / 2, dy = (by - ay) / 2, l = Math.hypot(dx, dy) || 1, ww = T * w * (0.8 + 0.6 * u);
      ql('quad', 700, ax + dx, ay + dy, dx, dy, -dy / l * ww, dx / l * ww, col, 0.55 + 0.45 * u, Math.floor(x * 7 + y * 3) % 97, u, 0);
      for (const [px, py] of [[ax, ay], [bx, by]]) { qo('glow', px, py - T * 0.2, T * (0.45 + 0.3 * u), col, 0.4 + 0.25 * Math.sin(now() / 50)); qo('glow', px, py - T * 0.2, T * 0.1, '#FFFFFF', 0.7); }
      STATS.tells++; return true; }; }

  /* ======================= the doors (the Drowned Belfry's, themed for the Moon) ======================= */
  const DOOR_TH = { mare: 'moonash', shafts: 'moondeep', innertide: 'mooncastle' };
  // the door's stone becomes regolith (the Mare), moonstone-veined basalt (the Shafts), white marble (the Castle); its bronze silver or gold
  const doorStone = L => (K, o, x, z, sd) => { const blk = o.blk || 0, u = x * 1.3 + (o.u || 0) * 0.7, v = z * 1.1 + (o.v || 0) * 0.5;
    if (L === 'castle') { marbM(K, u, v, sd + blk * 1.7, 0.96 + 0.06 * ((blk * 0.37) % 1)); return; }
    if (L === 'deep') { basaltM(K, u, v, sd + blk * 1.7, 'deep'); K.M.r *= 1.5; K.M.g *= 1.5; K.M.b *= 1.5; const vn2 = Math.abs(K.vn(u * 1.6 + blk, v * 1.6) - 0.5); if (vn2 < 0.02) msM(K, u, v, sd, 0.8); return; }
    regM(K, u, v, sd + blk * 1.7, 'ash', { tone: 0.92 + 0.14 * ((blk * 0.37) % 1) }); pits(K, u, v, sd + blk, 4); };
  const doorMetal = L => (K, x, z, sd, wear) => { if (L === 'castle') goldM(K, x * 1.4, z * 1.2, sd, wear); else silverM(K, x * 1.4, z * 1.2, sd, wear); };
  function doorThemes() { try { if (typeof BEL_DOORS === 'undefined' || !BEL_DOORS || !BEL_DOORS.defTheme) return; const D = BEL_DOORS.defTheme;
    D('moonash', { light: LIGHT.ash, gem: [0.66, 0.8, 1.0], rune: MS, runeHi: '#FFFFFF', ring: MS_HI, lit: '#EEF4FF', litFloor: MS, caustic: MS_HI, mote: '#FFFFFF', smoke: '#6A6E84', drip: MS_HI,
      recess: ['#05060C', '#1E2440', '#0A0C18'], glowIn: [[240, 246, 255], [170, 200, 240], [40, 50, 90]], stoneM: doorStone('ash'), metalM: doorMetal('ash') });
    D('moondeep', { light: LIGHT.deep, gem: [0.72, 0.62, 1.0], rune: VIO, runeHi: '#FFFFFF', ring: MS_HI, lit: '#E8E8FF', litFloor: VIO, caustic: MS, mote: MS_HI, smoke: '#3A3860', drip: MS,
      recess: ['#06041A', '#2A2460', '#0C0A24'], glowIn: [[236, 236, 255], [170, 160, 255], [40, 30, 100]], stoneM: doorStone('deep'), metalM: doorMetal('deep') });
    D('mooncastle', { light: LIGHT.castle, gem: [1.0, 0.86, 0.5], rune: GOLD, runeHi: '#FFFFFF', ring: GOLD_HI, lit: '#FFF8E6', litFloor: GOLD, caustic: '#FFFFFF', mote: GOLD_HI, smoke: '#D6CFC2', drip: GOLD_HI,
      recess: ['#0A1426', '#2A3A66', '#121C34'], glowIn: [[255, 250, 236], [255, 226, 160], [40, 50, 90]], stoneM: doorStone('castle'), metalM: doorMetal('castle') }); } catch (e) {} }
  doorThemes();
  const DOORS = () => (!off() && typeof BEL_DOORS !== 'undefined' && BEL_DOORS && BEL_DOORS.stage && BEL_DOORS.themed) ? BEL_DOORS : null;
  const doorKind = (Rf, i) => { const nx = Rf.stages[i + 1]; return nx && nx.kind === 'boss' ? 'boss' : 'std'; };
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.moon; if (!Rf || Rf.__moonp) return; Rf.__moonp = 1;
    const oe = Rf.everyStage; Rf.everyStage = function (X, self, H) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; } if (off()) return a;
      let C = null; try { const D = DOORS(), S2 = (self && self.S) || {}; if (D && S2.kind !== 'boss' && X.F.rift && !X.F.rift.gate && H && H.exit) { C = { t: 0, X, exitPos: () => H.exit() }; D.stage(X, C, doorKind(Rf, X.F.rift.stage), D.themed(DOOR_TH[X.F.biome] || 'moonash')); } } catch (e) { C = null; }
      const tickDoor = dt => { if (!C) return; C.t += dt; try { BEL_DOORS.tick(C, dt, !!self.done); } catch (e) {} };
      let L = null; try { L = BIO_L[X.F.biome] ? lights(X) : null; } catch (e) { L = null; } if (!L) return C ? Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); tickDoor(dt); }, door: C }) : a; LIVE = L; QL.length = 0; QO.length = 0;
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); L.update(dt); tickDoor(dt); }, drawGround(c) { if (a.drawGround) a.drawGround(c); L.drawGround(c); }, drawOver(c) { if (a.drawOver) a.drawOver(c); L.drawOver(c); }, moonp: L, door: C }); };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { b = warm(P); } catch (e) {}
      let d = []; try { const D = DOORS(), S2 = P && P.S; if (D && S2 && S2.kind !== 'boss' && P.F && P.F.rift && !P.F.rift.gate) d = D.warmDoor(P, doorKind(Rf, P.F.rift.stage), DOOR_TH[P.F.biome] || 'moonash') || []; } catch (e) {}
      return a.concat(b, d); }; } catch (e) {} }
  hookRift();

  const API = { piece, sprite: (n, v, P, L) => sprite(n, v, P, true, L), pic, put, tex, texJobs, warm, release, install, glowsOf, OLD, DEF, TDEF, KINDS, HPK, DEBRIS, BURSTS, LIGHT, BIO_L, PIECES_OF, QL, QO, ql, qo, ready, gpuOK, lineTell, flame,
    kitx: { regM, pits, basaltM, msM, silverM, goldM, marbM, inlayM, cypM, waterM, glowAdd, lit, rubble, tab, ONION, archW, archPts, inArch, ring, INK, VIO_T, E_MS, E_VIO, E_GOLD, E_SIL },
    // (is the land's GPU light up for this stage: the rift's own 2D motes step aside for the GPU's drifting dust, 20zi)
    live(X) { return ready(X); },
    get L() { return LIVE; }, get base() { return BASE; }, set base(v) { if (v > 2) BASE = Math.round(v); },
    get stats() { return Object.assign({ cached: CACHE.size, textures: TEX.size, texKeys: [...TEX.keys()], px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) + [...TEX.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) }, STATS); } };
  if (HAS_W) window.MOON_PROPS = API;
  return API;
})();
