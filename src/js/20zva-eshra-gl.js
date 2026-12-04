/* ---------- (v478 BB) BAS3: what the Basilica of the Veiled Eye's three bosses share on the GPU ----------
   On MOON3 (20zka: one GPU pass a boss a frame in the fight's own camera, screen y = y - z, on YUG3's pass with the floor's clip) and
   AUR3 (20z4a: a model's GL state, its failures, its buffers freed with the stage; warnings marked for light). The Basilica's lights are
   added to YUG3's by name: ossuary (Eshra's Ossuary: a warm calcite key from the upper left, the ceiling slits' red rim from behind),
   reliquary (Thessarym's court: paler, cooler key), sanctuary (Gharaal's basalt hall under the sealed wall-eye: a dimmer key, a
   stronger red rim). Materials GLM 1160..1199 (BB-BAS-MAT in 20k5uz, a standalone block): 1160 calcite (.1 a dorsal plate with a carved
   closed eye, .2 a ruined column, .3 a calcite crystal, .4 carved facets), 1161 basalt (.1 limb, .2 brow plate, .3 slab), 1162 the eye (wet, glossy,
   a vertical slit), 1163 flesh (sockets, the lids' inner faces), 1164 sinew (.2 glossy black chitin), 1165 a glowing seam. The floor's
   marks on the FGFX painter (BB-FX 780..787 in 20k6h, laid over, glow only, no numbers). Shared here: the lights, the eye assembly
   (a ball of 1162 in a fleshy socket, n stone lids of a spherical shell with flesh on their inner face that slide over the ball as real
   lids do), unit pieces (a segment, a joint, a spike), the marks' painters. Detail levels: MOON3's (0 on High; 1 Balanced, Performance,
   Fewer effects). Without WebGL (or on a software rasteriser, unless window.__AUR_GL) each boss keeps its 2D drawing. */
