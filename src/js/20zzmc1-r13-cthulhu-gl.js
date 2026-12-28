/* ---------- (R13 CT) CTHULHU in three dimensions: the final boss of Rift 13, his enormous dark sword, and Excalibur ----------
   The user (2026-12-17): "The bosses are in 3D, look to rift 3 boss, they need to be that high in quality and details. I want high
   quality graphics and beautiful shading, textures and lighting. All assets build on gpu." The brief (docs/RIFT13-BRIEF.md section 8,
   'Three forms'), and the user's concept art: a colossal hunched god of wet green-black scale, great shoulders and forearms planted on the
   stone, ivory talons, a bulbous ridged cranium over a heavy V brow and small burning gold eyes, a beard of dusky mauve tentacles
   rowed with cream suckers, torn membrane wings of bruised violet on bony fingers ending in hooks, glowing teal fissures (the Unbound),
   barnacles on the shoulders and crown, water running off him; holding the dais in his hands (The End Beyond the Deep); his giant
   obsidian blade, edged in violet lightning, clashing with the pet's golden Excalibur.
   A live GLM model (20k5uz) as Azathoth (20zzm4a) and Rift 03's Sarrukh (20y1): built once (the loading screen's jobs, else the first
   draw), posed every frame from the fight's pose (20zzmc: R13_CTHU), ONE GPU pass a frame for the boss, one drawImage, then a few
   additive 2D glows (the eyes' bloom, the pose's light). The body is alive: the torso, the four limbs, the sixteen face tentacles and
   the two wing membranes are grids rewritten every frame (GLM.touchGeo); the hands, the wing bones and the bone ridges and barnacles
   are batches of rigid parts placed per frame on the CPU (each a single mesh, one draw); the head, the eyes, the feet, the sword,
   the energy and the raised wave are rigid meshes placed per frame. Every grid is written in the body's own frame (canonical units,
   the Awakened's shape about 6 tall: one Superfiend) and the pass places it all with one transform (the form's scale, the yaw toward
   the aim), so the skin's patterns keep their size from form to form.
   Materials CT-CTHU-MAT 1980..2019 (20k5uz, a standalone block before XO-LOVE-MAT): 1980 skin (.0 the body's wet green-black scales,
   .1 a face tentacle's hide with its rows of suckers, .2 the head, .3 the palms and soles; uKind the fissures 0..2), 1981 bone (.0 an
   ivory talon, .1 a bone ridge, .2 a barnacle), 1982 wings (.0 the membrane: veins, torn holes (uKind the raggedness), light through
   it; .1 a wing bone), 1983 light (.0 an eye, .1 the gathered energy, .2 a flare), 1984 the dark sword (.0 its obsidian blade, .1 the
   hilt, .2 the grip; uKind how much of it has formed), 1985 Excalibur (.0 steel, .1 gold, .2 the grip, .3 the gem), 1986 the raised
   wave. uSpill > 0: the arena's radius in tiles; whatever lies over the platform is drawn see-through (The End Beyond the Deep),
   so the pet and the warnings stay readable under his hands and tentacles.
   The poses (P.pose, P.u 0..1): each attack winds up until HIT[pose] (its strike lands there) and recovers after; see HIT below.
   'claw' (the right hand raised high, three talons spread, then raked down and forward: three parallel lanes along the aim),
   'tentacles' (the four great tentacles rear up, then strike down in turn: on P.marks [{x, y}] world tiles if given, else a fan
   ahead), 'tide' (the arms scoop up a wall of water in front of him, then thrust it forward), 'call' (arms spread, head back, energy
   gathering at the chest; released at HIT), 'cross' (arms out in a cross, eyes and chest blazing; the beams at HIT), 'mosaic' (fists
   raised overhead, then slammed into the floor), 'doom' (the cast: upright, arms raised, wings spread, a ring of runes overhead;
   loops on P.t), 'stagger' (slumped, head hanging, wings drooping), 'transform' (convulsing, growing, wings bursting open, the fissures
   cracking open; from the form before P.form to P.form; into form 3 he rises out of the sea and grips the platform), 'false' (the
   false collapse: falls on his face, his light going out), 'endtime' (form 3: rearing over the platform, eyes white-hot, a clock of
   light behind him), 'die' (collapse and the drain of his colour; form 3: sinks back into the sea, his hands sliding off the edges),
   'sword' (the dark sword formed in his right hand (u 0..0.25), raised overhead (..0.55), swung down (..0.7) and pressed down on the
   clash point (0.7..1): P.swordAt {x, y} world tiles, else ahead along the aim).
   The forms: 1 The Awakened (1.5 Superfiends, low and hunched, wings half unfurled, a heavy beard of tentacles), 2 The Unbound (3
   Superfiends, longer tentacles, greater shoulders and forearms, stronger ridges, broad torn wings, teal fissures across him), 3 The End
   Beyond the Deep (sized to P.arena: his body risen from the sea beyond the platform's north edge, cut at the waterline, his hands
   gripping the platform's east and west edges, his tentacles draped across it, wings into the sky).
   Without WebGL, on a software rasteriser (unless window.__CTHU_GL = 1, tests), with window.__CTHU_GL = 0, or after three failures in
   20 s: draw() answers false and the caller draws draw2D (a plain 2D picture of the same rig). The camera is the dungeon's
   (orthographic, the floor squashed by GY). */
