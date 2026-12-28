/* ---------- v482 KE: the Choir Before Creation's far views: the darkness under the plates (Rift 11's three lands and its three boss arenas) ----------
   What is seen past the edge of the playable plates, at Rifts 06-10's standard (20u6e ... 20zo4). The plates float in the hollow of a mountain
   become an instrument, so the gap is the dark under them: one surface fixed in the world (a thing's place on the screen is its place in the
   world minus the camera: nothing slides with the camera; the layout repeats along x every `per` tiles):
     the giant bone pipes rising out of the dark in their three silhouettes (straight columns, low arches, great spirals), at three depths:
     the near ones lit by the plates' light, the middle ones dim, the far ones barely there (the next drum pad's symbol must still read over
     a crowded fight: nothing far is bright). Each opens on a HOLLOW: its bone wall falling away inside into black, a coral breath far down
     in it; their feet vanish into the dark below. A coral haze drifts far down, motes rise through it.
     scorehall: pale bone pipes, a faint warm haze; breathworks: maroon and bone pipes, low arches, the coral breath stronger; resonance: dark
     pipes and gold-banded spirals, the darkest, gold specks.
   Pictures (the pipes: BELPROPS.kit with CHO_PROPS's materials in each land's light; the void's tile) are kept until the stage closes
   (DunWorld.dropProps, chained). The dark's light is the GPU painter's (KE-FX 900: the haze, its breaths, the motes; the pipes' mouths
   breathing as glows), laid in the rift's one ground pass (CHO_PROPS.onGround) and only over the open dark (the gaps' rectangles), lowFx
   respected (steady, fewer motes); without the GPU the pictures stay and the light is left out.
   The arenas (the Drum Chamber, the Pipe Bridge, the Resonating Bowl): the fight's cached sky is its land's view, still (FIEND_DEFS[id].sky
   wrapped at run time), and their floors carry the land's grain laid into them (FIEND_DEFS[id].paintGround wrapped: the fight's own ground
   painted first as before).
   Hooks: BIOMES.scorehall / breathworks / resonance .gap -> 'chosco' / 'chobrw' / 'chores' (getters: the old 'choirdeep' while window.__CHSKY
   is 0 or the painter is off); RIFT_BY_ID.choir.everyStage (chained) and .preload (chained). API (global CHO_SKY). */
