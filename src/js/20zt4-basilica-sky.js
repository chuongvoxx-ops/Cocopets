/* ---------- v478 BE: the Basilica of the Veiled Eye's far views (Rift 09: its three lands and its three boss arenas) ----------
   What is seen past the edge of the playable land, at Rifts 06-08's standard (20u6e, 20zb4, 20zi4). Each land is one landscape fixed in the
   world (a thing's place on the screen is its place in the world minus the camera: nothing slides with the camera, nothing pops when the
   stage changes; the layout repeats along x every `per` tiles). Over the land's top edge is its skyline; under its bottom edge the chasm
   the monastery hangs over; beside it the gulf between:
     cloister (the Outer Cloister): a mountain dusk (slate going to a rose-ochre horizon), a low pale sun in the haze; far peaks with their
       calcite crests lit; the outer colonnade of the basilica (tall narrow pillars, lintels, now and then a monolith of closed eyelids),
       shafts of the slits' red light falling through the haze; far below the chasm's mist, its crests warm; calcite slabs drifting with
       a pillar, a beast, a banner standing on them; chalk motes.
     courtyard (the Calcite Courtyard): open night over the court, lavender and stars; far spires of the stone organism (sharp calcite-and-
       navy shards); veiled arches; a vast pale veil hanging in the sky and swaying (BE-FX 755); far below calcite mist glowing lavender;
       slabs drifting with an arch, a basin, a spire.
     sanctuary (the Petrified Sanctuary): the dark of the inner sanctuary: the vault's far wall with its tall slits burning red and the great
       sealed eye carved in it (its lid's seam faintly lit); ruined horn-columns and petrified plants; red shafts falling (BE-FX 754); far
       below a red haze breathing; slabs drifting with a horn, a shrine, a plant.
   Pictures (the skylines, the depths, the stars, the sun, the wall's eye: 2D painted once per sharpness; the drifting slabs: BELPROPS.kit
   with BAS_PROPS's materials in each land's light) are kept until the stage closes (DunWorld.dropProps, chained). The light is the GPU
   painter's (FGFX: BE-FX 754, 755 and glows; the shared 621 for the mist's drift), lowFx respected, laid only where the far view can be
   seen (the gaps' rectangles). Without the GPU the pictures stay and the light is left out.
   The arenas (the Ossuary, the Reliquary, the Sanctuary of the Veiled Eye): the fight's cached sky is its land's view, still
   (FIEND_DEFS[id].sky wrapped at run time, or given to Gharaal's fight, which had none), and their floors carry the land's material grain
   laid into them (FIEND_DEFS[id].paintGround wrapped: the fight's own ground painted first as before).
   Hooks: BIOMES.cloister / courtyard / sanctuary .gap -> 'veilclo' / 'veilcrt' / 'veilsnc' (getters: the old 'veilchasm' while window.__BSKY
   is 0 or the painter is off); RIFT_BY_ID.basilica.everyStage (chained) and .preload (chained). window.__BSKY = 0 turns all of it off;
   __BSKY_GL = 0 the GPU's part only. API (global BAS_SKY).
   v619 B2: when BAS_SKY2 (20zt4b) is present the far views are its layered, world-anchored parallax landscapes (made for fight stages
   that float over open void, and used by the trial stages and the arenas' still skies too); vista() hands the frame to BAS_SKY2.draw,
   warm() returns its bake jobs, release() frees its pictures. window.__BSKY2 = 0 restores the v478 views below. */
