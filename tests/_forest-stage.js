// (AF-stage) Ancient Forest: the stage composer (30k), the camps (30k2) and the audio skeleton (30k4) against a stand-in
// engine. Node only:   node tests/_forest-stage.js
// What the real engine does with them is the browser tests' business (tests/_forest-enter.js); this one is about the
// contract: the fan-out and its order, a module that throws, the hook questions, the visit's life (begin, sweeps, close,
// nothing left behind over 20 visits), carrying the party, the camps' rules (discovery, travel, defeat, rest) and the beds.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } };
const J = v => JSON.stringify(v);

/* ---- a stand-in page: just what the forest files reach for ---- */
function boot(o) {
  o = o || {};
  const timers = []; let now = 1e6, acs = 0;
  const C = { console: { warn: (...a) => C.warns.push(a.map(String).join(' ')), log: console.log }, warns: [], writes: 0, launched: [], closed: 0,
    setTimeout: (f, ms) => { timers.push({ f, at: now + (ms || 0) }); return timers.length; }, clearTimeout() {}, setInterval: (f, ms) => { const t = { f, at: now + ms, every: ms }; timers.push(t); return t; }, clearInterval: t => { if (t) t.dead = true; },
    performance: { now: () => now }, requestAnimationFrame: f => { timers.push({ f, at: now + 16 }); }, Math, JSON, Date, Promise, Object, Array, Set, Map, Proxy };
  C.advance = ms => { const end = now + ms; for (;;) { const due = timers.filter(t => !t.dead && t.at <= end).sort((a, b) => a.at - b.at)[0]; if (!due) break; now = Math.max(now, due.at); if (due.every) due.at += due.every; else due.dead = true; due.f(); } now = end; };
  /* a counting AudioContext */
  const nodes = () => { const N = { connect() {}, disconnect() { N.off = true; }, start() { N.on = true; }, stop() { N.stopped = true; } }; return N; };
  const param = v => ({ value: v, setValueAtTime(x) { this.value = x; }, linearRampToValueAtTime(x) { this.value = x; }, exponentialRampToValueAtTime(x) { this.value = x; }, cancelScheduledValues() {} });
  C.audio = { made: 0, ctxs: [] };
  function AC() { acs++; const A = this; A.state = 'running'; A.sampleRate = 8000; A.currentTime = 0; A.destination = nodes(); C.audio.ctxs.push(A);
    const mk = extra => { C.audio.made++; return Object.assign(nodes(), extra); };
    A.createGain = () => mk({ gain: param(1) }); A.createOscillator = () => mk({ frequency: param(440), type: 'sine' }); A.createBiquadFilter = () => mk({ frequency: param(1), Q: param(1), type: 'lowpass' });
    A.createBufferSource = () => mk({ buffer: null, loop: false }); A.createStereoPanner = () => mk({ pan: param(0) }); A.createBuffer = (ch, len) => ({ getChannelData: () => new Float32Array(len) });
    A.resume = () => { A.state = 'running'; }; A.suspend = () => { A.state = 'suspended'; }; }
  if (!o.noAudio) C.window = { AudioContext: AC, addEventListener() {}, removeEventListener() {} };
  vm.createContext(C);
  vm.runInContext(`var st = null, DLV_MAX = 200, TOWER_TOP = 120, T_SOLID = 0, T_FLOOR = 1, reduceMotion = false;
    var BIOME_ORDER = ['meadow', 'cave'], BIOMES = { meadow: { name: 'Meadow', dark: 0 }, cave: { name: 'Cave', dark: 0.4 } }, BOSSES = [{ id: 'b0' }], DUN_W = { key: 'dungeon' };
    var ICON = new Proxy({}, { get: () => '' }), GEMS = { quartz: 1 }; var esc = s => String(s), fmtNum = v => String(v);
    function floorDef(n) { return { n, k: n - 1, act: 3, boss: true, biome: 'cave', fiend: { id: 'f' }, band: 'keys', hpMul: 1 + n, dmgMul: 1 + n / 2, monHp: 4, monDmg: 1.35, rooms: 9, pack: 12, maxMons: 120, types: ['slime'], events: true }; }
    function partyPets() { return [st].concat(st.others.filter(p => st.party.includes(p.uid))); }
    function petKit(p) { return { stats: { L: p.dlv, hp: 100 + p.dlv, mp: 50 }, kit: {} }; }
    function animaKitFor(ps) { return { pair: ps.length > 1 ? 'dual' : 'one' }; }
    function launchArc(W, S, w, s, mode, title, sub) { launched.push({ W, S, s, mode, title, sub }); }
    var music = { log: [], held: null, forced: undefined, has: k => k === 'explore' || k === 'triumph', hold(k) { this.held = k; this.log.push('hold:' + k); }, release(k) { if (this.held === k) this.held = null; this.log.push('release:' + k); }, duck(k, s) { this.k = k; this.log.push('duck:' + k); }, force(k) { this.forced = k; this.log.push('force:' + k); } };
    function saveLocalNow() { writes++; } var Store = { touch() {} }; function coinMul() { return 1; } function updateHud() {}
    function bankGems(g) { g.forEach(k => { st.gems[k] = (st.gems[k] || 0) + 1; }); } function accBank(l) { l.forEach(a => st.accs.push(a)); return { kept: l, scrapped: 0 }; } function wepMatLines(l) { l.forEach(m => { st.wmats[m] = (st.wmats[m] || 0) + 1; }); }`, C);
  for (const f of ['30a-forest-data.js', '30b-forest-core.js'].concat(o.hunt ? ['30h-forest-hunt.js', '30h2-forest-trails.js'] : [], ['30k-forest-game.js', '30k2-forest-camp.js', '30k3-forest-save.js', '30k4-forest-audio.js'])) vm.runInContext(rd(f), C, { filename: f });
  vm.runInContext('this.AF = AF; this.startForest = startForest; this.forestFinish = forestFinish;', C);
  if (o.hunt) C.AF.clock.src({ wall: () => 1.7e12 + now, perf: () => now });   /* (the forest clock on the test's own clock: the director's timers run with the ticks) */
  /* the ground: a stand-in for the world module (30d) and its terrain, unless the test wants none */
  if (!o.noWorld) { C.AF.terrain = { map: F => ({ MW: 656, MH: 704, start: F.forest.start, terrain: true }) };
    C.AF.mod('world', X => ({ engine: C.worldEngine = { block: () => false, blocked: () => false, move(e, dx, dy) { e.x += dx; e.y += dy; }, los: () => true, flow() {}, canHit: () => 'world' }, place(e, x, y, z) { e.x = x; e.y = y; e.placedZ = z; }, safe: (x, y) => ({ x, y }) })); }
  C.newGame = () => { C.st = { name: 'Pip', uid: 'p1', dlv: 10, stage: 1, coins: 300, gems: {}, accs: [], wmats: {}, dun: { kills: 0 }, sound: true, lowFx: false, party: ['p2', 'p3'], others: [{ uid: 'p2', name: 'Bo', dlv: 30 }, { uid: 'p3', name: 'Cy', dlv: 50 }, { uid: 'p4', name: 'Bench', dlv: 199 }], af: C.AF.save.fresh() }; return C.st; };
  /* a stand-in engine stage: what a rift module is handed, with a camera that follows at once */
  C.engine = F => { const AF = C.AF, at = F.forest, me = { x: at.x, y: at.y, r: 0.3, hp: 100, mp: 10, inv: 0, hurtT: 9, dead: false, z: 0, vx: 0, vy: 0, fl: 0 };
    const g = { t: 0, lastHit: 0, over: false, boss: null, koHook: null, slowT: 0, hpShow: 1 }, party = F.party.map(m => ({ p: m.p, ST: { hp: 100 }, hp: 100, down: false })); let cur = 0;
    const run = { coins: 0, gems: [], accs: [], mats: [], kills: 0 }, said = [];
    const cam = { x: me.x, y: me.y };
    const game = { run, takeLoot() { const L = JSON.parse(JSON.stringify(run)); run.coins = 0; run.gems = []; run.accs = []; run.mats = []; run.kills = 0; return L; } };
    const X = { F, M: AF.game.map(F), me, g, mons: [], cam, takeLoot: () => game.takeLoot(), party: () => party, partyCur: () => cur, ST: () => party[cur].ST, banner: (a, b) => said.push(a + '|' + b), flash() {}, text: (x, y, t) => said.push(t), sfx: new Proxy({}, { get: () => () => {} }), sx: x => (x - me.x) * 40 + 195, sy: y => (y - me.y) * 40 + 422, Tz: () => 40, W: () => 390, H: () => 844 };
    require('./_forest-stage-names').strict(X); const FR = AF.game.create(X);
    const E = { X, FR, game, me, g, party, said, cam, setCur: i => { cur = i; }, attach: () => AF.game.attach(game),
      tick(s, dt) { dt = dt || 0.05; for (let t = 0; t < s - 1e-9; t += dt) { C.advance(dt * 1000); g.t += dt; me.hurtT += dt; me.inv = Math.max(0, me.inv - dt); FR.update(dt); } },
      hurt(d) { me.hp -= d; me.hurtT = 0; if (me.hp <= 0 && g.koHook && g.koHook()) { me.hp = Math.max(1, me.hp); return 'hook'; } if (me.hp <= 0) { party[cur].down = true; return 'down'; } return 'hit'; } };
    return E; };
  return C;
}
const calls = [];
const spy = (C, name, extra) => C.AF.mod(name, (X, made) => Object.assign({ start() { calls.push(name + '.start'); }, destroy() { calls.push(name + '.destroy'); }, update() { calls.push(name + '.update'); }, slow() { calls.push(name + '.slow'); }, drawGround() { calls.push(name + '.ground'); }, drawOver() { calls.push(name + '.over'); }, drawHud() { calls.push(name + '.hud'); } }, typeof extra === 'function' ? extra(X, made) : extra || {}));

