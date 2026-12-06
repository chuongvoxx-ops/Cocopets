/* ---------- (v481 CB) CHROMATICA, THE COLOUR WITHOUT A NAME in three dimensions (Rift 10's last boss: the Drained Lake) ----------
   The 2D sphere of 20zs-rift-fiend-colours-3.js rebuilt on the GPU (COL3, 20zqa), posed every frame from the fight's own state (its
   RIG: frameOf() for its lift, wake, shrink and fade; sph() for its turn; the ribbons' orbits, bands and sweeps from M.rs and M.spin as
   the 2D works them out) in the fight's own view (the 2D's: an orthographic look from 0.36 rad up), so every part lies where the 2D
   drew it; its hit area, the eye's weak point, the bands, the beam and the timings untouched.
   THE SPHERE: five metres of matte, almost light-absorbing indigo-black (a faint unseen glow when struck), a thin cyan and amber limb,
   crossed by THREE ANGULAR FISSURES (real strips on its surface: a dark border, the unseen colour, a pale core; magenta, green and
   violet) that close as it dies. THE EYE: the comet's fissure opens into a geometric eye (a lens of the sphere's own curve: a black
   frame, a pale sclera shaded under its lid, a diamond iris of the unseen colours whose slit pupil finds the pet; blinded, gold).
   THE RIBBONS: two thick crescent slabs (amber, cyan; their faces with a shade along the inner edge, a pale outer edge and a light
   line, their edges darker) orbiting on their tilted planes, flying out flat along their bands, sweeping, coming home. THE THIRD RING:
   three broken white arcs about it in the final stage, filling as the Conjunction counts down (its symbols stay the 2D's).
   (round 2: lit as Rift 03's bosses: the sphere obsidian (near black volcanic glass, conchoidal ripples, mirror reflections, a
   thin-film sheen); each fissure a rift between raised lips, white-hot at its bottom, its colour bleeding out over the glass in veins;
   the eye a wet veined eyeball bulging from the lens between obsidian lids, a round fibrous iris with a dark limbal ring, two
   catchlights, its pupil dilating while a blow is readied; the amber ribbon molten metal (hammered, glowing seams, heat crawling), the
   cyan crystal (fractures inside, bright edges, glints).)
   (round 3: the arches glow in their colours (molten amber, cyan; brightest at their tips and seams) and the outer ring blue, each
   with soft baked glow pictures along it laid additively after the pass.)
   Draws: the sphere with its fissures, the ribbons (one mesh, rewritten each frame), the eye while open, the ring while risen: 2-4.
   Its light (one FGFX pass in the air): its pull on the light, the shield's wall of light, the eye beam, the drops falling, the
   motes' glow, the open eye's target ring, the mark's draining ring over the pet (no countdown numbers), the white star and the sigil
   as it falls. Its marks (one FGFX pass, under everything, its pools included): the drops' circles, the orbital cut's band (with the
   ribbon's shadow and the way out of it), the eye beam's lane (and what a shield turns back), the mark's reach round the pet, the grey
   pools. Death: its own (the fissures close, the white star, it sinks and fades; the lake turns blue): drawn under everything. */