var CHO_SKY = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__CHSKY === 0 || window.__CHOP === 0);
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const md = (a, n) => ((a % n) + n) % n;
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const hex = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgbaS = (h, a) => { const q = hex(h); return `rgba(${q[0]},${q[1]},${q[2]},${clamp(a, 0, 1).toFixed(3)})`; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? Math.max(0.5, Math.min(3, Math.hypot(m.a, m.b))) : 1) * DRAWK.world /* v680 */; };
  const STATS = { painted: 0, paintMs: 0, frames: 0, darkQuads: 0, mouths: 0, released: 0, arena: 0, arenaFloor: 0, hidden: 0 };
  const CORAL = '#DA8F86', CORAL_HI = '#F6BDB2', GOLD_HI = '#D4B978';

  /* ======================= the lands ======================= */
  // pipes: [kind, fx (along per), depth 0 near .. 2 far, y (tiles below the plates' bottom edge, + down), scale, variant]
  const LANDS = {
    scorehall: { gap: 'chosco', old: 'choirdeep', base: '#0B0509', per: 34, L: 'sco', mode: 0, top: '#22101C', void: '#0B0509', haze: '#F6BDB2',
      pipes: [['dcol', 0.06, 2, 3.0, 0.5, 0], ['dcol', 0.3, 2, 4.2, 0.45, 1], ['darch', 0.52, 2, 3.4, 0.5, 0], ['dcol', 0.78, 2, 2.6, 0.5, 2],
        ['dcol', 0.18, 1, 4.6, 0.72, 1], ['darch', 0.62, 1, 5.2, 0.7, 1], ['dspir', 0.9, 1, 4.0, 0.68, 0], ['dcol', 0.42, 0, 7.0, 1.0, 0], ['darch', 0.04, 0, 8.4, 0.95, 0]] },
    breathworks: { gap: 'chobrw', old: 'choirdeep', base: '#0B0509', per: 32, L: 'brw', mode: 1, top: '#26101C', void: '#0A0408', haze: '#DA8F86',
      pipes: [['darch', 0.08, 2, 3.0, 0.5, 1], ['dcol', 0.33, 2, 3.8, 0.48, 3], ['darch', 0.58, 2, 3.2, 0.5, 0], ['dspir', 0.82, 2, 2.8, 0.45, 1],
        ['darch', 0.2, 1, 5.0, 0.72, 0], ['dcol', 0.48, 1, 4.6, 0.7, 1], ['darch', 0.74, 1, 5.4, 0.7, 1], ['darch', 0.36, 0, 7.6, 1.0, 1], ['dcol', 0.92, 0, 8.0, 0.95, 3]] },
    resonance: { gap: 'chores', old: 'choirdeep', base: '#080306', per: 36, L: 'res', mode: 2, top: '#1A0A14', void: '#060205', haze: '#D4B978',
      pipes: [['dspir', 0.1, 2, 3.2, 0.5, 2], ['dcol', 0.36, 2, 4.0, 0.46, 0], ['dspir', 0.62, 2, 3.0, 0.48, 3], ['dcol', 0.86, 2, 3.6, 0.45, 2],
        ['dspir', 0.24, 1, 5.0, 0.7, 2], ['dcol', 0.52, 1, 4.8, 0.7, 0], ['dspir', 0.78, 1, 5.2, 0.68, 3], ['dspir', 0.42, 0, 7.8, 1.0, 2], ['dcol', 0.98, 0, 8.2, 0.95, 0]] } };
  const LAND_OF = {}; for (const k in LANDS) LAND_OF[LANDS[k].gap] = k;
  const DIM = [1, 0.55, 0.3];   // (how lit each depth is: the far pipes barely there)

  /* ======================= the pictures ======================= */
  const CACHE = new Map();
  const keep = (key, f) => { let s = CACHE.get(key); if (s) return s; const t0 = now(); s = f(); if (s) { CACHE.set(key, s); STATS.painted++; STATS.paintMs += now() - t0; } return s; };
  // the void's own tile (N tiles square, wrapping): near-black maroon, faint coral blooms far below, bone motes
  function voidTile(land, P) { const L = LANDS[land]; return keep(`void|${land}|${P}`, () => { const N = 10, S = Math.round(N * P), cv = mkc(S, S), c = cv.getContext('2d'), R = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)(land.length * 977 + 11);
    const wrap = f => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) f(ox, oy); };
    c.fillStyle = L.void; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 9; i++) { const x = R() * S, y = R() * S, r = P * (1.6 + R() * 3), col = i % 3 ? rgbaS(L.haze, 0.06) : 'rgba(52,28,47,.25)'; wrap((ox, oy) => { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); }); }
    for (let i = 0; i < 40; i++) { c.fillStyle = L.mode === 2 ? `rgba(212,185,120,${0.08 + R() * 0.22})` : `rgba(242,232,207,${0.05 + R() * 0.14})`; c.beginPath(); c.arc(R() * S, R() * S, Math.max(0.5, P * 0.025), 0, TAU); c.fill(); }
    return { cv, S, N }; }); }
  // a giant pipe rising out of the dark (the kit): its open mouth on top shows the hollow inside falling away into black; its foot fades
  // into the dark below. kind dcol (a straight column), darch (a low arch: it rises, bends and opens downward), dspir (a spiral coiling up)
  function pipePic(land, kind, v, P) { const A = HAS_W && window.CHO_PROPS, B = HAS_W && window.BELPROPS, Y = HAS_W && window.YUG_PROPS; if (!A || !B || !B.kit || !Y || !Y.kitx) return null; const L = LANDS[land].L;
    return keep(`pipe|${land}|${kind}|${v}|${P}`, () => { const K = B.kit, X = Y.kitx, X2 = A.kitx, sd = 700 + v * 17 + kind.length * 5, bone = land === 'scorehall' ? v % 3 !== 2 : land === 'breathworks' ? v % 2 === 0 : v % 3 === 1, mat = bone ? 'bone' : 'maroon';
      const box = kind === 'dcol' ? [-1.3, -5.2, 1.3, 4.0] : kind === 'darch' ? [-3.6, -5.6, 3.6, 4.0] : [-2.6, -6.6, 2.6, 4.0], S = K.surface(box[0], box[1], box[2], box[3], P); X2.setKit(K);
      try { X2.lit(K, L, () => {
          if (kind === 'dcol') { const W = 0.62 + (v % 2) * 0.12;
            K.rev(S, 0, 4.0, () => W, 0, 9.0, { shell: () => true, th: () => 0.09, mat: (u, h, ao, inside) => { if (inside) { X2.throatM(clamp((9 - h) / 2.2, 0, 1) * 0.55 + 0.45, sd + 9, 0.3); return; } const b = md(h, 1.6); if (b < 0.12 && h > 1) { X2.goldM(u * 3, h * 3, sd + 2, Math.abs(u) < W * 0.4 ? 0.5 : 0.1, ao); return; } if (mat === 'bone') X2.boneM(u * 2, h * 0.7, sd, 1.02); else X2.maroonM(u * 2, h * 0.7, sd, 1.08, 0); } }); S.unlock(); }
          else if (kind === 'darch') { const d = v % 2 ? -1 : 1, R0 = 1.6, pts = []; for (let i = 0; i <= 6; i++) pts.push([0, 4.0 - i / 6 * 7.6]); for (let i = 1; i <= 14; i++) { const a = Math.PI - i / 14 * Math.PI; pts.push([d * R0 + d * Math.cos(a) * R0, -3.6 - Math.sin(a) * R0]); } for (let i = 1; i <= 3; i++) pts.push([d * 2 * R0, -3.6 + i * 0.35]);
            X2.bandedTube(K, S, pts, 0.42, 0.4, sd, mat, 6, 0.3); const e = pts[pts.length - 1];
            X.disc(K, S, e[0], e[1] + 0.32, 0.62, 0.26, (dx, dy, r) => { if (r > 0.72) { X2.boneM(dx * 3, dy * 3, sd + 3, 1.1); return; } X2.throatM(1 - r / 0.72 * 0.85, sd + 4, 0.25); }, { bv: 0.22 }); S.unlock(); }
          else { const d = v % 2 ? -1 : 1, n = 50, cy = -4.4, pts = []; for (let i = 0; i <= 5; i++) pts.push([0, 4.0 - i / 5 * 6.6]); for (let i = 0; i <= n; i++) { const u = i / n, a = Math.PI / 2 + d * u * TAU * 1.5, r = 1.9 - u * 1.4; pts.push([Math.cos(a) * r, cy + Math.sin(a) * r]); }
            X2.bandedTube(K, S, pts.slice(0, 7), 0.34, 0.34, sd, mat, 0); X2.bandedTube(K, S, pts.slice(6), 0.32, 0.28, sd + 1, mat, 8, 0.4); const e = pts[pts.length - 1];
            X.disc(K, S, e[0], e[1], 0.34, 0.34, (dx, dy, r) => { if (r > 0.7) { X2.boneM(dx * 3, dy * 3, sd + 3, 1.1); return; } X2.throatM(1 - r / 0.7 * 0.8, sd + 4, 0.25); }, { bv: 0.2 }); S.unlock(); }
          K.ink(S, X2.INK[L], 0.3); });
        // (its foot vanishes into the dark below: the picture faded out downward)
        const c = S.c; c.save(); try { c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, 0.5, 0, 4.0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(box[0], 0.5, box[2] - box[0], 3.6); } finally { c.restore(); } }
      catch (e) { if (typeof console !== 'undefined') console.warn('CHO_SKY pipe', e); S.cv.width = S.cv.height = 1; return null; }
      const cv = mkc(S.w, S.h); cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1; return { cv, ax: S.ax, ay: S.ay, P }; }); }
  // the mouth of each picture (tiles from its anchor): where the breath glows
  const MOUTH = { dcol: () => [0, -5.0, 0.62], darch: v => [(v % 2 ? -1 : 1) * 3.2, -3.6 + 1.05 + 0.32, 0.6], dspir: v => { const d = v % 2 ? -1 : 1, a = Math.PI / 2 + d * TAU * 1.5, r = 0.5; return [Math.cos(a) * r, -4.4 + Math.sin(a) * r, 0.34]; } };
  const LADDER = [12, 18, 24, 32, 44, 60];
  const pP = want => LADDER.find(q => q >= want) || LADDER[LADDER.length - 1];

  /* ======================= the view ======================= */
  let LIVE = null;
  function view(X, land) { const T = X.Tz(), L = LIVE; return { W: X.W(), H: X.H(), T, sx: X.sx, sy: X.sy, t: X.g ? X.g.t : now() / 1000, land, top: L ? L.top : X.me.y - 8, bot: L ? L.bot : X.me.y + 8, k: 1 }; }
  function each(V, per, fx, r, f) { const camX = (V.W / 2 - V.sx(0)) / V.T, lo = camX - V.W / 2 / V.T - r, hi = camX + V.W / 2 / V.T + r;
    for (let n = Math.floor((lo - fx * per) / per); n <= Math.ceil((hi - fx * per) / per); n++) { const xw = fx * per + n * per; if (xw < lo || xw > hi) continue; f(xw, n); } }
  // (the pipes stand in rows down the dark: row y repeats every `rowH` tiles below the plates' top so the dark is never empty)
  const ROWH = 9;
  function vista(c, V, o) { o = o || {}; const L = LANDS[V.land]; if (!L) return; STATS.frames++;
    if (o.rn > 0) { const R = o.rects; c.save(); try { c.beginPath(); for (let i = 0; i < o.rn * 4; i += 4) c.rect(R[i], R[i + 1], R[i + 2] - R[i], R[i + 3] - R[i + 1]); c.clip(); vistaIn(c, V, o, L); } finally { c.restore(); } return; }
    vistaIn(c, V, o, L); }
  function vistaIn(c, V, o, L) { const W = V.W, H = V.H, T = V.T, k = V.k || 1, t = o.still ? 0 : V.t;
    // the void (its tile laid in the world, drifting up very slowly: the breath rising), a faint warmth toward the vault above
    { const tl = voidTile(V.land, Math.min(48, pP(T * k * 0.6))), S2 = tl.N * T, ox = md(V.sx(0), S2) - S2, oy = md(V.sy(0) - t * T * 0.05, S2) - S2; for (let x = ox; x < W; x += S2) for (let y = oy; y < H; y += S2) c.drawImage(tl.cv, x, y, S2 + 0.5, S2 + 0.5);
      const yt = V.sy(V.top), g = c.createLinearGradient(0, yt - T * 8, 0, yt + T * 2); g.addColorStop(0, rgbaS(L.top, 0.85)); g.addColorStop(1, rgbaS(L.top, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    // the pipes at their three depths, far first; each depth darker (a veil of the void over it)
    for (let dep = 2; dep >= 0; dep--) { const list = L.pipes.filter(p => p[2] === dep); if (!list.length) continue;
      for (const [kind, fx, , yy, sc, v] of list) { const P2 = pP(T * k * sc); each(V, L.per, fx, 5 * sc + 2, (xw, n) => { for (let row = -2; row < 5; row++) { const yb = V.top + yy + row * ROWH + (n % 2) * 1.3 * dep, X = V.sx(xw + (row % 2) * L.per * 0.5), Y = V.sy(yb); if (Y < -T * 2 || Y - T * 8 * sc > H) continue;
          const s = pipePic(V.land, kind, v, P2); if (!s) continue; const f = T * sc / s.P; c.save(); c.globalAlpha = DIM[dep]; c.drawImage(s.cv, X - s.ax * f, Y - s.ay * f, s.cv.width * f, s.cv.height * f); c.restore(); } }); } }
    // a veil of the dark over all of it near the plates' undersides: the plates float over a deep hollow
    { const g = c.createLinearGradient(0, V.sy(V.bot), 0, V.sy(V.bot) + T * 6); g.addColorStop(0, rgbaS(L.void, 0)); g.addColorStop(1, rgbaS(L.void, 0.35)); c.fillStyle = g; c.fillRect(0, Math.max(0, V.sy(V.bot)), W, H); } }
  // the pipes' mouths on the screen (for the breath's glows), world-fixed as the pictures are
  function mouthsOn(V, f) { const L = LANDS[V.land], T = V.T; for (const [kind, fx, dep, yy, sc, v] of L.pipes) each(V, L.per, fx, 5 * sc + 2, (xw, n) => { for (let row = -2; row < 5; row++) { const yb = V.top + yy + row * ROWH + (n % 2) * 1.3 * dep, X = V.sx(xw + (row % 2) * L.per * 0.5), Y = V.sy(yb), m = MOUTH[kind](v);
      const mx = X + m[0] * T * sc, my = Y + m[1] * T * sc; if (mx < -T * 2 || mx > V.W + T * 2 || my < -T * 2 || my > V.H + T * 2) continue; f(mx, my, m[2] * T * sc, dep, xw, yb); } }); }

  /* ======================= the dark's light (GPU, in the rift's one ground pass) ======================= */
  const RQ = [], RP = [], RC = []; let OPEN = null;
  function landEdges(x0, y0, x1, y1) { const o = OPEN; let f = 0; for (let y = y0; y < y1 && !(f & 1); y++) if (!o(x0 - 1, y)) f |= 1; for (let y = y0; y < y1 && !(f & 2); y++) if (!o(x1, y)) f |= 2;
    for (let x = x0; x < x1 && !(f & 4); x++) if (!o(x, y0 - 1)) f |= 4; for (let x = x0; x < x1 && !(f & 8); x++) if (!o(x, y1)) f |= 8; return f; }
  function darkRects(X) { const M = X.M; if (!M || !M.G) return 0; const G = M.G, MW = M.MW, MH = M.MH, T = X.Tz(), W = X.W(), H = X.H(), ox = X.sx(0), oy = X.sy(0); if (!(T > 0)) return 0;
    const TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, gap = (x, y) => { if (x < 0 || y < 0 || x >= MW || y >= MH) return true; return G[y * MW + x] === TG; }, open = (x, y) => gap(x, y) && gap(x, y - 1);
    const tx0 = Math.floor(-ox / T) - 1, tx1 = Math.floor((W - ox) / T) + 1, ty0 = Math.floor(-oy / T) - 1, ty1 = Math.floor((H - oy) / T) + 1;
    OPEN = open; RC.length = 0; RP.length = 0; let n = 0, rowStart = ty0;
    for (let ty = ty0; ty <= ty1 + 1; ty++) { RQ.length = 0; if (ty <= ty1) { let s = null; for (let tx = tx0; tx <= tx1 + 1; tx++) { const v = tx <= tx1 && open(tx, ty); if (v && s === null) s = tx; else if (!v && s !== null) { RQ.push(s, tx); s = null; } } }
      const same = RQ.length === RP.length && RQ.every((q, i) => q === RP[i]);
      if (!same) { for (let i = 0; i < RP.length; i += 2) { RC.push(RP[i], rowStart, RP[i + 1], ty); n++; } RP.length = 0; for (const q of RQ) RP.push(q); rowStart = ty; }
      if (n > 60) return 0; }
    return n; }
  const inRects = (n, X, x, y) => { const T = X.Tz(); for (let i = 0; i < n * 4; i += 4) { if (x >= X.sx(RC[i]) && x <= X.sx(RC[i + 2]) && y >= X.sy(RC[i + 1]) && y <= X.sy(RC[i + 3])) return true; } void T; return false; };
  function darkLight(Q, X) { if (off() || !LIVE || LIVE.X !== X || (HAS_W && window.__CHSKY_GL === 0)) return 0; const L = LANDS[LIVE.land]; if (!L) return 0; const n = darkRects(X); if (!n) return 0; const T = X.Tz(), lf = lowFx(); let m = 0;
    const hb = typeof CHO !== 'undefined' && CHO.heart ? CHO.heart(X).k : 0.35;
    for (let i = 0; i < n * 4; i += 4) { const x0 = RC[i], y0 = RC[i + 1], x1 = RC[i + 2], y1 = RC[i + 3], hw = (x1 - x0) / 2, hv = (y1 - y0) / 2, cx = x0 + hw, cy = y0 + hv, q0 = L.mode + 3 * landEdges(x0, y0, x1, y1) + 50 * Math.round(hw * 4) + 20000 * Math.round(hv * 4);
      if (hw * 4 > 399) continue; Q.quad(900, X.sx(cx), X.sy(cy), hw * T, 0, 0, hv * T, L.haze, (lf ? 0.55 : 0.8) * (0.85 + 0.25 * hb), q0, cx, cy); m++; }
    // the far pipes' mouths breathing (only those over the open dark; the far ones faint)
    const V = view(X, LIVE.land); let nm = 0; mouthsOn(V, (mx, my, r, dep, xw, yb) => { if (dep > 1 || nm >= 10 || !inRects(n, X, mx, my)) return; nm++;   /* (round 3: the far depth's mouths left dark, ten at most) */ const k = typeof CHO !== 'undefined' && CHO.breath ? CHO.breath(X, xw, yb) : 0.5; Q.glow(mx, my, r * (1.4 + 0.5 * k), dep ? CORAL : CORAL_HI, (0.06 + 0.18 * k) * DIM[dep]); STATS.mouths++; m++; });
    STATS.darkQuads += m; return m; }

  /* ======================= the backdrop past the plates (GAP_EXT) ======================= */
  if (HAS_W) window.GAP_EXT = window.GAP_EXT || {};
  const GAPX = HAS_W ? window.GAP_EXT : {};
  const SRC = [], SRP = [], SRQ = [];
  function seenRects(X, W, H) { const M = X.M; if (!M || !M.G || !(W > 0) || !(H > 0)) return 0; const G = M.G, MW = M.MW, MH = M.MH, T = X.Tz(), ox = X.sx(0), oy = X.sy(0); if (!(T > 0)) return 0;
    const TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5;
    const open = (x, y) => { if (x < 0 || y < 0 || x >= MW || y >= MH) return true; const g = G[y * MW + x]; return g === TG || g === TB; };
    const tx0 = Math.floor(-ox / T) - 1, tx1 = Math.floor((W - ox) / T) + 1, ty0 = Math.floor(-oy / T) - 1, ty1 = Math.floor((H - oy) / T) + 1;
    const seen = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (open(x + i, y + j)) return true; return false; };
    SRC.length = 0; SRP.length = 0; let n = 0, rowStart = 0;
    for (let ty = ty0; ty <= ty1; ty++) { SRQ.length = 0; let s = null; for (let tx = tx0; tx <= tx1 + 1; tx++) { const v = tx <= tx1 && seen(tx, ty); if (v && s === null) s = tx; else if (!v && s !== null) { SRQ.push(s, tx); s = null; } }
      const same = SRQ.length === SRP.length && SRQ.every((q, i) => q === SRP[i]);
      if (!same) { for (let i = 0; i < SRP.length; i += 2) { SRC.push(SRP[i], rowStart, SRP[i + 1], ty); n++; } SRP.length = 0; for (const q of SRQ) SRP.push(q); rowStart = ty; }
      if (n > 40) return 0; }
    for (let i = 0; i < SRP.length; i += 2) { SRC.push(SRP[i], rowStart, SRP[i + 1], ty1 + 1); n++; } if (n > 40) return 0;
    let k = 0; for (let i = 0; i < n * 4; i += 4) { const x0 = Math.max(0, SRC[i] * T + ox), y0 = Math.max(0, SRC[i + 1] * T + oy), x1 = Math.min(W, SRC[i + 2] * T + ox), y1 = Math.min(H, SRC[i + 3] * T + oy); if (x1 > x0 && y1 > y0) { SRC[k] = x0; SRC[k + 1] = y0; SRC[k + 2] = x1; SRC[k + 3] = y1; k += 4; } }
    SRC.length = k; if (!k) return -1; let a = 0; for (let i = 0; i < k; i += 4) a += (SRC[i + 2] - SRC[i]) * (SRC[i + 3] - SRC[i + 1]);
    return a > W * H * 0.85 ? 0 : k / 4; }
  for (const [gap, land] of Object.entries(LAND_OF)) { const L = LANDS[land];
    GAPX[gap] = { base: L.base,
      paint(c, S, R) { c.fillStyle = L.base; c.fillRect(0, 0, S, S); for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(217,201,165,${0.05 + R() * 0.1})`; c.beginPath(); c.arc(R() * S, R() * S, 0.7, 0, TAU); c.fill(); } },
      back(c, o) { let V = null; const Lv = LIVE;
        if (Lv && Lv.X && Lv.land === land) { try { V = view(Lv.X, land); V.W = o.W; V.H = o.H; V.k = o.k || 1; V.t = o.t; } catch (e) { V = null; } }
        if (!V) { const T = Math.max(24, Math.min(o.W, o.H) / 10), cx = o.wx / T, cy = o.wy / T; V = { W: o.W, H: o.H, T, sx: x => (x - cx) * T + o.W / 2, sy: y => (y - cy) * T + o.H / 2, t: o.t, land, top: cy - 6, bot: cy + 6, k: o.k || 1 }; }
        const rn = Lv && Lv.X ? seenRects(Lv.X, o.W, o.H) : 0;
        if (rn < 0) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); STATS.hidden++; return; }
        try { vista(c, V, { rn, rects: SRC }); } catch (e) { c.fillStyle = L.base; c.fillRect(0, 0, o.W, o.H); } } }; }
  const OLDB = {};
  function install() { if (typeof BIOMES === 'undefined') return; for (const [gap, land] of Object.entries(LAND_OF)) { const B = BIOMES[land]; if (!B || B.__chsky) continue; B.__chsky = 1; const old = B.gap; OLDB[land] = old;
    try { Object.defineProperty(B, 'gap', { configurable: true, enumerable: true, get: () => (off() || !(HAS_W && window.BELPROPS && window.CHO_PROPS && window.YUG_PROPS) ? old : gap), set: () => {} }); } catch (e) { B.gap = gap; } } }
  install();

  /* ======================= the stage: its plates' top and bottom edges ======================= */
  function stageOf(X) { const M = X.M, F = X.F || {}, land = LANDS[F.biome] ? F.biome : 'scorehall', TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
    let y0 = 1e9, y1 = -1e9; if (M && M.G) { const G = M.G, MW = M.MW, MH = M.MH; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const g = G[y * MW + x]; if (g !== TG && g !== TS) { if (y < y0) y0 = y; if (y > y1) y1 = y; } } }
    if (!(y1 >= y0)) { y0 = X.me.y - 8; y1 = X.me.y + 8; } return { X, land, top: y0, bot: y1 + 1 }; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.choir; if (!Rf || Rf.__chsky) return; Rf.__chsky = 1;
    const oe = Rf.everyStage; Rf.everyStage = function (X) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; } try { LIVE = X.F && X.F.fiend ? null : stageOf(X); } catch (e) { LIVE = null; } return a; };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} let b = []; try { hookArena(); b = warm(P); } catch (e) {} return a.concat(b); }; } catch (e) {} }
  hookRift();
  if (HAS_W && window.CHO_PROPS && window.CHO_PROPS.onGround) window.CHO_PROPS.onGround.unshift(darkLight);   // (first: under the pads and beats)
  function release() { const n = CACHE.size; CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); CACHE.clear(); STATS.released += n; }
  function hookRelease() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__chsky) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); LIVE = null; } }; for (const k in od) f[k] = od[k]; f.__chsky = 1; DunWorld.dropProps = f; } catch (e) {} }
  hookRelease();
  function warm(P) { if (off() || !P || !(P.T > 0) || !P.F) return []; const land = P.F.fiend && MINE[P.F.fiend.id] ? MINE[P.F.fiend.id] : LANDS[P.F.biome] ? P.F.biome : null; if (!land) return []; const L = LANDS[land], k = Math.min(3, P.k || 1) * DRAWK.world, T = P.T, jobs = [], job = f => jobs.push(() => { try { f(); } catch (e) {} });
    job(() => voidTile(land, Math.min(48, pP(T * k * 0.6)))); for (const [kind, , , , sc, v] of L.pipes) job(() => pipePic(land, kind, v, pP(T * k * sc)));
    if (P.F.fiend) for (const [kind, , , , sc, v] of L.pipes) job(() => pipePic(land, kind, v, pP(T * k * sc * 0.8)));
    return jobs; }

  /* ======================= the arenas: the fight's cached sky is this view, still; its floor carries the land's grain ======================= */
  const MINE = { tammor: 'scorehall', veyra: 'breathworks', heart: 'resonance' };
  function arenaSky(id) { return function (c, W, H, t, cam, T) { const land = MINE[id], V = { W, H, T: T * 0.8, sx: x => (x - cam.x) * T * 0.8 + W / 2, sy: y => (y - cam.y) * T * 0.8 + H / 2, t: 0, land, top: cam.y - 14, bot: cam.y + 18, k: kOf(c) }; vista(c, V, { still: true }); STATS.arena++; }; }
  function wrapDef(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__chsky) return; D.__chsky = 1; const os = typeof D.sky === 'function' ? D.sky : null, mine = arenaSky(id);
      D.sky = function (c, W, H, t, cam, T) { if (!off() && HAS_W && window.BELPROPS && window.CHO_PROPS && cam && T > 0) { try { c.save(); mine(c, W, H, t, cam, T); c.restore(); return; } catch (e) { try { c.restore(); } catch (e2) {} } }
        if (os) return os.apply(this, arguments); c.fillStyle = '#0B0509'; c.fillRect(0, 0, W, H); };
      const ok = D.skyKey; D.skyKey = function (FX) { return (ok ? ok.apply(this, arguments) : '') + '|ke' + (off() ? 0 : 1); }; } catch (e) {} }
  const LN = { tammor: 'sco', veyra: 'brw', heart: 'res' };
  function wrapGround(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__chskyg || typeof D.paintGround !== 'function') return; D.__chskyg = 1; const og = D.paintGround;
      D.paintGround = function (c, A2) { const r = og.apply(this, arguments); if (!LN[id] || off() || !(HAS_W && window.CHO_PROPS && window.BELPROPS)) return r;
        try { const m = c.getTransform(), P = Math.max(8, Math.min(72, Math.round(Math.hypot(m.a, m.b)))), t = window.CHO_PROPS.tex('grain:' + LN[id], P); if (!t) return r; const RX = A2.R + 0.2, RY = A2.R + 0.2;
          const pat = c.createPattern(t.cv, 'repeat'); if (!pat) return r; try { pat.setTransform(new DOMMatrix([1 / t.P, 0, 0, 1 / t.P, 0, 0])); } catch (e) { return r; }
          if (!(RX > 0 && RY > 0)) return r; c.save(); try { c.beginPath(); c.ellipse(0, 0, RX, RY, 0, 0, TAU); c.clip(); c.fillStyle = pat; c.globalCompositeOperation = 'soft-light'; c.globalAlpha = id === 'heart' ? 0.4 : 0.5; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2);
          const g = c.createRadialGradient(-RX * 0.2, -RY * 0.25, Math.min(RX, RY) * 0.3, 0, 0, Math.max(RX, RY) * 1.1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, id === 'heart' ? 'rgba(6,2,5,.34)' : 'rgba(20,8,16,.22)'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = g; c.fillRect(-RX - 1, -RY - 1, RX * 2 + 2, RY * 2 + 2); } finally { c.restore(); } STATS.arenaFloor++; } catch (e) {}
        return r; }; } catch (e) {} }
  function hookArena() { for (const id in MINE) { wrapDef(id); wrapGround(id); } }
  if (typeof setTimeout === 'function') setTimeout(() => hookArena(), 0);

  const API = { vista, view, release, warm, LANDS, stageOf, install, OLDB, voidTile, pipePic, darkLight, darkRects, arena: { hook: hookArena, MINE },
    get LIVE() { return LIVE; }, set LIVE(v) { LIVE = v; },
    get stats() { return Object.assign({ cached: CACHE.size, px: [...CACHE.values()].reduce((a, q) => a + q.cv.width * q.cv.height, 0) }, STATS); } };
  if (HAS_W) window.CHO_SKY = API;
  return API;
})();
