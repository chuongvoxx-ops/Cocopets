/* ---------- (v484 XU) ULTHESS, THE WIDOW OF WORLDS in three dimensions (Rift 12's second boss: the observatory disc) ----------
   The fight of 20zzl2-rift-fiend-cath-2.js as a sculpted, lit GPU model (Rift 11's kit: CHO3 20zz1a, on BAS3 / MOON3 / AUR3), posed
   every frame on the fight's own skeleton (its RIG.pose: the body frame, the cage's centre and axes, the four worlds, the head, the
   neck, eight legs of three bones each, the far pair's apertures), so every part lies where the fight says; its hit areas, timings and
   rules are the fight's own (this file reads the fight's state and never writes it).
   THE CAGE: the hollow abdomen is nothing but the frames round its openings: broad bands of warm bone porcelain swept over an
   eighteen-metre ellipsoid (two great openings a side over the back, a lower one under each, a belly slit, a split dorsal keel and
   ventral keel, a collar at each end), every band flat and thick with rounded edges, a gold line let in beside each edge, kintsugi
   gold in its cracks, gold diamond bosses where the bands cross; its inside faces darker, lit from the worlds. Two halves hinged along
   the belly: at half health they swing apart like a rib cage opening and the worlds stand clear. THE WORLDS: Cinder, Tide, Prism and
   Seed float inside the four great openings (XP's models when exported, CATH_FEED's own otherwise); the overloading one flares and
   swells, a drained one dims to stone. THE THORAX: a black lacquer core under three overlapping porcelain plates with gold-trimmed
   rims, eight gold hip sockets. THE HEAD: a small flat black wedge with a crisp gold-lined crease, one flat almond eye of mint light
   let into its crown, four thin gold mandibles that spread before she strikes; a neck of three porcelain collars. THE LEGS: eight,
   three long tapering ivory bones each (lengths and bends differ leg to leg), black lacquer joints in gold cuffs, the last bone a
   needle dipped in gold; six tips stand in star apertures on the rim, the far pair enter apertures beside her and their last bones
   come down out of others far round the rim (drawn where the fight puts them: raised over a sector, stabbing, holding a thread).
   ITS MOMENTS (from the fight's own clock): slow single steps along the rim; braced low with the mandibles spread while a tell runs;
   the stagger (head on the floor, the legs sagging, the eye dimmed); the cage opening; her death: the worlds rise out and away, the
   cage and head fade, the eight legs lay themselves down bone by bone into a ring: the bridge. (v486 ZU) Her direct strikes on the
   fight's skeleton: on the disc, a front leg raised out to her side, its tip lit, a fine line of light to the spot, driven down twice;
   the head drawn back with the mandibles spread wide and lit, then darting forward as they shut; coiled low on the rim with her front
   tips lit, the leap; a small world (a copy of one of hers, the feed's worldParts) swelling lit out of its opening, then flying a high
   arc with a trail and a shadow that darkens as it falls.
   Draws: the cage's two halves, the thorax, the legs (one group), the head / neck / waist (one group), the four worlds: 9 items.
   On the floor and in the air (the FGFX painter, XU-FX 1055..1060, through the rift's ground / over pass when it runs, a pass of its
   own otherwise): the star apertures, the threads, the numbered sectors, the seasons' patterns, the feed's rings and channel, the
   worlds' light, the stagger's draining ring, the black opening. Without WebGL (or without the painter) the fight's 2D drawing. */
