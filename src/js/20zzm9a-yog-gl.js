/* ---------- (v576 YG) YOG-SOTHOTH, THE ALL KNOWING in three dimensions (Rift 13 Sadness's guardian at Mirror Lake) ----------
   The user (2026-12-17): "The bosses are in 3D, look to rift 3 boss, they need to be that high in quality and details. I want high
   quality graphics and beautiful shading, textures and lighting. All assets build on gpu." The brief (docs/RIFT13-BRIEF.md, Sadness
   guardian): sculpted cel shading, detailed textures, directional light; a body built from a mass of bulging giant eyeballs embedded
   in purple skin, each eye a gold iris with a vertical cat-like slit pupil; exactly 12 tendrils; the eyes track the pet and the
   tendrils draw back before striking; the gaze direction and the attacking pair readable in combat. The concept art (the user's):
   a round mass of glossy violet skin packed with golden slit-pupilled eyes round one great central eye, twelve long glassy purple
   tendrils sweeping out six to a side, gold dripping from their tips, over a still lake full of stars.
   A live GLM model (20k5uz) as Azathoth's (20zzm4a): built once (the loading screen's jobs, else the first draw), posed every frame
   from the fight's pose (20zzm9: R13_YOG), ONE GPU pass a frame for the boss, one drawImage. The body (a lumpy sphere with a raised
   socket under every eye), the 30 small eyes, their lids and the great eye are rigid meshes breathing together; the twelve tendrils are
   grids rewritten every frame (GLM.touchGeo). The eyes track the pet IN THE SHADER: every eye's own axis is in its vertices (vA.y / vA.z)
   and the pet's place is the pass's uKind / uSpill, so each iris swivels toward the pet from its own place (the near ones converge),
   blinks on its own clock and narrows its slit with uWear: thirty eyes in one draw.
   Materials YG-SAD-MAT 1860..1879 (20k5uz; a standalone block before RL-LOVE-MAT): 1860 skin (.0 the body: wet violet, lilac on the
   swellings, indigo in the creases, faint magenta veins, tiny stars inside it; .1 a tendril: glassy violet, a paler underside, streaks
   of light along it, gold at its tip; .2 an eyelid: a thick glossy fold; .3 a Witness's skin), 1861 an eye (.0 small, .1 the great eye,
   .2 a Witness's: a gold iris with fibres and glowing veins, a vertical slit, a pale gold sclera, a wet cornea, lids that blink),
   1862 gold light (a drip, a bead), 1863 the tether posts' stone (wet blue-grey, carved bands, moss), 1864 a post's sigil (uKind: 0 a
   golden eye, 1 a violet spiral, 2 a cyan crescent, 3 a crimson triangle; uGlow its light).
   Lit by Mirror Lake's night: a cool silver-blue moon key from the upper left, the eyes' gold as the rim.
   The Witnesses (Phase II's two hundred) and the four tether posts are small models of the same kit, rendered ONCE into pictures (the
   monster sprite cache, a post's picture per zoom), so two hundred cost a drawImage each.
   Without WebGL, on a software rasteriser (unless window.__YOG_GL = 1, tests), with window.__YOG_GL = 0, or after three failures in
   20 s: a plain 2D picture of the same rig (draw2D). The camera is the dungeon's (orthographic, the floor squashed by GY).
   (R13 pass 3) A broader, heavier mass (squashed through SH, a sagging underside, soft folds), a sculpted brow over the great eye,
   larger packed eyes with fleshier lids; the small eyes in five groups (one draw each) that look and blink on their own (eyesNew /
   eyesTick, driven by the fight; the shader staggers a group's blink eye by eye and lets each gaze wander a little); a slow uneven
   drift of the whole body with each axis heaving on its own clock, the fight's sprung lean, the tendrils' far ends trailing late;
   muscle swells running along each tendril; suckers under them; the lowest pair resting their tips on Mirror Lake (the fight's
   ripples); the great eye's gold on the skin round it and the lake's aqua bouncing up under it. Exactly twelve tendrils. */
