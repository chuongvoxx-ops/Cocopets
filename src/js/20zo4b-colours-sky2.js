/* ---------- v620 CS: the Sea of Fallen Colours' far views, layered for open floating areas (Rift 10: its three lands) ----------
   The user (for Rift 8 and 9, then "move onto rift 10 and do the same redesign"): "polish off all the backgrounds ... I want more
   details and beautiful background ... be extra attentive and creative ... make this the best possible result."
   Rift 10's fight stages are floating areas over open void, so the far view fills most of the screen from every camera place. Each
   land is a deep landscape of world-anchored parallax layers (a layer at slide p moves p tiles on the screen for each tile the camera
   moves; vertically too, softly bounded, so climbing shows more sky and descending more of the depths), painted once into wrapping
   strips and sprites and only drawImage'd each frame (no gradient, path or allocation per frame); the engine is v619 B2's (20zt4b,
   BAS_SKY2), with streaks of falling colour added ('fall'):
     greyshore (the Grey Shore): a colourless sea under an overcast of pearl: a broken high veil lit at its thin edges, a ghost of a sun,
       two drained rainbows (the colour all but gone from them, broken), gulls; far grey headlands with a dead lighthouse, the still grey
       sea with its long swells and a glitter path under the sun; sea stacks with the dead lighthouse (banded tower, its lantern room's
       glass broken and dark, a keeper's hut in ruins), gulls roosting, their reflections in the still water, foam at their feet; near
       dark rocks with a sea arch and a wreck run aground, bleached driftwood; fog banks, the grey depths; floating shore rocks.
     prismreef (the Prism Reefs): a shallow sea of light: overhead the net of caustics of its bright surface, soft shafts of light,
       two vivid rainbows; far glass reef towers glinting, the shining sea with its caustic net and pools of colour from the prisms;
       towers of glass coral (trunks swelling into heads, branches lifting, light at their tips) and glass arches split into rainbows;
       a near reef of brain coral, sea fans, coral towers and prisms casting colour; bright mist; floating glass reef chunks; bubbles.
     huedeep (the Deep of the Fallen Colour): an abyss of fallen colour: deep stars, curtains of the colour hanging overhead, the colour's
       well glowing far below, star whales (bodies full of stars, lit outlines, stardust trailing) and jellyfish drifting at three
       depths, streams of colour falling like rain at two depths, distant glowing gardens on the far floor, meteor shards with the
       colour running down them, dark haze; floating deep rocks with tendrils.
   Budget: the layers' density (px per tile) follows the screen's tile size but is capped so a land's pictures stay under ~1.5 Mpx
   (lowFx ~0.5 Mpx, the extras marked lite dropped); one density kept per land; all freed when the stage closes (COL_SKY.release).
   Reduced motion: clouds, birds, whales, jellies, fragments, rain and motes hold still. At most two pictures painted per frame
   (preload warms them all first: COL_SKY.warm chains warm()).
   Hooks: COL_SKY.back hands a stage laid in the open void to COL_SKY2.draw (trials, puzzle rooms and arenas keep the v481 view);
   window.__CSKY2 = 0: the v481 view everywhere. API: global COL_SKY2. */
