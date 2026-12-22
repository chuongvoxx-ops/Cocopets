/* ---------- v619 HV: the Hollow Moon's open void (Rift 08's three lands seen from floating areas) ----------
   The user (Rift 8 redesign): "polish off all the backgrounds across rift 8 and 9, I want more details and beautiful background".
   Rift 8's fight stages are now big floating areas over open void, so the far view fills most of the screen from every camera
   position. The v476 view (20zi4 MOON_SKY: a skyline over the land's top edge, a depth under its bottom edge) stays for the
   trials, the puzzle rooms and the boss arenas (they still have land edges); a stage laid in the void gets this one instead.
   Each land is a stack of depths fixed in the world, each moving with the camera at its own share of its speed (screen place =
   middle + (place - camera x share) x tile; vertically about the stage's middle row), back to front:
     mare (the Mare of Ash): deep space painted once to the screen's shape (a luminous galaxy band with dust lanes and star
       clouds, nebulae of blue-violet and rose), two star fields and bright stars with spikes, Gaia large (seas and coasts, forest,
       desert, ice, cyclone swirls, the twilight band, her cities on the night side, a lit limb of air and its halo), a shooting
       star now and then; the far highlands, a plain of craters nearer, then the broken edge of the mare (a cliff of strata with
       ash pouring over it in streams that fade into the void below); ash-rock boulders and crust fragments at three depths
       (scattered by hash over the whole plane, so nothing repeats), some trailing ash.
     shafts (the Hollow Shafts): the far cavern wall (folded rock, arches of deeper dark, glowing moonstone veins and crystal
       clusters, pinprick lights), the hollow heart's blue glow rising from below with its rays, huge silver gravity rings turning
       in the distance, colossal pillars veined with moonstone, the ceiling hung with crystal stalactites near the top, basalt
       boulders crowned with crystals at three depths, drifting motes.
     innertide (the Moon Castle): the night sky with haze and gold dust, the black sun (a disc of nothing with a white-gold rim,
       a bead of light, a combed corona of silver-gold streamers and a faint halo), a far city of domes and minarets in the haze
       and a palace nearer (onion domes on drums, chhatris, minarets with balconies, pishtaq gates, arcades, cypresses, lit
       windows, gold finials), both standing in a mirror sea that holds their reflections and the sun's glitter path; marble
       terraces with pavilions drifting; floating lanterns at three depths.
   Cost: every picture painted once per land, screen shape and sharpness (kept until the stage closes: MOON_SKY.release chains
   here); a frame is drawImage only (about 40-70 of them), no gradients, paths or allocation. lowFx: lighter pictures, one star
   field, no far boulders, no terraces, no shooting stars; reduced motion: nothing drifts, bobs, turns or twinkles (the camera's
   parallax stays). Light on the GPU where it is usable (FGFX: HE-FX 701 the galaxy, 702 Gaia's air, 620 the corona, glows).
   v621 SKY (the user's fixes from her iPhone): the GPU's light is laid straight after the far body (the galaxy's band before Gaia, her
   air and the corona after it), so every nearer layer covers it (laid last, it shone over the ridges, rocks and terraces: Gaia and the
   eclipse seemed to show through them); the motes are 2D pictures drawn nearest; the Mare's far rim is a broken, fully opaque land
   (ridged skylines in three ranges, a hanging underside of crags) with no flat stretch or straight cut, and the shelves' lips wander.
   window.__MSKY2 = 0: the v476 view everywhere. API (global MOON_SKY2): draw, release, stats, LANDS, pics. */
