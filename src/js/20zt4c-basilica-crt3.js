/* ---------- v625 CY: the Calcite Courtyard's far view, painted for the screen it is seen on (Rift 09, land 2) ----------
   Why: the v619 B2 view (20zt4b) laid its layers out in tiles, as wide panoramas (96..140 tiles); a phone in portrait shows ~8 tiles
   across, so every layer was blown up: baked at <= 16 px a tile (its 1.5 Mpx budget spread over the whole panorama) and drawn at
   ~94 device px a tile, 6..20 times enlarged: the stars became soft squares, the crags and veils smeared walls and curtains.
   Here the courtyard is laid out in screen units (u = H/30, at most W/15) and every crisp layer is baked at the canvas's own device
   resolution, sized to the screen (strips about 1.3 screens wide, wrapping), and only drawn 1:1 each frame (offset for parallax,
   snapped to device pixels); soft layers (sky, mist, depth, light shafts) are baked at half resolution, where it does not show.
   The scene, far to near: a night sky with a dithered gradient, a faint milky band and a horizon glow; two star fields of round stars
   with soft halos (a few with a long faint cross); a pale moon with its halo; the far wall of the basilica across the courtyard (a
   two-tier arcade between buttresses and pinnacles, bell towers and domes, the openings lit faintly from inside, veils hung in some)
   with the great sealed eye in a rose-window apse at its middle, its seam leaking red light; soft moonlight shafts; bands of mist
   at the wall's foot; the courtyard floor far below with the glow of its purification basins; a nearer colonnade (runs of fluted
   calcite columns under their architraves, some broken, veils hanging between); near broken arches and pillars rising from the
   depths, dark with calcite rims; mist drifting in front; a few small calcite shards floating; motes. Atmospheric perspective: the
   farther a layer, the more of the night's lavender haze it takes.
   Budget: the baked pictures are kept under ~4 Mpx (6 on big screens; lowFx 1.2 Mpx at 1x, its extras dropped); a screen or
   resolution change bakes a new set (at most two pictures a frame; warm() at the stage's preload bakes them first).
   Hooks: BAS_SKY2.draw / warm / release hand the courtyard here (window.__BCRT3 = 0: the v619 view). API: global BAS_CRT3. */
