/* ---------- v620 LK: Rift 10's own island art (the Sea of Fallen Colours: its three fight lands' rims, faces, keels, hangs and light) ----------
   The user (for Rift 8 and 9, then "move onto rift 10 and do the same redesign"): "polish off all the backgrounds ... I want more
   details and beautiful background ... be extra attentive and creative ... make this the best possible result."
   Rift 10's fight stages float over open void (island stages, lands gshr / prsm / hued); this file gives their islands the art Rift 8's
   and 9's got in v619 (20zzk3e's LKA): plugged into LKA through its XT table (keels by GPAL[land].ks, the rest by land key), baked once
   with each island, gated to the three lands by GPAL.<land>.lk; nothing here runs for any other land. Each land in the rift's own
   language (20zo3 colours props: bleached driftwood and grey lighthouses; glass coral and prisms; star coral, hue blooms and void pearls):
     gshr  the Grey Shore: drained ash-grey sand rims with ripple marks, salt crust and damp edges, pebbles, shells (scallops, whelks,
           a razor shell) and wrack along them, a faint hint of colour seeping in a few hairline cracks; a keel of weathered sea rock in
           strata, honeycomb weathering, barnacles under the lip, salt streaks, a bleached driftwood log caught in it; grey kelp and old
           fishing nets (glass floats, a cork, rope) hanging beneath, pale driftwood tangled in them; water dripping from the kelp.
     prsm  the Prism Reefs: glass reef rims (cells of clear glass, prismatic fringes at their joints, polyps, caustic light), prism
           crystals bursting from the edges each casting a little rainbow; a keel of translucent coral lit from within (light cores,
           coral branching inside, refracted bands of colour, glass facets); glass coral and prisms on threads hanging beneath,
           rainbows fanning from them; sparkles twinkling at their tips.
     hued  the Deep of the Fallen Colour: dark abyssal rock rims with bioluminescent spots and veins of the fallen colour, glowing
           anemones and shards of colour at the edges; a keel of black rock with stalactite fingers, colour streaming down it in veins,
           clusters of light; glowing tendrils with beads of light, lantern bulbs on stalks, feather fronds and veil sacs hanging
           beneath; motes of colour drifting, the bulbs breathing light.
   The 2D frame adds only what moves (anchors of kind 10 and over, LKA.anim): drips, a mote of colour now and then, glints, motes,
   the bulbs' breath; one fillRect or a cached glow each, nothing allocated, still under reduceMotion (the caller), thinned under lowFx.
   API (global COL_LOOK): installed (true when plugged in), HUE. */
