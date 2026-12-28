/* ---------- v619 B2: the Basilica's far views, layered for open floating areas (Rift 09: its three lands and its three boss arenas) ----------
   The fight stages float over open void, so the far view fills most of the screen from every camera place. Each land is a deep landscape
   of world-anchored parallax layers (a layer at slide p moves p tiles on the screen for each tile the camera moves; vertically too, softly
   bounded, so climbing shows more sky and descending more of the depths), painted once into wrapping strips and sprites and only
   drawImage'd each frame (no gradient, path or allocation per frame):
     cloister (the Outer Cloister): a mountain dusk: towering far peaks in warm haze with calcite couloirs; a low sun with soft rays; the
       massif with two colossal closed eyelids carved in its face and the entry stair rising between them, monastery terraces, stairs and
       bell towers on the slopes; near crags with a cloister colonnade, a bell tower, rigid stone banners and a curled beast round its
       eye; a sea of clouds far below in three banks lit from the sun; birds far off; drifting prayer-dust; broken flagstone fragments
       floating at three depths.
     courtyard (the Calcite Courtyard): open lavender night: two crisp star fields and a soft milky band, a pale moon, faint veil-curtains
       (aurora-like, slowly drifting), several great hanging veils swaying, far needle spires, a long arcade of veiled arches on a ridge,
       near calcite-and-navy shards heaved up from the cliffs, the misty basin glowing below, colossal shards floating at three depths.
     sanctuary (the Petrified Sanctuary): inside a vast vault: the far wall leaning in, its courses and buttresses, rows of burning slits,
       petrified plants on its ledges, the great sealed eye (brow rings, heavy lids, its seam faintly alight); ribbed vault arches
       overhead; red light shafts falling soft and wide (never edged: they must not read as attack lanes); horn columns in two parallax
       rows; ember haze over the depths; basalt blocks with red cracks floating; embers rising.
   Budget: the layers' density (px per tile) follows the screen's tile size but is capped so a land's pictures stay under ~1.5 Mpx
   (lowFx ~0.5 Mpx, and the farthest extras dropped); only the current density is kept per land (a zoom change frees the old set); all
   freed when the stage closes (BAS_SKY.release). Reduced motion: clouds, veils, curtains, birds, fragments and motes hold still.
   Not baked yet when first seen: at most two pictures are painted per frame (preload warms them all first: BAS_SKY.warm chains warm()).
   Hooks: BAS_SKY.vista draws through BAS_SKY2.draw when present (window.__BSKY2 = 0: the v478 views). API: global BAS_SKY2. */
