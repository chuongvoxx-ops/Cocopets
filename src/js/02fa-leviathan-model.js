/* ---------- (v549 LV) Leviathan, The Glacial Sovereign: the Pisces Anima as a real 3D model on GLM ----------
   An original mechanical ice whale after the user's concept sheet (kept out of the repo; the mood only, never its image):
   - the hull: a long armoured body laid over a dark cobalt core, in six articulated sections (head, fore body, mid body, rear body,
     peduncle, flukes) that bend in a vertical wave when it swims (never a sideways snake motion). Every section carries bevelled plates in
     bands: pearl titanium along the back and the flanks, frosted silver between, pearl underneath; throat pleats of ribbed titanium on the
     head and the jaw; the core shows as dark seams between the plates.
   - the head: broad and rounded, a pearl brow, silver cheek plates, glacier-blue crystal shards along the brow, inset cyan sensor eyes in
     lit sockets; an articulated lower jaw on a hinge with a piston each side; rows of icicle baleen hanging from the upper jaw, a lit throat.
   - the spine: titanium vertebrae with crystal fins; cyan conduits between the plate bands; exposed silver ribs over clear crystal windows on
     the mid body showing the machinery inside (gears, pistons, light); recessed impeller turbines on the flanks.
   - the Glacial Reactor on each flank: a gold rim, a runed band, a titanium ring, a lit recess, a faceted ice heart under a clear dome.
   - pectoral fins and horizontal flukes of metal spars, a platinum frame and crystal blades, icicles along the trailing edges.
   - the Glacial Oracle fused into the dorsal cradle: a slender pearl figure, a featureless ivory mask, a crystal crown, delicate arms, a
     halo of snowflake crystals, swaying hair-like conduits and frost ribbons.
   Forms (k 1 base, 2 level 4, 3 level 7). Materials: GLM 600..612 on its ice side (20k5uz RZ-MAT, uWear 1) and 1660..1670 (JORM-MAT): no
   shader of its own. Built once in idle-time slices; posed every frame from the pose P the moves own (20g9). Real-GPU WebGL only
   (window.__LV_GL = 1 / __NG_GL = 1 force it on a software rasteriser for the tests; __LV_GL = 0 turns it off): without it AnimaArt draws
   the cel model (02f2 MODELS.pisces). */
