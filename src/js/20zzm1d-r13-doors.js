/* ---------- (R13 DR) R13_DOORS: the three doors of the Hall of Three Doors sculpted in true 3D (the user's brief docs/RIFT13-BRIEF-3.md 1) ----------
   Each door is a set of GLM parts built once (sculpted geometry with real thickness: stepped plinths with a recessed threshold, bevelled
   stones, backs and sides modelled, materials DOORS-MAT 2230..2259 in 20k5uz) and posed by one number u (0 shut .. 1 open), drawn by
   20zzm1 R13_HALL (live while a door opens, kept as a picture while it is still). The only flat part is the portal surface inside each
   frame: a card (2259) in each model writes depth only, so the frame's back hides behind it and the hall paints the portal through it.
   - Fear: a fractured pointed arch of basalt voussoirs (red ember mortar glowing through its joints and its crack), a bone gum ridge,
     interlocking chipped ivory fangs from both jambs and the crown, a lower jaw of fangs in the threshold; vertebrae along its back, two
     buttresses. Opening: the jaw drops and shifts aside into its slot, the fangs swing forward and spread (left and right apart).
   - Love: two fig trunks each braided from three strands, vines spiralling round them with leaves and blossoms, roots flaring over a
     mossy sill, aerial roots hanging from the crown, broad leaves behind, and the layered pink orchid (three sepals, two petals, the
     lip, the column). Opening: the orchid unfurls in sequence (sepals, petals, then the lip).
   - Sadness: a polished silver teardrop moulding (a groove and a bead along it), silver scrolls with sapphires, a finial and a hanging
     drop at its tip, a deep glass sleeve running back from the frame to the portal (its light rising as it activates), a convex glass
     pane in front, back struts, a stepped slate plinth. Opening: the light fills the glass from the foot to the tip (the rain rises in 2D).
   Model frame: x east, y toward the viewer (south), z up, in tiles; the ground (the dais's top) at z = 0, the door's mark at the origin.
   API (global R13_DOORS): IDS, yaw(id), build(id, q) -> { parts, card } (meshes), items(id, built, u, o) -> GLM items in draw order,
   aperture(id) -> [[x, y, z], ...] (the portal's outline in model space), bound(id, built) -> [x0, y0, z0, x1, y1, z1] over all poses,
   col(id), mats (the material ids). Pure: no drawing here (20zzm1 does it). */
