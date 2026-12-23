/* ---------- AF_PROPS: ore, gather patches, camps and breakables as models (FA-props; the shared kit is AF_PK, 30e9) ----------
     ORE        a rock of the band's own stone with a cluster of the seam's crystals: each element grows in its gem's own cut (the item
                icon's outline, AF_ECON.FACET), one great stone and its smaller sisters; a rich seam is half as large again, twice set,
                its great stone cloven by gold. Spent: the same rock, its socket hollow, a dusting of the element in it; as the timer
                runs out the buds come up. AF_PROPS.ore(site, 'full' | 'spent' | 'bud').
     PATCHES    three herbs and three mushrooms, by band; CAMPS: the tent of each camp and its things; BREAKABLES: nine looks and the
                pieces each falls into (placed by the next pass: AF_PROPS.BREAK). ---------- */
const AF_PROPS = (() => {
  const K = AF_PK, M = K.M, { PI, TAU, lerp, dice, stone, column, cut, up, face, sheet, arch, bez, rod, litter, tuft, mound, bloom, gemCut, roundW, leafW, n } = K;
  const ELS = AF.D.elements;
  /* the band's own rock */
  const ROCK = [M.LIME, M.BMOSS, M.BURL], CHIP = [M.LIME, M.BASA, M.BARK];
  function bed(B, b, r, seed) {   /* the boulder an ore stands in: a ring of broken blocks about a hollow */
    const R = dice(seed + 31), k = 7;
    for (let i = 0; i < k; i++) { const a = i / k * TAU + 0.3 + R() * 0.35, front = Math.sin(a) > 0.2, h = r * (front ? 0.26 : 0.62) * (0.8 + R() * 0.45), w = r * (0.42 + R() * 0.16);
      if (b === 1) column(B, [Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.52, 0], w * 0.62, h * 1.15, M.BMOSS, 6, [Math.cos(a) * 0.35, Math.sin(a) * 0.35], R() * 2, [Math.cos(a) * 0.12, Math.sin(a) * 0.12]);
      else stone(B, [Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.52, h * 0.36], [w, w * 0.86, h * 0.72], ROCK[b], seed + i, 14); }
    if (b === 2) for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.5; rod(B, bez([Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.4, r * 0.4], [Math.cos(a) * r, Math.sin(a) * r * 0.8, r * 0.5], [Math.cos(a + 0.3) * r * 1.2, Math.sin(a + 0.3) * r, r * 0.05], [Math.cos(a + 0.5) * r * 1.5, Math.sin(a + 0.5) * r * 1.15, 0], 8), u => r * 0.13 * (1 - u * 0.8), M.BARK, 7); }
    mound(B, [0, 0, 0], [r * 0.95, r * 0.8, r * 0.16], b === 0 ? M.WSAND : M.SOIL, 14);
    litter(B, r * 0.95, r * 1.35, 9, b === 0 ? [M.PEB, M.LIME, M.SHELL] : b === 1 ? [M.BASA, M.MOSS, M.PEB] : [M.BARK, M.MOSS, M.DECK], seed, r * 0.12);
    if (b) for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.8; tuft(B, [Math.cos(a) * r * 1.02, Math.sin(a) * r * 0.86, 0], 5, r * 0.42, b === 1 ? M.FERN : M.LEAF, seed + i); }
    else { tuft(B, [r * 0.95, r * 0.35, 0], 6, r * 0.42, M.PALM, seed); up(B.at([-r * 0.9, r * 0.62, 0.02]), [[0, 0.01], [0.04, r * 0.13], [r * 0.12, r * 0.08], [r * 0.2, 0.005]], M.SHELL, { seg: 9 }); B.pop(); } }
  /* one crystal of element e: its foot at p, its size s, leaning l [x, y], turned t round its own height */
  function crystal(B, e, p, s, l, t, m) {
    const u = K.nrm([l[0], l[1], 1]), x0 = [Math.cos(t), Math.sin(t), 0], x = K.nrm(K.sub(x0, K.mul(u, K.dot(x0, u)))), z = K.cross(x, u); B.push(x, u, z, p);
    const F = AF_ECON.FACET[ELS[e]], g = (w, h, th, bev, ch) => { B.push([w, 0, 0], [0, h, 0], [0, 0, 1], [0, h * s * 0.86, 0]); gemCut(B, F, s, s * th, bev, m, ch); B.pop(); };
    if (e === 1) { B.push([1, 0, 0], [0, 0, -1], [0, 1, 0], [0, 0, 0]); column(B, [0, 0, 0], s * 0.44, s * 1.9, m, 6, [0.32, 0.22], 0.3); B.pop(); }   /* (ice: the six-sided column its hexagon is the end of) */
    else if (e === 2) g(0.86, 0.95, 0.42, 0.2);
    else if (e === 3) g(1, 1.15, 0.34, 0.2); else if (e === 0) g(1, 1.1, 0.36, 0.2);
    else if (e === 4) g(0.72, 1.25, 0.22, 0.17); else if (e === 5) g(0.95, 1.25, 0.2, 0.12, [[1, 2, 3, 4], [0, 6, 5, 4]]); else if (e === 6) g(0.95, 0.98, 0.32, 0.22); else g(1.15, 1.15, 0.26, 0.13, [[0, 1, 2, 3, 4], [0, 7, 6, 5, 4]]);
    B.pop(); }
  function grow(B, e, r, rich, seed, st) {
    const m = M.XTAL + e + (st === 'bud' ? 0.2 : rich ? 0.1 : 0), R = dice(seed + 5), k = st === 'bud' ? 0.42 : 1, big = r * (rich ? 0.98 : 0.92) * k, z = r * 0.16;
    crystal(B, e, [0, -r * 0.08, z], big, [0.02, 0.16], 0, m);
    const ring = rich ? 9 : 6; for (let i = 0; i < ring; i++) { const a = -0.35 + i / ring * TAU + R() * 0.35, fr = Math.sin(a) > 0.1, q = big * (fr ? 0.34 : 0.62) * (0.8 + R() * 0.4), d = r * (0.36 + R() * 0.12); crystal(B, e, [Math.cos(a) * d, Math.sin(a) * d * 0.72, z], q, [Math.cos(a) * 0.62, Math.sin(a) * 0.45 + 0.05], (R() - 0.5) * 0.9, m); }
    if (rich) { crystal(B, e, [r * 0.42, -r * 0.2, z], big * 0.72, [0.36, 0.05], 0.25, m); crystal(B, e, [-r * 0.44, -r * 0.16, z], big * 0.62, [-0.42, 0.06], -0.3, m);
      for (let i = 0; i < 5; i++) { const a = i * 1.31 + 0.4; rod(B, [[Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.32, r * 0.34], [Math.cos(a + 0.12) * r * 0.72, Math.sin(a + 0.12) * r * 0.58, r * 0.46], [Math.cos(a - 0.05) * r * 0.98, Math.sin(a - 0.05) * r * 0.8, r * 0.1]], r * 0.035, M.GOLD, 5); } }
    for (let i = 0; i < (rich ? 9 : 5); i++) { const a = R() * TAU, d = r * (0.85 + R() * 0.4), q = r * 0.09 * (0.7 + R()); stone(B, [Math.cos(a) * d, Math.sin(a) * d * 0.85, q * 0.4], q, m, i + seed, 7); } }
  /* what a seam looks like: b the band 0..2, e the element 0..7, st 'full' | 'spent' | 'bud' */
  const oreModel = (b, e, rich, st) => B => { const r = rich ? 0.66 : 0.48, seed = 3 + e * 7 + b * 31 + (rich ? 100 : 0); bed(B, b, r, seed); if (st !== 'spent') grow(B, e, r, rich, seed, st);
    if (st !== 'full') { mound(B, [0, 0, r * 0.14], [r * 0.56, r * 0.46, 0.03], M.OBSI, 16); B.push([1, 0, 0], [0, 0.82, 0], [0, 0, 1], [0, 0, r * 0.17]); B.tor([0, 0, 0], r * 0.55, r * 0.07, CHIP[b], { seg: 18, rseg: 5 }); B.pop(); const R = dice(seed); for (let i = 0; i < 8; i++) { const a = R() * TAU, d = r * 0.42 * Math.sqrt(R()), q = r * 0.055 * (0.6 + R()); stone(B, [Math.cos(a) * d, Math.sin(a) * d * 0.8, r * 0.14], q, M.XTAL + e + 0.2, i + 3, 7); } } };
  return { oreModel, crystal, bed };
})();
