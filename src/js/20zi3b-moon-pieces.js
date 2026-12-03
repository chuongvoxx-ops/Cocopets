/* ---------- v476 HE: the Hollow Moon's trial pieces and its boss arenas' standing pieces, painted (20zi3's MOON_PROPS) ----------
   The trials (20zh, MOON_STAGES): their pieces are painted pictures (BELPROPS.kit in the land's light) and their marks are the GPU
   painter's light; each piece's rule, place, timing and label stay 20zh's, which calls MOON_PROPS.stage.* (false: it draws its old
   2D, as it does whenever the painter or the GPU is off):
     the Weighing: the obelisks behind the scales (indigo basalt, three rune bands of moonstone that kindle gold with the weight); the
       scales (a regolith basin, its pan sinking under each landing, its three weights turning to gold); the threads of moonlight
       from the scales to the gate as soft beams with a bead running along them (no dashed line); the ring round the scale you stand
       on as a ring of light; the moon gate's two regolith leaves sliding apart, a crescent of light per lock.
     the Tide Run: each seal a wall of moonstone crystal across the passage, fading as it opens; the thread to its seal crystal a
       beam with motes running along it; the silver tide's body as before (a feathered wash) with its crest, its caustics and its
       foam as light (HE-FX 703).
     the Black Sun Siege: the Last Lamp (a pearl spire on marble steps, silver ribs round a glass globe; its light the GPU's, dimming
       as the shades drink it), the lotus braziers (a dark bowl, pearl and rose petals; a flame of gold light when charged, the charge
       and the hold as arcs of light), the lamp's pool, the threads the shades drink and the flare's reach as light.
   The gravity geodes' pull (20zi's geodesExtra): their reach as rings of pale light drifting inward (HE-FX 704; no dashed ring).
   The arenas (FIEND_DEFS.tsukimochi / selenarch / ylthmora .drawProp wrapped at run time; the boss files untouched):
     the Great Crater: the rim's twenty boulders: the Mare's painted moonrock.
     the Balance Hall: the floating boulders (painted, their moonstone vein glowing) and the two gravity rings (a painted silver torus
       turned and tilted as the 2D did, the mote at their heart light).
     the Heart of the Moon: the lanterns (a shell foot, a curved pearl-coral stem, a glass bulb dim moonstone or lit gold; their glow
       light; the lighting ring and the label as before).
   Without the painter (or window.__MOONP = 0) each wrapper hands back to the old art. */
