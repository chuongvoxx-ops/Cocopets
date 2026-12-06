/* ---------- (v482 KB) THE HEART THAT HEARS in three dimensions (Rift 11's last boss: the Resonating Bowl) ----------
   The 2D seed of 20zz3-rift-fiend-choir-3.js rebuilt as a sculpted, lit GPU model (CHO3's kit, 20zz1a), posed every frame from the
   fight's own state through its RIG (poseOf: its height, swell, squash, tilt, shiver, the lobes' parting, the seed's closing, the ring
   open; hbOf: the cavern's heartbeat; the ring's arcs from the live previews), so it floats where the 2D floats; its hit areas and
   weak point are the fight's own, its timings untouched. Its frame is the 2D's view: the seed leans back a little, so its broken ring
   is seen nearly edge-on as the 2D draws it (the ring's arcs, numbers and symbols land where the 2D puts them).
   THE BODY: three thick dark lobes of seed-husk (ridged from crown to base, pored, glossy near-black maroon), each a real surface
   rewritten every frame; the tarnished gold ring set round its middle, broken in two places, with rivets and medallions; through
   the two gaps soft coral tissue swells out; the coral heart inside shows where the lobes part. Four bone horns grow from a gold
   collar at its crown and curve out over the quadrants, gold banded, ending in flared mouths breathing coral; three gold strings run
   down the front seam; the lower surface is a mauve listening membrane, rings trembling on it; four husk tethers banded with bone
   run down to gold-capped root claws on the floor. No face.
   ITS MOMENTS: on every beat (the cavern's heartbeat, a strike, the swell, the chord) the lobes PRESS against the rigid ring (they
   bulge above and below it, the ring biting into them; the strain pales the ridges and coral seeps into the grooves), the coral in the
   gaps swells, and the four tethers PULL TAUT from their loose bow; it shivers on the off-beat; it rises for the chord; when the ring
   breaks open it sags, the lobes part and the membrane hangs open, coral-lit; it falls silent and closes into a motionless dark
   seed, its horns curling in, its tethers drawn up, the Rhythm Sigil lit gold on it by the last chord.
   THE RING'S ARCS: each previewed quadrant's arc of the ring lights (coral, the next to strike the game's warning red, pulsing), the
   Dissonance echo alone adds a smaller second outline (a dashed thread low on its arc), the chord lights it all gold.
   Draws: the ring, collar and coral heart (one still mesh), the lobes (one grid), the membrane (one grid), the horns and tethers (one
   patch mesh), the bells, bands, strings, blisters and root claws (one group): 5. Its marks (its shadow, the coral pool of its light,
   the four sockets) and its light in the air (the weak point's ring, the chord's pulse and shelter, the falling-silent chord, the
   sigil, draining rings in place of the 2D's counted seconds) on the FGFX painter. */