const CHROMA_GL = (() => {
  const C3 = COL3, S3 = C3.S3, MN = C3.MN, Y = C3.Y, A = C3.A, K = C3.K, { TAU, cl, lerp, vadd, vsub, vmul, vnrm, vcross, vdot, vlen, M3 } = K, MAT = C3.MAT, nowMs = K.nowMs;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.chromatica ? FIEND_DEFS.chromatica.RIG : null; } catch (e) { return null; } };
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null];
  const CFG = [{ q: 1, sph: 40, n: 40 }, { q: 0.6, sph: 26, n: 28 }];
  const G = A.model('Chromatica', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  const WHITE = '#F6F2FF', GOLD = '#FFE37A', UNSEEN = '#E04CFF', GREY = '#A6A6B4';
  const sm = u => { u = cl(u); return u * u * (3 - 2 * u); };
  let CAM = null; const cam = R0 => CAM || (CAM = { py: [0, R0.SE, -R0.CE], pd: [0, R0.CE, R0.SE] });
  // a screen offset (metres from the ground point) and a depth lifted into the view's 3D (exact: the view is orthonormal)
  const lift = (sx, sy, d) => [sx, sy * CAM.py[1] + d * CAM.pd[1], sy * CAM.py[2] + d * CAM.pd[2]];
  const scr = (X, Y0, T, p) => [X + p[0] * T, Y0 + vdot(p, CAM.py) * T];
  /* ---- the meshes ---- */
  const sphL = (lon, lat, r) => { const c = Math.cos(lat); return [c * Math.cos(lon) * r, c * Math.sin(lon) * r, Math.sin(lat) * r]; };
  // the sphere and its three fissures (strips on its surface, edge across them), in its own unturned frame
  function sphereMesh(R0, C) { const B = GLM.builder(C.q); B.ell([0, 0, 0], [1, 1, 1], MAT.SPH, { seg: C.sph, rings: C.sph >> 1 }); const M0 = B.done(), R = C3.raw();
    R0.FIS.forEach((F, fi) => { const pts = []; for (let j = 0; j < F.length - 1; j++) for (let s = 0; s < 3; s++) { const u = s / 3; pts.push([lerp(F[j][0], F[j + 1][0], u), lerp(F[j][1], F[j + 1][1], u)]); } pts.push(F[F.length - 1]);
      const P = pts.map(q => sphL(q[0], q[1], 1)), m = MAT.FIS + fi * 0.1, w = 0.075, rows = [];   /* (round 2: a rift between raised lips, its colour bleeding out over the glass: bleed, lip, bottom, lip, bleed) */
      for (let i = 0; i < P.length; i++) { const tg = vnrm(vsub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])), n = vnrm(P[i]), sd = vnrm(vcross(n, tg)), en = i === 0 || i === P.length - 1 ? 0.35 : 1, ww = w * en * (0.8 + 0.4 * Math.sin(i * 1.7)), wb = ww * 3.2, hl = 1 + 0.045 * en;
        const at = (o, r, e, nn) => R.v(vmul(vnrm(vadd(P[i], vmul(sd, o))), r), nn, m, e, 1);
        rows.push([at(-wb, 1.004, 0, n), at(-ww, hl, 0.25, vnrm(vadd(n, vmul(sd, 0.6)))), at(0, 1.006, 0.5, n), at(ww, hl, 0.75, vnrm(vsub(n, vmul(sd, 0.6)))), at(wb, 1.004, 1, n)]); }
      for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < 4; k++) { const a = rows[i][k], b = rows[i][k + 1], c = rows[i + 1][k + 1], d = rows[i + 1][k]; R.tri(a, b, c); R.tri(a, c, d); } });
    const M1 = R.done(); return S3.group([M0, M1]); }
  // the ribbons: for each, four strips of its slab (top face, bottom face, outer edge, inner edge), one mesh
  function ribMesh(C) { return C3.multiGrid(8, C.n, 1, (i, j, k) => { const rb = k >> 2, part = k & 3; return [part < 2 ? j : 0.5, i / C.n, MAT.RIB + (part < 2 ? rb * 0.1 : 0.2 + rb * 0.1)]; }, MAT.RIB); }   // (round 2: ao along it, for its surface's detail)
  // the eye: a patch of the sphere's surface (rewritten as it opens), edge / ao its lens coordinates
  function eyeMesh() { return Y.mkGrid(14, 8, (i, j) => [i / 14, j / 8, MAT.LENS], MAT.LENS); }
  // the third ring: three broken arcs (edge along each, ao its index + across), in the view's own plane
  function ringMesh(R0) { const B = C3.raw(), gap = 0.26, R = R0.RING3_R, w = 0.34, n = 24;
    for (let i = 0; i < 3; i++) { const a0 = i * TAU / 3 + gap / 2, a1 = (i + 1) * TAU / 3 - gap / 2, row = [];
      for (let s = 0; s <= n; s++) { const a = lerp(a0, a1, s / n), e = s / n, ca = Math.cos(a), sa = Math.sin(a); row.push([B.v([ca * (R - w / 2), sa * (R - w / 2), 0], [0, 0, 1], MAT.RING, e, i), B.v([ca * (R + w / 2), sa * (R + w / 2), 0], [0, 0, 1], MAT.RING, e, i + 0.9)]); }
      for (let s = 0; s < n; s++) { B.tri(row[s][0], row[s][1], row[s + 1][1]); B.tri(row[s][0], row[s + 1][1], row[s + 1][0]); } }
    return B.done(); }
  // a beacon (the fight's prop): a plinth and a tapering column of grey stone, the two-toned lens in its dark rim facing you
  function beaconMesh(C) { const B = GLM.builder(C.q); B.tube([0, 0, 0], [0, 0, 0.3], 0.76, 0.7, MAT.STONE, { seg: 18, cap1: 'flat' }); B.tube([0, 0, 0.28], [0, 0, 1.36], 0.32, 0.25, MAT.STONE, { seg: 6, cap1: 'flat' });
    B.torY([0, 0.02, 1.75], 0.55, 0.085, MAT.STONE + 0.1, { seg: 20, rseg: 6 }); B.surf((u, v) => [Math.cos(u * TAU) * v * 0.52, 0.04, 1.75 + Math.sin(u * TAU) * v * 0.52], 20, 4, () => MAT.BLENS, { e: (u, v) => (Math.cos(u * TAU) * v + 1) / 2, a: (u, v) => (1 - Math.sin(u * TAU) * v) / 2 });
    return B.done(); }
  function set(L) { if (SETS[L] && G.MESH && G.MESH['sph' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), out = {};
    out['sph' + L] = sphereMesh(R0, C); out['rib' + L] = ribMesh(C); out['eye' + L] = eyeMesh(); out['ring' + L] = ringMesh(R0); out['beacon' + L] = beaconMesh(C);
    // (the sphere's group is placed whole each frame: its two meshes in their own frame)
    const SG = out['sph' + L]; S3.gput(SG, 0, K.I3(), [0, 0, 0]); S3.gput(SG, 1, K.I3(), [0, 0, 0]); SG.dyn = false; SG.bs = null;
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* ---------- posing ---------- */
  function pose(FX, m, o) { const R0 = RIG(), L = MN.lod(); set(L); cam(R0); const ME = G.MESH, M = FX.mem || {}, F = R0.frameOf(FX), items = [], halo = [], glo = [], bt = M.bt || 0, C = CFG[L];
    /* (its fade, the 2D's alpha as it wakes and as it sinks away: here no blended pass (one pipeline state, cheaper): it is opaque while it
       wakes (high above, out of view) and shrinks away with that alpha as it dies) */
    const fade = m.dead ? cl(F.a) : 1, ctr = lift(0, -F.lift, 0), Rz = Y.rotZ(M.rot || 0), sr = R0.SR * F.sc * fade, fl2 = o.flash ? 0.6 : 0;
    // the sphere and its fissures (as one, turned)
    items.push({ mesh: ME['sph' + L], R: Rz, o: ctr, sc: [sr, sr, sr], fx: cl(M.fisK == null ? 1 : M.fisK), glow: (M.recoil || 0) * 0.5, glow2: fl2 });
    // the eye: the comet's fissure opened (a lens on the sphere's own curve, at longitude 0 in its turned frame)
    const eo = sm(M.eye || 0); if (eo > 0.02 && fade > 0.05) { const EM = ME['eye' + L], ew = 0.62 * 1.12, eh = 0.34 * 1.25 * eo;
      // (edge grows to the screen's right as it faces you: longitude falls that way; ao grows downward)
      for (let j = 0; j <= 8; j++) for (let i = 0; i <= 14; i++) { const xu = i / 14 * 2 - 1, yu = j / 8 * 2 - 1, p = sphL(-xu * ew, -yu * eh, 1.014 + 0.085 * eo * (1 - xu * xu) * (1 - yu * yu)), q = (j * 15 + i) * 3; EM.pos[q] = p[0]; EM.pos[q + 1] = p[1]; EM.pos[q + 2] = p[2]; }
      Y.gridNormals(EM, false); const me = FX.me || { x: m.x, y: m.y + 8 }, blind = M.why === 'blind' && m.stunT > 0;
      /* (round 2) its pupil dilates while a blow is readied (the fight's tells up), narrows when it is struck */
      const dT = (FX.S && FX.S.tele && FX.S.tele.length ? 0.9 : 0) + (M.bur ? 0.5 : 0), dl = M.cbDil == null || M.cbDilT == null ? dT : M.cbDil + (dT - M.cbDil) * (1 - Math.exp(-cl(bt - M.cbDilT, 0, 0.1) * 5)); M.cbDil = dl; M.cbDilT = bt;
      items.push({ mesh: EM, R: Rz, o: ctr, sc: [sr, sr, sr], glow: eo + (eo > 0.98 ? cl(dl - (M.recoil || 0)) : 0), spill: 0.5 + 0.5 * cl((me.x - m.x) / 10, -1, 1), wear: 0.5 + 0.5 * cl((me.y - m.y) / 10, -0.5, 1), kind: blind ? 1 : 0, fx: 1 - (M.fisK == null ? 1 : M.fisK), outline: false }); }
    // the ribbons: home on their tilted orbits or flown out flat along their bands (blended as the 2D blends them), each a slab
    const RM = ME['rib' + L], N = C.n;
    R0.RIB.forEach((rib, k) => { const rs = M.rs ? M.rs[k] : { out: 0, rad: rib.R, sweep: 0 }, e = sm(rs.out || 0), flown = (rs.out || 0) > 0.02, yw = rib.yaw + Math.sin(bt * 0.05 + k * 1.7) * 0.35, tl = rib.tilt + Math.sin(bt * 0.21 + k * 2) * 0.06, cy = Math.cos(yw), sy = Math.sin(yw), ct = Math.cos(tl), st = Math.sin(tl);
      const z = lerp(F.lift, 0.95, e), bw = lerp(rib.w, R0.BAND_W * 0.9, e), sc = F.sc * fade, s0 = (M.spin ? M.spin[k] : 0) + (rs.sweep || 0), th3 = lerp(rib.th, 0.3, e) * (flown ? 1 : sc), down = vmul(CAM.py, th3);
      const V = RM.views.slice(k * 4, k * 4 + 4), put = (Vw, i, j, p) => { const q = (j * (N + 1) + i) * 3; Vw.pos[q] = p[0]; Vw.pos[q + 1] = p[1]; Vw.pos[q + 2] = p[2]; };
      for (let i = 0; i <= N; i++) { const u = i / N, th = s0 + u * rib.arc, tp = Math.pow(Math.sin(Math.PI * u), 0.55), cth = Math.cos(th), sth = Math.sin(th);
        const pt = (rr, rg) => { const x0 = rr * cth, y0 = rr * sth, b1 = y0 * ct, h1 = y0 * st, a = x0 * cy - b1 * sy, b = x0 * sy + b1 * cy, H3 = vadd(ctr, vmul([a, b, h1], sc)), F3 = lift(rg * cth, rg * sth - z, rg * sth); return K.vlerp(H3, F3, e); };
        const ro = rib.R + rib.w / 2 * tp, ri = rib.R - rib.w / 2 * tp * 0.8, go = (rs.rad || rib.R) + bw / 2 * tp, gi = (rs.rad || rib.R) - bw / 2 * tp * 0.8, O = pt(ro, go), I = pt(ri, gi), Ob = vadd(O, down), Ib = vadd(I, down);
        if (i % 3 === 0 && i > 0 && i < N) glo.push([K.vlerp(O, I, 0.5), k, (0.55 + 0.45 * Math.pow(Math.abs(u * 2 - 1), 3)) * fade, 0.6 + 0.6 * tp]);   // (round 3: its baked glow follows it, brighter toward its tips)
        put(V[0], i, 0, I); put(V[0], i, 1, O); put(V[1], i, 0, Ib); put(V[1], i, 1, Ob); put(V[2], i, 0, O); put(V[2], i, 1, Ob); put(V[3], i, 0, I); put(V[3], i, 1, Ib); } });
    for (const Vw of RM.views) Y.gridNormals(Vw, false); K.commit(RM);
    items.push({ mesh: RM, glow2: fl2 * 0.5 });
    // the third ring (the final stage), in the view's plane round the sphere; its arcs fill as the Conjunction counts
    if ((M.ring3K || 0) > 0.02 && !m.dead) { const J = M.cj, rot0 = -Math.PI / 2 - TAU / 6 + (J ? 0 : bt * 0.04), ca = Math.cos(rot0), sa = Math.sin(rot0), ex = [1, 0, 0], ey = CAM.py, Rr = M3(vadd(vmul(ex, ca), vmul(ey, sa)), vadd(vmul(ex, -sa), vmul(ey, ca)), vmul(CAM.pd, 1)), f = M.ringFill || [0, 0, 0];
      const rk = sm(M.ring3K), rr3 = R0.RING3_R * (0.55 + 0.45 * rk); for (let a = 0; a < 3; a++) for (let q = 0; q < 7; q++) { const an = (a + 0.06 + q / 6 * 0.88) * TAU / 3, cq = Math.cos(an), sq = Math.sin(an); glo.push([vadd(ctr, vadd(vmul(Rr.x, cq * rr3), vmul(Rr.y, sq * rr3))), 2, rk * 0.8, 0.9]); }   // (round 3: the outer ring's blue glow)
      items.push({ mesh: ME['ring' + L], R: Rr, o: ctr, sc: [0.55 + 0.45 * rk, 0.55 + 0.45 * rk, 1], spill: f[0], wear: f[1], glow: f[2], outline: true }); }   // (it rises by growing out to its radius: no blended fade)
    // its pull on the light, the unseen colour round its limb
    halo.push([ctr, 1.45 * sr, UNSEEN, 0.1 * (M.fisK == null ? 1 : M.fisK) + (M.recoil || 0) * 0.06]);
    INFO.lod = L; return { items, halo, F, ctr, sr, glo }; }

  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem; if (!M || !M.P) return false; let R;
    try { const t0 = nowMs(); R = pose(FX, m, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Chromatica: pose', e); return false; }
    if (R.F.a < 0.01 || (m.dead && R.F.a < 0.04)) { draw.last = R; return true; }
    let ok = false; try { ok = MN.draw(c, X, Y0, T, R.items, { light: 'lake', t: M.bt || t, flash: m.flash > 0 ? 1 : 0, cam: CAM }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Chromatica: draw', e); }
    /* (round 3) the arches' glow (molten amber, cyan) and the outer ring's blue: soft pictures of light along them, laid additively after the pass (no blended GPU pass) */
    if (ok && R.glo.length && typeof glowSprite === 'function') { const bt = M.bt || t, COLS = ['#FF9A2E', '#3FDDF5', '#4F86FF']; c.save(); c.globalCompositeOperation = 'lighter'; const a0 = c.globalAlpha;
      R.glo.forEach(([p, k, a, w], i) => { const q = scr(X, Y0, T, p), r = T * (k === 2 ? 1.5 : 1.35) * w; c.globalAlpha = a0 * Math.min(1, a * (k === 2 ? 0.32 : 0.36) * (0.85 + 0.15 * Math.sin(bt * 3 + i * 0.9))); blitSized(c, glowSprite(COLS[k]), q[0] - r, q[1] - r, r * 2, r * 2); });
      c.restore(); }
    if (ok) draw.last = R; return ok; }

  /* ---------- on the floor: drops, the cut's band, the beam's lane, the mark's reach, pools (and the remains when fallen) ---------- */
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m, me = FX.me; if (!M || !M.P || !m) return false; const F0 = A.fg(); if (!F0 || !G.on() || !RIG()) { M.cbGL = false; return false; }
    M.cbGL = true; const R0 = RIG(), sx = FX.sx, sy = FX.sy, C0 = FX.C, X0 = sx(C0.x), Y0 = sy(C0.y);
    // (the scenery-like pieces of its floor stay as the 2D paints them: the lake regaining its blue, the well closing over)
    R0.floorScene(c, FX, t, T);
    const Q = F0.begin(c, null);
    try {
      // its shadow on the floor (the 2D's)
      { const F = R0.frameOf(FX); if (F.a > 0.01) Q.sshadow(sx(m.x), sy(m.y) + T * 0.1, R0.SR * T * (0.5 + 0.45 * F.wake) * F.sc, R0.SR * T * 0.34 * F.sc, 0.55 * F.wake * F.a, '#08080E'); }
      // the grey pools of drained colour
      for (const z of FX.S.hz) { if (z.ink !== 'pool') continue; const fade = Math.min(1, z.age / 0.3, (z.life - z.age) / 0.6); if (fade <= 0) continue; C3.disc(Q, sx(z.x), sy(z.y), z.r * T, '#8A8A98', fade * 0.9, 0.6, (z.x * 3) % 40, 4);
        for (let k = 0; k < 2; k++) { const u = ((t * 0.5 + k * 0.5 + z.x) % 1 + 1) % 1; Q.quad(881, sx(z.x), sy(z.y), z.r * T * (0.3 + u * 0.6) * 1.1, 0, 0, z.r * T * (0.2 + u * 0.4) * 1.1, '#D6D6E0', 0.4 * (1 - u) * fade, 1.0, 0, 0); } }
      for (const s of FX.S.tele) { if (s.done || !s.ink) continue; const u = cl(s.age / s.t) * 0.999, col = s.col || WHITE;
        if (s.kind === 'drop') C3.disc(Q, sx(s.x), sy(s.y), s.r * T, GREY, 1, u, (s.x * 7) % 40, 3);
        else if (s.kind === 'band') { const r1 = s.r1 * T, ra = (M.spin ? M.spin[s.rk] : 0) + R0.RIB[s.rk].arc / 2; Q.quad(885, sx(s.x), sy(s.y), r1 / 0.95, 0, 0, r1 / 0.95, col, 1, u, s.r0 / s.r1, ra);
          const pa = Math.atan2(me.y - s.y, me.x - s.x), ca = Math.cos(pa), sa = Math.sin(pa), ch = (rr, dir) => Q.quad(886, sx(s.x) + ca * rr, sy(s.y) + sa * rr, ca * dir * T * 0.55, sa * dir * T * 0.55, -sa * T * 0.55, ca * T * 0.55, WHITE, 1, 0.7 + 0.3 * Math.sin(t * 6));
          ch(s.r0 * T - T * 0.55, -1); ch(r1 + T * 0.55, 1); }
        else if (s.kind === 'beam') { const L0 = (R0.PIT - 0.4) * T, L = s.reach * T, ca = Math.cos(s.a), sa = Math.sin(s.a), locked = s.age >= s.lockT;
          C3.lane(Q, sx(s.x) + ca * L0, sy(s.y) + sa * L0, s.a, L - L0, s.w * T, locked && Math.sin(t * 20) > 0 ? WHITE : UNSEEN, 1, u, 11, 0);
          if (s.block) { const L2 = s.len * T, b0 = L + R0.SHIELD_R * 0.9 * T; if (L2 > b0) C3.lane(Q, sx(s.x) + ca * b0, sy(s.y) + sa * b0, s.a, L2 - b0, s.w * T * 0.9, GOLD, 0.7, 0.3, 4, 1); } } }
      // the mark's reach round the pet: it fills as the pulse nears
      if (M.bur && !me.dead) { const B = M.bur, Kc = R0.KIND[B.kind], urg = sm((B.t - (B.T - 2.5)) / 2.5); C3.disc(Q, sx(me.x), sy(me.y), R0.DET_R * T, Kc.col, 1, urg * 0.999, 2, 4); }
    } finally { F0.flush(c); }
    // fallen, it is no longer among the living things on the field: its remains are laid here, under them all
    if (m.dead) draw(c, FX, m, sx(m.x), sy(m.y), T, t);
    return true; }

  /* ---------- in the air: its light, the drops falling, the motes, the shield, the beam, the eye's ring, the mark, the star ---------- */
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m, me = FX.me; if (!m || !M || !M.P) return false; const F0 = A.fg(); if (!F0 || !G.on() || !RIG()) { M.cbAir = false; return false; }
    M.cbAir = true; const R0 = RIG(), sx = FX.sx, sy = FX.sy, X = sx(m.x), Y0 = sy(m.y), F = R0.frameOf(FX); cam(R0); const ctr = lift(0, -F.lift, 0), Cs = scr(X, Y0, T, ctr), sr = R0.SR * F.sc, Q = F0.begin(c, null);
    try {
      if (F.a > 0.02 && !m.dead) Q.glow(Cs[0], Cs[1], 1.45 * sr * T, UNSEEN, (0.1 * (M.fisK == null ? 1 : M.fisK) + (M.recoil || 0) * 0.06) * F.a);
      // drained colour falling onto its circles
      for (const s of FX.S.tele) if (s.ink === 'drop' && !s.done) { const u = s.age / s.t; if (u < 0.45) continue; const h = Math.pow((1 - u) / 0.55, 2) * 9, x = sx(s.x), y = sy(s.y) - h * T; Q.rbeam(x, y - T * 1.6, x, y, T * 0.35, '#C8C8D6', 0.4, 0.1, 1); Q.glow(x, y, T * 0.5, '#B4B4C2', 0.8); Q.star(x - T * 0.1, y - T * 0.1, T * 0.25, 0.7, '#FFFFFF'); }
      // the opposite mote's glow, lying on the floor or borne over the pet (its picture stays the 2D's)
      if (M.bur) { const mo = M.bur.mote, Ko = R0.KIND[mo.kind], held = mo.st === 'held', bob = Math.sin(t * 3) * 0.15, q = held ? [sx(me.x) + Math.cos(t * 2.6) * T, sy(me.y) - (0.9 + bob) * T + Math.sin(t * 2.6) * T * 0.4] : [sx(mo.x), sy(mo.y) - (0.9 + bob) * T];
        if (!held) { Q.sshadow(sx(mo.x), sy(mo.y), T * 0.58, T * 0.2, 0.35, '#08080E'); Q.glow(sx(mo.x), sy(mo.y), T * 1.45, Ko.col, 0.3); } Q.glow(q[0], q[1], T * 1.55, Ko.col, 0.5); }
      // the beacons' light: a soft white glow while a mote is borne to them, a flash when one is neutralised
      if (M.bflash) for (const p of FX.S.props || []) { if (p.kind !== 'beacon') continue; const B = M.bur, held = !!(B && B.mote && B.mote.st === 'held'), fl = M.bflash[p.i] || 0, pu = 0.5 + 0.5 * Math.sin(t * 5 + p.i), Xb = sx(p.x), Yb = sy(p.y) - T * 1.75;
        const a = 0.3 * (held ? 0.6 + 0.4 * pu : 0) + 0.6 * fl; if (a > 0.01) { Q.glow(Xb, Yb + T * 0.15, T * 3.6, '#FFFFFF', a); Q.glow(Xb, Yb, T * 1.2, held ? R0.KIND[B.mote.kind].col : '#FFFFFF', a * 0.8); }
        if (held || fl > 0.3) Q.star(Xb, Yb - T * 0.8, T * 0.9 * (0.7 + 0.3 * pu), 0.9, '#FFFFFF'); }
      // the shield at a beacon: a small curved wall of light facing the sphere
      if (M.shield) { const Sh = M.shield, a = Math.atan2(m.y - Sh.y, m.x - Sh.x), g = sm(Sh.t / 0.4), X1 = sx(Sh.x) + Math.cos(a) * T * 0.9, Y1 = sy(Sh.y) + Math.sin(a) * T * 0.9, w = R0.SHIELD_R * T * g, h = T * 2.2 * g;
        Q.glow(X1, Y1 - h * 0.5, w * 1.8, '#FFF4D0', 0.45); if (w > 1) Q.quad(891, X1, Y1 - h * 0.55, w, 0, 0, h * 0.6, '#FFECAA', 1, g, 0, 0); }
      // the eye beam as it fires: soft at every edge, white at its heart; turned back by a shield
      if (M.beamFx) { const B = M.beamFx, k = 1 - B.t / 0.55, e3 = vadd(ctr, vmul(Y.rotZ(M.rot || 0).x, sr)), ep = scr(X, Y0, T, e3), gx = X + Math.cos(B.a) * B.reach * T, gy = Y0 + Math.sin(B.a) * B.reach * T - T;
        Q.rbeam(ep[0], ep[1], gx, gy, R0.BEAM_W * 1.3 * T, UNSEEN, 0.25 * k, 1, 1); Q.rbeam(ep[0], ep[1], gx, gy, R0.BEAM_W * 0.5 * T, '#FFB8FF', 0.5 * k, 1, 1); Q.rbeam(ep[0], ep[1], gx, gy, R0.BEAM_W * 0.18 * T, '#FFFFFF', 0.85 * k, 1, 1); if (B.block) Q.glow(gx, gy, T * 3.2, '#FFF4D0', 0.9 * k); }
      // the open eye: a target ring
      const wk = FX.S.weak.eye; if (wk && !wk.dead) { const e3 = vadd(ctr, vmul(Y.rotZ(M.rot || 0).x, sr)), ep = scr(X, Y0, T, e3), pu = 0.5 + 0.5 * Math.sin(t * 7); Q.ring(ep[0], ep[1], T * (1.6 + pu * 0.25), GOLD, 0.55 + 0.4 * pu, T * 0.16); }
      // the mark over the pet: its countdown as a draining ring (no seconds)
      if (M.bur && !me.dead) { const B = M.bur, Kc = R0.KIND[B.kind], left = Math.max(0, B.T - B.t), x = sx(me.x), y = sy(me.y) - T * 2.45; C3.ringLeft(Q, x, y, T * 0.42 * 1.7 / 0.8, cl(left / B.T), left < 2.5 && Math.sin(t * 14) > 0 ? '#FFFFFF' : Kc.col, 1); Q.glow(x, y, T * 0.9, Kc.col, 0.3); }
      // a phase: a pulse of the unseen colour off the sphere
      if (!m.dead && FX.S.roarT > 0) { const k = cl(1 - FX.S.roarT / 2.2); Q.ring(Cs[0], Cs[1], sr * T * (1.1 + k * 2.5), UNSEEN, (1 - k) * 0.6, T * 0.5); Q.ring(Cs[0], Cs[1], sr * T * (1.05 + k * 1.6), '#4CFFD8', (1 - k) * 0.4, T * 0.3); }
      // fallen: the white star rising out of it
      if (m.dead && (M.star || 0) > 0.01) { const sk = sm(M.sink), e3 = vadd(ctr, vmul(Y.rotZ(M.rot || 0).x, sr)), ep = scr(X, Y0, T, e3), x = lerp(ep[0], Cs[0], sk), y = lerp(ep[1], Cs[1] - T * 1.5, sk), s = T * (0.6 + 0.9 * sk) * M.star;
        Q.glow(x, y, s * 3.2, '#FFFFFF', 0.55 * M.star); Q.star(x, y, s * 2, M.star, '#FFFFFF'); Q.star(x, y, s, M.star, '#FFFFFF'); }
    } finally { F0.flush(c); }
    R0.airLabels(c, FX, T, t); return true; }
  /* a beacon (drawn in the props' depth order): kept pictures, one for each state of its lens (dim, wanted, lit); its light in the air pass */
  function beacon(c, FX, p, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem || {}, B = M.bur, held = !!(B && B.mote && B.mote.st === 'held'), fl = M.bflash ? M.bflash[p.i] : 0, kq = held || fl > 0.02 ? 2 : B ? 1 : 0, L = MN.lod(), R0 = RIG();
    set(L); const P = A.pic(c, G, 'beacon' + L + '|' + kq, T, () => [{ part: 'beacon' + L, R: K.I3(), o: [0, 0, 0], glow: [0.18, 0.55, 1][kq] }], 'lake'); if (!P) return false;
    A.blitPic(c, P, X, Y0); if (held && !(M.shield && M.shield.i === p.i)) R0.label(c, 'BEACON', X, Y0 - T * 3.0, T, '#FFFFFF', Math.max(10, T * 0.5)); return true; }
  function init(FX) { if (!gpu()) return; }
  function preload(Pp) { if (!Pp || !Pp.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO);
  return { G, gpu, draw, overlay, drawFx, beacon, init, preload, info, get kit() { return A; } };
})();
