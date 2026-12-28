/* ---------- v484 XE: the Cathedral of Uncreation's far views (Rift 12's three lands, its entrance, its three boss arenas' skies) ----------
   What is seen past the edge of the playable floors. The play floor stays plain; the scale is told here, by authored scenery at four
   depths (the nearest fixed in the world, the farther ones sliding slower than the floor, so the eye reads them as far below: the
   farthest moves at a fifth of the floor's speed), each depth hazier and dimmer than the one before, all of it only pictures laid down:
     THE THREE MAJOR VIEWS, one per land, and the ONE constellation (CATH.CONSTELLATION: four four-point stars) hanging in all three:
     coffincity  the city contained inside its own model: whole districts hanging over the abyss sideways and upside down on ivory
                 slabs (blocks under wedge roofs, spires, lit windows, coral banners), the great ribs between them, a staircase that
                 curls into a closed loop and returns on its own underside, round windows where an eye slowly opens; and, once the
                 party walks inside the model (CATH_SKY.set('rim', 1)), the coffin's own rim filling the sky.
     orrery      the hollow black sphere: the six dead worlds hanging huge beyond the ring (XP's world painter, a plain sphere of
                 mine if it is not there), each on a thin gold orbit; they stand still until the circuit closes (set('orbit', 1)),
                 then turn slowly about the sky; a far ivory colonnade, the ribs.
     funeral     the birth chamber seen from its hall: the ribs converging on the black pearl and its tiny lit door, the closed
                 eyes in their round windows (they open, slowly, one at a time), the looping stair.
   THE ENTRANCE (CATH_SKY.entrance(c, x, y, w, h): the split ivory egg mountain, six ribs round the black opening, the inverted
   city hanging in it, the golden path, the patch of grass floating upside down with its roots toward a star): painted once, hung in
   the dark behind the first stage's way in, and there for the map card or a title to use.
   THE ARENAS: each fight's cached sky (FIEND_DEFS[id].sky wrapped at run time): Irix's forecourt under the coffin's rim among ruined
   arcades; Ulthess's disc inside the sphere of worlds; Orryg's birth chamber (the six ribs standing round it until XO takes them:
   set('ribs', 1)), and its third phase, INSIDE ORRYG (set('inside', 1)): a black cavity of stars, the ribs a broken crown across the
   sky, three watchful discs, the old arena floating overhead as a miniature, a bright opening like Gaia's sky from the wrong side.
   State (all 0 by default, eased here, reset on leaving): orbit, inside, ribs, breath, still (the sealing: the worlds stop and go to
   quiet stone, the eyes shut), rim. The pictures are kept until the stage closes (DunWorld.dropProps, chained). The abyss's light is
   the GPU painter's (XE-FX 1001 over the open gaps, glows on the windows and stars), laid in the rift's one ground pass
   (CATH_PROPS.onGround), lowFx and reduced motion respected; without the GPU the pictures stay and the light is left out.
   Hooks: BIOMES.coffincity / orrery / funeral .gap -> 'cathcof' / 'cathorr' / 'cathfun' (getters: 20zzk's 'cathdeep' while
   window.__CATHSKY is 0); RIFT_BY_ID.threshold.everyStage / .preload (chained). API (global CATH_SKY). */
