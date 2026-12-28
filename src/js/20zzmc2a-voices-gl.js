/* ---------- (R13 VO) THE THREE VOICES OF R'LYEH in three dimensions (Rift 13's final boss, Cthulhu's Phase 4) ----------
   The user (2026-12-17): "The bosses are in 3D ... high quality graphics and beautiful shading, textures and lighting. All assets
   build on gpu." The concept art (the user's own, the three minibosses on one sheet):
     REEFBREAKER       a massive sea turtle: a dark faceted stone carapace with gold-lit seams, a pointed hood over two ember eyes,
                       red branching coral and barnacles growing from it, a teal scaled body with a beard of jade leaf scales, two
                       huge forelimbs banded in sandstone armour ending in pointed stone fists.
     ABYSSAL CANTOR    a floating cephalopod: a pearl nautilus shell for a crown, a violet squid head with gold eyes, a vast mantle
                       of violet membrane with blue eyespots and gold hems, curling tentacles, a cyan vortex orb at its heart
                       circled by gold rings of runes.
     DROWNED RAVAGER   a shark-headed predator on four legs: a navy hide veined with glowing cyan, a white belly, jagged fins down
                       its back, a long tail ending in a crescent fin, pearl scythe blades on its forearms.
   Live GLM models (20k5uz), each ONE GPU pass a frame (one drawImage): rigid parts placed per frame from a pose, plus a few living
   grids (the Cantor's mantle and tentacles, the Ravager's tail) whose vertices are rewritten every frame (GLM.touchGeo). Built once
   (the loading screen's jobs, else the first draw); lowFx builds coarser meshes and renders smaller.
   The traps (two ancient stone clamps on a runic disc): the same kit, rendered into a cached picture per state (they move only
   while they close or open).
   Materials VO-VOICES-MAT 2020..2039 (20k5uz, a standalone block before YG-SAD-MAT): 2020 the Reefbreaker (.0 shell plates, .1
   forelimb stone, .2 teal scales, .3 jade leaf scales), 2021 coral (.0 red coral, .1 barnacles), 2022 horn (.0 claws, .1 teeth),
   2023 the Cantor (.0 nautilus pearl, .1 gold, .2 squid skin, .3 mantle membrane, .4 tentacle), 2024 lights (.0 ember eye, .1 gold
   eye, .2 the vortex orb, .3 runes), 2025 the Ravager (.0 hide, .1 fin, .2 pearl blade, .3 mouth), 2026 the trap (.0 ancient
   stone, .1 bronze).
   Lit by the drowned arena's storm: a cold sea-green key from the upper left, a cyan rim from the water behind.
   Without WebGL, on a software rasteriser (unless window.__VO_GL = 1, tests), with window.__VO_GL = 0, or after three failures in
   20 s: a plain 2D picture of the same rigs (draw2D). The camera is the dungeon's (orthographic, the floor squashed by GY). */
