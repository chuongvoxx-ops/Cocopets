/* ---------- (v463 SK) KHYROS THE HOUND BEYOND THE ANGLES in three dimensions (Rift 04, the Sepulchre's last boss: the Final Sanctuary) ----------
   The 2D hound of 20z3-rift-fiend-sepulchre-3.js rebuilt as a GPU model at Rift 03's bosses' fidelity (Thul-Ammon, 20y3; Kharrox, 20t3),
   on GB_KIT (20x2: vectors, the game camera, multi-copy meshes) and DUNE3's pass (20y2: one GPU pass into the box round the model, the
   light by name: this file adds the void's own, 'sepvoid'). Meshes built once (the loading screen's jobs, the fiend's preload; else on the
   first draw) and posed every frame along the fight's own skeleton (the 2D file's build(): its rings, legs, jaw and spears, so the
   model stands exactly where its hit areas are); one composite drawImage. Materials GLM 570..579 (SK-KHYROS-MAT, 20k5uz); the light of
   its moves on the FGFX painter (kinds 436..443, SK-FX in 20k6h). The fight keeps its acts, timings, shapes and damage; its warnings are
   light on the stone (the engine paints nothing of them: no outlined lanes, cones or circles, no numbers: the order of the Hunt's lanes
   is told by beads of light). Without WebGL (or on a software rasteriser, unless window.__SK_GL) or without the painter, the 2D hound,
   its 2D effects and the 2D arena overlay are drawn as before.
   The model (tiles; z up from the stone; the 2D skeleton's floor and height read through the game camera, y / GY and z / ZK, so its
   projection is the 2D one). Reworked (the second pass): one dense sculpted body over the skeleton's fifteen rings (rewritten in
   place every frame: a hound's mass, shoulders and haunches, ribs down the lower flanks, the neck's cords, the jaw's muscles, the
   ridge kept sharp), its hide polished obsidian in staggered plates, each of two facets turned its own way about a crease, grooves
   between, bevels edged in silver, violet runes engraved in some and the belly bare dark muscle; chevron armour plates down the spine,
   over the shoulders and haunches and on the skull, black glass blades between them; muscled limbs with greaves; six recessed violet slits down each flank, burning in a wave from
   shoulder to waist (white-hot when it is wedged); eyes of white-violet light high on the long crocodilian skull; a hinged lower jaw
   with a violet-lit mouth and silver teeth that bare as it opens; four legs as chains of flattened prisms bent back on themselves, angular
   knuckles at the joints, three silver-edged triangular claws to a foot; three loose spearheads of black glass hovering in line behind
   it, their edges burning violet. Its afterimages are thin violet wireframes of it on the painter; its shadow a soft dark on the stone.
   The arena's living pieces: the silver ring's light (shimmering while it holds, barred violet when stolen, gold while an echo holds the
   plate), the lit alcoves, the Memory Loom (a gold frame strung with threads on a round dais) and the release plate as 3D pictures. */