var COL_LOOK = (() => {
  const SI = typeof STORM_ISLES_GL !== 'undefined' ? STORM_ISLES_GL : null; if (!SI || !SI.LKA || !SI.LKA.XT) return { installed: false };
  const XT = SI.LKA.XT, XH = SI.LKA.XH, C = (c, a) => XH.C([Math.round(c[0]), Math.round(c[1]), Math.round(c[2])], a), { vr, pebble, PB, edgeShade, lit, mixO, crystal, vn2, fb2, vn1, hh, ss, lerp, clamp, TAU, BAND, lip } = XH;
  const fr = v => v - Math.floor(v);
  // the fallen colours (the rift's six hues, 20zo4's HUE), cyclic: HC(u) into o (0..1 around the wheel)
  const HUE = [[255, 92, 122], [255, 159, 67], [255, 227, 122], [95, 224, 160], [79, 184, 255], [176, 124, 255]];
  const HC = (u, o) => { const v = fr(u) * 6, j = Math.floor(v), f = v - j, a = HUE[j % 6], b = HUE[(j + 1) % 6]; o[0] = a[0] + (b[0] - a[0]) * f; o[1] = a[1] + (b[1] - a[1]) * f; o[2] = a[2] + (b[2] - a[2]) * f; return o; };
  const HS = (u, a) => { const o = HC(u, [0, 0, 0]); return `rgba(${o[0] | 0},${o[1] | 0},${o[2] | 0},${a})`; };
  const HO = [0, 0, 0];
  // a round spot in a cell (bake time only): its distance from the centre over its radius (SP[0]), its hash (SP[1]); -1 when none here
  const SP = [0, 0];
  const spot = (x, y, f, s, p, rm) => { const X = x * f, Y = y * f, cx = Math.floor(X), cy = Math.floor(Y); if (hh(cx, cy, s) > p) return -1; const r = (rm || 0.12) * (0.5 + 0.5 * hh(cx, cy, s + 1)), px = cx + 0.5 + (hh(cx, cy, s + 2) - 0.5) * 0.4, py = cy + 0.5 + (hh(cx, cy, s + 3) - 0.5) * 0.4, dx = X - px, dy = Y - py; SP[0] = Math.sqrt(dx * dx + dy * dy) / r; SP[1] = hh(cx, cy, s + 4); return SP[0]; };
  // nearest two cells (Worley) at (x, y): W2[0] the edge distance (f2 - f1), W2[1] the cell's hash, W2[2] f1
  const W2 = [0, 0, 0];
  const cells = (x, y, s) => { const ix = Math.floor(x), iy = Math.floor(y); let d1 = 9, d2 = 9, id = 0; for (let jy = -1; jy <= 1; jy++) for (let jx = -1; jx <= 1; jx++) { const qx = ix + jx, qy = iy + jy, dx = qx + hh(qx, qy, s) - x, dy = qy + hh(qx, qy, s + 1) - y, dd = dx * dx + dy * dy; if (dd < d1) { d2 = d1; d1 = dd; id = hh(qx, qy, s + 2); } else if (dd < d2) d2 = dd; } W2[0] = Math.sqrt(d2) - Math.sqrt(d1); W2[1] = id; W2[2] = Math.sqrt(d1); return W2; };

  /* ======================= the rims, per pixel (LKA.band paints them, sharp, round every edge over the void) ======================= */
  lip.gshr = (x, y, me, q, o) => { const d = me ? -q : q, t = 0.6 * vr(x * 3.1, y * 3.1, 331) + 0.4 * vr(x * 7.7, y * 7.7, 332);
    o[0] = lerp(150, 204, t); o[1] = lerp(148, 202, t); o[2] = lerp(150, 203, t);
    // ripple marks in the sand: long soft ridges, wavering, a lit flank and a shaded one
    { const w = (x * 0.7 + y * 2.4 + 1.6 * vn2(x * 0.6, y * 0.6, 333)) * 4.6, rp = Math.sin(w), k = 0.5 + 0.5 * vn2(x * 0.9 + 3, y * 0.9, 334); o[0] += (rp * 9 + Math.cos(w) * 5) * k; o[1] += (rp * 9 + Math.cos(w) * 5) * k; o[2] += (rp * 9 + Math.cos(w) * 5) * k; }
    { const sp = vr(x * 17, y * 17, 335); if (sp > 0.8) { o[0] += 12; o[1] += 12; o[2] += 12; } else if (sp < 0.18) { o[0] -= 14; o[1] -= 14; o[2] -= 12; } }   // (grains, light and dark)
    // the damp band along the edge over the void: the sand darker where the spray reaches it
    if (!me) { const dm = (1 - ss(0.03, 0.22 + 0.1 * vn2(x * 1.3, y * 1.3, 336), d)) * 0.38; lit(o, 1 - dm * 0.55); o[2] += 6 * dm; }
    // salt crust in patches: chalky white, crazed into little plates, glinting
    { const n = fb2(x * 1.5, y * 1.5, 337) + (me ? -0.08 : 0.1 * (1 - ss(0.05, 0.3, d))); if (n > 0.64) { const k = ss(0.64, 0.7, n), W = cells(x * 9, y * 9, 338); mixO(o, [232, 232, 228], 0.78 * k); if (W[0] < 0.07) lit(o, 1 - 0.14 * k); else if (W[1] > 0.9 && W[2] < 0.25) { o[0] += 18 * k; o[1] += 18 * k; o[2] += 20 * k; } } }
    // pebbles: slate, pale flint, warm grey, each lit from the upper left with its shadow
    { const pk = pebble(x, y, 4.2, 341, 0.15); if (pk === 1) { const h = PB[1], k = 0.78 + 0.36 * PB[0], c0 = h < 0.4 ? [86, 88, 96] : h < 0.75 ? [194, 192, 188] : [146, 138, 130]; o[0] = c0[0] * k; o[1] = c0[1] * k; o[2] = c0[2] * k; } else if (pk === 2) lit(o, 1 - 0.28 * PB[0]); }
    // a faint hint of colour seeping up through a few hairline cracks
    { const g0 = fb2(x * 0.42 + 9, y * 0.42, 343); if (g0 > 0.66) { const v = Math.abs(vn2(x * 3.6 + 1.7, y * 3.6 + 5.1, 345) - 0.5), w = 0.014 * ss(0.66, 0.76, g0) * ss(0.35, 0.6, vn2(x * 1.1, y * 1.1, 347)); if (v < w * 3.5) { HC(x * 0.11 + y * 0.07 + vn2(x * 0.4, y * 0.4, 346) * 0.5, HO); if (v < w) { lit(o, 0.78); mixO(o, HO, 0.5 * (1 - v / w)); } else { const k = (w * 3.5 - v) / (w * 2.5); mixO(o, HO, 0.08 * k * k); } } } }
    edgeShade(o, me, d); };
  lip.prsm = (x, y, me, q, o) => { const d = me ? -q : q, W = cells(x * 3.3, y * 3.3, 351), e = W[0], id = W[1], c1 = W[2], t = vr(x * 6, y * 6, 352);
    // cells of clear reef glass: aqua to white, the deeper ones bluer, a few tinted by the prisms
    o[0] = lerp(120, 206, 0.35 + 0.4 * id + 0.25 * t); o[1] = lerp(206, 246, 0.35 + 0.4 * id + 0.25 * t); o[2] = lerp(220, 252, 0.35 + 0.4 * id + 0.25 * t);
    if (id > 0.82) { HC(id * 7.3, HO); mixO(o, HO, 0.22); }
    { const k = 1 - ss(0, 0.62, c1); o[0] += 26 * k; o[1] += 22 * k; o[2] += 14 * k; }   // (light gathered in each cell's heart)
    // a caustic net: bright threads wandering over the glass
    { const cs = 1 - Math.abs(2 * vn2(x * 4.4 + 1.3 * vn2(x * 1.2, y * 1.2, 353), y * 4.4, 354) - 1); if (cs > 0.88) { const k = ss(0.88, 0.97, cs); o[0] += 34 * k; o[1] += 30 * k; o[2] += 22 * k; } }
    // the joints between cells: a bright edge, a rainbow fringe beside it (the glass splitting the light)
    if (e < 0.05) { const k = 1 - e / 0.05; mixO(o, [250, 255, 255], 0.75 * k); } else if (e < 0.13) { const k = 1 - (e - 0.05) / 0.08; HC(e * 6 + x * 0.12 + y * 0.05, HO); mixO(o, HO, 0.34 * k); }
    // polyps: round pores, a darker teal cup with a bright lip
    { const s = spot(x, y, 9, 355, 0.3, 0.2); if (s >= 0 && s < 1.25) { if (s < 0.75) mixO(o, [64, 150, 172], 0.55 * (1 - s / 0.75) + 0.2); else { const k = 1 - Math.abs(s - 1) / 0.25; mixO(o, [240, 255, 255], 0.5 * k); } } }
    edgeShade(o, me, d); };
  lip.hued = (x, y, me, q, o) => { const d = me ? -q : q, t = 0.62 * vr(x * 3.4, y * 3.4, 361) + 0.38 * vr(x * 8.6, y * 8.6, 362);
    o[0] = lerp(16, 58, t); o[1] = lerp(14, 52, t); o[2] = lerp(34, 92, t);
    { const k = ss(0.62, 0.84, vr(x * 13, y * 13, 363)) * 16; o[0] += k * 0.8; o[1] += k * 0.8; o[2] += k * 1.3; }   // (a crust of tiny nodules, a cold sheen on them)
    // veins of the fallen colour, its hue shifting along them, a soft halo of it
    { const v = Math.abs(vn2(x * 2.2 + 3.1, y * 2.2 + 7.3, 364) - 0.5), w = (0.014 + 0.01 * vn2(x * 0.8, y * 0.8, 365)) * ss(0.38, 0.62, vn2(x * 0.6 + 4, y * 0.6, 368)); if (w > 0.002 && v < w * 3.2) { HC(x * 0.09 - y * 0.06 + vn2(x * 0.5, y * 0.5, 366) * 0.7, HO); if (v < w) { const k = 1 - v / w; mixO(o, HO, 0.92 * Math.min(1, k * 1.5)); if (k > 0.7) mixO(o, [255, 250, 255], 0.35 * (k - 0.7) / 0.3); } else { const k = (w * 3.2 - v) / (w * 2.2); o[0] += HO[0] * 0.2 * k * k; o[1] += HO[1] * 0.2 * k * k; o[2] += HO[2] * 0.2 * k * k; } } }
    // bioluminescent spots: cyan, magenta and pale gold beads with their glow
    { const s = spot(x, y, 5.2, 367, 0.1, 0.13); if (s >= 0 && s < 2.4) { const h = SP[1], c0 = h < 0.45 ? [110, 255, 226] : h < 0.85 ? [236, 120, 255] : [255, 230, 150]; if (s < 1) { mixO(o, c0, 0.85); if (s < 0.45) mixO(o, [255, 255, 255], 0.6 * (1 - s / 0.45)); } else { const k = (2.4 - s) / 1.4; o[0] += c0[0] * 0.22 * k * k; o[1] += c0[1] * 0.22 * k * k; o[2] += c0[2] * 0.22 * k * k; } } }
    edgeShade(o, me, d); };
  BAND.gshr = { w0: 0.05, w1: 0.08, t0: 0.47, t1: 0.3, i0: 0.14, i1: 0.32, ib: 0.1, ol: 0.03 };
  BAND.prsm = { w0: 0.04, w1: 0.07, t0: 0.47, t1: 0.26, i0: 0.1, i1: 0.26, ib: 0.07, ol: 0.035 };
  BAND.hued = { w0: 0.04, w1: 0.08, t0: 0.47, t1: 0.28, i0: 0.1, i1: 0.26, ib: 0.06, ol: 0.04 };

  /* ======================= the keels (botAt for each land; Q: LKA's keel frame) ======================= */
  XT.K.shore = (x, Q) => { const kx = (x - Q.kc) / Q.hw, e = Math.min(x - Q.xa, Q.xb - x), tp = Math.max(Q.topAt(x), Q.topS(x)), tn = Q.tpN(tp, x), Dk = Q.Dk, i = Q.i, sd = Q.sd0, wd = Q.wd, k2 = Math.max(0, 1 - kx * kx);   // (a weathered sea rock: broad rounded lobes, a stack's drip point here and there)
    const prof = Math.pow(k2, 0.55), base = Q.kref(tn) + 0.3 + Dk * Q.kfac(tn) * prof * (0.72 + 0.45 * vn1(x * 0.55, sd + 5));
    const sc = x / 0.95 + 0.45 * vn1(x * 0.3, sd + 801), j = Math.floor(sc), u = sc - j, lob = Math.pow(Math.sin(Math.PI * u), 0.65) * (0.12 + 0.34 * hh(j, i, sd + 803)) * (0.4 + 0.6 * prof);
    const q = Math.floor(x * 2.6), uq = x * 2.6 - q, drip = hh(q, i, sd + 805) < 0.13 ? (0.35 + 0.7 * hh(q, i, sd + 807)) * Math.pow(Math.max(0, 1 - Math.abs(2 * uq - 1)), 1.6) : 0;
    return Math.max(tp + 0.25, lerp(tp + 0.32, base, ss(0, Math.max(1, Math.min(wd * 0.32, Dk * 0.8)), e)) + (lob + drip * prof) * ss(0, 0.7, e)); };
  XT.K.reef = (x, Q) => { const kx = (x - Q.kc) / Q.hw, e = Math.min(x - Q.xa, Q.xb - x), tp = Math.max(Q.topAt(x), Q.topS(x)), tn = Q.tpN(tp, x), Dk = Q.Dk, i = Q.i, sd = Q.sd0, wd = Q.wd, k2 = Math.max(0, 1 - kx * kx);   // (a mass of glass coral: rounded bulbs, branching fingers reaching down)
    const prof = Math.pow(k2, 0.65), base = Q.kref(tn) + 0.25 + Dk * Q.kfac(tn) * prof * (0.7 + 0.5 * vn1(x * 0.6, sd + 5));
    const sc = x / 0.72 + 0.5 * vn1(x * 0.4, sd + 811), j = Math.floor(sc), u = sc - j, bulb = Math.sqrt(Math.max(0, 1 - (2 * u - 1) * (2 * u - 1))) * (0.12 + 0.3 * hh(j, i, sd + 813));
    const f = x * 3.4, q = Math.floor(f), uq = f - q, fing = hh(q, i, sd + 815) < 0.26 ? (0.45 + 1.0 * hh(q, i, sd + 817)) * Math.pow(Math.max(0, 1 - Math.abs(2 * uq - 1)), 2.4) : 0;
    return Math.max(tp + 0.2, lerp(tp + 0.28, base, ss(0, Math.max(0.9, Math.min(wd * 0.3, Dk * 0.75)), e)) + (bulb * 0.8 + fing * (0.3 + 0.7 * prof)) * ss(0, 0.6, e)); };
  XT.K.abyss = (x, Q) => { const kx = (x - Q.kc) / Q.hw, e = Math.min(x - Q.xa, Q.xb - x), tp = Math.max(Q.topAt(x), Q.topS(x)), tn = Q.tpN(tp, x), Dk = Q.Dk, i = Q.i, sd = Q.sd0, wd = Q.wd, k2 = Math.max(0, 1 - kx * kx);   // (black abyssal rock, jagged, stalactite fingers dripping from it)
    const prof = Math.pow(k2, 0.7), base = Q.kref(tn) + 0.2 + Dk * Q.kfac(tn) * prof * (0.7 + 0.6 * vn1(x * 0.55, sd + 5));
    const spk = Q.toothAt(x) * (0.7 + 1.2 * prof), saw = (1 - Math.abs(((x * 2.9 + hh(Math.floor(x * 2.9), i, sd + 13) * 0.6) % 1) * 2 - 1)) * 0.26 * ss(0, 0.5, e);
    const f = x * 4.6, q = Math.floor(f), uq = f - q, st = hh(q, i, sd + 821) < 0.15 ? (0.6 + 1.5 * hh(q, i, sd + 823)) * Math.pow(Math.max(0, 1 - Math.abs(2 * uq - 1)), 1.8) : 0;
    return Math.max(tp + 0.18, lerp(tp + 0.25, base, ss(0, Math.max(0.9, Math.min(wd * 0.3, Dk * 0.7)), e)) + spk * ss(0, 0.6, e) + saw + st * ss(0.3, 1, e) * (0.35 + 0.65 * prof)); };

  /* ======================= shared bits for the faces and hangs ======================= */
  const frame = K => { const S = K.sd0 + 1300, rnd = (q, s) => hh(q, K.i, S + s), at = (q, s) => { const x = K.xa + 0.1 + rnd(q, s) * Math.max(0.1, K.xb - K.xa - 0.2); return [x, K.topAt(x), K.botAt(x)]; }; return { S, rnd, at }; };
  const footFade = (K, k, c, a, h) => { const { g, U, WX, WY, bx0, wd, ymax } = K; g.fillStyle = k.lin(0, ymax - h, 0, ymax + 0.2, [[0, C(c, 0)], [1, C(c, a)]]); g.fillRect(WX(bx0 - 1), WY(ymax - h), U(wd + 2), U(h + 0.3)); };
  const rimLight = (K, c, a, w) => { const { g, U, WX, WY } = K; g.lineJoin = 'round'; g.strokeStyle = C(c, a); g.lineWidth = Math.max(1, U(w)); g.beginPath(); K.bots.forEach(([x, b], q) => q ? g.lineTo(WX(x), WY(b)) : g.moveTo(WX(x), WY(b))); g.stroke(); };
  // a wavy band under the rim, following its line (strata, a crust): o0 its depth under the rim, h its height
  const band = (K, o0, h, fill, edge, wav, s, ew) => { const { g, U, WX, WY, xa, xb, topS } = K; g.beginPath(); for (let x = xa - 0.2; x <= xb + 0.2001; x += 0.125) { const y = topS(x) + o0 + (vn1(x * 1.1, s) - 0.5) * wav; if (x === xa - 0.2) g.moveTo(WX(x), WY(y)); else g.lineTo(WX(x), WY(y)); }
    for (let x = xb + 0.2; x >= xa - 0.2001; x -= 0.125) { const y = topS(x) + o0 + h * (0.7 + 0.6 * vn1(x * 2.3, s + 1)) + (vn1(x * 1.1, s) - 0.5) * wav; g.lineTo(WX(x), WY(y)); } g.closePath(); g.fillStyle = fill; g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = Math.max(1, U(ew || 0.025)); g.stroke(); } };
  // a curve bending under gravity from (x0, y0): n points, its length L, swaying sideways by sw (a frond, a strand, a tendril)
  const strand = (x0, y0, L, sw, n, ph, fq) => { const P = []; for (let m = 0; m <= n; m++) { const u = m / n; P.push([x0 + Math.sin(u * (fq || 2.2) * Math.PI + ph) * sw * u + sw * 0.3 * u * u, y0 + u * L]); } return P; };
  // a ribbon along a polyline: wide at its root, narrowing to w1 (filled, its two edges offset along the normal)
  const ribbon = (K, k, P, w0, w1, fill) => { const { g, WX, WY } = K, Lf = [], Rt = []; for (let m = 0; m < P.length; m++) { const a = P[Math.max(0, m - 1)], b = P[Math.min(P.length - 1, m + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1, w = lerp(w0, w1, m / (P.length - 1)), nx = -dy / dl * w, ny = dx / dl * w; Lf.push([P[m][0] + nx, P[m][1] + ny]); Rt.push([P[m][0] - nx, P[m][1] - ny]); }
    g.beginPath(); Lf.forEach(([x, y], m) => m ? g.lineTo(WX(x), WY(y)) : g.moveTo(WX(x), WY(y))); for (let m = Rt.length - 1; m >= 0; m--) g.lineTo(WX(Rt[m][0]), WY(Rt[m][1])); g.closePath(); g.fillStyle = fill; g.fill(); return [Lf, Rt]; };
  const star4 = (K, k, x, y, s, col) => { const { g } = K; g.fillStyle = col; k.P([[x, y - s], [x + s * 0.13, y], [x, y + s], [x - s * 0.13, y]]); g.fill(); k.P([[x - s, y], [x, y - s * 0.13], [x + s, y], [x, y + s * 0.13]]); g.fill(); };
  // the rims' edges over the void (as LKA.rim's each: a point on the edge, its outward normal)
  const NX = [1, -1, 0, 0], NY = [0, 0, 1, -1];
  const eachEdge = (K, S, p, fn) => { const BX = K.box; for (const [x, y, d] of K.ed) { if (BX && (x < BX[0] || x > BX[2] || y < BX[1] || y > BX[3])) continue; const q = (x * 31 + y * 17) * 4 + d; if (hh(q, 1, S) > p) continue; const nx = NX[d], ny = NY[d], al = (hh(q, 2, S) - 0.5) * 0.8; fn(x + 0.5 + nx * 0.5 - ny * al, y + 0.5 + ny * 0.5 + nx * al, nx, ny, q, d); } };

  /* ======================= the Grey Shore ======================= */
  XT.F.gshr = (K, k) => { const { g, U, WX, WY, lf, wd, xa, xb, ymax, topAt, topS, botAt } = K, { S, rnd, at } = frame(K);
    // strata: layers of paler sandstone and dark slate following the rim; each hard layer juts a little (a lit top line, a shadow under it)
    const TB = [[0.3, 0.2, [222, 220, 214], 0.2], [0.58, 0.34, [64, 64, 72], 0.2], [1.0, 0.18, [210, 204, 194], 0.18], [1.28, 0.46, [58, 58, 68], 0.18], [1.86, 0.24, [200, 196, 190], 0.15], [2.22, 0.6, [52, 52, 62], 0.17], [2.98, 0.28, [186, 184, 180], 0.12], [3.4, 0.7, [44, 44, 54], 0.16]];
    const tS = x => { let a = 0; for (let d = -0.6; d <= 0.6001; d += 0.2) a += topS(clamp(x + d, xa, xb)); return a / 7; };   // (the rim's line smoothed, so the layers do not step with the tiles)
    const lay = (o0, h, s, x) => { const y = tS(x) + o0 + (vn1(x * 0.8, s) - 0.5) * 0.24 + (vn1(x * 2.6, s + 7) - 0.5) * 0.05; return [y, y + h * (0.75 + 0.5 * vn1(x * 0.9, s + 1))]; };
    TB.forEach(([o0, h, col, a], m) => { const s = S + 11 + m * 3, top = [], bot = []; for (let x = xa - 0.2; x <= xb + 0.2001; x += 0.125) { const [y0, y1] = lay(o0, h, s, x); top.push([x, y0]); bot.push([x, y1]); }
      g.beginPath(); top.forEach(([x, y], j) => j ? g.lineTo(WX(x), WY(y)) : g.moveTo(WX(x), WY(y))); for (let j = bot.length - 1; j >= 0; j--) g.lineTo(WX(bot[j][0]), WY(bot[j][1])); g.closePath(); g.fillStyle = C(col, a); g.fill();
      const lt = col[0] > 120; k.line(top, lt ? 0.022 : 0.016, lt ? 'rgba(244,244,240,.34)' : 'rgba(20,20,28,.32)'); if (lt) { g.save(); g.translate(0, U(0.035)); k.line(bot, 0.04, 'rgba(24,24,32,.26)'); g.restore(); } });
    // water stains: soft dark runnels down the face from under each jutting layer
    for (let q = 0; q < Math.round(wd * 1.3); q++) { const x = xa + 0.15 + rnd(q, 81) * (xb - xa - 0.3), y0 = topS(x) + 0.3 + rnd(q, 82) * 1.2, L = 0.5 + 1.4 * rnd(q, 83), w = 0.03 + 0.07 * rnd(q, 84); if (y0 > botAt(x) - 0.3) continue; g.fillStyle = k.lin(0, y0, 0, y0 + L, [[0, 'rgba(30,30,40,.2)'], [1, 'rgba(30,30,40,0)']]); k.P([[x - w, y0], [x + w, y0], [x + w * 0.5, y0 + L * 0.6], [x + w * 0.15, y0 + L], [x - w * 0.2, y0 + L], [x - w * 0.6, y0 + L * 0.5]]); g.fill(); }
    // hollows worn by the sea: rounded scoops, dark inside, the light caught on their lower lip
    for (let q = 0; q < Math.round(wd * 0.35); q++) { const [x, tp, b] = at(q, 91); if (b - tp < 1.3) continue; const y = tp + 0.7 + rnd(q, 92) * (b - tp - 1.3), rx = 0.22 + 0.3 * rnd(q, 93), ry = rx * (0.5 + 0.25 * rnd(q, 94)); if (y + ry > botAt(x) - 0.15) continue;
      { const gr = g.createRadialGradient(WX(x - rx * 0.25), WY(y - ry * 0.35), U(rx * 0.1), WX(x), WY(y), U(rx)); gr.addColorStop(0, 'rgba(14,14,22,.62)'); gr.addColorStop(0.7, 'rgba(30,30,40,.4)'); gr.addColorStop(1, 'rgba(40,40,50,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(WX(x), WY(y), U(rx), U(ry), 0, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(236,236,232,.42)'; g.lineWidth = Math.max(1, U(0.025)); g.beginPath(); g.ellipse(WX(x), WY(y), U(rx * 0.95), U(ry * 0.92), 0, 0.25, 2.7); g.stroke(); }
    // honeycomb weathering (tafoni): packed cells, each a pit with a lit lower lip and a thin dark crest
    const nT = Math.round(wd * (lf ? 0.3 : 0.5)); for (let q = 0; q < nT; q++) { const [x, tp, b] = at(q, 21); if (b - tp < 1) continue; const cy = tp + 0.45 + rnd(q, 22) * (b - tp - 0.9), R = 0.22 + 0.22 * rnd(q, 23), cs = 0.11 + 0.05 * rnd(q, 24);
      for (let gy = -R; gy <= R; gy += cs * 1.5) for (let gx = -R * 1.4; gx <= R * 1.4; gx += cs * 1.75) { const ox = gx + (Math.round(gy / (cs * 1.5)) % 2 ? cs * 0.87 : 0), dd = Math.hypot(ox / 1.4, gy) / R; if (dd > 1) continue; const hq = Math.round((gx + gy * 7) * 50), px = x + ox + (hh(q, hq, S + 25) - 0.5) * cs * 0.45, py = cy + gy + (hh(q, hq, S + 26) - 0.5) * cs * 0.3, r = cs * (0.5 + 0.2 * hh(q, hq, S + 27)) * (1 - 0.55 * dd * dd); if (py > botAt(px) - 0.08 || r < 0.012) continue;
        g.fillStyle = 'rgba(22,22,30,.58)'; g.beginPath(); g.ellipse(WX(px), WY(py), U(r * 1.1), U(r * 0.9), 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(232,232,228,.4)'; g.lineWidth = Math.max(1, U(0.012)); g.beginPath(); g.ellipse(WX(px), WY(py), U(r * 1.1), U(r * 0.9), 0, 0.2, 2.8); g.stroke(); } }
    // salt streaks: chalky white run down from under the lip, fading
    for (let q = 0; q < Math.round(wd * 1.1); q++) { const x = xa + 0.2 + rnd(q, 31) * (xb - xa - 0.4), y0 = topS(x) + 0.08, L = 0.4 + 1.1 * rnd(q, 32), w = 0.02 + 0.05 * rnd(q, 33); g.fillStyle = k.lin(0, y0, 0, y0 + L, [[0, 'rgba(244,244,240,.55)'], [0.5, 'rgba(230,230,226,.22)'], [1, 'rgba(220,220,216,0)']]); g.beginPath(); g.moveTo(WX(x - w), WY(y0)); g.lineTo(WX(x + w), WY(y0)); g.lineTo(WX(x + w * 0.4), WY(y0 + L)); g.lineTo(WX(x - w * 0.3), WY(y0 + L)); g.closePath(); g.fill(); }
    // barnacles crowded under the lip: little volcano cones, a dark slit in each
    for (let x = xa + 0.1; x < xb - 0.1; x += 0.06 + 0.1 * hh(Math.floor(x * 40), K.i, S + 41)) { if (vn1(x * 1.6, S + 42) < 0.42) continue; const j = Math.floor(x * 40), y = topS(x) + 0.22 + 0.5 * hh(j, K.i, S + 43) * hh(j, K.i, S + 45), r = 0.035 + 0.045 * hh(j, K.i, S + 44);
      g.fillStyle = 'rgba(20,20,26,.45)'; g.beginPath(); g.ellipse(WX(x + r * 0.3), WY(y + r * 0.45), U(r * 1.15), U(r * 0.8), 0, 0, TAU); g.fill(); g.fillStyle = k.lin(x - r, y - r, x + r, y + r, [[0, '#F2F0EA'], [1, '#86847F']]); g.beginPath(); g.ellipse(WX(x), WY(y), U(r), U(r * 0.82), 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(60,60,64,.5)'; g.lineWidth = Math.max(1, U(0.008)); g.stroke(); g.fillStyle = 'rgba(34,34,40,.9)'; g.beginPath(); g.ellipse(WX(x), WY(y - r * 0.05), U(r * 0.36), U(r * 0.16), 0, 0, TAU); g.fill(); }
    // a bleached driftwood log caught in the rock, here and there
    if (wd >= 4) { const nL = wd >= 8 ? 2 : 1; for (let q = 0; q < nL; q++) { const [x, tp, b] = at(q, 61); if (b - tp < 1.4) continue; const y = tp + 0.6 + rnd(q, 62) * (b - tp - 1.2), L = 0.9 + 0.8 * rnd(q, 63), a = (rnd(q, 64) - 0.5) * 0.5; log(K, k, x, y, L, 0.1 + 0.04 * rnd(q, 65), a, q); } }
    // the colour seeping through a crack or two (faint: the shore is drained, but not wholly)
    g.lineCap = 'round'; g.lineJoin = 'round'; for (let q = 0; q < (wd >= 3 ? 1 + (wd >= 7 ? 1 : 0) : 0); q++) { let [x, tp, b] = at(q, 71); let y = tp + 0.3; const pts = [[x, y]]; for (let s = 0; s < 7 && y < b - 0.3; s++) { x += (rnd(q * 9 + s, 72) - 0.5) * 0.3; y += 0.18 + 0.2 * rnd(q * 9 + s, 73); pts.push([x, y]); } if (pts.length < 3) continue;
      k.curve(pts, 0.05, 'rgba(20,20,28,.5)'); const h0 = rnd(q, 74); for (let m = 1; m < pts.length; m += 2) k.glow(pts[m][0], pts[m][1], 0.28 + 0.2 * rnd(q * 5 + m, 76), HC(h0 + m * 0.07, [0, 0, 0]), 0.16); for (let m = 0; m + 2 < pts.length; m += 2) { const seg = pts.slice(m, m + 3); k.curve(seg, 0.08, HS(h0 + m * 0.07, 0.1)); k.curve(seg, 0.018, HS(h0 + m * 0.07, 0.6)); } K.LS.push([pts[pts.length - 1][0], pts[pts.length - 1][1], rnd(q, 75) * TAU, 11, h0]); }
    void topAt; footFade(K, k, [26, 26, 34], 0.55, 1.8); rimLight(K, [24, 24, 32], 0.5, 0.06); rimLight(K, [236, 236, 244], 0.22, 0.02); };   // (a dark edge: the grey rock must stand off the grey sky)
  // a log of bleached driftwood (its grain, a knot, its broken ends), lying at angle a (bake time)
  function log(K, k, x, y, L, r, a, q) { const { g, U, WX, WY, i, sd0 } = K, ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v], s = sd0 + 1390;
    g.fillStyle = 'rgba(20,20,26,.35)'; k.P([P(-L / 2, r * 0.6), P(L / 2, r * 0.6), P(L / 2, r * 1.6), P(-L / 2, r * 1.6)]); g.fill();
    const body = []; for (let m = 0; m <= 8; m++) { const u = -L / 2 + L * m / 8; body.push(P(u, -r * (0.9 + 0.2 * hh(q * 9 + m, i, s)))); } for (let m = 8; m >= 0; m--) { const u = -L / 2 + L * m / 8; body.push(P(u, r * (0.9 + 0.2 * hh(q * 9 + m, i, s + 1)))); }
    k.P(body); { const A = P(0, -r), B = P(0, r); g.fillStyle = k.lin(A[0], A[1], B[0], B[1], [[0, '#E8E2D6'], [0.45, '#C6BEB0'], [1, '#7A746C']]); } g.fill(); g.strokeStyle = 'rgba(40,36,34,.55)'; g.lineWidth = Math.max(1, U(0.014)); g.stroke();
    g.strokeStyle = 'rgba(96,90,84,.45)'; g.lineWidth = Math.max(1, U(0.01)); for (let m = 0; m < 4; m++) { const v = -r * 0.6 + r * 1.2 * m / 3; g.beginPath(); for (let n = 0; n <= 6; n++) { const u = -L / 2 + 0.06 + (L - 0.12) * n / 6, p = P(u, v + Math.sin(n * 1.7 + m) * r * 0.08); if (n) g.lineTo(WX(p[0]), WY(p[1])); else g.moveTo(WX(p[0]), WY(p[1])); } g.stroke(); }
    const kn = P((hh(q, i, s + 2) - 0.5) * L * 0.6, -r * 0.1); g.fillStyle = 'rgba(80,72,66,.7)'; g.beginPath(); g.ellipse(WX(kn[0]), WY(kn[1]), U(r * 0.32), U(r * 0.22), a, 0, TAU); g.fill(); g.strokeStyle = 'rgba(236,230,220,.5)'; g.beginPath(); g.ellipse(WX(kn[0]), WY(kn[1]), U(r * 0.45), U(r * 0.32), a, 0, TAU); g.stroke();
    for (const e of [-1, 1]) { const c0 = P(e * L / 2, 0); g.fillStyle = '#D8D0C2'; g.beginPath(); g.ellipse(WX(c0[0]), WY(c0[1]), U(r * 0.35), U(r * 0.92), a, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,110,100,.6)'; g.beginPath(); g.ellipse(WX(c0[0]), WY(c0[1]), U(r * 0.2), U(r * 0.55), a, 0, TAU); g.stroke(); } }
  XT.H.gshr = (K, k) => { const { g, U, WX, WY, i, lf, wd, xa, xb } = K, { S, rnd } = frame(K), LS = K.LS;
    // old fishing nets draped under the keel: a sagging rope, the mesh hanging from it in diamonds, torn here and there, glass floats and a cork
    const NS = k.tips(0.6, 1, 81); let nN = 0; const nMax = clamp(Math.round(wd * 0.2), 1, 3);
    for (let a = 0; a < NS.length && nN < nMax; a++) { const A = NS[a], B = NS.find(o => o[0] > A[0] + 1.3 && o[0] < A[0] + 3.2 && Math.abs(o[1] - A[1]) < 0.7); if (!B || rnd(A[2], 80) > 0.7) continue; a = NS.indexOf(B); const q = A[2], x0 = A[0], x1 = B[0], y0 = A[1] - 0.06, y1 = B[1] - 0.06, sag = 0.35 + 0.45 * rnd(q, 82), depth = 0.8 + 0.9 * rnd(q, 83);
      const nU = Math.max(6, Math.round((x1 - x0) / 0.19)), nV = Math.max(4, Math.round(depth / 0.16)), PT = [];
      for (let v = 0; v <= nV; v++) { const row = []; for (let u = 0; u <= nU; u++) { const s = u / nU, xr = lerp(x0, x1, s), ty = Math.max(lerp(y0, y1, s) + sag * 4 * s * (1 - s), s > 0.04 && s < 0.96 ? K.botAt(clamp(xr, xa, xb)) + 0.06 : -1e9), dv = v / nV, rag = depth * (0.55 + 0.45 * vn1(s * 4 + q, S + 84)), bulge = Math.sin(s * Math.PI) * 0.12 * dv; row.push([lerp(x0, x1, s) + (dv * 0.2) * (s - 0.5) * 0.5, ty + dv * rag + bulge * rag]); } PT.push(row); }
      g.lineCap = 'round'; const mesh = (col, w, off) => { g.strokeStyle = col; g.lineWidth = Math.max(1, U(w)); g.beginPath(); for (let v = 0; v < nV; v++) for (let u = 0; u <= nU; u++) { if ((u + v) % 2) continue; const p = PT[v][u]; for (const du of [-1, 1]) { const uu = u + du; if (uu < 0 || uu > nU || hh(q * 131 + v * 37 + uu * 3 + du, i, S + 85) < 0.07) continue; const dn = PT[v + 1][uu]; g.moveTo(WX(p[0] + off), WY(p[1] + off)); g.lineTo(WX(dn[0] + off), WY(dn[1] + off)); } } g.stroke(); };
      mesh('rgba(14,14,18,.55)', 0.032, 0.014); mesh('rgba(112,106,96,.95)', 0.018, 0); mesh('rgba(214,206,190,.4)', 0.007, -0.006);
      // (the head rope, twisted)
      { const rp = []; for (let u = 0; u <= nU; u++) rp.push(PT[0][u]); k.curve(rp, 0.06, 'rgba(20,18,18,.6)'); k.curve(rp, 0.04, '#8A8276'); k.curve(rp, 0.014, 'rgba(226,218,200,.55)'); }
      // (floats tied along it: grey glass balls in their string, and a cork)
      for (let m = 1; m < 4; m++) { const u = Math.round(nU * (m / 4 + (rnd(q * 3 + m, 86) - 0.5) * 0.12)), p = PT[0][u], r = 0.08 + 0.05 * rnd(q * 3 + m, 87), cork = m === 2 && rnd(q, 88) < 0.5, gy = p[1] + r * 0.9;
        if (cork) { g.fillStyle = k.lin(p[0] - r, 0, p[0] + r, 0, [[0, '#B8AE9C'], [1, '#6E665A']]); g.fillRect(WX(p[0] - r * 0.8), WY(gy - r * 0.6), U(r * 1.6), U(r * 1.2)); g.strokeStyle = 'rgba(30,26,22,.6)'; g.lineWidth = Math.max(1, U(0.012)); g.strokeRect(WX(p[0] - r * 0.8), WY(gy - r * 0.6), U(r * 1.6), U(r * 1.2)); continue; }
        { const gr = g.createRadialGradient(WX(p[0] - r * 0.35), WY(gy - r * 0.35), U(r * 0.1), WX(p[0]), WY(gy), U(r)); gr.addColorStop(0, 'rgba(236,240,240,.95)'); gr.addColorStop(0.4, 'rgba(160,170,172,.8)'); gr.addColorStop(1, 'rgba(70,78,82,.85)'); g.fillStyle = gr; g.beginPath(); g.arc(WX(p[0]), WY(gy), U(r), 0, TAU); g.fill(); }
        g.strokeStyle = 'rgba(60,58,54,.8)'; g.lineWidth = Math.max(1, U(0.01)); g.beginPath(); g.arc(WX(p[0]), WY(gy), U(r), 0, TAU); g.moveTo(WX(p[0] - r), WY(gy)); g.lineTo(WX(p[0] + r), WY(gy)); g.moveTo(WX(p[0]), WY(gy - r)); g.lineTo(WX(p[0]), WY(gy + r)); g.stroke(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(WX(p[0] - r * 0.4), WY(gy - r * 0.4), Math.max(1, U(r * 0.16)), 0, TAU); g.fill(); }
      // (a stick of driftwood tangled in its lower mesh)
      if (rnd(q, 89) < 0.7) { const v = Math.round(nV * 0.6), u = Math.round(nU * (0.3 + 0.4 * rnd(q, 90))), p = PT[v][u]; log(K, k, p[0], p[1], 0.7 + 0.5 * rnd(q, 91), 0.05 + 0.02 * rnd(q, 92), (rnd(q, 93) - 0.5) * 0.9, q + 7); }
      for (let u = 2; u < nU; u += 3 + Math.floor(rnd(q * 7 + u, 94) * 3)) { const p = PT[nV][u]; if (rnd(q * 5 + u, 95) < 0.5) LS.push([p[0], p[1], rnd(q * 3 + u, 96) * TAU, 10, 0.9]); }
      nN++; }
    // grey kelp: long ribbons from the keel's points, swaying as they hang, a pale midrib, little bladders; water dripping off their tips
    const T1 = k.tips(0.5, 0.75, 101); let nK = 0; for (const [x, b, q] of T1) { if (nK >= Math.max(2, Math.round(wd * 0.7))) break; const n = 1 + Math.floor(rnd(q, 102) * 2.4);
      for (let m = 0; m < n; m++) { const L = 1.2 + 2.2 * rnd(q * 3 + m, 103), sw = (rnd(q * 3 + m, 104) - 0.5) * 0.5, w0 = 0.05 + 0.04 * rnd(q * 3 + m, 105), P = strand(x + (m - (n - 1) / 2) * 0.08, b - 0.05, L, sw, 14, rnd(q * 3 + m, 106) * TAU, 2 + rnd(q, 107) * 2), tn = rnd(q * 3 + m, 108);
        const base = tn < 0.4 ? [96, 102, 94] : tn < 0.8 ? [122, 124, 116] : [142, 140, 132], wB = 0.07 + 0.08 * rnd(q * 3 + m, 111), ph2 = rnd(q * 3 + m, 112) * TAU, Lf = [], Rt = [];   // (a stipe, then the blade: wide, ruffled, tapering to its tip)
        for (let j = 0; j < P.length; j++) { const u = j / (P.length - 1), a = P[Math.max(0, j - 1)], b2 = P[Math.min(P.length - 1, j + 1)], dx = b2[0] - a[0], dy = b2[1] - a[1], dl = Math.hypot(dx, dy) || 1, w = u < 0.12 ? 0.016 : Math.max(0.016, wB * Math.pow(Math.sin(Math.PI * Math.min(1, (u - 0.12) / 0.88)), 0.55) * (0.8 + 0.3 * Math.sin(j * 1.9 + ph2))), nx = -dy / dl, ny = dx / dl; Lf.push([P[j][0] + nx * w, P[j][1] + ny * w]); Rt.push([P[j][0] - nx * w * 0.8, P[j][1] - ny * w * 0.8]); }
        g.beginPath(); Lf.forEach(([px, py], j) => j ? g.lineTo(WX(px), WY(py)) : g.moveTo(WX(px), WY(py))); for (let j = Rt.length - 1; j >= 0; j--) g.lineTo(WX(Rt[j][0]), WY(Rt[j][1])); g.closePath();
        g.fillStyle = k.lin(x, b, x, b + L, [[0, C([base[0] * 0.7, base[1] * 0.7, base[2] * 0.7], 0.98)], [0.4, C(base, 0.95)], [1, C([base[0] + 30, base[1] + 30, base[2] + 30], 0.75)]]); g.fill(); g.strokeStyle = 'rgba(20,22,22,.5)'; g.lineWidth = Math.max(1, U(0.012)); g.stroke();
        k.curve(P.slice(2), 0.012, 'rgba(226,228,220,.5)'); g.strokeStyle = 'rgba(30,32,30,.3)'; g.lineWidth = Math.max(1, U(0.008)); for (let j = 3; j < P.length - 1; j += 2) { g.beginPath(); g.moveTo(WX(P[j][0]), WY(P[j][1])); g.lineTo(WX(Lf[j + 1][0]), WY(Lf[j + 1][1])); g.stroke(); }
        if (m === 0) { const p = P[2]; g.fillStyle = 'rgba(150,150,140,.95)'; g.beginPath(); g.ellipse(WX(p[0]), WY(p[1]), U(0.045), U(0.06), 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(240,240,232,.6)'; g.fillRect(WX(p[0] - 0.02), WY(p[1] - 0.035), Math.max(1, U(0.014)), Math.max(1, U(0.024))); }
        const tip = P[P.length - 1]; if (m === 0) LS.push([tip[0], tip[1], rnd(q, 110) * TAU, 10, 1.5]); } nK++; }
    // a frayed rope hanging from a ring bolt, a shell or two caught in its knot
    const T3 = k.spots(2.4, 0.4, 121, 0.7).slice(0, Math.max(1, Math.round(wd * 0.12))); for (const [x0, , q] of T3) { const y0 = k.under(x0, 0.05) - 0.05, L = 0.9 + 1.0 * rnd(q, 122), P = strand(x0, y0, L, (rnd(q, 123) - 0.5) * 0.3, 10, 0, 1.2);
      g.strokeStyle = '#5A564E'; g.lineWidth = Math.max(1.5, U(0.08)); g.beginPath(); g.arc(WX(x0), WY(y0 + 0.02), U(0.07), 0, TAU); g.stroke(); k.curve(P, 0.055, 'rgba(20,18,16,.6)'); k.curve(P, 0.035, '#9A9282'); k.curve(P, 0.012, 'rgba(236,228,210,.5)');
      const e = P[P.length - 1]; g.strokeStyle = 'rgba(180,172,156,.8)'; g.lineWidth = Math.max(1, U(0.01)); for (let m = 0; m < 5; m++) { g.beginPath(); g.moveTo(WX(e[0]), WY(e[1])); g.lineTo(WX(e[0] + (m - 2) * 0.03), WY(e[1] + 0.1 + 0.04 * (m % 2))); g.stroke(); }
      shell(K, k, P[6][0] + 0.05, P[6][1], 0.09, 0.4, q, 0); }
    // bleached driftwood roots tangled under the keel
    for (const [x, b, q] of k.tips(1.6, 0.5, 131).slice(0, Math.max(1, Math.round(wd * 0.15)))) { const L = 0.7 + 0.6 * rnd(q, 132); for (let m = 0; m < 3; m++) { const P = strand(x + (m - 1) * 0.1, b - 0.08, L * (1 - m * 0.2), (m - 1) * 0.35, 6, m, 1.1); k.curve(P, 0.07 * (1 - m * 0.2), 'rgba(30,28,26,.55)'); k.curve(P, 0.045 * (1 - m * 0.2), '#CFC7B8'); k.curve(P, 0.014, 'rgba(250,246,236,.6)'); } } };
  // a shell (bake time): kind 0 a scallop fan with its ribs, 1 a whelk's spiral, 2 a razor shell; tone u (0 grey .. 1 white), a hint of colour if hint
  function shell(K, k, x, y, r, u, q, kind, a, hint) { const { g, U, WX, WY } = K, w = lerp(150, 236, u), base = [w, w - 4, w - 10];
    g.fillStyle = 'rgba(20,20,26,.35)'; g.beginPath(); g.ellipse(WX(x + r * 0.25), WY(y + r * 0.35), U(r * 1.05), U(r * 0.6), 0, 0, TAU); g.fill();
    if (kind === 0) { const an = a || 0, ca = Math.cos(an), sa = Math.sin(an), P = (px, py) => [x + px * ca - py * sa, y + px * sa + py * ca], N = 9, fan = [P(0, r * 0.55)];
      for (let m = 0; m <= N; m++) { const t = Math.PI * (1.08 + 0.84 * m / N), rr = r * (m % 2 ? 1 : 0.94); fan.push(P(Math.cos(t) * rr, r * 0.55 + Math.sin(t) * rr * 1.05)); } k.P(fan);
      g.fillStyle = k.lin(x - r, y - r, x + r, y + r, [[0, C([Math.min(255, base[0] + 20), Math.min(255, base[1] + 20), Math.min(255, base[2] + 20)], 1)], [1, C([base[0] * 0.62, base[1] * 0.62, base[2] * 0.62], 1)]]); g.fill();
      if (hint) { g.fillStyle = HS(hint, 0.28); g.fill(); }
      g.strokeStyle = 'rgba(60,56,54,.55)'; g.lineWidth = Math.max(1, U(0.008)); g.stroke(); g.beginPath(); for (let m = 1; m < N; m++) { const t = Math.PI * (1.08 + 0.84 * m / N), A2 = P(0, r * 0.55), B2 = P(Math.cos(t) * r * 0.95, r * 0.55 + Math.sin(t) * r); g.moveTo(WX(A2[0]), WY(A2[1])); g.lineTo(WX(B2[0]), WY(B2[1])); } g.stroke();
      const e0 = P(-r * 0.3, r * 0.5), e1 = P(r * 0.3, r * 0.5); g.fillStyle = C(base, 1); k.P([e0, e1, P(r * 0.22, r * 0.72), P(-r * 0.22, r * 0.72)]); g.fill(); }
    else if (kind === 1) { g.fillStyle = k.lin(x - r, y - r, x + r, y + r, [[0, C([Math.min(255, base[0] + 18), Math.min(255, base[1] + 18), base[2] + 10], 1)], [1, C([base[0] * 0.55, base[1] * 0.55, base[2] * 0.55], 1)]]); g.beginPath(); g.ellipse(WX(x), WY(y), U(r * 0.75), U(r * 0.62), 0.5, 0, TAU); g.fill();
      k.P([[x + r * 0.3, y - r * 0.4], [x + r * 1.15, y - r * 0.95], [x + r * 0.62, y + r * 0.05]]); g.fill(); if (hint) { g.fillStyle = HS(hint, 0.25); g.beginPath(); g.ellipse(WX(x), WY(y), U(r * 0.75), U(r * 0.62), 0.5, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(50,46,44,.6)'; g.lineWidth = Math.max(1, U(0.01)); g.beginPath(); for (let m = 0; m <= 22; m++) { const t = m / 22 * TAU * 2.2, rr = r * 0.62 * (1 - m / 26), px = x - r * 0.1 + Math.cos(t) * rr, py = y + Math.sin(t) * rr * 0.85; if (m) g.lineTo(WX(px), WY(py)); else g.moveTo(WX(px), WY(py)); } g.stroke();
      g.fillStyle = 'rgba(40,36,34,.7)'; g.beginPath(); g.ellipse(WX(x - r * 0.42), WY(y + r * 0.22), U(r * 0.2), U(r * 0.14), 0.4, 0, TAU); g.fill(); }
    else { const an = a || 0.4; g.save(); g.translate(WX(x), WY(y)); g.rotate(an); const L = U(r * 2.4), wv = U(r * 0.42), gr = g.createLinearGradient(0, -wv, 0, wv); gr.addColorStop(0, C([base[0] + 10, base[1] + 10, base[2] + 10], 1)); gr.addColorStop(1, C([base[0] * 0.55, base[1] * 0.55, base[2] * 0.5], 1)); g.fillStyle = gr;
      g.beginPath(); g.moveTo(-L / 2, -wv * 0.5); g.quadraticCurveTo(0, -wv * 1.2, L / 2, -wv * 0.5); g.lineTo(L / 2, wv * 0.5); g.quadraticCurveTo(0, wv * 0.9, -L / 2, wv * 0.5); g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,56,52,.5)'; g.lineWidth = Math.max(1, U(0.008)); g.stroke(); for (let m = 1; m < 5; m++) { g.beginPath(); g.moveTo(-L / 2 + L * m / 5, -wv * 0.75); g.lineTo(-L / 2 + L * m / 5 + wv * 0.3, wv * 0.6); g.stroke(); } g.restore(); }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(WX(x - r * 0.3), WY(y - r * 0.25), Math.max(0.8, U(r * 0.1)), 0, TAU); g.fill(); }
  XT.R.gshr = (K, k) => { const { g, U, WX, WY, lf } = K, S = K.sd0 + 1500;
    // pebbles along the edge, a shell among them (scallop, whelk, razor), a stone wet and dark at the very edge
    eachEdge(K, S, lf ? 0.3 : 0.5, (x, y, nx, ny, q) => { const n = 1 + Math.floor(hh(q, 3, S) * 3); for (let m = 0; m < n; m++) { const o = -0.14 + 0.28 * hh(q * 5 + m, 4, S), r = 0.04 + 0.08 * hh(q * 5 + m, 5, S) * (m ? 0.7 : 1), cx = x + nx * o + (hh(q * 5 + m, 6, S) - 0.5) * 0.5 * Math.abs(ny), cy = y + ny * o + (hh(q * 5 + m, 6, S) - 0.5) * 0.5 * Math.abs(nx), tn = hh(q * 5 + m, 9, S);
        g.fillStyle = 'rgba(16,16,22,.32)'; g.beginPath(); g.ellipse(WX(cx + r * 0.4), WY(cy + r * 0.5), U(r * 1.1), U(r * 0.6), 0, 0, TAU); g.fill(); g.fillStyle = k.lin(cx - r, cy - r, cx + r, cy + r, tn < 0.35 ? [[0, '#9A9CA4'], [1, '#3C3E46']] : tn < 0.7 ? [[0, '#E6E4DE'], [1, '#86847E']] : [[0, '#C0B8AE'], [1, '#625C56']]); g.beginPath(); g.ellipse(WX(cx), WY(cy), U(r), U(r * 0.78), hh(q, m, S + 7) * 3, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(WX(cx - r * 0.35), WY(cy - r * 0.3), U(r * 0.3), U(r * 0.18), -0.5, 0, TAU); g.fill(); }
      const sk = hh(q, 10, S); if (sk < 0.3) { const kind = sk < 0.16 ? 0 : sk < 0.25 ? 1 : 2, hint = hh(q, 11, S) < 0.12 ? hh(q, 12, S) : 0; shell(K, k, x - nx * 0.12 + (hh(q, 13, S) - 0.5) * 0.3 * Math.abs(ny), y - ny * 0.12 + (hh(q, 13, S) - 0.5) * 0.3 * Math.abs(nx), 0.08 + 0.06 * hh(q, 14, S), 0.4 + 0.6 * hh(q, 15, S), q, kind, Math.atan2(ny, nx) - Math.PI / 2 + (hh(q, 16, S) - 0.5), hint); } });
    // the wrack line: clumps of dry grey seaweed and twigs left along the edge
    eachEdge(K, S + 40, lf ? 0.12 : 0.22, (x, y, nx, ny, q) => { const cx = x - nx * 0.2, cy = y - ny * 0.2; g.lineCap = 'round'; for (const pass of [0, 1]) { g.strokeStyle = pass ? 'rgba(206,198,184,.85)' : 'rgba(90,94,86,.8)'; g.lineWidth = Math.max(1, U(pass ? 0.022 : 0.016)); g.beginPath(); for (let m = 0; m < 6; m++) { if ((m % 3 === 0) !== !!pass) continue; const a = Math.atan2(-nx, ny) + (hh(q, m, S + 41) - 0.5) * 1.4, L = 0.12 + 0.2 * hh(q, m, S + 42), ox = (hh(q, m, S + 43) - 0.5) * 0.3; g.moveTo(WX(cx + ox * -ny), WY(cy + ox * nx)); g.quadraticCurveTo(WX(cx + ox * -ny + Math.cos(a) * L * 0.6 + 0.04), WY(cy + ox * nx + Math.sin(a) * L * 0.6), WX(cx + ox * -ny + Math.cos(a) * L), WY(cy + ox * nx + Math.sin(a) * L)); } g.stroke(); } });
    // salt glints
    eachEdge(K, S + 60, lf ? 0.08 : 0.14, (x, y, nx, ny, q) => { const tx = x - nx * (0.1 + 0.3 * hh(q, 1, S + 61)), ty = y - ny * (0.1 + 0.3 * hh(q, 1, S + 61)); k.glow(tx, ty, 0.12, [240, 244, 250], 0.4); star4(K, k, tx, ty, 0.06, 'rgba(255,255,255,.85)'); }); };

  /* ======================= the Prism Reefs ======================= */
  XT.F.prsm = (K, k) => { const { g, U, WX, WY, lf, wd, xa, xb, ymax, topS, botAt } = K, { S, rnd, at } = frame(K), A = wd * (ymax - K.yb + 1);
    // the coral's glass seen into: its cores of light, lit from within (laid lighter)
    
    for (let q = 0; q < Math.max(2, Math.round(wd * 0.7)); q++) { const [x, tp, b] = at(q, 11); if (b - tp < 0.6) continue; const y = tp + 0.35 + rnd(q, 12) * (b - tp - 0.5), r = 0.4 + 0.7 * rnd(q, 13), h = rnd(q, 14); k.glow(x, y, r, h < 0.25 ? [200, 170, 255] : h < 0.4 ? [255, 190, 230] : [170, 245, 255], 0.34); k.glow(x, y, r * 0.3, [245, 255, 255], 0.4); }
   
    // brain coral grown into the glass: rounded heads, their meandering ridges in pale rings, a groove of shade between each
    for (let q = 0; q < Math.max(1, Math.round(wd * (lf ? 0.25 : 0.4))); q++) { const [x, tp, b] = at(q, 25); if (b - tp < 1.1) continue; const R = Math.min(0.75, 0.3 + 0.4 * rnd(q, 26), (b - tp) * 0.3), cx = x, cy = tp + 0.4 + R + rnd(q, 27) * Math.max(0, b - tp - 0.8 - R * 2), n = Math.max(3, Math.round(R / 0.07)), ph = rnd(q, 28) * TAU;
      { const gr = g.createRadialGradient(WX(cx - R * 0.3), WY(cy - R * 0.35), U(R * 0.1), WX(cx), WY(cy), U(R * 1.05)); gr.addColorStop(0, 'rgba(236,255,255,.55)'); gr.addColorStop(0.6, 'rgba(150,226,240,.35)'); gr.addColorStop(1, 'rgba(40,120,150,.25)'); g.fillStyle = gr; g.beginPath(); g.ellipse(WX(cx), WY(cy), U(R * 1.05), U(R * 0.85), 0, 0, TAU); g.fill(); }
      g.save(); g.beginPath(); g.ellipse(WX(cx), WY(cy), U(R), U(R * 0.82), 0, 0, TAU); g.clip(); const sp = 0.075, fq = 7 + 4 * rnd(q, 29);   // (the ridges: parallel meanders, their waves swelling and fading across the head, never crossing)
      const RG = []; for (let yy = cy - R; yy <= cy + R; yy += sp) { const P = []; for (let xx = cx - R; xx <= cx + R + 0.001; xx += 0.05) P.push([xx, yy + 0.032 * Math.sin(xx * fq + ph) * (0.5 + 0.5 * Math.sin(yy * 9 + xx * 2.3)) + 0.02 * Math.sin(xx * 23 + yy * 31)]); RG.push(P); }
      for (const [col, w, o] of [['rgba(18,86,108,.4)', 0.034, 0], ['rgba(242,255,255,.55)', 0.016, -0.013]]) { g.strokeStyle = col; g.lineWidth = Math.max(1, U(w)); g.beginPath(); for (const P of RG) P.forEach(([px, py], j) => j ? g.lineTo(WX(px + o), WY(py + o)) : g.moveTo(WX(px + o), WY(py + o))); g.stroke(); }
      { const gr = g.createRadialGradient(WX(cx - R * 0.35), WY(cy - R * 0.4), U(R * 0.2), WX(cx), WY(cy), U(R * 1.05)); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(8,50,70,.4)'); g.fillStyle = gr; g.fillRect(WX(cx - R), WY(cy - R), U(R * 2), U(R * 2)); } g.restore();
      g.strokeStyle = 'rgba(230,255,255,.5)'; g.lineWidth = Math.max(1, U(0.018)); g.beginPath(); g.ellipse(WX(cx), WY(cy), U(R), U(R * 0.82), 0, 3.3, 5.6); g.stroke(); void n; }
    // sea fans pressed into the glass: a lace of fine branches spreading up and out from a stem, pink, lilac or white
    for (let q = 0; q < Math.max(1, Math.round(wd * (lf ? 0.15 : 0.28))); q++) { const [x, tp, b] = at(q, 101); if (b - tp < 1.3) continue; const y = Math.min(b - 0.15, tp + 0.9 + rnd(q, 102) * (b - tp - 1)), H0 = Math.min(0.9, (y - tp) * 0.7), cols = ['rgba(255,190,226,.75)', 'rgba(210,190,255,.75)', 'rgba(246,252,255,.75)'], col = cols[Math.floor(rnd(q, 103) * 3)];
      g.strokeStyle = col; g.lineCap = 'round'; const fan = (px, py, a, L, d, s2) => { const ex = px + Math.cos(a) * L, ey = py + Math.sin(a) * L; g.moveTo(WX(px), WY(py)); g.quadraticCurveTo(WX(px + Math.cos(a + 0.2) * L * 0.6), WY(py + Math.sin(a + 0.2) * L * 0.6), WX(ex), WY(ey)); if (d > 0) for (const sg of [-1, 1]) fan(ex, ey, a + sg * (0.28 + 0.2 * hh(q, s2 + sg, S + 104)), L * 0.74, d - 1, s2 * 2 + sg + 3); };
      for (const [w, d] of [[0.03, lf ? 3 : 4]]) { g.lineWidth = Math.max(1, U(w)); g.beginPath(); fan(x, y, -Math.PI / 2 + (rnd(q, 105) - 0.5) * 0.3, H0 * 0.35, d, 1); g.stroke(); }
      g.lineWidth = Math.max(1, U(0.05)); g.beginPath(); g.moveTo(WX(x), WY(y)); g.lineTo(WX(x), WY(y - H0 * 0.35)); g.stroke(); }
    // star coral: clusters of polyps, each a small cup with a bright rim and a speck of light in it
    for (let q = 0; q < Math.round(wd * (lf ? 0.35 : 0.6)); q++) { const [x, tp, b] = at(q, 29); if (b - tp < 0.6) continue; const cy = tp + 0.3 + rnd(q, 30) * (b - tp - 0.5), n = 5 + Math.floor(rnd(q, 31) * 8);
      for (let m = 0; m < n; m++) { const px = x + (hh(q, m, S + 32) - 0.5) * 0.55, py = cy + (hh(q, m, S + 33) - 0.5) * 0.4, r = 0.028 + 0.03 * hh(q, m, S + 34); if (py > botAt(px) - 0.06) continue; g.fillStyle = 'rgba(20,96,118,.45)'; g.beginPath(); g.arc(WX(px), WY(py), U(r), 0, TAU); g.fill(); g.strokeStyle = 'rgba(236,255,255,.7)'; g.lineWidth = Math.max(1, U(0.01)); g.beginPath(); g.arc(WX(px), WY(py), U(r), 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(WX(px), WY(py), Math.max(0.6, U(r * 0.28)), 0, TAU); g.fill(); } }
    // refracted bands: the light split by the reef, crossing it in soft parallel bars of colour
    for (let q = 0; q < Math.max(1, Math.round(wd * 0.25)); q++) { const [x, tp, b] = at(q, 41); if (b - tp < 1.2) continue; const y = tp + 0.4 + rnd(q, 42) * (b - tp - 1), a = 0.5 + rnd(q, 43) * 0.5, L = 1.2 + 1.4 * rnd(q, 44);
      for (let m = 0; m < 6; m++) { const o = (m - 2.5) * 0.06; g.strokeStyle = HS(m / 6, 0.16); g.lineWidth = Math.max(1, U(0.07)); g.beginPath(); g.moveTo(WX(x - Math.cos(a) * L / 2 - Math.sin(a) * o), WY(y - Math.sin(a) * L / 2 + Math.cos(a) * o)); g.lineTo(WX(x + Math.cos(a) * L / 2 - Math.sin(a) * o), WY(y + Math.sin(a) * L / 2 + Math.cos(a) * o)); g.stroke(); } }
   
    // bubbles caught in the glass
    for (let q = 0; q < Math.round(A * (lf ? 0.3 : 0.6)); q++) { const [x, tp, b] = at(q, 51); if (b - tp < 0.5) continue; const y = tp + 0.25 + rnd(q, 52) * (b - tp - 0.35), r = 0.015 + 0.04 * rnd(q, 53) * rnd(q, 54); if (U(r) < 1) continue; g.strokeStyle = 'rgba(240,255,255,.55)'; g.lineWidth = Math.max(1, U(0.008)); g.beginPath(); g.arc(WX(x), WY(y), U(r), 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(WX(x - r * 0.4), WY(y - r * 0.5), Math.max(1, U(r * 0.35)), Math.max(1, U(r * 0.35))); }
    // sparkles in the glass
    for (let q = 0; q < Math.round(wd * (lf ? 0.4 : 0.7)); q++) { const [x, tp, b] = at(q, 61); if (b - tp < 0.6) continue; const y = tp + 0.3 + rnd(q, 62) * (b - tp - 0.5), s = 0.06 + 0.08 * rnd(q, 63); k.glow(x, y, s * 2.5, [220, 250, 255], 0.3); star4(K, k, x, y, s, 'rgba(255,255,255,.9)'); }
    g.fillStyle = 'rgba(240,255,255,.55)'; for (let x = xa; x < xb; x += 0.125) { const y = topS(x) + 0.1; g.fillRect(WX(x), WY(y), U(0.125) + 1, Math.max(1, U(0.025))); }   // (a bright line of glass under the rim)
    void botAt; footFade(K, k, [80, 200, 230], 0.3, 1.4); rimLight(K, [220, 255, 255], 0.55, 0.05); };
  // a hanging glass prism (bake time): a long triangular crystal pointing down, its faces clear, a rainbow cast from it down and to the right
  function prism(K, k, x, y, L, w, q, LS) { const { g, U, WX, WY } = K;
    { const ax = x + w * 0.2, ay = y + L * 0.55; for (let m = 0; m < 6; m++) { const a0 = 0.5 + m * 0.07, a1 = a0 + 0.06, R = L * 1.8; g.fillStyle = HS(m / 6, 0.2); g.beginPath(); g.moveTo(WX(ax), WY(ay)); g.lineTo(WX(ax + Math.cos(a0) * R), WY(ay + Math.sin(a0) * R)); g.lineTo(WX(ax + Math.cos(a1) * R), WY(ay + Math.sin(a1) * R)); g.closePath(); g.fill(); } }
    { const tn = hh(q, 3, K.sd0 + 1601); crystal(K, k, x, y, Math.PI / 2 + (hh(q, 1, K.sd0 + 1601) - 0.5) * 0.25, L, w, tn < 0.25 ? ['#6A4EB8', '#DCCEFF', '#FFFFFF'] : tn < 0.4 ? ['#B04E86', '#FFD2E8', '#FFFFFF'] : ['#1E8CAA', '#B8F4FF', '#FFFFFF']); }
    k.glow(x, y + L * 0.5, w * 3, [200, 250, 255], 0.25); if (LS) LS.push([x, y + L + w * 1.6, hh(q, 2, K.sd0 + 1601) * TAU, 13, 1]); }
  XT.H.prsm = (K, k) => { const { g, U, WX, WY, lf, wd } = K, { S, rnd } = frame(K), LS = K.LS;
    // glass coral hanging from the keel: branching tubes, clear and edged in light, their tips swelling into glowing buds
    g.lineCap = 'round'; g.lineJoin = 'round'; const coral = (x, y, a, L, w, dpt, q, tips) => { const bend = (hh(q, dpt, S + 70) - 0.5) * 0.5, P = []; for (let m = 0; m <= 5; m++) { const u = m / 5, aa = a + bend * u; P.push([x + Math.cos(a) * L * u + Math.cos(aa + Math.PI / 2) * bend * L * u * u * 0.4, y + Math.sin(a) * L * u + Math.sin(aa + Math.PI / 2) * bend * L * u * u * 0.4]); }
      ribbon(K, k, P, w * 1.25, w * 0.85, 'rgba(14,74,92,.6)'); ribbon(K, k, P, w, w * 0.62, 'rgba(126,216,234,.72)'); k.curve(P, w * 0.3, 'rgba(240,255,255,.8)');
      const e = P[P.length - 1]; if (dpt > 0 && L > 0.1) { const nb = hh(q, dpt * 9, S + 73) < 0.35 ? 3 : 2; for (let s2 = 0; s2 < nb; s2++) { const da = nb === 3 ? (s2 - 1) * 0.5 : (s2 ? 1 : -1) * (0.22 + 0.3 * hh(q, dpt * 5 + s2, S + 71)), na = a + bend + da; coral(e[0], e[1], na + (Math.PI / 2 - na) * 0.25, L * (0.72 + 0.18 * hh(q, dpt * 3 + s2, S + 72)), w * 0.76, dpt - 1, q * 3 + s2 + 1, tips); } }
      else { k.glow(e[0], e[1], w * 4, [150, 240, 255], 0.4); g.fillStyle = 'rgba(244,255,255,.95)'; g.beginPath(); g.arc(WX(e[0]), WY(e[1]), Math.max(1, U(w * 0.75)), 0, TAU); g.fill(); tips.push(e); } };
    const T1 = k.tips(0.8, 0.75, 81); let nC = 0; for (const [x, b, q] of T1) { if (nC >= Math.max(2, Math.round(wd * 0.5))) break; const tips = []; coral(x, b - 0.08, Math.PI / 2 + (rnd(q, 82) - 0.5) * 0.5, 0.5 + 0.4 * rnd(q, 83), 0.085 + 0.03 * rnd(q, 86), lf ? 2 : 3, q, tips); if (tips.length) { const t0 = tips[Math.floor(rnd(q, 84) * tips.length)]; LS.push([t0[0], t0[1], rnd(q, 85) * TAU, 13, 0.7]); } nC++; }
    // prisms hung on threads of light, and a few set straight into the keel
    const T2 = k.spots(1.1, 0.45, 91, 0.5); let nP = 0; for (const [x, , q] of T2) { if (nP >= Math.max(1, Math.round(wd * 0.3))) break; const y0 = k.under(x, 0.06) - 0.04, th = rnd(q, 92) < 0.65 ? 0.3 + 0.8 * rnd(q, 93) : 0, L = 0.45 + 0.45 * rnd(q, 94), w = 0.09 + 0.05 * rnd(q, 95);
      if (th) { g.strokeStyle = 'rgba(200,250,255,.6)'; g.lineWidth = Math.max(1, U(0.012)); g.beginPath(); g.moveTo(WX(x), WY(y0)); g.lineTo(WX(x), WY(y0 + th)); g.stroke(); for (let m = 1; m < 4; m++) { g.fillStyle = 'rgba(240,255,255,.85)'; g.beginPath(); g.arc(WX(x), WY(y0 + th * m / 4), Math.max(1, U(0.018)), 0, TAU); g.fill(); } }
      prism(K, k, x, y0 + th, L, w, q, LS); nP++; }
    // glass beads strung under the keel, each holding a speck of light
    for (const [x, b, q] of k.tips(1.2, 0.6, 101).slice(0, Math.max(1, Math.round(wd * 0.25)))) { const n = 3 + Math.floor(rnd(q, 102) * 4); for (let m = 0; m < n; m++) { const y = b + 0.05 + m * 0.11, r = 0.035 + 0.015 * (m % 2); g.fillStyle = HS(rnd(q, 103) + m / 6, 0.55); g.beginPath(); g.arc(WX(x), WY(y), U(r), 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(WX(x - r * 0.4), WY(y - r * 0.5), Math.max(1, U(r * 0.35)), Math.max(1, U(r * 0.35))); } } };
  XT.R.prsm = (K, k) => { const { g, U, WX, WY, lf } = K, S = K.sd0 + 1700;
    // prism crystals bursting from the edges in clusters, each casting a small rainbow on the ground beside it
    eachEdge(K, S, lf ? 0.18 : 0.32, (x, y, nx, ny, q) => { const big = hh(q, 11, S) < 0.42, n = big ? 3 + Math.floor(hh(q, 3, S) * 1.6) : 2 + Math.floor(hh(q, 3, S) * 1.5), base = Math.atan2(ny, nx), sc = big ? 1.3 : 0.75, tint = hh(q, 9, S);
      if (big) { const ax = x - nx * 0.05, ay = y - ny * 0.05, rb = base + Math.PI * 0.75 + (hh(q, 12, S) - 0.5) * 0.6, R = 0.5 * sc + 0.2; for (let m = 0; m < 6; m++) { const a0 = rb + m * 0.09, a1 = a0 + 0.08; g.fillStyle = HS(m / 6, 0.16); g.beginPath(); g.moveTo(WX(ax), WY(ay)); g.lineTo(WX(ax + Math.cos(a0) * R), WY(ay + Math.sin(a0) * R)); g.lineTo(WX(ax + Math.cos(a1) * R), WY(ay + Math.sin(a1) * R)); g.closePath(); g.fill(); } }
      g.fillStyle = 'rgba(8,40,52,.45)'; g.beginPath(); g.ellipse(WX(x), WY(y), U(0.2 * sc + 0.05), U(0.12 * sc + 0.04), 0, 0, TAU); g.fill();
      const cs = tint < 0.2 ? ['#6A4EB8', '#DCCEFF', '#FFFFFF'] : tint < 0.35 ? ['#B04E86', '#FFD2E8', '#FFFFFF'] : tint < 0.5 ? ['#3E9A6E', '#C8FFE4', '#FFFFFF'] : ['#1E8CAA', '#B8F4FF', '#FFFFFF'];
      for (let m = 0; m < n; m++) { const mid = Math.abs(m - (n - 1) / 2) < 0.6, a = base + (m - (n - 1) / 2) * 0.45 + (hh(q * 7 + m, 4, S) - 0.5) * 0.3, L2 = sc * (0.22 + 0.26 * hh(q * 7 + m, 5, S)) * (mid ? 1.45 : 1), w = sc * (0.085 + 0.045 * hh(q * 7 + m, 6, S)); crystal(K, k, x - Math.cos(a) * 0.05, y - Math.sin(a) * 0.05, a, L2, w, cs); }
      if (big) { const tx = x + nx * 0.5, ty = y + ny * 0.5; k.glow(tx, ty, 0.3, [220, 250, 255], 0.35); star4(K, k, tx, ty, 0.1, 'rgba(255,255,255,.9)'); } });
    // little branches of glass coral at the edges, and polyps' bright buds
    eachEdge(K, S + 30, lf ? 0.08 : 0.14, (x, y, nx, ny, q) => { const cx = x - nx * 0.15, cy = y - ny * 0.15, a0 = Math.atan2(ny, nx); g.lineCap = 'round'; g.beginPath(); const E = []; for (let m = 0; m < 3; m++) { const a = a0 + (m - 1) * 0.6 + (hh(q, m, S + 31) - 0.5) * 0.4, L = 0.14 + 0.14 * hh(q, m, S + 32), ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L; g.moveTo(WX(cx), WY(cy)); g.lineTo(WX(ex), WY(ey)); E.push(ex, ey); } g.strokeStyle = 'rgba(14,70,88,.55)'; g.lineWidth = Math.max(1, U(0.05)); g.stroke(); g.strokeStyle = 'rgba(190,246,255,.9)'; g.lineWidth = Math.max(1, U(0.028)); g.stroke(); g.fillStyle = '#FFFFFF'; g.beginPath(); for (let m = 0; m < E.length; m += 2) { g.moveTo(WX(E[m]) + Math.max(1, U(0.022)), WY(E[m + 1])); g.arc(WX(E[m]), WY(E[m + 1]), Math.max(1, U(0.022)), 0, TAU); } g.fill(); }); };

  /* ======================= the Deep of the Fallen Colour ======================= */
  XT.F.hued = (K, k) => { const { g, U, WX, WY, lf, wd, xa, xb, ymax, topS } = K, { S, rnd, at } = frame(K), A = wd * (ymax - K.yb + 1);
    // the rock's crust: pitted, a cold sheen on its nodules
    for (let q = 0; q < Math.round(A * (lf ? 0.5 : 1)); q++) { const [x, tp, b] = at(q, 11); if (b - tp < 0.5) continue; const y = tp + 0.3 + rnd(q, 12) * (b - tp - 0.4), r = 0.02 + 0.05 * rnd(q, 13) * rnd(q, 14); g.fillStyle = 'rgba(2,2,10,.55)'; g.beginPath(); g.ellipse(WX(x), WY(y), U(r * 1.2), U(r), 0, 0, TAU); g.fill(); if (U(r) < 2) continue; g.strokeStyle = 'rgba(150,140,220,.25)'; g.lineWidth = Math.max(1, U(0.01)); g.beginPath(); g.ellipse(WX(x), WY(y), U(r * 1.2), U(r), 0, 0.2, 2.2); g.stroke(); }
    // the fallen colour streaming down through the rock in veins, its hue changing as it runs, a glow round it
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let q = 0; q < Math.max(2, Math.round(wd * 0.5)); q++) { const [x0, tp, b] = at(q, 21); if (b - tp < 0.8) continue; const y0 = tp + 0.15, y1 = b - 0.1 - 0.4 * rnd(q, 22), A = 0.08 + 0.16 * rnd(q, 23), f = 2.2 + 2 * rnd(q, 24), ph = rnd(q, 25) * TAU, dr = (rnd(q, 26) - 0.5) * 0.5, h0 = rnd(q, 27), nTh = 2, N = 12;
      const path = o => { const P = []; for (let m = 0; m <= N; m++) { const u = m / N, y = lerp(y0, y1, u); P.push([x0 + dr * u + A * Math.sin(u * f * Math.PI + ph) * (0.4 + 0.6 * u) + o * (0.5 + u), y]); } return P; };
      k.curve(path(0), 0.22, HS(h0, 0.13)); k.curve(path(0), 0.1, HS(h0 + 0.1, 0.12));
      for (let j = 0; j < nTh; j++) { const P = path((j - (nTh - 1) / 2) * 0.035), hj = h0 + j * 0.12; for (let m = 0; m + 2 <= N; m += 2) k.curve(P.slice(m, m + 3), 0.03, HS(hj + m * 0.025, 0.9)); if (!j) k.curve(P, 0.008, 'rgba(255,250,255,.55)'); } }
    // clusters of living light on the rock: beads of cyan, magenta and gold, each in its own glow
    for (let q = 0; q < Math.round(wd * (lf ? 0.7 : 1.3)); q++) { const [x, tp, b] = at(q, 31); if (b - tp < 0.6) continue; const cy = tp + 0.3 + rnd(q, 32) * (b - tp - 0.5), n = 9 + Math.floor(rnd(q, 33) * 12), sp = 0.25 + 0.35 * rnd(q, 38), col = rnd(q, 34) < 0.45 ? [110, 255, 226] : rnd(q, 34) < 0.85 ? [236, 120, 255] : [255, 230, 150];
      k.glow(x, cy, 0.4, col, 0.22);
      for (let m = 0; m < n; m++) { const an = hh(q, m, S + 35) * TAU, rd = sp * Math.sqrt(hh(q, m, S + 36)), px = x + Math.cos(an) * rd, py = cy + Math.sin(an) * rd * 0.7, r = 0.01 + 0.032 * Math.pow(hh(q, m, S + 37), 2.6); g.fillStyle = C(col, 0.9); g.beginPath(); g.arc(WX(px), WY(py), Math.max(1, U(r)), 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(WX(px), WY(py), Math.max(0.6, U(r * 0.4)), 0, TAU); g.fill(); } }
    // shards of colour set in the rock: small crystals, each a hue of the fallen colour
    for (let q = 0; q < Math.round(wd * 0.6); q++) { const [x, tp, b] = at(q, 41); if (b - tp < 0.7) continue; const y = tp + 0.35 + rnd(q, 42) * (b - tp - 0.55), c0 = HC(rnd(q, 43), [0, 0, 0]); for (let m = 0; m < 3; m++) { const a = -Math.PI / 2 + (m - 1) * 0.5 + (rnd(q * 3 + m, 44) - 0.5) * 0.3, L2 = 0.08 + 0.12 * rnd(q * 3 + m, 45), w = 0.028 + 0.012 * (m % 2), ex = x + Math.cos(a) * L2, ey = y + Math.sin(a) * L2, nx = -Math.sin(a) * w, ny = Math.cos(a) * w; k.P([[x - nx, y - ny], [ex, ey], [x + nx, y + ny]]); g.fillStyle = k.lin(x, y, ex, ey, [[0, C([c0[0] * 0.3, c0[1] * 0.3, c0[2] * 0.35], 1)], [1, C([Math.min(255, c0[0] + 60), Math.min(255, c0[1] + 60), Math.min(255, c0[2] + 60)], 1)]]); g.fill(); } k.glow(x, y - 0.08, 0.22, c0, 0.25); }
    g.fillStyle = 'rgba(176,124,255,.4)'; for (let x = xa; x < xb; x += 0.125) { const y = topS(x) + 0.12; g.fillRect(WX(x), WY(y), U(0.125) + 1, Math.max(1, U(0.03))); }   // (a thread of violet light under the rim)
    g.fillStyle = k.lin(0, ymax - 1.6, 0, ymax + 0.1, [[0, 'rgba(224,76,255,0)'], [1, 'rgba(224,76,255,.2)']]); g.fillRect(WX(K.bx0 - 1), WY(ymax - 1.6), U(wd + 2), U(1.8));
    rimLight(K, [200, 140, 255], 0.5, 0.05); };
  XT.H.hued = (K, k) => { const { g, U, WX, WY, lf, wd } = K, { S, rnd } = frame(K), LS = K.LS;
    const COLS = [[110, 255, 226], [236, 120, 255], [150, 170, 255], [255, 230, 150]];
    // glowing tendrils: long and thin, swaying as they hang, beads of light along them, a bright bud at the end
    const T1 = k.tips(0.4, 0.75, 81); let nT = 0; for (const [x, b, q] of T1) { if (nT >= Math.max(2, Math.round(wd * 0.7))) break; const n = 1 + Math.floor(rnd(q, 82) * 2);
      for (let m = 0; m < n; m++) { const L = 1.2 + 2.6 * rnd(q * 3 + m, 83), sw = (rnd(q * 3 + m, 84) - 0.5) * 0.6, col = COLS[Math.floor(rnd(q * 3 + m, 85) * COLS.length)], P = strand(x + (m - (n - 1) / 2) * 0.07, b - 0.05, L, sw, 16, rnd(q * 3 + m, 86) * TAU, 1.6 + rnd(q, 87) * 1.6);
        k.curve(P, 0.1, C(col, 0.1)); ribbon(K, k, P, 0.035, 0.008, k.lin(x, b, x, b + L, [[0, 'rgba(30,24,60,.95)'], [0.5, C([col[0] * 0.5, col[1] * 0.5, col[2] * 0.6], 0.9)], [1, C(col, 0.9)]]));
        for (let j = 4; j < P.length; j += 4) { const p = P[j], r = 0.016 + 0.012 * (j / P.length); g.fillStyle = C(col, 0.95); g.beginPath(); g.arc(WX(p[0]), WY(p[1]), Math.max(1, U(r)), 0, TAU); g.fill(); }
        const e = P[P.length - 1]; k.glow(e[0], e[1], 0.22, col, 0.5); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(WX(e[0]), WY(e[1]), Math.max(1, U(0.03)), 0, TAU); g.fill();
        if (m === 0) LS.push([e[0], e[1], rnd(q, 88) * TAU, 15, COLS.indexOf(col)]); } nT++; }
    // lantern bulbs on stalks: a stalk curving down, a glowing bulb under a dark hood, a ring of feelers
    const T2 = k.spots(1.2, 0.45, 91, 0.5); let nB = 0; for (const [x, , q] of T2) { if (nB >= Math.max(1, Math.round(wd * 0.3))) break; const y0 = k.under(x, 0.06) - 0.05, L = 0.5 + 0.8 * rnd(q, 92), sw = (rnd(q, 93) - 0.5) * 0.5, col = COLS[Math.floor(rnd(q, 94) * COLS.length)], P = strand(x, y0, L, sw, 8, 0, 1), e = P[P.length - 1], r = 0.1 + 0.06 * rnd(q, 95);
      k.curve(P, 0.06, 'rgba(8,6,20,.9)'); k.curve(P, 0.03, '#3A3266'); k.curve(P, 0.01, 'rgba(180,170,255,.4)');
      k.glow(e[0], e[1] + r, r * 4, col, 0.45);
      { const gr = g.createRadialGradient(WX(e[0] - r * 0.3), WY(e[1] + r * 0.7), U(r * 0.1), WX(e[0]), WY(e[1] + r), U(r)); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.4, C(col, 1)); gr.addColorStop(1, C([col[0] * 0.4, col[1] * 0.4, col[2] * 0.5], 1)); g.fillStyle = gr; g.beginPath(); g.arc(WX(e[0]), WY(e[1] + r), U(r), 0, TAU); g.fill(); }
      g.fillStyle = '#1A1636'; g.beginPath(); g.ellipse(WX(e[0]), WY(e[1] + r * 0.35), U(r * 1.15), U(r * 0.5), 0, Math.PI, TAU); g.fill(); g.strokeStyle = 'rgba(170,150,255,.45)'; g.lineWidth = Math.max(1, U(0.012)); g.beginPath(); g.ellipse(WX(e[0]), WY(e[1] + r * 0.35), U(r * 1.15), U(r * 0.5), 0, Math.PI, TAU); g.stroke();
      g.strokeStyle = C(col, 0.6); g.beginPath(); for (let m = 0; m < 6; m++) { const fx = e[0] + (m - 2.5) * r * 0.35, fy = e[1] + r * 1.9; g.moveTo(WX(fx), WY(e[1] + r * 1.6)); g.quadraticCurveTo(WX(fx + 0.03), WY(fy + 0.08), WX(fx - 0.02), WY(fy + 0.18 + 0.1 * (m % 2))); } g.stroke();
      LS.push([e[0], e[1] + r, rnd(q, 96) * TAU, 16, COLS.indexOf(col), r]); nB++; }
    // feather fronds: a stem with fine barbs, glowing faintly at the edges
    for (const [x, b, q] of k.tips(1.3, 0.55, 101).slice(0, Math.max(1, Math.round(wd * 0.25)))) { const L = 0.7 + 0.7 * rnd(q, 102), P = strand(x, b - 0.05, L, (rnd(q, 103) - 0.5) * 0.4, 10, 0, 1.2), col = COLS[Math.floor(rnd(q, 104) * COLS.length)];
      k.curve(P, 0.03, '#2A2450'); g.lineWidth = Math.max(1, U(0.012)); g.strokeStyle = k.lin(0, P[0][1], 0, P[P.length - 1][1], [[0, C(col, 0.3)], [1, C(col, 0.8)]]); g.beginPath(); for (let j = 1; j < P.length; j++) { const p = P[j], w = 0.18 * Math.sin(j / P.length * Math.PI) + 0.04; g.moveTo(WX(p[0]), WY(p[1])); g.lineTo(WX(p[0] - w), WY(p[1] + 0.09)); g.moveTo(WX(p[0]), WY(p[1])); g.lineTo(WX(p[0] + w), WY(p[1] + 0.09)); } g.stroke(); }
    // veil sacs: translucent pouches clinging under the keel, a frill hem, light pooled inside
    for (const [x, , q] of k.spots(1.8, 0.35, 111, 0.7).slice(0, Math.max(1, Math.round(wd * 0.15)))) { const y0 = k.under(x, 0.2) - 0.06, w = 0.2 + 0.1 * rnd(q, 112), h = 0.4 + 0.3 * rnd(q, 113), col = COLS[Math.floor(rnd(q, 114) * COLS.length)];
      g.beginPath(); g.moveTo(WX(x - w * 0.6), WY(y0)); g.bezierCurveTo(WX(x - w * 1.3), WY(y0 + h * 0.6), WX(x - w * 0.6), WY(y0 + h), WX(x), WY(y0 + h)); g.bezierCurveTo(WX(x + w * 0.6), WY(y0 + h), WX(x + w * 1.3), WY(y0 + h * 0.6), WX(x + w * 0.6), WY(y0)); g.closePath();
      g.fillStyle = k.lin(0, y0, 0, y0 + h, [[0, 'rgba(40,30,80,.7)'], [1, C(col, 0.35)]]); g.fill(); g.strokeStyle = C(col, 0.6); g.lineWidth = Math.max(1, U(0.014)); g.stroke(); k.glow(x, y0 + h * 0.7, w * 1.4, col, 0.35);
      g.strokeStyle = C(col, 0.5); g.beginPath(); for (let m = 0; m < 5; m++) { const fx = x + (m - 2) * w * 0.3; g.moveTo(WX(fx), WY(y0 + h * 0.95)); g.quadraticCurveTo(WX(fx + 0.04), WY(y0 + h + 0.12), WX(fx), WY(y0 + h + 0.22 + 0.08 * (m % 2))); } g.stroke(); } };
  XT.R.hued = (K, k) => { const { g, U, WX, WY, lf } = K, S = K.sd0 + 1800, COLS = [[110, 255, 226], [236, 120, 255], [150, 170, 255], [255, 230, 150]];
    // glowing anemones at the edges: a dark stalk-cup with feelers, their tips alight
    eachEdge(K, S, lf ? 0.16 : 0.26, (x, y, nx, ny, q) => { const col = COLS[Math.floor(hh(q, 3, S) * COLS.length)], cx = x - nx * 0.1, cy = y - ny * 0.1, r = 0.08 + 0.06 * hh(q, 4, S), base = Math.atan2(ny, nx);
      k.glow(cx + nx * r, cy + ny * r, r * 3.4, col, 0.26);
      g.fillStyle = 'rgba(4,2,12,.6)'; g.beginPath(); g.ellipse(WX(cx), WY(cy), U(r * 1.3), U(r * 0.8), 0, 0, TAU); g.fill(); g.fillStyle = '#241E48'; g.beginPath(); g.ellipse(WX(cx), WY(cy), U(r), U(r * 0.62), 0, 0, TAU); g.fill();
      g.lineCap = 'round'; const nF = 5, E = []; g.strokeStyle = C([col[0] * 0.4, col[1] * 0.4, col[2] * 0.5], 0.9); g.lineWidth = Math.max(1, U(0.024)); g.beginPath(); for (let m = 0; m < nF; m++) { const a = base + (m - (nF - 1) / 2) * 0.32 + (hh(q, m, S + 5) - 0.5) * 0.2, L = r * (1.2 + 1.2 * hh(q, m, S + 6)), ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L; g.moveTo(WX(cx), WY(cy)); g.quadraticCurveTo(WX(cx + Math.cos(a + 0.3) * L * 0.6), WY(cy + Math.sin(a + 0.3) * L * 0.6), WX(ex), WY(ey)); E.push(ex, ey); } g.stroke(); g.fillStyle = C(col, 1); g.beginPath(); for (let m = 0; m < E.length; m += 2) { g.moveTo(WX(E[m]) + Math.max(1, U(0.02)), WY(E[m + 1])); g.arc(WX(E[m]), WY(E[m + 1]), Math.max(1, U(0.02)), 0, TAU); } g.fill();
      g.fillStyle = C(col, 0.9); g.beginPath(); g.arc(WX(cx), WY(cy), Math.max(1, U(r * 0.3)), 0, TAU); g.fill(); });
    // shards of colour pushing out of the edge
    eachEdge(K, S + 30, lf ? 0.1 : 0.17, (x, y, nx, ny, q) => { const c0 = HC(hh(q, 1, S + 31), [0, 0, 0]), n = 1 + Math.floor(hh(q, 2, S + 31) * 3), base = Math.atan2(ny, nx), cs = [C([c0[0] * 0.25, c0[1] * 0.25, c0[2] * 0.3], 1), C(c0, 1), '#FFFFFF'];
      for (let m = 0; m < n; m++) { const a = base + (m - (n - 1) / 2) * 0.5 + (hh(q * 5 + m, 3, S + 31) - 0.5) * 0.3; crystal(K, k, x - Math.cos(a) * 0.04, y - Math.sin(a) * 0.04, a, 0.14 + 0.2 * hh(q * 5 + m, 4, S + 31), 0.045 + 0.025 * hh(q * 5 + m, 5, S + 31), cs); }
      k.glow(x + nx * 0.15, y + ny * 0.15, 0.3, c0, 0.25); }); };

  /* ======================= what moves (the 2D frame: anchors from the bake; a[4]: the anchor's own value) ======================= */
  const HSTR = HUE.map(h => h.join(',')), COLSTR = ['110,255,226', '236,120,255', '150,170,255', '255,230,150'], HFILL = HUE.map(h => `rgb(${h.join(',')})`), CFILL = COLSTR.map(s => `rgb(${s})`);
  XT.A = (c, a, kind, px, py, T, t, lo, gl) => {
    if (kind === 10) { const nD = lo ? 1 : 2, L = a[4] || 1, sz = Math.max(1, T * 0.025); c.fillStyle = 'rgb(226,230,236)'; for (let j = 0; j < nD; j++) { const k = (t * 0.42 + a[2] / TAU + j / nD) % 1, hold = 0.35; if (k < hold) { c.globalAlpha = 0.8 * k / hold; c.fillRect(px - sz / 2, py, sz, sz * (1 + k * 2)); } else { const u = (k - hold) / (1 - hold); c.globalAlpha = 0.85 * (1 - u); c.fillRect(px - sz / 2, py + u * u * L * T, sz, sz * 2.2); } } return 1; }   // (water gathering at a tip, falling)
    if (kind === 11) { if (lo) return 0; const k = (t * 0.12 + a[2] / TAU) % 1, j = Math.floor(fr(a[4] + k * 0.3) * 6) % 6; c.globalAlpha = Math.sin(k * Math.PI) * 0.8; gl(c, px + Math.sin(k * 7 + a[2]) * T * 0.2, py - k * T * 1.6, T * 0.16, HSTR[j], 0.55); c.fillStyle = HFILL[j]; c.fillRect(px + Math.sin(k * 7 + a[2]) * T * 0.2 - 1, py - k * T * 1.6 - 1, 2, 2); return 1; }   // (a mote of colour seeping up from the crack)
    if (kind === 13) { const w = Math.sin(t * 1.7 + a[2] * 3), k = w > 0 ? w * w * w * w : 0; if (k < 0.02) return 0; const s = T * 0.2 * (a[4] || 1) * (0.5 + 0.5 * k); c.globalAlpha = k; gl(c, px, py, s * 1.4, '220,250,255', 0.7); c.fillStyle = '#FFFFFF'; c.fillRect(px - s, py - 0.5, s * 2, 1); c.fillRect(px - 0.5, py - s, 1, s * 2); return 1; }   // (a glint twinkling at a prism's or a coral's tip)
    if (kind === 15) { const nM = lo ? 2 : 4, ci = a[4] | 0; for (let j = 0; j < nM; j++) { const k = (t * 0.16 + a[2] / TAU + j / nM) % 1, ex = px + Math.sin(a[2] * 5 + j * 2.3 + k * 4) * T * 0.4, ey = py - T * 0.1 + (j % 2 ? -1 : 1) * k * T * 1.2, sz = Math.max(1, T * 0.035); c.globalAlpha = Math.sin(k * Math.PI) * 0.9; c.fillStyle = CFILL[(ci + j) % 4]; c.fillRect(ex - sz / 2, ey - sz / 2, sz, sz); } return 1; }   // (motes drifting off a tendril's bud)
    if (kind === 16) { const k = 0.5 + 0.5 * Math.sin(t * 1.1 + a[2]); c.globalAlpha = 1; gl(c, px, py, T * (a[5] || 0.12) * (3 + 1.5 * k), COLSTR[(a[4] | 0) % 4], 0.18 + 0.3 * k); return 1; }   // (a bulb breathing light)
    return 0; };

  // keys in GPAL (20zzk3e, v620 SC) name these: ks shore / reef / abyss, lk gshr / prsm / hued
  return { installed: true, HUE, HC };
})();
if (typeof window !== 'undefined') window.COL_LOOK = COL_LOOK;
