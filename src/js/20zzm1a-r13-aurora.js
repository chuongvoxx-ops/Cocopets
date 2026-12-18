/* ---------- (R13 AU) R13_AURORA: the moving auroras over Rift 13's three dungeons (the user's brief docs/RIFT13-BRIEF-2.md 4) ----------
   Fear: orange, ragged ember-bright ribbons rolling behind the cliffs and the storm clouds. Love: green, soft emerald silk drifting
   between the treetops, reflected in the lagoon. Sadness: aqua, long pale turquoise curtains moving slowly through the silver rain
   and across Mirror Lake. Layered translucent ribbons with soft edges, vertical streaks (the rays) and a slow travelling ripple.
   WHERE: every Rift 13 backdrop is a world folded round the view's axis (the view's centre is the vanishing depth: the cliff town's
   tunnel, the folded forest, the drowned town under the lake), so a curtain of light hanging in that depth is seen as from beneath a
   real aurora: its rays converge on the zenith (the vanishing point) and its lower, brightest edge is the nearest. Each ribbon is a
   loop of curtain round the vanishing point at its own depth (a parallax share of the camera's offset from the map's middle, bounded
   like the cities' rings), its foot rippling in and out, its height and brightness waves travelling round it. It is drawn in the
   backdrop's own frame (inside the camera's roll), so it stays anchored to the world and coherent through the 90 and 180 degree rolls
   (a quarter turn shows the same sky turned with the world). The stages draw it in their sky buffers between their depth layers, so
   it shows through the gaps in the scenery and never over the floor: enemies, warnings and the pet keep their contrast.
   COST: two ribbon textures per stage painted ONCE (per-pixel: rays from periodic noise, a soft foot, the colour running up the rays,
   ragged holes for Fear); a frame lays each ribbon as thin radial slices (drawImage with a per-slice transform, two radial bands so
   the taper never doubles the light), additive. About 2 x 40 x 3 small copies a frame into the half-resolution sky buffer; lowFx:
   two ribbons, 20 slices, one band, no reflection. Reduced motion: frozen (the curtains stand still, no shimmer).
   window.__R13_AURORA = 0: off everywhere (each backdrop as before); window.__R13_STILL = 1: as reduced motion (tests).
   API (global R13_AURORA):
     draw(g, o, stage) -> true if drawn. g: any 2D context, its current transform kept as the base (a sky buffer's, or a screen's);
       o: { W, H (the view, css px of g's frame before its transform's scale), x0, y0, w, h (the part of the frame to cover; default
       0, 0, W, H), wx, wy (the camera in world px: o.T * the camera's tile), T (px per tile), t (seconds), mx, my (the map's middle in
       tiles, for the bounded parallax; default: none), a (an overall strength, default 1), reflect (Love: also the reflection),
       part ('sky' | 'reflect' | 'all', default 'all') }; stage: 'fear' | 'love' | 'sad' (or 1, 2, 3).
       The guardian rooms call it from their backdrops in the same way: R13_AURORA.draw(g, { W, H, x0, y0, w, h, wx, wy, T, t }, 'fear').
     colour(stage) -> the stage's aurora colour (the teleporter's arrival effect), release(), stats. */