const ULTHESS_GL = (() => {
  const C3 = CHO3, S3 = C3.S3, MN = C3.MN, Y = C3.Y, A = C3.A, K = C3.K, { TAU, lerp, vadd, vsub, vmul, vnrm, vcross, vdot, vlen, M3 } = K, cl = C3.cl, sm = C3.sm, nowMs = K.nowMs, PI = Math.PI;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.ulthess ? FIEND_DEFS.ulthess.RIG : null; } catch (e) { return null; } };
  const FEED = () => (typeof CATH_FEED !== 'undefined' ? CATH_FEED : null);
  const MT = { PORC: 1590, GOLD: 1591, BLACK: 1592, EYE: 1593, LIGHT: 1599 };
  const COL = { MINT: '#9CF0DE', MINT_HI: '#DDFFF6', GOLD: '#B89A60', GOLD_HI: '#F0D9A0', CORAL: '#E58A87', BONE: '#E5DFC9', WHITE: '#FFFFFF', PLUM: '#171222' };
  Object.assign(Y.LIGHT, { cathorr: { lk: vnrm([-0.44, 0.4, 0.8]), ls: vnrm([0.15, 0.2, 0.97]), lr: vnrm([0.28, -0.88, 0.38]), key: [2.1, 2.0, 1.84], rim: [0.5, 1.1, 1.05] } });
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null];
  const CFG = [{ q: 1, ru: 84, rv: 12, s: 14, sph: 14 }, { q: 0.6, ru: 44, rv: 8, s: 8, sph: 8 }];
  const G = A.model('Ulthess', () => ({}));
  const gpu = () => !!RIG() && !!FEED() && G.on() && !!A.fg();
  /* ---- the meshes ---- */
  // a rib: a flat thick band swept along P(u) on a surface whose normal is N(u) (half width w across, th through); edge |across| (1 its two side edges), aux 1 its outer face .. 0 its inner
  const SE = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), 2 / e);
  function rib(B, P, N, w, th, mat, nu, nv, tap) { const sec = v => { const ph = v * TAU - PI / 2; return [SE(Math.cos(ph), 3.2), SE(Math.sin(ph), 3.2)]; };
    B.surf((u, v) => { const p = P(u), nn = N(u), t = vnrm(vsub(P(u + 0.003), P(u - 0.003))), bn = vnrm(vcross(nn, t)), q = sec(v), k = tap ? tap(u) : 1; return vadd(p, vadd(vmul(bn, q[0] * w * k), vmul(nn, q[1] * th * k))); }, nu, nv, () => mat, { e: (u, v) => Math.abs(sec(v)[0]), a: (u, v) => 0.5 + 0.5 * sec(v)[1] }); }
  // one half of the cage (sd 1 her left), about its hinge (the belly line: z measured up from it)
  function cageMesh(R0, C, sd) { const B = GLM.builder(C.q), CG = R0.CAGE, a = CG.a, b = CG.b, c = CG.c, pt = (x, p) => { const e = R0.cagePt(x, p); return [e[0], e[1], e[2] + c]; }, nr = (x, p) => { const e = R0.cagePt(x, p); return vnrm([e[0] / (a * a), e[1] / (b * b), e[2] / (c * c)]); };
    for (const L of CG.loops) { const f = u => R0.loopPt(L, u * TAU, sd), big = L.win != null; rib(B, u => { const q = f(u); return pt(q[0], q[1]); }, u => { const q = f(u); return nr(q[0], q[1]); }, L.w, big ? 0.3 : 0.24, MT.PORC, Math.round(C.ru * (big ? 1 : 0.7)), C.rv); }
    // the keels' halves and the collars
    const k0 = 0.085, line = (x0, x1, p, w) => rib(B, u => pt(lerp(x0, x1, u), sd * p), u => nr(lerp(x0, x1, u), sd * p), w, 0.27, MT.PORC, Math.round(C.ru * 0.6), C.rv, u => 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, Math.max(0, u)) ));
    line(-0.93, 0.93, k0, 0.4); line(-0.8, 0.8, PI - k0, 0.36);
    for (const x of [0.87, -0.87]) rib(B, u => pt(x, sd * lerp(k0, PI - k0, u)), u => nr(x, sd * lerp(k0, PI - k0, u)), 0.36, 0.25, MT.PORC, Math.round(C.ru * 0.5), C.rv);
    // gold diamond bosses where the bands cross
    for (const [x, p, s] of [[0, 0.15, 0.5], [0, 1.52, 0.42], [0.84, 0.16, 0.4], [-0.84, 0.16, 0.4], [0.84, 1.52, 0.34], [-0.84, 1.52, 0.34], [0, 2.64, 0.32], [0.84, 2.6, 0.28], [-0.84, 2.6, 0.28]]) { const o = pt(x, sd * p), n = nr(x, sd * p), t = vnrm(vsub(pt(x + 0.01, sd * p), o)), bn = vnrm(vcross(n, t));
      B.push(vmul(t, s * 1.5), vmul(bn, s), vmul(n, s * 0.5), vadd(o, vmul(n, 0.3))); B.ell([0, 0, 0], [1, 1, 1], MT.GOLD, { seg: 4, rings: 2 }); B.pop(); B.sph(vadd(o, vmul(n, 0.52)), s * 0.2, MT.GOLD + 0.2, 6); }
    return B.done(); }
  // the thorax (its own frame: x toward the head, y left, z up): a black core, three overlapping porcelain plates, gold hip sockets
  // (polish: a sleek black lacquer spine, tapering to the neck, its back armoured by four overlapping porcelain plates with gold edges,
  // pointed fore and aft like scales: the dark underside shows at the sides, as on the head)
  const ztop = x => -0.2 + 0.78 * Math.sqrt(Math.max(0, 1 - Math.pow(x / 2.3, 2)));
  function thoraxMesh(R0, C) { const B = GLM.builder(C.q), sg = Math.round(20 * C.q) + 8;
    B.surf((u, v) => { const x = lerp(-2.3, 2.3, u), th = v * TAU, k = Math.sqrt(Math.max(0, 1 - Math.pow(x / 2.3, 2))), wk = 1 - 0.3 * sm((x + 0.4) / 2.6); return [x, Math.cos(th) * 1.02 * k * wk, -0.2 + Math.sin(th) * 0.78 * k]; }, sg, sg + 4, () => MT.BLACK + 0.1, { e: u => u, a: (u, v) => v });
    for (let j = 0; j < 4; j++) { const xs = -2.15 + j * 1.0, xe = xs + 1.5, wj = 0.86 - j * 0.1, P = u => { const x = lerp(xs, xe, u); return [x, 0, ztop(x) + 0.1 + 0.06 * u]; };
      rib(B, P, u => { const x = lerp(xs, xe, u), d = 0.01; return vnrm([-(ztop(x + d) - ztop(x - d)) / (2 * d), 0, 1]); }, wj, 0.13, MT.PORC, Math.round(C.ru * 0.25) + 4, C.rv, u => 0.25 + 0.75 * Math.pow(Math.sin(Math.PI * cl(u)), 0.55)); }
    for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const u = [1.05, 0.25, -0.6, -1.4][k], hz = -0.25 + 0.1 * k; B.torY([u, sd * 1.2, hz], 0.42, 0.08, MT.GOLD, { seg: Math.round(18 * C.q) + 6, rseg: 6 }); B.sph([u, sd * 1.08, hz], 0.36, MT.BLACK + 0.1, 8); }   // (v484 XU takeover: the porcelain struts to the hips are gone: from above they read as a fish's bones)
    return B.done(); }
  // the head (x from its base to its point, y left, z up; tiles): a flat wedge, a crisp crease down each side (aux round: the crease at 0 and 0.5)
  function headMesh(C) { const B = GLM.builder(C.q), L = 2.5;
    const w = x => 0.9 * Math.pow(Math.max(0, 1 - x), 0.85) * sm((x + 0.22) / 0.3) + 0.012, top = x => 0.5 * Math.pow(Math.max(0, 1 - x), 0.7) * sm((x + 0.3) / 0.34) + 0.03, bot = x => -0.24 * Math.pow(Math.max(0, 1 - x), 0.8) - 0.02;
    B.surf((u, v) => { const x = lerp(-0.14, 1, u), th = v * TAU, c = Math.cos(th), s = Math.sin(th), cx = SE(c, 1.55), sx = SE(s, 1.55); return [x * L, cx * w(x), sx > 0 ? sx * top(x) : -sx * bot(x)]; }, Math.round(18 * C.q) + 6, Math.round(24 * C.q) + 8, () => MT.BLACK, { e: u => u, a: (u, v) => v });
    B.ell([-0.14 * L, 0, 0.1], [0.3, w(-0.14) * 1.02, 0.3], MT.BLACK, { seg: 10, rings: 5 });
    // the eye's gold lid: a thin almond ring let into the crown
    B.push([0.5, 0, 0], [0, 0.26, 0], [0, 0, 0.1], [1.02, 0, top(0.4) + 0.012]); B.tor([0, 0, 0], 1, 0.07, MT.GOLD + 0.3, { seg: Math.round(28 * C.q) + 6, rseg: 5 }); B.pop();
    return B.done(); }
  // (polish) a neck link (x along 0..1, y across, z up; unit radius): a black lacquer core under one tapered porcelain plate with gold
  // edges, lapping onto the next link (the spine's plates carried on up to the head)
  function neckMesh(C) { const B = GLM.builder(C.q);
    B.surf((u, v) => { const x = u, th = v * TAU, r = 0.78 - 0.08 * u; return [x, Math.cos(th) * r, Math.sin(th) * r * 0.86]; }, 4, Math.round(14 * C.q) + 6, () => MT.BLACK + 0.1, { e: u => u, a: (u, v) => v });
    rib(B, u => [lerp(-0.08, 1.12, u), 0, 0.66 + 0.1 * u], () => [0, 0, 1], 0.74, 0.16, MT.PORC, Math.round(10 * C.q) + 4, C.rv, u => 0.35 + 0.65 * Math.pow(Math.sin(Math.PI * cl(u)), 0.5) * (1 - 0.25 * u));
    return B.done(); }
  const eyeMesh = C => { const B = GLM.builder(C.q); B.surf((u, v) => { const ph = v * TAU; return [Math.cos(ph) * u * 0.47, Math.sin(ph) * u * 0.235, 0.07 * (1 - u * u)]; }, 6, Math.round(22 * C.q) + 6, () => MT.EYE, { e: u => u, a: (u, v) => v }); return B.done(); };
  // a mandible: a thin gold blade one unit long, hooked inward (toward its -y) at the tip
  const mandMesh = C => { const B = GLM.builder(C.q); C3.horn(B, [0, 0, 0], [1, 0, 0], 0.075, 0.012, MT.GOLD + 0.1, { seg: 6, nu: Math.round(8 * C.q) + 3, bend: -0.3, up: [0, 1, 0], flat: 1, pw: 0.8 }); return B.done(); };
  const SL = {}, SH = {}; let NSL = 0, NSH = 0;
  function set(L) { if (SETS[L] && G.MESH && G.MESH['legs' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), q = C.q, out = {}, F = FEED();
    out['cageL' + L] = cageMesh(R0, C, 1); out['cageR' + L] = cageMesh(R0, C, -1); out['thorax' + L] = thoraxMesh(R0, C);
    // the legs' unit pieces (x along 0..1; edge along, aux round)
    const bone = C3.useg(q, MT.PORC + 0.1, u => (1 - 0.36 * u) * (0.86 + 0.1 * Math.sin(Math.PI * Math.pow(u, 0.7)) + 0.14 * Math.exp(-Math.pow(u / 0.09, 2)) + 0.12 * Math.exp(-Math.pow((1 - u) / 0.07, 2))), C.s + 4, Math.round(12 * q) + 2), tars = C3.useg(q, MT.PORC + 0.3, u => Math.max(0.03, Math.pow(1 - u, 0.85) * (0.86 + 0.14 * Math.exp(-Math.pow(u / 0.1, 2)))), C.s, Math.round(10 * q) + 2);
    const cuff = C3.useg(q, MT.GOLD, u => 1 + 0.14 * Math.sin(u * Math.PI) - 0.06 * Math.exp(-Math.pow((u - 0.5) / 0.12, 2)), C.s + 2, 4), ball = C3.uball(q, MT.BLACK + 0.1, C.sph), knob = C3.uball(q, MT.PORC + 0.2, C.sph);
    const neck = neckMesh(C), waist = C3.useg(q, MT.BLACK + 0.1, u => 1 - 0.25 * Math.sin(u * Math.PI), C.s, 5), spike = C3.useg(q, MT.PORC + 0.3, u => Math.max(0.03, Math.pow(1 - u, 0.8)), C.s - 2, 6);
    const list = []; NSL = 0; const add = (nm, mesh) => { SL[nm] = NSL++; list.push(mesh); };
    // (v484 XU takeover: one gold band below each knuckle, as the art's legs: the second cuff and the side beads read as plumbing from the gameplay camera)
    for (let i = 0; i < 8; i++) { add('hb' + i, ball); add('fe' + i, bone); add('kb' + i, knob); add('cb' + i, cuff); add('ti' + i, bone); add('ab' + i, knob); add('cd' + i, cuff); add('ta' + i, tars); }
    add('far0', tars); add('far1', tars); add('fc0', cuff); add('fc1', cuff);
    out['legs' + L] = S3.group(list);
    const lh = []; NSH = 0; const addH = (nm, mesh) => { SH[nm] = NSH++; lh.push(mesh); };
    addH('head', headMesh(C)); addH('eye', eyeMesh(C)); const md = mandMesh(C); for (let i = 0; i < 4; i++) addH('m' + i, md); for (let i = 0; i < 3; i++) { addH('n' + i, neck); } addH('waist', waist); addH('wc0', cuff); addH('wc1', cuff); addH('tail', spike); addH('tc', cuff);
    out['head' + L] = S3.group(lh);
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* ---------- posing on the fight's skeleton ---------- */
  function pose(FX, m, o) { const R0 = RIG(), L = MN.lod(); set(L); const ME = G.MESH, M = FX.mem || {}, J = M.J || R0.pose(m, M), CG = R0.CAGE, E = M.end;
    const ox = m.x, oy = m.y, rel = p => [p[0] - ox, p[1] - oy, p[2]], items = [], halo = [], occ = [], fl2 = o.flash ? 1 : 0, dead = J.dead || 0, bt = M.bt || 0, stag = J.stag || 0, brace = M.brace || 0;
    const fade = E ? 1 - (E.fade || 0) : 1, fold = E ? E.fold || 0 : 0, ab = J.ab, wkMax = Math.max(0, ...J.worlds.map(w => w.k * (1 - w.dim)));
    // (polish: in death the cage, thorax and head never turn see-through: they stay opaque and draw down crisply into the black opening
    // where the abdomen hung (ks their scale, sk a point drawn toward it))
    const ks = E ? fade : 1, ZS = E ? [E.bc[0], E.bc[1], 1.2] : null, sk = p => (ZS && ks < 1 ? vadd(ZS, vmul(vsub(p, ZS), ks)) : p), SC = ks < 1 ? [ks, ks, ks] : null;
    // the cage: two halves hinged along the belly (they swing apart as it opens)
    if (fade > 0.01) { const hinge = vadd(ab.c, vmul(ab.Uv, -CG.c));
      for (const sd of [1, -1]) { const ang = -sd * ab.open * 0.42, ca = Math.cos(ang), sa = Math.sin(ang), Lr = vadd(vmul(ab.Lv, ca), vmul(ab.Uv, sa)), Ur = vadd(vmul(ab.Lv, -sa), vmul(ab.Uv, ca));
        items.push({ mesh: ME['cage' + (sd > 0 ? 'L' : 'R') + L], R: M3(ab.A, Lr, Ur), o: rel(sk(hinge)), sc: SC, glow: 0.25 + 0.75 * wkMax, glow2: fl2 * 0.35, fx: dead * 0.7, wear: 0.5 }); }
      // the thorax
      { const up = [0, 0, 1], pt = 0.1 + stag * 0.12, fx = vnrm(vadd(vmul(J.f, Math.cos(pt)), vmul(up, -Math.sin(pt)))), fz = vnrm(vadd(vmul(up, Math.cos(pt)), vmul(J.f, Math.sin(pt)))); items.push({ mesh: ME['thorax' + L], R: M3(fx, J.l, fz), o: rel(sk(J.TC)), sc: SC, glow2: fl2 * 0.5, fx: dead * 0.7, wear: 0.5 }); occ.push([...rel(J.TC), 1.7]); } }
    // the worlds: each spins slowly in its opening; the overloading one flares, a drained one is stone
    const FD = FEED();
    J.worlds.forEach((w, i) => { if (!(w.al > 0.01)) return; const r = w.r;
      for (const q of FD.worldParts(w.w, { glow: 1 + w.k, dim: cl(w.dim + dead * 0.25), t: bt })) { if (!q || !q.mesh) continue; const s = r * (q.s == null ? 1 : q.s), qo = q.o || [0, 0, 0]; items.push({ mesh: q.mesh, R: q.R || K.I3(), o: rel([w.p[0] + qo[0] * r, w.p[1] + qo[1] * r, w.p[2] + qo[2] * r]), sc: [s, s, s], al: w.al, glow: q.glow || 0, glow2: fl2 * 0.2, spill: q.spill || 0, kind: q.kind || 0, fx: q.fx == null ? cl(w.dim * 0.9 + dead * 0.25) : q.fx, outline: false }); }
      if (fade > 0.3) occ.push([...rel(w.p), r * 0.9]);
      const hc = R0.WCOL[w.w], hk = (0.1 + 0.55 * w.k * (0.75 + 0.25 * Math.sin(bt * 7))) * (1 - w.dim) * w.al; halo.push([w.p, r * (1.5 + 0.9 * w.k), hc, hk]); });
    // the legs (in death: each bone laid along its eighth of the bridge's ring)
    const GR = ME['legs' + L], hideS = nm => S3.ghide(GR, SL[nm]);
    const seg = (nm, a, b, r, r2) => { const d = vsub(b, a), Lq = vlen(d); if (Lq < 1e-3 || r < 1e-3) { hideS(nm); return; } S3.gput(GR, SL[nm], Y.along(d), rel(a), [Lq, r, r2 == null ? r : r2]); };
    const ballP = (nm, p, r) => S3.gput(GR, SL[nm], K.I3(), rel(p), [r, r, r]);
    J.legs.forEach((Lg, i) => { let P = [Lg.hip, Lg.k1, Lg.k2, Lg.tip]; if (fold > 0) { const b = R0.bridgePts(E, i), f2 = sm(cl(fold * 1.35 - (i % 4) * 0.1)); P = P.map((p, k) => R0.foldPt ? R0.foldPt(E, p, b[k], f2) : K.vlerp(p, b[k], f2)); }
      // (each bone thick at its upper joint and tapering to the next: 0.64 of it left there; a porcelain knuckle in two gold cuffs at each joint)
      const r0 = [0.52, 0.7, 0.76, 0.64][Lg.k], e0 = r0 * 0.64, r1 = e0 * 1.06, e1 = r1 * 0.64, r2 = e1 * 1.08, fl = 0.8, d1 = vnrm(vsub(P[2], P[1])), d2 = vnrm(vsub(P[3], P[2]));   // (v484 XU takeover: slimmer, a single thin band below each knuckle)
      ballP('hb' + i, P[0], r0 * 0.8 * (1 - fold));
      seg('fe' + i, P[0], P[1], r0, r0 * fl); seg('ti' + i, P[1], P[2], r1, r1 * fl); seg('ta' + i, P[2], P[3], r2, r2 * fl);
      ballP('kb' + i, P[1], e0 * 1.12); ballP('ab' + i, P[2], e1 * 1.12);
      seg('cb' + i, vadd(P[1], vmul(d1, e0 * 0.95)), vadd(P[1], vmul(d1, e0 * 1.45)), r1 * 1.08, r1 * 1.06); seg('cd' + i, vadd(P[2], vmul(d2, e1 * 0.95)), vadd(P[2], vmul(d2, e1 * 1.45)), r2 * 1.08, r2 * 1.06);
      if (Lg.k === 0 && !fold) occ.push([...rel(P[2]), 0.5]);
      if (Lg.k === 3) { const s = Lg.sd > 0 ? 0 : 1, F2 = Lg.far; if (F2 && !fold && F2.top[2] - F2.tip[2] > 0.25) { seg('far' + s, F2.top, F2.tip, 0.36, 0.29); const dn = vnrm(vsub(F2.tip, F2.top)); seg('fc' + s, vadd(F2.top, vmul(dn, 0.2)), vadd(F2.top, vmul(dn, 0.75)), 0.42, 0.34); } else { hideS('far' + s); hideS('fc' + s); } } });
    S3.gdone(GR); items.push({ mesh: GR, kind: 2, glow2: fl2 * 0.5, fx: dead * 0.55, wear: 0.5 });
    // the head, its eye and mandibles, the neck, the waist, the cage's tail
    if (fade > 0.01) { const GH = ME['head' + L], put = (nm, R, p, sc) => S3.gput(GH, SH[nm], R, rel(sk(p)), sc || SC), segH = (nm, a0, b0, r, r2) => { const a = sk(a0), b = sk(b0), d = vsub(b, a), Lq = vlen(d); if (Lq < 1e-3) { S3.ghide(GH, SH[nm]); return; } S3.gput(GH, SH[nm], Y.along(d), rel(a), [Lq, r * ks, (r2 == null ? r : r2) * ks]); };
      const H = J.head, hs = H.s || 1, RH = M3(vmul(H.hx, hs), vmul(H.hy, hs), vmul(H.hz, hs)); put('head', RH, H.hb, null); put('eye', RH, vadd(vadd(H.hb, vmul(H.hx, 1.02 * hs)), vmul(H.hz, (0.5 * Math.pow(0.6, 0.7) + 0.045) * hs)), null);
      occ.push([...rel(vadd(H.hb, vmul(H.hx, 0.9 * hs))), 0.62 * hs]);
      // the mandibles: two a side, thin gold, spread sideways; they open wide while she is braced to strike, hang loose in the stagger
      const jaw = H.jaw || 0, spr = Math.max(0.12, 0.95 + 0.4 * brace + 0.1 * Math.sin(bt * 1.7) * (1 - stag) - 0.3 * stag + 0.45 * jaw);   // (v486 ZU: jaw: spread wide for a snap (1), shut on the bite (-1))
      for (let i = 0; i < 4; i++) { const sd = i < 2 ? 1 : -1, k = i % 2, base = vadd(vadd(vadd(H.hb, vmul(H.hx, (1.35 + k * 0.42) * hs)), vmul(H.hy, sd * (0.42 - k * 0.12) * hs)), vmul(H.hz, -0.06 * hs)), an = spr * (1 + k * 0.25) + k * 0.12;
        const d = vnrm(vadd(vadd(vmul(H.hx, Math.cos(an)), vmul(H.hy, sd * Math.sin(an))), vmul(H.hz, -0.22 - 0.2 * stag))), yv = vnrm(vcross(H.hz, d)), zv = vcross(d, yv), len = (1.9 - k * 0.45) * hs;
        put('m' + i, M3(vmul(d, len), vmul(yv, sd * len), vmul(zv, len)), base, null); }
      // (polish: the neck's plated links, each rolled so its plate faces up; no collars)
      for (let i = 0; i < 3; i++) { const a = J.neck[i], b = J.neck[i + 1], r = 0.62 - i * 0.08, dv = vsub(b, a), Lq = vlen(dv); if (Lq < 1e-3) { S3.ghide(GH, SH['n' + i]); continue; }
        const d = vmul(dv, 1 / Lq); let yv = vcross([0, 0, 1], d); yv = vlen(yv) < 1e-4 ? [0, 1, 0] : vnrm(yv); const zv = vcross(d, yv); S3.gput(GH, SH['n' + i], M3(d, yv, zv), rel(sk(a)), [Lq * ks, r * ks, r * ks]); }
      const w0 = vadd(J.TC, vmul(J.f, -1.9)), w1 = vadd(ab.c, vmul(ab.A, CG.a * 0.9)), wd = vnrm(vsub(w1, w0)); segH('waist', w0, w1, 0.62, 0.5); segH('wc0', vadd(w0, vmul(wd, 0.1)), vadd(w0, vmul(wd, 0.55)), 0.72, 0.6); segH('wc1', vadd(w1, vmul(wd, -0.9)), vadd(w1, vmul(wd, -0.2)), 0.9, 0.75);
      const t0 = vadd(vadd(ab.c, vmul(ab.A, -CG.a * 0.93)), vmul(ab.Uv, 0.1)), t1 = vadd(vadd(t0, vmul(ab.A, -2.6)), vmul(ab.Uv, 1.2)), tk = 1 - sm(cl(ab.open / 0.5));   // (v484 XU takeover: the spinneret draws in as the cage parts, so nothing floats free of the halves)
      if (tk > 0.02) { segH('tail', t0, t1, 0.5 * tk, 0.36 * tk); const d = vnrm(vsub(t1, t0)); segH('tc', vadd(t0, vmul(d, -0.2)), vadd(t0, vmul(d, 0.45)), 0.62 * tk, 0.48 * tk); } else { S3.ghide(GH, SH.tail); S3.ghide(GH, SH.tc); }
      S3.gdone(GH); const eyeK = (1 - stag * 0.75) * (1 - dead) * (0.85 + 0.25 * brace + 0.1 * Math.sin(bt * 3));
      items.push({ mesh: GH, kind: 2, glow: eyeK, glow2: fl2 * 0.5, fx: dead * 0.6, spill: stag, wear: 0.5 });
      halo.push([H.eye, 1.5 + 0.4 * brace, COL.MINT, 0.42 * eyeK * fade], [H.eye, 0.5, COL.MINT_HI, 0.35 * eyeK * fade]); }
    // (v486 ZU) the flung worlds (a small copy of one of hers, swelling out of its opening, then in flight) and the wind-up's light on her body
    for (const q of (J.shots || [])) { const r = q.r; for (const pq of FD.worldParts(q.w, { glow: 1.4 + 0.6 * q.k, dim: 0, t: bt * 1.6 })) { if (!pq || !pq.mesh) continue; const s = r * (pq.s == null ? 1 : pq.s), qo = pq.o || [0, 0, 0];
        items.push({ mesh: pq.mesh, R: pq.R || K.I3(), o: rel([q.p[0] + qo[0] * r, q.p[1] + qo[1] * r, q.p[2] + qo[2] * r]), sc: [s, s, s], glow: pq.glow || 0, spill: pq.spill || 0, kind: pq.kind || 0, fx: pq.fx == null ? 0 : pq.fx, outline: false }); }
      halo.push([q.p, r * (2.2 + 0.8 * q.k), R0.WCOL[q.w], 0.5 * q.k]); }
    for (const g of (J.glow || [])) halo.push([g.p, g.r, g.col, 0.75 * g.k], [g.p, g.r * 0.4, COL.WHITE, 0.4 * g.k]);
    INFO.lod = L; return { items, halo, occ, J, fade, fold }; }

  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem || {}; let R;
    try { const t0 = nowMs(); R = pose(FX, m, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Ulthess: pose', e); return false; }
    let ok = false; try { ok = MN.draw(c, X, Y0, T, R.items, { light: 'cathorr', t: M.bt || t, flash: 0, occ: R.occ, outlineCol: [0.05, 0.04, 0.08], ink: 1.25 }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Ulthess: draw', e); }
    if (ok) { for (const h of R.halo) C3.halo(c, X + (h[0][0] - m.x) * T, Y0 + (h[0][1] - m.y - h[0][2]) * T, h[1] * T, h[2], h[3]); draw.last = R; }
    return ok; }

  /* ---------- the floor's marks and the air's light: through the rift's own ground / over pass (XE's CATH_PROPS queues) when it runs
     for this stage, else a pass of our own; the words after it ---------- */
  const CP = () => { try { return typeof CATH_PROPS !== 'undefined' && CATH_PROPS && CATH_PROPS.onGround && CATH_PROPS.onOver ? CATH_PROPS : null; } catch (e) { return null; } };
  const rx = FX => { try { if (!FX || !FX.H || !FX.H.g || !FX.F || !FX.F.rift || typeof CATH === 'undefined' || !CATH.ctx) return null; const C = CATH.ctx({ g: FX.H.g }); return C && C.X ? C.X : null; } catch (e) { return null; } };
  const LIVE = {};
  function lay(c, which, FX, t, T, fn, words) { const P = CP(), X = P ? rx(FX) : null; let q = false; try { q = !!(X && P.live && P.live(X)); } catch (e) { q = false; }
    if (q) { const L = LIVE[which] || (LIVE[which] = { on: false, S: null });
      if (!L.on) { L.on = true; (which === 'g' ? P.onGround : P.onOver).push(Q => { const S = L.S; if (!S || nowMs() - S.ms > 300) return 0; try { return fn(Q, S.FX, S.t, S.T) || 0; } catch (e) { return 0; } }); }
      L.S = { FX, t, T, ms: nowMs() }; const LB = which === 'g' ? P.LBL_G : P.LBL_O; if (words) { if (Array.isArray(LB)) LB.push(words); else words(c); } return true; }
    if (LIVE[which]) LIVE[which].S = null;
    const F = A.fg(); if (!F) return false; const Q = F.begin(c, null); try { fn(Q, FX, t, T); } finally { F.flush(c); } if (words) words(c); return true; }
  // a star aperture (XU-FX 1055): open 0..1, sy its squash (1 on the floor, less in the air), en a leg passing through
  const aperture = (Q, X, Y0, r, open, seed, en, sy) => { if (open > 0.02) Q.quad(1055, X, Y0, r / 0.8, 0, 0, r / 0.8 * (sy || 1), COL.GOLD_HI, 1, cl(open), seed, en || 0); };
  // a sector of the floor (XU-FX 1056) about (X, Y0): its mid angle a, half angle sp, radii r0..r1 px; mode 0 forecast, 1 armed (pr its charge), 2 struck (pr its fade), 3 safe
  const sector = (Q, X, Y0, r0, r1, a, sp, col, al, mode, pr) => { const Rq = r1 / 0.95, ca = Math.cos(a), sa = Math.sin(a); Q.quad(1056, X, Y0, ca * Rq, sa * Rq, -sa * Rq, ca * Rq, col, al, r0 / Math.max(1, r1), sp, mode * 10 + cl(pr) * 0.999); };
  // a lane (XU-FX 1057) from (x0, y0) to (x1, y1), W wide (px); mode 0 a thread's forecast, 1 struck, 2 a beam's forecast
  const lane = (Q, x0, y0, x1, y1, W, col, al, mode, pr, seed) => { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = Math.hypot(dx, dy) || 1, hw = W / 2 / 0.9; Q.quad(1057, x0 + dx, y0 + dy, -dy / L * hw, dx / L * hw, dx, dy, col, al, mode * 10 + cl(pr) * 0.999, seed || 0, L / hw); };
  // a soft shadow on the floor (XU-FX 1058 mode 3: the rift's recorder has the painter's quads, not its sshadow)
  const shadow = (Q, X, Y0, rx, ry, a) => Q.quad(1058, X, Y0, rx / 0.92, 0, 0, ry / 0.92, COL.PLUM, 1, 30 + cl(a) * 0.999, 0, 0);
  function ground(Q, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return 0; const R0 = RIG(), sx = FX.sx, sy = FX.sy, J = M.J, E = M.end; let n = 0; if (!J) return 0;
    const fold = E ? E.fold || 0 : 0;
    // her shadow on the rim, the head's on the floor
    if (!E) { shadow(Q, sx(J.headF[0]), sy(J.headF[1]) + T * 0.1, T * 2.1, T * 1.25, 0.34 * (0.6 + 0.4 * J.low)); n++; }
    // the black opening where the abdomen hung (her death): a star-dark well inside the bridge's ring
    if (E && E.hole > 0.02) { const X = sx(E.bc[0]), Y0 = sy(E.bc[1]), r = (E.br - 1.15) * T; aperture(Q, X, Y0, r, E.hole, 3.7, 0, 1); n++; }
    // the six rim apertures her tips stand in, the far tips' landing apertures
    for (const Lg of J.legs) { if (fold > 0.05) break; if (Lg.k < 3) { if (Lg.ap > 0.02) { const p = Lg.tip; aperture(Q, sx(p[0]), sy(p[1]), T * (Lg.k === 0 ? 1.0 : 0.85), Lg.ap * (1 - (M.drop || 0)), Lg.k * 3.1 + Lg.sd, Lg.planted ? 0 : 0.8, 1); n++; } }
      else if (Lg.far) { const p = Lg.far.tip, on = cl(Lg.far.ext * 3); if (on > 0.02) { shadow(Q, sx(p[0]), sy(p[1]), T * 0.8, T * 0.5, 0.3 * on); n++; } } }
    // the front tips' committed footprints (a step in the air: where it will come down)
    for (const Lg of M.legs) if (Lg.k === 0 && Lg.u < 1 && Lg.to) { Q.quad(1058, sx(Lg.to[0]), sy(Lg.to[1]), T * 1.3, 0, 0, T * 1.3, COL.GOLD_HI, 0.9, 20 + cl(Lg.u) * 0.999, Lg.sd * 3.3, 0); n++; }
    // the tells
    for (const s of M.tells) { const u = s.kind === 'wave' ? cl(s.t / s.T) : cl((s.t - s.arm) / s.T), armed = s.kind === 'wave' || s.t >= s.arm, col = s.col || COL.GOLD_HI;
      if (s.kind === 'sector') { const X = sx(s.x), Y0 = sy(s.y); if (s.done) sector(Q, X, Y0, s.r0 * T, s.r1 * T, s.a, s.sp, col, 1, 2, s.after / (s.linger || 0.45)); else sector(Q, X, Y0, s.r0 * T, s.r1 * T, s.a, s.sp, col, 1, armed ? 1 : 0, u); n++; }
      else if (s.kind === 'lane') { const x0 = sx(s.x0), y0 = sy(s.y0), x1 = sx(s.x1), y1 = sy(s.y1); if (s.done) lane(Q, x0, y0, x1, y1, s.w * T * 1.2, col, 1, 1, s.after / (s.linger || 0.45), 0); else lane(Q, x0, y0, x1, y1, s.w * T, col, 1, s.beam ? 2 : 0, u, 0); n++; }
      else if (s.kind === 'disc') { const X = sx(s.x), Y0 = sy(s.y), Rq = s.r * T / 0.92; if (s.done) Q.quad(1058, X, Y0, Rq, 0, 0, Rq, col, 1, 10 + cl(s.after / (s.linger || 0.45)) * 0.999, s.seed || 0, 0); else Q.quad(1058, X, Y0, Rq, 0, 0, Rq, col, 1, cl(u) * 0.999, s.seed || 0, 0); n++; }
      else if (s.kind === 'wave') { const X = sx(s.x), Y0 = sy(s.y), ga = s.ga + PI, sp = PI - s.gw;
        if (!s.live) { sector(Q, X, Y0, s.ra * T, s.rb * T, ga, sp, col, 0.55, 0, u); sector(Q, X, Y0, 0, s.rb * T, s.ga, s.gw * 0.92, COL.MINT, 0.8, 3, 1 - u * 0.5); n += 2; }
        sector(Q, X, Y0, s.r0 * T, s.r1 * T, ga, sp, col, 1, s.live ? 2 : 1, s.live ? 0.25 : u); n++; } }
    // a leg's strike in its sector: the shock running out from where it came down
    for (const k of (M.strikes || [])) { const u = k.t / (k.life || 0.7), rk = k.r || 1; Q.ring(sx(k.x), sy(k.y), T * rk * (1 + u * 5.5), k.col || COL.GOLD_HI, 0.7 * (1 - u), T * 0.3 * rk); Q.glow(sx(k.x), sy(k.y), T * 2.2 * rk, COL.WHITE, 0.5 * (1 - u) * (1 - u)); n += 2; }   // (v486 ZU: each its own size, life and colour)
    for (const q of (J.shots || [])) if (q.fly) { shadow(Q, sx(q.p[0]), sy(q.p[1]), T * q.r * 1.1, T * q.r * 0.55, 0.25 + 0.35 * q.u); n++; }   // (v486 ZU: a flung world's shadow, darkening as it falls)
    n += M.F.layGround(Q, R0.vOf(FX, T, t)); return n; }
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return false; if (!G.on() || !RIG() || !A.fg()) return false;
    return lay(c, 'g', FX, t, T, ground, c2 => { if (M.end) RIG().procession(c2, M.end, FX.sx(M.end.bc[0]), FX.sy(M.end.bc[1]), (M.end.br - 1.15) * T, t); RIG().overLabels(c2, FX, t, T); }); }

  /* ---------- in the air: the far legs' apertures, the threads, the worlds' light and the drain channel, the stagger's ring ---------- */
  function air(Q, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return 0; const R0 = RIG(), sx = FX.sx, sy = FX.sy, J = M.J, E = M.end; let n = 0; if (!J) return 0;
    const P = p => [sx(p[0]), sy(p[1]) - p[2] * T], fold = E ? E.fold || 0 : 0, fade = E ? 1 - (E.fade || 0) : 1;
    if (fold < 0.05) for (const Lg of J.legs) if (Lg.k === 3) { const a = P(Lg.apNear); aperture(Q, a[0], a[1], T * 0.95, fade, 5.5 + Lg.sd, 0.3, 0.72); n++;
      if (Lg.far) { const q = P(Lg.far.top), on = cl(Lg.far.ext * 6 + 0.25); aperture(Q, q[0], q[1], T * 0.9, on, 9.1 + Lg.sd, 0.5 * (1 - Lg.far.ext), 0.55); n++; } }
    // the gold thread between the two far tips: taut, brightening as it comes due
    const Th = M.thread; if (Th && Th.st !== 'done') { const s = Th.s, u = Th.tellS ? cl(Th.tellS.t / Th.tellS.T) : 0, a = Th.st === 'place' ? 0.35 * cl(Th.down / 2 + 0.2) : 0.6 + 0.4 * u, z = 0.35 * T;
      Q.rbeam(sx(s.x0), sy(s.y0) - z, sx(s.x1), sy(s.y1) - z, T * (0.16 + 0.1 * u), COL.GOLD_HI, a, 1, 1); Q.rbeam(sx(s.x0), sy(s.y0) - z, sx(s.x1), sy(s.y1) - z, T * 0.05, COL.WHITE, a, 1, 1); n += 2;
      for (const [x, y] of [[s.x0, s.y0], [s.x1, s.y1]]) { Q.star(sx(x), sy(y) - z, T * (0.5 + 0.3 * u), 0.9 * a, COL.GOLD_HI); n++; } }
    // the worlds hung over her head (half health on): a thread of each one's light back to the opening it came from
    if (!E) for (const w of J.worlds) if (w.fwd > 0.05) { const a = P(w.p), b = P(w.win); Q.rbeam(a[0], a[1], b[0], b[1], T * 0.1, R0.WCOL[w.w], 0.22 * w.fwd, 1, 0.15); n++; }
    // (v486 ZU) the spear's aim: a fine line of light from its raised tip down to the spot it will strike
    for (const g of (J.glow || [])) if (g.aim && !E) { const a = P(g.p), b = P(g.aim); Q.rbeam(a[0], a[1], b[0], b[1], T * 0.12, g.col, 0.25 + 0.45 * g.k, 1, 1); Q.star(a[0], a[1], T * (0.5 + 0.4 * g.k), 0.9 * g.k, COL.WHITE); n += 2; }
    // the lending world's light reaching down to her eye (Borrowed Season)
    if (M.season >= 0 && (M.seasonK || 0) > 0.05 && !E) { const w = J.worlds[M.season], a = P(w.p), b = P(J.head.eye), col = R0.WCOL[w.w]; Q.rbeam(a[0], a[1], b[0], b[1], T * 0.22, col, 0.3 * M.seasonK, 1, 0.4); Q.glow(b[0], b[1], T * 1.3, col, 0.35 * M.seasonK); n += 2; }
    for (const q of (M.shots || [])) if (q.t > 0.03 && R0.shotAt) { const A1 = R0.shotAt(q, J), A0 = R0.shotAt(Object.assign({}, q, { t: Math.max(0, q.t - 0.14 * q.fly) }), J); if (!A1 || !A0) continue; const a = P(A1.p), b = P(A0.p);   // (v486 ZU: a flung world's trail)
      Q.rbeam(b[0], b[1], a[0], a[1], T * q.r * 0.9, R0.WCOL[q.w], 0.35, 0, 1); Q.glow(a[0], a[1], T * q.r * 2.4, R0.WCOL[q.w], 0.35); n += 2; }
    n += M.F.layOver(Q, R0.vOf(FX, T, t));
    // the stagger: stars round her head, a ring that drains with it (no numbers)
    if (m.stunT > 0 && M.stunKind === 'drain' && !m.dead) { const h = P(vadd(J.head.hb, [0, 0, 1.6])), bt = M.bt || t; for (let i = 0; i < 5; i++) { const a = bt * 3 + i * TAU / 5; Q.star(h[0] + Math.cos(a) * T * 1.3, h[1] + Math.sin(a) * T * 0.4, T * (i % 2 ? 0.46 : 0.34), 0.9, i % 2 ? COL.WHITE : COL.MINT); n++; }
      C3.ringLeft(Q, sx(m.x), sy(m.y) - T * 3.4, T * 0.9, m.stunT / (M.stunMax || 8), COL.MINT, 0.9); n++; }
    // her death: the worlds' trails as they rise, the bridge's light as the legs come to rest
    if (E) { for (const w of J.worlds) if (w.al > 0.02 && E.t > 1.5) { const a = P(w.p); Q.glow(a[0], a[1], T * w.r * 2.2, R0.WCOL[w.w], 0.4 * w.al); Q.rbeam(a[0], a[1] + T * 3.5, a[0], a[1], T * 0.5, R0.WCOL[w.w], 0.3 * w.al, 0, 1); n += 2; }
      if (E.fold > 0.6) { const k = sm((E.fold - 0.6) / 0.4) * (0.6 + 0.4 * Math.sin(t * 1.5)); Q.ring(sx(E.bc[0]), sy(E.bc[1]), E.br * T, COL.MINT, 0.22 * k, T * 0.5); n++; } }
    return n; }
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.stat) return false; if (!G.on() || !RIG() || !A.fg()) return false;
    if (m.dead && M.end && !draw(c, FX, m, FX.sx(m.x), FX.sy(m.y), T, t)) return false;
    return lay(c, 'o', FX, t, T, air, c2 => RIG().airLabels(c2, FX, T, t)); }
  /* letting go with the stage (as the lands do: the dungeon's dropProps): her meshes' GPU buffers, the feed's, the last pose */
  function release() { try { if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]); } catch (e) { /* (nothing held) */ } try { const F = FEED(); if (F) F.release(); } catch (e) { /* (no kit) */ } draw.last = null; for (const k in LIVE) LIVE[k].S = null; }
  try { if (typeof DunWorld !== 'undefined' && DunWorld.dropProps && !DunWorld.dropProps.__xuRel) { const od = DunWorld.dropProps, f = function () { try { return od.apply(this, arguments); } finally { release(); } }; for (const k in od) f[k] = od[k]; f.__xuRel = 1; DunWorld.dropProps = f; } } catch (e) { /* (no hook: AUR3's own release still frees them with the next stage) */ }
  function preload(Pp) { if (!Pp || !Pp.gl) return []; return [() => { if (G.on() && RIG() && FEED()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO);
  return { G, gpu, draw, overlay, drawFx, preload, info, lay, release, gpuCount: () => { let n = 0; if (G.MESH) for (const k in G.MESH) if (G.MESH[k] && G.MESH[k].gl) n++; const FG = FEED() && FEED().G; if (FG && FG.MESH) for (const k in FG.MESH) if (FG.MESH[k] && FG.MESH[k].gl) n++; return n; }, get kit() { return A; } };
})();
