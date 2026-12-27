var GABRIEL_LEAVES = (() => {
  if (typeof HDGB === 'undefined' || !HDGB) return null;
  const { add, sub, mul } = AF_BM, { mv } = HDB1, RL = ['R', 'L'], nm = (p, n) => Array.from({ length: n }, (_, i) => p + i), two = f => RL.flatMap(f), OU = HDGB.OU;
  const part = n => HDGB.PARTS.find(p => p.name === n).bones;
  /* the Oracle free of the phoenix: her bones grown k times round her hips and set at c; the wings on her back (kw), the halo behind her head (kh), the ribbons at her hips (kr) */
  function apart(N, o) { const p0 = N.opl.o, s0 = N.opl.s, M = N.opl.R, at = p => add(o.c, mul(mv(M, p), o.k * OU * s0)), grow = (names, from, to, k) => { for (const b of names) { const n = N[b]; N[b] = { R: n.R, o: add(to, mul(sub(n.o, from), k)), s: (n.s == null ? 1 : n.s) * k, L: n.L }; } };
    const J = mul(add(N.wsR.o, N.wsL.o), 0.5), h = N.h0.o; grow(part('oracle'), p0, o.c, o.k);
    for (const l of RL) { const g = l === 'R' ? 1 : -1, w = N['ws' + l].o; grow(part('wing' + l), w, at([-0.42, g * 0.40, 1.15]), o.kw); grow(part('rib' + l), N['r' + l + '0'].o, at([-0.30, g * 0.42, -0.30]), o.kr); }
    grow(part('halo'), h, at([-0.55, 0, 2.55]), o.kh / (N.h0.s || 1)); void J; return N; }
  return { apart };
})();