const R13_YOG_GL = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195];
  const cl = (u, a, b) => (u < (a == null ? 0 : a) ? (a == null ? 0 : a) : u > (b == null ? 1 : b) ? (b == null ? 1 : b) : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const calm = () => lowFx() || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], vlerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const M3 = (x, y, z) => ({ x, y, z }), I3 = () => M3([1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]];
  const colsK = (R, a, b, c) => M3(vmul(R.x, a), vmul(R.y, b), vmul(R.z, c));
  const hh = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
  /* a right-handed frame (e1, e2, a) with e1 x e2 = a: a's own axis z, e2 as near world up as it can be */
  function frameZ(a) { a = vnrm(a); let e1 = vcross([0, 0, 1], a); if (vlen(e1) < 1e-4) e1 = [1, 0, 0]; e1 = vnrm(e1); const e2 = vcross(a, e1); return { e1, e2, a }; }
  const PAL = { SKIN: '#4A1C78', SKIN_HI: '#8A4AC8', SKIN_D: '#1E0A3A', GOLD: '#FFC64A', GOLD_HI: '#FFF0B0', IRIS: '#F0A020', PUPIL: '#0A0410' };
  const SIGIL = [{ id: 'eye', name: 'Golden Eye', col: '#FFD24A' }, { id: 'spiral', name: 'Violet Spiral', col: '#B87CFF' }, { id: 'crescent', name: 'Cyan Crescent', col: '#5AE8FF' }, { id: 'triangle', name: 'Crimson Triangle', col: '#FF4A5A' }];

  /* ================= materials (YG-SAD-MAT, 20k5uz) ================= */
  const M_SKIN = 1860, M_TEND = 1860.1, M_LID = 1860.2, M_WSKIN = 1860.3, M_EYE = 1861, M_BIG = 1861.1, M_WEYE = 1861.2, M_GOLD = 1862, M_STONE = 1863, M_SIG = 1864;
  /* the light (world: x east, y south toward the viewer, z up): the moon's silver-blue key from the upper left, the eyes' gold rim from behind */
  const LIGHT = { lk: vnrm([-0.5, 0.42, 0.76]), ls: vnrm([-0.3, 0.32, 0.9]), lr: vnrm([0.55, -0.72, 0.42]), key: [1.28, 1.3, 1.62], rim: [1.6, 1.12, 0.55] };
  const UPW = [0, 0, 1], OUTC = [0.07, 0.03, 0.12];

  /* ================= the measures (tiles; model frame: x east, y south unforeshortened, z up, origin the boss's ground point) ================= */
  const BODY = { c: [0, -0.9, 6.2], R: 3.0 };
  /* (R13 pass 3) the mass is broader than it is tall, as in the concept art: its skin, the eyes' sockets and the tendrils' roots placed
     through this squash (the eyeballs themselves stay round) */
  const SH = [1.08, 1.0, 0.94], shapeP = p => [p[0] * SH[0], p[1] * SH[1], p[2] * SH[2]];
  const NG = 5;   // the small eyes in five groups, each looking and blinking on its own (one draw a group)
  const AXF = vnrm([0, 0.84, 0.54]);   // the great eye faces the viewer, a little down toward the platform
  const BIG = { r: 1.62, out: 0.36 };  // the great eye's radius; how far its centre stands out past the skin
  /* the small eyes: rings round the great one (ψ from its axis), each eye its direction on the body and its radius; those the camera never sees left out */
  const EYES = (() => { const out = [], F = frameZ(AXF), rings = [[0.86, 9, 0.72, 0.08, 0.2], [1.33, 12, 0.61, 0.07, 0.0], [1.74, 13, 0.55, 0.06, 0.15], [2.1, 12, 0.46, 0.05, 0.3], [2.42, 9, 0.42, 0.04, 0.1]];   // (pass 3: a tenth larger, packed as the concept's)
    rings.forEach(([psi, n, r0, rv, off], k) => { for (let i = 0; i < n; i++) { const om = (i + off + (k % 2) * 0.5) / n * TAU, jp = psi + (hh(i, k + 1) - 0.5) * 0.12, s = Math.sin(jp);
        const d = vnrm(vadd(vmul(AXF, Math.cos(jp)), vmul(vadd(vmul(F.e1, Math.cos(om)), vmul(F.e2, Math.sin(om))), s)));
        if (vdot(d, CW) < -0.22) continue; out.push({ d, r: r0 + (hh(k, i + 7) - 0.5) * 2 * rv }); } });
    // (pass 3) each eye's group: neighbours mostly in different groups, so a group's blink or glance is scattered over the body
    out.map((E, i) => [hh(i * 3.7, 11.3), E]).sort((p, q) => p[0] - q[0]).forEach(([, E], r) => { E.g = r % NG; });   // (five groups of six or so)
    return out; })();
  /* the twelve tendrils: six a side (s -1 west, +1 east), j 0 the highest .. 5 the lowest; where each grows from and where it rests (about the body's centre) */
  const TEND = []; for (let i = 0; i < 12; i++) { const s = i < 6 ? -1 : 1, j = i % 6, el = [0.95, 0.58, 0.22, -0.14, -0.5, -0.86][j];
    const d = vnrm([s * Math.cos(el) * 0.94, -0.22 - 0.1 * Math.cos(el), Math.sin(el)]);
    TEND.push({ s, j, d, r0: [0.58, 0.7, 0.78, 0.78, 0.7, 0.58][j], L: [8, 10, 11, 11, 10, 8.5][j],
      tip: [s * [6.2, 9.4, 10.8, 10.9, 9.6, 7.2][j], [-1.6, -0.9, 0.1, 0.7, 1.1, 1.3][j], [5.4, 3.1, 0.9, -1.3, -3.4, -4.8][j]],
      td: vnrm([s * [0.55, 0.85, 0.95, 0.92, 0.8, 0.6][j], [0.1, 0.1, 0.15, 0.2, 0.2, 0.15][j], [-0.8, -0.5, -0.25, 0.3, 0.55, 0.78][j]]),   // (the way its tip points: the upper ones curl down at the end, the lower ones up)
      lift: [3.4, 2.2, 1.0, -0.2, -1.0, -1.6][j], ph: hh(i, 3) * TAU }); }
  const NT = 12, SP_N = 30;

  /* ================= meshes ================= */
  let MESH = null, MESH_MS = 0;
  function grid(nu, nv, att) {
    const n = (nu + 1) * (nv + 1), pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), at = new Float32Array(n * 3), I = [];
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) { const k = (j * (nv + 1) + i) * 3, a = att(j / nu, i / nv); at[k] = a[0]; at[k + 1] = a[1]; at[k + 2] = a[2]; }
    for (let j = 0; j < nu; j++) for (let i = 0; i < nv; i++) { const a = j * (nv + 1) + i; I.push(a, a + 1, a + nv + 2, a, a + nv + 2, a + nv + 1); }
    return { pos, nrm, att: at, idx: n > 65535 ? new Uint32Array(I) : new Uint16Array(I), nv: n, ntri: I.length / 3, gl: null, gu: nu, gvv: nv, bb: [0, 0, 0, 0, 0, 0] };
  }
  const GQ = [0, 0, 0];
  function gridSet(M, f, hint) {
    const nu = M.gu, nv = M.gvv, P = M.pos, N = M.nrm, W = nv + 1, bb = M.bb; bb[0] = bb[1] = bb[2] = 1e9; bb[3] = bb[4] = bb[5] = -1e9;
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) { f(j / nu, i / nv, GQ, j, i); const k = (j * W + i) * 3, x = GQ[0], y = GQ[1], z = GQ[2]; P[k] = x; P[k + 1] = y; P[k + 2] = z;
      if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (z < bb[2]) bb[2] = z; if (x > bb[3]) bb[3] = x; if (y > bb[4]) bb[4] = y; if (z > bb[5]) bb[5] = z; }
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) {
      const j0 = j > 0 ? j - 1 : 0, j1 = j < nu ? j + 1 : nu, i0 = i > 0 ? i - 1 : nv - 1, i1 = i < nv ? i + 1 : 1;
      const ka = (j1 * W + i) * 3, kb = (j0 * W + i) * 3, kc = (j * W + i1) * 3, kd = (j * W + i0) * 3, k = (j * W + i) * 3;
      const ux = P[ka] - P[kb], uy = P[ka + 1] - P[kb + 1], uz = P[ka + 2] - P[kb + 2], wx = P[kc] - P[kd], wy = P[kc + 1] - P[kd + 1], wz = P[kc + 2] - P[kd + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (l < 1e-9) { const kk = (j0 * W + i) * 3; N[k] = N[kk]; N[k + 1] = N[kk + 1]; N[k + 2] = N[kk + 2]; continue; }
      nx /= l; ny /= l; nz /= l; const h = hint(j / nu, i / nv, P[k], P[k + 1], P[k + 2]); if (nx * h[0] + ny * h[1] + nz * h[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
      N[k] = nx; N[k + 1] = ny; N[k + 2] = nz; }
    if (typeof GLM !== 'undefined' && GLM.touchGeo) GLM.touchGeo(M);
  }
  /* an eye's axis packed in two vertex values (vA.y its azimuth, vA.z its elevation, both 0..1): the shader turns its iris toward the pet from it */
  const encAz = d => Math.atan2(d[1], d[0]) / TAU + 0.5, encEl = d => Math.asin(cl(d[2], -1, 1)) / PI + 0.5;
  /* an eyeball's cap (centre c, radius r, axis d): out to `cap` radians from its axis (it sinks under the lid and the skin) */
  function eyeCap(B, c, r, d, m, nu, nv, cap) { const F = frameZ(d), ea = encAz(F.a), el = encEl(F.a);
    B.surf((u, v) => { const th = 0.03 + u * (cap - 0.03), ph = v * TAU, s = Math.sin(th); return [c[0] + r * (F.a[0] * Math.cos(th) + s * (F.e1[0] * Math.cos(ph) + F.e2[0] * Math.sin(ph))), c[1] + r * (F.a[1] * Math.cos(th) + s * (F.e1[1] * Math.cos(ph) + F.e2[1] * Math.sin(ph))), c[2] + r * (F.a[2] * Math.cos(th) + s * (F.e1[2] * Math.cos(ph) + F.e2[2] * Math.sin(ph)))]; },
      nu, nv, () => m, { e: () => ea, a: () => el }); }
  /* its lid: a thick fold round the opening (a torus about the axis), a thinner outer fold behind it on the great eye */
  function eyeLid(B, c, r, d, nu, nv, k, x0k) { const F = frameZ(d), x0 = r * (x0k || 0.5); B.push(F.e1, F.e2, F.a, vadd(c, vmul(F.a, x0))); B.tor([0, 0, 0], r * 0.88, r * (k || 0.17), M_LID, { seg: nu, rseg: nv }); B.pop(); }
  // the body's radius along a direction: the sphere, slow lumps, a raised socket under each eye
  function bodyR(n) { let r = BODY.R * (1 + 0.035 * Math.sin(n[0] * 4.1 + n[2] * 2.3) * Math.sin(n[1] * 3.7 + 1.1) + 0.025 * Math.sin(n[0] * 7.3 + n[1] * 5.9 + n[2] * 6.1)
      + 0.05 * sstep(0.1, -0.75, n[2]) * (0.7 + 0.3 * Math.sin(n[0] * 5.0 + n[1] * 2.0))   // (pass 3) a heavier, sagging underside
      - 0.018 * Math.pow(Math.abs(Math.sin(n[0] * 9.0 + n[2] * 6.5 + Math.sin(n[1] * 4.0))), 6));   // (soft folds between the mounds)
    let mound = 0, crest = 0; const big = Math.acos(cl(vdot(n, AXF), -1, 1)), ab = BIG.r / BODY.R; mound = Math.max(mound, 0.6 * BIG.r * sstep(1.7 * ab, 0.95 * ab, big)); crest = Math.max(crest, sstep(1.9 * ab, 1.2 * ab, big) * sstep(0.9 * ab, 1.2 * ab, big));
    for (const E of EYES) { const g = Math.acos(cl(vdot(n, E.d), -1, 1)), a = E.r / BODY.R; if (g > a * 2) continue; mound = Math.max(mound, 0.72 * E.r * sstep(1.7 * a, 0.95 * a, g)); crest = Math.max(crest, sstep(1.9 * a, 1.25 * a, g) * sstep(0.9 * a, 1.25 * a, g)); }
    return [r + mound, crest, mound]; }
  function buildMeshes() {
    const DQ = lowFx() ? 0.62 : 1, q = n => Math.max(3, Math.round(n * DQ)), nb = () => GLM.builder(DQ), out = {};
    /* ---- the body (about its centre): skin, the small eyes and their lids, the great eye and its lids: rigid, breathing together ---- */
    { const B = nb(), BRM = new Map(), bR = (u, v) => { const key = u * 4099 + v; let b = BRM.get(key); if (!b) { const th = 0.02 + u * (PI - 0.04), ph = v * TAU, n = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)]; b = bodyR(n); b.n = n; BRM.set(key, b); } return b; };   // (each vertex's radius worked out once)
      B.surf((u, v) => { const b = bR(u, v); return shapeP(vmul(b.n, b[0])); },
        q(34), q(60), () => M_SKIN, { e: (u, v) => bR(u, v)[1], a: (u, v) => { const b = bR(u, v); return cl(0.55 + b[2] * 1.2 + b[1] * 0.4); } });
      out.body = B.done(); BRM.clear(); }
    for (let gi = 0; gi < NG; gi++) { const B = nb(); for (const E of EYES) if (E.g === gi) { const c = shapeP(vmul(E.d, BODY.R + E.r * 0.4)); eyeCap(B, c, E.r, E.d, M_EYE, q(7), q(14), 1.75); } out['eyes' + gi] = B.done(); }
    { const B = nb(); for (const E of EYES) eyeLid(B, shapeP(vmul(E.d, BODY.R + E.r * 0.4)), E.r, E.d, q(14), q(6), 0.2, 0.42); out.lids = B.done(); }   // (pass 3: fleshier lids, set lower into the skin)
    { const B = nb(), c = shapeP(vmul(AXF, BODY.R + BIG.out)); eyeCap(B, c, BIG.r, AXF, M_BIG, q(16), q(34), 1.75); out.big = B.done(); }
    { const B = nb(), c = shapeP(vmul(AXF, BODY.R + BIG.out)); eyeLid(B, c, BIG.r, AXF, q(34), q(8), 0.15); const F = frameZ(AXF); B.push(F.e1, F.e2, F.a, vadd(c, vmul(AXF, BIG.r * 0.22))); B.tor([0, 0, 0], BIG.r * 1.1, BIG.r * 0.12, M_LID, { seg: q(34), rseg: q(6) }); B.pop();
      // (pass 3) a heavy brow fold arching over the great eye and two smaller folds below it: the sculpted socket of the concept
      B.push(F.e1, F.e2, F.a, vadd(c, vadd(vmul(AXF, BIG.r * 0.02), vmul(F.e2, BIG.r * 0.18)))); B.surf((u, v) => { const a = PI * (0.12 + 0.76 * u), rr = BIG.r * 1.32, tu = BIG.r * (0.2 * Math.sin(PI * u) + 0.05), ph = v * TAU; return [Math.cos(a) * (rr + Math.cos(ph) * tu), Math.sin(a) * (rr + Math.cos(ph) * tu), Math.sin(ph) * tu * 0.8]; }, q(22), q(8), () => M_LID, { e: (u, v) => 0.5 + 0.5 * Math.cos(v * TAU), a: () => 0.9 }); B.pop();
      for (const sd of [-1, 1]) { B.push(F.e1, F.e2, F.a, vadd(c, vmul(AXF, -BIG.r * 0.05))); B.surf((u, v) => { const a = -PI / 2 + sd * PI * (0.18 + 0.3 * u), rr = BIG.r * 1.22, tu = BIG.r * (0.12 * Math.sin(PI * u) + 0.03), ph = v * TAU; return [Math.cos(a) * (rr + Math.cos(ph) * tu), Math.sin(a) * (rr + Math.cos(ph) * tu), Math.sin(ph) * tu * 0.8]; }, q(12), q(7), () => M_LID, { e: (u, v) => 0.5 + 0.5 * Math.cos(v * TAU), a: () => 0.9 }); B.pop(); }
      out.bigLid = B.done(); }
    /* ---- the twelve tendrils (rewritten every frame); u along (0 root .. 1 tip), v round ---- */
    for (let i = 0; i < NT; i++) out['t' + i] = grid(q(SP_N - 1), q(9), (u, v) => [M_TEND, v, u]);
    /* ---- a Witness (Phase II): a small orb of skin, one golden eye looking out along +y, a lid, three short tendrils hanging ---- */
    { const B = nb(), d = vnrm([0, 0.9, 0.42]); B.ell([0, 0, 0], [0.5, 0.48, 0.5], M_WSKIN, { seg: q(18), rings: q(12) }); eyeCap(B, vmul(d, 0.36), 0.36, d, M_WEYE, q(7), q(14), 1.75); eyeLid(B, vmul(d, 0.36), 0.36, d, q(14), q(6), 0.16);
      for (let k = 0; k < 3; k++) { const a = (k - 1) * 0.9, r0 = [Math.sin(a) * 0.34, -0.1, -0.38]; B.surf((u, v) => { const r = 0.09 * (1 - u) + 0.012, sw = Math.sin(u * 3.2 + k) * 0.14 * u; return [r0[0] + Math.sin(a) * u * 0.25 + Math.cos(v * TAU) * r + sw, r0[1] + Math.sin(v * TAU) * r - u * 0.05, r0[2] - u * 0.62]; }, q(6), q(8), () => M_TEND, { e: (u, v) => v, a: u => u }); }
      out.witness = B.done(); }
    /* ---- a tether post: a weathered stone pillar, a carved band, a round sigil plate on its face (the sigil drawn in the shader) ---- */
    { const B = nb(); B.box([0, 0, 0.55], [0.38, 0.38, 0.55], 0.08, M_STONE); B.box([0, 0, 1.5], [0.32, 0.32, 0.42], 0.06, M_STONE); B.box([0, 0, 1.98], [0.42, 0.42, 0.07], 0.04, M_STONE); B.box([0, 0, 0.06], [0.5, 0.5, 0.07], 0.04, M_STONE);
      out.post = B.done(); }
    { const B = nb(); B.surf((u, v) => [Math.cos(v * TAU) * (0.02 + u), Math.sin(v * TAU) * (0.02 + u), 0.02 * (1 - u * u)], q(5), q(28), () => M_SIG, { e: u => u, a: () => 1 }); out.plate = B.done(); }
    return out; }

  /* ================= the rig: everything placed for one pose =================
     The pose (from the fight, R13_YOG): { t, rise 0..1, dead 0..1, look [x, y] (model: what the eyes look at), pupil (the slits' width 0.1..0.6),
     glow (the irises' light), cast 0..1 (End of All Creation), flash, tent: [ { k (0 rest .. 1 its act), mode 'wind' | 'lane' | 'strike',
     q [x, y, z] its target (model), q2 a lane's far end, glow } x 12 ] } */
  /* (R13 pass 3) its weight between attacks: a slow, uneven drift of the whole mass (never the same twice in a minute), and the fight's
     lean (P.lean: -1 drawn back before a blow .. +1 thrown forward by it, a spring with overshoot; P.leanLag the same, later, for the
     tendrils' far ends). The tendrils' tips follow the drift late (the drift's own value some 0.4..0.9 s ago): they trail the body */
  const sway = (t, ca) => [(0.42 * Math.sin(t * 0.37) + 0.18 * Math.sin(t * 0.91 + 1.3)) * ca, (0.16 * Math.sin(t * 0.29 + 0.4) + 0.06 * Math.sin(t * 0.77)) * ca, (0.26 * Math.sin(t * 0.53 + 2.1) + 0.1 * Math.sin(t * 1.27) + 0.12 * Math.sin(t * 0.8)) * ca];
  const leanOff = l => [0, l * (l > 0 ? 0.85 : 0.75), -l * (l > 0 ? 0.32 : 0.45)];
  function rig(P) {
    const t = P.t || 0, rise = P.rise == null ? 1 : P.rise, dead = P.dead || 0, ca = calm() ? 0.45 : 1, cast = P.cast || 0, lean = cl(P.lean || 0, -1.4, 1.4) * (1 - dead), leanL = cl(P.leanLag == null ? lean : P.leanLag, -1.4, 1.4) * (1 - dead);
    const sw = sway(t, ca), lo = leanOff(lean), C = [BODY.c[0] + sw[0] + lo[0], BODY.c[1] + sw[1] + lo[1], BODY.c[2] + sw[2] + lo[2] - (1 - rise) * 12 - dead * dead * 11 + cast * 0.6];
    const br = 1 + (0.018 * Math.sin(t * 1.1) + 0.01 * cast * Math.sin(t * 7)) * ca;
    // the muscle under the skin: each axis heaving on its own slow clock; a lunge stretches it toward the platform, a pull back gathers it up
    const hx = 1 + (0.014 * Math.sin(t * 1.31) + 0.006 * Math.sin(t * 2.9 + 1)) * ca - 0.03 * lean, hy = 1 + 0.012 * Math.sin(t * 1.73 + 1) * ca + 0.05 * lean, hz = 1 + (0.016 * Math.sin(t * 1.07 + 2) + 0.005 * Math.sin(t * 3.3)) * ca + 0.035 * Math.max(0, -lean) - 0.03 * Math.max(0, lean);
    const Rb = colsK(I3(), br * hx, br * hy, br * hz);
    return { t, C, br, ca, rise, dead, cast, P, Rb, lean, leanL, sw }; }
  function bez3(p0, p1, p2, p3, u) { const a = 1 - u; return [a * a * a * p0[0] + 3 * a * a * u * p1[0] + 3 * a * u * u * p2[0] + u * u * u * p3[0], a * a * a * p0[1] + 3 * a * a * u * p1[1] + 3 * a * u * u * p2[1] + u * u * u * p3[1], a * a * a * p0[2] + 3 * a * a * u * p1[2] + 3 * a * u * u * p2[2] + u * u * u * p3[2]]; }
  const cr = (p0, p1, p2, p3, u) => { const u2 = u * u, u3 = u2 * u; return [0, 1, 2].map(i => 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * u + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * u2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * u3)); };
  /* a polyline of control points through Catmull-Rom, sampled densely, resampled by length to the rings */
  function chain(Pts, n) { const D = []; const m = Pts.length, ext = [vsub(vmul(Pts[0], 2), Pts[1])].concat(Pts, [vsub(vmul(Pts[m - 1], 2), Pts[m - 2])]);
    for (let s = 0; s < m - 1; s++) for (let k = 0; k < 10; k++) D.push(cr(ext[s], ext[s + 1], ext[s + 2], ext[s + 3], k / 10)); D.push(Pts[m - 1]);
    const cum = [0]; for (let j = 1; j < D.length; j++) cum.push(cum[j - 1] + vlen(vsub(D[j], D[j - 1]))); const L = cum[cum.length - 1], out = [];
    let jj = 0; for (let i = 0; i < n; i++) { const s = L * i / (n - 1); while (jj < D.length - 2 && cum[jj + 1] < s) jj++; const w = cl((s - cum[jj]) / Math.max(1e-6, cum[jj + 1] - cum[jj])); out.push(vlerp(D[jj], D[jj + 1], w)); }
    return out; }
  /* a tendril: its control points (rest, or blended toward its act), its rings, its frames, its radius */
  function spine(R, i) { const D = TEND[i], St = (R.P.tent && R.P.tent[i]) || {}, t = R.t, ca = R.ca, C = R.C, s = D.s, j = D.j;
    const root = vadd(C, mv(R.Rb, shapeP(vmul(D.d, BODY.R * 0.9)))), ph = t * (0.45 + 0.04 * i) + D.ph, sw = ca * (1 + 0.6 * R.cast);
    // (pass 3) the far end trails the body: where the body's drift was a moment ago (later the further out), the lean later still
    const lagT = 0.4 + 0.08 * j + 0.05 * (i % 3), swL = sway(t - lagT, ca), loL = leanOff(R.leanL), dC = [swL[0] - R.sw[0] + loL[0] - leanOff(R.lean)[0], swL[1] - R.sw[1] + loL[1] - leanOff(R.lean)[1], swL[2] - R.sw[2] + loL[2] - leanOff(R.lean)[2]];
    let tip = vadd(vadd(C, dC), vadd(D.tip, [Math.sin(ph) * 0.7 * sw, Math.cos(ph * 0.8) * 0.5 * sw, Math.sin(ph * 1.3) * 0.8 * sw]));
    // (pass 3) the lowest pair rests its tips on Mirror Lake (and lifts them a little, slowly); the next pair dips in now and then
    if (j >= 4 && R.rise >= 1) { const dip = j === 5 ? 0.1 + 0.32 * Math.max(0, Math.sin(t * 0.55 + D.ph)) : 0.12 + 2.4 * Math.max(0, Math.sin(t * 0.31 + D.ph * 1.7) + 0.35); tip[2] = Math.max(0.08, Math.min(tip[2], dip)); }
    const out = vadd(root, vmul(D.d, 2.2)), mid = vadd(vadd(vlerp(root, tip, 0.5), vmul(dC, 0.5)), [s * 0.6, -0.3, D.lift + Math.sin(ph * 0.7) * 0.4 * sw + (j >= 4 ? 0.6 : 0)]);
    let pre = vsub(tip, vmul(D.td, 2.0));
    let pts = [root, out, mid, pre, tip];
    // rising: coiled against the body; dying: hanging limp toward the water
    if (R.rise < 1) { const k = 1 - R.rise; pts = pts.map((p, n) => vlerp(p, vadd(root, vmul(D.d, 0.6 * n)), k)); }
    if (R.dead > 0) pts = pts.map((p, n) => n < 1 ? p : vlerp(p, [p[0] * 0.8, p[1], Math.min(p[2], C[2] - 1.2 * n)], R.dead));
    // its act: drawn back (reared behind, tip high), laid along a lane on the floor, or struck down on a point
    const k = cl(St.k || 0);
    if (k > 0 && St.mode) { let T = null;
      if (St.mode === 'wind') T = [root, vadd(root, vadd(vmul(D.d, 1.6), [0, -0.6, 1.4])), vadd(root, [s * 2.6, -2.6, 3.6]), vadd(root, [s * 3.2, -3.6, 5.8]), vadd(root, [s * 2.4, -2.9, 7.4 + Math.sin(t * 9) * 0.2 * ca])];
      else if (St.mode === 'lane' && St.q) { const Q = St.q, Q2 = St.q2 || Q; T = [root, vadd(root, vmul(vnrm(vadd(D.d, [0, 0.7, -0.6])), 1.7)), vadd(Q, [0, -2.6, 2.6]), [Q[0], Q[1] + 0.6, 0.32], [Q2[0], Q2[1], 0.3]]; }
      else if (St.q) { const Q = St.q; T = [root, vadd(root, vmul(vnrm(vadd(D.d, [0, 0.5, 0.1])), 1.7)), vadd(Q, [0, -1.8, 4.2]), vadd(Q, [0, -0.5, 1.4]), [Q[0], Q[1], 0.25]]; }
      if (T) pts = pts.map((p, n) => vlerp(p, T[n], k)); }
    const P = chain(pts, SP_N);
    // a gentle travelling wave along it (less while it acts)
    for (let n = 1; n < SP_N; n++) { const u = n / (SP_N - 1), w = Math.sin(u * 6 - t * (1.4 + 0.1 * i) + i) * 0.2 * u * (1 - 0.6 * sstep(0.8, 1, u)) * (1 - k * 0.9) * ca * (1 - R.dead * 0.6); P[n] = vadd(P[n], [w * s * 0.3, w * 0.3, w]); }
    const T = [], Nn = [], Bn = []; for (let n = 0; n < SP_N; n++) T.push(vnrm(vsub(P[Math.min(SP_N - 1, n + 1)], P[Math.max(0, n - 1)])));
    let nn = vcross(T[0], vcross([0, 0, -1], T[0])); nn = vlen(nn) < 1e-3 ? vnrm(vcross(T[0], [1, 0, 0])) : vnrm(nn);
    for (let n = 0; n < SP_N; n++) { if (n) { nn = vsub(nn, vmul(T[n], vdot(nn, T[n]))); const l = vlen(nn); nn = l > 1e-5 ? vmul(nn, 1 / l) : vnrm(vcross(T[n], [1, 0, 0])); } Nn.push(nn); Bn.push(vcross(T[n], nn)); }
    // (pass 3) the muscle along it: a slow swelling travelling from the root to the tip (each tendril on its own beat), quicker while it acts
    const rad = []; for (let n = 0; n < SP_N; n++) { const u = n / (SP_N - 1), mus = Math.pow(Math.max(0, Math.sin(u * 9 - t * (1.6 + 1.6 * k) + i * 1.7)), 3) * 0.085 * ca * (1 - 0.6 * u);
      rad.push((D.r0 * Math.pow(1 - u, 1.2) * (1 + 0.22 * sstep(0.12, 0, u)) * (1 + 0.035 * Math.sin(u * 19 + i)) * (1 + mus) + 0.02) * (1 + (St.glow || 0) * 0.06 * Math.sin(t * 14 - u * 10))); }
    return { pts: P, T, N: Nn, B: Bn, rad, root, tip: P[SP_N - 1], D, St }; }
  function tentPt(S, u, v, o) { const f = u * (SP_N - 1), n = Math.min(SP_N - 2, Math.floor(f)), w = f - n, a = v * TAU, r = lerp(S.rad[n], S.rad[n + 1], w), p = vlerp(S.pts[n], S.pts[n + 1], w), N = S.N[n], B = S.B[n];
    o[0] = p[0] + (N[0] * Math.cos(a) + B[0] * Math.sin(a)) * r; o[1] = p[1] + (N[1] * Math.cos(a) + B[1] * Math.sin(a)) * r; o[2] = p[2] + (N[2] * Math.cos(a) + B[2] * Math.sin(a)) * r; }
  /* the great eye's front (model) and the eyes' look target */
  const bigFront = R => vadd(R.C, mv(R.Rb, shapeP(vmul(AXF, BODY.R + BIG.out + BIG.r))));

  /* ================= (R13 pass 3) the eyes' own minds: where each group looks, when each blinks =================
     eyesNew() a state; eyesTick(E, dt, look, o) each frame (look: the model point they follow; o.busy: the great eye holds open while
     it aims; o.shut: all held shut). Each of the five groups follows the pet on its own lag, with its own small glances away and back
     (saccades); each blinks on its own clock, never two groups starting within 0.15 s of each other, now and then one blink running
     on into the next group's (a ripple of lids). The great eye follows quickest and blinks only when it is not aiming. The blink is
     a phase 0..1 (0 open); the shader staggers it again eye by eye inside a group. */
  const LAG = [3.4, 1.6, 2.4, 1.15, 4.4];
  function eyesNew(seed) { let sd = (seed == null ? 7 : seed) * 9301 + 49297; const rnd = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
    return { rnd, t: 0, last: -9, starts: [], g: LAG.map((lag, i) => ({ look: [0, 30], sac: [0, 0], sacT: 0.4 + i * 0.37, lag, bl: 0, blT: 1.0 + i * 0.85 + rnd() * 1.2, n: 0 })), big: { look: [0, 30], bl: 0, blT: 5 + rnd() * 3, n: 0 } }; }
  function eyesTick(E, dt, look, o) { o = o || {}; if (!E || !(dt > 0)) return E; dt = Math.min(dt, 0.1); E.t += dt; const rnd = E.rnd, ca = calm() ? 0.5 : 1;
    const dist = Math.hypot(look[0], look[1] / 3) || 1;
    E.g.forEach((G, i) => { G.sacT -= dt; if (G.sacT <= 0) { const a = rnd() * TAU, d = (0.4 + rnd() * 1.1) * Math.min(1.6, 0.35 + dist * 0.12) * ca; G.sac = rnd() < 0.3 ? [0, 0] : [Math.cos(a) * d, Math.sin(a) * d]; G.sacT = 0.55 + rnd() * 1.9; }
      const kk = Math.min(1, dt * G.lag), tx = look[0] + G.sac[0], ty = look[1] + G.sac[1]; G.look[0] += (tx - G.look[0]) * kk; G.look[1] += (ty - G.look[1]) * kk;
      if (G.bl > 0) { G.bl += dt / 0.24; if (G.bl >= 1) G.bl = 0; }
      else if (o.shut) G.bl = 0;
      else { G.blT -= dt; if (G.blT <= 0 && E.t - E.last > 0.15) { G.bl = 1e-3; G.n++; E.last = E.t; E.starts.push([i, +E.t.toFixed(3)]); if (E.starts.length > 40) E.starts.shift(); G.blT = 2.4 + rnd() * 4.6;
          if (rnd() < 0.3) { const nx = E.g[(i + 1) % E.g.length]; if (nx.bl === 0) nx.blT = Math.min(nx.blT, 0.17 + rnd() * 0.08); } } } });
    const B = E.big, kb = Math.min(1, dt * 6.5); B.look[0] += (look[0] - B.look[0]) * kb; B.look[1] += (look[1] - B.look[1]) * kb;
    if (B.bl > 0) { B.bl += dt / 0.3; if (B.bl >= 1) B.bl = 0; } else if (!o.busy && !o.shut) { B.blT -= dt; if (B.blT <= 0 && E.t - E.last > 0.15) { B.bl = 1e-3; B.n++; E.last = E.t; E.starts.push([-1, +E.t.toFixed(3)]); B.blT = 5.5 + rnd() * 5; } } else B.blT = Math.max(B.blT, 1.2);
    return E; }
  // how shut a group is (0 open .. 1 shut) for the 2D picture, and the shader's packing of the blink with the death's fade (uFx)
  const shutOf = b => (b > 0 ? (b < 0.4 ? sstep(0, 0.4, b) : 1 - sstep(0.55, 1, b)) : 0);
  const fxBl = (dead, b) => cl(dead, 0, 0.999) + 2 * Math.round(cl(b) * 64);

  /* ================= the frame's items ================= */
  function items(P) {
    const R = rig(P), ME = MESH, list = [], occ = [], fl = P.flash > 0 ? 1 : 0, dead = R.dead;
    const I = (part, mesh, Rm, o, ex) => { const itm = Object.assign({ part, mesh, R: Rm, o, s: 1, al: 1, glow: 0, glow2: fl * 0.7, spill: 0, kind: 0, fx: dead, wear: 0.5 }, ex || {}); list.push(itm); return itm; };
    const look = P.look || [0, 30], lx = look[0], ly = look[1], pw = P.pupil == null ? 0.38 : P.pupil, gl = (P.glow == null ? 0.5 : P.glow) * (1 - dead), Rb = R.Rb;
    // the eyes see the pet (model x, y) from where they sit: the body's frame is the model's (only scaled), so the shader works in the model's coordinates
    I('body', ME.body, Rb, R.C, { glow: 0.2 + 0.6 * R.cast, wear: 0.31, kind: R.cast, spill: gl });   // (spill: the great eye's light on the skin round it)
    I('lids', ME.lids, Rb, R.C, { glow: 0.2 + 0.6 * R.cast, wear: 0.47 });
    const E = P.eyes; for (let gi = 0; gi < NG; gi++) { const G = E && E.g[gi], gx = G ? G.look[0] : lx, gy = G ? G.look[1] : ly;
      I('eyes' + gi, ME['eyes' + gi], Rb, R.C, { glow: gl * (0.9 + 0.2 * hh(gi, 4)), kind: gx, spill: gy, wear: pw * 0.9 * (0.9 + 0.2 * hh(gi, 9)), fx: fxBl(dead, G ? G.bl : 0), outline: false }); }
    I('big', ME.big, Rb, R.C, { glow: gl * 1.2 + 0.4 * R.cast, kind: E ? E.big.look[0] : lx, spill: E ? E.big.look[1] : ly, wear: pw, fx: fxBl(dead, E ? E.big.bl : 0), outline: false });
    I('bigLid', ME.bigLid, Rb, R.C, { glow: 0.2, wear: 0.55 });
    occ.push([R.C, BODY.R * 0.98]);
    const sp = []; for (let i = 0; i < NT; i++) { const S = spine(R, i); sp.push(S); gridSet(ME['t' + i], (u, v, o) => tentPt(S, u, v, o), (u, v, x, y, z) => { const n = Math.round(u * (SP_N - 1)), p = S.pts[n]; return [x - p[0], y - p[1], z - p[2]]; });
      I('t' + i, ME['t' + i], I3(), [0, 0, 0], { glow: (S.St.glow || 0) * (1 - dead), wear: 0.07 * i + 0.05, kind: S.St.k || 0 });
      if (i % 3 === 1) occ.push([S.pts[6], S.D.r0 * 0.9]); }
    BX.R = R; BX.sp = sp;
    return { list, occ, R, sp }; }
  const BX = { R: null, sp: null };

  /* ================= drawing: one GPU pass, one drawImage ================= */
  let NOGL = false, GLFAIL = 0, GLRETRY = 0, GLLAST = 0; const GLI = [], GLJ = [], OCC = new Float32Array(48); const INFO = { ms: 0, n: 0, box: null, items: 0 };
  const glFail = () => { const t = nowMs(); if (t - GLLAST > 20000) GLFAIL = 0; GLLAST = t; GLFAIL++; if (GLFAIL >= 3) NOGL = true; else GLRETRY = t + 1500; };
  function on() { if (NOGL || (GLRETRY && nowMs() < GLRETRY) || typeof GLM === 'undefined' || win('__YOG_GL') === 0 || !GLM.ok()) return false; if (GLM.soft && !win('__YOG_GL')) return false;
    if (!MESH) { try { const t0 = nowMs(); MESH = buildMeshes(); MESH_MS = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('Yog-Sothoth: meshes', e); return false; } } return true; }
  const fg = () => { try { if (win('__YOG_FX') === 0) return null; const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  const view = (X0, Y0, k, cam) => (cam ? { X0, Y0, k, cam, toS: p => [X0 + vdot(p, cam.px) * k, Y0 + vdot(p, cam.py) * k] } : { X0, Y0, k, toS: p => [X0 + p[0] * k, Y0 + (p[1] * GY - p[2] * ZK) * k] });
  /* (studio) other cameras for looking at the model: 'side' from the east, a little above; the game's own is the default */
  const CAMS = { side: (() => { const pd = vnrm([0.95, 0, 0.3]), up = vnrm(vsub([0, 0, 1], vmul(pd, pd[2]))); return { px: [0, 1, 0], py: vmul(up, -1), pd }; })() };
  const MB = new Map();
  function meshBox(M) { let b = MB.get(M); if (b) return b; const p = M.pos; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
    b = [x0, y0, z0, x1, y1, z1]; MB.set(M, b); return b; }
  function pass(c, V, list, occ, o) {
    const k = V.k, PX = V.cam ? V.cam.px : [1, 0, 0], PY = V.cam ? V.cam.py : [0, GY, -ZK], PD = V.cam ? V.cam.pd : CW; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const it of list) { if (!(it.al > 0.004)) continue; const M = it.mesh, live = !!M.gu, b = live ? M.bb : meshBox(M);
      for (let q = 0; q < 8; q++) { const lc = [q & 1 ? b[3] : b[0], q & 2 ? b[4] : b[1], q & 4 ? b[5] : b[2]], w = live ? lc : vadd(it.o, mv(it.R, lc)), s = V.toS(w);
        if (s[0] < bx0) bx0 = s[0]; if (s[0] > bx1) bx1 = s[0]; if (s[1] < by0) by0 = s[1]; if (s[1] > by1) by1 = s[1]; } }
    if (!(bx1 > bx0)) return false; bx0 -= 3; by0 -= 3; bx1 += 3; by1 += 3;
    const m0 = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__YOG_GLHQ'), dev = (m0 ? Math.max(0.25, Math.hypot(m0.a, m0.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const cap = o.cap || 1600, scl = Math.min(1, cap / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0, LT = o.light || LIGHT;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * k / bw, 2 * (V.X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (V.Y0 - by0) / bh], v: PD, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, 1.0 * (W / bw)), outlineCol: OUTC, keep: 1 };
    if (occ && occ.length && !lowFx()) { let n2 = 0; for (const [p, r] of occ) { if (n2 >= 12) break; OCC[n2 * 4] = p[0]; OCC[n2 * 4 + 1] = p[1]; OCC[n2 * 4 + 2] = p[2]; OCC[n2 * 4 + 3] = r; n2++; } S.occ = OCC; S.nocc = n2; }
    let n = 0; const items2 = GLJ; items2.length = 0;
    for (const it of list) { const al = it.al == null ? 1 : it.al; if (!(al > 0.004)) continue; const Rw = it.R, Tt = it.o, s2 = it.s || 1;
      const g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = it.mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s2; g.R1[i] = Rw.y[i] * s2; g.R2[i] = Rw.z[i] * s2; g.T[i] = Tt[i]; }
      g.alpha = al; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = it.spill || 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.5 : it.wear; g.fx = it.fx || 0; g.outline = it.outline; g.d = vdot(Tt, PD) + (it.mesh.gu ? (it.mesh.bb[1] + it.mesh.bb[4]) * 0.5 * PD[1] + (it.mesh.bb[2] + it.mesh.bb[5]) * 0.5 * PD[2] : 0); items2.push(g); }
    items2.sort((p, q) => (p.alpha > 0.995 ? 0 : 1) - (q.alpha > 0.995 ? 0 : 1) || (p.alpha > 0.995 ? 0 : p.d - q.d));
    const t0 = nowMs(), cvs = GLM.render(W, H, S, items2); if (!cvs) return false;
    if (o.into) o.into(cvs, W, H, bx0, by0, bw, bh); else c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh);
    if (o.info !== false) { INFO.ms = INFO.ms * 0.9 + (nowMs() - t0) * 0.1; INFO.n++; INFO.box = [W, H]; INFO.items = items2.length; }
    return true; }
  /* the boss at screen (X0, Y0) (its ground point), k px a tile, for the pose P: true if drawn on the GPU. o.mirror: a copy kept for the lake's reflection */
  let LAST = null; const REF = { cv: null, x: 0, y: 0, w: 0, h: 0, ok: false };
  function draw(c, P, X0, Y0, k, cam) { if (!on()) return false; let ok = false;
    try { const F = items(P), V = view(X0, Y0, k, cam ? CAMS[cam] || cam : null); LAST = { F, V };
      ok = pass(c, V, F.list, F.occ, { t: P.t, res: lowFx() ? 0.72 : 1, cap: lowFx() ? 1100 : 1600, into: (cvs, W, H, bx, by, bw, bh) => { c.drawImage(cvs, 0, 0, W, H, bx, by, bw, bh);
        // (the reflection in Mirror Lake's thin water: a small copy of this frame, drawn upside down under it by the floor's layer next frame)
        REF.ok = false; if (!lowFx() && typeof document !== 'undefined') { try { const sw = Math.max(2, Math.round(W * 0.4)), sh = Math.max(2, Math.round(H * 0.4)); if (!REF.cv) REF.cv = document.createElement('canvas'); if (REF.cv.width !== sw || REF.cv.height !== sh) { REF.cv.width = sw; REF.cv.height = sh; }
          const rc = REF.cv.getContext('2d'); rc.clearRect(0, 0, sw, sh); rc.drawImage(cvs, 0, 0, W, H, 0, 0, sw, sh); REF.x = bx - X0; REF.y = by - Y0; REF.w = bw; REF.h = bh; REF.k = k; REF.ok = true; } catch (e) { REF.ok = false; } } } }); }
    catch (e) { glFail(); if (typeof console !== 'undefined') console.warn('Yog-Sothoth: draw', e); ok = false; }
    if (ok && W2D) { W2D = false; try { const MC = typeof DunArt !== 'undefined' && DunArt.monCache; if (MC) for (const key of Array.from(MC.keys())) if (key.indexOf('yogwitness|') === 0) MC.delete(key); } catch (e) {} }
    return ok; }
  /* the reflection under the boss: its last GPU frame upside down about the ground line, faint (the floor's layer; false: none to draw) */
  function drawReflection(c, X0, Y0, k, a) { if (!REF.ok || !REF.cv || !(a > 0.01)) return false; const s = k / (REF.k || k);
    c.save(); c.globalAlpha *= a; c.translate(X0, Y0); c.scale(s, -s * 0.85); c.drawImage(REF.cv, REF.x, REF.y, REF.w, REF.h); c.restore(); return true; }
  /* the rig without drawing (the fight's anchors, the 2D picture) */
  const PM = { P: null, Q: null };   // (one pose a frame: the fight hands the same pose object to every layer)
  function pose(P) { if (P && P === PM.P) return PM.Q; const R = rig(P), sp = []; for (let i = 0; i < NT; i++) sp.push(spine(R, i)); const Q = { R, sp }; PM.P = P; PM.Q = Q; return Q; }
  /* where things are, in model coordinates: the great eye's front (the pupil), the body's centre, each tendril's tip */
  function anchors(P, near) { const Q = P && !(near && LAST && Math.abs(LAST.F.R.t - (P.t || 0)) <= near) ? pose(P) : LAST ? { R: LAST.F.R, sp: LAST.F.sp } : null; if (!Q) return null; const R = Q.R;   // (near: the last drawn pose will do if it is no older than that)
    return { eye: bigFront(R), C: R.C, R: BODY.R * R.br, tips: Q.sp.map(S => S.tip), spines: Q.sp.map(S => S.pts) }; }

  /* ================= the Witnesses and the posts: small models rendered once into pictures ================= */
  /* a Witness into a monster picture (the 2D context c centred on the monster, r px its radius; ph its frame 0..1; mode 'frozen' greys it): true if drawn on the GPU */
  let W2D = false;
  function drawWitness(c, r, ph, mode) { if (!on()) { W2D = true; return false; } try { const k = r / 0.42, bob = Math.sin(ph * TAU) * 0.08, fr = mode === 'frozen', wd = mode === 'wind';   // (pass 3: 'wind' its bite gathering: squashed down, its eye blazing, the slit a hair)
      const list = [{ mesh: MESH.witness, R: colsK(I3(), wd ? 1.12 : 1, wd ? 1.12 : 1, wd ? 0.82 : 1), o: [0, 0, (wd ? 0.82 : 1.0) + bob], al: 1, glow: fr ? 0 : wd ? 2.2 : 0.7, glow2: wd ? 0.25 : 0, kind: 0, spill: 30, wear: wd ? 0.06 : 0.3 + 0.1 * Math.sin(ph * TAU), fx: fr ? 0.7 : 0 }];
      const ok = pass(c, view(0, r * 0.55, k), list, null, { t: ph * 4, cap: 256, info: false }); if (!ok) W2D = true; return ok; } catch (e) { glFail(); W2D = true; return false; } }
  /* a tether post's picture (its sigil kind 0..3, k px a tile): cached per kind and zoom step (10% apart: a camera easing its zoom renders
     nothing new each frame); p.s the scale to draw it at for this k */
  const POSTC = new Map();
  function postPic(kind, k0) { if (!on()) return null; const kb = Math.pow(1.1, Math.round(Math.log(Math.max(4, k0)) / Math.log(1.1))), k = kb, key = kind + '|' + kb.toFixed(2); let p = POSTC.get(key); if (p) { p.s = k0 / kb; return p; } if (POSTC.size > 24) POSTC.clear();
    try { const pad = Math.ceil(k * 1.4), w = Math.ceil(k * 1.2) + pad * 2, h = Math.ceil(k * 2.4) + pad * 2, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
      const F = frameZ(vnrm([0, 0.9, 0.44])), list = [{ mesh: MESH.post, R: I3(), o: [0, 0, 0], glow: 0, wear: 0.2 + kind * 0.17 }, { mesh: MESH.plate, R: colsK(M3(F.e1, F.e2, F.a), 0.27, 0.27, 0.27), o: [0, 0.4, 1.5], glow: 1, kind, outline: false, wear: 0.5 }];
      for (const it of list) { it.al = 1; it.glow2 = 0; it.spill = 0; it.fx = 0; }
      const X0 = w / 2, Y0 = h - pad; if (!pass(c, view(X0, Y0, k), list, null, { t: 1, cap: 512, info: false })) return null; p = { cv, X0, Y0, s: k0 / kb }; POSTC.set(key, p); return p; } catch (e) { glFail(); return null; } }

  /* ================= without WebGL: the same rig in plain 2D ================= */
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  function eye2D(c, x, y, r, lx, ly, pw, gl, shut) { c.fillStyle = '#2A0E4A'; c.beginPath(); c.arc(x, y, r * 1.22, 0, TAU); c.fill(); c.fillStyle = '#6A2AA0'; c.beginPath(); c.arc(x - r * 0.15, y - r * 0.2, r * 1.12, 0, TAU); c.fill();
    if (shut) { c.fillStyle = '#4A1C78'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#1A0630'; c.lineWidth = Math.max(1, r * 0.12); c.beginPath(); c.moveTo(x - r * 0.9, y); c.lineTo(x + r * 0.9, y); c.stroke(); return; }
    const g = c.createRadialGradient(x, y, r * 0.1, x, y, r); g.addColorStop(0, '#FFF0A0'); g.addColorStop(0.55, '#F0A020'); g.addColorStop(0.92, '#8A4008'); g.addColorStop(1, '#3A1404'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    const dx = cl(lx, -1, 1) * r * 0.3, dy = cl(ly, -1, 1) * r * 0.3; c.fillStyle = PAL.PUPIL; c.beginPath(); c.ellipse(x + dx, y + dy, r * Math.max(0.08, pw * 0.4), r * 0.82, 0, 0, TAU); c.fill();
    if (gl > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = hexA('#FFB040', 0.25 * gl); c.beginPath(); c.arc(x, y, r * 1.3, 0, TAU); c.fill(); c.restore(); }
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.4, r * 0.14, 0, TAU); c.fill(); }
  function draw2D(c, P, X0, Y0, k) { const Q = pose(P), R = Q.R, V = view(X0, Y0, k), S = p => V.toS(p), dead = R.dead, lk = P.look || [0, 30];
    c.save(); c.globalAlpha *= 1 - dead * 0.6;
    const tube = (pts, rad, col, col2) => { for (let i = 0; i < pts.length - 1; i++) { const a = S(pts[i]), b = S(pts[i + 1]); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = Math.max(1, rad[i] * 2 * k); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      c.strokeStyle = col2; for (let i = 0; i < pts.length - 1; i += 2) { const a = S(pts[i]), b = S(pts[i + 1]); c.lineWidth = Math.max(1, rad[i] * 0.5 * k); c.beginPath(); c.moveTo(a[0], a[1] - rad[i] * k * 0.4); c.lineTo(b[0], b[1] - rad[i] * k * 0.4); c.stroke(); } };
    const order = Q.sp.map((s, i) => i).sort((a, b) => Q.sp[a].pts[8][1] - Q.sp[b].pts[8][1]);
    for (const i of order) if (Q.sp[i].pts[8][1] < R.C[1]) tube(Q.sp[i].pts, Q.sp[i].rad, Q.sp[i].St.glow > 0.3 ? '#8A3AC8' : '#3E1A66', hexA('#C08AF0', 0.5));
    const cc = S(R.C), rx = BODY.R * k * R.Rb.x[0] * SH[0], rz = BODY.R * k * R.Rb.z[2] * SH[2]; const g = c.createRadialGradient(cc[0] - rx * 0.35, cc[1] - rz * 0.4, rx * 0.1, cc[0], cc[1], rx * 1.05); g.addColorStop(0, '#9A5AD8'); g.addColorStop(0.55, '#4A1C78'); g.addColorStop(1, '#1A0834');
    c.fillStyle = g; c.beginPath(); c.ellipse(cc[0], cc[1] + rz * 0.03, rx, rz * 1.02, 0, 0, TAU); c.fill();
    // (pass 3) each eye looks where its group looks and shuts with its group's blink
    const E2 = P.eyes, eyes = EYES.map(E => ({ E, p: S(vadd(R.C, mv(R.Rb, shapeP(vmul(E.d, BODY.R + E.r * 0.5))))), dz: vdot(E.d, CW) })).filter(e => e.dz > 0.05).sort((a, b) => a.dz - b.dz);
    for (const e of eyes) { const G = E2 && E2.g[e.E.g], gl2 = G ? G.look : lk, to = [gl2[0] - (e.p[0] - X0) / k, gl2[1] - (e.p[1] - Y0) / k / GY]; const l = Math.hypot(to[0], to[1]) || 1; eye2D(c, e.p[0], e.p[1], e.E.r * k * 0.9 * (0.55 + 0.45 * e.dz), to[0] / l, to[1] / l, P.pupil == null ? 0.38 : P.pupil, P.glow || 0, dead > 0.5 || (G ? shutOf(G.bl) > 0.5 : false)); }
    const be = S(vadd(R.C, mv(R.Rb, shapeP(vmul(AXF, BODY.R + BIG.out))))); { const bl2 = E2 ? E2.big.look : lk, to = [bl2[0] - (be[0] - X0) / k, bl2[1] - (be[1] - Y0) / k / GY], l = Math.hypot(to[0], to[1]) || 1; eye2D(c, be[0], be[1], BIG.r * k * 0.95, to[0] / l, to[1] / l, P.pupil == null ? 0.38 : P.pupil, (P.glow || 0) + 0.3, dead > 0.5 || (E2 ? shutOf(E2.big.bl) > 0.5 : false)); }
    for (const i of order) if (Q.sp[i].pts[8][1] >= R.C[1]) tube(Q.sp[i].pts, Q.sp[i].rad, Q.sp[i].St.glow > 0.3 ? '#9A4AD8' : '#4A2276', hexA('#D0A0FF', 0.5));
    c.restore(); return true; }
  function witness2D(c, r, ph, mode) { const fr = mode === 'frozen', y = -r * 0.5 + Math.sin(ph * TAU) * r * 0.08;
    c.fillStyle = 'rgba(10,6,30,.3)'; c.beginPath(); c.ellipse(0, r * 0.55, r * 0.7, r * 0.2, 0, 0, TAU); c.fill();
    c.strokeStyle = fr ? '#8A90B0' : '#5A2A90'; c.lineWidth = Math.max(1, r * 0.12); c.lineCap = 'round'; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(k * r * 0.3, y + r * 0.4); c.quadraticCurveTo(k * r * 0.45 + Math.sin(ph * TAU + k) * r * 0.15, y + r * 0.8, k * r * 0.35, y + r * 1.0); c.stroke(); }
    const g = c.createRadialGradient(-r * 0.25, y - r * 0.3, r * 0.1, 0, y, r * 0.75); g.addColorStop(0, fr ? '#C8D0E8' : '#9A5AD8'); g.addColorStop(1, fr ? '#5A6080' : '#2A0E4A'); c.fillStyle = g; c.beginPath(); c.arc(0, y, r * 0.72, 0, TAU); c.fill();
    eye2D(c, 0, y + r * 0.08, r * 0.38, 0, 0.3, mode === 'wind' ? 0.08 : 0.3, fr ? 0 : mode === 'wind' ? 2 : 0.6, false); if (mode === 'wind') { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,214,120,.9)'; c.lineWidth = Math.max(1.5, r * 0.1); c.beginPath(); c.arc(0, y, r * 0.86, 0, TAU); c.stroke(); c.restore(); } if (fr) { c.fillStyle = 'rgba(200,220,255,.35)'; c.beginPath(); c.arc(0, y, r * 0.72, 0, TAU); c.fill(); } }
  function post2D(c, x, y, k, kind, glow) { const S2 = SIGIL[kind] || SIGIL[0]; c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(6,8,24,.35)'; c.beginPath(); c.ellipse(0, 0, k * 0.55, k * 0.22, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(-k * 0.4, 0, k * 0.4, 0); g.addColorStop(0, '#8A94A8'); g.addColorStop(0.5, '#5A6478'); g.addColorStop(1, '#2E3444'); c.fillStyle = g; c.fillRect(-k * 0.36, -k * 1.9, k * 0.72, k * 1.9); c.fillStyle = '#6E7484'; c.fillRect(-k * 0.44, -k * 2.0, k * 0.88, k * 0.14);
    c.fillStyle = '#141632'; c.beginPath(); c.arc(0, -k * 1.15, k * 0.27, 0, TAU); c.fill(); c.strokeStyle = S2.col; c.fillStyle = S2.col; c.lineWidth = Math.max(1.2, k * 0.06); c.globalAlpha = 0.6 + 0.4 * glow;
    const s = k * 0.2; c.beginPath();
    if (kind === 0) { c.ellipse(0, -k * 1.15, s, s * 0.55, 0, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(0, -k * 1.15, s * 0.14, s * 0.45, 0, 0, TAU); c.fill(); }
    else if (kind === 1) { for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU * 1.6, rr = s * (0.15 + 0.85 * i / 24); const px = Math.cos(a) * rr, py = -k * 1.15 + Math.sin(a) * rr; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
    else if (kind === 2) { c.arc(0, -k * 1.15, s, 0.6, TAU - 0.6); c.arc(s * 0.45, -k * 1.15, s * 0.75, TAU - 0.9, 0.9, true); c.closePath(); c.fill(); }
    else { c.moveTo(0, -k * 1.15 - s); c.lineTo(s * 0.9, -k * 1.15 + s * 0.65); c.lineTo(-s * 0.9, -k * 1.15 + s * 0.65); c.closePath(); c.stroke(); }
    c.restore(); }

  /* ================= its light on the FGFX painter; layer 'floor' (under everything standing) or 'air' (over) ================= */
  function light(Q, P, X0, Y0, k, layer) { const Qp = LAST ? { R: LAST.F.R, sp: LAST.F.sp } : pose(P), R = Qp.R, V = view(X0, Y0, k), S = p => V.toS(p), lf = lowFx(), cm = calm(), t = R.t, live = 1 - R.dead;
    if (layer === 'floor') { const c0 = S([R.C[0], R.C[1], 0]); if (R.rise > 0.05) Q.sshadow(c0[0], c0[1], BODY.R * k * 1.2, BODY.R * k * 0.5, 0.36 * R.rise * live, '#08061A');
      for (const S2 of Qp.sp) { const p = S2.tip; if (p[2] < 2.5) { const q = S([p[0], p[1], 0]); Q.sshadow(q[0], q[1], k * 0.7, k * 0.3, 0.3 * (1 - p[2] / 2.5) * live, '#08061A'); } }
      return; }
    if (!(live > 0.01) || R.rise < 0.02) return;
    const e = S(bigFront(R)), gl = P.glow == null ? 0.5 : P.glow, cast = R.cast;
    Q.glow(e[0], e[1], k * (1.6 + 0.8 * gl + 1.5 * cast), PAL.GOLD, (0.18 + 0.22 * gl + 0.3 * cast) * live);
    if (cast > 0.02 && !cm) { const cc = S(R.C); Q.evortex(cc[0], cc[1], BODY.R * k * (1.7 + 0.4 * cast), '#B07CFF', 0.5, 0.25 * cast * live, 2.3, 0.5 + cast, 0.8); Q.shimmer(cc[0], cc[1], BODY.R * k * 1.8, 0.2 * cast * live, 0.8, '#FFD86A'); }
    // the gold dripping from the tendrils' tips; an attacking pair's length lit
    Qp.sp.forEach((S2, i) => { const p = S(S2.tip), g = S2.St.glow || 0; if (!lf || i % 2) Q.glow(p[0], p[1] + k * 0.15, k * (0.35 + 0.4 * g), PAL.GOLD, (0.35 + 0.4 * g) * live);
      if (!cm) { const u = (t * 0.35 + i * 0.37) % 1; Q.star(p[0], p[1] + k * (0.2 + u * 1.4), k * 0.14, 0.7 * (1 - u) * live, PAL.GOLD_HI); }
      if (g > 0.05) for (let n = 4; n < SP_N - 1; n += lf ? 6 : 3) { const a = S(S2.pts[n]); Q.glow(a[0], a[1], k * 0.55 * S2.rad[n] / 0.4, '#C890FF', 0.22 * g * live); } }); }

  /* ================= the loading screen's jobs, letting go ================= */
  function preload(P) { if (P && P.gl === false) return []; return [() => { on(); }, () => { if (!on()) return; const cv = document.createElement('canvas'); cv.width = cv.height = 16; const c = cv.getContext('2d');
    try { draw(c, { t: 1 }, 8, 8, 0.5); } catch (e) { /* (the 2D picture) */ } cv.width = cv.height = 1; }]; }
  function release() { LAST = null; BX.R = null; BX.sp = null; REF.ok = false; REF.cv = null; POSTC.clear(); MB.clear(); if (MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in MESH) { try { GLM.free(MESH[k]); } catch (e) {} } MESH = null; }
  function studio(c, x, y, k, P, o) { o = o || {}; const ok = draw(c, Object.assign({ t: 2 }, P), x, y, k, o.cam); if (!ok && o.fallback !== false) draw2D(c, Object.assign({ t: 2 }, P), x, y, k); return ok; }
  const info = () => Object.assign({ gpu: on(), meshMs: Math.round(MESH_MS), eyes: EYES.length, groups: NG, tendrils: TEND.length, tendMeshes: MESH ? TEND.filter((_, i) => MESH['t' + i]).length : 0, tris: MESH ? ['body', 'lids', 'big', 'bigLid'].concat(Array.from({ length: NG }, (_, i) => 'eyes' + i), TEND.map((_, i) => 't' + i)).reduce((s, k) => s + (MESH[k] ? MESH[k].ntri : 0), 0) : 0, trisAll: MESH ? Object.values(MESH).reduce((s, M) => s + (M.ntri || 0), 0) : 0 }, INFO);
  return { on, fg, draw, draw2D, drawReflection, drawWitness, witness2D, postPic, post2D, light, pose, anchors, preload, release, studio, info, view, eyesNew, eyesTick, shutOf, BODY, TEND, EYES, SIGIL, GY, ZK, PAL, NT, NG, CAMS };
})();
/* the loading screen of the Sadness stage warms its meshes and its program (chained onto R'lyeh's Rf.preload, as Azathoth's) */
try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13yog) { Rf.__r13yog = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } }
  let b = []; try { if (Pp && Pp.F && Pp.F.biome === 'r13sad' && !(typeof window !== 'undefined' && window.__YOG_WARM === 0)) b = R13_YOG_GL.preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ }
if (typeof window !== 'undefined') window.R13_YOG_GL = R13_YOG_GL;
