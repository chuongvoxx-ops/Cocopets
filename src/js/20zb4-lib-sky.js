/* ---------- v474 LE: the Library of Unwritten Lives' far views (Rift 07: its three lands and its three boss arenas) ----------
   What is seen past the edge of the playable land, at Rift 05 / 06's standard. Each land is one landscape fixed in the world (a
   thing's place on the screen is its place in the world minus the camera: nothing slides with the camera, nothing pops when the
   stage changes, and the layout repeats along x every `per` tiles so a stage of any width is covered). Over the land's top edge is
   its skyline; under its bottom edge the depth; beside it the gulf between:
     catalogue (the Catalogue of Truth): the endless library folded into a ruined university, adrift in ink: colossal bookcase
       towers on the horizon (shelves of spines, candles burning on their ledges, a gold rim from the moon), the university's domes
       and spires farther off in the haze; the black moon high over it (a disc of nothing ringed in gold, its corona combed out);
       far below, billows of ink lit violet with gold glints; fragments of the library drifting in the gulf (a slab of floor, its
       page block torn into ink, a bookcase or a lectern still standing on it); loose pages tumbling through the dark.
     binding (the Silver Bindery): white marble colonnades and silver domes under a silver moon; a sea of silver mist below; slabs
       of marble with a mirror or an urn drifting; white pages.
     archive (the Ascent of Light): golden temples and stairs on far clouds, cloud peaks beyond; heaven's light above (rays falling);
       a cloud sea below; cloud islands with a pillar, a monument, an arch; feathers drifting.
   Pictures (the skylines and the depths: 2D painted once per sharpness; the drifting fragments: BELPROPS.kit through LIB_PROPS in
   each land's light) are kept until the stage closes (DunWorld.dropProps, chained). The light is the GPU painter's (FGFX: LE-FX
   620 the black moon's corona, 621 the ink's drift, 624 heaven's rays, with glows), lowFx respected, laid only where the far view
   can be seen (the gaps' rectangles, as v472 YE). Without the GPU the pictures stay and the light is left out.
   The arenas (Syllax's Reading Circle, Vellum's Spilled-Ink Chamber, Nhalex's Final Archive): the fight's cached sky is this
   view, still (FIEND_DEFS[id].sky wrapped at run time: the boss files untouched), their floors carry the land's material grain
   laid into them (FIEND_DEFS[id].paintGround wrapped: the fight's own ground, its marks and shape, painted first as before), and
   their standing pieces are painted (the fights are set in the ink: each arena's sky is the Catalogue's view, the Final Archive's own opened skylight kept for the end) (drawProp wrapped: Syllax's bookcases, candelabras and stacks; Vellum's four lecterns, their
   pages, stains and drowning drawn live over the painted wood as before; Nhalex's eight great books, the painted cover swinging
   open on its spine over the painted pages).
   Hooks: BIOMES.catalogue / binding / archive .gap -> 'libcat' / 'libsilver' / 'libholy' (getters: the old 'inkvoid' / 'silvervoid'
   / 'celestial' while window.__LSKY is 0 or the painter is off) with their GAP_EXT backdrops; RIFT_BY_ID.library.everyStage
   (chained: the stage's horizon) and .preload (chained: the pictures painted on the loading screen).
   v538 LS: the dream (kaleidoscope, sunburst, veils, far and near fields, their lights, cloud, bokeh): see DREAM below; LE-FX 625..629.
   v539 LK: three deeper views per land in parallax (far horizon, colossal pieces adrift, nearer pieces): see DL / DEEP below.
   window.__LSKY = 0 turns all of it off; __LSKY_GL = 0 the GPU's part only; __LSKY2 = 0 the v539 deep views only. API (global LIB_SKY). */
