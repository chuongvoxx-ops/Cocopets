/* ---------- v625 RK: Rift 9's island rock (the Basilica of the Veiled Eye: the bodies hanging under its three fight lands' islands) ----------
   The user (Dec 22, of the Calcite Courtyard, with a screenshot): "The rock body section of the island needs a polish, it doesn't look
   good at the moment." Under each island the rock hung as flat vertical stripes (v619 LK: the Courtyard's stone drapery folds, the
   Cloister's basalt organ pipes, the Sanctuary's murky black) with nothing to read as a mass.
   Now each island hangs as one carved mass of the basilica's stone, baked once with the island (20zzk3e gardenBake, LKA, through its XT
   table: keels by GPAL.<land>.ks 'cols' / 'veil' / 'horn', which only these three lands use; faces by land; the Courtyard's hangs):
     - the KEEL: courses of stone stepping in as it goes down (its underside in ledges that follow the courses), a belly tapering to a
       rough point set off the centre (two on a wide island), blocks broken off and hanging lower here and there, a jagged foot;
     - the FACE, shaded per pixel into one picture (drawn inside the keel's outline): world-level strata of dressed blocks near the lip
       (running bond, bevelled edges lit from the upper left, joints, chipped corners, a course of another stone now and then), turning
       to broken natural rock further down (the joints wander, the blocks grow and merge, craggy relief, cracks); lit tops, dark
       recesses, ambient occlusion under the lip and at each course's foot, the sky's light on the up-facing ledges, a rim of the
       land's light along the silhouette, darker and hazier the deeper it hangs. Each island seeded: its course heights, its blocks, its
       point, its arcade;
     - the BASILICA in it: a blind arcade of niches cut in the upper courses where the face is tall (voussoirs round each arch, a lit
       jamb, a sill, a faint light inside), engaged half columns between them (fluted shafts, capitals, bases; one broken), a
       cornice under the arcade; fallen column drums embedded in the rough rock lower down;
     - the land's own accents: the Outer Cloister (clst) warm calcite limestone in the dusk light, a course of black basalt or ochre now
       and then, ochre grout, a closed eye carved in a niche, pale roots hung beneath (its banners and broken stairs stay); the Calcite
       Courtyard (calc) lavender-grey calcite under a cool light, veins of white calcite, navy courses, calcite stalactites (dripstone)
       and the small ochre lamps on chains hung beneath (no more stone veils); the Petrified Sanctuary (sanc) black volcanic masonry,
       glowing muted-red seams in some joints, pointed arches, an ember light (its roots and horn columns stay).
   Cost: one pass over the keel's pixels per island at bake time (half resolution under lowFx), nothing per frame; STATS.ms / STATS.px.
   window.__RK = 0 turns this off (the v619 look comes back). Nothing here runs for any other land. */
