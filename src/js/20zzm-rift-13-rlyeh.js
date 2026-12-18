/* ---------- (v571 R13) Rift 13: R'lyeh Above the World — the foundation ----------
   The final rift (the user's brief, docs/RIFT13-BRIEF.md): three separate dungeons (Fear, Love, Sadness) behind three doors of one hall,
   their order set by one fair die roll for the whole run, a guardian at the end of each, then Cthulhu in the hall turned over.
   Built in stages (docs/NOTES.md v571..): this file is the foundation and the first door.
     Stages (Rf.stages, indices fixed for saves): 0 The Hall of Three Doors (the hub)   1 Fear · The Hanging Maw   2 Love · Evermore
       3 Sadness · The Rain That Remembers   4 Cthulhu (the hall turned over)   (R13 RM, 20zzmr) 5 6 7 the guardians' own rooms (Azathoth,
       Xoth, Yog-Sothoth): a door's dungeon leads to its room through the teleporter at the last kill, the room back to the hall. The hub is not a checkpoint of its own: Rf.nextAfter(i)
       says where a won stage leads (the hall -> the active door's stage; a door -> the hall; the third door -> the hall, whose die
       has opened into the launch ring), riftFinish (21b) and the arcade's Next (12) ask it.
     The run (st.rift.r13): { run, die (0 none yet, 1..6), done (the letters of the doors cleared this run: f l s) }. The die is rolled
       once a run and written at once (a skipped animation, a double tap, a reload: the same order); its face picks one of the six
       orders (ORDERS), every order visiting each door once. A door not built yet is passed over until it is (said on its arch).
     Surfaces (the brief's ceilings and walls): a stage's map holds every surface of its dungeon in one coordinate system, each tile
       with an orientation (0 the floor, PI a ceiling, +-PI/2 a wall; a folding causeway's tiles turn gradually between). 20b turns
       the camera (g.roll.a) about the screen's centre and draws each thing upright on its own surface (so what walks on the surface the
       pet stands on is upright, what walks on another seen across the gulf is not); the stick moves in the screen's directions.
       This module eases the roll to the surface under the pet, and turns it through a gravity well's jump (an authored half turn).
     Gravity wells: paired pads; stepping onto a lit pad launches the pet through the air between them (held safe, no attacks, no
       targeting), paws first, onto the other pad; both ways. The way back is the same well. */
