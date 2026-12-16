/* ---------- (v546) NHALEX, THE UNWRITTEN MIND in three dimensions (Rift 07, the Library's last boss: the Final Archive) ----------
   Rebuilt from scratch in v546 (the v474 model retired): the same fight, its hit areas and its warnings untouched, posed every frame on
   the fight's own state, but a new mind, sculpted and far more alive.
   THE BRAIN (960): two great hemispheres parted by a deep fissure, densely folded (two scales of gyri, the sulci cut deep and stained
   burgundy), a striped cerebellum tucked under the back; it breathes, its heart thumps twice and pauses (the hemispheres swell and
   part a hair on each beat, the veins and sulci flushing rose-gold with it), each hemisphere sways on its own. The two frontal lobes
   below still part on the golden core (961) when it is spent.
   THE EYES (962, 963): seven eyes now (the fight's three, big round, slit and small, and four more peering from the folds), each on
   its own lobe's curve, darting in quick saccades and blinking on their own; all of them shut together for its projections.
   THE SPINE (964, 965): the old plume becomes a living spinal cord of ink, swaying in an S, peristaltic swells running down it, gold
   vertebra rings riding it, two thin ink strands winding round it, its pool rippling at the foot.
   THE BODY (v547): a ribbed ink thorax hangs under the brain, banded in gold, the spine growing from its foot and the six tendrils
   from gold sockets round its middle; it swells on each heartbeat. Raised tendrils arc out to the side, never across the brain.
   THE NERVES: fine nerve threads hanging from the brain's underside, swaying, a bead of light at each tip.
   THE TENDRILS: the six ink tendrils on the fight's own curves, with a travelling writhe layered on them (none at the tip, so a stab
   still lands where it is shown), ribbed swells running along them, four gold rings each, the gold nib.
   The page ring (966, 967) and the model of Gaia (968) as before; motes of gold and rose orbiting the mind.
   LEVELS: full on High; the lighter level drops the winding strands, half the nerves and most motes. GPU buffers freed with the stage. */
