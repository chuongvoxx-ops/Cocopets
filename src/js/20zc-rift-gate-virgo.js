/* ---------- v530 VG: Gate 07, Virgo: THE ORACLE'S LIGHT (the Library of Unwritten Lives' Anima gate) ----------
   Replaces the Starseed Conservatory (a Latin-square planting puzzle with seed weevils: MON.weevil and its art and AI are gone).
   The gate keeps its key (RIFT_GATES.library: Rift 07's seal opens it, the 'virgo' Anima is its reward) and the save's
   st.rift.gates.library: a player who beat the old trial keeps Gabriel; a replay runs the new one.
   THE HALL OF THE BOUND BOOK: a hall of white marble and gold adrift in the clouds of the Ascent of Light (Rift 07's own third
   land, 'archive', v474: its painted floor, walls, island edge, props and far view of golden temples on the cloud sea come with it).
   On the hall's north side, before the sealed door of Gabriel's sanctum, the Bound Book lies chained on its lectern; on the west
   side four heart lanterns; across the floor a 7 x 5 lattice of plinths. Each trial one lantern wakes and throws the Heart's
   light east; crystal mirrors rise on some plinths (gold frames: the pet turns them, standing beside one for a moment flips it
   between / and \), with fixed silver mirrors, veils of shadow that swallow light and lotus lamps that must be lit on the way.
   THE RULE: carry the light from the lantern into the Bound Book (it must leave the lattice northward under the book), passing
   through every lotus lamp. Each layout has exactly ONE path of light that does it (checked by the solver below over every
   setting of the mirrors: the decoy mirrors off that path may stand either way).
     I   THE FIRST PAGE    4 mirrors (3 on the path, 2 to turn)
     II  THE SECOND PAGE   6 mirrors, a fixed mirror, a lotus, a veil; Gabriel's judgement begins (below)
     III THE LAST PAGE     8 mirrors, two fixed mirrors, two lotuses, two veils; the judgement quickens
   GABRIEL'S JUDGEMENT (trials II and III): every few seconds a ring of pink light closes on the pet's place (1.5 s), then a column
   of light falls there (a disc, 1.35 tiles: drawn exactly as it strikes). Standing in the Heart's light heals the pet a little each
   second (the healing theme, and the counter to the judgement). No timer; a miss resets nothing.
   Then the Bound Book's chains break, it opens, the sanctum's door opens (CHECKPOINT: st.rift.gck.library, as v468's gates: while it
   is set the gate starts at the open door; 21b's gateFinish clears it on the win). Walk north: the door seals behind and
   VIRGO_BOSS (20zc2: Gabriel, The Sacred Oracle) begins; The Summoning plays (05b: the gate's boss phase, S.phase 'boss').
   Test hooks (the stage module): S, P, geo, TRIALS, solveTrial(i), trace(i, state), flip(i), solve(), skipTo(n);
   window.__VG_NOBOSS = 1 (the gate wins as the door seals), __VG_BOSS (a stand-in boss object), __VG_GL = 0 (no GPU light). */
