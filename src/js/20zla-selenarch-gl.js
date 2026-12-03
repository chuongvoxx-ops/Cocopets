/* ---------- (v476 HB) THE SELENARCH in three dimensions (Rift 08, the Hollow Moon's second boss: the Balance Hall) ----------
   The 2D engine of 20zl-rift-fiend-moon-2.js rebuilt as a sculpted, lit GPU model from its drawing: a colossal balance of silver and
   moonstone, posed every frame on the fight's own skeleton (its pose(): the hub at its height, the pitch of its sag, the beam tilted on
   its pivot, the pans swinging on their chains, the three armillary rings turning about their axes) and seen through the fight's own
   view of it (its oblique camera, MOON3's pass told { py, pd }), so every part lies exactly where the 2D drew it and its hit areas and
   fight are untouched. Materials GLM 1080..1089 (HB-MOON-MAT, 20k5uz).
   THE KEEL: a faceted moonstone crystal point (1080) under a silver collar (1081) with a gold rim (1082); THE COLUMN: tapering silver
   banded with moonstone. THE HUB: a thick silver housing ringed in gold with eight moonstone studs; THE LENS (1083): a pale moonstone
   eye whose indigo iris and pupil turn to the pet, the pupil snapping narrow, wider when bared; THE IRIS (1084): moonstone blades with
   spiral seams closing over it (its aperture the fight's own), opening wide when it jams. THE DIAL: a gold arc of ticks on two struts,
   a gold crescent crowning it, the gold pointer square to the beam. THE BEAM: silver, thickest at its pivot, a gold inlay down it,
   gold knobs and crescent hooks at its ends. THE PANS: silver bowls with thick gold rims, moonstone runes round them, a crystal pendant
   under each, hung on three silver chains (1086) from the hooks; the moonstone weights they hold. THE RINGS (1085): three moonstone
   bands with a gold seam, runes cut along them running round as they turn, one in three lit.
   Its moves: the pans in flight (the same pans, in the world's view, chains reaching back to the hooks), the inversion's rocks (moon
   boulders), the counterweights falling, waiting, carried and rising (moonstone weights), the spilled brood's motes; its warnings laid
   over the plates (HB-FX: 730 the circles, 735 the shock rings, 737 the ring sweep with its safe gap, 738 the grinding edge).
   LEVELS: full on High; Balanced, Performance and Fewer effects the lighter. GPU buffers freed with the stage (AUR3's release).
   (v476b HB polish) the rings true flat armillary bands of polished silver: constellations engraved on their faces (one cell in three
   lit), rivets, gold inlay lines, degree ticks; gold hinge clamps where two rings pass; silver polished and brushed, gold warm with
   darker recesses; the lens a deep crystal (its iris below the dome, shifting with the view; forty blades; a glint); gold filigree
   and sleeves on the beam; chains of real links; the pans' rims engraved and glyphs under them; the crystal cut in facets. */
