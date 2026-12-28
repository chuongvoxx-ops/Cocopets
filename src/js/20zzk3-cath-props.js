/* ---------- v484 XE: The Cathedral of Uncreation on the GPU (Rift 12's three lands, their props, hazards, doors, its light, THE QUEUES) ----------
   Rift 12 is new: there is no older art under this. Every solid piece of the rift is painted ONCE into its own cached picture by the
   Drowned Belfry's software shading pass (BELPROPS.kit, 20n9; the extra primitives are Rift 06's YUG_PROPS.kitx: lump, plate, disc,
   prism), each land in its own light:
     cof  (the City Inside the Coffin, section 1 + Irix's forecourt): a plum dark, a warm gold key (the candles), a cold mint rim
     orr  (the Orrery of Stillborn Worlds, section 2 + Ulthess's disc): the brightest: ivory under starlight, a mint rim
     fun  (the Funeral of Tomorrow, section 3 + Orryg's birth chamber): the darkest plum, a low gold key, a coral rim
   Nothing is painted per frame: the frame lays the pictures down; what glows (the stars far under the polished floors, the candles'
   flames and their pools, the mint lamps, the gold dust in the air) is the GPU painter's light (FGFX, 20k6h; XE-FX 1000..1003 and
   glows), lowFx respected; without the painter the pictures stay and the light is left out (the stars baked faintly in the floor stay).
   The materials: bone porcelain (#E5DFC9: glazed, crazed, age-stained, its cracks filled with gold: kintsugi), black lacquer and
   polished black stone (a deep clear coat), near-black plum marble (violet veins), tarnished gold (worn bright at its edges), coral
   cloth, candle wax, mint glass.
   Props (DunWorld.PROPS through the engine's prop cache, so BREAK_FX breaks these pictures, each break adding its own debris and a
   feathered GPU burst; a clean floor after): cathcandle (candelabra and candle clusters), cathbanner (coral banners on gold poles,
   the four-star constellation sewn in gold), cathurn (kintsugi porcelain), cathmodel (a miniature cathedral on an altar, its tiny
   door lit), cathrib (a curved ivory rib with gold tracery), catharch (arches that end inside other arches), catharmil (a gold
   armillary on an ivory plinth), cathblossom (coral blossom in a porcelain vase), cathlamp (a mint lantern on a gold crook).
   Textures (made once per sharpness and land, wrapping): floor (cof: polished black slabs inlaid with gold circles and four-point
   stars; orr: ivory plates, gold-filled cracks and gold tracery; fun: plum marble, sweeping gold arcs), bank (a blind gothic
   arcade), roof, cliff (the floor's lip, a gold band, a hanging arcade falling into the dark), bridge (black glass between gold
   rails: the golden path), bunder, grain (the arenas' floors, 20zzk3b).
   ONE ground pass a frame (under everything standing) and at most one over pass: the deep under the floors, the abyss's light
   (20zzk4), the candle pools, the arenas' light (20zzk3b), the trials', brood's and bosses' marks (onGround / ql) are all laid in them.
   QUEUE API (as Rift 11's CHO_PROPS): onGround / onOver (fn(Q, X) -> number laid, Q a recorder), beforeGround (fn(c, X): 2D pictures
   under the pass), ql / qo (one FGFX call), live(X), inPass, LBL_G / LBL_O (words after a pass).
   Hooks: RIFT_BY_ID.threshold.everyStage (chained), .preload (chained), DunWorld.dropProps (chained), BREAK_FX.prop (chained).
   window.__CATHP = 0 (or __BELP = 0) turns all of it off (the plain 2D drawings); __CATHP_GL = 0 the GPU's part only. */