var R13_AURORA = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, HAS_W = typeof window !== 'undefined';
  const win = k => { try { return HAS_W ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const still = () => win('__R13_STILL') === 1 || (typeof reduceMotion !== 'undefined' && !!reduceMotion);   // (__R13_STILL = 1: as reduced motion, for tests)
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const hx = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const STATS = { bakes: 0, bakeMs: 0, frames: 0, slices: 0, ms: 0, last: '' };
  /* the stages: the ribbons' colours (foot, body, crown), the rays' contrast, ragged holes, the ribbons (radius as a share of the
     view's half diagonal, height as a share of the radius, the depth's parallax, strength, the ripple's lobes and speed), and the
     reflection (Love) */
  const CFG = {
    fear: { name: 'Fear', col: '#FF8A2A', foot: '#FFE6A8', body: '#FF8C2E', crown: '#FF4A1C', top: '#B0186A', ray: 0.9, rag: 0.6, soft: 0.05, seed: 11, gain: 2.3,
      rib: [{ r: 0.56, amp: 0.12, k: 2.5, span: 0.26, th: -2.2, h: 0.64, par: 0.12, a: 1.00, w: [0.1, -0.07] }, { r: 0.78, amp: 0.10, k: 3, span: 0.22, th: -0.7, h: 0.54, par: 0.18, a: 1.00, w: [-0.08, 0.1] },
        { r: 0.48, amp: 0.13, k: 2, span: 0.24, th: 0.9, h: 0.70, par: 0.1, a: 0.98, w: [0.07, -0.11] }, { r: 0.7, amp: 0.11, k: 3.5, span: 0.2, th: 2.5, h: 0.56, par: 0.16, a: 0.92, w: [-0.09, 0.06] }] },
    love: { name: 'Love', col: '#3CF08C', foot: '#F0FFF4', body: '#2CFF8C', crown: '#00D070', top: '#00905A', blend: 'over', ray: 0.45, rag: 0, soft: 0.16, seed: 23, gain: 2.1,
      rib: [{ r: 0.58, amp: 0.11, k: 2, span: 0.28, th: -2.0, h: 0.55, par: 0.12, a: 0.85, w: [0.05, -0.04] }, { r: 0.8, amp: 0.08, k: 2.5, span: 0.22, th: -0.4, h: 0.45, par: 0.18, a: 0.85, w: [-0.04, 0.05] },
        { r: 0.5, amp: 0.12, k: 2, span: 0.26, th: 1.2, h: 0.60, par: 0.1, a: 0.75, w: [0.04, -0.05] }, { r: 0.72, amp: 0.10, k: 3, span: 0.2, th: 2.7, h: 0.50, par: 0.15, a: 0.7, w: [-0.05, 0.04] }],
      refl: { r: 0.32, amp: 0.11, k: 3, span: 0.3, th: 0.4, h: 0.43, par: 0.04, a: 0.42, w: [0.05, 0.3] } },
    sad: { name: 'Sadness', col: '#5FF0E0', foot: '#F2FFFC', body: '#7CFFF0', crown: '#3ACCE8', top: '#4A5ACC', ray: 0.75, rag: 0, soft: 0.1, seed: 37, gain: 1.6,
      rib: [{ r: 0.6, amp: 0.09, k: 2, span: 0.3, th: -2.1, h: 0.70, par: 0.1, a: 0.8, w: [0.03, -0.025] }, { r: 0.84, amp: 0.07, k: 2.5, span: 0.24, th: -0.5, h: 0.62, par: 0.16, a: 0.85, w: [-0.03, 0.035] },
        { r: 0.52, amp: 0.10, k: 2, span: 0.28, th: 1.1, h: 0.70, par: 0.08, a: 0.7, w: [0.025, -0.04] }, { r: 0.76, amp: 0.08, k: 3, span: 0.22, th: 2.6, h: 0.62, par: 0.14, a: 0.7, w: [-0.035, 0.03] }] },
  };
  const KEY = { 1: 'fear', 2: 'love', 3: 'sad', fear: 'fear', love: 'love', sad: 'sad', sadness: 'sad' };
  /* ======================= the ribbon textures (painted once a stage) ======================= */
  const TW = 512, TH = 128, TEX = {};
  /* periodic value noise along x (period TW): sums of whole-number sines with seeded phases */
  function pnoise(seed, n) { const R = (() => { let q = (seed * 9301 + 49297) % 233280 || 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; })(); const H = [];
    for (let i = 0; i < n; i++) H.push({ f: 1 + Math.floor(R() * (4 + i * 9)), p: R() * TAU, a: 1 / (1 + i * 0.7) });
    let s = 0; for (const h of H) s += h.a; return x => { let v = 0; for (const h of H) v += h.a * Math.sin(h.f * x / TW * TAU + h.p); return 0.5 + 0.5 * v / s; }; }
  /* one ribbon: v = 0 its foot (the bright lower edge), v = 1 its crown (fading into the depth) */
  function bake(C, vi) { if (typeof document === 'undefined') return null; const t0 = nowMs(), cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
    const g = cv.getContext('2d'); if (!g) return null; const im = g.createImageData(TW, TH), d = im.data;
    const sd = C.seed * 31 + vi * 7, rays = pnoise(sd, 9), fine = pnoise(sd + 3, 14), len = pnoise(sd + 5, 6), foot = pnoise(sd + 9, 5), hole = pnoise(sd + 13, 7), brt = pnoise(sd + 17, 4);
    const cF = hx(C.foot), cB = hx(C.body), cC = hx(C.crown), cT = hx(C.top);
    for (let x = 0; x < TW; x++) {
      const r1 = rays(x), r2 = fine(x * 1.0), ray = Math.pow(cl(0.35 + 0.9 * (r1 * 0.55 + r2 * 0.45) - 0.25, 0, 1), 1 + C.ray * 1.6),   // (the streaks: broad and fine rays)
        L = 0.45 + 0.55 * len(x), f0 = 0.04 + 0.1 * foot(x), b = 0.55 + 0.45 * brt(x), hl = C.rag ? sstep(0.62, 0.8, hole(x)) * C.rag : 0;
      for (let y = 0; y < TH; y++) { const v = y / (TH - 1), u = (v - f0) / Math.max(0.05, L - f0);
        if (v < f0 * 0.5 || u > 1) continue;
        const edge = sstep(f0 * 0.5, f0 + C.soft * 0.6, v), up = Math.pow(cl(1 - u, 0, 1), 0.85), core = Math.exp(-Math.pow((v - f0 - 0.05) / 0.09, 2)) * 0.75;
        let I = edge * (up * (0.22 + 0.78 * ray) + core * (0.45 + 0.55 * ray)) * b; if (hl > 0) I *= 1 - hl * sstep(0.08, 0.3, v) * (0.6 + 0.4 * Math.sin(x * 0.21 + v * 9));
        if (!(I > 0.004)) continue;
        // the colour running up the rays: the pale foot, the body, the crown, the top
        const w1 = sstep(0.0, 0.12, u), w2 = sstep(0.35, 0.8, u), w3 = sstep(0.75, 1.05, u); let c = [0, 0, 0];
        for (let k = 0; k < 3; k++) { const a = cF[k] + (cB[k] - cF[k]) * w1, b2 = a + (cC[k] - a) * w2; c[k] = b2 + (cT[k] - b2) * w3; }
        const o = (y * TW + x) * 4, A = cl(I * (C.gain || 1), 0, 1); d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = Math.round(A * 255); } }
    g.putImageData(im, 0, 0); STATS.bakes++; STATS.bakeMs += nowMs() - t0; return cv; }
  function tex(k) { let T = TEX[k]; if (T) return T; const C = CFG[k]; T = TEX[k] = [bake(C, 0), bake(C, 1)]; return T; }
  function release() { for (const k in TEX) { for (const cv of TEX[k]) if (cv) cv.width = cv.height = 1; delete TEX[k]; } }
  /* ======================= a frame ======================= */
  /* one ribbon: its foot a folded line round the vanishing point (cx, cy) (angle th .. th + span turns, its radius rippling), laid as
     K slices: each a parallelogram from one foot point to the next, its rays running in toward the vanishing point; two radial
     bands, each narrowed toward the centre (so the taper never doubles the light); a reflection turns the rays outward, dimmer */
  function ribbon(g, m, cv, R, cx, cy, sp, t, K, alpha, flip, shimmer) {
    const span = sp.span * TAU, th0 = sp.th + t * 0.006, ph = sp.ph || 0, k = sp.k, A = sp.amp, w1 = sp.w[0], w2 = sp.w[1], thm = th0 + span / 2;
    // (the rays of one ribbon run parallel, in toward the vanishing point from its middle: neighbouring slices share them, so the
    // slices tile without a seam; the ribbons round the sky together converge on the zenith)
    let ux = -Math.cos(thm), uy = -Math.sin(thm); if (flip) { ux = -ux; uy = -uy; }
    const P = []; for (let i = 0; i <= K; i++) { const s = i / K, th = th0 + span * s, r = R * (1 + A * Math.sin(k * PI * s + ph + t * w1 * 5) + A * 0.4 * Math.sin(2.3 * k * PI * s - t * w2 * 5 + ph * 1.7) + (shimmer ? 0.012 * Math.sin(i * 2.9 + t * 4.0) : 0)); P.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]); }
    const rep = Math.max(1, Math.round(R * span / 380)), sw = TW * rep / K, drift = t * 7 * (w1 > 0 ? 1 : -1); let n = 0;
    for (let i = 0; i < K; i++) { const s = (i + 0.5) / K, p0 = P[i], p1 = P[i + 1];
      const d = Math.max(8, Math.hypot(cx - p0[0], cy - p0[1])), hg = Math.min(d * 0.82, R * sp.h * (0.72 + 0.28 * Math.sin(k * 1.5 * PI * s + 1.3 - t * w2 * 4.0)));
      const end = sstep(0, 0.2, s) * sstep(0, 0.2, 1 - s), a = alpha * end * (0.62 + 0.38 * Math.sin(k * 3 * PI * s - t * Math.abs(w1) * 9.0 + ph)); if (!(a > 0.01)) continue;
      const ex = p1[0] - p0[0], ey = p1[1] - p0[1], sx0 = (((i * sw + drift) % TW) + TW) % TW, swc = Math.min(sw, TW - sx0), ya = ux * hg, yb = uy * hg;
      // (the slice's frame: x from this foot point to the next, y along the rays, hg long)
      g.globalAlpha = Math.min(1, a);
      g.setTransform(m.a * ex + m.c * ey, m.b * ex + m.d * ey, m.a * ya + m.c * yb, m.b * ya + m.d * yb, m.a * p0[0] + m.c * p0[1] + m.e, m.b * p0[0] + m.d * p0[1] + m.f);
      g.drawImage(cv, sx0, 0, swc, TH, 0, 0, 1, 1); n++; }
    return n; }
  const TAW = TAU;
  function draw(g, o, stage) { if (win('__R13_AURORA') === 0 || !g || !o) return false; const k = KEY[stage]; if (!k) return false; const C = CFG[k], T0 = nowMs();
    let TX = null; try { TX = tex(k); } catch (e) { TX = null; } if (!TX || !TX[0]) return false;
    const W = o.W, H = o.H, T = o.T || 48, t = still() ? 0 : (o.t || 0), low = lowFx(), part = o.part || 'all', A = o.a == null ? 1 : o.a;
    if (!(A > 0.01)) return false;
    const Rv = Math.hypot(W, H) / 2, m = g.getTransform ? g.getTransform() : null; if (!m) return false;
    // the camera's bounded offset from the map's middle (the cities' rule), for each ribbon's parallax
    let ox = 0, oy = 0; if (o.mx != null && o.my != null && o.wx != null) { const KM = 6, cx = o.wx / T, cy = o.wy / T; ox = KM * T * Math.tanh((cx - o.mx) / KM); oy = KM * T * Math.tanh((cy - o.my) / KM); }
    const N = low ? 14 : 26, list = [];
    if (part !== 'reflect') { const rb = low ? C.rib.filter((q, i) => i % 2 === 0) : C.rib; rb.forEach((sp, i) => list.push({ sp, i, flip: false })); }
    if (C.refl && (o.reflect || part === 'reflect') && part !== 'sky' && !low) list.push({ sp: C.refl, i: 3, flip: true });
    // (additive light; over a bright sky (Love's sunlit lagoon) the silk is laid over it instead, so its emerald keeps its colour)
    const gco = g.globalCompositeOperation, ga = g.globalAlpha; g.globalCompositeOperation = C.blend === 'over' ? 'source-over' : 'lighter'; let n = 0;
    try {
      for (const { sp, i, flip } of list) { const S = Object.assign({ ph: i * 1.9 + C.seed }, sp), cx = W / 2 - ox * sp.par, cy = H / 2 - oy * sp.par;
        n += ribbon(g, m, TX[i % 2], Rv * sp.r, cx, cy, S, t, N, sp.a * A * (C.blend === 'over' ? 0.95 : 1), flip, flip && !still()); }
    } finally { g.setTransform(m); g.globalCompositeOperation = gco; g.globalAlpha = ga; }
    STATS.frames++; STATS.slices = n; STATS.ms = STATS.ms * 0.9 + (nowMs() - T0) * 0.1; STATS.last = k; return true; }
  const colour = stage => { const k = KEY[stage]; return k ? CFG[k].col : '#8FF0E4'; };
  const safe = (fn, d) => function () { try { return fn.apply(null, arguments); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_AURORA', e); return d; } };
  return { draw: safe(draw, false), colour, release: safe(release), CFG, get stats() { return Object.assign({ tex: Object.keys(TEX) }, STATS); } };
})();
if (typeof window !== 'undefined') window.R13_AURORA = R13_AURORA;
