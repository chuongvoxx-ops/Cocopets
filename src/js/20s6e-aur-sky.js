/* ---------- v470 AE: The Pale Aurora's far views (Rift 05: its three lands and its three boss arenas) ----------
   What is seen past the edge of the playable land, at Rift 03 / 04's standard. Each land is one landscape fixed in the world
   (a thing's place on the screen is its place in the world minus the camera: nothing slides with the camera, nothing pops when
   the stage changes, and the layout repeats along x every `per` tiles so a stage of any width is covered). Over the land's top
   edge is the sky; under its bottom edge the drop; beside it the depths between:
     glacier (the Split Iceberg): a deep polar night; stars; the aurora hung high over the land as the outline of a vast open
       eye (two curtains, the lids, and a pale iris of light between them); a ridge of polar peaks behind the glacier's top
       edge, their lit faces white, their shadowed faces navy; far below, a sea of cloud under moonlight; bergs of the split
       glacier floating in the depths, icicles hanging from them; rime motes.
     observatory (the Observatory Ruins): the aurora bright and near, green and rose; the ruined domes and towers of the old
       observatory along the far ridge; broken arches and instruments adrift on floating stone; the cloud sea lit green.
     whiteout (the Whiteout Summit): the white of a blizzard; pale peaks half lost in it, a low warm sun through the cloud,
       veils of blowing snow streaming across the drop (the land and its monsters stay readable: the veils lie only past it).
   Pictures (the ranges, the cloud sea: 2D painted once per sharpness; the floating bergs and fragments: BELPROPS.kit through
   AUR_PROPS in each land's light) are kept until the stage closes (DunWorld.dropProps, chained). The light is the GPU painter's
   (FGFX: 510 the aurora's curtains, 511 blowing snow, 512 the moon / sun behind cloud, with glows), lowFx respected, laid only
   where the far view can be seen (the gaps' rectangles, as v463 SS). Without the GPU the pictures stay and the light is left out.
   The arenas (Thul's Sheltered Ice Cave, Nivora's Telescope Platform, Ahuul's Broad Summit): the fight's cached sky is this
   view, still (FIEND_DEFS[id].sky wrapped at run time: the boss files untouched).
   Hooks: BIOMES.glacier / observatory / whiteout .gap -> 'aurglacier' / 'aurobs' / 'aurwhite' (getters: the old 'iceabyss'
   while window.__ASKY is 0 or the painter is off) with their GAP_EXT backdrops; RIFT_BY_ID.aurora.everyStage (chained: the
   stage's horizon) and .preload (chained: the pictures painted on the loading screen).
   window.__ASKY = 0 turns all of it off; __ASKY_GL = 0 the GPU's part only. API (global AUR_SKY). */