const LEVI_GL = (() => {
  const { sin, cos, max, min, pow, hypot, abs, sign, floor, ceil, sqrt, exp } = Math, PI = Math.PI, TAU = PI * 2, EL = 0.62, SE = sin(EL), CE = cos(EL), DEG = PI / 180;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  const hash = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
  const RH = RAZIEL_GL.H, { gem, bring, latheZ, sweep, mm, mv, rx, ry, rz, axisR } = RH;
  let DQ = 1; const sq = n => Math.ceil(n * DQ);   // (v559 LM: the mesh density the Oracle is being built at)
  const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], MY = [1, 0, 0, 0, -1, 0, 0, 0, 1], WS = 0.1;
  /* the materials (v550 LV: JORM-MAT throughout, the shading Jormungandr's armour, feathers and crystal are drawn with; a fraction .2 / .3
     picks a variant, never .5 or more): pearl armour (.2 underside, .3 engraved; its edge 1 a gold trim), antique gold, platinum (.2 ribbed,
     .3 a lit recess), dark cobalt (.2 machinery with cyan ribs), a conduit of light, an eye, sapphire (.2 the lit nucleus, .3 a clear shell),
     a blade (aux along, edge across; .2 a glowing ice crystal, .3 a slender platinum blade), light, horn (.2 an icicle fang), runes, the throat */
  /* (v557 LM) the pearl, the gold, the silver, the ice and the lit cores now shade in Leviathan's own block (20k5uz LV-MAT 1700..1719): 1700 the
     Oracle's porcelain skin, 1701 pearl-silver armour (.2 engraved snowflakes, .3 underside), 1702 gold (.2 engraved), 1703 ice (.2 a glowing
     core, .3 an icicle), 1704 silk (hair, streamers), 1705 the gown (.3 inside), 1706 a lit core, 1708 silver (.2 ribbed); the conduits, cobalt,
     runes, lights and the throat stay in JORM-MAT */
  const PRL = 1701, PRLU = 1701.3, PRLE = 1701.2, GOLD = 1702, GOLDE = 1702.2, TI = 1708, TIR = 1708.2, TIG = 1662.3, COB = 1663, COBM = 1663.2;
  const CH = 1664, EYE = 1665, SAP = 1666, NUC = 1706, SHELL = 1666.3, BLD = 1667, CRY = 1703, CRYB = 1703.2, SLN = 1667.3, LIT = 1669, HORN = 1670, ICE = 1703.3, RUNE = 1671, RUNES = 1671.2, MOU = 1672;
  const SKIN = 1700, SILK = 1704, GOWN = 1705, GOWNI = 1705.3, ARM = 1709, SATIN = 1710, HRN = 40, HRV = 4;   // (v559 LM2: 1710 the hair's satin ribbons, HRN x HRV quads a strip)   // (v558 LM: 1709 the Oracle's finely engraved armour and mask)
  const PLAT = TI, DK = COB, DKR = COBM, DKG = TIG, IVO = HORN;

  /* ================= the hull ================= */
  /* sections along x (the head at +x): half width, half height, centre height; a rounded cap ahead of NOSE (v550 LV: a heavier head and chest,
     a slimmer tail stock, the whale's silhouette) */
  const XS = [-9.0, -7.6, -6.2, -4.8, -3.4, -2.0, -0.6, 0.8, 2.2, 3.6, 5.0, 6.3, 7.3];
  const WW = [0.22, 0.3, 0.46, 0.76, 1.1, 1.42, 1.66, 1.82, 1.9, 1.92, 1.9, 1.8, 1.62];
  const HH = [0.42, 0.52, 0.72, 1.02, 1.32, 1.6, 1.82, 1.96, 2.04, 2.06, 2.02, 1.88, 1.66];
  const ZZ = [3.7, 3.58, 3.46, 3.34, 3.26, 3.22, 3.2, 3.2, 3.2, 3.22, 3.26, 3.32, 3.38];
  const NOSE = 7.3, TIP = 9.2, TAILX = -9.0;
  const crI = (Y, x) => { const n = XS.length; if (x <= XS[0]) return Y[0]; if (x >= XS[n - 1]) return Y[n - 1]; let i = 0; while (x > XS[i + 1]) i++;
    const u = (x - XS[i]) / (XS[i + 1] - XS[i]), p0 = Y[max(0, i - 1)], p1 = Y[i], p2 = Y[i + 1], p3 = Y[min(n - 1, i + 2)];
    return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u); };
  function prof(x) { let w = crI(WW, x), h = crI(HH, x), zc = crI(ZZ, x); if (x > NOSE) { const u = cl((x - NOSE) / (TIP - NOSE)), q = sqrt(max(0, 1 - u * u)); w *= pow(q, 0.8); h *= pow(q, 0.62); zc += 0.12 * u * u; } return { w, h, zc }; }
  /* a point on the hull at x, angle a about the body's axis (0 its right flank +y, PI/2 its back), a superellipse section (boxy armour) */
  const PE = 2.6, pw = c => sign(c) * pow(abs(c), 2 / PE);
  const belly = x => 1 + 0.2 * sstep(-2.5, 2.5, x) * (1 - sstep(6.5, 8.9, x));   // (fuller underneath through the chest and the throat)
  function hp(x, a) { x = min(TIP - 0.006, x); const P = prof(x), c = cos(a), s = sin(a); return [x, P.w * pw(c), P.zc + P.h * pw(s) * (s < 0 ? belly(x) : 1)]; }
  function hn(x, a) { x = min(TIP - 0.012, x); const e = 0.004, dx = sub(hp(x + e, a), hp(x - e, a)), da = sub(hp(x, a + e), hp(x, a - e)); let n = norm(cross(dx, da)); const p = hp(x, a); if (dot(n, [0, p[1], p[2] - prof(x).zc]) < 0) n = mul(n, -1); return n; }
  const hpd = (x, a, d) => add(hp(x, a), mul(hn(x, a), d));
  /* a surface whose normals face away from ref (a point, or a function of the surface's middle point) */
  function surfO(B, pos, nu, nv, m, o, ref) {
    const e = 1e-3, p = pos(0.5, 0.5), n = cross(sub(pos(0.5 + e, 0.5), pos(0.5 - e, 0.5)), sub(pos(0.5, 0.5 + e), pos(0.5, 0.5 - e))), r = typeof ref === 'function' ? ref(p) : ref;
    o = Object.assign({}, o || {}); o.flip = dot(n, sub(p, r)) < 0; return B.surf(pos, nu, nv, m, o);
  }
  const axisRef = p => [p[0], 0, prof(p[0]).zc];
  /* the dark machine core of a section, a little past both ends so a bend never opens a hole (ribbed machinery below the waterline) */
  function core(B, x0, x1, m) { surfO(B, (u, v) => hp(lerp(x0, x1, u), -PI / 2 + v * TAU), max(4, ceil((x1 - x0) * 5)), 48, (u, v) => (m != null ? m : (abs(v - 0.5) > 0.4 ? COBM : CH)), { e: (u, v) => 0.5 + 0.5 * sin(v * TAU * 4), a: u => u * (x1 - x0) * 0.6 }, axisRef); }   // (v552 LV: the core a glowing aether flow between the plates)
  /* a bevelled armour plate on the hull: x0..x1, angles a0..a1, from d0 to d0 + th off the core, a raised crown (a faceted ridge across
     its middle); its chamfered walls carry edge 1 (the trim: gold on pearl) */
  function panel(B, x0, x1, a0, a1, m, o) {
    o = o || {}; const d0 = o.d == null ? 0 : o.d, th = o.th || 0.09, bv = o.bv == null ? 0.045 : o.bv, rm = o.rim == null ? m : o.rim, cr = o.crown || 0;
    const nu = o.nu || max(3, ceil((x1 - x0) * 4)), nv = o.nv || max(2, ceil(abs(a1 - a0) * 4.5));
    const pt = (o.point || 0) * (x1 - x0), ov = o.over || 0;
    const P = (u, v, dd, ins) => { const x = lerp(x0 + ins, x1 + ov - ins, u) - pt * (1 - abs(v * 2 - 1)) * (1 - u), r = prof(min(TIP - 0.01, x)), rr = max(0.15, (r.w + r.h) * 0.5), ia = min(abs(a1 - a0) * 0.3, ins / rr) * sign(a1 - a0); return hpd(x, lerp(a0 + ia, a1 - ia, v), dd); };
    const ctr = hpd((x0 + x1) / 2, (a0 + a1) / 2, d0 + th * 0.4), crn = (u, v) => cr * (1 - abs(u * 2 - 1)) * (1 - abs(v * 2 - 1));
    surfO(B, (u, v) => P(u, v, d0 + th + crn(u, v), bv), o.cnu || nu, o.cnv || nv, () => m, { e: o.e || (() => 0), a: o.aux }, axisRef);
    const W = (u, v, s) => s <= 0.5 ? lerp3(P(u, v, d0 + th, bv), P(u, v, d0 + th - bv * 0.7, 0), s * 2) : lerp3(P(u, v, d0 + th - bv * 0.7, 0), P(u, v, d0 - 0.025, 0), s * 2 - 1);
    for (const [fu, fv, n] of [[t => t, () => 0, nu], [t => t, () => 1, nu], [() => 0, t => t, nv], [() => 1, t => t, nv]]) surfO(B, (t, s) => W(fu(t), fv(t), s), n, 2, () => rm, { e: () => (o.we == null ? 1 : o.we) }, ctr);
  }
  /* a full collar round the hull at x (a segment joint): a platinum band, gold rims, bolts */
  function collar(B, x, w, k) {
    panel(B, x - w, x + w, -PI / 2 + 0.01, PI * 1.5 - 0.01, TI, { d: 0.0, th: 0.16 * k, bv: 0.05, rim: TIR, nu: 2, nv: 44 });
    for (let i = 0; i < 16; i++) { const a = -PI / 2 + (i + 0.5) / 16 * TAU, p = hpd(x, a, 0.17 * k); B.ell(p, [0.05, 0.05, 0.05], GOLD, { seg: 6, rings: 3 }); }
  }
  /* the armour of a section: rows of shingled plates round its upper body between its collars (staggered), each plate pearl with a gold
     trim, the flanks platinum; the faceted ice plates laid over the back and the upper flanks (a crystal slab, a gold rim); the belly's ribbed
     pleats; holes cut round the reactors, turbines and windows; open (the lower flanks bare: the machinery shows) */
  const ROWS = [[68, 112, TI, 0, 1, 0.45], [34, 68, PRL, 0.5, 1, 0.4], [112, 146, PRL, 0.5, 1, 0.4], [4, 34, TI, 0, 1, 0.35], [146, 176, TI, 0, 1, 0.35], [-30, 4, PRLE, 0.5, 0, 0.25], [176, 210, PRLE, 0.5, 0, 0.25]];
  function* armour(B, x0, x1, o) {   // (v559 LM: a generator: the build yields between plates, idle-time slices stay short)
    o = o || {}; const holes = o.holes || [], open = o.open || 0, step = o.step || 1.6, n = max(1, Math.round((x1 - x0) / step)), gx = 0.03, ga = 0.6 * DEG;
    for (const [d0, d1, m0, off, ice, ptk] of (o.rows || ROWS)) { yield;
      if (open && (d0 === -30 || d0 === 176)) { panel(B, x0 + 0.02, x1 - 0.02, d0 * DEG, d1 * DEG, TIR, { d: -0.03, th: 0.05, rim: TI, nu: max(3, ceil((x1 - x0) * 3)), nv: 4 }); continue; }   // (the open flank: ribbed machinery plating under the hoses and gears)
      const a0 = d0 * DEG + ga, a1 = d1 * DEG - ga, cuts = [x0];
      for (let j = 0; j < n; j++) { yield; const c = x0 + (j + off) * (x1 - x0) / n; if (c > x0 + 0.3 && c < x1 - 0.3) cuts.push(c); } cuts.push(x1);
      for (let j = 0; j < cuts.length - 1; j++) { yield; let parts = [[cuts[j] + (j ? gx : 0.01), cuts[j + 1] - (j < cuts.length - 2 ? gx : 0.01)]];
        for (const h of holes) if (d1 > h.a0 && d0 < h.a1) parts = parts.flatMap(([p0, p1]) => (p1 <= h.x0 || p0 >= h.x1) ? [[p0, p1]] : [[p0, h.x0 - gx], [h.x1 + gx, p1]].filter(q => q[1] - q[0] > 0.25));
        for (const [p0, p1] of parts) { yield; if (p1 - p0 < 0.2) continue; const sh = (j + (off ? 1 : 0)) % 2 ? 0.035 : 0;   // (alternate plates sit a little proud: shingled)
          const cut0 = p0 <= x0 + 0.02, pk = cut0 ? 0 : ptk;   // (chevrons pointing to the tail, each overlapping the one behind; none past the section's end)
          panel(B, p0, p1, a0, a1, m0, { d: sh, th: 0.11, rim: m0, we: 0.55, crown: 0.05, point: pk, over: 0, cnu: max(3, ceil((p1 - p0) * 3)), cnv: 4, nv: 4 });
          if (ice && (o.ice !== false)) { const ix = (p1 - p0) * 0.06, ia = (a1 - a0) * 0.08;   // the faceted ice plate over it, outlined in gold
            panel(B, p0 + ix, p1 - ix, a0 + ia, a1 - ia, CRY, { d: sh + 0.11, th: 0.08, bv: 0.04, rim: GOLD, we: 1, crown: 0.24, point: pk, cnu: 2, cnv: 4, nv: 4, e: (u, v) => v, aux: u => 0.15 + 0.7 * u }); } } }
    }
    if (!o.noBelly) { const pl = 9; for (let i = 0; i < pl; i++) { yield; const b0 = 214 + i * 12.6, b1 = b0 + 11.4, sx = abs(i - 4) * 0.08; panel(B, x0 + 0.05 + sx, x1 - 0.05 - sx, b0 * DEG, b1 * DEG, TIR, { th: 0.07, rim: TI, nu: max(3, ceil((x1 - x0) * 3)), nv: 2 }); } }
  }
  /* v552 LV: wild ice: clusters of crystals of every size growing out of the hull, scattered (seeded) over x0..x1, angles a0..a1 (degrees),
     skipping the keep-out boxes ([x0, x1, a0, a1]); n clusters, sizes from big spires to small shards */
  function* wildIce(B, x0, x1, a0, a1, n, seed, keep) {
    keep = keep || [];
    for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) { yield;
      const h = k => hash(seed * 13.7 + tries * 7.31 + k * 3.17), x = lerp(x0, x1, h(1)), ad = lerp(a0, a1, h(2));
      if (keep.some(q => x > q[0] && x < q[1] && ad > q[2] && ad < q[3])) continue; i++;
      yield; const a = ad * DEG, big = h(3), S = big > 0.86 ? lerp(1.1, 1.8, h(4)) : big > 0.5 ? lerp(0.5, 0.95, h(4)) : lerp(0.2, 0.45, h(4));
      const base = hpd(x, a, 0.12), nn = hn(x, a), k = 2 + Math.floor(h(5) * 4);
      for (let j = 0; j < k; j++) { yield; const g = q => hash(seed * 5.1 + tries * 2.9 + j * 11.3 + q * 1.7) - 0.5, L = S * (j ? lerp(0.35, 0.8, g(1) + 0.5) : 1);
        const dir = norm(add(add(nn, [-0.35, 0, 0]), [g(2) * 1.3, g(3) * 1.3, g(4) * 1.3])), b0 = add(base, [g(5) * 0.25 * S, g(6) * 0.25 * S, g(7) * 0.2 * S]);
        B.crystal(b0, add(b0, mul(dir, L)), L * lerp(0.1, 0.17, g(8) + 0.5), CRY, { n: L > 0.6 ? 6 : 5, thin: lerp(0.45, 0.8, g(9) + 0.5), seed: seed + tries * 3 + j }); } }
  }
  /* the armour between a section's collars (a gap at each collar) */
  function* segArmour(B, x0, x1, o) { const cs = SEGS.filter(x => x > x0 + 0.05 && x < x1 - 0.05).sort((a, b) => a - b); let a = x0;
    for (const c of cs.concat([x1])) { const e = c === x1 ? x1 : c - 0.1; if (e - a > 0.3) yield* armour(B, a, e, o); a = c + 0.1; } }
  /* the mechanical spine on the back: segmented titanium vertebrae with gold collars, a cyan conduit through them, twin swept ice spikes */
  function spine(B, x0, x1, k) {
    const pts = []; for (let x = x0 + 0.1; x <= x1 - 0.1 + 1e-6; x += 0.2) pts.push(hpd(x, PI / 2, 0.24)); if (pts.length > 1) sweep(B, pts, () => 0.06, CH, 8, 0.15);
    for (let x = x0 + 0.3; x < x1 - 0.15; x += 0.52) {
      const p = hpd(x, PI / 2, 0.14), ht = (0.22 + 0.55 * sstep(-7.5, -1.5, x) * (1 - sstep(3.6, 5.0, x))) * (k >= 2 ? 1.1 : 1);
      B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], p); latheX(B, [[-0.18, 0.1, TI], [-0.16, 0.16, TI, 1], [-0.08, 0.17, GOLD, 1], [0.0, 0.15, TI], [0.08, 0.17, GOLD, 1], [0.16, 0.16, TI, 1], [0.18, 0.1, TI]], TI, 12); B.pop();
      for (const sd of [1, -1]) { const b = add(p, [0.02, sd * 0.09, 0.08]); B.crystal(b, add(b, [-0.36 - ht * 0.5, sd * (0.1 + ht * 0.25), 0.1 + ht]), 0.1, CRY, { n: 5, thin: 0.4, up: [0, sd, 0], belly: 0.3, seed: x * 3.1 + sd }); }
    }
  }
  /* (v554 LM) the exposed mechanical spine of the rear body (the concept's silver vertebrae over cyan conduits): a vertebra is a heavy
     platinum ring round the flanks and the belly (open over the back, where the dorsal plates lie), gold collars on both faces, a raised
     knuckle with a gold bolt on each flank, a keel block under the belly; between the vertebrae the glowing core and a bundle of conduits */
  function vertebra(B, x, w, k) {
    panel(B, x - w, x + w, 148 * DEG, 392 * DEG, TI, { d: -0.02, th: 0.24 * k, bv: 0.06, rim: GOLD, we: 1, crown: 0.07, nu: 2, nv: 34 });
    panel(B, x - w * 0.55, x + w * 0.55, 150 * DEG, 390 * DEG, TIR, { d: 0.22 * k, th: 0.05 * k, bv: 0.02, rim: TI, nu: 2, nv: 30 });
    for (const a of [-14, 194]) { const p = hpd(x, a * DEG, 0.26 * k); onFrame(B, p, hn(x, a * DEG), [1, 0, 0], B2 => { B2.box([0, 0, 0], [w * 0.8, 0.16 * k, 0.07 * k], 0.03, TI); B2.ell([0, 0, 0.07 * k], [0.065 * k, 0.065 * k, 0.04 * k], GOLD, { seg: 10, rings: 4 }); }); }
    { const p = hpd(x, 270 * DEG, 0.25 * k); onFrame(B, p, [0, 0, -1], [1, 0, 0], B2 => B2.box([0, 0, 0.04], [w * 0.7, 0.12 * k, 0.08 * k], 0.03, TI)); }
  }
  function spineBundle(B, x0, x1, k) {
    for (const [a, r, d] of [[-30, 0.07, 0.07], [-8, 0.055, 0.06], [12, 0.05, 0.05], [238, 0.06, 0.06], [270, 0.075, 0.07], [302, 0.06, 0.06], [210, 0.07, 0.07], [188, 0.055, 0.06], [168, 0.05, 0.05]]) conduit(B, x0 + 0.05, x1 - 0.05, a * DEG, d * k, r * k, false);
  }
  /* a conduit of light along the hull at angle a (aux runs along it: the material's pulses), clamps of platinum along it */
  function conduit(B, x0, x1, a, d, r, clamps) { const pts = []; for (let x = x0; x <= x1 + 1e-6; x += 0.22) pts.push(hpd(min(x, x1), a, d)); if (pts.length > 1) sweep(B, pts, () => r, CH, 8, 0.15);
    if (clamps) for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.7) { const p = hpd(x, a, d); B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], p); latheX(B, [[-0.05, r * 1.25, TI], [-0.03, r * 1.6, TI, 1], [0.03, r * 1.6, GOLD, 1], [0.05, r * 1.25, TI]], TI, 10); B.pop(); } }
  /* a frame with z along n at o, x as near xh as it can be */
  function onFrame(B, o, n, xh, f) { const z = norm(n); let x = sub(xh || [1, 0, 0], mul(z, dot(z, xh || [1, 0, 0]))); if (len(x) < 1e-4) x = [0, 0, 1]; x = norm(x); const y = cross(z, x); B.push(x, y, z, o); f(B); B.pop(); }
  const latheX = (B, pr, m, seg, c) => { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], c || [0, 0, 0]); B.lathe(pr, m, { seg: seg || 18, edge: j => (pr[j][3] || 0) }); B.pop(); };
  /* a tube between two points with gold rings at both ends (a bone, a strut) */
  function strut(B, a, b, r0, r1, m) { B.tube(a, b, r0, r1, m, { seg: 12, cap0: 'round', cap1: 'round' }); const d = norm(sub(b, a)); for (const [p, r] of [[a, r0], [b, r1]]) onFrame(B, p, d, [0, 0, 1], B2 => B2.torZ([0, 0, 0], r * 1.08, r * 0.28, GOLD, { seg: 16, rseg: 4 })); }
  /* a piston between two points: a cobalt sleeve, a platinum rod, a gold gland */
  function piston(B, a, b, r) { const m = lerp3(a, b, 0.56); B.tube(a, m, r, r, COB, { seg: 10, cap0: 'flat', cap1: 'flat' }); B.tube(lerp3(a, b, 0.5), b, r * 0.6, r * 0.6, TI, { seg: 10, cap1: 'round' }); onFrame(B, m, sub(b, a), [0, 0, 1], B2 => B2.torZ([0, 0, 0], r * 1.05, r * 0.3, GOLD, { seg: 12, rseg: 4 })); }
  /* a gear (axis z): a platinum rim with teeth, spokes, a gold hub */
  function gear(B, R, nt, th) { bring(B, R, R * 0.14, th, th * 0.3, TI, max(16, nt * 2)); for (let j = 0; j < nt; j++) { const a = j / nt * TAU; B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a) * R * 1.16, sin(a) * R * 1.16, 0]); B.box([0, 0, 0], [R * 0.1, R * 0.08, th * 0.8], R * 0.02, TI); B.pop(); }
    for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a) * R * 0.5, sin(a) * R * 0.5, 0]); B.box([0, 0, 0], [R * 0.36, R * 0.06, th * 0.5], R * 0.02, COB); B.pop(); }
    B.ell([0, 0, 0], [R * 0.24, R * 0.24, th * 1.2], GOLD, { seg: 12, rings: 4 }); }
  /* a thick blade (v550 LV after Jormungandr's machined feathers): from base b along d, its width across w, face normal cross(d, w); L long,
     Wd wide; curl bends it toward -n, skew toward w; shp 0 broad, 1 long and pointed; m its face (aux along, edge across), the walls gold
     (pearl) or crystal; a gold spine and a crystal inlay on the pearl ones */
  function blade(B, b, d, w, L, Wd, m, o) {
    o = o || {}; d = norm(d); w = norm(sub(w, mul(d, dot(w, d)))); const n = cross(d, w), nu = o.nu || 9, nq = o.nq || 4, shp = o.shp || 0, cu = o.curl || 0, sk = o.skew || 0, T0 = o.th || 0.035 * Wd / 0.3;
    const Wf = shp === 1 ? (u => Wd * pow(sin(PI * min(1, 0.03 + pow(u, 0.7) * 0.97)), 0.85) * (1 - 0.2 * u) + 0.004) : (u => Wd * pow(sin(PI * min(1, 0.02 + pow(u, 0.82) * 0.98)), 0.62) + 0.006);
    const C = u => add(b, add(mul(d, u * L), add(mul(n, -cu * L * u * u), mul(w, sk * L * u * u)))), TH = u => T0 * (1 - 0.5 * u), X = (q, u) => TH(u) * (0.25 + 0.75 * sqrt(max(0, 1 - q * q)));
    const P = (u, q, s) => add(C(u), add(mul(w, q * Wf(u)), mul(n, s))), mid = C(0.5), cry = m === CRYB || m === CRY, rim = cry ? m : GOLD;
    surfO(B, (u, v) => { const q = v * 2 - 1; return P(u, q, X(q, u)); }, nu, nq, () => m, { e: (u, v) => v, a: u => u }, sub(mid, n));
    surfO(B, (u, v) => { const q = v * 2 - 1; return P(u, q * 1.02, -X(q, u) * 0.55); }, nu, nq, () => (cry ? m : PRLU), { e: () => 0.5, a: u => u }, add(mid, n));
    for (const sg of [1, -1]) surfO(B, (u, v) => P(u, sg * 1.01, lerp(-X(sg, u) * 0.55, X(sg, u), v)), nu, 1, () => rim, { e: () => 1, a: u => u }, mid);
    if (!cry && !o.plain) { const sp = []; for (let i = 0; i <= 5; i++) { const u = 0.04 + i / 5 * 0.8; sp.push(P(u, 0, TH(u) + 0.008)); } sweep(B, sp, u => Wd * 0.07 * (1 - 0.6 * u), GOLD, 4, 0.6);
      if (shp === 1 || o.inlay) surfO(B, (u, v) => { const uu = lerp(0.3, 0.97, u), q = v * 2 - 1; return P(uu, q * 0.5, TH(uu) * 1.08); }, 6, 1, () => CRYB, { e: (u, v) => v, a: u => lerp(0.3, 0.97, u) }, sub(mid, n)); }
  }
  /* a snowflake: six crystal arms in the frame's x-y plane, each with two little side shards */
  function flake(B, r) {
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, d = [cos(a), sin(a), 0], s0 = mul(d, r * 0.12);
      B.crystal(s0, mul(d, r), r * 0.12, CRY, { n: 4, thin: 0.4, up: [0, 0, 1], belly: 0.2, seed: i });
      for (const sd of [-1, 1]) { const bq = mul(d, r * 0.55), e = add(bq, mul([cos(a + sd * 0.9), sin(a + sd * 0.9), 0], r * 0.36)); B.crystal(bq, e, r * 0.07, CRY, { n: 3, thin: 0.5, up: [0, 0, 1], seed: i * 2 + sd }); } }
    B.ell([0, 0, 0], [r * 0.16, r * 0.16, r * 0.08], NUC, { seg: 10, rings: 4 });
  }
  /* (v552 LV) a curved armour plate along a Bezier spine c (four points): w(u) its half width, cup its curl across, th thick, faced in mat,
     backed in under, its rims in rimMat (gold) (the plate Asmodeus' armour is built from) */
  const bz = (P, u) => { const a = 1 - u; return add(add(mul(P[0], a * a * a), mul(P[1], 3 * a * a * u)), add(mul(P[2], 3 * a * u * u), mul(P[3], u * u * u))); };
  const bzd = (P, u) => { const a = 1 - u; return add(add(mul(sub(P[1], P[0]), 3 * a * a), mul(sub(P[2], P[1]), 6 * a * u)), mul(sub(P[3], P[2]), 3 * u * u)); };
  function plate(B, o) {
    const P = o.c, nu = o.nu || 8, nv = o.nv || 3, cup = o.cup || 0, N0 = norm(o.nrm || [0, 0, 1]), m = o.mat == null ? TI : o.mat, rm = o.rimMat == null ? GOLD : o.rimMat;
    const FR = []; for (let i = 0; i <= nu; i++) { const u = i / nu, C = bz(P, u), T = norm(bzd(P, min(0.995, max(0.005, u)))); let S = cross(T, N0); if (len(S) < 1e-4) S = cross(T, [0, 0, 1]); S = norm(S); FR.push({ C, T, S, N: cross(S, T) }); }
    const F = u => FR[max(0, min(nu, Math.round(u * nu)))], wid = u => max(0.003, o.w(u)), thk = o.th || 0.03;
    const mid = (u, v) => { const f = F(u), w = wid(u); return add(add(f.C, mul(f.S, w * v)), mul(f.N, cup * w * (v * v - 0.35))); };
    const face = (sg, mt) => B.surf((u, s) => { const f = F(u); return add(mid(u, s * 2 - 1), mul(f.N, sg * thk * 0.5)); }, nu, nv, () => mt, { flip: sg > 0, e: o.ee || ((u, s) => (abs(s * 2 - 1) > 0.8 ? 1 : 0)), a: u => u });
    face(1, m); face(-1, o.under == null ? TIR : o.under);
    const rim = (vs, flip) => B.surf((u, s) => { const f = F(u), a = PI * s; return add(add(mid(u, vs), mul(f.N, cos(a) * thk * 0.62)), mul(f.S, vs * sin(a) * thk * 0.5)); }, nu, 3, () => rm, { flip, e: () => 1 });
    rim(-1, false); rim(1, true);
    for (const ue of [0, 1]) if (wid(ue) > 0.01) B.surf((v01, s2) => { const f = F(ue); return add(mid(ue, v01 * 2 - 1), mul(f.N, (s2 - 0.5) * thk * 1.2)); }, 4, 1, () => rm, { flip: ue === 1, e: () => 1 });
  }
  /* a strip lying on a surface along a polyline (normals nrm(i)), w wide; aux along it, edge across */
  function strip(B, pts, nrm, w, mat, lift) {
    const n = pts.length, lf = lift == null ? 0.004 : lift;
    B.surf((u, v) => { const i = Math.round(u * (n - 1)), p = pts[i], a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], T = norm(sub(b, a)), N = nrm(i), S = norm(cross(T, N)), tp = min(1, min(i, n - 1 - i) * 0.6 + 0.4);
      return add(add(p, mul(N, lf)), mul(S, (v - 0.5) * w * tp)); }, n - 1, 1, () => mat, { flip: true, e: (u, v) => v, a: u => u });
  }
  /* the frozen fin assembly (its root at the origin; the arm reaching out along +y and down): a platinum arm in three bones with gold joints
     and pistons, rows of blades hanging from it down and back, fanned (long ice-crystal primaries behind, pearl blades with crystal inlays
     over them, short pearl coverts at the root), icicles from the arm. S its size */
  /* (v554 LM) the fin's three bones: built as three meshes, each relative to its own joint (BB[i] the builder of bone i), so the arm can
     whip (root leads, tip follows) and every blade flexes with the bone it hangs from */
  const FINJ = [[0, 0, 0], [-0.55, 0.6, -0.2], [-1.85, 1.1, -0.45], [-3.3, 1.45, -0.75]];
  function* finAsm(BB, S, o) {   // (v559 LM: a generator, yielding between blades)
    o = o || {}; const J = FINJ.map(p => mul(p, S));
    BB.forEach((Bi, i) => Bi.at(mul(J[i], -1)));
    let B = BB[0];
    B.ell([0, 0, 0], [0.42 * S, 0.34 * S, 0.38 * S], TI, { seg: 18, rings: 9 }); onFrame(B, [0, 0.12 * S, 0], [0, 1, 0], [1, 0, 0], B2 => { bring(B2, 0.36 * S, 0.06 * S, 0.06 * S, 0.02 * S, GOLD, 30); B2.ell([0, 0, 0.04 * S], [0.22 * S, 0.22 * S, 0.12 * S], NUC, { seg: 14, rings: 5 }); });
    for (let i = 0; i < 3; i++) { yield; B = BB[i]; const r0 = (0.17 - i * 0.04) * S, r1 = (0.13 - i * 0.035) * S; strut(B, J[i], J[i + 1], r0, r1, TI); BB[min(2, i + 1)].ell(J[i + 1], [r1 * 1.5, r1 * 1.5, r1 * 1.5], GOLD, { seg: 12, rings: 6 });
      const sd = norm(cross(sub(J[i + 1], J[i]), [1, 0, 0])), q0 = add(lerp3(J[i], J[i + 1], 0.1), mul(sd, r0 * 1.7)), q1 = add(lerp3(J[i], J[i + 1], 0.85), mul(sd, r1 * 1.7)); piston(B, q0, q1, r1 * 0.45);
      conduit2(B, lerp3(J[i], J[i + 1], 0.05), lerp3(J[i], J[i + 1], 0.95), mul(sd, -r0 * 1.4), 0.03 * S);
      // (v554 LM) a gold knuckle guard over each joint, a crystal spur off it, gold bands round the bone
      for (const u of [0.3, 0.6]) onFrame(B, lerp3(J[i], J[i + 1], u), sub(J[i + 1], J[i]), [0, 0, 1], B2 => B2.torZ([0, 0, 0], lerp(r0, r1, u) * 1.12, lerp(r0, r1, u) * 0.22, GOLD, { seg: 14, rseg: 3 }));
      BB[min(2, i + 1)].crystal(add(J[i + 1], [0, 0, r1 * 0.9]), add(J[i + 1], [-0.45 * S * (1 - i * 0.2), 0.1 * S, 0.4 * S * (1 - i * 0.25)]), r1 * 0.7, CRY, { n: 5, thin: 0.4, up: [0, 1, 0], seed: i * 5 + S }); }
    // the arm as a curve 0..1 (by length) and its tangent; which bone a point along it belongs to
    const segL = [0, 1, 2].map(i => len(sub(J[i + 1], J[i]))), tot = segL[0] + segL[1] + segL[2];
    const boneOf = s => { const l = cl(s) * tot; return l < segL[0] ? 0 : l < segL[0] + segL[1] ? 1 : 2; };
    const arm = s => { let l = cl(s) * tot; for (let i = 0; i < 3; i++) { if (l <= segL[i] || i === 2) return lerp3(J[i], J[i + 1], min(1, l / segL[i])); l -= segL[i]; } return J[3]; };
    const tan = s => norm(sub(arm(min(1, s + 0.02)), arm(max(0, s - 0.02))));
    /* rows: [count, from, to (along the arm), length(s), width, material, shape, layer offset (outward), sweep back] */
    const ROW = [[o.n1 || 12, 0.04, 1.0, s => (2.3 + 2.1 * s) * S, 0.64 * S, CRY, 1, -0.06 * S, 0.5],
      [o.n2 || 10, 0.02, 0.86, s => (1.45 + 1.25 * s) * S, 0.58 * S, CRY, 1, 0.07 * S, 0.3],
      [o.n3 || 8, 0.0, 0.6, s => (0.75 + 0.5 * s) * S, 0.46 * S, TI, 0, 0.17 * S, 0.1]];
    for (const [cnt, s0, s1, Lf, Wd, m, shp, off, back] of ROW) for (let i = 0; i < cnt; i++) { yield;
      const s = lerp(s0, s1, cnt > 1 ? i / (cnt - 1) : 0), t = tan(s), dir = norm(lerp3([0.12 - back * 0.3, 0.42, -0.9], [-0.75 - back * 0.5, 0.45, -0.55], s)), w = mul(t, -1);
      let n = cross(dir, norm(sub(w, mul(dir, dot(w, dir))))); const sgn = n[1] >= 0 ? 1 : -1;
      const base = add(arm(s), mul([0, 1, 0.15], off));
      blade(BB[boneOf(s)], base, dir, sgn > 0 ? w : mul(w, -1), Lf(s) * (0.9 + 0.2 * hash(i * 3.7 + cnt)), Wd, m, { shp, curl: 0.05, skew: 0.04, nu: 9, nq: 4, inlay: false });
    }
    for (let i = 0; i < 9; i++) { yield; const s = 0.15 + i / 8 * 0.8, p = add(arm(s), [0, 0, -0.1 * S]), L = (0.3 + 0.25 * hash(i * 5.1)) * S; BB[boneOf(s)].crystal(p, add(p, [-0.05 * S, 0.02 * S, -L]), 0.05 * S, ICE, { n: 4, seed: i }); }
    BB.forEach(Bi => Bi.pop());
  }
  /* a straight conduit with an offset (a hose beside a bone) */
  function conduit2(B, a, b, off, r) { sweep(B, [0, 1, 2, 3, 4].map(i => add(lerp3(a, b, i / 4), mul(off, 1 + 0.25 * sin(i / 4 * PI)))), () => r, CH, 6, 0.15); }

  /* ================= the parts' places (model units: x forward, y its right flank toward the viewer, z up; it floats over z 0) ================= */
  const PV = { head: 4.7, mid: -0.6, rear: -4.0, ped: -7.0, fluke: TAILX };
  const pivot = x => [x, 0, prof(x).zc];
  const HS = 1.14, HP = pivot(PV.head), JAW = [5.05, 0, prof(5.05).zc - 0.32], MOUTH_A = -24 * DEG;
  const REAC = { x: 1.7, a: 2 * DEG }, TURB = { x: -1.55, a: -30 * DEG }, TURB2 = { x: -3.05, a: -24 * DEG }, TURB3 = { x: -5.3, a: -12 * DEG }, WIN = { x0: -3.7, x1: -0.9 };
  const FINR = { x: 2.9, a: -50 * DEG }, PELV = { x: -2.3, a: -62 * DEG };
  const ORA = (() => { const p = hpd(1.1, PI / 2, 0.14); return [p[0], 0, p[2] + 0.1]; })();
  const EYEA = 20 * DEG, EYEX = 6.45;
  const SEGS = [4.55, 3.4, 2.25, 1.1, -0.05, -1.15, -2.35, -3.4, -4.55, -5.65, -6.75, -7.8, -8.6];   // (the collars: segment joints along the body)

  /* ================= the meshes ================= */
  const HC = [-0.1, 0, 0.07], HR = [0.255, 0.168, 0.275];   // (v558 LM: the hair cap's centre and radii, head units)
  let D = null, ORH = [0.15, 0, 0.975];   // (v556 LM: the oracle's heart's place on her breastplate, set when she is built)
  function* gen() {
    const mkG = function* (f) { const B = GLM.builder(1); yield* f(B); return B.done(); }, relG = (o, f) => function* (B0) { B0.at(mul(o, -1)); yield* f(B0); B0.pop(); };   // (v559 LM)
    const M = {}, mk = f => { const B = GLM.builder(1); f(B); return B.done(); }, mk3 = f => { const BB = [GLM.builder(1), GLM.builder(1), GLM.builder(1)]; f(BB); return BB.map(B => B.done()); }, rel = (o, f) => B0 => { B0.at(mul(o, -1)); f(B0); B0.pop(); };
    /* the head (relative to its pivot): the upper skull over the mouth line, the crystal-armoured crown (faceted ice plates in gold frames
       over pearl), silver cheeks, a palate, rows of icicle teeth, sensor eyes in lit sockets, brow shards */
    M.head = yield* mkG(relG(HP, function* (B) {
      const x0 = PV.head - 0.25, aL = MOUTH_A, aR = PI - MOUTH_A; yield;
      surfO(B, (u, v) => hp(lerp(x0, TIP, u), lerp(aL, aR, v)), 28, 34, () => COB, { e: () => 0.1 }, axisRef); yield;
      // the crown: a grid of pearl plates, each carrying a faceted ice plate, over the brow and the snout
      const XC = [4.95, 6.3, 7.55, 8.75], AC = [48, 77, 103, 132]; yield;
      for (let i = 0; i < XC.length - 1; i++) for (let j = 0; j < AC.length - 1; j++) { yield; const p0 = XC[i] + 0.03, p1 = XC[i + 1] - 0.03, a0 = (AC[j] + 0.6) * DEG, a1 = (AC[j + 1] - 0.6) * DEG, sh = (i + j) % 2 ? 0.03 : 0;
        if (p1 > TIP - 0.12) continue;
        panel(B, p0, p1, a0, a1, TI, { d: sh, th: 0.11, rim: TIR, crown: 0.05, point: i ? 0.3 : 0, cnu: 3, cnv: 4, nv: 4 });
        const ix = (p1 - p0) * 0.05, ia = (a1 - a0) * 0.07; panel(B, p0 + ix, p1 - ix, a0 + ia, a1 - ia, CRY, { d: sh + 0.11, th: 0.1, bv: 0.05, rim: GOLD, crown: 0.28, point: i ? 0.3 : 0, cnu: 2, cnv: 4, nv: 4, e: (u, v) => v, aux: u => 0.15 + 0.7 * u }); }
      // the snowflake engraved on the brow's great crystal (the Pisces sigil of the frost)
      onFrame(B, hpd(6.95, PI / 2, 0.5), hn(6.95, PI / 2), [1, 0, 0], B2 => flake(B2, 0.48)); yield;
      // (v554 LM) the neck collar: a heavy platinum ring between the body and the skull (gold rims, gold bolts, a cobalt groove, crystal-faced
      // plates over the top), so no bare shell shows behind the head
      panel(B, PV.head - 0.62, PV.head + 0.36, MOUTH_A + 0.02, PI - MOUTH_A - 0.02, TI, { d: 0.0, th: 0.17, bv: 0.05, rim: GOLD, we: 1, crown: 0.05, nu: 3, nv: 30 }); yield;
      panel(B, PV.head - 0.07, PV.head + 0.07, MOUTH_A + 0.04, PI - MOUTH_A - 0.04, COBM, { d: 0.17, th: 0.03, bv: 0.015, rim: GOLD, nu: 2, nv: 26 }); yield;
      for (let i = 0; i < 14; i++) { yield; const a = lerp(MOUTH_A + 0.12, PI - MOUTH_A - 0.12, i / 13); for (const dx of [-0.17, 0.17]) B.ell(hpd(PV.head + dx, a, 0.19), [0.04, 0.04, 0.04], GOLD, { seg: 6, rings: 3 }); }
      for (const [a0, a1] of [[52, 78], [82, 98], [102, 128]]) panel(B, PV.head - 0.2, PV.head + 0.2, a0 * DEG, a1 * DEG, CRY, { d: 0.2, th: 0.07, bv: 0.03, rim: GOLD, crown: 0.16, nu: 2, nv: 3, e: (u, v) => v, aux: u => 0.15 + 0.7 * u }); yield;
      // the snout cap
      panel(B, 8.7, TIP - 0.02, 40 * DEG, 140 * DEG, TI, { th: 0.1, rim: TIR, crown: 0.05, nu: 6, nv: 8 }); yield; panel(B, 8.76, TIP - 0.1, 48 * DEG, 132 * DEG, CRY, { d: 0.1, th: 0.08, bv: 0.04, rim: GOLD, crown: 0.16, nu: 5, nv: 6, e: (u, v) => v, aux: u => 0.15 + 0.7 * u }); yield;
      for (const sd of [1, -1]) { yield; const A = a => (sd > 0 ? a : 180 - a) * DEG;
        // cheeks: platinum plates in rows with gold trim, pearl jowls down to the mouth line
        const XK = [4.95, 6.0, 7.0, 8.0, 9.05];
        for (let i = 0; i < XK.length - 1; i++) { yield; const p0 = XK[i] + 0.03, p1 = XK[i + 1] - 0.03;
          panel(B, p0, p1, A(30), A(49.4), TI, { th: 0.09, rim: TIR, crown: 0.03, point: 0.2, nu: 4, nv: 4, d: i % 2 ? 0.02 : 0 });
          panel(B, p0, p1, A(-22), A(4), TI, { th: 0.1, rim: TIR, crown: 0.04, point: 0.3, nu: 4, nv: 4, d: i % 2 ? 0 : 0.02 });
          panel(B, p0 + 0.06, p1 - 0.06, A(-18.5), A(1), CRY, { d: (i % 2 ? 0 : 0.02) + 0.1, th: 0.08, bv: 0.04, rim: GOLD, crown: 0.2, point: 0.3, cnu: 2, cnv: 4, nv: 4, e: (u, v) => v, aux: u => 0.15 + 0.7 * u }); }
        // (v554 LM) snowflakes in relief on the cheeks' ice plates (the concept's engraved skull)
        for (const [fx, fa, fr] of [[7.5, -8.5, 0.3], [5.55, -8.5, 0.27]]) onFrame(B, hpd(fx, A(fa), 0.27), hn(fx, A(fa)), [1, 0, 0], B2 => flake(B2, fr));
        // the eye's band between the cheek rows: platinum plates either side of the socket
        for (const [p0, p1] of [[4.98, 5.95], [6.98, 7.95], [8.01, 8.95]]) { yield; panel(B, p0, p1, A(5), A(29), PRL, { th: 0.08, rim: GOLD, we: 1, crown: 0.03, nu: 3, nv: 2 });   // (v554 LM: pearl and ice, never a dark band)
          panel(B, p0 + 0.08, p1 - 0.08, A(8), A(26), CRY, { d: 0.08, th: 0.06, bv: 0.03, rim: GOLD, crown: 0.14, cnu: 2, cnv: 3, nv: 3, e: (u, v) => v, aux: u => 0.15 + 0.7 * u }); }
        panel(B, 5.93, 7.0, A(5), A(29), TIR, { d: -0.04, th: 0.06, rim: TI, nu: 4, nv: 3 });   // (v557 LM: a silver backing round the eye, no dark shell showing)
        const ep = hpd(EYEX, A(EYEA / DEG), 0.0), en = hn(EYEX, A(EYEA / DEG));
        onFrame(B, ep, en, [1, 0, 0], B2 => { latheZ(B2, [[-0.12, 0, TIR], [-0.1, 0.24, TIR], [0.04, 0.3, NUC, 1], [0.1, 0.36, GOLD, 1], [0.06, 0.42, TI, 1]], DKG, 24);
          B2.ell([0, 0, 0], [0.2, 0.2, 0.15], EYE, { seg: 20, rings: 9 }); B2.torZ([0, 0, 0.07], 0.29, 0.03, GOLD, { seg: 24, rseg: 4 });
          for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B2.ell([cos(a) * 0.36, sin(a) * 0.36, 0.08], [0.03, 0.03, 0.03], TI, { seg: 6, rings: 3 }); }
          B2.crystal([0.08, 0.36, 0.06], [-0.7, 0.5, 0.2], 0.08, CRY, { n: 5, thin: 0.4, up: [0, 0, 1], seed: 2 }); });
        // the gum line and the teeth: an outer row of long icicles, an inner row of shorter ones (a jagged comb)
        const gum = []; for (let x = 5.0; x <= 9.0; x += 0.12) gum.push(hpd(x, sd > 0 ? aL : aR, 0.04)); sweep(B, gum, u => 0.07 * (1 - 0.5 * u * u), GOLD, 8, 0.5);
        const gum2 = []; for (let x = 5.0; x <= 9.0; x += 0.12) gum2.push(hpd(x, sd > 0 ? aL + 0.05 : aR - 0.05, 0.0)); sweep(B, gum2, u => 0.05 * (1 - 0.5 * u * u), TI, 6, 0.5);
        for (let x = 5.15; x < 8.95; x += 0.105) { yield; const g = hpd(x, sd > 0 ? aL + 0.03 : aR - 0.03, -0.03), inw = [0, -sd * 0.1, 0], big = (Math.round(x / 0.105) % 3 === 0), L = (big ? 1.55 : 0.85) * (1 - 0.3 * sstep(7.6, 9.0, x)) * (0.85 + 0.3 * hash(x * 9.1 + sd));
          B.crystal(add(g, inw), add(g, add(inw, [-0.1, -sd * 0.12, -L])), big ? 0.085 : 0.055, ICE, { n: 5, seed: x * 5 + sd });
          if (hash(x * 4.7 + sd * 2) > 0.3) { const g2 = add(g, [0, -sd * 0.32, 0.06]); B.crystal(g2, add(g2, [-0.04, -sd * 0.08, -L * 0.6]), 0.035, ICE, { n: 4, seed: x * 3 + sd }); } }
        // brow shards swept back over the eye; small spikes along the cheek's upper edge
        for (let i = 0; i < 4; i++) { yield; const p = hpd(6.2 + i * 0.6, A(56 - i * 2), 0.18); B.crystal(p, add(p, [-0.75 - i * 0.08, sd * 0.32, 0.4 - i * 0.05]), 0.11, CRY, { n: 5, thin: 0.45, up: [0, sd, 0], seed: i * 4 + sd }); }
        for (let i = 0; i < 6; i++) { yield; const p = hpd(5.3 + i * 0.6, A(30), 0.12); B.crystal(p, add(p, [-0.35, sd * 0.22, 0.12]), 0.06, CRY, { n: 4, thin: 0.5, up: [0, sd, 0], seed: i * 2 + sd * 7 }); }
      }
      yield* wildIce(B, 5.0, 8.5, 22, 158, 14, 11, [[EYEX - 0.75, EYEX + 0.75, 6, 36], [EYEX - 0.75, EYEX + 0.75, 144, 174], [6.4, 7.5, 72, 108]]); yield;   // (v552: wild ice on the skull)
      // the crest: a row of tall shards down the middle of the crown
      for (let i = 0; i < 6; i++) { yield; const x = 8.1 - i * 0.55, p = hpd(x, PI / 2, 0.22); B.crystal(add(p, [0.05, 0, -0.04]), add(p, [-0.55, 0, 0.32 + 0.1 * i]), 0.13, CRY, { n: 6, thin: 0.35, up: [0, 1, 0], seed: i }); }
      // the palate (the lit throat) and the throat wall
      surfO(B, (u, v) => { const x = lerp(5.0, 9.0, u), pL = hp(x, aL), pR = hp(x, aR); return add(lerp3(pL, pR, v), [0, 0, 0.45 * sin(v * PI) * (1 - 0.7 * u * u)]); }, 20, 12, () => MOU, { e: () => 0 }, p => add(p, [0, 0, -2])); yield;
      for (let i = 0; i < 5; i++) { yield; const x = 5.4 + i * 0.72, pts = []; for (let j = 0; j <= 10; j++) { yield; const v = j / 10, pL = hp(x, aL), pR = hp(x, aR); pts.push(add(lerp3(pL, pR, v), [0, 0, 0.45 * sin(v * PI) * (1 - 0.7 * ((x - 5) / 4) ** 2) - 0.02])); } sweep(B, pts, () => 0.035, TIR, 5, 0.4); }
      surfO(B, (u, v) => { const pL = hp(5.0, aL), pR = hp(5.0, aR), top = add(lerp3(pL, pR, u), [0, 0, 0.45 * sin(u * PI)]); return lerp3(top, add(lerp3(pL, pR, u), [0, 0, -0.75 * sin(u * PI) - 0.1]), v); }, 10, 3, () => MOU, { e: () => 0 }, [7, 0, HP[2]]); yield;
    })); yield;
    /* the lower jaw (relative to its hinge): the U of the chin plated in pearl and ice, ribbed throat pleats, a gold rim, upturned icicle teeth */
    M.jaw = yield* mkG(relG(JAW, function* (B) {
      const aL = MOUTH_A - 0.03, aR = PI - MOUTH_A + 0.03, a0 = aR, a1 = aL + TAU; yield;
      const jp = (x, a, d) => { const p = hpd(x, a, d), u = sstep(4.95, 5.6, x); return [p[0], p[1] * (0.96 + 0.04 * u), p[2] - 0.04]; }; yield;
      surfO(B, (u, v) => jp(lerp(4.85, TIP - 0.05, u), lerp(a0, a1, v), 0.035), 24, 18, () => COB, { e: () => 0.1 }, axisRef); yield;
      for (let i = 0; i < 9; i++) { yield; const b0 = 238 + i * 7.2, b1 = b0 + 6.0, xe = 8.85 - abs(i - 4) * 0.2; panel(B, 5.0, xe, b0 * DEG, b1 * DEG, i % 2 ? TIR : PRL, { d: 0.035, th: 0.07, rim: i % 2 ? TI : GOLD, nu: 12, nv: 2 });
        if (!(i % 2)) panel(B, 5.2, xe - 0.25, (b0 + 0.9) * DEG, (b1 - 0.9) * DEG, CRY, { d: 0.105, th: 0.06, bv: 0.03, rim: GOLD, crown: 0.12, nu: 8, nv: 2, cnu: 6, cnv: 2, e: (u, v) => v, aux: u => 0.15 + 0.7 * u }); }   // (v552 LV: the chin's keel pearl and ice)
      for (const sd of [1, -1]) { yield; const A = a => (sd > 0 ? a : 180 - a) * DEG;
        const XJ = [5.0, 6.0, 7.0, 7.9, 8.8];
        for (let i = 0; i < XJ.length - 1; i++) { yield; const p0 = XJ[i] + 0.03, p1 = XJ[i + 1] - 0.03, sh = i % 2 ? 0.03 : 0;
          panel(B, p0, p1, A(-60), A(-44), TI, { d: 0.035 + sh, th: 0.08, rim: TIR, crown: 0.02, nu: 3, nv: 2 });
          panel(B, p0, p1, A(-43), A(-27.5), PRL, { d: 0.035 + sh, th: 0.1, we: 0.55, crown: 0.03, nu: 3, nv: 2 });
          const ix = (p1 - p0) * 0.12; panel(B, p0 + ix, p1 - ix, A(-41), A(-29.5), CRY, { d: 0.135 + sh, th: 0.07, bv: 0.03, rim: GOLD, crown: 0.1, cnu: 2, cnv: 3, e: (u, v) => v, aux: u => 0.15 + 0.7 * u }); }
        const rim = []; for (let x = 4.95; x <= 8.95; x += 0.13) rim.push(jp(x, sd > 0 ? aL : aR, 0.08)); sweep(B, rim, u => 0.07 * (1 - 0.5 * u * u), GOLD, 8, 0.5);
        for (let x = 5.3; x < 8.85; x += 0.2) { yield; const g = jp(x, sd > 0 ? aL : aR, 0.03), big = Math.round(x / 0.2) % 2 === 0; B.crystal(add(g, [0, -sd * 0.06, 0]), add(g, [-0.22, sd * 0.02, (big ? 0.95 : 0.55) * (1 - 0.3 * sstep(8, 8.9, x)) + 0.1 * hash(x * 3 + sd)]), big ? 0.075 : 0.05, ICE, { n: 5, seed: x + sd }); }
        // the jaw's armoured lip: a raised platinum bulwark along its edge, crystal-faced, hiding the mouth floor from the side
        const XL = [5.0, 5.95, 6.9, 7.85, 8.75]; for (let i = 0; i < XL.length - 1; i++) { yield; const p0 = XL[i] + 0.03, p1 = XL[i + 1] - 0.03;
          panel(B, p0, p1, A(-31), A(-14), TI, { d: 0.02, th: 0.1, rim: TIR, crown: 0.03, point: 0.25, nu: 3, nv: 3 });
          panel(B, p0 + 0.06, p1 - 0.06, A(-29), A(-17), CRY, { d: 0.12, th: 0.08, bv: 0.04, rim: GOLD, crown: 0.18, point: 0.25, cnu: 2, cnv: 3, nv: 3, e: (u, v) => v, aux: u => 0.15 + 0.7 * u }); }
      }
      const FL = (u, v) => { const x = lerp(5.0, 8.9, u), pL = jp(x, aL, 0), pR = jp(x, aR, 0); return add(lerp3(pL, pR, v), [0, 0, -0.32 * sin(v * PI) * (1 - u * u)]); }; yield;
      surfO(B, FL, 16, 8, () => COBM, { e: () => 0.1, a: () => 0.6 }, p => add(p, [0, 0, 2])); yield;
      for (let i = 0; i < 7; i++) { yield; const u = 0.06 + i * 0.13, pts = []; for (let j = 0; j <= 10; j++) pts.push(add(FL(u, j / 10), [0, 0, 0.02])); sweep(B, pts, () => 0.04, TIR, 5, 0.4); }
      { const pts = []; for (let i = 0; i <= 12; i++) pts.push(add(FL(i / 12 * 0.95, 0.5), [0, 0, 0.04])); sweep(B, pts, u => 0.09 * (1 - 0.5 * u), CH, 8, 0.4); }
    })); yield;
    /* the fore body (absolute): the machine core, collars, armour (cut round the reactors), the spine, conduits, the dorsal cradle, the
       pectoral mounts, the jaw's hinge housings */
    M.fore = yield* mkG(function* (B) {
      core(B, PV.mid - 0.3, PV.head + 0.3); yield;
      for (const x of SEGS) if (x < PV.head - 0.02 && x > PV.mid + 0.02) { collar(B, x, 0.09, 1); yield; }   // (v559 LM2: a slice a collar)
      const holes = [{ a0: -32, a1: 36, x0: REAC.x - 1.3, x1: REAC.x + 1.3 }, { a0: 144, a1: 212, x0: REAC.x - 1.3, x1: REAC.x + 1.3 }]; yield;
      yield* segArmour(B, PV.mid, PV.head, { holes }); yield;
      spine(B, PV.mid, PV.head, 3); yield;
      for (const a of [-12, 192]) conduit(B, PV.mid + 0.05, PV.head - 0.05, a * DEG, 0.08, 0.05, true); yield;
      for (const sd of [1, -1]) { yield; const A = a => (sd > 0 ? a : 180 - a) * DEG;
        // the reactor's seat: a heavy collar of three rings round the hole, gold bolts, struts out to the armour, hoses
        { const rn = hn(REAC.x, A(REAC.a / DEG)), rp0 = hpd(REAC.x, A(REAC.a / DEG), 0.0), ex = norm(sub([1, 0, 0], mul(rn, rn[0]))), ey = cross(rn, ex), back = p => { const P = prof(p[0]); let yn = p[1] / P.w, zn = (p[2] - P.zc) / P.h; if (zn < 0) zn /= belly(p[0]); return Math.atan2(sign(zn) * pow(abs(zn), PE / 2), sign(yn) * pow(abs(yn), PE / 2)); };
          surfO(B, (u, v) => { const a = v * TAU, q = add(rp0, add(mul(ex, cos(a) * 1.52), mul(ey, sin(a) * 1.52))), hpt = hpd(q[0], back(q), 0.03), top = add(q, mul(rn, 0.06)); return lerp3(top, hpt, u); }, 2, 48, () => TI, { e: u => (u < 0.2 ? 1 : 0), a: () => 0.5 }, p => sub(p, mul(rn, 3)));   // (v557 LM)
          const rim = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, q = add(rp0, add(mul(ex, cos(a) * 1.52), mul(ey, sin(a) * 1.52))); rim.push(hpd(q[0], back(q), 0.05)); } sweep(B, rim, () => 0.045, GOLD, 6, 0.6); }
        const rp = hpd(REAC.x, A(REAC.a / DEG), 0.0); onFrame(B, rp, hn(REAC.x, A(REAC.a / DEG)), [1, 0, 0], B2 => { bring(B2, 1.28, 0.12, 0.1, 0.03, TI, 80); B2.at([0, 0, 0.1]); bring(B2, 1.42, 0.05, 0.06, 0.02, GOLD, 80); B2.pop();
          for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.13; B2.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a) * 1.5, sin(a) * 1.5, 0.04]); B2.box([0, 0, 0], [0.16, 0.06, 0.06], 0.02, i % 2 ? GOLD : TI); B2.pop(); }
          for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; piston(B2, [cos(a) * 1.55, sin(a) * 1.55, 0.0], [cos(a) * 2.0, sin(a) * 2.0, -0.05], 0.06); } });
        // the fin's mount: a titanium housing, a gold ring, pistons
        const fp = hpd(FINR.x, A(FINR.a / DEG), 0.0); onFrame(B, fp, hn(FINR.x, A(FINR.a / DEG)), [1, 0, 0], B2 => { bring(B2, 0.5, 0.1, 0.1, 0.03, TI, 30); B2.at([0, 0, 0.08]); bring(B2, 0.62, 0.04, 0.05, 0.015, GOLD, 30); B2.pop(); B2.ell([0, 0, 0], [0.42, 0.42, 0.24], COBM, { seg: 18, rings: 6, th1: PI / 2 }); });
        for (const dx of [-0.6, 0.5]) piston(B, hpd(FINR.x + dx, A(FINR.a / DEG + 16), 0.08), hpd(FINR.x + dx * 0.4, A(FINR.a / DEG - 6), 0.22), 0.07);
        // the frozen fringe: crystal shards hanging from the lower flank under the chest (the concept's jagged underside)
        for (let x = PV.mid + 0.5; x < PV.head - 0.3; x += 0.42) { yield; if (abs(x - FINR.x) < 0.8) continue; const p = hpd(x, A(-40), 0.08), L = 0.55 + 0.5 * hash(x * 3.3 + sd); B.crystal(p, add(p, [-0.35, sd * 0.2, -L]), 0.09, CRY, { n: 5, thin: 0.45, up: [0, sd, 0], seed: x * 7 + sd }); }
        // the jaw's hinge housing and its gear
        const jh = hpd(PV.head - 0.1, A(-24), 0.06); onFrame(B, jh, [0, sd, 0], [1, 0, 0], B2 => { B2.ell([0, 0, 0], [0.36, 0.32, 0.14], TI, { seg: 16, rings: 6 }); B2.at([0, 0, 0.12]); gear(B2, 0.26, 12, 0.06); B2.pop(); });
      }
      // the dorsal cradle: a saddle of platinum and gold, a gold arch behind the oracle, flanking ice spires
      latheZ(B, [[-0.34, 1.1, COB], [-0.2, 1.04, TI, 1], [-0.06, 0.9, TI, 1], [0.04, 0.78, GOLD, 1], [0.12, 0.62, GOLD, 1], [0.18, 0.5, TI], [0.22, 0.24, TI]], TI, 36, sub(ORA, [0, 0, 0.12])); yield;
      for (let i = 0; i < 8; i++) { yield; const a = i / 8 * TAU; B.crystal(add(ORA, [cos(a) * 0.72, sin(a) * 0.72, -0.08]), add(ORA, [cos(a) * 1.2, sin(a) * 1.2, 0.42]), 0.09, CRY, { n: 5, thin: 0.45, seed: i * 3 }); }
      for (const sd of [1, -1]) { yield; B.crystal(add(ORA, [-0.6, sd * 0.9, -0.05]), add(ORA, [-1.7, sd * 1.7, 2.5]), 0.17, CRY, { n: 6, thin: 0.4, up: [0, sd, 0], seed: sd });
        B.crystal(add(ORA, [-0.25, sd * 0.78, -0.05]), add(ORA, [-0.8, sd * 1.3, 1.4]), 0.12, CRY, { n: 5, thin: 0.4, up: [0, sd, 0], seed: sd * 3 }); }
      yield* wildIce(B, PV.mid + 0.2, PV.head - 0.2, -25, 205, 20, 21, [[REAC.x - 1.45, REAC.x + 1.45, -40, 40], [REAC.x - 1.45, REAC.x + 1.45, 140, 220], [ORA[0] - 1.4, ORA[0] + 1.4, 55, 125], [FINR.x - 0.9, FINR.x + 0.9, -60, -15], [FINR.x - 0.9, FINR.x + 0.9, 195, 240]]); yield;
    }); yield;
    /* the mid body (relative to its pivot): armour over the back, the lower flanks open on the machinery (ribbed core, gears, pistons, hose
       bundles), the turbines' housings, windows with ribs */
    M.mid = yield* mkG(relG(pivot(PV.mid), function* (B) {
      core(B, PV.rear - 0.3, PV.mid + 0.3); yield;
      for (const x of SEGS) if (x < PV.mid - 0.02 && x > PV.rear + 0.02) { collar(B, x, 0.09, 1); yield; }
      const holes = [{ a0: 20, a1: 70, x0: WIN.x0, x1: WIN.x1 }, { a0: 110, a1: 160, x0: WIN.x0, x1: WIN.x1 }]; yield;
      yield* segArmour(B, PV.rear, PV.mid, { holes, open: 1 }); yield;
      spine(B, PV.rear, PV.mid, 3); yield;
      yield* wildIce(B, PV.rear + 0.2, PV.mid - 0.2, -15, 195, 13, 31, [[WIN.x0 - 0.1, WIN.x1 + 0.1, 15, 75], [WIN.x0 - 0.1, WIN.x1 + 0.1, 105, 165], [TURB2.x - 1.0, TURB.x + 1.0, -50, 0], [TURB2.x - 1.0, TURB.x + 1.0, 180, 230]]); yield;
      for (const sd of [1, -1]) { yield; const A = a => (sd > 0 ? a : 180 - a) * DEG;
        // (v557 LM) the pelvic fin's mount: a housing with a gold ring the fin's root sits in
        { const fp = hpd(PELV.x, A(PELV.a / DEG), 0.0); onFrame(B, fp, hn(PELV.x, A(PELV.a / DEG)), [1, 0, 0], B2 => { bring(B2, 0.34, 0.08, 0.08, 0.025, TI, 26); B2.at([0, 0, 0.06]); bring(B2, 0.42, 0.035, 0.04, 0.012, GOLD, 26); B2.pop(); B2.ell([0, 0, 0], [0.3, 0.3, 0.17], COBM, { seg: 16, rings: 5, th1: PI / 2 }); }); }
        // the open lower flank: a hose bundle with clamps, pistons, a gear train
        for (const [aa, r] of [[-8, 0.06], [-14, 0.05], [-40, 0.06]]) conduit(B, PV.rear + 0.1, PV.mid - 0.1, A(aa), 0.1, r, true);
        for (let i = 0; i < 3; i++) { yield; const x = PV.rear + 0.45 + i * 1.15; piston(B, hpd(x, A(-55), 0.1), hpd(x + 0.85, A(-48), 0.12), 0.06); }
        for (let i = 0; i < 4; i++) { yield; const x = PV.rear + 0.4 + i * 0.95, a = -64 + (i % 2) * 6; onFrame(B, hpd(x, A(a), 0.06), hn(x, A(a)), [1, 0, 0], B2 => gear(B2, 0.2 + 0.06 * (i % 2), 10 + 2 * (i % 2), 0.05)); }
        // under the window: ribbed machinery, gears, two pistons, a line of light; the window's frame and the ribs over it
        panel(B, WIN.x0, WIN.x1, A(22), A(68), DKR, { d: -0.01, th: 0.03, rim: COB, nu: 10 });
        for (let i = 0; i < 4; i++) { yield; const x = WIN.x0 + 0.35 + i * 0.68, p = hpd(x, A(45), 0.03); onFrame(B, p, hn(x, A(45)), [1, 0, 0], B2 => gear(B2, 0.24, 10, 0.05)); }
        for (const aa of [32, 58]) piston(B, hpd(WIN.x0 + 0.15, A(aa), 0.06), hpd(WIN.x1 - 0.15, A(aa), 0.06), 0.05);
        conduit(B, WIN.x0 + 0.1, WIN.x1 - 0.1, A(45) + sd * 0.07, 0.05, 0.03);
        const fr = []; for (let i = 0; i <= 32; i++) { yield; const u = i / 32, per = u * 4; let x, a; if (per < 1) { x = lerp(WIN.x0, WIN.x1, per); a = A(21); } else if (per < 2) { x = WIN.x1; a = lerp(A(21), A(69), per - 1); } else if (per < 3) { x = lerp(WIN.x1, WIN.x0, per - 2); a = A(69); } else { x = WIN.x0; a = lerp(A(69), A(21), per - 3); } fr.push(hpd(x, a, 0.12)); }
        sweep(B, fr, () => 0.06, GOLD, 8, 0.6);
        for (let i = 0; i < 4; i++) { yield; const x = WIN.x0 + 0.45 + i * 0.62, rb = []; for (let j = 0; j <= 10; j++) rb.push(hpd(x - j * 0.012, A(lerp(18, 72, j / 10)), 0.17)); sweep(B, rb, u => 0.06 * (1 - 0.3 * abs(u * 2 - 1)), TI, 8, 0.5); }
        // the turbines' housings: a lit dish, rings, louvres, a gold rim
        for (const T of [TURB, TURB2]) { yield; const tp = hpd(T.x, A(T.a / DEG), -0.05); onFrame(B, tp, hn(T.x, A(T.a / DEG)), [1, 0, 0], B2 => { latheZ(B2, [[-0.24, 0, DKG], [-0.22, 0.52, DKG], [0.06, 0.6, COB, 1], [0.16, 0.66, TI, 1], [0.22, 0.72, GOLD, 1], [0.16, 0.8, TI, 1], [0.02, 0.88, COB]], DKG, 56);
          for (let j = 0; j < 14; j++) { const a = j / 14 * TAU; B2.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a) * 0.95, sin(a) * 0.95, 0.06]); B2.box([0, 0, 0], [0.09, 0.035, 0.035], 0.012, j % 2 ? GOLD : TI); B2.pop(); } }); }
      }
    })); yield;
    /* the rear body and the peduncle: collars, armour, the spine; the peduncle's keels; the thrusters' pylons */
    /* (v554 LM) the rear body and the peduncle: the exposed mechanical spine (vertebra rings over the conduit bundle, the glowing core
       between them), the dorsal plates kept over the back, the third cryo turbine's pod on each flank */
    const BACK = ROWS.filter(r => r[0] >= 34 && r[1] <= 146);
    M.rear = yield* mkG(relG(pivot(PV.rear), function* (B) { core(B, PV.ped - 0.3, PV.rear + 0.3);
      yield* armour(B, PV.ped + 0.05, PV.rear + 0.25, { rows: BACK, step: 0.95, noBelly: true }); yield; spine(B, PV.ped, PV.rear, 3); yield; spineBundle(B, PV.ped - 0.1, PV.rear + 0.3, 1); yield;
      for (let x = PV.rear - 0.02; x > PV.ped + 0.2; x -= 0.56) { vertebra(B, x, 0.17, 1 - 0.12 * (PV.rear - x) / 3); yield; }
      yield* wildIce(B, PV.ped + 0.2, PV.rear - 0.2, 40, 140, 6, 41); yield;
      for (const sd of [1, -1]) { yield; const A = a => (sd > 0 ? a : 180 - a) * DEG;
        // the third turbine's pod: a platinum cowl standing off the rings on struts, a gold rim, louvres (its impeller turns in the draw)
        const tp = hpd(TURB3.x, A(TURB3.a / DEG), 0.3); onFrame(B, tp, hn(TURB3.x, A(TURB3.a / DEG)), [1, 0, 0], B2 => { latheZ(B2, [[-0.3, 0.2, COB], [-0.26, 0.4, TI, 1], [-0.06, 0.5, TI], [0.04, 0.56, GOLD, 1], [0.08, 0.6, TI, 1], [0.02, 0.66, COB], [-0.16, 0.44, DKG], [-0.2, 0, DKG]], DKG, 32);
          for (let j = 0; j < 10; j++) { const a = j / 10 * TAU; B2.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a) * 0.62, sin(a) * 0.62, -0.02]); B2.box([0, 0, 0], [0.07, 0.03, 0.05], 0.01, j % 2 ? GOLD : TI); B2.pop(); }
          for (let j = 0; j < 4; j++) { const a = j / 4 * TAU + PI / 4; strut(B2, [cos(a) * 0.36, sin(a) * 0.36, -0.28], [cos(a) * 0.5, sin(a) * 0.5, -0.5], 0.04, 0.035, TI); } }); } })); yield;
    M.ped = yield* mkG(relG(pivot(PV.ped), function* (B) { core(B, TAILX - 0.25, PV.ped + 0.3);
      yield* armour(B, TAILX + 0.15, PV.ped + 0.25, { rows: BACK, step: 0.8, noBelly: true }); yield; spine(B, TAILX + 0.1, PV.ped, 3); yield; spineBundle(B, TAILX + 0.1, PV.ped + 0.3, 0.8); yield;
      for (let x = PV.ped - 0.02; x > TAILX + 0.3; x -= 0.5) { vertebra(B, x, 0.15, 0.82 - 0.1 * (PV.ped - x) / 2); yield; }
      yield* wildIce(B, TAILX + 0.3, PV.ped - 0.2, 40, 140, 4, 51); yield;
      for (const zs of [1, -1]) { yield; const p0 = hpd(-8.4, zs > 0 ? PI / 2 : -PI / 2, 0.08); for (let i = 0; i < 3; i++) B.crystal(add(p0, [0.9 - i * 0.45, 0, 0]), add(p0, [-0.2 - i * 0.4, 0, zs * (0.6 - i * 0.12)]), 0.11, CRY, { n: 5, thin: 0.3, up: [0, 1, 0], seed: zs + i }); } })); yield;
    /* the flukes (relative to their pivot): a plated hub, two horizontal flukes each a platinum spar with gold joints carrying layered blades
       (pearl coverts over long ice-crystal blades), icicles on the trailing edge; two thrusters under the hub */
    M.fluke = yield* mkG(relG(pivot(TAILX), function* (B) { const c = pivot(TAILX);
      B.ell(add(c, [-0.1, 0, 0]), [0.8, 0.46, 0.38], COB, { seg: 22, rings: 10 }); yield;
      for (let i = 0; i < 4; i++) { yield; const x0 = c[0] - 0.75 + i * 0.4; B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [x0, 0, c[2]]); latheX(B, [[-0.12, 0.3, TI], [-0.08, 0.44 - i * 0.04, TI, 1], [0.0, 0.46 - i * 0.04, GOLD, 1], [0.08, 0.44 - i * 0.04, PRL, 1], [0.14, 0.3, PRL]], PRL, 22); B.pop(); }
      B.torX(add(c, [0.32, 0, 0]), 0.36, 0.05, GOLD, { seg: 22, rseg: 4 }); yield;
      for (const sg of [1, -1]) { yield;
        const R0 = add(c, [-0.3, sg * 0.3, 0]), R1 = add(c, [-1.4, sg * 1.75, 0.75]), R2 = add(c, [-2.6, sg * 3.15, 1.65]);
        strut(B, R0, R1, 0.12, 0.09, TI); strut(B, R1, R2, 0.09, 0.05, TI); B.ell(R1, [0.13, 0.13, 0.13], GOLD, { seg: 12, rings: 6 });
        const sp = s => (s < 0.5 ? lerp3(R0, R1, s * 2) : lerp3(R1, R2, s * 2 - 1));
        // the fluke's body: a pearl wing (a swept leading edge, a curved trailing edge) in two faces, a gold leading rim, three ice plates on top
        const LEp = u => add(c, [-0.2 - 2.4 * pow(u, 1.2), sg * (0.25 + 3.1 * u), 0.05 + 1.6 * pow(u, 1.3)]), TEp = u => add(c, [-1.25 - 1.5 * u + 0.4 * sin(u * PI), sg * (0.25 + 2.95 * u), 0.05 + 1.6 * pow(u, 1.3)]);
        const FB = (u, v) => lerp3(LEp(u * 0.97), TEp(u * 0.97), v), thk = (u, v) => 0.09 * (1 - 0.7 * u) * sin(PI * min(1, 0.15 + v * 0.85));
        for (const zs of [1, -1]) surfO(B, (u, v) => add(FB(u, v), [0, 0, zs * thk(u, v)]), 22, 8, () => (zs > 0 ? TI : TIR), { e: () => 0.2, a: u => u }, add(FB(0.5, 0.5), [0, 0, -zs]));
        const le = []; for (let i = 0; i <= 14; i++) le.push(LEp(i / 14 * 0.97)); sweep(B, le, u => 0.05 * (1 - 0.5 * u) + 0.012, GOLD, 6, 0.6);
        for (let i = 0; i < 3; i++) { yield; const u0 = 0.08 + i * 0.29, u1 = u0 + 0.24; surfO(B, (u, v) => add(FB(lerp(u0, u1, u), lerp(0.12, 0.8, v)), [0, 0, thk(lerp(u0, u1, u), lerp(0.12, 0.8, v)) + 0.03 + 0.06 * (1 - abs(u * 2 - 1)) * (1 - abs(v * 2 - 1))]), 3, 3, () => CRY, { e: (u, v) => v, a: u => 0.15 + 0.7 * u }, add(FB((u0 + u1) / 2, 0.45), [0, 0, -1])); }

        for (let i = 0; i < 11; i++) { yield; const s = 0.04 + i / 10 * 0.92, b = lerp3(LEp(s * 0.97), TEp(s * 0.97), 0.55), dir = norm([-1, sg * (0.1 + 0.5 * s), 0.1 + 0.55 * s]), w = norm(sub(TEp(min(1, s + 0.05)), TEp(max(0, s - 0.05))));
          blade(B, add(b, [0, 0, -0.02]), dir, sg > 0 ? w : mul(w, -1), (1.9 - 0.5 * s) * (0.9 + 0.2 * hash(i + sg)), 0.5, CRY, { shp: 1, curl: -0.03, nu: 8, nq: 4, inlay: true }); }
        for (let i = 0; i < 10; i++) { yield; const s = 0.1 + i / 9 * 0.85, b = add(TEp(s), [0.1, 0, -0.04]), L = 0.25 + 0.2 * hash(i * 3 + sg); B.crystal(b, add(b, [-0.06, 0, -L]), 0.04, ICE, { n: 4, seed: i + sg }); }
      }
    })); yield;
    /* a thruster (its nozzle opening along -x): a cobalt body, gold rings, a ribbed bell, a lit core */
    M.thr = mk(B => { latheX(B, [[0.55, 0, TI], [0.5, 0.16, TI, 1], [0.3, 0.22, GOLD, 1], [0.22, 0.2, COB], [-0.1, 0.22, COB], [-0.18, 0.26, GOLD, 1], [-0.25, 0.25, TIR], [-0.55, 0.34, TIR], [-0.6, 0.36, GOLD, 1], [-0.58, 0.3, DKG], [-0.3, 0.2, DKG], [-0.25, 0, DKG]], COB, 22); }); yield;
    M.thrG = mk(B => { B.ell([-0.32, 0, 0], [0.12, 0.24, 0.24], LIT, { seg: 14, rings: 6 }); B.ell([-0.45, 0, 0], [0.22, 0.2, 0.2], LIT, { seg: 12, rings: 5 }); }); yield;
    /* a frozen fin assembly (the right one; its root at the origin) */
    const mk3G = function* (f) { const BB = [GLM.builder(1), GLM.builder(1), GLM.builder(1)]; yield* f(BB); return BB.map(B => B.done()); };
    M.fin = yield* mk3G(BB => finAsm(BB, 1.2)); yield;
    M.fin2 = yield* mk3G(BB => finAsm(BB, 0.62, { n1: 9, n2: 8, n3: 6 })); yield;
    /* (v554 LM) a fringe of icicles (hanging from the origin down -z), swaying on the hull, the jaw and the fins */
    M.icl = mk(B => { const LL = [0.62, 0.36, 0.48, 0.26, 0.4, 0.2]; for (let i = 0; i < 6; i++) { const b = [(i - 2.5) * 0.075, (i % 2 ? 0.035 : -0.03), 0.04]; B.crystal(b, add(b, [-0.04 + 0.02 * hash(i), 0.02 * (hash(i + 3) - 0.5), -LL[i]]), 0.05 - 0.004 * i, ICE, { n: 5, seed: i * 3 + 1 }); }
      B.ell([0, 0, 0.03], [0.24, 0.07, 0.05], CRY, { seg: 10, rings: 4 }); });
    /* (v554 LM) the reactor's turning ring (a toothed gold ring set with lights) and the turbine's spinning rotor ring */
    M.reacR = mk(B => { B.torZ([0, 0, 0.16], 0.67, 0.026, GOLD, { seg: 48, rseg: 4, teeth: 24, tooth: 0.035 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.ell([cos(a) * 0.67, sin(a) * 0.67, 0.19], [0.03, 0.03, 0.025], NUC, { seg: 8, rings: 3 }); B.crystal([cos(a) * 0.58, sin(a) * 0.58, 0.16], [cos(a) * 0.46, sin(a) * 0.46, 0.17], 0.02, GOLD, { n: 4, thin: 0.5, seed: i }); } }); yield;
    /* the Glacial Reactor (its axis +z, outward): rings of gold, runes, platinum and ribbed titanium, a lit recess; apart the ice heart and
       its clear dome */
    M.reac = mk(B => { bring(B, 1.05, 0.13, 0.13, 0.035, GOLD, 96); B.at([0, 0, -0.05]); bring(B, 0.88, 0.07, 0.11, 0.02, RUNE, 88); B.pop(); B.at([0, 0, -0.14]); bring(B, 0.74, 0.06, 0.1, 0.02, TI, 80); B.pop();   // (v559 LM: rounder rings)
      latheZ(B, [[-0.4, 0, TIG], [-0.38, 0.62, TIG], [-0.22, 0.72, TIR], [-0.04, 0.95, TIR]], TIG, 80);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a) * 0.8, sin(a) * 0.8, 0.12]); B.box([0, 0, 0], [0.09, 0.055, 0.14], 0.02, i % 2 ? GOLD : TI); B.pop(); }
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4, pts = []; for (let j = 0; j <= 12; j++) { const u = j / 12, ph = u * PI; pts.push([cos(a) * 0.82 * cos(ph * 0.5), sin(a) * 0.82 * cos(ph * 0.5), 0.14 + 0.56 * sin(ph * 0.5)]); } sweep(B, pts, () => 0.035, GOLD, 6, 0.5); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26; B.crystal([cos(a) * 1.1, sin(a) * 1.1, 0.05], [cos(a) * 1.5, sin(a) * 1.5, 0.25], 0.07, CRYB, { n: 4, thin: 0.4, seed: i }); }
    }); yield;
    /* the heart: a faceted ice heart (two lobes and a point) */
    M.heart = mk(B => { for (const sd of [1, -1]) { B.at([0, sd * 0.17, 0.1]); gem(B, 0.27, NUC, 1, 0.25); B.pop(); } B.crystal([0, 0, 0.05], [0, 0, -0.52], 0.3, NUC, { n: 6, thin: 0.55, belly: 0.15, seed: 4, up: [1, 0, 0] }); }); yield;
    M.core2 = mk(B => B.ell([0, 0, 0], [0.2, 0.2, 0.2], LIT, { seg: 12, rings: 6 })); yield;
    M.dome = mk(B => B.ell([0, 0, 0], [0.78, 0.78, 0.52], SHELL, { th1: PI / 2, seg: 56, rings: 12 })); yield;
    /* the turbine's impeller (spins about +z): a hub, fourteen twisted blades, a shroud ring */
    M.imp = mk(B => { latheZ(B, [[-0.05, 0.18, TI], [0.1, 0.16, GOLD, 1], [0.2, 0.06, TI], [0.22, 0, NUC]], TI, 16);
      for (let j = 0; j < 14; j++) { const a = j / 14 * TAU; B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [0, 0, 0.04]); B.push([1, 0, 0], [0, cos(0.6), sin(0.6)], [0, -sin(0.6), cos(0.6)], [0.36, 0, 0]); B.box([0, 0, 0], [0.2, 0.06, 0.012], 0.008, j % 2 ? TI : SLN); B.pop(); B.pop(); }
      bring(B, 0.58, 0.035, 0.05, 0.012, GOLD, 56); }); yield;
    /* the crystal windows (see-through), one each side of the mid body (relative to its pivot) */
    M.win = mk(rel(pivot(PV.mid), B => { for (const sd of [1, -1]) { const A = a => (sd > 0 ? a : 180 - a) * DEG; surfO(B, (u, v) => hpd(lerp(WIN.x0 + 0.02, WIN.x1 - 0.02, u), lerp(A(21.5), A(68.5), v), 0.13), 12, 6, () => SHELL, { e: (u, v) => max(sstep(0.9, 1, abs(u * 2 - 1)), sstep(0.85, 1, abs(v * 2 - 1))) }, axisRef); } })); yield;
    /* the jaw's piston (a unit along +x: a sleeve and a rod), posed between its anchors each frame */
    M.piston = mk(B => { B.tube([0, 0, 0], [0.55, 0, 0], 0.08, 0.08, COB, { seg: 10, cap0: 'flat', cap1: 'flat' }); B.tube([0.5, 0, 0], [1, 0, 0], 0.048, 0.048, TI, { seg: 10, cap1: 'flat' }); B.torX([0.55, 0, 0], 0.08, 0.02, GOLD, { seg: 12, rseg: 4 }); }); yield;
    /* (v559 LM) the Oracle's meshes are built twice: at the fight's density (DQ 1) and dense for close-ups (DQ 1.8, D.MH), every count through sq() */
    const oraBuild = function* (M) {
    /* ---- the Glacial Oracle (relative to its waist at ORA; z up; she faces +x) ---- */
    /* (v555 LM) the torso: a sleek, very slender, almost alien figure in pearl porcelain (no plate armour): narrow hips under the skirt, a
       very narrow waist, a long ribcage, a small chest, narrow sloping shoulders, a long neck; gold filigree lines over it, a faint aether
       core glowing between the breasts with thin lit veins running from it, a thin gold belt; small rounded shoulder joints */
    const TK = [[0.2, 0.17, 0.12], [0.3, 0.188, 0.128], [0.39, 0.15, 0.106], [0.48, 0.112, 0.086], [0.57, 0.116, 0.088], [0.71, 0.14, 0.098], [0.86, 0.156, 0.107], [0.98, 0.16, 0.108], [1.1, 0.165, 0.098], [1.19, 0.14, 0.08], [1.25, 0.08, 0.066], [1.31, 0.062, 0.058], [1.42, 0.058, 0.056], [1.53, 0.062, 0.06]];   // (v556 LM: the neck shorter and fuller)
    const tkI = (z, c) => { if (z <= TK[0][0]) return TK[0][c]; for (let i = 0; i < TK.length - 1; i++) if (z <= TK[i + 1][0]) { const u = (z - TK[i][0]) / (TK[i + 1][0] - TK[i][0]), s2 = u * u * (3 - 2 * u); return lerp(TK[i][c], TK[i + 1][c], s2); } return TK[TK.length - 1][c]; };
    const TOR = (z, a, d) => { const c = cos(a), s = sin(a), w = tkI(z, 1), dp = tkI(z, 2), e = 2 / 2.3; let x = dp * sign(c) * pow(abs(c), e), y = w * sign(s) * pow(abs(s), e);
      const ay = abs(y), G2 = (p, q) => exp(-p * p - q * q);
      if (c > 0) x += c * (0.085 * (G2((y - 0.068) / 0.05, (z - 0.95) / 0.07) + G2((y + 0.068) / 0.05, (z - 0.95) / 0.07))   // (v558 LM: a fuller bust)
        + 0.011 * exp(-(((z - 1.215 + 0.06 * ay) / 0.016) ** 2)) * sstep(0.018, 0.04, ay) * (1 - sstep(0.1, 0.14, ay)));   // (the collarbones)
      if (c < 0) x -= 0.016 * G2((ay - 0.074) / 0.034, (z - 1.04) / 0.07);   // (the shoulder blades)
      if (c < -0.6) x += 0.006 * exp(-((y / 0.012) ** 2));   // (the spine's groove)
      const r = hypot(x, y) || 1, xs = 0.018 * sin(PI * cl((z - 0.4) / 1.0)) + 0.03 * max(0, z - 1.25);   // (a slight S-curve: the chest forward, the neck leaning on)
      const gz = lerp(1.45, 1.22, sstep(1.2, 1.3, z));   // (v556 LM: a healthy slender girth, 1.45x the v555 figure, the neck 1.2x)
      return [(x + (d || 0) * x / r) * gz + xs, (y + (d || 0) * y / r) * gz, z]; };
    ORH = TOR(0.975, 0, 0.045);
    M.oTorso = yield* mkG(function* (B) {
      for (const [u0, u1] of [[0, 0.5], [0.5, 1]]) { surfO(B, (u, v) => TOR(lerp(0.2, 1.55, lerp(u0, u1, u)), v * TAU), sq(23), sq(52), () => SKIN, { e: () => 0, a: u => lerp(u0, u1, u) }, p => [0, 0, p[2]]); yield; }   // (v559 LM2: in two halves, two slices)
      const fil = (pts, w) => sweep(B, pts, u => w * (1 - 0.4 * abs(u * 2 - 1)), GOLD, 4, 0.6), ring = (z, d, r, m) => { const pts = []; for (let i = 0; i <= 40; i++) pts.push(TOR(z, i / 40 * TAU, d)); sweep(B, pts, () => r, m || GOLD, 5, 0.6); }; yield;
      /* (v556 LM) elegant armour, close to her form: a sculpted breastplate (pearl-silver, gold rims and filigree) round a glowing ice heart */
      const BA = 1.42, bpU = (u, v) => TOR(lerp(0.8, 1.2, u), lerp(-BA, BA, v), 0.026 + 0.01 * sin(u * PI)); yield;
      surfO(B, bpU, 16, 28, () => ARM, { e: (u, v) => (v < 0.04 || v > 0.96 || u < 0.05 || u > 0.95 ? 1 : 0), a: u => u }, p => [0, 0, p[2]]); yield;
      fil([...Array(21)].map((_, i) => bpU(1, i / 20)), 0.011); yield; fil([...Array(21)].map((_, i) => bpU(0, i / 20)), 0.011); yield;
      for (let i = 1; i < 14; i++) for (const ue of [0.06, 0.94]) B.ell(TOR(lerp(0.8, 1.2, ue), lerp(-BA, BA, i / 14), 0.04 + 0.01 * sin(ue * PI)), [0.007, 0.007, 0.007], GOLD, { seg: sq(6), rings: sq(3) }); yield;   // (v558 LM: rivets along its rims)
      for (const sd of [1, -1]) { yield; fil([...Array(9)].map((_, i) => bpU(i / 8, sd > 0 ? 1 : 0)), 0.011);
        { const pp = (u, v) => TOR(lerp(0.86, 1.17, u), sd * lerp(0.16, 1.12, v), 0.05 + 0.014 * sin(u * PI) * sin(v * PI)); surfO(B, pp, 10, 12, () => ARM, { e: (u, v) => (u < 0.1 || u > 0.9 || v < 0.08 || v > 0.92 ? 1 : 0), a: () => 0.5 }, p => [0, 0, p[2]]);
          const per = []; for (let i = 0; i <= 24; i++) { const q = i / 24 * 4, u = q < 1 ? q : q < 2 ? 1 : q < 3 ? 3 - q : 0, v = q < 1 ? 0 : q < 2 ? q - 1 : q < 3 ? 1 : 4 - q; per.push(pp(u, v)); } fil(per, 0.008); }   // (a raised plate over each breast)
        fil([...Array(9)].map((_, i) => TOR(lerp(0.97, 1.16, i / 8), sd * lerp(0.18, 1.05, i / 8), 0.024)), 0.0045);   // (filigree from the heart over the breast)
        fil([...Array(9)].map((_, i) => TOR(0.9 - 0.03 * sin(i / 8 * PI), sd * lerp(0.14, 1.3, i / 8), 0.024)), 0.004);
        // (v558 LM: the shoulder caps went onto the arms: layered pauldrons that move with them)
        for (const z of [0.97, 1.08]) B.ell(TOR(z, sd * 1.2, 0.05), [0.008, 0.008, 0.008], GOLD, { seg: sq(6), rings: sq(3) }); }      // (v556 LM: the ice heart is drawn apart (M.oHeart), brighter)
      /* a fitted cincher of layered plates at the waist, gold between them */
      for (let j = 0; j < 4; j++) { yield; const z0 = 0.47 + j * 0.075, z1 = z0 + 0.07; surfO(B, (u, v) => TOR(lerp(z0, z1, u), v * TAU, 0.01 + 0.004 * j + 0.006 * sin(u * PI)), sq(3), sq(48), () => ARM, { e: (u) => (u < 0.12 || u > 0.88 ? 1 : 0), a: () => 0.5 }, p => [0, 0, p[2]]); ring(z1 + 0.003, 0.014 + 0.004 * j, 0.004); }
      ring(0.47, 0.012, 0.006); yield; ring(0.79, 0.024, 0.006); yield;
      /* the gorget: a crystal-and-gold necklace round the neck's base, pendants of ice hanging from it */
      ring(1.255, 0.012, 0.011); yield; ring(1.3, 0.008, 0.007); yield;
      for (let i = -4; i <= 4; i++) { yield; const a = i * 0.28, p = TOR(1.245 - 0.012 * abs(i), a, 0.02); B.ell(p, [0.009, 0.009, 0.009], GOLD, { seg: sq(6), rings: sq(3) }); B.crystal(p, add(p, [0.012, 0, -0.05 + 0.006 * abs(i)]), 0.01, CRY, { n: 4, thin: 0.6, up: [1, 0, 0], seed: i + 9 }); }
      /* layered tassets over the gown at the hips: two rows of gold-rimmed plates, the front open a little */
      for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) { yield; const a = (i - 4) * 0.42 + (row ? 0.21 : 0); if (abs(a) < 0.25 || abs(a) > 1.95) continue;
        const z0 = 0.4 - row * 0.07, top = TOR(z0, a, 0.03 + row * 0.014), out = norm([top[0], top[1], 0]), bot = add(top, add(mul(out, 0.11 + row * 0.02), [0, 0, -0.2 + row * 0.02]));
        plate(B, { c: [top, add(lerp3(top, bot, 0.33), mul(out, 0.012)), add(lerp3(top, bot, 0.67), mul(out, 0.02)), bot], nrm: out, w: u => 0.05 + 0.02 * u - 0.02 * sstep(0.85, 1, u), cup: -0.3, th: 0.012, nu: sq(5), nv: sq(3), mat: ARM, under: PRLU }); }
      fil([...Array(9)].map((_, i) => TOR(lerp(0.32, 0.47, i / 8), 0, 0.016)), 0.003); yield;
      // the lit veins and the choker
      for (const sd of [1, -1]) strip(B, [...Array(6)].map((_, i) => TOR(lerp(1.3, 1.5, i / 5), sd * 0.9, 0.001)), () => [1, 0, 0], 0.006, CH, 0.002); yield;
      ring(1.42, 0.003, 0.006); yield;
    }); yield;
    /* (v556 LM) the oracle's ice heart (its own item, glowing and blooming): a toothed gold ring, two faceted lobes and a point, at the origin
       facing +x */
    M.oHeart = mk(B => { B.torX([0, 0, 0], 0.062, 0.012, GOLD, { seg: sq(22), rseg: sq(3), teeth: 14, tooth: 0.012 }); B.torX([-0.004, 0, 0], 0.075, 0.006, GOLD, { seg: sq(22), rseg: sq(3) });
      for (const sd of [1, -1]) { B.at([0.012, sd * 0.02, 0.014]); gem(B, 0.036, NUC, 1, 0.25); B.pop(); }
      B.crystal([0.012, 0, 0.014], [0.018, 0, -0.075], 0.038, NUC, { n: 6, thin: 0.55, belly: 0.15, up: [1, 0, 0], seed: 4 }); });
    /* (v552 LV) the head: a polished platinum mask, a calm woman's face (brow, the bridge of the nose, cheekbones, closed lips, a small chin),
       gold filigree over it, glowing slits for eyes, set in a dark cobalt helm (a gold crest, platinum cheek guards, neck lames, swept-back
       fins with crystal inlays); the headpiece: a gold circlet, a winged gold diadem, a tall central ice spike and paired crystal tines */
    M.oHead = yield* mkG(function* (B) {
      B.ell([-0.05, 0, 0.03], [0.19, 0.14, 0.24], SKIN, { seg: sq(22), rings: sq(12) }); yield; B.ell([-0.15, 0, 0.13], [0.15, 0.115, 0.17], SKIN, { seg: sq(18), rings: sq(10) }); yield;   // (v555 LM: a sleek, long porcelain skull, no helm)
      const MW = z => 0.142 * (1 - 0.18 * sstep(0.1, 0.2, z)) - 0.094 * pow(sstep(-0.02, -0.235, z), 1.25), MD = z => 0.15 - 0.03 * sstep(0.0, -0.235, z) - 0.02 * sstep(0.1, 0.2, z), AM = 1.32; yield;
      const feat = (y, z) => { const ay = abs(y), G = (a, b) => exp(-a * a - b * b);
        const nose = exp(-((y / (0.016 + 0.012 * sstep(0.0, -0.06, z))) ** 2)) * (0.003 + 0.024 * sstep(0.07, -0.05, z)) * (1 - sstep(-0.05, -0.072, z));
        return nose - 0.017 * G((ay - 0.056) / 0.03, (z - 0.03) / 0.022) + 0.008 * G(0, (z - 0.075) / 0.022) * (1 - sstep(0.08, 0.13, ay)) + 0.012 * G((ay - 0.085) / 0.03, (z + 0.03) / 0.035)
          + 0.011 * G(y / 0.032, (z + 0.104) / 0.012) + 0.01 * G(y / 0.027, (z + 0.137) / 0.013) - 0.005 * G(y / 0.035, (z + 0.121) / 0.005) + 0.009 * G(y / 0.03, (z + 0.188) / 0.026) - 0.006 * G(y / 0.01, (z + 0.085) / 0.012); }; yield;
      const mask = (z, s, d) => { const a = s * AM, y = MW(z) * sin(a) / sin(AM), k = (cos(a) - cos(AM)) / (1 - cos(AM)); return [0.045 + MD(z) * k + feat(y, z) * min(1, k * 3) + (d || 0), y, z]; }; yield;
      const ms = t => sign(t) * pow(abs(t), 1.35), mz = u => lerp(-0.235, 0.2, u); yield;
      surfO(B, (u, v) => mask(mz(u), ms(v * 2 - 1)), sq(34), sq(32), () => ARM, { e: () => 0 }, [-0.2, 0, 0]); yield;
      const onM = (y, z, d) => { const w = MW(z), s = Math.asin(max(-0.999, min(0.999, y * sin(AM) / w))) / AM; return mask(z, s, d); }; yield;
      // the rim of the mask (gold) and its filigree: brows sweeping to the temples, cheekbone lines, a line down the forehead
      for (const sd of [1, -1]) { yield; sweep(B, [...Array(13)].map((_, i) => mask(mz(i / 12), sd, -0.004)), () => 0.009, GOLD, 5, 0.6);
        sweep(B, [...Array(8)].map((_, i) => onM(sd * lerp(0.012, 0.118, i / 7), 0.08 + 0.025 * sin(i / 7 * PI * 0.9) - 0.03 * pow(i / 7, 2), 0.003)), u => 0.0045 * (1 - 0.5 * u), GOLD, 4, 0.6);
        sweep(B, [...Array(7)].map((_, i) => onM(sd * lerp(0.075, 0.118, i / 6), lerp(-0.005, -0.1, i / 6), 0.003)), u => 0.004 * (1 - 0.5 * u), GOLD, 4, 0.6);
        // the eyes: glowing almond slits, a little raised at their outer corners
        strip(B, [...Array(7)].map((_, i) => onM(sd * lerp(0.026, 0.094, i / 6), 0.028 + 0.012 * (i / 6) + 0.004 * sin(i / 6 * PI), 0.001)), () => [1, 0, 0], 0.024, COB, 0.002);   // (v558 LM: the dark socket; the glowing eyes are their own item, M.oEyes)
        // (v558 LM) raised gold scrolls on the cheeks, a curl at the temple
        sweep(B, [...Array(10)].map((_, i) => { const u = i / 9, r = 0.03 * (1 - 0.7 * u), an = u * 4.2; return onM(sd * (0.075 + r * cos(an)), -0.045 + r * sin(an), 0.003); }), u => 0.0035 * (1 - 0.5 * u), GOLD, 4, 0.6);
        sweep(B, [...Array(8)].map((_, i) => { const u = i / 7; return onM(sd * lerp(0.03, 0.12, u), 0.004 - 0.05 * u + 0.03 * u * u, 0.003); }), u => 0.003 * (1 - 0.4 * u), GOLD, 4, 0.6);
        // a tear of ice under each eye
        B.crystal(onM(sd * 0.07, 0.005, 0.002), onM(sd * 0.075, -0.05, 0.004), 0.007, CRY, { n: 3, thin: 0.5, up: [1, 0, 0], seed: sd }); }
      sweep(B, [...Array(5)].map((_, i) => onM(0, lerp(0.19, 0.1, i / 4), 0.003)), () => 0.004, GOLD, 4, 0.6); yield;
      { const fg = onM(0, 0.12, 0.008); B.torX(add(fg, [-0.002, 0, 0]), 0.024, 0.005, GOLD, { seg: sq(16), rseg: sq(3), teeth: 8, tooth: 0.006 }); B.at(add(fg, [0.006, 0, 0])); gem(B, 0.024, CRY, 1, 0.2); B.pop(); }   // (v558 LM: a crystal gem in a gold setting)
      sweep(B, [...Array(6)].map((_, i) => onM(0, lerp(0.085, -0.06, i / 5), 0.004)), u => 0.0032 * (1 - 0.5 * u), GOLD, 4, 0.6); yield;   // (the nose line)
      sweep(B, [...Array(9)].map((_, i) => onM((i / 8 - 0.5) * 0.08, -0.17 - 0.02 * sin(i / 8 * PI), 0.003)), () => 0.003, GOLD, 4, 0.6); yield;   // (under the lips)
      M.oEyes = mk(B2 => { for (const sd of [1, -1]) { strip(B2, [...Array(9)].map((_, i) => onM(sd * lerp(0.03, 0.09, i / 8), 0.029 + 0.012 * (i / 8) + 0.0045 * sin(i / 8 * PI), 0.004)), () => [1, 0, 0], 0.017, NUC, 0.004);
        strip(B2, [...Array(7)].map((_, i) => onM(sd * lerp(0.088, 0.134, i / 6), 0.041 + 0.03 * (i / 6) * (i / 6), 0.004)), () => [0.6, sd * 0.6, 0.3], 0.007, NUC, 0.004); } }); yield;   // (v558 LM: the glowing light-blue eyes and their glow trails)
      /* (v558 LM) the hair cap: a sculpted volume of silk locks over the back and the sides of the skull (a hairline at the temples, round the
         ears, a smooth crown under the diadem), its lower edge in lobes where the locks part; yield; long locks fall at the temples */
      const cap = (a, e) => { const rm = 1 + (0.032 * pow(0.5 + 0.5 * sin(a * 14 + 0.6 * sin(e * 3)), 1.5) + 0.01 * sin(a * 37)) * cos(e); return [HC[0] + HR[0] * cos(e) * cos(a) * rm, HR[1] * cos(e) * sin(a) * rm, HC[2] + HR[2] * sin(e) * rm]; }; yield;
      surfO(B, (u, v) => { const e0 = lerp(-0.42 * PI, 0.5 * PI, u), am = lerp(0.36 * PI, 0.1 * PI, sstep(0.1 * PI, 0.36 * PI, e0)), a = lerp(am, TAU - am, v), e = e0 - pow(1 - u, 3) * 0.14 * PI * abs(sin(a * 6)); return cap(a, e); }, 18, 52, () => SILK, { e: () => 0, a: u => u }, [HC[0], 0, HC[2]]); yield;
      for (const sd of [1, -1]) for (const [x0, k] of [[-0.01, 1], [-0.1, 0.8]]) plate(B, { c: [[x0, sd * 0.16, 0.13], [x0 - 0.005, sd * 0.178, 0.02], [x0 - 0.01, sd * 0.18, -0.1], [x0 - 0.03, sd * 0.17, -0.24 * k]], nrm: [0.15, sd, 0], w: u => 0.034 * (1 - 0.65 * u * u), cup: -0.4, th: 0.012, nu: sq(8), nv: sq(3), mat: SILK, under: SILK, rimMat: SILK }); yield;
      // a gold crest line over the top, swept-back fins with crystal inlays
      sweep(B, [[0.13, 0, 0.215], [0.06, 0, 0.262], [-0.04, 0, 0.272], [-0.15, 0, 0.23], [-0.23, 0, 0.11], [-0.25, 0, -0.04]], u => 0.014 + 0.01 * sin(PI * u), GOLD, 6, 0.6); yield;
      for (const sd of [1, -1]) { yield;
        // (v555 LM: no cheek guards)
        blade(B, [-0.06, sd * 0.17, 0.16], [-0.75, sd * 0.32, 0.6], [0, 0, 1], 0.32, 0.05, ARM, { inlay: true, shp: 1, nu: 7, nq: 3, th: 0.012 }); }   // (v558 LM: one fin a side, set into the hair)
      // (v555 LM: no neck lames)
      // the headpiece: a gold circlet round the brow, a winged diadem on the forehead, a tall ice spike, paired crystal tines fanned back
      sweep(B, [...Array(33)].map((_, i) => { const t = i / 32 * TAU; return [-0.045 + 0.205 * cos(t), 0.184 * sin(t), 0.15 + 0.035 * cos(t)]; }), () => 0.014, GOLD, 6, 0.6); yield;
      for (const sd of [1, -1]) blade(B, [0.15, sd * 0.015, 0.175], [0.05, sd * 0.75, 0.66], [1, 0, 0], 0.2, 0.05, GOLD, { shp: 1, nu: 6, nq: 3, th: 0.012, plain: true }); yield;
      B.ell([0.15, 0, 0.19], [0.03, 0.03, 0.04], GOLD, { seg: sq(10), rings: sq(5) }); yield; B.at([0.175, 0, 0.19]); yield; gem(B, 0.022, NUC, 1, 0.1); yield; B.pop(); yield;
      B.crystal([0.145, 0, 0.2], [0.11, 0, 1.0], 0.052, CRY, { n: 6, belly: 0.22, base: 0.55, up: [1, 0, 0], seed: 2 }); yield;
      B.crystal([0.13, 0, 0.22], [0.04, 0, 0.62], 0.03, CRY, { n: 4, thin: 0.6, belly: 0.2, up: [1, 0, 0], seed: 5 }); yield;
      for (const sd of [1, -1]) for (let i = 1; i <= 3; i++) { yield; const t = sd * (0.5 + i * 0.42), b = [-0.045 + 0.205 * cos(t), 0.184 * sin(t), 0.15 + 0.035 * cos(t)], d = norm([-0.2 - 0.28 * i, sd * (0.32 + 0.16 * i), 1]), L = 0.78 - 0.15 * i;
        B.tube(b, add(b, mul(d, 0.07)), 0.022, 0.016, GOLD, { seg: sq(8), cap0: 'round' }); B.crystal(add(b, mul(d, 0.05)), add(b, mul(d, L)), 0.034 - 0.005 * i, CRY, { n: 5, thin: 0.55, belly: 0.25, up: [0, 0, 1], seed: i * 3 + sd });
        if (i < 3) B.crystal(add(b, mul(d, L * 0.45)), add(add(b, mul(d, L * 0.45)), mul(norm([-0.4, sd * 0.9, 0.5]), L * 0.32)), 0.014, CRY, { n: 4, thin: 0.5, up: [0, 0, 1], seed: i * 7 + sd }); }
    }); yield;
    /* (v555 LM) the arms: long and slender, pearl porcelain, a fine gold band at the elbow and a thin bracelet at the wrist, a lit vein down
       the forearm; the hand: a slim palm, long thin fingers (M.oPh, M.oTip: segments along -z) */
    /* (v556 LM) the arms, fuller (1.5x v555): pearl, a gold armlet; slim articulated vambraces (a gold-rimmed pearl plate down the forearm
       on gold bands, a small crystal fin); the gauntlet: a pearl back plate with gold trim and a gem */
    M.oUp = mk(B => { latheZ(B, [[-0.565, 0.0, SKIN], [-0.55, 0.04, SKIN], [-0.49, 0.044, SKIN], [-0.36, 0.055, SKIN], [-0.24, 0.066, SKIN], [-0.1, 0.075, SKIN], [0.0, 0.085, SKIN], [0.04, 0.0, SKIN]], SKIN, sq(18));
      B.torZ([0, 0, -0.13], 0.077, 0.01, GOLD, { seg: sq(18), rseg: sq(3) }); B.torZ([0, 0, -0.2], 0.071, 0.006, GOLD, { seg: sq(18), rseg: sq(3) }); B.torZ([0, 0, -0.48], 0.046, 0.007, GOLD, { seg: sq(16), rseg: sq(3) }); B.sph([0, 0, -0.56], 0.044, SKIN, 12);
      /* (v558 LM) a fitted pauldron following the deltoid: a rounded cap and three layered bands round the shoulder's outside (engraved,
         gold rims), a crystal accent; a couter at the elbow */
      B.ell([0, 0.012, 0.0], [0.108, 0.104, 0.085], ARM, { seg: sq(22), rings: sq(10), th1: PI * 0.56 }); B.torZ([0, 0.012, -0.004], 0.104, 0.008, GOLD, { seg: sq(24), rseg: sq(3) });
      for (let j = 0; j < 3; j++) { const z = -0.03 - j * 0.052, r = 0.112 - j * 0.011; plate(B, { c: [[r * 0.82, r * 0.32, z + 0.012], [r * 0.6, r * 0.98, z], [-r * 0.6, r * 0.98, z], [-r * 0.82, r * 0.32, z + 0.012]], nrm: [0, 1, 0.3], w: () => 0.03, cup: -0.35, th: 0.01, nu: sq(10), nv: sq(3), mat: ARM, under: PRLU }); }
      B.crystal([-0.01, 0.07, 0.04], [-0.07, 0.14, 0.17], 0.02, CRY, { n: 5, thin: 0.5, up: [1, 0, 0], seed: 3 }); B.crystal([-0.04, 0.08, 0.02], [-0.11, 0.15, 0.1], 0.013, CRY, { n: 4, thin: 0.5, up: [1, 0, 0], seed: 5 });
      B.ell([-0.034, 0, -0.56], [0.03, 0.05, 0.052], ARM, { seg: sq(14), rings: sq(7) }); B.torX([-0.05, 0, -0.56], 0.03, 0.005, GOLD, { seg: sq(14), rseg: sq(3) }); });
    M.oFore = mk(B => { latheZ(B, [[-0.5, 0.0, SKIN], [-0.49, 0.024, SKIN], [-0.45, 0.027, SKIN], [-0.33, 0.036, SKIN], [-0.17, 0.045, SKIN], [-0.05, 0.046, SKIN], [0.0, 0.043, SKIN], [0.012, 0.0, SKIN]], SKIN, sq(16));
      for (const [z, r] of [[-0.05, 0.05], [-0.25, 0.043], [-0.44, 0.032]]) B.torZ([0, 0, z], r, 0.007, GOLD, { seg: sq(16), rseg: sq(3) });
      plate(B, { c: [[0.0, 0.046, -0.04], [0.007, 0.054, -0.18], [0.007, 0.049, -0.32], [0.0, 0.035, -0.45]], nrm: [0, 1, 0], w: u => 0.04 - 0.012 * u, cup: 0.7, th: 0.009, nu: sq(6), nv: sq(3), mat: ARM, under: TIR });
      plate(B, { c: [[0.0, -0.046, -0.04], [0.007, -0.054, -0.18], [0.007, -0.049, -0.32], [0.0, -0.035, -0.45]], nrm: [0, -1, 0], w: u => 0.034 - 0.01 * u, cup: 0.7, th: 0.009, nu: sq(6), nv: sq(3), mat: ARM, under: TIR });
      for (const sd of [1, -1]) { const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([0.0, sd * (0.054 - 0.018 * u + 0.008 * sin(u * PI)), lerp(-0.04, -0.45, u)]); } sweep(B, pts, () => 0.005, GOLD, 4, 0.6); }
      B.crystal([-0.03, 0.04, -0.12], [-0.1, 0.066, 0.02], 0.013, CRY, { n: 4, thin: 0.5, up: [0, 1, 0], seed: 6 }); });
    /* (v558 LM) the gauntlet: a palm under a solid armoured back plate (engraved, gold rims, a gem), a gold knuckle guard; the claws: three
       armoured segments a finger (pearl-silver plates over a dark joint, gold knuckle rims), the last a curved talon ending in an ice point */
    M.oHand = mk(B => { B.sph([0, 0, 0], 0.016, SKIN, 10); B.ell([0.002, 0, -0.05], [0.013, 0.03, 0.052], SKIN, { seg: sq(14), rings: sq(7) });
      plate(B, { c: [[-0.012, 0, 0.004], [-0.018, 0, -0.03], [-0.018, 0, -0.065], [-0.014, 0, -0.096]], nrm: [-1, 0, 0], w: u => 0.026 + 0.01 * u, cup: 0.55, th: 0.007, nu: sq(6), nv: sq(4), mat: ARM, under: TIR });
      B.at([-0.024, 0, -0.045]); gem(B, 0.009, NUC, 0, 0.1); B.pop(); B.torZ([0, 0, 0.004], 0.019, 0.005, GOLD, { seg: sq(14), rseg: sq(3) });
      for (let i = 0; i < 4; i++) { B.ell([-0.004, (i - 1.5) * 0.016, -0.096], [0.011, 0.0085, 0.009], GOLD, { seg: sq(8), rings: sq(4) }); } });
    const CLS = (L, r0, r1) => mk(B => { latheZ(B, [[0.004, 0.0, COB], [0.0, r0 * 0.85, COB], [-0.008, r0, PRL], [-L * 0.6, (r0 + r1) / 2, PRL], [-L + 0.003, r1, PRL], [-L, 0.0, PRL]], PRL, sq(10));
      plate(B, { c: [[-r0 * 0.7, 0, -0.006], [-r0 * 0.95, 0, -L * 0.35], [-r1 * 0.95, 0, -L * 0.7], [-r1 * 0.7, 0, -L + 0.002]], nrm: [-1, 0, 0], w: u => lerp(r0, r1, u) * 1.05, cup: 0.8, th: 0.003, nu: sq(5), nv: sq(3), mat: ARM, under: TIR });
      B.torZ([0, 0, -0.004], r0 * 1.02, r0 * 0.22, GOLD, { seg: sq(10), rseg: sq(3) }); });
    M.oCl1 = CLS(0.05, 0.0105, 0.0095); M.oCl2 = CLS(0.044, 0.0095, 0.0085); yield;
    M.oClT = mk(B => { const P = [0, 1, 2, 3, 4, 5, 6].map(i => { const u = i / 6; return [0.026 * u * u, 0, -0.062 * u]; }); sweep(B, P.slice(0, 5), u => 0.0085 * (1 - 0.45 * u), PRL, 8, 0.4);
      B.torZ([0, 0, -0.003], 0.0088, 0.0019, GOLD, { seg: sq(10), rseg: sq(3) }); B.crystal(P[4], add(P[6], [0.012, 0, -0.012]), 0.0048, CRY, { n: 4, thin: 0.6, up: [1, 0, 0], seed: 7 }); });
    /* the halo: a great gold ring with runes inside and ice shards round it (two forms); its snowflakes are drawn apart (M.flake), rippling */
    M.halo = [1, 2].map(kk => mk(B => { bring(B, 1.0, 0.045, 0.035, 0.012, GOLD, sq(72)); bring(B, 0.86, 0.022, 0.025, 0.008, RUNE, sq(64)); bring(B, 1.12, 0.015, 0.02, 0.006, GOLD, sq(72));
      for (let i = 0; i < (kk === 2 ? 8 : 4); i++) { const a = i / (kk === 2 ? 8 : 4) * TAU + PI / 2; B.torZ([cos(a), sin(a), 0], 0.07, 0.012, GOLD, { seg: sq(14), rseg: sq(3) }); }
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + 0.13, l = i % 2 ? 0.16 : 0.3; B.crystal([cos(a) * 1.06, sin(a) * 1.06, 0], [cos(a) * (1.06 + l), sin(a) * (1.06 + l), 0], 0.025, CRY, { n: 4, thin: 0.5, seed: i }); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.ell([cos(a) * 0.93, sin(a) * 0.93, 0], [0.018, 0.018, 0.018], NUC, { seg: sq(6), rings: sq(3) }); } }));
    yield;   // (v555 LM: the cape is gone)
    // (v559 LM2: the hair's link meshes hairR / hairR2 / hairP are gone: the hair is spline ribbons now, M.hairS)
    /* (v554 LM) a ribbon's segment (along +x, 1 long, 1 wide at its root): silk in two faces with gold hems, twisting a little */
    M.ribS = mk(B => { for (const zs of [1, -1]) surfO(B, (u, v) => [u * 1.1 - 0.05, v - 0.5, zs * 0.004 + 0.09 * sin(v * PI)], 2, 6, () => SILK, { e: (u, v) => (abs(v * 2 - 1) > 0.82 ? 1 : 0), a: () => 0.5 }, [0.5, 0, -zs]); }); yield;
    /* (v554 LM) a robe panel's segment (hanging from the origin down -z, its face +x): pearl cloth on a pale lining, gold hems, a rune band */
    /* (v554 LM) the robe: continuous cloth relative to the belt (z 0 = the belt, faces +x). M.skirt: one lofted skirt wrapping the body, soft
       vertical folds deepening downward, flaring a little, ending at the saddle round her own legs, the back lifting into a short tail that
       hangs free behind her (no cloth ever lies on the whale's hull); a band of ice-blue embroidery and a gold hem. M.over: an overskirt open at the front, shorter, its own gold edges. Both sway as a whole on springs */
    /* (v555 LM) the gown: slim cloth hugging the hips (relative to the hip line, faces +x), falling in soft folds to the saddle (its hem
       above the hull, never on it), the back trailing a little; an ice-blue embroidered band, gold at the hem and the hips */
    const GW = (u, a) => { const bk = pow(max(0, -cos(a)), 2.6), tw = bk * u * u, r = (0.272 + 0.015 * u + 0.08 * u * u) * (1 + 0.085 * u * sin(a * 11 + 0.5) + 0.03 * u * sin(a * 5 + 1.1)), xs = lerp(0.68, 1, pow(u, 0.6));
      return [cos(a) * r * xs - tw * 0.16, sin(a) * r, -0.33 * u * (1 - 0.55 * tw) + 0.01 * u * sin(a * 3)]; };
    M.skirt = mk(B => { const A0 = v => v * TAU;
      surfO(B, (u, v) => GW(u, A0(v)), sq(14), sq(56), () => GOWN, { e: (u, v) => (u > 0.95 ? 1 : 0), a: u => u }, p => [p[0] * 0.2, p[1] * 0.2, p[2] + 0.3]);
      surfO(B, (u, v) => { const p = GW(u, A0(v)); return [p[0] * 0.97, p[1] * 0.97, p[2] + 0.004]; }, 14, 56, () => GOWNI, { e: () => 0, a: u => u }, p => [p[0] * 3, p[1] * 3, p[2]]);
      surfO(B, (u, v) => { const p = GW(lerp(0.84, 0.92, u), A0(v)), q = norm([p[0], p[1], 0]); return add(p, mul(q, 0.005)); }, 2, 56, () => CRY, { e: (u, v) => v, a: () => 0.5 }, p => [p[0] * 0.2, p[1] * 0.2, p[2]]);
      for (const [uu, rr] of [[0.995, 0.011], [0.005, 0.008]]) { const pts = []; for (let i = 0; i <= 64; i++) { const p = GW(uu, i / 64 * TAU), q = norm([p[0], p[1], 0]); pts.push(add(p, mul(q, 0.004))); } sweep(B, pts, () => rr, GOLD, 5, 0.6); } }); yield;
    };
    yield* oraBuild(M);
    /* (v559 LM2) the hair: smooth spline ribbons of satin like Gabriel's tail ribbons (one strip each, rewritten every frame along the lock's
       springy centre line: hairRib), each ending in a small ice-crystal pendant (M.hairGem) */
    M.hairS = []; for (let i = 0; i < 14; i++) { M.hairS.push(mk(B => B.surf((u, v) => [u, v, 0], HRN, HRV, () => SATIN, { e: (u, v) => v, a: u => u }))); if (i % 4 === 3) yield; }
    M.hairGem = mk(B => { B.crystal([0, 0, 0.012], [0, 0, -1], 0.2, CRY, { n: 6, thin: 0.5, belly: 0.3, seed: 5, up: [1, 0, 0] }); B.crystal([0, 0, 0.0], [0, 0, 0.32], 0.12, CRY, { n: 6, thin: 0.6, seed: 6, up: [1, 0, 0] });
      B.torZ([0, 0, 0.02], 0.19, 0.035, TI, { seg: 14, rseg: 4 }); B.ell([0, 0, 0.34], [0.07, 0.07, 0.07], TI, { seg: 8, rings: 4 }); }); yield;
    M.flake = mk(B => flake(B, 1)); yield;
    /* (v549 LV) a pillar of ice for Permafrost Prison and Exodus: a tall crystal with shards round its foot, standing on its base (+z up) */
    M.pillar = mk(B => { B.crystal([0, 0, -0.1], [0.05, 0.02, 2.7], 0.34, CRY, { n: 6, thin: 0.22, belly: 0.25, seed: 1 }); B.crystal([0, 0, 0.1], [0, 0, 1.9], 0.15, NUC, { n: 5, thin: 0.3, seed: 2 });
      for (let i = 0; i < 5; i++) { const an = i / 5 * TAU + 0.4, r0 = 0.28, l = 0.8 + 0.5 * ((i * 37) % 5) / 5; B.crystal([cos(an) * r0, sin(an) * r0, -0.1], [cos(an) * (r0 + l * 0.55), sin(an) * (r0 + l * 0.55), l * 1.1], 0.14 + 0.03 * (i % 2), CRY, { n: 5, thin: 0.25, seed: 3 + i }); }
      for (let i = 0; i < 4; i++) { const an = i / 4 * TAU + 1.1; B.crystal([cos(an) * 0.42, sin(an) * 0.42, -0.1], [cos(an) * 0.95, sin(an) * 0.95, 0.32], 0.1, ICE, { n: 4, seed: 9 + i }); } });
    const bsph = m => { let cx = 0, cy = 0, cz = 0; const n = m.nv; for (let i = 0; i < n; i++) { cx += m.pos[i * 3]; cy += m.pos[i * 3 + 1]; cz += m.pos[i * 3 + 2]; } cx /= n; cy /= n; cz /= n; let r = 0; for (let i = 0; i < n; i++) r = max(r, hypot(m.pos[i * 3] - cx, m.pos[i * 3 + 1] - cy, m.pos[i * 3 + 2] - cz)); m.bs = [cx, cy, cz, r]; };
    for (const k in M) { const v = M[k]; if (Array.isArray(v)) v.forEach(bsph); else bsph(v); if (v && v.nv > 3000) yield; }
    D.M = M; D.MH = null; D.nv = 0; D.ntri = 0; D.ntriH = 0; for (const k in M) for (const m of [].concat(M[k])) { D.nv += m.nv; D.ntri += m.ntri; }
    D.ready = true; D.msBuilt = nowMs();
    /* (v559 LM2) the dense close-up Oracle (DQ 1.8) is built on only when a close-up asks for it (stepH: DQ is set round each of its slices),
       never in the fight's build: the build time stays near v558's */
    yield;
    const MH = {}; yield* oraBuild(MH);
    for (const k in MH) { const v = MH[k]; if (Array.isArray(v)) v.forEach(bsph); else bsph(v); yield; }
    { let oL = 0, oH = 0; for (const k in MH) for (const m of [].concat(MH[k])) oH += m.ntri; for (const k in MH) for (const m of [].concat(M[k])) oL += m.ntri; D.ntriH = D.ntri - oL + oH; D.oraTri = [oL, oH]; }   // (ntriH: the close-up's count, the dense Oracle in place of the fight's)
    D.MH = MH;
  }
  function data() { return D || (D = { ready: false, up: false, it: null, ms: 0 }); }
  /* (v559 LM2) the build's slices. The v559 freeze: a build that threw once left a finished generator behind; the next ensure() (step(1e9))
     then spun on its next() for ever (done, never ready) and blocked the page. Now a throw or an early end drops the generator (the next
     try starts over) and the error goes to fail() */
  function step(ms) { const d = data(); if (d.ready) return true; if (typeof GLM === 'undefined') return false; d.it = d.it || gen(); const t0 = nowMs(), until = t0 + ms;
    try { while (!d.ready && nowMs() < until) { if (d.it.next().done && !d.ready) throw new Error('model build ended unfinished'); } } catch (e) { d.it = null; throw e; } finally { d.ms += nowMs() - t0; }
    return d.ready; }
  /* the dense close-up Oracle, carried on in the same generator after the model is ready (DQ 1.8 only while its slices run) */
  function stepH(ms) { const d = data(); if (!d.ready || D.MH || d.hFail || !d.it) return !!(D && D.MH); const t0 = nowMs(), until = t0 + ms; DQ = 1.8;
    try { while (!D.MH && nowMs() < until) { if (d.it.next().done) break; } } catch (e) { d.hFail = true; try { console.warn('Leviathan GL (close-up Oracle): ' + String(e && e.message || e)); } catch (e2) {} } finally { DQ = 1; d.msH = (d.msH || 0) + nowMs() - t0; }
    if (!D.MH && d.it && nowMs() < until) d.hFail = true;   // (ended without it: never ask again)
    return !!D.MH; }
  function eachMesh(f) { const M = D && D.M; if (!M) return; if (D.MH) for (const k in D.MH) { const v = D.MH[k]; if (Array.isArray(v)) v.forEach(f); else f(v); } for (const k in M) { const v = M[k]; if (Array.isArray(v)) v.forEach(f); else f(v); } }

  /* ================= the GPU's state ================= */
  let NOGL = false, FAIL = 0, RETRY = 0, LASTF = 0;
  const fail = e => { const t = nowMs(); if (t - LASTF > 20000) FAIL = 0; LASTF = t; if (++FAIL >= 3) NOGL = true; else RETRY = t + 1500; try { console.warn('Leviathan GL: ' + String(e && e.message || e)); } catch (e2) {} };
  const flag = k => { try { return typeof window !== 'undefined' ? window[k] : null; } catch (e) { return null; } };
  /* vNEXT HD: the new body (35b, LEVI_HD) stands before this one wherever it can be drawn; null: this model, as ever */
  const HDX = () => { const h = typeof LEVI_HD !== 'undefined' ? LEVI_HD : null; return h && h.on() ? h : null; };
  function usable() { return !!HDX() || usable0(); }
  function usable0() {
    if (NOGL || (RETRY && nowMs() < RETRY) || flag('__LV_GL') === 0 || typeof GLM === 'undefined' || !GLM.ok() || typeof RAZIEL_GL === 'undefined') return false;
    if (GLM.soft && !(flag('__LV_GL') === 1 || flag('__NG_GL') === 1)) return false;
    return true;
  }
  let IDLE = 0;
  function warm(who) { const h = HDX(); if (h && h.warm(who)) return true; return warm0(); }
  function release(who) { if (who && typeof LEVI_HD !== 'undefined' && LEVI_HD) LEVI_HD.release(who); }
  function warm0() {
    if (!usable0()) return false; const d = data(); if (d.up || IDLE) return true; IDLE = 1;
    const go = () => { const run = ms => { try { if (!step(ms)) return go(); if (!d.up) upload(); } catch (e) { fail(e); } IDLE = 0; };
      if (typeof requestIdleCallback === 'function') requestIdleCallback(dl => run(dl.didTimeout ? 3 : max(1, min(8, dl.timeRemaining() - 1))), { timeout: 200 }); else setTimeout(() => run(3), 30); };
    go(); return true;
  }
  function upload() { const d = data(); if (d.up || !d.ready || !GLM.ok()) return; const items = [], MH0 = D.MH; D.MH = null;   // (v559 LM: the dense close-up Oracle is not uploaded up front; it goes up on its first close-up draw)
    try { eachMesh(mesh => items.push({ mesh, R0: new Float32Array([0.001, 0, 0]), R1: new Float32Array([0, 0.001, 0]), R2: new Float32Array([0, 0, 0.001]), T: new Float32Array(3), alpha: 1, glow: 0, kind: 0, wear: 1 }));
    GLM.render(4, 4, { px: [1, 0, 0], py: [0, 1, 0], pd: [0, 0, 1], cl: [1, 0, 1, 0], v: [0, 0, 1], lk: [0, 0, 1], ls: [0, 0, 1], lr: [1, 0, 0], up: [0, 0, 1], low: lowFx(), t: 0 }, items); d.up = true; } finally { D.MH = MH0; } }
  function ensure(full) { if (!usable0()) return false; const d = data(); if (!d.ready) { try { step(1e9); } catch (e) { fail(e); return false; } } if (full && d.ready) stepH(1e9); return d.ready; }   // (v559 LM2: full: the close-up Oracle too (tests, studio))
  /* free the GPU's copies (the moves call it when no Leviathan is left in the fight); the meshes stay built */
  function free() { if (!D || !D.M || typeof GLM === 'undefined' || !GLM.free) return; try { eachMesh(m => GLM.free(m)); } catch (e) {} D.up = false; }

  /* ================= the pose ================= */
  /* P: k, t, yaw (its heading about z), pitch / roll (the whole body), bob, wave (the swimming wave's phase), amp (its size), swim (0..1),
     head [yaw, pitch] (the head leading toward a target), jaw (0..1 open), breath, reactor (its glow), fin [right, left] strokes (added),
     fluke (an added pitch), ora { arms [r, l] (0 hanging .. 1 raised), reach (0..1 forward), look, glow }, frost (glow2: frost creeping),
     spill (0..1: dissolving into frost), glow, alpha, live (0..1 the idle life laid over it) */
  function idlePose(k, t) { return { k, t, yaw: 0, pitch: 0, roll: 0, bob: 0, wave: t * 1.6, amp: 0.05, swim: 0, head: [0, 0], jaw: 0.75, breath: sin(t * 1.2), reactor: 0.85, fin: [0, 0], fluke: 0, ora: { arms: [0, 0], reach: 0, look: 0, glow: 0.6 }, frost: 0, spill: 0, glow: 0 }; }
  /* its life: the secondary motion laid over any pose (a hover bob and drift, a slow roll, the fins sculling, the oracle swaying, its hair
     and ribbons trailing); P.live scales it so a power's pose reads */
  function life(P) {
    const t = P.t || 0, lv = P.live == null ? 1 : cl(P.live), sw = cl(P.swim || 0), s1 = sin;
    return { bob: (0.26 * s1(t * 0.8) + 0.07 * s1(t * 1.9 + 0.6)) * lv, roll: (0.045 * s1(t * 0.53) + 0.015 * s1(t * 1.4)) * lv, pitch: (0.03 * s1(t * 0.71 + 1) + 0.02 * s1(t * 1.6)) * lv,
      amp: 0.025 * lv + 0.07 * sw, fin: [(0.16 * s1(t * 1.3) + 0.05 * s1(t * 2.9)) * lv + 0.35 * sw * s1(t * 3.2), (0.16 * s1(t * 1.3 + 0.4) + 0.05 * s1(t * 2.7 + 1)) * lv + 0.35 * sw * s1(t * 3.2 + 0.3)],
      jaw: 0.04 * (0.5 + 0.5 * s1(t * 0.9)) * lv, sway: (0.07 * s1(t * 0.9) + 0.03 * s1(t * 0.31 + 1.3)) * lv, look: (0.25 * s1(t * 0.37) + 0.1 * s1(t * 1.1)) * lv, nod: (0.06 * s1(t * 0.61 + 2) + 0.03 * s1(t * 1.7)) * lv,
      arm: [(0.05 * s1(t * 0.8) + 0.03 * s1(t * 1.9 + 0.4)) * lv, (0.05 * s1(t * 0.8 + 2.1) + 0.03 * s1(t * 1.7 + 1.1)) * lv], hair: t * 1.7, halo: t * 0.22, reac: 0.12 * s1(t * 2.1), lv };
  }
  /* (v554 LM) a damped spring toward x (w its stiffness in rad/s, z its damping ratio: under 1 it overshoots and settles); its state S[k];
     S.snap puts it at its target */
  function spr(S, k, x, w, z, dt) { let s = S[k]; if (!s) s = S[k] = { x, v: 0 }; else if (S.snap) { s.x = x; s.v = 0; }
    else if (dt > 0) { const n = dt > 0.017 ? 3 : 1, h = dt / n; for (let i = 0; i < n; i++) { s.v += (w * w * (x - s.x) - 2 * z * w * s.v) * h; s.x += s.v * h; } } return s.x; }
  const wrapA = a => a - TAU * Math.round(a / TAU), ZERO3 = [0, 0, 0], MENU = {};
  /* a turn whose z axis is z (its x as near xh as it can be) */
  const frameZ = (z, xh) => { z = norm(z); let x = sub(xh, mul(z, dot(z, xh))); if (len(x) < 1e-4) x = cross(z, [0, 1, 0]); x = norm(x); const y = cross(z, x); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };
  /* a turn with its columns scaled (a unit mesh stretched: x along a chain's link, y its width, z its thickness) */
  /* (v559 LM2) rewrite a hair ribbon's strip (Gabriel's ribbons' way, 02f8 buildRibbon): a Catmull-Rom spline through the lock's control points
     C (its springy chain, the oracle's frame), the flat band's side carried from the chain's frames S (lerped, kept square to the path) and
     twisted a little more along it (tw(u)), its half width hw(u); a shallow arch across (cup: the satin's sheen runs along the folds), the
     normals following the arch. Fills mesh.bs and pushes the new geometry to the GPU. Returns the end point and its tangent (the pendant) */
  const RBP = new Float64Array((HRN + 1) * 3), RBS = new Float64Array((HRN + 1) * 3);
  function hairRib(mesh, C, S, hw, tw, cup) {
    const nC = C.length, P = mesh.pos, Nr = mesh.nrm, NU = HRN;
    for (let i = 0; i <= NU; i++) { const x = i / NU * (nC - 1), k = min(nC - 2, floor(x)), f = x - k, f2 = f * f, f3 = f2 * f, a = C[max(0, k - 1)], b = C[k], c = C[k + 1], d = C[min(nC - 1, k + 2)], sa = S[k], sb = S[k + 1];
      for (let e = 0; e < 3; e++) { RBP[i * 3 + e] = 0.5 * (2 * b[e] + (c[e] - a[e]) * f + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * f2 + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * f3); RBS[i * 3 + e] = sa[e] + (sb[e] - sa[e]) * f; } }
    let cx = 0, cy = 0, cz = 0; const nv = (NU + 1) * (HRV + 1);
    for (let i = 0; i <= NU; i++) { const i0 = max(0, i - 1) * 3, i1 = min(NU, i + 1) * 3, u = i / NU;
      let tx = RBP[i1] - RBP[i0], ty = RBP[i1 + 1] - RBP[i0 + 1], tz = RBP[i1 + 2] - RBP[i0 + 2]; const tl = hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      let sx = RBS[i * 3], sy = RBS[i * 3 + 1], sz = RBS[i * 3 + 2]; const sd = sx * tx + sy * ty + sz * tz; sx -= tx * sd; sy -= ty * sd; sz -= tz * sd; const sl = hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
      const ta = tw(u), ca = cos(ta), sn = sin(ta), bx = ty * sz - tz * sy, by = tz * sx - tx * sz, bz = tx * sy - ty * sx;   // (T x side: the band's face normal)
      const qx = sx * ca + bx * sn, qy = sy * ca + by * sn, qz = sz * ca + bz * sn, nx = bx * ca - sx * sn, ny = by * ca - sy * sn, nz = bz * ca - sz * sn, w = hw(u), px = RBP[i * 3], py = RBP[i * 3 + 1], pz = RBP[i * 3 + 2];
      for (let j = 0; j <= HRV; j++) { const sv = j / HRV * 2 - 1, q = sv * w, h = cup * w * (1 - sv * sv), vi = (j * (NU + 1) + i) * 3, x = px + qx * q + nx * h, y = py + qy * q + ny * h, z = pz + qz * q + nz * h;
        let mx = nx + qx * 2 * cup * sv, my = ny + qy * 2 * cup * sv, mz = nz + qz * 2 * cup * sv; const ml = hypot(mx, my, mz) || 1;
        P[vi] = x; P[vi + 1] = y; P[vi + 2] = z; Nr[vi] = mx / ml; Nr[vi + 1] = my / ml; Nr[vi + 2] = mz / ml; cx += x; cy += y; cz += z; } }
    cx /= nv; cy /= nv; cz /= nv; let rr = 0; for (let i = 0; i < nv; i++) rr = max(rr, hypot(P[i * 3] - cx, P[i * 3 + 1] - cy, P[i * 3 + 2] - cz)); mesh.bs = [cx, cy, cz, rr];
    if (mesh.gl && GLM.touchGeo) GLM.touchGeo(mesh);
    const e = NU * 3, e0 = (NU - 1) * 3; return [[RBP[e], RBP[e + 1], RBP[e + 2]], norm([RBP[e] - RBP[e0], RBP[e + 1] - RBP[e0 + 1], RBP[e + 2] - RBP[e0 + 2]])];
  }
  const colS3 = (R, a, b, c) => [R[0] * a, R[1] * b, R[2] * c, R[3] * a, R[4] * b, R[5] * c, R[6] * a, R[7] * b, R[8] * c], colS = (R, c) => colS3(R, 1, 1, c);
  /* the icicle fringes: [frame (0 the fore body, 1 the mid body, 2 the jaw), x, angle (degrees), off the hull, a turn about z, size] */
  const ICL = [[0, 4.25, -44, 0.1, 0, 1], [0, 1.75, -46, 0.1, 0.3, 1.1], [0, 0.95, -48, 0.1, -0.2, 0.9], [0, 0.15, -50, 0.1, 0.2, 1], [1, -1.0, -58, 0.1, 0, 0.9], [1, -2.2, -56, 0.1, 0.4, 0.8], [1, -3.4, -54, 0.1, -0.3, 0.8], [2, 6.0, -62, 0.06, 0, 0.75], [2, 7.3, -62, 0.06, 0.3, 0.62]];
  const VENT = [-0.78, 0.24, 0.36];   // (the flukes' thruster vents, on their hub, nozzles back and up)

  /* ================= drawing ================= */
  const LW = norm([-0.5, 0.42, 0.78]), SBW = norm([-0.25, -0.3, 0.92]), RIMW = norm([0.6, -0.68, 0.4]), PXW = [1, 0, 0], PYW = [0, SE, -CE], PDW = [0, CE, SE], UPW = [0, 0, 1];
  const RIMC = [0.62, 0.92, 1.5], AMBC = [1.3, 1.38, 1.5], OUTC = [0.016, 0.03, 0.07], GLCAP = 1600;
  const POOL = [], ITEMS = [], TRANS = []; let NP = 0;
  const item = () => { const g = POOL[NP] || (POOL[NP] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); NP++; return g; };
  const STATS = { ms: 0, n: 0, items: 0, W: 0, H: 0 }, RES = { k: 1 };
  const ROOTO = [0, 0, 3.2];
  /* o: X, Y (the floor point under its middle, on screen), K (px a model unit), P (a pose; idlePose by default), k, alpha, ink, low, scale.
     Returns screen points ({ mouth, mouthDir, head, eye, reac [r, l], tail, flukes [r, l], fins [r, l], ora, oraHead, hands [r, l], halo,
     bb, unit }) or null when it cannot draw */
  function draw(c, o) {
    if (!o.dry) { const h = HDX(), r = h ? h.draw(c, Object.assign({}, o, { P: o.P || idlePose(o.k || 3, o.t || 0) })) : null; if (r) return r; if (!ensure()) return null; }   /* vNEXT HD */
    const d = data(); if (!d.ready || NOGL) return null;
    try {
      const P = o.P || idlePose(o.k || 3, o.t || 0), k = P.k || o.k || 3, t = P.t || 0, s = o.scale || 1, sw = WS * s, K = o.K, kk = K / WS, X0 = o.X, Y0 = o.Y, M = D.M, low = lowFx() || o.low;
      const L = life(P), A = P.ora || {}, frost = P.frost || 0, spill = P.spill || 0, glow = P.glow || 0;
      /* (v554 LM) the springs of the secondary motion: their state kept on the pose (P._sec), stepped by P.t; a jump in time (or the first
         frame, or P.ora.snap) puts every spring at its target */
      const S = P._sec || (P._sec = {}); let dt = 0; if (S.t0 == null || t < S.t0 - 1e-6 || t - S.t0 > 0.5 || A.snap) S.snap = 1; else { dt = min(0.05, t - S.t0); S.snap = 0; } S.t0 = t;
      const SQ = S.q || (S.q = {}); SQ.snap = S.snap;   // (the springs' own bag)
      const swim = cl(P.swim || 0), rec = cl(P.recoil || 0), wind = P.wind || ZERO3, stroke = P.stroke == null ? 0.25 + 0.75 * swim : P.stroke, flb = P.flukeBeat == null ? 0.3 + 0.7 * swim : P.flukeBeat;
      const turbo = min(2, P.turbo == null ? swim : P.turbo), pump = P.pump == null ? 0.3 : P.pump;
      /* the root's motion between frames (or given): its turning rate and its vertical speed, the drivers of the inertia below */
      const yaw0 = P.yaw || 0, lift = (P.bob || 0) + L.bob;
      let turn = P.turn, vz = P.vz; if (turn == null) turn = dt > 0 && S.yw != null ? wrapA(yaw0 - S.yw) / dt : (S.snap ? 0 : S.tu || 0); if (vz == null) vz = dt > 0 && S.lz != null ? (lift - S.lz) / dt : (S.snap ? 0 : S.vv || 0);
      if (dt > 0 || S.snap) { S.yw = yaw0; S.lz = lift; S.tu = turn; S.vv = vz; }
      const tuS = spr(SQ, 'tu', max(-3, min(3, turn)), 7, 0.9, dt), vzS = spr(SQ, 'vz', max(-6, min(6, vz)), 7, 0.9, dt);
      const Rroot = mm(rz(yaw0), mm(rx((P.roll || 0) + L.roll - 0.06 * tuS), ry((P.pitch || 0) + L.pitch - 0.07 * rec)));
      const W3 = p => { const q = add(mv(Rroot, sub(p, ROOTO)), ROOTO); return [q[0] * sw, q[1] * sw, (q[2] + lift) * sw]; };
      const SX = w => X0 + w[0] * kk, SY = w => Y0 + (w[1] * SE - w[2] * CE) * kk, scr = p => { const w = W3(p); return [SX(w), SY(w)]; };
      ITEMS.length = 0; TRANS.length = 0; NP = 0; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
      const box = (p, r) => { const w = W3(p), x = SX(w), y = SY(w), rr = r * K * s; if (x - rr < bx0) bx0 = x - rr; if (x + rr > bx1) bx1 = x + rr; if (y - rr < by0) by0 = y - rr; if (y + rr > by1) by1 = y + rr; };
      /* put a mesh in a section's frame F ({ R, T } in model space): Rl / Tl its turn and place within the section, mirrored to the left flank
         (Rl may carry a scale per axis: the bounds grow with its longest axis) */
      const put = (mesh, F, Rl, Tl, sc, op, mir) => { const g = item(), Rp = mm(F.R, mir ? mm(MY, Rl) : Rl), Tp = add(F.T, mv(F.R, mir ? [Tl[0], -Tl[1], Tl[2]] : Tl)), Rm = mm(Rroot, Rp), Tw = W3(Tp), z = sw * (sc || 1);
        for (let i = 0; i < 3; i++) { g.R0[i] = Rm[i * 3] * z; g.R1[i] = Rm[i * 3 + 1] * z; g.R2[i] = Rm[i * 3 + 2] * z; g.T[i] = Tw[i]; }
        g.mesh = mesh; g.br = op && op.br ? 1 : 0; g.alpha = op && op.alpha != null ? op.alpha : 1; g.glow = (op && op.glow != null ? op.glow : glow); g.glow2 = op && op.glow2 != null ? op.glow2 : frost; g.spill = spill; g.kind = op && op.kind || 0; g.wear = op && op.wear || 1; g.fx = 0; g.first = 0; g.cnt = 0; g.outline = !(op && op.noInk);
        (g.alpha < 0.995 ? TRANS : ITEMS).push(g);
        if (mesh.bs) { const bs = mesh.bs, ax = max(hypot(Rl[0], Rl[3], Rl[6]), hypot(Rl[1], Rl[4], Rl[7]), hypot(Rl[2], Rl[5], Rl[8])), c3 = add(Tp, mv(mir ? mm(MY, Rl) : Rl, mul(bs, sc || 1))); box(add(F.T, mv(F.R, sub(c3, F.T))), bs[3] * (sc || 1) * ax * 1.04 + 0.05); }
        return g; };
      /* the sections: the fore body fixed, the head turning and nodding toward its target, the tail chain bending in the vertical wave (head
         first, the flukes last), (v554 LM) bending sideways into a turn and lagging behind a rise or a dive on springs (a whip as it stops) */
      const wv = P.wave == null ? t * 1.6 : P.wave, amp = (P.amp == null ? 0.05 : P.amp) + L.amp, WK = [0.5, 0.8, 1.05, 1.3, 1.7];
      const lat = [0, 1, 2, 3].map(i => spr(SQ, 'la' + i, -tuS * [0.05, 0.065, 0.08, 0.09][i] + wind[1] * 0.004 * i, [8, 6.5, 5.5, 4.5][i], 0.42, dt));
      const vl = [0, 1, 2, 3].map(i => spr(SQ, 'vl' + i, -vzS * [0.015, 0.025, 0.035, 0.05][i], [8, 6.5, 5.5, 4.5][i], 0.42, dt));
      const th = WK.map((w, i) => amp * w * sin(wv - (i + 1) * 0.85) + [0, 0.03, 0.09, 0.16, 0.2][i] + (i < 4 ? vl[i] : 0));   // (the tail held raised, sweeping up to the flukes)
      th[3] += flb * 0.14 * sin(wv - 4.3) + flb * 0.06 * sin(wv * 2 - 5.1);   // (the fluke's own beat, lagging the peduncle)
      const hy = ((P.head && P.head[0]) || 0) + spr(SQ, 'hl', tuS * 0.1, 8, 0.7, dt), hpch = ((P.head && P.head[1]) || 0) - th[0] * 0.25 + L.nod * 0.3 - spr(SQ, 'hv', vzS * 0.03 + rec * 0.2, 9, 0.5, dt);
      const F0 = { R: I3, T: [0, 0, 0] }, FH = { R: mm(rz(hy), ry(hpch)), T: HP };
      const FM = { R: mm(rz(lat[0]), ry(th[0])), T: pivot(PV.mid) }, chain = (Fp, x0, x1, a, b) => { const R = mm(Fp.R, mm(rz(b), ry(a))); return { R, T: add(Fp.T, mv(Fp.R, sub(pivot(x1), pivot(x0)))) }; };
      const FR_ = chain(FM, PV.mid, PV.rear, th[1], lat[1]), FP = chain(FR_, PV.rear, PV.ped, th[2], lat[2]), FF = chain(FP, PV.ped, TAILX, th[3] + (P.fluke || 0), lat[3]);
      const jaw = max(0, min(1.12, spr(SQ, 'jw', cl((P.jaw || 0) + L.jaw + rec * 0.12), 16, 0.4, dt))), FJ = { R: mm(FH.R, ry(jaw * 1.1)), T: add(HP, mv(FH.R, mul(sub(JAW, HP), HS))) };   // (v551 LV: the head and jaw drawn 1.14x about the neck: the great skull of the concept)
      const br = 1 + (P.breath || 0) * 0.012, BR = [1, 0, 0, 0, br, 0, 0, 0, br];
      put(M.fore, F0, BR, [0, 0, 0], 1, { glow: 1.2, glow2: 0.8 }); put(M.head, FH, I3, [0, 0, 0], HS, { glow2: frost + 0.2 * jaw }); put(M.jaw, FJ, I3, [0, 0, 0], HS, { glow2: frost + jaw });
      put(M.mid, FM, I3, [0, 0, 0], 1, { glow: 1.2, glow2: 0.8 }); put(M.rear, FR_, I3, [0, 0, 0], 1, { glow: 1.2, glow2: 0.8 }); put(M.ped, FP, I3, [0, 0, 0], 1, { glow: 1.2, glow2: 0.8 }); put(M.fluke, FF, I3, [0, 0, 0]);
      /* the jaw's pistons: from the hinge housing on the body to the jaw's side, sliding as it opens */
      for (const mir of [false, true]) { const a0 = hpd(PV.head - 0.45, -38 * DEG, 0.1), jl = mul(sub(hpd(5.75, -40 * DEG, 0.08), JAW), HS), a1 = add(FJ.T, mv(FJ.R, jl)), dv = sub(a1, a0), l = len(dv);
        const x = norm(dv), y0 = norm(cross([0, 0, 1], x)), z0 = cross(x, y0), R = [x[0] * l, y0[0], z0[0], x[1] * l, y0[1], z0[1], x[2] * l, y0[2], z0[2]]; put(M.piston, F0, R, a0, 1, null, mir); }
      /* the reactors: housing, (v554 LM) a toothed ring turning, the ice heart beating (a double pulse), its light, the clear dome */
      const rg = cl((P.reactor == null ? 0.85 : P.reactor) + L.reac), bph = (S.bp = (S.bp == null || S.snap ? t * 1.1 : S.bp + dt * (P.pulse || 1.1))) % 1, beat = exp(-(((bph - 0.06) / 0.05) ** 2)) + 0.6 * exp(-(((bph - 0.26) / 0.06) ** 2));
      S.rr = (S.rr == null || S.snap ? t * 0.5 : S.rr + dt * (0.35 + 1.1 * pump + 0.6 * rg));
      for (const mir of [false, true]) { const p = hpd(REAC.x, REAC.a, 0.02), n = hn(REAC.x, REAC.a), z = norm(n), x = norm(sub([1, 0, 0], mul(z, z[0]))), y = cross(z, x), Rf = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
        put(M.reac, F0, Rf, p, 1, null, mir); put(M.reacR, F0, mm(Rf, rz(S.rr)), p, 1, { glow: 0.5 + rg * 0.6 + beat * 0.5 }, mir);
        const hc = add(p, mul(z, 0.12)); put(M.heart, F0, mm(Rf, mm([0, 1, 0, 0, 0, -1, 1, 0, 0], rx(0.12 * sin(t * 0.7)))), add(hc, mul(z, 0.08)), (0.95 + 0.12 * rg) * (1 + 0.045 * beat), { glow: 0.6 + rg * 1.4 + beat * 0.7, noInk: true, br: 1 }, mir);
        put(M.core2, F0, I3, hc, 1 + 0.4 * rg + 0.15 * beat, { glow: 1 + rg * 2 + beat, noInk: true, br: 1 }, mir); put(M.dome, F0, Rf, add(p, mul(z, 0.06)), 1, { alpha: 0.99, glow: rg * 0.5, noInk: true }, mir); }
      /* the turbines: impellers spinning in their recesses (faster when it swims, P.turbo a burst), the third in its pod on the rear body */
      const spin = (S.sp = (S.sp == null || S.snap ? t * 5 : S.sp + dt * (4 + 9 * turbo)));
      const turbs = [];
      for (const [T, F, pv, dd, sc] of [[TURB, FM, PV.mid, -0.02, 1], [TURB2, FM, PV.mid, -0.02, 1], [TURB3, FR_, PV.rear, 0.28, 0.8]]) for (const mir of [false, true]) { const p = hpd(T.x, T.a, dd), z = hn(T.x, T.a), x = norm(sub([1, 0, 0], mul(z, z[0]))), y = cross(z, x), Rf = mm([x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], rz((mir ? -spin : spin) + T.x));
        put(M.imp, F, Rf, sub(p, pivot(pv)), sc, { glow: 0.5 + 0.5 * turbo }, mir); const tw = add(F.T, mv(F.R, sub(p, pivot(pv)))); turbs.push(scr(mir ? [tw[0], -tw[1], tw[2]] : tw)); }
      put(M.win, FM, I3, [0, 0, 0], 1, { alpha: 0.99, noInk: true });
      /* the pectoral and pelvic fins: (v554 LM) each its own stroke (its own phase), the three bones whipping (root leads, tip follows), a
         sweep on springs (P.fin, rises and dives, the outer fin opening in a turn) */
      const fph = (S.fp = (S.fp == null || S.snap ? t * 1.3 : S.fp + dt * (1.3 + 2.1 * swim + 0.6 * stroke)));
      const finTips = [];
      for (const mir of [false, true]) for (const pel of [0, 1]) { const f = pel * 2 + (mir ? 1 : 0), side = mir ? -1 : 1, ph = fph + [0, 0.35, 1.4, 1.75][f], sk = pel ? 0.8 : 1;
        const swT = ((P.fin && P.fin[mir ? 1 : 0]) || 0) + vzS * 0.07 + side * tuS * 0.07 + rec * 0.2, sv = [0, 1, 2].map(i => spr(SQ, 'fs' + f + i, swT, [10, 7, 5][i], 0.45, dt));
        const st = [0, 1, 2].map(i => stroke * [0.32, 0.22, 0.2][i] * sk * sin(ph - i * 0.75) + 0.05 * L.lv * sin(t * 2.9 + f + i * 0.6));
        const st0 = sv[0] + st[0], Sz = pel ? 0.62 : 1.2, sc = pel ? (k === 1 ? 0.85 : 1) : (k === 1 ? 0.85 : k === 2 ? 0.93 : 1), MS = pel ? M.fin2 : M.fin, F = pel ? FM : F0;
        const p0 = pel ? sub(hpd(PELV.x, PELV.a, 0.08), pivot(PV.mid)) : hpd(FINR.x, FINR.a, 0.12);
        let R = pel ? mm(rz(-0.2 - 0.08 * st0), rx(0.1 + st0 * 0.4)) : mm(rz(-0.12 - 0.1 * st0), mm(rx(0.05 + st0 * 0.55), ry(0.05 + 0.18 * st0))), T = p0;
        for (let i = 0; i < 3; i++) { if (i) { T = add(T, mv(R, mul(sub(FINJ[i], FINJ[i - 1]), Sz * sc))); const da = st[i] + (sv[i] - sv[i - 1]) * 0.9; R = mm(R, mm(rx(da * 0.8), ry(da * 0.25))); } put(MS[i], F, R, T, sc, null, mir); }
        if (!pel) { const tip = add(F.T, mv(F.R, add(T, mv(R, mul(sub(FINJ[3], FINJ[2]), Sz * sc * 1.6))))); finTips.push(scr(mir ? [tip[0], -tip[1], tip[2]] : tip)); } }
      /* the thrusters under the tail stock: their bodies and lit cores (brighter when it swims); (v554 LM) the flukes' vents, flaring with P.turbo */
      for (const mir of [false, true]) { const tq = add(hpd(-7.5, -62 * DEG, 0.05), [0, 0.12, -0.12]); put(M.thr, FP, rx(0.2), sub(tq, pivot(PV.ped)), 1, null, mir); put(M.thrG, FP, I3, sub(tq, pivot(PV.ped)), 1 + 0.3 * swim + 0.2 * turbo, { glow: 0.8 + 1.6 * swim + 0.8 * turbo, noInk: true, br: 1 }, mir);
        const vq = VENT; put(M.thr, FF, ry(0.28), vq, 0.55, null, mir); put(M.thrG, FF, ry(0.28), add(vq, [-0.06, 0, 0.02]), 0.55 * (1 + 0.35 * turbo + 0.08 * sin(t * 23 + (mir ? 2 : 0))), { glow: 0.9 + 1.4 * turbo, noInk: true, br: 1 }, mir); }
      /* (v554 LM) the icicle fringes: hanging from the chest, the flanks and the jaw, swinging (a pendulum each, jolted by turns, rises, dives
         and a recoil, never in step) */
      if (!low) { const jx = spr(SQ, 'ix', -tuS * 0.14 + wind[1] * 0.02, 4.5, 0.22, dt), jy = spr(SQ, 'iy', vzS * 0.07 - swim * 0.12 + rec * 0.35 - wind[0] * 0.02, 4.5, 0.22, dt);
        for (const mir of [false, true]) ICL.forEach((q, i) => { const F = q[0] === 0 ? F0 : q[0] === 1 ? FM : FJ, ph = i * 1.7 + (mir ? 0.9 : 0), sx = jx * (mir ? -1 : 1) + 0.05 * sin(t * 2.1 + ph), sy = jy + 0.05 * sin(t * 1.7 + ph * 1.3);
          put(M.icl, F, mm(rz(q[4] || 0), mm(rx(sx), ry(sy))), q[0] === 2 ? mul(sub(hpd(q[1], q[2] * DEG, q[3]), JAW), HS) : q[0] === 1 ? sub(hpd(q[1], q[2] * DEG, q[3]), pivot(PV.mid)) : hpd(q[1], q[2] * DEG, q[3]), q[5] * (q[0] === 2 ? HS : 1), null, mir); }); }
      const wantH = !low && K * s >= 21; if (wantH && !D.MH && !o.dry) { try { stepH(6); } catch (e) {} }   // (v559 LM2: built on in 6 ms slices, a draw at a time, when first wanted)
      const MO = wantH && D.MH ? D.MH : M; STATS.hiO = MO !== M;   // (v559 LM: the dense Oracle when she is drawn large: close-ups, the collection)
      /* the Glacial Oracle: rising out of the cradle; (v554 LM) every gesture on springs (anticipation, overshoot, settle), breathing, weight
         shifts, leaning into the whale's turns and against its rises and dives */
      const osp = (key, v, w, z) => spr(SQ, key, v, w || 11, z || 0.55, dt), ai = (v, i) => (v && v[i]) || 0;
      const oScale = (k === 1 ? 1.85 : k === 2 ? 2.05 : 2.3) * 1.3, sway = L.sway, sing = osp('osg', cl(A.sing || 0), 6, 0.8), haloE = osp('oha', cl(A.halo || 0), 6, 0.7);
      /* (v555 LM) her own idle clock, when the moves ask nothing of her arms: now and then a hand drifts up to touch the halo, or a palm
         opens toward the pet below with a look down; between, the arms rest at her sides */
      const busy = cl((abs(ai(A.arms, 0)) + abs(ai(A.arms, 1)) + (A.reach || 0) + ai(A.fwd, 0) + ai(A.fwd, 1) + ai(A.bend, 0) * 0.5 + ai(A.bend, 1) * 0.5 + (A.sing || 0)) * 3), idl = 1 - busy;
      const ic = t % 24, bmp = (x, a, b, c, d) => sstep(a, b, x) * (1 - sstep(c, d, x)), gH = bmp(ic, 9, 10.2, 12.2, 13.6) * idl, gP = bmp(ic, 18, 19.1, 20.9, 22.1) * idl;   // (rest most of the time)
      const lean = osp('oln', (A.lean || 0) + 0.03 * swim + 0.06 * gP, 8, 0.6) + spr(SQ, 'oin', vzS * 0.035 - rec * 0.1, 6, 0.35, dt), twist = osp('otw', (A.twist || 0) + 0.12 * sin(t * 0.23) * idl, 8, 0.6), reach = osp('orc', A.reach || 0);
      const roll = spr(SQ, 'orl', tuS * 0.07, 6, 0.4, dt), brth = sin(t * 1.5) * (1 + 0.5 * sing), bro = 1 + 0.022 * brth + 0.03 * sing;
      // a slow hover-sway of her whole body over the saddle
      const hov = [0.012 * sin(t * 0.43) * oScale, 0.014 * sin(t * 0.61 + 1) * oScale, 0.025 * sin(t * 0.9) * oScale];
      const FO = { R: mm(rz(twist), mm(ry(-0.06 + sway * 0.3 + reach * 0.25 + lean - 0.12 * sing + 0.02 * sin(t * 0.52)), rx(sway * 0.5 + roll + 0.025 * sin(t * 0.37)))), T: add(ORA, hov) };
      put(MO.oTorso, FO, [bro, 0, 0, 0, 1 + 0.6 * (bro - 1), 0, 0, 0, 1], [0, 0, 0], oScale, { glow: (A.glow || 0.6) * 0.5 + 0.5 * sing + 0.15 * (0.5 + 0.5 * brth) });
      { const hp = ORH; put(MO.oHeart, FO, [bro, 0, 0, 0, 1, 0, 0, 0, 1], mul(hp, oScale), oScale * (1 + 0.04 * sin(t * 2.4)), { glow: 1.1 + 0.4 * (0.5 + 0.5 * sin(t * 2.4)) + (A.glow || 0) * 0.6 + sing, noInk: true, br: 1 }); }
      const blink = 1 - 0.75 * exp(-((((t % 4.3) - 0.1) / 0.06) ** 2));
      // the head: an elongated porcelain skull on a long neck, tilting and looking about, toward the moves' target, now and then down at the pet
      const look = (A.look || 0) + L.look + (0.25 * sin(t * 0.29) + 0.3 * gP) * idl, nod = osp('ond', (A.nod || 0) + (0.22 * gP - 0.12 * gH) * idl, 9, 0.6), tilt = osp('otl', (A.tilt || 0) + (0.12 * sin(t * 0.41 + 0.7) + 0.15 * gH) * idl, 7, 0.6);
      const HEADP = [0.035, 0, (1.79 + 0.006 * brth) * oScale], Rh0 = mm(rz(look * 0.6 + twist * 0.4), mm(ry(L.nod + nod - reach * 0.2 - 0.38 * sing), rx(tilt + roll * 0.5))), Rh = Rh0;
      put(MO.oHead, FO, colS3(Rh0, 0.95, 0.93, 1.2), HEADP, oScale, { glow: (A.glow || 0.6) * 0.8 + 0.4 * sing });
      put(MO.oEyes, FO, colS3(Rh0, 0.95, 0.93, 1.2), HEADP, oScale, { glow: (1.3 + (A.glow || 0.6) * 0.8 + 0.6 * sing) * blink, noInk: true, br: 1 });   // (v558 LM: the glowing eyes, blinking, blooming)
      const hS = oScale * (k === 1 ? 0.62 : 0.74) * (1 + 0.15 * (A.glow || 0) + 0.1 * haloE), hP = add(add(HEADP, [-0.42, 0, -0.06 * oScale]), [0.015 * sin(t * 0.7) * oScale, 0, 0.02 * sin(t * 0.55) * oScale]), ha = mm(ry(PI / 2 + 0.06 * sin(t * 0.47)), rz(L.halo + (A.haloSpin || 0)));
      if (!low) { put(MO.halo[k >= 3 ? 1 : 0], FO, ha, hP, hS, { glow: 0.6 + (A.glow || 0) + 0.5 * haloE + 0.3 * gH, noInk: true, br: 1 });
        // the halo's snowflakes, rippling round the ring and off its plane, each turning on its own
        const nf = k >= 3 ? 8 : 4, fr = k >= 3 ? 0.22 : 0.16; for (let i = 0; i < nf; i++) { const a = i / nf * TAU + PI / 2, r = 1 + 0.12 * haloE + (0.03 + 0.06 * sing) * sin(t * 2.6 - i * 1.4), zz = (0.05 + 0.12 * haloE + 0.1 * sing) * sin(t * 2.0 - a * 2);
          put(M.flake, FO, mm(ha, rz(t * (0.6 + 1.4 * haloE) * (i % 2 ? 1 : -1) + i)), add(hP, mv(ha, [cos(a) * r * hS, sin(a) * r * hS, zz * hS])), fr * hS * (1 + 0.15 * sing), { glow: 0.8 + (A.glow || 0) + haloE, noInk: true, br: 1 }); } }
      /* the arms: (v555 LM) at rest they hang at her sides, a little bent, the hands soft by her hips, palms in; the moves raise them (arms 1:
         over her head), reach them forward, bend them; shoulder, elbow, wrist on springs (follow-through); the fingers open and close */
      const hands = [], wrists = [];
      for (const mir of [false, true]) { const i = mir ? 1 : 0, gh = i ? 0 : gH, gp = i ? gP : 0;
        const ar = osp('oa' + i, max(-0.3, min(1.2, ai(A.arms, i) + 0.92 * gh + 0.12 * gp)), 7, 0.6), fw = osp('of' + i, (A.reach || 0) + ai(A.fwd, i) + 0.3 * gp + 0.18 * gh, 7, 0.6), bn = osp('ob' + i, cl(ai(A.bend, i) + 0.3 * gh + 0.15 * gp), 7, 0.6);
        const op = osp('oo' + i, cl((A.open ? ai(A.open, i) : 0.25) + 0.5 * gp + 0.3 * gh), 14, 0.5), pm = osp('op' + i, max(-1, min(1, ai(A.palm, i) + gp))), la = L.arm[i], rst = 1 - cl(ar * 1.6 + fw);
        const abd = 0.27 + la * 0.5 + 0.025 * sin(t * 0.8 + i * 2) + ar * 2.4, fwd = 0.07 + fw * 1.1 + ar * 0.2, bend = spr(SQ, 'oe' + i, 0.45 - ar * 0.3 - fw * 0.2 + bn * 1.9 + 0.04 * sin(t * 0.7 + i), 8, 0.4, dt), wfl = spr(SQ, 'ow' + i, ar * 0.6 - 0.25 * (1 - op) * (1 - ar) + 0.15 * sing + 0.06 * sin(t * 0.9 + i * 1.3), 7, 0.35, dt);
        const SH = [0, 0.29 * oScale, (1.165 + 0.01 * brth) * oScale], Ru = mm(ry(-fwd), rx(abd)), el = add(SH, mv(Ru, [0, 0, -0.56 * oScale])), Rf = mm(Ru, ry(-bend)), wr = add(el, mv(Rf, [0, 0, -0.5 * oScale]));
        put(MO.oUp, FO, Ru, SH, oScale, null, mir); put(MO.oFore, FO, Rf, el, oScale, null, mir);
        const hs = oScale * 1.3, cs = hs * 1.4, Rhd = mm(Rf, mm(rx(wfl), rz(pm * 1.2 - 1.15 * rst))); put(MO.oHand, FO, Rhd, wr, hs, { glow: 0.5 + ar }, mir);   // (palms turned in toward her at rest)
        // (v558 LM) the claws: three armoured segments each, softly curled at rest (talons in), straight and spread when open, moving a little
        for (let fi = 0; fi < 4; fi++) { const lf = 1 - abs(fi - 1.5) * 0.1, cu = lerp(0.36 + 0.06 * fi, 0.04, op) + 0.06 * sin(t * 1.9 + fi * 0.9 + i) + 0.025 * sin(t * 3.1 + fi), spd = (fi - 1.5) * (0.06 + 0.22 * op);
          let R = mm(Rhd, mm(rx(spd), ry(-cu * 0.6))), pp = add(wr, mv(Rhd, [-0.004 * hs, (fi - 1.5) * 0.016 * hs, -0.1 * hs]));
          for (const [ms_, ln_, kc] of [[MO.oCl1, 0.05, 1], [MO.oCl2, 0.044, 1.1], [MO.oClT, 0, 0.9]]) { put(ms_, FO, colS(R, lf), pp, cs, null, mir); if (ln_) { pp = add(pp, mv(R, [0, 0, -ln_ * lf * cs])); R = mm(R, ry(-cu * kc)); } } }
        { let R = mm(Rhd, mm(ry(-0.45 - 0.2 * op), rx(-0.7 - 0.45 * op))), pp = add(wr, mv(Rhd, [0.006 * hs, -0.03 * hs, -0.05 * hs]));
          put(MO.oCl1, FO, R, pp, cs, null, mir); pp = add(pp, mv(R, [0, 0, -0.05 * cs])); R = mm(R, ry(-lerp(0.4, 0.1, op) - 0.05 * sin(t * 1.7 + i))); put(MO.oClT, FO, R, pp, cs, null, mir); }
        const fs = sstep(0.45, 0.85, op); if (!low && fs > 0.02) put(M.flake, FO, mm(Rhd, rz(t * 1.3 * (mir ? -1 : 1))), add(wr, mv(Rhd, [(0.06 + 0.04 * op) * hs, 0, (-0.12 + 0.012 * sin(t * 2.2 + i)) * hs])), 0.1 * hs * fs, { glow: 0.7 + op + (A.glow || 0) * 0.5, noInk: true, br: 1 }, mir);
        const wp = mir ? [wr[0], -wr[1], wr[2]] : wr; hands.push(add(ORA, mv(FO.R, wp))); wrists.push([wr, Rf]); }
      /* a spring chain (hair, ribbons, the train, robe panels): per link j a bend [pitch, yaw] on its own spring (stiffer at the root, so the
         tip lags and whips); T(j) its targets */
      const chainB = (key, n, T, w0, z) => { const out = []; for (let j = 0; j < n; j++) { const q = T(j); out.push([spr(SQ, key + 'p' + j, q[0], max(2.5, w0 - j * 1.1), z, dt), spr(SQ, key + 'y' + j, q[1], max(2.5, w0 - j * 1.1), z, dt)]); } return out; };
      /* the hair: (v555 LM) long flat ribbons of silk (both faces), many of them, from the back of the crown, longer than her body, flowing
         back and floating (never down onto the hull), tapering, twisting, rippling all the time in a travelling wave, streaming harder as it
         swims, swinging out in turns, lifting in dives */
      /* (v556 LM) a full mane: many wide, thick ribbon locks in two layers, longer, flowing down her back and trailing far behind (floating
         over the hull), rippling */
      const hTips = [];
      /* (v559 LM2) the hair as Gabriel's ribbons: each lock one smooth satin band (a spline through its springy chain, rewritten every frame,
         no link steps), wide from the cap, tapering, twisting as it flows down her back and trails behind her, pearl at the root to glacial
         ice at the tip, a small ice-crystal pendant at its end. The chain is v558's (the same springs: turns, rises, dives, swimming, wind) */
      { const nr = low ? 5 : k === 1 ? 9 : k === 2 ? 11 : 14, ns = low ? 7 : 12, Rk = Rh0;
        const DB = chainB('hr', ns, j => [max(-0.08, min(0.08, -swim * 0.022 + vzS * 0.013 - wind[2] * 0.01)), max(-0.08, min(0.08, tuS * 0.032 + wind[1] * 0.015))], 8, 0.3);
        for (let i = 0; i < nr; i++) { const lay = i % 2, q = nr > 1 ? i / (nr - 1) * 2 - 1 : 0, sp = q * 0.6, ph = i * 1.37;
          const ha_ = PI + q * 0.62 * PI, he_ = lerp(0.12 * PI, -0.12 * PI, abs(q)) - 0.09 * PI * lay, hc_ = [HC[0] + HR[0] * cos(he_) * cos(ha_) * 0.94, HR[1] * cos(he_) * sin(ha_) * 0.94, HC[2] + HR[2] * sin(he_) * 0.94];   // (v558 LM: each lock grows out of the hair cap)
          let p = add(HEADP, mv(Rk, [hc_[0] * 0.95 * oScale, hc_[1] * 0.93 * oScale, hc_[2] * 1.2 * oScale])), R = mm(Rk, mm(rz(PI + sp), mm(ry(0.5 + 0.14 * abs(q) + 0.1 * lay + 0.05 * sin(i * 2.1)), rx(1.45 + 0.25 * q))));
          const ln = (0.29 + 0.02 * sin(i * 1.7)) * oScale * 12 / ns, w0 = (0.27 - 0.04 * lay) * oScale, C = [p], Sd = [];
          for (let j = 0; j < ns; j++) { const u = j / ns, wv3 = (0.095 + 0.07 * u) * sin(t * 1.8 - j * 0.55 + ph) + 0.022 * sin(t * 3.1 - j * 0.9 + ph * 2) + 0.06 * sin(j * 0.5 + ph), tw = 0.06 + 0.03 * sin(t * 1.3 - j * 0.42 + ph);
            R = mm(R, mm(rz((wv3 + DB[j][1]) * 12 / ns), mm(ry((-0.027 + DB[j][0] + 0.035 * sin(t * 1.6 - j * 0.6 + ph * 1.3)) * 12 / ns), rx(tw * 12 / ns))));
            Sd.push([R[1], R[4], R[7]]); p = add(p, mv(R, [ln, 0, 0])); C.push(p); }
          Sd.push(Sd[ns - 1]);
          const ms = M.hairS[i], [pe, te] = hairRib(ms, C, Sd, u => w0 * 0.5 * (0.45 + 0.55 * sstep(0, 0.12, u)) * (0.24 + 0.76 * pow(sin(PI * min(1, 0.35 + 0.65 * u)), 0.7)), u => u * (0.55 * sin(u * 3.4 - t * 1.15 + ph) + 0.2 * sin(u * 7.1 - t * 2.0 + ph * 1.7)), 0.07);   // (Gabriel's taper: narrow at the root, full through the middle, narrowing to the pendant)
          put(ms, FO, I3, [0, 0, 0], 1, { glow: 0.3 + (A.glow || 0) * 0.35 + 0.25 * sing, noInk: true, kind: lay * 0.5 + 0.1 * (i % 3) });   // (opaque: depth-written, so the ribbons cross in their true order)
          { const z = mul(te, -1), x0 = abs(z[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], x = norm(cross(x0, z)), y = cross(z, x), gs = 0.19 * oScale * (0.9 + 0.2 * hash(i * 3.1)), sw2 = 0.18 * sin(t * 2.3 + ph);   // (the pendant swings a little on its ring)
            put(M.hairGem, FO, mm([x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], mm(rx(sw2), rz(t * 0.6 + ph))), add(pe, mul(te, 0.02 * oScale)), gs, { glow: 0.8 + (A.glow || 0) * 0.5 + 0.4 * sing, noInk: true, br: 1 }); }
          if (i % 3 === 1) hTips.push(scr(add(FO.T, mv(FO.R, pe)))); } }   // (v559 LM: some locks' tips for LA's sparkles)
      // (v555 LM: no cape: her silhouette stays slender)
      /* the robe: (v554 LM) the skirt and the overskirt, continuous cloth swaying as a whole on springs about the belt (the overskirt lagging) */
      { const tg0 = -swim * 0.05 + max(-0.08, min(0.08, vzS * 0.03)) + 0.02 * sin(t * 1.1), tg1 = max(-0.08, min(0.08, tuS * 0.05 + wind[1] * 0.02)) + 0.015 * sin(t * 0.8);
        const a0 = spr(SQ, 'skp', tg0, 6, 0.4, dt), a1 = spr(SQ, 'sky', tg1, 6, 0.4, dt), Tb = [0, 0, 0.3 * oScale];
        put(MO.skirt, FO, mm(ry(a0), rx(a1)), Tb, oScale, { glow: 0.3 }); }
      /* silk streamers: (v555 LM) three from her belt (the sides and the back), floating back on the air and rippling, short of the hull */
      if (!low) for (let si = 0; si < 3; si++) { const a = [1.9, PI, -1.9][si], n = 6, ph = si * 2.1;
        const DB = chainB('st' + si, n, j => [-swim * 0.04 + vzS * 0.03, tuS * 0.06 + 0.03], 6, 0.3);
        let R = mm(rz(a + (si === 1 ? 0 : (si ? -0.5 : 0.5))), mm(ry(0.5), rx(1.3))), p = [cos(a) * 0.17 * oScale, sin(a) * 0.17 * oScale, 0.37 * oScale]; const ln = 0.2 * oScale, wd = 0.08 * oScale;
        for (let j = 0; j < n; j++) { const cw = 0.32 * sin(t * 2.4 - j * 1.2 + ph), fl = 0.12 * sin(t * 3.9 - j + ph);
          R = mm(R, mm(rz(cw + DB[j][1]), mm(ry(fl + DB[j][0] - 0.06), rx(0.3 + 0.12 * sin(t * 1.5 + j * 0.7 + si))))); put(MO.ribS, FO, colS3(R, ln, wd * (1 - j * 0.12), 1), p, 1, { glow: 0.4 + (A.glow || 0) * 0.4, kind: 0.2 + j * 0.12, wear: 0.12 }); p = add(p, mv(R, [ln, 0, 0])); } }
      /* (v549 LV) props standing on the floor in world space (P.props: { x, y } the floor point on screen, s scale, h growth 0..1, spin, a alpha,
         glow): ice pillars, depth-tested against the whale */
      if (P.props) for (const q of P.props) { if (!(q.h > 0.01) || !(q.a > 0.01)) continue; const g = item(), Rq = rz(q.spin || 0), z = sw * (q.s || 1), hh = max(0.02, q.h);
        for (let i = 0; i < 3; i++) { g.R0[i] = Rq[i * 3] * z; g.R1[i] = Rq[i * 3 + 1] * z; g.R2[i] = Rq[i * 3 + 2] * z * hh; }
        g.T[0] = (q.x - X0) / kk; g.T[1] = (q.y - Y0) / (SE * kk); g.T[2] = 0;
        g.mesh = M.pillar; g.br = 0; g.alpha = q.a < 0.995 ? q.a : 1; g.glow = q.glow == null ? 0.4 : q.glow; g.glow2 = q.frost == null ? 0.6 : q.frost; g.spill = q.spill || 0; g.kind = 0; g.wear = 1; g.fx = 0; g.first = 0; g.cnt = 0; g.outline = true;
        (g.alpha < 0.995 ? TRANS : ITEMS).push(g); const r = (q.s || 1) * K * s * 1.1, ht = (q.s || 1) * 2.9 * hh * K * s * CE;
        if (q.x - r < bx0) bx0 = q.x - r; if (q.x + r > bx1) bx1 = q.x + r; if (q.y - ht - r < by0) by0 = q.y - ht - r; if (q.y + r * SE > by1) by1 = q.y + r * SE; }
      if (!(bx1 > bx0) || !ITEMS.length) return null;
      for (const g of TRANS) ITEMS.push(g);
      const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !flag('__LV_GLHQ'), dev = (m ? max(0.25, hypot(m.a, m.b)) : 1) * (soft ? 0.5 : RES.k) * (typeof GQ !== 'undefined' && GQ.animaK ? GQ.animaK() : 1);
      bx0 = floor(bx0) - 3; by0 = floor(by0) - 3; bx1 = ceil(bx1) + 3; by1 = ceil(by1) + 3;
      if (o.view) { bx0 = max(bx0, o.view[0]); by0 = max(by0, o.view[1]); bx1 = min(bx1, o.view[2]); by1 = min(by1, o.view[3]); if (!(bx1 > bx0 + 2 && by1 > by0 + 2)) return null; }   // (v554 LM: a close-up's window, for the studio)
      let W = ceil((bx1 - bx0) * dev), H = ceil((by1 - by0) * dev); const scl = min(1, GLCAP / max(W, H)); W = max(2, ceil(W * scl)); H = max(2, ceil(H * scl));
      const bw = bx1 - bx0, bh = by1 - by0;
      /* (v550 LV) occluders: spheres along the body (soft shadow and contact shading between the body, the fins and the oracle) */
      let no = 0; if (!low) for (const [x, r] of [[6.2, 1.55], [3.8, 1.75], [1.2, 1.75], [-1.6, 1.55], [-4.2, 1.15], [-6.6, 0.7]]) { const w = W3(pivot(x)); OCC[no * 4] = w[0]; OCC[no * 4 + 1] = w[1]; OCC[no * 4 + 2] = w[2]; OCC[no * 4 + 3] = r * sw; no++; }
      const SV = { px: PXW, py: PYW, pd: PDW, cl: [2 * kk / bw, 2 * (X0 - bx0) / bw - 1, -2 * kk / bh, 1 - 2 * (Y0 - by0) / bh], v: PDW, lk: LW, ls: SBW, lr: RIMW, up: UPW, low, rim: o.rim || RIMC, amb: o.amb || AMBC, t: nowMs() / 1000 % 1000,
        outline: o.ink === false || low ? 0 : max(0.6, 0.7 * (W / bw)), outlineCol: OUTC, outlineBias: 0.0025, clip: null, occ: no ? OCC : null, nocc: no };
      const alp = o.alpha == null ? 1 : o.alpha, blB = !low && !soft && alp > 0.01 && !o.dry ? bloom(ITEMS, SV, W, H, bx0, by0, bw, bh) : null;
      const t0 = nowMs(), cvs = o.dry ? null : GLM.render(W, H, SV, ITEMS); if (!cvs && !o.dry) return null;   // (v554 LM: o.dry steps the pose and its springs without drawing: tests)
      if (cvs && alp > 0.004) { c.save(); c.globalAlpha = min(1, alp); c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); c.restore(); if (blB) bloomDraw(c, blB, min(1, alp)); }
      STATS.ms = STATS.ms * 0.9 + (nowMs() - t0) * 0.1; STATS.n++; if (!GLM.soft && STATS.n > 20) RES.k = STATS.ms > 7 ? max(0.6, RES.k - 0.02) : STATS.ms < 3.5 ? min(1, RES.k + 0.01) : RES.k; STATS.items = ITEMS.length; STATS.W = W; STATS.H = H;
      /* the anchors the moves aim from */
      const mT = add(FJ.T, mv(FJ.R, mul([TIP - 0.55 - JAW[0], 0, -0.05], HS))), mouthW = add(HP, mv(FH.R, mul(sub([TIP - 0.3, 0, prof(8.6).zc - 0.25], HP), HS))), dirW = mv(FH.R, [1, 0, -0.08 - jaw * 0.25]);
      const m0 = scr(mouthW), m1 = scr(add(mouthW, dirW));
      const out = { mouth: m0, mouthDir: [m1[0] - m0[0], m1[1] - m0[1]], jawTip: scr(mT), head: scr(add(HP, mv(FH.R, mul([2.2, 0, 0.6], HS)))), eye: scr(add(HP, mv(FH.R, mul(sub(hpd(EYEX, EYEA, 0.1), HP), HS)))),
        reac: [scr(hpd(REAC.x, REAC.a, 0.3)), scr(hpd(REAC.x, PI - REAC.a, 0.3))], tail: scr(FF.T), flukes: [scr(add(FF.T, mv(FF.R, [-2.3, 3.4, 0.6]))), scr(add(FF.T, mv(FF.R, [-2.3, -3.4, 0.6])))],
        fins: [scr(add(hpd(FINR.x, FINR.a, 0.1), [-1.6, 2.9, -2.0])), scr(add(hpd(FINR.x, PI - FINR.a, 0.1), [-1.6, -2.9, -2.0]))], ora: scr(add(ORA, [0, 0, 1.0 * oScale])), oraHead: scr(add(ORA, mv(FO.R, HEADP))),
        hands: hands.map(scr), halo: scr(add(ORA, mv(FO.R, add(HEADP, [-0.38, 0, 0.12])))), mid: scr([0, 0, 3.2]), belly: scr([0.5, 0, 1.4]), bb: [bx0, by0, bx1, by1], unit: K * s,
        /* (v554 LM) more anchors: the crown's tip, the oracle's chest core, the throat, the vents on the flukes, the thrusters, the fin tips,
           the turbines, six points along the body (head to flukes), the middle of the back */
        crown: scr(add(ORA, mv(FO.R, add(HEADP, mv(Rh, [0.11 * oScale, 0, 0.9 * oScale]))))), chest: scr(add(ORA, mv(FO.R, [0.2 * oScale, 0, 0.98 * oScale]))), throat: scr(add(HP, mv(FH.R, mul(sub([6.4, 0, prof(6.4).zc - 0.2], HP), HS)))),
        vents: [1, -1].map(sd => scr(add(FF.T, mv(FF.R, [VENT[0] - 0.4, sd * VENT[1], VENT[2] + 0.1])))), thr: [1, -1].map(sd => { const q = add(hpd(-7.5, -62 * DEG, 0.05), [-0.5, 0.12, -0.12]); return scr(add(FP.T, mv(FP.R, sub([q[0], sd * q[1], q[2]], pivot(PV.ped))))); }),
        finTips, turb: turbs, wake: [scr(add(HP, mv(FH.R, mul([TIP - HP[0], 0, 0], HS)))), scr(HP), scr(FM.T), scr(FR_.T), scr(FP.T), scr(FF.T)], spineTop: scr(hpd(-1.5, PI / 2, 0.4)), hairTips: hTips };
      return out;
    } catch (e) { fail(e); return null; }
  }
  /* (v550 LV, after Jormungandr's) the soft bloom: the bright parts alone (the reactors' hearts, the thrusters, the halo) rendered again
     small (1/6), blurred, laid over with 'screen'. Not under lowFx or on a software rasteriser */
  const OCC = new Float32Array(48), BRI = [], BLP = {}; let BLC = null, BLX = null, BL2 = null, BL2X = null;
  function bloom(items, Sv, W, H, x0, y0, bw, bh) {
    try { if (typeof document === 'undefined') return null; BRI.length = 0; for (const g of items) if (g.br) BRI.push(g); if (!BRI.length) return null;
      if (!BLC) { BLC = document.createElement('canvas'); BLX = BLC.getContext('2d'); BL2 = document.createElement('canvas'); BL2X = BL2.getContext('2d'); if (!BLX || !BL2X) { BLC = null; return null; } }
      const w = max(8, ceil(W / 6)), h = max(8, ceil(H / 6)), cv2 = GLM.render(w, h, Object.assign({}, Sv, { outline: 0 }), BRI); if (!cv2) return null;
      const pd = 6, cw = w + pd * 2, ch = h + pd * 2; if (BLC.width !== cw || BLC.height !== ch) { BLC.width = cw; BLC.height = ch; }
      const g = BLX; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cw, ch); g.imageSmoothingEnabled = true;
      g.filter = 'blur(1.5px)'; g.drawImage(cv2, 0, 0, w, h, pd, pd, w, h); g.filter = 'none';
      const w2 = ceil(cw / 3), h2 = ceil(ch / 3); if (BL2.width !== w2 || BL2.height !== h2) { BL2.width = w2; BL2.height = h2; }
      BL2X.setTransform(1, 0, 0, 1, 0, 0); BL2X.clearRect(0, 0, w2, h2); BL2X.imageSmoothingEnabled = true; BL2X.filter = 'blur(1.2px)'; BL2X.drawImage(BLC, 0, 0, cw, ch, 0, 0, w2, h2); BL2X.filter = 'none';
      const sx = bw / w, sy = bh / h, P = BLP; P.x = x0 - pd * sx; P.y = y0 - pd * sy; P.w = cw * sx; P.h = ch * sy; P.cw = cw; P.ch = ch; P.w2 = w2; P.h2 = h2; return P;
    } catch (e) { return null; }
  }
  function bloomDraw(c, P, a) { c.save(); c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.5 * a; c.drawImage(BLC, 0, 0, P.cw, P.ch, P.x, P.y, P.w, P.h); c.globalAlpha = 0.7 * a; c.drawImage(BL2, 0, 0, P.w2, P.h2, P.x, P.y, P.w, P.h); c.restore(); }
  /* AnimaArt's route: an Anima at (x, y) (the floor under it), size px tall, at time t (menus, stills, the summon button, the fight).
     o.inst.lvP (a pose from the fight) or the form's idle turned three-quarters toward the viewer. True when drawn */
  function drawAnima(c, k, x, y, size, t, o) {
    o = o || {}; const hd = !!HDX(); if (!hd && !ensure()) return false;
    const ip = o.inst && o.inst.lvP, P = ip || idlePose(k, t || 0); if (ip && o.inst.lvPre) try { o.inst.lvPre(ip); } catch (e) {} if (!ip) { { const y0 = hd ? 0.72 : 0.85; P.yaw = o.flip ? PI - y0 : y0; } P.live = 0.8; P._sec = MENU[k] || (MENU[k] = {}); }   // (v554 LM: a menu's springs kept per form)
    const K = ip ? size / (o.inst.lvK || 7.5) : size / (hd ? 14 : 10.5);
    if (hd && !ip) { x += K * 1.7 * (o.flip ? -1 : 1); y -= K * 1.5; }   /* vNEXT HD: its long fin and tail reach farther back than its head reaches ahead: the whole of it in the middle of a card */
    const r = draw(c, { X: x, Y: y, K, P, k: P.k || k, alpha: o.alpha == null ? 1 : o.alpha, inst: ip ? o.inst : null });
    if (o.inst && ip) o.inst.lvOut = r; if (o.out) o.out.r = r;
    return !!r;
  }
  function info() { const d = data(); return { ready: d.ready, nv: d.nv, ntri: d.ntri, msBuilt: d.ms, items: STATS.items, ms: STATS.ms, W: STATS.W, H: STATS.H, res: RES.k, ntriH: d.ntriH, oraTri: d.oraTri, hiO: STATS.hiO }; }
  return { usable, warm, release, jobs(who) { const h = HDX(); return h ? h.jobs(who) : [() => warm0()]; } /* vNEXT HD: for a loading screen */, get hd() { return !!HDX(); }, ensure, draw, drawAnima, idlePose, free, info, STATS, get _M() { return D && D.M; }, get ready() { return !!(D && D.ready); } };
})();
if (typeof self !== 'undefined') self.LEVI_GL = LEVI_GL;
