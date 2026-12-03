/* ---------- (v476 HB) YLTH-MORA in three dimensions (Rift 08, the Hollow Moon's last boss: the Heart of the Moon) ----------
   The 2D heart of 20zm-rift-fiend-moon-3.js rebuilt as a lit GPU model from its drawing, posed every frame on the fight's own frame (its
   frameOf(): the bell's axis on the sea, the rim's height, its breath (kx, kz), its roll, its slump onto the sand when spent) and in the
   fight's own camera, so it lies where its hit areas are and its fight is untouched. Materials GLM 1095..1104 (HB-MOON-MAT, 20k5uz).
   THE BELL: a vast dome of glass (1095: pearl and teal, see-through, its silver veins running down from the crown, two rings of them
   round it, a wave of light running down them with each beat) over its dark inner glass (1096, deeper toward the rim, lit teal from
   within); THE BLACK SUN inside it (1097: a dark disc with a thin bright rim, cracking gold as the moonpearls break it; its pale gold
   corona and streamers on the painter); THE RIM: a thick pearl band (1098) along its front, scalloped lappets hanging under it; THE
   EYE-PEARLS: nine pearls round the rim opening on cold eyes (1099: a slit pupil, moonstone, gold in an eclipse), blinking as the
   fight blinks them, turned to the pet; THE FRINGE: ten long tendrils trailing from under the rim into the water and seven behind it
   (1100: blue-teal skin, a silver vein, pearl nodules), swaying; its attack tendrils rearing, slamming and sweeping exactly along the
   fight's own points; the six arms rising and falling out of the sea round the island.
   Its warnings laid over the sand (HB-FX 730/731/732 in its tide colours); the moonpearls, the army leaping out of the sea and the motes on
   the painter. LEVELS: full on High; Balanced, Performance and Fewer effects the lighter. GPU buffers freed with the stage.
   (v476b HB polish) thick glass (outer pale, inner deeper, a thin-film sheen at its edge, growth lines, caustics, the sun's light scattered
   round the disc); raised silver-glass ribs (1101: nine down its front, nine faint behind, two rings); inside, four milky horseshoe
   lobes and eight canals (1102); the black sun's crack branching and its corona combed into filaments; pearls of nacre; eyes with a
   white, a fibred iris, a slit pupil and wet glints; glassy lappets; tendrils translucent, banded, each its own thickness, tips glowing.
   (v476d HB) the black sun became a living HEART (1103): a lobed, veined organ lit from within, beating a double thump on the fight's
   beat, its light running out along eight vessels (1105) into the lobes and canals and down the ribs; in the eclipse its light dies and
   it goes black inside the corona. The rim band, the eye sockets and their lids are living flesh (1104). The glow stronger (the bell,
   the ribs, the tendril roots, wider halos), thinner under Fewer effects.
   (v476e HB) the straight ribs, rings and canals gone: a wild network of glowing veins (1106) grown by a seeded random walk from the rim
   and the heart's vessels, in the skin and deeper, wrapped round the heart, the beat's pulse running out along them; the bell's straight
   growth lines now fine wandering capillaries. The rim's tentacles many, thin, of mixed lengths, drifting on travelling waves and
   trailing as it moves, and frilly oral arms under its middle: two meshes in all (tm, to) in place of seventeen. */
