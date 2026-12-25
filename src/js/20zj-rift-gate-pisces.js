/* ---------- Gate 08, Pisces: The Silverline Basin (rebuilt on the GPU, with Leviathan's dais) ----------
   Rift 08's moon castle (its white marble land, its castle props, its light and dust: RIFT_BY_ID.moon.everyStage, MOON_PROPS) round a
   still pool of starlight. The pool holds the reflection of Pisces, two fish joined by a cord, every star dark. Star-fish leap out of
   the starlight onto the marble: a SILVER ripple shows where one will land. Stand in it when it lands to catch the star; it flies up
   into the reflection. A VIOLET eclipse mark is an eclipse eel: don't be under it.
     Round 1, The First Fish: six stars light the first fish.
     Round 2, The Second Fish: six more, eels more often, and Leviathan's cold rises: FROST WEDGES (a slice of the shore rimes over,
       then erupts in ice; step out along the shore before it does). Tidelings crawl out now and then.
     Round 3, The Golden Knot: the golden knot-fish leaps three times, one spot after another: catch it three times in a row (a miss
       starts the knot again) while eels and frost keep coming.
   Between rounds a vast shadow swims under the pool. When the cord is tied the moon gate to the north slides open (CHECKPOINT:
   st.rift.gck.moon; 21b's gateFinish clears it on the win): beyond it a bridge of floating slabs leads to Leviathan's dais, a broad
   round platform of moon-marble over the open void (nothing tall at its rim: the whale circles it). Step onto the dais: the gate
   closes, the bridge falls away, and PISCES_BOSS (20zj2) begins with A = { x, y, r } (the dais's centre, its walkable radius); the
   gate's phase 'boss' makes 05b's v449 rule play The Summoning. A loss there restarts at the open gate.
   The GPU (PISCES_GL, 20zj1): the dais and the pool's kerb are GLM models baked into picture tiles, the fish GLM sprites, and every
   mark (ripples, eclipse marks, frost wedges, the reflection's stars and cords, splashes, trails, the pool's starlight, the dais's runes)
   the shared painter's light (PG-FX 1280..1289); without WebGL the 2D art below is drawn from the same numbers.
   Test hooks: window.PISCES_GATE.live (the stage module): S, G, geo, CFG, win() (the trial won: the gate opens), solveRound(),
   toArena(), lose(); window.__PIS_NOBOSS = 1 (the trial's win wins the stage, no boss); __PIS_GL = 0 (no GPU pieces). */
