/* ---------- AF.game: the Ancient Forest as a stage (docs/FOREST.md §5.2, §5.4) ----------
   The whole region is one stage of the dungeon engine (20b): one load on entry from Gaia, none inside. This file is the stage:
     ENTER     startForest() builds the floor definition (the party, its kits, the team's Animas with Dual Binding, exactly as
               startDungeon and startRift build theirs; `forest: { L, n, d, k, x, y, z, start }` is the engine's flag and the entry
               point) and launches it through launchArc. Free: no energy is asked or spent, nothing has to be unlocked.
     ENGINE    the engine calls AF.game.map(F) for the map (H1: the world's AF.terrain.map) and AF.game.create(X) for its stage
               module, which it holds in its RIFT variable and, for the forest hooks, in FR.
     MODULES   create() makes the modules that are present (AF.make, in AF.ORDER) and fans the engine's calls out to them:
               update, slow (5 Hz), drawGround, drawOver, drawHud, ents, tap, key, cam, goal, preload, destroy. What the ENGINE asks
               through its hooks (block, blocked, move, los, flow, petMode, air, land, holds, idle, boss, drawBoss, onKill, canHit,
               canHurt, sees, hides, canPick, matLv, mini, chunk, backdrop) a module answers from its `engine` object: every
               module's `engine` members are copied onto the stage module, the first in AF.ORDER winning (they are the engine's
               hottest calls: copied as they are, no wrapper). The ground's five (block, blocked, move, los, flow) must be
               there: without a world there is no forest to stand on, and the stage refuses to start. The others have plain
               answers when nobody gives one. A module that throws in a fanned-out call is reported once and skipped.
     PAUSE     Resume / Travel / Leave for Gaia (12-arcade togglePause asks AF.game.pauseHTML). No Restart. Leaving is always
               there: no clear, quota, key, fee or boss kill; what the run holds is banked first. Travel lists the discovered camps.
     LOOT      what the run picks up is banked without ending the stage (AF.loot, 30k3): every 20 s out of combat (90 s at most in
               a long fight), at a camp, on travel, on leaving, when the page is hidden.
     CARRY     AF.game.carry({ x, y, fl, at, done }): the one way the party is moved by the region (camp travel, defeat): a short
               fade, the pet placed on safe ground (world.place), the view set there, then back in.
     LEAVE     the engine's destroy calls the stage module's destroy, and closeArcade (12-arcade) calls AF.game.close() before
               it: last sweep, af:leave, the modules' destroy in reverse order, the visit's listeners off (AF.scope), nothing kept. */