var CATH_SKY = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__CATHSKY === 0 || window.__CATHP === 0);
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const stillFx = () => { try { return !!(HAS_W && window.CATH_PROPS && window.CATH_PROPS.stillFx()); } catch (e) { return false; } };
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const md = (a, n) => ((a % n) + n) % n;
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const hex = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgbaS = (h, a) => { const q = hex(h); return `rgba(${q[0]},${q[1]},${q[2]},${clamp(a, 0, 1).toFixed(3)})`; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? Math.max(0.5, Math.min(3, Math.hypot(m.a, m.b))) : 1) * DRAWK.world /* v680 */; };
  const rnd = s => { let q = (s * 9301 + 49297) % 233280 || 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  const STATS = { hd: 0, near: 0, painted: 0, paintMs: 0, frames: 0, items: 0, darkQuads: 0, glints: 0, released: 0, arena: 0, hidden: 0, worlds: 0 };
  const IVORY = '#E5DFC9', IVORY_HI = '#F7F3E4', GOLD = '#B89A60', GOLD_HI = '#E6CC8E', MINT = '#9CF0DE', MINT_HI = '#D6FFF4', CORAL = '#E58A87', VOID = '#07050C';

  /* ======================= the state the others set ======================= */
  const ST = { orbit: 0, inside: 0, ribs: 0, breath: 0, still: 0, rim: 0 }, EV = Object.assign({}, ST); let ORB = 0, lastT = 0;
  const set = (k, v) => { if (k === 'city') k = 'rim'; if (k in ST) ST[k] = +v || 0; }, get = k => EV[k === 'city' ? 'rim' : k] || 0;
  const onSky = [];   // fn(c, V): a 2D drawing right after the far view, under the floors (V: { W, H, T, sx, sy, t, land })
  function ease(dt) { dt = clamp(dt, 0, 0.1); for (const k in ST) { const sp = k === 'breath' ? 6 : k === 'inside' ? 0.45 : 0.6, d = ST[k] - EV[k]; EV[k] += Math.sign(d) * Math.min(Math.abs(d), dt * sp); } if (!stillFx()) ORB += dt * 0.035 * EV.orbit * (1 - EV.still); }
  const reset = () => { for (const k in ST) ST[k] = EV[k] = 0; ORB = 0; };
  // (v485 YE) the coffin section (its authored view, the entrance beside its way in, the grass): known by its land, whatever its index
  const isCoffin = st => { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.threshold, S = Rf && Rf.stages && Rf.stages[st]; return !!(S && S.biome === 'coffincity' && S.kind !== 'boss' && S.kind !== 'fight'); } catch (e) { return false; } };

  /* ======================= the pictures (2D, painted once each; units: tiles, the context scaled by P) ======================= */
  const CACHE = new Map();
  /* v490 WV: THE LENS BLUR of the far scenery (the user: "a background blur ... in the distance like a lens blur ... not taxing"): a
     picture laid at a depth is softened ONCE when it is painted (keep): shrunk in halving steps with smoothing, then one soft 4-tap
     pass, and kept at that smaller size (lay() draws it at its own size, smoothed up): the farther its layer, the more (BLD: 1.3 the
     near layer .. 3.3 the farthest, by the anchored views' slide f, the arena skies 1.6, the void's wrapping tile 2 without the tap
     pass so it stays seamless). The play floors are never touched. Per frame it costs nothing (the pictures are smaller); the bake time
     is STATS.blurMs, the count STATS.blurred. window.__CATH_LBLUR = 0: as before (sharp) */
  let BLD = 0, BWRAP = false; const LBF = [1.3, 1.8, 2.5, 3.3], lbOn = () => !(HAS_W && window.__CATH_LBLUR === 0), lbF = f => (f >= 1 ? 0 : 1 + (1 - f) * 2.6);
  function soften(cv, f, wrap) { const W0 = cv.width, H0 = cv.height, tw = Math.max(2, Math.round(W0 / f)), th = Math.max(2, Math.round(H0 / f)); let src = cv, w = W0, h = H0;
    const step = (dw, dh) => { const n = mkc(dw, dh), g = n.getContext('2d'); if (!g) return null; g.imageSmoothingEnabled = true; try { g.imageSmoothingQuality = 'high'; } catch (e) {} g.drawImage(src, 0, 0, dw, dh); if (src !== cv) src.width = src.height = 1; src = n; w = dw; h = dh; return n; };
    while (w / 2 >= tw * 1.08 && h / 2 >= th * 1.08) if (!step(Math.round(w / 2), Math.round(h / 2))) return null;
    if (w !== tw || h !== th) if (!step(tw, th)) return null;
    if (wrap) return src;
    const o = mkc(tw, th), g = o.getContext('2d'); if (!g) return src; g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.25; for (const [dx, dy] of [[-0.6, -0.2], [0.6, 0.2], [0.2, -0.6], [-0.2, 0.6]]) g.drawImage(src, dx, dy); if (src !== cv) src.width = src.height = 1; return o; }
  function keep(key, w, h, P, dim, fn, HZ) { const bf = lbOn() && BLD > 1.05 ? Math.round(BLD * 4) / 4 : 0; if (bf) key += '|lb' + bf + (BWRAP ? 'w' : ''); let s = CACHE.get(key); if (s) return s; const t0 = now(), cv = mkc(w * P, h * P), c = cv.getContext('2d'); if (!c) return null;   /* v490 WV: the blur's factor in the key */ HZ = HZ || ['#171230', '#2A2046', '#5A4A7A'];   // (v485 YE: HZ the haze's colours top / middle / foot: each dungeon its own air)
    try { c.setTransform(P, 0, 0, P, 0, 0); fn(c); if (dim > 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; const hz = c.createLinearGradient(0, 0, 0, cv.height); hz.addColorStop(0, rgbaS(HZ[0], dim * 0.85)); hz.addColorStop(0.6, rgbaS(HZ[1], dim)); hz.addColorStop(1, rgbaS(HZ[2], Math.min(0.92, dim * 1.3))); c.fillStyle = hz; c.fillRect(0, 0, cv.width, cv.height);   /* (v484 XE takeover: a haze, thicker toward its foot: mist rising from the abyss) */ c.globalCompositeOperation = 'source-over'; } } catch (e) { if (typeof console !== 'undefined') console.warn('CATH_SKY', key, e); cv.width = cv.height = 1; return null; }
    s = { cv, w, h, P }; if (bf) { const t1 = now(), sm = soften(cv, bf, BWRAP); if (sm && sm !== cv) { cv.width = cv.height = 1; s.cv = sm; s.P = sm.width / w; STATS.blurred = (STATS.blurred || 0) + 1; } STATS.blurMs = (STATS.blurMs || 0) + now() - t1; }   /* v490 WV */
    CACHE.set(key, s); STATS.painted++; STATS.paintMs += now() - t0; return s; }
  const star4 = (c, x, y, s, col, core) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, r = i % 2 ? s * 0.2 : s; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fill(); if (core) { c.fillStyle = core; c.beginPath(); c.arc(x, y, s * 0.2, 0, TAU); c.fill(); } };
  const blob = (c, x, y, r, col, a, sy) => { c.save(); c.translate(x, y); c.scale(1, sy || 1); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgbaS(col, a)); g.addColorStop(0.5, rgbaS(col, a * 0.4)); g.addColorStop(1, rgbaS(col, 0)); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); };
  // a giant rib: a crescent of cracked ivory plates (some cracks filled with gold), its inner edge a band of gold tracery with rose circles
  function pRib(c, h, v) { const Ro = h / 2, R = rnd(31 + v * 7), ix = Ro * (1.46 + 0.08 * (v % 3)), iy = Ro * (0.9 + 0.07 * (v % 2)), Ri = Ro * 1.08;
    let g = c.createLinearGradient(0, 0, Ro * 1.2, h); g.addColorStop(0, '#F8F3E2'); g.addColorStop(0.5, '#DAD3BB'); g.addColorStop(1, '#8A8098'); c.fillStyle = g; c.beginPath(); c.arc(Ro, Ro, Ro, 0, TAU); c.fill();
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(ix, iy, Ri, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 40; i++) { const a = Math.PI * (0.45 + R() * 1.1), r0 = Ro * (0.5 + R() * 0.5); let x = Ro + Math.cos(a) * r0, y = Ro + Math.sin(a) * r0; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - 0.5) * Ro * 0.24; y += (R() - 0.5) * Ro * 0.24; c.lineTo(x, y); } c.strokeStyle = i % 3 ? 'rgba(88,76,108,.5)' : 'rgba(200,168,98,.95)'; c.lineWidth = Ro * (i % 3 ? 0.008 : 0.015); c.stroke(); }
    g = c.createRadialGradient(ix, iy, Ri, ix, iy, Ri + Ro * 0.42); g.addColorStop(0, 'rgba(38,28,58,.6)'); g.addColorStop(1, 'rgba(38,28,58,0)'); c.fillStyle = g; c.fillRect(0, 0, Ro * 2, h);
    c.strokeStyle = GOLD; c.lineWidth = Ro * 0.08; c.beginPath(); c.arc(ix, iy, Ri + Ro * 0.04, 0, TAU); c.stroke(); c.strokeStyle = GOLD_HI; c.lineWidth = Ro * 0.012; for (const o of [0.004, 0.08]) { c.beginPath(); c.arc(ix, iy, Ri + Ro * o, 0, TAU); c.stroke(); }
    c.strokeStyle = 'rgba(70,52,34,.6)'; c.lineWidth = Ro * 0.008; for (let i = 0; i < 60; i++) { const a = Math.PI * (0.6 + i / 60 * 0.8); c.beginPath(); c.arc(ix + Math.cos(a) * (Ri + Ro * 0.042), iy + Math.sin(a) * (Ri + Ro * 0.042), Ro * 0.02, 0, TAU); c.stroke(); }
    c.globalCompositeOperation = 'source-over'; }
  // a district of the city on its ivory slab (9 x 8 tiles): blocks under wedge roofs, spires, a dome, lit windows, an arcade along the
  // slab's edge, coral banners, inverted spires hanging under it. Four of them: mint, plum, coral (with its trees), gold
  function pDistrict(c, v) { const R = rnd(101 + v * 13), acc = [MINT, '#8E6FC0', CORAL, GOLD_HI][v % 4], accD = ['#4FA896', '#57428A', '#9C5552', '#8A7242'][v % 4], body = [IVORY, '#7A679E', '#DAD3BB', '#EFE9D5'][v % 4], bodyD = ['#8E88A0', '#43365E', '#8A8098', '#9A93A6'][v % 4];
    for (let i = 0; i < 16; i++) { const x = 0.8 + R() * 7.4, l = 0.5 + R() * 1.4, w = 0.1 + R() * 0.16; c.fillStyle = i % 3 ? '#453A60' : '#73688A'; c.beginPath(); c.moveTo(x - w, 6.5); c.lineTo(x + w, 6.5); c.lineTo(x, 6.5 + l); c.fill(); }
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < (pass ? 7 : 6); i++) { const bw = 0.5 + R() * 0.7, x = 0.7 + R() * (7.6 - bw), bh = (pass ? 1.0 : 2.3) + R() * (pass ? 1.6 : 2.3), y = 6 - bh, kind = Math.floor(R() * 3);
      c.fillStyle = pass ? body : bodyD; c.fillRect(x, y, bw, bh); c.fillStyle = 'rgba(28,20,46,.42)'; c.fillRect(x + bw * 0.62, y, bw * 0.38, bh);
      c.fillStyle = pass ? acc : accD; c.beginPath(); if (kind === 2) c.arc(x + bw / 2, y, bw / 2, Math.PI, 0); else { c.moveTo(x - 0.05, y); c.lineTo(x + bw + 0.05, y); c.lineTo(x + bw / 2, y - (kind ? bw * 2.3 : bw * 0.8)); } c.fill();
      c.fillStyle = 'rgba(255,216,146,.95)'; for (let wy = y + 0.25; wy < 5.8; wy += 0.42) for (let wx = x + 0.14; wx < x + bw - 0.16; wx += 0.26) if (R() < 0.68) c.fillRect(wx, wy, 0.09, 0.2); }
    if (v % 4 === 2) for (let i = 0; i < 7; i++) { const x = 1 + R() * 7; c.fillStyle = '#3A2D52'; c.fillRect(x - 0.03, 5.5, 0.06, 0.5); c.fillStyle = i % 2 ? CORAL : '#FFC2BC'; c.beginPath(); c.arc(x, 5.4, 0.3 + R() * 0.14, 0, TAU); c.fill(); }
    c.fillStyle = '#CFC8B0'; c.fillRect(0.4, 5.95, 8.2, 0.55); c.fillStyle = GOLD; c.fillRect(0.4, 5.95, 8.2, 0.07); c.fillStyle = 'rgba(23,18,34,.8)'; for (let x = 0.6; x < 8.4; x += 0.42) { c.beginPath(); c.arc(x + 0.14, 6.34, 0.13, Math.PI, 0); c.rect(x + 0.01, 6.34, 0.26, 0.16); c.fill(); }
    c.fillStyle = CORAL; for (let i = 0; i < 5; i++) { const x = 0.9 + R() * 7; c.fillRect(x, 6.05, 0.16, 0.5); } }
  // a hanging quarter of the city seen from under it: towers growing downward, their windows lit (10 x 4.5)
  function pInv(c) { const R = rnd(211); for (let i = 0; i < 22; i++) { const bw = 0.3 + R() * 0.5, x = 0.2 + R() * (9.6 - bw), bh = 0.8 + R() * 2.4; c.fillStyle = i % 3 ? '#4A3E66' : '#8E88A0'; c.fillRect(x, 0, bw, bh); c.beginPath(); c.moveTo(x - 0.03, bh); c.lineTo(x + bw + 0.03, bh); c.lineTo(x + bw / 2, bh + bw * (1.2 + R() * 1.6)); c.fill();
      c.fillStyle = 'rgba(255,216,146,.95)'; for (let wy = 0.2; wy < bh - 0.2; wy += 0.4) if (R() < 0.75) c.fillRect(x + bw * 0.3, wy, bw * 0.3, 0.2); if (i % 5 === 0) { c.fillStyle = '#9C4A5E'; c.fillRect(x + bw, 0.3, 0.14, 0.8); } }
    c.fillStyle = '#2A2140'; c.fillRect(0, 0, 10, 0.25); }
  // the staircase that curls into a closed loop and comes back on its own underside (7 x 6): a twisted ribbon of steps, ivory treads
  // on its upper face, plum and gold where its underside shows
  function pStair(c) { const N = 72, P = u => { const a = u * TAU; return [3.5 + Math.cos(a) * 2.7, 3.1 + Math.sin(a) * 1.55 - Math.cos(a * 2) * 0.45]; }, wv = u => { const a = u * TAU, tw = Math.PI * u + 0.5; return [Math.cos(a) * Math.cos(tw) * 0.52, Math.sin(a) * Math.cos(tw) * 0.3 - Math.sin(tw) * 0.5]; };
    const seg = []; for (let i = 0; i < N; i++) seg.push(i); seg.sort((a, b) => Math.sin(a / N * TAU) - Math.sin(b / N * TAU));
    for (const i of seg) { const u0 = i / N, u1 = (i + 1.04) / N, p0 = P(u0), p1 = P(u1), w0 = wv(u0), w1 = wv(u1), up = Math.cos(Math.PI * u0 + 0.5) > 0;
      c.fillStyle = up ? (i % 2 ? '#EFE9D5' : '#CFC8B0') : (i % 2 ? '#3A2D52' : '#2A2140'); c.beginPath(); c.moveTo(p0[0] - w0[0], p0[1] - w0[1]); c.lineTo(p0[0] + w0[0], p0[1] + w0[1]); c.lineTo(p1[0] + w1[0], p1[1] + w1[1]); c.lineTo(p1[0] - w1[0], p1[1] - w1[1]); c.closePath(); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 0.035; c.beginPath(); c.moveTo(p0[0] - w0[0], p0[1] - w0[1]); c.lineTo(p1[0] - w1[0], p1[1] - w1[1]); c.moveTo(p0[0] + w0[0], p0[1] + w0[1]); c.lineTo(p1[0] + w1[0], p1[1] + w1[1]); c.stroke(); } }
  // a round window with an eye in it (3 x 3), open 0 (shut: a gold lash line) .. 1 (a mint iris, a slit of dark)
  function pEye(c, open) { const cx = 1.5, cy = 1.5; let g = c.createLinearGradient(0, 0, 3, 3); g.addColorStop(0, IVORY_HI); g.addColorStop(1, '#9A93A6'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 1.42, 0, TAU); c.fill();
    c.fillStyle = '#2A2140'; c.beginPath(); c.arc(cx, cy, 1.14, 0, TAU); c.fill(); g = c.createRadialGradient(cx - 0.3, cy - 0.4, 0.1, cx, cy, 1.14); g.addColorStop(0, 'rgba(90,70,130,.5)'); g.addColorStop(1, 'rgba(10,6,20,.6)'); c.fillStyle = g; c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 0.05; for (const r of [1.42, 1.16]) { c.beginPath(); c.arc(cx, cy, r - 0.03, 0, TAU); c.stroke(); } c.fillStyle = GOLD_HI; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.arc(cx + Math.cos(a) * 1.28, cy + Math.sin(a) * 1.28, 0.045, 0, TAU); c.fill(); }
    const L = [cx - 0.88, cy + 0.06], Rr = [cx + 0.88, cy + 0.06], up = -0.72 * open + 0.12 * (1 - open), dn = 0.44 * open + 0.16 * (1 - open), path = () => { c.beginPath(); c.moveTo(L[0], L[1]); c.quadraticCurveTo(cx, cy + up * 2, Rr[0], Rr[1]); c.quadraticCurveTo(cx, cy + dn * 2, L[0], L[1]); c.closePath(); };
    if (open > 0.05) { c.save(); path(); c.clip(); c.fillStyle = '#0C1F22'; c.fillRect(0, 0, 3, 3); g = c.createRadialGradient(cx, cy, 0.03, cx, cy, 0.46); g.addColorStop(0, MINT_HI); g.addColorStop(0.55, MINT); g.addColorStop(1, '#2C7A6C'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 0.44, 0, TAU); c.fill(); c.fillStyle = '#05030A'; c.beginPath(); c.ellipse(cx, cy, 0.07, 0.34, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(cx - 0.14, cy - 0.16, 0.05, 0, TAU); c.fill(); c.restore(); }
    c.strokeStyle = GOLD_HI; c.lineWidth = 0.05; c.lineCap = 'round'; c.beginPath(); c.moveTo(L[0], L[1]); c.quadraticCurveTo(cx, cy + (open > 0.05 ? up : dn) * 2, Rr[0], Rr[1]); c.stroke();
    c.lineWidth = 0.03; for (let i = 1; i < 10; i++) { const t = i / 10, x = lerp(L[0], Rr[0], t), k = 4 * t * (1 - t), y = cy + 0.06 + ((open > 0.05 ? up : dn) * 2 - 0.06) * k * 0.5 * 1.0; const d = open > 0.05 ? -1 : 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (t - 0.5) * 0.16, y + d * (0.1 + 0.08 * k)); c.stroke(); } }
  // the black pearl at the end of the hall (6 x 6.4): its tiny lit door, the steps up to it, gold claws holding it, a star over it
  function pPearl(c) { const cx = 3, cy = 2.9, r = 2.4; blob(c, cx, cy, 3, '#6A5590', 0.3); let g = c.createRadialGradient(cx - 0.8, cy - 1.0, 0.2, cx, cy, r); g.addColorStop(0, '#4A3E66'); g.addColorStop(0.45, '#171222'); g.addColorStop(1, '#040308'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(156,240,222,.45)'; c.lineWidth = 0.05; c.beginPath(); c.arc(cx, cy, r - 0.03, Math.PI * 1.05, Math.PI * 1.7); c.stroke(); blob(c, cx - 0.9, cy - 1.2, 0.6, '#FFE8F0', 0.6);
    c.fillStyle = GOLD; for (let i = -2; i <= 2; i++) { c.save(); c.translate(cx + i * 0.85, cy + r - 0.15 + Math.abs(i) * -0.25); c.rotate(i * 0.3); c.beginPath(); c.moveTo(-0.16, 0.5); c.quadraticCurveTo(-0.1, -0.5, 0, -0.9); c.quadraticCurveTo(0.1, -0.5, 0.16, 0.5); c.fill(); c.restore(); }
    c.fillStyle = '#CFC8B0'; c.beginPath(); c.moveTo(cx - 1.5, 6.3); c.lineTo(cx + 1.5, 6.3); c.lineTo(cx + 0.5, cy + r - 0.1); c.lineTo(cx - 0.5, cy + r - 0.1); c.fill(); c.strokeStyle = 'rgba(60,50,80,.6)'; c.lineWidth = 0.03; for (let i = 0; i < 6; i++) { const y = cy + r + i * 0.17, hw = 0.55 + i * 0.17; c.beginPath(); c.moveTo(cx - hw, y); c.lineTo(cx + hw, y); c.stroke(); }
    blob(c, cx, cy + r - 0.5, 0.7, '#FFD79A', 0.8); c.fillStyle = '#FFF2D0'; c.beginPath(); c.arc(cx, cy + r - 0.5, 0.17, Math.PI, 0); c.rect(cx - 0.17, cy + r - 0.5, 0.34, 0.4); c.fill(); star4(c, cx, 0.3, 0.26, '#FFF6E0', MINT_HI); }
  // the one constellation (5 x 2.6): CATH.CONSTELLATION's four stars, gold with mint hearts, a faint line between them
  const constelPts = () => { try { const P = HAS_W && window.CATH_PROPS && window.CATH_PROPS.constel(); if (P) return P; } catch (e) {} return [[-1.45, 0.34, 0.8], [-0.55, -0.3, 1.0], [0.5, -0.12, 0.86], [1.4, 0.4, 0.72]]; };
  function pConst(c) { const P = constelPts(), k = 1.4, q = P.map(p => [2.5 + p[0] * k, 1.3 + p[1] * k, p[2]]); c.strokeStyle = 'rgba(230,204,142,.22)'; c.lineWidth = 0.025; c.beginPath(); q.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    for (const p of q) { blob(c, p[0], p[1], 0.7 * p[2], MINT, 0.3); star4(c, p[0], p[1], 0.36 * p[2], GOLD_HI, MINT_HI); } }
  // a far colonnade: a curve of ivory arches under a gold line, coral banners on some piers (14 x 3.4)
  function pArcade(c) { for (let i = 0; i < 20; i++) { const x = 0.3 + i * 0.68, y = 0.5 + 1.2 * Math.pow((x - 7) / 7, 2), g = c.createLinearGradient(0, y, 0, y + 2.2); g.addColorStop(0, IVORY_HI); g.addColorStop(1, 'rgba(140,132,160,.0)'); c.fillStyle = g; c.fillRect(x, y, 0.16, 2.2); c.fillRect(x, y, 0.84, 0.3); c.fillStyle = 'rgba(245,240,224,.9)'; c.beginPath(); c.moveTo(x + 0.16, y + 0.75); c.quadraticCurveTo(x + 0.16, y + 0.3, x + 0.42, y + 0.2); c.lineTo(x + 0.16, y + 0.2); c.fill(); c.beginPath(); c.moveTo(x + 0.68, y + 0.75); c.quadraticCurveTo(x + 0.68, y + 0.3, x + 0.42, y + 0.2); c.lineTo(x + 0.68, y + 0.2); c.fill();
      c.fillStyle = GOLD; c.fillRect(x, y, 0.84, 0.05); if (i % 4 === 1) { c.fillStyle = CORAL; c.fillRect(x + 0.02, y + 0.5, 0.12, 0.6); } } }
  // a dead world, plainly (when XP's painter is not there): a shaded sphere in its own colour, a mark of what it is
  const WCOL = { cinder: ['#C8583C', '#3A1C1E'], tide: ['#5FC8B4', '#123A40'], prism: ['#D8E8FF', '#5A5890'], seed: ['#A9D873', '#2E4A2A'], maw: ['#B0607A', '#2A1424'], crown: ['#E6CC8E', '#5A4424'] }, WORLDS = ['cinder', 'tide', 'prism', 'seed', 'maw', 'crown'];
  function pWorld(c, id, stone) { const cx = 2, cy = 2, r = 1.7, W = stone ? ['#9A93A6', '#2A2438'] : WCOL[id] || WCOL.maw, R = rnd(id.length * 31 + id.charCodeAt(0)); const g = c.createRadialGradient(cx - 0.6, cy - 0.7, 0.1, cx, cy, r); g.addColorStop(0, W[0]); g.addColorStop(0.7, W[1]); g.addColorStop(1, '#06040C'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
    c.save(); c.clip(); c.globalAlpha = 0.35; for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? W[0] : '#0B0816'; c.beginPath(); c.ellipse(cx + (R() - 0.5) * 3, cy + (R() - 0.5) * 3, 0.3 + R() * 0.9, 0.12 + R() * 0.3, R() * 3, 0, TAU); c.fill(); } c.restore();
    c.strokeStyle = rgbaS(MINT, 0.4); c.lineWidth = 0.04; c.beginPath(); c.arc(cx, cy, r - 0.02, Math.PI * 1.1, Math.PI * 1.75); c.stroke(); }
  // the patch of ordinary grass, upside down (2.6 x 3): its blades hang, its roots reach up to one point (a star stands over it: the GPU's)
  function pGrass(c) { const R = rnd(77), cx = 1.3, cy = 1.7; c.strokeStyle = '#B49A78'; c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = cx + (R() - 0.5) * 1.5; c.lineWidth = 0.02 + R() * 0.02; c.beginPath(); c.moveTo(x, cy - 0.1); c.quadraticCurveTo(lerp(x, cx, 0.5) + (R() - 0.5) * 0.3, cy - 0.7, cx + (R() - 0.5) * 0.1, cy - 1.1 - R() * 0.35); c.stroke(); }
    let g = c.createLinearGradient(0, cy - 0.3, 0, cy + 0.2); g.addColorStop(0, '#5A4636'); g.addColorStop(1, '#3E5A2E'); c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, 1.0, 0.3, 0, 0, TAU); c.fill();
    for (let i = 0; i < 70; i++) { const x = cx + (R() - 0.5) * 1.9, l = 0.3 + R() * 0.55; c.strokeStyle = ['#6FA648', '#8CC45A', '#4E8238', '#A6D873'][i % 4]; c.lineWidth = 0.035; c.beginPath(); c.moveTo(x, cy + 0.08 + R() * 0.12); c.quadraticCurveTo(x + (R() - 0.5) * 0.2, cy + 0.2 + l * 0.6, x + (R() - 0.5) * 0.4, cy + 0.2 + l); c.stroke(); }
    c.fillStyle = '#FFFFFF'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(cx + (R() - 0.5) * 1.6, cy + 0.5 + R() * 0.3, 0.05, 0, TAU); c.fill(); } }
  // THE ENTRANCE (16 x 13): the split ivory egg mountain, three ribs a side about the black opening, the inverted city hanging in
  // it, mint lights far inside, the golden path, the grass floating upside down under its star, mist round the mountain's feet
  function pEntrance(c) { const R = rnd(909); let g = c.createLinearGradient(0, 0, 0, 13); g.addColorStop(0, '#2E2246'); g.addColorStop(0.6, '#1D1630'); g.addColorStop(1, '#120E1E'); c.fillStyle = g; c.fillRect(0, 0, 16, 13); blob(c, 0.5, 4.5, 6, '#FFB080', 0.32); blob(c, 15.5, 3, 5, '#B070C0', 0.2);
    c.fillStyle = '#05030A'; c.beginPath(); c.ellipse(8, 7.4, 4.7, 5.9, 0, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.ellipse(8, 7.4, 4.7, 5.9, 0, 0, TAU); c.clip(); c.save(); c.translate(3.6, 1.5); c.scale(0.88, 0.88); pInv(c); c.restore(); for (let i = 0; i < 9; i++) { const x = 5 + R() * 6, y = 9.2 + R() * 2; blob(c, x, y, 0.5, MINT, 0.3); c.fillStyle = 'rgba(40,90,84,.8)'; c.beginPath(); c.moveTo(x - 0.08, y + 0.5); c.lineTo(x, y - 0.5); c.lineTo(x + 0.08, y + 0.5); c.fill(); } c.restore();
    const shell = s => { c.save(); if (s < 0) { c.translate(16, 0); c.scale(-1, 1); } g = c.createLinearGradient(0, 0, 6, 13); g.addColorStop(0, '#FBF6E6'); g.addColorStop(0.55, '#D6CFB8'); g.addColorStop(1, '#7C7290'); c.fillStyle = g; c.beginPath(); c.moveTo(0.2, 13); c.quadraticCurveTo(0.1, 3.2, 6.2, 0.3); c.lineTo(6.9, 1.9); c.lineTo(5.9, 2.5); c.lineTo(6.5, 3.9); c.lineTo(5.3, 4.6); c.lineTo(5.6, 6.2); c.lineTo(4.4, 7.6); c.lineTo(4.5, 10); c.lineTo(3.8, 13); c.closePath(); c.fill();
      c.save(); c.clip(); for (let i = 0; i < 40; i++) { let x = R() * 6.5, y = R() * 13; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - 0.5) * 1.1; y += (R() - 0.5) * 1.1; c.lineTo(x, y); } c.strokeStyle = i % 3 ? 'rgba(88,76,108,.42)' : 'rgba(200,168,98,.9)'; c.lineWidth = i % 3 ? 0.03 : 0.05; c.stroke(); } c.restore();
      for (const [x, y, h] of [[1.9, 2.6, 10.2], [3.5, 4.6, 8.0], [4.9, 6.6, 5.8]]) { const rb = PIC.rib(26, Math.round(h), h, 0); if (rb) c.drawImage(rb.cv, x, y, rb.w, rb.h); } c.restore(); };
    shell(1); shell(-1);
    g = c.createLinearGradient(0, 13, 0, 7.6); g.addColorStop(0, '#F2DFA8'); g.addColorStop(0.5, GOLD); g.addColorStop(1, 'rgba(184,154,96,.2)'); c.fillStyle = g; c.beginPath(); c.moveTo(6.3, 13); c.lineTo(9.7, 13); c.lineTo(8.08, 7.5); c.lineTo(7.92, 7.5); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,246,214,.7)'; c.lineWidth = 0.04; c.beginPath(); c.moveTo(8, 13); c.lineTo(8, 7.6); c.stroke(); c.strokeStyle = 'rgba(110,90,52,.6)'; for (let i = 1; i < 9; i++) { const y = 13 - i * 0.62, hw = 1.7 * (1 - i * 0.62 / 5.6); c.beginPath(); c.moveTo(8 - hw, y); c.lineTo(8 + hw, y); c.stroke(); }
    c.save(); c.translate(6.7, 0.1); c.scale(1, 1); pGrass(c); c.restore(); star4(c, 8, 0.42, 0.3, '#FFF6E0', MINT_HI); blob(c, 8, 0.42, 0.9, MINT, 0.5);
    for (let i = 0; i < 9; i++) blob(c, R() * 16, 11.4 + R() * 1.6, 1.6 + R() * 1.6, '#E9E2F2', 0.16, 0.5);
    // (it melts into the dark all round: never a rectangle)
    c.globalCompositeOperation = 'destination-in'; c.save(); c.translate(8, 6.7); c.scale(1, 0.8); g = c.createRadialGradient(0, 0, 4.2, 0, 0, 8); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-9, -9, 18, 18); c.restore(); c.globalCompositeOperation = 'source-over'; }
  /* ---- (v484 XE takeover) the arenas' near scenery, painted once each ---- */
  // a pointed arch's opening, x0..x1, its apex near yt, down to yb
  const ptArch = (c, x0, x1, yt, yb) => { const w = x1 - x0, cx = (x0 + x1) / 2; c.beginPath(); c.moveTo(x0, yb); c.lineTo(x0, yt + w * 0.5); c.quadraticCurveTo(x0 + w * 0.04, yt + w * 0.02, cx, yt - w * 0.18); c.quadraticCurveTo(x1 - w * 0.04, yt + w * 0.02, x1, yt + w * 0.5); c.lineTo(x1, yb); c.closePath(); };
  const rdArch = (c, x0, x1, yt, yb) => { const w = x1 - x0; c.beginPath(); c.moveTo(x0, yb); c.lineTo(x0, yt + w / 2); c.arc((x0 + x1) / 2, yt + w / 2, w / 2, Math.PI, 0); c.lineTo(x1, yb); c.closePath(); };
  // a ruined gothic arcade (12 x 10): two tiers of pointed arches open to the sky, a broken skyline, warm on its sunset side, its
  // foot lost in violet mist (Irix's forecourt stands among these)
  function pRuin(c, v) { const R = rnd(400 + v * 17), W = 12, H = 10, sky = [];
    for (let i = 0; i <= 30; i++) { const x = i / 30 * W; let y = 1.0 + R() * 1.1 + (v === 1 ? x / W * 2.8 : v === 2 ? (1 - x / W) * 2.4 : Math.abs(x - 6) / 6 * 1.8); if (R() < 0.22) y += 0.9 + R() * 1.6; sky.push([x, y]); }
    c.save(); c.beginPath(); c.moveTo(0, H); for (const [x, y] of sky) c.lineTo(x, y); c.lineTo(W, H); c.closePath(); c.clip();
    let g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#E2CFCF'); g.addColorStop(0.45, '#B4A2B8'); g.addColorStop(1, '#6C5C84'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(58,40,76,.22)'; c.lineWidth = 0.035; for (let y = 0.6; y < H; y += 0.42) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    const bays = 4, bw = W / bays; c.globalCompositeOperation = 'destination-out';
    for (let b = 0; b < bays; b++) { const x0 = b * bw; ptArch(c, x0 + 0.42, x0 + bw - 0.42, 4.6, H + 1); c.fill(); for (let j = 0; j < 2; j++) { ptArch(c, x0 + 0.3 + j * bw / 2, x0 + bw / 2 - 0.22 + j * bw / 2, 2.2, 3.7); c.fill(); } }
    c.globalCompositeOperation = 'source-over'; c.lineJoin = 'round';
    for (let b = 0; b < bays; b++) { const x0 = b * bw; for (const [lw, col] of [[0.2, 'rgba(40,28,60,.55)'], [0.08, 'rgba(250,240,236,.6)']]) { c.lineWidth = lw; c.strokeStyle = col; ptArch(c, x0 + 0.42, x0 + bw - 0.42, 4.6, H + 1); c.stroke(); for (let j = 0; j < 2; j++) { ptArch(c, x0 + 0.3 + j * bw / 2, x0 + bw / 2 - 0.22 + j * bw / 2, 2.2, 3.7); c.stroke(); } }
      g = c.createLinearGradient(x0 - 0.42, 0, x0 + 0.42, 0); g.addColorStop(0, 'rgba(255,236,230,.22)'); g.addColorStop(1, 'rgba(40,26,60,.25)'); c.fillStyle = g; c.fillRect(x0 - 0.42, 3.9, 0.84, H); }
    c.fillStyle = 'rgba(70,52,92,.5)'; c.fillRect(0, 3.88, W, 0.16); c.fillStyle = 'rgba(240,226,220,.5)'; c.fillRect(0, 3.84, W, 0.05);
    c.globalCompositeOperation = 'source-atop'; g = c.createLinearGradient(0, H * 0.5, 0, H); g.addColorStop(0, 'rgba(120,80,150,0)'); g.addColorStop(1, 'rgba(150,104,170,.9)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
  // a gothic spire on the platform's edge (v 0: 3 x 12, a buttressed tower, two lit lancets, a crocketed spire; v 1: a 1.6 x 5 pinnacle)
  function pSpire(c, v) { const W = v ? 1.6 : 3, H = v ? 5 : 12, cx = W / 2, bw = W * 0.7, by = H * (v ? 0.56 : 0.5);
    const stone = (x0, x1) => { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#7A6488'); g.addColorStop(0.3, '#3E2E4E'); g.addColorStop(1, '#140E1C'); return g; };
    c.fillStyle = stone(cx - bw / 2, cx + bw / 2); c.fillRect(cx - bw / 2, by, bw, H - by);
    c.fillStyle = stone(0, W); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * bw / 2, H); c.lineTo(cx + s * W / 2, H); c.lineTo(cx + s * W / 2, H - (H - by) * 0.42); c.lineTo(cx + s * bw / 2, by + (H - by) * 0.16); c.closePath(); c.fill(); }
    const nw = v ? 1 : 2; for (let i = 0; i < nw; i++) { const wx = cx + (nw === 1 ? 0 : (i ? 0.25 : -0.25)) * bw, ww = bw * (nw === 1 ? 0.34 : 0.24), wt = by + (H - by) * 0.16, wb = by + (H - by) * 0.66; blob(c, wx, (wt + wb) / 2, ww * 2.4, '#FFB070', 0.5); const g = c.createLinearGradient(0, wt, 0, wb); g.addColorStop(0, '#FFF0C8'); g.addColorStop(1, '#E89A58'); c.fillStyle = g; ptArch(c, wx - ww / 2, wx + ww / 2, wt + ww * 0.2, wb); c.fill(); c.strokeStyle = 'rgba(30,20,40,.8)'; c.lineWidth = ww * 0.12; c.beginPath(); c.moveTo(wx, wt + ww * 0.3); c.lineTo(wx, wb); c.stroke(); }
    c.fillStyle = GOLD; c.fillRect(cx - bw / 2 - 0.05, by - 0.07, bw + 0.1, 0.12); c.fillRect(cx - W / 2, H - 0.14, W, 0.1);
    const hw0 = bw * 0.42, tip = v ? 0.35 : 0.3; c.fillStyle = stone(cx - hw0, cx + hw0); c.beginPath(); c.moveTo(cx - hw0, by); c.lineTo(cx, tip); c.lineTo(cx + hw0, by); c.closePath(); c.fill();
    c.fillStyle = '#6A5478'; for (let k = 1; k < 7; k++) { const y = by - (by - tip) * k / 7, hw = hw0 * (1 - k / 7); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * hw, y); c.lineTo(cx + s * (hw + 0.16), y - 0.1); c.lineTo(cx + s * hw * 0.9, y - 0.26); c.closePath(); c.fill(); } }
    c.strokeStyle = 'rgba(230,204,142,.7)'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(cx - hw0, by); c.lineTo(cx, tip); c.lineTo(cx + hw0, by); c.stroke();
    if (!v) for (const s of [-1, 1]) { const x = cx + s * W * 0.42, y = H - (H - by) * 0.42; c.fillStyle = stone(x - 0.16, x + 0.16); c.beginPath(); c.moveTo(x - 0.16, y); c.lineTo(x, y - 1.3); c.lineTo(x + 0.16, y); c.closePath(); c.fill(); c.fillStyle = GOLD_HI; c.beginPath(); c.arc(x, y - 1.3, 0.06, 0, TAU); c.fill(); }
    star4(c, cx, tip, v ? 0.2 : 0.28, GOLD_HI, MINT_HI); }
  // a far colonnade of the observatory's ring (16 x 5): two tiers of round arches open to the sky, a gold string course, bowed
  function pColon(c) { const W = 16, H = 5, yOf = x => 0.3 + 0.8 * Math.pow((x - W / 2) / (W / 2), 2), n = 14, bw = W / n;
    c.save(); c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 32; i++) { const x = i / 32 * W; c.lineTo(x, yOf(x)); } c.lineTo(W, H); c.closePath(); c.clip();
    let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#F4EEDC'); g.addColorStop(0.5, '#C8C0CC'); g.addColorStop(1, '#5E5476'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { const x0 = i * bw, y0 = yOf(x0 + bw / 2); rdArch(c, x0 + bw * 0.2, x0 + bw * 0.8, y0 + 1.75, H + 1); c.fill(); rdArch(c, x0 + bw * 0.28, x0 + bw * 0.72, y0 + 0.4, y0 + 1.25); c.fill(); }
    c.globalCompositeOperation = 'source-over'; c.strokeStyle = GOLD; c.lineWidth = 0.08; c.beginPath(); for (let i = 0; i <= 32; i++) { const x = i / 32 * W; if (i) c.lineTo(x, yOf(x) + 1.5); else c.moveTo(x, yOf(x) + 1.5); } c.stroke();
    c.strokeStyle = 'rgba(255,250,236,.55)'; c.lineWidth = 0.05; for (let i = 0; i < n; i++) { const x0 = i * bw, y0 = yOf(x0 + bw / 2); rdArch(c, x0 + bw * 0.2, x0 + bw * 0.8, y0 + 1.75, H + 1); c.stroke(); }
    c.globalCompositeOperation = 'source-atop'; g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(30,20,50,.3)'); c.fillStyle = g; c.fillRect(0, 0, W, H); g = c.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, 'rgba(40,30,70,0)'); g.addColorStop(1, 'rgba(40,30,70,.9)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
  // a hall wall (10 x 12): two ivory piers with coral banners and candelabra, between them an ENORMOUS CLOSED EYE in a plum panel under
  // a gold pointed arch (the Funeral of Tomorrow's hall: its walls are its eyes)
  function pHallWall(c, v) { const W = 10, H = 12, R = rnd(600 + v);
    let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2A1E3A'); g.addColorStop(1, '#171222'); c.fillStyle = g; ptArch(c, 1.3, 8.7, 0.9, H); c.fill();
    c.strokeStyle = 'rgba(90,64,110,.35)'; c.lineWidth = 0.03; for (let i = 0; i < 26; i++) { let x = 1.6 + R() * 6.8, y = 2 + R() * 9; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - 0.5) * 1.2; y += (R() - 0.5) * 1.2; c.lineTo(x, y); } c.stroke(); }
    // the eye: a vast lid, a gold lash line, the lashes hanging
    const ex = 5, ey = 5.6, ew = 3.2; blob(c, ex, ey, ew * 1.5, '#B07AB0', 0.22); g = c.createRadialGradient(ex - 0.6, ey - 1.1, 0.3, ex, ey, ew * 1.1); g.addColorStop(0, '#A07AB0'); g.addColorStop(0.55, '#6A4880'); g.addColorStop(1, '#2E2040'); c.fillStyle = g; c.beginPath(); c.ellipse(ex, ey, ew, ew * 0.62, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(230,204,142,.55)'; c.lineWidth = 0.07; c.stroke();
    c.strokeStyle = 'rgba(214,180,226,.5)'; c.lineWidth = 0.05; for (let k = 1; k < 4; k++) { c.beginPath(); c.ellipse(ex, ey - 0.15 * k, ew * (1 - k * 0.12), ew * 0.62 * (1 - k * 0.2), 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    blob(c, ex, ey + 0.7, ew * 0.9, '#E6CC8E', 0.18); c.strokeStyle = GOLD_HI; c.lineWidth = 0.17; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex - ew * 0.96, ey + 0.2); c.quadraticCurveTo(ex, ey + 1.25, ex + ew * 0.96, ey + 0.2); c.stroke();
    c.lineWidth = 0.08; for (let i = 1; i < 16; i++) { const t = i / 16, x = ex - ew * 0.96 + t * ew * 1.92, y = ey + 0.2 + 4 * t * (1 - t) * 0.525; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (t - 0.5) * 0.3, y + 0.35, x + (t - 0.5) * 0.55, y + 0.62); c.stroke(); }
    c.strokeStyle = GOLD; c.lineWidth = 0.16; ptArch(c, 1.3, 8.7, 0.9, H); c.stroke(); c.strokeStyle = 'rgba(255,240,200,.6)'; c.lineWidth = 0.04; c.stroke();
    for (const x of [0.75, 9.25]) { g = c.createLinearGradient(x - 0.6, 0, x + 0.6, 0); g.addColorStop(0, '#FBF6E6'); g.addColorStop(0.6, '#CFC8B0'); g.addColorStop(1, '#7C7290'); c.fillStyle = g; c.fillRect(x - 0.6, 0.6, 1.2, H - 0.6); c.fillStyle = GOLD; c.fillRect(x - 0.68, 0.5, 1.36, 0.18); c.fillRect(x - 0.68, H - 0.5, 1.36, 0.14);
      // a coral banner on the pier, the constellation sewn in gold
      g = c.createLinearGradient(x - 0.45, 0, x + 0.45, 0); g.addColorStop(0, '#F0A09C'); g.addColorStop(0.5, CORAL); g.addColorStop(1, '#9C5552'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 0.45, 1.6); c.lineTo(x + 0.45, 1.6); c.lineTo(x + 0.45, 5.6); c.lineTo(x, 5.1); c.lineTo(x - 0.45, 5.6); c.closePath(); c.fill(); c.fillStyle = GOLD; c.fillRect(x - 0.55, 1.5, 1.1, 0.1);
      const P = constelPts(); for (const p of P) star4(c, x + p[0] * 0.22, 3.1 + p[1] * 0.5, 0.12 * p[2], GOLD_HI, null);
      // a candelabrum at its foot
      c.fillStyle = GOLD; c.fillRect(x - 0.04, H - 2.4, 0.08, 1.9); c.fillRect(x - 0.32, H - 0.55, 0.64, 0.08); c.beginPath(); c.moveTo(x - 0.4, H - 2.3); c.quadraticCurveTo(x, H - 1.9, x + 0.4, H - 2.3); c.lineWidth = 0.06; c.strokeStyle = GOLD; c.stroke();
      for (const dx of [-0.4, 0, 0.4]) { c.fillStyle = '#EFE7D0'; c.fillRect(x + dx - 0.06, H - 2.75 - (dx ? 0 : 0.15), 0.12, 0.42); blob(c, x + dx, H - 2.88 - (dx ? 0 : 0.15), 0.3, '#FFD79A', 0.85); } }
    g = c.createLinearGradient(0, H * 0.7, 0, H); g.addColorStop(0, 'rgba(23,18,34,0)'); g.addColorStop(1, 'rgba(23,18,34,.55)'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
  // (the candle flames of a hall wall, tiles from its picture's top-left: the GPU lights them)
  const HALL_FLAMES = (() => { const o = []; for (const x of [0.75, 9.25]) for (const dx of [-0.4, 0, 0.4]) o.push([x + dx, 12 - 2.88 - (dx ? 0 : 0.15)]); return o; })();
  const PIC = { rib: (P, v, h, dim) => keep(`rib|${v}|${h}|${P}|${dim}`, h * 0.66, h, P, dim, c => pRib(c, h, v)), district: (P, v, _, dim) => keep(`district|${v}|${P}|${dim}`, 9, 8, P, dim, c => pDistrict(c, v)), inv: (P, v, _, dim) => keep(`inv|${P}|${dim}`, 10, 4.6, P, dim, pInv),
    stair: (P, v, _, dim) => keep(`stair|${P}|${dim}`, 7, 6.2, P, dim, pStair), eye: (P, v, _, dim) => keep(`eye|${v}|${P}|${dim}`, 3, 3, P, dim, c => pEye(c, v / 3)), pearl: (P, v, _, dim) => keep(`pearl|${P}|${dim}`, 6, 6.4, P, dim, pPearl), const: (P, v, _, dim) => keep(`const|${P}|${dim}`, 5, 2.6, P, dim, pConst),
    arcade: (P, v, _, dim) => keep(`arcade|${P}|${dim}`, 14, 3.4, P, dim, pArcade), world: (P, v, _, dim) => keep(`world|${v}|${P}|${dim}`, 4, 4, P, dim, c => pWorld(c, WORLDS[v % 6], v >= 6)), grass: (P) => keep(`grass|${P}`, 2.6, 3, P, 0, pGrass), entrance: (P, v, _, dim) => keep(`entrance|${P}|${dim}`, 16, 13, P, dim, pEntrance),
    ruin: (P, v, _, dim) => keep(`ruin|${v}|${P}|${dim}`, 12, 10, P, dim, c => pRuin(c, v)), spire: (P, v, _, dim) => keep(`spire|${v}|${P}|${dim}`, v ? 1.6 : 3, v ? 5 : 12, P, dim, c => pSpire(c, v)), colon: (P, v, _, dim) => keep(`colon|${P}|${dim}`, 16, 5, P, dim, pColon), hallwall: (P, v, _, dim) => keep(`hallwall|${v}|${P}|${dim}`, 10, 12, P, dim, c => pHallWall(c, v)) };
  const LADDER = [8, 12, 16, 22, 30, 40, 54];
  const pP = want => LADDER.find(q => q >= want) || LADDER[LADDER.length - 1];
  // lay a picture with its middle at (X, Y), s px per tile of it, turned by quarter turns, flipped
  function lay(c, s, X, Y, px, rot, flip, a) { if (!s) return; const k = px / s.P; c.save(); c.imageSmoothingEnabled = true;   /* v490 WV: a softened picture is drawn smoothed up */ c.translate(X, Y); if (rot) c.rotate(rot * Math.PI / 2); if (flip) c.scale(-1, 1); if (a != null) c.globalAlpha *= a; c.drawImage(s.cv, -s.cv.width * k / 2, -s.cv.height * k / 2, s.cv.width * k, s.cv.height * k); c.restore(); STATS.items++; }

  /* ---- (v484 XE takeover) THE THREE MAJOR VIEWS, authored where the camera goes (map tiles; each group has an anchor A: an item at
     offset (x, y) from A is seen there when the camera stands on A, and slides by f of the camera's moves: f < 1 is far) ----
     coffincity, stage 0: under the gallery the four districts at full size hang over the abyss, each below its window and turning
       with the model (its quarter turns), the entrance (the split egg mountain, the golden path) far below the way in;
     orrery: the six dead worlds huge beyond the ring (they orbit once the circuit closes), a colonnade ring round the observatory;
     funeral: the hall's walls of enormous closed eyes behind the hall, coral banners and candelabra along both its edges, the
       birth chamber's ribs standing round the court, the black pearl far beyond it. Candles are lit by the GPU (FLAMES). */
  function pStand(c) { const x = 0.8; c.fillStyle = GOLD; c.fillRect(x - 0.05, 0.4, 0.1, 5.4); c.fillRect(x - 0.62, 0.55, 1.24, 0.1); c.beginPath(); c.arc(x, 0.38, 0.1, 0, TAU); c.fill();
    let g = c.createLinearGradient(x - 0.55, 0, x + 0.55, 0); g.addColorStop(0, '#F4A8A2'); g.addColorStop(0.5, CORAL); g.addColorStop(1, '#8E4C4A'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 0.55, 0.65); c.lineTo(x + 0.55, 0.65); c.lineTo(x + 0.55, 3.5); c.lineTo(x, 3.1); c.lineTo(x - 0.55, 3.5); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(80,30,40,.3)'; c.lineWidth = 0.03; for (const q of [-0.3, 0, 0.3]) { c.beginPath(); c.moveTo(x + q, 0.7); c.lineTo(x + q * 1.05, 3.3); c.stroke(); } for (const p of constelPts()) star4(c, x + p[0] * 0.25, 1.9 + p[1] * 0.55, 0.13 * p[2], GOLD_HI, null);
    c.strokeStyle = GOLD; c.lineWidth = 0.07; c.beginPath(); c.moveTo(x - 0.5, 4.3); c.quadraticCurveTo(x, 4.75, x + 0.5, 4.3); c.stroke(); c.fillStyle = GOLD; c.beginPath(); c.moveTo(x - 0.4, 5.95); c.lineTo(x + 0.4, 5.95); c.lineTo(x + 0.12, 5.6); c.lineTo(x - 0.12, 5.6); c.closePath(); c.fill();
    for (const dx of [-0.5, 0, 0.5]) { c.fillStyle = '#EFE7D0'; c.fillRect(x + dx - 0.06, 3.9 - (dx ? 0 : 0.2), 0.12, 0.42); blob(c, x + dx, 3.78 - (dx ? 0 : 0.2), 0.32, '#FFD79A', 0.9); } }
  const STAND_FLAMES = [[0.3, 3.78], [0.8, 3.58], [1.3, 3.78]];
  PIC.stand = (P, v, _, dim) => keep(`stand|${P}|${dim}`, 1.6, 6, P, dim, pStand);
  /* ---- (v485 YE) THE ELEMENTAL DUNGEONS' FAR VIEWS: the same scenery language, re-coloured and re-mixed per element ----
     cathlight  the Radiant Nave hangs in a bright rose-gold haze: banks of lit cloud far below, great SUN-DISC ROSE WINDOWS (gold rays,
                rose glass, a white-gold heart) standing in the haze, the ivory colonnade ring, ivory ribs; rising pale shafts (XE-FX 1001)
     cathdark   the Eclipsed Crypt: near-black plum, violet stars; ECLIPSED ROUND WINDOWS (a black disc across a violet corona) in shadowed
                arcades and dark ribs, banks of ink-dark cloud drifting with violet edges
     cathstorm  the Storm Belfry: slate storm clouds far below lit faintly from beneath, BROKEN SPIRES with copper lightning rods, and
                SILENT SHEET LIGHTNING moving inside the clouds (YE-FX 1004; none under reduced motion, softer and rarer with fewer effects) */
  // a picture multiplied by a colour (its own alpha kept): the rift's ivory scenery darkened into the crypt or the storm
  function mulTint(c, col) { const cv = c.canvas; if (!cv) return; const cp = mkc(cv.width, cv.height); cp.getContext('2d').drawImage(cv, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'destination-in'; c.drawImage(cp, 0, 0); c.restore(); cp.width = cp.height = 1; }
  // a sun-disc rose window (6 x 6): a halo, a gold rim, sixteen gold mullions between rose-glass petals, a white-gold heart, rays past the rim
  function pSunWin(c) { const cx = 3, cy = 3, R = 2.05; blob(c, cx, cy, 3, '#FFD8EC', 0.55); blob(c, cx, cy, 2.2, '#FFF4E0', 0.5);
    c.strokeStyle = 'rgba(242,216,142,.8)'; c.lineCap = 'round'; for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, r1 = R * (i % 2 ? 1.22 : 1.42); c.lineWidth = i % 2 ? 0.03 : 0.055; c.beginPath(); c.moveTo(cx + Math.cos(a) * R * 1.04, cy + Math.sin(a) * R * 1.04); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.stroke(); }
    let g = c.createRadialGradient(cx, cy, 0.1, cx, cy, R); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.25, '#FFE6F2'); g.addColorStop(0.7, '#F49AC8'); g.addColorStop(1, '#C2508F'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
    c.strokeStyle = '#E8C878'; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; c.lineWidth = 0.05; c.beginPath(); c.moveTo(cx + Math.cos(a) * R * 0.34, cy + Math.sin(a) * R * 0.34); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke(); }
    c.lineWidth = 0.045; for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; c.beginPath(); c.arc(cx + Math.cos(a) * R * 0.72, cy + Math.sin(a) * R * 0.72, R * 0.14, 0, TAU); c.stroke(); }
    for (const [r, w, col] of [[R * 0.34, 0.06, '#E8C878'], [R * 0.56, 0.035, '#E8C878'], [R, 0.16, '#C9A45C'], [R * 1.04, 0.05, '#FFF2D0']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); }
    blob(c, cx, cy, R * 0.5, '#FFFFFF', 0.85); star4(c, cx, cy, R * 0.3, '#FFFFFF', '#FFF6E8'); }
  // an eclipsed round window (6 x 6): a ring of black-violet stone and silver tracery, a violet corona breaking round a black disc
  function pEclWin(c, v) { const cx = 3, cy = 3, R = 2.05, ox = v ? 0.32 : 0.06, oy = v ? -0.14 : -0.03; blob(c, cx, cy, 2.9, '#6A52B8', 0.32);
    c.fillStyle = '#100B1E'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU + Math.sin(i * 7.3) * 0.08, r1 = R * (0.82 + 0.14 * Math.abs(Math.sin(i * 3.1))); c.strokeStyle = `rgba(${150 + (i % 3) * 30},${130 + (i % 3) * 20},240,.45)`; c.lineWidth = 0.05 + 0.04 * (i % 2); c.beginPath(); c.moveTo(cx + ox + Math.cos(a) * R * 0.66, cy + oy + Math.sin(a) * R * 0.66); c.lineTo(cx + ox + Math.cos(a) * r1, cy + oy + Math.sin(a) * r1); c.stroke(); }
      blob(c, cx + ox, cy + oy, R * 0.86, '#B8A4FF', 0.55); c.restore();
    c.fillStyle = '#05030A'; c.beginPath(); c.arc(cx + ox, cy + oy, R * 0.64, 0, TAU); c.fill(); c.strokeStyle = 'rgba(228,218,255,.8)'; c.lineWidth = 0.035; c.beginPath(); c.arc(cx + ox, cy + oy, R * 0.645, Math.PI * 0.9, Math.PI * 1.55); c.stroke();
    for (const [r, w, col] of [[R, 0.24, '#2A2140'], [R, 0.05, '#B9A8E6'], [R * 1.1, 0.04, '#6A5C90']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); }
    c.fillStyle = '#B9A8E6'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.arc(cx + Math.cos(a) * R * 1.0, cy + Math.sin(a) * R * 1.0, 0.07, 0, TAU); c.fill(); } }
  // a bank of cloud (14 x 5): v 0 rose and ivory lit from above (the nave), 1 ink with violet edges (the crypt), 2 storm slate (the belfry)
  function pCloud(c, v) { const C = [['#FFE6F0', '#C88AAE', '#FFFFFF'], ['#2A2048', '#07050E', '#8E78D8'], ['#7486A6', '#121824', '#DCE6FF']][v % 3]; cumulus(c, 7, 3.0, 13, 3.4, C[0], C[1], C[2], 91 + v * 7, v === 1 ? 0.9 : 1);
    if (v === 2) { for (let i = 0; i < 5; i++) blob(c, 2 + i * 2.5, 4.2, 1.6, '#0A0E16', 0.45, 0.5); blob(c, 4.5, 3.2, 1.6, '#FFE79A', 0.1, 0.6); blob(c, 9.6, 2.8, 1.2, '#C8D8FF', 0.14, 0.6); } }
  // a broken spire with a lightning rod (3 x 12; v 1 an intact needle): slate, gold-lit lancets, copper bands, the rod and its coil on top
  function pBSpire(c, v) { const W = 3, H = 12, cx = W / 2, bw = v ? 1.2 : 1.9, top = v ? 2.6 : 4.4;
    const stone = (x0, x1) => { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#7A8498'); g.addColorStop(0.35, '#3E4656'); g.addColorStop(1, '#141820'); return g; };
    c.fillStyle = stone(cx - bw / 2, cx + bw / 2); c.beginPath(); c.moveTo(cx - bw / 2, H); c.lineTo(cx - bw / 2, top + 0.6); if (v) { c.lineTo(cx, top - 1.6); c.lineTo(cx + bw / 2, top + 0.6); } else { c.lineTo(cx - bw * 0.3, top + 0.1); c.lineTo(cx - bw * 0.12, top + 0.5); c.lineTo(cx + bw * 0.05, top - 0.3); c.lineTo(cx + bw * 0.22, top + 0.35); c.lineTo(cx + bw / 2, top + 0.05); } c.lineTo(cx + bw / 2, H); c.closePath(); c.fill();
    for (let k = 0; k < 3; k++) { const wy = top + 1.6 + k * 2.4, ww = bw * 0.24; blob(c, cx, wy + 0.5, ww * 2.6, '#FFD447', 0.35); c.fillStyle = k === 1 ? '#3A3010' : '#FFE79A'; ptArch(c, cx - ww / 2, cx + ww / 2, wy, wy + 1.1); c.fill(); }
    c.fillStyle = '#C8743E'; for (const y of [top + 1.1, H - 2.2, H - 0.5]) c.fillRect(cx - bw / 2 - 0.06, y, bw + 0.12, 0.12);
    const rt = top - (v ? 3.2 : 2.6), rb = v ? top - 1.4 : top + 0.2; c.strokeStyle = '#D8A060'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(cx, rb); c.lineTo(cx, rt); c.stroke();
    c.strokeStyle = '#C8743E'; c.lineWidth = 0.05; for (let i = 0; i < 6; i++) { const y = rb - 0.25 - i * 0.2; c.beginPath(); c.ellipse(cx, y, 0.2, 0.06, 0, 0, TAU); c.stroke(); }
    c.strokeStyle = '#FFD447'; c.lineWidth = 0.05; for (const d of [-1, 0, 1]) { c.beginPath(); c.moveTo(cx, rt + 0.1); c.lineTo(cx + d * 0.22, rt - 0.3 + Math.abs(d) * 0.1); c.stroke(); } blob(c, cx, rt - 0.1, 0.5, '#FFE79A', 0.7); }
  const HZ_L = { cathlight: ['#6A4460', '#8A5A7C', '#D8A8C4'], cathdark: ['#05030A', '#100A1E', '#2A2048'], cathstorm: ['#0A0E16', '#161E2C', '#34425A'] };
  PIC.sunwin = (P, v, _, dim) => keep(`sunwin|${P}|${dim}`, 6, 6, P, dim * 0.4, pSunWin, HZ_L.cathlight);
  PIC.eclwin = (P, v, _, dim) => keep(`eclwin|${v}|${P}|${dim}`, 6, 6, P, dim * 0.5, c => pEclWin(c, v), HZ_L.cathdark);
  PIC.cloud = (P, v, _, dim) => keep(`cloud|${v}|${P}|${dim}`, 14, 5, P, v === 0 ? dim * 0.35 : dim * 0.6, c => pCloud(c, v), HZ_L[['cathlight', 'cathdark', 'cathstorm'][v % 3]]);
  PIC.bspire = (P, v, _, dim) => keep(`bspire|${v}|${P}|${dim}`, 3, 12, P, dim * 0.8, c => pBSpire(c, v), HZ_L.cathstorm);
  PIC.darcade = (P, v, _, dim) => keep(`darcade|${P}|${dim}`, 14, 3.4, P, dim, c => { pArcade(c); mulTint(c, '#5A4A88'); }, HZ_L.cathdark);
  PIC.lcolon = (P, v, _, dim) => keep(`lcolon|${P}|${dim}`, 16, 5, P, dim * 0.4, c => { pColon(c); mulTint(c, '#FFE8F0'); }, HZ_L.cathlight);
  PIC.ruinS = (P, v, _, dim) => keep(`ruinS|${v}|${P}|${dim}`, 12, 10, P, dim, c => { pRuin(c, v); mulTint(c, '#7E8EA8'); }, HZ_L.cathstorm);
  const RIBT = { cathdark: '#4E4272', cathstorm: '#7A8498', cathlight: '#FFF0F4' };   // (the ribs re-coloured per element)
  PIC.ribT = (P, v, h, dim, land) => keep(`ribT|${land}|${v}|${h}|${P}|${dim}`, h * 0.66, h, P, land === 'cathlight' ? dim * 0.4 : dim, c => { pRib(c, h, v); mulTint(c, RIBT[land] || '#FFFFFF'); }, HZ_L[land]);
  const FLAMES = [];   // [x, y, r] screen px of the candles laid this frame (their light is laid in the ground pass)
  const ANCH = {
    coffincity: st => !isCoffin(st) ? null : { A: [21, 12], items: [['district', 0, -8.4, 10, 1.1, 0.6, 'NW'], ['district', 1, -2.4, 11, 1.1, 0.6, 'NE'], ['district', 3, 3.6, 11, 1.1, 0.6, 'SE'], ['district', 2, 9.6, 10, 1.1, 0.6, 'SW'], ['entrance', 0, 0.5, 12, 0.66, 0.5]] },
    orrery: () => { const it = [['colon', 0, -10, -13, 1.2, 0.55], ['colon', 0, 10, -13, 1.2, 0.55, 0, 1], ['colon', 0, -13, 4, 1.1, 0.55], ['colon', 0, 13, 4, 1.1, 0.55, 0, 1], ['colon', 0, 0, 19, 1.3, 0.55]];
      WORLDS.forEach((w, i) => { const a = -Math.PI / 2 + (i + 0.5) / 6 * TAU + ORB; it.push(['gworld', i, Math.cos(a) * 10.5, Math.sin(a) * 13 - 1, 3.6 + (i % 3) * 0.5, 0.42]); }); return { A: [23.5, 26.5], items: it }; },
    funeral: () => { const it = [['pearl', 0, 0, -21, 2.1, 0.45], ['rib', 0, -14, -4, 17, 0.6], ['rib', 1, 14, -4, 17, 0.6, 0, 1], ['rib', 2, -16, 8, 15, 0.6], ['rib', 3, 16, 8, 15, 0.6, 0, 1], ['rib', 4, -13, 19, 13, 0.6], ['rib', 5, 13, 19, 13, 0.6, 0, 1],
        ['hallwall', 0, -12, -11, 0.75, 1], ['hallwall', 1, 12, -11, 0.75, 1, 0, 1], ['hallwall', 0, -17, -1, 0.75, 1], ['hallwall', 1, 17, -1, 0.75, 1, 0, 1], ['hallwall', 0, -16.5, 10, 0.75, 1], ['hallwall', 1, 16.5, 10, 0.75, 1, 0, 1],
        ['hallwall', 0, -8.6, 31, 0.85, 0.9], ['hallwall', 1, 8.6, 35, 0.85, 0.9, 0, 1], ['hallwall', 0, -8.6, 40, 0.85, 0.9], ['hallwall', 1, 8.6, 44, 0.85, 0.9, 0, 1]];
      for (const y of [28, 34, 40]) it.push(['stand', 0, -5.2, y, 1, 1]); for (const y of [25, 31, 37]) it.push(['stand', 0, 5.2, y, 1, 1]); return { A: [19.5, 18.5], items: it }; } };
  // items: [picture, variant, x, y (offset from A: the picture's middle; 'stand' / 'hallwall' / 'rib': its foot), size, f, district, flip]
  function anchored(c, V, camX, camY) { const fn = ANCH[V.land]; if (!fn || (HAS_W && window.__CATHSKY_ANCH === 0)) return; const G = fn(V.stage); if (!G) return; const W = V.W, H = V.H, T = V.T, k = V.k || 1, t = V.t, A = G.A;
    let mod = null; try { const L = HAS_W && window.CATH_PROPS && window.CATH_PROPS.L; mod = L && L.self && L.self.mod; } catch (e) {}
    for (const it of G.items) { BLD = lbF(it[5]);   /* v490 WV: an authored view's item by its slide (f 1: on the floor's plane, sharp) */ const [name, v, dx, dy, size, f, dd, flip] = it, sx = dx - (camX - A[0]) * f, sy = dy - (camY - A[1]) * f, X = W / 2 + sx * T, Y = H / 2 + sy * T, dim = name === 'entrance' ? 0.15 : f >= 1 ? 0.12 : clamp(1.05 - f, 0.2, 0.62);
      if (name === 'gworld') { const r = size * T, id = WORLDS[v]; if (X < -r * 1.6 || X > W + r * 1.6 || Y < -r * 1.6 || Y > H + r * 1.6) continue; c.save(); c.strokeStyle = 'rgba(230,204,142,.16)'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.ellipse(X, Y, r * 1.5, r * 0.42, -0.25 + v * 0.3, 0, TAU); c.stroke(); c.restore();
        blob(c, X, Y, r * 1.6, (WCOL[id] || WCOL.maw)[0], 0.07 * (1 - EV.still)); if (!worldAt(c, id, X, Y, r, t, 0.25)) lay(c, PIC.world(pP(T * size * k * 0.6), EV.still > 0.5 ? v + 6 : v, 0, 0.25), X, Y, r / 1.7, 0, 0);
        { c.save(); c.beginPath(); c.arc(X, Y, r * 1.02, 0, TAU); c.clip(); const g2 = c.createRadialGradient(X - r * 0.45, Y - r * 0.5, r * 0.2, X - r * 0.1, Y - r * 0.1, r * 1.35); g2.addColorStop(0, 'rgba(10,6,22,0)'); g2.addColorStop(0.6, 'rgba(10,6,22,.25)'); g2.addColorStop(1, 'rgba(8,5,18,.78)'); c.fillStyle = g2; c.fillRect(X - r * 1.1, Y - r * 1.1, r * 2.2, r * 2.2); c.restore(); }   /* (its night side: a body, not a disc) */
        STATS.items++; continue; }
      const foot = name === 'stand' || name === 'hallwall' || name === 'rib', P = name === 'rib' ? PIC.rib(pP(T * k * 0.5), v, size, Math.round(dim * 20) / 20) : PIC[name](pP(T * size * k * (name === 'district' || name === 'entrance' ? 0.75 : 1)), v, 0, Math.round(dim * 20) / 20); if (!P) continue;
      const sc = name === 'rib' ? T : T * size, dw = P.w * sc, dh = P.h * sc, cy0 = foot ? Y - dh / 2 : Y; if (X + dw < 0 || X - dw > W || cy0 + dh < 0 || cy0 - dh > H) continue;
      const rot = name === 'district' && mod && mod.S && mod.S.ang && dd ? mod.S.ang[dd] || 0 : 0; lay(c, P, X, cy0, sc, rot, flip, name === 'rib' && V.land === 'funeral' ? 1 - EV.ribs * 0 : null);
      if (name === 'stand') for (const [fx, fy] of STAND_FLAMES) FLAMES.push(X - dw / 2 + fx * sc, cy0 - dh / 2 + fy * sc, sc * 0.5);
      else if (name === 'hallwall') for (const [fx, fy] of HALL_FLAMES) FLAMES.push((flip ? X + dw / 2 - fx * sc : X - dw / 2 + fx * sc), cy0 - dh / 2 + fy * sc, sc * 0.4); } }
  /* ======================= the lands ======================= */
  // (how far each depth is: f its share of the floor's speed (1: fixed in the world), dim how much of the void lies over it)
  const DEP = [{ f: 1, dim: 0.1 }, { f: 0.62, dim: 0.3 }, { f: 0.38, dim: 0.5 }, { f: 0.2, dim: 0.66 }];
  // items: [picture, variant, depth, x (tiles along per), y (tiles down rowH), size (a rib: its height in tiles; else its scale), quarter turns, flip]
  const LANDS = {
    coffincity: { gap: 'cathcof', old: 'cathdeep', L: 'cof', mode: 0, per: 46, rowH: 32, void: '#07050C', top: '#1C1634', haze: MINT, star: 0.5,
      items: [['const', 0, 3, 9, 5, 1.5], ['const', 0, 3, 32, 21, 1.5], ['district', 0, 3, 27, 9, 0.62, 2], ['district', 3, 3, 40, 27, 0.56, 1], ['inv', 0, 3, 15, 24, 0.9],
        ['rib', 0, 2, 5, 19, 21], ['rib', 1, 2, 33, 3, 18, 0, 1], ['district', 1, 2, 16, 9, 1.0, 1], ['district', 2, 2, 38, 18, 0.95, 3], ['stair', 0, 2, 24, 27, 1.15], ['eye', 0, 2, 25, 5, 1.3], ['eye', 0, 2, 3, 30, 1.1],
        ['rib', 2, 1, 18, 27, 13, 0, 1], ['district', 0, 1, 3, 6, 1.3, 2], ['district', 3, 1, 36, 12, 1.25, 0], ['eye', 0, 1, 12, 18, 1.6], ['district', 2, 1, 26, 22, 1.1, 1]] },
    orrery: { gap: 'cathorr', old: 'cathdeep', L: 'orr', mode: 1, per: 50, rowH: 34, void: '#05040B', top: '#141028', haze: '#B8A8F0', star: 1,
      items: [['const', 0, 3, 12, 6, 1.6], ['const', 0, 3, 37, 24, 1.6], ['world', 0, 3, 6, 20, 2.3], ['world', 1, 3, 22, 8, 3.2], ['world', 2, 3, 40, 12, 2.0], ['world', 3, 3, 31, 27, 2.8], ['world', 4, 3, 46, 30, 1.7], ['world', 5, 3, 14, 30, 1.9],
        ['arcade', 0, 2, 12, 15, 1.5], ['arcade', 0, 2, 38, 3, 1.4, 0, 1], ['rib', 3, 2, 28, 18, 17], ['stair', 0, 2, 44, 21, 0.9],
        ['rib', 4, 1, 3, 4, 12, 0, 1], ['arcade', 0, 1, 30, 30, 2.0], ['eye', 0, 1, 20, 22, 1.3]] },
    funeral: { gap: 'cathfun', old: 'cathdeep', L: 'fun', mode: 2, per: 44, rowH: 30, void: '#060409', top: '#1E1228', haze: CORAL, star: 0.35,
      items: [['const', 0, 3, 22, 4, 1.6], ['pearl', 0, 3, 22, 12, 1.5], ['const', 0, 3, 3, 22, 1.4],
        ['rib', 0, 2, 9, 9, 19], ['rib', 1, 2, 35, 9, 19, 0, 1], ['rib', 2, 2, 15, 14, 14], ['rib', 3, 2, 29, 14, 14, 0, 1], ['eye', 0, 2, 4, 5, 1.5], ['eye', 0, 2, 40, 6, 1.5], ['stair', 0, 2, 37, 25, 1.0], ['eye', 0, 2, 22, 26, 1.2],
        ['rib', 4, 1, 2, 24, 13], ['rib', 5, 1, 42, 22, 13, 0, 1], ['eye', 0, 1, 12, 27, 1.9], ['eye', 0, 1, 31, 3, 1.8], ['district', 1, 1, 22, 20, 0.9, 2]] },
    // (v485 YE) the three elemental dungeons (blooms: the void tile's own clouds [colour, alpha, count])
    cathlight: { gap: 'cathlit', old: 'cathdeep', L: 'lit', mode: 0, per: 46, rowH: 32, void: '#5A3852', top: '#F6D2E2', haze: '#FFC8E0', star: 0.15, blooms: [['#FFD2E8', 0.16, 7], ['#FFF0D8', 0.14, 5], ['#8A4A74', 0.2, 3]],
      items: [['cloud', 0, 3, 8, 26, 1.4], ['cloud', 0, 3, 30, 10, 1.3], ['cloud', 0, 3, 40, 28, 1.2], ['sunwin', 0, 3, 22, 4, 1.5], ['sunwin', 0, 3, 4, 16, 1.1], ['const', 0, 3, 36, 18, 1.5],
        ['lcolon', 0, 2, 14, 13, 1.2], ['lcolon', 0, 2, 38, 1, 1.1, 0, 1], ['sunwin', 0, 2, 30, 22, 1.0], ['cloud', 0, 2, 20, 28, 1.0], ['rib', 0, 2, 4, 30, 16], ['rib', 1, 2, 42, 12, 16, 0, 1],
        ['cloud', 0, 1, 2, 10, 0.9], ['cloud', 0, 1, 26, 18, 0.85], ['sunwin', 0, 1, 16, 2, 0.75], ['cloud', 0, 1, 38, 4, 0.8], ['sunwin', 0, 1, 40, 24, 0.7], ['cloud', 0, 2, 4, 20, 1.0], ['cloud', 0, 2, 34, 12, 0.9], ['sunwin', 0, 2, 10, 26, 0.9]] },
    cathdark: { gap: 'cathdrk', old: 'cathdeep', L: 'drk', mode: 1, per: 44, rowH: 30, void: '#05030A', top: '#120C22', haze: '#8A70D8', star: 1.2, blooms: [['#3B2F63', 0.26, 6], ['#9C88D6', 0.05, 3], ['#000000', 0.3, 3]],
      items: [['const', 0, 3, 10, 6, 1.4], ['eclwin', 0, 3, 28, 7, 1.6], ['eclwin', 1, 3, 6, 23, 1.2], ['cloud', 1, 3, 38, 24, 1.3], ['cloud', 1, 3, 16, 16, 1.1],
        ['darcade', 0, 2, 14, 12, 1.5], ['darcade', 0, 2, 38, 2, 1.3, 0, 1], ['rib', 2, 2, 30, 18, 17], ['rib', 3, 2, 4, 4, 15, 0, 1], ['eclwin', 1, 2, 36, 26, 1.0], ['cloud', 1, 2, 22, 26, 1.0],
        ['rib', 4, 1, 20, 24, 12, 0, 1], ['eclwin', 0, 1, 8, 14, 0.8], ['cloud', 1, 1, 32, 8, 0.9], ['eclwin', 1, 1, 38, 20, 0.7], ['cloud', 1, 1, 12, 26, 0.85], ['eclwin', 0, 2, 20, 4, 1.1], ['cloud', 1, 2, 4, 14, 0.9]] },
    cathstorm: { gap: 'cathstm', old: 'cathdeep', L: 'stm', mode: 0, storm: true, per: 44, rowH: 30, void: '#070A10', top: '#1C2434', haze: '#8CA4D0', star: 0.12, blooms: [['#2A3448', 0.3, 7], ['#8CA4D0', 0.05, 3], ['#000000', 0.25, 3]],
      items: [['cloud', 2, 3, 8, 6, 1.5], ['cloud', 2, 3, 30, 14, 1.6], ['cloud', 2, 3, 16, 26, 1.4], ['cloud', 2, 3, 40, 28, 1.3], ['bspire', 0, 3, 22, 6, 1.3], ['bspire', 1, 3, 4, 18, 1.1],
        ['bspire', 0, 2, 14, 16, 1.2], ['bspire', 1, 2, 34, 4, 1.1, 0, 1], ['bspire', 0, 2, 40, 20, 1.0, 0, 1], ['cloud', 2, 2, 24, 22, 1.1], ['ruinS', 0, 2, 6, 28, 0.9],
        ['bspire', 1, 1, 10, 8, 1.0], ['bspire', 0, 1, 30, 26, 1.1, 0, 1], ['cloud', 2, 1, 20, 12, 0.9], ['cloud', 2, 1, 38, 6, 0.85], ['cloud', 2, 1, 6, 22, 0.9], ['bspire', 0, 1, 40, 16, 0.9], ['cloud', 2, 2, 30, 2, 1.0]] } };
  const LAND_OF = {}; for (const k in LANDS) LAND_OF[LANDS[k].gap] = k;
  // the void's own tile (N tiles square, wrapping): near-black, faint blooms far below, pale specks
  function voidTile(land, P) { const b0 = BLD; BLD = 2; BWRAP = true; try { return voidTile0(land, P); } finally { BLD = b0; BWRAP = false; } }   /* v490 WV: the void's tile softened (seamless) */
  function voidTile0(land, P) { const L = LANDS[land]; return keep(`void|${land}|${P}`, 10, 10, P, 0, c => { const R = rnd(land.length * 977 + 11), S = 10; c.fillStyle = L.void; c.fillRect(0, 0, S, S);
    const wrap = f => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) f(ox, oy); };
    if (L.blooms) { for (const [col, a, n] of L.blooms) for (let i = 0; i < n; i++) { const x = R() * S, y = R() * S, r = 1.4 + R() * 3.2, a2 = a * (0.6 + R() * 0.6), sy = 0.55 + R() * 0.2; wrap((ox, oy) => blob(c, x + ox, y + oy, r, col, a2, sy)); } }   // (v485 YE: each element's own depths)
    else for (let i = 0; i < 9; i++) { const x = R() * S, y = R() * S, r = 1.6 + R() * 3, col = i % 3 ? L.haze : '#3A2D52', a = i % 3 ? 0.05 : 0.22; wrap((ox, oy) => blob(c, x + ox, y + oy, r, col, a)); }
    for (let i = 0; i < Math.round(60 * L.star) + 14; i++) { c.fillStyle = i % 5 ? `rgba(240,236,224,${0.12 + R() * 0.4})` : `rgba(156,240,222,${0.2 + R() * 0.45})`; const r = 0.018 + R() * 0.03; c.beginPath(); c.arc(R() * S, R() * S, r, 0, TAU); c.fill(); } }); }
  // an eye's opening at a time (0 shut .. 1 open): each window in its own slow turn; shut for good once the place is sealed
  const eyeOpen = (t, id) => { if (EV.still > 0.5) return 0; if (stillFx()) return md(id * 0.37, 1) > 0.5 ? 1 : 0; const u = md(t / 46 + id * 0.3137, 1); return ss(0.08, 0.3, u) * (1 - ss(0.62, 0.8, u)); };

  /* ======================= the view ======================= */
  let LIVE = null;
  function view(X, land) { const T = X.Tz(), L = LIVE; return { W: X.W(), H: X.H(), T, sx: X.sx, sy: X.sy, t: X.g ? X.g.t : now() / 1000, land, top: L ? L.top : X.me.y - 8, bot: L ? L.bot : X.me.y + 8, ax: L ? L.ax : X.me.x, ay: L ? L.ay : X.me.y, k: 1, stage: L ? L.stage : -1, ent: L ? L.ent : null }; }
  function vista(c, V, o) { o = o || {}; const L = LANDS[V.land]; if (!L) return; STATS.frames++;
    if (o.rn > 0) { const R = o.rects; c.save(); try { c.beginPath(); for (let i = 0; i < o.rn * 4; i += 4) c.rect(R[i], R[i + 1], R[i + 2] - R[i], R[i + 3] - R[i + 1]); c.clip(); vistaIn(c, V, o, L); } finally { c.restore(); } return; }
    vistaIn(c, V, o, L); }
  function worldAt(c, id, X, Y, r, t, dimK) { STATS.worlds++; const G = HAS_W && window.CATH_TRIALS_GL && window.CATH_TRIALS_GL.world; if (G && G.draw && !(HAS_W && window.__CATHSKY_W === 0)) { try { c.save(); c.globalAlpha *= 0.95; G.draw(c, id, X, Y, r, { t: EV.orbit > 0.02 && !stillFx() ? t : undefined, glow: EV.orbit * (1 - EV.still), dim: Math.max(dimK, EV.still), open: id === 'seed' ? EV.orbit : 0, giant: true, halo: false }); c.restore(); return true; } catch (e) { try { c.restore(); } catch (e2) {} } } return false; }
  /* ======================= v493 PX: THE ISLAND DUNGEONS' BACKDROP IN DEPTH LAYERS (parallax) =======================
     The user (iPhone, v491): "the background can use a proper parallaxing effect so it's properly juxtaposed to the foreground, rift
     2 and 3 done a good job of this. Just copy what they've done". What Rift 2 (20p3 vistaAnchored, v428 GA) and Rift 3 (20r3
     DUNE_SKY, v433 DS) do: the far view is LAID OUT OVER THE STAGE (a thing's place on the screen is its place minus the camera, a
     layout repeating every period so any stage is covered), built of separate depths painted ONCE into cached pictures (Rift 3: four
     ranges of dunes back to front, each hazier and softer the farther it is, then the things standing among them; Rift 2: the starry
     void, the floating isles, the moons, low mist), so the camera reveals the view instead of a screen-fixed filter sliding by. v491's
     ethereal backdrop (WV, 20zzk3e backdrop()) moved at 5..22 % of the floor's speed: it read as a filter. Here the same ethereal
     palette in SIX depths, each moving with the camera at its own share of the floor's speed (back to front):
       0 the wash (screen-fixed: the sky's colour only)  1 stars 0.16  2 the far veils 0.26  3 the great blooms 0.42
       4 far floating islets 0.58 (small, deep in haze, the most blurred) + the slow veils 0.62
       5 near floating islets 0.8 and cloud banks 0.92 (larger, clearer: they slide almost with the islands, under and beside them)
     The islets: abstract floating rocks in the land's matter (Light rose-pearl, Dark violet-ink, Thunder slate with gold), soft and
     blurred (no hard edge: the v490 lens blur), lights on their tops. lowFx: the stars, the far islets and the cloud banks left out
     (the wash, both veils, the blooms, the near islets stay); reduced motion: no idle drift or bob (the camera's parallax stays). Cost: pictures painted once per land and
     sharpness (~4 islets + 2 cloud banks + 3 tiles, a few ms, given back with the stage); a frame: 1 fill + 3 pattern fills + ~4
     blooms + ~4-10 pictures, clipped to the seen gaps. window.__PX493 = 0: v491's backdrop. */
  const PXP = {
    cathlight: { L: 'light', base: '#4E2E48', top: '#7A4E70', veil: [[242, 198, 220], [247, 217, 160]], va: [0.42, 0.24], stars: [255, 240, 248], bloom: [['#FFD8EC', 0.34], ['#FFE6B8', 0.22], ['#F4B6D8', 0.26]],
      body: ['#D2A6C2', '#8A5A80', '#5E3A58'], topc: '#F8E2EC', rim: '#FFF6FA', lamp: '#FFD8EC', HZ: ['#7A4E70', '#6E4666', '#5A3852'], cloud: 0 },
    cathdark: { L: 'dark', base: '#07050F', top: '#140E26', veil: [[96, 66, 176], [40, 26, 86]], va: [0.46, 0.34], stars: [214, 206, 240], bloom: [['#7A5ACC', 0.3], ['#B9A4FF', 0.16], ['#3B2A78', 0.34]],
      body: ['#54448C', '#2C2256', '#160F30'], topc: '#7462AE', rim: '#D6C8FF', lamp: '#B9A4FF', HZ: ['#140E26', '#100B20', '#07050F'], cloud: 1 },
    cathstorm: { L: 'storm', base: '#080B12', top: '#161E2E', veil: [[78, 96, 132], [38, 48, 70]], va: [0.56, 0.4], stars: [220, 228, 245], bloom: [['#E8C060', 0.14], ['#5A6E96', 0.24], ['#FFD447', 0.08]],
      body: ['#6E7E9C', '#3A4560', '#1C2436'], topc: '#94A2BE', rim: '#FFE79A', lamp: '#FFD447', HZ: ['#161E2E', '#121826', '#080B12'], cloud: 2 } };
  const PXD = { stars: 0.16, far: 0.26, bloom: 0.42, isleF: 0.58, mid: 0.62, isleN: 0.8, cloud: 0.92 };
  const PX_ON = () => !(HAS_W && window.__PX493 === 0);
  const pxh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  // a wrapping value-noise texture (as v491's veils: N px, `cells` across), each pixel's colour from fn(n1, n2)
  function pxNoise(N, cells, seed, fn) { const cv = mkc(N, N), g = cv.getContext('2d'); if (!g) return null; const im = g.createImageData(N, N), d = im.data;
    const lat = (c, i, j, o) => pxh(md(i, c), md(j, c), seed + o), sm = t => t * t * (3 - 2 * t);
    const vn = (x, y, c, o) => { const fx = x * c, fy = y * c, i = Math.floor(fx), j = Math.floor(fy), u = sm(fx - i), v = sm(fy - j); return lerp(lerp(lat(c, i, j, o), lat(c, i + 1, j, o), u), lerp(lat(c, i, j + 1, o), lat(c, i + 1, j + 1, o), u), v); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N, Y = y / N, n1 = vn(X, Y, cells, 1) * 0.55 + vn(X, Y, cells * 2, 2) * 0.28 + vn(X, Y, cells * 4, 3) * 0.17, n2 = vn(X, Y, cells, 7) * 0.6 + vn(X, Y, cells * 2, 8) * 0.4, r = fn(n1, n2), k = (y * N + x) * 4; d[k] = r[0]; d[k + 1] = r[1]; d[k + 2] = r[2]; d[k + 3] = r[3]; }
    g.putImageData(im, 0, 0); return cv; }
  const PXC = new Map();
  function pxTex(land) { let B = PXC.get(land); if (B) return B; const P = PXP[land], [c1, c2] = P.veil, [a1, a2] = P.va, t0 = now();
    const veil = (n1, n2, a) => { const k = ss(0.38, 0.82, n1), m = ss(0.3, 0.75, n2); return [lerp(c1[0], c2[0], m), lerp(c1[1], c2[1], m), lerp(c1[2], c2[2], m), Math.round(255 * a * k)]; };
    B = { far: pxNoise(64, 3, 11 + land.length, (n1, n2) => veil(n1, n2, a1)), mid: pxNoise(64, 4, 29 + land.length, (n1, n2) => veil(n1, 1 - n2, a2)),
      stars: pxNoise(64, 16, 53, (n1, n2) => { const v = pxh(Math.round(n1 * 977), Math.round(n2 * 613), 5), on = n1 > 0.74 && v > 0.82; return [P.stars[0], P.stars[1], P.stars[2], on ? Math.round(255 * (0.25 + 0.5 * (n1 - 0.74) * 4)) : 0]; }), blooms: [] };
    for (const [col, a] of P.bloom) { const cv = mkc(64, 64), g = cv.getContext('2d'); if (!g) continue; const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, rgbaS(col, a)); gr.addColorStop(0.45, rgbaS(col, a * 0.45)); gr.addColorStop(1, rgbaS(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); B.blooms.push(cv); }
    STATS.pxTexMs = Math.round((now() - t0) * 10) / 10; PXC.set(land, B); return B; }
  // a floating islet (8 x 6 tiles, its middle at (4, 3)): a lit lip, an underside of strata tapering to a point and fading into the
  // air, a few lights on its top; v: its shape
  function pIslet(c, land, v) { const P = PXP[land], R = rnd(700 + v * 31 + land.length * 7), cx = 4 + (R() - 0.5) * 0.4, ty = 1.7, rx = 3.35 - v * 0.2, ry = 0.55, N = 40;
    // the top: a rim wobbling round an ellipse; the underside: the deepest of a few hanging lobes (one main mass, smaller ones, a spur)
    const wob = []; for (let i = 0; i < 6; i++) wob.push([R() * TAU, 0.03 + R() * 0.05, 1 + Math.floor(R() * 4)]);
    const rim = a => 1 + wob.reduce((q, [p, am, f]) => q + am * Math.sin(a * f + p), 0);
    const lobes = [[0.45 + (R() - 0.5) * 0.2, 0.26, 3.9 - v * 0.35], [0.2 + R() * 0.15, 0.16, 1.5 + R() * 0.8], [0.7 + R() * 0.15, 0.15, 1.3 + R() * 0.9], [0.3 + R() * 0.45, 0.05, 1.4 + R() * 1.2]];
    const prof = u => { let d = 0.35 * Math.sin(u * Math.PI); for (const [m, w, dp] of lobes) d = Math.max(d, dp * Math.exp(-Math.pow((u - m) / w, 2)) * Math.pow(Math.sin(u * Math.PI), 0.6)); return d; };
    c.save(); c.beginPath(); for (let i = 0; i <= N; i++) { const a = Math.PI + i / N * Math.PI, r = rim(a); c.lineTo(cx + Math.cos(a) * rx * r, ty + Math.sin(a) * ry * r); }
    let deep = 0; for (let i = N; i >= 0; i--) { const u = i / N, a = u * Math.PI, d = prof(u) * (1 + (R() - 0.5) * 0.12); deep = Math.max(deep, d); c.lineTo(cx - Math.cos(a) * rx * rim(a), ty + 0.05 + d); } c.closePath();
    let g = c.createLinearGradient(0, ty - ry, 0, ty + deep); g.addColorStop(0, P.body[0]); g.addColorStop(0.3, P.body[1]); g.addColorStop(1, P.body[2]); c.fillStyle = g; c.fill(); c.clip();
    for (let i = 0; i < 6; i++) { const y = ty + 0.3 + i * 0.5 + (R() - 0.5) * 0.15; c.fillStyle = rgbaS(i % 2 ? P.rim : P.body[2], i % 2 ? 0.07 : 0.2); c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= 8; x += 0.5) c.lineTo(x, y + Math.sin(x * 1.3 + i) * 0.06); c.lineTo(8, y + 0.12); c.lineTo(0, y + 0.12); c.fill(); }
    g = c.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, rgbaS(P.rim, 0.18)); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, rgbaS(P.body[2], 0.4)); c.fillStyle = g; c.fillRect(0, 0, 8, 6);   // (lit from the left, as the islands' cliffs)
    g = c.createLinearGradient(0, ty + 0.4 + deep * 0.6, 0, ty + deep + 0.1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.75)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.fillRect(0, ty, 8, 6); c.globalCompositeOperation = 'source-over'; c.restore();   // (its points fading into the air)
    c.save(); c.beginPath(); for (let i = 0; i <= N * 2; i++) { const a = i / (N * 2) * TAU, r = rim(a); c.lineTo(cx + Math.cos(a) * rx * r, ty + Math.sin(a) * ry * r); } c.closePath(); g = c.createLinearGradient(0, ty - ry, 0, ty + ry); g.addColorStop(0, P.rim); g.addColorStop(0.45, P.topc); g.addColorStop(1, P.body[1]); c.fillStyle = g; c.fill(); c.restore();
    for (let i = 0; i < 3 + v; i++) { const a = R() * TAU, r = R() * 0.8; blob(c, cx + Math.cos(a) * rx * r * 0.8, ty - 0.1 + Math.sin(a) * ry * r * 0.6, 0.3, P.lamp, 0.8); }
    blob(c, cx, ty, rx * 1.1, P.lamp, 0.12, 0.35); }
  // the pictures of a land's depths, painted once per sharpness (the farther, the more blurred: v490's lens blur, keep())
  function pxPic(land, kind, v, P) { const b0 = BLD; BLD = kind === 'isleF' ? 3.0 : kind === 'isleN' ? 2.0 : 2.4; try {
      if (kind === 'cloud') return keep(`pxcloud|${land}|${v}|${P}`, 14, 6, P, 0, c => { c.translate(0, 0.6); pCloud(c, PXP[land].cloud); });
      return keep(`pxisle|${land}|${kind}|${v}|${P}`, 8, 6, P, kind === 'isleF' ? 0.55 : 0.28, c => pIslet(c, land, v), PXP[land].HZ); } finally { BLD = b0; } }
  const PXPAT = new WeakMap();
  function pxTiled(c, cv, W, H, size, ox, oy, a) { if (!cv || !(size > 4) || !(a > 0.004)) return; c.globalAlpha = a;
    let pt = PXPAT.get(cv); if (!pt || pt.c !== c) { let p = null; try { p = c.createPattern(cv, 'repeat'); } catch (e) {} pt = { c, p }; PXPAT.set(cv, pt); }
    if (pt.p) { const s = size / cv.width; c.save(); c.translate(ox, oy); c.scale(s, s); c.fillStyle = pt.p; c.fillRect(-ox / s, -oy / s, W / s, H / s); c.restore(); return; }
    const x0 = md(ox, size) - size, y0 = md(oy, size) - size; for (let x = x0; x < W; x += size) for (let y = y0; y < H; y += size) c.drawImage(cv, x, y, size, size); }
  // the layout of a depth over the stage: items (fx, fy in its period PX x PY tiles) seen where the camera reveals them; f: its share
  // of the floor's speed. (screen x = middle + (place - camera * f) * T: f 1 is anchored like the floor, as Rift 2 / 3's views)
  function pxEach(V, f, PX, PY, items, cb) { const W = V.W, H = V.H, T = V.T, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T, pw = PX * T, ph = PY * T;
    for (let i = 0; i < items.length; i++) { const it = items[i], x0 = md(W / 2 + (it[0] * PX - camX * f) * T + pw * 0.3, pw) - pw * 0.3, y0 = md(H / 2 + (it[1] * PY - camY * f) * T + ph * 0.3, ph) - ph * 0.3;
      for (const x of [x0, x0 - pw, x0 + pw]) for (const y of [y0, y0 - ph, y0 + ph]) if (x > -pw * 0.3 && x < W + pw * 0.3 && y > -ph * 0.3 && y < H + ph * 0.3) cb(x, y, it, i); } }
  // (fx, fy, scale (tiles of the picture's width), variant, phase): each depth its own scatter, so no two line up
  const PX_ISLE_F = [[0.08, 0.18, 3.4, 0], [0.47, 0.05, 2.6, 2], [0.71, 0.42, 3.2, 1], [0.27, 0.63, 2.4, 2], [0.88, 0.78, 3.0, 0], [0.55, 0.9, 2.2, 1], [0.36, 0.33, 2.0, 0]];
  const PX_ISLE_N = [[0.14, 0.4, 6.0, 1], [0.6, 0.16, 5.2, 0], [0.82, 0.66, 6.6, 2], [0.36, 0.88, 4.8, 1], [0.95, 0.3, 4.4, 0]];
  const PX_CLOUD = [[0.05, 0.55, 15, 0], [0.52, 0.3, 12, 1], [0.74, 0.92, 16, 0], [0.3, 0.08, 11, 1]];
  const PX_BLOOM = [[0.15, 0.2, 8, 0], [0.55, 0.12, 10, 1], [0.8, 0.55, 7, 2], [0.32, 0.7, 9, 0], [0.66, 0.86, 8, 1]];
  function pxBackdrop(c, V, FL) { const P = PXP[V.land]; if (!P || !PX_ON()) return false; const B = pxTex(V.land); if (!B || !B.far) return false; STATS.pxFrames = (STATS.pxFrames || 0) + 1;
    const W = V.W, H = V.H, T = V.T, k = V.k || 1, stl = stillFx(), lf = lowFx(), t = stl ? 0 : V.t, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T;
    const off2 = f => [-camX * T * f, -camY * T * f];
    c.save(); try { c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'source-over';
      { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.top); g.addColorStop(1, P.base); c.fillStyle = g; c.globalAlpha = 1; c.fillRect(0, 0, W, H); }   // 0 the wash
      if (!lf) { const [ox, oy] = off2(PXD.stars); pxTiled(c, B.stars, W, H, T * 11, ox, oy, stl ? 0.8 : 0.62 + 0.18 * Math.sin(t * 0.7)); }   // 1 the stars
      { const [ox, oy] = off2(PXD.far); pxTiled(c, B.far, W, H, T * 26, ox + t * T * 0.06, oy + t * T * 0.02, 1); }   // 2 the far veils
      c.globalCompositeOperation = 'lighter';   // 3 the blooms: great soft lights hanging far off
      pxEach(V, PXD.bloom, 40, 34, PX_BLOOM, (x, y, it, i) => { const R = T * it[2], cv = B.blooms[it[3] % B.blooms.length]; if (x + R < 0 || x - R > W || y + R < 0 || y - R > H) return; c.globalAlpha = stl ? 0.85 : 0.72 + 0.28 * Math.sin(t * 0.25 + i * 1.9); c.drawImage(cv, x - R, y - R, R * 2, R * 2); });
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      const pI = pP(T * k * 0.75), pC = pP(T * k * 0.5);
      // 4 the far islets, small and deep in the haze (left out with fewer effects), then the slow veils over them
      if (!lf) pxEach(V, PXD.isleF, 28, 24, PX_ISLE_F, (x, y, it, i) => { const s = pxPic(V.land, 'isleF', it[3], pI); if (!s) return; const px = T * it[2] / 8, bob = stl ? 0 : Math.sin(t * 0.3 + i * 2.1) * T * 0.12; if (x + T * it[2] < 0 || x - T * it[2] > W || y + T * it[2] < 0 || y - T * it[2] > H) return; lay(c, s, x, y + bob, px, 0, i % 2, 0.62); });
      { const [ox, oy] = off2(PXD.mid); pxTiled(c, B.mid, W, H, T * 17, ox - t * T * 0.1, oy + t * T * 0.03, lf ? 0.7 : 0.85); }
      // 5 the near islets and the cloud banks: larger, clearer, sliding almost with the islands
      pxEach(V, PXD.isleN, 34, 28, PX_ISLE_N, (x, y, it, i) => { const s = pxPic(V.land, 'isleN', it[3], pI); if (!s) return; const px = T * it[2] / 8, bob = stl ? 0 : Math.sin(t * 0.22 + i * 1.7) * T * 0.18; if (x + T * it[2] < 0 || x - T * it[2] > W || y + T * it[2] < 0 || y - T * it[2] > H) return; lay(c, s, x, y + bob, px, 0, (i + 1) % 2, 0.92); });
      if (!lf) pxEach(V, PXD.cloud, 44, 32, PX_CLOUD, (x, y, it, i) => { const s = pxPic(V.land, 'cloud', 0, pC); if (!s) return; const px = T * it[2] / 14, dx = stl ? 0 : md(t * T * 0.25 + i * T * 9, T * 44) - T * 22; const X = x + dx * 0.2; if (X + T * it[2] < 0 || X - T * it[2] > W || y + T * 6 < 0 || y - T * 6 > H) return; lay(c, s, X, y, px, 0, i % 2, V.land === 'cathlight' ? 0.5 : 0.62); });
      // the storm's silent sheet lightning: a soft swell of light inside the veils, no bolt (as v491)
      if (V.land === 'cathstorm' && FL && FL.k > 0.01) { const X = V.sx(FL.x), Y = V.sy(FL.y), R = T * 9, g = c.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(210,222,255,${(FL.k * 0.28).toFixed(3)})`); g.addColorStop(0.5, `rgba(150,170,220,${(FL.k * 0.1).toFixed(3)})`); g.addColorStop(1, 'rgba(150,170,220,0)'); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1; c.fillStyle = g; c.fillRect(X - R, Y - R, R * 2, R * 2); }
    } finally { c.restore(); } return true; }
  // (the loading screen: a land's textures and pictures made before the first frame)
  function pxWarm(land, T, k) { if (!PXP[land] || !PX_ON()) return []; const pI = pP(T * k * 0.75), pC = pP(T * k * 0.5), jobs = [() => pxTex(land)];
    for (let v = 0; v < 3; v++) { jobs.push(() => pxPic(land, 'isleN', v, pI)); if (!lowFx()) jobs.push(() => pxPic(land, 'isleF', v, pI)); } if (!lowFx()) jobs.push(() => pxPic(land, 'cloud', 0, pC)); return jobs; }
  const ISLE_BG = () => typeof STORM_ISLES_GL !== 'undefined' && STORM_ISLES_GL.backdrop && !(HAS_W && window.__WV_BG === 0);   /* v491 WV: the island dungeons' ethereal backdrop (20zzk3e) instead of the far views */
  function vistaIn(c, V, o, L) { FLAMES.length = 0; if (PXP[V.land] && PX_ON() && !off()) { try { if (pxBackdrop(c, V, FLASH)) return; } catch (e) { if (!vistaIn.pxw && typeof console !== 'undefined') { vistaIn.pxw = 1; console.warn('CATH_SKY px', e); } } }   /* v493 PX: the depth layers */
    if (ISLE_BG() && STORM_ISLES_GL.BG_LAND[V.land]) { try { if (STORM_ISLES_GL.backdrop(c, V, FLASH)) return; } catch (e) {} }   /* v491 WV */ const W = V.W, H = V.H, T = V.T, k = V.k || 1, t = o.still ? 0 : V.t, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T;
    // the void (its tile sliding at a tenth of the floor's speed: the farthest thing there is), a faint light toward the vault above
    { const tl = voidTile(V.land, pP(T * k * 0.5)), S2 = 10 * T, ox = md(W / 2 - camX * T * 0.1, S2) - S2, oy = md(H / 2 - camY * T * 0.1, S2) - S2; if (tl) for (let x = ox; x < W; x += S2) for (let y = oy; y < H; y += S2) c.drawImage(tl.cv, x, y, S2 + 0.5, S2 + 0.5); else { c.fillStyle = L.void; c.fillRect(0, 0, W, H); }
      const yt = V.sy(V.top), g = c.createLinearGradient(0, yt - T * 8, 0, yt + T * 2); g.addColorStop(0, rgbaS(L.top, 0.8)); g.addColorStop(1, rgbaS(L.top, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    // the coffin's rim filling the sky, once the party walks inside the model: a vast dark band edged with gold, far overhead
    if (V.land === 'coffincity' && EV.rim > 0.02) { c.save(); c.globalAlpha = EV.rim * 0.85; const cx = W / 2 - (camX - V.ax) * T * 0.14, cy = H / 2 - (camY - V.ay) * T * 0.14, rw = Math.max(W, H) * 1.15; for (const [q, col, lw] of [[1, '#1E1730', T * 2.6], [1, GOLD, T * 0.14], [0.86, GOLD_HI, T * 0.07]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU + 0.26, x = cx + Math.cos(a) * rw * q * 0.6, y = cy + Math.sin(a) * rw * q * 0.82; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); c.stroke(); } c.restore(); }
    // the scenery, far depth first
    for (let dep = 3; dep >= 0; dep--) { const D = DEP[dep], f = D.f, cxl = (camX - V.ax) * f, cyl = (camY - V.ay) * f, hwT = W / 2 / T, hhT = H / 2 / T;
      BLD = LBF[dep];   /* v490 WV: this depth's blur */
      for (let ii = 0; ii < L.items.length; ii++) { const it = L.items[ii]; if (it[2] !== dep) continue; const name = it[0], v = it[1], size = it[5] || 1, isRib = name === 'rib', sc = isRib ? 1 : size, ext = isRib ? size * 0.6 : (name === 'world' ? 2.2 : name === 'arcade' || name === 'darcade' || name === 'cloud' || name === 'lcolon' ? 8 : name === 'bspire' ? 6.5 : 5) * sc;
        if (name === 'rib' && V.land === 'funeral' && EV.ribs > 0.98) continue;
        for (let n = Math.floor((cxl - hwT - ext - it[3]) / L.per); n <= Math.ceil((cxl + hwT + ext - it[3]) / L.per); n++) for (let m = Math.floor((cyl - hhT - ext - it[4]) / L.rowH); m <= Math.ceil((cyl + hhT + ext - it[4]) / L.rowH); m++) {
          let xl = it[3] + n * L.per + (md(m, 2) ? L.per * 0.5 : 0) - L.per / 2, yl = it[4] + m * L.rowH - L.rowH / 2;
          if (name === 'world') { const a = ORB + ii * 0.9, rx = 2.4, ry = 1.5; xl += Math.cos(a) * rx * (EV.orbit > 0 ? 1 : 0) + 0; yl += Math.sin(a) * ry * (EV.orbit > 0 ? 1 : 0); if (EV.orbit > 0) { xl -= rx; } }
          const X = W / 2 + (xl - cxl) * T, Y = H / 2 + (yl - cyl) * T; if (X < -ext * T || X > W + ext * T || Y < -ext * T || Y > H + ext * T) continue;
          const px = T * sc, P2 = pP(px * k * (name === 'district' || name === 'entrance' ? 0.75 : 1));
          if (name === 'world') { const r = T * size * 1.7, id = WORLDS[v % 6]; c.save(); c.strokeStyle = 'rgba(230,204,142,.2)'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.ellipse(X, Y, r * 1.55, r * 0.5, -0.3 + v * 0.4, 0, TAU); c.stroke(); c.restore();
            if (!worldAt(c, id, X, Y, r, t, D.dim * 0.5)) lay(c, PIC.world(pP(T * size * k * 0.9), EV.still > 0.5 ? v + 6 : v, 0, D.dim), X, Y, T * size * 0.85, 0, 0); continue; }
          if (name === 'eye') { const op = eyeOpen(t, ii + n * 7 + m * 13) * 3, f0 = Math.floor(op), fr = op - f0, s0 = PIC.eye(P2, Math.min(3, f0), 0, D.dim); lay(c, s0, X, Y, px, 0, 0); if (fr > 0.02 && f0 < 3) lay(c, PIC.eye(P2, f0 + 1, 0, D.dim), X, Y, px, 0, 0, fr); continue; }
          const s = isRib ? (RIBT[V.land] ? PIC.ribT(pP(T * k * 0.5), v, size, D.dim, V.land) : PIC.rib(pP(T * k * 0.5), v, size, D.dim)) : PIC[name](P2, v, 0, D.dim); lay(c, s, X, Y, isRib ? T : px, it[6] || 0, it[7], isRib && V.land === 'funeral' ? 1 - EV.ribs : null); } } }
    BLD = 0; anchored(c, V, camX, camY); BLD = 0;   /* v490 WV */
    // THE ENTRANCE (old placement beside the way in: kept only when the authored view is off)
    BLD = 0;   /* v490 WV */
    if (V.ent && !o.noEnt && HAS_W && (window.__CATHSKY_ANCH === 0 || (L.L === 'lit' && V.stage === 0))) {   /* (v485 YE: the rift's way in is now the Radiant Nave: the entrance hangs beside its start) */ const px = T * 0.6, X = V.sx(V.ent.x), Y = V.sy(V.ent.y); if (X > -9 * px && X < W + 9 * px && Y > -8 * px && Y < H + 8 * px) lay(c, PIC.entrance(pP(px * k * 0.8), 0, 0, 0.3), X, Y, px, 0, 0); }
    for (const f of onSky) { try { c.save(); f(c, V); } catch (e) {} finally { c.restore(); } }
    // a veil of the dark under the floors: they hang over a deep hollow
    { const g = c.createLinearGradient(0, V.sy(V.bot), 0, V.sy(V.bot) + T * 6); g.addColorStop(0, rgbaS(L.void, 0)); g.addColorStop(1, rgbaS(L.void, 0.3)); c.fillStyle = g; c.fillRect(0, Math.max(0, V.sy(V.bot)), W, H); } }

  /* ======================= the abyss's light (GPU, in the rift's one ground pass) ======================= */
  const RQ = [], RP = [], RC = []; let OPEN = null;
  function landEdges(x0, y0, x1, y1) { const o = OPEN; let f = 0; for (let y = y0; y < y1 && !(f & 1); y++) if (!o(x0 - 1, y)) f |= 1; for (let y = y0; y < y1 && !(f & 2); y++) if (!o(x1, y)) f |= 2;
    for (let x = x0; x < x1 && !(f & 4); x++) if (!o(x, y0 - 1)) f |= 4; for (let x = x0; x < x1 && !(f & 8); x++) if (!o(x, y1)) f |= 8; return f; }
  function darkRects(X) { const M = X.M; if (!M || !M.G) return 0; const G = M.G, MW = M.MW, MH = M.MH, T = X.Tz(), W = X.W(), H = X.H(), ox = X.sx(0), oy = X.sy(0); if (!(T > 0)) return 0;
    const TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, gap = (x, y) => { if (x < 0 || y < 0 || x >= MW || y >= MH) return true; return G[y * MW + x] === TG; }, open0 = (x, y) => gap(x, y) && gap(x, y - 1);
    const MK = typeof STORM_ISLES_GL !== 'undefined' && STORM_ISLES_GL.skyMask ? STORM_ISLES_GL.skyMask(X) : null, open = MK ? (x, y) => open0(x, y) && !MK(x, y) : open0;   /* v488 WV: the Storm Belfry's tall cliff faces hide the clouds behind them (so a high island's face reads to its foot) */
    const tx0 = Math.floor(-ox / T) - 1, tx1 = Math.floor((W - ox) / T) + 1, ty0 = Math.floor(-oy / T) - 1, ty1 = Math.floor((H - oy) / T) + 1;
    OPEN = open; RC.length = 0; RP.length = 0; let n = 0, rowStart = ty0;
    for (let ty = ty0; ty <= ty1 + 1; ty++) { RQ.length = 0; if (ty <= ty1) { let s = null; for (let tx = tx0; tx <= tx1 + 1; tx++) { const v = tx <= tx1 && open(tx, ty); if (v && s === null) s = tx; else if (!v && s !== null) { RQ.push(s, tx); s = null; } } }
      const same = RQ.length === RP.length && RQ.every((q, i) => q === RP[i]);
      if (!same) { for (let i = 0; i < RP.length; i += 2) { RC.push(RP[i], rowStart, RP[i + 1], ty); n++; } RP.length = 0; for (const q of RQ) RP.push(q); rowStart = ty; }
      if (n > (MK ? 110 : 60)) return 0; }   /* v488 WV: more rects round the cliffs' masks */
    return n; }
  function darkLight(Q, X) { if (off() || !LIVE || LIVE.X !== X || (HAS_W && window.__CATHSKY_GL === 0)) return 0; const L = LANDS[LIVE.land]; if (!L) return 0; if (L.storm) flashTick(X); if (ISLE_BG() && STORM_ISLES_GL.BG_LAND[LIVE.land]) return 0;   /* v491 WV: no abyss light rectangles behind the island dungeons (their feathered edges read as bands); the backdrop carries the flash */ const n = darkRects(X); if (!n && !FLAMES.length) return 0; const T = X.Tz(), lf = lowFx(); let m = 0;
    { const t = X.g ? X.g.t : 0, still = stillFx(); for (let i = 0; i + 2 < FLAMES.length && i < 90; i += 3) { const k = still ? 0.9 : 0.82 + 0.18 * Math.sin(t * 6.1 + i * 1.7); Q.glow(FLAMES[i], FLAMES[i + 1], Math.max(4, FLAMES[i + 2] * 1.4), '#FFD79A', (lf ? 0.22 : 0.3) * k); m++; } }   /* (v484 XE takeover: the authored views' candles) */
    // (v484 XE takeover: each rect kept 8 px inside the screen, snapped to half tiles, those sides feathered (a soft vignette): a pass whose box reaches the painter layer's edge
    //  is drawn again up to 8 times in 1-px strips (FGFX's edgeRep): the quads it sends grew ninefold for no picture)
    const ox = X.sx(0), oy = X.sy(0), W0 = X.W(), H0 = X.H(), mnX = Math.ceil((8 - ox) / T * 2) / 2, mxX = Math.floor((W0 - 8 - ox) / T * 2) / 2, mnY = Math.ceil((8 - oy) / T * 2) / 2, mxY = Math.floor((H0 - 8 - oy) / T * 2) / 2;
    for (let i = 0; i < n * 4; i += 4) { let x0 = RC[i], y0 = RC[i + 1], x1 = RC[i + 2], y1 = RC[i + 3]; let ef = landEdges(x0, y0, x1, y1); if (x0 < mnX) { x0 = mnX; ef |= 1; } if (x1 > mxX) { x1 = mxX; ef |= 2; } if (y0 < mnY) { y0 = mnY; ef |= 4; } if (y1 > mxY) { y1 = mxY; ef |= 8; } if (x1 <= x0 || y1 <= y0) continue;
      const hw = (x1 - x0) / 2, hv = (y1 - y0) / 2, cx = x0 + hw, cy = y0 + hv, q0 = L.mode + 3 * ef + 50 * Math.round(hw * 4) + 20000 * Math.round(hv * 4);
      if (hw * 4 > 399) continue;
      if (L.storm) { Q.quad(1004, X.sx(cx), X.sy(cy), hw * T, 0, 0, hv * T, FLASH.col, 0.5 + 0.5 * FLASH.k, q0, cx, cy); m++; continue; }   // (v485 YE: the storm's clouds and its sheet lightning)
      Q.quad(1001, X.sx(cx), X.sy(cy), hw * T, 0, 0, hv * T, L.haze, (lf ? 0.5 : 0.75) * (1 + 0.2 * EV.breath) * (L.L === 'lit' ? 1.25 : 1), q0, cx, cy); m++; }
    STATS.darkQuads += m; return m; }
  /* (v485 YE) SILENT SHEET LIGHTNING over the Storm Belfry's abyss: now and then (every 4-9 s; 7-14 s with fewer effects; never under
     reduced motion) a flash somewhere in the clouds near the view: two or three soft flickers over about 0.7 s, lighting the clouds
     from inside (YE-FX 1004 reads its middle from the colour). No sound, no bolt to the floor, never a strobe (the flickers are
     soft swells, peak under 0.9). FLASH.k 0..1 the flash now; the colour carries its middle (world tiles / 64) and the clouds' strength */
  const FLASH = { k: 0, next: 3, t0: -9, x: 32, y: 32, col: '#808080', pk: [], at: 0 };
  const hex2 = v => { const n = Math.max(0, Math.min(255, Math.round(v))); return (n < 16 ? '0' : '') + n.toString(16); };
  function flashTick(X) { const t = X.g ? X.g.t : now() / 1000, lf = lowFx(), base = lf ? 150 : 255; FLASH.at = t;
    if (stillFx() || !LIVE || !LANDS[LIVE.land] || !LANDS[LIVE.land].storm) { FLASH.k = 0; return; }
    if (t >= FLASH.next) { const T = X.Tz() || 40, W = X.W(), H = X.H(), cx = (W / 2 - X.sx(0)) / T, cy = (H / 2 - X.sy(0)) / T; FLASH.t0 = t; FLASH.x = cx + (Math.random() - 0.5) * W / T * 0.9; FLASH.y = cy + (Math.random() - 0.5) * H / T * 0.8;
      if (RC.length >= 4) { let best = -1, ba = 0; for (let i = 0; i < RC.length; i += 4) { const a = (RC[i + 2] - RC[i]) * (RC[i + 3] - RC[i + 1]) * (0.5 + Math.random()); if (a > ba) { ba = a; best = i; } } if (best >= 0) { FLASH.x = lerp(RC[best], RC[best + 2], 0.2 + Math.random() * 0.6); FLASH.y = lerp(RC[best + 1], RC[best + 3], 0.2 + Math.random() * 0.6); } }   // (inside the abyss that is in view: a flash is always seen)
      FLASH.pk = [[0, 0.75], [0.16 + Math.random() * 0.1, 0.45 + Math.random() * 0.4]]; if (Math.random() < 0.55) FLASH.pk.push([0.4 + Math.random() * 0.2, 0.3 + Math.random() * 0.3]);
      FLASH.next = t + (lf ? 7 + Math.random() * 7 : 4 + Math.random() * 5); FLASH.col = '#' + hex2(md(FLASH.x, 64) * 4) + hex2(md(FLASH.y, 64) * 4) + hex2(base); STATS.flashes = (STATS.flashes || 0) + 1; }
    if (FLASH.hold > 0 && FLASH.t0 > -9) { FLASH.k = Math.min(0.9, FLASH.hold); return; }   // (a test's still of a flash)
    const u = t - FLASH.t0; let k = 0; for (const [a, h] of FLASH.pk) { const d = u - a; if (d > -0.05) k = Math.max(k, h * (d < 0 ? 1 + d / 0.05 : Math.exp(-d * 9))); }
    FLASH.k = clamp(k * (lf ? 0.6 : 1), 0, 0.8); if (u > 1.2) FLASH.k = 0; if (FLASH.k <= 0 && FLASH.col.slice(5) !== hex2(base)) FLASH.col = FLASH.col.slice(0, 5) + hex2(base); }

  /* ======================= the backdrop past the floors (GAP_EXT) ======================= */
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
    SRC.length = k; if (!k) return -1; let a = 0; for (let i = 0; i < k; i += 4) a += (SRC[i + 2] - SRC[i]) * (SRC[i + 3] - SRC[i + 1]);
    return a > W * H * 0.85 ? 0 : k / 4; }
  for (const [gap, land] of Object.entries(LAND_OF)) { const L = LANDS[land];
    GAPX[gap] = { base: L.void,
      paint(c, S, R) { c.fillStyle = L.void; c.fillRect(0, 0, S, S); for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(229,223,201,${0.05 + R() * 0.1})`; c.beginPath(); c.arc(R() * S, R() * S, 0.7, 0, TAU); c.fill(); } },
      back(c, o) { let V = null; const Lv = LIVE;
        if (Lv && Lv.X && Lv.land === land) { try { V = view(Lv.X, land); V.W = o.W; V.H = o.H; V.k = o.k || 1; V.t = o.t; } catch (e) { V = null; } }
        if (!V) { const T = Math.max(24, Math.min(o.W, o.H) / 10), cx = o.wx / T, cy = o.wy / T; V = { W: o.W, H: o.H, T, sx: x => (x - cx) * T + o.W / 2, sy: y => (y - cy) * T + o.H / 2, t: o.t, land, top: cy - 6, bot: cy + 6, ax: cx, ay: cy, k: o.k || 1 }; }
        const rn = Lv && Lv.X ? seenRects(Lv.X, o.W, o.H) : 0;
        if (rn < 0) { c.fillStyle = L.void; c.fillRect(0, 0, o.W, o.H); STATS.hidden++; return; }
        try { vista(c, V, { rn, rects: SRC }); } catch (e) { c.fillStyle = L.void; c.fillRect(0, 0, o.W, o.H); } } }; }
  const OLDB = {};
  function install() { if (typeof BIOMES === 'undefined') return; for (const [gap, land] of Object.entries(LAND_OF)) { const B = BIOMES[land]; if (!B || B.__cathsky) continue; B.__cathsky = 1; const old = B.gap; OLDB[land] = old;
    try { Object.defineProperty(B, 'gap', { configurable: true, enumerable: true, get: () => (off() ? old : gap), set: () => {} }); } catch (e) { B.gap = gap; } } }
  install();

  /* ======================= the stage: its floors' edges, its middle, its way in ======================= */
  function stageOf(X) { const M = X.M, F = X.F || {}, land = LANDS[F.biome] ? F.biome : 'coffincity', TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
    let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; if (M && M.G) { const G = M.G, MW = M.MW, MH = M.MH; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const g = G[y * MW + x]; if (g !== TG && g !== TS) { if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < x0) x0 = x; if (x > x1) x1 = x; } } }
    if (!(y1 >= y0)) { y0 = X.me.y - 8; y1 = X.me.y + 8; x0 = X.me.x - 8; x1 = X.me.x + 8; } const stage = F.rift ? F.rift.stage : -1;
    // (THE ENTRANCE hangs in the abyss beside the way in: on whichever side of the start has the more open dark; nowhere if neither has any)
    const coffin = !F.rift || F.rift.gate ? false : isCoffin(stage);   // (v485 YE: the coffin is known by its land, not its index: the stages were renumbered)
    let ent = null; if ((stage === 0 || coffin) && !F.rift.gate && M && M.G) { const G = M.G, MW = M.MW, MH = M.MH, sx0 = Math.floor(X.me.x), sy0 = Math.floor(X.me.y), cnt = d => { let n = 0; for (let y = sy0 - 4; y <= sy0 + 5; y++) for (let x = sx0 + d * 2; x !== sx0 + d * 12; x += d) { if (x < 0 || y < 0 || x >= MW || y >= MH || G[y * MW + x] === TG) n++; } return n; }, l = cnt(-1), r = cnt(1); if (Math.max(l, r) >= 40) ent = { x: X.me.x + (r > l ? 7.2 : -7.2), y: X.me.y + 0.6 }; }
    return { X, land, top: y0, bot: y1 + 1, ax: (x0 + x1 + 1) / 2, ay: (y0 + y1 + 1) / 2, stage, ent, coffin }; }
  let EASE_ON = null;
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.threshold; if (!Rf || Rf.__cathsky || !Rf.stages) return false; Rf.__cathsky = 1; install(); hookRelease();
    const oe = Rf.everyStage; Rf.everyStage = function (X) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; } reset(); try { LIVE = X.F && X.F.fiend ? null : stageOf(X); } catch (e) { LIVE = null; } if (off()) return a; EASE_ON = X;
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); ease(dt); skyTick(X); } }); };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { hookArena(); b = warm(P); } catch (e) {} return a.concat(b); }; return true; } catch (e) { return false; } }
  function release() { freeHD(); PXC.forEach(B => { for (const cv of [B.far, B.mid, B.stars, ...B.blooms]) if (cv) cv.width = cv.height = 1; }); PXC.clear();   /* v493 PX */ const n = CACHE.size; CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); CACHE.clear(); STATS.released += n; }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__cathsky) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; ARENA = null; EASE_ON = null; reset(); } }; for (const k in od) f[k] = od[k]; f.__cathsky = 1; DunWorld.dropProps = f; } catch (e) {} }
  if (!hookRift() && typeof setTimeout === 'function') setTimeout(() => { hookRift(); }, 0);
  if (HAS_W && window.CATH_PROPS && window.CATH_PROPS.onGround) window.CATH_PROPS.onGround.unshift(darkLight);   // (first: under everything else in the pass)
  function warm(P) { if (off() || !P || !(P.T > 0) || !P.F) return []; const fid = P.F.fiend && P.F.fiend.id, land = fid && MINE[fid] ? MINE[fid] : LANDS[P.F.biome] ? P.F.biome : null; if (!land) return []; const L = LANDS[land], k = Math.min(3, P.k || 1) * DRAWK.world, T = P.T, jobs = [], job = f => { const bd = BLD; jobs.push(() => { const b0 = BLD; BLD = bd; try { f(); } catch (e) {} finally { BLD = b0; } }); };   /* v490 WV: each job warms its picture at its depth's blur */
    if (fid) return jobs;   // (a fight's sky is painted once, by the fight itself)
    if (PXP[land] && PX_ON()) return pxWarm(land, T, k);   // v493 PX: the island dungeons show only their depth layers (the far views below are not drawn there)
    job(() => voidTile(land, pP(T * k * 0.5)));
    for (const it of L.items) { BLD = LBF[it[2]]; const D = DEP[it[2]], size = it[5] || 1; if (it[0] === 'rib') job(() => (RIBT[land] ? PIC.ribT(pP(T * k * 0.5), it[1], size, D.dim, land) : PIC.rib(pP(T * k * 0.5), it[1], size, D.dim))); else if (it[0] === 'eye') { for (let v = 0; v < 4; v++) job(() => PIC.eye(pP(T * size * k), v, 0, D.dim)); } else if (it[0] === 'world') job(() => PIC.world(pP(T * size * k * 0.9), it[1], 0, D.dim)); else job(() => PIC[it[0]](pP(T * size * k * (it[0] === 'district' ? 0.75 : 1)), it[1], 0, D.dim)); }
    BLD = 0; if (P.F.rift && !P.F.rift.gate && (P.F.rift.stage === 0 || isCoffin(P.F.rift.stage))) job(() => PIC.entrance(pP(T * 0.6 * k * 0.8), 0, 0, 0.3));
    return jobs; }

  /* ======================= the arenas: each fight's cached sky ======================= */
  const MINE = { irix: 'coffincity', ulthess: 'orrery', orryg: 'funeral' };
  let ARENA = null;   // { id, FX, x, y, R } of the running fight (its sky and ground painters tell me)
  const insideStep = () => (EV.inside > 0.8 ? 2 : EV.inside > 0.25 ? 1 : 0), ribStep = () => (EV.ribs > 0.6 ? 1 : 0), stillStep = () => (EV.still > 0.5 ? 1 : 0), orbStep = () => (EV.orbit > 0.5 ? 1 : 0);
  function skyTick(X) { void X; }
  const stars = (c, W, H, n, seed, a) => { const R = rnd(seed); for (let i = 0; i < n; i++) { const x = R() * W, y = R() * H, r = (0.5 + R() * 1.3) * Math.max(1, W / 420); c.fillStyle = i % 6 ? `rgba(244,240,228,${(0.2 + R() * 0.6) * a})` : `rgba(156,240,222,${(0.35 + R() * 0.6) * a})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } };
  const clouds = (c, W, H, n, seed, cols, a) => { const R = rnd(seed); for (let i = 0; i < n; i++) blob(c, R() * W, R() * H, W * (0.18 + R() * 0.3), cols[i % cols.length], a * (0.5 + R() * 0.5), 0.45 + R() * 0.3); };
  // (v484 XE takeover) puffy cloud banks: shadowed undersides, lit tops, a bright rim; a nebula: soft glowing wisps along a path
  function cumulus(c, x, y, w, h, lit, shade, rim, seed, a) { const R = rnd(seed), n = Math.max(7, Math.round(w / h * 3.2)), P = [];
    for (let i = 0; i < n; i++) { const u = R(), bump = Math.sin(u * Math.PI); P.push([x + (u - 0.5) * w, y + (R() - 0.5) * h * 0.25 - bump * h * 0.32, h * (0.26 + R() * 0.3) * (0.55 + bump * 0.65)]); }
    for (const [px, py, r] of P) blob(c, px, py + r * 0.42, r * 1.3, shade, 0.6 * a, 0.62);
    for (const [px, py, r] of P) blob(c, px, py, r, lit, 0.55 * a);
    for (const [px, py, r] of P) blob(c, px - r * 0.16, py - r * 0.34, r * 0.52, rim, 0.38 * a); }
  function nebula(c, W, H, seed, cols, a, path, n) { const R = rnd(seed), m = Math.min(W, H); c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (n || 70); i++) { const [x, y] = path(R()), r = m * (0.04 + R() * 0.13); blob(c, x + (R() - 0.5) * r * 1.4, y + (R() - 0.5) * r, r, cols[i % cols.length], a * (0.25 + R() * 0.6), 0.45 + R() * 0.5); }
    c.restore(); }
  function filament(c, seed, col, a, path, w) { const R = rnd(seed); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (let k = 0; k < 5; k++) { const o = (R() - 0.5) * 0.08; c.strokeStyle = rgbaS(col, a * (0.35 + R() * 0.5)); c.lineWidth = w * (0.4 + R() * 1.2); c.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = path(Math.min(1, Math.max(0, i / 40 + o))); if (i) c.lineTo(x + Math.sin(i * 0.7 + k) * w * 2, y + Math.cos(i * 0.5 + k) * w * 2); else c.moveTo(x, y); } c.stroke(); } c.restore(); }
  function arenaScene(c, W, H, id, T) { const u = Math.max(18, Math.min(W, H) / 13), put = (name, v, x, y, sc, rot, flip, dim, a, size) => lay(c, name === 'rib' ? PIC.rib(pP(u * 0.5), v, size || 14, dim || 0) : PIC[name](pP(u * sc * 0.8), v, 0, dim || 0), x * W, y * H, u * sc, rot, flip, a); void T;
    let g = c.createLinearGradient(0, 0, 0, H);
    if (id === 'irix') {   // a violet dusk over ruins: cloud banks lit pink from below the horizon, teal in the high air
      g.addColorStop(0, '#22183C'); g.addColorStop(0.22, '#3E2858'); g.addColorStop(0.45, '#6A4070'); g.addColorStop(0.62, '#7E4C78'); g.addColorStop(0.8, '#4A2E5E'); g.addColorStop(1, '#1E1530'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      stars(c, W, H * 0.3, 50, 43, 0.45); blob(c, W * 0.72, H * 0.08, W * 0.45, '#7FD8C8', 0.1); blob(c, W * 0.2, H * 0.55, W * 0.6, '#FFB89A', 0.14);
      for (const [x, y, w, h, sd, a] of [[0.15, 0.03, 0.7, 2.4, 18, 0.9], [0.85, 0.04, 0.7, 2.4, 19, 0.9], [0.25, 0.1, 1.0, 3.0, 11, 0.9], [0.82, 0.2, 0.9, 2.6, 12, 0.85], [0.5, 0.32, 1.2, 2.4, 14, 0.6], [0.3, 0.84, 1.1, 3.4, 13, 0.9], [0.86, 0.94, 1.0, 3.0, 15, 0.85]]) cumulus(c, x * W, y * H, w * W, h * u, '#B47CAA', '#2E1E46', '#F4BCC4', sd, a);
      put('ruin', 0, 0.1, 0.76, 0.5, 0, 0, 0.55); put('ruin', 2, 0.92, 0.74, 0.5, 0, 1, 0.55); put('ruin', 1, 0.34, 0.95, 0.42, 0, 0, 0.65); put('ruin', 0, 0.7, 0.96, 0.42, 0, 1, 0.65);
      for (const [x, y, w, h, sd, a] of [[0.15, 0.98, 0.8, 2.4, 16, 0.8], [0.75, 1.0, 0.9, 2.6, 17, 0.8]]) cumulus(c, x * W, y * H, w * W, h * u, '#8A5A90', '#24183A', '#E0A0B4', sd, a);
      put('const', 0, 0.5, 0.06, 1.3); }
    else if (id === 'ulthess') {   // the hollow sphere's night: a purple and green nebula, a giant world's limb, the dead worlds far off
      g.addColorStop(0, '#0B0718'); g.addColorStop(0.5, '#150E28'); g.addColorStop(1, '#0A0716'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const pp = u2 => [W * (-0.1 + 1.25 * u2), H * (0.62 - 0.5 * u2 + 0.06 * Math.sin(u2 * 7))], pg = u2 => [W * (1.05 - 0.9 * u2), H * (0.1 + 0.32 * u2 + 0.05 * Math.sin(u2 * 9))];
      nebula(c, W, H, 51, ['#5A2A8A', '#7A3AA8', '#3A1E6A', '#A04AA0'], 0.2, pp, 80); nebula(c, W, H, 52, ['#2F8F7A', '#3FB89A', '#1E5E60', '#6AD8B0'], 0.18, pg, 60);
      { const R = rnd(54); for (let i = 0; i < 26; i++) { const [x, y] = pp(R()); blob(c, x, y + u * 0.6, u * (0.6 + R() * 1.4), '#05030A', 0.32, 0.4); } }
      filament(c, 55, '#9CF0DE', 0.35, pg, Math.max(1, u * 0.05)); filament(c, 56, '#D8A8F0', 0.28, pp, Math.max(1, u * 0.05)); stars(c, W, H, 280, 53, 0.95);
      { c.save(); const cx = -W * 0.32, cy = -H * 0.06, r = W * 0.78; const g2 = c.createRadialGradient(cx + r * 0.3, cy + r * 0.3, r * 0.6, cx, cy, r); g2.addColorStop(0, 'rgba(20,14,36,.0)'); g2.addColorStop(0.9, 'rgba(40,30,70,.5)'); g2.addColorStop(1, 'rgba(200,184,232,.0)'); c.fillStyle = g2; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(214,200,240,.45)'; c.lineWidth = Math.max(1, u * 0.06); c.beginPath(); c.arc(cx, cy, r, -0.2, 1.75); c.stroke(); c.restore(); }
      const still = stillStep(), wl = [[0, 0.08, 0.88, 1.8], [1, 0.93, 0.82, 2.1], [3, 0.2, 0.97, 2.3], [2, 0.8, 0.98, 1.7]];
      for (const [v, x, y, s] of wl) { const X = x * W, Y = y * H, r = u * s * 0.85; if (!worldAt(c, WORLDS[v], X, Y, r, 0, 0.35)) lay(c, PIC.world(pP(u * s * 0.8), still ? v + 6 : v, 0, 0.35), X, Y, u * s * 0.5, 0, 0); }
      put('const', 0, 0.5, 0.06, 1.3); }
    else { const ins = insideStep();
      if (ins < 2) {   // the birth chamber's sky: pink and violet cloud banks round the platform, a violet nebula above, the ribs standing round
        g.addColorStop(0, ins ? '#120A1E' : '#170C26'); g.addColorStop(0.35, ins ? '#22142E' : '#2E1840'); g.addColorStop(0.62, ins ? '#3A2040' : '#5A2E5E'); g.addColorStop(0.8, ins ? '#4A2848' : '#8A4A78'); g.addColorStop(1, '#2A1838'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        nebula(c, W, H, 61, ['#6A3A9A', '#8A4AA8', '#4A2A7A', '#B060A8'], ins ? 0.1 : 0.16, u2 => [W * (0.05 + 0.9 * u2), H * (0.12 + 0.22 * Math.sin(u2 * 3.1))], 70); stars(c, W, H * 0.75, 220, 63, ins ? 0.9 : 0.75);
        const k = ins ? 0.6 : 1; for (const [x, y, w, h, sd, a] of [[0.1, 0.42, 0.45, 2.2, 21, 0.7], [0.92, 0.38, 0.45, 2.2, 22, 0.7], [0.14, 0.62, 0.6, 3.0, 23, 1], [0.88, 0.6, 0.6, 3.0, 24, 1], [0.24, 0.8, 0.8, 3.2, 25, 1], [0.78, 0.82, 0.8, 3.2, 26, 1], [0.5, 0.97, 1.3, 3.6, 27, 1]]) cumulus(c, x * W, y * H, w * W, h * u, '#E6A2C0', '#4E2A5A', '#FFDCE8', sd, a * k);
        { c.save(); c.translate(W * 0.5, H * 0.3); c.scale(1, 1.8); blob(c, 0, 0, W * 0.34, '#140A20', 0.45); c.restore(); }   // (quiet behind his body)
        for (const [x, y, s, v, rt, fl] of [[0.1, 0.5, 0.28, 0, -0.25, 0], [0.9, 0.46, 0.28, 2, 0.3, 1], [0.22, 0.3, 0.2, 1, 0.4, 0], [0.8, 0.26, 0.2, 0, -0.35, 1]]) { c.save(); c.translate(x * W, y * H); c.rotate(rt); lay(c, PIC.ruin(pP(u * s * 0.8), v, 0, 0.5), 0, 0, u * s, 0, fl); c.restore(); }
        put('const', 0, 0.16, 0.07, 1.2);
        if (!ribStep()) for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, j = i % 3, x = 0.5 + s * (0.46 - j * 0.07) * (ins ? 0.8 : 1), y = 0.26 + j * 0.2; put('rib', i, x, y, 1, 0, s > 0, 0.36 + j * 0.06, null, 11 - j * 2); }
        put('eye', 0, 0.08, 0.9, 1.9, 0, 0, 0.45); put('eye', 0, 0.92, 0.88, 1.9, 0, 0, 0.45); }
      else { g.addColorStop(0, '#05030A'); g.addColorStop(0.5, '#0B0714'); g.addColorStop(1, '#040208'); c.fillStyle = g; c.fillRect(0, 0, W, H); clouds(c, W, H, 10, 71, ['#3A2472', '#6A2A6A', '#1C4A56'], 0.2); stars(c, W, H, 320, 73, 1);
        // the bright opening: Gaia's sky seen from the wrong side; fragments falling up into it
        { const X = W * 0.8, Y = H * 0.1, r = u * 2.4; blob(c, X, Y, r * 3, '#BFE4FF', 0.5); c.save(); c.translate(X, Y); c.rotate(-0.3); c.scale(1, 0.55); const g2 = c.createRadialGradient(0, 0, 0, 0, 0, r); g2.addColorStop(0, '#FFFFFF'); g2.addColorStop(0.5, '#BFE4FF'); g2.addColorStop(1, '#4A78C0'); c.fillStyle = g2; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; for (const [x, y, rr] of [[-0.4, 0.2, 0.34], [0.3, -0.2, 0.3], [0.1, 0.4, 0.22]]) { c.beginPath(); c.ellipse(x * r, y * r, rr * r, rr * r * 0.5, 0, 0, TAU); c.fill(); } c.restore();
          const R = rnd(79); c.fillStyle = '#CFC8B0'; for (let i = 0; i < 26; i++) { const k2 = R(), x = lerp(W * (0.55 + R() * 0.4), X, k2 * 0.8), y = lerp(H * (0.5 + R() * 0.4), Y, k2 * 0.8), s = u * (0.05 + (1 - k2) * 0.16); c.save(); c.translate(x, y); c.rotate(R() * 3); c.globalAlpha = 0.4 + 0.5 * k2; c.fillRect(-s, -s * 0.6, s * 2, s * 1.2); c.restore(); } }
        // (the six ribs' broken crown and the three watchful discs are the boss's own model: XO's; here, the old arena overhead, a miniature)
        { const X = W * 0.2, Y = H * 0.13, r = u * 1.8; c.save(); c.translate(X, Y); c.rotate(0.2); c.scale(1, -0.42); blob(c, 0, 0, r * 1.6, '#E6CC8E', 0.25); c.fillStyle = '#3A2D52'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = '#CFC8B0'; c.beginPath(); c.arc(0, 0, r * 0.86, 0, TAU); c.fill(); c.fillStyle = '#2A2140'; c.beginPath(); c.arc(0, 0, r * 0.7, 0, TAU); c.fill(); c.strokeStyle = GOLD_HI; c.lineWidth = r * 0.04; for (const q of [0.3, 0.52, 0.7, 1]) { c.beginPath(); c.arc(0, 0, r * q, 0, TAU); c.stroke(); } c.restore(); c.fillStyle = '#CFC8B0'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = X + Math.cos(a) * r * 0.96, y = Y + Math.sin(a) * r * 0.42; c.fillRect(x - u * 0.04, y - u * 0.34, u * 0.08, u * 0.34); } }
        put('const', 0, 0.5, 0.6, 1.7); put('stair', 0, 0.14, 0.84, 1.4, 0, 0, 0.6); put('district', 1, 0.86, 0.86, 1.3, 2, 0, 0.62); } }
    STATS.arena++; }
  function wrapDef(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__cathsky) return; D.__cathsky = 1; const os = typeof D.sky === 'function' ? D.sky : null;
      D.sky = function (c, W, H, t, cam, T, FX) { if (cam) ARENA = Object.assign(ARENA && ARENA.id === id ? ARENA : { id }, { FX: FX || (ARENA && ARENA.FX) || null, x: cam.x, y: cam.y }); if (!off() && cam && T > 0) { try { c.save(); arenaScene(c, W, H, id, T); c.restore(); return; } catch (e) { try { c.restore(); } catch (e2) {} if (typeof console !== 'undefined') console.warn('CATH_SKY arena', e); } }
        if (os) return os.apply(this, arguments); c.fillStyle = VOID; c.fillRect(0, 0, W, H); };
      const ok = D.skyKey; D.skyKey = function (FX) { return (ok ? ok.apply(this, arguments) : '') + '|xe' + (off() ? 0 : 1) + insideStep() + ribStep() + stillStep() + orbStep(); }; } catch (e) {} }
  /* ---- (v484 XE takeover) each fight's SHARP sky and NEAR SCENERY, laid every frame in its overlay (after the ground, under all that
     stands). The FIEND kit paints a fight's sky small and stretches it; here the same scene is painted once per state at the screen's
     own sharpness (up to 1.5x) and shown OUTSIDE the platform (the platform and its rim stay the kit's ground picture), and the near
     scenery stands in the world with its own depth: Irix's ruined arcades in the haze, Ulthess's far colonnade ring, the gothic spires
     ringing Orryg's platform. Items: [picture, variant, x, y (tiles from the arena's middle: the picture's FOOT), scale, depth f
     (1: fixed on the platform's edge; less: farther, sliding slower), flip]. window.__CATHSKY_HD = 0 leaves the kit's own sky. ---- */
  const NEAR = {
    irix: [['ruin', 1, -11.5, -24, 0.7, 0.72, 0], ['ruin', 0, 11.5, -24, 0.7, 0.72, 1], ['ruin', 2, -12, 31, 0.75, 0.72, 0], ['ruin', 0, 12, 31, 0.75, 0.72, 1], ['ruin', 1, -19, -25, 1.05, 0.55, 0], ['ruin', 0, 20, -26, 1.05, 0.55, 1], ['ruin', 0, -28, -4, 1.35, 0.72, 0], ['ruin', 1, 28, -3, 1.35, 0.72, 1], ['ruin', 2, -29, 19, 1.2, 0.72, 0], ['ruin', 2, 29, 20, 1.2, 0.72, 1]],
    ulthess: [['colon', 0, -13, 34, 0.55, 0.6, 0], ['colon', 0, 13, 34, 0.55, 0.6, 1], ['colon', 0, 0, -26, 1.25, 0.5, 0], ['colon', 0, -23, -17, 1.15, 0.6, 0], ['colon', 0, 23, -17, 1.15, 0.6, 1], ['colon', 0, -30, 5, 1.05, 0.62, 0], ['colon', 0, 30, 5, 1.05, 0.62, 1], ['colon', 0, -20, 27, 1.05, 0.62, 0], ['colon', 0, 20, 27, 1.05, 0.62, 1]],
    orryg: (() => { const o = []; for (const [d, r, v] of [[-135, 23.8, 0], [-45, 23.8, 0], [165, 18.9, 0], [195, 18.9, 0], [15, 18.9, 0], [-15, 18.9, 0], [-75, 18.6, 1], [-105, 18.6, 1], [135, 23.4, 1], [45, 23.4, 1], [75, 18.4, 1], [105, 18.4, 1]]) { const a = d * Math.PI / 180; o.push(['spire', v, Math.cos(a) * r, Math.sin(a) * r, v ? 0.7 : 0.95, 1, 0]); } return o; })() };
  const ASKY = {};
  function arenaNear(c, FX, T, id) { const C = FX && FX.C; if (!C || !(T > 0) || !c.canvas) return; const m = c.getTransform(), dk = Math.hypot(m.a, m.b) || 1, W = c.canvas.width / dk, H = c.canvas.height / dk;
    const AD = (typeof CATH !== 'undefined' && CATH && CATH.ARENAS && CATH.ARENAS[id]) || {}, R = (ARENA && ARENA.id === id && ARENA.R) || AD.R || 18, PC = HAS_W ? window.CATH_PIECES : null, cx = FX.sx(C.x), cy = FX.sy(C.y);
    const clip = grow => { c.beginPath(); c.rect(-W * 4, -H * 4, W * 9, H * 9); c.save(); c.translate(cx, cy); c.scale(T, T); if (PC && PC.outline) PC.outline(c, id, R, grow, true); else { c.moveTo(R + grow, 0); c.arc(0, 0, R + grow, 0, TAU); c.closePath(); } c.restore(); c.clip('evenodd'); };
    // the sky: one copy, outside the platform and its falling rim
    const k = Math.min(1.5, dk), key = Math.round(W) + 'x' + Math.round(H) + '|' + k + '|' + insideStep() + ribStep() + stillStep() + orbStep(); let sk = ASKY[id];
    if (!sk || sk.key !== key) { if (sk && sk.cv) sk.cv.width = sk.cv.height = 1; const t0 = now(), cv = mkc(W * k, H * k), g = cv.getContext('2d'); if (!g) { ASKY[id] = null; return; } g.scale(k, k); arenaScene(g, W, H, id, T); let cv2 = cv; if (lbOn()) { const t1 = now(), sm = soften(cv, 1.6, false); if (sm && sm !== cv) { cv.width = cv.height = 1; cv2 = sm; STATS.blurred = (STATS.blurred || 0) + 1; } STATS.blurMs = (STATS.blurMs || 0) + now() - t1; } sk = ASKY[id] = { key, cv: cv2 }; STATS.hd++; STATS.paintMs += now() - t0; }   /* v490 WV: the arena's sky softened once (lens blur) */
    c.save(); clip(1.3); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; /* v490 WV */ c.drawImage(sk.cv, 0, 0, c.canvas.width, c.canvas.height); c.restore();
    const L = NEAR[id] || [], ox = cx - W / 2, oy = cy - H / 2, put = it => { BLD = lbF(it[5]);   /* v490 WV */ const [name, v, dx, dy, s, f, fl] = it, sc = s * T * (0.55 + 0.45 * f), dim = f >= 1 ? (EV.inside > 0.5 ? 0.25 : 0) : clamp(1.15 - f * 1.25, 0.15, 0.6), P = PIC[name](pP(sc * dk), v, 0, Math.round(dim * 20) / 20); if (!P) return;
      const dw = P.w * sc, dh = P.h * sc, X = W / 2 + (ox + dx * T) * f, Y = H / 2 + (oy + dy * T) * f; if (X + dw / 2 < 0 || X - dw / 2 > W || Y < 0 || Y - dh > H) return;
      if (fl) { c.save(); c.translate(X, Y); c.scale(-1, 1); c.drawImage(P.cv, -dw / 2, -dh, dw, dh); c.restore(); } else c.drawImage(P.cv, X - dw / 2, Y - dh, dw, dh); STATS.near++; };
    for (const it of L) if (it[5] < 1) put(it); BLD = 0; /* v490 WV */ c.restore();
    // (on the platform's edge: the tall ones clipped at the coping, the short pinnacles laid whole)
    c.save(); clip(0.12); for (const it of L) if (it[5] >= 1 && !(it[0] === 'spire' && it[1])) put(it); c.restore(); for (const it of L) if (it[5] >= 1 && it[0] === 'spire' && it[1]) put(it); }
  function wrapOver(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__cathov) return; D.__cathov = 1; const oo = typeof D.overlay === 'function' ? D.overlay : null;
      D.overlay = function (c, FX, t, T) { if (!off() && !(HAS_W && window.__CATHSKY_HD === 0) && FX) { c.save(); try { arenaNear(c, FX, T, id); } catch (e) { if (!wrapOver.w && typeof console !== 'undefined') { wrapOver.w = 1; console.warn('CATH_SKY near', e); } } finally { c.restore(); } } if (oo) return oo.apply(this, arguments); }; } catch (e) {} }
  const freeHD = () => { for (const k in ASKY) { const s = ASKY[k]; if (s && s.cv) s.cv.width = s.cv.height = 1; delete ASKY[k]; } };
  function hookArena() { for (const id in MINE) { wrapDef(id); wrapOver(id); } }
  if (typeof setTimeout === 'function') setTimeout(() => hookArena(), 0);

  /* ======================= for the map card, a title, the studio sheet ======================= */
  function entrance(c, x, y, w, h) { const P = pP(Math.max(w / 16, h / 13) * kOf(c)), s = PIC.entrance(P, 0, 0, 0); if (!s) return false; const k = Math.max(w / s.cv.width, h / s.cv.height), dw = s.cv.width * k, dh = s.cv.height * k; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(s.cv, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); c.restore(); return true; }
  // a district of the city for a window (XP's four windows): district v (0..3), turned by quarter turns, in the box (x, y, w, h)
  function district(c, v, x, y, w, h, turns, dim) { const s = PIC.district(pP(Math.max(w, h) / 8 * kOf(c)), v | 0, 0, dim || 0); if (!s) return false; lay(c, s, x + w / 2, y + h / 2, Math.min(w, h) / 8.6, turns || 0, 0); return true; }
  function grass(c, X, Y, px) { const s = PIC.grass(pP(px * kOf(c))); if (!s) return false; lay(c, s, X, Y, px, 0, 0); return true; }
  async function studio(c, W, H, land, P) { c.fillStyle = '#05040A'; c.fillRect(0, 0, W, H); const LD = { cof: 'coffincity', orr: 'orrery', fun: 'funeral' }[land] || 'coffincity';
    if (P >= 100) { const id = { coffincity: 'irix', orrery: 'ulthess', funeral: 'orryg' }[LD]; let x = 10; for (const st2 of id === 'orryg' ? [0, 1, 2] : [0]) { EV.inside = [0, 0.5, 1][st2]; EV.ribs = st2 ? 1 : 0; c.save(); c.translate(x, 10); c.beginPath(); c.rect(0, 0, 390, 844); c.clip(); arenaScene(c, 390, 844, id, 48); c.restore(); x += 400; } EV.inside = 0; EV.ribs = 0; lay(c, PIC.entrance(30, 0, 0, 0), id === 'orryg' ? 1340 : 760, 300, 30); return; }
    const V = { W: 760, H, T: P, sx: x => x * P + 380, sy: y => y * P + H / 2, t: 12, land: LD, top: -30, bot: 40, ax: 0, ay: 0, k: 1, ent: null }; c.save(); c.beginPath(); c.rect(0, 0, 760, H); c.clip(); vista(c, V, {}); c.restore();
    let x = 780, y = 10; for (const [n, v, sz] of [['rib', 0, 14], ['district', 0], ['district', 1], ['district', 2], ['district', 3], ['stair', 0], ['eye', 0], ['eye', 1], ['eye', 2], ['eye', 3], ['pearl', 0], ['const', 0], ['arcade', 0], ['inv', 0], ['world', 1], ['grass', 0], ['entrance', 0]]) { const s = n === 'rib' ? PIC.rib(22, v, sz, 0) : PIC[n](22, v, 0, 0); if (!s) continue; if (x + s.cv.width > W) { x = 780; y += 190; } c.drawImage(s.cv, x, y); x += s.cv.width + 8; } }

  const API = { FLASH, flashNow: () => { FLASH.next = 0; }, set, get, onSky, vista, view, release, warm, LANDS, DEP, PIC, stageOf, install, hook: hookRift, OLDB, voidTile, darkLight, darkRects, entrance, district, grass, studio, arenaScene, lay, pP, WORLDS, arena: { hook: hookArena, MINE, NEAR, near: arenaNear, get hd() { return ASKY; }, get cur() { return ARENA; }, set cur(v) { ARENA = v; } },
    get LIVE() { return LIVE; }, set LIVE(v) { LIVE = v; }, get orb() { return ORB; },
    get stats() { return Object.assign({ cached: CACHE.size, px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) }, STATS); } };
  if (HAS_W) window.CATH_SKY = API;
  return API;
})();
