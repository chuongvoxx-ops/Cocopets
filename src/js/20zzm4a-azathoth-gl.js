/* ---------- (v573 AZ) AZATHOTH, THE ETERNAL CHAOS in three dimensions (Rift 13 Fear's guardian at Whiskling Cliff) ----------
   The user (2026-12-17): "The bosses are in 3D, look to rift 3 boss, they need to be that high in quality and details. I want high
   quality graphics and beautiful shading, textures and lighting. All assets build on gpu." The brief (docs/RIFT13-BRIEF.md): a
   gigantic floating mass of living flesh in deep wine red, bruised violet, plum and magenta; thick muscular folds that contract as
   it hovers; its centre a deep circular maw lined with rows of individually modelled teeth; every tentacle ends in its own toothed
   mouth (drawing breath, opening wide, biting, extracting life); wet highlights, softer shadows across the flesh, restrained outlines;
   stolen life travelling back into the body. The concept art (the user's): a lumpy plum-red mass, a vortex maw of ivory fangs spiralling
   into a red-lit dark, six thick tentacles each ending in a lamprey mouth of fangs.
   A live GLM model (20k5uz) as Rift 03's Sarrukh (20y1): built once (the loading screen's jobs, else the first draw), posed every
   frame from the fight's pose (20zzm4: R13_AZA), ONE GPU pass a frame for the boss, one drawImage. The flesh is alive: the body, the
   lips, the throat and the eight tentacles are grids whose vertices are rewritten every frame (GLM.touchGeo): the folds contract in
   waves running out from the maw, the lobes swell in turn, the throat's spiral ridges turn like a vortex, a tentacle's gulps travel
   along it from its mouth to the body. The rest (the five rings of fangs, the core, the eight mouths and their teeth, the shield)
   are rigid meshes placed per frame.
   Materials AZ-FEAR-MAT 1740..1759 (20k5uz; a standalone block before RF-FEAR-MAT): 1740 flesh (.0 the body: wine red, plum and
   magenta in muscular folds, bruised violet in the creases, veins, a wet coat; .1 a tentacle's hide: plum above, a ridged magenta
   underside, ringed; .2 lips and gums: glossy dark red; .3 the throat: ridged, darkening to black, lit red from deep inside by the
   charge; .4 the bound pair's hide), 1741 teeth (.0 fangs: ivory, stained at the root, translucent tips, a wet glint; .1 the small
   teeth), 1742 light (.0 the maw's core: a turning spiral of embers round a void; .1 a tentacle mouth's throat, lit by its charge;
   .2 a bead of stolen life, a gland's glow), 1743 the shield (a translucent bruise-violet membrane, veined, fresnel-lit).
   Lit by the cliff town's dusk (the Fear brood's warm key, 20zzm2) with a strong magenta rim from the sea behind it.
   (R13 AZA polish, docs/RIFT13-BRIEF-3.md §5) a crown of swollen bulbs, a wider maw with longer fangs, thicker tentacles and larger
   mouths; he is never still: a slow uneven drift with visible weight (rolling into it, sagging as he sinks), the fight's lean, the maw's
   pull back before it fires and the recoil after (P.lean, P.pull, P.recoil), each tentacle trailing the body by its own lag
   (TENT[i].lag), each mouth breathing, gaping and twisting on its own (mouthFlex).
   Without WebGL, on a software rasteriser (unless window.__AZA_GL = 1, tests), with window.__AZA_GL = 0, or after three failures in
   20 s: a plain 2D picture of the same rig (draw2D). The camera is the dungeon's (orthographic, the floor squashed by GY). */