function startForest() { return AF.game.start(); }
function forestFinish(win, msg, data) { return AF.game.finish(win, msg, data); }
(() => {
  const D = AF.D, hyp = Math.hypot;
  const SWEEP_S = 20, SWEEP_MAX_S = 90, CALM_S = 6, SLOW_S = 0.2;
  const CAM_ORDER = ['hunt', 'traverse', 'trials' /* 30t3: a challenge's ground whole in view */, 'world'];
  /* what the engine asks through its hooks (20b, `FR.*`): the ground's own answers must come from a module (the world); the rest
     have these plain ones when no module gives its own */
  const NEED = ['block', 'blocked', 'move', 'los', 'flow'];
  const PLAIN = { petMode: () => 0, air() {}, land: () => false, holds: () => false, idle() {}, boss() {}, canHit: () => true, canHurt: () => true, sees: () => true, canPick: () => true };
  let LIVE = null, cssIn = false, told = new Set();
  /* (AF-int) THE FIRST MINUTES: the objective line says what to do, one thing at a time, until each has been done once (in any order; st.af.tips.m, a bit
     each); after that it is the place's name, as before */
  const TIPS = ['Reach the Shell Ring, up the path', 'Mine an ore seam', 'Cross a jump course', 'Find a great beast on the map', 'Follow its trail when it flees'];
  AF.save.reg('tips', { init: () => ({ m: 0 }), clean: o => ({ m: (o && o.m) & 31 }) });
  const tipOf = () => (typeof st !== 'undefined' && st && st.af && st.af.tips) || null, tipDone = i => { const t = tipOf(); if (t) t.m |= 1 << i; }, tip = () => { const t = tipOf(); if (t) for (let i = 0; i < TIPS.length; i++) if (!(t.m >> i & 1)) return TIPS[i]; return ''; };
  const tipsOn = () => { AF.on('af:mine:done', () => tipDone(1)); AF.on('af:course:done', () => tipDone(2)); AF.on('af:boss:hit', e => { if (e && e.by === 'player') tipDone(3); }); AF.on('af:boss:dead', () => { tipDone(3); tipDone(4); }); };
  const G = { hooked: false, SWEEP_S };
  AF.game = G;
  const warn = (k, e) => { if (told.has(k)) return; told.add(k); try { console.warn('AF.game', k, e); } catch (_) {} };

  /* ---- the party's level for the region, and the floor it plays as ----
     L = clamp(roundHalfUp(0.7 x median + 0.3 x max), 1, DLV_MAX) over the occupied party slots (a fainted member counts; no
     Animas, helpers, bench). Whole numbers only: [10, 30, 50] -> 36 */
  G.level = levels => { const a = (levels || []).map(v => Math.floor(+v || 0)).filter(v => v >= 1).sort((x, y) => x - y); if (!a.length) return 1;
    const n = a.length, med2 = n % 2 ? 2 * a[(n - 1) / 2] : a[n / 2 - 1] + a[n / 2], top = typeof DLV_MAX !== 'undefined' ? DLV_MAX : 200;
    return Math.max(1, Math.min(top, Math.floor((7 * med2 + 6 * a[n - 1] + 10) / 20))); };
  /* (the Tower's own link between a floor and a level, 20m riftFiend's rec(n), read the other way) */
  G.floorOf = L => { const top = typeof TOWER_TOP !== 'undefined' ? TOWER_TOP : 120, lv = typeof DLV_MAX !== 'undefined' ? DLV_MAX : 200; return Math.max(1, Math.min(top, Math.round(L <= 100 ? L / 2 : 50 + (L - 100) * (top - 50) / (lv - 100)))); };

  /* ---- the floor definition ---- */
  G.def = () => {
    const pets = partyPets(), L = G.level(pets.map(p => p.dlv || 1)), n = G.floorOf(L), at = AF.camps ? AF.camps.entry() : Object.assign({ d: 1, k: 'P' }, AF.pad(1, 'P'));
    const bio = typeof BIOMES !== 'undefined' && BIOMES.afshore ? 'afshore' : BIOME_ORDER[0];
    const F = Object.assign(floorDef(n), { act: 0, boss: false, biome: bio, loop: 0, fiend: null, high: false, band: null, name: 'Ancient Forest', bossKind: BOSSES[0], bossName: '', events: false, dark: BIOMES[bio].dark || 0,
      rooms: 1, pack: 0, packsPer: 0, maxMons: 60, types: [], nests: 0, elite: 0, gremlin: 0, shrines: 0, hazards: false, traps: 0, stones: 0,
      forest: { v: 1, L, n, d: at.d, k: at.k, x: at.x, y: at.y, z: at.z || 0, start: { x: at.x, y: at.y } } });
    F.party = fieldParty() /* v682 HERO */.map(p => { const k = petKit(p); k.name = p.name; return { p, kit: k }; });
    F.pet = F.party[0].kit; const teamAnima = animaKitFor(pets); F.party.forEach(m => { m.kit.anima = teamAnima; });
    return F;
  };
  /* into the forest from Gaia. Free: no energy, no lock. The Start card shows on a first visit only */
  /* is the region in this build: the ground (30c, 30d) and the engine's side of it */
  G.ready = () => !!(AF.has('world') && AF.terrain && typeof AF.terrain.map === 'function');
  G.start = () => {
    if (typeof st === 'undefined' || !st || (typeof arc !== 'undefined' && arc.open)) return false;
    if (!G.ready()) { try { toast('The Ancient Forest is not in this build yet'); } catch (e) {} return false; }
    const S = G.def(); if (AF.visit && AF.visit.count > 0) S.autoGo = true;
    launchArc(DUN_W, S, 0, 3000 + S.forest.d, 'dungeon', 'Ancient Forest', AF.district(S.forest.d).name);
    return true;
  };
  G.readyHTML = S => { css(); const K = S.pet, s2 = K.stats;
    return `<div class="ar-card dun-ready af-ready"><p class="eyebrow">Gaia · the south-west coast</p><h2>Ancient Forest</h2>
      <p class="ar-goal">A wild country to roam, from the shore to the crown of the great tree.</p>
      <p class="note">Nothing to clear and nothing to pay. Come and go as you like: Pause, then Leave for Gaia. What you pick up is kept as you go. The survey tent is a safe place to rest; camps you find can be travelled between when no fight is on.</p>
      <div class="dr-stats"><span>Level <b>${s2.L}</b></span><span class="hp">HP <b>${s2.hp}</b></span><span class="mp">MP <b>${s2.mp}</b></span></div>
      <button class="btn primary" type="button">${ICON.play}Start</button></div>`; };

  /* ---- the map (H1): the world's one fixed map, decoded from the baked terrain; never made here ---- */
  G.map = F => { G.hooked = true; if (!G.ready()) throw new Error('Ancient Forest: no ground in this build'); return AF.terrain.map(F); };

  /* ---- where the pet is: the world's answer, or the survey's plots when there is no world yet ---- */
  function whereAt(L, x, y) {
    const w = L && L.made.world; if (w && w.where) { try { const r = w.where(x, y); if (r) return r; } catch (e) { warn('world.where', e); } }
    let best = null, bd = Infinity; for (const z of D.districts) { const p = z.plot, inside = x >= p[0] && x <= p[0] + p[2] && y >= p[1] && y <= p[1] + p[3], dd = hyp(x - z.centre[0], y - z.centre[1]) - (inside ? 1e4 : 0); if (dd < bd) { bd = dd; best = z; } }
    let pad = null; if (best) for (const k of AF.PADS) { const q = best.pads[k]; if (hyp(x - q[0], y - q[1]) <= (k === 'M' ? best.arenaR : k > 'M' ? AF.m(10) : AF.m(18))) { pad = k; break; } }
    return { d: best ? best.id : 1, pad, passage: null, sector: Math.floor(y / D.SECTOR) * Math.ceil(D.MW / D.SECTOR) + Math.floor(x / D.SECTOR) };
  }
  G.where = (x, y) => { const L = LIVE; if (x == null && L && L.X) { x = L.X.me.x; y = L.X.me.y; } return whereAt(L, x || 0, y || 0); };
  /* is a fight on? (the engine's own signs: a hurt or a hit in the last few seconds, a roused monster near, a boss awake) */
  G.combat = X => { X = X || (LIVE && LIVE.X); if (!X) return false; const me = X.me, g = X.g;
    if (me.dead) return true; if (me.hurtT != null && me.hurtT < CALM_S) return true; if (g.lastHit > 0 && g.t - g.lastHit < CALM_S) return true;
    if (g.boss && !g.boss.dead && g.boss.act !== 'sleep') return true;
    const ms = X.mons; for (let i = 0; i < ms.length; i++) { const m = ms[i]; if (!m.dead && m.aggro && Math.abs(m.x - me.x) < 16 && Math.abs(m.y - me.y) < 16) return true; }
    return false; };
  G.live = () => LIVE;
  G.carrying = () => !!(LIVE && LIVE.fade);

  /* ---- the stage module the engine holds (RIFT, FR) ---- */
  G.create = X => {
    if (LIVE) G.close();
    AF.scope.open();
    let made; try { made = AF.make(X); } catch (e) { AF.scope.close(); throw e; }
    const names = AF.ORDER.filter(k => made[k]), list = names.map(k => made[k]);
    const L = LIVE = { X, made, names, list, t: 0, acc: 0, begun: false, first: false, sweepT: SWEEP_S, lootAge: 0, d: X.F && X.F.forest ? X.F.forest.d : 1, pad: null, fade: null, game: null, gone: false };
    const safe = (name, fn, a, b, c) => { const m = made[name]; try { return m[fn](a, b, c); } catch (e) { warn(name + '.' + fn, e); } };
    const each = (fn, a, b) => { for (let i = 0; i < names.length; i++) if (list[i][fn]) safe(names[i], fn, a, b); };
    L.safe = safe; L.each = each;
    const FR = {
      forest: true, self: { mod: {} }, exit: null, done: false, made, names,
      onBossDeath() { return false; },                       /* (no boss ends this stage) */
      hud() { return null; }, act() { return false; }, hintObj() { return null; },
      goal() { for (let i = 0; i < names.length; i++) if (list[i].goal) { const t = safe(names[i], 'goal'); if (typeof t === 'string') return t; }
        const z = AF.district(L.d) || D.districts[0], q = tip(); return (q ? q + ' · ' : '') + (L.pad === 'M' ? z.name + ' · ' + z.arena : z.name); },
      /* the stage's opening card (the engine shows it over the first seconds) */
      intro() { for (let i = 0; i < names.length; i++) if (list[i].intro) { const v = safe(names[i], 'intro'); if (v) return v; }
        const z = AF.district(L.d) || D.districts[0]; return { kicker: 'ANCIENT FOREST', title: z.name.toUpperCase(), subs: [[L.pad && AF.camps && AF.camps.at(X.me.x, X.me.y) ? AF.camps.of(AF.camps.at(X.me.x, X.me.y)).name : z.arena, '#FFE9A0']], color: z.colour || '#C8B977' }; },
      update(dt) {
        if (!L.game && typeof arc !== 'undefined') L.game = arc.game;
        L.t += dt;
        each('update', dt);
        L.acc += dt; if (L.acc >= SLOW_S) { const sdt = L.acc; L.acc = 0; each('slow', sdt); own(L, sdt); }
        if (L.fade) fadeTick(L, dt);
      },
      /* v665 LY: the land's own ground first (the crowns, the plants, the decks) while an Anima is there: under what it lays on the floor */ land(c) { for (let i = 0; i < names.length; i++) if (names[i] === 'world' && list[i].drawGround) { safe(names[i], 'drawGround', c); L.landed = true; } return !!L.landed; },
      drawGround(c) { if (!L.landed) { each('drawGround', c); return; } L.landed = false; for (let i = 0; i < names.length; i++) if (names[i] !== 'world' && list[i].drawGround) safe(names[i], 'drawGround', c); },
      ents() { let out = null; for (let i = 0; i < names.length; i++) if (list[i].ents) { const e = safe(names[i], 'ents'); if (e && e.length) out = out ? out.concat(e) : e; } return out || NONE; },
      drawObj(c, o) { try { if (o && o.draw) o.draw(c); } catch (e) { warn('drawObj', e); } },
      drawOver(c) { each('drawOver', c); each('drawHud', c); if (L.fade) fadeDraw(L, c); },
      hideHud() { for (let i = 0; i < names.length; i++) if (list[i].hideHud && safe(names[i], 'hideHud')) return true; return false; },
      /* (a tap at exactly 0, 0 is how the engine passes a key press to stages that take the whole screen: never a real tap) */
      tap(x, y) { if (x === 0 && y === 0) return false; if (L.fade) return true; for (let i = 0; i < names.length; i++) if (list[i].tap && safe(names[i], 'tap', x, y) === true) return true; return false; },
      /* (H5) a key first goes to the forest, press and release: true = taken */
      key(k, on) { if (L.fade && on) return k !== 'left' && k !== 'right' && k !== 'up' && k !== 'down'; for (let i = 0; i < names.length; i++) if (list[i].key && safe(names[i], 'key', k, on) === true) return true; return false; },
      cam() { for (const k of CAM_ORDER) if (made[k] && made[k].cam) { const v = safe(k, 'cam'); if (v) return v; } return null; },
      /* (the loading screen's work: the engine runs these jobs a few ms a frame behind the picture) */
      preload(P) { let out = []; for (let i = 0; i < names.length; i++) if (list[i].preload) { const j = safe(names[i], 'preload', P); if (j && j.length) out = out.concat(j); } return out; },
      destroy() { if (LIVE === L) G.close(); },
    };
    /* the engine's questions: each module's `engine` members, the first in AF.ORDER winning; then the plain answers */
    const took = {};
    for (let i = 0; i < names.length; i++) { const e = list[i].engine; if (e) for (const k in e) if (typeof e[k] === 'function' && !(k in took)) { took[k] = names[i]; FR[k] = e[k]; } }
    for (const k in PLAIN) if (!(k in took)) FR[k] = PLAIN[k];
    L.FR = FR; L.took = took;
    const lack = NEED.filter(k => typeof FR[k] !== 'function');
    if (lack.length) { G.close(); throw new Error('Ancient Forest: no module answers ' + lack.join(', ') + ' (the world module is missing)'); }
    tipsOn(); each('start');
    return FR;
  };
  const NONE = [];
  function begin(L) {
    L.begun = true; const v = AF.visit ? AF.visit.begin() : { first: false, resumed: false }; L.first = v.first;
    AF.emit('af:enter', { first: v.first, resumed: v.resumed, d: L.d });
  }
  /* (12-arcade launchArc, once the engine has made the stage) true when the engine took the forest's module: the forest never
     plays as some other floor */
  G.attach = game => { if (LIVE && !LIVE.gone) { LIVE.game = game; return true; } return false; };
  /* (12-arcade beginPlay) play begins: the visit is marked, af:enter goes out */
  G.begin = () => { const L = LIVE; if (L && !L.begun) begin(L); };

  /* ---- the stage's own slow work: where the party is, the loot sweep ---- */
  function own(L, sdt) {
    const X = L.X; if (!X) return; const me = X.me;
    if (!me.dead && !L.fade) { const w = whereAt(L, me.x, me.y);
      if (w.d !== L.d) { const from = L.d; L.d = w.d; if (!L.made.world) AF.emit('af:district', { d: w.d, from }); }
      L.pad = w.pad; if (w.pad === 'M') tipDone(0);
      if (AF.visit && !(me.z > 0.05) && !me.ride && !me.jump) { const wm = L.made.world; let f = null; if (wm && wm.foothold) { try { f = wm.foothold(); } catch (e) {} } AF.visit.at(L.d, f ? f.x : me.x, f ? f.y : me.y, f ? f.fl : me.fl || 0); } }
    L.sweepT -= sdt; L.lootAge += sdt;
    if (L.sweepT <= 0) { const calm = !G.combat(X); if (calm || L.lootAge >= SWEEP_MAX_S) { L.sweepT = SWEEP_S; G.sweep(calm ? 'timer' : 'long'); } }
    if (AF.clock) AF.clock.now();
  }
  const looter = L => (L.X && typeof L.X.takeLoot === 'function' ? L.X : L.game || (typeof arc !== 'undefined' ? arc.game : null));   /* (H9: the engine's takeLoot, on X and on the game object) */
  G.sweep = why => { const L = LIVE; if (!L || !L.begun || !AF.loot) return null; L.lootAge = 0; let got = null; try { got = AF.loot.sweep(looter(L)); } catch (e) { warn('sweep', e); } if (got) got.why = why; if (AF.tx && why !== 'timer' && why !== 'long') AF.tx.commit(); return got; };   /* (AF-int: a camp, travel, a defeat, a page hide: written now) */

  /* ---- carrying the party: fade out, place, let the view settle, fade in ---- */
  G.carry = o => { const L = LIVE; if (!L || !L.X || L.fade || !o) return false; L.fade = { o, ph: 0, t: 0, a: 0, hold: 0 }; return true; };
  function place(L, o) { const X = L.X, me = X.me, w = L.made.world; let x = o.x, y = o.y; const fl = o.fl || 0;
    try { if (w && w.safe) { const p = w.safe(x, y, fl, 2); if (p) { x = p.x; y = p.y; } } if (w && w.place) w.place(me, x, y, o.z); else { me.x = x; me.y = y; me.fl = fl; } } catch (e) { warn('place', e); me.x = x; me.y = y; }
    me.vx = me.vy = 0; me.wx = me.x; me.wy = me.y; }
  const camTo = L => { try { const X = L.X, cam = X.cam; if (cam && typeof cam.x === 'number') { cam.x = X.me.x; cam.y = X.me.y; } } catch (e) {} };   /* (the engine's camera, handed over with X: set where the party now stands) */
  function fadeTick(L, dt) {
    const f = L.fade, X = L.X, me = X.me, quick = typeof reduceMotion !== 'undefined' && reduceMotion, out = f.o.slow ? 0.9 : 0.3;
    f.t += dt; me.inv = Math.max(me.inv || 0, 0.5);
    /* (forest-stream) the place they are carried to is painted while the screen is dark, and shown when it is there */ const GR = typeof AF_GROUND !== 'undefined' && AF_GROUND.route && AF_GROUND.on() ? AF_GROUND : null, tx = f.o.x, ty = f.o.y; if (GR && f.ph < 2) { if (f.ph === 0) GR.route({ at: () => [tx, ty], T: 0, t0: 0.3, from: [tx, ty], end: [tx, ty], up: false }); if (f.a > 0.9) GR.hurry(26); } else if (GR) GR.route(null);
    if (f.ph === 0) { f.a = quick ? 1 : Math.min(1, f.t / out); if (f.t >= out && (f.t > out + 1.5 || (!me.jump && !me.leap && !me.ride && !(me.z > 0.05)))) { place(L, f.o); camTo(L); try { if (f.o.at) f.o.at(); } catch (e) { warn('carry.at', e); } f.ph = 1; f.t = 0; } }
    else if (f.ph === 1) { f.a = 1; const sx = X.sx(me.x), sy = X.sy(me.y), T = X.Tz(); if (f.t > 1.6 || (f.t > 0.15 && Math.abs(sx - X.W() / 2) < T * 1.5 && Math.abs(sy - X.H() / 2) < T * 1.5 && (!GR || GR.readyAt(X.cam.x, X.cam.y, f.t < 0.9)))) { f.ph = 2; f.t = 0; } }
    else { f.a = quick ? 0 : Math.max(0, 1 - f.t / 0.35); if (f.a <= 0) { L.fade = null; try { if (f.o.done) f.o.done(); } catch (e) { warn('carry.done', e); } } }
  }
  function fadeDraw(L, c) { const f = L.fade, X = L.X; if (!(f.a > 0)) return; c.save(); c.globalAlpha = f.a; c.fillStyle = '#0B0D0A'; c.fillRect(0, 0, X.W(), X.H());
    if (f.a > 0.6 && f.o.label) { c.globalAlpha = (f.a - 0.6) / 0.4; c.fillStyle = '#EFE6D6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 16px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.fillText(f.o.label, X.W() / 2, X.H() / 2); }
    c.restore(); }

  /* ---- leaving ---- */
  G.close = () => { const L = LIVE; if (!L || L.gone) return; L.gone = true;
    if (L.begun) { try { if (AF.loot) AF.loot.sweep(looter(L)); } catch (e) { warn('last sweep', e); } AF.emit('af:leave', { d: L.d }); }
    for (let i = L.names.length - 1; i >= 0; i--) if (L.list[i].destroy) L.safe(L.names[i], 'destroy');
    AF.scope.close();
    if (L.begun && AF.visit) AF.visit.end();
    L.X = null; L.made = {}; L.list = []; L.names = []; L.FR = null; L.game = null; L.fade = null; LIVE = null; };
  /* the engine ended the stage itself (a knockout no camp took, a stage win no forest has): what the run still held is banked,
     and the party is offered the camp again or the way out. Nothing is lost by it and nothing is given for it */
  G.finish = (win, msg, data) => {
    /* (from the live stage when there is one: takeLoot empties the run as it hands over, so the leave that follows banks nothing twice) */
    const L = LIVE, lines = []; let got = null; try { got = L && L.begun && !L.gone ? G.sweep('finish') : AF.loot ? AF.loot.bank(data) : null; } catch (e) { warn('finish bank', e); }
    if (got) { if (got.coins) lines.push([ICON.coin, `+${fmtNum(got.coins)} coins banked`]); if (got.gems) lines.push([ICON.sparkle, `${got.gems} gemstone${got.gems > 1 ? 's' : ''} banked`]); if (got.accs) lines.push([ICON.sparkle, `${got.accs} accessor${got.accs > 1 ? 'ies' : 'y'} banked`]); if (got.mats) lines.push([ICON.sparkle, `${got.mats} smith material${got.mats > 1 ? 's' : ''} banked`]); }
    const camp = AF.camps ? AF.camps.last() : null;
    setTimeout(() => { if (typeof arc === 'undefined' || !arc.open) return; css();
      arcPanel.innerHTML = `<div class="ar-card end af-end"><p class="eyebrow">Ancient Forest · ${esc((AF.district(L ? L.d : 1) || D.districts[0]).name)}</p><h2>${win ? 'Back at camp' : 'The party falls'}</h2>
        <p class="ar-goal">${win ? 'The forest goes on.' : esc(camp ? `Carried back to the ${camp.name}.` : 'Carried back to camp.')}</p>
        ${lines.length ? `<ul class="rewards">${lines.map(l => `<li>${l[0] || ''}<span>${esc(l[1])}</span></li>`).join('')}</ul>` : ''}
        <div class="ar-row"><button class="btn primary" type="button" data-af="again">${ICON.play}Back to camp</button><button class="btn" type="button" data-arc="quit">${ICON.door}Leave for Gaia</button></div></div>`;
      arcPanel.hidden = false; }, win ? 450 : 650);
  };

  /* ---- the pause panel: Resume / Travel / Leave ---- */
  function css() { if (cssIn || typeof document === 'undefined') return; cssIn = true; const el = document.createElement('style'); el.id = 'afStageCss';
    el.textContent = '.af-camps{display:grid;gap:8px;margin:12px 0 2px;text-align:left}.af-camp{display:grid;grid-template-columns:1fr auto;align-items:center;gap:10px;min-height:48px;padding:8px 12px;border-radius:14px;background:var(--track)}.af-camp b{display:block;font-family:var(--f-display);font-weight:400;font-size:15px}.af-camp small{display:block;font-size:11.5px;color:var(--muted)}.af-camp .btn{min-height:44px;min-width:76px}.af-camp.off{opacity:.62}.af-svc{display:grid;gap:6px;margin:10px 0 0}.af-svc .btn{min-height:44px;height:auto;width:100%;padding:8px 14px;text-align:left;white-space:normal;display:grid;grid-template-columns:minmax(0,1fr);justify-items:start;gap:2px}.af-svc .btn[data-afe]{display:flex;justify-content:flex-start;gap:6px}.af-svc{grid-template-columns:minmax(0,1fr)}.af-pause{max-height:calc(100vh - 28px);max-height:calc(100dvh - 28px);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-sizing:border-box}.af-svc .btn small{display:block;font-size:11px;color:var(--muted)}.af-pause .note{margin-bottom:0}.af-pause .ar-row .btn{min-height:44px}';
    document.head.appendChild(el); }
  const campOf = () => (LIVE && LIVE.made.camp) || null;
  G.pauseHTML = feed => { css(); const L = LIVE, z = AF.district(L ? L.d : 1) || D.districts[0], camp = campOf(), here = camp ? camp.here() : 0, svc = here ? camp.services() : [];
    return `<div class="ar-card af-pause"><p class="eyebrow">Ancient Forest · ${esc(z.name)}${here ? ' · ' + esc(AF.camps.of(here).name) : ''}</p><h2>Paused</h2>${feed || ''}
      ${here ? `<div class="af-svc" id="afCampHost">${svc.map(s => `<button class="btn" type="button" data-af="svc" data-k="${esc(s.key)}">${s.icon || ''}${esc(s.label || s.key)}${s.note ? `<small>${esc(s.note)}</small>` : ''}</button>`).join('')}</div>` : ''}
      <div class="ar-row"><button class="btn primary" type="button" data-arc="resume">${ICON.play}Resume</button><button class="btn" type="button" data-af="travel">Travel</button><button class="btn" type="button" data-arc="quit">${ICON.door}Leave for Gaia</button></div>
      <p class="note">What you pick up is kept as you go. Leaving costs nothing and can be done at any time.</p></div>`; };
  G.travelHTML = () => { css(); const camp = campOf(), list = AF.camps ? AF.camps.list : [];
    const row = c => { const seen = AF.camps.seen(c.d), can = camp ? camp.canTravel(c.d) : { ok: false, why: 'none', text: 'Camps are not in this build yet' }, here = can.why === 'here';
      return `<div class="af-camp${can.ok || here ? '' : ' off'}"><div><b>${seen ? esc(c.name) : 'Unknown camp'}</b><small>${seen ? esc(c.district) : 'Somewhere higher in the forest'}${can.ok ? '' : ' · ' + esc(can.text)}</small></div>${can.ok ? `<button class="btn primary" type="button" data-af="camp" data-d="${c.d}">Go</button>` : `<button class="btn" type="button" disabled aria-disabled="true">${here ? 'Here' : seen ? 'Wait' : 'Locked'}</button>`}</div>`; };
    return `<div class="ar-card af-pause af-travel"><p class="eyebrow">Ancient Forest · field travel</p><h2>Travel</h2><p class="note">Between camps you have found, when no fight is on and nothing is being hunted.</p>
      <div class="af-camps">${list.map(row).join('')}</div>
      <div class="ar-row"><button class="btn" type="button" data-af="back">Back</button><button class="btn" type="button" data-arc="quit">${ICON.door}Leave for Gaia</button></div></div>`; };
  /* the camp's lure (30k2 camp.lure -> the hunt director): the seven great beasts, which are in the forest now, which is called */
  G.lureHTML = () => { css(); const camp = campOf(), list = (camp && camp.lures ? camp.lures() || [] : []).filter(b => b.able !== false), any = list.some(b => b.wanted);
    const row = b => `<div class="af-camp${b.here ? ' off' : ''}"><div><b>${esc(b.name)}</b><small>${b.kind ? esc(b.kind) + ' · ' : ''}${b.here ? 'In the forest now' + (b.d ? ' · ' + esc((AF.district(b.d) || {}).name || '') : '') : b.wanted ? 'Called: the next free ground is its' : 'Not in the forest'}</small></div>${b.here ? '<button class="btn" type="button" disabled aria-disabled="true">Here</button>' : b.wanted ? '<button class="btn" type="button" disabled aria-disabled="true">Called</button>' : `<button class="btn primary" type="button" data-af="lure" data-sp="${b.sp}">Call</button>`}</div>`;
    return `<div class="ar-card af-pause af-travel"><p class="eyebrow">Ancient Forest · camp lure</p><h2>Set a lure</h2><p class="note">Three great beasts roam at a time. A lure calls one kind to the next ground that falls free. It costs nothing.</p>
      <div class="af-camps">${list.map(row).join('')}</div>
      <div class="ar-row"><button class="btn" type="button" data-af="back">Back</button>${any ? '<button class="btn" type="button" data-af="lure" data-sp="-1">No lure</button>' : ''}</div></div>`; };
  if (typeof arcPanel !== 'undefined' && arcPanel) arcPanel.addEventListener('click', e => {
    const b = e.target.closest('[data-af]'); if (!b || typeof arc === 'undefined' || !arc.open) return; const k = b.dataset.af;
    if (k === 'travel') { arcPanel.innerHTML = G.travelHTML(); sfx.boop(); }
    else if (k === 'back') arcPanel.innerHTML = G.pauseHTML(typeof feedMenuHTML === 'function' ? feedMenuHTML() : '');
    else if (k === 'camp') { const camp = campOf(); if (camp && camp.travel(+b.dataset.d)) { sfx.chirp(); togglePause(false); } else { arcPanel.innerHTML = G.travelHTML(); sfx.wrong && sfx.wrong(); } }
    else if (k === 'svc') { const camp = campOf(); if (camp) camp.open(b.dataset.k); }
    else if (k === 'lure') { const camp = campOf(), r = camp && camp.lure ? camp.lure(+b.dataset.sp) : null; if (r && r.ok) sfx.chirp(); arcPanel.innerHTML = G.lureHTML(); }
    else if (k === 'again') { closeArcade(true); startForest(); }
  });
  /* the page hidden or closed: what the run holds is banked first */
  if (typeof document !== 'undefined') { const hide = () => { if (LIVE && LIVE.begun && !LIVE.gone) G.sweep('hide'); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') hide(); }); window.addEventListener('pagehide', hide); }
})();