var COL_SKY2 = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const stillFx = () => { try { return !!(typeof reduceMotion !== 'undefined' && reduceMotion) || !!(HAS_W && window.__CSKY_STILL === 1); } catch (e) { return false; } };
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

  function mistBands(S, col, hi, n, seed) { tu(S); const c = S.c, R = RNG(seed), per = S.per; for (let i = 0; i < n; i++) { const x = R() * per, y = -S.up + 0.8 + R() * (S.up + S.dn - 1.6), w = 8 + R() * 18, hh = 0.35 + R() * 0.6; wrapX(S, x, w, xx => { c.save(); c.translate(xx, y);
      const g = c.createLinearGradient(0, -hh, 0, hh); g.addColorStop(0, rgba(hi, 0)); g.addColorStop(0.3, rgba(hi, 0.3)); g.addColorStop(0.6, rgba(col, 0.22)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(-w / 2, 0); c.bezierCurveTo(-w * 0.25, -hh * 1.3, w * 0.25, -hh * 0.9, w / 2, 0); c.bezierCurveTo(w * 0.2, hh * 1.2, -w * 0.3, hh * 0.9, -w / 2, 0); c.fill(); c.restore(); }); } }
  // the fallen colours (the rift's six hues), cyclic
  const HUE = ['#FF5C7A', '#FF9F43', '#FFE37A', '#5FE0A0', '#4FB8FF', '#B07CFF'], HUEC = HUE.map(hex);
  const hueAt = (u, o) => { const v = md(u, 1) * 6, j = Math.floor(v), f = v - j, a = HUEC[j % 6], b = HUEC[(j + 1) % 6]; o[0] = lerp(a[0], b[0], f); o[1] = lerp(a[1], b[1], f); o[2] = lerp(a[2], b[2], f); return o; };
  const hueH = u => { const o = hueAt(u, [0, 0, 0]); return '#' + o.map(q => Math.round(q).toString(16).padStart(2, '0')).join(''); };
  const hueS = (u, a, grey, gk) => { const o = hueAt(u, [0, 0, 0]); if (grey) { const q = hex(grey); o[0] = lerp(o[0], q[0], gk); o[1] = lerp(o[1], q[1], gk); o[2] = lerp(o[2], q[2], gk); } return `rgba(${o[0] | 0},${o[1] | 0},${o[2] | 0},${clamp(a, 0, 1).toFixed(3)})`; };
  // a pixel pass: f(u, ly, o) fills o = [r, g, b, a] (0..255, a 0..1), blended over what the picture holds
  function px(S, f) { const { W, H, D } = S, im = S.c.getImageData(0, 0, W, H), d = im.data, o = [0, 0, 0, 0];
    for (let y = 0; y < H; y++) { const ly = y / D - S.up; for (let x = 0; x < W; x++) { o[3] = 0; f(uOf(S, x), ly, o, x, y); const a = o[3]; if (!(a > 0.002)) continue; const i = (y * W + x) * 4, a0 = d[i + 3] / 255, A = a + a0 * (1 - a);
      d[i] = (o[0] * a + d[i] * a0 * (1 - a)) / A; d[i + 1] = (o[1] * a + d[i + 1] * a0 * (1 - a)) / A; d[i + 2] = (o[2] * a + d[i + 2] * a0 * (1 - a)) / A; d[i + 3] = 255 * Math.min(1, A); } }
    S.c.putImageData(im, 0, 0); }
  // cut a picture off below its waterline (ly), mirror what stands there into the still water (wobbling, fading), lay foam where it meets it
  function waterline(S, wl, o) { const { W, H, D } = S, im = S.c.getImageData(0, 0, W, H), d = im.data, y0 = Math.round((wl + S.up) * D), rH = Math.round((o.refl || 1.4) * D), foam = o.foam ? hex(o.foam) : null, tint = hex(o.tint), tk = o.tk != null ? o.tk : 0.45;
    if (y0 >= H || y0 < 1) return; const src = new Uint8ClampedArray(d.subarray(0, y0 * W * 4));
    for (let y = y0; y < H; y++) { const k = (y - y0) / Math.max(1, rH); for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; d[i + 3] = 0; if (k >= 1) continue; const wob = Math.round(Math.sin(y * 0.9 + x * 0.05) * D * 0.03 * (1 + k * 3)), sy = y0 - 1 - (y - y0), sx = clamp(x + wob, 0, W - 1); if (sy < 0) continue; const j = (sy * W + sx) * 4, a = src[j + 3] / 255 * (1 - k) * (o.ra || 0.55) * (0.75 + 0.25 * Math.sin(y * 2.3));
        if (a <= 0.004) continue; d[i] = lerp(src[j], tint[0], tk); d[i + 1] = lerp(src[j + 1], tint[1], tk); d[i + 2] = lerp(src[j + 2], tint[2], tk); d[i + 3] = 255 * a; } }
    if (foam) for (let x = 0; x < W; x++) { const j = ((y0 - 1) * W + x) * 4; if (src[j + 3] < 128) continue; const n = vn(x / D * 3, 1.5, 0, 91), fw = Math.round(D * (0.05 + 0.12 * n)); for (let y = y0 - Math.round(fw * 0.6); y < y0 + fw; y++) { if (y < 0 || y >= H) continue; const i = (y * W + x) * 4, a = (1 - Math.abs(y - y0 + 0.2 * fw) / fw) * (0.5 + 0.5 * n) * 0.9; if (a <= 0) continue; const a0 = d[i + 3] / 255, A = a + a0 * (1 - a); d[i] = (foam[0] * a + d[i] * a0 * (1 - a)) / A; d[i + 1] = (foam[1] * a + d[i + 1] * a0 * (1 - a)) / A; d[i + 2] = (foam[2] * a + d[i + 2] * a0 * (1 - a)) / A; d[i + 3] = 255 * A; } }
    S.c.putImageData(im, 0, 0); }
  // a sea's surface below the horizon, per pixel (ly 0 at the horizon): swells drawn out toward the horizon, its glints, a glitter path under a light
  function seaPx(S, o) { const far = hex(o.far), near = hex(o.near), lit = hex(o.lit), dk = hex(o.dk), per = S.per, sd = o.seed || 1, gl = o.gl, dn = S.dn, cau = o.caustic || 0, ca = o.cauCol ? hex(o.cauCol) : lit, pool = o.pools || 0, HO = [0, 0, 0];
    px(S, (u, ly, out) => { if (ly < -0.3) return; const v = Math.max(0, ly), z = Math.log(v + 0.35) * (o.zk || 3.2), m = ss(0, dn, v), n = fb(u, z * 2.4, per, o.f || 0.14, sd, 4), n2 = fb(u + 7, z * 5.5, per, (o.f || 0.14) * 2.6, sd + 9, 3);
      let r = lerp(far[0], near[0], Math.pow(m, 0.7)), g = lerp(far[1], near[1], Math.pow(m, 0.7)), b = lerp(far[2], near[2], Math.pow(m, 0.7)); const sw = (n - 0.5) * (o.swK || 50) * (0.4 + 0.6 * m) + (n2 - 0.5) * 18 * m;
      r += sw; g += sw; b += sw * 1.05; if (n2 < 0.3) { const k = (0.3 - n2) / 0.3 * 0.25 * m; r = lerp(r, dk[0], k); g = lerp(g, dk[1], k); b = lerp(b, dk[2], k); }
      if (cau) { const c1 = 1 - Math.abs(2 * fb(u, z * 3.2, per, 0.42, sd + 21, 3) - 1), c2 = 1 - Math.abs(2 * fb(u + 3.3, z * 3.2 + 1.7, per, 0.42, sd + 23, 3) - 1), net = Math.pow(Math.max(c1, c2), 7) * cau * (0.35 + 0.65 * m); r = lerp(r, ca[0], net); g = lerp(g, ca[1], net); b = lerp(b, ca[2], net); }
      if (pool) { const pq = fb(u, z * 1.4, per, 0.06, sd + 31, 3); if (pq > 0.6) { hueAt(fb(u, z, per, 0.03, sd + 33, 2) * 2.5, HO); const k = ss(0.6, 0.75, pq) * pool; r = lerp(r, HO[0], k); g = lerp(g, HO[1], k); b = lerp(b, HO[2], k); } }
      if (n2 > 0.74) { const k = ss(0.74, 0.86, n2) * (0.35 + 0.65 * (1 - m * 0.5)); r = lerp(r, lit[0], k); g = lerp(g, lit[1], k); b = lerp(b, lit[2], k); }
      if (gl) { const du = md(u - gl.u + per / 2, per) - per / 2, w = gl.w0 + v * gl.w1, k = Math.exp(-du * du / (w * w)) * (n2 > 0.55 ? ss(0.55, 0.75, n2) : 0) * gl.a; r = lerp(r, lit[0], k); g = lerp(g, lit[1], k); b = lerp(b, lit[2], k); }
      out[0] = r; out[1] = g; out[2] = b; out[3] = ss(-0.3, 0.12, ly) * (o.alpha || 1) * (o.fadeL ? 1 - ss(dn - o.fadeL, dn, ly) : 1); }); }
  // a high veil of cloud, per pixel: drawn out sideways, broken into gaps, thick parts shaded, thin edges lit
  function stratus(S, o) { const sh = hex(o.sh), mid = hex(o.mid), lit = hex(o.lit), per = S.per, sd = o.seed || 1;
    px(S, (u, ly, out) => { const env = ss(o.y0, o.y0 + o.e0, ly) * (1 - ss(o.y1 - o.e1, o.y1, ly)); if (env <= 0) return; const n = fb(u + 3 * fb(u, ly * 0.3, per, 0.02, sd + 3, 2), ly * (o.sy || 3.2), per, o.f || 0.05, sd, 5), c = n + (o.cov || 0.25) * env - 0.62 + 0.1 * (env - 1); if (c <= 0) return;
      const a = ss(0, o.soft || 0.16, c) * (o.alpha || 0.85) * env, th = ss(0.05, 0.42, c); let r = lerp(mid[0], sh[0], th), g = lerp(mid[1], sh[1], th), b = lerp(mid[2], sh[2], th); const e = (1 - ss(0, 0.1, c)) * 0.75 + (o.glow ? Math.pow(1 - th, 3) * 0.2 : 0); r = lerp(r, lit[0], e); g = lerp(g, lit[1], e); b = lerp(b, lit[2], e);
      out[0] = r; out[1] = g; out[2] = b; out[3] = a; }); }
  // a sprite's soft rays from a point (bake time)
  function rays(c, x, y, n, L, w, col, a, a0, spread, R) { for (let i = 0; i < n; i++) { const an = a0 + (R() - 0.5) * spread, ww = w * (0.4 + R()), LL = L * (0.6 + 0.6 * R()), ex = x + Math.cos(an) * LL, ey = y + Math.sin(an) * LL, nx = -Math.sin(an), ny = Math.cos(an), g = c.createLinearGradient(x, y, ex, ey);
    g.addColorStop(0, rgba(col, a * (0.5 + 0.5 * R()))); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x + nx * ww * 0.2, y + ny * ww * 0.2); c.lineTo(ex + nx * ww, ey + ny * ww); c.lineTo(ex - nx * ww, ey - ny * ww); c.lineTo(x - nx * ww * 0.2, y - ny * ww * 0.2); c.closePath(); c.fill(); } }
  // a rainbow (bake time): seven bands about (x, y), radius R; drained: k of grey mixed in; its foot fading out below y - fade
  function bow(S, x, y, R, bw, a, grey, gk, fade) { const c = S.c, B = ['#FF4C5C', '#FF9A3C', '#FFE45C', '#5CE08A', '#4CB4FF', '#5C6CFF', '#B06CFF'];
    c.lineWidth = bw; for (let j = 0; j < 7; j++) { const q = hex(B[j]), g = hex(grey || '#FFFFFF'), k = gk || 0; c.strokeStyle = `rgba(${lerp(q[0], g[0], k) | 0},${lerp(q[1], g[1], k) | 0},${lerp(q[2], g[2], k) | 0},${a})`; c.beginPath(); c.arc(x, y, R - j * bw, Math.PI, TAU); c.stroke(); }
    c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, y - fade, 0, y); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(x - R - 1, y - fade, R * 2 + 2, fade + 0.5); c.restore(); }
  // the camera's light glint (bake time)
  const glint = (c, x, y, s, col, a) => { blob(c, x, y, s * 2.4, col, a * 0.5); c.fillStyle = rgba('#FFFFFF', a); c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.13, y); c.lineTo(x, y + s); c.lineTo(x - s * 0.13, y); c.closePath(); c.fill(); c.beginPath(); c.moveTo(x - s, y); c.lineTo(x, y - s * 0.13); c.lineTo(x + s, y); c.lineTo(x, y + s * 0.13); c.closePath(); c.fill(); };
  // a crest made of peaks: OC [[f (0..1 along the period), height, width, (flat top 0..1)]]; their tops rounded or flat, flanks steep
  const peaks = (OC, per) => u => { let m = -9; for (const [f, h, w, ft] of OC) { const dd = Math.abs(md(u - f * per + per / 2, per) - per / 2) / w; const t = ft ? (dd < ft ? 1 : 1 - Math.pow(Math.min(1.4, (dd - ft) / (1 - ft)), 1.3)) : 1 - Math.pow(Math.min(1.4, dd), 1.5); m = Math.max(m, h * t); } return m; };

  // stacks of rock (or glass, or shard) standing in water, per pixel: ST [{ u: centre (tiles along the period), w: half width at the foot,
  // H: height over the foot, lean, seed, cave }]; each tapers and wavers as it rises, its ledges lit on top and shadowed under, cracks
  // run down it, it is shaded round like a column from the side the light comes from (sun +1: the right), a lit rim on that edge;
  // o.base: the feet's line (ly), o.glass: lit through (a bright core, colour split at its edges), o.vein: veins of the fallen colour
  function stackPx(S, ST, o) { const sh = hex(o.sh), mid = hex(o.mid), lit = hex(o.lit), rim = hex(o.rim), per = S.per, base = o.base || 0, sun = o.sun || 1, HO = [0, 0, 0];
    // (each side's edge its own: wide slow bulges and smaller notches, so no two are alike and the stack is not turned like a pot)
    const wAt = (T, z, sg) => { if (z < -0.6 || z > T.H + 0.8) return 0; const s = T.seed + (sg > 0 ? 50 : 0), k = z / T.H, cap = T.flat ? 1 - ss(T.H - 0.3, T.H + 0.2, z) : Math.pow(Math.max(0, 1 - ss(T.H * 0.55, T.H + 0.4, z)), 0.6), w0 = T.w * (1 - (T.taper != null ? T.taper : 0.35) * k), J = o.jag || 0.22;
      const wav = 1 + J * 1.4 * (vn(z * 0.45 + s * 0.37, s * 0.11, 0, s) - 0.5) * 2 + J * 0.6 * (vn(z * 2.1 + s, 3.3, 0, s + 1) - 0.5) * 2 + J * 0.35 * (vn(z * 6.5, 7.7, 0, s + 2) - 0.5) * 2; return Math.max(0, w0 * wav * cap); };
    px(S, (u, ly, out) => { const z = base - ly; if (z < -0.05) return; let hit = null, nn = 0, wz = 0;
      for (const T of ST) { const c = T.u + (T.lean || 0) * z, du = md(u - c + per / 2, per) - per / 2, w = wAt(T, z, du); if (w > 0 && Math.abs(du) < w) { const n2 = du / w, zt = T.H * (1 - (T.flat ? 0.05 : 0.22) * n2 * n2) + 0.4 * (fb(u, 0.5, per, 1.6, T.seed + 21, 2) - 0.5); if (z > zt) continue; hit = T; nn = n2; wz = w; } }
      if (!hit) return; const s = hit.seed, sd2 = nn * sun, edge = Math.min(1, (1 - Math.abs(nn)) * wz * S.D * 0.7);
      let l = 0.5 + 0.38 * sd2 + 0.12 * (fb(u, ly * 0.6, per, 0.9, s + 7, 2) - 0.5) * 2; l *= 0.72 + 0.28 * Math.sqrt(Math.max(0, 1 - nn * nn));
      const lf = md(z * (hit.lr || 1.3) + 0.6 * fb(z, 0.3, 64, 0.5, s + 3, 2) + 0.5 * fb(u, z * 0.2, per, 0.7, s + 9, 2), 1), lw = ss(0.42, 0.62, fb(u, z * 0.3, per, 0.5, s + 15, 2)); if (lf < 0.06) l += 0.16 * lw; else if (lf < 0.15) l -= 0.2 * lw * (1 - (lf - 0.06) / 0.09);   // (ledges in places: a lit top, its shadow under)
      if (Math.abs(fb(u, ly * 0.12, per, 1.1, s + 11, 2) - 0.5) < 0.011) l -= 0.22;   // (cracks running down)
      l += (fb(u, ly, per, 3.2, s + 13, 2) - 0.5) * 0.18; l = clamp(l, 0, 1);
      let r, g, b; if (l < 0.5) { const k = l * 2; r = lerp(sh[0], mid[0], k); g = lerp(sh[1], mid[1], k); b = lerp(sh[2], mid[2], k); } else { const k = (l - 0.5) * 2; r = lerp(mid[0], lit[0], k); g = lerp(mid[1], lit[1], k); b = lerp(mid[2], lit[2], k); }
      if (hit.cave && z < hit.cave * 1.1) { const cx = (nn + 0.1) / 0.45, cz = z / hit.cave, dd = cx * cx + cz * cz; if (dd < 1) { const k = ss(1, 0.6, dd); r = lerp(r, sh[0] * 0.5, k); g = lerp(g, sh[1] * 0.5, k); b = lerp(b, sh[2] * 0.5, k); } }   // (a sea cave at its foot)
      if (o.glass) { const core = Math.pow(1 - Math.abs(nn), 2) * 0.35; r = lerp(r, 255, core); g = lerp(g, 255, core); b = lerp(b, 255, core); if (Math.abs(nn) > 0.7) { hueAt(nn * 0.8 + z * 0.08 + s * 0.13, HO); const k = ss(0.7, 0.95, Math.abs(nn)) * (o.glass || 0.4); r = lerp(r, HO[0], k); g = lerp(g, HO[1], k); b = lerp(b, HO[2], k); } }
      if (o.vein) { const v = Math.abs(fb(u, ly * 0.35, per, 1.2, s + 17, 3) - 0.5); if (v < 0.03) { hueAt(z * 0.06 + s * 0.2, HO); const k = (1 - v / 0.03) * o.vein; r = lerp(r, HO[0], k); g = lerp(g, HO[1], k); b = lerp(b, HO[2], k); } }
      if (sd2 > 0.8) { const k = ss(0.8, 0.97, sd2) * (o.rimK || 0.7); r = lerp(r, rim[0], k); g = lerp(g, rim[1], k); b = lerp(b, rim[2], k); }
      out[0] = r; out[1] = g; out[2] = b; out[3] = Math.min(1, edge) * (o.alpha || 1); }); }
  // sea stacks spread along a period: n of them, between widths and heights, seeded
  const stacksOf = (per, n, sd, wR, hR, extra) => { const R = RNG(sd), out = []; for (let i = 0; i < n; i++) { const H = lerp(hR[0], hR[1], Math.pow(R(), 1.3)); out.push(Object.assign({ u: (i + 0.25 + 0.5 * R()) / n * per, w: lerp(wR[0], wR[1], R()) * (0.7 + 0.3 * H / hR[1]), H, lean: (R() - 0.5) * 0.12, seed: sd * 7 + i * 13, cave: R() < 0.35 ? 0.5 + R() * 0.6 : 0, flat: R() < 0.5, lr: 0.9 + R() * 0.9, taper: 0.2 + R() * 0.4 }, extra || {})); } out.sort((a, b) => b.H - a.H); return out; };

  /* ======================= the Grey Shore ======================= */
  function gryHigh(S) { stratus(S, { sh: '#6E6E7C', mid: '#9E9EAA', lit: '#EEEEF2', y0: -S.up, e0: 6, y1: -1, e1: 6, f: 0.045, sy: 3.4, cov: 0.32, alpha: 0.9, seed: 701, glow: 1 }); }
  function gryLow(S) { stratus(S, { sh: '#8E8E9A', mid: '#B4B4BE', lit: '#F2F2F6', y0: -S.up, e0: 2, y1: S.dn, e1: 1.5, f: 0.08, sy: 4.5, cov: 0.24, alpha: 0.7, seed: 703 }); }
  function grySun(S) { const c = S.c, o = S.w / 2; c.setTransform(S.D, 0, 0, S.D, 0, 0); blob(c, o, o, 8.5, '#F2F2F6', 0.3); blob(c, o, o, 4, '#FAFAFC', 0.35);
    c.strokeStyle = 'rgba(244,244,248,.12)'; c.lineWidth = 0.3; c.beginPath(); c.arc(o, o, 5.6, 0, TAU); c.stroke();
    const g = c.createRadialGradient(o, o, 0.3, o, o, 1.8); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.8, 'rgba(244,244,248,.8)'); g.addColorStop(1, 'rgba(236,236,242,0)'); c.fillStyle = g; c.beginPath(); c.arc(o, o, 1.8, 0, TAU); c.fill(); }
  function gryBeams(S) { const c = S.c, R = RNG(29); c.setTransform(S.D, 0, 0, S.D, 0, 0); rays(c, S.w * 0.5, 1, 9, S.h * 0.95, 1.5, '#FAFAFC', 0.26, Math.PI / 2 + 0.25, 0.9, R); }   // (the light breaking through the overcast in soft shafts onto the sea)
  function gryGlit(S) { const c = S.c, R = RNG(31); c.setTransform(S.D, 0, 0, S.D, 0, 0); for (let i = 0; i < 70; i++) { const y = Math.pow(R(), 0.8) * S.h, sp = 0.4 + y * 0.32, x = S.w / 2 + (R() + R() - 1) * sp, l = 0.12 + R() * 0.3 * (0.4 + y / S.h); c.fillStyle = `rgba(250,250,252,${(0.35 + 0.5 * R()) * (1 - 0.5 * y / S.h)})`; c.fillRect(x - l / 2, y, l, 0.03 + 0.03 * R()); } blob(c, S.w / 2, 0.3, 2.2, '#FFFFFF', 0.25, 0.4); }   // (the sun's glitter on the still sea)
  function gryBows(S) { const c = S.c; c.setTransform(S.D, 0, 0, S.D, 0, 0); bow(S, S.w / 2, S.h, S.w * 0.43, 0.42, 0.2, '#C8C8D0', 0.8, S.h * 0.55); c.globalAlpha = 0.5; bow(S, S.w / 2, S.h, S.w * 0.49, 0.3, 0.12, '#C8C8D0', 0.86, S.h * 0.6); c.globalAlpha = 1;
    c.save(); c.globalCompositeOperation = 'destination-out'; const R = RNG(77); for (let i = 0; i < 4; i++) blob(c, S.w * (0.15 + 0.7 * R()), S.h * (0.05 + 0.5 * R()), 2 + 3 * R(), '#000000', 0.85); c.restore(); }   // (drained, the colour all but gone from it, broken)
  function gryGulls(S) { const c = S.c, R = RNG(5); c.setTransform(S.D, 0, 0, S.D, 0, 0); c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = 0.8 + R() * (S.w - 1.6), y = 0.6 + R() * (S.h - 1.2), s = 0.25 + R() * 0.35, fl = R() - 0.5; c.strokeStyle = `rgba(60,60,70,${0.55 + R() * 0.35})`; c.lineWidth = 0.05 + s * 0.08;
      c.beginPath(); c.moveTo(x - s, y - s * (0.25 + fl * 0.4)); c.quadraticCurveTo(x - s * 0.45, y - s * (0.55 + fl * 0.3), x, y); c.quadraticCurveTo(x + s * 0.45, y - s * (0.55 - fl * 0.3), x + s, y - s * (0.25 - fl * 0.4)); c.stroke(); } }
  function gryHeads(S) { const per = S.per, h = u => 0.4 + 2.8 * Math.pow(rid(u, per, 0.022, 711, 4), 1.8) + 1.6 * Math.pow(Math.max(0, Math.sin(u / per * TAU * 2 + 0.6)), 6) + 0.25 * fb(u, 0.5, per, 0.5, 713, 2);
    massPx(S, h, { sh: '#8A8A96', mid: '#A2A2AC', lit: '#C8C8D0', rim: '#E6E6EC', seed: 715, facet: 0.8, ff: 0.3, gamma: 1.1, strK: 0.35, rimK: 0.6 });
    tu(S); const c = S.c, lx = 0.62 * per; wrapX(S, lx, 1, x => { const g = -h(x); c.fillStyle = '#9A9AA4'; c.fillRect(x - 0.12, g - 1.3, 0.24, 1.35); c.fillStyle = '#8A8A94'; c.fillRect(x - 0.17, g - 1.42, 0.34, 0.12); c.fillStyle = '#7A7A84'; c.fillRect(x - 0.09, g - 1.62, 0.18, 0.2); });   // (a far lighthouse, dark: its lamp long dead)
    waterline(S, 0, { tint: '#C6C6CE', tk: 0.55, ra: 0.4, refl: 1.2 }); finish(S, { haze: [-5, 0.5, 0.5, 0.72, '#D2D2D8'], grain: 3 }); }
  function grySeaF(S) { seaPx(S, { far: '#D6D6DC', near: '#9A9AA4', lit: '#F4F4F8', dk: '#6E6E7A', f: 0.1, zk: 3, swK: 30, seed: 721, gl: { u: 0.7 * S.per + 0, w0: 1.2, w1: 1.1, a: 0.55 }, fadeL: 1.5 }); }
  function grySeaN(S) { seaPx(S, { far: '#A6A6B0', near: '#6A6A76', lit: '#E4E4EA', dk: '#4A4A56', f: 0.16, zk: 2.2, swK: 44, seed: 723, alpha: 0.95, fadeL: 3 }); }
  function gryStacks(S) { const per = S.per, ST = stacksOf(per, 9, 41, [0.6, 1.5], [1.2, 6.5]); ST[0].u = 0.3 * per; ST[0].H = 6.2; ST[0].w = 1.25; ST[0].flat = true; ST[0].lean = 0; ST[0].taper = 0.15;   // (the tallest carries the lighthouse)
    stackPx(S, ST, { sh: '#4A4A54', mid: '#74747E', lit: '#B4B4BC', rim: '#E6E6EC', base: 0, sun: 1, jag: 0.24 });
    tu(S); const c = S.c, T0 = ST[0];
    // the dead lighthouse on the tallest stack: a banded tower, its gallery, the lantern room's glass broken and dark, a keeper's hut in ruins
    wrapX(S, T0.u, 3, x => { const g = -T0.H + 0.12, th = 2.6, wb = 0.36, wt = 0.26; c.fillStyle = '#C8C8CE'; c.beginPath(); c.moveTo(x - wb, g); c.lineTo(x - wt, g - th); c.lineTo(x + wt, g - th); c.lineTo(x + wb, g); c.closePath(); c.fill();
      c.save(); c.clip(); for (let k = 0; k < 4; k++) { c.fillStyle = '#6E6E78'; c.fillRect(x - 1, g - th * (0.16 + k * 0.22), 2, th * 0.1); } c.fillStyle = 'rgba(40,40,50,.32)'; c.fillRect(x - 0.6, g - th - 0.1, 0.6 - 0.08, th + 0.2); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x + 0.08, g - th, 0.08, th); c.restore();
      c.fillStyle = '#3E3E48'; c.fillRect(x - wt - 0.1, g - th - 0.06, (wt + 0.1) * 2, 0.08); for (let k = -2; k <= 2; k++) c.fillRect(x + k * 0.14 - 0.012, g - th - 0.22, 0.024, 0.18); c.fillRect(x - wt - 0.1, g - th - 0.24, (wt + 0.1) * 2, 0.03);
      c.fillStyle = '#26262E'; c.fillRect(x - 0.18, g - th - 0.6, 0.36, 0.54); c.fillStyle = '#5A5A64'; for (let k = 0; k < 4; k++) c.fillRect(x - 0.18 + k * 0.11, g - th - 0.6, 0.03, 0.54); c.fillStyle = 'rgba(190,190,200,.4)'; c.beginPath(); c.moveTo(x - 0.15, g - th - 0.56); c.lineTo(x - 0.03, g - th - 0.4); c.lineTo(x - 0.11, g - th - 0.2); c.closePath(); c.fill();
      c.fillStyle = '#34343E'; c.beginPath(); c.moveTo(x - 0.24, g - th - 0.6); c.quadraticCurveTo(x, g - th - 0.95, x + 0.24, g - th - 0.6); c.closePath(); c.fill(); c.fillRect(x - 0.015, g - th - 1.1, 0.03, 0.18); c.fillStyle = 'rgba(40,40,48,.8)'; c.fillRect(x + 0.03, g - th - 1.02, 0.2, 0.025);
      c.fillStyle = '#A2A2AC'; c.fillRect(x + 0.42, g - 0.5, 0.62, 0.5); c.fillStyle = '#62626C'; c.beginPath(); c.moveTo(x + 0.38, g - 0.5); c.lineTo(x + 0.66, g - 0.78); c.lineTo(x + 0.8, g - 0.6); c.lineTo(x + 1.08, g - 0.5); c.closePath(); c.fill(); c.fillStyle = '#34343E'; c.fillRect(x + 0.52, g - 0.36, 0.12, 0.16); c.fillRect(x + 0.82, g - 0.38, 0.12, 0.38); });
    // gulls perched on the stacks, white streaks of their roosts down the faces; grey tufts of grass on the flat tops
    const R = RNG(741); for (const T of ST) { if (T.H < 2) continue; for (let i = 0; i < 3; i++) { const x = T.u + (R() - 0.5) * T.w * 0.6, g = -T.H + 0.04; wrapX(S, x, 0.5, xx => { c.fillStyle = 'rgba(150,152,146,.8)'; for (let k = 0; k < 5; k++) c.fillRect(xx + (R() - 0.5) * 0.3, g - 0.1 - R() * 0.12, 0.025, 0.14); if (R() < 0.6) { c.fillStyle = 'rgba(240,240,244,.95)'; c.beginPath(); c.ellipse(xx, g - 0.1, 0.07, 0.05, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(50,50,58,.9)'; c.fillRect(xx + 0.04, g - 0.13, 0.05, 0.02); } for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(232,232,236,.3)'; c.fillRect(xx + (R() - 0.5) * 0.4, g + 0.3 + R() * T.H * 0.4, 0.04, 0.15 + R() * 0.4); } }); } }
    waterline(S, 0, { tint: '#A2A2AC', tk: 0.5, ra: 0.5, refl: 2.2, foam: '#ECECF0' });
    finish(S, { haze: [-8, 0.14, 1, 0.4, '#C6C6CE'], grain: 4, sun: 1 }); }
  function gryRocks(S) { const per = S.per, ST = stacksOf(per, 6, 53, [1.4, 2.8], [2.5, 9.5], { cave: 0 }); ST[0].cave = 2.4; ST[0].w = 3; ST[1].cave = 1.2;
    stackPx(S, ST, { sh: '#22222A', mid: '#40404A', lit: '#86868F', rim: '#D6D6DE', base: 4, sun: 1, jag: 0.3 });
    tu(S); const c = S.c;
    // a wreck run aground at a rock's foot: the ribs of a hull, a broken mast leaning, its stay hanging
    { const W0 = ST[2]; wrapX(S, W0.u + W0.w + 1.6, 3, x => { const g = 3.95; c.strokeStyle = '#34302A'; c.lineCap = 'round'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(x - 1.6, g - 0.2); c.quadraticCurveTo(x, g + 0.25, x + 1.6, g - 0.35); c.stroke(); c.lineWidth = 0.075; for (let k = 0; k < 7; k++) { const rx = x - 1.3 + k * 0.42, rh = 0.9 + 0.5 * Math.sin(k * 0.9); c.beginPath(); c.moveTo(rx, g); c.quadraticCurveTo(rx - 0.25, g - rh * 0.7, rx - 0.05, g - rh); c.stroke(); }
      c.lineWidth = 0.09; c.beginPath(); c.moveTo(x + 0.3, g - 0.1); c.lineTo(x + 1.1, g - 2.6); c.stroke(); c.lineWidth = 0.045; c.beginPath(); c.moveTo(x + 0.75, g - 1.5); c.lineTo(x + 1.45, g - 1.7); c.stroke(); c.strokeStyle = 'rgba(70,66,60,.6)'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(x + 1.1, g - 2.6); c.lineTo(x + 1.7, g - 0.3); c.stroke(); }); }
    // bleached driftwood stranded at the rocks' feet, kelp drying on them
    const R = RNG(761); for (let i = 0; i < 12; i++) { const u = R() * per; wrapX(S, u, 1, x => { const L = 0.6 + R() * 1.2, a = (R() - 0.5) * 0.4; c.save(); c.translate(x, 3.88); c.rotate(a); c.fillStyle = '#C2BCB0'; c.fillRect(-L / 2, -0.07, L, 0.12); c.fillStyle = '#6E6A62'; c.fillRect(-L / 2, 0.02, L, 0.04); c.restore(); }); }
    for (const T of ST) for (let i = 0; i < 4; i++) { const x = T.u + (R() - 0.5) * T.w * 1.4, L = 0.5 + R() * 1.2; wrapX(S, x, 0.3, xx => { c.strokeStyle = 'rgba(96,100,92,.75)'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(xx, 3.95 - L); c.quadraticCurveTo(xx + 0.1, 3.95 - L * 0.5, xx - 0.05, 3.95); c.stroke(); }); }
    waterline(S, 4, { tint: '#62626E', tk: 0.45, ra: 0.55, refl: 2.6, foam: '#E4E4EA' });
    finish(S, { haze: [-10, 0.05, 4, 0.2, '#A6A6B0'], grain: 5, sun: 1 }); }
  // the floating rocks of the shore: a slab of grey stone, ash sand on top, strata, a log of driftwood on it, grey kelp hanging under
  function fragRock(S, v, F) { const c = S.c, R = RNG(F.seed + v * 31), w = F.w * (0.75 + 0.5 * R()); c.setTransform(S.D, 0, 0, S.D, S.ax * S.D, S.ay * S.D);
    const th = 0.35 + R() * 0.2, keel = F.h * (0.55 + R() * 0.45), pts = [-w / 2, 0]; for (let i = 1; i <= 13; i++) { const u = i / 14; pts.push(-w / 2 + u * w + (R() - 0.5) * w * 0.04, th + keel * Math.pow(Math.sin(u * Math.PI), 0.75) * (0.55 + R() * 0.45) + (i % 3 === 1 ? R() * 0.5 * keel * Math.sin(u * Math.PI) : 0)); } pts.push(w / 2, 0);
    for (let i = 0; i < 5; i++) { const x = (R() - 0.5) * w * 0.7, L = 0.8 + R() * 1.6, sw = (R() - 0.5) * 0.4, y0 = th + keel * 0.5 * (1 - Math.abs(x) / w); c.strokeStyle = i % 2 ? '#7E827A' : '#9A9C94'; c.lineWidth = 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y0); c.bezierCurveTo(x + sw, y0 + L * 0.3, x - sw, y0 + L * 0.65, x + sw * 0.5, y0 + L); c.stroke(); }
    poly(c, pts, F.body); c.save(); c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.clip();
    { const g = c.createLinearGradient(0, 0, 0, th + keel); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,20,30,.55)'); c.fillStyle = g; c.fillRect(-w, 0, w * 2, th + keel + 1); }
    for (let i = 0; i < 4; i++) { const y0 = th + 0.1 + i * keel * (0.14 + 0.06 * R()), ph = R() * 6, am = 0.05 + 0.08 * R(); c.strokeStyle = i % 2 ? 'rgba(206,204,198,.45)' : 'rgba(40,40,50,.45)'; c.lineWidth = 0.05 + 0.04 * R(); c.beginPath(); for (let x = -w / 2; x <= w / 2 + 0.01; x += 0.2) { const y = y0 + Math.sin(x * 1.7 + ph) * am + (R() - 0.5) * 0.03; if (x === -w / 2) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = 'rgba(20,20,30,.28)'; c.fillRect(w * 0.12, -1, w, keel + 2); for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(20,20,30,.4)'; c.beginPath(); c.ellipse((R() - 0.5) * w * 0.7, th + R() * keel * 0.6, 0.06 + R() * 0.1, 0.05 + R() * 0.06, 0, 0, TAU); c.fill(); } c.restore();
    c.fillStyle = F.top; c.beginPath(); c.moveTo(-w / 2, 0.02); c.quadraticCurveTo(0, -0.22, w / 2, 0.02); c.lineTo(w / 2 - 0.1, 0.14); c.lineTo(-w / 2 + 0.1, 0.14); c.closePath(); c.fill(); c.fillStyle = F.topD; c.fillRect(-w / 2 + 0.1, 0.1, w - 0.2, 0.06);
    if (v % 2 === 0) { const L = w * 0.5; c.save(); c.translate((R() - 0.5) * w * 0.3, -0.12); c.rotate((R() - 0.5) * 0.3); c.fillStyle = '#D8D0C2'; c.fillRect(-L / 2, -0.09, L, 0.13); c.fillStyle = '#8A8276'; c.fillRect(-L / 2, 0.0, L, 0.04); c.restore(); }
    else { c.fillStyle = '#9A9AA4'; c.fillRect(-0.12, -0.9, 0.24, 0.9); c.fillStyle = '#6A6A74'; c.fillRect(-0.12, -0.6, 0.24, 0.12); c.fillRect(-0.12, -0.3, 0.24, 0.12); c.fillStyle = '#3A3A44'; c.fillRect(-0.16, -1.1, 0.32, 0.2); } }

  /* ======================= the Prism Reefs ======================= */
  function prsSheen(S) { const per = S.per, sd = 801, lit = hex('#F6FFFF'), HO = [0, 0, 0];   // (overhead, the shallows' surface of light: a net of caustics, brightest high up)
    px(S, (u, ly, out) => { const env = ss(-S.up, -S.up + 5, ly) * (1 - ss(-22, -12, ly)); if (env <= 0) return; const z = ly * 1.1, c1 = 1 - Math.abs(2 * fb(u, z, per, 0.3, sd, 3) - 1), c2 = 1 - Math.abs(2 * fb(u + 5.1, z + 2.3, per, 0.3, sd + 4, 3) - 1), net = Math.pow(Math.max(c1, c2), 16);
      if (net < 0.04) return; hueAt(u / per * 3 + ly * 0.05, HO); const k = 0.18 * (1 - net); out[0] = lerp(lit[0], HO[0], k); out[1] = lerp(lit[1], HO[1], k); out[2] = lerp(lit[2], HO[2], k); out[3] = net * 0.42 * env; }); }
  function prsRays(S) { const c = S.c, R = RNG(11); c.setTransform(S.D, 0, 0, S.D, 0, 0); for (let i = 0; i < 9; i++) { const x = 4 + R() * (S.w - 8), w = 0.8 + R() * 2.4, sl = 0.35 + R() * 0.2, L = S.h * (0.7 + 0.3 * R()), g = c.createLinearGradient(0, 0, 0, L);
      g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(0.6, 'rgba(236,252,255,.12)'); g.addColorStop(1, 'rgba(236,252,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w, 0); c.lineTo(x + w + L * sl, L); c.lineTo(x + L * sl - w * 0.5, L); c.closePath(); c.fill(); } }
  function prsPrisms(S) { const c = S.c, R = RNG(43), w = S.w, h = S.h, x = w * 0.42, y = h * 0.22; c.setTransform(S.D, 0, 0, S.D, 0, 0);
    { const g = c.createLinearGradient(0, 0, x, y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.22)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, y - 1.2); c.lineTo(x, y - 0.25); c.lineTo(x, y + 0.25); c.lineTo(0, y + 0.6); c.closePath(); c.fill(); }   // (the beam coming in)
    for (let j = 0; j < 7; j++) { const a0 = 0.62 + j * 0.075, a1 = a0 + 0.07, L = Math.min((w - x) / Math.cos(a1), (h - y) / Math.sin(a1)) * 0.97, g = c.createLinearGradient(x, y, x + Math.cos(a0) * L, y + Math.sin(a0) * L); g.addColorStop(0, hueS(j / 7, 0.5)); g.addColorStop(0.5, hueS(j / 7, 0.2)); g.addColorStop(1, hueS(j / 7, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a0) * L, y + Math.sin(a0) * L); c.lineTo(x + Math.cos(a1) * L, y + Math.sin(a1) * L); c.closePath(); c.fill(); }   // (the fan of colour going out)
    c.save(); c.translate(x, y); c.rotate(-0.35); const L = 2.6, W2 = 0.7; const face = (pts, col) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fillStyle = col; c.fill(); };
    face([-L / 2, -W2, L / 2 - 0.4, -W2, L / 2 + 0.5, 0, L / 2 - 0.4, -W2 * 0.3, -L / 2, -W2 * 0.3], 'rgba(214,248,255,.85)'); face([-L / 2, -W2 * 0.3, L / 2 - 0.4, -W2 * 0.3, L / 2 + 0.5, 0, L / 2 - 0.4, W2 * 0.4, -L / 2, W2 * 0.4], 'rgba(150,224,240,.8)'); face([-L / 2, W2 * 0.4, L / 2 - 0.4, W2 * 0.4, L / 2 + 0.5, 0, L / 2 - 0.4, W2, -L / 2, W2], 'rgba(80,170,200,.8)');
    face([-L / 2 - 0.5, 0, -L / 2, -W2, -L / 2, W2], 'rgba(236,252,255,.9)'); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(-L / 2, -W2); c.lineTo(L / 2 - 0.4, -W2); c.lineTo(L / 2 + 0.5, 0); c.stroke(); c.restore();
    blob(c, x, y, 2.4, '#FFFFFF', 0.4); glint(c, x + 1.4, y - 0.4, 0.9, '#FFFFFF', 0.95); for (let i = 0; i < 4; i++) { const sx = x + (R() - 0.5) * 5, sy = y + (R() - 0.5) * 3, sc = 0.25 + R() * 0.3; c.save(); c.translate(sx, sy); c.rotate(R() * TAU); c.fillStyle = 'rgba(220,250,255,.75)'; c.beginPath(); c.moveTo(-sc, 0); c.lineTo(0, -sc * 0.4); c.lineTo(sc * 1.6, 0); c.lineTo(0, sc * 0.4); c.closePath(); c.fill(); c.restore(); } }
  function prsBows(S) { const c = S.c; c.setTransform(S.D, 0, 0, S.D, 0, 0); bow(S, S.w / 2, S.h, S.w * 0.43, 0.5, 0.3, null, 0, S.h * 0.5); c.globalAlpha = 0.55; bow(S, S.w / 2, S.h, S.w * 0.49, 0.32, 0.2, null, 0, S.h * 0.55); c.globalAlpha = 1;
    blob(c, S.w / 2, S.h * 0.6, S.w * 0.3, '#FFFFFF', 0.12); }
  function prsTowersF(S) { const per = S.per, ST = stacksOf(per, 14, 61, [0.4, 1.1], [3, 13], { cave: 0, flat: false, taper: 0.75 });
    stackPx(S, ST, { sh: '#7CC6D8', mid: '#B0E6F0', lit: '#F2FEFF', rim: '#FFFFFF', base: 0, sun: -1, jag: 0.08, glass: 0.45 });
    tu(S); const c = S.c; for (const T of ST) wrapX(S, T.u, 2, x => { glint(c, x, -T.H + 0.2, 0.4 + T.H * 0.03, '#FFFFFF', 0.8); });
    waterline(S, 0, { tint: '#C4F0F8', tk: 0.5, ra: 0.45, refl: 1.6 }); finish(S, { haze: [-14, 0.42, 0.5, 0.6, '#D4F4FA'], grain: 2, glow: 220 }); }
  // a tower of glass coral (vector, tile units, its foot at (x, y)): a trunk swelling into round heads, branches lifting off it, light in it
  function coralTower(c, x, y, H0, w, R, hue) { const col = hex(mix('#8CDDEB', HUE[hue % 6], 0.15)), body = `rgba(${col[0]},${col[1]},${col[2]},.78)`, edge = 'rgba(16,80,100,.55)', hi = 'rgba(246,255,255,.75)';
    const seg = (x0, y0, a, L, wd, d) => { const ex = x0 + Math.cos(a) * L, ey = y0 + Math.sin(a) * L; c.lineCap = 'round'; c.strokeStyle = edge; c.lineWidth = wd * 1.25; c.beginPath(); c.moveTo(x0, y0); c.lineTo(ex, ey); c.stroke(); c.strokeStyle = body; c.lineWidth = wd; c.stroke(); c.strokeStyle = hi; c.lineWidth = wd * 0.22; c.beginPath(); c.moveTo(x0 - wd * 0.25, y0); c.lineTo(ex - wd * 0.25, ey); c.stroke();
      if (d > 0) { const n = 2 + (R() < 0.3 ? 1 : 0); for (let i = 0; i < n; i++) seg(ex, ey, a + (i - (n - 1) / 2) * 0.55 + (R() - 0.5) * 0.3, L * (0.62 + R() * 0.2), wd * 0.72, d - 1); } else { blob(c, ex, ey, wd * 2.4, '#E8FFFF', 0.5); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(ex, ey, wd * 0.45, 0, TAU); c.fill(); } };
    seg(x, y, -Math.PI / 2 + (R() - 0.5) * 0.15, H0 * 0.45, w, 3);
    for (let i = 0; i < 3; i++) { const hy = y - H0 * (0.25 + 0.2 * i), hx = x + (R() - 0.5) * w * 2, r = w * (1.2 + R() * 0.9); const g = c.createRadialGradient(hx - r * 0.3, hy - r * 0.4, r * 0.1, hx, hy, r); g.addColorStop(0, 'rgba(250,255,255,.85)'); g.addColorStop(0.6, body); g.addColorStop(1, 'rgba(40,130,160,.7)'); c.fillStyle = g; c.beginPath(); c.arc(hx, hy, r, 0, TAU); c.fill(); c.strokeStyle = edge; c.lineWidth = 0.05; c.stroke();
      c.strokeStyle = 'rgba(20,96,118,.35)'; c.lineWidth = 0.04; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(hx, hy, r * (0.3 + k * 0.17), 3.6 + k * 0.3, 5.6 + k * 0.2); c.stroke(); } } }
  function prsTowersM(S) { const per = S.per, ST = stacksOf(per, 8, 67, [0.7, 1.7], [4, 12], { cave: 0, flat: false, taper: 0.6, lr: 0.6 });
    stackPx(S, ST, { sh: '#2E86A6', mid: '#6CC6DC', lit: '#DAFAFF', rim: '#FFFFFF', base: 0.2, sun: -1, jag: 0.14, glass: 0.55 });
    tu(S); const c = S.c, R = RNG(825);
    // glass coral grown on the towers: staghorn branches lifting from their flanks, light at their tips; prisms at their crowns
    c.lineCap = 'round'; for (const T of ST) { for (let i = 0; i < 3; i++) { const z = T.H * (0.2 + 0.55 * R()), sg = R() < 0.5 ? -1 : 1, x0 = T.u + sg * T.w * (1 - 0.6 * z / T.H) * 0.85; wrapX(S, x0, 2, x => { const hu = R(), col = hu < 0.35 ? 'rgba(255,190,222,.95)' : hu < 0.65 ? 'rgba(214,190,255,.95)' : 'rgba(255,226,170,.95)', br = (px2, py2, a, L, d) => { const ex = px2 + Math.cos(a) * L, ey = py2 + Math.sin(a) * L; c.strokeStyle = 'rgba(30,60,100,.5)'; c.lineWidth = 0.3 * (d + 1.5) / 3.5; c.beginPath(); c.moveTo(px2, py2); c.lineTo(ex, ey); c.stroke(); c.strokeStyle = col; c.lineWidth = 0.2 * (d + 1.5) / 3.5; c.stroke(); if (d > 0) { br(ex, ey, a - 0.4 - R() * 0.2, L * 0.72, d - 1); br(ex, ey, a + 0.4 + R() * 0.2, L * 0.72, d - 1); } else { blob(c, ex, ey, 0.3, '#FFFFFF', 0.7); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(ex, ey, 0.07, 0, TAU); c.fill(); } }; br(x, 0.2 - z, -Math.PI / 2 + sg * (0.45 + 0.3 * R()), 0.45 + R() * 0.35, 2); }); }
      wrapX(S, T.u, 3, x => { const y = 0.2 - T.H; for (let j = 0; j < 6; j++) { c.fillStyle = hueS(j / 6, 0.22); c.beginPath(); c.moveTo(x, y + 0.3); c.lineTo(x + 2.4, y + 1.6 + j * 0.16); c.lineTo(x + 2.4, y + 1.76 + j * 0.16); c.closePath(); c.fill(); } glint(c, x, y + 0.2, 0.6, '#FFFFFF', 0.9); }); }
    for (let i = 0; i < 3; i++) { const f = R(), sd = R() * 1e6 | 0; wrapX(S, f * per, 4, x => { const R = RNG(sd); const y = 0.2, r = 1.8 + R() * 1.4; c.strokeStyle = 'rgba(16,80,100,.5)'; c.lineWidth = 0.42; c.beginPath(); c.arc(x, y, r, Math.PI, TAU); c.stroke(); c.strokeStyle = 'rgba(150,226,240,.85)'; c.lineWidth = 0.32; c.stroke(); c.strokeStyle = 'rgba(246,255,255,.7)'; c.lineWidth = 0.06; c.beginPath(); c.arc(x, y, r + 0.08, Math.PI * 1.05, Math.PI * 1.6); c.stroke(); for (let j = 0; j < 6; j++) { c.strokeStyle = hueS(j / 6, 0.4); c.lineWidth = 0.04; c.beginPath(); c.arc(x, y, r - 0.18 + j * 0.06, Math.PI * 1.55, Math.PI * 1.9); c.stroke(); } }); }   // (glass arches)
    waterline(S, 0.2, { tint: '#9AE4EE', tk: 0.45, ra: 0.5, refl: 2, foam: '#FFFFFF' }); finish(S, { haze: [-12, 0.18, 1, 0.36, '#C8F0F8'], grain: 3, glow: 210 }); }
  function prsSeaF(S) { seaPx(S, { far: '#EAFEFF', near: '#5CCCE0', lit: '#FFFFFF', dk: '#2A9AB8', f: 0.12, zk: 3, swK: 26, seed: 831, caustic: 0.8, cauCol: '#FFFFFF', pools: 0.35, fadeL: 1.5 }); }
  function prsSeaN(S) { seaPx(S, { far: '#7AD8EA', near: '#1E92BA', lit: '#F4FFFF', dk: '#0E6A92', f: 0.18, zk: 2.2, swK: 30, seed: 833, caustic: 1, cauCol: '#E8FFFF', pools: 0.45, alpha: 0.96, fadeL: 3 }); }
  function prsReefN(S) { const per = S.per, ST = stacksOf(per, 5, 71, [1.2, 2.4], [3, 8.5], { cave: 0, taper: 0.55, lr: 0.7 }), h = u => { let m = -9; for (const T of ST) { const d = Math.abs(md(u - T.u + per / 2, per) - per / 2); if (d < T.w) m = Math.max(m, T.H * 0.25 * (1 - d / T.w)); } return -3.2 + Math.max(0.3, m); };
    stackPx(S, ST, { sh: '#16607E', mid: '#3A9EBA', lit: '#C0F2FC', rim: '#FFFFFF', base: 3.2, sun: -1, jag: 0.2, glass: 0.5 });
    tu(S); const c = S.c, R = RNG(847);
    // brain coral domes, staghorn thickets and sea fans on the near reef, prisms catching the light among them
    for (let i = 0; i < 7; i++) { const f = R(), sd = R() * 1e6 | 0; wrapX(S, f * per, 3, x => { const R = RNG(sd); const y = -h(x) + 0.25, r = 0.6 + R() * 0.9, g = c.createRadialGradient(x - r * 0.35, y - r * 0.6, r * 0.1, x, y - r * 0.3, r); g.addColorStop(0, '#F0FEFF'); g.addColorStop(0.55, '#7CD4E6'); g.addColorStop(1, '#246E8C'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * 0.8, 0, Math.PI, TAU); c.fill();
      c.strokeStyle = 'rgba(16,80,100,.45)'; c.lineWidth = 0.05; for (let k = 1; k < 5; k++) { c.beginPath(); for (let m = 0; m <= 20; m++) { const t = Math.PI + m / 20 * Math.PI, rr = r * k / 5 * (1 + 0.12 * Math.sin(t * 7 + k)); const px2 = x + Math.cos(t) * rr, py2 = y + Math.sin(t) * rr * 0.8; if (m) c.lineTo(px2, py2); else c.moveTo(px2, py2); } c.stroke(); } }); }
    for (let i = 0; i < 6; i++) { const f = R(), sd = R() * 1e6 | 0; wrapX(S, f * per, 4, x => { const R = RNG(sd); const y = -h(x) + 0.3, hf = R(); c.strokeStyle = hf < 0.4 ? 'rgba(255,196,228,.8)' : hf < 0.7 ? 'rgba(214,196,255,.8)' : 'rgba(240,252,255,.8)'; c.lineCap = 'round'; c.lineWidth = 0.05; c.beginPath(); const fan = (px2, py2, a, L, d) => { const ex = px2 + Math.cos(a) * L, ey = py2 + Math.sin(a) * L; c.moveTo(px2, py2); c.lineTo(ex, ey); if (d > 0) { fan(ex, ey, a - 0.3 - R() * 0.2, L * 0.75, d - 1); fan(ex, ey, a + 0.3 + R() * 0.2, L * 0.75, d - 1); } }; fan(x, y, -Math.PI / 2, 0.6 + R() * 0.5, 5); c.stroke(); }); }
    c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const f = R(), hu = R(), sd = R() * 1e6 | 0; wrapX(S, f * per, 3, x => { const R = RNG(sd); const br = (px2, py2, a, L, d) => { const ex = px2 + Math.cos(a) * L, ey = py2 + Math.sin(a) * L; c.strokeStyle = 'rgba(20,50,90,.6)'; c.lineWidth = 0.32 * (d + 1.5) / 4.5; c.beginPath(); c.moveTo(px2, py2); c.lineTo(ex, ey); c.stroke(); c.strokeStyle = hu < 0.3 ? 'rgba(206,176,255,.95)' : hu < 0.6 ? 'rgba(255,170,212,.95)' : hu < 0.8 ? 'rgba(255,214,150,.95)' : 'rgba(150,236,250,.95)'; c.lineWidth = 0.22 * (d + 1.5) / 4.5; c.stroke(); if (d > 0) { const n = R() < 0.3 ? 3 : 2; for (let k = 0; k < n; k++) br(ex, ey, a + (k - (n - 1) / 2) * 0.55 + (R() - 0.5) * 0.25, L * (0.68 + 0.15 * R()), d - 1); } else blob(c, ex, ey, 0.22, '#FFFFFF', 0.6); };
      for (let k = 0; k < 3; k++) br(x + (k - 1) * 0.3, -h(x) + 0.35, -Math.PI / 2 + (k - 1) * 0.35, 0.7 + R() * 0.4, 3); }); }   // (staghorn thickets of glass coral)
    for (let i = 0; i < 6; i++) { const f = R(), sd = R() * 1e6 | 0; wrapX(S, f * per, 2, x => { const R = RNG(sd); const y = -h(x) - 0.05, L = 0.6 + R() * 0.6, w = 0.16 + R() * 0.1; c.fillStyle = 'rgba(190,240,255,.9)'; c.beginPath(); c.moveTo(x - w, y + 0.1); c.lineTo(x, y - L); c.lineTo(x + w, y + 0.1); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.moveTo(x - w * 0.2, y + 0.05); c.lineTo(x, y - L); c.lineTo(x + w * 0.5, y + 0.08); c.closePath(); c.fill(); for (let j = 0; j < 6; j++) { c.fillStyle = hueS(j / 6, 0.3); c.beginPath(); c.moveTo(x, y - L * 0.5); c.lineTo(x + 1.6, y - L * 0.5 + 0.9 + j * 0.12); c.lineTo(x + 1.6, y - L * 0.5 + 1.02 + j * 0.12); c.closePath(); c.fill(); } glint(c, x, y - L, 0.35, '#FFFFFF', 0.9); }); }
    waterline(S, 3.2, { tint: '#3AB0CC', tk: 0.4, ra: 0.55, refl: 2.4, foam: '#FFFFFF' }); finish(S, { haze: [-8, 0.02, 4, 0.2, '#7AD0E4'], rim: '#FFFFFF', rimW: 0.05, rimK: 0.6, grain: 4, glow: 200 }); }
  // the reefs' floating glass: a chunk of glass coral, prisms on it, coral hanging from it
  function fragGlass(S, v, F) { const c = S.c, R = RNG(F.seed + v * 31), w = F.w * (0.75 + 0.5 * R()); c.setTransform(S.D, 0, 0, S.D, S.ax * S.D, S.ay * S.D);
    const keel = F.h * (0.55 + 0.45 * R()), pts = [-w / 2, 0]; for (let i = 1; i <= 7; i++) { const u = i / 8; pts.push(-w / 2 + u * w, 0.3 + keel * Math.pow(Math.sin(u * Math.PI), 0.7) * (0.55 + 0.45 * R())); } pts.push(w / 2, 0);
    c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const x = (R() - 0.5) * w * 0.6, y0 = 0.3 + keel * 0.6 * (1 - Math.abs(x) * 2 / w), L = 0.6 + R() * 1; c.strokeStyle = 'rgba(16,80,100,.6)'; c.lineWidth = 0.14; c.beginPath(); c.moveTo(x, y0); c.lineTo(x + (R() - 0.5) * 0.4, y0 + L); c.stroke(); c.strokeStyle = 'rgba(160,232,246,.9)'; c.lineWidth = 0.09; c.stroke(); blob(c, x, y0 + L, 0.25, '#E8FFFF', 0.6); }
    { const g = c.createLinearGradient(0, 0, 0, keel); g.addColorStop(0, '#9CE6F2'); g.addColorStop(0.6, '#3E9EBA'); g.addColorStop(1, '#1A5E80'); poly(c, pts, g); }
    c.save(); c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.clip(); for (let i = 0; i < 4; i++) blob(c, (R() - 0.5) * w * 0.7, 0.4 + R() * keel * 0.6, 0.4 + R() * 0.5, R() < 0.3 ? '#D8C8FF' : '#E8FFFF', 0.45); for (let j = 0; j < 6; j++) { c.strokeStyle = hueS(j / 6, 0.22); c.lineWidth = 0.06; c.beginPath(); c.moveTo(-w * 0.4 + j * 0.07, 0.2); c.lineTo(-w * 0.1 + j * 0.07, keel); c.stroke(); } c.restore();
    c.fillStyle = '#E4FCFF'; c.beginPath(); c.moveTo(-w / 2, 0.02); c.quadraticCurveTo(0, -0.2, w / 2, 0.02); c.lineTo(w / 2 - 0.12, 0.16); c.lineTo(-w / 2 + 0.12, 0.16); c.closePath(); c.fill();
    const n = 2 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const x = (R() - 0.5) * w * 0.7, L = 0.5 + R() * 0.9, bw = 0.12 + R() * 0.08, tint = R(); c.fillStyle = tint < 0.3 ? '#D8CCFF' : tint < 0.45 ? '#FFD4EC' : '#C8F6FF'; c.beginPath(); c.moveTo(x - bw, 0); c.lineTo(x - bw * 0.6, -L); c.lineTo(x, -L - bw * 1.4); c.lineTo(x + bw * 0.6, -L); c.lineTo(x + bw, 0); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.moveTo(x - bw * 0.2, 0); c.lineTo(x - bw * 0.2, -L); c.lineTo(x, -L - bw * 1.4); c.lineTo(x + bw * 0.25, -L); c.lineTo(x + bw * 0.3, 0); c.closePath(); c.fill(); if (i === 0) glint(c, x, -L - bw * 1.4, 0.4, '#FFFFFF', 0.9); } }

  /* ======================= the Deep of the Fallen Colour ======================= */
  function depVeils(S) { const per = S.per, sd = 901, HO = [0, 0, 0];   // (curtains of the fallen colour hanging in the abyss's sky: broad folds, a bright hem, the hue drifting along them)
    px(S, (u, ly, out) => { const base = -9 - 9 * fb(u, 0.5, per, 0.05, sd, 3), ht = 8 + 8 * fb(u, 0.5, per, 0.04, sd + 2, 2), k = (base - ly) / ht; if (k < -0.3 || k > 1.25) return; const fold = Math.pow(fb(u, k * 0.4, per, 0.7, sd + 4, 3), 1.6) * 1.6, band = ss(0.36, 0.64, fb(u, 0.5, per, 0.05, sd + 6, 2)); if (band <= 0) return;
      const hem = 0.3 + 0.7 * Math.exp(-Math.max(0, k) * 3.5), fade = (1 - ss(0.25, 1.2, k)) * ss(-0.3, 0.08, k), a = clamp(fade * (0.25 + 0.75 * fold * fold) * hem * band * 0.55, 0, 1); hueAt(0.55 + 0.45 * fb(u, 0.5, per, 0.04, sd + 8, 2) + k * 0.08, HO);
      out[0] = lerp(HO[0], 255, 0.25 * hem); out[1] = lerp(HO[1], 255, 0.25 * hem); out[2] = lerp(HO[2], 255, 0.25 * hem); out[3] = a; }); }
  function depWell(S) { const c = S.c, o = S.w / 2; c.setTransform(S.D, 0, 0, S.D, 0, 0); blob(c, o, S.h * 0.55, S.w * 0.48, '#E04CFF', 0.22, 0.4); blob(c, o + 3, S.h * 0.55, S.w * 0.3, '#4CFFD8', 0.14, 0.4); blob(c, o - 2, S.h * 0.58, S.w * 0.14, '#FFE37A', 0.18, 0.5); }
  // a star whale (sprite, w x h tiles): a long dark body full of stars, its outline lit in a hue, fins and flukes, a trail of stardust
  function depWhale(S, v) { const c = S.c, R = RNG(931 + v * 17), w = S.w, h = S.h, cy = h * 0.5, hue = [4, 5, 3][v % 3]; c.setTransform(S.D, 0, 0, S.D, 0, 0); if (v % 2) { c.translate(w, 0); c.scale(-1, 1); }
    const body = () => { c.beginPath(); c.moveTo(w * 0.04, cy + h * 0.02); c.bezierCurveTo(w * 0.04, cy - h * 0.3, w * 0.22, cy - h * 0.4, w * 0.4, cy - h * 0.3); c.bezierCurveTo(w * 0.6, cy - h * 0.2, w * 0.74, cy - h * 0.08, w * 0.85, cy - h * 0.04);
      c.quadraticCurveTo(w * 0.9, cy - h * 0.2, w * 0.97, cy - h * 0.34); c.quadraticCurveTo(w * 0.95, cy - h * 0.1, w * 0.9, cy + h * 0.0); c.quadraticCurveTo(w * 0.95, cy + h * 0.12, w * 0.98, cy + h * 0.3); c.quadraticCurveTo(w * 0.9, cy + h * 0.16, w * 0.85, cy + h * 0.05);
      c.bezierCurveTo(w * 0.72, cy + h * 0.1, w * 0.56, cy + h * 0.24, w * 0.38, cy + h * 0.26); c.bezierCurveTo(w * 0.2, cy + h * 0.27, w * 0.04, cy + h * 0.2, w * 0.04, cy + h * 0.02); c.closePath(); };
    for (let i = 0; i < 40; i++) { const x = w * (0.6 + R() * 0.45), y = cy + (R() - 0.5) * h * 0.6; c.fillStyle = hueS(hue / 6 + R() * 0.1, 0.25 + R() * 0.4); c.beginPath(); c.arc(x + w * 0.1, y, 0.03 + R() * 0.05, 0, TAU); c.fill(); }   // (stardust trailing off its flukes)
    { const g = c.createLinearGradient(0, cy - h * 0.36, 0, cy + h * 0.26); g.addColorStop(0, '#1C1848'); g.addColorStop(0.6, '#0C0A26'); g.addColorStop(1, '#070616'); body(); c.fillStyle = g; c.fill(); }
    c.save(); body(); c.clip(); blob(c, w * 0.45, cy - h * 0.05, w * 0.32, hueH(hue / 6), 0.22, 0.45); blob(c, w * 0.3, cy + h * 0.05, w * 0.18, hueH(hue / 6 + 0.3), 0.15, 0.5); for (let i = 0; i < 170; i++) { const x = w * (0.05 + R() * 0.9), y = cy + (R() - 0.5) * h * 0.6, b = R(); c.fillStyle = b > 0.92 ? '#FFFFFF' : hueS(hue / 6 + (R() - 0.5) * 0.2, 0.5 + 0.4 * R(), '#FFFFFF', 0.5); c.beginPath(); c.arc(x, y, b > 0.92 ? 0.07 : 0.03, 0, TAU); c.fill(); }
      c.strokeStyle = hueS(hue / 6, 0.3, '#FFFFFF', 0.4); c.lineWidth = 0.025; c.beginPath(); for (let i = 0; i < 6; i++) { const x = w * (0.15 + i * 0.1), y = cy + (R() - 0.5) * h * 0.25; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
      for (let i = 0; i < 7; i++) { c.strokeStyle = 'rgba(160,150,255,.16)'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(w * (0.12 + i * 0.035), cy + h * 0.06); c.quadraticCurveTo(w * 0.3, cy + h * 0.2, w * (0.45 + i * 0.02), cy + h * 0.18); c.stroke(); } c.restore();   // (the throat's grooves)
    body(); c.strokeStyle = hueS(hue / 6, 0.1); c.lineWidth = 0.28; c.stroke(); c.strokeStyle = hueS(hue / 6, 0.45, '#FFFFFF', 0.35); c.lineWidth = 0.035; c.stroke(); c.save(); body(); c.clip(); const gb = c.createLinearGradient(0, cy - h * 0.3, 0, cy + h * 0.3); gb.addColorStop(0, 'rgba(255,255,255,0)'); gb.addColorStop(0.75, 'rgba(255,255,255,0)'); gb.addColorStop(1, hueS(hue / 6, 0.22, '#FFFFFF', 0.5)); c.fillStyle = gb; c.fillRect(0, 0, w, h); c.restore();
    c.fillStyle = '#100E30'; c.beginPath(); c.moveTo(w * 0.3, cy + h * 0.14); c.quadraticCurveTo(w * 0.34, cy + h * 0.42, w * 0.46, cy + h * 0.46); c.quadraticCurveTo(w * 0.4, cy + h * 0.3, w * 0.4, cy + h * 0.2); c.closePath(); c.fill(); c.strokeStyle = hueS(hue / 6, 0.7, '#FFFFFF', 0.3); c.lineWidth = 0.05; c.stroke();
    blob(c, w * 0.16, cy - h * 0.02, 0.5, '#FFFFFF', 0.5); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w * 0.16, cy - h * 0.02, 0.08, 0, TAU); c.fill(); }
  // a jellyfish of the deep (sprite): a glowing bell, its scalloped hem, frilled arms and long trailing threads
  function depJelly(S, v) { const c = S.c, R = RNG(951 + v * 13), w = S.w, h = S.h, cx = w / 2, by = h * 0.27, bw = w * 0.34, hue = [5, 0, 4, 3][v % 4]; c.setTransform(S.D, 0, 0, S.D, 0, 0);
    c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x0 = cx + (i - 4) * bw * 0.2, L = h * (0.45 + R() * 0.3), sw = (R() - 0.5) * 0.8; c.strokeStyle = hueS(hue / 6 + i * 0.02, 0.45); c.lineWidth = 0.04; c.beginPath(); c.moveTo(x0, by + 0.2); c.bezierCurveTo(x0 + sw, by + L * 0.35, x0 - sw, by + L * 0.7, x0 + sw * 0.4, by + L); c.stroke(); }
    for (let i = 0; i < 4; i++) { const x0 = cx + (i - 1.5) * bw * 0.25, L = h * (0.3 + R() * 0.15); c.strokeStyle = hueS(hue / 6, 0.6, '#FFFFFF', 0.3); c.lineWidth = 0.14; c.beginPath(); c.moveTo(x0, by + 0.1); c.bezierCurveTo(x0 + 0.3, by + L * 0.3, x0 - 0.3, by + L * 0.6, x0 + 0.1, by + L); c.stroke(); }
    blob(c, cx, by, bw * 1.3, hueH(hue / 6), 0.32);
    { const g = c.createRadialGradient(cx, by - bw * 0.3, bw * 0.1, cx, by, bw * 1.1); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.45, hueS(hue / 6, 0.7)); g.addColorStop(1, hueS(hue / 6, 0.25)); c.fillStyle = g; c.beginPath(); c.moveTo(cx - bw, by + 0.15); c.bezierCurveTo(cx - bw, by - bw * 1.25, cx + bw, by - bw * 1.25, cx + bw, by + 0.15); for (let i = 6; i >= 0; i--) c.quadraticCurveTo(cx - bw + (i + 0.5) * bw / 3.5, by + 0.4, cx - bw + i * bw / 3.5, by + 0.15); c.closePath(); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.05; c.beginPath(); c.arc(cx, by - bw * 0.05, bw * 0.6, Math.PI * 1.15, Math.PI * 1.6); c.stroke(); }
  function depGardens(S) { const per = S.per, h = u => -0.6 + 1.4 * fb(u, 0.5, per, 0.06, 961, 3) + 1.8 * Math.pow(rid(u, per, 0.05, 963, 3), 2);
    massPx(S, h, { sh: '#05040E', mid: '#0E0C24', lit: '#2A2050', rim: '#7A5AC0', seed: 965, facet: 0.8, ff: 0.3, gamma: 1.3, strK: 0.3, rimK: 0.5, fade: S.dn });
    tu(S); const c = S.c, R = RNG(967);   // (gardens of living light on the far floor: glowing groves and fields of little lights, each its colour)
    for (let i = 0; i < 44; i++) { const u = R() * per, hu = R(), sd = R() * 1e6 | 0; wrapX(S, u, 7, x => { const R = RNG(sd); const y = -h(x) + 0.3 + R() * 1.6, r = 0.8 + R() * 2.2; blob(c, x, y, r * 1.8, hueH(hu), 0.22, 0.5);
      for (let k = 0; k < 30; k++) { const an = R() * TAU, rd = r * Math.sqrt(R()), px2 = x + Math.cos(an) * rd, py2 = y + Math.sin(an) * rd * 0.3; c.fillStyle = hueS(hu + (R() - 0.5) * 0.12, 0.5 + 0.5 * R(), '#FFFFFF', R() * 0.4); c.beginPath(); c.arc(px2, py2, 0.03 + 0.04 * R(), 0, TAU); c.fill(); }   // (a field of little lights)
      for (let k = 0; k < 4; k++) { const px2 = x + (R() - 0.5) * r * 1.4, L = 0.3 + R() * 0.7, bx = px2 + (R() - 0.5) * 0.8, by = y - L, cr = 0.12 + R() * 0.22; c.strokeStyle = hueS(hu, 0.45); c.lineWidth = 0.05; c.beginPath(); c.moveTo(px2, y + 0.1); c.quadraticCurveTo(px2 + (bx - px2) * 0.1, y - L * 0.6, bx, by); c.stroke();   // (blooms on curling stalks: a glowing cap, its frill)
        blob(c, bx, by, cr * 3, hueH(hu), 0.3); c.fillStyle = hueS(hu, 0.9, '#FFFFFF', 0.25); c.beginPath(); c.ellipse(bx, by, cr, cr * 0.6, 0, Math.PI, TAU); c.fill(); c.strokeStyle = hueS(hu, 0.7, '#FFFFFF', 0.5); c.lineWidth = 0.03; c.beginPath(); for (let m = 0; m < 5; m++) { const fx = bx - cr + m * cr * 0.5; c.moveTo(fx, by); c.lineTo(fx + 0.02, by + cr * 0.6); } c.stroke(); } }); }
    finish(S, { haze: [-3, 0.3, 4, 0.1, '#1A1040'], grain: 3, glow: 120 }); }
  function depShards(S) { const per = S.per, OC = [[0.08, 7, 1.0], [0.16, 4, 0.8], [0.3, 10, 1.3], [0.44, 5.5, 0.9], [0.58, 8.5, 1.1], [0.7, 3.5, 0.8], [0.82, 9.5, 1.2], [0.92, 5, 0.9]], pk = peaks(OC, per);
    const h = u => -6 + Math.max(0, 3.4 + pk(u) * (1 + 0.25 * (fb(u, 0.5, per, 2.2, 973, 2) - 0.5)));
    massPx(S, h, { sh: '#05040E', mid: '#120F2E', lit: '#3A2E6A', rim: '#B07CFF', seed: 975, facet: 1.6, ff: 0.8, gamma: 1.3, strK: 0.2, rimK: 0.9, fade: S.dn });
    tu(S); const c = S.c, R = RNG(977);   // (the fallen colour run in veins down the shards, a glow where it pools at their feet)
    for (let i = 0; i < OC.length; i++) { const [f, H0] = OC[i], hu = R(); wrapX(S, f * per, 3, x => { let y = -h(x) + 0.4, xx = x; c.strokeStyle = hueS(hu, 0.85); c.lineWidth = 0.06; c.beginPath(); c.moveTo(xx, y); for (let k = 0; k < 8; k++) { xx += (R() - 0.5) * 0.5; y += H0 * 0.11; c.lineTo(xx, y); } c.stroke(); blob(c, xx, y + 0.4, 1.6, '#E04CFF', 0.2, 0.4); }); }
    finish(S, { haze: [-10, 0.15, 3, 0.35, '#1A1040'], rim: '#C9A6FF', rimW: 0.05, rimK: 0.4, grain: 3, glow: 150 }); }
  function fragDeep(S, v, F) { const c = S.c, R = RNG(F.seed + v * 31), w = F.w * (0.75 + 0.5 * R()); c.setTransform(S.D, 0, 0, S.D, S.ax * S.D, S.ay * S.D);
    const keel = F.h * (0.55 + 0.45 * R()), pts = [-w / 2, 0]; for (let i = 1; i <= 9; i++) { const u = i / 10; pts.push(-w / 2 + u * w, 0.3 + keel * Math.pow(Math.sin(u * Math.PI), 0.9) * (0.5 + 0.5 * R()) + (i % 2 ? 0.35 * R() : 0)); } pts.push(w / 2, 0);
    c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = (R() - 0.5) * w * 0.7, y0 = 0.3 + keel * 0.5 * (1 - Math.abs(x) * 2 / w), L = 1 + R() * 2, hu = R(), sw = (R() - 0.5) * 0.6; c.strokeStyle = hueS(hu, 0.7); c.lineWidth = 0.05; c.beginPath(); c.moveTo(x, y0); c.bezierCurveTo(x + sw, y0 + L * 0.3, x - sw, y0 + L * 0.7, x + sw * 0.3, y0 + L); c.stroke(); blob(c, x + sw * 0.3, y0 + L, 0.3, '#FFFFFF', 0.5); }
    { const g = c.createLinearGradient(0, 0, 0, keel); g.addColorStop(0, '#2A2652'); g.addColorStop(0.5, '#141230'); g.addColorStop(1, '#08071A'); poly(c, pts, g); }
    c.save(); c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.clip(); for (let i = 0; i < 3; i++) { let x = (R() - 0.5) * w * 0.6, y = 0.2; const hu = R(); c.strokeStyle = hueS(hu, 0.9); c.lineWidth = 0.06; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 0.4; y += keel * 0.16; c.lineTo(x, y); } c.stroke(); } for (let i = 0; i < 18; i++) { c.fillStyle = R() < 0.5 ? 'rgba(110,255,226,.9)' : 'rgba(236,120,255,.9)'; c.fillRect((R() - 0.5) * w * 0.8, 0.3 + R() * keel * 0.7, 0.06, 0.06); } c.restore();
    c.fillStyle = '#3A3466'; c.beginPath(); c.moveTo(-w / 2, 0.02); c.quadraticCurveTo(0, -0.18, w / 2, 0.02); c.lineTo(w / 2 - 0.1, 0.14); c.lineTo(-w / 2 + 0.1, 0.14); c.closePath(); c.fill(); for (let i = 0; i < 5; i++) { const x = (R() - 0.5) * w * 0.8, hu = R(); blob(c, x, -0.05, 0.3, '#B07CFF', 0.35); c.fillStyle = hueS(hu, 1, '#FFFFFF', 0.3); c.beginPath(); c.arc(x, -0.06, 0.06, 0, TAU); c.fill(); } }
  function fragPic(S, v, F) { if (F.kind === 'glass') return fragGlass(S, v, F); if (F.kind === 'deep') return fragDeep(S, v, F); return fragRock(S, v, F); }

  /* ======================= the three lands ======================= */
  // layer kinds: 'strip' (wrapping, per tiles, up/dn tiles over/under its horizon), 'spr' (a sprite set at places along a period:
  // [x from the stage's middle, y from the horizon, scale, variant]), 'stars', 'frag' (the floating pieces), 'motes', 'fall' (streaks
  // of colour falling, world-anchored in cells). p: slide; q: density weight; drift: tiles a second; lite: left out under lowFx.
  const LAND2 = {
    greyshore: { per: 96, ya: 1.0, top: '#6C6C78', bot: '#4A4A54',
      sky: [[-36, '#6C6C78'], [-26, '#7E7E8A'], [-16, '#9A9AA6'], [-8, '#B8B8C2'], [-3, '#D2D2D8'], [-0.4, '#E4E4E8'], [0.6, '#D0D0D6'], [3, '#A8A8B2'], [8, '#84848E'], [16, '#62626C'], [26, '#4A4A54']],
      layers: [
        { id: 'high', k: 'strip', p: 0.02, per: 140, up: 32, dn: 0, q: 0.34, drift: 0.04, paint: gryHigh },
        { id: 'sun', k: 'spr', p: 0.03, per: 170, q: 0.45, w: 18, h: 18, places: [[12, -11.5, 1]], paint: grySun },
        { id: 'beams', k: 'spr', p: 0.03, per: 170, q: 0.22, w: 34, h: 26, places: [[12, -7, 1]], paint: gryBeams, pulse: 0.25, lite: 1 },
        { id: 'bows', k: 'spr', p: 0.04, per: 150, q: 0.32, w: 44, h: 22, places: [[-9, 0.4, 0.9], [62, 0.4, 0.7]], paint: gryBows },
        { id: 'glit', k: 'spr', p: 0.035, per: 170, q: 0.4, w: 8, h: 10, places: [[12, 4.6, 1]], paint: gryGlit, pulse: 0.3 },
        { id: 'low', k: 'strip', p: 0.045, per: 120, up: 9, dn: 0.6, q: 0.3, drift: 0.06, paint: gryLow, lite: 1 },
        { id: 'gulls', k: 'spr', p: 0.08, per: 90, q: 0.9, w: 8, h: 4, places: [[-12, -11, 1], [20, -15, 0.75], [38, -8, 0.6]], drift: 0.3, bob: 0.35, paint: gryGulls, lite: 1 },
        { id: 'heads', k: 'strip', p: 0.05, per: 120, up: 5.5, dn: 1.3, q: 0.42, paint: gryHeads },
        { id: 'seaF', k: 'strip', p: 0.06, per: 110, up: 0.4, dn: 6, q: 0.4, drift: 0.05, paint: grySeaF },
        { id: 'stacks', k: 'strip', p: 0.1, per: 100, up: 10, dn: 2.2, q: 0.66, c0: 0.2, paint: gryStacks },
        { id: 'mistM', k: 'strip', p: 0.13, per: 100, up: 6, dn: 3, q: 0.3, drift: 0.07, paint: S => mistBands(S, '#C4C4CC', '#F0F0F4', 30, 781), lite: 1 },
        { id: 'seaN', k: 'strip', p: 0.2, per: 84, up: 0.4, dn: 9, q: 0.42, drift: 0.12, ly: 3.2, paint: grySeaN },
        { id: 'rocks', k: 'strip', p: 0.24, per: 84, up: 9.5, dn: 6.5, q: 0.92, c0: 0.6, paint: gryRocks },
        { id: 'fogN', k: 'strip', p: 0.32, per: 72, up: 3.5, dn: 8, q: 0.5, drift: 0.12, paint: S => { cloudPx(S, { lit: '#F0F0F4', mid: '#B6B6C0', sh: '#7A7A86', ly0: 5.6, r: 2.4, rows: 3, gap: 1.5, seed: 791, fadeL: 3.5, flat: 0.4, alpha: 0.85, haze: [4, 0, 12, 0.35, '#5E5E68'] }); } },
        { id: 'under', k: 'under', p: 0.32, ly0: 7.4, cols: [[0, '#8A8A94', 0], [1.2, '#7A7A84', 0.9], [3, '#6A6A74'], [8, '#585862'], [16, '#4E4E58'], [26, '#4A4A54']] },
        { id: 'frag', k: 'frag', per: 88, bands: [[0.36, 0.6, 0], [0.5, 0.85, 1], [0.66, 1.1, 1]], n: [4, 3, 3], ly: [-13, 9], F: { kind: 'rock', seed: 5, w: 4.2, h: 2.4, body: '#8A8A94', bodyD: '#5A5A64', strata: '#A8A6A0', top: '#C8C6C0', topD: '#8E8C88' }, far: '#B4B4BE', farK: 0.5, rim: '#F0F0F4' },
        { id: 'motes', k: 'motes', col: '#F4F4F8', n: 30, p: 0.55, rise: -0.08 } ] },
    prismreef: { per: 96, ya: 1.0, top: '#2E9CC4', bot: '#0A4A78',
      sky: [[-36, '#2E9CC4'], [-26, '#4AB4D6'], [-16, '#78CEE4'], [-8, '#AEE6F2'], [-3, '#D8F6FA'], [-0.4, '#F2FFFF'], [0.6, '#C8F4FA'], [3, '#7CD6E8'], [8, '#3CAED0'], [16, '#1A7CAA'], [26, '#0A4A78']],
      layers: [
        { id: 'sheen', k: 'strip', p: 0.02, per: 130, up: 34, dn: 0, q: 0.34, drift: 0.05, paint: prsSheen },
        { id: 'rays', k: 'spr', p: 0.03, per: 150, q: 0.26, w: 60, h: 34, places: [[-10, -19, 1], [60, -19, 0.9]], paint: prsRays, lite: 1 },
        { id: 'bows', k: 'spr', p: 0.04, per: 140, q: 0.32, w: 44, h: 22, places: [[-30, 0.4, 1], [36, 0.4, 0.8]], paint: prsBows },
        { id: 'prisms', k: 'spr', p: 0.045, per: 120, q: 0.4, w: 26, h: 22, places: [[6, -3.5, 1], [-44, -2.5, 0.65]], bob: 0.3, paint: prsPrisms },
        { id: 'towersF', k: 'strip', p: 0.05, per: 120, up: 16, dn: 1.6, q: 0.46, paint: prsTowersF },
        { id: 'seaF', k: 'strip', p: 0.06, per: 110, up: 0.4, dn: 6, q: 0.4, drift: 0.06, paint: prsSeaF },
        { id: 'towersM', k: 'strip', p: 0.11, per: 96, up: 14, dn: 2.4, q: 0.68, c0: 0.3, paint: prsTowersM },
        { id: 'mistM', k: 'strip', p: 0.14, per: 100, up: 6, dn: 3, q: 0.3, drift: 0.07, paint: S => mistBands(S, '#A8E8F4', '#FFFFFF', 28, 881), lite: 1 },
        { id: 'seaN', k: 'strip', p: 0.2, per: 84, up: 0.4, dn: 9, q: 0.42, drift: 0.12, ly: 3.2, paint: prsSeaN },
        { id: 'reef', k: 'strip', p: 0.24, per: 80, up: 9.5, dn: 6, q: 0.92, c0: 0.55, paint: prsReefN },
        { id: 'mistN', k: 'strip', p: 0.32, per: 72, up: 3.5, dn: 8, q: 0.5, drift: 0.12, paint: S => { cloudPx(S, { lit: '#FFFFFF', mid: '#A6E4F0', sh: '#4CA8C8', ly0: 5.6, r: 2.2, rows: 3, gap: 1.5, seed: 891, fadeL: 3.5, flat: 0.4, alpha: 0.7, sun: -1, haze: [4, 0, 12, 0.35, '#1E7CA8'] }); }, lite: 1 },
        { id: 'under', k: 'under', p: 0.32, ly0: 7.4, cols: [[0, '#3CB0D0', 0], [1.2, '#2E9CC4', 0.9], [3, '#2286B4'], [8, '#166AA0'], [16, '#0E5688'], [26, '#0A4A78']] },
        { id: 'frag', k: 'frag', per: 84, bands: [[0.36, 0.55, 0], [0.5, 0.8, 1], [0.66, 1.0, 1]], n: [4, 3, 3], ly: [-14, 9], F: { kind: 'glass', seed: 9, w: 3.8, h: 2.2 }, far: '#B4ECF6', farK: 0.45, rim: '#FFFFFF' },
        { id: 'motes', k: 'motes', col: '#FFFFFF', n: 34, p: 0.55, rise: 0.25 } ] },
    huedeep: { per: 96, ya: 1.0, top: '#020208', bot: '#03030C',
      sky: [[-36, '#020208'], [-26, '#040414'], [-16, '#08081E'], [-8, '#100C2C'], [-3, '#1C1240'], [-0.4, '#2A1652'], [0.6, '#1E1040'], [3, '#120C2C'], [8, '#0A081E'], [16, '#060512'], [26, '#03030C']],
      layers: [
        { id: 'stars', k: 'stars' },
        { id: 'veils', k: 'strip', p: 0.02, per: 140, up: 34, dn: 0, q: 0.34, drift: 0.1, paint: depVeils, alpha: 0.9 },
        { id: 'well', k: 'spr', p: 0.035, per: 120, q: 0.24, w: 50, h: 18, places: [[6, 1, 1]], pulse: 0.3, paint: depWell },
        { id: 'whaleF', k: 'spr', p: 0.05, per: 130, q: 0.7, w: 18, h: 7, places: [[-34, -12, 0.75, 0], [30, -6, 0.6, 1]], drift: 0.22, bob: 0.4, paint: depWhale },
        { id: 'fallF', k: 'fall', p: 0.06, cell: 5, dens: 0.32, len: 3, sp: 1.4, a: 0.45, seed: 11, lite: 1 },
        { id: 'gardens', k: 'strip', p: 0.07, per: 110, up: 4.5, dn: 5, q: 0.42, paint: depGardens },
        { id: 'jellyF', k: 'spr', p: 0.09, per: 90, q: 0.8, w: 5, h: 9, places: [[-20, -9, 0.6, 0], [-6, -14, 0.5, 1], [14, -7, 0.65, 2], [32, -12, 0.5, 3]], bob: 0.6, paint: depJelly, lite: 1 },
        { id: 'shards', k: 'strip', p: 0.12, per: 96, up: 11, dn: 5, q: 0.68, c0: 0.4, paint: depShards },
        { id: 'whaleN', k: 'spr', p: 0.17, per: 160, q: 1.1, w: 18, h: 7, places: [[12, -10, 1.35, 2]], drift: 0.3, bob: 0.5, paint: depWhale },
        { id: 'jellyN', k: 'spr', p: 0.22, per: 80, q: 1.0, w: 5, h: 9, places: [[-26, -6, 1.0, 1], [8, -11, 0.9, 3], [30, -4, 1.1, 0]], bob: 0.8, paint: depJelly },
        { id: 'fallN', k: 'fall', p: 0.3, cell: 5, dens: 0.22, len: 5, sp: 2.2, a: 0.6, seed: 13 },
        { id: 'hazeN', k: 'strip', p: 0.32, per: 72, up: 3.5, dn: 8, q: 0.5, drift: 0.1, paint: S => { cloudPx(S, { lit: '#5A3E9A', mid: '#22184A', sh: '#0A0820', ly0: 5.6, r: 2.4, rows: 2, gap: 1.6, seed: 991, fadeL: 3.5, flat: 0.35, alpha: 0.8, haze: [4, 0, 12, 0.35, '#08061A'] }); } },
        { id: 'under', k: 'under', p: 0.32, ly0: 7.4, cols: [[0, '#1A1040', 0], [1.2, '#150E36', 0.9], [3, '#100A2C'], [8, '#0A0820'], [16, '#060514'], [26, '#03030C']] },
        { id: 'frag', k: 'frag', per: 84, bands: [[0.36, 0.55, 0], [0.5, 0.8, 1], [0.66, 1.0, 1]], n: [4, 3, 3], ly: [-14, 9], F: { kind: 'deep', seed: 13, w: 3.8, h: 2.4 }, far: '#140E34', farK: 0.5, rim: '#C9A6FF' },
        { id: 'motes', k: 'motes', col: '#E0A0FF', n: 36, p: 0.55, rise: 0.12, hue: 1 } ] } };

  /* ======================= the pictures (baked once per density; one density kept per land) ======================= */
  const CACHE = new Map(), CUR = {}, LADDER = [6, 8, 10, 12, 14, 16, 18, 20, 22];
  const BUDGET = () => lowFx() ? 0.5e6 : 1.5e6;
  const areaOf = L => { let a = 0; for (const Y of L.layers) { if (lowFx() && Y.lite) continue; const q = Y.q || 1; if (Y.k === 'strip') a += Y.per * (Y.up + Y.dn) * q * q; else if (Y.k === 'spr') a += Y.w * Y.h * q * q * new Set(variants(Y, lowFx())).size;
    else if (Y.k === 'frag') { const F = Y.F, w = F.kind === 'shard' ? F.w * 2.2 : F.w * 1.7, h = F.h * 1.9 + 3; a += w * h * (lowFx() ? 3 * 0.81 : 4 * (0.81 + 0.3)); } else if (Y.k === 'fall') a += 0.4 * Y.len * 6; } return a; };
  function dens(land, Tk) { const L = LAND2[land], cap = Math.sqrt(BUDGET() / Math.max(1, areaOf(L))), want = Math.min(cap, Tk * 0.62); let D = LADDER[0]; for (const q of LADDER) if (q <= want) D = q; return D; }
  const kOf = (land, id, D, v) => `${land}|${id}|${v || 0}|${D}`;
  function free(land) { for (const [k, s] of CACHE) if (k.startsWith(land + '|')) { if (s && s.cv) s.cv.width = s.cv.height = 1; CACHE.delete(k); STATS.freed++; } }
  function bakeOne(land, Y, D, v) { const key = kOf(land, Y.id, D, v); let s = CACHE.get(key); if (s) return s; const t0 = now(); RLIVE.length = 0;
    try { const q = Y.q || 1, d = Math.max(3, Math.round(D * q));
      if (Y.k === 'strip') { s = strip(Y.per, Y.up, Y.dn, d); Y.paint(s); s.c = null; }
      else if (Y.k === 'spr') { const cv = mkc(Y.w * d, Y.h * d); s = { cv, c: cv.getContext('2d'), D: d, w: Y.w, h: Y.h, W: cv.width, H: cv.height, per: Y.w, up: 0, dn: Y.h }; Y.paint(s, v); if (Y.tint) { const c = s.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = rgba(LAND2[land].sky[4][1], Y.tint); c.fillRect(0, 0, s.W, s.H); c.globalCompositeOperation = 'source-over'; } s.c = null; }
      else if (Y.k === 'frag') { const F = Y.F, far = v >= 100, vv = v % 100, w = F.kind === 'shard' ? F.w * 2.2 : F.w * 1.7, h = F.h * 1.9 + 3, dd = Math.max(3, Math.round(D * (far ? 0.55 : 0.9))), cv = mkc(w * dd, h * dd);
        s = { cv, c: cv.getContext('2d'), D: dd, ax: w / 2, ay: F.kind === 'shard' ? h * 0.6 : 3, W: cv.width, H: cv.height, per: w, up: F.kind === 'shard' ? h * 0.6 : 3, dn: h - (F.kind === 'shard' ? h * 0.6 : 3) }; fragPic(s, vv, F);
        s.c.setTransform(1, 0, 0, 1, 0, 0); finish(s, { rim: Y.rim, rimW: 0.06, rimK: 0.55, grain: 5, haze: far ? [-9, Y.farK, 9, Y.farK + 0.1, Y.far] : [-9, 0.06, 9, 0.18, Y.far] }); s.c = null; }
      else if (Y.k === 'stars') { const S = Math.round(clamp(D * 16, 160, 288)), out = []; for (let j = 0; j < 2; j++) { const sz = j ? Math.round(S * 0.71) : S, cv = mkc(sz, sz), c = cv.getContext('2d'), R = RNG(31 + j * 7);
          for (let i = 0; i < (j ? 70 : 150); i++) { const x = R() * sz, y = R() * sz, b = R(), r = b > 0.97 ? 1.6 : b > 0.85 ? 1.05 : 0.6, col = R() < 0.25 ? '201,197,236' : R() < 0.12 ? '240,226,196' : '255,255,255', a = (j ? 0.35 : 0.5) + R() * 0.5;
            if (b > 0.97) { blob(c, x, y, 5, '#C9C5EC', 0.25); c.fillStyle = `rgba(${col},${(a * 0.5).toFixed(2)})`; c.fillRect(x - 3.5, y - 0.3, 7, 0.6); c.fillRect(x - 0.3, y - 3.5, 0.6, 7); }
            c.fillStyle = `rgba(${col},${a.toFixed(2)})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } out.push(cv); } s = { cv: out[0], cv2: out[1] }; }
      else if (Y.k === 'fall') { const cv = mkc(Math.max(3, Math.round(0.4 * d)), Math.round(Y.len * d)), c = cv.getContext('2d'), W2 = cv.width, H2 = cv.height, col = HUE[v % 6], g = c.createLinearGradient(0, 0, 0, H2);   // (a streak of colour: a thin tail, a bright head)
        g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.75, rgba(col, 0.55)); g.addColorStop(0.97, rgba(mix(col, '#FFFFFF', 0.6), 0.95)); g.addColorStop(1, rgba('#FFFFFF', 0)); c.fillStyle = g; c.fillRect(W2 * 0.3, 0, W2 * 0.4, H2); const g2 = c.createLinearGradient(0, 0, 0, H2); g2.addColorStop(0, rgba(col, 0)); g2.addColorStop(1, rgba(col, 0.2)); c.fillStyle = g2; c.fillRect(0, H2 * 0.4, W2, H2 * 0.6); s = { cv, D: d }; }
      else if (Y.k === 'motes') { const cv = mkc(24, 24), c = cv.getContext('2d'); blob(c, 12, 12, 12, Y.col, 0.55); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(12, 12, 1.4, 0, TAU); c.fill(); s = { cv }; } }
    catch (e) { if (typeof console !== 'undefined') console.warn('COL_SKY2 bake', land, Y.id, e && e.message); s = { cv: mkc(1, 1), bad: 1 }; }
    CACHE.set(key, s); STATS.painted++; const ms = now() - t0; STATS.paintMs += ms; STATS.last[land + '|' + Y.id + '|' + (v || 0)] = Math.round(ms); return s; }
  const variants = (Y, lf) => Y.k === 'frag' ? (lf ? [0, 1, 2] : [0, 1, 2, 3, 100, 101, 102, 103]) : Y.k === 'spr' ? [...new Set(Y.places.map(q => q[3] || 0))] : Y.k === 'fall' ? [0, 1, 2, 3, 4, 5] : [0];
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
  const SKYK = {}, UNDK = {};
  function underPic(land, Y) { const k = land + Y.id; if (UNDK[k]) return UNDK[k]; const n = 128, cv = mkc(2, n), c = cv.getContext('2d'), e = Y.cols[Y.cols.length - 1][0], g = c.createLinearGradient(0, 0, 0, n); for (const [ly, col, a] of Y.cols) g.addColorStop(ly / e, rgba(col, a == null ? 1 : a)); c.fillStyle = g; c.fillRect(0, 0, 2, n); return (UNDK[k] = cv); }
  function skyPic(land) { if (SKYK[land]) return SKYK[land]; const L = LAND2[land], a = L.sky[0][0], b = L.sky[L.sky.length - 1][0], n = 256, cv = mkc(2, n), c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, n); for (const [ly, col] of L.sky) g.addColorStop((ly - a) / (b - a), col); c.fillStyle = g; c.fillRect(0, 0, 2, n); return (SKYK[land] = { cv, a, b }); }
  let G_land = '', G_D = 0, G_budget = 0;   // (the frame's getter state: a picture not painted yet is painted now, two a frame at most)
  function get(Y, v) { const s = CACHE.get(kOf(G_land, Y.id, G_D, v)); if (s) return s.bad ? null : s; if (G_budget-- <= 0) { STATS.pending++; return null; } const r = bakeOne(G_land, Y, G_D, v); return r.bad ? null : r; }
  // draw the land's far view: V { W, H, T, sx, sy, t, land, top, bot, k }; o.still: a cached arena sky (bake everything now)
  function draw(c, V, o) { o = o || {}; const L = LAND2[V.land]; if (!L) return false; STATS.frames++;
    const W = V.W, H = V.H, T = V.T, Tk = T * (V.k || 1), lf = lowFx(), still = !!o.still || stillFx(), t = still ? 0 : V.t || 0, camY = (H / 2 - V.sy(0)) / T, camX = (W / 2 - V.sx(0)) / T - (V.xa != null ? V.xa : (W / 2 - V.sx(0)) / T);   // (x: from the stage's middle, so the set pieces stand there)
    const D = dens(V.land, Tk); if (CUR[V.land] !== D) { free(V.land); CUR[V.land] = D; }
    G_land = V.land; G_D = D; G_budget = o.still || o.warm || (HAS_W && window.__CSKY2_ALL === 1) ? 1e9 : 2;   /* (__CSKY2_ALL: previews paint every picture at once) */
    const Ya = (V.top + V.bot) / 2 + (L.ya || 0), dyw = Ya - camY, hz = p => H * 0.56 + sbound(dyw * T * p * 0.85, H * 0.44);
    { const sp = skyPic(V.land), Y0 = hz(0.04) + sp.a * T, Hs = (sp.b - sp.a) * T; c.fillStyle = L.top; if (Y0 > 0) c.fillRect(0, 0, W, Math.ceil(Y0) + 1); c.fillStyle = L.bot; if (Y0 + Hs < H) c.fillRect(0, Math.floor(Y0 + Hs) - 1, W, H - Y0 - Hs + 2); blit(c, sp.cv, 0, Y0, W, Hs, W, H); }
    for (const Y of L.layers) { if (lf && Y.lite) continue; const d0 = STATS.draws;
      if (Y.k === 'strip') { const s = get(Y, 0); if (!s) continue; const p = Y.p, wp = Y.per * T, Hp = (Y.up + Y.dn) * T, y0 = hz(p) + ((Y.ly || 0) - Y.up) * T; if (y0 > H || y0 + Hp < 0) continue; const dr = (Y.drift || 0) * t * T;
        if (Y.alpha) c.globalAlpha = Y.alpha; for (let x = md(W / 2 - (Y.c0 || 0) * wp - camX * T * p + dr, wp) - wp; x < W; x += wp) if (x + wp > 0) blitS(c, s, x, y0, wp, Hp, W, H); if (Y.alpha) c.globalAlpha = 1; }
      else if (Y.k === 'spr') { const p = Y.p, wp = Y.per * T, hzp = hz(p); 
        for (let i = 0; i < Y.places.length; i++) { const pl = Y.places[i], s = get(Y, pl[3] || 0); if (!s) continue; const sc = pl[2] || 1, w = Y.w * T * sc, h = Y.h * T * sc, dr = (Y.drift || 0) * t * T, cy = hzp + pl[1] * T + (Y.bob ? Math.sin(t * 0.7 + i * 2) * T * Y.bob : 0);
          if (cy - h / 2 > H || cy + h / 2 < 0) continue; if (Y.pulse) c.globalAlpha = clamp(1 - Y.pulse * 0.5 + Y.pulse * 0.5 * Math.sin(t * 0.45 + i * 1.7), 0, 1);
          for (let x = md(W / 2 + pl[0] * T - camX * T * p + dr + w, wp) - w; x < W + w; x += wp) { const x0 = x - w / 2; if (x0 > W || x0 + w < 0) continue;
            if (Y.sway && !still) { const sh = Math.sin(t * 0.3 + i * 1.9) * 0.06, ty = cy - h / 2; c.save(); c.transform(1, 0, sh, 1, -sh * ty, 0); c.drawImage(s.cv, x0, ty, w, h); c.restore(); STATS.draws++; }
            else blit(c, s.cv, x0, cy - h / 2, w, h, W, H); } }
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      else if (Y.k === 'under') { const s = underPic(V.land, Y), y0 = hz(Y.p) + Y.ly0 * T, h = (Y.cols[Y.cols.length - 1][0]) * T; if (y0 >= H) continue; blit(c, s, 0, y0, W, h, W, H); if (y0 + h < H) { c.fillStyle = Y.cols[Y.cols.length - 1][1]; c.fillRect(0, Math.max(0, y0 + h - 1), W, H - y0 - h + 1); } }
      else if (Y.k === 'stars') { const s = get(Y, 0); if (!s) continue; const k = V.k || 1, lim = hz(0.02) + 1 * T; if (lim <= 0) continue;
        for (let j = 0; j < 2; j++) { const cv = j ? s.cv2 : s.cv, S2 = cv.width / k, p = j ? 0.012 : 0.006, ox = md(-camX * T * p + (j ? S2 * 0.37 : 0), S2) - S2, oy = md(-camY * T * p * 0.5 + (j ? S2 * 0.61 : 0), S2) - S2;
          for (let x = ox; x < W; x += S2) for (let y = oy; y < Math.min(H, lim); y += S2) { c.drawImage(cv, x, y, S2, S2); STATS.draws++; } } }
      else if (Y.k === 'frag') { const per = Y.per, wp = per * T; for (let bi = 0; bi < Y.bands.length; bi++) { const [p, sc, near] = Y.bands[bi]; if (lf && bi === 0) continue; const hzp = hz(p), n = Y.n[bi];
          for (let i = 0; i < n; i++) { const vv = (i + bi * 2) % (lf ? 3 : 4), s = get(Y, near || lf ? vv : 100 + vv); if (!s) continue; const fx = md(hs(i, bi, 701) + i / n, 1), ly = lerp(Y.ly[0], Y.ly[1], hs(i, bi, 703)), f = T * sc / s.D, w = s.W * f, h = s.H * f;
            const bob = still ? 0 : Math.sin(t * (0.35 + 0.1 * bi) + i * 2.3) * T * 0.18, cy = hzp + ly * T + bob;
            if (cy - s.ay * T * sc > H || cy + (s.H / s.D - s.ay) * T * sc < 0) continue;
            for (let x = md(W / 2 + fx * wp - camX * T * p + w, wp) - w; x < W + w; x += wp) { const x0 = x - s.ax * T * sc; if (x0 > W || x0 + w < 0) continue; blit(c, s.cv, x0, cy - s.ay * T * sc, w, h, W, H); } } } }
      else if (Y.k === 'motes') { if (lf) continue; const s = get(Y, 0); if (!s) continue; const p = Y.p, Cc = 6, sz = T * 0.5, ox = camX * p, oy = camY * p;
        const gx0 = Math.floor((ox - W / 2 / T) / Cc) - 1, gx1 = Math.ceil((ox + W / 2 / T) / Cc) + 1, gy0 = Math.floor((oy - H / 2 / T) / Cc) - 1, gy1 = Math.ceil((oy + H / 2 / T) / Cc) + 1;
        for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { if (hs(gx, gy, 91) > 0.55) continue; const ph = hs(gx, gy, 92), u = still ? ph : md(t * 0.05 * (0.6 + ph) + ph, 1), xw = (gx + hs(gx, gy, 93)) * Cc + Math.sin(u * TAU + ph * 9) * 0.8, yw = (gy + hs(gx, gy, 94)) * Cc - u * Cc * Y.rise * 6;
          const X = W / 2 + (xw - ox) * T, Yy = H / 2 + (yw - oy) * T; if (X < -sz || X > W + sz || Yy < -sz || Yy > H + sz) continue; c.globalAlpha = (still ? 0.6 : Math.sin(u * Math.PI)) * (0.5 + 0.5 * ph); c.drawImage(s.cv, X - sz / 2, Yy - sz / 2, sz, sz); STATS.draws++; } c.globalAlpha = 1; }
      else if (Y.k === 'fall') { if (still) continue; const p = Y.p, Cc = Y.cell, ox = camX * p, oy = camY * p, L = Y.len * T, wS = Math.max(2, T * 0.4);   // (streaks of colour raining down: each cell's streak falls through it and starts again; world-anchored at slide p)
        const gx0 = Math.floor((ox - W / 2 / T) / Cc) - 1, gx1 = Math.ceil((ox + W / 2 / T) / Cc) + 1, gy0 = Math.floor((oy - H / 2 / T) / Cc) - 2, gy1 = Math.ceil((oy + H / 2 / T) / Cc) + 1;
        for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { if (hs(gx, gy, Y.seed) > Y.dens) continue; const v = Math.floor(hs(gx, gy, Y.seed + 1) * 6), s = get(Y, v); if (!s) continue; const ph = hs(gx, gy, Y.seed + 2), sp = Y.sp * (0.7 + 0.6 * hs(gx, gy, Y.seed + 3)), u = md(t * sp / (Cc * 2) + ph, 1), xw = (gx + hs(gx, gy, Y.seed + 4)) * Cc, yw = (gy + u * 2) * Cc;
          const X = W / 2 + (xw - ox) * T, Yy = H / 2 + (yw - oy) * T - L; if (X < -wS || X > W + wS || Yy > H || Yy + L < 0) continue; c.globalAlpha = Y.a * Math.sin(u * Math.PI); c.drawImage(s.cv, X - wS / 2, Yy, wS, L); STATS.draws++; } c.globalAlpha = 1; }
      if (STATS.per) STATS.per[Y.id] = (STATS.per[Y.id] || 0) + STATS.draws - d0; }
    return true; }
  function warm(land, Tk) { return jobs(land, Tk); }
  function release() { for (const [, s] of CACHE) { if (s && s.cv) s.cv.width = s.cv.height = 1; if (s && s.cv2) s.cv2.width = s.cv2.height = 1; } STATS.freed += CACHE.size; CACHE.clear(); for (const k in CUR) delete CUR[k]; }
  const API = { draw, warm, release, LAND2, dens, bakeOne, CACHE, STATS, off: () => HAS_W && window.__CSKY2 === 0,
    get stats() { let px = 0; for (const [, s] of CACHE) { if (s && s.cv) px += s.cv.width * s.cv.height; if (s && s.cv2) px += s.cv2.width * s.cv2.height; } return Object.assign({ cached: CACHE.size, px }, STATS); } };
  if (HAS_W) window.COL_SKY2 = API;
  return API;

})();
