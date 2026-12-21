/* ---------- v478 BE: the Basilica of the Veiled Eye's rift pieces, trial pieces and its boss arenas' standing pieces (20zt3's BAS_PROPS) ----------
   The rift's own machinery (20zt2) through its hooks (BAS.gl.*; each returns false when it cannot draw, and the 2D draws as before):
     the eye pylons: a painted black monolith (stepped foot, calcite and ochre bands, three spikes) with a live eye in its socket: painted
       calcite lids parting over a wet red iris (five steps of opening), the pupil looking where the pylon looks, its light the GPU's;
       a blind pylon is the rift's dead pylon prop.
     the gaze cones (every source: pylons, scarabs, minis, bosses' eyes) on the GPU (BE-FX 751, laid over): a feathered veil of red eye-
       light, brightest at the eye, ripples scanning outward, its true edges lit; each screen's shadow cut out of it exactly (the shader
       tests the screen's segment; a cone crossed by several screens is drawn in angular slices, each with the screen nearest the eye),
       a pale line round each shadow so the safe ground reads; the previews (752) as two faint pulsing edges. Gameplay geometry
       (BAS.inCone / gazeSeen / shadowOf) is untouched: the light shows exactly what those test.
     the shadows drawn alone (Thessarym's reliquary: BAS.drawShadow): a soft dark wash and pale edges of light.
     the screens: a painted calcite sheet (ochre band, panel lines, a carved closed eye, its black handle and ochre grip) laid along its
       rail with the 2D's own shear (so a north-south sheet still shows its face), its thickness, its soft shadow; the rails a groove
       in the stone, the stops' marks as light.
     the great sealed eye (the sanctuary's north wall, the Procession's arch): a painted basalt brow with calcite wedge lids, the eye
       itself painted at five openings, its red light the GPU's.
     Eshra's three pillars: painted square calcite pillars (plinth, drums, capital, ochre band, an eye stone) in four states of cracking
       (the cracks glow red), their fall a heap of painted blocks.
   The trials (20zt, BAS_STAGES) through hooks at the top of their pieces' drawing: the bone doors and the arch (a basalt slab framed in
   calcite, sinking; its eyelid locks painted eyes sealing one by one), the alcove gates (three basalt bars sinking), the latches (a
   basalt post, a carved eye plate, an ochre lever, closed or thrown), the basins (painted rims block by block; the sunk floor with its
   carved eye, purified pale; the lure and carry marks as rings of light, no dashes), the pens (a basalt stall, bars sinking), the
   rising energy, the eye stones lying and carried (painted, open, glowing), the Pilgrimage's marks (where the screen must stand: a
   ghost of the sheet in light; the stair: a ring of light), the Procession's hold (a thread of light with beads running to the gate).
   The arenas (FIEND_DEFS[id].drawProp wrapped at run time; the boss files untouched): the Ossuary's and the Reliquary's ring of props
   (the land's painted props), the Sanctuary's six banners (painted pole and sheet, the sheet crumbling as the 2D's) and eight petrified
   plants (painted, their colour coming back as they bloom).
   Without the painter or the GPU (or window.__BASP = 0) every hook hands back to the old art. */
