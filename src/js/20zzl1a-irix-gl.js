/* ---------- (v484 XI) IRIX, THE WALKING CATHEDRAL in three dimensions (Rift 12's first boss: the forecourt) ----------
   The beast of 20zzl1-rift-fiend-cath-1.js as a sculpted, lit GPU model, posed every frame on the fight's own skeleton (its RIG: pose(),
   legPose(), pendPose(): every part lies where the fight's hit areas are; nothing here writes the fight's state).
   On MOON3 (20zka: one GPU pass a boss a frame in the fight's own camera), BAS3 (20zva: a group mesh, many parts placed per frame in one
   draw), YUG3 / AUR3 (20z7a / 20z4a: lights, a model's GL state and failures, still pictures per zoom, buffers freed with the stage).
   Materials XI-CATH-MAT 1570..1574 (20k5uz, a standalone block), lit as Rift 03's and Rift 11's bosses (albedo, roughness, clear coat,
   cavity, occluder spheres for occlusion and soft key shadows between parts, sky / floor bounce, a reflected environment, rim):
   1570 bone porcelain (.0 the roof's marble tiles in courses, kintsugi gold in their cracks; .1 the walls' ashlar; .2 blocks and
   carved trim), 1571 black lacquer (.0 a limb's inlaid panel under a deep clear coat, gold filigree; .1 cast iron), 1572 gold (.0
   tarnished, .1 a joint's turned brass face with its four-lobed cross and bolts, .3 polished, .4 the cracked plate on a flank, its
   cracks filling with the bell's light), 1573 light (.0 a flank's door-shaped aperture, each blinking in its own time; .3 the
   pendulum's pupil), 1574 the impossible insides (.0 the lit corridor seen through the mouth: a hall in one-point perspective whose
   far end follows the eye, receding farther than the body could hold; .1 the stars under the lifted shell; .2 a gate's opening).
   THE NAVE: a keel of dark iron under ashlar walls, a plinth and a cornice in gold, buttress piers between the bays, three pointed
   apertures a flank, a gold hip housing for each limb, the cracked gold plate between the first two bays of each flank (the one
   that faces the beam's exit is lit). THE SHELL: three overlapping roof plates (each two steep slabs of marble tiles with a gold
   ridge beam and crest, gold verges and eaves, a rose medallion), lifting off the walls at half health over a hump of stars;
   the broken spire leans from the rear plate (a tower stage, a belfry, an octagonal spire sheared off, pinnacles, one missing).
   THE MOUTH: the front gable in two halves that part along the vertical seam (each: a pier of square blocks, voussoirs up to the
   point, a lantern), the corridor behind them, the eye-shaped pendulum (a gold vesica, an iris ring, a lit pupil) on its rod.
   SIX LIMBS: a brass joint at hip, knee and ankle (a turned face, a cross, bolts), thigh and shin of black lacquer in eight faces (four
   panels, four gold chamfers: gold-edged), a piston across each knee, a broad six-sided foot with a gold base and arches.
   Draws: the hull, the three roof plates, one group (legs, jaw halves, pendulum): 5 (and their outline hulls). The run's ghost is a
   second pass while a charge winds up (the same meshes, a mint silhouette). Detail levels: MOON3's (0 on High; 1 otherwise).
   The gates' and pedestals' pictures for CATH_PASSAGE (GATE_GL) are made here too: still meshes kept as pictures per zoom.
   (v486 ZI) Its direct attacks drawn from the same skeleton: the talon stomp's raised foot, the bite's coiled crouch and wide mouth
   (the gable halves swing to 0.3 rad), the shrug's heaving roof plates (RIG.shrugZ), the flung roof tiles tumbling in the group (six slots,
   RIG.tilePos), its apertures flaring while a direct attack winds up (M.tell). */