const R13_CTHU_GL = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195];
  const cl = (u, a, b) => (u < (a == null ? 0 : a) ? (a == null ? 0 : a) : u > (b == null ? 1 : b) ? (b == null ? 1 : b) : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const seg = (u, a, b) => cl((u - a) / (b - a)), ease = u => { u = cl(u); return u * u * (3 - 2 * u); }, eout = u => 1 - (1 - cl(u)) * (1 - cl(u)), ein = u => cl(u) * cl(u);
  const gau = (x, c, w) => Math.exp(-((x - c) / w) * ((x - c) / w));
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const lowG = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const calm = () => lowG() || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], vlerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const vma = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const M3 = (x, y, z) => ({ x, y, z }), I3 = () => M3([1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]];
  const colsK = (R, a, b, c) => M3(vmul(R.x, a), vmul(R.y, b), vmul(R.z, c));
  function rotAxis(n, a) { n = vnrm(n); const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [x, y, z] = n;
    return M3([t * x * x + c, t * x * y + s * z, t * x * z - s * y], [t * x * y - s * z, t * y * y + c, t * y * z + s * x], [t * x * z + s * y, t * y * z - s * x, t * z * z + c]); }
  const mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  /* a frame whose x is xd, z as near zh as it can be */
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  const hh = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
  /* a small 3D value noise (build time only) */
  function n3(x, y, z) { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), sz = fz * fz * (3 - 2 * fz);
    const H = (i, j, k) => { const h = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return h - Math.floor(h); };
    const a = lerp(lerp(H(xi, yi, zi), H(xi + 1, yi, zi), sx), lerp(H(xi, yi + 1, zi), H(xi + 1, yi + 1, zi), sx), sy), b = lerp(lerp(H(xi, yi, zi + 1), H(xi + 1, yi, zi + 1), sx), lerp(H(xi, yi + 1, zi + 1), H(xi + 1, yi + 1, zi + 1), sx), sy);
    return lerp(a, b, sz); }
  const PAL = { SKIN: '#1E3A2C', SKIN2: '#3E6A4A', TENT: '#8A4A5A', SUCK: '#E8C0A8', MEMB: '#5A2A4A', EYE: '#FFB43A', TEAL: '#5AFFD8', VIOLET: '#B06AFF', GOLD: '#FFD98A', IVORY: '#EDE2C6' };

  /* ================= materials (CT-CTHU-MAT, 20k5uz) ================= */
  const M_SKIN = 1980, M_TENT = 1980.1, M_HEAD = 1980.2, M_PALM = 1980.3, M_LIMB = 1980.4, M_CLAW = 1981, M_SPIKE = 1981.1, M_BARN = 1981.2, M_MEMB = 1982, M_WBONE = 1982.1;
  const M_EYE = 1983, M_ORB = 1983.1, M_FLARE = 1983.2, M_DBLADE = 1984, M_DHILT = 1984.1, M_DGRIP = 1984.2, M_XSTEEL = 1985, M_XGOLD = 1985.1, M_XGRIP = 1985.2, M_XGEM = 1985.3, M_WAVE = 1986;
  /* the light (world: x east, y south toward the viewer, z up): a cold storm-moon key from the upper left, the sea's teal rim from behind */
  const LIGHT = { lk: vnrm([-0.55, 0.42, 0.72]), ls: vnrm([-0.3, 0.3, 0.9]), lr: vnrm([0.45, -0.8, 0.38]), key: [1.18, 1.2, 1.22], rim: [0.42, 1.25, 1.08] };
  const LIGHT_X = { lk: vnrm([-0.4, 0.55, 0.73]), ls: vnrm([-0.2, 0.4, 0.9]), lr: vnrm([0.4, -0.8, 0.45]), key: [1.3, 1.22, 1.1], rim: [1.2, 0.95, 0.5] };
  const UPW = [0, 0, 1], OUTC = [0.012, 0.03, 0.035];
  /* when each attack's strike lands (P.u); the wind-up before, the recovery after */
  const HIT = { claw: 0.6, tentacles: 0.58, tide: 0.62, call: 0.62, cross: 0.6, mosaic: 0.6, sword: 0.7, transform: 0.7, false: 0.6, die: 0.5 };

  /* ================= the forms ================= */
  // sc: tiles a canonical unit (the Awakened's canonical body is ~6 tall: one Superfiend); the proportions; the wings' unfurling
  const FORMS = {
    1: { sc: 1.5, hunch: 1, shoulder: 1, fore: 1, tentL: 1.15, tentR: 1.1, ridge: 1, wing: 0.55, span: 1, rag: 0.45, fiss: 0, armL: 1, raise: 0, scallop: 0.26 },
    2: { sc: 3.0, hunch: 0.75, shoulder: 1.2, fore: 1.3, tentL: 1.45, tentR: 1.18, ridge: 1.6, wing: 0.96, span: 1.6, rag: 1, fiss: 1, armL: 1.06, raise: 0.25, scallop: 0.36 },
    3: { sc: 0, hunch: 0.55, shoulder: 1.25, fore: 1.3, tentL: 1.0, tentR: 1.1, ridge: 1.7, wing: 1, span: 0.8, rag: 1, fiss: 1.4, armL: 1.55, raise: 0.95, scallop: 0.36 },
  };
  function formOf(P) { const f = P.form === 3 ? 3 : P.form === 2 ? 2 : 1, F = Object.assign({ f }, FORMS[f]);
    if (P.pose === 'transform' && f > 1 && f < 3) { const k = ease(seg(P.u || 0, 0.25, 0.8)), A = FORMS[f - 1]; for (const n in F) if (typeof F[n] === 'number' && n !== 'f' && n !== 'sc') F[n] = lerp(A[n], F[n], k); F.sc = lerp(A.sc, FORMS[f].sc, k); F.fissK = k; }
    return F; }

  /* ================= live meshes: K sheets of (nu + 1) x (nv + 1) vertices, rewritten every frame ================= */
  function live(K, nu, nv, att) {
    const per = (nu + 1) * (nv + 1), n = K * per, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), at = new Float32Array(n * 3), I = [];
    for (let k = 0; k < K; k++) { const b = k * per;
      for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) { const q = (b + j * (nv + 1) + i) * 3, a = att(k, j / nu, i / nv); at[q] = a[0]; at[q + 1] = a[1]; at[q + 2] = a[2]; nrm[q + 2] = 1; }
      for (let j = 0; j < nu; j++) for (let i = 0; i < nv; i++) { const a = b + j * (nv + 1) + i; I.push(a, a + 1, a + nv + 2, a, a + nv + 2, a + nv + 1); } }
    return { pos, nrm, att: at, idx: n > 65535 ? new Uint32Array(I) : new Uint16Array(I), nv: n, ntri: I.length / 3, gl: null, live: true, K, gu: nu, gvv: nv, per, bb: [0, 0, 0, 0, 0, 0] };
  }
  function liveBegin(M) { const b = M.bb; b[0] = b[1] = b[2] = 1e9; b[3] = b[4] = b[5] = -1e9; }
  function liveEnd(M) { if (typeof GLM !== 'undefined' && GLM.touchGeo) GLM.touchGeo(M); }
  const GQ = [0, 0, 0];
  /* write sheet k: f(u, v, out, j, i) its points; normals by central differences (v wrapping round if wrap), each turned outward from
     ctr (an array of a centre per row j, one centre, or null: left as they come) */
  function sheetSet(M, k, f, ctr, wrap) {
    const nu = M.gu, nv = M.gvv, P = M.pos, N = M.nrm, W = nv + 1, b0 = k * M.per, bb = M.bb, rows = ctr && Array.isArray(ctr[0]);
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) { f(j / nu, i / nv, GQ, j, i); const q = (b0 + j * W + i) * 3, x = GQ[0], y = GQ[1], z = GQ[2]; P[q] = x; P[q + 1] = y; P[q + 2] = z;
      if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (z < bb[2]) bb[2] = z; if (x > bb[3]) bb[3] = x; if (y > bb[4]) bb[4] = y; if (z > bb[5]) bb[5] = z; }
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) {
      const j0 = j > 0 ? j - 1 : 0, j1 = j < nu ? j + 1 : nu, i0 = i > 0 ? i - 1 : (wrap ? nv - 1 : 0), i1 = i < nv ? i + 1 : (wrap ? 1 : nv);
      const ka = (b0 + j1 * W + i) * 3, kb = (b0 + j0 * W + i) * 3, kc = (b0 + j * W + i1) * 3, kd = (b0 + j * W + i0) * 3, q = (b0 + j * W + i) * 3;
      const ux = P[ka] - P[kb], uy = P[ka + 1] - P[kb + 1], uz = P[ka + 2] - P[kb + 2], wx = P[kc] - P[kd], wy = P[kc + 1] - P[kd + 1], wz = P[kc + 2] - P[kd + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (l < 1e-12) { if (j > 0) { const kk = (b0 + (j - 1) * W + i) * 3; N[q] = N[kk]; N[q + 1] = N[kk + 1]; N[q + 2] = N[kk + 2]; } continue; }
      nx /= l; ny /= l; nz /= l;
      if (ctr) { const c = rows ? ctr[j] : ctr; if ((P[q] - c[0]) * nx + (P[q + 1] - c[1]) * ny + (P[q + 2] - c[2]) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; } }
      N[q] = nx; N[q + 1] = ny; N[q + 2] = nz; } }
  function sheetHide(M, k, p) { const P = M.pos, b0 = k * M.per * 3, b1 = (k + 1) * M.per * 3; for (let q = b0; q < b1; q += 3) { P[q] = p[0]; P[q + 1] = p[1]; P[q + 2] = p[2]; } }
  /* a tube along a spine S (pts, N, B, rad: one per row) into sheet k; S.sh(u, v) an optional radius factor (muscles), S.flat flattens its N side */
  function tubeSet(M, k, S) { const fl = S.flat || 0, nv = M.gvv; if (!M.tc) { M.tc = new Float32Array(nv + 1); M.ts = new Float32Array(nv + 1); for (let i = 0; i <= nv; i++) { M.tc[i] = Math.cos(i / nv * TAU); M.ts[i] = Math.sin(i / nv * TAU); } } const TC = M.tc, TS = M.ts;
    sheetSet(M, k, (u, v, o, j, i) => { const c = TC[i], s = TS[i], r = S.rad[j] * (S.sh ? S.sh(u, v) : 1) * (fl ? 1 - fl * (c > 0 ? c * c : 0) : 1), p = S.pts[j], N = S.N[j], B = S.B[j];
    o[0] = p[0] + (N[0] * c + B[0] * s) * r; o[1] = p[1] + (N[1] * c + B[1] * s) * r; o[2] = p[2] + (N[2] * c + B[2] * s) * r; }, S.pts, true); }

  /* ================= batches: rigid parts copied into one mesh, each placed per frame on the CPU ================= */
  function batch(parts) { const P = [], N = [], A = [], I = [], inst = []; let v0 = 0;
    for (const [M, n] of parts) for (let c = 0; c < n; c++) { inst.push({ v0, n: M.nv, lp: M.pos, ln: M.nrm, mesh: M });
      for (let i = 0; i < M.pos.length; i++) { P.push(M.pos[i]); N.push(M.nrm[i]); A.push(M.att[i]); } for (let i = 0; i < M.idx.length; i++) I.push(M.idx[i] + v0); v0 += M.nv; }
    return { pos: new Float32Array(P), nrm: new Float32Array(N), att: new Float32Array(A), idx: v0 > 65535 ? new Uint32Array(I) : new Uint16Array(I), nv: v0, ntri: I.length / 3, gl: null, live: true, inst, bb: [0, 0, 0, 0, 0, 0] }; }
  /* instance i: its local points through the columns R (scaled as they may be) and the origin o; normals through R's cofactors */
  function instSet(M, i, R, o) { const I = M.inst[i], P = M.pos, N = M.nrm, lp = I.lp, ln = I.ln, bb = M.bb, x = R.x, y = R.y, z = R.z;
    const cx = vcross(y, z), cy = vcross(z, x), cz = vcross(x, y), sg = vdot(x, cx) < 0 ? -1 : 1;
    for (let v = 0; v < I.n; v++) { const a = v * 3, q = (I.v0 + v) * 3, px = lp[a], py = lp[a + 1], pz = lp[a + 2], nx = ln[a], ny = ln[a + 1], nz = ln[a + 2];
      const X = o[0] + x[0] * px + y[0] * py + z[0] * pz, Y = o[1] + x[1] * px + y[1] * py + z[1] * pz, Z = o[2] + x[2] * px + y[2] * py + z[2] * pz; P[q] = X; P[q + 1] = Y; P[q + 2] = Z;
      if (X < bb[0]) bb[0] = X; if (Y < bb[1]) bb[1] = Y; if (Z < bb[2]) bb[2] = Z; if (X > bb[3]) bb[3] = X; if (Y > bb[4]) bb[4] = Y; if (Z > bb[5]) bb[5] = Z;
      let mx = cx[0] * nx + cy[0] * ny + cz[0] * nz, my = cx[1] * nx + cy[1] * ny + cz[1] * nz, mz = cx[2] * nx + cy[2] * ny + cz[2] * nz; const l = (Math.sqrt(mx * mx + my * my + mz * mz) || 1) * sg;
      N[q] = mx / l; N[q + 1] = my / l; N[q + 2] = mz / l; } }
  function instHide(M, i, p) { const I = M.inst[i], P = M.pos; for (let v = 0; v < I.n; v++) { const q = (I.v0 + v) * 3; P[q] = p[0]; P[q + 1] = p[1]; P[q + 2] = p[2]; } }

  /* ================= curves: a spine through points, resampled by length, with parallel-transported frames ================= */
  function bez3(p0, p1, p2, p3, u) { const a = 1 - u, b0 = a * a * a, b1 = 3 * a * a * u, b2 = 3 * a * u * u, b3 = u * u * u; return [b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0], b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1], b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2]]; }
  function catm(p0, p1, p2, p3, u) { const u2 = u * u, u3 = u2 * u, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3); return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), f(p0[2], p1[2], p2[2], p3[2])]; }
  function resample(raw, n) { const m = raw.length, cum = [0]; for (let j = 1; j < m; j++) cum.push(cum[j - 1] + vlen(vsub(raw[j], raw[j - 1]))); const L = cum[m - 1] || 1e-6, out = [];
    let jj = 0; for (let k = 0; k < n; k++) { const s = L * k / (n - 1); while (jj < m - 2 && cum[jj + 1] < s) jj++; const w = cl((s - cum[jj]) / Math.max(1e-9, cum[jj + 1] - cum[jj])); out.push(vlerp(raw[jj], raw[jj + 1], w)); } out.len = L; return out; }
  function framesOf(pts, N0) { const n = pts.length, T = [], N = [], B = []; for (let k = 0; k < n; k++) T.push(vnrm(vsub(pts[Math.min(n - 1, k + 1)], pts[Math.max(0, k - 1)])));
    let nn = vsub(N0, vmul(T[0], vdot(N0, T[0]))); nn = vlen(nn) < 1e-4 ? vnrm(vcross(T[0], Math.abs(T[0][2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])) : vnrm(nn);
    for (let k = 0; k < n; k++) { if (k) { const ax = vcross(T[k - 1], T[k]), s = vlen(ax); if (s > 1e-6) nn = mv(rotAxis(ax, Math.asin(Math.min(1, s))), nn); nn = vnrm(vsub(nn, vmul(T[k], vdot(nn, T[k])))); } N.push(nn); B.push(vcross(T[k], nn)); }
    return { pts, T, N, B }; }
  /* through control points (Catmull-Rom, ends extended), n rows */
  function through(C, n, N0, m) { m = m || 40; const raw = [], c = C.length, E0 = vsub(vmul(C[0], 2), C[1]), E1 = vsub(vmul(C[c - 1], 2), C[c - 2]), Q = [E0].concat(C, [E1]);
    for (let s = 0; s < c - 1; s++) for (let k = 0; k < m; k++) raw.push(catm(Q[s], Q[s + 1], Q[s + 2], Q[s + 3], k / m)); raw.push(C[c - 1]); const pts = resample(raw, n), F = framesOf(pts, N0); F.len = pts.len; return F; }
  /* two-bone IK: the joint between A and the target T (lengths a, b), bent toward the pole */
  function ik(A, T, a, b, pole) { let d = vsub(T, A), L = vlen(d); const u = vnrm(d), Lm = (a + b) * 0.995, Ln = Math.abs(a - b) + 0.05; if (L > Lm) { T = vadd(A, vmul(u, Lm)); L = Lm; } if (L < Ln) { T = vadd(A, vmul(u, Ln)); L = Ln; }
    const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)); let pp = vsub(pole, vmul(u, vdot(pole, u))); pp = vlen(pp) < 1e-5 ? vnrm(vcross(u, [0, 0, 1])) : vnrm(pp);
    return { J: vadd(vadd(A, vmul(u, x)), vmul(pp, h)), T }; }

  /* ================= the torso: a grid round a spine (u 0 the pelvis .. 1 the neck; v round it: 0 his right side (+x), 0.25 the front, 0.75 the back) ================= */
  const TK = [0, 0.15, 0.3, 0.45, 0.6, 0.72, 0.82, 0.92, 1];
  const TRX = [0.9, 0.93, 0.98, 1.14, 1.34, 1.48, 1.42, 0.98, 0.78], TRF = [0.72, 0.8, 0.88, 0.95, 1.05, 1.0, 0.86, 0.74, 0.6], TRB = [0.84, 0.8, 0.8, 0.9, 1.04, 1.14, 1.12, 0.86, 0.62];
  const knot = (A, u) => { u = cl(u); let i = 0; while (i < TK.length - 2 && TK[i + 1] < u) i++; const w = (u - TK[i]) / (TK[i + 1] - TK[i]), s = w * w * (3 - 2 * w); return lerp(A[i], A[i + 1], s); };
  const angD = (v, c) => { let d = v - c; d -= Math.round(d); return d; };   // (turns)
  // the torso's muscles at (u, v): a radius factor; its crest (edge) and its creases (occlusion), fixed per vertex
  const TMC = new Map();
  function torsoMod(u, v) { const key = Math.round(u * 4096) * 8192 + Math.round(v * 4096); let r = TMC.get(key); if (r) return r; r = torsoMod0(u, v); if (TMC.size < 20000) TMC.set(key, r); return r; }
  function torsoMod0(u, v) { const gF = w => gau(angD(v, 0.25), 0, w), gB = w => gau(angD(v, 0.75), 0, w);
    let m = 0; const pecs = 0.085 * gau(u, 0.63, 0.075) * (gau(angD(v, 0.25), -0.075, 0.06) + gau(angD(v, 0.25), 0.075, 0.06)), sep = -0.05 * gau(u, 0.62, 0.1) * gF(0.018);
    const abs = 0.03 * Math.pow(Math.abs(Math.sin(u * PI * 8.5)), 0.6) * sstep(0.1, 0.18, u) * (1 - sstep(0.45, 0.52, u)) * gau(angD(v, 0.25), 0, 0.075), alba = -0.035 * sstep(0.1, 0.2, u) * (1 - sstep(0.55, 0.62, u)) * gF(0.014);
    const spine = -0.05 * gB(0.022) * sstep(0.12, 0.35, u) * (1 - sstep(0.88, 0.95, u)), traps = 0.13 * gau(u, 0.86, 0.075) * gB(0.16);
    const lats = 0.07 * gau(u, 0.56, 0.13) * (gau(angD(v, 0.75), -0.13, 0.05) + gau(angD(v, 0.75), 0.13, 0.05)), ribs = 0.022 * Math.sin(u * 64) * gau(u, 0.44, 0.09) * (gau(angD(v, 0.12), 0, 0.04) + gau(angD(v, 0.38), 0, 0.04));
    const bottom = Math.sqrt(sstep(0, 0.09, u));
    m = pecs + sep + abs + alba + spine + traps + lats + ribs;
    return { k: (1 + m) * (0.12 + 0.88 * bottom), crest: cl((pecs + abs + traps + lats + Math.max(0, ribs)) * 7), crease: cl(-(sep + alba + spine) * 12 + Math.max(0, -ribs) * 10) }; }

  /* ================= the head (local: x forward (the face), y to his left, z up; origin its centre) ================= */
  function ellHit(d, c, ax, r) { // the distance along unit d (from the origin) to the ellipsoid (centre c, axes ax, radii r)
    let a = 0, b = 0, cc = -1; for (let i = 0; i < 3; i++) { const di = vdot(d, ax[i]) / r[i], oi = -vdot(c, ax[i]) / r[i]; a += di * di; b += di * oi; cc += oi * oi; }
    const D = b * b - a * cc; return D > 0 ? (-b + Math.sqrt(D)) / a : 0.01; }
  const HM = vnrm([-0.62, 0, 0.78]), HS = [0, 1, 0], HW = vcross(HM, HS);
  const EYEDIR = [vnrm([0.9, -0.36, 0.05]), vnrm([0.9, 0.36, 0.05])];
  function headR(d) { // the head's radius along d, its crest, its occlusion
    const r1 = ellHit(d, [-0.3, 0, 0.38], [HM, HS, HW], [1.16, 0.84, 0.86]), r2 = ellHit(d, [0.26, 0, -0.06], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [0.8, 0.86, 0.78]), r3 = ellHit(d, [0.36, 0, -0.4], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [0.56, 0.78, 0.46]);
    let r = Math.pow(Math.pow(r1, 7) + Math.pow(r2, 7) + Math.pow(r3, 7), 1 / 7), crest = 0, cav = 0; const ay = Math.abs(d[1]), fr = sstep(0.35, 0.75, d[0]);
    // the V brow: lower toward the middle, heavy, overhanging the eyes
    const bz = 0.1 + 0.42 * Math.max(0, ay - 0.08), brow = 0.23 * gau(d[2] - bz, 0, 0.085) * sstep(0.05, 0.16, ay) * (1 - sstep(0.52, 0.66, ay)) * fr;
    const glab = 0.06 * gau(d[2], 0.13, 0.08) * gau(d[1], 0, 0.1) * fr;
    let sock = 0; for (const E of EYEDIR) { const c = vdot(d, E); sock += -0.145 * gau(Math.acos(cl(c, -1, 1)), 0, 0.17); }
    // the furrows running back over the mantle; a crest down the middle; lumps
    const md = vdot(d, HM), mask = sstep(-0.25, 0.2, md) * (1 - sstep(0.4, 0.75, d[0])), ph = Math.atan2(vdot(d, HW), d[1]);
    // (R13 CT3) the mantle's folds, as the concept art: rounded ridges running back from the brow, sharp creases between them
    const fold = Math.pow(Math.abs(Math.cos(ph * 3.5 + 0.5 * Math.sin(ph * 2.3 + md * 3.5))), 0.45), fur = (fold - 0.62) * 2.2 * mask, mid = 0.07 * gau(d[1], 0, 0.085) * sstep(0.15, 0.55, d[2]) * (1 - sstep(0.85, 1, -d[0]));
    const jowl = 0.05 * gau(d[2], -0.5, 0.16) * sstep(0.3, 0.6, ay) * sstep(0, 0.5, d[0]), lump = 0.022 * (n3(d[0] * 5 + 3, d[1] * 5, d[2] * 5) - 0.5) + 0.012 * (n3(d[0] * 13, d[1] * 13 + 7, d[2] * 13) - 0.5);
    r *= 1 + brow + glab + sock + 0.085 * fur + mid + jowl + lump;
    crest = cl(brow * 8 + Math.max(0, fur) * 0.7 + mid * 9 + glab * 6); cav = cl(-sock * 7 + Math.pow(1 - fold, 2) * 1.3 * mask + gau(d[2] - bz, -0.1, 0.05) * fr * 0.6 * sstep(0.05, 0.16, ay));
    return { r, crest, cav }; }
  const HEAD = { eyes: [], eyeR: 0.14, roots: [] }, HEADS = 1.4;
  /* the face's tentacles: where each grows (a direction on the lower face: y, z), its length, its root radius, great (the four that strike) */
  const TENTS = [
    [-0.17, -0.06, 2.5, 0.15], [0.17, -0.06, 2.5, 0.15], [-0.42, -0.1, 2.7, 0.16], [0.42, -0.1, 2.7, 0.16],
    [-0.08, -0.3, 3.1, 0.18], [0.08, -0.3, 3.1, 0.18], [-0.29, -0.3, 3.0, 0.18], [0.29, -0.3, 3.0, 0.18],
    [-0.52, -0.3, 2.6, 0.16], [0.52, -0.3, 2.6, 0.16], [-0.2, -0.5, 3.2, 0.17], [0.2, -0.5, 3.2, 0.17],
    [-0.4, -0.52, 5.2, 0.22, 1], [0.4, -0.52, 5.2, 0.22, 1], [-0.06, -0.66, 5.6, 0.23, 1], [0.06, -0.66, 5.6, 0.23, 1],
  ];
  const NTT = TENTS.length, GREAT = [12, 13, 14, 15], TU0 = 0.09;   // (TU0: the stretch of each face tentacle's tube sunk inside the head; the shader's 1980.1 knows it)
  HEAD.eyes = EYEDIR.map(E => vmul(E, headR(E).r - 0.085)); HEAD.roots = TENTS.map(T => { const d = vnrm([0.95, T[0], T[1]]); return { p: vmul(d, headR(d).r - 0.09), d }; });

  /* ================= meshes ================= */
  let MESH = null, MESH_MS = 0, DQ = 1;
  const nb = () => GLM.builder(DQ), qn = n => Math.max(3, Math.round(n * DQ));
  /* a talon (local: x from its root 0 to its tip 1, hooking down toward -z, its keel (inner edge) underneath) */
  function talonMesh(m, nu, nv) { const B = nb(), P0 = [0, 0, 0], P1 = [0.58, 0, 0.12], P2 = [0.96, 0, -0.4], bz = u => { const a = 1 - u; return [a * a * P0[0] + 2 * a * u * P1[0] + u * u * P2[0], 0, a * a * P0[2] + 2 * a * u * P1[2] + u * u * P2[2]]; };
    B.surf((u, v) => { const c = bz(u), c2 = bz(Math.min(1, u + 0.02)), c1 = bz(Math.max(0, u - 0.02)), t = vnrm(vsub(c2, c1)), up = vnrm(vcross(t, [0, 1, 0])), ph = v * TAU, r = Math.pow(1 - u, 0.8) + 0.004, sz = Math.sin(ph), cy = Math.cos(ph);
      const w = 0.095 * r * cy * (sz < 0 ? 1 + sz * 0.65 : 1), h = 0.14 * r * (sz < 0 ? 1.25 * sz : sz); return vadd(vadd(c, [0, w, 0]), vmul(up, h)); }, qn(nu || 12), qn(nv || 10), () => m, { a: u => u, e: (u, v) => Math.pow(Math.max(0, -Math.sin(v * TAU)), 3), flip: true });
    return B.done(); }
  /* a phalanx / a bone (local: x from 0 to 1, radius 1 tapering to tp, a knuckle swelling at its root) */
  function boneMesh(m, tp, nu, nv) { const B = nb(); B.surf((u, v) => { const x = -0.1 + 1.2 * u, e = Math.abs(x - 0.5) / 0.6, r = Math.sqrt(Math.max(0, 1 - Math.pow(e, 8))) * lerp(1, tp, cl(x)) * (1 + 0.16 * gau(x, 0.04, 0.12) + 0.08 * gau(x, 0.96, 0.08)), a = v * TAU;
      return [x, Math.cos(a) * r, Math.sin(a) * r]; }, qn(nu || 8), qn(nv || 10), () => m, { a: u => u, e: (u, v) => v, flip: true });
    return B.done(); }
  function buildMeshes() {
    DQ = lowG() ? 0.62 : 1; const out = {};
    /* ---- the torso ---- */
    const TU = qn(32), TV = qn(42); out.torso = live(1, TU, TV, (k, u, v) => { const m = torsoMod(u, v); return [M_SKIN, v + 2 * Math.round(m.crest * 20), u + 2 * Math.round(m.crease * 20)]; }); out.torso.mod = [];
    for (let j = 0; j <= TU; j++) { const row = []; for (let i = 0; i <= TV; i++) row.push(torsoMod(j / TU, i / TV).k); out.torso.mod.push(row); }
    /* ---- the limbs: arms 0, 1 (his right +x is 1), legs 2, 3 ---- */
    out.limbs = live(4, qn(28), qn(14), (k, u, v) => [M_LIMB, v, u]);
    /* ---- the face tentacles (one sheet each; the great four the last) ---- */
    out.tents = live(NTT, qn(22), qn(11), (k, u, v) => [M_TENT, v, u]);
    /* ---- the wing membranes (two sheets: u across the fan, v from the hub out) ---- */
    out.memb = live(2, qn(31), qn(10), (k, u, v) => [M_MEMB, v, u]);
    /* ---- the head ---- */
    { const B = nb(), nu = qn(40), nv = qn(54);
      const dOf = (u, v) => { const th = 0.02 + u * (PI - 0.04), ph = v * TAU; return [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; }, HC = new Map(), hR = (u, v) => { const key = u + ',' + v; let r = HC.get(key); if (!r) { r = headR(dOf(u, v)); HC.set(key, r); } return r; };
      // (its first parameter runs from his left pole to his right, its second round)
      B.surf((u, v) => vmul(dOf(u, v), hR(u, v).r), nu, nv, () => M_HEAD, { e: (u, v) => hR(u, v).crest, a: (u, v) => 1 - 0.85 * hR(u, v).cav, flip: true });
      out.head = B.done(); }
    { const B = nb(); B.ell([0, 0, 0], [1, 1, 1], M_EYE, { seg: qn(14), rings: qn(9) }); out.eye = B.done(); }
    /* ---- a hand: the palm (local: x toward the fingers 0..0.72, y the thumb's side, z the back of the hand), 12 phalanges, 4 talons ---- */
    { const B = nb(); B.surf((u, v) => { const x = -0.08 + 0.84 * u, a = v * TAU, w = 0.42 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x - 0.34) / 0.44, 6))) * (1 + 0.08 * Math.cos(a * 2)), th = 0.2 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x - 0.34) / 0.44, 4)));
        const kn = 0.05 * Math.pow(Math.abs(Math.cos(Math.cos(a) * w * 9)), 3) * sstep(0.5, 0.68, x) * Math.max(0, Math.sin(a));   // (the knuckles across the back)
        return [x, Math.cos(a) * w, Math.sin(a) * (th + kn) + 0.02 * Math.sin(a) * Math.sin(x * 9)]; }, qn(10), qn(14), () => M_PALM, { a: u => u, e: (u, v) => v, flip: true });
      out.palm = B.done(); }
    out.phal = boneMesh(M_PALM, 0.82, 6, 8); out.talon = talonMesh(M_CLAW); out.talonL = talonMesh(M_CLAW, 8, 7);
    out.hands = [0, 1].map(() => batch([[out.palm, 1], [out.phal, 12], [out.talon, 4]]));
    /* ---- a foot (local: x forward, y across, z up; origin the ankle, its sole at z -0.42): a pad, three toes and their talons, a spur ---- */
    { const B = nb(); B.ell([0.12, 0, -0.24], [0.5, 0.34, 0.24], M_HEAD, { seg: qn(13), rings: qn(8) });
      B.ell([0, 0, -0.08], [0.3, 0.26, 0.3], M_HEAD, { seg: qn(10), rings: qn(6) });
      for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.42, d = [Math.cos(a), Math.sin(a), 0], b = vadd([0.36, 0, -0.27], vmul(d, 0.1)), e = vadd(b, vadd(vmul(d, 0.52), [0, 0, -0.08]));
        B.tube(b, e, 0.13, 0.1, M_HEAD, { seg: qn(7), cap0: 'round', cap1: 'round' }); }
      out.foot0 = B.done(); }
    // (a foot and its four talons, placed each frame: one batch a foot)
    out.feet = [0, 1].map(() => batch([[out.foot0, 1], [out.talonL, 4]]));
    /* ---- the wing bones: upper, fore, four fingers; the thumb's hook, the four fingers' hooks (both wings in one batch) ---- */
    out.wbone = boneMesh(M_WBONE, 0.55, 8, 9);
    out.wings = batch([[out.wbone, 12], [out.talonL, 10]]);
    /* ---- the bone ridges and the barnacles ---- */
    { const B = nb(); B.surf((u, v) => { const a = v * TAU, r = Math.pow(1 - u, 1.1) * 0.5 + 0.004, x = u, z = 0.25 * u * u; return [x, Math.cos(a) * r * 0.75, Math.sin(a) * r + z]; }, qn(5), qn(8), () => M_SPIKE, { a: u => u, e: (u, v) => Math.pow(Math.abs(Math.cos(v * TAU)), 4), flip: true });
      out.spike = B.done(); }
    { const B = nb(); B.lathe([[0, 0.5], [0.3, 0.42], [0.56, 0.28], [0.62, 0.22], [0.5, 0.14], [0.3, 0.001]], M_BARN, { seg: qn(8), edge: j => j >= 3 ? 1 : 0 });
      const lb = B.done(); for (let i = 0; i < lb.nv; i++) { const x = lb.pos[i * 3]; lb.att[i * 3 + 2] = x > 0.5 ? 0.3 : 1; } out.barn = lb; }
    out.deco = batch([[out.spike, DECO.filter(d => !d.b).length], [out.barn, DECO.filter(d => d.b).length]]);
    /* ---- the dark sword (local: x along the blade from the guard 0 to its tip 5.6, y across, z through it; the grip toward -x) ---- */
    { const B = nb(), L = 5.6, wB = u => 0.44 * (1 - 0.12 * u) * (u > 0.82 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.82) / 0.18, 1.6))) : 1) * (1 + 0.05 * Math.max(0, Math.sin(u * 46)) * (u > 0.08 ? 1 : 0)) + 0.002;
      B.surf((u, v) => { const x = u * L, w = wB(u), a = v * TAU, c = Math.cos(a), s = Math.sin(a), t = 0.075 * (1 - 0.5 * u) + 0.004; const y = w * Math.sign(c) * Math.pow(Math.abs(c), 0.55), z = t * Math.sign(s) * Math.pow(Math.abs(s), 1.6); return [x, y + 0.04 * Math.sin(u * 7) * u, z]; },
        qn(28), qn(16), () => M_DBLADE, { a: u => u, e: (u, v) => Math.pow(Math.abs(Math.cos(v * TAU)), 6), flip: true });
      // the guard: two quillons sweeping forward like tentacles, a boss of dark metal
      for (const sg of [-1, 1]) { const pts = []; for (let i = 0; i <= 10; i++) { const s = i / 10; pts.push([0.05 + 0.35 * s * s + 0.15 * Math.sin(s * 5) * s, sg * (0.18 + 0.75 * s), -0.02 * s]); }
        for (let i = 0; i < 10; i++) B.tube(pts[i], pts[i + 1], 0.12 * (1 - i / 10) + 0.025, 0.12 * (1 - (i + 1) / 10) + 0.025, M_DHILT, { seg: qn(8), cap0: i ? false : 'round', cap1: i === 9 ? 'round' : false }); }
      B.ell([0, 0, 0], [0.22, 0.3, 0.16], M_DHILT, { seg: qn(14), rings: qn(8) });
      B.tube([-0.05, 0, 0], [-1.05, 0, 0], 0.095, 0.085, M_DGRIP, { seg: qn(10), rings: 4, cap0: false, cap1: false });
      B.ell([-1.15, 0, 0], [0.16, 0.14, 0.14], M_DHILT, { seg: qn(12), rings: qn(8) }); B.spike([-1.25, 0, 0], [-1.7, 0, 0], 0.08, M_DHILT, { seg: qn(6) });
      out.dsword = B.done(); }
    /* ---- Excalibur (local: x along the blade from the guard 0 to its tip 2.0; the grip toward -x) ---- */
    { const B = nb(), L = 2.0, wB = u => 0.075 * (1 - 0.25 * u) * (u > 0.86 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.86) / 0.14, 1.4))) : 1) + 0.0015;
      B.surf((u, v) => { const x = u * L, w = wB(u), a = v * TAU, c = Math.cos(a), s = Math.sin(a), t = 0.018 * (1 - 0.4 * u) + 0.002; const y = w * Math.sign(c) * Math.pow(Math.abs(c), 0.5), z = t * Math.sign(s) * Math.pow(Math.abs(s), 1.4) * (1 - 0.45 * gau(Math.abs(y) / Math.max(1e-4, w), 0, 0.3)); return [x, y, z]; },
        qn(18), qn(14), () => M_XSTEEL, { a: u => u, e: (u, v) => Math.pow(Math.abs(Math.cos(v * TAU)), 6), flip: true });
      // the golden guard: two wings swept up toward the blade, a boss with the gem
      for (const sg of [-1, 1]) { const pts = []; for (let i = 0; i <= 8; i++) { const s = i / 8; pts.push([0.02 + 0.2 * s * s, sg * (0.05 + 0.3 * s), 0]); }
        for (let i = 0; i < 8; i++) B.tube(pts[i], pts[i + 1], 0.032 * (1 - i / 9) + 0.008, 0.032 * (1 - (i + 1) / 9) + 0.008, M_XGOLD, { seg: qn(7), cap0: i ? false : 'round', cap1: i === 7 ? 'round' : false });
        for (let f = 0; f < 3; f++) B.tube([0.03, sg * (0.08 + f * 0.07), 0], [0.1 + f * 0.05, sg * (0.13 + f * 0.09), 0], 0.012, 0.004, M_XGOLD, { seg: qn(5), cap0: 'round', cap1: false }); }
      B.ell([0, 0, 0], [0.05, 0.07, 0.04], M_XGOLD, { seg: qn(12), rings: qn(6) }); B.ell([0.005, 0, 0.0], [0.028, 0.028, 0.045], M_XGEM, { seg: qn(10), rings: qn(6) });
      B.tube([-0.03, 0, 0], [-0.42, 0, 0], 0.026, 0.024, M_XGRIP, { seg: qn(9), rings: 3, cap0: false, cap1: false });
      B.ell([-0.47, 0, 0], [0.05, 0.045, 0.045], M_XGOLD, { seg: qn(10), rings: qn(6) }); B.ell([-0.475, 0, 0.0], [0.03, 0.03, 0.03], M_XGEM, { seg: qn(8), rings: qn(5) });
      out.excal = B.done(); }
    /* ---- the raised wave (local: x across -0.5..0.5, z up 0..1, its crest curling forward toward +y) ---- */
    { const B = nb(); B.surf((u, v) => { const x = u - 0.5, h = v, c = Math.pow(h, 2.2), y = 0.35 * c + 0.12 * Math.sin(x * 9 + h * 3) * h - 0.25 * (1 - h) * (1 - h), z = h * (0.92 + 0.08 * Math.cos(x * 6)) + 0.05 * Math.sin(x * 13) * h; return [x * (1 + 0.15 * h), y, z]; },
        qn(20), qn(10), () => M_WAVE, { e: (u, v) => v, a: u => u }); out.wave = B.done(); }
    { const B = nb(); B.ell([0, 0, 0], [1, 1, 1], M_ORB, { seg: qn(20), rings: qn(12) }); out.orb = B.done(); }
    return out; }
  /* the ridges and barnacles: each anchored on the torso (t: [u, v turns]), an arm (a: [limb, s, round turns]) or the head (h: a local
     point and direction); a size; b: a barnacle */
  const DECO = (() => { const D = [];
    for (let i = 0; i < 9; i++) { const u = 0.3 + i * 0.075; D.push({ t: [u, 0.75], s: 0.3 + 0.38 * Math.sin(PI * (i + 1) / 10) + 0.12 * (i > 5 ? 1 : 0), tilt: -0.5 }); }   // (the spine's ridge)
    for (const sg of [-1, 1]) { const v0 = sg > 0 ? 0.0 : 0.5, vb = sg > 0 ? -0.07 : 0.57;   // (each shoulder: a crown of ridges over the deltoid and trapezius)
      D.push({ t: [0.84, v0 + sg * -0.06], s: 0.62, tilt: 0.35, side: sg }, { t: [0.88, v0 + sg * -0.12], s: 0.5, tilt: 0.2, side: sg }, { t: [0.8, v0 + sg * -0.16], s: 0.44, tilt: 0.05, side: sg }, { t: [0.9, vb + sg * -0.02], s: 0.36, tilt: 0.45, side: sg });
      const k = sg > 0 ? 1 : 0; for (let i = 0; i < 4; i++) D.push({ a: [k, 0.66 + i * 0.075, sg > 0 ? 0.12 : 0.88], s: 0.3 + 0.06 * i, tilt: -0.75 });   // (the forearm's outer ridge)
      D.push({ a: [k, 0.47, sg > 0 ? 0.2 : 0.8], s: 0.42, tilt: -0.4 }); }   // (the elbow's spur)
    for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) D.push({ t: [0.74 + 0.04 * (i % 3), (sg > 0 ? 0.08 : 0.42) + sg * 0.02 * (i >> 1) - (sg > 0 ? 0 : 0) + 0.03 * hh(i, sg)], s: 0.15 + 0.07 * hh(i, 3 + sg), b: 1 });
    for (let i = 0; i < 5; i++) { const ph = 0.4 + i * 0.32, d = vnrm([-0.2 + 0.25 * Math.cos(i * 2.1), 0.35 * Math.sin(ph * 2.3), 0.92]); D.push({ h: d, s: 0.11 + 0.06 * hh(i, 9), b: 1 }); }
    for (const sg of [-1, 1]) for (let i = 0; i < 2; i++) D.push({ a: [sg > 0 ? 1 : 0, 0.15 + i * 0.07, sg > 0 ? 0.2 : 0.8], s: 0.13 + 0.04 * hh(i, sg), b: 1 });
    return D; })();

  /* ================= (R13 CT3) the weight in his movement: springs that lag and settle =================
     Per drawing (P.lagKey; the fight's own, the dormant picture's, the studio's), on a continuous clock (P.clk, else P.t): the head's
     centre followed by a soft spring (the face tendrils bend by the difference, more toward their tips: they trail every turn and
     strike and swing past when he stops), the wings' fold and raise and their root (the membranes lag and settle), the body's lean,
     pitch and rise (an underdamped spring: a blow carries through and settles back). A jump in the clock (a new drawing, a pause), a
     still frame or reduced motion snaps them to rest, so a single picture is the plain pose. */
  const LAG = new Map();
  function lagOf(P) { const key = (P.lagKey || (P.dormant != null ? 'dorm' : 'main')) + ':' + (P.form === 3 ? 3 : P.form === 2 ? 2 : 1); let L = LAG.get(key); if (!L) { L = { t: null, v: {}, dt: 0 }; LAG.set(key, L); if (LAG.size > 12) LAG.delete(LAG.keys().next().value); }
    const clk = P.clk != null ? P.clk : (P.t || 0), dt = L.t == null ? -1 : clk - L.t; L.t = clk; L.dt = (dt < 0 || dt > 0.25 || (typeof reduceMotion !== 'undefined' && reduceMotion)) ? -1 : dt; return L; }
  function lagReset() { LAG.clear(); }
  // (a second call on the same clock keeps the state only for the same target: the same frame drawn twice; another pose snaps)
  function sp1(L, k, tg, K, D) { let s = L.v[k]; if (!s || L.dt < 0 || (L.dt === 0 && Math.abs(s.tg - tg) > 1e-9)) { L.v[k] = { x: tg, v: 0, tg }; return tg; } s.tg = tg; const n = Math.ceil(L.dt / 0.008), h = L.dt / Math.max(1, n);
    for (let i = 0; i < n; i++) { s.v += (K * (tg - s.x) - D * s.v) * h; s.x += s.v * h; } return s.x; }
  function sp3(L, k, tg, K, D) { let s = L.v[k]; if (!s || L.dt < 0 || (L.dt === 0 && (Math.abs(s.tg[0] - tg[0]) + Math.abs(s.tg[1] - tg[1]) + Math.abs(s.tg[2] - tg[2])) > 1e-9)) { L.v[k] = { x: tg.slice(), v: [0, 0, 0], tg: tg.slice() }; return tg.slice(); }
    s.tg = tg.slice(); const n = Math.ceil(L.dt / 0.008), h = L.dt / Math.max(1, n);
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { s.v[a] += (K * (tg[a] - s.x[a]) - D * s.v[a]) * h; s.x[a] += s.v[a] * h; } return s.x.slice(); }
  const vclamp = (v, m) => { const l = vlen(v); return l > m ? vmul(v, m / l) : v; };

  /* ================= the rig: the pose in the body's frame ================= */
  // world (the pass's model frame, origin at the draw point) from the body's frame: w = O + G c
  function toW(R, c) { const G = R.G; return [R.O[0] + G.x[0] * c[0] + G.y[0] * c[1] + G.z[0] * c[2], R.O[1] + G.x[1] * c[0] + G.y[1] * c[1] + G.z[1] * c[2], R.O[2] + G.x[2] * c[0] + G.y[2] * c[1] + G.z[2] * c[2]]; }
  function toC(R, w) { const d = vsub(w, R.O), G = R.G, s = R.sc * R.sc; return [vdot(d, G.x) / s, vdot(d, G.y) / s, vdot(d, G.z) / s]; }
  function keys(u, K) { if (u <= K[0][0]) return K[0][1]; for (let i = 0; i < K.length - 1; i++) { const a = K[i], b = K[i + 1]; if (u <= b[0]) { const w = ease((u - a[0]) / Math.max(1e-6, b[0] - a[0])); return Array.isArray(a[1]) ? vlerp(a[1], b[1], w) : lerp(a[1], b[1], w); } } return K[K.length - 1][1]; }
  /* the arena (world tiles) and the draw origin; form 3's body placement */
  function placeOf(P) { const A = P.arena || { cx: P.x || 0, cy: (P.y || 0) + 12, r: 12 }, f = P.form === 3 ? 3 : 0;
    if (f === 3) { const sc = cl(A.r * 0.42, 2.4, 14) * (P.scale || 1); return { gx: A.cx, gy: A.cy, sc, O: [0, -(A.r + 1.0 * sc) / GY, -3.3 * sc], A, yaw: typeof P.viewYaw === 'number' ? P.viewYaw : 0, floor: 3.3 }; }
    const F = FORMS[P.form === 2 ? 2 : 1]; let sc = F.sc * (P.scale || 1); if (P.pose === 'transform' && P.form === 2) sc = lerp(FORMS[1].sc, FORMS[2].sc, ease(seg(P.u || 0, 0.25, 0.8))) * (P.scale || 1);
    let yw = (P.aim == null ? PI / 2 : P.aim) - PI / 2; yw = Math.atan2(Math.sin(yw), Math.cos(yw)); yw = cl(yw, -0.85, 0.85) * 0.85;
    if (typeof P.viewYaw === 'number') yw = P.viewYaw;   // (the studio's turntable: any yaw, e.g. PI / 2 his side)
    return { gx: P.x || 0, gy: P.y || 0, sc, O: [0, 0, 0], A, yaw: yw, floor: 0 }; }
  /* game (world tiles) to the body's frame (on the floor) */
  function gToC(R, x, y, z) { return toC(R, [x - R.gx, (y - R.gy) / GY, z || 0]); }
  function rig(P) {
    const t = P.t || 0, u = cl(P.u || 0), pose = P.pose || 'idle', F = formOf(P), pl = placeOf(P), ca = calm() ? 0.45 : 1, f3 = F.f === 3;
    const R = { t, u, pose, F, P, ca, sc: pl.sc, O: pl.O.slice(), gx: pl.gx, gy: pl.gy, A: pl.A, f3 };
    R.yaw = pl.yaw; const cy = Math.cos(R.yaw), sy = Math.sin(R.yaw); R.G = M3([cy * R.sc, sy * R.sc, 0], [-sy * R.sc, cy * R.sc, 0], [0, 0, R.sc]);
    R.floorC = pl.floor;   // (the platform's top in the body's frame)
    // (R13 CT3) the breath: slow and heavy (a long pull in, a quicker fall), lifting the shoulders, the chest, the head and the wings
    const LG = lagOf(P), bclk = P.clk != null ? P.clk : t, bph = bclk * 0.92, fl = R.floorC, h = F.hunch, br = (Math.sin(bph) + 0.28 * Math.sin(2 * bph - 0.7)) * ca * (P.dormant ? 0.6 : 1); R.LG = LG;
    /* ---- the stance ---- */
    let sp = [[0, -0.95, 2.15], [0, -0.92, 3.0 + 0.02 * br], [0, -0.45 + 0.4 * h, 3.85 - 0.1 * h + 0.09 * br], [0, 0.28 + 0.5 * h - 0.03 * br, 4.42 - 0.2 * h + 0.15 * br]];
    let lean = 0, twist = 0, rise = 0, pitch = 0.14 - 0.12 * h - 0.05 * br, hyaw = 0.12 * Math.sin(t * 0.37) * ca, roll = 0.05 * Math.sin(t * 0.29) * ca;
    const sh = F.shoulder, hx = 2.25 + 0.45 * (sh - 1);
    const H = [{ T: [-hx, 1.95, fl + 0.32], fd: [-0.12, 1, -0.35], up: [0, 0, 1], curl: 0.55, spread: 0.35, pole: [-1, -0.5, 0.15] }, { T: [hx, 1.95, fl + 0.32], fd: [0.12, 1, -0.35], up: [0, 0, 1], curl: 0.55, spread: 0.35, pole: [1, -0.5, 0.15] }];
    const Lg = [{ T: [-1.45, -0.5, 0.42], pole: [-0.6, 1, 0.1] }, { T: [1.45, -0.5, 0.42], pole: [0.6, 1, 0.1] }];
    const W = { fold: F.wing + 0.04 * Math.sin(t * 0.8) * ca + 0.03 * br, raise: F.raise + 0.04 * Math.sin(t * 0.8 + 1) * ca + 0.08 * br, flap: 0 };
    const TT = { mode: f3 ? 'drape' : 'hang', k: 0, rear: 0, splay: 0, targets: null, glow: 0, limp: 0 };
    const GL = { eye: 1, fiss: F.fiss * (0.75 + 0.25 * (P.glow || 0)) + (1 - (P.hp == null ? 1 : P.hp)) * 0.35 * (F.fiss > 0 ? 1 : 0.3), chest: 0, sword: 0 };
    let fx = 0, sword = null, wave = null, orb = null, sink = 0, slump = 0;
    if (f3) { H[0].T = null; H[1].T = null; }   // (gripping the platform's edges: below)
    const dorm = f3 ? 0 : cl(P.dormant || 0);
    if (dorm > 0 && R.A) { const A = R.A; for (const s of [0, 1]) { const sg = s ? 1 : -1, a = -PI / 2 + sg * 0.3, rim = gToC(R, A.cx + Math.cos(a) * A.r * 0.97, A.cy + Math.sin(a) * A.r * 0.97, 0), Hh = H[s], k = ease(dorm);
        Hh.T = vlerp(Hh.T, vadd(rim, [0, 0, 0.3]), k); Hh.fd = vnrm(vlerp(Hh.fd, [sg * 0.15, 1, -0.9], k)); Hh.curl = lerp(Hh.curl, 1.05, k); Hh.spread = lerp(Hh.spread, 0.15, k); }
      W.fold = lerp(W.fold, 0.15, dorm); W.raise -= 0.3 * dorm; GL.eye *= 1 - 0.55 * dorm; GL.fiss *= 1 - dorm; }
    /* ---- the poses ---- */
    const hit = HIT[pose] || 0.6, wind = seg(u, 0, hit), after = seg(u, hit, 1);
    if (pose === 'idle') { /* (breathing, swaying) */ }
    else if (pose === 'claw') { const k = 1, R1 = H[1];
      R1.T = keys(u, [[0, R1.T || [hx, 1.95, fl + 0.3]], [0.42, [1.7, 0.2, fl + 7.0]], [0.55, [1.9, 0.1, fl + 7.3]], [0.64, [0.8, 3.8, fl + 0.6]], [0.76, [0.5, 6.0, fl + 0.3]], [0.9, [1.6, 4.0, fl + 1.2]], [1, R1.T || [hx, 1.95, fl + 0.3]]]);
      R1.fd = keys(u, [[0, [0.1, 1, -0.3]], [0.45, [0.1, 0.3, 1]], [0.62, [0, 1, -0.9]], [0.78, [0, 1, -0.6]], [1, [0.1, 1, -0.3]]]); R1.up = keys(u, [[0, [0, 0, 1]], [0.45, [0, -1, 0.2]], [0.62, [0, 0.4, 1]], [1, [0, 0, 1]]]);
      R1.curl = keys(u, [[0, 0.55], [0.4, 0.75], [0.62, 0.35], [0.8, 0.6], [1, 0.55]]); R1.spread = keys(u, [[0, 0.35], [0.4, 1], [0.8, 1], [1, 0.35]]); R1.pole = [1, -0.6, 0.4];
      twist = keys(u, [[0, 0], [0.5, 0.32], [0.66, -0.28], [1, 0]]) * k; lean = keys(u, [[0, 0], [0.5, -0.22], [0.66, 0.32], [0.85, 0.2], [1, 0]]); pitch += keys(u, [[0, 0], [0.5, 0.3], [0.66, -0.2], [1, 0]]);
      GL.eye += 0.6 * sstep(0.2, 0.55, u) * (1 - after); W.fold += 0.15 * wind * (1 - after); }
    else if (pose === 'tentacles') { TT.mode = 'strike'; TT.rear = sstep(0, 0.4, u) * (1 - sstep(0.9, 1, u)); TT.glow = sstep(0.1, 0.55, u) * (1 - sstep(0.9, 1, u));
      TT.marks = Array.isArray(P.marks) && P.marks.length ? P.marks.slice(0, 4).map(m => gToC(R, m.x, m.y, 0)) : null;
      lean = 0.18 * wind * (1 - after) + 0.1 * after * (1 - seg(u, 0.85, 1)); pitch += 0.25 * sstep(0, 0.4, u) * (1 - sstep(0.55, 0.65, u)) - 0.15 * after * (1 - seg(u, 0.85, 1)); GL.eye += 0.6 * TT.glow; W.fold += 0.12 * wind * (1 - after); }
    else if (pose === 'tide') { for (const s of [0, 1]) { const sg = s ? 1 : -1, A = H[s];
        A.T = keys(u, [[0, A.T || [sg * hx, 1.95, fl + 0.3]], [0.2, [sg * 3.3, 2.4, fl + 0.5]], [0.55, [sg * 2.4, 1.2, fl + 6.4]], [0.68, [sg * 1.6, 4.2, fl + 3.2]], [0.85, [sg * 1.9, 3.4, fl + 1.2]], [1, A.T || [sg * hx, 1.95, fl + 0.3]]]);
        A.fd = keys(u, [[0, [sg * 0.1, 1, -0.3]], [0.2, [sg * 0.3, 1, -0.6]], [0.55, [sg * 0.2, 0.6, 1]], [0.68, [0, 1, 0.1]], [1, [sg * 0.1, 1, -0.3]]]); A.up = keys(u, [[0, [0, 0, 1]], [0.2, [0, 0.3, 1]], [0.55, [0, -1, 0]], [0.68, [0, 0, 1]], [1, [0, 0, 1]]]);
        A.curl = keys(u, [[0, 0.55], [0.2, 0.3], [0.55, 0.25], [0.7, 0.15], [1, 0.55]]); A.spread = 0.6 + 0.3 * wind; A.pole = [sg, -0.4, 0.6]; }
      lean = keys(u, [[0, 0], [0.2, 0.25], [0.55, -0.25], [0.7, 0.35], [1, 0]]); pitch += keys(u, [[0, 0], [0.55, 0.45], [0.7, -0.1], [1, 0]]); W.fold = Math.max(W.fold, lerp(W.fold, 1, wind * (1 - after))); W.raise += 0.3 * wind * (1 - after);
      const hw = ease(seg(u, 0.12, 0.58)), go = eout(seg(u, hit, 0.92)); wave = { h: (0.4 + 6.2 * hw) * (1 - 0.5 * go), y: 3.4 + 9 * go, w: 8.5 + 3 * hw + 4 * go, al: (sstep(0.08, 0.2, u)) * (1 - sstep(0.78, 0.95, u)), t };
      GL.eye += 0.5 * wind; }
    else if (pose === 'call') { for (const s of [0, 1]) { const sg = s ? 1 : -1, A = H[s];
        A.T = keys(u, [[0, A.T || [sg * hx, 1.95, fl + 0.3]], [0.3, [sg * 3.8, 1.2, fl + 4.6]], [0.58, [sg * 4.1, 0.8, fl + 5.4]], [0.68, [sg * 1.4, 3.4, fl + 0.5]], [0.85, [sg * 1.8, 3.0, fl + 0.4]], [1, A.T || [sg * hx, 1.95, fl + 0.3]]]);
        A.fd = keys(u, [[0, [sg * 0.1, 1, -0.3]], [0.3, [sg, 0.5, 0.3]], [0.58, [sg, 0.3, 0.6]], [0.68, [0, 1, -1]], [1, [sg * 0.1, 1, -0.3]]]); A.up = keys(u, [[0, [0, 0, 1]], [0.3, [0, -1, 0.3]], [0.66, [0, 0, 1]], [1, [0, 0, 1]]]);
        A.curl = keys(u, [[0, 0.55], [0.3, 0.2], [0.58, 0.15], [0.68, 0.6], [1, 0.55]]); A.spread = 0.5 + 0.5 * wind; A.pole = [sg, -0.3, -0.2]; }
      lean = keys(u, [[0, 0], [0.55, -0.32], [0.68, 0.38], [0.9, 0.2], [1, 0]]); pitch += keys(u, [[0, 0], [0.5, 0.55], [0.68, -0.2], [1, 0]]); W.fold = lerp(W.fold, 1, wind * (1 - after)); W.raise += 0.4 * wind * (1 - after);
      TT.splay = sstep(0.05, 0.45, u) * (1 - sstep(0.62, 0.75, u)); TT.glow = TT.splay; orb = { r: 0.15 + 0.75 * ease(seg(u, 0.05, hit)), al: sstep(0.03, 0.12, u) * (1 - sstep(hit, hit + 0.06, u)), burst: sstep(hit, hit + 0.12, u) * (1 - sstep(hit + 0.12, 0.95, u)) };
      GL.chest = 1.6 * wind * (1 - after) + 2 * orb.burst; GL.eye += wind; GL.fiss += 0.6 * wind * (1 - after); }
    else if (pose === 'cross') { for (const s of [0, 1]) { const sg = s ? 1 : -1, A = H[s];
        A.T = keys(u, [[0, A.T || [sg * hx, 1.95, fl + 0.3]], [0.35, [sg * 4.4, 0.6, fl + 4.2]], [0.6, [sg * 4.6, 0.5, fl + 4.4]], [0.85, [sg * 4.4, 0.7, fl + 4.0]], [1, A.T || [sg * hx, 1.95, fl + 0.3]]]);
        A.fd = keys(u, [[0, [sg * 0.1, 1, -0.3]], [0.35, [sg, 0.1, 0]], [0.85, [sg, 0.1, 0]], [1, [sg * 0.1, 1, -0.3]]]); A.up = keys(u, [[0, [0, 0, 1]], [0.35, [0, 0.2, 1]], [1, [0, 0, 1]]]);
        A.curl = keys(u, [[0, 0.55], [0.35, 0.15], [0.85, 0.2], [1, 0.55]]); A.spread = 0.9; A.pole = [0, -1, 0.2]; }
      lean = keys(u, [[0, 0], [0.4, -0.15], [0.62, 0.1], [1, 0]]); pitch += keys(u, [[0, 0], [0.45, -0.25], [0.62, -0.32], [0.9, -0.1], [1, 0]]); W.fold = lerp(W.fold, 1, wind * (1 - after)); W.raise += 0.2 * wind;
      GL.eye += 1.8 * wind * (1 - sstep(0.85, 1, u)); GL.chest = 1.8 * wind * (1 - sstep(0.85, 1, u)); GL.fiss += 0.5 * wind * (1 - after); TT.glow = 0.5 * wind; }
    else if (pose === 'mosaic') { for (const s of [0, 1]) { const sg = s ? 1 : -1, A = H[s];
        A.T = keys(u, [[0, A.T || [sg * hx, 1.95, fl + 0.3]], [0.4, [sg * 0.8, 2.2, fl + 8.6]], [0.56, [sg * 0.7, 2.0, fl + 9.0]], [0.64, [sg * 0.9, 3.4, fl + 0.4]], [0.85, [sg * 1.0, 3.3, fl + 0.35]], [1, A.T || [sg * hx, 1.95, fl + 0.3]]]);
        A.fd = keys(u, [[0, [sg * 0.1, 1, -0.3]], [0.4, [-sg * 0.3, 0.2, 1]], [0.64, [-sg * 0.2, 1, -0.6]], [1, [sg * 0.1, 1, -0.3]]]); A.up = keys(u, [[0, [0, 0, 1]], [0.4, [0, -1, 0]], [0.64, [0, 0, 1]], [1, [0, 0, 1]]]);
        A.curl = keys(u, [[0, 0.55], [0.35, 1], [0.85, 1], [1, 0.55]]); A.spread = 0.1; A.pole = [sg, -0.6, 0.3]; }
      lean = keys(u, [[0, 0], [0.5, -0.3], [0.64, 0.45], [0.86, 0.35], [1, 0]]); pitch += keys(u, [[0, 0], [0.5, 0.45], [0.64, -0.35], [1, 0]]); rise = keys(u, [[0, 0], [0.5, 0.5], [0.64, -0.6], [0.86, -0.4], [1, 0]]);
      GL.fiss += 1.2 * sstep(hit, hit + 0.04, u) * (1 - sstep(0.75, 1, u)) + 0.4 * wind; GL.eye += 0.8 * wind; W.fold = lerp(W.fold, 1, 0.5 * wind * (1 - after)); }
    else if (pose === 'doom' || pose === 'endtime') { const k = ease(seg(u, 0, 0.12)) || (u > 0 ? 1 : 0), pul = Math.sin(t * 2.3) * ca, et = pose === 'endtime';
      for (const s of [0, 1]) { const sg = s ? 1 : -1, A = H[s]; if (!(f3 && et)) { A.T = vlerp(A.T || [sg * hx, 1.95, fl + 0.3], [sg * 2.8, 0.7 + 0.2 * pul, fl + 7.0 + 0.2 * pul], k); A.fd = vlerp([sg * 0.1, 1, -0.3], [sg * 0.4, 0.3, 1], k); A.up = vlerp([0, 0, 1], [0, -1, 0.2], k); A.curl = lerp(0.55, 0.35, k); A.spread = lerp(0.35, 1, k); A.pole = [sg, -0.2, 0.2]; } else { A.curl = 0.95; } }
      lean = -0.3 * k; pitch += (et ? 0.2 : 0.5) * k; rise = (et ? 0.8 : 0.6) * k; W.fold = lerp(W.fold, 1, k); W.raise += 0.45 * k; GL.eye += (et ? 2.2 : 1.4) * k + 0.3 * pul * k; GL.fiss += (et ? 1.4 : 0.8) * k; TT.splay = 0.5 * k; TT.glow = 0.6 * k; }
    else if (pose === 'stagger') { const k = ease(seg(u, 0, 0.08)) * (1 - ease(seg(u, 0.92, 1))), sw = Math.sin(t * 1.7) * 0.06 * ca;
      for (const s of [0, 1]) { const sg = s ? 1 : -1, A = H[s]; if (!f3) { A.T = vlerp(A.T, [sg * (hx + 0.6), 2.4, fl + 0.3], k); A.curl = lerp(0.55, 0.2, k); A.spread = lerp(0.35, 0.8, k); } }
      lean = 0.42 * k + sw; pitch -= 0.55 * k; rise = -0.9 * k; roll += 0.18 * k * Math.sin(t * 0.9); W.fold = lerp(W.fold, 0.15, k); W.raise -= 0.5 * k; TT.limp = k; GL.eye *= 1 - 0.65 * k * (0.7 + 0.3 * Math.sin(t * 9)); slump = k; }
    else if (pose === 'transform') { const cv = sstep(0, 0.12, u) * (1 - sstep(0.3, 0.45, u)), sh2 = Math.sin(t * 31) * 0.05 * cv * ca, up2 = ease(seg(u, 0.3, 0.65)) * (1 - ease(seg(u, 0.72, 1)));
      lean = 0.35 * cv - 0.35 * up2 + sh2; rise = -0.8 * cv + 0.7 * up2; pitch += -0.5 * cv + 0.6 * up2; twist = sh2 * 2;
      for (const s of [0, 1]) { const sg = s ? 1 : -1, A = H[s]; if (!f3 || u < 0.72) { const base = A.T || [sg * hx, 1.95, fl + 0.3]; A.T = vlerp(vlerp(base, [sg * (hx - 0.4), 2.2, fl + 0.3], cv), [sg * 3.9, 0.8, fl + 5.2], up2); A.fd = vlerp([sg * 0.1, 1, -0.3], [sg, 0.3, 0.5], up2); A.spread = lerp(0.35, 1, up2 + cv); A.curl = lerp(0.55, 0.85, cv); A.pole = [sg, -0.3, 0.2]; } }
      W.fold = lerp(lerp(W.fold, 0.1, cv), 1, up2); W.raise += 0.5 * up2; GL.fiss = Math.max(GL.fiss, 0.4 + 1.6 * sstep(0.08, 0.5, u) * (1 - 0.5 * sstep(0.8, 1, u))); GL.eye += 1.2 * sstep(0.1, 0.5, u); TT.splay = up2 * 0.8; TT.glow = up2;
      if (f3) { sink = 1 - ease(seg(u, 0, 0.7)); } }
    else if (pose === 'false' || (pose === 'die' && !f3)) { const dn = ease(seg(u, 0.15, 0.6)), bk = sstep(0, 0.15, u) * (1 - dn);
      lean = -0.3 * bk + 0.95 * dn; rise = -2.3 * dn; pitch += 0.3 * bk - 0.6 * dn;
      for (const s of [0, 1]) { const sg = s ? 1 : -1, A = H[s]; if (!f3) { A.T = vlerp(A.T, [sg * (hx + 1.3), 3.0 + 0.5 * dn, fl + 0.25], dn); A.fd = vlerp([sg * 0.1, 1, -0.3], [sg * 0.7, 0.6, -0.3], dn); A.curl = lerp(0.55, 0.15, dn); A.spread = 0.8; A.pole = [sg, 0.2, 1]; } }
      Lg[0].T = vlerp(Lg[0].T, [-1.6, -0.2, 0.3], dn); Lg[1].T = vlerp(Lg[1].T, [1.6, -0.2, 0.3], dn);
      W.fold = lerp(W.fold, 0.05, dn); W.raise -= 0.9 * dn; TT.limp = dn; GL.eye *= 1 - 0.92 * dn; GL.fiss *= 1 - 0.85 * dn;
      if (pose === 'die') { fx = sstep(0.4, 1, u); GL.eye *= 1 - sstep(0.4, 0.6, u); } }
    else if (pose === 'die') { sink = ease(seg(u, 0.15, 1)) * 1.25; fx = sstep(0.3, 1, u); GL.eye *= 1 - sstep(0.2, 0.55, u); GL.fiss *= 1 - sstep(0.2, 0.7, u); pitch += 0.4 * sstep(0, 0.3, u); W.raise -= 0.8 * sstep(0.2, 1, u); W.fold = lerp(W.fold, 0.2, sstep(0.3, 1, u)); TT.limp = sstep(0, 0.6, u); }
    else if (pose === 'sword') { const R1 = H[1], g = sstep(0.02, 0.25, u), dt2 = P.swordAt ? gToC(R, P.swordAt.x, P.swordAt.y, 1.4) : [0.6, 7.2, fl + 1.4 / R.sc];
      R1.T = keys(u, [[0, R1.T || [hx, 1.95, fl + 0.3]], [0.22, [3.0, 1.6, fl + 2.6]], [0.5, [1.3, 0.3, fl + 7.3]], [0.56, [1.4, 0.2, fl + 7.4]], [0.7, [1.0, 3.3, fl + 2.6]], [1, [1.0, 3.4, fl + 2.4]]]);
      R1.fd = keys(u, [[0, [0.1, 1, -0.3]], [0.22, [0, 1, 0]], [0.5, [0, 1, 0.2]], [0.7, [-0.4, 1, 0]], [1, [-0.4, 1, 0]]]); R1.up = keys(u, [[0, [0, 0, 1]], [0.22, [1, 0, 0]], [0.5, [1, 0, 0.2]], [0.7, [0.7, 0, 0.7]], [1, [0.7, 0, 0.7]]]); R1.curl = 1; R1.spread = 0.05; R1.pole = [1, -0.6, 0.2];
      const up = [-0.15, -0.45, 1], dn = vnrm(vsub(dt2, R1.T)); let dir = keys(u, [[0, [0.4, 0.5, -0.75]], [0.22, [0.4, 0.5, -0.75]], [0.5, up], [0.56, up], [0.7, dn], [1, dn]]); dir = vnrm(dir);
      const trem = u > 0.7 ? 0.02 * Math.sin(t * 37) * ca : 0; sword = { grow: g, dir: vnrm(vadd(dir, [trem, 0, trem])), glow: 0.6 + 1.2 * sstep(0.25, 0.5, u) + 0.8 * sstep(0.66, 0.72, u), clashAt: dt2 };
      twist = keys(u, [[0, 0], [0.5, 0.3], [0.7, -0.22], [1, -0.18]]); lean = keys(u, [[0, 0], [0.5, -0.25], [0.7, 0.35], [1, 0.32]]); pitch += keys(u, [[0, 0], [0.5, 0.35], [0.7, -0.1], [1, -0.1]]);
      W.fold = lerp(W.fold, 1, sstep(0.25, 0.5, u)); W.raise += 0.3 * sstep(0.25, 0.5, u); GL.eye += 1.0 * sstep(0.2, 0.5, u); }
    /* ---- (R13 CT3) the follow-through: after a strike lands the body drops into it and rebounds, the wings flare (the springs below
       carry it on and let it settle) ---- */
    { const hj = { claw: 1, tentacles: 0.7, tide: 0.9, call: 0.8, cross: 0.5, mosaic: 1.2, sword: 0.9 }[pose]; if (hj && u > hit) { const e = u - hit, j = Math.exp(-e * 12) * Math.cos(e * 34) * hj;
        rise -= 0.32 * j; pitch -= 0.12 * j; lean += 0.1 * j; W.raise += 0.22 * Math.abs(j); W.fold += 0.08 * Math.abs(j); GL.eye += 0.3 * Math.abs(j); } }
    /* ---- form 3: his hands grip the platform's east and west edges (unless a pose took one) ---- */
    if (f3) { const r = R.A.r, ex = [[-r * 1.04, 0.02 * r], [r * 1.04, 0.02 * r]];
      for (const s of [0, 1]) { const A = H[s], sg = s ? 1 : -1, gp = gToC(R, R.A.cx + ex[s][0], R.A.cy + ex[s][1], 0), lift = sink > 0 ? sink : 0;
        const grip = vadd(gp, [0, 0, 0.25 - lift * 3.5]);
        if (!A.T) { A.T = grip; A.fd = [-sg * 0.75, 0.55, -0.35]; A.up = [0, 0, 1]; A.curl = Math.max(A.curl || 0, 0.7); A.spread = 0.7; A.pole = [sg, -0.2, 1.0]; }
        else if (pose === 'transform') { const k = sstep(0.62, 0.8, u); A.T = vlerp(A.T, grip, k); A.fd = vlerp(A.fd, [-sg * 0.75, 0.55, -0.35], k); A.up = vlerp(A.up, [0, 0, 1], k); A.curl = lerp(A.curl, 0.7, k); A.pole = vlerp(A.pole, [sg, -0.2, 1], k); } } }
    pitch += f3 ? 0.72 : 0.2 - 0.35 * dorm;
    /* ---- the spine: leant forward (lean > 0) about the pelvis, risen / slumped, twisted ---- */
    { const l0 = lean; if (!dorm) { lean = sp1(LG, 'lean', lean, 120, 14); pitch = sp1(LG, 'pitch', pitch, 110, 13); rise = sp1(LG, 'rise', rise, 100, 12.5); twist = sp1(LG, 'twist', twist, 110, 13); } R.bodyLag = Math.abs(lean - l0); }
    { const f0 = W.fold, r0 = W.raise; W.fold = sp1(LG, 'wf', W.fold, 42, 8); W.raise = sp1(LG, 'wr', W.raise, 38, 7.5); R.wingLag = Math.abs(W.fold - f0) + Math.abs(W.raise - r0); }
    const p0 = sp[0]; const rl = rotAxis([1, 0, 0], -lean); sp = sp.map((p, i) => i ? vadd(p0, mv(rl, vsub(p, p0))) : p);
    const dz = rise + (sink ? -sink * 4.2 : 0) - slump * 0.3; sp = sp.map(p => [p[0], p[1], p[2] + dz]);
    R.sp = sp; R.twist = twist; R.lean = lean; R.breath = br; R.legs = Lg; R.hands = H; R.wing = W; R.tt = TT; R.gl = GL; R.fx = fx; R.sword = sword; R.wave = wave; R.orb = orb; R.sink = sink;
    R.pitch = pitch; R.hyaw = hyaw; R.roll = roll;
    torsoRig(R); headRig(R);
    // (R13 CT3) the lag: the tendrils bend by how far a soft spring on the head's centre trails it; the wings by their root's
    { const hc = R.head.c, hL = sp3(LG, 'hc', hc, 55, 9); R.tlag = vclamp(vsub(hL, hc), 1.0);
      const wr = R.tor.pts[Math.round(0.76 * (R.tor.n - 1))], wL = sp3(LG, 'wroot', wr, 50, 9); R.wlag = vclamp(vsub(wL, wr), 0.8); }
    armsRig(R); legsRig(R); wingsRig(R); tentsRig(R);
    return R; }
  /* ---- the torso's spine rows and frames (the grid's, the anchors') ---- */
  function torsoRig(R) { const n = (MESH ? MESH.torso.gu : 34) + 1, sp = R.sp; const raw = []; for (let k = 0; k <= 48; k++) raw.push(bez3(sp[0], sp[1], sp[2], sp[3], k / 48));
    const pts = resample(raw, n); const T = [], X = [], Fv = [];
    for (let j = 0; j < n; j++) { const t = vnrm(vsub(pts[Math.min(n - 1, j + 1)], pts[Math.max(0, j - 1)])), tw = R.twist * sstep(0.2, 0.95, j / (n - 1)); let x = [Math.cos(tw), Math.sin(tw), 0]; x = vnrm(vsub(x, vmul(t, vdot(x, t)))); T.push(t); X.push(x); Fv.push(vcross(t, x)); }
    R.tor = { pts, T, X, F: Fv, n }; }
  /* a row's radii: across, the front, the back */
  function torsoRows(R, u) { const F = R.F, sh = lerp(1, F.shoulder, sstep(0.45, 0.78, u)), bre = 1 + 0.05 * R.breath * gau(u, 0.6, 0.2);
    return [knot(TRX, u) * sh * bre, knot(TRF, u) * bre * (1 + 0.1 * (sh - 1)), knot(TRB, u) * (1 + 0.25 * (sh - 1) * sstep(0.6, 0.85, u))]; }
  function torsoRad(R, u, v) { const F = R.F, sh = lerp(1, F.shoulder, sstep(0.45, 0.78, u)), bre = 1 + 0.05 * R.breath * gau(u, 0.6, 0.2);
    const a = v * TAU, c = Math.cos(a), s = Math.sin(a), rx = knot(TRX, u) * sh * bre, rf = knot(TRF, u) * bre * (1 + 0.1 * (sh - 1)), rb = knot(TRB, u) * (1 + 0.25 * (sh - 1) * sstep(0.6, 0.85, u));
    return [rx * Math.sign(c) * Math.pow(Math.abs(c), 0.85), (s > 0 ? rf : rb) * Math.sign(s) * Math.pow(Math.abs(s), 0.85)]; }
  function torsoPt(R, u, v, mod) { const T = R.tor, f = cl(u) * (T.n - 1), j = Math.min(T.n - 2, Math.floor(f)), w = f - j, p = vlerp(T.pts[j], T.pts[j + 1], w), X = vlerp(T.X[j], T.X[j + 1], w), Fv = vlerp(T.F[j], T.F[j + 1], w);
    const [a, b] = torsoRad(R, u, v), k = mod == null ? torsoMod(u, v).k : mod; return vadd(p, vadd(vmul(X, a * k), vmul(Fv, b * k))); }
  function torsoN(R, u, v) { const e = 0.01, p = torsoPt(R, u, v), a = torsoPt(R, u + e, v), b = torsoPt(R, u, v + e); let n = vnrm(vcross(vsub(b, p), vsub(a, p))); const c = R.tor.pts[Math.round(cl(u) * (R.tor.n - 1))]; if (vdot(n, vsub(p, c)) < 0) n = vmul(n, -1); return n; }
  /* ---- the head: on the neck, pitched, turned, rolled ---- */
  function headRig(R) { const T = R.tor, top = T.pts[T.n - 1], tN = T.T[T.n - 1], fw0 = T.F[T.n - 1];
    let fwd = vnrm(vadd(vmul(fw0, 0.75), vmul(tN, 0.25))); const side = vnrm(vcross([0, 0, 1], fwd)); let up = vnrm(vcross(fwd, side));
    const Rp = rotAxis(side, -R.pitch); fwd = mv(Rp, fwd); up = mv(Rp, up); const Ry = rotAxis([0, 0, 1], R.hyaw + R.twist * 0.6); fwd = mv(Ry, fwd); up = mv(Ry, up); const Rr = rotAxis(fwd, R.roll); up = mv(Rr, up);
    const left = vcross(up, fwd), hs = HEADS; const c = vadd(vadd(top, vmul(fwd, 0.62)), vmul(up, 0.26)); R.head = { c, F: M3(vmul(fwd, hs), vmul(left, hs), vmul(up, hs)), fwd, up, left }; }
  const hpt = (R, p) => vadd(R.head.c, mv(R.head.F, p));
  /* ---- the arms: shoulder -> elbow -> wrist (IK), the hands' frames and fingers ---- */
  function armsRig(R) { const F = R.F, la = F.armL, Lu = 2.0 * la, Lf = 2.25 * la; R.arms = [];
    for (let s = 0; s < 2; s++) { const sg = s ? 1 : -1, A = R.hands[s], S = torsoPt(R, 0.79, s ? 0.02 : 0.48, 0.82); const S2 = vadd(S, vmul(R.tor.X[Math.round(0.79 * (R.tor.n - 1))], -sg * 0.1));
      const k = ik(S2, A.T, Lu, Lf, A.pole), E = k.J, Wr = k.T;
      // the hand's frame: fingers along fd, the back of the hand toward up, the thumb inward
      const fd = vnrm(A.fd), bk = vnrm(vsub(A.up, vmul(fd, vdot(A.up, fd)))), th = vmul(vcross(bk, fd), sg), Hs = 0.95 * F.fore * (R.f3 ? 1.2 : 1);
      const Hf = M3(vmul(fd, Hs), vmul(th, Hs), vmul(bk, Hs)), W0 = vsub(Wr, vmul(fd, 0.05 * Hs));
      R.arms.push({ S: S2, E, W: W0, Hf, fd, bk, th, curl: A.curl, spread: A.spread, Hs, sg }); } }
  function legsRig(R) { R.legsR = []; if (R.f3) return; const sp = R.sp;
    for (let s = 0; s < 2; s++) { const sg = s ? 1 : -1, Hp = vadd(sp[0], [sg * 0.72, 0.05, 0.1]), L = R.legs[s], k = ik(Hp, [L.T[0], L.T[1], L.T[2] + R.floorC], 1.55, 1.6, L.pole); R.legsR.push({ H: Hp, K: k.J, A: k.T, sg }); } }
  /* ---- the wings: the root on his back, the elbow, the wrist, four fingers; folded .. spread, raised ---- */
  function wingsRig(R) { const F = R.F, Wn = R.wing, f = cl(Wn.fold, 0, 1.1), rs = Wn.raise, sp = F.span, t = R.t, fl = Math.sin(t * 1.3) * 0.05 * R.ca; R.wingsR = [];
    const n0 = Math.round(0.76 * (R.tor.n - 1)), Xs = R.tor.X[n0], back = vmul(R.tor.F[n0], -1);
    for (let s = 0; s < 2; s++) { const sg = s ? 1 : -1, root = vadd(torsoPt(R, 0.76, sg > 0 ? 0.81 : 0.69, 1), [0, -0.05, 0.05]);
      // the wing's plane: out to his side and up-and-back (raised by rs, beating a little), cupped toward the viewer at its edges
      const ey = vnrm(vadd(vmul(back, 0.6 - 0.3 * cl(rs, -1, 1.2) + fl), [0, 0, 0.8 + 0.25 * rs])), ex = vnrm(vadd(vmul(Xs, sg), vmul(back, 0.22 - 0.1 * f))), nzF = vmul(vnrm(vcross(ey, ex)), sg);
      const at2 = (a, b) => vadd(root, vadd(vadd(vmul(ex, a * sp), vmul(ey, b * sp)), vmul(nzF, 0.035 * a * a * sp)));
      const dr = Math.min(0, rs) * 1.3, E2 = [lerp(0.9, 1.5, f), lerp(1.3, 1.0, f) + dr * 0.5], W2 = [lerp(1.1, 3.0, f), lerp(2.9, 2.3, f) + dr], E = at2(E2[0], E2[1]), Wr = at2(W2[0], W2[1]);
      const angS = [48, 12, -25, -62], angF = [-95, -103, -111, -119], Ls = [3.0, 3.3, 3.0, 2.6].map(l => l * (0.8 + 0.2 * f));
      const tips = [], dirs = []; for (let i = 0; i < 4; i++) { const a = (lerp(angF[i], angS[i], f) + 2.5 * Math.sin(t * 1.1 + i) * R.ca) * PI / 180, tp = at2(W2[0] + Math.cos(a) * Ls[i], W2[1] + Math.sin(a) * Ls[i]); tips.push(tp); dirs.push(vnrm(vsub(tp, Wr))); }
      const att = torsoPt(R, 0.22, sg > 0 ? 0.8 : 0.7, 1);
      let E3 = E, W3 = Wr; if (R.wlag) { const D = R.wlag; E3 = vadd(E, vmul(D, 0.35 * sp)); W3 = vadd(Wr, vmul(D, 0.7 * sp)); for (let i = 0; i < 4; i++) { tips[i] = vadd(tips[i], vmul(D, (1.0 + 0.12 * i) * sp)); dirs[i] = vnrm(vsub(tips[i], W3)); } }
      R.wingsR.push({ root, E: E3, W: W3, tips, dirs, att, nrm: nzF, sg, f, sp }); } }
  /* ---- the face tentacles: their spines (rows) ---- */
  function tentsRig(R) { const F = R.F, TT = R.tt, t = R.t, n = (MESH ? MESH.tents.gu : 24) + 1, fl = R.floorC, out = [], ca = R.ca;
    const floorAt = p => { if (!R.f3) return fl; const w = toW(R, p), gx = w[0], gy = w[1] * GY, r = R.A.r; return (gx * gx + gy * gy < r * r * 0.995 * 0.995) ? fl : -1e9; };
    for (let i = 0; i < NTT; i++) { const D = TENTS[i], great = !!D[4], rt = HEAD.roots[i]; if (!rt) { out.push(null); continue; }
      const root = hpt(R, rt.p), d0 = vnrm(mv(R.head.F, vnrm([0.7, D[0] * 0.5, -0.75 + D[1] * 0.3]))), L = D[2] * F.tentL, r0 = D[3] * F.tentR * 1.35;
      const sd = vnrm(mv(R.head.F, [0, D[0] >= 0 ? 1 : -1, 0])), fw = R.head.fwd, ph = t * (0.9 + 0.11 * i) + i * 1.9, amp = ca * (1 - TT.limp * 0.7);
      // rest: a chain from the root, hanging under its weight, its tip curling up and out; on the floor it lies along it
      const m = 24, raw = [root]; let p = root, d = d0; const curlAx = vnrm(vadd(vmul(sd, 1), vmul(fw, 0.0))), dl = L / m;
      const drape = TT.mode === 'drape', gk = drape ? 0.16 : 0.11;
      for (let k = 1; k <= m; k++) { const u = k / m; const wav = Math.sin(ph - u * 5) * 0.09 * amp + Math.sin(ph * 1.7 - u * 9) * 0.05 * amp;
        d = vnrm(vadd(d, [0, 0, -gk * (1 - u) * (1 - TT.limp * 0.3)])); if (drape) d = vnrm(vadd(d, vmul(fw, 0.06 * (1 - u))));
        const cu = (great ? 0.7 : 1.1) * sstep(0.5, 1, u) * (1 - TT.limp * 0.6) + wav; const cax = vcross(d, [0, 0, 1]); d = vnrm(mv(rotAxis(vlen(cax) < 1e-4 ? sd : cax, cu * 0.24), d));
        d = vnrm(vadd(d, vmul(sd, 0.05 * Math.sin(ph * 0.7 + u * 3) * amp + (D[0]) * 0.03)));
        p = vadd(p, vmul(d, dl)); const fz = floorAt(p) + r0 * (1 - 0.8 * u) * 0.9; if (p[2] < fz) { p = [p[0], p[1], fz]; if (d[2] < 0) d = vnrm([d[0], d[1], 0.02]); const lat = vnrm(vcross([0, 0, 1], d)); d = vnrm(vadd(d, vmul(lat, 0.32 * Math.sin(u * 9 + ph * 0.8 + i) * (0.5 + 0.5 * amp)))); }
        raw.push(p); }
      let pts = resample(raw, n);
      // acts: rearing (cobra-like, over the head), splayed (a halo round the face), striking a mark
      const gi = GREAT.indexOf(i);
      if (TT.rear > 0 && great) { const k = TT.rear, top = vadd(vadd(root, vmul(fw, -0.6 + 0.5 * gi)), [0, 0, 3.2 + 0.6 * (gi % 2)]), sdx = vmul(sd, 1.2 + 0.4 * (gi >> 1)), tip = vadd(vadd(top, sdx), vadd(vmul(fw, 1.4), [0, 0, 0.4 * Math.sin(t * 6 + gi)]));
        const q = []; for (let j = 0; j < n; j++) { const u = j / (n - 1); q.push(bez3(root, vadd(root, vadd(vmul(fw, 0.8), [0, 0, 1.2])), vadd(top, sdx), tip, u)); } pts = pts.map((p, j) => vlerp(p, q[j], k)); }
      if (TT.splay > 0) { const k = TT.splay * (great ? 0.8 : 1), a = Math.atan2(D[1] + 0.2, D[0]) , rad = vadd(vmul(sd, Math.abs(Math.cos(a)) * 1.6), [0, 0, Math.sin(a) * 1.4]), tip = vadd(vadd(root, vmul(rad, L * 0.55)), vmul(fw, L * 0.35)), mid = vadd(vadd(root, vmul(rad, L * 0.3)), vmul(fw, L * 0.3));
        const q = []; for (let j = 0; j < n; j++) { const u = j / (n - 1), w = Math.sin(u * 7 - t * 5 + i) * 0.12 * u * ca; q.push(vadd(bez3(root, vadd(root, vmul(fw, 0.4)), mid, tip, u), vmul(rad, w))); } pts = pts.map((p, j) => vlerp(p, q[j], k)); }
      let sk = 0; if (TT.mode === 'strike' && great) { const u = R.u, tStart = HIT.tentacles + gi * 0.07, k = sstep(tStart - 0.04, tStart + 0.03, u) * (1 - sstep(tStart + 0.14, tStart + 0.24, u));
        if (k > 0) { const marks = TT.marks, dflt = [[-2.6, 6.2], [2.8, 6.6], [-0.9, 8.6], [1.1, 9.4]][gi], tg = marks && marks[gi % marks.length] ? marks[gi % marks.length] : [dflt[0], dflt[1], 0], Q = [tg[0], tg[1], floorAt([tg[0], tg[1], 0]) > -1e8 ? fl + 0.2 : fl];
          const hi = vadd(vlerp(root, Q, 0.5), [0, 0, 2.4]); const q = []; for (let j = 0; j < n; j++) q.push(bez3(root, vadd(root, vadd(vmul(fw, 1.0), [0, 0, 1.0])), hi, Q, j / (n - 1)));
          const lay = []; for (let j = 0; j < n; j++) { const u2 = j / (n - 1), p2 = q[j]; lay.push(u2 > 0.7 ? [p2[0], p2[1], Math.max(Q[2], lerp(p2[2], Q[2], sstep(0.7, 1, u2)))] : p2); }
          pts = pts.map((p, j) => vlerp(p, lay[j], k)); sk = k; } }
      if (TT.rear > 0 || TT.splay > 0 || sk > 0) pts = resample(pts, n);
      if (R.tlag) { const wk = (1 - sk) * (great ? 1 - 0.6 * TT.rear : 1) * (TT.mode === 'drape' ? 0.5 : 1) * (1 + 0.25 * (D[2] - 3) / 3); if (wk > 0.01 && vlen(R.tlag) > 1e-4) pts = pts.map((p, j) => { const u = j / (n - 1), w = Math.pow(u, 1.4) * wk, q = vadd(p, vmul(R.tlag, w)), fz = floorAt(q); return fz > -1e8 && q[2] < fz + 0.06 ? [q[0], q[1], fz + 0.06] : q; }); }
      // (R13 CT3b) the root sunk into the head: the first TU0 of the tube runs out from inside the skull along the face's normal, so
      // the tube's end is hidden and a fleshy flare rises out of the skin; the shader fades the head's scales onto that stretch
      { const rin = hpt(R, vmul(rt.p, 0.74)), q = [], m1 = n - 1;
        for (let j = 0; j < n; j++) { const u = j / m1; if (u <= TU0) { q.push(vlerp(rin, root, u / TU0)); continue; }
          const s = (u - TU0) / (1 - TU0) * m1, a = Math.min(m1 - 1, Math.floor(s)); q.push(vlerp(pts[a], pts[a + 1], s - a)); }
        pts = q; }
      const Fr = framesOf(pts, vadd(vmul(fw, 1), [0, 0, 0.2]));
      const rad = []; for (let j = 0; j < n; j++) { const u = j / (n - 1), w = Math.max(0, (u - TU0) / (1 - TU0));
        rad.push(r0 * Math.max(0.06, 1 - 0.85 * w) * (1 + 0.62 * gau(w, 0, 0.09) + (u < TU0 ? 0.62 : 0)) * (1 + 0.04 * Math.sin(w * 30 - t * 3) * sstep(0.06, 0.2, w))); }
      out.push({ pts, T: Fr.T, N: Fr.N, B: Fr.B, rad, flat: 0.12, great, strike: sk, root }); }
    R.tentsR = out; }

  /* ================= the frame's items ================= */
  /* the limb tubes: muscles along an arm (s 0 shoulder .. 1 wrist; the elbow at se) or a leg */
  function limbSpine(pts0, n, N0) { return through(pts0, n, N0, 18); }
  function armProf(F, se) { return (u) => { const sh = F.shoulder, fo = F.fore; if (u < se) { const w = u / se; return lerp(0.72 * sh, 0.5 * sh, sstep(0.05, 0.4, w)) * (1 + 0.12 * gau(w, 0.08, 0.1) * sh) * (1 + 0.08 * gau(w, 0.55, 0.18)) - 0.06 * sstep(0.75, 1, w); }
    const w = (u - se) / (1 - se); return lerp(0.44 * fo, 0.66 * fo, sstep(0, 0.22, w)) * lerp(1, 0.56, sstep(0.3, 1, w)) * (1 + 0.05 * Math.sin(w * 18) * (1 - w)); }; }
  function items(P) {
    const R = rig(P), ME = MESH, list = [], occ = [], fl = (P.hit || 0) > 0 ? cl(P.hit) : 0, fx = R.fx, F = R.F, Gm = R.G, O = R.O;
    const fade = R.f3 && R.A ? R.A.r : 0;
    const dk = F.f === 3 ? 4 : F.sc > 2.2 ? 1 : 0, I = (part, mesh, Rm, o, ex) => { const itm = Object.assign({ part, mesh, R: Rm, o, s: 1, al: 1, glow: 0, glow2: fl * 0.8, spill: 0, kind: 0, fx, wear: 0.5 }, ex || {}); itm.wear += dk; list.push(itm); return itm; };
    const fissK = (F.fissK != null ? F.fissK : 1) * R.gl.fiss;
    /* ---- the torso ---- */
    { const M = ME.torso, T = R.tor, mod = M.mod, nv = M.gvv; liveBegin(M);
      if (!M.cs) { M.cs = new Float32Array(nv + 1); M.sn = new Float32Array(nv + 1); for (let i = 0; i <= nv; i++) { const a = i / nv * TAU, c = Math.cos(a), sn = Math.sin(a); M.cs[i] = Math.sign(c) * Math.pow(Math.abs(c), 0.85); M.sn[i] = Math.sign(sn) * Math.pow(Math.abs(sn), 0.85); } }
      let rw = -1, rx = 0, rf = 0, rb = 0, P0 = null, X = null, Fv = null;
      sheetSet(M, 0, (u, v, o, j, i) => { if (j !== rw) { rw = j; const r = torsoRows(R, u); rx = r[0]; rf = r[1]; rb = r[2]; P0 = T.pts[j]; X = T.X[j]; Fv = T.F[j]; }
        const k = mod[j][i], a = rx * M.cs[i] * k, sn = M.sn[i], b = (sn > 0 ? rf : rb) * sn * k; o[0] = P0[0] + X[0] * a + Fv[0] * b; o[1] = P0[1] + X[1] * a + Fv[1] * b; o[2] = P0[2] + X[2] * a + Fv[2] * b; }, T.pts, true); liveEnd(M);
      I('torso', M, Gm, O, { kind: fissK, glow: R.gl.chest, wear: 0.31 }); }
    /* ---- the limbs ---- */
    { const M = ME.limbs, n = M.gu + 1; liveBegin(M); R.limbS = [];
      for (let s = 0; s < 2; s++) { const A = R.arms[s], se = 2.0 / 4.25, S = limbSpine([A.S, A.E, A.W], n, vadd(A.bk, [0, 0, 0.3])), prof = armProf(F, se);
        S.rad = S.pts.map((p, j) => prof(j / (n - 1))); S.sh = (u, v) => 1 + (u > se ? 0.08 * Math.cos((v - 0.15) * TAU) * gau(u, se + 0.2, 0.15) : 0.06 * Math.cos(v * TAU) * gau(u, se * 0.55, 0.15)); tubeSet(M, s, S); R.limbS.push(S); }
      for (let s = 0; s < 2; s++) { const L = R.legsR[s]; if (!L) { sheetHide(M, 2 + s, R.sp[0]); continue; } const S = limbSpine([L.H, L.K, L.A], n, [0, 1, 0]);
        S.rad = S.pts.map((p, j) => { const u = j / (n - 1); return u < 0.49 ? lerp(0.62, 0.42, sstep(0.1, 0.49, u)) * (1 + 0.1 * gau(u, 0.2, 0.12)) : lerp(0.42, 0.3, sstep(0.55, 1, u)) * (1 + 0.15 * gau(u, 0.62, 0.1)); }); tubeSet(M, 2 + s, S); R.limbS.push(S); }
      liveEnd(M); I('limbs', M, Gm, O, { kind: fissK, wear: 0.47 }); }
    /* ---- the hands ---- */
    for (let s = 0; s < 2; s++) { const A = R.arms[s], M = ME.hands[s], Hf = A.Hf, W = A.W; liveBegin(M); instSet(M, 0, Hf, W);
      const at = p => vadd(W, mv(Hf, p));
      // fingers (local to the hand): three talons ahead, the thumb at the inner side
      const FG = [{ b: [0.64, 0.26, 0.0], yaw: 0.22, L: [0.42, 0.34, 0.24], r: 0.135 }, { b: [0.7, 0.0, 0.02], yaw: 0, L: [0.46, 0.37, 0.26], r: 0.145 }, { b: [0.64, -0.26, 0.0], yaw: -0.22, L: [0.42, 0.34, 0.24], r: 0.135 }, { b: [0.2, 0.42, -0.06], yaw: 1.05, L: [0.34, 0.27, 0.2], r: 0.13, th: 1 }];
      FG.forEach((G, f) => { const yaw = G.yaw * (1 + 0.9 * A.spread) * (G.th ? 0.8 : 1), curl = A.curl, c0 = G.th ? 0.35 + 0.4 * curl : -0.15 + 0.9 * curl, c1 = G.th ? 0.3 + 0.4 * curl : 0.15 + 0.85 * curl, c2 = G.th ? 0.2 : 0.1 + 0.7 * curl;
        let d = [Math.cos(yaw), Math.sin(yaw), G.th ? -0.25 : 0]; d = vnrm(d); const ax = vnrm([-Math.sin(yaw), Math.cos(yaw), 0]); let p = G.b; const cs = [c0, c1, c2];
        for (let k = 0; k < 3; k++) { d = vnrm(mv(rotAxis(ax, cs[k]), d)); const z = vcross(d, ax), r = G.r * (1 - 0.12 * k), Ll = G.L[k];
          instSet(M, 1 + f * 3 + k, mm(Hf, M3(vmul(d, Ll), vmul(ax, r), vmul(z, r))), at(p)); p = vadd(p, vmul(d, Ll * 0.92)); }
        const cL = (G.th ? 0.6 : 0.92) * (0.9 + 0.2 * F.fore), dc = vnrm(mv(rotAxis(ax, -0.25), d)), z = vcross(dc, ax);
        instSet(M, 13 + f, mm(Hf, M3(vmul(dc, cL), vmul(ax, cL), vmul(z, cL))), at(vsub(p, vmul(dc, 0.04)))); });
      liveEnd(M); I('hand' + s, M, Gm, O, { kind: fissK * 0.6, wear: 0.2 + 0.3 * s });
      occ.push([toW(R, at([0.35, 0, 0])), 0.55 * A.Hs * R.sc]); }
    /* ---- the feet ---- */
    for (let s = 0; s < 2; s++) { const L = R.legsR[s], M = ME.feet[s]; if (!L) continue; liveBegin(M); const fw = vnrm([L.sg * 0.25, 1, 0]), Fm = M3(vmul(fw, 1.05), vmul(vnrm(vcross([0, 0, 1], fw)), 1.05), [0, 0, 1.05]), o = L.A;
      instSet(M, 0, Fm, o); for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.42, d = [Math.cos(a), Math.sin(a), 0], e = vadd(vadd([0.36, 0, -0.27], vmul(d, 0.1)), vadd(vmul(d, 0.52), [0, 0, -0.08])), dw = vnrm(mv(Fm, vadd(d, [0, 0, -0.15]))), sd = vnrm(mv(Fm, [-d[1], d[0], 0]));
        instSet(M, 1 + i, M3(vmul(dw, 0.5), vmul(sd, 0.5), vmul(vcross(dw, sd), 0.5)), vadd(o, mv(Fm, e))); }
      { const dw = vnrm(mv(Fm, [-1, 0, -0.4])), sd = vnrm(mv(Fm, [0, 1, 0])); instSet(M, 4, M3(vmul(dw, 0.32), vmul(sd, 0.32), vmul(vcross(dw, sd), 0.32)), vadd(o, mv(Fm, [-0.3, 0, -0.2]))); }
      liveEnd(M); I('foot' + s, M, Gm, O, { kind: fissK * 0.5, wear: 0.6 + 0.1 * s }); }
    /* ---- the face tentacles ---- */
    { const M = ME.tents; liveBegin(M); for (let i = 0; i < NTT; i++) { const S = R.tentsR[i]; if (!S) { sheetHide(M, i, R.head.c); continue; } tubeSet(M, i, S); } liveEnd(M);
      I('tents', M, Gm, O, { kind: fissK, glow: R.tt.glow, wear: 0.4, spill: fade, outline: fade ? false : undefined }); }
    /* ---- the head and the eyes ---- */
    { const Hd = R.head, Rm = mm(Gm, Hd.F); I('head', ME.head, Rm, toW(R, Hd.c), { kind: fissK, wear: 0.55 });
      const eg = R.gl.eye * (0.85 + 0.15 * Math.sin(R.t * 3.1) * R.ca) * (1 + 0.4 * (P.glow || 0));
      for (let e = 0; e < 2; e++) { const c = hpt(R, HEAD.eyes[e]), d = vnrm(mv(Hd.F, vnrm([1, e ? 0.12 : -0.12, -0.05]))), Fm = frameXZ(d, Hd.up), r = HEAD.eyeR * HEADS; I('eye' + e, ME.eye, mm(Gm, colsK(Fm, r, r, r)), toW(R, c), { glow: eg, outline: false, wear: 0.1 + 0.3 * e }); }
      occ.push([toW(R, Hd.c), 0.95 * HEADS * R.sc]); }
    /* ---- the wings: the membranes, the bones and hooks ---- */
    { const M = ME.memb, B = ME.wings; liveBegin(M); liveBegin(B); let bi = 0, ci = 12;
      for (let s = 0; s < 2; s++) { const Wg = R.wingsR[s], tips = Wg.tips, scal = F.scallop, t = R.t;
        // the spokes: four fingers from the wrist, then from the elbow and the root to the trailing edge along the body
        const trail = vlerp(tips[3], Wg.att, 0.45), spokes = [[Wg.W, tips[0]], [Wg.W, tips[1]], [Wg.W, tips[2]], [Wg.W, tips[3]], [vlerp(Wg.W, Wg.E, 0.7), trail], [Wg.root, Wg.att]], ns = spokes.length - 1;
        const nrm = Wg.nrm;
        sheetSet(M, s, (u, v, o) => { const f = u * ns, k = Math.min(ns - 1, Math.floor(f)), w = f - k, A0 = spokes[k], A1 = spokes[k + 1], inn = vlerp(A0[0], A1[0], w), out0 = vlerp(A0[1], A1[1], w), sc2 = Math.sin(PI * w) * (k < 4 ? scal : scal * 0.6);
            const out = vlerp(out0, inn, sc2), p = vlerp(inn, out, v), bil = (0.16 + 0.06 * Math.sin(t * 1.4 + k)) * Math.sin(PI * w) * Math.sin(PI * v) * vlen(vsub(out0, inn)) * 0.12 * R.ca;
            o[0] = p[0] + nrm[0] * bil * -1; o[1] = p[1] + nrm[1] * bil * -1; o[2] = p[2] + nrm[2] * bil * -1; }, null, false);
        // the bones: upper, fore, the four fingers
        const bone = (a, b, r0) => { const d = vsub(b, a), L = vlen(d), Fm = frameXZ(d, [0, 0, 1]); instSet(B, bi++, colsK(Fm, L, r0, r0), a); };
        bone(Wg.root, Wg.E, 0.16 * Wg.sp); bone(Wg.E, Wg.W, 0.12 * Wg.sp); for (let i = 0; i < 4; i++) bone(Wg.W, tips[i], 0.075 * Wg.sp * (1 - 0.1 * i));
        // the hooks: the thumb's at the wrist, one past each finger
        const hook = (p, d, L) => { const Fm = frameXZ(d, Wg.nrm); instSet(B, ci++, colsK(Fm, L, L, L), p); };
        hook(Wg.W, vnrm(vadd(vsub(Wg.W, Wg.E), [0, 0, 1.2])), 0.5 * Wg.sp); for (let i = 0; i < 4; i++) hook(vsub(tips[i], vmul(Wg.dirs[i], 0.05)), Wg.dirs[i], 0.36 * Wg.sp); }
      liveEnd(M); liveEnd(B);
      I('memb', M, Gm, O, { kind: F.rag, glow: fissK * 0.5, outline: false, wear: 0.7 }); I('wbones', B, Gm, O, { wear: 0.25, kind: fissK * 0.5 }); }
    /* ---- the ridges and barnacles ---- */
    { const M = ME.deco; liveBegin(M); let si = 0, bi2 = DECO.filter(d => !d.b).length;
      for (const D of DECO) { const idx = D.b ? bi2++ : si++; let p, nn, tg;
        if (D.t) { p = torsoPt(R, D.t[0], D.t[1]); nn = torsoN(R, D.t[0], D.t[1]); tg = R.tor.T[Math.round(D.t[0] * (R.tor.n - 1))]; }
        else if (D.a) { const S = R.limbS[D.a[0]], j = Math.round(D.a[1] * (S.pts.length - 1)), a = D.a[2] * TAU, rr = S.rad[j] * (S.sh ? S.sh(D.a[1], D.a[2]) : 1); nn = vnrm(vadd(vmul(S.N[j], Math.cos(a)), vmul(S.B[j], Math.sin(a)))); p = vadd(S.pts[j], vmul(nn, rr * 0.92)); tg = S.T[j]; }
        else { const Hd = R.head, d = D.h, lp = vmul(d, headR(d).r * 0.97); p = hpt(R, lp); nn = vnrm(mv(Hd.F, d)); tg = vnrm(mv(Hd.F, [-1, 0, 0])); }
        if (D.b) { const s = D.s * (1 + 0.3 * (F.ridge - 1)), Fm = frameXZ(nn, tg); instSet(M, idx, colsK(Fm, s * 0.8, s, s), vsub(p, vmul(nn, s * 0.12))); continue; }
        const s = D.s * F.ridge, dir = vnrm(vadd(nn, vmul(tg, D.tilt || -0.6))), Fm = frameXZ(dir, vmul(tg, -1)); instSet(M, idx, colsK(Fm, s * 1.5, s * 0.55, s * 0.55), vsub(p, vmul(dir, s * 0.15))); }
      liveEnd(M); I('deco', M, Gm, O, { wear: 0.85, kind: fissK }); }
    /* ---- the dark sword ---- */
    if (R.sword && R.sword.grow > 0.001) { const A = R.arms[1], Sw = R.sword, gp = vadd(A.W, mv(A.Hf, [0.34, 0, -0.02])), cy = Math.cos(R.yaw), sy = Math.sin(R.yaw), Fm = frameXZ(Sw.dir, [-sy * 0.69, cy * 0.69, 0.72]), s = 1.0 * F.fore / 1.3 * 1.15;
      I('dsword', ME.dsword, mm(Gm, colsK(Fm, s, s, s)), toW(R, vadd(gp, vmul(Sw.dir, 0.5 * s))), { kind: Sw.grow, glow: Sw.glow, wear: 0.33 }); R.swordW = { base: toW(R, vadd(gp, vmul(Sw.dir, 0.5 * s))), tip: toW(R, vadd(gp, vmul(Sw.dir, (0.5 + 5.6 * Sw.grow) * s))) }; }
    /* ---- the raised wave ---- */
    if (R.wave && R.wave.al > 0.01) { const Wv = R.wave, c = [0, Wv.y, R.floorC], Fm = M3([Wv.w, 0, 0], [0, 2.2, 0], [0, 0, Wv.h]); I('wave', ME.wave, mm(Gm, Fm), toW(R, c), { al: 0.86 * Wv.al, outline: false, glow: 0.5, wear: 0.4, spill: 0 }); }
    /* ---- the gathered energy ---- */
    if (R.orb && R.orb.al > 0.01) { const T = R.tor, c = vadd(torsoPt(R, 0.62, 0.25), vmul(T.F[Math.round(0.62 * (T.n - 1))], 0.55 + R.orb.r * 0.9)), r = R.orb.r * (1 + 0.05 * Math.sin(R.t * 9)); R.orbC = c;
      I('orb', ME.orb, colsK(I3(), r * R.sc, r * R.sc, r * R.sc), toW(R, c), { glow: 1 + R.gl.chest * 0.5, al: R.orb.al, outline: false, wear: 0.2, spill: 0 }); }
    /* ---- occluders: the chest, the belly, the upper arms and forearms, the thighs ---- */
    occ.push([toW(R, R.tor.pts[Math.round(0.62 * (R.tor.n - 1))]), 1.25 * R.sc], [toW(R, R.tor.pts[Math.round(0.25 * (R.tor.n - 1))]), 0.95 * R.sc]);
    for (let s = 0; s < 2; s++) { const A = R.arms[s]; occ.push([toW(R, vlerp(A.S, A.E, 0.5)), 0.5 * F.shoulder * R.sc], [toW(R, vlerp(A.E, A.W, 0.45)), 0.55 * F.fore * R.sc]); }
    for (const L of R.legsR) occ.push([toW(R, vlerp(L.H, L.K, 0.5)), 0.5 * R.sc]);
    return { list, occ, R }; }

  /* ================= drawing: one GPU pass, one drawImage ================= */
  let NOGL = false, GLFAIL = 0, GLRETRY = 0, GLLAST = 0; const GLI = [], GLJ = [], OCC = new Float32Array(48); const INFO = { ms: 0, n: 0, box: null, items: 0, tris: 0 };
  const glFail = () => { const t = nowMs(); if (t - GLLAST > 20000) GLFAIL = 0; GLLAST = t; GLFAIL++; if (GLFAIL >= 3) NOGL = true; else GLRETRY = t + 1500; };
  function on() { if (NOGL || (GLRETRY && nowMs() < GLRETRY) || typeof GLM === 'undefined' || win('__CTHU_GL') === 0 || win('__R13_CTHU_GL') === 0 || !GLM.ok()) return false; if (GLM.soft && !win('__CTHU_GL')) return false;
    if (!MESH) { try { const t0 = nowMs(); MESH = buildMeshes(); MESH_MS = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('Cthulhu: meshes', e); return false; } } return true; }
  /* a view: the model's frame about (X0, Y0) on the screen, k px a tile */
  const view = (X0, Y0, k) => ({ X0, Y0, k, toS: p => [X0 + p[0] * k, Y0 + (p[1] * GY - p[2] * ZK) * k] });
  const MB = new Map();
  function meshBox(M) { if (M.live) return M.bb; let b = MB.get(M); if (b) return b; const p = M.pos; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
    b = [x0, y0, z0, x1, y1, z1]; MB.set(M, b); return b; }
  function pass(c, V, list, occ, o) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    const clipZ = o.clip ? o.clip[0] : -1e9;
    for (const it of list) { if (!(it.al > 0.004)) continue; const b = meshBox(it.mesh);
      for (let q = 0; q < 8; q++) { const lc = [q & 1 ? b[3] : b[0], q & 2 ? b[4] : b[1], q & 4 ? b[5] : b[2]], w = vadd(it.o, mv(it.R, lc)); if (w[2] < clipZ) w[2] = clipZ; const s = V.toS(w);
        if (s[0] < bx0) bx0 = s[0]; if (s[0] > bx1) bx1 = s[0]; if (s[1] < by0) by0 = s[1]; if (s[1] > by1) by1 = s[1]; } }
    if (!(bx1 > bx0)) return false; bx0 -= 3; by0 -= 3; bx1 += 3; by1 += 3;
    // (only what can be seen: the box clipped to the canvas, with a margin)
    const m0 = c.getTransform ? c.getTransform() : null; if (m0 && c.canvas && m0.a > 0 && !m0.b && !m0.c) { const cx0 = (-m0.e) / m0.a - 40, cy0 = (-m0.f) / m0.d - 40, cx1 = (c.canvas.width - m0.e) / m0.a + 40, cy1 = (c.canvas.height - m0.f) / m0.d + 40;
      bx0 = Math.max(bx0, cx0); by0 = Math.max(by0, cy0); bx1 = Math.min(bx1, cx1); by1 = Math.min(by1, cy1); if (!(bx1 > bx0 && by1 > by0)) return true; }
    const soft = GLM.soft && !win('__CTHU_GLHQ'), dev = (m0 ? Math.max(0.25, Math.hypot(m0.a, m0.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const cap = o.cap || 1700, scl = Math.min(1, cap / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0, LT = o.light || LIGHT;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * k / bw, 2 * (V.X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (V.Y0 - by0) / bh], v: PD, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowG(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, 1.0 * (W / bw)), outlineCol: OUTC, keep: 1 };
    if (o.clip) S.clip = o.clip;
    // (the depth: the pass's range kept inside the clip volume however large he is; the outline's hull set back by as much depth as
    // its width in pixels spans on a steep surface, else it shows through the model beside his silhouettes)
    { let mx = 1; for (const it of list) { if (!(it.al > 0.004)) continue; const b = meshBox(it.mesh); for (let q = 0; q < 8; q++) { const w = vadd(it.o, mv(it.R, [q & 1 ? b[3] : b[0], q & 2 ? b[4] : b[1], q & 4 ? b[5] : b[2]])); mx = Math.max(mx, Math.abs(vdot(w, PD))); } }
      const ds = Math.min(1, 14 / mx), tpp = bw / (W * k); S.pd = vmul(PD, ds); S.outlineBias = Math.max(0.006, S.outline * tpp * 0.06 * 4 * ds); }
    if (occ && occ.length && !lowG()) { let n2 = 0; for (const [p, r] of occ) { if (n2 >= 12) break; OCC[n2 * 4] = p[0]; OCC[n2 * 4 + 1] = p[1]; OCC[n2 * 4 + 2] = p[2]; OCC[n2 * 4 + 3] = r; n2++; } S.occ = OCC; S.nocc = n2; }
    let n = 0, tris = 0; const items2 = GLJ; items2.length = 0;
    for (const it of list) { const al = it.al == null ? 1 : it.al; if (!(al > 0.004)) continue; const Rw = it.R, Tt = it.o, s2 = it.s || 1;
      const g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = it.mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s2; g.R1[i] = Rw.y[i] * s2; g.R2[i] = Rw.z[i] * s2; g.T[i] = Tt[i]; }
      g.alpha = al; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = it.spill || 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.5 : it.wear; g.fx = it.fx || 0; g.outline = it.outline;
      const b = meshBox(it.mesh), cc = vadd(Tt, mv(Rw, [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2])); g.d = vdot(cc, PD); tris += it.mesh.ntri; items2.push(g); }
    items2.sort((p, q) => (p.alpha > 0.995 ? 0 : 1) - (q.alpha > 0.995 ? 0 : 1) || (p.alpha > 0.995 ? 0 : p.d - q.d));
    const t0 = nowMs(), cvs = GLM.render(W, H, S, items2); if (!cvs) return false;
    if (o.into) o.into(cvs, W, H, bx0, by0, bw, bh); else c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh);
    INFO.ms = INFO.ms * 0.9 + (nowMs() - t0) * 0.1; INFO.n++; INFO.box = [W, H]; INFO.items = items2.length; INFO.tris = tris; return true; }
  const fnX = V => typeof V.sx === 'function' ? V.sx : V.X && V.X.sx ? (x => V.X.sx(x)) : (x => x);
  const fnY = V => typeof V.sy === 'function' ? V.sy : V.X && V.X.sy ? (y => V.X.sy(y)) : (y => y);
  const tOf = V => typeof V.T === 'function' ? V.T() : V.T || (V.X && V.X.Tz ? V.X.Tz() : 32);
  let LAST = null;
  /* Cthulhu for the pose P on the canvas c (V: the stage's mapping): true if drawn on the GPU */
  function draw(c, V, P) { if (!on() || !P) return false; let ok = false;
    try { const F = items(P), R = F.R, k = tOf(V), X0 = fnX(V)(R.gx), Y0 = fnY(V)(R.gy), Vw = view(X0, Y0, k); LAST = { F, V: Vw, P };
      const lf = lowG() || !!P.lowFx; ok = pass(c, Vw, F.list, F.occ, { t: R.t, res: lf ? 0.72 : 1, cap: lf ? 1200 : 1700, clip: R.f3 ? [-1.2, 0.07] : null });
      if (ok) overlay(c, R, Vw, P, lf); }
    catch (e) { glFail(); if (typeof console !== 'undefined') console.warn('Cthulhu: draw', e); ok = false; }
    return ok; }

  /* ================= the 2D light laid over the model (eyes' bloom, the pose's light) ================= */
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  const SPR = {};
  function glowSpr(col) { let s = SPR[col]; if (s) return s; if (typeof document === 'undefined') return null; s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, hexA(col, 1)); gr.addColorStop(0.25, hexA(col, 0.55)); gr.addColorStop(0.6, hexA(col, 0.14)); gr.addColorStop(1, hexA(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (SPR[col] = s); }
  function glow(c, x, y, r, col, a, sy) { if (!(a > 0.004) || !(r > 0.5)) return; const s = glowSpr(col); if (!s) return; const ry = r * (sy == null ? 1 : sy); c.globalAlpha = cl(a); c.drawImage(s, x - r, y - ry, r * 2, ry * 2); }
  function overlay(c, R, V, P, lf) { const S = p => V.toS(toW(R, p)), k = V.k * R.sc, t = R.t, u = R.u, pose = R.pose, live = 1 - R.fx;
    c.save(); c.globalCompositeOperation = 'lighter';
    // the eyes
    const eg = R.gl.eye * live; if (eg > 0.02) for (let e = 0; e < 2; e++) { const p = S(hpt(R, HEAD.eyes[e])); glow(c, p[0], p[1], k * (0.3 + 0.14 * eg), '#FFB43A', 0.5 * Math.min(1.4, eg)); glow(c, p[0], p[1], k * 0.12, '#FFF0C0', 0.6 * Math.min(1.2, eg)); }
    // the fissures' breath of light round him
    const fs = R.gl.fiss * live; if (fs > 0.2 && !lf) { const p = S(R.tor.pts[Math.round(0.6 * (R.tor.n - 1))]); glow(c, p[0], p[1], k * 2.4, '#3AE8C0', 0.07 * fs); }
    // the chest (call, cross)
    if (R.gl.chest > 0.05) { const T = R.tor, p = S(vadd(torsoPt(R, 0.64, 0.25), vmul(T.F[Math.round(0.64 * (T.n - 1))], 0.3))); glow(c, p[0], p[1], k * (0.8 + 0.5 * R.gl.chest), '#7AFFE6', 0.3 * Math.min(2, R.gl.chest));
      if (pose === 'cross') { const a = 0.3 * Math.min(2, R.gl.chest), L = k * (1.2 + 0.7 * R.gl.chest); for (const [dx, dy] of [[1, 0], [0, 1]]) { const g2 = c.createLinearGradient(p[0] - dx * L, p[1] - dy * L, p[0] + dx * L, p[1] + dy * L); g2.addColorStop(0, hexA('#7AFFE6', 0)); g2.addColorStop(0.5, hexA('#E8FFF8', a)); g2.addColorStop(1, hexA('#7AFFE6', 0)); c.globalAlpha = 1; c.fillStyle = g2; const w = k * 0.07; if (dx) c.fillRect(p[0] - L, p[1] - w, L * 2, w * 2); else c.fillRect(p[0] - w, p[1] - L, w * 2, L * 2); } glow(c, p[0], p[1], k * 0.6, '#FFFFFF', a); } }
    if (R.orb && R.orbC) { const p = S(R.orbC), b = R.orb.burst; if (b > 0) { c.globalAlpha = 0.7 * (1 - b); c.strokeStyle = '#9AFFEA'; c.lineWidth = Math.max(2, k * 0.12); c.beginPath(); c.ellipse(p[0], p[1], k * (1 + 9 * b), k * (1 + 9 * b) * GY, 0, 0, TAU); c.stroke(); }
      if (!lf && R.orb.al > 0.05) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + t * 0.7, rr = k * (4.5 - 3.6 * ((t * 0.6 + i * 0.37) % 1)), x = p[0] + Math.cos(a) * rr, y = p[1] + Math.sin(a) * rr * 0.75; glow(c, x, y, k * 0.25, '#5AFFD8', 0.5 * R.orb.al); } }
    // the beams' first light (cross): from the eyes and the chest, down toward the floor ahead
    if (pose === 'cross' && u > HIT.cross && u < 0.9) { const a = (1 - seg(u, 0.8, 0.9)) * sstep(HIT.cross, HIT.cross + 0.03, u); for (let e = 0; e < 3; e++) { const src = e < 2 ? hpt(R, HEAD.eyes[e]) : vadd(torsoPt(R, 0.64, 0.25), [0, 0.3, 0]), dst = [src[0] * 0.5 + (e - 1) * 0.6, src[1] + 6, R.floorC], p = S(src), q = S(dst);
        c.globalAlpha = 0.55 * a; c.strokeStyle = '#B8FFF0'; c.lineWidth = k * (e < 2 ? 0.14 : 0.24); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); glow(c, q[0], q[1], k * 1.2, '#5AFFD8', 0.5 * a); } }
    // the slam (mosaic): light bursting out of the floor under his fists
    if (pose === 'mosaic' && u > HIT.mosaic) { const a = 1 - seg(u, HIT.mosaic, 0.95); for (const A of R.arms) { const p = S([A.W[0], A.W[1] + 0.5, R.floorC]); glow(c, p[0], p[1], k * (1.5 + 2.5 * (1 - a)), '#5AFFD8', 0.6 * a, 0.6);
        if (!lf) { c.globalAlpha = 0.5 * a; c.strokeStyle = '#9AFFEA'; c.lineWidth = Math.max(1.5, k * 0.06); for (let i = 0; i < 7; i++) { const an = i / 7 * TAU + 0.4, L = k * (1.2 + 2.2 * (1 - a)) * (0.7 + 0.5 * hh(i, 2)); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + Math.cos(an) * L * 0.5 + Math.sin(i) * k * 0.2, p[1] + Math.sin(an) * L * 0.3); c.lineTo(p[0] + Math.cos(an) * L, p[1] + Math.sin(an) * L * 0.6); c.stroke(); } } } }
    // the claw's rake: three lanes of light behind the talons
    if (pose === 'claw' && u > 0.6 && u < 0.86) { const a = sstep(0.6, 0.64, u) * (1 - sstep(0.78, 0.86, u)), A = R.arms[1]; for (let i = 0; i < 3; i++) { const off = (i - 1) * 0.55, p0 = S([A.W[0] + off, A.W[1] - 2.5, R.floorC + 0.1]), p1 = S([A.W[0] + off, A.W[1] + 0.8, R.floorC + 0.1]);
        c.globalAlpha = 0.45 * a; c.strokeStyle = '#E8FFF8'; c.lineWidth = Math.max(2, k * 0.12); c.lineCap = 'round'; c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); } }
    // the tentacles' strikes: a splash of light where each lands
    if (pose === 'tentacles') for (const S2 of R.tentsR) { if (!S2 || !(S2.strike > 0.6)) continue; const p = S(S2.pts[S2.pts.length - 1]); glow(c, p[0], p[1], k * 1.1, '#9AFFEA', 0.4 * S2.strike, 0.6); }
    // DOOM: a ring of runes turning over his head; End of Time: a clock of light behind him
    if ((pose === 'doom' || pose === 'endtime') && !lf) { const et = pose === 'endtime', k2 = sstep(0, 0.08, u) || (u > 0 ? 1 : 0), Hc = S(vadd(R.head.c, [0, -0.4, et ? 1.6 : 2.6])), rr = k * (et ? 3.2 : 1.9), n = et ? 13 : 12;
      c.globalAlpha = 0.55 * k2; c.strokeStyle = et ? '#FFE9B0' : '#C06AFF'; c.lineWidth = Math.max(1.5, k * 0.07); c.beginPath(); c.ellipse(Hc[0], Hc[1], rr, rr * (et ? 1 : 0.45), 0, 0, TAU); c.stroke();
      for (let i = 0; i < n; i++) { const a = i / n * TAU + (et ? 0 : t * 0.4), x = Hc[0] + Math.cos(a) * rr, y = Hc[1] + Math.sin(a) * rr * (et ? 1 : 0.45); glow(c, x, y, k * 0.32, et ? '#FFE9B0' : '#B06AFF', 0.55 * k2);
        if (et) { c.globalAlpha = 0.6 * k2; c.beginPath(); c.moveTo(x, y); c.lineTo(Hc[0] + Math.cos(a) * rr * 0.86, Hc[1] + Math.sin(a) * rr * 0.86); c.stroke(); } }
      if (et) { const a1 = -PI / 2 + t * 0.48, a2 = -PI / 2 + t * 6.0; c.globalAlpha = 0.7 * k2; c.lineWidth = Math.max(2, k * 0.12); c.beginPath(); c.moveTo(Hc[0], Hc[1]); c.lineTo(Hc[0] + Math.cos(a1) * rr * 0.55, Hc[1] + Math.sin(a1) * rr * 0.55); c.moveTo(Hc[0], Hc[1]); c.lineTo(Hc[0] + Math.cos(a2) * rr * 0.8, Hc[1] + Math.sin(a2) * rr * 0.8); c.stroke(); }
      glow(c, Hc[0], Hc[1], rr * 1.2, et ? '#FFD98A' : '#7A2AC8', 0.18 * k2); }
    // the dark sword's violet lightning
    if (R.swordW && R.sword) { const a = R.sword.grow, p = S(toC(R, R.swordW.base)), q = S(toC(R, R.swordW.tip)); glow(c, q[0], q[1], k * 0.8, '#B06AFF', 0.3 * a * R.sword.glow);
      if (!lf) { c.globalAlpha = 0.5 * a; c.strokeStyle = '#D9A8FF'; c.lineWidth = Math.max(1, k * 0.04); c.beginPath(); const n = 9; for (let i = 0; i <= n; i++) { const w = i / n, x = lerp(p[0], q[0], w) + (hh(i, Math.floor(t * 14)) - 0.5) * k * 0.5, y = lerp(p[1], q[1], w) + (hh(i + 7, Math.floor(t * 14)) - 0.5) * k * 0.5; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); } }
    c.restore(); }

  /* ================= Excalibur: its own small pass ================= */
  /* x, y: world tiles (its point on the floor: the platform's centre where it is stuck, the pet holding it); state 'stuck' (u: the
     souls' charge 0..1, its light), 'drawn' (u 0..1: pulled out of the stone, then raised), 'clash' (held up against the dark blade),
     'slash' (u 0..1: the counter-slash's arc) */
  const XS = 1.3;
  function swordPose(S) { const u = cl(S.u || 0), st2 = S.state || 'stuck', t = S.t != null ? S.t : nowMs() / 1000; let dir, o, glow2 = 0, g = 0.6;
    if (st2 === 'stuck') { dir = vnrm([0.06, 0.04, -1]); o = [0, 0, 1.4]; g = 0.4 + 1.6 * (S.glow != null ? cl(S.glow) : u) + 0.25 * Math.sin(t * 3); }
    else if (st2 === 'drawn') { const k = ease(seg(u, 0, 0.35)), k2 = ease(seg(u, 0.3, 0.7)); dir = vnrm(vlerp([0.06, 0.04, -1], [0.35, -0.55, 0.78], k2)); o = vlerp([0, 0, 1.4], [0.15, 0.25, 0.55], k2); o[2] += k * 1.2 * (1 - k2); g = 1.2 + 1.2 * sstep(0.3, 0.45, u) * (1 - 0.5 * sstep(0.6, 1, u)); }
    else if (st2 === 'clash') { const tr = 0.03 * Math.sin(t * 41); dir = vnrm([-0.45 + tr, -0.6, 0.66]); o = [0.25, 0.3, 0.6]; g = 2.2; }
    else { const a = lerp(-1.1, 1.5, eout(seg(u, 0.05, 0.55))); dir = vnrm([Math.sin(a) * 0.95, -0.45 - 0.2 * Math.cos(a), 0.35 + 0.45 * Math.cos(a)]); o = [0.15, 0.2, 0.6]; g = 2.4 - 1.2 * sstep(0.6, 1, u); }
    return { dir, o, g, u: st2 === 'stuck' && S.glow != null ? cl(S.glow) : u, st: st2, t }; }
  function drawSword(c, V, S) { if (!S) return false; const k = tOf(V), X0 = fnX(V)(S.x || 0), Y0 = fnY(V)(S.y || 0), Vw = view(X0, Y0, k), Q = swordPose(S); let ok = false;
    if (on()) { try { const ME = MESH, Fm = frameXZ(Q.dir, [0, 0.69, 0.72]), s = XS; const it = { mesh: ME.excal, R: colsK(Fm, s, s, s), o: Q.o, al: 1, glow: Q.g, glow2: 0, kind: 0, wear: 0.5, fx: 0 };
        ok = pass(c, Vw, [it], null, { t: Q.t, res: lowG() ? 0.8 : 1, cap: 700, light: LIGHT_X, clip: Q.st === 'stuck' || (Q.st === 'drawn' && Q.u < 0.3) ? [0, 0.04] : null }); }
      catch (e) { glFail(); if (typeof console !== 'undefined') console.warn('Cthulhu: Excalibur', e); ok = false; } }
    if (!ok) sword2D(c, Vw, Q);
    swordLight(c, Vw, Q); return ok; }
  function sword2D(c, V, Q) { const a = V.toS(Q.o), tip = V.toS(vadd(Q.o, vmul(Q.dir, 2.0 * XS))), pm = V.toS(vadd(Q.o, vmul(Q.dir, -0.47 * XS))), k = V.k; c.save(); c.lineCap = 'round';
    c.strokeStyle = '#DDE4EE'; c.lineWidth = Math.max(2, k * 0.14); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(tip[0], tip[1]); c.stroke();
    c.strokeStyle = '#7A1A1A'; c.lineWidth = Math.max(2, k * 0.06); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(pm[0], pm[1]); c.stroke();
    const d = [tip[0] - a[0], tip[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1, nx = -d[1] / l, ny = d[0] / l; c.strokeStyle = '#E8B84A'; c.lineWidth = Math.max(2, k * 0.08); c.beginPath(); c.moveTo(a[0] - nx * k * 0.35, a[1] - ny * k * 0.35); c.lineTo(a[0] + nx * k * 0.35, a[1] + ny * k * 0.35); c.stroke(); c.restore(); }
  function swordLight(c, V, Q) { const k = V.k, lf = lowG(), mid = V.toS(vadd(Q.o, vmul(Q.dir, 1.0 * XS))), tip = V.toS(vadd(Q.o, vmul(Q.dir, 1.9 * XS))), base = V.toS([Q.o[0], Q.o[1], 0]), t = Q.t; c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, mid[0], mid[1], k * (1.2 + 0.4 * Q.g), '#FFD98A', 0.2 * Q.g);
    if (Q.st === 'stuck') { glow(c, base[0], base[1], k * (1 + 1.4 * Q.u), '#FFE9B0', 0.25 + 0.4 * Q.u, 0.5); if (!lf && Q.u > 0.2) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 0.3; c.globalAlpha = 0.18 * Q.u; c.strokeStyle = '#FFE9B0'; c.lineWidth = k * 0.05; c.beginPath(); c.moveTo(base[0], base[1]); c.lineTo(base[0] + Math.cos(a) * k * 1.8 * Q.u, base[1] + Math.sin(a) * k * 1.0 * Q.u); c.stroke(); } }
    if (Q.st === 'drawn') { const b = sstep(0.3, 0.4, Q.u) * (1 - sstep(0.45, 0.8, Q.u)); glow(c, mid[0], mid[1], k * (1.5 + 3 * b), '#FFF4D0', 0.45 * b); if (!lf && b > 0.05) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.13, L = k * (1.2 + 2.6 * b) * (0.7 + 0.5 * hh(i, 1)); const g2 = c.createLinearGradient(mid[0], mid[1], mid[0] + Math.cos(a) * L, mid[1] + Math.sin(a) * L); g2.addColorStop(0, hexA('#FFF4D0', 0.5 * b)); g2.addColorStop(1, hexA('#FFE9B0', 0)); c.globalAlpha = 1; c.strokeStyle = g2; c.lineWidth = k * 0.06; c.beginPath(); c.moveTo(mid[0], mid[1]); c.lineTo(mid[0] + Math.cos(a) * L, mid[1] + Math.sin(a) * L); c.stroke(); } }
    if (Q.st === 'clash') { const p = V.toS(vadd(Q.o, vmul(Q.dir, 1.55 * XS))); glow(c, p[0], p[1], k * 1.7, '#FFF0C8', 0.6); glow(c, p[0], p[1], k * 0.7, '#FFFFFF', 0.7); glow(c, p[0] + k * 0.6, p[1] - k * 0.3, k * 1.8, '#B06AFF', 0.35);
      const n = lf ? 10 : 22; for (let i = 0; i < n; i++) { const a = hh(i, 3) * TAU, sp = ((t * 2.2 + hh(i, 5)) % 1), L = k * (0.6 + 3.4 * sp); c.globalAlpha = 0.85 * (1 - sp); c.strokeStyle = i % 4 ? '#FFC860' : '#FFFFFF'; c.lineWidth = Math.max(1, k * 0.05 * (1 - sp)); c.beginPath(); c.moveTo(p[0] + Math.cos(a) * L * 0.6, p[1] + Math.sin(a) * L * 0.6); c.lineTo(p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L); c.stroke(); } }
    if (Q.st === 'slash') { const a0 = -1.1, a1 = lerp(-1.1, 1.5, eout(seg(Q.u, 0.05, 0.55))), fade = 1 - sstep(0.55, 1, Q.u), n = 14; c.globalAlpha = 0.6 * fade; c.strokeStyle = '#FFE9B0'; c.lineCap = 'round';
      for (let i = 0; i < n; i++) { const w0 = lerp(a0, a1, i / n), w1 = lerp(a0, a1, (i + 1) / n), d0 = vnrm([Math.sin(w0) * 0.95, -0.45 - 0.2 * Math.cos(w0), 0.35 + 0.45 * Math.cos(w0)]), d1 = vnrm([Math.sin(w1) * 0.95, -0.45 - 0.2 * Math.cos(w1), 0.35 + 0.45 * Math.cos(w1)]), p0 = V.toS(vadd(Q.o, vmul(d0, 2.1 * XS))), p1 = V.toS(vadd(Q.o, vmul(d1, 2.1 * XS)));
        c.lineWidth = Math.max(2, k * 0.35 * (i / n)); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); }
      glow(c, tip[0], tip[1], k * 1.6, '#FFF4D0', 0.6 * fade); }
    c.restore(); }

  /* ================= without WebGL: the same rig in plain 2D ================= */
  function draw2D(c, V, P) { if (!P) return false; let R; try { R = rigOnly(P); } catch (e) { return false; } const k = tOf(V), X0 = fnX(V)(R.gx), Y0 = fnY(V)(R.gy), Vw = view(X0, Y0, k), S = p => Vw.toS(toW(R, p)), K = k * R.sc; c.save(); c.globalAlpha *= 1 - 0.6 * R.fx; c.lineCap = 'round'; c.lineJoin = 'round';
    const fadeOver = R.f3; const cutZ = R.f3 ? (-1.2 - R.O[2]) / R.sc : -1e9;
    const stroke = (pts, rad, col, w0) => { for (let i = 0; i < pts.length - 1; i++) { if (pts[i][2] < cutZ) continue; const a = S(pts[i]), b = S(pts[i + 1]); c.strokeStyle = col; c.lineWidth = Math.max(1, rad[i] * 2 * K * (w0 || 1)); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } };
    // the wings
    for (const Wg of R.wingsR) { const pts = [Wg.root, Wg.E, Wg.W, ...Wg.tips, Wg.att].map(S); const g = c.createLinearGradient(pts[2][0], pts[2][1], pts[4][0], pts[4][1]); g.addColorStop(0, '#3A1A34'); g.addColorStop(1, '#6A2E52'); c.fillStyle = g;
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); c.fill(); c.strokeStyle = '#1E2A22'; c.lineWidth = Math.max(1.5, K * 0.12);
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); c.lineTo(pts[1][0], pts[1][1]); c.lineTo(pts[2][0], pts[2][1]); for (let i = 3; i < 7; i++) { c.moveTo(pts[2][0], pts[2][1]); c.lineTo(pts[i][0], pts[i][1]); } c.stroke(); }
    // the legs, the torso, the arms
    for (const L of R.legsR) stroke([L.H, L.K, L.A], [0.55, 0.4], '#20382A');
    const T = R.tor; for (let j = 0; j < T.n; j += 2) { const u = j / (T.n - 1), p = T.pts[j]; if (p[2] < cutZ) continue; const s = S(p), rx = torsoRad(R, u, 0)[0] * K, g = c.createRadialGradient(s[0] - rx * 0.3, s[1] - rx * 0.3, rx * 0.1, s[0], s[1], rx); g.addColorStop(0, '#3E6A4A'); g.addColorStop(1, '#14261C'); c.fillStyle = g; c.beginPath(); c.ellipse(s[0], s[1], rx, rx * 0.8, 0, 0, TAU); c.fill(); }
    for (const A of R.arms) { const n = 10, pts = [], rad = []; for (let i = 0; i <= n; i++) { const w = i / n, se = 0.47; pts.push(w < se ? vlerp(A.S, A.E, w / se) : vlerp(A.E, A.W, (w - se) / (1 - se))); rad.push(armProf(R.F, se)(w)); } stroke(pts, rad, '#24402E');
      const w = S(A.W); c.fillStyle = '#1E3426'; c.beginPath(); c.arc(w[0], w[1], K * 0.4 * A.Hs, 0, TAU); c.fill(); c.fillStyle = '#EDE2C6';
      for (let f = -1; f <= 1; f++) { const d = vnrm(vadd(A.fd, vmul(A.th, f * 0.35 * (1 + A.spread)))), p0 = S(vadd(A.W, vmul(d, 0.7 * A.Hs))), p1 = S(vadd(vadd(A.W, vmul(d, 1.35 * A.Hs)), vmul(A.bk, -0.3))); c.beginPath(); c.moveTo(p0[0] - K * 0.06, p0[1]); c.lineTo(p1[0], p1[1]); c.lineTo(p0[0] + K * 0.06, p0[1]); c.fill(); } }
    // the head, the tentacles, the eyes
    const hc = S(R.head.c), hr = K * 0.85, top = S(hpt(R, [-0.6, 0, 1.0])); const g = c.createRadialGradient(hc[0] - hr * 0.3, hc[1] - hr * 0.4, hr * 0.1, hc[0], hc[1], hr * 1.2); g.addColorStop(0, '#4A7A56'); g.addColorStop(1, '#16281E'); c.fillStyle = g;
    c.beginPath(); c.ellipse((hc[0] + top[0]) / 2, (hc[1] + top[1]) / 2, hr * 0.95, hr * 1.2, 0, 0, TAU); c.fill();
    for (const S2 of R.tentsR) if (S2) stroke(S2.pts, S2.rad, '#7A3E4E');
    for (const S2 of R.tentsR) if (S2) stroke(S2.pts.slice(0, -3), S2.rad.map(r => r * 0.4), 'rgba(232,192,168,0.35)');
    c.globalCompositeOperation = 'lighter'; for (let e = 0; e < 2; e++) { const p = S(hpt(R, HEAD.eyes[e])); glow(c, p[0], p[1], K * 0.35, '#FFB43A', 0.8 * R.gl.eye); glow(c, p[0], p[1], K * 0.1, '#FFF0C0', 0.9 * R.gl.eye); }
    c.restore(); if (fadeOver) { /* (the 2D picture is drawn plain) */ } return true; }
  /* the rig alone (no meshes needed: the grids' sizes as built) */
  function rigOnly(P) { return rig(P); }
  /* where things are, in world tiles (x, y on the floor, z the height in tiles): the eyes, the head, the chest, the hands, the
     tentacles' tips, the sword's tip; with V also on the screen (s: [x, y]) */
  function anchors(P, V) { const R = P ? rig(P) : LAST && LAST.F.R; if (!R) return null; const g = p => { const w = toW(R, p); return { x: R.gx + w[0], y: R.gy + w[1] * GY, z: w[2], w }; };
    const T = R.tor, out = { eyes: HEAD.eyes.map(e => g(hpt(R, e))), head: g(R.head.c), chest: g(vadd(torsoPt(R, 0.64, 0.25), vmul(T.F[Math.round(0.64 * (T.n - 1))], 0.3))), hands: R.arms.map(A => g(vadd(A.W, mv(A.Hf, [0.5, 0, 0])))),
      tips: R.tentsR.map(S => S ? g(S.pts[S.pts.length - 1]) : null), great: GREAT.map(i => R.tentsR[i] ? g(R.tentsR[i].pts[R.tentsR[i].pts.length - 1]) : null), sc: R.sc, form: R.F.f, wingTip: R.wingsR[1] ? g(R.wingsR[1].tips[1]) : null,
      lag: { tendril: R.tlag ? vlen(R.tlag) * R.sc : 0, wing: R.wlag ? vlen(R.wlag) * R.sc + (R.wingLag || 0) * R.sc : 0, body: R.bodyLag || 0 } };
    if (R.sword) { const A = R.arms[1], gp = vadd(A.W, mv(A.Hf, [0.34, 0, -0.02])), s = R.F.fore / 1.3 * 1.15; out.sword = { hilt: g(gp), tip: g(vadd(gp, vmul(R.sword.dir, (0.5 + 5.6 * R.sword.grow) * s))) }; }
    if (V) { const k = tOf(V), X0 = fnX(V)(R.gx), Y0 = fnY(V)(R.gy); const sc = a => { if (a && a.w) a.s = [X0 + a.w[0] * k, Y0 + (a.w[1] * GY - a.w[2] * ZK) * k]; return a; }; for (const n in out) { const v = out[n]; if (Array.isArray(v)) v.forEach(sc); else if (v && v.w) sc(v); else if (v && v.tip) { sc(v.tip); sc(v.hilt); } } }
    return out; }

  /* ================= the loading screen's jobs, the studio, letting go ================= */
  function preload() { return [() => { on(); }, () => { if (!on()) return; const cv = document.createElement('canvas'); cv.width = cv.height = 16; const c = cv.getContext('2d'); const V = { sx: x => 8 + x, sy: y => 8 + y, T: 0.2 };
    try { draw(c, V, { x: 0, y: 0, form: 1, pose: 'idle', t: 1, u: 0 }); drawSword(c, V, { x: 0, y: 0, state: 'stuck', u: 0.5 }); } catch (e) { /* (the 2D picture) */ } cv.width = cv.height = 1; }]; }
  function release() { LAST = null; if (MESH && typeof GLM !== 'undefined' && GLM.free) { const fr = M => { try { GLM.free(M); } catch (e) {} }; for (const k in MESH) { const v = MESH[k]; if (Array.isArray(v)) v.forEach(m => m && m.idx && fr(m)); else if (v && v.idx) fr(v); } } MESH = null; MB.clear(); }
  function studio(c, V, P, o) { o = o || {}; const ok = draw(c, V, P); if (!ok && o.fallback !== false) draw2D(c, V, P); return ok; }
  const info = () => Object.assign({ gpu: on(), meshMs: Math.round(MESH_MS) }, INFO);
  return { on, draw, draw2D, drawSword, anchors, preload, release, studio, info, view, HIT, FORMS, GY, ZK, PAL, rig: rigOnly, lagReset, _build: () => { MESH = buildMeshes(); return MESH; }, _items: P => items(P) };
})();
if (typeof window !== 'undefined') window.R13_CTHU_GL = R13_CTHU_GL;