var BAS_ROCK = (() => {
  const SI = typeof STORM_ISLES_GL !== 'undefined' ? STORM_ISLES_GL : null; if (!SI || !SI.LKA || !SI.LKA.XT || !SI.LKA.XH) return { installed: false };
  const XT = SI.LKA.XT, XH = SI.LKA.XH, { vn2, vn1, hh, ss, lerp, clamp, TAU, root, rocks, lantern } = XH;
  const off = () => typeof window !== 'undefined' && window.__RK === 0;
  const C = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${typeof a === 'number' ? a.toFixed(3) : a})`;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const STATS = { isl: 0, px: 0, ms: 0 };
  /* ---- each land's stone and light ---- */
  const RP = {
    clst: { st: [[238, 228, 202], [214, 202, 174], [172, 158, 130]], alt: [[[74, 72, 80], [56, 54, 62], [38, 38, 44]], [[200, 176, 128], [174, 152, 108], [130, 110, 76]]], altP: [0.12, 0.13],
      amb: 0.34, dif: 0.8, key: [255, 230, 196], sky: [255, 204, 196], skyA: 24, deep: [74, 52, 62], dk: 0.4, rim: [255, 176, 146], rimA: 0.5, jt: [58, 46, 38], mortar: [150, 126, 86], glow: [255, 190, 116], arch: 0, vein: null, seam: null,
      col: ['#F2EDDF', '#D8D1BB', '#A49C86', '#5E584C'], ring: [161, 142, 101], foot: [70, 48, 60] },
    calc: { st: [[178, 176, 210], [148, 146, 184], [114, 112, 152]], alt: [[[98, 100, 140], [80, 82, 120], [60, 62, 96]], [[228, 224, 242], [206, 202, 228], [174, 170, 204]]], altP: [0.15, 0.12],
      amb: 0.34, dif: 0.82, key: [236, 234, 255], sky: [196, 206, 255], skyA: 30, deep: [28, 28, 58], dk: 0.38, rim: [186, 194, 255], rimA: 0.58, jt: [24, 24, 46], mortar: null, glow: [236, 196, 128], arch: 0, vein: [236, 232, 252], seam: null,
      col: ['#E6E2F4', '#C4C0E0', '#8C88B4', '#45446A'], ring: [161, 142, 101], foot: [50, 48, 100] },
    sanc: { st: [[106, 102, 110], [84, 80, 88], [62, 60, 68]], alt: [[[52, 50, 56], [40, 38, 44], [28, 26, 32]], [[132, 92, 84], [106, 70, 64], [80, 52, 48]]], altP: [0.2, 0.08],
      amb: 0.32, dif: 0.78, key: [232, 210, 204], sky: [176, 116, 112], skyA: 14, deep: [26, 10, 10], dk: 0.36, rim: [232, 112, 92], rimA: 0.62, jt: [14, 8, 10], mortar: null, glow: [236, 118, 92], arch: 0.62, vein: null, seam: [236, 128, 108],
      col: ['#8E8A92', '#5E5A62', '#36343A', '#141216'], ring: [191, 103, 93], foot: [120, 50, 44] } };
  const KSL = { cols: 'clst', veil: 'calc', horn: 'sanc' };
  /* ---- the courses: world-level strata, seeded per island (the keel's ledges and the face's joints share them) ---- */
  const CO = [0, 0, 0];
  const cH = (i, sd) => 0.44 + 0.18 * hh(i, 3, sd + 5011);
  const bnd = (k, i, sd, h) => (k + 0.5 * (hh(k, i, sd + 5013) - 0.5)) * h;
  function course(y, i, sd, h) { let k = Math.floor(y / h); if (y < bnd(k, i, sd, h)) k--; else if (y >= bnd(k + 1, i, sd, h)) k++; CO[0] = k; CO[1] = bnd(k, i, sd, h); CO[2] = bnd(k + 1, i, sd, h); return CO; }
  /* ---- the keel: a carved mass stepping in course by course to a rough point ---- */
  function keel(x, Q) { const L = KSL[Q.ks] || 'clst', i = Q.i, sd = Q.sd0, wd = Q.wd, Dk = Q.Dk, e = Math.min(x - Q.xa, Q.xb - x), tp = Math.max(Q.topAt(x), Q.topS(x)), tn = Q.tpN(tp, x), span = Q.xb - Q.xa;
    const pt = (u, s) => { const kp = Q.xa + span * u, kx = x < kp ? (x - kp) / Math.max(0.5, kp - Q.xa) : (x - kp) / Math.max(0.5, Q.xb - kp), ax = Math.abs(kx); return [Math.pow(Math.max(0, 1 - ax * ax), 0.55), Math.pow(Math.max(0, 1 - ax), s)]; };
    const cone = L === 'sanc' ? 1.35 : L === 'calc' ? 1.1 : 1.2, [b1, c1] = pt(0.5 + (hh(i, 2, sd + 5021) - 0.5) * 0.34, cone); let sh = 0.5 * b1 + 0.5 * c1, cn = c1;
    if (wd >= 12) { const u2 = hh(i, 4, sd + 5021) < 0.5 ? 0.22 + 0.1 * hh(i, 5, sd + 5021) : 0.68 + 0.1 * hh(i, 5, sd + 5021), w2 = 0.16 + 0.08 * hh(i, 6, sd + 5021), d2 = Math.abs((x - Q.xa) / span - u2) / w2, c2 = Math.pow(Math.max(0, 1 - d2), 1.4) * (0.55 + 0.25 * hh(i, 7, sd + 5021)); if (c2 > sh * 0.9) { sh = Math.max(sh, sh * 0.6 + c2 * 0.62); cn = Math.max(cn, c2); } }   // (a second, smaller point under a wide island)
    const base = Q.kref(tn) + 0.25 + Dk * Q.kfac(tn) * sh * (0.86 + 0.28 * vn1(x * 0.45, sd + 5023));
    const h = cH(i, sd), cc = course(base, i, sd, h), f = (base - cc[1]) / (cc[2] - cc[1]), lb = lerp(base, cc[1] + (cc[2] - cc[1]) * ss(0.62, 1, f), 0.78);   // (the underside in ledges, one a course)
    const bq = Math.floor(x * 1.8 + hh(Math.floor(x * 0.6), i, sd + 5025) * 0.8), chip = hh(bq, i, sd + 5027) < 0.2 ? (0.1 + 0.22 * hh(bq, i, sd + 5029)) * (0.4 + 0.6 * cn) : 0;   // (a block broken off, hanging lower, flat-footed)
    const jag = (vn1(x * 4.3, sd + 5031) - 0.5) * 0.11 + (hh(Math.floor(x * 9), i, sd + 5033) - 0.5) * 0.05, tip = Q.toothAt(x) * 0.45 * cn;
    return Math.max(tp + 0.25, lerp(tp + 0.32, lb + (chip + jag + tip) * ss(0, 0.8, e), ss(0, Math.max(1, Math.min(wd * 0.3, Dk * 0.8)), e))); }
  // (window.__RK = 0: the v619 painter for that call, this one put back after it)
  const bypass = (T, key, fn) => { const f = T[key]; delete T[key]; try { return fn(); } finally { T[key] = f; } };
  for (const ks in KSL) XT.K[ks] = (x, Q) => { if (off()) return bypass(XT.K, ks, () => SI.LKA.keel(ks, x, Q)); Q.ks = ks; return keel(x, Q); };
  /* ---- value noise with its slope (for the rough rock's relief) ---- */
  let NGX = 0, NGY = 0;
  const vng = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), du = 6 * fx * (1 - fx), dv = 6 * fy * (1 - fy), a = hh(xi, yi, s), b = hh(xi + 1, yi, s), c = hh(xi, yi + 1, s), d = hh(xi + 1, yi + 1, s), k = a - b - c + d; NGX = (b - a + k * v) * du; NGY = (c - a + k * u) * dv; return a + (b - a) * u + (c - a) * v + k * u * v; };
  /* ---- the arcade: where the face is tall under a level stretch of the lip, niches in a row ---- */
  function arcade(L, K) { const { i, sd0, lf, xa, xb, topAt, botAt } = K, P = RP[L], A = [], cols = [], sills = [];
    const runs = []; let r = null; for (let x = xa + 0.3; x <= xb - 0.3; x += 0.125) { const t = topAt(x), b = botAt(x); if (r && Math.abs(t - r.t) < 0.3 && b - Math.max(t, r.t) > 2.7) { r.x1 = x; r.t = Math.max(r.t, t); r.b = Math.min(r.b, b); } else { if (r) runs.push(r); r = b - t > 2.7 ? { x0: x, x1: x, t, b } : null; } } if (r) runs.push(r);
    runs.sort((p, q) => (q.x1 - q.x0) - (p.x1 - p.x0)); let nA = 0;
    for (const R of runs.slice(0, 2)) { const len = R.x1 - R.x0 - 0.3; if (len < 1.3) continue; if (hh(Math.round(R.x0 * 8), i, sd0 + 5101) < 0.2) continue;   // (now and then a tall stretch keeps its plain courses)
      const pitch = 0.95 + 0.35 * hh(Math.round(R.x0 * 8), i, sd0 + 5103), n = clamp(Math.floor(len / pitch), 1, lf ? 3 : 6); if (nA + n > (lf ? 4 : 8)) continue; nA += n;
      const hw = pitch * (0.27 + 0.05 * hh(Math.round(R.x0 * 8), i, sd0 + 5105)), ox = (R.x0 + R.x1) / 2 - n * pitch / 2, yc = R.t + 0.42, ys = P.arch ? yc + Math.sqrt(hw * hw + 2 * hw * hw * P.arch) : yc + hw, ysl = Math.min(ys + 0.55 + 0.45 * hh(Math.round(R.x0 * 8), i, sd0 + 5107), R.b - 1.1);
      if (ysl - ys < 0.3) continue; const tv = 0.13 + 0.03 * hw;
      for (let m = 0; m < n; m++) { const cx = ox + (m + 0.5) * pitch; A.push({ cx, hw, yc, ys, ysl, tv, c: P.arch * hw, gl: hh(m, i, sd0 + 5109), q: m + Math.round(R.x0 * 8) * 17 }); }
      for (let m = 0; m <= n; m++) cols.push([ox + m * pitch, yc - 0.06, ysl, hh(m, i, sd0 + 5111)]);
      sills.push([ox - 0.12, ox + n * pitch + 0.12, ysl]); }
    return { A, cols, sills }; }
  /* ---- the per-pixel face ---- */
  const LD = (() => { const x = -0.45, y = -0.62, z = 0.64, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; })();
  function pass(L, K, AR) { const { g, PX, gx0, gy0, gx1, gy1, i, sd0, lf, xa, xb, topAt, botAt } = K, P = RP[L], PKR = K.PKR || [], t0 = now();
    const R = lf ? 2 : 1, SC = PX / R, W = Math.ceil((gx1 - gx0) * SC), H = Math.ceil((gy1 - gy0) * SC);
    // (the columns of pixels the keel covers: x, and its stretches of face [top, bottom] (the main keel, a cleft's own))
    const px0 = clamp(Math.floor((xa - 0.1 - gx0) * SC), 0, W - 1), px1 = clamp(Math.ceil((xb + 0.1 - gx0) * SC), 0, W - 1);
    let yMin = 1e9, yMax = -1e9; const CL = []; const kc = (xa + xb) / 2, hwk = Math.max(0.5, (xb - xa) / 2);
    for (let px = px0; px <= px1; px++) { const x = gx0 + (px + 0.5) / SC, xc = clamp(x, xa, xb), t = Math.min(topAt(xc), topAt(clamp(xc - 0.5, xa, xb)), topAt(clamp(xc + 0.5, xa, xb))), b = botAt(xc), list = [[t - 0.12, b + 0.04, topAt(xc), b]];
      for (const r of PKR) if (x >= r.x0 - 0.05 && x <= r.x1 + 0.05 && r.bot) { const c = r.c[clamp(Math.floor(x) - r.x0, 0, r.c.length - 1)], rb = r.bot(clamp(x, r.x0, r.x1)); list.push([c[1] - 0.12, rb + 0.04, c[1], rb]); }
      CL.push(list); for (const s of list) { yMin = Math.min(yMin, s[0]); yMax = Math.max(yMax, s[1]); } }
    if (!(yMax > yMin)) return; const py0 = clamp(Math.floor((yMin - gy0) * SC), 0, H - 1), py1 = clamp(Math.ceil((yMax - gy0) * SC), 0, H - 1), w = px1 - px0 + 1, hgt = py1 - py0 + 1;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = hgt; const gg = cv.getContext('2d'); if (!gg) return; const im = gg.createImageData(w, hgt), D = im.data;
    const h = cH(i, sd0), JW = Math.max(0.026, 1.15 / SC), S = sd0 + 5200, st = P.st, al = P.alt, aP0 = P.altP[0], aP1 = aP0 + P.altP[1], key = P.key, sky = P.sky, deep = P.deep, rim = P.rim, jt = P.jt, o = [0, 0, 0], AA = AR.A;
    let np = 0; LO = Math.floor(hh(i, 9, S + 21) * 3); PXS = 1 / SC;
    for (let px = px0; px <= px1; px++) { const x = gx0 + (px + 0.5) / SC, list = CL[px - px0], kxs = clamp((x - kc) / hwk, -1, 1), side = 1.06 - 0.34 * ss(-1, 1, kxs);
      const archs = []; for (const a of AA) if (Math.abs(x - a.cx) < a.hw + a.tv + 0.02) archs.push(a);
      for (const [ya, yb, tp, bt] of list) { const qa = clamp(Math.floor((ya - gy0) * SC), py0, py1), qb = clamp(Math.ceil((yb - gy0) * SC), py0, py1), hl = Math.max(1.2, bt - tp);
        for (let py = qa; py <= qb; py++) { const y = gy0 + (py + 0.5) / SC, oi = ((py - py0) * w + (px - px0)) * 4; if (D[oi + 3]) continue; const dv = y - tp;
          let near = null; for (const a of archs) if (y >= a.yc - a.tv - 0.04 && y <= a.ysl + 0.12) { near = a; break; }
          if (!near) stone(P, x, y, dv, bt, hl, o, S, h, i, JW, st, al, aP0, aP1, key, sky, jt);
          else { let r = 0, g3 = 0, b3 = 0; for (let q = 0; q < 4; q++) { const sx = x + ((q & 1) - 0.5) * 0.5 / SC, sy = y + ((q >> 1) - 0.5) * 0.5 / SC, sdv = dv + sy - y; let done = false;   // (round a niche: four samples a pixel, so its curves are smooth)
              for (const a of archs) { if (sy < a.yc - a.tv - 0.02 || sy > a.ysl + 0.12) continue; done = archPix(P, a, sx, sy, sdv, o, S); if (done) break; }
              if (!done) stone(P, sx, sy, sdv, bt, hl, o, S, h, i, JW, st, al, aP0, aP1, key, sky, jt); r += o[0]; g3 += o[1]; b3 += o[2]; } o[0] = r / 4; o[1] = g3 / 4; o[2] = b3 / 4; }
          // (depth: darker, hazier, the further down it hangs; the side away from the light darker; the land's light on the silhouette)
          const vv = clamp(dv / hl, 0, 1.2), fd = lerp(1, P.dk, ss(0.22, 1, vv)) * side, mz = ss(0.5, 1.08, vv) * 0.5, rk = (1 - ss(0.02, 0.22, bt - y)) * P.rimA * (0.6 + 0.4 * ss(0.3, 1, vv));
          D[oi] = clamp(lerp(o[0] * fd, deep[0], mz) + rim[0] * rk, 0, 255); D[oi + 1] = clamp(lerp(o[1] * fd, deep[1], mz) + rim[1] * rk, 0, 255); D[oi + 2] = clamp(lerp(o[2] * fd, deep[2], mz) + rim[2] * rk, 0, 255); D[oi + 3] = 255; np++; } } }
    STATS.loop = (STATS.loop || 0) + now() - t0; gg.putImageData(im, 0, 0); g.save(); g.imageSmoothingEnabled = true; g.drawImage(cv, 0, 0, w, hgt, (px0 / SC) * PX, (py0 / SC) * PX, w * R, hgt * R); g.restore();
    STATS.px += np; STATS.ms += now() - t0; STATS.isl++; if (SI.STATS) { SI.STATS.rkMs = Math.round(STATS.ms); SI.STATS.rkPx = STATS.px; SI.STATS.rkIsl = STATS.isl; SI.STATS.rkLoop = Math.round(STATS.loop); } }
  // (one pixel of the stone: dressed blocks in courses near the lip, breaking into chunky faceted rock further down; ledges every few courses)
  const bj = (q, k, S, BW, sl) => (q + 0.36 * (hh(q, k, S + 6) - 0.5)) * BW + (hh(q, k, S + 40) - 0.5) * sl;   // (the joints, slanting in the broken rock)
  let LO = 0, PXS = 0.036;   // (the island's ledge phase: which course of three is a ledge; a pixel's size in tiles, for the edges' anti-aliasing)
  function stone(P, x, y, dv, bt, hl, o, S, h, i, JW, st, al, aP0, aP1, key, sky, jt) {
    const tp = y - dv, a0 = ss(0.5, 2.3, dv), yd = a0 > 0 ? y + a0 * 0.13 * (vn1(x * 1.3 + y * 0.4, S + 1) - 0.5) : y, cc = course(yd, i, S - 5200, h), k = cc[0], y0 = cc[1], y1 = cc[2], hc = y1 - y0, wv = (yd - y0) / hc;
    const a = ss(0.45, 2.4, (y0 + y1) / 2 - tp);   // (how broken: the course's own, so a block is all of a piece)
    const mh = hh(k, i, S + 2), M = mh < aP0 ? al[0] : mh < aP1 ? al[1] : st, BW = (0.62 + 0.55 * hh(k, i, S + 3)) * (1 + 0.8 * a), xd = x + hh(k, i, S + 4) * 7, sl = (yd - (y0 + y1) / 2) * 1.5 * a;
    let j = Math.floor(xd / BW), bl = bj(j, k, S, BW, sl), br = bj(j + 1, k, S, BW, sl); while (xd < bl) { j--; br = bl; bl = bj(j, k, S, BW, sl); } while (xd >= br) { j++; bl = br; br = bj(j + 1, k, S, BW, sl); }
    const bw = br - bl, u = (xd - bl) / bw, bh = hh(j, k, S + 7), rough = a > 0.12 + 0.7 * bh;   // (a whole block at a time turns to broken rock)
    const mL = rough && hh(j, k, S + 8) < 0.35 * a, mR = rough && hh(j + 1, k, S + 8) < 0.35 * a, mT = rough && hh(j, k, S + 9) < 0.6 * a;   // (broken blocks grown into one another)
    const dl = mL ? 9 : xd - bl, dr = mR ? 9 : br - xd, dt = yd - y0, db = y1 - yd, dtj = mT ? 9 : dt, edge = Math.min(dl, dr, dtj, db + (rough ? 9 : 0));
    // (a ledge: every few courses the stone below steps in, the course on top lit along its edge, a shadow under its lip)
    const kb = k + LO, km = kb - 3 * Math.floor(kb / 3), led = km === 0, kAbove = km === 1;
    const gv = vng(x * 4.4, yd * 4.4, S + 27), gx = NGX, gy = NGY, tn = bh * 0.75 + gv * 0.35; let r = lerp(M[1][0], M[0][0], tn), g2 = lerp(M[1][1], M[0][1], tn), b = lerp(M[1][2], M[0][2], tn), nx, ny, crev = 0;
    if (!rough) {   // (a dressed block: bevelled, a little bulged, a chipped corner now and then)
      const bev = 0.06; nx = (u - 0.5) * 0.3; ny = (wv - 0.5) * 0.45; if (dl < bev) nx -= (1 - dl / bev) * 0.9; if (dr < bev) nx += (1 - dr / bev) * 0.9; if (dt < bev * 1.3) ny -= (1 - dt / (bev * 1.3)) * (led ? 1.4 : 0.7); if (db < bev) ny += (1 - db / bev) * 0.6;
      const ch = 0.05 + 0.13 * hh(j, k, S + 13); if (bh < 0.3) crev = 0.5 * (1 - ss(ch - PXS, ch + PXS, dt + dl)); else if (bh > 0.75) crev = 0.45 * (1 - ss(ch - PXS, ch + PXS, db + dr)); }
    else {   // (broken rock: each chunk split in two planes, most facing out, some up to the sky, some down into shade; darker deeper)
      const dkm = (0.25 + 0.35 * (1 - tn)) * a; r = lerp(r, M[2][0], dkm); g2 = lerp(g2, M[2][1], dkm); b = lerp(b, M[2][2], dkm);
      const sp = u - lerp(0.15 + 0.7 * hh(j, k, S + 41), 0.15 + 0.7 * hh(j, k, S + 42), wv), s2 = sp > 0 ? S + 45 : S + 43;
      nx = (hh(j, k, s2) - 0.5) * 0.9; ny = (hh(j, k, s2 + 1) - 0.62) * 0.95; const bev = 0.1;
      if (dl < bev) nx -= (1 - dl / bev) * 0.8; if (dr < bev) nx += (1 - dr / bev) * 0.8; if (dtj < bev) ny -= (1 - dtj / bev) * (led ? 1.3 : 0.7); if (db < bev * 0.7) ny += (1 - db / (bev * 0.7)) * 0.5;
      crev = 0.2 * (1 - ss(0.004, 0.012 + PXS, Math.abs(sp) * bw)); }
    nx += gx * (0.1 + 0.28 * a); ny += gy * (0.1 + 0.28 * a);
    const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1), dif = Math.max(0, (LD[0] * nx + LD[1] * ny + LD[2]) * inv), sk = clamp((-ny * 0.8 + 0.25) * inv, 0, 1);
    const lum = P.amb + P.dif * dif * dif * 1.25; r = r * lum * key[0] / 255 + sk * P.skyA * sky[0] / 255; g2 = g2 * lum * key[1] / 255 + sk * P.skyA * sky[1] / 255; b = b * lum * key[2] / 255 + sk * P.skyA * sky[2] / 255;
    // (shade: the overhang under the lip, a ledge's shadow on the course beneath, crevices)
    let ao = lerp(0.3, 1, ss(0.02, 0.75, dv)) * lerp(0.86, 1, ss(0, 0.09, db)) * (1 - crev); if (kAbove) ao *= lerp(0.5, 1, ss(0, 0.24, dt));
    { const hz = hh(j, k, S + 50), hL = mL ? hz : hh(j - 1, k, S + 50), sw = (hL - hz) * (0.1 + 0.22 * a); if (sw > 0) ao *= lerp(0.55, 1, ss(0, sw + PXS, dl)); ao *= 0.86 + 0.28 * hz; }   // (blocks standing proud or sunk back: a proud one throws its shadow on the next)
    ao *= (0.8 + 0.4 * vn2(x * 0.33 + 4.1, y * 0.5, S + 51)) * (0.84 + 0.26 * hh(Math.floor(kb / 3), i, S + 52));   // (the mass's broad light and shade; each band of strata its own)
    r *= ao; g2 *= ao; b *= ao;
    const jf = 1 - ss(JW - PXS * 0.7, JW + PXS * 0.7, edge); if (jf > 0) { const mo = P.mortar && !rough ? 0.5 : 0, f = (rough ? 0.8 : 1) * jf; r = lerp(r * (1 - f) + jt[0] * f, P.mortar ? P.mortar[0] : 0, mo); g2 = lerp(g2 * (1 - f) + jt[1] * f, P.mortar ? P.mortar[1] : 0, mo); b = lerp(b * (1 - f) + jt[2] * f, P.mortar ? P.mortar[2] : 0, mo); }   // (the joint: dark; ochre grout in the dressed courses of the Cloister)
    if (led && dtj < 0.06 && jf < 1) { const f = (1 - jf) * 0.55 * (1 - dtj / 0.06) * (1 - 0.3 * a); r += (P.sky[0] * 0.5 + 110) * f * 0.5; g2 += (P.sky[1] * 0.5 + 110) * f * 0.5; b += (P.sky[2] * 0.5 + 110) * f * 0.5; }   // (the ledge's edge catching the sky)
    // (glowing seams in some joints (the Sanctuary))
    if (P.seam && rough && hh(j, k, S + 15) < 0.05 && edge < 0.1 && dt > JW) { const c0 = 1 - ss(JW * 1.2, JW * 1.2 + PXS * 1.2, edge), f = 1 - edge / 0.1; r = lerp(r + P.seam[0] * 0.3 * f * f, P.seam[0], c0); g2 = lerp(g2 + P.seam[1] * 0.14 * f * f, P.seam[1], c0); b = lerp(b + P.seam[2] * 0.1 * f * f, P.seam[2], c0); }
    o[0] = r; o[1] = g2; o[2] = b; }
  // (one pixel of a niche: its voussoirs, the jamb lit inside, its dark recess with a faint light at the foot; false when outside it)
  function archPix(P, A, x, y, dv, o, S) { const dx = Math.abs(x - A.cx), c = A.c, Rr = A.hw + c, ys = A.ys;
    const top = dx <= A.hw ? ys - Math.sqrt(Math.max(0, Rr * Rr - (dx + c) * (dx + c))) : 1e9;   // (the opening's head: round, or pointed (two centres))
    const inO = dx < A.hw && y >= top && y <= A.ysl;
    if (inO) { const fy = (y - top) / Math.max(0.2, A.ysl - top), fx = (x - A.cx) / A.hw, d = 0.16 + 0.24 * fy; let r = P.deep[0] + P.st[2][0] * d, g2 = P.deep[1] + P.st[2][1] * d, b = P.deep[2] + P.st[2][2] * d;
      if (fx > 0.72) { const f = ss(0.72, 0.98, fx) * (0.5 + 0.5 * fy); r = lerp(r, P.st[1][0] * 0.82, f); g2 = lerp(g2, P.st[1][1] * 0.82, f); b = lerp(b, P.st[1][2] * 0.82, f); }   // (the right jamb, lit)
      else if (fx < -0.7) { r *= 0.7; g2 *= 0.7; b *= 0.7; }
      if (y - top < 0.09) { r *= 0.6; g2 *= 0.6; b *= 0.6; }   // (shadow under the head)
      const gl = (0.25 + 0.5 * A.gl) * Math.pow(Math.max(0, 1 - Math.hypot(fx * 0.9, (1 - fy) * 1.6)), 2); r += P.glow[0] * gl * 0.55; g2 += P.glow[1] * gl * 0.55; b += P.glow[2] * gl * 0.55;   // (a faint light inside)
      if (A.ysl - y < 0.05) { r = P.st[0][0] * 0.82; g2 = P.st[0][1] * 0.82; b = P.st[0][2] * 0.82; }   // (the sill's lit edge)
      o[0] = r; o[1] = g2; o[2] = b; return true; }
    // (the ring of voussoirs round the head)
    if (y < ys + 0.02) { let rr, an; if (c === 0) { rr = Math.hypot(x - A.cx, y - ys); an = Math.atan2(ys - y, x - A.cx); } else { const sg = x < A.cx ? 1 : -1, ccx = A.cx + sg * c; rr = Math.hypot(x - ccx, y - ys) - c; an = Math.atan2(ys - y, x - A.cx); }
      if (rr >= A.hw - 0.005 && rr < A.hw + A.tv) { const nV = Math.max(7, Math.round(A.hw * 18)) | 1, sgv = (an / Math.PI) * nV, jv = Math.floor(sgv), fv = sgv - jv, dj = Math.min(fv, 1 - fv) * Math.PI * (A.hw + A.tv * 0.5) / nV, ds = Math.min(rr - A.hw, A.hw + A.tv - rr), key2 = jv === (nV - 1) / 2;
        const M = P.st, tn = hh(jv, A.q, S + 31), base = key2 ? M[0] : [lerp(M[1][0], M[0][0], tn), lerp(M[1][1], M[0][1], tn), lerp(M[1][2], M[0][2], tn)], nrx = (x - A.cx) / Math.max(0.01, rr + A.hw), nry = (y - ys) / Math.max(0.01, rr + A.hw);
        let sh = 0.55 + 0.55 * clamp(-(nrx * 0.6 + nry * 0.8), -0.4, 1) * ss(0, 0.05, ds); if (ds < 0.022) sh *= rr - A.hw < A.tv * 0.5 ? 0.55 : 1.15; if (dj < 0.012) sh *= 0.35;
        o[0] = base[0] * sh * P.key[0] / 255; o[1] = base[1] * sh * P.key[1] / 255; o[2] = base[2] * sh * P.key[2] / 255; if (dv < 0.5) { const f = lerp(0.6, 1, ss(0, 0.5, dv)); o[0] *= f; o[1] *= f; o[2] *= f; } return true; } }
    return false; }
  /* ---- what is drawn over the pass: the arcade's columns and cornice, fallen drums, the land's carvings ---- */
  function extras(L, K, k, AR) { const { g, U, WX, WY, i, sd0, lf, wd, xa, xb, topAt, botAt } = K, P = RP[L], CL = P.col, S = sd0 + 5300;
    for (const [x0, x1, y] of AR.sills) {   // (the cornice under the arcade: a lit fillet, a moulding, its shadow on the course below)
      g.fillStyle = C(P.st[0], 0.95); g.fillRect(WX(x0), WY(y), U(x1 - x0), Math.max(1, U(0.05))); g.fillStyle = C(P.st[2], 0.95); g.fillRect(WX(x0), WY(y + 0.05), U(x1 - x0), Math.max(1, U(0.06)));
      g.fillStyle = k.lin(0, y + 0.11, 0, y + 0.32, [[0, 'rgba(0,0,0,.42)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(WX(x0), WY(y + 0.11), U(x1 - x0), U(0.21));
      if (L === 'sanc' || L === 'clst') { g.fillStyle = C(P.ring, 0.75); g.fillRect(WX(x0), WY(y + 0.07), U(x1 - x0), Math.max(1, U(0.02))); } }
    for (const [x, y0, y1, hq] of AR.cols) {   // (engaged half columns between the niches: base, fluted shaft, capital; one broken short)
      const w = 0.085, brk = hq < 0.18, ye = brk ? lerp(y0 + 0.4, y1, 0.45 + 0.2 * hq) : y1;
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(WX(x + w), WY(y0 + 0.1), U(0.05), U(ye - y0 - 0.1));   // (its shadow on the wall)
      g.fillStyle = k.lin(x - w, 0, x + w, 0, [[0, CL[1]], [0.28, CL[0]], [0.62, CL[2]], [1, CL[3]]]); g.fillRect(WX(x - w), WY(y0 + 0.1), U(w * 2), U(ye - y0 - 0.1));
      g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = Math.max(1, U(0.012)); g.beginPath(); for (const f of [-0.45, 0, 0.45]) { g.moveTo(WX(x + f * w), WY(y0 + 0.16)); g.lineTo(WX(x + f * w), WY(ye - 0.04)); } g.stroke();
      g.fillStyle = k.lin(x - w * 1.6, 0, x + w * 1.6, 0, [[0, CL[0]], [0.5, CL[1]], [1, CL[3]]]); g.fillRect(WX(x - w * 1.55), WY(y0), U(w * 3.1), U(0.07)); g.fillRect(WX(x - w * 1.2), WY(y0 + 0.07), U(w * 2.4), U(0.04));   // (the capital)
      g.fillStyle = C(P.ring, 0.8); g.fillRect(WX(x - w * 1.55), WY(y0), U(w * 3.1), Math.max(1, U(0.018)));
      if (brk) { g.fillStyle = C(P.deep, 0.9); k.P([[x - w, ye], [x - w * 0.3, ye - 0.06], [x + w * 0.2, ye + 0.02], [x + w, ye - 0.08], [x + w, ye + 0.05], [x - w, ye + 0.05]]); g.fill(); }
      else { g.fillStyle = k.lin(x - w * 1.5, 0, x + w * 1.5, 0, [[0, CL[0]], [0.5, CL[1]], [1, CL[3]]]); g.fillRect(WX(x - w * 1.4), WY(y1 - 0.08), U(w * 2.8), U(0.08)); } }   // (the base, on the sill)
    if (L === 'clst') for (const a of AR.A) { if (a.gl < 0.55) continue; const x = a.cx, y = lerp(a.ys, a.ysl, 0.45), w = a.hw * 0.62, hh2 = w * 0.42;   // (a closed eye carved on a niche's back wall)
      const eye = (dx, dy, col, lw2) => { g.strokeStyle = col; g.lineWidth = Math.max(1, U(lw2)); g.beginPath(); g.moveTo(WX(x - w + dx), WY(y + dy)); g.quadraticCurveTo(WX(x + dx), WY(y - hh2 + dy), WX(x + w + dx), WY(y + dy)); g.quadraticCurveTo(WX(x + dx), WY(y + hh2 * 1.2 + dy), WX(x - w + dx), WY(y + dy)); g.stroke(); for (let m = -1; m <= 1; m++) { const lx = x + m * w * 0.42 + dx, ly = y + hh2 * 0.5 + dy; g.beginPath(); g.moveTo(WX(lx), WY(ly)); g.lineTo(WX(lx + m * 0.03), WY(ly + hh2 * 0.6)); g.stroke(); } };
      eye(0.015, 0.018, 'rgba(236,214,176,.4)', 0.026); eye(0, 0, 'rgba(20,10,10,.85)', 0.03); }
    // (cracks: jagged, branching; dark in the Cloister, veins of white calcite in the Courtyard, glowing seams in the Sanctuary)
    { const nC = Math.max(1, Math.round(wd * (lf ? 0.25 : 0.45))), ST = L === 'sanc' ? [[0.15, 'rgba(191,103,93,.2)'], [0.045, 'rgba(224,138,126,.62)'], [0.016, 'rgba(255,206,190,.85)']] : L === 'calc' ? [[0.03, 'rgba(30,30,60,.45)'], [0.05, 'rgba(214,210,250,.1)'], [0.018, 'rgba(236,232,252,.42)']] : [[0.035, 'rgba(46,32,24,.55)'], [0.014, 'rgba(26,16,12,.7)']];
      g.lineJoin = 'miter'; g.lineCap = 'round';
      for (let q = 0; q < nC; q++) { let x = xa + 0.4 + hh(q, i, S + 61) * Math.max(0.1, xb - xa - 0.8); const tp = topAt(x), b = botAt(x); if (b - tp < 1.4) continue; let y = tp + 0.5 + hh(q, i, S + 62) * Math.min(1.5, (b - tp) * 0.4); if (AR.A.some(a => Math.abs(a.cx - x) < a.hw + 0.25 && y < a.ysl + 0.2)) continue;
        const pts = [[x, y]], dr = (hh(q, i, S + 63) - 0.5) * 0.5; for (let m = 0; m < 9; m++) { x += dr * 0.25 + (hh(q * 13 + m, i, S + 64) - 0.5) * 0.3; y += 0.1 + 0.16 * hh(q * 13 + m, i, S + 65); if (y > botAt(x) - 0.15) break; pts.push([x, y]); } if (pts.length < 3) continue;
        const br = [], m0 = 1 + Math.floor(hh(q, i, S + 66) * (pts.length - 2)); { let [bx, by] = pts[m0]; br.push([bx, by]); const sg = hh(q, i, S + 67) < 0.5 ? -1 : 1; for (let m = 0; m < 4; m++) { bx += sg * (0.08 + 0.12 * hh(q * 7 + m, i, S + 68)); by += 0.06 + 0.1 * hh(q * 7 + m, i, S + 69); if (by > botAt(bx) - 0.15) break; br.push([bx, by]); } }
        for (const [w, c] of ST) { (L === 'calc' ? k.curve : k.line)(pts, w, c); if (br.length > 2) (L === 'calc' ? k.curve : k.line)(br, w * 0.7, c); }
        if (L === 'clst') { g.save(); g.translate(Math.max(1, U(0.02)), Math.max(1, U(0.025))); k.line(pts, 0.012, 'rgba(255,236,200,.22)'); g.restore(); } } }
    // (fallen column drums lodged in the broken rock lower down: the shaft running back into the stone, its fluted end towards us)
    const nD = lf ? 1 : clamp(Math.round(wd * 0.12), 1, 3); for (let q = 0; q < nD * 3 && q < 12; q++) { if (q >= nD && hh(q, i, S + 1) > 0.3) continue; const x = xa + 0.6 + hh(q, i, S + 2) * Math.max(0.1, xb - xa - 1.2), tp = topAt(x), b = botAt(x); if (b - tp < 2.3) continue;
      const y = tp + lerp(Math.min(2.2, (b - tp) * 0.55), b - tp - 0.55, hh(q, i, S + 3)), r = 0.17 + 0.09 * hh(q, i, S + 4), Ln = 0.35 + 0.4 * hh(q, i, S + 5), dir = hh(q, i, S + 6) < 0.5 ? -1 : 1, tl = (hh(q, i, S + 7) - 0.5) * 0.3;
      if (AR.A.some(a => Math.abs(a.cx - x) < a.hw + 0.5 && y < a.ysl + 0.5)) continue; if (b - y < r + 0.25) continue;
      const ex = x + dir * Ln, ey = y + tl * Ln; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(WX((x + ex) / 2 + 0.04), WY((y + ey) / 2 + r * 0.95), U(Ln * 0.6 + r * 0.6), U(r * 0.35), 0, 0, TAU); g.fill();
      g.fillStyle = k.lin(0, y - r, 0, y + r, [[0, CL[0]], [0.35, CL[1]], [0.75, CL[2]], [1, CL[3]]]); k.P([[x, y - r], [ex, ey - r * 0.98], [ex, ey + r * 0.98], [x, y + r]]); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = Math.max(1, U(0.012)); g.beginPath(); for (const f of [-0.55, -0.15, 0.25, 0.65]) { g.moveTo(WX(x), WY(y + f * r)); g.lineTo(WX(ex), WY(ey + f * r)); } g.stroke();
      g.fillStyle = CL[1]; g.beginPath(); g.ellipse(WX(ex), WY(ey), U(r * 0.42), U(r), 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = Math.max(1, U(0.014)); g.stroke();
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let m = 0; m < 10; m++) { const an = m / 10 * TAU; g.beginPath(); g.ellipse(WX(ex + Math.cos(an) * r * 0.36), WY(ey + Math.sin(an) * r * 0.86), U(0.022), U(0.04), 0, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(WX(ex - r * 0.1), WY(ey - r * 0.25), U(r * 0.16), U(r * 0.4), 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = Math.max(1, U(0.02)); g.beginPath(); g.moveTo(WX(x), WY(y - r)); for (let m = 1; m <= 5; m++) g.lineTo(WX(x + (hh(q * 7 + m, i, S + 8) - 0.5) * 0.08), WY(y - r + 2 * r * m / 5)); g.stroke(); }   // (where it runs into the rock, ragged)
    g.fillStyle = k.lin(0, K.ymax - 1.3, 0, K.ymax + 0.2, [[0, C(P.foot, 0)], [1, C(P.foot, L === 'sanc' ? 0.3 : 0.28)]]); g.fillRect(WX(K.bx0 - 1), WY(K.ymax - 1.3), U(wd + 2), U(1.5)); }   // (the foot lost in the land's haze; the Sanctuary's ember)
  for (const L of ['clst', 'calc', 'sanc']) XT.F[L] = (K, k) => { if (off()) return bypass(XT.F, L, () => SI.LKA.face(L, K)); const AR = arcade(L, K); pass(L, K, AR); extras(L, K, k, AR); };
  /* ---- the Courtyard's hangs: calcite dripstone and the ochre lamps (the stone veils read as more curtains) ---- */
  XT.H.calc = (K, k) => { if (off()) return bypass(XT.H, 'calc', () => SI.LKA.hang('calc', K));
    const { g, U, WX, WY, i, sd0, wd, botAt } = K, S = sd0 + 5400, rnd = (q, s) => hh(q, i, S + s);
    for (const [x, b, q] of k.tips(0.42, 0.8, 1)) { const n = 1 + Math.floor(rnd(q, 2) * 3); for (let m = 0; m < n; m++) { const sx = x + (m - (n - 1) / 2) * 0.13 + (rnd(q * 5 + m, 3) - 0.5) * 0.06, sb = botAt(sx) - 0.08, Ln = (0.25 + 0.75 * rnd(q * 5 + m, 4)) * (m === Math.floor(n / 2) ? 1.3 : 0.75), w = 0.045 + 0.04 * rnd(q * 5 + m, 5);   // (a stalactite of calcite: rings of growth, lit on the left, a bead of water at its tip)
        const P0 = [[sx - w, sb], [sx + w, sb], [sx + w * 0.35, sb + Ln * 0.75], [sx + 0.004, sb + Ln], [sx - w * 0.3, sb + Ln * 0.72]]; k.P(P0); g.fillStyle = k.lin(sx - w, 0, sx + w, 0, [[0, '#E8E4F6'], [0.4, '#BEBAD8'], [1, '#5E5C86']]); g.fill();
        g.strokeStyle = 'rgba(20,20,40,.45)'; g.lineWidth = Math.max(1, U(0.01)); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); for (let r2 = 0.2; r2 < 0.8; r2 += 0.18) { const yy = sb + Ln * r2, ww = w * (1 - r2 * 0.75); g.moveTo(WX(sx - ww), WY(yy)); g.quadraticCurveTo(WX(sx), WY(yy + 0.02), WX(sx + ww), WY(yy)); } g.stroke();
        g.fillStyle = 'rgba(236,240,255,.9)'; g.beginPath(); g.arc(WX(sx + 0.004), WY(sb + Ln + 0.025), Math.max(1, U(0.018)), 0, TAU); g.fill(); } }
    const T2 = k.tips(1.6, 0.75, 11); let nL = 0; for (const [x0, b, q] of T2) { if (nL >= Math.max(1, Math.round(wd * 0.18))) break; const x = x0 + 0.35 * (rnd(q, 12) - 0.5), L2 = 0.5 + 0.7 * rnd(q, 13); if (!k.free(x, b + L2, 0.3)) continue; nL++; k.chain(x, botAt(x) - 0.05, x, b + L2, 'rgba(161,142,101,.95)', 'rgba(230,210,160,.7)'); lantern(K, k, x, b + L2, 0.11, [196, 160, 100], [120, 100, 70]); }
    rocks(K, k, 1 + Math.round(wd * 0.2), ['#8C88B4', '#2A2A48'], 'rgba(220,214,240,.45)', 15); };
  return { installed: true, STATS, RP, course };
})();