/* ---- the level, the floor, the definition ---- */
{ const C = boot(), AF = C.AF, G = AF.game;
  ok(G.level([10, 30, 50]) === 36, 'L of [10, 30, 50] is 36 (the brief\'s example): ' + G.level([10, 30, 50]));
  ok(G.level([]) === 1 && G.level([7]) === 7 && G.level([10, 20]) === 17 && G.level([50, 10, 30]) === 36 && G.level([1, 1, 200, 200]) === 130 && G.level([200, 200, 200, 999]) === 200 && G.level([0, -3, 'x']) === 1, 'the level: the active pet alone, round half up on an even party, order free, clamped: ' + [G.level([7]), G.level([10, 20]), G.level([1, 1, 200, 200])]);
  ok(G.floorOf(1) === 1 && G.floorOf(2) === 1 && G.floorOf(36) === 18 && G.floorOf(100) === 50 && G.floorOf(200) === 120 && G.floorOf(150) === 85, 'the floor a level plays as (the Tower\'s own table read backwards)');
  let mono = true; for (let L = 2; L <= 200; L++) if (G.floorOf(L) < G.floorOf(L - 1)) mono = false; ok(mono, 'and it never goes down as the level goes up');
  C.newGame(); const F = G.def();
  ok(F.forest && F.forest.L === 36 && F.forest.n === 18 && F.n === 18 && F.forest.d === 1 && F.forest.k === 'P' && F.forest.x === 306.5 && F.forest.y === 674.5, 'the definition: the party\'s level (the bench does not count), the floor, the entry at the survey tent: ' + J(F.forest));
  ok(F.fiend === null && F.boss === false && F.band === null && F.pack === 0 && F.types.length === 0 && F.events === false && F.name === 'Ancient Forest', 'no Tower boss, fiend, band, packs or events come with it');
  ok(F.party.length === 3 && F.party.every(m => m.kit.anima && m.kit.anima.pair === 'dual') && F.pet === F.party[0].kit && F.party[2].kit.name === 'Cy', 'the party, its kits and the team\'s Animas (Dual Binding) exactly as the Tower and the rifts make them');
  ok(F.biome === 'meadow', 'with no forest land yet the definition falls back to a land that exists');
  ok(C.startForest() === true && C.launched.length === 1 && C.launched[0].title === 'Ancient Forest' && C.launched[0].sub === 'Sunward Strand' && C.launched[0].mode === 'dungeon' && !C.launched[0].S.autoGo, 'startForest launches it; a first visit shows its Start card');
  C.st.af.core.n = 2; C.startForest(); ok(C.launched[1].S.autoGo === true, 'a later visit goes straight in');
  C.st.af.camp.seen = [1, 5]; C.st.af.camp.last = 5; ok(G.def().forest.d === 5 && G.def().forest.k === 'O', 'a visit begins at the most recent safe camp');
  C.arc = { open: true }; vm.runInContext('var arc = this.arc;', C); ok(C.startForest() === false, 'not while another stage is open');
}
/* ---- no ground, no forest ---- */
{ const C = boot({ noWorld: true }), AF = C.AF; C.newGame(); const base = AF.listeners();
  ok(AF.game.ready() === false && C.startForest() === false && C.launched.length === 0, 'a build with no world module: the forest is not ready and startForest refuses');
  let threw = 0; try { AF.game.map(AF.game.def()); } catch (e) { threw++; } ok(threw === 1, 'AF.game.map refuses too (nothing is ever made up for missing ground)');
  AF.terrain = { map: () => ({}) }; AF.mod('world', () => ({ engine: { block: () => false } })); let msg = ''; try { C.engine(AF.game.def()); } catch (e) { msg = e.message; }
  ok(/blocked, move, los, flow/.test(msg) && AF.game.live() === null && AF.listeners() === base, 'a world that does not answer the ground\'s questions: create refuses, and nothing is left open: ' + msg);
  const C2 = boot(), F = C2.AF; C2.newGame(); ok(F.game.ready() === true && F.game.hooked === false && F.game.map(F.game.def()).terrain && F.game.hooked === true, 'with the world: AF.game.map (H1) hands over the terrain\'s map and notes that the engine asked');
  ok(F.game.def().forest.start.x === 306.5 && F.game.def().forest.z === 0, 'the definition carries the start the terrain reads (x, y, height)');
}
/* ---- the fan-out ---- */
{ const C = boot(), AF = C.AF; C.newGame();
  spy(C, 'hunt', { cam: () => ({ x: 1, y: 2, k: 1, tag: 'hunt' }), tap: () => { calls.push('hunt.tap'); return false; }, ents: () => [[5, { draw() { calls.push('hunt.ent'); } }]] });
  const WE = { block: (x, y, mode) => 'blk' + x + y + mode, blocked: () => false, move() {}, los: () => true, flow() {}, canHit: () => 'world', chunk: () => 'pic' };
  spy(C, 'world', { engine: WE, cam: () => ({ tag: 'world' }), tap: () => { calls.push('world.tap'); return true; }, key: (k, on) => k === 'act' && on, ents: () => [[1, { draw() { calls.push('world.ent'); } }]], where: () => ({ d: 3, pad: 'M', passage: null, sector: 7 }), preload: () => [() => calls.push('world.job')] });
  spy(C, 'pop', { engine: { idle: () => 'idle!', canHit: () => 'pop', onKill: () => true }, update() { throw new Error('pop broke'); }, tap: () => { calls.push('pop.tap'); return true; }, preload: () => [() => calls.push('pop.job')] });
  spy(C, 'map', { engine: { mini: () => { calls.push('map.mini'); return true; } }, goal: () => 'From the map' });
  calls.length = 0; const E = C.engine(AF.game.def()), FR = E.FR; ok(E.attach() === true && AF.game.live().game === E.game, 'the engine took the module: attach is true');
  ok(J(FR.names) === '["world","pop","hunt","map","camp","audio"]', 'the modules that are present, in AF.ORDER: ' + J(FR.names));
  ok(J(calls.slice(0, 4)) === '["world.start","pop.start","hunt.start","map.start"]', 'made, then started, in order: ' + J(calls.slice(0, 4)));
  calls.length = 0; FR.update(0.05);
  ok(calls.includes('world.update') && calls.includes('hunt.update') && calls.includes('map.update') && calls.indexOf('world.update') < calls.indexOf('hunt.update'), 'update reaches every module in order, past one that throws');
  ok(C.warns.length === 1 && /pop\.update/.test(C.warns[0]), 'the one that throws is reported: ' + C.warns[0]); for (let i = 0; i < 30; i++) FR.update(0.05); ok(C.warns.length === 1, 'once');
  calls.length = 0; for (let i = 0; i < 20; i++) FR.update(0.05); ok(calls.filter(c => c === 'world.slow').length === 5 && calls.filter(c => c === 'world.update').length === 20, 'slow runs at 5 Hz: 5 times in a second of 20 frames: ' + calls.filter(c => c === 'world.slow').length);
  calls.length = 0; ok(FR.tap(100, 200) === true && J(calls) === '["world.tap"]', 'a tap stops at the first module that takes it');
  ok(FR.tap(0, 0) === false, 'the engine\'s key presses (a tap at 0, 0) are never a tap');
  ok(FR.key('act', true) === true && FR.key('act', false) === false && FR.key('zzz', true) === false, 'keys the same way, press and release');
  ok(FR.cam().tag === 'hunt', 'the camera: hunt before traverse before world');
  calls.length = 0; const ents = FR.ents(); ok(ents.length >= 2 && ents[0][0] === 1 && ents[1][0] === 5, 'ents are joined'); FR.drawObj(null, ents[0][1]); ok(calls[0] === 'world.ent', 'and each drawn by its own draw()');
  calls.length = 0; FR.drawOver({}); ok(calls.indexOf('world.over') < calls.indexOf('world.hud') && calls.indexOf('map.over') < calls.indexOf('world.hud'), 'drawOver: every module\'s overlay, then every module\'s HUD');
  calls.length = 0; FR.drawGround({}); ok(J(calls) === '["world.ground","pop.ground","hunt.ground","map.ground"]', 'drawGround in order');
  ok(FR.block === WE.block && FR.block(1, 2, 0) === 'blk120' && FR.chunk === WE.chunk, 'the engine\'s questions are the modules\' own `engine` functions, handed over as they are (no wrapper on the hot paths)');
  ok(FR.canHit() === 'world' && FR.idle() === 'idle!' && FR.onKill() === true && J(AF.game.live().took.canHit) === '"world"', 'where two modules answer the same question the first in AF.ORDER wins');
  ok(FR.land() === false && FR.petMode() === 0 && FR.sees() === true && FR.canHurt() === true && FR.canPick() === true && FR.holds() === false && FR.boss() === undefined && FR.air() === undefined, 'a question nobody answers has its plain answer (walk, stand, see, hit as on any floor)');
  ok(FR.drawBoss === undefined && FR.matLv === undefined && FR.hides === undefined && FR.backdrop === undefined, 'and the ones the engine only asks if they exist stay absent');
  calls.length = 0; ok(FR.mini({}, {}) === true && J(calls) === '["map.mini"]', 'the minimap window is the map module\'s');
  calls.length = 0; const jobs = FR.preload({}); jobs.forEach(f => f()); ok(jobs.length === 2 && J(calls) === '["world.job","pop.job"]', 'the loading screen\'s jobs are every module\'s, in order');
  ok(FR.intro().kicker === 'ANCIENT FOREST' && typeof FR.intro().title === 'string' && FR.intro().subs.length === 1, 'the opening card: the forest and the district', FR.intro());
  ok(FR.goal() === 'From the map' && FR.onBossDeath({}) === false && FR.hud() === null && FR.exit === null && FR.done === false && FR.hideHud() === false, 'the rift interface\'s plain answers: no exit, no end by a boss, the HUD stays');
  ok(AF.game.where().d === 3 && AF.game.where().pad === 'M', 'where: the world\'s answer when there is a world');
  calls.length = 0; FR.destroy(); ok(AF.game.live() === null && calls.filter(c => /destroy/.test(c)).length === 4 && calls.indexOf('map.destroy') < calls.indexOf('world.destroy'), 'the engine\'s destroy lets everything go, the modules in reverse order: ' + J(calls.filter(c => /destroy/.test(c))));
  FR.destroy(); AF.game.close(); ok(true, 'and again is nothing');
}
/* ---- a visit's life, and nothing left behind ---- */
{ const C = boot(), AF = C.AF; C.newGame(); const st = C.st; const heard = [];
  AF.on('af:enter', o => heard.push('enter:' + o.first + ':' + o.d)); AF.on('af:leave', o => heard.push('leave:' + o.d)); AF.on('af:district', o => heard.push('district:' + o.d));
  const base = AF.listeners();
  spy(C, 'dev', X => { AF.on('af:kill', () => {}); AF.on('af:kill', () => {}); return {}; });   /* (a module that never takes its listeners off) */
  calls.length = 0; const E = C.engine(AF.game.def()); E.attach();
  ok(AF.listeners() > base && AF.visit.count === 0 && AF.game.sweep('early') === null, 'made, not begun: no visit is counted yet, nothing is swept');
  AF.game.begin(); ok(AF.visit.count === 1 && AF.visit.inside && J(heard) === '["enter:true:1"]' && AF.game.live().first === true, 'begin: the visit is marked, af:enter says it is the first');
  AF.game.begin(); ok(AF.visit.count === 1, 'begin twice is once');
  ok(AF.game.where().d === 1 && AF.game.where().pad === 'P', 'where, from a world that has not said: the survey\'s plots and pads');
  E.me.x = 363.5; E.me.y = 451.5; E.tick(0.3); ok(/ · Rainbell Basin$/.test(E.FR.goal()) && !heard.includes('district:5'), 'crossing into another district shows on the goal line (af:district is the world\'s to send)');
  ok(J(st.af.core.at) === '[5,363.5,451.5,0]', 'the last foothold is kept in the save: ' + J(st.af.core.at));
  E.me.x = AF.pad(5, 'M').x; E.me.y = AF.pad(5, 'M').y; E.tick(0.3); ok(/^Mine an ore seam · Rainbell Basin · The Stone Lily$/.test(E.FR.goal()), 'in an arena the goal line names it');
  /* the sweep: every 20 s out of combat */
  E.game.run.coins = 40; E.game.run.gems = ['quartz']; E.game.run.kills = 3; E.tick(19.2); ok(st.coins === 300, 'nothing is banked before 20 s');
  E.tick(1.4); ok(st.coins === 340 && st.gems.quartz === 1 && st.dun.kills === 3 && E.game.run.coins === 0, 'at 20 s what the run holds is banked, the stage still running');
  E.game.run.coins = 10; E.me.hurtT = 0; const keepHurt = () => { E.me.hurtT = 0; }; for (let i = 0; i < 40; i++) { keepHurt(); E.tick(1); } ok(st.coins === 340, 'in a fight the sweep waits (40 s of it)');
  for (let i = 0; i < 55; i++) { keepHurt(); E.tick(1); } ok(st.coins === 350, 'but not for ever: 90 s at most');
  E.game.run.coins = 5; E.me.hurtT = 9; E.tick(21); ok(st.coins === 355, 'and when the fight ends, at the next turn');
  ok(AF.game.sweep('test') === null, 'a sweep with nothing to take is nothing');
  /* leaving */
  E.game.run.coins = 7; const w = C.writes; calls.length = 0; AF.game.close();
  ok(st.coins === 362 && C.writes > w, 'leaving banks what is still held and writes');
  ok(heard[heard.length - 1] === 'leave:5' && !AF.visit.inside && AF.game.live() === null, 'af:leave, the visit closed');
  ok(calls.filter(c => /destroy/.test(c)).length >= 1, 'the modules are destroyed'); ok(AF.listeners() === base, 'every listener of the visit is gone, the forgetful module\'s too: ' + AF.listeners() + ' of ' + base);
  ok(E.g.koHook === null, 'the knockout hook is given back');
  AF.game.close(); ok(AF.visit.count === 1, 'closing twice is once');
  ok(E.attach() === false, 'with no live stage attach is false: the forest never plays as some other floor');
  /* twenty visits */
  const made0 = C.audio.made, ctx0 = C.audio.ctxs.length; let maxL = 0;
  for (let k = 0; k < 20; k++) { const e = C.engine(AF.game.def()); e.attach(); AF.game.begin(); e.game.run.coins = 1; e.tick(2.2); maxL = Math.max(maxL, AF.listeners()); const A = AF.game.live().made.audio; C.advance(500); AF.game.close(); ok(A.state().nodes === 0, 'visit ' + (k + 2) + ': no audio node is left alive'); }
  ok(AF.listeners() === base && maxL < base + 12, 'after 20 more visits the listeners are where they began: ' + AF.listeners());
  ok(AF.visit.count === 21 && st.coins === 382, '21 visits counted, each one\'s pickings banked once: ' + st.coins);
  ok(C.audio.ctxs.length === 1, 'one AudioContext in all: ' + C.audio.ctxs.length); ok(C.audio.ctxs[0].state === 'suspended', 'suspended between visits');
  ok(J(st.af).length < 24000, 'the sub-tree after all that: ' + J(st.af).length + ' bytes');
  ok(st.af.core.tx.length <= 64, 'the id ring stays bounded: ' + st.af.core.tx.length);
}
/* ---- carrying the party, the camps ---- */
{ const C = boot(), AF = C.AF; C.newGame(); const st = C.st, heard = []; for (const ev of ['af:camp:enter', 'af:camp:leave', 'af:rest', 'af:travel', 'af:defeat']) AF.on(ev, o => heard.push(ev.slice(3) + (o && o.d ? ':' + o.d : '') + (o && o.first ? ':first' : '')));
  ok(AF.camps.list.length === 3 && J(AF.camps.list.map(c => c.d + c.k)) === '["1P","5O","10N"]' && AF.camps.list.every(c => c.r === 5), 'the three camps: 01 P, 05 O, 10 N, each its pad\'s 10 m disc');
  ok(J(AF.save.fresh().camp) === '{"seen":[1],"last":1}' && J(AF.save.clean({ camp: { seen: [10, 7, 'x', 5, 5], last: 10 } }).camp) === '{"seen":[1,5,10],"last":10}' && J(AF.save.clean({ camp: { seen: [5], last: 10 } }).camp) === '{"seen":[1,5],"last":1}', 'the camp branch: known camps only, the tent always, the last one a known one');
  const E = C.engine(AF.game.def()); E.attach(); AF.game.begin(); const camp = E.FR.made.camp, me = E.me;
  ok(camp.here() === 1 && camp.discovered(1) && !camp.discovered(5) && camp.lastSafe().d === 1 && camp.lastSafe().name === 'Survey Tent', 'a visit begins in the survey tent\'s camp');
  ok(camp.canTravel(5).why === 'unknown' && camp.canTravel(1).why === 'here' && camp.canTravel(7).why === 'none' && camp.travel(5) === false, 'no travel to a camp not found, to where you stand, or to nowhere');
  ok(camp.protect(me.x, me.y) && !camp.protect(me.x + 9, me.y), 'protect(): inside the camp\'s disc');
  /* walk out, and into 05 O */
  me.x += 20; E.tick(0.3); ok(camp.here() === 0 && heard.includes('camp:leave:1'), 'walking out is noticed');
  const o5 = AF.camps.of(5); E.game.run.coins = 12; me.x = o5.x + 1; me.y = o5.y; E.tick(0.3);
  ok(camp.here() === 5 && camp.discovered(5) && camp.lastSafe().d === 5 && heard.includes('camp:enter:5:first') && E.said.some(s => /CAMP FOUND/.test(s)), 'stepping into 05 O: discovered, the last safe camp, announced');
  ok(st.coins === 312 && J(st.af.camp) === '{"seen":[1,5],"last":5}', 'and what the run held is banked there');
  /* the travel rules */
  me.x += 30; E.tick(0.3);
  ok(camp.canTravel(1).ok && camp.canTravel(5).ok, 'out of combat, nothing hunted, on the ground: travel is open to both found camps');
  me.hurtT = 0; ok(camp.inCombat() && camp.canTravel(1).why === 'combat', 'hurt a moment ago: a fight is on, no travel'); me.hurtT = 9;
  E.g.t += 30; E.g.lastHit = E.g.t - 1; ok(camp.canTravel(1).why === 'combat', 'a hit landed a moment ago: the same'); E.g.lastHit = 0;
  E.X.mons.push({ x: me.x + 3, y: me.y, aggro: true, dead: false, hp: 500 }); ok(camp.canTravel(1).why === 'combat', 'a roused monster near: the same'); E.X.mons[0].aggro = false; ok(camp.canTravel(1).ok, 'an unroused one is no fight');
  E.g.boss = { dead: false, act: 'move' }; ok(camp.canTravel(1).why === 'combat', 'a boss awake: the same'); E.g.boss = null;
  let hunting = true; camp.pursuitWhen(() => hunting); ok(camp.pursuit() && camp.canTravel(1).why === 'pursuit' && camp.travel(1) === false, 'while the hunt director says a pursuit is active, field travel is refused'); hunting = false;
  me.z = 0.8; ok(camp.canTravel(1).why === 'air', 'not in the air'); me.z = 0; me.ride = {}; ok(camp.canTravel(1).why === 'air', 'not on a ride'); me.ride = null;
  E.FR.made.hunt = { pursuit: () => true }; camp.pursuitWhen(null); ok(camp.canTravel(1).why === 'pursuit', 'with no supplier the hunt module\'s own pursuit() is asked'); delete E.FR.made.hunt;
  /* travel */
  const from = [me.x, me.y]; E.game.run.coins = 3; ok(camp.travel(1) === true && AF.game.carrying() && camp.canTravel(5).why === 'busy', 'travel begins: the party is being carried');
  ok(E.FR.tap(50, 50) === true, 'taps are swallowed while it is carried'); E.tick(0.2); ok(me.x === from[0], 'the fade comes first');
  E.tick(1.2); const p1 = AF.camps.of(1); ok(me.x === p1.x && me.y === p1.y && !AF.game.carrying() && camp.here() === 1 && camp.lastSafe().d === 1 && heard.includes('travel:1'), 'then it stands at the survey tent (af:travel), and the carrying is over');
  ok(st.coins === 315 && E.cam.x === p1.x && E.cam.y === p1.y && me.placedZ === 0, 'what it held was banked before it left; the view went with it; the world placed it at the camp\'s height');
  ok(E.said.some(s => /SURVEY TENT/.test(s)), 'the camp is named on arrival');
  /* rest */
  me.x += 20; E.tick(0.3); me.hp = 40; E.party[1].down = true; E.party[1].hp = 0; me.hurtT = 9; me.x = p1.x; E.tick(0.6); ok(me.hp === 40, 'rest is not instant');
  E.tick(1.2); ok(me.hp === 100 && !E.party[1].down && E.party[1].hp === 100 && heard.includes('rest:1'), 'a moment in camp out of combat: every member up and whole (af:rest)');
  /* defeat */
  me.x += 40; E.tick(0.3); const boss = { x: me.x + 2, y: me.y, aggro: true, dead: false, hp: 777, maxhp: 1000 }; E.X.mons.push(boss);
  ok(E.hurt(150) === 'down' && E.party[0].down, 'the first of three falls: the engine\'s own switch rule (the hook stands aside)'); E.setCur(1); me.hp = 100;
  ok(E.hurt(150) === 'down', 'the second the same'); E.setCur(2); me.hp = 100; E.game.run.coins = 9;
  ok(E.hurt(150) === 'hook' && me.hp >= 1, 'the last one: the camp takes the knockout'); ok(E.hurt(999) === 'hook', 'and a second blow in the same moment changes nothing');
  ok(E.said.some(s => /THE PARTY FALLS/.test(s)) && AF.game.carrying(), 'the party falls and is carried');
  E.tick(3); ok(me.x === p1.x && me.y === p1.y && E.party.every(m => !m.down && m.hp === 100) && me.hp === 100 && heard.includes('defeat:1'), 'to the most recent safe camp, every member standing (af:defeat)');
  ok(boss.hp === 777, 'the boss it was fighting keeps its damage: nothing is healed'); ok(st.coins === 324, 'and what the party held is kept');
  ok(st.af.camp.last === 1 && st.af.camp.seen.length === 2, 'no camp is discovered by being carried to one already known');
  /* the mount point */
  let opened = null; const off = camp.service({ key: 'exchange', label: 'Field exchange', note: 'Trade', open: o => { opened = o; } }); camp.service({ key: 'later', label: 'x', ready: () => false, open() {} });
  ok(camp.services().length === 1 && camp.services()[0].key === 'exchange' && camp.open('exchange') && opened.d === 1 && camp.open('nope') === false, 'a service mounts at the camp, shows when it is ready, opens with the camp it is in');
  const html = AF.game.pauseHTML('');
  ok(/data-arc="resume"/.test(html) && /data-af="travel"/.test(html) && /data-arc="quit"/.test(html) && /Leave for Gaia/.test(html) && !/retry|Restart/.test(html), 'the pause panel: Resume, Travel, Leave for Gaia; no Restart');
  ok(/Field exchange/.test(html) && /afCampHost/.test(html) && /data-af="svc"/.test(html), 'in a camp it lists the camp\'s services (the exchange\'s mount point)');
  off(); ok(camp.services().length === 0, 'and a service can be taken down');
  E.tick(6.5); const tv = AF.game.travelHTML(); ok(/Survey Tent/.test(tv) && /Basin Camp/.test(tv) && /Unknown camp/.test(tv) && !/Sunhole Camp/.test(tv) && (tv.match(/data-af="camp"/g) || []).length === 1 && /data-arc="quit"/.test(tv), 'the travel list: found camps by name, the one not found unnamed, Go only where travel is allowed; leaving is on it too');
  me.hurtT = 0; ok(!/data-af="camp"/.test(AF.game.travelHTML()) && /Not while a fight is on/.test(AF.game.travelHTML()) && /Leave for Gaia/.test(AF.game.pauseHTML('')), 'in a fight no camp is offered, and leaving still is');
  /* the engine ends the stage itself while it is live: banked once, and the leave that follows banks nothing again */
  E.game.run.coins = 50; E.game.run.mats = ['iron']; const c0 = st.coins, snapFinish = J(E.game.run); C.forestFinish(false, 'x', JSON.parse(snapFinish)); ok(st.coins === c0 + 50 && st.wmats.iron === 1 && E.game.run.coins === 0, 'forestFinish on a live stage takes the run\'s pickings once');
  AF.game.close(); ok(st.coins === c0 + 50 && st.wmats.iron === 1, 'and leaving afterwards banks nothing twice');
  /* no camp module: the engine ends the stage, forestFinish banks what was held */
  const C2 = boot(), A2 = C2.AF; C2.newGame(); const panel = { innerHTML: '', hidden: true }; C2.arcPanel = panel; C2.arc = { open: true }; vm.runInContext('var arcPanel = this.arcPanel, arc = this.arc;', C2);
  C2.forestFinish(false, 'x', { coins: 21, gems: [], accs: [], mats: ['iron'], kills: 2 }); ok(C2.st.coins === 321 && C2.st.wmats.iron === 1, 'forestFinish banks the result the engine hands over'); C2.advance(700);
  ok(/The party falls/.test(panel.innerHTML) && /data-af="again"/.test(panel.innerHTML) && /data-arc="quit"/.test(panel.innerHTML) && !panel.hidden && !/retry/.test(panel.innerHTML), 'and offers the camp again or the way out');
}
/* ---- the audio skeleton ---- */
{ const C = boot(), AF = C.AF; C.newGame(); const st = C.st;
  ok(Object.keys(AF.audioBeds).length === 12 && Object.values(AF.audioBeds).every(b => b.mark && b.layers.length >= 2 && b.layers.length <= 4 && b.calls.length >= 1), 'twelve beds, each keyed to its district\'s landmark');
  ok(/Sunhole/.test(AF.audioBeds[10].mark) && /surf/.test(AF.audioBeds[1].mark) && /fall/.test(AF.audioBeds[5].mark), 'the named landmarks: surf at 01, the fall at 05, the whistle through the Sunhole at 10');
  const E = C.engine(AF.game.def()); E.attach(); AF.game.begin(); const A = E.FR.made.audio; A.life(false); E.tick(0.5);   /* (the wildlife's random calls off: node counts are exact) */
  let s = A.state(); ok(s.ctx === 'running' && s.d === 1 && s.beds === 1 && s.level > 0 && s.nodes > 6, 'playing: the bed of the district the party stands in: ' + J(s));
  ok(A.motifs.includes(AF.audioBeds[1].calls[0][0]) && Object.values(AF.audioBeds).every(b => b.calls.every(c => A.motifs.includes(c[0]))), 'every bed\'s calls are motifs that exist');
  const one = s.nodes; AF.emit('af:district', { d: 5, from: 1 }); s = A.state(); ok(s.d === 5 && s.beds === 2, 'a district crossed: the new bed comes in over the old (two alive)');
  E.tick(2.5); s = A.state(); ok(s.beds === 1 && Math.abs(s.nodes - one) <= 6, 'then one again, the old one\'s nodes let go: ' + s.nodes + ' vs ' + one);
  AF.emit('af:district', { d: 5 }); ok(A.state().beds === 1, 'the same district again changes nothing');
  /* cues */
  E.tick(3); const before = A.state().nodes; ok(A.cue('call', { sp: 'brinebuck', x: E.me.x + 4, y: E.me.y }) === true && A.cue('call', { sp: 6 }) === true && A.cue('call', { sp: 'afreedvolt' }) === true && A.cue('call', { sp: 'dragon' }) === false, 'a species\' call by id, index or monster type; an unknown one is no sound');
  ok(A.state().nodes > before, 'a cue makes its nodes'); E.tick(4); ok(A.state().nodes === before, 'and lets them go when it has sounded');
  ok(A.cue('call', { sp: 'brinebuck', x: E.me.x + 500, y: E.me.y }) === true && A.state().nodes === before, 'out of earshot it costs nothing');
  ok(A.cue('arrive', { boss: 'thornwake' }) === true && A.state().hush === true, 'a boss\'s arrival tell: its call, and the wildlife falls silent'); E.tick(5.5); ok(A.state().hush === false, 'for five seconds');
  ok(A.cue('hush', { s: 2 }) && A.cue('chime') && A.cue('spent') && A.cue('peep') && !A.cue('nothing'), 'the named cues; an unknown name is no sound');
  let mine = 0; A.def('call:brinebuck', () => { mine++; }); A.cue('call', { sp: 0 }); A.def('arrive:raku', () => { mine += 10; }); A.cue('arrive', { boss: 1 }); ok(mine === 11, 'a workstream\'s own call replaces the place-holder (audio.def)');
  A.life(true); const made0 = C.audio.made; E.tick(40); ok(C.audio.made > made0 + 6, 'left to itself the district\'s wildlife calls now and then (' + (C.audio.made - made0) + ' nodes in 40 s)'); A.life(false); E.tick(4);
  /* the game's music under the bed */
  { const M = vm.runInContext('music', C); ok(M.held === 'explore' && M.k === 0.45 && M.forced === undefined && M.log[0] === 'force:null' && M.log.includes('force:undefined'), 'the calm roaming song is held under the bed at 45%; nothing plays behind the loading picture', M.log.slice(0, 6));
    A.song('triumph'); ok(M.held === 'triumph', 'a fight may hold its own song'); A.song(null); ok(M.held === 'explore', 'and give the forest\'s back'); A.song('nosuch'); ok(M.held === 'explore', 'a song the build lacks changes nothing');
    A.cue('arrive', { boss: 'sirocca' }); ok(M.k === 0.12, 'an arrival tell dips the song'); E.tick(6); ok(M.k === 0.45, 'for its five seconds'); }
  /* the settings */
  st.sound = false; C.advance(400); ok(A.state().level === 0 && A.cue('chime') === false, 'Sound off: silent, and cues make nothing'); st.sound = true; E.tick(0.1); C.advance(400); ok(A.state().level > 0, 'Sound on again');
  C.advance(1000); ok(A.state().level === 0, 'no updates for a moment (paused, a panel up): silent'); E.tick(0.1); C.advance(250); ok(A.state().level > 0, 'play resumes: the bed returns');
  C.document = { hidden: true }; vm.runInContext('var document = this.document;', C); E.tick(0.1); C.advance(250); ok(A.state().level === 0, 'a hidden page is silent'); C.document.hidden = false;
  AF.game.close(); ok(A.state().nodes === 0 && A.state().beds === 0 && C.audio.ctxs[0].state === 'suspended', 'leaving: every node let go, the context suspended');
  { const M = vm.runInContext('music', C); ok(M.held === null && M.k === 1 && M.forced === undefined, 'and the music is the game\'s own again (released, full level)'); }
  st.lowFx = true; const E2 = C.engine(AF.game.def()); E2.attach(); AF.game.begin(); const A2 = E2.FR.made.audio; E2.tick(0.3); C.advance(300); const lite = A2.state().nodes; AF.game.close();
  st.lowFx = false; const E3 = C.engine(AF.game.def()); E3.attach(); AF.game.begin(); const A3 = E3.FR.made.audio; E3.tick(0.3); C.advance(300); ok(lite < A3.state().nodes, 'Fewer effects: a lighter bed (' + lite + ' nodes for ' + A3.state().nodes + ')'); AF.game.close();
  /* no audio on this device */
  const C4 = boot({ noAudio: true }); C4.newGame(); const E4 = C4.engine(C4.AF.game.def()); E4.attach(); C4.AF.game.begin(); E4.tick(1); ok(E4.FR.made.audio.state().ctx === 'none' && E4.FR.made.audio.cue('chime') === false && C4.warns.length === 0, 'a device with no Web Audio: the stage runs, silently, without a complaint'); C4.AF.game.close();
}
/* ---- the hunt director (30h, W5) in the stage: its state is the save, pursuit stops field travel, the camp lure, the arrival tell ---- */
{ const C = boot({ hunt: true }), AF = C.AF; C.newGame(); const st = C.st;
  ok(J(Object.keys(AF.save.fresh())) === '["v","hunt","tips","camp","core"]' && st.af.hunt && st.af.hunt.on === 0, 'the sub-tree has the hunt\'s branch: ' + J(Object.keys(AF.save.fresh())));
  const E = C.engine(AF.game.def()); E.attach(); const hunt = E.FR.made.hunt, camp = E.FR.made.camp, A = E.FR.made.audio; A.life(false);
  ok(J(E.FR.names) === '["world","hunt","camp","audio"]', 'the director is one of the stage\'s modules: ' + J(E.FR.names));
  ok(hunt.state() === st.af.hunt, 'its live state IS st.af.hunt (the same object: saving the game saves the hunt)');
  AF.game.begin(); E.tick(12);
  ok(st.af.hunt.on === 1 && hunt.roster().length === 3 && new Set(hunt.roster().map(a => a.sp)).size === 3, 'a first visit fills the three slots with three species: ' + hunt.roster().map(a => a.name + '@' + (a.d || a.to)).join(', '));
  ok(hunt.now() > 0 && Math.abs(hunt.now() - AF.clock.now()) < 300, 'the director runs on the forest clock (AF.clock, bound by 30k3): ' + hunt.now());
  ok(J(st.af.hunt.act.map(a => a.id)) === J(hunt.roster().map(a => a.id)) && J(JSON.parse(J(st)).af.hunt) === J(hunt.state()), 'what a save would write is what the director holds');
  const walk = (v, inArr) => { if (Array.isArray(v)) { if (inArr) return false; return v.every(x => walk(x, true)); } if (v && typeof v === 'object') return Object.values(v).every(x => walk(x, false)); return true; };
  ok(walk(st.af.core, false) && walk(st.af.camp, false) && J(st.af).length < 24000, 'the whole sub-tree with a live hunt: ' + J(st.af).length + ' bytes of 24,000');
  /* pursuit stops field travel */
  const o5 = AF.camps.of(5); E.me.x = o5.x; E.me.y = o5.y; E.tick(0.4); E.me.x += 20; E.tick(0.4);
  ok(camp.pursuit() === false && camp.canTravel(1).ok, 'nothing hunted: travel is open');
  const r = hunt.force({ place: [{ sp: 'thornwake', d: 1 }, { sp: 'nacrecoil', d: 5 }, { sp: 'orivane', d: 11 }] }), id = r.ids[0], a0 = hunt.actor(id);
  hunt.damage(id, Math.round(a0.hpMax * 0.1), { by: 'player' }); hunt.contact(id); E.tick(0.3);
  ok(!!hunt.pursuit() && camp.pursuit() === true && camp.canTravel(1).why === 'pursuit' && camp.travel(1) === false, 'a boss the party has hurt and is fighting: field travel is refused (' + J(hunt.pursuit()) + ')');
  ok(/Not during a pursuit/.test(AF.game.travelHTML()) && !/data-af="camp"/.test(AF.game.travelHTML()) && /Leave for Gaia/.test(AF.game.travelHTML()), 'the travel page says so, and leaving is still offered');
  /* the camp lure */
  ok(camp.lure(1).ok === false, 'no lure away from a camp');
  E.me.x = o5.x; E.me.y = o5.y; E.tick(0.4);
  const L0 = camp.lures(); ok(L0.length === 7 && L0.filter(b => b.here).length === 3 && L0[0].name === 'Thornwake' && L0[0].here && !L0[1].here && !L0.some(b => b.wanted), 'the lure list: the seven great beasts, the three in the forest marked');
  ok(camp.services().some(s2 => s2.key === 'lure') && /Set a lure/.test(AF.game.pauseHTML('')), 'the camp offers the lure in the pause panel');
  const lr = camp.lure(1); ok(lr.ok && lr.sp === 1 && lr.live === null && hunt.want().sp === 1 && hunt.want().by === 'lure' && st.af.hunt.want === 1, 'calling Raku: the director\'s wish for the next free slot (hunt.lure(sp, \'lure\')), in the save: ' + J(hunt.want()));
  const h1 = AF.game.lureHTML(); ok(/Raku/.test(h1) && /Called/.test(h1) && /In the forest now/.test(h1) && (h1.match(/data-af="lure" data-sp="\d"/g) || []).length === 3 && /data-sp="-1"/.test(h1), 'the lure page: the one called, the three here, Call for the other three, and No lure');
  ok(camp.lure(0).live === id && hunt.want().sp === 1, 'a beast already in the forest is simply reported there; the wish stands');
  ok(camp.lure(-1).ok && hunt.want().sp === -1, 'No lure: the wish is withdrawn');
  /* the arrival tell */
  const m1 = AF.pad(1, 'M'); AF.emit('af:hunt:arrive', { id: 'x', sp: 5, d: 0, to: 9, in: 5000, flock: { x: AF.pad(9, 'M').x, y: AF.pad(9, 'M').y, z: 0 }, call: 'sirocca', banner: 'AF09' });
  ok(A.state().hush === false, 'an arrival in a far district is not heard');
  AF.emit('af:hunt:arrive', { id: 'y', sp: 6, d: 0, to: 5, in: 5000, flock: { x: AF.pad(5, 'M').x, y: AF.pad(5, 'M').y, z: 25 }, call: 'nacrecoil', banner: 'AF05' });
  ok(A.state().hush === true, 'one in the party\'s district is: the wildlife falls silent, the call follows'); E.tick(5.6); ok(A.state().hush === false, 'for the five seconds before it arrives');
  /* saved, reloaded: the same hunt */
  const saved = JSON.parse(J(st)), ids = hunt.roster().map(a => a.id).sort(), hp = hunt.actor(id).hp; AF.game.close();
  const C2 = boot({ hunt: true }), F2 = C2.AF; C2.st = Object.assign(saved, { af: F2.save.clean(saved.af) }); const E2 = C2.engine(F2.game.def()); E2.attach(); F2.game.begin(); const h2 = E2.FR.made.hunt;
  ok(J(h2.roster().map(a => a.id).sort()) === J(ids) && h2.actor(id).hp === hp && h2.state() === C2.st.af.hunt && C2.st.af.core.n === 2, 'after a save and a load the roster and the hurt boss\'s health are the same, and the branch is live again');
  F2.game.close(); ok(F2.listeners() === 0 || F2.listeners() < 3, 'and nothing of it is left listening after the visit: ' + F2.listeners());
}
console.log(bad ? `${bad} of ${n} FAILED` : `forest stage: ${n} checks passed`);
process.exit(bad ? 1 : 0);