const R13 = (() => {
  const TAU = Math.PI * 2, PI = Math.PI;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u, ease = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a, 0, 1)})`; };
  const calm = () => (typeof st !== 'undefined' && st && !!st.lowFx) || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const ell = (c, x, y, rx, ry, a) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU); };
  const glowAt = (c, x, y, r, col, a) => { if (!(a > 0.01) || !(r > 0.5)) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0)); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
  const PAL = { DAIS: '#18221F', DAIS_HI: '#2E3D37', DAIS_D: '#0B110F', GOLD: '#D9B35F', GOLD_HI: '#FFE2A0', GOLD_D: '#8A6A2E', SEA: '#1FB8B0', SEA_HI: '#8FF0E4',
    FEAR: '#FF4D6A', FEAR_D: '#7A1830', LOVE: '#FF8FC8', LOVE_D: '#3E8F5A', SAD: '#7FA8FF', SAD_D: '#2A3C8A', INK: '#120D14',
    BASALT: '#2A2333', BASALT_HI: '#4A3C58', TIMBER: '#6B4A36', TIMBER_HI: '#A0745A', TIMBER_D: '#3A2418', ROPE: '#E8E0CC', VIOLET: '#8E6BD0', EMBER: '#FF6A4A' };

  /* ======================= the run: the die, the order, the doors ======================= */
  const DOORS = {
    fear: { id: 'fear', name: 'Fear', title: 'The Hanging Maw', stage: 1, col: PAL.FEAR, built: true, guardian: 'Azathoth, The Eternal Chaos' },
    love: { id: 'love', name: 'Love', title: 'Evermore, the Deathly Paradise', stage: 2, col: PAL.LOVE, built: false, guardian: 'Xoth, the Heart of the Drowned Star' },
    sad: { id: 'sad', name: 'Sadness', title: 'The Rain That Remembers', stage: 3, col: PAL.SAD, built: false, guardian: 'Yog-Sothoth, The All Knowing' },
  };
  const DOOR_IDS = ['fear', 'love', 'sad'];
  /* one fair roll covers every order exactly once (the brief's table) */
  const ORDERS = [null, ['fear', 'love', 'sad'], ['fear', 'sad', 'love'], ['love', 'fear', 'sad'], ['love', 'sad', 'fear'], ['sad', 'fear', 'love'], ['sad', 'love', 'fear']];
  const RSt = () => (typeof riftState === 'function' ? riftState() : (st.rift || (st.rift = { seals: {}, prog: {}, gates: {} })));
  function run() { const r = RSt(); if (!r.r13 || typeof r.r13 !== 'object') r.r13 = { run: 0, die: 0, done: '' }; return r.r13; }
  const order = () => ORDERS[run().die] || null;
  const isDone = id => run().done.indexOf(id[0]) >= 0;
  const allDone = () => DOOR_IDS.every(isDone);
  /* the door that is open now: the first of the order not cleared this run (one not built yet is passed over, and says so) */
  function activeDoor() { const o = order(); if (!o) return null; for (const id of o) if (!isDone(id) && DOORS[id].built) return id; return null; }
  const saveNow = () => { try { if (typeof saveLocalNow === 'function') saveLocalNow(); else if (typeof saveSoon === 'function') saveSoon(); } catch (e) {} };
  /* the roll: once a run, written before anything is shown */
  function rollDie(forced) { const R = run(); if (R.die) return R.die; R.die = forced >= 1 && forced <= 6 ? forced : 1 + Math.floor(Math.random() * 6); R.run = (R.run | 0) + 1; R.done = ''; delete R.pend; R.paid = ''; saveNow(); return R.die; }
  function markDone(id) { const R = run(); if (R.done.indexOf(id[0]) < 0) R.done += id[0]; saveNow(); }
  function freshRun() { const R = run(); R.die = 0; R.done = ''; delete R.pend; R.paid = ''; delete R.back; saveNow(); }
  /* where a won stage leads (riftFinish, the arcade's Next). (R13 RM) Each door's dungeon leads to its guardian's own room (5 Fear,
     6 Love, 7 Sadness: 20zzmr R13_ROOMS, through the teleporter at the last kill), the room back to the hall; without a room, the hall */
  const roomOf = i => (i >= 1 && i <= 3 && Rf && Rf.stages && Rf.stages[i + 4] ? i + 4 : 0);
  function nextAfter(i) { if (i === 0) { const a = activeDoor(); return a ? DOORS[a].stage : allDone() ? 4 : 0; } if (i >= 1 && i <= 3) return roomOf(i); if (i >= 5 && i <= 7) return 0; return 4; }

  /* ======================= the layouts (built in code: grids of characters) ======================= */
  function grid(W, H, ch) { const G = []; for (let y = 0; y < H; y++) G.push(new Array(W).fill(ch)); return G; }
  const put = (G, x, y, ch) => { if (y >= 0 && y < G.length && x >= 0 && x < G[0].length) G[y][x] = ch; };
  const fillRect = (G, x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(G, x, y, ch); };
  const fillDisc = (G, cx, cy, r, ch, r0) => { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= r && (!r0 || d >= r0)) put(G, x, y, ch); } };
  const thick = (G, x0, y0, x1, y1, w, ch) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1; for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(x0, x1, u), y = lerp(y0, y1, u); fillDisc(G, x, y, w / 2, ch); } };
  const rows = G => G.map(r => r.join(''));

  /* ---- the hall: a round black-green dais between two oceans; the die over its pool; three doors on the north rim ---- */
  const HALL = (() => { const W = 31, H = 31, G = grid(W, H, '~'), cx = 15.5, cy = 16.5;
    fillDisc(G, cx, cy, 11.6, '.'); fillDisc(G, cx, cy, 2.2, 'm');   // (the shallow pool under the die: wading slows the pet)
    put(G, 15, 26, 'S'); put(G, 15, 16, 'D'); put(G, 7, 9, 'F'); put(G, 15, 5, 'L'); put(G, 23, 9, 'A');
    return { layout: rows(G), legend: { D: {}, F: {}, L: {}, A: {} }, cx, cy }; })();

  /* ---- Fear: the cliff town round the bell shaft (W x H tiles; the playable surfaces about 1.5x a Rift 12 dungeon's: 1,100 tiles) ----
     Surfaces: 0 the town's floors (the first roof, the switchbacks, the bell's spiral walkway, the lower terrace, the wind shelves,
     Whiskling Cliff); PI the inverted market (its homes hanging under the steps); PI/2 the cliff wall the striped awning carries the pet
     onto; the awning and the drop back to the bell's walkway are folding causeways (their tiles turn gradually). */
  const FEAR = (() => { const W = 74, H = 58, G = grid(W, H, '~'), S = []; for (let y = 0; y < H; y++) S.push(new Array(W).fill(null));
    const surf = (x0, y0, x1, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (G[y] && G[y][x] && G[y][x] !== '~' && S[y][x] == null) S[y][x] = f(x, y); };
    // the first broken roof (the start) and the switchbacks up the cliff
    fillRect(G, 4, 46, 13, 52, '.');
    thick(G, 13, 49, 25, 49, 3, '.'); thick(G, 25, 49, 25, 43, 3, '.'); thick(G, 25, 43, 14, 43, 3, '.'); thick(G, 14, 43, 14, 37, 3, '.'); thick(G, 14, 37, 27, 33, 3, '.');
    // the bell shaft: a void ringed by the spiral walkway
    const bx = 37, by = 30; fillDisc(G, bx, by, 9.2, '.', 5.6);
    // the lower terrace south of the shaft, and its stair up to the walkway (a loop back to the switchbacks)
    fillRect(G, 28, 44, 45, 52, '.'); thick(G, 36, 38, 36, 44, 3, '.'); thick(G, 26, 49, 28, 49, 3, '.');
    // the inverted market (a ceiling) north-west, its stalls; the striped awning (a causeway) east onto the cliff wall; the drop back down
    fillRect(G, 3, 3, 20, 14, '.');
    thick(G, 20, 8, 31, 8, 3, '='); fillRect(G, 31, 4, 41, 12, '.'); thick(G, 38, 12, 38, 20, 3, '=');
    // the wind shelves east to Whiskling Cliff (three, crossed twice), and the broad promontory
    thick(G, 46, 26, 59, 24, 2, '.'); thick(G, 46, 30, 59, 30, 2, '.'); thick(G, 46, 34, 59, 36, 2, '.'); thick(G, 52, 25, 52, 35, 2, '.'); thick(G, 57, 24, 57, 36, 2, '.');
    fillDisc(G, 65.5, 30.5, 7.6, '.');
    // the marks: the start, the wells (pairs a-b, c-d, e-f), the guardian's rest
    put(G, 8, 50, 'S');
    put(G, 10, 47, 'a'); put(G, 11, 9, 'b');      // the first roof -> the inverted market (a half turn)
    put(G, 30, 29, 'c'); put(G, 44, 31, 'd');     // across the bell shaft (the opposite half of the stair)
    put(G, 41, 24, 'e'); put(G, 16, 12, 'f');     // the walkway's north rim -> back above the market's stalls
    put(G, 65, 30, 'G');
    // the surfaces
    surf(3, 3, 20, 14, () => PI);                                                   // the inverted market
    surf(20, 6, 30, 10, x => lerp(PI, PI / 2, cl((x - 20) / 10, 0, 1)));            // the awning: the ceiling turning to the wall
    surf(31, 4, 41, 12, () => PI / 2);                                              // the cliff wall
    surf(36, 13, 40, 21, (x, y) => lerp(PI / 2, 0, cl((y - 12) / 8, 0, 1)));          // the drop back down to the walkway
    surf(0, 0, W - 1, H - 1, () => 0);                                              // everything else: the town's floors
    // the gaps take the surface of the nearest ground (what flies over them is drawn upright for that side)
    const Q = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (S[y][x] != null) Q.push([x, y]);
    for (let qi = 0; qi < Q.length; qi++) { const [x, y] = Q[qi]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H || S[Y][X] != null) continue; S[Y][X] = S[y][x]; Q.push([X, Y]); } }
    const SA = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) SA[y * W + x] = S[y][x] || 0;
    let walk = 0; for (const r of G) for (const ch of r) if (ch !== '~') walk++;
    const legend = { a: {}, b: {}, c: {}, d: {}, e: {}, f: {}, G: {} };
    return { layout: rows(G), legend, W, H, SA, walk, bell: { x: bx, y: by }, roof: { x0: 4, y0: 46, x1: 13, y1: 52 } }; })();

  /* ======================= the lands (BIOMES) ======================= */
  const T_SHADE = (c, X, Y, T, a) => { c.fillStyle = `rgba(0,0,0,${a})`; c.fillRect(X, Y, T, T); };
  const rnd = s => { let x = s | 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; };
  function daisFloor(c, X, Y, T, h, h2, x, y) { const R = rnd(x * 7919 + y * 104729 + 7); c.save(); c.beginPath(); c.rect(X, Y, T, T); c.clip();
    const g = c.createLinearGradient(X, Y, X + T, Y + T); g.addColorStop(0, 'rgba(120,200,170,.10)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.22)'); c.fillStyle = g; c.fillRect(X, Y, T, T);
    // the swirl inlay and the twelve gold seal lines (polar about the hall's centre)
    const dx = x + 0.5 - (HALL.cx + 1), dy = y + 0.5 - (HALL.cy + 1), d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (R() < 0.3) { c.strokeStyle = 'rgba(180,230,210,.12)'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.arc(X + R() * T, Y + R() * T, T * (0.3 + R() * 0.4), R() * TAU, R() * TAU + 2); c.stroke(); }
    c.restore(); }
  function plankFloor(c, X, Y, T, h, h2, x, y) { const R = rnd(x * 3301 + y * 7717 + 11); c.save(); c.beginPath(); c.rect(X, Y, T, T); c.clip();
    const vert = ((x * 7 + y * 3) % 5) < 2, n = 3;
    for (let i = 0; i < n; i++) { const t0 = i / n, sh = (R() - 0.5) * 0.18; c.fillStyle = `rgba(${sh > 0 ? '255,230,200' : '0,0,0'},${Math.abs(sh)})`; if (vert) c.fillRect(X + t0 * T, Y, T / n, T); else c.fillRect(X, Y + t0 * T, T, T / n);
      c.fillStyle = 'rgba(20,10,6,.45)'; if (vert) c.fillRect(X + t0 * T, Y, Math.max(1, T * 0.025), T); else c.fillRect(X, Y + t0 * T, T, Math.max(1, T * 0.025)); }
    if (R() < 0.35) { c.fillStyle = 'rgba(40,22,14,.7)'; c.beginPath(); c.arc(X + R() * T, Y + R() * T, Math.max(0.8, T * 0.025), 0, TAU); c.fill(); }   // a rusted nail
    if (R() < 0.12) { c.fillStyle = 'rgba(255,77,106,.10)'; c.fillRect(X, Y, T, T); }   // a joint the breath lights red
    c.restore(); }
  function basaltWall(c, X, Y, T, H, h, x, lw, B) { const g = c.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, '#3E3250'); g.addColorStop(0.4, B.face); g.addColorStop(1, B.faceD); c.fillStyle = g; c.fillRect(X, Y, T + 0.5, H);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = Math.max(1, lw * 0.5); for (let i = 0; i < 2; i++) { const xx = X + T * (0.25 + 0.5 * i); c.beginPath(); c.moveTo(xx, Y); c.lineTo(xx + T * 0.06, Y + H); c.stroke(); }
    c.fillStyle = 'rgba(255,77,106,.16)'; c.fillRect(X + T * 0.48, Y + H * 0.2, Math.max(1, T * 0.04), H * 0.6); }
  function ropeBridge(c, x, y, X, Y, T, isGap) { const horiz = isGap(x, y - 1) || isGap(x, y + 1); c.fillStyle = PAL.TIMBER; c.fillRect(X, Y, T, T);
    c.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 1; i < 4; i++) { if (horiz) c.fillRect(X + i * T / 4, Y, Math.max(1, T * 0.03), T); else c.fillRect(X, Y + i * T / 4, T, Math.max(1, T * 0.03)); }
    // the striped awning's red and white (the folding causeways are drawn as cloth over the timber)
    const stripe = ((horiz ? x : y) % 2) === 0; c.fillStyle = stripe ? 'rgba(214,52,64,.55)' : 'rgba(240,232,220,.5)'; c.fillRect(X, Y, T, T);
    c.fillStyle = PAL.ROPE; if (horiz) { c.fillRect(X, Y + T * 0.04, T, Math.max(1, T * 0.06)); c.fillRect(X, Y + T * 0.9, T, Math.max(1, T * 0.06)); } else { c.fillRect(X + T * 0.04, Y, Math.max(1, T * 0.06), T); c.fillRect(X + T * 0.9, Y, Math.max(1, T * 0.06), T); } }
  function ropeEdge(c, x, y, X, Y, T) { c.fillStyle = PAL.TIMBER_D; c.fillRect(X + T * 0.02, Y, T * 0.96, T * 0.12); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(X + T * 0.1, Y + T * 0.12, T * 0.8, T * 0.08); }
  let LANDS_SET = false;
  function lands() { if (LANDS_SET || typeof BIOMES === 'undefined') return; LANDS_SET = true;
    const land = o => Object.assign({ rift: true, tile: 'keep', out: true, ambient: 'motes', hazard: 'laser', gap: 'cathdeep', propN: [0, 1], props: [], darkRGB: '8,6,14' }, o);
    BIOMES.r13hall = land({ name: 'The Hall of Three Doors', dark: 0.08, bg: '#06101A', fog: '#06101A', accent: PAL.GOLD_HI, light: PAL.SEA_HI, bridgeCol: PAL.DAIS_HI, deco: PAL.GOLD, bridgeFn: ropeBridge, bridgeEdge: ropeEdge,
      floor: ['#1A2723', '#17231F', '#1D2B26'], grout: '#0A100E', hi: '#34483F', top: '#2C3B35', face: '#1C2824', faceD: '#0A100E', cliff: '#050A09', grade: 'rgba(143,240,228,.03)', wallBand: PAL.GOLD, floorFn: daisFloor });
    BIOMES.r13fear = land({ name: 'The Hanging Maw', dark: 0.18, bg: '#120A1C', fog: '#120A1C', accent: PAL.FEAR, light: '#FFB48A', bridgeCol: PAL.TIMBER, deco: PAL.ROPE, bridgeFn: ropeBridge, bridgeEdge: ropeEdge, wallFn: basaltWall,
      floor: ['#4A3426', '#442F22', '#52392A'], grout: '#1E120C', hi: '#7A5640', top: '#3A2E48', face: '#2A2236', faceD: '#120C18', cliff: '#0C0812', grade: 'rgba(255,77,106,.03)', wallBand: PAL.TIMBER_D, floorFn: plankFloor });
    if (typeof BIOME_ORDER !== 'undefined') BIOME_ORDER.push('r13hall', 'r13fear');
    if (typeof DARK_COL !== 'undefined') DARK_COL.r13hall = '4,10,9', DARK_COL.r13fear = '10,6,16';
    if (typeof ROOM_SHAPES !== 'undefined') ROOM_SHAPES.r13hall = ROOM_SHAPES.r13fear = ['oval'];
  }
  lands();

  /* ======================= Fear's brood (stats; the pictures below, plain 2D baked once into the sprite cache) ======================= */
  const FEAR_MONS = ['latchling', 'galehound', 'bellwidow', 'hollowchoir'];
  if (typeof MON !== 'undefined') Object.assign(MON, {
    latchling: { name: 'Latchling', from: 999, hp: 220, spd: 1.6, r: 0.48, dmg: 22, xp: 20, coin: 1.0, color: '#4A2A36', bio: 'r13fear', tip: 'A flat, armoured mouth that folds against the stone. Its teeth click twice before a straight pounce: sidestep and punish the landing.', kit: [] },
    galehound: { name: 'Gale Hound', from: 999, hp: 300, spd: 2.1, r: 0.62, dmg: 20, xp: 22, coin: 1.1, color: '#5A3F70', bio: 'r13fear', tip: 'A starved hound on hooked forelegs. Its ribs swell before it breathes a narrow pushing gust; windblown cloth marks the lane.', kit: [] },
    bellwidow: { name: 'Bell Widow', from: 999, hp: 280, spd: 1.0, r: 0.6, dmg: 24, xp: 23, coin: 1.2, color: '#8A6A3A', fly: true, bio: 'r13fear', tip: 'A thin spider hanging a toothed bell from its thread. A ringing circle shows where the bell falls; after it lands the widow hangs within reach.', kit: [] },
    hollowchoir: { name: 'Hollow Choir', from: 999, hp: 520, spd: 0.85, r: 0.78, dmg: 21, xp: 28, coin: 1.5, color: '#8A2A40', bio: 'r13fear', tip: 'Two joined mouths on one body: one inhales while the other sings a cone. Count it once.', kit: [] },
  });
  if (typeof DunArt !== 'undefined') { const { MP, EXT, NF, shade, stroke, lwOf, LN } = DunArt;
    const ink = (c, lw) => { c.strokeStyle = LN || '#2B2433'; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); };
    const teeth = (c, x0, y0, x1, y1, n, h, col, up) => { const dx = (x1 - x0) / n, dy = (y1 - y0) / n; c.beginPath(); for (let i = 0; i < n; i++) { const ax = x0 + dx * i, ay = y0 + dy * i, bx = ax + dx, by = ay + dy, mx = (ax + bx) / 2, my = (ay + by) / 2 + (up ? -h : h); c.moveTo(ax, ay); c.lineTo(mx, my); c.lineTo(bx, by); } c.fillStyle = col || '#F2E8D8'; c.fill(); c.strokeStyle = 'rgba(60,20,30,.5)'; c.lineWidth = 0.8; c.stroke(); };
    const shadow = (c, r, w) => { c.fillStyle = 'rgba(8,4,12,.34)'; ell(c, 0, r * 0.62, r * (w || 0.9), r * 0.22); c.fill(); };
    Object.assign(EXT, { latchling: 1.5, galehound: 1.8, bellwidow: 2.0, hollowchoir: 1.7 }); Object.assign(NF, { latchling: 4, galehound: 6, bellwidow: 4, hollowchoir: 4 });
    Object.assign(MP, {
      /* a flat, armoured toothed mouth on six hooked legs (folded flat; 'aim' it lifts and clicks) */
      latchling(c, r, ph, o) { const lw = lwOf(r), md = o.mode, open = md === 'aim' ? 0.55 + 0.35 * Math.abs(Math.sin(ph * TAU * 2)) : 0.18 + 0.06 * Math.sin(ph * TAU), lift = md === 'leap' ? -r * 0.25 : 0;
        shadow(c, r, 1.0); c.save(); c.translate(0, lift);
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const kx = s * r * (0.55 + i * 0.16), ky = r * (0.1 + i * 0.12), step = Math.sin(ph * TAU * 2 + i + (s > 0 ? PI : 0)) * r * 0.06; c.strokeStyle = '#1E1016'; c.lineWidth = Math.max(1.2, r * 0.07); c.lineCap = 'round'; c.beginPath(); c.moveTo(s * r * 0.35, r * 0.15); c.quadraticCurveTo(kx, ky - r * 0.25, kx + s * r * 0.12 + step, r * 0.58); c.stroke(); }
        // the lower jaw, the tongue, the upper shell (basalt plates, red seams)
        ell(c, 0, r * 0.2, r * 0.86, r * 0.34); c.fillStyle = shade(c, '#5A1E2A', r, 0, r * 0.1, 0.35); c.fill(); ink(c, lw);
        ell(c, 0, r * 0.14, r * 0.66, r * 0.2 * (0.4 + open)); c.fillStyle = '#2A0810'; c.fill(); glowAt(c, 0, r * 0.14, r * 0.5, PAL.FEAR, 0.25 + open * 0.3);
        teeth(c, -r * 0.7, r * 0.12, r * 0.7, r * 0.12, 9, r * 0.12, '#F4EADA', true);
        c.save(); c.translate(0, -r * open * 0.45); ell(c, 0, -r * 0.02, r * 0.9, r * 0.42); c.fillStyle = shade(c, PAL.BASALT_HI, r, -r * 0.3, -r * 0.3, 0.45); c.fill(); ink(c, lw);
        c.strokeStyle = 'rgba(255,77,106,.55)'; c.lineWidth = Math.max(1, r * 0.04); for (const a of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(a * r * 1.2, -r * 0.36); c.quadraticCurveTo(a * r * 0.9, -r * 0.05, a * r * 0.6, r * 0.12); c.stroke(); }
        teeth(c, -r * 0.72, r * 0.14, r * 0.72, r * 0.14, 9, r * 0.14, '#FFF6E8', false);
        c.fillStyle = 'rgba(255,255,255,.22)'; ell(c, -r * 0.32, -r * 0.22, r * 0.3, r * 0.08, -0.2); c.fill();
        for (const s of [-1, 1]) { c.fillStyle = '#FF6A4A'; ell(c, s * r * 0.28, -r * 0.16, r * 0.07, r * 0.05); c.fill(); glowAt(c, s * r * 0.28, -r * 0.16, r * 0.18, PAL.EMBER, 0.6); }
        c.restore(); c.restore(); },
      /* a starved hound: hooked forelegs, a bare ribcage round a dark-red heart sac, a wind-torn violet mane ('aim' the ribs swell) */
      galehound(c, r, ph, o) { const lw = lwOf(r), md = o.mode, run = Math.sin(ph * TAU), swell = md === 'aim' ? 0.25 : 0.05 * Math.sin(ph * TAU * 2);
        shadow(c, r, 1.0);
        for (const [x, k] of [[-0.45, 1], [-0.25, -1], [0.4, 1], [0.6, -1]]) { const fx = x * r + run * k * r * 0.14; c.strokeStyle = '#3E2A4E'; c.lineWidth = Math.max(1.4, r * 0.09); c.lineCap = 'round'; c.beginPath(); c.moveTo(x * r, -r * 0.05); c.quadraticCurveTo(x * r - r * 0.12, r * 0.3, fx, r * 0.6); c.stroke(); c.strokeStyle = '#E8DCC0'; c.lineWidth = Math.max(1, r * 0.04); c.beginPath(); c.moveTo(fx, r * 0.6); c.quadraticCurveTo(fx + r * 0.12, r * 0.62, fx + r * 0.14, r * 0.5); c.stroke(); }
        // the mane (behind), the body, the ribs and the sac
        for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.32, w = Math.sin(ph * TAU * 2 + i) * r * 0.08; c.strokeStyle = hexA('#B89AE0', 0.55); c.lineWidth = Math.max(1, r * 0.05); c.beginPath(); c.moveTo(-r * 0.2 + i * r * 0.08, -r * 0.3); c.quadraticCurveTo(-r * 0.8 - i * r * 0.05, -r * 0.6 + w, -r * 1.25, -r * 0.3 + a * r * 0.3 + w); c.stroke(); }
        ell(c, 0, -r * 0.1, r * 0.62 * (1 + swell), r * 0.32 * (1 + swell)); c.fillStyle = shade(c, '#5A3F70', r, -r * 0.2, -r * 0.3, 0.4); c.fill(); ink(c, lw);
        ell(c, r * 0.05, -r * 0.08, r * 0.34 * (1 + swell), r * 0.2 * (1 + swell)); c.fillStyle = shade(c, '#9A1E3A', r, 0, -r * 0.2, 0.4); c.fill(); glowAt(c, r * 0.05, -r * 0.08, r * 0.4, PAL.FEAR, md === 'aim' ? 0.55 : 0.2);
        c.strokeStyle = '#EDE2C8'; c.lineWidth = Math.max(1, r * 0.05); for (let i = 0; i < 5; i++) { const x = -r * 0.32 + i * r * 0.16; c.beginPath(); c.moveTo(x, -r * 0.38 * (1 + swell)); c.quadraticCurveTo(x + r * 0.1, -r * 0.08, x, r * 0.18 * (1 + swell)); c.stroke(); }
        // the head: a long skull, a red eye, open jaws
        c.save(); c.translate(r * 0.62, -r * 0.3); ell(c, r * 0.12, 0, r * 0.32, r * 0.16, 0.15); c.fillStyle = shade(c, '#6A4E80', r, 0, -r * 0.1, 0.4); c.fill(); ink(c, lw);
        c.beginPath(); c.moveTo(r * 0.1, r * 0.06); c.lineTo(r * 0.5, r * (md === 'aim' ? 0.22 : 0.12)); c.lineTo(r * 0.12, r * 0.14); c.closePath(); c.fillStyle = '#E8DCC0'; c.fill();
        c.beginPath(); c.moveTo(-r * 0.12, -r * 0.18); c.lineTo(-r * 0.02, -r * 0.42); c.lineTo(r * 0.08, -r * 0.14); c.closePath(); c.fillStyle = '#4A3460'; c.fill(); ink(c, lw * 0.7);
        c.fillStyle = '#FF3A4A'; ell(c, r * 0.14, -r * 0.04, r * 0.05, r * 0.035); c.fill(); glowAt(c, r * 0.14, -r * 0.04, r * 0.16, '#FF3A4A', 0.7); c.restore(); },
      /* a thin spider on a thread, a toothed bronze bell hanging under it ('aim' the bell rings; 'drop' the bell falls) */
      bellwidow(c, r, ph, o) { const lw = lwOf(r), md = o.mode, sw = Math.sin(ph * TAU) * r * 0.06, bell = md === 'drop' ? r * 0.5 : 0, ring = md === 'aim' ? Math.sin(ph * TAU * 4) * 0.12 : 0;
        c.strokeStyle = 'rgba(232,224,204,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(sw, -r * 2.2); c.lineTo(sw, -r * 1.1); c.stroke();
        shadow(c, r, 0.7);
        c.save(); c.translate(sw, -r * 0.95);
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.5, kx = s * r * (0.55 + i * 0.06), ky = -r * 0.3 + i * r * 0.18; c.strokeStyle = '#2A1E24'; c.lineWidth = Math.max(1, r * 0.04); c.beginPath(); c.moveTo(0, 0); c.lineTo(kx, ky + a * r * 0.2); c.lineTo(s * r * (0.7 + i * 0.05), r * 0.5 + i * r * 0.12); c.stroke(); }
        ell(c, 0, -r * 0.05, r * 0.18, r * 0.24); c.fillStyle = shade(c, '#3A2A34', r, 0, -r * 0.2, 0.4); c.fill(); ink(c, lw * 0.8); c.fillStyle = '#D9B35F'; c.fillRect(-r * 0.02, -r * 0.24, r * 0.04, r * 0.32);
        for (const s of [-1, 1]) { c.fillStyle = '#FF3A4A'; ell(c, s * r * 0.06, -r * 0.18, r * 0.03, r * 0.03); c.fill(); }
        c.strokeStyle = '#6A5A3A'; c.lineWidth = Math.max(1, r * 0.03); c.beginPath(); c.moveTo(0, r * 0.18); c.lineTo(0, r * 0.32 + bell); c.stroke();
        c.save(); c.translate(0, r * 0.32 + bell); c.rotate(ring);
        c.beginPath(); c.moveTo(-r * 0.12, 0); c.quadraticCurveTo(-r * 0.2, r * 0.3, -r * 0.42, r * 0.62); c.lineTo(r * 0.42, r * 0.62); c.quadraticCurveTo(r * 0.2, r * 0.3, r * 0.12, 0); c.closePath(); c.fillStyle = shade(c, '#B08A4A', r, -r * 0.15, r * 0.2, 0.45); c.fill(); ink(c, lw);
        c.fillStyle = 'rgba(80,150,120,.35)'; c.fillRect(-r * 0.3, r * 0.35, r * 0.6, r * 0.06);
        ell(c, 0, r * 0.62, r * 0.42, r * 0.1); c.fillStyle = '#3A0A12'; c.fill(); teeth(c, -r * 0.4, r * 0.62, r * 0.4, r * 0.62, 7, r * 0.12, '#F4EADA', false);
        glowAt(c, 0, r * 0.66, r * 0.4, PAL.FEAR, md === 'aim' ? 0.5 : 0.18); c.restore(); c.restore(); },
      /* two joined trumpet mouths on one crimson body ('aim' one inhales (shrinks, dark), the other flares and glows) */
      hollowchoir(c, r, ph, o) { const lw = lwOf(r), md = o.mode, br = Math.sin(ph * TAU) * 0.05, fire = md === 'aim' ? 1 : 0;
        shadow(c, r, 1.0);
        for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = s * r * (0.3 + i * 0.3); c.strokeStyle = '#5A1424'; c.lineWidth = Math.max(1.4, r * 0.09); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, r * 0.15); c.quadraticCurveTo(x + s * r * 0.08, r * 0.4, x + s * r * 0.1, r * 0.6); c.stroke(); }
        ell(c, 0, r * 0.05, r * 0.62, r * 0.4); c.fillStyle = shade(c, '#8A2A40', r, -r * 0.2, -r * 0.1, 0.4); c.fill(); ink(c, lw);
        for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(30,6,12,.5)'; ell(c, -r * 0.3 + i * r * 0.2, r * 0.2, r * 0.05, r * 0.07); c.fill(); }
        for (const s of [-1, 1]) { const big = s > 0 ? (1 + 0.25 * fire) : (1 - 0.2 * fire), cx = s * r * 0.42, cy = -r * 0.45;
          c.save(); c.translate(cx, cy); c.rotate(s * 0.55); c.scale(big * (1 + br), big * (1 + br));
          c.beginPath(); c.moveTo(-r * 0.16, r * 0.35); c.quadraticCurveTo(-r * 0.2, 0, -r * 0.4, -r * 0.3); c.lineTo(r * 0.4, -r * 0.3); c.quadraticCurveTo(r * 0.2, 0, r * 0.16, r * 0.35); c.closePath(); c.fillStyle = shade(c, '#A83A52', r, -r * 0.1, -r * 0.2, 0.4); c.fill(); ink(c, lw);
          ell(c, 0, -r * 0.3, r * 0.4, r * 0.14); c.fillStyle = s > 0 && fire ? '#FF4D6A' : '#2A0810'; c.fill(); ink(c, lw * 0.8); teeth(c, -r * 0.36, -r * 0.3, r * 0.36, -r * 0.3, 8, r * 0.09, '#F4EADA', false);
          if (s > 0 && fire) glowAt(c, 0, -r * 0.35, r * 0.6, PAL.FEAR, 0.7);
          c.restore(); } },
    });
  }

  /* ---- Fear's brood: their moves (DunAI.mon). Every attack shows its area first (X.warn) and hits exactly that area once it locks ----
     Latchling: closes in; at 1.2-4.2 tiles its teeth click twice ('aim', 0.6 s, a lane marked), then a straight committed pounce along
       the lane ('leap'); it lands and sits still a moment ('land': punish it).
     Gale Hound: keeps 3-5 tiles off; its ribs swell ('aim', 0.7 s, a narrow lane marked), then a gust down the lane: a blow and a push.
     Bell Widow (flies): hovers 2-4 tiles off; a ringing circle under the pet ('aim', 0.9 s), the bell drops on it; then it hangs low
       within reach ('drop', 1.1 s).
     Hollow Choir: slow; one mouth inhales while the other flares ('aim', 0.8 s, a cone marked), then the cone sings. */
  const BROOD = { latchling: { wind: 0.6, len: 4.0, w: 1.0, leap: 0.26, land: 0.7, rest: 1.1 }, galehound: { wind: 0.7, len: 6.0, w: 1.1, push: 1.6, rest: 2.0 },
    bellwidow: { wind: 0.9, r: 1.25, hang: 1.1, rest: 2.2 }, hollowchoir: { wind: 0.8, len: 5.0, spread: 0.42, rest: 2.3 } };
  if (typeof DunAI !== 'undefined' && DunAI.mon) Object.assign(DunAI.mon, {
    latchling(m, A, X) { const B = BROOD.latchling, S = m.r13a;
      if (S) { S.t += A.dt; m.face = Math.cos(S.a) >= 0 ? 1 : -1;
        if (S.t < B.wind) { m.mode = 'aim'; if (!S.k1 && S.t > 0.1) { S.k1 = 1; sfx(X, 'blip'); } if (!S.k2 && S.t > 0.35) { S.k2 = 1; sfx(X, 'blip'); } return; }
        const u = cl((S.t - B.wind) / B.leap, 0, 1);
        if (u < 1) { m.mode = 'leap'; X.moveEnt(m, Math.cos(S.a) * S.len / B.leap * A.dt, Math.sin(S.a) * S.len / B.leap * A.dt); m.z = Math.sin(u * PI) * 0.45;
          if (!S.hit && u > 0.3 && X.inLine(S.x, S.y, S.a, S.len, B.w)) { S.hit = true; X.hurtPet(m.dmg * 1.25, m); } return; }
        m.z = 0; m.mode = 'land'; if (S.t > B.wind + B.leap + B.land) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random() * 0.8; } return; }
      m.mode = null; A.steer(A.sp);
      if (m.cd <= 0 && A.d < 4.2 && A.d > 1.2 && A.los()) { const a = A.a; m.r13a = { t: 0, a, x: m.x, y: m.y, len: B.len }; X.warn({ shape: 'line', x: m.x, y: m.y, a, len: B.len, w: B.w, life: B.wind + B.leap * 0.5, max: B.wind + B.leap * 0.5, src: m, color: PAL.FEAR }); } },
    galehound(m, A, X) { const B = BROOD.galehound, S = m.r13a;
      if (S) { S.t += A.dt; m.face = Math.cos(S.a) >= 0 ? 1 : -1; m.mode = 'aim';
        if (S.t >= B.wind && !S.done) { S.done = true; sfx(X, 'whoosh'); if (X.inLine(S.x, S.y, S.a, B.len, B.w)) { X.hurtPet(m.dmg * 1.1, m); X.push(S.a, B.push); }
          for (let i = 0; i < 10; i++) { const u = i / 10; try { X.part({ kind: 'spark', x: S.x + Math.cos(S.a) * B.len * u, y: S.y + Math.sin(S.a) * B.len * u, vx: Math.cos(S.a) * 6, vy: Math.sin(S.a) * 6, life: 0.35, max: 0.35, color: '#D8C8F0', size: 2 }); } catch (e) {} } }
        if (S.t > B.wind + 0.35) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random(); } return; }
      m.mode = null; if (A.d > 5 || !A.los()) A.steer(A.sp); else if (A.d < 3) X.moveEnt(m, -A.ux * A.sp * A.dt, -A.uy * A.sp * A.dt);
      if (m.cd <= 0 && A.d < 6 && A.los()) { const a = A.a; m.r13a = { t: 0, a, x: m.x, y: m.y }; X.warn({ shape: 'line', x: m.x, y: m.y, a, len: B.len, w: B.w, life: B.wind, max: B.wind, src: m, color: '#C8B0F0' }); } },
    bellwidow(m, A, X) { const B = BROOD.bellwidow, S = m.r13a;
      if (S) { S.t += A.dt;
        if (S.t < B.wind) { m.mode = 'aim'; return; }
        if (!S.done) { S.done = true; sfx(X, 'thud'); try { X.ring(S.x, S.y, 0.2, B.r, 0.3, '#E8C890'); X.shake(2, 0.1); } catch (e) {} if (Math.hypot(X.me.x - S.x, X.me.y - S.y) < B.r + X.me.r * 0.5) X.hurtPet(m.dmg * 1.2, m); }
        m.mode = 'drop'; if (S.t > B.wind + B.hang) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random(); } return; }
      m.mode = null; if (A.d > 3.6) A.steer(A.sp); else if (A.d < 2) X.moveEnt(m, -A.ux * A.sp * A.dt, -A.uy * A.sp * A.dt);
      if (m.cd <= 0 && A.d < 5) { const x = X.me.x, y = X.me.y; m.r13a = { t: 0, x, y }; X.warn({ x, y, r: B.r, life: B.wind, max: B.wind, src: m, color: '#E8C890' }); } },
    hollowchoir(m, A, X) { const B = BROOD.hollowchoir, S = m.r13a;
      if (S) { S.t += A.dt; m.face = Math.cos(S.a) >= 0 ? 1 : -1; m.mode = 'aim';
        if (S.t >= B.wind && !S.done) { S.done = true; sfx(X, 'roar'); if (X.inCone(S.x, S.y, S.a, B.len, B.spread)) X.hurtPet(m.dmg * 1.3, m); }
        if (S.t > B.wind + 0.4) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random(); } return; }
      m.mode = null; if (A.d > 3.5 || !A.los()) A.steer(A.sp);
      if (m.cd <= 0 && A.d < 5 && A.los()) { const a = A.a; m.r13a = { t: 0, a, x: m.x, y: m.y }; X.warn({ shape: 'cone', x: m.x, y: m.y, a, len: B.len, spread: B.spread, life: B.wind, max: B.wind, src: m, color: PAL.FEAR }); } },
  });

  /* ======================= the stage modules ======================= */
  const say = (X, a, b, col, t) => { try { X.banner(a, b, col || PAL.GOLD_HI, t || 2.4); } catch (e) {} };
  const sfx = (X, k, ...a) => { try { const f = X.sfx && X.sfx[k]; if (f) f(...a); } catch (e) {} };

  /* ---- a cube's picture (the die): rotated by the orientation q (three column vectors), faces back to front, the pips ---- */
  const FACES = [{ n: [0, 0, 1], v: 1 }, { n: [0, 0, -1], v: 6 }, { n: [1, 0, 0], v: 3 }, { n: [-1, 0, 0], v: 4 }, { n: [0, 1, 0], v: 2 }, { n: [0, -1, 0], v: 5 }];
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, s], [0, -s, c]]; }, rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; }, rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
  const mvec = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]];
  const mmul = (A, B) => [mvec(A, B[0]), mvec(A, B[1]), mvec(A, B[2])];
  /* the orientation that shows face v on top (toward the viewer) */
  const TOP = { 1: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], 6: rotX(PI), 3: rotY(-PI / 2), 4: rotY(PI / 2), 2: rotX(PI / 2), 5: rotX(-PI / 2) };
  function drawDie(c, X, Y, s, M, glow) {
    // the view: the cube's z toward the camera tipped back 35 degrees, its y up the screen
    const V = mmul(rotX(-0.62), M);
    const P = v => { const w = mvec(V, v); return [X + w[0] * s, Y - w[1] * s * 0.92 + w[2] * s * 0.18, w[2]]; };
    const fs = FACES.map(f => { const n = mvec(V, f.n); return { f, n }; }).filter(q => q.n[2] > -0.02).sort((a, b) => a.n[2] - b.n[2]);
    for (const { f, n } of fs) { const a = Math.abs(f.n[0]) ? [0, 1, 0] : [1, 0, 0], b = [f.n[1] * a[2] - f.n[2] * a[1], f.n[2] * a[0] - f.n[0] * a[2], f.n[0] * a[1] - f.n[1] * a[0]];
      const cn = (u, v) => P([f.n[0] + a[0] * u + b[0] * v, f.n[1] + a[1] * u + b[1] * v, f.n[2] + a[2] * u + b[2] * v]);
      const q = [cn(-1, -1), cn(1, -1), cn(1, 1), cn(-1, 1)], lit = cl(0.35 + 0.65 * (n[2] * 0.6 + n[1] * 0.3 - n[0] * 0.2 + 0.2), 0.15, 1.1);
      c.beginPath(); q.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
      const g = c.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1]); g.addColorStop(0, `rgb(${Math.round(40 * lit)},${Math.round(52 * lit)},${Math.round(48 * lit)})`); g.addColorStop(1, `rgb(${Math.round(14 * lit)},${Math.round(18 * lit)},${Math.round(17 * lit)})`); c.fillStyle = g; c.fill();
      c.strokeStyle = hexA(PAL.GOLD, 0.9); c.lineWidth = Math.max(1, s * 0.05); c.lineJoin = 'round'; c.stroke();
      for (const [u, v] of PIPS[f.v]) { const p = cn(u * 0.55, v * 0.55); c.fillStyle = PAL.GOLD_HI; c.beginPath(); c.arc(p[0], p[1], Math.max(1, s * 0.13 * (0.6 + 0.4 * n[2])), 0, TAU); c.fill(); if (glow) glowAt(c, p[0], p[1], s * 0.35, PAL.GOLD_HI, 0.35 * glow); } }
  }

  /* ---- a door's picture on the hall's rim: its arch (Fear's teeth, Love's fig roots and orchid, Sadness's tear), its state ---- */
  function drawDoor(c, X, Y, T, id, state, t) {
    const D = DOORS[id], h = T * 4.2, w = T * 2.6, open = state === 'open', done = state === 'done', dim = state === 'shut' || state === 'soon';
    // the threshold's light (open: the door's colour streaming; done: a window onto the place cleared)
    c.save(); c.beginPath();
    if (id === 'sad') { c.moveTo(X, Y - h); c.bezierCurveTo(X + w * 0.9, Y - h * 0.45, X + w * 0.62, Y, X, Y); c.bezierCurveTo(X - w * 0.62, Y, X - w * 0.9, Y - h * 0.45, X, Y - h); }
    else { c.moveTo(X - w * 0.5, Y); c.lineTo(X - w * 0.5, Y - h * 0.55); c.quadraticCurveTo(X - w * 0.5, Y - h, X, Y - h); c.quadraticCurveTo(X + w * 0.5, Y - h, X + w * 0.5, Y - h * 0.55); c.lineTo(X + w * 0.5, Y); }
    c.closePath(); const g = c.createLinearGradient(X, Y - h, X, Y);
    if (open || done) { g.addColorStop(0, id === 'fear' ? '#3A1440' : id === 'love' ? '#2A6A4A' : '#1A2A6A'); g.addColorStop(1, id === 'fear' ? '#C83A5A' : id === 'love' ? '#9FE0B0' : '#6A8AE0'); }
    else { g.addColorStop(0, '#0A0E10'); g.addColorStop(1, '#141C1A'); }
    c.fillStyle = g; c.fill(); c.clip();
    if (open || done) { // a hint of the place beyond: Fear's cliff town lights, Love's waterfall, Sadness's rain
      if (id === 'fear') { for (let i = 0; i < 8; i++) { c.fillStyle = hexA('#FFC07A', 0.7); c.fillRect(X - w * 0.4 + (i * 37 % 10) / 10 * w * 0.8, Y - h * (0.25 + (i * 53 % 10) / 10 * 0.5), T * 0.08, T * 0.1); } }
      else if (id === 'love') { c.fillStyle = 'rgba(220,255,240,.5)'; c.fillRect(X - T * 0.18, Y - h, T * 0.36, h); }
      else { c.strokeStyle = 'rgba(200,220,255,.5)'; c.lineWidth = 1; for (let i = 0; i < 12; i++) { const xx = X - w * 0.45 + i / 11 * w * 0.9, yy = Y - h + ((t * 1.4 + i * 0.37) % 1) * h; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy - T * 0.4); c.stroke(); } }
    }
    c.restore();
    // the frame
    c.save(); c.globalAlpha = dim ? 0.75 : 1; c.lineWidth = Math.max(2, T * 0.12); c.lineJoin = 'round';
    if (id === 'fear') { // an arch of inward-pointing teeth, broken on one side
      for (let i = 0; i <= 10; i++) { if (i === 7) continue; const a = PI + i / 10 * PI, rx = w * 0.62, ry = h * 0.62, cx = X, cy = Y - h * 0.4, px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry, ix = cx + Math.cos(a) * rx * 0.62, iy = cy + Math.sin(a) * ry * 0.7;
        const na = a + PI / 2, bw = T * 0.26; c.beginPath(); c.moveTo(px + Math.cos(na) * bw, py + Math.sin(na) * bw); c.lineTo(ix, iy); c.lineTo(px - Math.cos(na) * bw, py - Math.sin(na) * bw); c.closePath();
        const tg = c.createLinearGradient(px, py, ix, iy); tg.addColorStop(0, '#CFC2AA'); tg.addColorStop(1, '#FFF6E8'); c.fillStyle = tg; c.fill(); c.strokeStyle = '#3A2A2A'; c.lineWidth = Math.max(1, T * 0.04); c.stroke(); }
      for (const s of [-1, 1]) { c.fillStyle = '#2A2236'; c.fillRect(X + s * w * 0.62 - T * 0.25, Y - h * 0.42, T * 0.5, h * 0.42); }
      if (!dim) glowAt(c, X, Y - h * 0.35, w * (0.9 + 0.15 * Math.sin(t * 0.9)), PAL.FEAR, 0.22 + 0.12 * Math.sin(t * 0.45)); }
    else if (id === 'love') { // two flowering fig roots and the great pink orchid at the crown
      for (const s of [-1, 1]) { c.strokeStyle = '#4A3A26'; c.lineWidth = T * 0.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(X + s * w * 0.75, Y + T * 0.2); c.bezierCurveTo(X + s * w * 0.9, Y - h * 0.5, X + s * w * 0.4, Y - h * 0.95, X, Y - h); c.stroke(); c.strokeStyle = '#6A8A3A'; c.lineWidth = T * 0.12; c.stroke();
        for (let i = 0; i < 4; i++) { const u = 0.25 + i * 0.18, px = X + s * w * (0.8 - u * 0.75), py = Y - h * u; c.fillStyle = '#FF9AD0'; ell(c, px, py, T * 0.16, T * 0.11, s * 0.5); c.fill(); } }
      for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i - 2) * 0.62; c.fillStyle = i % 2 ? '#FFB4DA' : '#FF7ABA'; ell(c, X + Math.cos(a) * T * 0.5, Y - h - T * 0.2 + Math.sin(a) * T * 0.4, T * 0.42, T * 0.24, a); c.fill(); }
      c.fillStyle = '#FFE070'; ell(c, X, Y - h - T * 0.2, T * 0.18, T * 0.14); c.fill(); }
    else { // a single silver tear, the cobalt rain running up it, a pool on its lintel
      c.beginPath(); c.moveTo(X, Y - h - T * 0.3); c.bezierCurveTo(X + w * 1.0, Y - h * 0.45, X + w * 0.7, Y + T * 0.1, X, Y + T * 0.1); c.bezierCurveTo(X - w * 0.7, Y + T * 0.1, X - w * 1.0, Y - h * 0.45, X, Y - h - T * 0.3);
      c.strokeStyle = '#DDE4F0'; c.lineWidth = T * 0.24; c.stroke(); c.strokeStyle = '#8A96B0'; c.lineWidth = T * 0.08; c.stroke();
      c.strokeStyle = 'rgba(127,168,255,.6)'; c.lineWidth = 1; for (let i = 0; i < 6; i++) { const u = ((t * 0.5 + i / 6) % 1), yy = Y - u * h; c.beginPath(); c.moveTo(X - w * 0.62, yy); c.lineTo(X - w * 0.62, yy - T * 0.3); c.moveTo(X + w * 0.62, yy); c.lineTo(X + w * 0.62, yy - T * 0.3); c.stroke(); }
      c.fillStyle = 'rgba(200,215,240,.8)'; ell(c, X, Y - h - T * 0.25, T * 0.4, T * 0.1); c.fill(); }
    c.restore();
    // its name and its state
    const lab = done ? `${D.name} · cleared` : open ? `${D.name} · open` : state === 'soon' ? `${D.name} · being built` : D.name;
    c.save(); c.font = `800 ${Math.max(11, Math.round(T * 0.36))}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.strokeText(lab, X, Y + T * 0.7); c.fillStyle = open ? '#FFFFFF' : done ? PAL.GOLD_HI : 'rgba(220,230,226,.7)'; c.fillText(lab, X, Y + T * 0.7); c.restore();
  }

  /* ---- the hall ---- */
  function makeHall(X, self, H) {
    const M = X.M, me = X.me, g = X.g, mk = ch => (M.marks[ch] || [])[0];
    const dieP = mk('D'), doorP = { fear: mk('F'), love: mk('L'), sad: mk('A') };
    const S = { t: 0, rollT: -1, face: run().die || 0, M: TOP[run().die || 1], spin: [0.7, 1.1, 0.4], opened: null };
    // (R13 RM) back from a guardian's room: the party stands beside the die (south of its pool), facing the doors
    if (run().back && dieP) { delete run().back; me.x = dieP.x + 0.5; me.y = dieP.y + 3.4; me.vx = me.vy = 0; me.face = 1; saveNow(); }
    let ext = null;   // (R13 CT) after three clears: the die opens into the launch ring (20zzmc R13_CTHU.hall)
    // (R13 HN) the neon city's finish (20zzm1 R13_HALL): the dais, the die, the doors and the backdrop as GPU pictures; these 2D ones without it
    const HC = typeof R13_HALL !== 'undefined' && R13_HALL ? (() => { try { return R13_HALL.attach(X, self, H, { S, die: dieP, doorP, DOORS, ext: () => ext, center: { x: HALL.cx + 1, y: HALL.cy + 1 } }); } catch (e) { return null; } })() : null;
    const doorState = id => (isDone(id) ? 'done' : activeDoor() === id ? 'open' : !DOORS[id].built ? 'soon' : 'shut');
    // the die: stand beside it a moment to roll (once a run)
    const die = H.obj({ x: dieP.x, y: dieP.y, r: 1.7, label: 'Roll the die', use() { if (run().die || S.rollT >= 0) return; const f = rollDie(); S.face = f; S.rollT = 0; die.label = ''; sfx(X, 'whoosh'); } });
    if (run().die) die.label = '';
    die.draw = (c, Xs, Ys, T) => { if (ext && ext.drawDie(c, Xs, Ys, T)) return; const bob = Math.sin(S.t * 1.3) * T * 0.12, s = T * 0.95; if (HC && HC.drawDie(c, Xs, Ys, T, S.M, S.rollT >= 0 && S.rollT < 2.4 ? 1 : 0.4, bob)) return; c.save(); c.fillStyle = 'rgba(0,0,0,.35)'; ell(c, Xs, Ys + T * 0.2, s * 1.2, s * 0.35); c.fill(); c.restore();
      glowAt(c, Xs, Ys - T * 1.4, T * 2.2, PAL.SEA_HI, 0.18); drawDie(c, Xs, Ys - T * 1.6 + bob, s, S.M, S.rollT >= 0 && S.rollT < 2.4 ? 1 : 0.4); };
    // the doors (drawn on the rim; the open one's threshold is the way on)
    const doors = DOOR_IDS.map(id => { const p = doorP[id], o = H.obj({ x: p.x, y: p.y, r: 1.2, door: id }); o.draw = (c, Xs, Ys, T) => (HC && HC.drawDoor(c, Xs, Ys, T, id, doorState(id), S.t)) || drawDoor(c, Xs, Ys, T, id, doorState(id), S.t); return o; });
    const openWay = () => { const a = activeDoor(); if (!a) return; const p = doorP[a]; self.done = true; H.setExit(p.x, p.y + 0.6, `${DOORS[a].name} · ${DOORS[a].title}`, HC ? { hide: 1 } : null); S.opened = a; };
    if (run().die && activeDoor()) openWay();
    // the run's progress in words (and the doors not built yet, plainly)
    const soon = () => DOOR_IDS.filter(id => !DOORS[id].built && !isDone(id)).map(id => DOORS[id].name);
    if (allDone() && typeof R13_CTHU !== 'undefined' && R13_CTHU.hall) try { ext = R13_CTHU.hall(X, self, H, { die: dieP, doorP }); } catch (e) { ext = null; }
    setTimeout(() => { if (!run().die) say(X, 'The Hall of Three Doors', 'Stand beside the die to roll it: it decides the order of the three doors', PAL.GOLD_HI, 3.4);
      else if (allDone() && !ext) say(X, 'All three doors are cleared', 'Cthulhu is coming in a later update', PAL.SEA_HI, 3.4);
      else if (!activeDoor() && !allDone()) say(X, 'The next door is still being built', `${soon().join(' and ')} come in the next updates`, PAL.SEA_HI, 3.6); }, 900);
    const mod = {
      update(dt) { S.t += dt; if (HC) HC.update(dt);
        if (S.rollT >= 0) { S.rollT += dt; const u = cl(S.rollT / 2.2, 0, 1), k = 1 - ease(u);
          // tumbling, then settling exactly on the committed face
          S.M = mmul(TOP[S.face], mmul(rotX(k * 9.4), mmul(rotY(k * 6.3), rotZ(k * 3.1))));
          if (S.rollT >= 2.2 && !S.opened) { S.M = TOP[S.face]; const o = order(); say(X, `The die shows ${S.face}`, o.map(id => DOORS[id].name).join(' · '), PAL.GOLD_HI, 3.2); sfx(X, 'fanfare');
            const a = activeDoor(); if (a) { openWay(); setTimeout(() => say(X, `${DOORS[a].name} opens`, `Walk into the ${DOORS[a].name.toLowerCase()} door: ${DOORS[a].title}`, DOORS[a].col, 3), 1600); }
            else setTimeout(() => say(X, 'That door is still being built', `${soon().join(' and ')} come in the next updates`, PAL.SEA_HI, 3.4), 1600); }
        } else if (!run().die) S.M = mmul(rotY(S.t * 0.35), rotX(0.35 + Math.sin(S.t * 0.4) * 0.1));
        else S.M = TOP[S.face || run().die];
      },
      drawGround(c) { if (HC && HC.drawGround(c)) return; const T = X.Tz(), cx = HALL.cx + 1, cy = HALL.cy + 1, Xc = X.sx(cx), Yc = X.sy(cy);
        // the twelve gold lines from the rim (one for each seal) and the two inlaid rings
        c.save(); c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + PI / 12; c.strokeStyle = hexA(PAL.GOLD, 0.75); c.lineWidth = Math.max(1.5, T * 0.09); c.beginPath(); c.moveTo(Xc + Math.cos(a) * T * 3.1, Yc + Math.sin(a) * T * 3.1); c.lineTo(Xc + Math.cos(a) * T * 11.2, Yc + Math.sin(a) * T * 11.2); c.stroke(); c.strokeStyle = hexA(PAL.GOLD_HI, 0.45); c.lineWidth = Math.max(1, T * 0.03); c.stroke(); }
        for (const [rr, w] of [[4.6, 0.07], [8.4, 0.05], [11.3, 0.1]]) { c.strokeStyle = hexA(PAL.GOLD, 0.7); c.lineWidth = Math.max(1, T * w); c.beginPath(); c.arc(Xc, Yc, T * rr, 0, TAU); c.stroke(); } c.restore();
        // the pool's shimmer under the die
        const Xs = X.sx(dieP.x), Ys = X.sy(dieP.y); glowAt(c, Xs, Ys, T * 3.2, PAL.SEA, 0.22 + 0.06 * Math.sin(S.t * 1.7)); },
      goal() { const R = run(); if (!R.die) return 'Roll the die (stand beside it)'; const a = activeDoor(); if (a) return `${DOORS[a].name} is open: walk in`; return allDone() ? 'All three doors cleared' : 'The next door is being built'; },
      hint() { if (!run().die) return die; return null; },
    };
    return ext ? ext.wrap(mod) : mod;
  }

  /* ---- the gravity wells: paired pads; stepping onto one launches the pet to the other (both ways) ---- */
  function wells(X, self, H, pairs, surfAt) {
    const me = X.me, g = X.g, list = [];
    for (const [a, b, dir] of pairs) { const A = (X.M.marks[a] || [])[0], B = (X.M.marks[b] || [])[0]; if (!A || !B) continue;
      const w = { a: { x: A.x, y: A.y }, b: { x: B.x, y: B.y }, dir: dir || 1, cool: 0, hold: null }; list.push(w); }
    const S = { ride: null, t: 0, shown: false };
    const launch = (w, from) => { const p = from === 'a' ? w.a : w.b, q = from === 'a' ? w.b : w.a, a0 = surfAt(p.x, p.y), a1 = surfAt(q.x, q.y);
      // the half turn's way is authored (a cross product of opposite normals is zero): the well's dir, reversed on the way back
      let da = a1 - a0; if (Math.abs(Math.abs(da) - PI) < 1e-3) da = PI * w.dir * (from === 'a' ? 1 : -1); else da = Math.atan2(Math.sin(da), Math.cos(da));
      const dist = Math.hypot(q.x - p.x, q.y - p.y);
      S.ride = { kind: 'well', w, p, q, a0, da, t: 0, dur: calm() ? 0.75 : 0.9, comp: 0.14, settle: calm() ? 0.2 : 0.65, H: 2.6 + dist * 0.12, roll0: g.roll.a };
      me.ride = S.ride; me.vx = me.vy = 0; sfx(X, 'jump'); try { X.ring(p.x, p.y, 0.2, 1.6, 0.4, PAL.GOLD_HI); } catch (e) {} };
    return {
      list, S,
      // the pet's own surface while flying: turning paws first toward the landing
      petAng() { const R = S.ride; if (!R) return null; const u = cl((R.t - R.comp) / R.dur, 0, 1); return R.a0 + R.da * ease(u); },
      update(dt) { S.t += dt;
        for (const w of list) w.cool = Math.max(0, w.cool - dt);
        const R = S.ride;
        if (R) { R.t += dt; me.vx = me.vy = 0; me.dodge = me.dash = me.leap = null;
          if (R.t < R.comp) { me.x = R.p.x; me.y = R.p.y; me.z = 0; me.sq = Math.max(me.sq || 0, 0.5); return true; }
          const u = cl((R.t - R.comp) / R.dur, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;   // a rapid push, a float at the middle, faster into the far surface
          me.x = lerp(R.p.x, R.q.x, e); me.y = lerp(R.p.y, R.q.y, e); me.z = Math.sin(PI * u) * R.H;
          if (u >= 1 && !R.landed) { R.landed = true; R.landT = R.t; me.z = 0; me.sq = Math.max(me.sq || 0, 0.7); me.inv = Math.max(me.inv || 0, 1.2); R.w.cool = 1.2; R.w.hold = R.q;   // (the pad landed on launches again only once the pet has stepped off it)
            try { X.ring(R.q.x, R.q.y, 0.2, 1.8, 0.45, PAL.GOLD_HI); X.shake(2, 0.12); } catch (e) {} sfx(X, 'land'); }
          if (R.landed) { me.ride = null; S.ride = null; S.settle = { t: 0, dur: R.settle }; }
          return true; }
        // a lit pad under the pet launches it (not while busy, nor just after landing on it)
        if (!me.dead && !g.won && !me.jump && !me.dodge && !me.dash && !(me.inv > 0.5)) for (const w of list) { if (w.cool > 0) continue;
          if (w.hold && Math.hypot(me.x - w.hold.x, me.y - w.hold.y) > 1.4) w.hold = null;
          for (const side of ['a', 'b']) { const p = w[side]; if (p === w.hold) continue; if (Math.hypot(me.x - p.x, me.y - p.y) < 0.75) { launch(w, side); return true; } } }
        return false; },
      draw(c) { const T = X.Tz(); for (const w of list) for (const side of ['a', 'b']) { const p = w[side], Xs = X.sx(p.x), Ys = X.sy(p.y), ph = S.t * 2 + (side === 'a' ? 0 : 1.5);
          // the pad: a double gold ring, rising motes; the path to the far pad traced by a few motes in the air
          c.save(); c.strokeStyle = hexA(PAL.GOLD_HI, 0.85 * (w.cool > 0 ? 0.4 : 1)); c.lineWidth = Math.max(1.5, T * 0.08); ell(c, Xs, Ys, T * 0.7, T * 0.32); c.stroke(); c.lineWidth = Math.max(1, T * 0.04); ell(c, Xs, Ys, T * 0.5, T * 0.22); c.stroke(); c.restore();
          glowAt(c, Xs, Ys, T * 1.1, PAL.GOLD_HI, 0.3 + 0.1 * Math.sin(ph));
          for (let i = 0; i < (calm() ? 2 : 5); i++) { const u = ((S.t * 0.6 + i / 5) % 1); glowAt(c, Xs + Math.sin(i * 2.1 + S.t) * T * 0.3, Ys - u * T * 2.2, T * 0.18, PAL.GOLD_HI, 0.7 * (1 - u)); } } },
    };
  }

  /* ---- Fear: The Hanging Maw ---- */
  function makeFear(X, self, H) {
    const M = X.M, me = X.me, g = X.g, F = FEAR, W0 = F.W, GOAL = 200;
    const surfAt = (x, y) => { const tx = Math.floor(x) - 1, ty = Math.floor(y) - 1; if (tx < 0 || ty < 0 || tx >= W0 || ty >= F.H) return 0; return F.SA[ty * W0 + tx]; };
    const WL = wells(X, self, H, [['a', 'b', 1], ['c', 'd', 1], ['e', 'f', -1]], surfAt);
    const guard = (M.marks.G || [])[0];
    // the population: two hundred, spread over every surface in proportion to its ground, kept off the pads, the start and the guardian's rest
    const pads = []; WL.list.forEach(w => pads.push(w.a, w.b));
    const spots = []; for (let ty = 1; ty < M.MH - 1; ty++) for (let tx = 1; tx < M.MW - 1; tx++) { if (!X.walkPoint || !X.tileAt) break; const t = X.tileAt(tx, ty); if (t !== T_FLOOR && t !== T_BRIDGE && t !== T_MUD) continue;
      const x = tx + 0.5, y = ty + 0.5; if (Math.hypot(x - me.x, y - me.y) < 7 || pads.some(p => Math.hypot(x - p.x, y - p.y) < 3) || (guard && Math.hypot(x - guard.x, y - guard.y) < 6)) continue; spots.push({ x, y }); }
    const SEED = (run().run | 0) * 7919 + 17; let sd = SEED; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const MIX = ['latchling', 'latchling', 'latchling', 'latchling', 'latchling', 'latchling', 'latchling', 'galehound', 'galehound', 'galehound', 'galehound', 'galehound', 'bellwidow', 'bellwidow', 'bellwidow', 'bellwidow', 'hollowchoir', 'hollowchoir', 'hollowchoir', 'hollowchoir'];
    const made = [], all = spots.slice();
    // (R13 RM) the two hundred counted by the teleporter (20zzmr R13_ROOMS.porter): at the last kill one ring under the pet carries the
    // party to Azathoth's own room. A transfer still pending (a reload; a save from before the rooms, risen at the cliff) goes straight on
    const azCk = typeof R13_AZA !== 'undefined' && guard && R13_AZA.checkpoint(run());
    const TP = typeof R13_ROOMS !== 'undefined' && R13_ROOMS ? R13_ROOMS.porter(X, self, H, { door: 'fear', surfAt, riding: () => !!WL.S.ride, legacy: azCk }) : null;
    for (let n = 0; n < GOAL && !(TP && TP.pend); ) { const s = spots.length ? spots.splice(Math.floor(R() * spots.length), 1)[0] : all[Math.floor(R() * all.length)]; if (!s) break; const k = Math.min(GOAL - n, 3 + Math.floor(R() * 3)), pk = 150 + made.length;   // (packs under 300: the live cap may hold the far ones back, as a floor's)
      for (let j = 0; j < k; j++) { const a = j / k * TAU, q = X.freeSpot(s.x + Math.cos(a) * 0.8, s.y + Math.sin(a) * 0.8, 0.4) || s, t = MIX[Math.floor(R() * MIX.length)], m = X.spawnMon(t, q.x, q.y, { pack: pk, room: 0, flank: a, rift: true });
        if (m) { m.r13 = 'fear:' + (n + 1); made.push(m); } n++; }
      // keep the packs apart: drop the spots too near this one
      for (let i = spots.length - 1; i >= 0; i--) if (Math.hypot(spots[i].x - s.x, spots[i].y - s.y) < 2.4) spots.splice(i, 1); }
    g.total = made.length; if (TP) TP.bind(made);
    const left = () => H.monstersLeft(), killed = () => (TP ? TP.killed() : Math.max(0, GOAL - left()));
    const S = { t: 0, breath: 0, roll: 0, settle: null, woke: false, intro: false };
    // the cliff town's scenery, sky and bell painted once (20zzm3; absent or switched off: the plain pictures below)
    const SC = typeof R13_FEAR_SCENE !== 'undefined' ? R13_FEAR_SCENE.attach(X, { F, surfAt, bell: { x: F.bell.x + 1, y: F.bell.y + 1 }, roof: { x0: F.roof.x0 + 1, y0: F.roof.y0 + 1, x1: F.roof.x1 + 1, y1: F.roof.y1 + 1 }, pads, guard, breath: () => S.breath, woke: () => S.woke }) : null;
    // (R13 Fear props) the twenty breakable props of the cliff town (20zzm3p; absent or switched off: none)
    const FP = typeof R13_FEAR_PROPS !== 'undefined' ? R13_FEAR_PROPS.attach(X, { surfAt, pads, guard, start: M.start }) : null;
    setTimeout(() => { if (!S.intro) { S.intro = true; say(X, 'Fear · The Hanging Maw', 'Jump onto the ring', PAL.FEAR, 3.2); } }, 700);
    return {
      surfAt, petSurf: () => { const a = WL.petAng(); return a != null ? a : g.roll.a; }   /* (v580) the pet is drawn turned exactly as far as the camera: always upright on screen */,
      update(dt) { S.t += dt; S.breath = 0.5 + 0.5 * Math.sin(S.t * TAU / 7);   // the cliff's slow breath (the red in the rock's joints)
        const riding = WL.update(dt);
        if (FP) FP.update(dt);
        // the camera's roll: through a jump the well's eased turn (its first part held, so the pet turns first), else eased to the ground under the pet
        const tgt = riding && WL.petAng() != null ? WL.petAng()   /* (v580) the camera turns with the pet through the whole flight: the pet stays upright on screen and the world spins round it */
          : surfAt(me.x, me.y);
        if (riding) g.roll.a = tgt; else { let d = tgt - g.roll.a; d = Math.atan2(Math.sin(d), Math.cos(d)); g.roll.a += d * Math.min(1, dt * (calm() ? 12 : 5)); if (Math.abs(d) < 1e-3) g.roll.a = tgt; }
        if (Math.abs(g.roll.a) < 1e-4) g.roll.a = 0;
        // two hundred down: the lanterns pull toward the sea; (R13 RM) the teleporter opens under the pet (Azathoth waits in its own room)
        if (TP) { if (TP.update(dt)) S.woke = true; }
        else if (!S.woke && killed() >= GOAL && guard) { S.woke = true; self.done = true; H.setExit(guard.x, guard.y, 'Whiskling Cliff'); }
      },
      drawGround(c) { const T = X.Tz();
        // the bell in its shaft: the GPU model (20zzm3), else a plain picture: a great bronze bell seen from above, swaying, its mouth red with each breath
        if (!(SC && SC.drawBell(c, S.t, S.breath))) { const bx = F.bell.x + 1, by = F.bell.y + 1, Xs = X.sx(bx), Ys = X.sy(by), r = T * 4.2, sw = Math.sin(S.t * 0.6) * T * 0.2;
        c.save(); c.translate(Xs + sw, Ys); const bg = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r); bg.addColorStop(0, '#9A8A5A'); bg.addColorStop(0.6, '#5A6A4A'); bg.addColorStop(1, '#2A2A22'); c.fillStyle = bg; ell(c, 0, 0, r, r * 0.86); c.fill();
        c.strokeStyle = 'rgba(232,210,150,.55)'; c.lineWidth = Math.max(1, T * 0.08); for (const k of [0.82, 0.62]) { ell(c, 0, 0, r * k, r * k * 0.86); c.stroke(); }
        c.fillStyle = '#1A0A10'; ell(c, 0, 0, r * 0.45, r * 0.39); c.fill(); glowAt(c, 0, 0, r * 0.6, PAL.FEAR, 0.15 + 0.35 * S.breath); c.restore(); }
        if (SC) SC.drawGround(c);
        if (FP) FP.draw(c);
        WL.draw(c); if (TP) TP.drawGround(c);
        // the guardian's rest on Whiskling Cliff: a ring of teeth set in the stone (lit once the two hundred are down)
        if (guard && !(typeof R13_AZA !== 'undefined' && R13_AZA.active())) { const gx = X.sx(guard.x), gy = X.sy(guard.y), lit = S.woke ? 1 : 0.25;   // (v573 AZ: hidden while Azathoth fights over it: its tells are teeth too) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, px = gx + Math.cos(a) * T * 3.4, py = gy + Math.sin(a) * T * 3.4 * 0.7; c.fillStyle = hexA('#F4EADA', 0.55 + 0.4 * lit); c.beginPath(); c.moveTo(px - T * 0.18, py); c.lineTo(px + T * 0.18, py); c.lineTo(px, py - T * 0.6); c.closePath(); c.fill(); }
          glowAt(c, gx, gy, T * 4, PAL.FEAR, 0.12 * lit + 0.06 * S.breath); } },
      drawOver(c) { if (TP) TP.drawOver(c); },
      goal() { return TP ? TP.goal() : S.woke ? 'Reach Whiskling Cliff' : `Monsters ${killed()}/${GOAL}`; },
      hint() { return null; },
    };
  }

  /* placeholders for the doors and the finale still being built: a quiet platform and a way back to the hall */
  const soonStage = (name, line) => ({ kind: 'puzzle', biome: 'r13hall', name, goal: line, how: line, layout: (() => { const G = grid(20, 16, '~'); fillDisc(G, 10, 8, 6.5, '.'); put(G, 10, 12, 'S'); put(G, 10, 4, 'E'); return rows(G); })(), legend: { E: {} },
    make(X, self, H) { const e = X.M.marks.E[0]; self.done = true; H.setExit(e.x, e.y, 'Back to the Hall'); setTimeout(() => say(X, name, line, PAL.SEA_HI, 3.4), 700); return { goal: () => line }; } });

  /* ======================= the rift ======================= */
  let Rf = null;
  if (typeof defRift === 'function') {
    Rf = defRift({
      ease: 0.55, monEase: 3.63, monHpK: 0.237, liveCap: 48,   // (Rift 12's measured terms: the same base difficulty for every door)
      id: 'rlyeh', n: 13, name: "R'lyeh Above the World", lvl: 100, sigil: null, biome: 'r13hall', aff: ['dark', 'water'], region: 'the sky wound', gate: null, final: true,
      blurb: 'Three doors on a dais between two oceans. One roll of the die decides their order. Fear, Love and Sadness each hide a guardian; when all three fall, the hall turns over.',
      stageNote: 'The Hall of Three Doors and three dungeons in the order the die decides, a guardian at the end of each, then Cthulhu.',
      mapNote: 'Three dungeons behind three doors, in the order one die roll decides.',
      mons: FEAR_MONS, hub: 0, nextAfter, lastStage: 4,   // (R13 RM: the guardians' rooms come after the final boss's index; the last stage is still 4)
      onWin: i => { const id = [null, 'fear', 'love', 'sad', null, 'fear', 'love', 'sad'][i]; if (id && DOORS[id].built && (i >= 5 || !roomOf(i))) markDone(id);
        if (i >= 5 && i <= 7) { const R = run(); delete R.pend; R.back = 1; saveNow(); } if (i === 4) freshRun(); },
      label: i => ['The hall', 'Door · Fear', 'Door · Love', 'Door · Sadness', 'The final boss', 'Guardian · Fear', 'Guardian · Love', 'Guardian · Sadness'][i] || '',
      stages: [
        { kind: 'puzzle', biome: 'r13hall', name: 'The Hall of Three Doors', goal: 'Roll the die and walk through the open door', how: 'Stand beside the die to roll it. Its face decides the order of the three doors for the whole run; only the open door can be entered.', layout: HALL.layout, legend: HALL.legend, make: makeHall },
        { kind: 'puzzle', trial: true, biome: 'r13fear', name: 'Fear · The Hanging Maw', goal: 'Defeat all 200 monsters, then Azathoth at Whiskling Cliff', how: 'A cliff town round a bell shaft. Gold rings are gravity wells: step on one to jump to the ring it is paired with (the inverted market, across the shaft). Two hundred monsters; then Azathoth, The Eternal Chaos, rises at Whiskling Cliff.', layout: FEAR.layout, legend: FEAR.legend, make: makeFear },
        soonStage('Love · Evermore, the Deathly Paradise', 'This door is still being built: it comes in a later update'),
        soonStage('Sadness · The Rain That Remembers', 'This door is still being built: it comes in a later update'),
        soonStage("Cthulhu · The Room You Arrived In", 'The final boss comes in a later update'),
      ],
    });
  }
  return { PAL, DOORS, ORDERS, run, order, activeDoor, rollDie, markDone, freshRun, nextAfter, isDone, allDone, HALL, FEAR, Rf, drawDie, drawDoor, TOP,
    /* (v573) the shared kit the other doors' files build with (20zzm5 Love, ...) */
    wells, say, sfx, calm, ease, cl, lerp, hexA, ell, glowAt, kit: { grid, put, fillRect, fillDisc, thick, rows } };
})();
