/* ---------- 07 · NACRECOIL, the pearl river dragon, in three dimensions (fa-boss2; the rules are 30g7's and are not touched here) ----------
   A long body on one continuous curve: the ground path is the trail the rules keep (where the head has been), so what is drawn lies where
   it lay; over it the neck lifts the head, low arches travel down the body and stand still on the ground as it glides (a snake's own way),
   and every coil between them presses on the sand. The glowing pearl leads in its gold cradle at the jaw, two whiskers are ropes that lag
   behind the face, teal and gold fins trail.
   Bind pose: the spine straight along -x from the head's joint (the origin), z the back. Three parts: the body (41 spine bones), the fins,
   the head with the whiskers and the pearl. Materials 200-207 (below). */
const AF_NACRE = (() => {
  const { sin, cos, max, min, pow, abs, sqrt, atan2, hypot, PI, TAU, GY, cl, lerp, ss, hash, angd, add, sub, mul, dot, cross, nrm, mix, tab, bez, dirM, blink, floor } = AF_B2;
  const HIDE = 200, NAC = 201, GOLD = 202, FIN = 203, IVO = 204, PEARL = 205, EYE = 206, MOUTH = 207;
  const L = 8.2, NS = 41, SEG = L / (NS - 1);
  /* half width of the body at s tiles behind the head's joint */
  const RT = [[0, 0.33], [0.5, 0.35], [1.2, 0.42], [2.2, 0.5], [3.4, 0.51], [4.6, 0.44], [5.8, 0.33], [6.9, 0.21], [7.7, 0.12], [8.2, 0.05]], rad = s => tab(RT, s)[1];
  /* ---- the bones ---- */
  const SP = 0, HD = NS, JW = HD + 1, PR = HD + 2, LD = HD + 3, PQ = HD + 5, WK = HD + 7, NW = 10, FN = WK + 2 * NW;
  /* the fins: where on the body (s), how far round from the back (phi), length, root chord, rays, layback; pairs are mirrored. The last lone
     fin is the one that stands up before Sluice; the two tail lobes stream behind */
  const FINS = []; let nf = 0;
  const fin = (s, phi, len, ch, nr, back, nb, o) => { FINS.push(Object.assign({ s, phi, L: len, ch, nr, back, nb, i: FINS.length, b: FN + nf }, o || {})); nf += nb; };
  fin(0.75, 0.55, 1.75, 0.7, 5, 1.0, 3); fin(2.8, -0.75, 1.9, 0.9, 5, 1.0, 3); fin(4.7, 0.75, 1.5, 0.8, 5, 1.0, 2); fin(6.45, -0.1, 1.25, 0.7, 4, 0.8, 2, { last: 1 });
  for (const g of [1, -1]) { fin(1.05, 1.55 * g, 2.3, 0.7, 6, 1.12, 3, { pair: g }); fin(3.75, 1.4 * g, 1.6, 0.7, 5, 1.0, 2, { pair: g }); fin(5.65, 1.4 * g, 1.1, 0.5, 4, 1.05, 2, { pair: g }); fin(7.9, 0.85 * g, 3.3, 0.4, 6, 1.24, 3, { pair: g, tail: 1 }); }
  /* the frill of the head: three a side, on the skull */
  for (const g of [1, -1]) { fin(0, 0.95 * g, 1.2, 0.36, 4, 1.12, 2, { pair: g, hd: [-0.12, 0.34 * g, 0.24] }); fin(0, 1.5 * g, 1.2, 0.4, 5, 1.02, 2, { pair: g, hd: [0.02, 0.46 * g, 0.04] }); fin(0, 2.0 * g, 0.8, 0.32, 3, 0.95, 2, { pair: g, hd: [0.04, 0.4 * g, -0.14] }); }
  const NB = FN + nf, FJ = [0, 0.3, 0.62];       // (where along its length a fin's bones stand)
  const PC = [1.7, 0, -0.14], PRAD = 0.35;
  function rest(F) { const R = F.rest, set = (i, x, y, z) => { R[i * 3] = x; R[i * 3 + 1] = y; R[i * 3 + 2] = z; };
    for (let i = 0; i < NS; i++) set(SP + i, -i * SEG, 0, 0); set(HD, 0, 0, 0); set(JW, 0.16, 0, -0.12); set(PR, PC[0], PC[1], PC[2]); set(PQ, 0, 0, 0); set(PQ + 1, 0, 0, 0); set(LD, 0.52, -0.39, 0.2); set(LD + 1, 0.52, 0.39, 0.2);
    for (let i = 0; i < 2 * NW; i++) set(WK + i, -(i % NW) * 0.3, 0, 0); for (const f of FINS) for (let j = 0; j < f.nb; j++) set(f.b + j, -FJ[j] * f.L * sin(f.back + 0.25 * FJ[j]), 0, FJ[j] * f.L * cos(f.back + 0.25 * FJ[j])); }

  /* ================= the meshes ================= */
  const onSpine = p => { const f = cl(-p[0] / SEG, 0, NS - 1.001), i = floor(f); return [SP + i, SP + i + 1, f - i]; };
  /* a point on the body's skin: s along, a round from the back, d above it */
  const skin = (s, a, d) => { const r = rad(cl(s, 0, L)), c = cos(a); return [-s, (r + d) * AF_B2.se(sin(a), 2.15), (r * (c > 0 ? 1 : 0.9) + d) * AF_B2.se(c, 2.15)]; };
  function buildBody(G) {
    G.on(onSpine, () => {
      const S = RT.map(([s, r]) => [-s, 0, r, r, r * 0.9, 2.15]).reverse();
      G.loft(S, 68, 16, HIDE, { a: u => (1 - u) * L });
      /* the mother-of-pearl of the back: pointed plates laid like tiles, each rimmed in gold, its tip a little up */
      const pl = (s0, a0, len, ha, lift, rim, nu, nv, sd) => { const at = (u, q) => { const w = pow(sin(PI * (0.24 + 0.76 * u)), 0.8) * (1 - 0.15 * u); return skin(s0 + len * (u - 0.1 * abs(q) * u), a0 + ha * w * q, 0.018 + lift * u * u + 0.03 * (1 - q * q) * sin(PI * u)); };
        G.sheet((u, v) => at(u, v * 2 - 1), G.n(nu), G.n(nv), NAC, { out: [0, sin(a0), cos(a0)], a: u => u * 0.98 + sd, x: (u, v) => abs(v * 2 - 1) });
        const P = [], K = G.n(5); for (let i = 0; i <= K; i++) P.push(at(0.12 + 0.88 * i / K, -1)); for (let i = K - 1; i >= 0; i--) P.push(at(0.12 + 0.88 * i / K, 1)); G.wire(P, () => rim, GOLD, 3, { up: [0, sin(a0), cos(a0)] }); };
      for (let i = 0; i < 21; i++) { const s = 0.3 + i * 0.355, r = rad(s); pl(s, 0, 0.78 * (0.6 + 0.8 * r), 0.44, 0.1 * (0.5 + r), 0.016 + 0.018 * r, 4, 4, i); }
      /* the breast: long chevrons down the sides of the neck and at the great bends */
      for (const g of [1, -1]) { for (let i = 0; i < 4; i++) pl(0.35 + i * 0.42, g * 1.72, 0.78, 0.42, 0.05, 0.022, 4, 3, 30 + i); for (let i = 0; i < 3; i++) pl(3.0 + i * 0.5, g * 1.5, 0.62, 0.3, 0.04, 0.018, 3, 2, 40 + i); }
    }); }
  /* a fin about its own root: x back is minus, z out along it, y its face. A narrow root opens into a long veil: rays of uneven length, deep ragged scallops between them, the whole lying back */
  function finShape(f) { const n = f.nr, big = f.L > 1.5, sp = f.tail ? 0.5 : big ? 0.66 : 0.8, ray = k => (k === 0 ? 1 : (1 - (f.tail ? 0.52 : 0.62) * pow(k / n, 0.62)) * (0.9 + 0.18 * hash(f.i * 7 + k * 3)));
    return (u, v) => { const x = v * n, k = min(n - 1, floor(x)), e = x - k, rl = lerp(ray(k), ray(k + 1), e), cut = (0.13 + 0.17 * hash(f.i * 5 + k)) * pow(sin(PI * e), 0.75) * ss(0.35, 1, u), th = f.back - sp * 0.5 + sp * (0.25 + 0.75 * ss(0, 0.6, u)) * v, l = f.L * rl * (1 - cut) * u, a = th + (0.5 - 0.3 * v) * u * u; return [f.ch * (0.5 - v) * (1 - 0.85 * u) - l * sin(a), (0.07 * sin(x * PI) * u + (f.pair && !f.tail ? 0.2 * f.pair : f.pair || 1) * (0.05 * u + 0.17 * u * u) + 0.06 * sin(u * 5 + v * 3) * u) * f.L * 0.6, l * cos(a)]; }; }
  function buildFin(G, f) { const A = f.b, n = f.nr, big = f.L > 1.5, at = finShape(f);
    G.on(() => { const h = G.u; for (let j = f.nb - 1; j > 0; j--) if (h > FJ[j] - 0.15 || j === 1) return [A + j - 1, A + j, ss(FJ[j] - 0.16, FJ[j] + 0.16, h)]; }, () => {
      G.sheet(at, G.n(big ? 9 : 6), n * (G.q > 0.8 && big ? 3 : 2), FIN, { e: (u, v) => v * n + f.i * 8, a: u => u, x: (u, v) => v, out: [0, 1, 0] });
      const E = [], m = big ? 9 : 6; for (let i = 0; i <= m; i++) E.push(at(i / m, 0)); G.wire(E, u => 0.042 * pow(1 - u, 0.8) + 0.006, GOLD, 4);     // (the leading spine)
      for (let k = 1; k < n; k++) { const Q = []; for (let i = 0; i <= 4; i++) Q.push(at(i / 4 * 0.99, k / n)); G.wire(Q, u => 0.019 * (1 - u) + 0.004, GOLD, 3); }
    }, () => G.u * G.u); }
  /* the skull, side by side: [x, z, half width, up, down, squareness] */
  const SK = [[-0.45, 0.0, 0.32, 0.29, 0.28, 2.2], [-0.16, 0.04, 0.5, 0.35, 0.28, 2.1], [0.14, 0.06, 0.57, 0.35, 0.24, 2.2], [0.42, 0.05, 0.47, 0.29, 0.18, 2.4], [0.7, 0.0, 0.31, 0.2, 0.14, 2.6], [1.04, -0.02, 0.235, 0.165, 0.12, 2.6], [1.28, 0.01, 0.275, 0.2, 0.12, 2.4], [1.45, 0.02, 0.2, 0.17, 0.11, 2.2], [1.545, 0.01, 0.03, 0.03, 0.03, 2]];
  const JS = [[0.0, -0.17, 0.33, 0.04, 0.15, 2.4], [0.35, -0.18, 0.31, 0.03, 0.14, 2.4], [0.75, -0.17, 0.23, 0.03, 0.1, 2.4], [1.1, -0.165, 0.2, 0.03, 0.09, 2.4], [1.32, -0.16, 0.15, 0.03, 0.08, 2.2], [1.42, -0.16, 0.02, 0.02, 0.02, 2]];
  function buildHead(G) {
    G.on(HD, () => {
      G.loft(SK, 20, 16, HIDE, { a: u => 20 + u * 2, d: (x, a) => 1 + 0.05 * sin(x * 9) * max(0, cos(a)) });
      /* the brow: a gold blade over each eye running back into the great horns; lesser spines under them */
      for (const g of [1, -1]) {
        G.horn([[0.98, 0.13 * g, 0.16], [0.7, 0.22 * g, 0.4], [0.24, 0.36 * g, 0.5], [-0.4, 0.44 * g, 0.54]], 0.042, GOLD, 9, 5, { pw: 0.75, tin: 0.35, flat: 0.7 });
        G.horn([[0.12, 0.27 * g, 0.36], [-0.5, 0.42 * g, 0.52], [-1.05, 0.62 * g, 0.42], [-1.5, 0.56 * g, 0.94]], 0.088, GOLD, 12, 7, { pw: 1.05, tin: 0.1, flat: 0.8 });
        G.horn([[-0.02, 0.38 * g, 0.24], [-0.5, 0.62 * g, 0.3], [-0.85, 0.82 * g, 0.2], [-1.25, 0.92 * g, 0.5]], 0.058, GOLD, 9, 5, { pw: 1.05, tin: 0.15 });
        G.horn([[-0.5, 0.42 * g, 0.5], [-0.72, 0.4 * g, 0.72], [-0.92, 0.45 * g, 0.86], [-1.02, 0.42 * g, 1.06]], 0.042, GOLD, 6, 4);
        G.horn([[0.05, 0.42 * g, -0.06], [-0.35, 0.62 * g, -0.12], [-0.6, 0.72 * g, -0.22], [-0.85, 0.7 * g, -0.14]], 0.05, GOLD, 7, 5, { tin: 0.2 });
        /* the brow ridge over the eye, the round of the cheek */
        G.ell([0.4, 0.31 * g, 0.31], [0.3, 0.1, 0.08], HIDE, 11, 6, 0.1); G.ell([0.1, 0.47 * g, -0.02], [0.3, 0.17, 0.17], HIDE, 11, 6, 0.2);
        /* the mane: long blades that stream from behind the cheek, dark at the root, pale at the tip */
        for (let i = 0; i < 9; i++) { const h = hash(i * 3 + 1), a = lerp(-0.5, 1.35, i / 8); G.blade([-0.1 - 0.07 * (i % 3), (0.2 + 0.32 * cos(a - 0.45)) * g, 0.06 + 0.32 * sin(a)], [-1, (0.62 - 0.32 * sin(max(0, a)) + 0.2 * h) * g, 0.34 * sin(a) + 0.12 * h], [0.1, 0.8 * cos(a) * g, 1], 0.72 + 0.36 * h, 0.07, IVO + 0.3, { nu: 5, nv: 1, bend: -0.12 - 0.1 * h, side: 0.12 * g, prof: u => pow(sin(PI * (0.12 + 0.88 * u)), 0.6) * (1 - 0.3 * u) }); }
        /* cheek plates of nacre, the ivory beard under them */
        for (let i = 0; i < 3; i++) G.blade([0.4 - 0.22 * i, (0.44 + 0.06 * i) * g, -0.02 + 0.1 * i], [-1, (0.62 - 0.1 * i) * g, 0.12 * i], [0.1, g, 0.6], 0.62, 0.15, NAC, { nu: 4, nv: 2, lift: 0.06, a: u => u + 50 + i, rim: 0.013, rm: GOLD, rn: 4 });
        for (let i = 0; i < 5; i++) G.blade([0.5 - 0.17 * i, (0.3 + 0.02 * i) * g, -0.16], [-1, (0.2 + 0.16 * i) * g, -0.55 + 0.05 * i], [0.2, g, -0.2], 0.42 + 0.06 * i, 0.055, IVO, { nu: 4, nv: 1, bend: 0.08 });
        /* the eye in its socket, a gold ring round it */
        G.ell([0.52, 0.39 * g, 0.2], [0.155, 0.085, 0.12], EYE, 12, 8); { const R = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; R.push([0.52 + 0.175 * cos(a) - 0.02 * sin(a), (0.432 - 0.055 * sin(a)) * g, 0.2 + 0.125 * sin(a)]); } G.wire(R, () => 0.018, GOLD, 4); }
        /* the nostril's curl, the upper lip, the fangs */
        G.ell([1.32, 0.13 * g, 0.18], [0.13, 0.085, 0.075], HIDE, 9, 6); G.ell([1.41, 0.16 * g, 0.185], [0.045, 0.045, 0.035], MOUTH, 6, 4);
        for (let i = 0; i < 6; i++) { const x = 1.34 - i * 0.16, w = tab(SK, x)[2] * 0.88; G.horn([[x, w * g, -0.08], [x + 0.02, (w + 0.02) * g, -0.13], [x, (w + 0.01) * g, -0.19], [x - 0.04, w * g, -0.23 - (i === 0 ? 0.08 : 0)]], i === 0 ? 0.034 : 0.024, IVO, 3, 4); } }
      /* the crest: a row of nacre leaves from the snout to the nape */
      for (let i = 0; i < 5; i++) G.blade([0.95 - i * 0.28, 0, tab(SK, 0.95 - i * 0.28)[3] + tab(SK, 0.95 - i * 0.28)[1] + 0.012], [-1, 0, [0.55, 0.5, 0.34, 0.24, 0.24][i]], [0, 0, 1], 0.42 + 0.05 * i, 0.1 + 0.03 * i, NAC, { nu: 4, nv: 4, cup: 0.3, a: u => u + 60 + i, rim: 0.014, rm: GOLD, rn: 4 });
      G.loft([[0.0, -0.13, 0.28, 0.03, 0.03], [0.6, -0.12, 0.24, 0.02, 0.03], [1.36, -0.1, 0.16, 0.02, 0.02]], 5, 8, MOUTH);
    });
    G.on(JW, () => {
      G.loft(JS, 14, 14, HIDE, { a: u => 24 + u * 2, e: (u, v) => 0.62 + 0.38 * abs(v * 2 - 1) }); G.loft([[0.1, -0.155, 0.24, 0.03, 0.02], [0.7, -0.15, 0.17, 0.035, 0.02], [1.22, -0.145, 0.08, 0.03, 0.02]], 6, 8, MOUTH);
      for (const g of [1, -1]) { for (let i = 0; i < 5; i++) { const x = 1.26 - i * 0.17, w = tab(JS, x)[2] * 0.85; G.horn([[x, w * g, -0.14], [x, (w + 0.015) * g, -0.09], [x - 0.01, w * g, -0.04], [x - 0.03, w * g, i === 0 ? 0.05 : 0.0]], 0.022, IVO, 3, 4); }
        /* the cradle: gold claws from the chin round the pearl, their tips curling away */
        G.horn([[1.12, 0.14 * g, -0.2], [1.3, 0.5 * g, -0.29], [1.85, 0.52 * g, -0.29], [2.07, 0.2 * g, -0.08]], 0.06, GOLD, 9, 5, { pw: 0.55 }); G.horn([[1.14, 0.1 * g, -0.22], [1.3, 0.24 * g, -0.6], [1.72, 0.28 * g, -0.68], [1.99, 0.15 * g, -0.52]], 0.05, GOLD, 8, 5, { pw: 0.6 });
        G.horn([[1.5, 0.42 * g, -0.28], [1.62, 0.52 * g, -0.28], [1.66, 0.62 * g, -0.2], [1.58, 0.7 * g, -0.08]], 0.035, GOLD, 5, 4);
        for (let i = 0; i < 3; i++) G.blade([0.95 - 0.22 * i, 0.15 * g, -0.25], [-0.9, 0.18 * g, -0.8], [0.4, 0.6 * g, -0.4], 0.36 + 0.05 * i, 0.05, IVO, { nu: 3, nv: 1, bend: 0.06 }); }
    });
    G.on(PR, () => G.ell(PC, [PRAD, PRAD, PRAD], PEARL, 24, 15)); for (const k of [0, 1]) G.on(PQ + k, () => G.ell([0, 0, 0], [PRAD * 0.8, PRAD * 0.8, PRAD * 0.8], PEARL, 14, 9));     // (its two reflections: Pearl volley)
    for (let k = 0; k < 2; k++) { const g = k ? 1 : -1, z = 0.2; G.on(LD + k, () => { G.sheet((u, v) => { const a = -0.25 + u * (PI + 0.5), b = lerp(0.02, 0.5, v) * PI; return [0.52 - 0.168 * cos(a) * sin(b), (0.39 + 0.098 * cos(b)) * g, z + 0.002 + 0.132 * sin(a) * sin(b)]; }, 7, 4, HIDE, { out: [0, g, 0], e: () => 0.05, a: () => 20.5 }); });
    } }
  /* the whiskers: two ropes of ten bones, a part of their own (see-through, so without the ink line that made cords of them), tapering to nothing */
  function buildWhiskers(G) { for (let k = 0; k < 2; k++) {
      G.on(p => { const f = cl(-p[0] / 0.3, 0, NW - 1.001), i = floor(f); return [WK + k * NW + i, WK + k * NW + i + 1, f - i]; }, () => { const P = []; for (let i = 0; i <= 27; i++) P.push([-i * 0.1, 0, 0]); G.wire(P, u => 0.023 * pow(1 - u, 1.15) + 0.0008, IVO + 0.2, 4, { a: u => u }); }); }
  }

  /* ================= what the surfaces are (AF_ART materials). f0 = (water on it, health lost 0..1, the pearl's glow, a blow's flash), f1 = (motion, 0 on land .. 1 in water) ================= */
  if (typeof AF_ART !== 'undefined') {
    /* cracks and chips that come with the wounds: two steps, at 65% and at 30% */
    const HURT = `float hk=sm(.33,.38,s.f0.y)*.55+sm(.68,.73,s.f0.y)*.45;float ck=0.;if(hk>.01){float w=rg(s.p.xy*2.3+s.p.z*1.7);ck=sm(.80-.10*hk,.86,w)*hk;}`;
    /* rows of scales laid like tiles, the head's side over the tail's: id, how far out to the rim (d), and their height */
    const SC = `vec2 g=vec2(s.q.x*5.4,s.q.y*9.);float d=1.,hs=0.;vec2 ci=vec2(0.);for(int k=1;k>=0;k--){float i=floor(g.x)-float(k),y=g.y-.5*mod(i,2.),j=floor(y);vec2 e=vec2(g.x-i,y-j-.5);float r=e.x*e.x/1.95+e.y*e.y/.30;if(r<1.){d=r;ci=vec2(i,j);hs=e.x;break;}}`;
    AF_ART.mat(200, { n: 'river hide: wet teal scales, a gold seam, a cream belly of broad scutes', g: `${SC}${HURT}
      float f=fine(s,5.4),v=s.q.y,nv=sat(dot(s.n,s.v)),rnd=h21(ci+3.);float bel=sm(.615,.64,v),seam=(1.-sm(.0,.022,abs(v-.615)));
      vec3 deep=lin(vec3(.0,.08,.12)),mid=lin(vec3(.0,.21,.24)),hi=lin(vec3(.02,.52,.48));
      float hue1=fract(rnd*1.7+s.q.x*.31);vec3 t=mix(deep,mid,sat(.35+.75*rnd*f+.35*(1.-f)-.5*v));t=mix(t,hi,.55*sm(.45,.95,sat(hs/1.35))*f*(.4+.6*rnd));t=mix(t,lin(vec3(.16,.34,.66)),.22*sm(.55,1.,sin(s.q.x*2.1+nv*4.+rnd*2.5))*f);
      t*=mix(1.,.34,sm(.72,1.,d)*f);t+=lin(vec3(.35,.80,.70))*.13*sm(.42,.62,d)*(1.-sm(.66,.80,d))*f;
      /* on land the lit side of him is a step lighter and greener, with a clean pale edge all round; in water he stays the dark thing in it */
      float ld=1.-s.f1.y,lit=sat(dot(s.n,vec3(-.60,-.14,.79))*.75+.35);t=mix(t,t*1.45+lin(vec3(.02,.30,.28))*.85,ld*lit);
      float bx=fract(s.q.x*3.6);vec3 b=mix(lin(vec3(.80,.72,.60)),lin(vec3(.97,.94,.86)),sm(.0,.7,bx));b*=mix(1.,.55,1.-sm(.0,.12,bx));b=mix(b,b*vec3(1.05,.93,1.08),sm(.5,.9,vn(s.p*3.)));
      s.a=mix(t,b,bel);s.a=mix(s.a,lin(vec3(.93,.70,.30)),seam);s.me=seam*.9;float h=(1.-bel)*(hs*.030-sm(.7,1.,d)*.018)*f+bel*bx*.014;s.n=bmp(s,h);
      s.a=mix(s.a,lin(vec3(.10,.07,.09)),ck*.85);s.oc=1.-.5*sm(.7,1.,d)*f*(1.-bel)-.4*ck;
      float run=sm(.50,.70,vn(vec2(s.q.x*2.2-s.t*1.1,v*11.))*.6+vn(vec2(s.q.x*6.-s.t*2.,v*23.))*.4)*s.f0.x;s.ro=mix(.38,.12,run)+.2*bel+.4*ck;s.a=mix(s.a,s.a*1.5+vec3(.0,.02,.022),run*.6);s.em=vec3(.5,.66,.66)*run*pow(nv,6.)*.22+s.a*.10*(1.-bel)+s.f0.w*vec3(.5)+lin(vec3(.55,.93,.86))*pow(1.-nv,2.4)*ld*.62*(1.-.5*bel);s.ri=mix(.55,1.1,bel);s.tr=.06;` });
    AF_ART.mat(201, { n: 'mother of pearl: a pearl ground whose colour turns with the eye', g: `${HURT}float nv=sat(dot(s.n,s.v)),u=fract(s.q.x+.001),k=floor(s.q.x);float n1=vn(s.p*vec3(3.1,4.,4.)+k),n2=fb(s.p*6.+k*1.7);float ph=nv*1.15+n1*.75+n2*.35+k*.13+s.t*.035;
      vec3 ir=.5+.5*cos(6.283*(ph+vec3(.0,.36,.68)));vec3 base=mix(lin(vec3(.52,.56,.70)),lin(vec3(.82,.80,.84)),sm(.25,.8,n2));s.a=mix(base,base*(.42+.70*ir),.42)*.88;
      float ln=sin((u*13.+abs(s.q.y)*5.+n1*2.5)*3.14)*.5+.5;s.a*=.90+.14*ln*fine(s,14.);s.a*=mix(.28,1.,sm(.0,.55,u));s.a=mix(s.a,s.a*vec3(.66,.95,.98),sm(.5,1.,abs(s.q.y))*.5);s.n=bmp(s,ln*.004+n2*.012-abs(s.q.y)*abs(s.q.y)*.01);
      s.a=mix(s.a,lin(vec3(.17,.24,.28)),sat(ck*1.3));s.a*=1.-.22*hk;s.ro=.20+.45*ck+.15*hk;s.em=ir*.015*(1.-hk*.7)+s.f0.w*vec3(.5);s.ri=1.6;s.tr=.12;` });
    AF_ART.mat(202, { n: 'river gold: worn pale at its ridges, red-brown in its hollows, ringed near the root of a horn', g: `${HURT}float a=fb(s.p*5.),b=vn(vec2(s.q.x*30.,s.q.y*6.)),rn=sin(s.q.x*42.+a*3.)*fine(s,14.),e=sin(s.q.y*12.566)*.5+.5;s.a=ramp(lin(vec3(.52,.27,.08)),lin(vec3(.88,.60,.18)),lin(vec3(1.,.88,.52)),sat(a*.75+.28*e+.12*rn));s.me=.45;s.ro=.20+.24*b+.3*hk;s.n=bmp(s,b*.003+rn*.004);s.a=mix(s.a,lin(vec3(.24,.16,.10)),ck*.7);s.em=s.a*.07+s.f0.w*vec3(.5);s.ri=1.4;` });
    AF_ART.mat(203, { n: 'fin: a wet membrane between rays, teal at the root, mint, then rose at the edge', v: `float k=x.z;if(k>0.){float a=uTm*3.1+P.x*3.4+P.z*2.2;P.y+=k*(.085*sin(a)+.045*sin(a*2.1+1.7))*f1.x;}`,
      g: `${HURT}float u=sat(s.q.x),r=fract(s.q.y),m=min(r,1.-r),nv=sat(dot(s.n,s.v));float ray=1.-sm(.03,.10,m),fil=(1.-sm(.0,.5,abs(fract(s.q.y*5.)-.5)))*fine(s,9.);float w=vn(vec2(s.q.y*1.3,u*3.));
      vec3 c=mix(lin(vec3(.01,.28,.36)),lin(vec3(.16,.66,.62)),sm(.05,.65,u));c=mix(c,lin(vec3(.72,.70,.86)),sm(.62,1.,u+.34*(w-.5))*.6);c=mix(c,lin(vec3(.86,.96,.95)),sm(.9,1.,u)*.5);vec3 ir=.5+.5*cos(6.283*(nv*.9+u*.8+w*.5+s.t*.03+vec3(0.,.36,.68)));c*=.72+.36*ir;c*=.74+.28*fil;c*=mix(.62,1.,sm(.0,.35,m*2.2+.25*u));
      c=mix(c,lin(vec3(.90,.72,.36)),ray*.55*(1.-u*.6));s.a=c;s.n=bmp(s,ray*.012+sin(r*3.14)*.03*u);s.tr=.7;s.ro=.28;s.em=c*(.05+.05*u)+s.f0.w*vec3(.5);s.ri=1.3;s.sh=.25;float tn=vn(vec2(s.q.y*2.9,u*5.)+3.);if(tn>.80-.10*hk&&u>.62-.25*hk&&m>.10)s.al=0.;if(vn(vec2(s.q.y*9.,u*2.))>1.72-u&&m>.06)s.al=0.;` });
    AF_ART.mat(204, { n: 'ivory: beard, fangs; .2 a whisker: fine, half clear, aqua at its tip; .3 the mane', g: `float u=s.x.y,k=fract(s.id);s.a=mix(lin(vec3(.84,.78,.72)),lin(vec3(1.,.99,.96)),sm(0.,.5,u)*.6+.4*vn(s.p*8.));if(k>.15&&k<.25){s.a=mix(lin(vec3(.86,.90,.88)),lin(vec3(.42,.80,.80)),u);s.tr=.8;s.al=mix(.92,.12,sm(.35,1.,u));}if(k>.25){float st=vn(vec2(u*3.,s.q.y*9.));s.a=mix(lin(vec3(.03,.30,.36)),lin(vec3(.80,.93,.90)),sm(.15,.95,u+.3*(st-.5)));s.tr=.5;}s.ro=.34;s.tr=max(s.tr,.35);s.sh=.3;s.em=s.a*.06+s.f0.w*vec3(.5);s.ri=1.2;` });
    AF_ART.mat(205, { n: 'the pearl: deep layers of light', g: `float nv=sat(dot(s.n,s.v)),n=fb(s.p*3.3+vec3(0.,s.t*.12,0.)),n2=vn(s.p*7.-s.v*.8);vec3 ir=.5+.5*cos(6.283*(nv*1.05+n*.75+s.t*.05+vec3(.02,.36,.66)));vec3 b=mix(lin(vec3(.80,.70,.84)),lin(vec3(.93,.90,.90)),n);s.a=b*(.30+.62*ir)*mix(.55,1.,sm(.1,.7,nv));s.ro=.07;s.tr=.3;s.ri=1.8;
      float g=s.f0.z,wh=sm(.72,1.,g);vec3 co=mix(lin(vec3(.93,.70,.86)),lin(vec3(.62,.88,.90)),sm(.2,.8,ir.g*.6+n*.5));s.a=mix(s.a,co*(.35+.35*ir),.35);s.em=co*(.02+.20*g)*(.4+.6*nv)+lin(vec3(.45,.86,.90))*pow(1.-nv,2.)*(.10+.25*g)+vec3(.75)*sm(.80,.99,n2)*(.04+.12*g)+vec3(1.,.98,.95)*wh*wh*.9+s.f0.w*vec3(.4);` });
    AF_ART.mat(206, { n: 'river eye: a gold iris, a slit', g: `vec2 e=vec2(s.p.x-.52,s.p.z-.20)/vec2(.155,.12);float r=length(e),a=atan(e.y,e.x);vec3 ir=mix(lin(vec3(1.,.90,.32)),lin(vec3(.93,.60,.08)),sm(.3,.9,r));ir*=.75+.5*vn(vec2(a*9.,r*3.));float pu=1.-sm(.10,.16,length(e*vec2(1.,.30)));s.a=mix(ir,vec3(.004,.006,.01),max(pu,sm(.86,1.02,r)));s.ro=.05;s.em=s.a*(1.05+.6*s.f0.z)+vec3(1.)*(1.-sm(.10,.17,length(e-vec2(.26,.34))));s.ri=.3;` });
    AF_ART.mat(207, { n: 'the mouth', g: `float a=fb(s.p*9.);s.a=mix(lin(vec3(.28,.05,.10)),lin(vec3(.72,.28,.33)),a);s.ro=.22;s.tr=.2;s.em=vec3(.25,.6,.65)*s.f0.z*.12;s.ri=.4;` });
  }

  /* ================= the pose ================= */
  /* what each state asks of the body: hz the head's height, hx its reach ahead of the hit circle's middle, pt / yw / rl the head's pitch (down +), yaw and roll,
     jw the jaw, fl the fins' flare, hu the arches' height, q how quickly */
  const POSE = {
    idle: { hz: 1.0, hx: -0.7, pt: 0.14, jw: 0.04, fl: 0.12, hu: 0.32, q: 5 }, walk: { hz: 0.85, hx: -0.62, pt: 0.08, jw: 0.05, fl: 0.08, hu: 0.4, q: 6 }, run: { hz: 0.5, hx: -0.45, pt: 0, jw: 0.1, fl: 0.02, hu: 0.46, q: 7 },
    recover: { hz: 0.8, hx: -0.75, pt: 0.2, jw: 0.12, fl: 0.2, hu: 0.26, q: 4 }, stagger: { hz: 1.25, hx: -1.1, pt: -0.35, yw: 0.5, rl: 0.45, jw: 0.4, fl: 0.75, hu: 0.12, q: 14 }, stun: { hz: 0.6, hx: -0.8, pt: 0.2, rl: 0.28, jw: 0.22, fl: 0.05, hu: 0.08, q: 8 },
    call: { hz: 1.75, hx: -1.15, pt: -0.55, jw: 0.5, fl: 0.9, hu: 0.4, q: 9 }, threat: { hz: 1.85, hx: -1.0, pt: -0.12, jw: 0.52, fl: 1, hu: 0.5, q: 8 }, exposed: { hz: 0.5, hx: -0.7, pt: 0.1, rl: 0.16, jw: 0.24, fl: 0, hu: 0.06, q: 4 },
    t0: { hz: 1.25, hx: -1.35, pt: 0.24, jw: 0.14, fl: 0.55, hu: 0.4, q: 7 }, s0: { hz: 0.52, hx: -0.35, pt: 0.05, jw: 0.55, fl: 0.15, hu: 0.16, q: 24 },
    t1: { hz: 0.75, hx: -0.75, pt: 0.1, jw: 0.08, fl: 0.7, hu: 0.2, q: 6 }, s1: { hz: 0.6, hx: -0.6, pt: 0.05, jw: 0.2, fl: 0.4, hu: 0.06, q: 14 },
    t2: { hz: 1.3, hx: -0.95, pt: -0.1, jw: 0.3, fl: 0.6, hu: 0.36, q: 6 }, s2: { hz: 1.15, hx: -0.7, pt: 0.12, jw: 0.4, fl: 0.5, hu: 0.34, q: 12 },
    t3: { hz: 0.62, hx: -0.8, pt: 0.2, jw: 0.12, fl: 0.7, hu: 0.5, q: 6 }, s3: { hz: 0.5, hx: -0.55, pt: 0.05, jw: 0.26, fl: 1, hu: 0.52, q: 9 },
    t4: { hz: 0.9, hx: -1.15, pt: 0.42, jw: 0.05, fl: 0.4, hu: 0.5, q: 6 }, s4: { hz: 0.9, hx: -1.05, pt: 0.38, jw: 0.08, fl: 0.6, hu: 0.5, q: 8 },
    t5: { hz: 1.45, hx: -0.62, pt: 0.08, jw: 0.1, fl: 0.75, hu: 0.12, q: 4 }, s5: { hz: 1.5, hx: -0.62, pt: 0, jw: 0.2, fl: 0.9, hu: 0.1, q: 6 } };
  const ND = 104, DS = 0.1, QX = new Float64Array(ND), QY = new Float64Array(ND), QZ = new Float64Array(ND), TX = new Float64Array(ND), TY = new Float64Array(ND), PX = new Float64Array(NS), PY = new Float64Array(NS), PZ = new Float64Array(NS), d3 = [0, 0, 0], o3 = [0, 0, 0], sIdx = new Float64Array(NS);
  /* the path under the body, every DS tiles from the head back: world tiles about the body's own point */
  function walk(path, x0, y0, ca, sa, hx) { const n = path.length; let k = 0, px = x0 + ca * hx, py = y0 + sa * hx, i = 0, dirx = -ca, diry = -sa; QX[0] = px - x0; QY[0] = py - y0;
    while (k < n && ((path[k][0] - px) * ca + (path[k][1] - py) * sa > -0.3) && hypot(path[k][0] - x0, path[k][1] - y0) < 1.9) k++;       // (what lies beside or before the neck's root is passed over)
    for (i = 1; i < ND; i++) { let left = DS; while (left > 1e-9) { if (k < n) { const dx = path[k][0] - px, dy = path[k][1] - py, l = hypot(dx, dy); if (l < 1e-6) { k++; continue; } dirx = dx / l; diry = dy / l; if (l <= left) { px = path[k][0]; py = path[k][1]; left -= l; k++; continue; } } px += dirx * left; py += diry * left; left = 0; } QX[i] = px - x0; QY[i] = py - y0; } }
  function solve(S, s, dt, F, sp, snap) {
    const A = F.A, t = S.t, a = S.a, ca = cos(a), sa = sin(a), rm = AF_B2.reduce() ? 0.4 : 1, ix = S.ix, u = S.u || 0, tl = S.k === 'tell' ? ix : -1, st = S.k === 'strike' ? ix : -1, sd = S.side || 1;
    const P = POSE[tl >= 0 ? 't' + ix : st >= 0 ? 's' + ix : S.k] || POSE.idle, br = sin(t * 1.7), w = P.q;
    let hz = P.hz, hx = P.hx, pt = P.pt, yw = (P.yw || 0) * sd, jw = P.jw, fl = P.fl, q = w;
    /* inside a phase: the wind-ups gather, the blows land where the rules strike */
    if (tl === 0) { hx -= 0.25 * u; hz += 0.15 * u; } if (st === 0) { const T = u * 0.55; if (T > 0.26) { yw = sd * 1.15 * ss(0.26, 0.34, T) * (1 - 0.6 * ss(0.44, 0.55, T)); jw = 0.12; q = 26; } }
    if (st === 2) { const T = u * 1.7, k = ((T + 0.1) % 0.2) / 0.2; if (T < 0.7) { hx += 0.25 * sin(PI * k); pt += 0.12 * sin(PI * k); } }
    if (st === 4) { const T = u * 1.65; if (T > 1.32) { hz = 1.7; pt = -0.75; jw = 0.6; fl = 1; q = 20; } else { yw = 0.35 * sin(t * 5); } }
    if (st === 5) { const T = u * 2.5; if (T > 2.02) { hz = 1.0; pt = 0.3; jw = 0.6; q = 18; fl = 1; } else yw = 0.18 * sin(t * 3); }
    if (S.k === 'exposed' || S.k === 'stun') hz += 0.05 * sin(t * (S.k === 'stun' ? 3 : 4.4)); if (S.k === 'call' || S.k === 'threat') { yw += 0.1 * sin(t * 9) * rm; }
    if (S.k === 'idle') { yw += 0.22 * sin(t * 0.61) * sin(t * 0.37 + 1); }
    hz = sp('hz', hz, q) + 0.035 * br * rm; hx = sp('hx', hx, q); pt = sp('pt', pt, q); yw = sp('yw', yw, q); const rl = sp('rl', (P.rl || 0) * sd, q); jw = max(0, sp('jw', jw + 0.015 * br, q + 3)); pt -= 0.62 * jw; fl = sp('fl', fl, 6, 0.6);
    { const b2 = pt + jw, need = HK * (0.16 * sin(pt) + 0.12 * cos(pt) + 1.54 * sin(b2) - (PC[2] + 0.12) * cos(b2) + PRAD + 0.17 + 0.75 * abs(sin((P.rl || 0)))) - (S.z || 0); hz = max(hz, need); }      /* (the pearl may touch the ground, never sink into it) */ const hu = sp('hu', P.hu, 4) * (rm < 1 ? 0.7 : 1);
    /* how far it has glided: the arches stay where they stand on the ground */
    if (s.x == null || snap) { s.go = s.go || 0; } else s.go += min(1.5, hypot(S.x - s.x, S.y - s.y)); s.x = S.x; s.y = S.y; if (S.k !== 'run' && S.k !== 'walk') s.go += dt * 0.16 * rm;
    const tr = angd(a, s.a == null ? a : s.a) / max(dt, 0.016); s.a = a; const lag = sp('lag', cl(tr * 0.12, -0.6, 0.6), 5, 0.6);

    /* ---- the path on the ground: the trail; a coil under it for the Moon basin; the tail's sweep for the Sluice ---- */
    walk(S.path && S.path.length > 1 ? S.path : [[S.x - ca, S.y - sa], [S.x - ca * 9, S.y - sa * 9]], S.x, S.y, ca, sa, hx);
    const rec = S.k === 'recover', coil = sp('coil', tl === 5 ? ss(0.05, 0.75, u) : st === 5 ? 1 : 0, tl === 5 ? 9 : 4), sw = sp('sw', tl === 1 ? ss(0.1, 0.9, u) : st === 1 ? (u * 1.2 < 0.9 ? 1 : 0.8) : 0, tl === 1 ? 9 : 4);
    if (sw > 0.002) { const s1 = -(s.sws || sd); if (tl === 1) { s.sws = sd; s.phi = -sd * 115 * PI / 180; } if (st === 1) s.phi = s1 * (115 + 130 * min(1, u * 1.2 / 0.7)) * PI / 180; const ph = s.phi == null ? PI : s.phi;
      /* from the head straight back, then out to where the sweep stands; what length is left over lies in three waves (their height found by trial) */
      const lg = st === 1 ? s1 * 0.75 * (1 - ss(0.75, 1, u)) : 0, bx = ca * hx, by = sa * hx, mx = bx - ca * 2.2, my = by - sa * 2.2, ex = 4.5 * cos(a + ph), ey = 4.5 * sin(a + ph); let am = s.am || 0.5;
      for (let e = 0; e < 4; e++) { let len = 0; for (let i = 0; i < ND; i++) { const v = i / (ND - 1), h = 1 - v, wv = am * sin(v * 17) * sin(PI * pow(v, 0.8)) * (1 - 0.4 * v), tx = 2 * h * (mx - bx) + 2 * v * (ex - mx), ty = 2 * h * (my - by) + 2 * v * (ey - my), l = hypot(tx, ty) || 1; let x = h * h * bx + 2 * h * v * mx + v * v * ex, y = h * h * by + 2 * h * v * my + v * v * ey;
          if (lg) { const g = -lg * ss(0.45, 1, v), c = cos(g), n = sin(g), dx = x - bx, dy = y - by; x = bx + dx * c - dy * n; y = by + dx * n + dy * c; } TX[i] = x - ty / l * wv; TY[i] = y + tx / l * wv; if (i) len += hypot(TX[i] - TX[i - 1], TY[i] - TY[i - 1]); } am = cl(am * pow(9 / len, 1.6), 0.12, 1.1); } s.am = am;
      for (let i = 0; i < ND; i++) { QX[i] = lerp(QX[i], TX[i], sw); QY[i] = lerp(QY[i], TY[i], sw); } }
    if (coil > 0.002) { const g = s.cg || (s.cg = 1), spin = st === 5 ? u * 1.2 : 0; for (let i = 0; i < ND; i++) { const sg = i * DS, v = max(0, sg - 1.0), R = 1.42 + 0.05 * v, f = a + PI + g * (v / 1.42 - spin * (v > 0 ? 1 : 0)), k = ss(0, 1.35, sg); TX[i] = lerp(ca * hx, cos(f) * R, k); TY[i] = lerp(sa * hx, sin(f) * R, k); }
      for (let i = 0; i < ND; i++) { QX[i] = lerp(QX[i], TX[i], coil); QY[i] = lerp(QY[i], TY[i], coil); } }
    /* a slow side-to-side of its own, then the corners eased */
    { const am = 0.24 * rm * (1 - coil) * (1 - 0.7 * sw) * (S.k === 'exposed' || S.k === 'stun' ? 0.5 : 1); for (let i = 3; i < ND; i++) { const e = ss(0.6, 2.5, i * DS) * am * sin(i * DS * 1.75 - t * (S.k === 'run' ? 7 : 0.9)), j = min(ND - 1, i + 1), dx = QX[j] - QX[i - 1], dy = QY[j] - QY[i - 1], l = hypot(dx, dy) || 1; TX[i] = QX[i] - dy / l * e; TY[i] = QY[i] + dx / l * e; } for (let i = 3; i < ND; i++) { QX[i] = TX[i]; QY[i] = TY[i]; }
      for (let r = 0; r < 5; r++) { let ax = QX[0], ay = QY[0]; for (let i = 1; i < ND - 1; i++) { const x = QX[i], y = QY[i]; QX[i] = (ax + 2 * x + QX[i + 1]) / 4; QY[i] = (ay + 2 * y + QY[i + 1]) / 4; ax = x; ay = y; } } }
    /* ---- heights: the neck's rise, the arches; each point is the body's middle ---- */
    const lift = S.z || 0, seat = lerp(0.9, 0.86, hu); let last = 0; for (let i = 0; i < ND; i++) { const g = i * DS, r = rad(min(L, g)), nk = 1 - ss(0.3, lerp(1.7, 2.3, cl(hz - 0.6)), g), ar = hu * ss(1.4, 2.6, g) * (1 - ss(5.4, 7.6, g)) * (1 - 0.8 * coil) * (1 - 0.75 * sw) * (0.5 - 0.5 * cos((g - s.go) * TAU / 2.9)); QZ[i] = max(r * seat, lerp(r * seat + ar, hz, nk)) + (g > 6.6 ? 0.06 * (g - 6.6) * (1 + sin(t * 2.2 + g)) : 0) + lift; }
    /* ---- the spine: the same length whatever the path does ---- */
    let j = 0, acc = 0, cx = QX[0], cy = QY[0], cz = QZ[0]; PX[0] = cx; PY[0] = cy; PZ[0] = cz;
    for (let i = 1; i < NS; i++) { let left = SEG; for (;;) { const m = min(ND - 1, j + 1), dx = QX[m] - cx, dy = QY[m] - cy, dz = QZ[m] - cz, l = sqrt(dx * dx + dy * dy + dz * dz); if (j < ND - 2 && l <= left) { left -= l; cx = QX[m]; cy = QY[m]; cz = QZ[m]; j++; continue; } if (j >= ND - 2 && l < 0.5) { const o = i - 1, e = max(0, o - 2), hx2 = PX[o] - PX[e], hy2 = PY[o] - PY[e], hl = hypot(hx2, hy2) || 1; cx = PX[o] + hx2 / hl * SEG; cy = PY[o] + hy2 / hl * SEG; cz = max(rad(i * SEG), PZ[o]); break; } const k = left / l; cx += dx * k; cy += dy * k; cz += dz * k; break; } PX[i] = cx; PY[i] = cy; PZ[i] = cz; }
    for (let i = 0; i < NS; i++) { const p = max(0, i - 1), n = min(NS - 1, i + 1); F.aim(SP + i, PX[p] - PX[n], (PY[p] - PY[n]) / GY, PZ[p] - PZ[n], 0, 0, 1); F.at(SP + i, PX[i], PY[i] / GY, PZ[i]); F.sc[SP + i] = 1 + 0.018 * br * ss(0.2, 0.35, i / NS) * (1 - ss(0.4, 0.7, i / NS)); }
    /* ---- the head ---- */
    dirM(a, d3); F.aim(HD, d3[0], d3[1], 0, 0, 0, 1); F.rz(HD, yw - lag * 0.4); F.ry(HD, pt); F.rx(HD, rl + lag * 0.35); F.at(HD, PX[0], PY[0] / GY, PZ[0]); F.sc[HD] = HK;
    /* (the neck's first bones ease into the head's own direction) */
    for (let i = 0; i < 3; i++) { const k = [0.75, 0.45, 0.18][i], o = (SP + i) * 12, h = HD * 12; F.aim(SP + i, lerp(A[o], A[h], k), lerp(A[o + 1], A[h + 1], k), lerp(A[o + 2], A[h + 2], k), lerp(A[o + 6], A[h + 6], k), lerp(A[o + 7], A[h + 7], k), lerp(A[o + 8], A[h + 8], k)); }
    F.on(JW, HD); F.ry(JW, jw * 0.95 + 0.02);
    const bl = S.k === 'stun' || S.k === 'exposed' ? 0.55 : S.k === 'stagger' ? 0.9 : blink(t, 0.7); for (let k = 0; k < 2; k++) { F.on(LD + k, HD); F.ry(LD + k, lerp(-1.9, 0, bl)); }
    /* the pearl in its cradle; before the Moon basin it leaves it and stands over the coil */
    const pr = sp('pr', tl === 5 ? ss(0.15, 0.7, u) : st === 5 && u * 2.5 < 2.05 ? 1 : 0, st === 5 ? 9 : 6), gl = sp('gl', st === 2 ? (u * 1.7 < 0.5 ? 1 : 0.5) : st === 5 ? (u * 2.5 > 2 ? 1 : 0.5) : st === 4 ? (u * 1.65 > 1.32 ? 1 : 0.4) : st >= 0 ? 0.6 : tl === 2 || tl === 5 ? 0.25 + 0.25 * u : tl >= 0 ? 0.3 : S.k === 'exposed' || S.k === 'stun' ? 0 : S.k === 'threat' || S.k === 'call' ? 0.4 : 0.2, st >= 0 ? 16 : 6);
    F.on(PR, JW); { const o = PR * 12; F.p(HD, PC[0] - 0.3, 0, 0, o3); A[o + 9] = lerp(A[o + 9], ca * 0.35, pr); A[o + 10] = lerp(A[o + 10], sa * 0.35 / GY, pr); A[o + 11] += pr * (1.75 + 0.12 * sin(t * 2.4)); F.sc[PR] = HK * (1 + 0.42 * pr); F.rz(PR, t * 0.5); F.ry(PR, 0.4 * sin(t * 0.7)); }
    { const q = sp('sp', tl === 2 ? ss(0.15, 0.75, u) : 0, tl === 2 ? 10 : 7); for (const k of [0, 1]) { const b = PQ + k, g = k ? 1 : -1, o = b * 12, T = u * 1.7, gone = st === 2 && T > 0.05 + 0.2 * (k ? 2 : 0); F.cp(b, PR); F.sc[b] = gone || q < 0.02 ? 0.001 : HK * ss(0, 0.4, q); const H = HD * 12, e = 0.95 * q * g; A[o + 9] += A[H + 3] * e - A[H] * 0.22 * q; A[o + 10] += A[H + 4] * e - A[H + 1] * 0.22 * q; A[o + 11] += (0.28 + 0.07 * sin(t * 5 + k * 2)) * q; F.rz(b, t * g); } }
    /* ---- the whiskers: two ropes from the snout. They hang back and stream; before the River bite they are drawn into a V ahead ---- */
    const V = sp('V', tl === 0 ? 1 : 0, tl === 0 ? 8 : 5), WS = 0.3 * HK; if (!s.w || snap) { s.w = new Float64Array(2 * NW * 6); s.wf = 1; }
    for (let k = 0; k < 2; k++) { const g = k ? 1 : -1, W = s.w, at = i => (k * NW + i) * 6; F.p(HD, 1.2, 0.24 * g, 0.02, o3); const bx = S.x + o3[0], by = S.y / GY + o3[1], bz = o3[2], H = HD * 12, fx = A[H], fy = A[H + 1], rx = A[H + 3] * g, ry = A[H + 4] * g;
      /* where it would rest, link by link: out from the lip, round over the cheek and back along the neck in a long S (the V: straight ahead and out) */
      let tx = bx, ty = by, tz = bz; for (let i = 0; i < NW; i++) { const o = at(i), v = i / (NW - 1); if (i) { const an = lerp(1.05 + 1.95 * ss(0, 0.55, v) - 0.75 * ss(0.5, 1, v) + 0.16 * sin(t * 1.7 - v * 5 + k * 1.3) * rm, 0.42 - 0.1 * v, V), cx = cos(an), sx = sin(an), dz = lerp(0.1 - 0.5 * v + 0.12 * sin(t * 1.9 + v * 5 + k), 0.12 - 0.2 * v, V); tx += (fx * cx + rx * sx) * WS; ty += (fy * cx + ry * sx) * WS; tz = max(0.06 + lift, tz + dz * WS); }
        if (s.wf) { W[o] = tx; W[o + 1] = ty; W[o + 2] = tz; W[o + 3] = W[o + 4] = W[o + 5] = 0; continue; } if (i === 0) { W[o] = bx; W[o + 1] = by; W[o + 2] = bz; continue; }
        const kf = lerp(lerp(90, 16, v), 150, V), n = max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let e = 0; e < n; e++) for (let c = 0; c < 3; c++) { const to = c === 0 ? tx : c === 1 ? ty : tz; W[o + 3 + c] += (kf * (to - W[o + c]) - 2 * sqrt(kf) * 0.7 * W[o + 3 + c]) * h; W[o + c] += W[o + 3 + c] * h; } }
      for (let i = 1; i < NW; i++) { const o = at(i), p = at(i - 1), dx = W[o] - W[p], dy = W[o + 1] - W[p + 1], dz = W[o + 2] - W[p + 2], l = hypot(dx, dy, dz) || 1, m = WS / l; W[o] = W[p] + dx * m; W[o + 1] = W[p + 1] + dy * m; W[o + 2] = max(0.05 + lift, W[p + 2] + dz * m); }
      for (let i = 0; i < NW; i++) { const p = at(max(0, i - 1)), n = at(min(NW - 1, i + 1)), b = WK + k * NW + i, o = at(i); F.aim(b, W[p] - W[n], W[p + 1] - W[n + 1], W[p + 2] - W[n + 2], 0, 0, 1); F.at(b, W[o] - S.x, W[o + 1] - S.y / GY, W[o + 2]); F.sc[b] = 1; } }
    s.wf = 0;
    /* ---- the fins: each on the body, laid back or flared, trailing what the body does ---- */
    const lf = sp('lf', tl === 1 ? 1 : st === 1 ? 0.6 : 0, 8, 0.5), run = sp('rn', S.k === 'run' ? 1 : S.k === 'walk' ? 0.45 : 0, 3);
    for (const f of FINS) { const b = f.b, ph = f.i * 1.7, fw = sin(t * lerp(1.5, 6, run) + ph) * rm, up = f.last ? lf : 0;
      if (f.hd) { F.cp(b, HD); F.sc[b] = HK; F.mv(b, f.hd[0] * HK, f.hd[1] * HK, f.hd[2] * HK); } else { const e = cl(f.s / SEG, 0, NS - 1), i = min(NS - 2, floor(e)), w2 = e - i, r = rad(f.s) * 0.86; F.cp(b, SP + i); const o = (SP + i) * 12, o2 = o + 12, B = b * 12; for (let c = 9; c < 12; c++) A[B + c] = lerp(A[o + c], A[o2 + c], w2); F.mv(b, 0, sin(f.phi) * r, cos(f.phi) * r); F.sc[b] = 1 + 0.9 * up; }
      /* it trails: the root leans out of the turn at once, each joint after it a moment later, and swings past */
      const cv = f.hd ? lag * 1.2 : cl(sideOf(A, f.s) * 1.3, -0.7, 0.7), l1 = sp('fa' + f.i, cv, 7, 0.45), l2 = sp('fb' + f.i, l1, 4.5, 0.32), g = f.pair || 1;
      F.rx(b, -(f.phi * (f.hd ? 0.88 + 0.27 * fl : 0.92)) + l1 * 0.4 + 0.07 * fw); F.ry(b, f.tail ? 0.06 * fw - 0.1 : (f.hd ? 0.05 - 0.2 * fl : -0.42 * (1 - fl) - 0.08 * run) * (1 - up) - 0.7 * up - 0.05 * fw); if (f.tail) F.rz(b, 0.2 * fw + l1 * 0.6); lay(f, 0);
      for (let j = 1; j < f.nb; j++) { const w = t * lerp(2, 6.5, run) + ph - 1.15 * j, l = j > 1 ? l2 * 1.25 : (l1 + l2) * 0.5; F.on(b + j, b + j - 1); F.rx(b + j, (0.2 * sin(w) * rm + (f.tail ? 0 : (f.pair ? 0.01 : 0.12) * g * (1 - fl))) * (1 - up) + l * 0.6); F.ry(b + j, (0.06 * (1 - fl) - 0.09 * sin(w * 0.9 + 0.8) * rm) * (1 - up) - 0.15 * up); if (f.tail) F.rz(b + j, 0.22 * sin(w * 0.8) * rm + l * 0.5); lay(f, j); } }
    const out = s.out || (s.out = { pearl: [0, 0, 0, 0], jaw: [0, 0, 0] }); F.p(PR, PC[0], 0, PC[2], out.pearl); out.pearl[3] = PRAD * F.sc[PR]; out.glow = gl; out.f = s.f || (s.f = new Float32Array(8)); out.f[0] = 0.9; out.f[1] = S.hurt || 0; out.f[2] = gl; out.f[3] = S.flash || 0; out.f[4] = rm; out.f[5] = sp('wt', S.water || 0, 3); out.rise = pr; out.hu = hu; return out; }
  /* a fin kept off the ground: the ends of three of its rays, looked at from each bone j to the very tip, so that the root lifts first and a long veil trails flat instead of creasing at its last joint */
  const lay = (f, j) => { if (MOD.F.A[(f.b + j) * 12 + 11] > f.L * MOD.F.sc[f.b] * (1 - (j ? FJ[j] : 0))) return; if (!f.low) { const at = finShape(f); f.low = []; for (let q = 0; q < f.nb; q++) { f.low.push([at(1, 0.02), at(0.98, 0.34), at(0.96, 0.67), at(0.95, 0.98)]); } } for (const p of f.low[j]) MOD.F.floor(f.b + j, p, 0.07 + 0.03 * (f.i % 4)); };
  /* how the body bends sideways at s: the fins lean out of the turn */
  const sideOf = (A, s) => { const i = min(NS - 4, max(1, floor(s / SEG) - 1)), o = i * 12, p = (i + 3) * 12; return A[o] * A[p + 1] - A[o + 1] * A[p]; };
  const HK = 1.28;
  /* ---- the water he carries, on the canvas: under him the wet ground his coils press, with foam at their edges; over him the drops that run off and their
     rings, the pearl's light, and the volley's three orbs in flight. All of it is told by the clock and the seat of the body: no particles are kept ---- */
  const glow = () => AF_B2.glow('rgba(150,228,238,.36)', 'rgba(150,232,240,.30)', 'rgba(140,205,240,.12)');
  const GX = (S, i) => S.X + PX[i] * S.T, GYY = (S, i) => S.Y + PY[i] * S.T;
  function under(c, S, I) { const T = S.T, lf = S.z || 0, wt = I && I.f ? I.f[5] : 1; c.save(); c.lineCap = c.lineJoin = 'round'; if (lf > 0.05) { c.restore(); return; }
    const run = (w, col, al, dx) => { c.strokeStyle = col; c.globalAlpha = al; for (let i = 3; i < NS - 2; i += 2) { const h = PZ[i] - rad(i * SEG); if (h > 0.22) continue; c.lineWidth = max(1, (rad(i * SEG) * 2 * w + dx) * T * (1 - h * 2.4)); c.beginPath(); c.moveTo(GX(S, i), GYY(S, i)); c.lineTo(GX(S, i + 1), GYY(S, i + 1)); c.lineTo(GX(S, i + 2), GYY(S, i + 2)); c.stroke(); } };
    run(1.25, '#062630', 0.13, 0.22 + 0.2 * wt); run(1.1, '#041B24', 0.26, 0.1 + 0.06 * wt);
    /* the foam line: where a coil lies on the ground the water it carries stands white along both its flanks, thicker and thinner as it works */
    c.strokeStyle = '#F4FFFC'; for (const g of [1, -1]) for (let i = 4; i < NS - 5; i++) { const h = PZ[i] - rad(i * SEG); if (h > 0.16) continue; const w = 0.5 + 0.5 * sin(i * 1.9 + g * 2 + S.t * 1.7), o = k => { const dx = PX[k + 1] - PX[k - 1], dy = PY[k + 1] - PY[k - 1], l = hypot(dx, dy) || 1, r = (rad(k * SEG) * 1.04 + 0.05 + 0.03 * sin(k * 2.3 + S.t * 2.1)) * T; return [GX(S, k) - dy / l * g * r, GYY(S, k) + dx / l * g * r]; }, a = o(i), b = o(i + 1); c.globalAlpha = (0.3 + 0.7 * wt) * max(0, (0.3 + 0.45 * w) * (1 - max(0, h) * 5)); c.lineWidth = max(1, T * (0.03 + 0.045 * w)); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    /* foam: short bright arcs that creep along the flank on the ground */
    if (!AF_B2.low()) { c.strokeStyle = '#F2FFFD'; c.lineWidth = max(1, T * 0.045); for (let i = 5; i < NS - 5; i += 2) { const h = PZ[i] - rad(i * SEG); if (h > 0.12) continue; const dx = PX[i + 1] - PX[i - 1], dy = PY[i + 1] - PY[i - 1], l = hypot(dx, dy) || 1; for (const g of [1, -1]) { const e = (S.t * 0.7 + hash(i * 3 + g)) % 1, r = (rad(i * SEG) * 0.95 + 0.05 + 0.2 * e) * T, ox = -dy / l * g * r, oy = dx / l * g * r + rad(i * SEG) * 0.2 * T; c.globalAlpha = (0.25 + 0.45 * wt) * sin(PI * e); c.beginPath(); c.moveTo(GX(S, i) + ox - dx / l * 0.14 * T, GYY(S, i) + oy - dy / l * 0.14 * T); c.quadraticCurveTo(GX(S, i) + ox * 1.12, GYY(S, i) + oy * 1.02, GX(S, i) + ox + dx / l * 0.14 * T, GYY(S, i) + oy + dy / l * 0.14 * T); c.stroke(); } } }
    c.restore(); }
  function over(c, S, I) { const T = S.T, M = AF_NACRE, lo = AF_B2.low() || AF_B2.reduce(), wet = S.k === 'idle' ? 0.6 : 1; c.save();
    /* drops: each falls from the flank, bursts into a ring, and begins again elsewhere */
    for (let n = 0; n < (lo ? 5 : 16); n++) { const p = 0.85 + 0.5 * hash(n), q = S.t / p + hash(n * 7), k = floor(q), e = q - k, i = 2 + floor(hash(n * 13 + k) * (NS - 9)), g = hash(n + k * 5) > 0.5 ? 1 : -1, dx = PX[i + 1] - PX[i - 1], dy = PY[i + 1] - PY[i - 1], l = hypot(dx, dy) || 1, r = rad(i * SEG), out = r * (0.9 + 0.5 * min(1, e / 0.55)), x = GX(S, i) - dy / l * g * out * T, y = GYY(S, i) + dx / l * g * out * T;
      if (e < 0.55) { const f = e / 0.55, z = max(0, PZ[i] * (1 - f * f)); c.globalAlpha = 0.9 * wet; c.fillStyle = '#E9FEFF'; c.beginPath(); c.ellipse(x, y - z * AF_B2.ZK * T, max(0.8, 0.035 * T), max(1.2, 0.07 * T), 0, 0, TAU); c.fill(); } else { const f = (e - 0.55) / 0.45; c.globalAlpha = 0.6 * (1 - f) * wet; c.strokeStyle = '#F2FFFF'; c.lineWidth = max(0.8, 0.03 * T); c.beginPath(); c.ellipse(x, y, 0.22 * f * T, 0.16 * f * T, 0, 0, TAU); c.stroke(); } }
    /* the pearl's light */
    const P = M.at(S, I.pearl), r = I.pearl[3] * T * (2.1 + 1.7 * I.glow + 0.12 * sin(S.t * 3)); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (0.25 + 0.75 * I.glow) * (S.alpha == null ? 1 : S.alpha); c.drawImage(glow(), P[0] - r, P[1] - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over';
    /* the volley: orb i leaves the jaw, strikes at half its way and again at its end (the rules' own moments: 0.45 + 0.2 i and 1.05 + 0.2 i) */
    const V = S.volley; if (V) for (let i = 0; i < 3; i++) { const u = V.ta - 0.2 * i, t0 = 0.05, t1 = 0.45, t2 = 1.05; if (u < t0 || u > t2) continue; const one = u < t1, e = one ? (u - t0) / (t1 - t0) : (u - t1) / (t2 - t1), d = V.dv * (one ? e * 0.5 : 0.5 + 0.5 * e), p = V.at(i, d), z = one ? lerp(0.7, 0, e) + 1.2 * 4 * e * (1 - e) * 0.6 : 1.1 * 4 * e * (1 - e); const x = S.X + (p[0] - S.x) * T, y = S.Y + (p[1] - S.y) * T, R = 0.32 * T, yy = y - (z + 0.3) * AF_B2.ZK * T;
      c.globalAlpha = 0.3; c.fillStyle = '#0E2F3A'; c.beginPath(); c.ellipse(x, y, R * (1.1 - 0.25 * z), R * 0.7 * (1.1 - 0.25 * z), 0, 0, TAU); c.fill(); c.globalAlpha = 1;
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; c.drawImage(glow(), x - R * 2.6, yy - R * 2.6, R * 5.2, R * 5.2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      const pic = AF_ART.bake('boss2:orb', q => { const B = AF_ART.builder(q); B.m(PEARL); B.ell([0, 0, 0], 0.32, { seg: 20, rings: 14 }); return B.done(); }, { h: 0.7, shadow: 0, f: [0, 0, 0.7, 0], px: 90, stay: 1 }); if (!AF_ART.draw(c, pic, x, yy, T)) { c.fillStyle = '#F7F4FF'; c.beginPath(); c.arc(x, yy, R, 0, TAU); c.fill(); } }
    c.restore(); }
  /* what 30g7's draw hands over: the body b, the framework's V. The phase's own clock is read from the cast (its recovery has one too) */
  const ST = { X: 0, Y: 0, T: 47, x: 0, y: 0, a: 0, k: 'idle', ix: -1, u: 0, side: 1, hurt: 0, flash: 0, z: 0, t: 0, st: null, path: null, volley: null }, VL = { ta: 0, dv: 10, at: null };
  /* is that tile water (class 7 of the baked terrain)? The coils ask for the tiles they lie on: he is dark in water, lit and edged on land */
  const wet = (x, y) => { try { const T = AF.terrain.get(), i = floor(x), j = floor(y); return i >= 0 && j >= 0 && i < T.MW && j < T.MH && T.K[j * T.MW + i] === 7; } catch (e) { return false; } };
  function body(c, b, V) { const m = b.m, p = V.pose, cs = b.R && b.R.c, S = ST; S.X = V.X; S.Y = V.Y; S.T = V.T; S.x = m.x; S.y = m.y; S.a = m.a; S.t = V.t; S.k = p.k; S.ix = p.ix; S.u = p.u || 0; S.side = p.side || 1; S.hurt = 1 - cl(m.hp / m.maxhp); S.flash = m.flash > 0 ? 0.5 : 0; S.st = b.own.gl || (b.own.gl = {}); S.path = b.own.tr; S.volley = null; { let n = 0; for (const i of [2, 11, 20, 30]) if (MOD.water(m.x + PX[i], m.y + PY[i])) n++; S.water = n / 4; }
    if (cs && cs.ix === 2 && cs.ph === 1 && cs.dv) { VL.ta = cs.t - cs.M.w; VL.dv = cs.dv; VL.at = (i, d) => { const a = (i - 1) * 18 * PI / 180; return [cs.px(d * cos(a), d * sin(a)), cs.py(d * cos(a), d * sin(a))]; }; S.volley = VL; }
    return MOD.draw(c, S); }
  const MOD = AF_B2.model('nacrecoil', { shade: 0.8, under, over, nb: NB, rest, solve, HK, NS, SEG, rad, PX, PY, PZ, parts: [{ name: 'body', build: buildBody }, { name: 'head', build: buildHead }, { name: 'whiskers', build: buildWhiskers, item: { blend: true, noShadow: true } }, { name: 'fins', build: G => { for (const f of FINS) buildFin(G, f); } }] });
  MOD.body = body; MOD.water = wet; return MOD;
})();
