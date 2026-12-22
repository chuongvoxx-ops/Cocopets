/* ---------- (v478 BB; rebuilt fix round 3) THESSARYM, THE VEIL SERPENT in three dimensions (Rift 09's second boss: the Reliquary) ----------
   The serpent of 20zw-rift-fiend-basilica-2.js as a sculpted GPU model (BAS3, 20zva), posed every frame on the fight's own chain (its
   RIG: the head, seven segments and the tail tip easing behind their targets, headGeo() for the head's frame, segMesh() for each
   segment's place), so it lies where the fight puts it: hit areas, weak points and timings untouched.
   (fix round 3, the user: "top level graphics, beautiful stone / metal texture") A reliquary serpent of carved pale marble bound in aged
   metal, shaded by its own materials (TH-THES-MAT 2490..2499 in 20k5uz: veined, mottled, pitted marble with ochre dust in its hollows
   and worn bright edges; a carved band of gilt veil-eye motifs; bronze gone green in its recesses and polished on its rims; blackened
   iron; gilding), lit by the reliquary's key and red rim with the pass's occluder spheres (soft shadows and occlusion between stones).
   THE SEGMENTS: seven drums of marble (rounded, flattened to a belly underneath, bevelled ends) each with a carved relief band round
   its middle, a raised socket on its back cradling a red eye between two stone lids, and two riveted bronze collars with gilt lips; a
   blackened, ribbed iron spine between them.
   THE NECK: an iron spine under two riveted bronze collars. THE TAIL: five diminishing drums along a curve from the last segment to a
   bronze blade at its tip, so it tapers to a fine point.
   THE HEAD: a serpent's skull lofted in sections (wide at the jaw hinge, narrowing to the snout), brow ridges over two small side eyes,
   the great vertical red eye sunk in a carved channel on the forehead between its lids, a crest of three stone blades behind it, a lower
   jaw on a hinge that parts as it attacks (a dark throat, two stone fangs), and the VEIL: a carved stone veil draped from its crown back over the nape, folded, with
   gilt rims, spread and lifted as it rears.
   Drawn in three draws (the body: every stone, metal and lid in one placed group; the small eyes; the great eye) plus the body's ink.
   Its marks on the floor and in the air as before (BB-FX). */