const R13_VOICES_GL = (() => {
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
  const mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const colsK = (R, a, b, c) => M3(vmul(R.x, a), vmul(R.y, b), vmul(R.z, c));
  function rotAxis(n, a) { n = vnrm(n); const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [x, y, z] = n;
    return M3([t * x * x + c, t * x * y + s * z, t * x * z - s * y], [t * x * y - s * z, t * y * y + c, t * y * z + s * x], [t * x * z + s * y, t * y * z - s * x, t * z * z + c]); }
  const rotZ = a => rotAxis([0, 0, 1], a), rotY = a => rotAxis([0, 1, 0], a), rotX = a => rotAxis([1, 0, 0], a);
  /* a frame whose x is xd, z as near zh as it can be */
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  const hh = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
  const PAL = { SHELL: '#2A2E34', SAND: '#7A705A', TEAL: '#1E6A66', JADE: '#4A9A86', CORAL: '#E0442A', BARN: '#D8C8A6', EMBER: '#FF8A2A', PEARL: '#F2E6EE', GOLD: '#E8B450', VIOLET: '#7A3AC8', LILAC: '#C890E8', CYAN: '#6AF0FF', NAVY: '#16203A', BELLY: '#DDE4EA', BLADE: '#EEF4F8', STONE: '#5A605A', BRONZE: '#7A5A34' };

  /* ================= materials (VO-VOICES-MAT, 20k5uz) ================= */
  const M_SHELL = 2020, M_ARMS = 2020.1, M_SCALE = 2020.2, M_LEAF = 2020.3, M_CORAL = 2021, M_BARN = 2021.1, M_CLAW = 2022, M_TOOTH = 2022.1;
  const M_PEARL = 2023, M_GOLD = 2023.1, M_SQUID = 2023.2, M_MANTLE = 2023.3, M_TENT = 2023.4, M_EYE_E = 2024, M_EYE_G = 2024.1, M_ORB = 2024.2, M_RUNE = 2024.3;
  const M_HIDE = 2025, M_FIN = 2025.1, M_BLADE = 2025.2, M_MOUTH = 2025.3, M_STONE = 2026, M_BRONZE = 2026.1;
  /* the light (world: x east, y south toward the viewer, z up): the storm's cold sea-green key from the upper left, the water's cyan rim from behind */
  const LIGHT = { lk: vnrm([-0.5, 0.42, 0.76]), ls: vnrm([0.3, 0.22, 0.93]), lr: vnrm([0.45, -0.82, 0.36]), key: [1.18, 1.22, 1.2], rim: [0.45, 1.2, 1.3] };
  const UPW = [0, 0, 1], OUTC = [0.02, 0.04, 0.07];

  /* ================= meshes ================= */
  let MESH = null, MESH_MS = 0;
  /* a living grid (as Azathoth's, 20zzm4a): (nu + 1) x (nv + 1) vertices rewritten every frame; v wraps when wrap */
  function grid(nu, nv, att) {
    const n = (nu + 1) * (nv + 1), pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), at = new Float32Array(n * 3), I = [];
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) { const k = (j * (nv + 1) + i) * 3, a = att(j / nu, i / nv); at[k] = a[0]; at[k + 1] = a[1]; at[k + 2] = a[2]; }
    for (let j = 0; j < nu; j++) for (let i = 0; i < nv; i++) { const a = j * (nv + 1) + i; I.push(a, a + 1, a + nv + 2, a, a + nv + 2, a + nv + 1); }
    return { pos, nrm, att: at, idx: n > 65535 ? new Uint32Array(I) : new Uint16Array(I), nv: n, ntri: I.length / 3, gl: null, gu: nu, gvv: nv, bb: [0, 0, 0, 0, 0, 0] };
  }
  const GQ = [0, 0, 0];
  function gridSet(M, f, hint, wrap) {
    const nu = M.gu, nv = M.gvv, P = M.pos, N = M.nrm, W = nv + 1, bb = M.bb; bb[0] = bb[1] = bb[2] = 1e9; bb[3] = bb[4] = bb[5] = -1e9;
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) { f(j / nu, i / nv, GQ, j, i); const k = (j * W + i) * 3, x = GQ[0], y = GQ[1], z = GQ[2]; P[k] = x; P[k + 1] = y; P[k + 2] = z;
      if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (z < bb[2]) bb[2] = z; if (x > bb[3]) bb[3] = x; if (y > bb[4]) bb[4] = y; if (z > bb[5]) bb[5] = z; }
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) {
      const j0 = j > 0 ? j - 1 : 0, j1 = j < nu ? j + 1 : nu, i0 = i > 0 ? i - 1 : (wrap ? nv - 1 : 0), i1 = i < nv ? i + 1 : (wrap ? 1 : nv);
      const ka = (j1 * W + i) * 3, kb = (j0 * W + i) * 3, kc = (j * W + i1) * 3, kd = (j * W + i0) * 3, k = (j * W + i) * 3;
      const ux = P[ka] - P[kb], uy = P[ka + 1] - P[kb + 1], uz = P[ka + 2] - P[kb + 2], wx = P[kc] - P[kd], wy = P[kc + 1] - P[kd + 1], wz = P[kc + 2] - P[kd + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (l < 1e-9) { const kk = (j0 * W + i) * 3; N[k] = N[kk]; N[k + 1] = N[kk + 1]; N[k + 2] = N[kk + 2]; continue; }
      nx /= l; ny /= l; nz /= l; const h = hint(j / nu, i / nv, P[k], P[k + 1], P[k + 2]); if (nx * h[0] + ny * h[1] + nz * h[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
      N[k] = nx; N[k + 1] = ny; N[k + 2] = nz; }
    if (typeof GLM !== 'undefined' && GLM.touchGeo) GLM.touchGeo(M);
  }
  /* a flat triangle whose edge value runs 0 at a to 1 along its side b-c (the seam between plates) */
  function tri(B, a, b, c, m) { B.surf((u, v) => vadd(a, vmul(vsub(vlerp(b, c, v), a), 0.03 + 0.97 * u)), 1, 1, () => m, { e: u => u }); }
  /* a plate: a low pyramid over a polygon (its apex lifted along the polygon's normal by lift); each face flat, edge 1 along its rim */
  function plate(B, pts, lift, m, out) { let c = [0, 0, 0]; for (const p of pts) c = vadd(c, p); c = vmul(c, 1 / pts.length);
    let n = [0, 0, 0]; for (let i = 0; i < pts.length; i++) n = vadd(n, vcross(vsub(pts[i], c), vsub(pts[(i + 1) % pts.length], c))); n = vnrm(n); if (out && vdot(n, vsub(c, out)) < 0) n = vmul(n, -1);
    const ap = vadd(c, vmul(n, lift)); for (let i = 0; i < pts.length; i++) tri(B, ap, pts[i], pts[(i + 1) % pts.length], m); }
  /* a barnacle: a little volcano of calcite (x its axis), its crater dark (edge 1) */
  function barnacle(B, at, dir, s, q) { B.along(at, dir); B.lathe([[-s * 0.1, s * 0.6], [s * 0.12, s * 0.55], [s * 0.4, s * 0.36], [s * 0.55, s * 0.22], [s * 0.56, s * 0.15], [s * 0.42, s * 0.08]], M_BARN, { seg: q(6), edge: j => (j >= 4 ? 1 : j === 3 ? 0.35 : 0) }); B.pop(); }
  function barnClump(B, at, n, s, sd, q) { const d0 = vnrm(n); let t1 = vnrm(vcross(d0, [0.3, 0.2, 0.9])); const t2 = vcross(d0, t1); for (let i = 0; i < 3; i++) { const a = i * 2.1 + sd, r = i ? s * 0.55 : 0, p = vadd(at, vadd(vmul(t1, Math.cos(a) * r), vmul(t2, Math.sin(a) * r))); barnacle(B, p, vnrm(vadd(d0, vmul(vadd(vmul(t1, Math.cos(a)), vmul(t2, Math.sin(a))), i ? 0.35 : 0))), s * (i ? 0.7 : 1), q); } }
  /* a coral branch and its children (round-capped tubes, thinning, bending up and out) */
  function coral(B, p, d, len, r, depth, sd, q) { const e = vadd(p, vmul(vnrm(d), len)); B.aux(cl(1 - depth / 4)); B.tube(p, e, r, r * 0.74, M_CORAL, { seg: q(6), cap0: false, cap1: 'round' }); B.aux(1);
    if (depth <= 0) return; const n = depth >= 3 ? 3 : 2;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + sd * 2.1 + depth, tilt = 0.55 + 0.25 * hh(sd, i + depth), side = vnrm(vcross(d, [Math.cos(a), Math.sin(a), 0.2])), nd = vnrm(vadd(vadd(vmul(vnrm(d), Math.cos(tilt)), vmul(side, Math.sin(tilt))), [0, 0, 0.35]));
      coral(B, e, nd, len * (0.68 + 0.2 * hh(i, sd + depth)), r * 0.72, depth - 1, sd * 1.7 + i + 1, q); } }
  /* a unit limb along +x (0..1), radius 1 tapering to 0.82: placed per frame by a frame scaled by its length and radius */
  function limbMesh(nb, m, q) { const B = nb(); B.tube([0, 0, 0], [1, 0, 0], 1, 0.82, m, { seg: q(10), rings: 3, cap0: 'round', cap1: 'round' }); return B.done(); }

  function buildMeshes() {
    const DQ = lowFx() ? 0.6 : 1, q = n => Math.max(3, Math.round(n * DQ)), nb = () => GLM.builder(DQ), out = {};
    /* ================= REEFBREAKER (model: x forward, y its left, z up; origin its ground point) ================= */
    { // the carapace: faceted pyramid plates in rings round a ridged crown, a pointed hood over the head, its rim overhanging
      const B = nb(), C = [-0.15, 0, 0.78], RA = 1.72, RB = 1.52, RH = 1.12, NR = 3, NS = 8, V = [];
      for (let j = 0; j <= NR; j++) { const row = [], th = 0.42 + (j / NR) * 1.3; for (let i = 0; i < NS; i++) { const ph = (i + (j % 2) * 0.5) / NS * TAU + (hh(i, j) - 0.5) * 0.12, jit = 1 + (hh(j, i + 9) - 0.5) * 0.1;
          let p = [C[0] + RA * Math.sin(th) * Math.cos(ph) * jit, C[1] + RB * Math.sin(th) * Math.sin(ph) * jit, C[2] + RH * Math.cos(th) * (j === NR ? 1 : jit)];
          const fr = Math.max(0, Math.cos(ph)); if (j >= 1) { p[0] += fr * fr * fr * 0.12 * (j / NR); p[2] -= fr * fr * 0.12 * (j / NR); }   // (the hood: the front lower plates thrust forward and down over the head)
          if (j === NR) p[2] -= 0.18 + 0.1 * hh(i, 3);   // (the rim overhangs)
          row.push(p); } V.push(row); }
      const apex = [C[0] + 0.1, 0, C[2] + RH + 0.42];
      for (let i = 0; i < NS; i++) { const a = V[0][i], b = V[0][(i + 1) % NS]; plate(B, [apex, a, b], 0.06, M_SHELL, C); }
      for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) { const o = j % 2, a = V[j][i], b = V[j][(i + 1) % NS], c2 = V[j + 1][(i + o) % NS], d2 = V[j + 1][(i + o + NS - 1) % NS];
        plate(B, [a, b, c2, d2], 0.2 + 0.08 * hh(i, j), M_SHELL, C); }
      // the rim's thickness: a dark band under the overhang
      for (let i = 0; i < NS; i++) { const a = V[NR][i], b = V[NR][(i + 1) % NS], a2 = vadd(vlerp(a, [C[0], C[1], a[2]], 0.16), [0, 0, 0.12]), b2 = vadd(vlerp(b, [C[0], C[1], b[2]], 0.16), [0, 0, 0.12]); B.facet([a, a2, b2, b], M_SHELL); }
      // the hood's point over the eyes
      const h0 = [1.4, -0.52, 0.86], h1 = [1.4, 0.52, 0.86], h2 = [1.05, 0.6, 1.38], h3 = [0.85, 0, 1.62], h4 = [1.05, -0.6, 1.38], hp = [2.0, 0, 0.8];
      plate(B, [h0, h1, h2, h3, h4], 0.18, M_SHELL, C); tri(B, hp, h1, h0, M_SHELL);
      plate(B, [h0, h4, hp], 0.06, M_SHELL, C); plate(B, [h1, hp, h2], 0.06, M_SHELL, C);
      // coral: three thickets on the crown and the rear plates
      const thick = [[[-0.35, 0.55, 2.0], [-0.25, 0.35, 1]], [[0.0, -0.45, 2.1], [0.1, -0.3, 1]], [[-0.7, -0.05, 1.85], [-0.4, 0, 1]], [[0.25, 0.15, 2.25], [0.15, 0.1, 1]]];
      thick.forEach(([p, d], k) => { for (let i = 0; i < 2; i++) { const a = i * 2.4 + k; coral(B, p, vadd(d, [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0]), 0.42, 0.075, lowFx() || (k + i) % 2 ? 2 : 3, k * 3 + i + 1, q); } });
      // barnacles on the plates and the rim
      for (let i = 0; i < (lowFx() ? 4 : 7); i++) { const j = 1 + (i % 3), k = Math.floor(hh(i, 5) * NS), a = V[j][k], b = V[j][(k + 1) % NS], p = vlerp(a, b, 0.5), n = vnrm(vsub(p, C)); barnClump(B, vadd(p, vmul(n, 0.03)), n, 0.13 + 0.05 * hh(i, 7), i, q); }
      out.reShell = B.done(); }
    { // the body: a scaled teal mass under the shell, the head under the hood, ember eyes, a beard of jade leaf scales, the hind legs
      const B = nb();
      B.ell([0, 0, 0.8], [1.25, 1.12, 0.62], M_SCALE, { seg: q(24), rings: q(14) });
      B.ell([1.42, 0, 0.66], [0.55, 0.5, 0.36], M_SCALE, { seg: q(18), rings: q(10) });
      B.ell([1.78, 0, 0.56], [0.32, 0.32, 0.2], M_SCALE, { seg: q(14), rings: q(8) });   // (its muzzle)
      for (const s of [-1, 1]) { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [1.88, s * 0.25, 0.72]); B.sph([0, 0, 0], 0.095, M_EYE_E, q(10)); B.pop(); }
      for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5, p = [1.72 - Math.abs(u) * 0.5, u * 0.95, 0.47 - Math.abs(u) * 0.1]; B.crystal(p, vadd(p, [0.2 + 0.1 * (1 - Math.abs(u) * 2), u * 0.3, -0.32 - 0.12 * hh(i, 2)]), 0.08, M_LEAF, { n: 4, thin: 0.45, belly: 0.35, seed: i, cap: false }); }
      for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x = -0.3 + Math.floor(i / 2) * 0.45, p = [x, s * 1.0, 0.55]; B.crystal(p, vadd(p, [0.1, s * 0.25, -0.3]), 0.09, M_LEAF, { n: 4, thin: 0.5, seed: i + 20, cap: false }); }
      for (const s of [-1, 1]) { const h = [-0.75, s * 0.8, 0.62], f = [-0.95, s * 1.12, 0.1]; B.tube(h, f, 0.34, 0.3, M_SCALE, { seg: q(10), rings: 2 });
        B.ell(vadd(f, [0.08, 0, 0.0]), [0.36, 0.3, 0.14], M_SCALE, { seg: q(12), rings: q(6) });
        for (let k = -1; k <= 1; k++) B.spike(vadd(f, [0.3, k * 0.14, 0.02]), vadd(f, [0.52, k * 0.2, -0.08]), 0.06, M_CLAW, { seg: 5 }); }
      out.reBody = B.done(); }
    { // a forelimb (the left: +y; mirrored for the right), from its shoulder (origin): a scaled upper arm, then a forearm of great faceted
      // stone plates with gold-lit seams, barnacled, ending in a pointed stone spade of a fist; x forward, z up
      const B = nb(), E = [0.42, 0.22, -0.3], Wr = [1.12, 0.3, -0.62], d = vnrm(vsub(Wr, E)), L = vlen(vsub(Wr, E));
      B.tube([0, 0, 0], E, 0.36, 0.34, M_SCALE, { seg: q(12), rings: 2 });
      // three overlapping bracers (faceted rings of plates), each a little wider toward the fist
      const up = [0, 0, 1], sd2 = vnrm(vcross(d, up)), u2 = vcross(sd2, d);
      for (let k = 0; k < 3; k++) { const c0 = vadd(E, vmul(d, L * (k * 0.3 - 0.05))), c1 = vadd(E, vmul(d, L * (k * 0.3 + 0.36))), r0 = 0.38 + 0.05 * k, r1 = 0.46 + 0.05 * k, n = 6, ring = (c, r, ph) => { const o2 = []; for (let i = 0; i < n; i++) { const a = (i + ph) / n * TAU; o2.push(vadd(c, vadd(vmul(sd2, Math.cos(a) * r), vmul(u2, Math.sin(a) * r * 0.92)))); } return o2; };
        const A0 = ring(c0, r0, k * 0.5), A1 = ring(c1, r1, k * 0.5); for (let i = 0; i < n; i++) plate(B, [A0[i], A0[(i + 1) % n], A1[(i + 1) % n], A1[i]], 0.07, M_ARMS, vadd(c0, vmul(d, L * 0.18))); }
      // the fist: a five-sided stone spade, its point driven at the ground
      const f0 = vadd(E, vmul(d, L * 0.86)), tip = vadd(Wr, [0.62, 0.02, -0.28]);
      B.crystal(f0, tip, 0.6, M_ARMS, { n: 5, belly: 0.3, base: 0.8, jit: 0.06, seed: 3, up: [0, 0, 1] });
      for (let i = 0; i < 3; i++) { const a = 1.2 + i * 1.6, p = vadd(E, vadd(vmul(d, L * (0.25 + i * 0.22)), vadd(vmul(sd2, Math.cos(a) * 0.5), vmul(u2, Math.sin(a) * 0.5)))); barnClump(B, p, vnrm(vadd(vmul(sd2, Math.cos(a)), vmul(u2, Math.sin(a)))), 0.12, i + 4, q); }
      for (let i = 0; i < 3; i++) { const p = vadd(Wr, [-0.1, (i - 1) * 0.26, -0.18]); B.spike(p, vadd(p, [0.24, (i - 1) * 0.14, -0.22]), 0.08, M_CLAW, { seg: 5 }); }
      out.reArm = B.done(); }

    /* ================= ABYSSAL CANTOR (model: y toward the viewer is its front, z up; origin its ground point; it floats at FLOAT) ================= */
    const Z0 = CANT.z0;
    { // the head: a squid's mantle rising to a point, gold eyes under gold brows, a gold keel down its face
      const B = nb(); B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, Z0 + 0.55]);
      B.lathe([[0, 0.02], [0.08, 0.22], [0.3, 0.36], [0.6, 0.42], [0.9, 0.4], [1.15, 0.3], [1.35, 0.14], [1.45, 0.02]], M_SQUID, { seg: q(20) }); B.pop();
      for (const s of [-1, 1]) { B.push([0, 1, 0], [-1, 0, 0], [0, 0, 1], [s * 0.2, 0.33, Z0 + 1.25]); B.ell([0, 0, 0], [0.1, 0.085, 0.075], M_EYE_G, { seg: q(12), rings: q(8) }); B.pop();
        B.tube([s * 0.06, 0.36, Z0 + 1.42], [s * 0.36, 0.26, Z0 + 1.32], 0.035, 0.02, M_GOLD, { seg: 6 });
        // the hooked side fins: a curl of gold-hemmed membrane sweeping out and up
        B.surf((u, v) => { const a = u * 2.2, R = 0.55 + 0.25 * u, w = (0.18 + 0.1 * Math.sin(PI * u)) * (1 - u * 0.55) * (v - 0.5) * 2; return [s * (0.32 + Math.sin(a) * R * 0.9), 0.05 + w * 0.3 - u * 0.15, Z0 + 1.5 + (1 - Math.cos(a)) * R * 0.7 + w]; }, q(12), q(3), () => M_MANTLE, { e: (u, v) => Math.max(Math.abs(v - 0.5) * 2, u), a: () => 0.05 }); }
      B.crystal([0, 0.4, Z0 + 1.55], [0, 0.42, Z0 + 0.95], 0.05, M_GOLD, { n: 4, thin: 0.6, belly: 0.4, cap: false });
      out.caHead = B.done(); }
    { // the nautilus crown: a logarithmic coil of pearl, its keel and its lip gilded, facing the viewer, perched over the head
      const B = nb(), turns = 2.5, r0 = 0.06, rmax = 0.82, b = Math.log(rmax / r0) / (turns * TAU);
      B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, -0.12, Z0 + 2.5]);
      B.surf((u, v) => { const th = u * turns * TAU, r = r0 * Math.exp(b * th), rho = r * 0.5, rc = r - rho, ph = v * TAU, ex = Math.cos(th + PI / 2), ez = Math.sin(th + PI / 2);
        const cx = ex * rc, cz = ez * rc, k = 1 + 0.04 * Math.sin(th * 11) * (u > 0.5 ? 1 : 0.4);
        return [cx + ex * Math.cos(ph) * rho * k, Math.sin(ph) * rho * 0.9 * k, cz + ez * Math.cos(ph) * rho * k]; }, q(80), q(14), () => M_PEARL, { e: (u, v) => 0.5 + 0.5 * Math.cos(v * TAU), a: u => u });
      for (let i = 0; i < 7; i++) { const u = 0.55 + i * 0.065, th = u * turns * TAU, r = r0 * Math.exp(b * th), ex = Math.cos(th + PI / 2), ez = Math.sin(th + PI / 2), p = [ex * r, 0, ez * r]; B.crystal(p, vadd(p, [ex * 0.22 + ez * 0.1, 0, ez * 0.22 - ex * 0.1]), 0.06, M_GOLD, { n: 3, thin: 0.3, belly: 0.3, seed: i, cap: false }); }
      B.pop(); out.caShell = B.done(); }
    { // the vortex orb and a ring of runes (a thin gold torus with raised glyph blocks)
      const B = nb(); B.sph([0, 0, 0], 1, M_ORB, q(22)); out.caOrb = B.done();
      const R2 = nb(); R2.tor([0, 0, 0], 1, 0.022, M_GOLD, { seg: q(56), rseg: 4 }); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; R2.box([Math.cos(a), Math.sin(a), 0], [0.03, 0.03, 0.03], 0, M_RUNE); } out.caRing = R2.done(); }
    // the living parts: the mantle's two wings and its tentacles
    out.caWingL = grid(q(14), q(16), (u, v) => [M_MANTLE, u, v]); out.caWingR = grid(q(14), q(16), (u, v) => [M_MANTLE, u, v]);
    for (let i = 0; i < CANT.tents.length; i++) out['caT' + i] = grid(q(26), q(6), (u, v) => [M_TENT, v, u]);

    /* ================= DROWNED RAVAGER (model: x forward, z up; origin its ground point) ================= */
    { // the body: the shark's torso and head in one (cross-sections along x), its upper teeth, eyes, gills (shader), dorsal fins and spines
      const B = nb(), RV = RAV;
      B.surf((u, v) => { const x = lerp(RV.x0, RV.x1, u), s = RV.sec(x), ph = v * TAU; return [x, Math.sin(ph) * s[1], s[0] + Math.cos(ph) * (Math.cos(ph) > 0 ? s[2] : s[3])]; }, q(40), q(18), () => M_HIDE, { e: () => 0, a: u => u });
      for (const s of [-1, 1]) { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [1.38, s * 0.17, 0.95]); B.ell([0, 0, 0], [0.07, 0.05, 0.05], M_EYE_G, { seg: q(10), rings: q(6) }); B.pop(); }
      for (let i = 0; i < 9; i++) { const u = i / 8, x = lerp(1.22, 1.72, u), w = RV.sec(x)[1] * 0.82; for (const s of [-1, 1]) { const p = [x, s * w * (1 - u * 0.25), 0.74 + u * 0.02]; B.spike(p, vadd(p, [0.03, -s * 0.02, -0.12 + u * 0.02]), 0.03, M_TOOTH, { seg: 4 }); } }
      // the dorsal fin, its trailing hook, the spines down its back
      const fin = (x0, x1, h, back, th) => { B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); B.prism([[x0, RV.top(x0)], [x1, RV.top(x1)], [x1 - back, RV.top(x1) + h * 0.55], [x0 - back * 0.6, RV.top(x0) + h]], -th, th, M_FIN, { b: Math.min(0.01, th * 0.4) }); B.pop(); };
      fin(0.15, 0.72, 0.8, 0.55, 0.035); fin(-0.55, -0.15, 0.42, 0.3, 0.03); fin(-1.0, -0.72, 0.3, 0.22, 0.025);
      for (let i = 0; i < 5; i++) { const x = 0.95 - i * 0.18; B.crystal([x, 0, RV.top(x) - 0.02], [x - 0.22, 0, RV.top(x) + 0.2], 0.045, M_FIN, { n: 3, thin: 0.35, seed: i, cap: false }); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = 0.35 - i * 0.35, p = [x, s * RV.sec(x)[1] * 0.85, RV.sec(x)[0] + 0.12]; B.crystal(p, vadd(p, [-0.28, s * 0.22, 0.14]), 0.045, M_FIN, { n: 3, thin: 0.35, seed: i + 7, cap: false }); }
      out.rvBody = B.done(); }
    { // the lower jaw (its hinge the origin, x forward): a scoop of hide, a red mouth, a row of teeth
      const B = nb(); B.surf((u, v) => { const x = u * 0.62, w = 0.2 * (1 - u * 0.5), ph = v * PI; return [x, Math.cos(ph) * w, -Math.sin(ph) * 0.1 * (1 - u * 0.4)]; }, q(10), q(10), () => M_HIDE, { a: () => 0.95 });
        B.surf((u, v) => { const x = u * 0.6, w = 0.18 * (1 - u * 0.5), ph = v * PI; return [x, Math.cos(ph) * w, -Math.sin(ph) * 0.06 * (1 - u * 0.4) + 0.012]; }, q(8), q(8), () => M_MOUTH, { flip: true });
        for (let i = 0; i < 8; i++) { const u = i / 7, x = 0.06 + u * 0.5, w = 0.17 * (1 - u * 0.5); for (const s of [-1, 1]) B.spike([x, s * w, 0.0], [x + 0.02, s * w * 0.95, 0.11], 0.025, M_TOOTH, { seg: 4 }); }
      out.rvJaw = B.done(); }
    { // the tail fin (at the tail's end, x along the tail): a crescent of two blades
      const B = nb(); const lobe = (sg, L, a) => { B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8, ang = a * u; pts.push([Math.sin(ang) * L * 0.25 + u * L * 0.6, sg * (Math.sin(ang * 0.9) * L)]); } for (let i = 8; i >= 0; i--) { const u = i / 8; pts.push([u * L * 0.6 + 0.1 + Math.sin(a * u) * L * 0.15, sg * Math.sin(a * u * 0.9) * L * 0.55]); }
        B.prism(pts, -0.025, 0.025, M_FIN, {}); B.pop(); };
      lobe(1, 0.95, 1.2); lobe(-1, 0.7, 1.1); out.rvFin = B.done(); }
    { // a scythe blade (x forward from where it grows on the forearm, in the x-z plane): an arc bending down to its point; edge 1 the outer cutting edge
      const B = nb(); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); const N = 14, sp = [], A = 1.35, back = [], front = [];
      for (let i = 0; i <= N; i++) { const u = i / N, a = A * u; sp.push([0.98 * Math.sin(a) / Math.sin(A), 0.12 - 0.5 * (1 - Math.cos(a)) / (1 - Math.cos(A))]); }
      for (let i = 0; i <= N; i++) { const u = i / N, p = sp[i], q2 = sp[Math.min(N, i + 1)], p0 = sp[Math.max(0, i - 1)], tx = q2[0] - p0[0], ty = q2[1] - p0[1], l = Math.hypot(tx, ty) || 1, nx = ty / l, ny = -tx / l, w = 0.19 * Math.pow(Math.sin(PI * Math.min(1, u * 1.08 + 0.04)), 0.7) + 0.008;
        back.push([p[0] - nx * w * 0.25, p[1] - ny * w * 0.25]); front.push([p[0] + nx * w, p[1] + ny * w]); }
      for (let i = 0; i < N; i++) { const quad = [back[i], back[i + 1], front[i + 1], front[i]]; for (const zz of [-1, 1]) B.facet(quad.map((q3, k) => [q3[0], q3[1], zz * (k < 2 ? 0.035 : 0.006)]), M_BLADE); }
      for (let i = 0; i < N; i++) { B.facet([[front[i][0], front[i][1], -0.006], [front[i + 1][0], front[i + 1][1], -0.006], [front[i + 1][0], front[i + 1][1], 0.006], [front[i][0], front[i][1], 0.006]], M_BLADE); B.facet([[back[i][0], back[i][1], -0.035], [back[i][0], back[i][1], 0.035], [back[i + 1][0], back[i + 1][1], 0.035], [back[i + 1][0], back[i + 1][1], -0.035]], M_BLADE); }
      B.pop(); out.rvBlade = B.done(); }
    { // a foot: a pad and three hooked claws (x forward)
      const B = nb(); B.ell([0.06, 0, 0.05], [0.16, 0.12, 0.08], M_HIDE, { seg: q(10), rings: q(6) }); for (let k = -1; k <= 1; k++) B.spike([0.16, k * 0.07, 0.04], [0.32, k * 0.1, -0.04], 0.035, M_CLAW, { seg: 5 }); out.rvFoot = B.done(); }
    out.rvLimb = limbMesh(nb, M_HIDE, q);
    out.rvTail = grid(q(26), q(12), (u, v) => [M_HIDE, 0.5, u]);

    /* ================= THE TRAP: a runic disc of ancient stone and four clamps ================= */
    { const B = nb(), R = 1.5; B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]);
      B.lathe([[0, R * 1.04], [0.08, R * 1.04], [0.14, R], [0.14, R * 0.86], [0.1, R * 0.82], [0.1, R * 0.62], [0.13, R * 0.58], [0.13, 0.32], [0.16, 0.28], [0.16, 0]], M_STONE, { seg: q(40), edge: j => (j === 2 || j === 6 || j === 8 ? 1 : 0) }); B.pop();
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; B.push([Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98, 0]); B.box([0, 0, 0.12], [0.22, 0.3, 0.14], 0.05, M_STONE); B.pop(); }
      out.trBase = B.done(); }
    { // a clamp (its root the origin on the rim, x toward the centre): a curved pillar of ancient stone banded in bronze, its head a hooked claw, a rune on it
      const B = nb(); B.box([-0.02, 0, 0.12], [0.26, 0.3, 0.12], 0.05, M_STONE);
      B.tube([0, 0, 0.2], [0.02, 0, 1.0], 0.2, 0.18, M_STONE, { seg: q(7), rings: 2 }); B.tube([0.02, 0, 1.0], [0.4, 0, 1.5], 0.18, 0.15, M_STONE, { seg: q(7), rings: 2 });
      B.crystal([0.36, 0, 1.48], [0.98, 0, 1.22], 0.17, M_STONE, { n: 5, belly: 0.2, base: 1, cap: false, up: [0, 0, 1] });
      for (const z of [0.42, 0.82]) { B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0], [0.01, 0, z]); B.tor([0, 0, 0], 0.21, 0.045, M_BRONZE, { seg: q(14), rseg: 5 }); B.pop(); }
      B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0.2, 0, 0.65]); B.box([0, 0, 0], [0.05, 0.11, 0.14], 0.02, M_RUNE); B.pop();
      out.trClaw = B.done(); }
    return out; }

  /* ================= the rigs (one pose each; P: { t, hd (its heading, model frame radians), walk (the gait's phase), spd (0..1 moving),
     act ('' | 'charge' | 'slam' | 'circles' | 'beam' | 'lunge' | 'sweep'), u (the act's progress: < 0 its tell (-1..0), 0..1 its strike),
     side (a sweep's side), trap (0..1 held), strain, shat (0..1 shattered), flash, glow, alpha, dead } ) ================= */
  const CANT = { z0: 1.05, tents: [ // where each tentacle hangs from (an angle round the base, toward the viewer at PI/2), its length, its curl's side, its sway
    { a: 1.35, L: 2.5, c: -1, w: 1.0 }, { a: 1.8, L: 2.6, c: 1, w: 1.1 }, { a: 0.9, L: 2.2, c: -1, w: 0.8 }, { a: 2.25, L: 2.25, c: 1, w: 0.9 },
    { a: 0.25, L: 1.9, c: -1, w: 0.7 }, { a: 2.9, L: 1.95, c: 1, w: 0.75 }, { a: -0.6, L: 1.6, c: 1, w: 0.6 }, { a: 3.75, L: 1.6, c: -1, w: 0.6 }] };
  const RAV = (() => { // the shark's sections along x: [centre z, half width, top, bottom]
    const x0 = -1.15, x1 = 1.85, sec = x => { const u = (x - x0) / (x1 - x0), head = sstep(0.55, 1.0, u), tipU = sstep(0.88, 1.0, u);
      const w = 0.12 + 0.3 * Math.sin(PI * Math.pow(u, 0.75)) * (1 - 0.35 * head) - 0.1 * tipU, hz = 0.95 - 0.12 * head + 0.05 * Math.sin(u * PI), top = 0.36 * Math.sin(PI * Math.pow(u, 0.7)) * (1 - 0.45 * head) + 0.1 - 0.08 * tipU, bot = 0.34 * Math.sin(PI * Math.pow(u, 0.8)) * (1 - 0.5 * head) + 0.08 - 0.06 * tipU;
      return [hz, Math.max(0.03, w), Math.max(0.03, top), Math.max(0.03, bot)]; };
    return { x0, x1, sec, top: x => { const s = sec(x); return s[0] + s[2]; } }; })();
  // two-bone IK in a plane: hip h, foot f, lengths a, b; the knee bent toward bend
  function ik(h, f, a, b, bend) { const d = vsub(f, h), L = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, vlen(d))), dn = vnrm(d), x = (a * a - L * L - b * b) / (-2 * L), hgt = Math.sqrt(Math.max(0, a * a - (L - x) * (L - x)) );
    const side = vnrm(vsub(bend, vmul(dn, vdot(bend, dn)))); const s2 = L - x; return vadd(vadd(h, vmul(dn, s2)), vmul(side, hgt)); }
  /* the items for one voice: model space about its ground point */
  function itemsOf(kind, P) {
    const t = P.t || 0, ca = calm() ? 0.5 : 1, ME = MESH, list = [], occ = [], fl = P.flash > 0 ? 1 : 0, sh = cl(P.shat || 0), dead = P.dead || 0, al = (P.alpha == null ? 1 : P.alpha);
    const Rh = kind === 'cant' ? rotZ(cl(Math.atan2(Math.sin((P.hd || 0) - PI / 2), Math.cos((P.hd || 0) - PI / 2)) * 0.4, -0.4, 0.4)) : rotZ(P.hd || 0), place = (o) => mv(Rh, o);
    const I = (part, mesh, Rm, o, ex) => { const it = Object.assign({ part, mesh, R: mm(Rh, Rm), o: place(o), s: 1, al, glow: P.glow || 0, glow2: fl * 0.8, spill: 0, kind: 0, fx: Math.max(dead, sh * 0.85), wear: 0.5 }, ex || {}); list.push(it); return it; };
    // the shattering: each part thrown out from its centre and dropped, turning; back together as it reconstructs
    const SH = (it, seed) => { if (sh <= 0.001) return it; const o = it.o, d = vnrm([o[0] + (hh(seed, 1) - 0.5) * 0.8, o[1] + (hh(seed, 2) - 0.5) * 0.8, 0.4]), k = sh * (0.9 + hh(seed, 3) * 0.9);
      it.o = vadd(o, [d[0] * k * 1.4, d[1] * k * 1.4, -Math.min(o[2], 0) + (Math.sin(sh * PI) * 0.6 - sh * Math.max(0, o[2] - 0.15) * 0.75)]); it.R = mm(rotAxis(vnrm([hh(seed, 4) - 0.5, hh(seed, 5) - 0.5, 0.3]), sh * (1.2 + hh(seed, 6) * 1.5)), it.R); return it; };
    if (kind === 'reef') {
      const wk = P.walk || 0, mvk = cl(P.spd || 0) * ca, act = P.act || '', u = P.u == null ? 0 : P.u, tr = P.trap || 0, str = (P.strain || 0) * ca;
      let bob = Math.abs(Math.sin(wk * TAU)) * 0.06 * mvk, lean = 0, armL = 0, armR = 0, armUp = 0, sx = 0;
      armL = Math.sin(wk * TAU) * 0.35 * mvk; armR = -armL;
      if (act === 'charge') { if (u < 0) { lean = sstep(-1, -0.4, u) * 0.12; armUp = -0.25 * sstep(-1, -0.3, u); sx = -0.15 * sstep(-1, 0, u) + Math.sin(t * 40) * 0.02 * sstep(-0.5, 0, u); } else { lean = 0.16; armL = Math.sin(t * 22) * 0.45; armR = -armL; bob = Math.abs(Math.sin(t * 22)) * 0.1; } }
      if (act === 'slam') { if (u < 0) { const k = sstep(-1, -0.15, u); armUp = 1.25 * k; lean = -0.22 * k; bob = 0.12 * k; } else { const k = 1 - sstep(0, 0.35, u); armUp = -0.35 * (1 - k) * (1 - sstep(0.35, 1, u)) + 1.25 * Math.max(0, k - 0.75) * 4; lean = 0.12 * (1 - sstep(0.2, 1, u)); bob = -0.1 * (1 - sstep(0, 1, u)); } }
      if (tr > 0) { armL += Math.sin(t * 7) * 0.25 * str; armR += Math.sin(t * 7 + 1.7) * 0.25 * str; lean += 0.05 * Math.sin(t * 5) * str; }
      const body = mm(rotY(lean), I3()), z0 = [sx, 0, bob];
      SH(I('shell', ME.reShell, body, vadd(z0, [0, 0, 0.02 * Math.sin(t * 1.6) * ca]), { wear: 0.21 }), 1);
      SH(I('body', ME.reBody, body, z0, { wear: 0.37, glow: (P.glow || 0) * 0.4 + 0.35 }), 2);
      for (const s of [1, -1]) { const sw = s > 0 ? armL : armR, Ra = mm(body, mm(rotY(-armUp + sw), s > 0 ? I3() : M3([1, 0, 0], [0, -1, 0], [0, 0, 1])));
        SH(I(s > 0 ? 'armL' : 'armR', ME.reArm, Ra, vadd(z0, mv(body, [0.72, s * 1.02, 0.78])), { wear: s > 0 ? 0.55 : 0.63 }), s > 0 ? 3 : 4); }
      occ.push([place([-0.15, 0, 0.95]), 1.35], [place([1.42, 0, 0.66]), 0.45]);
    } else if (kind === 'cant') {
      // (its face stays to the viewer (+y); it turns toward its prey a little: Rh is set for it below)
      const act = P.act || '', u = P.u == null ? 0 : P.u, tr = P.trap || 0, cast = act === 'circles' || act === 'beam' ? (u < 0 ? sstep(-1, -0.2, u) : 1 - sstep(0, 0.6, u)) : 0, Zf = CANT.z0, hov = Math.sin(t * 1.4) * 0.12 * ca - tr * 0.2;
      const B0 = [0, 0, hov];
      SH(I('head', ME.caHead, I3(), B0, { wear: 0.18, glow: 0.4 + cast }), 11);
      SH(I('shell', ME.caShell, rotY(Math.sin(t * 0.9) * 0.05 * ca), B0, { wear: 0.44 }), 12);
      const oc = vadd([0, 0.38, Zf + 0.42], B0), os = 0.24 * (1 + 0.25 * cast + 0.04 * Math.sin(t * 6) * ca);
      SH(I('orb', ME.caOrb, colsK(I3(), os, os, os), oc, { glow: 0.8 + 1.6 * cast, outline: false, wear: 0.3 }), 13);
      const sp = t * (0.6 + 2.4 * cast) * ca;
      SH(I('ring0', ME.caRing, mm(rotX(1.2 + 0.1 * Math.sin(t * 0.7)), mm(rotZ(sp), colsK(I3(), 0.62, 0.62, 0.62))), oc, { glow: 0.5 + 1.5 * cast, wear: 0.71 }), 14);
      SH(I('ring1', ME.caRing, mm(rotY(0.5), mm(rotX(1.55), mm(rotZ(-sp * 1.3), colsK(I3(), 0.86, 0.86, 0.86)))), vadd(oc, [0, -0.05, 0.08]), { glow: 0.4 + 1.5 * cast, wear: 0.83 }), 15);
      // the mantle: two wings of membrane from the head's sides, billowing; spread wide as it casts, folded when held
      const spread = 1 + 0.25 * cast - 0.3 * tr;
      for (const s of [-1, 1]) { const Mg = s < 0 ? ME.caWingL : ME.caWingR;
        gridSet(Mg, (gu, gv, o2) => { const wave = Math.sin(t * 2.0 - gu * 3.0 + gv * 2.6 + (s > 0 ? 1.3 : 0)) * 0.1 * ca * (0.3 + gu), pleat = Math.sin(gu * PI * 4.5 + 0.6) * 0.16 * sstep(0.25, 1, gv) * gu;
          const hem = -0.22 * Math.pow(Math.abs(Math.sin(gu * PI * 2.5 + 0.4)), 0.7) * sstep(0.8, 1, gv);
          // the outline: from the head's side out to a wide shoulder, then down and in to the hem (a teardrop)
          const sh2 = Math.sin(PI * Math.min(1, gv * 0.9 + 0.12)), reach = (0.18 + 1.55 * Math.pow(gu, 0.9) * (0.35 + 0.65 * sh2) * (1 - 0.25 * gv)) * spread;
          const ztop = Zf + 1.75 + 0.35 * Math.sin(PI * gu) - 0.25 * gu, zbot = Zf - 0.75 - 0.15 * gu;
          o2[0] = s * (0.24 + reach); o2[1] = 0.02 - 0.5 * gu * gu * (1 - 0.4 * gv) + wave * 0.5 + pleat - 0.08 * gv; o2[2] = lerp(ztop, zbot, Math.pow(gv, 1.05)) * (1 - 0.0) + wave * 0.6 + hem + hov; }, () => [0, 1, 0.2], false);
        SH(I('wing' + s, Mg, I3(), [0, 0, 0], { wear: s > 0 ? 0.26 : 0.29, glow: 0.3 + cast }), 16 + s); }
      // the tentacles: hanging from under the head, swaying, their tips curled into spirals; reaching out as it casts
      CANT.tents.forEach((D, i) => { const Mg = ME['caT' + i], root = [Math.cos(D.a) * 0.2, Math.sin(D.a) * 0.2, Zf + 0.66 + hov], pts = [], N = 30, ds = D.L / N;
        let p = root.slice(), dir = vnrm([Math.cos(D.a) * 0.45, Math.sin(D.a) * 0.45, -1]); const tng = [-Math.sin(D.a), Math.cos(D.a), 0];
        for (let k = 0; k <= N; k++) { const uu = k / N; pts.push(p.slice()); const sw = Math.sin(t * (1.1 + 0.1 * i) - uu * 4 + i) * 0.035 * D.w * ca, cu = sstep(0.5, 1, uu) * D.c * (0.42 + 0.1 * Math.sin(t * 0.8 + i) * ca) + sw * 3 + cast * 0.05 * D.c;
          const side = vnrm(vcross(dir, tng)); dir = vnrm(vadd(dir, vadd(vmul(side, cu), [Math.cos(D.a) * 0.03 * cast, Math.sin(D.a) * 0.03 * cast, uu < 0.3 ? -0.04 : 0])));
          p = vadd(p, vmul(dir, ds)); }
        gridSet(Mg, (gu, gv, o2, j) => { const n = Math.min(N, j * N / Mg.gu), k0 = Math.min(N - 1, Math.floor(n)), w = n - k0, c = vlerp(pts[k0], pts[k0 + 1], w), tg = vnrm(vsub(pts[k0 + 1], pts[k0])), nn = vnrm(vcross(tg, tng)), bb = vcross(tg, nn), r = lerp(0.07, 0.012, Math.pow(gu, 0.75)), a = gv * TAU;
          o2[0] = c[0] + (nn[0] * Math.cos(a) + bb[0] * Math.sin(a)) * r; o2[1] = c[1] + (nn[1] * Math.cos(a) + bb[1] * Math.sin(a)) * r; o2[2] = c[2] + (nn[2] * Math.cos(a) + bb[2] * Math.sin(a)) * r; },
          (gu, gv, x, y, z) => { const c = pts[Math.round(gu * N)]; return [x - c[0], y - c[1], z - c[2]]; }, true);
        SH(I('t' + i, Mg, I3(), [0, 0, 0], { wear: 0.09 * i + 0.1, glow: cast * 0.5 }), 20 + i); });
      occ.push([place(vadd([0, 0, Zf + 1.25], B0)), 0.45], [place(oc), 0.3]);
    } else if (kind === 'rav') {
      const wk = P.walk || 0, mvk = cl(P.spd || 0) * ca, act = P.act || '', u = P.u == null ? 0 : P.u, tr = P.trap || 0, str = (P.strain || 0) * ca, gl = P.glow || 0;
      let crouch = 0, pitch = 0, jaw = 0.25 + 0.08 * Math.sin(t * 2) * ca, sx = 0; const bladeYaw = [0, 0], bladeLift = [0, 0];
      if (act === 'lunge') { if (u < 0) { crouch = 0.25 * sstep(-1, -0.3, u); sx = -0.25 * sstep(-1, 0, u); jaw = 0.5 * sstep(-0.6, 0, u) + 0.2; pitch = -0.08; } else { sx = 0.3 * Math.sin(PI * cl(u * 1.4)); pitch = 0.12 * (1 - u); jaw = 0.95 * (1 - sstep(0.3, 0.6, u)) + 0.15; crouch = -0.1 * Math.sin(PI * u); } }
      if (act === 'sweep') { const sd = (P.side || 1) > 0 ? 0 : 1, k = u < 0 ? sstep(-1, -0.1, u) : 1 - sstep(0.5, 1, u);   // (the blade drawn back out to its side in the tell, swept across in front in the strike)
        bladeYaw[sd] = u < 0 ? 0.9 * k : lerp(0.9, -1.1, sstep(0, 0.35, u)) * k; bladeLift[sd] = 0.35 * k; crouch = 0.12 * k; jaw = 0.55; pitch = -0.05 * k; }
      if (tr > 0) { pitch += Math.sin(t * 9) * 0.06 * str; jaw = 0.5 + 0.4 * Math.abs(Math.sin(t * 6)) * str; }
      const bodyR = rotY(pitch), BZ = 0.06 * Math.abs(Math.sin(wk * TAU * 2)) * mvk - crouch * 0.45, BO = [sx, 0, BZ];
      SH(I('body', ME.rvBody, bodyR, BO, { wear: 0.33, glow: 0.35 + gl }), 31);
      SH(I('jaw', ME.rvJaw, mm(bodyR, rotY(jaw * 0.55)), vadd(BO, mv(bodyR, [1.12, 0, 0.78])), { wear: 0.4, glow: 0.3 + gl }), 32);
      // the tail: from the rump up and round, whipping as it runs
      { const Mg = ME.rvTail, N = 24, pts = []; let p = [RAV.x0 + 0.08, 0, RAV.sec(RAV.x0 + 0.08)[0]], dir = vnrm([-1, 0, 0.1]); const ds = 2.3 / N;
        for (let k = 0; k <= N; k++) { const uu = k / N; pts.push(vadd(mv(bodyR, p), BO)); const sw = Math.sin(t * (3 + 6 * mvk) - uu * 4.2) * (0.05 + 0.06 * mvk + 0.05 * str) * ca; dir = vnrm(vadd(dir, [0, sw, 0.012 + 0.03 * sstep(0.3, 0.8, uu)])); p = vadd(p, vmul(dir, ds)); }
        gridSet(Mg, (gu, gv, o2, j) => { const n = Math.min(N, j * N / Mg.gu), k0 = Math.min(N - 1, Math.floor(n)), w = n - k0, c = vlerp(pts[k0], pts[k0 + 1], w), tg = vnrm(vsub(pts[k0 + 1], pts[k0])), nn = vnrm(vcross(tg, [0, 0, 1])), bb = vcross(nn, tg), rw = lerp(0.22, 0.04, Math.pow(gu, 0.9)), rh = lerp(0.3, 0.05, Math.pow(gu, 0.8)), a = gv * TAU;
          o2[0] = c[0] + nn[0] * Math.sin(a) * rw + bb[0] * Math.cos(a) * rh; o2[1] = c[1] + nn[1] * Math.sin(a) * rw + bb[1] * Math.cos(a) * rh; o2[2] = c[2] + nn[2] * Math.sin(a) * rw + bb[2] * Math.cos(a) * rh; },
          (gu, gv, x, y, z) => { const c = pts[Math.round(gu * N)]; return [x - c[0], y - c[1], z - c[2]]; }, true);
        SH(I('tail', Mg, I3(), [0, 0, 0], { wear: 0.52, glow: 0.35 + gl }), 33);
        const d = vnrm(vsub(pts[N], pts[N - 2])); SH(I('fin', ME.rvFin, frameXZ(d, [0, 0, 1]), pts[N], { wear: 0.6, glow: 0.3 + gl }), 34); }
      // the legs: two-bone, the feet planted in a gait (diagonal pairs), the forelegs' blades
      const LEG = [{ h: [0.72, 0.26, 0.78], a: 0.48, b: 0.52, front: true, ph: 0, s: 1 }, { h: [0.72, -0.26, 0.78], a: 0.48, b: 0.52, front: true, ph: 0.5, s: -1 }, { h: [-0.62, 0.28, 0.85], a: 0.5, b: 0.56, front: false, ph: 0.5, s: 1 }, { h: [-0.62, -0.28, 0.85], a: 0.5, b: 0.56, front: false, ph: 0, s: -1 }];
      LEG.forEach((L, i) => { const ph = (wk + L.ph) % 1, lun = act === 'lunge' && u >= 0 ? Math.sin(PI * cl(u * 1.4)) : 0, stride = 0.42 * mvk, lift = Math.max(0, Math.sin(ph * TAU)) * 0.22 * mvk, fx = Math.cos(ph * TAU) * stride;
        const hip = vadd(mv(bodyR, L.h), BO), foot = [L.h[0] + fx + (L.front ? 0.18 + 0.35 * lun : -0.05) + sx * 0.4, L.h[1] * 1.45, 0.06 + lift + (L.front ? 0.25 * lun : 0)];
        if (tr > 0) foot[2] += Math.max(0, Math.sin(t * 8 + i * 1.6)) * 0.12 * str;
        if (L.front) { const bi = L.s > 0 ? 0 : 1; foot[2] += bladeLift[bi]; foot[0] += bladeLift[bi] * 0.4; }
        const knee = ik(hip, foot, L.a, L.b, L.front ? [-1, L.s * 0.3, 0.2] : [1, L.s * 0.3, 0.1]);
        const seg = (a, b, r, part, sd) => { const d = vsub(b, a), Ln = vlen(d); SH(I(part, ME.rvLimb, colsK(frameXZ(d, [0, 0, 1]), Ln, r, r), a, { wear: 0.3 + sd * 0.05, glow: 0.3 + gl }), 40 + sd); };
        seg(hip, knee, L.front ? 0.16 : 0.19, 'leg' + i + 'a', i * 3); seg(knee, foot, L.front ? 0.11 : 0.12, 'leg' + i + 'b', i * 3 + 1);
        SH(I('foot' + i, ME.rvFoot, I3(), foot, { wear: 0.2 + i * 0.1 }), 41 + i * 3);
        if (L.front) { const bi = L.s > 0 ? 0 : 1, Rb = mm(rotZ(L.s * (0.12 + bladeYaw[bi])), rotY(0.12 - bladeLift[bi] * 0.6));
          SH(I('blade' + i, ME.rvBlade, Rb, vlerp(knee, foot, 0.4), { wear: 0.12 + i * 0.1, glow: gl * 1.2 + 0.2 }), 50 + i); } });
      occ.push([place([0.2 + sx, 0, 0.95]), 0.45], [place([1.2 + sx, 0, 0.9]), 0.3]);
    }
    return { list, occ };
  }

  /* ================= drawing: one GPU pass, one drawImage ================= */
  let NOGL = false, GLFAIL = 0, GLRETRY = 0, GLLAST = 0; const GLI = [], GLJ = [], OCC = new Float32Array(48); const INFO = { ms: 0, n: 0, box: null, items: 0 };
  const glFail = () => { const t = nowMs(); if (t - GLLAST > 20000) GLFAIL = 0; GLLAST = t; GLFAIL++; if (GLFAIL >= 3) NOGL = true; else GLRETRY = t + 1500; };
  function on() { if (NOGL || (GLRETRY && nowMs() < GLRETRY) || typeof GLM === 'undefined' || win('__VO_GL') === 0 || !GLM.ok()) return false; if (GLM.soft && !win('__VO_GL')) return false;
    if (!MESH) { try { const t0 = nowMs(); MESH = buildMeshes(); MESH_MS = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('Voices: meshes', e); return false; } } return true; }
  const fg = () => { try { if (win('__VO_FX') === 0) return null; const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  const view = (X0, Y0, k) => ({ X0, Y0, k, toS: p => [X0 + p[0] * k, Y0 + (p[1] * GY - p[2] * ZK) * k] });
  const MB = new Map();
  function meshBox(M) { let b = MB.get(M); if (b) return b; const p = M.pos; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
    b = [x0, y0, z0, x1, y1, z1]; MB.set(M, b); return b; }
  function pass(c, V, list, occ, o) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const it of list) { if (!(it.al > 0.004)) continue; const M = it.mesh, live = !!M.gu, b = live ? M.bb : meshBox(M);
      for (let q = 0; q < 8; q++) { const lc = [q & 1 ? b[3] : b[0], q & 2 ? b[4] : b[1], q & 4 ? b[5] : b[2]], w = vadd(it.o, mv(it.R, lc)), s = V.toS(w);
        if (s[0] < bx0) bx0 = s[0]; if (s[0] > bx1) bx1 = s[0]; if (s[1] < by0) by0 = s[1]; if (s[1] > by1) by1 = s[1]; } }
    if (!(bx1 > bx0)) return false; bx0 -= 3; by0 -= 3; bx1 += 3; by1 += 3;
    const m0 = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__VO_GLHQ'), dev = (m0 ? Math.max(0.25, Math.hypot(m0.a, m0.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const cap = o.cap || 900, scl = Math.min(1, cap / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0, LT = o.light || LIGHT;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * k / bw, 2 * (V.X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (V.Y0 - by0) / bh], v: PD, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, 1.05 * (W / bw)), outlineCol: OUTC, keep: 1 };
    if (occ && occ.length && !lowFx()) { let n2 = 0; for (const [p, r] of occ) { if (n2 >= 12) break; OCC[n2 * 4] = p[0]; OCC[n2 * 4 + 1] = p[1]; OCC[n2 * 4 + 2] = p[2]; OCC[n2 * 4 + 3] = r; n2++; } S.occ = OCC; S.nocc = n2; }
    let n = 0; const items2 = GLJ; items2.length = 0;
    for (const it of list) { const al = it.al == null ? 1 : it.al; if (!(al > 0.004)) continue; const Rw = it.R, Tt = it.o, s2 = it.s || 1;
      const g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = it.mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s2; g.R1[i] = Rw.y[i] * s2; g.R2[i] = Rw.z[i] * s2; g.T[i] = Tt[i]; }
      g.alpha = al; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = it.spill || 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.5 : it.wear; g.fx = it.fx || 0; g.outline = it.outline;
      const bb = it.mesh.gu ? it.mesh.bb : meshBox(it.mesh), cc = mv(Rw, [(bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, (bb[2] + bb[5]) / 2]); g.d = vdot(vadd(Tt, cc), PD); items2.push(g); }
    items2.sort((p, q) => (p.alpha > 0.995 ? 0 : 1) - (q.alpha > 0.995 ? 0 : 1) || (p.alpha > 0.995 ? 0 : p.d - q.d));
    const t0 = nowMs(), cvs = GLM.render(W, H, S, items2); if (!cvs) return false;
    if (o.into) o.into(cvs, W, H, bx0, by0, bw, bh); else c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh);
    INFO.ms = INFO.ms * 0.9 + (nowMs() - t0) * 0.1; INFO.n++; INFO.box = [W, H]; INFO.items = items2.length; return true; }
  /* a voice at screen (X0, Y0) (its ground point), k px a tile, for its pose: true if drawn on the GPU */
  function draw(c, kind, P, X0, Y0, k) { if (!on()) return false; let ok = false;
    try { const F = itemsOf(kind, P), V = view(X0, Y0, k); ok = pass(c, V, F.list, F.occ, { t: P.t, res: lowFx() ? 0.7 : 1, cap: lowFx() ? 640 : 900 }); }
    catch (e) { glFail(); if (typeof console !== 'undefined') console.warn('Voices: draw', e); ok = false; }
    return ok; }
  /* where things are on a voice (model space about its ground point): its chest (the links' anchor), its head */
  function anchors(kind, P) { const hd = P && P.hd || 0, R = rotZ(hd); if (kind === 'reef') return { chest: mv(R, [0.3, 0, 1.15]), head: mv(R, [1.8, 0, 0.75]), top: 2.4 };
    if (kind === 'cant') { const hov = Math.sin((P && P.t || 0) * 1.4) * 0.12 - (P && P.trap || 0) * 0.2; return { chest: [0, 0.38, CANT.z0 + 0.42 + hov], head: [0, 0.3, CANT.z0 + 1.3 + hov], top: CANT.z0 + 2.7 + hov }; }
    return { chest: mv(R, [0.3, 0, 1.0]), head: mv(R, [1.5, 0, 0.9]), top: 1.9 }; }

  /* ================= the trap: its picture per state (cached; the clamps close by u 0 open .. 1 shut) ================= */
  const TRC = new Map();
  // (the disc stretched by 1/GY across: its top face then lies on the world's circle of the same radius, as the floor's warnings do)
  const clawAt = i => { const a = i / 4 * TAU + PI / 4; return { a, p: [Math.cos(a) * 1.45, Math.sin(a) * 1.45 / GY, 0.12] }; };
  /* part 'back': the disc and the two clamps behind its centre; 'front': the two before it (drawn over what it holds) */
  function drawTrap(c, P, X0, Y0, k, part) { if (!on()) return false; part = part || 'all'; const u = Math.round(cl(P.close || 0) * 16) / 16, gl = Math.round(cl(P.glow || 0, 0, 2) * 8) / 8, key = `${part}|${u}|${gl}|${Math.round(k * 4)}|${lowFx() ? 1 : 0}`;
    let E = TRC.get(key);
    if (!E) { try { const list = [];
        if (part !== 'front') list.push({ mesh: MESH.trBase, R: colsK(I3(), 1, 1 / GY, 1), o: [0, 0, 0], al: 1, glow: gl, wear: 0.4 });
        for (let i = 0; i < 4; i++) { const C = clawAt(i), front = Math.sin(C.a) > 0; if (part === 'front' && !front) continue; if (part === 'back' && front) continue;
          list.push({ mesh: MESH.trClaw, R: mm(rotZ(C.a + PI), rotY(-0.7 + 1.15 * u)), o: C.p, al: 1, glow: gl, wear: 0.2 + i * 0.17 }); }
        const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (!cv || !list.length) return false;
        let box = null; const ok = pass(c, view(0, 0, k), list, [[[0, 0, 0.3], 0.6]], { t: 1, res: lowFx() ? 0.75 : 1, cap: 700, into: (cvs, W, H, bx, by, bw, bh) => { cv.width = W; cv.height = H; cv.getContext('2d').drawImage(cvs, 0, 0, W, H, 0, 0, W, H); box = [bx, by, bw, bh]; } });
        if (!ok || !box) return false; E = { cv, box }; if (TRC.size > 80) TRC.clear(); TRC.set(key, E); }
      catch (e) { glFail(); if (typeof console !== 'undefined') console.warn('Voices: trap', e); return false; } }
    c.drawImage(E.cv, 0, 0, E.cv.width, E.cv.height, X0 + E.box[0], Y0 + E.box[1], E.box[2], E.box[3]); return true; }
  /* the trap's clamp tips in model space (for the chains of light) */
  function trapTips(close) { const out = []; for (let i = 0; i < 4; i++) { const C = clawAt(i), Ra = mm(rotZ(C.a + PI), rotY(-0.7 + 1.15 * cl(close))); out.push(vadd(C.p, mv(Ra, [0.92, 0, 1.25]))); } return out; }

  /* ================= without WebGL: plain 2D pictures of the same rigs ================= */
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  function draw2D(c, kind, P, X0, Y0, k) { const V = view(X0, Y0, k), S = p => V.toS(p), t = P.t || 0, sh = cl(P.shat || 0), al = (P.alpha == null ? 1 : P.alpha) * (1 - sh * 0.75), R = rotZ(P.hd || 0), W = p => S(mv(R, p));
    c.save(); c.globalAlpha *= al; const fl = P.flash > 0;
    const blob = (p, rx, ry, c0, c1) => { const q = S(p), g = c.createRadialGradient(q[0] - rx * k * 0.3, q[1] - ry * k * 0.4, 1, q[0], q[1], Math.max(rx, ry) * k); g.addColorStop(0, fl ? '#FFFFFF' : c0); g.addColorStop(1, c1); c.fillStyle = g; c.beginPath(); c.ellipse(q[0], q[1], rx * k, ry * k, 0, 0, TAU); c.fill(); };
    if (sh > 0) { c.translate(X0, Y0); c.scale(1 + sh * 0.3, 1 - sh * 0.5); c.translate(-X0, -Y0); }
    if (kind === 'reef') { const f = mv(R, [1, 0, 0]);
      for (const s of [-1, 1]) { const a = W([0.6, s * 0.95, 0.9]), b = W([1.6, s * 1.1, 0.2]); c.strokeStyle = '#8A7E62'; c.lineCap = 'round'; c.lineWidth = k * 0.7; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.strokeStyle = '#D8B060'; c.lineWidth = k * 0.08; c.stroke(); }
      blob(mv(R, [1.25, 0, 0.7]), 0.5, 0.4, '#3AA08E', '#0E3A38'); const e = W([1.62, 0, 0.82]); for (const s of [-1, 1]) { const q = W([1.62, s * 0.2, 0.82]); c.fillStyle = '#FF9A3A'; c.beginPath(); c.arc(q[0], q[1], k * 0.08, 0, TAU); c.fill(); }
      blob([0, 0, 1.4], 1.6, 1.15, '#5A5E66', '#16181C'); c.strokeStyle = hexA(PAL.GOLD, 0.55); c.lineWidth = Math.max(1, k * 0.04); const cc = S([0, 0, 1.4]); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; c.beginPath(); c.moveTo(cc[0], cc[1] - k * 0.6); c.lineTo(cc[0] + Math.cos(a) * k * 1.5, cc[1] + Math.sin(a) * k * 1.0); c.stroke(); }
      c.strokeStyle = PAL.CORAL; c.lineWidth = Math.max(1.5, k * 0.1); for (let i = 0; i < 5; i++) { const b = S([-0.4 + i * 0.2, (i - 2) * 0.2, 2.0]); c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(b[0] + (i - 2) * k * 0.15, b[1] - k * 0.6); c.lineTo(b[0] + (i - 2) * k * 0.3, b[1] - k * 0.8); c.moveTo(b[0] + (i - 2) * k * 0.15, b[1] - k * 0.6); c.lineTo(b[0] - k * 0.12, b[1] - k * 0.9); c.stroke(); } }
    else if (kind === 'cant') { const hov = Math.sin(t * 1.4) * 0.12 - (P.trap || 0) * 0.2, z0 = CANT.z0 + hov;
      c.fillStyle = hexA(PAL.VIOLET, 0.8); for (const s of [-1, 1]) { const a = S([s * 0.3, 0, z0 + 1.6]), b = S([s * 1.8, 0, z0 + 0.4]), d = S([s * 0.4, 0, z0 - 0.9]); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], b[1] - k * 0.8, b[0], b[1]); c.quadraticCurveTo(b[0] - s * k * 0.4, d[1], d[0], d[1]); c.closePath(); c.fill(); c.strokeStyle = hexA(PAL.GOLD, 0.7); c.lineWidth = Math.max(1, k * 0.04); c.stroke(); }
      c.strokeStyle = PAL.LILAC; c.lineWidth = Math.max(1, k * 0.08); c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = S([(i - 2.5) * 0.12, 0.1, z0 + 0.6]); c.beginPath(); c.moveTo(a[0], a[1]); c.bezierCurveTo(a[0] + (i - 2.5) * k * 0.2, a[1] + k * 0.8, a[0] - (i - 2.5) * k * 0.15, a[1] + k * 1.3 + Math.sin(t * 2 + i) * k * 0.1, a[0] + (i % 2 ? 1 : -1) * k * 0.25, a[1] + k * 1.7); c.stroke(); }
      blob([0, 0, z0 + 1.15], 0.42, 0.62, '#B080E0', '#3A1A6A'); const sp = S([0, -0.1, z0 + 2.0]); c.fillStyle = '#F4EAF2'; c.beginPath(); c.arc(sp[0], sp[1], k * 0.55, 0, TAU); c.fill(); c.strokeStyle = '#C8A060'; c.lineWidth = Math.max(1, k * 0.05); c.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU * 2.2, r = k * 0.06 * Math.exp(a * 0.3); c.lineTo(sp[0] + Math.cos(a) * r, sp[1] + Math.sin(a) * r); } c.stroke();
      for (const s of [-1, 1]) { const q = S([s * 0.2, 0.33, z0 + 1.25]); c.fillStyle = '#FFD040'; c.beginPath(); c.arc(q[0], q[1], k * 0.07, 0, TAU); c.fill(); }
      const o = S([0, 0.38, z0 + 0.42]), g = c.createRadialGradient(o[0], o[1], 0, o[0], o[1], k * 0.32); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.5, PAL.CYAN); g.addColorStop(1, 'rgba(40,120,200,0)'); c.fillStyle = g; c.beginPath(); c.arc(o[0], o[1], k * 0.32, 0, TAU); c.fill();
      c.strokeStyle = hexA(PAL.GOLD, 0.8); c.lineWidth = Math.max(1, k * 0.03); c.beginPath(); c.ellipse(o[0], o[1], k * 0.85, k * 0.25, Math.sin(t) * 0.2, 0, TAU); c.stroke(); }
    else { const tail = W([-2.2, 0, 1.4]), body = S(mv(R, [0.2, 0, 0.95]));
      c.strokeStyle = '#1E2C4A'; c.lineCap = 'round'; c.lineWidth = k * 0.3; c.beginPath(); const tb = W([-1.0, 0, 0.95]); c.moveTo(tb[0], tb[1]); c.quadraticCurveTo(W([-1.8, 0, 0.9])[0], W([-1.8, 0, 0.9])[1], tail[0], tail[1]); c.stroke();
      c.lineWidth = k * 0.14; for (const [h, f] of [[[0.7, 0.26, 0.8], [0.95, 0.4, 0]], [[0.7, -0.26, 0.8], [0.95, -0.4, 0]], [[-0.6, 0.28, 0.85], [-0.7, 0.4, 0]], [[-0.6, -0.28, 0.85], [-0.7, -0.4, 0]]]) { const a = W(h), b = W(f); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      blob(mv(R, [0.3, 0, 0.95]), 1.35, 0.45, '#3A5A8A', '#0C1428'); c.strokeStyle = hexA(PAL.CYAN, 0.7); c.lineWidth = Math.max(1, k * 0.04); c.beginPath(); c.moveTo(body[0] - k * 0.9, body[1]); c.lineTo(body[0] + k * 0.9, body[1] - k * 0.1); c.stroke();
      const e = W([1.38, 0.17, 0.95]); c.fillStyle = '#FFD040'; c.beginPath(); c.arc(e[0], e[1], k * 0.06, 0, TAU); c.fill();
      c.strokeStyle = PAL.BLADE; c.lineWidth = Math.max(1.5, k * 0.08); for (const s of [-1, 1]) { const a = W([0.9, s * 0.35, 0.4]), b = W([1.9, s * 0.5, 0.05]); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, a[1] - k * 0.3, b[0], b[1]); c.stroke(); } }
    c.restore(); return true; }
  function drawTrap2D(c, P, X0, Y0, k, part) { const u = cl(P.close || 0); part = part || 'all'; c.save(); if (part !== 'front') { c.fillStyle = '#3A403C'; c.beginPath(); c.arc(X0, Y0, 1.55 * k, 0, TAU); c.fill(); c.strokeStyle = '#7A8078'; c.lineWidth = Math.max(1, k * 0.06); c.stroke(); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; if ((part === 'front' && Math.sin(a) < 0) || (part === 'back' && Math.sin(a) > 0)) continue; const bx = X0 + Math.cos(a) * 1.45 * k, by = Y0 + Math.sin(a) * 1.45 * k, tx = X0 + Math.cos(a) * (1.45 - 0.85 * u) * k, ty = Y0 + Math.sin(a) * (1.45 - 0.85 * u) * k - k * (0.9 + 0.3 * u);
      c.strokeStyle = '#6A6E66'; c.lineWidth = k * 0.28; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx, by - k * 1.0, tx, ty); c.stroke(); c.strokeStyle = PAL.BRONZE; c.lineWidth = k * 0.07; c.beginPath(); c.moveTo(bx - k * 0.15, by - k * 0.35); c.lineTo(bx + k * 0.15, by - k * 0.35); c.stroke(); }
    c.restore(); return true; }

  /* ================= the loading screen's jobs, the studio, letting go ================= */
  function preload() { return [() => { on(); }, () => { if (!on()) return; const cv = document.createElement('canvas'); cv.width = cv.height = 16; const c = cv.getContext('2d');
    try { for (const kd of ['reef', 'cant', 'rav']) draw(c, kd, { t: 1 }, 8, 8, 0.5); } catch (e) { /* (the 2D picture) */ } cv.width = cv.height = 1; }]; }
  function release() { TRC.clear(); if (MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in MESH) { try { GLM.free(MESH[k]); } catch (e) {} } }
  /* tests: a voice alone at screen (x, y) (its ground point), k px a tile */
  function studio(c, kind, x, y, k, P, o) { o = o || {}; const Q = Object.assign({ t: 2 }, P); if (kind === 'trap') { const ok = drawTrap(c, Q, x, y, k, 'back') && drawTrap(c, Q, x, y, k, 'front'); if (!ok && o.fallback !== false) { drawTrap2D(c, Q, x, y, k, 'back'); drawTrap2D(c, Q, x, y, k, 'front'); } return ok; }
    const ok = draw(c, kind, Q, x, y, k); if (!ok && o.fallback !== false) draw2D(c, kind, Q, x, y, k); return ok; }
  const info = () => { const tri = {}; if (MESH) { const pre = { reef: 're', cant: 'ca', rav: 'rv', trap: 'tr' }; for (const kd in pre) tri[kd] = Object.keys(MESH).filter(n => n.startsWith(pre[kd])).reduce((s, n) => s + (MESH[n].ntri || 0) * (n === 'reArm' ? 2 : n === 'rvLimb' ? 8 : n === 'rvFoot' ? 4 : n === 'rvBlade' ? 2 : n === 'caRing' ? 2 : n === 'trClaw' ? 4 : 1), 0); }
    return Object.assign({ gpu: on(), meshMs: Math.round(MESH_MS), tris: tri, per: MESH ? Object.fromEntries(Object.keys(MESH).map(n => [n, MESH[n].ntri])) : null }, INFO); };
  return { on, fg, draw, draw2D, drawTrap, drawTrap2D, trapTips, anchors, preload, release, studio, info, view, GY, ZK, PAL, CANT };
})();
if (typeof window !== 'undefined') window.R13_VOICES_GL = R13_VOICES_GL;