const BAS3 = (() => {
  const MN = MOON3, Y = YUG3, A = AUR3, K = GB_KIT, { TAU, cl, lerp, vadd, vsub, vmul, vlen, vnrm, vcross, M3, mv } = K, lowFx = K.lowFx;
  Object.assign(Y.LIGHT, {
    ossuary: { lk: vnrm([-0.48, 0.36, 0.8]), ls: vnrm([0.15, 0.1, 0.98]), lr: vnrm([0.35, -0.86, 0.38]), key: [1.84, 1.72, 1.52], rim: [1.25, 0.5, 0.42] },
    reliquary: { lk: vnrm([-0.52, 0.2, 0.83]), ls: vnrm([0.1, 0.15, 0.98]), lr: vnrm([0.3, -0.88, 0.37]), key: [1.74, 1.68, 1.56], rim: [1.4, 0.46, 0.4] },
    sanctuary: { lk: vnrm([-0.46, 0.4, 0.79]), ls: vnrm([0.1, 0.25, 0.96]), lr: vnrm([0.25, -0.9, 0.36]), key: [1.68, 1.55, 1.42], rim: [1.75, 0.42, 0.32] } });
  const MAT = { CAL: 1160, BAS: 1161, EYE: 1162, FLESH: 1163, SINEW: 1164, SEAM: 1165 };
  const COL = { AMBER: '#FFB066', REDL: '#FF5A48', RED_HI: '#E08A7E', HOT: '#FFD2B8', SAFE: '#D8F4E8', WHITE: '#FFFFFF', CAL_HI: '#F4EFE0' };
  const Rx = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, Rz = Y.rotZ, mm = Y.mm3;
  /* ---- the eye assembly (local +x the gaze) ---- */
  // the ball (radius r) and its socket's fleshy rim
  function eyeBall(B, r, seg) { B.ell([0, 0, 0], [r, r, r], MAT.EYE, { seg, rings: Math.max(8, seg >> 1) }); return B; }
  function socket(B, r, w, seg, m) { B.torX([r * 0.18, 0, 0], r * 1.02, w, m || MAT.FLESH, { seg, rseg: 7 }); return B; }
  /* a lid: a sector of a spherical shell (radius R) round +x, centred on +y, half-width hw, from the pole out to th1: stone outside,
     flesh inside (a second shell a little within); posed by lidR (its turn round the gaze and how far it has slid back) */
  function lid(B, R, hw, th1, nu, nv, outer) { const sh = (rr, m) => B.surf((u, v) => { const th = 0.02 + u * th1, ph = -hw + v * 2 * hw; return [rr * Math.cos(th), rr * Math.sin(th) * Math.cos(ph), rr * Math.sin(th) * Math.sin(ph)]; }, nu, nv, () => m, { e: u => (u > 0.85 ? 1 : 0) });
    sh(R, outer == null ? MAT.CAL : outer); sh(R * 0.955, MAT.FLESH); return B; }
  // a lid's rotation in the eye's frame: its place round the gaze (ph) and the slide back over the ball (al)
  const lidR = (Re, ph, al) => mm(Re, mm(Rx(ph), Rz(al)));
  /* unit pieces: a segment along x 0..1 (radius 1, few sides: hewn), a joint ball, a spike */
  function unitSeg(q, m, sides, prof) { const B = GLM.builder(q); B.lathe(prof || [[0, 0.82], [0.12, 1], [0.86, 0.96], [1, 0.8]], m, { seg: sides, edge: j => (j === 1 || j === 2 ? 0.8 : 0.2) }); return B.done(); }
  function unitBall(q, m, seg) { const B = GLM.builder(q); B.sph([0, 0, 0], 1, m, seg); return B.done(); }
  function unitSpike(q, m, sides) { const B = GLM.builder(q); B.tube([0, 0, 0], [1, 0, 0], 1, 0.02, m, { seg: sides, cap0: 'round', cap1: false, edge: 0.5 }); return B.done(); }
  /* a part along a segment a -> b (radius r: sc [len, r, r]) */
  const segItem = (mesh, a, b, r, ox, oy, x) => { const d = vsub(b, a), L = vlen(d) || 1e-4; return Object.assign({ mesh, R: Y.along(d), o: [a[0] - ox, a[1] - oy, a[2]], sc: [L, r, r] }, x || {}); };
  const ballItem = (mesh, p, r, ox, oy, x) => Object.assign({ mesh, o: [p[0] - ox, p[1] - oy, p[2]], sc: [r, r, r] }, x || {});
  /* ---- the floor's marks on the painter (BB-FX) ---- */
  const prog = s => cl(s.age / s.t) * 0.999 + (s.done ? 1 : 0);
  // a marked warning (s.aur): a disc, a fan (cone) or a lane, in the given colour
  function tell(Q, FX, s, T, o) { o = o || {}; const u = prog(s), sd = (s.seed || 1) % 90, X = FX.sx(s.x), Y0 = FX.sy(s.y), col = o.col || COL.AMBER;
    if (s.geo === 'circle') { const R = s.r * T * 1.14; Q.quad(780, X, Y0, R, 0, 0, R, col, 1, u, sd, o.mode || 0); }
    else if (s.geo === 'cone') { const R = s.len * T * 1.04, ca = Math.cos(s.a), sa = Math.sin(s.a); Q.quad(781, X, Y0, ca * R, sa * R, -sa * R, ca * R, col, 1, u, sd + (o.mode || 0) * 100, s.spread); }
    else if (s.geo === 'line') lane(Q, FX, s.x, s.y, s.a, s.len, s.w, T, u, col, sd, 0); }
  // a lane from (x, y) along a, len long, w wide: pg 0..1 its tell, 1..2 live and fading; mode 0 harm, 2 closed
  function lane(Q, FX, x, y, a, len, w, T, pg, col, sd, md) { const ca = Math.cos(a), sa = Math.sin(a), hl = len / 2 * T, hw = w / 2 * T * 1.2; Q.quad(783, FX.sx(x + ca * len / 2), FX.sy(y + sa * len / 2), ca * hl, sa * hl, -sa * hw, ca * hw, col, 1, pg, (sd % 90) + (md || 0) * 100, len / w); }
  // a ring that drains (the share left), or a pulsing mark
  const ring = (Q, X, Y0, R, left, col, md, al) => Q.quad(787, X, Y0, R, 0, 0, R * 0.62, col, al == null ? 1 : al, left, 0, md || 0);
  /* a GPU pass for a boss (MOON3's) and the painter's halos round it */
  /* (round 2) a group: many parts (different base meshes) in one mesh, each slot placed every frame (rotation R, origin o, column scales
     sc) by rewriting its positions and normals (K.place's way, for mixed bases): one draw for them all. Its positions are not the
     parts' own, so the materials draw it with uKind 2 (no fine grain from the position; an eye reads its direction from edge / ao,
     sinew its length from edge: eyeAtt / alongAtt write those into the base once) */
  function group(list) { let nv = 0, ni = 0; for (const b of list) { nv += b.nv; ni += b.idx.length; } const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), att = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), slots = []; let v = 0, i0 = 0;
    for (const b of list) { att.set(b.att, v * 3); for (let i = 0; i < b.idx.length; i++) idx[i0 + i] = b.idx[i] + v; slots.push({ b, off: v * 3 }); v += b.nv; i0 += b.idx.length; }
    return { pos, nrm, att, idx, nv, ntri: ni / 3, gl: null, dyn: true, n: 1, slots }; }
  function gput(M, k, R, o, sc) { const S = M.slots[k], B = S.b, nv = B.nv, P = M.pos, N = M.nrm, bp = B.pos, bn = B.nrm, off = S.off, sx = sc ? sc[0] : 1, sy = sc ? sc[1] : 1, sz = sc ? sc[2] : 1;
    for (let i = 0; i < nv * 3; i += 3) { const x = bp[i] * sx, y = bp[i + 1] * sy, z = bp[i + 2] * sz, nx = bn[i] / sx, ny = bn[i + 1] / sy, nz = bn[i + 2] / sz;
      P[off + i] = o[0] + R.x[0] * x + R.y[0] * y + R.z[0] * z; P[off + i + 1] = o[1] + R.x[1] * x + R.y[1] * y + R.z[1] * z; P[off + i + 2] = o[2] + R.x[2] * x + R.y[2] * y + R.z[2] * z;
      const wx = R.x[0] * nx + R.y[0] * ny + R.z[0] * nz, wy = R.x[1] * nx + R.y[1] * ny + R.z[1] * nz, wz = R.x[2] * nx + R.y[2] * ny + R.z[2] * nz, l = Math.sqrt(wx * wx + wy * wy + wz * wz) || 1; N[off + i] = wx / l; N[off + i + 1] = wy / l; N[off + i + 2] = wz / l; } }
  // a part given as an item ({ R, o, sc }) into slot k; hide a slot; commit the group (its upload this frame)
  const gitem = (M, k, it) => gput(M, k, it.R || K.I3(), it.o, it.sc);
  function ghide(M, k) { const S = M.slots[k], n = S.b.nv * 3; M.pos.fill(0, S.off, S.off + n); }
  const gdone = M => K.commit(M);
  // an eye base: each eye vertex's direction (y, z on the unit ball) in edge / ao; a sinew tube: its length (x 0..1) in edge
  function eyeAtt(M) { for (let i = 0; i < M.nv; i++) { if (Math.abs(M.att[i * 3] - MAT.EYE) > 0.3) continue; const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2], l = Math.hypot(x, y, z) || 1; M.att[i * 3 + 1] = (y / l + 1) / 2; M.att[i * 3 + 2] = (z / l + 1) / 2; } return M; }
  function alongAtt(M) { for (let i = 0; i < M.nv; i++) M.att[i * 3 + 1] = Math.max(0, Math.min(1, M.pos[i * 3])); return M; }
  function draw(c, X, Y0, T, items, o, G, INFO) { return MN.draw(c, X, Y0, T, items, o, G, INFO); }
  const has = () => typeof BAS !== 'undefined';
  return { group, gput, gitem, ghide, gdone, eyeAtt, alongAtt, MN, Y, A, K, MAT, COL, Rx, Rz, mm, eyeBall, socket, lid, lidR, unitSeg, unitBall, unitSpike, segItem, ballItem, tell, lane, ring, prog, draw, has, lowFx, cl, lerp, TAU };
})();

