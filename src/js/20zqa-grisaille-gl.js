/* ---------- (v481 CB) COL3: what the Sea of Fallen Colours' three bosses share on the GPU ----------
   On BAS3 (20zva: the group meshes, one draw for many parts each placed per frame), MOON3 (20zka: one GPU pass a boss a frame in the
   fight's own camera, the floor's clip; o.cam another view) and AUR3 (20z4a: a model's GL state, its failures, its buffers freed with
   the stage). The Sea's lights added to YUG3's by name: cove (Grisaille's Bleached Cove: a pale, even, slightly cool daylight off
   the still grey sea), lagoon (Xelvara's Refracting Lagoon: bright liquid light from below and the sky, a cyan rim), lake
   (Chromatica's Drained Lake: dim, a violet key, the unseen colour's rim). Materials GLM 1350..1399 (CB-COL-MAT in 20k5uz, a
   standalone block): 1350 drained grey chitin (.1 its dark tips, .2 barnacle, .3 a mouth's dark, .4 teeth), 1351 the prism-shell's
   crystal (a hue a facet, cel-lit, light running up the coil, the theft's lit / drained facets, cracks, its heart's hole),
   1352 a greedy pale eye, 1353 the heart gem, 1355 the comet bell's dark star-glass (.1 a rim segment's outer face, .2 its inner
   face), 1356 a white tentacle, 1357 a fragment (.0 amber, .1 cyan, .2 white), 1360 the nameless sphere, 1361 its fissures
   (.0 unseen magenta, .1 unseen green, .2 violet), 1362 its geometric eye, 1363 the ribbons (.0 amber face, .1 cyan face, .2 amber
   edge, .3 cyan edge), 1365 the third ring. The floor's marks and the light in the air on the FGFX painter (CB-FX 880..899 in
   20k6h, glow only, no numbers), with Rift 09's BB-FX kinds reused where they fit (780 disc, 783 lane, 786 dent, 787 draining
   ring). Detail levels: MOON3's (0 on High; 1 Balanced, Performance, Fewer effects). Without WebGL (or on a software rasteriser,
   unless window.__AUR_GL) each boss keeps its 2D drawing; without the FGFX painter its marks are the 2D ones. */
const COL3 = (() => {
  // (BAS3 is defined in 20zva, after this file: its helpers are reached when first called, never at load)
  const S3 = {}; for (const k of ['group', 'gput', 'gitem', 'ghide', 'gdone', 'eyeAtt', 'alongAtt', 'unitSeg', 'unitBall', 'unitSpike', 'mm', 'Rx', 'Rz']) S3[k] = (...a) => BAS3[k](...a);
  const MN = MOON3, Y = YUG3, A = AUR3, K = GB_KIT, { TAU, cl, lerp, vadd, vsub, vmul, vlen, vnrm, vcross, vdot, M3 } = K, lowFx = K.lowFx;
  Object.assign(Y.LIGHT, {
    cove: { lk: vnrm([-0.5, 0.32, 0.82]), ls: vnrm([0.1, 0.25, 0.96]), lr: vnrm([0.35, -0.86, 0.38]), key: [1.78, 1.78, 1.86], rim: [0.95, 1.0, 1.25] },
    lagoon: { lk: vnrm([-0.5, 0.42, 0.76]), ls: vnrm([0.1, 0.3, 0.95]), lr: vnrm([0.3, -0.88, 0.37]), key: [1.62, 1.78, 1.88], rim: [0.45, 1.35, 1.55] },
    lake: { lk: vnrm([-0.45, 0.4, 0.8]), ls: vnrm([0.1, 0.2, 0.97]), lr: vnrm([0.3, -0.88, 0.37]), key: [1.42, 1.38, 1.62], rim: [1.25, 0.5, 1.5] } });
  const MAT = { HIDE: 1350, PRISM: 1351, EYE: 1352, GEM: 1353, BELL: 1355, TENT: 1356, FRAG: 1357, SPH: 1360, FIS: 1361, LENS: 1362, RIB: 1363, RING: 1365, BLENS: 1366, STONE: 1367 };
  Object.assign(A.LIGHT, { lake: Y.LIGHT.lake });   // (AUR3's kept pictures read their light here: Chromatica's beacons)
  const HUE = ['#FF5C7A', '#FF9F43', '#FFE37A', '#5FE0A0', '#4FB8FF', '#B07CFF'], UNSEEN = '#E04CFF', UNSEEN2 = '#4CFFD8';
  /* a mesh written by hand: vertices with their own material, edge and aux attributes (flat facets, strips) */
  function raw() { const P = [], N = [], AT = [], I = [];
    const v = (p, n, m, e, a) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); AT.push(m, e || 0, a == null ? 1 : a); return P.length / 3 - 1; };
    // a flat triangle (its own vertices, its own normal, turned away from `out` when given)
    const ftri = (a, b, c, m, ea, eb, ec, aa, out) => { let n = vnrm(vcross(vsub(b, a), vsub(c, a))); if (out && vdot(n, vsub(a, out)) < 0) n = vmul(n, -1); const i = v(a, n, m, ea, aa), j = v(b, n, m, eb, aa), k = v(c, n, m, ec, aa); I.push(i, j, k); };
    return { v, ftri, tri: (a, b, c) => I.push(a, b, c), get n() { return P.length / 3; },
      done() { const nv = P.length / 3; return { pos: new Float32Array(P), nrm: new Float32Array(N), att: new Float32Array(AT), idx: nv > 65535 ? new Uint32Array(I) : new Uint16Array(I), nv, ntri: I.length / 3, gl: null }; } }; }
  /* several meshes in one (each its own place in the arrays): a grid per tentacle, one draw for them all; view(k) a grid of it
     that YUG3.sweep can write into (its commit on the whole) */
  function multiGrid(n, nu, nv, att, m) { const G = Y.mkGrid(nu, nv * n + (n - 1), (i, j) => att(i, j % (nv + 1), Math.floor(j / (nv + 1))), m), n1 = nu + 1, per = n1 * (nv + 1);
    // (rows between the grids are degenerate seams: their triangles are dropped from the index)
    const I = [], src = G.idx; for (let q = 0; q < src.length; q += 6) { const a = src[q], row = Math.floor(a / n1); if ((row + 1) % (nv + 1) === 0) continue; for (let w = 0; w < 6; w++) I.push(src[q + w]); }
    G.idx = G.nv > 65535 ? new Uint32Array(I) : new Uint16Array(I); G.ntri = I.length / 3;
    G.views = Array.from({ length: n }, (_, k) => ({ nu, nvv: nv, pos: G.pos.subarray(k * per * 3, (k + 1) * per * 3), nrm: G.nrm.subarray(k * per * 3, (k + 1) * per * 3) })); return G; }
  /* the floor's marks (on the FGFX painter): a tell's share 0..1, then 1..2 its strike fading */
  const prog = (age, t, done) => cl(age / t) * 0.999 + (done ? 1 : 0);
  // a disc (881): mode 0 harm, 1 a shadow swelling in it, 2 its edge running through the hues, 3 a darkening fill, 4 a soft reach
  const disc = (Q, X, Y0, R, col, al, pg, sd, md) => Q.quad(881, X, Y0, R * 1.1, 0, 0, R * 1.1, col, al, pg, sd || 0, md || 0);
  // a lane (882) from (X0, Y0) along a, L px long, W px wide: mode 0 harm (fill, rails, chevrons out), 1 a single colour's thin line, 2 a lane in the air's light
  const lane = (Q, X0, Y0, a, L, W, col, al, pg, sd, md) => { const ca = Math.cos(a), sa = Math.sin(a), hl = L / 2, hw = W / 2 * 1.25; Q.quad(882, X0 + ca * hl, Y0 + sa * hl, ca * hl, sa * hl, -sa * hw, ca * hw, col, al, pg, (sd || 0) % 90 + (md || 0) * 100, L / Math.max(1, W)); };
  // a ring that drains (Rift 09's 787: a count told without numbers)
  const ringLeft = (Q, X, Y0, R, left, col, al) => Q.quad(787, X, Y0, R, 0, 0, R * 0.62, col, al == null ? 1 : al, cl(left), 0, 0);
  const toRGB = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const has = (o, k) => !!(o && o[k]);
  return { S3, MN, Y, A, K, MAT, HUE, UNSEEN, UNSEEN2, raw, multiGrid, prog, disc, lane, ringLeft, toRGB, has, lowFx, cl, lerp, TAU };
})();