var LIB_SKY = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__LSKY === 0 || window.__LIBP === 0);
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const md = (a, n) => ((a % n) + n) % n;
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const hex = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? Math.max(0.5, Math.min(3, Math.hypot(m.a, m.b))) : 1) * DRAWK.world /* v680 */; };
  const STATS = { deepN: 0, painted: 0, paintMs: 0, frames: 0, quads: 0, released: 0, arena: 0, arenaFloor: 0, aprops: 0, afall: 0 };
  function pvn(x, y, p, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = p | 0 || 1;
    const X0 = ((xi % q) + q) % q, X1 = (X0 + 1) % q, Y0 = ((yi % q) + q) % q, Y1 = (Y0 + 1) % q, a = hh(X0, Y0, s), b = hh(X1, Y0, s), c = hh(X0, Y1, s), d = hh(X1, Y1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const pn1 = (x, p, s) => pvn(x, 0.5, p, s), pf1 = (x, p, s) => pn1(x, p, s) * 0.55 + pn1(x * 2, p * 2, s + 3) * 0.28 + pn1(x * 4, p * 4, s + 5) * 0.12 + pn1(x * 8, p * 8, s + 7) * 0.05;
  const GOLD = '#E8C36A', GOLD_HI = '#FFF0B8', INKV = '#8A5BD0', INKV_HI = '#CDB4FF', MOON = '#DCE6FF', HOLY = '#FFE9A8';

  /* ======================= the lands ======================= (ys: tiles relative to the land's top edge (t) or bottom edge (b)) */
  const LANDS = {
    catalogue: { gap: 'libcat', base: '#0C0914', per: 36, L: 'cat', zen: '#040209', sky: '#0D0817', hor: '#2C1A30', deep: '#0A0712', sea: '#2E1C44', seaHi: '#C8A0F0', seaSh: '#07050C', depth: 'ink', pages: '#F4EAD2',
      range: { t: -1.0, h: 5.6, sh: '#140B14', lit: '#4A2E30', rim: '#F2D28A', haze: '#2C1A30', seed: 11, style: 'stacks', lights: ['#FFD27A', '#FFB85A', '#FFF0B8'] }, range2: { t: -3.4, h: 4.8, sh: '#110A16', lit: '#2A1C2E', rim: '#9A70D8', haze: '#22142C', seed: 17, style: 'spires', lights: ['#FFD27A'] },
      moon: { fx: 0.68, t: -10.5, r: 2.4, black: 1, col: GOLD }, drift: INKV, motes: GOLD_HI,
      isles: [{ fx: 0.15, b: 5, s: 1.0, v: 0, prop: 'bookcase', pv: 1 }, { fx: 0.55, b: 9, s: 0.8, v: 1, prop: 'lectern', pv: 0 }, { fx: 0.85, b: 4, s: 0.7, v: 2, prop: 'candelabra', pv: 0 }, { fx: 0.38, t: -3.6, s: 0.55, v: 1, prop: 'bookstack', pv: 1 }] },
    binding: { gap: 'libsilver', base: '#10141F', per: 36, L: 'silver', zen: '#05070D', sky: '#0E1324', hor: '#2A3452', deep: '#0C101C', sea: '#3E4866', seaHi: '#EEF2FF', seaSh: '#0A0D18', depth: 'mist', pages: '#FFFFFF',
      range: { t: -1.0, h: 5.6, sh: '#1A2030', lit: '#8A96B4', rim: '#F0F4FF', haze: '#2A3452', seed: 23, style: 'colonnade', lights: ['#DCE6FF', '#B8C8FF', '#FFFFFF'] }, range2: { t: -3.6, h: 4.8, sh: '#141A2A', lit: '#3E4864', rim: '#B8C8FF', haze: '#222A44', seed: 29, style: 'domes', lights: ['#DCE6FF'] },
      moon: { fx: 0.7, t: -10.5, r: 2.2, black: 0, col: MOON }, drift: '#B8C8FF', motes: '#FFFFFF',
      isles: [{ fx: 0.18, b: 5, s: 1.0, v: 0, prop: 'mirror', pv: 0 }, { fx: 0.6, b: 8.5, s: 0.8, v: 1, prop: 'silverurn', pv: 1 }, { fx: 0.88, b: 4, s: 0.7, v: 2, prop: 'bookcase', pv: 0 }, { fx: 0.4, t: -3.6, s: 0.55, v: 1, prop: null }] },
    archive: { gap: 'libholy', base: '#F6D2E6', per: 36, L: 'holy', zen: '#E68CC0', sky: '#F4BCDA', hor: '#FFE0EE', deep: '#F4CEE2', sea: '#FCE2F0', seaHi: '#FFF6FA', seaSh: '#D894BC',   /* v545 LQ: the Ascent all pink */ depth: 'clouds', pages: '#FFFFFF', feathers: 1,
      range: { t: -1.0, h: 5.6, sh: '#D49CBC', lit: '#FFE8F2', rim: '#FFFFFF', haze: '#FFE2EE', seed: 31, style: 'temple', lights: ['#FFC2E2', '#E88AB4'] }, range2: { t: -3.6, h: 5.0, sh: '#E6B2D2', lit: '#FFF4FA', rim: '#FFFFFF', haze: '#FCE0F0', seed: 37, style: 'cloudpeaks', lights: [] },
      sun: { fx: 0.5, t: -9.5, col: '#FF6CC0' }, drift: '#FFC2E2', motes: '#FFD8EE',
      isles: [{ fx: 0.2, b: 5, s: 1.0, v: 0, prop: 'platpillar', pv: 0 }, { fx: 0.62, b: 8.5, s: 0.8, v: 1, prop: 'angelstatue', pv: 1 }, { fx: 0.88, b: 4, s: 0.7, v: 2, prop: 'haloarch', pv: 0 }, { fx: 0.4, t: -3.6, s: 0.55, v: 1, prop: null }] } };
  const LAND_OF = {}; for (const k in LANDS) LAND_OF[LANDS[k].gap] = k;

  /* ======================= the pictures ======================= */
  const CACHE = new Map();
  const keep = (key, f) => { let s = CACHE.get(key); if (s) return s; const t0 = now(); s = f(); if (s) { CACHE.set(key, s); STATS.painted++; STATS.paintMs += now() - t0; } return s; };
  // the skyline behind the land's top edge, per tiles wide (it repeats), h tall, in its style:
  //   stacks: bookcase towers (posts, shelves of spines, candles on the ledges, pediments), the moon's gold on every top edge
  //   spires: the ruined university beyond: domes, gothic spires and gables, a few lit windows
  //   colonnade: white marble colonnades (round columns lit down one side, an entablature), towers with cupolas
  //   domes: silver domes and drums beyond
  //   temple: golden temples on clouds: stepped stairs, columns, gold roofs
  //   cloudpeaks: billowing cloud mountains
  function rangeStrip(land, which, P) { const L = LANDS[land], R0 = L[which], per = L.per; return keep(`range|${land}|${which}|${P}`, () => {
    const W = Math.round(per * P), H = Math.round(R0.h * P), cv = mkc(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, lit = hex(R0.lit), sh = hex(R0.sh), rim = hex(R0.rim), hz = hex(R0.haze), sty = R0.style, LC = R0.lights.map(hex);
    const ridge = new Float32Array(W + 1), seg = (u, w) => { const i = Math.floor(u / w); return { i, f: md(u, w) / w, h: hh(md(i, Math.round(per / w)), 1, R0.seed) }; };
    for (let x = 0; x <= W; x++) { const u = x / P; let r;
      if (sty === 'stacks') { const s = seg(u, 1.8), base = 0.42 + 0.45 * s.h, ped = hh(s.i, 2, R0.seed) > 0.5 ? 0.1 * Math.sqrt(Math.max(0, 1 - Math.pow(s.f * 2 - 1, 2))) : 0, gap = s.f < 0.04 || s.f > 0.96 ? -0.06 : 0; r = base + ped + gap + 0.03 * pf1(u / per * 30, 30, R0.seed); }
      else if (sty === 'spires') { const s = seg(u, 2.6), base = 0.3 + 0.25 * s.h, kind = hh(s.i, 3, R0.seed), cx = Math.abs(s.f - 0.5) * 2; r = base + (kind < 0.4 ? 0.45 * Math.max(0, 1 - cx * 1.6) : kind < 0.75 ? 0.25 * Math.sqrt(Math.max(0, 1 - cx * cx * 1.6)) : 0.15 * Math.max(0, 1 - cx)) + 0.05 * pf1(u / per * 11, 11, R0.seed); }
      else if (sty === 'colonnade') { const s = seg(u, 4.5), tower = s.h > 0.62 && s.f > 0.3 && s.f < 0.7, cx = Math.abs(s.f - 0.5) / 0.2; r = 0.55 + (tower ? 0.22 + 0.12 * Math.sqrt(Math.max(0, 1 - cx * cx)) : 0) + 0.02 * pf1(u / per * 9, 9, R0.seed); }
      else if (sty === 'domes') { const s = seg(u, 3.2), cx = Math.abs(s.f - 0.5) * 2; r = 0.32 + 0.18 * s.h + 0.3 * Math.sqrt(Math.max(0, 1 - cx * cx)) * (0.6 + 0.4 * s.h) + (cx < 0.06 ? 0.08 : 0); }
      else if (sty === 'temple') { const s = seg(u, 6), cx = Math.abs(s.f - 0.5) * 2, tier = Math.floor((1 - cx) * 5) / 5; r = 0.3 + 0.12 * pf1(u / per * 7, 7, R0.seed) + (s.h > 0.35 ? 0.38 * tier + (cx < 0.12 ? 0.12 : 0) : 0.08 * tier); }
      else { r = 0.35 + 0.5 * Math.pow(pf1(u / per * 6, 6, R0.seed), 1.3) + 0.12 * Math.abs(Math.sin(u * 1.7 + pf1(u / per * 13, 13, R0.seed) * 4)); }
      ridge[x] = H * clamp(r, 0.05, 0.98); }
    for (let x = 0; x < W; x++) { const top = H - ridge[x], u = x / P;
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const dz = (y - top) / P, k = (y - top) / Math.max(1, H - top), zz = (H - y) / P; let r, g, b, lk = 0, lc = null;
        if (sty === 'stacks') { const s = seg(u, 1.8), post = s.f < 0.07 || s.f > 0.93, shelf = Math.abs(md(zz, 0.42) - 0.04) < 0.035, bi = Math.floor(u / 0.06), bc = hh(bi, Math.floor(zz / 0.42), R0.seed + 5), face = post ? (s.f < 0.07 ? 0.9 : 0.25) : 0.4 + 0.3 * bc;
          r = lerp(sh[0], lit[0], face); g = lerp(sh[1], lit[1], face); b = lerp(sh[2], lit[2], face); if (!post && !shelf) { const tint = [[1.2, 0.6, 0.7], [0.6, 0.7, 1.1], [0.7, 1.0, 0.7], [1.1, 0.95, 0.6]][Math.floor(bc * 4)]; r *= tint[0]; g *= tint[1]; b *= tint[2]; if (md(u, 0.06) < 0.01) { r *= 0.6; g *= 0.6; b *= 0.6; } }
          if (shelf) { r = lerp(sh[0], lit[0], 0.75); g = lerp(sh[1], lit[1], 0.75); b = lerp(sh[2], lit[2], 0.75); }
          const cdl = hh(Math.floor(u / 0.3), Math.floor(zz / 0.42), R0.seed + 7) < 0.05 && Math.abs(md(u, 0.3) - 0.15) < 0.03 && md(zz, 0.42) > 0.06 && md(zz, 0.42) < 0.2; if (cdl && dz > 0.2) { lk = 1; lc = LC[Math.floor(hh(Math.floor(u / 0.3), 9, R0.seed) * LC.length)]; } }
        else if (sty === 'spires' || sty === 'domes') { const sl = (ridge[Math.min(W, x + 2)] - ridge[Math.max(0, x - 2)]) / 4, face = ss(-0.3, 0.3, sl * 1.5 + 0.2); r = lerp(sh[0], lit[0], face * 0.7); g = lerp(sh[1], lit[1], face * 0.7); b = lerp(sh[2], lit[2], face * 0.7);
          const wi = Math.floor(u / 0.35), wz = Math.floor(zz / 0.55), win = hh(wi, wz, R0.seed + 3) < (sty === 'domes' ? 0.06 : 0.08) && Math.abs(md(u, 0.35) - 0.17) < 0.05 && md(zz, 0.55) > 0.12 && md(zz, 0.55) < 0.36 + 0.05 * Math.sqrt(Math.max(0, 1 - Math.pow((md(u, 0.35) - 0.17) / 0.05, 2))); if (win && dz > 0.25 && LC.length) { lk = 0.85; lc = LC[0]; } }
        else if (sty === 'colonnade') { const s = seg(u, 4.5), tower = s.h > 0.62 && s.f > 0.3 && s.f < 0.7, cu = md(u, 0.6) / 0.6, col = Math.abs(cu - 0.5) < 0.22, ang = col ? Math.cos((cu - 0.5) / 0.22 * Math.PI * 0.5) : 0, ent = dz < 0.32, base = zz < 0.25;
          let s0 = ent || base ? 0.8 : col ? 0.3 + 0.7 * ang * (cu < 0.5 ? 1 : 0.6) : 0.08; if (tower && !ent) s0 = 0.55 + 0.2 * Math.cos((s.f - 0.5) / 0.2 * 1.5); r = lerp(sh[0], lit[0], s0); g = lerp(sh[1], lit[1], s0); b = lerp(sh[2], lit[2], s0);
          if (ent && Math.abs(dz - 0.16) < 0.03) { r *= 0.8; g *= 0.8; b *= 0.85; } if (!col && !ent && !base && !tower && hh(Math.floor(u / 0.6), 4, R0.seed) < 0.3) { lk = 0.5; lc = LC[1]; } }
        else if (sty === 'temple') { const s = seg(u, 6), cx = Math.abs(s.f - 0.5) * 2, step = Math.abs(md((1 - cx) * 5, 1) - 0.5) > 0.42, roof = dz < 0.1 && s.h > 0.35, colm = s.h > 0.35 && Math.abs(md(u, 0.5) - 0.25) < 0.07 && dz > 0.1 && dz < 0.6;
          let s0 = 0.75 + 0.2 * (s.f < 0.5 ? 1 : -0.6) * (1 - cx); if (step) s0 *= 0.75; if (colm) s0 = 0.95; r = lerp(sh[0], lit[0], s0); g = lerp(sh[1], lit[1], s0); b = lerp(sh[2], lit[2], s0); if (roof) { r = 236; g = 138; b = 182; } }
        else { const fold = Math.pow(Math.abs(Math.sin(u * 2.1 + zz * 1.3 + pf1(u / per * 9, 9, R0.seed) * 5)), 3), s0 = 0.55 + 0.45 * ss(0.4, 0, dz) - 0.25 * fold; r = lerp(sh[0], lit[0], s0); g = lerp(sh[1], lit[1], s0); b = lerp(sh[2], lit[2], s0); }
        const cr = Math.exp(-dz * dz / 0.004); r = lerp(r, rim[0], cr * 0.75); g = lerp(g, rim[1], cr * 0.75); b = lerp(b, rim[2], cr * 0.75);
        const hzk = ss(0.35, 1, k) * 0.6; r = lerp(r, hz[0], hzk); g = lerp(g, hz[1], hzk); b = lerp(b, hz[2], hzk);
        if (lk > 0 && lc) { r = lerp(r, lc[0], lk); g = lerp(g, lc[1], lk); b = lerp(b, lc[2], lk); }
        const i = (y * W + x) * 4, fb = clamp((H - y) / (H * 0.3), 0, 1), aa = (y < top + 1 ? clamp(y + 1 - top, 0, 1) : 1) * fb * fb * (3 - 2 * fb); d[i] = r;   /* v545 LN: (the skyline's foot fades to nothing) */
        d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255 * aa; } }
    c.putImageData(im, 0, 0); return { cv, P, W, H }; }); }
  // the depth far below: the ink's billows (lit violet on their rims, gold glints), the silver mist, the cloud sea (white billows,
  // blue in their folds)
  function seaStrip(land, P) { const L = LANDS[land], per = L.per; return keep(`sea|${land}|${P}`, () => {
    const W = Math.round(per * P), H = Math.round(6 * P), cv = mkc(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, hi = hex(L.seaHi), mid = hex(L.sea), sh = hex(L.seaSh);
    for (let x = 0; x < W; x++) { const u = x / P, top = P * (0.5 + 1.0 * pf1(u / per * 9, 9, 41) + 0.35 * pn1(u / per * 31, 31, 43));
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const dz = (y - top) / P; let k;
        const bil = pvn(u * 1.3, dz * 1.6, Math.round(per * 1.3), 45), rimk = ss(0.5, 0.0, dz) * (0.6 + 0.4 * bil), fold = ss(0.45, 0.75, pvn(u * 2.6, dz * 2.2, Math.round(per * 2.6), 47));
        if (L.depth === 'clouds') k = clamp(0.55 + rimk * 0.45 + (1 - fold) * 0.2 - dz * 0.05 - 0.25 * (1 - bil), 0, 1); else k = clamp(rimk * 0.8 + (1 - fold) * 0.25 - dz * 0.06, 0, 1);
        const i = (y * W + x) * 4; d[i] = k > 0.5 ? lerp(mid[0], hi[0], (k - 0.5) * 2) : lerp(sh[0], mid[0], k * 2); d[i + 1] = k > 0.5 ? lerp(mid[1], hi[1], (k - 0.5) * 2) : lerp(sh[1], mid[1], k * 2); d[i + 2] = k > 0.5 ? lerp(mid[2], hi[2], (k - 0.5) * 2) : lerp(sh[2], mid[2], k * 2);
        if (L.depth === 'ink' && hh(Math.floor(u * 9), Math.floor(dz * 9), 49) < 0.012) { d[i] = 255; d[i + 1] = 214; d[i + 2] = 140; }
        d[i + 3] = 255 * clamp(y + 1 - top, 0, 1) * (L.depth === 'clouds' ? 1 : 1 - ss(4.5, 6, dz + top / P)); } }
    c.putImageData(im, 0, 0); return { cv, P, W, H }; }); }
  // the moon: the Catalogue's black moon (a disc of nothing, a gold rim and a faint violet sheen within) or the Bindery's silver moon
  function moonPic(land, P) { const L = LANDS[land], M = L.moon; return keep(`moon|${land}|${P}`, () => { const R = M.r * P, S = Math.ceil(R * 2 + 8), cv = mkc(S, S), c = cv.getContext('2d'), o = S / 2;
    if (M.black) { const g = c.createRadialGradient(o - R * 0.3, o - R * 0.35, R * 0.1, o, o, R); g.addColorStop(0, '#1A1026'); g.addColorStop(0.7, '#08050E'); g.addColorStop(1, '#030207'); c.fillStyle = g; c.beginPath(); c.arc(o, o, R, 0, TAU); c.fill(); c.strokeStyle = 'rgba(242,220,154,.85)'; c.lineWidth = Math.max(1, R * 0.03); c.stroke(); }
    else { const g = c.createRadialGradient(o - R * 0.3, o - R * 0.3, R * 0.1, o, o, R); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.75, '#DCE4F4'); g.addColorStop(1, '#AEBAD4'); c.fillStyle = g; c.beginPath(); c.arc(o, o, R, 0, TAU); c.fill();
      c.save(); c.clip(); const Rr = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(91); for (let i = 0; i < 16; i++) { const a = Rr() * TAU, dd = Math.sqrt(Rr()) * R * 0.85, rr = R * (0.04 + Rr() * 0.14), x = o + Math.cos(a) * dd, y = o + Math.sin(a) * dd; const cg = c.createRadialGradient(x + rr * 0.2, y + rr * 0.2, rr * 0.1, x, y, rr); cg.addColorStop(0, 'rgba(140,152,184,.45)'); cg.addColorStop(0.8, 'rgba(160,172,200,.3)'); cg.addColorStop(1, 'rgba(255,255,255,.25)'); c.fillStyle = cg; c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); } c.restore(); }
    return { cv, R, S }; }); }
  // a page (or, in the Ascent, a feather) drifting through the gulf
  function pagePic(land, P) { const L = LANDS[land]; return keep(`page|${land}|${P}`, () => { const w = Math.ceil(P * 0.5), h = Math.ceil(P * 0.66), cv = mkc(w + 4, h + 4), c = cv.getContext('2d');
    if (L.feathers) { c.translate((w + 4) / 2, (h + 4) / 2); c.beginPath(); c.moveTo(0, h * 0.48); c.quadraticCurveTo(w * 0.45, 0, w * 0.05, -h * 0.48); c.quadraticCurveTo(-w * 0.4, 0, 0, h * 0.48); const g = c.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#E2E6F4'); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(200,170,110,.7)'; c.lineWidth = Math.max(1, P * 0.02); c.beginPath(); c.moveTo(0, h * 0.48); c.quadraticCurveTo(w * 0.05, 0, w * 0.04, -h * 0.4); c.stroke(); return { cv }; }
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, L.pages); g.addColorStop(1, land === 'catalogue' ? '#C9B48A' : '#C8D0E4'); c.fillStyle = g; c.fillRect(2, 2, w, h); c.strokeStyle = 'rgba(40,30,50,.35)'; c.lineWidth = Math.max(0.6, P * 0.012); c.beginPath(); for (let j = 0; j < 6; j++) { const y = 2 + h * (0.18 + j * 0.12); c.moveTo(2 + w * 0.15, y); c.lineTo(2 + w * (0.55 + 0.3 * ((j * 7) % 3) / 2), y); } c.stroke(); return { cv }; }); }
  // the gulf's own texture, a wrapping tile fixed in the world: currents of ink curling (violet; the Bindery's pale silver), faint
  // lines of script in gold, specks; the Ascent's: soft wisps of cloud
  function voidTile(land, P) { const L = LANDS[land]; return keep(`void|${land}|${P}`, () => { const N = 8, S = Math.round(N * P), cv = mkc(S, S), c = cv.getContext('2d'), R = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)(land.length * 977 + 5), wrap = f => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) f(ox, oy); };
    if (L.depth === 'clouds') { for (let i = 0; i < 14; i++) { const x = R() * S, y = R() * S, r = P * (0.6 + R() * 1.4); wrap((ox, oy) => { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.save(); c.translate(x + ox, y + oy); c.scale(1.8, 0.6); c.translate(-x - ox, -y - oy); c.beginPath(); c.arc(x + ox, y + oy, r, 0, TAU); c.fill(); c.restore(); }); } return { cv, S, N }; }
    const cur = land === 'binding' ? '200,212,240' : '120,80,170', scr = land === 'binding' ? '230,238,255' : '242,210,138'; c.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, w = P * (0.6 + R() * 1.6), a = 0.08 + R() * 0.16, lw = P * (0.03 + R() * 0.06), curl = R() < 0.4; wrap((ox, oy) => { c.strokeStyle = `rgba(${cur},${a})`; c.lineWidth = lw; c.beginPath(); c.moveTo(x + ox - w, y + oy); c.bezierCurveTo(x + ox - w * 0.3, y + oy - P * 0.3, x + ox + w * 0.3, y + oy + P * 0.3, x + ox + w, y + oy); if (curl) c.arc(x + ox + w, y + oy - P * 0.15, P * 0.15, Math.PI / 2, Math.PI * 2.2); c.stroke(); }); }
    for (let i = 0; i < 9; i++) { const x = R() * S, y = R() * S, n = 4 + Math.floor(R() * 6), a = 0.1 + R() * 0.12; wrap((ox, oy) => { c.strokeStyle = `rgba(${scr},${a})`; c.lineWidth = Math.max(0.6, P * 0.025); c.beginPath(); c.moveTo(x + ox, y + oy); for (let j = 1; j <= n * 2; j++) c.quadraticCurveTo(x + ox + (j - 0.5) * P * 0.12, y + oy + (j % 2 ? -1 : 1) * P * 0.08, x + ox + j * P * 0.12, y + oy); c.stroke(); }); }
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${scr},${0.2 + R() * 0.5})`; c.beginPath(); c.arc(R() * S, R() * S, P * (R() < 0.15 ? 0.04 : 0.02), 0, TAU); c.fill(); }
    return { cv, S, N }; }); }
  // a fragment in the gulf (the kit): the floor's slab (its material, a gilt edge) over its page block torn into ink drips (the
  // Ascent's: a cloud island)
  function isle(land, v, P) { const A = HAS_W && window.LIB_PROPS, B = HAS_W && window.BELPROPS, Y = HAS_W && window.YUG_PROPS; if (!A || !B || !B.kit || !Y || !Y.kitx) return null; const L = LANDS[land].L;
    return keep(`isle|${land}|${v}|${P}`, () => { const K = B.kit, X = Y.kitx, X2 = A.kitx, w = [1.7, 1.25, 1.0][v % 3], S = K.surface(-w - 0.5, -0.9, w + 0.5, 3.6, P), sd = 300 + v * 17;
      try { X2.lit(K, L, () => { const R = K.R1(sd);
          if (L === 'holy') { const puffs = []; for (let i = 0; i < 9; i++) puffs.push([(R() - 0.5) * w * 1.8, 0.1 + R() * 0.9, 0.3 + R() * 0.35]); puffs.sort((a, b) => a[1] - b[1]); for (const [x, y, r] of puffs) X.lump(K, S, x, y, r * w / 1.4, r * 0.7, { amp: 0.12, fr: 3, sd: sd + x * 9, bump: 0.25, leaf: 4, mat: (dx, dy, ao, e) => X2.cloudM(K, dx + x, dy + y, sd, 1 - e) }); S.unlock();
            K.rbox(S, 0, 0.08, w * 0.9, 0.35, 0, 0.18, 0.05, (f, u, vv) => { X2.marbleL(K, u * 2, vv * 2, sd, L); if (f === 'f' && Math.abs(vv - 0.09) < 0.025) X2.metalM(K, u * 4, vv, sd, L, 0.4); }); S.unlock(); }
          else { K.rbox(S, 0, 0.08, w, 0.38, -0.22, 0.0, 0.03, (f, u, vv) => { X2.parchM(K, u * 3, vv * 40, sd, false); if (md(vv * 50, 1) < 0.3) K.M.ao *= 0.8; }); S.unlock();
            const drips = []; for (let i = 0; i < 9; i++) { const x = (R() - 0.5) * w * 1.9, len = 0.4 + R() * 1.6; drips.push([x, len]); } for (const [x, len] of drips) K.tube(S, [[x, 0.3], [x + (R() - 0.5) * 0.1, 0.3 + len]], 0.07, 0.015, (t, s2) => { X2.inkGlassM(K, t, s2, sd); X2.glowAdd(K.M, X2.E_INK, 0.05); }); S.unlock();
            K.rbox(S, 0, 0.08, w + 0.04, 0.4, 0, 0.2, 0.04, (f, u, vv) => { X2.marbleL(K, u * 2, vv * 2, sd, L); if (f === 'f' && Math.abs(vv - 0.1) < 0.025) X2.metalM(K, u * 4, vv, sd, L, 0.4); }); S.unlock();
            const c = S.c; c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, 1.2, 0, 3.4); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(-w - 0.5, 1.2, w * 2 + 1, 2.4); c.restore(); }
          K.ink(S, X2.INK[L], 0.35); }); }
      catch (e) { if (typeof console !== 'undefined') console.warn('LIB_SKY isle', e); S.cv.width = S.cv.height = 1; return null; }
      const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1; return { cv, ax: S.ax, ay: S.ay, P }; }); }
  const LADDER = [12, 18, 24, 32, 44, 60];
  const pP = want => LADDER.find(q => q >= want) || LADDER[LADDER.length - 1];
  const sP = Tk => Math.min(60, pP(Tk * 0.55));

  /* v538 LS (the user: "polish up the background too so it's higher in quality. With pastel/kaleidoscopic dreamlike background and
     colours ... keep the colour tone as is ... Render them all on gpu"): behind everything a slowly turning kaleidoscope of soft
     pastel (LS-FX 625, laid over the land's own sky, deep and faint in the Catalogue, silver in the Bindery, bright in the Ascent),
     a pastel sunburst behind the moon or heaven's light (627) and ribbons of pastel light waving across the sky (628); two far fields
     in parallax in the gulf, each a square of the void that wraps both ways, painted once per land and sharpness: the far one (a
     quarter of the camera's speed) floating bookcases (shelves of spines, a pediment, candles on the ledges), towers of stacked books
     and broken gothic arches with rose windows (the Catalogue's dark ink edged in gold, the Bindery's silver and marble), in the Ascent
     temples on clouds and golden gates under halos with puffs of cloud between; the near one (half the camera's speed) books adrift,
     shut or fallen open, loose pages, quills and, in the Ascent, feathers. Their lights (candle flames, rose windows turning through
     the pastels, halos) are the GPU's, with dream cloud drifting through the Ascent (626) and pastel bokeh rising over the gulf (629).
     lowFx keeps the kaleidoscope and the far field only */
  const DREAM = {
    catalogue: { body: '#120C1C', mid: '#221830', hi: '#3E2E50', rim: '#F2D28A', spines: ['#5E2E40', '#2E3C62', '#3C4E30', '#62502E', '#4A2E62'], pg: '#E8DCC0', glow: '#FFD27A', cloud: null, far: 0.62, near: 0.82, kal: ['#3A2456', 0.4, 0.2], burst: '#E8C36A', veil: '#B890E8', bokeh: '#E8C890', set: 'lib' },
    binding: { body: '#2A3248', mid: '#4A5470', hi: '#9AA6C4', rim: '#F4F7FF', spines: ['#6A7094', '#8890B0', '#56607E', '#A4AACA', '#7A6E9A'], pg: '#F6F8FF', glow: '#DCE6FF', cloud: null, far: 0.58, near: 0.76, kal: ['#56628A', 0.32, 0.42], burst: '#DCE6FF', veil: '#C8D4FF', bokeh: '#E6ECFF', set: 'lib' },
    archive: { body: '#E2A8C6', mid: '#F8DCEA', hi: '#FFFFFF', rim: '#E88AB4', spines: ['#F0C8D8', '#E8C8F0', '#FFD6E6', '#F4B0D0'], pg: '#FFF4F8', glow: '#FFC2E2', cloud: '#FFF2F8', cloudSh: '#EEC2DE', far: 0.62, near: 0.85, kal: ['#FFD6EA', 0.42, 1.0], burst: '#FFB4DC', veil: '#FF9AD2', bokeh: '#FFDCEE', set: 'holy' } };
  const DFAR = { far: { f: 0.26, z: 0.7, S: 60, cap: 40 }, near: { f: 0.5, z: 0.9, S: 36, cap: 30 } };
  const PAST = []; for (let i = 0; i < 24; i++) { const h = i / 24, c = [0, 0.33, 0.67].map(o => Math.round(255 * (0.5 * (0.5 + 0.5 * Math.cos(TAU * (h + o))) + 0.5 * [1, 0.94, 0.86][Math.round(o * 3)]))); PAST.push('#' + c.map(v => v.toString(16).padStart(2, '0')).join('')); }
  const pastel = h => PAST[md(Math.floor(h * 24), 24)];
  function dreamTile(land, layer, P) { const C = DREAM[land], Ly = DFAR[layer], S = Ly.S; return keep(`dream|${land}|${layer}|${P}`, () => {
    const cv = mkc(S * P, S * P), g = cv.getContext('2d'), R = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)((land.length * 131 + (layer === 'far' ? 7 : 3)) * 977 + 29), out = { cv, P, S, candles: [], roses: [], halos: [] };
    g.scale(P, P);
    const wrap = (x, y, r, f) => { for (const dy of [-S, 0, S]) for (const dx of [-S, 0, S]) { const X = x + dx, Y = y + dy; if (X + r < 0 || X - r > S || Y + r < 0 || Y - r > S) continue; f(X, Y); } };
    const piece = (w, h, ax, ay, draw) => { const pc = mkc(w * P, h * P), q = pc.getContext('2d'); q.scale(P, P); q.translate(ax, ay); q.lineJoin = 'round'; q.lineCap = 'round'; draw(q); return pc; };
    const lay = (pc, x, y, ax, ay, w, h) => wrap(x - ax + w / 2, y - ay + h / 2, Math.max(w, h) / 2 + 1, (X, Y) => g.drawImage(pc, X - w / 2, Y - h / 2, w, h));
    const rot = (x, y, s, a) => (lx, ly) => [x + (Math.cos(a) * lx - Math.sin(a) * ly) * s, y + (Math.sin(a) * lx + Math.cos(a) * ly) * s];
    const slab = (q, x0, y0, x1, y1, ra) => { const gr = q.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, C.hi); gr.addColorStop(0.45, C.mid); gr.addColorStop(1, C.body); q.fillStyle = gr; q.fillRect(x0, y0, x1 - x0, y1 - y0); q.strokeStyle = C.rim; q.globalAlpha = ra == null ? 0.5 : ra; q.lineWidth = 0.07; q.strokeRect(x0, y0, x1 - x0, y1 - y0); q.globalAlpha = 1; };
    // (a row of spines on a shelf from x0 to x1, standing on y, up to h tall: each its own colour and height, a gold band, some leaning)
    const spines = (q, x0, x1, y, h) => { let x = x0; while (x < x1 - 0.12) { const w = 0.14 + R() * 0.22, hh2 = h * (0.62 + R() * 0.36), lean = R() < 0.12 ? (R() - 0.5) * 0.5 : 0, c = C.spines[Math.floor(R() * C.spines.length)];
      q.save(); q.translate(x + w / 2, y); q.rotate(lean); q.fillStyle = c; q.fillRect(-w / 2, -hh2, w * 0.92, hh2); q.fillStyle = 'rgba(0,0,0,.28)'; q.fillRect(w * 0.22, -hh2, w * 0.24, hh2);
      q.fillStyle = C.rim; q.globalAlpha = 0.55; q.fillRect(-w / 2, -hh2 * 0.82, w * 0.92, 0.035); q.fillRect(-w / 2, -hh2 * 0.2, w * 0.92, 0.035); q.globalAlpha = 1; q.restore(); x += w + (lean ? 0.12 : 0.01); } };
    /* a floating bookcase (about 3 wide, 7 tall at s 1): its shelves full, a pediment, its foot broken into falling books and loose pages */
    const bookcase = (x, y, s, a) => { const w = 3.2, h = 7, pc = piece((w + 2) * s, (h + 4) * s, (w / 2 + 1) * s, (h + 1.5) * s, q => { q.scale(s, s); q.rotate(a);
        slab(q, -w / 2, -h, w / 2, 0, 0.6); const n = 5; for (let k = 0; k < n; k++) { const y0 = -h + 0.5 + k * (h - 0.7) / n, y1 = y0 + (h - 0.7) / n - 0.12; q.fillStyle = 'rgba(0,0,0,.55)'; q.fillRect(-w / 2 + 0.22, y0, w - 0.44, y1 - y0); spines(q, -w / 2 + 0.26, w / 2 - 0.26, y1, y1 - y0 - 0.05); q.fillStyle = C.rim; q.globalAlpha = 0.45; q.fillRect(-w / 2 + 0.2, y1, w - 0.4, 0.06); q.globalAlpha = 1; }
        q.fillStyle = C.mid; q.beginPath(); q.moveTo(-w / 2 - 0.2, -h); q.lineTo(0, -h - 1.0); q.lineTo(w / 2 + 0.2, -h); q.closePath(); q.fill(); q.strokeStyle = C.rim; q.lineWidth = 0.08; q.globalAlpha = 0.7; q.stroke(); q.globalAlpha = 1;
        q.fillStyle = C.body; for (let k = 0; k < 5; k++) { q.save(); q.translate(-w / 2 + 0.4 + R() * (w - 0.8), 0.4 + R() * 1.8); q.rotate(R() * TAU); q.fillRect(-0.18, -0.12, 0.36, 0.24); q.restore(); } });
      lay(pc, x, y, (w / 2 + 1) * s, (h + 1.5) * s, (w + 2) * s, (h + 4) * s);
      if (C.set === 'lib') for (let k = 0; k < 2; k++) if (R() < 0.7) { const [cx, cy] = rot(x, y, s, a)((k ? 1 : -1) * (w / 2 - 0.4), -h + 0.5 + Math.floor(R() * 4 + 1) * (h - 0.7) / 5 - 0.12); out.candles.push([md(cx, S), md(cy, S), s]); } };
    /* a tower of stacked books, an open one on top */
    const tower = (x, y, s, a) => { const n = 9 + Math.floor(R() * 7), pc = piece(5 * s, (n * 0.5 + 3) * s, 2.5 * s, (n * 0.5 + 1.5) * s, q => { q.scale(s, s); q.rotate(a); let yy = 0;
        for (let k = 0; k < n; k++) { const w = 1.6 + R() * 1.2, th = 0.32 + R() * 0.25, ox = (R() - 0.5) * 0.4, c = C.spines[Math.floor(R() * C.spines.length)]; q.save(); q.translate(ox, yy - th / 2); q.rotate((R() - 0.5) * 0.12); q.fillStyle = C.pg; q.fillRect(-w / 2 + 0.06, -th / 2 + 0.05, w - 0.12, th - 0.1); q.fillStyle = c; q.fillRect(-w / 2, -th / 2, w * 0.18, th); q.fillRect(-w / 2, -th / 2, w, 0.06); q.fillRect(-w / 2, th / 2 - 0.06, w, 0.06); q.strokeStyle = C.rim; q.globalAlpha = 0.45; q.lineWidth = 0.05; q.strokeRect(-w / 2, -th / 2, w, th); q.globalAlpha = 1; q.restore(); yy -= th; }
        q.fillStyle = C.pg; q.beginPath(); q.moveTo(-1.3, yy - 0.1); q.quadraticCurveTo(-0.6, yy - 0.5, 0, yy - 0.05); q.quadraticCurveTo(0.6, yy - 0.5, 1.3, yy - 0.1); q.lineTo(1.25, yy + 0.08); q.lineTo(-1.25, yy + 0.08); q.closePath(); q.fill(); q.strokeStyle = C.rim; q.lineWidth = 0.05; q.globalAlpha = 0.6; q.stroke(); q.globalAlpha = 1; });
      lay(pc, x, y, 2.5 * s, (n * 0.5 + 1.5) * s, 5 * s, (n * 0.5 + 3) * s); };
    /* a broken gothic arch: two clustered columns, a pointed arch, a rose window over it, the left column broken off */
    const arch = (x, y, s) => { const w = 4, h = 8, pc = piece((w + 2) * s, (h + 3) * s, (w / 2 + 1) * s, (h + 0.5) * s, q => { q.scale(s, s);
        for (const sg of [-1, 1]) { const top = sg < 0 ? -h * 0.55 : -h * 0.62; slab(q, sg * w / 2 - 0.35, top, sg * w / 2 + 0.35, sg < 0 ? -0.6 : 0, 0.55); for (let k = 0; k < 4; k++) { q.fillStyle = 'rgba(0,0,0,.25)'; q.fillRect(sg * w / 2 - 0.35, top + k * 1.2 + 0.6, 0.7, 0.06); } }
        q.lineWidth = 0.55; q.strokeStyle = C.mid; q.beginPath(); q.moveTo(w / 2, -h * 0.62); q.quadraticCurveTo(w / 2, -h * 0.98, 0, -h); q.quadraticCurveTo(-w / 2 * 0.6, -h * 0.96, -w / 2 * 0.85, -h * 0.78); q.stroke(); q.lineWidth = 0.07; q.strokeStyle = C.rim; q.globalAlpha = 0.7; q.stroke(); q.globalAlpha = 1;
        const rr = 0.95; q.fillStyle = C.body; q.beginPath(); q.arc(0, -h * 0.8, rr, 0, TAU); q.fill(); q.strokeStyle = C.rim; q.lineWidth = 0.08; q.globalAlpha = 0.75; q.stroke(); for (let k = 0; k < 8; k++) { const an = k / 8 * TAU; q.beginPath(); q.moveTo(0, -h * 0.8); q.lineTo(Math.cos(an) * rr, -h * 0.8 + Math.sin(an) * rr); q.stroke(); } q.globalAlpha = 1; });
      lay(pc, x, y, (w / 2 + 1) * s, (h + 0.5) * s, (w + 2) * s, (h + 3) * s); out.roses.push([md(x, S), md(y - h * 0.8 * s, S), 0.95 * s, R()]); };
    const mirror = (x, y, s) => { const pc = piece(3 * s, 4 * s, 1.5 * s, 2 * s, q => { q.scale(s, s); q.fillStyle = C.mid; q.beginPath(); q.ellipse(0, 0, 1.1, 1.6, 0, 0, TAU); q.fill(); q.strokeStyle = C.rim; q.lineWidth = 0.12; q.stroke(); const gr = q.createLinearGradient(-0.8, -1.2, 0.8, 1.2); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.4, '#B8C2E0'); gr.addColorStop(1, '#5A6488'); q.fillStyle = gr; q.beginPath(); q.ellipse(0, 0, 0.88, 1.36, 0, 0, TAU); q.fill(); q.strokeStyle = 'rgba(255,255,255,.7)'; q.lineWidth = 0.08; q.beginPath(); q.moveTo(-0.5, -0.6); q.lineTo(0.1, -1.0); q.stroke(); });
      lay(pc, x, y, 1.5 * s, 2 * s, 3 * s, 4 * s); out.halos.push([md(x, S), md(y, S), 1.4 * s]); };
    /* the Ascent's: a puff of cloud (white billows, lilac in their folds) */
    const cloud = (q, x, y, w, h) => { const ps = []; for (let k = 0; k < 9; k++) ps.push([x + (R() - 0.5) * w, y + (R() - 0.3) * h * 0.5, (0.35 + R() * 0.4) * h]); ps.sort((a, b) => a[1] - b[1]);
      const rg = (h, a) => { const v = hex(h); return `rgba(${v[0]},${v[1]},${v[2]},${a})`; };   // (the lilac folds first, a little under each billow, then the billows soft-edged over them: no outlines)
      for (const [px, py, pr] of ps) { const gr = q.createRadialGradient(px, py + pr * 0.3, 0, px, py + pr * 0.3, pr * 1.1); gr.addColorStop(0, rg(C.cloudSh, 0.9)); gr.addColorStop(0.6, rg(C.cloudSh, 0.55)); gr.addColorStop(1, rg(C.cloudSh, 0)); q.fillStyle = gr; q.fillRect(px - pr * 1.1, py - pr * 0.8, pr * 2.2, pr * 2.2); }
      for (const [px, py, pr] of ps) { const gr = q.createRadialGradient(px - pr * 0.15, py - pr * 0.25, 0, px, py - pr * 0.1, pr); gr.addColorStop(0, rg(C.cloud, 1)); gr.addColorStop(0.55, rg(C.cloud, 0.95)); gr.addColorStop(1, rg(C.cloud, 0)); q.fillStyle = gr; q.fillRect(px - pr, py - pr * 1.1, pr * 2, pr * 2); } };
    const temple = (x, y, s) => { const pc = piece(13 * s, 10 * s, 6.5 * s, 6.5 * s, q => { q.scale(s, s); cloud(q, 0, 0.6, 7, 2.4);
        slab(q, -3, -0.4, 3, 0.1, 0.6); slab(q, -2.6, -0.8, 2.6, -0.4, 0.6); for (let k = 0; k < 6; k++) { const cx = -2.2 + k * 0.88; const gr = q.createLinearGradient(cx - 0.18, 0, cx + 0.18, 0); gr.addColorStop(0, C.hi); gr.addColorStop(1, C.body); q.fillStyle = gr; q.fillRect(cx - 0.17, -3.6, 0.34, 2.8); }
        slab(q, -2.7, -4.0, 2.7, -3.6, 0.7); q.fillStyle = C.mid; q.beginPath(); q.moveTo(-2.9, -4.0); q.lineTo(0, -5.3); q.lineTo(2.9, -4.0); q.closePath(); q.fill(); q.strokeStyle = C.rim; q.lineWidth = 0.12; q.stroke(); cloud(q, 0, 0.9, 5, 1.4); });
      lay(pc, x, y, 6.5 * s, 6.5 * s, 13 * s, 10 * s); out.halos.push([md(x, S), md(y - 4.6 * s, S), 1.1 * s]); };
    const gate = (x, y, s) => { const pc = piece(11 * s, 12 * s, 5.5 * s, 9 * s, q => { q.scale(s, s); cloud(q, 0, 0.5, 6, 2);
        for (const sg of [-1, 1]) slab(q, sg * 2.2 - 0.3, -5, sg * 2.2 + 0.3, 0, 0.7); q.strokeStyle = C.rim; q.lineWidth = 0.32; q.beginPath(); q.arc(0, -5, 2.2, Math.PI, 0); q.stroke();
        q.lineWidth = 0.08; for (let k = -4; k <= 4; k++) { const bx = k * 0.44, top = -5 - Math.sqrt(Math.max(0, 4.84 - bx * bx)); q.beginPath(); q.moveTo(bx, 0); q.lineTo(bx, top + 0.2); q.stroke(); q.fillStyle = C.rim; q.beginPath(); q.moveTo(bx - 0.1, top + 0.4); q.lineTo(bx, top + 0.1); q.lineTo(bx + 0.1, top + 0.4); q.fill(); }
        q.lineWidth = 0.12; q.globalAlpha = 0.8; q.beginPath(); q.ellipse(0, -8.1, 1.0, 0.3, 0, 0, TAU); q.stroke(); q.globalAlpha = 1; cloud(q, 0, 0.8, 4.4, 1.3); });
      lay(pc, x, y, 5.5 * s, 9 * s, 11 * s, 12 * s); out.halos.push([md(x, S), md(y - 8.1 * s, S), 1.3 * s]); out.halos.push([md(x, S), md(y - 3 * s, S), 2.2 * s]); };
    /* the near field's drifting things: a book shut or fallen open, a page, a quill, a feather */
    const book = (x, y, s, a) => { const open = R() < 0.5, c = C.spines[Math.floor(R() * C.spines.length)], pc = piece(3 * s, 3 * s, 1.5 * s, 1.5 * s, q => { q.scale(s, s); q.rotate(a);
        if (open) { for (const sg of [-1, 1]) { q.fillStyle = c; q.beginPath(); q.moveTo(0, 0.1); q.quadraticCurveTo(sg * 0.5, -0.25, sg * 1.05, -0.05); q.lineTo(sg * 1.05, 0.12); q.quadraticCurveTo(sg * 0.5, -0.08, 0, 0.26); q.closePath(); q.fill(); q.fillStyle = C.pg; q.beginPath(); q.moveTo(0, 0.06); q.quadraticCurveTo(sg * 0.5, -0.32, sg * 0.98, -0.1); q.lineTo(sg * 0.98, 0.04); q.quadraticCurveTo(sg * 0.5, -0.16, 0, 0.18); q.closePath(); q.fill();
            q.strokeStyle = 'rgba(60,40,70,.35)'; q.lineWidth = 0.025; for (let k = 0; k < 3; k++) { q.beginPath(); q.moveTo(sg * 0.18, -0.06 - k * 0.03); q.quadraticCurveTo(sg * 0.5, -0.24 - k * 0.02, sg * 0.86, -0.14 - k * 0.01); q.stroke(); } } }
        else { q.fillStyle = C.pg; q.fillRect(-0.62, -0.42, 1.2, 0.8); q.fillStyle = c; q.fillRect(-0.66, -0.46, 1.26, 0.84); q.fillStyle = C.pg; q.fillRect(-0.55, 0.28, 1.12, 0.1); q.fillStyle = 'rgba(0,0,0,.3)'; q.fillRect(-0.66, -0.46, 0.18, 0.84); q.strokeStyle = C.rim; q.globalAlpha = 0.6; q.lineWidth = 0.05; q.strokeRect(-0.4, -0.3, 0.8, 0.5); q.globalAlpha = 1; } });
      lay(pc, x, y, 1.5 * s, 1.5 * s, 3 * s, 3 * s); };
    const leaf = (x, y, s, a) => { const kind = C.set === 'holy' ? 'feather' : R() < 0.75 ? 'page' : 'quill', pc = piece(2 * s, 2 * s, s, s, q => { q.scale(s, s); q.rotate(a);
        if (kind === 'page') { q.fillStyle = C.pg; q.beginPath(); q.moveTo(-0.4, -0.5); q.lineTo(0.38, -0.46); q.quadraticCurveTo(0.46, 0, 0.4, 0.52); q.lineTo(-0.36, 0.5); q.closePath(); q.fill(); q.strokeStyle = 'rgba(60,40,70,.3)'; q.lineWidth = 0.025; for (let k = 0; k < 5; k++) { q.beginPath(); q.moveTo(-0.28, -0.32 + k * 0.17); q.lineTo(0.1 + R() * 0.2, -0.32 + k * 0.17); q.stroke(); } }
        else { q.fillStyle = kind === 'feather' ? '#FFFFFF' : C.pg; q.beginPath(); q.moveTo(0, 0.7); q.quadraticCurveTo(0.34, 0, 0.04, -0.7); q.quadraticCurveTo(-0.28, 0, 0, 0.7); q.fill(); q.strokeStyle = kind === 'feather' ? 'rgba(220,180,110,.8)' : C.rim; q.lineWidth = 0.04; q.beginPath(); q.moveTo(0, 0.85); q.quadraticCurveTo(0.04, 0, 0.04, -0.7); q.stroke(); } });
      lay(pc, x, y, s, s, 2 * s, 2 * s); };
    if (layer === 'far') {   // (spread out so a piece comes round only every few screens)
      if (C.set === 'holy') { for (let k = 0; k < 2; k++) temple(S * (0.15 + 0.5 * k + R() * 0.15), S * (0.3 + 0.4 * k + R() * 0.1), 0.95 + R() * 0.35); for (let k = 0; k < 2; k++) gate(S * (0.42 + 0.5 * k + R() * 0.1), S * (0.68 - 0.42 * k + R() * 0.1), 0.85 + R() * 0.3);
        for (let k = 0; k < 7; k++) { const pc = piece(12, 6, 6, 3, q => cloud(q, 0, 0, 5 + R() * 2, 1.4 + R() * 0.6)); lay(pc, R() * S, R() * S, 6, 3, 12, 6); } }
      else { for (let k = 0; k < 3; k++) bookcase(S * (0.1 + 0.33 * k + R() * 0.1), S * (0.25 + R() * 0.55), 0.85 + R() * 0.4, (R() - 0.5) * 0.35); for (let k = 0; k < 3; k++) tower(S * (0.25 + 0.33 * k + R() * 0.08), S * (0.2 + R() * 0.6), 0.9 + R() * 0.4, (R() - 0.5) * 0.2);
        arch(S * (0.6 + R() * 0.1), S * (0.55 + R() * 0.15), 1.0 + R() * 0.3); arch(S * (0.05 + R() * 0.1), S * (0.85 + R() * 0.1), 0.8 + R() * 0.2); if (land === 'binding') for (let k = 0; k < 3; k++) mirror(R() * S, R() * S, 0.8 + R() * 0.5); } }
    else { for (let k = 0; k < 9; k++) book(R() * S, R() * S, 0.9 + R() * 0.6, R() * TAU); for (let k = 0; k < 16; k++) leaf(R() * S, R() * S, 0.7 + R() * 0.5, R() * TAU); }
    return out; }); }
  const dSc = (V, layer) => Math.min(V.T * DFAR[layer].z, V.H / DFAR[layer].cap), dP = (V, layer) => Math.min(layer === 'far' ? 18 : 24, pP(dSc(V, layer) * (V.k || 1)));
  function dEach(V, layer, f, t) { const Ly = DFAR[layer], T = V.T, sc = dSc(V, layer), Sp = Ly.S * sc, camX = (V.W / 2 - V.sx(0)) / T, camY = (V.H / 2 - V.sy(0)) / T, bob = layer === 'near' ? Math.sin((t || 0) * 0.25) * T * 0.25 : Math.sin((t || 0) * 0.15) * T * 0.12, drift = layer === 'near' ? (t || 0) * T * 0.08 : 0;
    const x0 = md(V.W / 2 - camX * T * Ly.f + drift, Sp) - Sp, y0 = md(V.H / 2 - camY * T * Ly.f + bob + (layer === 'far' ? 0.37 : 0.71) * Sp, Sp) - Sp;
    for (let y = y0; y < V.H; y += Sp) for (let x = x0; x < V.W; x += Sp) if (x + Sp > 0 && y + Sp > 0) f(x, y, sc); }
  function dreamLayer(c, V, layer) { const C = DREAM[V.land]; if (!C) return; const s = dreamTile(V.land, layer, dP(V, layer)); if (!s) return;
    c.save(); c.globalAlpha = C[layer]; dEach(V, layer, (x, y, sc) => blitPart(c, s.cv, x, y, s.S * sc + 0.5, s.S * sc + 0.5, V.W, V.H), V.t); c.restore(); }
  // the sky's dream (under the moon and the skyline): the kaleidoscope over the whole view, the sunburst, the veils
  function dreamSky(Q, V, L, lf, t) { const C = DREAM[V.land]; if (!C) return; const W = V.W, H = V.H, T = V.T, yt = dy => V.sy(V.top + dy);
    Q.quad(625, W / 2, H / 2, W / 2, 0, 0, H / 2, C.kal[0], C.kal[1], V.land.length * 0.13, C.kal[2], W / Math.max(1, H));
    const M = L.moon || L.sun; if (M) each(V, L.per, M.fx, L.per * 0.6, xw => { const X = V.sx(xw), Y = yt(M.t), R = T * (L.sun ? 11 : 8); if (Y < -R || Y > H + R) return; Q.quad(627, X, Y, R, 0, 0, R, C.burst, L.sun ? 0.5 : 0.32, 0.3, L.sun ? 14 : 10, 1.0); });
    if (!lf) for (let k = 0; k < 2; k++) { const Y = yt(-7 - k * 4.5); if (Y < -T * 4 || Y > H + T * 4) continue; Q.quad(628, W / 2, Y, W * 0.75, 0, 0, T * 2.4, C.veil, (L.sun ? 0.32 : 0.22) * (k ? 0.7 : 1), k * 0.37 + 0.1, 0.6 + 0.4 * Math.sin(t * 0.21 + k * 2)); } }
  // the fields' lights: candle flames on the bookcases, rose windows turning through the pastels, halos; the Ascent's dream cloud; bokeh rising
  function dreamAir(Q, V, L, lf, t) { const C = DREAM[V.land]; if (!C) return; const W = V.W, H = V.H, T = V.T, on = (X, Y, m) => X > -m && Y > -m && X < W + m && Y < H + m;
    for (const layer of ['far']) { const s = CACHE.get(`dream|${V.land}|${layer}|${dP(V, layer)}`); if (!s) continue; const k = C[layer];
      dEach(V, layer, (x, y, sc) => {
        for (const [cx, cy, sz] of s.candles) { const X = x + cx * sc, Y = y + cy * sc, h = 0.45 * sz * sc; if (!on(X, Y, h * 6)) continue; Q.quad(622, X, Y - h, h * 0.45, 0, 0, h, C.glow, 0.8 * k, cx * 0.1, 1, 0); Q.glow(X, Y - h * 0.6, h * 3, C.glow, 0.18 * k); }
        for (const [rx, ry, rr, h0] of s.roses) { const X = x + rx * sc, Y = y + ry * sc, R2 = rr * sc; if (!on(X, Y, R2 * 3)) continue; const hu = h0 + t * 0.03; Q.glow(X, Y, R2 * 0.95, pastel(hu), 0.42 * k); Q.glow(X, Y, R2 * 2.2, pastel(hu + 0.33), 0.12 * k); }
        for (const [hx, hy, hr] of s.halos) { const X = x + hx * sc, Y = y + hy * sc, R2 = hr * sc; if (!on(X, Y, R2 * 3)) continue; Q.glow(X, Y, R2 * 1.6, C.glow, (0.22 + 0.06 * Math.sin(t * 0.8 + hx)) * k); if (!lf) Q.ring(X, Y, R2, '#FFFFFF', 0.12 * k, R2 * 0.12); } }, t); }
    if (C.cloud && !lf) { const camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T, Cw = 22;   // (dream cloud drifting through the gulf, fixed in the world in cells, slow)
      for (let gy = Math.floor((camY - H / 2 / T) / 9) - 1; gy <= Math.ceil((camY + H / 2 / T) / 9); gy++) for (let gx = Math.floor((camX - W / 2 / T) / Cw) - 1; gx <= Math.ceil((camX + W / 2 / T) / Cw); gx++) { if (hh(gx, gy, 811) > 0.55) continue;
        const xw = (gx + hh(gx, gy, 812)) * Cw + md(t * 0.12 + hh(gx, gy, 813) * Cw, Cw) - Cw / 2, yw = (gy + hh(gx, gy, 814)) * 9, X = V.sx(xw), Y = V.sy(yw), rw = T * (5 + 4 * hh(gx, gy, 815)), rh = T * (1.6 + hh(gx, gy, 816)); if (!on(X, Y, rw)) continue;
        Q.quad(626, X, Y, rw, 0, 0, rh, C.cloud, 0.55, hh(gx, gy, 817) * 9, hh(gx, gy, 818), 0.5); } }
    if (!lf) Q.quad(629, W / 2, H / 2, W / 2, 0, 0, H / 2, C.bokeh, L.sun ? 0.5 : 0.38, V.land.length * 0.21, 0.55, W / Math.max(1, H)); }

  /* ======================= v539 LK: the deep views ======================= */
  /* (the user: "For the background I need more polish across all dungeons, more unique elements and design on each dungeons. And
     better parallaxing effect please. Expansive and realistic like rift 3"): three deeper views per land in parallax, each painted
     once per land and sharpness and drawn as a few blits a frame. d0, at a twentieth of the camera's speed, is the land's far
     horizon over the gulf: a luminous band of mist with the land's distant shapes standing in it, paler and softer the farther
     they are. d1, at a seventh, holds colossal pieces adrift in the haze. d2, at two fifths (between the dream's far and near
     fields), holds a few nearer pieces, clearer and warmer. Each drifts slowly sideways and the nearest bobs.
       catalogue: brutalist concrete stacks of shelving receding into violet haze (reading lamps lit in their bays), giant stone
         stairways and arches, loose pages;
       binding: a mirrored silver horizon under colossal hanging quills and open books, silver rings, floating mirror shards and
         crystalline frames catching pastel light;
       archive: towering pink cloudscapes with sunlit rims at several depths, golden-pink gates and colonnades far off, soft
         celestial rays, floating cloud islands.
     lowFx drops d2; window.__LSKY2 = 0 turns the three off. */
  const DL = { d0: { f: 0.05, z: 0.34, S: 100, cap: 58, pc: 10, dx: 0.02, ph: 0 }, d1: { f: 0.14, z: 0.52, S: 84, cap: 46, pc: 20, dx: 0.035, ph: 0.37 }, d2: { f: 0.4, z: 1.0, S: 70, cap: 30, pc: 32, dx: 0.06, ph: 0.71, bob: 0.22 } };
  const deepOn = () => !(HAS_W && window.__LSKY2 === 0);
  const DEEP = {
    catalogue: { lit: '#8E86A6', mid: '#5C5474', dk: '#2A2438', hi: '#B6AECC', void: '#120E1C', rim: '#F2D28A', lamp: '#FFC870', lampHi: '#FFF4D0', shade: '#5E9A7E',
      spines: ['#7A3E54', '#3E5480', '#4E6640', '#806A3E', '#62407E', '#9A7A5A'], pg: '#EDE2C8', haze: '#2E2444', hazeFar: '#4E4070', band: '#3A2C56', glow: '#A48AC8', rose: '#D49AC0', teal: '#7EB0C4' },
    binding: { lit: '#DCE2F2', mid: '#9AA4C2', dk: '#4A5272', hi: '#F8FAFF', edge: '#5A6488', nib: '#3A4058', pastel: ['#F4D2EA', '#D2DEFF', '#CBEFF4', '#E4D4FF', '#FFF0DC', '#E8EEFA'],
      pg: '#EEF2FF', haze: '#36405E', hazeFar: '#6C78A0', band: '#3E4A72', glow: '#DCE4FF', rose: '#E8BCDC', teal: '#A8D8E8' },
    archive: { cl: '#FFD6EA', clHi: '#FFF4F8', clSh: '#EEBCD8', clDk: '#C894BE', gold: '#EC8CB8', goldHi: '#FFD8EC', marble: '#FFEEF6',
      haze: '#F4D2E6', hazeFar: '#FAE2F0', band: '#FFDCEC', glow: '#FFF0F6', rose: '#FFB4D6', teal: '#F2C8F0' } };
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const rgba = (h, a) => { const v = hex(h); return `rgba(${v[0]},${v[1]},${v[2]},${a})`; };
  // a piece painted on its own canvas, w x h units at P px each, drawn in units from its top left
  function sub(w, h, P, draw) { const cv = mkc(w * P, h * P), q = cv.getContext('2d'); q.scale(P, P); q.lineJoin = 'round'; q.lineCap = 'round'; draw(q); return { cv, w, h, q }; }
  const overAll = (q, w, h, fill, a, op) => { q.save(); q.globalCompositeOperation = op || 'source-atop'; q.globalAlpha = a; q.fillStyle = fill; q.fillRect(-1, -1, w + 2, h + 2); q.restore(); };
  const vgrad = (q, y0, y1, stops) => { const g = q.createLinearGradient(0, y0, 0, y1); for (const [o, c] of stops) g.addColorStop(o, c); return g; };
  // the air between: the piece mixed toward the haze, more so toward its foot, and its foot dissolved into it
  function aerial(sp, col, a, foot) { const q = sp.q, w = sp.w, h = sp.h; if (a > 0) overAll(q, w, h, col, a);
    if (foot) { overAll(q, w, h, vgrad(q, h * (1 - foot), h, [[0, rgba(col, 0)], [1, rgba(col, Math.min(1, a + 0.45))]]), 1); overAll(q, w, h, vgrad(q, h * (1 - foot * 0.55), h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]), 1, 'destination-out'); }
    return sp; }
  const thin = (sp, a) => { overAll(sp.q, sp.w, sp.h, '#000', a, 'destination-out'); return sp; };
  const putW = (g, sp, x, y, S) => { for (const dx of [-S, 0, S]) { const X = x + dx; if (X + sp.w < 0 || X > S) continue; g.drawImage(sp.cv, X, y, sp.w, sp.h); } sp.cv.width = sp.cv.height = 1; sp.q = null; };   // (a piece of the horizon, given back once laid)

  /* ---- the Catalogue's pieces: brutalist concrete ---- */
  // a stack: a concrete monolith (front lit to the left, its side and top faces), bays of shelving in rows, spines in every bay,
  // reading lamps lit in a few, cantilevered reading rooms out of its left, the moon's gold on its top edge, its foot broken off
  function brut(P, w, h, C, R, o) { o = o || {}; const sd = Math.min(1.8, w * 0.32), cw = Math.max(o.cant ? 2.4 : 0.3, o.cap ? 1.4 : 0);
    return sub(w + sd + cw + (o.cap ? 1.4 : 0) + 0.6, h + sd * 0.5 + 3, P, q => { const x0 = cw + 0.2, y0 = 0.4 + sd * 0.5, x1 = x0 + w, y1 = y0 + h;
      q.fillStyle = vgrad(q, y0, y1, [[0, C.mid], [1, C.dk]]); q.beginPath(); q.moveTo(x1, y0); q.lineTo(x1 + sd, y0 - sd * 0.5); q.lineTo(x1 + sd, y1 - sd * 0.5); q.lineTo(x1, y1); q.closePath(); q.fill();
      q.fillStyle = C.hi; q.beginPath(); q.moveTo(x0, y0); q.lineTo(x0 + sd, y0 - sd * 0.5); q.lineTo(x1 + sd, y0 - sd * 0.5); q.lineTo(x1, y0); q.closePath(); q.fill();
      const fg = q.createLinearGradient(x0, y0, x1, y1); fg.addColorStop(0, C.lit); fg.addColorStop(1, C.mid); q.fillStyle = fg; q.fillRect(x0, y0, w, h);
      q.save(); q.globalAlpha = 0.2; const pg2 = q.createLinearGradient(x0, y0, x1, y1); pg2.addColorStop(0, C.rose); pg2.addColorStop(1, C.teal); q.fillStyle = pg2; q.fillRect(x0, y0, w, h); q.restore();   // (pastel light washing the concrete)
      q.fillStyle = C.dk; q.globalAlpha = 0.16; for (let x = x0 + 0.4; x < x1 - 0.1; x += 0.45 + R() * 0.35) q.fillRect(x, y0, 0.03, h); q.globalAlpha = 0.12; for (let k = 0; k < 5; k++) q.fillRect(x0 + R() * w, y0 + R() * h * 0.4, 0.1 + R() * 0.25, h * (0.2 + R() * 0.5)); q.globalAlpha = 1;
      const rh = o.rh || 0.8, bw = o.bw || 1.7, mx = Math.min(0.4, w * 0.08);
      for (let y = y0 + 0.5; y + rh < y1 - 0.2; y += rh) { if (R() < 0.1) continue; const nb = Math.max(1, Math.round((w - mx * 2) / bw)), bwr = (w - mx * 2) / nb;
        for (let b = 0; b < nb; b++) { const bx = x0 + mx + b * bwr + 0.07, by = y + 0.1, ww = bwr - 0.14, hb = rh - 0.28; q.fillStyle = C.void; q.fillRect(bx, by, ww, hb);
          if (!o.plain) { let sx = bx + 0.04; while (sx < bx + ww - 0.07) { const sw = 0.06 + R() * 0.08, sh = hb * (0.68 + R() * 0.3); q.fillStyle = C.spines[Math.floor(R() * C.spines.length)]; q.fillRect(sx, by + hb - sh, sw * 0.85, sh); sx += sw; } }
          q.fillStyle = 'rgba(0,0,0,.5)'; q.fillRect(bx, by, ww, hb * 0.28);
          if (R() < (o.lamps != null ? o.lamps : 0.07)) { const lx = bx + ww / 2, ly = by + hb * 0.4, g = q.createRadialGradient(lx, ly, 0, lx, ly, ww * 0.95); g.addColorStop(0, rgba(C.lamp, 0.95)); g.addColorStop(0.3, rgba(C.lamp, 0.5)); g.addColorStop(1, rgba(C.lamp, 0)); q.fillStyle = g; q.fillRect(lx - ww, ly - ww, ww * 2, ww * 2); q.fillStyle = C.lampHi; q.fillRect(lx - 0.06, ly - 0.05, 0.12, 0.08); } }
        q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(x0, y + rh - 0.08, w, 0.08); q.fillStyle = C.hi; q.globalAlpha = 0.7; q.fillRect(x0, y + rh - 0.2, w, 0.12); q.globalAlpha = 1;
        { const nb = Math.max(1, Math.round((w - mx * 2) / bw)), bwr = (w - mx * 2) / nb; for (let b = 1; b < nb; b++) { const fx = x0 + mx + b * bwr; q.fillStyle = C.lit; q.fillRect(fx - 0.09, y, 0.12, rh); q.fillStyle = 'rgba(0,0,0,.3)'; q.fillRect(fx + 0.03, y, 0.06, rh); } } }
      if (o.cap) { const ch = 0.9 + R() * 0.6, ov = 0.5 + R() * 0.7; q.fillStyle = C.hi; q.beginPath(); q.moveTo(x0 - ov, y0); q.lineTo(x0 - ov + sd, y0 - sd * 0.5); q.lineTo(x1 + ov + sd, y0 - sd * 0.5); q.lineTo(x1 + ov, y0); q.closePath(); q.fill(); q.fillStyle = vgrad(q, y0, y0 + ch, [[0, C.lit], [1, C.mid]]); q.fillRect(x0 - ov, y0, w + ov * 2, ch); q.fillStyle = 'rgba(0,0,0,.4)'; q.fillRect(x0 - ov, y0 + ch, w + ov * 2, 0.14); q.fillStyle = C.void; for (let x = x0 - ov + 0.3; x < x1 + ov - 0.5; x += 0.7) q.fillRect(x, y0 + ch * 0.3, 0.4, ch * 0.4); }
      q.strokeStyle = C.rim; q.globalAlpha = 0.6; q.lineWidth = 0.08; q.beginPath(); q.moveTo(x0, y0); q.lineTo(x0 + sd, y0 - sd * 0.5); q.lineTo(x1 + sd, y0 - sd * 0.5); q.stroke(); q.globalAlpha = 0.35; q.beginPath(); q.moveTo(x0, y0); q.lineTo(x0, y1); q.stroke(); q.globalAlpha = 1;
      for (let k = 0; k < (o.cant || 0); k++) { const ch = 1 + R() * 1.4, cy = y0 + h * (0.12 + R() * 0.55), ccw = cw * (0.6 + R() * 0.4), cx = x0 - ccw;
        q.fillStyle = C.hi; q.beginPath(); q.moveTo(cx, cy); q.lineTo(cx + sd * 0.5, cy - sd * 0.25); q.lineTo(x0, cy - sd * 0.25); q.lineTo(x0, cy); q.closePath(); q.fill();
        q.fillStyle = vgrad(q, cy, cy + ch, [[0, C.lit], [1, C.mid]]); q.fillRect(cx, cy, ccw, ch); q.fillStyle = C.void; q.fillRect(cx + 0.15, cy + 0.25, ccw - 0.3, ch * 0.45);
        if (R() < 0.7) { q.fillStyle = rgba(C.lamp, 0.6); q.fillRect(cx + 0.2, cy + 0.3, ccw - 0.4, ch * 0.33); }
        q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(cx, cy + ch - 0.12, ccw, 0.12); }
      q.save(); q.globalCompositeOperation = 'destination-out'; q.beginPath(); q.moveTo(-1, y1 + 4); q.lineTo(-1, y1 - 0.4); let xx = -1; while (xx < x1 + sd + 1) { xx += 0.3 + R() * 0.7; q.lineTo(xx, y1 - 0.2 - R() * Math.min(2.4, h * 0.12)); } q.lineTo(x1 + sd + 1, y1 + 4); q.closePath(); q.fill(); q.restore();
      for (let k = 0; k < 4; k++) { q.save(); q.translate(x0 + R() * w, y1 + 0.3 + R() * 2.2); q.rotate(R() * TAU); const s = 0.2 + R() * 0.35; q.fillStyle = R() < 0.5 ? C.mid : C.spines[Math.floor(R() * C.spines.length)]; q.fillRect(-s, -s * 0.6, s * 2, s * 1.2); q.restore(); } }); }
  // a stairway of stone: a flight of n steps climbing to the right on its own soffit, its far side and its treads lit
  function stair(P, n, C, R, o) { o = o || {}; const run = 0.9, rise = 0.62, th = 1.0, sd = 1.1, w = n * run, h = n * rise, land = o.land ? 2.4 : 0;
    return sub(w + land + sd + 1.4, h + th + sd * 0.5 + (o.lamp ? 3 : 1.2), P, q => { const ox = 0.4, oy = h + sd * 0.5 + (o.lamp ? 2.4 : 0.6), pts = [[ox, oy]];
      for (let k = 0; k < n; k++) { pts.push([ox + k * run, oy - (k + 1) * rise]); pts.push([ox + (k + 1) * run, oy - (k + 1) * rise]); }
      const tx = ox + w + land, ty = oy - h; if (land) pts.push([tx, ty]); pts.push([tx, ty + th]); if (land) pts.push([ox + w, ty + th]); pts.push([ox, oy + th]);
      const poly = (dx, dy) => { q.beginPath(); pts.forEach(([x, y], i) => i ? q.lineTo(x + dx, y + dy) : q.moveTo(x + dx, y + dy)); q.closePath(); };
      q.fillStyle = C.dk; poly(sd, -sd * 0.5); q.fill();
      for (let k = 0; k < n; k++) { const x = ox + k * run, y = oy - (k + 1) * rise, x2 = k === n - 1 ? x + run + land : x + run; q.fillStyle = C.hi; q.beginPath(); q.moveTo(x, y); q.lineTo(x + sd, y - sd * 0.5); q.lineTo(x2 + sd, y - sd * 0.5); q.lineTo(x2, y); q.closePath(); q.fill(); }
      q.fillStyle = C.mid; q.beginPath(); q.moveTo(tx, ty); q.lineTo(tx + sd, ty - sd * 0.5); q.lineTo(tx + sd, ty + th - sd * 0.5); q.lineTo(tx, ty + th); q.closePath(); q.fill();
      const fg = q.createLinearGradient(ox, oy - h, ox + w, oy + th); fg.addColorStop(0, C.lit); fg.addColorStop(1, C.mid); q.fillStyle = fg; poly(0, 0); q.fill();
      q.save(); poly(0, 0); q.clip(); q.globalAlpha = 0.18; q.fillStyle = vgrad(q, oy - h, oy + th, [[0, C.rose], [1, C.teal]]); q.fillRect(0, 0, w + land + 3, h + th + 4); q.globalAlpha = 0.3; q.fillStyle = C.dk; for (let k = 0; k < n; k++) q.fillRect(ox + k * run, oy - (k + 1) * rise, run, 0.12); q.restore();
      q.strokeStyle = C.rim; q.globalAlpha = 0.45; q.lineWidth = 0.06; q.beginPath(); for (let k = 0; k < n; k++) { const x = ox + k * run, y = oy - (k + 1) * rise; q.moveTo(x, y); q.lineTo(x + run, y); } q.stroke(); q.globalAlpha = 1;
      if (o.lamp) lamp(q, tx - land * 0.45, ty, 1.0, C); }); }
  // a reading lamp: its stand, a green glass shade, the warm light pooled under it
  function lamp(q, x, y, s, C) { const g = q.createRadialGradient(x, y - s * 0.9, 0, x, y - s * 0.9, s * 2.6); g.addColorStop(0, rgba(C.lamp, 0.55)); g.addColorStop(0.4, rgba(C.lamp, 0.18)); g.addColorStop(1, rgba(C.lamp, 0)); q.fillStyle = g; q.fillRect(x - s * 2.6, y - s * 3.5, s * 5.2, s * 5.2);
    q.fillStyle = rgba(C.lamp, 0.22); q.beginPath(); q.moveTo(x - s * 0.5, y - s * 1.05); q.lineTo(x + s * 0.5, y - s * 1.05); q.lineTo(x + s * 1.2, y); q.lineTo(x - s * 1.2, y); q.closePath(); q.fill();
    q.fillStyle = '#2A2230'; q.fillRect(x - s * 0.3, y - s * 0.12, s * 0.6, s * 0.12); q.fillRect(x - s * 0.04, y - s * 1.0, s * 0.08, s * 0.9);
    q.fillStyle = vgrad(q, y - s * 1.35, y - s * 1.0, [[0, '#9AD8B4'], [1, C.shade]]); q.beginPath(); q.moveTo(x - s * 0.55, y - s * 1.0); q.quadraticCurveTo(x, y - s * 1.55, x + s * 0.55, y - s * 1.0); q.closePath(); q.fill();
    q.strokeStyle = C.rim; q.lineWidth = s * 0.05; q.stroke(); q.fillStyle = C.lampHi; q.fillRect(x - s * 0.35, y - s * 1.02, s * 0.7, s * 0.05); }
  // a great arch: a block of concrete with a round-headed opening through it, its inner wall seen to one side
  function portal(P, w, h, C, R) { const sd = 1.3; return sub(w + sd + 1.2, h + sd * 0.5 + 2.6, P, q => { const x0 = 0.4, y0 = 0.4 + sd * 0.5, x1 = x0 + w, y1 = y0 + h, ow = w * 0.48, ox = x0 + (w - ow) / 2, oy = y0 + h * 0.3;
      q.fillStyle = vgrad(q, y0, y1, [[0, C.mid], [1, C.dk]]); q.beginPath(); q.moveTo(x1, y0); q.lineTo(x1 + sd, y0 - sd * 0.5); q.lineTo(x1 + sd, y1 - sd * 0.5); q.lineTo(x1, y1); q.closePath(); q.fill();
      q.fillStyle = C.hi; q.beginPath(); q.moveTo(x0, y0); q.lineTo(x0 + sd, y0 - sd * 0.5); q.lineTo(x1 + sd, y0 - sd * 0.5); q.lineTo(x1, y0); q.closePath(); q.fill();
      const fg = q.createLinearGradient(x0, y0, x1, y1); fg.addColorStop(0, C.lit); fg.addColorStop(1, C.mid); q.fillStyle = fg; q.fillRect(x0, y0, w, h);
      q.save(); q.globalAlpha = 0.2; q.fillStyle = vgrad(q, y0, y1, [[0, C.teal], [1, C.rose]]); q.fillRect(x0, y0, w, h); q.globalAlpha = 0.14; q.fillStyle = C.dk; for (let y = y0 + 0.8; y < y1; y += 0.8) q.fillRect(x0, y, w, 0.04); q.restore();
      const hole = (dx, dy) => { q.beginPath(); q.moveTo(ox + dx, y1 + dy + 0.01); q.lineTo(ox + dx, oy + ow / 2 + dy); q.arc(ox + ow / 2 + dx, oy + ow / 2 + dy, ow / 2, Math.PI, 0); q.lineTo(ox + ow + dx, y1 + dy + 0.01); q.closePath(); };
      q.save(); hole(0, 0); q.clip(); q.fillStyle = vgrad(q, oy, y1, [[0, C.dk], [1, C.void]]); q.fillRect(x0, y0, w + sd, h); q.globalCompositeOperation = 'destination-out'; hole(sd * 0.9, -sd * 0.45); q.fill(); q.restore();
      q.strokeStyle = C.rim; q.globalAlpha = 0.55; q.lineWidth = 0.08; q.beginPath(); q.arc(ox + ow / 2, oy + ow / 2, ow / 2, Math.PI, 0); q.stroke(); q.beginPath(); q.moveTo(x0, y0); q.lineTo(x0 + sd, y0 - sd * 0.5); q.lineTo(x1 + sd, y0 - sd * 0.5); q.stroke(); q.globalAlpha = 1;
      q.save(); q.globalCompositeOperation = 'destination-out'; q.beginPath(); q.moveTo(-1, y1 + 3); q.lineTo(-1, y1 - 0.3); let xx = -1; while (xx < x1 + sd + 1) { xx += 0.4 + R() * 0.8; q.lineTo(xx, y1 - 0.1 - R() * 1.2); } q.lineTo(x1 + sd + 1, y1 + 3); q.closePath(); q.fill(); q.restore(); }); }
  // loose pages adrift along a curve
  function pages(P, w, C, R) { return sub(w + 1, w * 0.6 + 1, P, q => { const n = 5 + Math.floor(R() * 4), a0 = R() * TAU;
      for (let k = 0; k < n; k++) { const u = k / (n - 1), x = 0.5 + u * w, y = 0.5 + w * 0.3 + Math.sin(u * 3 + a0) * w * 0.2, s = 0.45 + R() * 0.35; q.save(); q.translate(x, y); q.rotate(R() * TAU); q.scale(1, 0.4 + R() * 0.6);
        q.fillStyle = vgrad(q, -s, s, [[0, C.pg], [1, '#C8B490']]); q.fillRect(-s * 0.75, -s, s * 1.5, s * 2); q.strokeStyle = 'rgba(60,40,70,.3)'; q.lineWidth = 0.03; for (let j = 0; j < 5; j++) { q.beginPath(); q.moveTo(-s * 0.55, -s * 0.7 + j * s * 0.32); q.lineTo(s * (0.2 + R() * 0.35), -s * 0.7 + j * s * 0.32); q.stroke(); } q.restore(); } }); }

  /* ---- the Bindery's pieces: silver, mirrors and glass ---- */
  // a mirror shard: an irregular blade of silvered glass, its thickness, pastel light across it, the horizon reflected, a streak
  function shard(P, w, h, C, R) { return sub(w + 1, h + 1, P, q => { const cx = (w + 1) / 2, cy = (h + 1) / 2, n = 4 + Math.floor(R() * 3), a0 = R() * TAU, pts = [];
      for (let k = 0; k < n; k++) { const a = a0 + (k + R() * 0.6) / n * TAU; pts.push([cx + Math.cos(a) * w * 0.5 * (0.65 + R() * 0.35), cy + Math.sin(a) * h * 0.5 * (0.65 + R() * 0.35)]); }
      const path = (dx, dy) => { q.beginPath(); pts.forEach(([x, y], i) => i ? q.lineTo(x + dx, y + dy) : q.moveTo(x + dx, y + dy)); q.closePath(); };
      q.fillStyle = C.edge; path(0.16, 0.12); q.fill();
      const ga = R() * TAU, gx = Math.cos(ga) * w / 2, gy = Math.sin(ga) * h / 2, g = q.createLinearGradient(cx - gx, cy - gy, cx + gx, cy + gy), ps = C.pastel;
      g.addColorStop(0, ps[Math.floor(R() * ps.length)]); g.addColorStop(0.35, C.lit); g.addColorStop(0.62, ps[Math.floor(R() * ps.length)]); g.addColorStop(1, C.mid); q.fillStyle = g; path(0, 0); q.fill();
      q.save(); path(0, 0); q.clip(); const hy = cy + (R() - 0.5) * h * 0.4;
      q.fillStyle = vgrad(q, hy - h * 0.18, hy + h * 0.25, [[0, 'rgba(255,255,255,0)'], [0.45, 'rgba(255,255,255,.6)'], [0.55, rgba(C.dk, 0.35)], [1, rgba(C.dk, 0)]]); q.fillRect(0, 0, w + 1, h + 1);
      q.translate(cx, cy); q.rotate(0.5 + R() * 0.6); for (const [o, ww, a] of [[-w * 0.15, w * 0.14, 0.75], [w * 0.12, w * 0.05, 0.55]]) { const sg = q.createLinearGradient(o - ww, 0, o + ww, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, `rgba(255,255,255,${a})`); sg.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = sg; q.fillRect(o - ww, -h, ww * 2, h * 2); }
      q.restore(); q.strokeStyle = 'rgba(255,255,255,.95)'; q.lineWidth = 0.07; path(0, 0); q.stroke(); q.strokeStyle = rgba(C.edge, 0.6); q.lineWidth = 0.04; path(0.05, 0.05); q.stroke(); }); }
  // a crystalline frame: a hexagon or a lozenge of bevelled silver, faint glass in it, its facets, a glint on a corner
  function frame(P, r, C, R) { const n = R() < 0.5 ? 6 : 4, el = n === 4 ? 1.4 : 1.1, rot = R() * 0.6 - 0.3; return sub(r * 2 + 1.6, r * 2 * el + 1.6, P, q => { const cx = r + 0.8, cy = r * el + 0.8, pts = [];
      for (let k = 0; k < n; k++) { const a = rot + k / n * TAU - Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * el]); }
      const path = s => { q.beginPath(); pts.forEach(([x, y], i) => { const X = cx + (x - cx) * s, Y = cy + (y - cy) * s; i ? q.lineTo(X, Y) : q.moveTo(X, Y); }); q.closePath(); };
      const g = q.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, rgba(C.pastel[0], 0.4)); g.addColorStop(0.5, rgba(C.pastel[2], 0.16)); g.addColorStop(1, rgba(C.pastel[3], 0.4)); q.fillStyle = g; path(0.92); q.fill();
      q.strokeStyle = 'rgba(255,255,255,.22)'; q.lineWidth = 0.05; q.beginPath(); for (const [x, y] of pts) { q.moveTo(cx, cy); q.lineTo(x, y); } q.stroke();
      q.lineWidth = r * 0.17; q.strokeStyle = C.dk; path(0.96); q.stroke(); q.lineWidth = r * 0.1; q.strokeStyle = C.mid; path(0.96); q.stroke(); q.lineWidth = r * 0.035; q.strokeStyle = C.hi; path(1.0); q.stroke();
      const [gx, gy] = pts[0], gg = q.createRadialGradient(gx, gy, 0, gx, gy, r * 0.5); gg.addColorStop(0, 'rgba(255,255,255,.95)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gg; q.fillRect(gx - r * 0.5, gy - r * 0.5, r, r);
      q.strokeStyle = 'rgba(255,255,255,.9)'; q.lineWidth = 0.05; q.beginPath(); q.moveTo(gx - r * 0.35, gy); q.lineTo(gx + r * 0.35, gy); q.moveTo(gx, gy - r * 0.35); q.lineTo(gx, gy + r * 0.35); q.stroke(); }); }
  // a silver ring tilted toward us: its far half in shadow, its near half lit, a line of light along it
  function ring(P, rx, ry, th, C, R) { const rot = (R() - 0.5) * 0.6, M = Math.max(rx, ry) + th + 0.5; return sub(M * 2, M * 2, P, q => { const cx = M, cy = M;
      q.lineWidth = th; q.strokeStyle = C.dk; q.beginPath(); q.ellipse(cx, cy, rx, ry, rot, Math.PI, TAU); q.stroke();
      const g = q.createLinearGradient(cx - rx, cy, cx + rx, cy); g.addColorStop(0, C.mid); g.addColorStop(0.3, C.hi); g.addColorStop(0.6, C.lit); g.addColorStop(1, C.dk); q.strokeStyle = g; q.beginPath(); q.ellipse(cx, cy, rx, ry, rot, 0, Math.PI); q.stroke();
      q.lineWidth = th * 0.22; q.strokeStyle = 'rgba(255,255,255,.85)'; q.beginPath(); q.ellipse(cx, cy - th * 0.25, rx, ry, rot, 0.25, Math.PI - 0.25); q.stroke();
      q.lineWidth = th * 0.18; q.strokeStyle = rgba(C.pastel[0], 0.6); q.beginPath(); q.ellipse(cx, cy + th * 0.25, rx, ry, rot, 0.6, 1.6); q.stroke(); }); }
  // a quill, the feather above and the silver nib below, hung on a thread from out of sight (hang: the thread's length)
  function quill(P, len, wv, C, R, hang) { hang = hang || 0; return sub(wv * 2.4 + 1, len + hang + 1, P, q => { const cx = wv * 1.3 + 0.5, y0 = hang + 0.4, yn = y0 + len, vb = yn - len * 0.22;
      if (hang) { q.strokeStyle = rgba(C.lit, 0.55); q.lineWidth = 0.08; q.beginPath(); q.moveTo(cx, 0); q.lineTo(cx, y0 + 0.4); q.stroke(); }
      const vane = () => { q.beginPath(); q.moveTo(cx + wv * 0.1, y0); q.bezierCurveTo(cx - wv * 0.9, y0 + len * 0.02, cx - wv * 1.1, y0 + len * 0.32, cx - wv * 0.85, vb - len * 0.14); q.quadraticCurveTo(cx - wv * 0.5, vb - len * 0.02, cx - 0.05, vb); q.lineTo(cx + 0.05, vb); q.quadraticCurveTo(cx + wv * 0.32, vb - len * 0.04, cx + wv * 0.48, vb - len * 0.2); q.bezierCurveTo(cx + wv * 0.62, y0 + len * 0.3, cx + wv * 0.55, y0 + len * 0.04, cx + wv * 0.1, y0); q.closePath(); };
      const g = q.createLinearGradient(cx - wv, 0, cx + wv, 0); g.addColorStop(0, C.mid); g.addColorStop(0.42, C.lit); g.addColorStop(0.55, C.hi); g.addColorStop(1, C.mid); q.fillStyle = g; vane(); q.fill();
      q.save(); vane(); q.clip(); q.strokeStyle = rgba(C.dk, 0.3); q.lineWidth = 0.05; for (let y = y0 + 0.3; y < vb; y += 0.26 + R() * 0.12) { q.beginPath(); q.moveTo(cx, y); q.quadraticCurveTo(cx - wv * 0.5, y + 0.45, cx - wv * 1.2, y + 1.5); q.moveTo(cx, y); q.quadraticCurveTo(cx + wv * 0.4, y + 0.4, cx + wv, y + 1.3); q.stroke(); }
        q.globalAlpha = 0.32; q.fillStyle = vgrad(q, y0, vb, [[0, C.rose], [0.5, C.teal], [1, C.pastel[3]]]); q.fillRect(cx - wv * 1.3, y0, wv * 2.6, vb - y0);
        q.globalCompositeOperation = 'destination-out'; q.globalAlpha = 1; for (let k = 0; k < 3; k++) { const y = y0 + len * (0.2 + R() * 0.45), sg = R() < 0.5 ? -1 : 1; q.beginPath(); q.moveTo(cx + sg * wv * 0.15, y); q.lineTo(cx + sg * wv * 1.3, y + 0.9); q.lineTo(cx + sg * wv * 1.3, y + 1.05); q.closePath(); q.lineWidth = 0.09; q.stroke(); } q.restore();
      q.strokeStyle = rgba(C.hi, 0.5); q.lineWidth = 0.05; for (let k = 0; k < 14; k++) { const y = vb - len * 0.03 + R() * len * 0.08, sg = R() < 0.5 ? -1 : 1, l = wv * (0.3 + R() * 0.5); q.beginPath(); q.moveTo(cx, y); q.quadraticCurveTo(cx + sg * l * 0.6, y - 0.2, cx + sg * l, y + 0.3 + R() * 0.4); q.stroke(); }
      q.strokeStyle = C.hi; q.lineWidth = Math.max(0.1, wv * 0.09); q.beginPath(); q.moveTo(cx, y0 + 0.3); q.lineTo(cx, yn - len * 0.1); q.stroke();
      q.fillStyle = vgrad(q, yn - len * 0.13, yn, [[0, C.nib], [1, '#141824']]); q.beginPath(); q.moveTo(cx - wv * 0.16, yn - len * 0.13); q.lineTo(cx + wv * 0.16, yn - len * 0.13); q.lineTo(cx, yn); q.closePath(); q.fill();
      q.strokeStyle = 'rgba(255,255,255,.75)'; q.lineWidth = 0.05; q.beginPath(); q.moveTo(cx - wv * 0.07, yn - len * 0.12); q.lineTo(cx, yn - 0.12); q.stroke(); }); }
  // a colossal book lying open in the sky, its pages fanned up from the spine
  function bookO(P, w, C, R) { const h = w * 0.5; return sub(w + 1, h + 1.6, P, q => { const cx = (w + 1) / 2, sy = h + 0.4;
      for (const sg of [-1, 1]) { q.fillStyle = C.dk; q.beginPath(); q.moveTo(cx, sy + 0.4); q.quadraticCurveTo(cx + sg * w * 0.26, sy - h * 0.2 + 0.4, cx + sg * w * 0.5, sy - h * 0.12 + 0.3); q.lineTo(cx + sg * w * 0.5, sy - h * 0.12 + 0.62); q.quadraticCurveTo(cx + sg * w * 0.26, sy - h * 0.14 + 0.7, cx, sy + 0.75); q.closePath(); q.fill();
        for (let k = 0; k < 7; k++) { const lift = k / 6, ox = sg * w * (0.47 - lift * 0.06), oy = sy - h * (0.15 + lift * 0.45 + (k === 6 ? 0.25 : 0));
          q.fillStyle = vgrad(q, oy, sy, [[0, C.pg], [1, k === 6 ? C.lit : C.mid]]); q.beginPath(); q.moveTo(cx, sy); q.quadraticCurveTo(cx + ox * 0.45, oy - h * 0.1, cx + ox, oy); q.lineTo(cx + ox, oy + 0.28); q.quadraticCurveTo(cx + ox * 0.45, oy + 0.28 - h * 0.05, cx, sy + 0.22); q.closePath(); q.fill(); q.strokeStyle = rgba(C.dk, 0.35); q.lineWidth = 0.04; q.stroke(); }
        q.strokeStyle = rgba(C.dk, 0.25); q.lineWidth = 0.05; for (let j = 0; j < 6; j++) { const yy = sy - h * 0.55 + j * h * 0.06; q.beginPath(); q.moveTo(cx + sg * w * 0.06, yy + h * 0.08); q.quadraticCurveTo(cx + sg * w * 0.2, yy - h * 0.05, cx + sg * w * 0.36, yy + h * 0.02); q.stroke(); } }
      q.strokeStyle = C.hi; q.lineWidth = 0.08; q.beginPath(); q.moveTo(cx, sy - 0.1); q.lineTo(cx, sy + 0.7); q.stroke(); }); }

  /* ---- the Ascent's pieces: pink cloud and gold ---- */
  // billows: shade among them first, then each lit from above to the left, its sunlit rim
  function billows(q, ps, C, w, h) { for (const [x, y, r] of ps) { const g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, C.cl); g.addColorStop(0.7, C.cl); g.addColorStop(1, rgba(C.cl, 0)); q.fillStyle = g; q.fillRect(x - r, y - r, r * 2, r * 2); }
    let y0 = 1e9, y1 = -1e9; for (const [, y, r] of ps) { y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); }
    overAll(q, w, h, vgrad(q, y0, y1, [[0, rgba(C.clHi, 0.85)], [0.35, rgba(C.cl, 0)], [0.7, rgba(C.clSh, 0.45)], [1, rgba(C.clDk, 0.7)]]), 1);
    q.save(); q.globalCompositeOperation = 'source-atop';
    for (const [x, y, r] of ps) { const g = q.createRadialGradient(x + r * 0.35, y + r * 0.5, 0, x + r * 0.35, y + r * 0.5, r * 0.75); g.addColorStop(0, rgba(C.clSh, 0.3)); g.addColorStop(1, rgba(C.clSh, 0)); q.fillStyle = g; q.fillRect(x - r, y - r, r * 2.2, r * 2.2); }
    for (const [x, y, r] of ps) { const g = q.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x - r * 0.3, y - r * 0.4, r * 0.7); g.addColorStop(0, rgba(C.clHi, 0.55)); g.addColorStop(1, rgba(C.clHi, 0)); q.fillStyle = g; q.fillRect(x - r, y - r * 1.1, r * 1.6, r * 1.6); }
    q.restore(); }
  // a towering cloud (o.tower) or a bank of cumulus: billows climbing, narrowing, their tops gilded, lilac in the shadow at the base
  function cumulus(P, w, h, C, R, o) { o = o || {}; return sub(w + 2, h + 2, P, q => { const cx = (w + 2) / 2, by = h + 1.2, ps = [], r0 = Math.min(o.tower ? w * 0.16 : w * 0.12, h * 0.4), nr = Math.max(1, Math.round((h - r0) / (r0 * 0.85)));
      // rows of billows from the base up, each overlapping the next, narrowing as they climb (a tower's quickly), the top row domed
      for (let i = 0; i <= nr; i++) { const u = i / Math.max(1, nr), wi = w * (1 - Math.pow(u, 1.25) * (o.tower ? 0.68 : 0.5)) * (0.9 + R() * 0.15), y = by - r0 * 0.7 - u * Math.max(0, h - r0 * 1.7), rr = r0 * (1 + u * (o.tower ? 0.25 : 0.1)), m = Math.max(1, Math.ceil(wi / (rr * 0.85))), off = (R() - 0.5) * w * 0.08 * u;
        for (let k = 0; k < m; k++) { const x = cx + off - wi / 2 + rr * 0.55 + (m > 1 ? k / (m - 1) : 0.5) * Math.max(0, wi - rr * 1.1); ps.push([x + (R() - 0.5) * rr * 0.4, y + (R() - 0.5) * rr * 0.35 - (i === nr ? R() * rr * 0.3 : 0), rr * (0.8 + R() * 0.4)]); } }
      ps.sort((a, b) => a[1] - b[1]); billows(q, ps, C, w + 2, h + 2);
      overAll(q, w + 2, h + 2, vgrad(q, 0, h * 0.35, [[0, rgba(C.goldHi, 0.3)], [1, rgba(C.goldHi, 0)]]), 1);
      overAll(q, w + 2, h + 2, vgrad(q, by - h * 0.5, by, [[0, rgba(C.clDk, 0)], [1, rgba(C.clDk, 0.45)]]), 1);
      overAll(q, w + 2, h + 2, vgrad(q, by - 0.4, by + 0.8, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]), 1, 'destination-out'); }); }
  // a colonnade of gold and rose marble: its steps, columns lit down one side, its entablature and pediment (base at by)
  function colonnade(q, x, by, w, h, C, n) { q.fillStyle = C.marble; q.fillRect(x - w * 0.06, by - h * 0.1, w * 1.12, h * 0.1); q.fillStyle = C.goldHi; q.fillRect(x - w * 0.03, by - h * 0.17, w * 1.06, h * 0.07);
    const cw = w / n * 0.42; for (let k = 0; k < n; k++) { const cx = x + (k + 0.5) / n * w, g = q.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0); g.addColorStop(0, C.goldHi); g.addColorStop(0.6, C.marble); g.addColorStop(1, C.gold); q.fillStyle = g; q.fillRect(cx - cw / 2, by - h * 0.82, cw, h * 0.65); }
    q.fillStyle = C.gold; q.fillRect(x - w * 0.04, by - h * 0.94, w * 1.08, h * 0.12); q.fillStyle = C.goldHi; q.beginPath(); q.moveTo(x - w * 0.06, by - h * 0.94); q.lineTo(x + w / 2, by - h * 1.25); q.lineTo(x + w * 1.06, by - h * 0.94); q.closePath(); q.fill(); q.strokeStyle = C.gold; q.lineWidth = h * 0.03; q.stroke(); }
  // a gate of heaven: two pylons, the arch between, its bars, a halo over it, light behind (base at by)
  function hgate(q, x, by, w, h, C) { const g = q.createRadialGradient(x, by - h * 0.55, 0, x, by - h * 0.55, h * 0.9); g.addColorStop(0, rgba(C.glow, 0.85)); g.addColorStop(0.5, rgba(C.goldHi, 0.35)); g.addColorStop(1, rgba(C.goldHi, 0)); q.fillStyle = g; q.fillRect(x - h, by - h * 1.5, h * 2, h * 2);
    for (const sg of [-1, 1]) { const px = x + sg * w * 0.5, pg = q.createLinearGradient(px - w * 0.08, 0, px + w * 0.08, 0); pg.addColorStop(0, C.goldHi); pg.addColorStop(1, C.gold); q.fillStyle = pg; q.fillRect(px - w * 0.08, by - h * 0.7, w * 0.16, h * 0.7); q.fillStyle = C.goldHi; q.fillRect(px - w * 0.11, by - h * 0.74, w * 0.22, h * 0.05); }
    q.strokeStyle = C.gold; q.lineWidth = w * 0.07; q.beginPath(); q.arc(x, by - h * 0.7, w * 0.5, Math.PI, 0); q.stroke(); q.lineWidth = w * 0.02; q.strokeStyle = C.goldHi;
    for (let k = -3; k <= 3; k++) { const bx = x + k * w * 0.12, top = by - h * 0.7 - Math.sqrt(Math.max(0, 0.25 * w * w - (k * w * 0.12) ** 2)); q.beginPath(); q.moveTo(bx, by); q.lineTo(bx, top + w * 0.05); q.stroke(); }
    q.lineWidth = w * 0.035; q.globalAlpha = 0.85; q.beginPath(); q.ellipse(x, by - h * 1.05, w * 0.22, w * 0.07, 0, 0, TAU); q.stroke(); q.globalAlpha = 1; }
  // a cloud island: a temple or a gate standing on billows, lilac wisps trailing under it
  function cisland(P, w, C, R, kind) { const h = w * 0.85; return sub(w + 2, h + 2, P, q => { const cx = (w + 2) / 2, top = h * 0.5;
      if (kind === 'gate') hgate(q, cx, top + 0.6, w * 0.32, w * 0.5, C); else if (kind === 'temple') colonnade(q, cx - w * 0.22, top + 0.5, w * 0.44, w * 0.3, C, 5);
      const ps = []; for (let k = 0; k < 16; k++) { const u = R() * 2 - 1, r = w * (0.09 + R() * 0.08) * (1 - Math.abs(u) * 0.4); ps.push([cx + u * w * 0.42, top + 0.4 + R() * h * 0.12 + Math.abs(u) * h * 0.08, r]); }
      for (let k = 0; k < 6; k++) { const u = R() * 2 - 1, r = w * (0.06 + R() * 0.05); ps.push([cx + u * w * 0.25, top + h * 0.22 + R() * h * 0.12, r]); }
      ps.sort((a, b) => a[1] - b[1]); billows(q, ps, C, w + 2, h + 2);
      overAll(q, w + 2, h + 2, vgrad(q, top, h + 1, [[0, rgba(C.clDk, 0)], [1, rgba(C.clDk, 0.55)]]), 1);
      overAll(q, w + 2, h + 2, vgrad(q, top + h * 0.15, h + 1, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]), 1, 'destination-out'); }); }

  /* ---- the far horizon (d0): one wrapping tile, its horizon across the middle ---- */
  function washOf(land, P, S, C, R) { const cv = mkc(S * P, S * P), g = cv.getContext('2d'); g.scale(P, P); const hy = S * 0.55;
    const band = (y0, y1, stops) => { g.fillStyle = vgrad(g, y0, y1, stops); g.fillRect(0, y0, S, y1 - y0); };
    const lobes = (n, cols, a, ry) => { for (let k = 0; k < n; k++) { const x = R() * S, y = hy + (R() - 0.6) * 6, r = 12 + R() * 14, col = cols[k % cols.length]; for (const dx of [-S, 0, S]) { const X = x + dx; if (X + r < 0 || X - r > S) continue; g.save(); g.translate(X, y); g.scale(1, ry); const gg = g.createRadialGradient(0, 0, 0, 0, 0, r); gg.addColorStop(0, rgba(col, a)); gg.addColorStop(1, rgba(col, 0)); g.fillStyle = gg; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); } } };
    if (land === 'catalogue') {
      band(hy - 30, hy + 22, [[0, rgba(C.band, 0)], [0.45, rgba(C.band, 0.55)], [0.58, rgba(C.glow, 0.42)], [0.7, rgba(C.band, 0.45)], [1, rgba(C.band, 0)]]); lobes(8, [C.rose, C.teal, C.glow], 0.22, 0.35);
      // the farthest stacks, rank on rank along the horizon, nearly lost in the haze; then a nearer rank, then a few adrift above
      for (let x = 0; x < S; x += 1.4 + R() * 2.6) { const w = 1.2 + R() * 1.8, h = 3 + R() * 9; putW(g, thin(aerial(brut(P, w, h, C, R, { rh: 0.6, bw: 1.0, lamps: 0.12, cap: R() < 0.3 }), C.glow, 0.66, 0.45), 0.45), x, hy - h + 1, S); }
      // (the nearer rank: some standing in the mist, some adrift above it on broken feet, some stepped back in tiers, walkways between)
      const tops = []; for (let k = 0; k < 9; k++) { const w = 2.6 + R() * 2.6, h = 8 + R() * 14, x = (k + R() * 0.7) / 9 * S, fl = R() < 0.4, y = fl ? hy - h - 4 - R() * 10 : hy - h + 3 + R() * 2;
        putW(g, thin(aerial(brut(P, w, h, C, R, { rh: 0.7, bw: 1.3, lamps: 0.1, cant: R() < 0.4 ? 1 : 0, cap: !fl && R() < 0.3 }), C.hazeFar, 0.52, fl ? 0.15 : 0.5), 0.15), x, y, S);
        if (!fl && R() < 0.45) { const w2 = w * (0.45 + R() * 0.2), h2 = 2.5 + R() * 4; putW(g, thin(aerial(brut(P, w2, h2, C, R, { rh: 0.7, bw: 1.1, lamps: 0.15 }), C.hazeFar, 0.55, 0), 0.15), x + (w - w2) * (0.2 + R() * 0.6), y - h2 + 1.8, S); }
        tops.push([x, y, w]); }
      for (let k = 0; k < 3; k++) { const [x, y, w] = tops[Math.floor(R() * tops.length)], L = 6 + R() * 8; putW(g, thin(aerial(brut(P, L, 0.9 + R() * 0.5, C, R, { rh: 0.5, bw: 0.7, lamps: 0.25, plain: 1 }), C.hazeFar, 0.55, 0), 0.2), x + w * 0.6, y + 2 + R() * 4, S); }
      for (let k = 0; k < 4; k++) { const w = 2 + R() * 2, h = 6 + R() * 8, x = (k + R() * 0.6) / 4 * S; putW(g, aerial(brut(P, w, h, C, R, { rh: 0.8, bw: 0.9, lamps: 0.1 }), C.hazeFar, 0.62, 0.2), x, S * (0.16 + R() * 0.16), S); }
      for (let k = 0; k < 2; k++) { const n = 7 + Math.floor(R() * 4); putW(g, aerial(stair(P, n, C, R), C.hazeFar, 0.6, 0), R() * S, S * (0.3 + R() * 0.08), S); }
      band(hy - 5, hy + 8, [[0, rgba(C.glow, 0)], [0.55, rgba(C.glow, 0.5)], [1, rgba(C.band, 0)]]);
      band(hy - 2, hy + 30, [[0, rgba(C.band, 0)], [0.2, rgba(C.band, 0.35)], [1, rgba(C.band, 0)]]);
      g.fillStyle = rgba(C.glow, 0.08); for (let k = 0; k < 26; k++) g.fillRect(R() * S, hy + 2 + R() * 20, 4 + R() * 12, 0.12); }
    else if (land === 'binding') {
      const up = mkc(S * P, hy * P), u = up.getContext('2d'); u.scale(P, P);
      u.fillStyle = vgrad(u, hy - 30, hy, [[0, rgba(C.band, 0)], [0.6, rgba(C.band, 0.5)], [1, rgba(C.glow, 0.62)]]); u.fillRect(0, hy - 30, S, 30);
      for (let k = 0; k < 7; k++) { const x = R() * S, y = hy + (R() - 0.8) * 5, r = 10 + R() * 14, col = C.pastel[k % C.pastel.length]; for (const dx of [-S, 0, S]) { const X = x + dx; if (X + r < 0 || X - r > S) continue; u.save(); u.translate(X, y); u.scale(1, 0.3); const gg = u.createRadialGradient(0, 0, 0, 0, 0, r); gg.addColorStop(0, rgba(col, 0.35)); gg.addColorStop(1, rgba(col, 0)); u.fillStyle = gg; u.fillRect(-r, -r, r * 2, r * 2); u.restore(); } }
      // colossal quills hanging out of the sky, open books and silver rings far off
      for (let k = 0; k < 4; k++) { const len = 18 + R() * 16, wv = 1.6 + R() * 1.6, hang = 6 + R() * 6, sp = aerial(quill(P, len, wv, C, R, hang), C.hazeFar, 0.5, 0); overAll(sp.q, sp.w, sp.h, vgrad(sp.q, 0, hang + 2, [[0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]), 1, 'destination-out'); putW(u, sp, (k + R() * 0.6) / 4 * S, hy - 6 - len - hang - R() * 8, S); }
      for (let k = 0; k < 2; k++) { const w = 10 + R() * 6; putW(u, aerial(bookO(P, w, C, R), C.hazeFar, 0.48, 0), R() * S, S * (0.22 + R() * 0.14), S); }
      for (let k = 0; k < 3; k++) { const rx = 5 + R() * 6; putW(u, aerial(ring(P, rx, rx * (0.25 + R() * 0.15), 0.5 + R() * 0.3, C, R), C.hazeFar, 0.45, 0), R() * S, hy - 10 - R() * 14, S); }
      for (let k = 0; k < 10; k++) { const w = 1 + R() * 2; putW(u, aerial(shard(P, w, w * (1.4 + R()), C, R), C.hazeFar, 0.5, 0), R() * S, hy - 4 - R() * 26, S); }
      g.drawImage(up, 0, 0, S, hy);
      // the mirror: all of it again below the horizon, upside down, fainter, broken into ripples
      g.save(); g.globalAlpha = 0.34; g.translate(0, hy * 2); g.scale(1, -1); g.drawImage(up, 0, 0, S, hy); g.restore();
      up.width = up.height = 1;
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = vgrad(g, hy, hy + 34, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]); g.fillRect(0, hy, S, S - hy); g.restore();
      band(hy - 5, hy + 6, [[0, rgba(C.glow, 0)], [0.45, 'rgba(255,255,255,.34)'], [1, rgba(C.glow, 0)]]);   /* v545 LN: (the mirror's horizon a soft glow, no longer a hard white line) */
      g.fillStyle = 'rgba(255,255,255,.14)'; for (let k = 0; k < 40; k++) g.fillRect(R() * S, hy + 1 + Math.pow(R(), 1.5) * 22, 3 + R() * 14, 0.1); }
    else {
      band(hy - 34, hy + 24, [[0, rgba(C.band, 0)], [0.5, rgba(C.band, 0.55)], [0.62, rgba(C.glow, 0.7)], [0.75, rgba(C.band, 0.45)], [1, rgba(C.band, 0)]]); lobes(8, [C.rose, C.teal, C.goldHi], 0.3, 0.4);
      // celestial rays slanting down out of the light above
      for (let k = 0; k < 7; k++) { const x = R() * S, w0 = 1 + R() * 2, w1 = 6 + R() * 8, dx = 8 + R() * 8, y0 = S * 0.1, y1 = hy + 4; for (const ox of [-S, 0, S]) { g.fillStyle = vgrad(g, y0, y1, [[0, 'rgba(255,170,220,0)'], [0.25, `rgba(255,170,220,${0.22 + R() * 0.1})`], [1, 'rgba(255,170,220,0)']]); g.beginPath(); g.moveTo(x + ox, y0); g.lineTo(x + ox + w0, y0); g.lineTo(x + ox + dx + w1, y1); g.lineTo(x + ox + dx, y1); g.closePath(); g.fill(); } }
      // far cloudscape: rank on rank of cumulus on the horizon, palest; gates and colonnades on a few of them; then towering clouds nearer
      const far = []; for (let x = 0; x < S; x += 5 + R() * 7) far.push([x, 8 + R() * 10, 6 + R() * 8]);
      for (const [x, w, h] of far) { const sp = cumulus(P, w, h, C, R); if (R() < 0.3) { const q = sp.q; if (R() < 0.5) hgate(q, (w + 2) / 2, h * 0.45, w * 0.18, w * 0.3, C); else colonnade(q, (w + 2) / 2 - w * 0.14, h * 0.5, w * 0.28, w * 0.18, C, 5); }
        putW(g, aerial(sp, C.hazeFar, 0.55, 0.25), x, hy - h + 3, S); }
      for (let k = 0; k < 5; k++) { const w = 12 + R() * 10, h = 18 + R() * 14; putW(g, aerial(cumulus(P, w, h, C, R, { tower: 1 }), C.hazeFar, 0.35, 0.3), (k + R() * 0.6) / 5 * S, hy - h + 8, S); }
      band(hy + 2, hy + 9, [[0, rgba(C.glow, 0)], [0.4, rgba(C.glow, 0.55)], [1, rgba(C.band, 0)]]);
      // the cloud sea below, flattening into the distance
      for (let k = 0; k < 18; k++) { const w = 8 + R() * 10; putW(g, aerial(cumulus(P, w, 3 + R() * 3, C, R, { n: 10 }), C.hazeFar, 0.45 + R() * 0.2, 0.4), R() * S, hy + 4 + Math.pow(R(), 1.3) * 22, S); }
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = vgrad(g, hy + 18, S * 0.95, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]); g.fillRect(0, hy + 18, S, S); g.fillStyle = vgrad(g, 0, S * 0.12, [[0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, S, S * 0.12); g.restore(); }
    return cv; }

  /* ---- the fields of pieces (d1, d2): each its own small canvas, laid round the wrapping tile ---- */
  const BUILD = {
    catalogue(id, P, S, C, R, put) { const near = id === 'd2', hz = near ? 0.06 : 0.42, col = near ? C.haze : C.haze;
      const kinds = near ? ['stairL', 'block', 'pages', 'block', 'pages', 'lampf'] : ['stack', 'stair', 'stack', 'portal', 'stack', 'stair', 'stack'];
      kinds.forEach((kd, k) => { const cx = (k + 0.15 + R() * 0.7) / kinds.length * S, cy = S * (0.12 + R() * 0.72); let sp;
        if (kd === 'stack') sp = aerial(brut(P, 4 + R() * 3, 13 + R() * 10, C, R, { cant: Math.floor(R() * 3), lamps: 0.08, cap: R() < 0.5 }), col, hz, 0.25);
        else if (kd === 'stair') sp = aerial(stair(P, 8 + Math.floor(R() * 5), C, R, { land: R() < 0.5 }), col, hz, 0);
        else if (kd === 'portal') sp = aerial(portal(P, 7 + R() * 3, 9 + R() * 3, C, R), col, hz, 0);
        else if (kd === 'stairL') sp = aerial(stair(P, 6 + Math.floor(R() * 3), C, R, { land: 1, lamp: 1 }), col, hz, 0);
        else if (kd === 'block') sp = aerial(brut(P, 5 + R() * 3, 4.5 + R() * 3, C, R, { cant: 1, lamps: 0.22, rh: 1.1 }), col, hz, 0);
        else if (kd === 'pages') sp = pages(P, 4 + R() * 3, C, R);
        else sp = sub(5, 5, P, q => lamp(q, 2.5, 3.9, 1.1, C));
        put(sp, cx - sp.w / 2, cy - sp.h / 2); }); },
    binding(id, P, S, C, R, put) { const near = id === 'd2', hz = near ? 0.05 : 0.38;
      const kinds = near ? ['shard', 'frame', 'shard', 'ring', 'shard'] : ['shard', 'frame', 'shard', 'ring', 'shard', 'quill', 'shard', 'frame'];
      kinds.forEach((kd, k) => { const cx = (k + 0.15 + R() * 0.7) / kinds.length * S, cy = S * (0.12 + R() * 0.72), m = near ? 1.5 : 1; let sp;
        if (kd === 'shard') { const w = (2.6 + R() * 3) * m; sp = shard(P, w, w * (1.4 + R() * 0.9), C, R); }
        else if (kd === 'frame') sp = frame(P, (2.4 + R() * 1.8) * m, C, R);
        else if (kd === 'ring') { const rx = (5 + R() * 3) * m; sp = ring(P, rx, rx * (0.28 + R() * 0.2), 0.45 * m + R() * 0.2, C, R); }
        else sp = quill(P, 14 + R() * 6, 2 + R() * 0.8, C, R, 0);
        put(aerial(sp, C.haze, hz, 0), cx - sp.w / 2, cy - sp.h / 2); }); },
    archive(id, P, S, C, R, put) { const near = id === 'd2', hz = near ? 0.04 : 0.3;
      const kinds = near ? ['island', 'puff', 'islandG', 'island', 'puff'] : ['tower', 'temple', 'tower', 'gate', 'tower', 'tower'];
      kinds.forEach((kd, k) => { const cx = (k + 0.15 + R() * 0.7) / kinds.length * S, cy = S * (0.12 + R() * 0.72); let sp;
        if (kd === 'tower') sp = aerial(cumulus(P, 9 + R() * 6, 14 + R() * 10, C, R, { tower: 1 }), C.haze, hz, 0.3);
        else if (kd === 'temple') sp = aerial(cisland(P, 9 + R() * 3, C, R, 'temple'), C.haze, hz, 0);
        else if (kd === 'gate') sp = aerial(cisland(P, 9 + R() * 3, C, R, 'gate'), C.haze, hz, 0);
        else if (kd === 'island') sp = aerial(cisland(P, 8 + R() * 4, C, R, 'temple'), C.haze, hz, 0);
        else if (kd === 'islandG') sp = aerial(cisland(P, 8 + R() * 3, C, R, 'gate'), C.haze, hz, 0);
        else sp = aerial(cumulus(P, 6 + R() * 4, 3 + R() * 2, C, R, { n: 12 }), C.haze, hz, 0);
        put(sp, cx - sp.w / 2, cy - sp.h / 2); }); } };
  function deepLayer(land, id, P) { const C = DEEP[land]; if (!C) return null; return keep(`deep|${land}|${id}|${P}`, () => { const Ly = DL[id], S = Ly.S, R = rng((land.length * 7919 + id.charCodeAt(1) * 131) * 31 + 17), out = { cv: null, P, S, els: [], wash: null };
      if (id === 'd0') out.cv = out.wash = washOf(land, P, S, C, R);
      else BUILD[land](id, P, S, C, R, (sp, x, y) => { out.els.push({ cv: sp.cv, x, y, w: sp.w, h: sp.h }); sp.q = null; });
      if (!out.cv) out.cv = { width: out.els.reduce((a, e) => a + e.cv.width * e.cv.height, 0), height: 1 };   // (for the cache's pixel count; release() resets each piece below)
      return out; }); }
  const dkP = (V, id) => { const Ly = DL[id], sc = Math.min(V.T * Ly.z, V.H / Ly.cap); return { sc, P: Math.min(Ly.pc, pP(sc * (V.k || 1))) }; };
  function blitIn(c, cv, x, y, w, h, X0, Y0, X1, Y1) { const a0 = Math.max(0, (X0 - x) / w), a1 = Math.min(1, (X1 - x) / w), b0 = Math.max(0, (Y0 - y) / h), b1 = Math.min(1, (Y1 - y) / h); if (a1 <= a0 || b1 <= b0) return;
    c.drawImage(cv, a0 * cv.width, b0 * cv.height, (a1 - a0) * cv.width, (b1 - b0) * cv.height, x + a0 * w, y + b0 * h, (a1 - a0) * w, (b1 - b0) * h); }
  // a deep view on the screen: its tile placed by the camera times its speed (its middle at the land's middle row), drifting
  function deepDraw(c, V, id, Ycut) { const Ly = DL[id]; if (!DEEP[V.land]) return; const T = V.T, W = V.W, H = V.H, { sc, P } = dkP(V, id), s = deepLayer(V.land, id, P); if (!s) return;
    const Sp = Ly.S * sc, t = V.t || 0, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T, ay = (V.top + V.bot) / 2, bob = Ly.bob ? Math.sin(t * 0.2) * T * Ly.bob : 0;
    const ox = W / 2 - camX * T * Ly.f + t * Ly.dx * T + Ly.ph * Sp, oy = H / 2 + (ay - camY) * T * Ly.f - Sp / 2 + bob;
    if (s.wash) { const Y0 = clamp(Ycut, 0, H), F = T * 2.5, cv = s.wash; if (Y0 >= H) return; c.save();
      for (let ty = md(oy, Sp) - Sp; ty < H; ty += Sp) for (let tx = md(ox, Sp) - Sp; tx < W; tx += Sp) { if (tx + Sp <= 0 || ty + Sp <= Y0) continue;
        for (let i = 0; i < 4; i++) { const a = Y0 + F * i / 4, b = Y0 + F * (i + 1) / 4; c.globalAlpha = (i + 0.5) / 4; blitIn(c, cv, tx, ty, Sp + 0.5, Sp + 0.5, 0, a, W, b); }
        c.globalAlpha = 1; blitIn(c, cv, tx, ty, Sp + 0.5, Sp + 0.5, 0, Y0 + F, W, H); STATS.deepN++; }
      c.restore(); return; }
    for (let ty = md(oy, Sp) - Sp * 2; ty < H; ty += Sp) for (let tx = md(ox, Sp) - Sp * 2; tx < W; tx += Sp) for (const e of s.els) { const X = tx + e.x * sc, Y = ty + e.y * sc, w = e.w * sc, h = e.h * sc; if (X > W || Y > H || X + w < 0 || Y + h < 0) continue; c.drawImage(e.cv, X, Y, w, h); STATS.deepN++; } }
  const releaseDeep = s => { if (s && s.els) for (const e of s.els) e.cv.width = e.cv.height = 1; };

  /* ======================= the view ======================= */
  let LIVE = null;
  function view(X, land) { const T = X.Tz(), L = LIVE; return { W: X.W(), H: X.H(), T, sx: X.sx, sy: X.sy, t: X.g ? X.g.t : now() / 1000, land, top: L ? L.top : X.me.y - 8, bot: L ? L.bot : X.me.y + 8, k: 1 }; }
  function each(V, per, fx, r, f) { const camX = (V.W / 2 - V.sx(0)) / V.T, lo = camX - V.W / 2 / V.T - r, hi = camX + V.W / 2 / V.T + r;
    for (let n = Math.floor((lo - fx * per) / per); n <= Math.ceil((hi - fx * per) / per); n++) { const xw = fx * per + n * per; if (xw < lo || xw > hi) continue; f(xw, n); } }
  function blitPart(c, cv, x, y, w, h, W, H) { const a0 = Math.max(0, -x / w), a1 = Math.min(1, (W - x) / w), b0 = Math.max(0, -y / h), b1 = Math.min(1, (H - y) / h); if (a1 <= a0 || b1 <= b0) return;
    c.drawImage(cv, a0 * cv.width, b0 * cv.height, (a1 - a0) * cv.width, (b1 - b0) * cv.height, x + a0 * w, y + b0 * h, (a1 - a0) * w, (b1 - b0) * h); }
  const gpuF = () => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__LSKY_GL === 0)) return null; const F = HAS_W && window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  function vista(c, V, o) { o = o || {}; const L = LANDS[V.land]; if (!L) return; STATS.frames++;
    if (o.rn > 0) { const R = o.rects; c.save(); try { c.beginPath(); for (let i = 0; i < o.rn * 4; i += 4) c.rect(R[i], R[i + 1], R[i + 2] - R[i], R[i + 3] - R[i + 1]); c.clip(); vistaIn(c, V, o, L); } finally { c.restore(); } return; }
    vistaIn(c, V, o, L); }
  function vistaIn(c, V, o, L) { const W = V.W, H = V.H, T = V.T, k = V.k || 1, t = V.t, yt = dy => V.sy(V.top + dy), yb = dy => V.sy(V.bot + dy), lf = lowFx();
    { const y0 = yt(-18), y1 = yt(0), y2 = yb(2), y3 = yb(9), g = c.createLinearGradient(0, y0, 0, y3), span = Math.max(1, y3 - y0), at = y => clamp((y - y0) / span, 0, 1);
      g.addColorStop(0, L.zen); g.addColorStop(at(y1 - T * 3), L.sky); g.addColorStop(at(y1), L.hor); g.addColorStop(clamp(at(y1 + T * 3.2), 0, 1), L.deep); g.addColorStop(Math.max(clamp(at(y1 + T * 3.2), 0, 1), at(y2)), L.deep);   /* v545 LN (the user, 2026-12-16: "Fix the line here in this screenshot, fix it across all of rift 7's dungeons"): the horizon eases into the deep instead of switching */
      g.addColorStop(1, L.sea); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    const F = o.gpu === false ? null : gpuF();
    // v538 LS: the dream over the sky (kaleidoscope, sunburst, veils) with the moon's corona and heaven's rays, one GPU pass; the moon / heaven's light painted over it, behind the skyline
    if (F) { try { const Q = F.begin(c, null); if (o.gn > 0 && Q.clipTo) Q.clipTo(o.grects, o.gn); dreamSky(Q, V, L, lf, t); skyLight(Q, V, L, lf, t); if (Q.nl || Q.ns) { STATS.quads += (Q.nl + Q.ns) / 6; STATS.passes = (STATS.passes || 0) + 1; F.flush(c); } } catch (e) {} }
    // v539 LK: the far horizon and the colossal pieces adrift in the haze, behind the moon and the skyline
    const dp = deepOn() && !!DEEP[V.land]; if (dp) { try { deepDraw(c, V, 'd0', yt(0.5)); deepDraw(c, V, 'd1'); } catch (e) {} }
    if (L.moon) each(V, L.per, L.moon.fx, L.moon.r * 3, xw => { const X = V.sx(xw), Y = yt(L.moon.t), Pm = pP(L.moon.r * T * k * 0.5), m = moonPic(V.land, Pm), sz = m.S / Pm * T; if (Y < -sz || Y > H + sz) return;
      if (!L.moon.black) { const gg = c.createRadialGradient(X, Y, 0, X, Y, L.moon.r * T * 3.2); gg.addColorStop(0, 'rgba(220,230,255,.32)'); gg.addColorStop(1, 'rgba(220,230,255,0)'); c.fillStyle = gg; c.fillRect(X - L.moon.r * T * 3.2, Y - L.moon.r * T * 3.2, L.moon.r * T * 6.4, L.moon.r * T * 6.4); }
      else if (!F) { const gg = c.createRadialGradient(X, Y, L.moon.r * T, X, Y, L.moon.r * T * 2.4); gg.addColorStop(0, 'rgba(242,210,138,.3)'); gg.addColorStop(1, 'rgba(242,210,138,0)'); c.fillStyle = gg; c.fillRect(X - L.moon.r * T * 2.4, Y - L.moon.r * T * 2.4, L.moon.r * T * 4.8, L.moon.r * T * 4.8); }
      c.drawImage(m.cv, X - sz / 2, Y - sz / 2, sz, sz); });
    if (L.sun) each(V, L.per, L.sun.fx, L.per * 0.6, xw => { const X = V.sx(xw), Y = yt(L.sun.t), R = T * 9; if (Y < -R || Y > H + R) return; const gg = c.createRadialGradient(X, Y, 0, X, Y, R); gg.addColorStop(0, 'rgba(255,240,248,.95)'); gg.addColorStop(0.25, 'rgba(255,190,226,.55)'); gg.addColorStop(1, 'rgba(255,170,215,0)'); c.fillStyle = gg; c.fillRect(X - R, Y - R, R * 2, R * 2); });
    for (const which of ['range2', 'range']) { const R0 = L[which], Ptx = sP(T * k), s = rangeStrip(V.land, which, Ptx), wp = L.per * T, Hp = R0.h * T, Y = yt(R0.t) - Hp; if (Y > H || Y + Hp < 0) continue;
      for (let x = md(V.sx(which === 'range2' ? L.per * 0.37 : 0), wp) - wp; x < W; x += wp) if (x + wp > 0) blitPart(c, s.cv, x, Y, wp + 0.6, Hp + 0.6, W, H);
      const yf = Y + Hp, g = c.createLinearGradient(0, yf - T * 0.8, 0, yf + T * 2.8), hz = L.hor; g.addColorStop(0, hz + '00'); g.addColorStop(0.28, hz); g.addColorStop(0.5, hz + 'B0'); g.addColorStop(1, hz + '00'); c.fillStyle = g; c.fillRect(0, yf - T * 0.8, W, T * 3.6); }   /* v545 LN: the haze at the skyline's foot fades out both ways (it ended in a hard edge of the deep colour) */
    { const s = seaStrip(V.land, sP(T * k)), wp = L.per * T, Hp = 6 * T, Y = yb(3.5); if (Y < H && Y + Hp > 0) { for (let x = md(V.sx(0) + t * T * 0.04, wp) - wp; x < W; x += wp) if (x + wp > 0) blitPart(c, s.cv, x, Y, wp + 0.6, Hp, W, H); if (Y + Hp < H) { c.fillStyle = L.depth === 'clouds' ? L.seaHi : L.seaSh; c.fillRect(0, Y + Hp - 1, W, H - Y - Hp + 1); } } }
    { if (dp) c.globalAlpha = 0.5; const vt = voidTile(V.land, sP(T * k)), S2 = vt.N * T, Y0 = Math.max(0, yt(0.5)), ox = md(V.sx(0) + t * T * 0.05, S2) - S2, oy = md(V.sy(0), S2) - S2; if (Y0 < H) for (let x = ox; x < W; x += S2) for (let y = oy; y < H; y += S2) if (y + S2 > Y0) c.drawImage(vt.cv, x, y, S2 + 0.5, S2 + 0.5); c.globalAlpha = 1; }
    dreamLayer(c, V, 'far'); if (dp && !lf) { try { deepDraw(c, V, 'd2'); } catch (e) {} } if (!lf) dreamLayer(c, V, 'near');   // v538 LS: the far and near fields in parallax
    for (const it of L.isles) { const P2 = pP(T * k * it.s), base = it.b != null ? yb(it.b) : yt(it.t); each(V, L.per, it.fx, 4 * it.s + 2, xw => { const X = V.sx(xw), Y = base + Math.sin(t * 0.4 + it.fx * 9) * T * 0.12; if (Y < -T * 6 || Y > H + T * 5) return;
      const s = isle(V.land, it.v, P2); if (!s) return; const f = T * it.s / s.P; c.drawImage(s.cv, X - s.ax * f, Y - s.ay * f, s.cv.width * f, s.cv.height * f);
      if (it.prop && HAS_W && window.LIB_PROPS) window.LIB_PROPS.piece(c, it.prop, it.pv || 0, X, Y - T * 0.05 * it.s, T * it.s * 0.62, { L: L.L }); }); }
    pagesDraw(c, V, L);
    if (F) { try { const Q = F.begin(c, null); if (o.gn > 0 && Q.clipTo) Q.clipTo(o.grects, o.gn); airLight(Q, V, L, lf, t); dreamAir(Q, V, L, lf, t); if (Q.nl || Q.ns) { STATS.quads += (Q.nl + Q.ns) / 6; STATS.passes = (STATS.passes || 0) + 1; F.flush(c); } } catch (e) {} }
  }
  // the pages (feathers) tumbling through the gulf: in world cells of 7 tiles, one in some, drifting on a slow loop
  function pagesDraw(c, V, L) { const T = V.T, W = V.W, H = V.H, t = V.t, C = 7, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T, pp = pagePic(V.land, pP(T * (V.k || 1)));
    const gx0 = Math.floor((camX - W / 2 / T) / C) - 1, gx1 = Math.ceil((camX + W / 2 / T) / C), gy0 = Math.floor((camY - H / 2 / T) / C) - 1, gy1 = Math.ceil((camY + H / 2 / T) / C), sz = T * 0.5, sh = sz * pp.cv.height / pp.cv.width;
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { if (hh(gx, gy, 71) > 0.45) continue; const ph = hh(gx, gy, 72) * TAU, sp = 0.05 + hh(gx, gy, 73) * 0.05, u = md(t * sp + hh(gx, gy, 74), 1), xw = (gx + hh(gx, gy, 75)) * C + Math.sin(t * 0.3 + ph) * 1.2 + (u - 0.5) * C * 0.5, yw = (gy + hh(gx, gy, 76)) * C + (L.feathers ? u : u * 0.6) * C * 0.7 - C * 0.35;
      const X = V.sx(xw), Y = V.sy(yw); if (X < -sz * 2 || X > W + sz * 2 || Y < -sz * 2 || Y > H + sz * 2) continue; const a = Math.sin(u * Math.PI);
      c.save(); c.globalAlpha = 0.75 * a; c.translate(X, Y); c.rotate(Math.sin(t * 0.7 + ph) * 0.7); c.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + ph))); c.drawImage(pp.cv, -sz / 2, -sh / 2, sz, sh); c.restore(); } }
  function skyLight(Q, V, L, lf, t) { const T = V.T, H = V.H, yt = dy => V.sy(V.top + dy);
    if (L.moon) each(V, L.per, L.moon.fx, L.per * 0.6, xw => { const X = V.sx(xw), Y = yt(L.moon.t), R = L.moon.r * T; if (Y < -R * 4 || Y > H + R * 4) return;
      if (L.moon.black) { Q.quad(620, X, Y, R * 3.2, 0, 0, R * 3.2, L.moon.col, 0.9, 1 / 3.2, 1.0, lf ? 0.4 : 1.0); Q.glow(X, Y, R * 4.2, '#6A3A8A', 0.12, 0.5); }
      else { Q.glow(X, Y, R * 2.6, L.moon.col, 0.22, 0.6); Q.ring(X, Y, R * 1.9, '#FFFFFF', 0.06, R * 0.3, 0.6); } });
    if (L.sun && !lf) each(V, L.per, L.sun.fx, L.per * 0.6, xw => { const X = V.sx(xw), Y = yt(L.sun.t); if (Y < -T * 12 || Y > H + T * 12) return; for (let i = 0; i < 3; i++) Q.quad(624, X + (i - 1) * T * 7, Y + T * 7, T * 6, 0, 0, T * 9, L.sun.col, 0.35, i * 3.1 + 0.7, 0.8, 0); }); }
  function airLight(Q, V, L, lf, t) { const T = V.T, W = V.W, H = V.H, yb = dy => V.sy(V.bot + dy);
    // the ink's drift in the depth and in bands through the gulf (fixed every 15 rows)
    if (L.depth !== 'clouds') { each(V, L.per, 0.5, L.per * 0.7, xw => { const Ys = yb(5.5); if (Ys > -T * 6 && Ys < H + T * 6) { Q.quad(621, V.sx(xw), Ys, L.per * 0.45 * T, 0, 0, T * 4.5, L.drift, 0.55, 0.13, L.depth === 'ink' ? 0.7 : 0.3, 0.2); if (!lf) Q.quad(621, V.sx(xw + L.per * 0.5), Ys + T * 2, L.per * 0.3 * T, 0, 0, T * 3, L.drift, 0.4, 0.53, 0.4, 0.3); } });
      const r0 = Math.floor((V.top + (0 - V.sy(V.top)) / T) / 15), r1 = Math.ceil((V.top + (H - V.sy(V.top)) / T) / 15);
      for (let r = Math.max(1, r0); r <= r1; r++) { const yw = V.top + r * 15 - 4, Y = V.sy(yw); if (Y < -T * 6 || Y > H + T * 6) continue; each(V, L.per, (0.2 + 0.37 * r) % 1, L.per * 0.5, xw => Q.quad(621, V.sx(xw), Y, L.per * 0.28 * T, 0, 0, T * 3.2, L.drift, 0.42 * Math.max(0.4, 1 - r * 0.15), (r * 0.31) % 1, 0.5, 0.25)); } }
    const C = 5, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T, gx0 = Math.floor((camX - W / 2 / T) / C) - 1, gx1 = Math.ceil((camX + W / 2 / T) / C) + 1, gy0 = Math.floor((camY - H / 2 / T) / C) - 1, gy1 = Math.ceil((camY + H / 2 / T) / C) + 1;
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { if (hh(gx, gy, 91) > (lf ? 0.3 : 0.6)) continue; const ph = hh(gx, gy, 92), u = md(t * 0.05 * (0.6 + ph) + ph, 1), xw = (gx + hh(gx, gy, 93)) * C + (u - 0.5) * C * 0.6, yw = (gy + hh(gx, gy, 94)) * C - u * C * 1.4;
      const X = V.sx(xw), Y = V.sy(yw); if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue; const a = Math.sin(u * Math.PI) * 0.5; Q.glow(X, Y, T * 0.1, L.motes, a * 0.5); Q.glow(X, Y, T * 0.03, '#FFFFFF', a * 0.8); } }

  /* ======================= the backdrop past the land (GAP_EXT) ======================= */
  if (HAS_W) window.GAP_EXT = window.GAP_EXT || {};
  const GAPX = HAS_W ? window.GAP_EXT : {};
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
    SRC.length = k; if (!k) return -1; let a = 0; for (let i = 0; i < k; i += 4) a += (SRC[i + 2] - SRC[i]) * (SRC[i + 3] - SRC[i + 1]); STATS.seenN = k / 4; STATS.seenA = +(a / (W * H)).toFixed(3);
    return a > W * H * 0.85 ? 0 : k / 4; }
  const GRC = [];
  function coarse(R, n) { GRC.length = 0; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, a = 0; for (let i = 0; i < n * 4; i += 4) { x0 = Math.min(x0, R[i]); y0 = Math.min(y0, R[i + 1]); x1 = Math.max(x1, R[i + 2]); y1 = Math.max(y1, R[i + 3]); a += (R[i + 2] - R[i]) * (R[i + 3] - R[i + 1]); }
    if (n <= 4 && a < (x1 - x0) * (y1 - y0) * 0.6) { for (let i = 0; i < n * 4; i++) GRC.push(R[i]); return n; } GRC.push(x0, y0, x1, y1); return 1; }
  for (const [gap, land] of Object.entries(LAND_OF)) { const L = LANDS[land];
    GAPX[gap] = { base: L.base,
      paint(c, S, R) { c.fillStyle = L.base; c.fillRect(0, 0, S, S); for (let i = 0; i < 20; i++) { c.fillStyle = land === 'archive' ? `rgba(255,200,230,${0.15 + R() * 0.3})` : land === 'binding' ? `rgba(230,238,255,${0.1 + R() * 0.3})` : `rgba(242,220,154,${0.1 + R() * 0.3})`; c.beginPath(); c.arc(R() * S, R() * S, R() < 0.1 ? 1.2 : 0.6, 0, TAU); c.fill(); } },
      back(c, o) { let V = null; const Lv = LIVE;
        if (Lv && Lv.X && Lv.land === land) { try { V = view(Lv.X, land); V.W = o.W; V.H = o.H; V.k = o.k || 1; V.t = o.t; } catch (e) { V = null; } }
        if (!V) { const T = Math.max(24, Math.min(o.W, o.H) / 10), cx = o.wx / T, cy = o.wy / T; V = { W: o.W, H: o.H, T, sx: x => (x - cx) * T + o.W / 2, sy: y => (y - cy) * T + o.H / 2, t: o.t, land, top: cy - 6, bot: cy + 6, k: o.k || 1 }; }
        const rn = Lv && Lv.X ? seenRects(Lv.X, o.W, o.H) : 0, gn = rn > 0 ? coarse(SRC, rn) : 0;
        if (rn < 0) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); STATS.hidden = (STATS.hidden || 0) + 1; return; }
        try { vista(c, V, { gpu: !!(Lv && Lv.X), rn, rects: SRC, gn, grects: GRC }); } catch (e) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); } } }; }
  const OLDB = {};
  function install() { if (typeof BIOMES === 'undefined') return; for (const [gap, land] of Object.entries(LAND_OF)) { const B = BIOMES[land]; if (!B || B.__lsky) continue; B.__lsky = 1; const old = B.gap; OLDB[land] = old;
    try { Object.defineProperty(B, 'gap', { configurable: true, enumerable: true, get: () => (off() || !(HAS_W && window.BELPROPS && window.LIB_PROPS && window.YUG_PROPS) ? old : gap), set: () => {} }); } catch (e) { B.gap = gap; } } }
  install();

  /* ======================= the stage: its land's top and bottom edges ======================= */
  function stageOf(X) { const M = X.M, F = X.F || {}, land = LANDS[F.biome] ? F.biome : 'catalogue', TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
    let y0 = 1e9, y1 = -1e9; if (M && M.G) { const G = M.G, MW = M.MW, MH = M.MH; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const g = G[y * MW + x]; if (g !== TG && g !== TS) { if (y < y0) y0 = y; if (y > y1) y1 = y; } } }
    if (!(y1 >= y0)) { y0 = X.me.y - 8; y1 = X.me.y + 8; } return { X, land, top: y0, bot: y1 + 1 }; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.library; if (!Rf || Rf.__lsky) return; Rf.__lsky = 1;
    const oe = Rf.everyStage; Rf.everyStage = function (X) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; } try { LIVE = X.F && X.F.fiend ? null : stageOf(X); } catch (e) { LIVE = null; } return a; };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { hookArena(); b = warm(P); } catch (e) {} return a.concat(b); }; } catch (e) {} }
  hookRift();
  function release() { const n = CACHE.size; CACHE.forEach(s => { releaseDeep(s); if (s && s.cv) s.cv.width = s.cv.height = 1; }); CACHE.clear(); STATS.released += n; }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__lsky) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; } }; for (const k in od) f[k] = od[k]; f.__lsky = 1; DunWorld.dropProps = f; } catch (e) {} }
  hookRelease();
  function warm(P) { if (typeof LIB_VOID !== 'undefined' && LIB_VOID && LIB_VOID.on()) return []; /* v721 HD: (402 paints its own) */ if (off() || !P || !(P.T > 0) || !P.F) return []; const land = P.F.fiend && MINE[P.F.fiend.id] ? MINE[P.F.fiend.id] : LANDS[P.F.biome] ? P.F.biome : null; if (!land) return []; const L = LANDS[land], k = Math.min(3, P.k || 1) * DRAWK.world, T = P.T, jobs = [], job = f => jobs.push(() => { try { f(); } catch (e) {} });
    job(() => rangeStrip(land, 'range2', sP(T * k))); job(() => rangeStrip(land, 'range', sP(T * k))); job(() => seaStrip(land, sP(T * k))); job(() => voidTile(land, sP(T * k))); if (L.moon) job(() => moonPic(land, pP(L.moon.r * T * k * 0.5)));
    if (P.F.fiend) return jobs;
    job(() => pagePic(land, pP(T * k)));
    { const Hh = HAS_W ? (window.innerHeight || 800) : 800; for (const layer of ['far', 'near']) job(() => dreamTile(land, layer, Math.min(layer === 'far' ? 18 : 24, pP(Math.min(T * DFAR[layer].z, Hh / DFAR[layer].cap) * k))));
      if (deepOn() && DEEP[land]) for (const id of ['d0', 'd1', 'd2']) job(() => deepLayer(land, id, dkP({ T, H: Hh, k }, id).P)); }
    for (const it of L.isles) { job(() => isle(land, it.v, pP(T * k * it.s))); if (it.prop && HAS_W && window.LIB_PROPS) job(() => window.LIB_PROPS.sprite(it.prop, it.pv || 0, Math.round(T * k * it.s * 0.62), L.L)); }
    return jobs; }

  /* ======================= the arenas: the fight's cached sky is this view, still; its floor carries the land's grain ======================= */
  const MINE = { syllax: 'catalogue', vellum: 'catalogue', nhalex: 'catalogue' };   // (the three fights are set in the ink: the black moon over each)
  function wrapDef(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__lsky || typeof D.sky !== 'function') return; D.__lsky = 1; const os = D.sky;
      D.sky = function (c, W, H, t, cam, T, FX) { if (!(FX && FX.m && FX.m.dead) && !off() && HAS_W && window.BELPROPS && window.LIB_PROPS && cam && T > 0) { try { c.save(); const land = MINE[id], V = { W, H, T, sx: x => (x - cam.x) * T + W / 2, sy: y => (y - cam.y) * T + H / 2, t: 0, land, top: cam.y - 16, bot: cam.y + 14, k: kOf(c) }; vista(c, V, { gpu: false, still: true }); c.restore(); STATS.arena++; return; } catch (e) { try { c.restore(); } catch (e2) {} } }
        return os.apply(this, arguments); }; } catch (e) {} }
  /* the arenas' floors: the fight's own ground (its rings, compass, boards, inlay and shape) painted as before, then the land's floor
     grain (20zb3's floor texture) laid into it with an overlay and a soft light, so it carries the land's material and light
     without changing what it shows */
  const LN = { syllax: 'cat', nhalex: 'holy' };   // (Vellum's floorboards keep their own grain)
  function wrapGround(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__lskyg || typeof D.paintGround !== 'function') return; D.__lskyg = 1; const og = D.paintGround;
      D.paintGround = function (c, A2) { const r = og.apply(this, arguments); if (typeof LIB_GROUND !== 'undefined' && LIB_GROUND && LIB_GROUND.on() || /* v721 HD: (401's floor: nothing is laid over it) */ !LN[id] || off() || !(HAS_W && window.LIB_PROPS && window.BELPROPS)) return r;
        try { const m = c.getTransform(), P = Math.max(8, Math.min(72, Math.round(Math.hypot(m.a, m.b)))), t = window.LIB_PROPS.tex('grain:' + LN[id], P); if (!t) return r; const RX = A2.R + 1.2, RY = A2.R + 1.2;
          const pat = c.createPattern(t.cv, 'repeat'); if (!pat) return r; try { pat.setTransform(new DOMMatrix([1 / t.P, 0, 0, 1 / t.P, 0, 0])); } catch (e) { return r; }
          c.save(); c.beginPath(); c.ellipse(0, 0, RX, RY, 0, 0, TAU); c.clip(); c.fillStyle = pat; c.globalCompositeOperation = 'soft-light'; c.globalAlpha = id === 'nhalex' ? 0.45 : 0.6; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2);
          const g = c.createRadialGradient(0, 0, Math.min(RX, RY) * 0.45, 0, 0, Math.max(RX, RY) + 0.2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, id === 'nhalex' ? 'rgba(150,90,125,.18)' : id === 'vellum' ? 'rgba(10,14,28,.32)' : 'rgba(14,8,22,.34)'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = g; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2); c.restore(); STATS.arenaFloor++; } catch (e) {}
        return r; }; } catch (e) {} }
  function hookArena() { for (const id in MINE) { wrapDef(id); wrapGround(id); } if (HAS_W && window.LIB_ARENA) window.LIB_ARENA.wrap(); }
  if (typeof setTimeout === 'function') setTimeout(() => hookArena(), 0);

  const API = { vista, view, release, warm, LANDS, DREAM, dreamTile, DEEP, DL, deepLayer, stageOf, install, OLDB, rangeStrip, seaStrip, isle, seenRects, arena: { hook: hookArena, MINE },
    get LIVE() { return LIVE; }, set LIVE(v) { LIVE = v; },
    get stats() { return Object.assign({ cached: CACHE.size, px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) }, STATS); } };
  if (HAS_W) window.LIB_SKY = API;
  return API;
})();