/* ---------- (v478 BB) ESHRA THE MANY-LIDDED in three dimensions (Rift 09's first boss: the Ossuary) ----------
   The 2D scorpion of 20zv-rift-fiend-basilica-1.js rebuilt as a sculpted, lit GPU model from its drawing and posed every frame on the
   fight's own skeleton (its RIG: pose() for the body frame (heading, recoil, rise, settle, lean, gait roll), legPose(), clawPose(),
   tailPose()), so every part lies where the 2D drew it; hit areas, weak point, timings and the fight untouched.
   THE BODY: a core of volcanic black under six heavy calcite dorsal plates (the head plate and five behind it), each a bevelled
   slab with a crowned top, breathing in a ripple from front to back; across each plate behind the head a carved closed eye (from
   half health they crack open, red light in the slit). Under the head plate two short black mouthparts.
   THE LEGS: six, hewn calcite segments on black joints, black pointed feet, shuffling and striding with the fight's gait.
   THE SHIELD CLAWS: calcite arms to broad jaws (calcite outside, glossy black inner faces), opening, rising with the faces turned
   out, slamming flat. THE TAIL: six calcite rings with a dorsal keel on black joints, up and over to the bulb that holds THE EYE: a
   wet red eye (fibred hot iris, a vertical slit that narrows as it locks on, glints) in a fleshy socket behind three stone lids that
   slide over it like real lids, each on its own (blinks, flinches, the flutter when it reels, the aperture wide when it fires).
   Its light: the eye's red glow (stronger as it glares and fires), the slit of each opened plate eye. Death: the lids close one at a
   time, the body settles and calcite washes over everything (the fight's own end). Its marks (BB-FX): the ray's lane (a band
   filling while the tether holds, blazing as it fires), the tether and the ray in the air, the crush wedge, the falling pillar's
   circle with its shadow, scorches and claw dents, the marked pillar's ring, a draining ring for the tether's three seconds and the
   reel (no numbers). */
