/* ---------- (v478 BB) THESSARYM, THE VEIL SERPENT in three dimensions (Rift 09's second boss: the Reliquary) ----------
   The 2D serpent of 20zw-rift-fiend-basilica-2.js rebuilt as a sculpted GPU model (BAS3, 20zva) and posed every frame on the fight's own
   chain (its RIG: the head, seven segments and the tail tip easing behind their targets; headGeo() for the head's frame, its rear, reel
   and fins; segMesh() for each segment's place and tangent), so it lies where the 2D drew it: hit areas, weak points, timings untouched.
   THE SEGMENTS: seven heavy faceted calcite barrels (the 2D's section, carved with ochre grooves round their middle rings), on dark
   creased sinew GAPS; on top of each a small red eye between two stone lids (shivering shut; opened, a wet red eye looks up; while it
   judges its order is told by beads of light over it, never a number). THE NECK: a thick dark tube with two calcite collar plates.
   THE TAIL: tapering sinew to a pale stone spike. THE HEAD: the broad faceted wedge (no jaw), a ridge from snout to crown, two hooked
   fins flexing (spread and lifted as it rears), and in the ridge the red VERTICAL EYE between two stone lids that part as it attacks.
   It rises out of the floor (cut at the floor), breathes, ripples, rears before Unveiling, reels, and dies segment by segment: each eye
   shuts, the stone settles low and greys (the fight's settle). Its marks (BB-FX, glow only): the numbered gaze lanes (the next one
   filling, its order as beads along it, a draining ring at the pet for its time), closed lanes fading, the Unveiling's beam (a gaze of
   red light following, frozen, then firing with a hot core; the screens' shadows cut in by the 2D's own clip and BE's shadow hook), the
   beam's shaft in the air, the tail sweep (the turn it will run, then the swept sector behind the lashing tail), its scar. */