(() => {
  const A = typeof MOON_PROPS !== 'undefined' ? MOON_PROPS : null; if (!A) return;
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined', DEF = A.DEF, X2 = A.kitx, XK = () => window.YUG_PROPS.kitx, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u;
  const on = () => !(HAS_W && (window.__MOONP === 0 || window.__BELP === 0)) && HAS_W && window.BELPROPS && window.BELPROPS.kit && window.YUG_PROPS && window.LIB_PROPS;
  const MS = '#A9C8F0', MS_HI = '#E2EEFF', GOLD = '#E8C46A', GOLD_HI = '#FFF0B8', VIO = '#B9A6FF', TIDE_HI = '#7FD8E0', SILVER = '#D9DEE8';
  const INDIGO = [0.18, 0.17, 0.36], PEARL = [0.95, 0.92, 0.95];
  // pearl: a soft white, an iridescent rose and aqua sheen with the angle
  function pearlM(K, u, v, sd, k) { const M = K.M, s = K.vn(u * 7 + sd, v * 7), ir = Math.sin((u * 2 + v * 3) * 3 + s * 3); M.r = PEARL[0] * (0.9 + 0.08 * s) + 0.04 * ir; M.g = PEARL[1] * (0.9 + 0.08 * s) - 0.02 * ir; M.b = PEARL[2] * (0.9 + 0.08 * s) + 0.03 * Math.cos(ir * 2); M.rg = 0.22; M.cc = 0.85; if (k) X2.glowAdd(M, [1, 0.85, 0.95], 0.05 * k); }
  function indigoM(K, u, v, sd) { const M = K.M, g = K.fbm(u * 3 + sd, v * 3), t = 0.8 + 0.35 * g; M.r = INDIGO[0] * t; M.g = INDIGO[1] * t; M.b = INDIGO[2] * t; M.rg = 0.45; M.cc = 0.3; if (K.vn(u * 29, v * 29 + sd) > 0.8) M.ao *= 0.8; }

  /* ======================= the pieces' pictures ======================= */
  Object.assign(DEF, {
    /* the Weighing's obelisk: indigo basalt on a regolith plinth, three rune bands of pale moonstone set across it */
    mwobel: { box: () => [-0.8, -3.9, 0.8, 0.45], paint(K, S, v, L) { const X = XK(), sd = 501;
      X2.rubble(K, S, K.R1(503), 3, 0.7, sd + 9, L);
      K.rbox(S, 0, 0.06, 0.55, 0.34, 0, 0.18, 0.04, (f, u, vv) => X2.regM(K, u * 3, vv * 3, sd, L, { tone: 0.9 })); S.unlock();
      const band = y => { for (let k = 0; k < 3; k++) if (Math.abs(-y - 3.1 * (0.22 + k * 0.24)) < 0.05) return k + 1; return 0; };
      X.plate(K, S, [[0.3, -0.18], [0.42, -0.26], [0.28, -3.16], [0.2, -3.1]], [0.85, 0.35, 0.08], 0.02, (x, y) => { indigoM(K, x * 2, y * 1.3, sd + 1); if (band(y)) { X2.silverM(K, x, y, sd, 0.5); } }); S.unlock();
      X.plate(K, S, [[-0.42, -0.18], [0.3, -0.18], [0.2, -3.1], [-0.26, -3.1]], [-0.12, 1, 0.06], 0.03, (x, y, ao, e) => { indigoM(K, x * 2, y * 1.3, sd); const b = band(y); if (b) { X2.msM(K, x, y, sd + b, 0.25); K.M.ao *= Math.abs(Math.abs(-y - 3.1 * (0.22 + (b - 1) * 0.24)) - 0.05) < 0.012 ? 0.7 : 1; } else if (e > 0.6) { K.M.r *= 1.3; K.M.g *= 1.3; K.M.b *= 1.3; } }); S.unlock();
      X.plate(K, S, [[0.2, -3.1], [0.28, -3.16], [-0.03, -3.48]], [0.6, 0.25, 0.75], 0.01, (x, y) => indigoM(K, x * 2, y * 2, sd + 3)); S.unlock();
      X.plate(K, S, [[-0.26, -3.1], [0.2, -3.1], [-0.03, -3.48]], [-0.3, 0.7, 0.65], 0.01, (x, y) => { indigoM(K, x * 2, y * 2, sd + 4); K.M.r *= 1.3; K.M.g *= 1.3; K.M.b *= 1.3; }); S.unlock();
      K.ink(S, X2.INK[L], 0.42); } },
    /* a scale's basin: a ring of pale regolith lying in the ash, its rim lit, its hollow dark; three sockets for the weights */
    mbasin: { box: () => [-2.1, -1.1, 2.1, 1.1], paint(K, S, v, L) { const X = XK(), sd = 511, R = 1.8;
      K.contact(S, 0, 0.12, R * 1.12, R * 0.52, 0.5);
      X.disc(K, S, 0, 0, R, R * 0.47, (dx, dy, r) => { const M = K.M; if (r > 0.84) { X2.regM(K, dx * 3, dy * 3, sd, L, { tone: 0.95 + 0.15 * (dy < 0 ? 1 : 0) }); X2.pits(K, dx * 2, dy * 2, sd, 5); return; } X2.regM(K, dx * 2, dy * 2, sd + 1, L, { tone: 0.72 }); M.ao *= 0.6 + 0.4 * r; }, { bv: 0.14, dome: -0.3 }); S.unlock();
      for (let k = 0; k < 3; k++) { const a = Math.PI * (1.2 + k * 0.3), x = Math.cos(a) * R * 0.92, y = Math.sin(a) * R * 0.44; X.disc(K, S, x, y, 0.14, 0.08, (dx, dy, r) => { const M = K.M; M.r = 0.1; M.g = 0.1; M.b = 0.16; M.rg = 0.8; M.ao = 0.5 + 0.5 * r; }, { bv: 0.3, dome: -0.5 }); } S.unlock();
      K.ink(S, X2.INK[L], 0.3); } },
    /* the pan: a disc of pale stone, a crescent cut in it, a ring groove; v1 the weighed pan, warm gold stone */
    mpan: { box: () => [-1.6, -0.8, 1.6, 0.8], paint(K, S, v, L) { const X = XK(), sd = 521 + v;
      X.disc(K, S, 0, 0, 1.476, 0.666, (dx, dy, r) => { const M = K.M; X2.regM(K, dx * 3, dy * 3, sd, L, { tone: 1.2 }); if (v) { M.r *= 1.18; M.g *= 1.06; M.b *= 0.72; M.cc = 0.4; X2.glowAdd(M, [1, 0.8, 0.4], 0.06); }
        if (Math.abs(r - 0.67) < 0.02) M.ao *= 0.7; const cx = dx * 1.476, cy = dy * 0.666 / 0.47, inC = Math.hypot(cx + 0.06, cy) < 0.32 && Math.hypot(cx - 0.1, cy) > 0.26; if (inC) { if (v) X2.goldM(K, dx, dy, sd, 0.4); else { M.r = INDIGO[0] * 1.4; M.g = INDIGO[1] * 1.4; M.b = INDIGO[2] * 1.4; M.ao *= 0.75; } } }, { bv: 0.1, dome: 0.15 }); S.unlock();
      K.ink(S, X2.INK[L], 0.35); } },
    /* a weight: a little diamond of stone (v1 of gold) */
    mweight: { box: () => [-0.22, -0.26, 0.22, 0.16], paint(K, S, v, L) { const X = XK(), sd = 531 + v;
      X.plate(K, S, [[0, -0.24], [0.18, 0], [0, 0.15], [-0.18, 0]], [0, 0.7, 0.7], 0.04, (x, y) => { if (v) X2.goldM(K, x * 4, y * 4, sd, 0.5); else { X2.regM(K, x * 4, y * 4, sd, L, { tone: 0.62 }); } }); S.unlock(); K.ink(S, X2.INK[L], 0.4); } },
    /* a moon gate's leaf: a slab of regolith (its silver border, pocks, a crescent cut in its face) */
    mgate: { box: () => [-0.04, -2.8, 2.54, 0.3], paint(K, S, v, L) { const sd = 541 + v;
      K.rbox(S, 1.25, 0.12, 1.25, 0.14, 0, 2.5, 0.06, (f, u, vv) => { X2.regM(K, u * 1.4, vv * 1.4, sd, L, { tone: f === 't' ? 1.1 : 1 }); X2.pits(K, u * 1.3, vv * 1.3, sd, 4.5); if (f !== 'f') return; const ix = Math.abs(u), b = Math.min(1.25 - ix, 2.5 - vv, vv);
        if (Math.abs(b - 0.14) < 0.03) { X2.silverM(K, u * 3, vv * 3, sd, 0.4); return; } const cx = u, cy = vv - 1.5, inC = Math.hypot(cx, cy) < 0.36 && Math.hypot(cx - 0.14, cy) > 0.29; if (inC) { K.M.ao *= 0.55; X2.glowAdd(K.M, X2.E_MS, 0.06); } }); S.unlock();
      K.ink(S, X2.INK[L], 0.4); } },
    /* the Tide Run's seal: a wall of moonstone crystals grown across the passage (five tiles wide) */
    mseal: { box: () => [-2.65, -2.1, 2.65, 0.35], paint(K, S, v, L) { const X = XK(), sd = 551, R = K.R1(553);
      X.lump(K, S, 0, -0.08, 2.5, 0.22, { amp: 0.12, fr: 6, sd, bump: 0.5, leaf: 8, flat: 0.4, mat: (dx, dy, ao, e, nz, wx, wy) => X2.basaltM(K, wx * 2, wy * 2, sd, 'deep') }); S.unlock();
      const cs = []; for (let i = 0; i < 16; i++) { const x = -2.3 + i * 0.3 + (R() - 0.5) * 0.14, h = 0.8 + R() * 0.8 - Math.pow(Math.abs(x) / 2.5, 2) * 0.35; cs.push([x, -0.1 - R() * 0.12, h, (R() - 0.5) * 0.5, i]); } cs.sort((a, b) => a[1] - b[1]);
      for (const [x, y, h, a, i] of cs) X.prism(K, S, x, y, 0.14, 0.12, h * 0.82, h * 0.18, a, (f, q, wt, inTip) => { X2.msM(K, q + i, wt * 4, sd + i, 0.5 + 0.5 * wt, i % 4 === 1 ? X2.VIO_T : null); if (f === 1) { K.M.r *= 0.72; K.M.g *= 0.78; K.M.b *= 0.92; } if (inTip) X2.glowAdd(K.M, X2.E_MS, 0.2); });
      S.unlock(); K.ink(S, X2.INK[L], 0.3); } },
    /* the Last Lamp: a pearl spire on two marble steps, rose bands spiralling it, silver ribs curving up round a glass globe */
    mlamp: { box: () => [-1.2, -4.05, 1.2, 0.55], paint(K, S, v, L) { const sd = 561, hgt = 2.7;
      K.contact(S, 0, 0.05, 1.15, 0.42, 0.55);
      K.rev(S, 0, 0.08, h => h < 0.2 ? 1.0 : 0.78, 0, 0.42, { top: true, mat: (u, h) => { X2.marbM(K, u * 2, h * 2, sd); if (Math.abs(h - 0.19) < 0.02 || Math.abs(h - 0.4) < 0.02) X2.goldM(K, u * 4, h * 4, sd, 0.4); }, capMat: (x) => X2.marbM(K, x * 2, 0, sd + 1) }); S.unlock();
      K.rev(S, 0, 0.08, h => lerp(0.4, 0.24, (h - 0.42) / (hgt - 0.42)), 0.42, hgt, { mat: (u, h) => { pearlM(K, u * 2, h * 1.4, sd, 1); const sp = (u * 1.4 - h * 0.9) % 0.6; if (Math.abs(((sp + 0.6) % 0.6) - 0.3) < 0.04) { K.M.r *= 1.02; K.M.g *= 0.82; K.M.b *= 0.92; } } }); S.unlock();
      K.rev(S, 0, 0.08, () => 0.5, hgt - 0.06, hgt + 0.04, { top: true, mat: (u, h) => pearlM(K, u * 3, h * 3, sd + 2), capMat: x => pearlM(K, x * 3, 0, sd + 3) }); S.unlock();
      const top = -(hgt + 0.6) - 0.08; K.ball(S, 0, top, 0.3, 0.3, (dx, dy) => { const M = K.M; M.r = 0.5; M.g = 0.5; M.b = 0.58; M.rg = 0.08; M.cc = 1; M.mt = 0.1; X2.glowAdd(M, [0.9, 0.85, 0.7], 0.05); }); S.unlock();
      for (const sdx of [-1, -0.35, 0.35, 1]) { const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10, x0 = sdx * 0.42, y0 = -hgt - 0.08; pts.push([lerp(x0, 0, u * u) + sdx * 0.18 * Math.sin(u * Math.PI), lerp(y0, top - 0.6, u)]); } K.tube(S, pts, 0.03, 0.022, (t, s2) => X2.silverM(K, t * 3, s2, sd, 0.4)); } S.unlock();
      K.ball(S, 0, top - 0.62, 0.07, 0.07, () => X2.silverM(K, 0, 0, sd, 0.6)); S.unlock();
      K.ink(S, X2.INK[L], 0.35); } },
    /* a lotus brazier: a dark bowl on the marble, seven petals of pearl and rose opening round it */
    mlotus: { box: () => [-1.05, -1.4, 1.05, 0.5], paint(K, S, v, L) { const X = XK(), sd = 571; K.contact(S, 0, 0.05, 0.9, 0.32, 0.5);
      K.rev(S, 0, 0.04, h => 0.7 - (0.2 - h) * 0.6, 0, 0.2, { top: true, mat: (u, h) => { indigoM(K, u * 3, h * 3, sd); K.M.r *= 1.6; K.M.g *= 1.5; K.M.b *= 1.4; }, capMat: (x) => { const M = K.M; M.r = 0.06; M.g = 0.05; M.b = 0.1; M.rg = 0.6; } }); S.unlock();
      for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) { const a = -Math.PI + (i + 0.5) / 7 * Math.PI + ring * 0.22, L2 = 0.5 - ring * 0.14, x0 = Math.cos(a) * 0.28, y0 = -0.32 + Math.sin(a) * 0.08, x1 = Math.cos(a) * (0.28 + L2 * 0.8), y1 = y0 - L2 * 0.75 + Math.sin(a) * 0.1;
        K.tube(S, [[x0, y0], [(x0 + x1) / 2 + Math.cos(a) * 0.05, (y0 + y1) / 2 - 0.05], [x1, y1]], 0.12 - ring * 0.02, 0.03, (t, s2) => { pearlM(K, t * 2 + i, s2, sd + i); const rose = t * 0.8 + (i % 2) * 0.25; K.M.g *= 1 - 0.18 * rose; K.M.b *= 1 - 0.06 * rose; }); } S.unlock();
      K.ink(S, X2.INK[L], 0.35); } },
    /* the Balance Hall's floating boulder (drawn about its middle): indigo-grey moon rock, pocked, a moonstone crystal in its crown */
    mboulder: { box: () => [-1.3, -1.15, 1.3, 1.0], paint(K, S, v, L) { const X = XK(), sd = 581 + v * 7;
      X.lump(K, S, 0, 0, 1.15, 0.83, { amp: 0.13, fr: 2.4, sd, bump: 0.45, leaf: 7, mat: (dx, dy, ao, e, nz, wx, wy) => { const M = K.M, g = K.fbm(wx * 2 + sd, wy * 2), t = 0.85 + 0.3 * g; M.r = 0.39 * t; M.g = 0.41 * t; M.b = 0.57 * t; M.rg = 0.85; X2.pits(K, wx, wy, sd, 3.6); } }); S.unlock();
      X.prism(K, S, -0.05, -0.42, 0.13, 0.1, 0.42, 0.14, -0.1, (f, q, wt, inTip) => { X2.msM(K, q, wt * 3, sd, 0.8); if (f === 1) { K.M.r *= 0.75; K.M.g *= 0.8; } if (inTip) X2.glowAdd(K.M, X2.E_MS, 0.2); }); S.unlock();
      K.ink(S, X2.INK[L], 0.4); } },
    /* a gravity ring seen face on (the fight turns and tilts it): a silver torus, a bright line along its upper edge */
    mring: { box: () => [-1.95, -1.95, 1.95, 1.95], paint(K, S, v, L) { const sd = 591, pts = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU; pts.push([Math.cos(a) * 1.7, Math.sin(a) * 1.7]); }
      K.tube(S, pts, 0.09, 0.09, (t, s2) => { X2.silverM(K, t * 12, s2, sd, 0.5); if (Math.abs(s2) < 0.25) X2.glowAdd(K.M, X2.E_SIL, 0.08); }); S.unlock(); K.ink(S, X2.INK[L], 0.4); } },
    /* the Heart of the Moon's lantern: a shell foot, a curved stem of pearl coral, a glass bulb (v0 dim moonstone, v1 lit gold) */
    mylant: { box: () => [-1.0, -2.55, 1.15, 0.5], paint(K, S, v, L) { const X = XK(), sd = 601 + v; K.contact(S, 0, 0.05, 0.9, 0.32, 0.5);
      X.lump(K, S, 0, -0.2, 0.62, 0.3, { amp: 0.06, fr: 5, sd, bump: 0.18, leaf: 5, flat: 0.4, mat: (dx, dy, ao, e, nz, wx, wy) => { pearlM(K, wx * 3, wy * 3, sd); const rib = Math.abs(Math.sin(Math.atan2(dy, dx) * 7)); if (rib < 0.2) K.M.ao *= 0.8; } }); S.unlock();
      K.tube(S, [[0, -0.3], [-0.08, -1.2], [0.12, -2.0], [0.45, -2.35]], 0.14, 0.06, (t, s2) => { pearlM(K, t * 4, s2, sd + 1); K.M.g *= 0.9; }); S.unlock();
      const bx = 0.5, by = -1.75, r = 0.48; K.ball(S, bx, by, r, r * 1.12, (dx, dy) => { const M = K.M; if (v) { M.r = 1; M.g = 0.8; M.b = 0.4; M.rg = 0.12; M.cc = 1; X2.glowAdd(M, X2.E_GOLD, 0.55 + 0.3 * (1 - Math.hypot(dx, dy))); } else X2.msM(K, dx * 2, dy * 2, sd, 0.35); }); S.unlock();
      K.ball(S, bx, by - r * 1.05, r * 0.42, r * 0.2, () => pearlM(K, 0, 0, sd + 2)); S.unlock();
      K.ink(S, X2.INK[L], 0.38); } },
  });
  A.PIECES_OF.push([/Weighing/, [['mwobel', 0], ['mbasin', 0], ['mpan', 0], ['mpan', 1], ['mweight', 0], ['mweight', 1], ['mgate', 0]]], [/Tide Run/, [['mseal', 0]]], [/Black Sun Siege/, [['mlamp', 0], ['mlotus', 0]]],
    [/tsukimochi|Great Crater/, [['moonrock', 0, 'ash'], ['moonrock', 1, 'ash']]], [/selenarch|Balance Hall/, [['mboulder', 0, 'deep'], ['mring', 0, 'deep']]], [/ylthmora|Heart of the Moon/, [['mylant', 0, 'castle'], ['mylant', 1, 'castle']]]);

  /* ======================= the trials' parts (20zh calls these; false: it draws its old 2D) ======================= */
  const ql = A.ql, qo = A.qo, P = (c, n, v, x, y, T, o) => A.piece(c, n, v, x, y, T, o);
  const live = () => !!(on() && A.L && A.gpuOK());
  // a soft beam along a quadratic curve (n pieces), a bead of light running along it (u0 its place 0..1, null none)
  function curve(q, ax, ay, cx, cy, bx, by, w, col, a, n, u0, bead) { const at = u => [(1 - u) * (1 - u) * ax + 2 * (1 - u) * u * cx + u * u * bx, (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * cy + u * u * by]; let p0 = at(0);
    for (let i = 1; i <= n; i++) { const p1 = at(i / n); q('beam', p0[0], p0[1], p1[0], p1[1], w, col, a); p0 = p1; } if (u0 != null) { const b = at(u0); q('glow', b[0], b[1], w * 2.4, bead || col, Math.min(1, a * 2.6)); q('glow', b[0], b[1], w * 0.8, '#FFFFFF', Math.min(1, a * 2)); } }
  const ST = {
    // the Weighing's obelisk (its feet at Xs, Ys): the painted stone, its bands kindling gold as the scale takes weight
    wobelisk(c, Xs, Ys, T, pl, t, need) { if (!live() || !P(c, 'mwobel', 0, Xs, Ys, T)) return false; const hgt = T * 3.1;
      for (let k = 0; k < need; k++) { const y = Ys - hgt * (0.22 + k * 0.24), onK = pl.lock || k < pl.w, ww = T * (0.42 - 0.16 * (0.22 + k * 0.24)); if (onK) { qo('glow', Xs - T * 0.05, y, T * 0.75, GOLD, 0.45 + (pl.lock ? 0.15 * Math.sin(t * 3 + k) : 0)); qo('beam', Xs - ww * 0.95, y, Xs + ww * 0.65, y, T * 0.07, GOLD_HI, 0.75); }
        else qo('glow', Xs - T * 0.05, y, T * 0.4, MS, 0.07 + 0.04 * Math.sin(t * 2 + k)); }
      if (pl.lock) qo('glow', Xs - T * 0.03, Ys - hgt - T * 0.2, T * 0.6, GOLD_HI, 0.35 + 0.1 * Math.sin(t * 2.4)); return true; },
    // the Weighing's ground: the threads to the gate, the scales (basin, sinking pan, weights, their light), the gate
    weighing(c, X, o) { if (!live()) return false; const T = X.Tz(), t = o.t, R = o.R * T, gx = X.sx(14.5), gy = X.sy(o.dy + 1);
      if (!A.pic(c, 'mbasin', 0, T, 'ash') || !A.pic(c, 'mpan', 0, T, 'ash')) return false;
      for (const pl of o.plates) { const ax = X.sx(pl.x), ay = X.sy(pl.y), cx = X.sx((pl.x + 14.5) / 2), cy = X.sy((pl.y + o.dy) / 2 + 2), u = (t * (pl.lock ? 0.5 : 0.15) + pl.i * 0.31) % 1;
        curve(ql, ax, ay, cx, cy, gx, gy, Math.max(3, T * (pl.lock ? 0.2 : 0.12)), pl.lock ? GOLD : MS, pl.lock ? 0.3 : 0.08, 10, u, pl.lock ? GOLD_HI : MS_HI); }
      for (const pl of o.plates) { const Xs = X.sx(pl.x), Ys = X.sy(pl.y), sk = pl.sink * T * 0.16, onP = !pl.lock && Math.hypot(o.me.x - pl.x, o.me.y - pl.y) < o.R;
        P(c, 'mbasin', 0, Xs, Ys, T, { L: 'ash' });
        c.save(); c.beginPath(); c.ellipse(Xs, Ys, R * 0.84, R * 0.395, 0, 0, TAU); c.clip(); P(c, 'mpan', pl.lock ? 1 : 0, Xs, Ys + sk, T, { L: 'ash' });
        if (sk > 1) { const g = c.createLinearGradient(0, Ys - R * 0.4, 0, Ys - R * 0.4 + sk * 2.2 + 2); g.addColorStop(0, 'rgba(14,16,30,.5)'); g.addColorStop(1, 'rgba(14,16,30,0)'); c.fillStyle = g; c.fillRect(Xs - R, Ys - R * 0.4, R * 2, sk * 2.2 + 2); } c.restore();
        for (let k = 0; k < o.NEED; k++) { const a = Math.PI * (1.2 + k * 0.3), x = Xs + Math.cos(a) * R * 0.92, y = Ys + Math.sin(a) * R * 0.44, full = pl.lock || k < pl.w; P(c, 'mweight', full ? 1 : 0, x, y + T * 0.04, T, { L: 'ash' }); if (full) qo('glow', x, y - T * 0.05, T * 0.5, GOLD, 0.5); }
        if (pl.lock) ql('glow', Xs, Ys + sk, R * 1.25, GOLD, 0.24 * (pl.lockK || 0) + 0.08 * Math.sin(t * 2), 0.47);
        if (pl.flash > 0) ql('glow', Xs, Ys, R * 1.4, MS_HI, pl.flash * 0.5, 0.47);
        if (onP) { ql('ring', Xs, Ys, R * 1.02, '#FFFFFF', 0.45 + 0.2 * Math.sin(t * 6), T * 0.3, 0.47); ql('glow', Xs, Ys, R * 1.05, MS_HI, 0.12, 0.47); }
        if (!pl.lock) o.label(c, onP ? 'A CALF WILL LEAP · STEP CLEAR!' : `${pl.w}/${o.NEED}`, Xs, Ys + R * 0.72, T * (onP ? 0.26 : 0.32), onP ? '#FFFFFF' : GOLD_HI); }
      ST.gate(c, X, o.dx0, o.dx1, o.dy, o.openK, o.locked, 3, t); return true; },
    // a moon gate: its two painted leaves sliding apart by k (into the walls), a crescent of light per lock above the seam
    gate(c, X, dx0, dx1, dy, k, litN, n, t) { const T = X.Tz(), X0 = X.sx(dx0), X1 = X.sx(dx1), Y0 = X.sy(dy) - T * 1.5, Y1 = X.sy(dy + 1), w = (X1 - X0) / 2, sh = k * w, s = A.pic(c, 'mgate', 0, T, 'ash'); if (!s) return false; const f = T / s.P;
      c.save(); c.beginPath(); c.rect(X0, Y0 - T * 0.4, X1 - X0, Y1 - Y0 + T * 0.6); c.clip();
      const lw = 2.5 * T, sx = w / lw; c.save(); c.translate(X0 - sh, Y1); c.scale(sx, 1); c.drawImage(s.cv, -s.ax * f, -s.ay * f, s.cv.width * f, s.cv.height * f); c.restore();
      c.save(); c.translate(X1 + sh, Y1); c.scale(-sx, 1); c.drawImage(s.cv, -s.ax * f, -s.ay * f, s.cv.width * f, s.cv.height * f); c.restore(); c.restore();
      if (k < 0.6 && live()) for (let i = 0; i < n; i++) { const x = X0 + (X1 - X0) * (i + 1) / (n + 1), y = Y0 + (Y1 - Y0) * 0.42, onL = i < litN, a = 1 - k; qo('glow', x, y, T * 0.65, onL ? GOLD : MS, (onL ? 0.55 : 0.14) * a); qo('ring', x, y, T * 0.2, onL ? '#FFFFFF' : MS_HI, (onL ? 0.7 : 0.25) * a, T * 0.08); }
      if (k > 0 && k < 1 && live()) qo('beam', (X0 + X1) / 2, Y0, (X0 + X1) / 2, Y1, T * 0.4 * k, MS_HI, 0.25 * (1 - k));
      return true; },
    // the Tide Run's seals: a wall of moonstone across each passage (fading as it opens), the thread to its crystal
    tideGates(c, X, o) { if (!live()) return false; const T = X.Tz(), t = o.t;
      for (const gt of o.gates) { const k = gt.k; if (k >= 1) continue; const X0 = X.sx(gt.x0), X1 = X.sx(gt.x1), Yb = X.sy(gt.y + 1), cx = (X0 + X1) / 2;
        if (!P(c, 'mseal', 0, cx, Yb - T * 0.05, (X1 - X0) / 5, { L: 'deep', alpha: 1 - k, sy: 1 - k * 0.4 })) return false;
        qo('glow', cx, Yb - T * 0.8, T * 1.6, MS, (0.3 + 0.08 * Math.sin(t * 3)) * (1 - k)); qo('ring', cx, Yb - T * 0.8, T * 0.28, '#FFFFFF', 0.6 * (1 - k), T * 0.1);
        const m = o.seals[gt.i]; if (m && !m.dead) { const mx = X.sx(m.x), my = X.sy(m.y) - T * 0.8; curve(ql, cx, Yb - T * 0.4, (cx + mx) / 2, Math.min(Yb, my) - T * 0.8, mx, my, Math.max(3, T * 0.1), MS, 0.18, 8, (t * 0.4) % 1, MS_HI); } }
      return true; },
    // the silver tide: its body a feathered wash (as before), its crest, caustics and foam as light (HE-FX 703)
    tide(c, X, o) { if (!live()) return false; const S = o.S, T = X.Tz(), W = X.W(), Hh = X.H(), y = X.sy(S.tideY), t = o.t; if (y > Hh + T * 2) return true;
      const top = y - T * 0.9; c.save(); const gr = c.createLinearGradient(0, top, 0, y + T * 3.5); gr.addColorStop(0, 'rgba(127,216,224,0)'); gr.addColorStop(0.2, 'rgba(100,180,210,.22)'); gr.addColorStop(0.55, 'rgba(60,120,160,.48)'); gr.addColorStop(1, 'rgba(26,52,70,.64)'); c.fillStyle = gr; c.fillRect(0, top, W, Hh - top + 2); c.restore();
      const lf = typeof st !== 'undefined' && st && st.lowFx; qo('quad', 703, W / 2, y, W / 2 + T, 0, 0, T * 0.9, '#BFEAF4', lf ? 0.6 : 0.95, 3, lf ? 0.4 : 1, (W + 2 * T) / T); qo('glow', W / 2, y + T * 1.2, W * 0.7, TIDE_HI, 0.1, 0.25);
      if (!S.done && S.started && y < Hh - 320) o.label(c, '▼ THE TIDE ▼', W - 70, Math.max(150, y - T * 0.4), 12, TIDE_HI); return true; },
    // the Siege's Last Lamp (its feet at Xs, Ys): the painted spire; its light dimming with what the shades have drunk
    lamp(c, Xs, Ys, T, o) { if (!live() || !P(c, 'mlamp', 0, Xs, Ys, T, { L: 'castle' })) return false; const L = o.lamp, t = o.t, k = L.out ? 0 : L.light / 100, top = Ys - T * (2.7 + 0.68);
      if (k > 0) { qo('glow', Xs, top, T * (1.4 + k * 1.6), GOLD, 0.3 + k * 0.4 + 0.06 * Math.sin(t * 3)); qo('glow', Xs, top, T * 0.32, GOLD_HI, 0.6 + 0.35 * k); qo('glow', Xs, top, T * 0.12, '#FFFFFF', 0.8 * k); if (k > 0.3) A.flame && qo('quad', 622, Xs, top - T * 0.08 - T * 0.2 * 0.9, T * 0.2 * 0.55, 0, 0, T * 0.2, GOLD_HI, 0.8 * k, 2.1, 0.6, 0.6); }
      else qo('glow', Xs, top, T * 0.45, VIO, 0.12 + 0.06 * Math.sin(t * 2));
      if (L.out) { o.label(c, 'THE LIGHT IS OUT · STAND HERE', Xs, Ys + T * 0.9, T * 0.27, '#FFFFFF'); if (L.relit > 0) { const n = 24, f = clamp(L.relit / 2.2, 0, 1); for (let i = 0; i <= n * f; i++) { const a = -Math.PI / 2 + i / n * TAU; qo('glow', Xs + Math.cos(a) * T * 0.55, top + Math.sin(a) * T * 0.55, T * 0.12, GOLD_HI, 0.75); } } }
      return true; },
    // a lotus brazier: the painted bowl; charged, a flame of gold; the charge and the hold as arcs of light
    lotus(c, Xs, Ys, T, l, t, label) { if (!live() || !P(c, 'mlotus', 0, Xs, Ys, T, { L: 'castle' })) return false; const ready = l.ch >= 1;
      if (ready) { const fl = 0.85 + 0.15 * Math.sin(t * 13 + l.i); qo('quad', 622, Xs, Ys - T * 0.45 - T * 0.5 * 0.9, T * 0.5 * 0.55 * fl, 0, 0, T * 0.5 * fl, GOLD, 0.95, l.i + 0.3, 0.6, 0.4); qo('glow', Xs, Ys - T * 0.7, T * 1.3, GOLD, 0.45 + 0.2 * Math.sin(t * 5 + l.i)); }
      const n = 28, f = Math.min(1, l.ch); for (let i = 0; i <= n * f; i++) { const a = -Math.PI / 2 + i / n * TAU; qo('glow', Xs + Math.cos(a) * T * 0.95, Ys + Math.sin(a) * T * 0.36, T * (ready ? 0.14 : 0.1), ready ? GOLD_HI : GOLD, ready ? 0.55 : 0.3); }
      if (l.hold > 0) { const m = 20, h = clamp(l.hold / 0.5, 0, 1); for (let i = 0; i <= m * h; i++) { const a = -Math.PI / 2 + i / m * TAU; qo('glow', Xs + Math.cos(a) * T * 0.45, Ys - T * 0.8 + Math.sin(a) * T * 0.45, T * 0.13, '#FFFFFF', 0.8); } }
      if (ready) label(c, 'FLARE', Xs, Ys + T * 0.75, T * 0.28, GOLD_HI); return true; },
    // the Siege's ground: the lamp's pool, the threads the shades drink, each lotus's reach (charged) or its flare
    siegeGround(c, X, o) { if (!live()) return false; const T = X.Tz(), t = o.t, L = o.lamp, S = o.S, k = L.out || S.done ? (S.done ? 1 : 0) : L.light / 100;
      if (k > 0) { const Xs = X.sx(L.x), Ys = X.sy(L.y); ql('glow', Xs, Ys, T * 6.5, GOLD, 0.22 * k, 0.58); ql('glow', Xs, Ys, T * 2.6, GOLD_HI, 0.18 * k, 0.58); }
      if (!L.out) { const lx = X.sx(L.x), ly = X.sy(L.y) - T * 3.3; for (const m of S.mobs) if (!m.dead && m.drink) { const mx = X.sx(m.x), my = X.sy(m.y) - T * 0.7; curve(qo, lx, ly, (lx + mx) / 2, Math.min(ly, my) - T, mx, my, m.herald ? T * 0.22 : T * 0.12, GOLD_HI, 0.3 + 0.15 * Math.sin(t * 9 + m.x), 8, (t * 1.3 + m.x) % 1, '#FFFFFF'); } }
      for (const l of o.lotus) { if (l.ch < 1 && l.flareT <= 0) continue; const Xs = X.sx(l.x), Ys = X.sy(l.y), R = o.FLARE_R * T;
        if (l.flareT > 0) { ql('glow', Xs, Ys, R * (1.2 - l.flareT * 0.2), GOLD, l.flareT * 0.45, 0.55); ql('ring', Xs, Ys, R * (1.05 - l.flareT * 0.3), GOLD_HI, l.flareT * 0.6, T * 0.5, 0.55); }
        else { ql('ring', Xs, Ys, R, GOLD_HI, 0.22 + 0.08 * Math.sin(t * 3 + l.i), T * 0.3, 0.55); ql('glow', Xs, Ys, R, GOLD, 0.06, 0.55); } }
      return true; },
  };
  A.stage = ST;
  // the gravity geodes' reach (20zi's geodesExtra): rings of pale light drifting in toward the geode (HE-FX 704)
  A.pullRing = (X, x, y, R, t) => { if (!live() || !A.L || A.L.X !== X) return false; const T = X.Tz(), Xs = X.sx(x), Ys = X.sy(y); ql('quad', 704, Xs, Ys, R * T, 0, 0, R * T * 0.55, VIO, 0.85, (x * 3.1 + y) % 7, 0.55, 0.15); return true; };

  /* ======================= the arenas' standing pieces ======================= */
  const STATS = { tsukimochi: 0, selenarch: 0, ylthmora: 0, fallback: 0 };
  // the Great Crater's rim: the Mare's painted boulders (their variant from p.i, their size p.s)
  function crRock(c, FX, p, X, Y, T) { const v = (p.i | 0) % 4; return P(c, 'moonrock', v % 2, X, Y, T * (p.s || 1) * 0.8, { L: 'ash', flip: v >= 2 }); }   // (0.8: the picture inside the fight's prop box (propKeep), so its contact shadow is never cut)
  // the Balance Hall's floating boulder: its shadow and tether as before, the painted rock bobbing at its height, the vein's light
  const hr = i => ((Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1 + 1) % 1;
  function slBoulder(c, FX, p, X, Y, T, t) { const M = FX.mem || {}, lift = (M.lift || 0) * (2.5 + hr(p.i) * 2.5), z = 1.1 + Math.sin(t * 0.55 + p.i * 1.7) * 0.28 + lift, sc = p.s || 1, r = sc * T * 1.15, yy = Y - z * T, s = A.pic(c, 'mboulder', p.i % 2 ? 1 : 0, T * sc, 'deep'); if (!s) return false;
    c.save(); const g = c.createRadialGradient(X, Y, 0, X, Y, r * 0.9 / (1 + z * 0.2)); g.addColorStop(0, 'rgba(5,5,15,.22)'); g.addColorStop(1, 'rgba(5,5,15,0)'); c.fillStyle = g; c.translate(X, Y); c.scale(1, 0.34); c.translate(-X, -Y); c.fillRect(X - r, Y - r, r * 2, r * 2); c.restore();
    A.put(c, s, X, yy, T * sc); if (live()) { qo('beam', X, Y - T * 0.1, X, yy + r * 0.6, T * 0.05, MS, 0.12); qo('glow', X - r * 0.05, yy - r * 0.55, r * 0.7, MS_HI, 0.25 + 0.08 * Math.sin(t * 1.3 + p.i)); } return true; }
  function slRing(c, FX, p, X, Y, T, t) { const s = A.pic(c, 'mring', 0, T, 'deep'); if (!s) return false; const z = 2.6 + Math.sin(t * 0.4 + p.i * 2) * 0.2, cx = X, cy = Y - z * T;
    if (live()) qo('glow', cx, cy, T * 2.4, MS, 0.3);
    for (let k = 0; k < 2; k++) { const rot = t * (0.3 + k * 0.17) * (p.i ? 1 : -1) + k * 1.2, rx = T * (1.7 - k * 0.35), ry = rx * (0.35 + 0.3 * Math.abs(Math.sin(t * 0.25 + k + p.i))), f = rx / (1.7 * T); c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(f, f * ry / rx); A.put(c, s, 0, 0, T); c.restore(); }
    if (live()) { qo('glow', cx, cy, T * 0.9, MS_HI, 0.7); qo('glow', cx, cy, T * 0.16, '#FFFFFF', 0.95); } else { c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(cx, cy, T * 0.14, 0, TAU); c.fill(); } return true; }
  // the Heart of the Moon's lantern: the painted foot, stem and bulb (dim or lit), its light, the lighting ring and the label as 20zm
  function ymLantern(c, FX, p, X, Y, T, t) { const M = FX.mem, Ln = M && M.lan ? M.lan[p.i] : { lit: 0, ch: 0, on: false }, lit = Ln.lit || 0, ecl = !!(M && M.ecl), pu = 0.5 + 0.5 * Math.sin(t * 3 + p.i);
    if (!P(c, 'mylant', lit > 0.5 ? 1 : 0, X, Y, T, { L: 'castle' })) return false; const bx = X + T * 0.5, by = Y - T * 1.75, r = T * 0.48;
    if (live()) { if (lit > 0.02) { ql('glow', X, Y - T * 0.2, T * 4.2, GOLD, 0.3 * lit, 0.5); qo('glow', bx, by, r * 4.0, GOLD_HI, 0.5 * lit); qo('glow', bx, by, r * 0.6, '#FFFFFF', 0.7 * lit); }
      if (ecl && !Ln.on) qo('glow', bx, by, r * 3.2, MS_HI, 0.22 + 0.18 * pu); }
    if (Ln.ch > 0) { c.save(); c.lineWidth = Math.max(3, T * 0.16); c.strokeStyle = 'rgba(10,14,28,.5)'; c.beginPath(); c.arc(X, Y - T * 0.1, T * 1.35, 0, TAU); c.stroke(); c.strokeStyle = GOLD_HI; c.beginPath(); c.arc(X, Y - T * 0.1, T * 1.35, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, Ln.ch / 0.6)); c.stroke(); c.restore(); }
    if (ecl && !Ln.on) { c.save(); c.font = `900 ${Math.round(Math.max(10, T * 0.55))}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(8,8,20,.82)'; c.strokeText('LANTERN', X, Y - T * 3.1); c.fillStyle = GOLD_HI; c.fillText('LANTERN', X, Y - T * 3.1); c.restore(); }
    return true; }
  function wrap() { const FD = typeof FIEND_DEFS !== 'undefined' ? FIEND_DEFS : null; if (!FD) return;
    const W = (id, fns) => { const D = FD[id]; if (!D || typeof D.drawProp !== 'function' || D.drawProp.__moonA) return; const od = D.drawProp; const f = function (c, FX, p, Xs, Ys, T, t) { const fn = p && fns[p.kind]; if (on() && fn) { try { if (fn(c, FX, p, Xs, Ys, T, t || 0)) { STATS[id]++; return; } } catch (e) {} STATS.fallback++; } return od.apply(this, arguments); }; f.__moonA = 1; D.drawProp = f; };
    W('tsukimochi', { rock: crRock }); W('selenarch', { boulder: slBoulder, gravring: slRing }); W('ylthmora', { lantern: ymLantern }); }
  wrap(); if (typeof setTimeout === 'function') setTimeout(wrap, 0);
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.moon; if (Rf && !Rf.__moonA) { Rf.__moonA = 1; const op = Rf.preload; Rf.preload = function (Pp) { try { wrap(); } catch (e) {} return op ? op.apply(this, arguments) : []; }; } } catch (e) {}
  const API = { wrap, get stats() { return Object.assign({}, STATS); } };
  A.arena = API; if (HAS_W) window.MOON_ARENA = API;
})();