const R13_AZA_GL = (() => {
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
  function rotAxis(n, a) { n = vnrm(n); const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [x, y, z] = n;
    return M3([t * x * x + c, t * x * y + s * z, t * x * z - s * y], [t * x * y - s * z, t * y * y + c, t * y * z + s * x], [t * x * z + s * y, t * y * z - s * x, t * z * z + c]); }
  const mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  /* a frame whose x is xd, z as near zh as it can be */
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  const hh = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
  const PAL = { WINE: '#5A0E26', PLUM: '#4A1640', MAG: '#D23A8A', BRUISE: '#3A1C4E', RED: '#FF3A4A', IVORY: '#F2E6D0', EMBER: '#FF6A3A', LIFE: '#FFB0C8' };

  /* ================= materials (AZ-FEAR-MAT, 20k5uz) ================= */
  const M_FLESH = 1740, M_HIDE = 1740.1, M_GUM = 1740.2, M_THROAT = 1740.3, M_ADD = 1740.4, M_FANG = 1741, M_TOOTH = 1741.1, M_CORE = 1742, M_MTHR = 1742.1, M_BEAD = 1742.2, M_SHIELD = 1743;
  /* the light (world: x east, y south toward the viewer, z up): the dusk lanterns' warm key from the upper left, the sea's magenta rim from behind */
  const LIGHT = { lk: vnrm([-0.55, 0.38, 0.75]), ls: vnrm([0.3, 0.22, 0.93]), lr: vnrm([0.5, -0.8, 0.34]), key: [1.3, 1.08, 1.02], rim: [1.4, 0.38, 0.95] };
  const UPW = [0, 0, 1], OUTC = [0.1, 0.015, 0.06];

  /* ================= the body's measures (tiles; model frame: x east, y south unforeshortened, z up, origin the boss's ground point) ================= */
  // (its radii in the maw's own frame: forward along the maw's axis, across (east), up)
  const BODY = { c: [0, -1.3, 5.5], rf: 2.95, ru: 3.65, rv: 3.25, rx: 3.65, psi0: 1.08 };
  const AX0 = vnrm([0, 0.9, 0.3]);   // the maw faces the viewer, a little down toward the cliff
  /* the lobes: bulging masses of flesh over the body, in the maw's frame (a direction, an amplitude, a width, a phase for their swelling) */
  /* (R13 AZA polish) the concept's silhouette: a crown of swollen bulbs heaped over the top and the shoulders (the art's lumpy
     plum-red mass, like a cluster of grapes), larger and closer together above (V up), fewer and flatter underneath; a few great
     shoulder masses either side of the maw so the outline is broken, never a smooth egg */
  const LOBES = (() => { const out = []; let sd = 4111; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 40; i++) { const z = R() * 2 - 1, a = R() * TAU, s = Math.sqrt(1 - z * z), d = [z, s * Math.cos(a), s * Math.sin(a)]; if (d[0] > 0.6) { i--; continue; }   // (none over the maw)
      out.push({ d, a: 0.1 + R() * 0.17, w: 0.045 + R() * 0.075, ph: R() * TAU, g: i % 2 }); }
    // the crown: bulbs over the upper half (d[2] up), behind the maw's rim
    for (let i = 0; i < 58; i++) { const up = 0.05 + R() * 0.95, a = (R() - 0.5) * PI * 1.9, s = Math.sqrt(1 - up * up), d = vnrm([Math.cos(a) * s * 0.9 - 0.15, Math.sin(a) * s, up]); if (d[0] > 0.5) { i--; continue; }
      out.push({ d, a: 0.08 + R() * 0.11 * (0.5 + 0.5 * up), w: 0.026 + R() * 0.03, ph: R() * TAU, g: (i + 1) % 2, cap: true }); }
    // the shoulders: two great masses either side, just behind the rim
    for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) out.push({ d: vnrm([0.15 - j * 0.25, sx * (0.92 - j * 0.1), 0.25 + j * 0.2]), a: 0.09 - j * 0.015, w: 0.07, ph: j * 2 + (sx > 0 ? 1 : 0), g: j % 2, cap: true });
    return out; })();
  /* the tentacles: where each grows from (ψ from the maw's axis, ω round it from east toward up), its length, its thickness, where it
     rests (model), the way its mouth looks at rest (out to its side and toward the viewer) */
  /* (R13 AZA polish) thicker, heavier tentacles (the art's), each with its own lag behind the body's sway (lag, s): the near ones
     follow within half a second, the long crown ones a second behind, so they trail at different speeds */
  const TENT = [
    { psi: 1.23, om: 2.5, L: 9.0, r0: 1.12, rest: [-5.6, 0.9, 10.6], look: [0.35, 0.8, 0.45], curl: 1, lag: 0.55 },     // 0 upper left (raised, its head curling back in)
    { psi: 1.30, om: 0.62, L: 9.0, r0: 1.1, rest: [7.0, -0.2, 9.4], look: [0.55, 0.7, 0.3], curl: -1, lag: 0.7 },      // 1 upper right (reaching out)
    { psi: 1.50, om: 3.28, L: 9.4, r0: 1.2, rest: [-8.8, 2.8, 5.4], look: [-0.25, 0.85, 0.35], curl: -1, lag: 0.42 },   // 2 middle left (held out)
    { psi: 1.48, om: -0.12, L: 9.4, r0: 1.22, rest: [8.2, 1.6, 6.6], look: [-0.2, 0.85, 0.4], curl: 1, lag: 0.5 },      // 3 middle right (its head turned back in)
    { psi: 1.66, om: 4.0, L: 9.6, r0: 1.2, rest: [-6.6, 4.8, 2.6], look: [0.3, 0.85, 0.3], curl: 1, lag: 0.34 },        // 4 lower left (low over the cliff)
    { psi: 1.60, om: -0.95, L: 9.6, r0: 1.2, rest: [7.4, 4.0, 3.2], look: [0.45, 0.85, -0.1], curl: -1, lag: 0.38 },    // 5 lower right
    { psi: 2.38, om: 2.0, L: 7.2, r0: 0.9, rest: [-3.0, -4.6, 12.6], look: [-0.5, 0.5, 0.6], curl: -1, lag: 1.05 },      // 6 a crown tentacle behind, left
    { psi: 2.48, om: 1.15, L: 7.0, r0: 0.86, rest: [4.0, -3.8, 11.6], look: [0.6, 0.45, 0.6], curl: 1, lag: 0.92 },      // 7 behind, right
  ];
  /* (R13 AZA polish) the body's slow, uneven drift (tiles, model frame): incommensurate swells, so it never repeats on a beat; its
     velocity gives the weight shift (it rolls into the way it drifts, sags as it sinks) */
  function drift(t, ca, o) { o = o || [0, 0, 0];
    o[0] = (0.42 * Math.sin(t * 0.37) + 0.17 * Math.sin(t * 0.91 + 1.3) + 0.06 * Math.sin(t * 2.1 + 0.4)) * ca;
    o[1] = (0.16 * Math.sin(t * 0.29 + 0.7) + 0.07 * Math.sin(t * 0.77 + 2.0)) * ca;
    o[2] = (0.26 * Math.sin(t * 0.9) + 0.11 * Math.sin(t * 1.53 + 2.0) + 0.05 * Math.sin(t * 3.1 + 1.0)) * ca; return o; }
  function driftV(t, ca) { return [(0.42 * 0.37 * Math.cos(t * 0.37) + 0.17 * 0.91 * Math.cos(t * 0.91 + 1.3) + 0.06 * 2.1 * Math.cos(t * 2.1 + 0.4)) * ca,
    (0.16 * 0.29 * Math.cos(t * 0.29 + 0.7) + 0.07 * 0.77 * Math.cos(t * 0.77 + 2.0)) * ca, (0.26 * 0.9 * Math.cos(t * 0.9) + 0.11 * 1.53 * Math.cos(t * 1.53 + 2.0) + 0.05 * 3.1 * Math.cos(t * 3.1 + 1.0)) * ca]; }
  const NT = TENT.length;

  /* ================= meshes ================= */
  let MESH = null, MESH_MS = 0;
  /* a grid of (nu + 1) x (nv + 1) vertices whose positions and normals are rewritten every frame (gridSet); v wraps round;
     the attributes (material, edge, aux) fixed at build: att(u, v) -> [material, edge, aux] */
  function grid(nu, nv, att) {
    const n = (nu + 1) * (nv + 1), pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), at = new Float32Array(n * 3), I = [];
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) { const k = (j * (nv + 1) + i) * 3, a = att(j / nu, i / nv); at[k] = a[0]; at[k + 1] = a[1]; at[k + 2] = a[2]; }
    for (let j = 0; j < nu; j++) for (let i = 0; i < nv; i++) { const a = j * (nv + 1) + i; I.push(a, a + 1, a + nv + 2, a, a + nv + 2, a + nv + 1); }
    return { pos, nrm, att: at, idx: n > 65535 ? new Uint32Array(I) : new Uint16Array(I), nv: n, ntri: I.length / 3, gl: null, gu: nu, gvv: nv, bb: [0, 0, 0, 0, 0, 0] };
  }
  /* rewrite a grid: f(u, v, out, j, i) its position; the normals from the grid (central differences, v wrapping), each turned to
     agree with hint(u, v, x, y, z) (a direction the surface faces); its bounds kept for the pass's box */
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
  /* a curved fang (or a small tooth) in a ring of radius R about the x axis (the axis the ring faces along): its root on the ring at
     angle a, pointing in toward the axis and forward (+x) by fw, hooking back toward the throat (-x) by hook; its length L, its
     root's half widths w (along the ring) and h (across); vA.z = along it (0 root .. 1 tip), vA.y = its flanks (an edge) */
  function fang(B, a, L, w, h, fw, hook, m, q, R, nu, nv) {
    R = R == null ? 1 : R; const e = [0, Math.cos(a), Math.sin(a)], tg = [0, -Math.sin(a), Math.cos(a)], b = vadd(vmul(e, R), [-0.04 * L, 0, 0]);
    const d0 = vnrm(vadd(vmul(e, -Math.cos(fw)), [Math.sin(fw), 0, 0])), d1 = vnrm(vadd(vmul(e, -Math.cos(hook)), [-Math.sin(hook), 0, 0]));
    const P1 = vadd(b, vmul(d0, L * 0.58)), P2 = vadd(P1, vmul(d1, L * 0.5)), bez = u => vadd(vadd(vmul(b, (1 - u) * (1 - u)), vmul(P1, 2 * u * (1 - u))), vmul(P2, u * u));
    B.surf((u, v) => { const c = bez(u), c2 = bez(Math.min(1, u + 0.02)), c1 = bez(Math.max(0, u - 0.02)), t = vnrm(vsub(c2, c1)), s2 = vnrm(vcross(t, tg)), ph = v * TAU, r = Math.pow(1 - u, 0.8) * (1 + 0.15 * sstep(0.12, 0, u)) + 0.01;
      const wv = w * r * Math.cos(ph), hv = h * r * Math.sin(ph) * (Math.sin(ph) > 0 ? 1 : 0.75);   // (a fang's front a little fuller than its back)
      return vadd(c, vadd(vmul(tg, wv), vmul(s2, hv))); }, nu || q(8), nv || q(9), () => m, { a: u => u, e: (u, v) => Math.pow(Math.abs(Math.cos(v * TAU)), 6), flip: true });
    return B; }
  // the body's vertices in the maw's frame: a unit direction and the ellipsoid's radius (fixed), the lobes' bulges (fixed, and their
  // swelling in two groups), the folds round the maw; written per frame in a few multiplies (BODYV)
  let BODYV = null;
  function bodyStatic(nu, nv) { const n = (nu + 1) * (nv + 1), L3 = new Float32Array(n * 3), D0 = new Float32Array(n), Ds = new Float32Array(n * 2), Dc = new Float32Array(n * 2), ao = new Float32Array(n), cr = new Float32Array(n);
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) { const u = j / nu, v = i / nv, k = j * (nv + 1) + i, psi = lerp(BODY.psi0, PI - 0.025, u), om = v * TAU, sp = Math.sin(psi);
      const l = [Math.cos(psi), sp * Math.cos(om), sp * Math.sin(om)], re = 1 / Math.sqrt((l[0] / BODY.rf) ** 2 + (l[1] / BODY.ru) ** 2 + (l[2] / BODY.rv) ** 2);
      L3[k * 3] = l[0] * re; L3[k * 3 + 1] = l[1] * re; L3[k * 3 + 2] = l[2] * re;
      let s = 0, ss0 = 0, sc0 = 0, ss1 = 0, sc1 = 0, cm = 0, cb = null; for (const Lb of LOBES) { const kk = 1 - (l[0] * Lb.d[0] + l[1] * Lb.d[1] + l[2] * Lb.d[2]);
        // (R13 AZA polish) a crown bulb: a rounded cap, the highest one wins (the creases fall where two meet: grapes, not a dome)
        if (Lb.cap) { const x = kk / Lb.w; if (x < 1) { const e = Lb.a * Math.pow(1 - x, 0.55); if (e > cm) { cm = e; cb = Lb; } } continue; }
        if (kk > Lb.w * 5) continue; const e = Lb.a * Math.exp(-kk / Lb.w); s += e; if (Lb.g) { ss1 += e * Math.cos(Lb.ph); sc1 += e * Math.sin(Lb.ph); } else { ss0 += e * Math.cos(Lb.ph); sc0 += e * Math.sin(Lb.ph); } }
      if (cb) { s += cm; if (cb.g) { ss1 += cm * Math.cos(cb.ph); sc1 += cm * Math.sin(cb.ph); } else { ss0 += cm * Math.cos(cb.ph); sc0 += cm * Math.sin(cb.ph); } }
      const dp = psi - BODY.psi0, wl = sstep(0.0, 0.3, dp);
      // the folds: rings of muscle round the maw (a sphincter), creases radiating from it, a few deep furrows over the mass
      const ring = 0.05 * Math.sin(dp * 23) * (1 - sstep(0.15, 0.75, dp)) * sstep(0.0, 0.12, dp);
      const rad = 0.06 * (Math.pow(Math.abs(Math.cos(om * 6 + dp * 2.4 + 0.5 * Math.sin(om * 2))), 0.5) - 0.65) * sstep(0.1, 0.45, dp) * (1 - sstep(1.0, 1.7, dp));
      const fur = -0.07 * Math.exp(-Math.pow(Math.sin(om * 2.5 + psi * 3.1 + 1.3) * 2.6, 2)) * sstep(0.6, 1.0, dp);
      D0[k] = wl * (s + ring + rad + fur); Ds[k * 2] = wl * ss0; Dc[k * 2] = wl * sc0; Ds[k * 2 + 1] = wl * ss1; Dc[k * 2 + 1] = wl * sc1;
      ao[k] = cl(0.55 + s * 2.6 + (rad + fur) * 4 + ring * 3 + 0.3 * sstep(0.12, 0.0, dp)); cr[k] = cl(s * 3.2); }
    // (R13 AZA polish) the creases between the bulbs: where the surface is hollow against its neighbours (its Laplacian) it is
    // shadowed and bruised; a bulb's crest is where it stands proud of them
    const W = nv + 1; for (let j = 1; j < nu; j++) for (let i = 0; i <= nv; i++) { const k = j * W + i, i0 = i > 0 ? i - 1 : nv - 1, i1 = i < nv ? i + 1 : 1;
      const lap = (D0[(j - 1) * W + i] + D0[(j + 1) * W + i] + D0[j * W + i0] + D0[j * W + i1]) * 0.25 - D0[k];
      ao[k] = cl(Math.min(ao[k] + 0.25, 1) - Math.max(0, lap) * 9); cr[k] = cl(Math.max(0, -lap) * 14 + cr[k] * 0.35); }
    return { nu, nv, L3, D0, Ds, Dc, ao, cr }; }
  function buildMeshes() {
    const DQ = lowFx() ? 0.62 : 1, q = n => Math.max(3, Math.round(n * DQ)), nb = () => GLM.builder(DQ), out = {};
    const NV = q(92), NB = q(46);
    /* ---- the living surfaces (rewritten every frame) ---- */
    BODYV = bodyStatic(NB, NV);
    out.body = grid(NB, NV, (u, v) => [M_FLESH, 0, 1]);
    { const M = out.body; for (let k = 0; k < M.nv; k++) { M.att[k * 3 + 1] = BODYV.cr[k]; M.att[k * 3 + 2] = BODYV.ao[k]; } }
    out.lip = grid(q(10), NV, (u, v) => [M_GUM, u, 1]);
    out.throat = grid(q(24), NV, (u, v) => [M_THROAT, v, u]);
    for (let i = 0; i < NT; i++) out['t' + i] = grid(q(34), q(16), (u, v) => [M_HIDE, v, u]);
    /* ---- the rings of fangs round the maw (each a mesh at unit ring radius facing +x; placed per frame at the ring's radius): the
       outer ring's great fangs lean out of the lips toward the viewer and hook in; the rings within, smaller, hook down the throat ---- */
    const RINGS = [{ n: 12, L: 0.62, w: 0.1, h: 0.08, fw: 0.95, hook: 0.5, m: M_FANG }, { n: 15, L: 0.5, w: 0.075, h: 0.062, fw: 0.55, hook: 0.6, m: M_FANG },
      { n: 17, L: 0.42, w: 0.07, h: 0.056, fw: 0.3, hook: 0.7, m: M_FANG }, { n: 15, L: 0.42, w: 0.075, h: 0.06, fw: 0.15, hook: 0.8, m: M_TOOTH }, { n: 11, L: 0.45, w: 0.085, h: 0.07, fw: 0.05, hook: 0.85, m: M_TOOTH }];
    RINGS.forEach((R, k) => { const B = nb(); for (let i = 0; i < R.n; i++) { const a = (i + (k % 2) * 0.5) / R.n * TAU, up = Math.sin(a), sz = (0.75 + 0.45 * hh(i, k + 3)) * (k === 0 ? 1 + 0.6 * Math.max(0, up) - 0.15 * Math.max(0, -up) : 1);   // (the upper fangs the longest, as the art)
        fang(B, a, R.L * sz, R.w * (0.85 + 0.3 * hh(i, k + 7)), R.h, R.fw + (hh(i, k) - 0.5) * 0.3, R.hook + (hh(k, i) - 0.5) * 0.3, R.m, q); }
      out['ring' + k] = B.done(); });
    /* ---- the core at the bottom of the throat: a lens facing +x, a turning spiral of embers round the void (1742.0) ---- */
    { const B = nb(); B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0, 0, 0]); B.ell([0, 0, 0], [1, 1, 0.3], M_CORE, { seg: q(32), rings: q(10), th1: PI / 2 }); B.pop(); out.core = B.done(); }
    /* ---- a tentacle's head (x along it from the neck 0 to the lips' crest ~0.92; neck radius 0.3): a swollen bulb of hide, a flaring
       bell of five fleshy petals of lip, the gums rolled inside it, the dark throat at its heart (1742.1); its teeth a ring of their own ---- */
    { const B = nb(), prof = [[0, 0.3], [0.12, 0.36], [0.28, 0.47], [0.45, 0.53], [0.6, 0.54], [0.72, 0.56], [0.84, 0.6], [0.92, 0.56], [0.95, 0.48]], prI = [[0.95, 0.48], [0.9, 0.42], [0.8, 0.39], [0.66, 0.36], [0.52, 0.3], [0.42, 0.22]], prT = [[0.42, 0.22], [0.34, 0.12], [0.28, 0.0]];
      const pr = (P, u) => { const f = u * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), w = f - i; return [lerp(P[i][0], P[i + 1][0], w), lerp(P[i][1], P[i + 1][1], w)]; };
      const sc = (v, k) => 1 + 0.13 * Math.cos(v * TAU * 5) * sstep(0.55, 1, k), xo = (v, k) => 0.06 * Math.cos(v * TAU * 5) * sstep(0.7, 1, k);
      B.surf((u, v) => { const [x, r] = pr(prof, u), s = sc(v, u) * (1 + 0.04 * Math.sin(u * 30) * (1 - u)); return [x + xo(v, u), Math.cos(v * TAU) * r * s, Math.sin(v * TAU) * r * s]; }, q(16), q(30), () => M_HIDE, { e: (u, v) => v, a: () => 1 });
      B.surf((u, v) => { const [x, r] = pr(prI, u), s = sc(v, 1 - u * 0.8); return [x + xo(v, 1 - u), Math.cos(v * TAU) * r * s, Math.sin(v * TAU) * r * s]; }, q(9), q(30), () => M_GUM, { e: u => 1 - u, a: () => 0.8, flip: true });
      B.surf((u, v) => { const [x, r] = pr(prT, u); return [x, Math.cos(v * TAU) * r, Math.sin(v * TAU) * r]; }, q(4), q(30), () => M_MTHR, { e: u => u, a: () => 1, flip: true });
      out.mouth = B.done(); }
    { const B = nb(); for (let i = 0; i < 12; i++) { const a = (i + 0.25) / 12 * TAU, sz = 0.8 + 0.45 * hh(i, 41) + (i % 3 === 0 ? 0.35 : 0); fang(B, a, 0.31 * sz, 0.058, 0.048, 0.78, 0.5, M_FANG, q, 0.41, q(5), q(6)); }
      for (let i = 0; i < 10; i++) { const a = (i + 0.7) / 10 * TAU; B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [-0.1, 0, 0]); fang(B, a, 0.2, 0.04, 0.034, 0.3, 0.7, M_TOOTH, q, 0.33, q(4), q(5)); B.pop(); }
      out.mteeth = B.done(); }
    /* ---- the shield (phase II): a membrane round the body (unit sphere, 1743) ---- */
    { const B = nb(); B.ell([0, 0, 0], [1, 1, 1], M_SHIELD, { seg: q(40), rings: q(24) }); out.shield = B.done(); }
    /* ---- the bound pair (phase II): the Devouring Colossus and the Leech Horror ---- */
    { const B = nb(), lump = (x, y, z) => 1 + 0.12 * Math.sin(x * 5.1 + 1.3) * Math.sin(y * 4.7 + 0.4) * Math.sin(z * 4.3 + 2.2) + 0.07 * Math.sin(x * 11 + y * 9 + z * 7);
      // the Colossus: a hulking mound (x forward), a vast mouth across its front, four stubby legs, a row of ridged humps on its back
      B.surf((u, v) => { const th = u * PI, ph = v * TAU, s = Math.sin(th), x0 = Math.cos(th), y0 = s * Math.cos(ph), z0 = s * Math.sin(ph), k = lump(x0, y0, z0);
        return [x0 * 1.05 * k, y0 * 0.95 * k, z0 * 0.85 * k + 0.85]; }, q(22), q(30), (u, v) => M_ADD, { e: (u, v) => 0.0, a: (u, v) => 1, flip: true });
      for (let i = 0; i < 4; i++) { const sx = i < 2 ? 0.45 : -0.45, sy = i % 2 ? 0.6 : -0.6; B.tube([sx, sy, 0.5], [sx * 1.15, sy * 1.25, 0.02], 0.26, 0.2, M_ADD, { seg: q(10), cap0: false, cap1: 'round' }); }
      for (let i = 0; i < 4; i++) B.ell([-0.55 + i * 0.32, 0, 1.55 - Math.abs(i - 1.5) * 0.08], [0.2, 0.26, 0.22], M_ADD, { seg: q(10), rings: q(6) });
      out.colossus = B.done(); }
    { const B = nb(); B.surf((u, v) => { const th = v * TAU, k = Math.sin(PI * (0.08 + 0.84 * u)) * (1 + 0.06 * Math.sin(u * 30)); return [lerp(-0.45, 0.45, u), Math.cos(th) * 0.42 * k, Math.sin(th) * 0.36 * k]; }, q(10), q(16), () => M_ADD, { e: (u, v) => v, a: u => u });
      out.seg = B.done(); }
    { const B = nb(); B.sph([0, 0, 0], 1, M_BEAD, q(12)); out.bead = B.done(); }
    return out; }

  /* ================= the shapes the frame's grids follow ================= */
  /* a direction about the maw's axis (A, U east, V up): ψ from the axis, ω round it from U toward V */
  let AX = AX0, AU = [1, 0, 0], AV = vnrm(vcross(AX0, [1, 0, 0]));
  function setAxis(A) { AX = vnrm(A); AU = vnrm(vcross([0, 0, 1], AX)); if (vdot(AU, [1, 0, 0]) < 0) AU = vmul(AU, -1); AV = vnrm(vcross(AX, AU)); if (AV[2] < 0) AV = vmul(AV, -1); }
  setAxis(AX0);
  function dirOf(psi, om) { const s = Math.sin(psi), c = Math.cos(psi), co = Math.cos(om), so = Math.sin(om); return [AX[0] * c + (AU[0] * co + AV[0] * so) * s, AX[1] * c + (AU[1] * co + AV[1] * so) * s, AX[2] * c + (AU[2] * co + AV[2] * so) * s]; }
  // the ellipsoid's radius along a maw-frame direction
  const rLoc = (psi, om) => { const s = Math.sin(psi), l0 = Math.cos(psi), l1 = s * Math.cos(om), l2 = s * Math.sin(om); return 1 / Math.sqrt((l0 / BODY.rf) ** 2 + (l1 / BODY.ru) ** 2 + (l2 / BODY.rv) ** 2); };

  /* ================= the rig: everything placed for one pose =================
     The pose (from the fight, R13_AZA): { t, rise 0..1, dead 0..1, open (the maw 0.7..1.35), inhale 0..1, blast 0..1, glow, shield 0..1, yaw,
     intens (the contractions 1 calm .. 2 Eternal Chaos), flash, tent: [ { k (0 rest .. 1 its act), q [x, y, z] its target (model), mode
     'strike' | 'sweep' | 'hover' | 'wind', open, glow, gulp (0..1 a bulge of stolen life running home, -1 none), bite } ] } */
  const SP_N = 35;   // (rings along a tentacle)
  /* (R13 AZA polish) the whole body moves with weight: a slow uneven drift (drift), rolling into the way it drifts and pitching as it
     rises and sinks; the fight's lean (P.lean, -1 west .. 1 east: it shifts its mass over the side it strikes), the maw's pull back
     before it fires (P.pull 0..1: the mass draws back and up, the lips purse) and its recoil after (P.recoil, a damped swing: thrown
     back, the axis tipped up), the blast's lunge (P.blast) */
  const DR = [0, 0, 0];
  function rig(P) {
    const t = P.t || 0, rise = P.rise == null ? 1 : P.rise, dead = P.dead || 0, it = P.intens || 1, ca = calm() ? 0.5 : 1, live = 1 - dead;
    const pull = cl(P.pull || 0) * live, rec = (P.recoil || 0) * live, lean = cl(P.lean || 0, -1, 1) * live, bl = P.blast || 0, k5 = 1 + 0.35 * cl(it - 1);
    const d = drift(t, ca * k5, DR), v = driftV(t, ca * k5);
    const C = [BODY.c[0] + d[0] * live + lean * 0.75, BODY.c[1] + d[1] * live, BODY.c[2] + d[2] * live - (1 - rise) * 11 - dead * dead * 10 + bl * 0.15 + pull * 0.35 - Math.abs(lean) * 0.12];
    const yw = P.yaw || 0, A0 = [AX0[0] * Math.cos(yw) - AX0[1] * Math.sin(yw), AX0[0] * Math.sin(yw) + AX0[1] * Math.cos(yw), AX0[2]];
    const A = vnrm(vadd(A0, [Math.sin(t * 0.31) * 0.05 * ca + 0.05 * Math.sin(t * 0.43) * ca + v[0] * 0.12 + lean * 0.08, 0, -(P.inhale || 0) * 0.05 - dead * 0.5 + pull * 0.16 + rec * 0.2 - v[2] * 0.25 - bl * 0.05]));
    // back along the maw's axis as it draws breath, forward in the blast, thrown back by the recoil
    const back = -pull * 0.85 + bl * 0.4 - rec * 0.7; C[0] += A[0] * back; C[1] += A[1] * back; C[2] += A[2] * back;
    setAxis(A);
    // its roll: into its drift and its lean (the frame turned about the maw's axis)
    const roll = (-v[0] * 0.42 - lean * 0.14) * live; if (Math.abs(roll) > 1e-4) { const Rr = rotAxis(AX, roll); AU = mv(Rr, AU); AV = mv(Rr, AV); }
    const open = (P.open == null ? 1 : P.open) * (1 - dead * 0.45) * (1 - pull * 0.28), br = 1 + 0.022 * Math.sin(t * 1.25) * ca * it - (P.inhale || 0) * 0.035 + bl * 0.05 - pull * 0.03 + rec * 0.02;
    // its sag: squashed a little as it sinks (velocity down), stretched as it rises; heavier in the recoil
    const sq = cl(-v[2] * 0.12 * live + rec * 0.03, -0.05, 0.06);
    return { t, C, A, open, br, it, ca, rise, dead, P, ax: AX, au: AU, av: AV, sq, d: [d[0], d[1], d[2]], k5, lean, pull, rec }; }
  // the sag about the body's centre (world z squashed by sq, the girth eased out to keep its volume)
  function sqz(R, o) { const s = R.sq; if (!s) return o; const C = R.C; o[0] = C[0] + (o[0] - C[0]) * (1 + s * 0.5); o[1] = C[1] + (o[1] - C[1]) * (1 + s * 0.5); o[2] = C[2] + (o[2] - C[2]) * (1 - s); return o; }
  const sqzM = (R, M) => (R.sq ? M3([M.x[0] * (1 + R.sq * 0.5), M.x[1] * (1 + R.sq * 0.5), M.x[2] * (1 - R.sq)], [M.y[0] * (1 + R.sq * 0.5), M.y[1] * (1 + R.sq * 0.5), M.y[2] * (1 - R.sq)], [M.z[0] * (1 + R.sq * 0.5), M.z[1] * (1 + R.sq * 0.5), M.z[2] * (1 - R.sq)]) : M);
  /* the body: the static shape in the maw's frame (BODYV) swelling and contracting: the lobes in two groups, waves running out from the maw */
  function bodySet(R, M) { const B = BODYV, n = B.nu, nv = B.nv, t = R.t, it = R.it * R.ca, amp = 0.32 * it, s0 = Math.sin(t * 0.9), c0 = Math.cos(t * 0.9), s1 = Math.sin(t * 1.37 + 1), c1 = Math.cos(t * 1.37 + 1), C = R.C;
    const w1 = 0.028 * it, w2 = 0.013 * it, f1 = t * 1.7, f2 = t * 2.9;
    gridSet(M, (u, v, o, j, i) => { const k = j * (nv + 1) + i, psi = lerp(BODY.psi0, PI - 0.025, u), om = v * TAU;
      const wave = (w1 * Math.sin(f1 - psi * 4.2) + w2 * Math.sin(f2 - psi * 7 + om * 2)) * sstep(0, 0.15, u);
      const r = R.br * (1 + B.D0[k] + amp * (s0 * B.Ds[k * 2] + c0 * B.Dc[k * 2] + s1 * B.Ds[k * 2 + 1] + c1 * B.Dc[k * 2 + 1]) + wave), l0 = B.L3[k * 3] * r, l1 = B.L3[k * 3 + 1] * r, l2 = B.L3[k * 3 + 2] * r;
      o[0] = C[0] + AX[0] * l0 + AU[0] * l1 + AV[0] * l2; o[1] = C[1] + AX[1] * l0 + AU[1] * l1 + AV[1] * l2; o[2] = C[2] + AX[2] * l0 + AU[2] * l1 + AV[2] * l2; sqz(R, o); },
      (u, v, x, y, z) => [x - C[0], y - C[1], z - C[2]]); }
  /* the rim of the maw at ω (where the body's surface ends), as (ρ off the axis, a along it) about the body's centre */
  function rimAt(R, v) { const key = Math.round(v * 4096), c = R.rimC || (R.rimC = {}); let r = c[key]; if (r) return r; const psi = BODY.psi0, rr = rLoc(psi, v * TAU) * R.br; return (c[key] = [rr * Math.sin(psi), rr * Math.cos(psi)]); }
  /* the lips: rolled over and in from the rim; u 0 the rim .. 1 their inner edge; open widens their inner edge; they quiver while it inhales */
  const LIPQ = [0, 0, 0];
  function lipPt(R, u, v, o, raw) { const om = v * TAU, [rho, a] = rimAt(R, v), lr = (0.46 + 0.06 * Math.sin(om * 5 + 1) + 0.04 * Math.sin(om * 11) + 0.06 * Math.pow(Math.abs(Math.sin(om * 17 + u * 2)), 3) * Math.sin(PI * u) - 0.03 * Math.pow(Math.abs(Math.sin(om * 29)), 8)) * (1.12 - 0.22 * R.open) * (1 + (R.P.inhale || 0) * 0.07 * Math.sin(R.t * 31 + om * 7) * R.ca);
    const th = lerp(-0.35, PI + 0.6, u), rc = rho - lr * Math.cos(-0.35), ac = a - lr * Math.sin(-0.35) * 1.15, rr = rc + lr * Math.cos(th), aa = ac + lr * Math.sin(th) * 1.15;
    const e = [AU[0] * Math.cos(om) + AV[0] * Math.sin(om), AU[1] * Math.cos(om) + AV[1] * Math.sin(om), AU[2] * Math.cos(om) + AV[2] * Math.sin(om)]; o[0] = R.C[0] + AX[0] * aa + e[0] * rr; o[1] = R.C[1] + AX[1] * aa + e[1] * rr; o[2] = R.C[2] + AX[2] * aa + e[2] * rr; if (!raw) sqz(R, o); }
  function lipIn(R, v) { const key = Math.round(v * 4096), c = R.lipC || (R.lipC = {}); let r = c[key]; if (r) return r; lipPt(R, 1, v, LIPQ, true); const p = vsub(LIPQ, R.C), a = vdot(p, AX), rho = vlen(vsub(p, vmul(AX, a))); return (c[key] = [rho, a]); }
  /* the throat: a funnel of spiral ridges turning like a vortex, down to the core; u 0 the lips .. 1 the core */
  const DEPTH = 3.1;
  function throatPt(R, u, v, o) { const [ri, ai] = lipIn(R, v), t = R.t, spin = t * (0.3 + 0.6 * (R.P.inhale || 0)) * R.ca, om = v * TAU + Math.pow(u, 1.3) * 2.2 + spin * u;
    const rid = 1 + (0.1 * Math.sin(om * 7 - u * 12) + 0.05 * Math.sin(om * 13 + u * 7)) * Math.sin(PI * Math.min(1, u * 1.1));
    const rho = ri * (0.24 + 0.76 * Math.pow(1 - u, 1.15)) * rid * (0.92 + 0.08 * R.open), aa = ai - DEPTH * Math.pow(u, 0.85), e = [AU[0] * Math.cos(om) + AV[0] * Math.sin(om), AU[1] * Math.cos(om) + AV[1] * Math.sin(om), AU[2] * Math.cos(om) + AV[2] * Math.sin(om)];
    o[0] = R.C[0] + AX[0] * aa + e[0] * rho; o[1] = R.C[1] + AX[1] * aa + e[1] * rho; o[2] = R.C[2] + AX[2] * aa + e[2] * rho; sqz(R, o); }
  // the throat's radius and depth at u (its mean over ω), for the rings of fangs
  function throatAt(R, u) { const [ri, ai] = lipIn(R, 0.25), [ri2] = lipIn(R, 0.75), r0 = (ri + ri2) / 2; return [r0 * (0.24 + 0.76 * Math.pow(1 - u, 1.15)) * (0.92 + 0.08 * R.open), ai - DEPTH * Math.pow(u, 0.85)]; }

  /* ---- a tentacle: its spine (a curve from its root on the body, rested or sent to its target), its rings (radius), its frames ---- */
  function bez3(p0, p1, p2, p3, u) { const a = 1 - u; return [a * a * a * p0[0] + 3 * a * a * u * p1[0] + 3 * a * u * u * p2[0] + u * u * u * p3[0], a * a * a * p0[1] + 3 * a * a * u * p1[1] + 3 * a * u * u * p2[1] + u * u * u * p3[1], a * a * a * p0[2] + 3 * a * a * u * p1[2] + 3 * a * u * u * p2[2] + u * u * u * p3[2]]; }
  const SPB = []; for (let i = 0; i < 56; i++) SPB.push([0, 0, 0]);
  function spine(R, i) { const D = TENT[i], St = (R.P.tent && R.P.tent[i]) || {}, t = R.t, ca = R.ca, it = R.it;
    const d = dirOf(D.psi, D.om), rr = rLoc(D.psi, D.om) * R.br * 0.9, root = vadd(R.C, vmul(d, rr)), unf = R.rise, limp = R.dead;
    // rest: out and round in an S, its mouth turned toward the viewer, swaying; while rising, coiled against the body; dying, hanging limp
    const ph = t * (0.5 + 0.06 * i) + i * 1.7, amp = ca * (0.7 + 0.5 * (it - 1)) * (R.P.still ? 0 : 1), sw = [Math.sin(ph) * 0.8 * amp, Math.cos(ph * 0.8) * 0.5 * amp, Math.sin(ph * 1.3) * 0.7 * amp];
    // (R13 AZA polish) the tip trails the body: its own drift taken D.lag seconds ago, a third of the fight's quick shifts (lean, pull,
    // recoil), all of the rise and the fall; the root goes with the body at once, so each tentacle bends as the mass moves
    const live = 1 - limp, dl = drift(t - D.lag, ca * (R.k5 || 1)), bz = -(1 - R.rise) * 11 - R.dead * R.dead * 10;
    let tip = vadd(D.rest, sw); for (let q = 0; q < 3; q++) { const tr = R.C[q] - BODY.c[q] - R.d[q] * live - (q === 2 ? bz : 0); tip[q] += dl[q] * live + tr * 0.32 + (q === 2 ? bz : 0); }
    let look = vnrm(D.look); tip = vlerp(vadd(root, vmul(d, 1.8)), tip, unf); look = vnrm(vlerp(d, look, unf));
    if (limp > 0) { tip = vlerp(tip, [D.rest[0] * 0.75, D.rest[1] * 0.4, R.C[2] - 6], limp); look = vnrm(vlerp(look, [0, 0, -1], limp)); }
    let p1 = vadd(root, vadd(vmul(d, D.L * 0.34), [0, 0, 0.6])), p2 = vsub(tip, vmul(look, D.L * 0.3));
    p2 = vadd(p2, [D.curl * 0.9 * Math.sin(ph * 0.7) * ca, 0, 0.4]);
    // its act: to the target (a strike rears over it and comes down, a sweep lies along the ground, a hover hangs over it, a wind-up rears back)
    const k = cl(St.k || 0);
    if (k > 0 && St.q) { const Q = St.q, mode = St.mode || 'strike'; let tq = Q, q2;
      if (mode === 'sweep') { const rad = vnrm([Q[0], Q[1], 0]); q2 = vadd(Q, vadd(vmul(rad, -D.L * 0.32), [0, 0, 0.9])); tq = [Q[0], Q[1], Q[2] + 0.45]; }
      else if (mode === 'hover') { q2 = vadd(Q, [0, -1.0, 2.8]); tq = [Q[0], Q[1], Q[2] + (Q[2] > 0.1 ? 0 : 2.2)]; }
      else if (mode === 'wind') { tq = vadd(root, vadd(vmul(d, D.L * 0.42), [0, -1.4, 3.8])); q2 = vadd(tq, [0, 0.6, -1.8]); }
      else { q2 = vadd(Q, [0, -0.5, 3.8]); tq = [Q[0], Q[1], Q[2] + 0.55]; }
      tip = vlerp(tip, tq, k); p2 = vlerp(p2, q2, k); p1 = vlerp(p1, vadd(root, vadd(vmul(d, D.L * 0.3), [0, 0, 1.4])), k * 0.6); }
    for (let j = 0; j < 56; j++) { const u = j / 55, p = bez3(root, p1, p2, tip, u), wv = Math.sin(u * 8 - t * (1.5 + 0.2 * i) + i) * 0.42 * u * (1 - u * 0.55) * (1 - k * 0.85) * ca * it * (1 - limp * 0.5); const s = SPB[j]; s[0] = p[0] + wv * D.curl; s[1] = p[1] + wv * 0.4; s[2] = p[2] + wv * 0.6; }
    // resampled by length to the rings
    const cum = [0]; for (let j = 1; j < 56; j++) cum.push(cum[j - 1] + vlen(vsub(SPB[j], SPB[j - 1]))); const Ltot = cum[55], pts = [];
    let jj = 0; for (let n = 0; n < SP_N; n++) { const s = Ltot * n / (SP_N - 1); while (jj < 54 && cum[jj + 1] < s) jj++; const w = cl((s - cum[jj]) / Math.max(1e-6, cum[jj + 1] - cum[jj])); pts.push(vlerp(SPB[jj], SPB[jj + 1], w)); }
    // parallel-transported frames (its underside kept toward the ground where it can be)
    const T = [], Nn = [], Bn = []; for (let n = 0; n < SP_N; n++) T.push(vnrm(vsub(pts[Math.min(SP_N - 1, n + 1)], pts[Math.max(0, n - 1)])));
    let nn = vcross(T[0], vcross([0, 0, -1], T[0])); nn = vlen(nn) < 1e-3 ? vnrm(vcross(T[0], [1, 0, 0])) : vnrm(nn);
    for (let n = 0; n < SP_N; n++) { if (n) { const ax = vcross(T[n - 1], T[n]), s = vlen(ax); if (s > 1e-6) nn = mv(rotAxis(ax, Math.asin(Math.min(1, s))), nn); nn = vnrm(vsub(nn, vmul(T[n], vdot(nn, T[n])))); } Nn.push(nn); Bn.push(vcross(T[n], nn)); }
    // the radius: thick at the root, tapering, swelling into the neck under the head; a gulp of stolen life swelling as it runs home
    const g = St.gulp == null ? -1 : St.gulp, rad = []; for (let n = 0; n < SP_N; n++) { const u = n / (SP_N - 1); let r = D.r0 * (1 - 0.6 * Math.pow(u, 0.8)) * (1 + 0.16 * sstep(0.78, 1, u)) * (1 - 0.05 * Math.pow(Math.abs(Math.sin(u * PI * 11)), 10)) * (1 + 0.12 * sstep(0.08, 0, u)) * (1 + 0.04 * Math.sin(u * 23 + i));
      if (g >= 0) r *= 1 + 0.45 * Math.exp(-Math.pow((u - (1 - g)) / 0.06, 2)); r *= 1 + (St.wind || 0) * 0.07 * Math.sin(t * 20 + u * 9); rad.push(r * (1 - limp * 0.15)); }
    const mScale = rad[SP_N - 1] / 0.3 * 1.18 * (1 + 0.1 * (St.glow || 0));
    return { pts, T, N: Nn, B: Bn, rad, root, tip: pts[SP_N - 1], mScale, D, St }; }
  function tentPt(S, u, v, o) { const f = u * (SP_N - 1), n = Math.min(SP_N - 2, Math.floor(f)), w = f - n, a = v * TAU, r = lerp(S.rad[n], S.rad[n + 1], w), p = vlerp(S.pts[n], S.pts[n + 1], w), N = S.N[n], B = S.B[n], fl = 1 - 0.14 * Math.pow(Math.max(0, Math.cos(a)), 2);   // (its underside (toward N, the ground) a little flattened)
    o[0] = p[0] + (N[0] * Math.cos(a) * fl + B[0] * Math.sin(a)) * r; o[1] = p[1] + (N[1] * Math.cos(a) * fl + B[1] * Math.sin(a)) * r; o[2] = p[2] + (N[2] * Math.cos(a) * fl + B[2] * Math.sin(a)) * r; }

  /* (R13 AZA polish) a tentacle mouth's own life (no two alike, none on a shared beat): its breathing (open), a quick gape now and
     then (snap), its lips flexed unevenly (asym), its head turned about its neck (twist) */
  function mouthFlex(R, i) { const t = R.t, ca = R.ca, f1 = Math.sin(t * (0.83 + 0.11 * i) + i * 2.1), f2 = Math.sin(t * (1.9 + 0.17 * i) + i * 0.7), sn = Math.pow(Math.max(0, Math.sin(t * (0.47 + 0.071 * i) + i * 1.3)), 16) * ca;
    return { open: 0.58 + (0.22 * f1 + 0.08 * f2) * ca + 0.55 * sn, snap: sn, f2, asym: 0.13 * Math.sin(t * (1.3 + 0.1 * i) + i) * ca, twist: 0.35 * Math.sin(t * (0.5 + 0.06 * i) + i * 1.9) * ca }; }
  /* ================= the frame's items ================= */
  const BX = { R: null };
  function items(P) {
    const R = rig(P), ME = MESH, list = [], occ = [], fl = P.flash > 0 ? 1 : 0, dead = R.dead, g0 = P.glow || 0, ph5 = cl((R.it - 1));
    const I = (part, mesh, Rm, o, ex) => { const itm = Object.assign({ part, mesh, R: Rm, o, s: 1, al: 1, glow: 0, glow2: fl * 0.8, spill: 0, kind: 0, fx: dead, wear: 0.5 }, ex || {}); list.push(itm); return itm; };
    // the living surfaces
    bodySet(R, ME.body);
    gridSet(ME.lip, (u, v, o) => lipPt(R, u, v, o), (u, v, x, y, z) => { const p = [x - R.C[0], y - R.C[1], z - R.C[2]], a = vdot(p, AX), rd = vnrm(vsub(p, vmul(AX, a))); return u < 0.45 ? vadd(vmul(AX, 0.7), rd) : vadd(vmul(rd, -1), vmul(AX, 0.4)); });
    gridSet(ME.throat, (u, v, o) => throatPt(R, u, v, o), (u, v, x, y, z) => { const p = [x - R.C[0], y - R.C[1], z - R.C[2]], a = vdot(p, AX); return vadd(vmul(vnrm(vsub(p, vmul(AX, a))), -1), vmul(AX, 0.3)); });
    const Rid = I3(), gB = (0.12 + 0.3 * ph5 + 0.35 * (P.inhale || 0)) * (1 - dead);
    I('body', ME.body, Rid, [0, 0, 0], { glow: gB, kind: R.it, wear: 0.31 });
    I('lip', ME.lip, Rid, [0, 0, 0], { glow: gB, wear: 0.47 });
    I('throat', ME.throat, Rid, [0, 0, 0], { glow: (0.45 + 1.5 * (P.inhale || 0) + 0.8 * g0 + 1.2 * (P.blast || 0) + 0.4 * ph5) * (1 - dead), outline: false, wear: 0.6 });
    // the core, the rings of fangs (turning against each other, a vortex)
    const FR = M3(AX, AU, AV), spin = R.t * 0.16 * R.ca * (1 + (P.inhale || 0) * 3), [cR0, cA] = throatAt(R, 1);
    I('core', ME.core, sqzM(R, colsK(FR, cR0 * 1.6, cR0 * 1.6, cR0 * 1.6)), sqz(R, vadd(R.C, vmul(AX, cA + 0.06))), { glow: (0.7 + 1.4 * (P.inhale || 0) + g0 + 1.5 * (P.blast || 0) + 0.5 * ph5) * (1 - dead * 0.9), outline: false, kind: R.it, wear: 0.2 });
    const RD = [0.03, 0.2, 0.4, 0.6, 0.8], chomp = 1 + (P.blast || 0) * 0.1 - (P.inhale || 0) * 0.05;
    for (let k = 0; k < 5; k++) { const [rr, aa] = throatAt(R, RD[k]), rot = rotAxis(AX, (k % 2 ? -1 : 1) * spin * (1 + k * 0.35) + k * 0.3 + (k ? 0 : Math.sin(R.t * 0.5) * 0.04));
      const Rk = mm(rot, colsK(FR, rr, rr * chomp, rr * chomp));
      I('ring' + k, ME['ring' + k], sqzM(R, Rk), sqz(R, vadd(R.C, vmul(AX, aa + (k === 0 ? 0.12 : 0)))), { wear: 0.13 * k + 0.1, glow: (P.inhale || 0) * 0.3, fx: dead }); }
    occ.push([R.C, 2.7]);
    // the tentacles and their heads
    const sp = []; for (let i = 0; i < NT; i++) { const S = spine(R, i); sp.push(S); gridSet(ME['t' + i], (u, v, o) => tentPt(S, u, v, o), (u, v, x, y, z) => { const n = Math.round(u * (SP_N - 1)), p = S.pts[n]; return [x - p[0], y - p[1], z - p[2]]; });
      const St = S.St, gl = (St.glow || 0) * (1 - dead), F = mouthFlex(R, i), mo = St.open == null ? F.open : St.open + 0.06 * F.f2, bite = St.bite || 0;
      I('t' + i, ME['t' + i], Rid, [0, 0, 0], { glow: gl * 0.6, kind: St.gulp == null ? -1 : St.gulp, wear: 0.11 * i + 0.05 });
      // (R13 AZA polish) each mouth its own: breathing on its own beat, its lips flexing unevenly (its two spans apart), a quick gape
      // now and then, the head turning about its neck, thrust a little forward as it gapes
      const n1 = SP_N - 1, X = S.T[n1], Fm = mm(M3(X, S.N[n1], S.B[n1]), rotAxis([1, 0, 0], F.twist)), s = S.mScale, op = cl(0.55 + 0.55 * mo - 0.5 * bite, 0.38, 1.45), tipP = vsub(S.tip, vmul(X, (0.04 - 0.14 * F.snap) * s));
      const opN = op * (1 + F.asym), opB = op * (1 - F.asym);
      I('m' + i, ME.mouth, colsK(Fm, s, s * opN, s * opB), tipP, { glow: 0.3 + gl * 1.6 + 0.25 * F.snap, wear: 0.07 * i + 0.3 });
      I('mt' + i, ME.mteeth, mm(colsK(Fm, s, s * opN, s * opB), rotAxis([1, 0, 0], R.t * 0.3 * (i % 2 ? 1 : -1) * R.ca)), vadd(tipP, vmul(X, 0.8 * s)), { wear: 0.05 * i + 0.4, glow: gl * 0.3 });
      if (i < 6) occ.push([S.pts[Math.round(SP_N * 0.3)], S.D.r0 * 0.85]); }
    // stolen life: beads of light inside the tentacles running home
    for (let i = 0; i < NT; i++) { const S = sp[i], g = S.St.gulp; if (!(g >= 0)) continue; const n = Math.round((1 - g) * (SP_N - 1)), p = S.pts[n], r = S.rad[n] * 0.62;
      I('bead' + i, ME.bead, colsK(I3(), r, r, r), p, { glow: 1.4, outline: false, al: 0.85 }); }
    // the shield
    if ((P.shield || 0) > 0.01) { const sh = P.shield, s = 1 + 0.015 * Math.sin(R.t * 3.1); I('shield', ME.shield, colsK(I3(), 4.6 * s, 4.0 * s, 4.3 * s), vadd(R.C, [0, 0.35, 0.1]), { al: 0.55 * sh, glow: sh, outline: false, kind: P.shieldHit || 0, wear: 0.5 }); }
    BX.R = R; BX.sp = sp;
    return { list, occ, R, sp }; }

  /* ================= drawing: one GPU pass, one drawImage ================= */
  let NOGL = false, GLFAIL = 0, GLRETRY = 0, GLLAST = 0; const GLI = [], GLJ = [], OCC = new Float32Array(48); const INFO = { ms: 0, n: 0, box: null, items: 0 };
  const glFail = () => { const t = nowMs(); if (t - GLLAST > 20000) GLFAIL = 0; GLLAST = t; GLFAIL++; if (GLFAIL >= 3) NOGL = true; else GLRETRY = t + 1500; };
  function on() { if (NOGL || (GLRETRY && nowMs() < GLRETRY) || typeof GLM === 'undefined' || win('__AZA_GL') === 0 || !GLM.ok()) return false; if (GLM.soft && !win('__AZA_GL')) return false;
    if (!MESH) { try { const t0 = nowMs(); MESH = buildMeshes(); MESH_MS = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('Azathoth: meshes', e); return false; } } return true; }
  const fg = () => { try { if (win('__AZA_FX') === 0) return null; const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  /* a view: the model's frame about (x, y) at screen (X0, Y0), k px a tile */
  const view = (X0, Y0, k) => ({ X0, Y0, k, toS: p => [X0 + p[0] * k, Y0 + (p[1] * GY - p[2] * ZK) * k] });
  // the bounds of an item (a rigid mesh: its bounding box placed; a living grid: its own)
  const MB = new Map();
  function meshBox(M) { let b = MB.get(M); if (b) return b; const p = M.pos; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
    b = [x0, y0, z0, x1, y1, z1]; MB.set(M, b); return b; }
  function pass(c, V, list, occ, o) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    // (R13 AZA polish: the studio's turned views) the whole model and its light turned about the vertical through o.pivot by o.rotZ
    const rz = o.rotZ || 0, zc = Math.cos(rz), zs = Math.sin(rz), pv = o.pivot || BODY.c, RZd = v => (rz ? [v[0] * zc - v[1] * zs, v[0] * zs + v[1] * zc, v[2]] : v), RZ = v => (rz ? vadd(RZd(vsub(v, [pv[0], pv[1], 0])), [pv[0], pv[1], 0]) : v);
    for (const it of list) { if (!(it.al > 0.004)) continue; const M = it.mesh, live = !!M.gu, b = live ? M.bb : meshBox(M);
      for (let q = 0; q < 8; q++) { const lc = [q & 1 ? b[3] : b[0], q & 2 ? b[4] : b[1], q & 4 ? b[5] : b[2]], w = RZ(live ? lc : vadd(it.o, mv(it.R, lc))), s = V.toS(w);
        if (s[0] < bx0) bx0 = s[0]; if (s[0] > bx1) bx1 = s[0]; if (s[1] < by0) by0 = s[1]; if (s[1] > by1) by1 = s[1]; } }
    if (!(bx1 > bx0)) return false; bx0 -= 3; by0 -= 3; bx1 += 3; by1 += 3;
    const m0 = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__AZA_GLHQ'), dev = (m0 ? Math.max(0.25, Math.hypot(m0.a, m0.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const cap = o.cap || 1700, scl = Math.min(1, cap / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0, LT = o.light || LIGHT;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * k / bw, 2 * (V.X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (V.Y0 - by0) / bh], v: PD, lk: RZd(LT.lk), ls: RZd(LT.ls), lr: RZd(LT.lr), up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, 1.05 * (W / bw)), outlineCol: OUTC, keep: 1 };
    if (occ && occ.length && !lowFx()) { let n2 = 0; for (const [p0, r] of occ) { if (n2 >= 12) break; const p = RZ(p0); OCC[n2 * 4] = p[0]; OCC[n2 * 4 + 1] = p[1]; OCC[n2 * 4 + 2] = p[2]; OCC[n2 * 4 + 3] = r; n2++; } S.occ = OCC; S.nocc = n2; }
    let n = 0; const items2 = GLJ; items2.length = 0;
    for (const it of list) { const al = it.al == null ? 1 : it.al; if (!(al > 0.004)) continue; const Rw = rz ? M3(RZd(it.R.x), RZd(it.R.y), RZd(it.R.z)) : it.R, Tt = RZ(it.o), s2 = it.s || 1;
      const g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = it.mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s2; g.R1[i] = Rw.y[i] * s2; g.R2[i] = Rw.z[i] * s2; g.T[i] = Tt[i]; }
      g.alpha = al; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = it.spill || 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.5 : it.wear; g.fx = it.fx || 0; g.outline = it.outline; g.d = vdot(Tt, PD) + (it.mesh.gu ? (it.mesh.bb[1] + it.mesh.bb[4]) * 0.5 * PD[1] + (it.mesh.bb[2] + it.mesh.bb[5]) * 0.5 * PD[2] : 0); items2.push(g); }
    items2.sort((p, q) => (p.alpha > 0.995 ? 0 : 1) - (q.alpha > 0.995 ? 0 : 1) || (p.alpha > 0.995 ? 0 : p.d - q.d));
    const t0 = nowMs(), cvs = GLM.render(W, H, S, items2); if (!cvs) return false;
    if (o.into) o.into(cvs, W, H, bx0, by0, bw, bh); else c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh);
    INFO.ms = INFO.ms * 0.9 + (nowMs() - t0) * 0.1; INFO.n++; INFO.box = [W, H]; INFO.items = items2.length; return true; }
  /* the boss at screen (X0, Y0) (its ground point), k px a tile, for the pose P: true if drawn on the GPU */
  let LAST = null;
  function draw(c, P, X0, Y0, k, o2) { if (!on()) return false; let ok = false;
    try { const F = items(P), V = view(X0, Y0, k); LAST = { F, V }; ok = pass(c, V, F.list, F.occ, Object.assign({ t: P.t, res: lowFx() ? 0.72 : 1, cap: lowFx() ? 1200 : 1700 }, o2 || null)); }
    catch (e) { glFail(); if (typeof console !== 'undefined') console.warn('Azathoth: draw', e); ok = false; }
    return ok; }
  /* the rig without drawing (the fight's anchors, the 2D picture, a frame the GPU is not drawing) */
  function pose(P) { const R = rig(P), sp = []; for (let i = 0; i < NT; i++) sp.push(spine(R, i)); return { R, sp }; }
  /* where things are, in model coordinates: the maw's centre and its core, each tentacle's mouth */
  function anchors(P) { const Q = P ? pose(P) : LAST ? { R: LAST.F.R, sp: LAST.F.sp } : null; if (!Q) return null; const R = Q.R;
    const [ri, ai] = throatAt(R, 0), maw = vadd(R.C, vmul(AX, ai + 0.35)), core = vadd(R.C, vmul(AX, throatAt(R, 1)[1]));
    return { maw, core, C: R.C, A: AX, rim: ri, tips: Q.sp.map(S => vadd(S.tip, vmul(S.T[SP_N - 1], 0.5 * S.mScale))), roots: Q.sp.map(S => S.root), spines: Q.sp.map(S => S.pts) }; }

  /* ================= the bound pair (Phase II): each its own small pass ================= */
  function drawAdd(c, kind, A, X0, Y0, k, t) { if (!on()) return false; const ME = MESH, list = [], hd = A.hd || 0, fl = A.flash > 0 ? 1 : 0, dead = A.dead || 0, I3r = I3();
    const Rh = M3([Math.cos(hd), Math.sin(hd) / GY * GY, 0], [-Math.sin(hd), Math.cos(hd), 0], [0, 0, 1]), H = (A.lift || 0);
    try {
      if (kind === 'colossus') { const s = 1.35, br = 1 + 0.04 * Math.sin(t * 2.2), bob = Math.abs(Math.sin(t * 3.2)) * 0.08 * (A.moving ? 1 : 0.2);
        list.push({ mesh: ME.colossus, R: colsK(Rh, s, s * br, s * br), o: [0, 0, bob + H], glow: A.glow || 0, glow2: fl * 0.8, fx: dead, wear: 0.33, kind: 1 });
        const op = 0.65 + 0.35 * Math.abs(Math.sin(t * 2.5)) + (A.bite || 0) * 0.5, X = mv(Rh, [1, 0, 0]), Fm = M3(X, mv(Rh, [0, 1, 0]), [0, 0, 1]);
        list.push({ mesh: ME.mouth, R: colsK(Fm, 1.4, 1.5 * op, 1.0 * op), o: vadd(vmul(X, 0.95 * s), [0, 0, 1.05 * s + bob + H]), glow: 0.5 + (A.glow || 0), glow2: fl * 0.8, fx: dead, wear: 0.4 });
        list.push({ mesh: ME.mteeth, R: colsK(Fm, 1.3, 0.52 * op, 0.38 * op), o: vadd(vmul(X, 0.95 * s + 0.9), [0, 0, 1.05 * s + bob + H]), glow2: fl * 0.8, fx: dead, wear: 0.6 }); }
      else { // the Leech Horror: segments along its trail (A.trail: model points, head first)
        const tr = A.trail || [[0, 0, 0]], n = Math.min(tr.length, 7);
        for (let i = n - 1; i >= 0; i--) { const p = tr[i], q2 = tr[Math.min(tr.length - 1, i + 1)], d = vsub(p, q2), F = frameXZ(vlen(d) > 1e-4 ? d : [Math.cos(hd), Math.sin(hd), 0], [0, 0, 1]), sc = 1.15 * (1 - i * 0.07) * (1 + 0.06 * Math.sin(t * 5 - i * 1.1));
          list.push({ mesh: ME.seg, R: colsK(F, sc * 1.6, sc, sc), o: vadd(p, [0, 0, 0.4 * sc + H]), glow: A.glow || 0, glow2: fl * 0.8, fx: dead, wear: 0.1 * i + 0.2, kind: 2 }); }
        const p = tr[0], q2 = tr[Math.min(tr.length - 1, 1)], d = vsub(p, q2), F = frameXZ(vlen(d) > 1e-4 ? d : [Math.cos(hd), Math.sin(hd), 0], [0, 0, 1]), op = 0.7 + 0.3 * Math.sin(t * 3.1) + (A.bite || 0) * 0.4, s = 1.05;
        list.push({ mesh: ME.mouth, R: colsK(F, s, s * op, s * op), o: vadd(vadd(p, vmul(F.x, 0.55)), [0, 0, 0.42 + H]), glow: 0.5 + (A.glow || 0), glow2: fl * 0.8, fx: dead, wear: 0.5 });
        list.push({ mesh: ME.mteeth, R: colsK(F, s, s * 0.3 * op, s * 0.3 * op), o: vadd(vadd(p, vmul(F.x, 0.55 + 0.66 * s)), [0, 0, 0.42 + H]), glow2: fl * 0.8, fx: dead, wear: 0.7 }); }
      for (const it of list) { it.al = A.alpha == null ? 1 : A.alpha; it.R = it.R; }
      return pass(c, view(X0, Y0, k), list, null, { t, res: lowFx() ? 0.7 : 1, cap: 700 }); }
    catch (e) { glFail(); if (typeof console !== 'undefined') console.warn('Azathoth: add', e); return false; } }

  /* ================= without WebGL: the same rig in plain 2D ================= */
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  function draw2D(c, P, X0, Y0, k) { const Q = pose(P), R = Q.R, V = view(X0, Y0, k), S = p => V.toS(p), dead = R.dead;
    c.save(); c.globalAlpha *= 1 - dead * 0.6;
    const tube = (pts, rad, col, col2) => { for (let i = 0; i < pts.length - 1; i++) { const a = S(pts[i]), b = S(pts[i + 1]); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = Math.max(1, rad[i] * 2 * k); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      c.strokeStyle = col2; for (let i = 0; i < pts.length - 1; i += 2) { const a = S(pts[i]), b = S(pts[i + 1]); c.lineWidth = Math.max(1, rad[i] * 0.6 * k); c.beginPath(); c.moveTo(a[0], a[1] + rad[i] * k * 0.4); c.lineTo(b[0], b[1] + rad[i] * k * 0.4); c.stroke(); } };
    const back = [6, 7, 0, 1], front = [2, 3, 4, 5];
    for (const i of back) tube(Q.sp[i].pts, Q.sp[i].rad, '#3E1236', hexA(PAL.MAG, 0.45));
    // the body: lobes round a mass, the maw
    const cc = S(R.C), rx = BODY.rx * k * R.br, ry = (BODY.rv * ZK + BODY.rf * GY * 0.35) * k * R.br;
    const g = c.createRadialGradient(cc[0] - rx * 0.3, cc[1] - ry * 0.4, rx * 0.1, cc[0], cc[1], rx * 1.05); g.addColorStop(0, '#9A2A58'); g.addColorStop(0.55, '#5A0E2C'); g.addColorStop(1, '#2A0A22');
    c.fillStyle = g; c.beginPath(); c.ellipse(cc[0], cc[1], rx, ry, 0, 0, TAU); c.fill();
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + 0.3, rr = 0.78 + 0.18 * hh(i, 3), x = cc[0] + Math.cos(a) * rx * rr, y = cc[1] + Math.sin(a) * ry * rr, s = rx * (0.16 + 0.1 * hh(i, 5)) * (1 + 0.06 * Math.sin(R.t * 1.3 + i));
      const g2 = c.createRadialGradient(x - s * 0.3, y - s * 0.35, s * 0.1, x, y, s); g2.addColorStop(0, '#B03A6A'); g2.addColorStop(1, 'rgba(70,14,40,0)'); c.fillStyle = g2; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); }
    const A = anchors(P), mc = S(A.maw), mr = A.rim * k * 1.05, mg = c.createRadialGradient(mc[0], mc[1], 0, mc[0], mc[1], mr); mg.addColorStop(0, '#000000'); mg.addColorStop(0.35, '#2A0408'); mg.addColorStop(0.75, '#B0182A'); mg.addColorStop(1, '#5A0A18');
    c.fillStyle = mg; c.beginPath(); c.ellipse(mc[0], mc[1], mr, mr * 0.86, 0, 0, TAU); c.fill(); c.strokeStyle = '#7A1430'; c.lineWidth = Math.max(2, k * 0.35); c.stroke();
    for (let ring = 0; ring < 3; ring++) { const n = 12 + ring * 3, rr = mr * (0.98 - ring * 0.25), L = mr * (0.34 - ring * 0.08); for (let i = 0; i < n; i++) { const a = i / n * TAU + R.t * 0.2 * (ring % 2 ? -1 : 1), x = mc[0] + Math.cos(a) * rr, y = mc[1] + Math.sin(a) * rr * 0.86, tx = mc[0] + Math.cos(a) * (rr - L), ty = mc[1] + Math.sin(a) * (rr - L) * 0.86, w = L * 0.28;
      c.fillStyle = ring ? '#E8D8BC' : '#F4EADA'; c.beginPath(); c.moveTo(x - Math.sin(a) * w, y + Math.cos(a) * w); c.lineTo(tx, ty); c.lineTo(x + Math.sin(a) * w, y - Math.cos(a) * w); c.closePath(); c.fill(); } }
    c.save(); c.globalCompositeOperation = 'lighter'; const eg = c.createRadialGradient(mc[0], mc[1], 0, mc[0], mc[1], mr * 0.5); eg.addColorStop(0, hexA(PAL.EMBER, 0.5 + 0.4 * (P.inhale || 0))); eg.addColorStop(1, hexA(PAL.RED, 0)); c.fillStyle = eg; c.fillRect(mc[0] - mr, mc[1] - mr, mr * 2, mr * 2); c.restore();
    for (const i of front) tube(Q.sp[i].pts, Q.sp[i].rad, '#561A48', hexA('#E05A9A', 0.5));
    for (const S2 of Q.sp) { const p = S(vadd(S2.tip, vmul(S2.T[SP_N - 1], 0.4 * S2.mScale))), r = S2.mScale * 0.5 * k; c.fillStyle = '#6A1E50'; c.beginPath(); c.arc(p[0], p[1], r, 0, TAU); c.fill(); c.fillStyle = '#1A0206'; c.beginPath(); c.arc(p[0], p[1], r * 0.62, 0, TAU); c.fill();
      c.fillStyle = '#F4EADA'; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; c.beginPath(); c.moveTo(p[0] + Math.cos(a - 0.2) * r * 0.62, p[1] + Math.sin(a - 0.2) * r * 0.62); c.lineTo(p[0] + Math.cos(a) * r * 0.25, p[1] + Math.sin(a) * r * 0.25); c.lineTo(p[0] + Math.cos(a + 0.2) * r * 0.62, p[1] + Math.sin(a + 0.2) * r * 0.62); c.fill(); } }
    if ((P.shield || 0) > 0.01) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA('#C06AFF', 0.5 * P.shield); c.lineWidth = Math.max(2, k * 0.2); c.beginPath(); c.ellipse(cc[0], cc[1], rx * 1.25, ry * 1.3, 0, 0, TAU); c.stroke(); c.fillStyle = hexA('#8A3AD0', 0.12 * P.shield); c.fill(); c.restore(); }
    c.restore(); return true; }
  function drawAdd2D(c, kind, A, X0, Y0, k, t) { const s = k * (kind === 'colossus' ? 1.5 : 0.9); c.save(); c.globalAlpha *= A.alpha == null ? 1 : A.alpha;
    if (kind === 'colossus') { const g = c.createRadialGradient(X0 - s * 0.3, Y0 - s * 1.3, s * 0.1, X0, Y0 - s, s * 1.2); g.addColorStop(0, '#A03A60'); g.addColorStop(1, '#3A0C24'); c.fillStyle = g; c.beginPath(); c.ellipse(X0, Y0 - s, s * 1.1, s * 0.9, 0, 0, TAU); c.fill();
      c.fillStyle = '#1A0206'; c.beginPath(); c.ellipse(X0, Y0 - s * 0.8, s * 0.7, s * 0.3, 0, 0, TAU); c.fill(); c.fillStyle = '#F4EADA'; for (let i = 0; i < 9; i++) { const x = X0 - s * 0.6 + i * s * 0.15; c.beginPath(); c.moveTo(x, Y0 - s * 1.05); c.lineTo(x + s * 0.07, Y0 - s * 0.82); c.lineTo(x + s * 0.14, Y0 - s * 1.05); c.fill(); } }
    else { const tr = A.trail || [[0, 0, 0]]; for (let i = Math.min(tr.length, 7) - 1; i >= 0; i--) { const p = [X0 + tr[i][0] * k, Y0 + tr[i][1] * GY * k], r = s * (1 - i * 0.07); c.fillStyle = i % 2 ? '#4A1A50' : '#5A2262'; c.beginPath(); c.ellipse(p[0], p[1] - r * 0.4, r * 0.8, r * 0.55, 0, 0, TAU); c.fill(); }
      c.fillStyle = '#1A0206'; c.beginPath(); c.arc(X0 + tr[0][0] * k, Y0 + tr[0][1] * GY * k - s * 0.4, s * 0.35, 0, TAU); c.fill(); }
    c.restore(); return true; }

  /* ================= its light on the FGFX painter (the maw's glow, the inhale's vortex, the distortion of Eternal Chaos, the
     shadows under it, the stolen life running home); layer 'floor' (under everything standing) or 'air' (over) ================= */
  function light(Q, P, X0, Y0, k, layer) { const Qp = pose(P), R = Qp.R, V = view(X0, Y0, k), S = p => V.toS(p), A = anchors(P), lf = lowFx(), cm = calm(), t = R.t, live = 1 - R.dead;
    if (layer === 'floor') { const c0 = S([R.C[0], R.C[1], 0]), up = Math.max(0, R.C[2]); if (R.rise > 0.05) Q.sshadow(c0[0], c0[1], BODY.rx * k * 1.15, BODY.rx * k * 0.5, 0.42 * R.rise * live / (1 + up * 0.05), '#12040C');
      for (const S2 of Qp.sp) { const p = S2.tip; if (p[2] < 3) { const q = S([p[0], p[1], 0]), a = 0.35 * (1 - p[2] / 3) * live; Q.sshadow(q[0], q[1], k * 0.9, k * 0.42, a, '#12040C'); } }
      return; }
    if (!(live > 0.01) || R.rise < 0.02) return;
    const mc = S(A.maw), mr = A.rim * k, inh = P.inhale || 0, bl = P.blast || 0, it = R.it;
    Q.glow(mc[0], mc[1], mr * (1.1 + 0.6 * inh + bl), PAL.RED, (0.16 + 0.32 * inh + 0.4 * bl + 0.08 * (it - 1)) * live);
    if (inh > 0.02 && !cm) Q.evortex(mc[0], mc[1], mr * (1.6 + 0.8 * inh), '#C83A6A', 0.6, 0.35 * inh * live, 3.1, -1.5 - inh * 2, 0.86);
    if (bl > 0.02) Q.ring(mc[0], mc[1], mr * (1 + 2.2 * bl), '#FFB0C0', 0.6 * (1 - bl) * live, k * 0.25);
    // Eternal Chaos: the air round it shimmers and bends; its mouths' charges glow
    if (it > 1.05 && !cm) { const cc = S(R.C); Q.shimmer(cc[0], cc[1], BODY.rx * k * 1.5 * (0.95 + 0.05 * Math.sin(t * 2)), 0.25 * (it - 1) * live, 0.8, '#FF5A9A'); if (!lf) Q.evortex(cc[0], cc[1], BODY.rx * k * 1.7, '#7A2A9A', 0.4, 0.14 * (it - 1) * live, 1.3, 0.4, 0.8); }
    Qp.sp.forEach((S2, i) => { const St = S2.St, gl = St.glow || 0; if (gl > 0.05) { const p = S(vadd(S2.tip, vmul(S2.T[SP_N - 1], 0.6 * S2.mScale))); Q.glow(p[0], p[1], k * (0.9 + 0.6 * gl), PAL.RED, 0.3 * gl * live); }
      if (St.gulp >= 0 && !lf) { const n = Math.round((1 - St.gulp) * (SP_N - 1)), p = S(S2.pts[n]); Q.glow(p[0], p[1], k * 0.9, PAL.LIFE, 0.45 * live); Q.star(p[0], p[1], k * 0.35, 0.7 * live, '#FFE8F0'); } }); }

  /* ================= the loading screen's jobs, the studio, letting go ================= */
  function preload(P) { if (P && P.gl === false) return []; return [() => { on(); }, () => { if (!on()) return; const cv = document.createElement('canvas'); cv.width = cv.height = 16; const c = cv.getContext('2d');
    try { draw(c, { t: 1 }, 8, 8, 0.5); } catch (e) { /* (the 2D picture) */ } cv.width = cv.height = 1; }]; }
  function release() { LAST = null; BX.R = null; BX.sp = null; if (MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in MESH) { try { GLM.free(MESH[k]); } catch (e) {} } }
  /* tests: the model alone at screen (x, y) (its ground point), k px a tile, for a pose */
  function studio(c, x, y, k, P, o) { o = o || {}; const ok = draw(c, Object.assign({ t: 2 }, P), x, y, k, o.rotZ ? { rotZ: o.rotZ } : null); if (!ok && o.fallback !== false) draw2D(c, Object.assign({ t: 2 }, P), x, y, k); return ok; }
  /* (R13 AZA polish, tests) the motion at a pose: the body's centre, its roll (its east axis's tilt), each mouth's opening and the
     ground-relative tips (model), the maw */
  function probe(P) { const Q = pose(P), R = Q.R; return { C: R.C.slice(), roll: Math.asin(cl(AU[2], -1, 1)), pull: R.pull, rec: R.rec, sq: R.sq, mouths: Q.sp.map((S2, i) => { const F = mouthFlex(R, i); return { open: S2.St.open == null ? F.open : S2.St.open, snap: F.snap, twist: F.twist }; }), tips: Q.sp.map(S2 => S2.tip.slice()), roots: Q.sp.map(S2 => S2.root.slice()) }; }
  const info = () => Object.assign({ gpu: on(), meshMs: Math.round(MESH_MS), tris: MESH ? Object.values(MESH).reduce((s, M) => s + (M.ntri || 0), 0) : 0 }, INFO);
  return { on, fg, draw, draw2D, drawAdd, drawAdd2D, light, pose, anchors, probe, preload, release, studio, info, view, BODY, TENT, GY, ZK, PAL };
})();
/* the loading screen of the Fear stage warms its meshes and its program (chained onto R'lyeh's Rf.preload, as the Fear brood's) */
try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13aza) { Rf.__r13aza = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } }
  let b = []; try { if (Pp && Pp.F && Pp.F.biome === 'r13fear' && !(typeof window !== 'undefined' && window.__AZA_WARM === 0)) b = R13_AZA_GL.preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ }
if (typeof window !== 'undefined') window.R13_AZA_GL = R13_AZA_GL;
