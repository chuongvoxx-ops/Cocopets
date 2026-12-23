/* ---------- AF.game: the Ancient Forest as a stage (docs/FOREST.md §5.2, §5.4) ----------
   The whole region is one stage of the dungeon engine (20b): one load on entry from Gaia, none inside. This file is the stage:
     ENTER     startForest() builds the floor definition (the party, its kits, the team's Animas with Dual Binding, exactly as
               startDungeon and startRift build theirs; `forest: { L, n, d, k, x, y, z }` is the engine's flag and the entry point)
               and launches it through launchArc. Free: no energy is asked or spent, nothing has to be unlocked.
     ENGINE    the engine calls AF.game.map(F) for the map (H1) and AF.game.create(X) for its stage module, which it holds in its
               RIFT variable: every RIFT.* call site serves the forest unchanged, and the forest hooks (H3..H7) ask the same object.
     MODULES   create() makes the modules that are present (AF.make, in AF.ORDER) and fans the engine's calls out to them:
               update, slow (5 Hz), drawGround, drawOver, drawHud, ents, tap, key, cam, mini, and the hook questions (block, los,
               petMode, land, idle, boss, drawBoss, canHit, canHurt, sees, canPick: the first module that has the method answers; with
               none the engine's own rule stands). A module that throws is reported once and skipped; a missing one is simply absent.
     PAUSE     Resume / Travel / Leave for Gaia (12-arcade togglePause asks AF.game.pauseHTML). No Restart. Leaving is always
               there: no clear, quota, key, fee or boss kill; what the run holds is banked first. Travel lists the discovered camps.
     LOOT      what the run picks up is banked without ending the stage (AF.loot, 30k3): every 20 s out of combat (90 s at most in
               a long fight), at a camp, on travel, on leaving, when the page is hidden.
     CARRY     AF.game.carry({ x, y, fl, at, done }): the one way the party is moved by the region (camp travel, defeat): a short
               fade, the pet placed on safe ground, the view let settle, then back in.
     LEAVE     closeArcade (12-arcade) calls AF.game.close() before the engine's own destroy: last sweep, af:leave, the modules'
               destroy in reverse order, the visit's listeners off (AF.scope), nothing kept.
   With no world module the stage stands on a plain stand-in map (the pads as discs, the links and passages as strips, flat), so
   this file and any one module can be run alone. */