var AUR_SKY = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__ASKY === 0 || window.__AURP === 0);
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const md = (a, n) => ((a % n) + n) % n;
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const hex = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? Math.max(0.5, Math.min(3, Math.hypot(m.a, m.b))) : 1) * DRAWK.world /* v680 */; };
  const STATS = { painted: 0, paintMs: 0, frames: 0, quads: 0, released: 0, arena: 0 };
  function pvn(x, y, p, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = p | 0 || 1;
    const X0 = ((xi % q) + q) % q, X1 = (X0 + 1) % q, Y0 = ((yi % q) + q) % q, Y1 = (Y0 + 1) % q, a = hh(X0, Y0, s), b = hh(X1, Y0, s), c = hh(X0, Y1, s), d = hh(X1, Y1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const pn1 = (x, p, s) => pvn(x, 0.5, p, s), pf1 = (x, p, s) => pn1(x, p, s) * 0.55 + pn1(x * 2, p * 2, s + 3) * 0.28 + pn1(x * 4, p * 4, s + 5) * 0.12 + pn1(x * 8, p * 8, s + 7) * 0.05;

  /* ======================= the lands ======================= (ys: tiles relative to the land's top edge (t) or bottom edge (b)) */
  const LANDS = {
    glacier: { gap: 'aurglacier', base: '#0A1730', per: 36, L: 'glacier', zen: '#030817', sky: '#0B1C3C', hor: '#1C3560', deep: '#081428', sea: '#2A4468', seaHi: '#9FB8D8', seaSh: '#16284A',
      range: { t: -1.2, h: 5.5, lit: '#F2F8FC', sh: '#1E3660', rock: '#0A1428', haze: '#1C3560', seed: 11 }, range2: { t: -3.0, h: 4.2, lit: '#7E98BC', sh: '#18284A', rock: '#0C1628', haze: '#132848', seed: 17 },
      aurora: { col: '#5CF08A', vio: 0.12, eye: true, t: -7.5, more: true, acc: '#8CFF9E', acc2: '#B4FF8C', tints: [['#4CF07A', '#7CF06A', '#3FE896'], ['#8AFF6C', '#4CF0A0', '#A8FF7A']] },   /* v542 IR: the Glacier's aurora, all green */ moon: { fx: 0.72, t: -11, r: 1.4, col: '#E8F2FF' }, stars: 1,
      isles: [{ fx: 0.15, b: 5, s: 1.0, v: 0, prop: 'icewedge' }, { fx: 0.55, b: 9, s: 0.8, v: 1, prop: null }, { fx: 0.85, b: 4, s: 0.7, v: 2, prop: 'snowrock' }, { fx: 0.38, t: -3.5, s: 0.55, v: 1, prop: null }] },
    observatory: { gap: 'aurobs', base: '#081428', per: 36, L: 'obs', zen: '#03080F', sky: '#0A1E2E', hor: '#16404A', deep: '#061220', sea: '#22484E', seaHi: '#A8E8CC', seaSh: '#102A34',
      range: { t: -1.2, h: 5.0, lit: '#E0F2EE', sh: '#123040', rock: '#08141C', haze: '#16404A', seed: 23, ruins: true }, range2: { t: -3.2, h: 4.4, lit: '#6E9AA0', sh: '#123040', rock: '#0A1620', haze: '#10303A', seed: 29 },
      aurora: { col: '#8AF0C4', vio: 0.85, eye: true, t: -7, bright: 1.35, more: true, tints: [['#F07AC4', '#B07CF4', '#FF94B8'], ['#E28CFF', '#F4A2D4', '#9A8CFF']] }, stars: 0.7,   /* v541 IR: the Observatory's own aurora, rose and violet */
      isles: [{ fx: 0.2, b: 5, s: 1.0, v: 0, prop: 'obsarch', pv: 1 }, { fx: 0.62, b: 8, s: 0.85, v: 1, prop: 'telescope' }, { fx: 0.9, b: 4, s: 0.65, v: 2, prop: null }, { fx: 0.45, t: -3.4, s: 0.55, v: 0, prop: null }] },
    whiteout: { gap: 'aurwhite', base: '#C8D8E6', per: 36, L: 'white', zen: '#9FB4C8', sky: '#C8D8E6', hor: '#E4EDF4', deep: '#B4C6D6', sea: '#DCE6EE', seaHi: '#FFFFFF', seaSh: '#A8BCCE',
      range: { t: -1.2, h: 5.0, lit: '#FFFFFF', sh: '#8AA2BC', rock: '#5E7690', haze: '#E4EDF4', seed: 31 }, range2: { t: -3.2, h: 4.0, lit: '#E8F0F6', sh: '#B4C6D6', rock: '#A0B4C8', haze: '#E4EDF4', seed: 37 },
      sun: { fx: 0.3, t: -7.5, r: 1.8, col: '#FFE2B8' }, snow: true, aurora: { col: '#8CC8FF', vio: 0.1, deepOnly: true, solid: true, more: true, depths: 1, alK: 0.7, tints: [['#86C4FF', '#A6D6FF', '#74B6F6'], ['#9CCEFF', '#80BEFA', '#B4DEFF']] },   /* v542 IR: the Summit's aurora, light baby blue veils over the blizzard's white */
      isles: [{ fx: 0.3, b: 5, s: 0.9, v: 0, prop: null }, { fx: 0.75, b: 7, s: 0.7, v: 1, prop: null }] } };
  const LAND_OF = {}; for (const k in LANDS) LAND_OF[LANDS[k].gap] = k;

  /* ======================= the pictures ======================= */
  const CACHE = new Map();
  const keep = (key, f) => { let s = CACHE.get(key); if (s) return s; const t0 = now(); s = f(); if (s) { CACHE.set(key, s); STATS.painted++; STATS.paintMs += now() - t0; } return s; };
  // a range of peaks along the horizon, per tiles wide (it repeats), h tall: lit faces to the left (the moon), snow above the
  // tree line of rock, the haze at its foot; ruins: domes and broken towers of the old observatory on its crest
  function rangeStrip(land, which, P) { const L = LANDS[land], R0 = L[which], per = L.per; return keep(`range|${land}|${which}|${P}`, () => {
    const W = Math.round(per * P), H = Math.round(R0.h * P), cv = mkc(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, lit = hex(R0.lit), sh = hex(R0.sh), rock = hex(R0.rock), hz = hex(R0.haze);
    const ridge = new Float32Array(W + 1); for (let x = 0; x <= W; x++) { const u = x / P; ridge[x] = H * (0.18 + 0.72 * Math.pow(pf1(u / per * 7, 7, R0.seed), 1.35) + 0.12 * Math.max(0, pf1(u / per * 23, 23, R0.seed + 9) - 0.5)); }
    for (let x = 0; x < W; x++) { const top = H - ridge[x], u = x / P, sl = (ridge[Math.min(W, x + 2)] - ridge[Math.max(0, x - 2)]) / 4, face = ss(-0.25, 0.25, sl * 1.6 + 0.48 * (pn1(u * 6, Math.round(per * 6), R0.seed + 11) - 0.5));   /* (v470 AE 2nd pass: crisp lit and shadowed faces) */
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const dz = (y - top) / P, k = (y - top) / Math.max(1, H - top), snowLine = 0.35 + 0.35 * pn1(u * 3, Math.round(per * 3), R0.seed + 3), snow = ss(snowLine + 0.08, snowLine - 0.04, k) * (0.6 + 0.4 * face);
        const gully = Math.pow(Math.abs(Math.sin(u * 5.3 + pvn(u * 2, dz * 2, Math.round(per * 2), R0.seed + 5) * 3)), 6) * ss(0.1, 0.4, k);
        const crestL = Math.exp(-dz * dz / 0.004) * face * 0.35, rib = Math.pow(Math.abs(Math.sin(u * 9.4 + dz * 3 + pvn(u, dz, Math.round(per), R0.seed + 13) * 4)), 10) * ss(0.05, 0.3, k) * 0.35; let r = lerp(sh[0], lit[0], face) * (1 - rib) + 255 * crestL, g = lerp(sh[1], lit[1], face) * (1 - rib) + 255 * crestL, b = lerp(sh[2], lit[2], face) * (1 - rib * 0.7) + 255 * crestL; r = lerp(rock[0], r, snow * (1 - gully * 0.6)); g = lerp(rock[1], g, snow * (1 - gully * 0.6)); b = lerp(rock[2], b, snow * (1 - gully * 0.6));
        const hzk = ss(0.45, 1, k) * 0.55; r = lerp(r, hz[0], hzk); g = lerp(g, hz[1], hzk); b = lerp(b, hz[2], hzk); const i = (y * W + x) * 4, aa = y < top + 1 ? clamp(y + 1 - top, 0, 1) : 1; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255 * aa; } }
    c.putImageData(im, 0, 0);
    if (R0.ruins) { const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(R0.seed * 7 + 3); c.fillStyle = R0.rock;
      for (let i = 0; i < 5; i++) { const x = (0.1 + i * 0.2 + R() * 0.08) * W, top = H - ridge[Math.round(x)], s = P * (0.5 + R() * 0.5);
        if (i % 2) { c.beginPath(); c.moveTo(x - s * 1.2, top + s * 0.4); c.lineTo(x - s * 1.2, top - s * 0.4); c.arc(x, top - s * 0.4, s * 1.2, Math.PI, 0); c.lineTo(x + s * 1.2, top + s * 0.4); c.closePath(); c.fill(); c.fillStyle = R0.lit; c.globalAlpha = 0.5; c.beginPath(); c.arc(x, top - s * 0.4, s * 1.2, Math.PI * 1.1, Math.PI * 1.5); c.lineTo(x, top - s * 0.4); c.closePath(); c.fill(); c.globalAlpha = 1; c.fillStyle = R0.rock; c.fillRect(x + s * 0.1, top - s * 1.7, s * 0.18, s * 0.5); }
        else { c.fillRect(x - s * 0.3, top - s * 2.2, s * 0.6, s * 2.6); c.beginPath(); c.moveTo(x - s * 0.3, top - s * 2.2); c.lineTo(x - s * 0.1, top - s * 2.6); c.lineTo(x + s * 0.05, top - s * 2.3); c.lineTo(x + s * 0.3, top - s * 2.45); c.lineTo(x + s * 0.3, top - s * 2.2); c.fill(); } } }
    return { cv, P, W, H }; }); }
  // the sea of cloud far below: billows along a wavering top, lit on their upper rims (the moon, the aurora), darker in their folds
  function seaStrip(land, P) { const L = LANDS[land], per = L.per; return keep(`sea|${land}|${P}`, () => {
    const W = Math.round(per * P), H = Math.round(6 * P), cv = mkc(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, hi = hex(L.seaHi), mid = hex(L.sea), sh = hex(L.seaSh);
    for (let x = 0; x < W; x++) { const u = x / P, top = P * (0.6 + 1.1 * pf1(u / per * 9, 9, 41) + 0.35 * pn1(u / per * 31, 31, 43));
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const dz = (y - top) / P, bil = pvn(u * 1.3, dz * 1.6, Math.round(per * 1.3), 45), rim = ss(0.5, 0.0, dz) * (0.6 + 0.4 * bil), fold = ss(0.45, 0.75, pvn(u * 2.6, dz * 2.2, Math.round(per * 2.6), 47)), k = clamp(rim * 0.85 + (1 - fold) * 0.25 - dz * 0.06, 0, 1);
        const i = (y * W + x) * 4; d[i] = k > 0.5 ? lerp(mid[0], hi[0], (k - 0.5) * 2) : lerp(sh[0], mid[0], k * 2); d[i + 1] = k > 0.5 ? lerp(mid[1], hi[1], (k - 0.5) * 2) : lerp(sh[1], mid[1], k * 2); d[i + 2] = k > 0.5 ? lerp(mid[2], hi[2], (k - 0.5) * 2) : lerp(sh[2], mid[2], k * 2); d[i + 3] = 255 * clamp(y + 1 - top, 0, 1) * (1 - ss(4.5, 6, dz + top / P)); } }
    c.putImageData(im, 0, 0); return { cv, P, W, H }; }); }
  // the stars: a tile of them (wrapping), a few bright ones with a soft cross
  function starTile(land, k) { return keep(`stars|${k}`, () => { const S = Math.round(256 * k), cv = mkc(S, S), c = cv.getContext('2d'), R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(977);
    for (let i = 0; i < 140; i++) { const x = R() * S, y = R() * S, br = R(), r = (br > 0.96 ? 1.3 : br > 0.8 ? 0.8 : 0.5) * k; c.fillStyle = `rgba(${220 + Math.round(R() * 35)},${230 + Math.round(R() * 25)},255,${0.25 + br * 0.65})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (br > 0.97) { c.strokeStyle = 'rgba(220,240,255,.35)'; c.lineWidth = 0.6 * k; c.beginPath(); c.moveTo(x - 4 * k, y); c.lineTo(x + 4 * k, y); c.moveTo(x, y - 4 * k); c.lineTo(x, y + 4 * k); c.stroke(); } }
    const pat = c.createPattern ? null : null; void pat; return { cv, S }; }); }
  // a floating berg (the kit): a flat snowy top, its underside a cluster of ice prisms pointing down, icicles; v 2: a slab of the
  // observatory's floor with blocks under it
  function isle(land, v, P) { const A = HAS_W && window.AUR_PROPS, B = HAS_W && window.BELPROPS; if (!A || !B || !B.kit) return null; const L = LANDS[land].L;
    return keep(`isle|${land}|${v}|${P}`, () => { const K = B.kit, X = A.kitx, w = [1.7, 1.25, 1.0][v % 3], S = K.surface(-w - 0.4, -0.9, w + 0.4, 3.4, P), sd = 300 + v * 17, stone = L === 'obs';
      try { X.lit(K, L, () => { const R = K.R1(sd);
          const cones = []; for (let i = 0; i < 7; i++) { const x = (i / 6 - 0.5) * w * 1.6 + (R() - 0.5) * 0.2, len = (1.0 - Math.abs(i / 6 - 0.5) * 1.4) * (1.6 + R() * 1.0) * (w / 1.7) + 0.3; cones.push([x, len]); }
          cones.sort((a, b) => a[1] - b[1]);
          for (const [x, len] of cones) X.prism(K, S, x, 0.05, 0.22 * w / 1.2, 0.16 * w / 1.2, len * 0.55, len * 0.45, Math.PI + (R() - 0.5) * 0.25, (f, q, wt, tip) => { if (stone && wt < 0.45) X.rockM(K, q * 2 + x, wt * 3, sd, 0.3, false); else X.iceM(K, f, q, 1 - wt, tip, sd + x * 9, { tint: X.TINT[L], root: 0, frost: 0.6 }); });
          S.unlock(); X.lump(K, S, 0, -0.08, w, 0.3, { amp: 0.12, fr: 2.4, sd, bump: 0.3, flat: 0.2, mat: (dx, dy, ao, e, nz, wx, wy) => { if (dy > 0.35) { if (stone) X.stoneM(K, wx * 2, wy * 2, sd, { frost: 0.5 }); else X.rockM(K, wx * 2, wy * 2, sd, 0.6, false); } else X.snowM(K, wx * 2, wy * 2, sd, { blue: 0.15 }); } }); S.unlock();
          X.icicles(K, S, -w * 0.8, w * 0.8, 0.18, 6, 0.4, sd, L); K.ink(S, X.INK[L], 0.35); }); }
      catch (e) { if (typeof console !== 'undefined') console.warn('AUR_SKY isle', e); S.cv.width = S.cv.height = 1; return null; }
      const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1; return { cv, ax: S.ax, ay: S.ay, P }; }); }
  /* v536 AU (the user: "polish up the background too so it's higher in quality ... ice crystals ... twisting spines and bones of
     giant dragons as remnants"): two far fields in parallax behind the floating ice, each a square of the void that wraps both ways,
     painted once: the far one (a quarter of the camera's speed) the skeletons of giant dragons adrift (a twisting spine, its ribs
     hung open, a horned skull) and floating spires of ice; the near one (half the camera's speed) smaller spires and shards. Each
     piece a silhouette in the land's haze, lit on its upper edges; the skulls' eyes, the spires' tips and the Heights' avalanches are
     the GPU's (their places kept with the picture) */
  const FARC = { glacier: { body: '#14284A', mid: '#203C66', rim: '#9DC2E4', bone: '#34608E', boneSh: '#1E3C64', far: 0.6, near: 0.62 }, observatory: { body: '#10303A', mid: '#1A4A52', rim: '#9AF2CC', bone: '#2C6A6C', boneSh: '#17444A', far: 0.58, near: 0.62 },
    whiteout: { body: '#7E96B0', mid: '#94AAC2', rim: '#FFFFFF', bone: '#74899F', boneSh: '#8DA0B6', far: 0.42, near: 0.45 } };
  const FAR = { far: { f: 0.26, z: 0.7, S: 60, cap: 40 }, near: { f: 0.5, z: 0.9, S: 36, cap: 30 } };   /* (wide squares, so a skeleton comes round again only every few screens) */
  function farTile(land, layer, P) { const C = FARC[land], Ly = FAR[layer], S = Ly.S; return keep(`far|${land}|${layer}|${P}`, () => {
    const cv = mkc(S * P, S * P), g = cv.getContext('2d'), R = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)((land.length * 131 + (layer === 'far' ? 7 : 3)) * 977 + 11), out = { cv, P, S, eyes: [], tips: [], av: [] };
    g.scale(P, P); g.lineJoin = 'round'; g.lineCap = 'round';
    const wrap = (x, y, r, f) => { for (const dy of [-S, 0, S]) for (const dx of [-S, 0, S]) { const X = x + dx, Y = y + dy; if (X + r < 0 || X - r > S || Y + r < 0 || Y - r > S) continue; f(X, Y); } };
    // (a floating spire: a snow-capped top, crystals hanging under it to points, lit down their left faces; shards adrift round it)
    const spire = (x, y, sz) => { const n = 5 + Math.floor(R() * 4), w = (0.8 + 0.5 * R()) * sz, cr = [], up = [];
      for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5; cr.push([u * w * 1.7 + (R() - 0.5) * 0.2 * sz, (0.5 + 2.2 * R() * (1 - Math.abs(u) * 1.4)) * sz + (Math.abs(u) < 0.2 ? 0.9 * sz : 0), (0.12 + 0.16 * R()) * sz, (R() - 0.5) * 0.3 * sz]); }
      for (let i = 0; i < 2 + Math.floor(R() * 3); i++) up.push([(R() - 0.5) * w * 1.2, (0.4 + 1.1 * R()) * sz, (0.1 + 0.12 * R()) * sz, (R() - 0.5) * 0.35 * sz]);
      cr.sort((a, b) => b[1] - a[1]); let tipsL = [];
      wrap(x, y, w * 2 + 3.5 * sz, (X, Y) => { const home = X === x && Y === y;
        const shard = (bx, by, L, cw, lean, dn) => { const tx = bx + lean, ty = by + dn * L, gr = g.createLinearGradient(bx - cw, 0, bx + cw, 0); gr.addColorStop(0, C.mid); gr.addColorStop(0.45, C.mid); gr.addColorStop(0.5, C.body); gr.addColorStop(1, C.body); g.fillStyle = gr;
          g.beginPath(); g.moveTo(bx - cw, by); g.lineTo(bx - cw * 0.7, by + dn * L * 0.82); g.lineTo(tx, ty); g.lineTo(bx + cw * 0.7, by + dn * L * 0.78); g.lineTo(bx + cw, by); g.closePath(); g.fill();
          g.strokeStyle = C.rim; g.globalAlpha = 0.5; g.lineWidth = 0.045 * sz; g.beginPath(); g.moveTo(bx - cw, by); g.lineTo(bx - cw * 0.7, by + dn * L * 0.82); g.lineTo(tx, ty); g.stroke(); g.globalAlpha = 0.22; g.beginPath(); g.moveTo(bx + cw * 0.05, by); g.lineTo(tx, ty); g.stroke(); g.globalAlpha = 1; return [tx, ty]; };
        const tl = []; for (const [cx, L, cw, ln] of cr) tl.push(shard(X + cx, Y, L, cw, ln, 1));                        // (the crystals hung under it, the longest behind)
        g.fillStyle = C.body; g.beginPath(); g.moveTo(X - w, Y + 0.08 * sz); for (let k = 0; k <= 10; k++) { const u = k / 10; g.lineTo(X - w + u * 2 * w, Y + (0.25 + 0.2 * Math.sin(u * 9 + x)) * sz * Math.sin(u * Math.PI)); } g.closePath(); g.fill();   // (its belly)
        for (const [cx, L, cw, ln] of up) tl.push(shard(X + cx, Y - 0.05 * sz, L, cw, ln, -1));                              // (crystals breaking up through its top)
        g.fillStyle = C.mid; g.beginPath(); g.moveTo(X - w * 1.05, Y + 0.06 * sz); for (let k = 0; k <= 12; k++) { const u = k / 12; g.lineTo(X - w * 1.05 + u * 2.1 * w, Y - (0.08 + 0.16 * Math.sin(u * Math.PI)) * sz - (k % 3 === 1 ? 0.1 * sz : 0)); } g.lineTo(X + w * 1.05, Y + 0.08 * sz); g.closePath(); g.fill();
        g.fillStyle = C.rim; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(X - w * 1.05, Y + 0.0 * sz); for (let k = 0; k <= 12; k++) { const u = k / 12; g.lineTo(X - w * 1.05 + u * 2.1 * w, Y - (0.08 + 0.16 * Math.sin(u * Math.PI)) * sz - (k % 3 === 1 ? 0.1 * sz : 0)); } for (let k = 12; k >= 0; k--) { const u = k / 12; g.lineTo(X - w * 1.05 + u * 2.1 * w, Y - (0.02 + 0.06 * Math.sin(u * Math.PI)) * sz + (k % 2) * 0.05 * sz); } g.closePath(); g.fill(); g.globalAlpha = 1;   // (its snow cap)
        for (let k = 0; k < 4; k++) { const ax = X + (R() - 0.5) * w * 3.2, ay = Y + (-0.6 + R() * 2.6) * sz, as = (0.1 + 0.18 * R()) * sz, ro = R() * TAU; g.save(); g.translate(ax, ay); g.rotate(ro); g.fillStyle = C.mid; g.beginPath(); g.moveTo(0, -as * 1.3); g.lineTo(as * 0.45, 0); g.lineTo(0, as * 1.1); g.lineTo(-as * 0.4, 0); g.closePath(); g.fill(); g.restore(); }   // (shards adrift)
        if (home) tipsL = tl; });
      tipsL.sort((a, b) => b[1] - a[1]); out.tips.push(tipsL[0], tipsL[tipsL.length - 1]); };
    // (a giant dragon's skeleton adrift: its spine a long twisting S, its vertebrae shrinking to the tail, each one's spike turned as
    //  the spine twists; ribs hung open off the chest; a horned skull, its jaw dropped)
    const dragon = (x0, y0, len, dir, sz) => { const A = 1.2 * sz + R() * 1.4 * sz, ph = R() * TAU, fr = 5 + R() * 4, N = Math.round(len / (0.45 * sz)), SP = u => [x0 + dir * u * len, y0 + A * Math.sin(u * Math.PI * 1.4 + ph) + u * u * 2.2 * sz];
      wrap(x0 + dir * len / 2, y0, len / 2 + 6 * sz, (X, Y) => { const ox = X - (x0 + dir * len / 2), oy = Y - y0, P2 = u => { const [a, b] = SP(u); return [a + ox, b + oy]; };
        for (let k = 2; k < N * 0.45; k += 1) { const u = k / N, [px, py] = P2(u), Lr = (2.2 - 2.6 * u) * sz * (0.9 + 0.2 * Math.sin(k * 1.7)); if (Lr < 0.4) continue;
          for (const [sg, sh2] of [[-1, 0.75], [1, 1]]) { g.strokeStyle = sg < 0 ? C.boneSh : C.bone; g.lineWidth = 0.13 * sz * sh2; g.beginPath(); g.moveTo(px, py); g.bezierCurveTo(px + dir * sg * 0.15 * sz, py + 0.4 * sz, px - dir * (0.9 * sz) * sh2, py + Lr * 0.75, px - dir * 0.35 * sz * sh2, py + Lr * sh2); g.stroke(); } }
        for (let k = 0; k < N; k++) { const u = k / N, [px, py] = P2(u), [qx, qy] = P2(u + 0.01), dl = Math.hypot(qx - px, qy - py) || 1, ax = (qx - px) / dl, ay = (qy - py) / dl, vs = (1 - 0.78 * u) * sz, tw = Math.sin(u * fr + ph), nx = -ay, ny = ax;
          g.fillStyle = C.bone; g.beginPath(); g.ellipse(px, py, 0.26 * vs, 0.19 * vs, Math.atan2(ay, ax), 0, TAU); g.fill();
          g.strokeStyle = C.bone; g.lineWidth = 0.11 * vs; g.beginPath(); g.moveTo(px, py); g.lineTo(px - nx * 0.6 * vs * tw * (ny > 0 ? -1 : 1), py - Math.abs(ny) * 0.6 * vs * Math.abs(tw) - 0.12 * vs); g.stroke();
          g.globalAlpha = 0.5; g.strokeStyle = C.rim; g.lineWidth = 0.04 * vs; g.beginPath(); g.ellipse(px, py, 0.24 * vs, 0.17 * vs, Math.atan2(ay, ax), Math.PI * 1.05, Math.PI * 1.85); g.stroke(); g.globalAlpha = 1; }
        const [hx, hy] = P2(0), s2 = 2.2 * sz, d2 = -dir, Pt = (u, v) => [hx + d2 * (u + 0.4) * s2, hy + v * s2];
        g.strokeStyle = C.bone; g.lineWidth = 0.22 * s2 * 0.5; for (const H of [[[-0.3, -0.35], [-0.9, -1.0], [-1.4, -0.4]], [[-0.1, -0.4], [-0.5, -1.25], [-0.95, -1.15]]]) { const [a, b, e] = H.map(q => Pt(q[0], q[1])); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(b[0], b[1], e[0], e[1]); g.stroke(); }   // (horns)
        const SK = [[-0.45, -0.2], [-0.2, -0.45], [0.3, -0.34], [0.95, -0.12], [1.15, 0.03], [0.8, 0.12], [0.2, 0.18], [-0.32, 0.24]], JW = [[-0.2, 0.24], [0.8, 0.42], [1.0, 0.56], [-0.1, 0.48]];
        for (const poly of [JW, SK]) { g.fillStyle = C.bone; g.beginPath(); poly.forEach(([u, v], k) => { const [a, b] = Pt(u, v); if (k) g.lineTo(a, b); else g.moveTo(a, b); }); g.closePath(); g.fill(); }
        g.globalAlpha = 0.6; g.strokeStyle = C.rim; g.lineWidth = 0.05 * s2; g.beginPath(); SK.slice(0, 5).forEach(([u, v], k) => { const [a, b] = Pt(u, v); if (k) g.lineTo(a, b); else g.moveTo(a, b); }); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = C.boneSh; { const [a, b] = Pt(0.1, -0.16); g.beginPath(); g.ellipse(a, b, 0.14 * s2, 0.085 * s2, 0, 0, TAU); g.fill(); if (X === x0 + dir * len / 2 && Y === y0) out.eyes.push([a, b, s2]); }
        for (let k = 0; k < 6; k++) { const [a, b] = Pt(0.25 + k * 0.14, 0.2 + k * 0.02); g.beginPath(); g.moveTo(a - 0.03 * s2, b); g.lineTo(a + 0.03 * s2, b); g.lineTo(a, b + 0.12 * s2); g.closePath(); g.fill(); } }); };   // (fangs)
    // (the Heights: a far ice cliff, the avalanche's lip; the snow itself is the GPU's)
    const cliff = (x, y, w, h) => wrap(x, y + h / 2, w + h, (X, Y) => { const Y0 = Y - h / 2, cg = g.createLinearGradient(0, Y0, 0, Y0 + h); cg.addColorStop(0, C.mid); cg.addColorStop(0.55, C.mid); cg.addColorStop(1, C.mid + '00'); g.fillStyle = cg; g.beginPath(); g.moveTo(X - w, Y0 + h);   /* v541 IR: (its foot fades into the snow haze, no straight edge) */ for (let k = 0; k <= 10; k++) { const u = k / 10; g.lineTo(X - w + u * w * 1.2, Y0 + (k % 2 ? 0.25 : 0) + 0.3 * Math.sin(u * 7)); } g.lineTo(X + w * 0.2, Y0 + 0.2); for (let k = 0; k <= 8; k++) g.lineTo(X + w * 0.2 + (k % 2 ? 0.25 : 0) - k * 0.05, Y0 + k / 8 * h); g.closePath(); g.fill();
      g.fillStyle = C.rim; g.globalAlpha = 0.6; g.fillRect(X - w, Y0 - 0.12, w * 1.2, 0.3); g.globalAlpha = 1; if (X === x && Y === y + h / 2) out.av.push([X + w * 0.12, Y0 + 0.1, h]); });
    if (layer === 'far') { if (land === 'whiteout') { cliff(S * 0.68, S * 0.2, 5, 10); cliff(S * 0.18, S * 0.66, 4, 8); } dragon(S * 0.1, S * 0.3, S * 0.42, 1, 1.6); dragon(S * 0.94, S * 0.78, S * 0.3, -1, 1.05);
      for (let i = 0; i < 9; i++) spire(S * ((i * 0.37 + 0.11) % 1), S * ((i * 0.53 + 0.62) % 1), 0.8 + R() * 1.3); }
    else for (let i = 0; i < 9; i++) spire(S * ((i * 0.41 + 0.07) % 1), S * ((i * 0.29 + 0.18) % 1), 0.5 + R() * 0.8);
    return out; }); }
  // the far fields' squares on the screen (each layer anchored to the world at its own speed): f(x, y, s) its corner and scale
  // (each field's size on the screen is its own, a little under the land's, and its drift the camera's times f: far and huge, not small)
  const farSc = (V, layer) => Math.min(V.T * FAR[layer].z, V.H / FAR[layer].cap), farP = (V, layer) => Math.min(layer === 'far' ? 18 : 24, pP(farSc(V, layer) * (V.k || 1)));
  function farEach(V, layer, f) { const Ly = FAR[layer], T = V.T, sc = farSc(V, layer), Sp = Ly.S * sc, camX = (V.W / 2 - V.sx(0)) / T, camY = (V.H / 2 - V.sy(0)) / T, x0 = md(V.W / 2 - camX * T * Ly.f, Sp) - Sp, y0 = md(V.H / 2 - camY * T * Ly.f + (layer === 'far' ? 0.37 : 0.71) * Sp, Sp) - Sp;
    for (let y = y0; y < V.H; y += Sp) for (let x = x0; x < V.W; x += Sp) if (x + Sp > 0 && y + Sp > 0) f(x, y, sc); }
  function farLayer(c, V, layer) { const C = FARC[V.land]; if (!C) return; const s = farTile(V.land, layer, farP(V, layer)); if (!s) return;
    c.save(); c.globalAlpha = C[layer]; farEach(V, layer, (x, y, sc) => blitPart(c, s.cv, x, y, s.S * sc + 0.5, s.S * sc + 0.5, V.W, V.H)); c.restore(); }
  function farLight(Q, V, L, lf, t) { const C = FARC[V.land]; if (!C) return; const ac = L.aurora && !L.aurora.deepOnly ? L.aurora.col : '#FFE2B8';
    for (const layer of lf ? ['far'] : ['far', 'near']) { const s = CACHE.get(`far|${V.land}|${layer}|${farP(V, layer)}`); if (!s) continue;
      farEach(V, layer, (x, y, sc) => {
        for (const [ex, ey, s2] of s.eyes) { const X = x + ex * sc, Y = y + ey * sc; if (X < -60 || Y < -60 || X > V.W + 60 || Y > V.H + 60) continue; const pu = 0.75 + 0.25 * Math.sin(t * 0.7 + ex); Q.glow(X, Y, s2 * sc * 0.9, ac, 0.32 * pu, 0.4); Q.glow(X, Y, s2 * sc * 0.25, '#FFFFFF', 0.25 * pu, 0.6); }
        for (const [tx, ty] of s.tips) { const X = x + tx * sc, Y = y + ty * sc; if (X < -30 || Y < -30 || X > V.W + 30 || Y > V.H + 30) continue; const tw = 0.5 + 0.5 * Math.sin(t * 1.3 + tx * 3.1); Q.glow(X, Y, sc * 0.9, C.rim, 0.12 + 0.12 * tw, 0.3); if (tw > 0.6 && Q.star) Q.star(X, Y, sc * 0.6, (tw - 0.6) * 0.9, C.rim); }
        for (const [ax, ay, h] of s.av) { const X = x + ax * sc, Y = y + ay * sc, Hh = h * sc; if (X < -Hh || X > V.W + Hh || Y > V.H || Y + Hh * 1.2 < 0) continue; Q.quad(514, X, Y + Hh * 0.55, Hh * 0.32, 0, 0, Hh * 0.62, '#FFFFFF', 0.9, ax, 0.3, 1); Q.glow(X, Y + Hh * 1.05, Hh * 0.5, '#FFFFFF', 0.22, 0.3); } }); } }
  const LADDER = [12, 18, 24, 32, 44, 60];
  const pP = want => LADDER.find(q => q >= want) || LADDER[LADDER.length - 1];
  const sP = Tk => Math.min(60, pP(Tk * 0.55));   // (the ranges and the cloud sea: far and soft, painted no sharper than 44 px a tile)

  /* ======================= the view ======================= */
  // V: { W, H, T, sx(x), sy(y) (world tiles -> screen px), t, land, top, bot, k }
  let LIVE = null;
  function view(X, land) { const T = X.Tz(), L = LIVE; return { W: X.W(), H: X.H(), T, sx: X.sx, sy: X.sy, t: X.g ? X.g.t : now() / 1000, land, top: L ? L.top : X.me.y - 8, bot: L ? L.bot : X.me.y + 8, k: 1 }; }
  function each(V, per, fx, r, f) { const camX = (V.W / 2 - V.sx(0)) / V.T, lo = camX - V.W / 2 / V.T - r, hi = camX + V.W / 2 / V.T + r;
    for (let n = Math.floor((lo - fx * per) / per); n <= Math.ceil((hi - fx * per) / per); n++) { const xw = fx * per + n * per; if (xw < lo || xw > hi) continue; f(xw, n); } }
  function blitPart(c, cv, x, y, w, h, W, H) { const a0 = Math.max(0, -x / w), a1 = Math.min(1, (W - x) / w), b0 = Math.max(0, -y / h), b1 = Math.min(1, (H - y) / h); if (a1 <= a0 || b1 <= b0) return;
    c.drawImage(cv, a0 * cv.width, b0 * cv.height, (a1 - a0) * cv.width, (b1 - b0) * cv.height, x + a0 * w, y + b0 * h, (a1 - a0) * w, (b1 - b0) * h); }
  const gpuF = () => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__ASKY_GL === 0)) return null; const F = HAS_W && window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  function vista(c, V, o) { o = o || {}; const L = LANDS[V.land]; if (!L) return; STATS.frames++;
    if (o.rn > 0) { const R = o.rects; c.save(); try { c.beginPath(); for (let i = 0; i < o.rn * 4; i += 4) c.rect(R[i], R[i + 1], R[i + 2] - R[i], R[i + 3] - R[i + 1]); c.clip(); vistaIn(c, V, o, L); } finally { c.restore(); } return; }
    vistaIn(c, V, o, L); }
  function vistaIn(c, V, o, L) { const W = V.W, H = V.H, T = V.T, k = V.k || 1, t = V.t, yt = dy => V.sy(V.top + dy), yb = dy => V.sy(V.bot + dy), lf = lowFx();
    // the sky's column: the zenith over the land, the horizon at its top edge, the depths beside it, the cloud sea's glow below
    { const y0 = yt(-18), y1 = yt(0), y2 = yb(2), y3 = yb(9), g = c.createLinearGradient(0, y0, 0, y3), span = Math.max(1, y3 - y0), at = y => clamp((y - y0) / span, 0, 1);
      g.addColorStop(0, L.zen); g.addColorStop(at(y1 - T * 3), L.sky); g.addColorStop(at(y1), L.hor); g.addColorStop(clamp(at(y1 + T * 3.2), at(y1), 1), L.deep); g.addColorStop(Math.max(at(y2), clamp(at(y1 + T * 3.2), 0, 1)), L.deep);   /* v541 IR (the user: "Fix the line in the background, blend in it better"): the horizon eases into the depths over three tiles, not at once */ g.addColorStop(1, L.sea); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    // the stars (anchored), above the ranges
    if (L.stars) { const yS = H; if (yS > 0) {   /* (v470 AE 2nd pass: stars all round the floating glacier, not only over it) */ const sp = starTile(V.land, Math.min(2, k)), S2 = sp.S / Math.min(2, k); c.save(); c.globalAlpha = L.stars * 0.9; let x = md(V.sx(0), S2) - S2; for (; x < W; x += S2) for (let y = md(V.sy(0), S2) - S2; y < Math.min(H, yS); y += S2) c.drawImage(sp.cv, x, y, S2, S2); c.restore(); } }
    // the sky's light first (the GPU: the aurora and its eye, the moon / sun), so the ranges stand in front of it
    const F = o.gpu === false ? null : gpuF(), rngOn = ['range2', 'range'].some(w => { const R0 = L[w], Y = yt(R0.t) - R0.h * T; return Y < H && Y + R0.h * T > 0; }); if (F && rngOn) {   /* (only when a range is on the screen: the aurora behind it needs a pass of its own; else one pass below) */ try { const Q = F.begin(c, null); if (o.gn > 0 && Q.clipTo) Q.clipTo(o.grects, o.gn); skyLight(Q, V, L, lf, t); if (Q.nl || Q.ns) { STATS.quads += (Q.nl + Q.ns) / 6; STATS.passes = (STATS.passes || 0) + 1; F.flush(c); } } catch (e) {} }
    farLayer(c, V, 'far');   /* v536 AU */
    // the far ranges behind the land's top edge (the farther one first)
    for (const which of ['range2', 'range']) { const R0 = L[which], Ptx = sP(T * k), s = rangeStrip(V.land, which, Ptx), wp = L.per * T, Hp = R0.h * T, Y = yt(R0.t) - Hp; if (Y > H || Y + Hp < 0) continue;
      let x = md(V.sx(which === 'range2' ? L.per * 0.37 : 0), wp) - wp; for (; x < W; x += wp) if (x + wp > 0) blitPart(c, s.cv, x, Y, wp + 0.6, Hp + 0.6, W, H);
      // the haze under it (the ranges sink into the depths: no hard foot)
      const yf = Y + Hp, g = c.createLinearGradient(0, yf - T * 0.8, 0, yf + T * 2.8), hz = L.hor; g.addColorStop(0, hz + '00'); g.addColorStop(0.28, hz); g.addColorStop(0.5, hz + 'B0'); g.addColorStop(1, hz + '00'); c.fillStyle = g; c.fillRect(0, yf - T * 0.8, W, T * 3.6); }   /* v541 IR: (the haze fades out below the range's foot instead of ending in a hard edge of the depths' colour) */
    // the cloud sea far below
    { const s = seaStrip(V.land, sP(T * k)), wp = L.per * T, Hp = 6 * T, Y = yb(3.5); if (Y < H && Y + Hp > 0) { let x = md(V.sx(0) + t * T * 0.05, wp) - wp; for (; x < W; x += wp) if (x + wp > 0) blitPart(c, s.cv, x, Y, wp + 0.6, Hp, W, H); if (Y + Hp < H) { c.fillStyle = L.seaSh; c.fillRect(0, Y + Hp - 1, W, H - Y - Hp + 1); } } }
    if (!lf) farLayer(c, V, 'near');   /* v536 AU */
    // the floating bergs (and what stands on them), bobbing slowly
    for (const it of L.isles) { const P2 = pP(T * k * it.s), base = it.b != null ? yb(it.b) : yt(it.t); each(V, L.per, it.fx, 4 * it.s + 2, xw => { const X = V.sx(xw), Y = base + Math.sin(t * 0.4 + it.fx * 9) * T * 0.12; if (Y < -T * 5 || Y > H + T * 5) return;
      const s = isle(V.land, it.v, P2); if (!s) return; const f = T * it.s / s.P; c.drawImage(s.cv, X - s.ax * f, Y - s.ay * f, s.cv.width * f, s.cv.height * f);
      if (it.prop && HAS_W && window.AUR_PROPS) window.AUR_PROPS.piece(c, it.prop, it.pv || 0, X, Y - T * 0.12 * it.s, T * it.s * 0.7, { L: L.L }); }); }
    // the light (the GPU, one pass): the aurora and its eye, the moon / sun, the cloud sea's lit rims, blowing snow, motes
    if (F) { try { const Q = F.begin(c, null); if (o.gn > 0 && Q.clipTo) Q.clipTo(o.grects, o.gn); if (!rngOn) skyLight(Q, V, L, lf, t); farLight(Q, V, L, lf, t); airLight(Q, V, L, lf, t); if (Q.nl || Q.ns) { STATS.quads += (Q.nl + Q.ns) / 6; STATS.passes = (STATS.passes || 0) + 1; F.flush(c); } } catch (e) {} }
  }
  function skyLight(Q, V, L, lf, t) { const T = V.T, W = V.W, H = V.H, yt = dy => V.sy(V.top + dy), yb = dy => V.sy(V.bot + dy);
    if (L.moon) each(V, L.per, L.moon.fx, 8, xw => { const X = V.sx(xw), Y = yt(L.moon.t), R = L.moon.r * T; if (Y < -R * 6 || Y > H + R * 6) return; Q.quad(512, X, Y, R * 4, 0, 0, R * 4, L.moon.col, 0.9, 0.22, 0.6); Q.glow(X, Y, R * 9, '#6E8CC8', 0.12, 0.2); });
    if (L.sun) each(V, L.per, L.sun.fx, 10, xw => { const X = V.sx(xw), Y = yt(L.sun.t), R = L.sun.r * T; if (Y < -R * 8 || Y > H + R * 8) return; Q.quad(512, X, Y, R * 5, 0, 0, R * 5, L.sun.col, 0.8, 0.3, 0.4); Q.glow(X, Y, R * 12, '#FFF2DC', 0.25, 0.2); });
    if (L.aurora && L.aurora.deepOnly) { if (!moreOff()) deepCurtains(Q, V, L.aurora, lf, L.aurora.bright || 1); }   /* v541 IR: (the Summit: only the great curtains, laid over its white) */
    else if (L.aurora) { const A = L.aurora, br = A.bright || 1, per = L.per;
      // the curtains: long folded sheets across the sky; over the land, two of them close into the eye
      each(V, per, 0.5, per * 0.7, xw => { const X = V.sx(xw), Yh = yt(A.t), len = per * 0.62 * T;
        if (Yh + 7 * T < 0 || Yh - 9 * T > H) return;
        if (A.eye) { // the upper lid: a curtain arched over; the lower lid: a curtain sagging under it; the iris: a pale ring of light
          Q.quad(510, X, Yh - T * 1.8, len * 0.5, 0, 0, T * 4.2, A.col, 0.75 * br, 1.3, A.vio, 0.4);
          Q.quad(510, X, Yh + T * 2.4, len * 0.42, 0, 0, -T * 3.2, A.col, 0.5 * br, 4.7, A.vio * 0.5, 0.6);
          Q.ring(X, Yh + T * 0.2, T * 1.6, '#DFFFF0', 0.16 * br, T * 0.9, 0.35); Q.glow(X, Yh + T * 0.2, T * 1.2, '#B8F5DA', 0.18 * br, 0.4); Q.glow(X, Yh + T * 0.2, T * 0.45, '#FFFFFF', 0.12 * br, 0.5); }
        Q.quad(510, V.sx(xw - per * 0.42), Yh - T * 4.5, len * 0.32, 0, 0, T * 3.4, A.col, 0.45 * br, 7.9, A.vio, 0.3);
        if (!lf) Q.quad(510, V.sx(xw + per * 0.36), Yh - T * 3.2, len * 0.3, 0, 0, T * 3.0, A.col, 0.4 * br, 2.2, A.vio * 1.2, 0.5);
        if (!lf) { Q.quad(510, V.sx(xw + per * 0.1), Yh - T * 6.4, len * 0.5, 0, 0, T * 4.0, A.acc || '#F2A7C6', 0.26 * br, 5.3, A.vio * 1.5, 0.22);   /* v536 AU: a rose curtain high over the rest, and a wide pale one higher still */
          Q.quad(510, V.sx(xw - per * 0.2), Yh - T * 8.6, len * 0.7, 0, 0, T * 5.2, A.col, 0.2 * br, 9.7, A.vio, 0.12); Q.glow(X, Yh - T * 5, len * 0.6, A.col, 0.035 * br, 0.15); }
      });
      if (A.more && !moreOff()) deepCurtains(Q, V, A, lf, br);   /* v539 AB */
      // (v470 AE 2nd pass) the glacier hangs in the sky: lower bands of the aurora drift in the depths beside and under the land too,
      // fixed in the world every 15 rows, fainter the deeper they are (they only show where the far view does)
      const r0 = Math.floor((V.top + (0 - V.sy(V.top)) / T - A.t) / 15), r1 = Math.ceil((V.top + (H - V.sy(V.top)) / T - A.t) / 15);
      for (let r = Math.max(1, r0); r <= r1; r++) { const yw = V.top + A.t + r * 15, Y = V.sy(yw), fade = Math.max(0.35, 1 - r * 0.18); if (Y < -T * 6 || Y > H + T * 6) continue;
        each(V, per, (0.2 + 0.37 * r) % 1, per * 0.5, xw => { Q.quad(510, V.sx(xw), Y, per * 0.26 * T, 0, 0, T * 3.4, A.col, 0.42 * br * fade, 3.1 + r * 1.7, A.vio * 0.8, 0.45); if (!lf) { Q.glow(V.sx(xw), Y + T * 1.6, per * 0.2 * T, A.col, 0.06 * br * fade, 0.25); Q.quad(510, V.sx(xw + per * 0.31), Y - T * 2.2, per * 0.2 * T, 0, 0, T * 2.8, r % 2 ? (A.acc || '#F2A7C6') : (A.acc2 || '#A8E8FF'), 0.24 * br * fade, 6.2 + r * 2.3, A.vio * 1.3, 0.3); } }); } } }
  /* v539 AB (the user, 2026-12-15: "more Aurora borealis in background and foreground too, like floating aura", the Split Iceberg):
     the sky all round the floating glacier holds great curtains of the aurora (LE-FX 516: two folding sheets each, green at the
     hem, teal, violet then rose toward the top) at two depths, each sliding past at its own share of the camera's move (0.42 far,
     0.72 near) so the sky has depth; cells of the screen's own size in that slid space, a curtain in most of them, its place,
     tint and size from the cell, so at most two or three are on the screen at once. lowFx: the far depth only.
     window.__AURB = 0 turns these and the floating aura (below) off. */
  const moreOff = () => HAS_W && window.__AURB === 0;
  const DEEP = [{ p: 0.42, cw: 1.25, ch: 0.95, hw: 0.5, hh: 0.36, al: 0.7, vio: 0.8, s: 41, tint: ['#5CF0A0', '#62E6C0', '#86F29C'] }, { p: 0.72, cw: 1.6, ch: 1.2, hw: 0.62, hh: 0.46, al: 0.6, vio: 1.1, s: 57, tint: ['#6CF2B4', '#5ED8E0', '#94F0A0'] }];
  function deepCurtains(Q, V, A, lf, br) { const W = V.W, H = V.H, T = V.T, cX = (W / 2 - V.sx(0)) / T, cY = (H / 2 - V.sy(0)) / T;
    for (let d = 0; d < (lf ? 1 : A.depths || 2); d++) { const D = DEEP[d], TN = A.tints ? A.tints[d] : D.tint, CW = W * D.cw, CH = H * D.ch, ox = cX * T * D.p, oy = cY * T * D.p;
      for (let j = Math.floor((oy - H) / CH); j <= Math.floor((oy + H) / CH); j++) for (let i = Math.floor((ox - W) / CW); i <= Math.floor((ox + W) / CW); i++) { if (hh(i, j, D.s) > 0.88) continue;
        const sc = 0.8 + 0.4 * hh(i, j, D.s + 3), X = (i + 0.2 + 0.6 * hh(i, j, D.s + 1)) * CW - ox + W / 2, Y = (j + 0.25 + 0.5 * hh(i, j, D.s + 2)) * CH - oy + H / 2, hw = W * D.hw * sc, hv = H * D.hh * sc;
        if (X + hw < 0 || X - hw > W || Y + hv < 0 || Y - hv > H) continue;
        Q.quad(A.solid ? 518 : 516, X, Y, hw, 0, 0, hv, TN[(hh(i, j, D.s + 4) * 3) | 0], D.al * br * (A.alK || 1), hh(i, j, D.s + 5) * 9, D.vio * A.vio, 0.2 + 0.3 * hh(i, j, D.s + 6) + (A.tints ? 10 : 0));
        if (!lf && !A.solid) Q.glow(X, Y + hv * 0.35, hw * 0.8, A.col, 0.04 * br, 0.2); } } }
  /* the floating aura over the play field (v539 AB): ribbons of aurora light (LE-FX 517) winding over the islands and the drop
     in the dungeon's own light (the stage's ground layer: over the floors, under the monsters, the pet and their marks, so they
     stay as clear as before), sliding past a little faster than the land (1.25 of the camera's move) so they read as nearer;
     fainter near the middle of the screen, where the pet is; a few motes of light drifting with them. lowFx: one ribbon, fainter,
     no motes. One GPU pass of a few quads; nothing painted per frame. */
  const AURC = { glacier: { k: 517, c: ['#6CF08A', '#8CF07A', '#58F0A0'], m: '#D0FFD8', al: 0.45 }, observatory: { k: 517, c: ['#F48AC8', '#C08CFF', '#FFA0C0'], m: '#FFE0F4', al: 0.45 }, whiteout: { k: 519, c: ['#86C4FF', '#A6D6FF', '#74B6F6'], m: null, al: 0.45 } };   /* v541 IR: each land's own aura (the Summit's laid over its white, solid) */
  function aura(c, X, land) { if (typeof AUR_VOID !== 'undefined' && AUR_VOID && AUR_VOID.on()) return;   /* v654 HD: (382: no pass of light over the land) */ const AC = AURC[land] || AURC.glacier; if (moreOff() || !X || !X.g) return; const F = gpuF(); if (!F) return; const W = X.W(), H = X.H(), T = X.Tz(), t = X.g.t, lf = lowFx(); if (!(T > 0) || !(W > 0)) return;
    const p = 1.25, cX = (W / 2 - X.sx(0)) / T, cY = (H / 2 - X.sy(0)) / T, CW = W * 1.35, CH = H * 0.5, ox = cX * T * p + t * W * 0.012, oy = cY * T * p; let n = 0;
    let Q = null; try { Q = F.begin(c, null); } catch (e) { return; }
    for (let j = Math.floor((oy - H) / CH); j <= Math.floor((oy + H) / CH); j++) for (let i = Math.floor((ox - W) / CW); i <= Math.floor((ox + W) / CW); i++) { if (hh(i, j, 71) > 0.8 || (lf && n >= 1)) continue;
      const X0 = (i + 0.5 + 0.3 * (hh(i, j, 72) - 0.5)) * CW - ox + W / 2, Y0 = (j + 0.5) * CH - oy + H / 2 + Math.sin(t * 0.21 + i * 1.7 + j) * H * 0.03, hw = W * (0.7 + 0.25 * hh(i, j, 73)), hv = H * (0.13 + 0.05 * hh(i, j, 74));
      if (X0 + hw < 0 || X0 - hw > W || Y0 + hv < -H * 0.1 || Y0 - hv > H * 1.1) continue; n++;
      const an = (hh(i, j, 75) - 0.5) * 0.36 + Math.sin(t * 0.07 + i) * 0.04, ca = Math.cos(an), sa = Math.sin(an), mid = Math.abs(Y0 - H / 2) / H, k = (0.4 + 0.6 * ss(0.06, 0.32, mid)) * (lf ? 0.6 : 1);
      Q.quad(AC.k, X0, Y0, hw * ca, hw * sa, -hv * sa, hv * ca, AC.c[(hh(i, j, 76) * 3) | 0], AC.al * k, hh(i, j, 77) * 9, 0.6 + 0.4 * hh(i, j, 78), 0.2 + 0.25 * hh(i, j, 79) + (land && land !== 'glacier' ? 10 : 0));
      if (!lf && AC.m) for (let m = 0; m < 4; m++) { const u = md(t * 0.03 * (0.6 + hh(m, i, 80)) + hh(m, j, 81), 1), mx = X0 + (u * 2 - 1) * hw * ca * 0.8, my = Y0 + (u * 2 - 1) * hw * sa * 0.8 - hv * 0.4 + Math.sin(t * 0.6 + m * 2.1) * hv * 0.3, a = Math.sin(u * Math.PI) * 0.35 * k;
        Q.glow(mx, my, T * 0.22, AC.m, a * 0.5); Q.glow(mx, my, T * 0.06, '#FFFFFF', a); } }
    if (Q.nl || Q.ns) { STATS.aura = (STATS.aura || 0) + 1; try { F.flush(c); } catch (e) {} } }
  function airLight(Q, V, L, lf, t) { const T = V.T, W = V.W, H = V.H, yt = dy => V.sy(V.top + dy), yb = dy => V.sy(V.bot + dy);
    // the aurora's light on the cloud sea far below
    if (L.aurora && !L.aurora.deepOnly) each(V, L.per, 0.5, L.per * 0.7, xw => { const Ys = yb(4.2); if (Ys > -T * 3 && Ys < H + T * 3) Q.glow(V.sx(xw), Ys, L.per * 0.37 * T, L.aurora.col, 0.1 * (L.aurora.bright || 1), 0.08); });
    // blowing snow streaming across the drop (whiteout), and rime motes drifting in the depths (all lands)
    if (L.snow) for (let i = 0; i < (lf ? 2 : 4); i++) { const Y = yt(-2 + i * 3.5) + Math.sin(t * 0.3 + i) * T * 0.4; Q.quad(511, W / 2, Y, W * 0.75, 0, 0, T * 1.6, '#8EA8C4', 0.55, i * 1.7, 0.6 + i * 0.2, 0.6); Q.glow(W * (0.2 + 0.25 * i), Y, T * 4, '#FFFFFF', 0.12, 0.2); }
    { const G = 12, cX = (W / 2 - V.sx(0)) / T, cY = (H / 2 - V.sy(0)) / T, gc = L.snow ? '#FFFFFF' : '#DDF4FF';   /* v536 AU: glittering ice crystals adrift, world-anchored squares of 12 tiles, one quad each */
      for (let gy = Math.floor((cY - H / 2 / T) / G); gy <= Math.ceil((cY + H / 2 / T) / G); gy++) for (let gx = Math.floor((cX - W / 2 / T) / G); gx <= Math.ceil((cX + W / 2 / T) / G); gx++) { const X = V.sx((gx + 0.5) * G), Y = V.sy((gy + 0.5) * G); Q.quad(515, X, Y, G * T * 0.5, 0, 0, G * T * 0.5, gc, L.snow ? 0.55 : 0.85, hh(gx, gy, 95) * 9, lf ? 0.12 : 0.22, 18); } }
    const C = 5, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T, gx0 = Math.floor((camX - W / 2 / T) / C) - 1, gx1 = Math.ceil((camX + W / 2 / T) / C) + 1, gy0 = Math.floor((camY - H / 2 / T) / C) - 1, gy1 = Math.ceil((camY + H / 2 / T) / C) + 1;
    const mc = L.snow ? '#FFFFFF' : L.aurora ? '#DFF6FF' : '#FFFFFF';
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { if (hh(gx, gy, 91) > (lf ? 0.3 : 0.6)) continue; const ph = hh(gx, gy, 92), u = md(t * 0.04 * (0.6 + ph) + ph, 1), xw = (gx + hh(gx, gy, 93)) * C + (u - 0.5) * C * (L.snow ? 3 : 1), yw = (gy + hh(gx, gy, 94)) * C + (u - 0.5) * C * 1.4;
      const X = V.sx(xw), Y = V.sy(yw); if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue; const a = Math.sin(u * Math.PI) * 0.5; Q.glow(X, Y, T * 0.1, mc, a * 0.5); Q.glow(X, Y, T * 0.03, '#FFFFFF', a * 0.8); } }

  /* ======================= the backdrop past the land (GAP_EXT) ======================= */
  if (HAS_W) window.GAP_EXT = window.GAP_EXT || {};
  const GAPX = HAS_W ? window.GAP_EXT : {};
  // where the far view will be seen: the gaps on the screen and one tile round them (and past the map's edge), as rectangles
  // (runs of tiles along each row, rows with the same runs joined): the GPU's light is laid only inside them (v434 PO / v463 SS)
  const SRC = [], SRP = [], SRQ = [];
  function seenRects(X, W, H) { const M = X.M; if (!M || !M.G || !(W > 0) || !(H > 0)) return 0; const G = M.G, MW = M.MW, MH = M.MH, T = X.Tz(), ox = X.sx(0), oy = X.sy(0); if (!(T > 0)) return 0;
    const TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5;
    const open = (x, y) => { if (x < 0 || y < 0 || x >= MW || y >= MH) return true; const g = G[y * MW + x]; return g === TG || g === TB; };
    const tx0 = Math.floor(-ox / T) - 1, tx1 = Math.floor((W - ox) / T) + 1, ty0 = Math.floor(-oy / T) - 1, ty1 = Math.floor((H - oy) / T) + 1;
    const seen = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (open(x + i, y + j)) return true; return false; };
    SRC.length = 0; SRP.length = 0; let n = 0, rowStart = 0;
    for (let ty = ty0; ty <= ty1; ty++) { SRQ.length = 0; let s = null; for (let tx = tx0; tx <= tx1 + 1; tx++) { const v = tx <= tx1 && seen(tx, ty); if (v && s === null) s = tx; else if (!v && s !== null) { SRQ.push(s, tx); s = null; } }
      const same = SRQ.length === SRP.length && SRQ.every((q, i) => q === SRP[i]);
      if (!same) { for (let i = 0; i < SRP.length; i += 2) { SRC.push(SRP[i], rowStart, SRP[i + 1], ty); n++; } SRP.length = 0; for (const q of SRQ) SRP.push(q); rowStart = ty; }
      if (n > 40) return 0; }
    for (let i = 0; i < SRP.length; i += 2) { SRC.push(SRP[i], rowStart, SRP[i + 1], ty1 + 1); n++; } if (n > 40) return 0;
    let k = 0; for (let i = 0; i < n * 4; i += 4) { const x0 = Math.max(0, SRC[i] * T + ox), y0 = Math.max(0, SRC[i + 1] * T + oy), x1 = Math.min(W, SRC[i + 2] * T + ox), y1 = Math.min(H, SRC[i + 3] * T + oy); if (x1 > x0 && y1 > y0) { SRC[k] = x0; SRC[k + 1] = y0; SRC[k + 2] = x1; SRC[k + 3] = y1; k += 4; } }
    SRC.length = k; if (!k) return -1;   /* (no gap on the screen: nothing of the far view can be seen) */ let a = 0; for (let i = 0; i < k; i += 4) a += (SRC[i + 2] - SRC[i]) * (SRC[i + 3] - SRC[i + 1]); STATS.seenN = k / 4; STATS.seenA = +(a / (W * H)).toFixed(3);
    return a > W * H * 0.85 ? 0 : k / 4; }
  // the GPU's rectangles: one pass each, so the bounding box unless the rectangles leave out more than 40% of it (then <= 4)
  const GRC = [];
  function coarse(R, n) { GRC.length = 0; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, a = 0; for (let i = 0; i < n * 4; i += 4) { x0 = Math.min(x0, R[i]); y0 = Math.min(y0, R[i + 1]); x1 = Math.max(x1, R[i + 2]); y1 = Math.max(y1, R[i + 3]); a += (R[i + 2] - R[i]) * (R[i + 3] - R[i + 1]); }
    if (n <= 4 && a < (x1 - x0) * (y1 - y0) * 0.6) { for (let i = 0; i < n * 4; i++) GRC.push(R[i]); return n; } GRC.push(x0, y0, x1, y1); return 1; }
  for (const [gap, land] of Object.entries(LAND_OF)) { const L = LANDS[land];
    GAPX[gap] = { base: L.base,
      paint(c, S, R) { c.fillStyle = L.base; c.fillRect(0, 0, S, S); for (let i = 0; i < 20; i++) { c.fillStyle = land === 'whiteout' ? `rgba(255,255,255,${0.2 + R() * 0.3})` : `rgba(220,240,255,${0.1 + R() * 0.35})`; c.beginPath(); c.arc(R() * S, R() * S, R() < 0.1 ? 1.2 : 0.6, 0, TAU); c.fill(); } },
      back(c, o) { let V = null; const Lv = LIVE;
        if (Lv && Lv.X && Lv.land === land) { try { V = view(Lv.X, land); V.W = o.W; V.H = o.H; V.k = o.k || 1; V.t = o.t; } catch (e) { V = null; } }
        if (!V) { const T = Math.max(24, Math.min(o.W, o.H) / 10), cx = o.wx / T, cy = o.wy / T; V = { W: o.W, H: o.H, T, sx: x => (x - cx) * T + o.W / 2, sy: y => (y - cy) * T + o.H / 2, t: o.t, land, top: cy - 6, bot: cy + 6, k: o.k || 1 }; }
        const rn = Lv && Lv.X ? seenRects(Lv.X, o.W, o.H) : 0, gn = rn > 0 ? coarse(SRC, rn) : 0;
        if (rn < 0) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); STATS.hidden = (STATS.hidden || 0) + 1; return; }   // (the land covers the screen: the base colour only, no pictures, no GPU pass)
        try { vista(c, V, { gpu: !!(Lv && Lv.X), rn, rects: SRC, gn, grects: GRC }); } catch (e) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); } } }; }
  const OLDB = {};
  function install() { if (typeof BIOMES === 'undefined') return; for (const [gap, land] of Object.entries(LAND_OF)) { const B = BIOMES[land]; if (!B || B.__asky) continue; B.__asky = 1; const old = B.gap; OLDB[land] = old;
    try { Object.defineProperty(B, 'gap', { configurable: true, enumerable: true, get: () => (off() || !(HAS_W && window.BELPROPS) ? old : gap), set: () => {} }); } catch (e) { B.gap = gap; } } }
  install();

  /* ======================= the stage: its land's top and bottom edges ======================= */
  function stageOf(X) { const M = X.M, F = X.F || {}, land = LANDS[F.biome] ? F.biome : 'glacier', TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
    let y0 = 1e9, y1 = -1e9; if (M && M.G) { const G = M.G, MW = M.MW, MH = M.MH; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const g = G[y * MW + x]; if (g !== TG && g !== TS) { if (y < y0) y0 = y; if (y > y1) y1 = y; } } }
    if (!(y1 >= y0)) { y0 = X.me.y - 8; y1 = X.me.y + 8; } return { X, land, top: y0, bot: y1 + 1 }; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.aurora; if (!Rf || Rf.__asky) return; Rf.__asky = 1;
    const oe = Rf.everyStage; Rf.everyStage = function (X) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; } try { LIVE = X.F && X.F.fiend ? null : stageOf(X); } catch (e) { LIVE = null; }
      if (LIVE && AURC[LIVE.land] && X.F && X.F.biome === LIVE.land && !off()) { const g0 = a.drawGround, ld = LIVE.land; a = Object.assign({}, a, { drawGround(c) { if (g0) g0.call(this, c); try { aura(c, X, ld); } catch (e) {} } }); }   /* v541 IR: all three lands */   /* v539 AB: the floating aura */
      return a; };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { hookArena(); b = warm(P); } catch (e) {} return a.concat(b); }; } catch (e) {} }
  hookRift();
  function release() { const n = CACHE.size; CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); CACHE.clear(); STATS.released += n; }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__asky) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; } }; for (const k in od) f[k] = od[k]; f.__asky = 1; DunWorld.dropProps = f; } catch (e) {} }
  hookRelease();
  function warm(P) { if (typeof AUR_VOID !== 'undefined' && AUR_VOID && AUR_VOID.on()) return [];   /* v654 HD: (382 paints its own) */ if (off() || !P || !(P.T > 0) || !P.F) return []; const land = LANDS[P.F.biome] ? P.F.biome : null; if (!land || P.F.fiend) return []; const L = LANDS[land], k = Math.min(3, P.k || 1) * DRAWK.world, T = P.T, jobs = [], job = f => jobs.push(() => { try { f(); } catch (e) {} });
    job(() => rangeStrip(land, 'range2', sP(T * k))); job(() => rangeStrip(land, 'range', sP(T * k))); job(() => seaStrip(land, sP(T * k))); if (L.stars) job(() => starTile(land, Math.min(2, k)));
    for (const layer of ['far', 'near']) job(() => farTile(land, layer, Math.min(layer === 'far' ? 18 : 24, pP(T * FAR[layer].z * k))));   /* v536 AU */
    for (const it of L.isles) { job(() => isle(land, it.v, pP(T * k * it.s))); if (it.prop && HAS_W && window.AUR_PROPS) job(() => window.AUR_PROPS.sprite(it.prop, it.pv || 0, Math.round(T * k * it.s * 0.7), L.L)); }
    return jobs; }

  /* ======================= the arenas: the fight's cached sky is this view, still ======================= */
  const MINE = { thul: 'glacier', nivora: 'observatory', ahuul: 'whiteout' };
  function wrapDef(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__asky || typeof D.sky !== 'function') return; D.__asky = 1; const os = D.sky;
      D.sky = function (c, W, H, t, cam, T) { if (!off() && HAS_W && window.BELPROPS) { try { c.save(); const land = MINE[id], L = LANDS[land], V = { W, H, T, sx: x => (x - cam.x) * T + W / 2, sy: y => (y - cam.y) * T + H / 2, t: 0, land, top: cam.y - (id === 'thul' ? 12 : 14), bot: cam.y + 13, k: kOf(c) }; vista(c, V, { gpu: false }); c.restore(); STATS.arena++; return; } catch (e) { try { c.restore(); } catch (e2) {} } }
        return os.apply(this, arguments); }; } catch (e) {} }
  /* the arenas' floors: the fight's own ground (its shape, its marks and telegraphs' ground) painted as before, then the land's
     floor texture (20s6d: wind-packed snow and blue ice, the observatory's flagstones, the summit's powder) laid into it with an
     overlay and a soft light, so it carries the land's detail and light at Rift 03 / 04's grain without changing what it shows */
  const LN = { thul: 'glacier', nivora: 'obs', ahuul: 'white' };
  function wrapGround(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__askyg || typeof D.paintGround !== 'function') return; D.__askyg = 1; const og = D.paintGround;
      D.paintGround = function (c, A2) { const r = og.apply(this, arguments); if (typeof AUR_GROUND !== 'undefined' && AUR_GROUND && AUR_GROUND.on() || /* v654 HD: (381's floor: nothing is laid over it) */ off() || !(HAS_W && window.AUR_PROPS && window.BELPROPS)) return r;
        try { const m = c.getTransform(), P = Math.max(8, Math.min(72, Math.round(Math.hypot(m.a, m.b)))), t = window.AUR_PROPS.tex('floor:' + LN[id], P); if (!t) return r; const R = A2.R;
          const pat = c.createPattern(t.cv, 'repeat'); if (!pat) return r; try { pat.setTransform(new DOMMatrix([1 / t.P, 0, 0, 1 / t.P, 0, 0])); } catch (e) { return r; }
          c.save(); c.beginPath(); c.arc(0, 0, R + 0.2, 0, TAU); c.clip(); c.fillStyle = pat; c.globalCompositeOperation = id === 'ahuul' ? 'multiply' : 'overlay'; c.globalAlpha = id === 'ahuul' ? 0.35 : 0.75; c.fillRect(-R - 1, -R - 1, R * 2 + 2, R * 2 + 2);
          c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.45; c.fillRect(-R - 1, -R - 1, R * 2 + 2, R * 2 + 2);
          const g = c.createRadialGradient(0, 0, R * 0.5, 0, 0, R + 0.2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, id === 'ahuul' ? 'rgba(150,175,200,.22)' : 'rgba(4,10,24,.3)'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = g; c.fillRect(-R - 1, -R - 1, R * 2 + 2, R * 2 + 2); c.restore(); STATS.arenaFloor = (STATS.arenaFloor || 0) + 1; } catch (e) {}
        return r; }; } catch (e) {} }
  function hookArena() { for (const id in MINE) { wrapDef(id); wrapGround(id); } }
  if (typeof setTimeout === 'function') setTimeout(() => hookArena(), 0);   // (the boss files load after this one)

  const API = { vista, view, release, warm, aura, LANDS, stageOf, install, OLDB, rangeStrip, seaStrip, isle, seenRects, arena: { hook: hookArena, MINE },
    get LIVE() { return LIVE; }, set LIVE(v) { LIVE = v; },
    get stats() { return Object.assign({ cached: CACHE.size, px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) }, STATS); } };
  if (HAS_W) window.AUR_SKY = API;
  return API;
})();