const ESHRA_GL = (() => {
  const S3 = BAS3, MN = S3.MN, Y = S3.Y, A = S3.A, K = S3.K, { TAU, cl, lerp, vadd, vsub, vmul, vnrm, vcross, M3 } = K, MAT = S3.MAT, COL = S3.COL, nowMs = K.nowMs;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.eshra ? FIEND_DEFS.eshra.RIG : null; } catch (e) { return null; } };
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null];
  const CFG = [{ q: 1, s: 9, eye: 30, ls: 10, lv: 7 }, { q: 0.6, s: 6, eye: 18, ls: 6, lv: 4 }];
  const G = A.model('Eshra', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  const ER = 0.66, LR = 0.72, TH1 = 1.25, VIEW = [0, Math.SQRT1_2, Math.SQRT1_2];   // (the eye ball's radius, the lids' shell, how far a shut lid reaches from the pole)
  /* a plate: a bevelled slab (its bottom at the plates' foot 0.48), a crowned top; local origin the top's centre */
  function plate(B, u0, u1, w, h1, sub, q) { const hx = (u1 - u0) / 2, bu = 0.1, bw = 0.2, z0 = 0.48 - h1, tx = hx - bu, ty = w - bw, crown = 0.07;
    const bot = [[hx, w], [hx, -w], [-hx, -w], [-hx, w]], top = [[tx, ty], [tx, -ty], [-tx, -ty], [-tx, ty]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.facet([[bot[i][0], bot[i][1], z0], [bot[j][0], bot[j][1], z0], [top[j][0], top[j][1], 0], [top[i][0], top[i][1], 0]], MAT.CAL); }
    // (round 2: the top carries its own coordinates, across in edge and back to front in ao: the carved eye drawn from them, as the 2D)
    B.surf((u, v) => { const x = (u * 2 - 1) * tx, y = (v * 2 - 1) * ty, k = 1 - Math.min(1, (u * 2 - 1) * (u * 2 - 1) * 0.7 + (v * 2 - 1) * (v * 2 - 1) * 0.7); return [x, y, crown * k * (q > 0.8 ? 1 : 0.6)]; }, q > 0.8 ? 8 : 4, q > 0.8 ? 8 : 4, () => MAT.CAL + sub, sub ? { e: (u, v) => v, a: (u, v) => u } : { e: (u, v) => Math.max(Math.abs(u * 2 - 1), Math.abs(v * 2 - 1)) > 0.85 ? 0.8 : 0 }); }
  /* (round 2) the parts in three groups a frame, one draw each (and the eye): the BODY (core and plates) in the body's own frame (its
     patterns its own; the plates breathe in their ripple), the LIMBS (legs, claws, jaws, the tail's rings and joints, the bulb) and the
     LIDS placed in the fight's frame (uKind 2). Legs and claws a little thicker than round 1 (the 2D's ink made them read heavier) */
  const LEG = [0.25, 0.2, 0.14, 0.21, 0.15], CLAW = [0.27, 0.25, 0.24, 0.26];
  function set(L) { if (SETS[L] && G.MESH && G.MESH['eye' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), q = C.q, out = {};
    // the black core under the plates
    { const B = GLM.builder(q), pts = [[1.35, 0.6], [1.15, 0.9], [-1.25, 0.9], [-1.45, 0.6], [-1.45, -0.6], [-1.25, -0.9], [1.15, -0.9], [1.35, -0.6]]; B.prism(pts, 0.14, 0.62, MAT.BAS, { b: 0.08 });
      // the mouthparts: two short black tusks under the head plate
      for (const sd of [-1, 1]) B.tube([1.3, sd * 0.32, 0.36], [1.78, sd * 0.2, 0.2], 0.12, 0.03, MAT.SINEW + 0.2, { seg: 6, cap1: false });
      out['core' + L] = B.done(); }
    R0.PLATES.forEach(([u0, u1, w], k) => { const B = GLM.builder(q); plate(B, u0, u1, w, k ? 1.02 : 0.9, k ? 0.1 : 0, q); out['plate' + k + L] = B.done(); });
    out['seg' + L] = S3.unitSeg(q, MAT.CAL, C.s);
    out['tseg' + L] = (() => { const B = GLM.builder(q); B.lathe([[0, 0.84], [0.1, 1], [0.8, 0.94], [0.92, 0.86], [1, 0.7]], MAT.CAL, { seg: C.s + 2, edge: j => (j === 1 || j === 3 ? 0.8 : 0.1) }); B.prism([[0.08, 0.0], [0.5, 0.06], [0.9, 0.0], [0.5, -0.06]].map(p => [p[0], p[1]]), 0.82, 1.16, MAT.CAL, { b: 0.02 }); return B.done(); })();
    out['joint' + L] = S3.unitBall(q, MAT.SINEW + 0.2, C.s + 3);
    out['spike' + L] = S3.unitSpike(q, MAT.SINEW + 0.2, C.s);
    // the jaws: an outline extruded through its thickness (z the claw's inner side: black there; calcite outside and round the rim)
    for (const [nm, pts, sc] of [['jawU', R0.JAW_U, 1.5], ['jawL', R0.JAW_L, 1.4]]) { const B = GLM.builder(q); B.prism(pts.map(p => [p[0] * sc, p[1] * sc]), -0.19, 0.17, MAT.SINEW + 0.2, { b: 0.04, backM: MAT.CAL, sideM: MAT.CAL }); out[nm + L] = B.done(); }
    // the eye: the bulb that holds it, the ball, the lids
    { const B = GLM.builder(q); B.ell([-0.46, 0, 0], [0.62, 0.7, 0.66], MAT.CAL, { seg: C.eye, rings: C.eye >> 1, th0: 0, th1: Math.PI }); out['bulb' + L] = B.done(); }
    { const B = GLM.builder(q); S3.eyeBall(B, ER, C.eye); S3.socket(B, ER * 1.03, 0.1, C.eye); out['eye' + L] = B.done(); }
    { const B = GLM.builder(q); S3.lid(B, LR, Math.PI / 3 - 0.025, TH1, C.ls, C.lv); out['lid' + L] = B.done(); }
    out['body' + L] = S3.group([out['core' + L]].concat(R0.PLATES.map((p, k) => out['plate' + k + L])));
    const limbs = []; for (let i = 0; i < 6; i++) limbs.push(out['seg' + L], out['seg' + L], out['spike' + L], out['joint' + L], out['joint' + L]);
    for (let i = 0; i < 2; i++) limbs.push(out['seg' + L], out['seg' + L], out['joint' + L], out['joint' + L], out['jawL' + L], out['jawU' + L]);
    for (let i = 0; i < 6; i++) limbs.push(out['tseg' + L], out['joint' + L]); limbs.push(out['bulb' + L]);
    out['limbs' + L] = S3.group(limbs); out['lids' + L] = S3.group([out['lid' + L], out['lid' + L], out['lid' + L]]);
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* ---------- posing on the fight's skeleton ---------- */
  function pose(FX, m, o) { const R0 = RIG(), L = MN.lod(); set(L); const ME = G.MESH, M = FX.mem || {}, P = R0.pose(m, M), Tl = R0.tailPose(P, M, FX.me), ox = m.x, oy = m.y, items = [], halo = [];
    const bt = M.bt || 0, calc = M.calc || 0, fl2 = o.flash ? 1 : 0, Rb = A.frameOf(P.W0, 1), rel = p => [p[0] - ox, p[1] - oy, p[2]], at = (x) => Object.assign({ glow2: fl2, fx: calc }, x), I = K.I3();
    // the body: the core, the plates breathing in a ripple (in the body's frame)
    const BD = ME['body' + L], oe = M.plEyes || 0; S3.gput(BD, 0, I, [0, 0, 0]);
    R0.PLATES.forEach(([u0, u1], k) => { const rip = Math.sin(bt * 1.6 - k * 0.7) * 0.03; S3.gput(BD, k + 1, I, [(u0 + u1) / 2, 0, (k ? 1.02 : 0.9) + rip]); }); S3.gdone(BD);
    items.push(at({ mesh: BD, R: Rb, o: rel(P.W0(0, 0, 0)), spill: oe * (0.75 + 0.25 * Math.sin(bt * 2.2)), wear: 0.3 }));
    // the limbs, the claws, the tail, the bulb (in the fight's frame)
    const LM = ME['limbs' + L], put = (it) => S3.gitem(LM, n++, it); let n = 0;
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const Lg = R0.legPose(P, M, sd, k), an = [lerp(Lg.knee[0], Lg.foot[0], 0.72), lerp(Lg.knee[1], Lg.foot[1], 0.72), lerp(Lg.knee[2], Lg.foot[2], 0.72)];
      put(S3.segItem(null, Lg.hip, Lg.knee, LEG[0], ox, oy)); put(S3.segItem(null, Lg.knee, an, LEG[1], ox, oy)); put(S3.segItem(null, an, Lg.foot, LEG[2], ox, oy)); put(S3.ballItem(null, Lg.knee, LEG[3], ox, oy)); put(S3.ballItem(null, an, LEG[4], ox, oy)); }
    for (const sd of [-1, 1]) { const Q = R0.clawPose(P, M, sd), Rj = M3(Q.d, Q.up, Q.nin);
      put(S3.segItem(null, Q.sh, Q.el, CLAW[0], ox, oy)); put(S3.segItem(null, Q.el, Q.pc, CLAW[1], ox, oy)); put(S3.ballItem(null, Q.el, CLAW[2], ox, oy)); put(S3.ballItem(null, Q.pc, CLAW[3], ox, oy));
      put({ R: S3.mm(Rj, S3.Rz(-Q.open * 0.28)), o: rel(Q.pc) }); put({ R: S3.mm(Rj, S3.Rz(Q.open * 0.85)), o: rel(Q.pc) }); }
    for (let i = 0; i < 6; i++) { const a = Tl.pts[i], b = Tl.pts[i + 1], s0 = [lerp(a[0], b[0], 0.06), lerp(a[1], b[1], 0.06), lerp(a[2], b[2], 0.06)], s1 = [lerp(a[0], b[0], 0.96), lerp(a[1], b[1], 0.96), lerp(a[2], b[2], 0.96)], d = vsub(s1, s0), Lq = K.vlen(d) || 1e-3, r = Tl.W[i] * 0.52;
      put({ R: K.frameXZ(d, [0, 0, 1]), o: rel(s0), sc: [Lq, r, r * 1.02] }); if (i > 0) put(S3.ballItem(null, a, Tl.W[i] * 0.4, ox, oy)); else S3.ghide(LM, n++); }
    const E = Tl.E, gz = vnrm(vadd(Tl.L, vmul(VIEW, 0.95))),   /* (turned a little to the camera, as the 2D's eye always shows its face) */ Re = K.frameXZ(gz, [0, 0, 1]), stun = m.stunT > 0 && (M.reel || 0) > 0.4, gl = M.glare || 0, fire = M.fire || 0, eh = M.eyeHit || 0;
    put({ R: Re, o: rel(vadd(E, vmul(gz, -0.1))) }); S3.gdone(LM);
    items.push(at({ mesh: LM, kind: 2, wear: 0.5 }));
    // the eye (its own draw: its iris from its own frame) and the three lids
    const lids = M.lidK || [M.lidAll == null ? 0.55 : M.lidAll, M.lidAll == null ? 0.55 : M.lidAll, M.lidAll == null ? 0.55 : M.lidAll], openAvg = (lids[0] + lids[1] + lids[2]) / 3;
    const jit = stun ? [Math.sin(bt * 9) * 0.12, Math.cos(bt * 7) * 0.1] : [0, 0], Rg = jit[0] || jit[1] ? K.frameXZ(vnrm(vadd(gz, [jit[0], jit[1], 0])), [0, 0, 1]) : Re;
    items.push(at({ mesh: ME['eye' + L], R: Rg, o: rel(E), spill: cl(0.72 - gl * 0.6 + eh * 0.3), glow: (gl * 0.7 + fire * 1.0 + eh * 0.3) * (1 - calc), kind: stun ? 1 : 0, outline: false, wear: 0.4 }));
    const LD = ME['lids' + L], rot = Math.sin(bt * 0.35) * 0.08; for (let i = 0; i < 3; i++) { const lk = cl(lids[i]), ph = Math.PI / 2 + rot + i * TAU / 3 + (stun ? Math.sin(bt * 13 + i * 2.1) * 0.05 : 0); S3.gput(LD, i, S3.lidR(Re, ph, lk * 1.12), rel(E)); } S3.gdone(LD);
    items.push(at({ mesh: LD, kind: 2, wear: 0.3 }));
    // its light: the eye's glow, the opened plate eyes' slits
    if (openAvg > 0.05 && calc < 0.9) { const k = Math.min(1, (0.16 + gl * 0.45 + fire * 0.4) * openAvg) * (1 - calc); halo.push([E, 2.0 + gl * 0.9 + fire * 1.0, COL.REDL, k * 0.5]); if (fire > 0.05) halo.push([vadd(E, vmul(gz, 0.7)), 0.8, COL.HOT, fire * 0.6]); }
    if ((M.plEyes || 0) > 0.05) R0.PLATES.forEach(([u0, u1], k) => { if (!k) return; halo.push([P.W0((u0 + u1) / 2, 0, 1.06), 0.55, COL.RED_HI, (M.plEyes || 0) * 0.35 * (0.6 + 0.4 * Math.sin(bt * 2.2 + k * 1.3))]); });
    INFO.lod = L; return { items, halo, P, Tl }; }

  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem || {}; let R;
    try { const t0 = nowMs(); R = pose(FX, m, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Eshra: pose', e); return false; }
    { const fw = R.P.fw, g0 = [X + (R.P.B.x - fw[0] * 0.4 - m.x) * T, Y0 + (R.P.B.y - fw[1] * 0.4 - m.y) * T]; FX.K.shade(c, g0[0] + T * 0.2, g0[1] + T * 0.3, T * 3.8, T * 2.2, 0.55, '#120F0C'); }
    let ok = false; try { ok = MN.draw(c, X, Y0, T, R.items, { light: 'ossuary', t: M.bt || t, flash: m.flash > 0 ? 1 : 0, clip: 0 }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Eshra: draw', e); }
    if (!ok) return false;
    const F = A.fg(); if (F) { const Q = F.begin(c, null), sx = p => X + (p[0] - m.x) * T, sy = p => Y0 + (p[1] - m.y - p[2]) * T;
      try { for (const h of R.halo) Q.glow(sx(h[0]), sy(h[0]), h[1] * T, h[2], h[3]);
        if (m.stunT > 0 && (M.reel || 0) > 0.4) { const E = R.Tl.E, bt = M.bt || t; for (let i = 0; i < 5; i++) { const a = bt * 3.4 + i * TAU / 5; Q.glow(sx(E) + Math.cos(a) * T * 1.2, sy(E) - T + Math.sin(a) * T * 0.3, T * 0.3, i % 2 ? COL.WHITE : COL.HOT, 0.75); } } } finally { F.flush(c); } }
    return true; }

  /* ---------- on the floor: the ray's lane, the crush wedge, the falling pillar, scorches, dents, the marked pillar ---------- */
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return false; const F = A.fg(); if (!F || !G.on()) { M.bbGL = false; return false; }
    M.bbGL = true; const R0 = RIG(), Q = F.begin(c, null), sx = FX.sx, sy = FX.sy, P = R0.pillars(FX);
    try {
      for (const k of M.marks) { const a = cl((k.life - k.t) / 2); if (a > 0.01) Q.quad(786, sx(k.x), sy(k.y), T * 1.1, 0, 0, T * 0.7, '#2A2418', a, 1 - a, (k.x * 7 + k.y) % 40, 0); }
      for (const s of M.scorch) { const a = cl((14 - s.t) / 4); if (a > 0.01) Q.quad(786, sx(s.x), sy(s.y), T * 1.3, 0, 0, T * 0.85, COL.REDL, a, s.t / 14, (s.x * 3 + s.y) % 40, cl(1 - s.t / 2)); }
      if (M.mk) { const P2 = P[M.mk.i]; if (P2 && !P2.gone) S3.ring(Q, sx(P2.x), sy(P2.y + 0.2), T * 2.2, 1, M.mk.st === 'marked' ? COL.REDL : COL.AMBER, 1, 0.9); }
      for (const s of FX.S.tele) { if (!s.aur || s.done) continue; S3.tell(Q, FX, s, T, { col: COL.AMBER, mode: s.geo === 'circle' ? 1 : 0 }); }
      const R = M.ry; if (R && (R.st === 'tether' || R.st === 'fire')) { const u = R.st === 'fire' ? 1 : cl((R.age - R.t1) / R.tether);
        if (R.st === 'tether') S3.lane(Q, FX, R.ox, R.oy, R.dir, Math.max(0.6, R.cut), 1.9, T, u * 0.999 * (R.locked ? 1 : 0.92), COL.AMBER, 7, 0);
        else { const k = cl(1 - (R.age - R.t2) / R.fire); S3.lane(Q, FX, R.ox, R.oy, R.dir, Math.max(0.6, R.cut), 1.9, T, 1 + (1 - k) * 0.85, COL.REDL, 7, 0); }
        if (R.cutI >= 0) { const X1 = sx(R.ox + Math.cos(R.dir) * R.cut), Y1 = sy(R.oy + Math.sin(R.dir) * R.cut); Q.glow(X1, Y1, T * 1.4, COL.REDL, 0.35 + 0.4 * u); } }
    } finally { F.flush(c); }
    return true; }

  /* ---------- in the air: the tether, the ray, the mark over a pillar, the draining rings ---------- */
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.stat || !M.E) return false; const F = A.fg(); if (!F || !G.on()) { M.bbAir = false; return false; }
    M.bbAir = true; const sx = FX.sx, sy = FX.sy, me = FX.me, E = M.E, EX = sx(E[0]), EY = sy(E[1]) - E[2] * T, R0 = RIG(), P = R0.pillars(FX), Q = F.begin(c, null);
    try { const R = M.ry;
      if (R && !m.dead && (R.st === 'tether' || R.st === 'fire')) { const ca = Math.cos(R.dir), sa = Math.sin(R.dir), PX = sx(me.x), PY = sy(me.y) - T * 0.6;
        if (R.st === 'tether') { const u = cl((R.age - R.t1) / R.tether);
          if (!R.broken) { Q.rbeam(EX, EY, PX, PY, T * (0.5 + u * 0.3), COL.REDL, 0.35 + u * 0.35, 1, 0.4); Q.rbeam(EX, EY, PX, PY, T * 0.14, COL.HOT, 0.6 + u * 0.3, 1, 0.4);
            const f = (t * 1.1) % 1, qx = lerp(EX, PX, f), qy = lerp(EY, PY, f), f2 = Math.min(1, f + 0.12); Q.rbeam(qx, qy, lerp(EX, PX, f2), lerp(EY, PY, f2), T * 0.32, COL.HOT, 0.7, 1, 0.4);
            S3.ring(Q, PX, sy(me.y) + T * 0.05, T * 1.15, R.locked ? 1 : 1 - u, R.locked ? COL.REDL : COL.AMBER, R.locked ? 1 : 0, 1); Q.glow(PX, PY, T * 0.9, COL.REDL, 0.25 + 0.3 * u); }
          else { const X1 = sx(R.ox + ca * R.cut), Y1 = sy(R.oy + sa * R.cut) - T * 1.2; Q.rbeam(EX, EY, X1, Y1, T * 0.25, COL.REDL, 0.3, 1, 0.4); } }
        else { const k = cl(1 - (R.age - R.t2) / R.fire), X1 = sx(R.ox + ca * R.cut), Y1 = sy(R.oy + sa * R.cut) - T * 0.6;
          Q.rbeam(EX, EY, X1, Y1, T * 1.6, COL.REDL, 0.55 * k + 0.15, 1, 0.3); Q.rbeam(EX, EY, X1, Y1, T * 0.5, COL.HOT, 0.85 * k, 1, 0.3); Q.glow(X1, Y1, T * 1.6, COL.HOT, 0.7 * k); Q.glow(EX, EY, T * 1.3, COL.HOT, 0.6 * k); } }
      if (M.mk) { const P2 = P[M.mk.i]; if (P2 && !P2.gone) { const X = sx(P2.x), Y = sy(P2.y) - T * 5.6 - Math.sin(t * 2) * T * 0.15, pu = 0.5 + 0.5 * Math.sin(t * 10); Q.glow(X, Y, T * 1.4, COL.REDL, 0.45 + 0.3 * pu); Q.glow(X, Y, T * 0.5, COL.HOT, 0.5); } }
      if (m.stunT > 0 && M.stunKind === 'reel') ring2(Q, EX, EY, T, cl(m.stunT / 1.5));
    } finally { F.flush(c); }
    return true; }
  const ring2 = (Q, X, Y0, T, left) => S3.ring(Q, X, Y0, T * 1.5, left, COL.HOT, 0, 0.9);
  function init(FX) { if (!gpu()) return; A.wrapFX(FX); }
  function preload(P) { if (!P || !P.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO);
  return { G, gpu, draw, overlay, drawFx, init, preload, info, get kit() { return A; } };
})();