var CATH_PROPS = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__CATHP === 0 || window.__BELP === 0);
  const BP = () => (!off() && HAS_W && window.BELPROPS && window.BELPROPS.kit && window.YUG_PROPS && window.YUG_PROPS.kitx) ? window.BELPROPS : null;
  const XK = () => window.YUG_PROPS.kitx;
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const stillFx = () => { try { return !!(typeof reduceMotion !== 'undefined' && reduceMotion) || !!(HAS_W && window.__CATH_STILL === 1); } catch (e) { return false; } };   // (the game's own reduced-motion flag: the system's setting)
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const md = (a, n) => ((a % n) + n) % n;
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return m ? Math.max(0.5, Math.min(3, Math.hypot(m.a, m.b))) : 1; };
  const hexF = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const STATS = { painted: 0, paintMs: 0, draws: 0, misses: 0, released: 0, tex: 0, texMs: 0, land: 0, pieces: 0, breaks: 0, empty: 0, tells: 0, lights: 0, flames: 0, motes: 0, deep: 0, passes: 0, overPasses: 0, folded: 0, hooked: 0, feats: 0 };
  // the rift's palette (the spec's five) and its light colours
  const PAL = { IVORY: '#E5DFC9', IVORY_HI: '#F7F3E4', IVORY_D: '#B3AB92', PLUM: '#171222', PLUM_HI: '#3A2D52', PLUM_D: '#0B0812', GOLD: '#B89A60', GOLD_HI: '#E6CC8E', GOLD_D: '#6E5A34', MINT: '#9CF0DE', MINT_HI: '#D6FFF4', MINT_D: '#4FA896', CORAL: '#E58A87', CORAL_HI: '#FFC2BC', CORAL_D: '#9C5552', FLAME: '#FFD79A', VOID: '#08060E' };
  const { IVORY_HI, GOLD, GOLD_HI, MINT, MINT_HI, CORAL, CORAL_HI, FLAME } = PAL;
  const E_MINT = hexF(MINT), E_GOLD = hexF(GOLD_HI), E_FLAME = [1.0, 0.82, 0.55], E_CORAL = hexF(CORAL_HI);

  /* ======================= the light of each land ======================= */
  const LIGHT = {
    cof: { a0: [0.1, 0.085, 0.13], a1: [0.07, 0.05, 0.09], e0: [0.05, 0.04, 0.08], e1: [0.44, 0.4, 0.5], k: [1.22, 1.12, 0.96], rim: [0.34, 0.7, 0.62], bo: [0.09, 0.06, 0.13] },
    orr: { a0: [0.14, 0.13, 0.16], a1: [0.08, 0.07, 0.1], e0: [0.07, 0.06, 0.1], e1: [0.52, 0.5, 0.58], k: [1.18, 1.14, 1.08], rim: [0.36, 0.72, 0.66], bo: [0.1, 0.09, 0.13] },
    fun: { a0: [0.09, 0.065, 0.11], a1: [0.06, 0.04, 0.075], e0: [0.05, 0.03, 0.06], e1: [0.4, 0.31, 0.38], k: [1.18, 1.02, 0.86], rim: [0.76, 0.44, 0.44], bo: [0.13, 0.06, 0.1] } };
  /* (v485 YE) the three elemental dungeons (generated floors before each section): each its own light
     lit  (the Radiant Nave, LIGHT): the brightest place of the rift: a warm ivory key, a rose-gold fill, a rose rim
     drk  (the Eclipsed Crypt, DARK): near-black plum, a cold violet key, a violet rim
     stm  (the Storm Belfry, THUNDER): storm slate, a cool blue-white key (the sky's flashes), an electric gold rim */
  Object.assign(LIGHT, {
    lit: { a0: [0.2, 0.17, 0.19], a1: [0.13, 0.1, 0.13], e0: [0.11, 0.08, 0.1], e1: [0.62, 0.55, 0.58], k: [1.26, 1.18, 1.08], rim: [0.86, 0.6, 0.76], bo: [0.16, 0.11, 0.13] },
    drk: { a0: [0.07, 0.055, 0.11], a1: [0.045, 0.035, 0.075], e0: [0.035, 0.025, 0.06], e1: [0.36, 0.31, 0.5], k: [0.98, 0.94, 1.16], rim: [0.56, 0.46, 0.92], bo: [0.08, 0.05, 0.14] },
    stm: { a0: [0.08, 0.09, 0.11], a1: [0.05, 0.06, 0.075], e0: [0.04, 0.045, 0.06], e1: [0.4, 0.44, 0.52], k: [1.06, 1.1, 1.2], rim: [0.92, 0.76, 0.3], bo: [0.07, 0.08, 0.1] } });
  const BIO_L = { coffincity: 'cof', orrery: 'orr', funeral: 'fun', cathlight: 'lit', cathdark: 'drk', cathstorm: 'stm' }, BIOS = ['coffincity', 'orrery', 'funeral', 'cathlight', 'cathdark', 'cathstorm'];
  const INK = { cof: [16, 11, 26], orr: [30, 24, 44], fun: [14, 8, 20], lit: [62, 40, 54], drk: [8, 5, 16], stm: [10, 13, 20] };
  const ELEM = { lit: 1, drk: 1, stm: 1 };   // (v485 YE: the dungeon lands)
  const LIGHT_T = {}; for (const k in LIGHT) LIGHT_T[k] = Object.assign({}, LIGHT[k], { rim: LIGHT[k].rim.map(v => v * 0.22), bo: LIGHT[k].bo.map(v => v * 0.6) });
  /* (v485 YE) THE ELEMENTS' COLOURWAYS: every material below reads ML (the land being painted) and recolours itself, so the whole kit
     (props, walls, cliffs, bridges, doors) is re-made in each element from the same shapes. The light colours the paint code uses
     (E_MINT the glass / inner light, E_FLAME the flames, E_GOLD, E_CORAL) are swapped in place while a land is painted.
       ivo: bone porcelain -> (lit) white marble, (drk) black-violet porcelain, (stm) storm slate; gold -> (lit) bright pale gold,
       (drk) violet silver, (stm) electric brass; cloth -> rose / deep violet / slate blue; lac -> pearl / black / gunmetal;
       plum -> rose marble / plum-black / slate; glass light -> rose / violet / electric gold; flames -> white-gold / cold violet / electric */
  let ML = null;
  const MP = {
    lit: { ivo: [1.07, 1.06, 1.12], cloth: [0.98, 0.6, 0.8], lac: [0.86, 0.78, 0.74], plum: [0.8, 0.66, 0.72], vein: [0.16, 0.06, 0.1], glass: [0.6, 0.36, 0.48], petal: [1.0, 0.76, 0.88], star: '#F2D88E', starHi: 'rgba(255,248,226,.95)', gold: [1.06, 1.0, 0.84, 0.45],
      E: { mint: [1.0, 0.72, 0.9], flame: [1.0, 0.9, 0.7], gold: [1.0, 0.9, 0.62], coral: [1.0, 0.7, 0.88] } },
    drk: { ivo: [0.3, 0.27, 0.42], cloth: [0.34, 0.24, 0.6], lac: [0.9, 0.8, 1.3], plum: [0.7, 0.62, 0.86], vein: [0.07, 0.05, 0.16], glass: [0.18, 0.13, 0.34], petal: [0.62, 0.52, 0.92], star: '#B9A8E6', starHi: 'rgba(236,226,255,.9)', gold: [0.62, 0.6, 0.86, 1.0],
      E: { mint: [0.62, 0.52, 0.95], flame: [0.66, 0.56, 1.0], gold: [0.7, 0.62, 0.95], coral: [0.6, 0.48, 0.9] } },
    stm: { ivo: [0.42, 0.48, 0.6], cloth: [0.24, 0.3, 0.44], lac: [1.7, 2.5, 1.45], plum: [1.3, 2.0, 1.15], vein: [0.05, 0.07, 0.1], glass: [0.42, 0.34, 0.1], petal: [1.0, 0.86, 0.4], star: '#FFD447', starHi: 'rgba(255,252,220,.95)', gold: [1.12, 0.94, 0.42, 0.3],
      E: { mint: [1.0, 0.86, 0.36], flame: [1.0, 0.92, 0.6], gold: [1.0, 0.84, 0.3], coral: [0.9, 0.62, 0.36] } } };
  const MPc = () => (ML && MP[ML]) || null;
  function swapE(name, fn) { const P = MP[name]; if (!P) return fn(); const was = [E_MINT.slice(), E_FLAME.slice(), E_GOLD.slice(), E_CORAL.slice()], set = (a, b) => { a[0] = b[0]; a[1] = b[1]; a[2] = b[2]; };
    set(E_MINT, P.E.mint); set(E_FLAME, P.E.flame); set(E_GOLD, P.E.gold); set(E_CORAL, P.E.coral); try { return fn(); } finally { set(E_MINT, was[0]); set(E_FLAME, was[1]); set(E_GOLD, was[2]); set(E_CORAL, was[3]); } }
  function litT(K, name, fn) { const L = K.LIGHTS.bel, save = {}, m0 = ML; for (const k in L) save[k] = L[k]; Object.assign(L, LIGHT_T[name] || LIGHT_T.cof); ML = name; try { swapE(name, fn); } finally { ML = m0; for (const k in save) L[k] = save[k]; } }
  function lit(K, name, fn) { const L = K.LIGHTS.bel, save = {}, m0 = ML; for (const k in L) save[k] = L[k]; Object.assign(L, LIGHT[name] || LIGHT.cof); ML = name; try { swapE(name, fn); } finally { ML = m0; for (const k in save) L[k] = save[k]; } }
  const bioOf = B => { if (!B || typeof BIOMES === 'undefined') return null; for (const b of BIOS) if (B === BIOMES[b]) return b; return null; };
  const LOF = B => { const b = bioOf(B); return b ? BIO_L[b] : null; };

  /* ======================= noise that wraps (for the textures) ======================= */
  function pvn(x, y, p, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = p | 0 || 1;
    const X0 = ((xi % q) + q) % q, X1 = (X0 + 1) % q, Y0 = ((yi % q) + q) % q, Y1 = (Y0 + 1) % q, a = hh(X0, Y0, s), b = hh(X1, Y0, s), c = hh(X0, Y1, s), d = hh(X1, Y1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  let DOM = 6; const wn = (x, y, f, s) => { const q = Math.max(1, Math.round(DOM * f)), k = q / DOM; return pvn(x * k, y * k, q, s); };   // (the frequency snapped so the noise closes on the texture's own period: no seam)
  let GK = null, KK = null;
  const nf = (x, y, f, s) => GK ? wn(x, y, f, s) : KK.vn(x * f + s * 3.17, y * f - s * 1.31);
  const fb = (x, y, f, s) => nf(x, y, f, s) * 0.52 + nf(x, y, f * 2, s + 7) * 0.3 + nf(x, y, f * 4, s + 13) * 0.18;
  const MM = () => (GK || KK).M;

  /* ======================= materials ======================= (each sets the kit's M; u, v surface coordinates in tiles) */
  const glowAdd = (M, e, k) => { M.er += e[0] * k; M.eg += e[1] * k; M.eb += e[2] * k; };
  // a crack network (0 away from a crack .. 1 on it): the level lines of a warped noise, a finer set branching off
  function crack(u, v, sd, f) { const w = nf(u, v, 0.5 * f, sd + 1) - 0.5, a = Math.abs(nf(u + w * 0.9, v - w * 0.6, f, sd) - 0.5), b = Math.abs(nf(u - w * 0.5, v + w * 0.8, f * 2, sd + 5) - 0.5);
    const k = f / 1.5; return Math.max(ss(0.026 * k, 0.007 * k, a), ss(0.016 * k, 0.004 * k, b) * (nf(u, v, f * 0.5, sd + 8) > 0.45 ? 0.85 : 0)); }
  // tarnished gold: metal; dark in the cavities, worn bright at edges and tips (w 0..1)
  function goldM(u, v, sd, w, ao) { const M = MM(), s1 = nf(u, v, 4, sd), s2 = nf(u, v, 14, sd + 2), tn = clamp((1 - (ao == null ? 1 : ao)) * 0.8 + ss(0.6, 0.9, s1) * 0.4, 0, 1) * (1 - (w || 0) * 0.85);
    M.mt = 0.95 - tn * 0.4; M.r = 0.13; M.g = 0.1; M.b = 0.06; M.fr = lerp(0.86, 0.4, tn) * (0.85 + 0.25 * s2); M.fg = lerp(0.7, 0.3, tn) * (0.85 + 0.25 * s2); M.fb = lerp(0.4, 0.16, tn) * (0.85 + 0.25 * s2); M.rg = lerp(0.22, 0.6, tn) * (0.85 + 0.3 * s2) * (1 - (w || 0) * 0.4); M.cc = 0;
    const P = MPc(); if (P) { const g = P.gold, q = 1 - tn * g[3]; if (ML === 'drk') { const l = (M.fr + M.fg + M.fb) / 3; M.fr = l * g[0]; M.fg = l * g[1]; M.fb = l * g[2]; } else { M.fr = Math.min(1, M.fr * g[0] / q); M.fg = Math.min(1, M.fg * g[1] / q); M.fb = Math.min(1, M.fb * g[2] / q); } M.rg *= ML === 'lit' ? 0.7 : ML === 'stm' ? 0.85 : 1; } }   // (v485 YE: the element's metal)
  // (v485 YE) copper (the Storm Belfry's fittings and lightning rods): warm metal, a blue-green verdigris in its hollows (ao low)
  function copperM(u, v, sd, w, ao) { const M = MM(), s1 = nf(u, v, 5, sd), vg = clamp((1 - (ao == null ? 1 : ao)) * 1.4 + ss(0.62, 0.9, s1) * 0.5 - (w || 0) * 0.8, 0, 1);
    M.mt = 0.95 - vg * 0.85; M.r = lerp(0.12, 0.26, vg); M.g = lerp(0.07, 0.5, vg); M.b = lerp(0.05, 0.44, vg); M.fr = 0.96; M.fg = 0.58 + 0.06 * s1; M.fb = 0.4; M.rg = lerp(0.24, 0.7, vg) * (1 - (w || 0) * 0.4); M.cc = 0; }
  // bone porcelain: a glazed warm ivory, crazed, tea-stained with age; kc > 0: its cracks filled with gold (kintsugi)
  function ivoryM(u, v, sd, t, kc, f) { const M = MM(), g = fb(u, v, 1.5, sd), k = (t || 1) * (0.9 + 0.13 * g); M.r = 0.9 * k; M.g = 0.865 * k; M.b = 0.755 * k; M.rg = 0.3; M.cc = 0.5; M.mt = 0;
    const s2 = nf(u, v, 1, sd + 9); if (s2 > 0.6) { const q = (s2 - 0.6) * 1.7; M.r *= 1 - 0.05 * q; M.g *= 1 - 0.1 * q; M.b *= 1 - 0.2 * q; }
    if (Math.abs(nf(u, v, 13, sd + 11) - 0.5) < 0.02) M.ao *= 0.93;   // (the glaze's crazing)
    { const P = MPc(); if (P) { M.r = Math.min(1, M.r * P.ivo[0]); M.g = Math.min(1, M.g * P.ivo[1]); M.b = Math.min(1, M.b * P.ivo[2]); if (ML === 'lit') { M.cc = 0.62; M.rg = 0.2; const vq = Math.abs(nf(u + nf(u, v, 0.7, sd + 31) * 0.8, v, 1.4, sd + 33) - 0.5); if (vq < 0.018) { M.r -= P.vein[0] * 0.6; M.g -= P.vein[1] * 1.6; M.b -= P.vein[2]; } } else if (ML === 'drk') { M.cc = 0.85; M.rg = 0.16; } else { M.cc = 0.3; M.rg = 0.48; } } }   // (v485 YE: marble / black porcelain / slate)
    if (kc) { const c = crack(u, v, sd + 21, f || 1.5) * kc; if (c > 0.42) { const ao = M.ao; goldM(u * 5, v * 5, sd + 23, 0.75, 1); const G = MM(); G.ao = ao; G.er += 0.03; G.eg += 0.022; } else if (c > 0.12) { M.ao *= 0.84; M.r *= 0.96; M.b *= 0.9; } } }
  // black lacquer / polished black stone: near-black plum under a deep clear coat
  function lacqM(u, v, sd, t) { const M = MM(), g = fb(u, v, 1.7, sd), k = (t || 1) * (0.75 + 0.5 * g); M.r = 0.03 * k; M.g = 0.022 * k; M.b = 0.045 * k; M.rg = 0.14; M.cc = 0.9; M.mt = 0;
    const P = MPc(); if (P) { if (ML === 'lit') { const q = 0.82 + 0.1 * g; M.r = P.lac[0] * q; M.g = P.lac[1] * q; M.b = P.lac[2] * q; M.rg = 0.22; M.cc = 0.7; } else { M.r *= P.lac[0]; M.g *= P.lac[1]; M.b *= P.lac[2]; } } }   // (v485 YE: pearl / black / gunmetal)
  // plum marble: near-black plum (#171222), violet veins, polished
  function plumM(u, v, sd, t) { const M = MM(), g = fb(u, v, 1.6, sd), k = (t || 1) * (0.78 + 0.4 * g); M.r = 0.085 * k; M.g = 0.06 * k; M.b = 0.125 * k; M.rg = 0.24; M.cc = 0.7; M.mt = 0;
    const w = nf(u, v, 1, sd + 3) - 0.5, a = Math.abs(nf(u + w * 1.2, v + w * 0.4, 2, sd + 5) - 0.5); const P = MPc();
    if (P && ML === 'lit') { const q = 0.84 + 0.16 * g; M.r = P.plum[0] * q; M.g = P.plum[1] * q; M.b = P.plum[2] * q; M.rg = 0.22; M.cc = 0.6; if (a < 0.03) { const q2 = 1 - a / 0.03; M.r += 0.12 * q2; M.g += 0.1 * q2; M.b += 0.05 * q2; } return; }   // (v485 YE: rose marble, gold-veined)
    if (P) { M.r *= P.plum[0]; M.g *= P.plum[1]; M.b *= P.plum[2]; }
    if (a < 0.03) { const q = 1 - a / 0.03, vc = P ? P.vein : [0.09, 0.06, 0.14]; M.r += vc[0] * q; M.g += vc[1] * q; M.b += vc[2] * q; } }
  // coral cloth: matte, its folds running down it (f -1..1 across a fold)
  function clothM(u, v, sd, t, fold) { const M = MM(), g = nf(u, v, 6, sd), k = (t || 1) * (0.86 + 0.14 * g) * (0.82 + 0.18 * Math.cos((fold || 0) * 3.1)); M.r = 0.84 * k; M.g = 0.45 * k; M.b = 0.44 * k; M.rg = 0.85; M.cc = 0; M.mt = 0; { const P = MPc(); if (P) { M.r = P.cloth[0] * k; M.g = P.cloth[1] * k; M.b = P.cloth[2] * k; if (ML === 'drk') { M.rg = 0.5; M.cc = 0.2; } } } if (Math.abs(md(v * 26, 1) - 0.5) < 0.12) M.ao *= 0.95; }
  // candle wax: warm ivory, the flame's light soaking its top (h 0 at its foot .. 1 at its tip)
  function waxM(u, v, sd, h) { const M = MM(), k = 0.92 + 0.1 * nf(u, v, 7, sd); M.r = 0.93 * k; M.g = 0.88 * k; M.b = 0.74 * k; M.rg = 0.5; M.cc = 0.15; M.mt = 0; if (ML === 'drk') { M.r = 0.1 * k; M.g = 0.08 * k; M.b = 0.15 * k; M.cc = 0.6; M.rg = 0.25; } else if (ML === 'lit') { M.r = 0.98 * k; M.g = 0.95 * k; M.b = 0.9 * k; } else if (ML === 'stm') { M.r = 0.7 * k; M.g = 0.74 * k; M.b = 0.8 * k; } glowAdd(M, E_FLAME, 0.3 * ss(0.45, 1, h || 0)); }   // (v485 YE: black wax in the crypt)
  // mint glass lit from inside (k its light)
  function mintM(u, v, sd, k) { const M = MM(), g = nf(u, v, 5, sd), P = MPc(); M.r = P ? P.glass[0] : 0.2; M.g = P ? P.glass[1] : 0.42; M.b = P ? P.glass[2] : 0.4; M.rg = 0.12; M.cc = 0.8; M.mt = 0; glowAdd(M, E_MINT, (k == null ? 0.6 : k) * (0.75 + 0.35 * g)); }
  // a dark opening (d 0 at its lip .. 1 deep inside): falling away to black, a light far inside (e its colour, k its strength)
  function voidM(d, e, k) { const M = MM(), w = 1 - ss(0, 0.7, d); M.r = 0.1 * w * w + 0.008; M.g = 0.08 * w * w + 0.005; M.b = 0.14 * w * w + 0.012; M.rg = 0.7; M.cc = 0; M.mt = 0; M.ao *= 0.35 + 0.65 * w; if (k) glowAdd(M, e || E_MINT, k * ss(0.5, 1, d)); }
  // four-point star (an astroid): inside it when < 1 (s its reach)
  const star4 = (dx, dy, s) => Math.pow(Math.pow(Math.abs(dx) / s, 0.62) + Math.pow(Math.abs(dy) / s, 0.62), 1 / 0.62);

  /* ======================= shape helpers ======================= */
  const contact = (K, S, rx, ry, a, x, y) => K.contact(S, x || 0, y == null ? 0.03 : y, rx, ry, a);
  const R1 = s => { let x = (s * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  function inkB(K, S, col, a) { K.ink(S, col, Math.min(0.88, a * 1.75)); if (S.w * S.h > 1600) K.ink(S, col, Math.min(0.5, a * 0.8)); }
  function punch(S, k) { S.lock(); const d = S.d, n = d.length; for (let i = 0; i < n; i += 4) { if (d[i + 3] < 8) continue; for (let j = 0; j < 3; j++) { const v = d[i + j] / 255, w = v + (v - 0.5) * k; d[i + j] = w <= 0 ? 0 : w >= 1 ? 255 : w * 255; } } S.unlock(); }
  function softIn(S, x, y, r, col, a, sy) { const c = S.c; c.save(); try { c.globalCompositeOperation = 'lighter'; c.translate(x, y); if (sy) c.scale(1, sy); const q = col.map(v => Math.round(v * 255)).join(','), g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${q},${a})`); g.addColorStop(0.45, `rgba(${q},${a * 0.4})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); } finally { c.restore(); } }
  // light that stays on what is painted (source-atop): a candle's warmth on its own holder
  function warmOn(S, x, y, r, col, a) { const c = S.c; c.save(); try { c.globalCompositeOperation = 'source-atop'; const q = col.map(v => Math.round(v * 255)).join(','), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${q},${a})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } finally { c.restore(); } }
  // things that rise out of sight: the picture's top darkened toward the void from y1 (lit) up to y0 (gone)
  function fadeUp(S, x0, x1, y0, y1) { const c = S.c; c.save(); try { c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, y1, 0, y0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.6, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(x0, y0 - 0.5, x1 - x0, y1 - y0 + 0.5); } finally { c.restore(); } }
  // a four-point star drawn in 2D after the shading (tiles): gold leaf with a bright heart
  function starP(c, x, y, s, col, hi) { c.save(); try { c.translate(x, y); c.fillStyle = col || '#C9AC6C'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, r = i % 2 ? s * 0.24 : s; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.fillStyle = hi || 'rgba(255,246,214,.9)'; c.beginPath(); c.arc(0, 0, s * 0.16, 0, TAU); c.fill(); } finally { c.restore(); } }
  // the one constellation (CATH.CONSTELLATION, 20zzk; the same four stars in every view): [x, y, size] about its middle, about 3 units wide
  const CONST0 = [[-1.45, 0.34, 0.8], [-0.55, -0.3, 1.0], [0.5, -0.12, 0.86], [1.4, 0.4, 0.72]];
  const constel = () => { try { const C = typeof CATH !== 'undefined' && CATH && CATH.CONSTELLATION; if (C && C.length >= 4 && C[0].length >= 2) return C.map(p => [p[0], p[1], p[2] == null ? 1 : p[2]]); if (C && C.stars && C.stars.length >= 4) return C.stars.map(p => [p.x * 1.45, p.y * 0.62 * 1.45, p.s || 1]);   /* (20zzk's: x, y in -1..1, its painter flattens y by 0.62) */ } catch (e) {} return CONST0; };
  function constelP(c, x, y, s, col, hi) { const P = constel(); let w = 0; for (const p of P) w = Math.max(w, Math.abs(p[0])); const k = s / (w || 1.45); for (const p of P) starP(c, x + p[0] * k, y + p[1] * k, k * 0.36 * p[2], col, hi); }
  /* (v485 YE) each element's sign, sewn on its banners and set in its floors' medallions (2D, tiles): Light a sun disc with twelve
     rays, Dark an eclipse (a black disc in a corona), Thunder a forked bolt */
  function emblem(c, x, y, s, col, L) { L = L || ML; c.save(); try { c.translate(x, y); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    if (L === 'lit') { c.beginPath(); c.arc(0, 0, s * 0.36, 0, TAU); c.fill(); c.lineWidth = s * 0.07; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r1 = s * (i % 2 ? 0.74 : 0.92); c.beginPath(); c.moveTo(Math.cos(a) * s * 0.48, Math.sin(a) * s * 0.48); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke(); } c.fillStyle = 'rgba(255,250,236,.85)'; c.beginPath(); c.arc(-s * 0.08, -s * 0.08, s * 0.12, 0, TAU); c.fill(); }
    else if (L === 'drk') { c.lineWidth = s * 0.1; c.beginPath(); c.arc(0, 0, s * 0.62, 0, TAU); c.stroke(); c.globalAlpha *= 0.55; c.lineWidth = s * 0.05; c.beginPath(); c.arc(0, 0, s * 0.82, 0, TAU); c.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; c.beginPath(); c.moveTo(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.7); c.lineTo(Math.cos(a) * s * 0.98, Math.sin(a) * s * 0.98); c.stroke(); } c.globalAlpha /= 0.55; c.fillStyle = 'rgba(10,6,20,.95)'; c.beginPath(); c.arc(s * 0.06, -s * 0.03, s * 0.52, 0, TAU); c.fill(); }
    else { c.beginPath(); c.moveTo(s * 0.18, -s * 0.95); c.lineTo(-s * 0.36, s * 0.08); c.lineTo(-s * 0.02, s * 0.08); c.lineTo(-s * 0.2, s * 0.95); c.lineTo(s * 0.4, -s * 0.18); c.lineTo(s * 0.06, -s * 0.18); c.lineTo(s * 0.3, -s * 0.95); c.closePath(); c.fill(); c.strokeStyle = 'rgba(40,30,8,.5)'; c.lineWidth = s * 0.03; c.stroke(); } } finally { c.restore(); } }
  // a thin gold halo ring round a flame (the Radiant Nave's candles)
  function halo(c, x, y, r) { c.save(); try { const g = c.createRadialGradient(x, y, r * 0.6, x, y, r * 1.25); g.addColorStop(0, 'rgba(255,236,200,0)'); g.addColorStop(0.5, 'rgba(255,226,180,.35)'); g.addColorStop(1, 'rgba(255,226,180,0)'); c.fillStyle = g; c.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6); c.strokeStyle = 'rgba(242,216,142,.95)'; c.lineWidth = r * 0.12; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,250,230,.8)'; c.lineWidth = r * 0.04; c.beginPath(); c.arc(x, y, r * 1.02, Math.PI * 1.1, Math.PI * 1.7); c.stroke(); } finally { c.restore(); } }
  // a foot: a gold-banded ivory socket a thing rises from (x its middle, w its radius)
  function foot(K, S, x, w, sd, by) { K.rev(S, x, by == null ? 0.02 : by, h => w * (h < 0.06 ? 1.08 : h < 0.16 ? 0.95 : 0.8), 0, 0.26, { mat: (u, h, ao) => { if (h > 0.16 && h < 0.21) goldM(u * 3, h * 4, sd + 1, h > 0.19 ? 0.5 : 0.1, ao); else ivoryM(u * 2, h * 3, sd, 0.92, 0.9, 3); }, top: true, capMat: cx => ivoryM(cx * 3, 0.3, sd + 2, 1.0, 0) }); S.unlock(); }
  // a pointed (gothic) arch's centre line from foot L over apex A to foot R (two quarter ellipses meeting in a point)
  function archLine(L, A, R, n) { const pts = []; n = n || 12; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; pts.push([L[0] + (A[0] - L[0]) * (1 - Math.cos(t)), L[1] + (A[1] - L[1]) * Math.sin(t)]); } for (let i = n - 1; i >= 0; i--) { const t = i / n * Math.PI / 2; pts.push([R[0] + (A[0] - R[0]) * (1 - Math.cos(t)), R[1] + (A[1] - R[1]) * Math.sin(t)]); } return pts; }
  // a tube of kintsugi ivory, a gold tracery edge along one side of it (side -1 | 0 | 1)
  function ivTube(K, S, pts, r0, r1, sd, side, kc) { K.tube(S, pts, r0, r1, (t, s2, ao) => { if (side && s2 * side > 0.5) { goldM(t * 14, s2 * 2, sd + 3, s2 * side > 0.8 ? 0.6 : 0.15, ao); if (md(t * 22, 1) < 0.3 && s2 * side < 0.8) { const M = MM(); M.fr *= 0.45; M.fg *= 0.42; M.fb *= 0.4; M.ao *= 0.7; } return; } ivoryM(t * 6, s2 * 0.7, sd, 1.02, kc == null ? 1 : kc, 2.2); const M = MM(); if (side && s2 * side > 0.4) M.ao *= 0.8; }); S.unlock(); }

  /* ======================= the props ======================= */
  // (box: the picture's box about its feet in tiles; paint(K, S, v, L); el: its element; hp; nv: painted variants)
  // where a candelabrum's flames stand (tiles from its feet): [x, y of the wick's tip]
  const CANDLES = v => v === 1 ? [[-0.52, -2.78], [0, -3.1], [0.52, -2.7]] : v === 2 ? [[-0.34, -0.72], [0.04, -1.22], [0.36, -0.58], [-0.06, -0.44], [0.2, -0.88]] : v === 3 ? [[0, -2.42]] : [[0, -3.16]];
  function candle(K, S, x, by, h0, h1, r, sd) { K.rev(S, x, by, h => r * (h > h1 - 0.03 ? 0.86 : 1), h0, h1, { mat: (u, h) => waxM(u * 6, h * 3, sd, (h - h0) / (h1 - h0)), top: true, capMat: () => { waxM(0, 0, sd, 1); glowAdd(MM(), E_FLAME, 0.35); } }); S.unlock();
    const c = S.c; c.save(); c.strokeStyle = 'rgba(40,24,20,.9)'; c.lineWidth = 0.016; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, by - h1 - 0.005); c.lineTo(x + 0.008, by - h1 - 0.06); c.stroke(); c.restore(); }
  function stem(K, S, x, h0, h1, sd, knops) { K.rev(S, x, 0.02, h => { let r = 0.04; for (const kh of knops || []) r += 0.05 * Math.exp(-Math.pow((h - kh) / 0.06, 2)); return r; }, h0, h1, { mat: (u, h, ao) => goldM(u * 5, h * 3, sd, Math.abs(u) < 0.02 ? 0.5 : 0.12, ao) }); S.unlock(); }
  function pan(K, S, x, h, r, sd, by) { K.rev(S, x, by == null ? 0.02 : by, q => r * (0.55 + 0.45 * ss(h - 0.07, h, q)), h - 0.07, h, { mat: (u, q, ao) => goldM(u * 5, q * 6, sd, q > h - 0.02 ? 0.6 : 0.1, ao), top: true, capMat: cx => goldM(cx * 5, 0, sd + 1, 0.2, 0.7) }); S.unlock(); }
  function vaseProf(v) { return h => v === 2 ? 0.2 + 0.42 * Math.sin(clamp(h / 0.75, 0, 1) * Math.PI) * (0.75 + 0.25 * h) + (h > 0.7 ? 0.05 : 0) : v === 1 ? 0.16 + 0.34 * Math.pow(Math.sin(clamp(h / 1.25, 0, 1) * Math.PI), 0.8) * (1 - 0.25 * h / 1.25) + 0.1 * ss(1.1, 1.3, h) : 0.15 + 0.36 * Math.pow(Math.sin(clamp((h + 0.1) / 1.5, 0, 1) * Math.PI), 1.2) + 0.12 * ss(1.15, 1.42, h); }
  const RIBC = v => { const d = v % 2 ? -1 : 1, k = v >= 2 ? 0.72 : 1, R = 2.7 * k, th0 = -0.5, th1 = 2.25, cy = R * Math.sin(th0), x0 = 0, cx = x0 + d * R * Math.cos(th0), pts = []; for (let i = 0; i <= 30; i++) { const th = th0 + (th1 - th0) * i / 30; pts.push([cx - d * R * Math.cos(th), cy - R * Math.sin(th)]); } return { pts, d, k, x0 }; };
  const DEF = {
    /* candles: a tall gold candelabrum (one or three ivory candles), a cluster of candles on a gold dish, a short thick altar candle */
    cathcandle: { box: () => [-1.0, -3.6, 1.0, 0.42], el: 'fire', hp: 3, nv: 4,
      paint(K, S, v, L) { const sd = 11 + v * 7, F = CANDLES(v);
        if (v === 2) { contact(K, S, 0.75, 0.26, 0.5); pan(K, S, 0, 0.1, 0.6, sd, 0.05); const by = [0.0, -0.04, 0.02, 0.1, 0.07], rr = [0.085, 0.075, 0.09, 0.1, 0.07]; for (const i of [1, 0, 2, 4, 3]) candle(K, S, F[i][0], 0.05 + by[i], 0.08, -F[i][1] - 0.06 + by[i] + 0.05, rr[i], sd + i); }
        else { contact(K, S, 0.6, 0.22, 0.5); K.rev(S, 0, 0.02, h => 0.36 * (1 - ss(0, 0.3, h)) + 0.06, 0, 0.3, { mat: (u, h, ao) => goldM(u * 4, h * 5, sd, h < 0.04 ? 0.5 : 0.15, ao) }); S.unlock();
          if (v === 1) { stem(K, S, 0, 0.25, 2.5, sd + 1, [0.7, 1.5, 2.1]); for (const d of [-1, 1]) { const A = []; for (let i = 0; i <= 10; i++) { const t = i / 10; A.push([d * 0.52 * Math.sin(t * Math.PI / 2), -2.0 - 0.34 * (1 - Math.cos(t * Math.PI / 2)) - 0.1 * Math.sin(t * Math.PI) * 0]); } K.tube(S, A, 0.035, 0.03, (t, s2, ao) => goldM(t * 6, s2, sd + 2, Math.abs(s2) < 0.3 ? 0.5 : 0.1, ao)); S.unlock(); }
            for (let i = 0; i < 3; i++) { const top = -F[i][1] - 0.06, p0 = i === 1 ? 2.52 : 2.36; pan(K, S, F[i][0], p0, 0.17, sd + 3 + i); candle(K, S, F[i][0], 0.02, p0, top, 0.062, sd + 5 + i); } }
          else { const top = -F[0][1] - 0.06, p0 = v === 3 ? 1.5 : 2.55; stem(K, S, 0, 0.25, p0, sd + 1, v === 3 ? [0.6, 1.2] : [0.7, 1.4, 2.2]); pan(K, S, 0, p0 + 0.02, v === 3 ? 0.3 : 0.2, sd + 3); candle(K, S, 0, 0.02, p0 + 0.02, top, v === 3 ? 0.13 : 0.07, sd + 5); } }
        inkB(K, S, INK[L], 0.4); for (const [x, y] of F) { warmOn(S, x, y + 0.1, 0.7, E_FLAME, 0.34); softIn(S, x, y - 0.05, 0.09, E_FLAME, 0.9, 1.5); }
        if (ML === 'lit') for (const [x, y] of F) halo(S.c, x, y - 0.06, v === 2 ? 0.13 : 0.2); } },   // (v485 YE: the Radiant Nave's candles are haloed)
    /* a coral banner on a gold pole: the constellation (or one star) sewn on it in gold, a swallow tail, a gold fringe */
    cathbanner: { box: () => [-1.3, -4.5, 1.3, 0.42], el: 'wind', hp: 3, nv: 4,
      paint(K, S, v, L) { const sd = 41 + v * 7, X = XK(), side = v % 2 ? (v === 1 ? 1 : -1) : 0, bw = side ? 0.5 : v === 2 ? 0.44 : 0.62, bx = side * 0.62, top = -3.72, len = v === 2 ? 2.7 : side ? 1.9 : 2.3;
        contact(K, S, 0.5, 0.2, 0.5); foot(K, S, 0, 0.26, sd);
        K.rev(S, 0, 0.02, () => 0.042, 0.24, 4.05, { mat: (u, h, ao) => goldM(u * 5, h * 2, sd + 1, Math.abs(u) < 0.015 ? 0.5 : 0.12, ao) }); S.unlock();
        K.tube(S, side ? [[-side * 0.08, top], [bx + side * bw + side * 0.08, top]] : [[-bw - 0.1, top], [bw + 0.1, top]], 0.032, 0.032, (t, s2, ao) => goldM(t * 8, s2, sd + 2, (t < 0.06 || t > 0.94) ? 0.7 : 0.2, ao)); S.unlock();
        const pts = [[bx - bw, top + 0.03], [bx + bw, top + 0.03], [bx + bw, top + len], [bx, top + len - (v === 2 ? -0.3 : 0.32)], [bx - bw, top + len]];
        X.plate(K, S, pts, [0.05, 0.97, 0.2], 0.02, (px, py, ao, e) => { const fx = (px - bx) / bw, fy = (py - top) / len; if (Math.abs(fx) > 0.84 || fy < 0.045) { goldM(px * 9, py * 9, sd + 3, 0.35, ao); return; } clothM(px * 2, py * 2, sd + 4, 1, fx * 2.2 + Math.sin(fy * 5 + v) * 0.5); if (v === 2 && Math.abs(md(fy * 3.2, 1) - 0.5) < 0.05 && fy > 0.5) goldM(px * 9, py * 9, sd + 5, 0.3, ao); }); S.unlock();
        const c = S.c, P = MPc(), sc = P ? P.star : '#C9AC6C'; if (P) emblem(c, bx, top + len * (v === 2 ? 0.3 : 0.4), bw * (v === 0 ? 0.62 : 0.5), sc); else if (v === 0) constelP(c, bx, top + len * 0.36, bw * 0.78, '#C9AC6C'); else starP(c, bx, top + len * (v === 2 ? 0.26 : 0.38), bw * 0.42, '#C9AC6C');
        K.ball(S, 0, -4.12, 0.085, 0.085, (dx, dy, ao) => goldM(dx * 3, dy * 3, sd + 6, 0.5, ao)); S.unlock(); starP(c, 0, -4.3, 0.15, P ? sc : '#D8BC7A', P ? P.starHi : null);
        inkB(K, S, INK[L], 0.4); } },
    /* kintsugi porcelain: an amphora, a lidded jar, a black lacquer bowl mended with gold, a broken urn with a mint light inside */
    cathurn: { box: () => [-0.95, -2.1, 0.95, 0.4], el: 'earth', hp: 3, nv: 4,
      paint(K, S, v, L) { const sd = 71 + v * 9, pf = vaseProf(v === 3 ? 0 : v), H = v === 2 ? 0.8 : v === 1 ? 1.32 : v === 3 ? 1.0 : 1.45, lac = v === 2, R = R1(sd);
        contact(K, S, 0.6, 0.22, 0.5); void R;
        K.rev(S, 0, 0.02, pf, 0, H, {           mat: (u, h, ao, inside) => { if (inside) { voidM(clamp(1 - h / H, 0, 1) * 0.7 + 0.2, E_MINT, 0.5); return; } if (h < 0.06 || h > H - 0.07) { goldM(u * 4, h * 5, sd + 1, 0.4, ao); return; }
            if (lac) { lacqM(u * 2, h * 2, sd, 1.2); const c = crack(u * 1.2, h * 1.2, sd + 3, 2.6); if (c > 0.4) { goldM(u * 6, h * 6, sd + 4, 0.8, 1); glowAdd(MM(), E_GOLD, 0.04); } return; } ivoryM(u * 1.4, h * 1.4, sd, 1.02, 1.6, 2.0); if (Math.abs(h - H * 0.62) < 0.012) MM().ao *= 0.8; },
          top: true, capMat: (cx, h, ao, a, b, c2, ey) => { if (v === 1) ivoryM(cx * 3, (ey || 0) * 2, sd + 5, 1.08, 0); else voidM(clamp(1 - Math.hypot(cx / pf(H), ey || 0), 0, 1), E_MINT, v === 3 ? 1.1 : lac ? 0.12 : 0); } }); S.unlock();
        if (v === 1) { K.rev(S, 0, 0.02, h => 0.2 * (1 - ss(H, H + 0.2, h)) + 0.03, H, H + 0.2, { mat: (u, h) => ivoryM(u * 3, h * 3, sd + 6, 1.05, 1, 3) }); S.unlock(); K.ball(S, 0, -H - 0.25, 0.06, 0.06, (dx, dy, ao) => goldM(dx * 3, dy * 3, sd + 7, 0.5, ao)); S.unlock(); }
        if (v === 0) for (const d of [-1, 1]) { const A = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI; A.push([d * (pf(1.15) - 0.02 + 0.2 * Math.sin(t)), -1.3 + 0.36 * (i / 8) + 0.02]); } K.tube(S, A, 0.03, 0.03, (t, s2, ao) => goldM(t * 6, s2, sd + 8, 0.3, ao)); S.unlock(); }
        inkB(K, S, INK[L], 0.4); if (v === 3) softIn(S, 0, -1.05, 0.5, E_MINT, 0.3); } },
    /* a miniature cathedral on an altar: a plum altar banded with gold, a tiny ivory nave under a steep roof, spires, its little door lit */
    cathmodel: { box: () => [-1.35, -3.0, 1.35, 0.45], el: 'light', hp: 5, nv: 2,
      paint(K, S, v, L) { const sd = 101 + v * 11, X = XK(); contact(K, S, 1.2, 0.34, 0.55);
        K.rbox(S, 0, 0.04, 1.0, 0.5, 0, 0.72, 0.05, (f, u, vv, ao) => { if (f === 'f' && (vv > 0.6 || vv < 0.07)) { goldM(u * 5, vv * 5, sd, vv > 0.66 ? 0.5 : 0.15, ao); return; } if (f === 'f' && Math.abs(md(u + 0.33, 0.66) - 0.33) < 0.2 && vv > 0.14 && vv < 0.14 + 0.36 * Math.sqrt(clamp(1 - Math.pow((md(u + 0.33, 0.66) - 0.33) / 0.2, 2), 0, 1)) + 0.05) { voidM(0.6, E_GOLD, 0.05); return; } plumM(u * 2, vv * 2, sd + 1, 1.5); }); S.unlock();
        K.rbox(S, 0, 0.04, 1.08, 0.56, 0.72, 0.8, 0.03, (f, u, vv) => ivoryM(u * 2, vv * 2, sd + 2, 1.05, 1, 2.5)); S.unlock();
        // the little nave: walls, arched windows lit from inside, a steep tiled roof, a gold ridge
        const z0 = 0.8, nx = v ? 0.1 : -0.08, hw = 0.56, wh = 0.42;
        K.rbox(S, nx, 0.04, hw, 0.2, z0, z0 + wh, 0.02, (f, u, vv, ao) => { if (f !== 'f') { ivoryM(u * 4, vv * 4, sd + 3, 0.9, 0); return; } const q = md(u + 0.07, 0.14) - 0.07, a = Math.abs(q) < 0.035 && vv > z0 + 0.1 && vv < z0 + 0.3 - Math.abs(q) * 1.6; if (a) { const M = MM(); M.r = 0.2; M.g = 0.3; M.b = 0.28; M.rg = 0.3; glowAdd(M, E_MINT, 0.55); return; } if (Math.abs(u) < 0.07 && vv < z0 + 0.24 - Math.abs(u) * 1.2) { const M = MM(); M.r = 0.4; M.g = 0.3; M.b = 0.15; glowAdd(M, E_FLAME, 0.95); return; } ivoryM(u * 4, vv * 4, sd + 3, 1.02, 0.8, 5); }); S.unlock();
        const ry = -(z0 + wh) - 0.04 + 0.04 - 0.068; X.plate(K, S, [[nx - hw - 0.05, ry + 0.07], [nx + hw + 0.05, ry + 0.07], [nx + hw - 0.02, ry - 0.34], [nx - hw + 0.02, ry - 0.34]], [0, 0.72, 0.7], 0.015, (px, py, ao) => { const row = md((py - ry) * 16, 1), colx = md(px * 12 + Math.floor((py - ry) * 16) * 0.5, 1); ivoryM(px * 5, py * 5, sd + 4, 0.96, 0); const M = MM(); if (row < 0.14 || colx < 0.1) M.ao *= 0.78; if (py < ry - 0.31) goldM(px * 8, py * 8, sd + 5, 0.5, ao); }); S.unlock();
        for (const [sx, sh, sr] of v ? [[nx - 0.36, 1.25, 0.1], [nx + 0.34, 0.8, 0.075]] : [[nx + 0.3, 1.35, 0.11]]) { K.rev(S, sx, 0.0, h => sr * (h < z0 + wh + 0.16 ? 1 : 1 - ss(z0 + wh + 0.16, z0 + wh + sh, h)) + 0.004, z0, z0 + wh + sh, { mat: (u, h, ao) => { const hb = h - z0 - wh - 0.16; if (hb > -0.03 && hb < 0.02) { goldM(u * 9, h * 9, sd + 6, 0.4, ao); return; } if (hb < -0.06 && Math.abs(u) < sr * 0.3 && md(h, 0.2) > 0.07) { const M = MM(); M.r = 0.2; M.g = 0.3; M.b = 0.28; glowAdd(M, E_MINT, 0.5); return; } ivoryM(u * 5, h * 5, sd + 7, 1.02, 0.8, 5); } }); S.unlock(); starP(S.c, sx, -(z0 + wh + sh) - 0.06, 0.07, '#D8BC7A'); }
        inkB(K, S, INK[L], 0.4); softIn(S, nx, -z0 - 0.14, 0.22, E_FLAME, 0.5); } },
    /* a rib: a curved ivory tusk rising out of the floor and bending over, its inner edge a band of pierced gold tracery, its cracks gold */
    cathrib: { box: v => { const d = v % 2 ? -1 : 1, R = 2.7 * (v >= 2 ? 0.72 : 1), a = -0.9, b = 1.5 * R + 0.3; return [d > 0 ? a : -b, -(1.48 * R + 0.35), d > 0 ? b : -a, 0.45]; }, el: 'earth', hp: 6, nv: 4,
      paint(K, S, v, L) { const sd = 131 + v * 9, { pts, d, k, x0 } = RIBC(v); contact(K, S, 0.9 * k, 0.3, 0.55, x0);
        K.rev(S, x0, 0.03, h => 0.56 * k * (1 - 0.3 * ss(0, 0.3, h)), 0, 0.3, { mat: (u, h, ao) => { if (h > 0.2) goldM(u * 4, h * 5, sd + 1, 0.4, ao); else plumM(u * 2, h * 2, sd + 2, 1.5); }, top: true, capMat: cx => goldM(cx * 4, 0, sd + 1, 0.2, 0.8) }); S.unlock();
        ivTube(K, S, pts, 0.4 * k, 0.035, sd, d, 1.4); inkB(K, S, INK[L], 0.42); } },
    /* arches that end inside other arches: a great pointed arch whose far leg comes down on the crown of a smaller one, and that one's on a smaller still */
    catharch: { box: () => [-2.1, -4.9, 2.1, 0.45], el: 'earth', hp: 6, nv: 2,
      paint(K, S, v, L) { const sd = 161 + v * 9, d = v ? -1 : 1, P = (x, y) => [d * x, y];
        contact(K, S, 0.5, 0.2, 0.5, d * -1.6); contact(K, S, 0.9, 0.24, 0.5, d * 0.7);
        const A3 = archLine(P(-0.35, 0), P(0.3, -1.25), P(0.95, 0), 9), A2 = archLine(P(0.3, -1.15), P(1.05, -2.6), P(1.8, 0), 10), A1 = archLine(P(-1.6, 0), P(-0.3, -4.5), P(1.05, -2.5), 14);
        for (const [x, w] of [[-0.35, 0.13], [0.95, 0.13], [1.8, 0.16], [-1.6, 0.2]]) foot(K, S, d * x, w + 0.05, sd + 9);
        ivTube(K, S, A3, 0.085, 0.085, sd + 2, 0, 1); ivTube(K, S, A2, 0.115, 0.115, sd + 1, 0, 1.1); ivTube(K, S, A1, 0.16, 0.15, sd, 0, 1.2);
        // (gold bosses where an arch lands on another's crown, a hanging mint drop under the great crown)
        for (const [x, y, r] of [[0.3, -1.22, 0.1], [1.05, -2.56, 0.13], [-0.3, -4.5, 0.14]]) { K.ball(S, d * x, y, r, r, (dx, dy, ao) => goldM(dx * 3, dy * 3, sd + 4, 0.5, ao)); S.unlock(); }
        K.tube(S, [P(-0.3, -4.4), P(-0.3, -3.7)], 0.012, 0.012, (t, s2, ao) => goldM(t * 6, s2, sd + 5, 0.3, ao)); S.unlock(); K.ball(S, d * -0.3, -3.62, 0.075, 0.1, (dx, dy) => mintM(dx * 3, dy * 3, sd + 6, 0.8)); S.unlock();
        inkB(K, S, INK[L], 0.42); softIn(S, d * -0.3, -3.62, 0.4, E_MINT, 0.2); } },
    /* an armillary: gold rings round a small mint star, on an ivory plinth */
    catharmil: { box: () => [-1.25, -3.3, 1.25, 0.42], el: 'light', hp: 4, nv: 2,
      paint(K, S, v, L) { const sd = 191 + v * 7, cy = -2.05, R = 0.9; contact(K, S, 0.8, 0.26, 0.55);
        K.rev(S, 0, 0.03, h => h < 0.12 ? 0.62 : h < 0.85 ? 0.44 + 0.05 * Math.cos(h * 9) : 0.56, 0, 0.98, { mat: (u, h, ao) => { if (h > 0.85 || (h > 0.1 && h < 0.16)) { goldM(u * 4, h * 5, sd, 0.3, ao); return; } ivoryM(u * 1.6, h * 1.6, sd + 1, 1.0, 1.2, 2.6); if (Math.abs(md(u, 0.3) - 0.15) < 0.012) MM().ao *= 0.8; }, top: true, capMat: cx => ivoryM(cx * 3, 0, sd + 2, 1.05, 0) }); S.unlock();
        K.rev(S, 0, 0.03, () => 0.035, 0.98, 1.2, { mat: (u, h, ao) => goldM(u * 5, h * 5, sd + 3, 0.3, ao) }); S.unlock();
        const ring = (rx, ry, rot, r, back) => { const pts = [], ca = Math.cos(rot), sa = Math.sin(rot); for (let i = 0; i <= 20; i++) { const a = (back ? Math.PI : 0) + i / 20 * Math.PI, x = Math.cos(a) * rx, y = Math.sin(a) * ry; pts.push([x * ca - y * sa, cy + x * sa + y * ca]); } K.tube(S, pts, r, r, (t, s2, ao) => goldM(t * 16, s2, sd + 4, (back ? 0.05 : 0.35) + (Math.abs(s2) < 0.3 ? 0.3 : 0), back ? 0.55 : ao)); S.unlock(); };
        const RS = v ? [[R, R * 0.3, 0.35, 0.036], [R * 0.86, R * 0.86, 0, 0.03], [R * 0.7, R * 0.22, -0.7, 0.028]] : [[R, R * 0.34, -0.3, 0.036], [R * 0.84, R * 0.84, 0, 0.03], [R * 0.66, R * 0.2, 0.85, 0.028]];
        for (const q of RS) ring(q[0], q[1], q[2], q[3], true);
        K.ball(S, 0, cy, 0.16, 0.16, (dx, dy) => mintM(dx * 3, dy * 3, sd + 5, 1.0)); S.unlock();
        for (const q of RS) ring(q[0], q[1], q[2], q[3], false);
        inkB(K, S, INK[L], 0.4); softIn(S, 0, cy, 0.55, E_MINT, 0.34); } },
    /* coral blossom: black lacquer branches in a kintsugi vase, clouds of small coral flowers */
    cathblossom: { box: () => [-1.7, -3.6, 1.7, 0.42], el: 'grass', hp: 3, nv: 2,
      paint(K, S, v, L) { const sd = 221 + v * 9, R = R1(sd), pf = vaseProf(1), d = v ? -1 : 1; contact(K, S, 0.6, 0.22, 0.5);
        const br = []; const grow = (x, y, a, len, r, dep) => { const pts = [[x, y]]; let px = x, py = y, an = a; const n = 5; for (let i = 0; i < n; i++) { an += (R() - 0.5) * 0.5; px += Math.sin(an) * len / n; py -= Math.cos(an) * len / n; pts.push([px, py]); } br.push([pts, r, dep]); if (dep < 3) { const k = dep === 0 ? 3 : 2; for (let i = 0; i < k; i++) grow(px, py, an + (i - (k - 1) / 2) * 0.75 + (R() - 0.5) * 0.3 + d * 0.12, len * 0.68, r * 0.6, dep + 1); } };
        grow(0, -1.2, d * 0.08, 0.85, 0.045, 0);
        for (const [pts, r] of br) { K.tube(S, pts, r, r * 0.6, (t, s2) => lacqM(t * 4, s2, sd + 1, 2.2)); } S.unlock();
        K.rev(S, 0, 0.02, pf, 0, 1.32, { mat: (u, h, ao) => { if (h < 0.06 || h > 1.25) { goldM(u * 4, h * 5, sd + 2, 0.4, ao); return; } ivoryM(u * 1.4, h * 1.4, sd + 3, 1.02, 1.25, 2.4); }, top: true, capMat: () => voidM(0.8) }); S.unlock();
        for (const [pts, , dep] of br) { if (dep < 1) continue; const n = dep === 3 ? 7 : 4; for (let i = 0; i < n; i++) { const q = pts[1 + Math.floor(R() * (pts.length - 1))], x = q[0] + (R() - 0.5) * 0.3, y = q[1] + (R() - 0.5) * 0.3, r = 0.05 + R() * 0.055, tn = 0.85 + R() * 0.3; K.ball(S, x, y, r, r * 0.9, (dx, dy) => { const M = MM(), k = tn * (0.92 + 0.3 * Math.max(0, -dy)), pc = MPc() ? MPc().petal : [0.93, 0.52, 0.52]; M.r = pc[0] * k; M.g = pc[1] * k; M.b = pc[2] * k; M.rg = 0.7; if (ML === 'stm') { glowAdd(M, E_GOLD, 0.25); M.mt = 0.6; } if (dx * dx + dy * dy < 0.07) { M.r = 0.98; M.g = 0.84; M.b = 0.62; } }); } } S.unlock();
        inkB(K, S, INK[L], 0.36); } },
    /* a mint lantern hung from a gold crook on an ivory foot */
    cathlamp: { box: () => [-0.95, -3.6, 0.95, 0.42], el: 'light', hp: 3, nv: 2,
      paint(K, S, v, L) { const sd = 251 + v * 7, d = v ? -1 : 1, lx = d * 0.5, ly = -2.3; contact(K, S, 0.5, 0.2, 0.5); foot(K, S, 0, 0.25, sd);
        const A = [[0, -0.24], [0, -2.7]]; for (let i = 1; i <= 10; i++) { const t = i / 10 * Math.PI; A.push([d * 0.25 * (1 - Math.cos(t)), -2.7 - 0.36 * Math.sin(t)]); } A.push([lx, ly - 0.36]);
        K.tube(S, A, 0.04, 0.026, (t, s2, ao) => goldM(t * 14, s2, sd + 1, Math.abs(s2) < 0.3 ? 0.45 : 0.1, ao)); S.unlock();
        K.rev(S, lx, -ly + 0.36 + 0.02 - 0.36 * 2 - 0.0, h => 0.02, 0, 0.001, { mat: () => {} }); S.unlock();
        // (the lantern: a gold cap, six panes of mint glass between gold bars, a gold foot with a drop)
        const by = -(ly + 0.42), lr = h => h < 0.06 ? 0.12 : h < 0.62 ? 0.2 - 0.05 * Math.abs((h - 0.34) / 0.28) : h < 0.72 ? 0.22 * (1 - (h - 0.62) / 0.14) : 0.03;
        K.rev(S, lx, by, lr, 0, 0.78, { mat: (u, h, ao, ins, phi) => { if (h < 0.07 || h > 0.6) { goldM(u * 6, h * 6, sd + 2, h > 0.6 ? 0.5 : 0.2, ao); return; } if (Math.abs(md(phi / (Math.PI / 3) + 0.5, 1) - 0.5) < 0.09) { goldM(u * 6, h * 6, sd + 3, 0.3, ao); return; } mintM(u * 4, h * 4, sd + 4, 0.75 + 0.3 * Math.sin((h - 0.07) / 0.53 * Math.PI)); } }); S.unlock();
        K.ball(S, lx, ly + 0.46, 0.035, 0.05, (dx, dy, ao) => goldM(dx * 3, dy * 3, sd + 5, 0.5, ao)); S.unlock();
        inkB(K, S, INK[L], 0.4); softIn(S, lx, ly + 0.08, 0.6, E_MINT, 0.3); } },
    /* (v485 YE) THE ELEMENTS' OWN PIECES
       cathsun: the Radiant Nave's sun disc: a monstrance on a marble plinth: gold rays round a rose window of rose glass */
    cathsun: { box: () => [-1.3, -4.1, 1.3, 0.42], el: 'light', hp: 4, nv: 2,
      paint(K, S, v, L) { const sd = 281 + v * 7, cy = v ? -3.05 : -2.75, R = v ? 0.5 : 0.62; contact(K, S, 0.75, 0.25, 0.5);
        K.rev(S, 0, 0.03, h => h < 0.1 ? 0.5 : h < 0.7 ? 0.36 + 0.04 * Math.cos(h * 10) : 0.46, 0, 0.82, { mat: (u, h, ao) => { if (h > 0.7 || (h > 0.08 && h < 0.13)) { goldM(u * 4, h * 5, sd, 0.3, ao); return; } ivoryM(u * 1.6, h * 1.6, sd + 1, 1.0, 0.8, 2.6); }, top: true, capMat: cx => ivoryM(cx * 3, 0, sd + 2, 1.05, 0) }); S.unlock();
        stem(K, S, 0, 0.82, -cy - R + 0.05, sd + 3, v ? [1.3, 2.1] : [1.25, 1.75]);
        for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + 0.13, r1 = R * (i % 2 ? 1.5 : 1.95) + (i % 4 === 0 ? 0.12 : 0), wv = i % 2 ? 0 : 0.06, pts = []; for (let j = 0; j <= 4; j++) { const t = j / 4, r = lerp(R * 0.9, r1, t), aa = a + Math.sin(t * Math.PI * 2) * wv; pts.push([Math.cos(aa) * r, cy + Math.sin(aa) * r]); }
          K.tube(S, pts, i % 2 ? 0.026 : 0.04, 0.008, (t, s2, ao) => goldM(t * 6, s2, sd + 4 + i, Math.abs(s2) < 0.3 ? 0.55 : 0.12, ao)); } S.unlock();
        K.ball(S, 0, cy, R, R, (dx, dy, ao) => { const r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (r > 0.86) { goldM(dx * 4, dy * 4, sd + 5, r > 0.94 ? 0.6 : 0.2, ao); return; } if (r > 0.8) { goldM(dx * 4, dy * 4, sd + 6, 0.1, ao); MM().ao *= 0.7; return; }
          const pet = Math.abs(md(a / TAU * 8, 1) - 0.5), web = (r > 0.18 && r < 0.24) || (r > 0.24 && pet > 0.44); if (web) { goldM(dx * 6, dy * 6, sd + 7, 0.4, ao); return; } mintM(dx * 3, dy * 3, sd + 8, 0.7 + 0.35 * (1 - r)); }); S.unlock();
        if (v) halo(S.c, 0, cy, R * 2.25);
        inkB(K, S, INK[L], 0.36); softIn(S, 0, cy, R * 1.6, E_MINT, 0.32); } },
    /* cathecl: the Eclipsed Crypt's eclipsed window: a round window of black porcelain on a plinth, a dark disc across it, a violet
       corona breaking round its rim (v 1: the disc slid aside: a crescent of violet light) */
    cathecl: { box: () => [-1.3, -3.9, 1.3, 0.42], el: 'dark', hp: 4, nv: 2,
      paint(K, S, v, L) { const sd = 311 + v * 7, cy = -2.35, R = 0.95; contact(K, S, 1.0, 0.3, 0.55);
        K.rbox(S, 0, 0.04, 0.7, 0.36, 0, 0.5, 0.04, (f, u, vv, ao) => { if (vv > 0.42 || vv < 0.06) { goldM(u * 5, vv * 5, sd, 0.3, ao); return; } plumM(u * 2, vv * 2, sd + 1, 1.4); }); S.unlock();
        for (const d of [-1, 1]) { K.rev(S, d * 0.55, 0.02, h => 0.1 - 0.02 * ss(0.5, 2.0, h), 0.5, -cy, { mat: (u, h, ao) => { if (md(h, 0.42) < 0.05) goldM(u * 6, h * 6, sd + 2, 0.3, ao); else ivoryM(u * 3, h * 3, sd + 3, 1.0, 0.8, 3); } }); S.unlock(); }
        K.ball(S, 0, cy, R, R, (dx, dy, ao) => { const r = Math.hypot(dx, dy); if (r > 0.84) { ivoryM(dx * 3, dy * 3, sd + 4, 1.05, 1.2, 3); if (r < 0.88 || r > 0.97) goldM(dx * 5, dy * 5, sd + 5, 0.3, ao); return; }
          const ex = v ? 0.22 : 0.04, ey = v ? -0.08 : -0.02, rd = Math.hypot(dx - ex, dy - ey); if (rd < 0.66) { voidM(0.95 - rd * 0.2); MM().cc = 0.9; MM().rg = 0.1; return; }
          const k = ss(0.84, 0.66, r) * (1 - ss(0.66, 0.84, rd)) * 0.6 + ss(0.84, 0.7, rd) * 0.6; voidM(0.4); glowAdd(MM(), E_MINT, 0.5 + 0.9 * k); }); S.unlock();
        K.ball(S, 0, cy - R - 0.12, 0.09, 0.09, (dx, dy, ao) => goldM(dx * 3, dy * 3, sd + 6, 0.5, ao)); S.unlock(); starP(S.c, 0, cy - R - 0.3, 0.13, MPc() ? MPc().star : '#C9AC6C', MPc() ? MPc().starHi : null);
        inkB(K, S, INK[L], 0.4); softIn(S, v ? 0.2 : 0, cy, R * 0.9, E_MINT, 0.22); } },
    /* cathrod: the Storm Belfry's lightning rod: a slate base banded in copper, a copper coil round a brass rod, a three-pronged gold
       crown with a glass ball (v 1: the stump of a broken spire, the rod rising from its jagged top) */
    cathrod: { box: () => [-1.05, -5.2, 1.05, 0.42], el: 'thunder', hp: 4, nv: 2,
      paint(K, S, v, L) { const sd = 341 + v * 7, top = v ? 4.6 : 4.85, base = v ? 1.9 : 0.62; contact(K, S, v ? 0.9 : 0.62, 0.26, 0.55);
        if (v) { K.rev(S, 0, 0.03, h => 0.62 - 0.12 * h / 1.9, 0, 1.9, { mat: (u, h, ao, ins, phi) => { const jag = 1.72 + 0.16 * Math.sin((phi || 0) * 5 + 1) + 0.08 * Math.sin((phi || 0) * 11); if (h > jag) { const M = MM(); voidM(0.7); M.r *= 0.6; return; } if (Math.abs(h - 0.5) < 0.05 || Math.abs(h - 1.1) < 0.04) { copperM(u * 5, h * 5, sd, 0.2, ao); return; } ivoryM(u * 1.6, h * 1.6, sd + 1, 1.0, 1.1, 2.4); const q = md(u * 3 + Math.floor(h * 3) * 0.5, 1); if (q < 0.04 || md(h * 3, 1) < 0.05) MM().ao *= 0.75; }, top: true, capMat: cx => { ivoryM(cx * 3, 0, sd + 2, 0.9, 1.4, 2); MM().ao *= 0.8; } }); S.unlock(); }
        else { K.rbox(S, 0, 0.04, 0.5, 0.36, 0, base, 0.05, (f, u, vv, ao) => { if (Math.abs(vv - 0.08) < 0.04 || vv > base - 0.07) { copperM(u * 5, vv * 5, sd, 0.3, ao); return; } ivoryM(u * 2, vv * 2, sd + 1, 1.0, 1.0, 2.4); }); S.unlock(); }
        K.rev(S, 0, 0.02, h => 0.045 + 0.02 * ss(top - 0.3, top - 0.1, h) * 0, base, top, { mat: (u, h, ao) => goldM(u * 5, h * 2, sd + 3, Math.abs(u) < 0.015 ? 0.6 : 0.15, ao) }); S.unlock();
        // (the coil: copper turns round the rod, the far half first)
        const c0 = base + 0.25, c1 = base + 1.35, n = 9; for (const back of [true, false]) for (let i = 0; i < n; i++) { const h = lerp(c0, c1, i / (n - 1)), rr = 0.2 - 0.05 * Math.abs(i / (n - 1) - 0.5), pts = []; for (let j = 0; j <= 10; j++) { const a = (back ? Math.PI : 0) + j / 10 * Math.PI; pts.push([Math.cos(a) * rr, -h + Math.sin(a) * rr * 0.32 + (j / 10) * 0.05]); } K.tube(S, pts, 0.028, 0.028, (t, s2, ao) => copperM(t * 9, s2, sd + 4 + i, back ? 0 : 0.3, back ? 0.5 : ao)); }
        S.unlock();
        for (const [hh2, r] of [[c1 + 0.35, 0.08], [top - 0.55, 0.07]]) { K.rev(S, 0, 0.02, () => r, hh2, hh2 + 0.07, { mat: (u, h, ao) => goldM(u * 5, h * 5, sd + 5, 0.4, ao) }); S.unlock(); }
        for (const d of [-1, 0, 1]) { const pts = [[0, -top + 0.12], [d * 0.16, -top - 0.04], [d * 0.2, -top - 0.3 + Math.abs(d) * 0.08]]; K.tube(S, pts, 0.03, 0.01, (t, s2, ao) => goldM(t * 6, s2, sd + 6, 0.5, ao)); } S.unlock();
        K.ball(S, 0, -top - 0.02, 0.09, 0.09, (dx, dy) => mintM(dx * 3, dy * 3, sd + 7, 1.1)); S.unlock();
        inkB(K, S, INK[L], 0.4); softIn(S, 0, -top - 0.05, 0.42, E_MINT, 0.34); } },
  };
  /* ---- small painted floor features (scattered in the floors) ---- */
  const FEAT = {
    fshard: { box: () => [-0.38, -0.24, 0.38, 0.14], nv: 3, paint(K, S, v, L) { const X = XK(), R = R1(801 + v * 7); for (let i = 0; i < 4; i++) { const x = (R() - 0.5) * 0.5, y = -0.02 - R() * 0.1, w = 0.05 + R() * 0.07, a = R() * 3; contact(K, S, w * 1.3, w * 0.5, 0.25, x, y + w * 0.4);
        X.plate(K, S, [[x - w, y + Math.sin(a) * w * 0.3], [x - w * 0.1, y - w * 0.7], [x + w, y - w * 0.2], [x + w * 0.3, y + w * 0.45]], [0.1, 0.5, 1], 0.012, (px, py, ao, e) => { if (e > 0.72) goldM(px * 9, py * 9, 803 + i, 0.6, ao); else ivoryM(px * 4 + i, py * 4, 805 + i, 1.05, 0); }); } S.unlock(); K.ink(S, INK[L], 0.25); } },
    fpetal: { box: () => [-0.4, -0.2, 0.4, 0.16], nv: 3, flat: 1, paint(K, S, v, L) { const c = S.c, R = R1(841 + v * 5); for (let i = 0; i < 7; i++) { const x = (R() - 0.5) * 0.62, y = -0.02 + (R() - 0.5) * 0.24, r = 0.028 + R() * 0.024; c.save(); c.translate(x, y); c.rotate(R() * 3); c.scale(1, 0.5); c.fillStyle = `rgba(${225 + R() * 25 | 0},${128 + R() * 40 | 0},${126 + R() * 36 | 0},${0.7 + R() * 0.25})`; c.beginPath(); c.ellipse(0, 0, r * 1.5, r, 0, 0, TAU); c.fill(); c.restore(); } } },
    fstar: { box: () => [-0.3, -0.3, 0.3, 0.3], nv: 2, flat: 1, paint(K, S, v, L) { const c = S.c; c.save(); c.scale(1, 0.62); starP(c, 0, 0, v ? 0.17 : 0.24, 'rgba(190,160,98,.85)', 'rgba(255,240,200,.7)'); c.restore(); } } };
  for (const k in FEAT) DEF[k] = Object.assign({ el: 'earth', hp: 1 }, FEAT[k]);
  /* (v485 YE) THE ENGINE'S TRAPS IN THE DUNGEONS, in the element's materials (drawn by trap() below from 20b's drawTrap; the saws and
     their rails are TRAP_ART's pictures graded per element, install()):
     cathpost  a laser fence's post: a small pillar of the land's stone banded in its metal, a glass lamp on top (the ray between two)
     cathmine  a mine: a low disc of the land's stone with a metal rim, four studs, a glass gem (its tell: the gem's glow, quicker armed) */
  DEF.cathpost = { box: () => [-0.42, -0.9, 0.42, 0.3], el: 'earth', hp: 1, nv: 1,
    paint(K, S, v, L) { const sd = 371; contact(K, S, 0.3, 0.12, 0.5);
      K.rev(S, 0, 0.02, h => h < 0.06 ? 0.15 : h < 0.3 ? 0.1 - 0.02 * h : 0.12, 0, 0.32, { mat: (u, h, ao) => { if (h < 0.06 || h > 0.27 || Math.abs(h - 0.15) < 0.02) { (ML === 'stm' && h < 0.27 ? copperM : goldM)(u * 5, h * 5, sd, 0.3, ao); return; } ivoryM(u * 3, h * 3, sd + 1, 1.0, 0.9, 3); }, top: true, capMat: cx => goldM(cx * 4, 0, sd + 2, 0.3, 0.8) }); S.unlock();
      K.ball(S, 0, -0.42, 0.085, 0.09, (dx, dy) => mintM(dx * 3, dy * 3, sd + 3, 0.9)); S.unlock(); K.ball(S, 0, -0.53, 0.035, 0.03, (dx, dy, ao) => goldM(dx * 3, dy * 3, sd + 4, 0.5, ao)); S.unlock();
      inkB(K, S, INK[L], 0.4); softIn(S, 0, -0.42, 0.2, E_MINT, 0.35); } },
  DEF.cathmine = { box: () => [-0.45, -0.42, 0.45, 0.25], el: 'earth', hp: 1, nv: 1,
    paint(K, S, v, L) { const sd = 381; contact(K, S, 0.36, 0.13, 0.5);
      K.rev(S, 0, 0.02, h => 0.3 - 0.06 * ss(0.05, 0.12, h), 0, 0.12, { mat: (u, h, ao) => { if (h < 0.035) { (ML === 'stm' ? copperM : goldM)(u * 5, h * 5, sd, 0.3, ao); return; } plumM(u * 2, h * 2, sd + 1, 1.3); }, top: true, capMat: (cx, h, ao, a, b, c2, ey) => { const r = Math.hypot(cx, (ey || 0) * 0.3); if (Math.abs(r - 0.17) < 0.02) goldM(cx * 5, 0, sd + 2, 0.4, 0.9); else ivoryM(cx * 3, (ey || 0), sd + 3, 1.0, 0.8, 3); } }); S.unlock();
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.6; K.ball(S, Math.cos(a) * 0.21, -0.12 + Math.sin(a) * 0.075, 0.028, 0.024, (dx, dy, ao) => goldM(dx * 3, dy * 3, sd + 4 + i, 0.5, ao)); } S.unlock();
      K.ball(S, 0, -0.17, 0.06, 0.055, (dx, dy) => mintM(dx * 3, dy * 3, sd + 9, 0.9)); S.unlock();
      inkB(K, S, INK[L], 0.4); } };
  const TELLC = { lit: ['#FFB3E0', '#FFE6F4'], drk: ['#B9A4FF', '#E4DAFF'], stm: ['#FFD447', '#FFF6C8'] };
  function trap(c, t, sx, sy, T, gt) { const Lv = LIVE; if (off() || !Lv || !ELEM[Lv.L] || (t.kind !== 'mine' && t.kind !== 'fence') || !BP()) return false; const L = Lv.L, LC = LCOL[L], X = sx(t.x), Y = sy(t.y), gp = gpuOK(), still = stillFx();
    if (t.kind === 'mine') { if (t.st === 'done') return true; if (!piece(c, 'cathmine', 0, X, Y + T * 0.06, T, { L })) return false; const armed = t.st === 'armed', k = still ? (armed ? 1 : 0.5) : armed ? 0.6 + 0.4 * Math.sin(gt * 14) : 0.45 + 0.2 * Math.sin(gt * 2.2);
      if (gp) { qo('glow', X, Y - T * 0.11, T * (armed ? 0.75 : 0.35), LC.glow, (armed ? 0.36 : 0.16) * k); qo('star', X, Y - T * 0.11, T * (armed ? 0.22 : 0.12), 0.6 * k, LC.hi); }
      else if (armed) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(X, Y - T * 0.11, 0, X, Y - T * 0.11, T * 0.5); g.addColorStop(0, LC.glow); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.5 * k; c.fillStyle = g; c.fillRect(X - T * 0.5, Y - T * 0.6, T, T); c.restore(); } return true; }
    const X1 = sx(t.x1), Y1 = sy(t.y1), h = T * 0.42;
    if (t.on) { const on = t.on === 1, w = T * 0.12 * (still ? 1 : 0.9 + 0.2 * Math.sin(gt * 40));
      if (gp) { if (on) { qo('beam', X, Y - h, X1, Y1 - h, w * 3, LC.glow, 0.45); qo('beam', X, Y - h, X1, Y1 - h, w, LC.hi, 0.9); } else qo('beam', X, Y - h, X1, Y1 - h, T * 0.035, LC.glow, 0.35 + (still ? 0 : 0.15 * Math.sin(gt * 9))); }
      else { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = LC.glow; c.globalAlpha = on ? 0.8 : 0.35; c.lineWidth = on ? w * 1.6 : T * 0.04; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y - h); c.lineTo(X1, Y1 - h); c.stroke(); c.restore(); } }
    for (const [px, py] of [[X, Y], [X1, Y1]]) { if (!piece(c, 'cathpost', 0, px, py + T * 0.04, T, { L })) return false; if (gp && t.on === 1) qo('glow', px, py - h, T * 0.5, LC.glow, 0.3); }
    return true; }
  const FEATS = { coffincity: [['fstar', 0.035], ['fshard', 0.03]], orrery: [['fshard', 0.045], ['fstar', 0.02]], funeral: [['fpetal', 0.07], ['fstar', 0.03], ['fshard', 0.015]],
    cathlight: [['fpetal', 0.06], ['fshard', 0.02]], cathdark: [['fshard', 0.03]], cathstorm: [['fshard', 0.04]] };   // (v485 YE: rose petals in the nave; shards of black porcelain / slate elsewhere)
  function features(c, X, Y, T, x, y, bio, L) { const r = hh(x, y, 851); let acc = 0; for (const [k, p] of FEATS[bio] || []) { acc += p; if (r >= acc) continue; const D = DEF[k], nv = D.nv || 2, v = Math.floor(hh(x, y, 853) * nv);
      const b = D.box(v), fx = 0.12 - b[0] + (0.76 + b[0] - b[2]) * hh(x, y, 855), fy = 0.12 - b[1] + (0.76 + b[1] - b[3]) * hh(x, y, 857), P = Math.max(8, Math.min(CAP, Math.round(T * kOf(c)))), s = sprite(k, v, BASE && P <= BASE * 1.1 && P >= BASE * 0.5 ? BASE : P, true, L); if (!s) return;
      const q = T / s.P; c.save(); c.translate(X + fx * T, Y + fy * T); if (hh(x, y, 859) < 0.5) c.scale(-1, 1); c.drawImage(s.cv, -s.ax * q, -s.ay * q, s.cv.width * q, s.cv.height * q); c.restore(); STATS.feats++; return; } }
  const KINDS = ['cathcandle', 'cathbanner', 'cathurn', 'cathmodel', 'cathrib', 'catharch', 'catharmil', 'cathblossom', 'cathlamp', 'cathsun', 'cathecl', 'cathrod'];
  // (which of them stand in each land: set on the biome at install, 20zzk's lists replaced: the pictures are mine)
  const PROPS_OF = { coffincity: ['cathcandle', 'cathbanner', 'cathurn', 'cathmodel', 'cathcandle', 'catharch'], orrery: ['catharmil', 'cathlamp', 'cathbanner', 'cathrib', 'cathlamp', 'cathurn'], funeral: ['cathblossom', 'cathcandle', 'cathbanner', 'cathurn', 'cathcandle', 'cathrib'],
    // (v485 YE: the dungeons. PROPS_OF: what the engine scatters INSIDE a generated room (low, compact pieces that hide little);
    //  RIM_OF: the tall pieces my dress stands only on a room's rim over the abyss (nothing behind them to hide))
    cathlight: ['cathurn', 'cathcandle', 'cathblossom', 'catharmil', 'cathcandle', 'cathlamp'], cathdark: ['cathcandle', 'cathurn', 'cathlamp', 'cathcandle', 'cathurn', 'catharmil'], cathstorm: ['cathlamp', 'cathurn', 'catharmil', 'cathlamp', 'cathcandle', 'cathurn'] };
  const RIM_OF = { cathlight: ['cathsun', 'cathbanner', 'cathcandle', 'cathsun', 'catharch', 'cathbanner', 'cathblossom'], cathdark: ['cathecl', 'catharch', 'cathbanner', 'cathecl', 'cathrib', 'cathcandle', 'catharch'], cathstorm: ['cathrod', 'cathbanner', 'cathrod', 'cathrib', 'cathlamp', 'cathrod', 'cathbanner'] };
  const NV = k => DEF[k].nv || 2;
  const vOf = (k, v) => ({ pv: md(v | 0, NV(k)), flip: false });

  /* ======================= the cache and the drawing ======================= */
  const CACHE = new Map(); let BASE = 0, budT = 0, budMs = 0; const CAP = 80, TCAP = 96;
  function paint(name, v, P, L) { const B = BP(); if (!B) return null; const K = B.kit, D = DEF[name]; if (!D) return null; const b = D.box(v), t0 = now(); let S = null;
    try { KK = K; S = K.surface(b[0], b[1], b[2], b[3], P); lit(K, L, () => { D.paint(K, S, v, L); S.unlock(); }); if (!D.flat) punch(S, name.charAt(0) === 'f' ? 0.08 : 0.12); } catch (e) { if (typeof console !== 'undefined') console.warn('CATH_PROPS', name, e); if (S) S.cv.width = S.cv.height = 1; return null; }
    const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1;
    const ms = now() - t0; STATS.painted++; STATS.paintMs += ms; budMs += ms; return { cv, ax: S.ax, ay: S.ay, P }; }
  function sprite(name, v, P, force, L) { if (!DEF[name] || !BP()) return null; L = L || 'cof'; P = Math.max(8, Math.min(CAP, Math.round(P || BASE || 48))); const key = name + '|' + v + '|' + L + '|' + P; let s = CACHE.get(key); if (s) return s;
    const t = now(); if (t - budT > 30) { budT = t; budMs = 0; } if (!force && budMs > 12) return null;
    s = paint(name, v, P, L); if (s) { if (CACHE.size > 200) release(true); CACHE.set(key, s); } return s; }
  const qP = P => Math.max(8, Math.round(Math.exp(Math.round(Math.log(P) * 10) / 10)));
  function pic(c, name, v, T, L, sc) { let P = Math.min(CAP, qP(T * (sc || 1) * kOf(c) * DRAWK.world)); if (BASE && P <= BASE * 1.1 && P >= BASE * 0.5) P = BASE;
    let s = sprite(name, v, P, false, L); if (!s) { const pre = name + '|' + v + '|' + L + '|'; for (const [k, s2] of CACHE) if (k.startsWith(pre)) { s = s2; break; } } if (!s) STATS.misses++; return s; }
  const put = (c, s, Xs, Ys, T, sx, sy, rot) => { const f = T / s.P; c.save(); c.translate(Xs, Ys); if (rot) c.rotate(rot); if ((sx || 1) !== 1 || (sy || 1) !== 1) c.scale(sx || 1, sy || 1); c.drawImage(s.cv, -s.ax * f, -s.ay * f, s.cv.width * f, s.cv.height * f); c.restore(); STATS.draws++; };
  // a piece of a trial or a prop at a screen spot (its feet), T the tile in px: false when it could not be drawn (the caller draws its plain 2D)
  function piece(c, name, v, Xs, Ys, T, o) { if (off() || !DEF[name]) return false; o = o || {}; const L = o.L || (LIVE && LIVE.L) || 'cof', s = pic(c, name, v, T * (o.s || 1), L) || sprite(name, v, BASE || qP(T * (o.s || 1) * kOf(c)), true, L); if (!s) return false;
    c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha; put(c, s, Xs, Ys, T * (o.s || 1), (o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1, o.rot); c.restore(); STATS.pieces++; return true; }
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
  const wd = (a, n) => { const q = md(a, n); return q > n / 2 ? q - n : q; };   // (a wrapped distance along one axis)
  /* ---- the floors (x, y in tiles inside the FN-square; mode 0 the height, 1 the material) ---- */
  // the City Inside the Coffin: polished black slabs three tiles square with hairline seams; inlaid in gold, circles about the slab
  // crossings and a four-point star at each; far under the polish, a few faint stars (the GPU's deep field shines over these)
  function cofFloor(x, y, mode) { const px = md(x, 3), py = md(y, 3), sm = Math.min(px, 3 - px, py, 3 - py), seam = ss(0.022, 0.0, sm);
    const ax = wd(x - 3, 6), ay = wd(y - 3, 6), bx = wd(x, 6), by = wd(y, 6), dA = Math.hypot(ax, ay), dB = Math.hypot(bx, by);
    let arc = 0; for (const rr of [2.5, 2.6]) arc = Math.max(arc, clamp(1 - Math.abs(dA - rr) / 0.013, 0, 1)); arc = Math.max(arc, clamp(1 - Math.abs(dB - 0.62) / 0.015, 0, 1));
    const sA = star4(ax, ay, 0.5), sB = star4(bx, by, 0.24), star = sA < 1 || sB < 1, tick = dA > 2.5 && dA < 2.6 && md(Math.atan2(ay, ax) / TAU * 60, 1) < 0.12;
    const h = -0.02 * seam + (arc > 0.3 || star ? 0.006 : 0) + 0.002 * wn(x, y, 6, 213);
    if (!mode) return h; const M = GK.M;
    if (star || arc > 0.3 || tick) { goldM(x * 7, y * 7, 215, star ? 0.5 : 0.2, 0.92); if (!star) { M.fr *= 0.8; M.fg *= 0.8; M.fb *= 0.8; } if (star && Math.min(sA, sB) < 0.3) { M.fr = 0.95; M.fg = 0.9; M.fb = 0.72; } return h; }
    lacqM(x * 0.5, y * 0.5, 217, 0.6); M.cc = 0.1; M.rg = 0.2; const cl = wn(x, y, 0.5, 219) * 0.6 + wn(x, y, 1.5, 221) * 0.4; M.r += 0.014 * cl; M.g += 0.008 * cl; M.b += 0.026 * cl;
    if (seam > 0.1) { M.r *= 0.4; M.g *= 0.4; M.b *= 0.4; M.ao *= 0.6; M.cc = 0.2; }
    { const g = 5, cx2 = Math.floor(x * g), cy2 = Math.floor(y * g), q = hh(md(cx2, FN * g), md(cy2, FN * g), 223); if (q > 0.955) { const fx = x * g - cx2 - 0.5 - (hh(cx2, cy2, 225) - 0.5) * 0.6, fy = y * g - cy2 - 0.5 - (hh(cx2, cy2, 227) - 0.5) * 0.6, s = Math.exp(-(fx * fx + fy * fy) / 0.012) * (q - 0.955) * 22; M.er += 0.1 * s; M.eg += 0.13 * s; M.eb += 0.14 * s; } }
    return h; }
  // the Orrery: bone porcelain plates two tiles square, their cracks filled with gold; a gold orbit ring through them, a fine gold seam
  function orrFloor(x, y, mode) { const px = md(x, 2), py = md(y, 2), sm = Math.min(px, 2 - px, py, 2 - py), seam = ss(0.035, 0.0, sm), bev = ss(0.1, 0.03, sm) * (1 - seam);
    const ax = wd(x - 3, 6), ay = wd(y - 3, 6), dA = Math.hypot(ax, ay), bx = wd(x, 6), by = wd(y, 6), dB = Math.hypot(bx, by);
    let arc = 0; for (const rr of [1.5, 1.62]) arc = Math.max(arc, clamp(1 - Math.abs(dA - rr) / 0.02, 0, 1)); arc = Math.max(arc, clamp(1 - Math.abs(dB - 2.2) / 0.026, 0, 1));
    const pearl = Math.hypot(wd(x - 3 - 1.56, 6), ay) < 0.13 || Math.hypot(bx, wd(y - 2.2, 6)) < 0.1, sB = star4(bx, by, 0.4) < 1;
    const c = crack(x, y, 311, 1) * (wn(x, y, 0.5, 327) > 0.42 ? 1 : 0), h = -0.03 * seam - 0.01 * bev - (c > 0.4 ? 0.004 : 0) + (arc > 0.3 || pearl ? 0.005 : 0) + 0.003 * wn(x, y, 7, 313);
    if (!mode) return h; const M = GK.M;
    if (pearl) { lacqM(x, y, 315, 1.4); glowAdd(M, E_MINT, 0.05); return h; }
    if (arc > 0.3 || sB) { goldM(x * 7, y * 7, 317, 0.4, 0.92); return h; }
    const id = hh(md(Math.floor(x / 2), 3), md(Math.floor(y / 2), 3), 319); ivoryM(x, y, 321, 0.9 + 0.08 * id, 0); M.rg = 0.36; M.cc = 0.34;
    if (c > 0.42) { goldM(x * 6, y * 6, 323, 0.7, 1); M.er += 0.025; M.eg += 0.018; return h; } if (c > 0.12) M.ao *= 0.86;
    if (seam > 0.1) { goldM(x * 5, y * 5, 325, 0.1, 0.5); M.ao *= 0.7; } else if (bev > 0.3) M.ao *= 0.93;
    return h; }
  // the Funeral: plum marble in slabs three tiles square, violet veins; great gold arcs sweeping across the court, small gold stars
  function funFloor(x, y, mode) { const px = md(x, 3), py = md(y, 3), sm = Math.min(px, 3 - px, py, 3 - py), seam = ss(0.025, 0.0, sm);
    const d1 = Math.hypot(wd(x - 1, 6), wd(y - 5, 6)), d3 = Math.hypot(wd(x - 3, 6), wd(y - 3, 6));
    let arc = 0; for (const [d, rr, w] of [[d1, 2.8, 0.016], [d3, 0.62, 0.013]]) arc = Math.max(arc, clamp(1 - Math.abs(d - rr) / w, 0, 1));
    const sC = star4(wd(x - 3, 6), wd(y - 3, 6), 0.4) < 1 || star4(wd(x, 6), wd(y, 6), 0.22) < 1;
    const h = -0.02 * seam + (arc > 0.3 || sC ? 0.006 : 0) + 0.003 * wn(x, y, 6, 413);
    if (!mode) return h; const M = GK.M;
    if (arc > 0.3 || sC) { goldM(x * 7, y * 7, 415, sC ? 0.5 : 0.2, 0.92); if (!sC) { M.fr *= 0.72; M.fg *= 0.72; M.fb *= 0.72; } return h; }
    plumM(x * 0.5, y * 0.5, 417, 0.6); M.cc = 0.14; M.rg = 0.2; if (seam > 0.1) { M.r *= 0.45; M.g *= 0.45; M.b *= 0.45; M.ao *= 0.6; }
    { const g = 4, cx2 = Math.floor(x * g), cy2 = Math.floor(y * g), q = hh(md(cx2, FN * g), md(cy2, FN * g), 423); if (q > 0.965) { const fx = x * g - cx2 - 0.5, fy = y * g - cy2 - 0.5, s = Math.exp(-(fx * fx + fy * fy) / 0.012) * (q - 0.965) * 28; M.er += 0.13 * s; M.eg += 0.1 * s; M.eb += 0.06 * s; } }
    return h; }
  /* (v485 YE) THE DUNGEONS' FLOORS (6 x 6 tiles, wrapping; their GPU light (XE-FX 1000 / YE-FX 1005) follows the same geometry):
     lit  the Radiant Nave: white marble slabs three tiles square, rose-veined, gold-filled seams; a gold sun inlaid every six tiles
          (a rose-glass medallion, twelve rays, a double ring), a small gold star at the slab corners between
     drk  the Eclipsed Crypt: black obsidian slabs, a violet sheen, hair seams; an eclipse inlaid in violet silver every six tiles (a
          ring, a crescent), a thin dashed orbit; the stars deep under the polish are the GPU's
     stm  the Storm Belfry: wet slate slabs, dark puddles; a gold CIRCUIT inlaid: main traces every six tiles both ways crossing on copper
          pads, an L branch in each square with a via at its turn (YE-FX 1005 sends pulses of light along exactly these traces) */
  function litFloor(x, y, mode) { const px = md(x, 3), py = md(y, 3), sm = Math.min(px, 3 - px, py, 3 - py), seam = ss(0.03, 0.0, sm);
    const ax = wd(x - 3, 6), ay = wd(y - 3, 6), dA = Math.hypot(ax, ay), an = Math.atan2(ay, ax), sB = star4(wd(x, 6), wd(y, 6), 0.34) < 1;
    let ring = 0; for (const rr of [2.3, 2.42]) ring = Math.max(ring, clamp(1 - Math.abs(dA - rr) / 0.018, 0, 1));
    const rk = Math.round(an / TAU * 12), rad = Math.abs(an - rk * TAU / 12) * dA, ray = dA > 0.5 && dA < (md(rk, 2) ? 0.98 : 1.3) && rad < 0.07 * (1.25 - dA * 0.35) ? 1 : 0, med = dA < 0.44, glass = dA < 0.24;
    const h = -0.016 * seam + (ring > 0.3 || ray || med || sB ? 0.006 : 0) + 0.002 * wn(x, y, 6, 711); if (!mode) return h; const M = GK.M;
    if (glass) { mintM(x * 3, y * 3, 713, 0.85); return h; }
    if (med || ray || ring > 0.3 || sB) { goldM(x * 7, y * 7, 715, med || sB ? 0.55 : 0.3, 0.92); return h; }
    ivoryM(x * 0.7, y * 0.7, 717, 1.0, 0); const id = hh(md(Math.floor(x / 3), 2), md(Math.floor(y / 3), 2), 719); M.r *= 0.97 + 0.04 * id; M.g *= 0.96 + 0.03 * id; M.b *= 0.95 + 0.04 * id;
    if (seam > 0.1) { goldM(x * 5, y * 5, 721, 0.2, 0.7); M.ao *= 0.85; }
    return h; }
  function drkFloor(x, y, mode) { const px = md(x, 3), py = md(y, 3), sm = Math.min(px, 3 - px, py, 3 - py), seam = ss(0.02, 0.0, sm);
    const ax = wd(x - 3, 6), ay = wd(y - 3, 6), dA = Math.hypot(ax, ay), dC = Math.hypot(ax - 0.26, ay + 0.1), an = Math.atan2(ay, ax);
    const ring = clamp(1 - Math.abs(dA - 0.92) / 0.022, 0, 1), cres = dA < 0.78 && dC > 0.7, orbit = clamp(1 - Math.abs(dA - 2.55) / 0.014, 0, 1) * (md(an / TAU * 36, 1) < 0.55 ? 1 : 0), sB = star4(wd(x, 6), wd(y, 6), 0.2) < 1;
    const h = -0.02 * seam + (ring > 0.3 || cres || orbit > 0.3 || sB ? 0.005 : 0) + 0.002 * wn(x, y, 6, 731); if (!mode) return h; const M = GK.M;
    if (ring > 0.3 || cres || orbit > 0.3 || sB) { goldM(x * 7, y * 7, 733, cres || sB ? 0.5 : 0.25, 0.92); if (orbit > 0.3) { M.fr *= 0.7; M.fg *= 0.7; M.fb *= 0.7; } return h; }
    if (dA < 0.78) { lacqM(x, y, 735, 0.3); M.cc = 1; M.rg = 0.06; glowAdd(M, E_MINT, 0.03 * ss(0.78, 0.6, dA)); return h; }   // (the eclipse's dark disc: deepest black, a violet breath at its rim)
    lacqM(x * 0.5, y * 0.5, 737, 1.25); M.cc = 0.2; M.rg = 0.12; const cl = wn(x, y, 0.5, 739) * 0.6 + wn(x, y, 1.5, 741) * 0.4; M.r += 0.02 + 0.016 * cl; M.g += 0.012 + 0.008 * cl; M.b += 0.04 + 0.04 * cl;
    if (seam > 0.1) { M.r *= 0.4; M.g *= 0.4; M.b *= 0.4; M.ao *= 0.6; }
    return h; }
  function stmFloor(x, y, mode) { const px = md(x, 3), py = md(y, 3), sm = Math.min(px, 3 - px, py, 3 - py), seam = ss(0.03, 0.0, sm), qx = md(x, 6), qy = md(y, 6), W0 = 0.05;
    const dH = Math.abs(qy - 1.5), dV = Math.abs(qx - 1.5), dA = qx > 1.5 && qx < 4.5 ? Math.abs(qy - 4.5) : 9, dB = qy >= 4.5 || qy <= 1.5 ? Math.abs(qx - 4.5) : 9, dT = Math.min(dH, dV, dA, dB);
    const pad = Math.hypot(qx - 1.5, qy - 1.5), via = Math.hypot(qx - 4.5, qy - 4.5);
    const tr = dT < W0, groove = dT < W0 + 0.035, padR = pad < 0.34, viaR = via < 0.15;
    const wet = wn(x, y, 0.6, 751) * 0.65 + wn(x, y, 1.7, 753) * 0.35, puddle = ss(0.58, 0.66, wet);
    const h = -0.025 * seam + (tr || padR || viaR ? 0.006 : groove ? -0.004 : 0) + 0.004 * wn(x, y, 5, 755) * (1 - puddle) - 0.004 * puddle; if (!mode) return h; const M = GK.M;
    if (padR) { if (pad < 0.13) goldM(x * 7, y * 7, 757, 0.6, 0.95); else if (pad > 0.27) goldM(x * 7, y * 7, 759, 0.35, 0.9); else copperM(x * 6, y * 6, 761, 0.25, 0.9); return h; }
    if (viaR) { if (via < 0.07) { voidM(0.8); return h; } goldM(x * 7, y * 7, 763, 0.45, 0.92); return h; }
    if (tr) { goldM(x * 7, y * 7, 765, 0.4, 0.95); return h; }
    const g = fb(x, y, 1.2, 767), k = 0.85 + 0.3 * g; M.r = 0.15 * k; M.g = 0.17 * k; M.b = 0.21 * k; M.rg = 0.56; M.cc = 0.25; M.mt = 0;
    if (Math.abs(nf(x, y, 3, 769) - 0.5) < 0.015) M.ao *= 0.85;   // (the slate's cleavage)
    if (groove) { M.r *= 0.5; M.g *= 0.5; M.b *= 0.5; M.ao *= 0.7; }
    if (puddle > 0) { M.r *= 1 - 0.45 * puddle; M.g *= 1 - 0.42 * puddle; M.b *= 1 - 0.35 * puddle; M.rg = lerp(M.rg, 0.04, puddle); M.cc = lerp(M.cc, 1, puddle); }
    if (seam > 0.1) { M.r *= 0.45; M.g *= 0.45; M.b *= 0.45; M.ao *= 0.6; }
    return h; }
  const ELEM_FLOOR = { lit: litFloor, drk: drkFloor, stm: stmFloor };
  // the walls' faces: a blind gothic arcade: pointed niches a tile and a half apart between ivory shafts, a gold string course over
  // them, black behind (in the Funeral a closed eye sleeps in each niche: a gold lash line)
  function bank(L) { return (x, y, mode) => { const M = GK.M, q = md(x, 1.5) - 0.75, aq = Math.abs(q), course = y < 0.055, top = 0.1, hwid = y > top ? 0.56 * Math.sqrt(clamp((y - top) / 0.2, 0, 1)) : 0, inside = aq < hwid * 0.98 && y > top, frame = !inside && aq < hwid + 0.07 && y > top - 0.03, shaft = aq > 0.66;
    const lash = L === 'fun' && inside ? Math.abs(y - (0.36 + 0.05 * Math.cos(q / 0.42 * Math.PI))) < 0.011 && aq < 0.36 : false, lsh2 = L === 'fun' && inside && y > 0.37 && y < 0.43 && aq < 0.34 && md(q * 16, 1) < 0.22 && y < 0.38 + 0.05 * Math.cos(q / 0.42 * Math.PI) + 0.045;
    const h = (inside ? -0.035 : 0) + (frame ? 0.012 : 0) + (shaft ? 0.016 * Math.cos((aq - 0.75) / 0.09 * 1.57) : 0) + (course ? 0.012 : 0) + 0.003 * wn(x, y, 5, 511); if (!mode) return h;
    if (course) { goldM(x * 5, y * 5, 513, y < 0.02 ? 0.5 : 0.25, 0.9); return h; }
    if (lash || lsh2) { goldM(x * 9, y * 9, 515, 0.5, 0.9); return h; }
    if (inside) { if (L === 'orr') plumM(x * 2, y * 3, 517, 0.9); else lacqM(x * 2, y * 3, 517, L === 'fun' ? 1.6 : 1.0); M.ao *= 0.5 + 0.4 * ss(top, 0.5, y); M.cc *= 0.4; if (L !== 'fun') glowAdd(M, E_MINT, 0.025 * ss(0.3, 0.55, y)); return h; }
    if (frame || shaft) { ivoryM(x * 2, y * 3, 519, frame ? 1.0 : 0.92, frame ? 0 : 0.9, 3); if (frame && aq > hwid + 0.045) goldM(x * 8, y * 8, 521, 0.3, 0.9); return h; }
    if (L === 'cof') lacqM(x * 2, y * 3, 523, 2.2); else if (L === 'orr') ivoryM(x * 2, y * 3, 523, 0.82, 0.8, 2.5); else plumM(x * 2, y * 3, 523, 1.3); M.ao *= 0.8 + 0.2 * ss(0.5, 0.1, y); return h; }; }
  function roof(L) { return (x, y, mode) => { const c = L === 'orr' ? crack(x, y, 531, 1) : 0, h = 0.004 * wn(x, y, 3, 533) - (c > 0.4 ? 0.004 : 0); if (!mode) return h; const M = GK.M;
    if (L === 'orr') { ivoryM(x, y, 535, 0.8, 0); if (c > 0.42) goldM(x * 6, y * 6, 537, 0.5, 1); M.cc *= 0.6; } else if (L === 'cof') { lacqM(x, y, 535, 2.6); M.cc = 0.5; } else { plumM(x, y, 535, 1.2); M.cc = 0.4; }
    return h; }; }
  // the floor's rim over the abyss: its bright lip, a gold band, then a hanging arcade: pointed arches between ivory pendants that
  // taper to points over the dark (open between them: the abyss shows through), the whole fading out below
  function cliff(L) { return (x, y, mode) => { const M = GK.M, lip = y < 0.07, band = y > 0.09 && y < 0.15, q = md(x, 1) - 0.5, aq = Math.abs(q), y0 = 0.17;
    const open = y > y0 + 0.1 && aq < 0.36 * Math.sqrt(clamp((y - y0 - 0.1) / 0.2, 0, 1)), taper = 0.14 * (1 - ss(0.5, 1.02, y)) + 0.0, pend = aq > 0.5 - taper;
    const h = (lip ? 0.012 : 0) + (band ? 0.01 : 0) + (pend ? 0.012 * Math.cos((0.5 - aq) / Math.max(0.02, taper) * 1.57) : 0) + 0.004 * wn(x, y, 6, 541); if (!mode) return h;
    if (y > 0.45 && !pend) { FA = 0; return h; } if (open && !pend) { FA = 0; return h; }
    if (band) { goldM(x * 5, y * 5, 543, 0.4, 0.9); return h; }
    if (lip) { if (L === 'orr') ivoryM(x * 2, y * 3, 545, 1.05, 0); else if (L === 'cof') lacqM(x * 2, y * 3, 545, 2.4); else plumM(x * 2, y * 3, 545, 1.5); return h; }
    ivoryM(x * 2, y * 2, 547, L === 'orr' ? 0.95 : 0.84, 0.9, 3); if (!pend && y < y0 + 0.14 && Math.abs(y - y0 - 0.06) < 0.012) goldM(x * 8, y * 8, 549, 0.3, 0.9);
    const fall = ss(0.3, 1.05, y); M.r *= 1 - fall * 0.8; M.g *= 1 - fall * 0.82; M.b *= 1 - fall * 0.7; M.ao *= 1 - fall * 0.6; M.cc *= 1 - fall; FA = 1 - ss(0.8, 1.12, y); return h; }; }
  // a bridge: the golden path: black glass between gold rails, a gold tracery of lozenges down its middle
  function bridge(L) { return (x, y, mode) => { const M = GK.M, rail = (y > 0.07 && y < 0.15) || (y > 0.85 && y < 0.93), edge = y < 0.07 || y > 0.93, fx = md(x, 1) - 0.5, loz = Math.abs(Math.abs(fx) / 0.5 + Math.abs(y - 0.5) / 0.26 - 1) < 0.07 && Math.abs(y - 0.5) < 0.27, mid = Math.abs(y - 0.5) < 0.012 || Math.abs(Math.abs(y - 0.5) - 0.3) < 0.01;
    const h = rail ? 0.03 : edge ? -0.01 : (loz || mid ? 0.006 : 0) + 0.002 * wn(x, y, 9, 561); if (!mode) return h;
    if (rail) { goldM(x * 4, y * 8, 563, (y < 0.1 || (y > 0.85 && y < 0.88)) ? 0.55 : 0.18, 0.9); return h; }
    if (edge) { lacqM(x * 3, y * 3, 565, 0.6); M.ao *= 0.6; return h; }
    if (loz || mid) { goldM(x * 7, y * 7, 567, 0.4, 0.92); return h; }
    if (L === 'orr') { ivoryM(x, y * 2, 569, 0.95, 0.9, 2); return h; } lacqM(x, y * 2, 569, L === 'fun' ? 1.8 : 1.2); return h; }; }
  function under(L) { return (x, y, mode) => { const M = GK.M; if (y > 0.34) { FA = 0; return 0; } const h = 0.01 * wn(x, y, 6, 571); if (!mode) return h; FA = ss(0.34, 0.16, y); lacqM(x * 2, y * 3, 573, 1.2); M.ao *= 0.8 - 0.4 * ss(0.05, 0.3, y); return h; }; }
  const TDEF = {};
  for (const L of ['cof', 'orr', 'fun', 'lit', 'drk', 'stm']) {
    TDEF['floor:' + L] = { w: FN, h: FN, L, fn: () => (ELEM_FLOOR[L] || (L === 'cof' ? cofFloor : L === 'orr' ? orrFloor : funFloor)), o: { wrap: true, wrapY: true, bump: 2.0 } };
    TDEF['bank:' + L] = { w: WN, h: 0.55, L, fn: () => bank(L), o: { wrap: true, face: true, bump: 2.2 } };
    TDEF['roof:' + L] = { w: WN, h: WN, L, fn: () => roof(L), o: { wrap: true, wrapY: true, bump: 1.4 } };
    TDEF['cliff:' + L] = { w: WN, h: 1.25, L, fn: () => cliff(L), o: { wrap: true, face: true, bump: 2.0 } };
    TDEF['bridge:' + L] = { w: WN, h: 1, L, fn: () => bridge(L), o: { wrap: true, bump: 1.6 } };
    TDEF['bunder:' + L] = { w: WN, h: 0.4, L, fn: () => under(L), o: { wrap: true, face: true } };
    // (the arenas' floor grain: the land's material without its slabs, laid into a fight's floor, 20zzk3b)
    TDEF['grain:' + L] = { w: FN, h: FN, L, fn: () => (x, y, mode) => { const c = L === 'orr' ? crack(x, y, 611, 1) * (wn(x, y, 0.5, 613) > 0.42 ? 1 : 0) : 0; if (!mode) return 0.003 * wn(x, y, 6, 601) + 0.002 * wn(x, y, 14, 603) - (c > 0.4 ? 0.004 : 0); const M = GK.M; if (L === 'orr') { ivoryM(x, y, 605, 0.95, 0); M.rg = 0.36; M.cc = 0.34; if (c > 0.42) { goldM(x * 6, y * 6, 607, 0.7, 1); M.er += 0.02; M.eg += 0.015; } } else if (L === 'cof') { lacqM(x * 0.5, y * 0.5, 605, 0.6); M.cc = 0.1; M.rg = 0.2; const cl = wn(x, y, 0.5, 609); M.r += 0.014 * cl; M.g += 0.008 * cl; M.b += 0.026 * cl; } else { plumM(x * 0.5, y * 0.5, 605, 0.6); M.cc = 0.14; M.rg = 0.2; } return 0; }, o: { wrap: true, wrapY: true, bump: 2 } }; }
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
    const t0 = now(), K = B.kit; let cv = null; try { GK = K; KK = K; DOM = D.w; litT(K, D.L, () => { const F = fieldBegin(K, D.w, D.h, P, D.fn(), D.o); F.heights(0, F.Hh); F.shade(0, F.Hh); cv = F.finish(); }); } catch (e) { if (typeof console !== 'undefined') console.warn('CATH_PROPS tex', name, e); cv = null; } GK = null;
    if (!cv || !texOK(name, cv)) return null; t = { cv, P }; TEX.set(key, t); STATS.tex++; STATS.texMs += now() - t0; return t; }
  const EMPTY = {};
  const texOK = (name, cv) => { if (!/^(floor|roof|grain)/.test(name)) return true; try { const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data; if (d[3] > 0) return true; } catch (e) { return true; } STATS.empty++; EMPTY[name] = (EMPTY[name] || 0) + 1; return EMPTY[name] > 2; };

  /* ======================= the lands: each biome's own floor, walls, wall tops, cliffs, bridges ======================= */
  // world-space washes: soft pools of candle gold and mint laid over the floor, and of the dark (the polish catching far light)
  const WASH = { coffincity: [['156,240,222', 0.03, 0.16], ['230,204,142', 0.035, 0.32], ['4,3,8', 0.2, 0.62]], orrery: [['156,240,222', 0.05, 0.2], ['255,250,236', 0.06, 0.36], ['60,48,90', 0.09, 0.6]], funeral: [['229,138,135', 0.045, 0.18], ['230,204,142', 0.04, 0.32], ['6,3,10', 0.16, 0.6]],
    // (v485 YE: the nave in pools of rose and gold light under its windows; the crypt in violet breaths and deep shadow; the belfry's slate
    //  in cold blue sky-light and gold)
    cathlight: [['255,179,224', 0.07, 0.22], ['255,226,170', 0.07, 0.42], ['150,90,120', 0.06, 0.58]], cathdark: [['156,136,214', 0.05, 0.22], ['2,1,6', 0.14, 0.55]], cathstorm: [['150,180,230', 0.045, 0.2], ['255,212,71', 0.03, 0.3], ['4,6,10', 0.2, 0.6]] };
  // (v485 YE: the soft line of light along each dungeon floor's rim over the abyss: [rgb, strength, width in tiles]: the crypt's floor
  //  must stand out from its dark, so its rim is the strongest)
  const RIMC = { cathlight: ['242,216,142', 0.4, 0.12], cathdark: ['176,156,245', 0.5, 0.16], cathstorm: ['255,212,71', 0.34, 0.12] };
  const EDGE = { coffincity: ['6,4,12', 0.5], orrery: ['40,32,62', 0.34], funeral: ['5,3,9', 0.58], cathlight: ['70,40,66', 0.36], cathdark: ['3,2,8', 0.62], cathstorm: ['5,7,12', 0.55] };
  function washes(c, X, Y, T, x, y, list) { const G = 3.4;
    for (let gy = Math.floor((y - 3) / G); gy <= Math.floor((y + 4) / G); gy++) for (let gx = Math.floor((x - 3) / G); gx <= Math.floor((x + 4) / G); gx++) { const kind = hh(gx, gy, 141); let col = null, a = 0;
      for (const [cc, aa, upto] of list) if (kind < upto) { col = cc; a = aa * (0.7 + 0.6 * hh(gx, gy, 143)); break; } if (!col) continue;
      const cx = (gx + hh(gx, gy, 153)) * G, cy = (gy + hh(gx, gy, 159)) * G, rr = 1 + hh(gx, gy, 161) * 1.9; if (cx + rr < x || cx - rr > x + 1 || cy + rr * 0.8 < y || cy - rr * 0.8 > y + 1) continue;
      const px = X + (cx - x) * T, py = Y + (cy - y) * T; c.save(); c.translate(px, py); c.scale(1, 0.75); const g = c.createRadialGradient(0, 0, 0, 0, 0, rr * T); g.addColorStop(0, `rgba(${col},${a.toFixed(3)})`); g.addColorStop(0.6, `rgba(${col},${(a * 0.5).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rr * T, 0, TAU); c.fill(); c.restore(); } }
  function landFloor(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, h, h2, x, y, lw, gN, gS, gW, gE, isWall) { const t = tex('floor:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    // (v485 YE: the dungeons' rooms are tile-stepped ovals: a floor tile's outer corner on the abyss (two open sides) is rounded, its rim
    //  light following the curve, so the stepped edge reads as a curved coping)
    const rnd = ELEM[L] ? [gN && gW, gN && gE, gS && gE, gS && gW] : null, rr = T * 0.5;
    c.save(); try { c.beginPath(); if (rnd && (rnd[0] || rnd[1] || rnd[2] || rnd[3])) { const r0 = rnd[0] ? rr : 0, r1 = rnd[1] ? rr : 0, r2 = rnd[2] ? rr * 0.6 : 0, r3 = rnd[3] ? rr * 0.6 : 0; c.moveTo(X + r0, Y); c.lineTo(X + T - r1, Y); if (r1) c.arcTo(X + T, Y, X + T, Y + r1, r1); c.lineTo(X + T, Y + T - r2); if (r2) c.arcTo(X + T, Y + T, X + T - r2, Y + T, r2); c.lineTo(X + r3, Y + T); if (r3) c.arcTo(X, Y + T, X, Y + T - r3, r3); c.lineTo(X, Y + r0); if (r0) c.arcTo(X, Y, X + r0, Y, r0); c.closePath(); } else c.rect(X, Y, T, T); c.clip();
    c.drawImage(t.cv, md(x, FN) * P, md(y, FN) * P, P, P, X, Y, T + 0.02, T + 0.02); STATS.land++;
    features(c, X, Y, T, x, y, bio, L);
    washes(c, X, Y, T, x, y, WASH[bio]);
    const ec = EDGE[bio][0], ea = EDGE[bio][1];
    const side = (x0, y0, x1, y1, w, hh2) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(${ec},${ea})`); g.addColorStop(0.5, `rgba(${ec},${ea * 0.26})`); g.addColorStop(1, `rgba(${ec},0)`); c.fillStyle = g; c.fillRect(Math.min(x0, x1), Math.min(y0, y1), w, hh2); };
    if (gN) side(X, Y, X, Y + T * 0.5, T, T * 0.5); if (gS) side(X, Y + T, X, Y + T * 0.55, T, T * 0.45); if (gW) side(X, Y, X + T * 0.45, Y, T * 0.45, T); if (gE) side(X + T, Y, X + T * 0.55, Y, T * 0.45, T);
    // (the floor's rim over the abyss keeps a soft line of gold light: never a hard line)
    const RC = RIMC[bio], bw = T * (RC ? RC[2] : 0.12), a0 = RC ? RC[1] : bio === 'orrery' ? 0.34 : 0.3, rc = RC ? RC[0] : '230,204,142', band = (x0, y0, x1, y1, rx, ry, rw, rh) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(${rc},${a0})`); g.addColorStop(1, `rgba(${rc},0)`); c.fillStyle = g; c.fillRect(rx, ry, rw, rh); };
    if (gN) band(0, Y, 0, Y + bw, X, Y, T, bw); if (gW) band(X, 0, X + bw, 0, X, Y, bw, T); if (gE) band(X + T, 0, X + T - bw, 0, X + T - bw, Y, bw, T); if (gS) band(0, Y + T, 0, Y + T - bw, X, Y + T - bw, T, bw);
    if (rnd) { c.lineWidth = Math.max(1, bw * 0.55); c.strokeStyle = `rgba(${rc},${Math.min(0.9, a0 * 1.6)})`; const arcs = [[X + rr, Y + rr, rr, Math.PI, Math.PI * 1.5], [X + T - rr, Y + rr, rr, Math.PI * 1.5, Math.PI * 2], [X + T - rr * 0.6, Y + T - rr * 0.6, rr * 0.6, 0, Math.PI * 0.5], [X + rr * 0.6, Y + T - rr * 0.6, rr * 0.6, Math.PI * 0.5, Math.PI]];
      for (let i = 0; i < 4; i++) if (rnd[i]) { const [ax, ay, r, a1, a2] = arcs[i]; c.beginPath(); c.arc(ax, ay, r - c.lineWidth * 0.5, a1, a2); c.stroke(); } }
    } finally { c.restore(); } }; }
  function landWall(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, H, h, x) { const t = tex('bank:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, WN) * P, 0, P, t.cv.height, X, Y, T + 0.5, H);
    const g = c.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, `rgba(${EDGE[bio][0]},.3)`); g.addColorStop(0.25, `rgba(${EDGE[bio][0]},0)`); g.addColorStop(1, `rgba(${EDGE[bio][0]},.34)`); c.fillStyle = g; c.fillRect(X, Y, T + 0.5, H); }; }
  function landRoof(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, x, y, isWall) { const t = tex('roof:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, WN) * P, md(y, WN) * P, P, P, X, Y, T + 0.5, T + 0.5);
    if (!isWall(x, y + 1)) { c.fillStyle = 'rgba(230,204,142,.5)'; c.fillRect(X, Y + T * 0.9, T + 0.5, Math.max(1, T * 0.06)); }
    if (!isWall(x - 1, y)) { c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(X, Y, Math.max(1, T * 0.05), T); } if (!isWall(x + 1, y)) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X + T * 0.94, Y, T * 0.06, T); } }; }
  function landCliff(bio) { const L = BIO_L[bio]; return function (c, x, y, X, Y, T, lw, B, isGap) { const t = tex('cliff:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    const sx = md(x, WN) * P, k = P / T;
    if ((L === 'lit' || L === 'drk' || L === 'stm') && typeof STORM_ISLES_GL !== 'undefined' && STORM_ISLES_GL.footing && STORM_ISLES_GL.footing()) { const ch = Math.min(t.cv.height, Math.round(P * 0.17)); c.drawImage(t.cv, sx, 0, P, ch, X, Y - T * 0.02, T, ch / k); return; }   /* v493 WV: on the island lands only the cornice (its lip and gold band): the arcade of teeth under it gave way to the islands' footing (20zzk3e) */
    c.drawImage(t.cv, sx, 0, P, t.cv.height, X, Y - T * 0.02, T, t.cv.height / k); }; }
  const WV_OWN = (L, x, y) => (L === 'lit' || L === 'drk' || L === 'stm') && typeof STORM_ISLES_GL !== 'undefined' && STORM_ISLES_GL.ownsBridge && STORM_ISLES_GL.ownsBridge(x, y);   /* v492 WV: an island bridge's tiles: its span is laid whole by 20zzk3e (finished ends, parapets, underside), not tile by tile here */
  const WV_STRAY = (L, x, y) => (L === 'lit' || L === 'drk' || L === 'stm') && typeof STORM_ISLES_GL !== 'undefined' && STORM_ISLES_GL.strayBridge && STORM_ISLES_GL.strayBridge(x, y);   /* v492 WV: a scrap of old corridor bridge inside an island: the island's floor (no cut-off lattice) */
  function landBridge(bio) { const L = BIO_L[bio]; return function (c, x, y, X, Y, T, isGap, tt, lw) { if (WV_OWN(L, x, y)) return;   /* v492 WV */
    if (WV_STRAY(L, x, y)) { const TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0; return landFloor(bio)(c, X, Y, T, 0.5, 0.5, x, y, lw, isGap(x, y - 1), isGap(x, y + 1), isGap(x - 1, y), isGap(x + 1, y), (xx, yy) => tt(xx, yy) === TS); }   /* v492 WV */ const t = tex('bridge:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    const gNS = isGap(x, y - 1) || isGap(x, y + 1), gWE = isGap(x - 1, y) || isGap(x + 1, y), TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : -1;
    const run = (dx, dy) => { let n = 0; for (const s of [-1, 1]) for (let k = 1; k <= 6 && tt(x + dx * k * s, y + dy * k * s) === TB; k++) n++; return n; };
    const horiz = gNS && !gWE ? true : gWE && !gNS ? false : run(1, 0) >= run(0, 1);
    c.save(); try { c.translate(X, Y); if (!horiz) c.transform(0, 1, 1, 0, 0, 0); c.drawImage(t.cv, md(horiz ? x : y, WN) * P, 0, P, P, 0, 0, T + 0.02, T + 0.02); } finally { c.restore(); } }; }
  function landBridgeEdge(bio) { const L = BIO_L[bio]; return function (c, x, y, X, Y, T, lw, B) { if (WV_OWN(L, x, y)) return;   /* v492 WV */ if (WV_STRAY(L, x, y)) return landCliff(bio)(c, x, y, X, Y, T, lw, B);   /* v492 WV */ const t = tex('bunder:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, WN) * P, 0, P, t.cv.height, X, Y - T * 0.02, T + 0.02, t.cv.height * T / P); }; }

  /* ======================= the props in their lands: installed ======================= */
  // the plain 2D drawing of each prop (no painter kit at all): simple, readable shapes in the rift's palette
  function plain(kind) { return function (c, P, v) { const u = P; c.save(); try { c.lineJoin = 'round'; c.lineWidth = Math.max(1, u * 0.05); c.strokeStyle = 'rgba(23,18,34,.85)';
      const pole = (x, h, col) => { c.fillStyle = col || PAL.GOLD; c.fillRect(x - u * 0.05, -h * u, u * 0.1, h * u); c.strokeRect(x - u * 0.05, -h * u, u * 0.1, h * u); }, blob = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x * u, y * u, rx * u, ry * u, 0, 0, TAU); c.fill(); c.stroke(); };
      c.fillStyle = 'rgba(8,6,14,.35)'; c.beginPath(); c.ellipse(0, 0, u * 0.5, u * 0.16, 0, 0, TAU); c.fill();
      if (kind === 'cathcandle') { for (const [x, y] of CANDLES(v % 4)) { pole(x * u, -y - 0.1, v % 4 === 2 ? PAL.IVORY : PAL.GOLD); blob(x, y, 0.07, 0.12, FLAME); } }
      else if (kind === 'cathbanner') { pole(0, 4); c.fillStyle = CORAL; c.beginPath(); c.moveTo(-u * 0.55, -u * 3.7); c.lineTo(u * 0.55, -u * 3.7); c.lineTo(u * 0.55, -u * 1.5); c.lineTo(0, -u * 1.8); c.lineTo(-u * 0.55, -u * 1.5); c.closePath(); c.fill(); c.stroke(); c.scale(u, u); constelP(c, 0, -2.9, 0.4, PAL.GOLD_HI); }
      else if (kind === 'cathurn') { blob(0, -0.7, 0.45, 0.7, PAL.IVORY); c.strokeStyle = PAL.GOLD; c.beginPath(); c.moveTo(-u * 0.2, -u * 1.2); c.lineTo(u * 0.05, -u * 0.7); c.lineTo(-u * 0.1, -u * 0.3); c.stroke(); }
      else if (kind === 'cathmodel') { c.fillStyle = PAL.PLUM_HI; c.fillRect(-u, -u * 0.8, u * 2, u * 0.8); c.strokeRect(-u, -u * 0.8, u * 2, u * 0.8); c.fillStyle = PAL.IVORY; c.beginPath(); c.moveTo(-u * 0.55, -u * 0.8); c.lineTo(-u * 0.55, -u * 1.3); c.lineTo(0, -u * 1.9); c.lineTo(u * 0.55, -u * 1.3); c.lineTo(u * 0.55, -u * 0.8); c.closePath(); c.fill(); c.stroke(); blob(0, -0.95, 0.08, 0.14, FLAME); }
      else if (kind === 'cathrib') { const R = RIBC(v % 4); c.strokeStyle = PAL.IVORY; c.lineCap = 'round'; c.lineWidth = u * 0.5 * R.k; c.beginPath(); R.pts.forEach((p, i) => (i ? c.lineTo(p[0] * u, p[1] * u) : c.moveTo(p[0] * u, p[1] * u))); c.stroke(); c.strokeStyle = PAL.GOLD; c.lineWidth = u * 0.06; c.stroke(); }
      else if (kind === 'catharch') { c.strokeStyle = PAL.IVORY; c.lineWidth = u * 0.26; for (const [L2, A, R2] of [[[-1.6, 0], [-0.3, -4.5], [1.05, -2.5]], [[0.3, -1.15], [1.05, -2.6], [1.8, 0]], [[-0.35, 0], [0.3, -1.25], [0.95, 0]]]) { c.beginPath(); archLine(L2, A, R2, 8).forEach((p, i) => (i ? c.lineTo(p[0] * u, p[1] * u) : c.moveTo(p[0] * u, p[1] * u))); c.stroke(); } }
      else if (kind === 'catharmil') { c.fillStyle = PAL.IVORY; c.fillRect(-u * 0.5, -u, u, u); c.strokeRect(-u * 0.5, -u, u, u); c.strokeStyle = PAL.GOLD; c.lineWidth = u * 0.07; for (const [rx, ry, r] of [[0.9, 0.3, -0.3], [0.8, 0.8, 0], [0.6, 0.2, 0.8]]) { c.beginPath(); c.ellipse(0, -u * 2.05, rx * u, ry * u, r, 0, TAU); c.stroke(); } c.strokeStyle = 'rgba(23,18,34,.85)'; c.lineWidth = Math.max(1, u * 0.04); blob(0, -2.05, 0.16, 0.16, MINT); }
      else if (kind === 'cathblossom') { blob(0, -0.6, 0.38, 0.6, PAL.IVORY); for (let i = 0; i < 9; i++) blob(Math.cos(i * 2.4) * (0.3 + i * 0.1), -2.0 - Math.sin(i * 1.7) * 0.7, 0.2, 0.18, i % 2 ? CORAL : CORAL_HI); }
      else if (kind === 'cathlamp') { pole(0, 3); blob((v % 2 ? -1 : 1) * 0.5, -2.2, 0.2, 0.34, MINT); }
      // (v485 YE) the elements' pieces, plainly
      else if (kind === 'cathsun') { c.fillStyle = PAL.IVORY_HI; c.fillRect(-u * 0.4, -u * 0.8, u * 0.8, u * 0.8); c.strokeRect(-u * 0.4, -u * 0.8, u * 0.8, u * 0.8); pole(0, 2.2); c.strokeStyle = PAL.GOLD_HI; c.lineWidth = u * 0.06; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * u * 0.6, -u * 2.75 + Math.sin(a) * u * 0.6); c.lineTo(Math.cos(a) * u * 1.1, -u * 2.75 + Math.sin(a) * u * 1.1); c.stroke(); } c.strokeStyle = 'rgba(23,18,34,.85)'; c.lineWidth = Math.max(1, u * 0.05); blob(0, -2.75, 0.6, 0.6, PAL.GOLD); blob(0, -2.75, 0.3, 0.3, '#FFB3E0'); }
      else if (kind === 'cathecl') { c.fillStyle = '#2A2140'; c.fillRect(-u * 0.7, -u * 0.5, u * 1.4, u * 0.5); c.strokeRect(-u * 0.7, -u * 0.5, u * 1.4, u * 0.5); blob(0, -2.35, 0.95, 0.95, '#3A3052'); blob(0, -2.35, 0.8, 0.8, '#9C88D6'); blob(v % 2 ? 0.2 : 0.04, -2.37, 0.66, 0.66, '#0A0612'); }
      else if (kind === 'cathrod') { c.fillStyle = '#4A5262'; c.fillRect(-u * 0.5, -u * 0.62, u, u * 0.62); c.strokeRect(-u * 0.5, -u * 0.62, u, u * 0.62); pole(0, 4.8, '#C8743E'); c.strokeStyle = '#C8743E'; c.lineWidth = u * 0.06; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(0, -u * (1.0 + i * 0.2), u * 0.2, u * 0.06, 0, 0, TAU); c.stroke(); } c.strokeStyle = 'rgba(23,18,34,.85)'; c.lineWidth = Math.max(1, u * 0.05); blob(0, -4.9, 0.12, 0.12, '#FFD447'); }
    } finally { c.restore(); } }; }
  /* (v485 YE) the engine's painted saws, rails, spike plates and loot boxes (TRAP_ART, 20n9f) in the dungeons: painted in the
     element's light and then graded into its metal (Light white and rose gold, Dark black and violet silver, Thunder slate and
     copper); the rooms' sweeping laser (an 'area' hazard: 20b's warnZone line, drawn by YUG_PROPS.lineTell's hook) told with
     lineTell in the element's light instead of the engine's cyan line */
  const GRADE = { lit: [['multiply', '#FFDCCB'], ['screen', 'rgba(255,236,232,.32)']], drk: [['multiply', '#6C5E9C'], ['screen', 'rgba(40,24,70,.15)']], stm: [['multiply', '#B08870'], ['multiply', '#C8D0E0']] };
  function gradeCv(cv, L) { const G = GRADE[L], c = cv.getContext('2d'); if (!G || !c) return; const cp = mkc(cv.width, cv.height); cp.getContext('2d').drawImage(cv, 0, 0); c.save();
    for (const [op, col] of G) { c.globalCompositeOperation = op; c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height); } c.globalCompositeOperation = 'destination-in'; c.drawImage(cp, 0, 0); c.restore(); cp.width = cp.height = 1; }
  function trapLands() { try { const TA = typeof TRAP_ART !== 'undefined' ? TRAP_ART : null; if (TA && TA.LT && TA.LOOK) for (const bio of BIOS) { const L = BIO_L[bio]; if (!ELEM[L] || TA.LOOK[bio]) continue; TA.LT[bio] = Object.assign({}, LIGHT[L]); TA.LOOK[bio] = { trim: L === 'drk' ? 'blackiron' : 'steel', ink: INK[L], grade: cv => gradeCv(cv, L) }; } } catch (e) {}
    try { const Y = typeof YUG_PROPS !== 'undefined' ? YUG_PROPS : null; if (Y && Y.lineTell && !Y.lineTell.__cathp) { const ol = Y.lineTell; const f = function (x, y, a, len, w, life) { const L = LIVE && LIVE.L; if (L && ELEM[L]) { const r = lineTell(x, y, a, len, w, life); if (r !== undefined) return r; } return ol.apply(this, arguments); }; for (const k in ol) f[k] = ol[k]; f.__cathp = 1; Y.lineTell = f; } } catch (e) {} }
  const OLD = {};
  const FLOORC = { coffincity: ['#0D0A16', '#0C0914', '#0F0C19'], orrery: ['#D8D2BC', '#D2CCB6', '#DDD7C2'], funeral: ['#1B1428', '#191226', '#1E162C'], cathlight: ['#EEE6E2', '#E8DFDC', '#F2EBE6'], cathdark: ['#0B0812', '#0A0710', '#0D0A16'], cathstorm: ['#1F242E', '#1C212A', '#222833'] };
  function install() { if (typeof DunWorld === 'undefined' || !DunWorld.PROPS) return; const PR = DunWorld.PROPS, EXT = (HAS_W && (window.PROP_EXT = window.PROP_EXT || {})) || {};
    for (const k of KINDS) { if (PR[k] && PR[k].__cathp) continue; const old = OLD[k] = PR[k] || plain(k);
      const f = function (c, P, v, B) { const L = LOF(B) || (FORCE_L && !off() ? FORCE_L : null) || (off() ? null : 'cof'); if (!L || off()) return old.apply(this, arguments); const q = vOf(k, v), s = sprite(k, q.pv, Math.max(8, Math.min(CAP, Math.round(P))), true, L); if (!s) return old.apply(this, arguments);
        const r = P / s.P; c.save(); if (q.flip) c.scale(-1, 1); c.drawImage(s.cv, -s.ax * r, -s.ay * r, s.cv.width * r, s.cv.height * r); c.restore(); };
      f.__cathp = 1; PR[k] = f;
      let b = [0, 0, 0, 0]; for (let v = 0; v < NV(k); v++) { const q = DEF[k].box(v); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; }
      const E = EXT[k] || [2.4, 2.9]; EXT[k] = [Math.max(E[0], Math.max(-b[0], b[2]) * 2 - 1.6 + 0.1), Math.max(E[1], -b[1] - 0.25 + 0.1)]; }
    // (v485 YE) the generated floors' breakable pots (drawn as 'urn' on an open-air land) are the element's own small kintsugi jars there
    if (PR.urn && !PR.urn.__cathu) { const ou = PR.urn; const fu = function (c, P, v, B) { const L = LOF(B); if (L && ELEM[L] && !off()) { const s = sprite('cathurn', md(v | 0, 3), Math.max(8, Math.min(CAP, Math.round(P * 0.62))), true, L); if (s) { const r = P * 0.62 / s.P; c.drawImage(s.cv, -s.ax * r, -s.ay * r, s.cv.width * r, s.cv.height * r); return; } } return ou.apply(this, arguments); }; for (const k in ou) fu[k] = ou[k]; fu.__cathu = 1; PR.urn = fu; }
    trapLands();
    if (typeof BREAK_FX !== 'undefined' && BREAK_FX.KIND) for (const k of KINDS) BREAK_FX.KIND[k] = Object.assign({}, BREAK_FX.KIND[k] || {}, MAT[k]);
    if (typeof PROP_EL !== 'undefined') for (const k of KINDS) PROP_EL[k] = DEF[k].el;
    if (typeof DECALS !== 'undefined') for (const bio of BIOS) { const d0 = Object.getOwnPropertyDescriptor(DECALS, bio); if (d0 && d0.get) continue; const was = DECALS[bio] || []; try { Object.defineProperty(DECALS, bio, { configurable: true, enumerable: true, get: () => (BP() ? [] : was), set: () => {} }); } catch (e) {} }
    for (const bio of BIOS) { const B = typeof BIOMES !== 'undefined' && BIOMES[bio]; if (!B || B.__cathp) continue; B.__cathp = 1;
      if (!B.propsLock) B.props = PROPS_OF[bio].slice();
      if (RIM_OF[bio] && !B.dressLock) { const od = B.dress; B.dress = function (o) { if (od) { try { od.apply(this, arguments); } catch (e) {} } try { if (!off() && !(HAS_W && window.__CATH_DRESS === 0)) rimDress(bio, o); } catch (e) { if (typeof console !== 'undefined') console.warn('CATH_PROPS rim', e); } }; }   // (v485 YE: the dungeons' rooms' rims)
      const fns = { floorFn: landFloor(bio), wallFn: landWall(bio), roofFn: landRoof(bio), cliffTint: landCliff(bio), bridgeFn: landBridge(bio), bridgeEdge: landBridgeEdge(bio), floorUnder: true };
      { let oldF = B.floor; const F2 = FLOORC[bio]; Object.defineProperty(B, 'floor', { configurable: true, enumerable: true, get: () => (BP() ? F2 : oldF || F2), set: v2 => { oldF = v2; } }); }
      for (const n in fns) { OLD[bio + ':' + n] = B[n]; Object.defineProperty(B, n, { configurable: true, enumerable: true, get: () => (BP() ? fns[n] : OLD[bio + ':' + n]), set: v2 => { OLD[bio + ':' + n] = v2; } }); } } }
  // what BREAK_FX breaks each picture into
  const MAT = { cathcandle: { mat: 'iron', mix: 'pottery' }, cathbanner: { mat: 'wood' }, cathurn: { mat: 'pottery' }, cathmodel: { mat: 'pottery' }, cathrib: { mat: 'pottery' }, catharch: { mat: 'pottery' }, catharmil: { mat: 'iron', mix: 'pottery' }, cathblossom: { mat: 'pottery' }, cathlamp: { mat: 'iron' }, cathsun: { mat: 'iron', mix: 'pottery' }, cathecl: { mat: 'pottery' }, cathrod: { mat: 'iron', mix: 'pottery' } };
  for (const k in MAT) Object.assign(MAT[k], { size: 1.3, quiet: true });
  let FORCE_L = null;   // (a fight's arena: its props drawn in its land's light, 20zzk3b sets it while it paints them)
  install();

  /* ======================= the stages dressed =======================
     The rift's sections are drawn layouts (genRift, 20m), so no generator stands props in them: this does, when the map is made, and
     only where it cannot be in the way: on a floor tile at the room's NORTH edge (a wall or the abyss behind it, so nothing hides
     the floor), with open floor round it (never in a passage: the tiles beside and below it stay free, the floor stays one piece),
     well clear of the way in and of every mark the layout carries (a stage adds its own with S.cathKeep = [[x, y, r], ...] in layout
     tiles; S.cathDress = false leaves the stage bare). The same for every player and every run (seeded by the stage). */
  const TALL = { cathrib: 1, catharch: 1 }, DRESS_N = [5, 15];
  function dress(M, F) { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.threshold, S = Rf && Rf.stages[F.rift.stage]; if (!S || S.cathDress === false || !M || !M.G || M.__cathDressed) return 0; M.__cathDressed = 1;
    const bio = BIO_L[S.biome] ? S.biome : null; if (!bio) return 0; const G = M.G, MW = M.MW, MH = M.MH, TF = typeof T_FLOOR !== 'undefined' ? T_FLOOR : 1, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0, TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, walkT = typeof T_WALK !== 'undefined' ? T_WALK : [0, 1, 0, 1, 1, 1];
    const at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? TS : G[y * MW + x]), fl = (x, y) => at(x, y) === TF && !M.props.has(y * MW + x), edge = (x, y) => { const g = at(x, y); return (g === TS && !M.props.has(y * MW + x)) || g === TG; };
    // (v484 XE takeover: a letter marking many tiles (a bridge, a row of pads) keeps 2.5 round each, a lone mark 4.2)
    const keep = [[M.start.x, M.start.y, 4.5]]; for (const ch in M.marks || {}) { const L0 = M.marks[ch] || []; for (const m of L0) keep.push([m.x, m.y, L0.length >= 6 ? 2.5 : 4.2]); } for (const q of S.cathKeep || []) keep.push([q[0] + 1.5, q[1] + 1.5, q[2] || 4]);
    const R = R1(977 + (F.rift.stage | 0) * 131), cand = [];
    // (a north edge as before; or a WEST / EAST edge (the void beside it along three tiles) with free floor inward and below: the
    //  rings and halls of sections 2 and 3 have few north edges)
    const side = (x, y, d) => edge(x + d, y) && edge(x + d, y - 1) && edge(x + d, y + 1) && fl(x - d, y) && fl(x, y + 1) && fl(x - d, y + 1) && fl(x, y - 1) && fl(x - d, y - 1) && fl(x - 2 * d, y);
    for (let y = 2; y < MH - 3; y++) for (let x = 2; x < MW - 2; x++) { if (!fl(x, y)) continue; let ok = edge(x, y - 1) && fl(x - 1, y) && fl(x + 1, y) && fl(x, y + 1) && fl(x - 1, y + 1) && fl(x + 1, y + 1) && fl(x, y + 2) && edge(x - 1, y - 1) && edge(x + 1, y - 1);
      if (!ok) ok = side(x, y, -1) || side(x, y, 1);
      if (ok) for (const [kx, ky, kr] of keep) if (Math.hypot(x + 0.5 - kx, y + 0.5 - ky) < kr) { ok = false; break; } if (ok) cand.push([x, y]); }
    if (!cand.length) return 0; const walk = k => walkT[G[k]] && !M.props.has(k), reach = () => { const s0 = Math.floor(M.start.y) * MW + Math.floor(M.start.x); if (!walk(s0)) return -1; const seen = new Uint8Array(MW * MH), q = [s0]; seen[s0] = 1; for (let h = 0; h < q.length; h++) for (const d of [1, -1, MW, -MW]) { const kk = q[h] + d; if (kk >= 0 && kk < MW * MH && !seen[kk] && walk(kk)) { seen[kk] = 1; q.push(kk); } } return q.length; };
    let want = clamp(Math.round(cand.length * 0.14), DRESS_N[0], DRESS_N[1]), n = 0, tries = 0, base = reach(); const placed = [], list = PROPS_OF[bio];
    while (want > 0 && cand.length && tries++ < 400) { const j = Math.floor(R() * cand.length), [x, y] = cand[j]; cand.splice(j, 1); if (placed.some(p => Math.max(Math.abs(p[0] - x), Math.abs(p[1] - y) * 2) < 4)) continue;
      let kind = n % 3 === 0 ? 'cathcandle' : n % 3 === 1 && n < 6 ? 'cathbanner' : list[(n + Math.floor(R() * 2) * 2) % list.length]; if (placed.filter(p => p[2] === kind).length >= (kind === 'cathcandle' ? 6 : kind === 'cathbanner' ? 3 : 2)) kind = 'cathcandle'; if (TALL[kind] && !(edge(x, y - 2) && edge(x - 1, y - 2) && edge(x + 1, y - 2) && placed.filter(p => TALL[p[2]]).length < 3)) kind = list[0];
      const k = y * MW + x, was = G[k]; G[k] = TS; M.props.set(k, kind); if (base > 0 && reach() !== base - 1) { G[k] = was; M.props.delete(k); continue; } if (base > 0) base--; placed.push([x, y, kind]); want--; n++; }
    return n; }
  /* (v485 YE) THE DUNGEONS' ROOMS DRESSED (BIOMES[bio].dress, called by the engine's genFloor for each room before its reachability
     pass): the element's tall pieces (sun discs, eclipsed windows, lightning rods, arches, banners) stand ONLY on a room's rim over the
     abyss: on its NORTH rim (the dark behind them: they hide no floor), banners and candles also on its west / east rims; never within
     two tiles of a corridor or bridge, never near the start, at least four tiles apart, two or three to a room by its size. Inside the
     rooms the engine scatters the element's low pieces (PROPS_OF). The floor stays one piece (the engine's own flood fill runs after). */
  const RIM_SIDE = { cathbanner: 1, cathcandle: 1, cathlamp: 1, cathblossom: 1 };
  function rimDress(bio, o) { const { rm, i, G, RM, props, R, id, CORR, MW, MH } = o; if (!rm || !G || !props || !RM) return 0; const list = RIM_OF[bio]; if (!list) return 0;
    const TF = typeof T_FLOOR !== 'undefined' ? T_FLOOR : 1, TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, inb = (x, y) => x > 1 && y > 1 && x < MW - 2 && y < MH - 2;
    const fl = (x, y) => inb(x, y) && G[id(x, y)] === TF && RM[id(x, y)] === i && !props.has(id(x, y)), gp = (x, y) => !inb(x, y) || G[id(x, y)] === TG;
    const nearC = (x, y) => { if (!CORR) return false; for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (inb(xx, yy) && CORR[id(xx, yy)]) return true; return false; };
    const cx = rm.x + rm.w / 2, cy = rm.y + rm.h / 2, north = [], side = [];
    for (const [x, y] of rm.cells || []) { if (!fl(x, y) || nearC(x, y) || (o.first && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < 4)) continue;
      if (gp(x, y - 1) && gp(x - 1, y - 1) && gp(x + 1, y - 1) && fl(x - 1, y) && fl(x + 1, y) && fl(x, y + 1)) north.push([x, y]);
      else if (fl(x, y + 1) && fl(x, y - 1) && ((gp(x - 1, y) && gp(x - 1, y - 1) && gp(x - 1, y + 1) && fl(x + 1, y)) || (gp(x + 1, y) && gp(x + 1, y - 1) && gp(x + 1, y + 1) && fl(x - 1, y)))) side.push([x, y]); }
    const want = (rm.tiles || 80) > 120 ? 3 : 2, placed = [], far = (x, y) => placed.every(p => Math.hypot(p[0] - x, p[1] - y) >= 4);
    let n = 0, j = Math.floor(R() * list.length);
    const take = (C, sideOnly) => { while (C.length && n < want) { const k0 = Math.floor(R() * C.length), [x, y] = C[k0]; C.splice(k0, 1); if (!far(x, y)) continue; let kind = list[j++ % list.length]; if (sideOnly && !RIM_SIDE[kind]) kind = R() < 0.6 ? 'cathbanner' : 'cathcandle'; const k = id(x, y); G[k] = typeof T_SOLID !== 'undefined' ? T_SOLID : 0; props.set(k, kind); placed.push([x, y]); n++; } };
    take(north, false); if (n < want && R() < 0.7) take(side, true); STATS.rim = (STATS.rim || 0) + n; return n; }
  function hookGen() { try { if (typeof genRift !== 'function' || genRift.__cathp) return; const og = genRift, f = function (F) { const M = og.apply(this, arguments); try { if (F && F.rift && F.rift.id === 'threshold' && !F.rift.gate && M && M.props && !(HAS_W && window.__CATH_DRESS === 0)) M.dressed = dress(M, F); } catch (e) { if (typeof console !== 'undefined') console.warn('CATH_PROPS dress', e); } return M; }; f.__cathp = 1; genRift = f; } catch (e) {} }   // eslint-disable-line no-global-assign
  hookGen();

  /* ======================= release, warm-up ======================= */
  function release(keepTex) { CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); STATS.released += CACHE.size; CACHE.clear(); if (!keepTex) { BURSTS.length = 0; TEX.forEach(t => { if (t && t.cv) t.cv.width = t.cv.height = 1; }); TEX.clear(); BASE = 0; TBASE = 0; } }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__cathp) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; QL.length = 0; QO.length = 0; LBL_G.length = 0; LBL_O.length = 0; FORCE_L = null; } }; for (const k in od) f[k] = od[k]; f.__cathp = 1; DunWorld.dropProps = f; } catch (e) {} }
  hookRelease();
  const PIECES_OF = [];   // [stage name / fiend id pattern, [[name, v, L], ...]] (the trials' and arenas' pieces; 20zzk3b)
  const EXTRA = [];        // [[name, v, L], ...] painted for every stage of the land
  const FIEND_L = { irix: 'cof', ulthess: 'orr', orryg: 'fun' };
  function warm(P) { if (!BP() || !P || !(P.T > 0)) return []; const S2 = P.S || {}, F = P.F || {}, fid = F.fiend && F.fiend.id, AL = FIEND_L[fid];
    const L = BIO_L[F.biome] || AL; if (!L) return []; FORCE_L = AL || null;
    const k = (P.k || 1) * DRAWK.world /* v680 */, PB = Math.min(CAP, Math.round(P.T * k)), PT = Math.min(TCAP, Math.round(P.T * k)); BASE = PB; TBASE = PT; const jobs = [], job = f => jobs.push(() => { try { f(); } catch (e) {} });
    job(() => { if (HAS_W && (window.__DUN_GL === 0 || window.__CATHP_GL === 0)) return; const NM = HAS_W ? window.NIDHOGG_MOVES : null; if (NM && NM.FGFX) NM.FGFX.usable(); });
    if (S2.kind === 'boss' || F.fiend) { for (const j of texJobs('grain:' + L, Math.min(72, PT))) jobs.push(j); const n = S2.name || ''; for (const [re, list] of PIECES_OF) if (re.test(n) || re.test(fid || '') || re.test(S2.boss || '')) for (const [nm, v, L2] of list) job(() => sprite(nm, v, PB, true, L2 || L)); for (const [nm, v, L2] of EXTRA) job(() => sprite(nm, v, PB, true, L2 || L)); return jobs; }
    for (const n of ['floor', 'bank', 'roof', 'cliff', 'bridge', 'bunder']) for (const j of texJobs(n + ':' + L, PT)) jobs.push(j);
    const B = typeof BIOMES !== 'undefined' && BIOMES[F.biome]; if (B) for (const kd of new Set((B.props || []).concat(PROPS_OF[F.biome] || [], RIM_OF[F.biome] || []))) if (DEF[kd]) for (let v = 0; v < NV(kd); v++) job(() => sprite(kd, v, PB, true, L));
    for (const [nm, v, L2] of EXTRA) job(() => sprite(nm, v, PB, true, L2 || L));
    if (ELEM[L]) for (const nm of ['cathpost', 'cathmine']) job(() => sprite(nm, 0, PB, true, L));   // (v485 YE: the dungeons' traps)
    for (const [kf] of FEATS[F.biome] || []) for (let v = 0; v < (DEF[kf].nv || 2); v++) job(() => sprite(kf, v, PB, true, L));
    const n = S2.name || ''; for (const [re, list] of PIECES_OF) if (re.test(n)) for (const [nm, v, L2] of list) job(() => sprite(nm, v, PB, true, L2 || L));
    return jobs; }

  /* ======================= breaking them ======================= */
  const DEBRIS = { cathcandle: { col: FLAME, dust: '#B89A60', n: [['shard', '#E6CC8E', 8], ['shard', '#F7F3E4', 6], ['spark', FLAME, 8], ['smoke', 'rgba(230,204,142,', 4]] },
    cathbanner: { col: CORAL_HI, dust: '#9C5552', n: [['shard', '#E58A87', 10], ['shard', '#E6CC8E', 5], ['spark', GOLD_HI, 4], ['smoke', 'rgba(229,138,135,', 5]] },
    cathurn: { col: MINT_HI, dust: '#B3AB92', n: [['shard', '#F7F3E4', 12], ['shard', '#E6CC8E', 5], ['spark', GOLD_HI, 5], ['spore', MINT, 4], ['smoke', 'rgba(229,223,201,', 5]] },
    cathmodel: { col: FLAME, dust: '#B3AB92', n: [['shard', '#F7F3E4', 12], ['shard', '#3A2D52', 7], ['spark', GOLD_HI, 6], ['spore', MINT, 3], ['smoke', 'rgba(229,223,201,', 6]] },
    cathrib: { col: IVORY_HI, dust: '#B3AB92', n: [['shard', '#F7F3E4', 14], ['shard', '#B3AB92', 6], ['spark', GOLD_HI, 6], ['smoke', 'rgba(229,223,201,', 7]] },
    catharch: { col: IVORY_HI, dust: '#B3AB92', n: [['shard', '#F7F3E4', 14], ['shard', '#B3AB92', 6], ['spark', GOLD_HI, 6], ['spore', MINT, 3], ['smoke', 'rgba(229,223,201,', 7]] },
    catharmil: { col: MINT_HI, dust: '#B89A60', n: [['shard', '#E6CC8E', 10], ['shard', '#F7F3E4', 6], ['spark', GOLD_HI, 9], ['spore', MINT, 5]] },
    cathblossom: { col: CORAL_HI, dust: '#B3AB92', n: [['shard', '#F7F3E4', 8], ['shard', '#E58A87', 10], ['spore', CORAL_HI, 8], ['smoke', 'rgba(229,138,135,', 4]] },
    cathlamp: { col: MINT_HI, dust: '#B89A60', n: [['shard', '#E6CC8E', 9], ['shard', '#9CF0DE', 7], ['spark', GOLD_HI, 6], ['spore', MINT, 6]] },
    cathsun: { col: '#FFE2F2', dust: '#E6CC8E', n: [['shard', '#F2D88E', 12], ['shard', '#FFB3E0', 6], ['spark', '#FFF2DA', 8], ['spore', '#FFB3E0', 5]] },   // (v485 YE)
    cathecl: { col: '#C9B8FF', dust: '#3B2F63', n: [['shard', '#2A2140', 12], ['shard', '#9C88D6', 6], ['spark', '#E4DAFF', 5], ['smoke', 'rgba(59,47,99,', 6]] },
    cathrod: { col: '#FFF0A0', dust: '#5A6070', n: [['shard', '#C8743E', 8], ['shard', '#FFD447', 6], ['spark', '#FFF6C8', 12], ['smoke', 'rgba(90,96,112,', 5]] } };
  // (v485 YE: in the dungeons the debris takes the element's colours: the gold, ivory, coral and mint above re-mapped per land)
  const DEB_L = { lit: { '#E6CC8E': '#F2D88E', '#F7F3E4': '#FFFFFF', '#E58A87': '#FFB3E0', '#9CF0DE': '#FFB3E0', '#B3AB92': '#E8DCD8', '#3A2D52': '#E8C8D8' },
    drk: { '#E6CC8E': '#B9A8E6', '#F7F3E4': '#3A3052', '#E58A87': '#5A4890', '#9CF0DE': '#9C88D6', '#B3AB92': '#2A2140', '#3A2D52': '#171222' },
    stm: { '#E6CC8E': '#FFD447', '#F7F3E4': '#5A6474', '#E58A87': '#3E4C66', '#9CF0DE': '#FFD447', '#B3AB92': '#3A4250', '#3A2D52': '#C8743E' } };
  const HPK = {}; for (const k of KINDS) HPK[k] = DEF[k].hp;
  const BURSTS = [];
  function cathBreak(X, p) { const D = DEBRIS[p.kind]; if (!D || !X || !X.part) return; STATS.breaks++; const lf = lowFx(), k = lf ? 0.3 : 0.5, R = Math.random, h = Math.min(1.4, Math.max(0.5, -(DEF[p.kind].box(0)[1]) * 0.22));
    const Lb = BIO_L[p.biome] || (LIVE && LIVE.L), DL = DEB_L[Lb], LC2 = LCOL[Lb], cm = cc => (DL && DL[cc] ? DL[cc] : LC2 && (cc === FLAME || cc === MINT || cc === MINT_HI || cc === GOLD_HI) ? (cc === FLAME ? LC2.flame : LC2.glow) : cc);   // (v485 YE)
    for (const [kind, col0, n] of D.n) { const col = typeof col0 === 'string' && col0.charAt(0) === '#' ? cm(col0) : col0; for (let i = 0; i < Math.round(n * k); i++) { const a = R() * TAU, v = 0.8 + R() * 1.4, x = p.x + (R() - 0.5) * 0.6, y = p.y - 0.15 - R() * h;
      if (kind === 'smoke') X.part({ kind: 'smoke', x, y: p.y - 0.2, vx: (R() - 0.5) * 0.5, vy: -0.2 - R() * 0.2, life: 0.5, max: 0.5, size: 0.2 + R() * 0.15, color: col });
      else if (kind === 'spore') X.part({ kind: 'glow', x, y, vx: Math.cos(a) * v * 0.3, vy: -0.4 - R() * 0.4, drag: 1, life: 0.5, max: 0.5, size: 0.08 + R() * 0.05, color: col });
      else X.part({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.8, g: kind === 'spark' ? 2 : 9, life: 0.35 + R() * 0.2, max: 0.55, size: 2 + R() * 2, rot: R() * 6, vr: (R() - 0.5) * 9, color: col }); } }
    if (BURSTS.length < 24) BURSTS.push({ x: p.x, y: p.y, h, col: cm(D.col), dust: cm(D.dust), t: 0, life: 0.55, X }); }
  function burstsTick(dt) { for (let i = BURSTS.length - 1; i >= 0; i--) { BURSTS[i].t += dt; if (BURSTS[i].t >= BURSTS[i].life) BURSTS.splice(i, 1); } }
  function burstsDraw(Q, X) { const T = X.Tz(), lf = lowFx();
    for (const b of BURSTS) { if (b.X !== X) continue; const u = b.t / b.life, Xs = X.sx(b.x), Ys = X.sy(b.y), f = Math.pow(1 - u, 1.6);
      Q.glow(Xs, Ys - T * b.h * 0.5, T * (0.6 + b.h * 0.3) * (0.7 + u * 0.4), b.col, 0.22 * f); Q.glow(Xs, Ys, T * (0.8 + u * 0.5), b.dust, 0.12 * f, 0.4);
      if (!lf) Q.ring(Xs, Ys, T * (0.4 + u * 0.8), b.col, 0.14 * f, T * 0.2 * (1 - u * 0.5), 0.45); } }
  function hookBreak() { try { if (typeof BREAK_FX === 'undefined' || !BREAK_FX.prop || BREAK_FX.prop.__cathp) return; const op = BREAK_FX.prop;
      const EMPTYS = (() => { try { const cv = document.createElement('canvas'); cv.width = 8; cv.height = 8; return { cv, ax: 4, ay: 8 }; } catch (e) { return null; } })();
      const f = function (Xa, p, o) { const mine = !!(EMPTYS && p && DEBRIS[p.kind] && (BIO_L[p.biome] || LIVE) && !off()); const r = op.apply(this, mine ? [Xa, p, Object.assign({}, o || {}, { sprite: EMPTYS, size: 0.6, rubble: false, shake: 0 })] : arguments); try { if (mine) cathBreak(Xa, p); } catch (e) {} return r; }; for (const k in op) f[k] = op[k]; f.__cathp = 1; BREAK_FX.prop = f; } catch (e) {} }
  hookBreak();
  const toughen = props => { for (const p of props || []) if (HPK[p.kind] && BIO_L[p.biome] && !p.cathHp && !p.broken) { p.cathHp = 1; p.hp = Math.max(p.hp || 0, HPK[p.kind]); } };

  /* ======================= the light (GPU) =======================
     ONE ground pass a frame under everything standing (the stars far under the polished floors (XE-FX 1000), the abyss's light
     (20zzk4), the candles' pools, the arenas' floor light (20zzk3b), the trials', brood's and bosses' marks (onGround / ql)) and at
     most one over pass (the flames, the mint lamps, the gold dust, the bursts, what is queued with qo or laid by an onOver fn), each
     made only when it holds something. After each pass, the words that go with it (labels, order badges) in 2D. */
  // where each prop's live lights are (tiles from its feet): [dx, dy, r, colour, kind]
  const GL_CACHE = new Map();
  function glowsOf(kind, v) { const key = kind + '|' + (v | 0); let out = GL_CACHE.get(key); if (out) return out; out = []; const pv = md(v | 0, DEF[kind] ? NV(kind) : 1);
    if (kind === 'cathcandle') for (const [x, y] of CANDLES(pv)) out.push([x, y - 0.1, 0.16, FLAME, 'flame']);
    if (kind === 'cathurn' && pv === 3) out.push([0, -1.05, 0.5, MINT, 'mint']);
    if (kind === 'cathmodel') out.push([pv ? 0.1 : -0.08, -0.94, 0.3, FLAME, 'door']);
    if (kind === 'catharch') out.push([(pv ? -1 : 1) * -0.3, -3.62, 0.4, MINT, 'mint']);
    if (kind === 'catharmil') out.push([0, -2.05, 0.6, MINT, 'mint']);
    if (kind === 'cathlamp') out.push([(pv ? -1 : 1) * 0.5, -2.22, 0.6, MINT, 'lamp']);
    if (kind === 'cathsun') out.push([0, pv ? -3.05 : -2.75, pv ? 0.9 : 1.05, MINT, 'sun']);   // (v485 YE)
    if (kind === 'cathecl') out.push([pv ? 0.2 : 0, -2.35, 0.95, MINT, 'corona']);
    if (kind === 'cathrod') out.push([0, pv ? -4.66 : -4.91, 0.5, MINT, 'arc']);
    GL_CACHE.set(key, out); return out; }
  const gpuOK = () => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__CATHP_GL === 0)) return false; const NM = HAS_W ? window.NIDHOGG_MOVES : null; return !!(NM && NM.FGFX && NM.FGFX.usable()); } catch (e) { return false; } };
  const gpu = c => { try { if (!gpuOK()) return null; const F = window.NIDHOGG_MOVES.FGFX; return { F, Q: F.begin(c, null) }; } catch (e) { return null; } };
  const gpuEnd = (c, G) => { if (G) try { G.F.flush(c); } catch (e) {} };
  const QL = [], QO = []; let LIVE = null;
  const ql = (...a) => { if (QL.length < 900) QL.push(a); };
  const qo = (...a) => { if (QO.length < 900) QO.push(a); };
  // (the recorder has every drawing call of the painter's Q, any number of arguments: a call it lacks would throw inside a hook and lay nothing)
  const RECN = ['quad', 'rq', 'trap', 'shape', 'glow', 'ring', 'beam', 'rbeam', 'ebeam', 'star', 'caustic', 'ripple', 'ewave', 'eorb', 'sshadow', 'wave', 'fire', 'firebeam', 'firebody', 'billow', 'bubbles', 'etongue', 'evortex', 'funnel', 'gust', 'lstrip', 'satin', 'shafts', 'shimmer', 'smoke', 'spray', 'tongue', 'trail', 'wblade', 'wrib', 'wring', 'wshade', 'wsphere', 'wstream'];
  const REC = q => { const o = { rec: true }; for (const n of RECN) o[n] = (...a) => q(n, ...a); return o; };
  const RL = REC(ql), RO = REC(qo);
  const onGround = [], onOver = [], beforeGround = [];
  // (words laid after a pass, in 2D: [text, x, y, size, colour, weight]; an entry may be a function(c): a small 2D drawing)
  const LBL_G = [], LBL_O = [], PIC_G = [];
  function runHooks(list, R, X) { let n = 0; for (const f of list) { try { const r = f(R, X); n += r > 0 ? r : 0; } catch (e) { if (typeof console !== 'undefined' && !runHooks.warned) { runHooks.warned = 1; console.warn('CATH_PROPS hook', e); } } } STATS.hooked += n; return n; }
  function qFlush(Q, list) { const QS = HAS_W && window.__CATH_QSTAT; if (QS && typeof QS === 'object') for (const q of list) { const k = q[0] === 'quad' ? 'quad' + q[1] : q[0]; QS[k] = (QS[k] || 0) + 1; }   // (a test's count of what is laid, by call)
    for (const q of list) { try { const f = Q[q[0]]; if (typeof f === 'function') f.apply(Q, q.slice(1)); } catch (e) {} } STATS.folded += list.length; list.length = 0; }
  const ready = X => !!(X && LIVE && LIVE.X === X && !off() && BP() && gpuOK());
  const arcFontS = () => (typeof arcFont !== 'undefined' ? arcFont : 'sans-serif');
  function words(c, list) { if (!list.length) return; c.save(); try { c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; for (const e of list) { if (typeof e === 'function') { c.save(); try { e(c); } catch (er) {} c.restore(); continue; } const [s, x, y, size, col, w] = e; c.font = `${w || 800} ${Math.round(size)}px ${arcFontS()}`; c.lineWidth = Math.max(2.5, size * 0.18); c.strokeStyle = 'rgba(8,6,14,.72)'; c.fillStyle = col || '#FFFFFF'; c.strokeText(s, x, y); c.fillText(s, x, y); } } finally { c.restore(); } list.length = 0; }
  /* ---- the deep under the polished floors: rectangles of floor on the screen, each one quad of XE-FX 1000 ----
     (a floor tile whose southern neighbour is a wall is left out: the wall's top is drawn over its lower half; an edge against
     anything that is not such floor is feathered) */
  const DQ = [], DP = [], DC = []; let DEEPOK = null;
  function deepRects(X) { const M = X.M; if (!M || !M.G) return 0; const G = M.G, MW = M.MW, MH = M.MH, T = X.Tz(), W = X.W(), H = X.H(), ox = X.sx(0), oy = X.sy(0); if (!(T > 0)) return 0;
    const TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0, TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5, PR = M.props;
    const fl = (x, y) => { if (x < 0 || y < 0 || x >= MW || y >= MH) return false; const k = y * MW + x, g = G[k]; if (g === TG || g === TB) return false; if (g === TS) return !!(PR && PR.has && PR.has(k)); return true; };
    const wall = (x, y) => { if (x < 0 || y < 0 || x >= MW || y >= MH) return false; const k = y * MW + x; return G[k] === TS && !(PR && PR.has && PR.has(k)); };
    const ok = (x, y) => fl(x, y) && !wall(x, y + 1);
    const tx0 = Math.floor(-ox / T) - 1, tx1 = Math.floor((W - ox) / T) + 1, ty0 = Math.floor(-oy / T) - 1, ty1 = Math.floor((H - oy) / T) + 1;
    DEEPOK = ok; DC.length = 0; DP.length = 0; let n = 0, rowStart = ty0;
    for (let ty = ty0; ty <= ty1 + 1; ty++) { DQ.length = 0; if (ty <= ty1) { let s = null; for (let tx = tx0; tx <= tx1 + 1; tx++) { const v = tx <= tx1 && ok(tx, ty); if (v && s === null) s = tx; else if (!v && s !== null) { DQ.push(s, tx); s = null; } } }
      const same = DQ.length === DP.length && DQ.every((q, i) => q === DP[i]);
      if (!same) { for (let i = 0; i < DP.length; i += 2) { DC.push(DP[i], rowStart, DP[i + 1], ty); n++; } DP.length = 0; for (const q of DQ) DP.push(q); rowStart = ty; }
      if (n > 48) return 0; }
    return n; }
  function deepEdges(x0, y0, x1, y1) { const o = DEEPOK; let f = 0; for (let y = y0; y < y1 && !(f & 1); y++) if (!o(x0 - 1, y)) f |= 1; for (let y = y0; y < y1 && !(f & 2); y++) if (!o(x1, y)) f |= 2;
    for (let x = x0; x < x1 && !(f & 4); x++) if (!o(x, y0 - 1)) f |= 4; for (let x = x0; x < x1 && !(f & 8); x++) if (!o(x, y1)) f |= 8; return f; }
  // (how the deep field looks in each land: its light's colour, its strength, the shader's mode; the ivory ring has none)
  const DEEP = { cof: [MINT_HI, 0.95, 0], fun: [GOLD_HI, 0.6, 2], drk: ['#B9A4FF', 1.0, 0] }, DEEP_F = 0.12;   // (v485 YE: the crypt's obsidian: violet stars far below)
  // (v485 YE) the nave's and the belfry's floor light: YE-FX 1005 over the same floor rectangles, in the floor's OWN space (not slid:
  //  it lies on the inlay): mode 0 the nave (a gleam sliding round the gold rings, the sun medallions breathing, slow rose window light),
  //  mode 1 the belfry (pulses of electric gold running along the circuit's traces, the pads flickering)
  const FLOORL = { lit: ['#FFC8E8', 0.9, 0], stm: ['#FFD447', 1.0, 1] };   // (DEEP_F: the stars slide at this share of the floor's speed: far below)
  function deepLight(Q, X, L) { const D = DEEP[L] || FLOORL[L], fk = DEEP[L] ? 1000 : 1005; if (!D || (HAS_W && window.__CATH_DEEP === 0)) return 0; const n = deepRects(X); if (!n) return 0; const T = X.Tz(), W = X.W(), H = X.H(), camX = (W / 2 - X.sx(0)) / T, camY = (H / 2 - X.sy(0)) / T, lf = lowFx(); let m = 0;
    // (v484 XE takeover: kept 8 px inside the screen, snapped to half tiles: see 20zzk4's darkLight (FGFX's edgeRep))
    const ox = X.sx(0), oy = X.sy(0), mnX = Math.ceil((8 - ox) / T * 2) / 2, mxX = Math.floor((W - 8 - ox) / T * 2) / 2, mnY = Math.ceil((8 - oy) / T * 2) / 2, mxY = Math.floor((H - 8 - oy) / T * 2) / 2;
    for (let i = 0; i < n * 4; i += 4) { let x0 = DC[i], y0 = DC[i + 1], x1 = DC[i + 2], y1 = DC[i + 3]; let ef = deepEdges(x0, y0, x1, y1); if (x0 < mnX) { x0 = mnX; ef |= 1; } if (x1 > mxX) { x1 = mxX; ef |= 2; } if (y0 < mnY) { y0 = mnY; ef |= 4; } if (y1 > mxY) { y1 = mxY; ef |= 8; } if (x1 <= x0 || y1 <= y0) continue;
      const hw = (x1 - x0) / 2, hv = (y1 - y0) / 2, cx = x0 + hw, cy = y0 + hv; if (hw * 4 > 399) continue;
      const q0 = D[2] + 3 * ef + 50 * Math.round(hw * 4) + 20000 * Math.round(hv * 4);
      if (fk === 1005) Q.quad(1005, X.sx(cx), X.sy(cy), hw * T, 0, 0, hv * T, D[0], D[1] * (lf ? 0.7 : 1), q0 + (stillFx() ? 2 - D[2] : 0), cx, cy);   // (v485 YE: on the inlay itself; mode 2 = held still (reduced motion): the shader tells the two lands by their colour)
      else Q.quad(1000, X.sx(cx), X.sy(cy), hw * T, 0, 0, hv * T, D[0], D[1] * (lf ? 0.7 : 1), q0, cx - camX * (1 - DEEP_F), cy - camY * (1 - DEEP_F)); m++; }
    STATS.deep += m; return m; }
  /* (v485 YE) the dungeons' light: flames (FLAME) and inner lights (MINT) recoloured; the air's motes (rose petals drifting DOWN through
     the Radiant Nave, faint violet motes in the crypt, quick gold sparks in the belfry); the element pieces' own light:
     sun (a slow rose-gold breath, a halo ring), corona (the violet ring breaking round the eclipse), arc (small arcs crackling
     between the rod's prongs: re-drawn a few times a second; still under reduced motion) */
  const LCOL = { lit: { flame: '#FFE2B0', glow: '#FFB3E0', hi: '#FFF0F8', mote: '#FFC4E6', motes: 9, mv: 1.4, fall: 1 },
    drk: { flame: '#AE98FF', glow: '#9C88D6', hi: '#E4DAFF', mote: '#8E78D8', motes: 7, mv: 0.7 },
    stm: { flame: '#FFE79A', glow: '#FFD447', hi: '#FFFBE0', mote: '#FFD447', motes: 8, mv: 4.0, spark: 1 } };
  function elemLight(Q, q, Xs, Ys, T, t, dim, still, lf) { const R = T * q.r;
    if (q.kind === 'sun') { const k = still ? 0.8 : 0.72 + 0.28 * Math.sin(t * 0.9 + q.ph); Q.glow(Xs, Ys, R * 2.1, q.col, 0.16 * k * dim); Q.glow(Xs, Ys, R * 0.8, '#FFF2DA', 0.22 * k * dim); Q.ring(Xs, Ys, R * 1.32, '#F2D88E', 0.2 * dim, R * 0.12); if (!lf) Q.star(Xs, Ys, R * 0.55 * (0.9 + 0.1 * k), 0.5 * dim, '#FFF6EC'); return; }
    if (q.kind === 'corona') { const k = still ? 0.8 : 0.7 + 0.3 * Math.sin(t * 0.7 + q.ph); Q.ring(Xs, Ys, R * 0.74, q.col, 0.5 * k * dim, R * 0.2); Q.glow(Xs, Ys, R * 1.5, q.col, 0.12 * k * dim); if (!lf) Q.ring(Xs, Ys, R * 0.9, '#E4DAFF', 0.14 * k * dim, R * 0.06); return; }
    // arc: the prongs' tip, a crackle of three short jagged arcs (a new shape every ~0.12 s), a steady glow
    Q.glow(Xs, Ys, R * 1.6, q.col, 0.16 * dim); Q.star(Xs, Ys, R * 0.5, 0.55 * dim, '#FFFBE0'); if (still || lf) return;
    const fr = Math.floor(t * 8 + q.ph * 3); for (let j = 0; j < 3; j++) { if (hh(fr, j, q.ph * 99) < 0.35) continue; let x = Xs, y = Ys; const a0 = -Math.PI / 2 + (hh(fr, j, 7) - 0.5) * 2.6; for (let s = 0; s < 4; s++) { const a = a0 + (hh(fr, j * 9 + s, 11) - 0.5) * 1.4, l = R * (0.25 + 0.3 * hh(fr, j * 9 + s, 13)), nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; Q.beam(x, y, nx, ny, Math.max(1, T * 0.03), '#FFF6C8', 0.7 * dim * (1 - s * 0.2)); x = nx; y = ny; } } }
  function lights(X) { const F = X.F || {}, fid = F.fiend && F.fiend.id, bio = BIO_L[F.biome] ? F.biome : ({ irix: 'coffincity', ulthess: 'orrery', orryg: 'funeral' })[fid] || 'coffincity', L = BIO_L[bio], fiend = !!F.fiend; let glows = null, t = 0; const mo = [], LF = lowFx;
    // (the stage's props: read from the map's props, as the engine makes its own: a broken one leaves the map, and its light goes with it)
    const propsOf = () => { if (X.props) return X.props; const M = X.M, out = []; if (!M || !M.props) return out; const MW = M.MW, th = typeof DunArt !== 'undefined' && DunArt.th ? DunArt.th : () => 0;
      M.props.forEach((kind, k) => { const x = k % MW, y = Math.floor(k / MW); out.push({ x: x + 0.5, y: y + 0.92, kind, v: Math.floor(th(x, y, 3) * 4), biome: typeof BIOME_ORDER !== 'undefined' && M.BI ? BIOME_ORDER[M.BI[k]] : null, k, M }); }); return out; };
    const LC = LCOL[L], colL = col => (LC ? (col === FLAME ? LC.flame : col === MINT ? LC.glow : col) : col);   // (v485 YE: each element's flames and inner light)
    const collect = () => { glows = []; for (const p of propsOf()) { if (!DEF[p.kind]) continue; for (const [dx, dy, r, col, kind] of glowsOf(p.kind, p.v | 0)) glows.push({ p, dx, dy, r, col: colL(col), kind, ph: hh(p.k || Math.round(p.x * 7 + p.y * 13), 1, 3) * TAU }); } };
    const gone = p => p.broken || (p.M && !p.M.props.has(p.k));
    const onScreen = () => { const T = X.Tz(), W = X.W(), Hh = X.H(); for (const q of glows) { const p = q.p; if (gone(p)) continue; const Xs = X.sx(p.x) + q.dx * T, Ys = X.sy(p.y) + q.dy * T; if (Xs > -T * 3 && Xs < W + T * 3 && Ys > -T * 3 && Ys < Hh + T * 4) return true; } return false; };
    return { X, L, fid, bio,
      update(dt) { t += dt; burstsTick(dt); if (!glows) { collect(); toughen(X.props); } if (QL.length > 800) QL.length = 0; if (QO.length > 800) QO.length = 0;
        // the gold dust of the place: soft motes rising slowly through the screen (mint now and then)
        const want = stillFx() ? 0 : fiend ? 4 : LF() ? 0 : LC ? LC.motes : 7; if (mo.length < want && Math.random() < dt * 3) { const dn = LC && LC.fall; mo.push({ x: Math.random(), y: dn ? -0.05 : 1.05, v: (0.01 + Math.random() * 0.02) * (LC ? LC.mv : 1) * (dn ? -1 : 1), s: 1 + Math.random() * 1.2, ph: Math.random() * 6, m: Math.random() < 0.3 }); }
        for (const q of mo) q.y -= q.v * dt; for (let i = mo.length - 1; i >= 0; i--) if (mo[i].y < -0.06 || mo[i].y > 1.06 || mo.length > want + 2) mo.splice(i, 1); },
      drawGround(c) { for (const f of beforeGround) { try { f(c, X); } catch (e) { if (typeof console !== 'undefined' && !this.w1) { this.w1 = 1; console.warn('CATH_PROPS before', e); } } } if (!gpuOK()) { QL.length = 0; LBL_G.length = 0; return; }
        // (the recorder queues everything: my own floor light is queued FIRST, so it lies under the others' marks)
        const keep = QL.splice(0, QL.length); let n0 = 0; try { if (!fiend) n0 += deepLight(RL, X, L); } catch (e) {}
        if (glows) { const T = X.Tz(), W = X.W(), Hh = X.H(), me = X.me; for (const q of glows) { const p = q.p; if (gone(p)) continue; const Xs = X.sx(p.x) + q.dx * T, Ys = X.sy(p.y); if (Xs < -T * 4 || Xs > W + T * 4 || Ys < -T * 3 || Ys > Hh + T * 4) continue;
            const d = Math.hypot(p.x - me.x, p.y - me.y); if (d > 13) continue; const dim = clamp(1.3 - d / 12, 0.25, 1), fl = q.kind === 'flame' || q.kind === 'door';
            const k = fl && !stillFx() ? 0.86 + 0.14 * Math.sin(t * 7.3 + q.ph) * Math.sin(t * 3.1 + q.ph * 2) : 1; RL.glow(Xs, Ys + T * 0.08, T * (fl ? 1.7 : 1.3), q.col, (fl ? 0.12 : 0.08) * dim * k, 0.42); STATS.lights++; n0++; } }
        n0 += runHooks(onGround, RL, X); for (const q of keep) QL.push(q);
        if (!QL.length && !n0) { words(c, LBL_G); return; }
        const G = gpu(c); if (!G) { QL.length = 0; words(c, LBL_G); return; } STATS.passes++; try { qFlush(G.Q, QL); } finally { QL.length = 0; gpuEnd(c, G); } words(c, LBL_G); },
      drawOver(c) { if (!gpuOK()) { QO.length = 0; LBL_O.length = 0; return; } const n0 = runHooks(onOver, RO, X); if (!QO.length && !n0 && !BURSTS.length && !mo.length && !(glows && glows.length && onScreen())) { words(c, LBL_O); return; }
        const G = gpu(c); if (!G) { QO.length = 0; words(c, LBL_O); return; } STATS.overPasses++; try { const T = X.Tz(), W = X.W(), Hh = X.H(), lf = LF(), still = stillFx(), Q = G.Q, me = X.me;
        if (glows) for (const q of glows) { const p = q.p; if (gone(p)) continue; const Xs = X.sx(p.x) + q.dx * T, Ys = X.sy(p.y) + q.dy * T; if (Xs < -T * 3 || Xs > W + T * 3 || Ys < -T * 3 || Ys > Hh + T * 3) continue;
          const d = Math.hypot(p.x - me.x, p.y - me.y), dim = clamp(1.3 - d / 13, 0.3, 1);
          if (q.kind === 'flame') { Q.quad(1002, Xs, Ys - T * 0.06, T * 0.16, 0, 0, T * 0.32, q.col, 0.98 * dim, still ? 0.5 : 1, q.ph, 0); Q.glow(Xs, Ys - T * 0.05, T * 0.7, q.col, 0.22 * dim); STATS.flames++; continue; }
          if (q.kind === 'door') { Q.glow(Xs, Ys, T * q.r, q.col, 0.2 * dim); continue; }
          if (q.kind === 'sun' || q.kind === 'corona' || q.kind === 'arc') { elemLight(Q, q, Xs, Ys, T, t, dim, still, lf); continue; }   // (v485 YE)
          const k = still || lf ? 0.75 : 0.6 + 0.4 * Math.sin(t * 1.6 + q.ph); Q.glow(Xs, Ys, T * q.r * (1.2 + 0.2 * k), q.col, (0.12 + 0.1 * k) * dim); if (q.kind === 'lamp' || q.kind === 'mint') Q.star(Xs, Ys, T * 0.16 * (0.8 + 0.3 * k), 0.5 * dim, LC ? LC.hi : MINT_HI); }
        for (const m of mo) { const a = 0.16 + 0.12 * Math.sin(t * 2 + m.ph), x = m.x * W + Math.sin(t * 0.5 + m.ph) * 10, y = m.y * Hh; if (LC && LC.spark) { const f = 0.5 + 0.5 * Math.sin(t * 23 + m.ph * 7); Q.quad(0, x, y, m.s * 1.6, 0, 0, m.s * 3.4, m.m ? LC.hi : LC.mote, a * (0.6 + f)); STATS.motes++; continue; } Q.quad(0, x, y, m.s * 3.0, 0, 0, m.s * (LC && LC.fall ? 2.0 : 3.0), LC ? (m.m ? LC.hi : LC.mote) : m.m ? MINT_HI : GOLD_HI, a); STATS.motes++; }   /* (a plain quad each: a mote is a few pixels) */
        qFlush(Q, QO); burstsDraw(Q, X);
        } finally { QO.length = 0; gpuEnd(c, G); } words(c, LBL_O); },
      refresh() { glows = null; } }; }

  /* ======================= the hazards: a line's tell (a thread of coral light kindling from its ends: glow only) ======================= */
  const LIVEBIO = () => LIVE && LIVE.X && LIVE.X.F && BIO_L[LIVE.X.F.biome] ? LIVE.X.F.biome : null;
  const TELL = '#FF9F8E';
  function lineTell(x, y, a, len, w, life) { if (off() || !LIVEBIO() || !gpuOK()) return undefined; const t0 = now(), X = LIVE.X;
    return () => { if (!gpuOK() || !LIVE || LIVE.X !== X) return false; const u = clamp((now() - t0) / 1000 / (life || 1), 0, 1), T = X.Tz(), ax = X.sx(x), ay = X.sy(y), bx = X.sx(x + Math.cos(a) * len), by = X.sy(y + Math.sin(a) * len);
      const dx = (bx - ax) / 2, dy = (by - ay) / 2, l = Math.hypot(dx, dy) || 1, ww = T * w * 0.5 * (1.1 + 0.4 * u);
      const TC = TELLC[LIVE.L];   // (v485 YE: in the dungeons the sweeping laser's tell is the element's light)
      ql('quad', 903, ax + dx, ay + dy, dx / 0.95, dy / 0.95, -dy / l * ww / 0.9, dx / l * ww / 0.9, TC ? TC[0] : TELL, 0.8 + 0.2 * u, u, l / Math.max(1, ww), 1);
      for (const [px, py] of [[ax, ay], [bx, by]]) { qo('glow', px, py - T * 0.1, T * (0.35 + 0.3 * u), TC ? TC[1] : CORAL_HI, 0.25 + 0.15 * (stillFx() ? 0 : Math.sin(now() / 70))); }
      STATS.tells++; return true; }; }

  /* ======================= the doors (the Drowned Belfry's, themed for the Cathedral) ======================= */
  const DOOR_TH = { coffincity: 'cathcof', orrery: 'cathorr', funeral: 'cathfun', cathlight: 'cathlit', cathdark: 'cathdrk', cathstorm: 'cathstm' };
  const doorStone = L => (K, o, x, z, sd) => { KK = K; const blk = o.blk || 0, u = x * 1.3 + (o.u || 0) * 0.7, v = z * 1.1 + (o.v || 0) * 0.5, m0 = ML; if (ELEM[L]) ML = L; try {
    if (L === 'orr' || L === 'lit') { ivoryM(u, v, sd + blk * 1.7, 1.0, 1, 2.4); return; } if (blk % 3 === 1) ivoryM(u, v, sd + blk * 1.7, 0.98, 1, 2.4); else if (L === 'fun' || L === 'stm') plumM(u, v, sd + blk * 1.7, 1.5); else lacqM(u, v, sd + blk * 1.7, 2.4); } finally { ML = m0; } };
  const doorMetal = L => (K, x, z, sd, wear) => { KK = K; const m0 = ML; if (ELEM[L]) ML = L; try { if (L === 'stm' && md(Math.floor(z * 3), 3) === 1) copperM(x * 1.4, z * 1.2, sd, wear || 0, 0.9); else goldM(x * 1.4, z * 1.2, sd, wear || 0, 0.9); } finally { ML = m0; } };
  function doorThemes() { try { if (typeof BEL_DOORS === 'undefined' || !BEL_DOORS || !BEL_DOORS.defTheme) return; const D = BEL_DOORS.defTheme;
    D('cathcof', { light: LIGHT.cof, gem: [0.62, 0.95, 0.88], rune: MINT, runeHi: MINT_HI, ring: GOLD_HI, lit: '#E8FFF8', litFloor: MINT, caustic: MINT_HI, mote: GOLD_HI, smoke: '#3A2D52', drip: MINT,
      recess: ['#06040C', '#241A38', '#0B0812'], glowIn: [[232, 255, 248], [156, 240, 222], [40, 30, 70]], stoneM: doorStone('cof'), metalM: doorMetal('cof') });
    D('cathorr', { light: LIGHT.orr, gem: [0.62, 0.95, 0.88], rune: GOLD_HI, runeHi: '#FFF6DA', ring: GOLD_HI, lit: '#FFF8E4', litFloor: GOLD_HI, caustic: MINT_HI, mote: MINT_HI, smoke: '#B3AB92', drip: MINT,
      recess: ['#08060E', '#2A2140', '#0E0A18'], glowIn: [[255, 248, 228], [230, 204, 142], [50, 38, 80]], stoneM: doorStone('orr'), metalM: doorMetal('orr') });
    D('cathfun', { light: LIGHT.fun, gem: [0.96, 0.6, 0.58], rune: CORAL_HI, runeHi: '#FFF0EC', ring: GOLD_HI, lit: '#FFE6E0', litFloor: CORAL, caustic: CORAL_HI, mote: GOLD_HI, smoke: '#241A38', drip: CORAL,
      recess: ['#040308', '#22162E', '#08050E'], glowIn: [[255, 230, 224], [229, 138, 135], [46, 22, 50]], stoneM: doorStone('fun'), metalM: doorMetal('fun') });
    // (v485 YE) the dungeons' doors: a marble door lit rose-gold, an obsidian door lit violet, a slate and copper door lit electric gold
    D('cathlit', { light: LIGHT.lit, gem: [1.0, 0.72, 0.9], rune: '#FFB3E0', runeHi: '#FFF0F8', ring: '#F2D88E', lit: '#FFF4F8', litFloor: '#FFB3E0', caustic: '#FFE2B0', mote: '#FFC4E6', smoke: '#E8D0DC', drip: '#FFB3E0',
      recess: ['#3A2030', '#B88AA8', '#5A3448'], glowIn: [[255, 244, 248], [255, 179, 224], [120, 60, 96]], stoneM: doorStone('lit'), metalM: doorMetal('lit') });
    D('cathdrk', { light: LIGHT.drk, gem: [0.62, 0.52, 0.95], rune: '#9C88D6', runeHi: '#E4DAFF', ring: '#B9A8E6', lit: '#E4DAFF', litFloor: '#9C88D6', caustic: '#B9A4FF', mote: '#8E78D8', smoke: '#171222', drip: '#9C88D6',
      recess: ['#020105', '#1A1430', '#05030A'], glowIn: [[228, 218, 255], [156, 136, 214], [30, 20, 60]], stoneM: doorStone('drk'), metalM: doorMetal('drk') });
    D('cathstm', { light: LIGHT.stm, gem: [1.0, 0.86, 0.36], rune: '#FFD447', runeHi: '#FFFBE0', ring: '#FFD447', lit: '#FFF8D8', litFloor: '#FFD447', caustic: '#FFE79A', mote: '#FFD447', smoke: '#2A303C', drip: '#FFD447',
      recess: ['#04060A', '#1E2430', '#080A10'], glowIn: [[255, 251, 224], [255, 212, 71], [40, 34, 10]], stoneM: doorStone('stm'), metalM: doorMetal('stm') }); } catch (e) {} }
  doorThemes();
  const DOORS = () => (!off() && typeof BEL_DOORS !== 'undefined' && BEL_DOORS && BEL_DOORS.stage && BEL_DOORS.themed) ? BEL_DOORS : null;
  const doorKind = (Rf, i) => { const nx = Rf.stages[i + 1]; return nx && nx.kind === 'boss' ? 'boss' : 'std'; };
  let INPASS = false;
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.threshold; if (!Rf || Rf.__cathp || !Rf.stages) return false; Rf.__cathp = 1; install(); hookRelease(); hookBreak(); doorThemes();
    const oe = Rf.everyStage; Rf.everyStage = function (X, self, H) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; if (typeof console !== 'undefined') console.warn('CATH everyStage', e); } if (off()) return a;
      // (a door only where the stage asks for the standard one: self.cathDoor === true or H.exit given by a stage that wants it; the trials open their own ways on)
      let C = null; try { const D = DOORS(), S2 = (self && self.S) || {}; if (D && S2.kind !== 'boss' && self && (self.cathDoor || S2.kind === 'fight') && X.F.rift && !X.F.rift.gate && H && H.exit) {   /* (v485 YE: the dungeons' far door is the standard one, themed) */ C = { t: 0, X, exitPos: () => H.exit() }; D.stage(X, C, doorKind(Rf, X.F.rift.stage), D.themed(DOOR_TH[X.F.biome] || 'cathcof')); } } catch (e) { C = null; }
      const tickDoor = dt => { if (!C) return; C.t += dt; try { BEL_DOORS.tick(C, dt, !!self.done); } catch (e) {} };
      const fid = X.F && X.F.fiend && X.F.fiend.id, inLand = BIO_L[X.F.biome] || FIEND_L[fid];
      let L = null; try { L = inLand ? lights(X) : null; } catch (e) { L = null; } if (!L) return C ? Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); tickDoor(dt); }, door: C }) : a; LIVE = L; LIVE.self = self; QL.length = 0; QO.length = 0; FORCE_L = fid ? L.L : null;
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); L.update(dt); tickDoor(dt); },
        drawGround(c) { L.didG = 0; INPASS = true; try { if (a.drawGround) a.drawGround(c); } finally { INPASS = false; } if (!L.didG) L.drawGround(c); }, drawOver(c) { L.didO = 0; INPASS = true; try { if (a.drawOver) a.drawOver(c); } finally { INPASS = false; } if (!L.didO) L.drawOver(c); }, cathp: L, door: C }); };
    // (20zzk calls CATH.gl.ground / .over at the top of its own drawGround / drawOver: my one pass runs THERE, so whatever a queue fn
    //  stamps (.gpu = the frame) is left out of 20zzk's plain 2D; when it does not call, the pass runs after it as before)
    try { if (typeof CATH !== 'undefined' && CATH && !(CATH.gl && CATH.gl.__xe)) { const was = CATH.gl; CATH.gl = { __xe: 1, ground(c, X) { if (was && was.ground) { try { was.ground(c, X); } catch (e) {} } const L = LIVE; if (L && L.X === X && !L.didG && !off()) { L.didG = 1; const ip = INPASS; INPASS = false; try { L.drawGround(c); } finally { INPASS = ip; } } }, over(c, X) { if (was && was.over) { try { was.over(c, X); } catch (e) {} } const L = LIVE; if (L && L.X === X && !L.didO && !off()) { L.didO = 1; const ip = INPASS; INPASS = false; try { L.drawOver(c); } finally { INPASS = ip; } } } }; } } catch (e) {}
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { b = warm(P); } catch (e) {}
      let d = []; try { const D = DOORS(), S2 = P && P.S; if (D && S2 && S2.kind !== 'boss' && (S2.cathDoor || S2.kind === 'fight') && P.F && P.F.rift && !P.F.rift.gate) d = D.warmDoor(P, doorKind(Rf, P.F.rift.stage), DOOR_TH[P.F.biome] || 'cathcof') || []; } catch (e) {}
      return a.concat(b, d); }; return true; } catch (e) { return false; } }
  if (!hookRift() && typeof setTimeout === 'function') setTimeout(() => { hookRift(); }, 0);

  const API = { trap, dress, piece, propPiece, sprite: (n, v, P, L) => sprite(n, v, P, true, L), pic, put, tex, texJobs, warm, release, install, hook: hookRift, glowsOf, vOf, OLD, DEF, TDEF, KINDS, PROPS_OF, HPK, DEBRIS, BURSTS, LIGHT, BIO_L, FIEND_L, PIECES_OF, EXTRA, PAL, QL, QO, ql, qo, onGround, onOver, beforeGround, LBL_G, LBL_O, PIC_G, ready, gpuOK, lineTell, words, STATS, constel, DEEP_F,
    RIM_OF, MP, LCOL, ELEM, rimDress, emblem, FLOORL, DEEP, get ML() { return ML; }, set ML(v) { ML = v; },   // (v485 YE)
    kitx: { copperM, halo, emblem, swapE, inkB, punch, ivoryM, lacqM, plumM, goldM, clothM, waxM, mintM, voidM, crack, star4, glowAdd, lit, softIn, warmOn, fadeUp, starP, constelP, foot, archLine, ivTube, candle, INK, E_MINT, E_GOLD, E_FLAME, E_CORAL, hexF, R1, contact, setKit: K => { KK = K; } },
    get inPass() { return INPASS; }, live(X) { return ready(X); }, lowFx, stillFx,
    get L() { return LIVE; }, get base() { return BASE; }, set base(v) { if (v > 2) BASE = Math.round(v); }, set forceL(v) { FORCE_L = v; },
    get stats() { return Object.assign({ cached: CACHE.size, textures: TEX.size, texKeys: [...TEX.keys()], px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) + [...TEX.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) }, STATS); } };
  if (HAS_W) window.CATH_PROPS = API;
  return API;
})();