const THESSARYM_GL = (() => {
  const S3 = BAS3, MN = S3.MN, Y = S3.Y, A = S3.A, K = S3.K, { TAU, cl, lerp, vadd, vsub, vmul, vnrm, vcross, vlen, M3 } = K, MAT = S3.MAT, COL = S3.COL, nowMs = K.nowMs;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.thessarym ? FIEND_DEFS.thessarym.RIG : null; } catch (e) { return null; } };
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null], ZERO8 = [0, 0, 0, 0, 0, 0, 0, 0];
  // materials (TH-THES-MAT): marble, the carved band, bronze, iron, gilding; the fraction carries the surface's curvature (-1 a hollow .. 1 an edge)
  const MS = 2490, MB = 2491, MZ = 2492, MI = 2493, MG = 2494, MC = 2495, MH = 2496, MT = 2497, ATT = (id, c) => id + 0.02 + 0.45 * cl(c * 0.5 + 0.5);
  const CFG = [{ ar: 14, eye: 22, eyeS: 10, ls: 5, lv: 4, riv: 1 }, { ar: 10, eye: 14, eyeS: 7, ls: 3, lv: 3, riv: 0, lo: 1 }];
  const SK = 1.16;   // (drawn a little larger than the 2D's girth, as before)
  const G = A.model('Thessarym', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  const sp = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e), lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

  /* a raw mesh: positions, normals, attributes (material + curvature, then the surface's own coordinates: the marble's pattern is drawn
     from these, so it stays on the stone wherever the group places it); grids with normals from their own differences, turned away from
     a reference point (ctr) where one is given. A material changes only across a doubled row (never interpolated between ids) */
  function RB() { const P = [], N = [], A2 = [], I = [];
    const B = {
      v(p, n, a) { const l = Math.hypot(n[0], n[1], n[2]) || 1; P.push(p[0], p[1], p[2]); N.push(n[0] / l, n[1] / l, n[2] / l); A2.push(a[0], a[1], a[2]); return P.length / 3 - 1; },
      tri(a, b, c) { I.push(a, b, c); },
      grid(F, nu, nv, att, o) { o = o || {}; const base = P.length / 3, Gp = [];
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) Gp.push(F(i / nu, j / nv, i, j));
        const at = (i, j) => { if (o.cu) i = (i + nu) % nu; else i = Math.max(0, Math.min(nu, i)); return Gp[Math.max(0, Math.min(nv, j)) * (nu + 1) + i]; };
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const du = vsub(at(i + 1, j), at(i - 1, j)); let n = vcross(du, vsub(at(i, j + 1), at(i, j - 1)));
          if (vlen(n) < 1e-9) n = vcross(du, vsub(at(i, j + (j < nv ? 2 : -2)), at(i, j + (j < nv ? 0 : -1))));
          const p = Gp[j * (nu + 1) + i]; if (o.ctr) { if (K.vdot(n, vsub(p, o.ctr(i / nu, j / nv))) < 0) n = vmul(n, -1); } else if (o.flip) n = vmul(n, -1);
          B.v(p, n, att(i / nu, j / nv, i, j)); }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i; I.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
        return B; },
      // a little dome (a rivet) at p on a surface of normal n, radius r
      stud(p, n, r, id, seg) { n = vnrm(n); const t1 = vnrm(vcross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), t2 = vcross(n, t1);
        return B.grid((u, v) => { const a = u * TAU, ph = v * Math.PI / 2, s = Math.cos(ph) * r, h = Math.sin(ph) * r * 0.75; return vadd(p, vadd(vmul(n, h - r * 0.2), vadd(vmul(t1, Math.cos(a) * s), vmul(t2, Math.sin(a) * s)))); }, seg, 2, (u, v) => [ATT(id, 0.6 + v * 0.4), u, v], { cu: true, ctr: () => vsub(p, vmul(n, r)) }); },
      done() { const nv = P.length / 3; return { pos: new Float32Array(P), nrm: new Float32Array(N), att: new Float32Array(A2), idx: nv > 65535 ? new Uint32Array(I) : new Uint16Array(I), nv, ntri: I.length / 3, gl: null }; } };
    return B; }

  /* THE SEGMENT (girth 1; x along toward the head, -0.5..0.5; y across; z up from its base, its top at 0.41 where the eye sits): a drum of
     marble flattened to a belly, a carved band round its middle, two bronze collars with gilt lips and rivets, the eye's raised socket */
  const ZC = 0.2, WD = 0.56, HT = 0.21, HB = 0.13;
  const secPt = (ang, s, x) => { const c = Math.cos(ang), sn = Math.sin(ang); return [x, WD * sp(c, 0.78) * s, ZC + (sn > 0 ? HT * sp(sn, 0.82) : HB * sp(sn, 0.62)) * s]; };
  function drum(B, C, full) { const nu = C.ar, X = 0.5, a0 = -Math.PI / 2, perim = 2.4;
    // the profile (t: -1 the tail end .. 1 the head end): [t, scale, curvature, material]
    const pr = full && C.lo ? [[-1, 0.64, 0.8, MS], [-0.88, 0.8, -0.6, MS], [-0.68, 0.96, 0.4, MS], [-0.25, 1.02, 0.3, MS], [-0.25, 1.02, 0.3, MB], [0.25, 1.02, 0.3, MB], [0.25, 1.02, 0.3, MS], [0.68, 0.96, 0.4, MS], [0.88, 0.8, -0.6, MS], [1, 0.64, 0.8, MS]]
      : full ? [[-1, 0.64, 0.8, MS], [-0.9, 0.8, -0.6, MS], [-0.72, 0.87, -0.5, MS], [-0.64, 0.97, 0.5, MS], [-0.4, 1, 0, MS], [-0.29, 0.965, -0.9, MS], [-0.25, 1.03, 0.8, MS],
      [-0.25, 1.03, 0.8, MB], [0, 1.045, 0, MB], [0.25, 1.03, 0.8, MB], [0.25, 1.03, 0.8, MS], [0.29, 0.965, -0.9, MS], [0.4, 1, 0, MS], [0.64, 0.97, 0.5, MS], [0.72, 0.87, -0.5, MS], [0.9, 0.8, -0.6, MS], [1, 0.64, 0.8, MS]]
      : [[-1, 0.62, 0.8, MS], [-0.9, 0.8, -0.4, MS], [-0.7, 0.92, 0.3, MS], [-0.3, 1, 0, MS], [0.3, 1, 0, MS], [0.62, 0.94, 0.3, MS], [0.76, 0.84, -0.6, MS], [0.92, 0.78, -0.4, MS], [1, 0.62, 0.8, MS]];
    B.grid((u, v, i, j) => secPt(a0 + u * TAU, pr[j][1], pr[j][0] * X), nu, pr.length - 1, (u, v, i, j) => { const q = pr[j]; return q[3] === MB ? [ATT(MB, q[2]), u * 8, (q[0] + 0.25) / 0.5] : [ATT(MS, q[2] + (Math.sin(a0 + u * TAU) < -0.3 ? -0.25 : 0)), u * perim, q[0] * X]; }, { cu: true, ctr: (u, v) => [pr[Math.round(v * (pr.length - 1))][0] * X, 0, ZC] });
    // the ends' caps
    for (const e of [-1, 1]) { const q = pr[e < 0 ? 0 : pr.length - 1], c0 = B.v([q[0] * X + e * 0.07, 0, ZC], [e, 0, 0], [ATT(MS, -0.4), 0.3, q[0] * X]), rim = i => { const p = secPt(a0 + i / nu * TAU, q[1], q[0] * X); return B.v(p, vadd([e * 0.8, 0, 0], vmul(vsub(p, [p[0], 0, ZC]), 1.2)), [ATT(MS, 0.5), 0.3 + i * 0.05, q[0] * X]); };
      let prev = rim(0); for (let i = 1; i <= nu; i++) { const b = rim(i); if (e > 0) B.tri(c0, prev, b); else B.tri(c0, b, prev); prev = b; } }
    // the bronze collars (proud of the stone where it narrows), their gilt lips, rivets along their tops
    for (const e of (full ? [-1, 1] : [1])) { const t0 = 0.72, t1 = 0.93, rows = C.lo ? [[0, 0.86, 0.8], [0.5, 0.93, 0.1], [1, 0.84, 0.8]] : [[0, 0.86, 0.8], [0.15, 0.915, 0.5], [0.5, 0.93, 0.1], [0.85, 0.91, 0.5], [1, 0.84, 0.8]];
      B.grid((u, v, i, j) => secPt(a0 + u * TAU, rows[j][1], e * lerp(t0, t1, rows[j][0]) * X), nu, rows.length - 1, (u, v, i, j) => [ATT(MC, rows[j][2]), u * perim + 7, rows[j][0]], { cu: true, ctr: () => [e * 0.4, 0, ZC] });
      if (C.riv) for (let k = 0; k < 5; k++) { const ang = Math.PI * (0.12 + 0.76 * k / 4), x = e * lerp(t0, t1, 0.5) * X, p = secPt(ang, 0.93, x), p2 = secPt(ang + 0.01, 0.93, x), n = vnrm(vcross([1, 0, 0], vsub(p2, p))); B.stud(p, K.vdot(n, vsub(p, [x, 0, ZC])) < 0 ? vmul(n, -1) : n, 0.034, MZ, 5); } }
    // the eye's raised socket on its back
    if (full && !C.lo) { const top = ZC + HT * 1.045; B.grid((u, v) => { const a = u * TAU, b = v * TAU, rr = 0.03 + 0.012 * Math.sin(b); return [Math.cos(a) * (0.3 + rr * Math.cos(b)), Math.sin(a) * (0.17 + rr * Math.cos(b)), top - 0.03 + rr * Math.sin(b)]; }, nu, 5, (u, v) => [ATT(MS, 0.3 + 0.5 * Math.sin(v * TAU)), u * 2 + 3, v], { cu: true, ctr: u => [Math.cos(u * TAU) * 0.3, Math.sin(u * TAU) * 0.17, top - 0.03] }); }
    return B; }
  // a blackened iron spine (x 0..1 along, radius 1), ribbed
  function core(B, nu) { B.grid((u, v) => { const r = 0.92 + 0.08 * Math.cos(v * TAU * 3); return [v, Math.cos(u * TAU) * r, Math.sin(u * TAU) * r]; }, nu, 6, (u, v) => [ATT(MI, Math.cos(v * TAU * 3) * 0.6), u * 2, v * 3], { cu: true, ctr: (u, v) => [v, 0, 0] }); return B; }
  // a bronze collar ring (axis x; radius 1): gilt lips, studs round its top
  function collar(B, C) { const nu = C.ar + 4, rows = [[-0.3, 0.9, 0.8], [-0.2, 0.98, 0.5], [0, 1.02, 0.1], [0.2, 0.98, 0.5], [0.3, 0.9, 0.8]];
    B.grid((u, v, i, j) => [rows[j][0], Math.cos(u * TAU) * rows[j][1], Math.sin(u * TAU) * rows[j][1]], nu, rows.length - 1, (u, v, i, j) => [ATT(MC, rows[j][2]), u * 4, v], { cu: true, ctr: (u, v) => [rows[Math.round(v * 4)][0], 0, 0] });
    if (C.riv) for (let k = 0; k < 6; k++) { const a = Math.PI * (0.1 + 0.8 * k / 5), n = [0, Math.cos(a), Math.sin(a)]; B.stud(vmul(n, 1.02), n, 0.085, MZ, 5); }
    return B; }
  // the tail's blade (x 0..1 to its point): four bronze faces, polished to its edges (one material: ids never blend across a face)
  function blade(B) { const sec = [[0, 0.5], [0.32, 0], [0, -0.5], [-0.32, 0]];
    for (let f = 0; f < 4; f++) { const a = sec[f], b = sec[(f + 1) % 4], p0 = [0, a[0], a[1]], p1 = [0, b[0], b[1]], tip = [1, 0, 0], mid = [0.35, (a[0] + b[0]) * 0.62, (a[1] + b[1]) * 0.62];
      const n = vcross(vsub(p1, p0), vsub(tip, p0)), nn = K.vdot(n, [0, a[0] + b[0], a[1] + b[1]]) < 0 ? vmul(n, -1) : n;
      const i0 = B.v(p0, nn, [ATT(MZ, 0.9), 0, 0]), i1 = B.v(p1, nn, [ATT(MZ, 0.9), 1, 0]), i2 = B.v(tip, nn, [ATT(MZ, 1), 0.5, 1]), i3 = B.v(mid, nn, [ATT(MZ, -0.2), 0.5, 0.35]);
      B.tri(i0, i1, i3); B.tri(i1, i2, i3); B.tri(i2, i0, i3); }
    return B; }

  /* THE HEAD (in its frame's units: f along the snout, l to its left, u up; drawn x 1.3 as headGeo's P): a lofted skull, the forehead's
     channel for the great eye, brows over the side eyes, a crest of three blades, the open underside a dark throat */
  const HA = [-0.72, -0.5, -0.25, 0, 0.25, 0.45, 0.62, 0.8, 0.95, 1.06, 1.13];
  const HW = [0.46, 0.8, 0.9, 0.82, 0.68, 0.58, 0.5, 0.4, 0.29, 0.17, 0.05], HT2 = [0.25, 0.31, 0.33, 0.32, 0.29, 0.27, 0.23, 0.19, 0.14, 0.09, 0.04], HD = [-0.16, -0.13, -0.12, -0.12, -0.11, -0.1, -0.09, -0.08, -0.07, -0.05, -0.03];
  const hsec = j => ({ a: HA[j], w: HW[j], t: HT2[j], d: HD[j] });
  function headTop(a, yn) { const g = Math.exp(-Math.pow((a - 0.5) / 0.26, 2)), brow = 0.1 * Math.exp(-Math.pow((a - 0.5) / 0.2, 2)) * Math.exp(-Math.pow((Math.abs(yn) - 0.66) / 0.16, 2)), chan = -0.06 * g * Math.exp(-Math.pow(yn / 0.24, 2)), crest = 0.05 * (a < 0.1 ? 1 : Math.exp(-Math.pow((a - 0.1) / 0.12, 2))) * Math.exp(-Math.pow(yn / 0.1, 2)), temple = 0.05 * Math.exp(-Math.pow((a + 0.3) / 0.25, 2)) * Math.exp(-Math.pow((Math.abs(yn) - 0.55) / 0.25, 2));
    return brow + chan + crest + temple; }
  const HANG = u => lerp(-0.32 * Math.PI, 1.32 * Math.PI, u);
  function headPt(j, u) { const s = hsec(j), ang = HANG(u), c = Math.cos(ang), sn = Math.sin(ang), y = s.w * sp(c, 0.5);
    const z = sn > 0 ? s.t * sp(sn, 0.32) + headTop(s.a, y / Math.max(0.05, s.w)) * Math.pow(sn, 1.5) : s.d * Math.pow(-sn, 0.7);
    return [s.a, y, z]; }
  function head(B, C) { const nu = C.lo ? 12 : C.ar + 6, nj = HA.length - 1;
    B.grid((u, v, i, j) => headPt(j, u), nu, nj, (u, v, i, j) => { const s = hsec(j), ang = HANG(u), sn = Math.sin(ang), yn = Math.cos(ang); const cv = sn < -0.1 ? -0.2 : headTop(s.a, sp(yn, 0.7)) * 6 + (Math.abs(yn) > 0.95 ? 0.3 : 0); return [ATT(MH, cv), u * 2.6 + 30, s.a * 1.3 + 30]; }, { ctr: (u, v) => [HA[Math.round(v * nj)], 0, 0.1] });
    // the underside: the roof of the dark throat, across from flank to flank
    B.grid((u, v, i, j) => { const L0 = headPt(j, 0), R0 = headPt(j, 1); return [lerp(L0[0], R0[0], u), lerp(L0[1], R0[1], u), lerp(L0[2], R0[2], u) + 0.03 * Math.sin(u * Math.PI)]; }, 6, nj, (u, v) => [ATT(MT, 0), u, v * 1.5], { ctr: (u, v) => [HA[Math.round(v * nj)], 0, 0.4] });
    // the snout's tip cap
    { const j = nj, c0 = B.v([HA[j] + 0.02, 0, 0.0], [1, 0, 0], [ATT(MH, 0.5), 30, 32]); let prev = B.v(headPt(j, 0), [1, 0, 0], [ATT(MH, 0.5), 30.1, 32]); for (let i = 1; i <= 8; i++) { const q = B.v(headPt(j, i / 8), [1, 0, 0], [ATT(MH, 0.5), 30 + i * 0.1, 32]); B.tri(c0, prev, q); prev = q; } }
    // the crest: three stone blades along the crown, leaning back, their edges worn bright
    [[-0.16, 0.2], [-0.4, 0.17], [-0.62, 0.13]].forEach(([a, h], k) => { const j = HA.findIndex(x => x > a), s0 = hsec(Math.max(0, j - 1)), s1 = hsec(j), t = lerp(s0.t, s1.t, (a - s0.a) / (s1.a - s0.a)) + 0.05;
      const base0 = [a + 0.1, 0, t - 0.02], base1 = [a - 0.12, 0, t - 0.02], tip = [a - 0.16, 0, t + h];
      for (const sd of [1, -1]) { const side = [a - 0.03, sd * 0.07, t + h * 0.25], n = vmul(vcross(vsub(base1, base0), vsub(tip, base0)), sd);
        const i0 = B.v(base0, n, [ATT(MS, 0.2), k, 0]), i1 = B.v(base1, n, [ATT(MS, 0.2), k + 0.3, 0]), i2 = B.v(tip, n, [ATT(MS, 1), k + 0.15, 0.3]), i3 = B.v(side, n, [ATT(MS, 0.1), k + 0.15, 0.1]);
        B.tri(i0, i3, i2); B.tri(i3, i1, i2); B.tri(i0, i1, i3); } });
    return B; }
  // the lower jaw (its frame at the hinge: f forward, z up): a stone keel under a dark mouth, two fangs at its front
  function jaw(B, C) { const nu = C.ar, js = [[0, 0.62, -0.16], [0.25, 0.74, -0.2], [0.55, 0.66, -0.19], [0.85, 0.5, -0.15], [1.15, 0.32, -0.1], [1.38, 0.16, -0.06], [1.5, 0.05, -0.04]], nj = js.length - 1;
    B.grid((u, v, i, j) => { const q = js[j], ang = lerp(Math.PI, Math.PI * 2, u), c = Math.cos(ang), sn = -Math.sin(ang); return [q[0], q[1] * sp(c, 0.65), -0.02 + q[2] * sp(sn, 0.55)]; }, nu, nj, (u, v, i, j) => [ATT(MS, Math.abs(u - 0.5) > 0.44 ? 0.6 : 0), u * 2 + 40, js[j][0] * 1.3 + 40], { ctr: (u, v) => [js[Math.round(v * nj)][0], 0, 0.1] });
    // the mouth's floor (dark throat) across the keel's top
    B.grid((u, v, i, j) => { const q = js[j]; return [q[0], lerp(-q[1], q[1], u) * 0.98, -0.02 - 0.02 * Math.sin(u * Math.PI)]; }, 4, nj, (u, v) => [ATT(MT, 0), u + 2, v * 1.5], { ctr: (u, v) => [js[Math.round(v * nj)][0], 0, -0.3] });
    // two fangs at its front, rising from the jaw's rim
    for (const sd of [1, -1]) { const b = [1.22, sd * 0.2, -0.04], tip = [1.26, sd * 0.17, 0.14];
      B.grid((u, v) => { const a = u * TAU, r = 0.035 * (1 - v); return vadd(lerp3(b, tip, v), [Math.cos(a) * r, Math.sin(a) * r, 0]); }, 6, 3, (u, v) => [ATT(MS, 0.5 + v * 0.4), u, v], { cu: true, ctr: (u, v) => lerp3(b, tip, v) }); }
    return B; }
  // the veil: a carved stone veil in the fin's frame (x along the head, y outward from its flank, z up), draped from the crown back over
  // the nape and down the neck, folded lengthwise, a gilt hem; spread and lifted as it rears
  function hood(B, C) { const nr = C.lo ? 4 : 6, ns = C.lo ? 6 : 9, IN = s => [0.16 - 1.2 * s, -0.55 + 0.2 * s, 0.34 - 0.14 * s], HM = s => [0.06 - 1.35 * s, 0.0 + 0.12 * s + 0.1 * Math.sin(Math.PI * s), -0.02 - 0.2 * s];
    const P = (r, s, off) => { const p = lerp3(IN(s), HM(s), r), f = Math.sin(r * Math.PI * 3.5 + s * 1.5) * Math.sin(Math.PI * Math.min(1, r * 1.3)) * 0.1 * (0.4 + s), sag = 0.06 * Math.sin(Math.PI * r) * (1 - 0.5 * s); return [p[0], p[1] + f * 0.6, p[2] + f + sag + off]; };
    for (const off of [0.025, -0.025]) B.grid((u, v) => P(u, v, off), nr, ns, (u, v) => [ATT(MS, Math.sin(u * Math.PI * 3.5 + v * 1.5) * 0.9 * (off > 0 ? 1 : -0.4)), u * 1.2 + 50 + (off > 0 ? 0 : 3), v * 1.6 + 50], { flip: off < 0 });
    B.grid((u, v) => { const a = u * TAU, p = P(1, v, 0), d = vnrm(vsub(P(1, Math.min(1, v + 0.03), 0), P(1, Math.max(0, v - 0.03), 0))), n1 = vnrm(vcross(d, [0, 0, 1])), n2 = vcross(n1, d); return vadd(p, vadd(vmul(n1, Math.cos(a) * 0.035), vmul(n2, Math.sin(a) * 0.035))); }, 5, ns, (u, v) => [ATT(MG, 0.4 + 0.4 * Math.cos(u * TAU)), u, v * 3], { cu: true, ctr: (u, v) => P(1, v, 0) });
    return B; }

  /* the set (per detail level): the body group's slots (every placed stone, metal and lid), the small eyes' group, the great eye */
  const NG = 6, NTD = 5;
  function set(L) { if (SETS[L] && G.MESH && G.MESH['body' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), out = {};
    const mk = f => { const B = RB(); f(B); return B.done(); };
    const segM = mk(B => drum(B, C, true)), tdM = mk(B => drum(B, { ar: C.lo ? 6 : 8, riv: 0 }, false)), coreM = mk(B => core(B, L ? 7 : 9)), colM = mk(B => collar(B, C)), bladeM = mk(B => blade(B));
    const headM = mk(B => head(B, C)), jawM = mk(B => jaw(B, C)), hoodM = mk(B => hood(B, C));
    const lidM = (() => { const B = GLM.builder(1); S3.lid(B, 1.1, Math.PI / 2 - 0.035, 1.38, C.ls, C.lv, ATT(MS, 0.1)); return B.done(); })();
    const eyeH = (() => { const B = GLM.builder(1); S3.eyeBall(B, 1, C.eye); S3.socket(B, 1.0, 0.07, C.eye, MAT.FLESH); return B.done(); })();
    const eyeS = (() => { const B = GLM.builder(1); S3.eyeBall(B, 1, C.eyeS); S3.socket(B, 1.0, 0.07, C.eyeS, MAT.FLESH); return B.done(); })();
    S3.eyeAtt(eyeS); S3.eyeAtt(eyeH);
    const list = [], SL = {}; const add = (k, m, n) => { SL[k] = list.length; for (let i = 0; i < n; i++) list.push(m); };
    add('seg', segM, R0.NS); add('core', coreM, NG + 4); add('col', colM, 2); add('td', tdM, NTD); add('blade', bladeM, 1); add('head', headM, 1); add('jaw', jawM, 1); add('hood', hoodM, 2); add('lid', lidM, 2 * (R0.NS + 2) + 2);
    const body = S3.group(list);
    // each drum its own stretch of the marble (an offset of its surface coordinates)
    for (let k = 0; k < R0.NS + NTD; k++) { const slot = body.slots[k < R0.NS ? SL.seg + k : SL.td + k - R0.NS], off = slot.off, nv = slot.b.nv; for (let i = 0; i < nv; i++) { body.att[off + i * 3 + 1] += 16 * (k + 1); body.att[off + i * 3 + 2] += 5 * (k + 1); } }
    out['body' + L] = body; out['eyes' + L] = S3.group(Array(R0.NS + 2).fill(eyeS)); out['eyeH' + L] = eyeH;
    Object.assign(G.MESH, out); SETS[L] = { C, SL, ms: nowMs() - t0 }; return SETS[L]; }

  /* an eye's frame at p: gaze g, its slit along z0 */
  function eyeR(g, z0) { const gz = vnrm(g), zz = vnrm(vsub(z0, vmul(gz, K.vdot(z0, gz)))); return M3(gz, vcross(zz, gz), zz); }
  // a part's frame along the chain at k: x toward the head (pitched a little with the chain), z up
  function segFrame(S, k) { const a = S[k - 1], b = S[Math.min(S.length - 1, k + 1)]; let d = vsub(a, b); const h = Math.hypot(d[0], d[1]) || 1; d = [d[0] / h, d[1] / h, cl(d[2] / h, -0.35, 0.35)]; return K.frameXZ(d, [0, 0, 1]); }
  function pose(FX, m, o) { const R0 = RIG(), L = MN.lod(), SL = set(L).SL, ME = G.MESH, M = FX.mem || {}; if (!M.chain) R0.solve(m, M, 0, true);
    const S = M.chain, ox = m.x, oy = m.y, items = [], halo = [], occ = [], bt = M.bt || 0, fl2 = o.flash ? 1 : 0, st = M.settle || ZERO8, NS = R0.NS, rel = p => [p[0] - ox, p[1] - oy, p[2]];
    const BD = ME['body' + L], EY = ME['eyes' + L], NLID = 2 * (NS + 2) + 2; let nL = 0;
    const lidsAt = (p, Re, sc, open) => { for (const ph of [0, Math.PI]) S3.gput(BD, SL.lid + nL++, S3.lidR(Re, ph, cl(open) * 1.25), rel(p), sc); };
    // the segments: drums, their eyes and lids; the iron spine and the hinge straps between them
    let eyeGl = 0; const FR = [], CEN = [];
    for (let i = 0; i < NS; i++) { const sg = R0.segMesh(S, i, M), w = sg.w, base = sg.p[2] - 0.16 * w, sti = st[i], Rf = segFrame(S, i + 1), sc = [SK * w, SK * w, SK * w * (1 - sti * 0.22)], o0 = [sg.p[0], sg.p[1], base];
      S3.gput(BD, SL.seg + i, Rf, rel(o0), sc); FR.push({ R: Rf, s: SK * w }); CEN.push(vadd(o0, vmul(Rf.z, ZC * sc[2])));
      if (L === 0) occ.push(rel(CEN[i]).concat([0.47 * SK * w]));
      const top = vadd(o0, vmul(Rf.z, (ZC + HT * 1.045) * sc[2] - 0.03)), eye = (M.segEye || ZERO8)[i] || 0, hk = (M.segHit || ZERO8)[i] || 0, ew = 0.27 * w * (1 + eye * 0.15), shiver = eye < 0.05 ? Math.max(0, Math.sin(bt * 0.9 + i * 1.7) - 0.93) * 2 : 0, Re = eyeR(vadd(Rf.z, [0, 0.35, 0]), Rf.x), esc = [ew * 0.5, ew * 0.55, ew];
      S3.gput(EY, i, Re, rel(top), esc); lidsAt(top, Re, esc, Math.max(0, eye * 1.05 - 0.05) + shiver); eyeGl = Math.max(eyeGl, eye * 0.6 + hk * 0.4);
      if (eye > 0.3) halo.push([vadd(top, [0, 0, 0.1]), 0.9 * w, COL.RED_HI, 0.4 * eye]);
      const num = (M.segNum || ZERO8)[i]; if (num > 0 && eye > 0.1) { const nxt = M.segNext === num, an = Math.atan2(Rf.x[1], Rf.x[0]); for (let k = 0; k < num; k++) { const a = (k - (num - 1) / 2) * 0.42; halo.push([[top[0] + Math.cos(an) * a, top[1] + Math.sin(an) * a, top[2] + 0.95 + Math.sin(bt * 3 + i) * 0.05], nxt ? 0.36 + 0.06 * Math.sin(bt * 12) : 0.26, nxt ? COL.WHITE : COL.AMBER, Math.min(1, eye * 1.4) * (nxt ? 0.95 : 0.75)]); } } }
    for (let k = 0; k < NG; k++) { const A1 = FR[k], B1 = FR[k + 1], a = vadd(CEN[k], vmul(A1.R.x, -0.3 * A1.s)), b = vadd(CEN[k + 1], vmul(B1.R.x, 0.3 * B1.s));
      S3.gitem(BD, SL.core + k, S3.segItem(null, a, b, 0.24 * Math.min(A1.s, B1.s), ox, oy)); }
    // the neck: an iron spine under two collars
    const Hg = R0.headGeo(M), nape = Hg.nape, s1 = vadd(CEN[0], vmul(FR[0].R.x, 0.3 * FR[0].s)), nm = [(s1[0] + nape[0]) / 2, (s1[1] + nape[1]) / 2, Math.max(s1[2], nape[2]) * 0.92 + 0.12], hst = st[7];
    S3.gitem(BD, SL.core + NG, S3.segItem(null, s1, nm, 0.3, ox, oy)); S3.gitem(BD, SL.core + NG + 1, S3.segItem(null, nm, nape, 0.27, ox, oy));
    [[s1, nm, 0.6], [nm, nape, 0.4]].forEach(([p0, p1, k2], j) => { const w = 0.36 - j * 0.04; S3.gput(BD, SL.col + j, K.frameXZ(vsub(p1, p0), [0, 0, 1]), rel(lerp3(p0, p1, k2)), [w * 0.9, w, w]); });
    // the tail: five diminishing drums along a curve from the last segment to the blade at its tip
    { const F6 = FR[NS - 1], ta = CEN[NS - 1], tb = S[NS + 1], tl = vlen(vsub(tb, ta)) || 1, ctrl = vadd(ta, vmul(F6.R.x, -0.5 * tl)); ctrl[2] += 0.12 + (M.tailLift || 0) * 0.35;
      const bz = t => lerp3(lerp3(ta, ctrl, t), lerp3(ctrl, tb, t), t), w6 = R0.WK[NS - 1] * SK;
      [[0.22, 0.74], [0.38, 0.62], [0.54, 0.52], [0.69, 0.43], [0.82, 0.34]].forEach(([t, k], j) => { const p = bz(t), Rt = K.frameXZ(vsub(bz(t - 0.05), p), [0, 0, 1]), s = w6 * k, sz = s * (1 - st[NS - 1] * 0.22); S3.gput(BD, SL.td + j, Rt, rel(vadd(p, vmul(Rt.z, -ZC * sz))), [s, s, sz]); });
      S3.gitem(BD, SL.core + NG + 2, S3.segItem(null, ta, bz(0.46), 0.14, ox, oy)); S3.gitem(BD, SL.core + NG + 3, S3.segItem(null, bz(0.46), bz(0.86), 0.1, ox, oy));
      const pb = bz(0.88), d = vnrm(vsub(tb, pb)); S3.gitem(BD, SL.blade, S3.segItem(null, pb, vadd(tb, vmul(d, 0.45)), 0.15, ox, oy)); }
    // the head, its jaw (parting as it attacks), the veil's two plates (spread and lifted as it rears)
    const f = Hg.f, l = Hg.l, u = Hg.u, H = Hg.H, fin = M.fin || 0, fl = 1 + fin * 0.22, flk = fin * 0.16 + Math.sin(bt * 2.4) * 0.03, W = 0.92 + fin * 0.05, eye = cl(M.eyeR || 0), HS = 1.3 * 1.04;
    S3.gput(BD, SL.head, M3(f, l, u), rel(H), [HS, HS, HS]);
    { const ja = eye * 0.13 + (M.rear || 0) * 0.08 + (M.reel || 0) * 0.18 + Math.max(0, Math.sin(bt * 0.7) - 0.8) * 0.25, cj = Math.cos(ja), sj = Math.sin(ja), fj = vsub(vmul(f, cj), vmul(u, sj)), uj = vadd(vmul(u, cj), vmul(f, sj)), hp = vadd(H, vmul(vadd(vmul(f, -0.42), vmul(u, -0.04)), HS));
      S3.gput(BD, SL.jaw, M3(fj, l, uj), rel(hp), [HS, HS, HS]); }
    [1, -1].forEach((s2, j) => { const ly = vadd(vmul(l, s2 * fl * 1.3), vmul(u, flk * 1.3 / 0.6)); S3.gput(BD, SL.hood + j, M3(vmul(f, 1.3), ly, vmul(u, 1.3)), rel(vadd(H, vmul(l, s2 * W * 1.3 * 0.86)))); });
    if (L === 0) occ.push(rel(vadd(H, vmul(u, 0.2))).concat([0.75]));
    // the small side eyes, glaring half-lidded (wider as it attacks)
    [1, -1].forEach((s2, j) => { const p = Hg.P(0.6, s2 * 0.5, 0.1), Re = eyeR(vadd(vadd(vmul(l, s2 * 0.85), vmul(f, 0.45)), vmul(u, 0.25)), u), esc = [0.075, 0.085, 0.12]; S3.gput(EY, NS + j, Re, rel(p), esc); lidsAt(p, Re, esc, 0.45 + eye * 0.5); });
    S3.gdone(EY); items.push({ mesh: EY, kind: 2, glow: Math.max(eyeGl, eye * 0.3), glow2: fl2, spill: 0.55, outline: false, wear: 0.4 });
    // the great eye (its own draw) and its two lids
    const ep = Hg.P(0.5, 0, 0.29), fire = M.U && (M.U.st === 'fire' || M.U.st === 'frozen') ? 1 : 0, eh = M.eyeHit || 0, Rh = eyeR(vadd(u, vmul(f, 0.55)), vsub(Hg.crown, Hg.tip)), hsc = [0.26, 0.3, 0.56];
    items.push({ mesh: ME['eyeH' + L], R: Rh, o: rel(ep), sc: hsc, spill: cl(0.6 - fire * 0.45 + eh * 0.3), glow: eye * 0.4 + fire * 1.0 + eh * 0.4, kind: m.stunT > 0 && M.stunKind === 'reel' ? 1 : 0, glow2: fl2, fx: hst * 0.75, outline: false, wear: 0.5 });
    lidsAt(ep, Rh, hsc, eye);
    for (let k = nL; k < NLID; k++) S3.ghide(BD, SL.lid + k);
    S3.gdone(BD); let stAvg = 0; for (let i = 0; i < 8; i++) stAvg += st[i] / 8;
    items.unshift({ mesh: BD, kind: 3, glow2: Math.max(fl2, (M.eyeHit || 0) * 0.6), fx: stAvg * 0.85, wear: 0.6 });
    if (eye > 0.03) halo.push([ep, 1.6 + fire * 0.8, COL.REDL, Math.min(1, 0.35 * eye + fire * 0.4 + eh * 0.4) * 0.7]);
    INFO.lod = L; return { items, halo, S, occ }; }

  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem || {}; let R;
    try { const t0 = nowMs(); R = pose(FX, m, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Thessarym: pose', e); return false; }
    const rise = M.rise == null ? 1 : M.rise, R0 = RIG(), gl = M.glide || 0;
    // its shadow on the flagstones: the ring's, or (gliding) soft pools along the body
    if (gl < 0.5) FX.K.shade(c, X, Y0 + T * 0.15, T * (R0.RR + 1.6), T * (R0.RR + 1.0), (0.45 * rise + 0.25) * (1 - gl * 2), '#14120E');
    if (gl > 0.05) for (let k = 1; k < R.S.length; k += 2) { const p = R.S[k]; FX.K.shade(c, X + (p[0] - m.x) * T, Y0 + (p[1] - m.y) * T + T * 0.12, T * 1.1, T * 0.7, 0.42 * Math.min(1, gl * 1.5), '#14120E'); }
    if (rise < 0.999) FX.K.shade(c, X, Y0, T * (R0.RR + 1.2), T * (R0.RR + 0.8), 0.6 * (1 - rise * 0.6), '#060506');
    let ok = false; try { ok = MN.draw(c, X, Y0, T, R.items, { light: 'reliquary', t: M.bt || t, flash: m.flash > 0 ? 1 : 0, clip: 0, occ: R.occ.length ? R.occ : null, res: (K.lowFx() ? 0.8 : 1) * (1 - 0.3 * gl) }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Thessarym: draw', e); }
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
      if (U && U.st !== 'end') { const tot = U.st === 'lock' ? U.lock + U.frz : U.st === 'frozen' ? U.frz : U.st === 'fire' ? U.fire : U.open + U.lock + U.frz, left = U.st === 'lock' ? U.lock - U.t + U.frz : U.st === 'frozen' ? U.frz - U.t : U.st === 'fire' ? U.fire - U.t : U.open - U.t + U.lock + U.frz;
        S3.ring(Q, EX, EY, T * 1.3, cl(left / Math.max(0.01, tot)), U.st === 'fire' ? COL.HOT : COL.REDL, 0, 0.9); }
      if (m.stunT > 0 && M.stunKind === 'reel') S3.ring(Q, EX, EY, T * 1.4, cl(m.stunT / 1.5), COL.HOT, 0, 0.9);
    } finally { F.flush(c); }
    return true; }
  function preload(P) { if (!P || !P.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO);
  return { G, gpu, draw, overlay, drawFx, preload, info, get kit() { return A; } };
})();
