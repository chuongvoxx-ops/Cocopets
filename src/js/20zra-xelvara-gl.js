/* ---------- (v481 CB) XELVARA, THE COMET BROOD in three dimensions (Rift 10's second boss: the Refracting Lagoon) ----------
   The 2D jellyfish of 20zr-rift-fiend-colours-2.js rebuilt on the GPU (COL3, 20zqa) from its drawing and posed every frame on the
   fight's own skeleton (its RIG: pose() for the bell's frame, swell, fold and the fragments; restPts()/lanePts() for the tentacles at
   rest and slamming), drawn in the fight's own view (the 2D's: 25 degrees up, the bell's y squashed by FLAT), so every part lies where
   the 2D drew it; hit areas, weak points (the bright fragment, the tips, the core), timings and the fight untouched.
   THE BELL: the 2D's faceted dome (four rings of twelve, the facets fanned from their centres) as dark star-glass in four cel tones of
   indigo with a blue rim, glassy facet edges, a glint, the bright fragment's colour glowing through it, its starfield twinkling (FGFX);
   SIX POINTED RIM SEGMENTS (two facets about a ridge, a darker inner face) folding in as it swims and for the pulse (their points
   glowing), snapping open. FOUR WHITE TENTACLES: soft cel white tubes with rings of pale lavender light and a knob at the tip, hanging
   and drifting, rearing up over the bell and slamming down their lanes, lying on the floor when it rests (the tips amber).
   THE FRAGMENTS: three turning bipyramids of light (amber, cyan, white) circling inside the bell; the bright one comes forward and
   blazes. Its light (one FGFX pass in the air): the fragments' glows, the bright one's turning rays, the core's star while it rests, the
   seal's pale shell, the comets coming down, the beams, the orb, a burst at each phase.
   (round 2: a vast deep-sea star-jelly lit as Rift 03's bosses: the dome a smooth grid of deep indigo gel faked opaque (light through
   its thin rim, a nebula of stars inside at two depths, radial canals and the ring canal with light running down them, four gonads, a
   wet sheen) with a frilled skirt rippling under the rim, flaring wider and flatter as a tentacle rears; the segments kept as lappets;
   the tentacles translucent with rings of stinging nodes and a bioluminescent pulse; twelve long trailing filaments draped over the
   sand; the fragments jagged burning glass.) Draws: the bell (a grid rewritten each frame), its lappets, the tentacles, the filaments
   (one mesh each), the fragments (one group): 5.
   Death (its fight has no ending of its own; drawn over the field while the win plays): it jolts and flares, its segments go limp, the
   fragments scatter and gutter out, the bell sinks to the sand, dims to grey glass and fades into rising motes.
   Its marks (one FGFX pass, under everything): the pulse's preview ripples and its three mint safe lanes, the rings rolling out with
   their gaps, the comets' circles, the beams' and slams' lanes, the orb's circle, melted glass where comets fell, cracks down slammed
   lanes, where hatchlings will land; the stun's draining ring in the air (no countdown numbers). */
