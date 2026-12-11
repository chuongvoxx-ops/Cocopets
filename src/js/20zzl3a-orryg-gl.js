/* ---------- (v484 XO) ORRYG, THE UNBORN INFINITY in three dimensions (Rift 12's last guardian: the Birth Chamber) ----------
   A true 3D model on CHO3's kit (20zz1a: patch meshes rewritten every frame, group meshes, the GPU pass in the fight's own camera),
   posed every frame from the fight's own state through its RIG (20zzl3-rift-fiend-cath-3.js: poseOf(FX, M) -> numbers 0..1), so every
   moment is on the fight's clock and nothing here writes the fight.
   TWO LAYERS, so that the gameplay camera sees all of him: he is fifty tiles high and the play camera shows about ten above the
   north edge. THE BODY (the egg, the six ribs, the three rings and their organs, the twelve spires, the cords) is drawn under the
   play (the fight's overlay: after the floor, before every tell and creature) in the sky's own scale: in play it looms over the north
   edge, the egg's star cavity, its ribs, rings and spires all in view; in the reveal and the flower (P.trueK 1) it stands at its true
   place and size. THE NEAR PARTS (the two lowered rib arms with their tips on the floor, the heart organ on its cord, the limb that
   threads a gate and the one that comes out of its partner) are drawn at the fight's own scale with the boss, rooted where the body's
   shoulders, bowl and spires are on the screen.
   THE EGG: a suspended black seed forty-eight tiles high: a lower bowl and six broad obsidian petals (overlapping feather plates under a
   lacquer coat). The upper shell SPLITS along the seam that faces the party into a vertical cavity of moving stars (a real opening:
   the two front petals drawn aside), in it a small copy of the arena with tiny silhouettes of the party; in phase 2 the petals BLOOM
   outward from their hinges and four tiny worlds turn inside; three birth scars on the bowl light one by one.
   THE SIX RIBS: enormous ivory crescents standing round the egg (kintsugi-cracked glazed porcelain, gold filigree along both edges,
   broken pinnacles on the outer edge, hanging cities on the inner one); in each face rows of pointed doorways holding miniature cities,
   seas with waterfalls and lit doors (from a distance: rows of small eyes), and two flat luminous disc eyes. They fold round the egg at
   the entrance, breathe with it, spread into a broken crown in phase 3 and settle, unlit, into an open flower at the death.
   THREE GOLDEN RINGS, each holding a mint jellyfish organ (a lotus bell, a ribbed cocoon, a cluster of bubbles) under a translucent
   frilled bell trailing tentacles, joined to the shell by thin cords of darkness; in phase 3 the organs become enormous watchful discs.
   TWELVE LIMBS hang beneath like inverted cathedral spires (black lacquer, brass collars, lit lancets, a long needle), swaying, folding
   away and rethreading. The HEART splits at zero health.
   Draws: body: the shell, the core, the worlds, six ribs (one mesh), the spires + cords (one patch mesh), the rings / organs / discs (one
   group), the bells (one translucent group); near: the arms (one patch mesh), the threading limbs + the heart's cord (one patch mesh),
   the heart / cage / joints (one group). Materials GLM 1610..1616 (XO-CATH-MAT in 20k5uz). GPU buffers given back with the stage. */