var BAS_SKY2 = (() => {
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
  // (v621 SKY: each generator can be read and set back, and the live ones are listed, so wrapX can give a piece's copies across the
  //  strip's seam the same random draws: drawn with different ones, a piece crossing the seam was cut there by a straight line)
  const RLIVE = [], RNG = s => { let q = (s | 0) * 2654435761 >>> 0 || 1; const f = () => { q ^= q << 13; q >>>= 0; q ^= q >>> 17; q ^= q << 5; q >>>= 0; return q / 4294967296; }; f.get = () => q; f.set = v => { q = v; }; if (RLIVE.length < 4096) RLIVE.push(f); return f; };
  const hs = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  // value noise, periodic along x with an integer period px (0: none)
  function vn(x, y, px, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); let x0 = xi, x1 = xi + 1; if (px > 0) { x0 = ((x0 % px) + px) % px; x1 = ((x1 % px) + px) % px; }
    const a = hs(x0, yi, s), b = hs(x1, yi, s), c = hs(x0, yi + 1, s), d = hs(x1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  // fbm over a strip `per` tiles wide (u in tiles), base frequency f0 cycles a tile, oct octaves: periodic in u with period per
  function fb(u, y, per, f0, s, oct) { let a = 0, w = 0.5, tw = 0; for (let o = 0; o < oct; o++) { const px = Math.max(1, Math.round(per * f0 * (1 << o))), f = px / per; a += w * vn(u * f, y * f0 * (1 << o), px, s + o * 7); tw += w; w *= 0.5; } return a / tw; }
  function rid(u, per, f0, s, oct) { let a = 0, w = 0.5, tw = 0; for (let o = 0; o < oct; o++) { const px = Math.max(1, Math.round(per * f0 * (1 << o))), f = px / per; a += w * (1 - Math.abs(2 * vn(u * f, 0.5 + o * 3.1, px, s + o * 11) - 1)); tw += w; w *= 0.5; } return a / tw; }
  const STATS = { painted: 0, paintMs: 0, frames: 0, draws: 0, pending: 0, freed: 0, last: {} };

  /* ======================= painting helpers (tile units; a strip's origin is its horizon) ======================= */
  const PAD = 3;   // (strips carry PAD px of their own wrap on each side: no seam where the copies meet)
  function strip(per, up, dn, D) { const cv = mkc(per * D + PAD * 2, (up + dn) * D), c = cv.getContext('2d'); return { cv, c, W: cv.width, H: cv.height, D, per, up, dn, pad: PAD }; }
  const tu = S => S.c.setTransform(S.D, 0, 0, S.D, S.pad || 0, S.up * S.D);
  const uOf = (S, x) => md((x - (S.pad || 0)) / S.D, S.per);
  // draw a shape at x and its wrapped twins (the strip repeats)
  const wrapX = (S, x, w, f) => { const a = x - w < 1, b = x + w > S.per - 1; if (!a && !b) { f(x); return; } const n = RLIVE.length, st = RLIVE.map(g => g.get()), back = () => { for (let i = 0; i < n; i++) RLIVE[i].set(st[i]); };
    f(x); const end = RLIVE.slice(0, n).map(g => g.get()); if (a) { back(); f(x + S.per); } if (b) { back(); f(x - S.per); } for (let i = 0; i < n; i++) RLIVE[i].set(end[i]); };   // (every copy the same draws; after them the state the first left)
  // a heightfield mass painted per pixel: h(u) its crest's height over the horizon (tiles); lit from the side `sun` (+1: right)
  // (v621 SKY: a rock layer's foot (o.fade) feathered over its last 1.2 tiles only, no longer 2.5: its body stays opaque, the farther layers
  //  no longer show through the rock; the haze laid by finish() has already taken its colour into the mist there)
  function massPx(S, h, o) { const { W, H, D, per } = S, im = S.c.getImageData(0, 0, W, H), d = im.data, sh = hex(o.sh), mid = hex(o.mid || mix(o.sh, o.lit, 0.45)), lit = hex(o.lit), rim = hex(o.rim), snow = o.snow ? hex(o.snow) : null, hc = new Float32Array(W + 4);
    for (let x = -2; x < W + 2; x++) hc[x + 2] = h(uOf(S, x));
    const sun = o.sun || 1, fs = o.facet || 0.9, sd = o.seed || 1, bot = o.fade != null ? o.fade : 99, gam = o.gamma || 1.25, ff = o.ff || 0.32;
    for (let x = 0; x < W; x++) { const u = uOf(S, x), top = -hc[x + 2], sl = (hc[x + 4] - hc[x]) / (4 / D), L0 = clamp(0.5 - sl * sun * 1.1, 0, 1);
      for (let y = Math.max(0, Math.floor((top + S.up) * D)); y < H; y++) { const ly = y / D - S.up, dz = ly - top; if (dz < -1 / D) continue;
        const nA = fb(u + 0.25, ly * 0.8, per, ff, sd, 2), nB = fb(u - 0.25, ly * 0.8, per, ff, sd, 2), str = fb(u, ly * 0.22, per, 0.7, sd + 5, 3), det = fb(u, ly, per, 1.3, sd + 3, 2), e = Math.exp(-dz / 4);
        let l = L0 * e + (1 - e) * (0.38 + (nA - nB) * sun * 3.0 * fs) + (str - 0.5) * (o.strK != null ? o.strK : 0.4) + (det - 0.5) * 0.16; l = Math.pow(clamp(l, 0, 1), gam);
        let r, g, b; if (l < 0.5) { const k = l * 2; r = lerp(sh[0], mid[0], k); g = lerp(sh[1], mid[1], k); b = lerp(sh[2], mid[2], k); } else { const k = (l - 0.5) * 2; r = lerp(mid[0], lit[0], k); g = lerp(mid[1], lit[1], k); b = lerp(mid[2], lit[2], k); }
        if (snow && dz > 0.1 && dz < (o.snowD || 6)) { const sk = ss(0.6, 0.72, str * 0.55 + l * 0.6 + (det - 0.5) * 0.4) * (1 - ss((o.snowD || 6) * 0.4, o.snowD || 6, dz)); r = lerp(r, snow[0], sk * 0.8); g = lerp(g, snow[1], sk * 0.8); b = lerp(b, snow[2], sk * 0.8); }
        const cr = Math.exp(-Math.max(0, dz) * D / Math.max(1.2, D * 0.07)) * (0.25 + 0.75 * L0) * (o.rimK != null ? o.rimK : 0.9); r = lerp(r, rim[0], cr); g = lerp(g, rim[1], cr); b = lerp(b, rim[2], cr);
        const i = (y * W + x) * 4, a = clamp((dz + 1 / D) * D, 0, 1) * (1 - ss(bot - 1.2, bot, ly)); if (a <= 0) continue; const a0 = d[i + 3] / 255, A = a + a0 * (1 - a);
        d[i] = (r * a + d[i] * a0 * (1 - a)) / A; d[i + 1] = (g * a + d[i + 1] * a0 * (1 - a)) / A; d[i + 2] = (b * a + d[i + 2] * a0 * (1 - a)) / A; d[i + 3] = 255 * A; } }
    S.c.putImageData(im, 0, 0); }
  // a bank of cloud (or mist): layers back to front, each a rolling top (wide swells, smaller domes riding them, no two alike) whose
  // edge is torn into wisps; lit on its tops and on the slopes that face the light, shadowed deeper in, a silver line where the light
  // grazes it; the bank fading out below (pol: per pixel, in place of the rows of repeated ellipses: a cloud sea, not bubbles)
  function cloudPx(S, o) { const { W, H, D, per } = S, im = S.c.getImageData(0, 0, W, H), d = im.data, ly0 = o.ly0 || 0, rows = o.rows || 3, rr = o.r || 1.6, sun = o.sun || 1, gap = o.gap || 1.1, fy = (o.flat || 0.62) / 0.62, sd = (o.seed || 3) * 7;
    const L = [], cLit = hex(o.lit), cMid = hex(o.mid), cSh = hex(o.sh);
    for (let k = 0; k < rows; k++) { const kk = rows > 1 ? k / (rows - 1) : 1, rk = rr * (1 - 0.2 * kk), ry = ly0 + k * gap, top = new Float32Array(W + 2), topS = new Float32Array(W + 2), topM = new Float32Array(W + 2), f0 = 0.55 / rk;
      for (let x = -1; x <= W; x++) { const u = uOf(S, x), sw = ss(0.22, 0.78, fb(u, k * 3.1, per, f0 * 0.3, sd + k * 13, 2)); let bl = 0;   // (great swells; on them billows of every size, each a rounded dome, creased where two meet)
        for (let q = 0, w = 0.55, f = f0 * 0.8; q < 3; q++, w *= 0.5, f *= 2.13) { const px = Math.max(1, Math.round(per * f)); const n2 = 2 * vn(u * px / per, k * 7.3 + q * 1.9, px, sd + k * 13 + 5 + q) - 1; bl += w * Math.sqrt(n2 * n2 + 0.015); }
        top[x + 1] = ry - rk * fy * (1.15 * sw + 1.1 * bl - 0.75); topS[x + 1] = ry - rk * fy * (1.15 * sw - 0.2); }
      { const Rp = Math.max(2, Math.round(0.7 * rk * D)), cc = 1 / (2 * rk) / (D * D); for (let x = -1; x <= W; x++) { let m = 1e9; for (let dx = -Rp; dx <= Rp; dx++) { const xx = Math.min(W + 1, Math.max(0, x + 1 + dx)), v = top[xx] + cc * dx * dx; if (v < m) m = v; } topM[x + 1] = m; } }   // (the domes' own surfaces: each column lit by the nearest crown over it, a parabola wide as a billow, not by its own top: no streaks)
      const lit = hex(mix(o.lit, o.mid, kk * 0.3)), mid = hex(mix(o.mid, o.sh, 0.1 + 0.15 * kk)), sh = hex(mix(o.sh, o.mid, 0.15 * (1 - kk))), pw = Math.max(1, Math.round(per * 2.4 / rk)), pw2 = Math.max(1, Math.round(per * 1.5 / rk));
      L.push({ rk, top, topS, topM, lit, mid, sh, pw, pw2, s: sd + k * 31 }); }
    const ip = 1 / D;
    for (let y = 0; y < H; y++) { const ly = y * ip - S.up; for (let x = 0; x < W; x++) { const u = uOf(S, x); let r = 0, g = 0, b = 0, a = 0;
      for (const Q of L) { const tp = Q.top[x + 1], rk = Q.rk, dz = ly - tp; if (dz < -0.5 * rk) continue;
        const w1 = vn(u * Q.pw / per, ly * 2.6 / rk, Q.pw, Q.s), edge = dz + (w1 - 0.5) * 0.55 * rk * fy, aa = ss(-0.06 * rk, 0.3 * rk * fy, edge); if (aa <= 0.002) continue;
        const sl = (Q.topM[x + 2] - Q.topM[x]) * D * 0.5, Lf = clamp(0.5 - sl * sun * 1.3, 0, 1), lt = Math.exp(-Math.max(0, ly - Q.topM[x + 1]) / (0.42 * rk * fy)) * 0.85, w2 = 0.65 * vn(u * Q.pw2 / per, ly * 2.0 / rk + 3.3, Q.pw2, Q.s + 5) + 0.35 * vn(u * Q.pw2 * 2 / per, ly * 4.0 / rk + 1.1, Q.pw2 * 2, Q.s + 6), dS = ly - Q.topS[x + 1], dk = ss(0, 2.6 * rk, dS + (w2 - 0.5) * 0.8 * rk);   // (the light on each dome's crown; the depth's shade from the smooth swell, broken by billows inside)
        let cr = lerp(Q.mid[0], Q.sh[0], dk), cg = lerp(Q.mid[1], Q.sh[1], dk), cb = lerp(Q.mid[2], Q.sh[2], dk); const kl = clamp(lt * (0.3 + 0.7 * Lf) + (1 - lt) * 0.26 * (1 - dk) + (w2 - 0.5) * 0.5 * (1 - 0.6 * dk), 0, 1);
        cr = lerp(cr, Q.lit[0], kl); cg = lerp(cg, Q.lit[1], kl); cb = lerp(cb, Q.lit[2], kl); if (edge < 0.12 * rk && Lf > 0.45) { const k2 = (1 - Math.max(0, edge) / (0.12 * rk)) * (Lf - 0.45) * 0.7; cr = lerp(cr, cLit[0], k2); cg = lerp(cg, cLit[1], k2); cb = lerp(cb, cLit[2], k2); }
        r = cr * aa + r * (1 - aa); g = cg * aa + g * (1 - aa); b = cb * aa + b * (1 - aa); a = aa + a * (1 - aa); }
      if (a <= 0.002) continue; const i = (y * W + x) * 4; d[i] = r / a; d[i + 1] = g / a; d[i + 2] = b / a; d[i + 3] = 255 * a; } }
    S.c.putImageData(im, 0, 0); void cMid; void cSh;
    finish(S, { haze: o.haze || [-2, 0, 8, 0.25, o.sh], grain: 3, rim: o.rim, rimW: 0.05, rimK: 0.2, fadeB: o.fadeL || 3, aMul: o.alpha || 1 }); }
  // the finishing pass over a whole picture: crest rims on upward faces, a side rim toward the light, grain, and haze by height
  //   (haze: [ly_top, k_top, ly_bot, k_bot, colour]); `glow`: pixels brighter than the light keep their light through the haze
  function finish(S, o) { const { W, H, D } = S, fb0 = o.fadeB ? S.dn - o.fadeB : 1e9, aM = o.aMul || 1, im = S.c.getImageData(0, 0, W, H), d = im.data, rim = o.rim ? hex(o.rim) : null, hz = o.haze ? hex(o.haze[4]) : null, run = new Float32Array(W), side = o.side ? hex(o.side) : null, sun = o.sun || 1, rp = Math.max(1, D * (o.rimW || 0.1)), sp = Math.max(1, D * (o.sideW || 0.14)), gr = o.grain != null ? o.grain : 7;
    const runS = new Float32Array(W);
    for (let y = 0; y < H; y++) { const ly = y / D - S.up, hk = hz ? clamp(lerp(o.haze[1], o.haze[3], ss(o.haze[0], o.haze[2], ly)), 0, 1) : 0;
      if (side) { let rr = 1e9; for (let xx = 0; xx < W; xx++) { const x = sun > 0 ? W - 1 - xx : xx, i = (y * W + x) * 4; rr = d[i + 3] < 128 ? 0 : rr + 1; runS[x] = rr; } }
      for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, a = d[i + 3]; if (a < 128) { run[x] = 0; } else run[x] += 1; if (a === 0) continue; let r = d[i], g = d[i + 1], b = d[i + 2];
        if (rim && a >= 128) { const k = Math.exp(-(run[x] - 1) / rp) * (o.rimK || 0.6); r = lerp(r, rim[0], k); g = lerp(g, rim[1], k); b = lerp(b, rim[2], k); }
        if (side && a >= 128) { const k = Math.exp(-(runS[x] - 1) / sp) * (o.sideK || 0.4); r = lerp(r, side[0], k); g = lerp(g, side[1], k); b = lerp(b, side[2], k); }
        if (gr) { const n = (hs(x, y, 77) - 0.5) * gr; r += n; g += n; b += n; }
        if (hz) { const lum = (r + g + b) / 3, kk = o.glow && lum > o.glow ? hk * 0.45 : hk; r = lerp(r, hz[0], kk); g = lerp(g, hz[1], kk); b = lerp(b, hz[2], kk); }
        d[i] = clamp(r, 0, 255); d[i + 1] = clamp(g, 0, 255); d[i + 2] = clamp(b, 0, 255); if (ly > fb0 || aM < 1) d[i + 3] = a * aM * (1 - ss(fb0, S.dn, ly)); } }
    S.c.putImageData(im, 0, 0); }
  // soft glow blob (bake time only)
  function blob(c, x, y, r, col, a, sy) { if (!(r > 0)) return; c.save(); c.translate(x, y); if (sy) c.scale(1, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.45, rgba(col, a * 0.4)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); }
  function poly(c, pts, fill) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fillStyle = fill; c.fill(); }
  const almond = (c, x, y, w, h) => { c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y - h, x + w / 2, y); c.quadraticCurveTo(x, y + h, x - w / 2, y); c.closePath(); };

  /* ---- monastery pieces (tile units, ground at y) ---- */
  function tower(c, x, y, w, h, P) { const R = P.R; c.fillStyle = P.wall; c.fillRect(x - w / 2, y - h, w, h); c.fillStyle = P.dark; c.fillRect(x + w * 0.12, y - h, w * 0.38, h);   // the shaded flank
    const bh = Math.min(h * 0.22, w * 1.4), by = y - h + w * 0.4; c.fillStyle = P.wall; c.fillRect(x - w * 0.6, by - bh * 0.1, w * 1.2, w * 0.14); c.fillStyle = P.void; c.beginPath(); c.moveTo(x - w * 0.28, by + bh); c.lineTo(x - w * 0.28, by + w * 0.4); c.quadraticCurveTo(x, by - w * 0.05, x + w * 0.28, by + w * 0.4); c.lineTo(x + w * 0.28, by + bh); c.closePath(); c.fill();
    if (P.lamp) { c.fillStyle = P.lamp; c.beginPath(); c.arc(x, by + bh * 0.62, w * 0.13, 0, TAU); c.fill(); }
    c.fillStyle = P.roof; if (R() < 0.55) poly(c, [x - w * 0.62, y - h + w * 0.02, x, y - h - w * (1.4 + R()), x + w * 0.62, y - h + w * 0.02], P.roof); else { c.fillRect(x - w * 0.6, y - h - w * 0.12, w * 1.2, w * 0.16); for (let i = -2; i <= 2; i++) c.fillRect(x + i * w * 0.26 - w * 0.07, y - h - w * 0.36, w * 0.14, w * 0.26); }
    for (let k = 0; k < 3; k++) if (P.win && R() < 0.7) { c.fillStyle = R() < 0.4 ? P.win : P.void; c.fillRect(x - w * 0.12, y - h * (0.25 + k * 0.17), w * 0.2, w * 0.34); } }
  function house(c, x, y, w, h, P) { const R = P.R; c.fillStyle = P.wall; c.fillRect(x, y - h, w, h); c.fillStyle = P.dark; c.fillRect(x + w * 0.66, y - h, w * 0.34, h);
    poly(c, [x - 0.08, y - h, x + w * (0.3 + R() * 0.4), y - h - Math.min(0.9, w * 0.45), x + w + 0.08, y - h], P.roof);
    for (let wx = x + 0.15; wx < x + w - 0.2; wx += 0.42) if (R() < 0.55) { c.fillStyle = P.win && R() < 0.35 ? P.win : P.void; c.fillRect(wx, y - h * 0.62, 0.14, Math.min(0.3, h * 0.35)); } }
  function terrace(c, x, y, w, P) { const R = P.R; c.fillStyle = P.dark; c.fillRect(x - 0.15, y, w + 0.3, 0.55); c.fillStyle = P.wall; c.fillRect(x - 0.2, y - 0.08, w + 0.4, 0.14);
    for (let i = 0; i < w; i += 0.5) { c.fillStyle = P.void; c.fillRect(x + i + 0.12, y + 0.16, 0.18, 0.3); }
    let cx = x; while (cx < x + w - 0.6) { const bw = 0.7 + R() * 1.4; if (cx + bw > x + w) break; if (R() < 0.18) tower(c, cx + bw / 2, y, Math.max(0.5, bw * 0.6), 2.2 + R() * 2, P); else house(c, cx, y, bw, 0.6 + R() * 0.9, P); cx += bw + R() * 0.25; } }
  function stairs(c, x0, y0, x1, y1, P) { const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) * 2.2)); c.fillStyle = P.step; for (let i = 0; i < n; i++) { const u = i / n, x = lerp(x0, x1, u), y = lerp(y0, y1, u); c.fillRect(x - 0.12, y, 0.32, 0.07); } c.fillStyle = P.dark; for (let i = 0; i < n; i++) { const u = i / n; c.fillRect(lerp(x0, x1, u) - 0.12, lerp(y0, y1, u) + 0.07, 0.32, 0.06); } }
  function colonnade(c, x, y, w, h, P) { c.fillStyle = P.dark; c.fillRect(x, y - h, w, h); c.fillStyle = P.void; c.fillRect(x, y - h * 0.86, w, h * 0.86);
    for (let i = 0; i <= w; i += 0.7) { c.fillStyle = P.wall; c.fillRect(x + i - 0.09, y - h, 0.18, h); c.fillStyle = P.dark; c.fillRect(x + i + 0.03, y - h, 0.06, h); c.fillStyle = P.wall; c.fillRect(x + i - 0.15, y - h * 0.9, 0.3, 0.1); c.fillRect(x + i - 0.15, y - 0.1, 0.3, 0.1); }
    c.fillStyle = P.wall; c.fillRect(x - 0.2, y - h - 0.22, w + 0.4, 0.26); c.fillStyle = P.dark; c.fillRect(x - 0.2, y - h + 0.02, w + 0.4, 0.08); }
  function banner(c, x, y, w, h, P) { c.fillStyle = P.dark; c.fillRect(x - w / 2 - 0.04, y, w + 0.08, h + 0.04); c.fillStyle = P.ban; c.fillRect(x - w / 2, y, w, h); c.fillStyle = P.dark; c.fillRect(x + w * 0.15, y, w * 0.35, h);
    poly(c, [x - w / 2, y + h, x, y + h + w * 0.4, x + w / 2, y + h], P.ban); c.strokeStyle = P.void; c.lineWidth = 0.05; almond(c, x, y + h * 0.45, w * 0.6, w * 0.22); c.stroke(); c.beginPath(); c.moveTo(x - w * 0.3, y + h * 0.45); c.lineTo(x + w * 0.3, y + h * 0.45); c.stroke(); }
  function beast(c, x, y, s, P) { // an abstract beast curled round an eye-stone, on a plinth
    c.fillStyle = P.dark; c.fillRect(x - 0.7 * s, y - 0.4 * s, 1.4 * s, 0.4 * s); c.fillStyle = P.wall; c.beginPath(); c.ellipse(x, y - 1.1 * s, 0.75 * s, 0.7 * s, 0, 0, TAU); c.fill();
    c.fillStyle = P.dark; c.beginPath(); c.ellipse(x + 0.2 * s, y - 1.05 * s, 0.55 * s, 0.6 * s, 0.3, 0, TAU); c.fill(); c.fillStyle = P.eyeSt || P.wall; c.beginPath(); c.ellipse(x - 0.05 * s, y - 1.12 * s, 0.32 * s, 0.2 * s, 0, 0, TAU); c.fill();
    c.strokeStyle = P.void; c.lineWidth = 0.05 * s; c.beginPath(); c.moveTo(x - 0.33 * s, y - 1.12 * s); c.quadraticCurveTo(x - 0.05 * s, y - 1.0 * s, x + 0.27 * s, y - 1.12 * s); c.stroke();
    c.fillStyle = P.wall; c.beginPath(); c.moveTo(x - 0.6 * s, y - 1.5 * s); c.quadraticCurveTo(x - 0.9 * s, y - 2.0 * s, x - 0.35 * s, y - 2.1 * s); c.quadraticCurveTo(x - 0.5 * s, y - 1.8 * s, x - 0.3 * s, y - 1.6 * s); c.closePath(); c.fill(); }

  /* ---- the fragments that float (sprites: w x h tiles, anchor at the top surface's middle) ---- */
  function fragPic(S, v, F) { const c = S.c, R = RNG(F.seed + v * 31), w = F.w * (0.75 + 0.5 * R()), x0 = S.ax, y0 = S.ay; c.setTransform(S.D, 0, 0, S.D, x0 * S.D, y0 * S.D);
    if (F.kind === 'shard') { // a colossal crystal shard: two to four facets, calcite or navy, leaning
      const lean = (R() - 0.5) * 0.9, hgt = F.h * (0.7 + 0.3 * R()), wb = w * 0.42, navy = v % 2 === 1, A = navy ? F.navy : F.calc, B = navy ? F.navyD : F.calcD, E = navy ? F.navyE : F.calcE;
      const tip = [lean * hgt * 0.5, -hgt * 0.62], L = [-wb, 0], Rr = [wb * 0.9, 0.1], bot = [lean * -0.3, hgt * 0.38], mid = [wb * (0.1 + R() * 0.2), -hgt * 0.1];
      poly(c, [tip[0], tip[1], L[0], L[1], bot[0], bot[1], mid[0], mid[1]], B); poly(c, [tip[0], tip[1], mid[0], mid[1], bot[0], bot[1], Rr[0], Rr[1]], A);
      c.strokeStyle = E; c.lineWidth = 0.06; c.beginPath(); c.moveTo(tip[0], tip[1]); c.lineTo(mid[0], mid[1]); c.lineTo(bot[0], bot[1]); c.stroke(); c.lineWidth = 0.04; c.beginPath(); c.moveTo(tip[0], tip[1]); c.lineTo(Rr[0], Rr[1]); c.stroke();
      for (let i = 0; i < 2; i++) { const s = 0.35 + R() * 0.3, ox = (R() < 0.5 ? -1 : 1) * wb * (0.6 + R() * 0.5), oy = hgt * (R() * 0.3 - 0.05), lt = [ox + lean * s, oy - hgt * 0.45 * s]; poly(c, [lt[0], lt[1], ox - wb * s * 0.5, oy, ox, oy + hgt * 0.2 * s], B); poly(c, [lt[0], lt[1], ox, oy + hgt * 0.2 * s, ox + wb * s * 0.5, oy + 0.05], A); }
      blob(c, mid[0], mid[1] - hgt * 0.1, wb * 1.2, F.glow, 0.18); return; }
    // a broken piece of the basilica: flagstones on top, a cut stone body with strata, a keel of rubble under it
    const th = 0.5 + R() * 0.25, keel = F.h * (0.6 + R() * 0.4), pts = [-w / 2, 0]; for (let i = 1; i <= 6; i++) { const u = i / 7; pts.push(-w / 2 + u * w + (R() - 0.5) * w * 0.08, th + keel * Math.sin(u * Math.PI) * (0.55 + R() * 0.45)); } pts.push(w / 2, 0);
    poly(c, pts, F.body); c.save(); c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.clip();
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? F.strata : F.bodyD; c.fillRect(-w, th + i * keel * 0.2 + R() * 0.1, w * 2, keel * 0.06 + R() * 0.05); }
    c.fillStyle = F.bodyD; c.fillRect(w * 0.08, -1, w, keel + 2);
    if (F.crack) { c.strokeStyle = F.crack; c.lineWidth = 0.07; for (let i = 0; i < 3; i++) { let x = (R() - 0.5) * w * 0.7, y = th + 0.05; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - 0.5) * 0.6; y += keel * 0.22; c.lineTo(x, y); } c.stroke(); } c.restore(); c.save(); for (let i = 0; i < 3; i++) blob(c, (R() - 0.5) * w * 0.5, th + keel * (0.3 + R() * 0.3), 0.6 + R() * 0.5, F.crackGlow || F.crack, 0.22); }
    c.restore();
    c.fillStyle = F.top; c.fillRect(-w / 2, -0.05, w, 0.18); c.fillStyle = F.topD; for (let x = -w / 2 + 0.5 + R() * 0.3; x < w / 2 - 0.2; x += 0.6 + R() * 0.4) c.fillRect(x, -0.05, 0.05, 0.18); c.fillStyle = F.bodyD; c.fillRect(-w / 2, 0.13, w, 0.08);
    const pp = { R, wall: F.top, dark: F.bodyD, void: F.void, roof: F.bodyD, ban: F.top, win: null, step: F.top, eyeSt: F.top };
    const what = (v + (F.seed | 0)) % 4; if (what === 0) { const px = (R() - 0.5) * w * 0.4, ph = 1.2 + R() * 1.6; c.fillStyle = F.top; c.fillRect(px - 0.22, -ph, 0.44, ph); c.fillStyle = F.bodyD; c.fillRect(px + 0.06, -ph, 0.16, ph); poly(c, [px - 0.24, -ph, px - 0.05, -ph - 0.25, px + 0.12, -ph + 0.05, px + 0.24, -ph - 0.12, px + 0.24, -ph], F.top); c.fillStyle = F.top; c.fillRect(px - 0.32, -0.2, 0.64, 0.2); }
    else if (what === 1) { colonnade(c, -w * 0.3, 0, w * 0.5, 1.1, pp); } else if (what === 2) beast(c, (R() - 0.5) * w * 0.3, 0, 0.7, pp); else { c.fillStyle = F.top; c.fillRect(-w * 0.2, -1.6, 0.14, 1.6); c.fillRect(w * 0.15, -1.6, 0.14, 1.6); c.fillRect(-w * 0.24, -1.7, w * 0.47, 0.16); banner(c, -w * 0.02, -1.55, 0.5, 1.0, pp); } }

  /* ======================= the three lands ======================= */
  // layer kinds: 'strip' (wrapping, per tiles, up/dn tiles over/under its horizon), 'spr' (a sprite set at places along a period),
  // 'stars' (screen-resolution tiles), 'frag' (the floating pieces), 'motes'. p: slide; q: density weight; drift: tiles a second.
  const CLO_P = (R, k) => ({ R, wall: mix('#B89480', '#E8C8A8', k), dark: mix('#3A2630', '#6A4A4E', k), void: mix('#1E141A', '#3A2A30', k), roof: mix('#2A1C24', '#523A40', k), win: '#F6C77A', step: mix('#C8A890', '#F0D8C0', k), ban: mix('#C8B8A0', '#E8DCC8', k), lamp: '#F6C77A', eyeSt: '#E8D8C0' });
  const CRT_P = (R, k) => ({ R, wall: mix('#6E6CA0', '#C9C5EC', k), dark: mix('#1C1C40', '#3A3A70', k), void: mix('#0C0C24', '#1E1E46', k), roof: mix('#14142E', '#2C2C58', k), win: '#E8DCB0', step: mix('#8A88C0', '#D8D4F0', k), ban: mix('#A8A4D8', '#E4E2F4', k), lamp: '#E8DCB0', eyeSt: '#E4E2F4' });
  const LAND2 = {
    cloister: { per: 96, ya: 1.0, top: '#15142A', bot: '#18142A',
      sky: [[-36, '#15142A'], [-26, '#22203E'], [-17, '#3C2E4E'], [-10, '#6A4458'], [-5, '#A6645E'], [-2, '#D88E68'], [-0.3, '#F4BC86'], [0.8, '#E8AA82'], [2.5, '#B08088'], [6, '#6E5670'], [11, '#443A56'], [18, '#28223A'], [26, '#18142A']],
      layers: [
        { id: 'sun', k: 'spr', p: 0.03, per: 160, q: 0.42, w: 26, h: 26, places: [[19, -8.2, 1]], paint: sunPaint },
        { id: 'cirrus', k: 'strip', p: 0.02, per: 130, up: 30, dn: 0, q: 0.3, drift: 0.03, paint: cloCirrus, lite: 1 },
        { id: 'birds', k: 'spr', p: 0.07, per: 90, q: 0.9, w: 6, h: 3, places: [[-14, -12, 1], [22, -16, 0.7]], drift: 0.35, bob: 0.4, paint: birdsPaint, lite: 1 },
        { id: 'peaks', k: 'strip', p: 0.05, per: 110, up: 22, dn: 2.5, q: 0.5, c0: 0.55, paint: cloPeaks, cover: 1 },
        { id: 'cloudF', k: 'strip', p: 0.065, per: 96, up: 2, dn: 4.5, q: 0.42, drift: 0.04, paint: S => { cloudPx(S, { lit: '#FFE6C2', mid: '#DCA492', sh: '#8E7290', ly0: 0.5, r: 1.0, rows: 3, gap: 0.8, seed: 5, fadeL: 2.5, haze: [-2, 0.15, 4, 0.35, '#D8A090'] }); }, lite: 1 },
        { id: 'massif', k: 'strip', p: 0.11, per: 90, up: 17, dn: 4, q: 0.74, c0: 0.3, paint: cloMassif, cover: 1 },
        { id: 'mistC', k: 'strip', p: 0.13, per: 100, up: 9, dn: 2, q: 0.3, drift: 0.06, paint: S => mistBands(S, '#C08A8C', '#FFD8B4', 34, 19), lite: 1 },
        { id: 'cloudM', k: 'strip', p: 0.15, per: 84, up: 3, dn: 5.5, q: 0.54, drift: 0.08, paint: S => { cloudPx(S, { lit: '#FFE2BA', mid: '#C2908E', sh: '#64506E', ly0: 2.4, r: 1.6, rows: 3, gap: 1.1, seed: 9, fadeL: 2.5, haze: [0, 0.05, 6, 0.3, '#8A6C80'] }); } },
        { id: 'crags', k: 'strip', p: 0.23, per: 76, up: 14, dn: 7, q: 0.95, c0: 0.62, paint: cloCrags },
        { id: 'cloudN', k: 'strip', p: 0.31, per: 72, up: 3.5, dn: 8.5, q: 0.6, drift: 0.13, paint: S => { cloudPx(S, { lit: '#FFE8C6', mid: '#A87E8C', sh: '#3E3452', ly0: 5.6, r: 2.4, rows: 3, gap: 1.5, seed: 13, fadeL: 3.5, haze: [4, 0, 12, 0.35, '#2E2840'] }); } },
        { id: 'under', k: 'under', p: 0.31, ly0: 7.2, cols: [[0, '#6A5470', 0], [1.2, '#5A4A66', 0.9], [3, '#4A3E5A'], [8, '#30283E'], [16, '#201A2E'], [26, '#18142A']] },
        { id: 'cloudD', k: 'strip', p: 0.4, per: 80, up: 3, dn: 6, q: 0.5, drift: 0.1, paint: S => { cloudPx(S, { lit: '#B48C98', mid: '#5E4C66', sh: '#2A2238', ly0: 12.5 - 10, r: 2.2, rows: 2, gap: 1.6, seed: 17, fadeL: 3.5, flat: 0.45, alpha: 0.85, haze: [0, 0.2, 6, 0.5, '#241E32'] }); }, lite: 1, ly: 10 },
        { id: 'frag', k: 'frag', per: 88, bands: [[0.36, 0.62, 0], [0.5, 0.86, 1], [0.66, 1.1, 1]], n: [4, 3, 3], ly: [-13, 9], F: { kind: 'slab', seed: 3, w: 4.6, h: 2.6, body: '#4A3644', bodyD: '#2A2030', strata: '#9A7A5C', top: '#E8D4B8', topD: '#8A7260', void: '#140E18' }, far: '#A88090', farK: 0.5, rim: '#FFDDB0' },
        { id: 'motes', k: 'motes', col: '#FFE2B8', n: 34, p: 0.55, rise: 0.15 } ] },
    courtyard: { per: 96, ya: 1.0, top: '#03030C', bot: '#06061A',
      sky: [[-36, '#03030E'], [-24, '#060620'], [-14, '#10103A'], [-7, '#1E1E52'], [-3, '#34327A'], [-0.8, '#5A56A0'], [0.4, '#6E6AB0'], [1.8, '#4E4A90'], [4, '#302E68'], [9, '#1C1A46'], [16, '#0E0E2C'], [26, '#06061A']],
      layers: [
        { id: 'stars', k: 'stars' },
        { id: 'milky', k: 'strip', p: 0.02, per: 140, up: 34, dn: 0, q: 0.36, paint: crtMilky, lite: 1 },
        { id: 'curt', k: 'strip', p: 0.035, per: 110, up: 26, dn: 0, q: 0.3, drift: 0.12, paint: crtCurtains, lite: 1, alpha: 0.85 },
        { id: 'moon', k: 'spr', p: 0.025, per: 170, q: 0.6, w: 16, h: 16, places: [[-13, -17.5, 1]], paint: moonPaint },
        { id: 'spiresF', k: 'strip', p: 0.055, per: 110, up: 14, dn: 3, q: 0.48, paint: crtSpiresF },
        { id: 'veilF', k: 'spr', p: 0.085, per: 120, q: 0.55, w: 14, h: 12, places: [[-44, -11.5, 0.75], [4, -13.5, 0.9], [40, -10.5, 0.65]], sway: 1, paint: veilPaint },
        { id: 'basinF', k: 'strip', p: 0.075, per: 96, up: 2.5, dn: 6, q: 0.44, drift: 0.04, paint: S => { cloudPx(S, { lit: '#B4B0E0', mid: '#5E5AA0', sh: '#2E2C68', ly0: 0.6, r: 1.0, rows: 3, gap: 0.8, seed: 21, fadeL: 2.5, flat: 0.5, sun: -1, haze: [-2, 0.15, 4, 0.35, '#8A86C8'] }); }, lite: 1 },
        { id: 'arcade', k: 'strip', p: 0.13, per: 92, up: 12, dn: 4, q: 0.74, paint: crtArcade },
        { id: 'mistA', k: 'strip', p: 0.14, per: 100, up: 7, dn: 2, q: 0.3, drift: 0.05, paint: S => mistBands(S, '#5A58A0', '#C9C5EC', 28, 23), lite: 1 },
        { id: 'veilN', k: 'spr', p: 0.16, per: 100, q: 0.62, w: 14, h: 12, places: [[-31, -11, 1.05], [24, -12, 0.95]], sway: 1, paint: veilPaint },
        { id: 'mistM', k: 'strip', p: 0.17, per: 84, up: 3, dn: 6, q: 0.52, drift: 0.07, paint: S => { cloudPx(S, { lit: '#B8B4E4', mid: '#4C4890', sh: '#22205A', ly0: 2.4, r: 1.6, rows: 3, gap: 1.1, seed: 25, fadeL: 2.5, flat: 0.5, sun: -1, haze: [0, 0.05, 6, 0.3, '#4A4888'] }); } },
        { id: 'shards', k: 'strip', p: 0.25, per: 78, up: 15, dn: 7, q: 0.95, paint: crtShards },
        { id: 'mistN', k: 'strip', p: 0.32, per: 72, up: 3.5, dn: 9, q: 0.6, drift: 0.12, paint: S => { cloudPx(S, { lit: '#C4C0EC', mid: '#423E86', sh: '#18163E', ly0: 5.6, r: 2.4, rows: 3, gap: 1.5, seed: 29, fadeL: 3.5, flat: 0.5, sun: -1, haze: [4, 0, 12, 0.35, '#16163A'] }); } },
        { id: 'under', k: 'under', p: 0.32, ly0: 7.2, cols: [[0, '#3A3874', 0], [1.2, '#2E2C66', 0.9], [3, '#22205A'], [8, '#14143A'], [16, '#0A0A26'], [26, '#06061A']] },
        { id: 'basinD', k: 'strip', p: 0.4, per: 80, up: 3, dn: 6, q: 0.5, drift: 0.08, ly: 10, paint: S => { cloudPx(S, { lit: '#7A76B8', mid: '#2E2C68', sh: '#101034', ly0: 2.5, r: 2.2, rows: 2, gap: 1.6, seed: 33, fadeL: 3.5, flat: 0.45, alpha: 0.85, sun: -1, haze: [0, 0.2, 6, 0.5, '#0E0E30'] }); }, lite: 1 },
        { id: 'frag', k: 'frag', per: 84, bands: [[0.36, 0.55, 0], [0.5, 0.75, 1], [0.66, 0.95, 1]], n: [4, 3, 3], ly: [-15, 9], F: { kind: 'shard', seed: 7, w: 3.4, h: 5.2, calc: '#D8D1BB', calcD: '#8A86A8', calcE: '#F0EBDB', navy: '#2C2E62', navyD: '#14163A', navyE: '#7E80C8', glow: '#C9C5EC' }, far: '#3A3874', farK: 0.5, rim: '#E4E2F4' },
        { id: 'motes', k: 'motes', col: '#D8D4FF', n: 28, p: 0.55, rise: 0.08 } ] },
    sanctuary: { per: 96, ya: 1.0, top: '#0A0506', bot: '#080304',
      sky: [[-36, '#0C0607'], [-26, '#140909'], [-16, '#1E0D0D'], [-8, '#2A1311'], [-3, '#3A1A15'], [-0.5, '#4A2219'], [1, '#3E1A14'], [4, '#2C120F'], [9, '#1C0B0A'], [16, '#110607'], [26, '#080304']],
      layers: [
        { id: 'wall', k: 'strip', p: 0.035, per: 72, up: 30, dn: 2, q: 0.44, c0: 0.5, paint: sncWall, lite: 0, cover: 1 },
        { id: 'eye', k: 'spr', p: 0.035, per: 72, q: 0.62, w: 40, h: 22, places: [[0, -11, 1]], paint: eyePaint },
        { id: 'shaftF', k: 'spr', p: 0.06, per: 72, q: 0.22, w: 10, h: 34, places: [[-30, -15, 1], [-14, -15, 0.9], [17, -15, 1.1], [33, -15, 0.9]], add: 1, pulse: 0.5, paint: shaftPaint, lite: 1 },
        { id: 'ribs', k: 'strip', p: 0.085, per: 96, up: 34, dn: 0, c0: 0.5, q: 0.42, paint: sncRibs },
        { id: 'hazeF', k: 'strip', p: 0.1, per: 88, up: 3, dn: 7, q: 0.42, drift: 0.04, paint: S => { cloudPx(S, { lit: '#6A2A22', mid: '#3A1612', sh: '#1A0808', ly0: 1, r: 2.0, rows: 2, gap: 1.2, seed: 41, fadeL: 3.5, flat: 0.32, alpha: 0.85, haze: [-2, 0.2, 5, 0.4, '#2A100E'] }); embersIn(S, 0.5, 5); }, lite: 1 },
        { id: 'hornF', k: 'spr', p: 0.15, per: 64, q: 0.6, w: 6, h: 38, places: [[-27, -10, 0.72, 1], [-9, -10, 0.66, 2], [8, -10, 0.74, 3], [24, -10, 0.68, 4]], paint: hornPaint, tint: 0.45 },
        { id: 'shaftN', k: 'spr', p: 0.18, per: 80, q: 0.22, w: 10, h: 34, places: [[-16, -13, 1.2], [18, -13, 1.0]], add: 1, pulse: 0.6, paint: shaftPaint, lite: 1 },
        { id: 'hazeM', k: 'strip', p: 0.2, per: 80, up: 3, dn: 7, q: 0.5, drift: 0.07, paint: S => { cloudPx(S, { lit: '#7A3226', mid: '#3A1612', sh: '#160707', ly0: 2.6, r: 2.6, rows: 2, gap: 1.5, seed: 45, fadeL: 3.5, flat: 0.3, alpha: 0.85, haze: [0, 0.1, 6, 0.35, '#200C0A'] }); embersIn(S, 2.5, 4); } },
        { id: 'hornN', k: 'spr', p: 0.28, per: 76, q: 0.85, w: 6, h: 38, places: [[-23, -9, 1.05, 5], [6, -9, 0.95, 6], [30, -9, 1.0, 7]], paint: hornPaint, tint: 0.18 },
        { id: 'hazeN', k: 'strip', p: 0.33, per: 72, up: 3.5, dn: 9, q: 0.58, drift: 0.11, paint: S => { cloudPx(S, { lit: '#843A2C', mid: '#321210', sh: '#0E0505', ly0: 5.4, r: 3.2, rows: 2, gap: 1.8, seed: 49, fadeL: 4, flat: 0.3, alpha: 0.9, haze: [4, 0, 12, 0.3, '#100505'] }); } },
        { id: 'under', k: 'under', p: 0.33, ly0: 7.4, cols: [[0, '#2A100E', 0], [1.2, '#24100C', 0.9], [3, '#1C0B0A'], [8, '#120707'], [16, '#0C0405'], [26, '#080304']] },
        { id: 'hazeD', k: 'strip', p: 0.4, per: 80, up: 3, dn: 6, q: 0.5, drift: 0.07, ly: 10, paint: S => { cloudPx(S, { lit: '#5A2620', mid: '#2A0E0C', sh: '#0C0404', ly0: 2.5, r: 3.0, rows: 2, gap: 1.6, seed: 53, fadeL: 3.5, flat: 0.3, alpha: 0.8, haze: [0, 0.2, 6, 0.5, '#0C0405'] }); embersIn(S, 2.5, 3); }, lite: 1 },
        { id: 'frag', k: 'frag', per: 84, bands: [[0.36, 0.55, 0], [0.5, 0.75, 1], [0.66, 0.95, 1]], n: [4, 3, 3], ly: [-15, 9], F: { kind: 'slab', seed: 11, w: 4.0, h: 3.0, body: '#2A2426', bodyD: '#18141A', strata: '#4A3A34', top: '#5A5250', topD: '#2A2426', void: '#0A0606', crack: '#D0705E', crackGlow: '#BF675D' }, far: '#3A1814', farK: 0.55, rim: '#E08A7E' },
        { id: 'motes', k: 'motes', col: '#F0907A', n: 36, p: 0.55, rise: 0.35 } ] } };

  /* ---- cloister ---- */
  function cloPeaks(S) { const per = S.per;
    const sv = 0.55 * per + 19 / 0.05 * 0, vd = u => Math.abs(md(u - sv - 19 + per / 2, per) - per / 2), h0 = u => 3 + 15 * Math.pow(rid(u, per, 0.03, 101, 4), 2.1) + 4 * Math.pow(Math.max(0, Math.sin(u / per * TAU * 3 + 1.2)), 5) + 0.7 * fb(u, 0.5, per, 0.6, 103, 2), h = u => h0(u) * (1 - 0.72 * Math.exp(-Math.pow(vd(u) / 7, 2))) + 0.6;   // (a saddle where the sun sets)
    massPx(S, h, { sh: '#6E6284', mid: '#A88498', lit: '#FACCA2', rim: '#FFF0D8', snow: '#FFF0E0', snowD: 6, seed: 107, facet: 1.1, rimK: 0.9, ff: 0.18, gamma: 1.15, strK: 0.3 });
    tu(S); const c = S.c, R = RNG(11), P = CLO_P(R, 0.9); for (let i = 0; i < 4; i++) { const u = R() * per; wrapX(S, u, 1, x => { tower(c, x, -h(x) + 0.45, 0.32, 1.0 + R() * 1.0, P); }); }
    finish(S, { haze: [-20, 0.28, 1.5, 0.92, '#E8AC8A'], rim: '#FFE8CC', rimW: 0.05, rimK: 0.3, grain: 4, glow: 215 }); }
  function cloMassif(S) { const per = S.per, fx = 0.3 * per, fw = 17;   // the great face where the eyelids are carved
    const base = u => 1.5 + 10 * Math.pow(rid(u, per, 0.045, 201, 4), 1.7) + 1.0 * fb(u, 0.5, per, 0.5, 203, 3), dfx = u => md(u - fx + per / 2, per) - per / 2;
    const h = u => { const d = dfx(u), k = 1 - ss(fw * 0.42, fw * 0.5 + 4, Math.abs(d)); return lerp(base(u), 13.8 + 2.2 * Math.pow(rid(u, per, 0.16, 209, 3), 2) + 0.8 * fb(u, 0.5, per, 0.6, 205, 3) - 0.012 * d * d, k); };
    massPx(S, h, { sh: '#36304A', mid: '#6E5066', lit: '#EAA886', rim: '#FFDCB4', snow: '#F6DEC6', snowD: 1.6, seed: 207, facet: 1.0, ff: 0.26, fade: 4, strK: 0.1 });
    tu(S); const c = S.c, R = RNG(21), P = CLO_P(R, 0.5);
    // the face: a shallow great niche hewn in the cliff, two colossal closed eyelids carved either side, the stair rising between them
    wrapX(S, fx, fw, x => { c.save(); c.beginPath(); c.moveTo(x - 7.6, 1); c.lineTo(x - 7.2, -9.5); c.quadraticCurveTo(x - 6, -13.2, x, -13.4); c.quadraticCurveTo(x + 6, -13.2, x + 7.2, -9.5); c.lineTo(x + 7.6, 1); c.closePath();
      c.fillStyle = 'rgba(40,24,34,.32)'; c.fill(); c.clip(); c.fillStyle = 'rgba(255,214,176,.10)'; c.fillRect(x - 7.6, -14, 1.0, 16); c.fillStyle = 'rgba(20,10,18,.25)'; c.fillRect(x + 5.4, -14, 2.4, 16); c.restore();
      c.strokeStyle = 'rgba(255,220,186,.35)'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(x - 7.2, -9.5); c.quadraticCurveTo(x - 6, -13.2, x, -13.4); c.quadraticCurveTo(x + 6, -13.2, x + 7.2, -9.5); c.stroke();
      for (const s of [-1, 1]) { const ex = x + s * 3.6, ey = -6.6, ew = 5.4, eh = 2.4; c.fillStyle = 'rgba(34,20,28,.55)'; almond(c, ex, ey + 0.25, ew + 0.7, eh + 0.6); c.fill();
        const g = c.createLinearGradient(0, ey - eh, 0, ey + 0.4); g.addColorStop(0, '#E6BE9E'); g.addColorStop(0.6, '#B88A7A'); g.addColorStop(1, '#7A5A5E'); c.fillStyle = g; c.beginPath(); c.moveTo(ex - ew / 2, ey); c.quadraticCurveTo(ex, ey - eh * 2, ex + ew / 2, ey); c.quadraticCurveTo(ex, ey + eh * 0.5, ex - ew / 2, ey); c.fill();
        c.fillStyle = '#6A4C54'; c.beginPath(); c.moveTo(ex - ew / 2, ey); c.quadraticCurveTo(ex, ey + eh * 0.5, ex + ew / 2, ey); c.quadraticCurveTo(ex, ey + eh * 1.9, ex - ew / 2, ey); c.fill();
        c.strokeStyle = 'rgba(30,16,24,.9)'; c.lineWidth = 0.16; c.beginPath(); c.moveTo(ex - ew / 2 + 0.1, ey); c.quadraticCurveTo(ex, ey + eh * 0.5, ex + ew / 2 - 0.1, ey); c.stroke();
        c.lineWidth = 0.1; for (let i = -4; i <= 4; i++) { const u = i / 4.6, lx = ex + u * ew * 0.44, ly = ey + eh * 0.25 * (1 - u * u) + 0.05; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + u * 0.55, ly + 1.0 - Math.abs(u) * 0.35); c.stroke(); }
        for (let k = 1; k <= 3; k++) { c.strokeStyle = k % 2 ? 'rgba(255,224,192,.32)' : 'rgba(30,16,24,.5)'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(ex - ew / 2 - k * 0.3, ey - k * 0.25); c.quadraticCurveTo(ex, ey - eh * 2 - k * 0.55, ex + ew / 2 + k * 0.3, ey - k * 0.25); c.stroke(); } }
      c.fillStyle = '#2A1A22'; c.fillRect(x - 0.8, -11.6, 1.6, 1.8); c.beginPath(); c.arc(x, -11.6, 0.8, Math.PI, 0); c.fill(); c.fillStyle = 'rgba(246,199,122,.6)'; c.fillRect(x - 0.3, -11.3, 0.6, 1.4);
      c.fillStyle = 'rgba(36,22,30,.6)'; c.fillRect(x - 0.75, -9.9, 1.5, 11); stairs(c, x, 0.8, x, -9.8, P); for (const s of [-1, 1]) { c.fillStyle = P.wall; c.fillRect(x + s * 0.85 - 0.08, -9.8, 0.16, 10.6); } tower(c, x - 1.9, -9.6, 0.5, 2.2, P); tower(c, x + 1.9, -9.6, 0.5, 2.2, P); });
    // terraces, stairs and bell towers on the slopes
    for (let i = 0; i < 8; i++) { const u = md(fx + fw * 0.5 + 3 + i * (per - fw - 6) / 8 + R() * 3, per); wrapX(S, u, 5, x => { const g = -h(x), w = 2.2 + R() * 2.6; if (R() < 0.55) { terrace(c, x - w / 2, g + 0.7 + R() * 1.4, w, P); stairs(c, x + w * 0.4, g + 2.6, x + w * 0.55 + 1.2, g + 4.6, P); } else tower(c, x, g + 0.45, 0.45 + R() * 0.2, 2.2 + R() * 1.8, P); }); }
    finish(S, { haze: [-16, 0.14, 3, 0.58, '#B0848E'], rim: '#FFD8AE', rimW: 0.05, rimK: 0.4, side: '#FFC090', sideW: 0.08, sideK: 0.25, grain: 5, glow: 200 }); }
  function cloCrags(S) { const per = S.per;   // near crags: isolated spires and a long ridge, gaps between them where the clouds show
    const spire = u => { let m = 0; const j = (fb(u, 0.5, per, 0.35, 311, 3) - 0.5) * 0.9; for (const [f, hgt, w] of [[0.08, 13, 2.6], [0.2, 9, 2], [0.36, 14.5, 3.4], [0.5, 8, 1.8], [0.62, 11.5, 4.8], [0.78, 15, 2.8], [0.9, 10, 2.4]]) { const d0 = md(u - f * per + per / 2, per) - per / 2, d = Math.abs(d0 + j * w) / (w * (d0 > 0 ? 1.25 : 0.8)); m = Math.max(m, hgt * (1 - Math.pow(Math.min(1, d), 1.6)) - (d > 1 ? (d - 1) * 3 : 0)); } return m; };
    const h = u => { const sp = spire(u) * (0.8 + 0.4 * fb(u, 0.5, per, 0.5, 309, 3)), q = sp / 2.4 + fb(u, 0.5, per, 0.3, 313, 2) * 1.5, st = (q - Math.floor(q)), ledge = ss(0.72, 0.9, st) * 0.9 * ss(2, 5, sp); return -5.2 + sp - ledge + 1.4 * fb(u, 0.5, per, 0.9, 303, 4) + 1.8 * Math.pow(rid(u, per, 0.5, 301, 3), 2) * ss(1, 6, sp); };
    massPx(S, h, { sh: '#1C1828', mid: '#3E2C40', lit: '#CC8A6C', rim: '#FFD4A8', seed: 307, facet: 1.3, rimK: 1, ff: 0.4, gamma: 1.35, strK: 0.12, fade: 5.5 });
    tu(S); const c = S.c, R = RNG(31), P = CLO_P(R, 0.25);
    // a cloister on the long ridge: its colonnade, stone banners from the cornice; a bell tower on a spire; a beast curled round its eye
    for (const [fu, kind] of [[0.36, 'tow'], [0.62, 'col'], [0.78, 'beast'], [0.08, 'tow2'], [0.9, 'house']]) { const u = fu * per; wrapX(S, u, 6, x => { const g = -spire(x) + 4.4 + 0.4;
      if (kind === 'col') { const w = 5.4; c.fillStyle = P.dark; c.fillRect(x - w / 2 - 0.3, g, w + 0.6, 2.2); colonnade(c, x - w / 2, g, w, 2.2, P); for (let b = 0; b < 4; b++) banner(c, x - w / 2 + 0.6 + b * (w - 1.2) / 3, g - 2.2, 0.5, 1.3, P); }
      else if (kind === 'tow') { tower(c, x, g + 0.2, 1.2, 6.5, P); house(c, x + 0.7, g + 0.4, 1.4, 1.2, P); }
      else if (kind === 'tow2') tower(c, x, g + 0.2, 0.9, 4.5, P); else if (kind === 'house') { house(c, x - 1, g + 0.3, 2, 1.4, P); }
      else { beast(c, x, g + 0.2, 1.3, P); } }); }
    for (let i = 0; i < 5; i++) { const u = R() * per; wrapX(S, u, 3, x => { const g = -h(x) + 0.5; if (g < 1) stairs(c, x, g, x + 1.4 + R(), g + 3.0, P); }); }
    finish(S, { haze: [-12, 0.02, 7, 0.38, '#4E3E58'], rim: '#FFD0A4', rimW: 0.05, rimK: 0.45, side: '#F6A880', sideW: 0.08, sideK: 0.35, grain: 6, glow: 200 }); }
  function cloCirrus(S) { tu(S); const c = S.c, R = RNG(17), per = S.per;   // high thin cloud lit gold from below by the low sun
    for (let i = 0; i < 26; i++) { const x = R() * per, y = -27 + R() * 17, w = 6 + R() * 16, hh = 0.25 + R() * 0.5, warm = ss(-30, -12, y); wrapX(S, x, w, xx => { c.save(); c.translate(xx, y); c.rotate((R() - 0.5) * 0.08);
      const g = c.createLinearGradient(0, -hh, 0, hh); g.addColorStop(0, 'rgba(120,96,140,0)'); g.addColorStop(0.55, rgba(mix('#8A6E9A', '#F0A878', warm), 0.22)); g.addColorStop(0.8, rgba(mix('#C8A0B0', '#FFD0A0', warm), 0.32)); g.addColorStop(1, 'rgba(255,214,170,0)'); c.fillStyle = g;
      c.beginPath(); c.moveTo(-w / 2, 0); c.quadraticCurveTo(-w * 0.2, -hh * 1.4, w * 0.1, -hh * 0.6); c.quadraticCurveTo(w * 0.35, -hh * 1.2, w / 2, 0); c.quadraticCurveTo(0, hh * 1.1, -w / 2, 0); c.fill(); c.restore(); }); } }
  // thin bands of valley mist lying across the slopes (soft, horizontal, brighter on their upper edge)
  function mistBands(S, col, hi, n, seed) { tu(S); const c = S.c, R = RNG(seed), per = S.per; for (let i = 0; i < n; i++) { const x = R() * per, y = -S.up + 0.8 + R() * (S.up + S.dn - 1.6), w = 8 + R() * 18, hh = 0.35 + R() * 0.6; wrapX(S, x, w, xx => { c.save(); c.translate(xx, y);
      const g = c.createLinearGradient(0, -hh, 0, hh); g.addColorStop(0, rgba(hi, 0)); g.addColorStop(0.3, rgba(hi, 0.3)); g.addColorStop(0.6, rgba(col, 0.22)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(-w / 2, 0); c.bezierCurveTo(-w * 0.25, -hh * 1.3, w * 0.25, -hh * 0.9, w / 2, 0); c.bezierCurveTo(w * 0.2, hh * 1.2, -w * 0.3, hh * 0.9, -w / 2, 0); c.fill(); c.restore(); }); } }
  function sunPaint(S) { const c = S.c, o = S.w / 2; c.setTransform(S.D, 0, 0, S.D, 0, 0);
    blob(c, o, o, 13, '#E8A070', 0.32); blob(c, o, o, 7, '#FFD49A', 0.42); blob(c, o, o, 3.6, '#FFF0D0', 0.6);
    c.save(); c.translate(o, o); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + (i % 3) * 0.07, L = 7 + (i * 37 % 5), w = 0.05 + (i % 2) * 0.04; c.rotate(TAU / 16); const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,232,196,.16)'); g.addColorStop(1, 'rgba(255,232,196,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(2, -w * 2); c.lineTo(L, -w * 7); c.lineTo(L, w * 7); c.lineTo(2, w * 2); c.closePath(); c.fill(); void a; } c.restore();
    const g = c.createRadialGradient(o - 0.5, o - 0.6, 0.2, o, o, 2.1); g.addColorStop(0, '#FFFBEE'); g.addColorStop(0.7, '#FFE6BC'); g.addColorStop(1, '#F6C890'); c.fillStyle = g; c.beginPath(); c.arc(o, o, 2.1, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(o, o, 2.1, 0, TAU); c.clip(); for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(176,112,96,.22)'; c.fillRect(o - 3, o + 0.2 + i * 0.5, 6, 0.12 + i * 0.03); } c.restore(); }
  function birdsPaint(S) { const c = S.c, R = RNG(5); c.setTransform(S.D, 0, 0, S.D, 0, 0); c.strokeStyle = 'rgba(46,28,36,.85)'; c.lineWidth = 0.08;
    for (let i = 0; i < 7; i++) { const x = 0.6 + R() * 4.8, y = 0.6 + R() * 1.8, s = 0.18 + R() * 0.16; c.beginPath(); c.moveTo(x - s, y - s * 0.4); c.quadraticCurveTo(x - s * 0.4, y - s * 0.55, x, y); c.quadraticCurveTo(x + s * 0.4, y - s * 0.55, x + s, y - s * 0.4); c.stroke(); } }

  /* ---- courtyard ---- */
  function crtMilky(S) { const { W, H, D, per } = S, im = S.c.getImageData(0, 0, W, H), d = im.data, A = hex('#B8B4E8'), B = hex('#E8DCC8');
    for (let x = 0; x < W; x++) { const u = uOf(S, x), cy = -20 + 6 * Math.sin(u / per * TAU) + 2.2 * Math.sin(u / per * TAU * 3 + 1) + 1.5 * (fb(u, 0.5, per, 0.08, 501, 2) - 0.5) * 2;
      for (let y = 0; y < H; y++) { const ly = y / D - S.up, dd = (ly - cy) / 4.2; if (Math.abs(dd) > 2.2) continue; const n = fb(u, ly, per, 0.28, 503, 4), lane = ss(0.52, 0.7, fb(u, ly * 1.6, per, 0.5, 507, 3)), core = Math.exp(-dd * dd * 1.4);
        const a = clamp(core * (0.25 + 0.55 * n) * (1 - 0.45 * lane * Math.exp(-dd * dd * 4)), 0, 1) * 0.5, w2 = ss(0.4, 0.8, n), i = (y * W + x) * 4; d[i] = lerp(A[0], B[0], w2); d[i + 1] = lerp(A[1], B[1], w2); d[i + 2] = lerp(A[2], B[2], w2); d[i + 3] = 255 * a; } }
    S.c.putImageData(im, 0, 0); tu(S); const c = S.c, R = RNG(9); for (let i = 0; i < per * 22; i++) { const u = R() * per, cy = -20 + 6 * Math.sin(u / per * TAU) + 2.2 * Math.sin(u / per * TAU * 3 + 1), ly = cy + (R() + R() + R() - 1.5) * 3.2; if (ly < -S.up) continue; c.fillStyle = `rgba(240,238,255,${0.25 + R() * 0.5})`; const s = 0.04 + R() * 0.05; c.fillRect(u, ly, s, s); } }
  function crtCurtains(S) { const { W, H, D, per } = S, im = S.c.getImageData(0, 0, W, H), d = im.data, A = hex('#9A96D8'), B = hex('#BCD4E4'), C2 = hex('#ECEAFA');
    // faint veil-curtains of light high in the night (aurora-like): broad soft folds, a brighter lower hem, fading out upward
    for (let x = 0; x < W; x++) { const u = uOf(S, x), base = -9 - 4 * fb(u, 0.5, per, 0.035, 601, 2), ht = 8 + 6 * fb(u, 0.5, per, 0.05, 603, 2), fold = fb(u, 0.5, per, 0.45, 605, 3), band = ss(0.38, 0.62, fb(u, 0.5, per, 0.045, 609, 2));
      for (let y = 0; y < H; y++) { const ly = y / D - S.up, k = (base - ly) / ht; if (k < -0.1 || k > 1.2) continue; const hem = 0.25 + 0.75 * Math.exp(-Math.max(0, k) * 4), fade = (1 - ss(0.2, 1.1, k)) * ss(-0.1, 0.06, k), f2 = 0.3 + 0.7 * fold * fold, a = clamp(fade * f2 * hem * band * 0.5, 0, 1), i = (y * W + x) * 4, w2 = clamp(k * 1.3, 0, 1);
        d[i] = lerp(lerp(C2[0], A[0], w2), B[0], fold * 0.4); d[i + 1] = lerp(lerp(C2[1], A[1], w2), B[1], fold * 0.4); d[i + 2] = lerp(lerp(C2[2], A[2], w2), B[2], fold * 0.4); d[i + 3] = 255 * a; } }
    S.c.putImageData(im, 0, 0); }
  function moonPaint(S) { const c = S.c, o = S.w / 2; c.setTransform(S.D, 0, 0, S.D, 0, 0); blob(c, o, o, 8, '#8A86C8', 0.3); blob(c, o, o, 4, '#C9C5EC', 0.4);
    c.strokeStyle = 'rgba(201,197,236,.14)'; c.lineWidth = 0.12; c.beginPath(); c.arc(o, o, 3.4, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(201,197,236,.07)'; c.lineWidth = 0.25; c.beginPath(); c.arc(o, o, 5.2, 0, TAU); c.stroke();
    const g = c.createRadialGradient(o - 0.5, o - 0.5, 0.2, o, o, 1.8); g.addColorStop(0, '#FAF8FF'); g.addColorStop(0.75, '#E4E2F4'); g.addColorStop(1, '#BAB6DC'); c.fillStyle = g; c.beginPath(); c.arc(o, o, 1.8, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(o, o, 1.8, 0, TAU); c.clip(); const R = RNG(17); for (let i = 0; i < 12; i++) { const a = R() * TAU, r = R() * 1.5, s = 0.1 + R() * 0.32; c.fillStyle = `rgba(150,146,190,${0.25 + R() * 0.3})`; c.beginPath(); c.arc(o + Math.cos(a) * r, o + Math.sin(a) * r, s, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(120,116,170,.35)'; c.beginPath(); c.arc(o + 0.9, o + 0.3, 1.9, 0, TAU); c.fill(); c.restore(); }
  function crtSpiresF(S) { const per = S.per; const h = u => { const s = md(u, 3.1), j = Math.floor(u / 3.1), hj = hs(md(j, Math.round(per / 3.1)), 3, 511); const sp = hj > 0.45 ? (2 + 8 * hj) * Math.max(0, 1 - Math.abs(s - 1.55) / (0.25 + 0.4 * hj)) : 0; return 2.2 + 3 * Math.pow(rid(u, per, 0.04, 513, 3), 1.4) + sp; };
    massPx(S, h, { sh: '#20204A', mid: '#3E3C74', lit: '#8480BC', rim: '#E4E2F4', seed: 515, facet: 0.8, sun: -1, rimK: 0.7, fade: 2.5, strK: 0.12 });
    tu(S); const c = S.c, R = RNG(41), P = CRT_P(R, 0.4); for (let i = 0; i < 6; i++) { const u = R() * per; wrapX(S, u, 3, x => { const g = -h(x) + 0.4; if (R() < 0.5) terrace(c, x - 1.2, g, 2.4, P); else tower(c, x, g, 0.4, 1.5 + R(), P); }); }
    finish(S, { haze: [-14, 0.3, 2, 0.8, '#4E4C8C'], rim: '#E4E2F4', rimW: 0.06, rimK: 0.3, grain: 5, glow: 180 }); }
  function crtArcade(S) { const per = S.per; const h = u => 1.4 + 2.4 * Math.pow(rid(u, per, 0.05, 521, 3), 1.2) + 0.4 * fb(u, 0.5, per, 0.7, 523, 2);
    massPx(S, h, { sh: '#14143A', mid: '#2C2C5E', lit: '#6A68A8', rim: '#D8D4F4', seed: 525, facet: 0.8, sun: -1, fade: 3.5, strK: 0.12 }); tu(S); const c = S.c, R = RNG(51), P = CRT_P(R, 0.5);
    // a long arcade of veiled arches on the ridge (two tiers), its veils glowing faintly; domes and towers along it
    const ax0 = 4, ax1 = per - 4; for (let x = ax0; x < ax1; x += 2.2) { const g = Math.max(-h(x - 1), -h(x + 1)) - 0.1, top1 = -6.0, top2 = -8.6; if (hs(Math.round(x * 10), 1, 527) < 0.12) continue;
      c.fillStyle = P.dark; c.fillRect(x - 0.22, top1, 0.44, g - top1); c.fillStyle = P.wall; c.fillRect(x - 0.22, top1, 0.18, g - top1);
      c.fillStyle = P.void; c.beginPath(); c.moveTo(x + 0.22, g); c.lineTo(x + 0.22, top1 + 1.6); c.quadraticCurveTo(x + 1.1, top1 + 0.1, x + 1.98, top1 + 1.6); c.lineTo(x + 1.98, g); c.closePath(); c.fill();
      if (hs(Math.round(x * 10), 5, 531) < 0.16) { blob(c, x + 1.1, g - 1.2, 1.2, '#C4B38C', 0.5); c.fillStyle = 'rgba(232,210,160,.8)'; c.fillRect(x + 1.0, g - 1.6, 0.2, 0.45); } else if (hs(Math.round(x * 10), 2, 529) < 0.6) { const vg = c.createLinearGradient(0, top1 + 0.5, 0, g); vg.addColorStop(0, 'rgba(201,197,236,.55)'); vg.addColorStop(0.7, 'rgba(201,197,236,.22)'); vg.addColorStop(1, 'rgba(228,226,244,.5)'); c.fillStyle = vg; c.beginPath(); c.moveTo(x + 0.35, top1 + 1.5); c.quadraticCurveTo(x + 1.1, top1 + 0.35, x + 1.85, top1 + 1.5); c.lineTo(x + 1.85, g - 0.3 - 0.2 * hs(Math.round(x * 10), 4, 1)); c.quadraticCurveTo(x + 1.1, g - 0.1, x + 0.35, g - 0.35); c.closePath(); c.fill(); }
      c.fillStyle = P.dark; c.fillRect(x - 0.3, top1 - 0.3, 2.6, 0.35); c.fillStyle = P.wall; c.fillRect(x - 0.3, top1 - 0.4, 2.6, 0.12);
      c.fillStyle = P.dark; c.fillRect(x - 0.15, top2, 0.3, top1 - top2 - 0.3); c.fillStyle = P.void; c.beginPath(); c.moveTo(x + 0.15, top1 - 0.3); c.lineTo(x + 0.15, top2 + 0.8); c.quadraticCurveTo(x + 1.1, top2 - 0.1, x + 2.05, top2 + 0.8); c.lineTo(x + 2.05, top1 - 0.3); c.closePath(); c.fill(); c.fillStyle = P.wall; c.fillRect(x - 0.3, top2 - 0.3, 2.6, 0.14); }
    for (let i = 0; i < 6; i++) { const u = 6 + R() * (per - 12); const g = -8.9; if (R() < 0.5) tower(c, u, g + 0.1, 0.55, 2 + R() * 2, P); else { const k = R(); poly(c, [u - 0.5, g, u + (k - 0.5) * 0.8, g - 3.5 - k * 3, u + 0.5, g], R() < 0.5 ? P.wall : P.dark); } }
    finish(S, { haze: [-10, 0.18, 3, 0.55, '#3A3878'], rim: '#E4E2F4', rimW: 0.05, rimK: 0.45, side: '#B4B0E4', sideW: 0.08, sideK: 0.22, sun: -1, grain: 6, glow: 170 }); }
  function crtShards(S) { const per = S.per, OC = [0.06, 0.21, 0.33, 0.5, 0.64, 0.79, 0.92], oc = u => { let m = -9; for (let i = 0; i < OC.length; i++) { const dd = Math.abs(md(u - OC[i] * per + per / 2, per) - per / 2), w = 2.2 + 2.6 * hs(i, 1, 537); m = Math.max(m, (3 + 4 * hs(i, 2, 537)) * (1 - Math.pow(Math.min(1.6, dd / w), 1.4)) - 1.2); } return m; }, h = u => oc(u) + 1.2 * fb(u, 0.5, per, 0.7, 533, 3) + 1.4 * Math.pow(rid(u, per, 0.4, 531, 3), 2);
    massPx(S, h, { sh: '#10102E', mid: '#262654', lit: '#5A58A0', rim: '#D8D4F4', seed: 535, facet: 1.1, sun: -1, fade: 5.5, strK: 0.15 }); tu(S); const c = S.c, R = RNG(61);
    // the stone organism's shards heaved up through the cliffs: leaning facets, calcite lit by the moon, navy in shadow
    for (let i = 0; i < 14; i++) { const u = md(OC[i % OC.length] * per + (R() - 0.5) * 3.5, per); wrapX(S, u, 4, x => { const g = -h(x) + 0.8, H2 = 3 + R() * 9, wb = 0.6 + H2 * 0.09 + R() * 0.4, lean = (R() - 0.5) * 0.6, navy = R() < 0.45;
      const tip = [x + lean * H2, g - H2], m = [x + wb * (0.1 + R() * 0.3), g - H2 * 0.45];
      poly(c, [x - wb, g, tip[0], tip[1], m[0], m[1], x + wb * 0.2, g + 0.3], navy ? '#1C1E4A' : '#9A96BC'); poly(c, [m[0], m[1], tip[0], tip[1], x + wb, g, x + wb * 0.2, g + 0.3], navy ? '#3A3C7A' : '#D8D1BB');
      c.strokeStyle = navy ? 'rgba(160,164,230,.8)' : 'rgba(240,235,219,.95)'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(tip[0], tip[1]); c.lineTo(m[0], m[1]); c.lineTo(x + wb * 0.2, g + 0.3); c.stroke();
      if (R() < 0.6) { const s = 0.35 + R() * 0.25, xo = x + (R() < 0.5 ? -1 : 1) * wb * 1.3, tp = [xo - lean * H2 * s * 0.5, g - H2 * s]; poly(c, [xo - wb * s, g + 0.2, tp[0], tp[1], xo + wb * s, g + 0.2], navy ? '#9A96BC' : '#2A2C62'); } }); }
    finish(S, { haze: [-14, 0.04, 6, 0.4, '#2A2860'], rim: '#E4E2F4', rimW: 0.05, rimK: 0.4, side: '#C9C5EC', sideW: 0.08, sideK: 0.25, sun: -1, grain: 6, glow: 170 }); }
  function veilPaint(S) { const { W, H, D } = S, im = S.c.getImageData(0, 0, W, H), d = im.data, w = S.w, h = S.h, A = hex('#C9C5EC'), B = hex('#F0EEFF'), K = hex('#2A2860');
    // a vast pale veil hanging from nowhere: soft vertical folds, thinning toward its edges, brightest along its frayed hem
    for (let x = 0; x < W; x++) { const u = x / D / w, e = Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.7), f1 = Math.sin(u * TAU * 7.3 + Math.sin(u * 9) * 1.2), f2 = Math.sin(u * TAU * 17 + 1.3), fold = 0.5 + 0.32 * f1 + 0.12 * f2, hem = h * (0.84 + 0.05 * Math.sin(u * 6.3 + 0.7) + 0.012 * Math.sin(u * 29 + 2)) - 1.2 * Math.pow(Math.abs(u - 0.5) * 2, 3), top = 0.9;
      for (let y = 0; y < H; y++) { const ly = y / D; if (ly < top || ly > hem + 0.1) continue; const k = (ly - top) / (hem - top), hemk = Math.exp(-(hem - ly) * 1.6), a = e * (0.14 + 0.34 * k + 0.4 * hemk) * (0.35 + 0.65 * fold) * ss(0, 0.06, k) * clamp((hem + 0.1 - ly) * D * 0.5, 0, 1);
        const i = (y * W + x) * 4, wl = clamp(fold * 0.6 + hemk * 0.6, 0, 1), sh = (1 - fold) * 0.35; d[i] = lerp(lerp(A[0], B[0], wl), K[0], sh); d[i + 1] = lerp(lerp(A[1], B[1], wl), K[1], sh); d[i + 2] = lerp(lerp(A[2], B[2], wl), K[2], sh); d[i + 3] = 255 * clamp(a, 0, 1); } }
    S.c.putImageData(im, 0, 0); const c = S.c; c.setTransform(D, 0, 0, D, 0, 0);
    c.fillStyle = 'rgba(30,30,70,.55)'; c.fillRect(w * 0.06, 0.62, w * 0.88, 0.22); c.fillStyle = 'rgba(228,226,244,.35)'; c.fillRect(w * 0.06, 0.62, w * 0.88, 0.05); for (const u of [0.06, 0.94]) { c.fillStyle = 'rgba(228,226,244,.5)'; c.beginPath(); c.arc(w * u, 0.71, 0.24, 0, TAU); c.fill(); }
    for (const u of [0.2, 0.8]) { const g = c.createLinearGradient(0, 0, 0, 0.6); g.addColorStop(0, 'rgba(201,197,236,0)'); g.addColorStop(1, 'rgba(201,197,236,.4)'); c.fillStyle = g; c.fillRect(w * u - 0.03, 0, 0.06, 0.6); } }

  /* ---- sanctuary ---- */
  function sncWall(S) { const { per } = S, c = S.c; tu(S); const R = RNG(81);
    // the far wall leaning inward: courses, buttresses, two rows of burning slits, ledges with petrified plants
    const wg = c.createLinearGradient(0, -S.up, 0, S.dn); wg.addColorStop(0, '#120909'); wg.addColorStop(0.45, '#2A1614'); wg.addColorStop(0.85, '#3A1E18'); wg.addColorStop(1, '#2A1410'); c.fillStyle = wg; c.fillRect(-1, -S.up, per + 2, S.up + S.dn);
    for (let y = -S.up + 0.6; y < S.dn; y += 0.75) { c.fillStyle = 'rgba(8,3,4,.35)'; c.fillRect(-1, y, per + 2, 0.06); for (let x = (y * 7.3) % 1.6; x < per; x += 1.6) c.fillRect(x, y, 0.05, 0.75); }
    for (let x = 0; x < per; x += 9) { c.fillStyle = 'rgba(70,36,30,.55)'; poly(c, [x - 0.9, S.dn, x - 0.5, -S.up, x + 0.5, -S.up, x + 0.9, S.dn], 'rgba(58,30,26,.7)'); c.fillStyle = 'rgba(10,4,4,.6)'; poly(c, [x + 0.25, S.dn, x + 0.15, -S.up, x + 0.5, -S.up, x + 0.9, S.dn], 'rgba(10,4,4,.55)'); }
    for (const [y0, hgt, sp] of [[-24, 4.2, 3.0], [-14.5, 3.4, 2.25], [-6.5, 2.4, 1.5]]) for (let x = 1.5 + R() * 0.5; x < per; x += sp) { if (md(x, 9) < 0.95 || md(x, 9) > 8.05) continue; if (Math.abs(md(x - per * 0.5 + per / 2, per) - per / 2) < 19 && y0 > -20 && y0 < -3) continue;   // (the eye's place)
      const w = 0.16 + R() * 0.08; blob(c, x, y0 + hgt / 2, hgt * 0.65, '#BF675D', 0.18, 1.4); blob(c, x, y0 + hgt / 2, hgt * 0.3, '#E08A7E', 0.25, 2.2); const g = c.createLinearGradient(0, y0, 0, y0 + hgt); g.addColorStop(0, '#F0A890'); g.addColorStop(0.5, '#D8786A'); g.addColorStop(1, '#8A3A30'); c.fillStyle = g; c.fillRect(x - w / 2, y0, w, hgt); c.beginPath(); c.arc(x, y0, w / 2, Math.PI, 0); c.fill(); }
    for (const ly of [-19.2, -10.4, -2.2]) { c.fillStyle = '#3E221C'; c.fillRect(-1, ly, per + 2, 0.3); c.fillStyle = 'rgba(224,138,126,.25)'; c.fillRect(-1, ly, per + 2, 0.06); c.fillStyle = '#0E0606'; c.fillRect(-1, ly + 0.3, per + 2, 0.2);
      for (let x = R() * 4; x < per; x += 3 + R() * 5) { const s = 0.5 + R() * 0.7; c.fillStyle = '#4A2E28'; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.45; c.save(); c.translate(x, ly); c.rotate(a + Math.PI / 2); c.beginPath(); c.ellipse(0, -s * 0.7, s * 0.16, s * 0.7, 0, 0, TAU); c.fill(); c.restore(); } c.fillStyle = '#2A1612'; c.fillRect(x - 0.08, ly - s * 0.5, 0.16, s * 0.5); } }
    finish(S, { haze: [-30, 0.42, 2, 0.25, '#1A0A0A'], rim: '#7A4038', rimW: 0.05, rimK: 0.2, grain: 6, glow: 150 }); }
  function eyePaint(S) { const c = S.c, cx = 20, cy = 12, ew = 25; c.setTransform(S.D, 0, 0, S.D, 0, 0); const R = RNG(91);
    // the great sealed eye in the north wall: an oculus of voussoirs, carved brow arcs above, heavy petrified lids, the seam alight
    blob(c, cx, cy, 20, '#2A100E', 0.55, 0.6);
    for (let k = 0; k < 44; k++) { const a = Math.PI + k / 43 * Math.PI, r0 = 12.6, r1 = 17.2 + (k % 2) * 0.6; c.strokeStyle = 'rgba(10,4,4,.55)'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.62); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.62); c.stroke(); }
    for (let k = 0; k < 3; k++) { const r = 14 + k * 1.6; c.strokeStyle = 'rgba(14,6,6,.7)'; c.lineWidth = 0.32; c.beginPath(); c.ellipse(cx, cy, r, r * 0.62, 0, Math.PI * 1.04, Math.PI * 1.96); c.stroke(); c.strokeStyle = 'rgba(214,150,130,.28)'; c.lineWidth = 0.1; c.beginPath(); c.ellipse(cx, cy - 0.16, r, r * 0.62, 0, Math.PI * 1.06, Math.PI * 1.94); c.stroke(); }
    c.fillStyle = 'rgba(10,4,4,.85)'; almond(c, cx, cy + 0.2, ew + 1.8, 6.6); c.fill();
    const up = () => { c.beginPath(); c.moveTo(cx - ew / 2, cy); c.bezierCurveTo(cx - ew * 0.28, cy - 6.0, cx + ew * 0.28, cy - 6.0, cx + ew / 2, cy); c.quadraticCurveTo(cx, cy + 1.7, cx - ew / 2, cy); c.closePath(); };
    up(); const g = c.createLinearGradient(0, cy - 4.6, 0, cy + 1.6); g.addColorStop(0, '#4E403C'); g.addColorStop(0.5, '#3A2E2C'); g.addColorStop(0.85, '#2C2020'); g.addColorStop(1, '#4A2420'); c.fillStyle = g; c.fill();
    c.save(); up(); c.clip(); for (let k = 2; k <= 3; k++) { const yk = cy - 4.5 + k * 1.05; c.strokeStyle = 'rgba(16,8,8,.55)'; c.lineWidth = 0.16; c.beginPath(); c.moveTo(cx - ew / 2, cy); c.bezierCurveTo(cx - ew * 0.3, yk - 1.6, cx + ew * 0.3, yk - 1.6, cx + ew / 2, cy); c.stroke(); c.strokeStyle = 'rgba(214,186,168,.18)'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(cx - ew / 2 + 0.3, cy - 0.1); c.bezierCurveTo(cx - ew * 0.3, yk - 1.75, cx + ew * 0.3, yk - 1.75, cx + ew / 2 - 0.3, cy - 0.1); c.stroke(); }
    for (let i = 0; i < 9; i++) { let x = cx + (R() - 0.5) * ew * 0.75, y = cy - 1.5 - R() * 4.5; c.strokeStyle = 'rgba(10,4,4,.7)'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - 0.5) * 1.6; y += (R() - 0.25) * 1.1; c.lineTo(x, y); } c.stroke(); if (i % 3 === 0) { c.strokeStyle = 'rgba(191,103,93,.4)'; c.lineWidth = 0.04; c.stroke(); } }
    blob(c, cx - ew * 0.15, cy - 3.6, 6, '#C8A898', 0.08, 0.35); c.restore();
    const lo = () => { c.beginPath(); c.moveTo(cx - ew / 2, cy); c.quadraticCurveTo(cx, cy + 1.7, cx + ew / 2, cy); c.bezierCurveTo(cx + ew * 0.28, cy + 4.4, cx - ew * 0.28, cy + 4.4, cx - ew / 2, cy); c.closePath(); };
    lo(); const g2 = c.createLinearGradient(0, cy + 0.6, 0, cy + 4.2); g2.addColorStop(0, '#2A1816'); g2.addColorStop(0.35, '#44342F'); g2.addColorStop(1, '#2C2120'); c.fillStyle = g2; c.fill(); c.strokeStyle = 'rgba(14,6,6,.6)'; c.lineWidth = 0.14; c.beginPath(); c.moveTo(cx - ew * 0.44, cy + 0.6); c.bezierCurveTo(cx - ew * 0.25, cy + 3.6, cx + ew * 0.25, cy + 3.6, cx + ew * 0.44, cy + 0.6); c.stroke();
    for (const [dy, a] of [[-1.3, 0.75], [-2.5, 0.5]]) { c.strokeStyle = `rgba(12,5,5,${a})`; c.lineWidth = 0.3; c.beginPath(); c.moveTo(cx - ew / 2 - 0.6, cy - 0.2); c.bezierCurveTo(cx - ew * 0.3, cy - 6 + dy, cx + ew * 0.3, cy - 6 + dy, cx + ew / 2 + 0.6, cy - 0.2); c.stroke(); c.strokeStyle = `rgba(200,160,140,${a * 0.3})`; c.lineWidth = 0.1; c.beginPath(); c.moveTo(cx - ew / 2 - 0.5, cy - 0.45); c.bezierCurveTo(cx - ew * 0.3, cy - 6.25 + dy, cx + ew * 0.3, cy - 6.25 + dy, cx + ew / 2 + 0.5, cy - 0.45); c.stroke(); }
    blob(c, cx, cy + 0.9, ew * 0.55, '#BF675D', 0.42, 0.14); blob(c, cx, cy + 0.95, ew * 0.32, '#E08A7E', 0.5, 0.1); blob(c, cx, cy + 0.5, ew * 0.7, '#8A3A30', 0.2, 0.35);
    c.strokeStyle = '#D8786A'; c.lineWidth = 0.18; c.beginPath(); c.moveTo(cx - ew / 2 + 0.2, cy + 0.02); c.quadraticCurveTo(cx, cy + 1.72, cx + ew / 2 - 0.2, cy + 0.02); c.stroke(); c.strokeStyle = 'rgba(255,206,184,.7)'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(cx - ew * 0.32, cy + 0.6); c.quadraticCurveTo(cx, cy + 1.66, cx + ew * 0.32, cy + 0.6); c.stroke();
    for (let i = -8; i <= 8; i++) { const u = i / 8.8, x = cx + u * ew * 0.47, y = cy + 0.85 * (1 - u * u) + 0.12, L = 2.2 - Math.abs(u) * 0.9; c.fillStyle = '#1C1010'; c.beginPath(); c.moveTo(x - 0.2, y); c.lineTo(x + 0.2, y); c.lineTo(x + u * 0.9 + 0.05, y + L); c.lineTo(x + u * 0.9 - 0.05, y + L); c.closePath(); c.fill(); c.fillStyle = 'rgba(224,138,126,.28)'; c.fillRect(x - 0.2, y, 0.1, L * 0.6); }
    for (const sd of [-1, 1]) { const x = cx + sd * 4.2; c.fillStyle = 'rgba(8,3,3,.75)'; c.fillRect(x - 0.18, cy + 3.6, 0.36, 7.4); const gg = c.createLinearGradient(0, cy + 3.6, 0, cy + 11); gg.addColorStop(0, 'rgba(191,103,93,.45)'); gg.addColorStop(1, 'rgba(191,103,93,0)'); c.fillStyle = gg; c.fillRect(x - 0.06, cy + 3.6, 0.12, 7.4); }
    c.fillStyle = 'rgba(161,142,101,.4)'; c.fillRect(cx - 15, cy - 11.2, 30, 0.2); c.fillStyle = 'rgba(10,4,4,.8)'; c.fillRect(cx - 15, cy - 11, 30, 0.16); }
  function shaftPaint(S) { const c = S.c; c.setTransform(S.D, 0, 0, S.D, 0, 0); const w = 10, h = 34;
    // a broad soft shaft of red light falling at a slant through the haze (no hard edge anywhere)
    for (let i = 0; i < 7; i++) { const k = i / 6, x0 = w * 0.3 + (k - 0.5) * 1.2, x1 = w * 0.7 + (k - 0.5) * 2.6, a = 0.05 * (1 - Math.abs(k - 0.5) * 1.3);
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(216,106,94,0)'); g.addColorStop(0.12, rgba('#D86A5E', a)); g.addColorStop(0.6, rgba('#C8705E', a * 0.8)); g.addColorStop(1, 'rgba(200,112,94,0)'); c.fillStyle = g;
      c.beginPath(); c.moveTo(x0 - 0.3 - k * 0.2, 0); c.lineTo(x0 + 0.3 + k * 0.2, 0); c.lineTo(x1 + 1.2 + k, h); c.lineTo(x1 - 1.2 - k, h); c.closePath(); c.fill(); } }
  function hornPaint(S, v) { const c = S.c, R = RNG(101 + v * 13), w = 6, h = 38, cx = w / 2; c.setTransform(S.D, 0, 0, S.D, 0, 0);
    // a ruined horn column: a thick calcite horn rising from a basalt foot, spiral-grooved, bending, its tip broken or hooked
    const bend = (R() - 0.5) * 2.6, rb = 1.35 + R() * 0.3, L = 31 + R() * 3, broken = R() < 0.45, kt = broken ? 0.72 + R() * 0.15 : 1, pt = k => [cx + bend * Math.pow(k, 2.4), h - 3.2 - k * L], rad = k => rb * Math.pow(1 - k * 0.93, 0.85);
    const N = 70, outline = () => { c.beginPath(); for (let i = 0; i <= N; i++) { const k = i / N * kt, [x, y] = pt(k), r = rad(k); if (i === 0) c.moveTo(x - r, y); else c.lineTo(x - r, y); } if (broken) { const [x, y] = pt(kt), r = rad(kt); c.lineTo(x - r * 0.3, y - 0.5); c.lineTo(x + r * 0.2, y + 0.2); c.lineTo(x + r * 0.6, y - 0.35); } for (let i = N; i >= 0; i--) { const k = i / N * kt, [x, y] = pt(k), r = rad(k); c.lineTo(x + r, y); } c.closePath(); };
    outline(); const g = c.createLinearGradient(cx - rb, 0, cx + rb, 0); g.addColorStop(0, '#6A5A54'); g.addColorStop(0.3, '#463A36'); g.addColorStop(0.75, '#241A1C'); g.addColorStop(1, '#140E10'); c.fillStyle = g; c.fill();
    c.save(); outline(); c.clip(); for (let k = 0; k < kt; k += 0.034 + 0.03 * hs(Math.round(k * 300), v, 5)) { const [x, y] = pt(k), r = rad(k); c.strokeStyle = 'rgba(12,6,6,.3)'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(x - r, y + r * 0.5); c.lineTo(x + r, y - r * 0.4); c.stroke(); c.strokeStyle = 'rgba(206,176,156,.09)'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(x - r, y + r * 0.5 - 0.1); c.lineTo(x + r * 0.1, y - 0.05); c.stroke(); }
    const gr = c.createLinearGradient(0, h - 12, 0, h); gr.addColorStop(0, 'rgba(191,103,93,0)'); gr.addColorStop(1, 'rgba(191,103,93,.28)'); c.fillStyle = gr; c.fillRect(0, h - 12, w, 12); c.restore();
    poly(c, [cx - rb * 1.6, h, cx - rb * 1.3, h - 3.4, cx + rb * 1.3, h - 3.4, cx + rb * 1.6, h], '#161012'); c.fillStyle = '#3A2E2E'; c.fillRect(cx - rb * 1.4, h - 3.6, rb * 2.8, 0.32); c.fillStyle = 'rgba(224,138,126,.35)'; c.fillRect(cx - rb * 1.4, h - 3.6, rb * 2.8, 0.06);
    if (R() < 0.85) { const k = 0.18 + R() * 0.3, [x, y] = pt(k), r = rad(k), s = 0.9 + R() * 0.6, sd = R() < 0.5 ? -1 : 1; c.fillStyle = '#5A4A44'; c.fillRect(x + sd * r * 0.6 - 0.3, y, 0.6 + sd * 0.4, 0.18); for (let j = 0; j < 7; j++) { c.save(); c.translate(x + sd * (r + 0.1), y); c.rotate(sd * (0.25 + j * 0.24)); c.beginPath(); c.ellipse(0, -s * 0.6, s * 0.13, s * 0.62, 0, 0, TAU); c.fillStyle = j % 2 ? '#4A3C38' : '#5E4E48'; c.fill(); c.restore(); } }
    if (!broken) { const [tx, ty] = pt(1); blob(c, tx, ty, 1.2, '#BF675D', 0.1); } }
  function sncRibs(S) { const { per } = S, c = S.c; tu(S);
    // the vault overhead: transverse pointed arches in a row springing high (clear of the great eye), thin diagonal ribs between them,
    // a boss at each crown, a string course along the springing
    const span = 24, y0 = -15.5, top = -33, arch = (x0, dy) => { c.beginPath(); c.moveTo(x0, y0 + dy); c.bezierCurveTo(x0 + 0.6, y0 - 9 + dy, x0 + span * 0.3, top + 3 + dy, x0 + span / 2, top + dy); c.bezierCurveTo(x0 + span * 0.7, top + 3 + dy, x0 + span - 0.6, y0 - 9 + dy, x0 + span, y0 + dy); };
    for (let x0 = -span; x0 < per + span; x0 += span) { c.strokeStyle = 'rgba(30,15,14,.6)'; c.lineWidth = 0.22; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + span * 0.5, top + 6, x0 + span, top + 1.5); c.stroke(); c.beginPath(); c.moveTo(x0 + span, y0); c.quadraticCurveTo(x0 + span * 0.5, top + 6, x0, top + 1.5); c.stroke(); }
    for (let x0 = -span; x0 < per + span; x0 += span) { c.strokeStyle = '#120808'; c.lineWidth = 1.6; arch(x0, 0); c.stroke(); c.strokeStyle = '#2E1A18'; c.lineWidth = 0.6; arch(x0, 0); c.stroke(); c.strokeStyle = 'rgba(224,138,126,.34)'; c.lineWidth = 0.12; arch(x0, 0.6); c.stroke();
      c.fillStyle = '#1E1010'; c.beginPath(); c.arc(x0 + span / 2, top + 0.5, 0.9, 0, TAU); c.fill(); c.fillStyle = 'rgba(191,103,93,.55)'; c.beginPath(); c.arc(x0 + span / 2, top + 0.5, 0.32, 0, TAU); c.fill(); blob(c, x0 + span / 2, top + 0.5, 1.6, '#BF675D', 0.15);
      c.fillStyle = '#120808'; c.fillRect(x0 - 0.8, y0 - 1.2, 1.6, 1.4); c.fillStyle = 'rgba(224,138,126,.3)'; c.fillRect(x0 - 0.8, y0 + 0.1, 1.6, 0.08); }
    c.fillStyle = 'rgba(20,10,10,.7)'; c.fillRect(-1, y0 - 0.4, per + 2, 0.4); c.fillStyle = 'rgba(224,138,126,.16)'; c.fillRect(-1, y0, per + 2, 0.06);
    finish(S, { haze: [-33, 0.35, -15, 0.3, '#1A0A0A'], grain: 4 }); }
  function embersIn(S, ly0, n) { tu(S); const c = S.c, R = RNG(S.per * 7 + n); for (let i = 0; i < S.per * n * 0.15; i++) { const x = R() * S.per, y = ly0 + R() * (S.dn - ly0) * 0.6; blob(c, x, y, 0.4 + R() * 0.9, '#E07A5E', 0.12 + R() * 0.12, 0.45); c.fillStyle = 'rgba(240,150,120,.5)'; c.fillRect(x - 0.15, y - 0.02, 0.3 + R() * 0.4, 0.05); } }

  /* ======================= the pictures (baked once per density; one density kept per land) ======================= */
  const CACHE = new Map(), CUR = {}, LADDER = [6, 8, 10, 12, 14, 16, 18, 20, 22];
  const BUDGET = () => lowFx() ? 0.5e6 : 2.2e6;   // (v625 CY: 1.5 -> 2.2 Mpx; with the portrait view scale below the layers are enlarged ~2.5x less on a phone)
  const areaOf = L => { let a = 0; for (const Y of L.layers) { if (lowFx() && Y.lite) continue; const q = Y.q || 1; if (Y.k === 'strip') a += Y.per * (Y.up + Y.dn) * q * q; else if (Y.k === 'spr') a += Y.w * Y.h * q * q * new Set(variants(Y, lowFx())).size;
    else if (Y.k === 'frag') { const F = Y.F, w = F.kind === 'shard' ? F.w * 2.2 : F.w * 1.7, h = F.h * 1.9 + 3; a += w * h * (lowFx() ? 3 * 0.81 : 4 * (0.81 + 0.3)); } } return a; };
  function dens(land, Tk) { const L = LAND2[land], cap = Math.sqrt(BUDGET() / Math.max(1, areaOf(L))), want = Math.min(cap, Tk * 0.62); let D = LADDER[0]; for (const q of LADDER) if (q <= want) D = q; return D; }
  const kOf = (land, id, D, v) => `${land}|${id}|${v || 0}|${D}`;
  function free(land) { for (const [k, s] of CACHE) if (k.startsWith(land + '|')) { if (s && s.cv) s.cv.width = s.cv.height = 1; CACHE.delete(k); STATS.freed++; } }
  function bakeOne(land, Y, D, v) { const key = kOf(land, Y.id, D, v); let s = CACHE.get(key); if (s) return s; const t0 = now(); RLIVE.length = 0;
    try { const q = Y.q || 1, d = Math.max(3, Math.round(D * q));
      if (Y.k === 'strip') { s = strip(Y.per, Y.up, Y.dn, d); Y.paint(s); s.c = null; if (Y.cover) s.op = opRows(s); }   // (v627 RA: its opaque rows, once)
      else if (Y.k === 'spr') { const cv = mkc(Y.w * d, Y.h * d); s = { cv, c: cv.getContext('2d'), D: d, w: Y.w, h: Y.h, W: cv.width, H: cv.height, per: Y.w, up: 0, dn: Y.h }; Y.paint(s, v); if (Y.tint) { const c = s.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = rgba(LAND2[land].sky[4][1], Y.tint); c.fillRect(0, 0, s.W, s.H); c.globalCompositeOperation = 'source-over'; } s.c = null; }
      else if (Y.k === 'frag') { const F = Y.F, far = v >= 100, vv = v % 100, w = F.kind === 'shard' ? F.w * 2.2 : F.w * 1.7, h = F.h * 1.9 + 3, dd = Math.max(3, Math.round(D * (far ? 0.55 : 0.9))), cv = mkc(w * dd, h * dd);
        s = { cv, c: cv.getContext('2d'), D: dd, ax: w / 2, ay: F.kind === 'shard' ? h * 0.6 : 3, W: cv.width, H: cv.height, per: w, up: F.kind === 'shard' ? h * 0.6 : 3, dn: h - (F.kind === 'shard' ? h * 0.6 : 3) }; fragPic(s, vv, F);
        s.c.setTransform(1, 0, 0, 1, 0, 0); finish(s, { rim: Y.rim, rimW: 0.06, rimK: 0.55, grain: 5, haze: far ? [-9, Y.farK, 9, Y.farK + 0.1, Y.far] : [-9, 0.06, 9, 0.18, Y.far] }); s.c = null; }
      else if (Y.k === 'stars') { const S = Math.round(clamp(D * 16, 160, 288)), out = []; for (let j = 0; j < 2; j++) { const sz = j ? Math.round(S * 0.71) : S, cv = mkc(sz, sz), c = cv.getContext('2d'), R = RNG(31 + j * 7);
          for (let i = 0; i < (j ? 70 : 150); i++) { const x = R() * sz, y = R() * sz, b = R(), r = b > 0.97 ? 1.6 : b > 0.85 ? 1.05 : 0.6, col = R() < 0.25 ? '201,197,236' : R() < 0.12 ? '240,226,196' : '255,255,255', a = (j ? 0.35 : 0.5) + R() * 0.5;
            if (b > 0.97) { blob(c, x, y, 5, '#C9C5EC', 0.25); c.fillStyle = `rgba(${col},${(a * 0.5).toFixed(2)})`; c.fillRect(x - 3.5, y - 0.3, 7, 0.6); c.fillRect(x - 0.3, y - 3.5, 0.6, 7); }
            c.fillStyle = `rgba(${col},${a.toFixed(2)})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } out.push(cv); } s = { cv: out[0], cv2: out[1] }; }
      else if (Y.k === 'motes') { const cv = mkc(24, 24), c = cv.getContext('2d'); blob(c, 12, 12, 12, Y.col, 0.55); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(12, 12, 1.4, 0, TAU); c.fill(); s = { cv }; } }
    catch (e) { if (typeof console !== 'undefined') console.warn('BAS_SKY2 bake', land, Y.id, e && e.message); s = { cv: mkc(1, 1), bad: 1 }; }
    CACHE.set(key, s); STATS.painted++; const ms = now() - t0; STATS.paintMs += ms; STATS.last[land + '|' + Y.id + '|' + (v || 0)] = Math.round(ms); return s; }
  const variants = (Y, lf) => Y.k === 'frag' ? (lf ? [0, 1, 2] : [0, 1, 2, 3, 100, 101, 102, 103]) : Y.k === 'spr' && Y.id.startsWith('horn') ? Y.places.map(q => q[3] || 0) : [0];
  // the pictures this land still needs (for warm(): one job each)
  function jobs(land, Tk) { const L = LAND2[land]; if (!L) return []; const D = dens(land, Tk), lf = lowFx(), out = []; if (CUR[land] !== D) { free(land); CUR[land] = D; }
    for (const Y of L.layers) { if ((lf && Y.lite) || Y.k === 'under') continue; for (const v of [...new Set(variants(Y, lf))]) if (!CACHE.has(kOf(land, Y.id, D, v))) out.push(() => bakeOne(land, Y, D, v)); } return out; }

  /* ======================= the frame ======================= */
  const sbound = (v, L) => L * Math.tanh(v / L);
  function blit(c, cv, x, y, w, h, W, H) { const a0 = Math.max(0, -x / w), a1 = Math.min(1, (W - x) / w), b0 = Math.max(0, -y / h), b1 = Math.min(1, (H - y) / h); if (a1 <= a0 || b1 <= b0) return;
    c.drawImage(cv, a0 * cv.width, b0 * cv.height, (a1 - a0) * cv.width, (b1 - b0) * cv.height, x + a0 * w, y + b0 * h, (a1 - a0) * w, (b1 - b0) * h); STATS.draws++; }
  // a strip's copy: its inner region (without the wrap margins), cut to the screen
  function blitS(c, s, x, y, w, h, W, H) { const iw = s.W - s.pad * 2, a0 = Math.max(0, -x / w), a1 = Math.min(1, (W - x) / w), b0 = Math.max(0, -y / h), b1 = Math.min(1, (H - y) / h); if (a1 <= a0 || b1 <= b0) return;
    c.drawImage(s.cv, s.pad + a0 * iw, b0 * s.H, (a1 - a0) * iw, (b1 - b0) * s.H, x + a0 * w, y + b0 * h, (a1 - a0) * w, (b1 - b0) * h); STATS.draws++; }
  /* (v627 RA) the longest run of rows a baked strip covers completely (every pixel of the row, its wrap margins too, fully opaque):
     read once from a copy (the strip itself is never read back), [first, last + 1] or null */
  function opRows(S) { try { const w = S.W, h = S.H, cv = mkc(w, h), x = cv.getContext('2d'); x.drawImage(S.cv, 0, 0); const d = x.getImageData(0, 0, w, h).data; let best = null, a = -1;
      for (let y = 0; y < h; y++) { let ok = true; for (let i = y * w * 4 + 3, e = (y + 1) * w * 4; i < e; i += 4) if (d[i] !== 255) { ok = false; break; }
        if (ok) { if (a < 0) a = y; if (!best || y + 1 - a > best[1] - best[0]) best = [a, y + 1]; } else a = -1; }
      cv.width = cv.height = 1; return best; } catch (e) { return null; } }
  const SKYK = {}, UNDK = {};
  function underPic(land, Y) { const k = land + Y.id; if (UNDK[k]) return UNDK[k]; const n = 128, cv = mkc(2, n), c = cv.getContext('2d'), e = Y.cols[Y.cols.length - 1][0], g = c.createLinearGradient(0, 0, 0, n); for (const [ly, col, a] of Y.cols) g.addColorStop(ly / e, rgba(col, a == null ? 1 : a)); c.fillStyle = g; c.fillRect(0, 0, 2, n);
    { let j = Y.cols.length; while (j > 0 && !(Y.cols[j - 1][2] != null && Y.cols[j - 1][2] < 1)) j--; if (j < Y.cols.length) cv.op = Math.ceil(Y.cols[j][0] / e * n); }   // (v627 RA: the row from which it and the fill under it are opaque)
    return (UNDK[k] = cv); }
  function skyPic(land) { if (SKYK[land]) return SKYK[land]; const L = LAND2[land], a = L.sky[0][0], b = L.sky[L.sky.length - 1][0], n = 256, cv = mkc(2, n), c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, n); for (const [ly, col] of L.sky) g.addColorStop((ly - a) / (b - a), col); c.fillStyle = g; c.fillRect(0, 0, 2, n); return (SKYK[land] = { cv, a, b }); }
  let G_land = '', G_D = 0, G_budget = 0;   // (the frame's getter state: a picture not painted yet is painted now, two a frame at most)
  function get(Y, v) { const s = CACHE.get(kOf(G_land, Y.id, G_D, v)); if (s) return s.bad ? null : s; if (G_budget-- <= 0) { STATS.pending++; return null; } const r = bakeOne(G_land, Y, G_D, v); return r.bad ? null : r; }
  // draw the land's far view: V { W, H, T, sx, sy, t, land, top, bot, k }; o.still: a cached arena sky (bake everything now)
  // (v625 CY: on a narrow screen (a phone in portrait shows ~8 tiles across) the layers are laid out at Tv = T x sqrt(tiles across / 20),
  //  0.6..1, not at the tile size: more of the panorama shows, each picture enlarged less (the camera's motion still moves them by T))
  /* (v627 RA) the rows each opaque cover hides this frame: flat triples [i: its layer's place (the sky is 0, layer li is li + 1), a, b] in screen
     units, already pulled in by the reach of its texels (bilinear: 1.5 texels and a pixel), so a farther layer's rows inside are
     hidden whatever it is */
  const COVB = [];
  function covers(L, V, W, H, T, Tv, lf, t, camX, hz) { COVB.length = 0;
    for (let li = 0; li < L.layers.length; li++) { const Y = L.layers[li]; if (lf && Y.lite) continue;
      if (Y.k === 'strip' && Y.cover && !Y.alpha) { const s = CACHE.get(kOf(G_land, Y.id, G_D, 0)); if (!s || s.bad || !s.op) continue;
        const p = Y.p, wp = Y.per * Tv, Hp = (Y.up + Y.dn) * Tv, y0 = hz(p) + ((Y.ly || 0) - Y.up) * Tv, dr = (Y.drift || 0) * t * Tv, x = md(W / 2 - (Y.c0 || 0) * wp - camX * T * p + dr, wp) - wp;
        // (one copy must span the screen: the first drawn starts at x (< 0) and ends past the left edge; the next one starts at x + wp)
        const x1 = x + wp <= 0 ? x + wp : x; if (!(x1 <= 0 && x1 + wp >= W)) continue;
        const m = 1.5 * Hp / s.H + 1, a = y0 + s.op[0] / s.H * Hp + m, b = y0 + s.op[1] / s.H * Hp - m; if (b - a > 4) COVB.push(li + 1, a, b); }
      else if (Y.k === 'under') { const s = underPic(V.land, Y), n = s.height, y0 = hz(Y.p) + Y.ly0 * Tv, h = Y.cols[Y.cols.length - 1][0] * Tv; if (!s.op) continue;
        const m = 1.5 * h / n + 1, a = y0 + s.op / n * h + m; if (H - a > 4) COVB.push(li + 1, a, H + 4); } }
    return COVB.length ? COVB : null; }
  // draw f() (layer i: 0 the sky, li + 1 a layer) where no nearer cover hides it: whole when none does, not at all when its rows all hide, else
  // in the rectangles above, between and below the hidden rows (each a clip of its own: a scissor, not a mask)
  // (an outer clip's edges, the stage's gap box, are whole css pixels: on whole device pixels only at a whole device scale, where no clip
  //  edge is antialiased inside a cover: other scales draw every layer whole)
  const devInt = c => { const M = c.getTransform(); return !M.b && !M.c && M.a === M.d && Math.abs(M.a - Math.round(M.a)) < 1e-6; };
  // (runs of rows as flat pairs [a0, b0, a1, b1, ...] in arrays kept between frames: sorted by their start and merged in place, no garbage)
  function runs(A) { for (let i = 2; i < A.length; i += 2) { const a = A[i], b = A[i + 1]; let j = i - 2; while (j >= 0 && A[j] > a) { A[j + 2] = A[j]; A[j + 3] = A[j + 1]; j -= 2; } A[j + 2] = a; A[j + 3] = b; }
    let n = 0; for (let i = 0; i < A.length; i += 2) { if (n && A[i] <= A[n - 1]) { if (A[i + 1] > A[n - 1]) A[n - 1] = A[i + 1]; } else { A[n] = A[i]; A[n + 1] = A[i + 1]; n += 2; } } A.length = n; return A; }
  // draw f(a) in the rows between the hidden runs Q (each band its own plain rectangle clip)
  function gaps(c, Q, W, H, f, a) { let y = -2; for (let i = 0; i < Q.length; i += 2) { if (Q[i] > y && Q[i] > 0) part(c, y, Math.min(Q[i], H + 2), W, f, a); y = Math.max(y, Q[i + 1]); if (y >= H) return; } if (y < H) part(c, y, H + 2, W, f, a); }
  const CUTS = [], HR = [];
  let CR = null;   // (this frame's gap rectangles, when the far view is clipped to them)
  function cut(c, CB, i, W, H, f, a) { if (!CB) { f(a); return; } CUTS.length = 0; for (let q = 0; q < CB.length; q += 3) if (CB[q] > i) CUTS.push(CB[q + 1], CB[q + 2]);
    if (!CUTS.length) { f(a); return; } runs(CUTS);
    if (!CR) { gaps(c, CUTS, W, H, f, a); return; }   // (clipped to the box alone: the rows between the hidden runs)
    /* (clipped to the gap rectangles, an outer clip with edges anywhere) a hidden row is one the outer clip leaves whole: a row inside a
       rectangle as wide as the screen (2 px in from its top and bottom, where its edge is soft), or a row no rectangle reaches at all (2 px
       clear of them: nothing of the far view shows there whatever is drawn). The cover's rows that are also whole rows hide; in the rows
       where the gaps are narrower the farther layers are drawn as before (their pixels along a gap's soft edge show) */
    const Rr = CR.rects, n = CR.rn; HR.length = 0;
    for (let k = 0; k < n * 4; k += 4) HR.push(Rr[k + 1] - 2, Rr[k + 3] + 2); runs(HR);   // (the rows the rectangles reach)
    let y = -4; const m = HR.length; for (let k = 0; k < m; k += 2) { if (HR[k] > y) HR.push(y, HR[k]); y = Math.max(y, HR[k + 1]); } if (y < H + 4) HR.push(y, H + 4); HR.copyWithin(0, m); HR.length -= m;   // (now the rows they do not)
    for (let k = 0; k < n * 4; k += 4) if (Rr[k] <= 0 && Rr[k + 2] >= W && Rr[k + 3] - Rr[k + 1] > 4) { const u = Rr[k + 1] + 2, v = Rr[k + 3] - 2;
      for (let j = 0; j < CUTS.length; j += 2) { const y0 = Math.max(CUTS[j], u), y1 = Math.min(CUTS[j + 1], v); if (y1 - y0 > 1) HR.push(y0, y1); } }
    if (!HR.length) { f(a); return; } gaps(c, runs(HR), W, H, f, a); }
  function part(c, y0, y1, W, f, a) { if (y1 - y0 <= 0.01) return; c.save(); c.beginPath(); c.rect(-2, y0, W + 4, y1 - y0); c.clip(); try { f(a); } finally { c.restore(); } }
  function draw(c, V, o) { o = o || {}; const L = LAND2[V.land]; if (!L) return false; STATS.frames++;
    const W = V.W, H = V.H, T = V.T, Tv = T * (o.still ? 1 : clamp(Math.sqrt(W / T / 20), 0.6, 1)), Tk = Tv * (V.k || 1), lf = lowFx(), still = !!o.still || stillFx(), t = still ? 0 : V.t || 0, camY = (H / 2 - V.sy(0)) / T, camX = (W / 2 - V.sx(0)) / T - (V.xa != null ? V.xa : (W / 2 - V.sx(0)) / T);   // (x: from the stage's middle, so the set pieces stand there)
    const D = dens(V.land, Tk); if (CUR[V.land] !== D) { free(V.land); CUR[V.land] = D; }
    G_land = V.land; G_D = D; G_budget = o.still || o.warm ? 1e9 : 2;
    const Ya = (V.top + V.bot) / 2 + (L.ya || 0), dyw = Ya - camY, hz = p => H * 0.56 + sbound(dyw * T * p * 0.85, H * 0.44);
    /* v627 RA: what a nearer layer hides is not drawn. A strip with a fully opaque band of rows (s.op, found once when it is baked: the
       sanctuary's far wall, the cloister's massif and peaks) laid as ONE copy across the whole screen, and the 'under' gradient's opaque
       foot, hide every farther layer in those rows: each farther layer is drawn only above and below them (a plain rectangle clip, kept
       inside the hidden rows by its texels' reach, so every pixel that shows is the same draw with the same sampling: the frame is
       identical, pixel for pixel; the hidden rows simply are not filled again). window.__BSKY_OCC = 0: every layer drawn whole */
    const occ = !(HAS_W && window.__BSKY_OCC === 0) && c.globalAlpha === 1 && c.globalCompositeOperation === 'source-over' && devInt(c), CB = occ ? covers(L, V, W, H, T, Tv, lf, t, camX, hz) : null; CR = CB && o.rn > 0 ? o : null; if (CB) STATS.occ = (STATS.occ || 0) + 1; else STATS.noOcc = (STATS.noOcc || 0) + 1;
    const sky = () => { const sp = skyPic(V.land), Y0 = hz(0.04) + sp.a * Tv, Hs = (sp.b - sp.a) * Tv; c.fillStyle = L.top; if (Y0 > 0) c.fillRect(0, 0, W, Math.ceil(Y0) + 1); c.fillStyle = L.bot; if (Y0 + Hs < H) c.fillRect(0, Math.floor(Y0 + Hs) - 1, W, H - Y0 - Hs + 2); blit(c, sp.cv, 0, Y0, W, Hs, W, H); };
    cut(c, CB, 0, W, H, sky, null);
    const one = (Y) => {
      if (Y.k === 'strip') { const s = get(Y, 0); if (!s) return; const p = Y.p, wp = Y.per * Tv, Hp = (Y.up + Y.dn) * Tv, y0 = hz(p) + ((Y.ly || 0) - Y.up) * Tv; if (y0 > H || y0 + Hp < 0) return; const dr = (Y.drift || 0) * t * Tv;
        if (Y.alpha) c.globalAlpha = Y.alpha; for (let x = md(W / 2 - (Y.c0 || 0) * wp - camX * T * p + dr, wp) - wp; x < W; x += wp) if (x + wp > 0) blitS(c, s, x, y0, wp, Hp, W, H); if (Y.alpha) c.globalAlpha = 1; }
      else if (Y.k === 'spr') { const p = Y.p, wp = Y.per * Tv, hzp = hz(p); 
        for (let i = 0; i < Y.places.length; i++) { const pl = Y.places[i], s = get(Y, pl[3] || 0); if (!s) continue; const sc = pl[2] || 1, w = Y.w * Tv * sc, h = Y.h * Tv * sc, dr = (Y.drift || 0) * t * Tv, cy = hzp + pl[1] * Tv + (Y.bob ? Math.sin(t * 0.7 + i * 2) * Tv * Y.bob : 0);
          if (cy - h / 2 > H || cy + h / 2 < 0) continue; if (Y.pulse) c.globalAlpha = clamp(1 - Y.pulse * 0.5 + Y.pulse * 0.5 * Math.sin(t * 0.45 + i * 1.7), 0, 1);
          for (let x = md(W / 2 + pl[0] * Tv - camX * T * p + dr + w, wp) - w; x < W + w; x += wp) { const x0 = x - w / 2; if (x0 > W || x0 + w < 0) continue;
            if (Y.sway && !still) { const sh = Math.sin(t * 0.3 + i * 1.9) * 0.06, ty = cy - h / 2; c.save(); c.transform(1, 0, sh, 1, -sh * ty, 0); c.drawImage(s.cv, x0, ty, w, h); c.restore(); STATS.draws++; }
            else blit(c, s.cv, x0, cy - h / 2, w, h, W, H); } }
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      else if (Y.k === 'under') { const s = underPic(V.land, Y), y0 = hz(Y.p) + Y.ly0 * Tv, h = (Y.cols[Y.cols.length - 1][0]) * Tv; if (y0 >= H) return; blit(c, s, 0, y0, W, h, W, H); if (y0 + h < H) { c.fillStyle = Y.cols[Y.cols.length - 1][1]; c.fillRect(0, Math.max(0, y0 + h - 1), W, H - y0 - h + 1); } }
      else if (Y.k === 'stars') { const s = get(Y, 0); if (!s) return; const k = V.k || 1, lim = hz(0.02) + 1 * Tv; if (lim <= 0) return;
        for (let j = 0; j < 2; j++) { const cv = j ? s.cv2 : s.cv, S2 = cv.width / k, p = j ? 0.012 : 0.006, ox = md(-camX * T * p + (j ? S2 * 0.37 : 0), S2) - S2, oy = md(-camY * T * p * 0.5 + (j ? S2 * 0.61 : 0), S2) - S2;
          for (let x = ox; x < W; x += S2) for (let y = oy; y < Math.min(H, lim); y += S2) { c.drawImage(cv, x, y, S2, S2); STATS.draws++; } } }
      else if (Y.k === 'frag') { const per = Y.per, wp = per * Tv; for (let bi = 0; bi < Y.bands.length; bi++) { const [p, sc, near] = Y.bands[bi]; if (lf && bi === 0) continue; const hzp = hz(p), n = Y.n[bi];
          for (let i = 0; i < n; i++) { const vv = (i + bi * 2) % (lf ? 3 : 4), s = get(Y, near || lf ? vv : 100 + vv); if (!s) continue; const fx = md(hs(i, bi, 701) + i / n, 1), ly = lerp(Y.ly[0], Y.ly[1], hs(i, bi, 703)), f = Tv * sc / s.D, w = s.W * f, h = s.H * f;
            const bob = still ? 0 : Math.sin(t * (0.35 + 0.1 * bi) + i * 2.3) * Tv * 0.18, cy = hzp + ly * Tv + bob;
            if (cy - s.ay * Tv * sc > H || cy + (s.H / s.D - s.ay) * Tv * sc < 0) continue;
            for (let x = md(W / 2 + fx * wp - camX * T * p + w, wp) - w; x < W + w; x += wp) { const x0 = x - s.ax * Tv * sc; if (x0 > W || x0 + w < 0) continue; blit(c, s.cv, x0, cy - s.ay * Tv * sc, w, h, W, H); } } } }
      else if (Y.k === 'motes') { if (lf) return; const s = get(Y, 0); if (!s) return; const p = Y.p, Cc = 6, sz = Tv * 0.5, ox = camX * p, oy = camY * p;
        const gx0 = Math.floor((ox - W / 2 / T) / Cc) - 1, gx1 = Math.ceil((ox + W / 2 / T) / Cc) + 1, gy0 = Math.floor((oy - H / 2 / T) / Cc) - 1, gy1 = Math.ceil((oy + H / 2 / T) / Cc) + 1;
        for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { if (hs(gx, gy, 91) > 0.55) continue; const ph = hs(gx, gy, 92), u = still ? ph : md(t * 0.05 * (0.6 + ph) + ph, 1), xw = (gx + hs(gx, gy, 93)) * Cc + Math.sin(u * TAU + ph * 9) * 0.8, yw = (gy + hs(gx, gy, 94)) * Cc - u * Cc * Y.rise * 6;
          const X = W / 2 + (xw - ox) * T, Yy = H / 2 + (yw - oy) * T; if (X < -sz || X > W + sz || Yy < -sz || Yy > H + sz) continue; c.globalAlpha = (still ? 0.6 : Math.sin(u * Math.PI)) * (0.5 + 0.5 * ph); c.drawImage(s.cv, X - sz / 2, Yy - sz / 2, sz, sz); STATS.draws++; } c.globalAlpha = 1; }
    };
    for (let li = 0; li < L.layers.length; li++) { const Y = L.layers[li]; if (lf && Y.lite) continue; const d0 = STATS.draws; cut(c, CB, li + 1, W, H, one, Y);
      if (STATS.per) STATS.per[Y.id] = (STATS.per[Y.id] || 0) + STATS.draws - d0; }
    return true; }
  function warm(land, Tk, o) { let f = 1; try { if (!(o && o.arena) && typeof arc !== 'undefined' && arc && arc.W > 0) { const k = (arc.dpr >= 1.5 ? arc.dpr : 1) * DRAWK.world; f = clamp(Math.sqrt(arc.W / (Tk / k) / 20), 0.6, 1); } } catch (e) {} return jobs(land, Tk * f); }   // (v625 CY: the density draw() will ask for)
  function release() { for (const [, s] of CACHE) { if (s && s.cv) s.cv.width = s.cv.height = 1; if (s && s.cv2) s.cv2.width = s.cv2.height = 1; } STATS.freed += CACHE.size; CACHE.clear(); for (const k in CUR) delete CUR[k]; }
  const API = { draw, warm, release, LAND2, dens, bakeOne, CACHE, STATS,
    get stats() { let px = 0; for (const [, s] of CACHE) { if (s && s.cv) px += s.cv.width * s.cv.height; if (s && s.cv2) px += s.cv2.width * s.cv2.height; } return Object.assign({ cached: CACHE.size, px }, STATS); } };
  if (HAS_W) window.BAS_SKY2 = API;
  return API;
})();