var MOON_SKY2 = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__MSKY === 0 || window.__MSKY2 === 0);
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const still = () => { try { return typeof reduceMotion !== 'undefined' && !!reduceMotion; } catch (e) { return false; } };
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const md = (a, n) => ((a % n) + n) % n;
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const C3 = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const rng = s => { let q = (s | 0) % 2147483647; if (q <= 0) q += 2147483646; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  const STATS = { frames: 0, painted: 0, paintMs: 0, draws: 0, quads: 0, released: 0, bake: {} };

  /* ---------- noise (periodic where a period is given: px, py lattice cells; 0 = none) ---------- */
  function vn(x, y, s, px, py) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    let X0 = xi, X1 = xi + 1, Y0 = yi, Y1 = yi + 1; if (px) { X0 = md(X0, px); X1 = md(X1, px); } if (py) { Y0 = md(Y0, py); Y1 = md(Y1, py); }
    const a = hh(X0, Y0, s), b = hh(X1, Y0, s), c = hh(X0, Y1, s), d = hh(X1, Y1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fb(x, y, s, o, px, py) { let a = 0, w = 0.5, t = 0, f = 1; for (let i = 0; i < o; i++) { a += w * vn(x * f, y * f, s + i * 7, px ? px * f : 0, py ? py * f : 0); t += w; w *= 0.5; f *= 2; } return a / t; }
  function vn3(x, y, z, s) { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
    const a0 = xi + zi * 1619, b0 = yi - zi * 3433, a1 = a0 + 1619, b1 = b0 - 3433;
    const h000 = hh(a0, b0, s), h100 = hh(a0 + 1, b0, s), h010 = hh(a0, b0 + 1, s), h110 = hh(a0 + 1, b0 + 1, s), h001 = hh(a1, b1, s), h101 = hh(a1 + 1, b1, s), h011 = hh(a1, b1 + 1, s), h111 = hh(a1 + 1, b1 + 1, s);
    const p0 = h000 + (h100 - h000) * u, p1 = h010 + (h110 - h010) * u, p2 = h001 + (h101 - h001) * u, p3 = h011 + (h111 - h011) * u, q0 = p0 + (p1 - p0) * v, q1 = p2 + (p3 - p2) * v; return q0 + (q1 - q0) * w; }
  function fb3(x, y, z, s, o) { let a = 0, w = 0.5, t = 0, f = 1; for (let i = 0; i < o; i++) { a += w * vn3(x * f, y * f, z * f, s + i * 5); t += w; w *= 0.5; f *= 2.03; } return a / t; }
  // a 1D periodic fbm over [0, 1) (n cells across)
  const fp = (u, n, s, o) => fb(u * n, 0.5, s, o || 3, n, 0);
  // fbm along a strip that repeats every `per` tiles (u in tiles), about k cells a tile (rounded so it repeats exactly)
  const fbu = (u, k, y, s, o, per) => { const n = Math.max(1, Math.round(per * k)); return fb(u * n / per, y, s, o, n, 0); };
  // cells (Worley): WD[0] the distance to the nearest point, WD[1] to the edge between it and the next (cracks, facets, veins)
  const WD = [0, 0, 0];   // (and WD[2] a hash of the nearest point: a facet's own value)
  function cellN(x, y, s, px, py) { const xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = xi + i, cy = yi + j, X = px ? md(cx, px) : cx, Y = py ? md(cy, py) : cy, qx = cx + hh(X, Y, s), qy = cy + hh(X, Y, s + 1), d = (x - qx) * (x - qx) + (y - qy) * (y - qy); if (d < f1) { f2 = f1; f1 = d; id = hh(X, Y, s + 2); } else if (d < f2) f2 = d; }
    WD[0] = Math.sqrt(f1); WD[1] = (Math.sqrt(f2) - WD[0]) * 0.5; WD[2] = id; return WD; }
  /* rock in facets (the cells' faces, each turned its own way to the light; cracks dark between them, the lit edge of each), in two
     sizes; lx, ly: the light's way across the face (the sun from the left: -1, 0). Returns 0..1 */
  function facets(u, v, s, lx, ly, px, one) { cellN(u, v, s, px, 0); const a = WD[2] * TAU, e = WD[1], n1 = 0.5 + 0.5 * (Math.cos(a) * -lx + Math.sin(a) * -ly) * 0.7; let k = n1 * (0.7 + 0.3 * ss(0, 0.04, e)); if (one) return clamp(k, 0, 1);
    cellN(u * 3, v * 3, s + 3, px ? px * 3 : 0, 0); const b = WD[2] * TAU; k = k * (0.85 + 0.2 * (0.5 + 0.5 * (Math.cos(b) * -lx + Math.sin(b) * -ly))); return clamp(k, 0, 1); }

  /* ---------- pictures ---------- */
  const CACHE = new Map(), OUT = [0, 0, 0, 0];
  const keep = (key, f) => { let s = CACHE.get(key); if (s) return s; const t0 = now(); s = f(); if (s) { CACHE.set(key, s); STATS.painted++; const ms = now() - t0; STATS.paintMs += ms; const k0 = key.split('|')[0]; STATS.bake[k0] = Math.round(((STATS.bake[k0] || 0) + ms) * 10) / 10; } return s; };
  // a canvas painted pixel by pixel: fn(x, y, o) writes o = [r, g, b, a] (0..1, not premultiplied)
  function pix(w, h, fn) { const cv = mkc(w, h), c = cv.getContext('2d'), W = cv.width, H = cv.height, im = c.createImageData(W, H), d = im.data, o = OUT;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { o[0] = o[1] = o[2] = o[3] = 0; fn(x, y, o); const a = o[3]; if (!(a > 0.002)) continue; const i = (y * W + x) * 4;
      d[i] = clamp(o[0], 0, 1) * 255; d[i + 1] = clamp(o[1], 0, 1) * 255; d[i + 2] = clamp(o[2], 0, 1) * 255; d[i + 3] = clamp(a, 0, 1) * 255; }
    c.putImageData(im, 0, 0); return cv; }
  const mixTo = (o, c, u) => { o[0] += (c[0] - o[0]) * u; o[1] += (c[1] - o[1]) * u; o[2] += (c[2] - o[2]) * u; };
  const addC = (o, c, k) => { o[0] += c[0] * k; o[1] += c[1] * k; o[2] += c[2] * k; };
  const setC = (o, c, k) => { o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; };
  const LADDER = [8, 10, 12, 16, 20, 24, 32, 40, 48, 60, 72];
  const pP = want => LADDER.find(q => q >= want) || LADDER[LADDER.length - 1];

  /* ======================= the lands ======================= */
  // f: a depth's share of the camera's speed; y: its place in tiles below the stage's middle (at the middle camera)
  const LANDS = {
    mare: { base: '#02030A', haze: C3('#1E2338'), stars: ['#FFFFFF', '#CFDDFF', '#FFE8C8'], starA: 0.9, motes: '#E4E6EC', drift: '#B9BCC6',
      body: { kind: 'gaia', fx: 0.74, fy: 0.27, r: 0.19, f: 0.025 }, shoot: 1,
      strips: [{ id: 'rim', f: 0.05, y: 2.2, per: 40, up: 5.4, dn: 4.6, res: 0.4 }],
      shelves: [{ f: 0.12, Cx: 23, Cy: 11, p: 0.55, tint: 0.4, res: 0.3, n: 3, y0: 0.5 }, { f: 0.21, Cx: 31, Cy: 15, p: 0.5, tint: 0.14, res: 0.42, n: 3, y0: 0.2 }],
      rocks: [{ f: 0.3, C: 6.5, p: 0.45, s: [0.45, 0.85], tint: 0.42, n: 6 }, { f: 0.46, C: 9.5, p: 0.42, s: [0.8, 1.45], tint: 0.18, n: 6 }], isles: { f: 0.64, C: 18, p: 0.4, s: [0.55, 0.85], props: ['moonrock', 'obelisk', 'moonspire', null] } },
    shafts: { base: '#06051A', haze: C3('#14123A'), stars: ['#A9C8F0', '#B9A6FF', '#E2EEFF'], starA: 0.75, motes: '#E2EEFF', drift: '#7A8CE0',
      body: { kind: 'heart' }, rings: { f: 0.075, C: 30, p: 0.85 }, cols: { f: 0.12, C: 15, p: 0.38 }, cols2: { f: 0.065, C: 8.5, p: 0.5, s: 0.55, a: 0.55, h: 3 },
      strips: [{ id: 'ce', f: 0.18, anchor: 'top', y: -2.5, per: 36, up: 1.6, dn: 5.2, res: 0.42 }],
      rocks: [{ f: 0.24, C: 6.5, p: 0.5, s: [0.45, 0.85], tint: 0.45, n: 6 }, { f: 0.4, C: 9, p: 0.45, s: [0.8, 1.4], tint: 0.2, n: 6 }], isles: { f: 0.62, C: 17, p: 0.4, s: [0.55, 0.85], props: ['moonstone', 'gravring', 'moonstone', null] } },
    innertide: { base: '#030714', haze: C3('#16223E'), stars: ['#FFFFFF', '#D6E2FF', '#FFE6A8'], starA: 0.85, motes: '#FFF0B8', drift: '#7FA0D8',
      body: { kind: 'sun', fx: 0.68, fy: 0.27, r: 0.16, f: 0.025 },
      strips: [{ id: 'fc', f: 0.045, y: 1.9, per: 40, up: 3.6, dn: 2.8, res: 0.3 }, { id: 'pa', f: 0.075, y: 2.9, per: 46, up: 6.4, dn: 7.5, res: 0.38 }],
      lanterns: [{ f: 0.2, C: 5.5, p: 0.35, s: 0.32 }, { f: 0.38, C: 7.5, p: 0.3, s: 0.5 }, { f: 0.7, C: 11, p: 0.25, s: 0.75 }],
      isles: { f: 0.5, C: 16, p: 0.45, s: [0.55, 0.85], props: ['chhatri', 'cypress', 'moonlantern', 'chhatri'] } } };

  /* ======================= deep space / the far wall, painted to the screen's shape ======================= */
  // the picture covers the screen and a margin round it (the depth moves a little: 2-3% of the camera's speed)
  function pano(land, W, H, k) { const Wq = Math.ceil(W / 64) * 64, Hq = Math.ceil(H / 64) * 64, m = Math.round(0.08 * (Wq + Hq)), lf = lowFx();
    const res0 = Math.min(0.34 * k, Math.sqrt((lf ? 0.1e6 : 0.17e6) / ((Wq + 2 * m) * (Hq + 2 * m)))), res = Math.round(res0 * 50) / 50;
    return keep(`pano|${land}|${Wq}|${Hq}|${res}`, () => { const pw = Math.round((Wq + 2 * m) * res), ph = Math.round((Hq + 2 * m) * res), S = Math.min(Wq, Hq);
      // (x, y) -> screen units: X, Y 0..1 across the screen; u, v in units of the screen's smaller side
      const fn = PANO[land](Wq, Hq, S); const cv = pix(pw, ph, (x, y, o) => { const sx = (x + 0.5) / res - m, sy = (y + 0.5) / res - m; fn(sx / Wq, sy / Hq, sx / S, sy / S, o, x, y); });
      return { cv, m, Wq, Hq, w: pw, h: ph, key: `pano|${land}|${Wq}|${Hq}|${res}` }; }); }
  const PANO = {
    mare(Wq, Hq, S) { const top = C3('#010106'), mid = C3('#03041A'), bot = C3('#06081A'), deepG = C3('#1A2240'), bandC = C3('#FFF0DA'), bandE = C3('#8E98E0'), bandV = C3('#6A5AC8'), vio = C3('#5A48B8'), rose = C3('#C8587E'), blu = C3('#2E54C0'), dust = C3('#FFF6EA');
      const ax = -0.12 * Wq / S, ay = 0.98 * Hq / S, bx = 1.12 * Wq / S, by = 0.02 * Hq / S, L = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / L, dy = (by - ay) / L;
      return (X, Y, u, v, o, px, py) => {
        const g = clamp(Y, 0, 1); if (g < 0.5) { setC(o, top, 1); mixTo(o, mid, g / 0.5); } else { setC(o, mid, 1); mixTo(o, bot, (g - 0.5) / 0.5); } o[3] = 1;
        addC(o, deepG, 0.75 * ss(0.55, 1.15, Y) * (0.6 + 0.6 * fb(u * 2, v * 3, 9, 3)));   // (the chasm's depth glowing faintly far below)
        const s = ((u - ax) * dx + (v - ay) * dy) / L, q = (u - ax) * -dy + (v - ay) * dx;
        // nebulae: warped clouds of blue-violet and rose, thickest along the band; dark wisps of dust across them
        const wq = fb(u * 1.5 + 3.1, v * 1.5, 11, 2), n1 = fb(u * 2.2 + wq * 2.0, v * 2.2 - wq * 1.4, 13, 3), near = 0.25 + 0.75 * Math.exp(-q * q / 0.07);
        const cl = ss(0.46, 0.8, n1) * near; if (cl > 0) { const n2 = fb(u * 1.2 - 7, v * 1.2 + 2, 17, 2), c1 = n2 > 0.56 ? rose : n2 > 0.43 ? vio : blu; addC(o, c1, cl * cl * 0.55 + cl * 0.1); addC(o, bandV, ss(0.7, 0.9, n1) * near * 0.12); }
        // the galaxy's band: a milky glow, a bright warm bulge, dark dust lanes winding along it, mottled star clouds
        if (Math.abs(q) < 0.5) { const wdt = 0.14 * (1 + 0.5 * (fb(s * 5, 3.3, 19, 2) - 0.5)), b0 = Math.exp(-Math.pow(q / wdt, 2)), bw = Math.exp(-Math.pow(q / (wdt * 3), 2)), bulge = Math.exp(-Math.pow((s - 0.58) / 0.13, 2)) * Math.exp(-q * q / 0.008);
          const mot = 0.45 + 1.1 * (fb(s * 30, q * 30, 23, 3) - 0.35), lane = ss(0.5, 0.66, fb(s * 4.5 + 2, q * 11 + Math.sin(s * 9) * 0.7, 29, 3)) * Math.exp(-Math.pow((q - 0.014 * Math.sin(s * 14)) / 0.045, 2));
          const I = (b0 * 0.5 + bw * 0.3) * clamp(mot, 0.15, 1.7) * (1 - 0.9 * lane); addC(o, bandE, I * 0.42); addC(o, bandC, (b0 * 0.25 + bulge * 0.9) * clamp(mot, 0.4, 1.4) * (1 - 0.85 * lane) * 0.5);
          if (lane > 0.1) { o[0] *= 1 - lane * 0.35; o[1] *= 1 - lane * 0.35; o[2] *= 1 - lane * 0.3; }
          if (hh(px, py, 31) < 0.008 + 0.06 * b0 * (1 - lane)) addC(o, dust, (0.15 + 0.6 * hh(px, py, 33)) * (0.35 + 0.65 * b0)); }
        else if (hh(px, py, 31) < 0.006) addC(o, dust, 0.15 + 0.35 * hh(px, py, 33)); }; },
    innertide(Wq, Hq, S) { const top = C3('#010208'), mid = C3('#040A1E'), bot = C3('#0A1530'), hz = C3('#2C3C6A'), ind = C3('#2A2A6E'), gold = C3('#FFE3A0'), dust = C3('#F2F4FF');
      const ax = 0.0, ay = 0.1 * Hq / S, bx = Wq / S, by = 0.55 * Hq / S, L = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / L, dy = (by - ay) / L;
      return (X, Y, u, v, o, px, py) => { const g = clamp(Y, 0, 1); if (g < 0.5) { setC(o, top, 1); mixTo(o, mid, g / 0.5); } else { setC(o, mid, 1); mixTo(o, bot, (g - 0.5) / 0.5); } o[3] = 1;
        // soft night haze: long wisps, thicker low in the sky; a faint river of stars
        const w1 = fb(u * 0.9 + 4, v * 4.2, 41, 3), wisp = ss(0.52, 0.8, w1) * (0.25 + 0.75 * ss(0.15, 0.85, Y)); addC(o, hz, wisp * 0.16);
        const n1 = fb(u * 2 + 9, v * 2, 43, 3); addC(o, ind, ss(0.55, 0.8, n1) * 0.14);
        const q = (u - ax) * -dy + (v - ay) * dx, b0 = Math.exp(-Math.pow(q / 0.09, 2)) * (0.6 + 0.6 * fb(u * 20, v * 20, 45, 2)); addC(o, C3('#8090C8'), b0 * 0.06);
        if (hh(px, py, 47) < 0.006 + 0.03 * b0) addC(o, dust, 0.2 + 0.5 * hh(px, py, 48)); else if (hh(px, py, 49) < 0.0018) addC(o, gold, 0.25 + 0.4 * hh(px, py, 50)); }; },
    shafts(Wq, Hq, S) { const top = C3('#010010'), mid = C3('#06072A'), low = C3('#1E2C84'), glo = C3('#6A8AE8'), rk = C3('#030214'), rk2 = C3('#080726'), edge = C3('#5C78E0'), ms = C3('#A9C8F0'), vio = C3('#B9A6FF'), mist = C3('#3A4A9A');
      return (X, Y, u, v, o, px, py) => {
        // the hollow's depth: dark above, the heart's light welling up from below (brightest under the middle)
        const g = clamp(Y, 0, 1), cx = Math.exp(-Math.pow((X - 0.5) / 0.55, 2)); if (g < 0.5) { setC(o, top, 1); mixTo(o, mid, g / 0.5); } else { setC(o, mid, 1); mixTo(o, low, (g - 0.5) / 0.5 * (0.45 + 0.55 * cx)); } addC(o, glo, 0.24 * ss(0.55, 1.15, Y) * cx); o[3] = 1;
        addC(o, mist, 0.2 * ss(0.5, 0.78, fb(u * 1.1 + 2, v * 3.4, 59, 3)) * ss(0.25, 0.9, Y));
        // far formations in two depths: columns and curtains of rock standing dark against the light, their edges lit toward it
        // (pol: the cavern's own walls closing in at both sides, near black, a few veins of moonstone glowing in them)
        { const sw = Math.abs(X - 0.5) * 2 + 0.12 * (fb(u * 0.8, v * 2.2, 57, 3) - 0.5), k = ss(0.6, 0.95, sw); if (k > 0) { mixTo(o, rk, 0.85 * k); const rv = 1 - Math.abs(2 * fb(u * 2.4 + 3, v * 1.1 + fb(u * 6, v * 6, 58, 2) * 0.5, 56, 3) - 1); addC(o, hh(Math.floor(v * 5), 3, 64) > 0.5 ? vio : ms, k * ss(0.95, 0.99, rv) * 0.55); addC(o, edge, k * ss(0.9, 0.97, rv) * 0.12); } }
        for (let L = 0; L < 2; L++) { const sc = L ? 2.6 : 1.5, f1 = fb(u * sc + L * 7, v * 0.32 * sc, 51 + L * 4, 3), th = 0.56 - L * 0.02, inside = ss(th, th + 0.02, f1); if (inside <= 0) continue;
          const gx = fb(u * sc + L * 7 + 0.01, v * 0.32 * sc, 51 + L * 4, 3) - fb(u * sc + L * 7 - 0.01, v * 0.32 * sc, 51 + L * 4, 3), rimk = ss(th + 0.05, th, f1) * (0.4 + 0.6 * ss(0.3, 1, Y));
          mixTo(o, L ? rk : rk2, inside * (L ? 0.94 : 0.8)); addC(o, edge, inside * rimk * (L ? 0.35 : 0.18));
          const rv = 1 - Math.abs(2 * fb(u * sc * 3 + 11, v * sc * 1.2 + fb(u * 9, v * 9, 63, 2) * 0.6, 61 + L, 3) - 1); addC(o, (hh(Math.floor(u * 6), L, 64) > 0.5 ? vio : ms), inside * (ss(0.955, 0.99, rv) * (L ? 0.5 : 0.3) + ss(0.9, 0.97, rv) * 0.06) * ss(0.45, 0.6, fb(u * 2, v * 2, 66 + L, 2))); }
        const cx2 = Math.floor(u * 3), cy2 = Math.floor(v * 3); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = cx2 + i, b = cy2 + j; if (hh(a, b, 65) > 0.3) continue; const ox = (a + hh(a, b, 66)) / 3, oy = (b + hh(a, b, 67)) / 3, d2 = ((u - ox) * (u - ox) + (v - oy) * (v - oy)) * 2600;
          if (d2 < 40) addC(o, hh(a, b, 68) > 0.5 ? vio : ms, Math.exp(-d2 * 0.6) * 0.6 + Math.exp(-d2 * 0.07) * 0.08); }
        if (hh(px, py, 69) < 0.002) addC(o, hh(px, py, 70) > 0.5 ? ms : vio, 0.2 + 0.4 * hh(px, py, 71)); }; } };
  /* ======================= stars: two wrapping fields and the bright ones ======================= */
  function starTile(land, id, P) { const L = LANDS[land]; return keep(`stars|${land}|${id}|${P}`, () => { const N = id === 'a' ? 7 : 9.6, S = Math.round(N * P), cv = mkc(S, S), c = cv.getContext('2d'), R = rng(land.length * 977 + id.charCodeAt(0) * 31);
      const n = Math.round((id === 'a' ? 230 : 70) * (land === 'shafts' ? 0.3 : land === 'innertide' ? 0.65 : 1)), cols = L.stars.map(C3);
      for (let i = 0; i < n; i++) { const x = R() * S, y = R() * S, b = R(), r = Math.max(0.55, P * (id === 'a' ? (b > 0.9 ? 0.035 : 0.022) : (b > 0.7 ? 0.05 : 0.034))), cc = cols[R() < 0.7 ? 0 : R() < 0.5 ? 1 : 2], a = (id === 'a' ? 0.25 + 0.6 * R() : 0.5 + 0.5 * R()) * L.starA;
        c.fillStyle = `rgba(${cc[0] * 255 | 0},${cc[1] * 255 | 0},${cc[2] * 255 | 0},${a.toFixed(3)})`; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -3 || x + ox > S + 3 || y + oy < -3 || y + oy > S + 3) continue; c.beginPath(); c.arc(x + ox, y + oy, r, 0, TAU); c.fill(); } }
      return { cv, N, S }; }); }
  // a bright star: a soft core and four fine spikes
  function sparkPic(land, P) { return keep(`spark|${land}|${P}`, () => { const S = Math.max(9, Math.round(P * 0.9)) | 1, o = S / 2, cs = C3(LANDS[land].stars[1]);
      return { cv: pix(S, S, (x, y, q) => { const dx = (x + 0.5 - o) / o, dy = (y + 0.5 - o) / o, r = Math.hypot(dx, dy); const k = Math.exp(-r * r * 60) + 0.3 * Math.exp(-r * r * 9) + 0.55 * (Math.exp(-Math.pow(dy / 0.035, 2)) * Math.max(0, 1 - Math.abs(dx)) ** 3 + Math.exp(-Math.pow(dx / 0.035, 2)) * Math.max(0, 1 - Math.abs(dy)) ** 3);
        q[0] = lerp(cs[0], 1, 0.6); q[1] = lerp(cs[1], 1, 0.6); q[2] = lerp(cs[2], 1, 0.6); q[3] = clamp(k, 0, 1); }), S }; }); }
  // a shooting star's streak (its head at the right)
  function streakPic() { return keep('streak', () => ({ cv: pix(96, 7, (x, y, q) => { const u = x / 95, d = Math.abs(y - 3) / 3.2; q[0] = 0.92; q[1] = 0.95; q[2] = 1; q[3] = Math.pow(u, 2.2) * Math.exp(-d * d * 3) * (0.4 + 0.6 * u) + Math.exp(-Math.pow((u - 0.97) / 0.03, 2) - d * d * 2) * 0.8; }) })); }
  // a mote of dust in the light (v621 SKY: was two GPU glows laid over the whole view; now a picture, drawn nearest of all)
  const motePic = land => keep(`mote|${land}`, () => { const c = C3(LANDS[land].motes); return { cv: pix(24, 24, (x, y, q) => { const r = Math.hypot(x - 11.5, y - 11.5) / 12, k1 = Math.exp(-r * r * 9) * 0.5, k2 = Math.exp(-r * r * 90) * 0.8;
    q[3] = clamp(k1 + k2, 0, 1); const w = k2 / (k1 + k2 + 1e-6); q[0] = lerp(c[0], 1, w); q[1] = lerp(c[1], 1, w); q[2] = lerp(c[2], 1, w); }) }; });
  const glowPic = (key, col, a0, sharp) => keep(`glow|${key}`, () => { const c = C3(col); return { cv: pix(96, 96, (x, y, q) => { const r = Math.hypot(x - 47.5, y - 47.5) / 48; q[0] = c[0]; q[1] = c[1]; q[2] = c[2]; q[3] = a0 * Math.exp(-r * r * sharp) * (1 - ss(0.85, 1, r)); }) }; });

  /* ======================= Gaia (the Mare's sky) ======================= */
  function gaiaPic(Rp) { return keep(`gaia|${Rp}`, () => { const R = Rp, S = Math.ceil(R * 2 + 4), o = S / 2, sea0 = C3('#0A2456'), sea1 = C3('#16508A'), shal = C3('#2A93A8'), forest = C3('#2A5E34'), grass = C3('#5F8C48'), desert = C3('#CDA66A'), mount = C3('#8A7558'), ice = C3('#EEF4FF'), cloud = C3('#FFFFFF'), tw = C3('#F2945A'), city = C3('#FFC872'), air = C3('#86BEFF'), night = C3('#020611');
    const Ls = [-0.66, -0.36, 0.66], ln = Math.hypot(...Ls); Ls[0] /= ln; Ls[1] /= ln; Ls[2] /= ln; const Hx = Ls[0], Hy = Ls[1], Hz = Ls[2] + 1, hn = Math.hypot(Hx, Hy, Hz);
    const ct = Math.cos(0.32), st0 = Math.sin(0.32), cp = Math.cos(0.9), sp = Math.sin(0.9), storms = [[0.45, -0.3, 0.84, 2.2], [-0.5, 0.32, 0.8, -1.9], [0.05, 0.52, 0.85, -2], [0.75, 0.2, 0.62, 1.8]];
    const cv = pix(S, S, (x, y, q) => { const nx = (x + 0.5 - o) / R, ny = (y + 0.5 - o) / R, r2 = nx * nx + ny * ny; if (r2 > 1.0) { const e = (Math.sqrt(r2) - 1) * R; if (e > 1) return; }
      const nz = Math.sqrt(Math.max(0, 1 - r2)), a = clamp((1 - Math.sqrt(r2)) * R + 0.5, 0, 1);
      // the sphere's point in her own frame (tilted, turned)
      let py = ny * ct - nz * st0, pz = ny * st0 + nz * ct, px = nx * cp + pz * sp; pz = -nx * sp + pz * cp;
      const wq = fb3(px * 1.8 + 3, py * 1.8, pz * 1.8, 71, 2), cnt = fb3(px * 0.95 + wq * 0.7, py * 0.95 - wq * 0.5, pz * 0.95, 73, 4), isLand = cnt > 0.47, lat = Math.abs(py);
      if (isLand) { const bio = fb3(px * 2.6 + 11, py * 2.6, pz * 2.6, 75, 3), mt = 1 - Math.abs(2 * fb3(px * 5, py * 5, pz * 5, 77, 3) - 1), el = ss(0.47, 0.6, cnt), c0 = (bio > 0.55 && lat < 0.5) ? desert : bio > 0.44 ? grass : forest;
        setC(q, c0, 1); if (bio > 0.5 && bio < 0.6 && lat < 0.5) mixTo(q, grass, 1 - Math.abs(bio - 0.55) / 0.05); mixTo(q, mount, ss(0.72, 0.95, mt) * el * 0.75); if (mt > 0.9 && el > 0.6) mixTo(q, ice, 0.55); q[0] *= 0.85 + 0.3 * fb3(px * 9, py * 9, pz * 9, 78, 2); q[1] *= 0.85 + 0.3 * fb3(px * 9, py * 9, pz * 9, 78, 2); }
      else { setC(q, sea0, 1); mixTo(q, sea1, 0.35 + 0.35 * vn3(px * 3, py * 3, pz * 3, 79)); mixTo(q, shal, Math.pow(ss(0.41, 0.47, cnt), 2) * 0.8); }
      if (lat > 0.85) mixTo(q, ice, 0.92 * ss(0.9, 0.95, lat + 0.06 * (fb3(px * 5, py * 5, pz * 5, 81, 2) - 0.5)));
      // clouds: cyclones (the field turned round each storm's centre), long bands along the latitudes, thin veils
      let cx = px, cy = py, cz = pz; for (const [sx, sy, sz, sw] of storms) { const d2 = (cx - sx) * (cx - sx) + (cy - sy) * (cy - sy) + (cz - sz) * (cz - sz), th = sw * Math.exp(-d2 / 0.05); if (Math.abs(th) < 0.01) continue; const ca = Math.cos(th), sa = Math.sin(th), dot = cx * sx + cy * sy + cz * sz;
        const rx = cx * ca + (sy * cz - sz * cy) * sa + sx * dot * (1 - ca), ry = cy * ca + (sz * cx - sx * cz) * sa + sy * dot * (1 - ca), rz = cz * ca + (sx * cy - sy * cx) * sa + sz * dot * (1 - ca); cx = rx; cy = ry; cz = rz; }
      const cl0 = fb3(cx * 1.9 + 5, cy * 3.2, cz * 1.9, 83, 4), cl1 = cl0 > 0.3 ? fb3(cx * 5, cy * 7, cz * 5, 85, 2) : 0.4, cld = ss(0.48, 0.74, cl0 * 0.8 + cl1 * 0.28 - 0.06) * (0.8 + 0.2 * Math.cos(py * 8)), veil = ss(0.4, 0.6, cl0) * 0.25;
      mixTo(q, cloud, clamp(cld * 0.92 + veil, 0, 1));
      // light: the day side, the twilight band, her night with cities; the sea's glint; the air at her limb
      const lit = nx * Ls[0] + ny * Ls[1] + nz * Ls[2], day = ss(-0.08, 0.32, lit), twl = Math.exp(-Math.pow((lit - 0.05) / 0.1, 2));
      const sh = 0.025 + 1.0 * Math.pow(day, 0.8) * (0.82 + 0.18 * nz); q[0] *= sh; q[1] *= sh; q[2] *= sh; addC(q, tw, twl * 0.2 * (0.35 + 0.65 * cld)); mixTo(q, night, (1 - day) * 0.55);
      if (isLand && lat < 0.8 && day < 0.45) { const cs = 70, ix = Math.floor(px * cs), iy = Math.floor(py * cs), iz = Math.floor(pz * cs), hv = hh(ix + iz * 1619, iy - iz * 3433, 87), dens = ss(0.51, 0.63, cnt) * 0.5; if (hv < 0.08 + dens * 0.25) { const k = (1 - ss(0.12, 0.45, day)) * (1 - cld * 0.9) * (0.4 + 0.6 * hh(ix, iy, 88)); addC(q, city, k * 0.85); } }
      if (!isLand) { const hd = (nx * Hx + ny * Hy + nz * Hz) / hn, spc = Math.pow(Math.max(0, hd), 55) * 0.55 * (1 - cld) * day; addC(q, [1, 0.96, 0.88], spc); }
      const rim = Math.pow(1 - nz, 2.6), side = 0.12 + 0.88 * ss(-0.3, 0.55, lit); addC(q, air, rim * 0.9 * side); mixTo(q, air, Math.pow(1 - nz, 1.5) * 0.14 * day);
      q[3] = a; });
    return { cv, R, S }; }); }
  function gaiaHalo() { return keep('gaiahalo', () => { const ang = Math.atan2(-0.42, -0.62), c = C3('#6FA8FF'), w = C3('#CFE4FF');
    return { cv: pix(160, 160, (x, y, q) => { const dx = (x + 0.5 - 80) / 80 * 1.7, dy = (y + 0.5 - 80) / 80 * 1.7, r = Math.hypot(dx, dy); if (r < 0.97) return; const side = 0.25 + 0.75 * Math.max(0, Math.cos(Math.atan2(dy, dx) - ang)), e = r - 1;
      const k = (Math.exp(-Math.max(0, e) * 9) * 0.65 + Math.exp(-Math.max(0, e) * 2.6) * 0.22) * side * ss(0.97, 1.0, r) * (1 - ss(1.55, 1.7, r)); setC(q, c, 1); mixTo(q, w, Math.exp(-Math.max(0, e) * 25) * 0.6); q[3] = k; }), k: 1.7 }; }); }

  /* ======================= the black sun (the Castle's sky) ======================= */
  function sunDisc(Rp) { return keep(`sundisc|${Rp}`, () => { const R = Rp, S = Math.ceil(R * 2.24 + 4), o = S / 2, blk = C3('#030207'), sheen = C3('#1E1636'), rim = C3('#FFF4D2'), gold = C3('#F2C66A');
    return { cv: pix(S, S, (x, y, q) => { const nx = (x + 0.5 - o) / R, ny = (y + 0.5 - o) / R, r = Math.hypot(nx, ny), an = Math.atan2(ny, nx); if (r > 1.11) return;
      if (r < 1) { setC(q, blk, 1); addC(q, sheen, 0.55 * Math.exp(-((nx + 0.38) ** 2 + (ny + 0.42) ** 2) / 0.22)); addC(q, gold, 0.35 * Math.exp(-(1 - r) / 0.03)); q[3] = clamp((1 - r) * R + 0.5, 0, 1); }
      // the white-gold rim and a bead of light on it (upper left)
      const ring = Math.exp(-Math.pow((r - 1.0) / 0.012, 2)), bead = Math.exp(-Math.pow((md(an - 3.75 + Math.PI, TAU) - Math.PI) / 0.09, 2)) * Math.exp(-Math.pow((r - 1.012) / 0.028, 2)), chrom = Math.exp(-Math.pow((r - 1.02) / 0.03, 2)) * (0.5 + 0.5 * fp(an / TAU, 40, 89, 2));
      const k = clamp(ring * 1.1 + bead * 1.4 + chrom * 0.45, 0, 1.5); if (r >= 1) { setC(q, gold, 1); mixTo(q, rim, clamp(ring + bead, 0, 1)); q[3] = clamp(k, 0, 1); } else { mixTo(q, rim, clamp(k, 0, 1)); } }), R, S }; }); }
  function sunCorona(Rp) { return keep(`corona|${Rp}`, () => { const R = Rp, ext = 2.6, S = Math.ceil(R * ext * 2), o = S / 2, gold = C3('#F4CF78'), wht = C3('#FFF6E2'), sil = C3('#B8C8EE'), R0 = rng(91), long = [];
    for (let i = 0; i < 7; i++) long.push([R0() * TAU, 0.03 + R0() * 0.05, 0.45 + R0() * 0.55]);
    return { cv: pix(S, S, (x, y, q) => { const nx = (x + 0.5 - o) / R, ny = (y + 0.5 - o) / R, r = Math.hypot(nx, ny), an = Math.atan2(ny, nx), au = (an + Math.PI) / TAU; if (r < 0.97 || r > ext) return;
      const ray = 0.55 * fp(au, 7, 93, 3) + 0.45 * Math.pow(fp(au, 31, 95, 2), 2.5), e = Math.max(0, r - 1); let I = Math.exp(-e / (0.12 + 0.6 * ray)) * (0.55 + 0.6 * ray) + 1.1 * Math.exp(-e / 0.045);
      for (const [a0, w, s] of long) { const da = md(an - a0 + Math.PI, TAU) - Math.PI; I += s * Math.exp(-Math.pow(da / (w * (1 + e * 0.5)), 2)) * Math.exp(-e / 0.9) * 0.55; }
      I += 0.09 * Math.exp(-Math.pow((r - 2.25) / 0.07, 2)) * (0.6 + 0.4 * fp(au, 13, 97, 2));
      setC(q, gold, 1); mixTo(q, sil, ss(1.08, 1.9, r)); mixTo(q, wht, Math.exp(-e / 0.05) * 0.8); q[3] = clamp(I * 0.75, 0, 1) * ss(ext, ext * 0.82, r) * ss(0.97, 1.0, r); }), R, S, ext }; }); }

  /* ======================= the strips (a depth's landscape, repeating every `per` tiles) ======================= */
  function stripPic(land, S0, P) { return keep(`strip|${land}|${S0.id}|${P}`, () => STRIP[S0.id](S0, P)); }
  const STRIP = {
    // the far rim of the great chasm the Mare broke into: a broken land of grey highlands in the hard low sun (peaks, crags and
    // crater rims along its skyline, their sunward faces lit, gullies running down them), its underside a hanging mass of strata
    // and facets ending in a broken edge of crags over the void. v621 SKY (the user: "fix the background in dungeon 1" and "Earth
    // shows through ... I don't want this"): no flat stretch or straight cut anywhere (every scale of the skyline is ridged noise),
    // and the whole of it fully opaque (no fade into mist, nothing behind ever showing through): only its edges are smoothed
    rim(S0, P) { const per = S0.per, W = Math.round(per * P), H = Math.round((S0.up + S0.dn) * P), sh = C3('#12131C'), mid = C3('#3A3D4C'), lit = C3('#9094A4'), crest = C3('#E8ECF8'), haze = C3('#1A2036'), u0 = C3('#0B0C14'), u1 = C3('#2E3140'), blue = C3('#5E86D0');
      const rdg = (u, n, s, o) => 1 - Math.abs(2 * fp(u, n, s, o || 3) - 1);   // (ridged: sharp crests, never a plateau)
      const hgt = new Float32Array(W + 2), h1 = new Float32Array(W + 2), h2 = new Float32Array(W + 2), bot = new Float32Array(W + 2), lip = new Float32Array(W + 2), CR = [];
      { const R = rng(419), nc = Math.round(per / 3.2); for (let i = 0; i < nc; i++) if (R() < 0.55) CR.push([(i + 0.2 + 0.6 * R()) / nc, (0.7 + 1.1 * R()) / per]); }   // (crater bowls on the skyline: [place, half-width], in strip fractions)
      for (let x = -1; x <= W; x++) { const t = md((x + 0.5) / W, 1);
        let h = 0.9 + 1.5 * fp(t, 3, 401, 3) + 1.25 * Math.pow(rdg(t, 9, 403), 1.6) + 0.5 * Math.pow(rdg(t + 0.17, 23, 405), 2.2) + 0.16 * rdg(t, 61, 407, 2) + 0.05 * fp(t, 160, 409, 2);
        for (const [m, w] of CR) { let d = (t - m); if (d > 0.5) d -= 1; if (d < -0.5) d += 1; const q2 = Math.abs(d) / w; if (q2 < 1.4) h += 0.32 * Math.exp(-Math.pow((q2 - 0.85) / 0.22, 2)) - (q2 < 0.85 ? 0.22 * (1 - q2 * q2 / 0.72) : 0); }
        hgt[x + 1] = Math.min(S0.up - 0.25, h); h1[x + 1] = 0.15 + 1.0 * fp(t, 5, 437, 3) + 0.95 * Math.pow(rdg(t + 0.41, 13, 439), 1.8) + 0.25 * Math.pow(rdg(t, 34, 441), 2.5) + 0.04 * fp(t, 140, 443, 2);
        h2[x + 1] = -0.3 + 0.75 * fp(t, 8, 445, 3) + 0.75 * Math.pow(rdg(t + 0.07, 21, 447), 2.2) + 0.18 * Math.pow(rdg(t, 53, 449), 2.5);
        // the front edge of the land (its cliff top, wandering in and out) and the underside's foot: a hanging mass, deepest under
        // the big massifs, broken into pointed crags and spurs (never a level line)
        lip[x + 1] = 1.3 * (fp(t, 5, 433, 3) - 0.5) + 0.45 * (rdg(t, 23, 435) - 0.5);
        bot[x + 1] = Math.min(S0.dn - 0.3, 0.9 + 1.2 * fp(t, 4, 411, 3) + 1.3 * Math.pow(rdg(t + 0.31, 17, 413), 3) + 0.6 * Math.pow(rdg(t, 43, 415), 4) + 0.08 * fp(t, 120, 417, 2)); }
      const rel = (u, z) => 1 - Math.abs(2 * fbu(u, 1.4, z * 0.8, 421, 3, per) - 1);   // (the faces' relief: spurs and ravines down the slopes)
      const cv = pix(W, H, (x, y, q) => { const z = S0.up - (y + 0.5) / P, u = (x + 0.5) / P, h = hgt[x + 1], b = bot[x + 1], lp = lip[x + 1]; if (z > h + 1 / P || z < -b - 1 / P) return;
        if (z >= lp) {   // the highlands in three ranges one before another (the frontmost range reaching above z is the one seen): each lit by its
          // own slope (the sun low on the left), a white crest, darker down its flanks, facets; the farther the hazier
          const H3 = z <= h2[x + 1] + lp ? h2 : z <= h1[x + 1] + lp * 0.5 ? h1 : hgt, k = H3 === h2 ? 2 : H3 === h1 ? 1 : 0, o3 = k === 2 ? lp : k === 1 ? lp * 0.5 : 0, hk = H3[x + 1] + o3, dep = hk - z;
          const wq = Math.max(2, Math.round((0.06 + 0.55 * Math.max(0, dep)) * P)), sl = (H3[Math.min(W + 1, x + 1 + wq)] - H3[Math.max(0, x + 1 - wq)]) * P / (2 * wq),   /* (the slope over a window widening down the flank: each peak's faces spread down from it as facets, not streaks) */ fc = facets(u * 1.6 + k * 7, z * 1.6, 423 + k, -0.8, -0.5, Math.round(per * 1.6), 1), face = clamp(ss(-0.5, 0.7, sl) * (1 - ss(0.25, 1.5, dep)) * (0.7 + 0.45 * fc), 0, 1);
          setC(q, sh, 1); mixTo(q, mid, clamp(0.3 + 0.4 * fc - 0.25 * ss(0.3, 1.6, dep), 0, 1)); mixTo(q, lit, clamp(Math.pow(face, 1.2), 0, 1));
          mixTo(q, crest, ss(Math.max(0.06, 1.6 / P), 0, dep) * (0.35 + 0.65 * ss(-0.3, 0.6, sl)) * (k ? 0.5 : 0.9));
          const zc = z - lp; if (zc < 0.12) mixTo(q, lit, (1 - zc / 0.12) * 0.3);   // (the cliff top catching the light, wandering with the edge)
          mixTo(q, haze, [0.64, 0.56, 0.48][k]); q[3] = k ? 1 : clamp((h - z) * P + 0.5, 0, 1); return; }
        // the underside: strata and facets, lit on the left, darker toward its crags, a faint blue light from the void at the edge
        const zz = lp - z, fc = facets(u * 1.1, zz * 1.4, 427, -1, 0.3, Math.round(per * 1.1), 1), band = 0.5 + 0.5 * Math.sin(zz * 6.5 + fbu(u, 0.9, zz, 429, 2, per) * 6), tip = ss(b * 0.35, b + lp, zz);
        setC(q, u0, 1); mixTo(q, u1, clamp(0.15 + 0.5 * fc + 0.16 * band * (1 - tip) + 0.25 * (fbu(u, 0.7, zz * 0.8, 431, 3, per) - 0.5), 0, 1) * (1 - 0.7 * tip));
        mixTo(q, mid, ss(0.7, 0, zz) * 0.4 * (0.6 + 0.4 * fc)); { const g2 = (bot[Math.min(W + 1, x + 2)] - bot[Math.max(0, x)]) * P / 2; addC(q, blue, ss(0.12, 0, b + z) * 0.14 * (0.4 + 0.6 * ss(0.5, -0.5, g2))); }
        mixTo(q, haze, 0.5 + 0.2 * tip); q[3] = clamp((b + z) * P + 0.5, 0, 1); });
      return { cv, P, W, H }; },
    // the Shafts' ceiling: a band of rock, crystal stalactites hanging from it (moonstone at their tips, a drop of light)
    ce(S0, P) { const per = S0.per, W = Math.round(per * P), H = Math.round((S0.up + S0.dn) * P), r0 = C3('#08071E'), r1 = C3('#2A2862'), rim = C3('#5A78D8'), ms = C3('#A9C8F0'), vio = C3('#B9A6FF'), hi = C3('#F2F6FF'), haze = C3('#141238'), R = rng(161), st2 = [];
      const nb = Math.round(per / 0.42); for (let i = 0; i < nb; i++) { if (R() > 0.7) continue; const L = 0.35 + 4.4 * Math.pow(R(), 2.0); st2.push({ u: (i + R()) * per / nb, L, w: 0.1 + 0.1 * L * (0.55 + R() * 0.9) / 2, c: R() > 0.55 ? vio : ms, cr: R() < 0.6, ph: R() * 6 }); }
      const edge = new Float32Array(W); for (let x = 0; x < W; x++) edge[x] = S0.up + 0.1 + 0.5 * fp(x / W, 9, 163, 3) + 0.2 * fp(x / W, 41, 165, 2);
      const bk = []; for (let x = 0; x < W; x++) { const u = (x + 0.5) / P, a = []; for (const S of st2) { let du = u - S.u; if (du > per / 2) du -= per; if (du < -per / 2) du += per; if (Math.abs(du) <= Math.max(S.w * 1.3, 0.7)) a.push(S); } bk.push(a); }
      const cv = pix(W, H, (x, y, q) => { const z = (y + 0.5) / P, u = (x + 0.5) / P, e = edge[x];
        if (z < e) { const n = fbu(u, 1.2, z * 1.8, 167, 4, per); setC(q, r0, 1); mixTo(q, r1, clamp((n - 0.35) * 1.1 + ss(e - 0.7, e, z) * 0.3, 0, 1)); addC(q, rim, ss(e - 0.18, e, z) * 0.22); mixTo(q, haze, 0.2); q[3] = 1; return; }
        let got = 0, glow = 0, gc = ms; for (const S of bk[x]) { let du = u - S.u; if (du > per / 2) du -= per; if (du < -per / 2) du += per; if (Math.abs(du) > Math.max(S.w * 1.3, 0.7)) continue; const dz = z - e + 0.12; if (dz < 0 || dz > S.L + 0.8) continue;
          const t = dz / S.L, hw = S.w * Math.pow(Math.max(0, 1 - t), 1.1) * (1 + 0.12 * Math.sin(dz * 6 + S.ph)), ax = Math.abs(du);
          if (!got && t < 1 && ax < hw) { const nx = du / hw, crys = S.cr && t > 0.55, sh2 = 0.22 + 0.5 * Math.max(0, 0.65 * nx + 0.4);
            if (crys) { setC(q, S.c, 0.55 + 0.55 * sh2); mixTo(q, hi, Math.pow(Math.max(0, 1 - Math.abs(nx + 0.25) * 2.2), 2) * 0.75 * ss(0.55, 1, t)); }
            else { setC(q, r0, 1); mixTo(q, r1, sh2 * 0.85); addC(q, rim, Math.pow(Math.max(0, nx), 6) * 0.3); }
            mixTo(q, haze, 0.15); q[3] = clamp((hw - ax) * P + 0.5, 0, 1); got = 1; }
          if (S.cr) { const dd = Math.hypot(du / 0.55, (dz - S.L * 0.9) / 0.75); if (dd < 1.2) { const k = Math.exp(-dd * dd * 3) * 0.5; if (k > glow) { glow = k; gc = S.c; } } } }
        if (!got && glow > 0.004) { setC(q, gc, 1); mixTo(q, hi, 0.3); q[3] = glow; } else if (got && glow > 0) addC(q, gc, glow * 0.4); });
      return { cv, P, W, H, edge }; },
    // the far city of the Castle: domes and minarets pale in the haze, a few lamps; its reflection in the mirror sea
    fc(S0, P) { return palace(S0, P, 0); },
    // the palace nearer: great domes on drums, chhatris, minarets, gates, arcades, cypresses, gold, lit windows; mirrored
    pa(S0, P) { return palace(S0, P, 1); } };

  /* ---------- the palace skylines (painted as shapes, then their reflections pixel by pixel) ---------- */
  function onion(c, cx, by, w, h) { const r = w / 2; c.moveTo(cx - r * 0.86, by); c.bezierCurveTo(cx - r * 1.12, by - h * 0.32, cx - r * 1.02, by - h * 0.62, cx - r * 0.12, by - h * 0.86); c.quadraticCurveTo(cx, by - h * 0.92, cx, by - h);
    c.quadraticCurveTo(cx, by - h * 0.92, cx + r * 0.12, by - h * 0.86); c.bezierCurveTo(cx + r * 1.02, by - h * 0.62, cx + r * 1.12, by - h * 0.32, cx + r * 0.86, by); c.closePath(); }
  function archPath(c, cx, by, w, h) { const r = w / 2; c.moveTo(cx - r, by); c.lineTo(cx - r, by - h * 0.55); c.quadraticCurveTo(cx - r, by - h * 0.92, cx, by - h); c.quadraticCurveTo(cx + r, by - h * 0.92, cx + r, by - h * 0.55); c.lineTo(cx + r, by); c.closePath(); }
  function palace(S0, P, near) { const per = S0.per, W = Math.round(per * P), Hu = Math.round(S0.up * P), Hd = Math.round(S0.dn * P), R = rng(near ? 171 : 173), sdl = near ? 7 : 9;
    // moonlit marble (lit from the black sun's corona, up and to the right), cool in its shadows; gold; lamplight in a few windows
    const marL = near ? '#E2E4EE' : '#8E98B8', marM = near ? '#A7ADC6' : '#6A7498', marD = near ? '#4C5478' : '#46507A', goldS = near ? '#E2BE66' : '#B8A070', lamp = '#FFD98A', win = near ? '#262C4C' : '#384266', cyp = near ? '#0F1C22' : '#283250';
    const sky = mkc(W, Hu), c = sky.getContext('2d'); c.scale(P, P); c.translate(0, S0.up);   // (y = 0 the waterline, up negative)
    const lit = (x, y, p) => hh(Math.round(x * 17) + 9999, Math.round(y * 17) + 9999, sdl) < p;   // (by place, so the strip's seam matches)
    const G = (x0, x1, a, b) => { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, a); g.addColorStop(0.6, b); g.addColorStop(1, a); return g; };
    const shade = (x, w) => { const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, marD); g.addColorStop(0.42, marM); g.addColorStop(0.82, marL); g.addColorStop(1, marM); return g; };
    const finial = (x, y, s) => { c.strokeStyle = goldS; c.lineWidth = 0.035 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 0.32 * s); c.stroke(); c.fillStyle = goldS; c.beginPath(); c.arc(x, y - 0.12 * s, 0.045 * s, 0, TAU); c.fill(); c.beginPath(); c.arc(x, y - 0.24 * s, 0.035 * s, 0, TAU); c.fill(); };
    const windows = (x0, x1, by, h, p) => { const n = Math.max(1, Math.round((x1 - x0) / 0.5)); for (let i = 0; i < n; i++) { const wx = x0 + (i + 0.5) * (x1 - x0) / n; c.fillStyle = lit(wx, by, p) ? lamp : win; c.beginPath(); archPath(c, wx, by, (x1 - x0) / n * 0.55, h); c.fill(); } };
    const dome = (x, by, w, h, drumH) => { c.fillStyle = shade(x, w * 0.9); c.fillRect(x - w * 0.43, by - drumH, w * 0.86, drumH); c.fillStyle = shade(x, w * 1.1); c.beginPath(); onion(c, x, by - drumH, w, h); c.fill();
      c.fillStyle = goldS; c.fillRect(x - w * 0.44, by - drumH, w * 0.88, 0.03); if (drumH > 0.2) windows(x - w * 0.36, x + w * 0.36, by - drumH * 0.15, drumH * 0.62, near ? 0.4 : 0.25); finial(x, by - drumH - h, Math.max(0.6, w * 0.55)); };
    const chhatri = (x, by, w) => { const ph = w * 0.7; c.fillStyle = marM; for (const px of [-0.42, -0.14, 0.14, 0.42]) c.fillRect(x + px * w - 0.025, by - ph, 0.05, ph); if (lit(x, by, 0.3)) { c.fillStyle = 'rgba(255,217,138,0.5)'; c.fillRect(x - w * 0.38, by - ph * 0.8, w * 0.76, ph * 0.75); }
      c.fillStyle = shade(x, w); c.fillRect(x - w * 0.55, by - ph - w * 0.08, w * 1.1, w * 0.08); c.beginPath(); onion(c, x, by - ph - w * 0.08, w * 0.95, w * 0.75); c.fill(); finial(x, by - ph - w * 0.08 - w * 0.75, w * 0.6); };
    const minaret = (x, by, h, w) => { c.fillStyle = shade(x, w); c.beginPath(); c.moveTo(x - w / 2, by); c.lineTo(x - w * 0.38, by - h); c.lineTo(x + w * 0.38, by - h); c.lineTo(x + w / 2, by); c.closePath(); c.fill();
      for (const f of [0.36, 0.66]) { c.fillStyle = marL; c.fillRect(x - w * 0.75, by - h * f, w * 1.5, 0.08); c.fillStyle = goldS; c.fillRect(x - w * 0.75, by - h * f + 0.08, w * 1.5, 0.02); }
      if (lit(x, by, 0.6)) { c.fillStyle = lamp; c.fillRect(x - 0.03, by - h * 0.52, 0.06, 0.12); } chhatri(x, by - h, w * 1.25); };
    const cypress = (x, by, h) => { c.fillStyle = cyp; c.beginPath(); c.moveTo(x, by - h); c.quadraticCurveTo(x + h * 0.17, by - h * 0.45, x + h * 0.06, by); c.lineTo(x - h * 0.06, by); c.quadraticCurveTo(x - h * 0.17, by - h * 0.45, x, by - h); c.fill(); };
    const arcade = (x0, x1, h, by, p) => { by = by || 0; c.fillStyle = G(x0, x1, marM, marL); c.fillRect(x0, by - h, x1 - x0, h); c.fillStyle = goldS; c.fillRect(x0, by - h, x1 - x0, 0.03); windows(x0, x1, by - 0.06, h * 0.72, p == null ? (near ? 0.3 : 0.15) : p);
      if (near) { const n = Math.round((x1 - x0) / 0.28); for (let i = 0; i <= n; i++) { c.fillStyle = marL; c.fillRect(x0 + i * (x1 - x0) / n - 0.03, by - h - 0.1, 0.06, 0.1); } } };
    const gate = (x, w, h) => { c.fillStyle = G(x - w / 2, x + w / 2, marM, marL); c.fillRect(x - w / 2, -h, w, h); c.fillStyle = goldS; c.fillRect(x - w / 2, -h, w, 0.04); c.strokeStyle = goldS; c.lineWidth = 0.03; c.strokeRect(x - w * 0.38, -h * 0.9, w * 0.76, h * 0.86);
      c.fillStyle = win; c.beginPath(); archPath(c, x, 0, w * 0.56, h * 0.78); c.fill(); c.fillStyle = 'rgba(255,217,138,0.55)'; c.beginPath(); archPath(c, x, 0, w * 0.3, h * 0.5); c.fill(); for (const s of [-1, 1]) { c.fillStyle = marL; c.fillRect(x + s * w / 2 - 0.05, -h - 0.35, 0.1, 0.35); finial(x + s * w / 2, -h - 0.35, 0.5); } };
    const bastion = (x, h, w) => { c.fillStyle = shade(x, w); c.fillRect(x - w / 2, -h, w, h); c.fillStyle = marL; c.fillRect(x - w * 0.6, -h - 0.12, w * 1.2, 0.12); for (let i = 0; i < 4; i++) c.fillRect(x - w * 0.6 + i * w * 0.4, -h - 0.26, w * 0.2, 0.14); c.fillStyle = shade(x, w * 0.9); c.beginPath(); onion(c, x, -h - 0.12, w * 0.8, w * 0.7); c.fill(); finial(x, -h - 0.12 - w * 0.7, 0.55);
      for (let k = 0; k < 3; k++) { const yy = -h * (0.25 + k * 0.25); c.fillStyle = lit(x, yy, 0.4) ? lamp : win; c.fillRect(x - 0.04, yy - 0.18, 0.08, 0.18); } };
    // the layout along the period (made once with the strip's random draws), then drawn at -per, 0 and +per so the strip wraps
    const lay = [];
    if (near) { let x = 0.6, n = 0, last = -1; while (x < per - 3) { let ty = n === 0 ? 0 : Math.floor(R() * 4); if (ty === last) ty = (ty + 1 + Math.floor(R() * 3)) % 4; last = ty; const k = [0.1, 0.4, 0.7, 0.9][ty], x0 = x; let w;
        if (k < 0.34) { const big = 2.4 + 1.5 * R(), hm = [4.6 + 1.4 * R(), 4.6 + 1.4 * R()], cs = [R(), R(), R()], ah = 0.75 + 0.3 * R(); w = big * 2.4; const mid = x0 + w / 2;
          lay.push(() => { for (let i = 0; i < 3; i++) cypress(x0 + cs[i] * w, 0, 0.9 + 0.7 * cs[(i + 1) % 3]); arcade(x0 - 0.3, x0 + w + 0.3, ah); minaret(x0 + 0.15, -0.6, hm[0], 0.32); minaret(x0 + w - 0.15, -0.6, hm[1], 0.32);
            c.fillStyle = G(mid - big * 0.9, mid + big * 0.9, marM, marL); c.fillRect(mid - big * 0.95, -1.9, big * 1.9, 1.3); windows(mid - big * 0.85, mid + big * 0.85, -0.7, 0.5, 0.35);
            dome(mid - big * 0.75, -1.9, big * 0.42, big * 0.45, 0.35); dome(mid + big * 0.75, -1.9, big * 0.42, big * 0.45, 0.35); dome(mid, -1.9, big, big * 1.05, 0.75); chhatri(mid - big * 0.95, -1.9, 0.5); chhatri(mid + big * 0.95, -1.9, 0.5); gate(mid, big * 0.8, 1.6); }); }
        else if (k < 0.58) { w = 6 + 4 * R(); const nc = 3 + Math.floor(R() * 3), cd = 0.9 + 0.5 * R();
          lay.push(() => { arcade(x0, x0 + w, 1.5, 0, 0.35); arcade(x0 + 0.35, x0 + w - 0.35, 0.9, -1.5, 0.3); for (let i = 0; i < nc; i++) chhatri(x0 + 0.6 + i * (w - 1.2) / (nc - 1), -2.4, 0.55); dome(x0 + w / 2, -2.4, cd, cd * 1.0, 0.3);
            for (let i = 1; i < Math.floor(w / 1.4); i++) { const jx = x0 + i * w / Math.floor(w / 1.4); c.fillStyle = marL; c.fillRect(jx - 0.22, -1.25, 0.44, 0.34); c.fillStyle = lit(jx, -1.1, 0.5) ? lamp : win; c.fillRect(jx - 0.14, -1.2, 0.28, 0.22); c.fillStyle = shade(jx, 0.5); c.beginPath(); onion(c, jx, -1.25, 0.46, 0.3); c.fill(); } gate(x0 + w / 2, 1.6, 1.4); }); }
        else if (k < 0.8) { w = 7 + 3 * R(); const pw = 2.6 + R(), cy0 = R();
          lay.push(() => { const mid = x0 + w / 2; arcade(x0, x0 + w, 0.45, 0, 0.2); for (let i = 0; i < 8; i++) { const cx0 = i < 4 ? x0 + 0.4 + i * (w / 2 - pw / 2 - 0.6) / 3 : mid + pw / 2 + 0.4 + (i - 4) * (w / 2 - pw / 2 - 0.6) / 3; cypress(cx0, 0, 1.3 + 0.5 * md(cy0 + i * 0.37, 1)); }
            c.fillStyle = G(mid - pw / 2, mid + pw / 2, marM, marL); c.fillRect(mid - pw / 2, -1.6, pw, 1.6); c.fillStyle = marL; c.fillRect(mid - pw / 2 - 0.1, -1.72, pw + 0.2, 0.12); windows(mid - pw * 0.42, mid + pw * 0.42, -0.1, 1.15, 0.55);
            chhatri(mid - pw / 2, -1.72, 0.55); chhatri(mid + pw / 2, -1.72, 0.55); dome(mid, -1.72, pw * 0.45, pw * 0.42, 0.2); }); }
        else { w = 6 + 3 * R(); const nb = 2 + Math.floor(R() * 2), wh = 1.8 + 0.6 * R();
          lay.push(() => { c.fillStyle = G(x0, x0 + w, marM, marL); c.fillRect(x0, -wh, w, wh); c.fillStyle = marL; for (let i = 0; i < w / 0.3; i++) c.fillRect(x0 + i * 0.3, -wh - 0.14, 0.15, 0.14); for (let i = 0; i <= nb; i++) bastion(x0 + i * w / nb, wh + 0.9, 0.95); gate(x0 + w / 2, 1.4, wh * 0.8); }); }
        x += w + 1.0 + 2.2 * R(); n++; if (R() < 0.6) { const gx = x - 0.7 - R() * 0.4, gh = 1.3 + R(); lay.push(() => cypress(gx, 0, gh)); } } }
    else { let x = 0.3; while (x < per - 0.6) { const k = R(), x0 = x;
        if (k < 0.4) { const w = 0.9 + 1.2 * R(); lay.push(() => { c.fillStyle = G(x0 - w / 2, x0 + w / 2, marM, marL); c.fillRect(x0 - w * 0.55, -0.7, w * 1.1, 0.7); dome(x0, -0.7, w, w * 1.05, 0.3); }); x += w + 0.4 + R(); }
        else if (k < 0.65) { const h = 1.8 + 1.4 * R(); lay.push(() => minaret(x0, 0, h, 0.16)); x += 0.6 + R() * 0.8; } else { const w = 1 + 2 * R(), h = 0.45 + 0.3 * R(); lay.push(() => arcade(x0, x0 + w, h)); x += w + 0.2; } } }
    if (!near) { const g = c.createLinearGradient(0, -1.8, 0, 0); g.addColorStop(0, 'rgba(60,80,140,0)'); g.addColorStop(1, 'rgba(70,92,156,0.42)'); c.fillStyle = g; c.fillRect(0, -1.8, per, 1.8); }   // (the haze glowing low over the far water)
    for (const ox of [-per, 0, per]) { c.save(); c.translate(ox, 0); for (const f of lay) f(); c.restore(); }
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = near ? 'rgba(30,44,86,0.2)' : 'rgba(28,42,76,0.36)'; c.fillRect(0, -S0.up, per, S0.up); c.globalCompositeOperation = 'source-over';
    // the reflection: the skyline mirrored under the waterline, rippled, darker and bluer the deeper; ripples of light; the sea
    const sd = sky.getContext('2d').getImageData(0, 0, W, Hu).data, sea0 = C3(near ? '#081430' : '#0C1934'), sea1 = C3(near ? '#122650' : '#182A52'), tint = C3(near ? '#3A4C7C' : '#46588A'), glint = C3('#D8E4FF');
    const Pr = P / 2, Wr = Math.round(W / 2), Hr = Math.round(S0.dn * Pr), DN = S0.dn, star = C3('#E8EEFF');
    const rf = pix(Wr, Hr, (x, y, q) => { const z = (y + 0.5) / Pr, u = (x + 0.5) / Pr, wob = Math.sin(z * 9 + fbu(u, 0.5, z * 3, 181, 2, per) * 9) * (0.5 + z * 1.2) * 0.06, sx = md(Math.round((u + wob) * P), W), sy = Hu - 1 - Math.round(z * P * 1.15);
      setC(q, sea0, 1); mixTo(q, sea1, ss(DN * 0.7, 0, z) * 0.6); q[3] = 1;
      if (sy >= 0) { let a = 0, r = 0, g = 0, b = 0; for (const dx of [-1, 0, 1]) { const i = (sy * W + md(sx + dx, W)) * 4, aa = sd[i + 3] / 255; a += aa; r += sd[i] * aa; g += sd[i + 1] * aa; b += sd[i + 2] * aa; }
        if (a > 0) { const k = a / 3 * 0.6 * (1 - ss(0.2 * DN, DN * 0.6, z)); r /= a * 255; g /= a * 255; b /= a * 255; q[0] = lerp(q[0], lerp(r, tint[0], 0.45), k); q[1] = lerp(q[1], lerp(g, tint[1], 0.45), k); q[2] = lerp(q[2], lerp(b, tint[2], 0.4), k); } }
      const rip = Math.pow(Math.max(0, Math.sin(z * (12 + 4 * z) + fbu(u, 0.3, z, 183, 2, per) * 7)), 14) * (0.3 + 0.5 * fbu(u, 1.5, z * 4, 185, 2, per)); addC(q, glint, rip * 0.1 * (1 - ss(DN * 0.5, DN, z)));
      if (z < 0.08) addC(q, glint, (1 - z / 0.08) * 0.1);
      if (hh(x, y, 187) < 0.004 && z > 0.6) addC(q, star, 0.25 + 0.35 * hh(x, y, 189));   // (stars held in the dark water)
      mixTo(q, sea0, ss(DN * 0.7, DN, z)); });
    return { cv: sky, rf, P, W, H: Hu, Hd: DN * P, sea: near ? '#081430' : '#0C1934' }; }
  /* ======================= things adrift ======================= */
  // a boulder or a slab of crust (v: its shape; tint: its depth's haze); the Shafts' basalt crowned with moonstone crystal
  function rockPic(land, v, tk, P) { return keep(`rock|${land}|${v}|${tk}|${P}`, () => { const deep = land === 'shafts', r0 = [0.55, 0.78, 0.95, 0.62, 0.86, 0.7][v % 6], chunk = v % 2 === 1, trail = !deep && v % 3 === 0 ? 2.4 : 0, crys = deep && v % 3 !== 2;
    const Wd = Math.ceil(2.5 * r0 * P), Hu = deep && crys ? 1.9 * r0 : 1.25 * r0, Ht = Math.ceil((Hu + 1.1 * r0 + trail * r0) * P), cx = Wd / 2, cy = Hu * P, haze = LANDS[land].haze;
    const lit = C3(deep ? '#4A4A86' : '#9A9DAA'), dk = C3(deep ? '#0A0920' : '#0E0F16'), topc = C3(deep ? '#5C5C9A' : '#B6B9C6'), ms = C3('#A9C8F0'), vio = C3('#B9A6FF'), ash = C3('#C2C4CE'), L = deep ? [0.42, 0.55, 0.72] : [-0.62, -0.52, 0.59];
    const a1 = v * 1.7, a2 = v * 2.9, sd = 191 + v * 7;
    const cv = pix(Wd, Ht, (x, y, q) => { const lx = (x + 0.5 - cx) / (r0 * P), ly = (y + 0.5 - cy) / (r0 * P), an = Math.atan2(ly, lx), rr = 1 + 0.16 * Math.sin(3 * an + a1) + 0.08 * Math.sin(5 * an + a2) + 0.12 * (fp(an / TAU + 0.5, 9, sd, 2) - 0.5);
      let d = Math.hypot(lx, ly / 0.78) / rr; const cutY = -0.36 + 0.14 * (fb(lx * 2.6 + v, 0.5, sd + 12, 2) - 0.5) + 0.07 * (hh(Math.floor(lx * 4.5 + 9), v, sd + 13) - 0.5), flat = chunk && ly < cutY; if (d < 1 && !flat) {   // (pol: a slab's top broken, not sawn flat)
        const nz = Math.sqrt(Math.max(0, 1 - d * d)), nx = lx / rr, ny = ly / 0.78 / rr, nn = Math.hypot(nx, ny, nz) || 1, lam = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / nn), tex = fb(lx * 3 + v * 5, ly * 3, sd + 1, 3);
        const fc = facets(lx * 2.1 + v * 3, ly * 2.1, sd + 8, deep ? 0.5 : -0.75, deep ? 0.7 : -0.6, 0, 1);
        setC(q, dk, 1); mixTo(q, lit, clamp(Math.pow(lam, 0.85) * (0.68 + 0.38 * fc) * (0.85 + 0.3 * tex), 0, 1)); if (chunk && ly < cutY + 0.16) mixTo(q, topc, ss(cutY + 0.16, cutY + 0.02, ly) * 0.8 * (0.5 + 0.5 * lam));
        if (!deep) { const gx = Math.floor(lx / 0.32), gy = Math.floor(ly / 0.32); for (let j = 0; j <= 1; j++) for (let i = 0; i <= 1; i++) { const a = gx + i, b = gy + j; if (hh(a, b, sd + 2) > 0.18) continue; const px = (a + 0.5) * 0.32 + (hh(a, b, sd + 3) - 0.5) * 0.1, py = (b + 0.5) * 0.32, cr = 0.06 + 0.07 * hh(a, b, sd + 4), dd = Math.hypot(lx - px, ly - py) / cr;
          if (dd < 1.25) { const lt = ((lx - px) * -L[0] + (ly - py) * -L[1]) / cr, kk = dd < 1 ? 0.72 + 0.4 * ss(-0.3, 0.9, lt) : 1 + 0.18 * (1 - Math.abs(dd - 1.12) / 0.13) * ss(0.2, -0.6, lt); q[0] *= kk; q[1] *= kk; q[2] *= kk; } } }
        else { cellN(lx * 1.7 + v * 3, ly * 1.7, sd + 5); const e = WD[1], vm = ss(0.5, 0.64, fb(lx * 1.5 + v, ly * 1.5, sd + 6, 2)); addC(q, WD[2] > 0.5 ? vio : ms, vm * (ss(0.04, 0.006, e) * 0.6 + ss(0.12, 0, e) * 0.06) * (0.4 + 0.6 * lam)); }
        if (ly > 0.25) mixTo(q, dk, ss(0.25, 0.75, ly) * 0.5);
        mixTo(q, haze, tk); q[3] = clamp((1 - d) * r0 * P * 1.2 + 0.5, 0, 1) * (chunk ? clamp((ly - cutY) * r0 * P + 0.5, 0, 1) : 1); return; }
      if (trail && ly > 0.4) { const tr = 0.3 * Math.exp(-Math.pow(lx / 0.42, 2)) * (1 - ss(0.6, trail + 0.4, ly)) * ss(0.4, 0.8, ly) * (0.45 + 0.6 * fb(lx * 5 + v, ly * 0.7, sd + 6, 3)); if (tr > 0.004) { setC(q, ash, 1); mixTo(q, haze, tk * 0.6); q[3] = tr; } } });
    if (crys) { const c = cv.getContext('2d'), R = rng(sd); c.save(); c.translate(cx, cy); c.scale(r0 * P, r0 * P); const n = 3 + (v % 3) * 2;
      for (let i = 0; i < n; i++) { const bx = (R() - 0.5) * 1.1, by0 = -0.55 - 0.15 * R(), ln = 0.45 + 0.75 * R(), ang = (R() - 0.5) * 0.9, w = 0.07 + 0.07 * R(), tx = bx + Math.sin(ang) * ln, ty = by0 - Math.cos(ang) * ln, col = R() < 0.55 ? '#A9C8F0' : '#B9A6FF';
        const g = c.createLinearGradient(bx, by0, tx, ty); g.addColorStop(0, '#2A2C6A'); g.addColorStop(0.5, col); g.addColorStop(1, '#F2F6FF'); c.fillStyle = g; c.globalAlpha = 1 - tk * 0.6;
        c.beginPath(); c.moveTo(bx - w, by0); c.lineTo(tx - w * 0.3, ty + w * 0.6); c.lineTo(tx, ty); c.lineTo(tx + w * 0.3, ty + w * 0.6); c.lineTo(bx + w, by0); c.closePath(); c.fill(); }
      c.restore(); }
    return { cv, ax: cx, ay: cy, P, r0 }; }); }
  // a shelf of the broken Mare drifting in the chasm: its plateau (crater rims, a massif, boulders) in the low sun, its lip lit, the
  // underside a hanging mountain of strata and rubble, ash pouring from its points and fading into the void
  function shelfPic(land, v, tk, P) { return keep(`shelf|${land}|${v}|${tk}|${P}`, () => { const wT = [11, 14.5, 9][v % 3], up = 1.7, dn = Math.min(5.6, 0.5 * wT), fl = 3.2, Ht = up + dn + fl, W = Math.round(wT * P), H = Math.round(Ht * P), sd = 301 + v * 17 + Math.round(tk * 100), R = rng(sd), haze = LANDS[land].haze;
    const sh = C3('#101119'), lit = C3('#A2A5B2'), crest = C3('#F2F4FC'), top = C3('#7C7F8C'), lipc = C3('#E2E4EE'), u0 = C3('#0E0F16'), u1 = C3('#52545F'), blue = C3('#6E9CE8'), ash = C3('#D2D4DE'), lobes = [], falls = [], hills = [], spikes = [];
    lobes.push([0.42 + (R() - 0.5) * 0.2, 0.16, 1]); for (let i = 0; i < 4; i++) lobes.push([0.1 + R() * 0.8, 0.04 + R() * 0.08, 0.3 + R() * 0.55]);
    for (let i = 0; i < 6; i++) spikes.push([0.12 + R() * 0.76, 0.008 + R() * 0.02, 0.15 + R() * 0.35]);   // (pol: thin crags hanging from the underside)
    for (const [m, w, d] of lobes) if (d > 0.45 || R() < 0.5) falls.push([m + (R() - 0.5) * w * 0.4, 0.1 + R() * 0.25, 0.55 + 0.45 * R()]);
    const nh = 3 + Math.floor(R() * 3); for (let i = 0; i < nh; i++) hills.push([0.12 + R() * 0.76, 0.05 + R() * 0.09, 0.12 + R() * (i === 0 ? 0.5 : 0.24), R() < 0.5]);
    const eL = 0.05 + 0.07 * R(), eR = 0.05 + 0.07 * R(), NS = Math.max(4, Math.round(wT * 1.4));
    // (pol: the slab's profile, column by column: sk its broken skyline (above the lip's line, z < 0), lp the plateau's front edge, bt
    //  the tip of the underside; terraces, crater rims, notches bitten out of the crust, the ends broken off lower and thinner)
    const sk = new Float32Array(W), lp = new Float32Array(W), bt = new Float32Array(W), env = new Float32Array(W);
    for (let x = 0; x < W; x++) { const t = (x + 0.5) / W, e = ss(0, eL, t) * ss(1, 1 - eR, t), e2 = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.35); env[x] = e;
      const j = Math.floor(t * NS), fj = t * NS - j, st = lerp((hh(j, v, sd + 13) - 0.5) * 0.26, (hh(j + 1, v, sd + 13) - 0.5) * 0.26, ss(0.78, 1, fj));
      let h0 = 0.16 + 0.2 * fb(t * 7, v, sd + 11, 3) + 0.1 * fb(t * 26, v, sd + 12, 2) + st;
      for (const [m, w, hgt, crater] of hills) { const qq = (t - m) / w; h0 += crater ? hgt * 0.75 * Math.exp(-Math.pow((Math.abs(qq) - 0.8) / 0.3, 2)) * (Math.abs(qq) < 1.6 ? 1 : 0) - (Math.abs(qq) < 0.75 ? hgt * 0.25 * (1 - qq * qq / 0.56) : 0) : hgt * Math.exp(-qq * qq) * (1 + 0.18 * Math.sin(qq * 5 + m * 9)); }
      const bq = Math.floor(t * wT * 2.1); if (hh(bq, v, sd + 14) < 0.13) h0 -= (0.1 + 0.2 * hh(bq, v, sd + 15)) * Math.sin(Math.PI * clamp(t * wT * 2.1 - bq, 0, 1));
      sk[x] = -Math.max(0.03, h0) * (0.3 + 0.7 * ss(0, 0.5, e)) - (1 - e) * 0.05; const nq = Math.floor(t * wT * 1.3), nb = hh(nq, v, sd + 18) < 0.3 ? 0.28 * Math.pow(Math.sin(Math.PI * clamp(t * wT * 1.3 - nq, 0, 1)), 0.7) : 0;   /* (v621 SKY: the plateau's front edge wanders far more and is bitten into in places: no long straight lip) */
      lp[x] = (0.08 + 0.55 * fb(t * 3.2, v, sd + 16, 3) + 0.2 * fb(t * 13, v, sd + 17, 2) + nb) * (0.4 + 0.6 * e);
      let d0 = 0.26 * e2; for (const [m, w, d] of lobes) d0 = Math.max(d0, d * Math.exp(-Math.pow((t - m) / w, 2)) * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.6));
      for (const [m, w, d] of spikes) { const qq = Math.abs(t - m) / w; if (qq < 1) d0 += d * (1 - qq) * (1 - qq) * e2; }
      bt[x] = lp[x] + Math.max(0.06, d0 * dn * (0.85 + 0.3 * fb(t * 34, v, sd + 2, 2)) * (0.25 + 0.75 * ss(0, 0.32, t) * ss(1, 0.68, t))) * Math.pow(e, 0.6);   /* (tapering to its ends: a hanging mountain, not a block) */ if (e <= 0.001) { sk[x] = 1; bt[x] = 0; } }
    const cv = pix(W, H, (x, y, q) => { const z = (y + 0.5) / P - up, u = (x + 0.5) / P, t = (x + 0.5) / W, e = env[x], s0 = sk[x], l0 = lp[x], b0 = bt[x]; if (e <= 0.001) return;
      if (z < s0 - 1 / P) return;
      if (z < l0) {   // (the plateau seen from just above: lit where it faces the low sun, a white crest, crater pits, its front edge bright)
        const sl = (sk[Math.min(W - 1, x + 1)] - sk[Math.max(0, x - 1)]) * P / 2, face = ss(0.5, -0.6, sl), dep = z - s0, n = fb(u * 3, z * 3, sd + 3, 2);
        setC(q, top, 0.72 + 0.4 * n); const nr = 1 - ss(0, 0.2, dep); mixTo(q, lit, clamp(face * 0.55 * nr, 0, 1)); mixTo(q, sh, clamp(ss(-0.1, -0.6, sl) * 0.5 * nr, 0, 0.6)); mixTo(q, crest, ss(0.06, 0, dep) * (0.35 + 0.65 * face));
        const cx2 = Math.floor(u * 2.6), cz = Math.floor((z - s0) * 5); if (hh(cx2, cz, sd + 21) < 0.28) { const pu = (cx2 + 0.3 + 0.4 * hh(cx2, cz, sd + 22)) / 2.6, pz = s0 + (cz + 0.5) / 5, du = (u - pu) * 6, dz = (z - pz) * 14, dd = du * du + dz * dz; if (dd < 1) { const k2 = -du * 0.7 - dz * 0.3; mixTo(q, k2 > 0 ? sh : lipc, 0.35 * (1 - dd)); } }
        mixTo(q, lipc, ss(l0 - 0.05, l0, z) * 0.7 * (0.4 + 0.6 * e)); mixTo(q, haze, tk); q[3] = clamp((z - s0) * P + 0.5, 0, 1); return; }
      if (z < b0) {   // (the underside: a hanging mountain of broken strata and facets, lit from the left, darker toward its tip, a rim of light)
        const zz = z - l0, d = b0 - l0, fc = facets(u * 1.3, zz * 1.1, sd + 5, -1, 0.35, 0, 1), side = ss(0.5, 0.02, t) * 0.45, band = 0.5 + 0.5 * Math.sin(zz * 7 + fb(u * 1.4, zz, sd + 8, 2) * 5), tipk = ss(d * 0.25, d, zz);
        setC(q, u0, 1); mixTo(q, u1, clamp(0.12 + fc * 0.5 + side + 0.14 * band * (1 - ss(0, 1.2, zz)) + 0.3 * (fb(u * 0.9, zz * 0.9, sd + 9, 3) - 0.5), 0, 1) * (1 - 0.78 * tipk));
        addC(q, blue, Math.pow(ss(0.6, 1, t), 2) * 0.16 * (1 - tipk)); if (zz < 0.08) mixTo(q, lipc, (1 - zz / 0.08) * 0.35);
        { const g2 = (bt[Math.min(W - 1, x + 1)] - bt[Math.max(0, x - 1)]) * P / 2; mixTo(q, lit, ss(0.07, 0, b0 - z) * 0.35 * ss(0.3, -0.8, g2)); }
        mixTo(q, haze, tk + (1 - tk) * 0.2 * ss(d * 0.5, d, zz)); q[3] = clamp((b0 - z) * P + 0.5, 0, 1); return; }
      let A = 0, B = 0; for (const [m, w, s2] of falls) { const du = (t - m) * wT, d0 = bt[clamp(Math.round(m * W), 0, W - 1)], dz = z - d0 + 0.2; if (dz < 0) continue; const wz = w * (1 + 0.32 * dz), dx = du / wz; if (Math.abs(dx) > 2.2) continue;
        const k = Math.exp(-dx * dx * 2.4) * clamp(0.4 + 0.8 * fb(dx * 2.2 + m * 9, dz * 0.3, sd + 7, 3), 0, 1.2) * (1 - ss(0.5, fl + 0.4, dz)) * ss(0, 0.3, dz) * s2; A += k * 0.75; B += k * Math.exp(-dz * 0.8); }
      if (A > 0.004) { setC(q, ash, 1); mixTo(q, [1, 1, 1], clamp(B, 0, 1) * 0.5); mixTo(q, haze, tk * 0.6); q[3] = clamp(A, 0, 0.85); } });
    return { cv, P, W, H, wT, up, ax: W / 2, ay: up * P }; }); }
  // a floating lantern of the Castle (paper and gold, a warm light within)
  function lanternPic(P) { return keep(`lantern|${P}`, () => { const S = Math.max(8, Math.round(P * 0.7)), w = S, h = Math.round(S * 1.35), body = C3('#FFB868'), core = C3('#FFF2C8'), gold = C3('#C89A4A');
    return { cv: pix(w, h, (x, y, q) => { const u = (x + 0.5) / w * 2 - 1, v = (y + 0.5) / h; if (v < 0.12) { if (Math.abs(u) < 0.32 - v * 1.2) { setC(q, gold, 1); q[3] = 1; } return; }
      if (v > 0.86) { if (Math.abs(u) < 0.36) { setC(q, gold, 0.9); q[3] = 1; } return; } const vv = (v - 0.12) / 0.74, hw = 0.55 + 0.42 * Math.sin(vv * Math.PI); if (Math.abs(u) > hw) return;
      setC(q, body, 1); mixTo(q, core, Math.exp(-(u * u / (hw * hw) * 2.2 + Math.pow((vv - 0.6) / 0.35, 2)))); if (Math.abs(md(u / hw * 2.5, 1) - 0.5) < 0.06) { q[0] *= 0.82; q[1] *= 0.78; q[2] *= 0.75; } q[3] = clamp((hw - Math.abs(u)) * w * 0.5 + 0.5, 0, 1); }), w, h }; }); }
  // the Shafts' gravity ring, its left half (drawn twice, the second mirrored; turned on the screen by narrowing it): a silver band
  // in two rails, a groove between them with glowing glyphs, four moonstones; lit silver from above, blue from the heart below
  function ringPic(Rr) { return keep(`ring|${Rr}`, () => { const R = Rr, bw = 0.075, W = Math.ceil(R * (1 + bw * 1.6)), H = Math.ceil(R * 2 * (1 + bw * 1.6)), cy = H / 2, sil = C3('#D8E0F6'), dk = C3('#20244A'), blue = C3('#6E92F0'), glyph = C3('#CFE6FF'), ms = C3('#E2EEFF'), haze = LANDS.shafts.haze;
    return { cv: pix(W, H, (x, y, q) => { const dx = (x + 0.5 - W) / R, dy = (y + 0.5 - cy) / R, r = Math.hypot(dx, dy), an = Math.atan2(dy, dx), d = (r - 1) / bw;
      let gem = 9; for (let i = 0; i < 3; i++) { const gx = Math.cos(i === 0 ? -Math.PI * 0.75 : i === 1 ? Math.PI : Math.PI * 0.75), gy = Math.sin(i === 0 ? -Math.PI * 0.75 : i === 1 ? Math.PI : Math.PI * 0.75); gem = Math.min(gem, Math.hypot(dx - gx, dy - gy) / bw); }
      if (gem < 3.2) { if (gem < 0.8) { setC(q, blue, 0.7); mixTo(q, ms, 1 - gem / 0.8); q[3] = clamp((0.8 - gem) * R * bw + 0.5, 0, 1); return; } if (Math.abs(d) > 1) { setC(q, ms, 1); q[3] = Math.exp(-(gem - 0.8) * 1.8) * 0.35; return; } }
      if (Math.abs(d) > 1) return;
      const top = Math.max(0, -Math.sin(an)), bot = Math.max(0, Math.sin(an)), tube = Math.sqrt(Math.max(0, 1 - d * d)), rail = Math.abs(d) > 0.3 ? 1 : 0;
      let k = rail ? (0.3 + 0.55 * tube) * (0.55 + 0.45 * top) + 0.5 * Math.pow(top, 6) * Math.pow(tube, 4) : 0.12;
      setC(q, dk, 1); mixTo(q, sil, clamp(k, 0, 1)); addC(q, blue, bot * bot * 0.35 * (rail ? tube : 0.4));
      if (!rail) { const seg = Math.floor(md(an / TAU * 56, 56)), f = md(an / TAU * 56, 1); if (hh(seg, 1, 251) > 0.3 && f > 0.15 && f < 0.85 && Math.abs(d) < 0.16 + 0.1 * hh(seg, 2, 251)) addC(q, glyph, 0.85); else addC(q, glyph, 0.12); }
      if (rail && Math.abs(Math.abs(d) - 0.62) < 0.06) { q[0] *= 0.7; q[1] *= 0.7; q[2] *= 0.75; }
      mixTo(q, haze, 0.18); q[3] = clamp((1 - Math.abs(d)) * R * bw * 1.5, 0, 1); }), R, W, H }; }); }
  // a colossal pillar of the Shafts (repeating up and down every 14 tiles): fluted dark basalt, moonstone veins in its cracks, the
  // heart's blue on its right edge, clusters of crystal growing from its side
  function colPic(v, P) { return keep(`col|${v}|${P}`, () => { const Wt = 3.4, Ht = 14, W = Math.round(Wt * P), H = Math.round(Ht * P), r0 = C3('#090820'), r1 = C3('#2C2C6A'), rim = C3('#6E8CE8'), ms = C3('#A9C8F0'), vio = C3('#B9A6FF'), hi = C3('#F2F6FF'), haze = LANDS.shafts.haze, sd = 201 + v * 11, HP = Math.round(Ht * 0.7);
    const cv = pix(W, H, (x, y, q) => { const z = (y + 0.5) / P, u = (x + 0.5) / P - Wt / 2, hw = 0.72 + 0.28 * fb(z / Ht * 4, v, sd, 3, 4, 0) + 0.18 * Math.pow(Math.max(0, Math.sin(z / Ht * TAU * 2 + v)), 6), ax = Math.abs(u); if (ax > hw) return;
      const nx = u / hw, flute = 0.88 + 0.12 * Math.cos(nx * 8 + fb(z * Math.round(Ht * 0.6) / Ht, v, sd + 4, 2, Math.round(Ht * 0.6), 0) * 3), sh2 = (0.18 + 0.5 * Math.max(0, nx * 0.7 + 0.3)) * flute;
      setC(q, r0, 1); mixTo(q, r1, clamp(sh2 * 0.8 + 0.25 * (fb(u * 1.6, z * HP / Ht, sd + 2, 3, 0, HP) - 0.5), 0, 1)); addC(q, rim, Math.pow(Math.max(0, nx), 5) * 0.65 + Math.pow(Math.max(0, -nx), 10) * 0.12);
      cellN(u * 2.2 + v * 3, z * Math.round(Ht * 1.3) / Ht, sd + 3, 0, Math.round(Ht * 1.3)); const e = WD[1], vm = ss(0.56, 0.68, fb(u * 0.8, z * Math.round(Ht * 0.35) / Ht, sd + 5, 2, 0, Math.round(Ht * 0.35))); addC(q, WD[2] > 0.5 ? vio : ms, vm * (ss(0.035, 0.005, e) * 0.55 + ss(0.1, 0, e) * 0.06)); addC(q, hi, vm * ss(0.012, 0, e) * 0.3);
      mixTo(q, haze, 0.16); q[3] = clamp((hw - ax) * P + 0.5, 0, 1); });
    const c = cv.getContext('2d'), R = rng(sd), side = v % 2 ? 1 : -1; c.save(); c.scale(P, P);
    for (let n = 0; n < 2; n++) { const bz = 2 + n * 7 + R() * 3, bx = Wt / 2 + side * 0.7; for (let i = 0; i < 5; i++) { const ang = side * (0.5 + R() * 0.9) - Math.PI / 2 * 0, ln = 0.35 + 0.6 * R(), w = 0.06 + 0.06 * R(), by = bz + (R() - 0.5) * 0.6, tx = bx + Math.cos(ang - (side > 0 ? 0 : Math.PI)) * ln * side * side, ty = by - Math.sin(Math.abs(ang)) * ln * 0.6, col = R() < 0.55 ? '#A9C8F0' : '#B9A6FF';
        const g = c.createLinearGradient(bx, by, tx, ty); g.addColorStop(0, '#24266A'); g.addColorStop(0.55, col); g.addColorStop(1, '#F4F8FF'); c.fillStyle = g; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(bx, by - w); c.lineTo(tx, ty); c.lineTo(bx, by + w); c.closePath(); c.fill(); } }
    c.restore(); return { cv, W, H, Wt, Ht }; }); }
  // the glitter of the black sun's corona on the mirror sea (a column of broken light under it)
  function glitterPic(P) { return keep(`glitter|${P}`, () => { const W = Math.round(P * 2.4), H = Math.round(P * 7), g = C3('#FFE2A0'), s = C3('#E0E8FF');
    return { cv: pix(W, H, (x, y, q) => { const u = (x + 0.5) / W * 2 - 1, z = (y + 0.5) / P, wd = 0.25 + 0.12 * z, k = Math.exp(-Math.pow(u / wd, 2)) * (1 - ss(1, 7, z)); if (k < 0.01) return;
      const rip = Math.pow(Math.max(0, Math.sin(z * (10 + 3 * z) + fb(u * 3, z * 2, 211, 2) * 6)), 6) * (0.5 + 0.8 * fb(u * 8, z * 6, 213, 2)); setC(q, g, 1); mixTo(q, s, ss(0.5, 5, z) * 0.6); q[3] = clamp(k * rip * 0.9 + k * 0.08, 0, 1); }), W, H }; }); }

  /* ======================= on the screen ======================= */
  /* a land's pictures for the screen's shape and sharpness (all painted at once, on the loading screen's backdrop pass), kept in a
     kit read by index each frame: no keys built, nothing allocated */
  const KIT = {}, ISLE_L = { mare: 'ash', shafts: 'deep', innertide: 'castle' }, PIECE_O = { mare: { L: 'ash' }, shafts: { L: 'deep' }, innertide: { L: 'castle' } };
  function kitOf(land, W, H, k, T, jobs) { const L = LANDS[land], lf = lowFx(), q = KIT[land], Tk = T * k;
    if (!jobs && q && q.W === W && q.H === H && q.k === k && q.lf === lf && Tk / q.Tk < 1.4 && Tk / q.Tk > 0.7) return q;   // (kept while the zoom eases: nothing repaints mid-fight)
    // (with jobs: each picture is handed out as a loading-screen job instead, and the kit itself is made by the last)
    const J = jobs ? f => { jobs.push(() => { try { f(); } catch (e) {} }); return null; } : f => f();
    const t0 = now(), K = { W, H, k, lf, Tk, stars: [], strips: [], falls: null, rocks: [], cols: [], isles: [], isleP: 0 }, mn = Math.min(W, H);
    K.pano = J(() => pano(land, W, H, k)); K.stars.push(J(() => starTile(land, 'a', pP(Tk * 0.5)))); if (!lf) K.stars.push(J(() => starTile(land, 'b', pP(Tk * 0.5))));
    if (land !== 'shafts') K.spark = J(() => sparkPic(land, pP(Tk * 0.5)));
    const B = L.body; if (B.kind === 'gaia' || B.kind === 'sun') { K.Rp = Math.min(260, Math.max(8, Math.round(B.r * mn * k / 8) * 8)); if (B.kind === 'gaia') { K.halo = J(() => gaiaHalo()); K.gaia = J(() => gaiaPic(K.Rp)); K.gwide = J(() => glowPic('gaiawide', '#3A62C0', 0.16, 3.5)); } else { K.corona = J(() => sunCorona(Math.max(24, Math.round(K.Rp * (lf ? 0.32 : 0.45) / 8) * 8))); K.disc = J(() => sunDisc(K.Rp)); if (!lf) K.glitter = J(() => glitterPic(pP(Tk * 0.3))); } }
    if (B.kind === 'heart') { K.g1 = J(() => glowPic('heart', '#5A7AD8', 0.85, 2.6)); K.g2 = J(() => glowPic('heartcore', '#CFE0FF', 0.6, 9)); K.g3 = J(() => glowPic('heartwide', '#3A4CB0', 0.55, 1.2)); }
    if (L.shoot) K.streak = J(() => streakPic());
    if (L.rings && !lf) K.ring = J(() => ringPic(Math.min(200, Math.max(32, Math.round(Tk * 2.2 / 8) * 8))));
    if (L.cols) for (let v = 0; v < 3; v++) K.cols.push(J(() => colPic(v, pP(Tk * 0.36))));
    for (const S0 of L.strips) { K.strips.push(J(() => stripPic(land, S0, pP(Tk * S0.res * (lf ? 0.8 : 1))))); if (S0.falls) K.falls = J(() => stripPic(land, S0.fallsDef || (S0.fallsDef = { id: 'falls', per: S0.per, up: S0.up }), pP(Tk * 0.22))); }
    if (L.rocks) L.rocks.forEach((Rk, di) => { const a = []; if (!(lf && di === 0)) for (let v = 0; v < Rk.n; v++) a.push(J(() => rockPic(land, v, Math.round(Rk.tint * 20) / 20, pP(Tk * Rk.s[1] * 0.9)))); K.rocks.push(a); });
    K.shelves = []; if (L.shelves) L.shelves.forEach((Sh, di) => { const a = []; for (let v = 0; v < Sh.n; v++) a.push(J(() => shelfPic(land, v, Math.round(Sh.tint * 20) / 20, pP(Tk * Sh.res * (lf ? 0.8 : 1))))); K.shelves.push(a); });
    if (!lf) K.mote = J(() => motePic(land));
    if (L.lanterns) { K.lantern = J(() => lanternPic(pP(Tk * 0.5))); K.lglow = J(() => glowPic('lantern', '#FFC070', 0.55, 3.2)); }
    if (L.isles && !lf && HAS_W && window.MOON_SKY && window.MOON_SKY.isle) { K.isleP = pP(Tk * L.isles.s[1]); for (let v = 0; v < 3; v++) K.isles.push(J(() => window.MOON_SKY.isle(land, v, K.isleP))); }
    if (jobs) { jobs.push(() => { try { kitOf(land, W, H, k, T); } catch (e) {} }); return null; }
    if (q && q.pano && q.pano !== K.pano && CACHE.get(q.pano.key) === q.pano) { CACHE.delete(q.pano.key); q.pano.cv.width = q.pano.cv.height = 1; }   // (the screen changed shape: its old deep view given back)
    STATS.kitMs = Math.round((now() - t0) * 10) / 10; STATS.kits = (STATS.kits || 0) + 1; KIT[land] = K; return K; }
  function blit(c, cv, x, y, w, h, W, H) { if (x > W || y > H || x + w < 0 || y + h < 0) return; const a0 = Math.max(0, -x / w), a1 = Math.min(1, (W - x) / w), b0 = Math.max(0, -y / h), b1 = Math.min(1, (H - y) / h); if (a1 <= a0 || b1 <= b0) return;
    c.drawImage(cv, a0 * cv.width, b0 * cv.height, (a1 - a0) * cv.width, (b1 - b0) * cv.height, x + a0 * w, y + b0 * h, (a1 - a0) * w, (b1 - b0) * h); STATS.draws++; }
  /* a depth's grid of cells (C tiles, in that depth's own place) that the screen shows: GR = [i0, i1, j0, j1, bx, by], a cell's
     point (lx, ly) then on the screen at bx + lx * T, by + ly * T (filled in place, no allocation) */
  const GR = [0, 0, 0, 0, 0, 0];
  function grid(V, f, C, m) { const T = V.T, lx = V.cx * f, ly = V.dy * f; GR[0] = Math.floor((lx - V.W / 2 / T - m) / C); GR[1] = Math.floor((lx + V.W / 2 / T + m) / C); GR[2] = Math.floor((ly - V.H / 2 / T - m) / C); GR[3] = Math.floor((ly + V.H / 2 / T + m) / C); GR[4] = V.W / 2 - lx * T; GR[5] = V.H / 2 - ly * T; return GR; }
  const gpuF = () => { try { if (HAS_W && (window.__DUN_GL === 0 || window.__MSKY_GL === 0)) return null; const F = HAS_W && window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };

  // the view: V from MOON_SKY (W, H, T, sx, sy, t, land, top, bot, ax, k); its camera relative to the stage's middle
  function draw(c, V, o) { o = o || NO; const L = LANDS[V.land]; if (!L) return false; STATS.frames++; const T = V.T, W = V.W, H = V.H;
    V.cx = (W / 2 - V.sx(0)) / T - (V.ax || 0); V.dy = (H / 2 - V.sy(0)) / T - (V.top + V.bot) / 2; V.bx = null;
    c.save(); try { if (o.rn > 0) { const R = o.rects; c.beginPath(); for (let i = 0; i < o.rn * 4; i += 4) c.rect(R[i], R[i + 1], R[i + 2] - R[i], R[i + 3] - R[i + 1]); c.clip(); } drawIn(c, V, o, L); } finally { c.restore(); } return true; }
  const NO = {};
  function drawIn(c, V, o, L) { const T = V.T, W = V.W, H = V.H, k = V.k || 1, lf = lowFx(), sm = still(), t = sm ? 0 : V.t, land = V.land, K = kitOf(land, W, H, k, T), mn = Math.min(W, H);
    const Fg = o.gpu === false ? null : gpuF();
    // deep space / the far wall
    { const p = K.pano, f = 0.025, ox = clamp(-V.cx * f * T, -p.m * 0.9, p.m * 0.9), oy = clamp(-V.dy * f * T, -p.m * 0.9, p.m * 0.9); c.drawImage(p.cv, -p.m + ox, -p.m + oy, W + 2 * p.m, H + 2 * p.m); STATS.draws++; }
    // the star fields and the bright stars
    for (let n = 0; n < K.stars.length; n++) { const f = n ? 0.09 : 0.05, s = K.stars[n], S2 = s.N * T, ox = md(W / 2 - V.cx * f * T + (n ? S2 * 0.37 : 0), S2) - S2, oy = md(H / 2 - V.dy * f * T + (n ? S2 * 0.61 : 0), S2) - S2;
      for (let x = ox; x < W; x += S2) for (let y = oy; y < H; y += S2) { c.drawImage(s.cv, x, y, S2 + 0.5, S2 + 0.5); STATS.draws++; } }
    if (K.spark) { const sp = K.spark, s0 = T * 0.9, C = 4.4, G = grid(V, 0.11, C, 1); for (let j = G[2]; j <= G[3]; j++) for (let i = G[0]; i <= G[1]; i++) { const hv = hh(i, j, 221); if (hv > 0.3) continue;
      const x = G[4] + (i + hh(i, j, 222)) * C * T, y = G[5] + (j + hh(i, j, 223)) * C * T, z = 0.45 + 0.9 * hh(i, j, 224), tw = sm ? 0.85 : 0.7 + 0.3 * Math.sin(t * (1.3 + hh(i, j, 225)) + i * 3.1 + j);
      c.globalAlpha = tw; blit(c, sp.cv, x - s0 * z / 2, y - s0 * z / 2, s0 * z, s0 * z, W, H); } c.globalAlpha = 1; }
    // (v621 SKY: the galaxy's band on the GPU laid here, behind Gaia; it was laid last, over her and every rock)
    if (Fg && V.land === 'mare') { try { const Q = Fg.begin(c, null); if (o.gn > 0 && Q.clipTo) Q.clipTo(o.grects, o.gn); gpuLight(Q, V, L, lf, t, sm, 0); if (Q.nl || Q.ns) { STATS.quads += (Q.nl + Q.ns) / 6; Fg.flush(c); } } catch (e) {} }
    // the sky's great body: Gaia with her halo, the black sun in its corona, the heart's glow
    const B = L.body;
    if (K.gaia || K.disc) { const R = B.r * mn, X = W * B.fx - V.cx * B.f * T, Y = H * B.fy - V.dy * B.f * T; V.bx = X; V.by = Y; V.br = R;
      if (K.gaia) { const hl = K.halo, m = K.gaia, hs = R * hl.k, sz = m.S / m.R * R, gw = R * 4.2; c.globalCompositeOperation = 'lighter'; c.drawImage(K.gwide.cv, X - gw, Y - gw, gw * 2, gw * 2); c.globalCompositeOperation = 'source-over'; c.drawImage(hl.cv, X - hs, Y - hs, hs * 2, hs * 2); c.drawImage(m.cv, X - sz / 2, Y - sz / 2, sz, sz); STATS.draws += 2; }
      else { const co = K.corona, di = K.disc, cs = co.S / co.R * R, ds = di.S / di.R * R; c.globalCompositeOperation = 'lighter'; c.drawImage(co.cv, X - cs / 2, Y - cs / 2, cs, cs); c.globalCompositeOperation = 'source-over'; c.drawImage(di.cv, X - ds / 2, Y - ds / 2, ds, ds); STATS.draws += 2; } }
    if (K.g1) { const X = W / 2 - V.cx * 0.04 * T, Y = H / 2 + ((V.bot - V.top) / 2 + 9 - V.dy) * 0.16 * T + H * 0.42, R = Math.max(W, H) * 0.62;
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4; c.drawImage(K.g3.cv, X - R * 1.2, Y - R * 1.1, R * 2.4, R * 2.2); c.globalAlpha = 0.8; c.drawImage(K.g1.cv, X - R, Y - R * 0.8, R * 2, R * 1.6); c.globalAlpha = 1; c.drawImage(K.g2.cv, X - R * 0.4, Y - R * 0.25, R * 0.8, R * 0.5); c.globalCompositeOperation = 'source-over'; STATS.draws += 3; }   // (pol: the wide wash much fainter: the hollow stays dark, its light low and in the middle)
    // a shooting star now and then (every 7 s a chance)
    if (K.streak && !lf && !sm) { const n = Math.floor(V.t / 7), u = (V.t - n * 7) / 0.9; if (u < 1 && hh(n, 1, 231) < 0.55) { const a = 2.55 + hh(n, 2, 231) * 0.5, x0 = W * (0.25 + 0.6 * hh(n, 3, 231)), y0 = H * (0.08 + 0.35 * hh(n, 4, 231)), Ls = mn * 0.38, d = u * Ls * 1.4;
      c.save(); c.globalAlpha = Math.sin(u * Math.PI); c.globalCompositeOperation = 'lighter'; c.translate(x0 + Math.cos(a) * d, y0 + Math.sin(a) * d); c.rotate(a + Math.PI); c.drawImage(K.streak.cv, -Ls * 0.45, -T * 0.06, Ls * 0.45, T * 0.12); c.restore(); STATS.draws++; } }
    // light on the GPU: the galaxy's band, Gaia's air, the corona, the heart. v621 SKY (the user: "the eclipse should be the furtherest
    // outer layer always", and Earth seen through the ridges): laid here, straight after the far body, so every nearer layer (the
    // strips, shelves, boulders, lanterns, terraces) covers it; it was laid last, over all of them
    if (Fg) { try { const Q = Fg.begin(c, null); if (o.gn > 0 && Q.clipTo) Q.clipTo(o.grects, o.gn); gpuLight(Q, V, L, lf, t, sm, 1); if (Q.nl || Q.ns) { STATS.quads += (Q.nl + Q.ns) / 6; Fg.flush(c); } } catch (e) {} }
    // the Shafts' far rings turning, and its pillars
    if (K.ring && !lf) { const rp = K.ring, Rn = L.rings, G = grid(V, Rn.f, Rn.C, 8); for (let j = Math.max(-1, G[2]); j <= Math.min(1, G[3]); j++) for (let i = G[0]; i <= G[1]; i++) { if (hh(i, j, 241) > Rn.p) continue;
      const x = G[4] + (i + 0.3 + 0.4 * hh(i, j, 242)) * Rn.C * T, y = G[5] + ((j + 0.5) * Rn.C * 0.5 + (hh(i, j, 243) - 0.5) * 6) * T, r = T * (3.2 + 2.6 * hh(i, j, 244)), dir = hh(i, j, 247) > 0.5 ? 1 : -1;
      if (x + r * 1.2 < 0 || x - r * 1.2 > W || y + r * 1.2 < 0 || y - r * 1.2 > H) continue;
      for (let q = 0; q < 2; q++) { const ph = hh(i, j, 245 + q) * TAU + t * (0.11 + q * 0.07) * dir, sx = Math.max(0.06, Math.abs(Math.cos(ph))), rq = r * (1 - q * 0.26), w = rp.W / rp.R * rq, h = rp.H / rp.R * rq; c.globalAlpha = 0.9 - q * 0.2;
        c.save(); c.translate(x, y); c.scale(sx, 1); c.drawImage(rp.cv, -w, -h / 2, w, h); c.scale(-1, 1); c.drawImage(rp.cv, -w, -h / 2, w, h); c.restore(); STATS.draws += 2; } } c.globalAlpha = 1; }
    if (K.cols.length) for (const Cn of L.cols2 && !lf ? [L.cols2, L.cols] : [L.cols]) { const G = grid(V, Cn.f, Cn.C, 2), zs = Cn.s || 1; c.globalAlpha = Cn.a || 1; for (let i = G[0]; i <= G[1]; i++) { if (hh(i, Cn.h || 0, 251) > Cn.p) continue; const cp = K.cols[Math.floor(hh(i, Cn.h || 0, 252) * 3)], x = G[4] + (i + 0.2 + 0.6 * hh(i, Cn.h || 0, 253)) * Cn.C * T, cw = cp.Wt * T * zs, ch = cp.Ht * T * zs, y0 = md(G[5] + hh(i, Cn.h || 0, 254) * ch, ch) - ch;
      for (let y = y0; y < H; y += ch) blit(c, cp.cv, x - cw / 2, y, cw, ch + 0.5, W, H); } c.globalAlpha = 1; }   // (pol: a far row of pillars, smaller and dimmer, behind the near ones)
    // the landscapes in depth (back to front); the Shafts' ceiling filled above its band; the sea under the reflections
    let yr0 = 1e9, ceil = -1e9; for (let n = 0; n < L.strips.length; n++) { const S0 = L.strips[n], s = K.strips[n], f = S0.f, wp = S0.per * T, base = S0.anchor === 'top' ? (V.top - (V.top + V.bot) / 2 - V.dy) * f + S0.y : S0.y - V.dy * f, Y = H / 2 + (base - S0.up) * T, x0 = md(W / 2 - V.cx * f * T, wp) - wp;
      if (S0.anchor === 'top') { ceil = Y + (S0.up + 0.2) * T; if (Y > 0) { c.fillStyle = '#0A0922'; c.fillRect(0, 0, W, Math.min(H, Y + 1)); } }
      const hT = s.H / s.P * T; if (Y < H && Y + hT > 0) for (let x = x0; x < W; x += wp) blit(c, s.cv, x, Y, wp + 0.6, hT + 0.6, W, H);
      if (s.rf) { const yr = Y + S0.up * T - 0.5, hr = s.Hd / s.P * T; if (yr < H) { for (let x = x0; x < W; x += wp) blit(c, s.rf, x, yr, wp + 0.6, hr + 0.6, W, H); if (yr + hr < H) { c.fillStyle = s.sea; c.fillRect(0, yr + hr - 0.5, W, H - yr - hr + 1); } }
        if (n === 0) yr0 = yr; }
      // (the corona's glitter on the far sea, under the sun: v621 SKY laid on the far city's water before the nearer palace, not over it)
      if (n === 0 && K.glitter && V.bx != null && !lf && yr0 < H) { const gp = K.glitter, gw = V.br * 1.8, gh = gw / gp.W * gp.H; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.85; blit(c, gp.cv, V.bx - gw / 2, yr0, gw, gh, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      if (S0.falls && K.falls) { const fl = K.falls, fh = fl.H / fl.P * T; if (Y < H && Y + fh > 0) for (let x = x0; x < W; x += wp) blit(c, fl.cv, x, Y, wp + 0.6, fh + 0.6, W, H); } }
    // the shelves of the broken Mare drifting in the chasm (two depths; a 2D grid of cells, each holding one or none)
    if (L.shelves) for (let di = 0; di < L.shelves.length; di++) { const Sh = L.shelves[di], set = K.shelves[di]; if (!set || !set.length) continue; const fx = Sh.f, lx = V.cx * fx, ly = V.dy * fx, bx = W / 2 - lx * T, by = H / 2 - ly * T, i0 = Math.floor((lx - W / 2 / T - 16) / Sh.Cx), i1 = Math.floor((lx + W / 2 / T + 2) / Sh.Cx), j0 = Math.floor((ly - H / 2 / T - 10) / Sh.Cy), j1 = Math.floor((ly + H / 2 / T + 2) / Sh.Cy);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const hv = hh(i, j, 291 + di); if (hv > Sh.p) continue; const sp = set[Math.floor(hh(i, j, 292 + di) * set.length)], f = T / sp.P, x = bx + (i + 0.1 + 0.8 * hh(i, j, 293 + di)) * Sh.Cx * T - sp.ax * f, y = by + (j + Sh.y0 + 0.5 * hh(i, j, 294 + di)) * Sh.Cy * T - sp.ay * f + (sm ? 0 : Math.sin(t * 0.18 + i * 2.3 + j) * T * 0.1);
        blit(c, sp.cv, x, y, sp.cv.width * f, sp.cv.height * f, W, H); } }
    // boulders and fragments adrift (each depth its own grid and hash: nothing lines up, nothing repeats)
    if (L.rocks) for (let di = 0; di < L.rocks.length; di++) { const Rk = L.rocks[di], set = K.rocks[di]; if (!set || !set.length) continue; const C = Rk.C, G = grid(V, Rk.f, C, 3);
      for (let j = G[2]; j <= G[3]; j++) for (let i = G[0]; i <= G[1]; i++) { const hv = hh(i, j, 261 + di); if (hv > Rk.p) continue; const rp = set[Math.floor(hh(i, j, 262 + di) * set.length)], z = lerp(Rk.s[0], Rk.s[1], hh(i, j, 263 + di)), f = T * z / rp.P;
        const x = G[4] + (i + 0.15 + 0.7 * hh(i, j, 264 + di)) * C * T, y = G[5] + (j + 0.15 + 0.7 * hh(i, j, 265 + di)) * C * T + (sm ? 0 : Math.sin(t * (0.25 + 0.2 * hv) + i + j * 2) * T * 0.12 * z); if (y < ceil) continue; blit(c, rp.cv, x - rp.ax * f, y - rp.ay * f, rp.cv.width * f, rp.cv.height * f, W, H); } }
    if (K.lantern) { const lp = K.lantern, gl = K.lglow; for (let di = 0; di < L.lanterns.length; di++) { if (lf && di === 0) continue; const Ln = L.lanterns[di], C = Ln.C, G = grid(V, Ln.f, C, 2);
      for (let j = G[2]; j <= G[3]; j++) for (let i = G[0]; i <= G[1]; i++) { if (hh(i, j, 271 + di) > Ln.p) continue; const ph = hh(i, j, 272 + di), rise = sm ? 0.5 : md(t * 0.035 + ph, 1), z = Ln.s * (0.75 + 0.5 * hh(i, j, 273 + di)), a = sm ? 1 : ss(0, 0.12, rise) * (1 - ss(0.85, 1, rise)); if (a < 0.02) continue;
        const x = G[4] + (i + 0.2 + 0.6 * ph) * C * T + (sm ? 0 : Math.sin(t * 0.5 + ph * 9) * T * 0.15 * z), y = G[5] + (j + 0.9 - rise * 0.8) * C * T, gs = T * z * 2.6, lw = T * z * 0.62, lh = lw / lp.w * lp.h;
        c.globalAlpha = a * (0.6 + 0.4 * z); c.globalCompositeOperation = 'lighter'; blit(c, gl.cv, x - gs / 2, y - gs / 2, gs, gs, W, H); c.globalCompositeOperation = 'source-over'; blit(c, lp.cv, x - lw / 2, y - lh / 2, lw, lh, W, H); } } c.globalAlpha = 1; }
    if (K.isles.length && HAS_W) { const Is = L.isles, MP = window.MOON_PROPS, C = Is.C, G = grid(V, Is.f, C, 4), po = PIECE_O[land];
      for (let j = G[2]; j <= G[3]; j++) for (let i = G[0]; i <= G[1]; i++) { if (hh(i, j, 281) > Is.p) continue; const s = K.isles[Math.floor(hh(i, j, 282) * 3)]; if (!s) continue; const z = lerp(Is.s[0], Is.s[1], Math.floor(hh(i, j, 283) * 3) / 2), f = T * z / s.P;
        const x = G[4] + (i + 0.2 + 0.6 * hh(i, j, 284)) * C * T, y = G[5] + (j + 0.2 + 0.6 * hh(i, j, 285)) * C * T + (sm ? 0 : Math.sin(t * 0.3 + i * 1.7 + j) * T * 0.14 * z); if (x < -T * 6 || x > W + T * 6 || y < -T * 6 || y > H + T * 6 || y < ceil + T) continue;
        blit(c, s.cv, x - s.ax * f, y - s.ay * f, s.cv.width * f, s.cv.height * f, W, H); const pr = Is.props[Math.floor(hh(i, j, 286) * Is.props.length)]; if (pr && MP && MP.piece) try { MP.piece(c, pr, Math.floor(hh(i, j, 287) * 2), x, y - T * 0.05 * z, T * z * 0.62, po); } catch (e) {} } }
    // motes drifting (v621 SKY: drawn here in 2D, nearest of all, now that the GPU's light is laid behind every layer)
    if (!lf && K.mote) moteDraw(c, V, K, t, sm); }
  function gpuLight(Q, V, L, lf, t, sm, ph) {   // (ph 0: the galaxy's band, laid before Gaia; 1: the light of the far body itself, laid after it)
    const T = V.T, W = V.W, H = V.H, mn = Math.min(W, H);
    if (V.land === 'mare' && ph === 0) { const ax = -0.12 * W, ay = 0.96 * H, bx = 1.12 * W, by = 0.06 * H, mx = (ax + bx) / 2 - V.cx * 0.025 * T, my = (ay + by) / 2 - V.dy * 0.025 * T, ln = Math.hypot(bx - ax, by - ay) / 2, dx = (bx - ax) / 2 / ln, dy = (by - ay) / 2 / ln, bw = mn * 0.22;
      Q.quad(701, mx, my, dx * ln, dy * ln, -dy * bw, dx * bw, '#8A94C8', lf ? 0.25 : 0.38, 0.37, 0.6, 0); return; }
    if (ph === 0) return;
    if (V.land === 'mare') { if (V.bx != null) Q.quad(702, V.bx, V.by, V.br * 1.6, 0, 0, V.br * 1.6, '#7FB8FF', 0.7, 1 / 1.6, Math.atan2(-0.42, -0.62), 0.8); }
    if (V.land === 'innertide' && V.bx != null) { const R = V.br; Q.quad(620, V.bx, V.by, R * 3.2, 0, 0, R * 3.2, '#E8C46A', 0.55, 1 / 3.2, 1.0, lf ? 0.4 : 0.9); }
    if (V.land === 'shafts') { const X = W / 2 - V.cx * 0.04 * T, Y = H * 1.05 - V.dy * 0.12 * T; Q.glow(X, Y, Math.max(W, H) * 0.7, '#5A7AD8', 0.16 + (sm ? 0 : 0.03 * Math.sin(t * 0.4)), 0.6); }
  }
  // the motes (2D: a soft dot and a bright core, one picture, laid 'lighter'; as the GPU's were: world-fixed cells of 5 tiles, half of them
  // holding one rising and fading)
  function moteDraw(c, V, K, t, sm) { const T = V.T, W = V.W, H = V.H, mp = K.mote, C = 5, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T, gx0 = Math.floor((camX - W / 2 / T) / C) - 1, gx1 = Math.ceil((camX + W / 2 / T) / C) + 1, gy0 = Math.floor((camY - H / 2 / T) / C) - 1, gy1 = Math.ceil((camY + H / 2 / T) / C) + 1, sz = T * 0.24;
    c.globalCompositeOperation = 'lighter'; for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { if (hh(gx, gy, 91) > 0.5) continue; const ph = hh(gx, gy, 92), u = sm ? 0.5 : md(t * 0.04 * (0.6 + ph) + ph, 1), xw = (gx + hh(gx, gy, 93)) * C + (u - 0.5) * C * 0.5, yw = (gy + hh(gx, gy, 94)) * C - u * C * 1.2;
      const X = V.sx(xw), Y = V.sy(yw); if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue; c.globalAlpha = Math.sin(u * Math.PI) * 0.5; c.drawImage(mp.cv, X - sz / 2, Y - sz / 2, sz, sz); STATS.draws++; }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }

  function release() { const n = CACHE.size; CACHE.forEach(s => { for (const k of ['cv', 'rf']) if (s && s[k]) s[k].width = s[k].height = 1; }); CACHE.clear(); STATS.released += n; for (const k in KIT) delete KIT[k]; }
  // the loading screen's jobs for a land (one picture each; the last makes the kit): W, H the screen (css px), k its sharpness, T the tile
  function warm(land, W, H, k, T) { if (off() || !LANDS[land] || !(W > 0 && H > 0 && T > 0)) return []; const jobs = []; try { kitOf(land, W, H, k || 1, T, jobs); } catch (e) {} return jobs; }
  const API = { draw, release, warm, LANDS, off, kit: kitOf, pics: { pano, shelfPic, starTile, gaiaPic, sunDisc, sunCorona, stripPic, rockPic, ringPic, colPic, lanternPic },
    get stats() { return Object.assign({ cached: CACHE.size, px: [...CACHE.values()].reduce((a, q) => a + (q.cv ? q.cv.width * q.cv.height : 0) + (q.rf ? q.rf.width * q.rf.height : 0), 0) }, STATS); } };
  if (HAS_W) window.MOON_SKY2 = API;
  return API;
})();
