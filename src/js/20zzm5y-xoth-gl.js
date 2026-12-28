/* ---------- (R13 XO) XOTH, THE HEART OF THE DROWNED STAR in three dimensions (Rift 13 Love's guardian on the Heart Orchid) ----------
   The user (2026-12-17): "The bosses are in 3D, look to rift 3 boss, they need to be that high in quality and details. I want high
   quality graphics and beautiful shading, textures and lighting. All assets build on gpu." The brief (docs/RIFT13-BRIEF.md, 6 · Love
   guardian · Xoth): the heart of the rainforest; at close range the pink petals open in layers and sunlight shines through them; a
   six-metre black pearl sits inside four green rib arches; the pale spiral inside the pearl opens into an eye; five anchoring
   tentacles entwined with flowering vines; two torn, translucent fin-like wings patterned like the local fairies'; a bead of gold
   resin hangs from each vine, and one holds the companion. Two opposed circular beds of interlocking petals (the arena), firm at
   their centres, the outer petals breathing.
   A live GLM model (20k5uz) as Azathoth's (20zzm4a): built once (the loading screen's jobs, else the first draw), posed every frame
   from the fight's pose (20zzm5x: R13_XOTH), ONE GPU pass a frame for the guardian, one drawImage. The living parts are grids whose
   vertices are rewritten every frame (GLM.touchGeo): the five tentacles, the vines spiralling round them, the four rib arches (they
   swing open over the petals and close again), the two wings (fanning, rippling), the red thread; the vines' blossoms and the beads'
   stems are one batch rewritten in place; the pearl and the beads are rigid meshes placed per frame.
   The Heart Orchid's two beds of petals are baked once a scale into pictures (the outer ring apart, so it can breathe): the lower
   flower blush pink, the upper (the one in the inverted canopy) pearl white veined with fuchsia.
   Materials XO-LOVE-MAT 1840..1859 (20k5uz; a standalone block before AZ-FEAR-MAT): 1840 petals (.0 a bed's petal: blush, veined,
   light through its thin edges; uKind 1 the upper flower's white; .1 the heart: honey-gold throat striped with fuchsia), 1841 (.0 a
   rib arch: glossy jade, a raised midrib, fine veins, lime light through its edges; .1 a tentacle's hide: deep teal above, a blush
   underside with soft round suckers, a heartbeat travelling along it; .2 a vine), 1842 the black pearl (black nacre with an
   iridescent orient, the pale spiral opening into an eye with uKind, cracks of honey light with uSpill), 1843 resin (.0 a gold bead,
   .1 the companion's bead, lit from within), 1844 a wing (translucent, iridescent, fairy-wing cells and fin rays, an eyespot, torn
   edges), 1845 (.0 a blossom's petal: white, blush or fuchsia by its aux, .1 its honey centre, .2 a leaf, .3 a stem), 1846 light
   (.0 the red thread, .1 honey light).
   Lit by the rainforest's honey sunlight from the upper left with the lagoon's turquoise bounce. The camera is the dungeon's
   (orthographic, the floor squashed by GY); the model is drawn upright on the screen whatever the camera's roll (the upper flower
   is fought with the world turned over): its frame is the screen's, the fight converts with the roll.
   Without WebGL, on a software rasteriser (unless window.__XOTH_GL = 1, tests), with window.__XOTH_GL = 0, or after three failures
   in 20 s: a plain 2D picture of the same rig (draw2D) and a painted bed (bed2D).
   (R13 XO3, docs/RIFT13-BRIEF-3.md 5) Refined, the design kept: the single eye an amber iris with a slit pupil (narrowed as a blow
   gathers), a dark limbal ring and a nacre lid, lit from within; drowned stars and faint nebulae in the black nacre; the four ribs
   thick twisted stems with thorns and blossoms, carried by the body's weight, raised and trembling before they slam; each torn
   fairy wing a broad fore lobe over a tailed hind lobe (a vein network, a gold margin, eyespots), fanning with the weight's lag and
   shivering along their trailing edges; a second, finer vine round each tentacle, both drawn taut (the tentacle straightened and
   thrumming) under tension; thorns along the vines; amber drops gathering under the beads and falling to the petals; the crimson
   thread from the companion's bead to the pet (P.petLink), slack, drawn taut through the crossing. The body moves as the fight's
   spring sets it (P.sway, lean, squeeze, tremor, tension, pull). The studio's yaw turns the model for side views (tests only). */
