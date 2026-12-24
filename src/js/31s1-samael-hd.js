/* ---------- HD (vNEXT) · SAMAEL, THE FIRST CATACLYSM: a new body for the Aries Anima on the forest's art kit ----------
   After the user's concept sheet (kept out of the repo): a colossal four-legged ram war machine. Two enormous spiral horns of lapping dark
   ribs with a burning inner face; a long plated ram-dragon mask; a sun in a gold astrolabe in the chest; black steel blades edged with
   bronze over molten flesh that glows in every gap; bladed hooves; a crown of ruin (great thin gold rings, ladder rings, crescents,
   thorns) behind the shoulders; chains; a long segmented tail with fire between its segments.
   HDSM.pose(P, inst)   the skeleton, read from the pose P of the old model (SAMAEL_GL, 02f5: idlePose, life, motion; 20g4 drives it):
                        the same keys mean the same thing, feet stand where his feet stand.
   HDSM.items(P, o)     his items for AF_ART (live or bake): two skinned meshes a form and his lights. Materials 3600..3639 (range `samael`).
   Model space: x ahead, y to the right of an east-facing beast (south), z up; 1 = about a third of his height. K1 = one unit of the old model. ---------- */
var HDSM = (() => {
  if (typeof AF_ART === 'undefined' || typeof AF_BM === 'undefined' || typeof HDB1 === 'undefined' || !HDB1) return null;
  const B = AF_BM, { TAU, PI, cl, mix, ss, add, sub, mul, mad, dot, len, nrm, crs, lerp, rng, curve } = B, { mv, mm, mT, M3, I3, rotX, rotY, rotZ, rotA, frame, quat, slerp, ik, hh } = HDB1;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, pow = Math.pow, K1 = 0.178;
  const STEEL = 3600, UNDER = 3600.1, GOLD = 3601, FLESH = 3602, HORN = 3603, TAIL = 3603.1, SUN = 3604, CARD = 3605, EYE = 3606, LAVA = 3607, TOOTH = 3608, IRON = 3609;

  /* ================= the anatomy, at rest ================= */
  const BC = [0, 0, 1.5], CORE = [1.20, 0, 1.70], CN = nrm([1, 0, 0.10]), NK0 = [0.66, 0, 1.98], HD0 = [1.22, 0, 2.80], HS = 1.10, HL = 1.12, HP0 = 0.54, TL0 = [-1.02, 0, 1.62], RC = [-0.10, 0, 2.62];
  /* hip, foot, upper / lower / cannon lengths, the cannon's lean and length, which way the middle joint goes */
  const LEGS = [{ s: 1, f: 1 }, { s: -1, f: 1 }, { s: 1, f: 0 }, { s: -1, f: 0 }].map((l, i) => (l.f ? { i, s: l.s, f: 1, hip: [0.60, l.s * 0.47, 1.60], foot: [0.90, l.s * 0.51], st: l.s > 0 ? 0.13 : -0.15, hz: 0.20, L1: 0.62, L2: 0.62, ca: [-0.20, 0, 0.35], pole: [-1, 0, 0.1] } : { i, s: l.s, f: 0, hip: [-0.60, l.s * 0.33, 1.45], foot: [-1.02, l.s * 0.47], st: l.s > 0 ? -0.10 : 0.16, hz: 0.17, L1: 0.65, L2: 0.68, ca: [-0.14, 0, 0.56], pole: [1, 0, 0.15] }));
  const OLDHOME = [[3.65, 2.65], [3.65, -2.65], [-3.94, 1.85], [-3.94, -1.85]];
  const NT = 15, TLEN = 0.176, STAND = 0.13;
  /* the crown of ruin: each ring's centre, its plane (turn about z, about x, about y), radius; kind 0 a crescent band, 1 a ladder, 2 a halo with hands; its speed; f: from which form on he wears it */
  const RINGS = [
    { c: [0.24, 0, 3.12], r: [0, 0, PI / 2 - 0.12], R: 0.78, k: 2, sp: 0.10 },
    { c: [-0.30, 0.06, 2.78], r: [0.35, 1.25, 0], R: 0.88, k: 1, a: [0.5, 5.6], sp: -0.07 },
    { c: [-0.20, -0.10, 3.02], r: [-0.5, 1.12, 0], R: 0.64, k: 1, a: [1.2, 6.9], sp: 0.09, f: 2 },
    { c: [-0.52, 0, 3.02], r: [0.16, 1.02, 0.14], R: 1.04, k: 0, w: 0.070, a: [0.9, 4.9], sp: 0.05 },
    { c: [-0.62, 0, 2.72], r: [0.75, 1.30, 0.1], R: 0.98, k: 0, w: 0.062, a: [0.9, 4.3], sp: 0.04, f: 3 },
    { c: [-0.16, 0, 2.94], r: [-0.95, 1.45, 0], R: 0.52, k: 0, w: 0.026, a: [0.4, 6.0], sp: -0.12, f: 2 },
    { c: [-0.56, 0, 2.90], r: [-0.35, 1.05, 0.15], R: 1.14, k: 0, w: 0.022, a: [0.4, 5.2], sp: 0.03, f: 3 }];
  const RT = RINGS.map(r => mm(rotZ(r.r[0]), mm(rotX(r.r[1]), rotY(r.r[2]))));

  /* ================= the horn's line: s = 1 the south one =================
     a spiral whose axis looks forward and out, so that its loop is seen from the front and from the side alike */
  const HC = s => [0.93, s * 0.64, 2.62], HA = s => nrm([0.74, s * 0.67, 0.04]);
  const hornPts = s => { const a = HA(s), h = nrm([-a[1] * s, a[0] * s, 0]), C = HC(s), P = [[1.33, s * 0.08, 2.94], [1.25, s * 0.17, 3.08]]; const n = 16; for (let i = 0; i <= n; i++) { const u = i / n, ph = mix(1.98, -3.55, u), R = mix(0.50, 0.29, ss(0.30, 1, u)), ad = -0.10 * ss(0.25, 0, u) + 0.22 * pow(ss(0.45, 1, u), 1.3); P.push(add(mad(C, a, ad), add(mul(h, cos(ph) * R), [0, 0, sin(ph) * R]))); } const e = P[P.length - 1]; P.push(add(e, add(mul(a, 0.13), [0, 0, 0.09])), add(e, add(mul(a, 0.34), [0, 0, 0.30]))); return P; };

  /* ================= bones ================= */
  const nm = (p, n) => Array.from({ length: n }, (_, i) => p + i);
  const LB = LEGS.flatMap(l => ['a', 'b', 'c', 'h'].map(k => k + l.i));
  const BODY = ['body', 'rump', 'nk0', 'nk1', 'sh0', 'sh1', 'sh2', 'sh3', ...LB, ...nm('t', NT)];
  const TOP = ['body', 'head', 'jaw', 'hornL', 'hornR', 'crL', 'crR', 'core', 'g0', 'g1', 'nk0', 'nk1', 'crown', ...nm('r', RINGS.length), 'pend'];
  const FIRE = ['core', 'card', 'body', 'eyL', 'eyR'];

  function blank() { return { yaw: 0, bank: 0, pitch: 0, lift: 0, dx: 0, crouch: 0, rear: 0, head: 0, look: 0, jaw: 0, horn: 0, hornFwd: 0, crown: 0, drill: 0, core: 0.9, coreOpen: 0, heat: 0, air: 0, meteor: 0, live: 0, tail: 0, stagger: 0, spread: 0, shift: 0, squash: 0, crest: 0, eye: 1, glow: 0, feet: null, t: 0, mv: 0, ph: 0, gal: 0 }; }
  /* P: the old model's pose; M: its motion (planted feet, springs), G: its gait when there is no motion, LF: its life */
  function pose(P, M, LF, G, atRest) {
    const o = {}, k = P.k || 3, t = P.t || 0, lv = P.live == null ? 1 : cl(P.live), met = cl(P.meteor || 0), air = max(cl(P.air || 0), met), rear = cl(P.rear || 0), hx = cl(P.heat || 0), D = M || { sx: 0, sy: 0, sz: 0, yr: 0 }; LF = LF || {}; const L = k => LF[k] || 0;
    /* the body: the old one's sums, in this one's size */
    const mvv = cl(P.mv || 0), rock = cl(P.gal || 0) * mvv * (1 - air), gph = P.ph || 0;
    const pitch = (P.pitch || 0) + (P.crouch || 0) * 0.06 - rear * 0.42 + (P.stagger || 0) * 0.08 + D.sx * 0.07 + rock * 0.06 * sin(gph + 0.6) + met * 0.12 + (P.squash || 0) * 0.04, bank = (P.bank || 0) - D.sy * 0.06 - (P.shift || 0) * 0.035 - cl(D.yr * mvv * 0.1, -0.14, 0.14);
    const Mb = mm(rotX(bank), rotY(pitch)), bo = add(BC, [((P.dx || 0) - rear * 0.35 + D.sx * 0.85) * K1, (D.sy * 0.55 + (P.shift || 0) * 0.3) * K1, ((P.lift || 0) + L('bob') + D.sz * 1.9 - (P.crouch || 0) * 0.9 + rear * 1.6 + rock * 0.32 * (0.5 + 0.5 * sin(gph * 2 + 1.2)) + air * 0.6 - (P.squash || 0) * 0.5) * K1 + (atRest ? 0 : STAND)]);
    const at = p => add(bo, mv(Mb, sub(p, BC))), br = L('breath') * 0.012;
    o.body = { R: Mb, o: bo, s: 1 + br }; o.rump = { R: mm(Mb, rotY(-0.04 * rock * sin(gph + 2.2))), o: at([-0.35, 0, 1.45]) };
    /* the neck and head */
    const hd = (P.head || 0) + L('head') - D.sx * 0.12, lk = (P.look || 0) + L('look') + cl(D.yr * 0.3, -0.35, 0.35);
    const Rn = mm(Mb, mm(rotZ(lk * 0.35), rotY(hd * 0.30 - rear * 0.1 + met * 0.55))), nA = sub(HD0, NK0), n0 = at(NK0), n1 = add(n0, mv(Rn, mul(nA, 0.5))), Rn1 = mm(Rn, mm(rotZ(lk * 0.25), rotY(hd * 0.22 + met * 0.25))), hp = add(n1, mv(Rn1, mul(nA, 0.5)));
    o.nk0 = { R: Rn, o: n0 }; o.nk1 = { R: Rn1, o: n1 }; const Rc0 = mm(Mb, frame(CN, [0, 0, 1])), Rh = mm(Rn1, mm(rotZ(lk * 0.35), rotY(HP0 + hd * 0.45 - 0.25 * (P.stagger || 0) - met * 0.5))); o.head = { R: Rh, o: hp };
    const jw = cl((P.jaw || 0) + L('jaw')); o.jaw = { R: mm(Rh, rotY(0.03 + jw * 0.62)), o: add(hp, mv(Rh, mul([0.12 * HL, 0, -0.14], HS))) };
    for (const [n, s] of [['L', -1], ['R', 1]]) { const fw = max(cl(P.hornFwd || 0), cl(P.drill || 0), met * 0.85), cw = cl(P.crown || 0), H0 = mm(Rh, rotY(-HP0)), j = [0.06, s * 0.10, 0.14]; o['horn' + n] = { R: mm(H0, mm(rotZ(s * (-fw * 0.35 + cw * 0.25)), mm(rotX(s * cw * 0.4), rotY(fw * 0.42 - cw * 0.4 + L('hornTurn'))))), o: add(hp, mv(H0, j)), s: (1 + 0.05 * cw) * [0, 0.86, 0.93, 1][k] }; const c = cl(L('crest') + (P.crest || 0), -1.2, 1); o['cr' + n] = { R: mm(Rh, mm(rotY(-0.45 * c), rotZ(s * 0.2 * c))), o: add(hp, mv(Rh, [0, s * 0.05, 0.15])) }; }
    /* the legs */
    for (const l of LEGS) { const i = l.i, F = M ? M.F[i] : null, g = G ? G[i] : null, hm = OLDHOME[i], fe = P.feet && P.feet[i] ? P.feet[i] : null; let dx = F ? F.bx - hm[0] : g ? g.dx : 0, dy = F ? F.by - hm[1] : l.s * (P.spread || 0), up = F ? F.lift : g ? g.lift : 0, pt = F ? F.pitch : g ? g.pitch : 0;
      if (air > 0) { dx = mix(dx, l.f ? -0.7 : 0.9, air); up = mix(up, l.f ? 2.4 : 2.0, air); pt = mix(pt, 1, air); } if (fe) { dx += fe[0]; dy += l.s * fe[1]; up += fe[2]; } if (l.f && rear > 0) { dx += rear * 1.2; up = max(up, rear * 2.6); }
      const H = at(l.hip), ft = [l.foot[0] + (atRest ? 0 : l.st * (1 - air)) + dx * K1, l.foot[1] + dy * K1, up * K1], q = cl(pt) * cl(up * 2), lean = dx * K1 * 0.55, c0 = l.ca, a = (l.f ? 1.15 : -0.5) * q, ca = [c0[0] * cos(a) - c0[2] * sin(a) * 1 - (l.f ? 0.10 : 0.0) * q - lean * 0.5, 0, c0[2] * cos(a) + c0[0] * sin(a)], cn = mul(nrm(ca), len(c0)), top = add(ft, [0, 0, l.hz]), J = add(top, cn), k = ik(H, J, l.L1, l.L2, mv(Mb, l.pole)), fw = mv(Mb, [1, 0, 0.12]);
      o['a' + i] = { R: frame(sub(k.E, H), fw), o: H }; o['b' + i] = { R: frame(sub(k.W, k.E), fw), o: k.E }; o['c' + i] = { R: frame(sub(top, k.W), [1, 0, 0.2]), o: k.W }; o['h' + i] = { R: mm(rotZ(l.s * 0.10), rotY(q * 0.8)), o: ft };
      /* the shoulder's armour: half with the leg, half with the body */
      o['sh' + i] = { R: Mb, o: H, leg: o['a' + i].R }; }
    /* the tail: out of the rump, back and over, down, and its end curling up */
    { let p = at(TL0), R = mm(Mb, mm(rotZ(PI), rotY(-0.50))); const tw = (P.tail || 0) + L('tail'), ty = L('tailY'); for (let i = 0; i < NT; i++) { const u = i / (NT - 1), lag = i, ax = M ? M.tail[min(12, i)] : tw, ay = M ? M.tailP[min(12, i)] : ty, c = i < 3 ? 0.10 : i < 9 ? 0.27 : 0.33; R = mm(R, mm(rotZ(ax * 0.16 + 0.05 * sin(t * 1.1 - i * 0.6) * lv), rotY(c * (1 - 0.7 * met) - ay * 0.06))); o['t' + i] = { R, o: p, s: 1 }; p = add(p, mv(R, [TLEN * mix(1, 0.62, u), 0, 0])); } o.tip = { R, o: p }; }
    /* the sun and its gyres */
    const co = at(CORE), Rc = mm(Mb, frame(CN, [0, 0, 1])), op = cl(P.coreOpen || 0); o.core = { R: Rc, o: co, s: 1 + op * 0.35 }; o.g0 = { R: mm(Rc, rotX(t * 0.35)), o: co, s: 1 + op * 0.5 }; o.g1 = { R: mm(Rc, mm(rotY(0.22 * sin(t * 0.5) + op * 0.5), mm(rotZ(0.22 * cos(t * 0.4)), rotX(-t * 0.5)))), o: co, s: 1 + op * 0.7 };
    /* the crown of ruin: every ring turns in its own plane, all of them lag a little behind the body */
    const cw = cl(P.crown || 0) + 0.4 * cl(P.celest || 0) + 0.25 * cl(P.dorsal || 0), Rk = mm(Mb, mm(rotY(-0.25 * D.sx + met * 0.7), rotX(0.3 * D.sy))), rc = at([RC[0] - met * 0.4, 0, RC[2] - met * 0.5]); o.crown = { R: Rk, o: rc };
    RINGS.forEach((r, i) => { const f = add(rc, mv(Rk, mul(add(sub(r.c, RC), [0, 0, 0.018 * sin(t * 0.8 + i * 1.7) * lv]), 1 + 0.12 * cw))); o['r' + i] = { R: mm(Rk, mm(RT[i], rotZ(t * r.sp * (1 + 3 * hx) + 0.05 * sin(t * 0.5 + i) * lv))), o: f, s: r.f > k ? 0.001 : (1 + 0.22 * cw) * (1 - 0.3 * met) }; });
    o.pend = { R: mm(Mb, rotY(-pitch + 0.05 * sin(t * 1.3) * lv + 0.12 * D.sx)), o: at([1.02, 0, 0.92]) };
    for (const [n, s] of [['L', -1], ['R', 1]]) o['ey' + n] = { R: Rc0, o: add(hp, mv(Rh, mul([0.54 * HL, s * 0.200, 0.055], HS))) }; o.card = { R: Rc, o: co };
    for (const l of LEGS) { const q = o['sh' + l.i], r = REST ? REST['sh' + l.i] : null; if (r) { const turn = mm(q.leg, mT(r.leg)), bt = mm(Mb, mT(REST.body.R)); q.R = mm(slerp(bt, turn, 0.35), r.R); } }
    return o; }
  let REST = null; const rest = () => { if (!REST) { const r = pose(blank(), null, null, null, true); REST = r; } return REST; };

  /* ================= the smith: blades, scutes, bands ================= */
  function smith(G) {
    const leaf = (md, w0, tip) => u => (u < md ? mix(w0, 1, pow(sin(PI / 2 * u / md), w0 > 0.02 ? 1.2 : 0.75)) : pow(max(0, 1 - pow((u - md) / (1 - md), 1.42)), tip || 1));
    /* a blade: a lens of steel along p, a crease down its middle, its edge a bronze bevel. n: its face (vector or f(u)); w half its width; o: md (where it is widest), w0 (width at its root),
       ridge, cup (its sides bent down), tw (the bevel's width), m, u0m */
    const V10 = [[-1, 1], [-1, 0.32, 1], [-1, 0, 1], [-0.50, 0], [0, 0], [0, 0], [0.50, 0], [1, 0, 1], [1, 0.32, 1], [1, 1]];
    const CUTS = [[[0, .55, .55], [.17, .96, .90], [.33, 1, 1], [.36, .78, 1], [.60, .60, .74], [.63, .60, .50], [.84, .27, .25], [1, 0, 0]], [[0, .42, .42], [.24, 1, 1], [.52, .80, .80], [.55, .80, .58], [.78, .46, .36], [.81, .30, .36], [1, 0, 0]],
      [[0, .62, .62], [.12, .80, .80], [.29, 1, 1], [.64, .62, .62], [.67, .44, .44], [1, 0, 0]], [[0, .50, .50], [.28, .90, .90], [.41, 1.14, 1], [.44, .76, .84], [.74, .40, .44], [1, 0, 0]], [[0, .50, .50], [.20, .92, 1], [.38, 1, .92], [.41, 1, .72], [.66, .56, .56], [.70, .38, .50], [1, 0, 0]]];
    /* the outline at u for the left (0) or the right (1) edge */
    const cutAt = (K, u, k) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < u) i++; const a = K[i], b = K[i + 1]; return mix(a[k + 1], b[k + 1], cl((u - a[0]) / (b[0] - a[0]))); };
    function blade(p, n, w, o) { o = o || {}; const C = curve(p), pr = o.prof || leaf(o.md == null ? 0.38 : o.md, o.w0 == null ? 0 : o.w0, o.tip), rg = (o.ridge == null ? 0.30 : o.ridge) * w, cup = (o.cup == null ? 0.35 : o.cup) * w, th = o.th == null ? 0.22 * w + 0.008 : o.th, tw = o.tw == null ? min(0.0125, 0.0055 + w * 0.055) : o.tw, m = o.m == null ? STEEL : o.m, un = o.under == null ? UNDER : o.under, L = len(sub(p[p.length - 1], p[0])), sd = o.sd == null ? hh(p[0][0] * 7 + p[0][2], p[0][1] * 5 + w) : o.sd;
      let us = [], K = null; if (o.prof || o.smooth || (m !== STEEL && !o.cut)) { const k = G.n(o.nu || 10, 6); for (let i = 0; i <= k; i++) us.push(i / k); }
      else { K = CUTS[o.cut != null ? o.cut : Math.floor(sd * 4.999)]; const f = o.w0 ? o.w0 / 0.5 : 0; K = K.map(q => (q[0] === 0 ? [0, cl(q[1] * f, 0, 1), cl(q[2] * f, 0, 1)] : q)); if (o.flip || sd * 37 % 1 > 0.5) K = K.map(q => [q[0], q[2], q[1]]); for (let i = 0; i < K.length; i++) { us.push(K[i][0]); if (i < K.length - 1) { const g = K[i + 1][0] - K[i][0], c = Math.floor(g / 0.17); for (let j = 1; j <= c; j++) us.push(K[i][0] + g * j / (c + 1)); } } }
      const nu = us.length - 1, fr = []; for (let i = 0; i <= nu; i++) { const u = us[i]; const T = nrm(sub(C(min(1, u + 0.02)), C(max(0, u - 0.02)))), N0 = typeof n === 'function' ? n(u) : n; const S = nrm(crs(N0, T)), N = crs(T, S), a = K ? w * cutAt(K, u, 0) : w * pr(u), b = K ? w * cutAt(K, u, 1) : a; fr.push({ C: C(u), S, N, l: max(0.0015, a), r: max(0.0015, b) }); }
      const pt = (i, j, bot) => { const f = fr[i], q = V10[j], fw = q[0] < 0 ? f.l : f.r, t = max(0, 1 - tw / fw), v = q.length > 2 ? q[0] * t : q[0], a = abs(v), k = min(f.l, f.r) / w, z = bot ? -th * k * (1 - a * a) : rg * k * (0.45 * (1 - a) + 0.75 * (1 - a * a)) + (q[2] && q[1] > 0 ? tw * 0.35 : 0) * k; return add(add(f.C, mul(f.S, v * fw)), mul(f.N, z - cup * k * a * a)); };
      const E = [1, 0.6, 0, 0, 0, 0, 0, 0, 0.6, 1], ao = o.ao || (u => mix(0.45, 1, ss(0, 0.30, u)));
      G.grid((u, v) => pt(Math.round(u * nu), Math.round(v * 9)), nu, 9, m, { e: (u, v) => E[Math.round(v * 9)], a: u => us[Math.round(u * nu)], ao: (u, v) => ao(us[Math.round(u * nu)], v), uv: (u, v) => [us[Math.round(u * nu)] * L * 6 + sd * 40, V10[Math.round(v * 9)][0]] });
      if (!o.flat) { const J = [0, 4, 9]; G.grid((u, v) => pt(Math.round(u * nu), J[Math.round(v * 2)], true), nu, 2, un, { e: 0, a: u => u, ao: 0.55, uv: (u, v) => [u * L * 6, v * 2 - 1] }); } return G; }
    /* a great blade with a narrower one showing from under it, further on */
    const pair = (p, n, w, o) => { blade(p, n, w, o); const C = curve(p), N = typeof n === 'function' ? n : () => n, a = 0.30, q = [0, 0.33, 0.66, 1].map(t => { const u = a + (1.10 - a) * t, c = u <= 1 ? C(u) : add(C(1), mul(sub(C(1), C(0.9)), (u - 1) * 10)); return mad(c, nrm(N(cl(u))), -0.040 - 0.02 * t); }); return blade(q, n, w * 0.92, Object.assign({}, o, { md: 0.34, w0: 0.7, jag: (o.jag || 0) + 0.16, nu: 9, sd: null, ridge: 0.5 })); };
    /* a scute: a blade laid on a body's skin: from the place nearest to p it walks along d, len l; lift: how its end rises off the skin */
    function scute(F, on, p, d, l, w, o) { o = o || {}; const n = 6, P = [], N = [], off = o.off == null ? 0.035 : o.off, up = o.lift == null ? 0.07 : o.lift; let q = on(p, o.n || nrm(sub([p[0] * 0.75, 0, 1.55], p))).p, t = nrm(d); for (let i = 0; i <= n; i++) { const g = F.grad(q), u = i / n; N.push(g); P.push(mad(q, g, off + up * u * u + (o.root ? o.root * (1 - u) * (1 - u) : 0))); const D = typeof o.turn === 'function' ? nrm(add(t, o.turn(u))) : t, s = nrm(sub(D, mul(g, dot(D, g)))); q = mad(q, s, l / n); for (let k = 0; k < 2; k++) q = mad(q, F.grad(q), -F.f(q)); } const nf = u => { const x = u * n, i = min(n - 1, Math.floor(x)); return nrm(lerp(N[i], N[i + 1], x - i)); }; return blade(P, o.face ? u => nrm(add(nf(u), o.face)) : nf, w, o); }
    /* a round rod along points */
    const rod = (p, r, m, o) => { o = o || {}; const C = curve(p); return G.limb(C, u => { const q = typeof r === 'function' ? r(u) : r; return [q, q]; }, o.nu || 8, o.nv || 6, m == null ? GOLD : m, Object.assign({ len: 3, e: (u, v) => 0.4 + 0.6 * pow(abs(cos(v * TAU)), 3), a: 0.2 }, o)); };
    const thorn = (p, d, r, l, m, o) => G.cone(p, d, r, l, m == null ? GOLD : m, Object.assign({ seg: 5, nu: 4, pw: 1, a: 0.3, e: 0.7 }, o));
    return { blade, pair, scute, rod, thorn, leaf }; }

  /* ================= the body, the legs, the tail ================= */
  function* buildBody(G, ix, R0) {
    const S = smith(G), { blade, pair, scute, rod, thorn } = S, M = G.M, P = [], add1 = (b, q) => P.push(Object.assign(q, { b: ix[b] }));
    add1('body', { a: [0.52, 0, 1.58], r: [0.60, 0.46, 0.56], k: 0.2 }); add1('body', { a: [0.30, 0, 1.86], r: [0.48, 0.30, 0.26], k: 0.2 }); add1('body', { a: [1.00, 0, 1.45], b2: [1.02, 0, 0.98], r: 0.20, r2: 0.05, k: 0.24 });
    add1('body', { a: [0.02, 0, 1.47], r: [0.50, 0.32, 0.36], k: 0.2 }); add1('rump', { a: [-0.62, 0, 1.45], r: [0.42, 0.37, 0.37], k: 0.2 }); add1('rump', { a: [-0.95, 0, 1.55], r: [0.18, 0.15, 0.15], k: 0.14 });
    add1('nk0', { a: [0.62, 0, 1.95], b2: [0.92, 0, 2.36], r: 0.36, r2: 0.29, k: 0.2 }); add1('nk1', { a: [0.92, 0, 2.36], b2: [1.18, 0, 2.74], r: 0.29, r2: 0.20, k: 0.16 });
    for (const l of LEGS) { const a = R0['a' + l.i], b = R0['b' + l.i], c = R0['c' + l.i], h = R0['h' + l.i], A = a.o, E = b.o, W = c.o, T = add(h.o, [0, 0, l.hz]); if (l.f) { add1('body', { a: add(A, [0, -0.02 * l.s, 0.02]), r: [0.30, 0.20, 0.34], k: 0.14 }); add1('a' + l.i, { a: A, b2: E, r: 0.225, r2: 0.155, k: 0.12 }); add1('b' + l.i, { a: E, b2: W, r: 0.200, r2: 0.140, k: 0.08 }); add1('c' + l.i, { a: W, b2: T, r: 0.140, r2: 0.115, k: 0.06 }); } else { add1('a' + l.i, { a: A, b2: E, r: 0.27, r2: 0.165, k: 0.14 }); add1('b' + l.i, { a: E, b2: W, r: 0.175, r2: 0.100, k: 0.08 }); add1('c' + l.i, { a: W, b2: T, r: 0.105, r2: 0.09, k: 0.05 }); } }
    const F = B.field(P); G.at(); const fib = p => { const a = Math.atan2(p[1], p[2] - 1.4); return 0.012 * sin(a * 16 + p[0] * 9 + 2 * sin(p[2] * 7)) + 0.008 * sin(p[2] * 40 + p[0] * 13); };
    yield* M.skin(F, 0.052, FLESH, { dent: fib, tone: p => cl(-fib(p) * 40), aux: p => cl(1 - len(sub(p, CORE)) / 1.1) }); yield;
    const on = (p, d) => { d = nrm(d); let q = p, bq = p, bf = 9; for (let i = 0; i < 48; i++) { const f = F.f(q); if (f < bf) { bf = f; bq = q; } if (f < 0.004) break; q = mad(q, d, min(f, 0.2)); } q = bq; for (let i = 0; i < 6 && abs(F.f(q)) > 0.004; i++) q = mad(q, F.grad(q), -F.f(q)); return { p: q, n: F.grad(q) }; };
    const H = b => { G.hold(ix[b]); return b; };
    for (const s of [1, -1]) { const n = s > 0 ? 0 : 1, k = s > 0 ? 2 : 3, Y = (x, y, z) => [x, s * y, z];
      /* the shoulder: three great almond blades, their upper points free, over red muscle; a bronze strap above them */
      H('sh' + n);
      pair([Y(0.36, 0.60, 2.02), Y(0.55, 0.74, 1.74), Y(0.74, 0.74, 1.42), Y(0.86, 0.62, 1.10)], u => Y(0.40 + 0.2 * u, 1, 0.42 - 0.5 * u), 0.235, { cut: 0, md: 0.42, ridge: 0.46, cup: 0.6, tw: 0.016, nu: 13, jag: 0.10 });
      blade([Y(0.06, 0.60, 1.90), Y(0.22, 0.74, 1.62), Y(0.42, 0.73, 1.32), Y(0.60, 0.62, 1.04)], u => Y(0.10 + 0.1 * u, 1, 0.42 - 0.5 * u), 0.150, { md: 0.40, ridge: 0.46, cup: 0.6, tw: 0.015, nu: 12, jag: 0.12 });
      blade([Y(-0.16, 0.50, 1.58), Y(0.04, 0.63, 1.36), Y(0.24, 0.65, 1.16), Y(0.46, 0.60, 1.00)], u => Y(-0.12, 1, 0.36 - 0.5 * u), 0.090, { md: 0.45, ridge: 0.4, cup: 0.5, nu: 12 }); yield;
      pair([Y(0.66, 0.50, 1.98), Y(0.86, 0.60, 1.74), Y(0.98, 0.56, 1.46), Y(1.02, 0.44, 1.18)], u => Y(0.9, 0.75, 0.35 - 0.3 * u), 0.120, { md: 0.42, ridge: 0.4, cup: 0.45, nu: 12 });
      for (const [x, y, z, l, w] of [[0.80, 0.66, 1.30, 0.34, 0.075], [0.62, 0.70, 1.24, 0.36, 0.080], [0.44, 0.69, 1.22, 0.33, 0.075], [0.92, 0.55, 1.36, 0.32, 0.070], [0.24, 0.64, 1.32, 0.30, 0.065]]) blade([Y(x, y - 0.05, z), Y(x + 0.05, y, z - l * 0.45), Y(x + 0.13, y - 0.03, z - l)], Y(0.2, 1, 0.1), w, { w0: 0.55, ridge: 0.6, cup: 0.5 });
      blade([Y(0.30, 0.66, 1.94), Y(0.20, 0.80, 2.12), Y(0.02, 0.94, 2.36)], Y(0.3, 0.8, 0.5), 0.070, { w0: 0.7, ridge: 0.8, cut: 3 }); blade([Y(0.52, 0.64, 2.00), Y(0.48, 0.80, 2.14), Y(0.36, 0.96, 2.34)], Y(0.3, 0.8, 0.5), 0.060, { w0: 0.7, ridge: 0.8, cut: 1 }); yield;
      H('body'); blade([Y(0.98, 0.30, 2.02), Y(0.78, 0.48, 2.12), Y(0.50, 0.56, 2.14), Y(0.22, 0.52, 2.04), Y(0.00, 0.42, 1.90)], u => Y(0.1, 0.75, 0.8), 0.095, { m: GOLD, under: GOLD, md: 0.5, w0: 0.35, ridge: 0.25, cup: 0.6, nu: 16, tip: 0.8 });
      blade([Y(0.60, 0.44, 2.16), Y(0.42, 0.58, 2.30), Y(0.16, 0.68, 2.42)], Y(0.2, 0.8, 0.6), 0.065, { md: 0.3, w0: 0.5 }); blade([Y(0.36, 0.44, 2.10), Y(0.14, 0.58, 2.20), Y(-0.14, 0.66, 2.26)], Y(0.1, 0.8, 0.6), 0.055, { md: 0.3, w0: 0.5 }); yield;
      /* the flank: ribs of steel swept back and down, wide apart, the fire between them */
      for (let i = 0; i < 5; i++) { const x = 0.16 - i * 0.145; scute(F, on, Y(x + 0.06, 0.55, 1.80 - i * 0.012), Y(-0.42, 0.25, -1), 0.60 - 0.05 * i, 0.052 - 0.003 * i, { n: Y(0, -1, -0.15), md: 0.35, lift: 0.05, off: 0.02, ridge: 0.5, sd: i * 0.2 }); } yield;
      /* the haunch */
      H('sh' + k);
      pair([Y(-0.30, 0.40, 1.82), Y(-0.46, 0.56, 1.58), Y(-0.50, 0.58, 1.28), Y(-0.40, 0.50, 0.96)], u => Y(0.25, 1, 0.45 - 0.5 * u), 0.170, { md: 0.45, ridge: 0.4, cup: 0.5, nu: 13 });
      pair([Y(-0.56, 0.38, 1.82), Y(-0.74, 0.53, 1.58), Y(-0.80, 0.54, 1.28), Y(-0.74, 0.46, 1.00)], u => Y(-0.25, 1, 0.4 - 0.4 * u), 0.145, { md: 0.42, ridge: 0.4, cup: 0.5, nu: 13 });
      pair([Y(-0.84, 0.24, 1.80), Y(-1.00, 0.36, 1.58), Y(-1.05, 0.38, 1.32), Y(-0.98, 0.34, 1.08)], u => Y(-0.9, 0.8, 0.3 - 0.2 * u), 0.095, { md: 0.42, ridge: 0.4, cup: 0.5, nu: 12 }); yield;
      blade([Y(-0.16, 0.42, 1.52), Y(-0.28, 0.54, 1.24), Y(-0.24, 0.56, 0.96), Y(-0.10, 0.52, 0.74)], u => Y(0.35, 1, 0.1), 0.075, { md: 0.5, ridge: 0.5 });
      blade([Y(-0.36, 0.52, 1.16), Y(-0.44, 0.60, 0.98), Y(-0.40, 0.60, 0.80), Y(-0.30, 0.56, 0.62)], u => Y(0.3, 1, 0), 0.062, { md: 0.45, ridge: 0.5 }); yield; }
    /* the spine: chevrons lapping backward, each with its thorn */
    for (let i = 0; i < 9; i++) { const x = 0.40 - i * 0.165, b = x > -0.30 ? 'body' : 'rump'; H(b); const q = on([x, 0, 2.6], [0, 0, -1]), w = 0.215 - 0.010 * i; for (const s of [1, -1]) blade([add(q.p, [0.06, 0, 0.055]), add(q.p, [-0.06, s * w * 0.85, 0.045 - w * 0.12]), add(q.p, [-0.22, s * w * 1.55, -w * 0.62])], [0.1, s * 0.5, 1], 0.105, { w0: 0.7, ridge: 0.35, cut: 1 }); blade([add(q.p, [0.08, 0, 0.03]), add(q.p, [-0.04, 0, 0.11]), add(q.p, [-0.22, 0, 0.17 + 0.05 * (i & 1)])], [0.7, 0, 0.7], 0.05, { md: 0.3, w0: 0.5, ridge: 0.9, cup: 0.9, nu: 8 }); if (i % 3 === 2) yield; }
    /* the breast: long blades that fall from the throat and close on a point under the sun; they look toward it and leave it free */
    H('body');
    for (const s of [1, -1]) { const Y = (x, y, z) => [x, s * y, z];
      /* short cornered plates in laps, all of them looking for the point of the keel; they leave the sun's field free */
      const AIM = [1.16, 0, 0.70]; let k = 0; for (let row = 0; row < 8; row++) { const z = 0.98 + row * 0.165, half = mix(0.13, 0.62, ss(0.85, 1.95, z)), nc = max(1, Math.round(half / 0.125)); for (let c = nc - 1; c >= 0; c--) { const y = (c + 0.55 + 0.30 * (row & 1)) / nc * half, P0 = [1.6, s * y, z + 0.14]; if (Math.hypot(y, z - 0.02 - 1.70) < 0.30) continue; const d = nrm(sub(AIM, [1.10, s * y, z])), big = 0.8 + 0.5 * hh(row, c); scute(F, on, P0, d, 0.27 * big, 0.080 * big, { n: [-1, -s * y * 0.9, 0], w0: 0.62, off: 0.030 + 0.010 * (row & 1), lift: 0.045, ridge: 0.55, cup: 0.35, sd: hh(row * 3.1, c + 7) }); k++; } if (row % 3 === 2) yield; }
      /* eight dark claws hold the sun's ring */
      for (let i = 0; i < 4; i++) { const a = -1.15 + i * 0.76, q = (r, x) => [x, s * cos(a) * r, 1.70 + sin(a) * r]; blade([q(0.46, 1.10), q(0.36, 1.21), q(0.225, 1.245)], [1, s * cos(a) * 0.5, sin(a) * 0.5], 0.052, { w0: 0.5, ridge: 0.7, cut: i & 1 ? 2 : 0 }); } }
    for (const [z, l, w, x] of [[1.42, 0.36, 0.088, 1.20], [1.20, 0.34, 0.078, 1.20], [1.00, 0.44, 0.070, 1.15]]) blade([[x, 0, z], [x + 0.055, 0, z - l * 0.45], [x - 0.04, 0, z - l]], [1, 0, 0.1], w, { w0: 0.6, ridge: 1.0, cup: 0.9, cut: 2 }); yield;
    /* the neck: lames down both sides, a mane of blades swept back off its crest */
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const u = (i + 0.5 + (j & 1) * 0.4) / 5, c = lerp([0.64, 0, 1.98], [1.12, 0, 2.66], u), a = 0.45 + j * 0.80, r = mix(0.38, 0.22, u), d = [0.82, 0, -0.56], b = u > 0.5 ? 'nk1' : 'nk0'; H(b); const o = add(mul(d, cos(a)), [0, s * sin(a), 0]), q = add(c, mul(o, r)); blade([add(q, add(mul(o, 0.00), [0.08, 0, 0.16])), add(q, mul(o, 0.045)), add(q, add(mul(o, 0.055), [-0.09, 0, -0.18]))], o, 0.066 * mix(1.15, 0.8, u), { md: 0.45, w0: 0.3, ridge: 0.4, cup: 0.6, nu: 8 }); } yield;
    for (let i = 0; i < 6; i++) { const u = i / 5, c = lerp([0.38, 0, 2.12], [0.98, 0, 2.94], u); H(u > 0.5 ? 'nk1' : 'nk0'); for (const s of [0, 1, -1]) { const l = (s ? 0.27 : 0.36) * (1 - 0.15 * abs(u - 0.5)); blade([add(c, [0.10, s * 0.05, -0.05]), add(c, [-0.08, s * 0.13, 0.06]), add(c, [-0.08 - l, s * 0.24, 0.10 + 0.10 * u + (s ? 0 : 0.05)])], [0.25, s * 0.9, 1], 0.05, { md: 0.3, w0: 0.5, ridge: 0.5, nu: 8, under: s ? UNDER : LAVA }); } } yield;
    /* ---- the legs ---- */
    for (const l of LEGS) { const i = l.i, s = l.s, b = R0['b' + i], c = R0['c' + i], h = R0['h' + i], o = (x, y, z) => [x, s * y, z], fr = l.f, k = fr ? 1.16 : 0.98;
      /* the forearm or shank: a greave before, plates outside and in, a great barb behind; frame: x down the bone, y out, z ahead */
      H('b' + i); G.at(b.R, b.o); const L2 = l.L2, zk = fr ? 1.10 : 0.86;
      for (let j = 0; j < 3; j++) { const x = -0.10 + j * 0.19, rr = mix(0.205, 0.150, j / 2) * zk; blade([o(x, 0.02, rr - 0.03), o(x + 0.12, 0.02, rr + 0.02), o(x + 0.36, 0.01, rr + 0.012)], [0, s * 0.08, 1], mix(0.170, 0.130, j / 2) * k, { md: 0.36, w0: 0.6, ridge: 0.62, cup: 0.95, jag: j === 1 ? 0.12 : 0 }); }
      pair([o(-0.16, 0.17, -0.01), o(0.12, 0.225, 0.00), o(L2 * 0.98, 0.145, 0.01)], [0, s, 0.1], 0.145 * k, { md: 0.36, w0: 0.1, ridge: 0.5, cup: 0.7, jag: 0.20 });
      blade([o(0.02, -0.16, 0.02), o(0.20, -0.19, 0.01), o(L2 * 0.95, -0.12, 0.01)], [0, -s, 0.1], 0.110 * k, { md: 0.36, w0: 0.1, ridge: 0.5, cup: 0.7 }); yield;
      blade([o(L2 * 0.95, 0.06, -0.04), o(L2 * 0.50, 0.12, -0.18 * zk), o(L2 * 0.12, 0.15, -0.34 * zk), o(-0.10, 0.17, -0.50 * zk)], [0.35, s, 0.1], 0.105 * k, { md: 0.36, w0: 0.3, ridge: 0.5, jag: 0.14, under: LAVA });
      blade([o(L2 * 0.98, -0.03, -0.05), o(L2 * 0.6, -0.05, -0.18 * zk), o(L2 * 0.16, -0.06, -0.33 * zk)], [0.35, -s, 0.1], 0.075 * k, { md: 0.38, w0: 0.3, ridge: 0.5 }); yield;
      blade([o(0.10, 0.08, -0.12), o(-0.04, 0.12, -0.30 * zk), o(-0.22, 0.14, -0.54 * zk)], [0.3, s, 0.1], 0.072 * k, { w0: 0.6, ridge: 0.7, cut: 3 }); blade([o(0.16, -0.02, -0.12), o(0.04, -0.03, -0.27 * zk), o(-0.08, -0.03, -0.42 * zk)], [0.3, -s, 0.1], 0.055 * k, { w0: 0.6, ridge: 0.7, cut: 1 });
      /* the knee's spur and the shin */
      H('c' + i); G.at(c.R, c.o); const Lc = len(l.ca); blade([o(0.16, 0, 0.14 * k), o(0.00, 0, 0.205 * k), o(-0.25, 0.02, 0.225 * k)], [0.15, 0, 1], 0.105 * k, { md: 0.35, w0: 0.4, ridge: 0.7, cup: 0.8 });
      for (let j = 0; j < 2; j++) blade([o(-0.04 + j * Lc * 0.42, 0.01, 0.125 * k), o(Lc * (0.28 + j * 0.42), 0.01, 0.165 * k), o(Lc * (0.72 + j * 0.40), 0, 0.140 * k)], [0, 0, 1], 0.125 * k, { md: 0.36, w0: 0.6, ridge: 0.6, cup: 0.9 });
      for (const q of [1, -1]) blade([o(-0.24, q * 0.19 * k, 0.13 * k), o(0.02, q * 0.10 * k, (q > 0 ? 0.215 : 0.200) * k), o(Lc * 0.62, -q * 0.05 * k, (q > 0 ? 0.215 : 0.200) * k), o(Lc * 1.12, -q * 0.17 * k, 0.12 * k)], [0, s * q * 0.15, 1], 0.062 * k, { w0: 0.5, ridge: 0.5, cup: 0.4, cut: q > 0 ? 0 : 4 });          /* two blades crossed on the shin */
      for (const q of [1, -1]) blade([o(-0.10, q * 0.12 * k, 0.00), o(Lc * 0.40, q * 0.150 * k, 0.01), o(Lc * 1.08, q * 0.11 * k, 0.02)], [0, s * q, 0.1], 0.105 * k, { md: 0.36, w0: 0.3, ridge: 0.5, cup: 0.7, jag: q > 0 ? 0.12 : 0 }); blade([o(Lc * 0.85, 0, -0.07), o(Lc * 0.35, 0, -0.16), o(-0.08, 0, -0.30)], [0.4, 0, -1], 0.065 * k, { md: 0.35, w0: 0.35 }); yield;
      /* the hoof: a great kite of steel whose point strikes the ground ahead, two more each side, a cloven core between them, a bronze cross on the pastern */
      H('h' + i); G.at(h.R, h.o); const hk = fr ? 1 : 0.86, p3 = (a, r, z) => [cos(a) * r * hk, sin(a) * r * hk, z * hk];
      blade([p3(0, 0.05, 0.44), p3(0, 0.18, 0.28), p3(0, 0.49, 0.010)], [0.85, 0, 0.9], 0.135 * hk, { md: 0.38, ridge: 0.75, cup: 0.7, nu: 12, tw: 0.026 });
      for (const q of [1, -1]) { blade([p3(q * 0.95, 0.09, 0.33), p3(q * 0.72, 0.19, 0.20), p3(q * 0.52, 0.35, 0.010)], [cos(q * 0.8), sin(q * 0.8), 0.6], 0.088 * hk, { md: 0.45, ridge: 0.6, cup: 0.6 }); blade([p3(q * 1.7, 0.10, 0.27), p3(q * 1.45, 0.17, 0.16), p3(q * 1.22, 0.235, 0.008)], [cos(q * 1.5), sin(q * 1.5), 0.6], 0.075 * hk, { md: 0.45, ridge: 0.6, cup: 0.6 }); blade([p3(q * 2.6, 0.08, 0.26), p3(q * 2.45, 0.15, 0.15), p3(q * 2.35, 0.20, 0.008)], [cos(q * 2.4), sin(q * 2.4), 0.5], 0.065 * hk, { md: 0.45, ridge: 0.6 });
        blade([p3(q * 1.50, 0.14, 0.47), p3(q * 0.85, 0.185, 0.39), p3(0, 0.225, 0.29), p3(-q * 0.75, 0.215, 0.17)], [1, 0, 0.5], 0.052 * hk, { m: GOLD, under: GOLD, md: 0.5, w0: 0.5, ridge: 0.5, tip: 0.8, nu: 9 });
        G.grid((u, v) => { const a = v * TAU, r = mix(0.105, 0.075, u) * hk, z = mix(0.0, 0.25, u) * hk; return [(0.09 + cos(a) * r * 1.35 * (1 - 0.25 * u)), q * 0.075 * hk + sin(a) * r * 0.75, z]; }, 3, 9, 3608.1, { cv: true, a: u => u, ao: u => 0.6 + 0.4 * u }); } yield; }
    G.at();
    /* ---- the tail: lapping cuffs of steel over a rope of fire ---- */
    for (let i = 0; i < NT; i++) { const q = R0['t' + i], u = i / (NT - 1), r = mix(0.150, 0.050, pow(u, 0.80)), l = TLEN * mix(1, 0.62, u), w = (x, y, z) => [x, y, z]; H('t' + i); G.at(q.R, q.o);
      const pr = [[-0.12, 0.74], [0.04, 0.98], [0.50, 1.04], [1.05, 1.16], [1.10, 1.13], [1.06, 0.86]]; G.grid((a, v) => { const j = Math.round(a * 5), ph = v * TAU, k = 1 + 0.14 * pow(max(0, sin(ph)), 6); return [pr[j][0] * l * 1.06, cos(ph) * r * pr[j][1], sin(ph) * r * pr[j][1] * k]; }, 5, 14, TAIL, { cv: true, a: u, e: a => (Math.round(a * 5) === 4 ? 1 : 0), uv: (a, v) => [i + cl(pr[Math.round(a * 5)][0] * 0.88 + 0.02, 0.02, 0.98), v], ao: a => [0.4, 0.7, 1, 1, 0.9, 0.4][Math.round(a * 5)] });
      G.grid((a, v) => { const ph = v * TAU; return [mix(-0.05, 1.15, a) * l, cos(ph) * r * 0.80, sin(ph) * r * 0.80]; }, 2, 8, LAVA, { cv: true, a: u }); if (i < NT - 1) thorn(w(l * 0.55, 0, r * 1.05), [0.8, 0, 0.75], r * 0.24, r * (i % 2 ? 0.95 : 1.4), GOLD); if (i % 4 === 3) yield; }
    { const q = R0.tip, l = 0.34; H('t' + (NT - 1)); G.at(q.R, q.o); for (const a of [0, PI / 2]) { const n = [0, cos(a), sin(a)]; blade([[-0.05, 0, 0], [0.12, 0, 0.02], [l, 0, 0.10]], n, 0.055, { md: 0.35, w0: 0.5, ridge: 0.6 }); } } G.at(); yield;
  }

  /* ================= the head, the horns, the sun, the crown of ruin ================= */
  function* buildTop(G, ix, R0) {
    const S = smith(G), { blade, rod, thorn } = S, M = G.M, H = b => { G.hold(ix[b]); return b; }, hd = R0.head;
    /* ---- the skull and its mask; frame: x along the snout, z up out of the brow ---- */
    G.at({ x: mul(hd.R.x, HL), y: hd.R.y, z: hd.R.z }, hd.o, HS); H('head');
    { const Q = [{ a: [0.10, 0, 0.03], r: [0.24, 0.165, 0.18], k: 0.1 }, { a: [0.28, 0, 0.02], b2: [0.78, 0, -0.045], r: 0.160, r2: 0.072, k: 0.1 }, { a: [0.30, 0.09, -0.05], r: [0.18, 0.07, 0.10], k: 0.08 }, { a: [0.30, -0.09, -0.05], r: [0.18, 0.07, 0.10], k: 0.08 }]; for (const q of Q) q.b = ix.head; const F = B.field(Q); yield* M.skin(F, 0.045, 3602.1, { dent: p => 0.004 * sin(p[0] * 60), tone: () => 0.3, aux: () => 0 }); }
    /* the ridge of the nose, a narrow blade in three laps, its point hooked over the lip */
    blade([[-0.12, 0, 0.255], [0.14, 0, 0.262], [0.36, 0, 0.215], [0.52, 0, 0.145]], [0, 0, 1], 0.055, { md: 0.4, w0: 0.5, ridge: 0.8, cup: 0.7, nu: 10, tw: 0.010 }); blade([[0.30, 0, 0.225], [0.50, 0, 0.158], [0.68, 0, 0.078], [0.84, 0, 0.000], [0.93, 0, -0.105]], [0.2, 0, 1], 0.062, { md: 0.30, w0: 0.35, ridge: 0.8, cup: 0.8, nu: 14, tw: 0.010, tip: 0.8 });
    for (const s of [1, -1]) { const o = (x, y, z) => [x, s * y, z];
      blade([o(-0.14, 0.13, 0.235), o(0.10, 0.145, 0.240), o(0.32, 0.120, 0.190), o(0.56, 0.055, 0.095)], o(0.05, 0.6, 1), 0.082, { md: 0.42, w0: 0.4, ridge: 0.35, cup: 0.6, nu: 14, tw: 0.012 });          /* the brow's dome */
      blade([o(0.08, 0.245, 0.200), o(0.28, 0.225, 0.185), o(0.46, 0.165, 0.130), o(0.68, 0.075, 0.040)], o(0.10, 0.5, 1), 0.036, { md: 0.4, w0: 0.3, ridge: 0.8, cup: 0.4, tw: 0.012, m: GOLD, under: UNDER });       /* the frowning lid */
      blade([o(0.56, 0.110, 0.015), o(0.66, 0.088, -0.002), o(0.76, 0.066, -0.030), o(0.90, 0.018, -0.110)], o(0.1, 1, 0.6), 0.050, { md: 0.32, w0: 0.3, ridge: 0.45, cup: 0.4, tw: 0.010 });
      blade([o(0.38, 0.150, -0.075), o(0.56, 0.128, -0.085), o(0.74, 0.092, -0.105), o(0.90, 0.030, -0.150)], o(0.1, 1, 0.0), 0.056, { md: 0.35, w0: 0.3, ridge: 0.5, tw: 0.009, m: GOLD, under: UNDER });             /* the lip */
      blade([o(0.60, 0.108, -0.025), o(0.34, 0.178, -0.050), o(0.10, 0.205, -0.060), o(-0.12, 0.225, -0.010)], o(0.1, 1, 0.1), 0.064, { md: 0.45, ridge: 0.4, cup: 0.5, tw: 0.012 });                 /* the cheek */
      blade([o(0.46, 0.115, -0.115), o(0.26, 0.160, -0.150), o(0.04, 0.180, -0.170), o(-0.14, 0.190, -0.140)], o(0.1, 1, -0.3), 0.052, { md: 0.45, ridge: 0.4, cup: 0.5, tw: 0.011 }); yield;
      /* the eye: a slit of fire under the lid */
      blade([o(0.635, 0.118, 0.012), o(0.520, 0.182, 0.052), o(0.375, 0.238, 0.104)], o(0.55, 1, 0.55), 0.029, { md: 0.50, ridge: 0.7, cup: 0.3, m: EYE, flat: 1, nu: 8 }); rod([o(0.66, 0.110, -0.014), o(0.52, 0.188, 0.012), o(0.35, 0.246, 0.060)], 0.008, GOLD, { nu: 6, nv: 4 });
      rod([o(0.80, 0.042, -0.025), o(0.86, 0.036, -0.050)], 0.012, LAVA, { nu: 2, nv: 5 });
      blade([o(0.30, 0.205, 0.215), o(0.44, 0.165, 0.180), o(0.62, 0.085, 0.095)], o(0.1, 0.55, 1), 0.034, { w0: 0.5, ridge: 0.8, tw: 0.008, cut: 0 }); blade([o(0.16, 0.185, 0.255), o(0.02, 0.235, 0.300), o(-0.16, 0.290, 0.370)], o(0.1, 0.6, 1), 0.042, { w0: 0.6, ridge: 0.8, tw: 0.008, cut: 3 });
      /* the ear, dark outside, red in its hollow */
      blade([o(0.02, 0.20, 0.02), o(-0.03, 0.33, 0.03), o(-0.10, 0.44, 0.055), o(-0.18, 0.54, 0.10)], o(0.8, 0.2, -0.35), 0.070, { md: 0.42, w0: 0.35, ridge: -0.7, cup: -0.6, m: LAVA, under: STEEL }); blade([o(-0.01, 0.19, 0.035), o(-0.06, 0.33, 0.055), o(-0.13, 0.45, 0.08), o(-0.22, 0.58, 0.12)], o(-0.6, -0.1, 0.8), 0.078, { md: 0.42, w0: 0.35, ridge: 0.5, cup: 0.5 });
      /* teeth above */
      for (let i = 0; i < 7; i++) { const x = 0.46 + i * 0.062; G.cone(o(x, mix(0.112, 0.040, i / 6), -0.110 - 0.008 * i), o(0.1, 0.1, -1), i === 5 ? 0.022 : 0.016, i === 5 ? 0.13 : 0.070 + 0.018 * (i & 1), TOOTH, { seg: 5 }); } yield; }
    G.limb(curve([[0.10, 0, -0.10], [0.42, 0, -0.105], [0.80, 0, -0.105]]), u => [mix(0.10, 0.035, u), 0.022], 7, 6, LAVA, { a: 0.8 });
    /* the fire in the brow and the spikes over it */
    blade([[0.36, 0, 0.250], [0.16, 0, 0.305], [-0.10, 0, 0.300]], [0.1, 0, 1], 0.036, { md: 0.5, ridge: 0.8, m: LAVA, flat: 1 });
    for (const s of [1, -1]) rod([[0.38, 0, 0.240], [0.16, s * 0.043, 0.292], [-0.11, 0, 0.300]], 0.008, GOLD, { nu: 7, nv: 5 });
    { const up = mv(mT(hd.R), [0, 0, 1]), fw = mv(mT(hd.R), [1, 0, 0]), W = (x, y, z) => add(add(mul(fw, x), mul(up, z)), [0, y, 0]); for (const [q, y, l, w, b] of [[[0.00, 0, 0.28], 0, 0.50, 0.045, -0.03], [[0.04, 0.075, 0.26], 0.05, 0.27, 0.030, -0.06], [[0.04, -0.075, 0.26], -0.05, 0.27, 0.030, -0.06]]) blade([q, add(q, W(0.03 + b, y * 0.5, l * 0.4)), add(q, W(b * 2, y, l))], W(1, 0, 0.1), w, { m: GOLD, under: GOLD, md: 0.3, w0: 0.45, ridge: 1.0, nu: 8 });
      for (const [n, s] of [['L', -1], ['R', 1]]) { H('cr' + n); const D = [[0.02, 0.10, 0.17, 0.30], [-0.10, 0.13, 0.26, 0.27], [-0.20, 0.10, 0.30, 0.30], [-0.30, 0.07, 0.30, 0.26]]; D.forEach(([x, y, z, l], i) => { const q = add(add([0, 0, 0], W(x, s * y, z - 0.10)), [0, 0, 0.0]); blade([q, add(q, W(-0.10, s * 0.03, l * 0.45)), add(q, W(-0.14 - l * 0.6, s * 0.09, l * 0.85))], W(0.7, s * 0.6, 0.6), 0.040, { m: i & 1 ? STEEL : GOLD, under: GOLD, md: 0.32, w0: 0.5, ridge: 0.8, nu: 8 }); }); } } yield;
    /* the jaw */
    { const j = R0.jaw; G.at({ x: mul(j.R.x, HL), y: j.R.y, z: j.R.z }, j.o, HS); H('jaw'); G.limb(curve([[0, 0, 0.02], [0.25, 0, -0.035], [0.50, 0, -0.025], [0.72, 0, 0.018]]), u => [mix(0.110, 0.044, u), mix(0.075, 0.040, u)], 8, 8, 3602.1, { a: 0.2, ao: 0.7 });
      for (const s of [1, -1]) { const o = (x, y, z) => [x, s * y, z]; blade([o(-0.06, 0.140, 0.02), o(0.22, 0.120, -0.045), o(0.50, 0.075, -0.045), o(0.80, 0.012, 0.030)], o(0, 0.9, -0.5), 0.076, { md: 0.3, w0: 0.4, ridge: 0.4, tw: 0.012 }); for (let i = 0; i < 6; i++) G.cone(o(0.34 + i * 0.072, mix(0.080, 0.020, i / 5), 0.005 + i * 0.003), o(0.1, 0.05, 1), i === 5 ? 0.021 : 0.015, i === 5 ? 0.115 : 0.062, TOOTH, { seg: 5 }); blade([o(0.44, 0.045, -0.055), o(0.34, 0.06, -0.13), o(0.18, 0.07, -0.23)], o(0.6, 0.6, -0.4), 0.030, { md: 0.35, w0: 0.4, ridge: 0.7 }); }
      blade([[0.68, 0, -0.01], [0.57, 0, -0.10], [0.42, 0, -0.23]], [0.7, 0, -0.6], 0.036, { md: 0.35, w0: 0.4, ridge: 0.8 }); G.limb(curve([[0.02, 0, 0.085], [0.30, 0, 0.055], [0.60, 0, 0.050]]), u => [0.082 * (1 - 0.6 * u), 0.030], 6, 6, LAVA, { a: 0.6 }); yield; }
    /* ---- the horns ---- */
    G.at(); for (const [n, s] of [['L', -1], ['R', 1]]) { H('horn' + n); const C = curve(hornPts(s)), NS = 22, C0 = HC(s), ax = HA(s), U = [], SF = [0, 0.35, 0.80, 0.97, 1.0]; for (let i = 0; i < NS; i++) for (const f of SF) U.push([(i + f) / NS, f, i]); U.push([1, 1, NS]); const nu = U.length - 1, nv = G.n(18, 12);
      const rad = u => mix(0.150, 0.205, ss(0, 0.30, u)) * pow(max(0, 1 - pow(max(0, (u - 0.40) / 0.60), 1.15)), 0.95), fr = U.map(([u]) => { const p = C(u), T = nrm(sub(C(min(1, u + 0.012)), C(max(0, u - 0.012)))); let o = sub(p, mad(C0, ax, dot(sub(p, C0), ax))); if (u < 0.12) o = lerp([0, 0, 1], nrm(o), ss(0, 0.12, u)); o = nrm(sub(o, mul(T, dot(o, T)))); return { p, T, o, b: crs(T, o) }; });
      const pos = (i, ph) => { const [u, f] = U[i], q = fr[i], r = max(0.003, rad(u) * (0.885 + 0.165 * pow(f, 0.9))), c = cos(ph), d = sin(ph), ro = r * (c > 0 ? 1.05 : 0.90) , rb = r * (1 - 0.10 * c); return add(q.p, add(mul(q.o, c * ro), mul(q.b, d * rb))); };
      G.grid((u, v) => pos(Math.round(u * nu), v * TAU), nu, nv, HORN, { cv: true, a: (u, v) => U[Math.round(u * nu)][0], e: (u, v) => 0.5 - 0.5 * cos(v * TAU), uv: (u, v) => { const q = U[Math.round(u * nu)]; return [q[2] + q[1], v]; }, ao: 1 }); yield;
      /* a cuff of gold leaves at its root, thorns along its back, a spur at the foot of the curl */
      for (let i = 0; i < 6; i++) { const a = -2.2 + i * 0.88, ln = i % 2 ? [3, 9, 15, 21] : [3, 11, 20, 29], pt = (j, k) => { const q = fr[j], d = add(mul(q.o, cos(a)), mul(q.b, sin(a))); return mad(q.p, d, rad(U[j][0]) * k); }, q = fr[12]; blade([pt(ln[0], 1.0), pt(ln[1], 1.10), pt(ln[2], 1.12), pt(ln[3], i % 2 ? 1.10 : 1.22)], add(mul(q.o, cos(a)), mul(q.b, sin(a))), 0.058, { m: i % 2 ? STEEL : GOLD, under: UNDER, md: 0.35, w0: 0.6, ridge: 0.4, cup: 0.7, nu: 9 }); }
      { const j = 82, q = fr[j], u = U[j][0], out = [0.35, s * 0.94, 0]; blade([add(q.p, [0, -s * 0.05, -rad(u) * 0.75]), add(q.p, add(mul(out, 0.20), [0, 0, -rad(u) * 1.0])), add(q.p, add(mul(out, 0.40), [0, 0, -rad(u) * 0.55])), add(q.p, add(mul(out, 0.52), [0, 0, 0.13]))], [0.3, 0, -1], 0.070, { md: 0.32, w0: 0.6, ridge: 0.6, cup: 0.5, m: STEEL, under: LAVA, nu: 12 }); }
      for (let i = 0; i < 8; i++) { const j = 19 + i * 6, q = fr[j], u = U[j][0]; blade([mad(q.p, q.o, rad(u) * 0.95), add(mad(q.p, q.o, rad(u) * (i < 4 ? 1.45 : 1.32)), mul(q.T, i < 4 ? 0.09 : 0.05)), add(mad(q.p, q.o, rad(u) * (i < 4 ? 2.0 - 0.1 * i : 1.5)), mul(q.T, i < 4 ? 0.32 - 0.03 * i : 0.20))], add(mul(q.b, s), mul(q.o, 0.2)), i < 4 ? 0.042 : 0.030, { m: GOLD, under: GOLD, md: 0.35, w0: 0.6, ridge: 0.8, nu: 6 }); } yield; }
    /* ---- the sun in its astrolabe; frame: x out of the breast, y and z its face ---- */
    { const q = R0.core; G.at(q.R, q.o); H('core'); G.ball([0.02, 0, 0], [0.05, 0.056, 0.056], SUN, { nu: 9, nv: 14, a: 0 }); const ring = (R, r, x, m, w) => G.grid((u, v) => { const a = u * TAU, b = v * TAU; return [x + sin(b) * r, cos(a) * (R + cos(b) * r * (w || 1)), sin(a) * (R + cos(b) * r * (w || 1))]; }, 40, 6, m, { cu: true, cv: true, a: 0.1, e: (u, v) => 0.4 + 0.6 * abs(sin(v * TAU)), uv: (u, v) => [u * 20, v] });
      ring(0.205, 0.013, 0.03, GOLD, 1.8); G.grid((u, v) => { const a = v * TAU, r = mix(0.10, 0.36, u); return [-0.045 - 0.10 * u * u, cos(a) * r, sin(a) * r]; }, 4, 32, 3607.2, { cv: true, a: u => 1 - u, uv: (u, v) => [u, v] });
      H('g0'); ring(0.158, 0.007, 0.055, GOLD); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, L = i % 3 ? 0.225 : 0.30, d = [0, cos(a), sin(a)]; blade([mad([0.055, 0, 0], d, 0.13), mad([0.05, 0, 0], d, 0.20), mad([0.03, 0, 0], d, L)], [1, 0, 0], i % 3 ? 0.011 : 0.020, { m: GOLD, under: GOLD, md: 0.4, w0: 0.4, nu: 5, tw: 0.002 }); }
      H('g1'); ring(0.268, 0.008, 0.045, GOLD, 1.3); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, d = [0, cos(a), sin(a)]; thorn(mad([0.045, 0, 0], d, 0.268), d, 0.007, i % 6 ? 0.022 : 0.055, GOLD, { seg: 4, nu: 1 }); } yield; }
    /* ---- the crown of ruin ---- */
    G.at(); for (let i = 0; i < RINGS.length; i++) { const r = RINGS[i], q = R0['r' + i], a0 = r.a ? r.a[0] : 0, a1 = r.a ? r.a[1] : TAU; H('r' + i); G.at(q.R, q.o); const arc = (R, z, n, f0, f1) => Array.from({ length: n + 1 }, (_, j) => { const a = mix(f0 == null ? a0 : f0, f1 == null ? a1 : f1, j / n); return [cos(a) * R, sin(a) * R, z || 0]; }), hoop = (R, t, seg) => { if (a1 - a0 > 6.27) G.grid((u, v) => { const a = u * TAU, b = v * TAU; return [cos(a) * (R + cos(b) * t), sin(a) * (R + cos(b) * t), sin(b) * t * 0.7]; }, seg, 5, GOLD, { cu: true, cv: true, a: 0.2, e: (u, v) => 0.4 + 0.6 * abs(cos(v * TAU)), uv: (u, v) => [u * 40, v] }); else rod(arc(R, 0, 16), u => t * pow(sin(PI * cl(u, 0.004, 0.996)), 0.25), GOLD, { nu: seg, nv: 5, len: 12 }); };
      if (r.k === 0) { blade(arc(r.R, 0, 18), [0, 0, 1], r.w, { m: GOLD, under: GOLD, prof: u => 0.12 + 0.88 * pow(sin(PI * u), 0.7), ridge: 0.14, cup: 0.10, th: 0.016, tw: 0.010, nu: 44, ao: () => 1 }); for (let j = 0; j < 7; j++) { const a = mix(a0, a1, 0.12 + j * 0.13), d = [cos(a), sin(a), 0], t = [-sin(a), cos(a), 0]; blade([mad(mul(d, r.R), d, r.w * 0.6), add(mul(d, r.R + r.w + 0.03), mul(t, 0.05)), add(mul(d, r.R + r.w + 0.10 + 0.05 * (j & 1)), mul(t, 0.17))], [0, 0, 1], 0.022, { m: GOLD, under: GOLD, md: 0.3, w0: 0.6, nu: 6 }); } }
      else if (r.k === 1) { hoop(r.R, 0.0100, 52); hoop(r.R * 0.86, 0.0075, 46); const n = Math.round((a1 - a0) * 4.2); for (let j = 1; j < n; j++) { const a = mix(a0, a1, j / n), d = [cos(a), sin(a), 0], big = j % 4 === 0; rod([mul(d, r.R * 0.845), mul(d, r.R * 1.015)], 0.008, GOLD, { nu: 1, nv: 4 }); if (big) blade([mul(d, r.R * 0.82), mul(d, r.R * 1.02), mul(d, r.R * (1.18 + 0.08 * (j % 8 ? 1 : 0)))], [0, 0, 1], 0.018, { m: GOLD, under: GOLD, md: 0.55, ridge: 0.8, nu: 6 }); } }
      else { hoop(r.R, 0.0090, 56); hoop(r.R * 0.80, 0.0105, 52); hoop(r.R * 0.44, 0.0105, 36); for (let j = 0; j < 12; j++) { const a = j / 12 * TAU, d = [cos(a), sin(a), 0], big = j % 3 === 0; blade([mul(d, r.R * (big ? 0.62 : 0.74)), mul(d, r.R * 0.98), mul(d, r.R * (big ? 1.34 : 1.16))], [0, 0, 1], big ? 0.026 : 0.019, { m: GOLD, under: GOLD, md: 0.5, ridge: 0.8, nu: 7 }); } }
      { const rn = rng(31 + i * 7); for (let j = 0; j < 11; j++) { const a = rn() * TAU, R = r.R * (0.88 + 0.42 * rn()), z = (rn() - 0.5) * 0.26, d = [cos(a), sin(a), 0], t = [-sin(a), cos(a), 0], c = add(mul(d, R), [0, 0, z]), l = 0.030 + 0.050 * rn(); if (j < 6) blade([mad(c, t, -l), mad(c, d, l * 0.3), mad(c, t, l)], [d[0] * 0.5, d[1] * 0.5, 1], l * 0.42, { m: j % 3 ? STEEL : GOLD, cut: 2, w0: 0.4, tw: 0.004 }); else G.ball(c, 0.007 + 0.009 * rn(), 3604.1, { nu: 2, nv: 4 }); } if (r.a) for (let j = 0; j < 2; j++) { const g = TAU - (a1 - a0), a = a1 + g * (0.30 + 0.38 * j), R = r.R * (1.04 + 0.06 * j), P = [-0.09, 0, 0.09].map(q => [cos(a + q) * R, sin(a + q) * R, 0.03 * (j ? 1 : -1)]); blade(P, [0, 0, 1], 0.020, { m: GOLD, under: GOLD, md: 0.5, w0: 0.5, nu: 6 }); } }
      yield; }
    /* the sickles that sweep up and back out of the withers, and the struts that carry the crown */
    G.at(); H('crown'); for (const s of [1, -1]) { const Y = (x, y, z) => [x, s * y, z], sk = (p, w, m, md) => blade(p.map(q => Y(...q)), u => Y(0.15, 1, 0.25), w, { m, under: m === STEEL ? UNDER : GOLD, md: md || 0.45, w0: 0.15, ridge: 0.3, cup: 0.25, nu: 16, tw: 0.016 });
      sk([[0.30, 0.26, 2.05], [-0.10, 0.44, 2.30], [-0.55, 0.60, 2.62], [-0.86, 0.66, 3.10], [-0.92, 0.60, 3.72]], 0.105, GOLD, 0.62);
      sk([[0.10, 0.26, 2.02], [-0.34, 0.46, 2.18], [-0.86, 0.66, 2.30], [-1.38, 0.80, 2.20], [-1.80, 0.84, 1.92]], 0.082, STEEL, 0.5);
      sk([[0.36, 0.20, 2.16], [0.06, 0.34, 2.46], [-0.40, 0.44, 2.78], [-1.00, 0.52, 2.98], [-1.74, 0.56, 3.02]], 0.070, STEEL, 0.4);
      sk([[0.44, 0.18, 2.20], [0.24, 0.34, 2.62], [0.00, 0.44, 3.02], [-0.30, 0.44, 3.40]], 0.055, GOLD, 0.45); yield; }
    /* ---- the chains, and the pendant under the breast ---- */
    H('body'); const chain = (p, l, t) => { const C = curve(p); let L = 0, a = C(0); for (let i = 1; i <= 60; i++) { const b = C(i / 60); L += len(sub(b, a)); a = b; } const n = Math.round(L / (l * 0.72)); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, T = sub(C(min(1, u + 0.01)), C(max(0, u - 0.01))), f = frame(T, i & 1 ? [0.2, 1, 0.1] : [0.1, 0.1, 1]); G.at(f, C(u)); G.link(l, l * 0.56, t, IRON, { nu: 10, nv: 4 }); } G.at(); };
    for (const s of [1, -1]) { const Y = (x, y, z) => [x, s * y, z]; chain([Y(0.42, 0.60, 2.08), Y(0.16, 0.72, 1.66), Y(-0.10, 0.70, 1.42), Y(-0.36, 0.66, 1.50), Y(-0.62, 0.46, 1.84)], 0.082, 0.0105); yield; chain([Y(0.00, 0.48, 2.10), Y(-0.24, 0.56, 1.88), Y(-0.48, 0.52, 1.84), Y(-0.80, 0.30, 1.86)], 0.070, 0.009); yield; }
    H('pend'); { const q = R0.pend.o; chain([q, add(q, [0, 0, -0.28])], 0.07, 0.010); G.at(I3(), add(q, [0, 0, -0.37])); const rr = (R, t) => G.grid((u, v) => { const a = u * TAU, b = v * TAU; return [sin(b) * t, cos(a) * (R + cos(b) * t), sin(a) * (R + cos(b) * t)]; }, 24, 5, GOLD, { cu: true, cv: true, e: 0.8, a: 0.1, uv: (u, v) => [u * 12, v] }); rr(0.075, 0.010); for (let i = 0; i < 4; i++) { const a = i * PI / 2, d = [0, cos(a), sin(a)]; blade([[0, 0, 0], mul(d, 0.05), mul(d, i === 3 ? 0.24 : 0.11)], [1, 0, 0], 0.018, { m: GOLD, under: GOLD, md: 0.4, w0: 0.4, nu: 5 }); } G.ball([0, 0, 0], 0.022, SUN, { nu: 4, nv: 6 }); } G.at(); yield;
  }

  /* ================= his lights: cards laid over the picture ================= */
  function* buildFire(G, ix, R0) { const q = R0.card; G.hold(ix.card); G.at(q.R, q.o); const card = (r, m, x) => G.grid((u, v) => [x, (v * 2 - 1) * r, (u * 2 - 1) * r], 1, 1, m, { uv: (u, v) => [v * 2 - 1, u * 2 - 1], a: 1 }); card(0.78, CARD, 0.10); for (const n of ['eyL', 'eyR']) { const e = R0[n]; G.hold(ix[n]); G.at(q.R, e.o); card(0.20, 3605.1, 0.04); } G.at(); yield; }

  /* ================= the model ================= */
  const PARTS = [{ name: 'body', bones: BODY, build: buildBody }, { name: 'top', bones: TOP, build: buildTop }, { name: 'fire', bones: FIRE, build: buildFire, add: true }].map(p => { const ix = {}; p.bones.forEach((b, i) => { ix[b] = i; }); if (p.bones.length > 48) throw new Error('HDSM ' + p.name + ' ' + p.bones.length); return Object.assign(p, { ix, pal: new Float32Array(48 * 8), mesh: null }); });
  let job = null; function* making() { for (const p of PARTS) { const Me = B.mesher(1), G = HDB1.pen(Me); yield* p.build(G, p.ix, rest()); G.at(); yield; p.mesh = yield* Me.done(); } }
  const made = () => PARTS.every(p => p.mesh);
  function step(ms) { if (made()) return true; if (!job) job = making(); const t0 = performance.now(); do { if (job.next().done) { job = null; return true; } } while (performance.now() - t0 < ms); return false; }
  /* o: { M, LF, G (the old model's motion, life, gait), s: size, view: [x, y, z] (toward the eye, for the light cards) } */
  function items(P, o) { o = o || {}; const R0 = rest(), N = pose(P, o.M, o.LF, o.G), F = [cl((P.core == null ? 0.9 : P.core) + [0, -0.12, 0, 0.12][P.k || 2], 0, 3), cl(P.heat || 0), cl((P.hornHeat || 0) + (P.horn || 0) * 0.6 + (P.glow || 0) * 0.3, 0, 2), P.eye == null ? 1 : P.eye, 0, 0, 0, 0], rz = P.yaw || 0;
    if (o.view) { const v = mv(rotZ(-rz), o.view), c = N.card; c.R = frame(v, [0, 0, 1]); c.o = mad(c.o, CN, 0.05); N.eyL.R = N.eyR.R = c.R; }
    return PARTS.map(p => { const pal = p.pal; p.bones.forEach((b, k) => { const n = N[b], r = R0[b], sc = (n.s == null ? 1 : n.s) / (r.s == null ? 1 : r.s), Q = mm(n.R, mT(r.R)), z = quat(Q), a = sub(n.o, mul(mv(Q, r.o), sc)), j = k * 8; pal[j] = z[0]; pal[j + 1] = z[1]; pal[j + 2] = z[2]; pal[j + 3] = z[3]; pal[j + 4] = a[0]; pal[j + 5] = a[1]; pal[j + 6] = a[2]; pal[j + 7] = sc; }); return { g: p.mesh, bones: p.pal.slice(), f: F, rz, s: o.s || 1, add: !!p.add, two: !!p.add, noShadow: !!p.add, noInk: !!p.add }; }); }
  const LIGHT = { l: [-0.55, 0.30, 0.78], key: [1.30, 1.20, 1.30], sky: [0.085, 0.062, 0.165], gnd: [0.12, 0.026, 0.016], rim: [0.80, 0.20, 0.17], shade: [0.20, 0.07, 0.14], ink: [0.05, 0.02, 0.03] };
  return { blank, pose, rest, items, step, made, PARTS, LIGHT, LEGS, RINGS, K1, tris: () => PARTS.reduce((n, p) => n + (p.mesh ? p.mesh.tris : 0), 0), bytes: () => PARTS.reduce((n, p) => n + (p.mesh ? p.mesh.v.byteLength + p.mesh.i.byteLength : 0), 0), free() { for (const p of PARTS) { if (p.mesh) AF_ART.freeMesh(p.mesh); p.mesh = null; } job = null; } };
})();
if (typeof window !== 'undefined') window.HDSM = HDSM;