(() => {
  const A = typeof BAS_PROPS !== 'undefined' ? BAS_PROPS : null; if (!A || typeof BAS === 'undefined') return;
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined', DEF = A.DEF, X2 = A.kitx, XK = () => window.YUG_PROPS.kitx, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const on = () => !(HAS_W && (window.__BASP === 0 || window.__BELP === 0)) && HAS_W && window.BELPROPS && window.BELPROPS.kit && window.YUG_PROPS;
  const live = () => !!(on() && A.gpuOK());
  const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  const CAL_HI = '#F0EBDB', OCH_HI = '#C4B38C', RED = '#BF675D', RED_HI = '#E08A7E', GAZE = '#F2483E', LAV = '#C9C5EC';
  const STATS = { cones: 0, slices: 0, previews: 0, shadows: 0, pylons: 0, screens: 0, rails: 0, eyes: 0, pillars: 0, trial: 0, arena: 0, fallback: 0 };
  const LOF = X => (X && X.F && A.BIO_L[X.F.biome]) || (A.L && A.L.L) || 'clo';
  const P = (c, n, v, x, y, T, o) => A.piece(c, n, v, x, y, T, o);
  const ql = A.ql, qo = A.qo;
  // the GPU now: queued into the rift's pass when inside it (one flush), else a small pass of its own (a boss's overlay)
  // (outside the pass a piece's glows join the rift's over-layer pass (one pass a frame, not one a piece); a floor mark that must lie under what
  //  is drawn next (a boss's gaze from its overlay) is laid at once: now = true)
  const QW = q => ({ quad: (...a) => q('quad', ...a), glow: (...a) => q('glow', ...a), beam: (...a) => q('beam', ...a), ring: (...a) => q('ring', ...a) });
  const gq = (c, f, now) => { if (A.L) { if (A.inPass) { f(QW(ql)); return true; } if (!now) { f(QW(qo)); return true; } }
    try { const F = window.NIDHOGG_MOVES.FGFX; if (!F.usable()) return false; const Q = F.begin(c, null); try { f(Q); } finally { F.flush(c); } return true; } catch (e) { return false; } };   // (try/finally: a begun pass is always flushed)

  /* ======================= the pieces' pictures ======================= */
  const calcM = X2.calcM, basM = X2.basM, ochM = X2.ochM, navyM = X2.navyM;
  // an eye's almond (w across, -1..1 dx, dy): the lids parted by open over a wet red iris; o.pupil false leaves the pupil out (drawn live)
  function eyeMat(K, dx, dy, sd, open, pupil) { const M = K.M, o = clamp(open, 0, 1), lid = o * (1 - dx * dx) * 0.86;
    if (o > 0.02 && Math.abs(dy) < lid) { const r = Math.hypot(dx * 1.15, dy * 1.3), an = Math.atan2(dy, dx), fib = 0.72 + 0.28 * Math.sin(an * 27 + K.vn(dx * 7 + sd, dy * 7) * 5);
      if (r < 0.74) { M.r = 0.66 * fib; M.g = 0.13 * fib; M.b = 0.11 * fib; if (r > 0.58) { const k = ss(0.58, 0.74, r); M.r *= 1 - 0.65 * k; M.g *= 1 - 0.6 * k; M.b *= 1 - 0.5 * k; } if (r < 0.25) { M.r *= 1.15; M.g *= 1.4; M.b *= 1.2; } X2.glowAdd(M, X2.E_RED, 0.14 * (1 - r)); }
      else { M.r = 0.82; M.g = 0.74; M.b = 0.68; const vein = Math.abs(K.vn(dx * 9 + sd, dy * 9) - 0.5) < 0.03; if (vein) { M.r = 0.7; M.g = 0.3; M.b = 0.28; } }
      if (pupil !== false && Math.abs(dx) < 0.1 * (1 - dy * dy * 0.6) && r < 0.7) { M.r = 0.02; M.g = 0.015; M.b = 0.02; }
      M.rg = 0.04; M.cc = 1; M.mt = 0; const shd = ss(lid * 0.55, lid, Math.abs(dy)); M.ao *= 1 - 0.55 * shd; return; }
    X2.eyeM(dx, dy, sd, 1, 0); if (o > 0.02) { const M2 = K.M, rimL = Math.abs(Math.abs(dy) - lid); if (rimL < 0.08) { M2.r = lerp(M2.r, 0.7, 0.35); M2.g = lerp(M2.g, 0.42, 0.35); M2.b = lerp(M2.b, 0.38, 0.35); M2.cc = 0.6; M2.rg = 0.2; } } }
  // a crack's distance: a jagged line from the pillar's foot up its face (k its share grown)
  const crackD = (u, z, k, sd, H) => { let d = 9; const pts = [[-0.3, 0.15], [-0.05, 0.35], [-0.3, 0.5], [0.12, 0.62], [-0.05, 0.8], [0.25, 0.95]].map(([a, b]) => [a * 0.8 + (sd % 3) * 0.04, b * H * (0.45 + 0.55 * k)]);
    for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, t = clamp(((u - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(u - ax - dx * t, z - az - dz * t)); } return d; };
  Object.assign(DEF, {
    /* the live eye pylon's body: as the dead pylon, its socket a deep dark recess (the live eye is drawn into it) */
    bpylon: { box: () => [-0.85, -4.95, 0.95, 0.42], paint(K, S, v, L) { const X = XK(), sd = 401, y0 = -0.52, H = 3.6, wb = 0.5, wt = 0.3, ey = y0 - H * 0.72;
      K.contact(S, 0, 0.03, 0.85, 0.3, 0.6);
      K.rbox(S, 0, 0.06, 0.65, 0.36, 0, 0.3, 0.04, (f, u, vv) => basM(u * 3, vv * 3, sd, 1.1, f === 't')); S.unlock();
      K.rbox(S, 0, 0.04, 0.5, 0.28, 0.3, 0.52, 0.04, (f, u, vv) => ochM(u * 3, vv * 3, sd, 0.75)); S.unlock();
      const face = (x, y, ao, e, side) => { basM(x * 2, y * 1.2, sd + side, side ? 0.75 : 1, true); const M = K.M, u = (y0 - y) / H;
        if (!side) { if (Math.abs(u - 0.18) < 0.012 || Math.abs(u - 0.3) < 0.012) calcM(x * 3, y * 3, sd, 0.95); else if (Math.abs(u - 0.24) < 0.008) ochM(x * 3, y * 3, sd, 1.1, true);
          const ex = x / 0.31, eyv = (y - ey) / 0.15; if (Math.abs(ex) < 1 && Math.abs(eyv) < (1 - ex * ex)) { M.r = 0.02; M.g = 0.015; M.b = 0.02; M.ao = 0.3; M.cc = 0; }
          else if (Math.abs(ex) < 1.25 && Math.abs(eyv) < 1.5 * (1 - ex * ex * 0.64)) calcM(x * 4, y * 4, sd + 5, 0.82); }
        if (e > 0.6) { M.r *= 1.3; M.g *= 1.3; M.b *= 1.35; } };
      X.plate(K, S, [[wb, y0], [wb + 0.16, y0 - 0.1], [wt + 0.16, y0 - H - 0.1], [wt, y0 - H]], [0.85, 0.35, 0.08], 0.02, (x, y, ao, e) => face(x, y, ao, e, 1)); S.unlock();
      X.plate(K, S, [[-wb, y0], [wb, y0], [wt, y0 - H], [-wt, y0 - H]], [-0.1, 1, 0.05], 0.03, (x, y, ao, e) => face(x, y, ao, e, 0)); S.unlock();
      for (const u of [-0.6, 0, 0.6]) X.prism(K, S, u * wt, y0 - H + 0.02, 0.07, 0.05, 0.08, 0.28 - Math.abs(u) * 0.1, u * 0.2, (f, q, wt2) => basM(q, wt2 * 3, sd + 9, f === -1 ? 1.4 : 0.9, true)); S.unlock();
      K.ink(S, X2.INK[L], 0.42); } },
    /* an eye (one tile wide, about its middle): v the opening 0..4 (sealed .. wide); v + 10 the same without its pupil (drawn live) */
    beye: { box: () => [-0.56, -0.3, 0.56, 0.3], paint(K, S, v, L) { const X = XK(), o = (v % 10) / 4, np = v >= 10; X2.setKit(K);
      X.plate(K, S, X2.almond(0, 0, 1.0, 0.26, 16), [0, 1, 0.08], 0.05, (x, y) => eyeMat(K, x / 0.5, y / 0.26, 421, o, !np)); S.unlock(); K.ink(S, X2.INK[L], 0.4); } },
    /* the great sealed eye's brow (v its width in tiles): a basalt mass round an almond, four calcite wedge lids, an ochre band over it */
    bwall: { box: v => [-v * 0.68, -v * 0.56, v * 0.68, v * 0.16], paint(K, S, v, L) { const X = XK(), W = v, sd = 431;
      K.contact(S, 0, W * 0.06, W * 0.6, W * 0.2, 0.55);
      X.lump(K, S, 0, -W * 0.02, W * 0.64, W * 0.36, { amp: 0.06, fr: 2, sd, bump: 0.35, leaf: 4 / W * 3, flat: 0.2, mat: (dx, dy, ao, e, nz, wx, wy) => { basM(wx / W * 6, wy / W * 6, sd, 1.1, true); if (nz > 0.5) { K.M.r *= 1.15; K.M.g *= 1.15; K.M.b *= 1.2; } } }); S.unlock();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) X.plate(K, S, [[sx * W * 0.5, sy * W * 0.18], [sx * W * 0.3, -W * 0.02], [sx * W * 0.56, sy * W * 0.04 - W * 0.02]], [sx * 0.3, 1, -sy * 0.3], W * 0.012, (x, y) => calcM(x / W * 5, y / W * 5, sd + sx + sy * 3, 0.85)); S.unlock();
      X.plate(K, S, [[-W * 0.66, -W * 0.5], [W * 0.66, -W * 0.5], [W * 0.66, -W * 0.5 + 0.12], [-W * 0.66, -W * 0.5 + 0.12]], [0, 1, 0.2], 0.03, (x, y) => ochM(x * 2, y * 2, sd, 1.05, true)); S.unlock();
      K.ink(S, X2.INK[L], 0.42); } },
    /* the great eye itself (v: width x 10 + its opening 0..4): calcite lids over the wet red iris */
    bweye: { box: v => { const w = Math.floor(v / 10); return [-w * 0.52, -w * 0.28, w * 0.52, w * 0.28]; }, paint(K, S, v, L) { const X = XK(), w = Math.floor(v / 10), o = (v % 10) / 4; X2.setKit(K);
      X.plate(K, S, X2.almond(0, 0, w, w * 0.25, 24), [0, 1, 0.08], 0.06, (x, y) => eyeMat(K, x / (w / 2), y / (w * 0.25), 441, o, true)); S.unlock(); K.ink(S, X2.INK[L], 0.42); } },
    /* a screen's sheet (v its length x 10): a calcite slab 1.6 tall standing on its foot, an ochre band, panel lines, a carved closed eye,
       its black handle bar and ochre grip past the +a end (x 0 its start .. len) */
    bscreen: { box: v => [-0.06, -1.72, v / 10 + 0.62, 0.08], paint(K, S, v, L) { const X = XK(), len = v / 10, Hs = 1.6, sd = 451;
      X.plate(K, S, [[0, 0], [len, 0], [len, -Hs], [0, -Hs]], [0, 1, 0.04], 0.05, (x, y, ao, e) => { calcM(x * 1.5, y * 1.5, sd, 1.02, { smooth: true }); const M = K.M, z = -y / Hs;
        if (Math.abs(z - 0.18) < 0.035) { ochM(x * 3, y * 3, sd, 1.05, true); return; } if (Math.abs(z - 0.225) < 0.008) { M.r *= 0.12; M.g *= 0.12; M.b *= 0.13; return; }
        for (let k = 1; k < 5; k++) if (Math.abs(x - len * k / 5) < 0.012 && z > 0.28 && z < 0.95) M.ao *= 0.7;
        if (X2.carvedEye(x - len / 2, y + Hs * 0.5, Math.min(len * 0.4, 0.9))) { M.r *= 0.38; M.g *= 0.37; M.b *= 0.4; } if (e > 0.5) { M.r *= 1.06; M.g *= 1.06; M.b *= 1.05; } }); S.unlock();
      K.tube(S, [[len - 0.02, -Hs * 0.45], [len + 0.42, -Hs * 0.45]], 0.07, 0.07, (t, s2) => basM(t * 4, s2, sd + 3, 1.2, true)); S.unlock();
      K.ball(S, len + 0.42, -Hs * 0.45, 0.11, 0.11, () => ochM(1, 1, sd, 1.15, true)); S.unlock();
      K.ink(S, X2.INK[L], 0.4); } },
    /* a bone door's slab (v: its width in tiles x 2, + 1 with locks): basalt framed in calcite, an ochre band, a carved closed eye (no locks) */
    bdoor: { box: v => { const w = Math.floor(v / 2); return [-w / 2 - 0.08, -2.62, w / 2 + 0.34, 0.12]; }, paint(K, S, v, L) { const w = Math.floor(v / 2), locks = v % 2, sd = 461, Hd = 2.4;
      K.rbox(S, 0, 0, w / 2, 0.16, 0, Hd, 0.05, (f, u, z) => { basM(u * 1.5, z * 1.5, sd, 1.15, true); const M = K.M; if (f !== 'f') return; const bx = Math.min(w / 2 - Math.abs(u), Hd - z, z);
        if (Math.abs(bx - 0.13) < 0.025) { calcM(u * 3, z * 3, sd, 0.92); return; } if (Math.abs(z - Hd * 0.82) < 0.04) { ochM(u * 3, z * 3, sd, 1.05, true); return; }
        if (!locks && X2.carvedEye(u, -(z - Hd * 0.55), Math.min(w * 0.5, 1.4))) calcM(u * 4, z * 4, sd + 3, 0.8); }); S.unlock();
      K.ink(S, X2.INK[L], 0.42); } },
    /* an alcove gate: three basalt bars one behind the other, an ochre band, a calcite band */
    bgate: { box: () => [-0.3, -2.05, 0.35, 0.1], paint(K, S, v, L) { const sd = 471;
      for (let i = 2; i >= 0; i--) { K.rbox(S, 0, -0.2 - i * 0.3, 0.11, 0.09, 0, 1.9, 0.03, (f, u, z) => { basM(u * 4, z * 2, sd + i, i === 1 ? 1.3 : 1.05, true); if (f === 'f' && Math.abs(z - 1.9 * 0.75 + 0.1) < 0.04) ochM(u * 4, z, sd, 1.05, true); else if (f === 'f' && Math.abs(z - 1.9 * 0.4) < 0.025) calcM(u * 4, z, sd, 0.9); }); S.unlock(); }
      K.ink(S, X2.INK[L], 0.42); } },
    /* a latch: a basalt post, a carved eye plate, an ochre lever (v0 closed, up; v1 thrown) */
    blatch: { box: () => [-0.62, -2.0, 0.95, 0.28], paint(K, S, v, L) { const sd = 481 + v;
      K.contact(S, 0, 0.04, 0.55, 0.2, 0.55);
      K.rbox(S, 0, 0.04, 0.25, 0.14, 0, 1.25, 0.04, (f, u, z) => { basM(u * 3, z * 3, sd, 1.1, true); if (f === 'f' && X2.carvedEye(u, -(z - 0.75), 0.32)) (v ? ochM(u * 4, z * 4, sd, 1.1, true) : calcM(u * 4, z * 4, sd, 1.0)); }); S.unlock();
      const a = v ? -0.35 : -Math.PI / 2 - 0.6, px = 0.12, py = -1.05, ex = px + Math.cos(a) * 0.7, ey = py + Math.sin(a) * 0.7;
      K.tube(S, [[px, py], [ex, ey]], 0.06, 0.05, (t, s2) => basM(t * 4, s2, sd + 2, 1.3, true)); S.unlock(); K.ball(S, ex, ey, 0.12, 0.12, () => ochM(1, 1, sd, 1.15, true)); S.unlock();
      K.ink(S, X2.INK[L], 0.42); } },
    /* a basin's rim block (one tile): calcite, two joints, an ochre band (v1: purified, paler) */
    brim: { box: () => [-0.56, -1.4, 0.56, 0.16], paint(K, S, v, L) { const sd = 491;
      K.rbox(S, 0, 0.02, 0.5, 0.11, 0, 1.05, 0.04, (f, u, z) => { calcM(u * 2 + 3, z * 2, sd, v ? 1.12 : 0.97); const M = K.M; if (f === 'f') { if (Math.abs(z - 0.72) < 0.035) ochM(u * 3, z, sd, 1.05, true); else if (Math.abs(z - 0.35) < 0.012) M.ao *= 0.7; } }); S.unlock();
      K.ink(S, X2.INK[L], 0.38); } },
    /* a basin's sunk floor (radius 2.55 tiles, seen as the 2D's 0.92 ellipse): an ochre floor, an inner terrace, a ring, the carved closed eye
       (v1 purified: pale calcite, quiet) */
    bbasin: { box: () => [-2.62, -2.42, 2.62, 2.42], paint(K, S, v, L) { const X = XK(), sd = 501 + v, R = 2.55;
      X.disc(K, S, 0, 0, R, R * 0.92, (dx, dy, r) => { const M = K.M; if (v) calcM(dx * 3, dy * 3, sd, r > 0.78 ? 1.0 : 1.1, { smooth: true }); else ochM(dx * 3, dy * 3, sd, r > 0.78 ? 0.7 : 0.85);
        if (r < 0.78) { M.ao *= 0.8 + 0.2 * ss(0.5, 0.78, r); } if (Math.abs(r - 0.5) < 0.012) M.ao *= v ? 0.8 : 1.4; if (r < 0.78 && X2.carvedEye(dx * R, dy * R * 0.92 + 0.25, 1.6)) { if (v) { M.r *= 0.5; M.g *= 0.5; M.b *= 0.52; } else calcM(dx * 4, dy * 4, sd, 1.05); } }, { bv: 0.24, dome: -0.25 }); S.unlock();
      K.ink(S, X2.INK[L], 0.3); } },
    /* a pen's stall: a basalt slab with a kerb, a dark red inlay round its edge */
    bpen: { box: () => [-1.3, -0.72, 1.3, 0.72], paint(K, S, v, L) { const sd = 511;
      K.rbox(S, 0, 0.6, 1.2, 0.6, 0, 0.08, 0.03, (f, u, vv) => { basM(u * 2, vv * 2, sd, 0.9, true); const M = K.M; if (f === 't') { const e = Math.min(1.2 - Math.abs(u), 0.6 - Math.abs(vv)); if (Math.abs(e - 0.1) < 0.025) { M.r = 0.4; M.g = 0.12; M.b = 0.1; M.cc = 0.4; } } }); S.unlock();
      K.ink(S, X2.INK[L], 0.35); } },
    /* a pen's bar */
    bbar: { box: () => [-0.12, -1.7, 0.12, 0.06], paint(K, S, v, L) { K.rbox(S, 0, 0, 0.08, 0.06, 0, 1.6, 0.025, (f, u, z) => basM(u * 4, z * 2, 521, 1.2, true)); S.unlock(); K.ink(S, X2.INK[L], 0.42); } },
    /* Eshra's square pillar (2 x 2 tiles: the 2D's 1.7 wide, 4 tall): a basalt plinth, calcite drums, a capital, an ochre band, an eye stone
       set high; v 0..3 its cracking (the cracks deep, their glow the GPU's) */
    bpillar: { box: () => [-1.4, -4.45, 1.55, 0.45], paint(K, S, v, L) { const sd = 531, Hp = 4.0, k = v / 3;
      K.contact(S, 0.15, 0.05, 1.35, 0.42, 0.6);
      K.rbox(S, 0, 0.12, 1.25, 0.5, 0, 0.5, 0.06, (f, u, z) => basM(u * 2, z * 2, sd, 1.05, f === 't')); S.unlock();
      K.rbox(S, 0, 0.08, 0.85, 0.42, 0.5, Hp - 0.62, 0.05, (f, u, z) => { calcM(u * 1.4, z * 1.1, sd + 1, 1.0); const M = K.M; if (f !== 'f') return; if (Math.abs(z - Hp * 0.62) < 0.07) { ochM(u * 3, z * 3, sd, 1.05, true); return; } if (Math.abs(z - Hp * 0.62 + 0.1) < 0.02) { M.r *= 0.15; M.g *= 0.15; M.b *= 0.16; return; }
        if (md5(z - 0.5, 0.78) < 0.025) M.ao *= 0.65; if (k > 0) { const d = Math.min(crackD(u, z, k, 1, Hp), k > 0.5 ? crackD(-u * 0.8 + 0.2, z * 0.9, k - 0.5, 2, Hp) : 9); if (d < 0.035) { M.r = 0.18; M.g = 0.05; M.b = 0.05; M.ao = 0.5; X2.glowAdd(M, X2.E_RED, 0.25 * k); } else if (d < 0.09) M.ao *= 0.75; } }); S.unlock();
      K.rbox(S, 0, 0.08, 1.15, 0.5, Hp - 0.62, Hp - 0.25, 0.05, (f, u, z) => calcM(u * 2, z * 2, sd + 2, 1.06)); S.unlock();
      K.rbox(S, 0, 0.08, 1.2, 0.52, Hp - 0.25, Hp - 0.08, 0.04, (f, u, z) => basM(u * 2, z * 2, sd + 3, 1.1, true)); S.unlock();
      X2.setKit(K); X2.eyeStone(K, S, 0, -Hp * 0.78, 1.15, sd + 5, { tone: 1.02 });
      K.ink(S, X2.INK[L], 0.42); } },
    /* a fallen pillar: a heap of calcite drums and blocks */
    bpillarfall: { box: () => [-1.5, -1.3, 1.5, 0.5], paint(K, S, v, L) { const X = XK(), sd = 541, R = K.R1(543);
      K.contact(S, 0, 0.05, 1.4, 0.45, 0.6);
      const bl = []; for (let i = 0; i < 6; i++) { const a = i * 1.3, x = Math.cos(a) * 0.65, y = Math.sin(a) * 0.28 + 0.02; bl.push([x, y, i]); } bl.sort((p, q) => p[1] - q[1]);
      for (const [x, y, i] of bl) { K.rbox(S, x, y, 0.28 + R() * 0.1, 0.18, 0, 0.3 + R() * 0.2, 0.06, (f, u, z) => calcM(u * 3 + i, z * 3, sd + i, f === 't' ? 1.05 : 0.92)); S.unlock(); }
      X.lump(K, S, 0.1, -0.5, 0.5, 0.35, { amp: 0.3, fr: 3, sd, bump: 0.6, leaf: 8, mat: (dx, dy, ao, e, nz, wx, wy) => calcM(wx * 3, wy * 3, sd + 9, 0.9) }); S.unlock();
      K.ink(S, X2.INK[L], 0.4); } },
    /* the sanctuary's banner pole (the 2D's: a basalt plinth, a pole 4 tall, an ochre finial) and its sheet (v its glyph: the 2D's banner) */
    gbpole: { box: () => [-0.42, -4.55, 0.42, 0.28], paint(K, S, v, L) { const X = XK(), sd = 551;
      K.contact(S, 0, 0.04, 0.55, 0.2, 0.55);
      K.rbox(S, 0, 0.04, 0.35, 0.18, 0, 0.25, 0.04, (f, u, z) => basM(u * 3, z * 3, sd, 1.1, f === 't')); S.unlock();
      K.rbox(S, 0, 0.0, 0.08, 0.07, 0.25, 4.2, 0.03, (f, u, z) => basM(u * 4, z * 2, sd + 1, 1.2, true)); S.unlock();
      X.prism(K, S, 0, -4.2, 0.13, 0.1, 0.02, 0.25, 0, (f, q, wt) => ochM(q, wt * 3, sd, 1.1, true)); S.unlock();
      K.ink(S, X2.INK[L], 0.42); } },
    gbsheet: { box: () => [-0.82, -0.12, 0.82, 3.0], paint(K, S, v, L) { const X = XK(), sd = 561 + v, w = 1.25, h = 2.9; X2.setKit(K);
      K.rbox(S, 0, -0.02, w * 0.62, 0.05, -0.02, 0.1, 0.02, (f, u, z) => basM(u * 4, z * 4, sd, 1.1, true)); S.unlock();
      X.plate(K, S, X2.sheetPts(0, 0.06, w, h, 3), [0.06, 1, 0.04], 0.04, X2.sheetMat(0, 0.06, w, h, v, sd, 1.0)); S.unlock();
      K.ink(S, X2.INK[L], 0.4); } },
    /* the sanctuary's petrified plant (v0 grey stone; v1 its colour come back: green leaves, an ochre-red heart) in its ochre planter */
    gplant: { box: () => [-1.6, -2.7, 1.6, 0.32], paint(K, S, v, L) { const X = XK(), sd = 571, R = K.R1(573);
      K.contact(S, 0, 0.04, 0.8, 0.26, 0.55);
      const stems = []; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.27 + (R() - 0.5) * 0.12, Ln = 1.1 + R() * 0.9; stems.push([a, Ln, i]); } stems.sort((p, q) => Math.abs(q[0] + Math.PI / 2) - Math.abs(p[0] + Math.PI / 2));
      const leafM = (x, y, i) => { if (v) { const M = K.M, g = K.vn(x * 5 + i, y * 5); M.r = 0.2 + 0.1 * g; M.g = 0.42 + 0.14 * g; M.b = 0.22 + 0.06 * g; M.rg = 0.5; M.cc = 0.3; } else { calcM(x * 3, y * 3, sd + i, 0.78); K.M.g *= 1.02; } };
      for (const [a, Ln, i] of stems) { const x1 = Math.cos(a) * Ln, y1 = -0.38 + Math.sin(a) * Ln, mid = [x1 * 0.5 + Math.cos(a + Math.PI / 2) * 0.06, -0.38 + (y1 + 0.38) * 0.5];
        K.tube(S, X2.bez([0, -0.38], mid, [x1, y1], 8), 0.045, 0.03, (t, s2) => { if (v) { const M = K.M; M.r = 0.24; M.g = 0.34; M.b = 0.18; M.rg = 0.6; } else calcM(t * 4, s2, sd + i, 0.72); }); S.unlock();
        const ca = Math.cos(a), sa = Math.sin(a), lf = []; for (let j = 0; j <= 10; j++) { const t = j / 10, w = Math.sin(t * Math.PI) * 0.17; lf.push([x1 + ca * t * 0.55 - sa * w, y1 + sa * t * 0.55 + ca * w]); } for (let j = 9; j > 0; j--) { const t = j / 10, w = Math.sin(t * Math.PI) * 0.17; lf.push([x1 + ca * t * 0.55 + sa * w, y1 + sa * t * 0.55 - ca * w]); }
        X.plate(K, S, lf, [ca * 0.3, 1, -sa * 0.4], 0.04, (x, y) => leafM(x, y, i)); S.unlock(); }
      if (v) { K.ball(S, 0, -0.62, 0.16, 0.13, () => { const M = K.M; M.r = 0.8; M.g = 0.32; M.b = 0.22; M.rg = 0.3; M.cc = 0.5; }); S.unlock(); }
      K.rbox(S, 0, 0.04, 0.45, 0.26, 0, 0.38, 0.05, (f, u, z) => { if (f === 't') { basM(u * 4, z * 4, sd, 0.7); K.M.rg = 0.9; return; } ochM(u * 3, z * 3, sd, 1.0); }); S.unlock();
      K.ink(S, X2.INK[L], 0.4); } },
  });
  function md5(a, n) { return ((a % n) + n) % n; }
  A.PIECES_OF.push([/Pilgrimage/, [['bpylon', 0], ['beye', 14], ['beye', 13], ['beye', 12], ['bscreen', 40], ['bdoor', 6], ['blatch', 0], ['blatch', 1]]],
    [/Containment/, [['brim', 0], ['brim', 1], ['bbasin', 0], ['bbasin', 1], ['bpen', 0], ['bbar', 0], ['bdoor', 11], ['beye', 4], ['beye', 0], ['beye', 3]]],
    [/Procession/, [['bpylon', 0], ['beye', 14], ['bscreen', 70], ['bgate', 0], ['blatch', 0], ['blatch', 1], ['bwall', 5], ['bweye', 50]]],
    [/eshra|Ossuary/, [['bpillar', 0], ['bpillar', 1], ['narrowpillar', 0, 'clo'], ['beaststatue', 0, 'clo'], ['stonebanner', 0, 'clo']]],
    [/thessarym|Reliquary/, [['bscreen', 32], ['narrowpillar', 0, 'crt'], ['beaststatue', 0, 'crt'], ['stonebanner', 0, 'crt']]],
    [/gharaal|Sanctuary of the Veiled/, [['bscreen', 34], ['bwall', 9], ['bweye', 90], ['gbpole', 0], ['gbsheet', 0], ['gplant', 0], ['gplant', 1]]]);

  /* ======================= the gaze cones, their previews, the screens' shadows ======================= */
  const Q12 = 1023;
  const packA = (a0, a1) => Math.round(clamp((a0 + 2) / 4, 0, 1) * Q12) * 1024 + Math.round(clamp((a1 + 2) / 4, 0, 1) * Q12);
  const packD = (d0, d1) => Math.round(clamp(d0 / 1.25, 0, 1) * Q12) * 1024 + Math.round(clamp(d1 / 1.25, 0, 1) * Q12);
  // the screens a cone meets: each as its ends' angles from the cone's axis and their reaches (in cone lengths)
  function cuts(X, src, sp) { const out = [], len = src.len || 9; let list = []; try { list = BAS.screens(X) || []; } catch (e) { list = []; }
    for (const s of list) { const e = s.ends(); let t0 = angTo(src.a, Math.atan2(e[0][1] - src.y, e[0][0] - src.x)), t1 = angTo(src.a, Math.atan2(e[1][1] - src.y, e[1][0] - src.x)); const d0 = Math.hypot(e[0][0] - src.x, e[0][1] - src.y) / len, d1 = Math.hypot(e[1][0] - src.x, e[1][1] - src.y) / len;
      if (d0 < 0.004 || d1 < 0.004) continue; if (Math.min(d0, d1) > 1.05) continue; if (Math.abs(t1 - t0) > Math.PI * 0.98) continue; if (t0 > t1) { out.push({ t0: t1, t1: t0, d0: d1, d1: d0 }); } else out.push({ t0, t1, d0, d1 });
      const q = out[out.length - 1]; if (q.t1 < -sp || q.t0 > sp) out.pop(); } return out; }
  // how far along angle t (from the axis) a cut's segment lies (in cone lengths), or 9 if the ray misses it
  function along(q, t) { const P0 = [q.d0 * Math.cos(q.t0), q.d0 * Math.sin(q.t0)], P1 = [q.d1 * Math.cos(q.t1), q.d1 * Math.sin(q.t1)], d = [Math.cos(t), Math.sin(t)], e = [P1[0] - P0[0], P1[1] - P0[1]], den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-6) return 9;
    const s = (P0[0] * e[1] - P0[1] * e[0]) / den; return s > 0 ? s : 9; }
  function slices(src, sp, list) { const b = [-sp, sp]; for (const q of list) { if (q.t0 > -sp && q.t0 < sp) b.push(q.t0); if (q.t1 > -sp && q.t1 < sp) b.push(q.t1); } b.sort((p, q) => p - q);
    const out = []; for (let i = 1; i < b.length; i++) { const w0 = b[i - 1], w1 = b[i]; if (w1 - w0 < 1e-4) continue; const wc = (w0 + w1) / 2; let best = null, bd = 9; for (const q of list) if (wc > q.t0 && wc < q.t1) { const d = along(q, wc); if (d < bd) { bd = d; best = q; } }
      const last = out[out.length - 1]; if (last && last.q === best) last.w1 = w1; else out.push({ w0, w1, q: best }); } return out; }
  function coneQuads(Q, X, src, k, kind, fillA) { const T = X.Tz(), Xs = X.sx(src.x), Ys = X.sy(src.y), R = (src.len || 9) * T, sp = src.spread == null ? 0.42 : src.spread;
    const list = kind === 751 ? cuts(X, src, sp) : [], sl = list.length ? slices(src, sp, list) : [{ w0: -sp, w1: sp, q: null }];
    for (const s of sl) { const wc = (s.w0 + s.w1) / 2, hw = (s.w1 - s.w0) / 2, ra = src.a + wc, ca = Math.cos(ra), sa = Math.sin(ra), fl = (s.w0 <= -sp + 1e-6 ? 1 : 0) + (s.w1 >= sp - 1e-6 ? 2 : 0), full = hw > 1.45;
      const qa = s.q ? packA(s.q.t0 - wc, s.q.t1 - wc) : -1, qd = s.q ? packD(s.q.d0, s.q.d1) : 0, q0 = hw + 4 * (fl + (full ? 4 : 0)) + 32 * Math.round(clamp((fillA || 0) / 0.6, 0, 1) * 15);
      if (full) Q.quad(kind, Xs, Ys, ca * R, sa * R, -sa * R, ca * R, GAZE, k, q0, qa, qd);
      else { const sh0 = Math.min(1, Math.sin(Math.min(hw, 1.5)) + 0.12); Q.quad(kind, Xs + ca * R * 0.5, Ys + sa * R * 0.5, ca * R * 0.5, sa * R * 0.5, -sa * R * sh0, ca * R * sh0, GAZE, k, q0, qa, qd); }
      STATS.slices++; } }
  /* the fill's strength: one cone alone fills at FILL; where m cones overlap each is laid at 1 - (1 - FILL)^(1/m), so their stack (laid over
     one another) comes to FILL again, never a red flood; m counted once a frame from the open sources (does another cone hold a point of
     this cone's axis?) */
  const FILL = 0.42; let OVT = -1, OVX = null; const OVM = new Map();
  function overlapOf(X, src) { const t = X.g ? X.g.t : 0; if (t !== OVT || X !== OVX) { OVT = t; OVX = X; OVM.clear(); let L = []; try { L = (BAS.sources(X) || []).filter(q => q.open); } catch (e) { L = []; }
      for (const a of L) { let m = 1; for (const b of L) { if (b === a) continue; for (const r of [0.3, 0.55, 0.8]) { const len = (a.len || 9) * r, x = a.x + Math.cos(a.a) * len, y = a.y + Math.sin(a.a) * len; if (BAS.inCone(x, y, b)) { m++; break; } } } OVM.set(a, m); } }
    return OVM.get(src) || 1; }
  BAS.gl.cone = (c, X, src, k) => { if (!live() || src.gl2d) return false; if (src.gl) { try { if (src.gl(c, X, src, k)) return true; } catch (e) {} }
    const kk = k == null ? 1 : k, m = overlapOf(X, src), fillA = 1 - Math.pow(1 - FILL, 1 / m); const ok = gq(c, Q => coneQuads(Q, X, src, kk, 751, fillA), true); if (ok) STATS.cones++; return ok; };
  BAS.gl.preview = (c, X, src, a) => { if (!live()) return false; const s2 = Object.assign({}, src, { a }); const ok = gq(c, Q => coneQuads(Q, X, s2, 0.9 * TELL_K /* v621 FH (12b) */, 752), true); if (ok) STATS.previews++; return ok; };
  // a shadow drawn alone: a soft dark wash and its edges in pale light (the safe ground)
  BAS.gl.shadow = (c, X, Pp, k) => { if (!live()) return false; const T = X.Tz(), pts = Pp.map(p => [X.sx(p[0]), X.sy(p[1])]), kk = k == null ? 1 : k;
    c.save(); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = `rgba(16,14,24,${0.34 * kk})`; c.fill(); c.lineJoin = 'round'; c.strokeStyle = `rgba(16,14,24,${0.12 * kk})`; c.lineWidth = T * 0.5; c.stroke(); c.restore();
    gq(c, Q => { for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; Q.beam(a[0], a[1], b[0], b[1], T * 0.1, CAL_HI, 0.32 * kk); } }, true); STATS.shadows++; return true; };

  /* ======================= the pylons, the screens, the rails ======================= */
  const lvl = o => clamp(Math.round(clamp(o, 0, 1) * 4), 0, 4);
  BAS.gl.pylon = (c, x, y, T, pyl) => { if (!live()) return false; const X = A.L && A.L.X, L = LOF(X);
    if (pyl.blind) return P(c, 'eyepylon', 0, x, y, T, { L });
    if (!P(c, 'bpylon', 0, x, y, T, { L })) return false; const open = clamp(pyl.open == null ? 1 : pyl.open, 0, 1), ey = y - T * 3.112, ew = T * 0.56;
    P(c, 'beye', 10 + lvl(open), x, ey, ew, { L });
    if (open > 0.15) { const ir = ew * 0.2, dx = Math.cos(pyl.a || 0) * ir * 0.75, dy = Math.sin(pyl.a || 0) * ir * 0.35; c.save(); c.fillStyle = '#0A0608'; c.beginPath(); c.ellipse(x + dx, ey + dy, ir * 0.24, ir * 0.82 * open, 0, 0, TAU); c.fill(); c.restore();
      qo('glow', x, ey, T * 1.25, RED_HI, 0.32 * open); qo('glow', x + dx, ey + dy, T * 0.22, GAZE, 0.5 * open); qo('glow', x + dx - ir * 0.4, ey + dy - ir * 0.45, T * 0.05, '#FFFFFF', 0.85 * open); }
    else qo('glow', x, ey, T * 0.6, RED, 0.12);
    STATS.pylons++; return true; };
  const SCR_L = len => Math.round(len * 10);
  BAS.gl.screen = (c, X, scr) => { if (!live()) return false; const T = X.Tz(), e = scr.ends(), X0 = X.sx(e[0][0]), Y0 = X.sy(e[0][1]), X1 = X.sx(e[1][0]), Y1 = X.sy(e[1][1]), H = T * 1.6, L = 'clo';   // (a screen is the rift's key piece: always its pale calcite, painted in the cloister's light, so it reads in every land)
    const s = A.pic(c, 'bscreen', SCR_L(scr.len), T, L) || A.sprite('bscreen', SCR_L(scr.len), Math.round(T), L); if (!s) return false;
    const ax = X1 - X0, ay = Y1 - Y0, Ln = Math.hypot(ax, ay) || 1, sh = -Math.sin(scr.a) * H * 0.42, hh = Math.sqrt(H * H - sh * sh), th = Math.max(2, T * 0.13), nx = -ay / Ln, ny = ax / Ln, back = ny > 0 ? -1 : 1;
    c.save(); try {
    // its soft shadow on the floor, then its thickness (the same sheet a little behind), then the painted face along its rail
    { const g = c.createLinearGradient(0, Y0 - T * 0.1, 0, Y0 + T * 0.5); c.fillStyle = 'rgba(16,14,22,.32)'; c.beginPath(); c.moveTo(X0 - nx * th * 1.5, Y0 - ny * th * 1.5 + T * 0.1); c.lineTo(X1 - nx * th * 1.5, Y1 - ny * th * 1.5 + T * 0.1); c.lineTo(X1 + nx * th * 3, Y1 + ny * th * 3 + T * 0.16); c.lineTo(X0 + nx * th * 3, Y0 + ny * th * 3 + T * 0.16); c.closePath(); c.fill(); void g; }
    { const ox = nx * th * back, oy = ny * th * back; c.beginPath(); c.moveTo(X0 + ox, Y0 + oy); c.lineTo(X1 + ox, Y1 + oy); c.lineTo(X1 + ox + sh, Y1 + oy - hh); c.lineTo(X0 + ox + sh, Y0 + oy - hh); c.closePath(); const g = c.createLinearGradient(X0, Y0 - hh, X0, Y0); g.addColorStop(0, '#CFC7AE'); g.addColorStop(1, '#8E8672'); c.fillStyle = g; c.fill(); }
    c.save(); try { c.transform(ax / Ln, ay / Ln, sh / H, -hh / H, X0, Y0); c.scale(Ln / (scr.len * T), -1); const f = T / s.P; c.drawImage(s.cv, -s.ax * f, -s.ay * f, s.cv.width * f, s.cv.height * f); } finally { c.restore(); }
    } finally { c.restore(); } STATS.screens++;
    if (scr.moving) qo('glow', (X0 + X1) / 2, (Y0 + Y1) / 2, T * 1.6, CAL_HI, 0.08);
    if (scr.locked) { c.save(); c.font = `800 ${Math.round(T * 0.22)}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.65)'; c.fillStyle = CAL_HI; const lx = (X0 + X1) / 2 + sh / 2, ly = (Y0 + Y1) / 2 - hh - T * 0.25; c.strokeText('THE SCREEN WAITS', lx, ly); c.fillText('THE SCREEN WAITS', lx, ly); c.restore(); }
    return true; };
  // a rail: a groove cut in the stone, calcite lips; its stops' marks as light (the one it stands at warm ochre)
  BAS.gl.rail = (c, X, scr) => { if (!live()) return false; const T = X.Tz(), st = scr.stops; if (st.length < 2) return true; const pts = st.map(p => [X.sx(p[0]), X.sy(p[1])]);
    c.save(); try { c.lineCap = 'round'; c.lineJoin = 'round'; const path = () => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); };
    path(); c.strokeStyle = 'rgba(240,235,219,.35)'; c.lineWidth = Math.max(4, T * 0.3); c.stroke(); path(); c.strokeStyle = 'rgba(14,12,18,.85)'; c.lineWidth = Math.max(2.5, T * 0.16); c.stroke(); path(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = Math.max(1, T * 0.06); c.translate(0, T * 0.03); c.stroke(); } finally { c.restore(); }
    pts.forEach((p, i) => { const here = i === scr.i && !scr.moving; ql('glow', p[0], p[1], T * (here ? 0.6 : 0.35), here ? OCH_HI : CAL_HI, here ? 0.4 : 0.14); if (!here) ql('ring', p[0], p[1], T * 0.2, CAL_HI, 0.35, T * 0.06, 0.45); });
    STATS.rails++; return true; };

  /* ======================= the great sealed eye ======================= */
  BAS.gl.wallEye = (c, X, eye) => { if (!live()) return false; const T = X.Tz(), Xs = X.sx(eye.x), Ys = X.sy(eye.y), w = Math.max(3, Math.min(12, Math.round(eye.w))), L = LOF(X), open = clamp(eye.open || 0, 0, 1), sc = eye.w / w;
    if (!P(c, 'bwall', w, Xs, Ys, T * sc, { L })) return false; P(c, 'bweye', w * 10 + lvl(open), Xs, Ys, T * sc, { L });
    gq(c, Q => { Q.glow(Xs, Ys, eye.w * T * 0.35, RED, 0.08 + 0.4 * open); if (open > 0.05) { Q.glow(Xs, Ys, eye.w * T * 0.9, RED_HI, 0.3 * open); Q.glow(Xs - eye.w * T * 0.08, Ys - eye.w * T * 0.06, T * 0.3, '#FFFFFF', 0.6 * open); } });
    STATS.eyes++; return true; };

  /* ======================= Eshra's pillars ======================= */
  BAS.gl.pillar = (c, Pl, Xs, Ys, T) => { if (!live()) return false; const L = 'clo';
    if (Pl.gone) return P(c, 'bpillarfall', 0, Xs, Ys, T, { L });
    const k = clamp(Pl.cracked || 0, 0, 1), v = k <= 0 ? 0 : Math.min(3, 1 + Math.floor(k * 2.99)); if (!P(c, 'bpillar', v, Xs, Ys, T, { L })) return false;
    const ey = Ys - T * 3.12, t = (A.L && A.L.X && A.L.X.g) ? A.L.X.g.t : 0; qo('glow', Xs, ey, T * 0.9, RED_HI, 0.1 + 0.05 * Math.sin(t * 1.5)); if (k > 0) { qo('glow', Xs - T * 0.1, Ys - T * 1.6, T * (0.9 + k), RED_HI, 0.12 + 0.25 * k); qo('glow', Xs - T * 0.1, Ys - T * 1.6, T * 0.3, '#FFD0C4', 0.2 * k); }
    STATS.pillars++; return true; };

  /* ======================= the trials' pieces (20zt's hooks) ======================= */
  // a bone door / the arch: the painted slab sinking by D.k; its eyelid locks painted eyes (lk 0 open red .. 1 sealed)
  BAS.gl.door = (c, Xs, Ys, T, D) => { if (!live()) return false; const w = D.x1 - D.x0, v = w * 2 + (D.locks ? 1 : 0), Hd = 2.4, sink = D.k * Hd * T; if (Hd * (1 - D.k) * T < 1) return true;
    const s = A.pic(c, 'bdoor', v, T, LOF(A.L && A.L.X)); if (!s) return false; c.save(); try { c.beginPath(); c.rect(Xs - w * T / 2 - T, Ys - T * 4, w * T + T * 2, T * 4 + 2); c.clip(); A.put(c, s, Xs, Ys + sink, T);
    if (D.locks) { const n = D.locks.length, top = Ys - Hd * T + sink, hgt = Hd * T * (1 - D.k); D.locks.forEach((lk, i) => { const x = Xs - w * T / 2 + w * T * (i + 1) / (n + 1), y = top + hgt * 0.55, ew = Math.min(w * T / (n + 0.6), T * 1.3);
      c.fillStyle = 'rgba(8,6,8,.85)'; c.beginPath(); c.ellipse(x, y, ew * 0.6, ew * 0.3, 0, 0, TAU); c.fill(); P(c, 'beye', lvl(1 - lk), x, y, ew); if (lk < 0.5) qo('glow', x, y, ew * 1.1, RED_HI, 0.4 * (1 - lk * 2)); else qo('glow', x, y, ew * 0.8, CAL_HI, 0.12); }); }
    } finally { c.restore(); } if (D.k > 0 && D.k < 1) ql('glow', Xs, Ys, w * T * 0.6, CAL_HI, 0.18 * Math.sin(D.k * Math.PI)); STATS.trial++; return true; };
  BAS.gl.gate = (c, Xs, Ys, T, G) => { if (!live()) return false; const hgt = 1.9 * (1 - G.k); if (hgt * T < 1) return true; const s = A.pic(c, 'bgate', 0, T, LOF(A.L && A.L.X)); if (!s) return false;
    c.save(); c.beginPath(); c.rect(Xs - T, Ys - T * 3.4, T * 2, T * 3.4 + 1); c.clip(); A.put(c, s, Xs, Ys + G.k * 1.9 * T, T); c.restore(); if (G.k > 0 && G.k < 1) ql('glow', Xs, Ys, T * 0.8, OCH_HI, 0.14); STATS.trial++; return true; };
  BAS.gl.latch = (c, Xs, Ys, T, Lt, t) => { if (!live() || !P(c, 'blatch', Lt.open ? 1 : 0, Xs, Ys, T, { L: LOF(A.L && A.L.X) })) return false;
    if (!Lt.open) qo('glow', Xs, Ys - T * 0.78, T * 0.8, OCH_HI, 0.25 + 0.12 * Math.sin(t * 4)); else qo('glow', Xs, Ys - T * 0.78, T * 0.55, RED_HI, 0.14); STATS.trial++; return true; };
  BAS.gl.rim = (c, Xs, Ys, T, b) => { if (!live() || !P(c, 'brim', b.pure ? 1 : 0, Xs, Ys, T, { L: 'crt' })) return false; if (b.pure) qo('glow', Xs, Ys - T * 0.9, T * 0.5, CAL_HI, 0.16); STATS.trial++; return true; };
  // a basin's floor and its marks (the label stays the stage's)
  BAS.gl.basin = (c, X, b, t, S) => { if (!live()) return false; const T = X.Tz(), Xs = X.sx(b.x), Ys = X.sy(b.y), R = T * 2.55; if (!P(c, 'bbasin', b.pure ? 1 : 0, Xs, Ys, T, { L: 'crt' })) return false;
    if (!b.pure) { const near = S.scarab && !S.scarab.dead && Math.hypot(S.scarab.x - b.x, S.scarab.y - b.y) < 2.35; if (near || S.carry) { ql('ring', Xs, Ys, R * 0.96, near ? GAZE : OCH_HI, 0.5 + 0.2 * Math.sin(t * 6), T * 0.32, 0.92); ql('glow', Xs, Ys, R * 0.9, near ? RED_HI : OCH_HI, 0.12, 0.92); } }
    if (b.flash > 0) ql('glow', Xs, Ys, R * 1.6, RED_HI, b.flash * 0.7); if (b.pure) ql('glow', Xs, Ys, R * 0.9, CAL_HI, 0.18 + 0.06 * Math.sin(t * 2), 0.92);
    STATS.trial++; return true; };
  // a pen: the painted stall, its four bars sinking as it opens; its edge a faint red glow while shut
  BAS.gl.pen = (c, X, p) => { if (!live()) return false; const T = X.Tz(), Xs = X.sx(p.x), Ys = X.sy(p.y); if (!P(c, 'bpen', 0, Xs, Ys, T, { L: 'crt' })) return false; const w = T * 2.4, hgt = 1.6 * (1 - p.k);
    if (hgt * T > 1) { c.save(); c.beginPath(); c.rect(Xs - w, Ys - T * 3, w * 2, T * 2.5); c.clip(); for (let k = 0; k < 4; k++) P(c, 'bbar', 0, Xs - w / 2 + w * (k + 0.5) / 4, Ys - T * 0.5 + p.k * 1.6 * T, T, { L: 'crt' }); c.restore(); }
    if (!p.open) ql('glow', Xs, Ys, T * 1.4, RED, 0.14, 0.5); STATS.trial++; return true; };
  // the contained energy rising from a basin to its lock: a soft arc of red light, a bright head
  BAS.gl.beams = (c, X, list) => { if (!live()) return false; const T = X.Tz();
    for (const bm of list) { const u = Math.min(1, bm.t / 0.6), a = 1 - Math.max(0, bm.t - 0.8) / 0.6, x0 = X.sx(bm.x0), y0 = X.sy(bm.y0) - T, x1 = X.sx(bm.x1), y1 = X.sy(bm.y1) - T * 1.2, cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - T * 3, at = q => [(1 - q) * (1 - q) * x0 + 2 * (1 - q) * q * cx + q * q * x1, (1 - q) * (1 - q) * y0 + 2 * (1 - q) * q * cy + q * q * y1];
      let p0 = at(0); const n = 10; for (let i = 1; i <= n; i++) { const q = i / n * u, p1 = at(q); qo('beam', p0[0], p0[1], p1[0], p1[1], T * 0.18, RED_HI, 0.45 * a); p0 = p1; } qo('glow', p0[0], p0[1], T * 0.6, '#FFD8CC', 0.6 * a); }
    return true; };
  // an eye stone lying where its witness fell / carried over the pet: painted, open, glowing
  BAS.gl.stone = (c, X, st, T, bob) => { if (!live()) return false; const Xs = X.sx(st.x), Ys = X.sy(st.y), y = Ys - T * 0.6 + bob; c.save(); c.fillStyle = 'rgba(20,18,24,.3)'; c.beginPath(); c.ellipse(Xs, Ys, T * 0.5, T * 0.18, 0, 0, TAU); c.fill(); c.restore();
    if (!P(c, 'beye', 3, Xs, y, T * 0.9)) return false; qo('glow', Xs, y, T * 1.1, RED_HI, 0.45); qo('glow', Xs - T * 0.15, y - T * 0.08, T * 0.06, '#FFFFFF', 0.8); STATS.trial++; return true; };
  BAS.gl.carry = (c, X, Xs, Ys, T) => { if (!live() || !P(c, 'beye', 3, Xs, Ys, T * 0.8)) return false; qo('glow', Xs, Ys, T * 1.1, RED_HI, 0.5); STATS.trial++; return true; };
  // the Pilgrimage's marks: where the screen must stand (a ghost of its sheet in light), the stair (a ring of light)
  BAS.gl.hintSheet = (c, X, e0, e1, t) => { if (!live()) return false; const T = X.Tz(), a = [X.sx(e0[0]), X.sy(e0[1])], b = [X.sx(e1[0]), X.sy(e1[1])], hgt = T * 1.4, pu = 0.6 + 0.4 * Math.sin(t * 4);
    c.save(); c.fillStyle = 'rgba(240,235,219,.12)'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(b[0], b[1] - hgt); c.lineTo(a[0], a[1] - hgt); c.closePath(); c.fill(); c.restore();
    for (const [p, q] of [[a, b], [[b[0], b[1] - hgt], [a[0], a[1] - hgt]], [a, [a[0], a[1] - hgt]], [b, [b[0], b[1] - hgt]]]) ql('beam', p[0], p[1], q[0], q[1], T * 0.14, CAL_HI, 0.5 * pu);
    const u = (t * 0.6) % 1; ql('glow', a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, T * 0.5, '#FFFFFF', 0.5); return true; };
  BAS.gl.hintRing = (c, X, x, y, t) => { if (!live()) return false; const T = X.Tz(), Xs = X.sx(x), Ys = X.sy(y), u = (t * 0.5) % 1; ql('ring', Xs, Ys, T * 1.2, CAL_HI, 0.45, T * 0.22, 0.38); ql('ring', Xs, Ys, T * (0.4 + 0.8 * u), CAL_HI, 0.3 * (1 - u), T * 0.12, 0.38); ql('glow', Xs, Ys, T * 1.1, CAL_HI, 0.1, 0.38); return true; };
  // the Procession's hold: a thread of light from the handle to the alcove gate, beads running along it
  BAS.gl.chain = (c, X, hx, hy, gx, gy, t) => { if (!live()) return false; const T = X.Tz(), a = [X.sx(hx), X.sy(hy) - T * 0.7], b = [X.sx(gx), X.sy(gy) - T * 0.7]; qo('beam', a[0], a[1], b[0], b[1], T * 0.08, CAL_HI, 0.45);
    for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1; qo('glow', a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, T * 0.2, '#FFFFFF', 0.6 * Math.sin(u * Math.PI)); } return true; };

  /* ======================= the arenas' standing pieces ======================= */
  const LN = { eshra: 'clo', thessarym: 'crt', gharaal: 'snc' };
  const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  // a ring prop of the Ossuary or the Reliquary: the land's painted prop (its variant, its size), inside the fight's prop box
  const ringProp = id => (c, FX, p, X, Y, T) => { if (!DEF[p.kind]) return false; const v = (p.v | 0) % 4; return P(c, p.kind, v % 2, X, Y, T * (p.s || 1) * 0.92, { L: LN[id], flip: v >= 2 }); };
  // the sanctuary's banner: its pole, its sheet crumbling as the 2D's (clipped from below, sinking, fading), its dust
  function gBanner(c, FX, p, X, Y, T) { const M = FX.mem || {}, cr = clamp(M.crumble || 0, 0, 1); if (!P(c, 'gbpole', 0, X, Y, T, { L: 'snc' })) return false;
    if (cr < 0.995) { const hTop = Y - T * 3.8, hh = T * 2.9; c.save(); c.globalAlpha *= 1 - smooth((cr - 0.6) / 0.4); c.beginPath(); c.rect(X - T * 2, hTop - T * 0.3, T * 4, T * 0.3 + hh * (1 - cr) + T * 0.05); c.clip(); P(c, 'gbsheet', (p.i | 0) % 3, X, hTop + hh * cr * 0.15, T, { L: 'snc' }); c.restore();
      if (cr > 0.02) { for (let k = 0; k < 4; k++) { const u = (cr * 1.7 + k * 0.23) % 1; qo('glow', X + (k - 1.5) * T * 0.3, hTop + hh * (1 - cr) + u * T * 2.2, T * 0.25, CAL_HI, 0.3 * (1 - cr)); } } }
    if (cr > 0.3) { c.save(); c.fillStyle = `rgba(216,209,187,${0.35 * smooth((cr - 0.3) / 0.7)})`; c.beginPath(); c.ellipse(X, Y - T * 0.05, T * 0.8, T * 0.22, 0, 0, TAU); c.fill(); c.restore(); }
    return true; }
  // a petrified plant: painted grey; as the sanctuary blooms its colour returns (the green picture laid over, swaying a little)
  function gPlant(c, FX, p, X, Y, T, t) { const M = FX.mem || {}, bl = clamp(M.bloom || 0, 0, 1); if (bl < 0.99 && !P(c, 'gplant', 0, X, Y, T, { L: 'snc' })) return false;
    if (bl > 0.01) { const sw = Math.sin(t * 1.4 + (p.i | 0)) * 0.05 * bl; if (!P(c, 'gplant', 1, X, Y, T, { L: 'snc', alpha: bl, rot: sw })) return false; qo('glow', X, Y - T * 0.9, T * 1.2, '#A8D890', 0.1 * bl); }
    return true; }
  function wrap() { const FD = typeof FIEND_DEFS !== 'undefined' ? FIEND_DEFS : null; if (!FD) return;
    const W = (id, fns) => { const D = FD[id]; if (!D || typeof D.drawProp !== 'function' || D.drawProp.__basA) return; const od = D.drawProp; const f = function (c, FX, p, Xs, Ys, T, t) { const fn = p && (fns[p.kind] || fns['*']); if (live() && fn) { try { c.save(); const ok = fn(c, FX, p, Xs, Ys, T, t || 0); c.restore(); if (ok) { STATS.arena++; return; } } catch (e) { try { c.restore(); } catch (e2) {} } STATS.fallback++; } return od.apply(this, arguments); }; f.__basA = 1; D.drawProp = f; };
    W('eshra', { '*': ringProp('eshra') }); W('thessarym', { '*': ringProp('thessarym') }); W('gharaal', { banner: gBanner, plant: gPlant }); }
  wrap(); if (typeof setTimeout === 'function') setTimeout(wrap, 0);
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.basilica; if (Rf && !Rf.__basA) { Rf.__basA = 1; const op = Rf.preload; Rf.preload = function (Pp) { try { wrap(); } catch (e) {} return op ? op.apply(this, arguments) : []; }; } } catch (e) {}
  const API = { wrap, get stats() { return Object.assign({}, STATS); } };
  A.pieces = API; if (HAS_W) window.BAS_ARENA = API;
})();