var R13_DOORS = (() => {
  const TAU = Math.PI * 2, PI = Math.PI;
  const sq = x => x * x, cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u, ease = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const rnd = s => { let q = (Math.abs(Math.round(s)) * 9301 + 49297) % 233280 || 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  /* 3x3 matrices as columns [c0, c1, c2]: M p = c0 p0 + c1 p1 + c2 p2 */
  const I3 = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const mv = (M, p) => [M[0][0] * p[0] + M[1][0] * p[1] + M[2][0] * p[2], M[0][1] * p[0] + M[1][1] * p[1] + M[2][1] * p[2], M[0][2] * p[0] + M[1][2] * p[1] + M[2][2] * p[2]];
  const mm = (A, B) => [mv(A, B[0]), mv(A, B[1]), mv(A, B[2])];
  /* a rotation by angle a about the unit axis k (Rodrigues) */
  const rot = (k, a) => { k = nrm(k); const c = Math.cos(a), s = Math.sin(a), r = v => add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c))); return [r([1, 0, 0]), r([0, 1, 0]), r([0, 0, 1])]; };
  const rotZ = a => rot([0, 0, 1], a);
  /* a pose: world = R p + o; turning by Q about the pivot P */
  const about = (Q, P) => ({ R: Q, o: sub(P, mv(Q, P)) });
  const ID = { FANG: 2230, BASALT: 2230.1, BONE: 2230.2, RAW: 2230.3, EMBER: 2230.4, PLINTH: 2231, GOLD: 2231.1, SILL: 2231.2, IRON: 2231.3, SLATE: 2231.4,
    BARK: 2232, VINE: 2232.1, LEAF: 2232.2, MOSS: 2232.3, MSTONE: 2232.4, SEPAL: 2233, PETAL: 2233.1, LIP: 2233.2, COLUMN: 2233.3, BLOS: 2233.4,
    SILVER: 2234, ENGR: 2234.1, SLEEVE: 2234.2, PANE: 2234.3, DROP: 2234.4, GEM: 2235, EYE: 2235.1, HEART: 2235.2, CARD: 2259 };
  const COL = { fear: '#FF4D6A', love: '#FF8FC8', sad: '#7FA8FF' };
  const YAW = { fear: -0.42, love: 0, sad: 0.42 };   // (the side doors turned toward the die: their sides show from the gameplay camera)

  /* a swept surface: a path of points, a cross-section sec(i / n, v) -> [a, b] (offsets along the path's normal and binormal, transported
     along it from the hint up0), nv around; m(u, v) its material; o.e, o.a the second and third attributes; o.closed: v wraps */
  function sweep(B, path, sec, nv, m, o) { o = o || {}; const n = path.length - 1; if (n < 1) return;
    const T = path.map((p, i) => nrm(sub(path[Math.min(n, i + 1)], path[Math.max(0, i - 1)])));
    let N = o.up0 || [0, 1, 0]; N = nrm(sub(N, mul(T[0], dot(N, T[0])))); if (!(len(N) > 0.5)) N = nrm(cross(T[0], [0, 0, 1]));
    const G = []; for (let i = 0; i <= n; i++) { if (i) { N = sub(N, mul(T[i], dot(N, T[i]))); N = nrm(N); } const Bn = cross(T[i], N), row = [];
      for (let j = 0; j <= nv; j++) { const s = sec(i / n, j / nv, i), p = add(path[i], add(mul(N, s[0]), mul(Bn, s[1]))); row.push(p); } G.push(row); }
    B.surf((u, v) => G[Math.round(u * n)][Math.round(v * nv)], n, nv, typeof m === 'function' ? m : () => m, { e: o.e, a: o.a, flip: o.flip });
    return G; }
  /* a tube along a path (radius r(u), elliptical by k, bumpy by bump(u, v)) */
  const tubeAlong = (B, path, r, m, o) => { o = o || {}; const nv = o.nv || 10;
    return sweep(B, path, (u, v) => { const ph = v * TAU, rr = (typeof r === 'function' ? r(u, v) : r) * (o.bump ? o.bump(u, v) : 1); return [Math.cos(ph) * rr, Math.sin(ph) * rr * (o.k || 1)]; }, nv, m, { e: o.e, a: o.a, up0: o.up0, flip: true }); };
  const bez = (p0, p1, p2, p3, u) => { const a = 1 - u; return [0, 1, 2].map(k => a * a * a * p0[k] + 3 * a * a * u * p1[k] + 3 * a * u * u * p2[k] + u * u * u * p3[k]); };
  const curve = (f, n) => { const P = []; for (let i = 0; i <= n; i++) P.push(f(i / n)); return P; };
  /* a flat card (the portal: depth only) over an outline, a fan from its centroid */
  function cardMesh(pts) { const B = GLM.builder(1); B.facet(pts, ID.CARD); return B.done(); }
  /* a prism of an outline in the x-z plane (pts [[x, z]]) from y0 to y1 (the y extent), bevelled by b */
  const prismXZ = (B, pts, y0, y1, m, b, o) => { B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); B.prism(pts, -y1, -y0, m, Object.assign({ b }, o || {})); B.pop(); };
  /* a box turned about z by a, about x by b */
  const boxR = (B, c, h, bev, m, az, ax) => { const Q = mm(rotZ(az || 0), rot([1, 0, 0], ax || 0)); B.push(Q[0], Q[1], Q[2], c); B.box([0, 0, 0], h, bev, m); B.pop(); };

  /* ======================= FEAR ======================= */
  const FE = (() => { const IW = 1.15, Z0 = 0.4, SPR = 2.3, APEX = 4.3, TH = 0.66, DY = 0.36;
    // the pointed arch: two arcs centred e beyond the centre line, radius R, meeting at the apex
    const e = ((APEX - SPR) ** 2 - IW * IW) / (2 * IW), R = IW + e, PSI = Math.acos(e / R), LJ = SPR - Z0, LA = R * PSI, HALF = LJ + LA;
    /* a point of the arch d along one side from the foot (0 .. HALF at the apex), off outward from the inner edge; side -1 west, 1 east:
       [x, z] and the outward normal [nx, nz] */
    function at(d, off, side) { d = cl(d, 0, HALF);
      if (d <= LJ) return { p: [side * (IW + off), Z0 + d], n: [side, 0] };
      const ps = (d - LJ) / R, nx = Math.cos(ps), nz = Math.sin(ps); return { p: [side * ((R + off) * nx - e), SPR + (R + off) * nz], n: [side * nx, nz] }; }
    const P3 = (q, y) => [q.p[0], y, q.p[1]];
    // the aperture (the inner edge, foot to foot over the apex, then across the threshold) a little into the stone: the card's outline
    const ap = []; for (let i = 0; i <= 18; i++) { const q = at(i / 18 * HALF, 0.06, -1); ap.push([q.p[0], -0.12, q.p[1]]); }
    for (let i = 17; i >= 0; i--) { const q = at(i / 18 * HALF, 0.06, 1); ap.push([q.p[0], -0.12, q.p[1]]); }
    ap[0][2] = ap[ap.length - 1][2] = 0.12;
    // the fangs: roots (side, d along the arch, y), their aim when shut (into the opening, interlocking)
    const FANGS = [[-1, 0.62, 0.13], [-1, 1.32, -0.11], [1, 0.95, -0.12], [1, 1.66, 0.12], [-1, 2.05, 0.12], [1, 2.35, -0.1], [-1, 2.75, -0.12], [1, 3.05, 0.12], [-1, 3.45, 0.11], [1, 3.7, -0.12], [-1, HALF - 0.04, 0.02]];
    const LOW = [[-0.78, 0.1], [-0.28, -0.1], [0.24, 0.12], [0.76, -0.08]];   // (the lower jaw's fangs: x, y)
    function build(q) { const out = { parts: [] }, nA = Math.round(6 * q) + 3, Rn = rnd(1307);
      /* the body: plinth, threshold, arch stones, the ember core, the gum ridge, vertebrae, buttresses, fallen chips */
      const B = GLM.builder(q);
      // the plinth: a bevelled base slab with gold trim, an apron step in front, the jambs' blocks; the threshold sunk between them
      B.box([0, -0.05, 0.08], [2.5, 1.0, 0.08], 0.05, ID.PLINTH); B.box([0, 1.08, 0.045], [2.05, 0.22, 0.045], 0.035, ID.PLINTH);
      B.box([0, 0.955, 0.163], [2.42, 0.012, 0.012], 0, ID.GOLD); B.box([0, 1.31, 0.09], [2.0, 0.01, 0.01], 0, ID.GOLD);
      for (const s of [-1, 1]) { B.box([s * 1.86, -0.02, 0.31], [0.62, 0.66, 0.15], 0.055, ID.BASALT); B.box([s * 1.86, 0.65, 0.31], [0.6, 0.012, 0.012], 0, ID.GOLD);
        B.box([s * 2.42, 0.62, 0.2], [0.06, 0.06, 0.05], 0.02, ID.IRON); }
      B.box([0, 0.05, 0.13], [1.24, 0.72, 0.03], 0.02, ID.SILL);   // the recessed threshold (its top 0.16, the jambs' blocks 0.46)
      B.box([0, 0.1, 0.165], [1.02, 0.05, 0.012], 0.006, ID.EMBER);   // (the jaw's slot: a dark seam lit red below)
      // the voussoirs: the stones of the arch, each a bevelled block between the inner and outer curves; one fractured (the crack), one chipped
      const cuts = [0, 0.64, 1.28, LJ, LJ + LA * 0.21, LJ + LA * 0.43, LJ + LA * 0.64, LJ + LA * 0.84];
      const stone = (side, d0, d1, k) => { const g = 0.022, a0 = d0 + g, a1 = d1 - g, th = TH * (0.92 + 0.16 * Rn()), pts = [];
        for (let i = 0; i <= 3; i++) pts.push(at(lerp(a0, a1, i / 3), 0, side).p); for (let i = 3; i >= 0; i--) pts.push(at(lerp(a0, a1, i / 3), th, side).p);
        const dy = DY * (0.94 + 0.12 * Rn()), fy = (Rn() - 0.4) * 0.05; return { pts: side > 0 ? pts.reverse() : pts, dy, fy, k }; };
      const stones = []; for (const s of [-1, 1]) for (let i = 0; i < cuts.length - 1; i++) stones.push(stone(s, cuts[i], cuts[i + 1], s * 10 + i));
      { const a0 = cuts[cuts.length - 1] + 0.022, zi = at(HALF, 0, 1).p[1], zt = at(HALF, TH * 1.25, 1).p[1] + 0.12;
        // (the keystone split by the crack: west and east halves along a jagged line, the east one lifted and turned a little)
        const half = sg => { const P = []; for (let i = 0; i <= 3; i++) P.push(at(lerp(a0, HALF - 0.02, i / 3), 0, sg).p);
          for (let i = 0; i <= 4; i++) { const z = lerp(zi, zt, i / 4); P.push([sg * (0.025 + 0.035 * Math.abs(Math.sin(i * 2.1 + 0.5))), z]); }
          for (let i = 0; i <= 3; i++) P.push(at(lerp(HALF - 0.02, a0, i / 3), TH * (1.25 - 0.13 * i / 3), sg).p); return P; };
        stones.push({ pts: half(-1), dy: DY * 1.08, fy: 0.02, k: 99 }); stones.push({ pts: half(1), dy: DY * 1.06, fy: -0.01, k: 98, crack: 1 }); }
      for (const S of stones) { const fr = S.k === 13 || S.crack;   // (the fractured stones: east arc, second stone up; the keystone's east half)
        if (fr) { const cz = S.pts.reduce((a, p) => a + p[1], 0) / S.pts.length, cx = S.pts.reduce((a, p) => a + p[0], 0) / S.pts.length, Q = rot([0, 1, 0], S.crack ? 0.06 : -0.09), o = [cx, 0, cz];
          B.push(Q[0], Q[1], Q[2], add(o, [S.crack ? 0.03 : 0.07, 0.02, 0.05])); prismXZ(B, S.pts.map(p => [p[0] - cx, p[1] - cz]), -S.dy + S.fy, S.dy + S.fy, ID.BASALT, 0.04); B.pop(); }
        else prismXZ(B, S.pts, -S.dy + S.fy, S.dy + S.fy, ID.BASALT, 0.04);
        // a chipped corner on two stones (raw stone showing)
        if (S.k === -12 || S.k === 11) { const p = S.pts[S.pts.length >> 1]; boxR(B, [p[0], S.dy + S.fy - 0.03, p[1]], [0.11, 0.05, 0.08], 0.02, ID.RAW, 0.4, 0.3); } }
      // the ember core between the stones (seen through the joints and the crack), set in from both faces
      for (const s of [-1, 1]) { const path = curve(u => { const q = at(u * HALF, TH * 0.48, s); return P3(q, 0); }, Math.round(24 * q) + 8);
        sweep(B, path, (u, v) => { const ph = v * TAU; return [Math.sin(ph) * (DY - 0.07), Math.cos(ph) * TH * 0.4]; }, 8, ID.EMBER, { up0: [0, 1, 0], flip: true }); }
      // the gum ridge of bone along the inner edge (front), knuckled where the fangs root
      for (const s of [-1, 1]) { const n = Math.round(30 * q) + 10, path = curve(u => { const q2 = at(lerp(0.2, HALF, u), -0.02, s); return [q2.p[0], 0.2, q2.p[1]]; }, n);
        tubeAlong(B, path, (u, v) => 0.12 * (1 + 0.22 * Math.sin(u * 46 + s) ** 4), ID.BONE, { nv: 9, k: 0.8, up0: [0, 1, 0] });
        const pathB = curve(u => { const q2 = at(lerp(0.2, HALF, u), -0.02, s); return [q2.p[0], -0.24, q2.p[1]]; }, n);
        tubeAlong(B, pathB, 0.09, ID.BONE, { nv: 7, k: 0.8, up0: [0, 1, 0] }); }
      // the vertebrae along the back of the arch (bone spines, the largest at the crown), and knuckles between them
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const d = HALF - 0.25 - i * 0.62; if (d < 0.5) break; const q2 = at(d, TH * 0.96, s), base = [q2.p[0], -0.16, q2.p[1]], dir = nrm([q2.n[0] * 0.8, -0.35, q2.n[1] * 0.8 + 0.2]), L = 0.62 - i * 0.07;
        B.crystal(base, add(base, mul(dir, L)), 0.13 - i * 0.012, ID.BONE, { n: 6, seed: i * 3 + (s > 0 ? 1 : 0), thin: 0.7, bend: s * 0.06 });
        B.sph(add(base, [0, 0.05, 0]), 0.12, ID.BONE, 8); }
      { const top = at(HALF, TH * 1.25, 1).p; B.crystal([0, -0.12, top[1] + 0.05], [0, -0.38, top[1] + 0.95], 0.17, ID.BONE, { n: 7, seed: 5, thin: 0.75 }); }
      // the buttresses behind the jambs (sloping basalt, an iron band) and the back of the plinth
      for (const s of [-1, 1]) { B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [s * 1.8, 0, 0]); B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0], [0, 0, 0]);
        B.prism([[0.3, 0.42], [0.3, 2.55], [0.62, 2.35], [1.02, 0.42]], -0.22, 0.22, ID.BASALT, { b: 0.04 }); B.pop(); B.pop();
        B.box([s * 1.8, -0.7, 0.95], [0.25, 0.27, 0.05], 0.015, ID.IRON); for (const k of [-1, 1]) B.sph([s * 1.8 + k * 0.17, -0.42, 0.95], 0.035, ID.IRON, 6); }
      // fallen chips at the foot (raw stone and a broken ivory shard)
      for (let i = 0; i < 7; i++) { const x = (Rn() < 0.5 ? -1 : 1) * (1.7 + Rn() * 0.8), y = 0.5 + Rn() * 0.7; boxR(B, [x, y, 0.17 + Rn() * 0.04], [0.06 + Rn() * 0.07, 0.05 + Rn() * 0.05, 0.04 + Rn() * 0.03], 0.015, Rn() < 0.6 ? ID.RAW : ID.BASALT, Rn() * 3, Rn() - 0.5); }
      B.crystal([1.45, 0.82, 0.2], [1.95, 1.05, 0.17], 0.06, ID.FANG, { n: 5, seed: 3, thin: 0.7 });
      // two ember eyes deep in the crown's stones
      for (const s of [-1, 1]) B.ell([s * 0.42, 0.33, APEX + 0.32], [0.09, 0.03, 0.05], ID.EYE, { seg: 10, rings: 5 });
      out.parts.push({ name: 'body', mesh: B.done(), kind: 'body' });
      /* a fang: a curved, flattened ivory cone from its root (sunk in the gum) to its tip; chipped (a notch), some tips broken */
      const fang = (root, dir, L, r0, seed, bentUp, broken) => { const Bf = GLM.builder(q), R2 = rnd(seed * 31 + 7), side = nrm(cross(dir, [0, 1, 0])), bend = mul(nrm(add(mul(side, bentUp), [0, 0.25, 0])), L * 0.26);
        const tEnd = broken ? 0.8 : 1, n = Math.round(12 * q) + 6, chipT = 0.35 + R2() * 0.4, chipV = R2(), path = [];
        for (let i = 0; i <= n; i++) { const t = -0.14 + (tEnd + 0.14) * i / n; path.push(add(add(root, mul(dir, L * t)), mul(bend, Math.max(0, t) * Math.max(0, t)))); }
        sweep(Bf, path, (u, v, i) => { const t = -0.14 + (tEnd + 0.14) * u, ph = v * TAU; let r = r0 * Math.pow(Math.max(0, 1 - Math.max(0, t)), 0.72) * (1 + 0.12 * Math.exp(-sq((t - 0.12) / 0.12)));
          if (broken && i === n) r *= 0.25 * (1 + 0.6 * Math.sin(ph * 3 + seed)); else if (broken && i === n - 1) r *= 0.95 + 0.12 * Math.sin(ph * 5 + seed);
          const dv = Math.abs(((v - chipV + 1.5) % 1) - 0.5), chip = Math.exp(-sq((t - chipT) / 0.09)) * Math.max(0, 1 - dv * 6); r *= 1 - 0.32 * chip;
          return [Math.cos(ph) * r * 0.78, Math.sin(ph) * r]; }, 10, ID.FANG,
          { up0: [0, 1, 0], flip: true, a: u => cl(-0.14 + (tEnd + 0.14) * u, 0, 1), e: (u, v) => { const t = -0.14 + (tEnd + 0.14) * u, dv = Math.abs(((v - chipV + 1.5) % 1) - 0.5); return cl(Math.exp(-sq((t - chipT) / 0.09)) * Math.max(0, 1 - dv * 6) * 1.6 + (broken && u > 0.9 ? 1 : 0), 0, 1); } });
        return Bf.done(); };
      FANGS.forEach(([s, d, y], i) => { const q2 = at(d, 0.02, s), root = [q2.p[0], y + 0.18, q2.p[1]], crown = d > HALF - 0.1;
        // shut: aimed into the opening and past the centre line (the jambs' fangs a little down, the arch's toward the middle)
        const tgt = crown ? [0, y, Z0 + 1.6] : d < LJ ? [-s * 0.55, y, q2.p[1] - 0.32] : [-s * 0.42, y, lerp(q2.p[1], 1.6, 0.55)];
        const dir = nrm(sub(tgt, root)), L = Math.min(crown ? 1.45 : 1.38, len(sub(tgt, root)) + 0.1), r0 = crown ? 0.29 : 0.21 + 0.03 * ((i * 7) % 3);
        const nOut = nrm([q2.n[0], 0, q2.n[1]]), open = nrm(add(add(mul(dir, 0.5), [0, 0.8, 0.08]), mul(nOut, 0.12)));
        out.parts.push({ name: 'fang' + i, mesh: fang(root, dir, L, r0, i + 1, s * 0.6, i === 2 || i === 7), kind: 'fang', root, dir, open, side: crown ? 0 : s, delay: crown ? 0.1 : (1 - d / HALF) * 0.35 }); });
      /* the lower jaw: a bowed bar of bone across the threshold, its fangs up (into the gaps of the jamb fangs) */
      { const Bj = GLM.builder(q), path = curve(u => [lerp(-1.1, 1.1, u), 0.12 + 0.16 * Math.sin(u * PI), 0.34 + 0.03 * Math.sin(u * PI)], Math.round(14 * q) + 6);
        sweep(Bj, path, (u, v) => { const ph = v * TAU, k = 0.85 + 0.15 * Math.sin(u * PI); return [Math.sign(Math.cos(ph)) * Math.abs(Math.cos(ph)) ** 0.7 * 0.12 * k, Math.sign(Math.sin(ph)) * Math.abs(Math.sin(ph)) ** 0.7 * 0.16 * k]; }, 12, ID.BONE, { up0: [0, 0, 1], flip: true });
        for (const s of [-1, 1]) Bj.sph([s * 1.12, 0.12, 0.34], 0.15, ID.BONE, 8);
        out.parts.push({ name: 'jaw', mesh: Bj.done(), kind: 'jaw' });
        LOW.forEach(([x, y], i) => { const root = [x, 0.12 + 0.16 * Math.sin((x + 1.1) / 2.2 * PI) + y * 0.4, 0.4], dir = nrm([x * -0.12, 0.05, 1]);
          out.parts.push({ name: 'low' + i, mesh: fang(root, dir, 0.78 + (i % 2) * 0.16, 0.18, 40 + i, 0.3, i === 1), kind: 'low', root, dir }); }); }
      out.card = cardMesh(ap); return out; }
    /* the pose: the jaw drops into its slot and shifts aside, then the fangs swing forward and spread, crown first */
    function items(M, u, o) { const L = [], Y = o.Y, jw = ease(u / 0.45), sh = Math.sin(cl(u / 0.45, 0, 1) * PI) * 0.06;
      const put = (mesh, P, glow, kind) => { const R = mm(Y, P.R); L.push({ mesh, R, o: mv(Y, P.o), glow, kind: kind || 0, wear: 0.5 }); };
      for (const p of M.parts) {
        if (p.kind === 'body') put(p.mesh, { R: I3(), o: [0, 0, 0] }, o.glow);
        else if (p.kind === 'jaw' || p.kind === 'low') { const Q = rot([1, 0, 0], -0.2 * jw), P = about(Q, [0, 0.1, 0.3]); P.o = add(P.o, [0.16 * jw + sh, 0.1 * jw, -0.42 * jw]); put(p.mesh, P, o.glow); }
        else { const v = ease((u - 0.25 - p.delay) / 0.5), ax = cross(p.dir, p.open), sa = len(ax), ang = Math.atan2(sa, dot(p.dir, p.open)), P = about(sa > 1e-4 ? rot(ax, ang * v) : I3(), p.root);
          P.o = add(P.o, [p.side * 0.16 * v, 0.04 * v, 0]); put(p.mesh, P, o.glow); } }
      return L; }
    return { build, items, ap, h: APEX + 1.4 }; })();

  /* ======================= LOVE ======================= */
  const LO = (() => {
    const G = s => [[s * 1.55, 0.0, 0.12], [s * 2.05, 0.06, 2.1], [s * 1.85, -0.02, 4.35], [s * 0.12, 0.05, 5.1]];
    const guide = (s, t) => { const g = G(s); return bez(g[0], g[1], g[2], g[3], t); };
    const tang = (s, t) => nrm(sub(guide(s, Math.min(1, t + 0.01)), guide(s, Math.max(0, t - 0.01))));
    // the aperture: inside the trunks (the guide pulled toward the middle), across the sill
    const ap = []; const inner = (s, t) => { const p = guide(s, t), T = tang(s, t), n = nrm(cross(T, [0, 1, 0])); return [p[0] + s * n[0] * 0.4, -0.12, p[2] + s * n[2] * 0.4]; };
    for (let i = 0; i <= 16; i++) ap.push(inner(-1, i / 16 * 0.93)); for (let i = 16; i >= 0; i--) ap.push(inner(1, i / 16 * 0.93));
    ap[0][2] = ap[ap.length - 1][2] = 0.1;
    // the orchid: its centre, its face (toward the viewer, tilted up), its axes in its plane
    const OC = [0, 0.45, 5.45], OF = nrm([0, 0.84, 0.54]), OU = [1, 0, 0], OV = nrm(cross(OU, OF));
    /* the orchid's parts: [kind, angle in the flower's plane (0 east, up PI/2), length, width, delay] (sepals behind, petals, the lip in front) */
    const ORCH = [['sepal', PI / 2, 1.5, 0.5, 0], ['sepal', PI * 1.2, 1.38, 0.46, 0.06], ['sepal', -PI * 0.2, 1.38, 0.46, 0.12], ['petal', PI * 0.86, 1.25, 1.0, 0.28], ['petal', PI * 0.14, 1.25, 1.0, 0.34], ['lip', -PI / 2, 0.95, 0.85, 0.52]];
    function petal(q, kind, a, Lp, Wp, seed) { const B = GLM.builder(q), dir = add(mul(OU, Math.cos(a)), mul(OV, Math.sin(a))), wd = cross(OF, dir), layer = kind === 'sepal' ? -0.1 : kind === 'petal' ? 0 : 0.12, base = add(OC, mul(OF, layer));
      const nu = Math.round(12 * q) + 5, nv = Math.round(8 * q) + 4, mat = kind === 'sepal' ? ID.SEPAL : kind === 'petal' ? ID.PETAL : ID.LIP;
      const P = (u, v) => { const w = Wp * Math.pow(Math.sin(PI * Math.pow(u, 0.75)), 0.85) * (kind === 'lip' ? 1 + 0.3 * u : 1) + 0.02, x = v * 2 - 1, ru = kind === 'sepal' ? 0.012 : 0.05;
        const ruff = ru * Math.sin(x * 9 + u * 14 + seed) * Math.abs(x) ** 2 * u, cup = (kind === 'lip' ? 0.55 : 0.18) * w * x * x, back = -0.2 * Lp * u * u * (kind === 'lip' ? -0.6 : 1);
        return add(add(base, mul(dir, 0.06 + u * Lp)), add(mul(wd, x * w / 2), mul(OF, cup + back + ruff))); };
      B.surf(P, nu, nv, () => mat, { e: (u, v) => Math.abs(v * 2 - 1), a: u => u });
      // (the back of each petal: the same sheet a hair behind, so it reads from the side and behind)
      B.surf((u, v) => add(P(u, v), mul(OF, -0.012)), nu, nv, () => mat, { e: (u, v) => Math.abs(v * 2 - 1), a: u => u, flip: true });
      return { mesh: B.done(), dir, wd, base }; }
    function build(q) { const out = { parts: [] }, B = GLM.builder(q), Rn = rnd(2203);
      // the sill: mossy stone, a front step, the recessed threshold between the root masses
      B.box([0, 0.0, 0.08], [2.35, 0.95, 0.08], 0.06, ID.MSTONE); B.box([0, 1.05, 0.05], [1.7, 0.2, 0.05], 0.04, ID.MSTONE);
      B.box([0, 0.06, 0.15], [1.08, 0.7, 0.025], 0.02, ID.SILL);
      for (const s of [-1, 1]) { B.ell([s * 1.75, 0.0, 0.16], [0.75, 0.75, 0.3], ID.MOSS, { seg: 14, rings: 5, th1: PI / 2 }); }
      // the trunks: three strands braided round each guide, thick at the foot, knotted
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const n = Math.round(30 * q) + 10, ph0 = k * TAU / 3 + s * 0.7, tw = 2.3 * TAU;
        const path = curve(t => { const p = guide(s, t), T = tang(s, t), N = nrm(cross(T, [0, 1, 0])), Bn = cross(T, N), rr = lerp(0.36, 0.13, t), a = ph0 + tw * t * s; return add(p, add(mul(N, Math.cos(a) * rr), mul(Bn, Math.sin(a) * rr))); }, n);
        const kn = Rn() * 9; tubeAlong(B, path, (u, v) => lerp(0.3, 0.1, u) * (1 + 0.14 * Math.max(0, Math.sin(u * 23 + kn)) ** 6) * (1 + 0.05 * Math.sin(v * TAU * 3 + u * 40)), ID.BARK, { nv: 9, a: u => u, e: (u, v) => v }); }
      // the root flare: roots spreading from each foot over the sill and down into the floor
      for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const a = (k / 7 - 0.5) * 3.0 + (s < 0 ? PI : 0) + (Rn() - 0.5) * 0.3, dx = Math.cos(a), dy = Math.sin(a) * 0.85, Lr = 1.0 + Rn() * 0.8, p0 = add(guide(s, 0.04), [0, 0, 0.12]);
        const path = curve(u => [p0[0] + dx * Lr * u, p0[1] + dy * Lr * u, p0[2] * (1 - u) * (1 - u) + 0.13 * Math.sin(u * PI) - 0.05 * u], 8);
        tubeAlong(B, path, u => lerp(0.2, 0.03, u), ID.BARK, { nv: 7, a: () => 0.02, e: (u, v) => v }); }
      // the back arch: two thinner roots following the trunks a step behind (the doorway a short tunnel of roots), tied to them by crossing roots
      for (const s of [-1, 1]) { for (let k = 0; k < 2; k++) { const path = curve(t => { const p = guide(s, lerp(0.02, 0.99, t)); return [p[0] * (1.04 + 0.04 * k) + Math.sin(t * 17 + k * 2) * 0.05, -0.62 - 0.12 * k, p[2] * (1.0 + 0.02 * k)]; }, Math.round(24 * q) + 8);
          tubeAlong(B, path, (u, v) => lerp(0.17, 0.07, u) * (1 + 0.05 * Math.sin(v * TAU * 3 + u * 30)), ID.BARK, { nv: 8, a: u => u, e: (u, v) => v }); }
        for (let i = 0; i < 5; i++) { const t = 0.12 + i * 0.19, f = guide(s, t); tubeAlong(B, curve(u => [f[0] * (1 + 0.06 * Math.sin(u * PI)) + s * 0.05, lerp(0.05, -0.64, u), f[2] + Math.sin(u * PI) * 0.12], 6), u => 0.075 - 0.02 * Math.sin(u * PI), ID.BARK, { nv: 6, a: () => t, e: (u, v) => v }); } }
      // vines spiralling round the trunks (outside the strands), leaves along them, blossoms in clusters
      const leaf = (p, d, side, sz) => { const n2 = nrm(cross(d, side)), nu = Math.round(5 * q) + 3;
        B.surf((u, v) => { const x = v * 2 - 1, w = sz * 0.42 * Math.sin(PI * Math.pow(u, 0.8)), fold = Math.abs(x) * w * 0.35, curl = -u * u * sz * 0.25; return add(add(p, mul(d, u * sz)), add(mul(side, x * w), mul(n2, fold + curl))); }, nu, 4, () => ID.LEAF, { a: u => u, e: (u, v) => v }); };
      const blossom = (p, n2, sz) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, t1 = nrm(cross(n2, [0, 0, 1])), t2 = cross(n2, t1), d = add(mul(t1, Math.cos(a)), mul(t2, Math.sin(a)));
          B.push(d, cross(n2, d), n2, add(p, mul(d, sz * 0.55))); B.ell([0, 0, 0], [sz * 0.6, sz * 0.38, sz * 0.12], ID.BLOS, { seg: 7, rings: 3 }); B.pop(); } B.sph(add(p, mul(n2, sz * 0.12)), sz * 0.22, ID.HEART, 6); };
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const n = Math.round(44 * q) + 14, ph0 = k * PI + s, tw = 3.6 * TAU;
        const vp = t => { const p = guide(s, t), T = tang(s, t), N = nrm(cross(T, [0, 1, 0])), Bn = cross(T, N), rr = lerp(0.56, 0.26, t), a = ph0 + tw * t; return add(p, add(mul(N, Math.cos(a) * rr), mul(Bn, Math.sin(a) * rr))); };
        tubeAlong(B, curve(t => vp(lerp(0.03, 0.97, t)), n), 0.036, ID.VINE, { nv: 6 });
        for (let i = 1; i < 13; i++) { const t = lerp(0.05, 0.95, i / 13) + Rn() * 0.02, p = vp(t), c = guide(s, t), out2 = nrm(sub(p, c)), T = tang(s, t), d = nrm(add(add(out2, mul(T, 0.5)), [0, 0.25, 0])), side = nrm(cross(d, T));
          leaf(p, d, side, 0.3 + Rn() * 0.12); if (i % 3 === (k + 1) % 3) blossom(add(p, mul(out2, 0.08)), nrm(add(out2, [0, 0.6, 0.2])), 0.13 + Rn() * 0.04); } }
      // aerial roots hanging from the crown, in front and behind
      for (let i = 0; i < 7; i++) { const x = lerp(-1.3, 1.3, i / 6) + (Rn() - 0.5) * 0.2, y = (i % 2 ? -0.28 : 0.3), top = guide(x < 0 ? -1 : 1, lerp(0.95, 0.7, Math.abs(x) / 1.5)), z0 = top[2] - 0.05, Lr = 0.5 + Rn() * 0.7;
        if (Math.abs(x) > 1.05 && y > 0) continue;
        tubeAlong(B, curve(u => [x + Math.sin(u * 3 + i) * 0.05, y, z0 - u * Lr], 6), u => lerp(0.04, 0.012, u), ID.BARK, { nv: 5, a: () => 0.9, e: (u, v) => v }); }
      // broad orchid leaves fanned behind the crown
      for (let i = 0; i < 5; i++) { const a = PI * (0.18 + i * 0.16), d = nrm([Math.cos(a), -0.35, Math.sin(a) * 0.8]); leaf([0, -0.2, 5.0], d, nrm(cross(d, [0, 1, 0.2])), 1.05 + (i % 2) * 0.25); }
      // small buds beside the orchid and blossom clusters on the roots' shoulders
      for (const s of [-1, 1]) { B.ell([s * 0.75, 0.3, 5.05], [0.1, 0.1, 0.16], ID.SEPAL, { seg: 8, rings: 5 }); B.ell([s * 1.0, 0.2, 4.85], [0.08, 0.08, 0.13], ID.SEPAL, { seg: 8, rings: 5 });
        blossom(add(guide(s, 0.12), [s * 0.1, 0.32, 0.1]), nrm([s * 0.3, 0.8, 0.5]), 0.17); }
      // the orchid's column (gold-white) and its stem into the crown
      B.ell(add(OC, mul(OF, 0.1)), [0.1, 0.1, 0.16], ID.COLUMN, { seg: 10, rings: 6 }); tubeAlong(B, [[0, 0.1, 5.0], [0, 0.25, 5.15], add(OC, mul(OF, -0.05))], 0.07, ID.VINE, { nv: 6 });
      out.parts.push({ name: 'body', mesh: B.done(), kind: 'body' });
      ORCH.forEach(([kind, a, Lp, Wp, delay], i) => { const P = petal(q, kind, a, Lp, Wp, i * 1.7); out.parts.push({ name: kind + i, mesh: P.mesh, kind: 'petal', hinge: P.wd, base: P.base, dir: P.dir, delay, ptype: kind }); });
      out.card = cardMesh(ap); return out; }
    /* the pose: each petal folded forward over the column (a bud) until its turn, then unfurling */
    function items(M, u, o) { const L = [], Y = o.Y;
      for (const p of M.parts) { let P = { R: I3(), o: [0, 0, 0] }, glow = o.glow;
        if (p.kind === 'petal') { const v = ease((u - p.delay) / 0.45), fold = (p.ptype === 'lip' ? 1.0 : 1.35) * (1 - v), Q = rot(p.hinge, -fold), Sz = 0.55 + 0.45 * v;
          const Qs = mm(Q, [[Sz, 0, 0], [0, Sz, 0], [0, 0, Sz]]); P = about(Qs, p.base); glow = o.glow * (0.4 + 0.6 * v); }
        L.push({ mesh: p.mesh, R: mm(Y, P.R), o: mv(Y, P.o), glow, kind: 0, wear: 0.5 }); }
      return L; }
    return { build, items, ap, h: 6.5 }; })();

  /* ======================= SADNESS ======================= */
  const SA = (() => { const H = 5.95, ZB = 0.5;
    const half = (s, u) => { const p = bez([0, 0, H], [s * 2.1, 0, H * 0.46], [s * 1.62, 0, ZB], [0, 0, ZB], u); return p; };
    const tan2 = (s, u) => nrm(sub(half(s, Math.min(1, u + 0.005)), half(s, Math.max(0, u - 0.005))));
    // the outward normal of the outline in the x-z plane at u (away from the opening)
    const outN = (s, u) => { const T = tan2(s, u); return mul([T[2], 0, -T[0]], -s); };
    const edge = (s, u, off, y) => { const p = half(s, u), n = outN(s, u); return [p[0] + n[0] * off, y, p[2] + n[2] * off]; };
    // the aperture: the sleeve's back edge (the portal deep in the glass)
    const ap = []; for (let i = 0; i <= 20; i++) ap.push(edge(-1, i / 20, -0.27, -0.55)); for (let i = 19; i >= 1; i--) ap.push(edge(1, i / 20, -0.27, -0.55));
    function build(q) { const out = { parts: [] }, B = GLM.builder(q), n = Math.round(30 * q) + 12, Rn = rnd(4441);
      // the plinth: a wet slate slab, a polished upper step with silver trim, the front step; the threshold a basin sunk in the glass's foot
      B.box([0, -0.1, 0.08], [2.1, 1.05, 0.08], 0.05, ID.SLATE); B.box([0, -0.05, 0.25], [1.6, 0.72, 0.09], 0.05, ID.PLINTH); B.box([0, 1.1, 0.045], [1.5, 0.2, 0.045], 0.035, ID.SLATE);
      B.box([0, 0.675, 0.345], [1.58, 0.014, 0.014], 0, ID.SILVER); B.box([0, 0.96, 0.16], [2.05, 0.012, 0.012], 0, ID.SILVER);
      for (const s of [-1, 1]) { B.ell([s * 1.35, 0.55, 0.34], [0.12, 0.12, 0.09], ID.SILVER, { seg: 10, rings: 4, th1: PI / 2 }); B.sph([s * 1.35, 0.55, 0.41], 0.055, ID.GEM, 8); }
      // the frame: a silver moulding swept along each half of the tear (a groove on its face, a bead on its outer side)
      const prof = (u, v) => { const ph = v * TAU, c = Math.cos(ph), sn = Math.sin(ph); let o = 0.25 * Math.sign(c) * Math.abs(c) ** 0.55, y = 0.34 * Math.sign(sn) * Math.abs(sn) ** 0.55;
        if (sn > 0) y -= 0.05 * Math.exp(-sq((o - 0.02) / 0.045)); if (c > 0) o += 0.04 * Math.exp(-sq(y / 0.06)); return [o, y]; };
      for (const s of [-1, 1]) B.surf((u, v) => { const [o, y] = prof(0, v); return edge(s, lerp(0.015, 1, u), o, y); }, n, 22, (u, v) => (Math.sin(v * TAU) > 0.55 ? ID.ENGR : ID.SILVER), { flip: s > 0, a: u => u });
      // the deep glass sleeve: from the frame's inner edge back to the portal, narrowing a little
      { const ring = (y, off) => { const P = []; for (let i = 0; i <= n; i++) P.push(edge(-1, i / n, off, y)); for (let i = n - 1; i >= 0; i--) P.push(edge(1, i / n, off, y)); return P; };
        const R0 = ring(0.16, -0.2), R1 = ring(-0.58, -0.3), m = R0.length - 1, nv = 4;
        B.surf((u, v) => { const i = Math.round(u * m); return add(mul(R0[i], 1 - v), mul(R1[i], v)); }, m, nv, () => ID.SLEEVE, { a: (u, v) => v, flip: false }); out.sleeveN = m; }
      // beads along the moulding: one on the inner front edge, one round the outside
      for (const s of [-1, 1]) { tubeAlong(B, curve(u => edge(s, lerp(0.06, 1, u), -0.25, 0.3), n), 0.04, ID.SILVER, { nv: 6, up0: [0, 1, 0] }); tubeAlong(B, curve(u => edge(s, lerp(0.06, 1, u), 0.29, 0.1), n), 0.045, ID.SILVER, { nv: 6, up0: [0, 1, 0] });
        for (let i = 1; i < 7; i++) { const q2 = edge(s, i / 7, 0.33, 0.12); B.sph(q2, 0.055, ID.GEM, 8); } }
      // scrolls of silver on the sides (spirals), sapphires at their hearts; small curls lower down
      const scroll = (c, s, R0, turns, r0, gem) => { const path = curve(u => { const a = PI * 0.5 + s * u * turns * TAU, r = R0 * (1 - u * 0.8); return [c[0] + s * Math.cos(a) * r * -1, c[1], c[2] + Math.sin(a) * r]; }, Math.round(26 * q) + 8);
        tubeAlong(B, path, u => r0 * (1 - u * 0.55), ID.SILVER, { nv: 7 }); if (gem) { B.sph([c[0], c[1] + 0.05, c[2]], R0 * 0.2, ID.GEM, 10); B.tor([c[0], c[1] + 0.03, c[2]], R0 * 0.24, 0.022, ID.SILVER, { seg: 14, rseg: 4 }); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [c[0], c[1] + 0.03, c[2]]); B.tor([0, 0, 0], R0 * 0.24, 0.022, ID.SILVER, { seg: 14, rseg: 4 }); B.pop(); } };
      for (const s of [-1, 1]) { scroll([s * 1.92, 0.02, 3.05], s, 0.46, 1.3, 0.07, true); scroll([s * 1.78, 0.02, 1.45], -s, 0.3, 1.1, 0.05, false); scroll([s * 1.3, 0.02, 4.6], s, 0.24, 1.0, 0.045, false); }
      // the finial at the tip (a silver bud on a stem) and the drop hanging inside the tip
      B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0], [0, 0, H - 0.42]); B.lathe([[0, 0.06], [0.12, 0.3], [0.3, 0.33], [0.46, 0.26], [0.6, 0.17], [0.74, 0.21], [0.9, 0.14], [1.06, 0.05], [1.16, 0.005]], ID.SILVER, { seg: 16 }); B.pop();
      B.sph([0, 0.3, H - 0.05], 0.1, ID.GEM, 10); B.tor([0, 0, H + 0.33], 0.2, 0.035, ID.SILVER, { seg: 16, rseg: 5 });
      B.ell([0, 0.02, H - 0.92], [0.17, 0.17, 0.24], ID.DROP, { seg: 14, rings: 8 }); B.spike([0, 0.02, H - 0.74], [0, 0.02, H - 0.42], 0.12, ID.DROP, { seg: 10 }); B.tube([0, 0.02, H - 0.42], [0, 0.02, H - 0.3], 0.03, 0.03, ID.SILVER, { seg: 6 });
      // the back: a silver rib along the outline, two curved struts down to the plinth
      for (const s of [-1, 1]) { tubeAlong(B, curve(u => edge(s, lerp(0.05, 0.98, u), 0.12, -0.4), Math.round(20 * q) + 6), 0.05, ID.SILVER, { nv: 6 });
        const p0 = edge(s, 0.42, 0.05, -0.3), path = curve(u => [lerp(p0[0], s * 1.05, u), lerp(p0[1], -1.0, u) - Math.sin(u * PI) * 0.15, lerp(p0[2], 0.2, u * u)], 10);
        tubeAlong(B, path, u => lerp(0.075, 0.05, u), ID.SILVER, { nv: 7 }); B.ell([s * 1.05, -1.0, 0.16], [0.13, 0.13, 0.08], ID.SILVER, { seg: 10, rings: 4, th1: PI / 2 }); }
      out.parts.push({ name: 'body', mesh: B.done(), kind: 'body' });
      // the convex pane in front (see-through: drawn last)
      { const Bp = GLM.builder(q), ringP = []; for (let i = 0; i <= n; i++) ringP.push(edge(-1, i / n, -0.18, 0.12)); for (let i = n - 1; i >= 0; i--) ringP.push(edge(1, i / n, -0.18, 0.12));
        const m = ringP.length - 1, c = [0, 0.12, (H + ZB) * 0.46];
        Bp.surf((u, v) => { const p = ringP[Math.round(u * m)], q2 = add(mul(p, 1 - v), mul(c, v)); q2[1] = 0.12 + 0.1 * Math.sin(v * PI / 2); return q2; }, m, 5, () => ID.PANE, { a: (u, v) => v });
        out.parts.push({ name: 'pane', mesh: Bp.done(), kind: 'pane' }); }
      out.card = cardMesh(ap); return out; }
    function items(M, u, o) { const L = [], Y = o.Y;
      for (const p of M.parts) L.push({ mesh: p.mesh, R: mm(Y, I3()), o: [0, 0, 0], glow: o.glow, kind: p.kind === 'body' ? u : u, wear: 0.5 });
      return L; }
    return { build, items, ap, h: H + 0.6 }; })();

  const MOD = { fear: FE, love: LO, sad: SA };
  /* the parts posed: the card first (depth only), the solid parts, the see-through ones last. o = { yaw (extra), glow } */
  function items(id, M, u, o) { o = o || {}; const D = MOD[id], Y = rotZ(YAW[id] + (o.yaw || 0)), L = D.items(M, u, { Y, glow: o.glow == null ? 1 : o.glow });
    const pane = L.filter(it => M.parts.find(p => p.mesh === it.mesh && p.kind === 'pane')), solid = L.filter(it => pane.indexOf(it) < 0);
    return [{ mesh: M.card, R: Y, o: [0, 0, 0], glow: 0, kind: 0, wear: 0, outline: false }].concat(solid, pane); }
  /* the outline of the portal in model space (turned by the door's yaw and the extra yaw) */
  function aperture(id, yaw) { const Y = rotZ(YAW[id] + (yaw || 0)); return MOD[id].ap.map(p => mv(Y, p)); }
  /* the extent over all poses: each part's box, posed at u = 0, 0.5, 1, turned by the yaw (8 corners each) */
  function bound(id, M, yaw) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const p of M.parts) if (!p.box) { const P = p.mesh.pos; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 3) { if (P[i] < x0) x0 = P[i]; if (P[i] > x1) x1 = P[i]; if (P[i + 1] < y0) y0 = P[i + 1]; if (P[i + 1] > y1) y1 = P[i + 1]; if (P[i + 2] < z0) z0 = P[i + 2]; if (P[i + 2] > z1) z1 = P[i + 2]; } p.box = [x0, y0, z0, x1, y1, z1]; }
    for (const u of [0, 0.35, 0.6, 1]) for (const it of items(id, M, u, { yaw })) { const p = M.parts.find(q => q.mesh === it.mesh); if (!p) continue; const bx = p.box;
      for (let k = 0; k < 8; k++) { const c = [bx[k & 1 ? 3 : 0], bx[k & 2 ? 4 : 1], bx[k & 4 ? 5 : 2]], w = add(mv(it.R, c), it.o); for (let j = 0; j < 3; j++) { if (w[j] < b[j]) b[j] = w[j]; if (w[j] > b[j + 3]) b[j + 3] = w[j]; } } }
    return b; }
  function build(id, q) { const M = MOD[id].build(q); M.tris = 0; for (const p of M.parts) M.tris += p.mesh.ntri; return M; }
  return { IDS: ['fear', 'love', 'sad'], YAW, COL, ID, build, items, aperture, bound, ease, mats: ID, rotZ, mv };
})();
if (typeof window !== 'undefined') window.R13_DOORS = R13_DOORS;