const IRIX_GL = (() => {
  const MN = MOON3, Y = YUG3, A = AUR3, K = GB_KIT, { TAU, lerp, vadd, vsub, vmul, vnrm, vcross, vdot, vlen, M3 } = K, nowMs = K.nowMs;
  const S3 = {}; for (const k of ['group', 'gput', 'ghide', 'gdone']) S3[k] = (...a) => BAS3[k](...a);
  const cl = (x, a, b) => x < (a == null ? 0 : a) ? (a == null ? 0 : a) : x > (b == null ? 1 : b) ? (b == null ? 1 : b) : x, sm = u => { u = cl(u); return u * u * (3 - 2 * u); };
  // the forecourt's light: a warm ivory key from the upper left, a violet dusk behind (the rim), plum bounce off the black floor
  const LT = { lk: vnrm([-0.5, 0.4, 0.77]), ls: vnrm([0.12, 0.25, 0.96]), lr: vnrm([0.38, -0.86, 0.34]), key: [1.72, 1.6, 1.5], rim: [1.2, 0.72, 1.55] };
  Y.LIGHT.forecourt = LT; A.LIGHT.forecourt = LT;
  const MAT = { ROOF: 1570, WALL: 1570.1, BLOCK: 1570.2, LAC: 1571, IRON: 1571.1, GOLD: 1572, BRASS: 1572.1, POLISH: 1572.3, PLATE: 1572.4, WIN: 1573, MINT: 1573.1, LAMP: 1573.2, EYE: 1573.3, PORTAL: 1574, STARS: 1574.1, GATE: 1574.2 };
  const COL = { MINT: '#9CF0DE', GOLD_HI: '#F2DDA0', WARM: '#FFC978', HOT: '#FFF6E0' };
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.irix ? FIEND_DEFS.irix.RIG : null; } catch (e) { return null; } };
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null], CFG = [{ q: 1, det: 1 }, { q: 0.6, det: 0 }];
  const G = A.model('Irix', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  /* ---- mesh helpers ---- */
  const tubes = (B, pts, r, m, seg) => { const n = pts.length - 1; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1], d = vsub(b, a), l = vlen(d) || 1, e = r * 0.45 / l; B.tube(i ? vsub(a, vmul(d, e)) : a, i === n - 1 ? b : vadd(b, vmul(d, e)), r, r, m, { seg: seg || 6, cap0: i ? false : 'round', cap1: i === n - 1 ? 'round' : false }); } };   // (each stretch runs a little into the next: no joints to model)
  // a pointed arch's outline from its left springing over the point to its right: [x, z] (w its half width, zs the springing's height)
  function gothic(w, zs, n) { const R = w * 1.35, cx = w * 0.35, th = Math.acos(-cx / R), L = []; for (let i = 0; i <= n; i++) { const a = Math.PI - (Math.PI - th) * i / n; L.push([cx + R * Math.cos(a), zs + R * Math.sin(a)]); } const out = L.slice(); for (let i = n - 1; i >= 0; i--) out.push([-L[i][0], L[i][1]]); return out; }
  const gothicHalf = (w, zs, z) => { const R = w * 1.35, cx = w * 0.35, dz = z - zs; return dz <= 0 ? w : Math.max(0, Math.sqrt(Math.max(0, R * R - dz * dz)) - cx); }, gothicTop = (w, zs) => zs + Math.sqrt(Math.pow(w * 1.35, 2) - Math.pow(w * 0.35, 2));
  // a door-shaped pane (a pointed arch filled), in the plane across `ax` ('y': x-z plane at y; 'x': y-z plane at x); m its material, e / a its attributes
  function pane(B, o, m) { const top = gothicTop(o.w, o.zs), nv = o.nv || 8; B.surf((u, v) => { const z = lerp(o.z0, top, v), h = gothicHalf(o.w, o.zs, z), d = (u * 2 - 1) * h * (o.flip ? -1 : 1); return o.ax === 'x' ? [o.at, o.c + d, z] : [o.c + d, o.at, z]; }, 4, nv, () => m, { e: (u, v) => (o.e ? o.e(u, v) : u), a: (u, v) => (o.a ? o.a(u, v) : v), flip: !!o.fl }); }

  /* ---------- the hull (the body's frame: x forward, y left, z up from the floor it stands on) ---------- */
  function hullMesh(R0, C) { const B = GLM.builder(C.q), Gg = R0.GEO, x0 = Gg.X0, x1 = Gg.X1, hw = Gg.HW, z0 = Gg.Z0, z1 = Gg.Z1, xm = (x0 + x1) / 2, hl = (x1 - x0) / 2;
    // the keel: dark iron under the nave, ribbed
    B.box([xm - 0.15, 0, z0 - 0.14], [hl - 0.2, hw - 0.2, 0.2], 0.07, MAT.IRON); B.box([xm, 0, z0 - 0.5], [hl - 0.7, 0.26, 0.16], 0.06, MAT.IRON);
    for (let i = 0; i < 8; i++) B.box([x0 + 0.8 + i * 1.16, 0, z0 - 0.4], [0.1, hw - 0.12, 0.1], 0.035, MAT.IRON);
    // the walls: ashlar, a plinth and a cornice with gold lines
    for (const sd of [-1, 1]) { B.box([xm - 0.1, sd * (hw - 0.15), (z0 + z1) / 2], [hl - 0.12, 0.15, (z1 - z0) / 2], 0.02, MAT.WALL);
      B.box([xm - 0.1, sd * (hw + 0.05), z0 + 0.17], [hl - 0.06, 0.13, 0.17], 0.05, MAT.BLOCK); B.box([xm - 0.1, sd * (hw + 0.11), z0 + 0.38], [hl - 0.04, 0.09, 0.04], 0.025, MAT.GOLD);
      B.box([xm - 0.1, sd * (hw + 0.08), z1 - 0.13], [hl - 0.02, 0.17, 0.11], 0.05, MAT.BLOCK); B.box([xm - 0.1, sd * (hw + 0.16), z1 - 0.3], [hl - 0.02, 0.07, 0.035], 0.02, MAT.GOLD); B.box([xm - 0.1, sd * (hw - 0.1), z1 + 0.03], [hl - 0.1, 0.2, 0.05], 0.02, MAT.GOLD); }
    B.box([x0 + 0.15, 0, (z0 + z1) / 2], [0.15, hw, (z1 - z0) / 2], 0.02, MAT.WALL);
    // the rear gable under the last roof plate, a gold rose in it
    { const zr = Gg.ROOF[2].zr - 0.25; B.surf((u, v) => { const z = lerp(z1, zr, v), h = hw * (1 - v) + 0.02; return [x0 + 0.02, (u * 2 - 1) * h, z]; }, 4, 6, () => MAT.WALL, { flip: false }); B.torX([x0 - 0.02, 0, z1 - 0.9], 0.62, 0.075, MAT.GOLD, { seg: 20, rseg: 6 }); B.ell([x0 + 0.0, 0, z1 - 0.9], [0.04, 0.52, 0.52], MAT.MINT, { seg: 12, rings: 5 }); }
    // buttress piers between the bays (not where the cracked plate hangs), each stepped, with a gold cap and a pinnacle
    for (const sd of [-1, 1]) for (const px of [3.92, -2.1, -5.02]) { B.box([px, sd * (hw + 0.2), z0 + 0.9], [0.26, 0.22, 0.9], 0.05, MAT.BLOCK); B.box([px, sd * (hw + 0.12), z0 + 2.02], [0.2, 0.13, 0.24], 0.04, MAT.BLOCK); B.box([px, sd * (hw + 0.22), z0 + 1.8], [0.29, 0.25, 0.045], 0.02, MAT.GOLD); if (C.det) B.sph([px, sd * (hw + 0.3), z0 + 1.9], 0.07, MAT.GOLD, 6); }
    // the apertures: three door-shaped panes a flank (their light and blinking in the material), a gold frame, a sill
    for (const sd of [-1, 1]) for (const wx of Gg.WIN) { const y = sd * (hw + 0.012), WZ = Gg.WINZ; pane(B, { ax: 'y', at: y, c: wx, w: 0.42, z0: WZ[0], zs: WZ[1], flip: sd < 0, fl: sd > 0 }, MAT.WIN);
      const out = gothic(0.47, WZ[1], C.det ? 4 : 3).map(p => [wx + p[0], y + sd * 0.04, p[1]]); tubes(B, [[wx - 0.47, y + sd * 0.04, WZ[0] - 0.02]].concat(out, [[wx + 0.47, y + sd * 0.04, WZ[0] - 0.02]]), 0.05, MAT.GOLD, 5);
      B.box([wx, sd * (hw + 0.09), WZ[0] - 0.06], [0.58, 0.1, 0.05], 0.025, MAT.BLOCK); if (C.det) B.sph([wx, y + sd * 0.05, gothicTop(0.47, WZ[1]) + 0.07], 0.06, MAT.GOLD, 6); }
    // the hip housings: a dark socket in a gold ring for each limb
    for (const sd of [-1, 1]) for (const hx of Gg.HIPS) { B.box([hx, sd * (hw - 0.12), Gg.HIPH - 0.05], [0.62, 0.2, 0.42], 0.06, MAT.IRON); B.torY([hx, sd * (hw + 0.08), Gg.HIPH], 0.7, 0.11, MAT.GOLD, { seg: Math.round(22 * C.q), rseg: 6 }); B.ell([hx, sd * (hw + 0.02), Gg.HIPH], [0.64, 0.14, 0.64], MAT.IRON, { seg: 14, rings: 5 }); }
    // the cracked gold plates, one a flank (the lit one faces the beam's exit): a round shield on four clamps
    for (const sd of [-1, 1]) { const Pq = Gg.PLATE; B.push([0, sd, 0], [sd, 0, 0], [0, 0, -1], [Pq.x, sd * (hw + 0.02), Pq.z]); B.lathe([[0, Pq.r + 0.1], [0.07, Pq.r + 0.1, MAT.GOLD], [0.11, Pq.r, MAT.GOLD], [0.11, Pq.r, MAT.PLATE], [0.15, Pq.r * 0.86, MAT.PLATE], [0.17, 0.0, MAT.PLATE]], MAT.GOLD, { seg: Math.round(28 * C.q) + 4 }); B.pop();
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; B.box([Pq.x + Math.cos(a) * (Pq.r + 0.06), sd * (hw + 0.1), Pq.z + Math.sin(a) * (Pq.r + 0.06)], [0.1, 0.1, 0.1], 0.035, MAT.IRON); } }
    // under the shell: a hump of stars (seen in the gap when the roof plates lift), and the lit mouth's corridor behind the front gable
    { const RF = Gg.ROOF, top = x => (x > RF[0].x0 + 0.3 ? RF[0].zr : x > RF[1].x0 + 0.3 ? RF[1].zr : RF[2].zr) - 0.55; B.surf((u, v) => { const s = u * 2 - 1, x = lerp(x0 + 0.2, x1 - 0.25, v), y = s * (hw - 0.12), z = lerp(z1 + 0.06, top(x), 1 - Math.abs(s)); return [x, y, z]; }, 8, 12, () => MAT.STARS); }
    { const yy = hw - 0.12, zt = 7.2, xp = x1 - 0.55; B.surf((u, v) => [xp, yy - u * 2 * yy, lerp(z0 - 0.06, zt, v)], 2, 2, () => MAT.PORTAL, { e: u => u, a: (u, v) => v });
      B.box([x1 + 0.02, 0, z0 - 0.05], [0.3, 1.62, 0.08], 0.04, MAT.BLOCK); B.box([x1 + 0.34, 0, z0 - 0.06], [0.05, 1.62, 0.07], 0.02, MAT.GOLD); B.box([x1 - 0.3, 0, z0 + 0.0], [0.3, hw - 0.1, 0.04], 0.01, MAT.IRON); }
    return B.done(); }

  /* ---------- a roof plate (its own frame: the middle of its ridge line's foot, at the eaves' height) ---------- */
  function roofMesh(R0, C, k) { const B = GLM.builder(C.q), Rf = R0.GEO.ROOF[k], hl = (Rf.x1 - Rf.x0) / 2, hr = Rf.zr - Rf.ze, ye = Rf.ye, Ls = Math.hypot(ye, hr), a = ye / Ls, b = hr / Ls;
    for (const sd of [-1, 1]) { B.push([sd, 0, 0], [0, sd * a, -b], [0, b, a].map((v, i) => i === 1 ? sd * v : v), [0, 0, hr]);
      B.box([0, Ls / 2, 0], [hl, Ls / 2 + 0.03, 0.085], 0.04, MAT.ROOF);
      // gold verges at both ends, the eaves' gold edge, crockets up the front verge
      for (const e of [-1, 1]) B.box([e * (hl + 0.02), Ls / 2 + 0.02, 0.03], [0.09, Ls / 2 + 0.08, 0.14], 0.04, MAT.GOLD);
      B.box([0, Ls + 0.05, -0.02], [hl + 0.06, 0.07, 0.12], 0.035, MAT.GOLD);
      if (C.det) for (let i = 1; i < 6; i++) B.sph([sd * (hl + 0.02), Ls * i / 6, 0.2], 0.085, MAT.GOLD, 6);
      B.pop();
      // a dormer on each slope of the first two plates (the concept's): a little gable standing out of the tiles, a quatrefoil rose in it
      if (k < 2) dormer(B, C, sd, k === 0 ? -hl * 0.18 : hl * 0.05, ye, hr); }
    // the ridge beam and its crest
    B.tube([-hl - 0.05, 0, hr + 0.05], [hl + 0.05, 0, hr + 0.05], 0.12, 0.12, MAT.GOLD, { seg: 8 });
    for (let i = 0, n = Math.round((C.det ? 9 : 5)); i < n; i++) { const x = lerp(-hl + 0.3, hl - 0.3, i / (n - 1)); B.spike([x, 0, hr + 0.12], [x, 0, hr + 0.46], 0.07, MAT.GOLD, { seg: 4 }); }
    if (k === 0) { // the front gable's apex: a tall finial with a cross-piece
      B.tube([hl, 0, hr], [hl, 0, hr + 0.95], 0.085, 0.03, MAT.GOLD, { seg: 6 }); B.tube([hl, -0.26, hr + 0.62], [hl, 0.26, hr + 0.62], 0.04, 0.04, MAT.GOLD, { seg: 5 }); B.sph([hl, 0, hr + 0.98], 0.08, MAT.POLISH, 8); B.sph([hl, 0, hr + 0.3], 0.13, MAT.GOLD, 8); }
    if (k === 2) spire(B, R0, C, R0.GEO.SPIRE.x - (Rf.x0 + Rf.x1) / 2, hr);
    return B.done(); }
  /* a dormer (the roof plate's frame: x along the ridge, y across (sd its slope), z up from the eaves; the ridge hr over y 0, the eaves at |y| ye):
     an ashlar front standing upright part way down the slope (a wall and a gable over it), its cheeks back into the tiles, a small tiled
     roof whose ridge runs down the slope, gold verges and a finial, a sill; in the gable a rose: a mint lens behind a gold ring and four
     gold lobes (a quatrefoil) */
  function dormer(B, C, sd, gx, ye, hr) { const yf = ye * 0.6, zs = y => hr * (1 - Math.abs(y) / ye) + 0.1, zb = zs(yf) - 0.08, w = 0.56, hw2 = 0.5, hg = 0.72, dd = 0.95, zE = zb + hw2, zA = zE + hg, yF = sd * yf;
    const half = z => (z <= zE ? w : w * Math.max(0, (zA - z) / hg));
    B.surf((u, v) => { const z = lerp(zb, zA, v); return [gx + (u * 2 - 1) * half(z), yF, z]; }, 2, 6, () => MAT.WALL, { flip: sd > 0 });
    for (const e of [-1, 1]) B.box([gx + e * (w - 0.03), sd * (yf - dd / 2), zb + hw2 / 2 + 0.02], [0.05, dd / 2, hw2 / 2 + 0.06], 0.02, MAT.WALL);
    B.surf((u, v) => { const s = u * 2 - 1, ov = 0.14, x = gx + s * (w + ov), y = sd * lerp(yf + 0.16, yf - dd - 0.2, v), z = zA + 0.06 - (Math.abs(s) * (w + ov)) * hg / w; return [x, y, z]; }, 2, 3, () => MAT.ROOF, { flip: sd > 0 });
    // the verges (gold, up the gable's edges to the apex), the finial, a pier cap at each foot of the gable, the sill
    for (const e of [-1, 1]) B.tube([gx + e * (w + 0.16), sd * (yf + 0.17), zE - 0.08], [gx, sd * (yf + 0.17), zA + 0.1], 0.06, 0.06, MAT.GOLD, { seg: 5 });
    B.tube([gx, sd * (yf + 0.17), zA + 0.06], [gx, sd * (yf + 0.17), zA + 0.62], 0.06, 0.02, MAT.GOLD, { seg: 5 }); B.sph([gx, sd * (yf + 0.17), zA + 0.22], 0.085, MAT.POLISH, 6);
    if (C.det) B.tube([gx, sd * (yf + 0.17) - 0.16, zA + 0.44], [gx, sd * (yf + 0.17) + 0.16, zA + 0.44], 0.03, 0.03, MAT.GOLD, { seg: 4 });
    for (const e of [-1, 1]) { B.box([gx + e * (w + 0.02), sd * (yf + 0.06), zE - 0.06], [0.1, 0.1, 0.06], 0.02, MAT.GOLD); if (C.det) B.spike([gx + e * (w + 0.02), sd * (yf + 0.06), zE], [gx + e * (w + 0.02), sd * (yf + 0.06), zE + 0.34], 0.06, MAT.GOLD, { seg: 4 }); }
    B.box([gx, sd * (yf + 0.07), zb + 0.05], [w + 0.08, 0.09, 0.05], 0.02, MAT.BLOCK);
    // the rose: centred low in the front, a lens of mint light, a gold ring, four lobes, a gold boss
    { const rc = zb + hw2 * 0.62 + 0.12, rr = 0.33, yr = yF + sd * 0.03; B.ell([gx, yr, rc], [rr, 0.03, rr], MAT.MINT, { seg: 14, rings: 4 }); B.torY([gx, yr + sd * 0.03, rc], rr + 0.02, 0.05, MAT.GOLD, { seg: Math.round(18 * C.q) + 4, rseg: 5 });
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; B.torY([gx + Math.cos(a) * rr * 0.42, yr + sd * 0.04, rc + Math.sin(a) * rr * 0.42], rr * 0.4, 0.028, MAT.GOLD, { seg: C.det ? 12 : 8, rseg: 4 }); }
      B.sph([gx, yr + sd * 0.05, rc], 0.06, MAT.POLISH, 6); } }
  // the broken spire on the rear plate: leaning back, a tower stage, a belfry of four dark openings, an octagonal spire sheared off, pinnacles (one gone)
  function spire(B, R0, C, sx, hr) { const t = 0.27, ct = Math.cos(t), st = Math.sin(t); B.push([ct, 0, st], [0, 1, 0], [-st, 0, ct], [sx, 0, hr - 0.55]);
    B.box([0, 0, 0.75], [0.6, 0.6, 0.78], 0.05, MAT.BLOCK); B.box([0, 0, 1.56], [0.68, 0.68, 0.06], 0.03, MAT.GOLD);
    B.box([0, 0, 2.15], [0.5, 0.5, 0.56], 0.04, MAT.BLOCK);
    for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); B.push([s, -c, 0], [c, s, 0], [0, 0, 1], [c * 0.505, s * 0.505, 0]); pane(B, { ax: 'y', at: 0.0, c: 0, w: 0.2, z0: 1.75, zs: 2.18, nv: 5 }, MAT.STARS); if (C.det) tubes(B, gothic(0.23, 2.18, 3).map(p => [p[0], 0.02, p[1]]), 0.03, MAT.GOLD, 4); B.pop(); }
    B.box([0, 0, 2.76], [0.58, 0.58, 0.055], 0.03, MAT.GOLD);
    for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2 + Math.PI / 4, c = Math.cos(a) * 0.72, s = Math.sin(a) * 0.72; if (f === 1) { B.spike([c, s, 1.6], [c * 1.05, s * 1.05, 1.86], 0.12, MAT.BLOCK, { seg: 4 }); continue; } B.spike([c, s, 1.6], [c, s, 2.5], 0.13, MAT.BLOCK, { seg: 4 }); B.sph([c, s, 2.52], 0.045, MAT.GOLD, 5); }
    // the spire: eight sides, banded in gold, broken off: jagged shards at the break
    B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe([[2.8, 0.5], [3.5, 0.39], [3.5, 0.39, MAT.GOLD], [3.5, 0.425, MAT.GOLD], [3.58, 0.425, MAT.GOLD], [3.58, 0.375, MAT.GOLD], [3.58, 0.375], [4.35, 0.25]], MAT.BLOCK, { seg: 8, edge: j => (j === 0 ? 0.2 : 0.7) }); B.pop();
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4, r = 0.17, h = [0.75, 0.3, 0.5, 0.18, 0.62][i]; B.crystal([Math.cos(a) * r, Math.sin(a) * r, 4.3], [Math.cos(a) * r * 0.7 - 0.08, Math.sin(a) * r * 0.7, 4.35 + h], 0.13, MAT.BLOCK, { n: 4, seed: i + 1, base: 0.9 }); }
    B.pop(); }

  /* ---------- the parts placed in the group each frame (unit pieces) ---------- */
  // a limb's segment along x 0..1: eight faces: four lacquer panels (edge along, aux across 0..1) and four gold chamfers; tp its taper
  function ubeam(C, tp, mPanel) { const B = GLM.builder(C.q), ch = 0.2, P8 = [[1 - ch, 1], [1, 1 - ch], [1, -(1 - ch)], [1 - ch, -1], [-(1 - ch), -1], [-1, -(1 - ch)], [-1, 1 - ch], [-(1 - ch), 1]];
    for (let f = 0; f < 8; f++) { const p0 = P8[f], p1 = P8[(f + 1) % 8], gold = f % 2 === 0;
      B.surf((u, v) => { const s = lerp(1, tp, u); return [u, lerp(p0[0], p1[0], v) * s, lerp(p0[1], p1[1], v) * s]; }, gold ? 1 : 4, gold ? 1 : 2, () => (gold ? MAT.GOLD : mPanel), { e: u => u, a: (u, v) => v, flip: true }); }
    return B.done(); }
  // a joint: a drum along x (-0.5 .. 0.5), radius 1: both faces turned brass (edge the radius, aux the angle), the rim gold, a hub cap
  function udisc(C) { const B = GLM.builder(C.q), n = Math.max(12, Math.round(20 * C.q));
    B.surf((u, v) => { const a = u * TAU; return [v - 0.5, Math.cos(a), Math.sin(a)]; }, n, 2, () => MAT.LAC + 0.2, { e: () => 0.6, a: u => u }); for (const x of [-0.34, 0.34]) B.torX([x, 0, 0], 1.0, 0.07, MAT.GOLD, { seg: n, rseg: 4 });
    for (const sd of [-1, 1]) B.surf((u, v) => { const a = u * TAU * sd, r = 1 - v; return [sd * (0.5 + 0.12 * Math.sin(Math.min(1, v * 1.6) * Math.PI / 2)), Math.cos(a) * r, Math.sin(a) * r]; }, n, 4, () => MAT.BRASS, { e: (u, v) => 1 - v, a: u => u });
    return B.done(); }
  // a foot: six-sided, flared: a gold base, lacquered faces with a gold arch on each, a gold collar (z 0 .. 1, radius 1 at the floor)
  function ufoot(C) { const B = GLM.builder(C.q), Gd = MAT.GOLD, Lc = MAT.LAC + 0.2, Ir = MAT.IRON; B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]);
    B.lathe([[0, 0.9, Gd], [0, 1.0, Gd], [0.16, 1.0, Gd], [0.22, 0.92, Gd], [0.22, 0.92, Lc], [0.66, 0.6, Lc], [0.66, 0.6, Gd], [0.68, 0.67, Gd], [0.78, 0.67, Gd], [0.84, 0.52, Gd], [0.84, 0.52, Ir], [1.0, 0.44, Ir], [1.0, 0.0, Ir]], Gd, { seg: 6, edge: j => (j === 4 ? 0.05 : j === 5 ? 0.95 : 0.5) }); B.pop();
    if (C.det) for (let f = 0; f < 6; f++) { const a = (f + 0.5) / 6 * TAU, c = Math.cos(a), s = Math.sin(a), rr = 0.92 * 0.866 + 0.01; B.push([s, -c, 0], [0.809 * c, 0.809 * s, 0.588], [-0.588 * c, -0.588 * s, 0.809], [c * rr, s * rr, 0.22]);
        tubes(B, [[-0.2, 0.012, 0.03]].concat(gothic(0.2, 0.2, 2).map(p => [p[0], 0.012, p[1]]), [[0.2, 0.012, 0.03]]), 0.024, Gd, 4); B.pop(); }
    return B.done(); }
  // (v486 ZI) a roof tile flung by the shrug: a slab of the roof's marble (a little curved), a gold lip along its lower edge (centred, ~1 x 0.66)
  function utile(C) { const B = GLM.builder(C.q); B.surf((u, v) => { const x = (u - 0.5) * 1.0, y = (v - 0.5) * 0.66; return [x, y, 0.06 - 0.1 * y * y]; }, 3, 3, () => MAT.ROOF, { e: u => u, a: (u, v) => v });
    B.surf((u, v) => { const x = (u - 0.5) * 1.0, y = (v - 0.5) * 0.66; return [x, -y, -0.04 - 0.1 * y * y]; }, 2, 2, () => MAT.WALL, { e: u => u, a: (u, v) => v });
    B.box([0, -0.33, 0.0], [0.5, 0.05, 0.07], 0.025, MAT.GOLD); B.box([0, -0.39, 0.0], [0.44, 0.03, 0.05], 0.015, MAT.LAMP); B.box([0, 0.33, 0.0], [0.46, 0.035, 0.05], 0.015, MAT.GOLD); return B.done(); }   // (a lit lip: it reads in the air against the roof)
  const ucyl = (C, m, sides) => { const B = GLM.builder(C.q); B.surf((u, v) => { const a = v * TAU; return [u, Math.cos(a), Math.sin(a)]; }, 2, Math.max(5, Math.round(sides * C.q)), () => m, { e: u => u, a: (u, v) => v }); return B.done(); };
  // a half of the front gable (sd +1 the left): its wall from the opening's edge out to the corner and up under the roof, a pier of
  // square blocks, voussoirs up to the point, gold along the arch, a lantern. Its own frame: the hinge at the wall's outer corner
  function jawMesh(R0, C, sd) { const B = GLM.builder(C.q), Gg = R0.GEO, x1 = Gg.X1, hw = Gg.HW, z0 = Gg.Z0, z1 = Gg.Z1, mw = Gg.MOUTH.hw, MZS = Gg.MOUTH.zs, top = gothicTop(mw, MZS), zT = Gg.ROOF[0].zr - 0.28;
    B.at([-x1, -sd * hw, 0]);
    const RF0 = Gg.ROOF[0], inner = z => (z < top ? gothicHalf(mw, MZS, z) : 0) + 0.03, outer = z => Math.max(inner(z) + 0.02, Math.min(hw, (RF0.zr - 0.12 - z) * RF0.ye / (RF0.zr - RF0.ze)));
    B.surf((u, v) => { const z = lerp(z0, zT, v); return [x1, sd * lerp(inner(z), outer(z), u), z]; }, 3, C.det ? 18 : 10, () => MAT.WALL, { e: (u, v) => { const z = lerp(z0, zT, v); return lerp(inner(z), outer(z), u); }, a: (u, v) => lerp(z0, zT, v), flip: sd < 0 });
    B.surf((u, v) => { const z = lerp(z0, top + 0.5, v); return [x1 - u * 0.5, sd * inner(z), z]; }, 1, C.det ? 14 : 8, () => MAT.BLOCK, { e: () => 0.3, a: (u, v) => v * 3, flip: sd > 0 });
    // the pier: square blocks, uneven; a plinth and a capital
    const nb = 6, bh = (MZS - z0 - 0.3) / nb; B.box([x1 + 0.2, sd * (mw + 0.34), z0 + 0.15], [0.42, 0.44, 0.15], 0.05, MAT.BLOCK); B.box([x1 + 0.24, sd * (mw + 0.34), z0 + 0.34], [0.44, 0.46, 0.04], 0.02, MAT.GOLD);
    for (let i = 0; i < nb; i++) { const o = (i % 2 ? 0.035 : -0.02) + (i === 3 ? 0.03 : 0); B.box([x1 + 0.16 + o, sd * (mw + 0.33 + o * 0.6), z0 + 0.38 + bh * (i + 0.5) - 0.02], [0.36 + o * 0.5, 0.36 - o * 0.4, bh / 2 - 0.022], 0.045, MAT.BLOCK); }
    B.box([x1 + 0.2, sd * (mw + 0.33), MZS + 0.02], [0.43, 0.44, 0.1], 0.045, MAT.GOLD);
    // the voussoirs: blocks along the arch from the capital to the point
    { const pts = gothic(mw + 0.225, MZS + 0.1, 6).slice(0, 7); for (let i = 0; i < 6; i++) { const p = pts[i], q = pts[i + 1], my = -(p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, ty = -(q[0] - p[0]), tz = q[1] - p[1], L = Math.hypot(ty, tz);
        B.push([1, 0, 0], [0, sd * ty / L, tz / L], [0, -tz / L, sd * ty / L], [x1 + 0.18, sd * my, mz]); B.box([0, 0, 0], [0.33 - (i % 2) * 0.03, L / 2 - 0.016, 0.225], 0.04, MAT.BLOCK); B.pop(); } }
    // gold along the opening's edge and up the seam; a lantern on the pier
    { const ed = []; for (let i = 0; i <= 12; i++) { const z = lerp(z0 + 0.4, top - 0.02, i / 12); ed.push([x1 + 0.03, sd * (inner(z) - 0.0), z]); } tubes(B, ed, 0.05, MAT.GOLD, 5); B.tube([x1 + 0.02, sd * 0.035, top], [x1 + 0.02, sd * 0.035, zT], 0.04, 0.04, MAT.GOLD, { seg: 5 }); }
    B.box([x1 + 0.6, sd * (mw + 0.34), 4.5], [0.07, 0.1, 0.16], 0.03, MAT.GOLD); B.ell([x1 + 0.66, sd * (mw + 0.34), 4.5], [0.07, 0.085, 0.13], MAT.LAMP, { seg: 8, rings: 5 });
    B.pop(); return B.done(); }
  // the pendulum (its own frame: the pivot; it hangs along -z): the rod, the eye-shaped bob (a gold vesica, an iris ring, a lit pupil), a plumb point
  function pendMesh(R0, C) { const B = GLM.builder(C.q), L = R0.GEO.PEND.len, n = C.det ? 12 : 7; B.torX([0, 0, -0.1], 0.13, 0.04, MAT.GOLD, { seg: 10, rseg: 5 }); B.tube([0, 0, -0.2], [0, 0, -L + 0.42], 0.05, 0.05, MAT.GOLD, { seg: 6 }); B.sph([0, 0, -L * 0.45], 0.1, MAT.POLISH, 8);
    for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; pts.push([0, 0.7 * u, -L + s * 0.36 * Math.pow(1 - u * u, 0.78)]); } tubes(B, pts, 0.07, MAT.POLISH, 6); const p2 = pts.map(p => [0.04, p[1] * 0.74, -L + (p[2] + L) * 0.7]); tubes(B, p2, 0.035, MAT.GOLD, 5); }
    B.ell([-0.03, 0, -L], [0.05, 0.63, 0.31], MAT.GOLD, { seg: 14, rings: 6 }); B.torX([0.04, 0, -L], 0.22, 0.045, MAT.POLISH, { seg: 14, rseg: 5 }); B.sph([0.05, 0, -L], 0.15, MAT.EYE, 10);
    B.spike([0, 0, -L - 0.34], [0, 0, -L - 0.8], 0.07, MAT.POLISH, { seg: 5 }); B.sph([0, 0.7, -L], 0.065, MAT.POLISH, 6); B.sph([0, -0.7, -L], 0.065, MAT.POLISH, 6); return B.done(); }

  const SL = {}; let NSL = 0; const NTILE = 6;
  function set(L) { if (SETS[L] && G.MESH && G.MESH['grp' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), out = {};
    out['hull' + L] = hullMesh(R0, C); for (let k = 0; k < 3; k++) out['roof' + k + L] = roofMesh(R0, C, k);
    const thigh = ubeam(C, 0.8, MAT.LAC), shin = ubeam(C, 0.72, MAT.LAC), disc = udisc(C), foot = ufoot(C), sleeve = ucyl(C, MAT.IRON, 8), rod = ucyl(C, MAT.POLISH, 6), list = []; NSL = 0; const add = (nm, mesh) => { SL[nm] = NSL++; list.push(mesh); };
    for (let i = 0; i < 6; i++) { add('hp' + i, disc); add('th' + i, thigh); add('kn' + i, disc); add('sh' + i, shin); add('an' + i, disc); add('ft' + i, foot); add('ps' + i, sleeve); add('pr' + i, rod); }
    add('jawL', jawMesh(R0, C, 1)); add('jawR', jawMesh(R0, C, -1)); add('pend', pendMesh(R0, C));
    { const tl = utile(C); for (let i = 0; i < NTILE; i++) add('tl' + i, tl); }   // (v486 ZI: the flung tiles, in the same group)
    out['grp' + L] = S3.group(list); Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* ---------- posing on the fight's skeleton ---------- */
  function pose(FX, m, M, o) { o = o || {}; const R0 = RIG(), L = MN.lod(); set(L); const ME = G.MESH, Gg = R0.GEO, P = R0.pose(m, M), sc = P.sc, ox = m.x, oy = m.y, rel = p => [p[0] - ox, p[1] - oy, p[2]];
    const Rb = A.frameOf(P.W0, sc), SC = [sc, sc, sc], items = [], halo = [], occ = [], fx = o.ghost ? 2 : M.dim || 0, al = o.ghost ? o.ghost : 1, fl2 = o.flash ? 1 : 0, bt = P.bt, bell = M.bellK || 0, lift = M.lift || 0;
    const base = x => Object.assign({ fx, al, glow2: fl2 * 0.5, outline: o.ghost ? false : undefined }, x);
    // the hull: its apertures' light (flickering when staggered), the lit plate (signed by its flank), the corridor's glow
    const stag = M.stag || 0, wl = (1 - 0.55 * stag * (0.5 + 0.5 * Math.sin(bt * 23))) * (1 + 0.5 * bell) * (1 + 0.7 * (M.tell || 0));   // (v486 ZI: its apertures flare while a direct attack winds up)
    items.push(base({ mesh: ME['hull' + L], R: Rb, o: rel(P.W0(0, 0, 0)), sc: SC, glow: wl, spill: (M.plateSide || 1) * Math.max(bell, 0.001) + (lift > 0.02 ? 0 : 0), wear: Math.max(M.plateHit || 0, (M.vuln || 0) > 0 ? 0.55 : 0), kind: lift > 0.5 ? 1 : 0 }));
    // the roof plates: each lifts off the walls (the front most), tipping a little; a slight shiver after a stamp
    for (let k = 0; k < 3; k++) { const Rf = Gg.ROOF[k], xc = (Rf.x0 + Rf.x1) / 2, hl = (Rf.x1 - Rf.x0) / 2, sh = R0.shrugZ ? R0.shrugZ(M, k) : 0, up = lift * (0.5 - k * 0.1) + (M.slam || 0) * 0.05 * (k + 1) + sh, tip = lift * (0.27 - k * 0.055) * (1 + 0.04 * Math.sin(bt * 0.9 + k * 2)) + sh * 0.12, ct = Math.cos(tip), st = Math.sin(tip);   // (v486 ZI: + the shrug)
      const Rk = M3(vadd(vmul(Rb.x, ct), vmul(Rb.z, st)), Rb.y, vadd(vmul(Rb.z, ct), vmul(Rb.x, -st))), rear = P.W0(xc - hl, 0, Rf.ze + up); items.push(base({ mesh: ME['roof' + k + L], R: Rk, o: rel(vadd(rear, vmul(Rk.x, hl * sc))), sc: SC, glow: 0.2 + lift })); }
    // the group: the six limbs, the jaw's halves, the pendulum
    const GR = ME['grp' + L], put = (nm, R, p, s) => S3.gput(GR, SL[nm], R, rel(p), s), seg = (nm, a, b, w, d, up) => { const dv = vsub(b, a), Lq = vlen(dv); if (Lq < 1e-3) { S3.ghide(GR, SL[nm]); return; } S3.gput(GR, SL[nm], K.frameXZ(dv, up || [0, 0, 1]), rel(a), [Lq, w, d]); };
    for (let i = 0; i < 6; i++) { const Lg = R0.legPose(P, M, i), sd = Lg.sd, outv = vnrm(P.dirW(0, sd, 0)), d1 = vsub(Lg.knee, Lg.hip), d2 = vsub(Lg.ank, Lg.knee);
      let ax = vcross(d1, d2); if (vlen(ax) < 1e-4) ax = vcross(d1, [0, 0, 1]); ax = vnrm(ax); const fwd = P.dirW(1, 0, 0); if (vdot(ax, fwd) < 0) ax = vmul(ax, -1);   // (the knee's axle: across the leg's plane, along the body)
      const wk = (Lg.k === 0 ? 1.08 : 1) * sc, e1 = vnrm(vcross(ax, Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), e2 = vcross(ax, e1), Rj = M3(ax, e1, e2), side = vcross(ax, vnrm(d1));
      put('hp' + i, M3(outv, vnrm(vcross([0, 0, 1], outv)), vcross(outv, vnrm(vcross([0, 0, 1], outv)))), vadd(Lg.hip, vmul(outv, 0.16 * sc)), [0.34 * wk, 0.76 * wk, 0.76 * wk]);
      seg('th' + i, vadd(Lg.hip, vmul(vnrm(d1), 0.2 * sc)), Lg.knee, 0.6 * wk, 0.64 * wk, ax);
      put('kn' + i, Rj, Lg.knee, [0.86 * wk, 0.66 * wk, 0.66 * wk]);
      seg('sh' + i, Lg.knee, Lg.ank, 0.54 * wk, 0.58 * wk, ax);
      put('an' + i, Rj, Lg.ank, [0.74 * wk, 0.5 * wk, 0.5 * wk]);
      // the foot: flat on the floor when down, hanging from the ankle and tipped a little when lifted
      { const lf = cl(Lg.lift / (1.2 * sc)), tilt = lf * 0.35, hd2 = Math.atan2(outv[1], outv[0]), c2 = Math.cos(hd2), s2 = Math.sin(hd2), ct = Math.cos(tilt), st = Math.sin(tilt); put('ft' + i, M3([c2 * ct, s2 * ct, -st], [-s2, c2, 0], [c2 * st, s2 * st, ct]), Lg.foot, [Gg.FOOTR * wk, Gg.FOOTR * wk, (Gg.ANK + 0.1) * wk]); }
      // the piston across the knee, telescoping as it bends
      { const pA = vadd(K.vlerp(Lg.hip, Lg.knee, 0.3), vmul(side, -0.76 * wk)), pB = vadd(K.vlerp(Lg.knee, Lg.ank, 0.5), vmul(vcross(ax, vnrm(d2)), -0.7 * wk)), pd = vsub(pB, pA), pl = vlen(pd); if (pl > 0.05) { const pu = vmul(pd, 1 / pl), sL = Math.min(pl * 0.72, 1.5 * sc); seg('ps' + i, pA, vadd(pA, vmul(pu, sL)), 0.13 * wk, 0.13 * wk); seg('pr' + i, vadd(pA, vmul(pu, sL * 0.6)), pB, 0.065 * wk, 0.065 * wk); } else { S3.ghide(GR, SL['ps' + i]); S3.ghide(GR, SL['pr' + i]); } }
      if (i % 3 !== 1) occ.push([...rel(Lg.knee), 0.5 * sc]); }
    // the jaw: each half swings out on its corner as the mouth parts
    { const jw = M.jaw || 0; for (const sd of [1, -1]) { const th = sd * jw * 0.2, c = Math.cos(th), s = Math.sin(th), Rj = M3(vadd(vmul(Rb.x, c), vmul(Rb.y, s)), vadd(vmul(Rb.y, c), vmul(Rb.x, -s)), Rb.z); put(sd > 0 ? 'jawL' : 'jawR', Rj, P.W0(Gg.X1, sd * (Gg.HW + jw * 0.08), 0), SC); } }
    // the pendulum, swung about the body's long axis
    { const pp = R0.pendPose(P, M), c = Math.cos(pp.a), s = Math.sin(pp.a), Rp = M3(Rb.x, vadd(vmul(Rb.y, c), vmul(Rb.z, -s)), vadd(vmul(Rb.z, c), vmul(Rb.y, s))); put('pend', Rp, pp.top, SC); if (!o.ghost) halo.push([pp.bob, 1.5 + bell * 2.2, bell > 0.05 ? COL.HOT : COL.GOLD_HI, (0.1 + 0.55 * bell) * (1 - (M.dim || 0))]); }
    // (v486 ZI) the flung roof tiles: tumbling along their arcs (world places from the fight's own tilePos), hidden when none fly
    { const TL = (!o.ghost && M.tiles) || [], tp = R0.tilePos; let j = 0; for (const q of TL) { if (j >= NTILE || !tp) break; if (!(q.t >= 0) || q.done) continue; const w = tp(q), a1 = q.t * q.spin + q.ax, a2 = q.t * q.spin * 0.7 + q.ax, c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2), xa = [c1, s1, 0], ya = [-s1 * c2, c1 * c2, s2];
        put('tl' + j, M3(xa, ya, vcross(xa, ya)), [w.x, w.y, w.z], [1.25 * sc, 1.25 * sc, 1.25 * sc]); j++; }
      for (; j < NTILE; j++) S3.ghide(GR, SL['tl' + j]); }
    S3.gdone(GR);
    items.push(base({ mesh: GR, kind: 2, glow: 0.4 + bell * 1.6, wear: 0.5 }));
    // occluders (soft shadows and occlusion between the parts): the nave's bulk, the roof
    for (const u of [3.0, 0.2, -2.6]) occ.push([...rel(P.W0(u, 0, 4.1 + lift * 0.4)), 2.1 * sc]);
    if (!o.ghost) { // the mouth's light on the air before it; the flank's mint
      const mo = P.W0(Gg.MOUTH.x + 0.3, 0, 4.6); halo.push([mo, 3.0 + bell * 1.5, COL.WARM, Math.min(0.85, 0.2 + 0.2 * (M.jaw || 0) + 0.3 * bell) * (1 - (M.hidden || 0))]);   // (v486 ZI: capped, the bite opens it to 1.5)
      if (lift > 0.05) halo.push([P.W0(0, 0, Gg.Z1 + 0.4), 4.5, COL.MINT, 0.22 * lift * (1 - (M.dim || 0))]); }
    INFO.lod = L; return { items, halo, occ, P }; }

  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem || {}, hid = M.hidden || 0; if (hid > 0.98) return true; let R;
    try { const t0 = nowMs(); R = pose(FX, m, M, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Irix: pose', e); return false; }
    let ok = false; try { ok = MN.draw(c, X, Y0, T, R.items, { light: 'forecourt', t: M.bt || t, flash: 0, occ: R.occ, outlineCol: [0.035, 0.02, 0.06], ink: 1.5, alpha: 1 - hid }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Irix: draw', e); }
    if (ok) { for (const h of R.halo) halo(c, X + (h[0][0] - m.x) * T, Y0 + (h[0][1] - m.y - h[0][2]) * T, h[1] * T, h[2], h[3] * (1 - hid)); draw.last = R; }
    return ok; }
  // a soft halo picture laid additively after the pass (no blended GPU pass)
  function halo(c, X, Y0, r, col, a) { if (!(a > 0.01) || typeof glowSprite !== 'function') return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= Math.min(1, a); blitSized(c, glowSprite(col), X - r, Y0 - r, r * 2, r * 2); c.restore(); }
  /* the ghost of its run: the same model at gh { x, y, hd, sc, a }, a mint silhouette (the materials' own ghost shading), no outline */
  const GH_INFO = {};
  function ghost(c, FX, gh, T, t) { if (!gpu()) return false; const M0 = FX.mem || {}, M = { hd: gh.hd, scale: gh.sc, crouch: 0.35, jaw: 0.35, bt: M0.bt || t, pend: Math.sin((M0.bt || t) * 3) * 0.2, legs: null, legFree: 0, gait: (M0.bt || t) * 15 }, m = { x: gh.x, y: gh.y };
    // (its legs gallop: the fight's own gallop phase, from the rest places)
    try { const R0 = RIG(), L6 = []; for (let i = 0; i < 6; i++) { const r = R0.restOf(m, M, i), k = i % 3, sd = i < 3 ? 1 : -1, ph = M.gait + ((k + (sd > 0 ? 0 : 1)) % 2 ? Math.PI : 0) + k * 0.35; L6.push({ x: r[0] + Math.cos(gh.hd) * Math.cos(ph) * 1.5 * gh.sc, y: r[1] + Math.sin(gh.hd) * Math.cos(ph) * 1.5 * gh.sc, z: Math.max(0, Math.sin(ph)) * 1.1 * gh.sc }); } M.legs = L6;
      const R = pose(FX, m, M, { ghost: cl(gh.a) * 0.8 }); return MN.draw(c, FX.sx(gh.x), FX.sy(gh.y), T, R.items, { light: 'forecourt', t: M.bt, outline: 0, res: 0.75 }, G, GH_INFO); } catch (e) { G.fail(); return false; } }

  /* ---------- the gates' and pedestals' pictures for CATH_PASSAGE (still meshes, a picture per zoom) ---------- */
  const GF = A.model('CathGates', () => ({ gate: gateMesh(), ped: pedMesh() }));
  // a gate (facing +y: its opening seen from the south): two piers of blocks, a pointed arch of voussoirs, a gable with gold verges and a
  // finial, a gold ring for its symbol, the star-black opening between
  function gateMesh() { const B = GLM.builder(1), w = 2.2, h = 4.8, pw = 0.5, ow = w - pw * 2 + 0.38, zs = h * 0.58, top = gothicTop(ow, zs);
    for (const sd of [-1, 1]) { const x = sd * (w - pw); B.box([x, 0, 0.16], [pw + 0.1, 0.56, 0.16], 0.05, MAT.BLOCK); B.box([x, 0, 0.36], [pw + 0.12, 0.58, 0.04], 0.02, MAT.GOLD);
      for (let i = 0; i < 5; i++) { const o = i % 2 ? 0.03 : -0.02; B.box([x + o * sd, o, 0.4 + (zs - 0.5) * (i + 0.5) / 5], [pw - 0.02 + o, 0.46 - o, (zs - 0.5) / 10 - 0.02], 0.045, MAT.BLOCK); }
      B.box([x, 0, zs + 0.0], [pw + 0.08, 0.54, 0.09], 0.04, MAT.GOLD);
      const pts = gothic(ow + 0.3, zs + 0.1, 5); for (let i = 0; i < 5; i++) { const p = pts[sd < 0 ? i : pts.length - 1 - i], q = pts[sd < 0 ? i + 1 : pts.length - 2 - i], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, tx = q[0] - p[0], tz = q[1] - p[1], L = Math.hypot(tx, tz);
        B.push([tx / L, 0, tz / L], [0, 1, 0], [-tz / L, 0, tx / L], [mx, 0, mz]); B.box([0, 0, 0], [L / 2 - 0.015, 0.44 - (i % 2) * 0.03, 0.3], 0.04, MAT.BLOCK); B.pop(); } }
    // the gable over the arch, its gold verges and finial; the ring that holds the gate's symbol
    { const ridge = h * 1.34;
      for (const sd of [-1, 1]) B.tube([sd * (w + 0.14), 0, zs + 0.33], [0, 0, ridge + 0.04], 0.085, 0.085, MAT.GOLD, { seg: 6 }); B.tube([0, 0, ridge], [0, 0, ridge + 0.7], 0.075, 0.02, MAT.GOLD, { seg: 5 }); B.sph([0, 0, ridge + 0.25], 0.12, MAT.POLISH, 8);
      B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); B.tor([0, h + 1.05, 0], 0.92, 0.1, MAT.GOLD, { seg: 28, rseg: 6 }); B.pop(); }
    // the opening: stars and a low mint mist (both faces: it is a way through from either side)
    pane(B, { ax: 'y', at: 0.05, c: 0, w: ow, z0: 0.02, zs, nv: 10, fl: true, e: u => u, a: (u, v) => v }, MAT.GATE);
    tubes(B, [[-ow, 0.5, 0.05]].concat(gothic(ow, zs, 6).map(p => [p[0], 0.5, p[1]]), [[ow, 0.5, 0.05]]), 0.055, MAT.GOLD, 5);
    B.box([0, 0.2, 0.05], [w + 0.2, 0.75, 0.06], 0.03, MAT.BLOCK); return B.done(); }
  // a control pedestal: a six-sided gold foot, an ivory shaft banded in gold, a dial dish with a mint gem
  function pedMesh() { const B = GLM.builder(1); B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]);
    B.lathe([[0, 0.62, MAT.GOLD], [0.1, 0.62, MAT.GOLD], [0.16, 0.5, MAT.GOLD], [0.16, 0.5, MAT.IRON], [0.24, 0.4, MAT.IRON], [0.24, 0.3, MAT.IRON], [0.24, 0.3], [0.86, 0.22], [0.86, 0.22, MAT.GOLD], [0.88, 0.3, MAT.GOLD], [0.94, 0.34, MAT.GOLD], [1.02, 0.5, MAT.GOLD], [1.08, 0.5, MAT.GOLD], [1.08, 0.0, MAT.GOLD]], MAT.BLOCK, { seg: 8, edge: j => (j === 6 || j === 7 ? 0.6 : 0.3) }); B.pop();
    B.tor([0, 0, 0.55], 0.3, 0.035, MAT.GOLD, { seg: 12, rseg: 5 }); B.tor([0, 0, 1.1], 0.4, 0.045, MAT.POLISH, { seg: 16, rseg: 5 }); B.ell([0, 0, 1.16], [0.2, 0.2, 0.15], MAT.MINT, { seg: 12, rings: 6 });
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; B.box([Math.cos(a) * 0.4, Math.sin(a) * 0.4, 1.14], [0.06, 0.06, 0.07], 0.02, MAT.POLISH); } return B.done(); }
  try { CATH_PASSAGE.GATE_GL.gate = (c, g, Xs, Ys, T, P) => { if (!A.fg() || !GF.on()) return false; const p = A.pic(c, GF, 'gate' + Math.round(g.a * 100), T, () => [{ part: 'gate', R: Y.rotZ(g.a - Math.PI / 2), o: [0, 0, 0], sc: [g.w / 4.4, 1, g.h / 4.8] }], 'forecourt'); if (!p) return false; A.blitPic(c, p, Xs, Ys); return true; };
    CATH_PASSAGE.GATE_GL.ped = (c, p0, Xs, Ys, T, P) => { if (!A.fg() || !GF.on()) return false; const p = A.pic(c, GF, 'ped', T, () => [{ part: 'ped', R: K.I3(), o: [0, 0, 0] }], 'forecourt'); if (!p) return false; A.blitPic(c, p, Xs, Ys); return true; }; } catch (e) { /* (no passage kit) */ }

  function preload(Pp) { if (!Pp || !Pp.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO);
  // the GPU buffers given back with the stage (the meshes themselves are kept: uploaded again if Irix is met again); its kept pictures too
  function release() { for (const Gm of [G, GF]) { try { if (Gm.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in Gm.MESH) if (Gm.MESH[k]) GLM.free(Gm.MESH[k]); } catch (e) { /* (nothing held) */ } } try { A.dropPics(); } catch (e) { /* (no pictures) */ } }
  const gpuCount = () => { let n = 0; for (const Gm of [G, GF]) if (Gm.MESH) for (const k in Gm.MESH) if (Gm.MESH[k] && Gm.MESH[k].gl) n++; return n; };
  try { if (typeof DunWorld !== 'undefined' && DunWorld.dropProps && !DunWorld.dropProps.__xiRel) { const od = DunWorld.dropProps, f = function () { try { return od.apply(this, arguments); } finally { release(); } }; for (const k in od) f[k] = od[k]; f.__xiRel = 1; DunWorld.dropProps = f; } } catch (e) { /* (no hook: AUR3's own release frees them with a later stage) */ }
  return { G, GF, gpu, draw, ghost, preload, info, release, gpuCount, MAT, get kit() { return A; } };
})();
