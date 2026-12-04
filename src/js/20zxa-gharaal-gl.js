/* ---------- (v478 BB) GHARAAL THE BURIED WITNESS in three dimensions (Rift 09's last boss: the Sanctuary of the Veiled Eye) ----------
   The 2D altar-beast of 20zx-rift-fiend-basilica-3.js rebuilt as a sculpted GPU model (BAS3, 20zva) and posed every frame on the fight's
   own body frame (its RIG: poseOf() (rear, crouch, lift, slump, hunch, slam, sink, rise, the yaw after the pet, the breath), bodyW() /
   groundW(), limbGeom(), the mound's rings, the horns, the back eyes, the arms' reach), so every part lies where the 2D drew it; hit
   areas, weak points (the eye, the exposed limb, the back eyes), the node and the fight untouched.
   THE MOUND: a ten-metre faceted mound of volcanic basalt (the 2D's rings, finer: chiselled triangles, vesicles, a glassy sheen, ochre
   dust on its lower flanks), a flat altar top with an ochre rim; THE CRACKS: the 2D's eight seams across it, dull red, blazing before
   the eye opens. EIGHT LIMBS: thick low basalt legs to squat hooves with three calcite claws; the exposed one stretched out with red
   seams pulsing. FIVE HORNS: ruined fluted calcite columns grown from its back (drums, an ochre band, two with a capital fragment, two
   with a sealed eye-stone, broken jagged tops, a collar of rubble), toppling as it dies. THE FACE: the enormous wet red eye (a slit that
   finds the pet) in a fleshy socket inside a brow of eight basalt plates, behind four wedge lids of basalt that slide back one by one.
   THE BACK EYES: two small eyes on the altar top between two lids. THE PADDLE ARMS: short basalt arms to flat paddles that drag the
   screens. Death: the lids slam, the horns topple, it sinks into the floor (cut at the floor). Its things: the calcite eye node (a
   cluster of calcite crystals round an open eye-stone, a red heart), the falling slabs and their rubble (basalt, cracked and dusted).
   Its marks (BB-FX): the slab rectangles (their edge, a band closing in, the slab's shadow growing), the heave's shock disc, the floor's
   cracks glowing with its own, a draining ring for the gaze and the witnesses' times (no numbers), gold rings round the bare weak
   points, the marked screen stop; the gaze cones themselves are the rift's (BAS.drawCone / drawPreview, BE's GPU hook). */
