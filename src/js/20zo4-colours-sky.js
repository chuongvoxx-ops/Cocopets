/* ---------- v481 CE: the Sea of Fallen Colours' far views and its sea (Rift 10: its three lands and its three boss arenas) ----------
   What is seen past the edge of the playable land, at Rifts 06-09's standard (20u6e, 20zb4, 20zi4, 20zt4). The lands are islands in a sea,
   so the gap is the sea itself: one surface fixed in the world (a thing's place on the screen is its place in the world minus the camera:
   nothing slides with the camera, nothing pops when the stage changes; the far layout repeats along x every `per` tiles), running out past
   the land's top edge to a horizon with its own skyline over it:
     greyshore (the Grey Shore): a still pale grey sea under a colourless overcast, long low swells; a ghost of a sun in the haze; on the
       horizon far grey sea stacks and a headland, a grey lighthouse on one; rocks standing in the sea with bleached coral and driftwood;
       now and then a last colour sinking under the water.
     prismreef (the Prism Reefs): shallows of liquid light, pale cyan, pools of colour thrown by the prisms, a web of caustics; on the
       horizon far glass reefs and crystal arches, rainbows standing in the bright haze; glass islets with coral, spires and arches.
     huedeep (the Deep of the Fallen Colour): the stellar sea's floor falling away into indigo dark, stars below as above; the fallen
       colour welling up on the far edge, its two hues; far meteor shards standing; dark islets with blooms and shards.
   Pictures (the sea's tile, the skylines, the stars, the ghost sun: 2D painted once per sharpness; the islets: BELPROPS.kit with
   COL_PROPS's materials in each land's light, a prop of the land standing on each) are kept until the stage closes (DunWorld.dropProps,
   chained). The sea's light is the GPU painter's (CE-FX 850: the grey sea's swells and sheen, the reefs' caustics in every hue, the
   deep's welling colour and twinkling stars), laid in the rift's one ground pass (COL_PROPS.onGround) and only over the open sea (the
   gaps' rectangles, never over a cliff face), lowFx respected; without the GPU the pictures stay and the light is left out.
   The arenas (the Bleached Cove, the Refracting Lagoon, the Drained Lake): the fight's cached sky is its land's view, still
   (FIEND_DEFS[id].sky wrapped at run time; the Drained Lake's blue dusk after the sealing is the fight's own), and their floors carry the
   land's sand grain laid into them (FIEND_DEFS[id].paintGround wrapped: the fight's own ground painted first as before).
   Hooks: BIOMES.greyshore / prismreef / huedeep .gap -> 'colgry' / 'colref' / 'coldep' (getters: the old 'greysea' / 'lightshallow' /
   'huedeep' while window.__CSKY is 0 or the painter is off); RIFT_BY_ID.colours.everyStage (chained) and .preload (chained).
   window.__CSKY = 0 turns all of it off; __CSKY_GL = 0 the GPU's part only. API (global COL_SKY).
   v620 CS: a stage laid in the open void (the island fight stages) gets the layered open view instead (20zo4b COL_SKY2; stageOf marks
   it open, back() hands it over, warm() warms its pictures, release() frees them; the sea's GPU light is left out there, its surface
   being one of COL_SKY2's own layers); the trials, puzzle rooms and arenas keep this one. window.__CSKY2 = 0: this view everywhere. */