/* ---------- (v481 CB) GRISAILLE, THE THIEF OF HUES in three dimensions (Rift 10's first boss: the Bleached Cove) ----------
   The 2D crab of 20zq-rift-fiend-colours-1.js rebuilt as a sculpted, lit GPU model from its drawing and posed every frame on the
   fight's own skeleton (its RIG: pose() for the body and shell frames, caraG(), surfC(), eyePose(), clawPose(), legPose()), so every
   part lies where the 2D drew it; hit areas, weak points, timings and the fight untouched.
   THE PRISM-SHELL: the 2D's own faceted conch (nine rings of six facets strung along its coil, twisting as they narrow to the point)
   as real crystal: each facet a shallow cut pyramid in its stolen hue, cel-lit with a bright table and a white glint on the lit
   ones, light running up the coil inside it, fine cracks (many when it is broken open); while it steals, the drunk hues blaze one by
   one and the rest drain grey; cracked, a jagged hole opens over its HEART (a white-hot faceted gem, its edges running through the
   hues) and the light leaks round the hole. Its mouth dark where the body comes out.
   THE CRAB: drained grey chitin: a broad knobbly carapace with its cloak of barnacles, the wide smirk (teeth bared when it is
   greedy, a gape when it is hurt), two eye-stalks with pale greedy eyes (an iris ringed with the hues it covets, a pupil that
   narrows as it locks on, heavy lids that blink, a swirl when it reels) turned to the pet, whip antennae, the two claws (arm, elbow,
   forearm, a knobbly palm, a fixed finger and a hinged one that opens and snaps, dark-tipped), six walking legs.
   (round 2: lit and shaded as Rift 03's bosses, scarier: wet pitted salt-crusted chitin bled with the stolen hues, rostral horns and a
   serrated rim of spines, barnacle volcanoes, hooked toothed mandibles, broken-toothed claws, spined legs with dagger tips, glistening
   veined eyes; the shell real crystal (refracted depths, fire, chipped frosted rims, glints) with raw crystal clusters grown out of it;
   occluder spheres for soft shadows between its parts; as a crush, the beams or the theft are readied it rears on its hind legs and
   spreads its claws (visual only).)
   (round 3: the shell glows from within in its stolen hues (brighter at its rims, chips and fractures, pulsing; blazing in the theft;
   grey as it dies), with a soft baked halo round it laid additively after the pass; cracked, a modelled break: thick shards splayed
   out from the jagged hole, a cavity lit white-hot from below, the heart a brilliant-cut crystal at its weak point, light leaking
   from the fracture lines.)
   Draws: the shell, the crab (one group of ~72 parts), the gem and the break while bared: 2-4. Its light (FGFX, one pass in the air): the shell's
   glow drifting through its hues, the locked eyes' pale glow, the heart's light, the dizzy stars, the beams as they fire, a burst of
   colour at each phase and at its death. Death (its fight has no ending of its own; drawn over the field while the win plays): it
   flinches, the stolen colours burst out of the shell and it drains grey, slumps, and sinks back into the sand it rose from.
   Its marks (one FGFX pass, under everything): the drain's grey spreading over the sand, the pincer's circle with its shadow
   swelling, the snip's line, the beams' lines in their hues, the flare's circle in all six, the dents, the bulges where greylings
   will burst out, the glinting shards; the stun's draining ring (no countdown numbers). */