const THESSARYM_GL = (() => {
  const S3 = BAS3, MN = S3.MN, Y = S3.Y, A = S3.A, K = S3.K, { TAU, cl, lerp, vadd, vsub, vmul, vnrm, vcross, vlen, M3 } = K, MAT = S3.MAT, COL = S3.COL, nowMs = K.nowMs;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.thessarym ? FIEND_DEFS.thessarym.RIG : null; } catch (e) { return null; } };
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null], ZERO8 = [0, 0, 0, 0, 0, 0, 0, 0];
  const CFG = [{ q: 1, s: 8, eye: 22, ls: 8, lv: 8, sub: 2 }, { q: 0.6, s: 6, eye: 14, ls: 5, lv: 5, sub: 1 }];
  const G = A.model('Thessarym', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  // a segment (true size for girth w): the 2D's section (seven points) through four rings, flat facets, end caps; local x along, z up from its base
  // (round 2: the 2D's own five-point section through its four rings: twelve big clean blocks, the seams between them faint)
  function segment(B, w) { const L = 0.5 * w, Wd = 0.56 * w, Hh = 0.4 * w, sec = [[-1, 0], [-0.8, 0.62], [0, 1], [0.8, 0.62], [1, 0]];
    const rings = [[-1, 0.78, 0.84], [-0.36, 1, 1], [0.36, 1, 1], [1, 0.78, 0.84]];
    const R = rings.map(([al, s, h]) => sec.map(([u, v]) => [al * L, u * Wd * s, v * Hh * h]));
    for (let r = 0; r < R.length - 1; r++) for (let s = 0; s < sec.length - 1; s++) B.facet([R[r][s], R[r][s + 1], R[r + 1][s + 1], R[r + 1][s]], MAT.CAL + 0.4);
    B.facet(R[0].slice().reverse(), MAT.CAL + 0.4); B.facet(R[R.length - 1].slice(), MAT.CAL + 0.4); return B; }
  function set(L) { if (SETS[L] && G.MESH && G.MESH['head' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), q = C.q, out = {};
    R0.WK.forEach((w, i) => { const B = GLM.builder(q); segment(B, w); out['seg' + i + L] = B.done(); });
    out['gap' + L] = S3.unitSeg(q, MAT.SINEW, C.s + 2, [[0, 1], [0.5, 0.92], [1, 1]]);
    out['tail' + L] = S3.unitSeg(q, MAT.SINEW, C.s + 2, [[0, 1], [0.5, 0.62], [1, 0.25]]);
    out['spike' + L] = S3.unitSpike(q, MAT.CAL, 5);
    out['collar' + L] = (() => { const B = GLM.builder(q); B.ell([0, 0, 0], [1, 1, 0.42], MAT.CAL + 0.4, { seg: C.s + 4, rings: 6 }); return B.done(); })();
    // the head: the 2D's faceted wedge in its own frame (f, l, u; x 1.3), the faces carved flat, a lower jawless keel
    { const B = GLM.builder(q), W = 0.94, P = (a, b, c) => [a * 1.3, b * 1.3, c * 1.3], tip = P(1.08, 0, -0.04), crown = P(0.02, 0, 0.44), bl = P(-0.5, W, 0.04), br = P(-0.5, -W, 0.04), nape = P(-0.66, 0, 0.22),
        tipD = P(1.0, 0, -0.24), blD = P(-0.46, W * 0.94, -0.26), brD = P(-0.46, -W * 0.94, -0.26), napeD = P(-0.62, 0, -0.2), mid = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
      // (each upper face split along its middle so the brow and the cheek turn a little: a carved, not a flat, head)
      const ridge = mid(tip, crown, 0.5); ridge[2] += 0.05; const cl0 = mid(tip, bl, 0.5), cr0 = mid(tip, br, 0.5); cl0[2] += 0.06; cr0[2] += 0.06;
      for (const f of [[tip, ridge, cl0], [ridge, crown, bl, cl0], [tip, cr0, ridge], [ridge, cr0, br, crown], [crown, nape, bl], [crown, br, nape], [tip, cl0, bl, blD, tipD], [tip, tipD, brD, br, cr0], [bl, nape, napeD, blD], [nape, br, brD, napeD], [tipD, blD, napeD, brD]]) B.facet(f, MAT.CAL + 0.4);
      out['head' + L] = B.done(); }
    // a fin: the web (two faces a little apart) and its hook along the edge; in the head's frame, b measured out from the head's side
    { const B = GLM.builder(q), pts = [[-0.42, -0.04, 0.03], [-0.68, 0.42, 0.16], [-0.5, 0.78, 0.36], [-0.08, 0.72, 0.5], [0.12, 0.5, 0.42], [0.22, 0.04, 0.12]];
      for (const dz of [-0.035, 0.035]) B.facet(pts.map(p => [p[0], p[1], p[2] + dz]), MAT.CAL + 0.4);
      for (let i = 1; i < 4; i++) B.tube(pts[i], pts[i + 1], 0.1 - i * 0.02, 0.08 - i * 0.02, MAT.CAL, { seg: 6 });
      for (let i = 1; i < 4; i++) B.tube([-0.38, 0.02, 0.06], pts[i], 0.035, 0.02, MAT.SINEW, { seg: 5 });
      out['fin' + L] = B.done(); }
    // the eyes (a unit ball in its socket, two lids that part across it: x the gaze, z the slit's long axis)
    { const B = GLM.builder(q); S3.eyeBall(B, 1, C.eye); S3.socket(B, 1.0, 0.07, C.eye, MAT.FLESH); out['eye' + L] = B.done(); }
    { const B = GLM.builder(q); S3.lid(B, 1.1, Math.PI / 2 - 0.035, 1.38, C.ls, C.lv); out['lid' + L] = B.done(); }
    /* (round 2) the parts in groups, one draw each: STONE (the seven segments, the head, its fins, the collars, the spike; uKind 3: placed,
       and greying as it settles), SINEW (the gaps, the neck, the tail: its creases from its length), the segments' EYES, every LID; the
       head's own eye its own draw (its iris from its own frame) */
    S3.alongAtt(out['gap' + L]); S3.alongAtt(out['tail' + L]); S3.eyeAtt(out['eye' + L]);
    out['stone' + L] = S3.group(R0.WK.map((w, i) => out['seg' + i + L]).concat([out['head' + L], out['fin' + L], out['fin' + L], out['collar' + L], out['collar' + L], out['spike' + L]]));
    out['sinew' + L] = S3.group(Array(16).fill(out['gap' + L]).map((g, i) => (i >= 14 ? out['tail' + L] : g)));
    out['eyes' + L] = S3.group(Array(7).fill(out['eye' + L])); out['lids' + L] = S3.group(Array(16).fill(out['lid' + L]));
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* an eye's frame at p: gaze g, its slit along z0 */
  function eyeR(g, z0) { const gz = vnrm(g), zz = vnrm(vsub(z0, vmul(gz, K.vdot(z0, gz)))); return M3(gz, vcross(zz, gz), zz); }
  function pose(FX, m, o) { const R0 = RIG(), L = MN.lod(); set(L); const ME = G.MESH, M = FX.mem || {}; if (!M.chain) R0.solve(m, M, 0, true);
    const S = M.chain, ox = m.x, oy = m.y, items = [], halo = [], bt = M.bt || 0, fl2 = o.flash ? 1 : 0, st = M.settle || ZERO8, NS = R0.NS, rel = p => [p[0] - ox, p[1] - oy, p[2]];
    const SN = ME['sinew' + L], SO = ME['stone' + L], EY = ME['eyes' + L], LD = ME['lids' + L]; let nS = 0, nL = 0;
    const lidsAt = (p, Re, sc, open) => { for (const ph of [0, Math.PI]) S3.gput(LD, nL++, S3.lidR(Re, ph, cl(open) * 1.25), rel(p), sc); };
    // the gaps (sinew), the neck, the tail
    for (let k = 1; k < NS; k++) { const a = S[k], b = S[k + 1], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - 0.06], r = 0.25 * Math.min(R0.WK[k - 1], R0.WK[k]);
      S3.gitem(SN, nS++, S3.segItem(null, a, mid, r, ox, oy)); S3.gitem(SN, nS++, S3.segItem(null, mid, b, r, ox, oy)); }
    const Hg = R0.headGeo(M), nape = Hg.nape, s1 = S[1], nm = [(s1[0] + nape[0]) / 2, (s1[1] + nape[1]) / 2, Math.max(s1[2], nape[2]) * 0.92 + 0.12], hst = st[7];
    S3.gitem(SN, nS++, S3.segItem(null, s1, nm, 0.31, ox, oy)); S3.gitem(SN, nS++, S3.segItem(null, nm, nape, 0.28, ox, oy));
    const ta = S[NS], tb = S[NS + 1], tm = [lerp(ta[0], tb[0], 0.5), lerp(ta[1], tb[1], 0.5), lerp(ta[2], tb[2], 0.5) + 0.15 + (M.tailLift || 0) * 0.3];
    S3.gitem(SN, nS++, S3.segItem(null, ta, tm, 0.2, ox, oy)); S3.gitem(SN, nS++, S3.segItem(null, tm, tb, 0.12, ox, oy)); S3.gdone(SN);
    items.push({ mesh: SN, kind: 2, glow2: fl2, fx: hst * 0.5, wear: 0.3 });
    // the stone: seven segments, the head, its fins, the collars, the spike
    let eyeGl = 0;
    for (let i = 0; i < NS; i++) { const sg = R0.segMesh(S, i, M), w = sg.w, base = sg.p[2] - 0.16 * w, sti = st[i], SK = 1.16;
      S3.gput(SO, i, M3([sg.ax, sg.ay, 0], [-sg.ay, sg.ax, 0], [0, 0, 1]), rel([sg.p[0], sg.p[1], base]), [SK, SK, SK * (1 - sti * 0.22)]);   /* (drawn a little larger than the 2D's girth: its ink outline made those read bigger) */
      const top = [sg.p[0], sg.p[1], base + 0.4 * w * (1 - sti * 0.22) * SK - 0.02], ew = 0.28 * w * (1 + ((M.segEye || ZERO8)[i] || 0) * 0.15), eye = (M.segEye || ZERO8)[i] || 0, hk = (M.segHit || ZERO8)[i] || 0, shiver = eye < 0.05 ? Math.max(0, Math.sin(bt * 0.9 + i * 1.7) - 0.93) * 2 : 0, Re = eyeR([0, 0.35, 1], [sg.ax, sg.ay, 0]), esc = [ew * 0.5, ew * 0.55, ew];
      S3.gput(EY, i, Re, rel(top), esc); lidsAt(top, Re, esc, Math.max(0, eye * 1.05 - 0.05) + shiver); eyeGl = Math.max(eyeGl, eye * 0.6 + hk * 0.4);
      if (eye > 0.3) halo.push([vadd(top, [0, 0, 0.1]), 0.9 * w, COL.RED_HI, 0.4 * eye]);
      const num = (M.segNum || ZERO8)[i]; if (num > 0 && eye > 0.1) { const nxt = M.segNext === num, an = Math.atan2(sg.ay, sg.ax); for (let k = 0; k < num; k++) { const a = (k - (num - 1) / 2) * 0.42; halo.push([[top[0] + Math.cos(an) * a, top[1] + Math.sin(an) * a, top[2] + 0.95 + Math.sin(bt * 3 + i) * 0.05], nxt ? 0.36 + 0.06 * Math.sin(bt * 12) : 0.26, nxt ? COL.WHITE : COL.AMBER, Math.min(1, eye * 1.4) * (nxt ? 0.95 : 0.75)]); } } }
    S3.gdone(EY); items.push({ mesh: EY, kind: 2, glow: eyeGl, glow2: fl2, spill: 0.55, outline: false, wear: 0.4 });
    const f = Hg.f, l = Hg.l, u = Hg.u, H = Hg.H, fin = M.fin || 0, fl = 1 + fin * 0.35, flk = fin * 0.3 + Math.sin(bt * 2.4) * 0.05, W = 0.92 + fin * 0.05, eye = cl(M.eyeR || 0);
    S3.gput(SO, NS, M3(f, l, u), rel(H), [1.08, 1.08, 1.08]);
    [1, -1].forEach((s2, j) => { const ly = vadd(vmul(l, s2 * fl * 1.3), vmul(u, flk * 1.3 / 0.6)); S3.gput(SO, NS + 1 + j, M3(vmul(f, 1.3), ly, vmul(u, 1.3)), rel(vadd(H, vmul(l, s2 * W * 1.3)))); });
    [0.35, 0.68].forEach((uu, j) => { const qp = [lerp(s1[0], nape[0], uu), lerp(s1[1], nape[1], uu), lerp(s1[2], nape[2], uu) + 0.14 + Math.sin(uu * Math.PI) * 0.1], d = vsub(nape, s1), w = 0.36 - uu * 0.06; S3.gput(SO, NS + 3 + j, K.frameXZ(d, [0, 0, 1]), rel(qp), [w * 0.7, w, w]); });
    { const d = vnrm(vsub(tb, tm)); S3.gitem(SO, NS + 5, S3.segItem(null, vsub(tb, vmul(d, 0.12)), vadd(tb, vmul(d, 0.62)), 0.18, ox, oy)); }
    S3.gdone(SO); let stAvg = 0; for (let i = 0; i < 8; i++) stAvg += st[i] / 8;
    items.push({ mesh: SO, kind: 3, glow2: Math.max(fl2, (M.eyeHit || 0) * 0.6), fx: stAvg * 0.75, wear: 0.6 });
    // the head's eye (its own draw) and its two lids
    const ep = Hg.P(0.5, 0, 0.29), fire = M.U && (M.U.st === 'fire' || M.U.st === 'frozen') ? 1 : 0, eh = M.eyeHit || 0, Rh = eyeR(vadd(u, vmul(f, 0.55)), vsub(Hg.crown, Hg.tip)), hsc = [0.26, 0.3, 0.56];
    items.push({ mesh: ME['eye' + L], R: Rh, o: rel(ep), sc: hsc, spill: cl(0.6 - fire * 0.45 + eh * 0.3), glow: eye * 0.4 + fire * 1.0 + eh * 0.4, kind: m.stunT > 0 && M.stunKind === 'reel' ? 1 : 0, glow2: fl2, fx: hst * 0.75, outline: false, wear: 0.5 });
    lidsAt(ep, Rh, hsc, eye); S3.gdone(LD); items.push({ mesh: LD, kind: 3, glow2: fl2, fx: stAvg * 0.75, wear: 0.3 });
    if (eye > 0.03) halo.push([ep, 1.6 + fire * 0.8, COL.REDL, Math.min(1, 0.35 * eye + fire * 0.4 + eh * 0.4) * 0.7]);
    INFO.lod = L; return { items, halo, S }; }

  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem || {}; let R;
    try { const t0 = nowMs(); R = pose(FX, m, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Thessarym: pose', e); return false; }
    const rise = M.rise == null ? 1 : M.rise, R0 = RIG();
    FX.K.shade(c, X, Y0 + T * 0.15, T * (R0.RR + 1.6), T * (R0.RR + 1.0), 0.45 * rise + 0.25, '#14120E');
    if (rise < 0.999) FX.K.shade(c, X, Y0, T * (R0.RR + 1.2), T * (R0.RR + 0.8), 0.6 * (1 - rise * 0.6), '#060506');
    let ok = false; try { ok = MN.draw(c, X, Y0, T, R.items, { light: 'reliquary', t: M.bt || t, flash: m.flash > 0 ? 1 : 0, clip: 0 }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Thessarym: draw', e); }
    if (!ok) return false;
    const F = A.fg(); if (F) { const Q = F.begin(c, null), sx = p => X + (p[0] - m.x) * T, sy = p => Y0 + (p[1] - m.y - p[2]) * T;
      try { for (const h of R.halo) Q.glow(sx(h[0]), sy(h[0]), h[1] * T, h[2], h[3]);
        if ((M.reel || 0) > 0.4) { const h = R.S[0], bt = M.bt || t; for (let i = 0; i < 3; i++) { const a = bt * 3.2 + i * TAU / 3; Q.glow(sx(h) + Math.cos(a) * T * 0.8, sy(h) - T * 1.1 + Math.sin(a) * T * 0.25, T * 0.3, COL.HOT, 0.8); } }
        if (rise < 0.999) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.3; Q.glow(X + Math.cos(a) * T * (R0.RR + 0.9), Y0 + Math.sin(a) * T * (R0.RR + 0.5), T * 1.2, '#B0A892', 0.25 * (1 - rise)); } } finally { F.flush(c); } }
    return true; }

  /* ---------- on the floor ---------- */
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return false; const F = A.fg(); if (!F || !G.on()) { M.bbGL = false; return false; }
    M.bbGL = true; const R0 = RIG(), sx = FX.sx, sy = FX.sy, me = FX.me, J = M.J, U = M.U, S = M.SW; c.save(); R0.floorClip(c, FX, T); let Q = F.begin(c, null);   // (inside the court, as the 2D: the beam and the lanes end at its wall)
    try {
      for (const k of M.marks) { const a = cl((k.life - k.t) / 1.2) * 0.5, Rr = (R0.RR + 2.4) / 0.8 * T; if (a > 0.01) S3.ring(Q, sx(k.x), sy(k.y), Rr, 1, '#9C9078', 0, a); }
      if (J) { const next = J.lanes.find(L2 => L2.st === 'wait');
        for (const L2 of J.lanes) { const hot = L2.st === 'hot', isNext = L2 === next, u = isNext ? cl((J.t - (L2.fireAt - 1.2)) / 1.2) : 0;
          if (L2.st === 'closed') { const a = cl(1 - L2.t / 1.4); if (a > 0.02) S3.lane(Q, FX, L2.x + Math.cos(L2.a) * 0.4, L2.y + Math.sin(L2.a) * 0.4, L2.a, L2.len - 0.4, L2.w, T, 1 - a, COL.SAFE, L2.k * 7, 2); continue; }
          S3.lane(Q, FX, L2.x + Math.cos(L2.a) * 0.4, L2.y + Math.sin(L2.a) * 0.4, L2.a, L2.len - 0.4, L2.w, T, hot ? 1 + cl(L2.t / 0.3) : isNext ? 0.15 + 0.84 * u : 0.12, hot ? COL.REDL : COL.AMBER, L2.k * 7, 0);
          // its order, as beads of light along it (no numbers)
          const ca = Math.cos(L2.a), sa = Math.sin(L2.a); for (const d of [3.2, 9, 15]) for (let k = 0; k < L2.num; k++) { const off = (k - (L2.num - 1) / 2) * 0.36; Q.glow(sx(L2.x + ca * d - sa * off), sy(L2.y + sa * d + ca * off), T * (isNext ? 0.3 : 0.22), isNext ? COL.WHITE : COL.AMBER, isNext ? 0.85 : 0.55); } }
        if (next) S3.ring(Q, sx(me.x), sy(me.y) + T * 0.05, T * 1.15, cl((next.fireAt - J.t) / 1.75), COL.AMBER, 0, 1); }
      if (U && U.st !== 'open') { const src = U.src, R = src.len * T * 1.04, ca = Math.cos(src.a), sa = Math.sin(src.a), fire = U.st === 'fire', frz = U.st === 'frozen';
        Q.quad(781, sx(src.x), sy(src.y), ca * R, sa * R, -sa * R, ca * R, fire ? COL.REDL : COL.REDL, 1, fire ? 1 : frz ? 0.55 + 0.15 * Math.sin(t * 10) : 0.25, 11 + (fire ? 300 : 100), src.spread);
        if (U.st === 'lock') Q.rbeam(sx(src.x), sy(src.y), sx(src.x + ca * src.len), sy(src.y + sa * src.len), T * 0.2, COL.REDL, 0.45, 1, 0.3); }
      if (S) { const R1 = (R0.AR + 1) * T, u = cl((S.t - S.show) / S.dur), ca = Math.cos(S.a0), sa = Math.sin(S.a0); Q.quad(785, sx(S.x), sy(S.y), ca * R1, sa * R1, -sa * R1, ca * R1, COL.AMBER, 1, S.t < S.show ? cl(S.t / S.show) * 0.999 : 1 + u, (R0.RR + 0.6) / (R0.AR + 1) + (S.dir > 0 ? 10 : 0), 3); }
    } finally { F.flush(c); c.restore(); }
    // the screens' shadows cut into the lanes and the beam (the 2D's own clips; their light is BE's shadow hook)
    c.save(); R0.floorClip(c, FX, T);
    if (J) for (const L2 of J.lanes) { if (L2.st === 'closed') continue; c.save(); R0.path(c, R0.lanePoly(FX, L2, L2.len)); c.clip(); R0.shadowsIn(c, FX, { x: L2.x, y: L2.y, len: L2.len }); c.restore(); }
    if (U && U.st !== 'open') { c.save(); R0.conePath(c, FX, U.src, T); c.clip(); R0.shadowsIn(c, FX, U.src); c.restore(); }
    if (S) { c.save(); c.beginPath(); c.arc(sx(S.x), sy(S.y), (R0.AR + 1) * T, 0, TAU); c.clip(); R0.shadowsIn(c, FX, { x: S.x, y: S.y, len: 22 }); c.restore(); }
    c.restore();
    return true; }

  /* ---------- in the air: the beam's shaft, the eye's light, the reel's ring; the stilled body ---------- */
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.stat) return false; if (!gpu()) { M.bbAir = false; return false; } const sx = FX.sx, sy = FX.sy, R0 = RIG();
    if (m.dead && M.end) { M.bbAir = true; return draw(c, FX, m, sx(m.x), sy(m.y), T, t); }
    if (!M.chain) return false; M.bbAir = true; const Hg = R0.headGeo(M), e = Hg.P(0.5, 0, 0.29), EX = sx(e[0]), EY = sy(e[1]) - e[2] * T, U = M.U, F = A.fg(), Q = F.begin(c, null);
    try { if (U && U.st === 'fire') { const a = U.src.a, k = 0.7 + 0.3 * Math.sin(t * 20), reach = R0.shaftReach(U.src, 9), tx = sx(U.src.x + Math.cos(a) * reach), ty = sy(U.src.y + Math.sin(a) * reach);
          Q.rbeam(EX, EY, tx, ty, T * 3.0, COL.REDL, 0.35 * k, 1, 0.3); Q.rbeam(EX, EY, tx, ty, T * 1.4, COL.RED_HI, 0.55 * k, 1, 0.3); Q.rbeam(EX, EY, tx, ty, T * 0.5, COL.HOT, 0.8 * k, 1, 0.3); Q.glow(EX, EY, T * 1.6, COL.RED_HI, 0.7); }
      else if (U && (U.st === 'lock' || U.st === 'frozen')) Q.glow(EX, EY, T * (0.9 + (U.st === 'frozen' ? 0.6 : 0.3 * Math.sin(t * 8))), COL.RED_HI, 0.55);
      const topY = sy(m.y) - (Math.max(...M.chain.map(p => p[2])) + 1.9) * T, X0 = sx(m.x);
      if (U && U.st !== 'end') { const tot = U.st === 'lock' ? U.lock + U.frz : U.st === 'frozen' ? U.frz : U.st === 'fire' ? U.fire : U.open + U.lock + U.frz, left = U.st === 'lock' ? U.lock - U.t + U.frz : U.st === 'frozen' ? U.frz - U.t : U.st === 'fire' ? U.fire - U.t : U.open - U.t + U.lock + U.frz;
        S3.ring(Q, EX, EY, T * 1.3, cl(left / Math.max(0.01, tot)), U.st === 'fire' ? COL.HOT : COL.REDL, 0, 0.9); }
      if (m.stunT > 0 && M.stunKind === 'reel') S3.ring(Q, EX, EY, T * 1.4, cl(m.stunT / 1.5), COL.HOT, 0, 0.9);
      void topY; void X0;
    } finally { F.flush(c); }
    return true; }
  function preload(P) { if (!P || !P.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO);
  return { G, gpu, draw, overlay, drawFx, preload, info, get kit() { return A; } };
})();