const NHALEX_GL = (() => {
  const L3 = LIB3, Y = YUG3, A = AUR3, K = GB_KIT, { TAU, cl, lerp, vadd, vsub, vmul, vdot, vlen, vnrm, vcross, M3, I3, mv } = K, lowFx = K.lowFx, nowMs = K.nowMs;
  const M_LOBE = 960, M_CORE = 961, M_EYE = 962, M_LID = 963, M_INK = 964, M_NIB = 965, M_PAGE = 966, M_BAND = 967, M_GAIA = 968;
  const GOLD = '#CFAD62', GOLD_HI = '#F2DC9A', VIOLET_HI = '#CDB4FF', ROSE = '#E2456C', ROSE_HI = '#FF9DB6', IRIS = '#E9B23C', AURA = '#B89CFF', WHITE = '#FFFFFF';
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.nhalex ? FIEND_DEFS.nhalex.RIG : null; } catch (e) { return null; } };
  const G = A.model('Nhalex', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  const INFO = { lod: 0, calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 };
  const CFG = [{ q: 1, hu: 88, hv: 56, bu: 36, bv: 40, cu: 36, cv: 18, pu: 48, pr: 16, tu: 34, tr: 11, fu: 14, fr: 5, xu: 40, pg: 14, es: 22, nf: 7, mo: 10 },
    { q: 0.6, hu: 56, hv: 34, bu: 22, bv: 24, cu: 22, cv: 12, pu: 28, pr: 10, tu: 20, tr: 7, fu: 8, fr: 4, xu: 0, pg: 7, es: 14, nf: 4, mo: 4 }];
  const SQ = Math.SQRT1_2, EX = [1, 0, 0], ED = vnrm([0, 1, 1]), EW = vnrm([0, -1, 1]);   // (the facing plane: right, toward the camera, up the screen; heights built x SQ so a ball reads round)
  const LOBE_D = [0, 0, 0.55, 0.55, 1.05];   // (the frontal lobes' depth toward the viewer: LOBE_D[4], where the core sits behind them)
  const BODY = { D: 0.0, W: -2.95, ru: 2.25, rw: 1.95, rootW: -2.6 };   // (v547 the thorax under the brain: its centre (depth D, height W), radius, height; the sockets' height)
  const HEMI = { cx: 1.66, cw: 0.45, ru: 2.5, rw: 2.25, rd: 2.7, D: -0.25 }, CERE = { w: -1.5, D: -1.15, ru: 2.0, rw: 0.95, rd: 1.15 };
  // the seven eyes: [u, w (facing plane), radius, squash, roll, main eye (the fight's 0..2) or -1]; the copy's index picks its pupil (round, slit, small round)
  const EYES7 = [[-1.7, 0.78, 0.9, 0.9, 0.1, 0], [2.45, -0.45, 0.6, 0.62, -0.25, 1], [1.45, 1.45, 0.42, 1.0, 0.2, 2], [-3.05, -0.35, 0.34, 0.95, 0.3, -1], [-0.78, 1.95, 0.27, 0.62, -0.1, -1], [0.8, 0.55, 0.31, 1.0, 0.0, -1], [3.25, 0.65, 0.3, 0.95, -0.3, -1]];
  // the nerve threads: where they hang from (u, w) and how long
  const NERVES = [[-2.9, -1.0, 3.0], [-1.9, -1.55, 3.8], [-0.9, -2.05, 2.6], [0.6, -2.1, 3.4], [1.6, -1.6, 2.8], [2.7, -1.15, 3.6], [3.4, -0.6, 2.4]];
  const SETS = [null, null];
  const hs3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const sm = u => { u = cl(u); return u * u * (3 - 2 * u); };
  // the folds: two scales of gyri (where a noise crosses its middle: winding sulci), g 0 on a crest .. 1 in a sulcus
  const gyri = (x, y, z, sd) => { const n1 = Y.n3(x * 3.0 + sd * 5.3, y * 3.0 + 1.7, z * 3.0) * 0.72 + Y.n3(x * 6.1, y * 6.1 + sd, z * 6.1) * 0.28, n2 = Y.n3(x * 6.6 + 11 + sd * 3, y * 6.6, z * 6.6 + 4);
    return Math.max(Math.exp(-(((n1 - 0.5) / 0.052) ** 2)), 0.8 * Math.exp(-(((n2 - 0.5) / 0.05) ** 2))); };
  /* a hemisphere (sd -1 left, 1 right) in the brain's local frame (x right, y toward the viewer, z up the screen x SQ): vA.y how deep in a
     fold, vA.z the burgundy stain (the sulci's depths and the fissure) */
  const hemiAt = (sd, u, v) => { const H = HEMI, ph = u * TAU, th = 0.001 + v * (Math.PI - 0.002), sq = q => Math.sign(q) * Math.pow(Math.abs(q), 0.82), sx = sq(Math.sin(th) * Math.cos(ph)), sz = sq(Math.sin(th) * Math.sin(ph)), sy = Math.cos(th);
    const inner = Math.max(0, -sx * sd), outer = Math.max(0, sx * sd), rx = H.ru * (1 - 0.32 * Math.pow(inner, 2.5)) * (1 + 0.1 * outer * Math.max(0, -sz)), rz = H.rw * (1 + 0.08 * Math.max(0, sz) * inner + 0.06 * Math.max(0, -sy)), ry = H.rd * (1 - 0.08 * Math.max(0, -sz));
    const g = gyri(sx, sy, sz, sd), fis = sm((inner - 0.82) / 0.15), k = 1 - 0.085 * g + 0.012 * (1 - g);
    return { p: [sd * H.cx + sx * rx * k, H.D + sy * ry * k, (H.cw + sz * rz * k) * SQ], g, gv: Math.max(g * 0.55 * (0.4 + 0.6 * Math.max(0, sy + 0.3)), fis) }; };
  // where a hemisphere's front is at (u, w), and its outward normal there (for the eyes)
  const frontAt = (u, w) => { const H = HEMI, sd = u < 0 ? -1 : 1, dx = (u - sd * H.cx) / (H.ru * (u * sd < H.cx ? 0.7 : 1)), dz = (w - H.cw) / H.rw, q = Math.max(0.02, 1 - dx * dx - dz * dz), dy = Math.sqrt(q);
    return { d: H.D + H.rd * dy * 0.955, n: vnrm([dx / H.ru, dy / H.rd, dz / H.rw]) }; };
  // a frontal lobe (L: the fight's brow lobe u, w, ru, rw, rot): half -1 / 1, its cut face to x 0 (960.4) for the parting
  function brow(B, L, nu, nv, half) { const co = Math.cos(L.rot), si = Math.sin(L.rot), rd = Math.min(L.ru, L.rw) * 0.92, D = LOBE_D[4];
    const at = (u, v) => { const ph = half < 0 ? Math.PI / 2 + u * Math.PI : -Math.PI / 2 + u * Math.PI, th = 0.001 + v * (Math.PI - 0.002), sx = Math.sin(th) * Math.cos(ph), sz = Math.sin(th) * Math.sin(ph), sy = Math.cos(th);
      const g = gyri(sx * 0.8, sy * 0.8 + 3, sz * 0.8, half * 2), inner = Math.max(0, -sx * half), k = 1 - 0.09 * g, x = sx * L.ru * k, z = sz * L.rw * k, y = sy * rd * k;
      return { p: [L.u + x * co - z * si, D + y, (L.w + x * si + z * co) * SQ], g, gv: Math.max(g * 0.5 * Math.max(0, sy), sm((inner - 0.85) / 0.12) * 0.8) }; };
    B.surf((u, v) => at(u, v).p, nu, nv, () => M_LOBE, { e: (u, v) => at(u, v).g, a: (u, v) => at(u, v).gv });
    B.surf((u, v) => { const th = 0.001 + v * (Math.PI - 0.002), ph = -Math.PI / 2 + u * Math.PI, r = Math.sin(th), sz = r * Math.sin(ph) * 0.97, sy = Math.cos(th) * 0.97, z = sz * L.rw, y = sy * rd; return [L.u - z * si, D + y, (L.w + z * co) * SQ]; }, 6, Math.round(nv / 2), () => M_LOBE + 0.4, { e: () => 0.2, a: () => 0 }); }
  function set(L) { if (SETS[L] && G.MESH && G.MESH['hemiL' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), out = {};
    for (const [nm, sd] of [['hemiL', -1], ['hemiR', 1]]) { const B = GLM.builder(1); B.surf((u, v) => hemiAt(sd, u, v).p, C.hu, C.hv, () => M_LOBE, { e: (u, v) => hemiAt(sd, u, v).g, a: (u, v) => hemiAt(sd, u, v).gv }); out[nm + L] = B.done(); }
    { const B = GLM.builder(1), E = CERE; B.surf((u, v) => { const ph = u * TAU, th = 0.001 + v * (Math.PI - 0.002), sx = Math.sin(th) * Math.cos(ph), sz = Math.sin(th) * Math.sin(ph), sy = Math.cos(th), st = Math.abs(Math.sin(sz * 9 + sx * 0.6)), k = 1 - 0.05 * Math.pow(1 - st, 6);
        return [sx * E.ru * k, E.D + sy * E.rd * k, (E.w + sz * E.rw * k) * SQ]; }, C.cu, C.cv, () => M_LOBE, { e: (u, v) => 0.3, a: (u, v) => { const th = 0.001 + v * (Math.PI - 0.002), ph = u * TAU, sz = Math.sin(th) * Math.sin(ph), sx = Math.sin(th) * Math.cos(ph); return 0.75 * Math.pow(1 - Math.abs(Math.sin(sz * 9 + sx * 0.6)), 8); } }); out['cereb' + L] = B.done(); }
    for (const [nm, h] of [['browL', -1], ['browR', 1]]) { const B = GLM.builder(1); brow(B, R0.LOBES[4], C.bu, C.bv, h); out[nm + L] = B.done(); }
    // (v547) the body: a ribbed ink thorax, wide where it meets the brain, tapering to the spine; gold bands round it
    { const B = GLM.builder(1), Bd = BODY, at = (u, v) => { const ph = u * TAU, th = 0.001 + v * (Math.PI - 0.002), sz = Math.cos(th), rr = Math.sin(th), rib = Math.pow(0.5 + 0.5 * Math.cos(v * TAU * 4.5), 3), k = (1 + 0.16 * sz) * (1 - 0.1 * rib) * (1 - 0.05 * Math.max(0, -sz) * Math.max(0, -sz));
        return [Math.cos(ph) * rr * Bd.ru * k, Bd.D + Math.sin(ph) * rr * Bd.ru * k, (Bd.W + sz * Bd.rw) * SQ]; };
      B.surf((u, v) => at(u, v), Math.round(C.hu * 0.45), Math.round(C.hv * 0.6), () => M_INK, { e: u => u, a: (u, v) => v });
      for (const v of [0.24, 0.62]) { const th = v * Math.PI, rr = Math.sin(th) * Bd.ru * (1 + 0.16 * Math.cos(th)) * 0.985; B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, Bd.D, (Bd.W + Math.cos(th) * Bd.rw) * SQ]); B.tor([0, 0, 0], rr, 0.1, M_NIB, { seg: 30, rseg: 6 }); B.pop(); }
      out['body' + L] = B.done(); }
    { const B = GLM.builder(C.q); B.sph([0, 0, 0], 1, M_CORE, 28); out['core' + L] = B.done(); }
    { const B = GLM.builder(1); B.sph([0, 0, 0], 1, M_EYE, C.es); out['eye' + L] = Y.copies(L3.eyeAtt(B.done()), 14); }
    { const B = GLM.builder(C.q); B.ell([0, 0, 0], [1.12, 1.12, 1.12], M_LID, { seg: 20, rings: 8, th0: 0, th1: Math.PI / 2 + 0.06 }); B.tor([0, 0, Math.cos(Math.PI / 2 + 0.06) * 1.12], Math.sin(Math.PI / 2 + 0.06) * 1.12, 0.1, M_LID + 0.2, { seg: 20, rseg: 5 }); out['lid' + L] = Y.copies(B.done(), 28); }
    out['plume' + L] = Y.mkGrid(C.pu, C.pr, (i, j) => [j / C.pr, i / C.pu], M_INK);
    if (C.xu) for (let k = 0; k < 2; k++) out['helix' + k + L] = Y.mkGrid(C.xu, 4, (i, j) => [j / 4, i / C.xu], M_INK);
    for (let k = 0; k < C.nf; k++) out['fil' + k + L] = Y.mkGrid(C.fu, C.fr, (i, j) => [j / C.fr, i / C.fu], M_INK);
    { const B = GLM.builder(C.q); B.ell([0, 0, 0], [1, 1, 0.05], M_INK + 0.4, { seg: 40, rings: 10, th1: Math.PI / 2, cap: true }); out['pool' + L] = B.done(); }
    for (let k = 0; k < 6; k++) out['tend' + k + L] = Y.mkGrid(C.tu, C.tr, (i, j) => [j / C.tr, i / C.tu], M_INK);
    { const B = GLM.builder(C.q); B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0, 0, 0]); B.tor([0, 0, 0], 1, 0.22, M_NIB, { seg: 16, rseg: 6 }); B.pop(); out['ring' + L] = Y.copies(B.done(), 32); }
    { const B = GLM.builder(C.q); B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0, 0, 0]); B.tor([0, 0, 0], 1, 0.16, M_NIB, { seg: 18, rseg: 6 }); for (let k = 0; k < 4; k++) { const a = k * TAU / 4; B.ell([0, Math.cos(a) * 1.12, Math.sin(a) * 1.12], [0.18, 0.2, 0.2], M_NIB + 0.2, { seg: 8, rings: 5 }); } B.pop(); out['vert' + L] = Y.copies(B.done(), 8); }
    { const B = GLM.builder(C.q), Ln = 1.25, Wd = 0.62, pts = []; const pathPt = (t) => { if (t < 0.25) { const u = t / 0.25; return [lerp(-0.1, Ln * 0.62, u), lerp(-Wd * 0.5, -Wd * 0.22, u) - Math.sin(u * Math.PI) * 0.08]; } if (t < 0.5) { const u = (t - 0.25) / 0.25; return [lerp(Ln * 0.62, Ln, u), lerp(-Wd * 0.22, 0, u)]; } if (t < 0.75) { const u = (t - 0.5) / 0.25; return [lerp(Ln, Ln * 0.62, u), lerp(0, Wd * 0.22, u)]; } const u = (t - 0.75) / 0.25; return [lerp(Ln * 0.62, -0.1, u), lerp(Wd * 0.22, Wd * 0.5, u) + Math.sin(u * Math.PI) * 0.08]; };
      for (let i = 0; i < 24; i++) pts.push(pathPt(i / 24)); B.prism(pts, -0.06, 0.06, M_NIB + 0.2, { b: 0.025 }); out['nib' + L] = B.done(); }
    // a page of the ring (x across -1.5..1.5, y its curl toward the viewer, z up 1.95..-1.95 x SQ; vA.y across, vA.z down it)
    { const B = GLM.builder(1); B.surf((u, v) => { const x = (u - 0.5) * 3.0, z = (0.5 - v) * 3.9, cu = 0.12 * (x / 1.5) ** 2 + 0.06 * Math.sin(v * 3.1 + u * 2), fold = u > 0.8 && v > 0.86 && (u - 0.8) / 0.2 + (v - 0.86) / 0.14 >= 1 ? 0.12 : 0; return [x, cu + fold, z * SQ]; }, C.pg * 2, Math.round(C.pg * 2.6), () => M_PAGE, { e: u => u, a: (u, v) => v }); out['page' + L] = B.done(); }
    { const B = GLM.builder(C.q); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); for (let k = 0; k < 4; k++) { const a0 = k * TAU / 4 + 0.42, a1 = (k + 1) * TAU / 4 - 0.42, segs = k % 2 ? [[a0, (a0 + a1) / 2 - 0.1], [(a0 + a1) / 2 + 0.13, a1]] : [[a0, a1]];
        for (const [s0, s1] of segs) B.tor([0, 0, 0], 1, 0.035, M_BAND, { seg: 20, rseg: 6, ph0: s0, ph1: s1 }); } B.pop(); out['band' + L] = B.done(); }
    { const B = GLM.builder(C.q); B.sph([0, 0, 0], 1, M_GAIA, 36); out['gaia' + L] = B.done(); }
    { const B = GLM.builder(C.q); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); B.tor([0, 0, 0], 1.42, 0.085, M_BAND, { seg: 40, rseg: 7 }); B.pop(); B.tube([0, 0, -1.42], [0, 0, -2.1], 0.09, 0.09, M_BAND + 0.2, { seg: 10 }); B.ell([0, 0, -2.15], [0.55, 0.3, 0.1], M_BAND, { seg: 20, rings: 6 }); out['gframe' + L] = B.done(); }
    { const B = GLM.builder(C.q); B.tor([0, 0, 0], 1.18, 0.06, M_BAND, { seg: 36, rseg: 6 }); out['merid' + L] = B.done(); }
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* ---------- the life in it: a breath, a double heartbeat, darting eyes ---------- */
  const beat = bt => { const f = (bt / 1.55) % 1; return Math.exp(-(((f - 0.06) / 0.045) ** 2)) + 0.65 * Math.exp(-(((f - 0.24) / 0.05) ** 2)); };
  // an eye's own gaze: a quick dart to a new point, then a hold
  const sacc = (i, bt) => { const r = 0.45 + hs3(i, 1, 2) * 0.7, f = bt * r + hs3(i, 3, 5) * 9, n = Math.floor(f), e = sm((f - n) * 6), p = (q, s) => hs3(i, q, s) * 2 - 1;
    return [lerp(p(n - 1, 7), p(n, 7), e), lerp(p(n - 1, 8), p(n, 8), e)]; };
  const blinkOf = (i, bt) => { const f = bt * (0.2 + hs3(i, 9, 1) * 0.18) + hs3(i, 4, 4) * 7, ph = f - Math.floor(f); return ph < 0.06 ? Math.sin(ph / 0.06 * Math.PI) : 0; };
  /* ---------- posing: in the fight's world, relative to the boss's point (ox, oy) ---------- */
  const plane = a => { const c = Math.cos(a), s = Math.sin(a); return M3(vadd(vmul(EX, c), vmul(EW, s)), ED, vadd(vmul(EX, -s), vmul(EW, c))); };
  function brainItems(ME, L, M, B, s, o, items, halo, eyeK0, small) { const R0 = RIG(), P = M.P || { open: 0, boil: 0, dk: 0 }, bt = M.bt || 0, dk = P.dk || 0, boil = P.boil || 0, life = 1 - dk;
    const hb = beat(bt) * life, br = Math.sin(bt * 1.05) * life, roll = M.roll || 0, kx = 1 + (M.recoil || 0) * 0.02 + boil * Math.sin(bt * 9) * 0.015 + 0.02 * br + 0.028 * hb, kw = 1 - (M.recoil || 0) * 0.05 + 0.015 * br + 0.022 * hb;
    const Rb = plane(roll), sc = [s * kx, s * (1 + 0.02 * hb), s * kw], c0 = B, op = o.open == null ? (P.open || 0) : o.open, fl2 = o.flash ? 1 : 0, fx = dk * 0.6, Lb = R0.LOBES[4], vein = 0.25 + 0.75 * hb + boil * 0.5;
    const toW = (u, d, w) => vadd(c0, mv(Rb, [u * sc[0], d * sc[1], w * SQ * sc[2]]));
    for (const [nm, sd] of [['hemiL', -1], ['hemiR', 1]]) { const sw = Math.sin(bt * 0.7 + sd * 1.3) * 0.025 * life, Rh = plane(roll + sw); items.push({ mesh: ME[nm + L], R: Rh, o: vadd(c0, mv(Rb, [sd * 0.07 * hb * s, 0, 0.04 * Math.sin(bt * 0.9 + sd) * s * life])), sc, spill: boil, glow: vein, glow2: fl2, fx, wear: 0.3 + sd * 0.05 }); }
    items.push({ mesh: ME['cereb' + L], R: Rb, o: c0, sc, spill: boil, glow: vein * 0.6, glow2: fl2, fx, wear: 0.6 });
    for (const [nm, sd] of [['browL', -1], ['browR', 1]]) items.push({ mesh: ME[nm + L], R: Rb, o: vadd(c0, mv(Rb, [sd * (1.45 * op + 0.03 * hb) * sc[0], 0.1 * op, -0.3 * op * SQ * sc[2]])), sc, spill: boil, glow: Math.max(op, vein * 0.8), glow2: fl2, fx, wear: 0.55 + sd * 0.1 });
    if (op > 0.02 && !small) { const rC = 1.3 * (0.6 + 0.4 * op) * s * (1 + 0.06 * hb), cq = toW(Lb.u, LOBE_D[4] - 0.25, Lb.w - 0.05); items.push({ mesh: ME['core' + L], o: cq, sc: [rC, rC * 0.75, rC * 0.9 * SQ], glow: op, glow2: fl2, wear: 0.5 }); halo.push([0, cq, rC * 3.2, GOLD_HI, 0.55 * op], [0, cq, rC * 1.3, WHITE, 0.3 * op * (0.6 + 0.4 * Math.sin(bt * 7))]); }
    // the eyes: each on its lobe's curve, gazing where the fight looks plus its own darting, lidded by its own blinks (and the fight's for the three)
    const LS = ME['eye' + L], LD = ME['lid' + L], lk = M.look || [0, 0.3], eyes = M.eyes || [], mainB = eyes.length ? eyes.reduce((t, e) => t + (e.b || 0), 0) / eyes.length : 0;
    EYES7.forEach((E, i) => { const F0 = frontAt(E[0], E[1]), r = E[2] * s, sq = E[3], rl = E[4], ek = eyeK0 + i, mi = E[5], sa = sacc(i + eyeK0 * 3, bt);
      const b = small ? Math.max(blinkOf(i, bt), 0.1) : mi >= 0 ? (eyes[mi] ? eyes[mi].b : 0) : Math.max(blinkOf(i, bt), mainB * 0.9, (M.recoil || 0) * 0.6, dk);
      const p = toW(E[0], F0.d - E[2] * 0.32, E[1]), nl = vnrm(vadd(vmul([0, 1, 0], 0.45), vmul(F0.n, 0.55))), gk = mi >= 0 ? 0.22 : 0.5, lx = (mi >= 0 ? lk[0] * 0.45 : lk[0] * 0.2) + sa[0] * gk, lz = (mi >= 0 ? lk[1] * 0.25 : lk[1] * 0.1) + sa[1] * gk * 0.6;
      const gz = vnrm(mv(Rb, vadd(nl, [lx, 0, -lz]))), upv = mv(Rb, [-Math.sin(rl), 0, Math.cos(rl)]);
      K.place(LS, ek, Y.along(gz, upv), p, [r, r, r * sq]);
      const RfL = Y.along(mv(Rb, nl), upv), rot = th => { const c = Math.cos(th), s2 = Math.sin(th); return M3(vadd(vmul(RfL.x, c), vmul(RfL.z, -s2)), RfL.y, vadd(vmul(RfL.x, s2), vmul(RfL.z, c))); };
      const up = -0.95 + b * (Math.PI / 2 + 0.95), dn = 1.1 - b * (Math.PI / 2 + 1.1), Ru = rot(up), Rd0 = rot(dn), Rd = M3(Rd0.x, vmul(Rd0.y, -1), vmul(Rd0.z, -1)); K.place(LD, ek * 2, Ru, p, [r, r, r * sq]); K.place(LD, ek * 2 + 1, Rd, p, [r, r, r * sq]);
      if (!small) halo.push([0, p, r * 2.4, IRIS, (mi >= 0 ? 0.35 : 0.22) * (1 - b) * (1 - dk)]); });
    return { Rb, sc, toW, vein, hb }; }
  // a curve's frame at each point: two directions across it
  const across = (pts, i) => { const n = pts.length - 1, d = vnrm(vsub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])); let a = vcross(d, [0, 0, 1]); if (vlen(a) < 1e-3) a = [1, 0, 0]; a = vnrm(a); return [a, vcross(a, d)]; };
  function pose(FX, m, M, o) { const R0 = RIG(), L = L3.lod(), S = set(L), C0 = S.C, ME = G.MESH, ox = m.x, oy = m.y, rel = p => [p[0] - ox, p[1] - oy, p[2]], C = FX.C, P = M.P, bt = M.bt || 0, B = R0.brainAt(FX), halo = [], pre = [], items = [];
    const fl2 = o.flash ? 1 : 0, dk = P.dk || 0, boil = P.boil || 0, fx = dk * 0.6, life = 1 - dk, hb = beat(bt) * life;
    // (v547) the body's frame (the brain's), and a tendril's socket on it: raised, a back socket slides round to the side so the limb leaves clear of the brain
    const Bc = rel(B), Rbd = plane(M.roll || 0), bodyW = (u, d, w) => vadd(Bc, mv(Rbd, [u, d, w * SQ]));
    const sockAt = (k, lf) => { const ph = k * TAU / 6 + 0.26, co = Math.cos(ph), si0 = Math.sin(ph), si = lerp(si0, Math.max(si0, -0.15), sm(lf / 0.6)), cr = Math.sign(co || 1) * Math.sqrt(Math.max(0, 1 - si * si)), rr = BODY.ru * 1.01 * 0.97;
      return { p: bodyW(cr * rr, BODY.D + si * rr, BODY.rootW), out: vnrm(mv(Rbd, [cr, si, -0.25])), co: cr, si }; };
    if (o.raised) { tendrilsOnly(); return { items, halo, pre, occ: [] }; }
    // ---- its aura behind it, swelling on each heartbeat
    pre.push([0, rel(B), 6.5 + hb * 0.5, boil > 0.3 ? ROSE : AURA, (0.18 + boil * 0.25 + hb * 0.06) * life]);
    // ---- Gaia in its frame
    { const Gp = rel(R0.gaiaAt(FX)), rot = bt * 0.35, Rgl = M3(vadd(vmul(EX, Math.cos(rot)), vmul(ED, -Math.sin(rot))), vadd(vmul(EX, Math.sin(rot)), vmul(ED, Math.cos(rot))), EW);
      items.push({ mesh: ME['gaia' + L], R: Rgl, o: Gp, sc: [1.05, 1.05, 1.05 * SQ], spill: M.lit || 0, glow2: fl2, wear: 0.4 }, { mesh: ME['gframe' + L], R: plane(0), o: Gp, sc: [1.05, 1.05, 1.05 * SQ], glow2: fl2, wear: 0.7 });
      const tilt = -0.35; items.push({ mesh: ME['merid' + L], R: M3(vadd(vmul(EX, Math.cos(tilt)), vmul(EW, Math.sin(tilt))), ED, vadd(vmul(EW, Math.cos(tilt)), vmul(EX, -Math.sin(tilt)))), o: Gp, sc: [1.05, 1.05, 1.05 * SQ], glow2: fl2, wear: 0.2 });
      const lit = M.lit || 0, GP = R0.GAIA_PTS; for (let i = 0; i < lit; i++) { const [lon, lat] = GP[i], d = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)], w = vadd(Gp, mv(Rgl, [d[0] * 1.06, d[1] * 1.06, d[2] * 1.06 * SQ])), cz = vdot(mv(Rgl, d), ED); if (cz > 0) halo.push([0, w, 0.9, GOLD_HI, 0.9 * cz], [0, w, 0.3, WHITE, 0.9 * cz]); } }
    // ---- the page ring: four pages turning, its broken gilt band
    { const Rc = vadd(rel(B), [0, R0.RING_DY, 0.3]), Rr = R0.RING_R, glowK = (M.hd ? 1 : 0) + boil * 0.6; items.push({ mesh: ME['band' + L], R: plane(M.ringA || 0), o: Rc, sc: [Rr, Rr, Rr * SQ], glow2: fl2, fx, wear: 0.6 });
      for (let k = 0; k < 4; k++) { const th = (M.ringA || 0) + k * TAU / 4, rot = Math.PI / 2 - th + dk * (k % 2 ? 0.6 : -0.5) + Math.sin(bt * 0.8 + k * 1.9) * 0.06 * life, flut = 0.86 + 0.14 * Math.cos(bt * 0.9 + k * 1.7), pc = vadd(vadd(Rc, vadd(vmul(EX, Math.cos(th) * Rr), vmul(EW, Math.sin(th) * Rr * SQ))), [0, 0, -dk * dk * (3 + k * 1.5) + Math.sin(bt * 1.2 + k) * 0.12 * life]);
        items.push({ mesh: ME['page' + L], R: plane(-rot), o: pc, sc: [flut, 1, 1], kind: k, spill: M.hd ? 1 : 0, glow2: fl2, fx, wear: 0.1 + k * 0.23 }); if (glowK > 0) halo.push([0, pc, 3.5, VIOLET_HI, 0.3 * glowK]); } }
    // ---- the spine: a living cord of ink from under the brain to its pool, swaying in an S, swells running down it, gold vertebrae riding it
    const fx0 = M.fx == null ? C.x : M.fx, foot = rel([fx0, C.y + R0.FOOT_Y, 0]);
    items.push({ mesh: ME['pool' + L], o: foot, sc: [2.6 + boil * 0.8 + hb * 0.15, (2.6 + boil * 0.8 + hb * 0.15) * 0.42, 1], spill: boil, glow2: fl2, fx, wear: 0.9 });
    if (dk < 0.6) { const top = bodyW(0, BODY.D + 0.15, BODY.W - BODY.rw * 0.35), pts = [], NP = 18;
      for (let i = 0; i <= NP; i++) { const u = i / NP, sw = (Math.sin(bt * 1.4 - u * 4.2) * 0.42 + Math.sin(bt * 0.9 + u * 6.3) * 0.16) * Math.sin(u * Math.PI) * life;
        pts.push([lerp(top[0], foot[0], u) + sw + boil * Math.sin(bt * 11 + u * 9) * 0.25, lerp(top[1], foot[1], u) + Math.cos(bt * 1.1 - u * 3.5) * 0.18 * Math.sin(u * Math.PI) * life, lerp(top[2], 0.05, u)]); }
      const rad = u => (u < 0.86 ? lerp(1.15, 0.5, Math.pow(u / 0.86, 0.75)) : lerp(0.5, 1.15, (u - 0.86) / 0.14)) * (1 + boil * 0.22 * Math.sin(bt * 9 + u * 7)) * (1 - dk * 0.6), swell = u => 1 + 0.16 * Math.pow(0.5 + 0.5 * Math.sin(u * 30 - bt * 4.5), 3) * life + 0.06 * hb * (1 - u);
      const Mp = ME['plume' + L], TP = Y.sweep(Mp, pts, u => rad(u) * swell(u)); items.push({ mesh: Mp, spill: boil, glow2: fl2, fx, wear: 0.5 });
      const at = u => { const f = u * NP, q = Math.min(NP - 1, Math.floor(f)), t = f - q; return vadd(vmul(pts[q], 1 - t), vmul(pts[q + 1], t)); };
      const VT = ME['vert' + L]; for (let k = 0; k < 6; k++) { const u = 0.12 + k * 0.12, p = at(u), d = vnrm(vsub(at(Math.min(1, u + 0.03)), at(Math.max(0, u - 0.03)))), r = rad(u) * swell(u) * 1.03; K.place(VT, k, Y.along(d), p, [r * 0.4, r, r]); } for (let k = 6; k < 8; k++) K.hide(VT, k);
      K.commit(VT); items.push({ mesh: VT, glow2: fl2, fx, wear: 0.4, outline: false });
      if (C0.xu) for (let h = 0; h < 2; h++) { const hp = []; for (let i = 0; i <= 24; i++) { const u = 0.04 + i / 24 * 0.82, p = at(u), q = Math.round(u * NP), [a1, a2] = across(pts, q), an = u * 16 + bt * 1.6 + h * Math.PI, rr = rad(u) * swell(u) + 0.12; hp.push(vadd(p, vadd(vmul(a1, Math.cos(an) * rr), vmul(a2, Math.sin(an) * rr)))); }
        const Mh = ME['helix' + h + L]; Y.sweep(Mh, hp, () => 0.07); items.push({ mesh: Mh, spill: boil, glow2: fl2, fx, wear: 0.7 + h * 0.1, outline: false }); } }
    // ---- the tendrils, then the brain and its eyes
    tendrilsOnly();
    function tendrilsOnly() { const RG = ME['ring' + L]; let nr = 0; const bs = [Bc[0], Bc[1] - Bc[2]];
      (M.tend || []).forEach((tn, k) => { if (!tn.pts) return; const up = tn.lift >= 0.15 && !m.dead, lf = m.dead ? 0 : cl(tn.lift || 0), S = sockAt(k, lf);
        const sock = d => { if (!o.raised) { const r = 0.6; K.place(RG, nr++, Y.along(d), vadd(S.p, vmul(d, 0.04)), [r * 0.5, r, r]); } };
        if (o.raised ? !up : up) { sock(S.out); return; }
        const raw = tn.pts.map(rel), n = raw.length - 1, T = raw[n], R = vadd(S.p, vmul(S.out, -0.25)), d0 = vsub(R, raw[0]), Lr = sm(lf / 0.8);
        // the resting curve, its root moved onto the socket; the raised one: out to the side from the socket, then down onto the tip from above
        const sx = Math.max(-1, Math.min(1, (T[0] - Bc[0]) / 4 + S.co * 0.7)), P1 = vadd(R, [S.co * 1.2 + sx * 3.2, 1.3 + Math.max(0, S.si) * 0.6, -0.9]), P2 = vadd(T, [sx * 1.6, -0.5, 3.0 + lf * 0.6]);
        let pts = raw.map((p, i) => { const u = i / n, a = vadd(p, vmul(d0, 1 - sm(u / 0.45))); if (Lr <= 0) return a; const q = 1 - u, b = vadd(vadd(vmul(R, q * q * q), vmul(P1, 3 * q * q * u)), vadd(vmul(P2, 3 * q * u * u), vmul(T, u * u * u)));
          return [lerp(a[0], b[0], Lr), lerp(a[1], b[1], Lr), Math.max(0.2, lerp(a[2], b[2], Lr))]; });
        const amp = (0.38 - 0.28 * lf) * life; pts = pts.map((p, i) => { const u = i / n, [a1, a2] = across(pts, i), env = Math.sin(u * Math.PI) * (1 - u * 0.35);
          return vadd(p, vadd(vmul(a1, Math.sin(u * 9.5 - bt * 4.6 + k * 1.7) * amp * env), vmul(a2, Math.cos(u * 7.2 - bt * 3.7 + k * 2.3) * amp * 0.6 * env))); });
        // keep a lifted tendril off the brain: any point over its face (on screen) is pushed out to its side, or down under it
        if (Lr > 0) { const rx = 4.75, ry = 2.85, cy = bs[1] - 0.35, push = () => { for (let i = 1; i < n; i++) { const u = i / n, wq = Lr * sm(u / 0.16) * sm((1 - u) / 0.1); if (wq <= 0) continue; const p = pts[i], X = (p[0] - bs[0]) / rx, Yq = (p[1] - p[2] - cy) / ry;
              if (X * X + Yq * Yq >= 1) continue; const sg = Math.sign(X || sx || 1), dx = (sg * Math.sqrt(1 - Yq * Yq) - X) * rx, dyd = Yq > -0.2 ? (Math.sqrt(1 - X * X) - Yq) * ry : 1e9;
              if (Math.abs(dx) <= dyd) p[0] += dx * wq; else { const dz = Math.min(dyd * wq, p[2] - 0.2); p[2] -= dz; p[1] += dyd * wq - dz; } } };
          push(); for (let it = 0; it < 2; it++) { const q = pts.map(p => p.slice()); for (let i = 1; i < n; i++) for (let j = 0; j < 3; j++) pts[i][j] = q[i][j] * 0.5 + (q[i - 1][j] + q[i + 1][j]) * 0.25; } push(); }
        sock(vnrm(vadd(vsub(pts[2], pts[0]), vmul(S.out, 0.6))));
        const w0 = 1.0 * (1 - dk * 0.3), rad = u => w0 * (1 - u * 0.6) * 0.5, Mt = ME['tend' + k + L];
        Y.sweep(Mt, pts, u => rad(u) * (1 + 0.11 * Math.pow(0.5 + 0.5 * Math.sin(u * 26 - bt * 5 + k), 3) * life)); items.push({ mesh: Mt, spill: boil, glow2: fl2, fx, wear: 0.1 + k * 0.15 });
        for (const u of [0.3, 0.45, 0.6, 0.74]) { const i = Math.round(u * n), p = pts[i], d = vnrm(vsub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])), r = rad(u) * 1.08; K.place(RG, nr++, Y.along(d), p, [r * 0.35, r, r]); }
        const d = vnrm(vsub(pts[n], pts[n - 1])), Rn = Y.along(d, Math.abs(d[2]) > 0.85 ? [0, 1, 0] : [0, 0, 1]); items.push({ mesh: ME['nib' + L], R: Rn, o: vsub(pts[n], vmul(d, 0.1)), glow2: fl2, fx, wear: k * 0.17 }); });
      const used = nr; for (; nr < 32; nr++) K.hide(RG, nr); K.commit(RG); if (used) items.push({ mesh: RG, glow2: fl2, fx, wear: 0.3, outline: false }); }
    const br = brainItems(ME, L, M, rel(B), 1, { flash: o.flash }, items, halo, 0, false);
    // ---- (v547) the body under it, swelling on each heartbeat
    items.push({ mesh: ME['body' + L], R: Rbd, o: vadd(Bc, mv(Rbd, [0, 0, -0.06 * hb * SQ])), sc: [br.sc[0] * (1 + 0.035 * hb), br.sc[1] * (1 + 0.035 * hb), br.sc[2]], spill: boil, glow2: fl2, fx, wear: 0.45 });
    // ---- the nerve threads hanging from its underside, swaying, a bead of light at each tip
    if (dk < 0.8) for (let k = 0; k < C0.nf; k++) { const N = NERVES[Math.round(k * (NERVES.length - 1) / Math.max(1, C0.nf - 1))]; if (Math.abs(N[0]) < 1.3) continue; const a = br.toW(N[0], 0.35, N[1]), len = N[2] * (1 - dk * 0.5), np = [];
      for (let i = 0; i <= 8; i++) { const u = i / 8, sw = Math.sin(bt * 1.7 - u * 3 + k * 1.3) * 0.55 * u * u + Math.sin(bt * 2.9 + k) * 0.12 * u; np.push([a[0] + sw, a[1] + Math.cos(bt * 1.3 + k * 2.1 - u * 2.5) * 0.35 * u * u, Math.max(0.15, a[2] - len * u)]); }
      const Mf = ME['fil' + k + L]; Y.sweep(Mf, np, u => 0.08 * (1 - u * 0.55)); items.push({ mesh: Mf, spill: boil, glow2: fl2, fx, wear: 0.2 + k * 0.1, outline: false });
      halo.push([0, np[8], 0.55 + 0.2 * Math.sin(bt * 3 + k), boil > 0.3 ? ROSE_HI : GOLD_HI, (0.45 + 0.25 * br.hb) * life]); }
    // ---- the real projection of it out of its book (small), with its own eyes
    for (let i = 7; i < 14; i++) { K.hide(ME['eye' + L], i); K.hide(ME['lid' + L], i * 2); K.hide(ME['lid' + L], i * 2 + 1); }
    if (M.end && !m.dead) for (const Lq of M.end.list) if (Lq.on && !Lq.gone && Lq.real && Lq.a > 0.02) { const smk = 0.44 * (Lq.a * Lq.a * (3 - 2 * Lq.a)); if (smk < 0.04) continue; const Pq = R0.projAt(FX, Lq);
      brainItems(ME, L, Object.assign({}, M, { roll: Math.sin(bt * 0.7 + Lq.i) * 0.08, recoil: 0, eyes: null, P: { open: 0, boil: 0, dk: 0 } }), rel(Pq), smk, { flash: false, open: 0 }, items, halo, 7, true); }
    K.commit(ME['eye' + L]); K.commit(ME['lid' + L]); items.push({ mesh: ME['eye' + L], glow: 0.8 * (1 - dk), glow2: fl2, fx, outline: false }, { mesh: ME['lid' + L], glow2: fl2, fx, wear: 0.4 });
    // ---- motes of gold and rose orbiting the mind
    { const c0 = rel(B); for (let k = 0; k < C0.mo; k++) { const a = bt * (0.35 + (k % 3) * 0.12) + k * TAU / C0.mo, rr = 5.2 + 0.8 * Math.sin(bt * 0.6 + k * 2.3), p = vadd(c0, vadd(vmul(EX, Math.cos(a) * rr), vadd(vmul(ED, Math.sin(a) * rr * 0.45), [0, 0, Math.sin(a * 2 + k) * 1.2 + 0.6])));
        halo.push([0, p, 0.32 + 0.12 * Math.sin(bt * 4 + k), k % 3 === 1 ? ROSE_HI : GOLD_HI, 0.55 * life]); } }
    const H = HEMI, occ = [br.toW(-H.cx, H.D, H.cw).concat([1.9]), br.toW(H.cx, H.D, H.cw).concat([1.9]), br.toW(0, LOBE_D[4], R0.LOBES[4].w).concat([1.05])];
    INFO.lod = L; return { items, halo, pre, occ }; }

  /* ---------- drawing: in the fight and in the previews (paintAll's place); the copies' outlines and the tethers stay 2D ---------- */
  function paint(c, FX, m, P3, T) { if (!gpu()) return false; const M = FX.mem; if (!M || !M.P) return false; let R;
    try { const t0 = nowMs(); R = pose(FX, m, M, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Nhalex: pose', e); return false; }
    const F = A.fg(), g0 = P3(m.x, m.y, 0), X = g0[0], Y0 = g0[1], al = M.P.alpha == null ? 1 : M.P.alpha;
    if (F) { const Q = F.begin(c, null); try { Y.halos(Q, R.pre, X, Y0, T, al); } finally { F.flush(c); } }
    let ok = false; try { ok = L3.draw(c, X, Y0, T, R.items, { light: 'archive', t: M.bt || 0, flash: m.flash > 0 ? 1 : 0, occ: R.occ, alpha: al }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Nhalex: draw', e); }
    if (!ok) return false;
    if (F) { const Q = F.begin(c, null); try { Y.halos(Q, R.halo, X, Y0, T, al); } finally { F.flush(c); } } return true; }
  function init(FX) { if (!gpu()) return; A.wrapFX(FX); }
  /* ---------- its light on the archive's floor: the quill's warnings (rings of glowing ink closing in for the stabs, lanes for the
     lines: a numbered line's place in the order told by beads of light, the next one bright, the others dim; the quill's own ink
     stroke written along it), the true shelter's double ring of gold; the 2D overlay keeps the splats, the casts' ink, the projections'
     shadows, the decoy's dashed ring and the labels (M.lbGL) ---------- */
  const INKV = '#C9A0FF', DIM = '#9C88C8', ROSEL = '#F2A0D2';
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.P || !m) return false; const F = A.fg();
    if (!F || !G.on()) { M.lbGL = false; Y.marked(c, FX, t, T, null); return false; }
    M.lbGL = true; const tl = FX.S.tele.filter(s => s.aur && !s.done), nums = tl.filter(s => s.num && s.geo === 'line').sort((a, b) => (a.t - a.age) - (b.t - b.age)), next = nums[0];
    // the quill's ink along its lines (ink on the floor, under their light)
    for (const s of tl) { if (s.geo !== 'line' || s.u0 == null) continue; const wr = s.writeAt != null ? cl((FX.S.t - s.writeAt) / s.writeDur) : s.num ? 0 : 1; if (wr <= 0) continue;
      c.save(); c.translate(FX.sx(s.x), FX.sy(s.y)); c.rotate(s.a); const a0 = s.u0 * T, a1 = lerp(s.u0, s.u1, wr) * T; c.strokeStyle = '#0E0A16'; c.lineCap = 'round'; c.lineWidth = T * 0.34; c.beginPath(); c.moveTo(a0, 0); for (let q = a0; q <= a1; q += T * 0.8) c.lineTo(q, Math.sin(q / T * 0.9) * T * 0.12); c.stroke(); c.restore(); }
    const Q = F.begin(c, null);
    try { for (const s of tl) { if (s.geo === 'circle') L3.tell(Q, FX, s, T, INKV, 1); else if (s.geo === 'line') { const nx = !s.num || s === next; L3.tell(Q, FX, Object.assign({}, s, { ord: s.num || 0 }), T, s.num ? (nx ? GOLD_HI : DIM) : ROSEL); if (s.num && !nx) L3.tell(Q, FX, Object.assign({}, s, { ord: s.num, age: 0 }), T, DIM); } else if (s.geo === 'cone') L3.tell(Q, FX, s, T, ROSEL); }
      if (M.salv) { const R = M.salv.real, X = FX.sx(R.x), Yy = FX.sy(R.y), r = R.r * T, pu = 0.5 + 0.5 * Math.sin(t * 4); Q.glow(X, Yy, r * 1.25, GOLD_HI, 0.3 + 0.15 * pu); Q.ring(X, Yy, r, GOLD_HI, 0.9, T * 0.18); Q.ring(X, Yy, r - T * 0.42, GOLD_HI, 0.85, T * 0.14); } }
    finally { F.flush(c); }
    return false; }
  /* ---------- over the field: the raised tendrils (a pass of their own, over the pet), the bared core's ring ---------- */
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M.P || !M.lbGL || !gpu()) return false; const F = A.fg(); if (!F) return false;
    if (!m.dead && (M.tend || []).some(tn => tn.lift >= 0.15)) { let R; try { R = pose(FX, m, M, { raised: true, flash: m.flash > 0 }); } catch (e) { G.fail(); return false; }
      if (R.items.length) try { L3.draw(c, FX.sx(m.x), FX.sy(m.y), T, R.items, { light: 'archive', t: M.bt || 0 }, G, INFO); } catch (e) { G.fail(); } }
    const wk = FX.S.weak.core; if (wk && !wk.dead) { const cp = RIG().coreAt(FX), X = FX.sx(cp[0]), Yy = FX.sy(cp[1]) - cp[2] * T, pu = 0.5 + 0.5 * Math.sin(t * 7), Q = F.begin(c, null); try { Q.ring(X, Yy, T * (2.0 + pu * 0.3), GOLD_HI, 0.55 + 0.4 * pu, T * 0.16); } finally { F.flush(c); } }
    return true; }
  // the Last Page's time: a ring of light burning down (653) in place of the 2D's great number
  function lastPage(c, X, Y0, r, left, hot) { const F = A.fg(); if (!F) return false; const Q = F.begin(c, null); try { Q.glow(X, Y0, r * 1.5, ROSE, 0.25 + 0.2 * hot); Q.quad(653, X, Y0, r, 0, 0, r, GOLD_HI, 1, left, hot); } finally { F.flush(c); } return true; }
  function preload(P) { if (!P || !P.gl) return []; return [() => { if (G.on() && RIG()) set(L3.lod()); }]; }
  const info = () => L3.info(G, SETS, INFO);
  return { G, gpu, paint, overlay, drawFx, lastPage, init, preload, info, get kit() { return A; }, get y3() { return Y; } };
})();
