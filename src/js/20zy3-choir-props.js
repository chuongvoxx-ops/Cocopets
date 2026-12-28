/* ---------- v482 KE: The Choir Before Creation repainted for the GPU (Rift 11's three lands, their props, hazards, doors, its light) ----------
   Rift 11 rebuilt to the standard of Rifts 06-10 (v472 YE ... v481 CE): every solid piece of the rift is painted ONCE into its own cached
   picture by the Drowned Belfry's software shading pass (BELPROPS.kit, 20n9; the extra primitives are Rift 06's YUG_PROPS.kitx: lump,
   plate, disc, prism), each land in its own light:
     sco  (the Silent Score, section 1): a dim cavern of pale bone: a warm key from far above, maroon shadows, a coral rim (the pipes' breath)
     brw  (the Breathworks, section 2): riveted maroon plates in a warmer, closer dark: coral bounce off the plates, a strong coral rim
     res  (the Resonating Depths, section 3): near-black stone: a low gold key, the darkest shadows, a gold rim
   then finished with a soft ink edge. Nothing is painted per frame: the frame lays the pictures down; what glows (the pipe mouths'
   breath, the bells', the gauges') is the GPU painter's light (FGFX, 20k6h; KE-FX 900..905 and glows), lowFx respected; without it the
   pictures stay and the light is left out (the old 2D art stays whenever the painter itself is off).
   The materials are the instrument's own: ivory bone (porous, growth rings, age stains, a little sheen), maroon lacquer (a deep clear
   coat, chipped at the edges to the bone beneath), tarnished gold (worn bright at the edges and tips, dark in the cavities), bellows hide
   (creased, matte), drum skin (pale, fine radial fibres), near-black maroon stone (gold flecks), and the hollow throats (bone walls
   falling away into black, a coral light deep inside).
   Props (DunWorld.PROPS through the engine's prop cache, so BREAK_FX breaks these pictures, each break adding its own debris (bone chips,
   lacquer flakes, gold sparks, hide shreds) and a feathered GPU burst; a clean floor after): pipecolumn, pipearch, pipespiral (the giant
   bone pipes in their three silhouettes, hollow mouths, vanishing upward into the dark), bonehorn, greathorn, drumstack, bellows,
   gaugepost, conduit, bellframe, tuningfork. DEF.nv painted variants matching the 2D's variant rules (MOUTHS, 20zy2).
   Textures (made once per sharpness and land, wrapping): floor (pale bone plates engraved with staff lines and gold rivets; riveted maroon
   plates with grates and bone seams; near-black stone with inlaid gold arcs), bank (the instrument's inside: maroon with bone ribs and a
   gold string course), roof, cliff (a plate's lacquered rim over the dark, a gold band), bridge (maroon planks on bone ribs, gold rails),
   bunder. The lands (BIOMES.scorehall / breathworks / resonance): floorFn, wallFn, roofFn, cliffTint, bridgeFn, bridgeEdge, floorUnder,
   floor as getters (the old art whenever the painter is off).
   Hazards: the lands' 'laser' (20b) has a GPU tell: a line of coral light kindling from its ends (KE-FX 903 mode 1; no dashed box).
   The exits are the Drowned Belfry's doors (BEL_DOORS, 20n9d), themed 'choscore' / 'chobreath' / 'choreso'.
   ONE ground pass a frame (under everything standing) and at most one over pass: the darkness's light (20zy4), the pads, beats, ring
   inlays and the trials' and arenas' light (20zy3b), the brood's and bosses' marks (onGround / ql) are all laid in them.
   QUEUE API (as Rift 10's COL_PROPS): onGround / onOver (fn(Q, X) -> number laid, Q a recorder), beforeGround (fn(c, X): 2D pictures
   under the pass), ql / qo (one FGFX call), live(X), inPass.
   Hooks: RIFT_BY_ID.choir.everyStage (chained), .preload (chained), DunWorld.dropProps (chained), BREAK_FX.prop (chained), CHO.gl (20zy2).
   window.__CHOP = 0 (or __BELP = 0) turns all of it off (the old 2D art); __CHOP_GL = 0 the GPU's part only. */