const XELVARA_GL = (() => {
  const C3 = COL3, S3 = C3.S3, MN = C3.MN, Y = C3.Y, A = C3.A, K = C3.K, { TAU, cl, lerp, vadd, vsub, vmul, vnrm, vcross, vdot, vlen, M3 } = K, MAT = C3.MAT, nowMs = K.nowMs;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.xelvara ? FIEND_DEFS.xelvara.RIG : null; } catch (e) { return null; } };
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null], DBG = { only: null };   // (DBG.only: draw only these items: a test's probe)
  const CFG = [{ q: 1, nu: 48, nv: 12, br: 18, bl: 48, nf: 12, fu: 28, fv: 5 }, { q: 0.6, nu: 24, nv: 7, br: 12, bl: 28, nf: 8, fu: 16, fv: 4 }];   // (round 2: the bell a smooth grid (br rings, 4 of them its frill; bl round), nf trailing filaments)
  const G = A.model('Xelvara', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  const WHITE = '#FFFFFF', AMB = '#FFB347', CYA = '#5FEFFF', PULSE_T = '#7A48E8', PULSE_HI = '#E8DCFF', GAP_T = '#10B884', SLAM_T = '#E8406E', SEALC = '#D8D0FF';
  const sm = u => { u = cl(u); return u * u * (3 - 2 * u); };
  /* the fight's view: screen y = y FLAT - z VK (the bell drawn 25 degrees up), its depth along (0, VK, FLAT); a screen point (metres from the
     ground point) with a depth lifted back into that 3D (its projection exact) */
  let CAM = null, EY = null, ED = null;
  function cam(R0) { if (CAM) return CAM; const py = [0, R0.FLAT, -R0.VK], pd = vnrm([0, R0.VK, R0.FLAT]), ly = vlen(py), ey = vmul(py, 1 / ly); let ed = vsub(pd, vmul(ey, vdot(pd, ey))); ed = vnrm(ed); EY = vmul(ey, 1 / ly); ED = ed; return (CAM = { py, pd }); }
  const lift = (sx, sy, d) => [sx + EY[0] * sy + ED[0] * d, EY[1] * sy + ED[1] * d, EY[2] * sy + ED[2] * d];
  const dep = p => vdot(p, ED);
  /* ---- the meshes ---- */
  // a mesh of flat triangles rewritten every frame (fixed topology: tri k's attributes set once)
  function flatDyn(spec) { const n = spec.length, pos = new Float32Array(n * 9), nrm = new Float32Array(n * 9), att = new Float32Array(n * 9), idx = new Uint16Array(n * 3);
    spec.forEach((s, k) => { for (let v = 0; v < 3; v++) { att[k * 9 + v * 3] = s.m; att[k * 9 + v * 3 + 1] = s.e[v]; att[k * 9 + v * 3 + 2] = s.a == null ? 1 : s.a; idx[k * 3 + v] = k * 3 + v; } });
    return { pos, nrm, att, idx, nv: n * 3, ntri: n, gl: null, dyn: true }; }
  /* (a folded segment can make a facet degenerate: never a NaN normal) */
  function wtri(M, k, a, b, c, out) { let n = vcross(vsub(b, a), vsub(c, a)); const l = vlen(n); n = l > 1e-7 ? vmul(n, 1 / l) : [0, 0, 1]; if (out && vdot(n, vsub(a, out)) < 0) n = vmul(n, -1); const P = M.pos, N = M.nrm, o = k * 9;
    P[o] = a[0]; P[o + 1] = a[1]; P[o + 2] = a[2]; P[o + 3] = b[0]; P[o + 4] = b[1]; P[o + 5] = b[2]; P[o + 6] = c[0]; P[o + 7] = c[1]; P[o + 8] = c[2]; for (let v = 0; v < 3; v++) { N[o + v * 3] = n[0]; N[o + v * 3 + 1] = n[1]; N[o + v * 3 + 2] = n[2]; } }
  // the bell's layout: the dome's facets fanned from their centres (edge 0 there, 1 at the corners: the glassy facet edges), then the six segments (two facets out, two in)
  const NR = 3;
  function segSpec() { const S = [];
    for (let j = 0; j < 6; j++) for (const sub of [0.1, 0.2]) { S.push({ m: MAT.BELL + sub, e: [0, 0.5, 1] }, { m: MAT.BELL + sub, e: [0, 1, 0] }, { m: MAT.BELL + sub, e: [0, 1, 0.5] }, { m: MAT.BELL + sub, e: [0, 0, 1] }); }
    return S; }
  // a fragment: a bipyramid (four sides), its faces fanned from their centres (edge 0 there: its white heart)
  function fragMesh(sub) { const B = C3.raw(), rn = Y.rng(91 + sub * 100), eq = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU + rn() * 0.4, r = 0.55 * (0.75 + 0.45 * rn()); return [Math.cos(a) * r, Math.sin(a) * r, (rn() - 0.5) * 0.25]; }), top = [0.08, -0.05, 1.15], bot = [-0.06, 0.05, -0.8];   /* (the 2D's narrow shard: 1.15 up, 0.8 down, about half as wide; round 2: a jagged six-sided chunk of glass) */
    for (let i = 0; i < 6; i++) for (const ap of [top, bot]) { const a = eq[i], b = eq[(i + 1) % 6], ce = vmul(vadd(vadd(a, b), ap), 1 / 3); B.ftri(ce, a, b, MAT.FRAG + sub, 0, 1, 1, 1, [0, 0, 0]); B.ftri(ce, b, ap, MAT.FRAG + sub, 0, 1, 1, 1, [0, 0, 0]); B.ftri(ce, ap, a, MAT.FRAG + sub, 0, 1, 1, 1, [0, 0, 0]); }
    return B.done(); }
  function set(L) { if (SETS[L] && G.MESH && G.MESH['bell' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), out = {};
    const nd = C.br - 4; out['bell' + L] = Y.mkGrid(C.br, C.bl, (i, j) => [i <= nd ? 0.02 + 0.98 * i / nd : 1 + 0.25 * (i - nd) / 4, j / C.bl, MAT.BELL], MAT.BELL); out['segs' + L] = flatDyn(segSpec());
    out['fil' + L] = C3.multiGrid(C.nf, C.fu, C.fv, (i, j, k) => [i / C.fu, k + j / C.fv * 0.9, MAT.TENT + 0.1], MAT.TENT);
    out['tent' + L] = C3.multiGrid(4, C.nu, C.nv, (i, j, k) => [i / C.nu, k + j / C.nv * 0.9, MAT.TENT], MAT.TENT);
    out['frags' + L] = S3.group([fragMesh(0), fragMesh(0.1), fragMesh(0.2)]);
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* ---------- posing ---------- */
  // the dying jellyfish's state over the fight's own (visual only)
  function dieMem(M, k, R0) { const s1 = sm(k / 0.5), s2 = sm((k - 0.3) / 1.2);
    return Object.assign({}, M, { recoil: Math.max(M.recoil || 0, 0.8 * (1 - s2)), flare: Math.max(M.flare || 0, s1 * (1 - s2)), c: lerp(M.c || 0, -0.2, s2), rest: s2, seal: 0, br: [0, 0, 0], alt: lerp(M.alt == null ? R0.ALT : M.alt, 0.55, sm((k - 0.4) / 1.6)), tent: [null, null, null, null] }); }
  // the tentacles in 3D: hanging, reared, lying (the 2D's own points, lifted), blended as the 2D blends them
  function tent3(R0, P, M, i) { const rt = R0.rootOf(P, i), zl = P.z0 / R0.VK, root = [rt.x, rt.y, -0.1], rr0 = P.rot(root[0], root[1], root[2]), dRoot = vsub(rr0, root), up = p => [p[0], p[1], p[2] + zl], bt = P.bt, n = R0.TNN;
    const hang = () => { const ca = Math.cos(rt.a), sa = Math.sin(rt.a), zb = -(P.z0 - 0.45) / R0.VK, out = [];
      for (let k = 0; k < n; k++) { const u = k / (n - 1), sw = Math.sin(bt * 1.5 + i * 1.9 - u * 2.8) * 0.5 * u, sw2 = Math.cos(bt * 1.05 + i * 2.3 - u * 2) * 0.3 * u, rr = R0.ROOT_R + 1.25 * u + 0.35 * Math.sin(u * Math.PI);
        let x = ca * rr - sa * sw + ca * sw2, y = sa * rr + ca * sw + sa * sw2, z = lerp(-0.1, zb, Math.pow(u, 0.95)); if (u > 0.72) { const e = (u - 0.72) / 0.28; x += ca * e * e * 0.55; y += sa * e * e * 0.55; z += e * e * 0.5; }
        out.push(vadd(up([x, y, z]), vmul(dRoot, 1 - u))); } return out; };
    const reared = la => { const cl2 = Math.cos(la), sl = Math.sin(la), px = -sl, py = cl2, sg = (rt.x * px + rt.y * py) >= 0 ? 1 : -1, out = [];
      const C0 = [rt.x, rt.y, -0.1], C1 = [rt.x + px * sg * 1.8 + cl2 * 0.5, rt.y + py * sg * 1.8 + sl * 0.5, -0.7], C2 = [px * sg * 3.6 - cl2 * 0.3, py * sg * 3.6 - sl * 0.3, 1.6], Cq = [px * sg * 2.1 - cl2 * 1.5 + Math.sin(bt * 23) * 0.06, py * sg * 2.1 - sl * 1.5, 4.5 + Math.sin(bt * 27) * 0.06];
      for (let k = 0; k < n; k++) { const u = k / (n - 1), v = 1 - u, b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u, p = [0, 1, 2].map(j => C0[j] * b0 + C1[j] * b1 + C2[j] * b2 + Cq[j] * b3); out.push(vadd(up(p), vmul(dRoot, 1 - u))); } return out; };
    // the floor's points (rest, lane: metres on the floor from its ground point) lifted at the floor's depth; those between root and floor at a depth between
    const r3 = up(rr0), rD = dep(r3), floorPts = pts => pts.map((q, k) => { if (k === 0) return r3; const gd = q[1] * R0.VK / R0.FLAT; if (k < 4) { const u = k / 4; return lift(q[0], q[1], lerp(rD, gd, u)); } return lift(q[0], q[1], gd); });
    const blend = (a, b, u) => a.map((p, k) => K.vlerp(p, b[k], u));
    const Tn = (M.tent || [])[i], rest = P.rest || 0; let base = hang(); if (rest > 0.01) base = blend(base, floorPts(R0.restPts(P, i, bt)), sm(rest));
    if (!Tn) return base;
    if (Tn.st === 'lift') return blend(base, reared(Tn.a), sm(Tn.k));
    if (Tn.st === 'strike') return blend(reared(Tn.a), floorPts(R0.lanePts(P, i, Tn.a)), Tn.k * Tn.k);
    if (Tn.st === 'lie') return floorPts(R0.lanePts(P, i, Tn.a));
    if (Tn.st === 'back') return blend(floorPts(R0.lanePts(P, i, Tn.a)), base, sm(Tn.k));
    return base; }
  function pose(FX, m, o) { const R0 = RIG(), L = MN.lod(), SE = set(L), ME = G.MESH, M0 = FX.mem || {}, M = o.die != null ? dieMem(M0, o.die, R0) : M0, P = R0.pose(FX, m, M), zl = P.z0 / R0.VK, items = [], halo = [], dk = o.die != null ? sm((o.die - 0.3) / 1.3) : 0, fl2 = o.flash ? 1 : 0;
    cam(R0); const up = q => [q[0], q[1], q[2] + zl], R = (x, y, z) => up(P.rot(x, y, z));
    // the bell: the dome's facets and the six segments, written in the fight's view
    /* (round 2) the bell: a smooth dome of gel, lobed faintly between its canals, its frilled skirt rippling under the rim; it flares (wider, flatter) as a tentacle rears to strike */
    const BM = ME['bell' + L], SM = ME['segs' + L], C = SE.C, nb = C.br, nl = C.bl, nd = nb - 4, bt0 = M.bt || 0, flr = Math.max(0, ...(M.tent || []).map(q => q && q.st === 'lift' ? sm(q.k) : q && q.st === 'strike' ? 1 - q.k : 0)), rimM = 1 + 0.12 * flr, domeM = 1 - 0.14 * flr, rimR = R0.BR * P.rimK * rimM;
    for (let i = 0; i <= nb; i++) { let rr, z; if (i <= nd) { const ph = (1 - (0.02 + 0.98 * i / nd)) * Math.PI / 2; rr = R0.BR * Math.cos(ph) * lerp(P.rimK * rimM, 1, ph / 1.3); z = R0.DH * P.domeK * domeM * Math.sin(ph); } else { const f = (i - nd) / 4; rr = rimR * (1 + 0.1 * f); z = -0.3 * R0.BR * f; }
      for (let j = 0; j <= nl; j++) { const lon = j / nl * TAU, f = i > nd ? (i - nd) / 4 : 0; let r2 = rr, z2 = z; if (i <= nd) r2 *= 1 + 0.035 * Math.sin(lon * 8) * Math.sin(Math.PI * i / nd); else { r2 += 0.08 * R0.BR * Math.sin(lon * 13 + bt0 * 2.2) * f; z2 += 0.06 * R0.BR * Math.cos(lon * 13 + bt0 * 2.2 + 1) * f; }
        const p = R(Math.cos(lon) * r2, Math.sin(lon) * r2, z2), q = (j * (nb + 1) + i) * 3; BM.pos[q] = p[0]; BM.pos[q + 1] = p[1]; BM.pos[q + 2] = p[2]; } }
    Y.gridNormals(BM, true); let t = 0; const top = R(0, 0, R0.DH * P.domeK * domeM);   // (its crown: the seal's halo, the stun's ring, the bursts are placed by it)
    for (let j = 0; j < 6; j++) { const th = R0.SEG_A[j], f = P.fold[j], rr = rimR, ct = Math.cos(th), st = Math.sin(th), tx = -st, ty = ct;
      const Ap = [Math.cos(th - R0.SEG_HW) * rr, Math.sin(th - R0.SEG_HW) * rr, 0], Bp = [Math.cos(th + R0.SEG_HW) * rr, Math.sin(th + R0.SEG_HW) * rr, 0], Mi = [ct * (rr + 0.1), st * (rr + 0.1), 0.06], tipR = rr + R0.SEG_L * Math.cos(f), Tp = [ct * tipR, st * tipR, -R0.SEG_L * Math.sin(f)];
      const side = (E, sg) => [(E[0] + Tp[0]) / 2 + tx * 0.16 * sg, (E[1] + Tp[1]) / 2 + ty * 0.16 * sg, (E[2] + Tp[2]) / 2], Sa = side(Ap, -1), Sb = side(Bp, 1), w = q => R(q[0], q[1], q[2]), oc = R(0, 0, 0.6);
      const nIn = (a, b, c) => { const n = vnrm(vcross(vsub(b, a), vsub(c, a))); return n; }, inset = (q, n) => vadd(q, vmul(n, -0.05));
      const quad = (a, b, c, d) => { wtri(SM, t++, a, b, c, null); wtri(SM, t++, a, c, d, null); };
      const qa = [w(Ap), w(Sa), w(Tp), w(Mi)], qb = [w(Mi), w(Tp), w(Sb), w(Bp)];
      quad(qa[0], qa[1], qa[2], qa[3]); quad(qb[0], qb[1], qb[2], qb[3]);   /* (wtri / quad write SM: the lappets) */
      let na = nIn(qa[0], qa[1], qa[2]); if (vdot(na, vsub(qa[0], oc)) < 0) na = vmul(na, -1); let nb = nIn(qb[0], qb[1], qb[2]); if (vdot(nb, vsub(qb[0], oc)) < 0) nb = vmul(nb, -1);
      quad(...qa.map(q => inset(q, na))); quad(...qb.map(q => inset(q, nb))); }
    K.commit(SM);
    const V = M.fv, bi = V && !V.done && V.state !== 'end' ? V.i : 3, bb = bi < 3 ? (M.br || [0, 0, 0])[bi] || 0 : 0, glowK = Math.max(0, P.c) * 0.6 + (M.flare || 0) * 0.4;
    // (opaque dark glass: no blended pass (cheaper, one pipeline state); the fragments are laid just in front of it, as the 2D paints them over it)
    { const bq = { glow: bb * (1 - dk), glow2: fl2 * 0.5, spill: bi, wear: glowK * (1 - dk), fx: o.die != null ? dk : P.seal, kind: o.die != null ? 1 : 0 }; items.push(Object.assign({ mesh: BM }, bq), Object.assign({ mesh: SM }, bq)); }
    // the tentacles
    const TM = ME['tent' + L], tw = u => { const r = lerp(R0.TW0, R0.TW1, u) * 0.5 * P.S, kn = u > 0.84 ? Math.sin(cl((u - 0.84) / 0.16) * Math.PI) * 0.24 : 0; return u > 0.985 ? r * 0.3 : r + kn; };
    let hitI = 0, hitK = 0; const tips = [], tw2 = (u, th) => tw(u) * (1 + 0.2 * Math.pow(Math.max(0, Math.sin(u * 40)), 4) * (0.55 + 0.45 * Math.sin(th * 3 + u * 17))); for (let i = 0; i < 4; i++) { const pts = tent3(R0, P, M, i); Y.sweep(TM.views[i], pts, tw2); tips.push(pts[pts.length - 1]); const h = (M.tipHit || [])[i] || 0; if (h > hitK) { hitK = h; hitI = i + 1; } }
    // (the tips' own soft glow: lavender-white as they drift, amber when they rest on the floor)
    if (o.die == null) for (const p of tips) halo.push([p, 0.75 + 0.35 * (P.rest || 0), (P.rest || 0) > 0.5 ? '#FFE6B0' : '#E8E2FF', 0.3 + 0.3 * (P.rest || 0)]);
    K.commit(TM); items.push({ mesh: TM, glow: (P.rest || 0) > 0.5 ? P.rest * (1 - dk) : 0, glow2: fl2, spill: hitI ? hitI + Math.min(0.99, hitK) : 0, kind: o.die != null ? 1 : 0, fx: dk });
    /* (round 2) the trailing filaments: long thin stinging threads from the rim between the lappets, swaying, draped over the sand where they reach it */
    { const FM = ME['fil' + L], nf = C.nf, rs = P.rest || 0; for (let k = 0; k < nf; k++) { const lon = (k + 0.5) / nf * TAU + 0.13, ca = Math.cos(lon), sa = Math.sin(lon), root = R(ca * rimR * 1.02, sa * rimR * 1.02, -0.2 * R0.BR), h0 = Math.max(0.15, root[2] - 0.1), Lf = (4.4 + 1.3 * Math.sin(k * 2.7)) * P.S, pts = [];
        for (let q = 0; q <= 8; q++) { const u = q / 8, d = Lf * u, drop = Math.min(d, h0), lie = Math.max(0, d - h0), hor = 0.22 * d * (1 - rs) + lie * 0.9, sw = Math.sin(bt0 * 1.3 + k * 1.7 - u * 3) * 0.4 * u, sw2 = Math.cos(bt0 * 0.9 + k * 2.1 - u * 2.5) * 0.2 * u;
          pts.push([root[0] + ca * hor - sa * sw, root[1] + sa * hor + ca * sw, Math.max(0.05, root[2] - drop + sw2 * (1 - lie / Math.max(0.1, d)))]); }
        Y.sweep(FM.views[k], pts, (u, th) => (0.055 * (1 - u) + 0.016) * P.S * (1 + 0.45 * Math.pow(Math.max(0, Math.sin(u * 30 + k)), 6))); }
      K.commit(FM); items.push({ mesh: FM, glow2: fl2 * 0.5, kind: o.die != null ? 1 : 0, fx: dk }); }
    // the fragments: three turning bipyramids (scattering as it dies)
    // (the 2D's fragment: its screen point and its depth along (0, VK, FLAT) before the body's hang: lifted to its true place in the bell)
    const FG = ME['frags' + L], dk2 = Math.hypot(R0.VK, R0.FLAT), dFront = dep(R(0, 0, R0.DH * 0.4)) + R0.BR * P.S * 1.3; P.frag.forEach((f, i) => { let p = lift(f.g[0], f.g[1], Math.max(f.d / dk2 + zl * ED[2], dFront + f.d * 0.05));   // (its screen place the 2D's; its depth just before the bell's front, the near ones nearer)
      if (dk > 0) { const a = i * TAU / 3 + 0.7; p = vadd(p, [Math.cos(a) * dk * 3.2, Math.sin(a) * dk * 1.5, dk * 1.2]); }
      const s = f.s * (1 - dk * 0.8); if (s < 0.02) { S3.ghide(FG, i); return; } S3.gput(FG, i, Y.rotZ(f.spin), p, [s, s, s]); halo.push([p, 1.5 + 1.8 * f.b, R0.FRAG[i].col, (0.2 + 0.35 * f.b + (f.d > 0 ? 0.08 : 0)) * (1 - dk)]); });
    S3.gdone(FG); items.push({ mesh: FG, kind: 2 + (o.die != null ? 1 : 0), glow: bb, spill: bi, fx: dk, glow2: fl2 * 0.5 });
    if ((P.rest || 0) > 0.05 && o.die == null) { const q = R(R0.CORE[0], R0.CORE[1], R0.CORE[2]); halo.push([q, 2.6, WHITE, 0.4 * P.rest * (0.75 + 0.25 * Math.sin((M.bt || 0) * 6)) + (M.coreHit || 0) * 0.3]); }
    // its death's end: everything drawn in toward the bell's middle and gone (a shrink, not a blended fade)
    if (o.die != null) { const s = 1 - sm((o.die - 2.2) / 1.1), cc = R(0, 0, R0.DH * 0.4); if (s < 0.999) for (const it of items) { it.sc = [s, s, s]; it.R = K.I3(); it.o = vmul(cc, 1 - s); } }
    INFO.lod = L; return { items, halo, P, M, top, tips, dk }; }

  function draw(c, FX, m, X, Y0, T, t, die) { if (!gpu()) return false; const M = FX.mem || {}; let R;
    try { const t0 = nowMs(); R = pose(FX, m, { flash: m.flash > 0, die }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Xelvara: pose', e); return false; }
    let ok = false; if (die != null && die > 3.25) { draw.last = R; return true; }
    try { ok = MN.draw(c, X, Y0, T, DBG.only ? R.items.filter((q, i) => DBG.only.includes(i)) : R.items, { light: 'lagoon', t: M.bt || t, flash: m.flash > 0 ? 1 : 0, cam: CAM }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Xelvara: draw', e); }
    /* the brood's seal: the 2D's soft halo of pale light round the bell, a baked glow picture laid 'lighter' (no blended GL pass) */
    if (ok && R.P.seal > 0.02 && die == null && typeof glowSprite === 'function') { const q = [X + R.top[0] * T, Y0 + vdot(R.top, CAM.py) * T + T * 1.6], r = T * 5.2, k = 0.32 * R.P.seal;
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= Math.min(1, k * 1.6); blitSized(c, glowSprite('#D8D0FF'), q[0] - r, q[1] - r, r * 2, r * 2); c.restore(); }
    if (ok) draw.last = R; return ok; }
  // a world point of the fight's view on the screen (the pass's own mapping)
  const scr = (X, Y0, T, p) => [X + p[0] * T, Y0 + vdot(p, CAM.py) * T];

  /* ---------- on the floor: the pulse, its rings, every telegraph, melted glass, cracks, landings ---------- */
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return false; const F = A.fg(); if (!F || !G.on() || !RIG()) { M.cbGL = false; return false; }
    M.cbGL = true; const R0 = RIG(), sx = FX.sx, sy = FX.sy, Q = F.begin(c, null), pu = 0.5 + 0.5 * Math.sin(t * 8), FR = R0.FRAG;
    try {
      // its shadow on the sand, softer and wider the higher it hangs
      { const L0 = draw.last, z0 = L0 ? L0.P.z0 : (M.alt == null ? R0.ALT : M.alt), k = 1 / (1 + z0 * 0.1), fade = m.dead && M.cbDie != null ? 1 - sm((t - M.cbDie - 2.2) / 1.1) : 1; Q.sshadow(sx(m.x), sy(m.y), T * 3.5 * k, T * 1.25 * k, (0.3 + (M.rest || 0) * 0.15) * fade, '#0A3444'); }
      // the marks it leaves: glass melted where a comet fell, cracks down a slammed lane
      for (const s of M.scorch) { const a = cl((s.life - s.t) / 1.5) * cl(s.t / 0.1); if (a > 0.02) Q.quad(786, sx(s.x), sy(s.y), s.r * T, 0, 0, s.r * T * 0.85, AMB, a, s.t / s.life, (s.seed * 7) % 40, cl(1 - s.t / 1.2)); }
      for (const k of M.cracks) { const a = cl((k.life - k.t) / 1.2); if (a < 0.02) continue; const ca = Math.cos(k.a), sa = Math.sin(k.a), L2 = (k.len - 1.2) * T, x0 = sx(k.x + ca * 1.2), y0 = sy(k.y + sa * 1.2); Q.quad(888, x0 + ca * L2 / 2, y0 + sa * L2 / 2, ca * L2 / 2, sa * L2 / 2, -sa * T * 0.45, ca * T * 0.45, '#285A78', a, a, (k.seed % 97) / 9, L2 / (T * 0.9)); }
      // Rim Pulse: while the rim draws in, the ring it will send (faint ripples) and its three gaps (mint lanes)
      const Rp = M.rp; if (Rp && Rp.state === 'draw') { const u = cl(Rp.t / Rp.dur), X = sx(m.x), Y0 = sy(m.y), g0 = Rp.gaps[0];
        for (let k = 0; k < 4; k++) { const rr = (2.5 + k * 3.2 + (t * 2.5) % 3.2) * T, al = (0.6 - k * 0.1) * (0.5 + 0.5 * u), R2 = rr + T * 0.3; Q.quad(883, X, Y0, R2, 0, 0, R2, PULSE_T, al, rr / R2, g0, Math.round(T * 0.3 / R2 * 1000) + R0.GAP_W); }
        { const rr = T * (0.8 + 2.4 * (1 - u)), R2 = rr + T * 0.5; Q.quad(883, X, Y0, R2, 0, 0, R2, PULSE_T, 0.7 + 0.5 * u, rr / R2, g0, Math.round(T * 0.45 / R2 * 1000) + 0.001); }
        Q.quad(884, X, Y0, T * 16, 0, 0, T * 16, GAP_T, 1, u, g0, R0.GAP_W); }
      // ... and the rings rolling out, their gaps
      for (const w of M.waves) { const X = sx(w.x), Y0 = sy(w.y), f = cl((R0.AR + 3 - w.r) / 3), R2 = w.r * T + w.w * T; if (f < 0.01) continue;
        Q.quad(883, X, Y0, R2, 0, 0, R2, PULSE_T, f, w.r * T / R2, w.gaps[0], Math.round(w.w * T * 1.5 / R2 * 1000) + Math.min(0.99, w.gw));
        Q.quad(883, X, Y0, R2, 0, 0, R2, PULSE_HI, f, w.r * T / R2, w.gaps[0], Math.round(w.w * T * 0.5 / R2 * 1000) + Math.min(0.99, w.gw));
        for (const g of w.gaps) C3.disc(Q, X + Math.cos(g) * w.r * T, Y0 + Math.sin(g) * w.r * T, T * 0.9, GAP_T, 0.55 * f, 1, 0, 4); }
      // the telegraphs: comets' circles, beams' lines, the orb's circle, the slam lanes
      for (const s of FX.S.tele) { if (s.done || !s.kind) continue; const u = cl(s.age / s.t) * 0.999, X = sx(s.x), Y0 = sy(s.y);
        if (s.kind === 'comet') C3.disc(Q, X, Y0, s.r * T, FR[0].tel, 1, u, s.seed || 1, 0);
        else if (s.kind === 'beam') C3.lane(Q, X, Y0, s.a, s.len * T, s.w * T, FR[1].tel, 0.85 + 0.15 * u, u, 3, 0);
        else if (s.kind === 'lane') C3.lane(Q, X, Y0, s.a, s.len * T, s.w * T, SLAM_T, 0.85 + 0.15 * u, u, 9, 0);
        else if (s.kind === 'orb') C3.disc(Q, X, Y0, s.r * T, FR[2].tel, 1, u, 5, 0); }
      // the white orb hunting: its circle round it (where it will burst when it stops)
      const O = M.orb; if (O && O.state === 'hunt') C3.disc(Q, sx(O.x), sy(O.y), O.r * T, FR[2].tel, 0.8, 0.3, 7, 4);
      // where each hatchling will land
      for (const q of FX.H.mons || []) { if (q.dead || q.type !== 'comethatch' || !q.launch) continue; const L2 = q.launch, u = cl(L2.t / L2.dur); C3.disc(Q, sx(L2.x1), sy(L2.y1), T * (0.7 + 0.4 * (1 - u)), q.color || AMB, 0.9, 0.5 + u * 0.49, 3, 4); }
    } finally { F.flush(c); }
    R0.overLabels(c, FX, t, T); return true; }

  /* ---------- in the air: the fragments' light, comets, beams, the orb, the seal, the stun, a phase, the death ---------- */
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.stat) return false; const F = A.fg(); if (!F || !G.on() || !RIG()) { M.cbAir = false; return false; }
    M.cbAir = true; const R0 = RIG(), sx = FX.sx, sy = FX.sy, FR = R0.FRAG; let die = null;
    if (m.dead) { if (M.cbDie == null) M.cbDie = t; die = Math.max(0, t - M.cbDie); if (die < 3.4) draw(c, FX, m, sx(m.x), sy(m.y), T, t, die); }
    const R = draw.last, X = sx(m.x), Y0 = sy(m.y), Q = F.begin(c, null);
    try {
      if (R && CAM && (!m.dead || (die != null && die < 3.4))) { const P = R.P, fade = die != null ? 1 - sm((die - 2.2) / 1.1) : 1;
        for (const h of R.halo) { const q = scr(X, Y0, T, h[0]); Q.glow(q[0], q[1], h[1] * T, h[2], h[3] * fade); }
        // the bright fragment's turning rays
        const V = M.fv; if (V && !V.done && V.state !== 'end' && !m.dead) { const f = P.frag[V.i], q = scr(X, Y0, T, lift(f.g[0], f.g[1], f.d)), s = T * f.s; for (let k = 0; k < 4; k++) { const a = t * 0.8 + k * Math.PI / 4; Q.rbeam(q[0] - Math.cos(a) * s * 2.1, q[1] - Math.sin(a) * s * 2.1, q[0] + Math.cos(a) * s * 2.1, q[1] + Math.sin(a) * s * 2.1, s * 0.5, FR[V.i].hi, 0.3 * f.b, 0.3, 0.3); } }
        // the starfield caught in its facets
        if (!m.dead && !C3.lowFx()) for (const [lon, ph, s, ph0] of R0.BSTARS) { const rr = R0.BR * Math.cos(ph) * lerp(P.rimK, 1, ph / 1.3) * 1.0, z = R0.DH * P.domeK * Math.sin(ph), qq = P.rot(Math.cos(lon) * rr, Math.sin(lon) * rr, z), n = vnrm(qq); if (vdot(n, CAM.pd) < 0.15) continue; const p = scr(X, Y0, T, [qq[0], qq[1], qq[2] + P.z0 / R0.VK]); Q.star(p[0], p[1], T * 0.22 * s, 0.45 + 0.4 * Math.sin(t * 2.3 + ph0), '#E8F0FF'); }
        // the brood's seal: a soft shell of pale light round the bell
        if (P.seal > 0.02 && !m.dead) { const q = scr(X, Y0, T, R.top); Q.ring(q[0], q[1] + T * 1.2, T * 4.2, SEALC, 0.35 * P.seal * (0.8 + 0.2 * Math.sin(t * 4)), T * 0.5); }
        // stunned (overloaded or exposed): a draining ring under the bell's crown (no seconds counted)
        if (m.stunT > 0 && !m.dead) { M.cbStun = Math.max(M.cbStun || 0, m.stunT); const q = scr(X, Y0, T, R.top); C3.ringLeft(Q, q[0], q[1] - T * 1.6, T * 1.5, m.stunT / M.cbStun, WHITE, 0.9); } else M.cbStun = 0;
        // a phase: a burst of its pulse light from the bell
        if (!m.dead && FX.S.roarT > 0) { const k = cl(1 - FX.S.roarT / 2.2), q = scr(X, Y0, T, R.top); for (let i = 0; i < 3; i++) Q.ring(q[0], q[1] + T, T * (2 + k * (7 + i * 1.5)), i === 1 ? CYA : PULSE_HI, (1 - k) * 0.5, T * 0.4); Q.glow(q[0], q[1] + T, T * 5, PULSE_HI, (1 - k) * 0.5); }
        // its death: a flare, then motes rising as it fades
        if (die != null) { const q = scr(X, Y0, T, R.top), k1 = cl(die / 0.8); if (k1 < 1) { Q.glow(q[0], q[1] + T, T * 6, PULSE_HI, (1 - k1) * 0.7); Q.ring(q[0], q[1] + T, T * (2 + k1 * 8), CYA, (1 - k1) * 0.6, T * 0.4); }
          const k3 = sm((die - 1.6) / 1.6); if (k3 > 0 && k3 < 1) for (let i = 0; i < 9; i++) { const a = i * 2.39, rr = T * (1 + (i % 3)), h = k3 * T * (3 + (i % 4)); Q.star(q[0] + Math.cos(a) * rr * 1.6, q[1] + T * 2 - h, T * 0.35, (1 - k3) * 0.9, i % 3 ? '#E8F0FF' : FR[i % 3].col); } } }
      // the comet shards coming down onto their circles, trailing soft amber tails
      for (const s of FX.S.tele) { if (s.done || s.kind !== 'comet') continue; const u = s.age / s.t; if (u < 0.35) continue; const k = (u - 0.35) / 0.65, z = 13 * (1 - k), dx = -4.5 * (1 - k), Xc = sx(s.x + dx), Yc = sy(s.y) - z * T, f = FR[0];
        Q.rbeam(Xc, Yc, Xc + 4.5 / 13.9 * T * 5, Yc - 13 / 13.9 * T * 5, T * 1.1, f.deep, 0.45, 1, 0.1); Q.rbeam(Xc, Yc, Xc + 4.5 / 13.9 * T * 4.4, Yc - 13 / 13.9 * T * 4.4, T * 0.7, f.col, 0.85, 1, 0.1); Q.rbeam(Xc, Yc, Xc + 4.5 / 13.9 * T * 2.2, Yc - 13 / 13.9 * T * 2.2, T * 0.25, '#FFF6E0', 0.9, 1, 0.2);
        Q.glow(Xc, Yc, T * 1.3, f.col, 0.6); Q.star(Xc, Yc, T * 0.7, 0.95, f.hi); }
      // the beams as they fire: a soft ray along the sand from under the bell, a shaft down from the cyan fragment
      if (M.beams.length && R && CAM) { const f = R.P.frag[1], fq = scr(X, Y0, T, lift(f.g[0], f.g[1], f.d));
        for (const b of M.beams) { const a = Math.pow(1 - b.t / b.life, 0.7), X0 = sx(b.x), Y1 = sy(b.y), X2 = sx(b.x + Math.cos(b.a) * R0.BEAM_L), Y2 = sy(b.y + Math.sin(b.a) * R0.BEAM_L);
          Q.rbeam(X0, Y1, X2, Y2, R0.BEAM_W * T * 1.5, FR[1].tel, a * 0.4, 1, 0.3); Q.rbeam(X0, Y1, X2, Y2, R0.BEAM_W * T * 0.9, CYA, a * 0.7, 1, 0.3); Q.rbeam(X0, Y1, X2, Y2, R0.BEAM_W * T * 0.35, WHITE, a * 0.8, 1, 0.3); Q.rbeam(fq[0], fq[1], X0, Y1, T * 0.8, CYA, a * 0.55, 1, 1); } }
      // the white orb: a soft star of light hunting the pet, little sparks circling it
      const O = M.orb; if (O) { const Xo = sx(O.x), Yo = sy(O.y) - O.z * T, pu = 0.85 + 0.15 * Math.sin(t * 9), lock = O.state === 'lock' ? cl(O.lockT / 1.05) : 0;
        Q.sshadow(sx(O.x), sy(O.y), T * 0.9, T * 0.35, 0.35, '#2A2460'); Q.glow(Xo, Yo, T * (2.0 + lock) * pu, '#B8A8FF', 0.55); Q.eorb(Xo, Yo, T * 0.62, '#D4CCFF', 0.7, 0.95, 3, 1); Q.glow(Xo, Yo, T * 0.7, WHITE, 0.8); Q.star(Xo, Yo, T * 0.8, 0.95, WHITE);
        for (let k = 0; k < 5; k++) { const a = t * 2.4 + k * TAU / 5, rr = T * (0.9 + 0.15 * Math.sin(t * 3 + k)); Q.star(Xo + Math.cos(a) * rr, Yo + Math.sin(a) * rr * 0.6, T * 0.32, 0.85, WHITE); } }
    } finally { F.flush(c); }
    R0.airLabels(c, FX, T, t); return true; }
  function init(FX) { if (!gpu()) return; }
  function preload(Pp) { if (!Pp || !Pp.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO);
  return { G, gpu, draw, overlay, drawFx, init, preload, info, dbg: DBG, get kit() { return A; } };
})();
