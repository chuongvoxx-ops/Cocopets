/* ---------- v481 CE: the Sea of Fallen Colours' pieces (Rift 10): the prism crystals, the trials' pieces, the arenas' standing props ----------
   Painted once with BELPROPS.kit in COL_PROPS's materials (20zo3) and lit by the GPU painter (CE-FX 851..855, glows) in the rift's one
   ground pass and its over pass (COL_PROPS.onGround / onOver / beforeGround: no pass of their own).
   The prism crystals (MON prismcrystal, 20zo: still, aggro-less, broken by the pet): a cluster of three clear crystals on a mound of the
   land's sand, painted (no dashed lines: the monster's picture through MP.prismcrystal while the painter and the GPU are there); on the
   floor the six TRUE lines its beams will run along (m.rot: the 2D drew them at 0 always) as faint bands of their six colours with sparks
   running outward (CE-FX 853 mode 1); its heart's colour turning, brighter as it takes blows (charging); when it breaks, six beams fire
   along those lines (CE-FX 854: a white-hot core in each colour, a rainbow fringe, gone in under half a second, as the 2D's 0.35 s
   hit window) and a burst; its broken stump and shards lie where it stood for a while (painted, fading). The beams' damage, lines, length
   (9) and width (1.1) are 20zo's (prismBurst), untouched.
   The trials (20zn, COL_STAGES) through hooks at the top of their pieces' drawing (COL.gl.*; the old 2D whenever a hook returns false):
     the glass gates (the Painted Horde's and the Three Lenses'): two painted panes of glass in frames of bleached stone sliding apart into
       the walls, a rainbow in their edges, a light for each lock (lit / unlit) on the GPU;
     the fonts of colour (the Horde): a basin of grey stone brimming with its colour, the pool glowing, drops of it rising (GPU); yours ringed
       in its colour; the painted monsters' rings (each its colour, yours brighter) and the pet's own colour as rings of light laid over the
       sand (CE-FX 855 mode 2);
     the lenses (the Three Lenses): a crystal lens in a ring of pale gold on a glass post, painted unlit and lit in each lens's colour; its
       catches as lights round the ring; the spot to stand in and the line through the lens as light (no dashes);
     the Colourfall: the sigil of twelve petals as light on the floor (filling with the caught colours), the true colours as orbs of light
       with their closing ring, the falling colour's circles as even tells with their true edge (CE-FX 855) and its stains as iridescent
       pools (855 mode 1).
   The arenas (FIEND_DEFS[id].drawProp wrapped at run time; the boss files untouched): the Bleached Cove's and the Refracting Lagoon's rings
   of props painted with the lands' pictures, their light on the GPU; other kinds (Chromatica's beacons) pass through untouched.
   Without the painter or the GPU (or window.__COLP = 0) every hook hands back to the old art. */