var BAS_CRT3 = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const stillFx = () => { try { return !!(typeof reduceMotion !== 'undefined' && reduceMotion) || !!(HAS_W && window.__BSKY_STILL === 1); } catch (e) { return false; } };
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const md = (a, n) => ((a % n) + n) % n;
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const hex = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (h, a) => { const q = hex(h); return `rgba(${q[0]},${q[1]},${q[2]},${clamp(a, 0, 1).toFixed(3)})`; };
  const mix = (h1, h2, u) => { const a = hex(h1), b = hex(h2); return '#' + [0, 1, 2].map(i => Math.round(lerp(a[i], b[i], u)).toString(16).padStart(2, '0')).join(''); };
  const RNG = s => { let q = (s | 0) * 2654435761 >>> 0 || 1; return () => { q ^= q << 13; q >>>= 0; q ^= q >>> 17; q ^= q << 5; q >>>= 0; return q / 4294967296; }; };
  const hs = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  // value noise periodic along x (integer period px cells), and its fbm
  function vn(x, y, px, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); let x0 = xi, x1 = xi + 1; if (px > 0) { x0 = md(x0, px); x1 = md(x1, px); }
    const a = hs(x0, yi, s), b = hs(x1, yi, s), c = hs(x0, yi + 1, s), d = hs(x1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fb(x, y, per, f0, s, oct) { let a = 0, w = 0.5, tw = 0; for (let o = 0; o < oct; o++) { const px = Math.max(1, Math.round(per * f0 * (1 << o))), f = px / per; a += w * vn(x * f, y * f0 * (1 << o), px, s + o * 7); tw += w; w *= 0.5; } return a / tw; }
  const STATS = { painted: 0, paintMs: 0, frames: 0, draws: 0, pending: 0, freed: 0, last: {} };

  /* ======================= the palette (BAS calcite / ochre / red, under the courtyard's lavender night) ======================= */
  const C = { zen: '#04040F', sky1: '#08081E', sky2: '#111136', sky3: '#1C1C4C', sky4: '#302E74', hor: '#4C4A94', mist: '#5A58A0', mistHi: '#C9C5EC',
    deep1: '#2A2866', deep2: '#16163E', deep3: '#0A0A24', deep4: '#05051A',
    calc: '#D8D1BB', calcHi: '#F0EBDB', ochre: '#A18E65', ochreHi: '#C4B38C', red: '#BF675D', redHi: '#E08A7E', lav: '#C9C5EC', lavHi: '#E4E2F4', navy: '#1C1C40', ink: '#0C0C24' };

  /* ======================= the geometry of a screen ======================= */
  // u: the scene's unit (CSS px); bays of the far wall 3.2 u, columns 1.6 u; strips a whole number of them, ~1.3 screens wide
  function geo(W, H, kv) { const u = clamp(Math.min(H / 30, W / 15), 12, 42), lf = lowFx(), bay = 3.2, col = 1.6;
    const PWu = Math.ceil(Math.max(W * 1.3 / u, 22) / bay) * bay, PCu = Math.ceil(Math.max(W * 1.45 / u, 26) / col) * col, PDu = Math.max(PWu, Math.ceil(W * 1.2 / u)), PNu = Math.ceil(Math.max(W * 1.8 / u, 30)), PMu = Math.ceil(Math.max(W * 1.25 / u, 24));
    const g = { W, H, u, PWu, PCu, PDu, PNu, PMu, lf, Hs: H * 1.9, STu: Math.round(clamp(W * 0.62, 200, 420)) };
    // the area of the crisp and the soft pictures at 1 device px a CSS px: a bake resolution under the budget
    const crisp = (PWu * 18.4 + 14 * 12 * 0.67 + PCu * 10.2) * u * u + 3 * 7 * 15 * u * u * (lf ? 0 : 1) + 2 * g.STu * g.STu + 25 * u * u + (lf ? 0 : 2 * 3 * 4 * u * u),
      soft = W * g.Hs + (PDu * 24 + PMu * (4 + 5) + (lf ? 0 : PMu * 6 + 17 * 27)) * u * u;
    const BUD = lf ? 1.2e6 : W * H * kv * kv > 2.6e6 ? 6.5e6 : 5.2e6, kmax = lf ? Math.min(kv, 1) : Math.min(kv, 2);
    g.K = Math.max(0.75, Math.min(kmax, Math.sqrt(BUD / Math.max(1, crisp + soft * 0.25))));
    g.Ks = Math.max(0.5, g.K * 0.5); g.key = `${Math.round(W)}x${Math.round(H)}@${g.K.toFixed(3)}${lf ? 'L' : ''}`; return g; }

  /* ======================= strips: wrapping pictures in units u, the horizon at y0 ======================= */
  // S: { cv, c, K, u, per (u), up (u above the horizon), dn (u below), Wd, Hd (device px) }
  function strip(g, per, up, dn, K) { const Wd = Math.round(per * g.u * K), Hd = Math.ceil((up + dn) * g.u * K), cv = mkc(Wd, Hd), c = cv.getContext('2d'); return { cv, c, K, u: g.u, per, up, dn, Wd, Hd, sx: Wd / per }; }
  const tu = S => S.c.setTransform(S.sx, 0, 0, S.u * S.K, 0, S.up * S.u * S.K);   // (x scaled so the period is a whole number of device px)
  // draw a piece at x and at its twin across the seam (its random draws made before, so both copies match)
  const wr = (S, x, w, f) => { f(x); if (x - w < 0) f(x + S.per); if (x + w > S.per) f(x - S.per); };
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [o, col, a] of stops) g.addColorStop(clamp(o, 0, 1), a == null ? col : rgba(col, a)); return g; }
  function blob(c, x, y, r, col, a, sy) { if (!(r > 0)) return; c.save(); c.translate(x, y); if (sy) c.scale(1, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.4, rgba(col, a * 0.45)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); }
  function poly(c, pts, fill) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } }
  // a vertical fade of the picture's alpha between y0 and y1 (units): keep 1 above y0, 0 below y1 (or the other way, inv)
  function fadeY(S, y0, y1, inv) { const c = S.c; tu(S); c.save(); c.globalCompositeOperation = 'destination-in'; c.fillStyle = lin(c, 0, y0, 0, y1, inv ? [[0, '#000', 0], [1, '#000', 1]] : [[0, '#000', 1], [1, '#000', 0]]); c.fillRect(-1, -S.up - 1, S.per + 2, S.up + S.dn + 2); c.restore(); }
  // haze laid over what is painted (atmospheric perspective): a colour by height, on the picture's own pixels only
  function haze(S, stops) { const c = S.c; tu(S); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = lin(c, 0, -S.up, 0, S.dn, stops.map(([y, col, a]) => [(y + S.up) / (S.up + S.dn), col, a])); c.fillRect(-1, -S.up - 1, S.per + 2, S.up + S.dn + 2); c.restore(); }
  // fine grain over the opaque pixels (calcite is a grainy stone; it also breaks gradients' bands)
  function grain(S, k) { const c = S.c, im = c.getImageData(0, 0, S.Wd, S.Hd), d = im.data; for (let i = 0, p = 0; i < d.length; i += 4, p++) { if (d[i + 3] < 8) continue; const n = (hs(p % S.Wd, (p / S.Wd) | 0, 17) - 0.5) * k; d[i] = clamp(d[i] + n, 0, 255); d[i + 1] = clamp(d[i + 1] + n, 0, 255); d[i + 2] = clamp(d[i + 2] + n * 1.1, 0, 255); } c.putImageData(im, 0, 0); }

  /* ======================= the painters ======================= */
  // the sky: a screen-wide picture (half resolution), the horizon at 55 % of its height: a dithered gradient, the milky band, the
  // faint luminous veils high up, the glow along the horizon
  function paintSky(g) { const K = g.Ks, Wc = g.W, Hc = g.Hs, cv = mkc(Wc * K, Hc * K), c = cv.getContext('2d'), u = g.u, y0 = Hc * 0.55, Y = ly => (y0 + ly * u) / Hc;
    c.setTransform(K, 0, 0, K, 0, 0);
    c.fillStyle = lin(c, 0, 0, 0, Hc, [[0, C.zen], [Y(-26), C.zen], [Y(-17), C.sky1], [Y(-10), C.sky2], [Y(-5), C.sky3], [Y(-1.6), C.sky4], [Y(0), C.hor], [Y(1.2), '#3C3A82'], [Y(4), '#25235E'], [Y(10), '#121238'], [Y(18), C.deep4], [1, C.deep4]]); c.fillRect(0, 0, Wc, Hc);
    blob(c, Wc * 0.5, y0, Math.max(Wc, 16 * u) * 0.75, '#6A68B0', 0.35, 0.16); blob(c, Wc * 0.5, y0 - 0.5 * u, Math.max(Wc, 14 * u) * 0.5, '#8E8AD0', 0.18, 0.12);
    // the soft features (the band, the veils) worked out at ~7 px a unit over the upper sky only and laid on enlarged: they have no edge
    { const q = 7 / u, Wo = Math.ceil(Wc * q), y1 = y0 - 3 * u, Ho = Math.ceil(y1 * q), ov = mkc(Wo, Ho), oc = ov.getContext('2d'), im = oc.createImageData(Wo, Ho), d = im.data, A = hex('#A8A4E0'), B = hex('#E6DCCA'), V1 = hex('#8C88D4'), V2 = hex('#B4D0E2'), per = Wc / u;
    for (let y = 0; y < Ho; y++) { const ly = (y / q - y0) / u; for (let x = 0; x < Wo; x++) { const i = (y * Wo + x) * 4, lx = x / q / u; let r = 0, gg = 0, b = 0, al = 0;
      // the milky band, slanting across the high sky: a soft core, broken by dark lanes
      const cy = -13 - (lx / per - 0.5) * 7 + 1.2 * Math.sin(lx * 0.35), dd = (ly - cy) / 3.2; if (dd > -2.4 && dd < 2.4) { const n = fb(lx, ly, per, 0.35, 501, 4), lane = ss(0.55, 0.72, fb(lx, ly * 1.7, per, 0.6, 507, 3)), core = Math.exp(-dd * dd * 1.3), a = clamp(core * (0.2 + 0.7 * n) * (1 - 0.6 * lane * Math.exp(-dd * dd * 3)), 0, 1) * 0.3 * ss(-4, -8, ly), w2 = ss(0.45, 0.8, n);
        r = lerp(A[0], B[0], w2); gg = lerp(A[1], B[1], w2); b = lerp(A[2], B[2], w2); al = a; }
      // thin luminous veils hanging high in the night: soft folds, their hem the brightest, fading upward
      const hem = -18.5 + 2.2 * fb(lx, 0.5, per, 0.08, 611, 2) + 0.6 * Math.sin(lx * 0.9), k = (hem - ly) / 7; if (k > -0.08 && k < 1.1) { const fold = fb(lx, 0.3, per, 0.7, 605, 3), band = ss(0.42, 0.66, fb(lx, 0.7, per, 0.09, 609, 2)), a = band * (0.25 + 0.75 * fold * fold) * (0.35 + 0.65 * Math.exp(-Math.max(0, k) * 5)) * (1 - ss(0.3, 1.1, k)) * ss(-0.08, 0.04, k) * 0.16, w2 = clamp(k * 1.4, 0, 1);
        const A2 = a + al * (1 - a); if (A2 > 0) { r = (lerp(V2[0], V1[0], w2) * a + r * al * (1 - a)) / A2; gg = (lerp(V2[1], V1[1], w2) * a + gg * al * (1 - a)) / A2; b = (lerp(V2[2], V1[2], w2) * a + b * al * (1 - a)) / A2; al = A2; } }
      d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255 * al * ss(0, 2.5, (y1 / u - y / q / u)); } }
    oc.putImageData(im, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(ov, 0, 0, Wo, Ho, 0, 0, Wc * K, y1 * K); }
    { const im = c.getImageData(0, 0, cv.width, cv.height), d = im.data; for (let i = 0, p = 0; i < d.length; i += 4, p++) { const n = (hs(p, 7, 3) + hs(p, 9, 4) - 1) * 2.2; d[i] = clamp(d[i] + n, 0, 255); d[i + 1] = clamp(d[i + 1] + n, 0, 255); d[i + 2] = clamp(d[i + 2] + n, 0, 255); } c.putImageData(im, 0, 0); }   // (dither: no bands)
    return { cv, K, w: Wc, h: Hc, y0 }; }
  // a star field tile (device resolution): round stars, each a core and a soft halo; the brightest with a long faint cross
  function paintStars(g, j) { const K = g.K, S = Math.round(g.STu * (j ? 0.83 : 1)), Sd = Math.round(S * K), cv = mkc(Sd, Sd), c = cv.getContext('2d'), R = RNG(31 + j * 17), n = Math.round(S * S / (j ? 2200 : 1100));
    c.setTransform(K, 0, 0, K, 0, 0);
    for (let i = 0; i < n; i++) { const x = R() * S, y = R() * S, b = Math.pow(R(), j ? 3.2 : 2.4), hue = R(), col = hue < 0.6 ? '#FFFFFF' : hue < 0.85 ? C.lavHi : '#F2E4C8', a = (j ? 0.45 : 0.6) + 0.4 * R(), r = 0.32 + b * 0.95, flare = b > 0.86 && !j;
      for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy, ext = flare ? 9 : r * 5; if (X < -ext || X > S + ext || Y < -ext || Y > S + ext) continue;
        if (b > 0.35) blob(c, X, Y, r * (4 + 4 * b), b > 0.7 ? C.lav : '#A8A4E0', 0.12 + 0.2 * b);
        if (flare) { c.save(); c.translate(X, Y); for (const rot of [0, Math.PI / 2]) { c.rotate(rot); c.fillStyle = lin(c, -9, 0, 9, 0, [[0, col, 0], [0.5, col, 0.35], [1, col, 0]]); c.fillRect(-9, -0.18, 18, 0.36); } c.restore(); }
        const gr = c.createRadialGradient(X, Y, 0, X, Y, r * 1.6); gr.addColorStop(0, rgba('#FFFFFF', a)); gr.addColorStop(0.45, rgba(col, a * 0.85)); gr.addColorStop(1, rgba(col, 0)); c.fillStyle = gr; c.beginPath(); c.arc(X, Y, r * 1.6, 0, TAU); c.fill(); } }
    return { cv, K, w: S, h: S }; }
  function paintMoon(g) { const K = g.K, u = g.u, w = 5 * u, cv = mkc(w * K, w * K), c = cv.getContext('2d'), o = w / 2, r = 0.78 * u; c.setTransform(K, 0, 0, K, 0, 0);
    blob(c, o, o, 2.5 * u, '#8A86C8', 0.32); blob(c, o, o, 1.3 * u, C.lav, 0.4);
    c.strokeStyle = rgba(C.lav, 0.12); c.lineWidth = 0.06 * u; c.beginPath(); c.arc(o, o, 1.75 * u, 0, TAU); c.stroke();
    const gr = c.createRadialGradient(o - r * 0.35, o - r * 0.35, r * 0.1, o, o, r); gr.addColorStop(0, '#FCFBFF'); gr.addColorStop(0.7, C.lavHi); gr.addColorStop(1, '#B8B4DC'); c.fillStyle = gr; c.beginPath(); c.arc(o, o, r, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(o, o, r, 0, TAU); c.clip(); const R = RNG(17); for (let i = 0; i < 11; i++) { const a = R() * TAU, rr = R() * r * 0.8, s = r * (0.06 + R() * 0.16); c.fillStyle = rgba('#A8A4D0', 0.12 + R() * 0.16); c.beginPath(); c.arc(o + Math.cos(a) * rr, o + Math.sin(a) * rr, s, 0, TAU); c.fill(); }
    c.fillStyle = lin(c, o - r, 0, o + r, 0, [[0, '#26245A', 0], [0.55, '#26245A', 0], [1, '#26245A', 0.55]]); c.fillRect(o - r, o - r, r * 2, r * 2); c.restore(); return { cv, K, w, h: w }; }

  /* ---- the far wall across the courtyard (crisp; heavy haze) ---- */
  const FW = { wall: '#34326E', lit: '#5C5AA2', sh: '#2A2860', rim: '#B8B4E4', vd: '#1C1A46', glow: '#6E6AB4', roof: '#28265C', ochre: '#8A7E8A' };
  function paintWall(g) { const S = strip(g, g.PWu, 15.4, 3, g.K), c = S.c, per = S.per, bays = Math.round(per / 3.2), R = RNG(71); tu(S);
    const towers = new Set(), nt = Math.max(2, Math.round(bays / 3.5)); for (let k = 0; k < nt; k++) towers.add(clamp(Math.round(2 + k * (bays - 5) / Math.max(1, nt - 1)), 2, bays - 3));   // (none at the strip's seam, where the eye stands, nor just left of it, where the moon hangs)
    // the basilica's great dome far behind, rising over the eye's apse; the nave roofs running off either side of it
    { const dc = mix(FW.wall, C.mist, 0.3), dl = mix(FW.lit, C.mist, 0.3); wr(S, 0, 9, x => { poly(c, [x - 9, -6.4, x - 6.2, -8.6, x + 6.2, -8.6, x + 9, -6.4], dc); c.fillStyle = dc; c.fillRect(x - 6.2, -9.6, 12.4, 1.2); c.beginPath(); c.ellipse(x, -9.6, 5.6, 3.6, 0, Math.PI, TAU); c.fill();
      c.fillStyle = dl; c.beginPath(); c.ellipse(x - 1.9, -10.9, 1.5, 2.0, -0.45, 0, TAU); c.globalAlpha = 0.45; c.fill(); c.globalAlpha = 1; c.strokeStyle = rgba(FW.rim, 0.28); c.lineWidth = 0.08; c.beginPath(); c.ellipse(x, -9.6, 5.6, 3.6, 0, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
      c.strokeStyle = rgba(FW.vd, 0.35); c.lineWidth = 0.06; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x + k * 1.5, -9.6); c.quadraticCurveTo(x + k * 1.05, -12.4, x, -13.2); c.stroke(); }
      c.fillStyle = dc; c.fillRect(x - 0.55, -14.2, 1.1, 1.1); c.beginPath(); c.arc(x, -14.2, 0.55, Math.PI, TAU); c.fill(); c.fillRect(x - 0.06, -15.2, 0.12, 0.6); blob(c, x, -13.6, 0.5, C.ochreHi, 0.35); }); }
    c.fillStyle = FW.wall; c.fillRect(-1, -6.4, per + 2, 9.5); for (let y = -5.8; y < 2.6; y += 0.55) { c.fillStyle = rgba(FW.vd, 0.16); c.fillRect(-1, y, per + 2, 0.035); }
    for (let i = 0; i < bays; i++) { const x = i * 3.2, veil = R() < 0.35, lamp = !veil && R() < 0.25, vk = R(), tw = towers.has(i), dome = R() < 0.5, th = 10.6 + R() * 1.2;
      wr(S, x, 3.4, x => {
        if (tw) { c.fillStyle = FW.wall; c.fillRect(x + 0.25, -th, 2.7, th); c.fillStyle = FW.lit; c.fillRect(x + 0.25, -th, 0.5, th); c.fillStyle = FW.sh; c.fillRect(x + 2.45, -th, 0.5, th);
          for (const [yy, hh, w] of [[-th + 1.0, 1.8, 0.7], [-th + 3.6, 1.4, 0.5]]) { c.fillStyle = FW.vd; c.beginPath(); c.moveTo(x + 1.6 - w / 2, yy + hh); c.lineTo(x + 1.6 - w / 2, yy + w / 2); c.arc(x + 1.6, yy + w / 2, w / 2, Math.PI, TAU); c.lineTo(x + 1.6 + w / 2, yy + hh); c.fill(); }
          c.fillStyle = FW.rim; c.globalAlpha = 0.35; c.fillRect(x + 0.1, -th - 0.15, 3.0, 0.12); c.globalAlpha = 1; c.fillStyle = FW.roof;
          if (dome) { c.beginPath(); c.ellipse(x + 1.6, -th, 1.3, 1.5, 0, Math.PI, TAU); c.fill(); c.fillStyle = FW.lit; c.beginPath(); c.ellipse(x + 1.25, -th - 0.55, 0.35, 0.7, -0.3, 0, TAU); c.globalAlpha = 0.5; c.fill(); c.globalAlpha = 1; c.fillStyle = FW.roof; c.fillRect(x + 1.45, -th - 2.3, 0.3, 0.9); poly(c, [x + 1.4, -th - 2.3, x + 1.6, -th - 3.0, x + 1.8, -th - 2.3], FW.roof); }
          else { poly(c, [x + 0.15, -th, x + 1.6, -th - 3.0, x + 3.05, -th], FW.roof); poly(c, [x + 0.15, -th, x + 1.6, -th - 3.0, x + 1.3, -th], FW.lit); } }
        // the lower arcade: a tall round-headed opening, lit faintly from inside (the courtyard beyond), a veil or a lamp in some
        c.fillStyle = FW.vd; c.beginPath(); c.moveTo(x + 0.5, 3.2); c.lineTo(x + 0.5, -2.5); c.arc(x + 1.6, -2.5, 1.1, Math.PI, TAU); c.lineTo(x + 2.7, 3.2); c.closePath(); c.fill();
        c.save(); c.clip(); c.fillStyle = lin(c, 0, 3.0, 0, -1.0, [[0, FW.glow, 0.42], [1, FW.glow, 0]]); c.fillRect(x + 0.4, -4, 2.4, 7.4);
        if (veil) { c.fillStyle = lin(c, 0, -3.4, 0, 1.6, [[0, C.lav, 0.35], [0.7, C.lav, 0.16], [1, C.lavHi, 0.42]]); c.beginPath(); c.moveTo(x + 0.6, -2.6); c.arc(x + 1.6, -2.6, 1.0, Math.PI, TAU); c.lineTo(x + 2.6, 1.1 + vk * 0.4); c.quadraticCurveTo(x + 1.6, 1.6, x + 0.6, 1.0); c.closePath(); c.fill();
          c.strokeStyle = rgba(FW.vd, 0.35); c.lineWidth = 0.05; for (const fx of [0.95, 1.4, 1.85, 2.25]) { c.beginPath(); c.moveTo(x + fx, -2.8); c.lineTo(x + fx + 0.04, 1.2); c.stroke(); } }
        if (lamp) { blob(c, x + 1.6, -0.4, 1.0, C.ochreHi, 0.45); c.fillStyle = rgba('#F0DCA8', 0.9); c.fillRect(x + 1.53, -0.75, 0.14, 0.4); }
        c.restore();
        c.strokeStyle = rgba(FW.rim, 0.4); c.lineWidth = 0.08; c.beginPath(); c.arc(x + 1.6, -2.5, 1.18, Math.PI, Math.PI * 1.55); c.stroke(); c.strokeStyle = rgba(FW.sh, 0.9); c.beginPath(); c.arc(x + 1.6, -2.5, 1.18, Math.PI * 1.55, TAU); c.stroke();
        // the upper gallery: two small arches; the cornice
        for (const ax of [0.95, 2.25]) { c.fillStyle = FW.vd; c.beginPath(); c.moveTo(x + ax - 0.38, -4.0); c.lineTo(x + ax - 0.38, -4.95); c.arc(x + ax, -4.95, 0.38, Math.PI, TAU); c.lineTo(x + ax + 0.38, -4.0); c.fill(); }
        c.fillStyle = FW.sh; c.fillRect(x - 0.1, -3.9, 3.4, 0.16); c.fillStyle = FW.rim; c.globalAlpha = 0.3; c.fillRect(x - 0.1, -3.95, 3.4, 0.05); c.globalAlpha = 1;
        // the buttress at the bay's edge, its pinnacle
        c.fillStyle = FW.lit; c.fillRect(x - 0.3, -8.1, 0.3, 11.3); c.fillStyle = FW.sh; c.fillRect(x, -8.1, 0.3, 11.3);
        for (const yy of [-3.9, 0.4]) { c.fillStyle = FW.sh; c.fillRect(x - 0.38, yy, 0.76, 0.22); c.fillStyle = rgba(FW.rim, 0.35); c.fillRect(x - 0.38, yy, 0.38, 0.06); }
        poly(c, [x - 0.3, -8.1, x, -9.6, x, -8.1], FW.lit); poly(c, [x, -8.1, x, -9.6, x + 0.3, -8.1], FW.sh); c.fillStyle = FW.roof; c.fillRect(x - 0.03, -10.0, 0.06, 0.45); }); }
    c.fillStyle = FW.sh; c.fillRect(-1, -6.62, per + 2, 0.3); c.fillStyle = rgba(FW.rim, 0.42); c.fillRect(-1, -6.66, per + 2, 0.07);
    for (let x = 0.2; x < per; x += 0.4) { c.fillStyle = rgba(FW.vd, 0.6); c.fillRect(x, -6.32, 0.18, 0.14); }   // (the dentils)
    haze(S, [[-15.4, C.mist, 0.12], [-6, C.mist, 0.06], [-1, C.mist, 0.22], [1.6, C.mist, 0.7], [3, C.mist, 0.95]]); fadeY(S, 1.9, 3.0); grain(S, 5);
    return S; }
  // the great sealed eye in a rose-window apse rising over the far wall's middle
  function paintEye(g) { const K = g.K, u = g.u * 0.72, w = 14, h = 12, cv = mkc(w * u * K, h * u * K), c = cv.getContext('2d'), cx = 7, cy = 6.6, R = RNG(91); c.setTransform(u * K, 0, 0, u * K, 0, 0);
    // (the apse: a gable of wall round a great circular frame; its foot meets the wall's cornice at y 12.5 - 1.3)
    const fb2 = cy + 2.6; c.fillStyle = FW.wall; c.beginPath(); c.arc(cx, cy, 5.1, Math.PI, TAU); c.lineTo(cx + 5.1, fb2); c.lineTo(cx - 5.1, fb2); c.closePath(); c.fill(); c.beginPath(); c.arc(cx, cy, 5.1, 0, TAU); c.fill();
    c.fillStyle = FW.lit; c.fillRect(cx - 5.6, cy, 0.5, fb2 - cy); c.fillStyle = FW.sh; c.fillRect(cx + 5.1, cy, 0.5, fb2 - cy); poly(c, [cx - 5.6, cy, cx - 5.35, cy - 1.6, cx - 5.1, cy], FW.lit); poly(c, [cx + 5.1, cy, cx + 5.35, cy - 1.6, cx + 5.6, cy], FW.sh);
    c.strokeStyle = lin(c, cx - 5, cy - 5, cx + 5, cy + 5, [[0, FW.rim, 0.65], [0.55, FW.rim, 0.1], [1, FW.sh, 0.8]]); c.lineWidth = 0.22; c.beginPath(); c.arc(cx, cy, 4.95, 0, TAU); c.stroke();
    c.lineWidth = 0.05; for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; c.strokeStyle = rgba(FW.vd, 0.55); c.beginPath(); c.moveTo(cx + Math.cos(a) * 4.15, cy + Math.sin(a) * 4.15); c.lineTo(cx + Math.cos(a) * 4.8, cy + Math.sin(a) * 4.8); c.stroke(); }
    { const gr = c.createRadialGradient(cx, cy, 0.5, cx, cy, 4.1); gr.addColorStop(0, '#2E2C66'); gr.addColorStop(1, '#1A1A44'); c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, 4.1, 0, TAU); c.fill(); }
    c.strokeStyle = lin(c, cx - 4, cy - 4, cx + 4, cy + 4, [[0, FW.rim, 0.5], [0.6, FW.rim, 0.08], [1, FW.sh, 0.6]]); c.lineWidth = 0.14; c.beginPath(); c.arc(cx, cy, 3.75, 0, TAU); c.stroke();
    // the brow ridges, carved over the lid
    for (let k = 0; k < 2; k++) { c.strokeStyle = rgba(FW.vd, 0.8); c.lineWidth = 0.16; c.beginPath(); c.ellipse(cx, cy + 0.35, 3.2 - k * 0.0, 2.55 + k * 0.42, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); c.strokeStyle = rgba(FW.rim, 0.32); c.lineWidth = 0.06; c.beginPath(); c.ellipse(cx, cy + 0.27, 3.2, 2.55 + k * 0.42, 0, Math.PI * 1.14, Math.PI * 1.86); c.stroke(); }
    // the lids: heavy calcite, the upper lit from above-left, the lower in shadow
    const ew = 3.05, up = () => { c.beginPath(); c.moveTo(cx - ew, cy); c.bezierCurveTo(cx - ew * 0.5, cy - 2.4, cx + ew * 0.5, cy - 2.4, cx + ew, cy); c.quadraticCurveTo(cx, cy + 0.85, cx - ew, cy); c.closePath(); };
    c.fillStyle = 'rgba(16,16,44,.45)'; c.beginPath(); c.ellipse(cx, cy + 0.1, ew + 0.25, 1.75, 0, 0, TAU); c.fill();
    up(); c.fillStyle = lin(c, cx - 2, cy - 2, cx + 1, cy + 0.6, [[0, '#8682BC'], [0.45, '#5E5C9C'], [1, '#383674']]); c.fill();
    c.save(); up(); c.clip(); for (let k = 1; k <= 2; k++) { const yk = cy - 2.0 + k * 0.62; c.strokeStyle = rgba(FW.vd, 0.6); c.lineWidth = 0.08; c.beginPath(); c.moveTo(cx - ew, cy); c.bezierCurveTo(cx - ew * 0.5, yk - 0.9, cx + ew * 0.5, yk - 0.9, cx + ew, cy); c.stroke(); c.strokeStyle = rgba(C.lavHi, 0.22); c.lineWidth = 0.04; c.beginPath(); c.moveTo(cx - ew + 0.2, cy - 0.06); c.bezierCurveTo(cx - ew * 0.5, yk - 0.98, cx + ew * 0.5, yk - 0.98, cx + ew - 0.2, cy - 0.06); c.stroke(); }
      blob(c, cx - 1.1, cy - 1.4, 1.6, C.lavHi, 0.18, 0.5); for (let i = 0; i < 4; i++) { let x = cx + (R() - 0.5) * 4, y = cy - 1.6 + R() * 0.6; c.strokeStyle = rgba(FW.vd, 0.6); c.lineWidth = 0.035; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 3; j++) { x += (R() - 0.5) * 0.6; y += 0.15 + R() * 0.25; c.lineTo(x, y); } c.stroke(); } c.restore();
    const lo = () => { c.beginPath(); c.moveTo(cx - ew, cy); c.quadraticCurveTo(cx, cy + 0.85, cx + ew, cy); c.bezierCurveTo(cx + ew * 0.5, cy + 1.9, cx - ew * 0.5, cy + 1.9, cx - ew, cy); c.closePath(); };
    lo(); c.fillStyle = lin(c, 0, cy, 0, cy + 1.6, [[0, '#3A3874'], [1, '#24225A']]); c.fill();
    // the seam, red light leaking from behind the sealed lid; the lash grooves cut under it
    blob(c, cx, cy + 0.42, 3.2, C.red, 0.42, 0.22); blob(c, cx, cy + 0.42, 1.3, C.redHi, 0.5, 0.3);
    c.strokeStyle = rgba(C.redHi, 0.9); c.lineWidth = 0.07; c.beginPath(); c.moveTo(cx - ew + 0.1, cy + 0.02); c.quadraticCurveTo(cx, cy + 0.86, cx + ew - 0.1, cy + 0.02); c.stroke();
    c.strokeStyle = rgba('#FFD8CC', 0.7); c.lineWidth = 0.03; c.beginPath(); c.moveTo(cx - 1.4, cy + 0.33); c.quadraticCurveTo(cx, cy + 0.6, cx + 1.4, cy + 0.33); c.stroke();
    c.strokeStyle = rgba(FW.vd, 0.85); c.lineWidth = 0.07; for (let i = -4; i <= 4; i++) { const t2 = i / 4.6, lx = cx + t2 * ew * 0.86, ly = cy + 0.42 * (1 - t2 * t2) + 0.08; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + t2 * 0.35, ly + 0.75 - Math.abs(t2) * 0.25); c.stroke(); }
    // two slim columns flanking the frame, and the frame's keystone
    for (const s of [-1, 1]) { const x = cx + s * 5.1; c.fillStyle = s < 0 ? FW.lit : FW.sh; c.fillRect(x - 0.14, cy - 1.2, 0.28, fb2 - cy + 1.2); c.fillStyle = FW.rim; c.globalAlpha = 0.4; c.fillRect(x - 0.22, cy - 1.36, 0.44, 0.12); c.globalAlpha = 1; }
    poly(c, [cx - 0.45, cy - 5.25, cx + 0.45, cy - 5.25, cx + 0.3, cy - 4.1, cx - 0.3, cy - 4.1], FW.lit);
    const S = { cv, c, K, u, per: w, up: 0, dn: h, Wd: cv.width, Hd: cv.height, sx: u * K };
    c.setTransform(u * K, 0, 0, u * K, 0, 0); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = lin(c, 0, 0, 0, h, [[0, C.mist, 0.26], [0.6, C.mist, 0.16], [1, C.mist, 0.34]]); c.fillRect(0, 0, w, h); c.restore();
    grain(S, 4); return { cv, K, w: w * u, h: h * u, cy: cy * u }; }
  // soft moonlight falling in wide shafts from the upper left (half resolution, drawn added)
  function paintShafts(g) { const K = g.Ks, u = g.u, w = 17, h = 27, cv = mkc(w * u * K, h * u * K), c = cv.getContext('2d'); c.setTransform(u * K, 0, 0, u * K, 0, 0);
    for (const [x0, bw, a] of [[3.2, 2.2, 0.14], [7.4, 3.4, 0.1], [11.6, 1.6, 0.12]]) { c.save(); c.translate(x0, 0); c.transform(1, 0, 0.3, 1, 0, 0); c.fillStyle = lin(c, -bw / 2, 0, bw / 2, 0, [[0, C.lavHi, 0], [0.35, C.lavHi, a], [0.65, C.lavHi, a], [1, C.lavHi, 0]]); c.fillRect(-bw / 2, 0, bw, h); c.restore(); }
    c.save(); c.globalCompositeOperation = 'destination-in'; c.fillStyle = lin(c, 0, 0, 0, h, [[0, '#000', 0], [0.12, '#000', 0.8], [0.6, '#000', 0.55], [1, '#000', 0]]); c.fillRect(0, 0, w, h); c.restore(); return { cv, K, w: w * u, h: h * u }; }
  // a band of mist (half resolution): torn wisps by noise, brighter where thick; wraps
  function paintMist(g, o) { const S = strip(g, g.PMu, o.up, o.dn, g.Ks), { Wd, Hd } = S, im = S.c.getImageData(0, 0, Wd, Hd), d = im.data, A = hex(o.col), B = hex(o.hi), per = S.per, pu = 1 / (S.u * S.K);
    for (let y = 0; y < Hd; y++) { const ly = y * pu - S.up, prof = ss(o.y0, o.y1, ly) * (1 - ss(o.y2, o.y3, ly)); if (prof <= 0.002) continue;
      for (let x = 0; x < Wd; x++) { const lx = x / S.sx, n = fb(lx, ly * 2.4, per, o.f || 0.22, o.seed, 4), m = ss(o.thr || 0.42, (o.thr || 0.42) + 0.3, n + 0.18 * (fb(lx, ly, per, 0.06, o.seed + 9, 2) - 0.5)), a = prof * m * o.a; if (a <= 0.003) continue;
        const i = (y * Wd + x) * 4, w2 = clamp(m * 0.9 + (1 - ss(o.y0, o.y2, ly)) * 0.2, 0, 1); d[i] = lerp(A[0], B[0], w2); d[i + 1] = lerp(A[1], B[1], w2); d[i + 2] = lerp(A[2], B[2], w2); d[i + 3] = 255 * clamp(a, 0, 1); } }
    S.c.putImageData(im, 0, 0); return S; }
  // the courtyard floor far below (half resolution): haze over the deep, the purification basins' glow, wide pale steps
  function paintDepth(g) { const S = strip(g, g.PDu, 1, 24, g.Ks), c = S.c, per = S.per, u = S.u, R = RNG(121); tu(S);
    c.fillStyle = lin(c, 0, -1, 0, 24, [[0, C.mist, 0], [0.06, '#4A4890', 0.9], [0.14, '#34327A'], [0.3, C.deep1], [0.5, C.deep2], [0.75, C.deep3], [1, C.deep4]]); c.fillRect(-1, -1, per + 2, 25);
    // the wide pale steps down into the court, each a faint lit edge and its shadow
    for (let k = 0; k < 2; k++) { const yy = 2.2 + k * 1.6, a = 0.12 - k * 0.04; c.fillStyle = rgba(C.lav, a * 0.6); c.fillRect(-1, yy, per + 2, 0.05 + k * 0.025); c.fillStyle = rgba(C.ink, a); c.fillRect(-1, yy + 0.07 + k * 0.03, per + 2, 0.22 + k * 0.08); }
    // the purification basins: pools of pale light, wider the nearer, a thin calcite lip
    const nb = Math.max(3, Math.round(per / 7)); for (let i = 0; i < nb; i++) { const x = (i + 0.2 + R() * 0.6) * per / nb, y = 3 + R() * 5.5, s2 = 0.6 + (y - 3) * 0.25; wr(S, x, 4 * s2, x => {
      blob(c, x, y, 3.4 * s2, C.lav, 0.16, 0.3); blob(c, x, y - 1.0 * s2, 1.2 * s2, C.lavHi, 0.08, 2.2);
      blob(c, x, y, 1.5 * s2, C.lavHi, 0.3, 0.2); c.strokeStyle = rgba(C.calc, 0.16); c.lineWidth = 0.04 * s2; c.beginPath(); c.ellipse(x, y, 1.3 * s2, 0.26 * s2, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }); }
    // mottled haze worked out at a few px a unit and laid on enlarged
    { const q = 5 / u, Wo = Math.ceil(per * u * q), Ho = Math.ceil(25 * u * q), ov = mkc(Wo, Ho), oc = ov.getContext('2d'), im = oc.createImageData(Wo, Ho), d = im.data, A = hex('#8A86C8');
      for (let y = 0; y < Ho; y++) { const ly = y / (u * q) - 1; for (let x = 0; x < Wo; x++) { const n = fb(x / (u * q), ly * 2.2, per, 0.22, 131, 3), m = ss(0.45, 0.8, n) * (1 - ss(5, 18, ly)) * ss(-0.5, 1.5, ly), i = (y * Wo + x) * 4; d[i] = A[0]; d[i + 1] = A[1]; d[i + 2] = A[2]; d[i + 3] = 255 * m * 0.28; } }
      oc.putImageData(im, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(ov, 0, 0, Wo, Ho, 0, 0, S.Wd, S.Hd); }
    return S; }
  // the nearer colonnade: runs of fluted calcite columns under architraves, some broken, veils hanging between
  function paintColon(g) { const S = strip(g, g.PCu, 5.4, 4.8, g.K), c = S.c, per = S.per, n = Math.round(per / 1.6), R = RNG(141), hz2 = '#2E2C68'; tu(S);
    const cols = []; for (let i = 0; i < n; i++) { const v = hs(i, 1, 143), gone = v < 0.1, broke = !gone && v < 0.28; cols.push({ x: i * 1.6 + 0.8, gone, broke, bh: 0.8 + hs(i, 2, 143) * 2.8, veil: hs(i, 3, 143) < 0.32, vh: hs(i, 4, 143) }); }
    c.fillStyle = '#26245E'; c.fillRect(-1, 2.95, per + 2, 0.65); c.fillStyle = rgba(C.calc, 0.35); c.fillRect(-1, 2.92, per + 2, 0.07); c.fillStyle = '#1C1A4C'; c.fillRect(-1, 3.6, per + 2, 0.55); c.fillStyle = rgba(C.calc, 0.2); c.fillRect(-1, 3.58, per + 2, 0.05); c.fillStyle = '#141238'; c.fillRect(-1, 4.15, per + 2, 0.7);
    // architraves over the runs of whole columns
    for (let i = 0; i < n; i++) { const a = cols[i], b = cols[(i + 1) % n]; if (a.gone || a.broke || b.gone || b.broke || hs(i, 5, 143) < 0.12) continue; const x0 = a.x - 0.42, x1 = a.x + 1.6 + 0.42;
      wr(S, a.x + 0.8, 1.4, () => {}); for (const sh of [0, -per, per]) { const xa = x0 + sh, xb = x1 + sh; if (xb < 0 || xa > per) continue; c.fillStyle = '#4C4A8C'; c.fillRect(xa, -4.4, xb - xa, 0.62); c.fillStyle = '#2C2A64'; c.fillRect(xa, -4.05, xb - xa, 0.2); c.fillStyle = rgba(C.calcHi, 0.5); c.fillRect(xa, -4.45, xb - xa, 0.07); c.fillStyle = '#22205A'; c.fillRect(xa, -3.78, xb - xa, 0.1);
        if (a.veil) { const vy = -3.72, vb = 0.0 + a.vh * 2.0, L = a.x + 0.3 + sh, Rr = a.x + 1.3 + sh; c.fillStyle = lin(c, 0, vy, 0, vb, [[0, C.lav, 0.5], [0.75, C.lav, 0.2], [1, C.lavHi, 0.5]]); c.beginPath(); c.moveTo(L, vy); c.lineTo(Rr, vy); c.lineTo(Rr - 0.05, vb - 0.15); c.quadraticCurveTo((L + Rr) / 2, vb + 0.25, L + 0.05, vb); c.closePath(); c.fill();
          c.strokeStyle = rgba('#24225A', 0.3); c.lineWidth = 0.04; for (let f = 1; f < 4; f++) { const fx = lerp(L, Rr, f / 4); c.beginPath(); c.moveTo(fx, vy + 0.1); c.lineTo(fx + 0.03, vb - 0.1); c.stroke(); } } } }
    for (const a of cols) { if (a.gone) { const rx = a.x + (hs(a.x * 10, 1, 3) - 0.5) * 0.6; wr(S, rx, 1, x => { poly(c, [x - 0.5, 3.0, x - 0.3, 2.4, x + 0.1, 2.55, x + 0.45, 2.2, x + 0.6, 3.0], '#3A3878'); }); continue; }
      const top = a.broke ? -a.bh : -3.6, jag = [hs(a.x * 7, 1, 9), hs(a.x * 7, 2, 9), hs(a.x * 7, 3, 9)];
      wr(S, a.x, 0.8, x => { c.fillStyle = lin(c, x - 0.22, 0, x + 0.22, 0, [[0, '#B6B0CC'], [0.3, '#8480B8'], [0.62, '#4A488A'], [1, '#26245C']]);
        if (a.broke) { poly(c, [x - 0.22, 2.6, x - 0.22, top + 0.25 * jag[0], x - 0.08, top - 0.2 * jag[1], x + 0.05, top + 0.18, x + 0.22, top - 0.15 * jag[2], x + 0.22, 2.6], null); c.fill(); c.strokeStyle = rgba(C.calcHi, 0.6); c.lineWidth = 0.04; c.stroke(); }
        else { c.fillRect(x - 0.22, top, 0.44, 2.6 - top); c.fillStyle = '#5C5A9C'; c.fillRect(x - 0.33, -3.6, 0.66, 0.18); c.fillStyle = '#8E8AC4'; c.fillRect(x - 0.37, -3.77, 0.74, 0.17); c.fillStyle = rgba(C.calcHi, 0.55); c.fillRect(x - 0.37, -3.79, 0.36, 0.05); c.fillStyle = '#2C2A64'; c.fillRect(x - 0.33, -3.45, 0.66, 0.05); }
        c.strokeStyle = rgba('#1E1C4E', 0.45); c.lineWidth = 0.03; for (const fx of [-0.1, 0.03, 0.14]) { c.beginPath(); c.moveTo(x + fx, top + 0.3); c.lineTo(x + fx, 2.5); c.stroke(); }
        c.fillStyle = rgba(C.calcHi, 0.45); c.fillRect(x - 0.22, top + 0.2, 0.05, 2.4 - top);
        c.fillStyle = '#6E6AAA'; c.fillRect(x - 0.3, 2.45, 0.6, 0.18); c.fillStyle = '#4A4888'; c.fillRect(x - 0.36, 2.63, 0.72, 0.32); c.fillStyle = rgba(C.calcHi, 0.35); c.fillRect(x - 0.36, 2.62, 0.72, 0.05); }); }
    haze(S, [[-5.4, hz2, 0.38], [0, hz2, 0.3], [3, hz2, 0.38], [4.8, '#2A2866', 0.7]]); fadeY(S, 3.9, 4.8); grain(S, 6); void R; return S; }
  // near pieces rising from the depths (sprites 7 x 21 u, the base off the bottom): broken arches, a lone column, a wall with a window
  function paintNear(g, v) { const K = g.K, u = g.u, w = 7, h = 15, cv = mkc(w * u * K, h * u * K), c = cv.getContext('2d'), R = RNG(151 + v * 7); c.setTransform(u * K, 0, 0, u * K, 0, 0);
    const BODY = '#17173C', LIT = '#3A3878', MID = '#24224E', RIM = C.lav, base = h;
    const pier = (x, top, pw) => { c.fillStyle = lin(c, x - pw / 2, 0, x + pw / 2, 0, [[0, LIT], [0.28, MID], [1, BODY]]); c.fillRect(x - pw / 2, top, pw, base - top); c.fillStyle = rgba(RIM, 0.7); c.fillRect(x - pw / 2, top + 0.1, 0.06, base - top); for (let y = top + 1.1; y < base; y += 1.05) { c.fillStyle = rgba('#0C0C26', 0.55); c.fillRect(x - pw / 2, y, pw, 0.05); c.fillStyle = rgba(RIM, 0.12); c.fillRect(x - pw / 2, y + 0.05, pw * 0.4, 0.03); } };
    const cap = (x, y, cw) => { c.fillStyle = MID; c.fillRect(x - cw / 2, y, cw, 0.4); c.fillStyle = rgba(RIM, 0.75); c.fillRect(x - cw / 2, y - 0.02, cw * 0.55, 0.07); c.fillStyle = rgba(C.ochre, 0.5); c.fillRect(x - cw / 2 + 0.05, y + 0.42, cw - 0.1, 0.1); };
    if (v === 0) { // a broken arch: a whole pier and the springing of its arch, the arch snapped mid-air; the far pier a stump
      pier(1.6, 5.2, 1.1); cap(1.6, 4.8, 1.5); c.fillStyle = MID; c.beginPath(); c.moveTo(1.05, 4.8); c.arc(4.4, 4.8, 3.35, Math.PI, Math.PI * 1.42); c.lineTo(4.4 + 2.15 * Math.cos(Math.PI * 1.36), 4.8 + 2.15 * Math.sin(Math.PI * 1.36) + 0.3); c.arc(4.4, 4.8, 2.25, Math.PI * 1.34, Math.PI, true); c.closePath(); c.fill();
      c.strokeStyle = rgba(RIM, 0.7); c.lineWidth = 0.06; c.beginPath(); c.arc(4.4, 4.8, 3.33, Math.PI, Math.PI * 1.4); c.stroke(); c.strokeStyle = rgba('#0C0C26', 0.6); c.lineWidth = 0.04; for (let k = 1; k < 6; k++) { const a = Math.PI + k * 0.075 * Math.PI; c.beginPath(); c.moveTo(4.4 + Math.cos(a) * 2.25, 4.8 + Math.sin(a) * 2.25); c.lineTo(4.4 + Math.cos(a) * 3.35, 4.8 + Math.sin(a) * 3.35); c.stroke(); }
      pier(5.6, 12.5, 0.95); poly(c, [5.12, 12.5, 5.3, 12.0, 5.55, 12.3, 5.8, 11.8, 6.08, 12.5], MID); c.fillStyle = rgba(RIM, 0.6); c.fillRect(5.12, 12.45, 0.4, 0.05); }
    else if (v === 1) { // two columns on a shared plinth: one whole under its capital, its neighbour snapped; a fallen drum leaning on the plinth
      pier(2.4, 3.4, 0.82); cap(2.4, 3.0, 1.25); c.fillStyle = MID; c.fillRect(1.6, 2.6, 1.6, 0.42); c.fillStyle = rgba(RIM, 0.6); c.fillRect(1.6, 2.57, 0.9, 0.06);
      pier(4.6, 6.4, 0.78); poly(c, [4.21, 6.4, 4.35, 5.85, 4.6, 6.15, 4.82, 5.6, 4.99, 6.4], MID); c.strokeStyle = rgba(RIM, 0.6); c.lineWidth = 0.05; c.beginPath(); c.moveTo(4.21, 6.4); c.lineTo(4.35, 5.85); c.lineTo(4.6, 6.15); c.stroke();
      c.fillStyle = MID; c.fillRect(1.2, 9.6, 4.6, 0.6); c.fillStyle = rgba(RIM, 0.55); c.fillRect(1.2, 9.56, 2.4, 0.07); c.fillStyle = BODY; c.fillRect(1.3, 10.2, 4.4, h - 10.2);
      c.save(); c.translate(5.6, 9.15); c.rotate(-0.5); c.fillStyle = lin(c, 0, -0.42, 0, 0.42, [[0, LIT], [0.4, MID], [1, BODY]]); c.fillRect(-0.7, -0.42, 1.4, 0.84); c.fillStyle = rgba(RIM, 0.5); c.fillRect(-0.7, -0.42, 1.4, 0.05); c.restore();
      c.strokeStyle = rgba('#0C0C26', 0.4); c.lineWidth = 0.035; for (const [cx2, top] of [[2.4, 3.5], [4.6, 6.5]]) for (const fx of [-0.16, 0.0, 0.16]) { c.beginPath(); c.moveTo(cx2 + fx, top); c.lineTo(cx2 + fx, 9.5); c.stroke(); } }
    else { // a fragment of wall with a tall window, a sealed eye carved over it, its top broken in steps
      c.fillStyle = lin(c, 0.8, 0, 6.2, 0, [[0, LIT], [0.2, MID], [1, BODY]]); poly(c, [0.8, base, 0.8, 4.6, 1.6, 4.6, 1.6, 3.4, 2.9, 3.4, 3.3, 2.6, 4.4, 2.9, 4.6, 4.0, 5.4, 4.0, 5.5, 5.4, 6.2, 5.5, 6.2, base], null); c.fill();
      c.strokeStyle = rgba(RIM, 0.65); c.lineWidth = 0.06; c.beginPath(); c.moveTo(0.8, base); c.lineTo(0.8, 4.6); c.lineTo(1.6, 4.6); c.lineTo(1.6, 3.4); c.lineTo(2.9, 3.4); c.lineTo(3.3, 2.6); c.stroke();
      c.fillStyle = '#0A0A22'; c.beginPath(); c.moveTo(2.7, 15.0); c.lineTo(2.7, 9.0); c.quadraticCurveTo(3.5, 7.4, 4.3, 9.0); c.lineTo(4.3, 15.0); c.closePath(); c.fill(); c.save(); c.clip(); blob(c, 3.5, 15, 3, '#6E6AB4', 0.35); c.restore();
      c.strokeStyle = rgba(RIM, 0.5); c.lineWidth = 0.05; c.beginPath(); c.moveTo(2.7, 15.0); c.lineTo(2.7, 9.0); c.quadraticCurveTo(3.5, 7.4, 4.3, 9.0); c.stroke();
      const ex = 3.5, ey = 6.3; c.fillStyle = MID; c.beginPath(); c.moveTo(ex - 0.9, ey); c.quadraticCurveTo(ex, ey - 0.75, ex + 0.9, ey); c.quadraticCurveTo(ex, ey + 0.35, ex - 0.9, ey); c.fill(); c.strokeStyle = rgba(RIM, 0.55); c.lineWidth = 0.05; c.beginPath(); c.moveTo(ex - 0.9, ey); c.quadraticCurveTo(ex, ey - 0.75, ex + 0.9, ey); c.stroke();
      c.strokeStyle = rgba(C.red, 0.7); c.beginPath(); c.moveTo(ex - 0.85, ey + 0.02); c.quadraticCurveTo(ex, ey + 0.33, ex + 0.85, ey + 0.02); c.stroke(); c.strokeStyle = rgba('#0C0C26', 0.8); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(ex + i * 0.3, ey + 0.2 - Math.abs(i) * 0.04); c.lineTo(ex + i * 0.38, ey + 0.5); c.stroke(); }
      for (let y = 5.6; y < base; y += 0.9) { c.fillStyle = rgba('#0C0C26', 0.45); c.fillRect(0.8, y, 5.4, 0.045); for (let x = 0.8 + (((y / 0.9) | 0) % 2) * 0.9; x < 6.2; x += 1.8) c.fillRect(x, y, 0.045, 0.9); } }
    c.save(); c.globalCompositeOperation = 'destination-in'; c.fillStyle = lin(c, 0, 0, 0, h, [[0, '#000', 1], [0.5, '#000', 1], [0.95, '#000', 0]]); c.fillRect(0, 0, w, h); c.restore();
    c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = lin(c, 0, 0, 0, h, [[0, '#2A2866', 0.12], [0.6, '#1A1A48', 0.25], [1, '#0E0E30', 0.6]]); c.fillRect(0, 0, w, h); c.restore(); void R;
    const S = { c, Wd: cv.width, Hd: cv.height }; grain(S, 6); return { cv, K, w: w * u, h: h * u }; }
  // a small floating calcite shard (crisp), two facets lit and shaded, a rim along its edge, a faint glow under it
  function paintFrag(g, v) { const K = g.K, u = g.u, w = 3, h = 4, cv = mkc(w * u * K, h * u * K), c = cv.getContext('2d'), R = RNG(171 + v * 13), cx = 1.5, cy = 1.7; c.setTransform(u * K, 0, 0, u * K, 0, 0);
    blob(c, cx, cy + 0.6, 1.4, C.lav, 0.16); const lean = (R() - 0.5) * 0.5, ht = 1.6 + R() * 0.7, wb = 0.5 + R() * 0.2, navy = v % 2 === 1;
    const tip = [cx + lean, cy - ht * 0.6], L = [cx - wb, cy + 0.1], Rr = [cx + wb * 0.9, cy], bot = [cx - lean * 0.4, cy + ht * 0.5], m = [cx + wb * 0.15, cy - 0.1];
    poly(c, [tip[0], tip[1], L[0], L[1], bot[0], bot[1], m[0], m[1]], navy ? '#3A3C7A' : '#C8C2B0'); poly(c, [tip[0], tip[1], m[0], m[1], bot[0], bot[1], Rr[0], Rr[1]], navy ? '#16183E' : '#6E6A92');
    c.strokeStyle = rgba(navy ? '#A0A4E6' : C.calcHi, 0.9); c.lineWidth = 0.05; c.beginPath(); c.moveTo(L[0], L[1]); c.lineTo(tip[0], tip[1]); c.lineTo(m[0], m[1]); c.lineTo(bot[0], bot[1]); c.stroke();
    c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = rgba('#2E2C68', 0.38); c.fillRect(0, 0, w, h); c.restore(); return { cv, K, w: w * u, h: h * u, ax: cx * u, ay: cy * u }; }
  function paintMote(g) { const K = g.K, s = Math.max(4, Math.round(0.55 * g.u)), cv = mkc(s * K, s * K), c = cv.getContext('2d'); c.setTransform(K, 0, 0, K, 0, 0); blob(c, s / 2, s / 2, s / 2, '#D8D4FF', 0.6); const gr = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.12); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, s, s); return { cv, K, w: s, h: s }; }

  /* ======================= the layers ======================= */
  // k: kind; p: parallax (screen px a tile of camera); ly: the picture's horizon (or anchor) over the screen's horizon (u)
  const MIST = { far: { up: 2.2, dn: 1.8, y0: -1.8, y1: -0.6, y2: 0.4, y3: 1.6, col: '#6A68B0', hi: '#B8B4E4', a: 0.75, f: 0.18, seed: 301, thr: 0.36 },
    mid: { up: 1.2, dn: 3.6, y0: -1.0, y1: 0.4, y2: 1.6, y3: 3.4, col: '#4A4890', hi: '#A8A4DC', a: 0.7, f: 0.22, seed: 311, thr: 0.4 },
    near: { up: 1.5, dn: 4.5, y0: -1.2, y1: 0.6, y2: 2.2, y3: 4.3, col: '#2E2C6A', hi: '#8E8AC8', a: 0.62, f: 0.16, seed: 321, thr: 0.45 } };
  const LAYERS = [
    { id: 'sky', k: 'sky', paint: paintSky },
    { id: 'stars', k: 'stars', p: 0.006, paint: g => paintStars(g, 0) },
    { id: 'stars2', k: 'stars', p: 0.012, paint: g => paintStars(g, 1), lite: 1 },
    { id: 'moon', k: 'moon', p: 0.01, paint: paintMoon },
    { id: 'wall', k: 'strip', p: 0.035, ly: 0, paint: paintWall },
    { id: 'eye', k: 'eye', p: 0.035, paint: paintEye },
    { id: 'shafts', k: 'shafts', p: 0.05, paint: paintShafts, lite: 1 },
    { id: 'mistF', k: 'strip', p: 0.05, ly: 0.6, drift: 0.05, paint: g => paintMist(g, MIST.far) },
    { id: 'depth', k: 'strip', p: 0.09, ly: 1.4, paint: paintDepth, fill: C.deep4 },
    { id: 'colon', k: 'strip', p: 0.1, ly: 2.6, paint: paintColon },
    { id: 'mistM', k: 'strip', p: 0.13, ly: 6.2, drift: 0.09, paint: g => paintMist(g, MIST.mid) },
    { id: 'near', k: 'near', p: 0.22, paint: g => [0, 1, 2].map(v => paintNear(g, v)), lite: 1 },
    { id: 'mistN', k: 'strip', p: 0.26, ly: 10.5, drift: 0.14, paint: g => paintMist(g, MIST.near), lite: 1 },
    { id: 'frag', k: 'frag', p: 0.3, paint: g => [0, 1, 2, 3].map(v => paintFrag(g, v)), lite: 1 },
    { id: 'motes', k: 'motes', p: 0.5, paint: paintMote, lite: 1 } ];

  /* ======================= baking (one set, for the current screen) ======================= */
  const CACHE = new Map(); let CURK = '', GEO = null;
  const freeOne = s => { const f = q => { if (q && q.cv) q.cv.width = q.cv.height = 1; }; if (Array.isArray(s)) s.forEach(f); else f(s); };
  function release() { for (const [, s] of CACHE) freeOne(s); STATS.freed += CACHE.size; CACHE.clear(); CURK = ''; GEO = null; }
  function setGeo(W, H, kv) { const g = geo(W, H, kv); if (g.key !== CURK) { release(); CURK = g.key; GEO = g; } return GEO; }
  function bake(g, Y) { let s = CACHE.get(Y.id); if (s) return s; const t0 = now(); try { s = Y.paint(g); if (s && s.c) s.c = null; } catch (e) { if (typeof console !== 'undefined') console.warn('BAS_CRT3 bake', Y.id, e && e.message); s = { bad: 1 }; }
    CACHE.set(Y.id, s); STATS.painted++; const ms = now() - t0; STATS.paintMs += ms; STATS.last[Y.id] = Math.round(ms); return s; }
  const screenNow = () => { const A = typeof arc !== 'undefined' && arc && arc.W > 0 ? arc : null; return { W: A ? A.W : (HAS_W && innerWidth) || 800, H: A ? A.H : (HAS_W && innerHeight) || 600, k: A ? (A.dpr >= 1.5 ? A.dpr : 1) : 1 }; };
  function warm() { const s = screenNow(), g = setGeo(s.W, s.H, s.k), lf = g.lf; return LAYERS.filter(Y => !(lf && Y.lite) && !CACHE.has(Y.id)).map(Y => () => { if (GEO === g) bake(g, Y); }); }
  let BUDG = 0; const get = (g, Y) => { const s = CACHE.get(Y.id); if (s) return s.bad ? null : s; if (BUDG-- <= 0) { STATS.pending++; return null; } const r = bake(g, Y); return r.bad ? null : r; };

  /* ======================= the frame ======================= */
  const sbound = (v, L) => L * Math.tanh(v / L);
  // draw a picture (cv baked at K device px a CSS px) at x, y (CSS px), cut to the screen; snapped to device px when 1:1
  let SN = 1; const snap = v => Math.round(v * SN) / SN;
  function put(c, cv, x, y, w, h, W, H) { const a0 = Math.max(0, -x / w), a1 = Math.min(1, (W - x) / w), b0 = Math.max(0, -y / h), b1 = Math.min(1, (H - y) / h); if (a1 <= a0 || b1 <= b0) return;
    c.drawImage(cv, a0 * cv.width, b0 * cv.height, (a1 - a0) * cv.width, (b1 - b0) * cv.height, x + a0 * w, y + b0 * h, (a1 - a0) * w, (b1 - b0) * h); STATS.draws++; }
  function draw(c, V, o) { o = o || {}; const W = V.W, H = V.H, T = V.T, kv = V.k || 1, g = setGeo(W, H, kv), u = g.u, lf = g.lf, still = !!o.still || stillFx(), t = still ? 0 : V.t || 0; STATS.frames++;
    BUDG = o.still || o.warm ? 1e9 : 2; SN = Math.abs(g.K - kv) < 1e-3 ? kv : 0; if (!SN) SN = 1e6;
    const camY = (H / 2 - V.sy(0)) / T, camX = (W / 2 - V.sx(0)) / T - (V.xa != null ? V.xa : (W / 2 - V.sx(0)) / T), Ya = (V.top + V.bot) / 2, dyw = Ya - camY;
    const hz = p => H * 0.5 + sbound(dyw * T * p * 0.9 + H * 0.02, H * 0.3), ox = (p, per) => md(W / 2 - camX * T * p, per);
    // the sky (and solid colour past it)
    { const s = get(g, LAYERS[0]); const y = hz(0.02) - (s ? s.y0 : 0); if (s) { c.fillStyle = C.zen; if (y > 0) c.fillRect(0, 0, W, Math.ceil(y) + 1); c.fillStyle = C.deep4; if (y + s.h < H) c.fillRect(0, Math.floor(y + s.h) - 1, W, H - y - s.h + 2); put(c, s.cv, 0, y, W, s.h, W, H); } else { c.fillStyle = C.sky2; c.fillRect(0, 0, W, H); } }
    for (let li = 1; li < LAYERS.length; li++) { const Y = LAYERS[li]; if (lf && Y.lite) continue; const s = get(g, Y); if (!s) continue; const p = Y.p, d0 = STATS.draws;
      if (Y.k === 'strip') { const wp = s.per * u, hp = (s.up + s.dn) * u, y = snap(hz(p) + (Y.ly || 0) * u - s.up * u); if (y > H || y + hp < 0) continue; const dr = (Y.drift || 0) * t * u;
        for (let x = md(ox(p, wp) + dr, wp) - wp; x < W; x += wp) if (x + wp > 0) put(c, s.cv, snap(x), y, wp, hp, W, H);
        if (Y.fill && y + hp < H) { c.fillStyle = Y.fill; c.fillRect(0, Math.floor(y + hp) - 1, W, H - y - hp + 2); } }
      else if (Y.k === 'stars') { const lim = Math.min(H, hz(0.035) - 3 * u); if (lim <= 0) continue; const S2 = s.w, x0 = md(-camX * T * p + (li === 2 ? S2 * 0.37 : 0), S2) - S2, y0 = md(-camY * T * p * 0.5 + (li === 2 ? S2 * 0.61 : 0), S2) - S2;
        for (let x = x0; x < W; x += S2) for (let y = y0; y < lim; y += S2) put(c, s.cv, snap(x), snap(y), S2, S2, W, lim); }
      else if (Y.k === 'moon') { const x = W * 0.16 - camX * T * p - s.w / 2, y = Math.max(u * 1.2, hz(0.02) - H * 0.43) - s.h / 2; put(c, s.cv, snap(x), snap(y), s.w, s.h, W, H); }
      else if (Y.k === 'eye') { const per = g.PWu * u * 3; for (let x = md(ox(p, per), per) - per; x < W + s.w; x += per) { const x0 = snap(x - s.w / 2), y0 = snap(hz(p) - 8.4 * u - s.cy); if (x0 + s.w > 0 && x0 < W) put(c, s.cv, x0, y0, s.w, s.h, W, H); } }
      else if (Y.k === 'shafts') { const per = Math.max(W * 1.6, s.w * 1.8), a = still ? 0.85 : 0.75 + 0.25 * Math.sin(t * 0.35); c.globalAlpha = a; c.globalCompositeOperation = 'lighter';
        for (let x = md(ox(p, per) - s.w * 0.7, per) - per; x < W; x += per) if (x + s.w > 0) put(c, s.cv, x, hz(p) - 17 * u, s.w, s.h, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      else if (Y.k === 'near') { const per = g.PNu * u, hzp = hz(p); for (const [f, v, sc] of [[0.08, 0, 0.95], [0.47, 1, 0.85], [0.78, 2, 1]]) { const q = s[v]; if (!q) continue; const w = q.w * sc, h = q.h * sc, ys = snap(hzp + 1.2 * u * sc);
          for (let x = md(ox(p, per) + f * per - per / 2, per) - per; x < W; x += per) if (x + w > 0) put(c, q.cv, snap(x - w / 2), ys, w, h, W, H); } }
      else if (Y.k === 'frag') { const per = g.PNu * u * 1.15, hzp = hz(p); for (let i = 0; i < 5; i++) { const q = s[i % s.length], fx = (i + 0.15 + hs(i, 1, 701) * 0.7) / 5, ly = lerp(-10, 6, hs(i, 2, 701)), sc = 0.42 + 0.26 * hs(i, 3, 701), bob = still ? 0 : Math.sin(t * (0.4 + 0.07 * i) + i * 2.3) * u * 0.25, w = q.w * sc, h = q.h * sc;
          for (let x = md(ox(p * (0.8 + 0.4 * hs(i, 4, 701)), per) + fx * per, per) - per; x < W + w; x += per) put(c, q.cv, x - q.ax * sc, hzp + ly * u + bob - q.ay * sc, w, h, W, H); } }
      else if (Y.k === 'motes') { const Cc = 5 * u, ox2 = camX * T * p, oy2 = camY * T * p, sz = s.w, gx0 = Math.floor((ox2 - W / 2) / Cc) - 1, gx1 = Math.ceil((ox2 + W / 2) / Cc) + 1, gy0 = Math.floor((oy2 - H / 2) / Cc) - 1, gy1 = Math.ceil((oy2 + H / 2) / Cc) + 1;
        for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { if (hs(gx, gy, 91) > 0.5) continue; const ph = hs(gx, gy, 92), q = still ? ph : md(t * 0.04 * (0.6 + ph) + ph, 1), X = W / 2 + (gx + hs(gx, gy, 93)) * Cc - ox2 + Math.sin(q * TAU + ph * 9) * u * 0.6, Yy = H / 2 + (gy + hs(gx, gy, 94)) * Cc - oy2 - q * Cc * 0.8;
          if (X < -sz || X > W + sz || Yy < -sz || Yy > H + sz) continue; c.globalAlpha = (still ? 0.6 : Math.sin(q * Math.PI)) * (0.45 + 0.55 * ph); c.drawImage(s.cv, X - sz / 2, Yy - sz / 2, sz, sz); STATS.draws++; } c.globalAlpha = 1; }
      if (STATS.per) STATS.per[Y.id] = (STATS.per[Y.id] || 0) + STATS.draws - d0; }
    return true; }
  const API = { draw, warm, release, geo, LAYERS, CACHE, STATS, get stats() { let px = 0; for (const [, s] of CACHE) for (const q of Array.isArray(s) ? s : [s]) if (q && q.cv) px += q.cv.width * q.cv.height; return Object.assign({ cached: CACHE.size, px, K: GEO ? GEO.K : 0, u: GEO ? GEO.u : 0 }, STATS); } };
  // (hooks: the v619 view hands the courtyard here)
  try { const B = typeof BAS_SKY2 !== 'undefined' ? BAS_SKY2 : null, on = () => !(HAS_W && window.__BCRT3 === 0);
    if (B && !B.__crt3) { B.__crt3 = 1; const od = B.draw, ow = B.warm, orl = B.release;
      B.draw = function (c, V, o) { if (V && V.land === 'courtyard' && on() && !(o && o.still)) {   // (not the boss arena's still sky: Thessarym's fight keeps its own)
         try { return draw(c, V, o); } catch (e) { if (typeof console !== 'undefined') console.warn('BAS_CRT3', e && e.message); } } return od.apply(this, arguments); };
      B.warm = function (land, Tk, o) { if (land === 'courtyard' && on() && !(o && o.arena)) { try { return warm(); } catch (e) { return []; } } return ow.apply(this, arguments); };
      B.release = function () { try { release(); } catch (e) {} return orl.apply(this, arguments); }; } } catch (e) {}
  if (HAS_W) window.BAS_CRT3 = API;
  return API;
})();