var CHO_PROPS = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__CHOP === 0 || window.__BELP === 0);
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
  const STATS = { painted: 0, paintMs: 0, draws: 0, misses: 0, released: 0, tex: 0, texMs: 0, land: 0, pieces: 0, breaks: 0, empty: 0, tells: 0, lights: 0, mouths: 0, motes: 0, passes: 0, overPasses: 0, folded: 0, hooked: 0, feats: 0 };
  // the rift's palette (CHO, 20zy2) and its light colours
  const P0 = typeof CHO !== 'undefined' ? CHO : { MAROON: '#341C2F', MAROON_HI: '#5C3550', MAROON_D: '#1D0E1A', BONE: '#D9C9A5', BONE_HI: '#F2E8CF', BONE_D: '#A6957A', GOLD: '#A58A4E', GOLD_HI: '#D4B978', GOLD_D: '#6B5530', CORAL: '#DA8F86', CORAL_HI: '#F6BDB2', CORAL_D: '#9C5A55', WARN: '#FF4D6D', VOID: '#0B0509' };
  const { CORAL, CORAL_HI, GOLD_HI, BONE_HI, WARN } = P0;
  const E_CORAL = hexF(CORAL_HI), E_CORAL_D = hexF(CORAL), E_GOLD = hexF(GOLD_HI), E_BONE = [0.95, 0.9, 0.8];

  /* ======================= the light of each land ======================= */
  const LIGHT = {
    sco: { a0: [0.14, 0.1, 0.11], a1: [0.08, 0.05, 0.07], e0: [0.1, 0.06, 0.08], e1: [0.44, 0.33, 0.33], k: [1.2, 1.1, 0.98], rim: [0.64, 0.38, 0.36], bo: [0.15, 0.08, 0.1] },
    brw: { a0: [0.12, 0.06, 0.09], a1: [0.07, 0.03, 0.06], e0: [0.09, 0.04, 0.07], e1: [0.42, 0.24, 0.27], k: [1.14, 1.0, 0.92], rim: [0.8, 0.44, 0.4], bo: [0.22, 0.09, 0.11] },
    res: { a0: [0.07, 0.04, 0.06], a1: [0.05, 0.03, 0.04], e0: [0.05, 0.03, 0.04], e1: [0.3, 0.22, 0.17], k: [0.98, 0.88, 0.72], rim: [0.68, 0.54, 0.3], bo: [0.12, 0.05, 0.07] } };
  const BIO_L = { scorehall: 'sco', breathworks: 'brw', resonance: 'res' };
  const INK = { sco: [34, 14, 26], brw: [20, 6, 15], res: [10, 3, 8] };
  const LIGHT_T = {}; for (const k in LIGHT) LIGHT_T[k] = Object.assign({}, LIGHT[k], { rim: LIGHT[k].rim.map(v => v * 0.25), bo: LIGHT[k].bo.map(v => v * 0.6) });
  function litT(K, name, fn) { const L = K.LIGHTS.bel, save = {}; for (const k in L) save[k] = L[k]; Object.assign(L, LIGHT_T[name] || LIGHT_T.sco); try { fn(); } finally { for (const k in save) L[k] = save[k]; } }
  function lit(K, name, fn) { const L = K.LIGHTS.bel, save = {}; for (const k in L) save[k] = L[k]; Object.assign(L, LIGHT[name] || LIGHT.sco); try { fn(); } finally { for (const k in save) L[k] = save[k]; } }
  const bioOf = B => { if (!B || typeof BIOMES === 'undefined') return null; return B === BIOMES.scorehall ? 'scorehall' : B === BIOMES.breathworks ? 'breathworks' : B === BIOMES.resonance ? 'resonance' : null; };
  const LOF = B => { const b = bioOf(B); return b ? BIO_L[b] : null; };

  /* ======================= noise that wraps (for the textures) ======================= */
  function pvn(x, y, p, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = p | 0 || 1;
    const X0 = ((xi % q) + q) % q, X1 = (X0 + 1) % q, Y0 = ((yi % q) + q) % q, Y1 = (Y0 + 1) % q, a = hh(X0, Y0, s), b = hh(X1, Y0, s), c = hh(X0, Y1, s), d = hh(X1, Y1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  let DOM = 6; const wn = (x, y, f, s) => pvn(x * f, y * f, Math.max(1, Math.round(DOM * f)), s);
  let GK = null, KK = null;
  const nf = (x, y, f, s) => GK ? wn(x, y, f, s) : KK.vn(x * f + s * 3.17, y * f - s * 1.31);
  const fb = (x, y, f, s) => nf(x, y, f, s) * 0.52 + nf(x, y, f * 2, s + 7) * 0.3 + nf(x, y, f * 4, s + 13) * 0.18;
  const MM = () => (GK || KK).M;

  /* ======================= materials ======================= (each sets the kit's M; u, v surface coordinates in tiles) */
  const glowAdd = (M, e, k) => { M.er += e[0] * k; M.eg += e[1] * k; M.eb += e[2] * k; };
  // ivory bone: porous, fine growth rings across it (v), age stains, a faint sheen where it is polished by breath
  function boneM(u, v, sd, t) { const M = MM(), g = fb(u, v, 1.8, sd), p = nf(u, v, 22, sd + 3), st2 = nf(u * 0.6, v * 0.6, 2, sd + 9), k = (t || 1) * (0.86 + 0.16 * g);
    M.r = 0.86 * k; M.g = 0.79 * k; M.b = 0.64 * k; M.rg = 0.58; M.cc = 0.1;
    if (st2 > 0.66) { const s2 = (st2 - 0.66) * 2.2; M.r *= 1 - 0.12 * s2; M.g *= 1 - 0.18 * s2; M.b *= 1 - 0.28 * s2; }
    if (p > 0.74) M.ao *= 1 - (p - 0.74) * 1.6; const ring = Math.abs(md(v * 3.1 + g * 0.7, 1) - 0.5); if (ring < 0.04) M.ao *= 0.88; }
  // maroon lacquer: deep red-violet under a clear coat; e > 0.6 at a worn edge shows the bone under the chips
  function maroonM(u, v, sd, t, e) { const M = MM(), g = fb(u, v, 2.2, sd), k = (t || 1) * (0.84 + 0.22 * g); M.r = 0.24 * k; M.g = 0.1 * k; M.b = 0.19 * k; M.rg = 0.34; M.cc = 0.62;
    if (nf(u, v, 30, sd + 5) > 0.9) M.cc = 0.2; if (e > 0.55 && nf(u, v, 9, sd + 7) > 0.55) { boneM(u, v, sd + 2, 0.8); M.cc = 0.05; } }
  // tarnished gold: metal; dark in the cavities, worn bright at edges and tips (w 0..1)
  function goldM(u, v, sd, w, ao) { const M = MM(), s1 = nf(u, v, 4, sd), s2 = nf(u, v, 14, sd + 2), tn = clamp((1 - (ao == null ? 1 : ao)) * 0.8 + ss(0.6, 0.9, s1) * 0.4, 0, 1) * (1 - (w || 0) * 0.85);
    M.mt = 0.95 - tn * 0.4; M.r = 0.14; M.g = 0.1; M.b = 0.05; M.fr = lerp(0.88, 0.42, tn) * (0.85 + 0.25 * s2); M.fg = lerp(0.7, 0.3, tn) * (0.85 + 0.25 * s2); M.fb = lerp(0.36, 0.14, tn) * (0.85 + 0.25 * s2); M.rg = lerp(0.24, 0.62, tn) * (0.85 + 0.3 * s2) * (1 - (w || 0) * 0.4); }
  // bellows hide: matte dark maroon leather, creased
  function hideM(u, v, sd, t) { const M = MM(), g = fb(u, v, 3, sd), cr = Math.abs(nf(u * 0.5, v * 4, 3, sd + 3) - 0.5), k = (t || 1) * (0.8 + 0.3 * g); M.r = 0.26 * k; M.g = 0.11 * k; M.b = 0.17 * k; M.rg = 0.78; M.cc = 0.04; if (cr < 0.05) M.ao *= 0.7; }
  // drum skin: pale, fine radial fibres (a angle, r radius 0..1)
  function skinM(a, r, sd, t) { const M = MM(), f = nf(a * 26, r * 2, 1, sd), k = (t || 1) * (0.9 + 0.1 * f); M.r = 0.92 * k; M.g = 0.86 * k; M.b = 0.72 * k; M.rg = 0.66; M.cc = 0.06; if (Math.abs(f - 0.5) < 0.05) M.ao *= 0.93; if (r > 0.86) M.ao *= 0.85; }
  // near-black maroon stone: gold flecks, faint strata
  function stoneM(u, v, sd, t) { const M = MM(), g = fb(u, v, 1.9, sd), sp = nf(u, v, 34, sd + 3), k = (t || 1) * (0.78 + 0.36 * g); M.r = 0.12 * k; M.g = 0.055 * k; M.b = 0.09 * k; M.rg = 0.56; M.cc = 0.14;
    if (sp > 0.92) { M.mt = 0.8; M.fr = 0.8; M.fg = 0.62; M.fb = 0.3; M.rg = 0.3; } if (Math.abs(nf(u * 0.4, v * 2.2, 1, sd + 4) - 0.5) < 0.03) M.ao *= 0.8; }
  // a hollow throat: d 0 at its lip .. 1 deep inside: the bone wall going dark, black at the bottom, a coral light far down
  function throatM(d, sd, glow) { const M = MM(), w = 1 - ss(0, 0.75, d); M.r = 0.5 * w * w + 0.012; M.g = 0.42 * w * w + 0.005; M.b = 0.32 * w * w + 0.008; M.rg = 0.7; M.cc = 0; M.ao *= 0.35 + 0.65 * w; M.sh = 0.4 + 0.6 * w;
    if (glow) glowAdd(M, E_CORAL_D, glow * ss(0.55, 1, d) * (1 - ss(0.92, 1.05, d))); }

  /* ======================= shape helpers ======================= */
  const contact = (K, S, rx, ry, a, x, y) => K.contact(S, x || 0, y == null ? 0.03 : y, rx, ry, a);
  const R1 = s => { let x = (s * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  function inkB(K, S, col, a) { K.ink(S, col, Math.min(0.88, a * 1.75)); if (S.w * S.h > 1600) K.ink(S, col, Math.min(0.5, a * 0.8)); }
  function punch(S, k) { S.lock(); const d = S.d, n = d.length; for (let i = 0; i < n; i += 4) { if (d[i + 3] < 8) continue; for (let j = 0; j < 3; j++) { const v = d[i + j] / 255, w = v + (v - 0.5) * k; d[i + j] = w <= 0 ? 0 : w >= 1 ? 255 : w * 255; } } S.unlock(); }
  function softIn(S, x, y, r, col, a, sy) { const c = S.c; c.save(); try { c.globalCompositeOperation = 'lighter'; c.translate(x, y); if (sy) c.scale(1, sy); const q = col.map(v => Math.round(v * 255)).join(','), g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${q},${a})`); g.addColorStop(0.45, `rgba(${q},${a * 0.4})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); } finally { c.restore(); } }
  // the pipes vanish upward into the dark: the picture's top darkened toward the void from y1 (lit) up to y0 (gone)
  function fadeUp(S, x0, x1, y0, y1) { const c = S.c; c.save(); try { c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, y1, 0, y0); g.addColorStop(0, 'rgba(11,5,9,0)'); g.addColorStop(0.5, 'rgba(11,5,9,.62)'); g.addColorStop(1, 'rgba(11,5,9,1)'); c.fillStyle = g; c.fillRect(x0, y0 - 0.5, x1 - x0, y1 - y0 + 0.5); } finally { c.restore(); } }
  // a bone horn's centre line (the 2D's HORN_P), s its height, dir its facing
  const HORN_P = [[0, 0], [-0.34, -0.78], [0.42, -1.18], [0.66, -0.6]];
  const hornAt = (u, s, dir) => { const v = 1 - u, P = HORN_P, b = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u]; let x = 0, y = 0; for (let i = 0; i < 4; i++) { x += P[i][0] * b[i]; y += P[i][1] * b[i]; } return [dir * x * s, y * s]; };
  // a gold-banded socket a pipe rises from (x its middle, w its radius)
  function socket(K, S, x, w, sd, col) { K.rev(S, x, 0.02, h => w * (h < 0.05 ? 1.04 : 0.96), 0, 0.32, { mat: (u, h, ao) => { if (h > 0.2 && h < 0.27) goldM(u * 3, h * 4, sd + 1, h > 0.235 ? 0.5 : 0.1, ao); else if (col === 'bone') boneM(u * 2, h * 3, sd, 0.85); else maroonM(u * 2, h * 3, sd, 1, h > 0.29 ? 0.7 : 0); }, top: true, capMat: (cx) => maroonM(cx * 3, 0.3, sd + 2, 1.1, 0) }); S.unlock(); }
  // a flared opening (a plate, an ellipse rx x ry turned by a): a bone lip, a hollow throat falling away to the dark, coral far inside
  function mouthP(K, S, x, y, rx, ry, a, sd, n, gl) { const X = XK(), N = 24, ca = Math.cos(a || 0), sa = Math.sin(a || 0), pts = [], inn = [];
    for (let i = 0; i < N; i++) { const t = i / N * TAU, ex = Math.cos(t) * rx * 1.12, ey = Math.sin(t) * ry * 1.12; pts.push([x + ex * ca - ey * sa, y + ex * sa + ey * ca]); const ix = Math.cos(t) * rx * 0.86, iy = Math.sin(t) * ry * 0.82; inn.push([x + ix * ca - iy * sa + 0.01, y + ix * sa + iy * ca + 0.02]); }
    X.plate(K, S, pts, n || [0, 1, 0.4], Math.max(0.03, Math.min(rx, ry) * 0.3), (px, py, ao, e) => { boneM(px * 3, py * 3, sd, 1.08); if (e > 0.4) { const M = MM(); M.r *= 1.06; M.g *= 1.05; M.b *= 1.02; } }); S.unlock();
    X.plate(K, S, inn, n || [0, 1, 0.4], Math.max(0.02, Math.min(rx, ry) * 0.25), (px, py) => { const dx = px - x, dy = py - y, lx = (dx * ca + dy * sa) / (rx * 0.86), ly = (-dx * sa + dy * ca) / (ry * 0.82), d = clamp(1 - Math.hypot(lx - 0.08, ly + 0.12), 0, 1); throatM(d, sd, gl == null ? 0.16 : gl); }); S.unlock(); }
  // a tapering tube with gold bands at every 1/nb of it (t along), its material bone or maroon
  function bandedTube(K, S, pts, r0, r1, sd, mat, nb, b0) { K.tube(S, pts, r0, r1, (t, s2, ao) => { const q = md(t * (nb || 1) + (b0 || 0), 1); if (nb && q < 0.07) { goldM(t * 6, s2, sd + 3, Math.abs(s2) < 0.3 ? 0.6 : 0.1, ao); return; } if (mat === 'bone') boneM(t * 5, s2 * 0.6, sd, 1); else maroonM(t * 5, s2 * 0.6, sd, 1.05, Math.abs(s2) > 0.85 ? 0.7 : 0); }); S.unlock(); }
  // the symbols (CHO.SYMS) embossed on a surface by the 2D's own strokes, after the shading (x, y, s in tiles, squashed by sy)
  function embossP(S, x, y, s, sym, sy, a) { if (typeof CHO === 'undefined' || !CHO.emboss) return; const c = S.c; c.save(); try { c.translate(x, y); c.scale(1, sy || 1); c.globalAlpha = a == null ? 1 : a; CHO.emboss(c, 0, 0, s, sym, Math.max(0.025, s * 0.09), 'rgba(70,32,36,.62)', 'rgba(255,248,232,.78)'); } finally { c.restore(); } }

  /* ======================= the props ======================= */
  // (box: the picture's box about its feet in tiles; paint(K, S, v, L); el: its element; hp; nv: painted variants)
  const COLS = [[[0, 1.15, 7.6]], [[-0.55, 0.92, 7.2], [0.55, 1.02, 7.8]], [[-0.85, 0.72, 6.6], [0.08, 1.0, 7.9], [0.95, 0.7, 7.0]], [[-0.2, 1.25, 7.8]]];
  const colMouthY = h => -1.7 - h * 0.04;
  function archPts(d) { const R0 = 1.35, cx = d * R0, cy = -3.6, pts = []; for (let i = 0; i <= 5; i++) pts.push([0, -0.3 + (cy + 0.3) * i / 5]);
    for (let i = 1; i <= 12; i++) { const a = Math.PI - i / 12 * Math.PI; pts.push([cx + d * Math.cos(a) * R0, cy - Math.sin(a) * R0]); } for (let i = 1; i <= 3; i++) pts.push([cx + d * R0, cy + i * 0.32]); return pts; }
  function spiralPts(d) { const n = 46, cy = -4.3, pts = []; for (let i = 0; i <= 4; i++) pts.push([0, -0.3 - i / 4 * 1.25]); for (let i = 0; i <= n; i++) { const u = i / n, a = Math.PI / 2 + d * u * TAU * 1.4, r = 1.75 - u * 1.25; pts.push([Math.cos(a) * r, cy + Math.sin(a) * r]); } return pts; }
  function hornP(K, S, x0, s, dir, sd, bands, gl) { const N = 22, P = []; for (let i = 0; i <= N; i++) { const q = hornAt(i / N, s, dir); P.push([x0 + q[0], q[1]]); }
    const wAt = u => s * (0.045 + 0.075 * u + 0.11 * Math.pow(u, 6)), bs = new Set(bands || [3, 12]);
    for (let i = 0; i < N; i++) { const gold = bs.has(i); K.tube(S, [P[i], P[i + 1]], wAt(i / N), wAt((i + 1) / N), (t, s2, ao) => { if (gold) goldM(t * 3, s2, sd + i, Math.abs(s2) < 0.35 ? 0.55 : 0.1, ao); else { boneM((i + t) * 0.45, s2 * 0.5, sd, 1.02); const M = MM(); if (s2 > 0.55) { M.r *= 0.86; M.g *= 0.82; M.b *= 0.8; } const rg = md((i + t) * 0.5, 1); if (rg < 0.08) M.ao *= 0.82; } }); } S.unlock();
    const e = P[N], f = P[N - 2], ma = Math.atan2(e[1] - f[1], e[0] - f[0]), mr = wAt(1) * 1.08; mouthP(K, S, e[0], e[1], mr * 0.42, mr, ma, sd + 7, [Math.cos(ma) * 0.8, 0.5, -Math.sin(ma) * 0.8], gl);
    return { mx: e[0], my: e[1], mr }; }
  const DEF = {
    /* straight columns: one to three organ pipes rising from gold-banded sockets into the dark, each with a lipped mouth slit opening on a hollow throat */
    pipecolumn: { box: () => [-2.0, -8.6, 2.0, 0.45], el: 'wind', hp: 6, nv: 4,
      paint(K, S, v, L) { const set = COLS[v % 4], bone = v % 2 === 1, sd = 11 + v * 7;
        contact(K, S, 1.5, 0.36, 0.55);
        for (const [ox, w, h] of set) { const W = w / 2, x = ox; socket(K, S, x, W * 0.85 + 0.06, sd, bone ? 'maroon' : 'maroon');
          K.rev(S, x, -0.28, () => W, 0.28, h, { mat: (u, hh2, ao) => { const b = md(hh2 - 0.7, 1.35); if (hh2 > 1.3 && b < 0.1) { goldM(u * 3, hh2 * 3, sd + 3, Math.abs(u) < W * 0.4 ? 0.5 : 0.1, ao); return; } if (bone) boneM(u * 2, hh2 * 0.8, sd, 1.04); else maroonM(u * 2, hh2 * 0.8, sd, 1.08, 0); } }); S.unlock();
          // the mouth: a flattened lip over an arched slit, the hollow inside falling away to the dark
          const my = colMouthY(h), X = XK(), pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = Math.PI * (1 - t); pts.push([x + Math.cos(a) * W * 0.62, my + 0.28 - 0.14 - Math.sin(a) * 0.42]); } pts.push([x + W * 0.62, my + 0.28], [x - W * 0.62, my + 0.28]);
          X.plate(K, S, pts, [0, 1, 0.15], 0.04, (px, py) => { const d = clamp(1 - Math.hypot((px - x) / (W * 0.62), (py - my - 0.08) / 0.42), 0, 1); throatM(0.25 + d * 0.8, sd + 5, 0.2); }); S.unlock();
          X.plate(K, S, [[x - W * 0.72, my + 0.28], [x + W * 0.72, my + 0.28], [x + W * 0.6, my + 0.48], [x - W * 0.6, my + 0.48]], [0, 0.6, 1], 0.04, (px, py, ao, e) => { boneM(px * 4, py * 4, sd + 6, 1.15); if (e > 0.5) { const M = MM(); M.r *= 1.05; M.g *= 1.05; } }); S.unlock(); }
        inkB(K, S, INK[L], 0.4); fadeUp(S, -2, 2, -8.6, -4.4); } },
    /* low arches: a thick pipe rises, bends over and hangs its flared mouth down, its hollow open below */
    pipearch: { box: v => [-3.6, -6.0, 3.6, 0.45], el: 'wind', hp: 6, nv: 4,
      paint(K, S, v, L) { const d = v % 2 ? -1 : 1, sd = 31 + v * 9, W = 0.78, pts = archPts(d), e = pts[pts.length - 1];
        contact(K, S, 1.2, 0.34, 0.5); contact(K, S, 0.8, 0.22, 0.3, e[0]);
        socket(K, S, 0, W * 0.48 + 0.05, sd, 'maroon');
        bandedTube(K, S, pts, W / 2, W / 2 * 0.96, sd, v % 4 < 2 ? 'maroon' : 'bone', 5, 0.35);
        const X = XK(); X.disc(K, S, e[0], e[1] + 0.35, W * 0.75, W * 0.32, (dx, dy, r) => { if (r > 0.72) { boneM(dx * 3, dy * 3, sd + 3, 1.1); return; } throatM(1 - r / 0.72 * 0.85, sd + 4, 0.22); }, { bv: 0.22 }); S.unlock();
        inkB(K, S, INK[L], 0.4); fadeUp(S, -3.6, 3.6, -6.0, -4.3); } },
    /* large spirals: a pipe climbs and coils into a great spiral, its mouth open at the eye of the coil */
    pipespiral: { box: () => [-2.6, -6.9, 2.6, 0.45], el: 'wind', hp: 6, nv: 4,
      paint(K, S, v, L) { const d = v % 2 ? -1 : 1, sd = 51 + v * 11, W = 0.62, pts = spiralPts(d), mat = v % 4 < 2 ? 'maroon' : 'bone';
        contact(K, S, 1.2, 0.34, 0.5); socket(K, S, 0, W * 0.48 + 0.05, sd, 'maroon');
        bandedTube(K, S, pts.slice(0, 6), W / 2, W / 2, sd, mat, 0); bandedTube(K, S, pts.slice(5), W / 2 * 0.92, W / 2 * 0.86, sd + 1, mat, 7, 0.4);
        const e = pts[pts.length - 1], X = XK(); X.disc(K, S, e[0], e[1], W * 0.55, W * 0.55, (dx, dy, r) => { if (r > 0.7) { boneM(dx * 3, dy * 3, sd + 3, 1.1); return; } throatM(1 - r / 0.7 * 0.8, sd + 4, 0.22); }, { bv: 0.2 }); S.unlock();
        inkB(K, S, INK[L], 0.4); fadeUp(S, -2.6, 2.6, -6.9, -5.4); } },
    /* a bone horn rising from a socket, its bell flaring to the side over a hollow throat */
    bonehorn: { box: () => [-2.4, -4.4, 2.4, 0.42], el: 'wind', hp: 4, nv: 2,
      paint(K, S, v, L) { const d = v % 2 ? -1 : 1, sd = 71 + v * 5; contact(K, S, 0.8, 0.26, 0.5); socket(K, S, -d * 0.25, 0.24, sd, 'maroon'); hornP(K, S, -d * 0.25, 3.4, d, sd, [3, 12]); inkB(K, S, INK[L], 0.4); } },
    greathorn: { box: () => [-3.7, -6.6, 3.7, 0.45], el: 'wind', hp: 6, nv: 2,
      paint(K, S, v, L) { const d = v % 2 ? -1 : 1, sd = 81 + v * 5; contact(K, S, 1.1, 0.34, 0.55); socket(K, S, -d * 0.45, 0.4, sd, 'maroon'); hornP(K, S, -d * 0.45, 5.4, d, sd, [3, 9, 15]); inkB(K, S, INK[L], 0.42); } },
    /* a cluster of drums: maroon lacquered shells laced with gold, pale skins with embossed symbols */
    drumstack: { box: () => [-1.6, -2.1, 1.6, 0.45], el: 'earth', hp: 3, nv: 4,
      paint(K, S, v, L) { const sd = 91 + v * 7, set = v % 2 ? [[0.02, -0.5, 0.5], [-0.55, 0.06, 0.55], [0.58, 0.1, 0.46]] : [[0.62, -0.1, 0.44], [-0.4, 0.05, 0.66]], R = R1(93 + v);
        contact(K, S, 1.3, 0.34, 0.5);
        for (const [x, yy, r] of set) { const H = r * 1.1; contact(K, S, r * 1.15, r * 0.38, 0.4, x, yy + 0.03);
          K.rev(S, x, yy, h => r * (h > H - 0.05 ? 1.03 : 1), 0, H, { mat: (u, h, ao) => { const band = h < 0.06 || h > H - 0.08;
              if (band) { goldM(u * 3, h * 3, sd + 1, h > H - 0.04 ? 0.5 : 0.1, ao); return; }
              // (the gold lacing: a zigzag of cord round the shell between its two hoops)
              const zig = Math.abs(md(u / r * 1.6, 1) - 0.5) * 2, want = 0.08 + 0.84 * zig, hb = (h - 0.06) / (H - 0.14); if (Math.abs(hb - want) < 0.05) { goldM(u * 5, h * 5, sd + 2, 0.3, ao); return; } maroonM(u * 2, h * 2, sd, 1.05, 0); },
            top: true, capMat: (cx, h, ao, a, b, c2, ey) => { const rr = Math.hypot(cx / r, (ey || 0)); skinM(Math.atan2(ey || 0, cx / r), rr, sd + 3, 1.05); } }); S.unlock();
          embossP(S, x, yy - H, r * 0.95, Math.floor(R() * 6), 0.34, 0.9); }
        inkB(K, S, INK[L], 0.4); } },
    /* the bellows of the Breathworks: pleated maroon hide between bone boards, a bone nozzle with its little mouth */
    bellows: { box: () => [-2.1, -2.2, 2.1, 0.45], el: 'wind', hp: 4, nv: 2,
      paint(K, S, v, L) { const d = v % 2 ? -1 : 1, sd = 111 + v * 5; contact(K, S, 1.4, 0.36, 0.5);
        K.rbox(S, 0, 0, 1.1, 0.42, 0, 0.22, 0.05, (f, u, vv) => boneM(u * 2, vv * 2, sd, 0.92)); S.unlock();
        for (let i = 0; i < 5; i++) { const z0 = 0.22 + i * 0.26, w = i % 2 ? 0.88 : 1.0; K.rbox(S, 0, 0, w, 0.38, z0, z0 + 0.26, 0.1, (f, u, vv) => { hideM(u * 2, vv * 3 + i, sd + i, i % 2 ? 0.85 : 1.05); }); S.unlock(); }
        K.rbox(S, 0, 0, 1.05, 0.42, 1.52, 1.74, 0.05, (f, u, vv, ao) => { if (f === 'f' && Math.abs(u) < 0.3 && vv > 1.62) { goldM(u * 3, vv * 3, sd + 3, 0.4, ao); return; } boneM(u * 2, vv * 2, sd + 1, 1.05); }); S.unlock();
        K.tube(S, [[d * 1.0, -0.9], [d * 1.5, -0.95], [d * 1.75, -0.7]], 0.14, 0.11, (t, s2) => boneM(t * 3, s2, sd + 4, 1.05)); S.unlock();
        mouthP(K, S, d * 1.8, -0.6, 0.16, 0.1, 0, sd + 5, [d * 0.6, 0.6, -0.4], 0.2); inkB(K, S, INK[L], 0.4); } },
    /* a pressure gauge on a bone post, its face of bone in a gold bezel, a little horn on top */
    gaugepost: { box: () => [-1.0, -3.4, 1.0, 0.42], el: 'earth', hp: 3, nv: 4,
      paint(K, S, v, L) { const sd = 131 + v * 7, X = XK(); contact(K, S, 0.55, 0.2, 0.5); socket(K, S, 0, 0.32, sd, 'maroon');
        K.rev(S, 0, -0.3, () => 0.12, 0.3, 2.2, { mat: (u, h) => boneM(u * 4, h * 2, sd + 1, 1.0) }); S.unlock();
        X.disc(K, S, 0, -1.6, 0.42, 0.42, (dx, dy, r, ao) => { if (r > 0.8) { goldM(dx * 3, dy * 3, sd + 2, r > 0.93 ? 0.6 : 0.1, ao); return; } boneM(dx * 4, dy * 4, sd + 3, 1.18); const M = MM(); M.cc = 0.5; }, { bv: 0.25, dome: 0.1 }); S.unlock();
        const c = S.c; c.save(); try { const k = 0.25 + (v % 4) * 0.18, cx = 0, cy = -1.6, rr = 0.42; c.lineCap = 'round'; c.strokeStyle = 'rgba(218,143,134,.85)'; c.lineWidth = rr * 0.12; c.beginPath(); c.arc(cx, cy, rr * 0.62, Math.PI * 0.8, Math.PI * 0.8 + Math.PI * 1.4 * k); c.stroke();
          c.strokeStyle = 'rgba(60,40,30,.6)'; c.lineWidth = 0.018; for (let i = 0; i <= 6; i++) { const a = Math.PI * 0.8 + i / 6 * Math.PI * 1.4; c.beginPath(); c.moveTo(cx + Math.cos(a) * rr * 0.72, cy + Math.sin(a) * rr * 0.72); c.lineTo(cx + Math.cos(a) * rr * 0.52, cy + Math.sin(a) * rr * 0.52); c.stroke(); }
          if (typeof CHO !== 'undefined' && CHO.symbol) CHO.symbol(c, cx, cy + rr * 0.3, rr * 0.48, v % 6, 'rgba(107,85,48,.8)', 0.03);
          const a = Math.PI * 0.8 + Math.PI * 1.4 * k; c.strokeStyle = '#341C2F'; c.lineWidth = rr * 0.09; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * rr * 0.66, cy + Math.sin(a) * rr * 0.66); c.stroke(); c.fillStyle = '#6B5530'; c.beginPath(); c.arc(cx, cy, rr * 0.11, 0, TAU); c.fill(); } finally { c.restore(); }
        hornP(K, S, -0.05, 1.0, v % 2 ? -1 : 1, sd + 4, [3]); inkB(K, S, INK[L], 0.4); } },
    /* a bone conduit lying on the floor between two lacquered clamps */
    conduit: { box: () => [-1.8, -1.0, 1.8, 0.42], el: 'earth', hp: 3, nv: 2,
      paint(K, S, v, L) { const sd = 151 + v * 5, pts = []; for (let i = 0; i <= 10; i++) pts.push([-1.4 + i / 10 * 2.8, -0.42 - Math.sin(i / 10 * Math.PI) * 0.12]); contact(K, S, 1.5, 0.3, 0.5);
        bandedTube(K, S, pts, 0.31, 0.31, sd, 'bone', 3, 0.15);
        for (const sx of [-1, 1]) { K.rbox(S, sx * 1.25, 0, 0.13, 0.36, 0, 0.5, 0.04, (f, u, vv, ao) => { if (vv > 0.36 && vv < 0.44) goldM(u * 4, vv * 4, sd + 2, 0.4, ao); else maroonM(u * 3, vv * 3, sd + 1, 1.1, 0); }); S.unlock(); }
        inkB(K, S, INK[L], 0.4); } },
    /* a bone bell hung from a gold-and-maroon frame: a dark mouth under its gold rim, a bone clapper */
    bellframe: { box: () => [-1.4, -4.6, 1.4, 0.42], el: 'wind', hp: 4, nv: 4,
      paint(K, S, v, L) { const sd = 171 + v * 7, bs = 1.9 + (v % 3) * 0.15, X = XK(); contact(K, S, 1.1, 0.3, 0.5);
        for (const sx of [-1, 1]) { K.rev(S, sx * 0.85, 0.02, h => h < 0.4 ? 0.13 : 0.09, 0, 3.9, { mat: (u, h, ao) => { if (h < 0.4 && h > 0.28) goldM(u * 3, h * 3, sd, 0.3, ao); else maroonM(u * 3, h, sd + 1, 1.05, 0); }, top: true, capMat: cx => goldM(cx * 3, 0, sd + 2, 0.5, 1) }); S.unlock(); }
        K.tube(S, [[-1.15, -3.85], [-0.6, -4.12], [0, -4.2], [0.6, -4.12], [1.15, -3.85]], 0.09, 0.09, (t, s2, ao) => goldM(t * 6, s2, sd + 3, Math.abs(s2) < 0.3 ? 0.6 : 0.15, ao)); S.unlock();
        const top = -3.8, w0 = bs * 0.2, w1 = bs * 0.46, hb = bs * 0.82;
        K.tube(S, [[0, top - 0.1], [0, top + 0.08]], 0.05, 0.05, (t, s2, ao) => goldM(t, s2, sd + 4, 0.4, ao)); S.unlock();
        K.rev(S, 0, top + hb, h => lerp(w1, w0, Math.pow(ss(0, 1, h / hb), 0.7)), 0, hb, { mat: (u, h, ao) => { const b = h / hb; if (b < 0.12) { goldM(u * 4, h * 4, sd + 5, b < 0.04 ? 0.6 : 0.2, ao); return; } boneM(u * 2.4, h * 2, sd + 6, 1.06); if (Math.abs(b - 0.3) < 0.03) MM().ao *= 0.8; }, top: true, capMat: cx => goldM(cx * 3, 0, sd + 7, 0.3, 1) }); S.unlock();
        X.disc(K, S, 0, top + hb, w1 * 0.88, w1 * 0.88 * 0.34, (dx, dy, r) => throatM(clamp(1 - r, 0, 1), sd + 8, 0.12), { bv: 0.1 }); S.unlock();
        K.ball(S, 0.02, top + hb + 0.14, 0.08, 0.08, (dx, dy) => boneM(dx * 3, dy * 3, sd + 9, 1.15)); S.unlock();
        inkB(K, S, INK[L], 0.42); } },
    /* a giant tuning fork of tarnished gold on a bone foot */
    tuningfork: { box: () => [-1.0, -4.6, 1.0, 0.42], el: 'earth', hp: 4, nv: 2,
      paint(K, S, v, L) { const sd = 191 + v * 5; contact(K, S, 0.6, 0.22, 0.5); socket(K, S, 0, 0.4, sd, 'bone');
        K.tube(S, [[0, -0.3], [0, -1.6]], 0.1, 0.1, (t, s2, ao) => goldM(t * 3, s2, sd + 1, Math.abs(s2) < 0.3 ? 0.4 : 0.1, ao)); S.unlock();
        const U = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); U.push([-Math.cos(a) * 0.33, -1.85 + Math.sin(a) * 0.3]); }
        K.tube(S, [[-0.33, -4.3], [-0.33, -1.9]].concat(U.slice(1, 10), [[0.33, -1.9], [0.33, -4.3]]), 0.11, 0.11, (t, s2, ao) => goldM(t * 9, s2, sd + 2, (Math.abs(s2) < 0.3 ? 0.35 : 0.05) + (t < 0.04 || t > 0.96 ? 0.6 : 0), ao)); S.unlock();
        inkB(K, S, INK[L], 0.4); softIn(S, 0, -3.6, 0.7, E_CORAL, 0.08); } },
  };
  /* ---- small painted floor features (scattered in the floors) ---- */
  const FEAT = {
    fchip: { box: () => [-0.38, -0.24, 0.38, 0.14], nv: 3, paint(K, S, v, L) { const R = R1(801 + v * 7); for (let i = 0; i < 5; i++) { const x = (R() - 0.5) * 0.5, y = -0.02 - R() * 0.1, r = 0.03 + R() * 0.04; contact(K, S, r * 1.4, r * 0.5, 0.25, x, y + r * 0.6); K.ball(S, x, y, r * 1.6, r * 0.8, (dx, dy) => boneM(dx * 3 + i, dy * 3, 803 + i, 1.1)); } S.unlock(); K.ink(S, INK[L], 0.25); } },
    fring: { box: () => [-0.46, -0.22, 0.46, 0.22], nv: 2, flat: 1, paint(K, S, v, L) { for (const rr of v ? [0.36, 0.2] : [0.36]) { const pts = []; for (let i = 0; i <= 32; i++) { const a = i / 32 * TAU; pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.4]); } K.tube(S, pts, 0.022, 0.022, (t, s2, ao) => goldM(t * 9, s2, 821, s2 < -0.3 ? 0.6 : 0.2, ao)); } S.unlock(); } },
    fbolt: { box: () => [-0.34, -0.2, 0.34, 0.14], nv: 3, paint(K, S, v, L) { const R = R1(841 + v * 5); for (let i = 0; i < 4; i++) { const x = (R() - 0.5) * 0.44, y = -0.02 - R() * 0.1, r = 0.035 + R() * 0.02; contact(K, S, r * 1.3, r * 0.5, 0.3, x, y + r * 0.5); K.ball(S, x, y, r, r * 0.8, (dx, dy, ao) => goldM(dx * 4, dy * 4, 843 + i, 0.3, 0.8)); } S.unlock(); K.ink(S, INK[L], 0.3); } },
    fleaf: { box: () => [-0.4, -0.2, 0.4, 0.16], nv: 3, paint(K, S, v, L) { const X = XK(), R = R1(861 + v * 9); for (let i = 0; i < 3; i++) { const x = (R() - 0.5) * 0.5, y = -0.02 - R() * 0.08, w = 0.06 + R() * 0.07; X.plate(K, S, [[x - w, y], [x - w * 0.2, y - w * 0.6], [x + w, y - w * 0.3], [x + w * 0.4, y + w * 0.4]], [0.1, 0.5, 1], 0.015, (px, py, ao) => goldM(px * 6, py * 6, 863 + i, 0.5, ao)); } S.unlock(); K.ink(S, INK[L], 0.22); } } };

  for (const k in FEAT) DEF[k] = Object.assign({ el: 'earth', hp: 1 }, FEAT[k]);
  const FEATS = { scorehall: [['fchip', 0.05], ['fring', 0.025]], breathworks: [['fbolt', 0.06], ['fchip', 0.03]], resonance: [['fleaf', 0.06], ['fchip', 0.025]] };
  function features(c, X, Y, T, x, y, bio, L) { const r = hh(x, y, 851); let acc = 0; for (const [k, p] of FEATS[bio] || []) { acc += p; if (r >= acc) continue; const D = DEF[k], nv = D.nv || 2, v = Math.floor(hh(x, y, 853) * nv);
      const b = D.box(v), fx = 0.12 - b[0] + (0.76 + b[0] - b[2]) * hh(x, y, 855), fy = 0.12 - b[1] + (0.76 + b[1] - b[3]) * hh(x, y, 857), P = Math.max(8, Math.min(CAP, Math.round(T * kOf(c)))), s = sprite(k, v, BASE && P <= BASE * 1.1 && P >= BASE * 0.5 ? BASE : P, true, L); if (!s) return;
      const q = T / s.P; c.save(); c.translate(X + fx * T, Y + fy * T); if (hh(x, y, 859) < 0.5) c.scale(-1, 1); c.drawImage(s.cv, -s.ax * q, -s.ay * q, s.cv.width * q, s.cv.height * q); c.restore(); STATS.feats++; return; } }
  const KINDS = ['pipecolumn', 'pipearch', 'pipespiral', 'bonehorn', 'greathorn', 'drumstack', 'bellows', 'gaugepost', 'conduit', 'bellframe', 'tuningfork'];
  const NV = k => DEF[k].nv || 2;
  const vOf = (k, v) => ({ pv: md(v | 0, NV(k)), flip: false });

  /* ======================= the cache and the drawing ======================= */
  const CACHE = new Map(); let BASE = 0, budT = 0, budMs = 0; const CAP = 80, TCAP = 96;
  function paint(name, v, P, L) { const B = BP(); if (!B) return null; const K = B.kit, D = DEF[name]; if (!D) return null; const b = D.box(v), t0 = now(); let S = null;
    try { KK = K; S = K.surface(b[0], b[1], b[2], b[3], P); lit(K, L, () => { D.paint(K, S, v, L); S.unlock(); }); if (!D.flat) punch(S, name.charAt(0) === 'f' ? 0.08 : 0.14); } catch (e) { if (typeof console !== 'undefined') console.warn('CHO_PROPS', name, e); if (S) S.cv.width = S.cv.height = 1; return null; }
    const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1;
    const ms = now() - t0; STATS.painted++; STATS.paintMs += ms; budMs += ms; return { cv, ax: S.ax, ay: S.ay, P }; }
  function sprite(name, v, P, force, L) { if (!DEF[name] || !BP()) return null; L = L || 'sco'; P = Math.max(8, Math.min(CAP, Math.round(P || BASE || 48))); const key = name + '|' + v + '|' + L + '|' + P; let s = CACHE.get(key); if (s) return s;
    const t = now(); if (t - budT > 30) { budT = t; budMs = 0; } if (!force && budMs > 12) return null;
    s = paint(name, v, P, L); if (s) { if (CACHE.size > 200) release(true); CACHE.set(key, s); } return s; }
  const qP = P => Math.max(8, Math.round(Math.exp(Math.round(Math.log(P) * 10) / 10)));
  function pic(c, name, v, T, L, sc) { let P = Math.min(CAP, qP(T * (sc || 1) * kOf(c) * DRAWK.world)); if (BASE && P <= BASE * 1.1 && P >= BASE * 0.5) P = BASE;
    let s = sprite(name, v, P, false, L); if (!s) { const pre = name + '|' + v + '|' + L + '|'; for (const [k, s2] of CACHE) if (k.startsWith(pre)) { s = s2; break; } } if (!s) STATS.misses++; return s; }
  const put = (c, s, Xs, Ys, T, sx, sy, rot) => { const f = T / s.P; c.save(); c.translate(Xs, Ys); if (rot) c.rotate(rot); if ((sx || 1) !== 1 || (sy || 1) !== 1) c.scale(sx || 1, sy || 1); c.drawImage(s.cv, -s.ax * f, -s.ay * f, s.cv.width * f, s.cv.height * f); c.restore(); STATS.draws++; };
  // a piece of a trial or a prop at a screen spot (its feet), T the tile in px: false when it could not be drawn (the caller draws its old 2D)
  function piece(c, name, v, Xs, Ys, T, o) { if (off() || !DEF[name]) return false; o = o || {}; const L = o.L || (LIVE && LIVE.L) || 'sco', s = pic(c, name, v, T * (o.s || 1), L) || sprite(name, v, BASE || qP(T * (o.s || 1) * kOf(c)), true, L); if (!s) return false;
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
  /* ---- the floors (x, y in tiles inside the FN-square; mode 0 the height, 1 the material) ---- */
  // the Silent Score: pale bone plates two tiles square, bevelled seams, gold rivets at their corners; staff lines engraved across some,
  // a note on a line now and then, pits and age stains
  function scoFloor(x, y, mode) { const px = md(x, 2), py = md(y, 2), ci = Math.floor(x / 2), cj = Math.floor(y / 2), id = hh(md(ci, 3), md(cj, 3), 211), sm = Math.min(px, 2 - px, py, 2 - py), seam = ss(0.05, 0.0, sm), bev = ss(0.14, 0.04, sm) * (1 - seam);
    const staff = id < 0.42, fy = py - 0.55, line = staff && fy > 0 && fy < 0.9 ? Math.max(0, 1 - Math.abs(md(fy, 0.2) - 0.1) / 0.022) * ss(0.1, 0.25, px) * ss(1.9, 1.75, px) : 0;
    const nx0 = 0.5 + id * 2.0, note = staff && id < 0.24 ? clamp(1 - Math.hypot((px - nx0) / 0.13, (py - 0.95) / 0.095), 0, 1) : 0;
    const rv = Math.hypot(Math.min(px, 2 - px) - 0.16, Math.min(py, 2 - py) - 0.16), rivet = clamp(1 - rv / 0.065, 0, 1);
    const h = -0.03 * seam - 0.012 * bev - 0.008 * line - 0.01 * ss(0, 0.5, note) + 0.02 * Math.sqrt(rivet) + 0.004 * wn(x, y, 7, 213);
    if (!mode) return h; const M = GK.M;
    if (rivet > 0.02) { goldM(x * 9, y * 9, 215, rivet > 0.6 ? 0.6 : 0.2, 0.9); return h; }
    boneM(x * 1.3, y * 1.3 + id * 7, 217, 1.06 + 0.06 * (id - 0.5)); M.rg = 0.5; M.cc = 0.18;
    if (seam > 0.1) { M.r *= 0.55; M.g *= 0.45; M.b *= 0.42; M.ao *= 0.6; } else if (bev > 0.3) M.ao *= 0.92;
    if (line > 0.2 || note > 0.4) { M.r *= 0.62; M.g *= 0.52; M.b *= 0.42; M.cc = 0.05; }
    if (wn(x, y, 0.5, 219) > 0.7) { M.r *= 1.02; M.g *= 0.94; M.b *= 0.92; }
    return h; }
  // the Breathworks: riveted maroon plates a tile square, a row of gold rivets round each, a grate over the dark breath now and then,
  // a bone seam (a buried conduit) across some
  function brwFloor(x, y, mode) { const px = md(x, 1), py = md(y, 1), ci = Math.floor(x), cj = Math.floor(y), id = hh(md(ci, 6), md(cj, 6), 311), sm = Math.min(px, 1 - px, py, 1 - py), seam = ss(0.035, 0.0, sm), bev = ss(0.09, 0.03, sm) * (1 - seam);
    const grate = id < 0.12 && px > 0.18 && px < 0.82 && py > 0.2 && py < 0.8, slot = grate && md(px - 0.18, 0.16) < 0.08, rimG = grate ? 0 : 0;
    let rivet = 0; if (!grate) for (const [u, v] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88], [0.5, 0.1], [0.5, 0.9]]) rivet = Math.max(rivet, clamp(1 - Math.hypot(px - u, py - v) / 0.05, 0, 1));
    const bs = id > 0.82 && Math.abs(py - 0.5) < 0.07;
    const h = -0.03 * seam - 0.01 * bev + 0.016 * Math.sqrt(rivet) - (slot ? 0.04 : 0) + (bs ? 0.012 * Math.cos((py - 0.5) / 0.07 * 1.57) : 0) + 0.003 * wn(x, y, 9, 313) + rimG;
    if (!mode) return h; const M = GK.M;
    if (rivet > 0.02) { goldM(x * 9, y * 9, 315, rivet > 0.6 ? 0.5 : 0.15, 0.9); return h; }
    if (slot) { M.r = 0.025; M.g = 0.01; M.b = 0.02; M.rg = 0.9; M.ao = 0.4; glowAdd(M, E_CORAL_D, 0.12 * ss(0.3, 0.7, py)); return h; }
    if (grate) { goldM(x * 6, y * 6, 317, 0.2, 0.8); return h; }
    if (bs) { boneM(x * 3, y * 6, 319, 1.0); return h; }
    maroonM(x * 1.4, y * 1.4 + id * 5, 321, 1.0 + 0.1 * (id - 0.5), bev > 0.5 ? 0.62 : 0); M.cc = 0.4;
    if (seam > 0.1) { M.r *= 0.4; M.g *= 0.4; M.b *= 0.4; M.ao *= 0.5; }
    return h; }
  // the Resonating Depths: near-black maroon stone in broad slabs three tiles square, inlaid arcs of gold leaf (a struck note's ripples),
  // fine cracks, gold flecks
  function resFloor(x, y, mode) { const px = md(x, 3), py = md(y, 3), ci = Math.floor(x / 3), cj = Math.floor(y / 3), id = hh(md(ci, 2), md(cj, 2), 411), sm = Math.min(px, 3 - px, py, 3 - py), seam = ss(0.04, 0.0, sm);
    const cx = (ci + 0.2 + 0.6 * id) * 3, cy = (cj + 0.3 + 0.4 * hh(md(ci, 2), md(cj, 2), 413)) * 3; let arc = 0; if (id < 0.6) { const d = Math.hypot(x - cx, y - cy); for (const rr of [0.7, 1.25, 1.8]) arc = Math.max(arc, clamp(1 - Math.abs(d - rr) / 0.035, 0, 1)); }
    const ck = Math.abs(wn(x * 0.7 + wn(x, y, 1, 415) * 0.6, y * 0.7, 2, 417) - 0.5) < 0.012;
    const h = -0.03 * seam + 0.004 * arc - (ck ? 0.01 : 0) + 0.004 * wn(x, y, 6, 419);
    if (!mode) return h; const M = GK.M;
    if (arc > 0.2) { goldM(x * 8, y * 8, 421, 0.4, 0.9); return h; }
    stoneM(x * 1.4, y * 1.4, 423, 1.1); if (seam > 0.1) M.ao *= 0.45; if (ck) M.ao *= 0.6; return h; }
  // the walls' faces: the instrument's inside, maroon ribs of bone every two tiles and a gold string course
  function bank(L) { return (x, y, mode) => { const M = GK.M, rib = Math.abs(md(x, 2) - 1) < 0.17, course = Math.abs(y - 0.16) < 0.025;
    const h = (rib ? 0.02 * Math.cos((md(x, 2) - 1) / 0.17 * 1.57) : 0) + (course ? 0.01 : 0) + 0.004 * wn(x, y, 5, 511); if (!mode) return h;
    if (course) { goldM(x * 5, y * 5, 513, 0.35, 0.9); return h; } if (rib) { boneM(x * 3, y * 6, 515, 0.95); return h; }
    if (L === 'res') stoneM(x * 2, y * 3, 517, 1); else maroonM(x * 2, y * 3, 517, L === 'brw' ? 0.95 : 1.05, 0); M.ao *= 0.75 + 0.25 * ss(0.5, 0.1, y); return h; }; }
  function roof(L) { return (x, y, mode) => { const h = 0.006 * wn(x, y, 3, 521); if (!mode) return h; if (L === 'res') stoneM(x * 2, y * 2, 523, 0.8); else maroonM(x * 2, y * 2, 523, 0.8, 0); return h; }; }
  // a plate's rim over the dark: its lacquered edge, a gold band under the lip, the plate's underside falling away into the void
  function cliff(L) { return (x, y, mode) => { const M = GK.M, lip = y < 0.08, band = Math.abs(y - 0.16) < 0.035, fall = ss(0.3, 1.1, y);
    const h = (lip ? 0.01 : 0) + (band ? 0.008 : 0) + 0.006 * wn(x, y, 6, 541); if (!mode) return h;
    if (band) { goldM(x * 5, y * 5, 543, 0.4, 0.9); return h; }
    if (L === 'sco' && y < 0.3) boneM(x * 2, y * 3, 545, 0.92); else if (L === 'res') stoneM(x * 2, y * 3, 545, 1); else maroonM(x * 2, y * 3, 545, 1, 0);
    M.r *= 1 - fall * 0.94; M.g *= 1 - fall * 0.95; M.b *= 1 - fall * 0.94; M.ao *= 1 - fall * 0.8; M.cc *= 1 - fall; FA = 1 - ss(0.85, 1.22, y); return h; }; }
  // a bridge: maroon lacquered planks across the span, gold rails along both sides, bone pegs
  function bridge(L) { return (x, y, mode) => { const M = GK.M, fx = md(x, 1 / 3), rail = (y > 0.08 && y < 0.17) || (y > 0.83 && y < 0.92), joint = ss(0.02, 0.005, Math.min(fx, 1 / 3 - fx)), edge = y < 0.08 || y > 0.92, peg = !rail && !edge && md(x, 2) < 1 && Math.hypot(md(x, 1) - 0.5, Math.min(Math.abs(y - 0.22), Math.abs(y - 0.78))) < 0.05;
    const h = rail ? 0.03 : edge ? -0.01 : 0.02 - 0.012 * joint + (peg ? 0.01 : 0) + 0.003 * wn(x, y, 9, 561); if (!mode) return h;
    if (rail) { goldM(x * 4, y * 8, 563, y < 0.11 || (y > 0.83 && y < 0.86) ? 0.5 : 0.15, 0.9); return h; }
    if (edge) { maroonM(x * 3, y * 3, 565, 0.5, 0); M.ao *= 0.6; return h; }
    if (peg) { boneM(x * 6, y * 6, 567, 1.1); return h; }
    maroonM(x * 0.8, y * 3 + Math.floor(x * 3) * 0.37, 569, 1.12, 0); if (joint > 0.4) { M.ao *= 0.55; } return h; }; }
  function under(L) { return (x, y, mode) => { const M = GK.M; if (y > 0.34) { FA = 0; return 0; } const h = 0.01 * wn(x, y, 6, 571); if (!mode) return h; FA = ss(0.34, 0.16, y); maroonM(x * 2, y * 3, 573, 0.6, 0); M.ao *= 0.8 - 0.4 * ss(0.05, 0.3, y); return h; }; }
  const TDEF = {};
  for (const L of ['sco', 'brw', 'res']) {
    TDEF['floor:' + L] = { w: FN, h: FN, L, fn: () => (L === 'sco' ? scoFloor : L === 'brw' ? brwFloor : resFloor), o: { wrap: true, wrapY: true, bump: 2.0 } };
    TDEF['bank:' + L] = { w: WN, h: 0.55, L, fn: () => bank(L), o: { wrap: true, face: true, bump: 2.2 } };
    TDEF['roof:' + L] = { w: WN, h: WN, L, fn: () => roof(L), o: { wrap: true, wrapY: true, bump: 1.4 } };
    TDEF['cliff:' + L] = { w: WN, h: 1.25, L, fn: () => cliff(L), o: { wrap: true, face: true, bump: 2.0 } };
    TDEF['bridge:' + L] = { w: WN, h: 1, L, fn: () => bridge(L), o: { wrap: true, bump: 1.6 } };
    TDEF['bunder:' + L] = { w: WN, h: 0.4, L, fn: () => under(L), o: { wrap: true, face: true } };
    // (the arenas' floor grain: the land's material without its plates, laid over a fight's own floor, 20zy4)
    TDEF['grain:' + L] = { w: FN, h: FN, L, fn: () => (x, y, mode) => { if (!mode) return 0.004 * wn(x, y, 6, 601) + 0.002 * wn(x, y, 14, 603); if (L === 'sco') boneM(x * 1.3, y * 1.3, 605, 1.0); else if (L === 'brw') maroonM(x, y, 605, 1.1, 0); else stoneM(x, y, 605, 1.2); return 0; }, o: { wrap: true, wrapY: true, bump: 2 } }; }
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
    const t0 = now(), K = B.kit; let cv = null; try { GK = K; KK = K; DOM = D.w; litT(K, D.L, () => { const F = fieldBegin(K, D.w, D.h, P, D.fn(), D.o); F.heights(0, F.Hh); F.shade(0, F.Hh); cv = F.finish(); }); } catch (e) { if (typeof console !== 'undefined') console.warn('CHO_PROPS tex', name, e); cv = null; } GK = null;
    if (!cv || !texOK(name, cv)) return null; t = { cv, P }; TEX.set(key, t); STATS.tex++; STATS.texMs += now() - t0; return t; }
  const EMPTY = {};
  const texOK = (name, cv) => { if (!/^(floor|roof|bank)/.test(name)) return true; try { const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data; if (d[3] > 0) return true; } catch (e) { return true; } STATS.empty++; EMPTY[name] = (EMPTY[name] || 0) + 1; return EMPTY[name] > 2; };

  /* ======================= the lands: each biome's own floor, walls, wall tops, cliffs, bridges ======================= */
  // world-space washes: soft pools of the pipes' coral breath and of the cavern's dark laid over the plates
  const WASH = { scorehall: [['246,189,178', 0.07, 0.2], ['52,28,47', 0.08, 0.42]], breathworks: [['246,189,178', 0.08, 0.26], ['20,6,14', 0.12, 0.5]], resonance: [['212,185,120', 0.05, 0.16], ['218,143,134', 0.05, 0.3], ['4,1,3', 0.18, 0.62]] };
  const EDGE = { scorehall: ['29,14,26', 0.4], breathworks: ['14,5,11', 0.5], resonance: ['4,1,3', 0.62] };
  function washes(c, X, Y, T, x, y, list) { const G = 3.4;
    for (let gy = Math.floor((y - 3) / G); gy <= Math.floor((y + 4) / G); gy++) for (let gx = Math.floor((x - 3) / G); gx <= Math.floor((x + 4) / G); gx++) { const kind = hh(gx, gy, 141); let col = null, a = 0;
      for (const [cc, aa, upto] of list) if (kind < upto) { col = cc; a = aa * (0.7 + 0.6 * hh(gx, gy, 143)); break; } if (!col) continue;
      const cx = (gx + hh(gx, gy, 153)) * G, cy = (gy + hh(gx, gy, 159)) * G, rr = 1 + hh(gx, gy, 161) * 1.9; if (cx + rr < x || cx - rr > x + 1 || cy + rr * 0.8 < y || cy - rr * 0.8 > y + 1) continue;
      const px = X + (cx - x) * T, py = Y + (cy - y) * T; c.save(); c.translate(px, py); c.scale(1, 0.75); const g = c.createRadialGradient(0, 0, 0, 0, 0, rr * T); g.addColorStop(0, `rgba(${col},${a.toFixed(3)})`); g.addColorStop(0.6, `rgba(${col},${(a * 0.5).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rr * T, 0, TAU); c.fill(); c.restore(); } }
  function landFloor(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, h, h2, x, y, lw, gN, gS, gW, gE, isWall) { const t = tex('floor:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.save(); try { c.beginPath(); c.rect(X, Y, T, T); c.clip();
    c.drawImage(t.cv, md(x, FN) * P, md(y, FN) * P, P, P, X, Y, T + 0.02, T + 0.02); STATS.land++;
    features(c, X, Y, T, x, y, bio, L);
    washes(c, X, Y, T, x, y, WASH[bio]);
    const ec = EDGE[bio][0], ea = EDGE[bio][1];
    // (no shade under a 'wall' to the north: a prop's tile counts as one, and the plates float with few true walls: it left dark squares by the props)
    const side = (x0, y0, x1, y1, w, hh2) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(${ec},${ea})`); g.addColorStop(0.5, `rgba(${ec},${ea * 0.26})`); g.addColorStop(1, `rgba(${ec},0)`); c.fillStyle = g; c.fillRect(Math.min(x0, x1), Math.min(y0, y1), w, hh2); };
    if (gN) side(X, Y, X, Y + T * 0.5, T, T * 0.5); if (gS) side(X, Y + T, X, Y + T * 0.55, T, T * 0.45); if (gW) side(X, Y, X + T * 0.45, Y, T * 0.45, T); if (gE) side(X + T, Y, X + T * 0.55, Y, T * 0.45, T);
    // (the plate's rim over the dark keeps a soft gold line of light, as the 2D's bevel did: never a hard line)
    const bw = T * 0.12, a0 = bio === 'resonance' ? 0.26 : 0.2, band = (x0, y0, x1, y1, rx, ry, rw, rh) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(212,185,120,${a0})`); g.addColorStop(1, 'rgba(212,185,120,0)'); c.fillStyle = g; c.fillRect(rx, ry, rw, rh); };
    if (gN) band(0, Y, 0, Y + bw, X, Y, T, bw); if (gW) band(X, 0, X + bw, 0, X, Y, bw, T); if (gE) band(X + T, 0, X + T - bw, 0, X + T - bw, Y, bw, T);
    } finally { c.restore(); } }; }
  function landWall(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, H, h, x) { const t = tex('bank:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, WN) * P, 0, P, t.cv.height, X, Y, T + 0.5, H);
    const g = c.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, `rgba(${EDGE[bio][0]},.45)`); g.addColorStop(0.25, `rgba(${EDGE[bio][0]},0)`); g.addColorStop(1, `rgba(${EDGE[bio][0]},.3)`); c.fillStyle = g; c.fillRect(X, Y, T + 0.5, H); }; }
  function landRoof(bio) { const L = BIO_L[bio]; return function (c, X, Y, T, x, y, isWall) { const t = tex('roof:' + L, Math.round(T * kOf(c))), P = t ? t.P : 0; if (!t) return;
    c.drawImage(t.cv, md(x, WN) * P, md(y, WN) * P, P, P, X, Y, T + 0.5, T + 0.5);
    if (!isWall(x, y + 1)) { c.fillStyle = 'rgba(212,185,120,.4)'; c.fillRect(X, Y + T * 0.9, T + 0.5, Math.max(1, T * 0.06)); }
    if (!isWall(x - 1, y)) { c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(X, Y, Math.max(1, T * 0.05), T); } if (!isWall(x + 1, y)) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X + T * 0.94, Y, T * 0.06, T); } }; }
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
  const FLOORC = { scorehall: ['#CFBF9C', '#C8B895', '#D5C6A4'], breathworks: ['#4D2C43', '#48283F', '#53304A'], resonance: ['#2E1A2A', '#2A1726', '#33202F'] };
  function install() { if (typeof DunWorld === 'undefined' || !DunWorld.PROPS) return; const PR = DunWorld.PROPS, EXT = (HAS_W && (window.PROP_EXT = window.PROP_EXT || {})) || {};
    for (const k of KINDS) { if (PR[k] && PR[k].__chop) continue; const old = OLD[k] = PR[k] || function () {};
      const f = function (c, P, v, B) { const L = LOF(B) || (FORCE_L && !off() ? FORCE_L : null); if (!L || off()) return old.apply(this, arguments); const q = vOf(k, v), s = sprite(k, q.pv, Math.max(8, Math.min(CAP, Math.round(P))), true, L); if (!s) return old.apply(this, arguments);
        const r = P / s.P; c.save(); if (q.flip) c.scale(-1, 1); c.drawImage(s.cv, -s.ax * r, -s.ay * r, s.cv.width * r, s.cv.height * r); c.restore(); };
      f.__chop = 1; PR[k] = f;
      let b = [0, 0, 0, 0]; for (let v = 0; v < NV(k); v++) { const q = DEF[k].box(v); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; }
      const E = EXT[k] || [2.4, 2.9]; EXT[k] = [Math.max(E[0], Math.max(-b[0], b[2]) * 2 - 1.6 + 0.1), Math.max(E[1], -b[1] - 0.25 + 0.1)]; }
    if (typeof BREAK_FX !== 'undefined' && BREAK_FX.KIND) for (const k of KINDS) BREAK_FX.KIND[k] = Object.assign({}, BREAK_FX.KIND[k] || {}, MAT[k]);
    if (typeof PROP_EL !== 'undefined') for (const k of KINDS) PROP_EL[k] = DEF[k].el;
    // (the 2D's floor decals (staff lines, gold rings, coral dust, bone chips, rests) are in the painted floors now: none laid over them twice)
    if (typeof DECALS !== 'undefined') for (const bio of ['scorehall', 'breathworks', 'resonance']) { const d0 = Object.getOwnPropertyDescriptor(DECALS, bio); if (d0 && d0.get) continue; const was = DECALS[bio]; try { Object.defineProperty(DECALS, bio, { configurable: true, enumerable: true, get: () => (BP() ? [] : was), set: () => {} }); } catch (e) {} }
    for (const bio of ['scorehall', 'breathworks', 'resonance']) { const B = typeof BIOMES !== 'undefined' && BIOMES[bio]; if (!B || B.__chop) continue; B.__chop = 1;
      const fns = { floorFn: landFloor(bio), wallFn: landWall(bio), roofFn: landRoof(bio), cliffTint: landCliff(bio), bridgeFn: landBridge(bio), bridgeEdge: landBridgeEdge(bio), floorUnder: true };
      { let oldF = B.floor; const F2 = FLOORC[bio]; Object.defineProperty(B, 'floor', { configurable: true, enumerable: true, get: () => (BP() ? F2 : oldF), set: v2 => { oldF = v2; } }); }
      for (const n in fns) { OLD[bio + ':' + n] = B[n]; Object.defineProperty(B, n, { configurable: true, enumerable: true, get: () => (BP() ? fns[n] : OLD[bio + ':' + n]), set: v2 => { OLD[bio + ':' + n] = v2; } }); } } }
  // what BREAK_FX breaks each picture into
  const MAT = { pipecolumn: { mat: 'pottery' }, pipearch: { mat: 'pottery' }, pipespiral: { mat: 'pottery' }, bonehorn: { mat: 'pottery' }, greathorn: { mat: 'pottery' }, drumstack: { mat: 'wood' }, bellows: { mat: 'wood' },
    gaugepost: { mat: 'iron', mix: 'pottery' }, conduit: { mat: 'pottery' }, bellframe: { mat: 'iron', mix: 'pottery' }, tuningfork: { mat: 'iron' } };
  for (const k in MAT) Object.assign(MAT[k], { size: 1.3, quiet: true });
  let FORCE_L = null;   // (a fight's arena: its props drawn in its land's light, 20zy3b sets it while it paints them)
  install();

  /* ======================= release, warm-up ======================= */
  function release(keepTex) { CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); STATS.released += CACHE.size; CACHE.clear(); if (!keepTex) { BURSTS.length = 0; TEX.forEach(t => { if (t && t.cv) t.cv.width = t.cv.height = 1; }); TEX.clear(); BASE = 0; TBASE = 0; } }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__chop) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; QL.length = 0; QO.length = 0; FORCE_L = null; } }; for (const k in od) f[k] = od[k]; f.__chop = 1; DunWorld.dropProps = f; } catch (e) {} }
  hookRelease();
  const PIECES_OF = [];   // [stage name pattern, [[name, v, L], ...]] (the trials' and arenas' pieces; 20zy3b)
  const EXTRA = [];        // [[name, v, L], ...] painted for every stage of the land (the drum pads; 20zy3b)
  const FIEND_L = { tammor: 'sco', veyra: 'brw', heart: 'res' };
  function warm(P) { if (!BP() || !P || !(P.T > 0)) return []; const S2 = P.S || {}, F = P.F || {}, fid = F.fiend && F.fiend.id, AL = FIEND_L[fid];
    const L = BIO_L[F.biome] || AL; if (!L) return []; FORCE_L = AL || null;   // (a fight may paint its arena's props on the loading screen: in its land's light)
    const k = (P.k || 1) * DRAWK.world /* v680 */, PB = Math.min(CAP, Math.round(P.T * k)), PT = Math.min(TCAP, Math.round(P.T * k)); BASE = PB; TBASE = PT; const jobs = [], job = f => jobs.push(() => { try { f(); } catch (e) {} });
    job(() => { if (HAS_W && (window.__DUN_GL === 0 || window.__CHOP_GL === 0)) return; const NM = HAS_W ? window.NIDHOGG_MOVES : null; if (NM && NM.FGFX) NM.FGFX.usable(); });
    if (S2.kind === 'boss' || F.fiend) { for (const j of texJobs('grain:' + L, Math.min(72, PT))) jobs.push(j); const n = S2.name || ''; for (const [re, list] of PIECES_OF) if (re.test(n) || re.test(fid || '') || re.test(S2.boss || '')) for (const [nm, v, L2] of list) job(() => sprite(nm, v, PB, true, L2 || L)); for (const [nm, v, L2] of EXTRA) job(() => sprite(nm, v, PB, true, L2 || L)); return jobs; }
    for (const n of ['floor', 'bank', 'roof', 'cliff', 'bridge', 'bunder']) for (const j of texJobs(n + ':' + L, PT)) jobs.push(j);
    const B = typeof BIOMES !== 'undefined' && BIOMES[F.biome]; if (B) for (const kd of new Set((B.props || []).concat(RIMS[F.biome] || []))) if (DEF[kd]) for (let v = 0; v < NV(kd); v++) job(() => sprite(kd, v, PB, true, L));
    for (const [nm, v, L2] of EXTRA) job(() => sprite(nm, v, PB, true, L2 || L));
    for (const [kf] of FEATS[F.biome] || []) for (let v = 0; v < (DEF[kf].nv || 2); v++) job(() => sprite(kf, v, PB, true, L));
    const n = S2.name || ''; for (const [re, list] of PIECES_OF) if (re.test(n)) for (const [nm, v, L2] of list) job(() => sprite(nm, v, PB, true, L2 || L));
    return jobs; }
  // (the kinds 20zy2 stands round each land's plate rims (its RIMS), painted ahead as the land's own props are)
  const RIMS = { scorehall: ['pipecolumn', 'pipearch', 'greathorn', 'drumstack', 'gaugepost'], breathworks: ['pipearch', 'pipecolumn', 'pipespiral', 'bellows', 'gaugepost', 'conduit', 'drumstack'], resonance: ['pipespiral', 'pipecolumn', 'bellframe', 'greathorn', 'tuningfork', 'drumstack'] };

  /* ======================= breaking them ======================= */
  const DEBRIS = { pipecolumn: { col: CORAL_HI, dust: '#C8B895', n: [['shard', '#E8DCC0', 12], ['shard', '#5C3550', 6], ['spark', GOLD_HI, 5], ['smoke', 'rgba(217,201,165,', 6]] },
    pipearch: { col: CORAL_HI, dust: '#C8B895', n: [['shard', '#E8DCC0', 10], ['shard', '#5C3550', 8], ['spark', GOLD_HI, 5], ['smoke', 'rgba(217,201,165,', 6]] },
    pipespiral: { col: CORAL_HI, dust: '#C8B895', n: [['shard', '#E8DCC0', 10], ['shard', '#5C3550', 8], ['spark', GOLD_HI, 5], ['smoke', 'rgba(217,201,165,', 6]] },
    bonehorn: { col: BONE_HI, dust: '#C8B895', n: [['shard', '#F2E8CF', 12], ['spark', GOLD_HI, 4], ['smoke', 'rgba(217,201,165,', 5]] },
    greathorn: { col: BONE_HI, dust: '#C8B895', n: [['shard', '#F2E8CF', 14], ['shard', '#A6957A', 6], ['spark', GOLD_HI, 5], ['smoke', 'rgba(217,201,165,', 7]] },
    drumstack: { col: CORAL_HI, dust: '#5C3550', n: [['shard', '#5C3550', 10], ['shard', '#F2E8CF', 6], ['spark', GOLD_HI, 4], ['smoke', 'rgba(92,53,80,', 5]] },
    bellows: { col: CORAL, dust: '#341C2F', n: [['shard', '#4A2A40', 12], ['shard', '#D9C9A5', 4], ['smoke', 'rgba(218,143,134,', 7]] },
    gaugepost: { col: GOLD_HI, dust: '#A58A4E', n: [['shard', '#D4B978', 8], ['shard', '#F2E8CF', 6], ['spark', GOLD_HI, 8]] },
    conduit: { col: BONE_HI, dust: '#C8B895', n: [['shard', '#E8DCC0', 12], ['spark', GOLD_HI, 4], ['smoke', 'rgba(217,201,165,', 5]] },
    bellframe: { col: GOLD_HI, dust: '#A58A4E', n: [['shard', '#D4B978', 8], ['shard', '#F2E8CF', 8], ['shard', '#5C3550', 4], ['spark', GOLD_HI, 8]] },
    tuningfork: { col: GOLD_HI, dust: '#A58A4E', n: [['shard', '#D4B978', 12], ['spark', GOLD_HI, 10], ['spore', CORAL_HI, 4]] } };
  const HPK = {}; for (const k of KINDS) HPK[k] = DEF[k].hp;
  const BURSTS = [];
  function choBreak(X, p) { const D = DEBRIS[p.kind]; if (!D || !X || !X.part) return; STATS.breaks++; const lf = lowFx(), k = lf ? 0.3 : 0.5, R = Math.random, h = Math.min(1.4, Math.max(0.5, -(DEF[p.kind].box(0)[1]) * 0.22));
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
  function hookBreak() { try { if (typeof BREAK_FX === 'undefined' || !BREAK_FX.prop || BREAK_FX.prop.__chop) return; const op = BREAK_FX.prop;
      const EMPTYS = (() => { try { const cv = document.createElement('canvas'); cv.width = 8; cv.height = 8; return { cv, ax: 4, ay: 8 }; } catch (e) { return null; } })();
      const f = function (Xa, p, o) { const mine = !!(EMPTYS && p && DEBRIS[p.kind] && BIO_L[p.biome] && !off()); const r = op.apply(this, mine ? [Xa, p, Object.assign({}, o || {}, { sprite: EMPTYS, size: 0.6, rubble: false, shake: 0 })] : arguments); try { if (mine) choBreak(Xa, p); } catch (e) {} return r; }; for (const k in op) f[k] = op[k]; f.__chop = 1; BREAK_FX.prop = f; } catch (e) {} }
  hookBreak();
  const toughen = props => { for (const p of props || []) if (HPK[p.kind] && BIO_L[p.biome] && !p.choHp && !p.broken) { p.choHp = 1; p.hp = Math.max(p.hp || 0, HPK[p.kind]); } };

  /* ======================= the light (GPU) =======================
     ONE ground pass a frame under everything standing (the pools of breath under the pipe mouths, the darkness's light (20zy4), the pads,
     beats and ring inlays and the trials' and arenas' floor light (20zy3b), the brood's and bosses' marks (onGround / ql)) and at most one
     over pass (the pipe mouths breathing, the motes, the bursts, what is queued with qo or laid by an onOver fn), each made only when it
     holds something. After each pass, the words that go with it (labels: never a countdown number) in 2D. */
  // where each prop's live lights are (tiles from its feet): [dx, dy, r, colour, kind] (the mouths: 20zy2's MOUTHS, so they sit where the 2D's sat)
  const GL_CACHE = new Map();
  function glowsOf(kind, v) { const key = kind + '|' + (v | 0); let out = GL_CACHE.get(key); if (out) return out; out = [];
    const MO = typeof CHO !== 'undefined' && CHO.MOUTHS && CHO.MOUTHS[kind]; if (MO) for (const [dx, dy, r] of MO(v | 0)) out.push([dx, dy, r, CORAL_HI, 'mouth']);
    if (kind === 'gaugepost') out.push([0, -1.6, 0.35, CORAL, 'gauge']);
    if (kind === 'tuningfork') out.push([0, -3.4, 0.6, CORAL_HI, 'hum']);
    GL_CACHE.set(key, out); return out; }
  const gpuOK = () => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__CHOP_GL === 0)) return false; const NM = HAS_W ? window.NIDHOGG_MOVES : null; return !!(NM && NM.FGFX && NM.FGFX.usable()); } catch (e) { return false; } };
  const gpu = c => { try { if (!gpuOK()) return null; const F = window.NIDHOGG_MOVES.FGFX; return { F, Q: F.begin(c, null) }; } catch (e) { return null; } };
  const gpuEnd = (c, G) => { if (G) try { G.F.flush(c); } catch (e) {} };
  const QL = [], QO = []; let LIVE = null;
  const ql = (fn, a, b, c2, d, e, f, g2, h, i, j, k, l) => { if (QL.length < 900) QL.push([fn, a, b, c2, d, e, f, g2, h, i, j, k, l]); };
  const qo = (fn, a, b, c2, d, e, f, g2, h, i, j, k, l) => { if (QO.length < 900) QO.push([fn, a, b, c2, d, e, f, g2, h, i, j, k, l]); };
  const REC = q => ({ quad: (...a) => q('quad', ...a), glow: (...a) => q('glow', ...a), beam: (...a) => q('beam', ...a), rbeam: (...a) => q('rbeam', ...a), ring: (...a) => q('ring', ...a), star: (...a) => q('star', ...a), caustic: (...a) => q('caustic', ...a), ripple: (...a) => q('ripple', ...a), ewave: (...a) => q('ewave', ...a), eorb: (...a) => q('eorb', ...a), shape: (...a) => q('shape', ...a) });
  const RL = REC(ql), RO = REC(qo);
  const onGround = [], onOver = [], beforeGround = [];
  // (words laid after a pass, in 2D: [text, x, y, size, colour]; the pieces' fns push them while they lay their light)
  const LBL_G = [], LBL_O = [], PIC_G = [];
  function runHooks(list, R, X) { let n = 0; for (const f of list) { try { const r = f(R, X); n += r > 0 ? r : 0; } catch (e) { if (typeof console !== 'undefined' && !runHooks.warned) { runHooks.warned = 1; console.warn('CHO_PROPS hook', e); } } } STATS.hooked += n; return n; }
  function qFlush(Q, list) { for (const q of list) { try { Q[q[0]](q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8], q[9], q[10], q[11], q[12]); } catch (e) {} } STATS.folded += list.length; list.length = 0; }
  const ready = X => !!(X && LIVE && LIVE.X === X && !off() && BP() && gpuOK());
  const arcFontS = () => (typeof arcFont !== 'undefined' ? arcFont : 'sans-serif');
  // (an entry may be a function: a small 2D drawing laid after the pass, e.g. the closed-mouth icon over a hushed pad)
  function words(c, list) { if (!list.length) return; c.save(); try { c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; for (const e of list) { if (typeof e === 'function') { c.save(); try { e(c); } catch (er) {} c.restore(); continue; } const [s, x, y, size, col, w] = e; c.font = `${w || 800} ${Math.round(size)}px ${arcFontS()}`; c.lineWidth = Math.max(2.5, size * 0.18); c.strokeStyle = 'rgba(10,3,8,.7)'; c.fillStyle = col || '#FFFFFF'; c.strokeText(s, x, y); c.fillText(s, x, y); } } finally { c.restore(); } list.length = 0; }
  function lights(X) { const F = X.F || {}, fid = F.fiend && F.fiend.id, bio = BIO_L[F.biome] ? F.biome : ({ tammor: 'scorehall', veyra: 'breathworks', heart: 'resonance' })[fid] || 'scorehall', L = BIO_L[bio], fiend = !!F.fiend; let glows = null, t = 0; const mo = [], LF = lowFx;
    // (the stage's props: the game's API has no list of them, so it is read from the map's props, as the engine makes its own: a broken one
    //  leaves the map, and its light goes with it)
    const propsOf = () => { if (X.props) return X.props; const M = X.M, out = []; if (!M || !M.props) return out; const MW = M.MW, th = typeof DunArt !== 'undefined' && DunArt.th ? DunArt.th : () => 0;
      M.props.forEach((kind, k) => { const x = k % MW, y = Math.floor(k / MW); out.push({ x: x + 0.5, y: y + 0.92, kind, v: Math.floor(th(x, y, 3) * 4), biome: typeof BIOME_ORDER !== 'undefined' && M.BI ? BIOME_ORDER[M.BI[k]] : null, k, M }); }); return out; };
    const collect = () => { glows = []; for (const p of propsOf()) { if (!BIO_L[p.biome] && !fiend) continue; for (const [dx, dy, r, col, kind] of glowsOf(p.kind, p.v | 0)) glows.push({ p, dx, dy, r, col, kind, ph: hh(p.k || Math.round(p.x * 7 + p.y * 13), 1, 3) * TAU }); } };
    const gone = p => p.broken || (p.M && !p.M.props.has(p.k));
    const onScreen = () => { const T = X.Tz(), W = X.W(), Hh = X.H(), me = X.me; for (const q of glows) { const p = q.p; if (gone(p) || Math.hypot(p.x - me.x, p.y - me.y) > 16) continue; const Xs = X.sx(p.x) + q.dx * T, Ys = X.sy(p.y) + q.dy * T; if (Xs > -T * 3 && Xs < W + T * 3 && Ys > -T * 3 && Ys < Hh + T * 3) return true; } return false; };
    const breath = (x, y) => (typeof CHO !== 'undefined' && CHO.breath ? CHO.breath(X, x, y) : 0.5);
    return { X, L, fid,
      update(dt) { t += dt; burstsTick(dt); if (!glows) { collect(); toughen(X.props); } if (QL.length > 800) QL.length = 0; if (QO.length > 800) QO.length = 0;
        // the motes of the cavern (the 2D's): soft coral dots rising slowly through the screen
        const want = fiend ? 4 : LF() ? 0 : 6;   // (v482 KE round 3: fewer) if (mo.length < want && Math.random() < dt * 4) mo.push({ x: Math.random(), y: 1.05, v: 0.012 + Math.random() * 0.02, s: 1 + Math.random() * 1.3, ph: Math.random() * 6 });
        for (const q of mo) q.y -= q.v * dt; for (let i = mo.length - 1; i >= 0; i--) if (mo[i].y < -0.05 || mo.length > want + 2) mo.splice(i, 1); },
      drawGround(c) { for (const f of beforeGround) { try { f(c, X); } catch (e) { if (typeof console !== 'undefined' && !this.w1) { this.w1 = 1; console.warn('CHO_PROPS before', e); } } } if (!gpuOK()) { QL.length = 0; LBL_G.length = 0; return; }
        const n0 = runHooks(onGround, RL, X); if (!QL.length && !n0 && !(glows && glows.length && onScreen())) { words(c, LBL_G); return; }
        const G = gpu(c); if (!G) { QL.length = 0; words(c, LBL_G); return; } STATS.passes++; try { const T = X.Tz(), W = X.W(), Hh = X.H(), Q = G.Q, me = X.me;
        // a pool of breath on the plate under every pipe mouth that is near (the far ones stay dark: the next pad's symbol must read)
        if (glows) for (const q of glows) { const p = q.p; if (q.kind !== 'mouth' || gone(p)) continue; const Xs = X.sx(p.x) + q.dx * T, Ys = X.sy(p.y); if (Xs < -T * 4 || Xs > W + T * 4 || Ys < -T * 3 || Ys > Hh + T * 3) continue;
          const d = Math.hypot(p.x - me.x, p.y - me.y); if (d > 9) continue; const dim = clamp(1.25 - d / 12, 0.2, 1), k = breath(p.x, p.y); Q.glow(Xs, Ys + T * 0.1, T * (1.0 + q.r * 0.8), CORAL, (0.05 + 0.06 * k) * dim, 0.42); STATS.lights++; }
        qFlush(Q, QL); } finally { QL.length = 0; gpuEnd(c, G); } words(c, LBL_G); },
      drawOver(c) { if (!gpuOK()) { QO.length = 0; LBL_O.length = 0; return; } const n0 = runHooks(onOver, RO, X); if (!QO.length && !n0 && !BURSTS.length && !mo.length && !(glows && glows.length && onScreen())) { words(c, LBL_O); return; }
        const G = gpu(c); if (!G) { QO.length = 0; words(c, LBL_O); return; } STATS.overPasses++; try { const T = X.Tz(), W = X.W(), Hh = X.H(), lf = LF(), Q = G.Q, me = X.me;
        if (glows) for (const q of glows) { const p = q.p; if (gone(p)) continue; const Xs = X.sx(p.x) + q.dx * T, Ys = X.sy(p.y) + q.dy * T; if (Xs < -T * 3 || Xs > W + T * 3 || Ys < -T * 3 || Ys > Hh + T * 3) continue;
          const d = Math.hypot(p.x - me.x, p.y - me.y), dim = clamp(1.25 - d / 12, 0.22, 1);
          if (q.kind === 'mouth') { const k = breath(p.x, p.y), a = (0.1 + 0.26 * k) * dim; if (a > 0.06 && d < 16) { Q.glow(Xs, Ys, q.r * T * (1.1 + 0.35 * k), q.col, a); STATS.mouths++; } continue; }   /* (round 3: one glow a mouth, the far dim ones left out) */
          if (q.kind === 'gauge') { Q.glow(Xs, Ys, T * q.r * 1.6, q.col, 0.08 * dim); continue; }
          if (q.kind === 'hum' && !lf) { const k = 0.5 + 0.5 * Math.sin(t * 2.3 + q.ph); Q.glow(Xs, Ys, T * q.r * 1.4, q.col, 0.05 + 0.05 * k); continue; } }
        for (const m of mo) { const a = 0.18 + 0.14 * Math.sin(t * 2 + m.ph), x = m.x * W + Math.sin(t * 0.5 + m.ph) * 10, y = m.y * Hh; Q.glow(x, y, m.s * 3.2, CORAL_HI, a); STATS.motes++; }
        qFlush(Q, QO); burstsDraw(Q, X);
        } finally { QO.length = 0; gpuEnd(c, G); } words(c, LBL_O); },
      refresh() { glows = null; } }; }

  /* ======================= the hazards: the lasers' tell (a line of coral light kindling from its ends) ======================= */
  const LIVEBIO = () => LIVE && LIVE.X && LIVE.X.F && BIO_L[LIVE.X.F.biome] ? LIVE.X.F.biome : null;
  const TELL = { scorehall: '#E0762E', breathworks: '#FF9A4A', resonance: '#FF9A4A' };   // (hot amber: glow-only, never a red line)
  function lineTell(x, y, a, len, w, life) { if (off() || !LIVEBIO() || !gpuOK()) return undefined; const t0 = now(), X = LIVE.X, col = TELL[LIVEBIO()] || WARN;
    return () => { if (!gpuOK() || !LIVE || LIVE.X !== X) return false; const u = clamp((now() - t0) / 1000 / (life || 1), 0, 1), T = X.Tz(), ax = X.sx(x), ay = X.sy(y), bx = X.sx(x + Math.cos(a) * len), by = X.sy(y + Math.sin(a) * len);
      const dx = (bx - ax) / 2, dy = (by - ay) / 2, l = Math.hypot(dx, dy) || 1, ww = T * w * 0.5 * (1.1 + 0.4 * u);
      ql('quad', 903, ax + dx, ay + dy, dx / 0.95, dy / 0.95, -dy / l * ww / 0.9, dx / l * ww / 0.9, col, 0.8 + 0.2 * u, u, l / Math.max(1, ww), 1);
      for (const [px, py] of [[ax, ay], [bx, by]]) { qo('glow', px, py - T * 0.1, T * (0.35 + 0.3 * u), CORAL_HI, 0.25 + 0.15 * Math.sin(now() / 70)); }
      STATS.tells++; return true; }; }

  /* ======================= the doors (the Drowned Belfry's, themed for the Choir) ======================= */
  const DOOR_TH = { scorehall: 'choscore', breathworks: 'chobreath', resonance: 'choreso' };
  const doorStone = L => (K, o, x, z, sd) => { KK = K; const blk = o.blk || 0, u = x * 1.3 + (o.u || 0) * 0.7, v = z * 1.1 + (o.v || 0) * 0.5;
    if (L === 'res') { stoneM(u, v, sd + blk * 1.7, 1.4); return; } if (L === 'brw') { if (blk % 3 === 1) boneM(u, v, sd + blk * 1.7, 0.95); else maroonM(u, v, sd + blk * 1.7, 1.15, 0); return; }
    if (blk % 3 === 1) maroonM(u, v, sd + blk * 1.7, 1.15, 0); else boneM(u, v, sd + blk * 1.7, 1.0); };
  const doorMetal = L => (K, x, z, sd, wear) => { KK = K; goldM(x * 1.4, z * 1.2, sd, wear || 0, 0.9); if (L === 'res') { const M = K.M; M.fr *= 0.85; M.fg *= 0.8; M.fb *= 0.75; } };
  function doorThemes() { try { if (typeof BEL_DOORS === 'undefined' || !BEL_DOORS || !BEL_DOORS.defTheme) return; const D = BEL_DOORS.defTheme;
    D('choscore', { light: LIGHT.sco, gem: [0.96, 0.74, 0.7], rune: CORAL_HI, runeHi: '#FFF2E8', ring: GOLD_HI, lit: '#FFE8DE', litFloor: CORAL_HI, caustic: '#FFE8DE', mote: BONE_HI, smoke: '#A6957A', drip: CORAL,
      recess: ['#12060E', '#3A1A30', '#1A0A14'], glowIn: [[255, 232, 222], [246, 189, 178], [70, 30, 50]], stoneM: doorStone('sco'), metalM: doorMetal('sco') });
    D('chobreath', { light: LIGHT.brw, gem: [0.98, 0.6, 0.56], rune: CORAL_HI, runeHi: '#FFF2E8', ring: CORAL, lit: '#FFE0D6', litFloor: CORAL, caustic: CORAL_HI, mote: CORAL_HI, smoke: '#5C3550', drip: CORAL,
      recess: ['#0E040A', '#3A1424', '#16060E'], glowIn: [[255, 224, 214], [218, 143, 134], [60, 20, 40]], stoneM: doorStone('brw'), metalM: doorMetal('brw') });
    D('choreso', { light: LIGHT.res, gem: [0.9, 0.76, 0.46], rune: GOLD_HI, runeHi: '#FFF4D8', ring: GOLD_HI, lit: '#FFF0D0', litFloor: GOLD_HI, caustic: CORAL_HI, mote: GOLD_HI, smoke: '#2A1724', drip: GOLD_HI,
      recess: ['#060205', '#2A1424', '#0A0408'], glowIn: [[255, 240, 208], [212, 185, 120], [40, 14, 30]], stoneM: doorStone('res'), metalM: doorMetal('res') }); } catch (e) {} }
  doorThemes();
  const DOORS = () => (!off() && typeof BEL_DOORS !== 'undefined' && BEL_DOORS && BEL_DOORS.stage && BEL_DOORS.themed) ? BEL_DOORS : null;
  const doorKind = (Rf, i) => { const nx = Rf.stages[i + 1]; return nx && nx.kind === 'boss' ? 'boss' : 'std'; };
  let INPASS = false;
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.choir; if (!Rf || Rf.__chop) return; Rf.__chop = 1;
    const oe = Rf.everyStage; Rf.everyStage = function (X, self, H) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; } if (off()) return a;
      let C = null; try { const D = DOORS(), S2 = (self && self.S) || {}; if (D && S2.kind !== 'boss' && X.F.rift && !X.F.rift.gate && H && H.exit) { C = { t: 0, X, exitPos: () => H.exit() }; D.stage(X, C, doorKind(Rf, X.F.rift.stage), D.themed(DOOR_TH[X.F.biome] || 'choscore')); } } catch (e) { C = null; }
      const tickDoor = dt => { if (!C) return; C.t += dt; try { BEL_DOORS.tick(C, dt, !!self.done); } catch (e) {} };
      const fid = X.F && X.F.fiend && X.F.fiend.id, inLand = BIO_L[X.F.biome] || FIEND_L[fid];
      let L = null; try { L = inLand ? lights(X) : null; } catch (e) { L = null; } if (!L) return C ? Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); tickDoor(dt); }, door: C }) : a; LIVE = L; LIVE.self = self; QL.length = 0; QO.length = 0; FORCE_L = fid ? L.L : null;
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); L.update(dt); tickDoor(dt); },
        drawGround(c) { INPASS = true; try { if (a.drawGround) a.drawGround(c); } finally { INPASS = false; } L.drawGround(c); }, drawOver(c) { INPASS = true; try { if (a.drawOver) a.drawOver(c); } finally { INPASS = false; } L.drawOver(c); }, chop: L, door: C }); };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { b = warm(P); } catch (e) {}
      let d = []; try { const D = DOORS(), S2 = P && P.S; if (D && S2 && S2.kind !== 'boss' && P.F && P.F.rift && !P.F.rift.gate) d = D.warmDoor(P, doorKind(Rf, P.F.rift.stage), DOOR_TH[P.F.biome] || 'choscore') || []; } catch (e) {}
      return a.concat(b, d); }; } catch (e) {} }
  hookRift();

  const API = { piece, propPiece, sprite: (n, v, P, L) => sprite(n, v, P, true, L), pic, put, tex, texJobs, warm, release, install, glowsOf, vOf, OLD, DEF, TDEF, KINDS, HPK, DEBRIS, BURSTS, LIGHT, BIO_L, FIEND_L, PIECES_OF, EXTRA, QL, QO, ql, qo, onGround, onOver, beforeGround, LBL_G, LBL_O, PIC_G, ready, gpuOK, lineTell, words, STATS,
    kitx: { inkB, punch, boneM, maroonM, goldM, hideM, skinM, stoneM, throatM, glowAdd, lit, softIn, fadeUp, mouthP, hornP, socket, bandedTube, embossP, INK, E_CORAL, E_CORAL_D, E_GOLD, E_BONE, hexF, setKit: K => { KK = K; } },
    get inPass() { return INPASS; }, live(X) { return ready(X); },
    get L() { return LIVE; }, get base() { return BASE; }, set base(v) { if (v > 2) BASE = Math.round(v); },
    get stats() { return Object.assign({ cached: CACHE.size, textures: TEX.size, texKeys: [...TEX.keys()], px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) + [...TEX.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) }, STATS); } };
  if (HAS_W) window.CHO_PROPS = API;
  return API;
})();