const GHARAAL_GL = (() => {
  const S3 = BAS3, MN = S3.MN, Y = S3.Y, A = S3.A, K = S3.K, { TAU, cl, lerp, vadd, vsub, vmul, vnrm, vcross, vlen, M3 } = K, MAT = S3.MAT, COL = S3.COL, nowMs = K.nowMs;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.gharaal ? FIEND_DEFS.gharaal.RIG : null; } catch (e) { return null; } };
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, AINFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0 }, SETS = [null, null], GOLD = '#FFE37A';
  const CFG = [{ q: 1, lon: 30, rs: 3, s: 9, eye: 30, ls: 9, lv: 8, cs: 7 }, { q: 0.6, lon: 16, rs: 1, s: 6, eye: 18, ls: 5, lv: 5, cs: 5 }];
  const G = A.model('Gharaal', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  const rnd = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  function set(L) { if (SETS[L] && G.MESH && G.MESH['mound' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), q = C.q, out = {}, Ab = R0.A, Bb = R0.B;
    /* the mound: its rings (the 2D's, with rs more between each), lon round it; every vertex jittered (fixed), flat triangles; the top a cap */
    { const B = GLM.builder(q), E = [], R = rnd(9071); for (let i = 0; i < R0.RINGS.length - 1; i++) for (let k = 0; k <= C.rs; k++) { if (k === C.rs && i < R0.RINGS.length - 2) continue; E.push(lerp(R0.RINGS[i], R0.RINGS[i + 1], k / C.rs)); }
      const V = E.map((e, i) => { const out2 = []; for (let j = 0; j < C.lon; j++) { const ph = (j + (i && i < E.length - 1 ? (R() - 0.5) * 0.4 : 0)) / C.lon * TAU, r = R0.rOfE(e) * (i === 0 ? 1 : 1 + (R() - 0.5) * 0.08), h = R0.BASE + R0.HH * e * (i === 0 ? 1 : 1 + (R() - 0.5) * 0.05); out2.push([Ab * r * Math.cos(ph), Bb * r * Math.sin(ph), h]); } return out2; });
      V.unshift(V[0].map(p => [p[0] * 1.02, p[1] * 1.02, 0]));   // (its foot on the floor)
      for (let i = 0; i < V.length - 1; i++) for (let j = 0; j < C.lon; j++) { const j2 = (j + 1) % C.lon, a = V[i][j], b = V[i][j2], cc = V[i + 1][j2], d = V[i + 1][j];
        if ((i + j) % 2) { B.facet([a, b, cc], MAT.BAS); B.facet([a, cc, d], MAT.BAS); } else { B.facet([a, b, d], MAT.BAS); B.facet([b, cc, d], MAT.BAS); } }
      B.facet(V[V.length - 1].slice(), MAT.BAS + 0.2);
      out['mound' + L] = B.done(); }
    // the cracks over it: the 2D's polylines laid on its surface (a hair outside), seams of red light
    { const B = GLM.builder(q), pt = ([ph, e]) => { const r = R0.rOfE(e) * 1.012; return [Ab * r * Math.cos(ph), Bb * r * Math.sin(ph), R0.BASE + R0.HH * e + 0.02]; };
      for (const cr of R0.CRACKS) for (let k = 0; k < cr.length - 1; k++) { const a = pt(cr[k]), b = pt(cr[k + 1]); B.tube(a, b, 0.075, 0.06, MAT.SEAM, { seg: 5 }); }
      out['cracks' + L] = B.done(); }
    out['limb' + L] = S3.unitSeg(q, MAT.BAS + 0.1, C.s, [[0, 1], [0.15, 1.08], [0.85, 0.96], [1, 0.9]]);
    out['knob' + L] = S3.unitBall(q, MAT.BAS + 0.1, C.s + 3);
    out['seam' + L] = S3.unitSeg(q, MAT.SEAM, 5, [[0, 1], [1, 1]]);
    // a hoof: a squat bevelled block (x outward), three calcite claws at its outer edge
    { const B = GLM.builder(q); B.box([0, 0, 0.25], [0.56, 0.72, 0.25], 0.1, MAT.BAS + 0.1); B.box([0, 0, 0.52], [0.46, 0.6, 0.04], 0.03, MAT.BAS + 0.2);
      for (const b of [-0.4, 0, 0.4]) B.crystal([0.42, b, 0.14], [1.0, b * 1.15, 0.03], 0.13, MAT.CAL, { n: 4, seed: b * 3 + 2, thin: 0.7 }); out['hoof' + L] = B.done(); }
    /* a horn: a ruined fluted column along x 0..1 (radius 0.6 -> 0.4, absolute), its top broken jagged; a collar of rubble at its root */
    { const B = GLM.builder(q), R = rnd(310), jag = []; for (let i = 0; i <= C.cs * 2; i++) jag.push((R() - 0.35) * 0.1);
      const rad = x => lerp(0.62, 0.42, x), topX = th => 1 + jag[Math.round((th / TAU) * C.cs * 2) % (C.cs * 2)];
      B.surf((u, v) => { const th = v * TAU, x = u * topX(th), r = rad(x) * (1 - 0.05 * Math.pow(Math.abs(Math.cos(th * 6)), 4)); return [x, r * Math.cos(th), r * Math.sin(th)]; }, 10, C.cs * 4, () => MAT.CAL + 0.2, { e: u => u, a: (u, v) => v });
      const cap = []; for (let i = 0; i < C.cs * 2; i++) { const th = i / (C.cs * 2) * TAU; cap.push([topX(th) - 0.005, rad(1) * Math.cos(th), rad(1) * Math.sin(th)]); } B.facet(cap, MAT.CAL);
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.4; B.sph([0.03, Math.cos(a) * 0.7, Math.sin(a) * 0.7], 0.2 + 0.06 * (k % 2), MAT.CAL, 6); }
      out['horn' + L] = B.done(); }
    { const B = GLM.builder(q); B.torX([0.66, 0, 0], 0.62, 0.1, MAT.CAL, { seg: C.cs * 3, rseg: 5 }); out['capital' + L] = B.done(); }
    // the eyes: a unit ball in its socket; the lids (four for the face, two for the back and the eye-stones), brow plates
    { const B = GLM.builder(q); S3.eyeBall(B, 1, C.eye); S3.socket(B, 1.02, 0.12, C.eye); out['eye' + L] = B.done(); }
    { const B = GLM.builder(q); S3.lid(B, 1.09, Math.PI / 4 - 0.035, 1.3, C.ls, C.lv, MAT.BAS + 0.2); out['lid4' + L] = B.done(); }
    { const B = GLM.builder(q); S3.lid(B, 1.09, Math.PI / 2 - 0.04, 1.32, C.ls, C.lv, MAT.BAS + 0.2); out['lid2' + L] = B.done(); }
    { const B = GLM.builder(q); S3.lid(B, 1.09, Math.PI / 2 - 0.04, 1.32, C.ls, C.lv, MAT.CAL); out['lidc' + L] = B.done(); }
    { const B = GLM.builder(q); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + TAU / 16; B.push([1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)], [0, 0, 0]); B.box([0.05, 1.2, 0], [0.26, 0.2, 0.44], 0.08, MAT.BAS + 0.2); B.pop(); } out['brow' + L] = B.done(); }
    { const B = GLM.builder(q); B.torX([0, 0, 0], 1.2, 0.26, MAT.BAS + 0.2, { seg: C.eye, rseg: 6 }); out['rim' + L] = B.done(); }
    // a paddle: a flat slab (x along the forearm), its calcite rim
    { const B = GLM.builder(q); B.box([0.28, 0, 0], [0.5, 0.46, 0.07], 0.05, MAT.BAS + 0.2); B.tube([0.78, -0.48, 0.02], [0.78, 0.48, 0.02], 0.05, 0.05, MAT.CAL, { seg: 5 }); out['paddle' + L] = B.done(); }
    // the node: a cluster of calcite crystals (lit from within)
    { const B = GLM.builder(q); for (const [dx, h, w, lean, sd] of [[-0.55, 1.3, 0.28, -0.25, 1], [0.6, 1.1, 0.26, 0.3, 2], [-0.15, 1.9, 0.34, -0.08, 3], [0.3, 1.55, 0.3, 0.12, 4], [0.05, 1.0, 0.24, 0.0, 5]]) B.crystal([dx, 0.05 * sd - 0.15, 0], [dx + lean, 0.05 * sd - 0.15, h], w, MAT.CAL + 0.3, { n: 6, seed: sd, belly: 0.35 }); out['node' + L] = B.done(); }
    // a slab: a basalt block (its top cracked; w x h x 0.35, unit, scaled)
    { const B = GLM.builder(q); B.box([0, 0, 0], [0.5, 0.5, 0.5], 0.04, MAT.BAS + 0.3); out['slab' + L] = B.done(); }
    /* (round 2) the parts in groups, one draw each: the BODY (the mound, the brow's plates and rim, in the body's own frame), the LIMBS
       (legs, hooves, arms, paddles), the HORNS (with their capitals and sealed eye-stones), the BACK EYES, every LID (all placed: uKind 2);
       the cracks and the great eye their own draws */
    S3.eyeAtt(out['eye' + L]);
    out['bodyg' + L] = S3.group([out['mound' + L], out['brow' + L], out['rim' + L]]);
    const lb = []; for (let i = 0; i < 8; i++) lb.push(out['limb' + L], out['limb' + L], out['knob' + L], out['hoof' + L]); for (let i = 0; i < 2; i++) lb.push(out['limb' + L], out['limb' + L], out['knob' + L], out['paddle' + L]);
    out['limbs' + L] = S3.group(lb);
    out['horns' + L] = S3.group([0, 1, 2, 3, 4].map(() => out['horn' + L]).concat([out['capital' + L], out['capital' + L], out['eye' + L], out['eye' + L], out['lidc' + L], out['lidc' + L], out['lidc' + L], out['lidc' + L]]));
    out['beyes' + L] = S3.group([out['eye' + L], out['eye' + L]]);
    out['lids' + L] = S3.group([out['lid4' + L], out['lid4' + L], out['lid4' + L], out['lid4' + L], out['lid2' + L], out['lid2' + L], out['lid2' + L], out['lid2' + L]]);
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  // an eye at p: gaze g, up z0, sc [depth, across, up]; lids (the mesh, their places round the gaze, open shares), the ball's look
  function eyeAt(items, ME, L, p, g, z0, sc, lidM, phs, opens, x, xl, ox, oy) { const gz = vnrm(g), zz = vnrm(vsub(z0, vmul(gz, K.vdot(z0, gz)))), Re = M3(gz, vcross(zz, gz), zz), o = [p[0] - ox, p[1] - oy, p[2]];
    items.push(Object.assign({ mesh: ME['eye' + L], R: Re, o, sc, outline: false }, x)); phs.forEach((ph, k) => items.push(Object.assign({ mesh: ME[lidM + L], R: S3.lidR(Re, ph, cl(opens[k]) * 1.22), o, sc, wear: 0.2 + k * 0.2 }, xl))); return Re; }

  const eyeR = (g, z0) => { const gz = vnrm(g), zz = vnrm(vsub(z0, vmul(gz, K.vdot(z0, gz)))); return M3(gz, vcross(zz, gz), zz); };
  function pose(FX, m, o) { const R0 = RIG(), L = MN.lod(); set(L); const ME = G.MESH, M = (FX.S && FX.S.started) ? FX.mem : R0.demoMem(FX, m), me = FX.me || { x: m.x, y: m.y + 8 };
    const P = R0.poseOf(FX, m), W = R0.bodyW(FX, m, P), Rb = A.frameOf(W, 1), ox = m.x, oy = m.y, items = [], halo = [], bt = M.bt || 0, fl2 = o.flash ? 1 : 0, rel = p => [p[0] - ox, p[1] - oy, p[2]], br = P.br, ck = M.crack || 0, sink = M.sink || 0, I = K.I3();
    const base = { glow2: fl2, fx: sink * 0.5 }, bsc = [1 + (br - 1) * 0.3, 1 + (br - 1) * 0.3, br];
    // the body (the mound breathing, the brow round the eye) and its cracks
    const BD = ME['bodyg' + L]; S3.gput(BD, 0, I, [0, 0, 0], bsc); S3.gput(BD, 1, I, [R0.EYE_U - 0.15, 0, R0.EYE_H], [1, 1.45, 1.36]); S3.gput(BD, 2, I, [R0.EYE_U - 0.1, 0, R0.EYE_H], [1, 1.42, 1.32]); S3.gdone(BD);
    items.push(Object.assign({ mesh: BD, R: Rb, o: rel(W(0, 0, 0)), wear: 0.5 }, base));
    items.push({ mesh: ME['cracks' + L], R: Rb, o: rel(W(0, 0, 0)), sc: bsc, glow: 0.35 + 1.6 * ck * (0.85 + 0.15 * Math.sin(bt * 5)), outline: false, fx: 0 });
    // the limbs: hip -> knee -> hoof (the 2D's limb: the knee bowed out and lifted); the paddle arms
    const LM = ME['limbs' + L]; let n = 0; const put = it => S3.gitem(LM, n++, it);
    for (let i = 0; i < 8; i++) { const g = R0.limbGeom(FX, m, i), nn = g.n, nl = Math.hypot(nn[0], nn[1]) || 1, nx = nn[0] / nl, ny = nn[1] / nl, oo = g.o, k = 0.3 - oo * 0.12, lift = 0.4 - oo * 0.15;
      const hip = g.hip, ft = g.foot, kn = [(hip[0] + ft[0]) / 2 + nx * 0.6 * k, (hip[1] + ft[1]) / 2 + ny * 0.6 * k, (hip[2] + 0.3) / 2 + lift];
      put(S3.segItem(null, hip, kn, 0.68, ox, oy)); put(S3.segItem(null, kn, [ft[0], ft[1], 0.35], 0.56, ox, oy)); put(S3.ballItem(null, kn, 0.6, ox, oy)); put({ R: M3([nx, ny, 0], [-ny, nx, 0], [0, 0, 1]), o: rel([ft[0], ft[1], 0]), sc: [1, 1, 1 - oo * 0.24] });
      if (oo > 0.05) { const pu = 0.6 + 0.4 * Math.sin(bt * 8), up = [0, 0, 0.62]; items.push(S3.segItem(ME['seam' + L], vadd(hip, [0, 0, 0.5]), vadd(kn, up), 0.07, ox, oy, { glow: oo * pu * 2, outline: false }), S3.segItem(ME['seam' + L], vadd(kn, up), [ft[0], ft[1], 0.62], 0.06, ox, oy, { glow: oo * pu * 2, outline: false }));
        halo.push([kn, 1.6, COL.RED_HI, 0.35 * oo * pu], [[ft[0], ft[1], 0.35], 1.4, COL.HOT, 0.3 * oo * pu]); } }
    const Wg = R0.groundW(FX, m, P); for (let s = 0; s < 2; s++) { const sd = s === 0 ? 1 : -1, a = (M.arm || [])[s] || { ext: 0 }, ext = R0.smooth(a.ext || 0), sh = W(R0.A * 0.86, sd * 2.0, R0.BASE + 0.2), idle = Wg(R0.A + 1.0 + Math.sin(bt * 0.85 + s * 2.1) * 0.22, sd * 2.35, 0.08), vo = Wg(0, sd, 0), vx0 = vo[0] - m.x, vy0 = vo[1] - m.y;
      const tgt = a.dx != null && ext > 0.001 ? [m.x + a.dx, m.y + a.dy, 0.25] : idle, hand = [lerp(idle[0], tgt[0], ext), lerp(idle[1], tgt[1], ext), lerp(idle[2], tgt[2], ext)], el = [(sh[0] + hand[0]) / 2 + vx0 * 0.55 * (1 - ext * 0.6), (sh[1] + hand[1]) / 2 + vy0 * 0.55 * (1 - ext * 0.6), (sh[2] + hand[2]) / 2 + 0.3];
      put(S3.segItem(null, sh, el, 0.27, ox, oy)); put(S3.segItem(null, el, hand, 0.21, ox, oy)); put(S3.ballItem(null, el, 0.28, ox, oy));
      const dd = vsub(hand, el); dd[2] = 0; const dl = vlen(dd) || 1; put({ R: M3([dd[0] / dl, dd[1] / dl, 0], [-dd[1] / dl, dd[0] / dl, 0], [0, 0, 1]), o: rel([hand[0], hand[1], hand[2] + 0.1]) }); }
    S3.gdone(LM); items.push(Object.assign({ mesh: LM, kind: 2, wear: 0.4 }, base));
    // the horns (toppling as it dies), their capitals and sealed eye-stones
    const HM = ME['horns' + L], fall = R0.smooth(M.hornFall || 0); let ce = 0, he = 0;
    R0.HORNS.forEach((H, i) => { const fd = H.v >= 0 ? 1 : -1, hb = R0.surfH(H.u, H.v), Hh = H.H * (1 - fall * 0.35), lv = H.lv + fall * fd * (1.0 + i * 0.12), lu = H.lu - fall * 0.3, b = W(H.u, H.v, hb - 0.25), tp = W(H.u + lu * Hh, H.v + lv * Hh, hb + Hh * (1 - fall * 0.5)), d = vsub(tp, b), Ln = vlen(d) || 1e-3, Rh = Y.along(d);
      S3.gput(HM, i, Rh, rel(b), [Ln, 1, 1]);
      if (H.cap) S3.gput(HM, 5 + ce++, Rh, rel(b), [Ln, 1, 1]);
      if (i === 1 || i === 3) { const ep = vadd(b, vmul(d, 0.42)), out2 = vnrm(vcross(d, [0, 0, 1])), face = vnrm(vadd(vmul(out2, K.vdot(out2, [0, 1, 0]) >= 0 ? 1 : -1), [0, 0.6, 0.2])), sp = vadd(ep, vmul(face, 0.5)), Re = eyeR(face, d), esc = [0.12, 0.28, 0.18];
        S3.gput(HM, 7 + he, Re, rel(sp), esc); for (const [j, ph] of [[0, 0], [1, Math.PI]]) S3.gput(HM, 9 + he * 2 + j, S3.lidR(Re, ph, 0), rel(sp), esc); he++; } });
    for (; ce < 2; ce++) S3.ghide(HM, 5 + ce); S3.gdone(HM); items.push({ mesh: HM, kind: 2, glow2: fl2, wear: 0.3 });
    // the face: the great eye (its own draw), four wedge lids; it finds the pet
    const LD = ME['lids' + L], lids = M.lid || [0, 0, 0, 0], open = Math.min(...lids), any = Math.max(...lids), gz2 = M.gazeK || 0, eyeC = W(R0.EYE_U, 0, R0.EYE_H), fwd = vnrm(vsub(W(1, 0, 0), W(0, 0, 0))), lk = [cl((me.x - m.x) / 12, -1, 1), cl((me.y - m.y - 6) / 12, -1, 1)];
    const gaze = vnrm(vadd(vadd(fwd, [lk[0] * 0.25, lk[1] * 0.15, 0]), [0, 0.35, 0.55])), sc = [1.25, 1.62, 1.62], Rf = eyeR(gaze, [0, 0, 1]);
    items.push(Object.assign({ mesh: ME['eye' + L], R: Rf, o: rel(eyeC), sc, outline: false, glow: any > 0.02 ? 0.25 + gz2 * 1.3 + ck * 0.2 : 0, spill: cl(0.6 - gz2 * 0.4), kind: 0, wear: 0.4 }, base, { fx: sink * 0.6 }));
    [Math.PI / 2, Math.PI, -Math.PI / 2, 0].forEach((ph, k) => S3.gput(LD, k, S3.lidR(Rf, ph, R0.smooth(lids[k] || 0) * 1.22), rel(eyeC), sc));
    if (any > 0.1) halo.push([vadd(eyeC, vmul(fwd, 0.8)), 3.2 * (1 + gz2 * 0.6), COL.REDL, (0.16 + 0.4 * gz2) * any]);
    if (ck > 0.1 && open < 0.5) halo.push([vadd(eyeC, vmul(fwd, 0.6)), 2.2, COL.RED_HI, 0.22 * ck]);
    // the back eyes
    const BE = ME['beyes' + L]; let bgl = 0;
    R0.BACK_EYES.forEach((E, i) => { const p = W(E.u, E.v, R0.surfH(E.u, E.v) + 0.12), op = cl((M.blid || [0, 0])[i]), Re = eyeR([lk[0] * 0.3, 0.55, 1], fwd), esc = [0.3, 0.62, 0.36];
      S3.gput(BE, i, Re, rel(p), esc); S3.gput(LD, 4 + i * 2, S3.lidR(Re, Math.PI / 2, op * 1.22), rel(p), esc); S3.gput(LD, 5 + i * 2, S3.lidR(Re, -Math.PI / 2, op * 1.22), rel(p), esc); bgl = Math.max(bgl, op * 0.6);
      if (op > 0.3) halo.push([p, 1.4, COL.RED_HI, 0.35 * op]); });
    S3.gdone(BE); S3.gdone(LD); items.push(Object.assign({ mesh: BE, kind: 2, glow: bgl, spill: 0.4, outline: false, wear: 0.3 }, base), Object.assign({ mesh: LD, kind: 2, wear: 0.2 }, base));
    const stun = (M.stunK || 0) > 0.3;
    INFO.lod = L; return { items, halo, P, W, stun, eyeC }; }

  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = (FX.S && FX.S.started) ? FX.mem : null; if (M && m.dead && !M.rem && FX.S.started) return true; let R;
    try { const t0 = nowMs(); R = pose(FX, m, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Gharaal: pose', e); return false; }
    const R0 = RIG(), Mm = M || FX.mem || {}, rise = Mm.rise == null ? 1 : Mm.rise, sunk = rise < 0.999 || (Mm.sink || 0) > 0.001;
    FX.K.shade(c, X, Y0 + T * 0.5, (R0.B + 1.8) * T, (R0.A + 1.2) * T * 0.62, 0.6 * rise, '#08080A');
    if (sunk) FX.K.shade(c, X, Y0 + T * 0.4, (R0.B + 0.8) * T, (R0.A + 0.6) * T * 0.75, 0.75, '#040405');
    let ok = false; try { ok = MN.draw(c, X, Y0, T, R.items, { light: 'sanctuary', t: Mm.bt || t, flash: m.flash > 0 ? 1 : 0, clip: 0 }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Gharaal: draw', e); }
    if (!ok) return false;
    const F = A.fg(); if (F) { const Q = F.begin(c, null), sx = p => X + (p[0] - m.x) * T, sy = p => Y0 + (p[1] - m.y - p[2]) * T;
      try { for (const h of R.halo) Q.glow(sx(h[0]), sy(h[0]), h[1] * T, h[2], h[3]);
        if ((Mm.stunK || 0) > 0.05) { const e = vadd(R.eyeC, [0, 0, 1.9]), bt = Mm.bt || t; for (let i = 0; i < 4; i++) { const a = bt * 2.6 + i * TAU / 4; Q.glow(sx(e) + Math.cos(a) * T * 1.9, sy(e) + Math.sin(a) * T * 0.45, T * 0.35, COL.WHITE, 0.8 * Mm.stunK); } }
        if (rise < 0.999) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI + 0.1; Q.glow(X + Math.cos(a) * (R0.B + 0.6) * T, Y0 + T * 0.4 + Math.sin(a) * (R0.A + 0.5) * T * 0.75, T * 1.6, '#8A7C60', 0.3 * (1 - rise)); } } finally { F.flush(c); } }
    return true; }

  /* ---------- the node (the fight's obj) ---------- */
  const NINFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0 };
  function drawNode(c, FX, o, X, Y0, T, t) { if (!gpu()) return false; const L = MN.lod(); set(L); const ME = G.MESH, k = RIG().smooth(o.born == null ? 1 : o.born), pu = 0.6 + 0.4 * Math.sin(t * 6), items = [];
    items.push({ mesh: ME['node' + L], o: [0, 0, -0.1 + (k - 1) * 2], sc: [1, 1, k], glow: 0.8 + 0.6 * pu, wear: 0.3 });
    eyeAt(items, ME, L, [0, 0.3, 0.7 * k], [0, 0.75, 0.45], [0, 0, 1], [0.24, 0.32, 0.27], 'lidc', [Math.PI / 2, -Math.PI / 2], [1, 1], { glow: 0.6 + 0.4 * pu, spill: 0.5 }, {}, 0, 0);
    FX.K.shade(c, X, Y0, T * 1.1, T * 0.4, 0.45, '#0A0A0E');
    let ok = false; try { ok = MN.draw(c, X, Y0, T, items, { light: 'sanctuary', t, clip: 0 }, G, NINFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Gharaal: node', e); }
    if (!ok) return false; const F = A.fg(); if (F) { const Q = F.begin(c, null); try { Q.glow(X, Y0 - T * 0.5, T * 2.0, COL.RED_HI, 0.14 * k * pu);   /* (round 2: a faint red heart under white crystals) */ } finally { F.flush(c); } }
    return true; }

  /* ---------- the slabs: falling (the air) and as rubble (on the floor) ---------- */
  function slabs(c, FX, T, t, list, INF) { if (!list.length) return true; const L = MN.lod(); set(L); const ME = G.MESH, C = FX.C, ox = C.x, oy = C.y, items = [];
    for (const s of list) items.push({ mesh: ME['slab' + L], R: Y.rotZ(s.a), o: [s.x - ox, s.y - oy, s.z + 0.18], sc: [s.w, s.h, 0.36], al: s.al == null ? 1 : s.al, wear: (s.seed || 1) % 1 });
    try { return MN.draw(c, FX.sx(ox), FX.sy(oy), T, items, { light: 'sanctuary', t, clip: 0 }, G, INF); } catch (e) { G.fail(); return false; } }

  /* ---------- on the floor: the slab rectangles, the heave's shock, the glowing floor cracks, the rubble, the gaze's ring ---------- */
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m, C = FX.C; if (!M || !M.P || !m) return false; const F = A.fg(); if (!F || !gpu()) { M.bbGL = false; return false; }
    M.bbGL = true; const R0 = RIG(), sx = FX.sx, sy = FX.sy, RX = R0.rxOf(FX);
    // the rubble of fallen slabs (basalt blocks on the floor)
    const rub = []; for (const z of FX.S.hz) { if (z.ink !== 'rubble') continue; const fade = Math.min(1, z.age / 0.15, (z.life - z.age) / 0.8); if (fade > 0) rub.push({ x: z.x, y: z.y, a: z.a, w: z.w * 0.92, h: z.h * 0.92, z: -0.2 * (1 - fade), al: fade, seed: z.seed }); }
    slabs(c, FX, T, t, rub, AINFO);
    let Q = F.begin(c, null);
    try {
      { const X0 = sx(m.x), Y0 = sy(m.y), k = Math.min(1, (M.crack || 0) + (M.slam || 0) * 0.6) * (m.dead ? 1 - R0.smooth(M.sink * 2) : 1), R = R0.rnd(911);
        if (k > 0.03) for (let i = 0; i < 11; i++) { const a = Math.PI * (0.05 + 0.9 * (i / 10)) + (R() - 0.5) * 0.2; let x = X0 + Math.cos(a) * (R0.B + 0.4) * T, y = Y0 + Math.sin(a) * (R0.A + 0.4) * T;
          for (let j = 0; j < 4; j++) { const x2 = x + Math.cos(a + (R() - 0.5) * 0.8) * T * (0.8 + R() * 0.8), y2 = y + Math.sin(a + (R() - 0.5) * 0.8) * T * (0.6 + R() * 0.6); Q.rbeam(x, y, x2, y2, T * 0.22, COL.RED_HI, 0.55 * k * (1 - j * 0.15), 1, 0.3); x = x2; y = y2; } } }
      for (const s of FX.S.tele) { if (s.done || !s.ink) continue; const u = cl(s.age / s.t) * 0.999, X = sx(s.x), Y0 = sy(s.y);
        if (s.kind === 'slab') { const ca = Math.cos(s.a), sa = Math.sin(s.a), hw = s.w / 2 * T * 1.2, hh = s.h / 2 * T * 1.2; Q.quad(784, X, Y0, ca * hw, sa * hw, -sa * hh, ca * hh, COL.AMBER, 1, u, (s.seed || 1) % 40, s.w / s.h); }
        else if (s.kind === 'shock') { const R = s.r * T * 1.14; Q.quad(780, X, Y0, R, 0, 0, R, COL.AMBER, 1, u, 3, 0); } }
      if (M.G && !M.G.resolved) { const G2 = M.G, src = G2.src, tot = Math.max(0.01, G2.castAt - (G2.state === 'hold' ? G2.holdAt : 0)), left = cl((G2.castAt - G2.t) / tot); S3.ring(Q, sx(src.x), sy(src.y), T * 2.4, left, G2.state === 'hold' ? COL.REDL : COL.RED_HI, 0, 0.9); }
      if (M.W) { const W2 = M.W; for (const E of W2.eyes) if (!E.live && W2.t >= E.openAt - 0.01) S3.ring(Q, sx(E.src.x), sy(E.src.y), T * 1.5, cl((E.liveAt - W2.t) / Math.max(0.01, E.liveAt - E.openAt)), COL.RED_HI, 0, 0.9);
        const P = W2.pick; if (P && P.scr && P.scr.i !== P.j && !P.scr.moving) { const st = P.scr.stops[P.j]; S3.ring(Q, sx(st[0]), sy(st[1]), T * 2.4, 1, GOLD, 1, 0.9); Q.glow(sx(st[0]), sy(st[1]) - T * 0.8 - Math.abs(Math.sin(t * 4)) * T * 0.2, T * 0.6, GOLD, 0.7); } }
    } finally { F.flush(c); }
    // the gaze cones: the rift's own (BE's GPU hook behind BAS.drawCone / drawPreview)
    if (M.G && RX && R0.has()) { const G2 = M.G, src = G2.src; if (G2.state === 'lids' || G2.state === 'crack') BAS.drawPreview(c, RX, src, src.a); else if (G2.state === 'hold' && !G2.resolved) BAS.drawCone(c, RX, src, 1); }
    return true; }

  /* ---------- in the air: the falling slabs, gold rings round the bare weak points ---------- */
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.P) return false; if (!gpu()) { M.bbAir = false; return false; } M.bbAir = true;
    const fall = []; for (const s of FX.S.tele) if (s.ink === 'slab' && !s.done) { const u = s.age / s.t; if (u < 0.55) continue; const k = (u - 0.55) / 0.45; fall.push({ x: s.x, y: s.y, a: s.a, w: s.w * 0.9, h: s.h * 0.9, z: Math.pow(1 - k, 2) * 13, seed: s.seed }); }
    slabs(c, FX, T, t, fall, AINFO);
    const F = A.fg(), Q = F.begin(c, null); try { const wk = FX.S.weak, pu = 0.5 + 0.5 * Math.sin(t * 7);
      for (const k of ['limb', 'eye', 'beye0', 'beye1']) { const w = wk[k]; if (!w || w.dead) continue; S3.ring(Q, FX.sx(w.x), FX.sy(w.y), T * (w.r + 0.2 + pu * 0.15) / 0.8, 1, GOLD, 1, 0.8); }
      if (M.W && M.W.node && !M.W.node.dead && M.G && !M.G.resolved) { const n = M.W.node; S3.ring(Q, FX.sx(n.x), FX.sy(n.y), T * 1.8, cl((M.G.castAt - M.G.t) / Math.max(0.01, M.G.castAt)), COL.REDL, 0, 0.9); }
    } finally { F.flush(c); }
    return true; }
  function init(FX) { if (!gpu()) return; A.wrapFX(FX); }
  function preload(P) { if (!P || !P.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO, { air: AINFO, node: NINFO });
  return { G, gpu, draw, drawNode, overlay, drawFx, init, preload, info, get kit() { return A; } };
})();