const ORRYG_GL = (() => {
  const C3 = CHO3, S3 = C3.S3, MN = C3.MN, Y = C3.Y, A = C3.A, K = C3.K, { TAU, lerp, vadd, vsub, vmul, vnrm, vcross, vdot, M3 } = K, cl = C3.cl, sm = C3.sm, nowMs = K.nowMs, lerp3 = K.vlerp, PI = Math.PI;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.orryg ? FIEND_DEFS.orryg.RIG : null; } catch (e) { return null; } };
  const MAT = { EGG: 1610, IVORY: 1611, GOLD: 1612, ORGAN: 1613, LIMB: 1614, CAV: 1615, LIGHT: 1616 };
  const COL = { MINT: '#9CF0DE', MINT_HI: '#DFFFF6', GOLD: '#B89A60', GOLD_HI: '#F2E1A6', CORAL: '#E58A87', VIOLET: '#8A5CC8', IVORY: '#E5DFC9', PINK: '#C98AB4' };
  /* the Birth Chamber's light: a warm ivory key from the upper left, the plum sky's magenta rim from behind */
  Object.assign(Y.LIGHT, { birth: { lk: vnrm([-0.45, 0.5, 0.74]), ls: vnrm([0.15, 0.2, 0.96]), lr: vnrm([0.34, -0.86, 0.38]), key: [2.0, 1.85, 1.72], rim: [1.7, 0.86, 1.5] } });
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0, items: 0 }, SETS = [null, null], ONE3 = [1, 1, 1], ZERO3 = [0, 0, 0];
  const CFG = [{ q: 1, pu: 12, pv: 26, tu: 30, tv: 8, au: 30, av: 10, ns: 72, nv: 10 }, { q: 0.6, pu: 8, pv: 16, tu: 18, tv: 6, au: 18, av: 8, ns: 44, nv: 6 }];
  const G = A.model('Orryg', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  /* ---- the egg (its own frame: the centre at the origin, z up; tiles) ---- */
  const HZ = 24, RX = 10.5, T0 = 0.3;
  const eggF = t => { t = cl(t); return Math.pow(Math.sin(PI * Math.pow(t, 0.88)), 0.85) * (1 - 0.14 * t); }, eggR = t => RX * eggF(t), eggZ = t => -HZ + 2 * HZ * t;
  const PETA = k => PI / 2 + PI / 6 + k * PI / 3;   // (a petal's middle; the seam between petals 0 and 5 faces the party (south))
  const ves = t => Math.pow(Math.sin(PI * cl((t - 0.34) / 0.61)), 0.75);
  /* v489 ZO: AN = { t, A, F, kick }: the petals breathe open and shut, a ripple runs round them petal by petal (out of step), their tips flutter
     (F; none under reduced motion), and a strike or a phase change throws them wider for a moment (kick) */
  function shellWrite(M, split, bloom, AN) { const NU = M.pu, NV = M.pv, span = 1.187, far = span / 2, GM = 0.33, at = AN ? AN.t : 0, aA = AN ? AN.A : 0, aF = AN ? AN.F : 0, aK = AN ? AN.kick : 0;
    for (let k = 0; k < 6; k++) { const ph = PETA(k), front = k === 0 ? 1 : k === 5 ? -1 : 0, cph = Math.cos(ph), sph = Math.sin(ph), rH = eggR(T0), zH = eggZ(T0), Hx = rH * cph, Hy = rH * sph, be = bloom * (front ? 0.6 : Math.sin(ph) > -0.3 ? 0.5 : 0.42) + aA * (0.085 + 0.075 * Math.sin(at * 0.55 - k * 1.05) + 0.025 * Math.sin(at * 1.31 + k * 2.3)) + 0.26 * aK * (0.8 + 0.2 * Math.sin(k * 1.7)), ax = -sph, ay = cph;
      for (let inner = 0; inner < 2; inner++) C3.pset(M, k + inner * 6, (i, j) => { const a = i / NU, b = j / NV, t = T0 + (1 - T0) * b; let d = (a - 0.5) * span;
        if (front) { const dd = d * front, e = -far + (0.0698 + GM * ves(t)) * split; d = (far - (far - dd) * (far - e) / (2 * far)) * front; }   // (the two front petals drawn aside: the cavity)
        const fi = ph + d, fac = 0.035 * (1 - Math.abs(2 * a - 1)) + 0.022 * a + 0.018 * Math.abs(Math.sin(a * PI * 3)) * (1 - b * 0.5), r = eggR(t) * (1 + fac) - (inner ? 0.6 * Math.pow(Math.sin(PI * a), 0.5) * Math.pow(Math.sin(PI * b), 0.35) : 0);   // (faceted: three soft ridges down each petal)
        let x = r * Math.cos(fi) - Hx, y = r * Math.sin(fi) - Hy, z = eggZ(t) - zH;
        const bv = be + aF * 0.09 * b * b * b * Math.sin(at * 4.6 + k * 1.9 + a * 5.5) + aA * 0.03 * b * b * Math.sin(at * 1.7 - k * 1.3 + a * 2);   // (the tips flutter; the petal flexes along its length)
        if (bv > 1e-4) { const cb = Math.cos(bv), sb = Math.sin(bv), dt = ax * x + ay * y, cx = ay * z, cy = -ax * z, cz = ax * y - ay * x; x = x * cb + cx * sb + ax * dt * (1 - cb); y = y * cb + cy * sb + ay * dt * (1 - cb); z = z * cb + cz * sb; }
        return [x + Hx, y + Hy, z + zH]; }, false); }
    C3.pdone(M); }
  /* a sphere / ellipsoid with its own coordinates in the attributes (edge pole to pole, aux round + a0) */
  function ellS(B, c, r, m, nu, nv, a0, o) { o = o || {}; const p0 = o.ph0 || 0, p1 = o.ph1 == null ? TAU : o.ph1, t1 = o.th1 == null ? PI : o.th1; B.surf((u, v) => { const th = u * t1, ph = lerp(p0, p1, v), s = Math.sin(th); return [c[0] + r[0] * s * Math.cos(ph), c[1] + r[1] * s * Math.sin(ph), c[2] + r[2] * Math.cos(th)]; }, nu, nv, () => m, { e: u => u, a: (u, v) => (a0 || 0) + v * 0.98 }); return B; }
  function tor2(B, R, r, m, seg, rs, a0) { B.surf((u, v) => { const ph = u * TAU, t = v * TAU, rr = R + r * Math.cos(t); return [rr * Math.cos(ph), rr * Math.sin(ph), r * Math.sin(t)]; }, seg, rs, () => m, { e: (u, v) => v, a: u => (a0 || 0) + u * 0.98 }); return B; }
  /* ---- the still core: the bowl (with the three birth scars), the cavity of stars, the little arena and the party's silhouettes ---- */
  const MINI = [0, 4.6, -2.4];
  function coreMesh(C) { const B = GLM.builder(C.q), q = C.q;
    B.surf((u, v) => { const t = v * (T0 + 0.035), ph = u * TAU, r = eggR(t); return [r * Math.cos(ph), r * Math.sin(ph), eggZ(t)]; }, Math.round(44 * q), Math.round(12 * q), () => MAT.EGG + 0.2, { e: (u, v) => v, a: u => u });
    B.surf((u, v) => { const t = lerp(0.15, 0.985, v), ph = PI / 2 + lerp(1.15, TAU - 1.15, u), r = eggR(t) * 0.9; return [r * Math.cos(ph), r * Math.sin(ph), eggZ(t)]; }, Math.round(30 * q), Math.round(18 * q), () => MAT.CAV, { e: (u, v) => v, a: u => u, flip: true });   // (the cavity's wall of stars: open toward the party, so what stands inside is seen through the split)
    // the little arena: a disc with its alcoves' ring, rail posts, the anchor's spark; two tiny figures (the pet and its echo)
    B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], MINI); B.lathe([[-0.35, 0.02], [-0.35, 3.3], [-0.08, 3.8], [0, 3.8], [0.12, 3.7], [0.12, 3.45], [0.02, 3.4], [0.02, 0.02]], MAT.CAV + 0.1, { seg: Math.round(36 * q) }); B.pop();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, p = [MINI[0] + Math.cos(a) * 3.55, MINI[1] + Math.sin(a) * 3.55, MINI[2] + 0.1]; C3.horn(B, p, vadd(p, [0, 0, i % 3 ? 0.7 : 1.3]), 0.11, 0.02, MAT.CAV + 0.1, { seg: 5, nu: 1 }); }
    for (const [dx, dy, s] of [[-0.3, 0.5, 1.5], [0.9, 0.7, 0.95]]) { const o = [MINI[0] + dx, MINI[1] + dy, MINI[2] + 0.05]; B.ell(vadd(o, [0, 0, 0.3 * s]), [0.24 * s, 0.2 * s, 0.3 * s], MAT.CAV + 0.2, { seg: 8, rings: 5 }); B.sph(vadd(o, [0, 0, 0.72 * s]), 0.2 * s, MAT.CAV + 0.2, 8);
      for (const e of [-1, 1]) C3.horn(B, vadd(o, [e * 0.1 * s, 0, 0.84 * s]), vadd(o, [e * 0.2 * s, 0, 1.12 * s]), 0.07 * s, 0.01, MAT.CAV + 0.2, { seg: 4, nu: 1 }); }
    // the seam's lips: a gold-edged ridge down each side of the split (the petals' cut edges catch the light)
    return B.done(); }
  // the four tiny worlds that turn in the cavity (aux: which one)
  function worldsMesh(C) { const B = GLM.builder(C.q); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.6; ellS(B, [Math.cos(a) * 4.4, Math.sin(a) * 4.4, 4.5 + (k % 2) * 1.2], [1.05, 1.05, 1.05], MAT.CAV + 0.3, Math.round(10 * C.q) + 2, Math.round(14 * C.q) + 2, k); } return B.done(); }
  /* ---- a rib: a flat crescent standing in the plane through the egg's axis (its frame: x out from the axis, y its thickness, z up) ---- */
  const RB = { P0: 2.5, AI: 13, WM: 11, ZC: 2, HC: 29, TH: 1.25, th0: -1.47, th1: 1.36 };
  const ribW = s => s < 0.55 ? Math.pow(Math.sin(PI / 2 * s / 0.55), 0.8) : lerp(1, 0.42, Math.pow((s - 0.55) / 0.45, 1.5));
  function ribP(s, v, side, cren) { const th = lerp(RB.th0, RB.th1, s), w = RB.WM * ribW(s), rin = RB.P0 + RB.AI * Math.cos(th), rout = rin + w + (cren || 0);
    return [lerp(rout, rin, v), (RB.TH * (0.35 + 0.65 * ribW(s)) * Math.pow(Math.sin(PI * v), 0.55) + 0.05) * side, RB.ZC + RB.HC * Math.sin(th)]; }
  function ribMesh(C) { const B = GLM.builder(C.q), q = C.q, NS = C.ns, NV = C.nv;
    const cren = (s, v) => (s > 0.5 ? 0.62 * (Math.floor(s * 36) % 2) * sm((s - 0.5) / 0.08) : 0) * (1 - sm(v / 0.16));
    for (const side of [1, -1]) B.surf((u, v) => ribP(u, v, side, cren(u, v)), NS, NV, () => MAT.IVORY, { e: u => u, a: (u, v) => v, flip: side < 0 });
    // broken pinnacles along the outer edge (the upper half), the hanging cities under the inner edge
    for (let i = 0; i < 6; i++) { const s = 0.56 + i * 0.075 + 0.02 * K.hash(i * 1.9), a = ribP(s, 0, 0, 0.5), th = lerp(RB.th0, RB.th1, s), n = [Math.cos(th), 0, Math.sin(th)], L = 0.9 + 1.1 * K.hash(i * 3.1 + 7); C3.horn(B, vsub(a, vmul(n, 0.5)), vadd(a, vmul(n, L)), 0.62, 0.05, MAT.IVORY + 0.3, { seg: Math.round(5 * q) + 3, nu: 2 }); }
    const ng = Math.round(7 * q) + 2; for (let g = 0; g < ng; g++) { const s0 = 0.34 + (g / (ng - 1)) * 0.6, big = 0.6 + 0.9 * K.hash(g * 7.3 + 2); for (let i = 0; i < 5; i++) { const s = s0 + (i - 2) * 0.011, a = ribP(s, 1, 0, 0), L = big * (i === 2 ? 2.6 : i % 2 ? 1.7 : 1.0) * (0.7 + 0.5 * s), y = (i % 2 ? 0.34 : -0.3) * (i === 2 ? 0 : 1);
        C3.horn(B, [a[0] + 0.3, y, a[2] + 0.3], [a[0] - 0.12, y, a[2] - L], 0.3 + (i === 2 ? 0.16 : 0), 0.02, MAT.IVORY + 0.3, { seg: Math.round(4 * q) + 2, nu: 2 }); } }
    // two flat luminous disc eyes in each face (edge: 0 at the pole .. 1 at the rim)
    for (const side of [1, -1]) for (const [s, v, r] of [[0.4, 0.36, 1.5], [0.67, 0.4, 1.25]]) { const p = ribP(s, v, side, 0); B.surf((u, w) => { const th = u * PI / 2, ph = w * TAU, sn = Math.sin(th); return [p[0] + r * 1.25 * sn * Math.cos(ph), p[1] + side * (0.16 * Math.cos(th) - 0.04), p[2] + r * 0.62 * sn * Math.sin(ph)]; }, 5, Math.round(16 * q) + 4, () => MAT.IVORY + 0.2, { e: u => u, a: (u, w) => w }); }
    return B.done(); }
  // where a rib's shoulder is (its own frame): the lowered arms grow from the two front ribs there
  const RIB_SH = ribP(0.42, 0.25, 0, 0), RIB_HINGE = ribP(0.004, 0.5, 0, 0);
  const RIBA = [128, 52, 180, 0, 232, 308].map(d => d * PI / 180);   // (front-left, front-right, left, right, back-left, back-right)
  /* ---- the group's parts: a ring, the three organs (jellyfish) and their bells, the heart's halves and cage, a joint, a watchful disc and its pupil ---- */
  function ringMesh(C) { const B = GLM.builder(C.q), q = C.q, R = 6.6; tor2(B, R, 0.24, MAT.GOLD, Math.round(60 * q), 6, 0); tor2(B, R - 0.5, 0.07, MAT.GOLD + 0.1, Math.round(48 * q), 4, 0);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, d = [Math.cos(a), Math.sin(a), 0], big = i % 4 === 0; C3.horn(B, vmul(d, R + 0.1), vmul(d, R + (big ? 1.5 : 0.6)), big ? 0.2 : 0.13, 0.02, MAT.GOLD + 0.1, { seg: 5, nu: 2 }); if (big) { B.sph(vmul(d, R + 0.28), 0.3, MAT.GOLD + 0.2, 7); C3.horn(B, vmul(d, R - 0.5), vmul(d, 3.2), 0.05, 0.03, MAT.GOLD + 0.1, { seg: 4, nu: 1 }); } }
    return B.done(); }
  // a tentacle: a drooping chain of tapering segments from p0 (outward a little, then down, a slow S)
  function tentacle(B, p0, out, L, r0, m, ph, n) { let p = p0; const N = n || 4;
    for (let s = 0; s < N; s++) { const f0 = s / N, f1 = (s + 1) / N, d = vnrm(vadd(vmul(out, 0.55 * (1 - f1) + 0.12 * Math.sin(ph + f1 * 4)), [0.16 * Math.sin(ph * 1.7 + f1 * 5), 0.16 * Math.cos(ph + f1 * 3), -1])), q = vadd(p, vmul(d, L / N));
      C3.horn(B, p, q, r0 * (1 - 0.75 * f0) + 0.012, r0 * (1 - 0.75 * f1) + 0.01, m, { seg: 5, nu: 1, e0: f0 }); p = q; } }
  function organMesh(C, kind) { const B = GLM.builder(C.q), q = C.q, n1 = Math.round(8 * q) + 3, n2 = Math.round(12 * q) + 3, TN = Math.round(9 * q) + 3;
    if (kind === 0) { ellS(B, [0, 0, 0.3], [0.85, 0.85, 0.8], MAT.ORGAN + 0.1, n1, n2, 0);   // a lotus jelly: a hot core in two wreaths of lobes, oral arms and a fringe of tentacles under the bell
      for (let w = 0; w < 2; w++) for (let i = 0; i < (w ? 6 : 9); i++) { const a = i / (w ? 6 : 9) * TAU + w * 0.5, up = w ? 0.7 : 0.15, d = [Math.cos(a) * Math.cos(up), Math.sin(a) * Math.cos(up), Math.sin(up)], Lr = w ? 1.1 : 1.6; B.push(d, vnrm(vcross([0, 0, 1], d)), vcross(d, vnrm(vcross([0, 0, 1], d))), vmul(d, 0.5 + Lr * 0.5)); ellS(B, [0, 0, 0], [Lr * 0.6, 0.55, 0.18], MAT.ORGAN, n1, n2, 0); B.pop(); }
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; tentacle(B, [Math.cos(a) * 0.4, Math.sin(a) * 0.4, -0.5], [Math.cos(a), Math.sin(a), 0], 4.2, 0.26, MAT.ORGAN, i * 1.7, 5); }
      for (let i = 0; i < TN; i++) { const a = i / TN * TAU; tentacle(B, [Math.cos(a) * 2.05, Math.sin(a) * 2.05, -0.55], [Math.cos(a), Math.sin(a), 0], 3.4 + 1.4 * K.hash(i * 2.3), 0.07, MAT.ORGAN + 0.6, i * 2.1, 4); } }
    else if (kind === 1) { B.surf((u, v) => { const x = (u - 0.5) * 4.6, r = 1.25 * Math.pow(Math.sin(PI * u), 0.6) * (1 + 0.13 * Math.abs(Math.sin(u * PI * 8))) + 0.02, ph = v * TAU; return [x, r * Math.cos(ph), r * Math.sin(ph)]; }, Math.round(34 * q) + 4, n2 + 2, () => MAT.ORGAN, { e: u => u, a: (u, v) => v });   // a ribbed cocoon, trailing
      ellS(B, [0, 0, 0], [1.5, 0.6, 0.6], MAT.ORGAN + 0.1, n1, n2, 0);
      for (let i = 0; i < TN; i++) { const x = (i / (TN - 1) - 0.5) * 4.2, a = i * 2.4; tentacle(B, [x, Math.cos(a) * 0.9, -0.9], [0.2 * Math.sign(x), Math.cos(a) * 0.4, 0], 3.0 + 1.6 * K.hash(i * 5.1), 0.08, MAT.ORGAN + 0.6, i * 1.3, 4); } }
    else { const P = [[0, 0, 0, 1.0], [1.1, 0.3, 0.2, 0.78], [-1.0, 0.5, 0.1, 0.8], [0.2, -1.1, 0.3, 0.72], [-0.3, 1.0, -0.4, 0.7], [0.5, 0.5, 1.0, 0.66], [-0.6, -0.5, 0.95, 0.62], [0.3, -0.3, -1.05, 0.68], [-0.9, -0.4, -0.7, 0.55]]; P.forEach((p, i) => ellS(B, [p[0], p[1], p[2]], [p[3], p[3], p[3]], MAT.ORGAN + (i ? 0 : 0.1), n1, n2, 0));   // a cluster of bubbles
      for (let i = 0; i < TN; i++) { const a = i / TN * TAU; tentacle(B, [Math.cos(a) * 1.9, Math.sin(a) * 1.9, -0.9], [Math.cos(a), Math.sin(a), 0], 2.6 + 1.6 * K.hash(i * 3.7), 0.07, MAT.ORGAN + 0.6, i * 1.9, 4); } }
    return B.done(); }
  // its bell: a translucent frilled dome over the organ (its own group, drawn see-through); edge 0 the crown .. 1 the frilled margin
  function bellMesh(C, kind) { const B = GLM.builder(C.q), q = C.q, el = kind === 1 ? [3.0, 1.7, 1.5] : kind === 2 ? [2.35, 2.35, 1.9] : [2.3, 2.3, 1.75], th1 = 1.72, nf = kind === 1 ? 14 : 18;
    B.surf((u, v) => { const th = u * th1, ph = v * TAU, fr = 1 + 0.07 * Math.sin(ph * nf) * Math.pow(u, 4), s = Math.sin(th) * fr; return [el[0] * s * Math.cos(ph), el[1] * s * Math.sin(ph), el[2] * Math.cos(th) * (1 - 0.1 * Math.pow(u, 3)) + 0.25 - 0.18 * Math.pow(u, 6) * Math.sin(ph * nf)]; }, Math.round(12 * q) + 3, Math.round(40 * q) + 6, () => MAT.ORGAN + 0.5, { e: u => u, a: (u, v) => v });
    return B.done(); }
  function heartHalf(C, sg) { const B = GLM.builder(C.q), q = C.q; B.surf((u, v) => { const th = u * PI, ph = lerp(-PI / 2, PI / 2, v), s = Math.sin(th), lob = 1 + 0.07 * Math.cos(th * 5) * s; return [sg * 1.45 * s * Math.cos(ph) * lob, 1.3 * s * Math.sin(ph) * lob, 1.65 * Math.cos(th) * (1 - 0.12 * (1 - Math.cos(th)))]; }, Math.round(16 * q) + 4, Math.round(12 * q) + 3, () => MAT.ORGAN + 0.2, { e: u => u, a: (u, v) => v, flip: sg < 0 });
    B.surf((u, v) => { const r = u, ph = v * TAU; return [0, 1.3 * r * Math.cos(ph), 1.6 * r * Math.sin(ph) - 0.1 * r]; }, 3, Math.round(16 * q) + 4, () => MAT.ORGAN + 0.1, { e: u => u, a: (u, v) => v });   // (its cut face: the bright inside)
    return B.done(); }
  function cageMesh(C) { const B = GLM.builder(C.q), q = C.q; tor2(B, 2.25, 0.13, MAT.GOLD + 0.2, Math.round(36 * q), 5, 0);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, d = [Math.cos(a), Math.sin(a), 0]; B.surf((u, v) => { const t = u * PI / 2, c = vadd(vmul(d, 2.25 * Math.cos(t)), [0, 0, 2.9 * Math.sin(t)]), ph = v * TAU, n1 = vadd(vmul(d, Math.cos(t)), [0, 0, Math.sin(t)]), n2 = [-d[1], d[0], 0]; return vadd(c, vadd(vmul(n1, 0.09 * Math.cos(ph)), vmul(n2, 0.09 * Math.sin(ph)))); }, Math.round(10 * q) + 2, 5, () => MAT.GOLD + 0.2, { e: u => u, a: (u, v) => v });
      B.sph(vmul(d, 2.25), 0.24, MAT.GOLD + 0.1, 6); C3.horn(B, vmul(d, 2.3), vadd(vmul(d, 2.75), [0, 0, -0.9]), 0.12, 0.015, MAT.GOLD + 0.1, { seg: 5, nu: 2 }); }
    B.sph([0, 0, 2.95], 0.36, MAT.GOLD + 0.2, 8); C3.horn(B, [0, 0, -1.7], [0, 0, -2.9], 0.14, 0.012, MAT.GOLD + 0.1, { seg: 5, nu: 2 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; tentacle(B, [Math.cos(a) * 1.0, Math.sin(a) * 0.9, -1.3], [Math.cos(a), Math.sin(a), 0], 1.9 + 0.6 * K.hash(i * 4.1), 0.07, MAT.ORGAN + 0.6, i * 1.4, 3); }   // (the heart's own short fringe)
    return B.done(); }
  function jointMesh(C) { const B = GLM.builder(C.q), q = C.q; ellS(B, [0, 0, 0], [1, 1, 1], MAT.GOLD + 0.2, Math.round(8 * q) + 3, Math.round(12 * q) + 3, 0); B.torX([0.0, 0, 0], 1.02, 0.14, MAT.GOLD + 0.1, { seg: Math.round(20 * q), rseg: 5 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.sph([0.0, Math.cos(a) * 1.02, Math.sin(a) * 1.02], 0.17, MAT.GOLD + 0.1, 5); } return B.done(); }
  function discMesh(C, m) { const B = GLM.builder(C.q); B.surf((u, v) => { const ph = v * TAU; return [0.06 * (1 - u * u), u * Math.cos(ph), u * Math.sin(ph)]; }, 5, Math.round(40 * C.q), () => m, { e: u => u, a: (u, v) => v }); return B.done(); }
  /* the limbs' profile (u 0 at its root .. 1 at the needle's point): tiers under brass collars, then the needle and its two knobs */
  const COLL = [0.06, 0.19, 0.33, 0.47, 0.6];
  const limbR = u => { let r = 1.2 * Math.pow(1 - u, 1.3) + 0.045; for (const c of COLL) { const d = (u - c) / 0.013; r *= 1 + 0.3 * Math.exp(-d * d); if (u > c) r *= 1 - 0.07 * Math.exp(-(u - c) / 0.03); } for (const c of [0.72, 0.83]) { const d = (u - c) / 0.012; r += 0.07 * Math.exp(-d * d); } return r * (u > 0.985 ? (1 - u) / 0.015 : 1); };
  const NL = 12, NTB = NL + 3;   // (the body's tubes: twelve spires and three organ cords; the near tubes: the threading limb, the limb out of the partner gate, the heart's cord)
  const tubesB = C => C3.patches(NTB, C.tu, C.tv, (k, i, j) => [k < NL ? MAT.LIMB : MAT.LIMB + 0.1, i / C.tu, j / C.tv]);
  const tubesN = C => C3.patches(5, C.tu, C.tv, (k, i, j) => [k < 2 || k === 3 ? MAT.LIMB : MAT.LIMB + 0.2, i / C.tu, j / C.tv]);   /* v486 ZO: + the stab needle (3) and the lash's whip (4) */
  const armsMesh = C => C3.patches(2, C.au, C.av, (k, i, j) => [MAT.IVORY + 0.4, i / C.au, j / C.av * 0.98 + 2 * k]);
  const shellMesh = C => C3.patches(12, C.pu, C.pv, (k, i, j) => [k < 6 ? MAT.EGG : MAT.EGG + 0.1, j / C.pv, i / C.pu * 0.98 + 2 * (k % 6)]);
  /* a swept tube written straight into patch k (no garbage): a Catmull-Rom curve through K0; rad(u) its radius; wide / flat: an oval section (a blade); returns the curve's points (reused: read at once) */
  const TC = new Float32Array(3 * 80), TF = new Float32Array(6 * 80);
  function tubeW(M, k, K0, rad, wide, flat, ref) { const nu = M.pu, nv = M.pv, n1 = nu + 1, m = K0.length - 1, P = M.pos, N = M.nrm, b = k * M.per * 3; wide = wide || 1; flat = flat || 1;
    for (let i = 0; i <= nu; i++) { const f = i / nu * m, q = Math.min(m - 1, Math.floor(f)), t = f - q, p0 = K0[Math.max(0, q - 1)], p1 = K0[q], p2 = K0[q + 1], p3 = K0[Math.min(m, q + 2)], t2 = t * t, t3 = t2 * t;
      for (let a = 0; a < 3; a++) TC[i * 3 + a] = 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3); }
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i <= nu; i++) { const ia = Math.min(nu, i + 1) * 3, ib = Math.max(0, i - 1) * 3; let tx = TC[ia] - TC[ib], ty = TC[ia + 1] - TC[ib + 1], tz = TC[ia + 2] - TC[ib + 2]; const tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      if (i === 0) { const r = ref || (Math.abs(tz) > 0.9 ? [1, 0, 0] : [0, 0, 1]); nx = ty * r[2] - tz * r[1]; ny = tz * r[0] - tx * r[2]; nz = tx * r[1] - ty * r[0]; } else { const d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d; }
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl; const o = i * 6; TF[o] = nx; TF[o + 1] = ny; TF[o + 2] = nz; TF[o + 3] = ty * nz - tz * ny; TF[o + 4] = tz * nx - tx * nz; TF[o + 5] = tx * ny - ty * nx; }
    for (let j = 0; j <= nv; j++) { const th = j / nv * TAU, ct = Math.cos(th), st = Math.sin(th);
      for (let i = 0; i <= nu; i++) { const r = rad(i / nu), o = b + (j * n1 + i) * 3, f = i * 6, c = i * 3, a1 = ct * r * wide, a2 = st * r * flat;
        P[o] = TC[c] + TF[f] * a1 + TF[f + 3] * a2; P[o + 1] = TC[c + 1] + TF[f + 1] * a1 + TF[f + 4] * a2; P[o + 2] = TC[c + 2] + TF[f + 2] * a1 + TF[f + 5] * a2;
        const b1 = ct * flat, b2 = st * wide; let ux = TF[f] * b1 + TF[f + 3] * b2, uy = TF[f + 1] * b1 + TF[f + 4] * b2, uz = TF[f + 2] * b1 + TF[f + 5] * b2; const l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; N[o] = ux / l; N[o + 1] = uy / l; N[o + 2] = uz / l; } }
    return TC; }
  const tcAt = (M, u) => { const i = Math.max(0, Math.min(M.pu, Math.round(u * M.pu))) * 3; return [TC[i], TC[i + 1], TC[i + 2]]; };
  const SLB = {}, SLN = {}, SLJ = {};
  function set(L) { if (SETS[L] && G.MESH && G.MESH['grpB' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], out = {};
    out['shell' + L] = shellMesh(C); out['core' + L] = coreMesh(C); out['wld' + L] = worldsMesh(C); out['rib' + L] = ribMesh(C); out['tubB' + L] = tubesB(C); out['tubN' + L] = tubesN(C); out['arms' + L] = armsMesh(C);
    const ring = ringMesh(C), joint = jointMesh(C), disc = discMesh(C, MAT.ORGAN + 0.3), pup = discMesh(C, MAT.ORGAN + 0.4), LB = [], LN = [], LJ = []; let nb = 0, nn = 0, nj = 0;
    const addB = (nm, mesh) => { SLB[nm] = nb++; LB.push(mesh); }, addN = (nm, mesh) => { SLN[nm] = nn++; LN.push(mesh); }, addJ = (nm, mesh) => { SLJ[nm] = nj++; LJ.push(mesh); };
    for (let i = 0; i < 3; i++) { addB('ring' + i, ring); addB('org' + i, organMesh(C, i)); addB('disc' + i, disc); addB('pup' + i, pup); addJ('bell' + i, bellMesh(C, i)); }
    addN('hL', heartHalf(C, -1)); addN('hR', heartHalf(C, 1)); addN('cage', cageMesh(C)); for (let i = 0; i < 4; i++) addN('j' + i, joint);
    out['grpB' + L] = S3.group(LB); out['grpN' + L] = S3.group(LN); out['grpJ' + L] = S3.group(LJ); G.MESH = G.MESH || {}; Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0, key: '' }; return SETS[L]; }

  /* ---------- the two views ----------
     The body's layer maps its own tiles (relative to the boss's point, as the near parts) to the screen with its own scale and anchor:
     trueK 1 = his true place and size (the reveal's and the flower's wide views); trueK 0 = the sky's backdrop for the play camera (SKYK
     of the fight's scale, the egg's middle SKYA tiles above the boss's point on the screen). Both ends are posed alike. */
  const layOf = (P, X, Y, T) => RIG().layOf(P, X, Y, T);   // (the fight's: the plain 2D painter uses the same two views)

  /* v486 ZO: the direct attacks' near parts (the fight's scale, tiles relative to the boss's point, z up): THE STAB NEEDLE, the spire that left
     the sky (its root where that spire hangs on the screen) reaching down onto its mark: raised while it aims, plunged as it stabs, a gold glow at
     its point while the mark is told; THE WHIP, the heart's cord: rearing back over the heart while it winds, then whipping out along the lash's
     line onto the floor and falling back */
  function nearDirect(P, TN, HT, roots, toN, NH, Zs) { Zs = Zs || 1; const S = P.stab;
    if (S && S.k > 0.01 && roots[S.limb]) { const e = sm(S.k), r0 = toN(roots[S.limb], 8), tp = S.p, tip = lerp3(vadd(r0, [0, -0.5, -1.5]), tp, e), k1 = vadd(lerp3(r0, tip, 0.34), [0, 0.3, 1.6 * e]), k2 = vadd(lerp3(r0, tip, 0.7), [0, 0.2, 0.9 * e]);
      tubeW(TN, 3, [r0, k1, k2, tip], u => limbR(u * 0.92) * 0.85 * Zs); if (S.glow > 0.02) NH.push([tip, 1.9 * Zs, COL.GOLD_HI, 0.5 * S.glow], [[tp[0], tp[1], 0.05], 1.6, COL.GOLD_HI, 0.3 * S.glow]); } else C3.phide(TN, 3);
    const L = P.lash; if (L && (L.whip > 0.01 || L.wind > 0.02)) { const d0 = Math.cos(L.a), d1 = Math.sin(L.a), b = vadd(HT, [0, 0, -1.3 * Zs]), w = L.whip, wd = L.wind;
      if (w > 0.01) { const Ln = L.len * w, ex = [L.o[0] + d0 * Ln, L.o[1] + d1 * Ln, 0.25], sw = 1.4 * (1 - w) * Zs; tubeW(TN, 4, [b, vadd(lerp3(b, ex, 0.3), [-d1 * sw, d0 * sw, 1.2]), vadd(lerp3(b, ex, 0.65), [d1 * sw * 0.6, -d0 * sw * 0.6, 0.7]), ex], u => lerp(0.27, 0.07, u) * Zs); NH.push([ex, 1.8 * Zs, COL.MINT_HI, 0.45 * w]); }
      else { const q = wd * Zs; tubeW(TN, 4, [b, vadd(b, [-d0 * 0.8 * q, -d1 * 0.8 * q, 1.3 * q]), vadd(b, [-d0 * 1.7 * q, -d1 * 1.7 * q, 2.9 * q]), vadd(b, [-d0 * 1.0 * q, -d1 * 1.0 * q, 4.2 * q + 0.05])], u => lerp(0.26, 0.08, u) * Zs); }
      NH.push([HT, 3.2 * Zs, COL.MINT_HI, 0.3 * Math.max(wd, w)]); } else C3.phide(TN, 4); }
  /* ---------- posing from the fight's state ---------- */
  const STN = [[-16.5, 9.5, -9], [17, 11, -18], [15, 7.5, 15]], RNRM = [vnrm([-0.35, 0.2, 0.9]), vnrm([0.3, 0.12, 0.94]), vnrm([0.24, 0.46, 0.85])], ANCH = [[0.42, 2.7], [0.3, 0.75], [0.7, 1.0]];
  const SKY = [[-10.5, -9, 17], [0, -13, 25], [10.5, -9, 17]], KLIMB = [];
  const WK = ['cinder', 'tide', 'prism', 'seed'];
  const frameOf = n => { const x = vnrm(vcross(Math.abs(n[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1], n)), y = vcross(n, x); return M3(x, y, n); };
  function pose(FX, m, o, X, Y0, T) { const R0 = RIG(), L = MN.lod(); set(L); const ME = G.MESH, ST = SETS[L], started = FX.S && FX.S.started, M = started ? FX.mem : R0.demoMem(FX, m), P = R0.poseOf(FX, M);
    const Zs = R0.SZ || 1 /* v489 ZO: his size (0.7): every near part's thickness and size */, cA = P.calm ? 0.25 : 1, fl = P.calm ? 0 : 1 /* v489 ZO: his life's amplitude; no flutter under reduced motion */, kick = P.kick || 0;
    const BI = [], BH = [], BO = [], NI = [], NH = [], NO = [], t = P.t, lowF = C3.lowFx(), still = lowF ? 0.35 : 1, dim = P.dim, lit = 1 - dim, ins = P.inside, fl2 = o.flash ? 1 : 0;
    const LB = layOf(P, X, Y0, T), toN = (p, zN) => { const sx = LB.X + p[0] * LB.T, sy = LB.Y + (p[1] - p[2]) * LB.T; return [(sx - X) / T, (sy - Y0) / T + zN, zN]; };
    // the body's frame: the egg's centre over the point beyond the north edge; it breathes, and for a moment mirrors the pet's idle bob
    const br = P.breath, sB = 1 + 0.012 * br * still, bob = (0.35 * Math.sin(t * 0.5) * still + 0.9 * P.bob) * (1 - dim), EC = [0, R0.EGG.y, R0.EGG.z + bob - 2.5 * dim - 9 * P.flower], roll = 0.03 * P.bob + 0.01 * Math.sin(t * 0.31) * still;
    const cr = Math.cos(roll), sr = Math.sin(roll), Rb = M3([cr, 0, sr], [0, 1, 0], [-sr, 0, cr]), Wb = p => [EC[0] + (Rb.x[0] * p[0] + Rb.y[0] * p[1] + Rb.z[0] * p[2]) * sB, EC[1] + (Rb.x[1] * p[0] + Rb.y[1] * p[1] + Rb.z[1] * p[2]) * sB, EC[2] + (Rb.x[2] * p[0] + Rb.y[2] * p[1] + Rb.z[2] * p[2]) * sB];
    const bodyA = 1 - sm((ins - 0.25) / 0.6), sc3 = [sB, sB, sB];
    // the shell: rewritten only when the cavity or the bloom has moved
    { const bloom = P.bloom + 0.9 * ins, AN = { t, A: cA * (1 - dim) * (1 - P.flower), F: fl * (1 - dim) * (1 - P.flower) * (lowF ? 0.5 : 1), kick: kick * cA }, key = Math.round(P.split * 250) + '|' + Math.round(bloom * 250) + '|' + (AN.A > 0.01 || AN.kick > 0.01 ? Math.round(t * (lowF ? 12 : 30)) : 0) /* v489 ZO: rewritten at 30 Hz (12 with fewer effects) while it lives */, SH = ME['shell' + L]; if (ST.key !== key || !SH.gl) { ST.key = key; shellWrite(SH, P.split, bloom, AN); }
      if (bodyA > 0.01) { const sI = (1 + 1.6 * sm(ins / 0.8)) * (1 - 0.34 * P.flower); BI.push({ mesh: SH, R: Rb, o: EC, sc: [sB * sI, sB * sI, sB * sI], al: bodyA, glow: (0.5 + 0.5 * P.charge + 0.3 * br) * lit, glow2: fl2 * 0.3, fx: dim, wear: 0.3, outline: false });
        BI.push({ mesh: ME['core' + L], R: Rb, o: EC, sc: [sB * sI, sB * sI, sB * sI], al: bodyA, glow: (0.6 + 0.6 * P.charge + 0.25 * br) * lit, spill: P.scarBits, glow2: fl2 * 0.3, fx: dim, wear: P.scarNew, outline: false });
        if (P.worlds > 0.02) { const wa = Math.min(1, P.worlds) * bodyA; let kit = false;
          // the four tiny worlds: the world kit's own models (XP's through CATH_FEED.worldParts) turning in the cavity; this file's plain four when the kit is not there
          try { const FE = typeof CATH_FEED !== 'undefined' ? CATH_FEED : null; if (FE && FE.worldParts && !(typeof window !== 'undefined' && window.__XO_WORLDS === 0)) { const add = [];
              for (let k = 0; k < 4; k++) { const a = t * 0.45 * still + k * PI / 2 + 0.6, ctr = Wb([Math.cos(a) * 4.4, Math.sin(a) * 4.4, 4.5 + (k % 2) * 1.2]), rw = 1.35, ps = FE.worldParts(WK[k], { glow: P.over === k ? 1 + P.overK : 1, dim, t: t * still }); if (!ps || !ps.length) { add.length = 0; break; }
                for (const q of ps) { const qs = (q.s == null ? 1 : q.s) * rw, qo = q.o || [0, 0, 0]; add.push({ mesh: q.mesh, R: q.R, o: [ctr[0] + qo[0] * rw, ctr[1] + qo[1] * rw, ctr[2] + qo[2] * rw], sc: [qs, qs, qs], al: wa, glow: q.glow == null ? 1 : q.glow, fx: q.fx == null ? dim : Math.max(q.fx, dim), kind: q.kind || 0, wear: 0.5, outline: false }); } }
              if (add.length) { for (const q of add) BI.push(q); kit = true; } } } catch (e) { kit = false; }
          if (!kit) { const a = t * 0.45, c = Math.cos(a), s = Math.sin(a), Rw = K.mm(Rb, M3([c, s, 0], [-s, c, 0], [0, 0, 1])); BI.push({ mesh: ME['wld' + L], R: Rw, o: EC, sc: sc3, al: wa, glow: P.overK, spill: P.over + 1, fx: dim, outline: false }); } } }
      BO.push([EC[0], EC[1], EC[2] + 7, 9.6], [EC[0], EC[1], EC[2] - 8, 8.6]); }
    // the six ribs: folded round the egg; spread wide before the entrance; a broken crown in phase 3; an open flower in death (they breathe with him)
    const RIBM = []; for (let k = 0; k < 6; k++) { const az = RIBA[k] + 0.03 * Math.sin(t * 0.41 + k * 2.1) * cA * (1 - P.flower) /* v489 ZO: a slow twist */, front = k < 2, back = k > 3, sp = (1 - P.fold) * (0.5 + 0.08 * (k % 3)) + 0.022 * br * still * (1 - P.flower) + (0.1 * Math.sin(t * 0.62 + k * 1.37) + 0.03 * Math.sin(t * 2.3 + k * 0.7) * fl + 0.06) * cA * (1 - P.flower) * (1 - dim) + 0.14 * kick * cA /* v489 ZO: the ribs sway open and shut out of step, wider on a kick */ + ins * (0.34 + 0.22 * K.hash(k * 7.7)) + P.flower * (front ? 1.12 : back ? 1.62 : 1.55) * (1 + 0.06 * K.hash(k * 3.3)),   /* (the flower: folded out and down round the bud) */
        off = (1 - P.fold) * (9 + 2 * (k % 2)) + ins * 5 + P.flower * 4, dz = -(1 - P.fold) * 3 + ins * (6 - 9 * K.hash(k * 5.1 + 2)) - P.flower * (front ? 6 : 10), ca = Math.cos(az), sa = Math.sin(az), cs = Math.cos(sp), ss = Math.sin(sp);
      const R = K.mm(Rb, M3([ca * cs, sa * cs, -ss], [-sa, ca, 0], [ca * ss, sa * ss, cs])), H = RIB_HINGE, hw = [R.x[0] * H[0] + R.z[0] * H[2], R.x[1] * H[0] + R.z[1] * H[2], R.x[2] * H[0] + R.z[2] * H[2]], h0 = Wb([ca * (H[0] + off), sa * (H[0] + off), H[2] + dz]), ob = [h0[0] - hw[0] * sB, h0[1] - hw[1] * sB, h0[2] - hw[2] * sB];
      RIBM.push({ R, o: ob }); BI.push({ mesh: ME['rib' + L], R, o: ob, sc: sc3, glow: (0.55 + 0.35 * br + 0.5 * P.charge + 0.35 * (P.windK || 0) /* v486 ZO: a direct attack's wind-up */) * lit, glow2: fl2 * 0.25, spill: k, fx: dim, wear: 0.2 + 0.13 * k, outline: false }); }
    const ribPt = (k, p) => { const Q = RIBM[k], R = Q.R; return [Q.o[0] + (R.x[0] * p[0] + R.y[0] * p[1] + R.z[0] * p[2]) * sB, Q.o[1] + (R.x[1] * p[0] + R.y[1] * p[1] + R.z[1] * p[2]) * sB, Q.o[2] + (R.x[2] * p[0] + R.y[2] * p[1] + R.z[2] * p[2]) * sB]; };
    const GB = ME['grpB' + L], GN = ME['grpN' + L], GJ = ME['grpJ' + L], putB = (nm, R, p, s3) => S3.gput(GB, SLB[nm], R, p, s3), hideB = nm => S3.ghide(GB, SLB[nm]), putN = (nm, R, p, s3) => S3.gput(GN, SLN[nm], R, p, s3), I3 = K.I3();
    // the rings and their organs (phase 3: up into the sky, the organs spread into watchful discs); thin cords of darkness to the shell
    const TB = ME['tubB' + L], TN = ME['tubN' + L], RC = [];
    for (let i = 0; i < 3; i++) { const dk = still * (1 + 0.8 * cA) /* v489 ZO: they drift further */, dr = [Math.sin(t * 0.21 + i * 2) * 1.2 * dk, Math.cos(t * 0.17 + i) * 0.8 * dk, Math.sin(t * 0.26 + i * 4) * 0.9 * dk], c0 = Wb(vadd(STN[i], dr)), c = lerp3(c0, vadd(SKY[i], [0, 0, 0.6 * Math.sin(t * 0.4 + i * 2) * still]), sm(ins)), nn = vnrm(vadd(lerp3(RNRM[i], [0, 0.7071, 0.7071], sm(ins)), [0.16 * Math.sin(t * 0.37 + i * 1.3) * cA, 0.12 * Math.cos(t * 0.29 + i * 2.2) * cA, 0] /* v489 ZO: and tilt */)), Fr = frameOf(nn);
      const sp = t * (i % 2 ? -0.22 : 0.27) * still, cs = Math.cos(sp), sn = Math.sin(sp), Rr = K.mm(Fr, M3([cs, sn, 0], [-sn, cs, 0], [0, 0, 1])), rs = 1 + 0.2 * sm(ins); putB('ring' + i, Rr, c, [rs, rs, rs]); RC.push(c);
      const os = (1 + (0.05 + 0.04 * cA) * Math.sin(t * 1.1 + i * 2.1) * still) * (1 - sm(ins / 0.7)) * (1 - 0.25 * dim) * (1 + 0.2 * (P.moteK || 0) * (0.7 + 0.3 * Math.sin(t * 9 + i * 2) * still)) /* v486 ZO: the organs flare as they shed motes */, so = t * 0.5 * still + i, Ro = K.mm(Fr, M3([Math.cos(so), Math.sin(so), 0], [-Math.sin(so), Math.cos(so), 0], [0, 0, 1])), pulse = 1 + (0.06 + 0.07 * cA) * Math.sin(t * 1.6 + i * 2) * still;   /* v489 ZO: the jellies pulse more */
      if (os > 0.02) { putB('org' + i, Ro, c, [os * 1.55, os * 1.55, os * 1.55]); S3.gput(GJ, SLJ['bell' + i], Ro, c, [os * 1.55 * pulse, os * 1.55 * pulse, os * 1.55 * (2 - pulse)]); } else { hideB('org' + i); S3.ghide(GJ, SLJ['bell' + i]); }
      const ds = 6.4 * sm((ins - 0.3) / 0.7) * (1 - 0.18 * P.discDim); if (ds > 0.05) { const Rd = M3(nn, Fr.x, Fr.y), lk = P.look; putB('disc' + i, Rd, c, [1, ds, ds]); putB('pup' + i, Rd, vadd(vadd(c, vmul(nn, 0.12)), vadd(vmul(Fr.x, lk[0] * ds * 0.28), vmul(Fr.y, -lk[1] * ds * 0.2))), [1, ds * 0.34, ds * 0.34]); } else { hideB('disc' + i); hideB('pup' + i); }
      BO.push([c[0], c[1], c[2], 2.2 * (1 - sm(ins))]); const ok = (0.5 + 0.25 * Math.sin(t * 1.1 + i * 2.1) * still + 0.5 * P.charge + 1.1 * (P.moteK || 0)) * lit; const dd = 1 - 0.65 * P.discDim * sm(ins); BH.push([c, 5.4 + 3 * sm(ins), COL.MINT, 0.3 * ok * dd], [c, 2.0 + 3 * sm(ins), COL.MINT_HI, 0.26 * ok * dd]);
      // its cord: from the ring's rim nearest the egg to its place on the shell, sagging
      if (bodyA > 0.3) { const an = Wb([eggR(ANCH[i][0]) * Math.cos(ANCH[i][1]) * 0.97, eggR(ANCH[i][0]) * Math.sin(ANCH[i][1]) * 0.97, eggZ(ANCH[i][0])]), d = vnrm(vsub(an, c)), dp = vnrm(vsub(d, vmul(nn, vdot(d, nn)))), a0 = vadd(c, vmul(dp, 6.6)), md = vadd(lerp3(a0, an, 0.5), [0.9 * Math.sin(t * 0.5 + i * 1.7) * cA, 1.2, -2.6 + 0.7 * Math.sin(t * 0.71 + i * 2) * cA]);   /* v489 ZO: the cords swing */ tubeW(TB, NL + i, [a0, lerp3(a0, md, 0.6), md, lerp3(md, an, 0.6), an], () => 0.17); } else C3.phide(TB, NL + i); }
    // the twelve limbs: inverted spires hanging from under the bowl, swaying; one folds away and rethreads; the one that threads a gate leaves the sky for the floor
    const TH = P.thread, sway = (0.55 + 0.55 * cA + 0.9 * P.sway + 0.8 * kick * cA) * still * (1 - dim), roots = [];   /* v489 ZO: the spires sway more, and on a kick */
    for (let i = 0; i < NL; i++) { const KL = KLIMB[i] || (KLIMB[i] = { a: i * PI / 6 + PI / 12, in: i % 2 === 0, h: K.hash(i * 3.7 + 1) }), a = KL.a, ca = Math.cos(a), sa = Math.sin(a), tt = KL.in ? 0.03 : 0.085, rr = eggR(tt) * (KL.in ? 0.5 : 0.82), root = Wb([ca * rr, sa * rr, eggZ(tt) + 0.5]); roots.push(root);
      const thr = Math.max(TH && TH.limb === i ? sm(TH.k) : 0, P.stab && P.stab.limb === i ? sm(P.stab.k) : 0);   /* v486 ZO: the spire that comes down as the stab needle folds away here */
      let Lg = (17.5 + 4.5 * Math.max(0, sa) + 2.4 * KL.h + (KL.in ? 2.4 : 0)) * (1 - 0.72 * (i === P.reIdx ? P.reK : 0)) * (1 - 0.82 * sm(ins)) * (1 - 0.25 * dim) * (1 - 0.94 * thr) * lerp(0.68, 1, P.trueK) * (1 - 0.45 * P.flower);   /* (the flower curls them up; shorter in the sky's view: they end about the heart's level, not over the play) */ const spl = ((KL.in ? 0.16 : 0.52) + 0.1 * P.sway + 0.5 * sm(ins)) * lerp(1.6, 1, P.trueK), dir = vnrm([ca * spl * 1.45, sa * spl * 0.8 + 0.1, -1]);
      const sw = [Math.sin(t * 0.6 + i * 1.7) * sway, Math.cos(t * 0.5 + i * 2.3) * sway * 0.7, 0], tip = vadd(vadd(root, vmul(dir, Lg)), sw), k1 = vadd(vadd(root, vmul(dir, Lg * 0.33)), vmul(sw, 0.12)), k2 = vadd(vadd(root, vmul(dir, Lg * 0.66)), vmul(sw, 0.45));
      if (Lg < 0.6 || bodyA < 0.02) { C3.phide(TB, i); continue; }
      const kr = KL.in ? 1.9 : 1.55; tubeW(TB, i, [root, k1, k2, tip], u => limbR(u) * kr); }
    C3.pdone(TB); BI.push({ mesh: TB, glow: (0.55 + 0.3 * br + 0.6 * P.charge + 0.45 * (P.windK || 0)) * lit, glow2: fl2 * 0.3, fx: dim, wear: 0.5, outline: false });
    S3.gdone(GB); BI.push({ mesh: GB, kind: 2, glow: (0.5 + 0.4 * P.beat + 0.5 * P.charge + 0.6 * P.stun) * lit * (1 - 0.7 * P.discDim * sm(ins)), spill: 0, glow2: fl2 * 0.6, fx: Math.max(dim, 0.6 * P.discDim * sm(ins)), wear: 0.5, outline: false });
    S3.gdone(GJ); if (bodyA > 0.05 || ins < 0.7) BI.push({ mesh: GJ, kind: 2, al: 0.62 * (1 - sm(ins / 0.7)) + 0.001, glow: (0.6 + 0.3 * br + 0.5 * P.charge) * lit, fx: dim, wear: 0.5, outline: false });
    // his own light in the sky: the cavity, the rib faces' eyes
    if (bodyA > 0.05 && P.split > 0.05) BH.push([Wb([0, 6, 3]), 9, COL.VIOLET, 0.22 * P.split * lit * bodyA], [Wb([MINI[0], MINI[1] + 3, MINI[2]]), 3.2, COL.GOLD_HI, 0.16 * P.split * lit * bodyA]);
    if (!lowF) for (const k of [2, 3]) for (const s of [0.4, 0.67]) BH.push([ribPt(k, ribP(s, 0.38, 1, 0)), 2.6, COL.MINT, 0.2 * lit * (0.7 + 0.3 * br)]);

    /* ---- the near parts (the fight's own scale; rooted where the body is on the screen) ---- */
    // the two lowered rib arms (the targets at the edge): from the front ribs' shoulders over a raised elbow down to the floor
    { const AM = ME['arms' + L], lw = sm(P.lower);
      for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1, S = toN(ribPt(i, RIB_SH), 6.5), tip0 = P.tips[i], lift = P.armLift[i], rec = P.armHit[i], limp = P.flower, tuck = vadd(S, [sg * 1.4 * Zs, -1.2 * Zs, -2.6 * Zs]);
        const tipG = [tip0[0] + sg * 0.6 * rec * Zs, tip0[1] + (-1.6 * lift + 0.4 * rec + 2.2 * limp) * Zs, 0.02 + (6.2 * lift + 0.12 * Math.sin(t * 0.9 + i * 2) * still * (1 - limp)) * Zs + 0.1 * Math.max(0, Math.sin(t * 1.9 + i * 2.6)) * cA * (1 - limp) * (1 - lift) /* v489 ZO: the tips lift and set, breathing */], tip = lerp3(tuck, tipG, lw);
        // (a rib's curve: bowed outward and a little up, then down onto its tip; it does not hang level)
        const sw = (0.25 + 0.35 * cA) * Math.sin(t * 0.7 + i * 1.9) * still * (1 - limp) * Zs, sx = 0.3 * Math.sin(t * 0.53 + i * 2.4) * cA * Zs /* v489 ZO: the arms sway out of step */, bw = (1 - 0.7 * limp) * lw * Zs, K0 = [S, vadd(lerp3(S, tip, 0.3), [sg * 1.5 * bw + sx, 0.4 * Zs, (1.6 + 0.8 * lift) * bw + sw]), vadd(lerp3(S, tip, 0.66), [sg * 1.4 * bw + sx * 0.7, 0.5 * Zs, (1.5 + 1.2 * lift) * bw + sw]), vadd(lerp3(S, tip, 0.9), [sg * 0.4 * bw, 0.2 * Zs, 0.5 * bw]), tip];
        tubeW(AM, i, K0, u => Zs * (lerp(0.8, 0.12, Math.pow(u, 0.75)) * (1 + 0.14 * Math.exp(-((u - 0.45) / 0.04) * ((u - 0.45) / 0.04)))) * (u > 0.97 ? (1 - u) / 0.03 * 0.9 + 0.1 : 1), 1, 0.5, [0, 0.7071, 0.7071]);   // (its broad face to the camera)
        if ((P.armGlow || [0, 0])[i] > 0.02) NH.push([tip, 2.6 * Zs, COL.GOLD_HI, 0.55 * P.armGlow[i]], [tip, 1.1 * Zs, COL.IVORY, 0.4 * P.armGlow[i]]);   /* v486 ZO: a tip winding up to slam */
        const pe = tcAt(AM, 0.45), ps = tcAt(AM, 0.02); putN('j' + i, I3, ps, [0.62 * Zs, 0.62 * Zs, 0.62 * Zs]); putN('j' + (2 + i), I3, pe, [0.4 * Zs, 0.4 * Zs, 0.4 * Zs]); NO.push([pe[0], pe[1], pe[2], 0.7 * Zs]);
        if (P.wound > 0.03 && i === R0.WOUND_ARM) { const pw = tcAt(AM, 0.7); NH.push([pw, 3.2 * Zs, COL.GOLD_HI, 0.5 * P.wound * (0.75 + 0.25 * Math.sin(t * 7))]); } }
      C3.pdone(AM); NI.push({ mesh: AM, glow: (0.4 + 0.3 * br) * lit, spill: P.wound, glow2: fl2 * 0.6, fx: dim, wear: R0.WOUND_ARM, outline: false }); }
    // the heart on its cord: lowered into reach; it beats; at zero it splits
    const HT0 = lerp3(toN(Wb([0, 2.5, -HZ - 2.5]), 7.5), [0.35 * Math.sin(t * 0.47) * cA * lit * Zs /* v489 ZO: it swings a little on its cord */, 0.2 * Math.sin(t * 0.61 + 1) * cA * lit * Zs, R0.HEARTZ + (0.22 + 0.2 * cA) * Math.sin(t * 1.3) * still * lit * Zs - 1.1 * dim * Zs], sm(P.lower)), hs = P.heartSplit, hb = P.beat;
    // v486 ZO: the heart LOWERED into the arena toward the pet to lash (P.heart), rearing back and up while the cord winds
    const hoff = P.heart || ZERO3, lwd = P.lash ? P.lash.wind : 0, lwk = sm(P.lower), HT = vadd(HT0, [hoff[0] * lwk, (hoff[1] - 0.9 * lwd * Zs) * lwk, (hoff[2] + 1.3 * lwd * Zs) * lwk]);
    { const sz = (1 + (0.07 + 0.07 * cA) * hb) * (1 - 0.1 * dim) * Zs /* v489 ZO: a stronger beat; his size */, a = 0.5 * hs, c = Math.cos(a), s = Math.sin(a);
      putN('hL', M3([c, 0, -s], [0, 1, 0], [s, 0, c]), vadd(HT, [-1.0 * hs * Zs, 0, -0.35 * hs * Zs]), [sz, sz, sz]); putN('hR', M3([c, 0, s], [0, 1, 0], [-s, 0, c]), vadd(HT, [1.0 * hs * Zs, 0, -0.35 * hs * Zs]), [sz, sz, sz]);
      const ca = Math.cos(t * 0.35 * still), sa = Math.sin(t * 0.35 * still), tl = (0.16 + 0.08 * Math.sin(t * 0.8) * cA) * (1 - hs); putN('cage', K.mm(M3([1, 0, 0], [0, Math.cos(tl), Math.sin(tl)], [0, -Math.sin(tl), Math.cos(tl)]), M3([ca, sa, 0], [-sa, ca, 0], [0, 0, 1])), HT, [(1 + 0.25 * hs) * Zs, (1 + 0.25 * hs) * Zs, Zs]);
      NO.push([HT[0], HT[1], HT[2], 1.5 * Zs]); const hk = (0.3 + 0.3 * hb + 0.5 * P.charge + 0.6 * P.stun + hs) * lit; NH.push([HT, (3.4 + hb * 0.8) * Zs, COL.MINT, 0.22 * hk], [HT, 1.3 * Zs, COL.MINT_HI, 0.08 * hk]);
      if (P.crack > 0.02) NH.push([HT, 2.8 * Zs, COL.GOLD_HI, 0.6 * P.crack * (0.75 + 0.25 * Math.sin(t * 6) * still)], [vadd(HT, [0, 0, -0.2 * Zs]), 0.9 * Zs, COL.IVORY, 0.4 * P.crack]); }   /* v487 ZO: the heart's crack lit while it is the beam's target / its window is open */
    // the limb that threads the entry gate: it leaves the sky (its spire there folds away) and comes down to the gate on the floor
    if (TH && TH.k > 0.001 && TH.limb >= 0 && TH.limb < NL) { const e = sm(TH.k), r0 = toN(roots[TH.limb], 8), pin = TH.pin, k1 = vadd(lerp3(r0, pin, 0.3), [0, 0.6, 2.6]), k2 = vadd(lerp3(r0, pin, 0.68), [0, 0.8, 2.4]), tip = lerp3(vadd(r0, [0, -0.5, -1.5]), pin, e);
      tubeW(TN, 0, [r0, lerp3(r0, k1, e), lerp3(r0, k2, e), tip], u => limbR(u * 0.92) * 0.9 * Zs); } else C3.phide(TN, 0);
    // the limb that comes out of the partner gate (the same spire's far half), sweeping
    if (TH && TH.out && TH.out.k > 0.01) { const O = TH.out, e = sm(O.k), d = [Math.cos(O.a), Math.sin(O.a), 0], Lo = O.len * e, g0 = O.p; tubeW(TN, 1, [g0, vadd(vadd(g0, vmul(d, Lo * 0.33)), [0, 0, 1.3]), vadd(vadd(g0, vmul(d, Lo * 0.66)), [0, 0, 1.5]), vadd(vadd(g0, vmul(d, Lo)), [0, 0, 0.35])], u => limbR(0.36 + 0.64 * u) * 2.3 * Zs); } else C3.phide(TN, 1);
    // the heart's cord: from under the bowl down to the heart, hanging toward the party
    { const eb = toN(Wb([0, 1.6, -HZ + 0.6]), 8.5), top = vadd(HT, [0, 0, 2.9 * Zs]), md = vadd(lerp3(eb, top, 0.5), [0.6 * Math.sin(t * 0.43) * cA * Zs /* v489 ZO: the cord swings */, 1.2 * sm(P.lower) * Zs, 0.6 * Zs]); tubeW(TN, 2, [eb, lerp3(eb, md, 0.55), md, vadd(lerp3(md, top, 0.6), [0, 0.4 * Zs, 0.3 * Zs]), top], u => lerp(0.26, 0.15, u) * Zs); }
    nearDirect(P, TN, HT, roots, toN, NH, Zs);   /* v486 ZO: the stab needle, the lash's whip */
    C3.pdone(TN); NI.push({ mesh: TN, glow: (0.55 + 0.3 * br + 0.6 * P.charge + 0.4 * (P.windK || 0)) * lit, glow2: fl2 * 0.3, fx: dim, wear: 0.5, outline: false });
    S3.gdone(GN); NI.push({ mesh: GN, kind: 2, glow: (0.5 + 0.4 * hb + 0.5 * P.charge + 0.6 * P.stun + 0.6 * lwd) * lit, spill: hs, glow2: fl2 * 0.6, fx: dim, wear: 0.5, outline: false });
    INFO.lod = L; return { BI, BH, BO, NI, NH, NO, LB, P, EC, HT, RC, Wb, ribPt, toN }; }

  // one layer: only what reaches the screen is drawn
  function layer(c, R, items, occ, halo, X, Y0, T, glow) { let list = items; const tr = c.getTransform ? c.getTransform() : null;
    if (tr) { const inv = 1 / Math.max(1e-6, Math.hypot(tr.a, tr.b)), vx0 = -tr.e * inv - 8, vy0 = -tr.f * inv - 8, vx1 = vx0 + c.canvas.width * inv + 16, vy1 = vy0 + c.canvas.height * inv + 16;
      list = items.filter(it => { const bs = Y.bsOf(it.mesh); if (!bs) return false; const Rm = it.R, sc = it.sc || ONE3, o = it.o || ZERO3, bx = bs[0][0] * sc[0], by = bs[0][1] * sc[1], bz = bs[0][2] * sc[2], wx = o[0] + (Rm ? Rm.x[0] * bx + Rm.y[0] * by + Rm.z[0] * bz : bx), wy = o[1] + (Rm ? Rm.x[1] * bx + Rm.y[1] * by + Rm.z[1] * bz : by), wz = o[2] + (Rm ? Rm.x[2] * bx + Rm.y[2] * by + Rm.z[2] * bz : bz);
        const rr = bs[1] * Math.max(sc[0], sc[1], sc[2]) * T * 1.42 + 4, sx = X + wx * T, sy = Y0 + (wy - wz) * T; return sx + rr > vx0 && sx - rr < vx1 && sy + rr > vy0 && sy - rr < vy1; }); }
    INFO.items += list.length; if (!list.length) return true;
    let ok = false; try { ok = MN.draw(c, X, Y0, T, list, { light: 'birth', t: R.P.t, flash: 0, occ, outline: 0 }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Orryg: draw', e); }
    if (ok && glow) for (const h of halo) C3.halo(c, X + h[0][0] * T, Y0 + (h[0][1] - h[0][2]) * T, h[1] * T, h[2], h[3]);
    return ok; }
  // the sky behind him (the body's layer only): a pink-violet cloud bank and a faint violet bloom, so the play camera reads him against a sky (feathered: glow sprites)
  function skyBack(c, R, a) { if (!(a > 0.01) || typeof glowSprite !== 'function') return; const L = R.LB, x = L.X, y = L.yE, T = L.T, lit = 1 - R.P.dim; c.save(); c.globalCompositeOperation = 'lighter';
    const B = [[0, 4, 46, '#5A2E6A', 0.5], [-17, 18, 24, COL.PINK, 0.22], [18, 16, 26, COL.PINK, 0.2], [0, 26, 30, '#7C3E74', 0.3], [-8, -16, 22, COL.VIOLET, 0.22], [10, -20, 20, '#6A3A8C', 0.22]];
    for (const [dx, dy, r, col, al] of B) { c.globalAlpha = al * a * (0.55 + 0.45 * lit); blitSized(c, glowSprite(col), x + dx * T - r * T, y + dy * T - r * T, r * T * 2, r * T * 2); }
    c.restore(); }
  /* per frame: the pose is made once (the overlay draws the body first, the boss's own draw the near parts); the studio, with no overlay, draws both from draw */
  let CUR = null;
  function poseFor(c, FX, m, X, Y0, T) { const key = (FX.g && FX.g.t) + '|' + Math.round(X) + '|' + Math.round(Y0) + '|' + T.toFixed(3); if (CUR && CUR.FX === FX && CUR.key === key) return CUR.R;
    const t0 = nowMs(), R = pose(FX, m, { flash: m.flash > 0 }, X, Y0, T); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); CUR = { FX, key, R, body: false }; return R; }
  function drawBody(c, R) { if (CUR) CUR.body = true; const L = R.LB; skyBack(c, R, (1 - R.P.trueK * 0.6) * (1 - 0.6 * sm(R.P.inside))); return layer(c, R, R.BI, R.BO, R.BH, L.X, L.Y, L.T, true); }
  function overlay(c, FX, t, T) { const m = FX.m; if (!m || !gpu()) return false; if (!(FX.S && FX.S.started) || !FX.mem || !FX.mem.P) return false; let R; INFO.items = 0;
    try { R = poseFor(c, FX, m, FX.sx(m.x), FX.sy(m.y) - (m.z || 0) * T * 4, T); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Orryg: pose', e); return false; }
    return drawBody(c, R); }
  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; let R;
    try { R = poseFor(c, FX, m, X, Y0, T); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Orryg: pose', e); return false; }
    if (!CUR.body) { INFO.items = 0; if (!drawBody(c, R)) return false; }
    const ok = layer(c, R, R.NI, R.NO, R.NH, X, Y0, T, true); if (ok) draw.last = R; return ok; }
  function preload(Pp) { if (!Pp || !Pp.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  /* letting go with the stage (as the lands do: the dungeon's dropProps): every buffer of his, the last pose */
  function release() { try { if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]); } catch (e) { /* (nothing held) */ } if (G.MESH) for (const k in G.MESH) delete G.MESH[k]; SETS[0] = SETS[1] = null; CUR = null; draw.last = null; }
  try { if (typeof DunWorld !== 'undefined' && DunWorld.dropProps && !DunWorld.dropProps.__xoRel) { const od = DunWorld.dropProps, f = function () { try { return od.apply(this, arguments); } finally { release(); } }; for (const k in od) f[k] = od[k]; f.__xoRel = 1; DunWorld.dropProps = f; } } catch (e) { /* (no hook: AUR3's own release frees them with the next stage) */ }
  const info = () => MN.info(G, INFO);
  return { G, gpu, draw, overlay, preload, info, release, layOf, MAT, COL, eggR, eggZ, ribP, get last() { return draw.last; }, get kit() { return A; } };
})();