const R13_XOTH_GL = (() => {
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
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  const hh = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
  const PAL = { BLUSH: '#FFB8D2', PETAL: '#FFD6E6', FUCH: '#FF4FA8', JADE: '#3E8F5A', JADE_HI: '#7FD08A', TEAL: '#1E5A5A', HONEY: '#FFB84A', HONEY_HI: '#FFE2A0', PEARL: '#141018', THREAD: '#E0183A', WHITE: '#FFF6F0' };

  /* ================= materials (XO-LOVE-MAT, 20k5uz) ================= */
  const M_PETAL = 1840, M_HEART = 1840.1, M_RIB = 1841, M_HIDE = 1841.1, M_VINE = 1841.2, M_PEARL = 1842, M_AMBER = 1843, M_CAMBER = 1843.1, M_WING = 1844, M_BLOOM = 1845, M_BCORE = 1845.1, M_LEAF = 1845.2, M_STEM = 1845.3, M_THORN = 1845.4, M_THORNT = 1845.5, M_THREAD = 1846;
  /* the light (model: x east, y south toward the viewer, z up): the honey sun from the upper left, the lagoon's turquoise bounce as the rim */
  const LIGHT = { lk: vnrm([-0.52, 0.4, 0.76]), ls: vnrm([-0.3, 0.25, 0.92]), lr: vnrm([0.45, -0.78, 0.42]), key: [1.3, 1.17, 0.98], rim: [0.5, 1.12, 1.05] };
  const UPW = [0, 0, 1], OUTC = [0.06, 0.1, 0.09];

  /* ================= the measures (model: x east, y south unforeshortened (world y / GY), z up; origin the orchid's centre) ================= */
  const AR = 7.5;                       // the bed's walkable radius (world tiles); its outer petals reach past it over the lagoon
  const ZP = 2.55, RP = 1.45;          // the pearl's height and radius
  const AN_R = 4.7;                    // where the tentacles enter the petals (world tiles from the centre)
  const wm = (dx, dy, z) => [dx, dy / GY, z || 0];
  /* the tentacles: their direction round the pearl (on the screen: 0 east, PI/2 toward the viewer); the bead each vine carries; the
     companion's is the front right one */
  const TENT = [54, 126, 198, 270, 342].map((deg, i) => { const b = deg * PI / 180; return { b, r0: i === 3 ? 0.5 : 0.56, A: wm(Math.cos(b) * AN_R, Math.sin(b) * AN_R, 0), d: vnrm([Math.cos(b), Math.sin(b), -0.72]), curl: i % 2 ? 1 : -1, ph: i * 1.7 + 0.4 }; });
  const NT = TENT.length, COMP = 0;
  const SP_N = 30;                     // rings along a tentacle

  /* ================= meshes ================= */
  let MESH = null, MESH_MS = 0;
  /* a grid of (nu + 1) x (nv + 1) vertices rewritten every frame (gridSet); v wraps round unless open; att(u, v) -> [material, edge, aux] */
  function grid(nu, nv, att, open) {
    const n = (nu + 1) * (nv + 1), pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), at = new Float32Array(n * 3), I = [];
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) { const k = (j * (nv + 1) + i) * 3, a = att(j / nu, i / nv); at[k] = a[0]; at[k + 1] = a[1]; at[k + 2] = a[2]; }
    for (let j = 0; j < nu; j++) for (let i = 0; i < nv; i++) { const a = j * (nv + 1) + i; I.push(a, a + 1, a + nv + 2, a, a + nv + 2, a + nv + 1); }
    return { pos, nrm, att: at, idx: n > 65535 ? new Uint32Array(I) : new Uint16Array(I), nv: n, ntri: I.length / 3, gl: null, gu: nu, gvv: nv, open: !!open, bb: [0, 0, 0, 0, 0, 0] };
  }
  const GQ = [0, 0, 0];
  function gridSet(M, f, hint) {
    const nu = M.gu, nv = M.gvv, P = M.pos, N = M.nrm, W = nv + 1, bb = M.bb, op = M.open; bb[0] = bb[1] = bb[2] = 1e9; bb[3] = bb[4] = bb[5] = -1e9;
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) { f(j / nu, i / nv, GQ, j, i); const k = (j * W + i) * 3, x = GQ[0], y = GQ[1], z = GQ[2]; P[k] = x; P[k + 1] = y; P[k + 2] = z;
      if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (z < bb[2]) bb[2] = z; if (x > bb[3]) bb[3] = x; if (y > bb[4]) bb[4] = y; if (z > bb[5]) bb[5] = z; }
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) {
      const j0 = j > 0 ? j - 1 : 0, j1 = j < nu ? j + 1 : nu, i0 = i > 0 ? i - 1 : op ? 0 : nv - 1, i1 = i < nv ? i + 1 : op ? nv : 1;
      const ka = (j1 * W + i) * 3, kb = (j0 * W + i) * 3, kc = (j * W + i1) * 3, kd = (j * W + i0) * 3, k = (j * W + i) * 3;
      const ux = P[ka] - P[kb], uy = P[ka + 1] - P[kb + 1], uz = P[ka + 2] - P[kb + 2], wx = P[kc] - P[kd], wy = P[kc + 1] - P[kd + 1], wz = P[kc + 2] - P[kd + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (l < 1e-9) { const kk = (j0 * W + i) * 3; N[k] = N[kk]; N[k + 1] = N[kk + 1]; N[k + 2] = N[kk + 2]; continue; }
      nx /= l; ny /= l; nz /= l; const h = hint(j / nu, i / nv, P[k], P[k + 1], P[k + 2]); if (nx * h[0] + ny * h[1] + nz * h[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
      N[k] = nx; N[k + 1] = ny; N[k + 2] = nz; }
    if (typeof GLM !== 'undefined' && GLM.touchGeo) GLM.touchGeo(M);
  }
  /* a batch of small rigid pieces in one mesh (the blossoms, the beads' stems): each slot a template placed per frame (batchSet) */
  function batch(slots) {
    let nv = 0, ni = 0; for (const s of slots) { s.v0 = nv; nv += s.T.nv; ni += s.T.idx.length; }
    const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), att = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let ii = 0;
    for (const s of slots) { att.set(s.T.att, s.v0 * 3); if (s.aux != null) for (let k = 0; k < s.T.nv; k++) att[(s.v0 + k) * 3 + 2] = s.aux; for (let k = 0; k < s.T.idx.length; k++) idx[ii++] = s.T.idx[k] + s.v0; }
    return { pos, nrm, att, idx, nv, ntri: ni / 3, gl: null, gu: 1, slots, bb: [0, 0, 0, 0, 0, 0] };
  }
  function batchSet(M, place) {
    const P = M.pos, N = M.nrm, bb = M.bb; bb[0] = bb[1] = bb[2] = 1e9; bb[3] = bb[4] = bb[5] = -1e9;
    M.slots.forEach((s, si) => { const F = place(s, si); const T = s.T, tp = T.pos, tn = T.nrm, o = F ? F.o : null, R = F ? F.R : null;
      for (let k = 0; k < T.nv; k++) { const q = (s.v0 + k) * 3, x = tp[k * 3], y = tp[k * 3 + 1], z = tp[k * 3 + 2];
        if (!F) { P[q] = P[q + 1] = P[q + 2] = 0; N[q] = 0; N[q + 1] = 0; N[q + 2] = 1; continue; }   // (a hidden slot: collapsed to a point)
        const X = o[0] + R.x[0] * x + R.y[0] * y + R.z[0] * z, Y = o[1] + R.x[1] * x + R.y[1] * y + R.z[1] * z, Z = o[2] + R.x[2] * x + R.y[2] * y + R.z[2] * z; P[q] = X; P[q + 1] = Y; P[q + 2] = Z;
        if (X < bb[0]) bb[0] = X; if (Y < bb[1]) bb[1] = Y; if (Z < bb[2]) bb[2] = Z; if (X > bb[3]) bb[3] = X; if (Y > bb[4]) bb[4] = Y; if (Z > bb[5]) bb[5] = Z;
        const nx = tn[k * 3], ny = tn[k * 3 + 1], nz = tn[k * 3 + 2], a = R.x[0] * nx + R.y[0] * ny + R.z[0] * nz, b = R.x[1] * nx + R.y[1] * ny + R.z[1] * nz, c = R.x[2] * nx + R.y[2] * ny + R.z[2] * nz, l = Math.sqrt(a * a + b * b + c * c) || 1;
        N[q] = a / l; N[q + 1] = b / l; N[q + 2] = c / l; } });
    if (bb[0] > bb[3]) { bb[0] = bb[1] = bb[2] = 0; bb[3] = bb[4] = bb[5] = 0; }
    if (typeof GLM !== 'undefined' && GLM.touchGeo) GLM.touchGeo(M);
  }
  /* a petal of a bed: centred on angle a (on the floor), from radius r0 to r1 (world tiles), half width w; z0 its layer's height,
     rise along it, cup (its edges lifted), curl (its tip lifted); vA.y = across (0 midrib .. 1 rim), vA.z = along (0 base .. 1 tip) */
  function petal(B, a, r0, r1, w, z0, rise, cup, curl, m, nu, nv, sd) {
    B.surf((u, v) => { const s = v * 2 - 1, r = lerp(r0, r1, u) - (r1 - r0) * 0.07 * s * s * sstep(0.55, 1, u), hw = w * Math.pow(Math.max(0, Math.sin(PI * (0.04 + u * 0.92))), 0.55) * (0.62 + 0.38 * u), an = a + s * hw / Math.max(0.5, r);
      const z = z0 + rise * u + cup * s * s * Math.sin(PI * u) + curl * Math.pow(sstep(0.62, 1, u), 2) + 0.035 * Math.sin(s * 5.5 + u * 8 + sd) + 0.05 * Math.pow(Math.abs(s), 3) * Math.sin(u * 17 + sd * 2);
      return wm(r * Math.cos(an), r * Math.sin(an), z); }, nu, nv, () => m, { e: (u, v) => Math.abs(v * 2 - 1), a: u => u });
    return B; }
  function buildMeshes() {
    const DQ = lowFx() ? 0.62 : 1, q = n => Math.max(3, Math.round(n * DQ)), nb = () => GLM.builder(DQ), out = {};
    /* ---- the living surfaces (rewritten every frame) ---- */
    for (let i = 0; i < NT; i++) { out['t' + i] = grid(q(34), q(12), (u, v) => [M_HIDE, v, u]); out['v' + i] = grid(q(54), 4, (u, v) => [M_VINE, v, u]); out['u' + i] = grid(q(40), 3, (u, v) => [M_VINE, v, u]); }
    for (let i = 0; i < 4; i++) out['r' + i] = grid(q(28), q(12), (u, v) => [M_RIB, v, u]);
    // the wings: a fore and a hind lobe each side (w0 w1 the fore, w2 w3 the hind)
    for (let i = 0; i < 4; i++) out['w' + i] = grid(q(i < 2 ? 22 : 16), q(i < 2 ? 13 : 10), (u, v) => [M_WING, v, u], true);
    out.thread = grid(q(30), 4, (u, v) => [M_THREAD, v, u]);
    out.link = grid(q(36), 4, (u, v) => [M_THREAD, v, u]);   // (the crimson thread from the companion's bead to the pet)
    /* ---- rigid pieces placed per frame ---- */
    { const B = nb(); B.ell([0, 0, 0], [1, 1, 1], M_PEARL, { seg: q(52), rings: q(34) }); out.pearl = B.done(); }
    { const B = nb(); B.ell([0, 0, 0], [1, 1, 1], M_AMBER, { seg: q(18), rings: q(12) }); out.bead = B.done(); }
    { const B = nb(); B.ell([0, 0, 0], [1, 1, 1], M_CAMBER, { seg: q(30), rings: q(20) }); out.cbead = B.done(); }
    /* ---- the vines' blossoms and the beads' stems: one batch ---- */
    const bloomT = (() => { const B = nb();   // (a five-petalled blossom facing +z, unit size; its centre a honey dome)
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; B.surf((u, v) => { const s = v * 2 - 1, r = 0.12 + u * 0.88, hw = 0.42 * Math.pow(Math.sin(PI * Math.min(1, 0.05 + u * 0.95)), 0.6), an = a + s * hw / Math.max(0.3, r); return [r * Math.cos(an), r * Math.sin(an), 0.22 * u * u + 0.12 * s * s * u]; }, 3, 2, () => M_BLOOM, { e: u => u, a: () => 0 }); }
      B.ell([0, 0, 0.06], [0.2, 0.2, 0.14], M_BCORE, { seg: 6, rings: 3, th1: PI / 2 }); return B.done(); })();
    const leafT = (() => { const B = nb(); B.surf((u, v) => { const s = v * 2 - 1, hw = 0.32 * Math.pow(Math.sin(PI * u), 0.8); return [u, s * hw, 0.18 * u * u - 0.1 * s * s]; }, 4, 2, () => M_LEAF, { e: (u, v) => Math.abs(v * 2 - 1), a: u => u }); return B.done(); })();
    const stemT = (() => { const B = nb(); B.tube([0, 0, 0], [0, 0, -1], 1, 0.8, M_STEM, { seg: 4, cap0: false, cap1: false }); return B.done(); })();
    // a thorn: a curved cone along +z, unit length, its base 0.28 across (dark green, a rose tip)
    const thornT = (() => { const B = nb(); B.tube([0, 0, 0], [0, 0, 1], 0.28, 0.012, M_THORN, { seg: 5, rings: 3, cap0: false, cap1: false, mf: u => (u > 0.6 ? M_THORNT : M_THORN) }); return B.done(); })();
    const slots = []; const NBL = lowFx() ? 4 : 8, NLF = lowFx() ? 1 : 3, NTH = lowFx() ? 4 : 8;
    for (let k = 0; k < 4; k++) { for (let j = 0; j < NTH; j++) slots.push({ T: thornT, kind: 'rthorn', k, j, u: 0.1 + j * 0.8 / (NTH - 1), sd: hh(k, j), s: 0.17 + 0.09 * hh(j, k + 2) });
      for (let j = 0; j < 2; j++) slots.push({ T: bloomT, kind: 'rbloom', k, j, u: 0.3 + j * 0.34 + 0.05 * hh(k, j + 9), aux: [0, 0.5, 1][(k + j) % 3], s: 0.2 + 0.05 * hh(k, j) }); }
    for (let i = 0; i < NT; i++) for (let j = 0; j < (lowFx() ? 2 : 4); j++) slots.push({ T: thornT, kind: 'vthorn', i, j, u: 0.18 + j * 0.19 + 0.04 * hh(i, j), s: 0.14 + 0.05 * hh(j, i) });
    for (let i = 0; i < NT; i++) { for (let k = 0; k < NBL; k++) slots.push({ T: bloomT, kind: 'bloom', i, k, u: 0.13 + k * (0.74 / (NBL - 1)), aux: [0, 0.5, 1, 0.5][(i + k) % 4], s: 0.21 + 0.08 * hh(i, k) });
      for (let k = 0; k < NLF; k++) slots.push({ T: leafT, kind: 'leaf', i, k, u: 0.2 + k * 0.27 + 0.06 * hh(k, i), s: 0.36 + 0.12 * hh(i + 3, k) });
      slots.push({ T: stemT, kind: 'stem', i }); }
    out.bloom = batch(slots);
    return out; }
  /* the beds of petals (baked): the outer ring (it breathes) apart from the rest (the firm centre) */
  let BEDM = null;
  function bedMeshes() { if (BEDM) return BEDM; const DQ = lowFx() ? 0.7 : 1, q = n => Math.max(3, Math.round(n * DQ)), nb = () => GLM.builder(DQ);
    const out = {};
    { const B = nb(); for (let i = 0; i < 14; i++) petal(B, i / 14 * TAU + 0.11, 3.6, 9.3, 2.05, 0.0 + (i % 2) * 0.05, 0.02, 0.16, 0.42, M_PETAL, q(13), q(10), i * 1.3); out.outer = B.done(); }
    { const B = nb(); for (let i = 0; i < 10; i++) petal(B, i / 10 * TAU + 0.42, 1.35, 6.5, 1.95, 0.14 + (i % 2) * 0.05, 0.03, 0.15, 0.2, M_PETAL, q(12), q(10), i * 2.1 + 5); out.mid = B.done(); }
    { const B = nb(); for (let i = 0; i < 7; i++) petal(B, i / 7 * TAU + 0.2, 0.55, 3.9, 1.3, 0.3 + (i % 2) * 0.04, 0.06, 0.12, 0.24, M_PETAL, q(10), q(8), i * 3.7 + 11);
      B.ell([0, 0, 0.3], [1.25, 1.25 / GY, 0.22], M_HEART, { seg: q(28), rings: q(7), th1: PI / 2 }); out.inner = B.done(); }
    return (BEDM = out); }

  /* ================= the rig: everything placed for one pose =================
     The pose (from the fight, R13_XOTH): { t, rise 0..1, dead 0..1, flash, eye 0..1 (the spiral opened into an eye), look [x, y, z] (model)
     or null, crack 0..1, beat 0..1 (a heartbeat's swell), ribOpen [4] 0..1, ribYaw (model angle), wing 0..1 (more fanning),
     glow, tent: [ { k 0..1, mode 'reach' | 'curl' | 'rest' | 'free', q [x, y, z] its tip's target (model), out the way it comes in
     from (model, horizontal), hgt, glow } ], thread: { i, j, k } (the filament from tentacle i's tip through j's, its loose tail) or
     null, beads 0..1, comp 0..1 (the companion's bead lit), shell 0..1 (its amber cracking: the victory)
     (R13 XO3, its weight and its nerves) sway [x, y, z] the body's offset (the fight's spring: weight shifted toward the pet, pulled back
     before a blow, thrown after it), lean [x, y] the pearl's tilt, squeeze 0..1 (drawn in before a heartbeat), tremor 0..1 (the wings'
     shiver), tension 0..1 (the vines drawn taut: the crossing), pull 0..1 (the thread hauling), petLink { p [x, y, z] (model), k, taut }
     the crimson thread from the companion's bead to the pet } */
  function rig(P) {
    const t = P.t || 0, rise = P.rise == null ? 1 : P.rise, dead = P.dead || 0, ca = calm() ? 0.45 : 1, beat = P.beat || 0, sw = P.sway, sq = cl(P.squeeze || 0);
    const hov = Math.sin(t * 0.8) * 0.12 * ca * (1 - dead), breath = Math.sin(t * 1.25 + 0.6) * ca * (1 - dead);
    const C = [sw ? sw[0] : 0, sw ? sw[1] : 0, ZP + hov + (sw ? sw[2] : 0) - (1 - sstep(0, 0.75, rise)) * 4.4 - dead * 0.9 + beat * 0.05 - sq * 0.14];
    let look = P.look ? vnrm(vsub(P.look, C)) : [0, 1, 0]; look = vnrm(vlerp(look, vnrm([0, 0.75, 0.55]), 0.45));
    if (P.lean) look = vnrm(vadd(look, [P.lean[0] * 0.5, P.lean[1] * 0.5, 0]));
    if (dead > 0) look = vnrm(vlerp(look, [0, 0.4, -0.9], dead * 0.6));
    return { t, C, rise, dead, ca, beat, look, P, breath, sq, tremor: cl(P.tremor == null ? 0.2 : P.tremor) * (calm() ? 0.4 : 1) * (1 - dead), tension: cl(P.tension || 0), pull: cl(P.pull || 0) }; }
  /* ---- a tentacle's spine: root on the pearl, arching out and down into the petals (or sent to its target), its frames and radius ---- */
  function bez3(p0, p1, p2, p3, u) { const a = 1 - u; return [a * a * a * p0[0] + 3 * a * a * u * p1[0] + 3 * a * u * u * p2[0] + u * u * u * p3[0], a * a * a * p0[1] + 3 * a * a * u * p1[1] + 3 * a * u * u * p2[1] + u * u * u * p3[1], a * a * a * p0[2] + 3 * a * a * u * p1[2] + 3 * a * u * u * p2[2] + u * u * u * p3[2]]; }
  const SPB = []; for (let i = 0; i < 48; i++) SPB.push([0, 0, 0]);
  function spine(R, i) { const D = TENT[i], St = (R.P.tent && R.P.tent[i]) || {}, t = R.t, ca = R.ca, rise = R.rise, limp = R.dead;
    const root = vadd(R.C, vmul(D.d, RP * 0.9)), radial = vnrm([D.A[0], D.A[1], 0]), ph = t * (0.45 + 0.05 * i) + D.ph;
    const sw = [Math.sin(ph) * 0.35 * ca, Math.cos(ph * 0.8) * 0.3 * ca, Math.sin(ph * 1.3) * 0.25 * ca];
    const ru = sstep(0.2, 1, rise);
    // rest: out of the pearl, an arch over the petals, down into them at its anchor
    let tip = vadd(D.A, [0, 0, -0.55]), p1 = vadd(root, [D.d[0] * 1.5, D.d[1] * 1.5, 1.05 * ru]), p2 = vadd(vadd(D.A, vmul(radial, -1.35)), vadd([0, 0, 1.9 * ru], sw));
    if (ru < 1) { tip = vlerp(vadd(root, [D.d[0] * 0.8, D.d[1] * 0.8, -1.2]), tip, ru); }
    // its act: reaching a target (the thread's tendrils), curling down onto one (the embrace), set free (uncurling)
    const k = cl(St.k || 0);
    if (k > 0 && St.q) { const Q = St.q, mode = St.mode || 'reach', o = St.out ? vnrm([St.out[0], St.out[1], 0]) : radial, hg = St.hgt == null ? 1.6 : St.hgt;
      let tq = Q, q2;
      if (mode === 'curl') { q2 = vadd(Q, vadd(vmul(o, 1.5), [0, 0, hg + 1.0])); }
      else if (mode === 'free') { q2 = vadd(Q, [0, 0, -1.2]); }
      else { q2 = vadd(Q, vadd(vmul(o, 0.6), [0, 0, hg])); }
      tip = vlerp(tip, tq, k); p2 = vlerp(p2, q2, k); p1 = vlerp(p1, vadd(root, [D.d[0] * 1.2, D.d[1] * 1.2, 1.7]), k * 0.6); }
    if (limp > 0) { const dn = [D.A[0] * 1.1, D.A[1] * 1.1, -0.8]; tip = vlerp(tip, dn, limp * 0.6); p2 = vlerp(p2, vadd(dn, [0, 0, 1.0]), limp * 0.6); }
    // (the vines' tension: a reaching or hauled tentacle goes straight and thrums, its slack curl gone)
    const TK = Math.max(R.tension, k * 0.9), thr = TK * 0.03 * ca * Math.sin(t * 43 + i * 2.1);
    if (TK > 0) p2 = vlerp(p2, vlerp(root, tip, 0.66), TK * 0.35);
    for (let j = 0; j < 48; j++) { const u = j / 47, p = bez3(root, p1, p2, tip, u), wv = (Math.sin(u * 7 - t * (1.3 + 0.15 * i) + i) * 0.16 * (1 - k * 0.8) * (1 - TK * 0.7) * ca + thr * Math.sin(u * 9)) * u * (1 - u); const s = SPB[j]; s[0] = p[0] + wv * D.curl * radial[1]; s[1] = p[1] - wv * D.curl * radial[0]; s[2] = p[2] + wv * 0.5; }
    const cum = [0]; for (let j = 1; j < 48; j++) cum.push(cum[j - 1] + vlen(vsub(SPB[j], SPB[j - 1]))); const Ltot = cum[47], pts = [];
    let jj = 0; for (let n = 0; n < SP_N; n++) { const s = Ltot * n / (SP_N - 1); while (jj < 46 && cum[jj + 1] < s) jj++; const w = cl((s - cum[jj]) / Math.max(1e-6, cum[jj + 1] - cum[jj])); pts.push(vlerp(SPB[jj], SPB[jj + 1], w)); }
    const T = [], Nn = [], Bn = []; for (let n = 0; n < SP_N; n++) T.push(vnrm(vsub(pts[Math.min(SP_N - 1, n + 1)], pts[Math.max(0, n - 1)])));
    let nn = vcross(T[0], vcross([0, 0, -1], T[0])); nn = vlen(nn) < 1e-3 ? vnrm(vcross(T[0], [1, 0, 0])) : vnrm(nn);
    for (let n = 0; n < SP_N; n++) { if (n) { const ax = vcross(T[n - 1], T[n]), s = vlen(ax); if (s > 1e-6) nn = mv(rotAxis(ax, Math.asin(Math.min(1, s))), nn); nn = vnrm(vsub(nn, vmul(T[n], vdot(nn, T[n])))); } Nn.push(nn); Bn.push(vcross(T[n], nn)); }
    // the radius: thick at the pearl, tapering; a heartbeat's swell running out along it (beat), rings of muscle
    const bp = R.P.beatU == null ? -1 : R.P.beatU, rad = []; for (let n = 0; n < SP_N; n++) { const u = n / (SP_N - 1); let r = D.r0 * (1 - 0.66 * Math.pow(u, 0.75)) * (1 + 0.18 * sstep(0.1, 0, u)) * (1 + 0.035 * Math.sin(u * 40 + i));
      if (bp >= 0) r *= 1 + 0.32 * Math.exp(-Math.pow((u - bp) / 0.08, 2)); rad.push(r * (1 + R.beat * 0.06) * (1 - limp * 0.12) * (1 - 0.1 * TK * Math.sin(PI * u))); }
    return { pts, T, N: Nn, B: Bn, rad, root, tip: pts[SP_N - 1], D, St, i, TK }; }
  function spAt(S, u) { const f = cl(u) * (SP_N - 1), n = Math.min(SP_N - 2, Math.floor(f)), w = f - n; return { p: vlerp(S.pts[n], S.pts[n + 1], w), r: lerp(S.rad[n], S.rad[n + 1], w), T: S.T[n], N: S.N[n], B: S.B[n] }; }
  function tentPt(S, u, v, o) { const f = u * (SP_N - 1), n = Math.min(SP_N - 2, Math.floor(f)), w = f - n, a = (v - 0.5) * TAU, r = lerp(S.rad[n], S.rad[n + 1], w), p = vlerp(S.pts[n], S.pts[n + 1], w), N = S.N[n], B = S.B[n], fl = 1 - 0.16 * Math.pow(Math.max(0, Math.cos(a)), 2);
    o[0] = p[0] + (N[0] * Math.cos(a) * fl + B[0] * Math.sin(a)) * r; o[1] = p[1] + (N[1] * Math.cos(a) * fl + B[1] * Math.sin(a)) * r; o[2] = p[2] + (N[2] * Math.cos(a) * fl + B[2] * Math.sin(a)) * r; }
  /* the vine round a tentacle: a helix of two and a half turns; its centreline (VN points) and frames for the tube and the blossoms */
  const VN = 55;
  function vinePath(S, o2) { const pts = [], rd = [], i = S.i, TK = S.TK || 0, sh = o2 ? PI * 0.9 : 0, turns = o2 ? 1.9 : 2.6; for (let n = 0; n <= VN; n++) { const u = 0.04 + 0.9 * n / VN, A = spAt(S, u), ph = u * TAU * turns + i * 1.3 + sh, c = Math.cos(ph), s = Math.sin(ph), d = [A.N[0] * c + A.B[0] * s, A.N[1] * c + A.B[1] * s, A.N[2] * c + A.B[2] * s];
      pts.push(vadd(A.p, vmul(d, A.r * (1 - 0.05 * TK) + (o2 ? 0.025 : 0.035) - 0.012 * TK))); rd.push(d); }
    const T = [], bn = []; for (let n = 0; n <= VN; n++) { const Tn = vnrm(vsub(pts[Math.min(VN, n + 1)], pts[Math.max(0, n - 1)])); T.push(Tn); bn.push(vnrm(vcross(Tn, rd[n]))); }
    return { pts, rd, T, bn }; }
  /* ---- a rib arch: closed it hugs the pearl from the petals to over its crown; open it lies out over the petals ---- */
  const RIBC = [[2.2, -0.35], [2.95, 1.75], [2.4, 4.75], [0.3, 4.6]], RIBO = [[2.2, -0.35], [3.2, 1.05], [5.3, 0.85], [6.35, 0.05]];
  function ribCurve(open, C, s, raise) { const e = sstep(0, 1, open), lift = Math.sin(PI * e) * 1.7 + (raise || 0) * (1 - e), P = []; for (let j = 0; j < 4; j++) { const r = lerp(RIBC[j][0], RIBO[j][0], e) * (1 + (raise || 0) * 0.08 * (1 - e) * (j / 3)), z = lerp(RIBC[j][1] + (C[2] - ZP), RIBO[j][1], e) + (j ? lift * (j / 3) : 0); P.push([r, z]); }
    const a = 1 - s, f = (k) => a * a * a * P[0][k] + 3 * a * a * s * P[1][k] + 3 * a * s * s * P[2][k] + s * s * s * P[3][k]; return [f(0), f(1)]; }
  /* ---- a wing: a fairy's wing from the pearl's back (side sg), its broad fore lobe (lobe 0) over a smaller hind lobe with a trailing
     tail (lobe 1); fanning slowly, the weight's lag in it, a shiver along the trailing edge (tremor), driven hard through the crossing ---- */
  const WG = { sd: [0, 0, 0], nw: [0, 0, 0], cd: [0, 0, 0], root: [0, 0, 0] };
  function wingFrame(R, sg, lobe) { const t = R.t, ca = R.ca, fl = (R.P.wing || 0), sv = R.P.swayV || null, lag = sv ? -sv[2] * 0.25 - sv[1] * 0.08 * sg : 0;
    const fan = (Math.sin(t * (1.1 + fl * 1.4) + (sg > 0 ? 0 : 0.5) + lobe * 0.55) * (0.16 + 0.3 * fl) + 0.1 + 0.05 * R.breath + lag) * ca * (1 - R.dead * 0.8), droop = R.dead * 0.9;
    const root = vadd(R.C, lobe ? [sg * 0.62, -0.86, 0.12] : [sg * 0.72, -0.66, 0.7]);
    const Sd = lobe ? vnrm([sg * 0.95, -0.42 - fan * 0.3, -0.08 + fan * 0.5 - droop * 0.5]) : vnrm([sg * 0.95, -0.26 - fan * 0.5, 0.48 - droop * 0.9 + fan]), Nw = vnrm([sg * 0.14, 0.92, 0.36]), Cd0 = vnrm(vcross(Nw, Sd)), Cd = Cd0[2] > 0 ? vmul(Cd0, -1) : Cd0;
    WG.root = root; WG.sd = Sd; WG.nw = Nw; WG.cd = Cd; return WG; }
  function wingPt(R, sg, u, v, o, lobe, F) { lobe = lobe || 0; const t = R.t, ca = R.ca, W2 = F || wingFrame(R, sg, lobe), grow = 0.3 + 0.7 * sstep(0.3, 1, R.rise);
    const L = (lobe ? 5.1 : 8.1) * grow, env = Math.pow(Math.max(0, Math.sin(PI * Math.min(1, 0.02 + u * 1.02))), lobe ? 0.75 : 0.6), ch = lobe ? 2.8 * env * (0.95 - 0.45 * u) : 3.6 * env * (0.48 + 0.66 * u);
    const bend = -0.55 * u * u - 0.14 * Math.sin(u * 5.5 - t * 2.2 * ca + v * 2.5 + lobe) * u * ca, sh = R.tremor * (0.03 + 0.09 * v) * u * Math.sin(t * 34 + u * 8 + v * 5 + sg * 1.3 + lobe * 2);
    const tail = lobe ? sstep(0.55, 1, u) * v * 0.9 : 0;
    o[0] = W2.root[0] + W2.sd[0] * (u * L + tail) + W2.cd[0] * v * ch + W2.nw[0] * (bend + 0.25 * v * v * u + sh);
    o[1] = W2.root[1] + W2.sd[1] * (u * L + tail) + W2.cd[1] * v * ch + W2.nw[1] * (bend + 0.25 * v * v * u + sh);
    o[2] = W2.root[2] + W2.sd[2] * (u * L + tail) + W2.cd[2] * v * ch + W2.nw[2] * (bend + 0.25 * v * v * u + sh); }

  /* ================= the frame's items ================= */
  const BX = { R: null, sp: null, vp: null };
  function items(P) {
    const R = rig(P), ME = MESH, list = [], occ = [], fl = P.flash > 0 ? 1 : 0, dead = R.dead, t = R.t;
    const I = (part, mesh, Rm, o, ex) => { const itm = Object.assign({ part, mesh, R: Rm, o, s: 1, al: 1, glow: 0, glow2: fl * 0.7, spill: 0, kind: 0, fx: dead, wear: 0.5 }, ex || {}); list.push(itm); return itm; };
    const Rid = I3();
    // the pearl: its eye turned toward the target, a heartbeat's swell
    const sc = RP * (1 + R.beat * 0.035);
    I('pearl', ME.pearl, colsK(frameXZ(R.look, [0, 0, 1]), sc, sc, sc), R.C, { kind: cl(P.eye || 0), spill: cl(P.crack || 0), glow: (0.35 + (P.glow || 0) + R.beat * 0.6) * (1 - dead * 0.85), wear: 0.37 });
    occ.push([R.C, RP * 1.02]);
    // the four rib arches
    const yaw = P.ribYaw || 0;
    // (R13 XO3: a thick, rounded thorny stem rather than a strap; carried by the body's weight; raised and trembling before it slams)
    const ribs = [], rz = cl(P.ribRaise || 0);
    for (let k = 0; k < 4; k++) { const ak = yaw + PI / 4 + k * PI / 2, er = [Math.cos(ak), Math.sin(ak), 0], et = [-Math.sin(ak), Math.cos(ak), 0], op = cl((P.ribOpen && P.ribOpen[k]) || 0) * (1 - dead * 0.3) + dead * 0.3, tr = (0.012 + 0.02 * rz) * Math.sin(t * (9 + 14 * rz) + k) * (op > 0.05 && op < 0.95 || rz > 0.05 ? 1 : 0), ox = R.C[0], oy = R.C[1], raise = rz * (0.9 + 0.2 * Math.sin(k * 1.7));
      ribs.push({ er, et, op, ox, oy, raise });
      const RC = { s: -1, c: null, nr: 0, nz: 0 };   // (the arch's curve once a row: it depends on s alone)
      gridSet(ME['r' + k], (s, v, o) => { if (s !== RC.s) { const c2 = ribCurve(op, R.C, Math.min(1, s + 0.02), raise), c1 = ribCurve(op, R.C, Math.max(0, s - 0.02), raise), dr = c2[0] - c1[0], dz = c2[1] - c1[1], l = Math.hypot(dr, dz) || 1; RC.s = s; RC.c = ribCurve(op, R.C, s, raise); RC.nr = dz / l; RC.nz = -dr / l; }
        const c = RC.c, nr = RC.nr, nz = RC.nz, ph = v * TAU, hw = (0.27 * (1 - 0.55 * s) + 0.06) * (1 + 0.3 * sstep(0.15, 0, s)), th = (0.2 * (1 - 0.5 * s) + 0.05) * (1 + 0.3 * sstep(0.15, 0, s)), sn = Math.sin(ph), ac = hw * Math.cos(ph), tw = 0.018 * Math.sin(ph * 3 + s * 38), ou = th * sn * (sn > 0 ? 1 + 0.32 * Math.exp(-Math.pow(Math.cos(ph), 2) / 0.04) : 0.85) + tr + tw;
        o[0] = ox + er[0] * c[0] + et[0] * (ac + tw * Math.cos(ph)) + er[0] * nr * ou; o[1] = oy + er[1] * c[0] + et[1] * (ac + tw * Math.cos(ph)) + er[1] * nr * ou; o[2] = c[1] + nz * ou; },
        (s, v, x, y, z) => { const c = s === RC.s ? RC.c : ribCurve(op, R.C, s, raise), px = x - ox - er[0] * c[0], py = y - oy - er[1] * c[0], pz = z - c[1]; return [px, py, pz]; });
      I('r' + k, ME['r' + k], Rid, [0, 0, 0], { wear: 0.11 * k + 0.2, glow: R.beat * 0.4 + rz * 0.5 }); }
    // the tentacles, their vines, blossoms and beads
    const sp = [], vp = [];
    for (let i = 0; i < NT; i++) { const S = spine(R, i); sp.push(S);
      gridSet(ME['t' + i], (u, v, o) => tentPt(S, u, v, o), (u, v, x, y, z) => { const n = Math.round(u * (SP_N - 1)), p = S.pts[n]; return [x - p[0], y - p[1], z - p[2]]; });
      const gl = (S.St.glow || 0) * (1 - dead);
      I('t' + i, ME['t' + i], Rid, [0, 0, 0], { glow: gl * 0.7 + R.beat * 0.25, kind: P.beatU == null ? -1 : P.beatU, wear: 0.13 * i + 0.05 });
      const V = vinePath(S); vp.push(V);
      const vine = (Mv, V2, r0) => gridSet(Mv, (u, v, o) => { const n = Math.round(u * VN), c = V2.pts[n], d = V2.rd[n], b = V2.bn[n], a = v * TAU, r = r0 * (1 - 0.4 * u) * (1 - 0.25 * S.TK); o[0] = c[0] + (d[0] * Math.cos(a) + b[0] * Math.sin(a)) * r; o[1] = c[1] + (d[1] * Math.cos(a) + b[1] * Math.sin(a)) * r; o[2] = c[2] + (d[2] * Math.cos(a) + b[2] * Math.sin(a)) * r; },
        (u, v, x, y, z) => { const c = V2.pts[Math.round(u * VN)]; return [x - c[0], y - c[1], z - c[2]]; });
      vine(ME['v' + i], V, 0.055); I('v' + i, ME['v' + i], Rid, [0, 0, 0], { wear: 0.7 + 0.05 * i, glow: S.TK * 0.3 });
      if (ME['u' + i]) { const V2 = vinePath(S, true); vine(ME['u' + i], V2, 0.034); I('u' + i, ME['u' + i], Rid, [0, 0, 0], { wear: 0.4 + 0.07 * i, glow: S.TK * 0.3 }); }
      if (i < 4 && i !== 3) occ.push([spAt(S, 0.3).p, S.D.r0 * 0.8]); }
    // the beads: one on each vine, hanging under the tentacle's arch (the companion's larger, lower)
    const beads = []; const bv = cl(P.beads == null ? 1 : P.beads);
    for (let i = 0; i < NT; i++) { const S = sp[i], A = spAt(S, 0.4), big = i === COMP, rb = big ? 0.66 : 0.3, sw = Math.sin(t * 1.3 + i * 2) * 0.1 * R.ca, hang = vadd(A.p, [0, 0, -A.r * 0.8]), len = (big ? 0.55 : 0.36) * bv, c = vadd(hang, [sw, sw * 0.5, -(len + rb * bv)]);
      beads.push({ hang, c, r: rb * bv, big }); }
    // the batch: blossoms along the vines, leaves, the beads' stems
    batchSet(ME.bloom, (s) => { if (s.kind === 'rthorn' || s.kind === 'rbloom') { const Rb = ribs[s.k], c = ribCurve(Rb.op, R.C, s.u, Rb.raise), c2 = ribCurve(Rb.op, R.C, Math.min(1, s.u + 0.02), Rb.raise), c1 = ribCurve(Rb.op, R.C, Math.max(0, s.u - 0.02), Rb.raise), dr = c2[0] - c1[0], dz = c2[1] - c1[1], l = Math.hypot(dr, dz) || 1, nr = dz / l, nz = -dr / l;
        const side = s.kind === 'rbloom' ? (s.j ? 1 : -1) : ((s.j % 2) ? 1 : -1) * (0.35 + 0.5 * s.sd), Tg = vnrm([Rb.er[0] * dr / l, Rb.er[1] * dr / l, dz / l]), Nn = [Rb.er[0] * nr, Rb.er[1] * nr, nz], th = (0.2 * (1 - 0.5 * s.u) + 0.05);
        const dir = vnrm(vadd(vadd(Nn, vmul(Rb.et, side * 0.8)), vmul(Tg, 0.45))), o = [Rb.ox + Rb.er[0] * c[0] + Nn[0] * th * 0.7 + Rb.et[0] * side * 0.12, Rb.oy + Rb.er[1] * c[0] + Nn[1] * th * 0.7 + Rb.et[1] * side * 0.12, c[1] + Nn[2] * th * 0.7];
        const sz = s.s * (s.kind === 'rbloom' ? (0.55 + 0.45 * sstep(0.4, 1, R.rise)) * (1 - dead * 0.5) : 1);
        if (s.kind === 'rbloom') { const F = M3(Tg, vnrm(vcross(dir, Tg)), dir); return { o, R: colsK(F, sz, sz, sz) }; }
        const F = frameXZ(Tg, dir); return { o, R: M3(vmul(F.x, sz), vmul(F.y, sz), vmul(dir, sz * 2.1)) }; }
      const V = vp[s.i]; if (s.kind === 'vthorn') { const n = Math.min(VN, Math.round(s.u * VN)), c = V.pts[n], d = V.rd[n], Tn = V.T[n], dir = vnrm(vadd(d, vmul(Tn, 0.35))), F = frameXZ(Tn, dir); return { o: c, R: M3(vmul(F.x, s.s), vmul(F.y, s.s), vmul(dir, s.s * 1.9)) }; }
      if (s.kind === 'stem') { const B2 = beads[s.i], d = vsub(vadd(B2.c, [0, 0, B2.r * 0.9]), B2.hang), L = vlen(d); if (L < 0.02 || bv < 0.05) return null; return { o: B2.hang, R: M3([0.028, 0, 0], [0, 0.028, 0], vmul(d, -1)) }; }
      const n = Math.min(VN, Math.round(s.u * VN)), c = V.pts[n], d = V.rd[n], Tn = V.T[n], open = s.kind === 'bloom' ? (0.55 + 0.45 * sstep(0.4, 1, R.rise)) * (1 - dead * 0.5) : 1, sz = s.s * open * (1 + R.beat * 0.08);
      if (s.kind === 'leaf') { const x = vnrm(vadd(vmul(d, 0.8), vmul(Tn, 0.6))), z = vnrm(vcross(x, vcross(d, x))); const F = frameXZ(x, z[2] < 0 ? vmul(z, -1) : z); return { o: vadd(c, vmul(d, 0.02)), R: colsK(F, sz, sz, sz) }; }
      const F = M3(Tn, vnrm(vcross(d, Tn)), d); return { o: vadd(c, vmul(d, 0.03)), R: colsK(F, sz, sz, sz) }; });
    I('bloom', ME.bloom, Rid, [0, 0, 0], { wear: 0.61, glow: R.beat * 0.3 });
    for (let i = 0; i < NT; i++) { const B2 = beads[i]; if (B2.r < 0.02) continue; const s = B2.r * (1 + (B2.big ? 0.03 * Math.sin(t * 2.4) : 0));
      I('b' + i, B2.big ? ME.cbead : ME.bead, colsK(I3(), s, s, s * 1.08), B2.c, { al: 0.99, outline: false, glow: B2.big ? 0.5 + (P.comp || 0) : 0.35 + R.beat * 0.5, kind: B2.big ? cl(P.shell || 0) : 0, wear: 0.2 + i * 0.1 }); }
    // the wings
    for (let w = 0; w < 4; w++) { const sg = w % 2 ? 1 : -1, lobe = w >= 2 ? 1 : 0, Mw = ME['w' + w]; if (!Mw) continue; const F = wingFrame(R, sg, lobe), Fc = { root: F.root.slice(), sd: F.sd.slice(), nw: F.nw.slice(), cd: F.cd.slice() };
      gridSet(Mw, (u, v, o) => wingPt(R, sg, u, v, o, lobe, Fc), () => [0, 1, 0.3]); I('w' + w, Mw, Rid, [0, 0, 0], { al: 0.99 * (0.25 + 0.75 * sstep(0.35, 0.9, R.rise)), outline: false, glow: (P.glow || 0) * 0.5 + R.beat * 0.3 + R.pull * 0.4, wear: 0.3 + w * 0.23, kind: lobe, spill: R.tremor }); }
    // the red thread: from tentacle i's tip through j's, its loose tail beyond
    let thr = null; const Th = P.thread;
    if (Th && Th.k > 0.01) { const a = sp[Th.i].tip, b = sp[Th.j].tip, dl = vsub(b, a), L = vlen(dl) || 1, e = vadd(b, vadd(vmul(dl, (Th.tail == null ? 0.28 : Th.tail)), [0, 0, -0.35])), sag = (1 - cl(Th.k)) * 0.8;
      thr = { a, b, e }; gridSet(ME.thread, (u, v, o) => { let p; if (u < 0.8) { const w = u / 0.8; p = vlerp(a, b, w); p[2] -= sag * Math.sin(PI * w) + 0.02 * Math.sin(w * 40 + t * 30) * (1 - cl(Th.k)); } else { const w = (u - 0.8) / 0.2; p = vlerp(b, e, w); p[2] -= 0.25 * w * w; }
          const T2 = vnrm(dl), n1 = vnrm(vcross(T2, [0, 0, 1])), n2 = vcross(n1, T2), an = v * TAU, r = 0.085 * (1 - 0.45 * sstep(0.8, 1, u)); o[0] = p[0] + (n1[0] * Math.cos(an) + n2[0] * Math.sin(an)) * r; o[1] = p[1] + (n1[1] * Math.cos(an) + n2[1] * Math.sin(an)) * r; o[2] = p[2] + (n1[2] * Math.cos(an) + n2[2] * Math.sin(an)) * r; },
        () => [0, 1, 0.5]);
      I('thread', ME.thread, Rid, [0, 0, 0], { al: 0.99 * cl(Th.k * 1.5), outline: false, glow: 0.6 + 0.6 * cl(Th.k), wear: 0.5 }); }
    // the crimson thread: from the companion's bead to the pet, slack and sagging, drawn taut (and glowing) as it hauls through the crossing
    let lnk = null; const Lk = P.petLink, B0 = beads[COMP];
    if (Lk && Lk.p && (Lk.k || 0) > 0.01 && B0 && B0.r > 0.02 && ME.link) { const a = vadd(B0.c, [0, 0, -B0.r * 0.7]), b = Lk.p, dl = vsub(b, a), L = vlen(dl) || 1, taut = cl(Lk.taut || 0), sag = (1 - taut) * Math.min(1.6, 0.18 * L + 0.3), wob = (1 - taut) * 0.06 * R.ca, hum = taut * 0.04 * R.ca;
      lnk = { a, b }; const T2 = vnrm(dl), n1 = vnrm(vlen(vcross(T2, [0, 0, 1])) > 1e-3 ? vcross(T2, [0, 0, 1]) : [1, 0, 0]), n2 = vcross(n1, T2);
      gridSet(ME.link, (u, v, o) => { const p = vlerp(a, b, u), s0 = Math.sin(PI * u); p[2] = Math.max(0.1, p[2] - sag * s0); const w2 = wob * Math.sin(u * 9 - t * 2.4) * s0 + hum * Math.sin(u * 23 + t * 47) * s0; p[0] += n1[0] * w2; p[1] += n1[1] * w2;
          const an = v * TAU, r = (0.045 + 0.03 * taut) * (1 - 0.3 * u); o[0] = p[0] + (n1[0] * Math.cos(an) + n2[0] * Math.sin(an)) * r; o[1] = p[1] + (n1[1] * Math.cos(an) + n2[1] * Math.sin(an)) * r; o[2] = p[2] + (n1[2] * Math.cos(an) + n2[2] * Math.sin(an)) * r; },
        () => [0, 1, 0.5]);
      I('link', ME.link, Rid, [0, 0, 0], { al: 0.99 * cl(Lk.k), outline: false, glow: 0.35 + 0.9 * taut, wear: 0.5 }); }
    BX.R = R; BX.sp = sp; BX.vp = vp; BX.beads = beads; BX.thr = thr; BX.lnk = lnk;
    return { list, occ, R, sp, beads, thr }; }

  /* ================= drawing: one GPU pass, one drawImage ================= */
  let NOGL = false, GLFAIL = 0, GLRETRY = 0, GLLAST = 0; const GLI = [], GLJ = [], OCC = new Float32Array(48); const INFO = { ms: 0, n: 0, box: null, items: 0, bakes: 0 };
  const glFail = () => { const t = nowMs(); if (t - GLLAST > 20000) GLFAIL = 0; GLLAST = t; GLFAIL++; if (GLFAIL >= 3) NOGL = true; else GLRETRY = t + 1500; };
  function on() { if (NOGL || (GLRETRY && nowMs() < GLRETRY) || typeof GLM === 'undefined' || win('__XOTH_GL') === 0 || !GLM.ok()) return false; if (GLM.soft && !win('__XOTH_GL')) return false;
    if (!MESH) { try { const t0 = nowMs(); MESH = buildMeshes(); MESH_MS = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('Xoth: meshes', e); return false; } } return true; }
  const fg = () => { try { if (win('__XOTH_FX') === 0) return null; const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  /* a view: the model's frame about (X0, Y0) on the canvas, k px a tile, the camera's roll (the model stays upright on the screen) */
  const view = (X0, Y0, k, roll) => { const c = Math.cos(roll || 0), s = Math.sin(roll || 0); return { X0, Y0, k, roll: roll || 0, toS: p => { const sx = p[0] * k, sy = (p[1] * GY - p[2] * ZK) * k; return [X0 + c * sx - s * sy, Y0 + s * sx + c * sy]; } }; };
  const MB = new Map();
  function meshBox(M) { let b = MB.get(M); if (b) return b; const p = M.pos; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
    b = [x0, y0, z0, x1, y1, z1]; MB.set(M, b); return b; }
  /* one pass: the items into the GL canvas, laid at (0, 0) of the current (rotated) canvas frame, k px a tile */
  /* (the studio's turntable: o.yaw turns the camera and its lights round the model's vertical, as if the model were turned; 0 in play) */
  const yawV = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] + s * v[1], -s * v[0] + c * v[1], v[2]]; };
  function pass(c, k, list, occ, o) {
    const yw = o.yaw || 0, PX = yw ? yawV([1, 0, 0], yw) : [1, 0, 0], PY = yw ? yawV([0, GY, -ZK], yw) : [0, GY, -ZK], PD = yw ? yawV(CW, yw) : CW; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const it of list) { if (!(it.al > 0.004)) continue; const M = it.mesh, live = !!M.gu, b = live ? M.bb : meshBox(M);
      for (let q = 0; q < 8; q++) { const lc = [q & 1 ? b[3] : b[0], q & 2 ? b[4] : b[1], q & 4 ? b[5] : b[2]], w = live ? lc : vadd(it.o, mv(it.R, lc)), sx = vdot(w, PX) * k, sy = vdot(w, PY) * k;
        if (sx < bx0) bx0 = sx; if (sx > bx1) bx1 = sx; if (sy < by0) by0 = sy; if (sy > by1) by1 = sy; } }
    if (!(bx1 > bx0)) return false; bx0 -= 3; by0 -= 3; bx1 += 3; by1 += 3;
    const m0 = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__XOTH_GLHQ'), dev = (m0 ? Math.max(0.25, Math.hypot(m0.a, m0.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const cap = o.cap || 1700, scl = Math.min(1, cap / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0, L0 = o.light || LIGHT, LT = yw ? { lk: yawV(L0.lk, yw), ls: yawV(L0.ls, yw), lr: yawV(L0.lr, yw), key: L0.key, rim: L0.rim } : L0;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * k / bw, 2 * (0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (0 - by0) / bh], v: PD, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, 0.95 * (W / bw)), outlineCol: OUTC, keep: o.keep == null ? 1 : o.keep };
    if (o.clipZ != null) S.clip = [o.clipZ, 1e-4];
    if (occ && occ.length && !lowFx()) { let n2 = 0; for (const [p, r] of occ) { if (n2 >= 12) break; OCC[n2 * 4] = p[0]; OCC[n2 * 4 + 1] = p[1]; OCC[n2 * 4 + 2] = p[2]; OCC[n2 * 4 + 3] = r; n2++; } S.occ = OCC; S.nocc = n2; }
    let n = 0; const items2 = GLJ; items2.length = 0;
    for (const it of list) { const al = it.al == null ? 1 : it.al; if (!(al > 0.004)) continue; const Rw = it.R, Tt = it.o, s2 = it.s || 1;
      const g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = it.mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s2; g.R1[i] = Rw.y[i] * s2; g.R2[i] = Rw.z[i] * s2; g.T[i] = Tt[i]; }
      g.alpha = al; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = it.spill || 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.5 : it.wear; g.fx = it.fx || 0; g.outline = it.outline; g.d = vdot(Tt, PD) + (it.mesh.gu ? (it.mesh.bb[1] + it.mesh.bb[4]) * 0.5 * PD[1] + (it.mesh.bb[2] + it.mesh.bb[5]) * 0.5 * PD[2] : 0); items2.push(g); }
    items2.sort((p, q) => (p.alpha > 0.995 ? 0 : 1) - (q.alpha > 0.995 ? 0 : 1) || (p.alpha > 0.995 ? 0 : p.d - q.d));
    const t0 = nowMs(), cvs = GLM.render(W, H, S, items2); if (!cvs) return false;
    if (o.into) o.into(cvs, W, H, bx0, by0, bw, bh); else c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh);
    if (!o.into) { INFO.ms = INFO.ms * 0.9 + (nowMs() - t0) * 0.1; INFO.n++; INFO.box = [W, H]; INFO.items = items2.length; }
    return true; }
  /* Xoth at canvas (X0, Y0) (the orchid's centre), k px a tile, the camera's roll: true if drawn on the GPU */
  let LAST = null;
  function draw(c, P, X0, Y0, k, roll, so) { if (!on()) return false; let ok = false;
    try { const F = items(P); LAST = { F, V: view(X0, Y0, k, roll) }; c.save(); c.translate(X0, Y0); if (roll) c.rotate(roll);
      try { ok = pass(c, k, F.list, F.occ, { t: P.t, res: lowFx() ? 0.72 : 1, cap: so && so.cap || (lowFx() ? 1200 : 1700), clipZ: 0.06, yaw: so && so.yaw || 0 }); } finally { c.restore(); } }
    catch (e) { glFail(); if (typeof console !== 'undefined') console.warn('Xoth: draw', e); ok = false; }
    return ok; }
  /* the rig without drawing (the fight's anchors, the 2D picture) */
  function pose(P) { const R = rig(P), sp = []; for (let i = 0; i < NT; i++) sp.push(spine(R, i)); return { R, sp }; }
  /* where things are (model): the pearl, its eye, each tentacle's tip and the point a blow finds it (its lower length, on the floor),
     the beads (the companion's), the rib arches' tips */
  let ACK = null, ACV = null;
  const akey = P => { if (!P) return null; let s = (P.t || 0) + '|' + (P.rise == null ? 1 : P.rise) + '|' + (P.dead || 0) + '|' + (P.beads == null ? 1 : P.beads) + '|' + (P.look ? P.look[0] + ',' + P.look[1] : ''); if (P.tent) for (const a of P.tent) s += '|' + (a.k || 0).toFixed(4) + (a.q ? a.q[0].toFixed(3) + a.q[1].toFixed(3) : ''); return s; };
  function anchors(P) { const key = akey(P); if (key && key === ACK && ACV) return ACV; const v = anchors0(P); if (key) { ACK = key; ACV = v; } return v; }
  function anchors0(P) { const Q = P ? pose(P) : LAST ? { R: LAST.F.R, sp: LAST.F.sp } : null; if (!Q) return null; const R = Q.R;
    const beads = Q.sp.map((S, i) => { const A = spAt(S, 0.4), big = i === COMP, rb = big ? 0.66 : 0.3, bv = cl(R.P.beads == null ? 1 : R.P.beads); return { c: vadd(A.p, [0, 0, -A.r * 0.8 - (big ? 0.62 : 0.4) * bv - rb * bv]), r: rb * bv, big }; });
    return { C: R.C, eye: vadd(R.C, vmul(R.look, RP)), look: R.look, tips: Q.sp.map(S => S.tip), hit: Q.sp.map(S => { const p = spAt(S, 0.78).p; return [p[0], p[1], 0]; }), spines: Q.sp.map(S => S.pts), beads, comp: beads[COMP] }; }

  /* ================= the beds of petals: baked once a scale (and a flower), laid every frame ================= */
  const BED = { 0: { out: null, inn: null }, 1: { out: null, inn: null } };
  function bakeLayer(kind, flower, kpx) { // kpx: px a tile in the picture
    const BM = bedMeshes(), M = BM[kind], cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (!cv) return null;
    const it = [{ mesh: M, R: I3(), o: [0, 0, 0], al: 1, glow: 0.25, kind: flower, wear: kind === 'outer' ? 0.41 : kind === 'mid' ? 0.77 : 0.13, outline: false, spill: kind === 'outer' ? 0 : kind === 'mid' ? 0.5 : 1 }];
    let res = null; const cx = cv.getContext('2d'); cx.setTransform(1, 0, 0, 1, 0, 0);
    const ok = pass(cx, kpx, it, null, { t: 0, res: 1, cap: lowFx() ? 1400 : 2048, outline: 0, keep: 2, into: (src, W, H, bx0, by0, bw, bh) => { cv.width = W; cv.height = H; const c2 = cv.getContext('2d'); c2.drawImage(src, 0, 0, W, H, 0, 0, W, H); res = { cv, x0: bx0 / kpx, y0: by0 / kpx, w: bw / kpx, h: bh / kpx, k: kpx, W, H }; } });
    INFO.bakes++; return ok ? res : null; }
  function bakeInner(flower, kpx) { const A = bakeLayer('mid', flower, kpx), B = bakeLayer('inner', flower, kpx); if (!A || !B) return null;
    const m = 0.6, x0 = Math.min(A.x0, B.x0) - m, y0 = Math.min(A.y0, B.y0) - m, x1 = Math.max(A.x0 + A.w, B.x0 + B.w) + m, y1 = Math.max(A.y0 + A.h, B.y0 + B.h) + m, sc = A.W / A.w, W = Math.ceil((x1 - x0) * sc), H = Math.ceil((y1 - y0) * sc);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), sh = (L, dx, dy, bl, al) => { c.save(); c.shadowColor = flower ? `rgba(120,30,90,${al})` : `rgba(130,20,60,${al})`; c.shadowBlur = bl * sc; c.shadowOffsetX = dx * sc; c.shadowOffsetY = dy * sc; c.drawImage(L.cv, (L.x0 - x0) * sc, (L.y0 - y0) * sc, L.w * sc, L.h * sc); c.restore(); };
    sh(A, 0.12, 0.22, 0.45, 0.42); sh(B, 0.12, 0.2, 0.4, 0.5);
    return { cv, x0, y0, w: x1 - x0, h: y1 - y0, k: kpx, W, H }; }
  /* the bed under everything (the stage's ground layer): the flower (0 lower, 1 upper), its breath (0..1), at canvas (X0, Y0), k px a tile, the roll */
  function drawBed(c, flower, breath, X0, Y0, k, roll, o) { o = o || {}; const B = BED[flower ? 1 : 0], m0 = c.getTransform ? c.getTransform() : null, dev = (m0 ? Math.max(0.25, Math.hypot(m0.a, m0.b)) : 1) * DRAWK.on(c), want = Math.min(k * dev, lowFx() ? 70 : 110);
    const fresh = L => L && L.k > want * 0.78 && L.k < want * 1.3;
    if (on() && !(win('__XOTH_BED') === 0)) { try { if (!fresh(B.out)) B.out = bakeLayer('outer', flower ? 1 : 0, Math.round(want)) || B.out; if (!fresh(B.inn)) B.inn = bakeInner(flower ? 1 : 0, Math.round(want)) || B.inn; } catch (e) { glFail(); if (typeof console !== 'undefined') console.warn('Xoth: bed', e); } }
    else { if (!fresh(B.out2)) B.out2 = bed2D('out', flower, Math.round(want)); if (!fresh(B.inn2)) B.inn2 = bed2D('inn', flower, Math.round(want)); }
    const gpu = on() && B.out && B.inn && !(win('__XOTH_BED') === 0), Lo = gpu ? B.out : B.out2, Li = gpu ? B.inn : B.inn2; if (!Lo || !Li) return false;
    c.save(); c.translate(X0, Y0); if (roll) c.rotate(roll); if (o.alpha != null) c.globalAlpha *= o.alpha;
    const sc = (o.scale || 1) * (1 + (breath || 0) * 0.018 * (calm() ? 0.5 : 1));
    c.save(); c.scale(sc, sc); c.drawImage(Lo.cv, 0, 0, Lo.cv.width, Lo.cv.height, Lo.x0 * k, Lo.y0 * k, Lo.w * k, Lo.h * k); c.restore();
    if (!o.outerOnly) { const s2 = o.scale || 1; c.save(); c.scale(s2, s2); c.drawImage(Li.cv, 0, 0, Li.cv.width, Li.cv.height, Li.x0 * k, Li.y0 * k, Li.w * k, Li.h * k); c.restore(); }
    c.restore(); return gpu; }
  /* the painted bed (no WebGL): the same petals filled with soft gradients and veins */
  function bed2D(kind, flower, kpx) { if (typeof document === 'undefined') return null; const R0 = 9.6, S = Math.ceil(R0 * 2 * kpx), cv = document.createElement('canvas'); cv.width = cv.height = Math.min(1600, S); const kk = cv.width / (R0 * 2), c = cv.getContext('2d'); c.translate(cv.width / 2, cv.height / 2);
    const P2 = (r, a) => [r * Math.cos(a) * kk, r * Math.sin(a) * kk];
    const leaf = (a, r0, r1, w, cA, cB, vein) => { c.beginPath(); const N = 14; for (let i = 0; i <= N; i++) { const u = i / N, r = lerp(r0, r1, u), hw = w * Math.pow(Math.max(0, Math.sin(PI * Math.min(1, 0.04 + u * 0.96))), 0.55) * (0.62 + 0.38 * u), p = P2(r, a + hw / Math.max(0.5, r)); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }
        for (let i = N; i >= 0; i--) { const u = i / N, r = lerp(r0, r1, u), hw = w * Math.pow(Math.max(0, Math.sin(PI * Math.min(1, 0.04 + u * 0.96))), 0.55) * (0.62 + 0.38 * u), p = P2(r, a - hw / Math.max(0.5, r)); c.lineTo(p[0], p[1]); } c.closePath();
        const g = c.createRadialGradient(0, 0, r0 * kk, 0, 0, r1 * kk); g.addColorStop(0, cA); g.addColorStop(1, cB); c.fillStyle = g; c.fill(); c.strokeStyle = vein; c.lineWidth = Math.max(1, kk * 0.05); c.stroke();
        c.save(); c.clip(); c.globalAlpha = 0.35; for (let j = -3; j <= 3; j++) { c.beginPath(); const p0 = P2(r0, a), p1 = P2(r1 * 0.95, a + j * w * 0.13 / Math.max(1, r1)); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); } c.restore(); };
    const A = flower ? ['#F4C8E0', '#FFF6FA', 'rgba(200,40,130,.5)'] : ['#E86A9E', '#FFD6E6', 'rgba(160,30,80,.45)'];
    if (kind === 'out') for (let i = 0; i < 14; i++) leaf(i / 14 * TAU + 0.11, 3.6, 9.3, 2.05, A[0], A[1], A[2]);
    else { for (let i = 0; i < 10; i++) leaf(i / 10 * TAU + 0.42, 1.35, 6.5, 1.95, A[0], A[1], A[2]); for (let i = 0; i < 7; i++) leaf(i / 7 * TAU + 0.2, 0.55, 3.9, 1.3, A[0], A[1], A[2]);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1.55 * kk); g.addColorStop(0, '#FFE2A0'); g.addColorStop(0.6, '#FFB84A'); g.addColorStop(1, flower ? '#E05AA8' : '#C83A70'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1.55 * kk, 0, TAU); c.fill(); }
    return { cv, x0: -R0, y0: -R0, w: R0 * 2, h: R0 * 2, k: kpx }; }

  /* ================= without WebGL: the same rig in plain 2D ================= */
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  function draw2D(c, P, X0, Y0, k, roll) { const Q = pose(P), R = Q.R, V = view(0, 0, k, 0), S = p => V.toS(p), dead = R.dead, t = R.t;
    c.save(); c.translate(X0, Y0); if (roll) c.rotate(roll); c.globalAlpha *= 1 - dead * 0.4;
    const tube = (pts, rad, col, col2) => { for (let i = 0; i < pts.length - 1; i++) { const a = S(pts[i]), b = S(pts[i + 1]); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = Math.max(1, rad[i] * 2 * k); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      c.strokeStyle = col2; for (let i = 0; i < pts.length - 1; i += 2) { const a = S(pts[i]), b = S(pts[i + 1]); c.lineWidth = Math.max(1, rad[i] * 0.5 * k); c.beginPath(); c.moveTo(a[0], a[1] - rad[i] * k * 0.35); c.lineTo(b[0], b[1] - rad[i] * k * 0.35); c.stroke(); } };
    // the wings behind
    for (const lobe of [1, 0]) for (const sg of [-1, 1]) { c.beginPath(); const o = [0, 0, 0], F = wingFrame(R, sg, lobe), Fc = { root: F.root.slice(), sd: F.sd.slice(), nw: F.nw.slice(), cd: F.cd.slice() }; for (let i = 0; i <= 12; i++) { wingPt(R, sg, i / 12, 0, o, lobe, Fc); const p = S(o); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } for (let i = 12; i >= 0; i--) { wingPt(R, sg, i / 12, 1, o, lobe, Fc); const p = S(o); c.lineTo(p[0], p[1]); } c.closePath();
      const g = c.createLinearGradient(0, -k * 6, 0, 0); g.addColorStop(0, 'rgba(190,240,255,.42)'); g.addColorStop(1, 'rgba(255,190,230,.32)'); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,236,250,.65)'; c.lineWidth = Math.max(1, k * 0.05); c.stroke();
      c.strokeStyle = 'rgba(255,214,240,.35)'; c.lineWidth = Math.max(1, k * 0.025); for (let j = 1; j < 5; j++) { c.beginPath(); for (let i = 0; i <= 8; i++) { wingPt(R, sg, i / 8, j / 5, o, lobe, Fc); const p = S(o); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke(); } }
    // the tentacles behind the pearl, the pearl, the ones in front
    const order = Q.sp.map((S2, i) => [S2.D.A[1], i]).sort((a, b) => a[0] - b[0]).map(e => e[1]);
    const draws = i => { const S2 = Q.sp[i]; tube(S2.pts, S2.rad, '#1E5A5A', 'rgba(255,170,200,.5)'); const b = S(spAt(S2, 0.4).p), big = i === COMP, rb = (big ? 0.66 : 0.3) * k; c.fillStyle = hexA(PAL.HONEY, 0.8); c.beginPath(); c.arc(b[0], b[1] + k * (big ? 1.1 : 0.7), rb, 0, TAU); c.fill(); };
    for (const i of order) if (TENT[i].A[1] < 0) draws(i);
    const cc = S(R.C), r = RP * k, g = c.createRadialGradient(cc[0] - r * 0.35, cc[1] - r * 0.4, r * 0.05, cc[0], cc[1], r); g.addColorStop(0, '#5A5068'); g.addColorStop(0.35, '#1A1420'); g.addColorStop(1, '#06040A'); c.fillStyle = g; c.beginPath(); c.arc(cc[0], cc[1], r, 0, TAU); c.fill();
    c.strokeStyle = hexA('#EDE6F4', 0.8); c.lineWidth = Math.max(1, k * 0.06); c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 2.2 - t * 0.4, rr = r * 0.62 * i / 40; const x = cc[0] + Math.cos(a) * rr, y = cc[1] + r * 0.12 + Math.sin(a) * rr * 0.9; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
    if ((P.eye || 0) > 0.05) { const e = P.eye; c.fillStyle = hexA('#FFC870', e); c.beginPath(); c.arc(cc[0], cc[1] + r * 0.12, r * 0.32 * e, 0, TAU); c.fill(); c.fillStyle = '#05030A'; c.beginPath(); c.arc(cc[0], cc[1] + r * 0.12, r * 0.13 * e, 0, TAU); c.fill(); }
    for (let kq = 0; kq < 4; kq++) { const ak = (P.ribYaw || 0) + PI / 4 + kq * PI / 2, op = (P.ribOpen && P.ribOpen[kq]) || 0, rz = cl(P.ribRaise || 0); c.lineCap = 'round'; const pts = []; for (let j = 0; j <= 10; j++) { const cv2 = ribCurve(op, R.C, j / 10, rz); pts.push(S([R.C[0] + Math.cos(ak) * cv2[0], R.C[1] + Math.sin(ak) * cv2[0], cv2[1]])); }
      for (const [col, w] of [['#1E5A30', 0.42], ['#3E8F5A', 0.3], ['rgba(160,230,140,.7)', 0.08]]) { c.strokeStyle = col; c.lineWidth = Math.max(1, k * w); c.beginPath(); pts.forEach((p, j) => (j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); }
      c.fillStyle = '#2A4A1A'; for (let j = 2; j < 10; j += 2) { const p = pts[j], q = pts[j + 1], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; c.beginPath(); c.moveTo(p[0] + nx * k * 0.15, p[1] + ny * k * 0.15); c.lineTo(p[0] + nx * k * 0.45 + dx * 0.3, p[1] + ny * k * 0.45 + dy * 0.3); c.lineTo(p[0] + nx * k * 0.15 + dx * 0.4, p[1] + ny * k * 0.15 + dy * 0.4); c.fill(); } }
    for (const i of order) if (TENT[i].A[1] >= 0) draws(i);
    // the crimson thread to the pet
    const Lk = P.petLink; if (Lk && Lk.p && (Lk.k || 0) > 0.01) { const sp0 = Q.sp[COMP], A = spAt(sp0, 0.4), a = S(vadd(A.p, [0, 0, -1.4])), b2 = S(Lk.p), taut = cl(Lk.taut || 0), mx = (a[0] + b2[0]) / 2, my = (a[1] + b2[1]) / 2 + (1 - taut) * k * Math.min(1.6, 0.25 * Math.hypot(b2[0] - a[0], b2[1] - a[1]) / k + 0.3) * ZK;
      c.strokeStyle = hexA(PAL.THREAD, 0.9 * cl(Lk.k)); c.lineWidth = Math.max(1.5, k * (0.08 + 0.05 * taut)); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(mx, my, b2[0], b2[1]); c.stroke(); }
    c.restore(); return true; }

  /* ================= its light on the FGFX painter (world canvas coordinates, through the view's roll): 'floor' the shadows and
     the glow where the tentacles enter the petals; 'air' the eye's light, the pollen in the sun, the beads' glints ================= */
  function light(Q, P, X0, Y0, k, roll, layer) { const Qp = pose(P), R = Qp.R, V = view(X0, Y0, k, roll), S = p => V.toS(p), lf = lowFx(), cm = calm(), t = R.t, live = 1 - R.dead;
    if (layer === 'floor') { const c0 = S([R.C[0], R.C[1], 0]); if (R.rise > 0.05) Q.sshadow(c0[0], c0[1], RP * k * 1.6, RP * k * 1.0, 0.32 * R.rise * live, '#2A0A20');
      for (const S2 of Qp.sp) { const p = S([S2.D.A[0], S2.D.A[1], 0]); Q.sshadow(p[0], p[1], k * 0.75, k * 0.5, 0.25 * live * R.rise, '#2A0A20'); if (!lf) Q.glow(p[0], p[1], k * 0.9, PAL.FUCH, 0.12 * live * (1 + R.beat)); }
      return; }
    if (!(live > 0.01) || R.rise < 0.02) return;
    const A = anchors(P), e = S(A.eye), ey = P.eye || 0;
    Q.glow(e[0], e[1], RP * k * (0.6 + 0.6 * ey), ey > 0.3 ? PAL.HONEY_HI : '#E8D8F8', (0.1 + 0.25 * ey + 0.2 * R.beat + 0.15 * (P.glow || 0)) * live);
    if ((P.crack || 0) > 0.05) { const cc = S(R.C); Q.glow(cc[0], cc[1], RP * k * 1.9, PAL.HONEY, 0.22 * P.crack * live); }
    if (R.beat > 0.05) { const cc = S(R.C); Q.ring(cc[0], cc[1], RP * k * (1.1 + 1.4 * (1 - R.beat)), '#FFD0E4', 0.35 * R.beat * live, k * 0.12); }
    if (BX.thr && (P.thread && P.thread.k > 0.05)) { const a = S(BX.thr.a), b2 = S(BX.thr.b), e2 = S(BX.thr.e), kk = cl(P.thread.k); Q.rbeam(a[0], a[1], b2[0], b2[1], k * 0.38, PAL.THREAD, 0.55 * kk * live, 0, 1); Q.rbeam(b2[0], b2[1], e2[0], e2[1], k * 0.3, PAL.THREAD, 0.4 * kk * live, 0, 1); }
    A.beads.forEach((b, i) => { if (b.r < 0.03) return; const p = S(b.c); Q.glow(p[0], p[1], b.r * k * (b.big ? 3.2 : 2.4), PAL.HONEY, (b.big ? 0.32 + 0.3 * (P.comp || 0) : 0.16 + 0.2 * R.beat) * live); if (!lf) Q.star(p[0] - b.r * k * 0.35, p[1] - b.r * k * 0.4, k * (b.big ? 0.3 : 0.16), 0.7 * live, '#FFF8E0');
      // (R13 XO3) its amber drop: gathering under the bead, falling to the petals, a little splash of gold
      if (cm) return; const u = (t * (b.big ? 0.22 : 0.31) + i * 0.29 + 0.1) % 1, bot = vadd(b.c, [0, 0, -b.r * 0.95]);
      if (u < 0.55) { const g2 = sstep(0, 0.55, u), q = S(vadd(bot, [0, 0, -0.06 * g2])); Q.glow(q[0], q[1], k * (0.05 + 0.08 * g2), PAL.HONEY, 0.75 * live); Q.star(q[0], q[1] - k * 0.02, k * 0.05 * g2, 0.8 * live, '#FFF4D0'); }
      else if (u < 0.8) { const f = (u - 0.55) / 0.25, z = bot[2] * (1 - f * f), q = S([bot[0], bot[1], z]), q0 = S([bot[0], bot[1], Math.min(bot[2], z + 0.35 * f)]); Q.rbeam(q0[0], q0[1], q[0], q[1], k * 0.07, PAL.HONEY, 0.7 * live, 0, 1); Q.glow(q[0], q[1], k * 0.13, PAL.HONEY_HI, 0.8 * live); }
      else { const f = (u - 0.8) / 0.2, q = S([bot[0], bot[1], 0]); Q.ring(q[0], q[1], k * (0.1 + 0.45 * f), PAL.HONEY_HI, 0.6 * (1 - f) * live, k * 0.05, GY); if (!lf) for (let j = 0; j < 3; j++) { const aa = j * 2.1 + i, qq = S([bot[0] + Math.cos(aa) * 0.3 * f, bot[1] + Math.sin(aa) * 0.3 * f, Math.sin(PI * f) * 0.25]); Q.star(qq[0], qq[1], k * 0.06, 0.7 * (1 - f) * live, '#FFE8B0'); } } });
    // the crimson thread to the pet: its glow, brighter as it draws taut
    if (BX.lnk && P.petLink && (P.petLink.k || 0) > 0.05) { const a = S(BX.lnk.a), b2 = S(BX.lnk.b), tt = cl(P.petLink.taut || 0); Q.rbeam(a[0], a[1], b2[0], b2[1], k * (0.12 + 0.3 * tt), PAL.THREAD, (0.12 + 0.45 * tt) * cl(P.petLink.k) * live, 0, 1); }
    // pollen drifting through the sun over the flower
    if (!cm) for (let i = 0; i < (lf ? 6 : 16); i++) { const h1 = hh(i, 3), h2 = hh(i, 7), u = (t * (0.05 + 0.04 * h1) + h2) % 1, a = h1 * TAU + t * 0.1, rr = 1.5 + 5.5 * h2, p = S([Math.cos(a) * rr, Math.sin(a) * rr / GY, 0.6 + u * 5.5]); Q.star(p[0], p[1], k * (0.1 + 0.08 * h1), 0.55 * Math.sin(PI * u) * live, i % 3 ? '#FFF2C8' : '#FFD0E8'); } }

  /* ================= the loading screen's jobs, the studio, letting go ================= */
  function preload(P) { if (P && P.gl === false) return []; return [() => { on(); }, () => { if (!on()) return; const cv = document.createElement('canvas'); cv.width = cv.height = 16; const c = cv.getContext('2d');
    try { draw(c, { t: 1 }, 8, 8, 0.5, 0); bedMeshes(); } catch (e) { /* (the 2D picture) */ } cv.width = cv.height = 1; }]; }
  function release() { LAST = null; BX.R = null; BX.sp = null; BX.vp = null; for (const f of [0, 1]) { BED[f].out = BED[f].inn = BED[f].out2 = BED[f].inn2 = null; }
    if (typeof GLM !== 'undefined' && GLM.free) { if (MESH) for (const k in MESH) { try { GLM.free(MESH[k]); } catch (e) {} } if (BEDM) for (const k in BEDM) { try { GLM.free(BEDM[k]); } catch (e) {} } } }
  /* tests: the model alone at canvas (x, y) (the orchid's centre), k px a tile, for a pose, on its bed */
  function studio(c, x, y, k, P, o) { o = o || {}; P = Object.assign({ t: 2, rise: 1, beads: 1 }, P); if (o.bed !== false) drawBed(c, P.flower || 0, 0.5, x, y, k, 0); const ok = draw(c, P, x, y, k, 0, { yaw: o.yaw || 0, cap: o.cap }); if (!ok && o.fallback !== false) draw2D(c, P, x, y, k, 0); return ok; }
  const info = () => Object.assign({ gpu: on(), meshMs: Math.round(MESH_MS), tris: MESH ? Object.values(MESH).reduce((s, M) => s + (M.ntri || 0), 0) : 0, bedTris: BEDM ? Object.values(BEDM).reduce((s, M) => s + (M.ntri || 0), 0) : 0 }, INFO);
  return { on, fg, draw, draw2D, drawBed, light, pose, anchors, preload, release, studio, info, view, TENT, AR, AN_R, RP, ZP, GY, ZK, PAL, COMP, wm };
})();
/* the loading screen of the Love stage warms its meshes and its program (chained onto R'lyeh's Rf.preload, as Azathoth's) */
try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13xoth) { Rf.__r13xoth = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } }
  let b = []; try { if (Pp && Pp.F && Pp.F.biome === 'r13love' && !(typeof window !== 'undefined' && window.__XOTH_WARM === 0)) b = R13_XOTH_GL.preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ }
if (typeof window !== 'undefined') window.R13_XOTH_GL = R13_XOTH_GL;