var BAS_SKY = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__BSKY === 0 || window.__BASP === 0);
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
  const RED = '#BF675D', RED_HI = '#E08A7E', LAV = '#C9C5EC', CAL_HI = '#F0EBDB';

  /* ======================= the lands ======================= (ys: tiles relative to the land's top edge (t) or bottom edge (b)) */
  const LANDS = {
    cloister: { gap: 'veilclo', base: '#0C0A0E', per: 40, L: 'clo', zen: '#120E16', sky: '#2C2230', hor: '#7A5244', deep: '#0C0A0E', sea: '#3A3036', seaHi: '#C8B49C', seaSh: '#08060A', depth: 'mist', stars: 0,
      range: { t: -0.8, h: 5.2, sh: '#141216', lit: '#CFC6AE', rim: '#F0EBDB', haze: '#3A2A30', seed: 11, style: 'colonnade', lights: ['#E08A7E'] }, range2: { t: -2.6, h: 5.6, sh: '#1E1A22', lit: '#8A7468', rim: '#F4DCC0', haze: '#5A3E3C', seed: 17, style: 'peaks', lights: [] },
      sun: { fx: 0.72, t: -8.2, r: 1.5, col: '#F4D8A8' }, shafts: { col: '#D27F70', n: 3 }, drift: '#C8B49C', motes: CAL_HI,
      isles: [{ fx: 0.14, b: 5, s: 1.0, v: 0, prop: 'narrowpillar', pv: 0 }, { fx: 0.55, b: 9, s: 0.8, v: 1, prop: 'beaststatue', pv: 1 }, { fx: 0.86, b: 4, s: 0.7, v: 2, prop: 'stonebanner', pv: 0 }, { fx: 0.4, t: -3.4, s: 0.5, v: 1, prop: null }] },
    courtyard: { gap: 'veilcrt', base: '#06061A', per: 36, L: 'crt', zen: '#03030E', sky: '#12123A', hor: '#3A3870', deep: '#07071A', sea: '#2E2C5C', seaHi: '#C9C5EC', seaSh: '#04041A', depth: 'glow', stars: 1,
      range: { t: -0.8, h: 5.0, sh: '#16172A', lit: '#7E80A8', rim: '#E4E2F4', haze: '#22224A', seed: 23, style: 'arcade', lights: ['#C4B38C'] }, range2: { t: -3.0, h: 6.0, sh: '#101028', lit: '#4A4A78', rim: '#C9C5EC', haze: '#1E1E48', seed: 29, style: 'spires', lights: ['#C9C5EC'] },
      veil: { fx: 0.5, t: -12.5, w: 16, h: 6.5, col: LAV }, drift: '#8A86C8', motes: LAV,
      isles: [{ fx: 0.18, b: 5, s: 1.0, v: 0, prop: 'veilarch', pv: 0 }, { fx: 0.6, b: 8.5, s: 0.8, v: 1, prop: 'purifybasin', pv: 0 }, { fx: 0.88, b: 4, s: 0.7, v: 2, prop: 'eyespire', pv: 1 }, { fx: 0.4, t: -3.6, s: 0.55, v: 1, prop: null }] },
    sanctuary: { gap: 'veilsnc', base: '#070304', per: 40, L: 'snc', zen: '#030102', sky: '#100809', hor: '#3A1612', deep: '#070304', sea: '#3A1410', seaHi: '#E08A7E', seaSh: '#050203', depth: 'ember', stars: 0,
      range: { t: -0.8, h: 5.4, sh: '#0E0C0E', lit: '#6A6460', rim: '#E08A7E', haze: '#24100E', seed: 31, style: 'horns', lights: [] }, range2: { t: -3.2, h: 7.0, sh: '#0C0809', lit: '#2E2426', rim: '#BF675D', haze: '#1E0C0A', seed: 37, style: 'vault', lights: ['#E06A5A', '#FF8A7A'] },
      weye: { fx: 0.5, t: -8.6, w: 6.5 }, shafts: { col: '#D86A5E', n: 4 }, drift: '#B0584C', motes: RED_HI,
      isles: [{ fx: 0.16, b: 5, s: 1.0, v: 0, prop: 'hornpillar', pv: 0 }, { fx: 0.58, b: 8.5, s: 0.8, v: 1, prop: 'eyeshrine', pv: 0 }, { fx: 0.87, b: 4, s: 0.7, v: 2, prop: 'petrifiedplant', pv: 1 }, { fx: 0.38, t: -3.4, s: 0.5, v: 1, prop: null }] } };
  const LAND_OF = {}; for (const k in LANDS) LAND_OF[LANDS[k].gap] = k;

  /* ======================= the pictures ======================= */
  const CACHE = new Map();
  const keep = (key, f) => { let s = CACHE.get(key); if (s) return s; const t0 = now(); s = f(); if (s) { CACHE.set(key, s); STATS.painted++; STATS.paintMs += now() - t0; } return s; };
  // the skyline behind the land's top edge, per tiles wide (it repeats), h tall, in its style:
  //   peaks: far mountains, sharp, their calcite crests lit on one flank        colonnade: tall narrow pillars and lintels, a monolith now and then
  //   spires: the stone organism's sharp shards heaved up, lit on one face      arcade: veiled arches in a row, their veils pale
  //   vault: the sanctuary's far wall, tall slits burning red in it             horns: ruined horn-columns leaning, petrified plants between
  function rangeStrip(land, which, P) { const L = LANDS[land], R0 = L[which], per = L.per; return keep(`range|${land}|${which}|${P}`, () => {
    const W = Math.round(per * P), H = Math.round(R0.h * P), cv = mkc(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, lit = hex(R0.lit), sh = hex(R0.sh), rim = hex(R0.rim), hz = hex(R0.haze), sty = R0.style, LC = R0.lights.map(hex);
    const ridge = new Float32Array(W + 1), kindA = new Uint8Array(W + 1), faceA = new Float32Array(W + 1), seg = (u, w) => { const i = Math.floor(u / w); return { i, f: md(u, w) / w, h: hh(md(i, Math.round(per / w)), 1, R0.seed) }; };
    for (let x = 0; x <= W; x++) { const u = x / P; let r, kd = 0, fc = 0.5;
      if (sty === 'peaks') { const p1 = pf1(u / per * 6, 6, R0.seed), s = seg(u, 5), pk = Math.max(0, 1 - Math.abs(s.f - 0.5) * 2 / (0.6 + 0.4 * s.h)); r = 0.3 + 0.45 * Math.pow(p1, 1.4) + 0.32 * Math.pow(pk, 1.6) * s.h + 0.02 * pn1(u / per * 80, 80, R0.seed + 1); fc = s.f < 0.5 ? 1 : 0; }
      else if (sty === 'colonnade') { const s = seg(u, 1.6), cx = Math.abs(s.f - 0.5) * 2, mono = hh(Math.floor(u / 9.6), 3, R0.seed) < 0.3 && Math.abs(md(u, 9.6) / 9.6 - 0.5) < 0.18; r = 0.18 + 0.05 * pf1(u / per * 20, 20, R0.seed);
        if (mono) { const q = Math.abs(md(u, 9.6) / 9.6 - 0.5) / 0.18; r = Math.max(r, 0.7 * Math.sqrt(Math.max(0, 1 - q * q))); kd = 3; }
        else if (cx < 0.16) { r = 0.82 + 0.06 * s.h; kd = 1; fc = s.f < 0.5 ? 1 : 0.35; } else if (s.h > 0.35 && cx > 0.16) { r = 0.8; kd = 2; } }
      else if (sty === 'spires') { const s = seg(u, 2.2), cx = Math.abs(s.f - 0.5 - (hh(s.i, 7, R0.seed) - 0.5) * 0.3) * 2, tall = 0.35 + 0.6 * s.h; r = 0.15 + 0.12 * pf1(u / per * 14, 14, R0.seed); const sp = tall * (1 - cx / (0.55 + 0.25 * s.h)); if (sp > r) { r = sp; kd = 1; fc = s.f < 0.5 ? 1 : 0; } }
      else if (sty === 'arcade') { const s = seg(u, 3.4), fx = s.f * 2 - 1, ax = Math.abs(fx); r = ax > 0.8 ? 0.72 : ax > 0.62 ? 0.72 : 0.72; kd = ax > 0.8 ? 1 : 2; if (s.h < 0.2) { r = 0.3 + 0.08 * pf1(u / per * 10, 10, R0.seed); kd = 0; } }
      else if (sty === 'vault') { r = 0.9 + 0.06 * pf1(u / per * 6, 6, R0.seed); kd = 1; }
      else { const s = seg(u, 2.6), lean = (hh(s.i, 9, R0.seed) - 0.5) * 0.5, cx = (s.f - 0.5 - lean * 0.3) * 2, w = 0.32 - 0.1 * s.h; r = 0.16 + 0.1 * pf1(u / per * 16, 16, R0.seed); if (s.h > 0.3 && Math.abs(cx) < w) { r = Math.max(r, (0.45 + 0.5 * s.h) * (1 - Math.pow(Math.abs(cx) / w, 6) * 0.2)); kd = 1; fc = cx < 0 ? 1 : 0.2; } else if (s.h <= 0.3 && Math.abs(cx) < 0.6) { r = Math.max(r, 0.3 * (1 - Math.abs(cx) / 0.6) + 0.12); kd = 2; } }
      ridge[x] = H * clamp(r, 0.04, 0.98); kindA[x] = kd; faceA[x] = fc; }
    for (let x = 0; x < W; x++) { const top = H - ridge[x], u = x / P;
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const dz = (y - top) / P, k = (y - top) / Math.max(1, H - top), zz = (H - y) / P; let r, g, b, lk = 0, lc = null; const kd = kindA[x];
        const sl = (ridge[Math.min(W, x + 2)] - ridge[Math.max(0, x - 2)]) / 4, face = sty === 'peaks' || sty === 'spires' || sty === 'horns' ? faceA[x] * 0.8 + 0.1 : ss(-0.35, 0.35, sl * 1.4 + 0.15);
        let s0 = clamp(face * 0.75 + 0.15 * fbm(u * 0.8, zz * 0.8, R0.seed) - dz * 0.12, 0, 1);
        if (sty === 'colonnade') { if (kd === 2) { const band = Math.abs(zz - R0.h * 0.74) < 0.12; s0 = band ? 0.35 : 0.08; } else if (kd === 3) { s0 = 0.18; const eyeY = R0.h * 0.42, ex = (md(u, 9.6) / 9.6 - 0.5) / 0.14; if (Math.abs(zz - eyeY - 0.25 * (1 - ex * ex)) < 0.08 && Math.abs(ex) < 1) s0 = 0.75; } else if (kd === 0) s0 = 0.12;
          if (kd === 1 && Math.abs(zz - R0.h * 0.68) < 0.06) { lk = 0.5; lc = hex('#A18E65'); } }
        if (sty === 'arcade') { const s = seg(u, 3.4), fx = s.f * 2 - 1; if (kd === 2) { const ar = Math.abs(fx) / 0.62, inA = zz < R0.h * 0.72 * (0.6 + 0.4 * Math.sqrt(Math.max(0, 1 - ar * ar))) && zz > 0.2; s0 = inA ? 0.55 + 0.1 * Math.sin(fx * 9) : 0.22; if (inA && LC.length) { lk = 0.15; lc = LC[0]; } } if (Math.abs(zz - R0.h * 0.74) < 0.08) { lk = 0.45; lc = LC[0]; } }
        if (sty === 'vault') { const sx = md(u, 4.5) / 4.5, slit = Math.abs(sx - 0.5) < 0.035 && zz > R0.h * 0.25 && zz < R0.h * 0.85; s0 = 0.25 + 0.2 * fbm(u * 0.5, zz * 0.5, R0.seed) + (md(zz * 1.5, 1) < 0.05 ? -0.1 : 0); if (slit && LC.length) { lk = 0.9 - 0.4 * Math.abs(sx - 0.5) / 0.035; lc = LC[Math.floor(hh(Math.floor(u / 4.5), 2, R0.seed) * LC.length)]; } else if (Math.abs(sx - 0.5) < 0.1 && zz > R0.h * 0.25 && zz < R0.h * 0.85) { lk = 0.1; lc = LC[0]; } }
        if (sty === 'horns') { if (kd === 1) { const rib = md(zz * 4, 1) < 0.12; if (rib) s0 *= 0.7; } }
        if (sty === 'spires' && kd === 1 && LC.length) { const sm = Math.abs(fbm(u * 2, zz * 2, R0.seed + 3) - 0.5) < 0.02; if (sm) { lk = 0.35; lc = LC[0]; } }
        r = lerp(sh[0], lit[0], s0); g = lerp(sh[1], lit[1], s0); b = lerp(sh[2], lit[2], s0);
        const cr = Math.exp(-dz * dz / 0.004) * (sty === 'peaks' || sty === 'spires' ? ss(0.3, 0.9, face) : sty === 'vault' ? 0.2 : 0.7); r = lerp(r, rim[0], cr * 0.8); g = lerp(g, rim[1], cr * 0.8); b = lerp(b, rim[2], cr * 0.8);
        if (sty === 'peaks' && zz > R0.h * 0.62 && face > 0.6) { const snow = ss(0.55, 0.75, fbm(u * 2, zz * 3, R0.seed + 9)); r = lerp(r, 230, snow * 0.6); g = lerp(g, 218, snow * 0.6); b = lerp(b, 196, snow * 0.6); }
        const hzk = ss(0.35, 1, k) * 0.6; r = lerp(r, hz[0], hzk); g = lerp(g, hz[1], hzk); b = lerp(b, hz[2], hzk);
        if (lk > 0 && lc) { r = lerp(r, lc[0], lk); g = lerp(g, lc[1], lk); b = lerp(b, lc[2], lk); }
        const i = (y * W + x) * 4, aa = y < top + 1 ? clamp(y + 1 - top, 0, 1) : 1; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255 * aa; } }
    c.putImageData(im, 0, 0); return { cv, P, W, H }; }); }
  // the chasm far below: mist billowing (its crests warm in the dusk), the calcite mist glowing lavender, the red haze breathing
  function seaStrip(land, P) { const L = LANDS[land], per = L.per; return keep(`sea|${land}|${P}`, () => {
    const W = Math.round(per * P), H = Math.round(6 * P), cv = mkc(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, hi = hex(L.seaHi), mid = hex(L.sea), sh = hex(L.seaSh);
    for (let x = 0; x < W; x++) { const u = x / P, top = P * (0.5 + 1.0 * pf1(u / per * 9, 9, 41) + 0.35 * pn1(u / per * 31, 31, 43));
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const dz = (y - top) / P, bil = pvn(u * 0.6, dz * 0.8, Math.round(per * 0.6), 45), b2 = pvn(u * 1.5, dz * 1.6, Math.round(per * 1.5), 47), rimk = ss(0.6, 0.0, dz) * (0.55 + 0.45 * bil);
        const k = clamp(rimk * (L.depth === 'ember' ? 0.75 : L.depth === 'glow' ? 0.85 : 0.7) + 0.12 * bil + 0.06 * b2 + 0.06 - dz * 0.07, 0, 1), i = (y * W + x) * 4;
        d[i] = k > 0.5 ? lerp(mid[0], hi[0], (k - 0.5) * 2) : lerp(sh[0], mid[0], k * 2); d[i + 1] = k > 0.5 ? lerp(mid[1], hi[1], (k - 0.5) * 2) : lerp(sh[1], mid[1], k * 2); d[i + 2] = k > 0.5 ? lerp(mid[2], hi[2], (k - 0.5) * 2) : lerp(sh[2], mid[2], k * 2);
        d[i + 3] = 255 * clamp(y + 1 - top, 0, 1) * (1 - ss(4.5, 6, dz + top / P)); } }
    c.putImageData(im, 0, 0); return { cv, P, W, H }; }); }
  // a low pale sun in the haze (the cloister's dusk)
  function sunPic(land, P) { const M = LANDS[land].sun; return keep(`sun|${land}|${P}`, () => { const R = M.r * P, S = Math.ceil(R * 2 + 8), cv = mkc(S, S), c = cv.getContext('2d'), o = S / 2;
    const g = c.createRadialGradient(o - R * 0.2, o - R * 0.25, R * 0.1, o, o, R); g.addColorStop(0, '#FFF6E2'); g.addColorStop(0.7, '#F4D8A8'); g.addColorStop(1, '#E2B486'); c.fillStyle = g; c.beginPath(); c.arc(o, o, R, 0, TAU); c.fill();
    c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(120,80,70,.18)'; c.fillRect(0, o - R * 0.1 + i * R * 0.28, S, R * 0.07); } return { cv, R, S }; }); }
  // the great sealed eye carved in the sanctuary's far wall: a vast almond of pale stone in a dark brow, its seam, three lashes
  function weyePic(land, P) { const E = LANDS[land].weye; return keep(`weye|${land}|${P}`, () => { const w = E.w * P, h = w * 0.3, S = [Math.ceil(w * 1.3), Math.ceil(h * 2.6)], cv = mkc(S[0], S[1]), c = cv.getContext('2d'), ox = S[0] / 2, oy = S[1] / 2;
    const alm = (k, dy) => { c.beginPath(); c.moveTo(ox - w / 2 * k, oy + dy); c.quadraticCurveTo(ox, oy - h * 1.6 * k + dy, ox + w / 2 * k, oy + dy); c.quadraticCurveTo(ox, oy + h * 1.6 * k + dy, ox - w / 2 * k, oy + dy); c.closePath(); };
    alm(1.18, 0); c.fillStyle = '#120C0D'; c.fill(); alm(1.0, 0); const g = c.createLinearGradient(0, oy - h, 0, oy + h); g.addColorStop(0, '#6A605A'); g.addColorStop(0.55, '#3E3634'); g.addColorStop(1, '#221C1C'); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(10,6,6,.85)'; c.lineWidth = Math.max(1.5, h * 0.06); c.beginPath(); c.moveTo(ox - w * 0.45, oy + h * 0.05); c.quadraticCurveTo(ox, oy + h * 0.55, ox + w * 0.45, oy + h * 0.05); c.stroke();
    c.lineWidth = Math.max(1, h * 0.04); for (const u of [-0.22, 0, 0.22]) { c.beginPath(); c.moveTo(ox + u * w, oy + h * 0.45); c.lineTo(ox + u * w * 1.2, oy + h * 0.95); c.stroke(); }
    c.fillStyle = 'rgba(161,142,101,.55)'; c.fillRect(ox - w * 0.62, oy - h * 1.7, w * 1.24, Math.max(2, h * 0.08)); return { cv, w, h, S }; }); }
  // the stars (the courtyard's open sky only)
  function starTile(land, P) { return keep(`stars|${land}|${P}`, () => { const N = 8, S = Math.round(N * P), cv = mkc(S, S), c = cv.getContext('2d'), R = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)(land.length * 977 + 5);
    for (let i = 0; i < 120; i++) { const x = R() * S, y = R() * S, b = R(), sz = b > 0.96 ? P * 0.05 : b > 0.8 ? P * 0.032 : P * 0.018, col = R() < 0.2 ? '201,197,236' : R() < 0.1 ? '240,220,190' : '255,255,255'; c.fillStyle = `rgba(${col},${0.25 + R() * 0.6})`; c.beginPath(); c.arc(x, y, Math.max(0.5, sz), 0, TAU); c.fill(); }
    return { cv, S, N }; }); }
  // a slab drifting in the gulf (the kit): a broken piece of the basilica's floor, flagstones on top, basalt and rubble under it
  function isle(land, v, P) { const A = HAS_W && window.BAS_PROPS, B = HAS_W && window.BELPROPS, Y = HAS_W && window.YUG_PROPS; if (!A || !B || !B.kit || !Y || !Y.kitx) return null; const L = LANDS[land].L;
    return keep(`isle|${land}|${v}|${P}`, () => { const K = B.kit, X = Y.kitx, X2 = A.kitx, w = [1.7, 1.25, 1.0][v % 3], S = K.surface(-w - 0.5, -0.9, w + 0.5, 3.0, P), sd = 300 + v * 17; X2.setKit(K);
      try { X2.lit(K, L, () => { const R = K.R1(sd), top = (u, vv, s2, t) => L === 'crt' ? X2.navyM(u, vv, s2, t) : L === 'snc' ? X2.basM(u, vv, s2, t, true) : X2.calcM(u, vv, s2, t);
          X.lump(K, S, 0, 0.55, w * 0.95, 0.95, { amp: 0.16, fr: 2.6, sd, bump: 0.5, leaf: 6, mat: (dx, dy, ao, e, nz, wx, wy) => { X2.basM(wx * 1.3, wy * 2.4, sd, 0.85); K.M.ao *= 1 - 0.45 * ss(0.3, 1.4, wy); } }); S.unlock();
          for (let i = 0; i < 4; i++) { const x = (R() - 0.5) * w * 1.4, y = 1.1 + R() * 0.6, r = 0.15 + R() * 0.2; X.lump(K, S, x, y, r, r * 0.8, { amp: 0.2, fr: 3, sd: sd + i * 5, bump: 0.5, leaf: 8, mat: (dx, dy, ao, e, nz, wx, wy) => X2.basM(wx * 2, wy * 2, sd + i, 0.75) }); } S.unlock();
          K.rbox(S, 0, 0.08, w + 0.02, 0.4, -0.02, 0.16, 0.04, (f, u, vv) => { top(u * 2, vv * 2, sd, f === 't' ? 1.05 : 0.88); if (f === 't' && Math.abs(((u * 1.4) % 1 + 1) % 1 - 0.5) > 0.47) K.M.ao *= 0.6; }); S.unlock();
          const c = S.c; c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, 1.0, 0, 3.0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(-w - 0.5, 1.0, w * 2 + 1, 2.0); c.restore();
          K.ink(S, X2.INK[L], 0.35); }); }
      catch (e) { if (typeof console !== 'undefined') console.warn('BAS_SKY isle', e); S.cv.width = S.cv.height = 1; return null; }
      const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1; return { cv, ax: S.ax, ay: S.ay, P }; }); }
  const LADDER = [12, 18, 24, 32, 44, 60];
  const pP = want => LADDER.find(q => q >= want) || LADDER[LADDER.length - 1];
  const sP = Tk => Math.min(60, pP(Tk * 0.55));

  /* ======================= the view ======================= */
  let LIVE = null;
  function view(X, land) { const T = X.Tz(), L = LIVE; return { W: X.W(), H: X.H(), T, sx: X.sx, sy: X.sy, t: X.g ? X.g.t : now() / 1000, land, top: L ? L.top : X.me.y - 8, bot: L ? L.bot : X.me.y + 8, xa: L && L.xa != null ? L.xa : X.me.x, k: 1 }; }
  function each(V, per, fx, r, f) { const camX = (V.W / 2 - V.sx(0)) / V.T, lo = camX - V.W / 2 / V.T - r, hi = camX + V.W / 2 / V.T + r;
    for (let n = Math.floor((lo - fx * per) / per); n <= Math.ceil((hi - fx * per) / per); n++) { const xw = fx * per + n * per; if (xw < lo || xw > hi) continue; f(xw, n); } }
  function blitPart(c, cv, x, y, w, h, W, H) { const a0 = Math.max(0, -x / w), a1 = Math.min(1, (W - x) / w), b0 = Math.max(0, -y / h), b1 = Math.min(1, (H - y) / h); if (a1 <= a0 || b1 <= b0) return;
    c.drawImage(cv, a0 * cv.width, b0 * cv.height, (a1 - a0) * cv.width, (b1 - b0) * cv.height, x + a0 * w, y + b0 * h, (a1 - a0) * w, (b1 - b0) * h); }
  const gpuF = () => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__BSKY_GL === 0)) return null; const F = HAS_W && window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  function vista(c, V, o) { o = o || {}; const L = LANDS[V.land]; if (!L) return; STATS.frames++;
    if (o.rn > 0) { const R = o.rects; c.save(); try { c.beginPath(); for (let i = 0; i < o.rn * 4; i += 4) c.rect(R[i], R[i + 1], R[i + 2] - R[i], R[i + 3] - R[i + 1]); c.clip(); vistaIn(c, V, o, L); } finally { c.restore(); } return; }
    vistaIn(c, V, o, L); }
  const S2on = () => HAS_W && window.BAS_SKY2 && window.__BSKY2 !== 0;   // (v619 B2: the layered views for open floating areas, 20zt4b)
  function vistaIn(c, V, o, L) { if (S2on()) { try { if (window.BAS_SKY2.draw(c, V, o)) return; } catch (e) { if (typeof console !== 'undefined') console.warn('BAS_SKY2', e && e.message); } }
    const W = V.W, H = V.H, T = V.T, k = V.k || 1, t = V.t, yt = dy => V.sy(V.top + dy), yb = dy => V.sy(V.bot + dy), lf = lowFx();
    { const y0 = yt(-18), y1 = yt(0), y2 = yb(2), y3 = yb(9), g = c.createLinearGradient(0, y0, 0, y3), span = Math.max(1, y3 - y0), at = y => clamp((y - y0) / span, 0, 1);
      g.addColorStop(0, L.zen); g.addColorStop(at(y1 - T * 5), L.sky); g.addColorStop(at(y1), L.hor); g.addColorStop(clamp(at(y1) + 0.02, 0, 1), L.deep); g.addColorStop(at(y2), L.deep); g.addColorStop(1, L.sea); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (L.stars) { const st2 = starTile(V.land, sP(T * k)), S2 = st2.N * T, ox = md(V.sx(0) * 0.92, S2) - S2, oy = md(V.sy(0) * 0.92, S2) - S2, ylim = yt(-1); for (let x = ox; x < W; x += S2) for (let y = oy; y < Math.min(H, ylim); y += S2) c.drawImage(st2.cv, x, y, S2 + 0.5, S2 + 0.5); }
    const F = o.gpu === false ? null : gpuF();
    if (L.sun) each(V, L.per, L.sun.fx, L.sun.r * 3, xw => { const X = V.sx(xw), Y = yt(L.sun.t), Pm = pP(L.sun.r * T * k * 0.5), m = sunPic(V.land, Pm), sz = m.S / Pm * T; if (Y < -sz * 2 || Y > H + sz * 2) return;
      const gg = c.createRadialGradient(X, Y, L.sun.r * T * 0.8, X, Y, L.sun.r * T * 4); gg.addColorStop(0, 'rgba(244,216,168,.35)'); gg.addColorStop(1, 'rgba(244,216,168,0)'); c.fillStyle = gg; c.fillRect(X - L.sun.r * T * 4, Y - L.sun.r * T * 4, L.sun.r * T * 8, L.sun.r * T * 8); c.drawImage(m.cv, X - sz / 2, Y - sz / 2, sz, sz); });
    for (const which of ['range2', 'range']) { const R0 = L[which], Ptx = sP(T * k), s = rangeStrip(V.land, which, Ptx), wp = L.per * T, Hp = R0.h * T, Y = yt(R0.t) - Hp; if (Y > H || Y + Hp < 0) continue;
      if (which === 'range' && L.weye) each(V, L.per, L.weye.fx, L.weye.w, xw => { const X = V.sx(xw), Yc = yt(L.weye.t), m = weyePic(V.land, pP(T * k * 0.5)), f = T / pP(T * k * 0.5); if (Yc < -m.S[1] * f || Yc > H + m.S[1] * f) return; c.drawImage(m.cv, X - m.S[0] * f / 2, Yc - m.S[1] * f / 2, m.S[0] * f, m.S[1] * f); });
      for (let x = md(V.sx(which === 'range2' ? L.per * 0.37 : 0), wp) - wp; x < W; x += wp) if (x + wp > 0) blitPart(c, s.cv, x, Y, wp + 0.6, Hp + 0.6, W, H);
      const yf = Y + Hp, g = c.createLinearGradient(0, yf - T * 0.8, 0, yf + T * 0.6), hz = L.hor; g.addColorStop(0, hz + '00'); g.addColorStop(0.6, hz); g.addColorStop(1, L.deep); c.fillStyle = g; c.fillRect(0, yf - T * 0.8, W, T * 1.4); }
    { const s = seaStrip(V.land, sP(T * k)), wp = L.per * T, Hp = 6 * T, Y = yb(3.5); if (Y < H && Y + Hp > 0) { for (let x = md(V.sx(0) + t * T * 0.04, wp) - wp; x < W; x += wp) if (x + wp > 0) blitPart(c, s.cv, x, Y, wp + 0.6, Hp, W, H); if (Y + Hp < H) { c.fillStyle = L.seaSh; c.fillRect(0, Y + Hp - 1, W, H - Y - Hp + 1); } } }
    for (const it of L.isles) { const P2 = pP(T * k * it.s), base = it.b != null ? yb(it.b) : yt(it.t); each(V, L.per, it.fx, 4 * it.s + 2, xw => { const X = V.sx(xw), Y = base + Math.sin(t * 0.3 + it.fx * 9) * T * 0.14; if (Y < -T * 6 || Y > H + T * 5) return;
      const s = isle(V.land, it.v, P2); if (!s) return; const f = T * it.s / s.P; c.drawImage(s.cv, X - s.ax * f, Y - s.ay * f, s.cv.width * f, s.cv.height * f);
      if (it.prop && HAS_W && window.BAS_PROPS) window.BAS_PROPS.piece(c, it.prop, it.pv || 0, X, Y - T * 0.05 * it.s, T * it.s * 0.62, { L: L.L }); }); }
    // (the far light in plain 2D, inside the far view's own clip: no GPU pass of its own; the rift's frame keeps one ground pass and at most
    //  one over pass)
    if (o.gpu !== false || !o.still) { try { airLight2D(c, V, L, lf, t); } catch (e) {} }
    void F; }
  const rgbaS = (h, a) => { const q = hex(h); return `rgba(${q[0]},${q[1]},${q[2]},${clamp(a, 0, 1).toFixed(3)})`; };
  const soft = (c, x, y, r, col, a, sy) => { if (!(r > 0.5) || !(a > 0.004)) return; c.save(); c.translate(x, y); if (sy) c.scale(1, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgbaS(col, a)); g.addColorStop(0.4, rgbaS(col, a * 0.45)); g.addColorStop(1, rgbaS(col, 0)); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); };
  function airLight2D(c, V, L, lf, t) { const T = V.T, W = V.W, H = V.H, yt = dy => V.sy(V.top + dy); c.save(); try { c.globalCompositeOperation = 'lighter';   // (try/finally: the canvas's state always given back, even if a gradient throws)
    if (L.sun) each(V, L.per, L.sun.fx, L.per * 0.6, xw => { const X = V.sx(xw), Y = yt(L.sun.t), R = L.sun.r * T; if (Y < -R * 5 || Y > H + R * 5) return; soft(c, X, Y, R * 4.5, '#E8B88A', 0.12); soft(c, X, Y, R * 1.6, '#FFF2DA', 0.16); });
    if (L.weye) each(V, L.per, L.weye.fx, L.per * 0.6, xw => { const X = V.sx(xw), Y = yt(L.weye.t), w = L.weye.w * T; if (Y < -w || Y > H + w) return; const k = 0.75 + 0.25 * Math.sin(t * 0.7); soft(c, X, Y + w * 0.04, w * 0.45, RED_HI, 0.14 * k, 0.12); soft(c, X, Y, w * 0.6, RED, 0.08 * k); });
    // the slits' light falling through the far dark: soft tapering shafts
    if (L.shafts) for (let i = 0; i < (lf ? 1 : L.shafts.n); i++) each(V, L.per, (0.12 + i * 0.27) % 1, 6, xw => { const X = V.sx(xw), Y0 = yt(-L.range2.h - 3), Y1 = yt(0.5); if (Y1 < -T || Y0 > H + T) return; const hgt = Y1 - Y0, dx = hgt * 0.24;
      const g = c.createLinearGradient(0, Y0, 0, Y1); g.addColorStop(0, rgbaS(L.shafts.col, 0)); g.addColorStop(0.35, rgbaS(L.shafts.col, 0.09)); g.addColorStop(0.8, rgbaS(L.shafts.col, 0.05)); g.addColorStop(1, rgbaS(L.shafts.col, 0)); c.fillStyle = g;
      c.beginPath(); c.moveTo(X - T * 0.4, Y0); c.lineTo(X + T * 0.4, Y0); c.lineTo(X + dx + T * 1.2, Y1); c.lineTo(X + dx - T * 1.2, Y1); c.closePath(); c.fill(); });
    // the courtyard's veil: folds of pale light hanging high and swaying, brighter at their hems
    if (L.veil) { const Vl = L.veil; each(V, L.per, Vl.fx, Vl.w, xw => { const X = V.sx(xw), Y = yt(Vl.t), hw = Vl.w * 0.5 * T, hh = Vl.h * 0.5 * T; if (Y < -hh * 2 || Y > H + hh * 2) return; const n = lf ? 6 : 12;
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = X - hw + u * hw * 2 + Math.sin(t * 0.25 + i * 1.7) * T * 0.4, w = hw * 2 / n * (1.2 + 0.4 * Math.sin(i * 2.3)), edge = Math.sin(u * Math.PI), hem = Y + hh * (0.45 + 0.12 * Math.sin(i * 1.9 + t * 0.2));
        const g = c.createLinearGradient(0, Y - hh, 0, hem + T * 0.3); g.addColorStop(0, rgbaS(Vl.col, 0)); g.addColorStop(0.6, rgbaS(Vl.col, 0.05 * edge)); g.addColorStop(0.92, rgbaS(Vl.col, 0.13 * edge)); g.addColorStop(1, rgbaS(Vl.col, 0)); c.fillStyle = g; c.fillRect(x - w / 2, Y - hh, w, hem + T * 0.3 - (Y - hh)); } }); }
    // motes drifting up through the gulf
    const C = 5, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T, gx0 = Math.floor((camX - W / 2 / T) / C) - 1, gx1 = Math.ceil((camX + W / 2 / T) / C) + 1, gy0 = Math.floor((camY - H / 2 / T) / C) - 1, gy1 = Math.ceil((camY + H / 2 / T) / C) + 1;
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { if (hh(gx, gy, 91) > (lf ? 0.3 : 0.6)) continue; const ph = hh(gx, gy, 92), u = md(t * 0.04 * (0.6 + ph) + ph, 1), xw = (gx + hh(gx, gy, 93)) * C + (u - 0.5) * C * 0.5, yw = (gy + hh(gx, gy, 94)) * C - u * C * 1.2;
      const X = V.sx(xw), Y = V.sy(yw); if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue; const a = Math.sin(u * Math.PI) * 0.5; soft(c, X, Y, T * 0.12, L.motes, a * 0.35); }
    } finally { c.restore(); } }
  function airLight(Q, V, L, lf, t) { const T = V.T, W = V.W, H = V.H, yb = dy => V.sy(V.bot + dy), yt = dy => V.sy(V.top + dy);
    // (the courtyard's veil hangs high in the sky, over the far skyline's tops: laid in this one pass with the rest of the far light)
    if (L.veil) { const Vl = L.veil; each(V, L.per, Vl.fx, Vl.w, xw => { const X = V.sx(xw), Y = yt(Vl.t); if (Y < -T * 10 || Y > H + T * 10) return; Q.quad(755, X, Y, Vl.w * 0.5 * T, 0, 0, Vl.h * 0.5 * T, Vl.col, lf ? 0.6 : 0.9, (xw * 0.013) % 7, 0, 0); Q.glow(X, Y + Vl.h * 0.2 * T, Vl.w * 0.4 * T, '#8A86C8', 0.08, 0.5); }); }
    if (L.sun) each(V, L.per, L.sun.fx, L.per * 0.6, xw => { const X = V.sx(xw), Y = yt(L.sun.t), R = L.sun.r * T; if (Y < -R * 5 || Y > H + R * 5) return; Q.glow(X, Y, R * 4.5, '#E8B88A', 0.16, 0.6); Q.glow(X, Y, R * 1.6, '#FFF2DA', 0.22); });
    if (L.weye) each(V, L.per, L.weye.fx, L.per * 0.6, xw => { const X = V.sx(xw), Y = yt(L.weye.t), w = L.weye.w * T; if (Y < -w || Y > H + w) return; Q.beam(X - w * 0.42, Y + w * 0.04, X + w * 0.42, Y + w * 0.04, T * 0.14, RED_HI, 0.18 + 0.06 * Math.sin(t * 0.7)); Q.glow(X, Y, w * 0.6, RED, 0.1 + 0.04 * Math.sin(t * 0.7)); });
    // the slits' light falling through the far dark (fixed every 7.5 tiles along x, as the floor's stripes): soft red shafts
    if (L.shafts) for (let i = 0; i < (lf ? 1 : L.shafts.n); i++) each(V, L.per, (0.12 + i * 0.27) % 1, 6, xw => { const X = V.sx(xw), Y0 = yt(-L.range2.h - 3), Y1 = yt(0.5); if (Y1 < -T || Y0 > H + T) return; const hgt = Y1 - Y0; Q.quad(754, X + hgt * 0.12, (Y0 + Y1) / 2, T * 1.4, 0, -hgt * 0.12, hgt / 2, L.shafts.col, 0.75, (xw * 0.37) % 5, 0, 0); });
    // the mist's drift in the depth and in bands through the gulf (fixed every 15 rows)
    each(V, L.per, 0.5, L.per * 0.7, xw => { const Ys = yb(5.5); if (Ys > -T * 6 && Ys < H + T * 6) { Q.quad(621, V.sx(xw), Ys, L.per * 0.45 * T, 0, 0, T * 4.5, L.drift, L.depth === 'ember' ? 0.5 : 0.42, 0.13, 0, 0.15); if (!lf) Q.quad(621, V.sx(xw + L.per * 0.5), Ys + T * 2, L.per * 0.3 * T, 0, 0, T * 3, L.drift, 0.3, 0.53, 0, 0.2); } });
    if (L.depth === 'ember') each(V, L.per, 0.3, L.per * 0.5, xw => { const Ys = yb(4); if (Ys > -T * 6 && Ys < H + T * 6) Q.glow(V.sx(xw), Ys, T * 9, '#8A2A20', 0.16 + 0.05 * Math.sin(t * 0.5 + xw), 0.4); });
    const r0 = Math.floor((V.top + (0 - V.sy(V.top)) / T) / 15), r1 = Math.ceil((V.top + (H - V.sy(V.top)) / T) / 15);
    for (let r = Math.max(1, r0); r <= r1; r++) { const yw = V.top + r * 15 - 4, Y = V.sy(yw); if (Y < -T * 6 || Y > H + T * 6) continue; each(V, L.per, (0.2 + 0.37 * r) % 1, L.per * 0.5, xw => Q.quad(621, V.sx(xw), Y, L.per * 0.28 * T, 0, 0, T * 3.2, L.drift, 0.26 * Math.max(0.4, 1 - r * 0.15), (r * 0.31) % 1, 0, 0.15)); }
    const C = 5, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T, gx0 = Math.floor((camX - W / 2 / T) / C) - 1, gx1 = Math.ceil((camX + W / 2 / T) / C) + 1, gy0 = Math.floor((camY - H / 2 / T) / C) - 1, gy1 = Math.ceil((camY + H / 2 / T) / C) + 1;
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { if (hh(gx, gy, 91) > (lf ? 0.3 : 0.6)) continue; const ph = hh(gx, gy, 92), u = md(t * 0.04 * (0.6 + ph) + ph, 1), xw = (gx + hh(gx, gy, 93)) * C + (u - 0.5) * C * 0.5, yw = (gy + hh(gx, gy, 94)) * C - u * C * 1.2;
      const X = V.sx(xw), Y = V.sy(yw); if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue; const a = Math.sin(u * Math.PI) * 0.5; Q.glow(X, Y, T * 0.1, L.motes, a * 0.45); Q.glow(X, Y, T * 0.03, '#FFFFFF', a * 0.7); } }

  /* ======================= the backdrop past the land (GAP_EXT) ======================= */
  if (HAS_W) window.GAP_EXT = window.GAP_EXT || {};
  const GAPX = HAS_W ? window.GAP_EXT : {};
  // the rectangles of the screen where the gulf can be seen (Rift 06-08's finder: the light is laid only there)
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
      paint(c, S, R) { c.fillStyle = L.base; c.fillRect(0, 0, S, S); for (let i = 0; i < 18; i++) { c.fillStyle = `rgba(216,209,187,${0.06 + R() * 0.12})`; c.beginPath(); c.arc(R() * S, R() * S, 0.7, 0, TAU); c.fill(); } },
      back(c, o) { let V = null; const Lv = LIVE;
        if (Lv && Lv.X && Lv.land === land) { try { V = view(Lv.X, land); V.W = o.W; V.H = o.H; V.k = o.k || 1; V.t = o.t; } catch (e) { V = null; } }
        if (!V) { const T = Math.max(24, Math.min(o.W, o.H) / 10), cx = o.wx / T, cy = o.wy / T; V = { W: o.W, H: o.H, T, sx: x => (x - cx) * T + o.W / 2, sy: y => (y - cy) * T + o.H / 2, t: o.t, land, top: cy - 6, bot: cy + 6, xa: cx, k: o.k || 1 }; }
        const rn = Lv && Lv.X ? seenRects(Lv.X, o.W, o.H) : 0, gn = rn > 0 ? coarse(SRC, rn) : 0;
        if (rn < 0) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); STATS.hidden = (STATS.hidden || 0) + 1; return; }
        try { vista(c, V, { gpu: !!(Lv && Lv.X), rn, rects: SRC, gn, grects: GRC }); } catch (e) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); } } }; }
  const OLDB = {};
  function install() { if (typeof BIOMES === 'undefined') return; for (const [gap, land] of Object.entries(LAND_OF)) { const B = BIOMES[land]; if (!B || B.__bsky) continue; B.__bsky = 1; const old = B.gap; OLDB[land] = old;
    try { Object.defineProperty(B, 'gap', { configurable: true, enumerable: true, get: () => (off() || !(HAS_W && window.BELPROPS && window.BAS_PROPS && window.YUG_PROPS) ? old : gap), set: () => {} }); } catch (e) { B.gap = gap; } } }
  install();

  /* ======================= the stage: its land's top and bottom edges ======================= */
  function stageOf(X) { const M = X.M, F = X.F || {}, land = LANDS[F.biome] ? F.biome : 'cloister', TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
    let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; if (M && M.G) { const G = M.G, MW = M.MW, MH = M.MH; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const g = G[y * MW + x]; if (g !== TG && g !== TS) { if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < x0) x0 = x; if (x > x1) x1 = x; } } }
    if (!(y1 >= y0)) { y0 = X.me.y - 8; y1 = X.me.y + 8; x0 = x1 = X.me.x; } return { X, land, top: y0, bot: y1 + 1, xa: (x0 + x1 + 1) / 2 }; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.basilica; if (!Rf || Rf.__bsky) return; Rf.__bsky = 1;
    const oe = Rf.everyStage; Rf.everyStage = function (X) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; } try { LIVE = X.F && X.F.fiend ? null : stageOf(X); } catch (e) { LIVE = null; } return a; };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { hookArena(); b = warm(P); } catch (e) {} return a.concat(b); }; } catch (e) {} }
  hookRift();
  function release() { try { if (HAS_W && window.BAS_SKY2) window.BAS_SKY2.release(); } catch (e) {} const n = CACHE.size; CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); CACHE.clear(); STATS.released += n; }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__bsky) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; } }; for (const k in od) f[k] = od[k]; f.__bsky = 1; DunWorld.dropProps = f; } catch (e) {} }
  hookRelease();
  function warm(P) { if (typeof BAS9_VOID !== 'undefined' && BAS9_VOID && BAS9_VOID.on()) return []; /* Rift 9 HD (421e paints its own) */ if (off() || !P || !(P.T > 0) || !P.F) return []; const land = P.F.fiend && MINE[P.F.fiend.id] ? MINE[P.F.fiend.id] : LANDS[P.F.biome] ? P.F.biome : null; if (!land) return []; const L = LANDS[land], k = Math.min(3, P.k || 1) * DRAWK.world, T = P.T, jobs = [], job = f => jobs.push(() => { try { f(); } catch (e) {} });
    if (S2on()) { try { return window.BAS_SKY2.warm(land, T * k, { arena: !!P.F.fiend }).map(f => () => { try { f(); } catch (e) {} }); } catch (e) { return []; } }
    job(() => rangeStrip(land, 'range2', sP(T * k))); job(() => rangeStrip(land, 'range', sP(T * k))); job(() => seaStrip(land, sP(T * k))); if (L.stars) job(() => starTile(land, sP(T * k)));
    if (L.sun) job(() => sunPic(land, pP(L.sun.r * T * k * 0.5))); if (L.weye) job(() => weyePic(land, pP(T * k * 0.5)));
    if (P.F.fiend) return jobs;
    for (const it of L.isles) { job(() => isle(land, it.v, pP(T * k * it.s))); if (it.prop && HAS_W && window.BAS_PROPS) job(() => window.BAS_PROPS.sprite(it.prop, it.pv || 0, Math.round(T * k * it.s * 0.62), L.L)); }
    return jobs; }

  /* ======================= the arenas: the fight's cached sky is this view, still; its floor carries the land's grain ======================= */
  const MINE = { eshra: 'cloister', thessarym: 'courtyard', gharaal: 'sanctuary' };
  function arenaSky(id) { return function (c, W, H, t, cam, T) { const land = MINE[id], V = { W, H, T, sx: x => (x - cam.x) * T + W / 2, sy: y => (y - cam.y) * T + H / 2, t: 0, land, top: cam.y - (id === 'gharaal' ? 21 : 16), bot: cam.y + (id === 'gharaal' ? 22 : 18), xa: cam.x, k: kOf(c) }; vista(c, V, { gpu: false, still: true }); STATS.arena++; }; }
  function wrapDef(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__bsky) return; D.__bsky = 1; const os = typeof D.sky === 'function' ? D.sky : null, mine = arenaSky(id);
      D.sky = function (c, W, H, t, cam, T, FX) { if (!(FX && FX.m && FX.m.dead && os) && !off() && HAS_W && window.BELPROPS && window.BAS_PROPS && cam && T > 0) { try { c.save(); mine(c, W, H, t, cam, T); c.restore(); return; } catch (e) { try { c.restore(); } catch (e2) {} } }
        if (os) return os.apply(this, arguments); c.fillStyle = '#070304'; c.fillRect(0, 0, W, H); }; } catch (e) {} }
  /* the arenas' floors: the fight's own ground painted as before, then the land's floor grain laid into it with a soft light, so it carries
     the land's material and light without changing what it shows */
  const LN = { eshra: 'clo', thessarym: 'crt', gharaal: 'snc' };
  function wrapGround(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__bskyg || typeof D.paintGround !== 'function') return; D.__bskyg = 1; const og = D.paintGround;
      D.paintGround = function (c, A2) { const r = og.apply(this, arguments); if (typeof BAS9_GROUND !== 'undefined' && BAS9_GROUND && BAS9_GROUND.on()) return r; /* Rift 9 HD (421b) */ if (!LN[id] || off() || !(HAS_W && window.BAS_PROPS && window.BELPROPS)) return r;
        try { const m = c.getTransform(), P = Math.max(8, Math.min(72, Math.round(Math.hypot(m.a, m.b)))), t = window.BAS_PROPS.tex('grain:' + LN[id], P); if (!t) return r; const RX = A2.R + 1.2, RY = A2.R + 1.2;
          const pat = c.createPattern(t.cv, 'repeat'); if (!pat) return r; try { pat.setTransform(new DOMMatrix([1 / t.P, 0, 0, 1 / t.P, 0, 0])); } catch (e) { return r; }
          if (!(RX > 0 && RY > 0)) return r; c.save(); try { c.beginPath(); if (id === 'gharaal') c.rect(-RX, -RY, RX * 2, RY * 2); else c.ellipse(0, 0, RX, RY, 0, 0, TAU); c.clip(); c.fillStyle = pat; c.globalCompositeOperation = 'soft-light'; c.globalAlpha = id === 'eshra' ? 0.5 : 0.6; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2);
          const g = c.createRadialGradient(0, 0, Math.min(RX, RY) * 0.45, 0, 0, Math.max(RX, RY) * 1.15); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, id === 'thessarym' ? 'rgba(8,8,26,.34)' : id === 'gharaal' ? 'rgba(10,3,4,.38)' : 'rgba(24,16,18,.26)'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = g; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2); } finally { c.restore(); } STATS.arenaFloor++; } catch (e) {}
        return r; }; } catch (e) {} }
  function hookArena() { for (const id in MINE) { wrapDef(id); wrapGround(id); } if (HAS_W && window.BAS_ARENA) window.BAS_ARENA.wrap(); }
  if (typeof setTimeout === 'function') setTimeout(() => hookArena(), 0);

  const API = { vista, view, release, warm, LANDS, stageOf, install, OLDB, rangeStrip, seaStrip, isle, sunPic, weyePic, starTile, arena: { hook: hookArena, MINE },
    get LIVE() { return LIVE; }, set LIVE(v) { LIVE = v; },
    get stats() { return Object.assign({ cached: CACHE.size, px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0), px2: HAS_W && window.BAS_SKY2 ? window.BAS_SKY2.stats.px : 0 }, STATS); } };
  if (HAS_W) window.BAS_SKY = API;
  return API;
})();
