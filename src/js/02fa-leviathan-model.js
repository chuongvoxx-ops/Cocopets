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
  const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], MY = [1, 0, 0, 0, -1, 0, 0, 0, 1], WS = 0.1;
  /* the materials: RZ-MAT's ice side (items carry wear 1) and JORM-MAT; a fraction .2 / .3 picks a variant, never .5 or more */
  const PRL = 1660, PRLU = 1660.2, PRLE = 1660.3, GOLD = 1661, TI = 1662, TIR = 1662.2, TIG = 1662.3, COB = 1663, COBM = 1663.2, IVO = 1670.2;
  const PLAT = 601, DK = 602, DKR = 602.2, DKG = 602.3, CH = 603, EYE = 604, CRY = 606, NUC = 606.2, SHELL = 606.3, FR = 607, FRP = 607.2, RUNE = 608, LIT = 609, MOU = 610, ICE = 611.3;

  /* ================= the hull ================= */
  /* sections along x (the head at +x): half width, half height, centre height; a rounded cap ahead of NOSE */
  const XS = [-9.0, -7.6, -6.2, -4.8, -3.4, -2.0, -0.6, 0.8, 2.2, 3.6, 5.0, 6.3, 7.3];
  const WW = [0.2, 0.33, 0.52, 0.82, 1.14, 1.42, 1.62, 1.74, 1.8, 1.8, 1.76, 1.66, 1.5];
  const HH = [0.4, 0.55, 0.78, 1.06, 1.34, 1.58, 1.76, 1.88, 1.95, 1.94, 1.88, 1.74, 1.55];
  const ZZ = [3.62, 3.52, 3.42, 3.33, 3.26, 3.22, 3.2, 3.2, 3.2, 3.22, 3.26, 3.32, 3.38];
  const NOSE = 7.3, TIP = 9.15, TAILX = -9.0;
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
  /* the dark core of a section, a little past both ends so a bend never opens a hole */
  function core(B, x0, x1) { surfO(B, (u, v) => hp(lerp(x0, x1, u), -PI / 2 + v * TAU), max(4, ceil((x1 - x0) * 5)), 44, () => COB, { e: () => 0.1 }, axisRef); }
  /* a bevelled armour plate on the hull: x0..x1, angles a0..a1, from d0 to d0 + th off the core; its chamfered walls carry edge 1 (trim) */
  function panel(B, x0, x1, a0, a1, m, o) {
    o = o || {}; const d0 = o.d == null ? 0 : o.d, th = o.th || 0.09, bv = o.bv == null ? 0.045 : o.bv, rm = o.rim == null ? PLAT : o.rim;
    const nu = o.nu || max(3, ceil((x1 - x0) * 4)), nv = o.nv || max(2, ceil(abs(a1 - a0) * 4.5));
    const P = (u, v, dd, ins) => { const x = lerp(x0 + ins, x1 - ins, u), r = prof(min(TIP - 0.01, x)), rr = max(0.15, (r.w + r.h) * 0.5), ia = min(abs(a1 - a0) * 0.3, ins / rr) * sign(a1 - a0); return hpd(x, lerp(a0 + ia, a1 - ia, v), dd); };
    const ctr = hpd((x0 + x1) / 2, (a0 + a1) / 2, d0 + th * 0.4);
    surfO(B, (u, v) => P(u, v, d0 + th, bv), nu, nv, () => m, { e: () => 0, a: o.aux }, axisRef);
    const W = (u, v, s) => s <= 0.5 ? lerp3(P(u, v, d0 + th, bv), P(u, v, d0 + th - bv * 0.7, 0), s * 2) : lerp3(P(u, v, d0 + th - bv * 0.7, 0), P(u, v, d0 - 0.025, 0), s * 2 - 1);
    for (const [fu, fv, n] of [[t => t, () => 0, nu], [t => t, () => 1, nu], [() => 0, t => t, nv], [() => 1, t => t, nv]]) surfO(B, (t, s) => W(fu(t), fv(t), s), n, 2, () => rm, { e: () => 1 }, ctr);
  }
  /* the plate bands (degrees about the axis): [a0, a1, material, stagger of the cuts along x] */
  const BANDS = [[70, 110, PRL, 0], [27, 67, PLAT, 0.5], [113, 153, PLAT, 0.5], [-14, 24, PRL, 0.2], [156, 194, PRL, 0.2], [-50, -17, PLAT, 0.65], [197, 230, PLAT, 0.65], [233, 307, PRLU, 0.35]];
  /* a section's plates: each band cut into pieces along x (staggered), gaps between; holes (cut out round the reactors, turbines, windows) */
  function plates(B, x0, x1, holes, matOf) {
    const n = max(1, Math.round((x1 - x0) / 1.7)), gx = 0.07, ga = 1.4 * DEG;
    for (const [d0, d1, m0, off] of BANDS) {
      const a0 = d0 * DEG + ga, a1 = d1 * DEG - ga, cuts = [x0];
      for (let j = 0; j < n; j++) { const c = x0 + (j + off) * (x1 - x0) / n; if (c > x0 + 0.4 && c < x1 - 0.4) cuts.push(c); } cuts.push(x1);
      for (let j = 0; j < cuts.length - 1; j++) { let parts = [[cuts[j] + (j ? gx : 0.01), cuts[j + 1] - (j < cuts.length - 2 ? gx : 0.01)]];
        for (const h of holes || []) if (d0 === h.d0) parts = parts.flatMap(([p0, p1]) => (p1 <= h.x0 || p0 >= h.x1) ? [[p0, p1]] : [[p0, h.x0 - gx], [h.x1 + gx, p1]].filter(q => q[1] - q[0] > 0.25));
        for (const [p0, p1] of parts) if (p1 - p0 > 0.2) panel(B, p0, p1, a0, a1, matOf ? matOf(m0, d0, p0, p1) : m0, { rim: m0 === PLAT ? PLAT : m0 === PRLU ? TI : PLAT }); }
    }
  }
  /* the spine: titanium vertebrae on the back with crystal fins swept back, tallest over the fore body */
  function spine(B, x0, x1, k) {
    for (let x = x0 + 0.3; x < x1 - 0.15; x += 0.62) {
      const p = hpd(x, PI / 2, 0.08), ht = (0.18 + 0.42 * sstep(-7.5, -1.5, x) * (1 - sstep(3.2, 4.6, x))) * (k >= 2 ? 1.12 : 1);
      B.box(add(p, [0, 0, 0.05]), [0.2, 0.13, 0.07], 0.03, TI);
      B.box(add(p, [0.17, 0, 0.03]), [0.05, 0.16, 0.05], 0.02, GOLD);
      B.crystal(add(p, [0.06, 0, 0.08]), add(p, [-0.38 - ht * 0.4, 0, 0.1 + ht]), 0.11, CRY, { n: 4, thin: 0.32, up: [0, 1, 0], belly: 0.25, seed: x * 3.1 });
    }
  }
  /* a conduit of cyan light along the hull at angle a (aux runs along it: the material's pulses) */
  function conduit(B, x0, x1, a, d, r) { const pts = []; for (let x = x0; x <= x1 + 1e-6; x += 0.22) pts.push(hpd(min(x, x1), a, d)); if (pts.length > 1) sweep(B, pts, () => r, CH, 6, 0.15); }
  /* a frame with z along n at o, x as near xh as it can be */
  function onFrame(B, o, n, xh, f) { const z = norm(n); let x = sub(xh || [1, 0, 0], mul(z, dot(z, xh || [1, 0, 0]))); if (len(x) < 1e-4) x = [0, 0, 1]; x = norm(x); const y = cross(z, x); B.push(x, y, z, o); f(B); B.pop(); }
  /* a crystal fin or blade: spars, a platinum frame, crystal panels (edge across, aux along), icicles on the trailing edge.
     Span along sg*y; o: C0 / C1 root and tip chords, span, sweep (tip back), th, curl (tip lift), ns spars */
  function fin(B, o, sg) {
    const C0 = o.C0, C1 = o.C1, S = o.span, sw = o.sweep, th = o.th || 0.07, cu = o.curl || 0, nsp = o.ns || 3, nt = o.nt || 12;
    const LE = t => [lerp(C0 * 0.35, sw + C1 * 0.35, t) + 0.15 * sin(t * PI) * C0, sg * t * S, cu * t * t];
    const TE = t => [lerp(-C0 * 0.65, sw - C1 * 0.65, t) + (o.notch ? -o.notch * sin(t * PI * 0.9) : 0), sg * t * S, cu * t * t - 0.05 * t];
    const at = (t, f) => lerp3(LE(t), TE(t), f), mid = at(0.5, 0.5);
    for (const zs of [1, -1]) surfO(B, (u, v) => add(at(u, v), [0, 0, zs * th * 0.5 * (1 - 0.6 * u) * (1 - 0.7 * abs(v * 2 - 1))]), nt, 6, () => FRP, { e: (u, v) => v, a: u => u }, add(mid, [0, 0, -zs]));
    const lp = [], tp = []; for (let i = 0; i <= nt; i++) { const t = i / nt; lp.push(LE(t)); tp.push(TE(t)); }
    sweep(B, lp, u => th * (1.4 - 0.8 * u) + 0.02, FR, 7, 0.6); sweep(B, tp, u => th * 0.45 * (1 - 0.5 * u) + 0.012, FR, 5, 0.6);
    for (let j = 1; j <= nsp; j++) { const f = j / (nsp + 1), sp = []; for (let i = 0; i <= nt - 1; i++) sp.push(add(at(i / nt, f), [0, 0, th * 0.45])); sweep(B, sp, u => 0.055 * (1 - 0.65 * u) + 0.015, PLAT, 6, 0.5); }
    const tipP = add(LE(1), mul(sub(TE(1), LE(1)), 0.4)); B.crystal(sub(tipP, [0.15, 0, 0]), add(tipP, [-0.1, sg * 0.75, 0.05]), 0.12, CRY, { n: 5, thin: 0.35, up: [0, 0, 1], seed: S });
    for (let i = 1; i < nt; i++) { const t = i / nt; if (hash(i * 3.3 + S) < 0.2) continue; const p = TE(t), L = (0.28 + 0.22 * hash(i * 7.1 + S)) * (1 - 0.4 * t) * (o.ice || 1);
      B.crystal(p, add(p, [-L * 0.85, sg * L * 0.12, -L * 0.42]), 0.045 + 0.02 * (1 - t), ICE, { n: 4, seed: i + S }); }
  }
  /* a snowflake: six crystal arms in the frame's x-y plane, each with two little side shards */
  function flake(B, r) {
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, d = [cos(a), sin(a), 0], s0 = mul(d, r * 0.12);
      B.crystal(s0, mul(d, r), r * 0.12, CRY, { n: 4, thin: 0.4, up: [0, 0, 1], belly: 0.2, seed: i });
      for (const sd of [-1, 1]) { const b = mul(d, r * 0.55), e = add(b, mul([cos(a + sd * 0.9), sin(a + sd * 0.9), 0], r * 0.36)); B.crystal(b, e, r * 0.07, CRY, { n: 3, thin: 0.5, up: [0, 0, 1], seed: i * 2 + sd }); } }
    B.ell([0, 0, 0], [r * 0.16, r * 0.16, r * 0.08], NUC, { seg: 10, rings: 4 });
  }

  /* ================= the parts' places (model units: x forward, y its right flank toward the viewer, z up; it floats over z 0) ================= */
  const PV = { head: 4.7, mid: -0.6, rear: -4.0, ped: -7.0, fluke: TAILX };
  const pivot = x => [x, 0, prof(x).zc];
  const HP = pivot(PV.head), JAW = [5.05, 0, prof(5.05).zc - 0.32], MOUTH_A = -26 * DEG;
  const REAC = { x: 1.7, a: 4 * DEG }, TURB = { x: -1.8, a: -33 * DEG }, WIN = { x0: -3.6, x1: -1.0 };
  const FINR = { x: 2.6, a: -44 * DEG };
  const ORA = (() => { const p = hpd(1.25, PI / 2, 0.12); return [p[0], 0, p[2] + 0.08]; })();
  const EYEA = 21 * DEG, EYEX = 6.35;

  /* ================= the meshes ================= */
  let D = null;
  function* gen() {
    const M = {}, mk = f => { const B = GLM.builder(1); f(B); return B.done(); }, rel = (o, f) => B0 => { B0.at(mul(o, -1)); f(B0); B0.pop(); };
    /* the head (relative to its pivot): the upper skull over the mouth line, plates, a palate, the baleen, eyes, brow crystals */
    M.head = mk(rel(HP, B => {
      const x0 = PV.head - 0.25, aL = MOUTH_A, aR = PI - MOUTH_A;
      surfO(B, (u, v) => hp(lerp(x0, TIP, u), lerp(aL, aR, v)), 26, 30, () => COB, { e: () => 0.1 }, axisRef);
      // plates: a pearl brow over the crown, silver cheeks, pearl jowls down to the mouth line, a pearl snout cap
      panel(B, 5.0, 9.08, 66 * DEG, 114 * DEG, PRLE, { nu: 18, nv: 6, rim: GOLD });
      for (const sd of [1, -1]) { const A = a => (sd > 0 ? a : 180 - a) * DEG;
        panel(B, 4.95, 6.6, A(32), A(63), PLAT, { nu: 6 }); panel(B, 6.7, 9.0, A(30), A(63), PLAT, { nu: 9 });
        panel(B, 4.95, 5.85, A(-22), A(28), PRL, { nu: 4 }); panel(B, 6.85, 9.0, A(-22), A(26), PRL, { nu: 9 });
        panel(B, 5.95, 6.75, A(-22), A(12), PRL, { nu: 3 }); panel(B, 5.95, 6.75, A(29), A(29.5), PRL, { nu: 1 });
        // the eye: a lit socket, the lens, a silver brow ridge, a sensor ring
        const ep = hpd(EYEX, A(EYEA * 180 / PI), 0.0), en = hn(EYEX, A(EYEA * 180 / PI));
        onFrame(B, ep, en, [1, 0, 0], B2 => { latheZ(B2, [[-0.12, 0, DKG], [-0.1, 0.22, DKG], [0.02, 0.3, DK, 1], [0.08, 0.34, TI, 1], [0.04, 0.4, TI, 1]], DKG, 22);
          B2.ell([0, 0, 0], [0.19, 0.19, 0.14], EYE, { seg: 18, rings: 8 }); B2.torZ([0, 0, 0.05], 0.27, 0.025, TI, { seg: 22, rseg: 4 });
          B2.crystal([0.05, 0.36, 0.05], [-0.55, 0.42, 0.16], 0.07, PLAT, { n: 4, thin: 0.4, up: [0, 0, 1] }); });
        // the upper jaw's rim (a titanium gum line) and the baleen hanging from it: an outer row of long icicles, an inner row of short ones
        const gum = []; for (let x = 5.0; x <= 8.9; x += 0.15) gum.push(hpd(x, sd > 0 ? aL : aR, 0.03)); sweep(B, gum, u => 0.055 * (1 - 0.5 * u * u), TI, 6, 0.5);
        for (let x = 5.25; x < 8.75; x += 0.13) { const g = hpd(x, sd > 0 ? aL + 0.04 : aR - 0.04, -0.04), inw = [0, -sd * 0.12, 0], L = (0.62 - 0.32 * sstep(7.2, 8.8, x)) * (0.85 + 0.3 * hash(x * 9.1 + sd));
          B.crystal(add(g, inw), add(g, add(inw, [-0.08, -sd * 0.1, -L])), 0.038, ICE, { n: 4, seed: x * 5 + sd });
          if (hash(x * 4.7 + sd * 2) > 0.35) { const g2 = add(g, [0, -sd * 0.3, 0.05]); B.crystal(g2, add(g2, [-0.05, -sd * 0.08, -L * 0.55]), 0.03, ICE, { n: 4, seed: x * 3 + sd }); } }
        // brow crystal shards swept back over the eye
        for (let i = 0; i < 3; i++) { const p = hpd(6.4 + i * 0.55, A(64 - i * 2), 0.1); B.crystal(p, add(p, [-0.6 - i * 0.1, sd * 0.25, 0.32 - i * 0.05]), 0.1, CRY, { n: 5, thin: 0.5, up: [0, sd, 0], seed: i * 4 + sd }); }
      }
      // the crest: a row of crystal shards down the brow's middle, the crown of the head
      for (let i = 0; i < 4; i++) { const x = 7.7 - i * 0.62, p = hpd(x, PI / 2, 0.12); B.crystal(add(p, [0.05, 0, -0.02]), add(p, [-0.5, 0, 0.3 + 0.08 * i]), 0.12, CRY, { n: 5, thin: 0.35, up: [0, 1, 0], seed: i }); }
      // the palate (the roof of the mouth: the lit throat), vaulted between the two mouth lines
      surfO(B, (u, v) => { const x = lerp(5.0, 8.95, u), pL = hp(x, aL), pR = hp(x, aR); return add(lerp3(pL, pR, v), [0, 0, 0.42 * sin(v * PI) * (1 - 0.7 * u * u)]); }, 18, 10, () => MOU, { e: () => 0 }, p => add(p, [0, 0, -2]));
      // the back of the mouth: a throat wall
      surfO(B, (u, v) => { const pL = hp(5.0, aL), pR = hp(5.0, aR), top = add(lerp3(pL, pR, u), [0, 0, 0.42 * sin(u * PI)]); return lerp3(top, add(lerp3(pL, pR, u), [0, 0, -0.75 * sin(u * PI) - 0.1]), v); }, 10, 3, () => MOU, { e: () => 0 }, [7, 0, HP[2]]);
    })); yield;
    /* the lower jaw (relative to its hinge): the U of the chin, throat pleats, a rim, lower icicle teeth, the mouth's floor */
    M.jaw = mk(rel(JAW, B => {
      const aL = MOUTH_A - 0.03, aR = PI - MOUTH_A + 0.03, a0 = aR, a1 = aL + TAU;   // (round under the chin: from the left mouth line through the bottom to the right)
      const jp = (x, a, d) => { const p = hpd(x, a, d), u = sstep(4.95, 5.6, x); return [p[0], p[1] * (0.96 + 0.04 * u), p[2] - 0.04]; };
      surfO(B, (u, v) => jp(lerp(4.85, TIP - 0.05, u), lerp(a0, a1, v), 0.035), 22, 16, () => COB, { e: () => 0.1 }, axisRef);
      // throat pleats: long ribbed strips along the jaw's underside
      for (let i = 0; i < 9; i++) { const b0 = 236 + i * 7.6, b1 = b0 + 6.2; panel(B, 5.0, 8.75 - abs(i - 4) * 0.22, b0 * DEG, b1 * DEG, TIR, { d: 0.035, th: 0.07, rim: TI, nu: 12, nv: 2 }); }
      for (const sd of [1, -1]) { const A = a => (sd > 0 ? a : 180 - a) * DEG;
        panel(B, 5.0, 8.7, A(-60), A(-30), PLAT, { d: 0.035, nu: 10, rim: PLAT });
        const rim = []; for (let x = 4.95; x <= 8.95; x += 0.15) rim.push(jp(x, sd > 0 ? aL : aR, 0.07)); sweep(B, rim, u => 0.06 * (1 - 0.5 * u * u), TI, 6, 0.5);
        for (let x = 6.1; x < 8.75; x += 0.32) { const g = jp(x, sd > 0 ? aL : aR, 0.03); B.crystal(add(g, [0, -sd * 0.08, 0]), add(g, [0.04, -sd * 0.14, 0.24 + 0.08 * hash(x * 3 + sd)]), 0.04, ICE, { n: 4, seed: x + sd }); }
      }
      surfO(B, (u, v) => { const x = lerp(5.0, 8.9, u), pL = jp(x, aL, 0), pR = jp(x, aR, 0); return add(lerp3(pL, pR, v), [0, 0, -0.32 * sin(v * PI) * (1 - u * u)]); }, 16, 8, () => MOU, { e: () => 0 }, p => add(p, [0, 0, 2]));
    })); yield;
    /* the fore body (absolute): the core, plates (cut round the reactors), the spine, conduits, the dorsal cradle, the pectoral mounts */
    M.fore = mk(B => {
      core(B, PV.mid - 0.3, PV.head + 0.3);
      const holes = [{ d0: -14, x0: REAC.x - 1.25, x1: REAC.x + 1.25 }, { d0: 156, x0: REAC.x - 1.25, x1: REAC.x + 1.25 }];
      plates(B, PV.mid + 0.02, PV.head - 0.02, holes, (m, d0) => (d0 === 70 ? PRLE : m));
      spine(B, PV.mid, PV.head, 3);
      for (const a of [25.5, 154.5, -15.5, 195.5]) conduit(B, PV.mid + 0.05, PV.head - 0.05, a * DEG, 0.05, 0.035);
      for (const sd of [1, -1]) { const A = a => (sd > 0 ? a : 180 - a) * DEG;
        // the reactor's seat: a raised titanium collar round the hole, struts out to the plates
        const rp = hpd(REAC.x, A(REAC.a / DEG), 0.0); onFrame(B, rp, hn(REAC.x, A(REAC.a / DEG)), [1, 0, 0], B2 => { bring(B2, 1.18, 0.1, 0.06, 0.02, TI, 40);
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; B2.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a) * 1.32, sin(a) * 1.32, 0.02]); B2.box([0, 0, 0], [0.14, 0.05, 0.05], 0.02, i % 2 ? GOLD : TI); B2.pop(); } });
        // the fin's mount: a titanium housing and two pistons
        const fp = hpd(FINR.x, A(FINR.a / DEG), 0.0); onFrame(B, fp, hn(FINR.x, A(FINR.a / DEG)), [1, 0, 0], B2 => { bring(B2, 0.42, 0.1, 0.1, 0.03, TI, 26); B2.ell([0, 0, 0], [0.36, 0.36, 0.2], COBM, { seg: 18, rings: 6, th1: PI / 2 }); });
        for (const dx of [-0.55, 0.45]) { const a0p = hpd(FINR.x + dx, A(FINR.a / DEG + 14), 0.05), a1p = hpd(FINR.x + dx * 0.4, A(FINR.a / DEG - 4), 0.18); B.tube(a0p, lerp3(a0p, a1p, 0.55), 0.06, 0.06, COB, { seg: 8 }); B.tube(lerp3(a0p, a1p, 0.45), a1p, 0.035, 0.035, TI, { seg: 8 }); }
        // the jaw's hinge housing and its piston's anchor
        const jh = hpd(PV.head - 0.1, A(-26), 0.06); B.ell(jh, [0.3, 0.12, 0.26], TI, { seg: 14, rings: 6 }); B.ell(add(jh, [0, sd * 0.08, 0]), [0.14, 0.08, 0.14], DKG, { seg: 12, rings: 4 });
      }
      // the dorsal cradle: a saddle of titanium and gold, a gold arch behind the oracle, flanking crystal spines
      latheZ(B, [[-0.34, 1.05, COB], [-0.18, 0.98, TI, 1], [-0.05, 0.82, TI, 1], [0.05, 0.7, GOLD, 1], [0.12, 0.56, GOLD, 1], [0.2, 0.42, TI], [0.22, 0.2, TI]], TI, 32, sub(ORA, [0, 0, 0.12]));
      B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], add(ORA, [-0.7, 0, 1.15])); bring(B, 1.75, 0.09, 0.09, 0.03, GOLD, 56, -0.3, PI + 0.3); bring(B, 1.56, 0.04, 0.07, 0.014, RUNE, 48, -0.15, PI + 0.15); B.pop();
      for (const sd of [1, -1]) { B.crystal(add(ORA, [-0.6, sd * 0.9, -0.05]), add(ORA, [-1.7, sd * 1.6, 2.3]), 0.16, CRY, { n: 5, thin: 0.4, up: [0, sd, 0], seed: sd });
        B.crystal(add(ORA, [-0.25, sd * 0.75, -0.05]), add(ORA, [-0.8, sd * 1.25, 1.3]), 0.11, CRY, { n: 5, thin: 0.4, up: [0, sd, 0], seed: sd * 3 }); }
    }); yield;
    /* the mid body (relative to its pivot): plates cut round the turbines and the windows, the machinery under the windows, ribs over them */
    M.mid = mk(rel(pivot(PV.mid), B => {
      core(B, PV.rear - 0.3, PV.mid + 0.3);
      const holes = [{ d0: -50, x0: TURB.x - 0.75, x1: TURB.x + 0.75 }, { d0: 197, x0: TURB.x - 0.75, x1: TURB.x + 0.75 }, { d0: 27, x0: WIN.x0, x1: WIN.x1 }, { d0: 113, x0: WIN.x0, x1: WIN.x1 }];
      plates(B, PV.rear + 0.02, PV.mid - 0.02, holes); spine(B, PV.rear, PV.mid, 3);
      for (const a of [25.5, 154.5, -15.5, 195.5]) conduit(B, PV.rear + 0.05, PV.mid - 0.05, a * DEG, 0.05, 0.035);
      for (const sd of [1, -1]) { const A = a => (sd > 0 ? a : 180 - a) * DEG;
        // under the window: ribbed machinery, three gears, two pistons, a line of light
        panel(B, WIN.x0, WIN.x1, A(29), A(65), DKR, { d: -0.01, th: 0.03, rim: COB, nu: 10 });
        for (let i = 0; i < 3; i++) { const x = -3.1 + i * 0.8, p = hpd(x, A(47), 0.03); onFrame(B, p, hn(x, A(47)), [1, 0, 0], B2 => { bring(B2, 0.26, 0.05, 0.04, 0.015, TI, 20); for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; B2.box([cos(a) * 0.33, sin(a) * 0.33, 0], [0.05, 0.03, 0.035], 0.01, TI); } B2.ell([0, 0, 0], [0.1, 0.1, 0.05], DKG, { seg: 10, rings: 3 }); }); }
        for (const aa of [36, 58]) { const a0p = hpd(WIN.x0 + 0.15, A(aa), 0.05), a1p = hpd(WIN.x1 - 0.15, A(aa), 0.05); B.tube(a0p, lerp3(a0p, a1p, 0.5), 0.05, 0.05, COB, { seg: 8 }); B.tube(lerp3(a0p, a1p, 0.4), a1p, 0.03, 0.03, TI, { seg: 8 }); }
        conduit(B, WIN.x0 + 0.1, WIN.x1 - 0.1, A(47) + sd * 0.07, 0.04, 0.025);
        // the window's frame and the ribs over it
        const fr = []; for (let i = 0; i <= 24; i++) { const u = i / 24, per = u * 4; let x, a; if (per < 1) { x = lerp(WIN.x0, WIN.x1, per); a = A(28); } else if (per < 2) { x = WIN.x1; a = lerp(A(28), A(66), per - 1); } else if (per < 3) { x = lerp(WIN.x1, WIN.x0, per - 2); a = A(66); } else { x = WIN.x0; a = lerp(A(66), A(28), per - 3); } fr.push(hpd(x, a, 0.1)); }
        sweep(B, fr, () => 0.045, PLAT, 6, 0.6);
        for (let i = 0; i < 3; i++) { const x = -3.05 + i * 0.85, rb = []; for (let j = 0; j <= 10; j++) rb.push(hpd(x - j * 0.012, A(lerp(20, 74, j / 10)), 0.15)); sweep(B, rb, u => 0.055 * (1 - 0.3 * abs(u * 2 - 1)), PLAT, 7, 0.5); }
        // the turbine's recess: a lit dish, a titanium ring, louvres round it
        const tp = hpd(TURB.x, A(TURB.a / DEG), -0.05); onFrame(B, tp, hn(TURB.x, A(TURB.a / DEG)), [1, 0, 0], B2 => { latheZ(B2, [[-0.22, 0, DKG], [-0.2, 0.5, DKG], [0.06, 0.6, DK, 1], [0.14, 0.66, TI, 1], [0.12, 0.78, TI, 1], [0.02, 0.84, COB]], DKG, 30);
          for (let j = 0; j < 12; j++) { const a = j / 12 * TAU; B2.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a) * 0.9, sin(a) * 0.9, 0.06]); B2.box([0, 0, 0], [0.09, 0.035, 0.03], 0.012, PLAT); B2.pop(); } });
      }
    })); yield;
    /* the rear body, the peduncle */
    M.rear = mk(rel(pivot(PV.rear), B => { core(B, PV.ped - 0.3, PV.rear + 0.3); plates(B, PV.ped + 0.02, PV.rear - 0.02, []); spine(B, PV.ped, PV.rear, 3); for (const a of [25.5, 154.5, -15.5, 195.5]) conduit(B, PV.ped + 0.05, PV.rear - 0.05, a * DEG, 0.05, 0.032); })); yield;
    M.ped = mk(rel(pivot(PV.ped), B => { core(B, TAILX - 0.25, PV.ped + 0.3); plates(B, TAILX + 0.15, PV.ped - 0.02, []); spine(B, TAILX + 0.1, PV.ped, 3); for (const a of [25.5, 154.5]) conduit(B, TAILX + 0.2, PV.ped - 0.05, a * DEG, 0.05, 0.028);
      // keels: a vertical crystal keel above and below the peduncle
      for (const zs of [1, -1]) { const p0 = hpd(-8.6, zs > 0 ? PI / 2 : -PI / 2, 0.05); B.crystal(add(p0, [0.9, 0, 0]), add(p0, [-0.4, 0, zs * 0.55]), 0.12, CRY, { n: 4, thin: 0.3, up: [0, 1, 0], seed: zs }); } })); yield;
    /* the flukes (relative to their pivot): a pearl hub and two horizontal crystal blades */
    M.fluke = mk(rel(pivot(TAILX), B => { const c = pivot(TAILX);
      B.ell(add(c, [-0.15, 0, 0]), [0.75, 0.42, 0.34], PRL, { seg: 20, rings: 10 }); B.ell(add(c, [0.25, 0, 0]), [0.38, 0.36, 0.3], COB, { seg: 16, rings: 8 });
      B.torX(add(c, [0.32, 0, 0]), 0.33, 0.045, GOLD, { seg: 20, rseg: 4 });
      for (const sg of [1, -1]) { B.at(add(c, [-0.2, sg * 0.2, 0])); fin(B, { C0: 1.5, C1: 0.65, span: 3.5, sweep: -1.9, th: 0.12, curl: 0.25, ns: 3, nt: 14, notch: 0.25, ice: 1.1 }, sg); B.pop(); }
    })); yield;
    /* a pectoral fin (the right one; its root at the origin, span along +y) */
    M.fin = mk(B => { B.ell([0, 0, 0], [0.34, 0.3, 0.26], TI, { seg: 16, rings: 8 }); B.ell([0.05, 0.12, 0], [0.22, 0.2, 0.18], DKG, { seg: 12, rings: 6 }); fin(B, { C0: 1.55, C1: 0.45, span: 3.1, sweep: -1.5, th: 0.1, curl: -0.15, ns: 3, nt: 12 }, 1); }); yield;
    /* the Glacial Reactor (its axis +z, outward): the housing, and apart the ice heart and its clear dome */
    M.reac = mk(B => { bring(B, 1.0, 0.12, 0.12, 0.035, GOLD, 48); B.at([0, 0, -0.04]); bring(B, 0.83, 0.07, 0.1, 0.02, RUNE, 44); B.pop(); B.at([0, 0, -0.14]); bring(B, 0.68, 0.06, 0.1, 0.02, TI, 40); B.pop();
      latheZ(B, [[-0.36, 0, DKG], [-0.34, 0.6, DKG], [-0.2, 0.7, COB], [-0.02, 0.9, COB]], DKG, 40);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a) * 0.76, sin(a) * 0.76, 0.1]); B.box([0, 0, 0], [0.08, 0.05, 0.12], 0.02, PLAT); B.pop(); }
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4, pts = []; for (let j = 0; j <= 10; j++) { const u = j / 10, ph = u * PI; pts.push([cos(a) * 0.78 * cos(ph * 0.5), sin(a) * 0.78 * cos(ph * 0.5), 0.12 + 0.5 * sin(ph * 0.5)]); } sweep(B, pts, () => 0.03, TI, 5, 0.5); }
    }); yield;
    M.heart = mk(B => gem(B, 0.42, NUC, 1, 0.3)); M.core2 = mk(B => B.ell([0, 0, 0], [0.18, 0.18, 0.18], LIT, { seg: 12, rings: 6 }));
    M.dome = mk(B => B.ell([0, 0, 0], [0.74, 0.74, 0.5], SHELL, { th1: PI / 2, seg: 30, rings: 7 }));
    /* the turbine's impeller (spins about +z) */
    M.imp = mk(B => { latheZ(B, [[-0.05, 0.16, TI], [0.1, 0.14, TI, 1], [0.2, 0.05, PLAT], [0.22, 0, PLAT]], TI, 14);
      for (let j = 0; j < 9; j++) { const a = j / 9 * TAU; B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [0, 0, 0.04]); B.push([1, 0, 0], [0, cos(0.6), sin(0.6)], [0, -sin(0.6), cos(0.6)], [0.33, 0, 0]); B.box([0, 0, 0], [0.18, 0.06, 0.012], 0.008, PLAT); B.pop(); B.pop(); } }); yield;
    /* the crystal windows (see-through), one each side of the mid body (relative to its pivot) */
    M.win = mk(rel(pivot(PV.mid), B => { for (const sd of [1, -1]) { const A = a => (sd > 0 ? a : 180 - a) * DEG; surfO(B, (u, v) => hpd(lerp(WIN.x0 + 0.02, WIN.x1 - 0.02, u), lerp(A(28.5), A(65.5), v), 0.11), 10, 5, () => SHELL, { e: (u, v) => max(sstep(0.9, 1, abs(u * 2 - 1)), sstep(0.85, 1, abs(v * 2 - 1))) }, axisRef); } })); yield;
    /* the jaw's piston (a unit along +x: a sleeve and a rod), posed between its anchors each frame */
    M.piston = mk(B => { B.tube([0, 0, 0], [0.55, 0, 0], 0.075, 0.075, COB, { seg: 10, cap0: 'flat', cap1: 'flat' }); B.tube([0.5, 0, 0], [1, 0, 0], 0.045, 0.045, TI, { seg: 10, cap1: 'flat' }); B.torX([0.55, 0, 0], 0.075, 0.018, GOLD, { seg: 12, rseg: 4 }); }); yield;
    /* ---- the Glacial Oracle (relative to its waist at ORA) ---- */
    M.oTorso = mk(B => { latheZ(B, [[-0.32, 0.5, COB], [-0.18, 0.42, TI, 1], [-0.05, 0.27, PRL], [0.25, 0.2, PRL], [0.6, 0.24, PRL], [0.9, 0.3, PRL], [1.1, 0.27, PRL], [1.22, 0.2, PRL, 1], [1.3, 0.11, GOLD, 1], [1.42, 0.08, PRL], [1.5, 0.07, PRL]], PRL, 22);
      B.ell([0.17, 0, 0.92], [0.12, 0.22, 0.26], PLAT, { seg: 16, rings: 8, ph0: -PI / 2, ph1: PI / 2 }); B.at([0.29, 0, 0.98]); gem(B, 0.085, NUC, 1, 0.2); B.pop();
      for (const sd of [1, -1]) { B.ell([0, sd * 0.3, 1.14], [0.15, 0.13, 0.11], PLAT, { seg: 14, rings: 7 }); B.crystal([0, sd * 0.32, 1.2], [-0.12, sd * 0.55, 1.5], 0.05, CRY, { n: 4, thin: 0.5, up: [1, 0, 0], seed: sd }); }
      B.torZ([0, 0, 0.12], 0.23, 0.03, GOLD, { seg: 20, rseg: 4 }); B.torZ([0, 0, 1.28], 0.17, 0.025, GOLD, { seg: 18, rseg: 4 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, p0 = [cos(a) * 0.3, sin(a) * 0.3, -0.05], p1 = [cos(a) * 0.62, sin(a) * 0.62, -0.42]; sweep(B, [p0, lerp3(p0, p1, 0.5), p1].map((p, j) => add(p, [0, 0, j === 1 ? 0.05 : 0])), u => 0.035 * (1 - 0.4 * u), CH, 5, 0.2); }
    });
    M.oHead = mk(B => { B.ell([0, 0, 0], [0.19, 0.16, 0.23], PRL, { seg: 18, rings: 10 }); B.ell([0.035, 0, -0.01], [0.17, 0.155, 0.215], IVO, { seg: 18, rings: 10, ph0: -PI / 2, ph1: PI / 2 });
      B.torX([0.02, 0, 0.02], 0.17, 0.012, GOLD, { seg: 20, rseg: 3 });
      for (let i = -3; i <= 3; i++) { const a = i * 0.32, h = 0.42 - abs(i) * 0.07; B.crystal([0.02 + 0.02 * cos(a), sin(a) * 0.14, 0.16], [-0.04, sin(a) * (0.22 + h * 0.3), 0.18 + h], 0.035 + 0.012 * (3 - abs(i)) / 3, CRY, { n: 5, thin: 0.6, up: [1, 0, 0], seed: i + 5 }); }
    });
    M.oUp = mk(B => { B.tube([0, 0, 0], [0, 0, -0.62], 0.06, 0.045, PRL, { seg: 10, cap0: 'round', cap1: 'round' }); B.torZ([0, 0, -0.3], 0.058, 0.012, GOLD, { seg: 12, rseg: 3 }); });
    M.oFore = mk(B => { B.tube([0, 0, 0], [0, 0, -0.56], 0.044, 0.032, PRL, { seg: 10, cap0: 'round', cap1: false }); B.tube([0, 0, -0.18], [0, 0, -0.44], 0.05, 0.04, PLAT, { seg: 10 }); });
    M.oHand = mk(B => { B.ell([0, 0, -0.06], [0.05, 0.035, 0.07], PRL, { seg: 10, rings: 5 }); for (let i = 0; i < 4; i++) B.crystal([0.02 - i * 0.012, (i - 1.5) * 0.022, -0.1], [0.05 - i * 0.02, (i - 1.5) * 0.04, -0.27 + abs(i - 1.5) * 0.03], 0.012, CRY, { n: 4, seed: i }); });
    M.halo = [1, 2].map(kk => mk(B => { bring(B, 0.62, 0.035, 0.03, 0.01, GOLD, 48); bring(B, 0.5, 0.018, 0.02, 0.006, RUNE, 40);
      const nf = kk === 2 ? 6 : 0; for (let i = 0; i < nf; i++) { const a = i / nf * TAU; B.at([cos(a) * 0.62, sin(a) * 0.62, 0]); flake(B, 0.17); B.pop(); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.26; B.crystal([cos(a) * 0.66, sin(a) * 0.66, 0], [cos(a) * 0.86, sin(a) * 0.86, 0], 0.025, CRY, { n: 4, thin: 0.5, seed: i }); } }));
    M.hair = mk(B => { B.tube([0, 0, 0], [1, 0, 0], 0.045, 0.035, CH, { seg: 6 }); B.ell([0, 0, 0], [0.05, 0.05, 0.05], TI, { seg: 8, rings: 4 }); });
    M.hairTip = mk(B => B.crystal([0, 0, 0], [1, 0, 0], 0.05, CRY, { n: 4 }));
    M.ribbon = mk(B => B.surf((u, v) => [u, (v - 0.5) * 0.24 * (1 - 0.7 * u), 0.06 * sin(u * 9)], 24, 1, () => LIT, { e: (u, v) => abs(v - 0.5) * 2, a: u => u }));
    M.flake = mk(B => flake(B, 1));
    /* (v549 LV) a pillar of ice for Permafrost Prison and Exodus: a tall crystal with shards round its foot, standing on its base (+z up) */
    M.pillar = mk(B => { B.crystal([0, 0, -0.1], [0.05, 0.02, 2.7], 0.34, CRY, { n: 6, thin: 0.22, belly: 0.25, seed: 1 }); B.crystal([0, 0, 0.1], [0, 0, 1.9], 0.15, NUC, { n: 5, thin: 0.3, seed: 2 });
      for (let i = 0; i < 5; i++) { const an = i / 5 * TAU + 0.4, r0 = 0.28, l = 0.8 + 0.5 * ((i * 37) % 5) / 5; B.crystal([cos(an) * r0, sin(an) * r0, -0.1], [cos(an) * (r0 + l * 0.55), sin(an) * (r0 + l * 0.55), l * 1.1], 0.14 + 0.03 * (i % 2), CRY, { n: 5, thin: 0.25, seed: 3 + i }); }
      for (let i = 0; i < 4; i++) { const an = i / 4 * TAU + 1.1; B.crystal([cos(an) * 0.42, sin(an) * 0.42, -0.1], [cos(an) * 0.95, sin(an) * 0.95, 0.32], 0.1, ICE, { n: 4, seed: 9 + i }); } });
    const bsph = m => { let cx = 0, cy = 0, cz = 0; const n = m.nv; for (let i = 0; i < n; i++) { cx += m.pos[i * 3]; cy += m.pos[i * 3 + 1]; cz += m.pos[i * 3 + 2]; } cx /= n; cy /= n; cz /= n; let r = 0; for (let i = 0; i < n; i++) r = max(r, hypot(m.pos[i * 3] - cx, m.pos[i * 3 + 1] - cy, m.pos[i * 3 + 2] - cz)); m.bs = [cx, cy, cz, r]; };
    for (const k in M) { const v = M[k]; if (Array.isArray(v)) v.forEach(bsph); else bsph(v); }
    D.M = M; D.nv = 0; D.ntri = 0; eachMesh(m => { D.nv += m.nv; D.ntri += m.ntri; }); D.ready = true; D.msBuilt = nowMs();
  }
  function data() { return D || (D = { ready: false, up: false, it: null, ms: 0 }); }
  function step(ms) { const d = data(); if (d.ready) return true; if (typeof GLM === 'undefined') return false; d.it = d.it || gen(); const t0 = nowMs(), until = t0 + ms; while (!d.ready && nowMs() < until) d.it.next(); d.ms += nowMs() - t0; return d.ready; }
  function eachMesh(f) { const M = D && D.M; if (!M) return; for (const k in M) { const v = M[k]; if (Array.isArray(v)) v.forEach(f); else f(v); } }

  /* ================= the GPU's state ================= */
  let NOGL = false, FAIL = 0, RETRY = 0, LASTF = 0;
  const fail = e => { const t = nowMs(); if (t - LASTF > 20000) FAIL = 0; LASTF = t; if (++FAIL >= 3) NOGL = true; else RETRY = t + 1500; try { console.warn('Leviathan GL: ' + String(e && e.message || e)); } catch (e2) {} };
  const flag = k => { try { return typeof window !== 'undefined' ? window[k] : null; } catch (e) { return null; } };
  function usable() {
    if (NOGL || (RETRY && nowMs() < RETRY) || flag('__LV_GL') === 0 || typeof GLM === 'undefined' || !GLM.ok() || typeof RAZIEL_GL === 'undefined') return false;
    if (GLM.soft && !(flag('__LV_GL') === 1 || flag('__NG_GL') === 1)) return false;
    return true;
  }
  let IDLE = 0;
  function warm() {
    if (!usable()) return false; const d = data(); if (d.up || IDLE) return true; IDLE = 1;
    const go = () => { const run = ms => { try { if (!step(ms)) return go(); if (!d.up) upload(); } catch (e) { fail(e); } IDLE = 0; };
      if (typeof requestIdleCallback === 'function') requestIdleCallback(dl => run(dl.didTimeout ? 3 : max(1, min(8, dl.timeRemaining() - 1))), { timeout: 200 }); else setTimeout(() => run(3), 30); };
    go(); return true;
  }
  function upload() { const d = data(); if (d.up || !d.ready || !GLM.ok()) return; const items = [];
    eachMesh(mesh => items.push({ mesh, R0: new Float32Array([0.001, 0, 0]), R1: new Float32Array([0, 0.001, 0]), R2: new Float32Array([0, 0, 0.001]), T: new Float32Array(3), alpha: 1, glow: 0, kind: 0, wear: 1 }));
    GLM.render(4, 4, { px: [1, 0, 0], py: [0, 1, 0], pd: [0, 0, 1], cl: [1, 0, 1, 0], v: [0, 0, 1], lk: [0, 0, 1], ls: [0, 0, 1], lr: [1, 0, 0], up: [0, 0, 1], low: lowFx(), t: 0 }, items); d.up = true; }
  function ensure() { if (!usable()) return false; const d = data(); if (!d.ready) { try { step(1e9); } catch (e) { fail(e); return false; } } return d.ready; }
  /* free the GPU's copies (the moves call it when no Leviathan is left in the fight); the meshes stay built */
  function free() { if (!D || !D.M || typeof GLM === 'undefined' || !GLM.free) return; try { eachMesh(m => GLM.free(m)); } catch (e) {} D.up = false; }

  /* ================= the pose ================= */
  /* P: k, t, yaw (its heading about z), pitch / roll (the whole body), bob, wave (the swimming wave's phase), amp (its size), swim (0..1),
     head [yaw, pitch] (the head leading toward a target), jaw (0..1 open), breath, reactor (its glow), fin [right, left] strokes (added),
     fluke (an added pitch), ora { arms [r, l] (0 hanging .. 1 raised), reach (0..1 forward), look, glow }, frost (glow2: frost creeping),
     spill (0..1: dissolving into frost), glow, alpha, live (0..1 the idle life laid over it) */
  function idlePose(k, t) { return { k, t, yaw: 0, pitch: 0, roll: 0, bob: 0, wave: t * 1.6, amp: 0.05, swim: 0, head: [0, 0], jaw: 0.05, breath: sin(t * 1.2), reactor: 0.85, fin: [0, 0], fluke: 0, ora: { arms: [0, 0], reach: 0, look: 0, glow: 0.6 }, frost: 0, spill: 0, glow: 0 }; }
  /* its life: the secondary motion laid over any pose (a hover bob and drift, a slow roll, the fins sculling, the oracle swaying, its hair
     and ribbons trailing); P.live scales it so a power's pose reads */
  function life(P) {
    const t = P.t || 0, lv = P.live == null ? 1 : cl(P.live), sw = cl(P.swim || 0), s1 = sin;
    return { bob: (0.26 * s1(t * 0.8) + 0.07 * s1(t * 1.9 + 0.6)) * lv, roll: (0.045 * s1(t * 0.53) + 0.015 * s1(t * 1.4)) * lv, pitch: (0.03 * s1(t * 0.71 + 1) + 0.02 * s1(t * 1.6)) * lv,
      amp: 0.025 * lv + 0.07 * sw, fin: [(0.16 * s1(t * 1.3) + 0.05 * s1(t * 2.9)) * lv + 0.35 * sw * s1(t * 3.2), (0.16 * s1(t * 1.3 + 0.4) + 0.05 * s1(t * 2.7 + 1)) * lv + 0.35 * sw * s1(t * 3.2 + 0.3)],
      jaw: 0.04 * (0.5 + 0.5 * s1(t * 0.9)) * lv, sway: 0.07 * s1(t * 0.9) * lv, look: (0.25 * s1(t * 0.37) + 0.1 * s1(t * 1.1)) * lv, nod: 0.06 * s1(t * 0.61 + 2) * lv,
      arm: [0.05 * s1(t * 0.8) * lv, 0.05 * s1(t * 0.8 + 2.1) * lv], hair: t * 1.7, halo: t * 0.22, reac: 0.12 * s1(t * 2.1) };
  }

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
    const d = data(); if (!d.ready || NOGL) return null;
    try {
      const P = o.P || idlePose(o.k || 3, o.t || 0), k = P.k || o.k || 3, t = P.t || 0, s = o.scale || 1, sw = WS * s, K = o.K, kk = K / WS, X0 = o.X, Y0 = o.Y, M = D.M, low = lowFx() || o.low;
      const L = life(P), A = P.ora || {}, frost = P.frost || 0, spill = P.spill || 0, glow = P.glow || 0;
      const Rroot = mm(rz(P.yaw || 0), mm(rx((P.roll || 0) + L.roll), ry((P.pitch || 0) + L.pitch))), lift = (P.bob || 0) + L.bob;
      const W3 = p => { const q = add(mv(Rroot, sub(p, ROOTO)), ROOTO); return [q[0] * sw, q[1] * sw, (q[2] + lift) * sw]; };
      const SX = w => X0 + w[0] * kk, SY = w => Y0 + (w[1] * SE - w[2] * CE) * kk, scr = p => { const w = W3(p); return [SX(w), SY(w)]; };
      ITEMS.length = 0; TRANS.length = 0; NP = 0; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
      const box = (p, r) => { const w = W3(p), x = SX(w), y = SY(w), rr = r * K * s; if (x - rr < bx0) bx0 = x - rr; if (x + rr > bx1) bx1 = x + rr; if (y - rr < by0) by0 = y - rr; if (y + rr > by1) by1 = y + rr; };
      /* put a mesh in a section's frame F ({ R, T } in model space): Rl / Tl its turn and place within the section, mirrored to the left flank */
      const put = (mesh, F, Rl, Tl, sc, op, mir) => { const g = item(), Rp = mm(F.R, mir ? mm(MY, Rl) : Rl), Tp = add(F.T, mv(F.R, mir ? [Tl[0], -Tl[1], Tl[2]] : Tl)), Rm = mm(Rroot, Rp), Tw = W3(Tp), z = sw * (sc || 1);
        for (let i = 0; i < 3; i++) { g.R0[i] = Rm[i * 3] * z; g.R1[i] = Rm[i * 3 + 1] * z; g.R2[i] = Rm[i * 3 + 2] * z; g.T[i] = Tw[i]; }
        g.mesh = mesh; g.alpha = op && op.alpha != null ? op.alpha : 1; g.glow = (op && op.glow != null ? op.glow : glow); g.glow2 = op && op.glow2 != null ? op.glow2 : frost; g.spill = spill; g.kind = op && op.kind || 0; g.wear = 1; g.fx = 0; g.first = 0; g.cnt = 0; g.outline = !(op && op.noInk);
        (g.alpha < 0.995 ? TRANS : ITEMS).push(g);
        if (mesh.bs) { const bs = mesh.bs, c3 = add(Tp, mv(mir ? mm(MY, Rl) : Rl, mul(bs, sc || 1))); box(add(F.T, mv(F.R, sub(c3, F.T))), bs[3] * (sc || 1) * 1.04 + 0.05); }
        return g; };
      /* the sections: the fore body fixed, the head turning and nodding toward its target, the tail chain bending in the vertical wave */
      const wv = P.wave == null ? t * 1.6 : P.wave, amp = (P.amp == null ? 0.05 : P.amp) + L.amp, WK = [0.5, 0.8, 1.05, 1.3, 1.7], th = WK.map((w, i) => amp * w * sin(wv - (i + 1) * 0.85));
      const hy = ((P.head && P.head[0]) || 0), hpch = ((P.head && P.head[1]) || 0) - th[0] * 0.25 + L.nod * 0.3;
      const F0 = { R: I3, T: [0, 0, 0] }, FH = { R: mm(rz(hy), ry(hpch)), T: HP };
      const FM = { R: ry(th[0]), T: pivot(PV.mid) }, chain = (Fp, x0, x1, a) => { const R = mm(Fp.R, ry(a)); return { R, T: add(Fp.T, mv(Fp.R, sub(pivot(x1), pivot(x0)))) }; };
      const FR_ = chain(FM, PV.mid, PV.rear, th[1]), FP = chain(FR_, PV.rear, PV.ped, th[2]), FF = chain(FP, PV.ped, TAILX, th[3] + (P.fluke || 0));
      const jaw = cl((P.jaw || 0) + L.jaw), FJ = { R: mm(FH.R, ry(jaw * 0.62)), T: add(HP, mv(FH.R, sub(JAW, HP))) };
      const br = 1 + (P.breath || 0) * 0.012, BR = [1, 0, 0, 0, br, 0, 0, 0, br];
      put(M.fore, F0, BR, [0, 0, 0]); put(M.head, FH, I3, [0, 0, 0], 1, { glow2: frost + 0.2 * jaw }); put(M.jaw, FJ, I3, [0, 0, 0], 1, { glow2: frost + jaw });
      put(M.mid, FM, I3, [0, 0, 0]); put(M.rear, FR_, I3, [0, 0, 0]); put(M.ped, FP, I3, [0, 0, 0]); put(M.fluke, FF, I3, [0, 0, 0]);
      /* the jaw's pistons: from the hinge housing on the body to the jaw's side, sliding as it opens */
      for (const mir of [false, true]) { const a0 = hpd(PV.head - 0.45, -38 * DEG, 0.1), jl = add(sub(hpd(5.75, -40 * DEG, 0.08), JAW), [0, 0, 0]), a1 = add(FJ.T, mv(FJ.R, jl)), dv = sub(a1, a0), l = len(dv);
        const x = norm(dv), y0 = norm(cross([0, 0, 1], x)), z0 = cross(x, y0), R = [x[0] * l, y0[0], z0[0], x[1] * l, y0[1], z0[1], x[2] * l, y0[2], z0[2]]; put(M.piston, F0, R, a0, 1, null, mir); }
      /* the reactors: housing, the turning ice heart, its light, the clear dome */
      const rg = cl((P.reactor == null ? 0.85 : P.reactor) + L.reac);
      for (const mir of [false, true]) { const p = hpd(REAC.x, REAC.a, 0.02), n = hn(REAC.x, REAC.a), z = norm(n), x = norm(sub([1, 0, 0], mul(z, z[0]))), y = cross(z, x), Rf = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
        put(M.reac, F0, Rf, p, 1, null, mir); const hc = add(p, mul(z, 0.12)); put(M.heart, F0, mm(Rf, mm(rz(t * 0.5), rx(0.4 + t * 0.2))), hc, 0.95 + 0.12 * rg, { glow: 0.6 + rg * 1.4, noInk: true }, mir);
        put(M.core2, F0, I3, hc, 1 + 0.4 * rg, { glow: 1 + rg * 2, noInk: true }, mir); put(M.dome, F0, Rf, add(p, mul(z, 0.06)), 1, { alpha: 0.99, glow: rg * 0.5, noInk: true }, mir); }
      /* the turbines: impellers spinning in their recesses (faster when it swims) */
      const spin = t * (5 + 9 * cl(P.swim || 0));
      for (const mir of [false, true]) { const p = hpd(TURB.x, TURB.a, -0.02), z = hn(TURB.x, TURB.a), x = norm(sub([1, 0, 0], mul(z, z[0]))), y = cross(z, x), Rf = mm([x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], rz(mir ? -spin : spin));
        put(M.imp, FM, Rf, sub(p, pivot(PV.mid)), 1, { glow: 0.5 }, mir); }
      put(M.win, FM, I3, [0, 0, 0], 1, { alpha: 0.99, noInk: true });
      /* the pectoral fins: sculling strokes about their root, feathering with the stroke */
      for (const mir of [false, true]) { const st0 = ((P.fin && P.fin[mir ? 1 : 0]) || 0) + L.fin[mir ? 1 : 0], p = hpd(FINR.x, FINR.a, 0.12);
        const R = mm(rz(-0.62 - 0.12 * st0), mm(rx(-0.38 + st0 * 0.9), ry(0.12 + 0.25 * st0)));
        put(M.fin, F0, R, p, k === 1 ? 0.85 : k === 2 ? 0.93 : 1, null, mir); }
      /* the Glacial Oracle: rising out of the cradle, swaying; its arms raised by a cast; its head looking about; halo, hair, ribbons */
      const oScale = k === 1 ? 1.4 : k === 2 ? 1.52 : 1.62, sway = L.sway, FO = { R: mm(ry(-0.08 + sway * 0.3 + (A.reach || 0) * 0.25), rx(sway * 0.5)), T: ORA };
      put(M.oTorso, FO, I3, [0, 0, 0], oScale, { glow: (A.glow || 0.6) * 0.5 });
      const look = (A.look || 0) + L.look, HEADP = [0.03, 0, 1.72 * oScale], Rh = mm(rz(look * 0.6), ry(L.nod - (A.reach || 0) * 0.2));
      put(M.oHead, FO, Rh, HEADP, oScale, { glow: (A.glow || 0.6) * 0.8 });
      if (k >= 2 && !low) { const ha = mm(ry(PI / 2), rz(L.halo + (A.haloSpin || 0))); put(M.halo[k >= 3 ? 1 : 0], FO, mm(Rh, ha), add(HEADP, mv(Rh, [-0.38, 0, 0.12])), oScale * (1 + 0.15 * (A.glow || 0)), { glow: 0.6 + (A.glow || 0), noInk: true }); }
      const hands = [];
      for (const mir of [false, true]) { const ar = cl(((A.arms && A.arms[mir ? 1 : 0]) || 0)) , la = L.arm[mir ? 1 : 0], abd = 0.28 + la + ar * 2.25, fwd = 0.25 + (A.reach || 0) * 1.1 + ar * 0.3, bend = 0.35 - ar * 0.25 + (A.reach || 0) * -0.2;
        const SH = [0, 0.33 * oScale, 1.18 * oScale], Ru = mm(ry(-fwd), rx(abd)), el = add(SH, mv(Ru, [0, 0, -0.62 * oScale])), Rf = mm(Ru, ry(-bend)), wr = add(el, mv(Rf, [0, 0, -0.56 * oScale]));
        put(M.oUp, FO, Ru, SH, oScale, null, mir); put(M.oFore, FO, Rf, el, oScale, null, mir); put(M.oHand, FO, mm(Rf, rx(ar * 0.6)), wr, oScale * 1.1, { glow: 0.5 + ar }, mir);
        const wp = mir ? [wr[0], -wr[1], wr[2]] : wr; hands.push(add(ORA, mv(FO.R, wp))); }
      /* hair-like conduits from the back of its head, trailing and swaying in a lagging wave */
      const nh = low ? 3 : k === 1 ? 4 : 6;
      for (let i = 0; i < nh; i++) { const yy = (i / (nh - 1) - 0.5) * 0.26; let p = add(HEADP, mv(Rh, [-0.14, yy, 0.05])), dir0 = -2.35 - abs(yy) * 0.6, side = yy * 1.6, R = mm(rz(PI + side), ry(-0.5));
        for (let j = 0; j < 4; j++) { const sw2 = 0.14 * sin(L.hair - j * 0.9 + i * 1.3) + 0.06 * sin(L.hair * 1.7 - j + i); R = mm(R, mm(ry(0.22 + sw2), rz(0.08 * sin(L.hair * 0.8 - j * 0.7 + i * 2)))); const ln = (0.34 - j * 0.04) * oScale;
          const Rs = [R[0] * ln, R[1], R[2], R[3] * ln, R[4], R[5], R[6] * ln, R[7], R[8]]; put(j === 3 ? M.hairTip : M.hair, FO, Rs, p, 1, { glow: 0.5 + (A.glow || 0) * 0.6 }); p = add(p, mv(R, [ln, 0, 0])); } void dir0; }
      /* frost ribbons from its shoulders, streaming back over the body */
      if (!low) for (const mir of [false, true]) { const R = mm(rz(PI + 0.25), mm(ry(-0.35 + 0.12 * sin(L.hair * 0.7 + (mir ? 2 : 0))), rx(0.3 * sin(L.hair * 0.5 + (mir ? 1 : 0))))); const ln = 2.4 * oScale;
        put(M.ribbon, FO, [R[0] * ln, R[1], R[2], R[3] * ln, R[4], R[5], R[6] * ln, R[7], R[8]], [-0.05, 0.3 * oScale, 1.15 * oScale], 1, { alpha: 0.99, kind: 1, glow: 0.7 + (A.glow || 0) * 0.5, noInk: true }, mir); }
      /* (v549 LV) props standing on the floor in world space (P.props: { x, y } the floor point on screen, s scale, h growth 0..1, spin, a alpha,
         glow): ice pillars, depth-tested against the whale */
      if (P.props) for (const q of P.props) { if (!(q.h > 0.01) || !(q.a > 0.01)) continue; const g = item(), Rq = rz(q.spin || 0), z = sw * (q.s || 1), hh = max(0.02, q.h);
        for (let i = 0; i < 3; i++) { g.R0[i] = Rq[i * 3] * z; g.R1[i] = Rq[i * 3 + 1] * z; g.R2[i] = Rq[i * 3 + 2] * z * hh; }
        g.T[0] = (q.x - X0) / kk; g.T[1] = (q.y - Y0) / (SE * kk); g.T[2] = 0;
        g.mesh = M.pillar; g.alpha = q.a < 0.995 ? q.a : 1; g.glow = q.glow == null ? 0.4 : q.glow; g.glow2 = q.frost == null ? 0.6 : q.frost; g.spill = q.spill || 0; g.kind = 0; g.wear = 1; g.fx = 0; g.first = 0; g.cnt = 0; g.outline = true;
        (g.alpha < 0.995 ? TRANS : ITEMS).push(g); const r = (q.s || 1) * K * s * 1.1, ht = (q.s || 1) * 2.9 * hh * K * s * CE;
        if (q.x - r < bx0) bx0 = q.x - r; if (q.x + r > bx1) bx1 = q.x + r; if (q.y - ht - r < by0) by0 = q.y - ht - r; if (q.y + r * SE > by1) by1 = q.y + r * SE; }
      if (!(bx1 > bx0) || !ITEMS.length) return null;
      for (const g of TRANS) ITEMS.push(g);
      const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !flag('__LV_GLHQ'), dev = (m ? max(0.25, hypot(m.a, m.b)) : 1) * (soft ? 0.5 : RES.k) * (typeof GQ !== 'undefined' && GQ.animaK ? GQ.animaK() : 1);
      bx0 = floor(bx0) - 3; by0 = floor(by0) - 3; bx1 = ceil(bx1) + 3; by1 = ceil(by1) + 3;
      let W = ceil((bx1 - bx0) * dev), H = ceil((by1 - by0) * dev); const scl = min(1, GLCAP / max(W, H)); W = max(2, ceil(W * scl)); H = max(2, ceil(H * scl));
      const bw = bx1 - bx0, bh = by1 - by0;
      const S = { px: PXW, py: PYW, pd: PDW, cl: [2 * kk / bw, 2 * (X0 - bx0) / bw - 1, -2 * kk / bh, 1 - 2 * (Y0 - by0) / bh], v: PDW, lk: LW, ls: SBW, lr: RIMW, up: UPW, low, rim: o.rim || RIMC, amb: o.amb || AMBC, t: nowMs() / 1000 % 1000,
        outline: o.ink === false || low ? 0 : max(0.6, 0.7 * (W / bw)), outlineCol: OUTC, outlineBias: 0.0025, clip: null };
      const t0 = nowMs(), cvs = GLM.render(W, H, S, ITEMS); if (!cvs) return null;
      const alp = o.alpha == null ? 1 : o.alpha; if (alp > 0.004) { c.save(); c.globalAlpha = min(1, alp); c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); c.restore(); }
      STATS.ms = STATS.ms * 0.9 + (nowMs() - t0) * 0.1; STATS.n++; if (!GLM.soft && STATS.n > 20) RES.k = STATS.ms > 7 ? max(0.6, RES.k - 0.02) : STATS.ms < 3.5 ? min(1, RES.k + 0.01) : RES.k; STATS.items = ITEMS.length; STATS.W = W; STATS.H = H;
      /* the anchors the moves aim from */
      const mT = add(FJ.T, mv(FH.R, [TIP - 0.55 - HP[0], 0, -0.05])), mouthW = add(HP, mv(FH.R, sub([TIP - 0.3, 0, prof(8.6).zc - 0.25], HP))), dirW = mv(FH.R, [1, 0, -0.08 - jaw * 0.25]);
      const m0 = scr(mouthW), m1 = scr(add(mouthW, dirW));
      const out = { mouth: m0, mouthDir: [m1[0] - m0[0], m1[1] - m0[1]], jawTip: scr(mT), head: scr(add(HP, mv(FH.R, [2.2, 0, 0.6]))), eye: scr(add(HP, mv(FH.R, sub(hpd(EYEX, EYEA, 0.1), HP)))),
        reac: [scr(hpd(REAC.x, REAC.a, 0.3)), scr(hpd(REAC.x, PI - REAC.a, 0.3))], tail: scr(FF.T), flukes: [scr(add(FF.T, mv(FF.R, [-2.3, 3.4, 0.6]))), scr(add(FF.T, mv(FF.R, [-2.3, -3.4, 0.6])))],
        fins: [scr(add(hpd(FINR.x, FINR.a, 0.1), [-1.4, 2.6, -1.0])), scr(add(hpd(FINR.x, PI - FINR.a, 0.1), [-1.4, -2.6, -1.0]))], ora: scr(add(ORA, [0, 0, 1.0 * oScale])), oraHead: scr(add(ORA, mv(FO.R, HEADP))),
        hands: hands.map(scr), halo: scr(add(ORA, mv(FO.R, add(HEADP, [-0.38, 0, 0.12])))), mid: scr([0, 0, 3.2]), belly: scr([0.5, 0, 1.4]), bb: [bx0, by0, bx1, by1], unit: K * s };
      return out;
    } catch (e) { fail(e); return null; }
  }
  /* AnimaArt's route: an Anima at (x, y) (the floor under it), size px tall, at time t (menus, stills, the summon button, the fight).
     o.inst.lvP (a pose from the fight) or the form's idle turned three-quarters toward the viewer. True when drawn */
  function drawAnima(c, k, x, y, size, t, o) {
    o = o || {}; if (!ensure()) return false;
    const ip = o.inst && o.inst.lvP, P = ip || idlePose(k, t || 0); if (ip && o.inst.lvPre) try { o.inst.lvPre(ip); } catch (e) {} if (!ip) { P.yaw = o.flip ? PI - 0.85 : 0.85; P.live = 0.8; }
    const K = ip ? size / (o.inst.lvK || 7.5) : size / 10.5;
    const r = draw(c, { X: x, Y: y, K, P, k: P.k || k, alpha: o.alpha == null ? 1 : o.alpha });
    if (o.inst && ip) o.inst.lvOut = r; if (o.out) o.out.r = r;
    return !!r;
  }
  function info() { const d = data(); return { ready: d.ready, nv: d.nv, ntri: d.ntri, msBuilt: d.ms, items: STATS.items, ms: STATS.ms, W: STATS.W, H: STATS.H, res: RES.k }; }
  return { usable, warm, ensure, draw, drawAnima, idlePose, free, info, STATS, get ready() { return !!(D && D.ready); } };
})();
if (typeof self !== 'undefined') self.LEVI_GL = LEVI_GL;
