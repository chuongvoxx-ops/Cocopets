/* ---------- v476 HE: the Hollow Moon's far views (Rift 08: its three lands and its three boss arenas) ----------
   What is seen past the edge of the playable land, at Rift 06 / 07's standard (20u6e, 20zb4). Each land is one landscape fixed in
   the world (a thing's place on the screen is its place in the world minus the camera: nothing slides with the camera, nothing pops
   when the stage changes, and the layout repeats along x every `per` tiles so a stage of any width is covered). Over the land's top
   edge is its skyline; under its bottom edge the depth; beside it the gulf between:
     mare (the Mare of Ash): the black sky of the moon, thick with stars, the galaxy's band across it; Gaia hanging blue and green
       over the horizon, her night side dark and her limb of air lit; a skyline of crater rims, the hard sun on their crests, and
       grey highlands beyond; far below a haze of moon dust; chunks of the crust drifting in the weak pull (a boulder, an obelisk,
       a spire still standing on them); dust motes rising.
     shafts (the Hollow Shafts): the hollow inside the moon: pillars of rock capped with moonstone, the cavern's far wall in its
       arches, a great glow of moonstone light far above; far below the hollow's depth glowing blue; floating boulders carrying
       crystals and gravity rings; sparks of moonstone drifting.
     innertide (the Moon Castle): the black sun (a disc of nothing ringed in gold, its corona combed out) over a skyline of white
       domes, minarets and gateways with lit windows; palaces beyond; far below the reflecting pools, black water holding the
       stars; marble terraces drifting with a cypress, a pavilion, a lantern on them; gold motes.
   Pictures (the skylines, the depths, the stars, Gaia: 2D painted once per sharpness; the drifting fragments: BELPROPS.kit through
   MOON_PROPS in each land's light) are kept until the stage closes (DunWorld.dropProps, chained). The light is the GPU painter's
   (FGFX: HE-FX 701 the galaxy's band, 702 Gaia's air; the shared 620 for the black sun's corona and 621 for the dust's drift, with
   glows), lowFx respected, laid only where the far view can be seen (the gaps' rectangles, as v472 YE). Without the GPU the
   pictures stay and the light is left out.
   The arenas (the Great Crater, the Balance Hall, the Heart of the Moon): the fight's cached sky is its land's view, still
   (FIEND_DEFS[id].sky wrapped at run time: the boss files untouched; Ylth-Mora's own dawn kept for her death), and their floors
   carry the land's material grain laid into them (FIEND_DEFS[id].paintGround wrapped: the fight's own ground, its marks and shape,
   painted first as before).
   Hooks: BIOMES.mare / shafts / innertide .gap -> 'moonash' / 'moondeep' / 'mooncastle' (getters: the old 'lunarvoid' /
   'hollowdeep' / 'moonpool' while window.__MSKY is 0 or the painter is off) with their GAP_EXT backdrops; RIFT_BY_ID.moon.everyStage
   (chained: the stage's horizon) and .preload (chained: the pictures painted on the loading screen).
   v619 HV: a stage laid in the open void (the redesigned fight stages: big floating areas) gets the open view instead, every depth
   fixed in the world in parallax (20zi4b-moon-sky2.js, MOON_SKY2; stageOf marks it open, back() hands it over); the trials, the puzzle
   rooms and the arenas keep this one. window.__MSKY2 = 0: this view everywhere.
   window.__MSKY = 0 turns all of it off; __MSKY_GL = 0 the GPU's part only. API (global MOON_SKY). */