const GRISAILLE_GL = (() => {
  const C3 = COL3, S3 = C3.S3, MN = C3.MN, Y = C3.Y, A = C3.A, K = C3.K, { TAU, cl, lerp, vadd, vsub, vmul, vnrm, vcross, vdot, vlen, M3 } = K, MAT = C3.MAT, HUE = C3.HUE, nowMs = K.nowMs;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.grisaille ? FIEND_DEFS.grisaille.RIG : null; } catch (e) { return null; } };
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null];
  const CFG = [{ q: 1, s: 9, eye: 22, sph: 24, n: 7 }, { q: 0.6, s: 6, eye: 14, sph: 16, n: 5 }];
  const G = A.model('Grisaille', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  const VIEW = [0, Math.SQRT1_2, Math.SQRT1_2], WHITE = '#FFFFFF', CRUSHC = '#FF8A5C', SNIPC = '#FFD36B', DRAINC = '#E4E4EE';
  const sm = u => { u = cl(u); return u * u * (3 - 2 * u); };
  /* ---- the meshes ---- */
  // the prism-shell in its own frame, its origin the heart (the 2D's rings, nine of six, and the point); flat facets cut as shallow pyramids
  function shellMesh(R0) { const B = C3.raw(), rnF = Y.rng(4711), SH = R0.SHELL, H0 = SH.heart, RW = SH.rings.map(r => r.pts.map(p => vsub(p, H0))), CW = SH.rings.map(r => vsub(r.c, H0)), AP = vsub(SH.apex, H0), N = RW.length;
    const facet = (pts, cc, hue, al, r) => { const n = pts.length; let ce = [0, 0, 0]; for (const p of pts) ce = vadd(ce, vmul(p, 1 / n)); let nn = vnrm(vcross(vsub(pts[1], pts[0]), vsub(pts[2], pts[0]))); if (vdot(nn, vsub(ce, cc)) < 0) nn = vmul(nn, -1);
      const top = vadd(ce, vmul(nn, r * 0.07)), aa = hue + al * 0.9; for (let i = 0; i < n; i++) B.ftri(top, pts[i], pts[(i + 1) % n], MAT.PRISM, 0, 1, 1, aa, cc); };
    for (let s = 0; s < N - 1; s++) for (let j = 0; j < 6; j++) { const j1 = (j + 1) % 6; facet([RW[s][j], RW[s][j1], RW[s + 1][j1], RW[s + 1][j]], vmul(vadd(CW[s], CW[s + 1]), 0.5), (j + s) % 6, s / (N - 1), SH.rings[s].r * (0.6 + 1.4 * rnF())); }
    for (let j = 0; j < 6; j++) facet([RW[N - 1][j], RW[N - 1][(j + 1) % 6], AP], CW[N - 1], (j + N - 1) % 6, 1, SH.rings[N - 1].r);
    const nFV = B.n;   // (round 3: its facets' vertices, before the clusters: the break's rays are cast against these)
    /* (round 2) clusters of raw crystal grown out of its facets: hexagonal points, each face fanned from its middle (edge 0 there, 1 at its rim: the chipped frosted edges) */
    const fan = (pts, hue, al, cc) => { const n = pts.length; let ce = [0, 0, 0]; for (const p of pts) ce = vadd(ce, vmul(p, 1 / n)); for (let i = 0; i < n; i++) B.ftri(ce, pts[i], pts[(i + 1) % n], MAT.PRISM, 0, 1, 1, hue + al * 0.9, cc); };
    const crystal = (base, dir, cr, cl, hue, al) => { const t1 = vnrm(vcross(dir, Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), t2 = vcross(dir, t1), ring = k => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU + rnF() * 0.2; return vadd(vadd(base, vmul(dir, k)), vadd(vmul(t1, Math.cos(a) * cr), vmul(t2, Math.sin(a) * cr))); });
      const r0 = ring(-cr * 0.5), r1 = ring(cl), tip = vadd(base, vmul(dir, cl + cr * (1.3 + rnF()))), cc = vadd(base, vmul(dir, cl * 0.5));
      for (let i = 0; i < 6; i++) { const i1 = (i + 1) % 6; fan([r0[i], r0[i1], r1[i1], r1[i]], hue, al, cc); B.ftri(tip, r1[i], r1[i1], MAT.PRISM, 0.2, 1, 1, hue + al * 0.9, cc); } };
    for (let s = 1; s < N - 2; s++) for (let j = 0; j < 6; j++) { if (rnF() > 0.3) continue; const j1 = (j + 1) % 6, q = [RW[s][j], RW[s][j1], RW[s + 1][j1], RW[s + 1][j]], cc = vmul(vadd(CW[s], CW[s + 1]), 0.5); let ce = [0, 0, 0]; for (const p of q) ce = vadd(ce, vmul(p, 0.25));
      const nn = vnrm(vsub(ce, cc)), r = SH.rings[s].r, hue = (j + s) % 6, al = s / (N - 1), nC = 1 + Math.floor(rnF() * 2.6);
      for (let k = 0; k < nC; k++) { const dir = vnrm(vadd(nn, [rnF() - 0.5, rnF() - 0.5, rnF() * 0.6].map(x => x * 0.55))), off = vadd(ce, vmul(vnrm(vcross(nn, [0, 0, 1])), (rnF() - 0.5) * r * 0.5)); crystal(off, dir, r * (0.06 + 0.06 * rnF()) * (k ? 0.7 : 1), r * (0.12 + 0.28 * rnF()) * (k ? 0.65 : 1), hue, al); } }
    // its mouth: the dark inside where the body comes out (a shallow cone into the shell)
    const mi = vadd(CW[0], vmul(vnrm(vsub(CW[1], CW[0])), 0.7)); for (let j = 0; j < 6; j++) B.ftri(mi, RW[0][(j + 1) % 6], RW[0][j], MAT.PRISM + 0.1, 0, 1, 1, 0, null);
    const M = B.done(); M.facetV = nFV; return M; }
  // the heart: a tall faceted gem (eight sides, a crown), upright, its middle at the origin
  /* (round 3) a brilliant cut, tall: twelve sides, a crown of two steps and a table, a long pavilion to its point */
  function gemMesh() { const B = C3.raw(), n = 12, PR = [[0.5, 0.06], [0.38, 0.4], [0.24, 0.56]], LO = [0.3, -0.42], top = [0, 0, 0.6], bot = [0, 0, -0.9];
    const at = (r, z, i, off) => { const a = (i + (off || 0)) / n * TAU; return [Math.cos(a) * r, Math.sin(a) * r * 0.75, z]; }, q = (a, b, c, d, e, i) => { B.ftri(a, b, c, MAT.GEM, e[0], e[1], e[2], i / n, [0, 0, 0]); B.ftri(a, c, d, MAT.GEM, e[0], e[2], e[3], i / n, [0, 0, 0]); };
    for (let i = 0; i < n; i++) { const i1 = i + 1, g0 = at(PR[0][0], PR[0][1], i), g1 = at(PR[0][0], PR[0][1], i1), c0 = at(PR[1][0], PR[1][1], i, 0.5), c1 = at(PR[1][0], PR[1][1], i1, 0.5), t0 = at(PR[2][0], PR[2][1], i), t1 = at(PR[2][0], PR[2][1], i1), l0 = at(LO[0], LO[1], i, 0.5), l1 = at(LO[0], LO[1], i1, 0.5);
      B.ftri(g0, g1, c0, MAT.GEM, 1, 1, 1, i / n, [0, 0, 0]); B.ftri(g1, c1, c0, MAT.GEM, 1, 1, 1, (i + 0.5) / n, [0, 0, 0]); q(c0, c1, t1, t0, [1, 1, 1, 1], i); B.ftri(t0, t1, top, MAT.GEM, 1, 1, 0.2, i / n, [0, 0, 0]);
      B.ftri(g0, l0, g1, MAT.GEM, 1, 1, 1, i / n, [0, 0, 0]); B.ftri(g1, l0, l1, MAT.GEM, 1, 1, 1, (i + 0.5) / n, [0, 0, 0]); B.ftri(l0, bot, l1, MAT.GEM, 1, 0.3, 1, i / n, [0, 0, 0]); }
    return B.done(); }
  /* (round 3) the break: when the shell cracks open over its heart, broken crystal round the hole (the shader's own jagged hole, along the view through the heart):
     NS thick shards splayed outward from its rim (their tops fanned from their middles, their sides the white-hot fractured edges: 1351.2) and a cavity going down
     behind the heart (1351.3, edge its depth), lit from below. Fixed topology, rewritten each frame while it is open, in the shell's own frame */
  const NS = 14;
  function brkMesh() { const S = [], add = (m, e) => S.push({ m, e }), hu = i => (i % 6) + 0.27;
    for (let i = 0; i < NS; i++) { for (let k = 0; k < 4; k++) add(MAT.PRISM + 0.2, [0, 1, 1]); for (let k = 0; k < 2; k++) add(MAT.PRISM + 0.2, [0.5, 0.5, 0.5]); for (let k = 0; k < 8; k++) add(MAT.PRISM + 0.2, [1, 1, 1]); }
    for (let i = 0; i < NS; i++) { add(MAT.PRISM + 0.3, [0, 0, 0.45]); add(MAT.PRISM + 0.3, [0, 0.45, 0.45]); add(MAT.PRISM + 0.3, [0.45, 0.45, 0.85]); add(MAT.PRISM + 0.3, [0.45, 0.85, 0.85]); add(MAT.PRISM + 0.3, [0.85, 0.85, 1]); }
    const n = S.length, pos = new Float32Array(n * 9), nrm = new Float32Array(n * 9), att = new Float32Array(n * 9), idx = new Uint16Array(n * 3);
    S.forEach((q, k) => { const hue = k < NS * 14 ? hu(Math.floor(k / 14)) : hu(Math.floor((k - NS * 14) / 5)); for (let v = 0; v < 3; v++) { att[k * 9 + v * 3] = q.m; att[k * 9 + v * 3 + 1] = q.e[v]; att[k * 9 + v * 3 + 2] = hue; idx[k * 3 + v] = k * 3 + v; } });
    return { pos, nrm, att, idx, nv: n * 3, ntri: n, gl: null, dyn: true }; }
  function wtri(M, k, a, b, c, out) { let n = vcross(vsub(b, a), vsub(c, a)); const l = vlen(n); n = l > 1e-7 ? vmul(n, 1 / l) : [0, 0, 1]; if (out && vdot(n, vsub(a, out)) < 0) n = vmul(n, -1); const P = M.pos, N = M.nrm, o = k * 9;
    for (let v = 0; v < 3; v++) { const q = v === 0 ? a : v === 1 ? b : c; P[o + v * 3] = q[0]; P[o + v * 3 + 1] = q[1]; P[o + v * 3 + 2] = q[2]; N[o + v * 3] = n[0]; N[o + v * 3 + 1] = n[1]; N[o + v * 3 + 2] = n[2]; } }
  // the front-most crossing of the line q + vl t with the shell's facets (its own frame): t
  function castMax(SM, q, d) { const P = SM.pos, nV = SM.facetV || SM.nv; let best = null;
    for (let i = 0; i + 2 < nV; i += 3) { const a = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], e1 = [P[i * 3 + 3] - a[0], P[i * 3 + 4] - a[1], P[i * 3 + 5] - a[2]], e2 = [P[i * 3 + 6] - a[0], P[i * 3 + 7] - a[1], P[i * 3 + 8] - a[2]], h = vcross(d, e2), det = vdot(e1, h); if (Math.abs(det) < 1e-9) continue;
      const f = 1 / det, sv = vsub(q, a), u = f * vdot(sv, h); if (u < 0 || u > 1) continue; const qq = vcross(sv, e1), v = f * vdot(d, qq); if (v < 0 || u + v > 1) continue; const t = f * vdot(e2, qq); if (best == null || t > best) best = t; }
    return best; }
  function brkPose(BM, SM, Rs, hk, bt) { const ax = [Rs.x, Rs.y, Rs.z].map(v => vnrm(v)), vl = vnrm([vdot(ax[0], VIEW), vdot(ax[1], VIEW), vdot(ax[2], VIEW)]), b1 = vnrm(vadd(vcross(vl, [0, 0, 1]), [1e-4, 0, 0])), b2 = vcross(vl, b1);
    const hr = Math.min(1.3, hk), jr = an => hr * (1 + 0.16 * Math.sin(an * 11) + 0.08 * Math.sin(an * 5 + 1.3)), op = sm(hk), hh = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
    const surf = (an, rr) => { const q = vadd(vmul(b1, Math.cos(an) * rr), vmul(b2, Math.sin(an) * rr)), t = castMax(SM, q, vl); return vadd(q, vmul(vl, t == null ? hr : t)); };
    const radial = p => vnrm(vsub(p, vmul(vl, vdot(p, vl)))), rays = []; let t = 0;
    for (let i = 0; i < NS; i++) { const g = 0.06, a0 = (i + g) / NS * TAU + 0.1 * Math.sin(i * 3.1), a1 = (i + 1 - g) / NS * TAU + 0.1 * Math.sin((i + 1) * 3.1), r1 = 1.45 + 0.35 * hh(i), lift = hr * (0.12 + 0.3 * hh(i + 7)) * op;
      const P0 = surf(a0, jr(a0) * 1.02), P1 = surf(a1, jr(a1) * 1.02), Q0 = surf(a0, jr(a0) * r1), Q1 = surf(a1, jr(a1) * (r1 - 0.2 * hh(i + 3)));
      const up = p => vadd(vadd(p, vmul(vl, lift)), vmul(radial(p), hr * 0.14 * op)), cs = [up(P0), up(P1), vadd(Q1, vmul(vl, 0.03)), vadd(Q0, vmul(vl, 0.03))];
      let ce = [0, 0, 0]; for (const p of cs) ce = vadd(ce, vmul(p, 0.25)); let nn = vnrm(vcross(vsub(cs[1], cs[0]), vsub(cs[3], cs[0]))); if (vdot(nn, vl) < 0) nn = vmul(nn, -1);
      const th = 0.05 + 0.07 * hr, bs = cs.map(p => vsub(p, vmul(nn, th))), mid = vsub(ce, vmul(nn, th / 2));
      for (let k = 0; k < 4; k++) wtri(BM, t++, ce, cs[k], cs[(k + 1) % 4], vsub(ce, nn));
      wtri(BM, t++, bs[0], bs[1], bs[2], vadd(ce, nn)); wtri(BM, t++, bs[0], bs[2], bs[3], vadd(ce, nn));
      for (let k = 0; k < 4; k++) { const k1 = (k + 1) % 4; wtri(BM, t++, cs[k], cs[k1], bs[k1], mid); wtri(BM, t++, cs[k], bs[k1], bs[k], mid); }
      if (i % 2 === 0) rays.push(surf((i + 1) / NS * TAU, jr((i + 1) / NS * TAU))); }
    const ring = (an, k) => { const A0 = vsub(surf(an, jr(an) * 0.98), vmul(vl, 0.02)), rd = radial(A0), dA = vdot(A0, vl); return k === 0 ? A0 : k === 1 ? vadd(vmul(vl, dA * 0.4), vmul(rd, jr(an) * 0.78)) : vadd(vmul(vl, -0.3 * hr), vmul(rd, jr(an) * 0.3)); };
    const D = vmul(vl, -0.48 * hr);
    for (let i = 0; i < NS; i++) { const a0 = i / NS * TAU, a1 = (i + 1) / NS * TAU, A0 = ring(a0, 0), A1 = ring(a1, 0), B0 = ring(a0, 1), B1 = ring(a1, 1), C0 = ring(a0, 2), C1 = ring(a1, 2);
      wtri(BM, t++, A0, A1, B1, null); wtri(BM, t++, A0, B1, B0, null); wtri(BM, t++, B0, B1, C1, null); wtri(BM, t++, B0, C1, C0, null); wtri(BM, t++, C0, C1, D, null); }
    K.commit(BM); return rays; }
  // the carapace: a unit dome (scaled by the 2D's axes when placed), knobs and pits, the barnacle cloak
  /* (round 2) a spine: a chitin base, its dark point */
  const dirOf = (al, el) => [Math.cos(el) * Math.cos(al), Math.cos(el) * Math.sin(al), Math.sin(el)];
  function spk(B, a, b, r, seg) { const mid = K.vlerp(a, b, 0.55); B.tube(a, mid, r, r * 0.5, MAT.HIDE, { seg: seg || 6, cap0: 'flat', cap1: false }); B.tube(mid, b, r * 0.5, 0.003, MAT.HIDE + 0.1, { seg: seg || 6, cap0: false, cap1: false }); }
  /* the carapace: a unit dome (scaled by the 2D's axes when placed), its face at yaw 0: two rostral horns over the face, a serrated rim of spines, ridges and
     tubercles over its back, the barnacle cloak (chalky volcanoes, dark mouths), a crust of small barnacles toward the rear */
  function caraMesh(R0, C) { const B = GLM.builder(C.q); B.ell([0, 0, 0], [1, 1, 1], MAT.HIDE, { seg: C.sph + 6, rings: (C.sph + 6) >> 1 });
    const rn = Y.rng(404);
    for (const sd of [-1, 1]) { const d = dirOf(sd * 0.32, 0.3); spk(B, vmul(d, 0.93), vadd(vmul(d, 1.0), [0.55, sd * 0.1, 0.32]), 0.11, 7); const d2 = dirOf(sd * 0.62, 0.22); spk(B, vmul(d2, 0.95), vadd(vmul(d2, 1.05), [0.3, sd * 0.18, 0.2]), 0.07); }
    for (let al = -2.6; al <= 2.61; al += 0.29) { const el = -0.04 + 0.05 * Math.sin(al * 3), d = dirOf(al, el), L2 = 0.16 + 0.1 * rn() + 0.08 * Math.max(0, Math.cos(al)); spk(B, vmul(d, 0.96), vadd(vmul(d, 1.0 + L2), [0, 0, -0.05]), 0.055 + 0.02 * rn()); }
    for (let i = 0; i < 26; i++) { const al = (rn() * 2 - 1) * 2.7, el = 0.15 + rn() * 1.1, d = dirOf(al, el), s = 0.04 + rn() * 0.05; if (rn() < 0.45) spk(B, vmul(d, 0.97), vmul(d, 1.06 + s * 1.5), s * 0.8); else B.ell(vmul(d, 0.985), [s * 1.2, s, s * 1.3], MAT.HIDE, { seg: 7, rings: 4 }); }
    for (const sd of [-1, 1]) for (let k = 0; k < 9; k++) { const al = sd * (0.35 + k * 0.24), el = 0.55 - 0.04 * k, d = dirOf(al, el); B.ell(vmul(d, 0.99), [0.09, 0.05, 0.05], MAT.HIDE, { seg: 7, rings: 4 }); }
    const barn = (d, k) => { B.tube(vmul(d, 0.95), vmul(d, 1.0 + k * 0.95), k * 1.1, k * 0.62, MAT.HIDE + 0.2, { seg: 8, cap0: false, cap1: false }); B.tube(vmul(d, 1.0 + k * 0.95), vmul(d, 1.0 + k * 0.45), k * 0.6, k * 0.15, MAT.HIDE + 0.1, { seg: 8, cap0: false, cap1: 'flat' }); };
    for (const [al, el, s] of R0.BARNS) barn(dirOf(al, el), s / 1.1);
    for (let i = 0; i < 14; i++) barn(dirOf(Math.PI + (rn() * 2 - 1) * 1.1, rn() * 0.9 - 0.05), 0.04 + rn() * 0.05);
    return B.done(); }
  /* the mandibles: hooked ivory blades hinged at the mouth's sides (x forward, z up; sd its side), their inner edges toothed, their points dark */
  function mandMesh(C, sd) { const B = GLM.builder(C.q), P = t => [t, -sd * 0.42 * t * t, -0.18 * t + 0.1 * t * t * t], r = t => 0.15 * (1 - t) + 0.02;
    for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6; B.tube(P(t0), P(t1), r(t0), r(t1), t0 >= 0.6 ? MAT.HIDE + 0.1 : MAT.HIDE + 0.4, { seg: C.s, cap0: i ? false : 'round', cap1: false }); }
    for (let i = 0; i < 5; i++) { const t = 0.2 + i * 0.13, p = P(t), q = vadd(p, [0.02, -sd * (r(t) + 0.08 + 0.03 * (i % 2)), 0]); B.tube(p, q, r(t) * 0.45, 0.003, MAT.HIDE + 0.1, { seg: 5, cap0: false, cap1: false }); }
    return B.done(); }
  /* the group parts' own coordinates for the chitin's patterns (along x in edge, round it in ao, mirrored: no seam): fixed on each part however it moves */
  function uvAtt(M) { for (let i = 0; i < M.nv; i++) { const m = M.att[i * 3]; if (m < MAT.HIDE - 0.01 || m > MAT.HIDE + 0.45) continue; const y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2]; M.att[i * 3 + 1] = M.pos[i * 3]; M.att[i * 3 + 2] = Math.acos(cl(y / (Math.hypot(y, z) || 1), -1, 1)) / Math.PI; } return M; }
  /* the mouth, built on the carapace's own unit dome (placed with it, so it lies on its face whatever its breath): the 2D's mouth plane
     (x to its right, y down; its units x 1.35) wrapped round the dome at the face's place (yaw 0, elevation -0.12): the smirk, the
     stunned wobble, the teeth, the greedy dark of it, the hurt gape */
  const MK = 1.35, EL0 = -0.12;
  const onDome = (R0, x, y, lift) => { const al = -x * MK / R0.CARA.b, el = EL0 - y * MK / R0.CARA.c, k = 1 + (lift || 0); return [Math.cos(el) * Math.cos(al) * k, Math.cos(el) * Math.sin(al) * k, Math.sin(el) * k]; };
  const qb = (a, b, c, u) => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * b[0] + u * u * c[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * b[1] + u * u * c[1]];
  function lineMesh(R0, C, pts, r, m) { const B = GLM.builder(C.q); for (let i = 0; i < pts.length - 1; i++) B.tube(onDome(R0, pts[i][0], pts[i][1], 0.025), onDome(R0, pts[i + 1][0], pts[i + 1][1], 0.025), r, r, m, { seg: 5, cap0: 'round', cap1: i === pts.length - 2 ? 'round' : false }); return B; }
  function lipMesh(R0, C) { const pts = []; for (let i = 0; i <= 5; i++) pts.push(qb([-0.56, -0.16], [-0.3, -0.06], [0, -0.06], i / 5)); for (let i = 1; i <= 5; i++) pts.push(qb([0, -0.06], [0.3, -0.06], [0.56, -0.18], i / 5));
    const B = lineMesh(R0, C, pts, 0.06, MAT.HIDE + 0.3); for (const sd of [-1, 1]) B.tube(onDome(R0, sd * 0.56, -0.16 - (sd > 0 ? 0.02 : 0), 0.025), onDome(R0, sd * 0.64, -0.24, 0.025), 0.05, 0.03, MAT.HIDE + 0.3, { seg: 5, cap1: 'round' }); return B.done(); }
  function zigMesh(R0, C) { const pts = []; for (let i = 0; i <= 10; i++) pts.push([-0.42 + i * 0.084, i % 2 ? 0.05 : -0.02]); return lineMesh(R0, C, pts, 0.05, MAT.HIDE + 0.3).done(); }
  function teethMesh(R0, C) { const B = GLM.builder(C.q); for (let i = 0; i < 7; i++) { const x = -0.36 + i * 0.12, y0 = -0.07 + Math.abs(x) * 0.08 - 0.03 * (1 - Math.abs(x) * 2); B.tube(onDome(R0, x, y0, 0.03), onDome(R0, x, y0 + 0.1, 0.03), 0.05, 0.004, MAT.HIDE + 0.4, { seg: 5, cap0: 'flat', cap1: false }); } return B.done(); }
  function mawMesh(R0, C, ouch) { const B = GLM.builder(C.q); if (ouch) B.surf((u, v) => onDome(R0, 0.22 * v * Math.cos(u * TAU), 0.02 + 0.13 * v * Math.sin(u * TAU), 0.012), 14, 3, () => MAT.HIDE + 0.3);
    else B.surf((u, v) => { const x = -0.5 + u, t = 1 - 4 * x * x, top = -0.1 + 0.05 * t, bot = -0.1 + (0.06 + 0.7 * 0.24 + 0.1) * 0.5 * t; return onDome(R0, x, lerp(top, bot, v), 0.012); }, 12, 3, () => MAT.HIDE + 0.3);
    return B.done(); }
  // a finger: a curved tapering tube along x (unit length), bending k along z, dark from 0.6 of its length on
  function fingerMesh(C, k, w0, Lk, sdN) { const B = GLM.builder(C.q), P = t => [t, 0, k * t * t], r = t => (w0 * (1 - t) + 0.05) / 2 / Lk, rn = Y.rng(sdN || 5);
    for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6; B.tube(P(t0), P(t1), r(t0), r(t1), t0 >= 0.55 ? MAT.HIDE + 0.1 : MAT.HIDE, { seg: C.s, cap0: i ? false : 'round', cap1: i === 5 ? 'round' : false }); }
    /* (round 2) its cutting edge (+z, toward the other finger): a row of broken teeth, some chipped away; spines down its back */
    for (let i = 0; i < 8; i++) { if (rn() < 0.18) continue; const t = 0.1 + i * 0.095, p = P(t), rr = r(t), h = rr * (0.45 + 0.5 * rn()) * (i % 3 === 1 ? 1.35 : 1); B.tube(vadd(p, [0, 0, rr * 0.7]), vadd(p, [0.035 + 0.02 * rn(), 0, rr * 0.7 + h]), rr * 0.38, 0.004, MAT.HIDE + 0.1, { seg: 5, cap0: false, cap1: false }); }
    for (let i = 0; i < 3; i++) { const t = 0.18 + i * 0.2, p = P(t), rr = r(t); B.tube(vadd(p, [0, 0, -rr * 0.8]), vadd(p, [0.08, 0, -rr * 1.5]), rr * 0.25, 0.003, MAT.HIDE + 0.1, { seg: 5, cap0: false, cap1: false }); }
    return uvAtt(B.done()); }
  // the palm: a unit ellipsoid, knobbed and spined
  function palmMesh(C, big) { const B = GLM.builder(C.q); B.ell([0, 0, 0], [1, 1, 1], MAT.HIDE, { seg: C.sph - 2, rings: (C.sph - 2) >> 1 }); const rn = Y.rng(big ? 71 : 72);
    for (let i = 0; i < (big ? 16 : 10); i++) { const a = rn() * TAU, e = (rn() - 0.2) * 1.2, d = dirOf(a, e), s = 0.06 + rn() * 0.06; if (i % 2) spk(B, vmul(d, 0.95), vmul(d, 1.12 + s * 2.2), s * 0.9, 5); else B.sph(vmul(d, 0.97), s, MAT.HIDE, 6); } return uvAtt(B.done()); }
  // a tapering segment along x 0..1 (radius 1 at its root), a joint ring; spined: forward-raked spines round it (legs, arms)
  function segT(C, m, spined) { const B = GLM.builder(C.q); B.lathe([[0, 0.9], [0.08, 1], [0.12, 0.92], [0.9, 0.84], [1, 0.74]], m, { seg: C.s, edge: j => (j === 1 ? 0.6 : 0.1) });
    if (spined) { const rn = Y.rng(spined); for (let i = 0; i < 7; i++) { const x = 0.2 + 0.1 * i, a = rn() * TAU, d = [0, Math.cos(a), Math.sin(a)], rr = 0.9 - 0.08 * x; spk(B, vadd([x, 0, 0], vmul(d, rr * 0.9)), vadd([x + 0.12, 0, 0], vmul(d, rr * (1.6 + 0.6 * rn()))), 0.16, 5); } }
    return uvAtt(B.done()); }
  function tipT(C) { const B = GLM.builder(C.q); B.tube([0, 0, 0], [0.55, 0, 0.06], 1, 0.55, MAT.HIDE, { seg: C.s, cap0: 'round', cap1: false }); B.tube([0.55, 0, 0.06], [1.15, 0, -0.12], 0.55, 0.03, MAT.HIDE + 0.1, { seg: C.s, cap0: false, cap1: false }); spk(B, [0.5, 0, 0.5], [0.75, 0, 1.1], 0.18, 5); return uvAtt(B.done()); }
  // a lid (a cap of a shell: upper, or lower) round the eye
  function lidMesh(C, up) { const B = GLM.builder(C.q); B.ell([0, 0, 0], [1.1, 1.1, 1.1], MAT.HIDE, { seg: C.eye - 4, rings: (C.eye - 4) >> 2, th0: up ? 0 : Math.PI * 0.5, th1: up ? Math.PI * 0.5 : Math.PI }); return B.done(); }
  // the eye's own direction in its attributes for the group (BAS3.eyeAtt reads its own material's id; ours is 1352): y in edge, z in ao (+2 behind)
  function eyeDir(M) { for (let i = 0; i < M.nv; i++) { if (Math.abs(M.att[i * 3] - MAT.EYE) > 0.3) continue; const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2], l = Math.hypot(x, y, z) || 1; M.att[i * 3 + 1] = (y / l + 1) / 2; M.att[i * 3 + 2] = (z / l + 1) / 2 + (x < 0 ? 2 : 0); } return M; }
  /* the slots of the crab's group, in order (names to indices) */
  const SL = {}; let NSL = 0;
  function set(L) { if (SETS[L] && G.MESH && G.MESH['crab' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), out = {};
    out['shell' + L] = shellMesh(R0); out['gem' + L] = gemMesh(); out['brk' + L] = brkMesh();
    const cara = caraMesh(R0, C), lip = uvAtt(lipMesh(R0, C)), zig = uvAtt(zigMesh(R0, C)), teeth = uvAtt(teethMesh(R0, C)), mawO = uvAtt(mawMesh(R0, C, false)), mawX = uvAtt(mawMesh(R0, C, true)), seg = segT(C, MAT.HIDE), segA = segT(C, MAT.HIDE, 31), segL = segT(C, MAT.HIDE, 57), tip = tipT(C), ball = uvAtt(S3.unitBall(C.q, MAT.HIDE, C.s + 3)), eye = (() => { const B = GLM.builder(C.q); B.ell([0, 0, 0], [1, 1, 1], MAT.EYE, { seg: C.eye, rings: C.eye >> 1 }); return eyeDir(B.done()); })(), lidU = uvAtt(lidMesh(C, true)), lidD = uvAtt(lidMesh(C, false));
    const palmB = palmMesh(C, true), palmS = palmMesh(C, false), finL = fingerMesh(C, 0.3, 0.66, 0.966, 11), finU = fingerMesh(C, 0.36, 0.58, 1.05, 23), mdL = uvAtt(mandMesh(C, 1)), mdR = uvAtt(mandMesh(C, -1));
    const list = []; NSL = 0; const add = (nm, mesh) => { SL[nm] = NSL++; list.push(mesh); };
    /* (the carapace moves rigidly with the body: its own item, placed by its transform, not rewritten every frame) */
    out['cara' + L] = cara; add('lip', lip); add('zig', zig); add('teeth', teeth); add('mawO', mawO); add('mawX', mawX); add('mdL', mdL); add('mdR', mdR);
    for (const sd of ['L', 'R']) { add('st0' + sd, seg); add('st1' + sd, seg); add('sock' + sd, ball); add('eye' + sd, eye); add('lidU' + sd, lidU); add('lidD' + sd, lidD); for (let i = 0; i < 4; i++) add('an' + i + sd, seg); }
    for (const sd of ['B', 'S']) { add('arm' + sd, segA); add('elb' + sd, ball); add('fore' + sd, segA); add('palm' + sd, sd === 'B' ? palmB : palmS); add('finL' + sd, finL); add('finU' + sd, finU); }
    for (const sd of ['L', 'R']) for (let k = 0; k < 3; k++) { add('lg0' + k + sd, segL); add('lg1' + k + sd, segL); add('kn' + k + sd, ball); add('lt' + k + sd, tip); }
    out['crab' + L] = S3.group(list);
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* ---------- posing on the fight's skeleton ---------- */
  // the dying crab's state over the fight's own (visual only: nothing of the fight's is written)
  function dieMem(M, k) { const s1 = sm(k / 0.5), s2 = sm((k - 0.35) / 1.0), s3 = sm((k - 1.2) / 2.1);
    return Object.assign({}, M, { recoil: Math.max(M.recoil || 0, 0.9 * (1 - s2)), stagK: Math.max(M.stagK || 0, s2), dizzy: s2, hide: 0, hug: 0, raise: 0, slamK: 0, snip: 0, pat: 0, lock: 0, greed: 0, glow: 0.25 + 1.4 * s1 * (1 - s2), thK: s2, litN: 0, alt: -6.5 * s3 * s3, spdK: 0, ouch: s1 > 0.2 && s2 < 0.8 ? 1 : 0, clack: 0, evil: 0, heart: 0 }); }
  /* (round 2) the anticipation's targets from the fight's own tells: [rear-up, claws spread], eased in and out (the first frame takes them at once) */
  function anticK(M, bt) { const cr = M.cr, bm = M.bm, sn = cr && cr.sn, th = M.th; let r = 0, s = 0;
    if (cr && cr.state === 'shown') { r = 1; s = 1; } if (bm && bm.state === 'shown') { r = Math.max(r, 0.75); s = Math.max(s, 0.6); } if (sn && sn.state === 'shown') { r = Math.max(r, 0.3); s = Math.max(s, 0.5); } if (th && th.shown && !th.done) r = Math.max(r, 0.45);
    if (M.cbAnT == null || !M.cbAn) { M.cbAn = [r, s]; M.cbAnT = bt; return M.cbAn; }
    const k = 1 - Math.exp(-cl(bt - M.cbAnT, 0, 0.1) * 7); M.cbAnT = bt; M.cbAn[0] += (r - M.cbAn[0]) * k; M.cbAn[1] += (s - M.cbAn[1]) * k; return M.cbAn; }
  function pose(FX, m, o) { const R0 = RIG(), L = MN.lod(); set(L); const ME = G.MESH, M0 = FX.mem || {}, M = o.die != null ? dieMem(M0, o.die) : M0, P = R0.pose(m, M), ox = m.x, oy = m.y, items = [], halo = [];
    const I = K.I3(), Rb = A.frameOf(P.W0, 1), Rs = A.frameOf(P.Ws, 1), bt = M.bt || 0, hide = P.hide, fl2 = o.flash ? 1 : 0, dk = o.die != null ? sm((o.die - 0.35) / 1.2) : 0, occ = [];
    /* (round 2) its anticipation (visual only, over the fight's own skeleton): it rears up on its hind legs about a pivot behind it (its front raised, the legs' tips
       left on the sand) and spreads its claws as a blow comes; xp / xR carry a point / a frame through that (w: the share of it, for the legs' lower joints) */
    const AN = o.die != null ? [0, 0] : anticK(M0, bt), rk = AN[0], fw0 = P.fw, piv = [P.B.x - fw0[0] * 1.6, P.B.y - fw0[1] * 1.6, 0], ax = [-fw0[1], fw0[0], 0];
    const XR = w => rk * w > 0.004 ? K.rotAxis(ax, -0.3 * rk * w) : null, XR1 = XR(1), xm = w => w === 1 ? XR1 : XR(w);
    const xp = (p, w) => { const Rm = xm(w == null ? 1 : w); return Rm ? vadd(piv, K.mv(Rm, vsub(p, piv))) : p; }, xR = (R, w) => { const Rm = xm(w == null ? 1 : w); return Rm ? K.mm(Rm, R) : R; };
    const rel0 = p => [p[0] - ox, p[1] - oy, p[2]], rel = p => rel0(xp(p, 1));
    // the shell: its own draw (its hues, the theft's lit facets, its glow, the heart's hole)
    let brk = null; const hk = M.heart || 0, s3 = R0.shellC(P), thK = M.thK || 0, litN = thK > 0.01 ? Math.round(M.litN || 0) : 0;
    occ.push([...rel(s3), (R0.SHELL.rings[1] ? R0.SHELL.rings[1].r : 1.5) * 0.85]);
    items.push({ mesh: ME['shell' + L], R: xR(Rs), o: rel(s3), glow: cl(M.glow == null ? 0.25 : M.glow, 0, 2), glow2: fl2 * 0.5 + (M.shellHit || 0) * 0.6, spill: hk, kind: litN, fx: cl(thK), wear: cl(M.crack || 0), outline: hk < 0.02 });   // (no ink hull while the hole is open: it would fill the hole)
    // the heart, bared
    if (hk > 0.02) { const pul = (1 + 0.07 * Math.sin(bt * 6) + (M.heartHit || 0) * 0.18) * hk;
      items.push({ mesh: ME['gem' + L], R: I, o: rel(vadd(s3, vmul(VIEW, 0.15))), sc: [pul * 0.9, pul * 0.9, pul * 0.95], glow: 0.7 + 0.3 * Math.sin(bt * 5) + (M.heartHit || 0), glow2: 0, spill: (bt * 0.5) % 1, outline: false });
      halo.push([s3, 1.8 * hk, WHITE, (0.18 + 0.08 * Math.sin(bt * 5)) * hk], [s3, 1.5 * hk, HUE[Math.floor(bt * 2) % 6], 0.22 * hk]);
      const BK = ME['brk' + L], rays = brkPose(BK, ME['shell' + L], Rs, hk, bt), RsW = xR(Rs), s3w = xp(s3, 1); brk = { c: s3w, rays: rays.map(p => vadd(s3w, K.mv(RsW, p))) };
      items.push({ mesh: BK, R: RsW, o: rel(s3), glow: cl(M.glow == null ? 0.25 : M.glow, 0, 2), glow2: fl2 * 0.5 + (M.heartHit || 0) * 0.5, spill: 0, kind: 0, fx: 0, wear: 0, outline: false }); }
    // the crab: every part placed in the group
    const CR = ME['crab' + L], put = (nm, R, oo, sc, w) => S3.gput(CR, SL[nm], xR(R, w), rel0(xp(oo, w)), sc), hideS = nm => S3.ghide(CR, SL[nm]);
    const seg = (nm, a, b, r, wa, wb) => { const a2 = xp(a, wa), b2 = xp(b, wb), d = vsub(b2, a2), Lq = vlen(d); if (Lq < 1e-3 || r < 1e-3) { hideS(nm); return; } S3.gput(CR, SL[nm], Y.along(d), rel0(a2), [Lq, r, r]); };
    const ball = (nm, p, r, w) => { if (r < 1e-3) { hideS(nm); return; } put(nm, I, p, [r, r, r], w); };
    const fadeK = (a, b) => 1 - sm((hide - a) / (b - a));
    // the carapace (the 2D's ellipsoid and its axes), the mouth on its face, the mandibles either side of it
    { const cg = R0.caraG(P, M), kc = fadeK(0.6, 0.92), A2 = vmul(cg.A, 0.8 + 0.2 * kc), op = cl(((M.greed || 0) - 0.3) / 0.7), ouch = (M.ouch || 0) > 0.05, stun = m.stunT > 0 || dk > 0.5, mouth = (nm, on) => { if (on && kc > 0.02) put(nm, Rb, cg.g, A2); else hideS(nm); };
      if (kc > 0.02) { items.push({ mesh: ME['cara' + L], R: xR(Rb), o: rel(cg.g), sc: A2, glow2: fl2 * 0.5, fx: dk, wear: 0.5 }); occ.push([...rel(cg.g), Math.min(A2[0], A2[1], A2[2]) * 0.92]); }
      mouth('lip', !stun && !ouch); mouth('zig', stun); mouth('teeth', op > 0.3 && !ouch && !stun); mouth('mawO', op > 0.3 && !ouch && !stun); mouth('mawX', ouch && !stun);
      const mo = cl(0.12 + 0.4 * op + (ouch ? 0.55 : 0) + 0.6 * (M.clack || 0) + (stun ? 0.3 : 0) + 0.06 * Math.sin(bt * 9) + 0.35 * rk), ms = 0.62 * A2[1];
      for (const sd of [1, -1]) { const nm = sd > 0 ? 'mdL' : 'mdR'; if (kc < 0.02) { hideS(nm); continue; } const h = onDome(R0, -sd * 0.3, 0.1, 0), wp = vadd(cg.g, K.mv(Rb, [h[0] * A2[0], h[1] * A2[1], h[2] * A2[2]]));
        put(nm, K.mm(Rb, K.mm(Y.rotZ(sd * (mo * 0.85 - 0.1)), K.rotAxis([0, 1, 0], 0.25 - 0.3 * mo))), wp, [ms, ms, ms]); } }
    // the eye-stalks and their eyes, the antennae
    const me = FX.me || { x: m.x, y: m.y + 6 }, lk = M.lock || 0, gr2 = M.greed || 0, bl = cl(M.blink || 0), dz = (M.dizzy || 0) > 0.5 && (m.stunT > 0 || dk > 0);
    for (const sd of [-1, 1]) { const K2 = sd < 0 ? 'L' : 'R', ke = fadeK(0.5, 0.8), E = R0.eyePose(P, M, sd);
      if (ke < 0.03) { for (const nm of ['st0', 'st1', 'sock', 'eye', 'lidU', 'lidD']) hideS(nm + K2); }
      else { const so = K.vlerp(E.base, E.tip, 0.8); seg('st0' + K2, E.base, E.mid, 0.13 * ke); seg('st1' + K2, E.mid, so, 0.11 * ke); ball('sock' + K2, so, 0.17 * ke);
        const r = E.r * ke, toPet = vnrm(vsub([me.x, me.y, 0.5], E.tip)), gz = vnrm(vadd(vmul(VIEW, 1.0), vmul(toPet, 0.55))), Re = K.frameXZ(gz, [0, 0, 1]);
        put('eye' + K2, Re, E.tip, [r, r, r]);
        // the lids: a heavy greedy upper lid (wide open when it locks on), a smug lower one; a blink shuts both
        /* the lids (each a half shell turned about the eye's side axis): the upper covers what lies above its edge's elevation, the lower
           what lies below; the 2D's heavy greedy lid (its edge from 1.05 - 1.25 x heavy of the radius over the middle), the smug lower
           one (0.82 - 0.12 x greed under it); a blink shuts both */
        const heavy = (0.42 + gr2 * 0.25) * (1 - lk * 0.85), eU = Math.asin(cl(1.05 - heavy * 1.25, -1, 1)), eD = Math.asin(cl(0.82 - gr2 * 0.12, -1, 1)), ry = a => S3.mm(Re, M3([Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]));
        if (dz) { put('lidU' + K2, ry(-0.35), E.tip, [r, r, r]); put('lidD' + K2, ry(0.5), E.tip, [r, r, r]); }
        else if ((M.ouch || 0) > 0.05) { put('lidU' + K2, ry(0.15), E.tip, [r, r, r]); put('lidD' + K2, ry(0.05), E.tip, [r, r, r]); }
        else { put('lidU' + K2, ry(lerp(-eU, 1.5, bl)), E.tip, [r, r, r]); put('lidD' + K2, ry(lerp(eD, -1.5, bl)), E.tip, [r, r, r]); }
        if (lk > 0.05) halo.push([E.tip, 1.3, '#E8E8FF', lk * 0.45]); }
      const ka = fadeK(0.4, 0.7), ab = P.W0(R0.CARA.u + 1.1 - hide, sd * 0.16, R0.CARA.h + 0.15);
      if (ka < 0.03) { for (let i = 0; i < 4; i++) hideS('an' + i + K2); }
      else { const pt = t => { const sw = Math.sin(bt * 2.3 + t * 4 + sd) * 0.18 * t; return vadd(ab, P.dirW(t * 1.9 * (1 - hide * 0.7), sd * (t * 1.1 + t * t * 1.5 + sw), Math.sin(t * 2.4) * 1.25 - t * t * 0.3)); };
        for (let i = 0; i < 4; i++) seg('an' + i + K2, pt(i / 4), pt((i + 1) / 4), (0.06 - i * 0.009) * ka); } }
    // the claws: arm, elbow, forearm, palm, the fixed finger below and the hinged one above
    for (const sd of [R0.BIG, R0.SMALL]) { const K2 = sd === R0.BIG ? 'B' : 'S', s = R0.clawPose(P, M, sd).s, kc = sd === R0.BIG ? 1 : fadeK(0.6, 0.85); let Q = R0.clawPose(P, M, sd);
      if (kc < 0.03) { for (const nm of ['arm', 'elb', 'fore', 'palm', 'finL', 'finU']) hideS(nm + K2); continue; }
      // (round 2) claws spread wide and raised as a blow comes: turned out about the shoulder, opened
      if (AN[1] > 0.01) { const sp = AN[1], lat = Math.sign(vdot(vsub(Q.sh, [P.B.x, P.B.y, Q.sh[2]]), ax)) || 1, Rz2 = K.rotAxis([0, 0, 1], lat * 0.38 * sp), up = [0, 0, 0.55 * sp], rp = (p, k) => vadd(vadd(Q.sh, K.mv(Rz2, vsub(p, Q.sh))), vmul(up, k));
        Q = Object.assign({}, Q, { el: rp(Q.el, 0.5), wrist: rp(Q.wrist, 1), pc: rp(Q.pc, 1), d: K.mv(Rz2, Q.d), side: K.mv(Rz2, Q.side), up: K.mv(Rz2, Q.up), open: Math.max(Q.open, 0.85 * sp) }); }
      occ.push([...rel(Q.pc), Q.b * kc * 0.9]);
      seg('arm' + K2, Q.sh, Q.el, 0.27 * s * kc); ball('elb' + K2, Q.el, 0.34 * s * kc); seg('fore' + K2, Q.el, Q.wrist, 0.25 * s * kc);
      put('palm' + K2, M3(Q.d, Q.side, Q.up), Q.pc, [Q.a * kc, Q.b * kc, Q.c * kc]);
      const th = 0.08 + Q.open * 0.85, dd = vnrm(vadd(vmul(Q.d, Math.cos(th)), vmul(Q.up, Math.sin(th)))), ud = vnrm(vsub(vmul(Q.up, Math.cos(th)), vmul(Q.d, Math.sin(th))));
      const fin = (nm, b0, dir, bend, Lf) => { const z = vnrm(bend), yv = vnrm(vcross(z, dir)), zz = vcross(dir, yv); put(nm, M3(dir, yv, zz), b0, [Lf * kc, Lf * kc, Lf * kc]); };
      fin('finL' + K2, vadd(vadd(Q.pc, vmul(Q.d, Q.a * 0.6)), vmul(Q.up, -Q.c * 0.34)), Q.d, Q.up, Q.L * 0.92);
      fin('finU' + K2, vadd(vadd(Q.pc, vmul(Q.d, Q.a * 0.5)), vmul(Q.up, Q.c * 0.42)), dd, vmul(ud, -1), Q.L);   // (the 2D's bend: -0.36 along ud)
      if (sd === R0.BIG && (M.clawHit || 0) > 0.05) halo.push([Q.pc, 1.4, '#FFFFFF', (M.clawHit || 0) * 0.4]); }
    // the legs
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const K2 = k + (sd < 0 ? 'L' : 'R'), Lg = R0.legPose(P, M, sd, k), kl = fadeK(0.6, 0.9);
      if (kl < 0.03) { for (const nm of ['lg0', 'lg1', 'kn', 'lt']) hideS(nm + K2); continue; }
      seg('lg0' + K2, Lg.hip, Lg.knee, 0.23 * kl); seg('lg1' + K2, Lg.knee, Lg.ank, 0.2 * kl, 1, 0.45); ball('kn' + K2, Lg.knee, 0.24 * kl); seg('lt' + K2, Lg.ank, Lg.tip, 0.17 * kl, 0.45, 0); }
    S3.gdone(CR);
    items.push({ mesh: CR, kind: 2 + (dz ? 1 : 0), glow: lk, glow2: fl2 * 0.5 + (M.clawHit || 0) * 0.5, spill: lk > 0.3 ? 0.22 : 0.42 + gr2 * 0.08, fx: dk, wear: 0.5 });
    // the shell's glow, drifting from hue to hue
    { const u = bt * 0.3, i0 = Math.floor(u) % 6, fr = u - Math.floor(u), a = (0.1 + (M.glow || 0.25) * 0.22) * (1 - dk); halo.push([s3, 4.8, HUE[i0], a * (1 - fr) * 0.8], [s3, 4.8, HUE[(i0 + 1) % 6], a * fr * 0.8]); }
    for (const h of halo) h[0] = xp(h[0], 1);
    INFO.lod = L; return { items, halo, P, s3, M, occ, brk, s3w: xp(s3, 1), dk, thK }; }

  function draw(c, FX, m, X, Y0, T, t, die) { if (!gpu()) return false; const M = FX.mem || {}; let R;
    try { const t0 = nowMs(); R = pose(FX, m, { flash: m.flash > 0, die }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Grisaille: pose', e); return false; }
    /* (a blow's flash is the materials' own: the pass's added copy washed the pale crab out) */
    let ok = false; try { ok = MN.draw(c, X, Y0, T, R.items, { light: 'cove', t: M.bt || t, flash: 0, clip: 0, occ: R.occ, outlineCol: [0.06, 0.06, 0.08] }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Grisaille: draw', e); }
    /* (round 3) its glow: a soft picture of light round the shell in its drifting hues, laid additively after the pass (no blended GPU pass), pulsing, brightest in the theft, fading grey as it dies */
    if (ok && typeof glowSprite === 'function') { const sw = R.s3w, bt = M.bt || t, u = bt * 0.3, i0 = Math.floor(u) % 6, fr = u - Math.floor(u), q = [X + (sw[0] - m.x) * T, Y0 + (sw[1] - m.y - sw[2]) * T - T * 0.9], rw = T * 3.4, rh = T * 4.6;
      const k = (0.4 + 0.1 * Math.sin(bt * 2.2) + 0.3 * (R.thK || 0) + 0.1 * cl(M.glow || 0, 0, 2)) * (1 - (R.dk || 0)), cs = R.dk > 0.3 ? [['#B8B8C4', 0.6]] : [[HUE[i0], 1 - fr], [HUE[(i0 + 1) % 6], fr]];
      if (k > 0.01) { c.save(); c.globalCompositeOperation = 'lighter'; const a0 = c.globalAlpha; for (const [col, w] of cs) { c.globalAlpha = a0 * Math.min(1, k * w); blitSized(c, glowSprite(col), q[0] - rw, q[1] - rh, rw * 2, rh * 2); } c.restore(); } }
    if (ok) draw.last = R; return ok; }

  /* ---------- on the floor: the drain, the pincer, the snip, the beams' lines, the flare, dents, bulges, shards ---------- */
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return false; const F = A.fg(); if (!F || !G.on() || !RIG()) { M.cbGL = false; return false; }
    M.cbGL = true; const R0 = RIG(), sx = FX.sx, sy = FX.sy, C0 = FX.C, Q = F.begin(c, null), pu = 0.5 + 0.5 * Math.sin(t * 8);
    try {
      // its shadow on the sand (the last frame's pose; it fades as it sinks)
      { const L0 = draw.last, PP = L0 && L0.P ? L0.P : R0.pose(m, M), alt = L0 && L0.M ? (L0.M.alt || 0) : (M.alt || 0), fw = PP.fw; if (alt > -2) Q.sshadow(sx(PP.B.x - fw[0] * 0.5) + T * 0.25, sy(PP.B.y - fw[1] * 0.5) + T * 0.35, T * 4.3, T * 2.6, 0.42 * cl(1 + alt / 2) * (m.dead && M.cbDie != null && t - M.cbDie > 3.5 ? 0 : 1), '#24242F'); }
      // the shards of colour glinting in the sand (dim while it drinks their colour)
      { const dim = 1 - (M.thK || 0) * 0.7; R0.SHARDS.forEach(([x, y, h, s], i) => { const X = sx(C0.x + x), Y0 = sy(C0.y + y) - T * s * 0.3; Q.glow(X, Y0, T * s * 0.95, HUE[h], (0.3 + 0.12 * Math.sin(t * 1.7 + i * 1.9)) * dim); const k = (t * 0.45 + i * 0.37) % 1; if (k < 0.12 && !C3.lowFx()) Q.star(X + T * s * 0.1, Y0 - T * s * 0.4, T * 0.5 * Math.sin(k / 0.12 * Math.PI), 0.9 * dim, WHITE); }); }
      // the dents its claws and its rising left in the sand
      for (const k of M.marks) { const a = cl((k.life - k.t) / 2.5) * cl(k.t / 0.1); if (a > 0.01) Q.quad(786, sx(k.x), sy(k.y), k.r * T * 1.05, 0, 0, k.r * T * 0.85, '#F4F4FA', a * 0.8, 1 - a, (k.seed || 1) % 40, 0); }
      // bulges in the sand where greylings are about to burst out
      for (const b of M.bumps) { const u = cl(b.t / b.dur); Q.quad(887, sx(b.x), sy(b.y), T * 1.2, 0, 0, T * 0.8, '#C2C1C8', 1, u, (b.seed || 1) % 50, pu); }
      // Drain: the ring's reach shown faintly, the grey spreading over the sand to it, then streaks drawn in to the crab
      const D = M.dr; if (D && D.state !== 'lock') { const fk = D.state === 'fade' ? cl(1 - (D.age - D.t2) / D.fade) : 1, R = D.r * T; Q.quad(880, sx(D.x), sy(D.y), R * 1.08, 0, 0, R * 1.08, DRAINC, fk, cl(D.cur / D.r), (D.state === 'drain' || D.state === 'fade' ? 1 : 0), 0.9 + 0.35 * pu); }
      // Pincer Crush: the circle the great claw comes down on, its shadow swelling in it
      const Cr = M.cr; if (Cr && Cr.tx != null && (Cr.state === 'shown' || Cr.state === 'slam')) { const k = Cr.state === 'shown' ? cl((Cr.age - Cr.t0) / 0.25) : 1, u = Cr.state === 'shown' ? cl((Cr.age - Cr.t0) / Cr.wait) : 1; C3.disc(Q, sx(Cr.tx), sy(Cr.ty), Cr.r * T, CRUSHC, k, u * 0.999, 3, 1); }
      // the small claw's snip along its line
      const S = Cr && Cr.sn; if (S && (S.state === 'shown' || S.state === 'snip')) { const k = S.state === 'shown' ? cl((Cr.age - S.t0) / 0.2) : 1, u = S.state === 'snip' ? 1.15 : cl((Cr.age - S.t0) / Math.max(0.2, S.wait || 0.6)) * 0.999; C3.lane(Q, sx(S.ox), sy(S.oy), S.a, S.len * T, S.w * T, SNIPC, k, u, 5, 0); }   // (its rails on the true width)
      // Prism Beams: each line it will fire along, in its own colour (dim while the lines turn), brightest as it fires
      const B = M.bm; if (B && (B.state === 'shown' || B.state === 'fire' || B.state === 'turn')) { const k = B.state === 'shown' ? cl((B.age - B.t0) / 0.2) * (0.95 + 0.25 * pu) : B.state === 'turn' ? 0.45 : 1, u = B.state === 'shown' ? cl((B.age - B.t0) / B.show) * 0.999 : B.state === 'fire' ? 1 + cl((B.age - B.t1) / B.fire) : 0.3;
        R0.beamLines(FX, B).forEach((Ln, i) => { const X0 = sx(Ln.x0), Y0 = sy(Ln.y0), X1 = sx(Ln.ex), Y1 = sy(Ln.ey); C3.lane(Q, X0, Y0, Math.atan2(Y1 - Y0, X1 - X0), Math.hypot(X1 - X0, Y1 - Y0), B.w * T, HUE[Ln.hue], k, u, i * 7, 1); }); }
      // Hue Theft's flare: the circle the shell will flare over if the sixth facet lights, its edge running through the hues
      const Th = M.th; if (Th && Th.shown && !Th.done) { const u = cl((Th.age - Th.t5) / Math.max(0.3, Th.t0 + Th.per * 6 - Th.t5)), k = cl((Th.age - Th.t5) / 0.25); C3.disc(Q, sx(Th.x), sy(Th.y), Th.fr * T, WHITE, k, u * 0.999, 11, 2); }
      // stunned: a ring that drains round its heart (no seconds counted)
    } finally { F.flush(c); }
    R0.overLabels(c, FX, t, T); return true; }

  /* ---------- in the air: the beams as they fire, the shell's and the heart's light, a phase's burst, the death ---------- */
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.stat) return false; const F = A.fg(); if (!F || !G.on() || !RIG()) { M.cbAir = false; return false; }
    M.cbAir = true; const R0 = RIG(), sx = FX.sx, sy = FX.sy;
    // its death, drawn over the field while the win plays (the fight has no ending of its own)
    let die = null; if (m.dead) { if (M.cbDie == null) M.cbDie = t; die = Math.max(0, t - M.cbDie); if (die < 3.6) draw(c, FX, m, sx(m.x), sy(m.y), T, t, die); }
    const R = draw.last && !m.dead ? draw.last : null, P = R ? R.P : R0.pose(m, M), s3 = R0.shellC(P), SX = sx(s3[0]), SY = sy(s3[1]) - s3[2] * T;
    const Q = F.begin(c, null);
    try {
      if (R && !m.dead) for (const h of R.halo) Q.glow(sx(h[0][0]), sy(h[0][1]) - h[0][2] * T, h[1] * T, h[2], h[3]);
      // (round 3) light leaking out of the break along its fracture lines, a glow spilling from the hole
      if (R && R.brk && !m.dead) { const bc = R.brk.c, hk = M.heart || 0, Hx = sx(bc[0]), Hy = sy(bc[1]) - bc[2] * T, bt = M.bt || t; Q.glow(Hx, Hy, T * 2.2 * hk, WHITE, 0.22 * hk);
        R.brk.rays.forEach((p, k) => { const Px = sx(p[0]), Py = sy(p[1]) - p[2] * T, dx = Px - Hx, dy = Py - Hy, al = (0.3 + 0.2 * Math.sin(bt * 4 + k * 1.7)) * hk; Q.rbeam(Hx, Hy, Hx + dx * 2.6, Hy + dy * 2.6, T * 0.55, HUE[k % 6], al * 0.7, 1, 0.3); Q.rbeam(Hx, Hy, Hx + dx * 2.0, Hy + dy * 2.0, T * 0.18, WHITE, al * 0.8, 1, 0.2); }); }
      // the beams: soft rays of single colours from the shell's facets down and out over the sand
      const B = M.bm; if (B && B.state === 'fire' && !m.dead) { const u = cl((B.age - B.t1) / B.fire), al = u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85;
        R0.beamLines(FX, B).forEach(Ln => { const col = HUE[Ln.hue], ox = s3[0] + Ln.d[0] * 1.5, oy = s3[1] + Ln.d[1] * 1.5, X0 = sx(ox), Y0 = sy(oy) - (s3[2] - 0.3) * T, X1 = sx(Ln.ex), Y1 = sy(Ln.ey) - 0.3 * T;
          Q.rbeam(sx(Ln.x0), sy(Ln.y0), X1, sy(Ln.ey), T * 1.0, col, al * 0.55, 1, 0.3); Q.rbeam(X0, Y0, X1, Y1, T * 1.3, col, al * 0.8, 1, 0.35); Q.rbeam(X0, Y0, X1, Y1, T * 0.35, WHITE, al * 0.75, 1, 0.2); Q.glow(X0, Y0, T * 1.1, col, al * 0.6); }); }
      // reeling: little stars and colour sparks circling over its eyes
      if (R && (M.dizzy || 0) > 0.4 && m.stunT > 0) { const e = K.vlerp(R0.eyePose(P, M, -1).tip, R0.eyePose(P, M, 1).tip, 0.5), X = sx(e[0]), Y0 = sy(e[1]) - (e[2] + 0.9) * T, bt = M.bt || t; for (let i = 0; i < 5; i++) { const a = bt * 3.2 + i * TAU / 5; Q.star(X + Math.cos(a) * T * 1.4, Y0 + Math.sin(a) * T * 0.35, T * (i % 2 ? 0.5 : 0.38), 0.95, i % 2 ? WHITE : HUE[(i + Math.floor(bt)) % 6]); } }
      // stunned (cracked or exposed): a ring draining round its bared heart (the seconds told without numbers)
      if (m.stunT > 0 && !m.dead && (M.stunKind === 'cracked' || M.stunKind === 'exposed')) { M.cbStun = Math.max(M.cbStun || 0, m.stunT); C3.ringLeft(Q, SX, SY, T * 2.1, m.stunT / M.cbStun, WHITE, 0.9); } else M.cbStun = 0;
      // a phase: its stolen colours ring out from the shell
      if (!m.dead && FX.S.roarT > 0) { const k = cl(1 - FX.S.roarT / 2.2); for (let i = 0; i < 6; i++) Q.ring(SX, SY, T * (1.5 + k * (6 + i * 0.6)), HUE[i], (1 - k) * 0.55, T * 0.35); Q.glow(SX, SY, T * 4, WHITE, (1 - k) * 0.5); }
      // its death: the colours burst out of the shell, then grey dust where it sank
      if (die != null && die < 3.6) { const k1 = cl(die / 0.9), k2 = sm((die - 1.3) / 1.6); if (k1 < 1) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; Q.rbeam(SX, SY, SX + Math.cos(a) * T * (2 + k1 * 7), SY + Math.sin(a) * T * (1 + k1 * 4), T * 0.9, HUE[i], (1 - k1) * 0.8, 1, 0.2); Q.ring(SX, SY, T * (1 + k1 * (5 + i * 0.5)), HUE[i], (1 - k1) * 0.5, T * 0.3); } Q.glow(SX, SY, T * 4.5, WHITE, (1 - k1) * 0.7); }
        if (k2 > 0.02 && k2 < 0.99) Q.glow(sx(m.x), sy(m.y), T * 4.5, '#B8B8C4', 0.35 * Math.sin(k2 * Math.PI)); }
    } finally { F.flush(c); }
    R0.airLabels(c, FX, T, t); return true; }
  function init(FX) { if (!gpu()) return; }
  function preload(Pp) { if (!Pp || !Pp.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO);
  return { G, gpu, draw, overlay, drawFx, init, preload, info, get kit() { return A; } };
})();