(() => {
  const A = typeof COL_PROPS !== 'undefined' ? COL_PROPS : null; if (!A || typeof COL === 'undefined') return;
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined', DEF = A.DEF, X2 = A.kitx, XK = () => window.YUG_PROPS.kitx, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const on = () => !(HAS_W && (window.__COLP === 0 || window.__BELP === 0)) && HAS_W && window.BELPROPS && window.BELPROPS.kit && window.YUG_PROPS;
  const live = () => !!(on() && A.gpuOK() && A.L);
  const HUE = COL.HUE, UNSEEN = COL.UNSEEN, UNSEEN2 = COL.UNSEEN2, HUEF = X2.HUEF;
  const STATS = { crystals: 0, lines: 0, fired: 0, beams: 0, remains: 0, gate: 0, fonts: 0, lenses: 0, rings: 0, fall: 0, tells: 0, stains: 0, arena: 0, fallback: 0 };
  const LOF = () => (A.L && A.L.L) || 'gry';
  const gt = () => { const L = A.L; return L && L.X && L.X.g ? L.X.g.t : (typeof performance !== 'undefined' ? performance.now() / 1000 : 0); };
  const MM = K => K.M;

  /* ======================= the pictures ======================= */
  const BEAM_L = 9, BEAM_W = 1.1, CR_R = 0.55;   // (20zo's prismBurst: its beams' reach and width; the crystal's radius)
  /* the prism crystal: v0 whole (three clear crystals on a mound of the land's sand), v1 broken (its stump, shards lying round it) */
  DEF.prismcrystal = { box: () => [-0.95, -1.75, 0.95, 0.42], el: 'light', hp: 1, nv: 2,
    paint(K, S, v, L) { const X = XK(), sd = 811 + v * 7, W = [0.92, 1.0, 1.0];
      K.contact(S, 0, 0.03, 0.62, 0.2, 0.5);
      X.lump(K, S, 0, -0.04, 0.48, 0.18, { amp: 0.18, fr: 3, sd, bump: 0.5, leaf: 9, flat: 0.55, mat: (dx, dy, ao, e, nz, wx, wy) => { X2.sandM(wx * 3, wy * 3, sd, L, 0.95); const M = K.M; M.cc = 0.5; M.rg = 0.3; } }); S.unlock();
      const mk = (x, r, h, tip, a, s2, al) => { X.prism(K, S, x, -0.04, r, r * 0.8, h, tip, a, (f, q, wt) => { X2.glassM(W, 0.25, q, wt * 3, s2, 0.1 + 0.18 * wt); const M = K.M; if (f < 0) { M.r += 0.22; M.g += 0.24; M.b += 0.24; } else if (f > 0) { M.r *= 0.7; M.g *= 0.78; M.b *= 0.82; X2.glowAdd(M, X2.hueAt(wt + s2 * 0.1), 0.1); } if (Math.abs(q + 0.5) < 0.06 && f <= 0) { M.r += 0.35; M.g += 0.35; M.b += 0.35; } }, { flat: 0.25, alpha: al || 0.94 }); S.unlock(); };
      if (!v) { mk(-0.24, 0.13, 0.46, 0.18, -0.3, sd + 1); mk(0.24, 0.12, 0.4, 0.17, 0.35, sd + 2); mk(0.02, 0.19, 0.78, 0.3, 0.02, sd + 3); mk(-0.08, 0.07, 0.22, 0.1, -0.1, sd + 4); }
      else { mk(0.02, 0.19, 0.18, 0.06, 0.02, sd + 3); mk(-0.24, 0.12, 0.12, 0.05, -0.3, sd + 1);
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4, d = 0.32 + 0.12 * (i % 2), x = Math.cos(a) * d, y = -0.02 + Math.sin(a) * d * 0.35, l = 0.12 + 0.05 * (i % 3), b = a + 1.2; X.plate(K, S, [[x - Math.cos(b) * l, y - Math.sin(b) * l * 0.4], [x + Math.cos(b) * l * 0.3, y - 0.05], [x + Math.cos(b) * l, y + Math.sin(b) * l * 0.4], [x, y + 0.04]], [0.2, 1, 0.6], 0.02, () => { X2.glassM(HUEF[i], 0.6, x, y, sd + i, 0.16); }, { alpha: 0.9 }); } S.unlock(); }
      X2.inkB(K, S, X2.INK[L], 0.32); if (!v) X2.softIn(S, 0.02, -0.55, 0.7, [1, 1, 1], 0.18); } };
  /* a font of colour (the Painted Horde): a round basin of grey stone, brimming with one colour (v 0 red, 1 yellow, 2 blue) */
  const FONT_C = [COL.R, COL.Y, COL.B].map(h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; });
  DEF.colfont = { box: () => [-1.25, -1.1, 1.25, 0.45], el: 'water', hp: 99, nv: 3,
    paint(K, S, v, L) { const sd = 831 + v * 5, X = XK(), col = FONT_C[v % 3];
      K.contact(S, 0, 0.05, 1.1, 0.36, 0.45);
      K.rev(S, 0, 0.04, h => h < 0.12 ? 0.82 : lerp(0.82, 0.98, (h - 0.12) / 0.34), 0, 0.46, { mat: (u, h) => { X2.rockM(u * 2.5, h * 3, sd, 1.15); const M = K.M; if (Math.abs(h - 0.3) < 0.03) M.ao *= 0.7; if (h > 0.42) { M.r *= 1.12; M.g *= 1.12; M.b *= 1.12; } } }); S.unlock();
      X.disc(K, S, 0, -0.44, 0.9, 0.3, (dx, dy, r) => { const M = K.M; if (r > 0.86) { X2.rockM(dx * 3, dy * 3, sd + 1, 1.25); return; } M.r = col[0] * 0.7; M.g = col[1] * 0.7; M.b = col[2] * 0.7; M.rg = 0.06; M.cc = 1; X2.glowAdd(M, col, 0.3 + 0.2 * (1 - r)); if (Math.abs(r - 0.55) < 0.03) { M.r += 0.2; M.g += 0.2; M.b += 0.2; } }, { bv: 0.12, dome: -0.2 }); S.unlock();
      X2.inkB(K, S, X2.INK[L], 0.4); X2.softIn(S, 0, -0.5, 1.0, col, 0.22, 0.4); } };
  /* a pane of the glass gates: glass in a frame of bleached stone (w x 2.5 tiles; its foot line at 0, its left edge at 0); the rainbow in its edge */
  DEF.colpane = { box: () => [-0.08, -2.62, 2.58, 0.08], el: 'light', hp: 99, nv: 1,
    paint(K, S, v, L) { const X = XK(), sd = 851, w = 2.5, h = 2.5;
      X.plate(K, S, [[0.04, -0.02], [w - 0.04, -0.02], [w - 0.04, -h + 0.04], [0.04, -h + 0.04]], [0.05, 1, 0.08], 0.06, (x, y, ao, e) => { const g = clamp((x / w) * 0.5 - (y / h) * 0.5, 0, 1); X2.glassM(X2.E_GLASS, 0.3 + 0.4 * g, x, y, sd, 0.1); const M = K.M; M.r += 0.36 * (1 - g); M.g += 0.38 * (1 - g); M.b += 0.38 * (1 - g); if (e > 0.3) { const hc = X2.hueAt(x * 0.35 - y * 0.12); M.r = lerp(M.r, hc[0], 0.45 * e); M.g = lerp(M.g, hc[1], 0.45 * e); M.b = lerp(M.b, hc[2], 0.45 * e); X2.glowAdd(M, hc, 0.08 * e); }
        if (Math.abs((x - 0.6) + (y + 0.5) * 0.4) < 0.04 && y < -0.3 && y > -2.1) { M.r += 0.35; M.g += 0.35; M.b += 0.35; } }, { alpha: 0.8 }); S.unlock();
      for (const [x0, y0, x1, y1] of [[0, 0.02, w, 0.02], [0, -h, w, -h], [0, 0.02, 0, -h], [w, 0.02, w, -h]]) { K.tube(S, [[x0, y0], [x1, y1]], 0.07, 0.07, (t, s2) => X2.boneM(t * 6, s2, sd + 3, 0.98)); } S.unlock();
      X2.inkB(K, S, X2.INK[L], 0.4); } };
  /* a lens (the Three Lenses): a disc of crystal in a ring of pale gold on a post of glass (v0 unlit; v1..3 lit in the lenses' colours) */
  const LENS_C = [null, COL.R, COL.B, COL.Y].map(h => { if (!h) return [0.78, 0.93, 0.96]; const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; });
  DEF.collens = { box: () => [-1.3, -3.25, 1.3, 0.42], el: 'light', hp: 99, nv: 4,
    paint(K, S, v, L) { const X = XK(), sd = 871 + v * 3, col = LENS_C[v % 4], cy = -2.0, R = 1.05;
      K.contact(S, 0, 0.04, 0.85, 0.3, 0.5);
      X.lump(K, S, 0, -0.05, 0.42, 0.18, { amp: 0.18, fr: 3, sd, bump: 0.5, leaf: 9, flat: 0.5, mat: (dx, dy, ao, e, nz, wx, wy) => X2.boneM(wx * 3, wy * 3, sd, 0.95) }); S.unlock();
      K.tube(S, [[0, -0.12], [0, cy + R * 0.9]], 0.09, 0.075, (t, s2) => { X2.glassM(X2.E_GLASS, 0.5, t * 3, s2, sd + 1, 0.06); const M = K.M; M.r += 0.2; M.g += 0.24; M.b += 0.26; if (s2 < -0.4 && s2 > -0.65) { M.r += 0.3; M.g += 0.3; M.b += 0.3; } }, { alpha: 0.95 }); S.unlock();
      X.disc(K, S, 0, cy, R * 0.94, R * 0.94, (dx, dy, r) => { X2.glassM(col, v ? 0.75 : 0.35, dx, dy, sd + 2, v ? 0.35 : 0.08); const M = K.M; M.r += v ? 0.1 : 0.3; M.g += v ? 0.1 : 0.34; M.b += v ? 0.1 : 0.36; if (Math.hypot(dx + 0.35, dy + 0.35) < 0.22) { M.r += 0.45; M.g += 0.45; M.b += 0.45; } }, { bv: 0.35, dome: 0.3 }); S.unlock();
      const ring = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; ring.push([Math.cos(a) * R, cy + Math.sin(a) * R]); }
      K.tube(S, ring, 0.075, 0.075, (t, s2) => { K.brass(t * 9, s2, 0.9, sd + 4, 0.5); }); S.unlock();
      X2.inkB(K, S, X2.INK[L], 0.4); if (v) X2.softIn(S, 0, cy, 1.4, col, 0.25); } };
  for (const [nm, v] of [['prismcrystal', 0], ['prismcrystal', 1]]) A.EXTRA.push([nm, v]);
  A.PIECES_OF.push([/Painted Horde/, [['colfont', 0], ['colfont', 1], ['colfont', 2], ['colpane', 0]]], [/Three Lenses/, [['collens', 0], ['collens', 1], ['collens', 2], ['collens', 3], ['colpane', 0]]]);
  A.PIECES_OF.push([/grisaille/, [['bleachcoral', 0], ['bleachcoral', 1], ['driftwood', 0], ['greyrock', 0], ['greyrock', 1], ['prismshard', 0], ['prismshard', 1], ['prismshard', 2], ['prismshard', 3]]], [/xelvara/, [['glasscoral', 0], ['glasscoral', 1], ['glasscoral', 2], ['glasscoral', 3], ['prismspire', 0], ['prismspire', 1], ['lightkelp', 0], ['lightkelp', 1], ['crystalarch', 0], ['crystalarch', 1], ['glassurchin', 0]]]);
  const P = (c, n, v, x, y, T, o) => A.piece(c, n, v, x, y, T, o);

  /* ======================= the prism crystals ======================= */
  // (each land its own picture: the monster's picture cache keys by its colour, so the crystal's colour carries the land in its last digit)
  const MONC = typeof MON !== 'undefined' && MON.prismcrystal; if (MONC) { const base = MONC.color || '#C8EEF4'; try { Object.defineProperty(MONC, 'color', { configurable: true, enumerable: true, get: () => { if (!on()) return base; const L = LOF(); return L === 'ref' ? '#C8EEF5' : L === 'dep' ? '#C8EEF6' : base; }, set: () => {} }); } catch (e) {} }
  const MPo = DunArt.MP.prismcrystal;
  DunArt.MP.prismcrystal = function (c, r, ph, o) { if (!on() || !A.gpuOK()) return MPo.apply(this, arguments); const L = o && o.color === '#C8EEF5' ? 'ref' : o && o.color === '#C8EEF6' ? 'dep' : 'gry', T = r / CR_R, B = A.base, PT = B && T <= B * 1.1 && T >= B * 0.5 ? B : Math.round(T), s = A.sprite('prismcrystal', 0, PT, L); if (!s) return MPo.apply(this, arguments);
    const f = T / s.P; c.drawImage(s.cv, -s.ax * f, r * 0.5 - s.ay * f, s.cv.width * f, s.cv.height * f); STATS.crystals++; };
  const CRY = new Map(), FIRE = [], REM = [];
  function track(X) { const seen = new Set(); for (const m of X.mons || []) { if (m.type !== 'prismcrystal') continue; seen.add(m); let q = CRY.get(m); if (!q) { q = { m, x: m.x, y: m.y, rot: m.rot || 0, ph: Math.random() * TAU, hit: 0, hp: m.hp }; CRY.set(m, q); }
      if (m.hp < q.hp) { q.hit = 1; q.hp = m.hp; } if (m.dead && !q.done) { q.done = true; fire(q); } }
    for (const [m, q] of CRY) if (!seen.has(m)) { if (!q.done && (m.dead || m.hp <= 0)) fire(q); CRY.delete(m); } }
  function fire(q) { STATS.fired++; if (FIRE.length < 12) FIRE.push({ x: q.x, y: q.y, rot: q.rot, t: 0, life: 0.45 }); if (REM.length < 16) REM.push({ x: q.x, y: q.y, t: 0, life: 12 }); }
  let lastT = 0;
  function tick() { const t = gt(), dt = clamp(t - lastT, 0, 0.1); lastT = t; for (const q of CRY.values()) q.hit = Math.max(0, q.hit - dt * 1.5); for (let i = FIRE.length - 1; i >= 0; i--) { FIRE[i].t += dt; if (FIRE[i].t > FIRE[i].life) FIRE.splice(i, 1); } for (let i = REM.length - 1; i >= 0; i--) { REM[i].t += dt; if (REM[i].t > REM[i].life) REM.splice(i, 1); } }
  // (a stage of its own each time: what the last one tracked is let go when the stage changes or closes)
  let curX = null; const forget = () => { CRY.clear(); FIRE.length = 0; REM.length = 0; curX = null; };
  try { if (typeof DunWorld !== 'undefined' && DunWorld.dropProps && !DunWorld.dropProps.__colp3) { const od = DunWorld.dropProps, f = function () { try { return od.apply(this, arguments); } finally { forget(); } }; for (const k in od) f[k] = od[k]; f.__colp3 = 1; DunWorld.dropProps = f; } } catch (e) {}
  // the floor: the six lines where its beams will run (true to m.rot), its pool of turning colour; under everything standing
  A.onGround.push((Q, X) => { if (!on()) return 0; if (X !== curX) { forget(); curX = X; } track(X); tick(); if (!CRY.size && !FIRE.length) return 0; const T = X.Tz(), W = X.W(), Hh = X.H(), t = gt(), lf = typeof st !== 'undefined' && st && st.lowFx; let n = 0;
    for (const q of CRY.values()) { const m = q.m; if (m.dead || (X.isExp && !X.isExp(m.x, m.y))) continue; const Xs = X.sx(m.x), Ys = X.sy(m.y); if (Xs < -T * 10 || Xs > W + T * 10 || Ys < -T * 10 || Ys > Hh + T * 10) continue; const ch = clamp(1 - m.hp / (m.maxhp || 1), 0, 1);   // (only where the floor is explored, as the crystal itself is drawn)
      // (as the 2D's: short marks of its six colours pointing the way out; the whole lines, faint, once the pet is near or it is struck: line them up)
      const me = X.me, near = me ? clamp(1 - (Math.hypot(me.x - m.x, me.y - m.y) - 3) / 3, 0, 1) : 0, full = Math.max(near, ch > 0 ? 1 : 0, q.hit), Lw = lerp(2.2, BEAM_L, full), k = (0.5 + 0.25 * ch + 0.3 * q.hit) * (lf ? 0.7 : 1);
      for (let i = 0; i < 6; i++) { const a = q.rot + i / 6 * TAU, c0 = 0.6, L2 = (Lw - c0) * T / 2, mx = Xs + Math.cos(a) * (c0 * T + L2), my = Ys + Math.sin(a) * (c0 * T + L2), dx = Math.cos(a) * L2, dy = Math.sin(a) * L2, w = BEAM_W * T * lerp(0.2, 0.42, full); Q.quad(853, mx, my, dx, dy, -Math.sin(a) * w, Math.cos(a) * w, HUE[i], k * lerp(1, 0.75, full), 100 + i * 7 + (q.ph * 3 | 0), 0, (Lw - c0) / (BEAM_W * lerp(0.4, 0.84, full))); n++; STATS.lines++; }
      const hc = X2.hexOf(X2.hueAt(t * 0.15 + q.ph)); Q.glow(Xs, Ys, T * (1.0 + 0.3 * ch), hc, 0.16 + 0.12 * ch + 0.15 * q.hit, 0.45); n++; }
    return n; });
  // over the pieces: its heart's light (turning, brighter as it is struck), the beams firing, the burst
  A.onOver.push((Q, X) => { if (!on() || (!CRY.size && !FIRE.length)) return 0; const T = X.Tz(), W = X.W(), Hh = X.H(), t = gt(); let n = 0;
    for (const q of CRY.values()) { const m = q.m; if (m.dead || (X.isExp && !X.isExp(m.x, m.y))) continue; const Xs = X.sx(m.x), Ys = X.sy(m.y) - T * 0.55; if (Xs < -T * 3 || Xs > W + T * 3 || Ys < -T * 3 || Ys > Hh + T * 3) continue; const ch = clamp(1 - m.hp / (m.maxhp || 1), 0, 1), hc = X2.hexOf(X2.hueAt(t * 0.3 + q.ph));
      Q.glow(Xs, Ys, T * (0.6 + 0.25 * ch + 0.3 * q.hit), hc, 0.3 + 0.25 * ch + 0.3 * q.hit); Q.glow(Xs, Ys - T * 0.1, T * 0.16, '#FFFFFF', 0.4 + 0.3 * q.hit); n += 2; }
    for (const f of FIRE) { const u = f.t / f.life, Xs = X.sx(f.x), Ys = X.sy(f.y); for (let i = 0; i < 6; i++) { const a = f.rot + i / 6 * TAU, L2 = BEAM_L * T * Math.min(1, u * 6 + 0.25), dx = Math.cos(a) * L2 / 2, dy = Math.sin(a) * L2 / 2, w = BEAM_W * T * 0.6; Q.quad(854, Xs + dx, Ys + dy - T * 0.3, dx, dy, -Math.sin(a) * w, Math.cos(a) * w, HUE[i], 1, i * 3.1, u, 0); n++; STATS.beams++; }
      Q.glow(Xs, Ys - T * 0.4, T * (1.2 + u * 1.5), '#FFFFFF', 0.5 * (1 - u)); Q.ring(Xs, Ys, T * (0.6 + u * 2.6), '#FFFFFF', 0.3 * (1 - u), T * 0.25, 0.45); n += 2; }
    return n; });
  // the broken stump and its shards lying where it stood (painted, fading out after a while)
  A.beforeGround.push((c, X) => { if (!on() || !REM.length) return; const T = X.Tz(); for (const r of REM) { const a = Math.min(1, (r.life - r.t) / 2); P(c, 'prismcrystal', 1, X.sx(r.x), X.sy(r.y) + T * CR_R * 0.5, T, { alpha: a }); STATS.remains++; } });

  /* ======================= the trials' pieces (20zn) ======================= */
  COL.gl = COL.gl || {};
  // the glass gates: two painted panes sliding apart into the walls (clipped as the 2D's), the locks' lights on the GPU
  COL.gl.gate = (c, X, dx0, dx1, dy, k, lit, n, cols) => { if (!live()) return false; const T = X.Tz(), X0 = X.sx(dx0), X1 = X.sx(dx1), Y1 = X.sy(dy + 1), w = (X1 - X0) / 2, sh = k * w, wt = w / T;
    c.save(); try { c.beginPath(); c.rect(X0, Y1 - T * 2.7, X1 - X0, T * 2.8); c.clip(); const sc = wt / 2.5;
      if (!P(c, 'colpane', 0, X0 - sh, Y1, T, { sx: sc })) return false; P(c, 'colpane', 0, X1 + sh, Y1, T, { sx: -sc }); } finally { c.restore(); }
    if (k < 0.6) { const t = gt(); for (let i = 0; i < n; i++) { const x = X0 + (X1 - X0) * (i + 1) / (n + 1), y = Y1 - T * 1.4, on2 = i < lit, col = cols ? cols[i] : '#FFFFFF'; A.qo('glow', x, y, T * (on2 ? 0.75 : 0.35), on2 ? col : '#DDEFF4', (on2 ? 0.5 + 0.1 * Math.sin(t * 3 + i) : 0.12) * (1 - k)); A.qo('glow', x, y, T * 0.14, on2 ? '#FFFFFF' : '#BFD8E0', (on2 ? 0.7 : 0.25) * (1 - k)); } }
    STATS.gate++; return true; };
  // a font of colour: its basin painted; its pool's light, drops rising, yours ringed in its colour (no dashes)
  const FONT_V = { R: 0, Y: 1, B: 2 };
  COL.gl.font = (c, Xs, Ys, T, f, col, on2, want, t) => { if (!live()) return false; if (!P(c, 'colfont', FONT_V[f.k] || 0, Xs, Ys - T * 0.3, T)) return false;
    A.qo('glow', Xs, Ys - T * 0.75, T * (1.1 + (want ? 0.25 * Math.sin(t * 5) : 0)), col, want ? 0.42 : 0.24, 0.5);
    for (let i = 0; i < 6; i++) { const u = (t * 0.8 + i / 6) % 1, x = Xs + Math.sin(i * 2.3 + t) * T * 0.28, y = Ys - T * (0.7 + u * 1.5); A.qo('glow', x, y, T * 0.16 * (1 - u * 0.5), col, 0.6 * (1 - u)); A.qo('glow', x, y, T * 0.05, '#FFFFFF', 0.5 * (1 - u)); }
    if (on2) A.ql('quad', 855, Xs, Ys + T * 0.05, T * 1.35, 0, 0, T * 0.52, '#FFFFFF', 0.9, 1, t % 7, 2);
    STATS.fonts++; return true; };
  // the Painted Horde's floor: a ring of its colour under each painted monster (yours brighter), the pet's own colour round it
  COL.gl.horde = (c, X, mobs, paint, TINT, me) => { if (!live()) return false; const T = X.Tz(), W = X.W(), Hh = X.H();
    for (const m of mobs) { if (m.dead || !m.tint) continue; const Xs = X.sx(m.x), Ys = X.sy(m.y); if (Xs < -T * 2 || Xs > W + T * 2 || Ys < -T * 2 || Ys > Hh + T * 2) continue; const mine = m.tint === paint, rr = (m.r + 0.25) * T / 0.8;
      A.ql('quad', 855, Xs, Ys + T * 0.15, rr, 0, 0, rr * 0.4, TINT[m.tint], mine ? 1 : 0.65, mine ? 1 : 0.25, (m.x * 7) % 9, 2); STATS.rings++; }
    if (paint) { const Xs = X.sx(me.x), Ys = X.sy(me.y), col = TINT[paint]; A.ql('glow', Xs, Ys, T * 1.1, col, 0.3, 0.45); A.ql('quad', 855, Xs, Ys + T * 0.15, T * 0.94, 0, 0, T * 0.37, col, 1, 0.8, 3, 2); }
    return true; };
  // a lens: painted unlit, or lit in its colour; its catches as lights round its ring; its light
  COL.gl.lens = (c, Xs, Ys, T, l, need, t) => { if (!live()) return false; const v = l.lit ? 1 + Math.max(0, [COL.R, COL.B, COL.Y].indexOf(l.col)) : 0; if (!P(c, 'collens', v, Xs, Ys - T * 0.3, T)) return false;
    const cy = Ys - T * 2.3, k = l.lit ? 1 : l.n / need; A.qo('glow', Xs, cy, T * (1.3 + k * 0.6), l.lit ? l.col : '#E8FBFF', 0.12 + k * 0.25 + l.flash * 0.35);
    for (let i = 0; i < need; i++) { const a = -Math.PI / 2 + (i - (need - 1) / 2) * 0.5, x = Xs + Math.cos(a) * T * 1.25, y = cy + Math.sin(a) * T * 1.25, got = i < l.n || l.lit; A.qo('glow', x, y, T * (got ? 0.34 : 0.2), got ? l.col : '#CFE6EE', got ? 0.6 : 0.2); A.qo('glow', x, y, T * 0.08, '#FFFFFF', got ? 0.8 : 0.3); }
    STATS.lenses++; return true; };
  // where to stand behind a lens: a soft ring of light and a line of light from the ray through the lens (no dashes); the label stays
  COL.gl.stand = (c, X, rx, ry, sx, sy, onIt) => { if (!live()) return false; const T = X.Tz(), ax = X.sx(rx), ay = X.sy(ry), bx = X.sx(sx), by = X.sy(sy), dx = (bx - ax) / 2, dy = (by - ay) / 2, L = Math.hypot(dx, dy) || 1, w = T * 0.18;
    A.ql('quad', 853, ax + dx, ay + dy, dx, dy, -dy / L * w, dx / L * w, '#FFFFFF', 0.6, 100 + ((rx * 7) | 0) % 50, 0, L * 2 / (w * 2));
    A.ql('quad', 855, bx, by, T, 0, 0, T * 0.4, '#FFFFFF', onIt ? 1 : 0.7, onIt ? 1 : 0.35, 1, 2); return true; };
  // the Colourfall's sigil: twelve petals of light on the floor, each caught colour filling one; the true colours as orbs with a closing ring
  COL.gl.fall = (c, X, O, petals, need, orbs, t) => { if (!live()) return false; const T = X.Tz(), Xs = X.sx(O.x), Ys = X.sy(O.y);
    for (let i = 0; i < need; i++) { const a = -Math.PI / 2 + i / need * TAU, p = petals[i], x = Xs + Math.cos(a) * T * 2.2, y = Ys + Math.sin(a) * T * 2.2 * 0.55, ux = Math.cos(a) * T * 0.62, uy = Math.sin(a) * T * 0.62 * 0.55, vx = -Math.sin(a) * T * 0.3, vy = Math.cos(a) * T * 0.3 * 0.55;
      if (p) { const k = Math.min(1, p.t * 3); A.ql('quad', 855, x, y, ux, uy, vx, vy, p.col, 0.9 * k, 1, i, 2); A.ql('glow', x, y, T * 0.55, p.col, 0.25 * k, 0.6); } else A.ql('quad', 855, x, y, ux, uy, vx, vy, '#FFFFFF', 0.55, 0.15, i, 2); }
    if (petals.length) A.ql('glow', Xs, Ys, T * (1.5 + petals.length * 0.12), '#FFFFFF', 0.12 + petals.length * 0.025, 0.55);
    for (const o of orbs) { const ox = X.sx(o.x), oy = X.sy(o.y), u = o.t / o.life, bob = Math.sin(t * 4 + o.x) * T * 0.08, rr = T * 1.0 * (1 - u * 0.7);
      A.ql('quad', 855, ox, oy, rr, 0, 0, rr * 0.4, o.col, 1, 0.8, o.x % 7, 2);
      A.qo('glow', ox, oy - T * 0.8 + bob, T * 1.2, o.col, 0.5); A.qo('glow', ox, oy - T * 0.8 + bob, T * 0.42, o.col, 0.85); A.qo('glow', ox - T * 0.1, oy - T * 0.9 + bob, T * 0.14, '#FFFFFF', 0.85); }
    STATS.fall++; return true; };
  // the falling colour's circle (a tell: an even fill, its true edge, a band closing in) and the stain it leaves (an iridescent pool)
  COL.gl.fallTell = (x, y, r, life) => { if (!live()) return undefined; const t0 = gt(), sd = (x * 7 + y * 3) % 50;
    return () => { const L = A.L; if (!live() || !L) return false; const X = L.X, T = X.Tz(), u = clamp((gt() - t0) / life, 0, 1); A.ql('quad', 855, X.sx(x), X.sy(y), r * T / 0.86, 0, 0, r * T / 0.86 * 0.8, TELL_RED, 0.95 * TELL_K, u, sd, 0); STATS.tells++;   /* v621 FH: red, at 0.6 (12b) */ return true; }; };
  COL.gl.stain = (x, y, r, life) => { if (!live()) return undefined; const t0 = gt(), sd = (x * 5 + y * 11) % 50;
    return () => { const L = A.L; if (!live() || !L) return false; const X = L.X, T = X.Tz(), u = clamp((gt() - t0) / life, 0, 1); A.ql('quad', 855, X.sx(x), X.sy(y), r * T / 0.8, 0, 0, r * T / 0.8 * 0.8, UNSEEN, 0.9, u, sd, 1); STATS.stains++; return true; }; };

  /* ======================= the arenas: their rings of props painted, their light ======================= */
  const AL = { grisaille: 'gry', xelvara: 'ref', chromatica: 'dep' };
  function wrapProp(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__colp3 || typeof D.drawProp !== 'function') return; D.__colp3 = 1; const od = D.drawProp;
      D.drawProp = function (c, FX, p, X, Y, T) { if (p && DEF[p.kind] && A.KINDS.includes(p.kind) && on()) { try { if (A.propPiece(c, p.kind, p.v | 0, X, Y, T * (p.s || 1), AL[id])) { STATS.arena++; return; } } catch (e) {} } STATS.fallback++; return od.apply(this, arguments); };
      // (their light, every frame: the fight's core paints drawPropLive each frame, its picture kept in a layer)
      const ol = D.drawPropLive; D.drawPropLive = function (c, FX, p, X, Y, T, t) { if (ol) ol.apply(this, arguments); if (p && A.KINDS.includes(p.kind) && live()) { try { arenaGlow(p, X, Y, T * (p.s || 1), t || 0); } catch (e) {} } }; } catch (e) {} }
  // the arenas' props' light (the shards' and drops' glow, the arches' rainbows, the spires' rays, the kelp's tips): queued into the over pass
  function arenaGlow(p, Xs, Ys, T, t) { const ph = ((p.x || 0) * 7 + (p.y || 0) * 3) % TAU, k = 0.75 + 0.25 * Math.sin(t * 1.3 + ph);
    for (const [dx, dy, r, col, kind] of A.glowsOf(p.kind, p.v | 0)) { const X = Xs + dx * T, Y = Ys + dy * T;
      if (kind === 'arch') { A.ql('quad', 851, Xs, Ys + T * 0.05, T * 1.55, 0, 0, T * 0.62, '#FFFFFF', 0.8, ph, 0, 0.78); continue; }
      if (kind === 'pool') { A.ql('glow', X, Y, T * r, col, 0.1, 0.42); continue; }
      if (kind === 'spire') { A.qo('quad', 851, X + T * 0.9, Y + T * 0.55, T * 1.0, T * 0.5, -T * 0.1, T * 0.22, '#FFFFFF', 0.55 + 0.15 * k, ph, 1, 0); continue; }
      if (kind === 'lamp') { A.qo('glow', X, Y, T * 0.8, col, 0.14); continue; }
      A.qo('glow', X, Y, T * r * 1.6, col, (kind === 'soft' ? 0.12 : 0.22) * k); if (kind === 'shard' || kind === 'drop' || kind === 'star') A.qo('glow', X, Y, T * r * 0.35, '#FFFFFF', 0.25 * k); } }
  function hookArena() { for (const id in AL) wrapProp(id); }
  if (typeof setTimeout === 'function') setTimeout(hookArena, 0);
  const op = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.colours && RIFT_BY_ID.colours.preload; if (op) RIFT_BY_ID.colours.preload = function () { try { hookArena(); } catch (e) {} return op.apply(this, arguments); };
  if (HAS_W) window.COL_PIECES = { STATS, CRY, FIRE, REM, hookArena, BEAM_L, BEAM_W };
})();