var MOON_SKY = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__MSKY === 0 || window.__MOONP === 0);
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const md = (a, n) => ((a % n) + n) % n;
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const hex = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? Math.max(0.5, Math.min(3, Math.hypot(m.a, m.b))) : 1) * DRAWK.world /* v680 */; };
  const STATS = { painted: 0, paintMs: 0, frames: 0, quads: 0, released: 0, arena: 0, arenaFloor: 0 };
  function pvn(x, y, p, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = p | 0 || 1;
    const X0 = ((xi % q) + q) % q, X1 = (X0 + 1) % q, Y0 = ((yi % q) + q) % q, Y1 = (Y0 + 1) % q, a = hh(X0, Y0, s), b = hh(X1, Y0, s), c = hh(X0, Y1, s), d = hh(X1, Y1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const pn1 = (x, p, s) => pvn(x, 0.5, p, s), pf1 = (x, p, s) => pn1(x, p, s) * 0.55 + pn1(x * 2, p * 2, s + 3) * 0.28 + pn1(x * 4, p * 4, s + 5) * 0.12 + pn1(x * 8, p * 8, s + 7) * 0.05;
  const vn = (x, y, s) => pvn(x, y, 1 << 20, s), fbm = (x, y, s) => vn(x, y, s) * 0.52 + vn(x * 2.1, y * 2.1, s + 7) * 0.3 + vn(x * 4.3, y * 4.3, s + 13) * 0.18;
  const MS = '#A9C8F0', MS_HI = '#E2EEFF', VIO = '#B9A6FF', GOLD = '#E8C46A', GOLD_HI = '#FFF0B8';

  /* ======================= the lands ======================= (ys: tiles relative to the land's top edge (t) or bottom edge (b)) */
  const LANDS = {
    mare: { gap: 'moonash', base: '#03040A', per: 40, L: 'ash', zen: '#000002', sky: '#02030A', hor: '#0C1024', deep: '#020309', sea: '#2E3140', seaHi: '#7C8090', seaSh: '#04050C', depth: 'dust', stars: 1,
      range: { t: -0.8, h: 4.6, sh: '#14161F', lit: '#8E92A2', rim: '#F6F8FF', haze: '#10142A', seed: 11, style: 'craters', lights: [] }, range2: { t: -2.8, h: 4.4, sh: '#0E1018', lit: '#3A3E50', rim: '#C8D0E8', haze: '#0C1024', seed: 17, style: 'highlands', lights: [] },
      earth: { fx: 0.28, t: -9.0, b: 3.2, r: 2.1, sun: -2.4 }, galaxy: { fx: 0.62, t: -11.5, w: 26, h: 3.6, rot: -0.28, col: '#8A94C8' }, drift: '#B9BCC6', motes: '#E4E6EC',
      isles: [{ fx: 0.14, b: 5, s: 1.0, v: 0, prop: 'moonrock', pv: 1 }, { fx: 0.55, b: 9, s: 0.8, v: 1, prop: 'obelisk', pv: 0 }, { fx: 0.86, b: 4, s: 0.7, v: 2, prop: 'moonspire', pv: 0 }, { fx: 0.4, t: -3.4, s: 0.5, v: 1, prop: 'moonrock', pv: 0 }] },
    shafts: { gap: 'moondeep', base: '#08061A', per: 36, L: 'deep', zen: '#020108', sky: '#080620', hor: '#221E54', deep: '#060518', sea: '#2A3A8A', seaHi: '#BFD6FF', seaSh: '#04031A', depth: 'glow', stars: 0,
      range: { t: -0.8, h: 5.4, sh: '#110F2A', lit: '#4E4C78', rim: '#A9C8F0', haze: '#1E1A44', seed: 23, style: 'pillars', lights: ['#A9C8F0', '#E2EEFF', '#B9A6FF'] }, range2: { t: -3.2, h: 5.6, sh: '#0C0A22', lit: '#2A2850', rim: '#7A88D8', haze: '#181440', seed: 29, style: 'cavern', lights: ['#A9C8F0'] },
      glow: { fx: 0.66, t: -10.5, r: 5.0, col: '#5A7AD8' }, drift: '#7A8CE0', motes: MS_HI, rings: 1,
      isles: [{ fx: 0.18, b: 5, s: 1.0, v: 0, prop: 'moonstone', pv: 0 }, { fx: 0.6, b: 8.5, s: 0.8, v: 1, prop: 'gravring', pv: 0 }, { fx: 0.88, b: 4, s: 0.7, v: 2, prop: 'moonstone', pv: 1 }, { fx: 0.4, t: -3.6, s: 0.55, v: 1, prop: null }] },
    innertide: { gap: 'mooncastle', base: '#050A18', per: 40, L: 'castle', zen: '#010208', sky: '#050A1C', hor: '#1C2A4C', deep: '#060C1C', sea: '#163460', seaHi: '#C8DCFF', seaSh: '#03060E', depth: 'pool', stars: 1,
      range: { t: -0.8, h: 5.8, sh: '#2E3656', lit: '#C9C6C0', rim: '#FFF0B8', haze: '#1C2A4C', seed: 31, style: 'palace', lights: ['#FFE6A0', '#FFF0B8'] }, range2: { t: -3.0, h: 5.2, sh: '#1A2240', lit: '#56607E', rim: '#E8C46A', haze: '#16223E', seed: 37, style: 'domes', lights: ['#FFE6A0'] },
      sun: { fx: 0.66, t: -10.0, r: 2.3, col: GOLD }, drift: '#7FA0D8', motes: GOLD_HI,
      isles: [{ fx: 0.16, b: 5, s: 1.0, v: 0, prop: 'cypress', pv: 0 }, { fx: 0.58, b: 8.5, s: 0.8, v: 1, prop: 'chhatri', pv: 0 }, { fx: 0.87, b: 4, s: 0.7, v: 2, prop: 'moonlantern', pv: 0 }, { fx: 0.38, t: -3.4, s: 0.5, v: 1, prop: 'cypress', pv: 1 }] } };
  const LAND_OF = {}; for (const k in LANDS) LAND_OF[LANDS[k].gap] = k;

  /* ======================= the pictures ======================= */
  const CACHE = new Map();
  const keep = (key, f) => { let s = CACHE.get(key); if (s) return s; const t0 = now(); s = f(); if (s) { CACHE.set(key, s); STATS.painted++; STATS.paintMs += now() - t0; } return s; };
  const onion = t => { const T = [[0, 0.7], [0.15, 0.95], [0.3, 1.02], [0.45, 0.98], [0.58, 0.82], [0.68, 0.55], [0.76, 0.28], [0.84, 0.1], [1, 0]]; if (t <= 0) return 0.7; for (let i = 1; i < T.length; i++) if (t <= T[i][0]) { const a = T[i - 1], b = T[i], u = (t - a[0]) / (b[0] - a[0]); return lerp(a[1], b[1], u); } return 0; };
  // the skyline behind the land's top edge, per tiles wide (it repeats), h tall, in its style:
  //   craters: low crater rims (two crests and a dip, the hard sun on the crests), boulders on them
  //   highlands: the rounded grey massifs beyond
  //   pillars: rock pillars capped with moonstone, their crystals catching the light, rubble between
  //   cavern: the hollow's far wall, its great arches
  //   palace: white onion domes on drums, minarets with balconies, gateways, lit windows; gold finials
  //   domes: far palaces in the haze
  function rangeStrip(land, which, P) { const L = LANDS[land], R0 = L[which], per = L.per; return keep(`range|${land}|${which}|${P}`, () => {
    const W = Math.round(per * P), H = Math.round(R0.h * P), cv = mkc(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, lit = hex(R0.lit), sh = hex(R0.sh), rim = hex(R0.rim), hz = hex(R0.haze), sty = R0.style, LC = R0.lights.map(hex);
    const ridge = new Float32Array(W + 1), kindA = new Uint8Array(W + 1), seg = (u, w) => { const i = Math.floor(u / w); return { i, f: md(u, w) / w, h: hh(md(i, Math.round(per / w)), 1, R0.seed) }; };
    for (let x = 0; x <= W; x++) { const u = x / P; let r, kd = 0;
      if (sty === 'craters') { const s = seg(u, 8), big = s.h > 0.35, rim = q => Math.exp(-Math.pow(q / 0.16, 2)), cr = big ? (0.09 + 0.14 * s.h) * ss(0.0, 0.22, s.f) * ss(1.0, 0.78, s.f) * (0.62 + 0.38 * Math.max(rim(s.f - 0.24), rim(s.f - 0.76))) : 0; r = 0.14 + 0.16 * pf1(u / per * 9, 9, R0.seed) + cr + 0.02 * pn1(u / per * 80, 80, R0.seed + 1); }
      else if (sty === 'highlands') { r = 0.25 + 0.6 * Math.pow(pf1(u / per * 5, 5, R0.seed), 1.25) + 0.03 * pn1(u / per * 40, 40, R0.seed + 1); }
      else if (sty === 'pillars') { const s = seg(u, 2.4), cx = Math.abs(s.f - 0.5 - (hh(s.i, 7, R0.seed) - 0.5) * 0.3) * 2, wd = 0.18 + 0.2 * hh(s.i, 8, R0.seed), tall = s.h > 0.5; if (tall && cx < wd) { const top = 0.35 + 0.6 * (s.h - 0.5) * 2, tip = cx < wd * 0.55 ? (wd * 0.55 - cx) * 1.2 : 0; r = top - Math.pow(cx / wd, 4) * 0.06 + tip; kd = tip > 0 ? 1 : 2; } else r = 0.12 + 0.14 * pf1(u / per * 14, 14, R0.seed); }
      else if (sty === 'cavern') { r = 0.42 + 0.42 * pf1(u / per * 7, 7, R0.seed) + 0.06 * pn1(u / per * 60, 60, R0.seed + 2); }
      else if (sty === 'palace') { const s = seg(u, 3.2), cx = Math.abs(s.f - 0.5) * 2, k = hh(s.i, 3, R0.seed);
        if (k < 0.42) { const drum = 0.3, dh = 0.3 + 0.06 * s.h, w = 0.7; r = cx < w * 0.62 ? drum : 0.2; for (let q = 0; q < 1; q += 0.015) if (cx < w * onion(q) * 0.95) r = Math.max(r, drum + q * dh); if (cx < 0.03) r = Math.max(r, drum + dh + 0.08); kd = 1; }
        else if (k < 0.66) { r = cx < 0.09 ? 0.86 + 0.06 * s.h : cx < 0.6 ? 0.26 : 0.2; if (cx < 0.025) r += 0.06; kd = cx < 0.09 ? 2 : 0; }
        else if (k < 0.84) { r = cx < 0.6 ? 0.55 : 0.22; kd = 3; } else { r = 0.22 + (md(s.f * 10, 1) < 0.5 ? 0.03 : 0); } }
      else { const s = seg(u, 2.4), cx = Math.abs(s.f - 0.5) * 2; r = 0.25 + 0.12 * s.h; let q = 0; for (; q < 1; q += 0.03) if (cx < 0.62 * onion(q)) r = Math.max(r, 0.25 + 0.12 * s.h + q * 0.2); if (cx < 0.03) r += 0.05; }
      ridge[x] = H * clamp(r, 0.04, 0.98); kindA[x] = kd; }
    for (let x = 0; x < W; x++) { const top = H - ridge[x], u = x / P;
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const dz = (y - top) / P, k = (y - top) / Math.max(1, H - top), zz = (H - y) / P; let r, g, b, lk = 0, lc = null;
        const sl = (ridge[Math.min(W, x + 2)] - ridge[Math.max(0, x - 2)]) / 4, face = ss(-0.35, 0.35, sl * 1.4 + 0.15);
        if (sty === 'craters' || sty === 'highlands') { const n = pvn(u * 3, zz * 3, Math.round(per * 3), R0.seed + 9), s0 = clamp(face * 0.8 + 0.2 * n - dz * 0.25, 0, 1); r = lerp(sh[0], lit[0], s0); g = lerp(sh[1], lit[1], s0); b = lerp(sh[2], lit[2], s0); if (pvn(u * 9, zz * 9, Math.round(per * 9), R0.seed + 3) > 0.82) { r *= 0.75; g *= 0.75; b *= 0.8; } }
        else if (sty === 'pillars') { const kd = kindA[x], crys = kd === 1 && dz < 0.5; let s0 = clamp(face * 0.7 + 0.15, 0, 1); r = lerp(sh[0], lit[0], s0); g = lerp(sh[1], lit[1], s0); b = lerp(sh[2], lit[2], s0);
          if (crys) { const c2 = LC[Math.floor(hh(Math.floor(u / 1.6), 5, R0.seed) * LC.length)]; r = lerp(r, c2[0], 0.75); g = lerp(g, c2[1], 0.75); b = lerp(b, c2[2], 0.75); lk = 0.25 * (1 - dz * 2); lc = c2; }
          else if (kd && md(zz * 2.2, 1) < 0.08) { r *= 0.75; g *= 0.75; b *= 0.8; } }
        else if (sty === 'cavern') { const n = fbm(u * 0.8, zz * 0.8, R0.seed), s0 = clamp(0.25 + 0.4 * n + face * 0.3, 0, 1); r = lerp(sh[0], lit[0], s0); g = lerp(sh[1], lit[1], s0); b = lerp(sh[2], lit[2], s0); const v = ss(0.012, 0.002, Math.abs(fbm(u * 1.4, zz * 1.4, R0.seed + 4) - 0.5)) * ss(0.55, 0.7, fbm(u * 0.5, zz * 0.5, R0.seed + 6)); if (v > 0.1 && LC.length) { lk = 0.5 * v; lc = LC[0]; } }
        else if (sty === 'palace') { const kd = kindA[x], s0 = kd === 1 ? 0.25 + 0.7 * ss(0.75, -0.6, (md(u, 3.2) / 3.2 - 0.5) * 2 / 0.7) : kd === 2 ? (md(u, 3.2) / 3.2 < 0.5 ? 0.9 : 0.55) : 0.75; r = lerp(sh[0], lit[0], s0); g = lerp(sh[1], lit[1], s0); b = lerp(sh[2], lit[2], s0);
          const tipGold = (kd === 1 || kd === 2) && dz < 0.12 && ridge[x] / H > 0.7; if (tipGold) { r = 232; g = 196; b = 106; }
          if (kd === 3 && Math.abs(md(u, 3.2) / 3.2 - 0.5) < 0.12 && zz < 0.55 * 0.75 * R0.h && zz > 0.05) { r *= 0.35; g *= 0.35; b *= 0.42; if (zz < 0.5 && LC.length) { lk = 0.35; lc = LC[0]; } }
          const wi = Math.floor(u / 0.4), wz = Math.floor(zz / 0.5), win = hh(wi, wz, R0.seed + 3) < 0.07 && Math.abs(md(u, 0.4) - 0.2) < 0.05 && md(zz, 0.5) > 0.12 && md(zz, 0.5) < 0.3 && dz > 0.3; if (win && LC.length) { lk = 0.9; lc = LC[1] || LC[0]; }
          if (Math.abs(zz - 0.22 * R0.h * 0.2) < 0.02) { r *= 0.85; g *= 0.85; b *= 0.85; } }
        else { const s0 = 0.4 + 0.4 * face; r = lerp(sh[0], lit[0], s0); g = lerp(sh[1], lit[1], s0); b = lerp(sh[2], lit[2], s0); const wi = Math.floor(u / 0.35), wz = Math.floor(zz / 0.45), win = hh(wi, wz, R0.seed + 3) < 0.05 && Math.abs(md(u, 0.35) - 0.17) < 0.04 && md(zz, 0.45) > 0.1 && md(zz, 0.45) < 0.25 && dz > 0.25; if (win && LC.length) { lk = 0.7; lc = LC[0]; } }
        const cr = Math.exp(-dz * dz / (sty === 'craters' || sty === 'highlands' ? 0.003 : 0.004)) * (sty === 'craters' || sty === 'highlands' ? ss(-0.2, 0.4, face) : 1); r = lerp(r, rim[0], cr * 0.8); g = lerp(g, rim[1], cr * 0.8); b = lerp(b, rim[2], cr * 0.8);
        const hzk = ss(0.35, 1, k) * 0.6; r = lerp(r, hz[0], hzk); g = lerp(g, hz[1], hzk); b = lerp(b, hz[2], hzk);
        if (lk > 0 && lc) { r = lerp(r, lc[0], lk); g = lerp(g, lc[1], lk); b = lerp(b, lc[2], lk); }
        const i = (y * W + x) * 4, aa = y < top + 1 ? clamp(y + 1 - top, 0, 1) : 1; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255 * aa; } }
    c.putImageData(im, 0, 0); return { cv, P, W, H }; }); }
  // the depth far below: moon dust billowing (pale grey, its crests sunlit), the hollow's glow (blue billows of light, bright rims),
  // the reflecting pools (black water, long ripples, stars held in it)
  function seaStrip(land, P) { const L = LANDS[land], per = L.per; return keep(`sea|${land}|${P}`, () => {
    const W = Math.round(per * P), H = Math.round(6 * P), cv = mkc(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, hi = hex(L.seaHi), mid = hex(L.sea), sh = hex(L.seaSh);
    for (let x = 0; x < W; x++) { const u = x / P, top = L.depth === 'pool' ? P * 0.6 : P * (0.5 + 1.0 * pf1(u / per * 9, 9, 41) + 0.35 * pn1(u / per * 31, 31, 43));
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const dz = (y - top) / P; let k;
        if (L.depth === 'pool') { const rip = Math.pow(Math.abs(Math.sin(u * 0.8 + dz * 14 + pn1(u / per * 20, 20, 45) * 6)), 24) * 0.35 * ss(4, 0, dz), st = hh(Math.floor(u * 14), Math.floor(dz * 9), 49) < 0.004 ? 0.7 : 0; k = clamp(0.12 + rip + st * ss(5, 0.5, dz) - dz * 0.02 + 0.3 * ss(0.4, 0, dz), 0, 1); }
        else { const bil = pvn(u * 0.6, dz * 0.8, Math.round(per * 0.6), 45), b2 = pvn(u * 1.5, dz * 1.6, Math.round(per * 1.5), 47), rimk = ss(0.6, 0.0, dz) * (0.55 + 0.45 * bil); k = clamp(rimk * (L.depth === 'glow' ? 0.85 : 0.65) + 0.12 * bil + 0.06 * b2 + 0.08 - dz * 0.07, 0, 1); }
        const i = (y * W + x) * 4; d[i] = k > 0.5 ? lerp(mid[0], hi[0], (k - 0.5) * 2) : lerp(sh[0], mid[0], k * 2); d[i + 1] = k > 0.5 ? lerp(mid[1], hi[1], (k - 0.5) * 2) : lerp(sh[1], mid[1], k * 2); d[i + 2] = k > 0.5 ? lerp(mid[2], hi[2], (k - 0.5) * 2) : lerp(sh[2], mid[2], k * 2);
        if (L.depth === 'dust' && hh(Math.floor(u * 14), Math.floor(dz * 14), 49) < 0.002) { d[i] = 230; d[i + 1] = 236; d[i + 2] = 255; }
        d[i + 3] = 255 * clamp(y + 1 - top, 0, 1) * (1 - ss(4.5, 6, dz + top / P)); } }
    c.putImageData(im, 0, 0); return { cv, P, W, H }; }); }
  // Gaia: her seas, her green and gold lands, white cloud swirls, lit from the sun's side; the night side falling to dark
  function earthPic(land, P) { const E = LANDS[land].earth; return keep(`earth|${land}|${P}`, () => { const R = E.r * P, S = Math.ceil(R * 2 + 4), cv = mkc(S, S), c = cv.getContext('2d'), im = c.createImageData(S, S), d = im.data, o = S / 2, sx = Math.cos(E.sun), sy = Math.sin(E.sun);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const nx = (x + 0.5 - o) / R, ny = (y + 0.5 - o) / R, q = nx * nx + ny * ny; if (q > 1.02) continue; const nz = Math.sqrt(Math.max(0, 1 - q)), lon = Math.atan2(nx, nz) * 1.3 + 0.6, lat = Math.asin(clamp(ny, -1, 1)) * 1.4;
      const land2 = fbm(lon * 1.6 + 3, lat * 1.6, 71), cl = fbm(lon * 2.4 - 5 + lat * 0.8, lat * 3.2, 73), ice = Math.abs(lat) > 1.75 ? 1 : 0;
      let r = 0.1, g = 0.3, b = 0.62; const sea = 0.85 + 0.25 * fbm(lon * 4, lat * 4, 75); r *= sea; g *= sea; b *= sea;
      if (land2 > 0.56) { const dry = ss(0.62, 0.72, fbm(lon * 3 + 9, lat * 3, 77)); r = lerp(0.24, 0.62, dry); g = lerp(0.46, 0.52, dry); b = lerp(0.22, 0.3, dry); }
      if (ice) { r = 0.92; g = 0.95; b = 1.0; }
      const ck = ss(0.55, 0.72, cl); r = lerp(r, 1, ck * 0.9); g = lerp(g, 1, ck * 0.9); b = lerp(b, 1, ck * 0.92);
      const lgt = clamp((nx * sx + ny * sy) * 0.95 + nz * 0.35, 0, 1), term = ss(-0.05, 0.25, lgt), shd = 0.05 + 1.0 * Math.pow(term, 0.8), spec = land2 <= 0.56 && ck < 0.3 ? Math.pow(Math.max(0, nx * sx * 0.6 + ny * sy * 0.6 + nz * 0.5), 30) * 0.5 * term : 0;
      const limb = Math.pow(1 - nz, 3) * 0.6 * (0.3 + 0.7 * term);
      r = r * shd + spec + limb * 0.45; g = g * shd + spec + limb * 0.7; b = b * shd + spec + limb * 1.0;
      const i = (y * S + x) * 4, a = clamp((1 - Math.sqrt(q)) * R + 0.6, 0, 1); d[i] = clamp(r, 0, 1) * 255; d[i + 1] = clamp(g, 0, 1) * 255; d[i + 2] = clamp(b, 0, 1) * 255; d[i + 3] = 255 * a; }
    c.putImageData(im, 0, 0); return { cv, R, S }; }); }
  // the black sun: a disc of nothing, a faint violet sheen within, a thin gold rim
  function sunPic(land, P) { const M = LANDS[land].sun; return keep(`sun|${land}|${P}`, () => { const R = M.r * P, S = Math.ceil(R * 2 + 8), cv = mkc(S, S), c = cv.getContext('2d'), o = S / 2;
    const g = c.createRadialGradient(o - R * 0.3, o - R * 0.35, R * 0.1, o, o, R); g.addColorStop(0, '#14101E'); g.addColorStop(0.7, '#06050C'); g.addColorStop(1, '#020205'); c.fillStyle = g; c.beginPath(); c.arc(o, o, R, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,232,160,.9)'; c.lineWidth = Math.max(1, R * 0.03); c.stroke();
    return { cv, R, S }; }); }
  // the stars (a wrapping tile fixed in the world): the moon's sky is black and thick with them; the hollow has none, only faint
  // moonstone specks and currents of pale light; the castle's sky holds stars and a little gold dust
  function starTile(land, P) { const L = LANDS[land]; return keep(`stars|${land}|${P}`, () => { const N = 8, S = Math.round(N * P), cv = mkc(S, S), c = cv.getContext('2d'), R = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)(land.length * 977 + 5), wrap = f => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) f(ox, oy); };
    if (L.stars) { const n = land === 'mare' ? 150 : 110; for (let i = 0; i < n; i++) { const x = R() * S, y = R() * S, b = R(), sz = b > 0.96 ? P * 0.055 : b > 0.8 ? P * 0.034 : P * 0.02, col = R() < 0.15 ? '191,212,255' : R() < 0.1 ? '255,232,192' : '255,255,255'; c.fillStyle = `rgba(${col},${0.3 + R() * 0.7})`; c.beginPath(); c.arc(x, y, Math.max(0.5, sz), 0, TAU); c.fill();
        if (b > 0.993) wrap((ox, oy) => { const gg = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, P * 0.3); gg.addColorStop(0, `rgba(${col},.35)`); gg.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gg; c.fillRect(x + ox - P * 0.3, y + oy - P * 0.3, P * 0.6, P * 0.6); }); }
      if (land === 'innertide') for (let i = 0; i < 20; i++) { c.fillStyle = `rgba(255,236,170,${0.15 + R() * 0.3})`; c.beginPath(); c.arc(R() * S, R() * S, P * 0.018, 0, TAU); c.fill(); }
      return { cv, S, N }; }
    c.lineCap = 'round'; for (let i = 0; i < 22; i++) { const x = R() * S, y = R() * S, w = P * (0.6 + R() * 1.6), a = 0.06 + R() * 0.12, lw = P * (0.03 + R() * 0.06); wrap((ox, oy) => { c.strokeStyle = `rgba(120,150,230,${a})`; c.lineWidth = lw; c.beginPath(); c.moveTo(x + ox - w, y + oy); c.bezierCurveTo(x + ox - w * 0.3, y + oy - P * 0.3, x + ox + w * 0.3, y + oy + P * 0.3, x + ox + w, y + oy); c.stroke(); }); }
    for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '169,200,240' : '185,166,255'},${0.2 + R() * 0.5})`; c.beginPath(); c.arc(R() * S, R() * S, P * (R() < 0.15 ? 0.035 : 0.018), 0, TAU); c.fill(); }
    return { cv, S, N }; }); }
  // a fragment drifting in the gulf (the kit): a chunk of the crust (its regolith top, its underside of rubble and strata, a vein
  // of moonstone in the Shafts) or a marble terrace on a rough foundation (the Castle)
  function isle(land, v, P) { const A = HAS_W && window.MOON_PROPS, B = HAS_W && window.BELPROPS, Y = HAS_W && window.YUG_PROPS; if (!A || !B || !B.kit || !Y || !Y.kitx) return null; const L = LANDS[land].L;
    return keep(`isle|${land}|${v}|${P}`, () => { const K = B.kit, X = Y.kitx, X2 = A.kitx, w = [1.7, 1.25, 1.0][v % 3], S = K.surface(-w - 0.5, -0.9, w + 0.5, 3.0, P), sd = 300 + v * 17;
      try { X2.lit(K, L, () => { const R = K.R1(sd);
          X.lump(K, S, 0, 0.55, w * 0.95, 0.95, { amp: 0.16, fr: 2.6, sd, bump: 0.5, leaf: 6, mat: (dx, dy, ao, e, nz, wx, wy) => { if (L === 'castle') { X2.marbM(K, wx * 1.5, wy * 1.5, sd, 0.72); K.M.rg = 0.7; K.M.cc = 0.1; } else { X2.regM(K, wx * 1.3, wy * 2.4, sd, L, { tone: 0.8 }); if (L === 'deep' && Math.abs(wx * 0.8 + wy * 0.4 - 0.1) < 0.04) X2.msM(K, wx, wy, sd, 1); } K.M.ao *= 1 - 0.45 * ss(0.3, 1.4, wy); } }); S.unlock();
          for (let i = 0; i < 4; i++) { const x = (R() - 0.5) * w * 1.4, y = 1.1 + R() * 0.6, r = 0.15 + R() * 0.2; X.lump(K, S, x, y, r, r * 0.8, { amp: 0.2, fr: 3, sd: sd + i * 5, bump: 0.5, leaf: 8, mat: (dx, dy, ao, e, nz, wx, wy) => { if (L === 'castle') X2.marbM(K, wx * 2, wy * 2, sd + i, 0.7); else X2.regM(K, wx * 2, wy * 2, sd + i, L, { tone: 0.75 }); } }); } S.unlock();
          K.rbox(S, 0, 0.08, w + 0.02, 0.4, -0.02, 0.16, 0.04, (f, u, vv) => { if (L === 'castle') { X2.marbM(K, u * 2, vv * 2, sd); if (f === 'f' && Math.abs(vv - 0.08) < 0.022) X2.goldM(K, u * 4, vv, sd, 0.4); } else { X2.regM(K, u * 2, vv * 2, sd, L, { tone: f === 't' ? 1.05 : 0.88 }); X2.pits(K, u, vv, sd, 5); } }); S.unlock();
          const c = S.c; c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, 1.0, 0, 3.0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(-w - 0.5, 1.0, w * 2 + 1, 2.0); c.restore();
          K.ink(S, X2.INK[L], 0.35); }); }
      catch (e) { if (typeof console !== 'undefined') console.warn('MOON_SKY isle', e); S.cv.width = S.cv.height = 1; return null; }
      const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1; return { cv, ax: S.ax, ay: S.ay, P }; }); }
  const LADDER = [12, 18, 24, 32, 44, 60];
  const pP = want => LADDER.find(q => q >= want) || LADDER[LADDER.length - 1];
  const sP = Tk => Math.min(60, pP(Tk * 0.55));

  /* ======================= the view ======================= */
  let LIVE = null;
  function view(X, land) { const T = X.Tz(), L = LIVE; return { W: X.W(), H: X.H(), T, sx: X.sx, sy: X.sy, t: X.g ? X.g.t : now() / 1000, land, top: L ? L.top : X.me.y - 8, bot: L ? L.bot : X.me.y + 8, ax: L ? L.ax : X.me.x, k: 1 }; }
  function each(V, per, fx, r, f) { const camX = (V.W / 2 - V.sx(0)) / V.T, lo = camX - V.W / 2 / V.T - r, hi = camX + V.W / 2 / V.T + r;
    for (let n = Math.floor((lo - fx * per) / per); n <= Math.ceil((hi - fx * per) / per); n++) { const xw = fx * per + n * per; if (xw < lo || xw > hi) continue; f(xw, n); } }
  function blitPart(c, cv, x, y, w, h, W, H, X0, Y0) { X0 = X0 || 0; Y0 = Y0 || 0; const a0 = Math.max(0, (X0 - x) / w), a1 = Math.min(1, (W - x) / w), b0 = Math.max(0, (Y0 - y) / h), b1 = Math.min(1, (H - y) / h); if (a1 <= a0 || b1 <= b0) return;   /* (v621 FP: X0, Y0, W, H the box it is cut to: the screen, or one of the view's rectangles) */
    c.drawImage(cv, a0 * cv.width, b0 * cv.height, (a1 - a0) * cv.width, (b1 - b0) * cv.height, x + a0 * w, y + b0 * h, (a1 - a0) * w, (b1 - b0) * h); }
  const gpuF = () => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__MSKY_GL === 0)) return null; const F = HAS_W && window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  /* v621 FP (the user, iPhone: the Black Sun Siege at 27-35 fps, other Rift 8 stages 46-60): measured in node (the real frame, the
     GPU painter run with a stand-in WebGL, the pixels each layer lays counted), this view was the trial's biggest extra cost: from
     the round island the gulf shows in the four corners, so the finder's rectangles (12-15 of them, or over 40 and none) were laid
     as one clip whose box is the whole screen: the sky's gradient, its stars and its GPU light (3 screens of quads, one whole-screen
     copy onto the canvas) were all done over the full screen behind the opaque floor. Now the rectangles are merged into at most
     four (no two overlapping, edges on whole device pixels, so nothing is drawn twice and no seam shows) and each part of the view
     is drawn into each rectangle alone, its GPU light shaded and laid only inside them: the same picture where the gulf shows */
  const MRB = [], MRT = [];
  function mergeRects(c, R, n, K) { const M = c.getTransform(), k = !M.b && !M.c && M.a > 0 ? M.a : 1, rd = v => Math.round(v * k) / k; MRT.length = 0;
    for (let i = 0; i < n * 4; i += 4) { const b = [rd(R[i]), rd(R[i + 1]), rd(R[i + 2]), rd(R[i + 3])]; if (b[2] > b[0] && b[3] > b[1]) MRT.push(b); }
    const ar = b => (b[2] - b[0]) * (b[3] - b[1]), un = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], ov = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    for (let guard = 0; guard < 200; guard++) { let bi = -1, bj = -1, best = Infinity;
      for (let i = 0; i < MRT.length && bi < 0; i++) for (let j = i + 1; j < MRT.length; j++) if (ov(MRT[i], MRT[j])) { bi = i; bj = j; break; }
      if (bi < 0) { if (MRT.length <= K) break; for (let i = 0; i < MRT.length; i++) for (let j = i + 1; j < MRT.length; j++) { const d = ar(un(MRT[i], MRT[j])) - ar(MRT[i]) - ar(MRT[j]); if (d < best) { best = d; bi = i; bj = j; } } }
      if (bi < 0) break; MRT[bi] = un(MRT[bi], MRT[bj]); MRT.splice(bj, 1); }
    MRB.length = 0; for (const b of MRT) MRB.push(b[0], b[1], b[2], b[3]); return MRT.length; }
  // a part of the view drawn into each merged rectangle alone (o.mn of them), or once over the screen
  function inRects(c, o, fn) { const n = o.mn | 0; if (!(n > 0)) { fn(null); return; } const R = o.mr;
    for (let i = 0; i < n * 4; i += 4) { c.save(); try { c.beginPath(); c.rect(R[i], R[i + 1], R[i + 2] - R[i], R[i + 3] - R[i + 1]); c.clip(); fn(R, i); } finally { c.restore(); } } }
  const glClip = (Q, o) => { if (!Q.clipTo) return; if (o.mn > 0) Q.clipTo(o.mr, o.mn); else if (o.gn > 0) Q.clipTo(o.grects, o.gn); };
  function vista(c, V, o) { o = o || {}; const L = LANDS[V.land]; if (!L) return; STATS.frames++;
    if (o.rn > 0 && !(HAS_W && window.__FP_OFF === 1)) { o.mn = mergeRects(c, o.rects, o.rn, 4); o.mr = MRB; STATS.mrN = o.mn; if (o.mn > 0) { vistaIn(c, V, o, L); return; } }
    o.mn = 0;
    if (o.rn > 0) { const R = o.rects; c.save(); try { c.beginPath(); for (let i = 0; i < o.rn * 4; i += 4) c.rect(R[i], R[i + 1], R[i + 2] - R[i], R[i + 3] - R[i + 1]); c.clip(); vistaIn(c, V, o, L); } finally { c.restore(); } return; }
    vistaIn(c, V, o, L); }
  function vistaIn(c, V, o, L) { const W = V.W, H = V.H, T = V.T, k = V.k || 1, t = V.t, yt = dy => V.sy(V.top + dy), yb = dy => V.sy(V.bot + dy), lf = lowFx();
    { const y0 = yt(-18), y1 = yt(0), y2 = yb(2), y3 = yb(9), g = c.createLinearGradient(0, y0, 0, y3), span = Math.max(1, y3 - y0), at = y => clamp((y - y0) / span, 0, 1);
      g.addColorStop(0, L.zen); g.addColorStop(at(y1 - T * 3), L.sky); g.addColorStop(at(y1), L.hor); g.addColorStop(clamp(at(y1) + 0.02, 0, 1), L.deep); g.addColorStop(at(y2), L.deep); g.addColorStop(1, L.sea);
      // the stars (the whole sky and the gulf: they are behind everything)
      const st2 = starTile(V.land, sP(T * k)), S2 = st2.N * T, ox = md(V.sx(0) * 0.92, S2) - S2, oy = md(V.sy(0) * 0.92, S2) - S2;
      inRects(c, o, (R, i) => { const rx0 = R ? R[i] : 0, ry0 = R ? R[i + 1] : 0, rx1 = R ? R[i + 2] : W, ry1 = R ? R[i + 3] : H; c.fillStyle = g; c.fillRect(rx0, ry0, rx1 - rx0, ry1 - ry0);
        for (let x = ox; x < rx1; x += S2) if (x + S2 + 0.5 > rx0) for (let y = oy; y < ry1; y += S2) if (y + S2 + 0.5 > ry0) { if (R) blitPart(c, st2.cv, x, y, S2 + 0.5, S2 + 0.5, rx1, ry1, rx0, ry0); else c.drawImage(st2.cv, x, y, S2 + 0.5, S2 + 0.5); } }); }
    const F = o.gpu === false ? null : gpuF();
    if (L.galaxy && F) { try { const Q = F.begin(c, null); glClip(Q, o); const G = L.galaxy; each(V, L.per, G.fx, G.w, xw => { const X = V.sx(xw), Y = yt(G.t); if (Y < -T * 8 || Y > H + T * 8) return; const cr = Math.cos(G.rot), sr = Math.sin(G.rot); Q.quad(701, X, Y, G.w * 0.5 * T * cr, G.w * 0.5 * T * sr, -G.h * T * sr, G.h * T * cr, G.col, lf ? 0.5 : 0.8, (xw * 0.013) % 7, 0.8, 0); }); if (Q.nl || Q.ns) { STATS.quads += (Q.nl + Q.ns) / 6; F.flush(c); } } catch (e) {} }
    else if (L.galaxy) inRects(c, o, () => { const G = L.galaxy; each(V, L.per, G.fx, G.w, xw => { const X = V.sx(xw), Y = yt(G.t); if (Y < -T * 8 || Y > H + T * 8) return; c.save(); c.translate(X, Y); c.rotate(G.rot); c.scale(G.w * 0.5 * T, G.h * T * 0.6); const gg = c.createRadialGradient(0, 0, 0, 0, 0, 1); gg.addColorStop(0, 'rgba(138,148,200,.16)'); gg.addColorStop(1, 'rgba(138,148,200,0)'); c.fillStyle = gg; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }); });
    // Gaia / the black sun / the hollow's glow, behind the skyline
    inRects(c, o, () => {
    if (L.earth) each(V, L.per, L.earth.fx, L.earth.r * 3, xw => { const X = V.sx(xw), Y = earthY(V, L), Pm = pP(L.earth.r * T * k * 0.5), m = earthPic(V.land, Pm), sz = m.S / Pm * T; if (Y < -sz || Y > H + sz) return;
      if (!F) { const gg = c.createRadialGradient(X, Y, L.earth.r * T, X, Y, L.earth.r * T * 1.5); gg.addColorStop(0, 'rgba(127,184,255,.35)'); gg.addColorStop(1, 'rgba(127,184,255,0)'); c.fillStyle = gg; c.fillRect(X - L.earth.r * T * 1.5, Y - L.earth.r * T * 1.5, L.earth.r * T * 3, L.earth.r * T * 3); }
      c.drawImage(m.cv, X - sz / 2, Y - sz / 2, sz, sz); });
    if (L.sun) each(V, L.per, L.sun.fx, L.sun.r * 3, xw => { const X = V.sx(xw), Y = yt(L.sun.t), Pm = pP(L.sun.r * T * k * 0.5), m = sunPic(V.land, Pm), sz = m.S / Pm * T; if (Y < -sz * 2 || Y > H + sz * 2) return;
      if (!F) { const gg = c.createRadialGradient(X, Y, L.sun.r * T, X, Y, L.sun.r * T * 2.4); gg.addColorStop(0, 'rgba(255,224,150,.32)'); gg.addColorStop(1, 'rgba(255,224,150,0)'); c.fillStyle = gg; c.fillRect(X - L.sun.r * T * 2.4, Y - L.sun.r * T * 2.4, L.sun.r * T * 4.8, L.sun.r * T * 4.8); }
      c.drawImage(m.cv, X - sz / 2, Y - sz / 2, sz, sz); });
    if (L.glow && !F) each(V, L.per, L.glow.fx, L.glow.r * 2, xw => { const X = V.sx(xw), Y = yt(L.glow.t), R = L.glow.r * T; if (Y < -R || Y > H + R) return; const gg = c.createRadialGradient(X, Y, 0, X, Y, R); gg.addColorStop(0, 'rgba(90,122,216,.3)'); gg.addColorStop(1, 'rgba(90,122,216,0)'); c.fillStyle = gg; c.fillRect(X - R, Y - R, R * 2, R * 2); }); });
    if (F && (L.earth || L.sun || L.glow)) { try { const Q = F.begin(c, null); glClip(Q, o); skyLight(Q, V, L, lf, t); if (Q.nl || Q.ns) { STATS.quads += (Q.nl + Q.ns) / 6; STATS.passes = (STATS.passes || 0) + 1; F.flush(c); } } catch (e) {} }
    inRects(c, o, (RR, ri) => { const bx0 = RR ? RR[ri] : 0, by0 = RR ? RR[ri + 1] : 0, bx1 = RR ? RR[ri + 2] : W, by1 = RR ? RR[ri + 3] : H;
    for (const which of ['range2', 'range']) { const R0 = L[which], Ptx = sP(T * k), s = rangeStrip(V.land, which, Ptx), wp = L.per * T, Hp = R0.h * T, Y = yt(R0.t) - Hp; if (Y > H || Y + Hp < 0) continue;
      for (let x = md(V.sx(which === 'range2' ? L.per * 0.37 : 0), wp) - wp; x < W; x += wp) if (x + wp > bx0 && x < bx1) blitPart(c, s.cv, x, Y, wp + 0.6, Hp + 0.6, bx1, by1, bx0, by0);
      const yf = Y + Hp, g = c.createLinearGradient(0, yf - T * 0.8, 0, yf + T * 0.6), hz = L.hor; g.addColorStop(0, hz + '00'); g.addColorStop(0.6, hz); g.addColorStop(1, L.deep); c.fillStyle = g; c.fillRect(bx0, yf - T * 0.8, bx1 - bx0, T * 1.4); }
    { const s = seaStrip(V.land, sP(T * k)), wp = L.per * T, Hp = 6 * T, Y = yb(3.5); if (Y < H && Y + Hp > 0) { for (let x = md(V.sx(0) + (L.depth === 'pool' ? 0 : t * T * 0.04), wp) - wp; x < W; x += wp) if (x + wp > bx0 && x < bx1) blitPart(c, s.cv, x, Y, wp + 0.6, Hp, bx1, by1, bx0, by0); if (Y + Hp < by1) { const y5 = Math.max(by0, Y + Hp - 1); c.fillStyle = L.seaSh; c.fillRect(bx0, y5, bx1 - bx0, by1 - y5); } } }
    for (const it of L.isles) { const P2 = pP(T * k * it.s), base = it.b != null ? yb(it.b) : yt(it.t); each(V, L.per, it.fx, 4 * it.s + 2, xw => { const X = V.sx(xw), Y = base + Math.sin(t * 0.35 + it.fx * 9) * T * 0.16; if (Y < -T * 6 || Y > H + T * 5) return;
      const s = isle(V.land, it.v, P2); if (!s) return; const f = T * it.s / s.P; c.drawImage(s.cv, X - s.ax * f, Y - s.ay * f, s.cv.width * f, s.cv.height * f);
      if (it.prop && HAS_W && window.MOON_PROPS) window.MOON_PROPS.piece(c, it.prop, it.pv || 0, X, Y - T * 0.05 * it.s, T * it.s * 0.62, { L: L.L }); }); } });
    if (F) { try { const Q = F.begin(c, null); glClip(Q, o); airLight(Q, V, L, lf, t); if (Q.nl || Q.ns) { STATS.quads += (Q.nl + Q.ns) / 6; STATS.passes = (STATS.passes || 0) + 1; F.flush(c); } } catch (e) {} }
  }
  // Gaia hangs over the land's top edge; once that edge is off the screen above, she is seen in the gulf under its bottom edge instead
  const earthY = (V, L) => (V.sy(V.top) > 0 || L.earth.b == null ? V.sy(V.top + L.earth.t) : V.sy(V.bot + L.earth.b));
  function skyLight(Q, V, L, lf, t) { const T = V.T, H = V.H, yt = dy => V.sy(V.top + dy);
    if (L.earth) each(V, L.per, L.earth.fx, L.per * 0.6, xw => { const X = V.sx(xw), Y = earthY(V, L), R = L.earth.r * T; if (Y < -R * 4 || Y > H + R * 4) return; Q.quad(702, X, Y, R * 1.6, 0, 0, R * 1.6, '#7FB8FF', 1, 1 / 1.6, L.earth.sun, 1); Q.glow(X, Y, R * 2.6, '#5A8AE0', 0.12, 0.5); });
    if (L.sun) each(V, L.per, L.sun.fx, L.per * 0.6, xw => { const X = V.sx(xw), Y = yt(L.sun.t), R = L.sun.r * T; if (Y < -R * 4 || Y > H + R * 4) return; Q.quad(620, X, Y, R * 3.2, 0, 0, R * 3.2, L.sun.col, 0.9, 1 / 3.2, 1.0, lf ? 0.4 : 1.0); Q.glow(X, Y, R * 4.2, '#8A6A3A', 0.1, 0.5); });
    if (L.glow) each(V, L.per, L.glow.fx, L.per * 0.6, xw => { const X = V.sx(xw), Y = yt(L.glow.t), R = L.glow.r * T; if (Y < -R * 2 || Y > H + R * 2) return; Q.glow(X, Y, R, L.glow.col, 0.3 + 0.05 * Math.sin(t * 0.4), 0.6); Q.glow(X, Y, R * 0.35, '#E2EEFF', 0.18, 0.6); }); }
  function airLight(Q, V, L, lf, t) { const T = V.T, W = V.W, H = V.H, yb = dy => V.sy(V.bot + dy);
    // the dust's drift in the depth and in bands through the gulf (fixed every 15 rows; HE: 621 with no threads, its glints as dust)
    each(V, L.per, 0.5, L.per * 0.7, xw => { const Ys = yb(5.5); if (Ys > -T * 6 && Ys < H + T * 6) { Q.quad(621, V.sx(xw), Ys, L.per * 0.45 * T, 0, 0, T * 4.5, L.drift, L.depth === 'glow' ? 0.6 : 0.4, 0.13, 0, 0.15); if (!lf) Q.quad(621, V.sx(xw + L.per * 0.5), Ys + T * 2, L.per * 0.3 * T, 0, 0, T * 3, L.drift, 0.3, 0.53, 0, 0.2); } });
    const r0 = Math.floor((V.top + (0 - V.sy(V.top)) / T) / 15), r1 = Math.ceil((V.top + (H - V.sy(V.top)) / T) / 15);
    for (let r = Math.max(1, r0); r <= r1; r++) { const yw = V.top + r * 15 - 4, Y = V.sy(yw); if (Y < -T * 6 || Y > H + T * 6) continue; each(V, L.per, (0.2 + 0.37 * r) % 1, L.per * 0.5, xw => Q.quad(621, V.sx(xw), Y, L.per * 0.28 * T, 0, 0, T * 3.2, L.drift, 0.3 * Math.max(0.4, 1 - r * 0.15), (r * 0.31) % 1, 0, 0.15)); }
    // the Shafts' far gravity rings turning slowly in the gulf
    if (L.rings && !lf) each(V, L.per, 0.33, L.per * 0.4, xw => { const X = V.sx(xw), Y = V.sy(V.bot + 2.2); if (Y < -T * 4 || Y > H + T * 4) return; for (let k = 0; k < 2; k++) { const ph = t * (0.2 + k * 0.13) + k; Q.ring(X, Y, T * (1.1 - k * 0.3) * (0.7 + 0.3 * Math.abs(Math.sin(ph))), MS, 0.18, T * 0.12, 0.6); } Q.glow(X, Y, T * 0.5, MS_HI, 0.35); });
    const C = 5, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T, gx0 = Math.floor((camX - W / 2 / T) / C) - 1, gx1 = Math.ceil((camX + W / 2 / T) / C) + 1, gy0 = Math.floor((camY - H / 2 / T) / C) - 1, gy1 = Math.ceil((camY + H / 2 / T) / C) + 1;
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { if (hh(gx, gy, 91) > (lf ? 0.3 : 0.6)) continue; const ph = hh(gx, gy, 92), u = md(t * 0.04 * (0.6 + ph) + ph, 1), xw = (gx + hh(gx, gy, 93)) * C + (u - 0.5) * C * 0.5, yw = (gy + hh(gx, gy, 94)) * C - u * C * 1.2;
      const X = V.sx(xw), Y = V.sy(yw); if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue; const a = Math.sin(u * Math.PI) * 0.5; Q.glow(X, Y, T * 0.1, L.motes, a * 0.5); Q.glow(X, Y, T * 0.03, '#FFFFFF', a * 0.8); } }

  /* ======================= the backdrop past the land (GAP_EXT) ======================= */
  if (HAS_W) window.GAP_EXT = window.GAP_EXT || {};
  const GAPX = HAS_W ? window.GAP_EXT : {};
  // the rectangles of the screen where the gulf can be seen (Rift 06 / 07's finder, 20zb4: the light is laid only there)
  const SRC = [], SRP = [], SRQ = [];
  function seenRects(X, W, H, lim) { lim = lim || 40; const M = X.M; if (!M || !M.G || !(W > 0) || !(H > 0)) return 0; const G = M.G, MW = M.MW, MH = M.MH, T = X.Tz(), ox = X.sx(0), oy = X.sy(0); if (!(T > 0)) return 0;
    const TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5;
    const open = (x, y) => { if (x < 0 || y < 0 || x >= MW || y >= MH) return true; const g = G[y * MW + x]; return g === TG || g === TB; };
    const tx0 = Math.floor(-ox / T) - 1, tx1 = Math.floor((W - ox) / T) + 1, ty0 = Math.floor(-oy / T) - 1, ty1 = Math.floor((H - oy) / T) + 1;
    const seen = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (open(x + i, y + j)) return true; return false; };
    SRC.length = 0; SRP.length = 0; let n = 0, rowStart = 0;
    for (let ty = ty0; ty <= ty1; ty++) { SRQ.length = 0; let s = null; for (let tx = tx0; tx <= tx1 + 1; tx++) { const v = tx <= tx1 && seen(tx, ty); if (v && s === null) s = tx; else if (!v && s !== null) { SRQ.push(s, tx); s = null; } }
      const same = SRQ.length === SRP.length && SRQ.every((q, i) => q === SRP[i]);
      if (!same) { for (let i = 0; i < SRP.length; i += 2) { SRC.push(SRP[i], rowStart, SRP[i + 1], ty); n++; } SRP.length = 0; for (const q of SRQ) SRP.push(q); rowStart = ty; }
      if (n > lim) return 0; }
    for (let i = 0; i < SRP.length; i += 2) { SRC.push(SRP[i], rowStart, SRP[i + 1], ty1 + 1); n++; } if (n > lim) return 0;
    let k = 0; for (let i = 0; i < n * 4; i += 4) { const x0 = Math.max(0, SRC[i] * T + ox), y0 = Math.max(0, SRC[i + 1] * T + oy), x1 = Math.min(W, SRC[i + 2] * T + ox), y1 = Math.min(H, SRC[i + 3] * T + oy); if (x1 > x0 && y1 > y0) { SRC[k] = x0; SRC[k + 1] = y0; SRC[k + 2] = x1; SRC[k + 3] = y1; k += 4; } }
    SRC.length = k; if (!k) return -1; let a = 0; for (let i = 0; i < k; i += 4) a += (SRC[i + 2] - SRC[i]) * (SRC[i + 3] - SRC[i + 1]); STATS.seenN = k / 4; STATS.seenA = +(a / (W * H)).toFixed(3);
    return a > W * H * 0.85 ? 0 : k / 4; }
  const GRC = [];
  function coarse(R, n) { GRC.length = 0; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, a = 0; for (let i = 0; i < n * 4; i += 4) { x0 = Math.min(x0, R[i]); y0 = Math.min(y0, R[i + 1]); x1 = Math.max(x1, R[i + 2]); y1 = Math.max(y1, R[i + 3]); a += (R[i + 2] - R[i]) * (R[i + 3] - R[i + 1]); }
    if (n <= 4 && a < (x1 - x0) * (y1 - y0) * 0.6) { for (let i = 0; i < n * 4; i++) GRC.push(R[i]); return n; } GRC.push(x0, y0, x1, y1); return 1; }
  for (const [gap, land] of Object.entries(LAND_OF)) { const L = LANDS[land];
    GAPX[gap] = { base: L.base,
      paint(c, S, R) { c.fillStyle = L.base; c.fillRect(0, 0, S, S); for (let i = 0; i < 24; i++) { c.fillStyle = land === 'shafts' ? `rgba(169,200,240,${0.1 + R() * 0.3})` : `rgba(230,236,255,${0.15 + R() * 0.5})`; c.beginPath(); c.arc(R() * S, R() * S, R() < 0.1 ? 1.2 : 0.6, 0, TAU); c.fill(); } },
      back(c, o) { let V = null; const Lv = LIVE;
        if (Lv && Lv.X && Lv.land === land) { try { V = view(Lv.X, land); V.W = o.W; V.H = o.H; V.k = o.k || 1; V.t = o.t; } catch (e) { V = null; } }
        if (!V) { const T = Math.max(24, Math.min(o.W, o.H) / 10), cx = o.wx / T, cy = o.wy / T; V = { W: o.W, H: o.H, T, sx: x => (x - cx) * T + o.W / 2, sy: y => (y - cy) * T + o.H / 2, t: o.t, land, top: cy - 6, bot: cy + 6, k: o.k || 1 }; }
        const rn = Lv && Lv.X ? seenRects(Lv.X, o.W, o.H, Lv.open || (HAS_W && window.__FP_OFF === 1) ? 40 : 160) : 0, gn = rn > 0 && rn <= 40 ? coarse(SRC, rn) : 0;   /* v621 FP: a trial's view may have more rectangles (merged in vista) */
        if (rn < 0) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); STATS.hidden = (STATS.hidden || 0) + 1; return; }
        /* v619 HV: a stage laid in the open void (not a trial, a puzzle room or an arena) gets the open view (20zi4b MOON_SKY2) */
        if (Lv && Lv.X && Lv.land === land && Lv.open && HAS_W && window.MOON_SKY2 && !window.MOON_SKY2.off()) { try { if (window.MOON_SKY2.draw(c, V, { gpu: true, rn, rects: SRC, gn, grects: GRC })) { STATS.frames++; STATS.open = (STATS.open || 0) + 1; return; } } catch (e) { STATS.err2 = (STATS.err2 || 0) + 1; } }
        try { vista(c, V, { gpu: !!(Lv && Lv.X), rn, rects: SRC, gn, grects: GRC }); } catch (e) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); } } }; }
  const OLDB = {};
  function install() { if (typeof BIOMES === 'undefined') return; for (const [gap, land] of Object.entries(LAND_OF)) { const B = BIOMES[land]; if (!B || B.__msky) continue; B.__msky = 1; const old = B.gap; OLDB[land] = old;
    try { Object.defineProperty(B, 'gap', { configurable: true, enumerable: true, get: () => (off() || !(HAS_W && window.BELPROPS && window.MOON_PROPS && window.YUG_PROPS && window.LIB_PROPS) ? old : gap), set: () => {} }); } catch (e) { B.gap = gap; } } }
  install();

  /* ======================= the stage: its land's top and bottom edges ======================= */
  function stageOf(X) { const M = X.M, F = X.F || {}, land = LANDS[F.biome] ? F.biome : 'mare', TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
    let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; if (M && M.G) { const G = M.G, MW = M.MW, MH = M.MH; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const g = G[y * MW + x]; if (g !== TG && g !== TS) { if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < x0) x0 = x; if (x > x1) x1 = x; } } }
    if (!(y1 >= y0)) { y0 = X.me.y - 8; y1 = X.me.y + 8; x0 = x1 = X.me.x; }
    // (v619 HV: the open view for a stage laid in the void; the trials and puzzle rooms keep their land's edges)
    const Rf = F.rift, open = !(Rf && (Rf.gate || Rf.kind === 'puzzle'));
    return { X, land, top: y0, bot: y1 + 1, ax: (x0 + x1 + 1) / 2, open }; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.moon; if (!Rf || Rf.__msky) return; Rf.__msky = 1;
    const oe = Rf.everyStage; Rf.everyStage = function (X) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; } try { LIVE = X.F && X.F.fiend ? null : stageOf(X); } catch (e) { LIVE = null; } return a; };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { hookArena(); b = warm(P); } catch (e) {} return a.concat(b); }; } catch (e) {} }
  hookRift();
  function release() { const n = CACHE.size; CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); CACHE.clear(); STATS.released += n; try { if (HAS_W && window.MOON_SKY2) window.MOON_SKY2.release(); } catch (e) {} }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__msky) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; } }; for (const k in od) f[k] = od[k]; f.__msky = 1; DunWorld.dropProps = f; } catch (e) {} }
  hookRelease();
  function warm(P) { if (typeof MOON_VOID !== 'undefined' && MOON_VOID && MOON_VOID.on()) return []; /* Rift 8 HD (411e paints its own) */ if (off() || !P || !(P.T > 0) || !P.F) return []; const land = P.F.fiend && MINE[P.F.fiend.id] ? MINE[P.F.fiend.id] : LANDS[P.F.biome] ? P.F.biome : null; if (!land) return []; const L = LANDS[land], k = Math.min(3, P.k || 1) * DRAWK.world, T = P.T, jobs = [], job = f => jobs.push(() => { try { f(); } catch (e) {} });
    // v619 HV: a stage in the open void paints the open view's pictures instead (one job each), at the screen's shape and sharpness
    const Lv = LIVE, X2 = HAS_W && window.MOON_SKY2; if (!P.F.fiend && Lv && Lv.open && Lv.land === land && Lv.X && X2 && !X2.off()) { try { const M2 = P.c && P.c.getTransform ? P.c.getTransform() : null, k2 = M2 && !M2.b && !M2.c && M2.a === M2.d && M2.a >= 1.5 ? M2.a : 1; return X2.warm(land, Lv.X.W(), Lv.X.H(), k2, Lv.X.Tz()); } catch (e) { return []; } }
    job(() => rangeStrip(land, 'range2', sP(T * k))); job(() => rangeStrip(land, 'range', sP(T * k))); job(() => seaStrip(land, sP(T * k))); job(() => starTile(land, sP(T * k)));
    if (L.earth) job(() => earthPic(land, pP(L.earth.r * T * k * 0.5))); if (L.sun) job(() => sunPic(land, pP(L.sun.r * T * k * 0.5)));
    if (P.F.fiend) return jobs;
    for (const it of L.isles) { job(() => isle(land, it.v, pP(T * k * it.s))); if (it.prop && HAS_W && window.MOON_PROPS) job(() => window.MOON_PROPS.sprite(it.prop, it.pv || 0, Math.round(T * k * it.s * 0.62), L.L)); }
    return jobs; }

  /* ======================= the arenas: the fight's cached sky is this view, still; its floor carries the land's grain ======================= */
  const MINE = { tsukimochi: 'mare', selenarch: 'shafts', ylthmora: 'innertide' };
  function wrapDef(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__msky || typeof D.sky !== 'function') return; D.__msky = 1; const os = D.sky;
      D.sky = function (c, W, H, t, cam, T, FX) { if (!(FX && FX.m && FX.m.dead) && !off() && HAS_W && window.BELPROPS && window.MOON_PROPS && cam && T > 0) { try { c.save(); const land = MINE[id], V = { W, H, T, sx: x => (x - cam.x) * T + W / 2, sy: y => (y - cam.y) * T + H / 2, t: 0, land, top: cam.y - 16, bot: cam.y + 24, k: kOf(c) }; vista(c, V, { gpu: false, still: true }); c.restore(); STATS.arena++; return; } catch (e) { try { c.restore(); } catch (e2) {} } }
        return os.apply(this, arguments); }; } catch (e) {} }
  /* the arenas' floors: the fight's own ground (its craters, plates, rings, sand and shape) painted as before, then the land's floor
     grain (20zi3's ground texture) laid into it with a soft light, so it carries the land's material and light without changing what
     it shows */
  const LN = { tsukimochi: 'ash', selenarch: 'deep', ylthmora: 'ash' };
  function wrapGround(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__mskyg || typeof D.paintGround !== 'function') return; D.__mskyg = 1; const og = D.paintGround;
      D.paintGround = function (c, A2) { const r = og.apply(this, arguments); if (typeof MOON_GROUND !== 'undefined' && MOON_GROUND && MOON_GROUND.on() || /* Rift 8 HD: (411b's floor: nothing is laid over it) */ !LN[id] || off() || !(HAS_W && window.MOON_PROPS && window.BELPROPS)) return r;
        try { const m = c.getTransform(), P = Math.max(8, Math.min(72, Math.round(Math.hypot(m.a, m.b)))), t = window.MOON_PROPS.tex('grain:' + LN[id], P); if (!t) return r; const RX = A2.R + 1.2, RY = A2.R + 1.2;
          const pat = c.createPattern(t.cv, 'repeat'); if (!pat) return r; try { pat.setTransform(new DOMMatrix([1 / t.P, 0, 0, 1 / t.P, 0, 0])); } catch (e) { return r; }
          c.save(); c.beginPath(); c.ellipse(0, 0, RX, RY, 0, 0, TAU); c.clip(); c.fillStyle = pat; c.globalCompositeOperation = 'soft-light'; c.globalAlpha = id === 'ylthmora' ? 0.35 : 0.55; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2);
          const g = c.createRadialGradient(0, 0, Math.min(RX, RY) * 0.45, 0, 0, Math.max(RX, RY) + 0.2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, id === 'selenarch' ? 'rgba(8,6,26,.34)' : id === 'ylthmora' ? 'rgba(10,16,34,.26)' : 'rgba(6,8,18,.3)'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = g; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2); c.restore(); STATS.arenaFloor++; } catch (e) {}
        return r; }; } catch (e) {} }
  function hookArena() { for (const id in MINE) { wrapDef(id); wrapGround(id); } if (HAS_W && window.MOON_ARENA) window.MOON_ARENA.wrap(); }
  if (typeof setTimeout === 'function') setTimeout(() => hookArena(), 0);

  const API = { vista, view, release, warm, LANDS, stageOf, install, OLDB, rangeStrip, seaStrip, isle, earthPic, starTile, arena: { hook: hookArena, MINE },
    get LIVE() { return LIVE; }, set LIVE(v) { LIVE = v; },
    get stats() { const S2 = HAS_W && window.MOON_SKY2 ? window.MOON_SKY2.stats : null;   // (v619 HV: the open view's pictures and light counted in)
      return Object.assign({ cached: CACHE.size + (S2 ? S2.cached : 0), px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) + (S2 ? S2.px : 0) }, STATS, { quads: STATS.quads + (S2 ? S2.quads : 0) }); } };
  if (HAS_W) window.MOON_SKY = API;
  return API;
})();