(() => {
  const TAU = Math.PI * 2, PI = Math.PI, INK = '#1E2030';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, cl = u => clamp(u, 0, 1);
  const ease = u => { u = cl(u); return u * u * (3 - 2 * u); }, ss = (a, b, x) => ease((x - a) / (b - a));
  const W_ = typeof window !== 'undefined' ? window : {};
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${clamp(a, 0, 1).toFixed(3)})`; };
  const glowAt = (c, x, y, r, col, a) => { if (!(r > 0) || !(a > 0.01)) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = cl(a); blitSized(c, glowSprite(col), x - r, y - r, r * 2, r * 2); c.restore(); };
  const label = (c, s, x, y, size, col) => { c.save(); c.font = `800 ${Math.round(size)}px ${arcFont}`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.fillStyle = col || '#FFFFFF'; c.strokeText(s, x, y); c.fillText(s, x, y); c.restore(); };
  const ell = (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); };
  const SILVER = '#E2EEFF', MS = '#A9C8F0', GOLD = '#E8C46A', GOLD_HI = '#FFF0B8', KNOTC = '#FFE08A', EEL = '#9A7AC8', EEL_HI = '#C8A8F0', ICE = '#BFEFFF', WHITE = '#FFFFFF';
  const PB = () => { if (W_.__PIS_NOBOSS === 1) return null; return typeof PISCES_BOSS !== 'undefined' && PISCES_BOSS ? PISCES_BOSS : null; };
  const PG = () => (typeof PISCES_GL !== 'undefined' && PISCES_GL ? PISCES_GL : null);
  const MPp = () => (typeof MOON_PROPS !== 'undefined' && MOON_PROPS ? MOON_PROPS : null);
  const NMv = () => (typeof NIDHOGG_MOVES !== 'undefined' ? NIDHOGG_MOVES : (W_.NIDHOGG_MOVES || null));
  const RS = () => (typeof riftState === 'function' ? riftState() : (st.rift || (st.rift = { seals: {}, prog: {}, gates: {} })));
  const ckOn = () => { try { const r = RS(); return !!(r.gck && r.gck.moon); } catch (e) { return false; } };
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const still = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;

  /* ======================= the geometry (map tiles; the layout is the map less its one-tile border) ======================= */
  const MW = 41, MH = 60;
  const BA = { x: 20.5, y: 14.5 }, BR = 10.5;                        // Leviathan's dais (the boss's arena): its centre, its walkable radius
  const CX = 20.5, CY = 44.5, R_IN = 4.3, R_OUT = 10.5;             // the starlit pool and its shore
  const GATE = { x: 20.5, y: 29.5 }, DOOR = [[19, 29], [20, 29], [21, 29]], POSTS = [[18, 29], [22, 29]], BRIDGE_Y = [25, 28];
  const START = { x: 20.5, y: 52.5 }, CKPT = { x: 20.5, y: 31.6 };
  const N_STAR = 6, N_KNOT = 3;
  // Pisces as the pool reflects it: two fish (six stars each) and the knot that ties their cord (tiles from the pool's centre)
  const FISH = [[[-3.0, -1.5], [-2.3, -2.5], [-1.1, -2.6], [-0.5, -1.6], [-1.4, -0.7], [-2.6, -0.6]], [[0.7, 1.0], [1.6, 0.2], [2.8, 0.5], [3.2, 1.5], [2.3, 2.4], [1.1, 2.1]]], KNOT = [0.1, -0.2];
  const CFG = { catchR: 0.95, eelK: 0.1, frostK: 0.12, wedgeHA: 0.52, wedgeTell: 1.45, wedgeIce: 0.7, wedgeGap: [0, 0, 5.0, 6.5], eelP: [0, 0.18, 0.3, 0], knotLife: 1.3, eelLife: 1.3, interT: 3.4, open: 3.0, seal: 1.0 };
  const ROUNDS = [null, { name: 'THE FIRST FISH', sub: 'Stand in a SILVER ripple as its star-fish lands · keep out of the VIOLET eclipse marks' },
    { name: 'THE SECOND FISH', sub: 'Six more stars · Leviathan\'s FROST: when a slice of the shore rimes over, step out of it' },
    { name: 'THE GOLDEN KNOT', sub: `Catch the golden fish ${N_KNOT} times in a row: it leaps again as soon as it lands` }];

  /* ---- the layout, built ---- */
  const onDais = (tx, ty) => Math.hypot(tx + 0.5 - BA.x, ty + 0.5 - BA.y) < BR + 0.02;
  const onShore = (tx, ty) => { const d = Math.hypot(tx + 0.5 - CX, ty + 0.5 - CY); return d > R_IN && d < R_OUT; };
  const LAYOUT = (() => {
    const G = []; for (let y = 0; y < MH; y++) { const row = []; for (let x = 0; x < MW; x++) row.push(onDais(x, y) || onShore(x, y) ? '.' : '~'); G.push(row); }
    for (let y = BRIDGE_Y[0]; y <= BRIDGE_Y[1]; y++) for (let x = 19; x <= 21; x++) G[y][x] = '=';
    for (let y = 30; y <= 34; y++) for (let x = 18; x <= 22; x++) if (G[y][x] === '~') G[y][x] = '.';
    for (const [x, y] of DOOR) G[y][x] = 'n'; G[POSTS[0][1]][POSTS[0][0]] = 'c'; G[POSTS[1][1]][POSTS[1][0]] = 'c';
    // the castle round the shore (never round the dais): cypresses, lanterns, a fountain, screens, on the shore's outer edge
    [[-150, 'y'], [-120, 'l'], [-60, 'l'], [-30, 'y'], [0, 'f'], [30, 'y'], [60, 'l'], [120, 'l'], [150, 'y'], [180, 'j']].forEach(([d, ch]) => { const a = d * PI / 180, x = Math.floor(CX + Math.cos(a) * 9.6), y = Math.floor(CY + Math.sin(a) * 9.6); if (G[y] && G[y][x] === '.') G[y][x] = ch; });
    G[START.y | 0][START.x | 0] = 'S';
    const rows = []; for (let y = 1; y < MH - 1; y++) rows.push(G[y].slice(1, MW - 1).join('')); return rows; })();
  if (typeof DunWorld !== 'undefined' && DunWorld.PROPS && !DunWorld.PROPS.pisnone) DunWorld.PROPS.pisnone = () => {};

  /* ======================= the stage ======================= */
  defGate('moon', {
    name: 'The Silverline Basin', biome: 'innertide', goal: 'Light the stars of Pisces, then face Leviathan on its dais',
    how: `A ring of moon-marble round a still pool of starlight; the pool holds the reflection of Pisces with every star dark. Star-fish leap out of the starlight: a SILVER ripple on the marble shows where one will land. Stand in it as it lands to catch the star. A VIOLET eclipse mark is an eel: don't be under it. Round 1: six stars light the first fish. Round 2: six more, and Leviathan's frost: when a slice of the shore rimes over, step out of it before it erupts. Round 3: the golden knot-fish leaps ${N_KNOT} times, one spot after the next: catch it ${N_KNOT} times in a row (a miss starts the knot again). Then the moon gate opens: beyond it, on its dais, Leviathan waits. A loss there restarts at the open gate.`,
    layout: LAYOUT,
    legend: { n: { prop: 'pisnone' }, c: { prop: 'chhatri' }, y: { prop: 'cypress' }, l: { prop: 'moonlantern' }, f: { prop: 'fountain' }, j: { prop: 'jali' } },
    preload(P) { const out = []; try { const B = PB(); if (B && typeof B.preload === 'function') out.push(...(B.preload(P) || [])); } catch (e) {} try { const G = PG(); if (G && !(typeof PISGATE_HD !== 'undefined' && PISGATE_HD && PISGATE_HD.on()) /* vNEXT HD: (35e3 makes its own) */) out.push(...G.preload(P, { kerb: R_IN, dais: BR })); } catch (e) {} return out; },
    make(X, self, H) {
      const M = X.M, me = X.me, g = X.g;
      const note = (f, d, ty, v, f1, dl) => { try { if (X.sfx && X.sfx.note) X.sfx.note(f, d, ty, v, f1, dl); } catch (e) {} };
      const sfx = n => { try { if (X.sfx[n]) X.sfx[n](); } catch (e) {} };
      // the land: all of it the moon castle (the gate's rift land is the Mare); the void round it; the border void too
      { const ci = Math.max(0, BIOME_ORDER.indexOf('innertide')); for (let i = 0; i < M.BI.length; i++) M.BI[i] = ci; try { if (M.rooms && M.rooms[0]) M.rooms[0].biome = 'innertide'; } catch (e) {} }
      M.fill = T_GAP; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (x === 0 || y === 0 || x === MW - 1 || y === MH - 1) X.setTile(x, y, T_GAP);
      try { X.retile(); } catch (e) {}
      // Rift 08's own layer (a gate gets none from the engine): its light, its dust, its props' glows (MOON_PROPS)
      let E = {}; try { const Rf = RIFT_BY_ID.moon; if (Rf && Rf.everyStage) E = Rf.everyStage(X, self, H) || {}; } catch (e) { E = {}; }

      // the shore: the floor beside the starlight, inner (leaping from the pool) and outer (from the void beyond)
      const shore = [];
      for (let ty = 0; ty < M.MH; ty++) for (let tx = 0; tx < M.MW; tx++) { if (X.tileAt(tx, ty) !== T_FLOOR) continue; const x = tx + 0.5, y = ty + 0.5, d = Math.hypot(x - CX, y - CY); if (d > R_OUT + 0.5 || y < 34) continue; const a = Math.atan2(y - CY, x - CX);
        if (d < R_IN + 1.4) shore.push({ x, y, a, sx: CX + Math.cos(a) * (R_IN - 1.0), sy: CY + Math.sin(a) * (R_IN - 1.0), inner: true });
        else if (d > R_OUT - 1.4) shore.push({ x, y, a, sx: CX + Math.cos(a) * (R_OUT + 1.3), sy: CY + Math.sin(a) * (R_OUT + 1.3), inner: false }); }
      const S = { phase: 'intro', round: 0, st: 'intro', stT: 0, t: 0, caught: [0, 0], knot: 0, leaps: [], flies: [], misses: 0, eelHits: 0, frostHits: 0, won: false, spawnT: 2.2, wedges: [], wedgeT: 3, wedgeN: 0, pests: [], pestT: 9, fx: [], shadowT: -1, log: [] };
      const G = { phase: 'trial', open: 0, openT: 0, sealT: 0, passable: false, fromCk: false, bridge: true, fall: -1 };
      /* vNEXT HD: the place drawn by the art kit (35e..35e3): null = the art below, whole */
      const HG = typeof PISGATE_HD !== 'undefined' && PISGATE_HD ? PISGATE_HD.stage({ X, S, G, CFG, FISH, geo: { GATE, CKPT } }) : null;
      const nCaught = () => S.caught[0] + S.caught[1];
      const starAt = (fi, i) => ({ x: CX + FISH[fi][i][0], y: CY + FISH[fi][i][1] });
      const burst = (x, y, r, col, mode, z) => { if (S.fx.length > 24) S.fx.shift(); S.fx.push({ x, y, z: z || 0, r, col, mode: mode || 0, t: 0, max: mode === 2 ? 0.75 : 0.6, sd: Math.random() * 9 }); };
      const angD = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      const inWedge = (w, x, y, pad) => { const d = Math.hypot(x - CX, y - CY); return d > R_IN - 0.3 && d < R_OUT + 0.4 && angD(Math.atan2(y - CY, x - CX), w.a) < w.ha + (pad || 0); };

      /* ---- the leaps ---- */
      function spot(minD, maxD) { const busy = p => S.leaps.some(l => Math.hypot(l.x - p.x, l.y - p.y) < 2.4) || S.wedges.some(w => w.stg < 1.6 && inWedge(w, p.x, p.y, 0.15));
        let list = shore.filter(p => { const d = Math.hypot(p.x - me.x, p.y - me.y); return d > minD && d < maxD && !busy(p); }); if (!list.length) list = shore.filter(p => !busy(p)); if (!list.length) list = shore; return list[Math.floor(Math.random() * list.length)]; }
      function leap(kind, minD, maxD) { const p = spot(minD, maxD), life = kind === 'knot' ? CFG.knotLife : kind === 'eel' ? CFG.eelLife : Math.max(1.12, 1.6 - nCaught() * 0.04); const l = { kind, x: p.x, y: p.y, sx: p.sx, sy: p.sy, t: 0, life, sd: Math.random() * 9 }; S.leaps.push(l); return l; }
      function land(l) { const hit = !me.dead && Math.hypot(me.x - l.x, me.y - l.y) < CFG.catchR + (me.r || 0.4) * 0.5;
        if (l.kind === 'star') { if (!hit) { S.misses++; burst(l.x, l.y, 1.1, SILVER, 0); X.ring(l.x, l.y, 0.2, 1.0, 0.3, SILVER, 0.3); return; }
          const fi = S.caught[0] < N_STAR ? 0 : 1, idx = S.caught[fi]; S.caught[fi]++; S.flies.push({ x: l.x, y: l.y, fi, idx, t: 0 }); sfx('coin'); burst(l.x, l.y, 1.3, SILVER, 0); X.text(l.x, l.y - 1.4, `A star! ${nCaught()}/${N_STAR * 2}`, SILVER, 15);
          note(660 + nCaught() * 40, 0.25, 'sine', 0.05);
          if (S.round === 1 && S.caught[0] >= N_STAR) roundDone(); else if (S.round === 2 && S.caught[1] >= N_STAR) roundDone(); }
        else if (l.kind === 'eel') { burst(l.x, l.y, 1.2, EEL, 0); X.ring(l.x, l.y, 0.2, 1.1, 0.3, EEL, 0.4); if (hit) { S.eelHits++; X.hurtPet(X.ST().hp * CFG.eelK, null, { el: 'water' }); X.boom(l.x, l.y - 0.4, 0.9, '#3A2A50', '#B9A6FF', { n: 10, shake: 3 }); X.text(l.x, l.y - 1.4, 'An eclipse eel!', '#B9A6FF', 14); } }
        else { if (hit) { S.knot++; sfx('coin'); burst(l.x, l.y, 1.5, KNOTC, 1); X.boom(l.x, l.y - 0.5, 1.0, '#E8C46A', '#FFFFFF', { n: 14, shake: 3 }); X.text(l.x, l.y - 1.5, `The knot ${S.knot}/${N_KNOT}`, GOLD_HI, 16); note(523 * Math.pow(1.26, S.knot), 0.4, 'triangle', 0.06); if (S.knot >= N_KNOT) trialWon(); else leap('knot', 4, 8); }
          else { S.knot = 0; burst(l.x, l.y, 1.2, KNOTC, 0); X.text(l.x, l.y - 1.4, 'It slipped away: again!', GOLD_HI, 14); X.after(0.9, () => { if (!S.won && S.round === 3) leap('knot', 3, 7); }); } } }
      /* ---- the frost wedges: a slice of the shore rimes over, then erupts ---- */
      function wedge() { const ha = CFG.wedgeHA, avoid = S.leaps.filter(l => l.kind !== 'eel').map(l => Math.atan2(l.y - CY, l.x - CX)), pa = Math.atan2(me.y - CY, me.x - CX);
        let best = null, bs = -1e9; for (let k = 0; k < 14; k++) { const a = k < 7 ? pa + (Math.random() - 0.5) * 1.6 : Math.random() * TAU; let sc = Math.random() * 0.3 - angD(a, pa) * 0.25; for (const b of avoid) if (angD(a, b) < ha + 0.3) sc -= 5; for (const w of S.wedges) if (angD(a, w.a) < ha * 2 + 0.2) sc -= 5; if (sc > bs) { bs = sc; best = a; } }
        S.wedges.push({ a: best, ha, stg: 0, hit: false, sd: Math.random() * 9 }); S.wedgeN++; note(1320, 0.5, 'sine', 0.03, 990); if (S.wedgeN === 1) X.text(me.x, me.y - 1.6, 'Frost! Step out of the rime', ICE, 14); }
      function wedgeTick(dt) { for (const w of S.wedges) { const was = w.stg; w.stg += w.stg < 1 ? dt / CFG.wedgeTell : dt / CFG.wedgeIce;
          if (was < 1 && w.stg >= 1) { try { X.shake(4, 0.25); } catch (e) {} note(196, 0.4, 'square', 0.04, 98); for (let k = -1; k <= 1; k++) { const a = w.a + k * w.ha * 0.6, r = (R_IN + R_OUT) / 2; burst(CX + Math.cos(a) * r, CY + Math.sin(a) * r, 1.4, ICE, 2); }
            if (!me.dead && inWedge(w, me.x, me.y, 0.04)) { w.hit = true; if (X.hurtPet(X.ST().hp * CFG.frostK, null, { el: 'ice' })) { S.frostHits++; X.text(me.x, me.y - 1.3, 'Frozen!', ICE, 14); } } } }
        S.wedges = S.wedges.filter(w => w.stg < 2); }

      /* ---- the rounds ---- */
      function startRound(n) { S.round = n; S.st = 'play'; S.stT = 0; S.phase = n === 3 ? 'knot' : 'fish'; S.spawnT = 1.0; S.wedgeT = 2.6;
        X.banner(`ROUND ${n} · ${ROUNDS[n].name}`, ROUNDS[n].sub, n === 3 ? GOLD_HI : SILVER, 3.2, true, true); note(330 * Math.pow(1.122, n), 0.6, 'triangle', 0.06);
        if (n === 3) X.after(1.6, () => { if (S.round === 3 && !S.won) leap('knot', 3, 7); }); }
      function roundDone() { S.st = 'inter'; S.stT = 0; S.shadowT = 0; S.leaps = S.leaps.filter(l => l.kind === 'eel'); S.wedges = []; S.log.push({ round: S.round, t: +S.t.toFixed(1), misses: S.misses });
        X.banner(S.round === 1 ? 'THE FIRST FISH SHINES' : 'THE SECOND FISH SHINES', 'Something vast swims beneath the starlight', SILVER, 2.6, true, true); try { X.shake(6, 1.6); } catch (e) {} note(55, 2.4, 'sine', 0.25, 41); sfx('fanfare'); }
      function trialWon() { if (S.won) return; S.won = true; S.st = 'done'; S.leaps = []; S.wedges = []; S.log.push({ round: 3, t: +S.t.toFixed(1), misses: S.misses }); for (const m of S.pests) if (!m.dead) X.killMon(m);
        X.flash(0.5, '#FFFFFF'); X.shake(6, 0.5); sfx('fanfare'); X.banner('PISCES WAKES', 'The two fish shine, the cord is tied: the moon gate opens', SILVER, 3, true, true); X.ring(CX, CY, 0.5, 8, 0.8, SILVER, 0.5);
        if (!PB()) { X.after(2.8, win); return; }
        X.after(1.4, startOpen); }

      /* ---- the gate, the bridge, the dais, the boss ---- */
      const doorSet = open => { for (const [x, y] of DOOR) X.setTile(x, y, open ? T_FLOOR : T_SOLID); G.passable = open; try { X.retile(); } catch (e) {} };
      function setCk() { try { const r = RS(); r.gck = r.gck || {}; if (!r.gck.moon) { r.gck.moon = 1; if (typeof saveSoon === 'function') saveSoon(); } X.text(GATE.x, GATE.y + 2.2, 'Checkpoint', GOLD_HI, 14); } catch (e) {} }
      function startOpen() { if (G.phase !== 'trial') return; G.phase = 'opening'; S.phase = 'opening'; G.openT = 0; if (X.prepTiles) X.prepTiles(DOOR.map(([x, y]) => [x, y, T_FLOOR])); note(131, 3, 'sine', 0.16); note(196, 3, 'sine', 0.1, null, 0.5); setCk(); try { const B = PB(); if (B && typeof B.warm === 'function') B.warm(); } catch (e) {} }
      function opened() { G.phase = 'open'; S.phase = 'open'; X.banner('THE MOON GATE IS OPEN', 'Beyond it, on its dais over the void, Leviathan waits · cross when ready', SILVER, 3.2, true, true); }
      function seal() { if (G.phase !== 'open') return; G.phase = 'sealing'; S.phase = 'sealing'; G.sealT = 0; if (X.prepTiles) X.prepTiles(DOOR.map(([x, y]) => [x, y, T_SOLID])); sfx('whoosh'); }
      const arenaA = () => ({ x: BA.x, y: BA.y, r: BR, cx: BA.x, cy: BA.y, door: { x: GATE.x, y: BA.y + BR - 0.4 }, entry: { x: me.x, y: me.y }, checkpoint: !!G.fromCk,
        inside: (x, y) => Math.hypot(x - BA.x, y - BA.y) < BR - 0.3, solid: () => false, light: () => {} });
      function dropBridge() { if (!G.bridge) return; G.bridge = false; G.fall = 0; for (let y = BRIDGE_Y[0]; y <= BRIDGE_Y[1]; y++) for (let x = 19; x <= 21; x++) { X.setTile(x, y, T_GAP); if ((x + y) % 2) burst(x + 0.5, y + 0.5, 1.0, ICE, 2); } try { X.retile(); } catch (e) {} }
      function sealed() { for (const [x, y] of DOOR) X.setTile(x, y, T_SOLID); try { X.retile(); } catch (e) {} G.passable = false; dropBridge(); try { X.shake(9, 0.5); } catch (e) {} note(98, 2.4, 'sine', 0.3); note(49, 2.8, 'sine', 0.2);
        const B = PB(); if (B && typeof B.begin === 'function') { G.phase = 'boss'; S.phase = 'boss'; const A = arenaA(); G.bossA = { x: A.x, y: A.y, r: A.r }; G.bossN = (G.bossN || 0) + 1; try { B.begin(X, H, self, A); } catch (e) { if (typeof console !== 'undefined') console.error(e); win(); } }
        else win(); }
      function win() { if (self.done) return; self.done = true; G.phase = 'won'; S.phase = 'won'; X.banner('PISCES WAKES', 'The keeper of the tides answers', SILVER, 2.8, true, true); X.flash(0.4, '#FFFFFF'); sfx('fanfare'); X.after(2.4, () => X.winStage()); }

      /* ---- the checkpoint: the trial won, the moon gate open, the pet before it ---- */
      if (ckOn() && PB()) { G.fromCk = true; S.won = true; S.st = 'done'; S.round = 3; S.caught = [N_STAR, N_STAR]; S.knot = N_KNOT; G.phase = 'open'; S.phase = 'open'; G.open = 1; doorSet(true); me.x = CKPT.x; me.y = CKPT.y;
        X.after(0.6, () => X.banner('CHECKPOINT', 'The moon gate stands open · Leviathan waits beyond it', SILVER, 3.0, true, true)); }
      else X.after(1.0, () => { if (S.st === 'intro') { X.banner('THE SILVERLINE BASIN', 'Catch the star-fish of Pisces in their silver ripples', SILVER, 3.0, true, true); X.after(3.2, () => { if (S.st === 'intro') startRound(1); }); } });

      /* ---- the turn ---- */
      function trialTick(dt) {
        for (const f of S.flies) f.t += dt * 1.5; S.flies = S.flies.filter(f => f.t < 1);
        for (const l of S.leaps) l.t += dt; const due = S.leaps.filter(l => l.t >= l.life); if (due.length) { S.leaps = S.leaps.filter(l => l.t < l.life); due.forEach(land); }
        if (S.st === 'inter') { S.shadowT += dt; if (S.stT >= CFG.interT) startRound(S.round + 1); return; }
        if (S.st !== 'play') return;
        wedgeTick(dt);
        if (S.round >= 2) { S.wedgeT -= dt; if (S.wedgeT <= 0) { S.wedgeT = CFG.wedgeGap[S.round] * (0.85 + Math.random() * 0.3); wedge(); } }
        S.spawnT -= dt; if (S.spawnT <= 0) { const stars = S.leaps.filter(l => l.kind === 'star').length, eels = S.leaps.filter(l => l.kind === 'eel').length;
          if (S.round < 3) { const maxN = S.round === 1 ? 2 : 3; S.spawnT = Math.max(0.55, 1.15 - nCaught() * 0.04); if (stars + eels < maxN) leap(!stars || nCaught() < 1 || Math.random() > CFG.eelP[S.round] ? 'star' : 'eel', 2.5, 6.5); }
          else { S.spawnT = 1.8; if (eels < 1) leap('eel', 2, 6); } }
        if (S.round >= 2) { S.pests = S.pests.filter(m => !m.dead); S.pestT -= dt; if (S.pestT <= 0) { S.pestT = 10; if (S.pests.length < 2) { const p = shore.filter(q => !q.inner && Math.hypot(q.x - me.x, q.y - me.y) > 6); const q = p[Math.floor(Math.random() * p.length)]; if (q) { const m = X.spawnMon('tideling', q.x, q.y, { pack: 970, rift: true, aggro: true }); g.total++; S.pests.push(m); } } } } }
      function update(dt) { S.t += dt; S.stT += dt; for (const f of S.fx) f.t += dt; if (S.fx.length && S.fx[0].t > S.fx[0].max) S.fx = S.fx.filter(f => f.t < f.max); if (G.fall >= 0) G.fall += dt;
        if (G.phase === 'trial' && !S.won) trialTick(dt); else { for (const f of S.flies) f.t += dt * 1.5; S.flies = S.flies.filter(f => f.t < 1); }
        if (G.phase === 'opening') { G.openT += dt; G.open = ss(0.3, CFG.open - 0.3, G.openT); if (G.open > 0.7 && !G.passable) doorSet(true); if (G.openT > 0.6 && G.openT - dt <= 0.6) { try { X.shake(5, 1.6); } catch (e) {} note(65, 2.4, 'sine', 0.2); } if (G.openT >= CFG.open) opened(); }
        if (G.phase === 'open') { if (!me.dead && Math.hypot(me.x - BA.x, me.y - BA.y) < BR - 0.6) seal(); }
        if (G.phase === 'sealing') { G.sealT += dt; G.open = 1 - ss(0, CFG.seal, G.sealT); if (G.sealT >= CFG.seal) sealed(); }
        if (E.update) { try { E.update(dt); } catch (e) {} }
        if (G.phase === 'boss') { const B = PB(); if (B && typeof B.update === 'function') { try { B.update(dt); } catch (e) { if (typeof console !== 'undefined') console.error(e); } } } }

      /* ======================= drawing ======================= */
      const T_ = () => X.Tz(), sx = x => X.sx(x), sy = y => X.sy(y);
      const onScr = (x, y, r) => { const T = T_(), Xs = sx(x), Ys = sy(y); return Xs > -r * T && Xs < X.W() + r * T && Ys > -r * T && Ys < X.H() + r * T; };
      const gpuFx = () => { const P = PG(); return !!(P && P.fxOn()); };
      // a leap's place in the air (u 0..1 over its last 0.6 s): from the water to its landing spot, 2 tiles high at the top
      const arcAt = (l, u) => { const px = l.sx + (l.x - l.sx) * u, py = l.sy + (l.y - l.sy) * u, z = Math.sin(u * PI) * 2.0; return [px, py, z]; };
      const leapU = l => (l.t - (l.life - 0.6)) / 0.6;
      // the pool: dark water under the reflection, the kerb round it (GPU pieces: the water sunk 0.42 under the marble, or 2D)
      const POOL = { gpu: false };
      function drawPool(c, T, t) { const Xc = sx(CX), Yc = sy(CY), R = R_IN * T; if (!onScr(CX, CY, R_IN + 3)) return;
        c.save(); const gr = c.createRadialGradient(Xc - R * 0.25, Yc - R * 0.3, R * 0.1, Xc, Yc, R); gr.addColorStop(0, '#16244A'); gr.addColorStop(0.7, '#0A1432'); gr.addColorStop(1, '#050A1E'); c.fillStyle = gr; c.beginPath(); c.arc(Xc, Yc, R + 1, 0, TAU); c.fill(); c.restore();
        const P = PG(); POOL.gpu = !!(P && P.kerb(c, X, CX, CY, R_IN)); if (S.shadowT >= 0 && S.shadowT < CFG.interT) leviShadow(c, T, S.shadowT / CFG.interT); if (!POOL.gpu) { c.save(); c.lineWidth = Math.max(2, T * 0.3); c.strokeStyle = '#D8D4E0'; c.beginPath(); c.arc(Xc, Yc, R + T * 0.15, 0, TAU); c.stroke(); c.lineWidth = Math.max(1.5, T * 0.07); c.strokeStyle = '#2E4A8A'; c.beginPath(); c.arc(Xc, Yc, R + T * 0.42, 0, TAU); c.stroke(); c.strokeStyle = GOLD; c.lineWidth = 1.5; c.beginPath(); c.arc(Xc, Yc, R + T * 0.62, 0, TAU); c.stroke(); c.restore(); } }
      // a vast shadow swimming under the pool between rounds (a whale's shape, clipped to the water), ripples over its back
      function leviShadow(c, T, u) { const Xc = sx(CX), Yc = sy(CY), R = R_IN * T, a = 0.42 * Math.min(1, u * 5) * Math.min(1, (1 - u) * 5); c.save(); c.beginPath(); c.arc(Xc, Yc, R, 0, TAU); c.clip();
        const hx = lerp(-R_IN - 4, R_IN + 4, u), n = 14, Yc2 = Yc + (POOL.gpu ? T * 0.29 : 0); for (let k = n - 1; k >= 0; k--) { const x = hx - k * 0.5, y = 0.6 * Math.sin(x * 0.5 - u * 6), rr = (k === 0 ? 1.4 : 1.6 - k / n * 1.2) * T; c.globalAlpha = a; c.fillStyle = '#01040C'; ell(c, Xc + x * T, Yc2 + y * T, rr * 1.15, rr * 0.7); c.fill(); }
        c.restore(); }
      // Leviathan's dais (GPU tiles or 2D)
      function drawDais(c, T, t) { if (!onScr(BA.x, BA.y, BR + 3)) return; const P = PG(); if (P && P.dais(c, X, BA.x, BA.y, BR)) return;
        const Xc = sx(BA.x), Yc = sy(BA.y), R = (BR + 0.65) * T; c.save();
        c.fillStyle = '#5A6070'; c.beginPath(); c.ellipse(Xc, Yc + T * 0.5, R, R, 0, 0, PI); c.lineTo(Xc - R, Yc); c.fill();
        const gr = c.createRadialGradient(Xc - R * 0.3, Yc - R * 0.35, R * 0.1, Xc, Yc, R); gr.addColorStop(0, '#F2F2F6'); gr.addColorStop(0.75, '#D6D8E2'); gr.addColorStop(1, '#B8C4D8'); c.fillStyle = gr; c.beginPath(); c.arc(Xc, Yc, R, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(80,90,120,.35)'; c.lineWidth = Math.max(1, T * 0.04); for (let r = 2.9; r < BR; r += 1.6) { c.beginPath(); c.arc(Xc, Yc, r * T, 0, TAU); c.stroke(); }
        c.strokeStyle = '#25407A'; c.lineWidth = T * 0.8; c.beginPath(); c.arc(Xc, Yc, BR * 0.52 * T, 0, TAU); c.stroke(); c.strokeStyle = GOLD; c.lineWidth = Math.max(1, T * 0.06); for (const r of [BR * 0.52 - 0.42, BR * 0.52 + 0.42, BR - 1.25]) { c.beginPath(); c.arc(Xc, Yc, r * T, 0, TAU); c.stroke(); }
        c.strokeStyle = '#C8D8F0'; c.lineWidth = Math.max(2, T * 0.25); c.beginPath(); c.arc(Xc, Yc, R - T * 0.15, 0, TAU); c.stroke();
        c.strokeStyle = MS; c.lineWidth = Math.max(1.5, T * 0.12); c.beginPath(); c.arc(Xc, Yc, 2.55 * T, 0, TAU); c.stroke(); c.beginPath(); c.arc(Xc - 1.55 * T, Yc, 1.05 * T, -0.75, 0.75); c.stroke(); c.beginPath(); c.arc(Xc + 1.55 * T, Yc, 1.05 * T, PI - 0.75, PI + 0.75); c.stroke(); c.beginPath(); c.moveTo(Xc - 0.72 * T, Yc); c.lineTo(Xc + 0.72 * T, Yc); c.stroke();
        c.restore(); }
      function drawGroundAll(c, q) { const T = T_(), t = S.t;
        // the reflection of Pisces in the pool: its cords and stars
        const kx = CX + KNOT[0], ky = CY + KNOT[1], cordK = S.won ? 1 : S.knot / N_KNOT, lit = nCaught() / (N_STAR * 2);
        if (q) { const P = PG(), F = P.fx, oy = POOL.gpu ? T * 0.29 : 0, sy = y => X.sy(y) + oy; if (onScr(CX, CY, R_IN + 1)) { F.pool(q, sx(CX), sy(CY), R_IN * T, MS, 0.9, lit, 3.1, still());
            for (let fi = 0; fi < 2; fi++) { const n = S.caught[fi], full = n >= N_STAR; for (let i = 0; i < 6; i++) { const a = starAt(fi, i), b = starAt(fi, (i + 1) % 6), on = full || i + 1 < n; F.cord(q, sx(a.x), sy(a.y), sx(b.x), sy(b.y), T * (on ? 0.16 : 0.1), MS, on ? 0.9 : 0.5, on ? 1 : 0, fi * 7 + i); } }
            for (const [fi, i] of [[0, 3], [1, 0]]) { const a = starAt(fi, i); let p0 = [sx(a.x), sy(a.y)]; for (let k = 1; k <= 5; k++) { const u = k / 5, mx = (a.x + kx) / 2 + 0.4, my = (a.y + ky) / 2, x = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mx + u * u * kx, y = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * my + u * u * ky, p1 = [sx(x), sy(y)]; F.cord(q, p0[0], p0[1], p1[0], p1[1], T * 0.13, GOLD, 0.8, cordK, k); p0 = p1; } }
            for (let fi = 0; fi < 2; fi++) for (let i = 0; i < 6; i++) { const p = starAt(fi, i), on = i < S.caught[fi]; F.star(q, sx(p.x), sy(p.y), T * (on ? 0.95 : 0.35), on ? '#BFD8FF' : MS, on ? 1 : 0.6, on ? 1 + 0.15 * Math.sin(t * 2 + i) : 0.15, fi * 6 + i); }
            F.star(q, sx(kx), sy(ky), T * (0.5 + cordK * 0.7), KNOTC, 1, 0.2 + cordK * 0.9, 13); } }
        else { c.save(); c.lineCap = 'round';
          for (let fi = 0; fi < 2; fi++) { const n = S.caught[fi], full = n >= N_STAR; for (let i = 0; i < 6; i++) { if (i === 5 && !full) continue; const a = starAt(fi, i), b = starAt(fi, (i + 1) % 6), on = full || i + 1 < n; c.strokeStyle = on ? 'rgba(226,238,255,.75)' : 'rgba(226,238,255,.14)'; c.lineWidth = on ? 2.5 : 1.5; c.setLineDash(on ? [] : [3, 6]); c.beginPath(); c.moveTo(sx(a.x), sy(a.y)); c.lineTo(sx(b.x), sy(b.y)); c.stroke(); } }
          for (const [fi, i] of [[0, 3], [1, 0]]) { const a = starAt(fi, i); c.strokeStyle = `rgba(255,240,184,${0.12 + cordK * 0.6})`; c.lineWidth = 2; c.setLineDash(cordK >= 1 ? [] : [4, 6]); c.beginPath(); c.moveTo(sx(a.x), sy(a.y)); c.quadraticCurveTo(sx((a.x + kx) / 2 + 0.4), sy((a.y + ky) / 2), sx(kx), sy(ky)); c.stroke(); }
          c.setLineDash([]); c.restore();
          for (let fi = 0; fi < 2; fi++) for (let i = 0; i < 6; i++) { const p = starAt(fi, i), on = i < S.caught[fi], Xs = sx(p.x), Ys = sy(p.y); if (on) { glowAt(c, Xs, Ys, T * 0.9, '#A9C8F0', 0.6 + 0.2 * Math.sin(t * 3 + i)); sparkle(c, Xs, Ys, T * 0.28, WHITE); } else { c.fillStyle = 'rgba(226,238,255,.3)'; c.beginPath(); c.arc(Xs, Ys, T * 0.08, 0, TAU); c.fill(); } }
          glowAt(c, sx(kx), sy(ky), T * (0.7 + cordK * 0.8), GOLD, 0.25 + cordK * 0.5); sparkle(c, sx(kx), sy(ky), T * (0.16 + cordK * 0.2), cordK > 0 ? GOLD_HI : 'rgba(255,240,184,.4)'); }
        // the frost wedges: a slice of the shore riming over, then the ice
        for (const w of S.wedges) { if (q) PG().fx.wedge(q, sx(CX), sy(CY), (R_OUT + 0.15) * T, (R_IN - 0.2) / (R_OUT + 0.15), w.a, w.ha, w.stg, ICE, 1);
          else { const k = w.stg < 1 ? w.stg : 1, ice = w.stg >= 1, fade = ice ? 1 - cl((w.stg - 1.55) / 0.45) : 1; c.save(); c.globalAlpha = (ice ? 0.75 : 0.2 + 0.35 * k) * fade; c.fillStyle = ice ? '#E6F6FF' : '#3A6AA8'; c.beginPath(); c.arc(sx(CX), sy(CY), R_OUT * T, w.a - w.ha, w.a + w.ha); c.arc(sx(CX), sy(CY), (R_IN - 0.2) * T, w.a + w.ha, w.a - w.ha, true); c.closePath(); c.fill(); c.globalAlpha = 0.9 * fade; c.strokeStyle = WHITE; c.lineWidth = 2.5; c.stroke(); c.restore(); } }
        // the landing marks: silver / gold ripples closing in, violet eclipse marks; a stir on the water where each fish leaves
        for (const l of S.leaps) { const Xs = sx(l.x), Ys = sy(l.y), u = cl(l.t / l.life), on = Math.hypot(me.x - l.x, me.y - l.y) < CFG.catchR; if (!onScr(l.x, l.y, 2)) continue;
          if (q) { const F = PG().fx; if (l.kind === 'eel') F.eclipse(q, Xs, Ys, CFG.catchR * T, 1, u, l.sd); else F.ripple(q, Xs, Ys, CFG.catchR * T, l.kind === 'knot' ? KNOTC : SILVER, 1, u, l.kind === 'knot' ? 1 : 0, on);
            if (u < 0.6) F.burst(q, sx(l.sx), sy(l.sy), T * 0.8, l.kind === 'eel' ? EEL : l.kind === 'knot' ? KNOTC : SILVER, 0.5, (S.t * 1.3 + l.sd) % 1, 0, l.sd); }
          else { const col = l.kind === 'eel' ? EEL : l.kind === 'knot' ? KNOTC : SILVER; c.save(); c.fillStyle = l.kind === 'eel' ? 'rgba(40,24,64,.45)' : l.kind === 'knot' ? 'rgba(232,196,106,.25)' : 'rgba(169,200,240,.22)'; ell(c, Xs, Ys, T * CFG.catchR, T * CFG.catchR); c.fill();
            c.strokeStyle = col; c.lineWidth = 3; c.setLineDash(l.kind === 'eel' ? [4, 5] : []); ell(c, Xs, Ys, T * CFG.catchR, T * CFG.catchR); c.stroke(); c.setLineDash([]);
            c.lineWidth = 2; c.globalAlpha = 0.8; ell(c, Xs, Ys, T * CFG.catchR * (1 - u * 0.85), T * CFG.catchR * (1 - u * 0.85)); c.stroke(); c.restore();
            if (l.kind !== 'eel') glowAt(c, Xs, Ys, T * 1.2, l.kind === 'knot' ? GOLD : MS, 0.25 + u * 0.3);
            else { c.save(); c.strokeStyle = EEL_HI; c.lineWidth = 2.5; c.beginPath(); c.moveTo(Xs - T * 0.2, Ys - T * 0.2); c.lineTo(Xs + T * 0.2, Ys + T * 0.2); c.moveTo(Xs + T * 0.2, Ys - T * 0.2); c.lineTo(Xs - T * 0.2, Ys + T * 0.2); c.stroke(); c.restore(); } }
          if (l.kind !== 'eel' && on) label(c, 'CATCH!', Xs, Ys + T * 1.25, T * 0.26, l.kind === 'knot' ? KNOTC : SILVER); } }
      function sparkle(c, x, y, r, col) { c.save(); c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const a = -PI / 2 + i * PI / 4, rr = i % 2 ? r * 0.3 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); c.restore(); }
      function fishShape(c, x, y, s, a, body, fin, glow) { c.save(); c.translate(x, y); c.rotate(a); if (glow) glowAt(c, 0, 0, s * 2.2, glow, 0.6);
        c.beginPath(); c.moveTo(s, 0); c.quadraticCurveTo(s * 0.2, -s * 0.55, -s * 0.6, 0); c.quadraticCurveTo(s * 0.2, s * 0.55, s, 0); c.closePath(); c.fillStyle = body; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
        c.beginPath(); c.moveTo(-s * 0.5, 0); c.lineTo(-s * 1.05, -s * 0.42); c.lineTo(-s * 0.9, 0); c.lineTo(-s * 1.05, s * 0.42); c.closePath(); c.fillStyle = fin; c.fill(); c.stroke();
        c.fillStyle = INK; c.beginPath(); c.arc(s * 0.55, -s * 0.08, s * 0.08, 0, TAU); c.fill(); c.restore(); }
      function eelShape(c, x, y, s, a, t) { c.save(); c.translate(x, y); c.rotate(a); glowAt(c, 0, 0, s * 1.8, '#7A5AA0', 0.35);
        c.strokeStyle = INK; c.lineWidth = s * 0.5; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 8; i++) { const u = i / 8, px = s * (1 - u * 2.2), py = Math.sin(u * 6 + t * 12) * s * 0.22; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
        c.strokeStyle = '#3A2A50'; c.lineWidth = s * 0.34; c.stroke(); c.fillStyle = '#FFF0B8'; c.beginPath(); c.arc(s * 0.85, -s * 0.06, s * 0.08, 0, TAU); c.fill(); c.restore(); }
      function drawAir(c, q) { const T = T_(), t = S.t, P = PG(), lf = lowFx();
        // the leaping fish, in the air over everything (GPU sprites turned along their arcs, their trails as light)
        for (const l of S.leaps) { const u = leapU(l); if (u < 0) continue; const [px, py, z] = arcAt(l, u), [qx, qy, qz] = arcAt(l, Math.max(0, u - 0.06)), Xs = sx(px), Ys = sy(py) - z * T, Xp = sx(qx), Yp = sy(qy) - qz * T, a = Math.atan2(Ys - Yp, Xs - Xp);
          if (q && !lf) { const [tx, ty, tz] = arcAt(l, Math.max(0, u - 0.3)); P.fx.trail(q, Xs, Ys, sx(tx), sy(ty) - tz * T, T * 0.28, l.kind === 'eel' ? EEL : l.kind === 'knot' ? KNOTC : SILVER, 0.9, l.kind === 'eel' ? 2 : l.kind === 'knot' ? 1 : 0, l.sd); }
          const drew = P && P.fish(c, X, l.kind === 'eel' ? 'eel' : l.kind === 'knot' ? 'knot' : 'star', Xs, Ys, a, l.kind === 'knot' ? 1.25 : 1.05);
          if (!drew) { if (l.kind === 'eel') eelShape(c, Xs, Ys, T * 0.5, a, t); else if (l.kind === 'knot') fishShape(c, Xs, Ys, T * 0.55, a, '#F2CF6A', '#FFF0B8', '#E8C46A'); else { fishShape(c, Xs, Ys, T * 0.42, a, '#E8EEF8', '#A9C8F0', '#A9C8F0'); sparkle(c, Xs, Ys, T * 0.14, WHITE); } }
          else if (q && l.kind !== 'eel') P.fx.star(q, Xs, Ys, T * 0.5, l.kind === 'knot' ? KNOTC : SILVER, 0.7, 0.6, l.sd); }
        // caught stars flying up into the reflection
        for (const f of S.flies) { const p = starAt(f.fi, f.idx), u = f.t, e = 1 - (1 - u) * (1 - u), x = f.x + (p.x - f.x) * e, y = f.y + (p.y - f.y) * e, Xs = sx(x), Ys = sy(y) - Math.sin(u * PI) * T * 2.4;
          if (q) { const u2 = Math.max(0, u - 0.12), e2 = 1 - (1 - u2) * (1 - u2), X2 = sx(f.x + (p.x - f.x) * e2), Y2 = sy(f.y + (p.y - f.y) * e2) - Math.sin(u2 * PI) * T * 2.4; P.fx.trail(q, Xs, Ys, X2, Y2, T * 0.22, '#BFD8FF', 0.9, 0, f.idx); P.fx.star(q, Xs, Ys, T * 0.8, '#BFD8FF', 1, 1.2, f.idx); }
          else { glowAt(c, Xs, Ys, T * 0.8, '#A9C8F0', 0.8 * (1 - u * 0.5)); sparkle(c, Xs, Ys, T * 0.22, WHITE); } }
        // splashes, golden bursts, ice shattering
        for (const f of S.fx) { const u = f.t / f.max; if (!onScr(f.x, f.y, 3)) continue; if (q) P.fx.burst(q, sx(f.x), sy(f.y) - f.z * T, f.r * T, f.col, 1, u, f.mode, f.sd);
          else { c.save(); c.globalAlpha = 0.6 * (1 - u); c.strokeStyle = f.col; c.lineWidth = 2; ell(c, sx(f.x), sy(f.y), f.r * T * (0.3 + u), f.r * T * (0.3 + u)); c.stroke(); c.restore(); } } }
      // the moon gate (Rift 08's painted leaves, sliding apart; three crescents, one lit per round won), drawn in its row
      function drawGate(c, Xs, Ys, T) { if (HG && HG.gate(c, Xs, Ys, T)) return; /* vNEXT HD */ const t = S.t, lit = Math.min(3, (S.round > 1 ? S.round - 1 : 0) + (S.won ? 1 : 0)), k = G.open, MPx = MPp();
        let drew = false; try { drew = !!(MPx && MPx.stage && MPx.live(X) && MPx.stage.gate(c, X, DOOR[0][0], DOOR[2][0] + 1, DOOR[0][1], k, lit, 3, t)); } catch (e) { drew = false; }
        if (drew) return; const X0 = sx(DOOR[0][0]), X1 = sx(DOOR[2][0] + 1), Yb = sy(DOOR[0][1] + 1), hp = T * 2.5, w = (X1 - X0) / 2, sh = k * w; c.save(); c.beginPath(); c.rect(X0, Yb - hp - T, X1 - X0, hp + T * 1.2); c.clip();
        c.fillStyle = '#C8C4D0'; c.strokeStyle = INK; c.lineWidth = 2; c.fillRect(X0 - sh, Yb - hp, w, hp); c.strokeRect(X0 - sh, Yb - hp, w, hp); c.fillRect(X0 + w + sh, Yb - hp, w, hp); c.strokeRect(X0 + w + sh, Yb - hp, w, hp); c.restore();
        for (let i = 0; i < 3; i++) { const x = X0 + (X1 - X0) * (i + 1) / 4, y = Yb - hp * 0.6; glowAt(c, x, y, T * 0.6, i < lit ? GOLD : MS, (i < lit ? 0.6 : 0.15) * (1 - k)); } }
      H.obj({ x: GATE.x, y: GATE.y, dy: 0.3, kind: 'pisgate', r: 0.1, label: '', draw(c, Xs, Ys, T) { drawGate(c, Xs, Ys, T); } });
      // the GPU painter's pass (one under, one over), or none
      function fxPass(c, f) { if (!gpuFx()) { f(c, null); return; } const N = NMv(); let Q = null; try { Q = N.FGFX.begin(c, null); } catch (e) { Q = null; } if (!Q) { f(c, null); return; }
        const q = (k, x, y, ux, uy, vx, vy, col, a, q0, q1, q2) => Q.quad(k, x, y, ux, uy, vx, vy, col, a, q0, q1, q2); try { f(c, q); } finally { try { N.FGFX.flush(c); } catch (e) {} } }
      function drawGround(c) { const T = T_(), t = S.t;
        if (HG && HG.ground(c, label)) { /* (the castle's own layer, E, is not laid over it: its warm glows, dust and the brood's marks belong to the old look) */ const B = PB(); if (G.phase === 'boss' && B && typeof B.drawGround === 'function') { try { B.drawGround(c); } catch (e) {} } return; }   /* vNEXT HD */
        if (G.phase !== 'boss' || onScr(CX, CY, R_IN + 2)) drawPool(c, T, t);
        drawDais(c, T, t);
        fxPass(c, (c2, q) => { if (G.phase !== 'boss' && G.phase !== 'won') drawGroundAll(c2, q); else if (onScr(CX, CY, R_IN + 1) && q) PG().fx.pool(q, sx(CX), sy(CY), R_IN * T, MS, 0.9, 1, 3.1, still());
          if (q && onScr(BA.x, BA.y, BR + 1)) { const F = PG().fx, boss = G.phase === 'boss'; F.runes(q, sx(BA.x), sy(BA.y), 2.55 * T, MS, 0.9, boss ? 0.8 : 0.45, still() ? 0 : 1); if (!lowFx()) F.runes(q, sx(BA.x), sy(BA.y), (BR - 1.25) * T, '#BFD8FF', 0.7, boss ? 0.45 : 0.25, still() ? 0 : -1); }
          if (q && G.phase === 'open' && onScr(GATE.x, GATE.y, 3)) PG().fx.ripple(q, sx(CKPT.x), sy(CKPT.y), T * 1.1, GOLD_HI, 0.6, 0.5 + 0.5 * Math.sin(t * 2), 1, false); });
        if (E.drawGround) { try { E.drawGround(c); } catch (e) {} }
        const B = PB(); if (G.phase === 'boss' && B && typeof B.drawGround === 'function') { try { B.drawGround(c); } catch (e) {} } }
      function drawOver(c) { if (!(HG && HG.over(c))) /* vNEXT HD */ fxPass(c, (c2, q) => drawAir(c2, q));
        if (E.drawOver && !(HG && HG.on())) { try { E.drawOver(c); } catch (e) {} }
        const B = PB(); if (G.phase === 'boss' && B && typeof B.drawOver === 'function') { try { B.drawOver(c); } catch (e) {} } }

      const mod = { S, G, geo: { BA, BR, CX, CY, R_IN, R_OUT, GATE, DOOR, CKPT, START, MW, MH, BRIDGE_Y }, CFG, ROUNDS, FISH, shore,
        update, startRound, leap, wedge,
        // test hooks: the trial won (the gate opens), the current round finished, the pet put on the dais, the boss's loss
        win() { if (S.won) return false; S.round = 3; S.caught = [N_STAR, N_STAR]; S.knot = N_KNOT; trialWon(); return true; },
        solveRound() { if (S.st !== 'play') return false; if (S.round === 1) { S.caught[0] = N_STAR; roundDone(); } else if (S.round === 2) { S.caught = [N_STAR, N_STAR]; roundDone(); } else { S.knot = N_KNOT; trialWon(); } return true; },
        toArena() { if (G.phase === 'opening') { G.openT = CFG.open; G.open = 1; doorSet(true); opened(); } if (G.phase !== 'open') return false; me.x = BA.x; me.y = BA.y + 3; me.vx = me.vy = 0; return true; },
        hint() { if (G.phase === 'open') return { x: BA.x, y: BA.y + BR - 2 }; if (G.phase !== 'trial' || S.won) return null; let best = null, bd = 1e9; for (const l of S.leaps) { if (l.kind === 'eel') continue; const d = Math.hypot(me.x - l.x, me.y - l.y); if (d < bd) { bd = d; best = l; } } return best && bd > 6 ? best : null; },
        goal() { if (G.phase === 'boss') { const B = PB(); return B && typeof B.goal === 'function' ? B.goal() : 'Face Leviathan on its dais'; }
          if (G.phase === 'won' || self.done) return 'Pisces wakes'; if (G.phase === 'opening') return 'The moon gate opens…'; if (G.phase === 'open') return G.fromCk ? 'Checkpoint · cross to the dais' : 'Cross the bridge to the dais when ready'; if (G.phase === 'sealing') return 'The moon gate closes';
          if (S.won) return 'Pisces wakes'; if (S.st === 'intro') return 'The Silverline Basin'; if (S.st === 'inter') return 'Something swims beneath the starlight…';
          if (S.round === 3) return `The golden knot · ${S.knot}/${N_KNOT} in a row`; const fi = S.round - 1; let s = `Stars of Pisces ${S.caught[fi]}/${N_STAR} · stand in the silver ripples`; if (S.wedges.some(w => w.stg < 1)) s += ' · FROST: step out!'; return s; },
        objectives() { if (G.phase === 'boss') { const B = PB(); return B && typeof B.objectives === 'function' ? B.objectives() : []; } if (G.phase !== 'trial' || !S.round || S.won) return [];
          const out = [{ t: `Round ${S.round} of 3: ${ROUNDS[S.round].name.toLowerCase()}`, p: (S.round - 1 + (S.st === 'play' ? 0 : 1)) / 3, col: S.round === 3 ? GOLD_HI : SILVER, done: S.st !== 'play' }];
          if (S.round >= 2) out.push({ t: 'Frost: step out of the rime', col: '#BFEFFF' });
          return out; },
        cam() { if (G.phase === 'boss') { const B = PB(); if (B && typeof B.cam === 'function') { try { const v = B.cam(); if (v) return v; } catch (e) {} } return null; }
          const port = X.W() < X.H(), zb = port ? 0.52 : 0.66;
          if (G.phase === 'opening' || G.phase === 'sealing') return { x: GATE.x, y: G.phase === 'sealing' ? 25 : 30, k: 0.8, zoom: zb };
          if (G.phase === 'open') return { x: BA.x, y: lerp(BA.y + 6, me.y, 0.5), k: 0.3, zoom: zb * 0.9 };
          if (S.st === 'inter') return { x: CX, y: CY, k: 0.6, zoom: zb * 0.95 };
          return { x: CX, y: CY + 0.6, k: port ? 0.22 : 0.3, zoom: zb }; },
        hideHud() { const B = PB(); if (G.phase === 'boss' && B && typeof B.hideHud === 'function') return !!B.hideHud(); return false; },
        onBossDeath(m) { const B = PB(); return G.phase === 'boss' && B && typeof B.onBossDeath === 'function' ? !!B.onBossDeath(m) : false; },
        drawGround, drawOver, leave() {}, teardown };
      function teardown() { const B = PB(); if (B && typeof B.stop === 'function') { try { B.stop(); } catch (e) {} } if (B && B.letGo) B.letGo(); /* vNEXT HD: the new body goes with the gate */ S.leaps = []; S.wedges = []; }
      LIVE = mod; return mod;
    },
  });
  /* ---- letting go: when the dungeon game closes or a new one is made, the boss is stopped (its GPU meshes given back) ---- */
  let LIVE = null;
  function release() { const m = LIVE; LIVE = null; if (m) { try { m.teardown(); } catch (e) {} } }
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(() => { if (LIVE) release(); }); } catch (e) {}
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__pisRel) { const c0 = GD.create; GD.__pisRel = 1; GD.create = function () { if (LIVE) release(); const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { if (LIVE) release(); return d0.apply(this, arguments); }; } return api; }; } } catch (e) {}
  if (typeof window !== 'undefined') window.PISCES_GATE = { get live() { return LIVE; }, release, LAYOUT, CFG, ROUNDS, FISH, BA, BR, CX, CY, R_IN, R_OUT, GATE, DOOR, MW, MH };
})();