const SELENARCH_GL = (() => {
  const MN = MOON3, Y = YUG3, A = AUR3, K = GB_KIT, { TAU, cl, lerp, vadd, vsub, vmul, vlen, vnrm, vcross, M3, mv } = K, lowFx = K.lowFx, nowMs = K.nowMs, sstep = MN.sstep;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.selenarch ? FIEND_DEFS.selenarch.RIG : null; } catch (e) { return null; } };
  const M_XTL = 1080, M_SIL = 1081, M_GLD = 1082, M_LENS = 1083, M_BLADE = 1084, M_RING = 1085, M_CHAIN = 1086;
  const GOLD = '#E2B84E', GOLD_HI = '#FFE7A0', MS_HI = '#E2EEFF', DANGER = '#8E6CF0', SAFE = '#46D8B0', WHITE = '#FFFFFF';
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null];
  const CFG = [{ q: 1, rs: 96, rr: 12, seg: 36, links: 22, lseg: 10, lrs: 5 }, { q: 0.6, rs: 48, rr: 7, seg: 20, links: 12, lseg: 6, lrs: 4 }];   // (v476b HB: denser on High; real chain links)
  const G = A.model('Selenarch', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  const lathe = (B, prof, m, seg, edge) => B.lathe(prof, m, { seg, edge });
  function set(L) { if (SETS[L] && G.MESH && G.MESH['hub' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), q = C.q, out = {};
    // the keel, the collar and the column (lathe about z: B frame x->z)
    { const B = GLM.builder(q); B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0], [0, 0.2, 0]);
      lathe(B, [[-4.05, 0], [-3.62, 0.36], [-3.3, 0.66], [-2.92, 0.95], [-2.76, 1.0], [-2.74, 0]], M_XTL, 6);
      B.pop(); B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0], [0, 0, 0]);
      lathe(B, [[-3.0, 0], [-3.0, 1.2], [-2.98, 1.32], [-2.92, 1.35], [-2.76, 1.35], [-2.72, 1.3], [-2.72, 0]], M_SIL, C.seg);
      lathe(B, [[-2.72, 0.52], [-2.3, 0.5], [-2.27, 0.56, M_XTL], [-2.2, 0.56, M_XTL], [-2.17, 0.49], [-1.66, 0.46], [-1.63, 0.52, M_XTL], [-1.56, 0.52, M_XTL], [-1.53, 0.45], [-1.06, 0.42], [-1.03, 0.47, M_XTL], [-0.96, 0.47, M_XTL], [-0.93, 0.41], [-0.7, 0.38], [-0.68, 0]], M_SIL, C.seg);
      B.pop(); B.at([0, 0, -2.72]); B.tor([0, 0, 0], 1.12, 0.05, M_GLD, { seg: C.seg, rseg: 6 }); B.pop(); out['keel' + L] = B.done(); }
    // the hub: the housing (lathe about y), its gold ring and studs; the dial on its struts, its crescent crown
    { const B = GLM.builder(q), RO = 1.36, RI = 0.96; B.push([0, 1, 0], [1, 0, 0], [0, 0, -1], [0, 0, 0]);
      lathe(B, [[-0.05, 0], [-0.05, RO * 0.98], [0.02, RO], [0.3, RO], [0.34, RO - 0.04], [0.35, RI + 0.05], [0.31, RI], [0.2, RI * 0.98], [0.2, 0]], M_SIL, C.seg + 8);
      B.pop(); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0.345, 0]); B.tor([0, 0, 0], (RO + RI) / 2 + 0.03, 0.045, M_GLD, { seg: C.seg + 8, rseg: 6 }); B.pop();
      for (let j = 0; j < 8; j++) { const a = j / 8 * TAU + 0.2; B.sph([Math.cos(a) * (RO + RI) / 2, 0.36, Math.sin(a) * (RO + RI) / 2], 0.075, M_XTL, 8); }
      const DR = 1.95, d0 = Math.PI / 2 - 0.5, d1 = Math.PI / 2 + 0.5, arc = j => { const a = lerp(d0, d1, j); return [Math.cos(a) * DR, -0.45, Math.sin(a) * DR]; };
      for (let j = 0; j < 16; j++) B.tube(arc(j / 16), arc((j + 1) / 16), 0.1, 0.1, M_GLD, { seg: 8 });
      for (const a of [d0, d1]) B.tube([Math.cos(a) * 0.9, -0.45, Math.sin(a) * 0.9], [Math.cos(a) * DR, -0.45, Math.sin(a) * DR], 0.08, 0.08, M_SIL, { seg: 6 });
      for (let j = 0; j <= 8; j++) { const a = lerp(d0, d1, j / 8), l = j % 4 ? 0.36 : 0.5; B.tube([Math.cos(a) * (DR - 0.12), -0.4, Math.sin(a) * (DR - 0.12)], [Math.cos(a) * (DR - l), -0.4, Math.sin(a) * (DR - l)], j === 4 ? 0.04 : 0.025, 0.02, M_GLD, { seg: 5 }); }
      // the crescent crown
      { const pts = [], N = 16; for (let i = 0; i <= N; i++) { const a = -2.4 + 4.8 * i / N; pts.push([Math.cos(a) * 0.62, Math.sin(a) * 0.62]); } for (let i = N; i >= 0; i--) { const a = -1.9 + 3.8 * i / N; pts.push([Math.cos(a) * 0.5 + 0.3, Math.sin(a) * 0.5 - 0.0]); }
        B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, -0.45, DR + 0.6]); B.push([Math.cos(-0.5), Math.sin(-0.5), 0], [-Math.sin(-0.5), Math.cos(-0.5), 0], [0, 0, 1], [0, 0, 0]);
        for (let i = 0; i < N; i++) B.prism([pts[i], pts[i + 1], pts[2 * N + 1 - i - 1], pts[2 * N + 1 - i]], -0.07, 0.07, M_GLD, { b: 0.02 }); B.pop(); B.pop(); }
      out['hub' + L] = B.done(); }
    // the lens: a dome bulging toward the viewer (its own +x the gaze); the blades: a disc in front of it
    { const B = GLM.builder(q); B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0, 0, 0]); B.ell([0, 0, 0], [0.96, 0.96, 0.34], M_LENS, { seg: C.seg + 4, rings: 10, th1: Math.PI / 2 }); B.pop(); out['lens' + L] = B.done(); }
    { const B = GLM.builder(q); B.push([0, 1, 0], [1, 0, 0], [0, 0, -1], [0, 0, 0]); lathe(B, [[0, 0], [0, 0.99], [-0.02, 1.0], [-0.02, 0]], M_BLADE, C.seg + 8); B.pop(); out['blade' + L] = B.done(); }
    // the pointer: a gold needle (x 0..1 along it)
    { const B = GLM.builder(q); B.tube([0.25, 0, 0], [0.92, 0, 0], 0.07, 0.05, M_GLD, { seg: 6 }); B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0.95, 0, 0]); B.prism([[0, -0.13], [0.12, 0], [0, 0.22], [-0.12, 0]], -0.05, 0.05, M_XTL, { b: 0.02 }); B.pop(); out['needle' + L] = B.done(); }
    // the beam (x along it -L..L, z its height), thickest at the pivot; knobs and crescent hooks at its ends; the gold inlay
    { const B = GLM.builder(q), Lb = R0.L, n = 10; for (let j = 0; j < n; j++) { const u0 = lerp(-Lb, Lb, j / n), u1 = lerp(-Lb, Lb, (j + 1) / n), h = u => 0.25 + 0.17 * Math.pow(1 - Math.abs(u) / Lb, 2); B.push([1, 0, 0], [0, 0.62, 0], [0, 0, 1], [0, 0, 0]); B.tube([u0, 0, 0], [u1, 0, 0], h(u0), h(u1), M_SIL + 0.4, { seg: C.seg > 30 ? 16 : 10, up: [0, 1, 0] }); B.pop(); }
      for (const f of [-0.74, -0.42, 0.42, 0.74]) { const u = f * Lb, h = v => 0.25 + 0.17 * Math.pow(1 - Math.abs(v) / Lb, 2); B.push([1, 0, 0], [0, 0.62, 0], [0, 0, 1], [0, 0, 0]); B.tube([u - 0.09, 0, 0], [u + 0.09, 0, 0], h(u) * 1.16, h(u) * 1.16, M_GLD, { seg: 14, up: [0, 1, 0] }); B.pop(); }   // (v476b HB: gold sleeves along it)
      B.box([0, 0.2, 0], [Lb * 0.93, 0.02, 0.05], 0.01, M_GLD);
      for (const sd of [-1, 1]) { B.sph([sd * Lb, 0, 0], 0.36, M_GLD, 12); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [sd * Lb, 0, -0.3]); B.tor([0, 0, 0], 0.16, 0.05, M_GLD, { seg: 12, rseg: 5, ph0: -0.2, ph1: Math.PI + 0.2 }); B.pop(); }
      out['beam' + L] = B.done(); }
    // a pan (z 0 its rim): the bowl, its gold rim, the pendant
    { const B = GLM.builder(q), PR = R0.PAN_R; B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0], [0, 0, 0]);
      lathe(B, [[-0.8, 0], [-0.74, PR * 0.36], [-0.56, PR * 0.72], [-0.3, PR * 0.93], [0, PR], [0.02, PR * 0.96, M_SIL + 0.3], [-0.26, PR * 0.88, M_SIL + 0.3], [-0.5, PR * 0.66, M_SIL + 0.3], [-0.66, PR * 0.32, M_SIL + 0.3], [-0.7, 0, M_SIL + 0.3]], M_SIL, C.seg);   // (v476b HB: .3 its inside, engraved)
      lathe(B, [[-1.24, 0], [-1.0, 0.12], [-0.82, 0.16], [-0.78, 0]], M_XTL, 6); B.pop();
      B.tor([0, 0, 0], PR, 0.13, M_GLD + 0.4, { seg: C.seg + 4, rseg: 8 }); out['pan' + L] = B.done(); }   // (v476b HB: .4 the rim engraved)
    // a moonstone weight (z 0 its foot), its gold ring handle
    { const B = GLM.builder(q); B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0], [0, 0, 0]); lathe(B, [[0, 0], [0, 0.42], [0.06, 0.44], [0.5, 0.33], [0.54, 0.3], [0.56, 0]], M_XTL, 8); B.pop();
      B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0.56]); B.tor([0, 0, 0], 0.16, 0.035, M_GLD, { seg: 12, rseg: 5, ph0: 0, ph1: Math.PI }); B.pop(); out['weight' + L] = B.done(); }
    // a chain: a unit run along x (its links in its material; its length in uSpill)
    /* (v476b HB) real links: oval rings along x 0..1 (the run's length scales x only: each link's length a share of it, its width and
       wire absolute), every other one turned a quarter about the run, so they interlock and catch the light */
    { const B = GLM.builder(q), N = C.links, hx = 0.5 / N * 1.45, hy = 0.075; for (let i = 0; i < N; i++) { const a = i % 2 ? Math.PI / 2 : 0, c = Math.cos(a), s = Math.sin(a);
        B.push([hx, 0, 0], [0, hy * c, hy * s], [0, -hy * s * 0.3, hy * c * 0.3], [(i + 0.5) / N, 0, 0]); B.tor([0, 0, 0], 1, 0.3, M_CHAIN + 0.3, { seg: C.lseg, rseg: C.lrs }); B.pop(); }
      out['chain' + L] = B.done(); }
    /* (v476b HB) a hinge where two rings pass each other: a gold clamp along x 0..1 (scaled to the span), a collar at each end, a rivet head */
    { const B = GLM.builder(q); B.tube([0, 0, 0], [1, 0, 0], 0.14, 0.14, M_GLD, { seg: 10 }); for (const x0 of [0, 0.82]) B.tube([x0, 0, 0], [x0 + 0.18, 0, 0], 0.2, 0.2, M_GLD + 0.2, { seg: 12 });
      for (const x0 of [-0.04, 1.04]) B.ell([x0, 0, 0], [0.09, 0.1, 0.1], M_SIL, { seg: 10, rings: 5 }); out['hinge' + L] = B.done(); }
    // the rings: a torus of radius 1 (scaled), its band flattened
    for (let k = 0; k < 3; k++) { const B = GLM.builder(1), Rr = R0.RINGS[k]; B.tor([0, 0, 0], Rr.r, Rr.w, M_RING, { seg: C.rs, rseg: C.rr }); const M = B.done();
      /* (v476b HB) a true armillary band: its section flattened into a broad flat face (1.35 x across, 0.45 x thick), the normals
         with it; vA.z across the band -1 inner edge .. 1 outer (for its engraving) */
      for (let i = 0; i < M.nv; i++) { const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2], rr = Math.hypot(x, y) || 1e-6, dr = rr - Rr.r, nr = rr + dr * 0.35 - rr, f = (rr + nr) / rr;
        M.pos[i * 3] = x * f; M.pos[i * 3 + 1] = y * f; M.pos[i * 3 + 2] = z * 0.45;
        const nx = M.nrm[i * 3], ny = M.nrm[i * 3 + 1], nz = M.nrm[i * 3 + 2], nrad = (nx * x + ny * y) / rr, ux = x / rr, uy = y / rr, tx = nx - nrad * ux, ty = ny - nrad * uy, nr2 = nrad / 1.35, nz2 = nz / 0.45, nl = Math.hypot(tx, ty, nr2, nz2) || 1;
        M.nrm[i * 3] = (tx + nr2 * ux) / nl; M.nrm[i * 3 + 1] = (ty + nr2 * uy) / nl; M.nrm[i * 3 + 2] = nz2 / nl;
        M.att[i * 3 + 1] = (Math.atan2(y, x) / TAU + 1) % 1; M.att[i * 3 + 2] = Math.max(-1, Math.min(1, dr / Rr.w)); }
      out['ring' + k + L] = M; }
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* ---------- posing: the engine's frame (the hub at the origin; x east, y south, z up; pitched by its sag; scale S) ---------- */
  const mm3 = Y.mm3;
  function pose(FX, m, M, o) { const R0 = RIG(), L = MN.lod(), S0 = set(L), ME = G.MESH, p = R0.pose(FX, m, M), S = p.S, Rp = M3([1, 0, 0], [0, Math.cos(p.pit), -Math.sin(p.pit)], [0, Math.sin(p.pit), Math.cos(p.pit)]), items = [], halo = [], bt = p.bt, fl2 = o.flash ? 1 : 0, dead = o.dead || 0;
    const P = q => vmul(mv(Rp, q), S), put = (mesh, Rl, ol, sc, x) => items.push(Object.assign({ mesh, R: mm3(Rp, Rl || K.I3()), o: P(ol || [0, 0, 0]), sc: sc ? vmul(sc, S) : [S, S, S], glow2: fl2, fx: dead }, x || {}));
    const bare = 1 - (M.shut == null ? 1 : M.shut), menace = M.menace || 0;
    // the rings behind and before (one mesh each: the pass's depth sorts them)
    for (let k = 0; k < 3; k++) { let al = 1, sk = 1; if (k === 2 && M.ringOut > 0) { al = cl(1 - M.ringOut * 1.6); sk = lerp(1, 0.5, M.ringOut); } if (al < 0.02) continue; const B = R0.ringBasis(p, k, M), n = vcross(B.u, B.v);
      put(ME['ring' + k + L], M3(B.u, B.v, n), [0, 0, 0], [sk, sk, sk], { al, spill: ((M.spin[k] % TAU) + TAU) % TAU, glow: 0.4 + 0.5 * menace + 0.3 * (M.roar || 0), wear: k / 3 }); }
    /* (v476b HB) the hinges: where two rings pass each other (their planes' common line), a gold clamp across both */
    for (const [ka, kb] of [[0, 1], [1, 2]]) { if (kb === 2 && M.ringOut > 0) continue; const A0 = R0.ringBasis(p, ka, M), B0 = R0.ringBasis(p, kb, M); let d = vcross(vcross(A0.u, A0.v), vcross(B0.u, B0.v)); const dl = vlen(d); if (dl < 0.05) continue; d = vmul(d, 1 / dl);
      const ra = R0.RINGS[ka], rb = R0.RINGS[kb], x0 = ra.r - ra.w * 0.6, x1 = rb.r + rb.w * 0.6; for (const sg of [-1, 1]) { const dd = vmul(d, sg); put(ME['hinge' + L], Y.along(dd), vmul(dd, x0), [x1 - x0, 1, 1], { wear: 0.4, glow: 0.2 }); } }
    put(ME['keel' + L], null, [0, 0, 0], null, { glow: 0.3 + 0.4 * bare + 0.2 * menace, wear: 0.2 });
    put(ME['hub' + L], null, [0, 0, 0], null, { glow: 0.3 + 0.5 * bare, wear: 0.4 });
    // the lens: its gaze to the pet (the fight's look), a jitter when stunned; the blades' aperture the fight's
    const look = M.look || [0, 0.6], stun = m.stunT > 0, jit = stun ? [Math.sin(bt * 9) * 0.25, Math.cos(bt * 7) * 0.2] : [0, 0], gz = vnrm([(look[0] + jit[0]) * 0.34, 1, -(look[1] * 0.8 - 0.1 + jit[1]) * 0.34]);
    put(ME['lens' + L], Y.along(gz, [0, 0, 1]), [0, 0.32, 0], null, { glow: 0.4 + bare * 1.2 + menace * 0.2, spill: cl(0.42 - (M.iris || 0) * 0.16 + bare * 0.12 - menace * 0.06), kind: stun ? 1 : 0, outline: false, wear: 0.5 });
    const ap = 1 - 0.6 * (M.shut == null ? 1 : M.shut); if (ap < 0.99) put(ME['blade' + L], null, [0, 0.355, 0], [0.97, 1, 0.97], { spill: ap, glow: bare * 0.6, outline: false, wear: (bt * 0.016) % 1 });
    // the pointer, square to the beam
    put(ME['needle' + L], M3([p.sa, 0, p.ca], [0, 1, 0], vcross([p.sa, 0, p.ca], [0, 1, 0])), [0, -0.38, 0], [1.95, 1, 1], { wear: 0.6 });
    // the beam on its pivot
    const Rb = M3([p.ca, 0, -p.sa], [0, 1, 0], [p.sa, 0, p.ca]); put(ME['beam' + L], Rb, [0, R0.BEAM_DY, 0], null, { glow: 0.3 + menace * 0.3, wear: 0.7 });
    for (let j = 1; j < 10; j++) { if (j === 5) continue; const u = lerp(-R0.L * 0.85, R0.L * 0.85, j / 10), q = R0.beamPt(p, u, 0), a = 0.55 + 0.45 * Math.sin(bt * 2.2 - j * 0.8); halo.push([0, P([q[0], q[1] + 0.25, q[2]]), 0.36 * S, MS_HI, 0.42 * a]); }
    // the pans on their chains (those off their hooks are in the air: drawFx)
    [-1, 1].forEach((sd, i) => { if (M.panFx[i]) return; const pl = R0.panLocal(M, p, sd), hk = R0.beamPt(p, sd * R0.L, -0.2); put(ME['pan' + L], null, pl, null, { glow: 0.35 + 0.3 * Math.sin(bt * 2 + i), wear: 0.3 + i * 0.2 });
      chains(put, ME, L, hk, pl, R0.PAN_R);
      for (let j = 0; j < (M.panW[i] || 0); j++) put(ME['weight' + L], null, [pl[0] + (j - ((M.panW[i] || 0) - 1) / 2) * 0.7, pl[1], pl[2] - 0.32], [0.9, 0.9, 0.9], { glow: 0.5, wear: 0.5 }); });
    // the lens's light
    const lc = P([0, 0.4, 0]); halo.push([0, lc, (1.8 + bare * 1.6) * S, MS_HI, 0.14 + bare * 0.45 + menace * 0.08]); if (bare > 0.5) halo.push([0, lc, 0.9 * S, WHITE, (bare - 0.5) * 0.9]);
    halo.push([0, P([0, -0.45, 2.55]), 1.1 * S, GOLD_HI, 0.3 + 0.15 * Math.sin(bt * 1.7)]);
    INFO.lod = L; return { items, halo, p, S }; }
  // three chains from a hook to a pan's rim
  function chains(put, ME, L, hk, pl, PR) { for (const th of [Math.PI * 7 / 6, Math.PI * 11 / 6, Math.PI / 2]) { const ft = [pl[0] + Math.cos(th) * PR * 0.9, pl[1] + Math.sin(th) * PR * 0.9, pl[2] + 0.04], d = vsub(ft, hk), l = vlen(d) || 1e-3; put(ME['chain' + L], Y.along(d), hk, [l, 1, 1], { spill: l, wear: 0.5, outline: false }); } }
  /* the engine's own view (the 2D's oblique: screen y = y SINE - z COSE about the hub) */
  let CAM = null; const cam = () => CAM || (CAM = (() => { const R0 = RIG(); return { py: [0, R0.SINE, -R0.COSE], pd: [0, R0.COSE, R0.SINE] }; })());
  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem; if (!M || !M.spin) return false; let R;
    try { const t0 = nowMs(); R = pose(FX, m, M, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Selenarch: pose', e); return false; }
    const p = R.p, HX = X + (p.hx - m.x) * T, HY = Y0 + (p.hy - p.hz - m.y) * T, F = A.fg();
    // its shadow on the plates and the pale light it throws there
    { const g0 = [X + (p.hx - m.x) * T, Y0 + (p.hy - m.y) * T], k = 1 / (1 + p.z0 * 0.15); FX.K.shade(c, g0[0], g0[1], T * 3.2 * k, T * 1.3 * k, 0.45, '#0A0A22'); }
    let ok = false; try { ok = MN.draw(c, HX, HY, T, R.items, { light: 'hall', t: M.bt || t, flash: m.flash > 0 ? 1 : 0, cam: cam() }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Selenarch: draw', e); }
    if (!ok) return false;
    if (F) { const Q = F.begin(c, null), cm = cam(), sx = q => HX + q[0] * T, sy = q => HY + (q[1] * cm.py[1] + q[2] * cm.py[2]) * T;
      try { for (const h of R.halo) Q.glow(sx(h[1]), sy(h[1]), h[2] * T, h[3], h[4]); if (m.stunT > 0) { for (let i = 0; i < 3; i++) { const a = (M.bt || t) * 3 + i * TAU / 3, q = R.p; Q.glow(HX + Math.cos(a) * T * 1.2 * q.S, HY - T * 0.2 + Math.sin(a) * T * 0.4 * q.S, T * 0.28, WHITE, 0.7); } } } finally { F.flush(c); } }
    return true; }

  /* ---------- in the air: the pans in flight, the rocks, the weights, the brood's motes (the world's view) ---------- */
  const AINFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0 };
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.spin) return false; if (!gpu()) { M.slAir = false; return false; } const R0 = RIG(), L = MN.lod(); set(L); const ME = G.MESH, C = FX.C, sx = FX.sx, sy = FX.sy, list = [], ox = C.x, oy = C.y, F = A.fg();
    const BM = typeof MOONTITAN_GL !== 'undefined' && MOONTITAN_GL.GB && MOONTITAN_GL.GB.on() ? MOONTITAN_GL.GB.MESH.b : null; let p = null; try { p = R0.pose(FX, m, M); } catch (e) { return false; }
    const hookW = sd => { const h = R0.beamPt(p, sd * R0.L, -0.2), g = p.g(h[0], h[1], h[2]); return [g[0] - ox, p.hy - oy, p.hy - g[1]]; };   // (a world point seen where the hook is)
    const shadows = [];
    M.panFx.forEach((Fp, i) => { if (!Fp) return; const w = R0.panFxPos(FX, m, M, Fp), sd = i ? 1 : -1, o = [w[0] - ox, w[1] - oy, w[2]], s = p.S;
      list.push({ mesh: ME['pan' + L], o, sc: [s, s, s], glow: Fp.st === 'swing' ? 0.9 : 0.4, wear: 0.3 + i * 0.2 }); const hk = hookW(sd);
      for (const th of [Math.PI * 7 / 6, Math.PI * 11 / 6, Math.PI / 2]) { const ft = [o[0] + Math.cos(th) * R0.PAN_R * 0.9 * s, o[1] + Math.sin(th) * R0.PAN_R * 0.9 * s, o[2] + 0.04], d = vsub(ft, hk), l = vlen(d) || 1e-3; list.push({ mesh: ME['chain' + L], R: Y.along(d), o: hk, sc: [l, s, s], spill: l / s, outline: false, wear: 0.5 }); }
      for (let j = 0; j < (M.panW[i] || 0); j++) list.push({ mesh: ME['weight' + L], o: [o[0] + (j - ((M.panW[i] || 0) - 1) / 2) * 0.7 * s, o[1], o[2] - 0.32 * s], sc: [0.9 * s, 0.9 * s, 0.9 * s], glow: 0.5 });
      shadows.push([w[0], w[1], R0.PAN_R * 1.2, w[2]]); });
    if (BM) { for (const r of M.rocks) { if (r.t < 0) continue; const u = r.t / r.dur, z = 9.5 * (u * u * (3 - 2 * u)) * (r.up ? 1 : 0) + 0.1 + r.s * 0.9, a = Math.min(1, (1 - u) / 0.25, r.t / 0.2), rot = t * (1 + (r.seed % 1)) + r.seed;
        list.push({ mesh: BM, R: Y.mm3(Y.rotZ(rot), K.rotAxis([1, 0.3, 0.2], rot * 0.7)), o: [r.x - ox, r.y - oy, z], sc: [r.s * 1.2, r.s * 1.2, r.s * 1.1], al: a, wear: (r.seed % 7) / 7 }); shadows.push([r.x, r.y, r.s * 1.4, z]); }
      for (const s of FX.S.tele) { if (!s.rock || s.done) continue; const u = s.age / s.t; if (u < 0.55) continue; const k = (u - 0.55) / 0.45, z = 10 * (1 - k * k) + s.rock.s * 1.2;
        list.push({ mesh: BM, R: Y.mm3(Y.rotZ(t * 3 + s.rock.seed), K.rotAxis([0.4, 1, 0.2], t * 2 + s.rock.seed)), o: [s.x - ox, s.y - oy, z], sc: [s.rock.s * 1.7, s.rock.s * 1.7, s.rock.s * 1.5], wear: (s.rock.seed % 7) / 7 }); } }
    for (const w of M.weights) { let x, y, z; if (w.st === 'fall') { const u = cl(w.t / w.fly); x = lerp(w.x0, w.x, u); y = lerp(w.y0, w.y, u); z = lerp(w.z0, 0.3, u) + Math.sin(Math.PI * u) * 2.5; }
      else if (w.st === 'rise') { const sd = w.plate ? 1 : -1, q = p.g(...R0.panLocal(M, p, sd)), u = w.t / 0.75; x = lerp(w.x, q[0], u); y = lerp(w.y, p.hy, u); z = lerp(0.2, p.hy - q[1], u) + Math.sin(Math.PI * u) * 0.8; }
      else if (w.st === 'carried' && !FX.me.dead) { x = FX.me.x; y = FX.me.y; z = 2.0 + Math.sin(t * 3) * 0.08; }
      else if (w.st === 'ground') { x = w.x; y = w.y; z = 0.05; } else continue;
      list.push({ mesh: ME['weight' + L], R: Y.rotZ(t * 0.6 + (w.seed || 0)), o: [x - ox, y - oy, z], sc: [1.1, 1.1, 1.1], glow: 0.6 + 0.3 * Math.sin(t * 5), wear: 0.5 }); if (w.st !== 'carried') shadows.push([x, y, 0.6, z]); }
    for (const q of shadows) FX.K.shade(c, sx(q[0]), sy(q[1]), T * q[2] / (1 + q[3] * 0.2), T * q[2] * 0.4 / (1 + q[3] * 0.2), 0.35, '#0A0A22');
    if (list.length) { try { MN.draw(c, sx(ox), sy(oy), T, list, { light: 'hall', t: M.bt || t }, G, AINFO); } catch (e) { G.fail(); } }
    if (F) { const Q = F.begin(c, null); try {
        for (const s of M.spill) { if (s.t < 0 || s.t > s.fly) continue; const u = s.t / s.fly, x = lerp(s.x0, s.x, u), y = lerp(s.y0, s.y, u), z = lerp(s.z0, 0.4, u) + Math.sin(Math.PI * u) * 2, X = sx(x), Yy = sy(y) - z * T, col = s.type === 'craterwisp' ? MS_HI : '#E8E4EE'; Q.glow(X, Yy, T * 1.1, col, 0.6); Q.glow(X, Yy, T * 0.38, WHITE, 0.8); Q.star(X, Yy, T * 0.3, 0.9, WHITE); }
        for (const w of M.weights) if (w.st === 'rise') { const sd = w.plate ? 1 : -1, q = p.g(...R0.panLocal(M, p, sd)), u = w.t / 0.75; Q.rbeam(sx(w.x), sy(w.y), sx(q[0]), sy(q[1]), T * 0.7, GOLD_HI, 0.5 * (1 - u * 0.5), 1, 0.4); }
        for (const s of FX.S.tele) { if (!s.rock || s.done) continue; const u = s.age / s.t; if (u < 0.55) continue; const k = (u - 0.55) / 0.45, z = 10 * (1 - k * k); Q.rbeam(sx(s.x), sy(s.y) - z * T, sx(s.x), sy(s.y) - (z + 2.4) * T, T * 0.4, MS_HI, 0.35, 1, 0); }
      } finally { F.flush(c); } }
    M.slAir = true; return true; }

  /* ---------- on the plates: its marked warnings, the shock rings, the ring sweep, the grinding edge (laid over) ---------- */
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m, C = FX.C; if (!M || !M.spin || !m) return false; const F = A.fg(); if (!F || !G.on()) { M.slGL = false; return false; }
    M.slGL = true; const R0 = RIG(), Q = F.begin(c, null), sx = FX.sx, sy = FX.sy;
    try {
      for (const r of M.rubble) { const a = Math.min(1, (3.2 - r.t) / 1.0) * 0.42, R = r.r * T * 1.1; if (a > 0.01) Q.quad(736, sx(r.x), sy(r.y), R, 0, 0, R, '#8E96BC', a, 0.35, (r.seed % 9) * 1.3, 0); }
      for (const s of FX.S.tele) { if (!s.aur || s.geo !== 'circle') continue; const u = cl(s.age / s.t) * 0.999 + (s.done ? 1 : 0), R = s.r * T * 1.14, gold = s.dmg === 0; Q.quad(730, sx(s.x), sy(s.y), R, 0, 0, R, gold ? GOLD : DANGER, 1, u, s.seed || 1, gold ? 24 : 14); }
      for (const z of FX.S.hz) { if (z.kind !== 'shock' || z.r0 == null) continue; const u = z.age / z.life, a = Math.min(1, z.age / 0.12) * (1 - u), rm = (z.r0 + z.r1) / 2 * (1 + u * 0.08), hw = (z.r1 - z.r0) / 2, Rq = rm + hw * 2.2; Q.quad(735, sx(z.x), sy(z.y), Rq * T, 0, 0, Rq * T, DANGER, a, rm / Rq + 10 * Math.round(Math.min(0.99, hw / Rq) * 100), 2.1, 1); }
      const W = M.sw, S = W && W.cur; if (S) { const u = cl(S.t / S.warn), Rmax = 18 * T; Q.quad(737, sx(S.cx), sy(S.cy), Rmax, 0, 0, Rmax, DANGER, 1, S.rolled ? 1 + cl(S.r / 18) : u * 0.999, S.g + 10 * Math.round(S.gw * 100), S.w / 2 / 18); }
      const Tl = M.tl; if (Tl) { const live = !Tl.calm, u = live ? 1 : cl(Tl.t / Tl.warn) * 0.7, s = Tl.s, y0 = C.y + R0.CHORD + 0.5, y1 = C.y + Math.sqrt(R0.ARENA * R0.ARENA - R0.EDGE * R0.EDGE), xm = C.x + s * (R0.EDGE + R0.ARENA) / 2, hw = (R0.ARENA - R0.EDGE) / 2 + 0.6, hl = (y1 - y0) / 2;
        Q.quad(738, sx(xm), sy((y0 + y1) / 2), s * hw * T, 0, 0, hl * T, DANGER, 1, u + (live ? 1 : 0), 1.3, (R0.ARENA) / hw); }
    } finally { F.flush(c); }
    return true; }
  function init(FX) { if (!gpu()) return; A.wrapFX(FX); }
  function preload(P) { if (!P || !P.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO, { air: AINFO });
  return { G, gpu, draw, drawFx, overlay, init, preload, info, get kit() { return A; } };
})();