const KHY_GL = (() => {
  const K = GB_KIT, D3 = DUNE3, { TAU, cl, lerp, sstep, GY, ZK, vadd, vsub, vmul, vdot, vnrm, vcross, I3, frameXZ } = K, lowFx = K.lowFx, nowMs = K.nowMs;
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const VIOLET = '#8E6BD0', VIOLET_HI = '#C9B0FF', WHITE_V = '#F4ECFF', SILVER_HI = '#E4EAF2', GOLD = '#B2965D', GOLD_HI = '#E8CF8E', ROSE = '#FF6FB0', SHADE = '#06030C', EMBER = '#FF5A2A', EMBER_HI = '#FFB070', EMBER_W = '#FFE6C8';
  const M_FUR = 570, M_HFUR = 570.1, M_LIMB = 570.3, M_EAR = 570.4, M_SLIT = 571, M_EYE = 572, M_MOUTH = 573, M_TONGUE = 573.1, M_NOSE = 573.2, M_TOOTH = 574, M_CLAW = 574.2, M_BLADE = 575, M_HILT = 575.2, M_GRIP = 575.4, M_MANE = 576, M_TAILF = 576.2, M_GOLD = 577, M_THREAD = 577.2, M_STONE = 578, M_INLAY = 578.2, M_ARM = 579, M_HELM = 579.2, M_GREAVE = 579.4;
  /* the void's light (the arena's still pieces): a cold violet-white key from the upper left, a violet rim from behind and below (the stone's bounce) */
  D3.LIGHT.sepvoid = { lk: vnrm([-0.5, 0.3, 0.81]), ls: vnrm([0.32, 0.2, 0.92]), lr: vnrm([0.4, -0.85, 0.25]), key: [1.75, 1.66, 1.98], rim: [1.15, 0.78, 1.95] };
  /* the wolf's own light (v523): a warm key from the upper left so its fur and gold read, a cool blue-violet rim from behind */
  D3.LIGHT.khywolf = { lk: vnrm([-0.45, 0.35, 0.82]), ls: vnrm([0.35, 0.25, 0.9]), lr: vnrm([0.45, -0.8, 0.3]), key: [2.0, 1.84, 1.66], rim: [0.8, 0.86, 1.6] };
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.khyros ? FIEND_DEFS.khyros.RIG : null; } catch (e) { return null; } };
  /* the model's GL state (as DUNE3.model, its own switch: window.__SK_GL = 1 forces the GPU on a software rasteriser, 0 keeps it off) */
  const KG = { name: 'Khyros', MESH: null, PB: {}, NOGL: false, fails: 0, last: 0, retry: 0, ms: 0, n: 0, box: null, meshMs: 0,
    fail() { const t = nowMs(); if (t - KG.last > 20000) KG.fails = 0; KG.last = t; KG.fails++; if (KG.fails >= 3) KG.NOGL = true; else KG.retry = t + 1500; },
    on() { if (KG.NOGL || (KG.retry && nowMs() < KG.retry) || typeof GLM === 'undefined' || win('__SK_GL') === 0 || !GLM.ok() || !RIG()) return false; if (GLM.soft && !win('__SK_GL')) return false;
      if (!KG.MESH) { try { const t0 = nowMs(); KG.MESH = buildMeshes(); KG.meshMs = nowMs() - t0; } catch (e) { KG.NOGL = true; if (typeof console !== 'undefined') console.warn('Khyros: meshes', e); return false; } } return true; },
    bounds(part) { let b = KG.PB[part]; if (b) return b; const M = KG.MESH && KG.MESH[part]; if (!M) return [[0, 0, 0], 1.6]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos;
      for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      return (KG.PB[part] = [[(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0) + (z1 - z0) * (z1 - z0)) / 2]); },
    get tris() { return KG.MESH ? Object.values(KG.MESH).reduce((a, m) => a + (m ? m.ntri : 0), 0) : 0; } };
  const fg = () => { try { if (win('__SK_FX') === 0) return null; const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  const gpu = () => KG.on() && !!fg();   // (the whole GPU path: the model and its light; else the 2D one, whole)

  /* ================= the meshes ================= */
  const NR = 15, FE = 9.6, NU = 56, NV = 32, NLM = 22, NLK = 72, LEGW = [0.42, 0.3, 0.2, 0.12], MASS = 1.16, VS = 1.2, UPV = 3.9, TNU = 18, TNV = 10, HL = 1.8, HU0 = 2.98, KSW = 3.3, KWD = VS * 2.5, KLIFT = (KSW - 1.45) * 0.9;   // (FE: the body's surface runs from the rump to where the neck meets the skull; HL: the head's length (skeleton units), its back at HU0 along the skeleton; KSW: the greatswords' length over the old spearheads')   // (VS: the model drawn 1.6x the 2D skeleton, scaled about its head (UPV along it): the head stays where the fight puts it)
  const sq = x => x * x, crv = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t), sgp = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
  /* a mesh of loose quads (4 vertices each, flat), its positions and normals rewritten every frame; att set once */
  function quadMesh(nq) { const nv = nq * 4, idx = new Uint16Array(nq * 6); for (let q = 0; q < nq; q++) { const b = q * 4, o = q * 6; idx[o] = b; idx[o + 1] = b + 1; idx[o + 2] = b + 2; idx[o + 3] = b; idx[o + 4] = b + 2; idx[o + 5] = b + 3; }
    return { pos: new Float32Array(nv * 3), nrm: new Float32Array(nv * 3), att: new Float32Array(nv * 3), idx, nv, ntri: nq * 2, gl: null }; }
  function attQ(M, q, m, e4, a4) { for (let v = 0; v < 4; v++) { const o = (q * 4 + v) * 3; M.att[o] = m; M.att[o + 1] = e4[v]; M.att[o + 2] = a4[v]; } }
  // a quad's corners (model space) and its flat normal, turned away from ref
  function putQ(M, q, a, b, c, d, ref) { const P = M.pos, N = M.nrm, d1 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], d2 = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    let nx = d1[1] * d2[2] - d1[2] * d2[1], ny = d1[2] * d2[0] - d1[0] * d2[2], nz = d1[0] * d2[1] - d1[1] * d2[0]; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
    if (ref) { const cx = (a[0] + b[0] + c[0] + d[0]) / 4 - ref[0], cy = (a[1] + b[1] + c[1] + d[1]) / 4 - ref[1], cz = (a[2] + b[2] + c[2] + d[2]) / 4 - ref[2]; if (nx * cx + ny * cy + nz * cz < 0) { nx = -nx; ny = -ny; nz = -nz; } }
    const o = q * 12; let k = o; for (const p of [a, b, c, d]) { P[k] = p[0]; P[k + 1] = p[1]; P[k + 2] = p[2]; N[k] = nx; N[k + 1] = ny; N[k + 2] = nz; k += 3; } }
  /* the head's lines (head units: x 0 the back of the skull .. 1 the nose, y to its left, z up from its axis): half-width, the crown
     above the axis, the lip line below it, the axis' rise (a wolf's: a broad skull with the cheekbones flared, a clear stop under the
     brow, a long straight muzzle tapering to the nose) */
  const HX = [-0.14, 0, 0.14, 0.3, 0.42, 0.5, 0.66, 0.84, 0.95, 1.0], HW = [0.2, 0.28, 0.33, 0.31, 0.24, 0.19, 0.155, 0.13, 0.1, 0.035], HT = [0.2, 0.27, 0.31, 0.3, 0.23, 0.17, 0.14, 0.125, 0.11, 0.045], HB = [0.2, 0.22, 0.22, 0.17, 0.13, 0.11, 0.09, 0.075, 0.06, 0.03], HC = [0.0, 0.03, 0.04, 0.04, 0.02, 0.0, -0.02, -0.03, -0.035, -0.04];
  function hk(T, x) { const n = HX.length; if (x <= HX[0]) return T[0]; if (x >= HX[n - 1]) return T[n - 1]; let k = 0; while (k < n - 2 && x > HX[k + 1]) k++; const t = (x - HX[k]) / (HX[k + 1] - HX[k]); return crv(T[Math.max(0, k - 1)], T[k], T[k + 1], T[Math.min(n - 1, k + 2)], t); }
  // a point on the head's skin: x along it, a round it (0 the crown, +pi/2 its left), pushed out by o
  function headPt(x, a, o) { const w = hk(HW, x), t = hk(HT, x), b = hk(HB, x), c = hk(HC, x), ca = Math.cos(a), sa = Math.sin(a), cheek = 1 + 0.12 * Math.exp(-sq((x - 0.2) / 0.12)) * Math.max(0, 0.3 - ca); o = o || 0;
    return [x, (w * cheek + o) * sgp(sa, 0.8), c + (ca >= 0 ? (t + o) * sgp(ca, 0.85) : (b + o) * sgp(ca, 0.45))]; }
  function buildMeshes() {
    const DQ = lowFx() ? 0.6 : 1, nb = () => GLM.builder(DQ), out = {}, LO = lowFx();
    /* the body (v523: the wolf): one surface over the skeleton's rings from the rump to the skull, rewritten in place every frame (nu
       along it, nv round it): a wolf's mass, the haunches, a tucked waist, a deep chest, the withers and a thick maned neck, its fur
       drawn by its material from where a point is on it (vA.y round it 0..1 from the ridge, vA.z the place along / 15); a little shag
       in its outline (each grid point pushed out its own small way, longer down the belly) */
    { const B = nb(), nu = LO ? 36 : NU, nv = LO ? 22 : NV; B.surf((u, v) => [u, v, 0], nu, nv, () => M_FUR, { e: (u, v) => v, a: u => u * FE / 15 }); out.body = B.done(); out.body.nu = nu; out.body.nv = nv;
      const W1 = nu + 1, J = new Float32Array(W1 * (nv + 1)); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = (j % nv) / nv, keel = sq(Math.max(0, -Math.cos(v * TAU))), h1 = K.hash(i * 13.1 + (j % nv) * 7.7), h2 = K.hash(i * 3.7 + (j % nv) * 19.3 + 5); J[j * W1 + i] = (h1 - 0.5) * 0.05 + keel * h2 * 0.1 * sstep(1.5, 4, i / nu * FE) * (1 - sstep(8.4, 9.4, i / nu * FE)); } out.body.jit = J; }
    /* the vents (12): thin quads under the armour's lower edges down each flank, burning ember (e across, aux the vent's index + along it) */
    { const M = quadMesh(12); for (let i = 0; i < 12; i++) { const s = i % 6; attQ(M, i, M_SLIT, [0, 1, 1, 0], [s, s, s + 0.98, s + 0.98]); } out.lights = M; }
    /* the head (head units; placed along the skeleton's head, scaled by its length): the skull and muzzle in fur, the palate under it,
       upper teeth and fangs, glowing almond eyes under a heavy brow, tall pointed ears, a wet black nose, a black gold-trimmed helm over
       the crown and down the bridge with a low crest */
    { const B = nb(), hn = LO ? 14 : 22, hv = LO ? 14 : 20;
      B.surf((u, v) => headPt(HX[0] + u * (1 - HX[0]), v * TAU), hn, hv, () => M_HFUR, { e: (u, v) => v, a: u => cl(HX[0] + u * (1 - HX[0])) });
      B.surf((u, v) => { const x = 0.24 + u * 0.73; return [x, (v * 2 - 1) * hk(HW, x) * 0.8, hk(HC, x) - hk(HB, x) - 0.006]; }, 6, 2, () => M_MOUTH, { e: () => 0.5, a: u => u, flip: true });
      for (const sd of [1, -1]) {
        { const x = 0.84, lip = hk(HC, x) - hk(HB, x); B.tube([x, sd * 0.085, lip + 0.01], [x + 0.02, sd * 0.078, lip - 0.11], 0.024, 0.002, M_TOOTH, { seg: 5, cap0: 'flat', cap1: false }); }
        for (const x of [0.48, 0.58, 0.68, 0.76]) { const lip = hk(HC, x) - hk(HB, x); B.tube([x, sd * hk(HW, x) * 0.78, lip + 0.01], [x, sd * hk(HW, x) * 0.76, lip - 0.045], 0.016, 0.002, M_TOOTH, { seg: 4, cap0: 'flat', cap1: false }); }
        for (const y of [0.022, 0.05]) { const x = 0.95, lip = hk(HC, x) - hk(HB, x); B.tube([x, sd * y, lip + 0.01], [x + 0.005, sd * y, lip - 0.04], 0.01, 0.002, M_TOOTH, { seg: 4, cap0: 'flat', cap1: false }); }
        // the eye: an almond of ember light set in the skull, slanted; a heavy brow over it
        { const E = headPt(0.355, sd * 1.02, -0.012); B.push([1, 0, 0.24 * 1], [0, 1, 0], [-0.24, 0, 1], E); B.ell([0, 0, 0], [0.062, 0.03, 0.026], M_EYE, { seg: 10, rings: 6 }); B.pop();
          const Bw = headPt(0.33, sd * 0.78, 0.0); B.push([1, 0, -0.35], [0, 1, 0], [0.35, 0, 1], Bw); B.ell([0, 0, 0], [0.09, 0.055, 0.032], M_HFUR, { seg: 10, rings: 5 }); B.pop(); }
        // the ear: a tall curved cone, its opening forward and out (fur behind, the inner ear before it)
        { const B0 = [0.13, sd * 0.15, 0.27], T0 = [0.0, sd * 0.29, 0.68], d = vsub(T0, B0), fd = vnrm([1, sd * 0.35, 0.05]), sv = vnrm(vcross(d, fd));
          B.surf((u, v) => { const a = v * TAU, r = 0.15 * Math.pow(1 - u, 0.9) + 0.004, c = vadd(B0, vmul(d, u)), ca = Math.cos(a), sa = Math.sin(a); return vadd(vadd(c, vmul(fd, ca > 0 ? ca * r * 0.15 : ca * r * 0.62)), vmul(sv, sa * r)); }, 6, 10, () => M_HFUR, { e: (u, v) => v, a: () => 0.12, flip: true });
          B.surf((u, v) => { const uu = u * 0.88, r = 0.15 * Math.pow(1 - uu, 0.9), c = vadd(B0, vmul(d, uu)); return vadd(vadd(c, vmul(sv, (v * 2 - 1) * r * 0.7)), vmul(fd, r * 0.17)); }, 4, 2, () => M_EAR, { e: () => 0.5, a: () => 0.12, flip: true }); } }
      B.ell([0.972, 0, hk(HC, 0.972) + 0.028], [0.05, 0.068, 0.05], M_NOSE, { seg: 10, rings: 6 });
      { const hm = x => 0.98 - 0.32 * Math.exp(-sq((x - 0.36) / 0.08)), X0 = 0.0, X1 = 0.6;
        B.surf((u, v) => { const x = X0 + u * (X1 - X0), a = (v * 2 - 1) * hm(x), crest = 0.05 * Math.exp(-sq(a / 0.13)) * (1 - sstep(0.28, 0.6, x)), p = headPt(x, a, 0.02 + 0.012 * (1 - u)); p[2] += crest; return p; }, LO ? 10 : 16, LO ? 8 : 14, () => M_HELM,
          { e: (u, v) => Math.max(Math.abs(v * 2 - 1), u > 0.92 ? (u - 0.92) / 0.08 : 0, u < 0.06 ? 1 - u / 0.06 : 0), a: (u, v) => v }); }
      out.head = B.done(); }
    /* the lower jaw (head units, about its hinge under the ear): a fur U tapering to the chin, the mouth's floor and tongue, its teeth */
    { const B = nb(), J0 = 0.2, J1 = 0.93, jz = 0.01, jw = x => lerp(0.25, 0.085, sstep(0, 1, (x - J0) / (J1 - J0))), jd = x => lerp(0.14, 0.06, (x - J0) / (J1 - J0));
      B.surf((u, v) => { const x = J0 + u * (J1 - J0), a = Math.PI * (0.5 + v), w = jw(x) * (u > 0.94 ? lerp(1, 0.55, (u - 0.94) / 0.06) : 1); return [x - J0, w * sgp(Math.sin(a), 0.8), jz + jd(x) * sgp(Math.cos(a), 0.6)]; }, LO ? 8 : 12, LO ? 6 : 8, () => M_HFUR, { e: (u, v) => 0.5 + 0.5 * Math.abs(v * 2 - 1), a: u => 0.3 + u * 0.6 });
      B.ell([J1 - J0 - 0.012, 0, jz - jd(J1) * 0.5], [0.03, jw(J1) * 0.55, jd(J1) * 0.55], M_HFUR, { seg: 8, rings: 5 });
      B.surf((u, v) => { const x = J0 + u * (J1 - J0); return [x - J0, (v * 2 - 1) * jw(x) * 0.9, jz - 0.012]; }, 5, 2, () => M_MOUTH, { e: () => 0.5, a: u => u });
      B.ell([0.32, 0, jz - 0.004], [0.27, 0.085, 0.028], M_TONGUE, { seg: 10, rings: 5 });
      for (const sd of [1, -1]) { B.tube([0.62, sd * 0.07, jz - 0.01], [0.6, sd * 0.066, jz + 0.09], 0.019, 0.002, M_TOOTH, { seg: 5, cap0: 'flat', cap1: false });
        for (const x of [0.28, 0.38, 0.48]) B.tube([x, sd * jw(x + J0) * 0.8, jz - 0.01], [x, sd * jw(x + J0) * 0.78, jz + 0.04], 0.014, 0.002, M_TOOTH, { seg: 4, cap0: 'flat', cap1: false }); }
      out.jaw = B.done(); }
    /* the legs' segments: muscled limbs along x 0..1 (the upper and the lowest in fur, the middle one a banded greave) */
    const BS = (RIG() || {}).BS || 0.85, LW = LEGW.map(k => k * BS);
    for (let i = 0; i < 3; i++) { const B = nb(); B.surf((u, v) => { const x = -0.07 + u * 1.14, xc = cl(x), w = lerp(LW[i], LW[i + 1], xc) * (1 + [0.42, 0.24, 0.1][i] * Math.exp(-sq((x - [0.34, 0.3, 0.3][i]) / 0.24))) * (1 - 0.35 * sq(Math.max(0, Math.abs(x - 0.5) - 0.5) / 0.07)) * (i === 1 ? 1.08 : 1), a = v * TAU;
        return [x, sgp(Math.cos(a), 0.75) * w, sgp(Math.sin(a), 0.85) * w * 0.66]; }, LO ? 10 : 16, LO ? 8 : 12, () => (i === 1 ? M_GREAVE : M_LIMB), { e: (u, v) => v, a: u => 0.04 + i * 0.32 + u * 0.28, flip: true }); out['seg' + i] = B.done(); }
    /* an armour lame: an arched shell (x along it -0.5..0.5, y across -1..1 over its arch, z dropping to -1 at its sides) with a raised
       middle crease and its thickness turned down at both ends; its rims gold (vA.y 0 its middle .. 1 its rim, vA.z across it).
       Many copies laid over the body every frame: down the back, stacked on the shoulders and hips, under the chest */
    { const B = nb(), AA = 1.2, sA = Math.sin(AA), cA = 1 - Math.cos(AA), arch = (x, v) => { const a = (v * 2 - 1) * AA, cr = 0.12 * sq(Math.max(0, 1 - Math.abs(v * 2 - 1) * 3)); return [x, Math.sin(a) / sA, (Math.cos(a) - 1) / cA + cr + 0.1 * Math.cos(x * Math.PI)]; };
      B.surf((u, v) => arch(u - 0.5, v), 6, 10, () => M_ARM, { e: (u, v) => Math.max(Math.abs(u * 2 - 1), Math.abs(v * 2 - 1)), a: (u, v) => v });
      B.surf((u, v) => { const p = arch(0.5, v); return [0.5, p[1], p[2] - u * 0.16]; }, 1, 10, () => M_ARM, { e: () => 1, a: (u, v) => v });
      B.surf((u, v) => { const p = arch(-0.5, v); return [-0.5, p[1], p[2] - u * 0.16]; }, 1, 10, () => M_ARM, { e: () => 1, a: (u, v) => v, flip: true });
      out.lames = K.multi(B.done(), NLM); }
    /* a cop: a gold-rimmed dome of black steel (the knees and elbows) */
    { const B = nb(); B.ell([0, 0, 0], [1, 1, 0.6], M_HELM, { seg: 12, rings: 5, th1: Math.PI * 0.52, rim: true }); B.tube([0, 0, 0.5], [0, 0, 0.95], 0.18, 0.02, M_HELM, { seg: 6, cap0: false, cap1: false }); out.cop = B.done(); }
    /* a paw: a heavy pad and four toes, short dark claws (x forward) */
    { const B = nb(), b = BS; B.ell([0.05 * b, 0, 0.13 * b], [0.3 * b, 0.24 * b, 0.14 * b], M_LIMB, { seg: 12, rings: 6 });
      for (const [a, ln] of [[-0.6, 0.24], [-0.2, 0.3], [0.2, 0.3], [0.6, 0.24]]) { const ca = Math.cos(a), sa = Math.sin(a), r0 = (0.16 + ln * 0.5) * b, tc = [r0 * ca, r0 * sa * 1.1, 0.075 * b];
        B.ell(tc, [0.12 * b, 0.075 * b, 0.075 * b], M_LIMB, { seg: 8, rings: 5 }); const cb = [tc[0] + 0.1 * b * ca, tc[1] + 0.1 * b * sa, 0.07 * b];
        B.tube(cb, [cb[0] + 0.13 * b * ca, cb[1] + 0.13 * b * sa, -0.005 * b], 0.03 * b, 0.003 * b, M_CLAW, { seg: 5, cap0: 'flat', cap1: false }); }
      out.paw = B.done(); }
    /* the tail: a bushy tube rewritten every frame along its curve (hanging, swaying), its fur drawn by its material (vA.z along it) */
    { const B = nb(); B.surf((u, v) => [u, v, 0], TNU, TNV, () => M_TAILF, { e: (u, v) => v, a: u => u }); out.tail = B.done();
      const J = new Float32Array((TNU + 1) * (TNV + 1)); for (let j = 0; j <= TNV; j++) for (let i = 0; i <= TNU; i++) J[j * (TNU + 1) + i] = 1 + (K.hash(i * 5.3 + (j % TNV) * 11.9) - 0.5) * 0.22; out.tail.jit = J; }
    /* a lock of the mane: a tapered, drooping strand along x 0..1 (scaled by its length and width; vA.y round it, vA.z root to tip).
       Many copies laid every frame round the head and down the neck and shoulders, a fringe under the chest */
    { const B = nb(); B.surf((u, v) => { const a = v * TAU, r = 0.62 * Math.pow(1 - u, 0.55) + 0.04; return [u, Math.cos(a) * r, -0.26 * u * u + Math.sin(a) * r * 0.42 + 0.04 * Math.sin(u * 5.0)]; }, LO ? 4 : 6, 5, () => M_MANE, { e: (u, v) => v, a: u => u, flip: true });
      out.locks = K.multi(B.done(), LO ? 44 : NLK); }
    /* a greatsword: along x (the pommel -0.46, the guard -0.2, the tip 0.96; scaled along x by its length): a broad blade with a fuller,
       its edges and fuller molten red (vA.y 0 its spine .. 1 its edge, vA.z hilt to tip), a gold crossguard with down-turned quillons and
       an ember stone, a wrapped grip, a gold pommel */
    { const B = nb(), b = BS, XG = -0.2, XT = 0.96;
      B.surf((u, v) => { const a = v * TAU, x = XG + 0.02 + u * (XT - XG - 0.02), tp = Math.min(1, Math.pow(Math.max(0, 1 - u) / 0.16, 0.85)), w = 0.105 * b * (1 - 0.22 * u) * tp + 0.002, th = 0.032 * b * (1 - 0.3 * u) * Math.max(0.25, tp), ca = Math.cos(a), sa = Math.sin(a);
        return [x, w * ca, th * sa * (1 - 0.8 * Math.pow(Math.abs(ca), 3)) * (1 - 0.35 * Math.exp(-ca * ca / 0.05))]; }, LO ? 6 : 9, 12, () => M_BLADE, { e: (u, v) => Math.abs(Math.cos(v * TAU)), a: u => u, flip: true });
      B.box([XG, 0, 0], [0.028, 0.25 * b, 0.05 * b], 0.01, M_HILT);
      for (const sd of [1, -1]) B.tube([XG, sd * 0.24 * b, 0], [XG + 0.07, sd * 0.31 * b, 0], 0.03 * b, 0.012 * b, M_HILT, { seg: 6, cap0: false });
      B.tube([XG - 0.01, 0, 0], [-0.43, 0, 0], 0.034 * b, 0.03 * b, M_GRIP, { seg: 8, cap0: false, cap1: false });
      B.ell([-0.455, 0, 0], [0.028, 0.065 * b, 0.065 * b], M_HILT, { seg: 10, rings: 6 });
      B.ell([XG, 0, 0], [0.018, 0.04 * b, 0.062 * b], M_EYE, { seg: 8, rings: 5 });
      out.sword = B.done(); }
    /* the Memory Loom: a round dais of violet stone rimmed in gold, an upright gold frame (two posts, a top bar, a cross bar), five threads */
    { const B = nb(); B.push([0, 0, 1], [1.05, 0, 0], [0, 0.72, 0]); B.lathe([[0, 0, M_STONE], [0, 0.92, M_STONE], [0.1, 0.96, M_STONE], [0.1, 0.96, M_GOLD], [0.14, 1.0, M_GOLD], [0.16, 0.9, M_GOLD], [0.16, 0.9, M_STONE], [0.17, 0.5, M_STONE], [0.17, 0.5, M_INLAY], [0.175, 0.44, M_INLAY], [0.175, 0.44, M_STONE], [0.18, 0, M_STONE]], M_STONE, { seg: 40 }); B.pop();
      const fh = 1.5 / ZK, fw = 0.75, pz = 0.17;
      for (const sx of [-1, 1]) { B.box([sx * fw, 0, pz + fh / 2], [0.07, 0.07, fh / 2], 0.02, M_GOLD); B.box([sx * fw, 0, pz + fh + 0.06], [0.11, 0.11, 0.06], 0.02, M_GOLD); B.ell([sx * fw, 0, pz + fh + 0.2], [0.07, 0.07, 0.1], M_GOLD, { seg: 10, rings: 6 }); }
      B.box([0, 0, pz + fh], [fw + 0.05, 0.05, 0.045], 0.015, M_GOLD); B.box([0, 0, pz + fh * 0.25], [fw + 0.03, 0.05, 0.04], 0.015, M_GOLD);
      for (let i = 1; i < 6; i++) { const x = -fw + i * fw / 3; B.tube([x, 0, pz + fh * 0.25], [x, 0, pz + fh], 0.018, 0.018, M_THREAD, { seg: 5, cap0: false, cap1: false }); }
      out.loom = B.done(); }
    /* the release plate: a low disc of violet stone, a gold rim, a silver inner ring, an hourglass inlaid in gold */
    { const B = nb(); B.push([0, 0, 1], [0.9, 0, 0], [0, 0.63, 0]); B.lathe([[0, 0, M_STONE], [0, 0.98, M_STONE], [0.06, 1.0, M_STONE], [0.06, 1.0, M_GOLD], [0.1, 0.97, M_GOLD], [0.1, 0.9, M_GOLD], [0.1, 0.9, M_STONE], [0.1, 0.62, M_STONE], [0.1, 0.62, M_INLAY], [0.112, 0.58, M_INLAY], [0.1, 0.54, M_INLAY], [0.1, 0.54, M_STONE], [0.11, 0, M_STONE]], M_STONE, { seg: 40 }); B.pop();
      for (const sy of [-1, 1]) B.facet([[-0.22, sy * 0.3, 0.115], [0.22, sy * 0.3, 0.115], [0.04, sy * 0.03, 0.115], [-0.04, sy * 0.03, 0.115]][sy < 0 ? 'slice' : 'reverse'](), M_GOLD);
      out.plate = B.done(); }
    return out; }

  /* ================= the rig: the 2D skeleton (20z3's build) read into model space ================= */
  let LAST = null;
  const RM = Array.from({ length: NR }, () => Array.from({ length: 6 }, () => [0, 0, 0])), AX = Array.from({ length: NR }, () => [0, 0, 0]);
  const SP_L = [0.78, 0.72, 1.0];
  /* the surface over the rings: a ring at any place f along (Catmull-Rom through the 15), a point at any place round it (v 0..1 from the
     ridge: between the ring's six points, rounded toward the flanks and keel), pushed out by the body's mass, the wolf's lines and its
     muscles (shoulders, haunches) and the fur's shag */
  const RP = Array.from({ length: 6 }, () => [0, 0, 0]), RA = [0, 0, 0], SP = [0, 0, 0], ROUND = [0.45, 0.7, 0.55, 0.55, 0.7, 0.45]; let GB = null, GAX = null, RW = 0;
  function ringAt(f) { const k = Math.max(0, Math.min(NR - 2, Math.floor(f))), t = f - k, k0 = Math.max(0, k - 1), k3 = Math.min(NR - 1, k + 2);
    for (let c = 0; c < 3; c++) { RA[c] = crv(AX[k0][c], AX[k][c], AX[k + 1][c], AX[k3][c], t); for (let j = 0; j < 6; j++) RP[j][c] = crv(RM[k0][j][c], RM[k][j][c], RM[k + 1][j][c], RM[k3][j][c], t); }
    let w = 0; for (let j = 0; j < 6; j++) w += Math.hypot(RP[j][0] - RA[0], RP[j][1] - RA[1], RP[j][2] - RA[2]); RW = w / 6; }
  const gs = (x, s2) => Math.exp(-x * x / (s2 * s2));
  function muscle(f, v) { const sw = sq(Math.sin(v * TAU)), c2 = Math.cos(v * TAU), tail = cl(f / 1.2);
    return tail * (0.13 * gs(f - 6.4, 0.9) * sw * (0.7 + 0.3 * Math.max(0, c2)) + 0.15 * gs(f - 1.9, 0.85) * sw); }
  /* the wolf's lines over the 2D skeleton's: full haunches, a waist tucked but not starved, a deep chest, high withers, a thick neck */
  let BSV = 1;
  function prof(f, v) { const c2 = Math.cos(v * TAU), sw = sq(Math.sin(v * TAU)), top = sq(Math.max(0, c2)), keel = sq(Math.max(0, -c2)), neck = gs(f - 8.9, 0.9), chest = gs(f - 6.3, 1.1), waist = gs(f - 3.9, 0.85), haunch = gs(f - 1.8, 0.85), withers = gs(f - 6.9, 0.8);
    const lat = 1 + 0.22 * waist + 0.14 * haunch + 0.06 * chest + 0.3 * neck, tp = 1 + 0.12 * haunch + 0.2 * withers + 0.32 * neck + 0.15 * waist, kl = 1 + 0.3 * chest - 0.1 * waist + 0.05 * haunch + 0.1 * neck;
    return 1 + (lat - 1) * sw + (tp - 1) * top + (kl - 1) * keel; }
  function aroundAt(f, v, out, ex) { const x = v * 6, j0 = Math.min(5, Math.floor(x)), w = x - j0, p0 = RP[(j0 + 5) % 6], p1 = RP[j0], p2 = RP[(j0 + 1) % 6], p3 = RP[(j0 + 2) % 6], rd = ROUND[j0];
    for (let c = 0; c < 3; c++) { const li = p1[c] + (p2[c] - p1[c]) * w; out[c] = li + (crv(p0[c], p1[c], p2[c], p3[c], w) - li) * rd; }
    const dx = out[0] - RA[0], dy = out[1] - RA[1], dz = out[2] - RA[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, r = d * MASS * prof(f, v) + RW * (muscle(f, v) + (ex || 0));
    out[0] = RA[0] + dx / d * r; out[1] = RA[1] + dy / d * r; out[2] = RA[2] + dz / d * r; return out; }
  const sp0 = (f, v) => { ringAt(f); return aroundAt(f, ((v % 1) + 1) % 1, [0, 0, 0]); };
  /* a place on the body: its point, its outward normal, its tangent toward the head, the body's half-width there */
  function surfFrame(f, v) { const p = sp0(f, v), pu = vsub(sp0(Math.min(NR - 1, f + 0.05), v), sp0(Math.max(0, f - 0.05), v)), pv = vsub(sp0(f, v + 0.01), sp0(f, v - 0.01));
    ringAt(f); let n = vnrm(vcross(pu, pv)); if (vdot(n, vsub(p, RA)) < 0) n = vmul(n, -1); return { p, n, t: vnrm(pu), w: RW }; }
  /* the skeleton drawn VS times its size about its head: the head (where the lanes stop it, where it bites) stays put, the body behind it */
  function scaleBd(Bd, P, BS0) { const c0 = P.x + Math.cos(P.th) * UPV * BS0, c1 = P.y + Math.sin(P.th) * UPV * BS0, sp = p => { p[0] = c0 + (p[0] - c0) * VS; p[1] = c1 + (p[1] - c1) * VS; p[2] *= VS; };
    for (const R of Bd.rings) R.forEach(sp); Bd.axes.forEach(sp); for (const L of Bd.legs) L.pts.forEach(sp); for (const S2 of Bd.spears) { sp(S2.p); S2.L *= VS; } for (const J of Bd.jr) J.forEach(sp); return Bd; }
  const scaleFrom = (p, x, y, th, BS0) => { const c0 = x + Math.cos(th) * UPV * BS0, c1 = y + Math.sin(th) * UPV * BS0; return [c0 + (p[0] - c0) * VS, c1 + (p[1] - c1) * VS, p[2] * VS]; };
  /* an orthonormal frame: z as given, x as near xd as it can be */
  const frameZX = (z, xd) => { const x = vnrm(vsub(xd, vmul(z, vdot(xd, z)))); return { x, y: vcross(z, x), z }; };
  /* P: the 2D pose (poseOf); mx, my the boss's floor point; S the swords' states ([{ st, t, from }] or null); o: { flash, dead, slitK, menace } */
  function rig(P, mx, my, S, o) {
    const R0 = RIG(), BS0 = R0.BS, BS = BS0 * VS, P2 = Object.assign({}, P, { jaw: Math.max(P.jaw || 0, 0.07 + 0.06 * Math.sin((P.bt || 0) * 3.2)) }), Bd = scaleBd(R0.build(P2), P, BS0), inst = [], A = { slits: [], eyes: [], spears: [] }; BSV = BS;
    const mp = p => [p[0] - mx, (p[1] - my) / GY, p[2] / ZK], md = d => vnrm([d[0], d[1] / GY, d[2] / ZK]), toW = p => [p[0] + mx, p[1] * GY + my, p[2] * ZK];
    const fl = o && o.flash ? 1 : 0, dead = o && o.dead || 0, slitK = Math.max(P.stuck || 0, o && o.slitK || 0), menace = o && o.menace || 0, bt = P.bt || 0;
    const I = (part, R, oo, ex) => { const it = { part, R, o: oo, s: 1, al: 1, glow: 0, glow2: fl * 0.85, spill: 0, kind: 0, fx: dead, wear: 0.5 }; if (ex) Object.assign(it, ex); inst.push(it); return it; };
    const M = KG.MESH;
    // the body: the rings into model space, then the surface over them (its mass, its lines, its muscles, its shag), its normals from the grid
    for (let k = 0; k < NR; k++) { const Rk = Bd.rings[k]; for (let j = 0; j < 6; j++) { const p = Rk[j], q = RM[k][j]; q[0] = p[0] - mx; q[1] = (p[1] - my) / GY; q[2] = p[2] / ZK; } const a = Bd.axes[k]; AX[k][0] = a[0] - mx; AX[k][1] = (a[1] - my) / GY; AX[k][2] = a[2] / ZK; }
    const BM = M.body, nu = BM.nu, nv = BM.nv, W1 = nu + 1, JT = BM.jit, need = (nu + 1) * (nv + 1) * 3; if (!GB || GB.length < need) { GB = new Float64Array(need); GAX = new Float64Array((nu + 1) * 3); }
    for (let i = 0; i <= nu; i++) { const f = i / nu * FE; ringAt(f); GAX[i * 3] = RA[0]; GAX[i * 3 + 1] = RA[1]; GAX[i * 3 + 2] = RA[2]; for (let j = 0; j <= nv; j++) { aroundAt(f, j / nv, SP, JT[j * W1 + i]); const o2 = (j * W1 + i) * 3; GB[o2] = SP[0]; GB[o2 + 1] = SP[1]; GB[o2 + 2] = SP[2]; } }
    { const P3 = BM.pos, N2 = BM.nrm, at = (i, j) => (j * W1 + Math.max(0, Math.min(nu, i))) * 3;
      for (let j = 0; j <= nv; j++) { const jm = j > 0 ? j - 1 : nv - 1, jp = j < nv ? j + 1 : 1; for (let i = 0; i <= nu; i++) { const q = at(i, j), a = at(i + 1, j), b = at(i - 1, j), c2 = at(i, jp), d = at(i, jm);
        const u0 = GB[a] - GB[b], u1 = GB[a + 1] - GB[b + 1], u2 = GB[a + 2] - GB[b + 2], v0 = GB[c2] - GB[d], v1 = GB[c2 + 1] - GB[d + 1], v2 = GB[c2 + 2] - GB[d + 2];
        let n0 = u1 * v2 - u2 * v1, n1 = u2 * v0 - u0 * v2, n2 = u0 * v1 - u1 * v0; const l = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2) || 1, ox = GB[q] - GAX[i * 3], oy = GB[q + 1] - GAX[i * 3 + 1], oz = GB[q + 2] - GAX[i * 3 + 2], sg = n0 * ox + n1 * oy + n2 * oz < 0 ? -1 / l : 1 / l;
        P3[q] = GB[q]; P3[q + 1] = GB[q + 1]; P3[q + 2] = GB[q + 2]; N2[q] = n0 * sg; N2[q + 1] = n1 * sg; N2[q + 2] = n2 * sg; } } }
    GLM.touchGeo(BM); KG.PB.body = null; I('body', I3(), [0, 0, 0], { glow: menace, kind: slitK, wear: 0.31 });
    // the vents: six down each flank under the lames' lower edges, from the shoulder to the waist (where the 2D file lays its slits)
    const L = M.lights; let q = 0;
    for (const sd of [1, -1]) for (let i = 0; i < 6; i++) { const f = 6.1 - i * 0.5, vT = sd > 0 ? 1.2 / 6 : 4.8 / 6, vB = sd > 0 ? 1.62 / 6 : 4.38 / 6, T0 = surfFrame(f, vT), B0 = surfFrame(f - 0.08, vB), hw = (0.05 + slitK * 0.03) * BS;
      const t2 = vadd(T0.p, vmul(T0.n, 0.03)), b2 = vadd(B0.p, vmul(B0.n, 0.03)), ax = T0.t; putQ(L, q++, vadd(t2, vmul(ax, -hw)), vadd(t2, vmul(ax, hw)), vadd(b2, vmul(ax, hw)), vadd(b2, vmul(ax, -hw)), vsub(T0.p, vmul(T0.n, 1)));
      const mw = toW(vmul(vadd(t2, b2), 0.5)); A.slits.push([mw[0], mw[1], mw[2], sd, i]); }
    GLM.touchGeo(L); KG.PB.lights = null; I('lights', I3(), [0, 0, 0], { glow: menace, kind: slitK, wear: 0.4, outline: false });
    // the head: its back where the neck meets the skull, pointing along the skeleton's head (its yaw, its lift when it howls or recoils)
    const fH = 9 + (HU0 - 2.7) / 0.45; ringAt(fH); const H0p = RA.slice(); ringAt(13.2); const Hn = RA.slice();
    const RH = frameXZ(vsub(Hn, H0p), [0, 0, 1]), hs = HL * BS0 * VS, hO = vadd(H0p, vmul(RH.z, 0.03 * hs)), HP = p => vadd(hO, K.mv(RH, vmul(p, hs))), HD = d => K.mv(RH, d);
    I('head', RH, hO, { s: hs, glow: menace, kind: slitK, wear: 0.3 });
    const ja = (P2.jaw || 0) * 0.62; I('jaw', K.mm(RH, K.rotY(ja)), HP([0.2, 0, -0.12]), { s: hs, glow: P.jaw || 0, wear: 0.33 });
    for (const sd of [1, -1]) { const w = toW(HP(headPt(0.355, sd * 1.02, 0.01))); A.eyes.push([w[0], w[1], w[2], sd]); }
    { const mw = toW(HP([0.62, 0, -0.16 - 0.25 * Math.sin(ja)])); A.mouth = mw; }
    // the mane: a ruff of locks round the head, a mane down the neck over the shoulders, a fringe under the chest; swaying with its breath and gait
    { const LM = M.locks, NL = LM.n, sw = (P.spdK || 0) * 0.2, lun = P.lunge || 0; let n = 0;
      const put = (p, dir, up, len, wid) => { if (n >= NL) return; K.place(LM, n++, frameXZ(dir, up), p, [len, wid, wid]); };
      for (let k = 0; k < 13; k++) { const a = -2.35 + k * (4.7 / 12), h = K.hash(k * 3.1 + 1), p = headPt(0.05 + 0.03 * h, a, -0.015), sway = Math.sin(bt * 1.6 + k * 0.9) * 0.1;
        const dl = vnrm([-0.85 - 0.3 * lun, Math.sin(a) * 0.6 + sway, Math.cos(a) * 0.45 - 0.3]); put(HP(p), HD(dl), HD([0, Math.sin(a), Math.cos(a)]), hs * (0.42 + 0.22 * h) * (Math.abs(a) > 2 ? 0.8 : 1), hs * 0.16); }
      for (let k = 0; k < 6; k++) { const sd = k < 3 ? 1 : -1, a = sd * (1.75 + (k % 3) * 0.32), p = headPt(0.2, a, -0.01), dl = vnrm([-0.6, Math.sin(a) * 0.7, -0.45]); put(HP(p), HD(dl), HD([0, Math.sin(a), Math.cos(a)]), hs * 0.3, hs * 0.12); }
      const rows = LM.n > 50 ? 6 : 4, cols = LM.n > 50 ? 7 : 5;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const f = 7.0 + r * (2.6 / (rows - 1)), v = (c - (cols - 1) / 2) * (0.42 / (cols - 1)), h = K.hash(r * 7.3 + c * 2.9), F = surfFrame(f + (h - 0.5) * 0.25, v), sway = Math.sin(bt * 1.4 - r * 0.6 + c) * 0.1 + sw;
        const lat = vnrm(vcross(F.t, [0, 0, 1])), dir = vnrm(vadd(vadd(vadd(vmul(F.t, -0.85 - 0.3 * lun), vmul(F.n, 0.3)), [0, 0, -0.35]), vmul(lat, v * 1.2 + sway)));
        put(vsub(F.p, vmul(F.n, 0.04 * BS)), dir, F.n, BS * (0.8 + 0.55 * (f - 7) / 2.6) * (1 - 0.3 * Math.abs(v) * 2.4) * (0.85 + 0.3 * h), BS * 0.3 * (0.8 + 0.4 * h)); }
      for (let k = 0; k < 8; k++) { const f = 5.9 + k * 0.25, v = 0.42 + (k % 4) * 0.053, F = surfFrame(f, v), dir = vnrm(vadd(vmul(F.t, -0.45), [0, 0, -1])); put(vsub(F.p, vmul(F.n, 0.03 * BS)), dir, F.t, BS * (0.55 + 0.2 * K.hash(k + 9)), BS * 0.24); }
      for (let i = n; i < NL; i++) K.hide(LM, i); K.commit(LM); KG.PB.locks = null; I('locks', I3(), [0, 0, 0], { glow: menace, wear: 0.55 }); }
    // the armour: lames down the back, three stacked on each shoulder, two on each hip, a breastplate under the chest
    { const LM = M.lames; let n = 0;
      const back = f => { const F = surfFrame(f, 0), R1 = sp0(f, 0.19), L1 = sp0(f, 0.81), Fr = frameZX(F.n, vmul(F.t, -1)), hw = Math.abs(vdot(vsub(R1, L1), Fr.y)) / 2 * 1.1, dz = Math.max(0.1, vdot(vsub(F.p, vmul(vadd(R1, L1), 0.5)), F.n)) * 1.05 + 0.04 * BS, len = Math.hypot(...vsub(sp0(f + 0.36, 0), sp0(f - 0.36, 0)));
        K.place(LM, n++, Fr, vadd(F.p, vmul(F.n, 0.05 * BS)), [len, hw, dz]); };
      for (let i = 0; i < 9; i++) back(2.45 + i * 0.52);
      const stack = (f, v0, dv, k, L0, W0, D0) => { const sd = v0 < 0.5 ? 1 : -1, F = surfFrame(f, v0 + sd * dv * k), Fr = frameZX(F.n, [0, 0, -1]), s = 1 - 0.12 * k; K.place(LM, n++, Fr, vadd(F.p, vmul(F.n, (0.07 - 0.015 * k) * BS)), [L0 * BS * s, W0 * BS * s, D0 * BS]); };
      for (const v0 of [0.2, 0.8]) for (let k = 0; k < 3; k++) stack(6.45, v0, 0.045, k, 0.62, 0.95, 0.42);
      for (const v0 of [0.21, 0.79]) for (let k = 0; k < 2; k++) stack(1.8, v0, 0.06, k, 0.55, 0.85, 0.38);
      { const F = surfFrame(7.1, 0.5), Fr = frameZX(F.n, F.t); K.place(LM, n++, Fr, vadd(F.p, vmul(F.n, 0.05 * BS)), [0.8 * BS, 0.75 * BS, 0.42 * BS]); }
      for (let i = n; i < NLM; i++) K.hide(LM, i); K.commit(LM); KG.PB.lames = null; I('lames', I3(), [0, 0, 0], { glow: menace, kind: slitK, wear: 0.47 }); }
    // the legs: their joint chains (shoulder or hip, two knees, the foot): fur, a greave, fur; a cop at the first joint; the paw
    const fwm = md(Bd.fw), lp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    for (const Lg of Bd.legs) { const pts = Lg.pts.map(mp), side = vnrm(vcross(fwm, [0, 0, 1])), sv = vmul(side, Lg.sd);
      for (let i = 0; i < 3; i++) { const a = pts[i], b = pts[i + 1], d = vsub(b, a), len = Math.sqrt(vdot(d, d)) || 1e-3; const tk = VS * (Lg.front ? [1.3, 1.2, 1.1][i] : [1.5, 1.15, 1.05][i]); I('seg' + i, frameXZ(d, sv), a, { sc: [len, tk, tk], wear: 0.2 + i * 0.1 + (Lg.front ? 0.3 : 0) }); }
      { const bend = vadd(vnrm(vsub(pts[0], pts[1])), vnrm(vsub(pts[2], pts[1]))), ov = vlen3(bend) > 1e-3 ? vmul(vnrm(bend), -1) : fwm, r = 0.24 * BS * (Lg.front ? 1.05 : 1.15); I('cop', frameXZ(sv, ov), vadd(pts[1], vmul(ov, 0.12 * BS)), { s: r, sc: [1, 1.15, 1], wear: 0.6 }); }
      I('paw', frameXZ(fwm, [0, 0, 1]), pts[3], { s: VS * (Lg.front ? 1.2 : 1.05), wear: 0.8 }); }
    // the tail: out of the haunches, hanging and bushy, swaying with the gait
    { const TM = M.tail, TJ = TM.jit, b0 = lp(AX[1], AX[0], 0.55), bk = vnrm(vsub(AX[0], AX[2])), side = vnrm(vcross(bk, [0, 0, 1])), TL = 3.1 * BS, ph = (P.gait || 0) * 0.5 + bt * 2.3, lun = P.lunge || 0, Pt = [], Tn = [];
      for (let i = 0; i <= TNU; i++) { const s2 = i / TNU, sway = (Math.sin(ph - s2 * 2.4) * 0.4 + Math.sin(bt * 0.7 - s2 * 1.3) * 0.18) * s2 * (1 - 0.6 * lun), lift = (0.05 * s2 - 0.55 * s2 * s2 + lun * 0.35 * s2) * TL + (P.stuck || 0) * Math.sin(bt * 9 + s2 * 4) * 0.12 * s2 * TL;
        Pt.push([b0[0] + bk[0] * s2 * TL * 0.8 + side[0] * sway * TL * 0.3, b0[1] + bk[1] * s2 * TL * 0.8 + side[1] * sway * TL * 0.3, b0[2] + bk[2] * s2 * TL * 0.8 + lift]); }
      for (let i = 0; i <= TNU; i++) Tn.push(vnrm(vsub(Pt[Math.min(TNU, i + 1)], Pt[Math.max(0, i - 1)])));
      const P3 = TM.pos, N3 = TM.nrm, W2 = TNU + 1;
      for (let j = 0; j <= TNV; j++) for (let i = 0; i <= TNU; i++) { const s2 = i / TNU, t3 = Tn[i], y3 = vnrm(vcross([0, 0, 1], t3)), z3 = vcross(t3, y3), a = j / TNV * TAU, r = 0.42 * BS * (0.45 + 0.75 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.12 + s2 * 0.95))), 0.8)) * (1 - 0.55 * Math.pow(s2, 4)) * TJ[j * W2 + i], cy = Math.cos(a) * r, sz = Math.sin(a) * r * 0.85, o3 = (j * W2 + i) * 3;
        P3[o3] = Pt[i][0] + y3[0] * cy + z3[0] * sz; P3[o3 + 1] = Pt[i][1] + y3[1] * cy + z3[1] * sz; P3[o3 + 2] = Pt[i][2] + y3[2] * cy + z3[2] * sz; const nn = vnrm([y3[0] * Math.cos(a) + z3[0] * Math.sin(a), y3[1] * Math.cos(a) + z3[1] * Math.sin(a), y3[2] * Math.cos(a) + z3[2] * Math.sin(a)]); N3[o3] = nn[0]; N3[o3 + 1] = nn[1]; N3[o3 + 2] = nn[2]; }
      GLM.touchGeo(TM); KG.PB.tail = null; I('tail', I3(), [0, 0, 0], { glow: menace, wear: 0.36 }); }
    // the greatswords: hovering tip-down in line behind it, each turning slowly (or drawn back to it after a throw)
    for (let i = 0; i < 3; i++) { const s = S && S[i]; if (s && (s.st === 'fly' || s.st === 'stuck')) continue; const sp = Bd.spears[i]; let p = sp.p;
      if (s && s.st === 'back' && s.from) { const u = cl(s.t / 0.55), e = u * u * (3 - 2 * u); p = [lerp(s.from[0], sp.p[0], e), lerp(s.from[1], sp.p[1], e), lerp(s.from[2], sp.p[2], e)]; }
      const len = sp.L * KSW, dm = md(sp.d), dir = vnrm([dm[0] * 0.28 + 0.12 * Math.sin(bt * 1.1 + i * 2.1), dm[1] * 0.28 + 0.1 * Math.cos(bt * 0.9 + i), -1]), up = [Math.sin(bt * 0.6 + i * 2.2) * 0.6, 1, 0.2], glow = 0.5 + 0.5 * Math.sin(bt * 2.4 - i * 1.05);
      const lift = KLIFT * sp.L, so = mp(p); so[2] += lift;
      I('sword', frameXZ(dir, up), so, { sc: [len, KWD, KWD], glow: 0.6 + 0.6 * glow, wear: 0.15 + i * 0.3 }); A.spears.push([p[0], p[1], p[2] + (lift - 0.3 * len) * ZK, glow, i]); }
    A.head = Bd.rings[10][0]; A.bd = Bd; return { inst, A }; }
  const vlen3 = v => Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  /* the swords in the air (thrown to their rings, tip first, or stuck where they fell), as the 2D file arcs them */
  function airSpears(M, mx, my, BS) { const list = [], md = d => vnrm([d[0], d[1] / GY, d[2] / ZK]), th = M.hd == null ? Math.PI / 2 : M.hd;
    for (let i = 0; i < 3; i++) { const s = M.spears && M.spears[i]; if (!s || (s.st !== 'fly' && s.st !== 'stuck')) continue; let p, d; const len = SP_L[i] * BS * VS * KSW;
      if (s.st === 'fly') { const fr = s.fromK === s.from && s.fromV ? s.fromV : (s.fromK = s.from, s.fromV = scaleFrom(s.from, mx, my, th, BS)), at = u => { const e = u * u; return [lerp(fr[0], s.to[0], e), lerp(fr[1], s.to[1], e), lerp(fr[2], 0.3, e) + Math.sin(u * Math.PI) * 3.2 + (1 - u) * 0.5]; }; const u = cl(s.t / s.dur), a = at(u), b = at(Math.min(1, u + 0.04)); p = a; d = vnrm([b[0] - a[0], b[1] - a[1], b[2] - a[2] + (u > 0.96 ? -0.5 : 0)]); }
      else { p = [s.x, s.y, ZK * (0.9 * len - 0.25)]; d = vnrm([0, 0.25, -0.97]); }
      list.push({ part: 'sword', R: frameXZ(md(d), [0, 0, 1]), o: [p[0] - mx, (p[1] - my) / GY, p[2] / ZK], sc: [len, KWD, KWD], glow: 1.2, wear: 0.15 + i * 0.3, w: s.st === 'stuck' ? [p[0], p[1], p[2] * 0.5] : p }); }
    return list; }

  /* ================= drawing ================= */
  /* one GPU pass (as DUNE3's, with the void's light and its own outline: a thin violet-silver line round the model, so the black hound
     stands off the dark stone). The picture is drawn at the canvas's own resolution; only on a software rasteriser forced on for tests
     (window.__SK_GL) is it drawn at 0.45 (window.__SK_GLHQ = 1: full) */
  const KCAP = 1500, OUTK = [0.2, 0.15, 0.14], KGI = [], KGJ = [], CWV = K.CW;
  function kPass(c, V, list, al0, o) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -K.ZK], X0 = V.X0, Y0 = V.Y0, LT = D3.LIGHT.khywolf; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const it of list) { if (!KG.MESH[it.part]) continue; const [bc, brr] = KG.bounds(it.part), sc = it.sc || [1, 1, 1], s2 = it.s || 1, rr = brr * s2 * Math.max(sc[0], sc[1], sc[2]) * 1.05 * k, lc = [bc[0] * sc[0] * s2, bc[1] * sc[1] * s2, bc[2] * sc[2] * s2], w = K.mv(V.Rh, vadd(it.o, K.mv(it.R, lc))), sx = X0 + vdot(w, PX) * k, sy = Y0 + vdot(w, PY) * k;
      if (sx - rr < bx0) bx0 = sx - rr; if (sx + rr > bx1) bx1 = sx + rr; if (sy - rr < by0) by0 = sy - rr; if (sy + rr > by1) by1 = sy + rr; }
    if (!(bx1 > bx0)) return false; bx0 -= 3; by0 -= 3; bx1 += 3; by1 += 3;
    const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__SK_GLHQ'), dev = (m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1) * DRAWK.on(c) * (soft ? 0.45 : 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const scl = Math.min(1, KCAP / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0;
    const S = { px: PX, py: PY, pd: CWV, cl: [2 * k / bw, 2 * (X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (Y0 - by0) / bh], v: CWV, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: [0, 0, 1], low: lowFx(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, 1.1 * (W / bw)), outlineCol: o.outlineCol || OUTK, keep: 1 };
    let n = 0; const items = KGJ; items.length = 0;
    for (const it of list) { const mesh = KG.MESH[it.part]; if (!mesh) continue; const al = al0 * (it.al == null ? 1 : it.al); if (!(al > 0.004)) continue; const Rw = K.mm(V.Rh, it.R), s2 = it.s || 1, sc = it.sc || [1, 1, 1], Tt = K.mv(V.Rh, it.o);
      const g = KGI[n] || (KGI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s2 * sc[0]; g.R1[i] = Rw.y[i] * s2 * sc[1]; g.R2[i] = Rw.z[i] * s2 * sc[2]; g.T[i] = Tt[i]; }
      g.alpha = al; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = it.spill || 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.5 : it.wear; g.fx = it.fx || 0; g.outline = it.outline; g.first = 0; g.cnt = 0; g.d = vdot(Tt, CWV); items.push(g); }
    const t0 = nowMs(), cvs = GLM.render(W, H, S, items); if (!cvs) return false;
    c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); if (o.flash > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= Math.min(1, o.flash) * 0.3; c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); c.restore(); }
    KG.ms = KG.ms * 0.9 + (nowMs() - t0) * 0.1; KG.n++; KG.box = [W, H]; return true; }
  function passOf(c, V, list, o) { let ok = false; try { ok = kPass(c, V, list, 1, o); } catch (e) { KG.fail(); if (typeof console !== 'undefined') console.warn('Khyros: draw', e); ok = false; } return ok; }
  function st3(FX) { const M = FX.mem; return M.k3 || (M.k3 = { R: null, Rt: -1, fx: [] }); }
  function rigNow(FX, m) { const M = FX.mem, S = st3(FX), R0 = RIG(); if (S.R && S.Rt === M.bt && S.Rx === m.x && S.Ry === m.y) return S.R;
    const P = R0.poseOf(m, M); S.R = rig(P, m.x, m.y, M.spears, { flash: m.flash > 0, slitK: M.slitK || 0, menace: M.menace || 0 }); S.Rt = M.bt; S.Rx = m.x; S.Ry = m.y; S.P = P; LAST = S.R; return S.R; }
  /* the boss: the model laid down at 1 - fade (assembling out of the angles, or stepping back into them) */
  function drawBoss(c, FX, m, X, Y, T, t) { if (!gpu()) return false; const M = FX.mem || {}, a = 1 - cl(M.fade || 0); if (a < 0.03) return true;
    KG.used = true; const R = rigNow(FX, m), V = K.mkView(m.x, m.y, 0, 0, { T, sx: v => X + (v - m.x) * T, sy: v => Y + (v - m.y) * T }); c.save(); c.globalAlpha *= a;
    const ok = passOf(c, V, R.inst, { t: M.bt || t, flash: m.flash > 0 ? 1 : 0, occ: null }); c.restore(); return ok; }
  const scr = (FX, T, p) => [FX.sx(p[0]), FX.sy(p[1]) - p[2] * T];

  /* ---- the floor's light (the overlay, under everything standing): the ring, the alcoves, the loom and the plate, the marks of the
     past, the warnings, its shadow ---- */
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m, C = FX.C; if (!M || !M.loom) return false; const F = fg(); const marked = FX.S.tele.filter(s => s.khy);
    if (!F || !KG.on()) { if (!marked.length) return false; for (const s of marked) tele2D(c, FX, s, T, t); return false; }   // (the 2D overlay as before; warnings marked before the painter was lost drawn as the engine drew them)
    const R0 = RIG(), SR = R0.SR, HS = R0.HS, CS = R0.CS, lf = lowFx(), S = st3(FX), sk = M.sanK == null ? 1 : M.sanK, gk = M.goldK || 0, X0 = FX.sx(C.x), Y0 = FX.sy(C.y), r = SR * T;
    const Lm = M.loom, Pl = M.plate, live = Lm.st !== 'idle', held = Lm.st === 'hold';
    // the still pieces first (3D pictures): the loom on its dais, the plate
    const lx = FX.sx(Lm.x), ly = FX.sy(Lm.y), px = FX.sx(Pl.x), py = FX.sy(Pl.y);
    const pL = D3.pic(c, KG, 'loom' + (live ? 1 : 0), T, () => [{ part: 'loom', R: I3(), o: [0, 0, 0], s: 1, glow: live ? 1 : 0.15, wear: 0.4 }], 'sepvoid', null), pP = D3.pic(c, KG, 'plate' + (held ? 2 : live ? 1 : 0), T, () => [{ part: 'plate', R: I3(), o: [0, 0, 0], s: 1, glow: held ? 1.4 : live ? 0.6 : 0.1, wear: 0.6 }], 'sepvoid', null);
    const ck = 1 - sk, full = ck > 0.02 || gk > 0.02, Q = F.begin(c, null);
    try {
      // its shadow on the stone: a soft dark along its keel, under its feet
      if (FX.m && !m.dead) { const a = 1 - cl(M.fade || 0); if (a > 0.05) { const R = rigNow(FX, m), Bd = R.A.bd; for (let k = 1; k < 13; k += 2) { const p = Bd.rings[k][3], w = Math.max(0.5, Math.hypot(Bd.rings[k][1][0] - Bd.rings[k][5][0], Bd.rings[k][1][1] - Bd.rings[k][5][1])) * T * 0.9; Q.quad(9, FX.sx(p[0]) + T * 0.25, FX.sy(p[1]) + T * 0.1, w, 0, 0, w * 0.75, SHADE, 0.5 * a, 0, 3 + k); }
        for (const k of [2, 6, 10]) { const p = Bd.rings[k][3]; Q.glow(FX.sx(p[0]), FX.sy(p[1]) + T * 0.4, T * 3.0, VIOLET, 0.16 * a); }   // (a violet pool of the void's light about it on the stone: it stands off the dark floor)
        if (!lf) for (const L of Bd.legs) { const f = L.pts[3]; Q.quad(9, FX.sx(f[0]), FX.sy(f[1]), T * 0.6, 0, 0, T * 0.4, SHADE, 0.45 * a * (1 - Math.min(1, L.lift * 1.5)), 0, 11); } } }
      // the ring: silver shimmer while it holds, violet bars when stolen, gold while held
      if (ck > 0.02) { Q.quad(9, X0, Y0, r * 1.02, 0, 0, r * 1.02, '#0E0620', 0.6 * ck, 0, 5); Q.quad(9, X0, Y0, r * 0.8, 0, 0, r * 0.8, '#08030F', 0.45 * ck, 0, 9); }
      if (full) Q.quad(438, X0, Y0, r * 1.06, 0, 0, r * 1.06, SILVER_HI, 1, sk, ck, gk); else Q.shape(438, X0, Y0, r * 1.06, 0, 0, r * 1.06, SILVER_HI, 1, sk, ck, gk, 0.8, 1);
      if (M.heldT > 0) Q.shape(442, X0, Y0, r * 1.14, 0, 0, r * 1.14, GOLD_HI, 1, cl(M.heldT / 8), 3, 1, 0.9, 1);
      // the lit alcoves: violet light welling out of the corner, the angle's brackets burning
      for (let i = 0; i < 4; i++) { const k = M.lit[i]; if (k < 0.02) continue; const [sx, sy] = CS[i], X = FX.sx(C.x + sx * (HS - 1.2)), Y = FX.sy(C.y + sy * (HS - 1.2)), R2 = T * 3.4; Q.quad(437, X, Y, R2, 0, 0, R2, VIOLET_HI, k, i, 7 + i * 3, 0); }
      // the loom's dais and the plate (their light)
      if (live) { Q.quad(442, lx, ly, T * 1.5, 0, 0, T * 0.75, GOLD_HI, 0.9, Lm.st === 'rec' ? 1 : 0.5, 2, 0); Q.glow(lx, ly - T * 1.1, T * 2.0, GOLD_HI, 0.18 + (Lm.st === 'rec' ? 0.25 : 0) + 0.06 * Math.sin(t * 4)); }
      if (live || held) Q.quad(442, px, py, T * 1.4, 0, 0, T * 0.7, GOLD_HI, 1, held ? 1 : 0.45, 4, 0);
      // the path being woven, and the echo walking it
      if ((Lm.st === 'rec' || Lm.st === 'echo') && Lm.path.length > 1) { const P = Lm.path, n = P.length, st = Math.max(1, Math.floor(n / 28)); let pr = null; for (let i = 0; i < n; i += st) { const q2 = [FX.sx(P[i][1]), FX.sy(P[i][2])]; if (pr) Q.beam(pr[0], pr[1], q2[0], q2[1], T * 0.09, GOLD_HI, 0.7); pr = q2; } const lq = [FX.sx(P[n - 1][1]), FX.sy(P[n - 1][2])]; if (pr) Q.beam(pr[0], pr[1], lq[0], lq[1], T * 0.09, GOLD_HI, 0.7); }
      if ((Lm.st === 'echo' || held) && !Lm.echo.dead) { const X = FX.sx(Lm.echo.x), Y = FX.sy(Lm.echo.y); Q.glow(X, Y - T * 0.7, T * 1.6, GOLD_HI, 0.45); Q.ring(X, Y, T * 0.65, GOLD_HI, 0.6, T * 0.08, 0.5); }
      // the marks of the past: a ghost-ring each where the pet stood, its place in the order told by beads of light
      for (const mk of M.marks) { if (mk.hitDone) continue; Q.quad(441, FX.sx(mk.x), FX.sy(mk.y), T * 1.25, 0, 0, T * 0.8, mk.inside ? ROSE : VIOLET_HI, 1, 0.75 + 0.25 * Math.sin(t * 6 + mk.n), mk.n * 3.7, mk.n); }
      // the warnings
      for (const s of marked) tell(Q, FX, s, T, t);
      // the lunge's lane, after it fires: the lane burning out
      for (const f of S.fx) fxFloor(Q, FX, f, T, t, lf);
    } finally { F.flush(c); }
    if (pL) D3.blitPic(c, pL, lx, ly); if (pP) D3.blitPic(c, pP, px, py);
    // the labels (as the 2D overlay's)
    const near = Math.hypot(FX.me.x - Lm.x, FX.me.y - Lm.y) < 4.5, nearP = Math.hypot(FX.me.x - Pl.x, FX.me.y - Pl.y) < 4.5, fh = T * 1.5;
    c.save(); c.font = `800 ${Math.round(T * 0.26)}px ${arcFont}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.fillStyle = '#FFFFFF';
    if (live && near) { const s = Lm.st === 'ready' ? 'MEMORY LOOM · stand on it' : Lm.st === 'rec' ? 'RECORDING' : 'MEMORY LOOM'; c.strokeText(s, lx, ly - fh - T * 0.35); c.fillText(s, lx, ly - fh - T * 0.35); }
    if (live && nearP && !held) { c.strokeText('RELEASE PLATE', px, py - T * 0.75); c.fillText('RELEASE PLATE', px, py - T * 0.75); }
    if (ck > 0.3) { c.globalAlpha = ck; c.font = `900 ${Math.round(T * 0.42)}px ${arcFont}`; c.textBaseline = 'middle'; c.strokeText('CLOSED', X0, Y0 - r * 0.35); c.fillStyle = VIOLET_HI; c.fillText('CLOSED', X0, Y0 - r * 0.35); }
    if (Lm.st === 'ready' && Lm.ch > 0) { c.globalAlpha = 1; c.strokeStyle = GOLD_HI; c.lineWidth = 3; c.beginPath(); c.arc(lx, ly - fh * 0.6, T * 0.5, -Math.PI / 2, -Math.PI / 2 + TAU * cl(Lm.ch)); c.stroke(); }
    c.restore(); return true; }
  /* a warning's light: Angle Stalk's lanes (436: the corner's chevrons running out along it; the Hunt's order in beads), Angled Jaw's cone
     (439), the spears' marks (440) */
  function tell(Q, FX, s, T, t) { const u = cl(s.age / s.t), sd = s.seed || 1, X = FX.sx(s.x), Y = FX.sy(s.y), col = s.col || VIOLET_HI;
    if (s.geo === 'line') { const ca = Math.cos(s.a), sa = Math.sin(s.a), hl = s.len / 2 * T, hw = s.w / 2 * T * 1.15; Q.quad(436, FX.sx(s.x + ca * s.len / 2), FX.sy(s.y + sa * s.len / 2), ca * hl, sa * hl, -sa * hw, ca * hw, col, 1, u * 0.999, (s.ord || 0) * 100 + (sd % 40), s.len / s.w); }
    else if (s.geo === 'cone') { const R = s.len * T, ca = Math.cos(s.a), sa = Math.sin(s.a); Q.quad(439, X, Y, ca * R, sa * R, -sa * R, ca * R, col, 1, u * 0.999, sd, s.spread); }
    else if (s.geo === 'circle') { const R = s.r * T * 1.15; Q.quad(440, X, Y, R, 0, 0, R, col, 1, u * 0.999, sd, 0); } }
  function fxFloor(Q, FX, f, T, t, lf) { const u = cl(f.t / f.life);
    if (f.kind === 'lane') { const ca = Math.cos(f.a), sa = Math.sin(f.a), hl = f.len / 2 * T, hw = f.w / 2 * T * 1.15; Q.quad(436, FX.sx(f.x + ca * f.len / 2), FX.sy(f.y + sa * f.len / 2), ca * hl, sa * hl, -sa * hw, ca * hw, VIOLET_HI, 1, 1 + 0.999 * (1 - u), f.seed, f.len / f.w); }
    else if (f.kind === 'cone') { const R = f.len * T, ca = Math.cos(f.a), sa = Math.sin(f.a); Q.quad(439, FX.sx(f.x), FX.sy(f.y), ca * R, sa * R, -sa * R, ca * R, VIOLET_HI, 1, 1 + 0.999 * u, f.seed, f.spread); }
    else if (f.kind === 'ring') { const R = f.r * T * 1.15; Q.quad(440, FX.sx(f.x), FX.sy(f.y), R, 0, 0, R, VIOLET_HI, 1, 1 + 0.999 * u, f.seed, 0); if (!lf) Q.ripple(FX.sx(f.x), FX.sy(f.y), T * f.r * (0.6 + 1.6 * u), VIOLET_HI, 0.35 * (1 - u), f.seed, GY, 0.1); }
    else if (f.kind === 'rim') { const X = FX.sx(f.x), Y = FX.sy(f.y); Q.glow(X, Y, T * 2.2 * (0.6 + u), SILVER_HI, 0.4 * (1 - u)); Q.ring(X, Y, T * (0.4 + 2.2 * u), SILVER_HI, 0.55 * (1 - u), T * 0.12); }
    else if (f.kind === 'crash') { const X = FX.sx(f.x), Y = FX.sy(f.y); Q.glow(X, Y, T * 2.6 * (0.5 + u), VIOLET, 0.45 * (1 - u)); Q.ring(X, Y, T * (0.5 + 2.6 * u), VIOLET_HI, 0.5 * (1 - u), T * 0.16); if (!lf) Q.ripple(X, Y, T * (0.8 + 2.4 * u), VIOLET_HI, 0.35 * (1 - u), f.seed, GY, 0.1); } }
  /* a marked warning drawn as the engine drew it (the painter lost mid-fight) */
  function tele2D(c, FX, s, T, t) { if (s.done && !s.linger) return; const u = cl(s.age / s.t), col = s.col || VIOLET_HI, X = FX.sx(s.x), Y = FX.sy(s.y), geo = s.geo;
    const path = grow => { c.beginPath(); if (geo === 'circle') c.arc(X, Y, Math.max(0.1, s.r * T * grow), 0, TAU); else if (geo === 'line') { c.save(); c.translate(X, Y); c.rotate(s.a); c.rect(0, -s.w / 2 * T, s.len * T * grow, s.w * T); c.restore(); } else if (geo === 'cone') { c.moveTo(X, Y); c.arc(X, Y, s.len * T * grow, s.a - s.spread, s.a + s.spread); c.closePath(); } };
    c.save(); path(1); c.fillStyle = D3.rgbaH('#0A0410', 0.13); c.fill(); c.globalCompositeOperation = 'lighter'; path(u); c.fillStyle = D3.rgbaH(col, 0.04 + u * 0.1); c.fill(); path(1); c.lineWidth = 1.5 + u * 1.5; c.strokeStyle = D3.rgbaH(col, 0.45 + 0.4 * Math.sin(t * 18) * u + u * 0.3); c.stroke(); c.restore(); }

  /* ---- the upper light (over everything): the lunge's wake, the wireframes it sheds, the spears in the air (one GPU pass), the slits',
     eyes' and mouth's bloom, the dazed stars, the loom's count over the pet ---- */
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!M || !m) return false; const F = fg(); if (!F || !KG.on()) return false; const lf = lowFx(), R0 = RIG(), BS = R0.BS, TIP = R0.TIP;
    // the spears in the air: one pass
    const air = airSpears(M, m.x, m.y, BS); if (air.length) { const V = K.mkView(m.x, m.y, 0, 0, { T, sx: FX.sx, sy: FX.sy }); passOf(c, V, air, { t: M.bt || t }); }
    const Q = F.begin(c, null);
    try {
      // the lunge's wake: from the alcove to the head
      if (M.lg) { const G = M.lg, L = G.L, hx = m.x + L.dx * TIP, hy = m.y + L.dy * TIP, x0 = L.K[0], y0 = L.K[1], len = Math.hypot(hx - x0, hy - y0); if (len > 0.3) { const ca = L.dx, sa = L.dy, w = 2.0, cx = FX.sx((x0 + hx) / 2), cy = FX.sy((y0 + hy) / 2) - T * 1.1; Q.quad(443, cx, cy, ca * len / 2 * T, sa * len / 2 * T, -sa * w / 2 * T, ca * w / 2 * T, EMBER_HI, 1, 1, (G.seed || (G.seed = Math.random() * 40)), len / w); Q.glow(FX.sx(hx), FX.sy(hy) - T * 1.0, T * 2.2, EMBER, 0.35); } }
      // the wireframes it sheds: its edges, as thin violet light
      const gh = M.ghosts || [], step = lf ? 2 : 1;
      for (let gi = 0; gi < gh.length; gi += step) { const G = gh[gi], k = G.life / G.max, a = 0.55 * k * k; if (a < 0.02) continue; const W = G.w || (G.w = wireOf(G.P, lf)), w = Math.max(0.7, T * 0.03);
        for (let i = 0; i < W.length; i += 6) Q.beam(FX.sx(W[i]), FX.sy(W[i + 1]) - W[i + 2] * T, FX.sx(W[i + 3]), FX.sy(W[i + 4]) - W[i + 5] * T, w, EMBER_HI, a); }
      // its own light: the slits' bloom (a wave down the flank, white when wedged), the eyes, the lit mouth, the spears' glow
      if (!m.dead && M.fade < 0.97) { const R = rigNow(FX, m), A = R.A, al = 1 - cl(M.fade || 0), menace = M.menace || 0, slitK = Math.max(M.slitK || 0, M.stuck || 0), bt = M.bt || t, cf = Math.cos(M.hd || 0);
        for (const s of A.slits) { if (cf * s[3] < -0.35) continue; const pul = 0.35 + 0.65 * Math.max(0, Math.sin(bt * 3.4 - s[4] * 0.75)) * (0.6 + menace * 0.4) + slitK * 0.6, p = scr(FX, T, s); Q.glow(p[0], p[1], T * (0.85 + slitK * 0.5), slitK > 0.3 ? EMBER_W : EMBER, al * Math.min(1, pul * 0.6)); }
        for (const e of A.eyes) { if (cf * e[3] < -0.6) continue; const p = scr(FX, T, e); Q.glow(p[0], p[1], T * 0.5, EMBER, al * (0.35 + menace * 0.4)); Q.star(p[0], p[1], T * 0.18, al * (0.45 + menace * 0.4), EMBER_W); }
        const jaw = Math.max(M.jaw || 0, (M.roar || 0) * 0.9); if (jaw > 0.25) { const p = scr(FX, T, A.mouth); Q.glow(p[0], p[1], T * 1.0, EMBER, al * (jaw - 0.25) * 0.9); }
        for (const s of A.spears) { const p = scr(FX, T, s); Q.glow(p[0], p[1], T * 1.0, EMBER, al * (0.22 + 0.3 * s[3])); }
        if ((M.roar || 0) > 0.05 || (M.howl || 0) > 0.05) { const p = scr(FX, T, A.head); Q.glow(p[0], p[1], T * 4.5, EMBER, 0.2 * Math.max(M.roar || 0, M.howl || 0) * al); }
        if ((M.stuck || 0) > 0.4) { const hp = scr(FX, T, [A.head[0], A.head[1], A.head[2] + 0.6 * BS]); for (let i = 0; i < 3; i++) { const a = bt * 3.2 + i * TAU / 3; Q.star(hp[0] + Math.cos(a) * T * 0.9, hp[1] + Math.sin(a) * T * 0.3, T * 0.3, 0.9, EMBER_W); } } }
      for (const s of air) { const p = scr(FX, T, s.w); Q.glow(p[0], p[1], T * 1.1, EMBER, 0.35); }
      // the loom's count over the pet while it records (a gold ring running out)
      const Lm = M.loom; if (Lm && Lm.st === 'rec') { const X = FX.sx(FX.me.x), Y = FX.sy(FX.me.y) - T * 2.1; Q.shape(442, X, Y, T * 0.55, 0, 0, T * 0.55, GOLD_HI, 1, 1 - cl(Lm.t / 3.6), 3, 1, 0.55, 1); Q.glow(X, Y, T * 0.5, GOLD_HI, 0.35 + 0.2 * Math.sin(t * 9)); }
    } finally { F.flush(c); } return true; }
  /* a wireframe: the long edges of the hull (its ridge, shoulders, flanks, keel), a few of its rings, the legs, the spears' shafts; as
     segments in the world (x, y, height) */
  function wireOf(P, lf) { const B = scaleBd(RIG().build(P), P, RIG().BS), out = [], seg = (a, b) => out.push(a[0], a[1], a[2], b[0], b[1], b[2]), R = B.rings;
    for (const j of lf ? [0, 2, 4] : [0, 1, 2, 3, 4, 5]) for (let k = 0; k < R.length - 1; k++) seg(R[k][j], R[k + 1][j]);
    for (const k of lf ? [6] : [2, 6, 9, 12]) for (let j = 0; j < 6; j++) seg(R[k][j], R[k][(j + 1) % 6]);
    for (const L of B.legs) for (let i = 0; i < 3; i++) seg(L.pts[i], L.pts[i + 1]);
    if (!lf) for (const sp of B.spears) { const ln = sp.L * KSW * ZK; const lz = KLIFT * sp.L * ZK; seg([sp.p[0], sp.p[1], sp.p[2] + lz + ln * 0.46], [sp.p[0], sp.p[1], sp.p[2] + lz - ln * 0.9]); }
    return new Float32Array(out); }

  /* ================= the fight's side ================= */
  /* a warning marked for light: the engine's own (its shape kept as geo for the strike, the same moment and damage), shape 'fn' so the
     engine paints nothing of it (and its label, the Hunt's order, kept as ord: told in beads of light). Its strike leaves light on the
     floor (the lane burning out, the cone's slash, the spear's crater). Without the GPU path it stays the engine's own */
  function mark(FX, o) { if (!gpu()) return FX.tele(o); const geo = o.shape; let s = null; const ord = o.label ? +o.label || 0 : 0; if (o.label) delete o.label; const fn = o.fn;
    s = FX.tele(Object.assign(o, { geo, ord, khy: 1, shape: 'fn', seed: Math.random() * 40, test: (x, y, rr) => { s.shape = s.geo; const r = FX.inShape(s, x, y, rr); s.shape = 'fn'; return r; },
      fn: q => { const S = st3(FX), sd = Math.random() * 40; if (geo === 'line') S.fx.push({ kind: 'lane', x: q.x, y: q.y, a: q.a, len: q.len, w: q.w, t: 0, life: 0.55, seed: sd }); else if (geo === 'cone') S.fx.push({ kind: 'cone', x: q.x, y: q.y, a: q.a, len: q.len, spread: q.spread, t: 0, life: 0.45, seed: sd }); else if (geo === 'circle') S.fx.push({ kind: 'ring', x: q.x, y: q.y, r: q.r, t: 0, life: 0.6, seed: sd }); if (fn) return fn(q); } })); return s; }
  /* the lunge's end on the floor (the silver turning it, or the angle taking it) */
  function lungeEnd(FX, x, y, kind) { if (!gpu()) return; st3(FX).fx.push({ kind: kind === 'rim' ? 'rim' : 'crash', x, y, t: 0, life: kind === 'rim' ? 0.5 : 0.65, seed: Math.random() * 40 }); }
  function update(FX, dt) { const S = st3(FX); for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.t += dt; if (f.t >= f.life) S.fx.splice(i, 1); } }
  function init(FX) { FX.mem.k3 = null; }
  /* the loading screen's jobs: the meshes, a first frame (the shader compiled, the buffers up) */
  function preload(P) { if (!P || !P.gl) return []; return [() => { KG.on(); }, () => { if (!KG.on()) return; const cv = document.createElement('canvas'); cv.width = cv.height = 16; const c = cv.getContext('2d'); try { studio(c, 8, 8, {}, { T: 3 }); } catch (e) { /* (the 2D hound) */ } cv.width = cv.height = 1; }]; }
  /* letting go when a new stage is made (DUNE3's release frees every GL buffer it knows; these are ours) */
  function release() { LAST = null; if (KG.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in KG.MESH) if (KG.MESH[k]) GLM.free(KG.MESH[k]); }
  D3.onRelease(release);
  /* and when the dungeon game closes (its destroy) after a fight with it: its buffers freed and the kept pictures given back at once */
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__skRel) { const c0 = GD.create; GD.__skRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { if (KG.used) { KG.used = false; try { release(); D3.dropPics(); } catch (e) { /* (nothing to drop) */ } } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon game) */ }
  /* a studio portrait (tests): the hound in a pose (the 2D file's demo memory, its fields over a quiet one), at the origin */
  function studio(c, x, y, over, o) { const R0 = RIG(); if (!R0 || !KG.on()) return null; o = o || {}; const T0 = o.T || 30, m = { x: 0, y: 0, hitSq: 0, flash: 0 };
    const M = Object.assign({ hd: Math.PI / 2, look: 0, crouch: 0, lunge: 0, jaw: 0, roar: 0, recoil: 0, stuck: 0, howl: 0, gait: 1.3, spdK: 0, lean: 0, bt: 1.3, menace: 0.4, slitK: 0 }, over || {});
    const P = R0.poseOf(m, M), R = rig(P, 0, 0, null, { slitK: M.slitK, menace: M.menace }), V = K.mkView(0, 0, 0, 0, { T: T0, sx: v => x + v * T0, sy: v => y + v * T0 }); LAST = R;
    return passOf(c, V, R.inst, { t: M.bt }) ? R : null; }
  function studioPiece(c, x, y, part, glow, T0) { if (!KG.on()) return false; const V = K.mkView(0, 0, 0, 0, { T: T0, sx: v => x + v * T0, sy: v => y + v * T0 }); return passOf(c, V, [{ part, R: I3(), o: [0, 0, 0], s: 1, glow, wear: 0.4 }], { t: 0 }); }
  const memMB = () => { let b = 0; if (KG.MESH) for (const k in KG.MESH) { const M = KG.MESH[k]; if (M) b += M.pos.byteLength * 2 + M.att.byteLength + M.idx.byteLength; } return +(b / 1048576).toFixed(2); };
  return { VS, UP: UPV, vs: () => (gpu() ? VS : 1), on: () => gpu(), gl: () => KG.on(), fx: () => !!fg(), mark, lungeEnd, init, update, drawBoss, drawFx, overlay, preload, release, studio, studioPiece,
    __dbg: { get gl() { return KG.on(); }, set noGL(v) { KG.NOGL = !!v; }, get MESH() { return KG.MESH; }, get last() { return LAST; }, get mem() { return { meshMB: memMB(), uploaded: KG.MESH ? Object.values(KG.MESH).filter(M => M && M.gl).length : 0, pics: D3.picN }; },
      get glStats() { const s2 = typeof GLM !== 'undefined' ? GLM.stats : {}; return Object.assign({}, s2, { ms: +KG.ms.toFixed(2), frames: KG.n, box: KG.box, meshMs: +KG.meshMs.toFixed(1), meshTris: KG.tris }); } } };
})();