var COL_SKY = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__CSKY === 0 || window.__COLP === 0);
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const md = (a, n) => ((a % n) + n) % n;
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const hex = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? Math.max(0.5, Math.min(3, Math.hypot(m.a, m.b))) : 1) * DRAWK.world /* v680 */; };
  const STATS = { painted: 0, paintMs: 0, frames: 0, seaQuads: 0, released: 0, arena: 0, arenaFloor: 0, hidden: 0 };
  function pvn(x, y, p, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = p | 0 || 1;
    const X0 = ((xi % q) + q) % q, X1 = (X0 + 1) % q, Y0 = ((yi % q) + q) % q, Y1 = (Y0 + 1) % q, a = hh(X0, Y0, s), b = hh(X1, Y0, s), c = hh(X0, Y1, s), d = hh(X1, Y1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const pn1 = (x, p, s) => pvn(x, 0.5, p, s), pf1 = (x, p, s) => pn1(x, p, s) * 0.55 + pn1(x * 2, p * 2, s + 3) * 0.28 + pn1(x * 4, p * 4, s + 5) * 0.12 + pn1(x * 8, p * 8, s + 7) * 0.05;
  const HUE = ['#FF5C7A', '#FF9F43', '#FFE37A', '#5FE0A0', '#4FB8FF', '#B07CFF'], UNSEEN = '#E04CFF', UNSEEN2 = '#4CFFD8';
  const rgbaS = (h, a) => { const q = hex(h); return `rgba(${q[0]},${q[1]},${q[2]},${clamp(a, 0, 1).toFixed(3)})`; };

  /* ======================= the lands ======================= (ys: tiles relative to the land's top edge (t)) */
  const LANDS = {
    greyshore: { gap: 'colgry', old: 'greysea', base: '#8E8E98', per: 40, L: 'gry', mode: 0, hz: -4.5, zen: '#6A6A78', sky: '#A6A6B2', hor: '#DCDCE4', seaFar: '#B4B4BE', sea: '#8E8E98', seaDeep: '#7A7A86', stars: 0, drift: 3,
      range: { h: 2.4, sh: '#7C7C88', lit: '#A8A8B4', rim: '#E6E6EE', haze: '#C4C4CE', seed: 11, style: 'stacks' }, range2: { h: 3.4, sh: '#A4A4B0', lit: '#BCBCC6', rim: '#E8E8F0', haze: '#D0D0D8', seed: 17, style: 'headland' }, range3: { h: 4.4, sh: '#BABAC4', lit: '#C8C8D0', rim: '#E4E4EC', haze: '#D6D6DE', seed: 41, style: 'stacks' },
      sun: { fx: 0.68, t: -10.5, r: 1.6, col: '#F2F2F6' }, glowCol: '#EEEEF4',
      isles: [{ fx: 0.12, b: 3.0, s: 1.0, v: 0, prop: 'greylighthouse', pv: 0 }, { fx: 0.46, b: 6.5, s: 0.85, v: 1, prop: 'bleachcoral', pv: 2 }, { fx: 0.8, b: 2.5, s: 0.75, v: 2, prop: 'driftwood', pv: 0 }, { fx: 0.32, t: -2.2, s: 0.5, v: 1, prop: 'greyrock', pv: 1 }] },
    prismreef: { gap: 'colref', old: 'lightshallow', base: '#3CC6DC', per: 36, L: 'ref', mode: 1, hz: -4.5, zen: '#6CCAE4', sky: '#B4E8F4', hor: '#EEFCFF', seaFar: '#7ADAEA', sea: '#22BED6', seaDeep: '#129CC0', stars: 0, drift: 6,
      range: { h: 2.6, sh: '#7CC4D8', lit: '#D8F6FC', rim: '#FFFFFF', haze: '#CDEFF6', seed: 23, style: 'arches' }, range2: { h: 3.6, sh: '#A6DCEA', lit: '#E4F8FC', rim: '#FFFFFF', haze: '#DDF5FA', seed: 29, style: 'reefs' }, range3: { h: 4.6, sh: '#BCE6F0', lit: '#E8FAFD', rim: '#FFFFFF', haze: '#E2F7FB', seed: 43, style: 'arches' },
      bows: 2, glowCol: '#FFFFFF',
      isles: [{ fx: 0.16, b: 3.0, s: 1.0, v: 0, prop: 'crystalarch', pv: 0 }, { fx: 0.55, b: 6.5, s: 0.85, v: 1, prop: 'glasscoral', pv: 1 }, { fx: 0.86, b: 2.6, s: 0.75, v: 2, prop: 'prismspire', pv: 1 }, { fx: 0.38, t: -2.3, s: 0.5, v: 1, prop: 'lightkelp', pv: 2 }] },
    huedeep: { gap: 'coldep', old: 'huedeep', base: '#0A0C24', per: 40, L: 'dep', mode: 2, hz: -5.0, zen: '#03030C', sky: '#0A0A22', hor: '#2A1840', seaFar: '#141434', sea: '#0C0E2A', seaDeep: '#06071A', stars: 1, drift: 2,
      range: { h: 3.0, sh: '#0C0C22', lit: '#2A2A54', rim: '#B07CFF', haze: '#1C1236', seed: 31, style: 'shards' }, range2: { h: 4.2, sh: '#100C26', lit: '#1A1638', rim: '#3C2A62', haze: '#1A1030', seed: 37, style: 'swell' }, range3: { h: 5.2, sh: '#140E2C', lit: '#1C163A', rim: '#4A3474', haze: '#1C1232', seed: 47, style: 'shards' },
      well: { fx: 0.55, t: -6.5, w: 14 }, glowCol: UNSEEN,
      isles: [{ fx: 0.14, b: 3.0, s: 1.0, v: 0, prop: 'meteorshard', pv: 0 }, { fx: 0.52, b: 6.5, s: 0.85, v: 1, prop: 'huebloom', pv: 1 }, { fx: 0.84, b: 2.6, s: 0.75, v: 2, prop: 'starcoral', pv: 0 }, { fx: 0.34, t: -2.4, s: 0.5, v: 1, prop: 'voidpearl', pv: 1 }] } };
  const LAND_OF = {}; for (const k in LANDS) LAND_OF[LANDS[k].gap] = k;

  /* ======================= the pictures ======================= */
  const CACHE = new Map();
  const keep = (key, f) => { let s = CACHE.get(key); if (s) return s; const t0 = now(); s = f(); if (s) { CACHE.set(key, s); STATS.painted++; STATS.paintMs += now() - t0; } return s; };
  // the sea's own tile (N tiles square, wrapping): the still grey sea's long swells, flecks of colour sinking; the reefs' liquid light with its
  // pools of colour and a caustic net; the deep's indigo with stars and soft blooms of the fallen colour
  function seaTile(land, P) { const L = LANDS[land]; return keep(`sea|${land}|${P}`, () => { const N = 12, S = Math.round(N * P), cv = mkc(S, S), c = cv.getContext('2d'), R = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)(land.length * 977 + 11);
    const wrap = f => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) f(ox, oy); };
    c.fillStyle = L.sea; c.fillRect(0, 0, S, S);
    if (L.mode === 0) {
      for (let i = 0; i < 10; i++) { const x = R() * S, y = R() * S, r = P * (2 + R() * 3.5), dk = R() < 0.5; wrap((ox, oy) => { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, dk ? 'rgba(110,110,124,.13)' : 'rgba(176,176,188,.13)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); }); }
      c.lineCap = 'round'; for (let i = 0; i < 70; i++) { const x = R() * S, y = R() * S, w = P * (0.4 + R() * 1.3), a = 0.06 + R() * 0.14; wrap((ox, oy) => { c.strokeStyle = `rgba(232,232,240,${a})`; c.lineWidth = Math.max(1, P * 0.05); c.beginPath(); c.moveTo(x + ox - w, y + oy); c.quadraticCurveTo(x + ox, y + oy - P * 0.08, x + ox + w, y + oy); c.stroke(); c.strokeStyle = `rgba(70,70,84,${a * 0.6})`; c.lineWidth = Math.max(1, P * 0.04); c.beginPath(); c.moveTo(x + ox - w * 0.8, y + oy + P * 0.07); c.quadraticCurveTo(x + ox, y + oy, x + ox + w * 0.8, y + oy + P * 0.07); c.stroke(); }); }
      for (let i = 0; i < 3; i++) { const x = R() * S, y = R() * S, col = HUE[Math.floor(R() * 6)], r = P * 0.5; wrap((ox, oy) => { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, rgbaS(col, 0.18)); g.addColorStop(1, rgbaS(col, 0)); c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); }); } }
    else if (L.mode === 1) {
      for (let i = 0; i < 14; i++) { const x = R() * S, y = R() * S, r = P * (1.2 + R() * 2.2), col = ['rgba(150,110,255,.16)', 'rgba(255,120,190,.12)', 'rgba(80,255,190,.14)', 'rgba(255,220,120,.11)'][i % 4]; wrap((ox, oy) => { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); }); }
      c.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = R() * S, y = R() * S, L2 = P * (0.3 + R() * 0.6), b = R() * TAU, w = (R() - 0.5) * P * 0.5, col = i % 4 ? 'rgba(235,255,255,.16)' : rgbaS(HUE[i % 6], 0.24); wrap((ox, oy) => { c.strokeStyle = col; c.lineWidth = Math.max(1, P * 0.05); c.beginPath(); c.moveTo(x + ox - Math.cos(b) * L2, y + oy - Math.sin(b) * L2); c.bezierCurveTo(x + ox - Math.sin(b) * w, y + oy + Math.cos(b) * w, x + ox + Math.sin(b) * w, y + oy - Math.cos(b) * w, x + ox + Math.cos(b) * L2, y + oy + Math.sin(b) * L2); c.stroke(); }); }
      for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${0.4 + R() * 0.5})`; c.beginPath(); c.arc(R() * S, R() * S, Math.max(0.6, P * 0.025), 0, TAU); c.fill(); } }
    else {
      for (let i = 0; i < 12; i++) { const x = R() * S, y = R() * S, r = P * (1.2 + R() * 2.6), col = i % 2 ? 'rgba(224,76,255,.13)' : 'rgba(76,255,216,.1)'; wrap((ox, oy) => { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); }); }
      for (let i = 0; i < 200; i++) { const b = R(); c.fillStyle = `rgba(244,240,255,${0.2 + R() * 0.6})`; c.beginPath(); c.arc(R() * S, R() * S, Math.max(0.5, P * (b > 0.92 ? 0.05 : 0.022)), 0, TAU); c.fill(); } }
    return { cv, S, N }; }); }
  // the skyline standing on the horizon, per tiles wide (it repeats), h tall, in its style:
  //   stacks: grey sea stacks, flat-topped, a lighthouse on one now and then      headland: a long low grey headland, soft
  //   arches: crystal arches and spires of glass, lit on one face                  reefs: low glass reefs, pale
  //   shards: black meteor shards standing, their edges lit in the fallen colour    swell: the deep's far floor rising, a faint rim
  function rangeStrip(land, which, P) { const L = LANDS[land], R0 = L[which], per = L.per; return keep(`range|${land}|${which}|${P}`, () => {
    const W = Math.round(per * P), H = Math.round(R0.h * P), cv = mkc(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, lit = hex(R0.lit), sh = hex(R0.sh), rim = hex(R0.rim), hz = hex(R0.haze), sty = R0.style;
    const ridge = new Float32Array(W + 1), kindA = new Uint8Array(W + 1), faceA = new Float32Array(W + 1), seg = (u, w) => { const i = Math.floor(u / w); return { i, f: md(u, w) / w, h: hh(md(i, Math.round(per / w)), 1, R0.seed) }; };
    for (let x = 0; x <= W; x++) { const u = x / P; let r = 0.04, kd = 0, fc = 0.5;
      if (sty === 'stacks') { const s = seg(u, 4), cx = Math.abs(s.f - 0.5) * 2; if (s.h > 0.45 && cx < 0.42) { const top = 0.45 + 0.4 * (s.h - 0.45); r = top * (cx < 0.32 ? 1 : 1 - (cx - 0.32) / 0.1 * 0.6) + 0.04 * pn1(u * 3, Math.round(per * 3), R0.seed); kd = 1; fc = s.f < 0.5 ? 1 : 0.25;
          const lh = hh(s.i, 5, R0.seed) < 0.3 && Math.abs(s.f - 0.5) < 0.05; if (lh) { r = Math.max(r, top + 0.45); kd = 2; } } else r = 0.05 + 0.05 * pf1(u / per * 12, 12, R0.seed); }
      else if (sty === 'headland') { r = 0.12 + 0.35 * Math.pow(pf1(u / per * 3, 3, R0.seed), 1.6); fc = 0.6; }
      else if (sty === 'arches') { const s = seg(u, 5), fx = s.f * 2 - 1; if (s.h > 0.4) { const ax = Math.abs(fx); r = ax > 0.92 ? 0.04 : 0.62 + 0.16 * Math.sqrt(Math.max(0, 1 - ax * ax)); kd = ax > 0.66 ? 1 : 2; fc = fx < 0 ? 1 : 0.3; } else if (s.h < 0.2 && Math.abs(fx) < 0.12) { r = 0.9 * (1 - Math.abs(fx) / 0.12 * 0.5); kd = 3; fc = fx < 0 ? 1 : 0.2; } else r = 0.08 + 0.06 * pf1(u / per * 10, 10, R0.seed); }
      else if (sty === 'reefs') { r = 0.14 + 0.3 * pf1(u / per * 8, 8, R0.seed) + 0.1 * Math.pow(Math.abs(Math.sin(u * 2.1)), 6); fc = 0.7; }
      else if (sty === 'shards') { const s = seg(u, 4.2), lean = (hh(s.i, 9, R0.seed) - 0.5) * 0.6, cx = (s.f - 0.5 - lean * 0.3) * 2, w = 0.36 - 0.12 * s.h; r = 0.1 + 0.06 * pf1(u / per * 16, 16, R0.seed); if (s.h > 0.45 && Math.abs(cx) < w) { r = Math.max(r, (0.45 + 0.55 * s.h) * (1 - Math.abs(cx) / w * 0.85)); kd = 1; fc = cx < 0 ? 1 : 0.15; } }
      else { r = 0.2 + 0.3 * pf1(u / per * 4, 4, R0.seed); fc = 0.5; }
      ridge[x] = H * clamp(r, 0.03, 0.98); kindA[x] = kd; faceA[x] = fc; }
    for (let x = 0; x < W; x++) { const top = H - ridge[x], u = x / P, kd = kindA[x];
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const dz = (y - top) / P, k = (y - top) / Math.max(1, H - top), zz = (H - y) / P; let s0 = clamp(faceA[x] * 0.75 - dz * 0.1, 0, 1), r, g, b;
        if (sty === 'stacks' && kd === 2 && zz > ridge[x] / P - 0.45) { const band = md(zz * 3, 1) < 0.35; s0 = band ? 0.2 : 0.9; }
        if (sty === 'stacks' && md(zz * 2.2 + pn1(u * 2, Math.round(per * 2), R0.seed) * 0.6, 1) < 0.08) s0 *= 0.7;
        r = lerp(sh[0], lit[0], s0); g = lerp(sh[1], lit[1], s0); b = lerp(sh[2], lit[2], s0);
        const cr = Math.exp(-dz * dz / 0.004) * (kd ? 0.8 : 0.45); r = lerp(r, rim[0], cr * 0.8); g = lerp(g, rim[1], cr * 0.8); b = lerp(b, rim[2], cr * 0.8);
        if ((sty === 'arches' || sty === 'reefs') && (kd || sty === 'reefs')) { const hc = hex(HUE[md(Math.floor(u * 1.3 + zz * 2), 6)]), e = Math.exp(-dz * dz / 0.01) * 0.25; r = lerp(r, hc[0], e); g = lerp(g, hc[1], e); b = lerp(b, hc[2], e); }
        if (sty === 'shards' && kd === 1) { const ve = Math.abs(pvn(u * 3, zz * 2, 1 << 20, R0.seed + 5) - 0.5) < 0.03; if (ve) { const q = hex(zz > 1 ? UNSEEN : UNSEEN2); r = lerp(r, q[0], 0.6); g = lerp(g, q[1], 0.6); b = lerp(b, q[2], 0.6); } }
        const hzk = ss(0.3, 1, k) * 0.65; r = lerp(r, hz[0], hzk); g = lerp(g, hz[1], hzk); b = lerp(b, hz[2], hzk);
        let aa = y < top + 1 ? clamp(y + 1 - top, 0, 1) : 1;
        if (sty === 'arches' && kd === 2) { const s = seg(u, 5), fx = (s.f * 2 - 1) / 0.66, open = R0.h * 0.6 * Math.sqrt(Math.max(0, 1 - fx * fx)); if (zz < open) aa *= clamp((open - zz) * P * -0.5 + 1, 0, 1); }   // (the arch's opening: the sky through it)
        const i = (y * W + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255 * aa; } }
    c.putImageData(im, 0, 0);
    // (round 2: a few lit details on the near skyline, baked in: the stacks' lighthouse lamps, a glint on the glass spires' tips, the fallen colour kindled on some shards' points)
    if (which === 'range') { const want = sty === 'stacks' ? 2 : sty === 'arches' ? 3 : sty === 'shards' ? 1 : 0; if (want) { c.save(); try { c.globalCompositeOperation = 'lighter'; let x = 0, n = 0;
      while (x <= W) { if (kindA[x] !== want) { x++; continue; } let bx = x; while (x <= W && kindA[x] === want) { if (ridge[x] > ridge[bx]) bx = x; x++; } n++;
        if (sty === 'shards' && hh(n, 7, R0.seed) > 0.55) continue; const px = bx + 0.5, py = H - ridge[bx] + (sty === 'stacks' ? P * 0.12 : P * 0.03), col = sty === 'stacks' ? '255,244,214' : sty === 'arches' ? '255,255,255' : '214,120,255', r = P * (sty === 'stacks' ? 0.3 : 0.22);
        const g = c.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${col},.85)`); g.addColorStop(0.25, `rgba(${col},.32)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(px - r, py - r, r * 2, r * 2);
        if (sty !== 'stacks') { c.strokeStyle = `rgba(${col},.55)`; c.lineWidth = Math.max(0.6, P * 0.02); c.beginPath(); c.moveTo(px - r * 0.8, py); c.lineTo(px + r * 0.8, py); c.moveTo(px, py - r * 0.8); c.lineTo(px, py + r * 0.8); c.stroke(); } } } finally { c.restore(); } } }
    return { cv, P, W, H }; }); }
  // a ghost of a sun in the shore's overcast: a pale disc, no colour, soft
  function sunPic(land, P) { const M = LANDS[land].sun; return keep(`sun|${land}|${P}`, () => { const R = M.r * P, S = Math.ceil(R * 2 + 8), cv = mkc(S, S), c = cv.getContext('2d'), o = S / 2;
    const g = c.createRadialGradient(o, o, R * 0.2, o, o, R); g.addColorStop(0, 'rgba(250,250,252,.9)'); g.addColorStop(0.75, 'rgba(236,236,242,.7)'); g.addColorStop(1, 'rgba(226,226,234,0)'); c.fillStyle = g; c.beginPath(); c.arc(o, o, R, 0, TAU); c.fill(); return { cv, R, S }; }); }
  // the stars (the deep: over its far edge as in its sea)
  function starTile(land, P) { return keep(`stars|${land}|${P}`, () => { const N = 8, S = Math.round(N * P), cv = mkc(S, S), c = cv.getContext('2d'), R = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)(land.length * 977 + 5);
    for (let i = 0; i < 120; i++) { const x = R() * S, y = R() * S, b = R(), sz = b > 0.96 ? P * 0.05 : b > 0.8 ? P * 0.032 : P * 0.018, col = R() < 0.2 ? '224,170,255' : R() < 0.1 ? '170,255,236' : '255,255,255'; c.fillStyle = `rgba(${col},${0.25 + R() * 0.6})`; c.beginPath(); c.arc(x, y, Math.max(0.5, sz), 0, TAU); c.fill(); }
    return { cv, S, N }; }); }
  // an islet standing in the sea (the kit): a rock of the land (grey stone, glass, indigo stone) breaking the water, its waterline
  function isle(land, v, P) { const A = HAS_W && window.COL_PROPS, B = HAS_W && window.BELPROPS, Y = HAS_W && window.YUG_PROPS; if (!A || !B || !B.kit || !Y || !Y.kitx) return null; const L = LANDS[land].L;
    return keep(`isle|${land}|${v}|${P}`, () => { const K = B.kit, X = Y.kitx, X2 = A.kitx, w = [1.5, 1.15, 0.95][v % 3], S = K.surface(-w - 0.5, -0.9, w + 0.5, 1.6, P), sd = 300 + v * 17; X2.setKit(K);
      try { X2.lit(K, L, () => { const mat = (u, vv, s2, t) => L === 'ref' ? X2.glassM(X2.E_GLASS, 0.5, u, vv, s2, 0.08) : L === 'dep' ? X2.deepM(u, vv, s2, t, true) : X2.rockM(u, vv, s2, t);
          X.lump(K, S, 0, 0.15, w * 0.95, 0.75, { amp: 0.18, fr: 2.6, sd, bump: 0.6, leaf: 6, flat: 0.2, mat: (dx, dy, ao, e, nz, wx, wy) => { mat(wx * 1.3, wy * 2.2, sd, 0.95); const M = K.M; if (L === 'ref') { M.r += 0.24; M.g += 0.28; M.b += 0.3; } if (nz > 0.5) { M.r *= 1.1; M.g *= 1.1; M.b *= 1.1; } M.ao *= 1 - 0.4 * ss(0.3, 0.9, wy); } }); S.unlock();
          K.rbox(S, 0, 0.06, w + 0.02, 0.36, -0.02, 0.12, 0.05, (f, u, vv) => { if (L === 'ref') { X2.sandM(u * 2, vv * 2, sd, 'ref', 1.0); } else if (L === 'dep') X2.sandM(u * 2, vv * 2, sd, 'dep', 1.1); else X2.sandM(u * 2, vv * 2, sd, 'gry', 1.0); }); S.unlock();
          const c = S.c; c.save(); try { c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, 0.55, 0, 1.4); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(-w - 0.5, 0.55, w * 2 + 1, 1.1);
            c.globalCompositeOperation = 'source-atop'; c.fillStyle = L === 'dep' ? 'rgba(224,76,255,.18)' : L === 'ref' ? 'rgba(255,255,255,.4)' : 'rgba(240,240,246,.45)'; c.fillRect(-w - 0.5, 0.5, w * 2 + 1, 0.05); } finally { c.restore(); }
          K.ink(S, X2.INK[L], 0.32); }); }
      catch (e) { if (typeof console !== 'undefined') console.warn('COL_SKY isle', e); S.cv.width = S.cv.height = 1; return null; }
      const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1; return { cv, ax: S.ax, ay: S.ay, P }; }); }
  const LADDER = [12, 18, 24, 32, 44, 60];
  const pP = want => LADDER.find(q => q >= want) || LADDER[LADDER.length - 1];
  const sP = Tk => Math.min(60, pP(Tk * 0.55));

  /* ======================= the view ======================= */
  let LIVE = null;
  function view(X, land) { const T = X.Tz(), L = LIVE; return { W: X.W(), H: X.H(), T, sx: X.sx, sy: X.sy, t: X.g ? X.g.t : now() / 1000, land, top: L ? L.top : X.me.y - 8, bot: L ? L.bot : X.me.y + 8, xa: L && L.xa != null ? L.xa : X.me.x, k: 1 }; }
  const S2 = () => HAS_W && window.COL_SKY2 && !window.COL_SKY2.off() ? window.COL_SKY2 : null;   // (v620 CS: the open view, 20zo4b)
  function each(V, per, fx, r, f) { const camX = (V.W / 2 - V.sx(0)) / V.T, lo = camX - V.W / 2 / V.T - r, hi = camX + V.W / 2 / V.T + r;
    for (let n = Math.floor((lo - fx * per) / per); n <= Math.ceil((hi - fx * per) / per); n++) { const xw = fx * per + n * per; if (xw < lo || xw > hi) continue; f(xw, n); } }
  function blitPart(c, cv, x, y, w, h, W, H, X0, Y0) { X0 = X0 || 0; Y0 = Y0 || 0; const a0 = Math.max(0, (X0 - x) / w), a1 = Math.min(1, (W - x) / w), b0 = Math.max(0, (Y0 - y) / h), b1 = Math.min(1, (H - y) / h); if (a1 <= a0 || b1 <= b0) return;   /* (v621 FP: X0, Y0, W, H the box it is cut to) */
    c.drawImage(cv, a0 * cv.width, b0 * cv.height, (a1 - a0) * cv.width, (b1 - b0) * cv.height, x + a0 * w, y + b0 * h, (a1 - a0) * w, (b1 - b0) * h); }
  const soft = (c, x, y, r, col, a, sy) => { if (!(r > 0.5) || !(a > 0.004)) return; c.save(); c.translate(x, y); if (sy) c.scale(1, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgbaS(col, a)); g.addColorStop(0.4, rgbaS(col, a * 0.45)); g.addColorStop(1, rgbaS(col, 0)); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); };
  /* v621 FP (as 20zi4's: the user's iPhone ran a trial slow): the finder's rectangles were laid as one clip, whose box covers the
     screen as soon as two of them sit apart (the sea seen past two corners of a pool), and the whole view was drawn through it.
     Now they are merged into at most four that never overlap, edges on whole device pixels, and the view is drawn into each alone */
  const MRB = [], MRT = [];
  function mergeRects(c, R, n, K) { const M = c.getTransform(), k = !M.b && !M.c && M.a > 0 ? M.a : 1, rd = v => Math.round(v * k) / k; MRT.length = 0;
    for (let i = 0; i < n * 4; i += 4) { const b = [rd(R[i]), rd(R[i + 1]), rd(R[i + 2]), rd(R[i + 3])]; if (b[2] > b[0] && b[3] > b[1]) MRT.push(b); }
    const ar = b => (b[2] - b[0]) * (b[3] - b[1]), un = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], ov = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    for (let guard = 0; guard < 200; guard++) { let bi = -1, bj = -1, best = Infinity;
      for (let i = 0; i < MRT.length && bi < 0; i++) for (let j = i + 1; j < MRT.length; j++) if (ov(MRT[i], MRT[j])) { bi = i; bj = j; break; }
      if (bi < 0) { if (MRT.length <= K) break; for (let i = 0; i < MRT.length; i++) for (let j = i + 1; j < MRT.length; j++) { const d = ar(un(MRT[i], MRT[j])) - ar(MRT[i]) - ar(MRT[j]); if (d < best) { best = d; bi = i; bj = j; } } }
      if (bi < 0) break; MRT[bi] = un(MRT[bi], MRT[bj]); MRT.splice(bj, 1); }
    MRB.length = 0; for (const b of MRT) MRB.push(b[0], b[1], b[2], b[3]); return MRT.length; }
  function vista(c, V, o) { o = o || {}; const L = LANDS[V.land]; if (!L) return; STATS.frames++;
    if (o.rn > 0 && !(HAS_W && window.__FP_OFF === 1)) { const n = mergeRects(c, o.rects, o.rn, 4); STATS.mrN = n;
      for (let i = 0; i < n * 4; i += 4) { c.save(); try { c.beginPath(); c.rect(MRB[i], MRB[i + 1], MRB[i + 2] - MRB[i], MRB[i + 3] - MRB[i + 1]); c.clip(); o.cr = [MRB[i], MRB[i + 1], MRB[i + 2], MRB[i + 3]]; vistaIn(c, V, o, L); } finally { c.restore(); o.cr = null; } } return; }
    if (o.rn > 0) { const R = o.rects; c.save(); try { c.beginPath(); for (let i = 0; i < o.rn * 4; i += 4) c.rect(R[i], R[i + 1], R[i + 2] - R[i], R[i + 3] - R[i + 1]); c.clip(); vistaIn(c, V, o, L); } finally { c.restore(); } return; }
    vistaIn(c, V, o, L); }
  function vistaIn(c, V, o, L) { const W = V.W, H = V.H, T = V.T, k = V.k || 1, t = o.still ? 0 : V.t, yt = dy => V.sy(V.top + dy), lf = lowFx(), yh = yt(L.hz), cr = o.cr, bx0 = cr ? cr[0] : 0, by0 = cr ? cr[1] : 0, bx1 = cr ? cr[2] : W, by1 = cr ? cr[3] : H;   /* (v621 FP: bx0..by1 the rectangle drawn into) */
    // the sky over the horizon and the sea under it (a soft brightening at the horizon, the far sea paler)
    { const y0 = yh - T * 14, g = c.createLinearGradient(0, y0, 0, yh + T * 6), span = Math.max(1, T * 20), at = y => clamp((y - y0) / span, 0, 1);
      g.addColorStop(0, L.zen); g.addColorStop(at(yh - T * 3), L.sky); g.addColorStop(at(yh - T * 0.15), L.hor); g.addColorStop(at(yh + T * 0.1), L.seaFar); g.addColorStop(1, L.sea); c.fillStyle = g; c.fillRect(bx0, by0, bx1 - bx0, by1 - by0); }
    if (L.stars) { const st2 = starTile(V.land, sP(T * k)), S2 = st2.N * T, ox = md(V.sx(0) * 0.92, S2) - S2, oy = md(V.sy(0) * 0.92, S2) - S2, ylim = yh; for (let x = ox; x < bx1; x += S2) if (x + S2 + 0.5 > bx0) for (let y = oy; y < Math.min(by1, ylim); y += S2) if (y + S2 + 0.5 > by0) { if (cr) blitPart(c, st2.cv, x, y, S2 + 0.5, S2 + 0.5, bx1, by1, bx0, by0); else c.drawImage(st2.cv, x, y, S2 + 0.5, S2 + 0.5); } }
    if (L.sun) each(V, L.per, L.sun.fx, L.sun.r * 3, xw => { const X = V.sx(xw), Y = yt(L.sun.t), Pm = pP(L.sun.r * T * k * 0.5), m = sunPic(V.land, Pm), sz = m.S / Pm * T; if (Y < -sz * 2 || Y > H + sz * 2 || Y > yh) return; soft(c, X, Y, L.sun.r * T * 4, '#F4F4F8', 0.22); c.drawImage(m.cv, X - sz / 2, Y - sz / 2, sz, sz); });
    if (L.well) each(V, L.per, L.well.fx, L.well.w, xw => { const X = V.sx(xw), Y = yh; if (Y < -T * 8 || Y > H + T * 8) return; c.save(); c.globalCompositeOperation = 'lighter'; soft(c, X, Y, L.well.w * 0.5 * T, UNSEEN, 0.2, 0.35); soft(c, X + T * 2, Y - T * 0.5, L.well.w * 0.3 * T, UNSEEN2, 0.12, 0.4); c.restore(); });
    if (L.bows) for (let i = 0; i < L.bows; i++) each(V, L.per, (0.22 + i * 0.47) % 1, 10, xw => { const X = V.sx(xw), Y = yh + T * 0.1, R = T * (3.4 + i * 1.3); if (Y < -R || Y - R > H) return; c.save(); c.globalCompositeOperation = 'lighter'; c.lineWidth = T * 0.16; for (let j = 0; j < 6; j++) { c.strokeStyle = rgbaS(HUE[j], 0.12); c.beginPath(); c.arc(X, Y, R - j * T * 0.16, Math.PI, TAU); c.stroke(); } c.restore(); });
    // (the skyline is far: laid at a little over half the land's scale, the farther one smaller still)
    // (round 2: a third, farthest and faintest skyline behind them, for depth; lowFx leaves it out)
    for (const which of ['range3', 'range2', 'range']) { const R0 = L[which]; if (!R0 || (which === 'range3' && lf)) continue; const FS = which === 'range' ? 0.58 : which === 'range2' ? 0.42 : 0.3, Ptx = sP(T * k * FS), s = rangeStrip(V.land, which, Ptx), wp = L.per * T * FS, Hp = R0.h * T * FS, Y = yh - Hp + T * FS * 0.06; if (Y > H || Y + Hp < 0) continue;
      if (which === 'range3') { c.save(); c.globalAlpha = 0.7; }
      try { for (let x = md(V.sx(which === 'range2' ? L.per * 0.37 : which === 'range3' ? L.per * 0.71 : 0), wp) - wp; x < W; x += wp) if (x + wp > bx0 && x < bx1) blitPart(c, s.cv, x, Y, wp + 0.6, Hp + 0.6, bx1, by1, bx0, by0); } finally { if (which === 'range3') c.restore(); } }
    // the sea: its tile laid in the world (drifting slowly, as the 2D's), fading into the far sea's haze toward the horizon
    { const tl = seaTile(V.land, sP(T * k)), S2 = tl.N * T, y0 = Math.max(0, Math.floor(yh)); if (y0 < H) { const ox = md(V.sx(0) + t * L.drift, S2) - S2, oy = md(V.sy(0) + Math.sin(t * 0.5) * T * 0.1, S2) - S2;
      c.save(); try { c.beginPath(); c.rect(0, y0, W, H - y0); c.clip(); for (let x = ox; x < bx1; x += S2) if (x + S2 + 0.5 > bx0) for (let y = oy; y < by1; y += S2) if (y + S2 > Math.max(y0, by0)) { if (cr) blitPart(c, tl.cv, x, y, S2 + 0.5, S2 + 0.5, bx1, by1, bx0, Math.max(y0, by0)); else c.drawImage(tl.cv, x, y, S2 + 0.5, S2 + 0.5); }
        const g = c.createLinearGradient(0, yh, 0, yh + T * 3.5); g.addColorStop(0, rgbaS(L.seaFar, 0.9)); g.addColorStop(1, rgbaS(L.seaFar, 0)); c.fillStyle = g; c.fillRect(bx0, y0, bx1 - bx0, T * 3.5); } finally { c.restore(); } } }
    // the islets standing in the sea, with a prop of the land on each
    for (const it of L.isles) { const P2 = pP(T * k * it.s), base = it.t != null ? yt(it.t) : V.sy(V.bot + it.b); each(V, L.per, it.fx, 4 * it.s + 2, xw => { const X = V.sx(xw), Y = base + (o.still ? 0 : Math.sin(t * 0.3 + it.fx * 9) * T * 0.04); if (Y < -T * 6 || Y > H + T * 5) return;
      if (it.t != null && Y > yh + T * 2.5) return; const s = isle(V.land, it.v, P2); if (!s) return; const f = T * it.s / s.P; c.drawImage(s.cv, X - s.ax * f, Y - s.ay * f, s.cv.width * f, s.cv.height * f);
      if (it.prop && HAS_W && window.COL_PROPS) window.COL_PROPS.piece(c, it.prop, it.pv || 0, X, Y - T * 0.02 * it.s, T * it.s * 0.62, { L: L.L }); }); }
    if (!o.still && !lf) { try { airLight2D(c, V, L, t); } catch (e) {} } }
  // (the far light in plain 2D, inside the far view's own clip: no GPU pass of its own)
  function airLight2D(c, V, L, t) { const T = V.T, W = V.W, H = V.H, yh = V.sy(V.top + L.hz); c.save(); try { c.globalCompositeOperation = 'lighter';
    if (L.well) each(V, L.per, L.well.fx, L.per * 0.6, xw => { const X = V.sx(xw), k = 0.75 + 0.25 * Math.sin(t * 0.5); soft(c, X, yh, L.well.w * 0.35 * T, UNSEEN, 0.1 * k, 0.4); });
    if (L.mode === 1) each(V, L.per, 0.6, L.per * 0.6, xw => { const X = V.sx(xw), k = 0.8 + 0.2 * Math.sin(t * 0.7); soft(c, X, yh, L.per * 0.12 * T, '#FFFFFF', 0.05 * k, 0.3); });
    } finally { c.restore(); } }

  /* ======================= the sea's light (GPU, in the rift's one ground pass) ======================= */
  // the open sea on the screen: runs of gap tiles whose tile above is sea too (never over a cliff face hanging into the water), merged into
  // rectangles down the screen; each a quad of CE-FX 850 with its world place, so the light is fixed in the world
  const RQ = [], RP = [], RC = []; let OPEN = null;
  // (which of a rectangle's edges lie against the land: only those are feathered, so rectangles of sea stacked together join with no seam)
  function landEdges(x0, y0, x1, y1) { const o = OPEN; let f = 0; for (let y = y0; y < y1 && !(f & 1); y++) if (!o(x0 - 1, y)) f |= 1; for (let y = y0; y < y1 && !(f & 2); y++) if (!o(x1, y)) f |= 2;
    for (let x = x0; x < x1 && !(f & 4); x++) if (!o(x, y0 - 1)) f |= 4; for (let x = x0; x < x1 && !(f & 8); x++) if (!o(x, y1)) f |= 8; return f; }
  function seaRects(X) { const M = X.M; if (!M || !M.G) return 0; const G = M.G, MW = M.MW, MH = M.MH, T = X.Tz(), W = X.W(), H = X.H(), ox = X.sx(0), oy = X.sy(0); if (!(T > 0)) return 0;
    const TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, gap = (x, y) => { if (x < 0 || y < 0 || x >= MW || y >= MH) return true; return G[y * MW + x] === TG; }, open = (x, y) => gap(x, y) && gap(x, y - 1);
    const tx0 = Math.floor(-ox / T) - 1, tx1 = Math.floor((W - ox) / T) + 1, ty0 = Math.floor(-oy / T) - 1, ty1 = Math.floor((H - oy) / T) + 1;
    OPEN = open; RC.length = 0; RP.length = 0; let n = 0, rowStart = ty0;
    for (let ty = ty0; ty <= ty1 + 1; ty++) { RQ.length = 0; if (ty <= ty1) { let s = null; for (let tx = tx0; tx <= tx1 + 1; tx++) { const v = tx <= tx1 && open(tx, ty); if (v && s === null) s = tx; else if (!v && s !== null) { RQ.push(s, tx); s = null; } } }
      const same = RQ.length === RP.length && RQ.every((q, i) => q === RP[i]);
      if (!same) { for (let i = 0; i < RP.length; i += 2) { RC.push(RP[i], rowStart, RP[i + 1], ty); n++; } RP.length = 0; for (const q of RQ) RP.push(q); rowStart = ty; }
      if (n > 60) return 0; }
    return n; }
  function seaLight(Q, X) { if (off() || !LIVE || LIVE.X !== X || (LIVE.open && S2()) || (HAS_W && window.__CSKY_GL === 0)) return 0; const L = LANDS[LIVE.land]; if (!L) return 0; const n = seaRects(X); if (!n) return 0; const T = X.Tz(), lf = lowFx(); let m = 0;
    for (let i = 0; i < n * 4; i += 4) { const x0 = RC[i], y0 = RC[i + 1], x1 = RC[i + 2], y1 = RC[i + 3], hw = (x1 - x0) / 2, hv = (y1 - y0) / 2, cx = x0 + hw, cy = y0 + hv, q0 = L.mode + 3 * landEdges(x0, y0, x1, y1) + 50 * Math.round(hw * 4) + 20000 * Math.round(hv * 4);
      if (hw * 4 > 399) continue; Q.quad(850, X.sx(cx), X.sy(cy), hw * T, 0, 0, hv * T, '#FFFFFF', lf ? 0.6 : 1, q0, cx, cy); m++; }
    STATS.seaQuads += m; return m; }

  /* ======================= the backdrop past the land (GAP_EXT) ======================= */
  if (HAS_W) window.GAP_EXT = window.GAP_EXT || {};
  const GAPX = HAS_W ? window.GAP_EXT : {};
  // the rectangles of the screen where the sea can be seen (Rift 06-09's finder: the view is painted only there)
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
  for (const [gap, land] of Object.entries(LAND_OF)) { const L = LANDS[land];
    GAPX[gap] = { base: L.base,
      paint(c, S, R) { c.fillStyle = L.base; c.fillRect(0, 0, S, S); for (let i = 0; i < 18; i++) { c.fillStyle = L.mode === 2 ? `rgba(244,240,255,${0.1 + R() * 0.3})` : `rgba(255,255,255,${0.06 + R() * 0.12})`; c.beginPath(); c.arc(R() * S, R() * S, 0.7, 0, TAU); c.fill(); } },
      back(c, o) { let V = null; const Lv = LIVE;
        if (Lv && Lv.X && Lv.land === land) { try { V = view(Lv.X, land); V.W = o.W; V.H = o.H; V.k = o.k || 1; V.t = o.t; } catch (e) { V = null; } }
        if (!V) { const T = Math.max(24, Math.min(o.W, o.H) / 10), cx = o.wx / T, cy = o.wy / T; V = { W: o.W, H: o.H, T, sx: x => (x - cx) * T + o.W / 2, sy: y => (y - cy) * T + o.H / 2, t: o.t, land, top: cy - 6, bot: cy + 6, k: o.k || 1 }; }
        const rn = Lv && Lv.X ? seenRects(Lv.X, o.W, o.H) : 0;
        if (rn < 0) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); STATS.hidden++; return; }
        /* v620 CS: a stage laid in the open void gets the layered open view (20zo4b COL_SKY2), cut to where the void is seen */
        const X2 = Lv && Lv.X && Lv.land === land && Lv.open ? S2() : null;
        if (X2) { try { c.save(); if (rn > 0) { c.beginPath(); for (let i = 0; i < rn * 4; i += 4) c.rect(SRC[i], SRC[i + 1], SRC[i + 2] - SRC[i], SRC[i + 3] - SRC[i + 1]); c.clip(); } const ok = X2.draw(c, V, {}); c.restore(); if (ok) { STATS.frames++; STATS.open = (STATS.open || 0) + 1; return; } } catch (e) { try { c.restore(); } catch (e2) {} STATS.err2 = (STATS.err2 || 0) + 1; } }
        try { vista(c, V, { rn, rects: SRC }); } catch (e) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); } } }; }
  const OLDB = {};
  function install() { if (typeof BIOMES === 'undefined') return; for (const [gap, land] of Object.entries(LAND_OF)) { const B = BIOMES[land]; if (!B || B.__csky) continue; B.__csky = 1; const old = B.gap; OLDB[land] = old;
    try { Object.defineProperty(B, 'gap', { configurable: true, enumerable: true, get: () => (off() || !(HAS_W && window.BELPROPS && window.COL_PROPS && window.YUG_PROPS) ? old : gap), set: () => {} }); } catch (e) { B.gap = gap; } } }
  install();

  /* ======================= the stage: its land's top and bottom edges ======================= */
  function stageOf(X) { const M = X.M, F = X.F || {}, land = LANDS[F.biome] ? F.biome : 'greyshore', TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
    let y0 = 1e9, y1 = -1e9; if (M && M.G) { const G = M.G, MW = M.MW, MH = M.MH; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const g = G[y * MW + x]; if (g !== TG && g !== TS) { if (y < y0) y0 = y; if (y > y1) y1 = y; } } }
    if (!(y1 >= y0)) { y0 = X.me.y - 8; y1 = X.me.y + 8; }
    // (v620 CS: the stage's middle, and whether it is laid in the open void: the trials and puzzle rooms keep their land's edges)
    let x0 = 1e9, x1 = -1e9; if (M && M.G) { const G = M.G, MW = M.MW, MH = M.MH; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const g = G[y * MW + x]; if (g !== TG && g !== TS) { if (x < x0) x0 = x; if (x > x1) x1 = x; } } } if (!(x1 >= x0)) x0 = x1 = X.me.x;
    const Rf = F.rift, open = !(Rf && (Rf.gate || Rf.kind === 'puzzle'));
    return { X, land, top: y0, bot: y1 + 1, xa: (x0 + x1 + 1) / 2, open }; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.colours; if (!Rf || Rf.__csky) return; Rf.__csky = 1;
    const oe = Rf.everyStage; Rf.everyStage = function (X) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; } try { LIVE = X.F && X.F.fiend ? null : stageOf(X); } catch (e) { LIVE = null; } return a; };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { hookArena(); b = warm(P); } catch (e) {} return a.concat(b); }; } catch (e) {} }
  hookRift();
  if (HAS_W && window.COL_PROPS && window.COL_PROPS.onGround) window.COL_PROPS.onGround.push(seaLight);
  function release() { const n = CACHE.size; CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); CACHE.clear(); STATS.released += n; try { if (HAS_W && window.COL_SKY2) window.COL_SKY2.release(); } catch (e) {} }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__csky) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; } }; for (const k in od) f[k] = od[k]; f.__csky = 1; DunWorld.dropProps = f; } catch (e) {} }
  hookRelease();
  function warm(P) { if (off() || !P || !(P.T > 0) || !P.F) return []; const land = P.F.fiend && MINE[P.F.fiend.id] ? MINE[P.F.fiend.id] : LANDS[P.F.biome] ? P.F.biome : null; if (!land) return []; const L = LANDS[land], k = Math.min(3, P.k || 1) * DRAWK.world, T = P.T, jobs = [], job = f => jobs.push(() => { try { f(); } catch (e) {} });
    // v620 CS: a stage in the open void warms the open view's pictures instead (one job each)
    { const Lv = LIVE, X2 = S2(); if (!P.F.fiend && Lv && Lv.open && Lv.land === land && X2) { try { return X2.warm(land, T * k).map(f => () => { try { f(); } catch (e) {} }); } catch (e) { return []; } } }
    if (!lowFx()) job(() => rangeStrip(land, 'range3', sP(T * k * 0.3))); job(() => rangeStrip(land, 'range2', sP(T * k * 0.42))); job(() => rangeStrip(land, 'range', sP(T * k * 0.58))); job(() => seaTile(land, sP(T * k))); if (L.stars) job(() => starTile(land, sP(T * k)));
    if (L.sun) job(() => sunPic(land, pP(L.sun.r * T * k * 0.5)));
    for (const it of L.isles) { job(() => isle(land, it.v, pP(T * k * it.s))); if (it.prop && HAS_W && window.COL_PROPS) job(() => window.COL_PROPS.sprite(it.prop, it.pv || 0, Math.round(T * k * it.s * 0.62), L.L)); }
    return jobs; }

  /* ======================= the arenas: the fight's cached sky is this view, still; its floor carries the land's grain ======================= */
  const MINE = { grisaille: 'greyshore', xelvara: 'prismreef', chromatica: 'huedeep' };
  function arenaSky(id) { return function (c, W, H, t, cam, T) { const land = MINE[id], V = { W, H, T, sx: x => (x - cam.x) * T + W / 2, sy: y => (y - cam.y) * T + H / 2, t: 0, land, top: cam.y - 13, bot: cam.y + 18, k: kOf(c) }; vista(c, V, { still: true }); STATS.arena++; }; }
  function wrapDef(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__csky) return; D.__csky = 1; const os = typeof D.sky === 'function' ? D.sky : null, mine = arenaSky(id);
      D.sky = function (c, W, H, t, cam, T, FX) { const own = FX && FX.mem && FX.mem.blue > 0.5;   // (the Drained Lake's blue dusk once the colour is still: the fight's own picture)
        if (!own && !off() && HAS_W && window.BELPROPS && window.COL_PROPS && cam && T > 0) { try { c.save(); mine(c, W, H, t, cam, T); c.restore(); return; } catch (e) { try { c.restore(); } catch (e2) {} } }
        if (os) return os.apply(this, arguments); c.fillStyle = '#0A0C24'; c.fillRect(0, 0, W, H); };
      const ok = D.skyKey; D.skyKey = function (FX) { return (ok ? ok.apply(this, arguments) : '') + '|' + (off() ? 0 : 1); }; } catch (e) {} }
  /* the arenas' floors: the fight's own ground painted as before, then the land's sand grain laid into it with a soft light, so it carries
     the land's material and light without changing what it shows */
  const LN = { grisaille: 'gry', xelvara: 'ref', chromatica: 'dep' };
  function wrapGround(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__cskyg || typeof D.paintGround !== 'function') return; D.__cskyg = 1; const og = D.paintGround;
      D.paintGround = function (c, A2) { const r = og.apply(this, arguments); if (!LN[id] || off() || !(HAS_W && window.COL_PROPS && window.BELPROPS)) return r;
        try { const m = c.getTransform(), P = Math.max(8, Math.min(72, Math.round(Math.hypot(m.a, m.b)))), t = window.COL_PROPS.tex('grain:' + LN[id], P); if (!t) return r; const RX = A2.R + 0.2, RY = A2.R + 0.2;
          const pat = c.createPattern(t.cv, 'repeat'); if (!pat) return r; try { pat.setTransform(new DOMMatrix([1 / t.P, 0, 0, 1 / t.P, 0, 0])); } catch (e) { return r; }
          if (!(RX > 0 && RY > 0)) return r; c.save(); try { c.beginPath(); c.ellipse(0, 0, RX, RY, 0, 0, TAU); c.clip(); c.fillStyle = pat; c.globalCompositeOperation = 'soft-light'; c.globalAlpha = id === 'chromatica' ? 0.35 : 0.5; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2);
          const g = c.createRadialGradient(-RX * 0.2, -RY * 0.25, Math.min(RX, RY) * 0.3, 0, 0, Math.max(RX, RY) * 1.1); g.addColorStop(0, id === 'xelvara' ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,0)'); g.addColorStop(1, id === 'chromatica' ? 'rgba(6,4,20,.3)' : id === 'xelvara' ? 'rgba(30,90,110,.16)' : 'rgba(40,40,54,.18)'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = g; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2); } finally { c.restore(); } STATS.arenaFloor++; } catch (e) {}
        return r; }; } catch (e) {} }
  function hookArena() { for (const id in MINE) { wrapDef(id); wrapGround(id); } if (HAS_W && window.COL_ARENA) window.COL_ARENA.wrap(); }
  if (typeof setTimeout === 'function') setTimeout(() => hookArena(), 0);

  const API = { vista, view, release, warm, LANDS, stageOf, install, OLDB, rangeStrip, seaTile, isle, sunPic, starTile, seaLight, seaRects, arena: { hook: hookArena, MINE },
    get LIVE() { return LIVE; }, set LIVE(v) { LIVE = v; },
    get stats() { return Object.assign({ cached: CACHE.size, px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0), px2: HAS_W && window.COL_SKY2 ? window.COL_SKY2.stats.px : 0 }, STATS); } };
  if (HAS_W) window.COL_SKY = API;
  return API;
})();