(() => {
  const TAU = Math.PI * 2, PI = Math.PI, W_ = typeof window !== 'undefined' ? window : {};
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, cl = v => clamp(v, 0, 1), lerp = (a, b, k) => a + (b - a) * k;
  const ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const HD9 = () => (typeof VIRGO_HD !== 'undefined' && VIRGO_HD && VIRGO_HD.ready() ? VIRGO_HD : null);   /* HD: the hall, the sanctum, the sky and all that stands there, modelled (31zd1 - 31zd4); without them, what is below */
  const HDU = () => { try { return !!(typeof VIRGO_HD !== 'undefined' && VIRGO_HD && VIRGO_HD.usable()); } catch (e) { return false; } };
  /* in HD the gate stands in a land of its own (the Ascent's, without its pink wash, its pale fog and its far temples): what is seen past the floor is 31zd3's sky */
  try { W_.GAP_EXT = W_.GAP_EXT || {}; W_.GAP_EXT.vgsky = { base: '#2A1C34', paint(c, Sz) { c.fillStyle = '#2A1C34'; c.fillRect(0, 0, Sz, Sz); }, back(c, o) { const H9 = LIVE && LIVE.X9 ? HD9() : null; if (H9) { const X = LIVE.X9, T = X.Tz(); H9.behind(c, { W: o.W, H: o.H, T, cx: (o.W / 2 - X.sx(0)) / T, cy: (o.H / 2 - X.sy(0)) / T, t: o.t }); } else { c.fillStyle = '#2A1C34'; c.fillRect(0, 0, o.W, o.H); } } };
    BIOMES.vgdawn = Object.assign({}, BIOMES.archive, { name: 'The Oracle\'s Hall', gap: 'vgsky', grade: null, bg: '#1C1228', fog: '#1C1228', darkRGB: '28,18,40' }); DARK_COL.vgdawn = '28,18,40'; } catch (e) {}
  const PINK = '#FF6FB5', ROSE = '#FF9BD2', BLUSH = '#FFD3EA', MAG = '#FF2E9A', GOLD = '#FFC86B', GOLD_HI = '#FFF0B8', PEARL = '#FFF4FA', WHITE = '#FFFFFF', INK = '#2A1E3A';
  const fgx = () => { try { if (W_.__VG_GL === 0 || W_.__DUN_GL === 0) return null; const F = W_.NIDHOGG_MOVES && W_.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  const FXPv = () => { try { return typeof GABRIEL_MOVES !== 'undefined' && GABRIEL_MOVES.FXP ? GABRIEL_MOVES.FXP : null; } catch (e) { return null; } };

  /* ======================= the map ======================= */
  const MW = 44, MH = 56;
  const BA = { x: 22, y: 13.5 }, BR = 10.5;                       // Gabriel's sanctum (a round floor in the clouds)
  const HALL = { x0: 7, x1: 37, y0: 29, y1: 52 };                 // the hall of the Bound Book (tiles x0..x1-1, y0..y1-1)
  const BRX = [20, 21, 22, 23], DOOR = [], SEALT = [];            // the bridge (x 20..23, y 23..28); its door (y 27, 28); the seal (y 26)
  for (const x of BRX) { DOOR.push([x, 27], [x, 28]); SEALT.push([x, 26]); }
  const C = 7, R = 5, SP = 3.2, OX = 12.4, OY = 33.4, TX = 3;       // the lattice: C x R plinths SP apart; the light leaves north at column TX
  const BOOK = { x: OX + TX * SP, y: 30.5 }, START = { x: 22, y: 50.2 }, CKPT = { x: 22, y: 31.6 };
  const cellX = c => OX + c * SP, cellY = r => OY + r * SP;
  const LANT = [1, 2, 3, 4].map(r => ({ r, x: OX - SP, y: cellY(r) }));
  const onArena = (x, y) => Math.hypot(x + 0.5 - BA.x, y + 0.5 - BA.y) < BR;
  const onHall = (x, y) => x >= HALL.x0 && x < HALL.x1 && y >= HALL.y0 && y < HALL.y1;
  const onBridge = (x, y) => BRX.includes(x) && y >= 23 && y <= 28;
  const floorAt = (x, y) => onArena(x, y) || onHall(x, y) || onBridge(x, y);
  const LAYOUT = (() => { const rows = [];
    for (let y = 1; y < MH - 1; y++) { let r = ''; for (let x = 1; x < MW - 1; x++) { let ch = '~';
        if (floorAt(x, y)) ch = '.';
        else { let n = false; for (let dy = -1; dy <= 1 && !n; dy++) for (let dx = -1; dx <= 1 && !n; dx++) if ((onHall(x + dx, y + dy) || onBridge(x + dx, y + dy)) && !onArena(x + dx, y + dy)) n = true;
          if (n) { ch = '#'; const side = x === HALL.x0 - 1 || x === HALL.x1, top = y === HALL.y0 - 1 && !BRX.includes(x), bot = y === HALL.y1;
            if (side && (y - HALL.y0) % 5 === 2) ch = 'P'; else if (top && (x === 12 || x === 31)) ch = 'A'; else if (top && (x === 16 || x === 27)) ch = 'C'; else if (bot && (x === 13 || x === 30)) ch = 'H'; else if (top && (x === 18 || x === 25)) ch = 'R'; } }
        if (DOOR.some(([a, b]) => a === x && b === y)) ch = 'D';
        if (x === Math.floor(START.x) && y === Math.floor(START.y)) ch = 'S';
        r += ch; } rows.push(r); }
    return rows; })();

  /* ======================= the trials (found by search, each with exactly one solving path; the solver below re-checks) =======================
     rows: '.' empty, 'M' a mirror the pet turns, 'f' a fixed '/', 'b' a fixed '\', '#' a veil of shadow, 'L' a lotus lamp.
     sr: the lantern's row (its light enters column 0 going east). init: the turning mirrors' first setting (row-major), 0 '/' 1 '\'. */
  const TRIALS = [
    { name: 'The First Page', rows: ['.......', 'M......', '...MM..', '....M..', '...#...'], sr: 3, init: [0, 0, 0, 0], judge: 0 },
    { name: 'The Second Page', rows: ['.M.f...', '.M.LM#.', '...#..M', '.M.....', '....M..'], sr: 4, init: [1, 0, 0, 0, 1, 0], judge: 8.0 },
    { name: 'The Last Page', rows: ['.MML..M', 'M......', '..M..#.', '.MLM...', 'M.b..f#'], sr: 2, init: [1, 0, 1, 1, 1, 0, 1, 0], judge: 6.0 },
  ];
  const ROMAN = ['I', 'II', 'III'];
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];   // 0 east, 1 south, 2 west, 3 north
  const REF = [[3, 2, 1, 0], [1, 0, 3, 2]];        // '/' and '\'
  function cellsOf(T) { const out = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const ch = T.rows[r][c]; if (ch !== '.') out.push({ c, r, ch }); } return out; }
  function mirrorsOf(T) { return cellsOf(T).filter(q => q.ch === 'M'); }
  // the light's path: { ok, cells: [[c, r, dIn, dOut?]], end: { c, r, why: 'book' | 'veil' | 'out' | 'loop', d }, lit: { 'c,r': 1 } }
  function trace(T, state) {
    const Ms = mirrorsOf(T), mi = {}; Ms.forEach((q, i) => { mi[q.c + ',' + q.r] = state[i]; });
    let c = -1, r = T.sr, d = 0; const cells = [], seen = new Set(), lit = {};
    for (let k = 0; k < 90; k++) { c += DX[d]; r += DY[d];
      if (r < 0 && c === TX && d === 3) { const ok = cellsOf(T).every(q => q.ch !== 'L' || lit[q.c + ',' + q.r]); return { ok, cells, end: { c, r, why: 'book', d }, lit }; }
      if (c < 0 || r < 0 || c >= C || r >= R) return { ok: false, cells, end: { c, r, why: 'out', d }, lit };
      const key = c + ',' + r + ',' + d; if (seen.has(key)) return { ok: false, cells, end: { c, r, why: 'loop', d }, lit }; seen.add(key);
      cells.push([c, r, d]); lit[c + ',' + r] = 1; const ch = T.rows[r][c];
      if (ch === '#') return { ok: false, cells, end: { c, r, why: 'veil', d }, lit };
      const m = ch === 'f' ? 0 : ch === 'b' ? 1 : ch === 'M' ? mi[c + ',' + r] : -1; if (m >= 0) { d = REF[m][d]; cells[cells.length - 1][3] = d; } }
    return { ok: false, cells, end: { c, r, why: 'loop', d }, lit };
  }
  // every setting of the turning mirrors: the distinct solving paths (a fair trial has exactly one), and one setting for it
  function solveTrial(i) { const T = TRIALS[i], n = mirrorsOf(T).length, paths = new Map();
    for (let s = 0; s < (1 << n); s++) { const st2 = []; for (let j = 0; j < n; j++) st2.push((s >> j) & 1); const tr = trace(T, st2); if (tr.ok) { const k = tr.cells.map(q => q[0] + ',' + q[1]).join(' '); if (!paths.has(k)) paths.set(k, st2); } }
    const first = [...paths.values()][0] || null, cells = first ? trace(T, first).cells : [];
    const on = first ? mirrorsOf(T).map((q, j) => cells.some(p => p[0] === q.c && p[1] === q.r) ? j : -1).filter(j => j >= 0) : [];
    return { count: paths.size, state: first, onPath: on, toFlip: on.filter(j => T.init[j] !== first[j]) }; }

  /* ======================= the stand-in (when VIRGO_BOSS is missing or fails): an ordinary lesser boss ======================= */
  const STANDIN = (() => { let S = null;
    function begin(X, H, self, A) { stop(); S = { X, A, m: null, won: false };
      X.after(1.0, () => { if (!S || S.X !== X) return; const B = BOSSES.find(b => b.id === 'spider') || BOSSES[0], ST = X.ST(); const m = X.lesserBoss(A.cx, A.cy - 2, 1, '', B); if (!m) return; S.m = m;
        m.bname = 'The Oracle\'s Warden'; m.glow = PINK; m.aggro = true; m.hp = m.maxhp = Math.max(m.hp, Math.round((ST.atk || 10) * 160)); m.dmg = Math.max(m.dmg || 1, (ST.hp || 100) * 0.045);
        X.flash(0.4, WHITE); X.shake(7, 0.5); X.banner('THE ORACLE\'S WARDEN', 'A warden of light holds the sanctum', PINK, 3, true, true); }); }
    function update() { if (!S || !S.m || S.won) return; if (S.m.dead) { S.won = true; const X = S.X; X.banner('THE SANCTUM FALLS SILENT', 'Virgo wakes', GOLD_HI, 3, true, true); X.flash(0.5, WHITE); X.sfx.fanfare(); X.after(2.6, () => { try { X.winStage(); } catch (e) {} }); } }
    function stop() { if (!S) return; try { if (S.m && !S.m.dead) S.m.dead = true; } catch (e) {} S = null; }
    return { begin, update, stop, drawGround() {}, drawOver() {}, cam: () => null, hideHud: () => false, onBossDeath: () => false, active: () => !!S, goal: () => { const m = S && S.m; return !m ? 'Something stirs in the sanctum' : m.dead ? 'Virgo wakes' : `The Oracle's Warden ${Math.max(0, Math.ceil(m.hp / m.maxhp * 100))}%`; } }; })();
  const AB = () => { if (W_.__VG_BOSS) return W_.__VG_BOSS; if (W_.__VG_NOBOSS === 1) return null; return typeof VIRGO_BOSS !== 'undefined' && VIRGO_BOSS ? VIRGO_BOSS : STANDIN; };
  const RS = () => (typeof riftState === 'function' ? riftState() : (st.rift || (st.rift = { seals: {}, prog: {}, gates: {} })));
  const ckOn = () => { try { const r = RS(); return !!(r.gck && r.gck.library); } catch (e) { return false; } };

  /* ======================= the numbers ======================= */
  const CFG = { rise: 1.1, sink: 0.9, flipT: 0.35, pause: 3.2, judgeTell: 1.5, judgeAct: 0.35, judgeR: 1.35, judgeK: 0.09, judgeFirst: 4.0, healK: 0.04, beamW: 0.55, open: 4.4, push: 0.42 };

  /* ======================= the stage ======================= */
  let LIVE = null;
  defGate('library', {
    name: 'The Oracle\'s Light', get biome() { return HDU() && BIOMES.vgdawn ? 'vgdawn' : 'archive'; }, openSky: HDU, goal: 'Turn the crystal mirrors to carry the Heart\'s light into the Bound Book, then face Gabriel beyond the door',
    how: 'A heart lantern throws a beam of light across the hall. Stand beside a gold-framed mirror for a moment to turn it (/ or \\); silver mirrors are fixed, veils of shadow swallow the light, and every lotus lamp must be lit on the way. Bring the light out of the lattice northward, into the Bound Book. Three pages, each with one true path. From the second page Gabriel judges you: a ring of light closes where you stand, then a column falls; move out of it. Standing in the beam heals you. When the book opens, walk through the door to face Gabriel, The Sacred Oracle.',
    layout: LAYOUT,
    legend: { D: { tile: T_SOLID }, P: { get prop() { return HDU() ? 'vgpost' : 'platpillar'; } }, A: { get prop() { return HDU() ? 'vgangel' : 'angelstatue'; } }, C: { get prop() { return HDU() ? 'vgcandle' : 'censer'; } }, H: { get prop() { return HDU() ? 'vgarmil' : 'harp'; } }, R: { get prop() { return HDU() ? 'vgpylon' : 'haloarch'; } } },
    preload(P) { const out = []; try { if (P && typeof VIRGO_HD !== 'undefined' && VIRGO_HD) out.push(...VIRGO_HD.jobs((P.T || 56) * (P.k || 1) * 1.1)); } catch (e) {} try { const B = AB(); if (B && typeof B.preload === 'function') out.push(...(B.preload(P) || [])); else if (B && typeof B.warm === 'function') out.push(() => { try { B.warm(); } catch (e) {} }); } catch (e) {} return out; },
    make(X, self, H) {
      const M = X.M, me = X.me, g = X.g;
      const S = { phase: 'puzzle', t: 0, open: 0, openT: 0, sealT: 0, passable: false, bookK: 0 };
      const P = { st: 'intro', stT: 0, trial: -1, state: [], flips: 0, path: null, solved: [false, false, false], judge: [], judgeT: 0, healAcc: 0, healed: 0, hits: 0, log: [], beamA: 0, fromCk: false, msgT: 0 };
      M.ownChunk = (c, cx, cy, n, T) => { const G9 = HD9(); if (!G9) { S.flat = 1; return false; } return G9.chunk(c, cx, cy, n, T); };   /* HD */
      M.fill = T_GAP; for (let y = 0; y < MH; y++) for (let x = 0; x < M.MW; x++) if (x === 0 || y === 0 || x === M.MW - 1 || y === MH - 1) X.setTile(x, y, T_GAP);
      if (typeof DunWorld !== 'undefined' && DunWorld.PROPS && !DunWorld.PROPS.vgnone) DunWorld.PROPS.vgnone = () => {};
      for (const [x, y] of DOOR) { X.setTile(x, y, T_SOLID); M.props.set(y * M.MW + x, 'vgnone'); }
      try { X.F.name = 'The Virgo Gate'; } catch (e) {}
      try { const B = AB(); if (B && typeof B.attach === 'function') B.attach(X); } catch (e) {}
      const note = (f, d, ty, v, f1, dl) => { try { if (X.sfx && X.sfx.note) X.sfx.note(f, d, ty, v, f1, dl); } catch (e) {} };
      const sfx = n => { try { if (X.sfx[n]) X.sfx[n](); } catch (e) {} };
      const ST = () => X.ST();
      const healPet = n => { if (me.dead) return; try { if (typeof X.heal === 'function') { X.heal(n, true); P.healed += n; return; } } catch (e) {} const pm = X.party && X.party[0]; const mx = (ST() || {}).hp || 100; if (typeof me.hp === 'number') me.hp = Math.min(mx, me.hp + n); else if (pm && typeof pm.hp === 'number') pm.hp = Math.min(mx, pm.hp + n); P.healed += n; };
      const chime = k => { [784, 988, 1175, 1568].slice(0, 2 + (k || 0)).forEach((f, i) => note(f, 0.7, 'sine', 0.05, null, i * 0.08)); };

      /* ---- the lattice's pieces: a plinth on every cell (shown when a trial uses it), the lanterns, the book ---- */
      const PL = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) PL.push({ c, r, x: cellX(c), y: cellY(r), ch: '.', mi: -1, up: 0, want: 0, ang: 0, angT: 0, spin: 0, lit: 0, glow: 0 });
      function useMirror(o) { const p = o.pl; if (P.st !== 'play' || p.ch !== 'M' || p.up < 0.9) return; flip(p.mi); }
      function flip(i) { const T = TRIALS[P.trial]; if (!T || P.st !== 'play' || i < 0 || i >= P.state.length) return false; P.state[i] ^= 1; P.flips++; const p = PL.find(q => q.mi === i && q.ch === 'M'); if (p) { p.angT = P.state[i] ? -PI / 4 : PI / 4; p.spin = 1; }
        note(1318, 0.12, 'triangle', 0.05); note(659, 0.25, 'sine', 0.05, null, 0.03); retrace(); return true; }
      for (const p of PL) { const o = H.obj({ x: p.x, y: p.y, kind: 'vgPlinth', r: 0.7, h: 1.9, label: '', use: null, draw: (c, Xs, Ys, T2) => drawPlinth(c, p, Xs, Ys, T2) }); o.pl = p; p.o = o; }
      for (const L of LANT) H.obj({ x: L.x, y: L.y, kind: 'vgLantern', r: 0.1, h: 2.2, label: '', draw: (c, Xs, Ys, T2) => drawLantern(c, L, Xs, Ys, T2) });
      H.obj({ x: BOOK.x, y: BOOK.y, kind: 'vgBook', r: 0.1, h: 2.4, label: '', draw: (c, Xs, Ys, T2) => drawBook(c, Xs, Ys, T2) });
      /* HD: the sanctum's door: a halo on two columns, a pair of wings that shut it and lift as it opens */ S.fade = 1; H.obj({ x: BA.x, y: 28.98, kind: 'vgDoor', r: 0, h: 7, label: '', draw: (c, Xs, Ys, T2) => { const G9 = HD9(); if (!G9) return; const op = S.phase === 'boss' || S.phase === 'won' ? 0 : ss(0, 1, S.open), a = S.fade; for (const s of ['l', 'r']) { const d = s === 'l' ? -1 : 1; G9.draw(c, 'wing', s, Xs + d * T2 * 2.08, Ys - T2 * 3.55 - T2 * 0.35 * op, T2, { rot: d * 1.15 * op, sx: 1 - 0.30 * op, alpha: a }); } G9.draw(c, 'door', 0, Xs, Ys, T2, { alpha: a }); } });
      // the ground layer (the lattice's rings of light, the beam's pool, the judgement) and the air (the beam itself), drawn in depth with the rest
      H.obj({ x: 22, y: 40, dy: -1e5, kind: 'vgGround', r: 0, label: '', draw: c => { try { drawGroundFx(c); } catch (e) {} } });
      H.obj({ x: 22, y: 40, dy: 1e5, kind: 'vgAir', r: 0, label: '', draw: c => { try { drawAirFx(c); } catch (e) {} } });

      function setTrial(i) { const T = TRIALS[i]; P.trial = i; P.state = T.init.slice(); P.flips = 0; P.judge.length = 0; P.judgeT = CFG.judgeFirst;
        let mi = 0; for (const p of PL) { const ch = T.rows[p.r][p.c]; p.ch = ch; p.mi = ch === 'M' ? mi++ : -1; p.want = ch === '.' ? 0 : 1; p.lit = 0; p.glow = 0;
          const m = ch === 'f' ? 0 : ch === 'b' ? 1 : ch === 'M' ? P.state[p.mi] : -1; p.ang = p.angT = m === 1 ? -PI / 4 : PI / 4; p.spin = 0; }
        retrace(); }
      function retrace() { const T = TRIALS[P.trial]; if (!T) { P.path = null; return; } P.path = trace(T, P.state); for (const p of PL) p.lit = P.path.lit[p.c + ',' + p.r] ? 1 : 0;
        if (P.path.ok && P.st === 'play') solved(); }
      function startTrial(i) { setTrial(i); P.st = 'rise'; P.stT = 0; P.beamA = 0; sfx('thud'); note(131, 1.6, 'sine', 0.16); note(196, 1.4, 'sine', 0.08, null, 0.3);
        X.banner(`TRIAL ${ROMAN[i]} · ${TRIALS[i].name.toUpperCase()}`, i === 0 ? 'Turn the mirrors: carry the light into the Bound Book' : i === 1 ? 'Light the lotus on the way · Gabriel\'s judgement falls' : 'Light both lotuses · the judgement quickens', PINK, 2.8, true, true); P.log.push(['trial', i, +S.t.toFixed(2)]); }
      function solved() { const i = P.trial; P.solved[i] = true; P.st = 'done'; P.stT = 0; P.judge.length = 0; P.log.push(['solved', i, P.flips, +S.t.toFixed(2)]);
        X.flash(0.25, BLUSH); X.shake(5, 0.5); chime(2); sfx('fanfare');
        X.banner(i < 2 ? `${['THE FIRST', 'THE SECOND'][i]} PAGE IS WRITTEN` : 'THE LAST PAGE IS WRITTEN', i < 2 ? 'The Bound Book takes the light' : 'The Bound Book\'s chains break', GOLD_HI, 2.6, true, true);
        healPet((ST().hp || 100) * 0.25); }
      function endTrial() { for (const p of PL) p.want = 0; P.st = 'sink'; P.stT = 0; }

      /* ---- the door ---- */
      const doorSet = open => { for (const [x, y] of DOOR) X.setTile(x, y, open ? T_FLOOR : T_SOLID); S.passable = open; try { X.retile(); } catch (e) {} };
      function setCk() { try { const r = RS(); r.gck = r.gck || {}; if (!r.gck.library) { r.gck.library = 1; if (typeof saveSoon === 'function') saveSoon(); } X.text(BOOK.x, BOOK.y + 1.6, 'Checkpoint', GOLD_HI, 14); } catch (e) {} }
      function startOpen() { if (S.phase !== 'puzzle') return; S.phase = 'opening'; P.st = 'opening'; S.openT = 0; if (X.prepTiles) X.prepTiles(DOOR.map(([x, y]) => [x, y, T_FLOOR])); X.flash(0.3, PEARL); sfx('fanfare'); note(131, 4, 'sine', 0.18); note(196, 4, 'sine', 0.1, null, 0.5); setCk(); try { const B = AB(); if (B && typeof B.warm === 'function') B.warm(); } catch (e) {} }
      function opened() { S.phase = 'open'; P.st = 'open'; X.banner('THE BOUND BOOK IS OPEN', 'Gabriel waits in the sanctum beyond · enter when ready', PINK, 3.2, true, true); }
      function seal() { if (S.phase !== 'open') return; S.phase = 'sealing'; S.sealT = 0; if (X.prepTiles) X.prepTiles(SEALT.map(([x, y]) => [x, y, T_SOLID])); sfx('whoosh'); }
      const arenaA = () => ({ cx: BA.x, cy: BA.y, r: BR, door: { x: BA.x, y: 25 }, entry: { x: me.x, y: me.y }, checkpoint: !!P.fromCk,
        inside: (x, y) => Math.hypot(x - BA.x, y - BA.y) < BR - 0.35 && y < 24.2, solid: () => false });
      function sealed() { if (me.y > 25.6) me.y = 25.5; for (const [x, y] of SEALT) X.setTile(x, y, T_SOLID); try { X.retile(); } catch (e) {} X.shake(9, 0.5); sfx('thud'); note(98, 2.4, 'sine', 0.3); note(49, 2.8, 'sine', 0.2);
        const B = AB(); if (B && typeof B.begin === 'function') { S.phase = 'boss'; X.banner('THE DOOR SEALS BEHIND YOU', 'The Sanctum of Mercy', PINK, 2.2, true, true); try { B.begin(X, H, self, arenaA()); } catch (e) { if (typeof console !== 'undefined') console.error(e); try { STANDIN.begin(X, H, self, arenaA()); W_.__VG_FELL = 1; } catch (e2) { win(); } } }
        else win(); }
      function win() { if (self.done) return; self.done = true; S.phase = 'won'; X.banner('VIRGO WAKES', 'The Sacred Oracle answers', GOLD_HI, 2.8, true, true); X.flash(0.4, WHITE); sfx('fanfare'); X.after(2.4, () => X.winStage()); }

      /* ---- the checkpoint: the book already open, the pet before the door ---- */
      if (ckOn()) { P.fromCk = true; P.solved = [true, true, true]; S.bookK = 1; S.phase = 'open'; S.open = 1; P.st = 'open'; for (const [x, y] of DOOR) X.setTile(x, y, T_FLOOR); S.passable = true; try { X.retile(); } catch (e) {} me.x = CKPT.x; me.y = CKPT.y;
        X.after(0.6, () => X.banner('CHECKPOINT', 'The Bound Book lies open · Gabriel waits beyond the door', PINK, 3.0, true, true)); }
      else X.after(0.9, () => { if (P.st === 'intro') { X.banner('THE ORACLE\'S LIGHT', 'Carry the Heart\'s light to the Bound Book', PINK, 3.0, true, true); X.after(2.2, () => { if (P.st === 'intro') startTrial(0); }); } });

      /* ---- the judgement: a ring closing on the pet's place, then a column of light (a disc) ---- */
      function judgeTick(dt) { const T = TRIALS[P.trial]; if (!T || !T.judge || P.st !== 'play' || me.dead) { P.judge.length = 0; return; }
        P.judgeT -= dt; if (P.judgeT <= 0) { P.judgeT = T.judge; P.judge.push({ x: me.x, y: me.y, t: 0, hit: false }); note(1568, 0.5, 'sine', 0.04); note(2093, 0.4, 'sine', 0.03, null, 0.1); }
        for (const j of P.judge) { const t0 = j.t; j.t += dt; if (t0 < CFG.judgeTell && j.t >= CFG.judgeTell) { X.shake(4, 0.25); note(196, 0.6, 'triangle', 0.1, 98); sfx('crash'); }
          if (!j.hit && j.t >= CFG.judgeTell && j.t < CFG.judgeTell + CFG.judgeAct && Math.hypot(me.x - j.x, me.y - j.y) < CFG.judgeR + (me.r || 0.3) * 0.6) { j.hit = true; const d = Math.max(1, Math.round((ST().hp || 100) * CFG.judgeK)); if (X.hurtPet(d, null, { el: 'light' })) { P.hits++; if (P.msgT <= 0) { P.msgT = 2; X.text(me.x, me.y - 1.6, 'Judged', ROSE, 12); } } } }
        for (let i = P.judge.length - 1; i >= 0; i--) if (P.judge[i].t > CFG.judgeTell + 0.9) P.judge.splice(i, 1); }
      // the beam's world points (the lantern, each turn, its end), reused (no allocation per frame), and the heal inside it
      const BP = []; let BPn = 0; const bpush = (x, y) => { const q = BP[BPn] || (BP[BPn] = [0, 0]); q[0] = x; q[1] = y; BPn++; };
      function beamPts() { BPn = 0; const T = TRIALS[P.trial], pa = P.path; if (!T || !pa) return 0; const L = LANT.find(q => q.r === T.sr); bpush(L.x + 0.5, L.y);
        for (const q of pa.cells) if (q[3] != null) bpush(cellX(q[0]), cellY(q[1]));
        const e = pa.end, lq = pa.cells[pa.cells.length - 1];
        if (e.why === 'book') bpush(BOOK.x, BOOK.y + 0.3);
        else if (e.why === 'out') { if (lq) bpush(cellX(lq[0]) + DX[e.d] * SP * 0.55, cellY(lq[1]) + DY[e.d] * SP * 0.55); else bpush(L.x + SP * 0.55, L.y); }
        else if (lq) bpush(cellX(lq[0]) - DX[e.d] * 0.5, cellY(lq[1]) - DY[e.d] * 0.5);   // (a veil (or a loop): the light ends at its face)
        return BPn; }
      const segD = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1, u = cl(((x - a[0]) * vx + (y - a[1]) * vy) / L2); return Math.hypot(x - a[0] - vx * u, y - a[1] - vy * u); };
      function inBeam(x, y) { const n = beamPts(); for (let i = 1; i < n; i++) if (segD(x, y, BP[i - 1], BP[i]) < CFG.beamW) return true; return false; }

      /* ---- the turn ---- */
      function update(dt) { S.t += dt; P.stT += dt; P.msgT -= dt; if (S.flat && HD9()) { S.flat = 0; try { X.retile(); } catch (e) {} }
        if (HD9()) { const hid = (q, w) => q && q.y < 28.8 && q.y > 21 && Math.abs(q.x - BA.x) < w, b = g.boss && !g.boss.dead ? g.boss : null, f = hid(me, 3.4) || (S.phase === 'boss' && (hid(b, 4) || me.y > 19)) ? 0.30 : 1; S.fade += (f - S.fade) * Math.min(1, dt * 6); const M9 = VIRGO_SKY.mood, h = b && S.phase === 'boss' ? 0.15 + 0.85 * (1 - Math.max(0, b.hp) / (b.maxhp || 1)) : 0; M9.heat += (h - M9.heat) * Math.min(1, dt * 1.5); }
        for (const p of PL) { p.up += ((p.want ? 1 : 0) - p.up) * Math.min(1, dt * (p.want ? 2.2 / CFG.rise : 2.4 / CFG.sink)); if (p.up < 0.003) p.up = 0; p.ang += (p.angT - p.ang) * Math.min(1, dt / CFG.flipT * 3); p.spin = Math.max(0, p.spin - dt * 2); p.glow += ((p.lit ? 1 : 0) - p.glow) * Math.min(1, dt * 6);
          if (p.o) p.o.use = p.ch === 'M' && p.up > 0.9 && P.st === 'play' ? useMirror : null;
          // a raised plinth is solid: the pet is pushed out of its base
          if (p.up > 0.4 && p.ch !== '.') { const dx = me.x - p.x, dy = me.y - p.y, d = Math.hypot(dx, dy), lim = CFG.push + (me.r || 0.3) * 0.5; if (d < lim && d > 1e-4) { me.x = p.x + dx / d * lim; me.y = p.y + dy / d * lim; } } }
        if (S.phase === 'puzzle') {
          if (P.st === 'rise') { P.beamA = ss(0.6, 1.6, P.stT); if (P.stT > 1.7) { P.st = 'play'; P.stT = 0; retrace(); } }
          else if (P.st === 'play') { P.beamA = 1; judgeTick(dt);
            if (!me.dead && inBeam(me.x, me.y)) { P.healAcc += dt; if (P.healAcc >= 0.5) { P.healAcc -= 0.5; healPet((ST().hp || 100) * CFG.healK * 0.5); } } else P.healAcc = 0; }
          else if (P.st === 'done') { S.bookK = Math.max(S.bookK, (P.trial + ss(0, 1.5, P.stT)) / 3); if (P.stT > CFG.pause) { if (P.trial < 2) endTrial(); else startOpen(); } }
          else if (P.st === 'sink') { P.beamA = 1 - ss(0, 0.6, P.stT); if (P.stT > 1.2) startTrial(P.trial + 1); } }
        if (S.phase === 'opening') { S.openT += dt; S.bookK = 1; S.open = ss(0.6, CFG.open - 0.6, S.openT); P.beamA = 1 - ss(0.5, 2.0, S.openT); if (S.openT > 1.4 && S.openT - dt <= 1.4) for (const p of PL) p.want = 0;
          if (S.open > 0.7 && !S.passable) doorSet(true); if (S.openT > 1.0 && S.openT - dt <= 1.0) { X.shake(6, 2.0); note(65, 3, 'sine', 0.22); } if (S.openT >= CFG.open) opened(); }
        if (S.phase === 'open') { if (me.y < 25.4 && Math.abs(me.x - BA.x) < 2.6 && !me.dead) seal(); }
        if (S.phase === 'sealing') { S.sealT += dt; if (S.sealT >= 1.2) sealed(); }
        if (S.phase === 'boss') { const B = AB(); if (B && typeof B.update === 'function') { try { B.update(dt); } catch (e) { if (typeof console !== 'undefined') console.error(e); } } } }

      /* ---- drawing ---- */
      const T0 = () => X.Tz(), sx = x => X.sx(x), sy = y => X.sy(y);
      const onScr = (x, y, r) => { const T = T0(), Xs = sx(x), Ys = sy(y); return Xs > -r * T && Xs < X.W() + r * T && Ys > -r * T && Ys < X.H() + r * T; };
      function heartPath(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.4, y + s * 0.05, x - s * 0.9, y - s * 1.0, x, y - s * 0.35); c.bezierCurveTo(x + s * 0.9, y - s * 1.0, x + s * 1.4, y + s * 0.05, x, y + s * 0.9); c.closePath(); }
      function marble(c, x, y, w, h, T) { const gr = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, '#CFC6B4'); gr.addColorStop(0.45, '#FFFBF0'); gr.addColorStop(1, '#BDB29E'); c.fillStyle = gr; c.fillRect(x - w / 2, y - h, w, h);
        c.fillStyle = '#E2B64A'; c.fillRect(x - w / 2 - T * 0.05, y - h - T * 0.07, w + T * 0.1, T * 0.09); c.fillRect(x - w / 2 - T * 0.05, y - T * 0.06, w + T * 0.1, T * 0.08); }
      function drawPlinth(c, p, Xs, Ys, T) { if (p.up <= 0.01 || p.ch === '.') return; { const G9 = HD9(); if (G9) { const fx = p.ch === 'f' ? 10 : p.ch === 'b' ? 9 : p.ch === 'M' ? Math.round((p.ang / (PI / 4) + 1) * 4) : 0; G9.draw(c, p.ch === '#' ? 'veil' : p.ch === 'L' ? 'lotus' : 'mirror', p.ch === '#' ? 0 : p.ch === 'L' ? Math.round(cl(p.glow) * 4) : clamp(fx, 0, 10), Xs, Ys, T, { up: ss(0, 1, p.up), h: 2.7 }); return; } } const u = p.up, h = T * 0.7 * u, w = T * 0.8;
        c.save(); c.globalAlpha = Math.min(1, u * 1.4); c.fillStyle = 'rgba(40,20,40,.22)'; c.beginPath(); c.ellipse(Xs, Ys + T * 0.04, w * 0.85, T * 0.2, 0, 0, TAU); c.fill(); marble(c, Xs, Ys, w, h, T);
        const top = Ys - h - T * 0.05;
        if (p.ch === '#') { // a veil of shadow: a dark obelisk wrapped in drifting ink
          const gr = c.createLinearGradient(0, top - T * 1.4, 0, top); gr.addColorStop(0, 'rgba(42,30,58,0.15)'); gr.addColorStop(0.5, INK); gr.addColorStop(1, '#140C1E'); c.fillStyle = gr; c.beginPath(); c.moveTo(Xs - w * 0.32, top); c.lineTo(Xs - w * 0.18, top - T * 1.25 * u); c.lineTo(Xs, top - T * 1.45 * u); c.lineTo(Xs + w * 0.18, top - T * 1.25 * u); c.lineTo(Xs + w * 0.32, top); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(150,110,200,.45)'; c.lineWidth = Math.max(1, T * 0.03); for (let i = 0; i < 3; i++) { const yy = top - T * (0.3 + i * 0.35) * u + Math.sin(S.t * 1.3 + i) * T * 0.04; c.beginPath(); c.moveTo(Xs - w * 0.4, yy); c.quadraticCurveTo(Xs, yy - T * 0.12, Xs + w * 0.4, yy + T * 0.04); c.stroke(); } c.restore(); return; }
        if (p.ch === 'L') { // a lotus lamp: a lotus of rose crystal; lit, it opens and glows
          const k = p.glow, R2 = T * (0.44 + 0.1 * k); for (let i = 0; i < 7; i++) { const a = -PI / 2 + (i - 3) * 0.42, ln = R2 * (1 - Math.abs(i - 3) * 0.09); c.fillStyle = i % 2 ? (k > 0.5 ? '#FFB8DA' : '#C89AB4') : (k > 0.5 ? '#FFD8EC' : '#D8B6C8'); c.beginPath(); c.ellipse(Xs + Math.cos(a) * ln * 0.45, top + Math.sin(a) * ln * 0.45 * (0.6 + 0.4 * k), ln * 0.24, ln * 0.55, a + PI / 2, 0, TAU); c.fill(); }
          c.fillStyle = k > 0.5 ? GOLD_HI : '#B8A27A'; c.beginPath(); c.arc(Xs, top - T * 0.05, T * 0.08, 0, TAU); c.fill(); c.restore(); return; }
        // a mirror: a crystal disc in a frame (gold: it turns; silver: fixed), standing on its edge at 45 degrees, / or \
        const fixed = p.ch !== 'M', a = p.ang, cy = top - T * 0.68, rr = T * 0.62;
        const fr = fixed ? '#C8D0DC' : '#E8C36A', frD = fixed ? '#7E8898' : '#9A7330';
        c.strokeStyle = frD; c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.moveTo(Xs, top); c.lineTo(Xs, cy + rr * 0.5); c.stroke();
        c.save(); c.translate(Xs, cy); c.rotate(a * 0.95);
        c.fillStyle = frD; c.beginPath(); c.ellipse(0, 0, rr * 0.36, rr * 1.06, 0, 0, TAU); c.fill(); c.fillStyle = fr; c.beginPath(); c.ellipse(0, 0, rr * 0.32, rr * 1.0, 0, 0, TAU); c.fill();
        const gl = c.createLinearGradient(-rr * 0.3, -rr, rr * 0.3, rr); gl.addColorStop(0, '#FFFFFF'); gl.addColorStop(0.4, p.glow > 0.5 ? '#FFD3EA' : '#E4ECF6'); gl.addColorStop(1, p.glow > 0.5 ? '#FF9BD2' : '#A8B8CC'); c.fillStyle = gl; c.beginPath(); c.ellipse(0, 0, rr * 0.24, rr * 0.9, 0, 0, TAU); c.fill(); c.restore();
        if (fixed) { c.fillStyle = '#7E8898'; c.beginPath(); c.arc(Xs, top - T * 0.08, T * 0.07, 0, TAU); c.fill(); }
        else if (P.st === 'play' && Math.hypot(me.x - p.x, me.y - p.y) < 1.6) { c.globalAlpha = 0.6 + 0.3 * Math.sin(S.t * 6); c.strokeStyle = GOLD_HI; c.lineWidth = 2; c.beginPath(); c.arc(Xs, cy, rr * 1.25, 0, TAU); c.stroke(); }
        c.restore(); }
      function drawLantern(c, L, Xs, Ys, T) { const T2 = TRIALS[P.trial], on = !!(T2 && T2.sr === L.r && S.phase === 'puzzle' && P.st !== 'intro'), k = on ? P.beamA : 0; { const G9 = HD9(); if (G9) { G9.draw(c, 'lantern', 0, Xs, Ys, T); if (k > 0.01) G9.draw(c, 'lantern', 1, Xs, Ys, T, { alpha: k }); return; } }
        c.save(); c.fillStyle = 'rgba(40,20,40,.22)'; c.beginPath(); c.ellipse(Xs, Ys + T * 0.04, T * 0.5, T * 0.18, 0, 0, TAU); c.fill(); marble(c, Xs, Ys, T * 0.7, T * 0.9, T);
        const hy = Ys - T * 1.45 + Math.sin(S.t * 1.6 + L.r) * T * 0.06, s = T * 0.34; const gr = c.createRadialGradient(Xs - s * 0.3, hy - s * 0.3, s * 0.1, Xs, hy, s * 1.3); gr.addColorStop(0, on ? '#FFFFFF' : '#F4E4EC'); gr.addColorStop(0.5, on ? PINK : '#C7A2B6'); gr.addColorStop(1, on ? MAG : '#7E5A6E'); c.fillStyle = gr; heartPath(c, Xs, hy, s); c.fill();
        c.strokeStyle = '#E2B64A'; c.lineWidth = Math.max(1, T * 0.04); heartPath(c, Xs, hy, s * 1.08); c.stroke();
        if (on && !fgx()) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 * k; c.fillStyle = PINK; c.beginPath(); c.arc(Xs, hy, T * 0.9, 0, TAU); c.fill(); }
        c.restore(); }
      function drawBook(c, Xs, Ys, T) { const k = S.bookK, op = S.phase === 'puzzle' ? 0 : ss(0.2, 2.5, S.phase === 'opening' ? S.openT : 9); { const G9 = HD9(); if (G9) { const sh = P.st === 'done' && P.trial === 2 && op < 0.1 ? Math.sin(S.t * 30) * T * 0.02 * k : 0; G9.draw(c, 'book', Math.round(op * 4), Xs + sh, Ys, T); return; } }
        c.save(); c.fillStyle = 'rgba(40,20,40,.25)'; c.beginPath(); c.ellipse(Xs, Ys + T * 0.05, T * 1.0, T * 0.3, 0, 0, TAU); c.fill();
        marble(c, Xs, Ys, T * 0.5, T * 1.0, T); const ty = Ys - T * 1.1; c.fillStyle = '#F4EEDF'; c.beginPath(); c.moveTo(Xs - T * 0.95, ty + T * 0.12); c.lineTo(Xs + T * 0.95, ty + T * 0.12); c.lineTo(Xs + T * 0.8, ty - T * 0.15); c.lineTo(Xs - T * 0.8, ty - T * 0.15); c.closePath(); c.fill(); c.strokeStyle = '#E2B64A'; c.lineWidth = Math.max(1, T * 0.04); c.stroke();
        // the book: closed and chained (its cover rose leather with three gold seals: one lights per page), then open
        const by = ty - T * 0.22;
        if (op < 0.5) { const w = T * 0.78, h = T * 0.5; c.fillStyle = '#F8F0E0'; c.fillRect(Xs - w, by - h * 0.25, w * 2, h * 0.22); c.fillStyle = '#8A2A56'; c.beginPath(); c.moveTo(Xs - w, by - h * 0.25); c.lineTo(Xs + w, by - h * 0.25); c.lineTo(Xs + w * 0.92, by - h); c.lineTo(Xs - w * 0.92, by - h); c.closePath(); c.fill();
          for (let i = 0; i < 3; i++) { const lit = P.solved[i], sxp = Xs + (i - 1) * w * 0.55, syp = by - h * 0.62; c.fillStyle = lit ? GOLD_HI : '#7A5A2A'; heartPath(c, sxp, syp, T * 0.1); c.fill(); }
          if (op < 0.2) { c.strokeStyle = '#B8B0A8'; c.lineWidth = Math.max(1.5, T * 0.07); const sh = k * T * 0.04 * Math.sin(S.t * 30) * (P.st === 'done' && P.trial === 2 ? 1 : 0); for (const s2 of [-1, 1]) { c.beginPath(); c.moveTo(Xs - w * 1.05, by - h * (0.5 + s2 * 0.25) + sh); c.lineTo(Xs + w * 1.05, by - h * (0.5 - s2 * 0.25) - sh); c.stroke(); } } }
        else { const w = T * 0.95, h = T * 0.55; for (const s2 of [-1, 1]) { c.fillStyle = '#FFF8EC'; c.beginPath(); c.moveTo(Xs, by); c.quadraticCurveTo(Xs + s2 * w * 0.5, by - h * 0.3, Xs + s2 * w, by - h * 0.1); c.lineTo(Xs + s2 * w, by - h * 0.95); c.quadraticCurveTo(Xs + s2 * w * 0.5, by - h * 1.15, Xs, by - h * 0.85); c.closePath(); c.fill(); }
          c.strokeStyle = 'rgba(200,140,170,.6)'; c.lineWidth = 1; for (let i = 0; i < 4; i++) for (const s2 of [-1, 1]) { const yy = by - h * (0.3 + i * 0.13); c.beginPath(); c.moveTo(Xs + s2 * w * 0.15, yy - h * 0.15); c.lineTo(Xs + s2 * w * 0.85, yy); c.stroke(); } }
        c.restore(); }
      const hdo = () => ({ X, S, P, PL, LANT, BOOK, CFG, TR: TRIALS[P.trial], pts: BP, n: beamPts(), me, T: X.Tz(), t: g.t, W: X.W(), H: X.H(), lf: lowFx(), boss: S.phase === 'boss' || S.phase === 'won', fade: S.fade });
      function drawGroundFx(c) { { const G9 = HD9(); if (G9) { G9.under(c, hdo()); return; } } if (S.phase === 'boss' || S.phase === 'won') return; const F = fgx(), T = T0(), FX = FXPv(), lo = lowFx(), n = beamPts();
        if (F && onScr(22, 40, 18)) { const Q = F.begin(c, null);
          // the plinths' rings of light (rose on the path), the lit lantern's pool, the book's seal
          for (const p of PL) { if (p.up < 0.05 || p.ch === '.') continue; const Xs = sx(p.x), Ys = sy(p.y), k = p.up; Q.ring(Xs, Ys, T * 0.7, p.ch === '#' ? '#6A4A8A' : p.glow > 0.5 ? PINK : GOLD, 0.35 * k + 0.25 * p.glow, T * 0.08); if (p.glow > 0.05 && p.ch !== '#') Q.glow(Xs, Ys, T * 1.2, PINK, 0.16 * p.glow); }
          const T2 = TRIALS[P.trial]; for (const L of LANT) { if (T2 && T2.sr === L.r && S.phase === 'puzzle') Q.glow(sx(L.x), sy(L.y), T * 1.8, PINK, 0.2 * P.beamA); }
          { const bk = S.bookK, Xs = sx(BOOK.x), Ys = sy(BOOK.y); if (FX) FX.seal(Q, Xs, Ys, T * 1.5, 0.3 + 0.7 * bk, S.t * 0.2, 0.25 + 0.35 * bk, 1); else Q.ring(Xs, Ys, T * 1.5, GOLD, 0.3 + 0.3 * bk, T * 0.1); }
          if (P.beamA > 0.01 && n > 1) for (let i = 1; i < n; i++) Q.beam(sx(BP[i - 1][0]), sy(BP[i - 1][1]), sx(BP[i][0]), sy(BP[i][1]), T * CFG.beamW * 1.6, PINK, 0.16 * P.beamA);
          for (const j of P.judge) { const Xs = sx(j.x), Ys = sy(j.y), u = cl(j.t / CFG.judgeTell), Rr = CFG.judgeR * T;
            if (j.t < CFG.judgeTell) { Q.ring(Xs, Ys, Rr, PINK, 0.35 + 0.4 * u, T * 0.06); Q.ring(Xs, Ys, Rr * (2.2 - 1.2 * u), ROSE, 0.5 * u, T * 0.1); Q.glow(Xs, Ys, Rr, PINK, 0.1 + 0.2 * u); if (FX && !lo) FX.ground(Q, Xs, Ys, Rr, u, 0.5 * u, j.x * 3 | 0, 1); }
            else { const v = cl((j.t - CFG.judgeTell) / 0.9); Q.glow(Xs, Ys, Rr * 1.3, WHITE, 0.6 * (1 - v)); Q.ring(Xs, Ys, Rr * (1 + v * 0.6), PINK, 0.7 * (1 - v), T * 0.12); } }
          F.flush(c); return; }
        // without the GPU: the same shapes in 2D
        c.save(); c.globalCompositeOperation = 'lighter';
        if (P.beamA > 0.01 && n > 1) { c.strokeStyle = 'rgba(255,111,181,' + (0.25 * P.beamA) + ')'; c.lineWidth = T * CFG.beamW * 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx(BP[0][0]), sy(BP[0][1])); for (let i = 1; i < n; i++) c.lineTo(sx(BP[i][0]), sy(BP[i][1])); c.stroke(); }
        for (const p of PL) { if (p.up < 0.05 || p.ch === '.') continue; c.strokeStyle = p.ch === '#' ? 'rgba(106,74,138,.5)' : p.glow > 0.5 ? 'rgba(255,111,181,.6)' : 'rgba(255,200,107,.4)'; c.lineWidth = 2; c.beginPath(); c.arc(sx(p.x), sy(p.y), T * 0.7, 0, TAU); c.stroke(); }
        for (const j of P.judge) { const u = cl(j.t / CFG.judgeTell); c.strokeStyle = j.t < CFG.judgeTell ? `rgba(255,111,181,${0.4 + 0.5 * u})` : 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(sx(j.x), sy(j.y), CFG.judgeR * T, 0, TAU); c.stroke(); if (j.t < CFG.judgeTell) { c.beginPath(); c.arc(sx(j.x), sy(j.y), CFG.judgeR * T * (2.2 - 1.2 * u), 0, TAU); c.stroke(); } }
        c.restore(); }
      function drawAirFx(c) { { const G9 = HD9(); if (G9) { G9.over(c, hdo()); return; } } if (S.phase === 'boss' || S.phase === 'won') return; const T = T0(), F = fgx(), n = beamPts(), a = P.beamA, hgt = T * 1.4;   // (the beam runs at the mirrors' height)
        const endY = i => i === n - 1 && P.path && P.path.end.why === 'book' ? T * 1.4 : hgt;
        if (F && a > 0.01 && n > 1) { const Q = F.begin(c, null);
          for (let i = 1; i < n; i++) { const x0 = sx(BP[i - 1][0]), y0 = sy(BP[i - 1][1]) - hgt, x1 = sx(BP[i][0]), y1 = sy(BP[i][1]) - endY(i);
            Q.beam(x0, y0, x1, y1, T * 0.32, PINK, 0.4 * a); Q.beam(x0, y0, x1, y1, T * 0.1, WHITE, 0.75 * a); Q.glow(x1, y1, T * 0.45, ROSE, 0.4 * a); }
          if (P.path && P.path.end.why === 'book') Q.glow(sx(BOOK.x), sy(BOOK.y) - T * 1.4, T * 1.6, PEARL, 0.35 * a);
          for (const j of P.judge) if (j.t >= CFG.judgeTell && j.t < CFG.judgeTell + 0.6) { const v = cl((j.t - CFG.judgeTell) / 0.6), Xs = sx(j.x), Ys = sy(j.y); Q.beam(Xs, Ys - T * 9, Xs, Ys, CFG.judgeR * T * (1 - 0.5 * v), BLUSH, 0.7 * (1 - v)); Q.beam(Xs, Ys - T * 9, Xs, Ys, CFG.judgeR * T * 0.35, WHITE, 0.9 * (1 - v)); }
          F.flush(c); return; }
        if (a > 0.01 && n > 1) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (const [w, col] of [[T * 0.3, `rgba(255,111,181,${0.45 * a})`], [T * 0.09, `rgba(255,255,255,${0.8 * a})`]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(sx(BP[0][0]), sy(BP[0][1]) - hgt); for (let i = 1; i < n; i++) c.lineTo(sx(BP[i][0]), sy(BP[i][1]) - endY(i)); c.stroke(); } c.restore(); }
        for (const j of P.judge) if (j.t >= CFG.judgeTell && j.t < CFG.judgeTell + 0.6) { const v = cl((j.t - CFG.judgeTell) / 0.6); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,220,240,${0.6 * (1 - v)})`; c.fillRect(sx(j.x) - CFG.judgeR * T * (1 - 0.5 * v), sy(j.y) - T * 9, CFG.judgeR * T * 2 * (1 - 0.5 * v), T * 9); c.restore(); } }

      const mod = {
        X9: X, S, P, geo: { BA, BR, BOOK, DOOR, SEALT, START, CKPT, OX, OY, SP, C, R, LANT, HALL }, TRIALS, PL,
        solveTrial, trace: (i, s) => trace(TRIALS[i], s || P.state), flip, inBeam, beamPts: () => { const n = beamPts(); return BP.slice(0, n).map(q => q.slice()); },
        solve: () => { for (let i = 0; i < 3; i++) P.solved[i] = true; P.judge.length = 0; P.trial = 2; for (const p of PL) p.want = 0; startOpen(); },
        skipTo: n => { for (let i = 0; i < n; i++) P.solved[i] = true; startTrial(n); },
        update,
        hint() { if (S.phase === 'open') return { x: BA.x, y: 26.2 }; return null; },
        goal: () => { if (S.phase === 'boss') { const B = AB(); return B && typeof B.goal === 'function' ? B.goal() : 'Face Gabriel in the Sanctum of Mercy'; }
          if (S.phase === 'won' || self.done) return 'Virgo awakens'; if (S.phase === 'opening') return 'The Bound Book opens…'; if (S.phase === 'open') return P.fromCk ? 'Checkpoint · walk through the door' : 'Walk through the door when ready'; if (S.phase === 'sealing') return 'The door seals behind you';
          if (P.trial < 0) return 'The Oracle\'s Light'; const T = TRIALS[P.trial], pa = P.path, lot = T.rows.join('').split('L').length - 1, litL = pa ? PL.filter(p => p.ch === 'L' && p.lit).length : 0;
          const tail = P.st === 'done' ? 'the page is written' : pa && pa.end.why === 'book' && lot ? `light every lotus (${litL}/${lot})` : pa && pa.end.why === 'veil' ? 'a veil swallows the light' : 'turn the gold mirrors';
          return `The Oracle's Light · Trial ${ROMAN[P.trial]} · ${tail}`; },
        cam() { if (S.phase === 'boss' || S.phase === 'won') { const B = AB(); if (B && typeof B.cam === 'function') { try { const v = B.cam(); if (v) return v; } catch (e) {} } return { x: me.x, y: me.y, k: 0, zoom: 0.72 }; }
          const port = X.W() < X.H(), zb = port ? 0.5 : 0.64;
          if (S.phase === 'opening') return { x: BOOK.x, y: BOOK.y - 3, k: 0.8, zoom: zb * 1.05 };
          if (S.phase === 'puzzle' && P.st !== 'intro') return { x: lerp(me.x, 22, 0.35), y: lerp(me.y, 39.8, 0.35), k: 0.4, zoom: zb };
          return { x: me.x, y: me.y, k: 0.2, zoom: zb }; },
        hideHud() { const B = AB(); if (S.phase === 'boss' && B && typeof B.hideHud === 'function') return !!B.hideHud(); return false; },
        onBossDeath(m) { const B = AB(); return S.phase === 'boss' && B && typeof B.onBossDeath === 'function' ? !!B.onBossDeath(m) : false; },
        drawGround(c) { const B = AB(); if ((S.phase === 'boss' || S.phase === 'won') && B && typeof B.drawGround === 'function') { try { B.drawGround(c); } catch (e) {} } },
        drawOver(c) { const B = AB(); if (S.phase === 'boss' && B && typeof B.drawOver === 'function') { try { B.drawOver(c); } catch (e) {} } },
        leave() {}, teardown };
      function teardown() { const B = AB(); if (B && typeof B.stop === 'function') { try { B.stop(); } catch (e) {} } P.judge.length = 0; if (LIVE === mod) LIVE = null; }
      LIVE = mod; return mod;
    },
  });
  /* ---- letting go: when the dungeon game closes and whenever a new stage is made, the boss is stopped ---- */
  function release() { const m = LIVE; LIVE = null; if (m) { try { m.teardown(); } catch (e) {} } if (typeof VIRGO_HD !== 'undefined' && VIRGO_HD) try { VIRGO_HD.release(); } catch (e) {} try { STANDIN.stop(); } catch (e) {} }
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(() => { if (LIVE) release(); }); } catch (e) {}
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__vgRel) { const c0 = GD.create; GD.__vgRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { if (LIVE) release(); return d0.apply(this, arguments); }; } return api; }; } } catch (e) {}
  if (typeof window !== 'undefined') window.VIRGO_GATE = { get live() { return LIVE; }, release, LAYOUT, TRIALS, solveTrial, trace, BA, BR, BOOK, DOOR, CFG, STANDIN, MW, MH };
})();