function startForest() { return AF.game.start(); }
function forestFinish(win, msg, data) { return AF.game.finish(win, msg, data); }
(() => {
  const D = AF.D, hyp = Math.hypot;
  const SWEEP_S = 20, SWEEP_MAX_S = 90, CALM_S = 6, SLOW_S = 0.2;
  const CAM_ORDER = ['hunt', 'traverse', 'world'];
  /* the hook questions: who is asked first */
  const ASK = { block: ['world'], los: ['world'], petMode: ['traverse', 'world'], land: ['traverse', 'world'], idle: ['pop', 'species'], boss: ['bosses'], drawBoss: ['bosses'], canHit: ['world'], canHurt: ['world'], sees: ['world'], canPick: ['world'], mini: ['map', 'world'] };
  let LIVE = null, cssIn = false, told = new Set();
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
      forest: { v: 1, L, n, d: at.d, k: at.k, x: at.x, y: at.y, z: at.z || 0 } });
    F.party = pets.map(p => { const k = petKit(p); k.name = p.name; return { p, kit: k }; });
    F.pet = F.party[0].kit; const teamAnima = animaKitFor(pets); F.party.forEach(m => { m.kit.anima = teamAnima; });
    return F;
  };
  /* into the forest from Gaia. Free: no energy, no lock. The Start card shows on a first visit only */
  G.start = () => {
    if (typeof st === 'undefined' || !st || (typeof arc !== 'undefined' && arc.open)) return false;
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

  /* ---- the map (H1) ---- */
  G.map = F => { G.hooked = true; const w = AF.world || AF.terrain; let M = null;
    try { if (w && typeof w.map === 'function') M = w.map(F); } catch (e) { warn('world map', e); }
    return M || G.standIn(F); };
  /* the stand-in ground for a build with no world module: the survey's pads as discs, its links and passage spines as strips */
  G.standIn = F => {
    const MW = D.MW, MH = D.MH, N = MW * MH, bi = Math.max(0, BIOME_ORDER.indexOf(F.biome));
    const Gt = new Uint8Array(N).fill(T_SOLID), BI = new Uint8Array(N).fill(bi), RM = new Int16Array(N).fill(-1);
    const put = (x, y) => { if (x > 0 && y > 0 && x < MW - 1 && y < MH - 1) { const i = y * MW + x; Gt[i] = T_FLOOR; RM[i] = 0; } };
    const disc = (cx, cy, r) => { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (hyp(x + 0.5 - cx, y + 0.5 - cy) <= r) put(x, y); };
    const strip = (ax, ay, bx, by, w) => { const h = w / 2, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
      for (let y = Math.floor(Math.min(ay, by) - h); y <= Math.ceil(Math.max(ay, by) + h); y++) for (let x = Math.floor(Math.min(ax, bx) - h); x <= Math.ceil(Math.max(ax, bx) + h); x++) { const px = x + 0.5, py = y + 0.5, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)); if (hyp(px - ax - dx * t, py - ay - dy * t) <= h) put(x, y); } };
    for (const z of D.districts) { for (const k of AF.PADS) { const p = z.pads[k]; disc(p[0], p[1], k === 'M' ? z.arenaR : k > 'M' ? AF.m(10) : AF.m(18) * 0.6); }
      for (const l of z.links) { const a = z.pads[l.ab[0]], b = z.pads[l.ab[1]]; strip(a[0], a[1], b[0], b[1], l.k === 'p' ? 5 : 3); } }
    for (const e of D.passages) for (let i = 1; i < e.spine.length; i++) strip(e.spine[i - 1][0], e.spine[i - 1][1], e.spine[i][0], e.spine[i][1], 5);
    const at = F.forest || {}, start = { x: at.x != null ? at.x : AF.pad(1, 'P').x, y: at.y != null ? at.y : AF.pad(1, 'P').y }, m1 = AF.pad(1, 'M');
    const room = { x: 1, y: 1, w: MW - 2, h: MH - 2, biome: F.biome, shape: 'rect', arena: false, tiles: N, cells: [], from: -1, lq: 0, dir: 0 };
    return { MW, MH, G: Gt, BI, RM, props: new Map(), rooms: [room], start, bossAt: { x: m1.x, y: m1.y }, arena: 0, lights: [], decals: [], pots: [], packs: [], hazards: [], shrines: [], nests: [], gremlin: null, traps: [], stones: [], sec: F.biome, ter: F.biome, marks: {}, forest: true, standIn: true };
  };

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

  /* ---- the stage module the engine holds (RIFT) ---- */
  G.create = X => {
    if (LIVE) G.close();
    AF.scope.open();
    let made = {}; try { made = AF.make(X); } catch (e) { warn('make', e); }
    const names = AF.ORDER.filter(k => made[k]), list = names.map(k => made[k]);
    const L = LIVE = { X, made, names, list, t: 0, acc: 0, begun: false, first: false, sweepT: SWEEP_S, lootAge: 0, d: X.F && X.F.forest ? X.F.forest.d : 1, pad: null, fade: null, game: null, gone: false };
    const safe = (name, fn, a, b, c) => { const m = made[name]; try { return m[fn](a, b, c); } catch (e) { warn(name + '.' + fn, e); } };
    const each = (fn, a, b) => { for (let i = 0; i < names.length; i++) if (list[i][fn]) safe(names[i], fn, a, b); };
    const firstOf = (order, fn) => { for (const k of order) if (made[k] && typeof made[k][fn] === 'function') return k; return null; };
    const me = X.me;
    const FR = {
      forest: true, self: { mod: { mini(c, box) { each('mini', c, box); } } }, exit: null, done: false, made, names,
      onBossDeath() { return false; },                       /* (no boss ends this stage) */
      hud() { return null; }, act() {}, hintObj() { return null; },
      goal() { for (let i = 0; i < names.length; i++) if (list[i].goal) { const t = safe(names[i], 'goal'); if (typeof t === 'string') return t; }
        const z = AF.district(L.d) || D.districts[0]; return L.pad === 'M' ? z.name + ' · ' + z.arena : z.name; },
      update(dt) {
        if (!L.begun) begin(L);
        if (!L.game && typeof arc !== 'undefined') L.game = arc.game;
        L.t += dt;
        each('update', dt);
        L.acc += dt; if (L.acc >= SLOW_S) { const sdt = L.acc; L.acc = 0; each('slow', sdt); own(L, sdt); }
        if (L.fade) fadeTick(L, dt);
      },
      drawGround(c) { each('drawGround', c); },
      ents() { let out = null; for (let i = 0; i < names.length; i++) if (list[i].ents) { const e = safe(names[i], 'ents'); if (e && e.length) out = out ? out.concat(e) : e; } return out || NONE; },
      drawObj(c, o) { try { if (o && o.draw) o.draw(c); } catch (e) { warn('drawObj', e); } },
      drawOver(c) { each('drawOver', c); each('drawHud', c); if (L.fade) fadeDraw(L, c); },
      hideHud() { for (let i = 0; i < names.length; i++) if (list[i].hideHud && safe(names[i], 'hideHud')) return true; return false; },
      /* (the engine also sends its key presses here as a tap at 0, 0, for stages that take the whole screen: never a real tap) */
      tap(x, y) { if (x === 0 && y === 0) return false; if (L.fade) return true; for (let i = 0; i < names.length; i++) if (list[i].tap && safe(names[i], 'tap', x, y) === true) return true; return false; },
      key(k, on) { for (let i = 0; i < names.length; i++) if (list[i].key && safe(names[i], 'key', k, on) === true) return true; return false; },
      cam() { for (const k of CAM_ORDER) if (made[k] && made[k].cam) { const v = safe(k, 'cam'); if (v) return v; } return null; },
    };
    /* the hook questions: defined only where a module answers, so `FR.block && FR.block(…)` and `FR.block ? … : own rule` both hold */
    for (const fn in ASK) { const k = firstOf(ASK[fn], fn); if (k) FR[fn] = (a, b, c, d2) => { try { return made[k][fn](a, b, c, d2); } catch (e) { warn(k + '.' + fn, e); } }; }
    L.FR = FR; L.safe = safe; L.each = each;
    return FR;
  };
  const NONE = [];
  function begin(L) {
    L.begun = true; const v = AF.visit ? AF.visit.begin() : { first: false, resumed: false }; L.first = v.first;
    L.each('start'); AF.emit('af:enter', { first: v.first, resumed: v.resumed, d: L.d });
  }
  /* (12-arcade launchArc, once the engine has made the stage) true when the engine took the forest's module */
  G.attach = game => { if (LIVE && !LIVE.gone) { LIVE.game = game; return true; }
    if (typeof window !== 'undefined' && window.__AF_STUB) { told = new Set(); LIVE = { X: null, made: {}, names: [], list: [], t: 0, acc: 0, begun: false, sweepT: SWEEP_S, lootAge: 0, d: 1, pad: null, fade: null, game, stub: true, each() {}, safe() {} }; AF.scope.open(); return true; }
    return false; };
  /* (12-arcade beginPlay) play begins: the visit is marked, the modules start */
  G.begin = () => { const L = LIVE; if (L && !L.begun) begin(L); };
  /* (12-arcade launchArc, behind the loading picture) the modules' own preparation, a few ms a frame */
  G.preload = async say => { const L = LIVE; if (!L) return 0; const jobs = []; for (let i = 0; i < L.names.length; i++) if (L.list[i].preload) { const j = L.safe(L.names[i], 'preload'); if (j && j.length) for (const f of j) if (typeof f === 'function') jobs.push(f); }
    const t0 = performance.now(); let k = 0;
    while (k < jobs.length && LIVE === L && performance.now() - t0 < 8000) { const f0 = performance.now(); while (k < jobs.length && performance.now() - f0 < 10) { try { jobs[k](); } catch (e) { warn('preload', e); } k++; } if (say) say(k / jobs.length); await new Promise(r => requestAnimationFrame(() => r())); }
    return k; };

  /* ---- the stage's own slow work: where the party is, the loot sweep ---- */
  function own(L, sdt) {
    const X = L.X; if (!X) return; const me = X.me;
    if (!me.dead && !L.fade) { const w = whereAt(L, me.x, me.y);
      if (w.d !== L.d) { const from = L.d; L.d = w.d; if (!L.made.world) AF.emit('af:district', { d: w.d, from }); }
      L.pad = w.pad;
      if (AF.visit && !(me.z > 0.05) && !me.ride && !me.jump) { const wm = L.made.world; let f = null; if (wm && wm.foothold) { try { f = wm.foothold(); } catch (e) {} } AF.visit.at(L.d, f ? f.x : me.x, f ? f.y : me.y, f ? f.fl : me.fl || 0); } }
    L.sweepT -= sdt; L.lootAge += sdt;
    if (L.sweepT <= 0) { const calm = !G.combat(X); if (calm || L.lootAge >= SWEEP_MAX_S) { L.sweepT = SWEEP_S; G.sweep(calm ? 'timer' : 'long'); } }
    if (AF.clock) AF.clock.now();
  }
  G.sweep = why => { const L = LIVE; if (!L || !L.begun || !AF.loot) return null; L.lootAge = 0; let got = null; try { got = AF.loot.sweep(L.game || (typeof arc !== 'undefined' ? arc.game : null)); } catch (e) { warn('sweep', e); } if (got) got.why = why; return got; };

  /* ---- carrying the party: fade out, place, let the view settle, fade in ---- */
  G.carry = o => { const L = LIVE; if (!L || !L.X || L.fade || !o) return false; L.fade = { o, ph: 0, t: 0, a: 0, hold: 0 }; return true; };
  function place(L, o) { const X = L.X, me = X.me, w = L.made.world; let x = o.x, y = o.y; const fl = o.fl || 0;
    try { if (w && w.place) { w.place(x, y, fl); return; } if (w && w.safe) { const p = w.safe(x, y, fl, me.r); if (p) { x = p.x; y = p.y; } } } catch (e) { warn('place', e); }
    me.x = x; me.y = y; me.fl = fl; me.vx = me.vy = 0; me.wx = x; me.wy = y;
    try { const d = L.game && L.game._dbg, cam = d && d.cam; if (cam) { cam.x = x; cam.y = y; } } catch (e) {} }
  function fadeTick(L, dt) {
    const f = L.fade, X = L.X, me = X.me, quick = typeof reduceMotion !== 'undefined' && reduceMotion, out = f.o.slow ? 0.9 : 0.3;
    f.t += dt; me.inv = Math.max(me.inv || 0, 0.5);
    if (f.ph === 0) { f.a = quick ? 1 : Math.min(1, f.t / out); if (f.t >= out && (f.t > out + 1.5 || (!me.jump && !me.leap && !me.ride && !(me.z > 0.05)))) { place(L, f.o); try { if (f.o.at) f.o.at(); } catch (e) { warn('carry.at', e); } f.ph = 1; f.t = 0; } }
    else if (f.ph === 1) { f.a = 1; const sx = X.sx(me.x), sy = X.sy(me.y), T = X.Tz(); if (f.t > 1.6 || (f.t > 0.15 && Math.abs(sx - X.W() / 2) < T * 1.5 && Math.abs(sy - X.H() / 2) < T * 1.5)) { f.ph = 2; f.t = 0; } }
    else { f.a = quick ? 0 : Math.max(0, 1 - f.t / 0.35); if (f.a <= 0) { L.fade = null; try { if (f.o.done) f.o.done(); } catch (e) { warn('carry.done', e); } } }
  }
  function fadeDraw(L, c) { const f = L.fade, X = L.X; if (!(f.a > 0)) return; c.save(); c.globalAlpha = f.a; c.fillStyle = '#0B0D0A'; c.fillRect(0, 0, X.W(), X.H());
    if (f.a > 0.6 && f.o.label) { c.globalAlpha = (f.a - 0.6) / 0.4; c.fillStyle = '#EFE6D6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 16px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.fillText(f.o.label, X.W() / 2, X.H() / 2); }
    c.restore(); }

  /* ---- leaving ---- */
  G.close = () => { const L = LIVE; if (!L || L.gone) return; L.gone = true;
    if (L.begun) { try { if (AF.loot) AF.loot.sweep(L.game || (typeof arc !== 'undefined' ? arc.game : null)); } catch (e) { warn('last sweep', e); } AF.emit('af:leave', { d: L.d }); }
    for (let i = L.names.length - 1; i >= 0; i--) if (L.list[i].destroy) L.safe(L.names[i], 'destroy');
    AF.scope.close();
    if (L.begun && AF.visit) AF.visit.end();
    L.X = null; L.made = {}; L.list = []; L.names = []; L.FR = null; L.game = null; L.fade = null; LIVE = null; };
  /* the engine ended the stage itself (a knockout no camp took, a stage win no forest has): what the run still held is banked,
     and the party is offered the camp again or the way out. Nothing is lost by it and nothing is given for it */
  G.finish = (win, msg, data) => {
    const L = LIVE, lines = []; let got = null; try { got = AF.loot ? AF.loot.bank(data) : null; } catch (e) { warn('finish bank', e); }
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
    el.textContent = '.af-camps{display:grid;gap:8px;margin:12px 0 2px;text-align:left}.af-camp{display:grid;grid-template-columns:1fr auto;align-items:center;gap:10px;min-height:48px;padding:8px 12px;border-radius:14px;background:var(--track)}.af-camp b{display:block;font-family:var(--f-display);font-weight:400;font-size:15px}.af-camp small{display:block;font-size:11.5px;color:var(--muted)}.af-camp .btn{min-height:44px;min-width:76px}.af-camp.off{opacity:.62}.af-svc{display:grid;gap:6px;margin:10px 0 0}.af-svc .btn{min-height:44px;text-align:left}.af-svc .btn small{display:block;font-size:11px;color:var(--muted)}.af-pause .note{margin-bottom:0}.af-pause .ar-row .btn{min-height:44px}';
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
  if (typeof arcPanel !== 'undefined' && arcPanel) arcPanel.addEventListener('click', e => {
    const b = e.target.closest('[data-af]'); if (!b || typeof arc === 'undefined' || !arc.open) return; const k = b.dataset.af;
    if (k === 'travel') { arcPanel.innerHTML = G.travelHTML(); sfx.boop(); }
    else if (k === 'back') arcPanel.innerHTML = G.pauseHTML(typeof feedMenuHTML === 'function' ? feedMenuHTML() : '');
    else if (k === 'camp') { const camp = campOf(); if (camp && camp.travel(+b.dataset.d)) { sfx.chirp(); togglePause(false); } else { arcPanel.innerHTML = G.travelHTML(); sfx.wrong && sfx.wrong(); } }
    else if (k === 'svc') { const camp = campOf(); if (camp) camp.open(b.dataset.k); }
    else if (k === 'again') { closeArcade(true); startForest(); }
  });
  /* the page hidden or closed: what the run holds is banked first */
  if (typeof document !== 'undefined') { const hide = () => { if (LIVE && LIVE.begun && !LIVE.gone) G.sweep('hide'); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') hide(); }); window.addEventListener('pagehide', hide); }
})();