/* ---------- what he is made of (3600..3639). f0: the core's light, the heat 0..1, the horns' fire, the eyes' ---------- */
if (HDSM) { const LN = (v, n, w) => `float ${v}_=${n};float ${v}=1.-sm(.35,1.15,abs(${v}_-.5)/max(fwidth(${v}_),1e-5)/max(1.,s.px*${w}))*sat(s.px*${w}*1.3);`;
  const M = (id, n, g, v) => AF_ART.mat(id, { n, g, v });
  /* the sun's light on what stands near it (rest space, so it goes with him) */
  const SUNLIT = `float sd=length(p-vec3(1.26,0.,1.70)),sr=atan(p.z-1.70,p.y),sl=(exp(-sd*7.)*.55+exp(-sd*2.6)*.42*sm(.50,.72,vn(vec2(sr*6.,sd*2.2))))*(.25+.85*s.f0.x);float ra=sr*3.5+vn(vec2(sr*2.,sd*5.))*1.5,rl=(1.-sm(.02,.02+.10*exp(-sd*3.),abs(fract(ra)-.5)))*exp(-sd*2.9)*step(.8,p.x)*(.3+.9*s.f0.x);`, TOE = v => `${v}=${v}*${v}/(${v}+vec3(.050,.046,.052))*1.08;`;
  /* the world that polished things mirror: a violet sky, a white window up left, a pink horizon, embers below, a warm strip behind right */
  const ENV = `vec3 rr=reflect(-s.v,s.n);float up=rr.z;vec3 E=mix(vec3(.010,.006,.018),vec3(.064,.046,.130),sm(-.1,.95,up));E+=vec3(.62,.25,.36)*exp(-pow((up-.02)*6.,2.))*.13;E+=vec3(1.1,.24,.07)*sm(-.05,-.85,up)*.13;
    float wd=dot(rr,normalize(vec3(-.55,.42,.72)));vec3 W=vec3(1.12,1.08,1.25)*(sm(.925,.975,wd)*2.6+sm(.60,.97,wd)*.16)+vec3(1.4,.58,.28)*sm(.86,.98,dot(rr,normalize(vec3(.80,-.10,.45))))*1.1;E+=W*.5;float fre=pow(1.-sat(dot(s.n,s.v)),4.);`;
  M(3600, 'black steel: along its blade, edge = its bronze bevel; .1 its inner face, lit by the fire under it', `float k=fract(s.id),e=s.x.x,u=s.x.y;vec3 p=s.p;float a=fb(p*3.1),b=fb(p*9.+2.),g=vn(vec2(s.q.x*3.,s.q.y*46.)),sc=sm(.80,.90,rg(vec2(s.q.x*.9,s.q.y*2.3)+a));
    if(k>.05){s.a=vec3(.008,.006,.009);s.em=vec3(.75,.060,.022)*(.012+.11*sm(.35,.8,b))*(1.-.6*u);s.ro=.75;s.ri=.15;s.me=.2;}else{
    float gd=sm(.12,.34,e);s.n=bmp(s,(a*.030+b*.0045)*(1.-gd));${ENV}
    ${LN('vq', 'fb(p*2.6+vec3(4.,1.,9.))', '.0045')}float ve=vq*sm(.46,.60,fb(p*1.6+20.));
    float av=abs(s.q.y),cut=(1.-sm(.02,.07,abs(fract(s.q.x*.55+av*.9)-.5)))*fine(s,9.)*step(av,.86);vec3 st=vec3(.27,.262,.305)*mix(.50,1.05,sat(b*1.6-.3))*(.35+.65*sm(.02,.55,u))*(1.-.5*cut)*(1.-.65*sm(.70,.94,av)*(1.-gd));vec3 br=mix(vec3(.30,.14,.055),vec3(1.35,.88,.46),sat(b*2.2-.55));
    float gl=gd;vec3 F=mix(st*(E+W*.80),br*(E*2.4+W*.9+.025),gl);s.em=F*(.30+.70*s.x.w)+vec3(.55,.34,.62)*fre*.22*(1.-gd);s.a=mix(vec3(.16,.155,.18)*(.4+.6*b),br*.55,gl);s.me=.97;s.ro=mix(.44,.40,gl);s.ri=.35;
    float hot=(1.-sm(0.,.42,u))*.8+s.f0.y*.3;s.em+=vec3(.95,.040,.022)*hot*(.05+.55*sm(.45,.8,b))*(1.-.6*gd)*.8+vec3(1.6,.28,.05)*ve*.16*(1.-sm(.1,.7,u));${SUNLIT}${TOE('s.em')}float he=sm(.66,.99,av)*sm(.52,.64,fb(p*2.1+31.))*(1.-.6*sm(.7,1.,u))*(1.-.55*gd);s.em+=mix(vec3(1.0,.025,.018),vec3(2.2,.32,.05),he*he)*he*(.55+.8*s.f0.y)*(.3+b)+vec3(2.2,.42,.06)*sl*(.10+1.1*b*b)*mix(.35,1.2,max(gd,he))+vec3(3.2,.55,.07)*rl;}`);
  M(3601, 'worn gold and bronze: engraved, dark in its hollows, bright on its edges, warm from the fire', `float e=s.x.x;vec3 p=s.p;float a=fb(p*4.),b=fb(p*13.+3.),f=vn(p*44.);float en=(1.-sm(.05,.16,abs(fract(s.q.x*.9)-.5)))*sm(.75,.45,abs(s.q.y))*step(e,.1)*fine(s,8.);
    s.n=bmp(s,b*.008-en*.006+f*.001);${ENV}float wr=sat(e*.9+b*.8-.35);vec3 F=mix(vec3(.10,.050,.020),vec3(1.30,.84,.40),wr*wr);F=mix(F,vec3(.07,.032,.016),max(en*.8,sm(.55,.75,a)*.65));s.em=(E*2.6+W*2.1+.02)*F*(.30+.70*s.x.w);${TOE('s.em')}s.em+=0.+vec3(1.,.55,.28)*fre*.30;${SUNLIT}s.em+=vec3(1.5,.24,.04)*sm(.56,.80,fb(p*2.2+9.))*(.22+.6*s.f0.y)*(.4+b)+vec3(2.2,.50,.08)*sl*(.10+1.2*b*b);s.a=mix(vec3(.07,.030,.010),vec3(.62,.34,.13),wr);s.me=.97;s.ro=.38;s.ri=.5;`);
  M(3602, 'molten flesh: dark sinew, fire in its folds and cracks, hotter near the sun; .1 the dark of the skull', `float k=fract(s.id),near=s.x.y,fo=s.x.x;vec3 p=s.p;float a=fb(p*2.7),b=fb(p*8.+a*2.),f=vn(p*30.);${LN('l1', 'fb(p*4.3+vec3(0.,a,3.))', '.011')}${LN('l2', 'fb(p*9.7+7.)', '.006')}float r1=max(l1,(1.-sm(.0,.055,abs(l1_-.5)))*.55),r2=l2;
    s.n=bmp(s,b*.035+f*.003-r1*.02);${ENV}
    if(k>.05){s.a=vec3(.020,.012,.014)*(.5+b);s.em=E*.10*b+vec3(1.,.13,.03)*r1*.20;s.ro=.45;s.ri=.4;}else{
    float gap=1.-s.x.w,nr=near*near*1.3;s.a=mix(vec3(.035,.006,.010),vec3(.17,.014,.016),sat(b*1.2-.1));float fl=.75+.25*sin(s.t*2.3+p.x*5.+p.z*7.);
    float h=r1*(1.0+1.3*gap+1.6*nr)+r2*(.35+.8*gap+1.4*nr)+gap*gap*.60+fo*.06;h*=(.65+.35*s.f0.x)*fl*(1.+1.2*s.f0.y);h*=mix(.30,1.15,sm(.28,.60,a+gap*.35+nr*.5));
    h*=.80;s.em=ramp(vec3(.30,.008,.016),vec3(1.15,.085,.028),vec3(2.3,.85,.18),sat(h*.60))*h+E*vec3(.16,.07,.09)*(.3+.7*b);s.ro=.38;s.ri=.7;}`);
  M(3603, 'the horn: uv.x = its ribs, uv.y round it, edge = its inner face, along; .1 the tail\'s cuffs', `float k=fract(s.id),u=s.x.y,in1=s.x.x;float f=fract(s.q.x),i=floor(s.q.x);vec3 p=s.p;float a=fb(p*3.3),b=fb(p*10.+1.),g=vn(vec2(s.q.x*17.,s.q.y*9.)),rid=sin(f*12.5+g*1.2)*.5+.5;
    if(k>.05){float lip=in1;s.n=bmp(s,b*.010+rid*.003);${ENV}float gd=sm(.80,.98,lip);vec3 F=mix(vec3(.30,.29,.38)*(.4+.8*a),vec3(1.5,.88,.42),gd);s.em=(E+W*.8+.05*gd)*F*(.35+.65*s.x.w);float ht=(1.-sm(.10,.34,f+(b-.5)*.2))*(1.-gd);s.em+=ramp(vec3(.45,.02,.015),vec3(1.4,.20,.04),vec3(2.4,1.,.25),sat(ht*(.6+b)))*ht*(.75+s.f0.y);${LN('cr', 'fb(p*6.)', '.006')}s.em+=vec3(1.5,.20,.045)*cr*.55*(1.-gd);s.a=vec3(.012);s.me=.4;s.ro=.35;}
    else{float c=1.-2.*in1;                                        /* 1 the back of the curl, -1 its inside */
    s.n=bmp(s,b*.008+rid*.0015*fine(s,12.)*(1.-sm(.9,1.,u)));${ENV}
    float side=sin(s.q.y*6.2832);float ht=sm(.22,-.35,c+.65*(1.-sm(.10,.46,u))-.30*sm(.28,.75,u)+(b-.5)*.45);ht*=1.-sm(.86,.95,u)*.85;
    float ln=(1.-sm(.0,.035,f))+sm(.965,1.,f);
    vec3 st=(E+W*1.1)*vec3(.40,.385,.48)*mix(.35,1.15,a)*(.82+.22*rid)*(1.-.60*sm(.45,.97,f));${TOE('st')}
    float bl=sm(.50,.78,fb(vec3(i*3.7,s.q.y*4.,f*.8)+p*1.1));vec3 lv=ramp(vec3(.30,.010,.020),vec3(1.10,.085,.035),vec3(2.6,1.05,.26),sat(bl*.85+.22*b+.12*sm(.4,.85,u)-.12+.25*s.f0.z))*(.55+.6*b)*(1.-.60*sm(.45,.95,f))+E*vec3(.42,.16,.18)*.8;
    s.em=mix(st,lv,ht);s.em=mix(s.em,mix((E*2.+W*.5+.08)*vec3(1.1,.66,.32),vec3(1.6,.45,.09)*(.3+b),ht*.7),ln*.8);{float sm1=exp(-f*9.)+exp(-(1.-f)*16.);float gt=sm(.40,.66,fb(vec3(i*2.3,s.q.y*7.,1.)+p*1.7));s.em+=(vec3(1.9,.20,.035)*sm1*sm1+vec3(.55,.018,.014)*sm1)*gt*(1.-ht)*(.65+.6*s.f0.z)*sm(.02,.12,u);}s.em+=vec3(1.,.2,.05)*s.f0.z*.35*ht;s.a=mix(vec3(.012,.011,.016),vec3(.05,.006,.006),ht);s.me=.4;s.ro=.30;s.ri=mix(.6,.9,ht);}`);
  M(3604, 'the sun in his breast; .1 an ember', `if(fract(s.id)>.05){s.a=vec3(0.);s.ro=1.;s.ri=0.;s.em=vec3(3.,.75,.12)*(.35+.65*sin(s.t*2.+s.p.x*40.+s.p.z*31.)*sin(s.t*2.+s.p.x*40.+s.p.z*31.));return;}float nv=sat(dot(s.n,s.v));float g=fb(s.p*16.+s.t*.4),h=rg(s.p.yz*22.+s.t*.2);s.a=vec3(0.);s.ro=1.;s.ri=0.;s.em=mix(vec3(2.6,.70,.12),vec3(6.,4.,1.7),sat(nv*1.2-.35+g*.5))*(.6+.6*h)*(.4+.75*s.f0.x);`);
  M(3605, 'a glow laid over: the sun\'s halo and its rays', `vec2 q=s.q;float d=length(q);if(fract(s.id)>.05){float c=exp(-d*9.)*.8+exp(-length(q*vec2(.55,3.))*5.)*.35;c*=1.-sm(.65,1.,d);s.a=vec3(0.);s.ro=1.;s.ri=0.;s.em=vec3(3.,.62,.10);s.al=sat(c*s.f0.w)*.85;return;}float an=atan(q.y,q.x);float ray=pow(abs(sin(an*6.+.3*sin(s.t*.7))),18.)*.6+pow(abs(sin(an*2.)),60.)*1.3+.35*vn(vec2(an*9.,s.t*.6));float c=exp(-d*15.)*.70+exp(-d*3.9)*.34+ray*exp(-d*4.0)*.70;c*=1.-sm(.72,1.,d);s.a=vec3(0.);s.ro=1.;s.ri=0.;s.em=mix(vec3(2.6,.55,.09),vec3(5.,3.2,1.3),sat(exp(-d*9.)*1.6));s.al=sat(c*(.45+.6*s.f0.x))*.9;`);
  M(3606, 'the eyes', `float v=abs(s.q.y),u=s.x.y;s.a=vec3(0.);s.ro=.3;s.ri=0.;s.em=mix(vec3(5.,2.6,.9),vec3(2.0,.16,.03),sat(v*1.15+abs(u-.45)*1.1))*(.25+.85*s.f0.w);`);
  M(3607, 'open fire: a rope, a gem, the hollow of an ear; .2 the ground the sun burns in: uv.x out from it', `float k=fract(s.id);vec3 p=s.p;float b=fb(p*7.+vec3(0.,0.,-s.t*.25)),c=1.-sm(0.,.09,abs(fb(p*11.)-.5));if(k>.15){float r=s.q.x,an=s.q.y*6.2832;float ry=vn(vec2(an*7.,1.))*.6+vn(vec2(an*19.,3.))*.4;float h=(1.-r)*(1.-r)*.75+sm(.45,.75,ry)*(1.-r)*1.25+c*.5*(1.-r*.6);s.em=ramp(vec3(.35,.02,.012),vec3(1.8,.32,.05),vec3(4.2,2.2,.7),sat(h*.62))*h*(.35+.7*s.f0.x);s.a=vec3(.02,.004,.004);s.ro=.8;s.ri=0.;}
    else{${ENV}s.a=vec3(.06,.006,.006);s.em=ramp(vec3(.42,.016,.018),vec3(1.4,.16,.035),vec3(2.7,1.1,.26),sat(b*1.15-.18+c*.35))*(.55+.75*b)*(1.+.6*s.f0.y)+E*vec3(.25,.08,.08)*.5;s.ro=.25;s.ri=.5;}`);
  M(3608, 'teeth; .1 the cloven stone of the hoof', `float k=fract(s.id),b=fb(s.p*9.);${ENV}if(k>.05){float c=1.-sm(0.,.06,abs(fb(s.p*7.+3.)-.5));s.a=vec3(.030,.018,.024)*(.5+b);s.n=bmp(s,b*.02);s.em=E*vec3(.22,.18,.24)*(.4+b)+vec3(1.2,.16,.035)*c*.55*s.x.y;s.ro=.6;s.ri=.5;}else{s.a=mix(vec3(.20,.10,.07),vec3(.62,.50,.42),s.x.y);s.em=E*.10;s.ro=.3;}`);
  M(3609, 'the chains', `float b=fb(s.p*12.);s.n=bmp(s,b*.004);${ENV}s.em=E*mix(vec3(.30,.16,.08),vec3(.95,.62,.34),sat(s.x.x*.7+b*.6-.2));s.a=vec3(.05,.025,.012);s.me=.6;s.ro=.35;s.ri=.5;`);
}
