/* ---------- v472 YE: The Yuggoth Engine's far views (Rift 06: its three lands and its three boss arenas) ----------
   What is seen past the edge of the playable land, at Rift 04 / 05's standard. Each land is one landscape fixed in the world (a
   thing's place on the screen is its place in the world minus the camera: nothing slides with the camera, nothing pops when the
   stage changes, and the layout repeats along x every `per` tiles so a stage of any width is covered). Over the land's top edge is
   its skyline; under its bottom edge the depth; beside it the gulf between:
     wreckfield (the Torn Hull): the violet void the engine fell out of: a storm of current turning high over the crash site (its
       eye), stars; the wreck on the horizon (the engine's broken hull: torn plates, ribs and spars, its seams and ports lit), a
       farther ridge of its body; far below, the void's billowing nebula with forks of lightning in it; torn chunks of hull drifting
       in the gulf, cables trailing, a spike or pylon still standing on them.
     coolant (the Coolant Vaults): the vault's far wall (pipe stacks, gantries, rows of teal lamps, tanks of coolant), a farther wall
       in the haze; far below, a lake of glowing coolant, caustics drifting on it, steam rising off it; gantry platforms on long
       legs standing out of it, a tank on one.
     engineheart (the Engine Heart): the inside of the engine: a far wall of flesh grown over pistons and pipe, amber nodes along
       it, the heart's glow beating behind it; far below, a pit of pipes and nerve cables lit pink and amber in pulses; chunks of
       flesh-grown hull hanging in the gulf, a piston on one.
   Pictures (the skylines and the depths: 2D painted once per sharpness; the drifting chunks: BELPROPS.kit through YUG_PROPS in
   each land's light) are kept until the stage closes (DunWorld.dropProps, chained). The light is the GPU painter's (FGFX: YE-FX
   570 the void's current, 571 lightning, 572 the coolant's glow, 573 steam, with glows), lowFx respected, laid only where the far
   view can be seen (the gaps' rectangles, as v463 SS / v470 AE). Without the GPU the pictures stay and the light is left out.
   The arenas (Kh'aal's Breach, Ix-Vorra's Capacitor Hall, Nyar'zhul's Core Chamber): the fight's cached sky is this view, still
   (FIEND_DEFS[id].sky wrapped at run time: the boss files untouched), and their floors carry the land's floor texture laid into
   them (FIEND_DEFS[id].paintGround wrapped: the fight's own ground, its marks and shape, painted first as before).
   Hooks: BIOMES.wreckfield / coolant / engineheart .gap -> 'yugwreck' / 'yugcool' / 'yugheart' (getters: the old 'plasma' /
   'coolant' while window.__YSKY is 0 or the painter is off) with their GAP_EXT backdrops; RIFT_BY_ID.yuggoth.everyStage (chained:
   the stage's horizon) and .preload (chained: the pictures painted on the loading screen).
   window.__YSKY = 0 turns all of it off; __YSKY_GL = 0 the GPU's part only. API (global YUG_SKY). */