const YLTHMORA_GL = (() => {
  const MN = MOON3, Y = YUG3, A = AUR3, K = GB_KIT, { TAU, cl, lerp, vadd, vsub, vmul, vlen, vnrm, M3 } = K, lowFx = K.lowFx, nowMs = K.nowMs, sstep = MN.sstep;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.ylthmora ? FIEND_DEFS.ylthmora.RIG : null; } catch (e) { return null; } };
  const M_GLASS = 1095, M_INNER = 1096, M_SUN = 1097, M_PEARL = 1098, M_EYE = 1099, M_TEND = 1100;
  const GOLD = '#E8C46A', GOLD_HI = '#FFF0B8', TIDE_HI = '#7FD8E0', MOON_HI = '#E2EEFF', WHITE = '#FFFFFF', INKC = '#2E5E8C';
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null];
  const CFG = [{ q: 1, du: 72, dv: 26, tu: 22, tv: 9, rs: 16, rg: 6, hu: 56, hv: 40, vs: 10, nT: 34, tc: 18, tr: 6, nO: 4, oc: 26, orr: 10 }, { q: 0.6, du: 40, dv: 13, tu: 12, tv: 5, rs: 9, rg: 4, hu: 30, hv: 22, vs: 6, nT: 18, tc: 10, tr: 4, nO: 2, oc: 14, orr: 6 }];   // (v476e HB: nT marginal tentacles in one mesh (tc samples, tr round), nO oral arms)   // (v476b HB: denser glass, ribs and tendrils on High)
  const M_RIB = 1101, M_ORGAN = 1102, M_HEART = 1103, M_FLESH = 1104, M_VESS = 1105, M_VEIN = 1106;   // (v476d HB: the living heart, the fleshy rim, the heart's vessels)   // (v476b HB: the bell's raised ribs; its organs and canals inside)
  const G = A.model('Ylthmora', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  // the dome's height at a share s (0 rim .. 1 crown) of its half-angle: the 2D's sin^0.78 profile
  function set(L) { if (SETS[L] && G.MESH && G.MESH['bell' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), q = C.q, out = {}, BW = R0.BW, BH = R0.BH, RK = R0.RIMK;
    // the bell in its own frame (x across, y toward the viewer, z up from the rim's plane): outer glass and inner glass
    const dome = (kr, m, back) => { const B = GLM.builder(q); B.surf((u, v) => { const th = back ? Math.PI + u * Math.PI : u * TAU, ph = v * Math.PI / 2, sn = Math.sin(ph), h = Math.pow(Math.cos(ph), 0.78), fl = 1 + 0.05 * sn; return [Math.cos(th) * sn * BW * fl * 1.02 * kr, Math.sin(th) * sn * BW * RK * kr, BH * h * kr]; }, C.du, C.dv, () => m, { e: (u, v) => v, a: (u, v) => u }); return B.done(); };
    out['bell' + L] = dome(1, M_GLASS); out['inner' + L] = dome(0.97, M_INNER, true);   // (the inner glass: its far half only, seen through the front, behind the sun)
    /* (v476e HB) THE VEINS (once straight ribs and rings): a wild glowing network grown by a seeded random walk (the same every time):
       thick trunks rise from the rim and from the heart's vessels, wander, fork, thin out and spread over the dome, denser low and near
       the heart, sparse at the crown, some joining up again; some in the outer skin (veinsO, under the glass), some deeper (veinsI), and a
       web wrapped round the heart. Tubes in M_VEIN, its fraction (x 0.45) the distance from the heart (the beat's pulse runs out on it).
       The lighter level keeps the trunks and drops the finest branches */
    { let sd = 0x5EED1E; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const SH = R0.SUN_H, HC = [0, 0, SH], MAXS = L ? 620 : 1500, WMIN = L ? 0.034 : 0.015, SG = L ? 4 : 5, BO = GLM.builder(q), BI = GLM.builder(q), PTS = [];
      const dome = kr => ({ id: kr > 0.97 ? 0 : 1, pt: (u, v) => { const ph = v * Math.PI / 2, sn = Math.sin(ph), h = Math.pow(Math.cos(ph), 0.78), fl = 1 + 0.05 * sn; return [Math.cos(u) * sn * BW * fl * 1.02 * kr, Math.sin(u) * sn * BW * RK * kr, BH * h * kr]; }, mu: v => Math.PI / 2 / Math.max(0.15, Math.sin(v * Math.PI / 2)), v0: 0.03, v1: 0.995, sv: 0.03 });
      const hrt = { id: 2, pt: (u, v) => { const ph = v * Math.PI; return [Math.cos(u) * Math.sin(ph) * 2.6, Math.sin(u) * Math.sin(ph) * 1.9, SH - 0.25 + Math.cos(ph) * 2.95]; }, mu: v => Math.PI / Math.max(0.2, Math.sin(v * Math.PI)), v0: 0.05, v1: 0.93, sv: 0.038 };
      let ns = 0, nb = 0; const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mat = p => M_VEIN + 0.45 * Math.min(1, dist(p, HC) / 12);
      const tube = (B, a, b, w0, w1) => { B.tube(a, b, w0, w1, mat([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]), { seg: SG, cap0: false, cap1: false }); ns++; };
      function grow(S, B, u, v, a, w, cap) { const st = [[u, v, a, w, nb++]];
        while (st.length && ns < cap) { let [u0, v0, a0, w0, br] = st.pop(), p0 = S.pt(u0, v0);
          for (let k = 0; k < 110 && ns < cap; k++) { a0 += (rnd() - 0.5) * 0.75; const ds = S.sv * (0.75 + 0.5 * rnd()), v1 = v0 - Math.cos(a0) * ds, u1 = u0 + Math.sin(a0) * ds * S.mu(v0);
            if (v1 < S.v0 || v1 > S.v1) break; const w1 = w0 * (0.982 - 0.01 * rnd()); if (w1 < WMIN) break; const p1 = S.pt(u1, v1); tube(B, p0, p1, w0, w1);
            if (k > 5 && k % 3 === 0) { let best = null, bd = 0.4 + w1; for (const P of PTS) { if (P.s !== S.id || P.b === br) continue; const d = dist(P.p, p1); if (d < bd) { bd = d; best = P; } } if (best && rnd() < 0.6) { tube(B, p1, best.p, w1, Math.min(w1, best.w)); break; } }
            if (k % 2 === 0) PTS.push({ s: S.id, p: p1, b: br, w: w1 });
            if (w0 > WMIN * 1.7 && rnd() < (w0 > 0.06 ? 0.13 : 0.08)) { const sg = rnd() < 0.5 ? -1 : 1; st.push([u1, v1, a0 + sg * (0.45 + 0.55 * rnd()), w1 * (0.62 + 0.15 * rnd()), nb++]); a0 -= sg * 0.25; w0 = w1 * 0.9; } else w0 = w1;
            u0 = u1; v0 = v1; p0 = p1; } } }
      const OUT = dome(0.997), INN = dome(0.95), c1 = MAXS * 0.55, c2 = MAXS * 0.75;
      for (let i = 0; i < 18; i++) { const deep = i % 3 === 1; grow(deep ? INN : OUT, deep ? BI : BO, TAU * (i + 0.3 * rnd()) / 18, 0.985, (rnd() - 0.5) * 0.7, (deep ? 0.1 : 0.13) + 0.05 * rnd(), Math.min(c1, ns + c1 / 14)); }
      for (let k = 0; k < 4; k++) { const th = Math.PI / 8 + k * Math.PI / 2; for (let j = 0; j < 3; j++) grow(INN, BI, th + (rnd() - 0.5) * 0.1, 0.37, j * 2.1 + rnd(), 0.075 + 0.02 * rnd(), Math.min(c2, ns + (c2 - c1) / 10)); }
      for (let j = 0; j < 12; j++) grow(hrt, BI, TAU * j / 12 + rnd() * 0.4, 0.1 + 0.25 * rnd(), Math.PI + (rnd() - 0.5) * 1.6, 0.06 + 0.025 * rnd(), Math.min(MAXS, ns + (MAXS - c2) / 10));
      out['veinsO' + L] = BO.done(); out['veinsI' + L] = BI.done(); }
    /* (v476b HB) inside: four horseshoe lobes hanging under the sun (a jelly's gonads, milky and lit from within), eight radial canals down
       the inside of the glass to the rim; the depth squashed as the bell's own (RIMK) */
    { const B = GLM.builder(q); B.push([1, 0, 0], [0, RK, 0], [0, 0, 1], [0, 0, 0]);
      for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, cx = Math.cos(a) * BW * 0.34, cy = Math.sin(a) * BW * 0.34; B.push([Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [cx, cy, BH * 0.12]); B.tor([0, 0, 0], 0.72, 0.25, M_ORGAN, { seg: Math.round(16 * q + 4), rseg: Math.round(8 * q + 3), ph0: 0.5, ph1: TAU - 0.5 }); B.pop(); }
      B.pop();
      const at = (th, ph, kr) => { const sn = Math.sin(ph), h = Math.pow(Math.cos(ph), 0.78); return [Math.cos(th) * sn * BW * kr, Math.sin(th) * sn * BW * RK * kr, BH * h * kr]; };
      // (v476e HB: the straight canals gone: the veins grown below take their place)
      out['organ' + L] = B.done(); }
    // the rim: a pearl band round the front arc, lappets hanging under it
    { const B = GLM.builder(q), BL = GLM.builder(q), arc = ph => [Math.cos(ph) * BW * 1.07, Math.sin(ph) * BW * RK, 0];
      /* (v476d HB) a band of living flesh: swelling between the eyes, pinched where each eye sits */
      const EP = R0.EYE_PHI, bw = ph => { let d = 9; for (const e of EP) d = Math.min(d, Math.abs(ph - e)); return 0.25 + 0.13 * sstep(0.04, 0.17, d); }, NS = Math.round(40 * q);
      for (let i = 0; i < NS; i++) { const a0 = Math.PI * i / NS, a1 = Math.PI * (i + 1) / NS; B.tube(arc(a0 - 0.004), arc(a1 + 0.004), bw(a0), bw(a1), M_FLESH, { seg: 12, cap0: false, cap1: false }); }
      for (let i = 0; i < 18; i++) { const ph = Math.PI * (i + 0.5) / 18, p = [Math.cos(ph) * BW * 1.06, Math.sin(ph) * BW * RK + 0.15, -0.5]; BL.ell(p, [0.66, 0.24, 0.56], M_GLASS, { seg: 14, rings: 7 }); }
      out['rim' + L] = B.done(); out['lap' + L] = BL.done(); }   // (v476b HB: the lappets glassy, apart from the band)
    /* (v476d HB) THE HEART (once a dark disc): a lobed organ, two swollen atria over a pointed ventricle, a front lobe, the grooves
       between its chambers folded in (vA.y the fold: dark), fine wrinkles; local x across, y toward the viewer, z up, about 1 across */
    { const B = GLM.builder(q), nz = v => vnrm(v), A1 = nz([-0.5, 0.15, 0.8]), A2 = nz([0.45, 0.1, 0.85]), A3 = nz([0.1, 0.75, -0.3]), A4 = nz([-0.65, 0.3, 0.05]), A5 = nz([0.55, -0.3, -0.2]);
      const bump = (d, a, w) => { const x = d[0] - a[0], y = d[1] - a[1], z = d[2] - a[2]; return Math.exp(-(x * x + y * y + z * z) / w); };
      const shape = (u, v) => { const th = u * TAU, ph = (0.015 + 0.97 * v) * Math.PI, d = [Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)];
        const g1 = Math.exp(-Math.pow(d[0] - 0.1 + 0.2 * d[2], 2) / 0.006) * sstep(-0.3, 0.3, d[1]) * sstep(0.55, 0.1, d[2]), g2 = Math.exp(-Math.pow(d[2] - 0.36 - 0.08 * d[0], 2) / 0.005), g3 = Math.exp(-Math.pow(d[0] + 0.02, 2) / 0.004) * sstep(0.4, 0.75, d[2]);
        let r = 0.84 + 0.24 * bump(d, A1, 0.22) + 0.22 * bump(d, A2, 0.2) + 0.17 * bump(d, A3, 0.3) + 0.1 * bump(d, A4, 0.15) + 0.08 * bump(d, A5, 0.2) - 0.1 * g1 - 0.08 * g2 - 0.07 * g3 + 0.018 * Math.sin(th * 9 + ph * 5) * Math.sin(ph * 7);
        let x = d[0] * r, y = d[1] * r, z = d[2] * r; if (z < 0) { const k = 1 + 0.42 * z; x *= k; y *= k; z *= 1.22; }
        const ca = Math.cos(0.28), sa = Math.sin(0.28); return { p: [x * ca - z * sa, y, x * sa + z * ca], f: Math.min(1, g1 + g2 + g3) }; };
      B.surf((u, v) => shape(u, v).p, C.hu, C.hv, () => M_HEART, { e: (u, v) => shape(u, v).f, flip: true }); out['heart' + L] = B.done(); }
    /* (v476d HB) its vessels (the bell's frame, as the organs): four arching up from its top into the canals at the crown, four down into
       the lobes; the share along each from the heart in the material's own fraction (+0.4 x along: the pulse runs out along it) */
    { const B = GLM.builder(q), SH = R0.SUN_H, at = (th, ph, kr) => { const sn = Math.sin(ph), h = Math.pow(Math.cos(ph), 0.78); return [Math.cos(th) * sn * BW * kr, Math.sin(th) * sn * BW * RK * kr, BH * h * kr]; };
      const bez = (a, c1, b, r0, r1) => { const n = C.vs; let pv = a; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, p = [u * u * a[0] + 2 * u * t * c1[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c1[1] + t * t * b[1], u * u * a[2] + 2 * u * t * c1[2] + t * t * b[2]];
          B.tube(pv, p, lerp(r0, r1, (i - 1) / n), lerp(r0, r1, i / n), M_VESS + 0.4 * ((i - 0.5) / n), { seg: Math.round(8 * q + 2), cap0: false, cap1: false }); pv = p; } };
      for (let k = 0; k < 4; k++) { const th = Math.PI / 8 + k * Math.PI / 2, e = at(th, 0.36 * Math.PI / 2, 0.93), a = [Math.cos(th) * 1.1, Math.sin(th) * 0.5, SH + 1.4]; bez(a, [Math.cos(th) * 3.4, Math.sin(th) * 0.8, SH + 2.9], e, k % 2 ? 0.2 : 0.27, 0.08); }   // (arching out sideways into the canals)
      for (let k = 0; k < 4; k++) { const ag = Math.PI / 4 + k * Math.PI / 2, e = [Math.cos(ag) * BW * 0.34, Math.sin(ag) * BW * 0.34 * RK, BH * 0.12 + 0.2], a = [Math.cos(ag) * 1.1, Math.sin(ag) * 0.5, SH - 1.2]; bez(a, [Math.cos(ag) * 2.2, Math.sin(ag) * 0.7, SH - 2.6], e, 0.24, 0.1); }
      out['vess' + L] = B.done(); }
    /* (v476d HB) fleshy lids: a soft rim round each eye's opening (axis x: placed along the gaze) */
    { const B = GLM.builder(q); B.torX([0, 0, 0], 0.62, 0.17, M_FLESH + 0.1, { seg: Math.round(14 * q + 4), rseg: Math.round(4 * q + 3) }); out['lid' + L] = Y.copies(B.done(), 9); }
    { const B = GLM.builder(q); B.sph([0, 0, 0], 1, M_FLESH + 0.2, Math.round(16 * q + 4)) /* v476d HB: a fleshy socket */; out['pearl' + L] = Y.copies(B.done(), 16); }
    { const B = GLM.builder(q); B.sph([0, 0, 0], 1, M_EYE, Math.round(20 * q + 14));   /* (v476b HB: rounder: a smooth iris edge) */ out['eye' + L] = Y.copies(Y.dirAtt(B.done()), 9); }
    /* (v476e HB) the tentacles: many in one mesh (a block of columns each: its root's centre, its rings, its tip's centre, so the
       blocks join only by degenerate strips), rewritten every frame; the frilly oral arms likewise (material +0.2) */
    const tset = (N, cols, rings, m) => { const blk = cols + 2, M = Y.mkGrid(N * blk - 1, rings, (i, j) => [j / rings, Math.min(1, Math.max(0, (i % blk - 1) / (cols - 1))), m], m); M.blk = blk; M.cols = cols; M.nT = N; return M; };
    out['tm' + L] = tset(C.nT, C.tc, C.tr, M_TEND); out['to' + L] = tset(C.nO, C.oc, C.orr, M_TEND + 0.2);
    // tendrils: grids rewritten every frame (10 fringe, 7 behind, up to 10 attack tendrils, 6 arms)
    for (let k = 0; k < 33; k++) out['t' + k + L] = Y.mkGrid(C.tu, C.tv, (i, j) => [j / C.tv, i / C.tu], M_TEND);
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* (v476e HB) write tentacle k of a multi-tentacle mesh along the points P (Catmull-Rom), radius rad(u, th), flattened by flat */
  const WP = new Float32Array(3 * 64), WF = new Float32Array(6 * 64);
  function tWrite(M, k, P, rad, flat) { const cols = M.cols, rings = M.nvv, n1 = M.nu + 1, PP = M.pos, b0 = k * M.blk, m = P.length - 1;
    for (let i = 0; i < cols; i++) { const f = i / (cols - 1) * m, q = Math.min(m - 1, Math.floor(f)), t = f - q, p0 = P[Math.max(0, q - 1)], p1 = P[q], p2 = P[q + 1], p3 = P[Math.min(m, q + 2)], t2 = t * t, t3 = t2 * t;
      for (let a = 0; a < 3; a++) WP[i * 3 + a] = 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3); }
    let nx = 1, ny = 0, nz = 0;
    for (let i = 0; i < cols; i++) { const a = Math.max(0, i - 1) * 3, b = Math.min(cols - 1, i + 1) * 3; let tx = WP[b] - WP[a], ty = WP[b + 1] - WP[a + 1], tz = WP[b + 2] - WP[a + 2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      const dn = nx * tx + ny * ty + nz * tz; nx -= tx * dn; ny -= ty * dn; nz -= tz * dn; let nl = Math.hypot(nx, ny, nz); if (nl < 1e-5) { nx = -ty; ny = tx; nz = 0; nl = Math.hypot(nx, ny) || 1; } nx /= nl; ny /= nl; nz /= nl;
      WF[i * 6] = nx; WF[i * 6 + 1] = ny; WF[i * 6 + 2] = nz; WF[i * 6 + 3] = ty * nz - tz * ny; WF[i * 6 + 4] = tz * nx - tx * nz; WF[i * 6 + 5] = tx * ny - ty * nx; }
    for (let j = 0; j <= rings; j++) { const th = j / rings * TAU, c = Math.cos(th), sn = Math.sin(th) * (flat || 1);
      for (let i = 0; i < cols; i++) { const r = rad(i / (cols - 1), th), o = (j * n1 + b0 + 1 + i) * 3; for (let a = 0; a < 3; a++) PP[o + a] = WP[i * 3 + a] + (WF[i * 6 + a] * c + WF[i * 6 + 3 + a] * sn) * r; }
      const o0 = (j * n1 + b0) * 3, o1 = (j * n1 + b0 + cols + 1) * 3; for (let a = 0; a < 3; a++) { PP[o0 + a] = WP[a]; PP[o1 + a] = WP[(cols - 1) * 3 + a]; } } }
  const hs = k => { const x = Math.sin(k * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
  /* ---------- posing ---------- */
  function pose(FX, m, M, o) { const R0 = RIG(), L = MN.lod(), S0 = set(L), C0 = S0.C, ME = G.MESH, F = R0.frameOf(FX), ox = m.x, oy = m.y, rel = p => [p[0] - ox, p[1] - oy, p[2]], items = [], halo = [], bt = M.bt || 0, fl2 = o.flash ? 1 : 0, dead = o.dead || 0;
    const P = M.P || { sag: 0, wake: 1, sink: 0 }, beat = M.beat || 0, dk = M.dark || 0, sunK = M.sunK == null ? 1 : M.sunK, vis = sstep(0.55, 0.95, P.wake || 0) * (1 - (P.sink || 0)), BW = R0.BW, RK = R0.RIMK;
    const cr = Math.cos(F.roll), sr = Math.sin(F.roll), Rb = M3([cr, 0, sr], [0, 1, 0], [-sr, 0, cr]), base = rel([F.bx, F.by, F.rz]), wave = 1 - (M.beatT || 0) / 2.1;
    /* (v476d HB) the heartbeat: a double thump (contract, a second smaller one, then it swells again) on the fight's own beat (M.beatT
       restarting); its light (hl) pulses on each thump and runs out along the vessels (sb, seconds since the beat) into the canals and the
       ribs. In the eclipse its light dies (dk). M.hbS (tests): the seconds since the beat, held */
    const hb = M.mtHb || (M.mtHb = { pT: M.beatT || 0, t0: bt - 1 }); if ((M.beatT || 0) > hb.pT + 0.05) hb.t0 = bt; hb.pT = M.beatT || 0;
    const sb = M.hbS != null ? M.hbS : Math.max(0, bt - hb.t0), thump = Math.exp(-Math.pow((sb - 0.07) / 0.06, 2)) + 0.7 * Math.exp(-Math.pow((sb - 0.3) / 0.06, 2)), hl = (0.9 + 1.2 * thump + 0.35 * Math.exp(-sb * 2.2)) * (1 - dk * 0.92);
    const hk = 1 - 0.075 * Math.min(1, thump) + 0.03 * sstep(0.45, 1.4, sb), glw = (0.75 + 0.5 * Math.min(1, thump)) * (1 - dk * 0.7), rw = (sb - 0.55) / 1.1;
    items.push({ mesh: ME['inner' + L], R: Rb, o: base, sc: [F.kx, 1, F.kz], glow: (0.4 + 0.3 * beat) * (1 - dk * 0.7), wear: dk, fx: dead, glow2: fl2, al: 0.92, outline: false, kind: R0.SUN_H });
    items.push({ mesh: ME['organ' + L], R: Rb, o: base, sc: [F.kx, 1, F.kz], glow: (0.6 + 0.8 * Math.exp(-Math.pow((sb - 0.5) / 0.25, 2))) * (1 - dk * 0.6), wear: dk, spill: sb, fx: dead, glow2: fl2, al: 0.62 * vis + 0.2, outline: false });   // (v476b HB: its organs and canals, seen through the glass) (v476d: the heart's pulse reaching them)
    items.push({ mesh: ME['vess' + L], R: Rb, o: base, sc: [F.kx, 1, F.kz], glow: hl, wear: dk, spill: sb, fx: dead, glow2: fl2, outline: false });
    // the heart (v476d HB: once the black sun's disc; black again in the eclipse)
    const sp = R0.bellPt(F, 0, R0.SUN_H * (1 - F.sag * 0.25), 0), sR = R0.SUN_R * (1 + dk * 0.12) * (1 - F.sag * 0.1);
    if (sunK > 0.02) { const s0 = sR * 0.98 * hk; items.push({ mesh: ME['heart' + L], o: rel(sp), sc: [s0, s0 * 0.72, s0 * (1 + 0.03 * Math.min(1, thump))], glow: hl, spill: Math.min(3, M.cracks || 0), wear: dk, fx: dead, al: sunK, outline: false, glow2: fl2 }); }
    items.push({ mesh: ME['veinsI' + L], R: Rb, o: base, sc: [F.kx, 1, F.kz], glow: glw, spill: sb, wear: dk, kind: 1, fx: dead, glow2: fl2, al: 0.85 * (1 - (P.sink || 0) * 0.5), outline: false });   // (v476e HB: the veins, deep and round the heart)
    items.push({ mesh: ME['veinsO' + L], R: Rb, o: base, sc: [F.kx, 1, F.kz], glow: glw, spill: sb, wear: dk, kind: 0, fx: dead, glow2: fl2, al: 1 - (P.sink || 0) * 0.5, outline: false });   // (v476e HB: the veins in the skin, under the glass)   // (v476b HB: drawn before the glass: the far ones seen through it, the near ones over it)
    items.push({ mesh: ME['bell' + L], R: Rb, o: base, sc: [F.kx, 1, F.kz], glow: glw, spill: rw, wear: dk, fx: dead, glow2: fl2, al: 0.8 * (1 - (P.sink || 0) * 0.5), outline: false, kind: R0.SUN_H * (1 - F.sag * 0.25) });
    items.push({ mesh: ME['lap' + L], R: Rb, o: base, sc: [F.kx, 1, 1], glow: glw, spill: rw, wear: dk, fx: dead, glow2: fl2, al: 0.9, outline: false, kind: R0.SUN_H });
    items.push({ mesh: ME['rim' + L], R: Rb, o: base, sc: [F.kx, 1, 1], glow: glw, wear: dk, fx: dead, glow2: fl2 });
    // the eye-pearls
    { const PE = ME['pearl' + L], EY = ME['eye' + L], LD = ME['lid' + L], look = M.look || [0, 0.4]; let np = 0;
      R0.EYE_PHI.forEach((a, i) => { const e = M.eyes ? M.eyes[i] : { b: 0.5 }, p = rel(R0.eyeAt(F, i)), r = 0.72; K.place(PE, np++, K.I3(), p, [r * 1.08, r * 0.96, r * 0.96]);
        const gz = vnrm([look[0] * 0.6 + Math.cos(a) * 0.3, 1, -look[1] * 0.4 + 0.75])   /* (v476b HB: lifted toward the viewer's eye above, as the 2D's face it) */, Rg = Y.along(gz, [0, 0, 1]), op = 1 - (e.b == null ? 0.5 : e.b);
        if (op > 0.03) K.place(EY, i, Rg, vadd(p, vmul(gz, 0.3)), [r * 0.86, r * 0.86, r * 0.86 * Math.max(0.06, op)]); else K.hide(EY, i);
        K.place(LD, i, Rg, vadd(p, vmul(gz, 0.62)), [r, r, r * Math.max(0.12, op)]);   // (v476d HB: its fleshy lids, closing with it)   // (v476b HB: the eye set further out of its pearl: a full round eye, as the 2D's)
        if (dk > 0.05 && op > 0.3) halo.push([0, p, 1.6, GOLD_HI, 0.75 * dk * op]); });
      for (let k = np; k < 16; k++) K.hide(PE, k); K.commit(PE); K.commit(EY); K.commit(LD);
      items.push({ mesh: PE, glow: glw, wear: dk, fx: dead, glow2: fl2 }, { mesh: LD, glow: glw, wear: dk, fx: dead, glow2: fl2 }, { mesh: EY, kind: dk > 0.3 ? 1 : 0, glow: 0.6 + dk * 0.8, fx: dead, outline: false }); }
    // the fringe and the tendrils behind (swept tubes along the 2D's own points)
    let nt = 0; const tube = (pts, rad, al, nod) => { const Mg = ME['t' + nt + L]; nt++; Y.sweep(Mg, pts, u => rad(u)); items.push({ mesh: Mg, al, wear: nod || 0.3, fx: dead, glow2: fl2, glow: 0.3 }); };
    /* (v476e HB) the tentacles, as a real jellyfish's: many round the rim (front and back), long trailing ones and short fine ones between,
       thin and tapering, each drifting and curling on its own travelling wave and trailing behind as the bell moves; the frilly oral
       arms hanging from under its middle. Their light (the beat's pulse) in the material (uSpill the seconds since the beat) */
    { const TM = ME['tm' + L], TO = ME['to' + L], tr = M.mtTr || (M.mtTr = { bx: F.bx, t: bt, v: 0 }), dtt = bt - tr.t; if (dtt > 0 && dtt < 0.25) tr.v += ((F.bx - tr.bx) / dtt - tr.v) * Math.min(1, dtt * 3); tr.bx = F.bx; tr.t = bt;
      const tv = Math.max(-4, Math.min(4, tr.v)), lo = L === 1, wf = (0.7 + 0.3 * Math.sin(bt * 0.9)), sink = P.sink || 0;
      if (vis > 0.02) { for (let k = 0; k < TM.nT; k++) { const a = TAU * (k + 0.35 * hs(k)) / TM.nT + 0.05, h1 = hs(k + 7), h2 = hs(k + 19), kind = k % 3 === 0 ? 0 : k % 3 === 1 ? 1 : 2;   // (0 long, 1 mid, 2 short and fine)
          const root = R0.bellPt(F, Math.cos(a) * BW * (1.0 + 0.03 * h1), -0.4, Math.sin(a) * BW * RK * 1.0), tipZ = (kind === 0 ? -2.2 - 0.4 * h2 : kind === 1 ? 0.4 + 1.2 * h2 : 2.0 + 1.0 * h2) * (lo ? 0.8 : 1) + (lo ? 0.6 : 0), Ln = Math.max(1.2, root[2] - tipZ);
          const ph = h1 * TAU, fq = 0.7 + 0.5 * h2, out2 = [Math.cos(a), Math.sin(a) * 0.4], pts = [];
          for (let i = 0; i <= 9; i++) { const sv = i / 9, w1 = Math.sin(bt * fq * 1.6 - sv * 5.5 + ph), w2 = Math.cos(bt * fq * 1.1 - sv * 4.2 + ph * 1.7), amp = (0.35 + 0.55 * Math.pow(sv, 1.2)) * (kind === 2 ? 0.6 : 1) * sv, curl = Math.pow(sv, 3) * 0.6 * Math.sin(sv * 8 + ph + bt * 0.7);
            pts.push(rel([root[0] + out2[0] * sv * (0.5 + 0.6 * h2) + w1 * amp + curl - tv * 0.5 * sv * sv, root[1] + out2[1] * sv * 0.6 + w2 * amp * 0.6, root[2] - sv * Ln + Math.abs(curl) * 0.3])); }
          const r0 = kind === 0 ? 0.17 + 0.05 * h2 : kind === 1 ? 0.12 : 0.075; tWrite(TM, k, pts, u => r0 * (1 - 0.88 * Math.pow(u, 0.8)) * (1 + 0.05 * Math.sin(u * 40 + ph)));   // (nematocyst rings swelling along it)
        }
        for (let k = 0; k < TO.nT; k++) { const a = Math.PI / 4 + k * TAU / TO.nT + 0.3, root = R0.bellPt(F, Math.cos(a) * BW * 0.12, 0.8, Math.sin(a) * BW * RK * 0.12), Ln = root[2] + 1.6 + 0.8 * hs(k + 3), ph = hs(k + 11) * TAU, pts = [];
          for (let i = 0; i <= 9; i++) { const sv = i / 9, w1 = Math.sin(bt * 0.9 - sv * 4 + ph) * (0.25 + 0.6 * sv) * sv, w2 = Math.cos(bt * 0.7 - sv * 3.3 + ph) * 0.4 * sv;
            pts.push(rel([root[0] + Math.cos(a) * sv * 1.6 + w1 - tv * 0.4 * sv * sv, root[1] + Math.sin(a) * sv * 0.6 + w2, root[2] - sv * Ln])); }
          tWrite(TO, k, pts, (u, th) => 0.66 * (1 - 0.82 * Math.pow(u, 1.3)) * (1 + 0.5 * Math.sin(th * 7 + u * 30 + bt * 1.5 + ph) * (0.4 + 0.6 * u) * Math.pow(Math.abs(Math.cos(th)), 0.6)), 0.4); }   // (a flat ribbon, its edges ruffled into frills that ripple)
        Y.gridNormals(TM, true); Y.gridNormals(TO, true);
        items.push({ mesh: TO, al: 0.72 * vis * (1 - sink), wear: 0.3, spill: sb, kind: dk, fx: dead, glow2: fl2, glow: glw, outline: false }, { mesh: TM, al: vis * (1 - sink), wear: 0.3, spill: sb, kind: dk, fx: dead, glow2: fl2, glow: glw, outline: false }); } }
    // the attack tendrils
    if (!m.dead || (P.sink || 0) < 0.99) for (const tn of M.tend || []) { if (!tn.pts || nt >= 27) continue; const w0 = (tn.w || 1) * 0.5; tube(tn.pts.map(rel), u => w0 * (1 - u * 0.75), 1, 0.8); }
    // the black sun's corona, the aura, the veins' pulse (on the painter)
    const sq = rel(sp); halo.push([0, rel(R0.bellPt(F, 0, R0.BH * 0.45, 0)), BW * 1.7, TIDE_HI, 0.2 * (1 - dk * 0.6) * (1 - (P.sink || 0))]);
    /* (v476 HB-fix: the corona as rings round the disc, never a glow over it: the black sun stays black, as the 2D's; stronger in the eclipse) */
    const cor = sunK * (0.75 + beat * 0.25 + (M.flare || 0) * 0.3) * (0.12 + 0.88 * dk) /* v476d HB: the corona the eclipse's; the heart's own light else */; halo.push([1, sq, sR * 1.3, GOLD, 0.16 * cor * (1 + dk * 0.9), sR * 0.5], [1, sq, sR * 1.12, GOLD_HI, (0.75 + 0.4 * dk) * cor, sR * 0.07]);
    { const hg = sunK * hl * (1 - dk) * (lowFx() ? 0.7 : 1); if (hg > 0.01) halo.push([0, sq, sR * 2.6, TIDE_HI, 0.26 * hg], [0, sq, sR * 1.3, '#BFFFF4', 0.22 * hg]); }   // (v476d HB: the heart's glow)   // (v476b HB: a thin bright rim, a faint wider halo)
    for (let k = 0; k < 8; k++) { const a = bt * 0.12 + k * TAU / 8, rr = sR * (1.25 + 0.12 * Math.sin(bt * 1.3 + k * 2)); halo.push([0, [sq[0] + Math.cos(a) * rr, sq[1], sq[2] + Math.sin(a) * rr], sR * 0.75, k % 2 ? GOLD_HI : GOLD, 0.12 * cor * dk]); }   // (v476b HB: softer: the corona's filaments drawn in draw())
    for (let i = 0; i < 7; i++) { const ph = Math.PI * (0.12 + 0.76 * i / 6); halo.push([0, rel(R0.bellPt(F, Math.cos(ph) * BW * 0.92, 0.9, Math.sin(ph) * BW * RK * 0.8)), 2.6, TIDE_HI, 0.16 * (1 - dk * 0.7) * (0.8 + 0.2 * beat)]); }
    /* (v476c HB) its faint bioluminescence on the painter: soft teal light along the front of the rim, breathing with it (frameOf's beat);
       fewer and fainter under Fewer effects; never a wash */
    /* (v476d HB) stronger: wider halos along the rim and the tendrils' roots, swelling with each heartbeat; thinner under Fewer effects */
    { const lo = lowFx(), N = lo ? 6 : 13, br = (0.75 + 0.25 * Math.sin(bt * 0.9)) * (0.8 + 0.45 * Math.exp(-Math.pow((sb - 0.75) / 0.35, 2))), a0 = (lo ? 0.11 : 0.17) * br * (1 - dk * 0.6) * vis;
      if (a0 > 0.004) { for (let i = 0; i < N; i++) { const ph = Math.PI * (0.04 + 0.92 * i / (N - 1)); halo.push([0, rel(R0.bellPt(F, Math.cos(ph) * BW * 1.04, 0.15, Math.sin(ph) * BW * RK)), lo ? 2.4 : 3.2, TIDE_HI, a0]); }
        if (!lo) for (const Fr of R0.FRINGE) halo.push([0, rel(R0.bellPt(F, Math.cos(Fr.phi) * BW * 1.0, -0.9, Math.sin(Fr.phi) * BW * RK)), 1.5, '#9FFFF0', a0 * 0.9]);
        halo.push([0, rel(R0.bellPt(F, 0, R0.BH * 0.5, 0)), BW * 1.25, TIDE_HI, a0 * 0.55]); } }
    INFO.lod = L; return { items, halo, F, sq, sR, dk, vis, cor: sunK > 0.05 ? cor : 0, bt }; }
  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem; if (!M || !M.P) return false; let R;
    try { const t0 = nowMs(); R = pose(FX, m, M, { flash: m.flash > 0, dead: m.dead ? 0.3 : 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Ylthmora: pose', e); return false; }
    const F = A.fg(), P = M.P, hidden = P.wake < 0.995 || P.sink > 0.005, R0 = RIG(), C = FX.C;
    let ok = false; try { ok = MN.draw(c, X, Y0, T, R.items, { light: 'heart', t: M.bt || t, flash: m.flash > 0 ? 1 : 0, clip: hidden ? -0.2 : -2.5, occ: [[R.sq[0], R.sq[1], R.sq[2], R.sR * 0.9]] }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Ylthmora: draw', e); }
    if (!ok) return false;
    if (F) { const Q = F.begin(c, null), sx = p => X + p[0] * T, sy = p => Y0 + (p[1] - p[2]) * T; try { for (const h of R.halo) { if (h[0] === 1) Q.ring(sx(h[1]), sy(h[1]), h[2] * T, h[3], h[4], h[5] * T); else Q.glow(sx(h[1]), sy(h[1]), h[2] * T, h[3], h[4]); }
        /* (v476b HB) the corona's filaments: fine streamers combed out from the black sun's rim, each its own length, wavering and turning
           slowly (gold and white-gold; longer and brighter in the eclipse) */
        if (R.cor > 0) { const cx = sx(R.sq), cy = sy(R.sq), Rp = R.sR * T, N = MN.lod() ? 18 : 40, bt2 = R.bt;
          for (let k = 0; k < N; k++) { const h = (Math.sin(k * 12.9898) * 43758.5453) % 1, hh = Math.abs(h), a = k * TAU / N + 0.09 * Math.sin(bt2 * 0.4 + k * 2.3) + bt2 * 0.025, ln = (0.16 + 0.5 * hh) * (0.75 + 0.25 * Math.sin(bt2 * 0.9 + k * 1.7)) * (1 + R.dk * 0.6), ca = Math.cos(a), sa = Math.sin(a), r0 = Rp * 1.12, r1 = Rp * (1.12 + ln);
            Q.rbeam(cx + ca * r0, cy + sa * r0, cx + ca * r1, cy + sa * r1, T * (0.035 + 0.05 * hh), k % 3 ? GOLD_HI : GOLD, (0.55 + 0.35 * R.dk) * R.cor, 1, 0); } }
        if ((M.cracks || 0) > 0 && (M.sunK == null ? 1 : M.sunK) > 0.05) Q.glow(sx(R.sq), sy(R.sq), R.sR * T * 1.2, GOLD_HI, 0.25 * Math.min(3, M.cracks));
        if (M.wt) { const q = R.sq; for (let k = 0; k < 18; k++) { const u = ((M.bt || t) * 0.35 + k / 18) % 1, a = k * 2.4 + u * 5, rr = R.sR * (3.6 - u * 2.6); Q.glow(sx(q) + Math.cos(a) * rr * T, sy(q) + Math.sin(a) * rr * T * 0.8, T * 0.3, k % 3 ? MOON_HI : GOLD_HI, Math.sin(u * Math.PI) * 0.8); } } } finally { F.flush(c); } }
    void R0; void C; return true; }
  // an arm rising and falling out of the sea (the arena's prop 'arm'): the 2D's own curve, swept in 3D
  const ARMI = { calls: 0, tris: 0, W: 0, H: 0, ms: 0 };
  function drawArm(c, FX, p, X, Y0, T, t, pts2) { if (!gpu() || !pts2) return false; const L = MN.lod(); set(L); const Mg = G.MESH['t' + (27 + (p.i % 6)) + L]; Y.sweep(Mg, pts2, u => 0.36 - u * 0.3);
    try { return MN.draw(c, X, Y0, T, [{ mesh: Mg, wear: 0.8, glow: 0.3, al: pts2.al == null ? 1 : pts2.al }], { light: 'heart', t, clip: -0.3 }, G, ARMI); } catch (e) { G.fail(); return false; } }

  /* ---------- the sand: its marks (laid over, in its tide colours) ---------- */
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.P || !m) return false; const F = A.fg(); if (!F || !G.on()) { M.ylGL = false; return false; } M.ylGL = true; const Q = F.begin(c, null), sx = FX.sx, sy = FX.sy;
    try { for (const s of FX.S.tele) { if (s.done || !s.ink) continue; const u = cl(s.age / s.t) * 0.999;
        if (s.kind === 'circle') { const R = s.r * T * 1.12; Q.quad(730, sx(s.x), sy(s.y), R, 0, 0, R, INKC, 1, u, s.seed || 2.1, 24); }
        else if (s.kind === 'lane') { const ca = Math.cos(s.a), sa = Math.sin(s.a), hl = s.len / 2 * T, hw = s.w / 2 * T * 1.15; Q.quad(731, sx(s.x + ca * s.len / 2), sy(s.y + sa * s.len / 2), ca * hl, sa * hl, -sa * hw, ca * hw, INKC, 1, u, 1.7, s.len / s.w); }
        else if (s.kind === 'cone') { const R = s.len * T * 1.03, ca = Math.cos(s.a), sa = Math.sin(s.a); Q.quad(732, sx(s.x), sy(s.y), ca * R, sa * R, -sa * R, ca * R, INKC, 1, u, 2.9, s.spread); } } } finally { F.flush(c); }
    return true; }
  /* ---------- over everything: the moonpearls, the army out of the sea, the motes, the eclipse's eyes ---------- */
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.P || !gpu()) { if (M) M.ylAir = false; return false; } const F = A.fg(); if (!F) return false; const sx = FX.sx, sy = FX.sy, me = FX.me, P3 = (x, y, z) => [sx(x), sy(y) - z * T], R0 = RIG();
    const Q = F.begin(c, null);
    try {
      for (const s of M.surges) { const u = cl(s.t / s.dur), x = lerp(s.x0, s.x1, u), y = lerp(s.y0, s.y1, u), z = Math.sin(u * Math.PI) * s.h, p = P3(x, y, z), col = s.type === 'tideling' ? TIDE_HI : '#8A80C8'; for (let k = 1; k <= 3; k++) { const u2 = Math.max(0, u - k * 0.08), q = P3(lerp(s.x0, s.x1, u2), lerp(s.y0, s.y1, u2), Math.sin(u2 * Math.PI) * s.h); Q.glow(q[0], q[1], T * 0.4 * (1 - k * 0.2), '#C8ECF4', 0.4); } Q.glow(p[0], p[1], T * 0.9, col, 0.55); Q.glow(p[0], p[1], T * 0.35, WHITE, 0.6); }
      for (const d of M.falls) { const u = cl(d.t / d.dur), p = P3(d.x, d.y, d.z0 * (1 - u)); Q.glow(p[0], p[1], T * 0.9, GOLD_HI, 0.8); Q.star(p[0], p[1], T * 0.3, 0.9, WHITE); }
      if (M.wt) for (const p of M.wt.pearls) { if (p.st === 'in') continue; let q;
        if (p.st === 'fall') { const u = cl(p.t / p.dur); if (u <= 0) continue; q = P3(lerp(p.x0, p.x, u), lerp(p.y0, p.y, u), lerp(p.z0, 0.6, u) + Math.sin(u * Math.PI) * 5); }
        else if (p.st === 'lie') q = P3(p.x, p.y, 0.6 + Math.sin(t * 3 + p.i) * 0.15); else if (p.st === 'held') q = P3(me.x, me.y, 2.3 + Math.sin(t * 5) * 0.1);
        else { const u = sstep(0, 1, cl(p.t / 0.6)); q = P3(lerp(p.x0, p.x1, u), lerp(p.y0, p.y1, u), lerp(p.z0, p.z1, u) + Math.sin(u * Math.PI) * 3); }
        const r = T * 0.52, pu = 0.5 + 0.5 * Math.sin(t * 4 + p.i); Q.glow(q[0], q[1], r * 3.4, MOON_HI, 0.45 + 0.25 * pu); Q.glow(q[0], q[1], r * 1.8, GOLD_HI, 0.35); Q.glow(q[0], q[1], r * 0.9, WHITE, 0.85); Q.star(q[0] - r * 0.3, q[1] - r * 0.35, r * 0.5, 0.9, WHITE); }
      const wk = FX.S.weak.heart; if (wk && !wk.dead) { const S = R0.heartAt(FX), p = P3(S[0], S[1], S[2]), pu = 0.5 + 0.5 * Math.sin(t * 7); Q.ring(p[0], p[1], T * (R0.SUN_R + 0.5 + pu * 0.3), GOLD_HI, 0.55 + 0.4 * pu, T * 0.16); }
      if (M.ecl && M.ecl.T) { const left = cl(1 - M.ecl.t / M.ecl.T), R = T * 0.42; Q.quad(653, sx(me.x), sy(me.y) - T * 3.25, R, 0, 0, R, GOLD_HI, 0.95, left, 0); }   // (the eclipse's time: a draining ring over its counter, never a number)
    } finally { F.flush(c); }
    M.ylAir = true; return true; }
  function init(FX) { if (!gpu()) return; }
  function preload(P) { if (!P || !P.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO, { arms: ARMI });
  return { G, gpu, draw, drawArm, drawFx, overlay, init, preload, info, get kit() { return A; } };
})();