const HEART_GL = (() => {
  const C3 = CHO3, S3 = C3.S3, MN = C3.MN, Y = C3.Y, A = C3.A, K = C3.K, { TAU, lerp, vadd, vsub, vmul, vnrm, vcross, vdot, vlen, M3 } = K, MAT = C3.MAT, COL = C3.COL, cl = C3.cl, sm = C3.sm, nowMs = K.nowMs;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.heart ? FIEND_DEFS.heart.RIG : null; } catch (e) { return null; } };
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null];
  const CFG = [{ q: 1, lu: 24, lv: 46, mu: 9, mv: 32, hu: 18, hv: 12, tu: 22, tv: 12, s: 12, sph: 14 }, { q: 0.62, lu: 13, lv: 27, mu: 5, mv: 16, hu: 9, hv: 6, tu: 10, tv: 6, s: 7, sph: 8 }];
  const G = A.model('Heart', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  const ZQ = 0.72, CA = 0.848, SA = 0.53, ZR = -0.1, RR = 1.06, RH = 0.28;   // (the vertical squash; the lean: the local front (0, CA, SA), up (0, -SA, CA); the ring's height, radius, band)
  const LOB = [{ c: [0, -0.3, 0.42], r: [0.78, 0.66, 0.62], ax: [0, 0, 1] }, { c: [-0.37, 0.3, -0.08], r: [0.64, 0.64, 0.8], ax: vnrm([-0.2, 0, 1]) }, { c: [0.37, 0.3, -0.08], r: [0.64, 0.64, 0.8], ax: vnrm([0.2, 0, 1]) }];
  const APX = [0, -0.1, 0.96], MEMD = vnrm([0, 0.72, -0.7]);
  const lerp3 = K.vlerp, qz = p => [p[0], p[1], p[2] * ZQ];
  /* ---- the still mesh (local, squashed): the broken ring (its arcs' angle in aux), its rivets and medallions, the collar, the coral heart ---- */
  function rigidMesh(R0, C) { const B = GLM.builder(C.q), gaps = R0.GAPS, gw = R0.GW, inGap = a => gaps.some(g => Math.abs(((a - g) % TAU + TAU + Math.PI) % TAU - Math.PI) < gw);
    B.ell([0, 0, 0.02 * ZQ], [0.74, 0.74, 0.74 * ZQ], MAT.CORAL + 0.2, { seg: Math.round(22 * C.q) + 6, rings: Math.round(11 * C.q) + 4 });
    // the ring: three arcs between the gaps (and across the back), a convex band with a lip top and bottom (edge up its face)
    const cuts = gaps.map(g => [g - gw, g + gw]).sort((a, b) => a[0] - b[0]), spans = [[cuts[0][1], cuts[1][0]], [cuts[1][1], cuts[0][0] + TAU]];
    for (const [a0, a1] of spans) { const n = Math.max(6, Math.round((a1 - a0) / TAU * 144 * C.q));
      B.surf((u, v) => { const a = lerp(a0, a1, u), z = (ZR + (v - 0.5) * RH) * ZQ, bul = 0.035 * Math.sin(v * Math.PI) + (v < 0.12 || v > 0.88 ? 0.02 : 0); return [Math.cos(a) * (RR + bul), Math.sin(a) * (RR + bul), z]; }, n, 6, () => MAT.GOLD + 0.2, { e: (u, v) => v, a: u => (((lerp(a0, a1, u) % TAU) + TAU) % TAU) / TAU });
      B.surf((u, v) => { const a = lerp(a0, a1, u), z = (ZR + (v - 0.5) * RH) * ZQ; return [Math.cos(a) * (RR - 0.05), Math.sin(a) * (RR - 0.05), z]; }, n, 2, () => MAT.GOLD, { e: () => 0.2, a: u => (((lerp(a0, a1, u) % TAU) + TAU) % TAU) / TAU });
      for (const zz of [ZR - RH / 2, ZR + RH / 2]) B.surf((u, v) => { const a = lerp(a0, a1, u), r = lerp(RR - 0.05, RR + 0.02, v); return [Math.cos(a) * r, Math.sin(a) * r, zz * ZQ]; }, n, 1, () => MAT.GOLD + 0.2, { e: () => zz > ZR ? 0.95 : 0.05, a: u => (((lerp(a0, a1, u) % TAU) + TAU) % TAU) / TAU });
      // the broken ends: jagged gold, bent outward a little
      for (const ae of [a0, a1]) { const p = [Math.cos(ae) * RR, Math.sin(ae) * RR, ZR * ZQ], t = [-Math.sin(ae), Math.cos(ae), 0], sg = ae === a0 ? -1 : 1; for (let k = 0; k < 3; k++) C3.horn(B, vadd(p, [0, 0, (k - 1) * RH * 0.32 * ZQ]), vadd(vadd(p, vmul(t, sg * (0.06 + 0.04 * (k % 2)))), [Math.cos(ae) * 0.03, Math.sin(ae) * 0.03, (k - 1) * 0.03]), 0.045, 0.005, MAT.GOLD + 0.1, { seg: 5, nu: 2 }); } }
    // (v482 KB rebuild: riveted plates standing proud of the band, a domed rivet at each corner; the shader's seams and engraved glyphs fall between and on them)
    for (let i = 0; i < 24; i++) { const pa0 = i / 24 * TAU + 0.012, pa1 = (i + 1) / 24 * TAU - 0.012, pm = (pa0 + pa1) / 2; if (inGap(pa0) || inGap(pa1) || inGap(pm)) continue; const bv = x => sm(x / 0.12) * sm((1 - x) / 0.12);
      B.surf((u, v) => { const a = lerp(pa0, pa1, u), vv = lerp(0.16, 0.84, v), z = (ZR + (vv - 0.5) * RH) * ZQ, r = RR + 0.035 * Math.sin(vv * Math.PI) + 0.006 + 0.022 * bv(u) * bv(v); return [Math.cos(a) * r, Math.sin(a) * r, z]; }, Math.round(8 * C.q) + 2, Math.round(5 * C.q) + 2, () => MAT.GOLD + 0.2, { e: (u, v) => lerp(0.16, 0.84, v), a: u => (((lerp(pa0, pa1, u) % TAU) + TAU) % TAU) / TAU });
      if (C.q >= 1) for (const [u, v] of [[0.1, 0.2], [0.9, 0.2], [0.1, 0.8], [0.9, 0.8]]) { const a = lerp(pa0, pa1, u), vv = lerp(0.16, 0.84, v), r = RR + 0.035 * Math.sin(vv * Math.PI) + 0.03, z = (ZR + (vv - 0.5) * RH) * ZQ; B.sph([Math.cos(a) * r, Math.sin(a) * r, z], 0.02, MAT.BRASS, 6); } }
    for (const a of R0.QAM) { if (inGap(a)) continue; B.push([Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [Math.cos(a) * (RR + 0.035), Math.sin(a) * (RR + 0.035), ZR * ZQ]); B.ell([0, 0, 0], [0.03, 0.11, 0.1 * ZQ], MAT.GOLD + 0.1, { seg: 10, rings: 5 }); B.pop(); }
    // the collar at the crown
    { const c = qz(APX); B.tor([c[0], c[1], c[2]], 0.21, 0.06, MAT.GOLD, { seg: 24, rseg: 6 }); B.ell([c[0], c[1], c[2] + 0.01], [0.16, 0.16, 0.04], MAT.HUSK, { seg: 14, rings: 4 }); }
    return B.done(); }
  // the lobes: three patches (edge its latitude crown 0 .. base 1, aux its longitude + the lobe)
  const lobeMesh = C => C3.patches(3, C.lu, C.lv, (k, i, j) => [MAT.HUSK, i / C.lu, j / C.lv * 0.999 + k]);
  const memMesh = C => C3.patches(1, C.mu, C.mv, (k, i, j) => [MAT.MEMB + 0.2, i / C.mu, j / C.mv]);
  // the horns (bone) and the tethers (husk): eight tubes (edge along, aux round)
  const limbMesh = C => C3.patches(8, C.tu, C.tv, (k, i, j) => [k < 4 ? MAT.BONE : MAT.HUSK + 0.1, i / C.tu, j / C.tv]);
  // a horn's flared bell (x along it from the tube's end, its coral throat inside)
  function bellMesh(C) { const B = GLM.builder(C.q); B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]); B.lathe([[-0.02, 0.1], [0.1, 0.12], [0.2, 0.18], [0.26, 0.26], [0.27, 0.27], [0.25, 0.24], [0.2, 0.17, MAT.CORAL], [0.02, 0.09, MAT.CORAL], [0.02, 0.0, MAT.CORAL]], MAT.BRASS, { seg: Math.round(22 * C.q) + 4, edge: j => (j === 4 ? 1 : 0.3) }); B.pop();
    for (const x of [0.04, 0.16]) C3.horn(B, [x, 0, 0], [x + 0.03, 0, 0], x < 0.1 ? 0.125 : 0.17, x < 0.1 ? 0.13 : 0.185, MAT.STEEL, { seg: Math.round(16 * C.q) + 4, nu: 1 });   // (v482 KB rebuild: a brass mouth, steel rings round its throat)
    return B.done(); }
  // a root claw (local: z up, x out): a gold cap over three splayed bone toes
  function clawMesh(C) { const B = GLM.builder(C.q); B.ell([0, 0, 0.14], [0.38, 0.38, 0.22], MAT.GOLD, { seg: 14, rings: 6, th1: Math.PI * 0.55, cap: true });
    for (const s of [-1, 0, 1]) { const a = s * 1.05, d = [Math.cos(a), Math.sin(a), 0]; C3.horn(B, vadd(vmul(d, 0.2), [0, 0, 0.12]), vadd(vmul(d, 0.78), [0, 0, 0.02]), 0.12, 0.02, MAT.BONE + 0.1, { seg: 6, nu: 4, bend: -0.15, up: [0, 0, 1] }); }
    return B.done(); }
  const SL = {}, LOBF = [null, null]; let NSL = 0;
  function set(L) { if (SETS[L] && G.MESH && G.MESH['grp' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), q = C.q, out = {};
    out['rig' + L] = rigidMesh(R0, C); out['lob' + L] = lobeMesh(C); out['mem' + L] = memMesh(C); out['limb' + L] = limbMesh(C);
    const bell = bellMesh(C), band = C3.useg(q, MAT.BRASS, u => 1 + 0.08 * Math.sin(u * Math.PI) + 0.05 * Math.pow(Math.sin(u * Math.PI * 3), 8), C.s, 4), clampM = C3.useg(q, MAT.BRASS, u => 1 + 0.1 * Math.pow(Math.abs(Math.sin(u * Math.PI * 3)), 6), C.s + 2, 8), str = C3.useg(q, MAT.GOLD + 0.1, () => 1, 5, 2), blis = C3.uball(q, MAT.CORAL + 0.2, C.sph), claw = clawMesh(C);
    const list = []; NSL = 0; const add = (nm, mesh) => { SL[nm] = NSL++; list.push(mesh); };
    for (let i = 0; i < 4; i++) { add('bell' + i, bell); add('ba' + i, band); add('bb' + i, band); add('bc' + i, band); add('bd' + i, band); add('claw' + i, claw); add('cp' + i, clampM); add('cq' + i, clampM); }
    for (let k = 0; k < 3; k++) { add('s0' + k, str); add('s1' + k, str); }
    add('bl0', blis); add('bl1', blis);
    out['grp' + L] = S3.group(list);
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* ---------- posing from the fight's state ---------- */
  function pose(FX, m, o) { const R0 = RIG(), L = MN.lod(); set(L); const ME = G.MESH, C = SETS[L].C, started = FX.S && FX.S.started, M = started ? FX.mem : R0.demoMem(FX, m), hb = R0.hbOf(FX, M), P = R0.poseOf(M, hb);
    const items = [], halo = [], occ = [], ox = m.x, oy = m.y, fl2 = o.flash ? 1 : 0, bt = M.bt || 0, seed = P.seed, sil = M.silent || 0, rise = M.rise == null ? 1 : M.rise, S = R0.RS * P.sc, lowF = C3.lowFx();
    // the frame: leaning back so the ring is seen nearly edge-on; the 2D's screen tilt as a turn about the view
    const ct = Math.cos(P.tilt), st2 = Math.sin(P.tilt), PDv = vnrm([0, 1, 1]), rotV = v => { const d = vdot(v, PDv), w = vcross(PDv, v); return vadd(vadd(vmul(v, ct), vmul(w, -st2)), vmul(PDv, d * (1 - ct))); };
    const ex = rotV([1, 0, 0]), ey = rotV([0, CA, SA]), ez = rotV([0, -SA, CA]), Rh = M3(ex, ey, ez), sc = [S * P.sx, S, S * P.sy];
    const Oc = [m.x + P.jx, m.y, P.z], W = p => { const q2 = qz(p); return vadd(Oc, vadd(vadd(vmul(ex, q2[0] * sc[0]), vmul(ey, q2[1] * sc[1])), vmul(ez, q2[2] * sc[2]))); }, rel = p => [p[0] - ox, p[1] - oy, p[2]];
    // the beat: how hard it presses against its ring now (the heartbeat, a strike, the swell, the chord's pulse, an off-beat shiver)
    const press = cl(0.55 * hb * (1 - seed) + 0.8 * (M.strike || 0) + 0.45 * (M.inhale || 0) + 0.6 * (M.pulse || 0) + 0.3 * (M.chord || 0) + 0.3 * (M.shiver || 0), 0, 1.4) * (1 - sil * 0.8);
    const fade = P.seed * 0.85 + sil * 0.3, dk = cl(seed * 0.9 + sil * 0.25);
    // the still parts: the ring (its arcs lit from the previews), the collar, the coral heart
    const arcs = M.arcs || [], lit = M.arcLit || [0, 0, 0, 0]; let pk = 0; for (let q = 0; q < 4; q++) { const Aq = arcs[q], lv = Aq ? (Aq.warn ? 3 : 2) : lit[q] > 0.3 ? 1 : 0, ec = Aq && Aq.en != null ? 4 : 0; pk += (lv + ec) * Math.pow(8, q); }
    items.push({ mesh: ME['rig' + L], R: Rh, o: rel(Oc), sc, glow: (0.25 + 0.6 * hb + 0.9 * P.open + (M.pulse || 0)) * (1 - sil) * (1 - seed), spill: pk, wear: cl(M.all || 0), glow2: fl2 * 0.5, fx: dk });
    occ.push([...rel(Oc), S * 0.86]);
    // the lobes: parted by the 2D's part, closing into the seed; pressed against the ring on a beat (bulging above and below it)
    { const LM = ME['lob' + L], part = P.part, bul = 0.05 * press, Rin = RR - 0.045, zb = ZR * 1;
      LOB.forEach((lb, k) => { const dx = k === 1 ? -part : k === 2 ? part : 0, cc = [lb.c[0] * (1 - 0.3 * seed) + dx, lb.c[1] * (1 - 0.15 * seed) + (k ? part * 0.2 : -part * 0.3), lb.c[2] * (1 - 0.15 * seed) + (k ? -part * 0.25 : part * 0.8)], kk = (1 - 0.12 * seed) * (1 + 0.012 * Math.sin(bt * 1.6 + k * 2.1) * (1 - seed)), az = lb.ax, ax = vnrm(vcross([0, 1, 0], az)), ay = vcross(az, ax), ro = (k === 1 ? -1 : k === 2 ? 1 : 0) * 0.1 * P.open;
        const rr = (k ? [lb.r[0], lb.r[1], lb.r[2]] : lb.r).map(v => v * kk), ridges = k ? 8 : 9;
        // (v482 KB rebuild: the deep ridges and the lumps are the lobe's own, so worked out once per vertex and kept: F0[k][i, j])
        const F0 = LOBF[L] || (LOBF[L] = []), nv1 = C.lv + 1, f0k = F0[k] || (F0[k] = (() => { const a = new Float32Array((C.lu + 1) * nv1); for (let i = 0; i <= C.lu; i++) for (let j = 0; j <= C.lv; j++) { const th = i / C.lu * Math.PI, ph = j / C.lv * TAU, s0 = Math.sin(th), d = [s0 * Math.cos(ph), s0 * Math.sin(ph), Math.cos(th)];
          const grv = (Math.pow(Math.abs(Math.cos(Math.PI * (j / C.lv * 9 - 0.5))), 14) * 0.075 + Math.pow(Math.abs(Math.cos(Math.PI * (j / C.lv * 9))), 4) * -0.012) * s0 * sm(th / 0.5), nz = (Y.n3(d[0] * 2.2 + k * 3, d[1] * 2.2, d[2] * 2.2) - 0.5) * 0.05; a[i * nv1 + j] = 1 - grv + nz; } return a; })());
        C3.pset(LM, k, (i, j) => { const th = i / C.lu * Math.PI, ph = j / C.lv * TAU + ro, s0 = Math.sin(th), d = [s0 * Math.cos(ph), s0 * Math.sin(ph), Math.cos(th)];
          const f = f0k[i * nv1 + j] + bul * s0; let p = vadd(cc, vadd(vadd(vmul(ax, d[0] * rr[0] * f), vmul(ay, d[1] * rr[1] * f)), vmul(az, d[2] * rr[2] * f)));
          // the ring holds it: within the band its reach is cut to the ring's inside (the flesh pressed flat against the metal), above and below it bulges
          const hz = Math.abs(p[2] - zb) - RH / 2, wz = 1 - sm(hz / 0.12), rxy = Math.hypot(p[0], p[1]); if (wz > 0.001 && rxy > Rin * (1 - 0.03 * seed)) { const r2 = lerp(rxy, Rin * (1 - 0.03 * seed) - 0.01, wz), k2 = r2 / rxy; p = [p[0] * k2, p[1] * k2, p[2]]; }
          else if (hz > 0 && hz < 0.3 && rxy > Rin * 0.92) { const k2 = 1 + bul * 0.6 * Math.sin(hz / 0.3 * Math.PI); p = [p[0] * k2, p[1] * k2, p[2]]; }
          return qz(p); }, true); });
      C3.pdone(LM); items.push({ mesh: LM, R: Rh, o: rel(Oc), sc, glow: hb * (1 - sil), spill: press * (1 - seed), glow2: fl2 * 0.5, fx: dk * 0.8, wear: 0.5 });
      occ.push([...rel(W(LOB[0].c)), S * 0.6], [...rel(W(LOB[1].c)), S * 0.55], [...rel(W(LOB[2].c)), S * 0.55]); }
    // the listening membrane on its lower front: rings trembling on the beat; it hangs open, coral-lit, when the ring breaks
    { const MM = ME['mem' + L], up = vnrm(vcross(MEMD, [1, 0, 0])), sd = vcross(up, MEMD), R1 = 0.9 * (1 - 0.35 * seed), ang = 0.62 * (1 - 0.6 * seed);
      C3.pset(MM, 0, (i, j) => { const u = i / C.mu, a = j / C.mv * TAU, al = u * ang, dir = vnrm(vadd(vmul(MEMD, Math.cos(al)), vmul(vadd(vmul(up, Math.cos(a)), vmul(sd, Math.sin(a))), Math.sin(al)))), tr = 1 + 0.012 * hb * Math.sin(u * 14 - bt * 9) * (1 - seed);
        let p = vadd(vmul(dir, R1 * tr), [0, 0.04, -0.02]); p = vadd(p, [0, 0, -(P.open * 0.16 + 0.04 * press) * (1 - u * u)]); return qz(p); }, true);
      C3.pdone(MM); items.push({ mesh: MM, R: Rh, o: rel(Oc), sc, glow: hb * (1 - sil), spill: P.open, glow2: fl2 * 0.5, fx: dk }); }
    // the horns and the tethers (world)
    const LB = ME['limb' + L], GR = ME['grp' + L], put = (nm, R, p, s3) => S3.gput(GR, SL[nm], R, rel(p), s3), hideS = nm => S3.ghide(GR, SL[nm]);
    const segW = (nm, a, b, r) => { const d = vsub(b, a), Lq = vlen(d); if (Lq < 1e-3) { hideS(nm); return; } S3.gput(GR, SL[nm], Y.along(d), rel(a), [Lq, r, r]); };
    const sp = (1 + 0.22 * (M.inhale || 0) + 0.45 * (M.chord || 0) + 0.2 * P.open) * (1 - 0.55 * seed), lift = 0.18 * (M.inhale || 0) + 0.3 * (M.chord || 0) - 0.15 * P.open, mouths = [];
    for (let i = 0; i < 4; i++) { const a = R0.QAM[i], ca = Math.cos(a), sa = Math.sin(a), sw = Math.sin(bt * 0.9 + i * 1.7) * 0.025 * (1 - seed), b0 = [APX[0] + ca * 0.12, APX[1] + sa * 0.12, APX[2] - 0.04];
      let K0 = [b0, [b0[0] + ca * 0.08, b0[1] + sa * 0.08, b0[2] + 0.26 + lift * 0.4], [b0[0] + ca * 0.42 * sp, b0[1] + sa * 0.42 * sp, b0[2] + 0.55 + lift], [b0[0] + ca * 0.82 * sp + sw, b0[1] + sa * 0.82 * sp, b0[2] + 0.5 + lift * 0.8], [b0[0] + ca * 1.06 * sp + sw, b0[1] + sa * 1.06 * sp, b0[2] + 0.26 + lift * 0.4]];
      if (seed > 0) { const tip = [ca * 0.1, APX[1] + sa * 0.1, APX[2] + 0.08]; K0[3] = lerp3(K0[3], [tip[0] + ca * 0.22, tip[1] + sa * 0.22, tip[2] + 0.2], seed); K0[4] = lerp3(K0[4], tip, seed); }
      const KW = K0.map(W), wr = u => (0.11 - 0.055 * Math.sqrt(u)) * S * (1 - seed * 0.25), Cc = C3.ptube(LB, i, KW, u => wr(u));
      const e = Cc[Cc.length - 1], d = vnrm(vsub(e, Cc[Cc.length - 3])), bs = S * 0.55 * (1 - seed * 0.5); put('bell' + i, Y.along(d), e, [bs * 1.3, bs * 1.25, bs * 1.25]); mouths.push([vadd(e, vmul(d, 0.25 * bs)), i]);
      for (const [nm, u] of [['ba', 0.2], ['bc', 0.45], ['bb', 0.7], ['bd', 0.9]]) { const f = u * (Cc.length - 1), j = Math.floor(f), p = lerp3(Cc[j], Cc[Math.min(Cc.length - 1, j + 1)], f - j), dd = vnrm(vsub(Cc[Math.min(Cc.length - 1, j + 1)], Cc[j])); put(nm + i, Y.along(dd), vsub(p, vmul(dd, 0.015 * S)), [0.03 * S, wr(u) * 1.22, wr(u) * 1.22]); } }
    // the tethers: from under it to their claws on the floor; a loose bow, pulled taut on the beat; drawn up as it closes
    const anc = M.anc || [1, 1, 1, 1], tight = cl(0.15 + 0.85 * press * (1 - seed) + 0.4 * (M.chord || 0)) * (1 - sil * 0.5);
    for (let i = 0; i < 4; i++) { const a = R0.TEND[i], ca = Math.cos(a), sa = Math.sin(a), root = W([ca * 0.5, sa * 0.42 + 0.05, -0.62]), out = vnrm([ca, sa, 0]), kk = sm(anc[i]) * (1 - sm(seed * 1.15)), fx0 = m.x + ca * R0.TANCH, fy0 = m.y + sa * R0.TANCH;
      const loose = vadd(root, vadd(vmul(out, 1.0 + Math.sin(bt * 2 + i) * 0.3), [0, 0, -1.7])), end = lerp3(loose, [fx0, fy0, 0.12], kk), sway = Math.sin(bt * 1.2 + i * 1.9) * 0.12 * (1 - seed) * (1 - tight);
      const c1 = vadd(root, vadd(vmul(out, (1.5 * (1 - tight * 0.6)) + sway), [0, 0, 0.15 * (1 - tight)])), c2 = vadd(end, vadd(vmul(out, (0.8 + 0.5 * P.open) * (1 - tight) + sway), [0, 0, 1.5 * (1 - tight * 0.75)]));
      const K0 = [root, lerp3(root, c1, 0.6), lerp3(c1, c2, 0.5), lerp3(c2, end, 0.6), end], w0 = 0.42 * (1 - seed * 0.5), w1 = 0.18 * (1 - seed * 0.5);
      const twR = u => lerp(w0, w1, Math.pow(u, 0.8)) * (1 + 0.12 * Math.sin(u * Math.PI) - 0.06 * tight * Math.sin(u * Math.PI));
      if (kk > 0.02 || seed < 0.98) { const Ct = C3.ptube(LB, 4 + i, K0, twR), nC = Ct.length - 1;
        // (v482 KB rebuild: brass clamps where the tether leaves the body and above its claw)
        for (const [nm, u] of [['cp', 0.06], ['cq', 0.86]]) { const f = u * nC, j = Math.floor(f), a = Ct[j], b = Ct[Math.min(nC, j + 1)], dd = vnrm(vsub(b, a)), p = lerp3(a, b, f - j), rr = twR(u) * 1.18; put(nm + i, Y.along(dd), vsub(p, vmul(dd, 0.12)), [0.24, rr, rr]); } }
      else { C3.phide(LB, 4 + i); hideS('cp' + i); hideS('cq' + i); }
      if (kk > 0.6) put('claw' + i, M3([ca, sa, 0], [-sa, ca, 0], [0, 0, 1]), [fx0, fy0, 0], [1, 1, 1]); else hideS('claw' + i); }
    C3.pdone(LB); items.push({ mesh: LB, o: [-ox, -oy, 0], glow: hb * (1 - sil), glow2: fl2 * 0.4, fx: dk, wear: 0.5 });
    // the strings down the front seam (trembling on a beat), the coral swelling out through the ring's two gaps
    { const y0 = [0, 0.62, 0.55], y1 = [0, 0.86 + P.part * 0.3, -0.42], amp = (0.008 + 0.022 * hb + 0.03 * (M.strike || 0)) * (1 - seed);
      for (let k = 0; k < 3; k++) { const a = [(k - 1) * 0.07, 0.06, 0], b = [(k - 1) * 0.14, 0.1, 0], mid = lerp3(vadd(y0, a), vadd(y1, b), 0.5), off = [Math.sin(bt * 40 + k * 2) * amp, 0.1, 0];
        if (seed > 0.8) { hideS('s0' + k); hideS('s1' + k); continue; } segW('s0' + k, W(vadd(y0, a)), W(vadd(mid, off)), 0.042 * S / 3); segW('s1' + k, W(vadd(mid, off)), W(vadd(y1, b)), 0.042 * S / 3);
        if (k === 1) halo.push([W(vadd(mid, off)), 0.55, COL.GOLD_HI, (0.16 + 0.3 * hb + 0.3 * (M.strike || 0)) * (1 - fade)]); } }
    R0.GAPS.forEach((g, k) => { const r = (0.18 + 0.06 * press + 0.05 * P.open) * (1 - seed) * S / 3 * 3, p = W([Math.cos(g) * (RR - 0.05), Math.sin(g) * (RR - 0.05), ZR]); if (r < 0.01) { hideS('bl' + k); return; } put('bl' + k, Rh, p, [r * 0.85, r * 0.75, r * 1.05]); halo.push([p, 1.3 + press * 0.7, COL.CORAL_HI, (0.3 + 0.35 * press + 0.4 * P.open) * (1 - fade)], [p, 0.5, COL.HOT, (0.12 + 0.25 * press) * (1 - fade)]); });
    S3.gdone(GR); items.push({ mesh: GR, kind: 2, glow: (0.3 + 0.8 * hb + P.open) * (1 - sil) * (1 - seed), glow2: fl2 * 0.5, fx: dk, wear: 0.5 });
    // its light: the aura, the horn mouths breathing (blazing with their quadrant's preview), the heart through its parted lobes
    halo.push([Oc, 1.9 * S, COL.CORAL, (0.12 + 0.18 * hb) * (1 - fade) * rise]);
    for (const [p, i] of mouths) { const k = cl((0.15 + 0.45 * hb + 0.6 * (lit[i] || 0) + 0.5 * (M.all || 0) + 0.6 * (M.pulse || 0)) * (1 - sil)) * (1 - seed); if (k > 0.03) halo.push([p, 1.25 + 0.7 * (lit[i] || 0), COL.CORAL_HI, (0.28 + 0.55 * k) * (lowF ? 0.8 : 1)], [p, 0.5, COL.HOT, 0.4 * k]); }
    // the lit arcs: a cream glow laid all along each, its halo baked in (the warning arc red, the chord's gold)
    for (let q = 0; q < 4; q++) { const Aq = arcs[q]; if (!Aq && !(M.all > 0.3)) continue; const am = R0.QAM[q], fr = Math.sin(am) > 0, hc = Aq && Aq.warn ? COL.WARN : Aq ? COL.CREAM : COL.GOLD_HI, ha = (fr ? 0.42 : 0.28) * (1 - fade);
      for (let s = -2; s <= 2; s++) { const ag = am + s * 0.3; if (R0.GAPS.some(g => Math.abs(Math.atan2(Math.sin(ag - g), Math.cos(ag - g))) < R0.GW * 0.9)) continue; const p = W([Math.cos(ag) * RR, Math.sin(ag) * RR, ZR]); halo.push([p, fr ? 1.0 : 0.75, hc, ha * (s ? 0.8 : 1)]); if (Aq && !s) halo.push([p, 0.45, COL.HOT, ha * 0.8]); } }
    if (P.open > 0.05) halo.push([W([0, 0.5, -0.1]), 1.4 * S / 3 * 3, COL.HOT, 0.3 * P.open]);
    INFO.lod = L; return { items, halo, occ, P, hb, W, S, Oc, press }; }

  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem || {}; let R;
    try { const t0 = nowMs(); R = pose(FX, m, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Heart: pose', e); return false; }
    let ok = false; try { ok = MN.draw(c, X, Y0, T, R.items, { light: 'bowl', t: M.bt || t, flash: 0, clip: 0, occ: R.occ, outlineCol: [0.035, 0.01, 0.025], ink: 1.4 }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Heart: draw', e); }
    if (ok) { for (const h of R.halo) C3.halo(c, X + (h[0][0] - m.x) * T, Y0 + (h[0][1] - m.y - h[0][2]) * T, h[1] * T, h[2], h[3]); draw.last = R; try { RIG().bodyLabels(c, FX, m, X, Y0, T, t); } catch (e) { /* (labels only) */ } }
    return ok; }

  /* ---------- on the floor: its shadow, the coral pool of its light, the tethers' four sockets ---------- */
  function ground(Q, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.P || !m) return 0; const R0 = RIG(), sx = FX.sx, sy = FX.sy, X = sx(m.x), Y0 = sy(m.y), hb = R0.hbOf(FX, M), P = R0.poseOf(M, hb), rise = M.rise == null ? 1 : M.rise, seed = P.seed; let n = 0;
    Q.sshadow(X, Y0 + T * 0.2, T * (3.4 - seed * 1.2), T * (2.9 - seed * 1.0), (0.55 + 0.15 * seed) * rise, '#060205'); n++;
    const k = (0.12 + 0.2 * hb + 0.35 * (M.pulse || 0) + 0.3 * P.open) * (1 - seed * 0.9) * rise; if (k > 0.01) { Q.glow(X, Y0, T * 4.6, COL.CORAL, k); n++; }
    for (let i = 0; i < 4; i++) { const a = R0.TEND[i], x = X + Math.cos(a) * R0.TANCH * T, y = Y0 + Math.sin(a) * R0.TANCH * T; Q.quad(932, x, y, T * 0.7, 0, 0, T * 0.55, '#08030A', 1, 0.85, i * 3.1, 0); Q.ring(x, y, T * 0.62, '#A58A4E', 0.55, T * 0.1, 0.74); n += 2;
      if (hb > 0.5 && !(M.silent > 0.5)) { Q.glow(x, y, T * 1.0, COL.CORAL_HI, 0.3 * (hb - 0.5)); n++; } }
    return n; }
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.P || !m) return false; if (!G.on() || !RIG() || !A.fg()) return false; C3.lay(c, 'heart', 'g', FX, t, T, ground); return true; }

  /* ---------- in the air: the weak point's ring, the chord, the ring open, the falling-silent chord, the sigil, the dazed stars ---------- */
  function air(Q, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.P || !m) return 0; const sx = FX.sx, sy = FX.sy, R = draw.last; let n = 0;
    const w = FX.S.weak && FX.S.weak.under; if (w && !w.dead && !m.dead) { const X = sx(w.x), Y0 = sy(w.y), open = m.stunT > 0, pu = C3.lowFx() ? 0.6 : 0.5 + 0.5 * Math.sin(t * 6); Q.ring(X, Y0, T * (w.r + 0.15 + pu * 0.12), open ? '#FFE37A' : COL.CORAL_HI, (open ? 0.6 : 0.3) + 0.3 * pu, Math.max(2, T * 0.12)); n++;
      if (open) { M.kbOpen = Math.max(M.kbOpen || 0, m.stunT); C3.ringLeft(Q, X, Y0 + T * (w.r + 1.6), T * 0.7, m.stunT / M.kbOpen, '#FFE37A', 0.9); n++; } else M.kbOpen = 0; } else M.kbOpen = 0;
    const A2 = M.A; if (A2 && A2.kind === 'chord' && !m.dead) { const pad = A2.pad, X = sx(pad.x), Y0 = sy(pad.y);
      if (!A2.sus) { Q.glow(X, Y0 - T * 2.2, T * 0.9, pad.full ? COL.BONE_HI : COL.CORAL_HI, 0.5 + 0.2 * Math.sin(t * 4)); n++;
        if (A2.t > A2.step3T) { C3.ringLeft(Q, sx(m.x), sy(m.y) + T * 4.2, T * 0.95, cl((A2.T4 - A2.t) / Math.max(0.5, A2.T4 - A2.step3T)), COL.WARN, 0.95); n++; } }
      else { const u = A2.sus.t / 2.1, R1 = (FX.C && FX.C.R ? FX.C.R : 18) + 1; for (let k = 0; k < 3; k++) { const r = ((u * 2.2 + k / 3) % 1) * R1 * T; if (r < 2) continue; Q.ring(sx(m.x), sy(m.y), r, k % 2 ? COL.CORAL_HI : COL.WARN, 0.55 * (1 - r / (R1 * T)), Math.max(3, T * 0.35)); n++; }
        if (pad.full && pad.shelterOn) { Q.ring(X, Y0, (pad.shelterR || 2.9) * T, COL.BONE_HI, 0.85, Math.max(2.5, T * 0.14)); n++; } } }
    if (M.chordRings && M.chordRings.length) { const X = sx(m.x), Y0 = sy(m.y) - T * 1.6; for (const v of M.chordRings) { if (v <= 0 || v > 2.6) continue; const u = v / 2.6; Q.ring(X, Y0, T * (0.8 + u * 9), COL.GOLD_HI, 0.6 * (1 - u), Math.max(1.5, T * 0.12 * (1 - u * 0.6)), 0.8); n++; } }
    // the Rhythm Sigil lit on the closed seed
    if (R && (M.sigil || 0) > 0.01) { const k = M.sigil * sm(R.P.seed), p = R.W([0, 0.95, 0.1]), X = sx(p[0]), Y0 = sy(p[1]) - p[2] * T, r = R.S * 0.42 * T; Q.ring(X, Y0, r, COL.GOLD_HI, 0.85 * k, T * 0.08); Q.glow(X, Y0, r * 2.2, COL.GOLD_HI, 0.35 * k * k);
      const pts = [[-0.86, 0], [-0.38, 0], [-0.22, -0.42], [-0.02, 0.5], [0.16, -0.62], [0.32, 0], [0.86, 0]]; for (let i = 0; i < pts.length - 1; i++) Q.rbeam(X + pts[i][0] * r, Y0 + pts[i][1] * r, X + pts[i + 1][0] * r, Y0 + pts[i + 1][1] * r, T * 0.12, COL.GOLD_HI, 0.85 * k, 1, 0.2);
      for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + i * Math.PI / 2; Q.glow(X + Math.cos(a) * r * 1.22, Y0 + Math.sin(a) * r * 1.22, T * 0.18, COL.GOLD_HI, 0.9 * k); } n += 12; }
    if (R && (M.stunK || 0) > 0.05 && !m.dead) { const p = R.W([0, -0.2, 1.25]), X = sx(p[0]), Y0 = sy(p[1]) - p[2] * T, S = R.S * T; for (let i = 0; i < 4; i++) { const a = (M.bt || 0) * 2.4 + i * TAU / 4; Q.star(X + Math.cos(a) * S * 0.7, Y0 + Math.sin(a) * S * 0.16, T * 0.45, 0.9 * M.stunK, i % 2 ? COL.GOLD_HI : COL.CORAL_HI); n++; } }
    return n; }
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.P) return false; if (!G.on() || !RIG() || !A.fg()) return false;
    C3.lay(c, 'heart', 'o', FX, t, T, air); RIG().fxLabels(c, FX, T, t, true); return true; }
  function preload(Pp) { if (!Pp || !Pp.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO);
  return { G, gpu, draw, overlay, drawFx, preload, info, get kit() { return A; } };
})();