var YUG_SKY = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__YSKY === 0 || window.__YUGP === 0);
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const md = (a, n) => ((a % n) + n) % n;
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const hex = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return m ? Math.max(0.5, Math.min(3, Math.hypot(m.a, m.b))) : 1; };
  const STATS = { painted: 0, paintMs: 0, frames: 0, quads: 0, released: 0, arena: 0, bolts: 0 };
  function pvn(x, y, p, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = p | 0 || 1;
    const X0 = ((xi % q) + q) % q, X1 = (X0 + 1) % q, Y0 = ((yi % q) + q) % q, Y1 = (Y0 + 1) % q, a = hh(X0, Y0, s), b = hh(X1, Y0, s), c = hh(X0, Y1, s), d = hh(X1, Y1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const pn1 = (x, p, s) => pvn(x, 0.5, p, s), pf1 = (x, p, s) => pn1(x, p, s) * 0.55 + pn1(x * 2, p * 2, s + 3) * 0.28 + pn1(x * 4, p * 4, s + 5) * 0.12 + pn1(x * 8, p * 8, s + 7) * 0.05;
  const VIOLET = '#C452FF', VIOLET_HI = '#E8B8FF', TEAL = '#3FE0C8', TEAL_HI = '#B8FFF2', AMBER = '#FFB23F', PINK = '#FF6FB0';

  /* ======================= the lands ======================= (ys: tiles relative to the land's top edge (t) or bottom edge (b)) */
  const LANDS = {
    wreckfield: { gap: 'yugwreck', base: '#0A0414', per: 36, L: 'wreck', zen: '#04010A', sky: '#10061F', hor: '#2A0E46', deep: '#0A0418', sea: '#2A0E48', seaHi: '#B070F0', seaSh: '#0C0418',
      range: { t: -1.0, h: 5.2, sh: '#120C1E', lit: '#3A3450', rim: '#C890FF', haze: '#2A0E46', seed: 11, style: 'wreck', lights: [VIOLET_HI, TEAL_HI, '#FFB28A'] }, range2: { t: -3.0, h: 4.4, sh: '#140A24', lit: '#2A2040', rim: '#8A50D0', haze: '#1E0A36', seed: 17, style: 'hulk', lights: [VIOLET] },
      eye: { col: VIOLET, t: -8.5 }, core: { fx: 0.62, t: -2.2, col: VIOLET }, stars: 1, depth: 'void', bolts: 1,
      isles: [{ fx: 0.15, b: 5, s: 1.0, v: 0, prop: 'metalspike' }, { fx: 0.55, b: 9, s: 0.8, v: 1, prop: null }, { fx: 0.85, b: 4, s: 0.7, v: 2, prop: 'pylon' }, { fx: 0.38, t: -3.4, s: 0.55, v: 1, prop: null }] },
    coolant: { gap: 'yugcool', base: '#061A1C', per: 36, L: 'cool', zen: '#020809', sky: '#06161A', hor: '#0E3438', deep: '#041214', sea: '#0E5A56', seaHi: '#9AF6E6', seaSh: '#062426',
      range: { t: -1.0, h: 6.0, sh: '#0C1C22', lit: '#3A5666', rim: '#8AF0E0', haze: '#0E3438', seed: 23, style: 'vault', lights: [TEAL_HI, TEAL, '#FFE2A0'] }, range2: { t: -3.6, h: 5.0, sh: '#0A161A', lit: '#22383F', rim: '#4AA8A0', haze: '#0A2A2E', seed: 29, style: 'vault2', lights: [TEAL] },
      lamps: { col: TEAL, t: -6.4 }, stars: 0, depth: 'coolant', steam: 1,
      isles: [{ fx: 0.2, b: 4, s: 1.0, v: 0, prop: 'coolanttank' }, { fx: 0.62, b: 7, s: 0.8, v: 1, prop: 'pipestack' }, { fx: 0.9, b: 3.5, s: 0.65, v: 2, prop: null }] },
    engineheart: { gap: 'yugheart', base: '#0A0410', per: 36, L: 'heart', zen: '#06020A', sky: '#14061A', hor: '#3A1030', deep: '#0C0410', sea: '#3A1030', seaHi: '#FF9AC8', seaSh: '#0E0410',
      range: { t: -1.0, h: 6.0, sh: '#1E0A1C', lit: '#5A2850', rim: '#FFB0D8', haze: '#3A1030', seed: 31, style: 'flesh', lights: [AMBER, PINK, '#FFE2A0'] }, range2: { t: -3.4, h: 5.0, sh: '#160816', lit: '#3A1838', rim: '#C05090', haze: '#2A0C26', seed: 37, style: 'flesh2', lights: [PINK] },
      heart: { fx: 0.5, t: -5.5, col: PINK }, stars: 0, depth: 'pit',
      isles: [{ fx: 0.25, b: 5, s: 0.95, v: 0, prop: 'piston' }, { fx: 0.7, b: 8, s: 0.8, v: 1, prop: null }, { fx: 0.45, t: -3.2, s: 0.55, v: 2, prop: null }] } };
  const LAND_OF = {}; for (const k in LANDS) LAND_OF[LANDS[k].gap] = k;

  /* ======================= the pictures ======================= */
  const CACHE = new Map();
  const keep = (key, f) => { let s = CACHE.get(key); if (s) return s; const t0 = now(); s = f(); if (s) { CACHE.set(key, s); STATS.painted++; STATS.paintMs += now() - t0; } return s; };
  // the skyline behind the land's top edge, per tiles wide (it repeats), h tall, in its style:
  //   wreck: the broken hull: jagged plates and torn towers, a violet rim along every top edge, rows of lit ports, plate seams
  //   hulk:  the engine's body beyond: great rounded hull sections, faint seams
  //   vault / vault2: the vault's far wall: pipe stacks (round, lit down one side), gantries across them, rows of lamps, tanks
  //   flesh / flesh2: flesh grown over the engine: soft columns and folds, chrome pistons in them, glowing nodes
  function rangeStrip(land, which, P) { const L = LANDS[land], R0 = L[which], per = L.per; return keep(`range|${land}|${which}|${P}`, () => {
    const W = Math.round(per * P), H = Math.round(R0.h * P), cv = mkc(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, lit = hex(R0.lit), sh = hex(R0.sh), rim = hex(R0.rim), hz = hex(R0.haze), sty = R0.style, LC = R0.lights.map(hex);
    const ridge = new Float32Array(W + 1), wall = /vault/.test(sty) || /flesh/.test(sty);
    for (let x = 0; x <= W; x++) { const u = x / P; let r;
      if (sty === 'wreck') { const blk = Math.floor(u / 1.4), bh = hh(md(blk, Math.round(per / 1.4)), 1, R0.seed), tower = bh > 0.72 ? 0.25 + 0.25 * hh(blk, 2, R0.seed) : 0, tear = ss(0.0, 0.25, md(u, 1.4) / 1.4) * (hh(blk, 3, R0.seed) > 0.5 ? 0.12 : -0.08);
        r = 0.2 + 0.45 * Math.pow(pf1(u / per * 5, 5, R0.seed), 1.2) + tower + tear + 0.05 * Math.max(0, pf1(u / per * 41, 41, R0.seed + 9) - 0.5); }
      else if (sty === 'hulk') r = 0.35 + 0.4 * Math.sqrt(Math.max(0, Math.sin(md(u, 12) / 12 * Math.PI))) * (0.7 + 0.3 * pn1(Math.floor(u / 12), 3, R0.seed)) + 0.08 * pf1(u / per * 13, 13, R0.seed + 3);
      else r = 0.88 + 0.1 * pf1(u / per * 7, 7, R0.seed);
      ridge[x] = H * clamp(r, 0.05, 0.98); }
    for (let x = 0; x < W; x++) { const top = H - ridge[x], u = x / P;
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const dz = (y - top) / P, k = (y - top) / Math.max(1, H - top), zz = (H - y) / P; let r, g, b;
        if (sty === 'wreck' || sty === 'hulk') { const sl = (ridge[Math.min(W, x + 2)] - ridge[Math.max(0, x - 2)]) / 4, face = ss(-0.3, 0.3, sl * 1.5 + 0.4 * (pn1(u * 3, Math.round(per * 3), R0.seed + 11) - 0.5));
          const seam = Math.abs(md(zz, 0.42) - 0.21) > 0.19 ? 0.55 : 1, vseam = Math.abs(md(u + (Math.floor(zz / 0.42) % 2) * 0.6, 1.2) - 0.6) > 0.57 ? 0.7 : 1;
          r = lerp(sh[0], lit[0], face * 0.6) * seam * vseam; g = lerp(sh[1], lit[1], face * 0.6) * seam * vseam; b = lerp(sh[2], lit[2], face * 0.6) * seam * vseam;
          const cr = Math.exp(-dz * dz / 0.006) * (0.5 + 0.5 * face); r = lerp(r, rim[0], cr * 0.85); g = lerp(g, rim[1], cr * 0.85); b = lerp(b, rim[2], cr * 0.85);
          if (sty === 'wreck' && dz > 0.25 && k < 0.8) { const gx = Math.floor(u / 0.3), gy = Math.floor(zz / 0.42), on = hh(gx, gy, R0.seed + 21) < 0.06, fx = md(u, 0.3) / 0.3, fy = md(zz, 0.42) / 0.42; if (on && fx > 0.25 && fx < 0.75 && fy > 0.35 && fy < 0.6) { const L2 = LC[Math.floor(hh(gx, gy, R0.seed + 22) * LC.length)]; r = L2[0]; g = L2[1]; b = L2[2]; } } }
        else if (/vault/.test(sty)) { const pw = sty === 'vault' ? 0.9 : 1.3, pu = md(u, pw) / pw, pipeK = Math.abs(pu - 0.5) * 2, isPipe = pipeK < 0.62, ang = isPipe ? Math.sqrt(1 - Math.pow(pipeK / 0.62, 2)) : 0, gant = Math.abs(md(zz, 1.6) - 0.8) > 0.74, tank = hh(Math.floor(u / (pw * 3)), 4, R0.seed) > 0.7 && md(zz, 1.6) > 0.25 && md(zz, 1.6) < 1.3 && Math.abs(md(u, pw * 3) - pw * 1.5) < pw * 0.9;
          let s0 = isPipe ? 0.35 + 0.65 * ang * (pu < 0.5 ? 1 : 0.55) : 0.15; r = lerp(sh[0], lit[0], s0); g = lerp(sh[1], lit[1], s0); b = lerp(sh[2], lit[2], s0);
          if (isPipe && Math.abs(md(zz, 0.55) - 0.27) > 0.25) { r *= 0.6; g *= 0.6; b *= 0.6; }
          if (tank) { const tu = (md(u, pw * 3) - pw * 1.5) / (pw * 0.9), tk = 0.45 + 0.55 * Math.sqrt(Math.max(0, 1 - tu * tu)); r = lerp(r, 40, 0.7) * 0 + 30 * tk; g = 150 * tk + 40; b = 140 * tk + 40; }
          if (gant) { r = lerp(sh[0], lit[0], 0.7); g = lerp(sh[1], lit[1], 0.7); b = lerp(sh[2], lit[2], 0.7); if (Math.abs(md(zz, 1.6) - 0.8) > 0.785) { r = rim[0] * 0.6; g = rim[1] * 0.6; b = rim[2] * 0.6; } }
          if (!gant && Math.abs(md(zz, 1.6) - 0.8) > 0.66 && Math.abs(md(u, 0.6) - 0.3) < 0.06) { const L2 = LC[Math.floor(hh(Math.floor(u / 0.6), Math.floor(zz / 1.6), R0.seed + 5) * LC.length)]; r = L2[0]; g = L2[1]; b = L2[2]; } }
        else { const fw = sty === 'flesh' ? 1.1 : 1.6, fu = md(u + 0.2 * Math.sin(zz * 1.3 + Math.floor(u / fw)), fw) / fw, col2 = Math.sin(fu * Math.PI), piston = sty === 'flesh' && hh(Math.floor(u / fw), 6, R0.seed) > 0.62 && Math.abs(fu - 0.5) < 0.12 && md(zz, 2.2) > 0.4;
          let s0 = 0.25 + 0.75 * Math.pow(col2, 0.8) * (fu < 0.5 ? 1 : 0.7); r = lerp(sh[0], lit[0], s0); g = lerp(sh[1], lit[1], s0); b = lerp(sh[2], lit[2], s0);
          const fold = Math.pow(Math.abs(Math.sin(zz * 3.1 + fu * 2 + pn1(u * 2, Math.round(per * 2), R0.seed) * 3)), 6); r *= 1 - 0.35 * fold; g *= 1 - 0.35 * fold; b *= 1 - 0.35 * fold;
          if (piston) { const pk = 1 - Math.abs(fu - 0.5) / 0.12; r = 90 + 120 * pk; g = 90 + 110 * pk; b = 110 + 120 * pk; }
          const node = hh(Math.floor(u / 0.5), Math.floor(zz / 0.7), R0.seed + 8) < 0.07 && Math.hypot(md(u, 0.5) - 0.25, (md(zz, 0.7) - 0.35) * 0.8) < 0.08; if (node) { const L2 = LC[Math.floor(hh(Math.floor(u / 0.5), Math.floor(zz / 0.7), R0.seed + 9) * LC.length)]; r = L2[0]; g = L2[1]; b = L2[2]; } }
        const hzk = ss(0.4, 1, k) * (wall ? 0.65 : 0.55); r = lerp(r, hz[0], hzk); g = lerp(g, hz[1], hzk); b = lerp(b, hz[2], hzk);
        const i = (y * W + x) * 4, aa = y < top + 1 ? clamp(y + 1 - top, 0, 1) : 1; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255 * aa; } }
    c.putImageData(im, 0, 0);
    // the wreck's ribs and spars arching out of the skyline (the near one)
    if (sty === 'wreck') { const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(R0.seed * 7 + 3); c.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const x = (0.08 + i * 0.16 + R() * 0.05) * W, top = H - ridge[Math.round(x)], hgt = P * (1.2 + R() * 1.4), lean = (R() - 0.5) * P * 2.2, wd = P * (0.18 + R() * 0.1);
        c.strokeStyle = R0.sh; c.lineWidth = wd; c.beginPath(); c.moveTo(x - P * 0.4, top + P * 0.3); c.bezierCurveTo(x - P * 0.5, top - hgt * 0.7, x + lean, top - hgt * 1.1, x + lean + P * 1.1, top - hgt * 0.8); c.stroke();
        c.strokeStyle = R0.rim; c.globalAlpha = 0.55; c.lineWidth = Math.max(1, P * 0.035); c.beginPath(); c.moveTo(x - P * 0.4 - wd * 0.35, top + P * 0.2); c.bezierCurveTo(x - P * 0.5 - wd * 0.35, top - hgt * 0.7 - wd * 0.3, x + lean, top - hgt * 1.1 - wd * 0.4, x + lean + P * 1.1, top - hgt * 0.8 - wd * 0.4); c.stroke(); c.globalAlpha = 1; } }
    return { cv, P, W, H }; }); }
  // the depth far below: the void's nebula (billows lit violet on their rims), the coolant lake (bright bands, ripples), the pit
  // (tangled pipes and cables, lit from beneath)
  function seaStrip(land, P) { const L = LANDS[land], per = L.per; return keep(`sea|${land}|${P}`, () => {
    const W = Math.round(per * P), H = Math.round(6 * P), cv = mkc(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, hi = hex(L.seaHi), mid = hex(L.sea), sh = hex(L.seaSh);
    for (let x = 0; x < W; x++) { const u = x / P, top = P * (L.depth === 'coolant' ? 0.35 + 0.15 * pf1(u / per * 9, 9, 41) : 0.6 + 1.1 * pf1(u / per * 9, 9, 41) + 0.35 * pn1(u / per * 31, 31, 43));
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const dz = (y - top) / P; let k;
        if (L.depth === 'coolant') { const band = Math.pow(Math.abs(Math.sin(dz * 7 + pvn(u * 1.3, dz * 2, Math.round(per * 1.3), 45) * 3)), 6), rip = pvn(u * 3, dz * 6, Math.round(per * 3), 47); k = clamp(0.55 + 0.35 * band + 0.15 * (rip - 0.5) - dz * 0.06 + ss(0.3, 0, dz) * 0.3, 0, 1); }
        else if (L.depth === 'pit') { const pipe = Math.pow(Math.abs(Math.sin(dz * 5 + pvn(u * 0.8, dz, Math.round(per * 0.8), 49) * 4)), 0.5), gap = ss(0.15, 0.0, Math.abs(Math.sin(dz * 5 + pvn(u * 0.8, dz, Math.round(per * 0.8), 49) * 4))); k = clamp(0.2 + 0.35 * pipe * (1 - dz * 0.12) + 0.5 * gap * (0.5 + 0.5 * pvn(u * 2, dz, Math.round(per * 2), 51)), 0, 1); }
        else { const bil = pvn(u * 1.3, dz * 1.6, Math.round(per * 1.3), 45), rim = ss(0.5, 0.0, dz) * (0.6 + 0.4 * bil), fold = ss(0.45, 0.75, pvn(u * 2.6, dz * 2.2, Math.round(per * 2.6), 47)); k = clamp(rim * 0.8 + (1 - fold) * 0.25 - dz * 0.06, 0, 1); }
        const i = (y * W + x) * 4; d[i] = k > 0.5 ? lerp(mid[0], hi[0], (k - 0.5) * 2) : lerp(sh[0], mid[0], k * 2); d[i + 1] = k > 0.5 ? lerp(mid[1], hi[1], (k - 0.5) * 2) : lerp(sh[1], mid[1], k * 2); d[i + 2] = k > 0.5 ? lerp(mid[2], hi[2], (k - 0.5) * 2) : lerp(sh[2], mid[2], k * 2); d[i + 3] = 255 * clamp(y + 1 - top, 0, 1) * (1 - ss(4.5, 6, dz + top / P)); } }
    c.putImageData(im, 0, 0); return { cv, P, W, H }; }); }
  // the gulf's floor seen from above, a tile of it (wrapping, fixed in the world): the coolant lake (deep teal, a web of bright
  // caustics, ripples, foam where it laps) or the heart's pit (pipes and nerve cables crossing in tangles, lit from beneath)
  function depthTile(land, P) { const L = LANDS[land], N = 6; return keep(`depth|${land}|${P}`, () => { const W = Math.round(N * P), cv = mkc(W, W), c = cv.getContext('2d'), im = c.createImageData(W, W), d = im.data, hi = hex(L.seaHi), mid = hex(L.sea), sh = hex(L.seaSh);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const u = x / P, v = y / P; let k;
      if (L.depth === 'coolant') { const w1 = pvn(u * 1.2 + pvn(u * 0.5, v * 0.5, 3, 61) * 2, v * 1.2, N * 1.2, 63), cs = Math.abs(pvn(u * 2.2, v * 2.2 + w1 * 1.5, Math.round(N * 2.2), 65) - 0.5), web = ss(0.06, 0.0, cs), rip = Math.pow(Math.abs(Math.sin((u * 0.8 + v * 2.3 + w1 * 3) * Math.PI)), 12); k = clamp(0.3 + 0.25 * w1 + 0.55 * web + 0.15 * rip, 0, 1); }
      else { const pp = pvn(u * 0.7, v * 0.7, Math.round(N * 0.7), 71), pipe = Math.abs(Math.sin((v * 2.2 + pp * 2.5) * Math.PI)), pipe2 = Math.abs(Math.sin((u * 1.6 - v * 0.4 + pvn(u, v, N, 73) * 2) * Math.PI)), top2 = Math.max(Math.pow(pipe, 0.6) * (pvn(u * 3, v * 3, N * 3, 75) > 0.35 ? 1 : 0.5), Math.pow(pipe2, 0.7) * 0.8), gapL = ss(0.2, 0.0, Math.min(pipe, pipe2)); k = clamp(0.12 + 0.4 * top2 + 0.55 * gapL * pvn(u * 1.5, v * 1.5, Math.round(N * 1.5), 77), 0, 1); }
      const i = (y * W + x) * 4; d[i] = k > 0.5 ? lerp(mid[0], hi[0], (k - 0.5) * 2) : lerp(sh[0], mid[0], k * 2); d[i + 1] = k > 0.5 ? lerp(mid[1], hi[1], (k - 0.5) * 2) : lerp(sh[1], mid[1], k * 2); d[i + 2] = k > 0.5 ? lerp(mid[2], hi[2], (k - 0.5) * 2) : lerp(sh[2], mid[2], k * 2); d[i + 3] = 255; }
    c.putImageData(im, 0, 0); return { cv, S: W, P }; }); }
  function starTile(k) { return keep(`stars|${k}`, () => { const S = Math.round(256 * k), cv = mkc(S, S), c = cv.getContext('2d'), R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(1777);
    for (let i = 0; i < 120; i++) { const x = R() * S, y = R() * S, br = R(), r = (br > 0.96 ? 1.3 : br > 0.8 ? 0.8 : 0.5) * k, vi = R() < 0.3; c.fillStyle = vi ? `rgba(220,170,255,${0.25 + br * 0.6})` : `rgba(${225 + Math.round(R() * 30)},${220 + Math.round(R() * 30)},255,${0.2 + br * 0.6})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      if (br > 0.97) { c.strokeStyle = 'rgba(230,200,255,.35)'; c.lineWidth = 0.6 * k; c.beginPath(); c.moveTo(x - 4 * k, y); c.lineTo(x + 4 * k, y); c.moveTo(x, y - 4 * k); c.lineTo(x, y + 4 * k); c.stroke(); } }
    return { cv, S }; }); }
  // a chunk in the gulf (the kit): wreck: a slab of torn hull, jagged plates and girders hanging under it, cables trailing; cool: a
  // gantry platform on long legs fading into the coolant; heart: a lump of flesh-grown hull, tendrils hanging from it
  function isle(land, v, P) { const A = HAS_W && window.YUG_PROPS, B = HAS_W && window.BELPROPS; if (!A || !B || !B.kit) return null; const L = LANDS[land].L;
    return keep(`isle|${land}|${v}|${P}`, () => { const K = B.kit, X = A.kitx, w = [1.7, 1.25, 1.0][v % 3], S = K.surface(-w - 0.5, -0.9, w + 0.5, L === 'cool' ? 5.2 : 3.6, P), sd = 300 + v * 17;
      try { X.lit(K, L, () => { const R = K.R1(sd);
          if (L === 'cool') { for (const sx of [-0.7, 0.7]) K.tube(S, [[sx * w, 0.1], [sx * w * 0.9, 5.0]], 0.08, 0.07, (t, s2) => { X.darkM(K, t * 8, s2, sd); K.M.ao *= 1 - 0.6 * t; }); S.unlock();
            for (let i = 1; i < 6; i++) { const y = i * 0.8; K.tube(S, [[-0.7 * w, y], [0.7 * w * 0.95, y + 0.6]], 0.03, 0.03, (t, s2) => X.darkM(K, t * 4, s2, sd)); } S.unlock();
            K.rbox(S, 0, 0.12, w, 0.4, 0, 0.22, 0.04, (f, u, vv) => { X.hullT(K, u * 2, vv * 2, sd, { tone: 1.1, paint: 0.5, pc: [0.06, 0.12, 0.14] }); if (f === 't' && Math.abs(((u * 4) % 1 + 1) % 1 - 0.5) > 0.45) K.M.ao *= 0.6; }); S.unlock();
            for (const sx of [-1, 1]) K.tube(S, [[sx * w * 0.95, -0.2], [sx * w * 0.95, -0.7]], 0.025, 0.025, (t, s2) => X.darkM(K, t, s2, sd)); K.tube(S, [[-w * 0.95, -0.68], [w * 0.95, -0.68]], 0.025, 0.025, (t, s2) => X.darkM(K, t, s2, sd)); S.unlock();
            const c = S.c; c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, 2.5, 0, 5.2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(-w - 0.5, 2.5, w * 2 + 1, 2.8); c.restore(); }
          else { const heart = L === 'heart', cones = []; for (let i = 0; i < 7; i++) { const x = (i / 6 - 0.5) * w * 1.6 + (R() - 0.5) * 0.2, len = (1.0 - Math.abs(i / 6 - 0.5) * 1.4) * (1.4 + R() * 1.0) * (w / 1.7) + 0.3; cones.push([x, len]); }
            cones.sort((a, b) => a[1] - b[1]);
            for (const [x, len] of cones) X.prism(K, S, x, 0.05, 0.22 * w / 1.2, 0.12 * w / 1.2, len * 0.6, len * 0.4, Math.PI + (R() - 0.5) * 0.3, (f, q, wt) => { if (heart) X.fleshM(K, q * 2 + x, wt * 3, sd, { glow: 0.3 }); else { X.hullM(K, q + x * 3, wt * 3, sd + x * 9, { burn: 0.6, tone: f < 0 ? 1.1 : 0.8 }); if (Math.abs(Math.abs(q) - 0.5) < 0.05) K.M.rg = 0.12; } }, { flat: heart ? 0 : 0.5 });
            S.unlock();
            for (let i = 0; i < 3; i++) { const x = (R() - 0.5) * w * 1.4, pts = []; for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push([x + Math.sin(u * 3 + i) * 0.15, 0.1 + u * (1.2 + R() * 0.8)]); } K.tube(S, pts, 0.035, 0.02, (t, s2) => heart ? X.fleshM(K, t * 4, s2, sd + i, { glow: 0.5 }) : X.rubberM(K, t * 4, s2, sd + i)); } S.unlock();
            X.lump(K, S, 0, -0.08, w, 0.3, { amp: 0.14, fr: 2.6, sd, bump: 0.35, flat: 0.2, mat: (dx, dy, ao, e, nz, wx, wy) => { if (heart) { if (dy < 0.2) X.fleshM(K, wx * 2, wy * 2, sd + 3, { glow: 0.25 }); else X.hullM(K, wx * 2, wy * 2, sd, { burn: 0.4 }); } else { X.hullM(K, wx * 1.5, wy * 1.5, sd, { burn: 0.5 * ss(0.2, 0.8, dy) + 0.2, paint: 0.4 }); if (e > 0.85) K.M.rg = 0.15; } } }); S.unlock(); }
          K.ink(S, X.INK[L], 0.35); }); }
      catch (e) { if (typeof console !== 'undefined') console.warn('YUG_SKY isle', e); S.cv.width = S.cv.height = 1; return null; }
      const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1; return { cv, ax: S.ax, ay: S.ay, P }; }); }
  const LADDER = [12, 18, 24, 32, 44, 60];
  const pP = want => LADDER.find(q => q >= want) || LADDER[LADDER.length - 1];
  const sP = Tk => Math.min(60, pP(Tk * 0.55));

  /* ======================= the view ======================= */
  let LIVE = null;
  function view(X, land) { const T = X.Tz(), L = LIVE; return { W: X.W(), H: X.H(), T, sx: X.sx, sy: X.sy, t: X.g ? X.g.t : now() / 1000, land, top: L ? L.top : X.me.y - 8, bot: L ? L.bot : X.me.y + 8, k: 1 }; }
  function each(V, per, fx, r, f) { const camX = (V.W / 2 - V.sx(0)) / V.T, lo = camX - V.W / 2 / V.T - r, hi = camX + V.W / 2 / V.T + r;
    for (let n = Math.floor((lo - fx * per) / per); n <= Math.ceil((hi - fx * per) / per); n++) { const xw = fx * per + n * per; if (xw < lo || xw > hi) continue; f(xw, n); } }
  function blitPart(c, cv, x, y, w, h, W, H) { const a0 = Math.max(0, -x / w), a1 = Math.min(1, (W - x) / w), b0 = Math.max(0, -y / h), b1 = Math.min(1, (H - y) / h); if (a1 <= a0 || b1 <= b0) return;
    c.drawImage(cv, a0 * cv.width, b0 * cv.height, (a1 - a0) * cv.width, (b1 - b0) * cv.height, x + a0 * w, y + b0 * h, (a1 - a0) * w, (b1 - b0) * h); }
  const gpuF = () => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__YSKY_GL === 0)) return null; const F = HAS_W && window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  /* v537 YS (the user: "mechanical futuristic sci-fi inspired level, take inspiration from Aliens, Predators, Terminator, Cyberpunk
     ... polish up the background too so it's higher in quality. With thunder and lightning effects in mind ... twisting metal
     plates, metallic spikes and dark giant mechanical armour suits as props and in background. Render them all on gpu"): two far
     fields in parallax behind the floating wrecks, each a square of the void that wraps both ways, painted once per land and
     sharpness: the far one (a quarter of the camera's speed) giant dark armour suits adrift (a horned helm with its visor slit,
     spiked pauldrons, a reactor in the chest, long spikes off the back, arms hung down to claws or a cannon, the legs lost in the
     haze), chunks of a cyberpunk megacity torn loose (towers on a jagged underside of torn plates and spikes, window grids, neon
     signs and billboards, cables slung between them) and a derelict ship's ribbed crescent; the near one (half the camera's speed)
     twisted plates, spike clusters and girders adrift, cables trailing. Each a dark metal silhouette rimmed in the land's light.
     Their lights (visors, reactors, joints, neon signs, beacons, searchlights) are the GPU's, their places kept with the picture;
     the storm over all of it (clouds, forked lightning, the sky's flash, rain) is the GPU's too (stormLight) */
  const FARC = { wreckfield: { body: '#0C0918', mid: '#17122B', hi: '#2C2450', rim: '#A88CFF', neon: ['#7CFF9A', '#C452FF', '#9CFFE0'], visor: '#7CFF6A', win: '#B8FFD8', cloud: '#1A1232', bolt: '#D8C8FF', rain: '#B8A8FF', far: 0.72, near: 0.92, suits: 2, towers: 1, ship: 1 },
    coolant: { body: '#06121B', mid: '#0D2131', hi: '#1A3A56', rim: '#6FF4FF', neon: ['#5FF2FF', '#FF4FD8', '#FFE066'], visor: '#5FF2FF', win: '#FFD88A', cloud: '#0C1C2C', bolt: '#C8F6FF', rain: '#9FE8FF', far: 0.72, near: 0.92, suits: 1, towers: 3, ship: 0 },
    engineheart: { body: '#12080C', mid: '#221115', hi: '#40232A', rim: '#FF9A6A', neon: ['#FF5A3C', '#FFB23F', '#FF6FB0'], visor: '#FF2A1A', win: '#FFB070', cloud: '#22101A', bolt: '#FFDCC8', rain: '#FFC0A8', far: 0.72, near: 0.92, suits: 3, towers: 1, ship: 0 } };
  /* v539 YB (the user, 2026-12-15: "Polish up the mechs in the background, I want more dark, realistic giant remnants of creatures in
     the background like in the concept arts"): a third field, the deepest (a seventh of the camera's speed), of colossal dead
     things adrift in the haze, each its own design: a fossil skull with two pairs of horns swept back, three sockets in a row, tusks and a
     split jaw, cables grown into it; a spine and tail arching through the haze, vertebra by vertebra, a dorsal blade on each; a rib
     cage hung off a length of spine; a giant seated on a throne of machinery, head bowed under a crown of spines, half its body
     ribbed pipework, one arm lost to a bundle of cables; clutches of domed pods, veined. Dark, lit from above by a cold light (the
     land's own: green-teal in the Torn Hull, teal in the Vaults, ember in the Heart), sunk into fog toward their feet; shafts of
     light falling through the haze on them and slow banks of haze drifting across (GPU: rbeam, smoke). The far field keeps fewer
     armour suits (the wrecks now tangled with remains: pods and bones there too). window.__YREM = 0: none of it (the fields as
     before); st.lowFx: no rays or haze */
  const REMC = { wreckfield: { body: '#05050B', mid: '#100F1B', hi: '#2A2C40', rim: '#9FEAD2', fog: '#130C25', fogA: 0.82, vein: '#7CFF9A', ray: '#A8FFE4', alpha: 0.9 },
    coolant: { body: '#03070C', mid: '#09131D', hi: '#1E3446', rim: '#8ADFFF', fog: '#071620', fogA: 0.84, vein: '#5FF2FF', ray: '#BDF4FF', alpha: 0.9 },
    engineheart: { body: '#080406', mid: '#170B10', hi: '#3A1E24', rim: '#FF9C74', fog: '#190A18', fogA: 0.84, vein: '#FF5A3C', ray: '#FFCBA6', alpha: 0.9 } };
  const remOn = () => !(HAS_W && window.__YREM === 0);
  const FAR = { deep: { f: 0.14, z: 0.55, S: 84, cap: 56 }, far: { f: 0.26, z: 0.7, S: 60, cap: 40 }, near: { f: 0.5, z: 0.9, S: 36, cap: 30 } };   /* (wide squares, so a suit comes round again only every few screens) */
  function farTile(land, layer, P) { const C = FARC[land], Ly = FAR[layer], S = Ly.S, RM = remOn(); return keep(`far|${land}|${layer}|${P}|${RM ? 1 : 0}`, () => {
    const cv = mkc(S * P, S * P), g = cv.getContext('2d'), R = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)((land.length * 131 + (layer === 'far' ? 7 : layer === 'deep' ? 11 : 3)) * 977 + 13), out = { cv, P, S, eyes: [], cores: [], joints: [], signs: [], beacons: [], beams: [], rays: [], veins: [] };
    g.scale(P, P);
    const wrap = (x, y, r, f) => { for (const dy of [-S, 0, S]) for (const dx of [-S, 0, S]) { const X = x + dx, Y = y + dy; if (X + r < 0 || X - r > S || Y + r < 0 || Y - r > S) continue; f(X, Y); } };
    // (a piece painted once on its own canvas, w x h tiles, its origin at (ax, ay), then laid into the square at each wrap)
    const piece = (w, h, ax, ay, draw) => { const pc = mkc(w * P, h * P), q = pc.getContext('2d'); q.scale(P, P); q.save(); q.translate(ax, ay); q.lineJoin = 'miter'; q.lineCap = 'butt'; draw(q); q.restore(); return pc; };
    const lay = (pc, x, y, ax, ay, w, h) => wrap(x - ax + w / 2, y - ay + h / 2, Math.max(w, h) / 2 + 1, (X, Y) => g.drawImage(pc, X - w / 2, Y - h / 2, w, h));
    const path = (q, pts) => { q.beginPath(); pts.forEach(([a, b], k) => k ? q.lineTo(a, b) : q.moveTo(a, b)); q.closePath(); };
    // (a plate of dark metal: lit from the upper left down to the body's shade, a cold rim along its edge)
    const plate = (q, pts, rw, ra) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b] of pts) { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a); y1 = Math.max(y1, b); }
      const gr = q.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, C.hi); gr.addColorStop(0.42, C.mid); gr.addColorStop(1, C.body); q.fillStyle = gr; path(q, pts); q.fill();
      q.strokeStyle = C.rim; q.globalAlpha = ra == null ? 0.32 : ra; q.lineWidth = rw || 0.08; q.stroke(); q.globalAlpha = 1; };
    const seam = (q, a, b, c2, d, w) => { q.strokeStyle = 'rgba(0,0,0,.5)'; q.lineWidth = w || 0.07; q.beginPath(); q.moveTo(a, b); q.lineTo(c2, d); q.stroke(); };
    const spikeT = (q, bx, by, ang, L, w) => { const ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca; plate(q, [[bx + nx * w, by + ny * w], [bx + ca * L, by + sa * L], [bx - nx * w, by - ny * w]], 0.05, 0.45); };
    /* a giant armour suit (local units, about 27 tall; sz tiles a unit, dir its facing, tilt its lean): drawn back to front */
    const suit = (x, y, sz, dir, tilt) => { const W2 = 22 * sz, H2 = 30 * sz, ax = W2 / 2, ay = 15 * sz, ca = Math.cos(tilt), sa = Math.sin(tilt), tf = (lx, ly) => [x + (ca * lx * dir - sa * ly) * sz, y + (sa * lx * dir + ca * ly) * sz];
      const pc = piece(W2, H2, ax, ay, q => { q.rotate(tilt); q.scale(sz * dir, sz);
        for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 - 0.9 + i * 0.45 + (R() - 0.5) * 0.1; spikeT(q, (i - 2) * 1.1, -6.4, a, 4.2 + R() * 3.2 - Math.abs(i - 2) * 0.6, 0.32); }   // (long spikes off its back)
        for (const s of [-1, 1]) {   // (legs: thigh, knee, shin, lost in the haze)
          plate(q, [[s * 0.6, 1.6], [s * 3.3, 1.4], [s * 3.7, 6.6], [s * 3.0, 7.6], [s * 1.4, 7.6], [s * 1.0, 6.8]].map(([a, b]) => [a, b]));
          plate(q, [[s * 1.1, 8.2], [s * 3.4, 8.1], [s * 3.7, 13.5], [s * 0.8, 13.5]]); seam(q, s * 1.2, 10, s * 3.5, 9.8); }
        plate(q, [[-3.4, -0.4], [3.4, -0.4], [2.8, 2.2], [-2.8, 2.2]]); for (let k = 0; k < 3; k++) seam(q, -2.9 + k * 0.2, 0.3 + k * 0.6, 2.9 - k * 0.2, 0.3 + k * 0.6, 0.06);   // (the waist's segments)
        plate(q, [[-4.6, -7.2], [4.6, -7.2], [5.3, -4.7], [3.6, -0.2], [-3.6, -0.2], [-5.3, -4.7]], 0.1, 0.4); seam(q, 0, -7.0, 0, -0.4, 0.09); seam(q, -4.9, -4.6, 4.9, -4.6, 0.06); seam(q, -3.9, -2.2, 3.9, -2.2, 0.06);   // (the chest)
        q.fillStyle = C.body; q.beginPath(); q.arc(0, -4.6, 1.05, 0, TAU); q.fill(); q.strokeStyle = C.rim; q.globalAlpha = 0.4; q.lineWidth = 0.1; q.stroke(); q.globalAlpha = 1;   // (the reactor's housing)
        for (const s of [-1, 1]) {   // (arms: upper arm, elbow, forearm, then claws (left) or a cannon (right))
          plate(q, [[s * 6.2, -4.6], [s * 8.4, -4.4], [s * 8.6, 1.0], [s * 6.6, 1.2]]);
          q.fillStyle = C.body; q.beginPath(); q.arc(s * 7.6, 1.6, 1.05, 0, TAU); q.fill();
          plate(q, [[s * 6.2, 2.2], [s * 9.0, 2.0], [s * 9.4, 7.4], [s * 6.4, 7.6]]); seam(q, s * 6.3, 4.4, s * 9.2, 4.2);
          spikeT(q, s * 9.2, 3.0, s > 0 ? -0.5 : Math.PI + 0.5, 2.2, 0.22); spikeT(q, s * 9.3, 4.8, s > 0 ? -0.2 : Math.PI + 0.2, 1.8, 0.2);   // (blades off the forearm)
          if (s < 0) for (let k = 0; k < 3; k++) spikeT(q, -6.8 - k * 0.9, 7.5, Math.PI / 2 + (k - 1) * 0.18, 2.4 - Math.abs(k - 1) * 0.5, 0.28);
          else { plate(q, [[6.6, 7.4], [8.9, 7.4], [8.6, 11.6], [6.9, 11.6]]); seam(q, 7.75, 7.6, 7.75, 11.4, 0.12); } }
        for (const s of [-1, 1]) {   // (pauldrons, stacked plates, spikes up off them)
          for (let k = 2; k >= 0; k--) plate(q, [[s * (4.0 + k * 0.4), -7.8 + k * 1.1], [s * (8.8 + k * 0.5), -6.9 + k * 1.2], [s * (9.2 + k * 0.4), -4.0 + k * 1.1], [s * (5.4 + k * 0.3), -4.6 + k * 1.1]], 0.08, 0.36 - k * 0.08);
          for (let k = 0; k < 3; k++) spikeT(q, s * (5.6 + k * 1.3), -7.7 + k * 0.35, -Math.PI / 2 + s * (0.25 + k * 0.22), 1.9 + (2 - k) * 0.6, 0.26); }
        plate(q, [[-1.3, -8.6], [1.3, -8.6], [1.2, -7.1], [-1.2, -7.1]]); seam(q, -0.6, -8.5, -0.6, -7.2, 0.1); seam(q, 0.6, -8.5, 0.6, -7.2, 0.1);   // (the neck's pistons)
        spikeT(q, 0, -12.6, -Math.PI / 2, 2.2, 0.38); for (const s of [-1, 1]) { spikeT(q, s * 2.2, -11.4, -Math.PI / 2 + s * 0.55, 2.6, 0.24); spikeT(q, s * 2.5, -10.2, s > 0 ? -0.15 : Math.PI + 0.15, 1.4, 0.16); }   // (the helm's crest and horns)
        plate(q, [[-2.2, -8.5], [-2.7, -10.6], [-1.7, -12.5], [0, -13.0], [1.7, -12.5], [2.7, -10.6], [2.2, -8.5], [0, -7.9]], 0.1, 0.45);
        q.fillStyle = '#05030A'; path(q, [[-2.0, -11.0], [2.0, -11.0], [1.5, -10.15], [-1.5, -10.15]]); q.fill();   // (the visor's slit)
        seam(q, 0, -12.9, 0, -11.1, 0.08); seam(q, -1.4, -9.6, 1.4, -9.6, 0.06);
        // (the legs lost in the haze)
        q.setTransform(P, 0, 0, P, 0, 0); q.globalCompositeOperation = 'destination-out'; const fg = q.createLinearGradient(0, ay + 6 * sz, 0, ay + 14 * sz); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)'); q.fillStyle = fg; q.fillRect(0, ay + 6 * sz, W2, H2); q.globalCompositeOperation = 'source-over'; });
      lay(pc, x, y, ax, ay, W2, H2);
      out.eyes.push([...tf(0, -10.58), sz, tilt]); out.cores.push([...tf(0, -4.6), sz]); for (const s of [-1, 1]) out.joints.push([...tf(s * 7.6, 1.6), sz], [...tf(s * 2.3, 7.85), sz]); };

    /* v540 ST (the user, 2026-12-15, on the far armour suits: "Rebuilt these mechs in the background, they're meant to be like very realistic
       statues/mechanical statues in the background"): the suits rebuilt as colossal mechanical statues standing in the haze, each its own
       design: the Warden (a faceless helm under a swept crest and two great curved horns, one snapped off; stacked pauldrons; both gauntlets
       resting on the pommel of a sword planted point down; a cloak of ribbed plates falling to a stepped plinth) and the Sentinel (hooded,
       its head bowed, a tall ringed staff in one hand, the other over its chest, folded vanes at its back). Each surface shaded as a solid
       (limbs and blades round, slabs lit from the upper left, a cold rim behind), carved grooves, cracks, rain streaks and grain, a cold
       light from above, the plinth sunk in fog. Only a faint ember in the eye slit and a dim rune on the chest light up: no joints */
    const statue = (x, y, sz, dir, v) => { const W2 = 26 * sz, H2 = 41 * sz, ax = W2 / 2, ay = 22 * sz, tf = (lx, ly) => [x + lx * dir * sz, y + ly * sz];
      const pc = piece(W2, H2, ax, ay, q => { q.scale(sz * dir, sz); MSTAT.paint(q, v, { hi: C.hi, body: C.body, mid: C.mid, rim: C.rim }, R, { plinth: true }); });
      lay(pc, x, y, ax, ay, W2, H2);
      out.eyes.push([...tf(0, -12.82 + (v === 1 ? 1.3 : 0)), sz * 0.45, 0]); out.cores.push([...tf(0, -6.5), sz * 0.7, 1]); };
    /* a chunk of the megacity torn loose: towers on a platform, its underside a jagged mass of torn plates and spikes */
    const city = (x, y, w) => { const W2 = w + 4, H2 = 26, ax = W2 / 2, ay = 18, nT = Math.max(3, Math.round(w / 2.4)), tw = [];
      const pc = piece(W2, H2, ax, ay, q => {
        const und = []; und.push([-w / 2, 0.6]); for (let x2 = -w / 2; x2 <= w / 2 + 0.01; x2 += 0.55) { const e = 1 - Math.abs(x2) / (w / 2), d = 0.8 + (2.6 + 3.2 * R()) * Math.pow(e, 0.7) + (R() < 0.12 ? 2.5 * R() * e : 0); und.push([x2 + 0.27, 0.6 + d]); und.push([x2 + 0.5, 0.6 + d * (0.55 + 0.25 * R())]); } und.push([w / 2, 0.6]);
        plate(q, und, 0.06, 0.25);
        for (let k = 0; k < 5; k++) { const sx = (R() - 0.5) * w * 0.8; spikeT(q, sx, 1.4 + R() * 1.2, Math.PI / 2 + (R() - 0.5) * 0.7, 2.2 + R() * 2.6, 0.18); }   // (spikes and girders torn out of its underside)
        for (let k = 0; k < 3; k++) { const sx = (R() - 0.5) * w * 0.7, L2 = 2 + R() * 3; q.strokeStyle = C.body; q.lineWidth = 0.07; q.beginPath(); q.moveTo(sx, 1.5); q.bezierCurveTo(sx + 0.4, 1.5 + L2 * 0.4, sx - 0.6, 1.5 + L2 * 0.7, sx + 0.2, 1.5 + L2); q.stroke(); }   // (cables hanging)
        let xx = -w / 2 + 0.4; for (let i = 0; i < nT && xx < w / 2 - 0.8; i++) { const bw = 1.1 + R() * 1.6, mid = 1 - Math.abs((xx + bw / 2) / (w / 2)), hT = 4 + (6 + 9 * R()) * (0.35 + 0.65 * mid); tw.push([xx, bw, hT]); xx += bw + 0.15 + R() * 0.5; }
        tw.sort((a, b) => a[2] - b[2]);
        for (const [x0, bw, hT] of tw) { const st = 0.62 + 0.2 * R(), top = -hT;
          plate(q, [[x0, 0.7], [x0, top * st], [x0 + bw * 0.15, top * st], [x0 + bw * 0.15, top], [x0 + bw * 0.85, top], [x0 + bw * 0.85, top * st], [x0 + bw, top * st], [x0 + bw, 0.7]], 0.05, 0.28);
          for (let yy = top + 0.4; yy < 0.3; yy += 0.36) for (let xw = x0 + 0.12; xw < x0 + bw - 0.15; xw += 0.26) { if (yy < top * st && (xw < x0 + bw * 0.15 || xw > x0 + bw * 0.82)) continue; const v = R(); if (v < 0.13) { q.fillStyle = C.win; q.globalAlpha = 0.35 + 0.4 * R(); q.fillRect(xw, yy, 0.13, 0.09); q.globalAlpha = 1; } }
          seam(q, x0 + bw * 0.5, top + 0.2, x0 + bw * 0.5, 0.6, 0.05);
          const an = x0 + bw * (0.3 + 0.4 * R()), aL = 1 + R() * 2.4; spikeT(q, an, top + 0.05, -Math.PI / 2, aL, 0.07); out.beacons.push([x - ax + ax + an, y + top - aL, R()]);
          if (R() < 0.55) { const vs = R() < 0.55, sw = vs ? 0.45 : Math.min(bw * 0.9, 2.2), shh = vs ? 1.6 + R() * 1.6 : 0.8 + R() * 0.5, sx = vs ? (R() < 0.5 ? x0 - sw * 0.3 : x0 + bw - sw * 0.7) : x0 + (bw - sw) / 2, sy = top * (0.2 + 0.5 * R()), ci = Math.floor(R() * C.neon.length);
            q.fillStyle = C.neon[ci]; q.globalAlpha = 0.5; q.fillRect(sx, sy, sw, shh); q.globalAlpha = 0.7; q.fillStyle = C.body; q.fillRect(sx + sw * 0.12, sy + shh * 0.1, sw * 0.76, shh * 0.8); q.globalAlpha = 1;
            out.signs.push([x + sx + sw / 2, y + sy + shh / 2, sw / 2, shh / 2, ci, vs ? 4 + Math.floor(R() * 3) : 2]); } }
        // (the platform's deck and its rim, cables slung between the towers)
        plate(q, [[-w / 2 - 0.3, 0.0], [w / 2 + 0.3, 0.0], [w / 2, 0.8], [-w / 2, 0.8]], 0.08, 0.5);
        for (let k = 0; k + 1 < tw.length; k++) { const A = tw[k], B = tw[k + 1], y0 = -Math.min(A[2], B[2]) * (0.3 + 0.4 * R()); q.strokeStyle = C.body; q.lineWidth = 0.05; q.beginPath(); q.moveTo(A[0] + A[1] / 2, y0); q.quadraticCurveTo((A[0] + B[0] + A[1] / 2 + B[1] / 2) / 2, y0 + 1.2, B[0] + B[1] / 2, y0 - 0.3); q.stroke(); }
        const tl = tw[tw.length - 1]; out.beams.push([x + tl[0] + tl[1] / 2, y - tl[2] - 0.2, R()]); });
      lay(pc, x, y, ax, ay, W2, H2); };
    /* a derelict ship's ribbed crescent (a horseshoe opening downward, ribs across it) */
    const ship = (x, y, Rx, Ry) => { const W2 = Rx * 2 + 3, H2 = Ry * 2 + 3, ax = W2 / 2, ay = Ry + 1.5;
      const pc = piece(W2, H2, ax, ay, q => { const o = [], ri = []; for (let k = 0; k <= 40; k++) { const th = Math.PI * (1.08 - k / 40 * 1.16); o.push([Math.cos(th) * Rx, -Math.sin(th) * Ry]); ri.push([Math.cos(th) * Rx * 0.66, -Math.sin(th) * Ry * 0.5 + Ry * 0.12]); }
        plate(q, o.concat(ri.reverse()), 0.12, 0.42); ri.reverse();
        for (let k = 1; k < 40; k += 2) { seam(q, o[k][0], o[k][1], ri[k][0], ri[k][1], 0.14); q.strokeStyle = C.rim; q.globalAlpha = 0.18; q.lineWidth = 0.06; q.beginPath(); q.moveTo(o[k][0] - 0.12, o[k][1]); q.lineTo(ri[k][0] - 0.12, ri[k][1]); q.stroke(); q.globalAlpha = 1; } });
      lay(pc, x, y, ax, ay, W2, H2); out.cores.push([x, y + Ry * 0.25, Rx * 0.12, 1]); };
    /* debris: a twisted plate (two faces about a curved crease), a spike cluster, a girder trailing a cable */
    const twist = (x, y, s) => { const W2 = 4 * s, ax = W2 / 2, ro = R() * TAU;
      const pc = piece(W2, W2, ax, ax, q => { q.rotate(ro); const L2 = 1.5 * s, w2 = 0.55 * s, tw2 = (R() - 0.5) * 0.9 * s;
        plate(q, [[-L2, -w2], [0, -w2 + tw2], [L2, -w2 * 0.6], [L2 * 0.9, 0], [0, tw2 * 0.4], [-L2 * 1.05, 0.1]], 0.05, 0.4);
        q.fillStyle = C.body; path(q, [[-L2 * 1.05, 0.1], [0, tw2 * 0.4], [L2 * 0.9, 0], [L2 * 0.8, w2 * 0.8], [0, w2 + tw2 * 0.5], [-L2 * 0.95, w2]]); q.fill();
        for (let k = 0; k < 5; k++) { q.fillStyle = C.rim; q.globalAlpha = 0.35; q.fillRect(-L2 * 0.8 + k * L2 * 0.4, -w2 * 0.7 + tw2 * 0.2, 0.06 * s, 0.06 * s); } q.globalAlpha = 1; });
      lay(pc, x, y, ax, ax, W2, W2); if (R() < 0.3) out.beacons.push([x, y, R()]); };
    const spikes = (x, y, s) => { const W2 = 7 * s, ax = W2 / 2;
      const pc = piece(W2, W2, ax, ax, q => { const n = 4 + Math.floor(R() * 4); for (let k = 0; k < n; k++) spikeT(q, 0, 0, R() * TAU, (1.4 + 1.6 * R()) * s, 0.2 * s); plate(q, [[-0.7 * s, -0.4 * s], [0.1 * s, -0.75 * s], [0.75 * s, -0.1 * s], [0.4 * s, 0.6 * s], [-0.5 * s, 0.5 * s]], 0.05, 0.4); });
      lay(pc, x, y, ax, ax, W2, W2); };
    const girder = (x, y, s) => { const W2 = 7 * s, ax = W2 / 2, ro = (R() - 0.5) * 1.6;
      const pc = piece(W2, W2, ax, ax, q => { q.rotate(ro); const L2 = 2.6 * s, w2 = 0.22 * s; plate(q, [[-L2, -w2], [L2, -w2], [L2 + 0.3 * s, w2 * 1.4], [-L2, w2]], 0.04, 0.4);
        q.strokeStyle = 'rgba(0,0,0,.55)'; q.lineWidth = 0.05 * s; q.beginPath(); for (let k = 0; k < 10; k++) { const a = -L2 + k * L2 * 0.2; q.moveTo(a, -w2); q.lineTo(a + L2 * 0.1, w2); q.lineTo(a + L2 * 0.2, -w2); } q.stroke();
        q.strokeStyle = C.body; q.lineWidth = 0.06 * s; q.beginPath(); q.moveTo(L2, 0); q.bezierCurveTo(L2 + 0.8 * s, 1.2 * s, L2 - 0.6 * s, 2.0 * s, L2 + 0.2 * s, 3.0 * s); q.stroke(); });
      lay(pc, x, y, ax, ax, W2, W2); };
    /* ---- v539 YB: the remains ---- */
    const K = REMC[land], KF = hex(K.fog), KR = hex(K.ray), mixA = (u, a) => `rgba(${Math.round(lerp(KF[0], KR[0], u))},${Math.round(lerp(KF[1], KR[1], u))},${Math.round(lerp(KF[2], KR[2], u))},${a.toFixed(3)})`;
    // (a smooth closed outline through the points: no straight cut edges on bone and grown hide; sharp: a plain polygon, for teeth and blades)
    const blob = (q, pts) => { const n = pts.length; q.beginPath(); const m = (i, j) => [(pts[i % n][0] + pts[j % n][0]) / 2, (pts[i % n][1] + pts[j % n][1]) / 2]; let [a, b] = m(n - 1, 0); q.moveTo(a, b);
      for (let i = 0; i < n; i++) { const [c2, d] = m(i, i + 1); q.quadraticCurveTo(pts[i][0], pts[i][1], c2, d); } q.closePath(); };
    const shade = (q, y0, y1, hiA) => { const gr = q.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, K.hi); gr.addColorStop(hiA || 0.28, K.mid); gr.addColorStop(1, K.body); return gr; };
    // (its rim: the shape filled with the rim's light, then the shaded shape over it moved a little down, so only a crescent of light along its upper edge stays)
    const mass = (q, pts, y0, y1, ra, sharp) => { const sh = () => sharp ? path(q, pts) : blob(q, pts); if (ra) { q.fillStyle = K.rim; q.globalAlpha = ra * 0.55; sh(); q.fill(); q.globalAlpha = 1; q.save(); sh(); q.clip(); q.translate(0.06, 0.26); }
      q.fillStyle = shade(q, y0, y1); sh(); q.fill(); if (ra) q.restore(); };
    // (a rounded mass lit from above, a cold rim on its upper edge)
    const orb = (q, x, y, rx, ry, rot, ra) => { q.save(); q.translate(x, y); q.rotate(rot || 0); const gr = q.createRadialGradient(-rx * 0.2, -ry * 0.55, 0, 0, 0, Math.max(rx, ry) * 1.1); gr.addColorStop(0, K.hi); gr.addColorStop(0.5, K.mid); gr.addColorStop(1, K.body);
      q.fillStyle = gr; q.beginPath(); q.ellipse(0, 0, rx, ry, 0, 0, TAU); q.fill(); if (ra) { q.strokeStyle = K.rim; q.globalAlpha = ra * 0.65; q.lineWidth = Math.max(0.05, ry * 0.08); q.beginPath(); q.ellipse(0, ry * 0.04, rx * 0.94, ry * 0.94, 0, Math.PI * 1.15, Math.PI * 1.85); q.stroke(); q.globalAlpha = 1; } q.restore(); };
    // (a bone or a cable along a curve, thick, lit along its upper side; taper: thinner at its far end)
    const limb = (q, pts, w, lit, taper) => { const n = 18, bz = (u, k) => { if (pts.length === 3) { const v = 1 - u; return v * v * pts[0][k] + 2 * v * u * pts[1][k] + u * u * pts[2][k]; } const v = 1 - u; return v * v * v * pts[0][k] + 3 * v * v * u * pts[1][k] + 3 * v * u * u * pts[2][k] + u * u * u * pts[3][k]; };
      const L = [], Rr = []; for (let i = 0; i <= n; i++) { const u = i / n, u2 = Math.min(1, u + 0.02), u1 = Math.max(0, u - 0.02), X = bz(u, 0), Y = bz(u, 1), a = Math.atan2(bz(u2, 1) - bz(u1, 1), bz(u2, 0) - bz(u1, 0)), ww = w * 0.5 * (1 - (taper || 0) * u);
        L.push([X - Math.sin(a) * ww, Y + Math.cos(a) * ww]); Rr.push([X + Math.sin(a) * ww, Y - Math.cos(a) * ww]); }
      const ys = L.concat(Rr).map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), up = L.map((p, i) => p[1] < Rr[i][1] ? p : Rr[i]); q.fillStyle = shade(q, y0 - 0.2, y1, 0.4); path(q, L.concat(Rr.slice().reverse())); q.fill();
      if (lit) { q.save(); q.clip(); q.strokeStyle = K.rim; q.globalAlpha = lit * 0.65; q.lineWidth = w * 0.16; q.beginPath(); up.forEach(([a, b], i) => i ? q.lineTo(a, b) : q.moveTo(a, b)); q.stroke(); q.restore(); } };
    // (a curved horn or tusk: a crescent from its root to its point)
    const horn = (q, x0, y0, x1, y1, bend, w, ra) => { const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend, nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny) || 1, ox = nx / l * w, oy = ny / l * w;
      q.fillStyle = shade(q, Math.min(y0, y1), Math.max(y0, y1) + 0.5, 0.35); q.beginPath(); q.moveTo(x0 + ox, y0 + oy); q.quadraticCurveTo(mx + ox * 0.6, my + oy * 0.6, x1, y1); q.quadraticCurveTo(mx - ox * 0.6, my - oy * 0.6, x0 - ox, y0 - oy); q.closePath(); q.fill();
      if (ra) { q.strokeStyle = K.rim; q.globalAlpha = ra * 0.65; q.lineWidth = w * 0.22; q.beginPath(); q.moveTo(x0 + (oy < 0 ? ox : -ox), y0 + (oy < 0 ? oy : -oy)); q.quadraticCurveTo(mx + (oy < 0 ? ox : -ox) * 0.6, my + (oy < 0 ? oy : -oy) * 0.6, x1, y1); q.stroke(); q.globalAlpha = 1; } };
    // (fine ridges and pits over what is already painted: old bone, grown metal)
    const grain = (q, x0, y0, x1, y1, n, sd) => { q.save(); q.globalCompositeOperation = 'source-atop'; const Rg = (z => () => (z = (z * 16807) % 2147483647) / 2147483647)(sd * 7919 + 17);
      for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * Rg(), y = y0 + (y1 - y0) * Rg(), L = 0.4 + Rg() * 1.6, a = Math.PI / 2 + (Rg() - 0.5) * 0.9;
        const dk = Rg() < 0.6; q.strokeStyle = dk ? '#000' : K.hi; q.globalAlpha = dk ? 0.28 + 0.2 * Rg() : 0.16 + 0.14 * Rg(); q.lineWidth = 0.05 + 0.07 * Rg(); q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + (Rg() - 0.5) * 0.4, y + Math.sin(a) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); q.stroke(); }
      for (let i = 0; i < n * 0.35; i++) { q.fillStyle = '#000'; q.globalAlpha = 0.32; q.beginPath(); q.arc(x0 + (x1 - x0) * Rg(), y0 + (y1 - y0) * Rg(), 0.05 + 0.14 * Rg(), 0, TAU); q.fill(); }
      q.restore(); q.globalAlpha = 1; };
    // (the haze: its lower part sunk into fog, its foot gone; all: the whole piece a little fogged, as far things are)
    const fog = (q, W2, H2, f0, f1, all) => { q.save(); q.setTransform(P, 0, 0, P, 0, 0); q.globalCompositeOperation = 'source-atop'; const gr = q.createLinearGradient(0, H2 * f0, 0, H2 * f1);
      gr.addColorStop(0, `rgba(${KF[0]},${KF[1]},${KF[2]},${(all || 0).toFixed(3)})`); gr.addColorStop(1, `rgba(${KF[0]},${KF[1]},${KF[2]},${K.fogA})`); q.fillStyle = gr; q.fillRect(0, 0, W2, H2);
      q.globalCompositeOperation = 'destination-out'; const g2 = q.createLinearGradient(0, H2 * (f1 - 0.1), 0, H2); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); q.fillStyle = g2; q.fillRect(0, H2 * (f1 - 0.1), W2, H2); q.restore(); };
    // (lit mist behind a piece, so its dark shape stands out against it; baked, no cost on the screen)
    const haze = (x, y, rx, ry, a) => { const W2 = rx * 2, H2 = ry * 2, pc = piece(W2, H2, rx, ry, q => { q.scale(1, ry / rx); const gr = q.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, mixA(0.42, Math.min(1, a * 1.4))); gr.addColorStop(0.5, mixA(0.24, a * 0.7)); gr.addColorStop(1, mixA(0, 0)); q.fillStyle = gr; q.fillRect(-rx, -rx, W2, W2); }); lay(pc, x, y, rx, ry, W2, H2); };
    const hole = (q, x, y, rx, ry, rot, ra) => { q.fillStyle = '#000'; q.beginPath(); q.ellipse(x, y, rx, ry, rot || 0, 0, TAU); q.fill(); if (ra) { q.strokeStyle = K.rim; q.globalAlpha = ra * 0.65; q.lineWidth = ry * 0.18; q.beginPath(); q.ellipse(x, y + ry * 0.1, rx * 1.02, ry * 1.02, rot || 0, 0.2, Math.PI - 0.2); q.stroke(); q.globalAlpha = 1; } };
    /* the fossil skull (beak toward -x at dir 1): a long cranium sweeping back and up, a knobbed crest along its top, two pairs of
       horns swept back; a great hollow in the temple over the cheekbone's arch; three sockets in a row under a heavy brow; a long
       hooked upper jaw with teeth, a split lower jaw hanging open; two tusks curving down from the cheek; a collar of grown rings
       where the neck was, cables out of the back trailing into the haze */
    const skull = (x, y, sz, dir) => { const W2 = 54 * sz, H2 = 40 * sz, ax = W2 * 0.46, ay = H2 * 0.56;
      haze(x + dir * 2 * sz, y - 2 * sz, 30 * sz, 20 * sz, 0.5);
      const pc = piece(W2, H2, ax, ay, q => { q.scale(sz * dir, sz);
        for (let k = 0; k < 4; k++) limb(q, [[12 + k * 0.5, -1 + k * 0.9], [17 + k, 2 + k], [14 + k * 1.5, 8 + k], [19 + k * 0.4, 15.5]], 0.9 - k * 0.12, 0.25, 0.6);   // (cables out of its back)
        // (two pairs of long horns swept back from the back of the skull, the far pair darker)
        horn(q, 9, -7.5, 24, -13.5, -0.2, 1.5, 0.25); horn(q, 11, -4.5, 25.5, -3, -0.24, 1.3, 0.2);
        q.save(); q.globalAlpha = 0.55; horn(q, 7, -8.5, 19, -17, -0.18, 1.2, 0); q.restore();
        // (the cranium, long, sweeping back and up, a bony crest along its top with knobs)
        mass(q, [[-9, 0.4], [-7.6, -3.8], [-2.5, -6.8], [4, -9.0], [10, -9.6], [13.8, -7.2], [13.6, -2.4], [9, 2.0], [2.5, 3.4], [-4.5, 3.4]], -9.6, 3.4, 0.5);
        mass(q, [[-6.6, -4.6], [-2, -7.6], [4, -10.2], [10, -10.8], [12.8, -8.6], [10, -9.2], [4, -8.6], [-2, -6.4], [-6.2, -3.8]], -10.8, -4, 0.6);
        for (let k = 0; k < 6; k++) orb(q, -3 + k * 2.7, -7.4 - k * 0.55, 0.62, 0.5, -0.3, 0.5);
        // (a great hollow in its temple behind the sockets, the arch of the cheekbone under it)
        q.fillStyle = '#000'; q.globalAlpha = 0.85; blob(q, [[4.4, -5.2], [8.4, -6.2], [11.2, -4.4], [10.4, -1.8], [6.8, -1.2], [4.2, -2.4]]); q.fill(); q.globalAlpha = 1;
        limb(q, [[-2, 1.6], [4, 0.8], [8, 0.6], [12.4, -1.4]], 1.4, 0.55, 0.25);
        for (let k = 0; k < 3; k++) { q.strokeStyle = '#000'; q.globalAlpha = 0.4; q.lineWidth = 0.18; q.beginPath(); q.moveTo(-6 + k * 3.4, -3.6 - k * 1.2); q.quadraticCurveTo(-4.6 + k * 3.2, -1.6, -5.2 + k * 3.0, 1.6); q.stroke(); q.globalAlpha = 1; }
        grain(q, -10, -11, 15, 4, 110, 3 + land.length);
        mass(q, [[-9.6, -0.6], [-6, -2.8], [-1, -3.8], [3, -3.6], [3.4, -2.4], [-1, -2.2], [-6, -1.0], [-9.8, 0.6]], -3.8, 0.6, 0.55);   // (the heavy brow)
        for (let k = 0; k < 3; k++) { const sx = -7.2 + k * 3.6, sw = 1.35 - k * 0.2; hole(q, sx, -0.5 - k * 0.6, sw, sw * 0.62, -0.12, 0.3); out.veins.push([x + dir * sx * sz, y + (-0.5 - k * 0.6) * sz, sw * sz * 0.55, 0.3]); }
        // (the upper jaw, long and hooked, teeth under it)
        for (let k = 0; k < 13; k++) { const tx = -19 + k * 1.1, tl = 0.6 + 0.5 * Math.abs(Math.sin(k * 1.7)); mass(q, [[tx - 0.26, 2.6 + k * 0.04], [tx + 0.05, 2.6 + tl + k * 0.04], [tx + 0.3, 2.6 + k * 0.04]], 2.6, 4, 0, 1); }
        mass(q, [[-8.6, 0.2], [-14, 0.6], [-19.5, 1.8], [-21.6, 3.6], [-20.6, 5.2], [-19.4, 3.4], [-15, 3.0], [-9, 3.2], [-4, 3.4]], 0.2, 5.2, 0.5);
        // (the lower jaw, split in two, hanging open)
        for (const [o, a] of [[1.4, 0.28], [0, 0.42]]) mass(q, [[-3.5, 3.4 + o * 0.4], [-9, 5.2 + o], [-16.5, 7.6 + o * 1.8], [-18.4, 8.4 + o * 1.9], [-16.6, 9.2 + o * 1.9], [-9.5, 7.4 + o], [-3.4, 6.2 + o * 0.5]], 3.4, 9.6 + o, a);
        horn(q, -4.6, 3.4, -8.6, 13.6, -0.16, 0.95, 0.45); horn(q, -1.4, 3.6, -3.6, 12.2, -0.14, 0.8, 0.4);   // (tusks)
        grain(q, -22, 0, -3, 12, 60, 9 + land.length);
        // (the collar of grown machinery at the back of its skull)
        for (let k = 3; k >= 0; k--) { orb(q, 13.2 + k * 1.5, -0.6 + k * 0.5, 1.1, 2.6 - k * 0.2, 0.25, 0.45); q.strokeStyle = '#000'; q.globalAlpha = 0.5; q.lineWidth = 0.14; q.beginPath(); q.ellipse(13.2 + k * 1.5, -0.6 + k * 0.5, 0.6, 2.3 - k * 0.2, 0.25, 0, TAU); q.stroke(); q.globalAlpha = 1; }   // (a collar of grown rings where the neck was)
      });
      fog(pc.getContext('2d'), W2, H2, 0.55, 0.97, 0.06); lay(pc, x, y, ax, ay, W2, H2);
      out.rays.push([x - dir * 1 * sz, y - 12 * sz, 10 * sz, 30 * sz, 0.18]); };
    /* a spine and tail arching through the haze: vertebrae along a curve, each lit from above, a dorsal blade and side processes on
       each, cables along it; it thins to a whip at the tail */
    const spine = (x, y, sz, pts, n, r0, r1) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), mx = Math.min(...xs) - 6, Mx = Math.max(...xs) + 6, my = Math.min(...ys) - 7, My = Math.max(...ys) + 6, W2 = (Mx - mx) * sz, H2 = (My - my) * sz, ax = -mx * sz, ay = -my * sz;
      haze(x + (mx + Mx) / 2 * sz, y + (my + My) / 2 * sz, (Mx - mx) * sz * 0.55, (My - my) * sz * 0.6, 0.38);
      const bz = (u, k) => { const v = 1 - u; return v * v * v * pts[0][k] + 3 * v * v * u * pts[1][k] + 3 * v * u * u * pts[2][k] + u * u * u * pts[3][k]; };
      const pc = piece(W2, H2, ax, ay, q => { q.scale(sz, sz);
        for (let c2 = 0; c2 < 2; c2++) { const off = c2 ? 0.95 : -0.6, tw = c2 ? 0.34 : 0.22, L2 = []; for (let i = 0; i <= 50; i++) { const u = i / 50, a = Math.atan2(bz(Math.min(1, u + 0.01), 1) - bz(Math.max(0, u - 0.01), 1), bz(Math.min(1, u + 0.01), 0) - bz(Math.max(0, u - 0.01), 0)), rr = lerp(r0, r1, u) * off + Math.sin(u * 23 + c2) * 0.25 * (1 - u);
          L2.push([bz(u, 0) - Math.sin(a) * rr, bz(u, 1) + Math.cos(a) * rr]); } q.strokeStyle = K.body; q.lineWidth = tw; q.beginPath(); L2.forEach(([a, b], i) => i ? q.lineTo(a, b) : q.moveTo(a, b)); q.stroke(); }
        for (let i = n - 1; i >= 0; i--) { const u = i / (n - 1), u2 = Math.min(1, u + 0.012), u1 = Math.max(0, u - 0.012), X = bz(u, 0), Y = bz(u, 1), a = Math.atan2(bz(u2, 1) - bz(u1, 1), bz(u2, 0) - bz(u1, 0)), r = lerp(r0, r1, Math.pow(u, 0.8)), seg = r * 1.3;
          const nx = Math.sin(a), ny = -Math.cos(a), up = ny < 0 ? 1 : -1, bl = r * (1.9 + 0.7 * Math.sin(i * 0.9)) * (u < 0.8 ? 1 : 0.55);
          horn(q, X + nx * up * r * 0.5, Y + ny * up * r * 0.5, X - Math.cos(a) * seg * 0.9 + nx * up * (r + bl), Y - Math.sin(a) * seg * 0.9 + ny * up * (r + bl), 0.06, r * 0.42, 0.45);   // (its dorsal blade, raked back)
          for (const s2 of [-1, 1]) horn(q, X, Y, X + nx * s2 * r * 1.9 - Math.cos(a) * r * 0.5, Y + ny * s2 * r * 1.9 - Math.sin(a) * r * 0.5, 0.1 * s2, r * 0.3, 0.2);   // (side processes)
          orb(q, X, Y, seg * 0.6, r, a, 0.45);
          q.strokeStyle = '#000'; q.globalAlpha = 0.6; q.lineWidth = Math.max(0.06, r * 0.14); q.beginPath(); q.moveTo(X + Math.cos(a) * seg * 0.58 + nx * r * 0.9, Y + Math.sin(a) * seg * 0.58 + ny * r * 0.9); q.lineTo(X + Math.cos(a) * seg * 0.58 - nx * r * 0.9, Y + Math.sin(a) * seg * 0.58 - ny * r * 0.9); q.stroke(); q.globalAlpha = 1;
          if (i % 4 === 1) out.veins.push([x + X * sz, y + Y * sz, r * sz * 0.4, 0.14]); }
        grain(q, mx, my, Mx, My, 140, 21 + land.length); });
      fog(pc.getContext('2d'), W2, H2, 0.5, 1.0, 0.1); lay(pc, x, y, ax, ay, W2, H2);
      out.rays.push([x + bz(0.45, 0) * sz, y + (bz(0.45, 1) - 10) * sz, 9 * sz, 28 * sz, 0.14]); };
    /* a rib cage still hung off a length of sagging spine: ribs curving down and in, two broken, a dark hollow behind them */
    const ribs = (x, y, sz, dir) => { const W2 = 34 * sz, H2 = 28 * sz, ax = W2 / 2, ay = 7 * sz;
      haze(x, y + 6 * sz, 20 * sz, 15 * sz, 0.42);
      const pc = piece(W2, H2, ax, ay, q => { q.scale(sz * dir, sz); const sy = k => 0.5 * Math.sin((k + 1) / 12 * Math.PI) * 2;
        for (let k = 0; k < 10; k++) { const bx = -12.5 + k * 2.6, by = sy(k), L = 14 - Math.abs(k - 4.5) * 1.1, br = k === 3 || k === 7, w = 1.0 - Math.abs(k - 4.5) * 0.05;
          limb(q, [[bx, by + 0.4], [bx + 4.2, by + 2.4 + L * 0.12], [bx + 4.8, by + L * (br ? 0.42 : 0.72)], [bx + 1.8 + (k - 4.5) * 0.32, by + L * (br ? 0.5 : 1)]], w, 0.5, 0.55); }
        for (let k = 10; k >= 0; k--) { const bx = -13.2 + k * 2.6, by = sy(k); horn(q, bx, by - 0.6, bx - 1.8, by - 4 - (k % 3) * 0.7, 0.05, 0.42, 0.4); orb(q, bx, by, 1.5, 1.15, 0.12, 0.5); }   // (the spine they hang from, its blades)
        grain(q, -15, -5, 16, 18, 90, 33 + land.length); });
      fog(pc.getContext('2d'), W2, H2, 0.3, 0.97, 0.06); lay(pc, x, y, ax, ay, W2, H2); out.rays.push([x + 2 * sz * dir, y - 9 * sz, 9 * sz, 26 * sz, 0.14]); };
    /* a giant seated on a throne grown out of machinery, its head bowed onto its chest under a crown of spines raked back; a faceless
       smooth head; its chest an open cage of ribs over pipework; the right arm hanging to its knee, the left gone to a bundle of
       cables; the throne a slab of ribbed pipe, its top broken into spines, its foot lost in the haze */
    const seated = (x, y, sz, dir) => { const W2 = 34 * sz, H2 = 48 * sz, ax = W2 / 2, ay = 18 * sz;
      haze(x, y - 2 * sz, 22 * sz, 28 * sz, 0.5);
      const pc = piece(W2, H2, ax, ay, q => { q.scale(sz * dir, sz);
        // (the throne's back: ribbed pipe, its top broken into spines)
        mass(q, [[-12.5, 24], [-12, -4], [-11, -9], [-9, -13], [-6, -11], [-3, -15], [0, -12.4], [3, -15.6], [6, -11.5], [9, -13.4], [11, -9], [12, -4], [12.5, 24]], -15.6, 24, 0.35, 1);
        for (let k = 0; k < 7; k++) { const px = -10.4 + k * 3.47; limb(q, [[px, -10 + Math.abs(k - 3) * 0.6], [px - 0.3, 0], [px + 0.3, 10], [px, 24]], 1.25, 0.32); }
        for (let k = 0; k < 5; k++) horn(q, -9 + k * 4.5, -11 - (k % 2) * 2, -9.6 + k * 4.5 + (k - 2) * 0.6, -17 - (k % 2) * 3, 0.04, 0.5, 0.45);
        mass(q, [[-13.6, 11.5], [13.6, 11.5], [14.2, 25], [-14.2, 25]], 11.5, 25, 0.42, 1); for (let k = 0; k < 6; k++) { q.fillStyle = '#000'; q.globalAlpha = 0.6; q.fillRect(-12.6 + k * 4.3, 15, 2.8, 0.45); q.fillRect(-12.6 + k * 4.3, 16.4, 2.8, 0.45); q.globalAlpha = 1; }   // (the seat, its vents)
        // (legs: thighs forward, shins down, ribbed; feet)
        for (const s2 of [-1, 1]) { mass(q, [[s2 * 1.2, 7.4], [s2 * 4, 6.6], [s2 * 7, 7.4], [s2 * 7.6, 11.2], [s2 * 4.4, 12.2], [s2 * 1.4, 11.6]], 6.6, 12.2, 0.45);
          mass(q, [[s2 * 2.2, 11], [s2 * 7.4, 10.8], [s2 * 6.8, 22], [s2 * 2.8, 22]], 10.8, 22, 0.4); for (let k = 0; k < 6; k++) seam(q, s2 * 2.5, 12.8 + k * 1.5, s2 * 7.0, 12.7 + k * 1.5, 0.14);
          mass(q, [[s2 * 1.6, 21.4], [s2 * 8.6, 21.0], [s2 * 9.2, 23.4], [s2 * 1.2, 23.4]], 21, 23.4, 0.35); }
        // (the torso, hunched: a dark hollow, pipes in it, ribs over it, a spine ridge down its middle)
        mass(q, [[-6.6, -5.2], [-3.4, -6.6], [3.4, -6.6], [6.6, -5.2], [5.6, 2.4], [3.6, 7.8], [-3.6, 7.8], [-5.6, 2.4]], -6.6, 7.8, 0.35);
        q.fillStyle = '#000'; q.globalAlpha = 0.55; blob(q, [[-4.6, -3.6], [4.6, -3.6], [3.8, 3.4], [2.4, 6.6], [-2.4, 6.6], [-3.8, 3.4]]); q.fill(); q.globalAlpha = 1;
        for (let k = 0; k < 2; k++) limb(q, [[-1.6 + k * 3.2, -3], [-2.4 + k * 4.4, 1], [-1.2 + k * 2.6, 4], [-1.8 + k * 3.6, 7]], 0.5, 0.18);   // (pipes in the hollow)
        for (let k = 0; k < 6; k++) for (const s2 of [-1, 1]) limb(q, [[s2 * 0.4, -3.8 + k * 1.55], [s2 * 4.4, -4.2 + k * 1.4], [s2 * 5.4, -1.6 + k * 1.3], [s2 * (3.6 - k * 0.2), 0.2 + k * 1.3]], 0.6 - k * 0.04, 0.45, 0.45);   // (ribs curving down round it)
        for (let k = 0; k < 7; k++) orb(q, 0, -3.8 + k * 1.6, 0.62, 0.55, 0, 0.4);
        // (shoulders hunched up round the bowed head; the right arm hanging, its hand on its knee; the left gone to cables)
        orb(q, 6.4, -5.4, 2.4, 1.9, 0.2, 0.5); limb(q, [[7.2, -4.4], [8.6, -0.6], [8.2, 3.4], [7.4, 6.4]], 1.9, 0.45, 0.25); limb(q, [[7.4, 6], [7.2, 7.6], [6, 9.2]], 1.4, 0.4, 0.2);
        for (let k = 0; k < 4; k++) horn(q, 5.6 + k * 0.4, 9 + k * 0.3, 4.4 + k * 0.75, 11.6 + k * 0.2, -0.12, 0.28, 0.3);   // (its fingers over the knee)
        orb(q, -6.4, -5.4, 2.4, 1.9, -0.2, 0.5); for (let k = 0; k < 6; k++) limb(q, [[-6.6 + k * 0.3, -4.4], [-8.8 - k * 0.3, 1 + k * 0.5], [-6.8 + k * 0.4, 6 + k * 0.4], [-8.4 - k * 0.5, 12 + k * 1.4]], 0.48, 0.3, 0.3);
        // (the head, bowed onto the chest: smooth and faceless, long, grooved; the crown of spines raked back over it)
        for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.3, L = 4.6 + (3 - Math.abs(k - 3)) * 1.3; horn(q, Math.cos(a) * 1.8, -6.6 + Math.sin(a) * 1.2, Math.cos(a) * (1.8 + L * 0.8), -6.6 + Math.sin(a) * (1.2 + L), (k - 3) * 0.03, 0.42, 0.5); }
        mass(q, [[-2.7, -7.2], [-2.4, -9.0], [0, -9.8], [2.4, -9.0], [2.7, -7.2], [2.2, -4.4], [1.0, -2.2], [-1.0, -2.2], [-2.2, -4.4]], -9.8, -2.2, 0.6);
        for (let k = -2; k <= 2; k++) seam(q, k * 0.75, -9.2 + Math.abs(k) * 0.3, k * 0.4, -3.0, 0.1);
        grain(q, -14, -17, 14, 25, 170, 41 + land.length); });
      fog(pc.getContext('2d'), W2, H2, 0.38, 0.92, 0.06); lay(pc, x, y, ax, ay, W2, H2); out.rays.push([x, y - 18 * sz, 11 * sz, 40 * sz, 0.22]); out.veins.push([x, y + 2 * sz, 2.4 * sz, 0.2]); };
    /* a clutch of domed pods: veined ovoids, some split open, a faint light still in them */
    const pods = (x, y, sz) => { const W2 = 16 * sz, H2 = 12 * sz, ax = W2 / 2, ay = H2 * 0.66;
      haze(x, y - 2 * sz, 10 * sz, 6 * sz, 0.3);
      const pc = piece(W2, H2, ax, ay, q => { q.scale(sz, sz); const n = 5 + Math.floor(R() * 3), P2 = [];
        for (let k = 0; k < n; k++) P2.push([(R() - 0.5) * 10, (R() - 0.5) * 1.6, 1.4 + R() * 1.6]); P2.sort((a, b) => a[1] - b[1]);
        for (const [px, py, pr] of P2) { orb(q, px, py - pr * 0.7, pr * 0.8, pr * 1.18, (R() - 0.5) * 0.3, 0.5);
          for (let v = 0; v < 4; v++) { q.strokeStyle = '#000'; q.globalAlpha = 0.45; q.lineWidth = 0.09; q.beginPath(); const vx = px + (v - 1.5) * pr * 0.32; q.moveTo(vx, py + pr * 0.4); q.bezierCurveTo(vx + 0.3, py - pr * 0.4, vx - 0.3, py - pr * 1.1, vx * 0.9 + px * 0.1, py - pr * 1.75); q.stroke(); q.globalAlpha = 1; }
          if (R() < 0.4) { hole(q, px, py - pr * 1.52, pr * 0.42, pr * 0.2, 0, 0.4); out.veins.push([x + px * sz, y + (py - pr * 1.5) * sz, pr * sz * 0.5, 0.32]); } }
        grain(q, -7, -6, 7, 2, 40, 51 + land.length); });
      fog(pc.getContext('2d'), W2, H2, 0.5, 1.0, 0.05); lay(pc, x, y, ax, ay, W2, H2); };
    if (layer === 'deep') {   /* v539 YB: each land its own arrangement of the remains */
      const A = { wreckfield: { sp: [0.5, 0.86, 1.5], sk: [0.26, 0.4, 1.2, 1], rb: [0.8, 0.3, 1.0, -1], pd: [[0.06, 0.92, 1], [0.66, 0.62, 0.8]] },
        coolant: { sp: [0.14, 0.4, 1.3], st: [0.42, 0.4, 0.95, 1], sk: [0.78, 0.76, 0.95, -1], pd: [[0.88, 0.32, 0.9], [0.16, 0.9, 0.8], [0.58, 0.95, 0.7]] },
        engineheart: { sp: [0.66, 0.72, 1.35], rb: [0.24, 0.34, 1.15, 1], st: [0.8, 0.28, 0.75, -1], pd: [[0.42, 0.9, 1], [0.06, 0.66, 0.8]] } }[land] || {};
      if (A.sp) spine(S * A.sp[0], S * A.sp[1], A.sp[2], [[-18, 6], [-12, -12], [8, -16], [20, 2]], 28, 1.3, 0.3);
      if (A.st) seated(S * A.st[0], S * A.st[1], A.st[2], A.st[3]);
      if (A.rb) ribs(S * A.rb[0], S * A.rb[1], A.rb[2], A.rb[3]);
      if (A.sk) skull(S * A.sk[0], S * A.sk[1], A.sk[2], A.sk[3]);
      for (const [a, b, z] of A.pd || []) pods(S * a, S * b, z);
      return out; }
    if (layer === 'far') {
      if (C.ship) ship(S * 0.55, S * 0.6, 11, 6);
      const SU = [[0.2, 0.34, 1.05, 1, -0.1], [0.74, 0.8, 0.72, -1, 0.16], [0.86, 0.22, 0.55, -1, -0.2]];
      const CI = [[0.66, 0.32, 15], [0.18, 0.84, 11], [0.44, 0.08, 9]];
      for (let i = 0; i < C.towers; i++) city(S * CI[i][0], S * CI[i][1], CI[i][2]);
      if (!RM) for (let i = 0; i < C.suits; i++) suit(S * SU[i][0], S * SU[i][1], SU[i][2], SU[i][3], SU[i][4]);   /* v540 ST: (statues instead, after the haze, when the remains are on) */
      if (RM) { pods(S * 0.86, S * 0.62, 0.55); pods(S * 0.32, S * 0.58, 0.45); ribs(S * 0.08, S * 0.58, 0.42, -1); }
      for (let i = 0; i < 6; i++) (i % 2 ? spikes : twist)(S * ((i * 0.37 + 0.11) % 1), S * ((i * 0.53 + 0.62) % 1), 0.7 + R() * 0.6);
      if (RM) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; const sk = hex(LANDS[land].sky); g.fillStyle = `rgba(${sk[0]},${sk[1]},${sk[2]},0.62)`; g.fillRect(0, 0, cv.width, cv.height); g.restore();
        /* v540 ST: two statues, the Warden and the Sentinel (which one first by land), drawn over the haze, solid */
        const v0 = land === 'coolant' ? 1 : 0; statue(S * 0.2, S * 0.36, 0.95, 1, v0); statue(S * 0.72, S * 0.74, 0.7, -1, 1 - v0); } }   /* v539 YB: the wrecks sunk into the haze, behind the remains in weight */
    else for (let i = 0; i < 9; i++) [twist, spikes, girder][i % 3](S * ((i * 0.41 + 0.07) % 1), S * ((i * 0.29 + 0.18) % 1), 0.6 + R() * 0.7);
    return out; }); }
  // the far fields' squares on the screen (each layer anchored to the world at its own speed): f(x, y, s) its corner and scale
  const farSc = (V, layer) => Math.min(V.T * FAR[layer].z, V.H / FAR[layer].cap), farP = (V, layer) => Math.min(layer === 'deep' ? 12 : layer === 'far' ? 18 : 24, pP(farSc(V, layer) * (V.k || 1)));
  function farEach(V, layer, f) { const Ly = FAR[layer], T = V.T, sc = farSc(V, layer), Sp = Ly.S * sc, camX = (V.W / 2 - V.sx(0)) / T, camY = (V.H / 2 - V.sy(0)) / T, x0 = md(V.W / 2 - camX * T * Ly.f, Sp) - Sp, y0 = md(V.H / 2 - camY * T * Ly.f + (layer === 'far' ? 0.37 : layer === 'deep' ? 0.12 : 0.71) * Sp, Sp) - Sp;
    for (let y = y0; y < V.H; y += Sp) for (let x = x0; x < V.W; x += Sp) if (x + Sp > 0 && y + Sp > 0) f(x, y, sc); }
  function farLayer(c, V, layer) { const C = FARC[V.land]; if (!C) return; if (layer === 'deep' && !remOn()) return; const s = farTile(V.land, layer, farP(V, layer)); if (!s) return;
    c.save(); c.globalAlpha = layer === 'deep' ? REMC[V.land].alpha : C[layer] * (layer === 'far' && remOn() ? 1.25 : 1);   /* v540 ST: (the statues solid: the haze is painted into the field itself) */ farEach(V, layer, (x, y, sc) => blitPart(c, s.cv, x, y, s.S * sc + 0.5, s.S * sc + 0.5, V.W, V.H)); c.restore(); }
  // the fields' lights on the GPU: visors (brighter in a flash), reactors, joints, neon signs buzzing, beacons blinking, searchlights sweeping
  function farLight(Q, V, lf, t, fl) { const C = FARC[V.land]; if (!C) return; const on = (X, Y, m) => X > -m && Y > -m && X < V.W + m && Y < V.H + m;
    for (const layer of lf ? ['far'] : ['far', 'near']) { const s = CACHE.get(`far|${V.land}|${layer}|${farP(V, layer)}|${remOn() ? 1 : 0}`); if (!s) continue;
      farEach(V, layer, (x, y, sc) => {
        for (const [ex, ey, sz, ti] of s.eyes) { const X = x + ex * sc, Y = y + ey * sc, Ls = sz * sc; if (!on(X, Y, Ls * 8)) continue; const pu = 0.8 + 0.2 * Math.sin(t * 1.7 + ex) + 0.6 * fl;
          Q.glow(X, Y, Ls * 5.5, C.visor, 0.16 * pu, 0.35); Q.glow(X, Y, Ls * 2.4, C.visor, 0.5 * pu, 0.22); Q.glow(X, Y, Ls * 1.2, '#FFFFFF', 0.35 * pu, 0.2); }
        for (const [cx, cy, sz, dim] of s.cores) { const X = x + cx * sc, Y = y + cy * sc, Ls = sz * sc; if (!on(X, Y, Ls * 6)) continue; const pu = dim ? 0.35 : 0.75 + 0.25 * Math.sin(t * 2.3 + cx * 3); Q.glow(X, Y, Ls * 4, C.neon[0], 0.22 * pu); if (!dim) Q.glow(X, Y, Ls * 1.1, '#FFFFFF', 0.4 * pu); }
        if (!lf) for (const [jx, jy, sz] of s.joints) { const X = x + jx * sc, Y = y + jy * sc; if (!on(X, Y, sz * sc * 3)) continue; Q.glow(X, Y, sz * sc * 1.6, C.neon[1], 0.12 + 0.06 * Math.sin(t * 3.1 + jx)); }
        for (let i = 0; i < s.signs.length; i++) { const [cx, cy, hw, hh2, ci, rows] = s.signs[i], X = x + cx * sc, Y = y + cy * sc; if (!on(X, Y, (hw + hh2) * sc * 3)) continue; const col = C.neon[ci];
          Q.quad(580, X, Y, hw * sc * 1.15, 0, 0, hh2 * sc * 1.15, col, 0.95, i * 0.37 + cx, i % 3 === 0 ? 0.8 : 0.15, rows); if (!lf) Q.glow(X, Y, (hw + hh2) * sc * 1.6, col, 0.1); }
        for (const [bx, by, ph] of s.beacons) { const X = x + bx * sc, Y = y + by * sc; if (!on(X, Y, 20)) continue; const b = md(t * 0.8 + ph, 1) < 0.18 ? 1 : 0.15; Q.glow(X, Y, sc * 0.9, '#FF3A3A', 0.5 * b); }
        if (!lf) for (const [lx, ly, ph] of s.beams) { const X = x + lx * sc, Y = y + ly * sc; if (!on(X, Y, sc * 40)) continue; const a = -Math.PI / 2 + 0.75 * Math.sin(t * 0.25 + ph * 9), L = sc * 26, wd = sc * 5, dx = Math.cos(a), dy = Math.sin(a);
          Q.quad(579, X + dx * L, Y + dy * L, -dy * wd, dx * wd, dx * L, dy * L, C.neon[ph < 0.5 ? 0 : 2], 0.5, ph, 0.55 + 0.4 * fl); } }); } }
  /* v539 YB: the remains' light: shafts of cold light falling on them through the haze (brighter in a flash), the faint glow left in
     sockets and split pods, slow banks of haze drifting across the deep field */
  function remLight(Q, V, lf, t, fl) { const K = REMC[V.land]; if (!K || !remOn()) return; const s = CACHE.get(`far|${V.land}|deep|${farP(V, 'deep')}|1`); if (!s) return; const on = (X, Y, m) => X > -m && Y > -m && X < V.W + m && Y < V.H + m;
    farEach(V, 'deep', (x, y, sc) => {
      if (!lf) for (let i = 0; i < s.rays.length; i++) { const [rx, ry, w, L, a] = s.rays[i], X = x + rx * sc, Y = y + ry * sc; if (!on(X, Y, L * sc)) continue; const br = (0.75 + 0.25 * Math.sin(t * 0.21 + i * 2.3)) * (1 + 0.8 * fl), sl = sc * L * 0.22;
        Q.rbeam(X - sl, Y - L * sc * 0.5, X + sl, Y + L * sc * 0.55, w * sc * 1.6, K.ray, a * 0.45 * br, 1, 0); Q.rbeam(X - sl * 0.7, Y - L * sc * 0.45, X + sl * 0.9, Y + L * sc * 0.5, w * sc * 0.6, K.ray, a * 0.6 * br, 1, 0.1); }
      for (let i = 0; i < s.veins.length; i++) { const [vx, vy, r, a] = s.veins[i], X = x + vx * sc, Y = y + vy * sc; if (!on(X, Y, r * sc * 4)) continue; Q.glow(X, Y, r * sc * 3, K.vein, a * (0.5 + 0.5 * Math.sin(t * 0.9 + i * 1.7)) * 0.5); } });
    if (!lf) { const T = V.T, sc = farSc(V, 'deep'), camX = (V.W / 2 - V.sx(0)) / T; for (let i = 0; i < 5; i++) { const per = V.W + sc * 30, X = md(i * 0.37 * per + t * sc * (0.25 + 0.1 * i) - camX * T * 0.14, per) - sc * 15, Y = V.H * (0.25 + 0.16 * i) + Math.sin(t * 0.1 + i) * sc * 3;
        Q.smoke(X, Y, sc * (14 + 3 * i), 0.22, i * 13.7 + 3, K.fog, 0.15); } } }
  /* the storm: banks of cloud drifting through the gulf, forked lightning striking every few seconds (the sky flashing with it, the
     banks lit from within, the suits' visors flaring), a far roll of thunder a moment after, rain falling over all of it */
  const STORM = { next: 0, last: -1, cur: null, boom: 0 };
  function strike(V, t, lf) { const T = V.T, camX = (V.W / 2 - V.sx(0)) / T, camY = (V.H / 2 - V.sy(0)) / T, x0 = camX + (Math.random() - 0.5) * V.W / T * 0.8, y0 = camY - V.H / T * (0.3 + 0.2 * Math.random()), L = (8 + Math.random() * 10), sl = (Math.random() - 0.5) * 0.8, segs = [];
    const run = (xa, ya, len, ang, n, w, main) => { let x = xa, y = ya; const pts = [[x, y]]; for (let i = 0; i < n; i++) { const a = ang + (Math.random() - 0.5) * 0.9, l = len / n * (0.7 + 0.6 * Math.random()); x += Math.sin(a) * l; y += Math.cos(a) * l; pts.push([x, y]); }
      for (let i = 0; i + 1 < pts.length; i++) segs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, main ? 0 : 0.1 + 0.25 * Math.random(), Math.random() * 90]); return pts; };
    const P2 = run(x0, y0, L, sl, 5, 1, true), nb = lf ? 1 : 2 + Math.floor(Math.random() * 2); for (let b = 0; b < nb; b++) { const p = P2[1 + Math.floor(Math.random() * (P2.length - 2))]; run(p[0], p[1], L * (0.3 + 0.3 * Math.random()), sl + (Math.random() < 0.5 ? -1 : 1) * (0.5 + 0.5 * Math.random()), 3, 0.6, false); }
    STORM.cur = { t0: t, x: x0, y: y0 + L * 0.35, str: 0.65 + 0.35 * Math.random(), segs }; STORM.boom = t + 0.35 + Math.random() * 0.9; STORM.boomed = false; STATS.strikes = (STATS.strikes || 0) + 1; }
  const flashOf = dt => dt < 0 ? 0 : Math.exp(-dt * 9) + (dt > 0.13 ? 0.8 * Math.exp(-(dt - 0.13) * 7) : 0) + (dt > 0.32 ? 0.45 * Math.exp(-(dt - 0.32) * 5) : 0);
  function stormTick(V, t, lf) { if (t < STORM.last - 0.5) { STORM.next = 0; STORM.cur = null; } STORM.last = t; if (!STORM.next) STORM.next = t + 1.5 + Math.random() * 2;
    if (t >= STORM.next) { strike(V, t, lf); STORM.next = t + (lf ? 8 : 3.6) + Math.random() * (lf ? 6 : 4.4); }
    const S = STORM.cur; if (S && !STORM.boomed && t >= STORM.boom) { STORM.boomed = true; try { const L = LIVE; if (L && L.X && !(L.X.F && L.X.F.fiend) && typeof sfx !== 'undefined' && sfx.thunder) sfx.thunder(S.str); } catch (e) {} }
    return S ? flashOf(t - S.t0) * S.str : 0; }
  function stormLight(Q, V, lf, t, fl) { const C = FARC[V.land]; if (!C) return; const T = V.T, W = V.W, H = V.H, S = STORM.cur, dt = S ? t - S.t0 : 9;
    // (the banks: world-anchored every 13 rows, three to a stretch of the land, lit from within near the strike)
    const r0 = Math.floor(((H * 0 - V.sy(0)) / T) / 13) - 1, r1 = Math.ceil(((H - V.sy(0)) / T) / 13) + 1, per = 30;
    for (let r = r0; r <= r1; r++) { if (lf && (r & 1)) continue; const yw = r * 13 + 4, Y = V.sy(yw); if (Y < -T * 7 || Y > H + T * 7) continue;
      each(V, per, md(0.13 + 0.41 * r, 1), per * 0.4, xw => { const X = V.sx(xw + Math.sin(t * 0.02 + r) * 2), f2 = S ? fl * Math.exp(-Math.abs(xw - S.x) / 18 - Math.abs(yw - S.y) / 22) : 0;
        Q.quad(576, X, Y, per * 0.36 * T, 0, 0, T * 4.2, C.cloud, 0.7, md(r * 0.37 + xw * 0.013, 1), f2, 0.3); }); }
    // (the strike: its forks, the sky's flash)
    if (S && dt < 0.55) { for (const [ax, ay, bx, by, w, dl, sd] of S.segs) { const u = (dt - dl) / 0.42; if (u < 0 || u > 1) continue; const AX = V.sx(ax), AY = V.sy(ay), BX = V.sx(bx), BY = V.sy(by), dx = (BX - AX) / 2, dy = (BY - AY) / 2, l = Math.hypot(dx, dy) || 1, wv = T * 0.9 * w;
        Q.quad(571, AX + dx, AY + dy, dx, dy, -dy / l * wv, dx / l * wv, C.bolt, 0.95 * w, sd, u, 0.5); }
      Q.glow(V.sx(S.x), V.sy(S.segs[0][1]), T * 3, '#FFFFFF', 0.25 * fl); }
    if (fl > 0.01) { const X = V.sx(S.x), Y = V.sy(S.y), Rr = Math.max(W, H) * 0.95; Q.quad(577, X, Y, Rr, 0, 0, Rr, C.bolt, 0.42, md(S.t0 * 0.37, 1), fl); }
  }
  // (rain over the screen, over the wrecks too)
  function rainLight(Q, V, lf, fl) { const C = FARC[V.land]; if (!C || lf) return; Q.quad(578, V.W / 2, V.H / 2, V.W / 2, 0, 0, V.H / 2, C.rain, 0.3 + 0.25 * fl, 0.37, 0.55, 0.22); }

  function vista(c, V, o) { o = o || {}; const L = LANDS[V.land]; if (!L) return; STATS.frames++;
    if (o.rn > 0) { const R = o.rects; c.save(); try { c.beginPath(); for (let i = 0; i < o.rn * 4; i += 4) c.rect(R[i], R[i + 1], R[i + 2] - R[i], R[i + 3] - R[i + 1]); c.clip(); vistaIn(c, V, o, L); } finally { c.restore(); } return; }
    vistaIn(c, V, o, L); }
  function vistaIn(c, V, o, L) { const W = V.W, H = V.H, T = V.T, k = V.k || 1, t = V.t, yt = dy => V.sy(V.top + dy), yb = dy => V.sy(V.bot + dy), lf = lowFx();
    { const y0 = yt(-18), y1 = yt(0), y2 = yb(2), y3 = yb(9), g = c.createLinearGradient(0, y0, 0, y3), span = Math.max(1, y3 - y0), at = y => clamp((y - y0) / span, 0, 1);
      g.addColorStop(0, L.zen); g.addColorStop(at(y1 - T * 3), L.sky); g.addColorStop(at(y1), L.hor); g.addColorStop(clamp(at(y1) + 0.02, 0, 1), L.deep); g.addColorStop(at(y2), L.deep); g.addColorStop(1, L.sea); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (L.stars) { const sp = starTile(Math.min(2, k)), S2 = sp.S / Math.min(2, k); c.save(); c.globalAlpha = L.stars * 0.85; for (let x = md(V.sx(0), S2) - S2; x < W; x += S2) for (let y = md(V.sy(0), S2) - S2; y < H; y += S2) c.drawImage(sp.cv, x, y, S2, S2); c.restore(); }
    const F = o.gpu === false ? null : gpuF(), rngOn = ['range2', 'range'].some(w => { const R0 = L[w], Y = yt(R0.t) - R0.h * T; return Y < H && Y + R0.h * T > 0; });
    if (F && rngOn) { try { const Q = F.begin(c, null); if (o.gn > 0 && Q.clipTo) Q.clipTo(o.grects, o.gn); skyLight(Q, V, L, lf, t); if (Q.nl || Q.ns) { STATS.quads += (Q.nl + Q.ns) / 6; STATS.passes = (STATS.passes || 0) + 1; F.flush(c); } } catch (e) {} }
    else if (!F && o.still) skyStill(c, V, L);
    for (const which of ['range2', 'range']) { const R0 = L[which], Ptx = sP(T * k), s = rangeStrip(V.land, which, Ptx), wp = L.per * T, Hp = R0.h * T, Y = yt(R0.t) - Hp; if (Y > H || Y + Hp < 0) continue;
      for (let x = md(V.sx(which === 'range2' ? L.per * 0.37 : 0), wp) - wp; x < W; x += wp) if (x + wp > 0) blitPart(c, s.cv, x, Y, wp + 0.6, Hp + 0.6, W, H);
      const yf = Y + Hp, g = c.createLinearGradient(0, yf - T * 0.8, 0, yf + T * 0.6), hz = L.hor; g.addColorStop(0, hz + '00'); g.addColorStop(0.6, hz); g.addColorStop(1, L.deep); c.fillStyle = g; c.fillRect(0, yf - T * 0.8, W, T * 1.4); }
    if (L.depth === 'coolant' || L.depth === 'pit') { // the gulf's floor far below, under the far wall's foot down past the land: tiles fixed in the world, darker toward the far shore
      const Y0 = Math.max(0, yt(L.depth === 'coolant' ? -0.4 : -0.2)); if (Y0 < H) { const dt = depthTile(V.land, sP(T * k)), S2 = 6 * T, ox = md(V.sx(0) + (L.depth === 'coolant' ? t * T * 0.03 : 0), S2) - S2, oy = md(V.sy(0), S2) - S2;
        c.save(); c.beginPath(); c.rect(0, Y0, W, H - Y0); c.clip(); for (let x = ox; x < W; x += S2) for (let y = oy; y < H; y += S2) if (y + S2 > Y0) c.drawImage(dt.cv, x, y, S2 + 0.5, S2 + 0.5);
        const g = c.createLinearGradient(0, Y0, 0, Y0 + T * 5), dc = hex(L.deep); g.addColorStop(0, `rgba(${dc[0]},${dc[1]},${dc[2]},.92)`); g.addColorStop(0.5, `rgba(${dc[0]},${dc[1]},${dc[2]},.45)`); g.addColorStop(1, `rgba(${dc[0]},${dc[1]},${dc[2]},.18)`); c.fillStyle = g; c.fillRect(0, Y0, W, H - Y0); c.restore(); } }
    else { const s = seaStrip(V.land, sP(T * k)), wp = L.per * T, Hp = 6 * T, Y = yb(3.5); if (Y < H && Y + Hp > 0) { for (let x = md(V.sx(0) + t * T * (L.depth === 'coolant' ? 0.02 : 0.05), wp) - wp; x < W; x += wp) if (x + wp > 0) blitPart(c, s.cv, x, Y, wp + 0.6, Hp, W, H); if (Y + Hp < H) { c.fillStyle = L.seaSh; c.fillRect(0, Y + Hp - 1, W, H - Y - Hp + 1); } } }
    farLayer(c, V, 'deep'); farLayer(c, V, 'far'); if (!lf) farLayer(c, V, 'near');   /* v537 YS: over the gulf's floor, under the wrecks */
    let fl = 0; if (F) { try { const Q = F.begin(c, null); if (o.gn > 0 && Q.clipTo) Q.clipTo(o.grects, o.gn); fl = stormTick(V, t, lf); remLight(Q, V, lf, t, fl); stormLight(Q, V, lf, t, fl); farLight(Q, V, lf, t, fl); if (Q.nl || Q.ns) { STATS.quads += (Q.nl + Q.ns) / 6; STATS.passes = (STATS.passes || 0) + 1; F.flush(c); } } catch (e) {} }   /* v537 YS: the far fields' lights and the storm */
    for (const it of L.isles) { const P2 = pP(T * k * it.s), base = it.b != null ? yb(it.b) : yt(it.t); each(V, L.per, it.fx, 4 * it.s + 2, xw => { const X = V.sx(xw), Y = base + (L.depth === 'coolant' ? 0 : Math.sin(t * 0.4 + it.fx * 9) * T * 0.12); if (Y < -T * 6 || Y > H + T * 5) return;
      const s = isle(V.land, it.v, P2); if (!s) return; const f = T * it.s / s.P; c.drawImage(s.cv, X - s.ax * f, Y - s.ay * f, s.cv.width * f, s.cv.height * f);
      if (it.prop && HAS_W && window.YUG_PROPS) window.YUG_PROPS.piece(c, it.prop, it.v % 2, X, Y - T * 0.12 * it.s, T * it.s * 0.7, { L: L.L }); }); }
    if (F) { try { const Q = F.begin(c, null); if (o.gn > 0 && Q.clipTo) Q.clipTo(o.grects, o.gn); if (!rngOn) skyLight(Q, V, L, lf, t); airLight(Q, V, L, lf, t); rainLight(Q, V, lf, fl); if (Q.nl || Q.ns) { STATS.quads += (Q.nl + Q.ns) / 6; STATS.passes = (STATS.passes || 0) + 1; F.flush(c); } } catch (e) {} }
  }
  // (the arenas' still sky, no GPU: a soft painted glow where the light would be)
  function skyStill(c, V, L) { const T = V.T, yt = dy => V.sy(V.top + dy); const g = (x, y, r, col, a) => { c.save(); c.globalCompositeOperation = 'lighter'; const gg = c.createRadialGradient(x, y, 0, x, y, r); const n = hex(col); gg.addColorStop(0, `rgba(${n[0]},${n[1]},${n[2]},${a})`); gg.addColorStop(1, `rgba(${n[0]},${n[1]},${n[2]},0)`); c.fillStyle = gg; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
    if (L.eye) each(V, L.per, 0.5, 10, xw => g(V.sx(xw), yt(L.eye.t), T * 6, L.eye.col, 0.22));
    if (L.core) each(V, L.per, L.core.fx, 8, xw => g(V.sx(xw), yt(L.core.t), T * 4, L.core.col, 0.3));
    if (L.heart) each(V, L.per, L.heart.fx, 10, xw => g(V.sx(xw), yt(L.heart.t), T * 7, L.heart.col, 0.25));
    if (L.lamps) each(V, L.per, 0.25, 10, xw => g(V.sx(xw), yt(L.lamps.t), T * 5, L.lamps.col, 0.12)); }
  function skyLight(Q, V, L, lf, t) { const T = V.T, W = V.W, H = V.H, yt = dy => V.sy(V.top + dy);
    if (L.eye) each(V, L.per, 0.5, L.per * 0.6, xw => { const X = V.sx(xw), Y = yt(L.eye.t); if (Y < -T * 12 || Y > H + T * 12) return;   // the storm's eye over the crash site: the void's current turning, a pale hollow at its heart
      Q.quad(570, X, Y, T * 9, 0, 0, T * 6.5, L.eye.col, 0.85, 0.37, 0.8, 0.3); Q.glow(X, Y, T * 2.4, '#E8C8FF', 0.12, 0.7); Q.ring(X, Y, T * 3.6, VIOLET_HI, 0.08, T * 1.2, 0.7);
      if (!lf) Q.quad(570, V.sx(xw + L.per * 0.48), Y + T * 2.5, T * 6, 0, 0, T * 3.5, '#8A40E0', 0.55, 0.71, 0.5, 0.2); });
    if (L.core) each(V, L.per, L.core.fx, 8, xw => { const X = V.sx(xw), Y = yt(L.core.t); if (Y < -T * 8 || Y > H + T * 8) return; const p = 0.85 + 0.15 * Math.sin(t * 1.3); Q.glow(X, Y, T * 5, L.core.col, 0.22 * p, 0.5); Q.glow(X, Y, T * 1.5, VIOLET_HI, 0.25 * p, 0.6); });
    if (L.lamps) each(V, L.per, 0.25, L.per * 0.6, xw => { const Y = yt(L.lamps.t); if (Y < -T * 6 || Y > H + T * 6) return; for (let i = 0; i < 6; i++) { const X = V.sx(xw + i * L.per / 6); Q.glow(X, Y, T * 1.6, L.lamps.col, 0.14 + 0.03 * Math.sin(t * 0.9 + i), 0.6); Q.glow(X, Y, T * 0.25, TEAL_HI, 0.5); } Q.glow(V.sx(xw + L.per * 0.25), yt(-2.5), L.per * 0.4 * T, TEAL, 0.05, 0.2); });
    if (L.heart) each(V, L.per, L.heart.fx, L.per * 0.6, xw => { const X = V.sx(xw), Y = yt(L.heart.t); if (Y < -T * 12 || Y > H + T * 12) return; const ph = (t * 1.15) % 1, beat = Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.max(0, ph - 0.22) * 11) * (ph > 0.22 ? 1 : 0);
      Q.glow(X, Y, T * (8 + beat * 1.5), L.heart.col, 0.16 + 0.22 * beat, 0.6); Q.glow(X, Y, T * 3, AMBER, 0.12 + 0.2 * beat, 0.6); if (!lf) Q.quad(570, X, Y, T * 7, 0, 0, T * 4.5, '#C0306A', 0.5, 0.21, 0.25 + 0.4 * beat, 0.6); }); }
  // the far lightning: bolts striking in the void now and then, fixed in the world (each lives a fraction of a second)
  const SKYB = [];
  function airLight(Q, V, L, lf, t) { const T = V.T, W = V.W, H = V.H, yt = dy => V.sy(V.top + dy), yb = dy => V.sy(V.bot + dy);
    if (L.depth === 'void') { each(V, L.per, 0.5, L.per * 0.7, xw => { const Ys = yb(5.5); if (Ys > -T * 6 && Ys < H + T * 6) { Q.quad(570, V.sx(xw), Ys, L.per * 0.45 * T, 0, 0, T * 4.5, VIOLET, 0.7, 0.13, 0.6, 0.15); if (!lf) Q.quad(570, V.sx(xw + L.per * 0.5), Ys + T * 2, L.per * 0.3 * T, 0, 0, T * 3, '#8A40E0', 0.5, 0.53, 0.4, 0.2); } });
      // bands of the void's current drifting in the gulf beside and under the land too, fixed every 15 rows
      const r0 = Math.floor((V.top + (0 - V.sy(V.top)) / T) / 15), r1 = Math.ceil((V.top + (H - V.sy(V.top)) / T) / 15);
      for (let r = Math.max(1, r0); r <= r1; r++) { const yw = V.top + r * 15 - 4, Y = V.sy(yw); if (Y < -T * 6 || Y > H + T * 6) continue; each(V, L.per, (0.2 + 0.37 * r) % 1, L.per * 0.5, xw => Q.quad(570, V.sx(xw), Y, L.per * 0.28 * T, 0, 0, T * 3.2, VIOLET, 0.5 * Math.max(0.4, 1 - r * 0.15), (r * 0.31) % 1, 0.6, 0.2)); } }
    if (L.depth === 'coolant' || L.depth === 'pit') { // over the gulf's floor (cells of 9 x 7 tiles fixed in the world, under the far wall's foot): the coolant's caustic glow and steam rising off it; the pit's pulses of light running through its cables
      const y0w = V.top - 0.4, C2 = 9, R2 = 7, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T, gx0 = Math.floor((camX - W / 2 / T) / C2) - 1, gx1 = Math.ceil((camX + W / 2 / T) / C2), gy0 = Math.max(0, Math.floor((camY - H / 2 / T - y0w) / R2) - 1), gy1 = Math.ceil((camY + H / 2 / T - y0w) / R2);
      for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { const cx = (gx + 0.5) * C2, cy = y0w + (gy + 0.5) * R2, X = V.sx(cx), Y = V.sy(cy), dk = Math.min(1, 0.45 + gy * 0.2); if (X < -C2 * T || X > W + C2 * T || Y < -R2 * T || Y > H + R2 * T) continue;
        if (L.depth === 'coolant') { Q.quad(572, X, Y, C2 * 0.55 * T, 0, 0, R2 * 0.55 * T, TEAL, 0.6 * dk, hh(gx, gy, 81), 0.8, lf ? 0 : 0.5); if (!lf && hh(gx, gy, 83) < 0.45) { const xp = V.sx(cx + (hh(gx, gy, 85) - 0.5) * C2 * 0.6); Q.quad(573, xp, Y - T * 1.2, T * 1.8, 0, 0, T * 2.6, '#BFEFE8', 0.32 * dk, hh(gx, gy, 87) * 9, 0.9, 0.2); } }
        else { for (let i = 0; i < 2; i++) { const ph = md(t * 0.9 - hh(gx, gy, 91 + i) * 2 - i * 0.37, 1), k = Math.exp(-ph * 5); Q.glow(V.sx(cx + (hh(gx, gy, 93 + i) - 0.5) * C2), V.sy(cy + (hh(gx, gy, 95 + i) - 0.5) * R2), T * (2.2 + k * 1.6), i ? AMBER : PINK, (0.08 + 0.22 * k) * dk, 0.4); } } } }
    if (L.bolts && !lf) { // the void's lightning: a new fork every ~1.2 s somewhere over or under the land (in the world)
      if (!SKYB.length || t - SKYB[SKYB.length - 1].t0 > 0.9 + hh(Math.floor(t), 7, 9) * 0.8 || t < SKYB[SKYB.length - 1].t0) { const cx = (W / 2 - V.sx(0)) / T, up = Math.random() < 0.5, x0 = cx + (Math.random() - 0.5) * W / T * 0.9, ya = up ? V.top - 9 - Math.random() * 3 : V.bot + 4 + Math.random() * 2;
        SKYB.push({ t0: t, x0, ya, x1: x0 + (Math.random() - 0.5) * 4, yb: ya + (up ? 5 + Math.random() * 2 : 3 + Math.random() * 2), sd: Math.random() * 90 }); if (SKYB.length > 6) SKYB.shift(); STATS.bolts++; }
      for (const b of SKYB) { const u = (t - b.t0) / 0.28; if (u < 0 || u > 1) continue; const ax = V.sx(b.x0), ay = V.sy(b.ya), bx = V.sx(b.x1), by = V.sy(b.yb), dx = (bx - ax) / 2, dy = (by - ay) / 2, l = Math.hypot(dx, dy) || 1;
        Q.quad(571, ax + dx, ay + dy, dx, dy, -dy / l * T * 1.6, dx / l * T * 1.6, '#B070FF', 0.9, b.sd, u, 0.8); Q.glow(bx, by, T * 2, VIOLET, 0.3 * (1 - u)); Q.glow(ax + dx, ay + dy, T * 4, VIOLET, 0.08 * (1 - u), 0.6); } }
    const C = 5, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T, gx0 = Math.floor((camX - W / 2 / T) / C) - 1, gx1 = Math.ceil((camX + W / 2 / T) / C) + 1, gy0 = Math.floor((camY - H / 2 / T) / C) - 1, gy1 = Math.ceil((camY + H / 2 / T) / C) + 1;
    const mc = L.depth === 'coolant' ? TEAL_HI : L.depth === 'pit' ? '#FFD0A0' : VIOLET_HI;
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { if (hh(gx, gy, 91) > (lf ? 0.3 : 0.6)) continue; const ph = hh(gx, gy, 92), u = md(t * 0.05 * (0.6 + ph) + ph, 1), xw = (gx + hh(gx, gy, 93)) * C + (u - 0.5) * C * 0.6, yw = (gy + hh(gx, gy, 94)) * C - u * C * 1.4;
      const X = V.sx(xw), Y = V.sy(yw); if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue; const a = Math.sin(u * Math.PI) * 0.5; Q.glow(X, Y, T * 0.1, mc, a * 0.5); Q.glow(X, Y, T * 0.03, '#FFFFFF', a * 0.8); } }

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
      paint(c, S, R) { c.fillStyle = L.base; c.fillRect(0, 0, S, S); for (let i = 0; i < 20; i++) { c.fillStyle = land === 'coolant' ? `rgba(120,240,220,${0.08 + R() * 0.2})` : land === 'engineheart' ? `rgba(255,160,200,${0.08 + R() * 0.2})` : `rgba(220,180,255,${0.1 + R() * 0.3})`; c.beginPath(); c.arc(R() * S, R() * S, R() < 0.1 ? 1.2 : 0.6, 0, TAU); c.fill(); } },
      back(c, o) { let V = null; const Lv = LIVE;
        if (Lv && Lv.X && Lv.land === land) { try { V = view(Lv.X, land); V.W = o.W; V.H = o.H; V.k = o.k || 1; V.t = o.t; } catch (e) { V = null; } }
        if (!V) { const T = Math.max(24, Math.min(o.W, o.H) / 10), cx = o.wx / T, cy = o.wy / T; V = { W: o.W, H: o.H, T, sx: x => (x - cx) * T + o.W / 2, sy: y => (y - cy) * T + o.H / 2, t: o.t, land, top: cy - 6, bot: cy + 6, k: o.k || 1 }; }
        const rn = Lv && Lv.X ? seenRects(Lv.X, o.W, o.H) : 0, gn = rn > 0 ? coarse(SRC, rn) : 0;
        if (rn < 0) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); STATS.hidden = (STATS.hidden || 0) + 1; return; }
        try { vista(c, V, { gpu: !!(Lv && Lv.X), rn, rects: SRC, gn, grects: GRC }); } catch (e) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); } } }; }
  const OLDB = {};
  function install() { if (typeof BIOMES === 'undefined') return; for (const [gap, land] of Object.entries(LAND_OF)) { const B = BIOMES[land]; if (!B || B.__ysky) continue; B.__ysky = 1; const old = B.gap; OLDB[land] = old;
    try { Object.defineProperty(B, 'gap', { configurable: true, enumerable: true, get: () => (off() || !(HAS_W && window.BELPROPS) ? old : gap), set: () => {} }); } catch (e) { B.gap = gap; } } }
  install();

  /* ======================= the stage: its land's top and bottom edges ======================= */
  function stageOf(X) { const M = X.M, F = X.F || {}, land = LANDS[F.biome] ? F.biome : 'wreckfield', TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
    let y0 = 1e9, y1 = -1e9; if (M && M.G) { const G = M.G, MW = M.MW, MH = M.MH; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const g = G[y * MW + x]; if (g !== TG && g !== TS) { if (y < y0) y0 = y; if (y > y1) y1 = y; } } }
    if (!(y1 >= y0)) { y0 = X.me.y - 8; y1 = X.me.y + 8; } return { X, land, top: y0, bot: y1 + 1 }; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.yuggoth; if (!Rf || Rf.__ysky) return; Rf.__ysky = 1;
    const oe = Rf.everyStage; Rf.everyStage = function (X) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; } try { LIVE = X.F && X.F.fiend ? null : stageOf(X); SKYB.length = 0; } catch (e) { LIVE = null; } return a; };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { hookArena(); b = warm(P); } catch (e) {} return a.concat(b); }; } catch (e) {} }
  hookRift();
  function release() { const n = CACHE.size; CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); CACHE.clear(); STATS.released += n; SKYB.length = 0; }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__ysky) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; } }; for (const k in od) f[k] = od[k]; f.__ysky = 1; DunWorld.dropProps = f; } catch (e) {} }
  hookRelease();
  function warm(P) { if (off() || !P || !(P.T > 0) || !P.F) return []; const land = LANDS[P.F.biome] ? P.F.biome : null; if (!land) return []; const L = LANDS[land], k = Math.min(3, P.k || 1), T = P.T, jobs = [], job = f => jobs.push(() => { try { f(); } catch (e) {} });
    job(() => rangeStrip(land, 'range2', sP(T * k))); job(() => rangeStrip(land, 'range', sP(T * k))); job(() => (L.depth === 'void' ? seaStrip(land, sP(T * k)) : depthTile(land, sP(T * k)))); if (L.stars) job(() => starTile(Math.min(2, k)));
    for (const layer of ['deep', 'far', 'near']) job(() => farTile(land, layer, Math.min(layer === 'deep' ? 12 : layer === 'far' ? 18 : 24, pP(Math.min(T * FAR[layer].z, (P.H || 1e9) / FAR[layer].cap) * k))));   /* v539 YB: and the deep field */   /* v537 YS */
    if (P.F.fiend) return jobs;
    for (const it of L.isles) { job(() => isle(land, it.v, pP(T * k * it.s))); if (it.prop && HAS_W && window.YUG_PROPS) job(() => window.YUG_PROPS.sprite(it.prop, it.v % 2, Math.round(T * k * it.s * 0.7), L.L)); }
    return jobs; }

  /* ======================= the arenas: the fight's cached sky is this view, still; its floor carries the land's texture ======================= */
  const MINE = { khaal: 'wreckfield', ixvorra: 'coolant', nyarzhul: 'engineheart' };
  function wrapDef(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__ysky || typeof D.sky !== 'function') return; D.__ysky = 1; const os = D.sky;
      D.sky = function (c, W, H, t, cam, T) { if (!off() && HAS_W && window.BELPROPS && cam && T > 0) { try { c.save(); const land = MINE[id], V = { W, H, T, sx: x => (x - cam.x) * T + W / 2, sy: y => (y - cam.y) * T + H / 2, t: 0, land, top: cam.y - (id === 'nyarzhul' ? 17 : 15), bot: cam.y + 14, k: kOf(c) }; vista(c, V, { gpu: false, still: true }); c.restore(); STATS.arena++; return; } catch (e) { try { c.restore(); } catch (e2) {} } }
        return os.apply(this, arguments); }; } catch (e) {} }
  /* the arenas' floors: the fight's own ground (its shape, its marks, the channels, the gantry) painted as before, then the land's
     floor texture (20u6d: plates in scorched grit, the vaults' deck, flesh over steel) laid into it with an overlay and a soft
     light, so it carries the land's detail and light at the lands' grain without changing what it shows */
  const LN = { khaal: 'wreck', ixvorra: 'cool', nyarzhul: 'heart' }, SHAPE = { khaal: R => [R + 0.05, R + 0.05], ixvorra: R => [R + 0.05, R + 0.05], nyarzhul: () => [17, 12] };
  function wrapGround(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__yskyg || typeof D.paintGround !== 'function') return; D.__yskyg = 1; const og = D.paintGround;
      D.paintGround = function (c, A2) { const r = og.apply(this, arguments); if (off() || !(HAS_W && window.YUG_PROPS && window.BELPROPS)) return r;
        try { const m = c.getTransform(), P = Math.max(8, Math.min(72, Math.round(Math.hypot(m.a, m.b)))), t = window.YUG_PROPS.tex('floor:' + LN[id], P); if (!t) return r; const [RX, RY] = SHAPE[id](A2.R);
          const pat = c.createPattern(t.cv, 'repeat'); if (!pat) return r; try { pat.setTransform(new DOMMatrix([1 / t.P, 0, 0, 1 / t.P, 0, 0])); } catch (e) { return r; }
          c.save(); c.beginPath(); c.ellipse(0, 0, RX, RY, 0, 0, TAU); c.clip(); c.fillStyle = pat; c.globalCompositeOperation = 'overlay'; c.globalAlpha = id === 'ixvorra' ? 0.55 : 0.75; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2);
          c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.4; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2);
          const g = c.createRadialGradient(0, 0, Math.min(RX, RY) * 0.5, 0, 0, Math.max(RX, RY) + 0.2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, id === 'ixvorra' ? 'rgba(2,12,16,.3)' : 'rgba(8,2,14,.32)'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = g; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2); c.restore(); STATS.arenaFloor = (STATS.arenaFloor || 0) + 1; } catch (e) {}
        return r; }; } catch (e) {} }
  function hookArena() { for (const id in MINE) { wrapDef(id); wrapGround(id); } }
  if (typeof setTimeout === 'function') setTimeout(() => hookArena(), 0);

  const API = { vista, view, release, warm, LANDS, FARC, farTile, STORM, stageOf, install, OLDB, rangeStrip, seaStrip, isle, seenRects, arena: { hook: hookArena, MINE },
    get LIVE() { return LIVE; }, set LIVE(v) { LIVE = v; },
    get stats() { return Object.assign({ cached: CACHE.size, px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) }, STATS); } };
  if (HAS_W) window.YUG_SKY = API;
  return API;
})();
